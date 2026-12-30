// The founder's two notes on the practice video, 30 December 2026: nothing about the designer's share, and the Marketplace does
// not open on whatever the chat last looked for. Run from the repository root: node --test studio/tests/market-visit.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { familyOf, matchBrief } from "../js/collective.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://127.0.0.1:8294/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2" };
let browser = null;
try { browser = await createRequire(import.meta.url)("playwright").chromium.launch(); } catch { /* not installed */ }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const first = (brief, n = 3) => matchBrief(brief).ranked.slice(0, n).map((r) => r.item);
const place = (item) => ({ bodice: "top", sleeves: "sleeves" })[familyOf(item)] || "skirt or trousers";

test("a fabric or a colour names no design: tops, sleeves and skirts or trousers take turns", () => {
  for (const brief of ["midnight cotton velvet", "cotton", "black silk", "navy"]) assert.equal(new Set(first(brief).map(place)).size, 3, `${brief}: ${first(brief).map((i) => i.name)}`);
  assert.equal(first("midnight cotton velvet")[0].name, "Eclipse skirt", "the one made in it comes first");
  // no sleeves are cut in velvet: a skirt, a top, and the next one
  assert.deepEqual(first("velvet", 2).map(place).sort(), ["skirt or trousers", "top"]);
  // a garment that is named is all that comes, and a style is ranked as before
  assert.ok(first("velvet skirt").every((i) => familyOf(i) === "skirt"));
  assert.deepEqual([...new Set(first("gothic velvet skirt").map(familyOf))], ["skirt"]);
});

test("nothing a visitor reads says what a designer earns: that is not decided", () => {
  const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
  for (const f of ["index.html", "js/market.js", "js/collective.js", "js/seamstress-page.js", "fallback/answers.mjs", "fallback/script-model.mjs", "szugar_studio.hocon"]) assert.doesNotMatch(read(f), /\bpercentage of\b|royalt|\b\d+ ?% (?:share|of (?:each|every|the) (?:pattern|sale|price))|\b(?:keeps?|earns?|receives?) [^.\n]{0,30}\d+ ?%|who gets paid|the designer, for the pattern/i, f);
  assert.match(read("index.html"), /The designers are fictional, and nothing is really sold in this demo\./);
  // a visitor's own AI reads it with the prices
  assert.match(read("js/copy.js"), /What a designer earns is not decided: say so, never a figure\./);
});

test("the menu opens the whole Marketplace; the chat opens its own search; the visitor's own search stays", { skip, timeout: 90000 }, async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce" }), errors = [];
  await context.route(/.*/, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin + "/" !== BASE) return route.abort();
    const file = path.join(ROOT, decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html");
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.on("pageerror", (e) => errors.push(e.message));
  const shown = () => page.evaluate(() => ({ brief: document.getElementById("mk-query").value, first: [...document.querySelectorAll("#mk-grid .mk-open")].slice(0, 3).map((b) => b.textContent) }));
  const view = (name) => page.waitForFunction((v) => document.documentElement.dataset.currentView === v, name);
  const menu = async (name) => { await page.click(`nav a[data-nav="${name}"]`); await view(name); };
  // the chat's own words and its own way to a page: site-actions.js
  const chat = (query) => page.evaluate(async (q) => { const [{ App }, c] = await Promise.all([import("/js/app.js"), import("/js/collective.js")]); await App.viewReady; return c.browse(App.page, q).matches.map((m) => m.name); }, query);

  await page.goto(BASE + "#market");
  await page.waitForSelector("#mk-grid .mk-card");
  const window1 = await shown();
  await menu("create");
  const found = await chat("midnight cotton velvet");
  await page.evaluate(() => window.dispatchEvent(new CustomEvent("szugar:go", { detail: { hash: "#market" } })));
  await view("market");
  assert.deepEqual(await shown(), { brief: "midnight cotton velvet", first: found }, "the chat shows what it found");
  await menu("create"); await menu("market");
  assert.deepEqual(await shown(), window1, "the menu shows the front window");
  await page.fill("#mk-query", "red dress");
  await menu("create"); await menu("market");
  assert.equal((await shown()).brief, "red dress", "what the visitor typed stays");
  // what the visitor made of the chat's search is theirs too
  await chat("gothic");
  await page.fill("#mk-query", "gothic sleeves");
  await menu("create"); await menu("market");
  assert.equal((await shown()).brief, "gothic sleeves");

  // a demo licence: its price, and nobody's cut; one saved before (with its two parts) reads the same
  await page.evaluate(() => localStorage.setItem("szugar.licences.v1", JSON.stringify([{ id: "opera", name: "Opera maxi", maker: "Mira Varga", cents: 2800, fee: 700 }])));
  await page.fill("#mk-query", "");
  await page.locator("#mk-grid .mk-open", { hasText: "Vow bodice" }).click();
  await page.waitForFunction(() => /^Demo only\. The pattern costs £\d+\. Fabric and making are separate\.$/.test(document.getElementById("mk-share").textContent));
  await page.click("#mk-buy"); await page.click("#mk-pay");
  await page.waitForFunction(() => document.getElementById("mk-buy").textContent === "Licensed");
  const said = await page.locator("#mk-sales p").allTextContents();
  assert.equal(said[0], "Opera maxi by Mira Varga · £35 pattern");
  assert.match(said[1], /^Vow bodice by .+ · £\d+ pattern$/);
  assert.deepEqual(errors, []);
  await context.close();
});
