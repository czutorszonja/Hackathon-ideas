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
import { MATCH, ORDER, matchFacts, orderFacts } from "../../scripts/home-blocks.mjs";
import { pieces } from "../js/collective-data.js";
import { heading, restAt } from "../js/page-by-page.js";
import { MARKS } from "../js/piece-marks.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const STUDIO = "http://127.0.0.1:8297/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };
const HTML = await readFile(path.join(STUDIO_DIR, "index.html"), "utf8");
const PAGES = ["paper-hero", "spread-story", "spread-mix", "spread-makers", "spread-order"];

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

test("How it works shows two designers' pieces drawn to match, with the numbers the drafting code makes", async () => {
  const facts = await matchFacts({ root: ROOT });
  assert.notEqual(facts.top.maker, facts.sleeves.maker, "two designers");
  assert.ok(Math.abs(facts.ownCm - facts.zipCm) > 1, `the top was redrawn (${facts.ownCm} to ${facts.zipCm} cm)`);
  const said = /<!-- match:start -->([\s\S]*?)<!-- match:end -->/.exec(HTML)[1].replace(/&nbsp;/g, " ").replace(/<\/?b>/g, "");
  assert.ok(said.includes(`A ${MATCH.word} by ${facts.top.maker}, sleeves by ${facts.sleeves.maker}.`));
  assert.ok(said.includes(`The armhole was ${Math.round(facts.ownCm * 10) / 10} cm round. Now one ${Math.round(facts.zipCm * 10) / 10} cm zip`), "the armhole before and after");
  // the homepage names the same two
  const mix = /<section class="spread spread-mix"[\s\S]*?<\/section>/.exec(HTML)[0].replace(/\s*<br>/g, " ");
  assert.ok(mix.includes(`Waistcoat by ${facts.top.maker}`) && mix.includes(`Sleeves by ${facts.sleeves.maker}`));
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

test("the marketplace opens on the visitor's own brief, says which button is the AI, and counts nobody", { skip, timeout: 60000 }, async () => {
  const market = /<div class="view" id="market"[\s\S]*?<div class="mk-foot/.exec(HTML)?.[0] || /<div class="view" id="market"[\s\S]*?<\/dialog>/.exec(HTML)[0];
  assert.doesNotMatch(HTML, /mk-wall|wall-shots/, "no picture wall before it");
  assert.doesNotMatch(market, /\b\d+ (designs|makers|pieces)\b/, "the marketplace keeps growing: no fixed counts");
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const { context, page } = await open({ viewport });
    await page.goto(`${STUDIO}#market`);
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "market");
    await page.waitForSelector(".mk-card");
    const at = await page.evaluate(() => {
      const box = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; };
      const paint = (q) => { const c = getComputedStyle(document.querySelector(q)); return `${c.backgroundColor} ${c.color}`; };
      return { h1: box("#market-h"), query: box("#mk-query"), find: box("#mk-search [type=submit]"), ask: box("#mk-ask"), how: box(".mk-how"), tools: box(".mk-meta"), card: box(".mk-card"),
        askPaint: paint("#mk-ask"), mainPaint: paint(".masthead .ask-btn, #ask-open, .ask-btn"), wide: document.documentElement.scrollWidth, headings: [...document.querySelectorAll("#market h1")].map((h) => h.textContent.trim()) };
    });
    assert.deepEqual(at.headings, ["Your style brief"]);
    assert.ok(at.h1.bottom <= at.query.top + 1 && at.query.bottom <= at.how.top + 1 && at.how.bottom <= at.tools.top + 1 && at.tools.bottom <= at.card.top, JSON.stringify(at));
    assert.ok(at.ask.bottom <= viewport.height && at.find.bottom <= viewport.height, "both buttons are on the first screen");
    assert.equal(at.askPaint, at.mainPaint, "Ask the studio looks the same here as in the menu bar");
    assert.ok(at.wide <= viewport.width, `nothing runs off the side at ${viewport.width}`);
    await context.close();
  }
  assert.match(HTML, /<b>Find pieces<\/b> searches the designs on this page\. <b>Ask the studio<\/b> opens the AI stylist/);
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${STUDIO}#market`);
  await page.waitForSelector(".mk-card");
  const card = page.locator(".mk-card").first(), id = await card.locator("[data-design], [data-id]").first().evaluate((el) => el.dataset.design || el.dataset.id).catch(() => null);
  await card.click();
  await page.waitForFunction(() => document.querySelector("#mk-title").textContent);
  if (id) assert.equal(await page.textContent("#mk-title"), pieces.find((p) => p.id === id).name);
  await context.close();
});

