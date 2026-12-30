#!/usr/bin/env node
// Presses the By hand controls, which left the site on 25 December 2026 (docs/PROGRESS.md D17): run it from a checkout of 19b9caa or earlier.
// The founder's one-page contact sheet of the capsule build (package CEA): the best moments of the two
// sites, captured at deviceScaleFactor 2 from the real pages and composed into one JPEG (<= 2400 px wide).
//
//   node scripts/evidence/final-sheet.cjs [--out scratch/hero/capsule/progress] [--tree <checkout>] [--live]
//        [--only capture|compose]
//
// Writes <out>/CE/<NN>-<name>.jpg (the captures, JPEG q80) and <out>/FINAL-contact-sheet.jpg. The output
// folder is git-ignored scratch by default: these are for looking at, not committed evidence (that is
// docs/archive/hero/, deviceScaleFactor 1, written by capsule-route.cjs and capsule-evidence.cjs).
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const opt = L.args();
const OUT = path.resolve(opt.out || path.join(L.ROOT, 'scratch/hero/capsule/progress'));
const CAP = path.join(OUT, 'CE');
const ONLY = opt.only ? String(opt.only).split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);
const STUDIO = L.SITES.studio.origin;
const FIELD = ['#D3CDC3', '#BDB6AB'];
const DSF = 2;
// the date in the sheet's header: SHEET_DATE (or --date) if given, else today's build date
const SHEET_DATE = opt.date || process.env.SHEET_DATE || new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const w = (uid, face = 'side1') => ({ uid, face });
const errors = [];

// [file, caption, sub-caption, panel width in columns of 6]
const PANELS = [];
const add = (file, title, sub, span, o = {}) => PANELS.push({ file, title, sub, span, ...o });

async function capture(file, fn) {
  const f = path.join(CAP, file);
  fs.mkdirSync(CAP, { recursive: true });
  await fn(f);
  console.log(path.relative(L.ROOT, f), `${Math.round(fs.statSync(f).size / 1024)} KB`);
  return f;
}
const jpg = (page, f, o = {}) => (o.locator || page).screenshot({ path: f, type: 'jpeg', quality: 80, animations: 'allow', caret: 'hide', ...(o.clip ? { clip: o.clip } : {}) });

async function openCreate(context, hash) {
  const p = await L.newPage(context);
  await p.page.goto(`${STUDIO}/${hash}`, { waitUntil: 'load' });
  await p.page.waitForFunction(() => document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 90000 });
  await L.waitStage(p.page, 120000);
  return p;
}
const dress = (page, wear, bodyChangeCm = 0) => page.evaluate(async ({ wear, bodyChangeCm }) => {
  const { App } = await import('./js/app.js');
  App.page.setPreview({ bodyChangeCm });
  const r = App.page.loadSample('capsule', { wear });
  if (!r.ok) throw new Error(r.reason || 'loadSample failed');
}, { wear, bodyChangeCm }).then(() => L.settle(page, 1200));
const render = (page, shot, o) => page.evaluate(async ({ shot, o, field }) => {
  const { App } = await import('./js/app.js');
  return App.page.previewController.renderShot({ light: 'studio', motion: 'still', phase: 0, yawDeg: 0, ...shot }, { type: 'image/png', field, supersample: 2, selfLined: true, ...o });
}, { shot, o, field: FIELD });
const pointerAway = (page) => page.mouse.move(2, 2);

