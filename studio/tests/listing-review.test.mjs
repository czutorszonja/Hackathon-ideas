// A listed piece waits for a quality check before it is in the Marketplace (founder, 29 December 2026), and every step says that
// this is a demo. Run from the repository root: node --test studio/tests/listing-review.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { catalogue, inReview, listingKey, listings, matchBrief, pieces } from "../js/collective.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://127.0.0.1:8298/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".glb": "model/gltf-binary", ".wasm": "application/wasm" };
const PHOTO = path.join(ROOT, "media/collective/atelier-fitted.webp");
let browser = null;
try { browser = await createRequire(import.meta.url)("playwright").chromium.launch(); } catch { /* not installed */ }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

test("a piece in review is in nobody's results; a listing saved before there was a review stays", () => {
  const own = (id, name, more) => ({ id, name, maker: "My Label", tags: "heron", description: "A heron skirt", fabric: "", price: 24, photo: "data:image/webp;base64,AAAA", parts: [{ kind: "skirt-base" }], ...more });
  const saved = JSON.stringify([own("own-aaaaaaaaaaaaaaaa", "Heron one", { review: "waiting" }), own("own-bbbbbbbbbbbbbbbb", "Heron two")]);
  const before = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: { getItem: (k) => (k === listingKey ? saved : null) } });
  try {
    assert.equal(listings().length, 2);
    assert.deepEqual(inReview().map((i) => i.name), ["Heron one"]);
    assert.deepEqual(catalogue().slice(0, 2).map((i) => i.name), ["Heron two", pieces[0].name]);
    const found = matchBrief("heron skirt").ranked.map((r) => r.item.name);
    assert.ok(found.includes("Heron two") && !found.includes("Heron one"), found.join());
  } finally { if (before) Object.defineProperty(globalThis, "localStorage", before); else delete globalThis.localStorage; }
});

for (const [width, height] of [[1280, 800], [390, 780], [844, 390]]) {
  test(`list a piece, wait for the review, approve it: ${width} × ${height}`, { skip, timeout: 60000 }, async () => {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: width < 900, hasTouch: width < 900, reducedMotion: "reduce" }), asked = [], errors = [];
    await context.route(/.*/, async (route) => {
      const url = new URL(route.request().url());
      if (url.origin + "/" !== BASE) { asked.push(url.href); return route.abort(); }
      const file = path.join(ROOT, decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html");
      try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { errors.push(url.pathname); await route.fulfill({ status: 404, body: "" }); }
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on("pageerror", (e) => errors.push(e.message));
    const names = () => page.locator("#mk-grid .mk-open").allTextContents();
    await page.goto(BASE + "#market");
    await page.waitForSelector("#mk-grid .mk-card");
    assert.ok(await page.locator("#mk-waiting").isHidden(), "nothing waits, nothing is shown");
    await page.evaluate(async () => {
      const [{ App }, c] = await Promise.all([import("/js/app.js"), import("/js/collective.js")]);
      await App.viewReady;
      c.tryPiece(App.page, "vow", c.catalogue().find((x) => x.id === "vow").fabric);
    });
    const send = async (title) => {
      await page.click("#mk-publish");
      await page.waitForFunction(() => document.getElementById("mk-create").open && !document.querySelector("#mk-upload [type=submit]").disabled);
      assert.ok(await page.locator("#mk-sent").isHidden(), "it opens on the form");
      for (const [name, value] of [["maker", "My Label"], ["title", title], ["description", "A close mini."], ["tags", "sleek"]]) await page.fill(`#mk-upload [name=${name}]`, value);
      await page.setInputFiles("#mk-upload [name=photo]", PHOTO);
      await page.locator("#mk-upload [type=submit]").click();
      await page.waitForSelector("#mk-sent:not([hidden])");
    };
    await send("Heron mini");
    // it says that it waits, that this is a demo, and is not in the Marketplace yet
    const d = await page.evaluate(() => {
      const box = document.getElementById("mk-create"), r = (e) => e.getBoundingClientRect();
      return { title: document.activeElement.textContent, step: box.querySelector("[aria-current=step]").textContent, tag: r(box.querySelector(".mk-demo-tag")).bottom <= innerHeight, says: box.querySelector(".mk-demo").textContent, yes: document.getElementById("mk-approve").textContent, wide: box.scrollWidth - box.clientWidth, over: box.scrollHeight - box.clientHeight, form: getComputedStyle(document.getElementById("mk-upload")).display };
    });
    assert.equal(d.title, "Waiting for review Demo"); assert.equal(d.step, "Quality check"); assert.equal(d.form, "none");
    assert.ok(d.tag, "the word Demo is in sight");
    assert.match(d.says, /This is a demo: nobody reviews it here/); assert.match(d.yes, /\(demo\)/);
    assert.ok(d.wide <= 1 && d.over <= 1, `it fits (${d.wide}, ${d.over})`);
    assert.ok(!(await names()).includes("Heron mini"));
    // left waiting, it is still there after a reload, and still not for sale
    await page.click("#mk-leave");
    await page.reload();
    const row = page.locator("#mk-waiting .mk-wait");
    await row.waitFor();
    assert.match(await row.textContent(), /Heron mini.*Waiting for review.*Demo/);
    assert.ok(!(await names()).includes("Heron mini"));
    // the yes puts it first in the Marketplace, and says whose yes it was
    await page.getByRole("button", { name: "Approve Heron mini (demo)" }).click();
    assert.equal((await names())[0], "Heron mini");
    assert.equal(await page.textContent("#mk-total"), "Approved (demo). Heron mini is in the Marketplace.");
    assert.ok(await page.locator("#mk-waiting").isHidden());
    if (width > 900) { // a second one, approved in the dialog; a third, taken back
      await page.evaluate(async () => { const [{ App }, c] = await Promise.all([import("/js/app.js"), import("/js/collective.js")]); await App.viewReady; c.tryPiece(App.page, "vow", c.catalogue().find((x) => x.id === "vow").fabric); });
      await send("Heron two");
      await page.click("#mk-approve");
      assert.deepEqual((await names()).slice(0, 2), ["Heron two", "Heron mini"]);
      await send("Heron three");
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Take back Heron three" }).click();
      assert.equal(await row.count(), 1, "it asks once more");
      await page.getByRole("button", { name: "Yes, take it back" }).click();
      assert.equal(await row.count(), 0);
      assert.ok(!(await names()).includes("Heron three"));
    }
    assert.deepEqual(asked, [], "nothing leaves the browser"); assert.deepEqual(errors, []);
    await context.close();
  });
}
