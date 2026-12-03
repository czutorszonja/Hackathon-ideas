// The editorial homepage chapters, the collection pages and the stills (final plan section 10, WP-9).
// Static checks: the generated pages match scripts/build-collection.mjs; every <img> has width,
// height and alt; every referenced still exists and meets its byte budget; stills.json matches the
// files; no local host names; no reference images or descriptions of them; the hero film is gone
// and nothing references it; editorial.js stays within 6 KB; the homepage details are the ones
// lookbook-plan.js planShots chooses. Browser checks (Playwright's Chromium, 390 px, deviceScaleFactor
// 1): no horizontal scroll, no console errors, the collection pages render without JavaScript and
// within 300 KB, the homepage's critical first load within 250 KB, and each homepage chapter shows
// the whole silhouette before its detail crop. Skipped where Playwright is not installed.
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
import { buildCollection } from '../../scripts/build-collection.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STUDIO = path.join(ROOT, 'studio');
const LOOKS_DIR = path.join(STUDIO, 'media/looks');
const COLL = path.join(STUDIO, 'collection');
const KB = 1024;
const LOOKS = PRESETS.filter((p) => !p.legacy);
const STILLS = JSON.parse(readFileSync(path.join(LOOKS_DIR, 'stills.json'), 'utf8'));
const HOME_CHAPTERS = ['orbit', 'comet', 'fault-line'];
const LEAK_RE = /127\.0\.0\.1|localhost|\[::1\]|\/home\/|\/root\/|\/Users\/|\/tmp\/|file:\/\//;
// the founder's reference photos are never used or described on these pages (skills-pack.test.mjs
// also greps all of studio/, these pages included, for the banned board names)
const REFERENCE_RE = /images\/[4-8]\.jpe?g|\b[4-8]\.jpe?g\b|reference (photo|image)s? ?[1-8]?\b|thorn mask|mood (board|picture)/i;
const pages = readdirSync(COLL).filter((f) => f.endsWith('.html'));
const read = (f) => readFileSync(f, 'utf8');
const imgs = (html) => [...html.matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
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
      assert.ok((attr(t, 'alt') || '').trim().length > 0 || /szugar-wordmark/.test(t), `${path.basename(f)}: alt on ${t.slice(0, 90)}`);
      if (/szugar-wordmark/.test(t)) assert.equal(attr(t, 'alt'), 'SZUGAR');
      const srcs = [attr(t, 'src'), ...(attr(t, 'srcset') || '').split(',').map((s) => s.trim().split(/\s+/)[0]).filter(Boolean)];
      for (const s of srcs) {
        assert.match(s, /^\.\.\/(media\/looks\/[a-z-]+\/[a-z0-9]+-(400|800)\.webp|brand\/[a-z0-9-]+\.svg)$/, `${path.basename(f)}: only our own stills and the wordmark (${s})`);
        assert.ok(existsSync(path.join(COLL, s)), `${path.basename(f)}: ${s} exists`);
      }
      const src = attr(t, 'src');
      if (/media\/looks/.test(src)) {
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
  for (const p of LOOKS) for (const shot of ['front', 'back', 'side', 'detail', 'movement']) for (const w of [400, 800]) assert.ok(listed.includes(`${p.id}/${shot}-${w}.webp`), `${p.id}/${shot}-${w}`);
  for (const n of [1, 2, 3, 4]) for (const w of [400, 800]) assert.ok(listed.includes(`moves/${n}-${w}.webp`), `moves/${n}-${w}`);
});

test('the detail stills are the ones planShots chooses (ORBIT sleeve and armlet, COMET back hem, FAULT LINE wrap in motion)', () => {
  for (const p of LOOKS) {
    const plan = planShots(p).find((s) => s.id === 'detail');
    const st = STILLS.stills.find((s) => s.id === p.id && s.shot === 'detail' && s.w === 800);
    assert.equal(st.label, plan.label, `${p.id}: detail label`);
    assert.equal(st.caption, plan.caption, `${p.id}: detail caption`);
  }
  const det = (id) => planShots(LOOKS.find((p) => p.id === id)).find((s) => s.id === 'detail');
  assert.equal(det('orbit').detail, 'sleeve');
  assert.match(det('orbit').caption, /armlet/);
  assert.equal(det('comet').detail, 'back');
  assert.equal(det('fault-line').detail, 'wrap');
  assert.equal(det('fault-line').motion, 'walk');
  const js = read(path.join(STUDIO, 'js/editorial.js'));
  assert.match(js, /const LOOKS = \['orbit', 'comet', 'fault-line'\]/, 'the homepage chapters are ORBIT, COMET and FAULT LINE');
});