async function captureAll(browser) {
  // 1 Home, first view
  {
    const ctx = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live, dsf: DSF });
    const p = await L.newPage(ctx);
    await p.page.goto(`${STUDIO}/`, { waitUntil: 'load' });
    await p.page.waitForTimeout(2500);
    await capture('01-home-1440.jpg', (f) => jpg(p.page, f));
    // the grid of 47
    await p.page.locator('#garments').scrollIntoViewIfNeeded();
    await p.page.evaluate(async () => { for (const img of document.querySelectorAll('#garments img')) { img.loading = 'eager'; try { await img.decode(); } catch { /* missing */ } } });
    await p.page.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const pos = getComputedStyle(el).position; if ((pos === 'fixed' || pos === 'sticky') && !el.closest('#garments')) el.style.visibility = 'hidden'; } });
    await p.page.waitForTimeout(600);
    await capture('08-grid-47.jpg', (f) => jpg(p.page, f, { locator: p.page.locator('#garments') }));
    errors.push(...p.errors);
    await ctx.close();
  }
  // 2-5 the demo beats on the Create stage (stage only, the shelf beside it is in the route frames)
  {
    const ctx = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live, dsf: DSF });
    const p = await openCreate(ctx, '?sample=capsule#create');
    const page = p.page;
    const stage = page.locator('.ws-stage');
    await page.waitForFunction(() => (document.querySelector('#stage-garment') || {}).textContent === 'Tee + mini', null, { timeout: 60000 }).catch(() => {});
    await pointerAway(page); await L.settle(page, 1200);
    await capture('02-tee-mini.jpg', (f) => jpg(page, f, { locator: stage }));
    await page.click('#pieces-shelf [data-attach="n-sleeves"]');
    await page.waitForTimeout(1500);
    await page.click('#pieces-shelf [data-attach="n-midi"]');
    await page.waitForTimeout(1500);
    for (const uid of ['n-tee', 'n-sleeves']) {
      await page.click(`#outfit-list [data-pick][data-uid="${uid}"]`);
      await page.click(`#outfit-list [data-act="reverse"][data-uid="${uid}"]`);
      await page.waitForTimeout(1200);
    }
    await page.click('#outfit-list [data-pick][data-uid="n-sleeves"]'); // deselect, no highlight in the picture
    await pointerAway(page); await L.settle(page, 1500);
    await capture('03-midi-dress.jpg', (f) => jpg(page, f, { locator: stage }));
    await page.click('#pieces-apart');
    await page.waitForFunction(() => document.querySelectorAll('#stage-labels .apart-tag').length === 4, null, { timeout: 15000 }).catch(() => {});
    await pointerAway(page); await L.settle(page, 1500);
    await capture('04-pieces-apart.jpg', (f) => jpg(page, f, { locator: stage }));
    await page.click('#pieces-apart');
    await L.settle(page, 900);
    // the assistant beat, without a key (the prepared example), as the demo does it
    for (const t of ['swap the skirt for trousers', 'make these wide-leg trousers']) {
      const prev = await page.evaluate(() => { const r = document.querySelector('#brief-reply'); return r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; });
      await page.fill('#brief', t);
      await page.click('#brief-go');
      await page.waitForFunction((prev) => { const r = document.querySelector('#brief-reply'); const x = r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; return x && x !== prev; }, prev, { timeout: 30000 });
      await page.waitForTimeout(1500);
    }
    await page.waitForFunction(() => (document.querySelector('#stage-garment') || {}).textContent === 'Long-sleeve wide-leg jumpsuit', null, { timeout: 30000 }).catch(() => {});
    await page.locator('.ws-stage').scrollIntoViewIfNeeded();
    await pointerAway(page); await L.settle(page, 1500);
    await capture('05-wide-jumpsuit-1440.jpg', (f) => jpg(page, f));
    errors.push(...p.errors);
    await ctx.close();
  }
  // 6-7 finished stills of the collection looks and the close-ups (the stage's own renderShot)
  {
    const ctx = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live, dsf: 1 });
    const p = await openCreate(ctx, '#create');
    const page = p.page;
    const looks = [
      ['06a-evening.jpg', [w('n-waistcoat', 'side2'), w('n-mini'), w('n-knee')], 30],
      ['06b-jumpsuit-camel.jpg', [w('n-waistcoat'), w('n-shorts', 'side2'), w('n-wide', 'side2')], -25],
      ['06c-bermudas.jpg', [w('n-tee'), w('n-bell'), w('n-shorts', 'side2'), w('n-bermuda', 'side2')], 25],
      ['06d-trousers.jpg', [w('n-tee'), w('n-elbow'), w('n-shorts'), w('n-trouser')], -30],
    ];
    for (const [file, wear, yaw] of looks) {
      await dress(page, wear);
      const url = await render(page, { yawDeg: yaw }, { w: 900, h: 1350 });
      await capture(file, (f) => L.pngToJpeg(page, url, f, 82));
    }
    await dress(page, [w('n-tee'), w('n-mini', 'side2')]);
    let url = await render(page, { yawDeg: 40 }, { w: 900, h: 900, closeup: 'waist-left' });
    await capture('07a-waist-tab.jpg', (f) => L.pngToJpeg(page, url, f, 82));
    await dress(page, [w('n-tee'), w('n-mini')], 4);
    url = await render(page, { yawDeg: 60 }, { w: 900, h: 900, closeup: 'side-lacing', lacing: true });
    await capture('07b-side-lacing.jpg', (f) => L.pngToJpeg(page, url, f, 82));
    errors.push(...p.errors);
    await ctx.close();
  }
  // 9 the phone: Create with the dress
  {
    const ctx = await L.newContext(browser, '390', { tree: opt.tree, live: opt.live, dsf: DSF });
    const p = await openCreate(ctx, '?sample=capsule#create');
    await dress(p.page, [w('n-tee', 'side2'), w('n-sleeves', 'side2'), w('n-mini'), w('n-midi')]);
    await p.page.evaluate(() => window.scrollTo(0, 0));
    await L.settle(p.page, 1500);
    await capture('09-phone-create-390.jpg', (f) => jpg(p.page, f));
    errors.push(...p.errors);
    await ctx.close();
  }
  // 10 the way to the cloth: Make this look, the metres per face and "Find cloth at The Remnant Room"
  {
    const ctx = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live, dsf: DSF });
    const p = await openCreate(ctx, '?sample=capsule#create');
    const page = p.page;
    await page.click('a.ctx-link[href="#make"]');
    await page.waitForFunction(() => document.documentElement.dataset.currentPanel === 'make', null, { timeout: 15000 });
    await page.locator('#shop-link a').first().waitFor({ timeout: 30000 });
    await page.locator('#shop-link').scrollIntoViewIfNeeded();
    await pointerAway(page); await L.settle(page, 900);
    await capture('10-make-cloth-1440.jpg', (f) => jpg(page, f));
    errors.push(...p.errors);
    await ctx.close();
  }
  // 12 The Remnant Room, first view
  {
    const ctx = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live, dsf: DSF });
    const p = await L.newPage(ctx);
    await p.page.goto(`${L.SITES.remnant.origin}/`, { waitUntil: 'load' });
    await p.page.waitForTimeout(2000);
    await capture('12-remnant-room-1440.jpg', (f) => jpg(p.page, f));
    errors.push(...p.errors);
    await ctx.close();
  }
}

