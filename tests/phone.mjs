import { chromium } from "playwright";
import { zipSync, strToU8 } from "fflate";
import { sample } from "../src/data.js";
import assert from "node:assert/strict";
import fs from "node:fs";
const site = process.argv[2] || "http://localhost:8787";
const browser = await chromium.launch({ headless: true, channel: "chrome" });
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
p.setDefaultTimeout(8000);
let errors = [],
  traffic = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
p.on("request", (r) => traffic.push(r.url() + " " + r.postData()));
p.on("response", (r) => {
  if (r.status() >= 400)
    console.log("http", r.status(), new URL(r.url()).pathname);
});
const shot = async (name, wait = 380) => {
  await p.waitForTimeout(wait);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: "shots/" + name + ".png" });
  console.log(name);
};
const el = (a) => p.locator('[data-action="' + a + '"]').first();
const tap = (a) => el(a).tap();
const close = () => tap("close");
const ready = (selector) => p.locator(selector).first().waitFor();
const upload = async (name, buffer) => {
  const f = p.waitForEvent("filechooser");
  await tap("choose");
  await (
    await f
  ).setFiles({
    name,
    mimeType: name.endsWith(".zip") ? "application/zip" : "application/json",
    buffer,
  });
};
try {
  const session = await p.context().newCDPSession(p);
  const speed = (latency, rate) =>
    session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency,
      downloadThroughput: rate,
      uploadThroughput: rate,
    });
  await session.send("Network.enable");
  await speed(400, 60000);
  await p.goto(site, { waitUntil: "domcontentloaded" });
  await ready('[data-action="sample"]');
  await p.evaluate(() => document.fonts.ready);
  await shot("landing", 900);
  await tap("guide");
  await shot("guide");
  await p.locator("dialog [data-action=upload]").tap();
  await shot("upload");
  await p.locator("dialog [data-action=sample]").tap();
  await shot("processing", 290);
  await ready('[data-action="picture"]');
  await speed(0, -1);
  await shot("sample", 650);
  await tap("island");
  await shot("island");
  await tap("more");
  await tap("prev");
  await tap("item");
  await shot("save");
  await tap("return");
  await close();
  await tap("info");
  await shot("details");
  await close();
  await tap("picture");
  await ready("#preview");
  await shot("share");
  const download = p.waitForEvent("download");
  await tap("download");
  const file = await (await download).path();
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.readUInt32BE(16), 1200);
  assert.equal(bytes.readUInt32BE(20), 1500);
  fs.copyFileSync(file, "shots/poster.png");
  await shot("download");
  await close();
  await tap("upload");
  await upload("broken.zip", Buffer.from("bad"));
  await ready(".error");
  await shot("error");
  const rows = sample().slice(0, 100);
  rows.push({
    label_values: [
      { href: "https://www.instagram.com/p/SYNTHETIC_zz/" },
      { value: "PRIVATE_SENTINEL" },
    ],
  });
  const zip = zipSync({
    "your_instagram_activity/saved/saved_posts.json": strToU8(
      JSON.stringify(rows),
    ),
    "unrelated.json": strToU8("skip me"),
  });
  await upload("export.zip", Buffer.from(zip));
  await ready("#actions [data-action=delete]");
  await shot("map", 660);
  await tap("info");
  await shot("filter");
  await tap("filter");
  await seeReels();
  async function seeReels() {
    await p.getByText(/100 reels/).waitFor();
    await shot("reels", 650);
  }
  await tap("info");
  await tap("filter");
  await p.locator("#intro").getByText(/101 saves/).waitFor();
  await tap("island");
  await tap("item");
  await p.selectOption("#topic", "2");
  await p.selectOption("#state", "did");
  await tap("save");
  await p.getByText("Map updated").waitFor();
  assert.match(await p.innerText("#actions"), /1 done/);
  await shot("edited", 650);
  await tap("delete");
  await shot("delete");
  await p.locator("dialog [data-action=close]").last().tap();
  await tap("delete");
  await tap("erase");
  await shot("cleared");
  assert.ok(!(await p.content()).includes("PRIVATE_SENTINEL"));
  assert.ok(
    await p.evaluate(() => !localStorage.length && !sessionStorage.length),
  );
  await tap("menu");
  await shot("menu");
  await tap("privacy");
  await shot("privacy");
  await close();
  await tap("upload");
  const legacy = {
    saved_saved_media: Array.from({ length: 16 }, (_, i) => ({
      title: "Example account",
      string_map_data: {
        "Saved on": {
          href: "https://www.instagram.com/reel/SYNTHETIC_" + i + "/",
          timestamp: 1700000000 + i * 2800000,
        },
      },
    })),
  };
  await upload("saved_posts.json", Buffer.from(JSON.stringify(legacy)));
  await ready("#actions [data-action=delete]");
  await shot("dates", 650);
  await tap("island");
  await tap("item");
  await shot("label-account");
  await p.selectOption("#topic", "1");
  await p.check("#bulk");
  await tap("save");
  assert.match(await p.innerText("#intro"), /1 island/);
  await tap("delete");
  await tap("erase");
  await tap("feedback");
  await shot("feedback");
  await p.fill(
    "textarea",
    "Automated delivery test from the project · synthetic data only",
  );
  await p.route("**/api/feedback", (r) => r.abort(), { times: 1 });
  await p.tap("#form button");
  await p.getByText("Try again", { exact: true }).waitFor();
  await shot("feedback-retry");
  if (process.env.SEND_TEST === "yes") {
    await p.evaluate(() => {
      const f = document.querySelector("#form");
      f.requestSubmit();
      f.requestSubmit();
    });
    await p.getByText("Feedback sent").waitFor();
    await shot("feedback-sent");
  }
  assert.ok(
    traffic.every(
      (x) =>
        !x.includes("PRIVATE_SENTINEL") &&
        !x.includes("SYNTHETIC_") &&
        !x.includes("instagram.com/"),
    ),
  );
  await p.goto(site + "/stats");
  await ready("#data b");
  await shot("totals");
  await p.tap("button");
  await ready("#data b");
  assert.equal(errors.length, 0);
  console.log("Phone path passed");
} finally {
  await browser.close();
}
