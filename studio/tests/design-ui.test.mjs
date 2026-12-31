// The design workspace and the homepage opening in a real browser (Playwright's Chromium), final
// plan section 8 and 10.3 (WP-5): at 390 px nothing scrolls sideways (homepage, chat with pictures,
// look, options strip, Lookbook), in light and dark, with reduced motion respected; every control has a
// name and works from the keyboard; the chat takes 3 pictures and refuses a 4th; the look card after
// a scripted makeDesign, and without WebGL; the options strip and Develop this; the Lookbook's five
// shots, Escape and focus; the capsule lookbook; ?look=<id>; and the home contract (BUILD-CAPSULE §4 C3A: the hero loop,
// the H1, Try the sample, How it works in five frames, the credits). The pictures here are plain colour squares made by
// the test: no reference photos are used.
// Skipped where Playwright or its Chromium is not installed.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { PRESETS } from "../js/config.js";
import { ORDER } from "../../scripts/home-blocks.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const STUDIO = "http://127.0.0.1:8298/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".md": "text/markdown" };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

// ---- a solid-colour PNG, so the tray has real image files to shrink ----
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function png(r, g, b, size = 48) {
  const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td)); return Buffer.concat([len, td, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: size }, () => [r, g, b]).flat())]);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const PHOTOS = [[200, 60, 60], [60, 160, 90], [70, 90, 210], [220, 200, 40]].map(([r, g, b], i) => ({ name: `colour-${i + 1}.png`, mimeType: "image/png", buffer: png(r, g, b) }));