function plan() {
  // spans are columns of a 12-column grid; o.rows / o.h: a panel that runs down several rows at a set height
  const f = (n) => path.join(CAP, n);
  add(f('01-home-1440.jpg'), '1. Studio Home', '"12 pieces. 47 garments." Tap Try the sample.', 9);
  add(f('09-phone-create-390.jpg'), 'On a phone', 'The same Create, 390 px wide', 3);
  add(f('02-tee-mini.jpg'), '2. Tee + mini', 'The sample: Pearl crew top, Ink mini', 4);
  add(f('03-midi-dress.jpg'), '3-4. Long-sleeve midi dress', 'Sleeves and midi zipped on, top and sleeves reversed to Ink', 4);
  add(f('04-pieces-apart.jpg'), '5. Pieces apart', 'Four pieces, four zips', 4);
  add(f('05-wide-jumpsuit-1440.jpg'), '6. "Make these wide-leg trousers."', 'Same shorts, new legs: slim legs off, wide legs on (two steps)', 6);
  add(f('07a-waist-tab.jpg'), 'Grows with you', 'Waist tab on the Camel mini: two self-covered buttons', 3);
  add(f('07b-side-lacing.jpg'), 'Side lacing', 'On the crew top, let out (close-up only)', 3);
  add(f('06a-evening.jpg'), 'Waistcoat + pencil skirt', 'The one Oxblood face', 3);
  add(f('06b-jumpsuit-camel.jpg'), 'Waistcoat wide-leg jumpsuit', 'All Camel', 3);
  add(f('06c-bermudas.jpg'), 'Bell-sleeve top + bermudas', 'Pearl and Camel', 3);
  add(f('06d-trousers.jpg'), 'Elbow-sleeve top + slim trousers', 'Pearl and Ink', 3);
  add(f('08-grid-47.jpg'), 'See all 47', '5 tops x 7 lowers: every garment the 12 pieces make', 8, { rows: 2 });
  add(f('10-make-cloth-1440.jpg'), 'Make this look', 'Metres per face, and the way to the cloth', 4);
  add(f('12-remnant-room-1440.jpg'), 'The Remnant Room', "Supplies the capsule's crepe", 4);
}

