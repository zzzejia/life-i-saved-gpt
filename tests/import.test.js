import { test } from "node:test";
import assert from "node:assert/strict";
import { strToU8, zipSync } from "fflate";
import { readFiles, parseText } from "../src/parser.js";
import { groupsFor, sample, classify } from "../src/data.js";
const url = "https://www.instagram.com/reel/SYNTHETIC_1/";
const legacy = {
  saved_saved_media: [
    {
      title: "example",
      string_map_data: {
        "Guardado el": { href: url + "?something", timestamp: 1718440431 },
      },
    },
  ],
};
const file = (data, name) => new File([data], name);
test("old export retains link and timestamp without guessing a topic from the account", () => {
  const [r] = parseText(JSON.stringify(legacy));
  assert.deepEqual(
    [r.url, r.time, r.k, r.author],
    [url, 1718440431, 5, "example"],
  );
});
test("single record, localized tags, owner URL and mojibake", () => {
  const [r] = parseText(
    JSON.stringify({
      timestamp: 1718440431,
      label_values: [
        { href: url },
        { label: "Légende", value: "cafÃ©" },
        { dict: [{ dict: [{ value: "recipe" }] }] },
        {
          title: "Owner",
          dict: [
            {
              dict: [
                { label: "URL", value: "https://example.org" },
                { label: "Username", value: "test" },
              ],
            },
          ],
        },
      ],
    }),
  );
  assert.deepEqual([r.author, r.k, r.title], ["test", 1, "café #recipe"]);
});
test("ZIP limited to saved posts and collections, including split files and duplicates", async () => {
  const collections = {
    saved_saved_collections: [
      { string_map_data: { Name: { value: "Trip" } } },
      { string_map_data: { Name: { href: url } } },
    ],
  };
  const z = zipSync({
    "archive/your_instagram_activity/saved/saved_posts_1.json": strToU8(
      JSON.stringify(legacy),
    ),
    "saved_collections.json": strToU8(JSON.stringify(collections)),
    "unrelated.json": strToU8("invalid json"),
  });
  const rows = await readFiles([
    file(z, "test.zip"),
    file(JSON.stringify(legacy), "saved_posts.json"),
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].k, 0);
});
test("inert HTML, filtered links, separate records", () => {
  const rows = parseText(
    '<main><article><a href="' +
      url +
      '">reel</a><p>Travel in Japan</p></article><article><a href="https://www.instagram.com/p/SYNTHETIC_2/">post</a><p>Dinner recipe</p></article><a href="https://instagram.com.bad.example/p/x/">x</a></main>',
  );
  assert.deepEqual(
    rows.map((r) => r.k),
    [0, 1],
  );
});
test("ties, noise and links abstain", () => {
  for (const s of ["travel pizza", "@travel https://example.com/recipe", "♡"])
    assert.equal(classify(s).k, 5);
});
test("chronological fallback covers every record exactly once", () => {
  const rows = Array.from({ length: 2000 }, (_, i) => ({
    k: 5,
    time: i * 65000,
  }));
  const groups = groupsFor(rows);
  assert.ok(groups.length > 1 && groups.length <= 5);
  assert.equal(new Set(groups.flatMap((g) => g.items)).size, rows.length);
});
test("sample and simple empty exports", () => {
  assert.deepEqual(parseText("[]"), []);
  assert.deepEqual(
    groupsFor(parseText(JSON.stringify(sample()))).map((g) => g.n),
    [58, 43, 31, 22, 14],
  );
});
test("reject malformed or oversized files", async () => {
  await assert.rejects(readFiles([file("broken", "test.zip")]));
  await assert.rejects(
    readFiles([{ name: "saved_posts.json", size: 34 * 1024 * 1024 }]),
    /size/,
  );
});
test("share text is limited to repeated terms from a closed vocabulary", async () => {
  const { keepsake } = await import("../src/data.js");
  const r = classify("pasta recipe ExampleAccount"),
    s = classify("guitar ExampleAccount");
  assert.equal(keepsake(groupsFor([r, s])), "");
  assert.equal(keepsake(groupsFor([r, r, s, s])), "Pasta nights  ·  Guitar");
});