async function newContext({ viewport = { width: 1280, height: 900 }, scheme = "light", reduced = false, webgl = true } = {}) {
  const context = await browser.newContext({ viewport, colorScheme: scheme, reducedMotion: reduced ? "reduce" : "no-preference" });
  await context.route(/^http:\/\/(127\.0\.0\.1:8298|\[::1\]:808[23])\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:8298") { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO_DIR)) { await route.fulfill({ status: 404, body: "" }); return; }
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  if (!webgl) await context.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  return context;
}

async function open(context, query = "#create") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${STUDIO}${query}`);
  await page.waitForFunction(() => document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount);
  return { page, errors };
}

/** Start the 3D now and wait for its controller. */
async function stage(page) {
  await page.evaluate(() => document.querySelector("#preview").scrollIntoView());
  await waitController(page);
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ motion: "still" }); });
}
/** Wait for the 3D controller (waitForFunction cannot await an import, so poll). */
async function waitController(page) {
  for (let i = 0; i < 240; i++) {
    if (await page.evaluate(async () => !!(await import("./js/app.js")).App.page.previewController)) return;
    await page.waitForTimeout(250);
  }
  throw new Error("the 3D preview did not start");
}

const F = (colour, side2, print = "plain") => ({ side1: { print, colour }, side2: { colour: side2 } });
const DESIGN = {
  name: "SHARD",
  brief: { concept: "One bare shoulder answered by one sculpted sleeve", silhouette: "Asymmetric crop, one balloon sleeve, a diagonal wrap midi", fabric: "Crisp bodice, fluid sleeve",
    borrowed: [{ from: "photo1", take: "one bare shoulder", into: "bodice" }, { from: "photo2", take: "volume at the elbow", into: "sleeve" }, { from: "words", take: "a wrap that opens", into: "skirt" }] },
  note: "One shoulder is bare and the other carries a single sculpted sleeve. The wrap skirt follows the same diagonal.",
  asymmetric: true, // asked for with the photos ("one bare shoulder"): kept as designed; SZUGAR is symmetric by default
  pieces: [
    { kind: "bodice", cut: { body: { length: "crop", fit: "bodycon" }, asym: { side: "right", strapless: true } }, faces: F("black", "graphite") },
    { kind: "sleeve", cut: { sleeve: { sides: "left", profile: "sculpted", length: "wrist" } }, faces: F("silver", "black", "chrome"), drape: "fluid" },
    { kind: "skirt-base", cut: {}, faces: F("signal", "pearl") },
    { kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "straight" }, wrap: { overlapCm: 20, side: "right" }, asym: { side: "left", hemCm: 26 } }, faces: F("signal", "pearl") },
  ],
};
const OPTIONS = { name: "EVENING", brief: { concept: "Three directions for an evening top", silhouette: "varied" }, note: "Three directions.", looks: [
  { name: "BELL", direction: "Volume at the wrist on armlets", pieces: [{ kind: "bodice", cut: { body: { length: "crop", fit: "bodycon" }, neck: { style: "halter" }, shoulder: { style: "none", armlets: true } } }, { kind: "sleeve", cut: { sleeve: { profile: "bell", folds: "flared" } } }] },
  { name: "COLUMN", direction: "A long fluid tunic, no sleeves", pieces: [{ kind: "bodice", cut: { body: { length: "tunic", fit: "relaxed" }, shoulder: { style: "none" } }, drape: "fluid" }] },
  { name: "SHELL", direction: "Sharp shoulders over a knee pencil", pieces: [{ kind: "bodice", cut: { shoulder: { style: "sharp" } } }, { kind: "skirt-base", cut: {} }, { kind: "skirt-length", cut: { skirt: { silhouette: "pencil", length: "knee" } } }] },
] };
const make = (page, mode, design) => page.evaluate(async ([mode, d]) => {
  const { App } = await import("./js/app.js");
  const r = App.page.makeDesign({ mode, scope: mode === "edit" ? "silhouette" : "new", design: JSON.stringify(d) });
  return { ok: r.ok, reason: r.reason };
}, [mode, design]);
/** Pictures in the chat, as "Add a picture" puts them there. */
const addPhotos = async (page, n) => { await page.waitForSelector("#ask-picture", { timeout: 30000 }); await page.setInputFiles("#ask-picture-file", PHOTOS.slice(0, n)); };
const thumbs = (page, n) => page.waitForFunction((k) => document.querySelectorAll("#ask-tray img").length === k, n);
const wideOnes = (page) => page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, out: [...document.querySelectorAll("body *")].filter((n) => { const r = n.getBoundingClientRect(); return r.width && r.right > innerWidth + 1 && getComputedStyle(n).position !== "fixed" && !(n.parentElement && n.parentElement.closest(".os-row")); }).slice(0, 4).map((n) => `${n.tagName}.${n.className}`) }));
const assertNoSideScroll = async (page, where) => { const w = await wideOnes(page); assert.ok(w.sw <= w.iw, `${where}: scrollWidth ${w.sw} > ${w.iw} (${w.out.join(", ")})`); };
const PHONE = { width: 390, height: 844 };
/** Open How it was designed (closed by default under the look's name). */
/** How it was designed: at the end of the Sewing patterns panel. */
const openHow = (page) => page.evaluate(() => { location.hash = "#make"; const d = document.querySelector("#look-how details.lc-brief"); if (d) d.open = true; });


// ---------------------------------------------------------------------------

test("the home (23 Dec 2026): the hero loop, the label and H1, Try the sample and What the agents do, then a full page each for the story, the makers, one real order, the marketplace and How it works", async () => {
  const html = await readFile(path.join(STUDIO_DIR, "index.html"), "utf8");
  assert.doesNotMatch(html, /hero-film|film-video|class="film"/, "no hero film, its script or its poster");
  assert.doesNotMatch(html, /media\/hero\/stills\/lode-|Lode/, "no Lode still, preload or words");
  // the hero loop: nine pictures, the first in the markup with its AVIF and WebP, the rest fetched later
  const loop = /<figure class="home-figure hero-loop" id="hero-loop"[\s\S]*?<\/figure>/.exec(html);
  assert.ok(loop, "the hero loop <figure>");
  const frames = [...loop[0].matchAll(/<picture class="loop-frame[^"]*" data-label="([^"]+)"[^>]*>([\s\S]*?)<\/picture>/g)];
  assert.deepEqual(frames.map((m) => m[1]), ["Tee + mini", "Long sleeves zip on", "The midi length zips on", "Long-sleeve midi dress", "Pieces apart", "Long-sleeve jumpsuit", "Wide legs zip on", "Waistcoat wide-leg jumpsuit", "Waistcoat + pencil skirt"]);
  assert.match(frames[0][2], /<source type="image\/avif" srcset="media\/hero\/stills\/tee-mini-400\.avif 400w, media\/hero\/stills\/tee-mini-780\.avif 780w, media\/hero\/stills\/tee-mini-1200\.avif 1200w"/);
  const img = /<img [^>]*>/.exec(frames[0][2])[0];
  for (const want of [/src="media\/hero\/stills\/tee-mini-780\.webp"/, /tee-mini-400\.webp 400w/, /width="1200"/, /height="1500"/, /fetchpriority="high"/, /alt="Tee \+ mini: the Pearl crew top over the Ink mini[^"]*"/]) assert.match(img, want);
  for (const m of frames.slice(1)) {
    assert.doesNotMatch(m[2], /\ssrc(set)?="/, `${m[1]}: fetched by js/views.js after load (data-src), not by the markup`);
    assert.match(m[2], /data-src="media\/hero\/stills\/[a-z-]+-780\.webp"/, m[1]);
  }
  assert.match(loop[0], /<p class="loop-end" aria-hidden="true">A few pieces\.<br>Endless outfits\.<\/p>/, "the loop ends on the headline");
  assert.match(loop[0], /<button type="button" class="loop-toggle linklike" hidden aria-controls="hero-loop">Pause<\/button>/, "a Pause button (shown by js/views.js)");
  assert.match(html, /<link rel="preload" as="image" type="image\/avif" imagesrcset="media\/hero\/stills\/tee-mini-400\.avif 400w[^"]*"[^>]*fetchpriority="high"/);
  assert.match(html, /<link rel="stylesheet" href="styles\.css">\s*<link rel="stylesheet" href="css\/home\.css">/, "css/home.css right after styles.css");
  // the Studio itself (js/app.js) is no longer a script of the page: js/views.js imports it when it
  // is needed (BUILD 2C step 2, lazy boot); the chapters and their script are gone
  assert.doesNotMatch(html, /src="js\/app\.js"/, "js/app.js is imported by js/views.js, not loaded by the page");
  assert.doesNotMatch(html, /editorial\.(js|css)|id="chapters"|data-editorial/, "no editorial chapters");
  assert.match(html, /<script type="module" src="js\/views\.js"><\/script>/);
  assert.match(html, /<h1 id="hero-h" data-view-heading>A few pieces\. Endless&nbsp;outfits\.<\/h1>/);
  // the home leads with the agentic idea: a label over the H1, and the agents one press away
  assert.match(html, /<p class="home-eyebrow">An open agentic website<\/p>\s*<h1 id="hero-h"/);
  assert.match(html, /<div class="hero-actions">\s*<a class="btn primary home-sample" href="\?sample=capsule#create">Try the sample<\/a>\s*<a class="btn ghost home-all" href="#agents">What the agents do<\/a>/);
  // the pages after it, in order
  const homeView = /<div class="view view-home" id="home"[\s\S]*?\n {4}<\/div>\n/.exec(html)[0];
  assert.deepEqual([...homeView.matchAll(/<section class="([^"]+)"/g)].map((m) => m[1]), ["paper-hero", "spread spread-story", "spread spread-mix", "spread spread-makers", "spread spread-order"]);
  assert.deepEqual([...homeView.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]), ["From paper tabs to press&nbsp;studs.", "Mix and match, made to&nbsp;fit.", "Meet the agents.", "What the agents do"]);
  // What the agents do: one order from the request to the leftovers, then the facts and the public files
  const agents = /<section class="spread spread-order" id="agents"[\s\S]*?<\/section>/.exec(html)[0];
  assert.match(agents, /<h2 id="agents-h">What the agents do<\/h2>/);
  assert.deepEqual([...agents.matchAll(/<p class="order-say">&ldquo;([^<]+)&rdquo;<\/p>/g)].map((m) => m[1]), [ORDER, "What can I make from the leftovers?"], "what the visitor says");
  assert.match(agents, /You can undo it\./);
  assert.match(agents, /Contact The Remnant Room on your behalf\?/);
  assert.match(agents, /The assistant asks you first\./);
  assert.match(agents, /you confirm the bag there/);
  assert.match(agents, /With your own AI key, the chat goes straight from your browser to your provider\. With no key, a small script on this site answers, and keeps nothing\./);
  assert.match(agents, /<a target="_blank" rel="noopener" data-shop-link>The Remnant Room<\/a> is a second website/);
  assert.match(agents, /<button type="button" class="btn primary agents-ask" data-ux-ask aria-controls="assistant">Ask the assistant<\/button>/);
  for (const link of ['<a href="#chat">Full-page chat</a>', '<a href="ai.html">Your AI setups</a>', '<a href="agent-manifest.json">Agent manifest</a>', '<a href="szugar_studio.network.json">Agent network (JSON)</a>']) assert.ok(agents.includes(link), link);
  assert.doesNotMatch(agents, /<li><p|<h3|frame-n/, "one scene, not a row of titled boxes");
  // the 47 grid and the featured look left the home (the 47 stay on collection/index.html)
  assert.doesNotMatch(html, /class="home-grid|id="garments"|capsule-grid:start|class="g47"|g47-panel/);
  // the marketplace opens on the visitor's own brief; the twelve basics laid flat are on How it works
  assert.match(html, /<h1 id="market-h" data-view-heading><label for="mk-query">Your style brief<\/label><\/h1>/);
  // no featured look, and no Collection link in the header
  assert.doesNotMatch(html, /class="home-feature|id="feature-h"/);
  assert.doesNotMatch(/<nav class="site-nav"[\s\S]*?<\/nav>/.exec(html)[0], /collection\//);
  // the #how view: one heading, the five frames (the last two close-ups side by side), one primary action
  const hv = /<div class="view view-how"[\s\S]*?<\/div>\s*\n\s*<!-- Ask/.exec(html)[0];
  assert.match(hv, /<h1 id="how-h" data-view-heading>How it works<\/h1>/);
  assert.equal((hv.match(/<figure>/g) || []).length, 5);
  assert.deepEqual([...hv.matchAll(/<h2 class="frame-h"><span class="frame-n">\d<\/span> ([^<]+)<\/h2>/g)].map((m) => m[1]), ["Zip on", "Snap together", "New shape", "Turn it inside out", "Grows with you"]);
  assert.match(hv, /<div class="frame-pair"><picture>[\s\S]*?how-tabs-400\.webp[\s\S]*?<\/picture><picture>[\s\S]*?how-lacing-400\.webp/, "the waist tab close-up with the lacing close-up beside it");
  assert.match(hv, /Grows with you<\/h2><p>Each side takes in or lets out 5 cm/);
  assert.match(hv, /<a class="btn primary" href="\?sample=capsule#create">Try the sample<\/a>/);
  const flat = /<section class="how-pieces wrap" id="basics"[\s\S]*?<\/section>/.exec(hv)[0];
  assert.match(flat, /<h2 id="pieces-flat-h">The basics<\/h2>/);
  assert.equal((flat.match(/<li class="flat-piece"/g) || []).length, 12);
  // what the home no longer carries (UX-PLAN package B task 3)
  for (const gone of [/class="eyebrow/, /class="promises/, /class="bands"/, /class="signoff/, /footer-stamp/, /footer-motto/, /Puzzleware in four moves/, /hero-privacy/]) assert.doesNotMatch(html, gone);
  assert.match(html, /id="knowledge-credits">Design method and vocabulary adapted from Pattern Making Skill \(MIT\)[^<]*<a href="skills\/ATTRIBUTION\.md">/);
  assert.match(html, /Pictures you add to the chat stay in this browser tab and go only to your AI provider, when you ask for a design from them\. If you speak, your browser turns your voice into words; this site never gets the sound\./, "where pictures and voice go is said on the page");
});

test("at 390 px nothing scrolls sideways: homepage, chat, look, options and the Lookbook, light and dark", { skip, timeout: 240000 }, async () => {
  for (const scheme of ["light", "dark"]) {
    const context = await newContext({ viewport: PHONE, scheme });
    const home = await context.newPage();
    await home.goto(STUDIO);
    await home.waitForFunction(() => document.documentElement.dataset.currentView === "home");
    await assertNoSideScroll(home, `${scheme} homepage`);
    await home.close();
    const { page, errors } = await open(context);
    // one cream look, also on a device set to dark
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const lum = (bg.match(/\d+/g) || []).slice(0, 3).map(Number).reduce((a, v) => a + v, 0) / 3;
    assert.ok(lum > 200, `${scheme} ground ${bg}`);
    await stage(page);
    await addPhotos(page, 3);
    await thumbs(page, 3);
    assert.equal((await make(page, "create", DESIGN)).ok, true);
    await page.waitForFunction(() => document.querySelector("#look-card .lc-name").textContent === "Shard");
    await assertNoSideScroll(page, `${scheme} chat and look`);
    assert.equal((await make(page, "options", OPTIONS)).ok, true);
    await page.waitForFunction(() => document.querySelectorAll("#options-strip .os-card").length === 3);
    await assertNoSideScroll(page, `${scheme} options strip`);
    // the three cards sit in one row (on a phone it scrolls sideways inside the strip, never the page)
    const tops = await page.evaluate(() => [...document.querySelectorAll("#options-strip .os-card")].map((c) => Math.round(c.getBoundingClientRect().top)));
    assert.equal(new Set(tops).size, 1, `one row: ${tops}`);
    await openHow(page);
    await page.click("#look-how [data-lookbook]");
    await page.waitForFunction(() => document.querySelector("#lookbook[open]"));
    await assertNoSideScroll(page, `${scheme} Lookbook`);
    const dialogWide = await page.evaluate(() => { const d = document.querySelector("#lookbook"); return d.scrollWidth - d.clientWidth; });
    assert.ok(dialogWide <= 0, `the Lookbook scrolls sideways by ${dialogWide}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the chat takes 3 pictures and says so at a 4th; Remove works from the keyboard; the page's state holds only their number", { skip, timeout: 120000 }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context);
  await addPhotos(page, 0);
  assert.equal(await page.isHidden("#ask-tray"), true, "no empty slots before a picture is added");
  await addPhotos(page, 4);
  await thumbs(page, 3);
  await page.waitForFunction(() => document.querySelector("#ask-note").textContent === "Only the first 3 were added.");
  await page.setInputFiles("#ask-picture-file", PHOTOS.slice(3));
  await page.waitForFunction(() => document.querySelector("#ask-note").textContent === "3 pictures fit in one message. Remove one to add another.");
  assert.deepEqual(await page.locator("#ask-tray img").evaluateAll((n) => n.map((x) => x.alt)), ["Reference picture 1", "Reference picture 2", "Reference picture 3"]);
  // nothing about the pictures reaches the page state but their number
  const st = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return JSON.stringify(App.page.getState()); });
  assert.doesNotMatch(st, /data:image/);
  assert.match(st, /"references":\{"count":3/);
  // Remove picture 1 by the keyboard: the others move up, and the message box has the focus
  await page.focus('[data-drop-picture="1"]');
  await page.keyboard.press("Enter");
  await thumbs(page, 2);
  assert.equal(await page.evaluate(() => document.activeElement.id), "ns-input");
  assert.match(await page.textContent("#ask-note"), /^Say what you like about it/);
  assert.deepEqual(errors, []);
  await context.close();
});