async function compose(browser) {
  plan();
  const missing = PANELS.filter((x) => !fs.existsSync(x.file));
  if (missing.length) throw new Error(`missing captures: ${missing.map((x) => path.basename(x.file)).join(', ')} (run with --only capture first)`);
  const FONT = (wt) => `data:font/woff2;base64,${fs.readFileSync(path.join(L.ROOT, `studio/fonts/dm-sans-latin-${wt}-normal.woff2`)).toString('base64')}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = 2400;
  const cells = PANELS.map((x) => `<figure style="grid-column:span ${x.span}${x.rows ? `;grid-row:span ${x.rows}` : ''}"${x.rows ? ' data-rows' : ''}><div class="img"><img src="data:image/jpeg;base64,${fs.readFileSync(x.file).toString('base64')}"></div><figcaption><b>${esc(x.title)}</b> <span>${esc(x.sub)}</span></figcaption></figure>`).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:DM;src:url(${FONT(400)});font-weight:400}@font-face{font-family:DM;src:url(${FONT(500)});font-weight:500}
*{box-sizing:border-box;margin:0}body{width:${W}px;background:#F6F2EA;color:#16181C;font:400 21px/1.35 DM,sans-serif;padding:36px 40px 40px}
header{display:flex;align-items:baseline;gap:24px;margin:0 0 26px}h1{font:500 40px/1.1 DM,sans-serif}header p{color:#5E5953}
.grid{display:grid;grid-template-columns:repeat(12,1fr);gap:22px 22px;align-items:start}
.img{background:#E9E3D8;border:1px solid #DDD6CA;display:flex;justify-content:center;align-items:center;overflow:hidden;height:var(--h)}
.img img{display:block;max-width:100%;max-height:100%;object-fit:contain}
figcaption{padding:8px 2px 0}figcaption b{font-weight:500}figcaption span{color:#5E5953}
</style></head><body><header><h1>SZUGAR capsule · 12 pieces, 47 garments</h1><p>The 90-second demo and the two sites, as built on feature/hero-puzzleware (${SHEET_DATE}). Browser method (tailor-hang), clay figure, matte wool crepe.</p></header>
<div class="grid">${cells}</div></body></html>`;
  const page = await browser.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  // one height per row: the tallest image scaled to its cell width, capped, so the rows stay even
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
    const natural = (f) => { const i = f.querySelector('img'); return f.getBoundingClientRect().width * (i.naturalHeight / i.naturalWidth); };
    const figs = [...document.querySelectorAll('figure:not([data-rows])')];
    const rows = new Map();
    for (const f of figs) { const top = Math.round(f.getBoundingClientRect().top); if (!rows.has(top)) rows.set(top, []); rows.get(top).push(f); }
    for (const list of rows.values()) {
      const h = Math.min(1100, Math.max(...list.map(natural)));
      for (const f of list) f.style.setProperty('--h', `${Math.round(h)}px`);
    }
    // a panel over several rows fills the height of the rows beside it (laid out first), never more than its image needs
    for (const f of document.querySelectorAll('figure[data-rows]')) {
      f.style.setProperty('--h', '10px');
      const cap = f.querySelector('figcaption').getBoundingClientRect().height;
      const span = f.getBoundingClientRect();
      const beside = [...document.querySelectorAll('figure:not([data-rows])')].filter((g) => { const r = g.getBoundingClientRect(); return r.top >= span.top - 2 && r.left > span.left; });
      const bottom = Math.max(...beside.map((g) => g.getBoundingClientRect().bottom));
      f.style.setProperty('--h', `${Math.round(Math.min(natural(f), bottom - span.top - cap - 2))}px`);
    }
  });
  const file = path.join(OUT, 'FINAL-contact-sheet.jpg');
  await page.screenshot({ path: file, type: 'jpeg', quality: 80, fullPage: true });
  const dims = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  await page.close();
  console.log(path.relative(L.ROOT, file), `${dims[0]} x ${dims[1]} px`, `${Math.round(fs.statSync(file).size / 1024)} KB`);
}

(async () => {
  const browser = await L.launch({ live: opt.live });
  try {
    if (want('capture')) await captureAll(browser);
    if (want('compose')) await compose(browser);
  } finally { await browser.close(); }
  if (errors.length) { console.log('page errors:', errors.slice(0, 6)); process.exit(1); }
})().catch((e) => { console.error(e); process.exit(1); });
