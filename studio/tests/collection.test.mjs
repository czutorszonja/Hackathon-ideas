// The Studio's Home, the collection pages and the look stills (BUILD-CAPSULE §4 C3A, UX-PLAN §2.1,
// §2.6). Static checks: the generated pages match scripts/build-collection.mjs; every <img> has width,
// height and alt (the grid's thumbnails are decorative: each cell names its garment in text); every
// referenced still exists and meets its byte budget; stills.json matches the files; the collection is
// ivory DM Sans with no capitals, counters or script; one construction sentence per look, on its own
// page only, with "The pieces" chips and "Also makes"; no local host names; no reference images or
// descriptions of them; the hero film is gone. Browser checks (Playwright's Chromium,
// deviceScaleFactor 1): the collection pages at 390 px (no sideways scroll, no console errors, within
// 300 KB, the same without JavaScript), and Home's first view at 390 and 1440 (the hero loop's first
// frame with Try the sample and See all 47, H1 in two lines, the phone's first load within 450 KB until
// load fires, no Studio code before load). The hero, How it works, grid and flat-lay stills are checked
// in home-capsule.test.mjs. Skipped where Playwright is not installed.
// Run from the repository root: node --test "studio/tests/*.test.mjs"

import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { PRESETS } from '../js/config.js';
import { planShots } from '../js/lookbook-plan.js';
import { buildCollection, DETAIL, sentenceName, alsoMakes, COLOUR_WORDS } from '../../scripts/build-collection.mjs';
import * as C from '../js/capsule.js';
const { lookById, pieceByUid } = C;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STUDIO = path.join(ROOT, 'studio');
const LOOKS_DIR = path.join(STUDIO, 'media/looks');
const COLL = path.join(STUDIO, 'collection');
const KB = 1024;
const LOOKS = PRESETS.filter((p) => !p.legacy);
const STILLS = JSON.parse(readFileSync(path.join(LOOKS_DIR, 'stills.json'), 'utf8'));
const HERO_DIR = path.join(STUDIO, 'media/hero/stills');
const HERO = JSON.parse(readFileSync(path.join(HERO_DIR, 'stills.json'), 'utf8'));
const LEAK_RE = /127\.0\.0\.1|localhost|\[::1\]|\/home\/|\/root\/|\/Users\/|\/tmp\/|file:\/\//;
// the founder's reference photos are never used or described on these pages (skills-pack.test.mjs
// also greps all of studio/, these pages included, for the banned board names)
const REFERENCE_RE = /images\/[4-8]\.jpe?g|\b[4-8]\.jpe?g\b|reference (photo|image)s? ?[1-8]?\b|thorn mask|mood (board|picture)/i;
const pages = readdirSync(COLL).filter((f) => f.endsWith('.html'));
const read = (f) => readFileSync(f, 'utf8');
const imgs = (html) => [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const reEsc = (t) => String(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}="([^"]*)"`)); return m ? m[1] : null; };