test('no local host names, no reference images and no descriptions of them', () => {
  const files = [...pages.map((f) => path.join(COLL, f)), path.join(LOOKS_DIR, 'stills.json'), path.join(STUDIO, 'js/editorial.js'), path.join(STUDIO, 'css/editorial.css'), path.join(ROOT, 'scripts/collection-template.html')];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, LEAK_RE, `${path.relative(ROOT, f)} names a local host or path`);
    assert.doesNotMatch(text, REFERENCE_RE, `${path.relative(ROOT, f)} mentions a reference image`);
    const visible = f.endsWith('.html') ? text.replace(/<!doctype[^>]*>/i, '').replace(/<[^>]+>/g, ' ') : f.endsWith('.json') ? JSON.parse(text).stills.map((s) => `${s.alt} ${s.caption}`).join(' ') : '';
    assert.doesNotMatch(visible, /!/, `${path.relative(ROOT, f)}: no exclamation marks in visible text`);
  }
});

test('the collection pages load no agent runtime and link back to the studio', () => {
  for (const f of pages) {
    const html = read(path.join(COLL, f));
    assert.doesNotMatch(html, /runtime\/|site\.js|js\/app\.js|styles\.css|vendor\/three/, `${f}: no agent runtime, no studio app`);
    const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(scripts, ['../js/editorial.js'], `${f}: only the reveal script`);
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/editorial\.css">/);
    if (f !== 'index.html') {
      const id = f.replace('.html', '');
      assert.match(html, new RegExp(`href="\\.\\./\\?look=${id}#preview">Open in the studio<`), `${f}: Open in the studio`);
      for (const shot of ['front', 'back', 'side', 'detail', 'movement']) assert.match(html, new RegExp(`media/looks/${id}/${shot}-400\\.webp`), `${f}: ${shot} still`);
      assert.match(html, /Fashionpedia terms/); assert.match(html, /Pattern: \d of \d/); assert.match(html, /<dl class="ed-brief">/);
    } else {
      assert.equal((html.match(/<article class="ed-chapter/g) || []).length, LOOKS.length, 'one chapter per example look');
    }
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

test('editorial.js stays within 6 KB and editorial.css adds no fonts', () => {
  assert.ok(statSync(path.join(STUDIO, 'js/editorial.js')).size <= 6 * KB, 'editorial.js at most 6 KB');
  const css = read(path.join(STUDIO, 'css/editorial.css'));
  assert.doesNotMatch(css, /@font-face|@import|url\(["']?https?:/, 'no new fonts and nothing from elsewhere');
  const fams = [...css.matchAll(/font(?:-family)?:[^;]*?"([^"]+)"/g)].map((m) => m[1]);
  for (const f of fams) assert.ok(['Space Grotesk', 'Unbounded', 'Source Code Pro', 'Avenir Next'].includes(f), `vendored fonts only (${f})`);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

// ---------------- browser checks ----------------
let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.md': 'text/markdown', '.wasm': 'application/wasm', '.zip': 'application/zip' };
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
    // without JavaScript: every still loads and nothing waits for a reveal
    const nojs = await open(url, { js: false });
    await nojs.page.waitForTimeout(400);
    const state = await nojs.page.evaluate(async () => {
      const images = [...document.querySelectorAll('img')];
      await Promise.all(images.map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
      return { h1: !!document.querySelector('h1'), broken: images.filter((i) => !i.naturalWidth).map((i) => i.src), hidden: [...document.querySelectorAll('.ed-reveal img, .ed-reveal .ed-text > *')].filter((n) => Number(getComputedStyle(n).opacity) < 0.5 || getComputedStyle(n).clipPath !== 'none').length, motion: document.documentElement.classList.contains('ed-motion') };
    });
    assert.ok(state.h1, `${f}: has its heading without JavaScript`);
    assert.deepEqual(state.broken, [], `${f}: every image loads without JavaScript`);
    assert.equal(state.hidden, 0, `${f}: nothing hidden without JavaScript`);
    assert.equal(state.motion, false);
    assert.ok(await noSideScroll(nojs.page), `${f}: no horizontal scroll without JavaScript`);
    await nojs.ctx.close();
  }
});

test('the homepage chapters: the whole silhouette before the detail, the four moves, and a light first load', { skip, timeout: 180000 }, async () => {
  for (const width of [390, 1280]) {
    const { ctx, page, errors, rows } = await open('', { width });
    await page.waitForSelector('#chapters[data-built] .ed-chapter', { timeout: 60000 });
    const ch = await page.evaluate(() => [...document.querySelectorAll('#chapters .ed-chapter')].map((c) => {
      const box = (sel) => { const r = c.querySelector(sel).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const order = [...c.querySelectorAll('.ed-whole, .ed-detail')].map((n) => (n.classList.contains('ed-whole') ? 'whole' : 'detail'));
      return { id: c.id, order, whole: box('.ed-whole img'), detail: box('.ed-detail img'), wholeSrc: c.querySelector('.ed-whole img').getAttribute('src'), detailSrc: c.querySelector('.ed-detail img').getAttribute('src'), caption: c.querySelector('.ed-caption').textContent, next: c.querySelector('.ed-next').getAttribute('href') };
    }));
    assert.deepEqual(ch.map((c) => c.id), ['ed-orbit', 'ed-comet', 'ed-fault-line']);
    for (const c of ch) {
      const id = c.id.slice(3);
      assert.deepEqual(c.order, ['whole', 'detail'], `${id}: the whole silhouette comes first in reading order`);
      assert.equal(c.wholeSrc, `media/looks/${id}/front-400.webp`);
      assert.equal(c.detailSrc, `media/looks/${id}/detail-400.webp`);
      if (width < 900) assert.ok(c.whole.y + c.whole.h <= c.detail.y + 1, `${id}: at 390 px the whole look is above the detail`);
      else assert.ok(c.whole.x + c.whole.w <= c.detail.x + 1, `${id}: at 1280 px the whole look is left of the detail`);
      assert.ok(c.detail.w > c.whole.w, `${id}: the detail changes scale (shown larger)`);
    }
    assert.match(ch[0].caption, /armlet/); assert.match(ch[1].caption, /back falls/i); assert.match(ch[2].caption, /wrap/i);
    assert.deepEqual(ch.map((c) => c.next), ['#ed-comet', '#ed-fault-line', '#ed-moves']);
    assert.equal(await page.locator('#ed-moves img').count(), 4, 'Puzzleware in four moves');
    assert.equal(await page.locator('#ed-own a[href="#preview"]').count(), 1, 'Design your own leads to the workspace');
    assert.ok(await noSideScroll(page), `no horizontal scroll at ${width} px`);
    if (width === 390) {
      // the critical first load: the document, CSS, fonts, images before load, editorial.js and stills.json
      // (the studio application's own modules, the 3D stage and the agent runtime are counted apart)
      const critical = rows.filter((r) => ['document', 'stylesheet', 'font', 'image'].includes(r.type) || /js\/(editorial|ux)\.js$|stills\.json$/.test(r.url));
      const sum = critical.reduce((s, r) => s + r.bytes, 0);
      assert.ok(sum <= 250 * KB, `homepage critical first load ${sum} B at 390 px, budget 250 KB`);
      const opening = rows.find((r) => /orbit\/front-400\.webp$/.test(r.url));
      assert.ok(opening && opening.bytes <= 45 * KB, 'the opening still is the 400 px file');
    }
    assert.deepEqual(errors, [], `no console errors at ${width} px`);
    await ctx.close();
  }
  const rm = await open('', { reduced: true });
  await rm.page.waitForSelector('#chapters[data-built] .ed-chapter', { timeout: 60000 });
  assert.equal(await rm.page.evaluate(() => document.documentElement.classList.contains('ed-motion')), false, 'no reveal motion under reduced motion');
  await rm.ctx.close();
});