test("a design has two pictures, on the mannequin and on its hanger, and its two pieces are sold one by one or together", { skip, timeout: 90000 }, async () => {
  const two = pieces.filter((p) => p.parts.length > 1);
  assert.deepEqual(Object.keys(MARKS).sort(), two.map((p) => p.id).sort(), "every two-piece design has its numbers placed (scripts/collective-photos)");
  for (const [id, m] of Object.entries(MARKS)) for (const v of ["worn", "hung"]) assert.ok(m[v].marks.length === 2 && [...m[v].marks.flat(), m[v].cut].every((n) => n > 0 && n < 1), `${id} ${v}`);
  for (const sheet of new Set(pieces.map((p) => p.sheet || "editions"))) assert.equal((await readFile(path.join(STUDIO_DIR, `media/collective/${sheet}-hung.webp`))).toString("ascii", 8, 12), "WEBP");
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${STUDIO}#market`);
  await page.waitForSelector(".mk-card");
  const views = () => page.$$eval("#mk-grid .mk-card", (cards) => cards.map((c) => [c.querySelector(".mk-open").textContent, c.querySelector(".mk-photo .mk-image").dataset.view, c.querySelectorAll(".mk-photo .mk-num").length, c.querySelectorAll(".mk-offer").length]));
  // what zips on is shown zipping on; a top, a mini or shorts by themselves on a hanger; only a pair is numbered
  const zips = new Set(["sleeve", "skirt-length", "trouser-leg"]);
  for (const [name, view, nums, offers] of await views()) {
    const p = pieces.find((x) => x.name === name), pair = p.parts.length > 1;
    assert.equal(view, pair || zips.has(p.parts[0].kind) ? "worn" : "hung", name);
    assert.deepEqual([nums, offers], pair ? [2, 3] : [0, 0], name);
  }
  const card = page.locator(".mk-card", { hasText: "Opera maxi" });
  assert.deepEqual(await card.locator(".mk-offer b").allTextContents(), ["£25", "£25", "£35"]);
  await card.locator(".mk-turn").click();
  assert.equal(await card.locator(".mk-photo .mk-image").getAttribute("data-view"), "hung", "the arrow turns one picture");
  // one piece by itself: its own name, price and picture, and a licence for that piece only
  await card.locator(".mk-offer").nth(1).click();
  await page.waitForFunction(() => document.querySelector("#mk-piece").open && /£25/.test(document.querySelector("#mk-buy").textContent));
  assert.equal(await page.textContent("#mk-title"), "Opera maxi panel");
  assert.equal(await page.getAttribute("#mk-only", "aria-pressed"), "true");
  assert.ok(await page.locator(".mk-big .mk-veil").count() >= 1 && await page.locator(".mk-big .mk-num.is-off").count() === 1, "the mini steps back");
  await page.click("#mk-buy");
  await page.click("#mk-pay");
  assert.equal(await page.textContent("#mk-buy"), "Licensed");
  await page.click("#mk-whole");
  await page.waitForFunction(() => document.querySelector("#mk-title").textContent === "Opera maxi");
  assert.match(await page.textContent("#mk-buy"), /£35/, "the pair is not licensed with it");
  await page.click(".mk-arrow.is-on");
  assert.equal(await page.locator('.mk-thumb[aria-pressed="true"]').getAttribute("data-to"), "worn");
  await page.keyboard.press("Escape");
  // the preference holds for every card, and for the next visit
  await page.click('#mk-show [data-show="hung"]');
  assert.deepEqual([...new Set((await views()).map((v) => v[1]))], ["hung"]);
  await page.reload();
  await page.waitForSelector(".mk-card");
  assert.deepEqual([...new Set((await views()).map((v) => v[1]))], ["hung"]);
  assert.equal(await page.getAttribute('#mk-show [data-show="hung"]', "aria-pressed"), "true");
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
  // a real drag of the sleeves onto the waistcoat: the cut-out says why before it is tried, stays
  // down under the pointer, reads as held on the way, and the drop is refused with nothing left behind
  const centre = (sel, v = 0.5) => page.$eval(sel, (el, v) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height * v }; }, v);
  const lay = (sel) => page.$eval(`${sel} .actual`, async (el) => { // how the cut-out lies once any move under the pointer is over
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await Promise.allSettled(el.getAnimations().map((a) => a.finished));
    return getComputedStyle(el).transform;
  });
  const air = () => page.evaluate(() => ({ flying: document.querySelectorAll("#home .fly").length, held: document.querySelectorAll("#home .piece.held").length, drop: document.querySelector("#hero-loop").classList.contains("drop") }));
  assert.equal(await page.$eval(".piece.sleeve", (b) => b.title), "The waistcoat has no sleeve zips");
  const down = { sleeve: await lay(".piece.sleeve"), midi: await lay(".piece.midi") };
  const midi = await centre(".piece.midi .actual");
  await page.mouse.move(midi.x, midi.y);
  assert.notEqual(await lay(".piece.midi"), down.midi, "a cut-out that can zip on lifts under the pointer");
  const from = await centre(".piece.sleeve .actual"), to = await centre("#doll", 0.4);
  await page.mouse.move(from.x, from.y);
  assert.equal(await lay(".piece.sleeve"), down.sleeve, "one that cannot zip on stays down");
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
  assert.deepEqual(await air(), { flying: 1, held: 1, drop: true }, "mid-drag the cut-out is in the air over the doll");
  assert.equal(await page.$eval(".piece.sleeve .actual", (el) => getComputedStyle(el).opacity), "0.42", "a dragged piece reads as held, zip or no zip");
  await page.mouse.up();
  assert.deepEqual(await air(), { flying: 0, held: 0, drop: false }, "after the refused drop nothing is flying, held or lit");
  assert.equal(await status(), "The waistcoat has no sleeve zips. Tap the waistcoat to take it off, then try the sleeves.");
  assert.equal(await page.$eval(".piece.sleeve", (b) => b.title), "The waistcoat has no sleeve zips");
  assert.match(await worn(), /camel-mini\.webp$/, "the waistcoat stays on");
  await context.close();
});