/** Width and height of a WebP file from its header (VP8, VP8L or VP8X). */
function webpSize(buf) {
  assert.equal(buf.subarray(0, 4).toString(), 'RIFF'); assert.equal(buf.subarray(8, 12).toString(), 'WEBP');
  const kind = buf.subarray(12, 16).toString();
  if (kind === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
  return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
}

test('the collection pages on disk are exactly what build-collection.mjs makes', async () => {
  const built = await buildCollection({ root: ROOT });
  assert.deepEqual([...built.keys()].sort(), [...pages].sort(), 'one index and one page per example look, nothing else');
  assert.deepEqual([...built.keys()].sort(), ['index.html', ...LOOKS.map((p) => `${p.id}.html`)].sort());
  for (const [name, html] of built) assert.equal(read(path.join(COLL, name)), html, `${name} is out of date: run node scripts/build-collection.mjs`);
});

test('every <img> has width, height and alt, and every still it names exists', () => {
  const files = [...pages.map((f) => path.join(COLL, f))];
  for (const f of files) {
    const html = read(f);
    const tags = imgs(html);
    assert.ok(tags.length >= 2, `${path.basename(f)} shows the looks`);
    for (const t of tags) {
      for (const a of ['width', 'height']) assert.match(attr(t, a) || '', /^\d+$/, `${path.basename(f)}: ${a} on ${t.slice(0, 90)}`);
      const thumb = /media\/hero\/stills\/grid\//.test(t);
      // a grid thumbnail is decorative (alt=""): its cell names the garment in text beside it
      if (thumb) assert.equal(attr(t, 'alt'), '', `${path.basename(f)}: a grid thumbnail is decorative`);
      else assert.ok((attr(t, 'alt') || '').trim().length > 0 || /szugar-wordmark/.test(t), `${path.basename(f)}: alt on ${t.slice(0, 90)}`);
      if (/szugar-wordmark/.test(t)) assert.equal(attr(t, 'alt'), 'SZUGAR');
      const srcs = [attr(t, 'src'), ...(attr(t, 'srcset') || '').split(',').map((s) => s.trim().split(/\s+/)[0]).filter(Boolean)];
      for (const s of srcs) {
        assert.match(s, /^\.\.\/(media\/looks\/[a-z-]+\/[a-z0-9]+-(400|800)\.webp|media\/hero\/stills\/grid\/[0-9x]-[0-9x]-(160|320)\.webp|brand\/[a-z0-9-]+\.svg)$/, `${path.basename(f)}: only our own stills and the wordmark (${s})`);
        assert.ok(existsSync(path.join(COLL, s)), `${path.basename(f)}: ${s} exists`);
      }
      const src = attr(t, 'src');
      if (/media\/(looks|hero)/.test(src)) {
        const { w, h } = webpSize(readFileSync(path.join(COLL, src)));
        assert.equal(Number(attr(t, 'width')), w, `${src}: width attribute is the file's`);
        assert.equal(Number(attr(t, 'height')), h, `${src}: height attribute is the file's`);
      }
    }
  }
});

test('stills.json lists every still with its real size, and the stills meet their byte budgets', () => {
  const files = readdirSync(LOOKS_DIR, { recursive: true }).filter((f) => f.endsWith('.webp')).map((f) => f.split(path.sep).join('/'));
  const listed = STILLS.stills.map((s) => `${s.id}/${s.shot}-${s.w}.webp`);
  assert.deepEqual([...files].sort(), [...listed].sort(), 'stills.json and the folder agree');
  const extra = readdirSync(LOOKS_DIR, { recursive: true }).filter((f) => statSync(path.join(LOOKS_DIR, f)).isFile() && !/\.webp$|^stills\.json$/.test(f));
  assert.deepEqual(extra, [], 'only WebP stills and stills.json in media/looks');
  let total = 0;
  for (const s of STILLS.stills) {
    const file = path.join(LOOKS_DIR, s.id, `${s.shot}-${s.w}.webp`);
    const buf = readFileSync(file);
    total += buf.length;
    assert.equal(s.bytes, buf.length, `${s.id}/${s.shot}-${s.w}: bytes in stills.json`);
    assert.deepEqual(webpSize(buf), { w: s.w, h: s.h }, `${s.id}/${s.shot}-${s.w}: size in stills.json`);
    assert.ok(s.alt && s.alt.length > 20, `${s.id}/${s.shot}: alt text`);
    const opening = s.id === LOOKS[0].id && s.shot === 'front';
    const limit = opening ? { 800: 110 * KB, 400: 45 * KB }[s.w] : { 800: 40 * KB, 400: 16 * KB }[s.w];
    assert.ok(buf.length <= limit, `${s.id}/${s.shot}-${s.w}: ${buf.length} B, budget ${limit} B`);
  }
  assert.ok(total <= 1.6 * 1024 * KB, `all stills together: ${total} B, budget 1.6 MB`);
  // the four stills a look page shows, for each of the six capsule looks; nothing of the old six
  for (const p of LOOKS) for (const shot of ['front', 'back', 'side', 'detail']) for (const w of [400, 800]) assert.ok(listed.includes(`${p.id}/${shot}-${w}.webp`), `${p.id}/${shot}-${w}`);
  assert.deepEqual([...new Set(STILLS.stills.map((s) => s.id))], LOOKS.map((p) => p.id), 'only the capsule looks, in PRESETS order');
  for (const s of STILLS.stills) assert.doesNotMatch(`${s.alt} ${s.caption || ''}`, /(^|[^a-z])lode([^a-z]|$)|clasp|\bwrap\b|orbit/i, `${s.id}/${s.shot}: no Lode or ORBIT words`);
});

test('the detail stills are the ones planShots chooses: every look\'s pieces apart, zips lit', () => {
  for (const p of LOOKS) {
    const plan = planShots(p).find((s) => s.id === 'detail');
    assert.equal(plan.apart, true, `${p.id}: Pieces apart`);
    const st = STILLS.stills.find((s) => s.id === p.id && s.shot === 'detail' && s.w === 800);
    assert.equal(st.label, plan.label, `${p.id}: detail label`);
    assert.equal(st.label, 'Pieces apart');
    assert.equal(st.caption, plan.caption, `${p.id}: detail caption`);
    assert.match(st.caption, new RegExp(`The same ${lookById(p.id).wear.length} pieces unzipped`), p.id);
    const side = STILLS.stills.find((s) => s.id === p.id && s.shot === 'side' && s.w === 800);
    assert.equal(side.label, 'Three-quarter', `${p.id}: the side still is three-quarter`);
  }
});

test('no local host names, no reference images and no descriptions of them', () => {
  const files = [...pages.map((f) => path.join(COLL, f)), path.join(LOOKS_DIR, 'stills.json'), path.join(HERO_DIR, 'stills.json'), path.join(STUDIO, 'index.html'), path.join(STUDIO, 'css/home.css'), path.join(STUDIO, 'css/editorial.css'), path.join(ROOT, 'scripts/collection-template.html')];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, LEAK_RE, `${path.relative(ROOT, f)} names a local host or path`);
    // (index.html speaks of the visitor's own reference photos in the Create view and the privacy note)
    if (!f.endsWith('studio/index.html')) assert.doesNotMatch(text, REFERENCE_RE, `${path.relative(ROOT, f)} mentions a reference image`);
    const visible = f.endsWith('.html') ? text.replace(/<!doctype[^>]*>/i, '').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ') : f.endsWith('.json') ? JSON.parse(text).stills.map((s) => `${s.alt} ${s.caption || ''}`).join(' ') : '';
    assert.doesNotMatch(visible, /!/, `${path.relative(ROOT, f)}: no exclamation marks in visible text`);
  }
});