test("every control in the workspace has a name", { skip, timeout: 120000 }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context);
  await stage(page);
  await addPhotos(page, 2);
  await thumbs(page, 2);
  assert.equal((await make(page, "create", DESIGN)).ok, true);
  assert.equal((await make(page, "options", OPTIONS)).ok, true);
  await page.waitForFunction(() => document.querySelectorAll("#options-strip .os-card").length === 3);
  const unnamed = await page.evaluate(() => {
    const by = (n) => (n.getAttribute("aria-labelledby") || "").split(/\s+/).map((id) => (id && document.getElementById(id) ? document.getElementById(id).textContent : "")).join(" ").trim();
    const name = (n) => (n.getAttribute("aria-label") || by(n) || (n.labels && [...n.labels].map((l) => l.textContent).join(" ")) || n.textContent || n.getAttribute("title") || "").trim();
    return [...document.querySelectorAll("#create :is(button, input, textarea, select, a, summary), #ask-tools :is(button, input), #ask-tray button")]
      .filter((n) => !name(n)).map((n) => n.outerHTML.slice(0, 80));
  });
  assert.deepEqual(unnamed, []);
  assert.deepEqual(errors, []);
  await context.close();
});

test("after a scripted makeDesign: the look's name and status, its entry in History, and How it was designed (note, terms, borrowed, pattern, brief)", { skip, timeout: 120000 }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context);
  await stage(page);
  await addPhotos(page, 2);
  await thumbs(page, 2);
  assert.equal((await make(page, "create", DESIGN)).ok, true);
  await page.waitForFunction(() => document.querySelector("#look-card .lc-name").textContent === "Shard");
  assert.match(await page.textContent("#look-card .lc-status"), /^Your design · (Sample figure|Fitted to your measurements)$/);
  await openHow(page);
  assert.equal(await page.textContent("#look-how .lc-brief summary .more__line"), "How it was designed");
  assert.equal(await page.textContent("#look-how .lc-note"), DESIGN.note);
  assert.ok((await page.locator("#look-how .lc-terms li").allTextContents()).includes("one shoulder"));
  const borrowed = await page.locator("#look-how .lc-borrowed li").allTextContents();
  assert.deepEqual(borrowed, ["one bare shoulder → bodice", "volume at the elbow → sleeve", "a wrap that opens → skirt"]);
  assert.equal(await page.getAttribute("#look-how .lc-borrowed li:first-child", "aria-label"), "From photo 1: one bare shoulder, into the bodice");
  assert.match(await page.textContent("#look-how .lc-pattern"), /^Patterns ready for (all 4 pieces|\d of 4 pieces)\./);
  assert.equal(await page.getAttribute("#look-how .lc-pattern", "href"), "#make");
  assert.match(await page.textContent("#look-how .lc-brief"), /ConceptOne bare shoulder answered by one sculpted sleeve/);
  assert.match(await page.textContent("#look-how .lc-brief .lc-credit"), /GarmentCode \(MIT\).*Credits and licences/);
  // the compact copy follows the look (look-card unhides and fills it; the Ask sheet itself shows only
  // heading, line and chat, UX-PLAN 2.4, so ask.css keeps the card out of the open sheet)
  assert.equal(await page.getAttribute("#look-mini", "hidden"), null);
  assert.equal(await page.textContent("#look-mini .lm-name"), "Shard");
  // Outline view is in the View menu, on the page's preview
  await page.click("#view-menu summary");
  await page.check("#p-outline");
  assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.previewController.outline), true);
  await page.uncheck("#p-outline");
  await page.keyboard.press("Escape");
  // the design is in History, with its name and a small picture
  await page.click('.studio-tabs a[data-studio-tab="history"]');
  await page.waitForFunction(() => /Shard/.test(document.querySelector("#history-list").textContent) && document.querySelector("#history-list img"), null, { timeout: 20000 });
  assert.deepEqual(errors, []);
  await context.close();
});

