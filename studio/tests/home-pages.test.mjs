// The homepage as full pages (23 Dec 2026). On a desktop window each section fills the window under
// the header from edge to edge, one at a time, and holds all of its own content; on a phone each is at
// least a screen tall and nothing runs off the side. What the page says about the site (the order's
// layout, metres, prices and stock, the marketplace's numbers and photographs) is what the site's own
// code and data say. js/page-by-page.js settles the window on a page and never holds it there.
// Run from the repository root: node --test studio/tests/home-pages.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ORDER, orderFacts, WALL } from "../../scripts/home-blocks.mjs";
import { pieces } from "../js/collective-data.js";
import { restAt } from "../js/page-by-page.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const STUDIO = "http://127.0.0.1:8297/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };
const HTML = await readFile(path.join(STUDIO_DIR, "index.html"), "utf8");
const PAGES = ["paper-hero", "spread-story", "spread-makers", "spread-order", "spread-wall", "spread-how"];

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function open(options) {
  const context = await browser.newContext(options);
  await context.route(/^http:\/\/(127\.0\.0\.1:8297|localhost:8081)\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:8297") { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel);
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  const page = await context.newPage();
  await page.goto(STUDIO);
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "home");
  await page.waitForSelector("#doll[aria-label^='Dress this look']"); // js/paper-doll.js has set the page up
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

/** Each section's box, what sticks out of it, and any text cut off inside it. */
const measure = (page) => page.evaluate((names) => {
  const seen = (el) => { const s = getComputedStyle(el); return s.visibility !== "hidden" && s.display !== "none"; };
  return names.map((name) => {
    const sec = document.querySelector(`#home > .${name}`);
    const r = sec.getBoundingClientRect();
    const texts = [...sec.querySelectorAll("h1,h2,h3,p,a,button,li,b,span")].filter((el) => el.offsetWidth && el.textContent.trim() && seen(el) && !el.closest(".sr-only,.visually-hidden,[aria-hidden=true],svg"));
    const out = texts.filter((el) => { const t = el.getBoundingClientRect(); return t.left < -1 || t.right > innerWidth + 1 || t.top < r.top - 1 || t.bottom > r.bottom + 1; }).map((el) => el.textContent.trim().slice(0, 40));
    const cut = texts.filter((el) => !el.querySelector("img") && getComputedStyle(el).overflow !== "visible" && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2)).map((el) => el.textContent.trim().slice(0, 40));
    return { name, left: r.left, width: r.width, height: r.height, bg: getComputedStyle(sec).backgroundColor, bgImage: getComputedStyle(sec).backgroundImage !== "none", out, cut };
  });
}, PAGES);
const bar = (page) => page.evaluate(() => document.querySelector(".masthead").getBoundingClientRect().height);

test("every section fills a desktop window under the header, from edge to edge, with nothing cut off", { skip, timeout: 120000 }, async () => {
  for (const [width, height] of [[1440, 900], [1280, 720], [1920, 1080]]) {
    const { context, page } = await open({ viewport: { width, height } });
    const at = `${width}x${height}`;
    const head = await bar(page);
    for (const s of await measure(page)) {
      // the hero runs on behind the header, so its page starts at the top of the document
      const want = height - head;
      assert.ok(Math.abs(s.height - want) <= 2 || (s.name === "paper-hero" && Math.abs(s.height - height) <= 2), `${at} ${s.name}: ${s.height} px tall, the window has ${want}`);
      assert.equal(Math.round(s.left), 0, `${at} ${s.name}: starts at the left edge`);
      assert.equal(Math.round(s.width), width, `${at} ${s.name}: reaches the right edge`);
      assert.deepEqual(s.out, [], `${at} ${s.name}: words outside their page`);
      assert.deepEqual(s.cut, [], `${at} ${s.name}: words cut off`);
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${at}: no sideways scroll`);
    // where words and a control share a corner, neither sits on the other
    const apart = await page.evaluate(() => { const a = document.querySelector(".wall-line"), g = document.createRange(); g.selectNodeContents(a); return document.querySelector(".wall-go a").getBoundingClientRect().left - g.getBoundingClientRect().right; });
    assert.ok(apart >= 8, `${at}: the marketplace's line and its button are ${apart} px apart`);
    await context.close();
  }
});

test("a phone gets at least a screen for each section, nothing off the side, and controls a thumb can hit", { skip, timeout: 60000 }, async () => {
  const { context, page } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  for (const s of await measure(page)) {
    assert.ok(s.height >= 844 - 64, `${s.name}: ${s.height} px`);
    assert.equal(Math.round(s.width), 390, `${s.name}: full width`);
    assert.deepEqual([...s.out, ...s.cut], [], `${s.name}: words outside or cut off`);
  }
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "no sideways scroll");
  const small = await page.evaluate(() => [...document.querySelectorAll("#home .spread a, #home .spread button")].filter((el) => el.offsetWidth && !el.closest(".order-note")).map((el) => ({ text: el.textContent.trim().slice(0, 30), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width })).filter((b) => b.h < 43.5 || b.w < 43.5));
  assert.deepEqual(small, [], "links and buttons at least 44 px");
  await context.close();
});