test('the collection: ivory and DM Sans, one card per look (picture, name, Try this look), no script, no counters', () => {
  const css = read(path.join(STUDIO, 'css/editorial.css'));
  assert.doesNotMatch(css, /@font-face|@import|url\(["']?https?:/, 'no fonts of its own and nothing from elsewhere: DM Sans comes from css/base.css');
  assert.doesNotMatch(css, /text-transform:\s*uppercase|letter-spacing:\s*\.?\d*[1-9]|font-family/, 'no capitals, no tracking, no other family');
  assert.doesNotMatch(css, /#0E0F12|--ed-black/, 'the dark frame is gone');
  assert.ok(!existsSync(path.join(STUDIO, 'js/editorial.js')), 'js/editorial.js is deleted (no chapters, no reveal)');
  for (const f of [...pages.map((x) => path.join(COLL, x)), path.join(STUDIO, 'index.html')]) assert.doesNotMatch(read(f), /editorial\.js/, `${path.basename(f)} loads no editorial.js`);
  const index = read(path.join(COLL, 'index.html'));
  assert.match(index, /<h1 id="coll-h">Collection<\/h1>/);
  const cards = [...index.matchAll(/<li class="ed-card">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(cards.length, LOOKS.length, 'one card per example look');
  LOOKS.forEach((p, i) => {
    const c = cards[i];
    assert.match(c, new RegExp(`<a class="ed-card-img" href="${p.id}\\.html"><img [^>]*media/looks/${p.id}/front-400\\.webp`), `${p.id}: the picture opens the look page`);
    assert.match(c, new RegExp(`<h2 class="ed-card-name"><a href="${p.id}\\.html">${reEsc(esc(lookById(p.id).name))}</a></h2>`), `${p.id}: the garment's name by the §1.5 rule`);
    assert.match(c, new RegExp(`href="\\.\\./\\?look=${p.id}#create"[^>]*>Try this look<`), `${p.id}: Try this look opens it in Create`);
  });
  assert.equal(sentenceName('PLEAT STATIC'), 'Pleat static');
  assert.equal(sentenceName('Tee + mini'), 'Tee + mini', 'a name already in sentence case stays');
  // each card says how many pieces and their colours under the name (UX item 38), and nothing else
  LOOKS.forEach((p, i) => assert.match(cards[i], /<p class="ed-card-meta">\d pieces · (all \w+|\w+ and \w+)<\/p>/, `${p.id}: the pieces line`));
  const visible = cards.join(' ').replace(/<p class="ed-card-meta">[^<]*<\/p>/g, ' ').replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(visible, /\b0\d\b|of \d+ looks|Look \d|pieces\b/, 'no counters, numbering or kickers on the cards');
  assert.match(index, /<p class="ed-lede">Everyday pieces that zip and snap together\. Take off a length, zip on a new shape\. Every piece turns inside out to a second colour\.<\/p>/);
  // the 47 under the cards: the same grid as Home, without buttons (the collection has no script)
  const all = /<section class="ed-in ed-all47"[\s\S]*?<\/section>/.exec(index)[0];
  assert.match(all, /<h2 id="all-h">Mix and match<\/h2>/);
  // (FU1B, decision 2) the second colour of every piece is said under the heading, as on Home
  assert.ok(all.includes(`<p class="ed-lede ed-reverse">${esc(C.GRID_REVERSE_LINE)}</p>`), 'the reverse line under the 47');
  assert.match(all, /<th scope="col" class="g47-corner"><span>Top ↓ · Lower →<\/span><\/th>/);
  assert.equal((all.match(/class="g47-cell"/g) || []).length, 47, '5 + 7 + 35 cells');
  assert.equal((all.match(/<td>/g) || []).length, 35, '35 inner cells: a top with a lower');
  assert.doesNotMatch(all, /<button/, 'no buttons without a script');
  C.GRID_TOPS.forEach((_, t) => C.GRID_LOWERS.forEach((__, l) => assert.ok(all.includes(`<span class="g47-name">${esc(C.gridName(t, l))}</span>`), `cell ${t}-${l}: ${C.gridName(t, l)}`)));
  for (const p of LOOKS) assert.ok(!index.includes(DETAIL[p.id][1]), `${p.id}: the construction sentence is not on the index`);
});

test('each look page: the whole silhouette first, the back and side, one construction sentence, Try this look, All looks, How it was designed closed', () => {
  for (const p of LOOKS) {
    const f = `${p.id}.html`;
    const html = read(path.join(COLL, f));
    assert.deepEqual([...html.matchAll(/<script\b/g)], [], `${f}: no script`);
    const order = ['front', 'back', 'side', 'detail'].map((shot) => html.indexOf(`media/looks/${p.id}/${shot}-400.webp`));
    assert.ok(order.every((x) => x > 0), `${f}: front, back, side and the close-up`);
    assert.deepEqual([...order].sort((a, b) => a - b), order, `${f}: the whole silhouette first`);
    assert.match(html, new RegExp(`<h1 id="h-${p.id}">${reEsc(esc(lookById(p.id).name))}</h1>`));
    assert.match(html, new RegExp(`<a class="btn primary" href="\\.\\./\\?look=${p.id}#create">Try this look</a><a class="ed-all" href="\\./">All looks</a>`));
    const [h, line] = DETAIL[p.id];
    assert.equal((html.match(/<section class="ed-in ed-detail"/g) || []).length, 1, `${f}: one construction section`);
    assert.ok(html.includes(`<h2 id="d-${p.id}">${h}</h2>`), `${f}: the construction heading`);
    assert.ok(html.includes(`<p>${line}</p>`), `${f}: the construction sentence`);
    for (const other of LOOKS.filter((x) => x.id !== p.id)) assert.ok(!html.includes(DETAIL[other.id][1]), `${f}: no other look's construction sentence`);
    // "The pieces": one chip per piece with the face it shows; "Also makes": the other garments of these pieces
    const look = lookById(p.id);
    const chips = /<ul class="ed-chips"[^>]*>([\s\S]*?)<\/ul>/.exec(html)[1];
    const want = look.wear.map((w) => { const pc = pieceByUid(w.uid); const c = COLOUR_WORDS[pc.faces[w.face].colour]; return `<li><span class="ed-dot ed-dot--${c.toLowerCase()}" aria-hidden="true"></span>${pc.name} · ${c}</li>`; });
    assert.equal(chips, want.join(''), `${f}: The pieces`);
    assert.match(html, new RegExp(`<h2 class="ed-makes-h" id="m-${p.id}">Also makes</h2>`), `${f}: Also makes`);
    const items = [...(/<ul class="ed-makes"[^>]*>([\s\S]*?)<\/ul>/.exec(html)[1]).matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
    assert.deepEqual(items, alsoMakes(C, look).map(esc), `${f}: every other garment these pieces make`);
    assert.ok(items.length >= 2, `${f}: the pieces make other garments`);
    assert.ok(html.includes(`The same ${look.wear.length} pieces make ${items.length} more garments:`), `${f}: the count matches the list`);
    assert.ok(!items.includes(esc(look.name)), `${f}: not the look itself`);
    assert.match(html, /<details class="ed-designed">\s*<summary>How it was designed<\/summary>/, `${f}: How it was designed, closed`);
    assert.match(html, /Fashionpedia terms/); assert.match(html, /Patterns? ready( for (all \d|both|\d of \d) pieces)?\./); assert.match(html, /<dl class="ed-brief">/);
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/base\.css">\s*<link rel="stylesheet" href="\.\.\/css\/editorial\.css">/);
    assert.doesNotMatch(html, /runtime\/|site\.js|js\/app\.js|styles\.css|vendor\/three/, `${f}: no agent runtime, no studio app`);
  }
  const midi = DETAIL['midi-dress'];
  assert.deepEqual(midi, ['The pieces', 'Four pieces in one colour: the sleeves zip onto the cap, the midi length zips onto the mini 36 cm below the waist.'], 'the midi dress, word for word');
  const withMidi = pages.filter((f) => read(path.join(COLL, f)).includes(midi[1]));
  assert.deepEqual(withMidi, ['midi-dress.html'], "the midi dress's construction is one sentence on midi-dress.html only");
  // the old six pages are gone
  for (const old of ['orbit', 'comet', 'pleat-static', 'meridian', 'half-moon', 'fault-line']) {
    assert.ok(!existsSync(path.join(COLL, `${old}.html`)), `collection/${old}.html is deleted`);
    assert.ok(!existsSync(path.join(LOOKS_DIR, old)), `media/looks/${old} is deleted`);
  }
});

test('the hero film is gone and nothing references it', () => {
  for (const f of ['media/hero-film.mp4', 'media/hero-film.webm', 'media/hero-film-poster.jpg', 'js/hero-film.js']) assert.ok(!existsSync(path.join(STUDIO, f)), `${f} is deleted`);
  const scan = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return ['tests', 'runtime', 'vendor', 'node_modules'].includes(e.name) ? [] : scan(p);
    return /\.(html|js|mjs|css|json|md|hocon)$|^_headers$/.test(e.name) ? [p] : [];
  });
  for (const f of [...scan(STUDIO), path.join(ROOT, 'README.md'), path.join(ROOT, 'docs/brand.md')]) assert.doesNotMatch(read(f), /hero-film|heroFilm/, `${path.relative(ROOT, f)} references the hero film`);
});

// ---------------- browser checks ----------------
let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.md': 'text/markdown', '.wasm': 'application/wasm', '.zip': 'application/zip' };
let server = null; let BASE = '';
if (browser) {
  server = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(STUDIO, path.normalize(p));
    if (!file.startsWith(STUDIO) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  BASE = `http://127.0.0.1:${server.address().port}/`;
}
test.after(async () => { if (browser) await browser.close(); if (server) server.close(); });

/** Bytes a phone downloads on first load: text as gzip (the host compresses it), the rest as is. */
function weigh(page) {
  const rows = [];
  page.on('response', async (r) => {
    try {
      const b = await r.body(); const ct = r.headers()['content-type'] || '';
      rows.push({ url: r.url().replace(BASE, ''), type: r.request().resourceType(), bytes: /text|javascript|json|svg|css|html|markdown/.test(ct) ? zlib.gzipSync(b).length : b.length });
    } catch { /* redirects and aborted requests carry no body */ }
  });
  return rows;
}
async function open(url, { width = 390, js = true, reduced = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 1, javaScriptEnabled: js, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const rows = weigh(page);
  await page.goto(BASE + url, { waitUntil: 'load' });
  return { ctx, page, errors, rows };
}
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

test('the collection pages at 390 px: no sideways scroll, no console errors, at most 300 KB, and they work without JavaScript', { skip, timeout: 120000 }, async () => {
  for (const f of pages) {
    const url = `collection/${f === 'index.html' ? '' : f}`;
    const { ctx, page, errors, rows } = await open(url);
    await page.waitForTimeout(600);
    const total = rows.reduce((s, r) => s + r.bytes, 0);
    assert.ok(total <= 300 * KB, `${f}: first load ${total} B at 390 px, budget 300 KB`);
    assert.ok(await noSideScroll(page), `${f}: no horizontal scroll at 390 px`);
    assert.deepEqual(errors, [], `${f}: no console errors`);
    await ctx.close();
    // without JavaScript (the pages have none): every still loads
    const nojs = await open(url, { js: false });
    await nojs.page.waitForTimeout(400);
    const state = await nojs.page.evaluate(async () => {
      const images = [...document.querySelectorAll('img')];
      await Promise.all(images.map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
      return { h1: !!document.querySelector('h1'), broken: images.filter((i) => !i.naturalWidth).map((i) => i.src), hidden: images.filter((n) => Number(getComputedStyle(n).opacity) < 0.5).length };
    });
    assert.ok(state.h1, `${f}: has its heading without JavaScript`);
    assert.deepEqual(state.broken, [], `${f}: every image loads without JavaScript`);
    assert.equal(state.hidden, 0, `${f}: nothing hidden without JavaScript`);
    assert.ok(await noSideScroll(nojs.page), `${f}: no horizontal scroll without JavaScript`);
    await nojs.ctx.close();
  }
});

/** Bytes the page downloads until the load event: text as gzip (the host compresses it), the rest as is. */
async function untilLoad(url, viewport, { mobile = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  let loaded = false;
  const seen = [];
  page.on('load', () => { loaded = true; });
  page.on('response', (r) => { if (!loaded) seen.push(r); });
  await page.goto(BASE + url, { waitUntil: 'load' });
  const rows = [];
  for (const r of seen) {
    try {
      const b = await r.body(); const ct = r.headers()['content-type'] || '';
      rows.push({ url: r.url().replace(BASE, ''), bytes: /text|javascript|json|svg|css|html|markdown/.test(ct) ? zlib.gzipSync(b).length : b.length });
    } catch { /* no body */ }
  }
  return { ctx, page, errors, rows };
}
const firstView = (page) => page.evaluate(() => {
  const box = (sel) => { const n = document.querySelector(sel); if (!n) return null; const r = n.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, w: r.width }; };
  const h1 = document.querySelector('#hero-h');
  const lh = parseFloat(getComputedStyle(h1).lineHeight);
  const img = document.querySelector('.loop-frame.is-on img');
  return {
    vh: innerHeight, figure: box('.home-figure'), h1: box('#hero-h'), lines: Math.round(h1.getBoundingClientRect().height / lh),
    line: box('.home-line'), create: box('.hero-actions .btn.primary'), sample: box('.hero-actions .home-all'),
    createText: document.querySelector('.hero-actions .btn.primary').textContent.trim(), createHref: document.querySelector('.hero-actions .btn.primary').getAttribute('href'),
    sampleText: document.querySelector('.hero-actions .home-all').textContent.trim(), sampleHref: document.querySelector('.hero-actions .home-all').getAttribute('href'),
    painted: img.complete && img.naturalWidth > 0, src: img.currentSrc, height: document.documentElement.scrollHeight,
    loopFrames: document.querySelectorAll('.loop-frame').length, loopSrcs: [...document.querySelectorAll('.loop-frame img')].filter((n) => n.getAttribute('src')).length,
    agents: [...document.querySelectorAll('#agents .order-say')].map((n) => n.textContent.trim()),
    feature: !!document.querySelector('.home-feature'), grid: !!document.querySelector('.home-grid'),
  };
});

test('the home first view at 390 px: the hero loop\'s first frame, Try the sample and What the agents do together, H1 in two lines, a light first load', { skip, timeout: 120000 }, async () => {
  const { ctx, page, errors, rows } = await untilLoad('', { width: 390, height: 844 }, { mobile: true });
  const f = await firstView(page);
  assert.ok(f.painted, 'the hero still has painted by load');
  assert.match(f.src, /media\/hero\/stills\/tee-mini-400\.(avif|webp)$/, `the phone takes the 400 px first frame: Tee + mini (${f.src})`);
  assert.equal(f.loopFrames, 9, 'nine stills in the loop');
  assert.ok(f.loopSrcs >= 1, 'the first frame has its picture');
  assert.ok(f.figure.top >= 0 && f.figure.bottom <= f.vh, `the whole picture is in the first view (${JSON.stringify(f.figure)})`);
  assert.ok(f.figure.h >= 0.45 * f.vh, `the picture is large (${f.figure.h} px)`);
  assert.ok(f.create.bottom <= f.vh, `Try the sample is fully in the first view (${f.create.bottom})`);
  assert.ok(f.sample.bottom <= f.vh, `What the agents do is visible without scrolling (${f.sample.bottom})`);
  assert.ok(f.lines <= 2, `H1 in at most two lines (${f.lines})`);
  assert.deepEqual([f.createText, f.createHref, f.sampleText, f.sampleHref], ['Try the sample', '?sample=capsule#create', 'What the agents do', '#agents']);
  // each section is at least a screen here; the order, read top to bottom, is the longest
  assert.ok(f.height <= 6400, `home height ${f.height} px at 390: four pages, one of them (the order) three screens long`);
  assert.ok(await noSideScroll(page), 'no horizontal scroll at 390 px');
  const total = rows.reduce((s, r) => s + r.bytes, 0);
  assert.ok(total <= 450 * KB, `phone transfer until the hero paints and load fires: ${total} B, budget 450 KB (${rows.map((r) => `${r.url} ${r.bytes}`).join(', ')})`);
  assert.ok(!rows.some((r) => /js\/app\.js|preview3d|vendor\/three|runtime\//.test(r.url)), 'the Studio, the 3D and the agent runtime load after the home, not before load');
  const early = rows.filter((r) => /media\/hero\/stills\/(sleeves-on|midi-on|midi-dress|apart|long-jumpsuit|swap-legs|jumpsuit|evening)-/.test(r.url)).map((r) => r.url);
  assert.deepEqual(early, [], 'only the first frame of the loop is fetched before load; the others come one frame ahead after it');
  // below the first view: what the agents do (one order, in the visitor's words)
  assert.deepEqual(f.agents, ['“Zip on the long sleeves and make it a midi.”', '“What can I make from the leftovers?”']);
  assert.equal(f.feature, false, 'no featured look on the home');
  assert.equal(f.grid, false, 'the 47 grid is on the collection page, not the home');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the home film changes cleanly: one picture at a time, never two half see-through (the dark skirt looked grey over the trousers)', { skip, timeout: 60000 }, async () => {
  const { ctx, page, errors } = await untilLoad('', { width: 1440, height: 900 });
  const seen = await page.evaluate(() => new Promise((done) => {
    const frames = [...document.querySelectorAll('.loop-frame')], out = { changes: 0, part: 0, none: 0, unpainted: 0 }, t0 = performance.now(); let was = -1;
    (function look() {
      const o = frames.map((f) => Number(getComputedStyle(f).opacity)), on = o.indexOf(1), img = frames[on]?.querySelector('img');
      if (o.some((v) => v > 0 && v < 1) || o.filter((v) => v === 1).length > 1) out.part += 1;
      if (on < 0) out.none += 1; else if (!img.complete || !img.naturalWidth) out.unpainted += 1;
      if (on !== was) { out.changes += 1; was = on; }
      if (out.changes < 4 && performance.now() - t0 < 20000) requestAnimationFrame(look); else done(out);
    })();
  }));
  assert.ok(seen.changes >= 4, `the film runs: ${JSON.stringify(seen)}`);
  assert.deepEqual([seen.part, seen.none, seen.unpainted], [0, 0, 0], JSON.stringify(seen));
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the home first view at 1440 px: the loop, H1, sentence and both actions in view; Back from the collection returns home', { skip, timeout: 120000 }, async () => {
  const { ctx, page, errors } = await untilLoad('', { width: 1440, height: 900 });
  const f = await firstView(page);
  for (const k of ['h1', 'line', 'create', 'sample']) assert.ok(f[k].top >= 0 && f[k].bottom <= f.vh, `${k} in the first view (${JSON.stringify(f[k])})`);
  assert.ok(f.figure.top < f.vh && f.figure.bottom <= f.vh + 1 && f.figure.h >= 0.85 * (f.vh - 64), `the picture fills the column under the header (${JSON.stringify(f.figure)})`);
  assert.ok(f.figure.right <= f.h1.left, 'the picture is the left column, the words beside it');
  assert.ok(Math.abs(f.create.top - f.sample.top) < 4, 'both actions side by side');
  assert.ok(f.painted);
  assert.ok(await noSideScroll(page));
  // the collection is its own pages; Back returns to the Studio view it came from
  await page.goto(new URL('collection/', page.url()).href);
  await page.waitForURL(/collection\/$/);
  await page.goBack();
  await page.waitForFunction(() => document.documentElement.dataset.currentView === 'home');
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('the home\'s Remnant Room links take the address from config.js after load', { skip, timeout: 60000 }, async () => {
  const { ctx, page } = await untilLoad('', { width: 1440, height: 900 });
  await page.waitForFunction(() => [...document.querySelectorAll('a[data-shop-link]')].every((a) => a.href.startsWith('http://localhost:8081/')), null, { timeout: 10000 });
  assert.equal(await page.locator('a[data-shop-link]').count(), 2);
  await ctx.close();
});