test("without WebGL the look keeps its name and note, and offers no Lookbook", { skip, timeout: 60000 }, async () => {
  const context = await newContext({ viewport: PHONE, webgl: false });
  const { page, errors } = await open(context);
  await waitController(page);
  assert.equal((await make(page, "create", DESIGN)).ok, true);
  await page.waitForFunction(() => document.querySelector("#look-card .lc-name").textContent === "Shard");
  await openHow(page);
  assert.equal(await page.locator("#look-how [data-lookbook]").count(), 0);
  assert.equal(await page.textContent("#look-how .lc-note"), DESIGN.note);
  await assertNoSideScroll(page, "no WebGL");
  assert.deepEqual(errors, []);
  await context.close();
});

test("options: 2-3 neutral cards side by side, and Develop this makes that look current", { skip, timeout: 120000 }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context);
  await stage(page);
  const before = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return [App.page.getState().look?.signature, App.page.previewController.meshHash()]; });
  assert.equal((await make(page, "options", OPTIONS)).ok, true);
  await page.waitForFunction(() => document.querySelectorAll("#options-strip .os-shots img").length === 6, null, { timeout: 60000 });
  assert.equal(await page.isVisible("#options-strip"), true);
  assert.equal(await page.textContent("#options-h"), "3 directions");
  assert.deepEqual(await page.locator("#options-strip .os-dir").allTextContents(), OPTIONS.looks.map((L) => L.direction));
  // the stage did not change for the snapshots
  const after = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return [App.page.getState().look?.signature, App.page.previewController.meshHash()]; });
  assert.deepEqual(after, before);
  // one neutral colour: the snapshots are made from the pearl drafts
  const neutral = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return [1, 2, 3].every((n) => App.page.lookPreviewDrafts(n, { neutral: true }).every((d) => d.faces.side1.colors[0] === "#E6E3DE")); });
  assert.equal(neutral, true);
  await page.focus('[data-develop="2"]');
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector("#look-card .lc-name").textContent === "Column");
  assert.match(await page.textContent("#options-msg"), /^COLUMN is on the figure now/);
  assert.equal(await page.getAttribute('[data-develop="2"]', "aria-pressed"), "true");
  assert.deepEqual(await page.locator("#look-mini .lc-chip").allTextContents(), ["Option 2", "developed"]);
  // beside the chat the directions make way for the one that is developed; Hide puts new ones away too
  assert.equal(await page.isVisible("#options-strip"), false);
  assert.equal((await make(page, "options", OPTIONS)).ok, true);
  await page.click("#options-strip [data-hide-options]");
  assert.equal(await page.isHidden("#options-strip"), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test("the Lookbook shows 5 shots with one signature, plays its flipbook, closes with Escape and gives focus back", { skip, timeout: 180000 }, async () => {
  const second = PRESETS.filter((p) => !p.legacy)[1] || PRESETS[1];
  for (const reduced of [false, true]) {
    const context = await newContext({ reduced });
    const { page, errors } = await open(context);
    await stage(page);
    // a look other than the opening one is a result: How it was designed (and See lookbook) appear
    await page.evaluate(async (id) => { const { App } = await import("./js/app.js"); App.page.usePreset(id); }, second.id);
    await openHow(page);
    await page.waitForFunction(() => document.querySelector("#look-how [data-lookbook]"));
    await page.focus("#look-how [data-lookbook]");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector("#lookbook[open]"));
    assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.preview.lookbook), true);
    assert.equal(await page.textContent("#lookbook-h"), second.name || second.label);
    assert.deepEqual(await page.locator("#lookbook [data-shot]").evaluateAll((n) => n.map((x) => x.dataset.shot)), ["front", "back", "side", "movement", "detail"]);
    await page.waitForFunction(() => document.querySelectorAll("#lookbook [data-shot] img").length === 5 && !document.querySelector("[data-lb-play]").disabled, null, { timeout: 90000 });
    // one quiet line, not engineering noise under every shot; the signature rides on it as data
    assert.equal(await page.locator("#lookbook .lb-sig").count(), 1);
    assert.equal(await page.textContent("#lookbook .lb-sig"), "Same garment in every shot");
    assert.match(await page.getAttribute("#lookbook .lb-sig", "data-signature"), /^sg-[0-9a-f]{8}$/);
    assert.ok((await page.textContent('#lookbook [data-shot="detail"] .lb-cap')).length > 10, "the detail says what it shows");
    // the flipbook: playing (and a Pause button), or one frame and Play under reduced motion
    const play = await page.textContent("[data-lb-play]");
    assert.equal(play, reduced ? "Play" : "Pause");
    const src0 = await page.getAttribute('#lookbook [data-shot="movement"] img', "src");
    if (reduced) await page.click("[data-lb-play]");
    await page.waitForTimeout(500);
    assert.notEqual(await page.getAttribute('#lookbook [data-shot="movement"] img', "src"), src0, "the frames move once playing");
    assert.equal(await page.evaluate(() => document.activeElement.closest("#lookbook") !== null), true);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("#lookbook[open]"));
    assert.equal(await page.evaluate(() => document.activeElement.dataset.fk), "c-lookbook");
    assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.preview.lookbook), false);
    // the assistant opens it with set_preview, and can close it
    await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ lookbook: true }); });
    await page.waitForFunction(() => document.querySelector("#lookbook[open]"));
    await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ lookbook: false }); });
    await page.waitForFunction(() => !document.querySelector("#lookbook[open]"));
    // reduced motion: the new-look glow does not run
    if (reduced) {
      assert.equal((await make(page, "create", DESIGN)).ok, true);
      assert.equal(await page.evaluate(() => document.querySelector("#look-card").classList.contains("is-pulse")), false);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the capsule lookbook: ?sample=capsule, long sleeves zipped on; five shots drawn from the stage's own pieces, no clasp shot", { skip, timeout: 240000 }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context, "?sample=capsule#create");
  await stage(page);
  await page.evaluate(async () => { window.__App = (await import("./js/app.js")).App; });
  await page.waitForFunction(() => window.__App.page.sample.active && window.__App.page.modules.length === 2, null, { timeout: 60000 });
  assert.deepEqual(await page.evaluate(() => window.__App.page.modules.map((m) => m.uid)), ["n-tee", "n-mini"]);
  assert.match(await page.evaluate(() => window.__App.page.assemble({ do: "attach", piece: "n-sleeves" }).message), /zipped on/i);
  const stageNow = () => page.evaluate(() => window.__App.page.previewController._three.outfit.modules.map((m) => `${m.uid}:${m.kind}`));
  await page.waitForFunction(() => window.__App.page.previewController._three.outfit.modules.length === 3, null, { timeout: 60000 });
  const before = await stageNow();
  assert.deepEqual([...before].sort(), ["n-mini:skirt-base", "n-sleeves:sleeve", "n-tee:bodice"]);
  await page.evaluate(() => window.__App.page.setPreview({ lookbook: true }));
  await page.waitForFunction(() => document.querySelector("#lookbook[open]"));
  assert.deepEqual(await page.locator("#lookbook [data-shot]").evaluateAll((n) => n.map((x) => x.dataset.shot)).then((a) => [...a].sort()), ["back", "detail", "front", "movement", "side"]);
  const labels = await page.locator("#lookbook [data-shot] .lb-label").allTextContents();
  assert.ok(labels.includes("Front") || labels.includes("Full length"), `the standard shots: ${labels}`);
  await page.waitForFunction(() => document.querySelectorAll("#lookbook [data-shot] img").length === 5 && !document.querySelector("[data-lb-play]").disabled, null, { timeout: 120000 });
  const srcs = await page.locator("#lookbook [data-shot] img").evaluateAll((n) => n.map((x) => x.getAttribute("src")));
  for (const src of srcs) assert.match(src, /^data:image\/(webp|png)/);
  assert.doesNotMatch(await page.textContent("#lookbook"), /clasp|wrap|Lode/i, "no Lode shot or caption");
  assert.deepEqual(await stageNow(), before, "the lookbook draws the stage's own pieces");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#lookbook[open]"));
  assert.deepEqual(await stageNow(), before, "closing it leaves the stage as it was");
  assert.deepEqual(errors, []);
  await context.close();
});