test("playing the film again clears a refusal, whether the film was running or the visitor was dressing", { skip, timeout: 120000 }, async () => {
  const { context, page } = await open({ viewport: { width: 1440, height: 900 } });
  const status = () => page.$eval("#paper-status", (el) => el.textContent);
  const film = () => page.evaluate(() => ({ button: document.querySelector(".loop-toggle").textContent, tools: !document.querySelector(".tools").hidden, fitting: document.querySelector("#hero-loop").classList.contains("fitting") }));
  // the loose sleeves at the side look the same for the whole film, whatever top is on the mannequin
  await page.evaluate(() => {
    const label = document.querySelector("#loop-label"), chip = document.querySelector(".piece.sleeve .actual img"); window.seen = {};
    const note = () => { (window.seen[label.textContent] = window.seen[label.textContent] || []).push(`${chip.getAttribute("src")} ${chip.closest(".piece").className}`); };
    note(); new MutationObserver(note).observe(label, { childList: true, characterData: true, subtree: true }); new MutationObserver(note).observe(chip, { attributes: true, attributeFilter: ["src"] });
  });
  // the film reaches a waistcoat: sleeves tried on it are refused, which stops the film though nobody is dressing
  await page.waitForFunction(() => /^Waistcoat/.test(document.querySelector("#loop-label").textContent), null, { timeout: 60000 });
  const seen = await page.evaluate(() => window.seen);
  assert.ok(seen["Long-sleeve midi dress"] && seen["Long-sleeve jumpsuit"], `the black looks have played: ${Object.keys(seen)}`);
  assert.deepEqual([...new Set([...Object.values(seen).flat(), await page.evaluate(() => { const chip = document.querySelector(".piece.sleeve .actual img"); return `${chip.getAttribute("src")} ${chip.closest(".piece").className}`; })])], ["media/hero/stills/flat/n-sleeves-480.webp piece sleeve"]);
  await page.click(".piece.sleeve");
  assert.match(await status(), /no sleeve zips\. Tap the waistcoat to take it off/);
  assert.deepEqual(await film(), { button: "Play film", tools: false, fitting: false });
  await page.click(".loop-toggle");
  assert.equal(await status(), "", "nothing left to announce once the film plays");
  assert.deepEqual(await film(), { button: "Pause film", tools: false, fitting: false });
  // and the same after a fitting
  await page.click("#doll");
  await page.$eval(".reset", (b) => { if (!b.disabled) b.click(); });
  await page.click(".piece.waist");
  await page.click(".piece.sleeve");
  assert.match(await status(), /no sleeve zips\. Tap the waistcoat to take it off/);
  assert.deepEqual(await film(), { button: "Play film", tools: true, fitting: true });
  await page.click(".loop-toggle");
  assert.equal(await status(), "");
  assert.deepEqual(await film(), { button: "Pause film", tools: false, fitting: false });
  await context.close();
});