test("restAt: on to the page it was heading for, back only from a nudge, null when it is already there", () => {
  const stops = [0, 800, 1600, 1900];
  assert.equal(restAt(0, stops, 1), null);
  assert.equal(restAt(801, stops, 1), null, "within a pixel is there");
  assert.equal(restAt(100, stops, 1), 800, "one notch down turns the page");
  assert.equal(restAt(700, stops, -1), 0, "one notch up turns it back");
  assert.equal(restAt(820, stops, 1), 800, "a nudge does not");
  assert.equal(restAt(780, stops, -1), 800);
  assert.equal(restAt(1650, stops, 1), 1900, "the footer is a stop of its own");
  assert.equal(restAt(1950, stops, 1), 1900);
  assert.equal(restAt(10, [], 1), null);
});

test("the wheel turns one page at a time and always gets to the footer; the arrow keys stay free; reduced motion leaves scrolling alone", { skip, timeout: 120000 }, async () => {
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  const rest = async () => { // the window's position once it has not moved for 600 ms
    let last = -1, still = 0;
    for (let i = 0; i < 80 && still < 6; i++) { await page.waitForTimeout(100); const y = await page.evaluate(() => Math.round(scrollY)); still = y === last ? still + 1 : 0; last = y; }
    return last;
  };
  await page.mouse.move(700, 500);
  const stops = [];
  for (let i = 0; i < PAGES.length; i++) { await page.mouse.wheel(0, 100); stops.push(await rest()); }
  assert.deepEqual(stops, [...new Set(stops)].sort((a, b) => a - b), `each notch goes further (${stops})`);
  const { end, tops } = await page.evaluate(() => ({ end: document.documentElement.scrollHeight - innerHeight, tops: [...document.querySelectorAll("#home > section")].map((s) => Math.round(s.getBoundingClientRect().top + scrollY)) }));
  const head = await bar(page);
  stops.slice(0, -1).forEach((y, i) => assert.ok(Math.abs(y - (tops[i + 1] - head)) <= 2, `notch ${i + 1} rests with ${PAGES[i + 1]} under the header (${y})`));
  assert.ok(Math.abs(stops.at(-1) - end) <= 2, "the last notch shows the footer");
  await page.mouse.wheel(0, -100);
  assert.ok(await rest() < end, "and the wheel comes back up");
  const before = await page.evaluate(() => scrollY);
  await page.keyboard.press("ArrowUp");
  const after = await rest();
  assert.ok(after < before && before - after < 200, `an arrow key moves a line, not a page (${before} to ${after})`);
  await context.close();
  const calm = await open({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await calm.page.mouse.move(700, 500);
  await calm.page.mouse.wheel(0, 150);
  await calm.page.waitForTimeout(900);
  assert.equal(await calm.page.evaluate(() => scrollY), 150, "with reduced motion the window stays where the wheel left it");
  await calm.context.close();
});

test("the order on the page is the one the studio and The Remnant Room would make", async () => {
  const facts = await orderFacts({ root: ROOT });
  const agents = /<section class="spread spread-order"[\s\S]*?<\/section>/.exec(HTML)[0].replace(/&nbsp;/g, " ");
  assert.ok(agents.includes(`&ldquo;${ORDER}&rdquo;`));
  assert.ok(agents.includes(`<b>${facts.metres} m</b> of ${facts.cloth[0].fabric.toLowerCase()}, <b>£${facts.price.toFixed(2)}</b>`), "metres and price");
  for (const c of facts.cloth) {
    assert.ok(agents.includes(`${c.metres} m `) && agents.includes(`<span>${c.colour}<br><b>${c.stock} m</b></span>`), `${c.colour}: ${c.metres} m wanted, ${c.stock} m in stock`);
    assert.ok(c.stock >= c.metres, `${c.colour} is in stock`);
  }
  assert.ok(facts.makes.some((m) => m.id === "scarf"), "the shop does suggest the neck scarf for these offcuts");
  assert.equal((agents.match(/<svg class="cloth /g) || []).length, facts.lays.length, "one length of cloth for each layout");
});

test("the wall counts the marketplace as it is, and every photograph on it opens its own design", { skip, timeout: 60000 }, async () => {
  const makers = new Set(pieces.map((p) => p.maker)).size;
  const wall = /<section class="spread spread-wall"[\s\S]*?<\/section>/.exec(HTML)[0];
  assert.ok(wall.includes(`${pieces.length} designs by ${makers} makers`), `${pieces.length} designs by ${makers} makers`);
  assert.deepEqual([...wall.matchAll(/data-design="([^"]+)"/g)].map((m) => m[1]), WALL);
  assert.ok(WALL.every((id) => pieces.some((p) => p.id === id)) && new Set(WALL).size === WALL.length);
  assert.ok(new Set(WALL.map((id) => pieces.find((p) => p.id === id).maker)).size >= 12, "many makers, as the headline says");
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  const first = page.locator(".wall-shots a").first();
  const name = pieces.find((p) => p.id === WALL[0]).name;
  assert.equal(await first.locator("img").getAttribute("alt"), `${name}, ${pieces.find((p) => p.id === WALL[0]).maker}`);
  await first.click();
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "market" && document.querySelector("#mk-title").textContent);
  assert.equal(await page.textContent("#mk-title"), name);
  await context.close();
});

test("the paper doll puts on the cut-out you drop, in the colour that is on, and says why a drop cannot work", { skip, timeout: 60000 }, async () => {
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  const status = () => page.$eval("#paper-status", (el) => el.textContent);
  const worn = () => page.$eval("#manual img", (img) => img.getAttribute("src"));
  const chip = () => page.$eval(".piece.sleeve .actual img", (img) => img.getAttribute("src"));
  // start from the pearl top and the mini, whatever frame the film was on
  await page.click("#doll");
  await page.$eval(".reset", (b) => { if (!b.disabled) b.click(); });
  assert.match(await worn(), /tee-mini\.webp$/);
  await page.click(".piece.waist");
  assert.match(await status(), /^Camel waistcoat and mini skirt\./);
  assert.match(await worn(), /camel-mini\.webp$/);
  // sleeves on a waistcoat: refused, with the reason, and the waistcoat stays
  await page.click(".piece.sleeve");
  assert.match(await status(), /no sleeve zips\. Tap the waistcoat to take it off/);
  assert.match(await worn(), /camel-mini\.webp$/);
  assert.equal(await page.$eval(".piece.sleeve", (b) => b.classList.contains("no-zip")), true);
  await page.click(".piece.waist");
  assert.match(await worn(), /tee-mini\.webp$/);
  assert.equal(await page.$eval(".piece.sleeve", (b) => b.classList.contains("no-zip")), false);
  // the sleeves go on in the colour of the top, and the cut-out shows that pair
  await page.click(".piece.sleeve");
  assert.match(await status(), /^Pearl top with sleeves and mini skirt\./);
  assert.match(await worn(), /long-mini\.webp$/);
  assert.match(await chip(), /n-sleeves-480\.webp$/);
  await page.click("#doll"); // turn the top inside out: the black top, black sleeves
  assert.match(await worn(), /black-mini\.webp$/);
  assert.match(await chip(), /n-sleeves-ink-480\.webp$/);
  await page.click(".piece.sleeve"); // off again: the black top stays black
  assert.match(await worn(), /ink-mini\.webp$/);
  assert.match(await chip(), /n-sleeves-ink-480\.webp$/);
  // the waistcoat over a sleeved top says what came off and why
  await page.click(".piece.sleeve");
  await page.click(".piece.waist");
  assert.match(await status(), /^Camel waistcoat and mini skirt\. The sleeves came off with the top: a waistcoat has no sleeve zips\./);
  await context.close();
});