test("?look=<id> puts that ready-made look on and opens Create; the address loses it", { skip, timeout: 60000 }, async () => {
  const id = PRESETS.some((p) => p.id === "comet") ? "comet" : PRESETS[1].id;
  const want = PRESETS.find((p) => p.id === id);
  const context = await newContext();
  const { page, errors } = await open(context, `?look=${id}#preview`);
  const st = await page.evaluate(async () => (await import("./js/app.js")).App.page.getState());
  if (want.name) assert.equal(st.look.name, want.name);
  assert.equal(await page.evaluate(() => location.search), "");
  assert.equal(await page.evaluate(() => location.hash), "#create");
  await page.waitForTimeout(600);
  const top = await page.evaluate(() => document.querySelector("#preview").getBoundingClientRect().top);
  assert.ok(Math.abs(top) < 200, `the workspace is in view (${top})`);
  // an unknown look says so and changes nothing
  const other = await open(context, "?look=no-such-look");
  assert.match(await other.page.textContent("#outfit-msg"), /^There is no ready-made look called no-such-look\./);
  assert.deepEqual([...errors, ...other.errors], []);
  await context.close();
});

test("on a device set to dark, messages and the workspace's small text stay readable (WCAG AA 4.5:1)", { skip, timeout: 120000 }, async () => {
  const context = await newContext({ scheme: "dark" });
  const { page } = await open(context);
  await stage(page);
  await addPhotos(page, 1);
  await thumbs(page, 1);
  assert.equal((await make(page, "create", DESIGN)).ok, true);
  await openHow(page);
  const low = await page.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bg = (n) => { for (; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0.9) return c.slice(0, 3); } return [17, 19, 23]; };
    const ratio = (n) => { const a = lum(rgb(getComputedStyle(n).color)), b = lum(bg(n)); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); };
    const out = [];
    for (const m of document.querySelectorAll(".form-msg")) {
      const was = m.className;
      for (const kind of ["", "ok", "bad"]) { m.className = `form-msg${kind ? ` ${kind}` : ""}`; const r = ratio(m); if (r < 4.5) out.push(`${m.id} ${kind || "neutral"} ${r.toFixed(2)}`); }
      m.className = was;
    }
    for (const n of document.querySelectorAll("#ask-tools button, #ask-note, #look-card :is(.lc-name, .lc-status), #look-how :is(.lc-note, .lc-terms li, .lc-pattern, .btn, .lc-credit, .more__hint), #pieces :is(.pieces-h, .pc-name, .pc-face), .ws-panel-head h2, .footer-credits")) {
      if (!n.offsetParent || !n.textContent.trim()) continue;
      const r = ratio(n);
      if (r < 4.5) out.push(`${n.className || n.tagName} ${r.toFixed(2)}`);
    }
    return out;
  });
  assert.deepEqual(low, []);
  await context.close();
});
