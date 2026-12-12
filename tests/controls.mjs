import { chromium } from "playwright";
import { sample } from "../src/data.js";
import assert from "node:assert/strict";
const errors = [];
const browser = await chromium.launch({ channel: "chrome" });
const site = process.argv[2] || "http://127.0.0.1:4173";
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
  colorScheme: "dark",
});
p.setDefaultTimeout(6000);
const a = (id) => p.locator('[data-action="' + id + '"]').first();
const click = (id) => a(id).click();
const see = async (s) => p.getByText(s, { exact: false }).first().waitFor();
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e);
});
await p.addInitScript(() => {
  window.outcome = "cancel";
  Object.defineProperty(navigator, "canShare", { value: () => true });
  Object.defineProperty(navigator, "share", {
    value: async ({ files }) => {
      if (!files[0].size || files[0].type !== "image/png") throw Error();
      if (window.outcome === "cancel")
        throw new DOMException("cancel", "AbortError");
      if (window.outcome === "failed") throw Error();
    },
  });
});
await p.route("**/api/count", (r) => r.fulfill({ json: { ok: true } }));
try {
  await p.goto(site);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "shots/desktop.png" });
  await p.route(
    /\/assets\/import-.*js|\/src\/import.js.*/,
    async (r) => {
      await new Promise((ok) => setTimeout(ok, 1000));
      try {
        await r.continue();
      } catch {}
    },
    { times: 1 },
  );
  await click("sample");
  await click("close");
  await p.waitForTimeout(1200);
  assert.ok(await a("sample").isVisible());
  await click("island");
  await see("Travel · 58");
  await p.keyboard.press("Escape");
  await click("picture");
  await click("share");
  await see("Sharing canceled");
  await p.screenshot({ path: "shots/share-cancel-desktop.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "shots/share-cancel.png" });
  await p.evaluate(() => (window.outcome = "failed"));
  await click("share");
  await see("Sharing failed");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "shots/share-error.png" });
  await p.evaluate(() => (window.outcome = "ok"));
  await click("share");
  await see("Handed to your device");
  await p.screenshot({ path: "shots/share-handoff.png" });
  await click("close");
  await click("info");
  await p.locator("dialog [data-action=island]").nth(1).click();
  await see("Cooking · 43");
  await click("close");
  await click("menu");
  await click("delete");
  await click("erase");
  await p.setViewportSize({ width: 375, height: 667 });
  const drop = async (content) =>
    p.evaluate((content) => {
      const dt = new DataTransfer();
      dt.items.add(new File([content], "saved_posts.json"));
      window.dispatchEvent(
        new DragEvent("drop", { dataTransfer: dt, cancelable: true }),
      );
    }, content);
  const data = sample();
  const bulk = Array.from({ length: 2000 }, (_, i) => ({
    timestamp: 1718440431 + i,
    label_values: [
      { href: "https://www.instagram.com/reel/SYNTHETIC_" + i + "/" },
      {
        value:
          i % 10 ? data[i % data.length].label_values[1].value : "Unsorted",
      },
    ],
  }));
  await drop(JSON.stringify(bulk));
  await see("2,000 saves");
  await p.screenshot({ path: "shots/six-islands.png" });
  // Exercise the deadline fallback by withholding the asynchronous callback.
  await p.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = () => {};
  });
  await click("picture");
  await p.locator("#preview").waitFor();
  await click("close");
  await drop("[]");
  await see("A map is open");
  await p.screenshot({ path: "shots/replace.png" });
  await click("close");
  await click("picture");
  await p.screenshot({ path: "shots/drawing.png" });
  await click("close");
  await p.evaluate(() => {
    HTMLCanvasElement.prototype.toDataURL = () => {
      throw Error();
    };
  });
  await click("picture");
  await see("Couldn’t draw picture");
  await p.screenshot({ path: "shots/picture-error.png" });
  await click("close");
  await click("delete");
  await click("erase");
  await drop("[]");
  await see("No saved Instagram links");
  await p.screenshot({ path: "shots/empty.png" });
  await click("close");
  await click("feedback");
  await p.fill("textarea", "  ");
  await p.locator("#form button").click();
  assert.equal(
    await p.evaluate(() => document.querySelector("textarea").validity.valid),
    false,
  );
  await p.fill("textarea", "Example");
  await click("close");
  await click("feedback");
  assert.equal(await p.inputValue("textarea"), "Example");
  await click("close");
  await click("menu");
  await click("delete");
  await click("erase");
  await click("feedback");
  assert.equal(await p.inputValue("textarea"), "");
  assert.equal(errors.length, 0);
  console.log(
    "Cancel, Esc, share stubs, 2,000-row drop, replacement guard, empty import, draft and deletion passed",
  );
} catch (e) {
  console.log(
    await p.evaluate(() => [
      document.body.innerText,
      document.querySelector("dialog").open,
    ]),
  );
  throw e;
} finally {
  await browser.close();
}