// ---------------------------------------------------------------- the founder's notes of 24 Dec 2026

test("heading: a glide is read whole, so a stray event the other way at its end does not turn the page back", () => {
  let sum = 0, dir = 0;
  for (const [deltaY, gap] of [[40, 999], [60, 16], [30, 16], [8, 16], [-2, 16], [-1, 16]]) [sum, dir] = heading(sum, deltaY, gap);
  assert.equal(dir, 1, "the glide went down; its last two events pointed up");
  [sum, dir] = heading(sum, -50, 500);
  assert.equal(dir, -1, "a pause starts a new gesture");
  assert.equal(sum, -50);
  [sum, dir] = heading(0, 100, 0);
  assert.equal(dir, 1, "one notch of a wheel is a gesture of its own");
});

test("the menu has a Home link, the bar spans the window, and the story page is the photograph and the words", { skip, timeout: 120000 }, async () => {
  for (const [width, height] of [[1920, 900], [1440, 900]]) {
    const { context, page } = await open({ viewport: { width, height } });
    const at = `${width}x${height}`;
    const m = await page.evaluate(() => {
      const box = (sel) => { const b = document.querySelector(sel).getBoundingClientRect(); return { left: b.left, right: b.right }; };
      const links = [...document.querySelectorAll(".site-nav .nav-links a")].map((a) => [a.textContent.trim(), a.getAttribute("href"), a.getAttribute("aria-current")]);
      const photo = getComputedStyle(document.querySelector("#home .story-photo"));
      return { links, inner: box(".masthead-inner"), brand: box(".masthead .brand"), ask: box("#ask-open"), print: box("#home .print"), h1: box("#hero-h"),
        doll: !!document.querySelector("#home .spread-story .story-doll, #home .spread-story .actual"), clip: photo.clipPath, storyImages: document.querySelectorAll("#home .spread-story img").length };
    });
    assert.deepEqual(m.links[0], ["Home", "#home", "page"], `${at}: Home is the first link and is marked on the home page`);
    assert.deepEqual(m.links.map((l) => l[0]), ["Home", "Create", "Marketplace", "Seamstresses", "How it works", "AI setup"]);
    assert.ok(m.inner.left <= 1 && m.inner.right >= width - 1, `${at}: the bar runs the width of the window (${m.inner.left} to ${m.inner.right})`);
    assert.ok(m.brand.left <= width * 0.04, `${at}: the logo sits at the left edge of the page (${m.brand.left})`);
    assert.ok(m.ask.right >= width * 0.94, `${at}: the menu reaches the right edge of the page (${m.ask.right})`);
    // the hero's words start clear of the kraft sheet's cut edge and end inside the window
    assert.ok(m.print.left >= width * 0.5435 + 20, `${at}: the words start in from the cut edge (${m.print.left})`); // the block is turned 3 degrees, so its box is a little wider than its left edge
    assert.ok(m.h1.right <= width, `${at}: the headline ends inside the window (${m.h1.right})`);
    // the story page: one photograph, no cut-out, a straight edge
    assert.equal(m.doll, false, `${at}: no paper cut-out on the story page`);
    assert.equal(m.storyImages, 1);
    assert.equal(m.clip, "none", `${at}: the photograph has a straight edge`);
    // the Home link goes home from another view
    await page.click('.site-nav a[href="#how"]');
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "how");
    await page.click('.site-nav a[href="#home"]');
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "home");
    assert.equal(await page.evaluate(() => document.querySelector('.site-nav a[href="#home"]').getAttribute("aria-current")), "page");
    await context.close();
  }
});
