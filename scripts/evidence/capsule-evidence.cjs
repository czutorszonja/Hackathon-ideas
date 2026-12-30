#!/usr/bin/env node
// Presses the By hand controls, which left the site on 25 December 2026 (docs/PROGRESS.md D17): run it from a checkout of 19b9caa or earlier.
// Capsule evidence stills (BUILD-CAPSULE §4 C5B, item 2), from the real pages:
//   screens   the first screen of each site (Studio Home, The Remnant Room) at 1440 and 390
//   grid      the 6 x 8 grid of 47 garments on Studio Home, and one cell tapped (its pieces)
//   apart     Pieces apart on the Create stage (the Long-sleeve midi dress, four pieces labelled)
//   swap      the mid-swap: the slim ankle legs off, the wide legs sliding up to the same shorts
//             (the page clock is held 850 ms into the stage's 1.2 s swap, as the Home still is made)
//   tabs      the waist adjuster tabs, close up (the stage's renderShot closeup 'waist-left')
//   lacing    the side lacing on the crew top, close up, laced in and let out (renderShot lacing)
//   refusal   the missing-join refusal: the waistcoat on, "put the sleeves on the waistcoat"
//   reverse   a colour-only reverse: the mini turned from Ink to Camel; the stage's mesh hash and the
//             outline silhouette before and after prove the cut did not change
//
//   node scripts/evidence/capsule-evidence.cjs [--only screens,grid,...] [--out docs/archive/hero] [--tree <checkout>] [--live]
//
// Every image is JPEG q75 at deviceScaleFactor 1 (renderShot stills are drawn at their own pixel
// size). Numbers go to <out>/evidence/evidence.json. Exit code 1 on a page error.
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const opt = L.args();
const OUT = path.resolve(opt.out || path.join(L.ROOT, 'docs/archive/hero'));
const ONLY = opt.only ? String(opt.only).split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);
const STUDIO = L.SITES.studio.origin;
const FIELD = ['#F8F0E2', '#EDE1CE'];
const report = { at: new Date().toISOString(), items: {}, errors: {} };
const rel = (f) => path.relative(L.ROOT, f);

/** Side-by-side panels with a caption under each, drawn in the page's canvas and written as JPEG. */
async function compose(page, panels, file, o = {}) {
  const jpg = await page.evaluate(async ({ panels, o }) => {
    const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const imgs = await Promise.all(panels.map((p) => load(p.src)));
    const h = o.height || Math.max(...imgs.map((i) => i.naturalHeight));
    const ws = imgs.map((i) => Math.round(i.naturalWidth * (h / i.naturalHeight)));
    const gap = 12; const cap = 54;
    const c = document.createElement('canvas');
    c.width = ws.reduce((a, b) => a + b, 0) + gap * (imgs.length + 1);
    c.height = h + cap + gap;
    const g = c.getContext('2d');
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, c.width, c.height);
    let x = gap;
    imgs.forEach((img, k) => {
      g.drawImage(img, x, gap, ws[k], h);
      g.fillStyle = '#16181C'; g.font = '500 17px "DM Sans", system-ui, sans-serif'; g.textBaseline = 'top';
      g.fillText(panels[k].caption || '', x + 2, gap + h + 10, ws[k] - 4);
      if (panels[k].sub) { g.fillStyle = '#5E5953'; g.font = '400 14px "DM Sans", system-ui, sans-serif'; g.fillText(panels[k].sub, x + 2, gap + h + 31, ws[k] - 4); }
      x += ws[k] + gap;
    });
    return c.toDataURL('image/jpeg', 0.76);
  }, { panels, o });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64'));
  return file;
}
const fileUrl = (f) => `data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}`;

/** Open the Studio's Create view with the 3D stage started, in Finished material and studio light. */
async function openCreate(context, hash = '#create') {
  const p = await L.newPage(context);
  await p.page.goto(`${STUDIO}/${hash}`, { waitUntil: 'load' });
  await p.page.waitForFunction(() => document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 60000 });
  await L.waitStage(p.page);
  return p;
}
/** Put a capsule outfit on the figure: [{uid, face}] (copy of the collection looks' wear lists). */
const dress = async (page, wear, bodyChangeCm = 0) => {
  await page.evaluate(async ({ wear, bodyChangeCm }) => {
    const { App } = await import('./js/app.js');
    App.page.setPreview({ bodyChangeCm });
    const r = App.page.loadSample('capsule', { wear });
    if (!r.ok) throw new Error(r.reason || 'loadSample failed');
  }, { wear, bodyChangeCm });
  await L.settle(page, 900);
};
const w = (uid, face = 'side1') => ({ uid, face });
/** renderShot of the stage as it is (PNG data URL). */
const render = (page, shot, o) => page.evaluate(async ({ shot, o, field }) => {
  const { App } = await import('./js/app.js');
  return App.page.previewController.renderShot({ light: 'studio', motion: 'still', phase: 0, yawDeg: 0, ...shot }, { type: 'image/png', field, supersample: 2, selfLined: true, ...o });
}, { shot, o, field: FIELD });

// ---------- items ----------
async function screens(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    for (const [name, site, where] of [['studio-home', 'studio', '/'], ['remnant-room', 'remnant', '/']]) {
      const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
      const p = await L.newPage(context);
      await p.page.goto(`${L.SITES[site].origin}${where}`, { waitUntil: 'load' });
      await p.page.waitForTimeout(1800);
      const f = path.join(OUT, 'screens', `${name}-first-${size}.jpg`);
      await L.shot(p.page, f);
      out.push({ file: rel(f), sideways: await L.sideways(p.page), errors: p.errors });
      if (p.errors.length) report.errors[`screens:${name}-${size}`] = p.errors;
      await context.close();
    }
  }
  report.items.screens = out;
}

async function grid(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await L.newPage(context);
    const page = p.page;
    await page.goto(`${STUDIO}/`, { waitUntil: 'load' });
    await page.locator('#garments').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    // every thumbnail decoded before the shot
    await page.evaluate(async () => { for (const img of document.querySelectorAll('#garments img')) { img.loading = 'eager'; try { await img.decode(); } catch { /* missing */ } } });
    const f = path.join(OUT, 'screens', `garment-grid-${size}.jpg`);
    // the sticky site header would sit over the top row of an element shot: hide fixed/sticky bars outside the grid for it
    await page.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const pos = getComputedStyle(el).position; if ((pos === 'fixed' || pos === 'sticky') && !el.closest('#garments')) { el.dataset.evHidden = el.style.visibility || '-'; el.style.visibility = 'hidden'; } } });
    await L.shot(page, f, { locator: page.locator('#garments') });
    await page.evaluate(() => { for (const el of document.querySelectorAll('[data-ev-hidden]')) { el.style.visibility = el.dataset.evHidden === '-' ? '' : el.dataset.evHidden; delete el.dataset.evHidden; } });
    const cells = await page.evaluate(() => document.querySelectorAll('#garments [data-key], #garments .grid-cell, #garments td, #garments [role="gridcell"]').length);
    // tap one inner cell (a dress) to show its pieces
    const cell = page.locator('#garments button, #garments [data-key]').filter({ hasText: /dress/i }).first();
    let tapped = null;
    if (await cell.count()) {
      await cell.scrollIntoViewIfNeeded();
      if (size === '390') await cell.tap(); else await cell.click();
      await page.waitForTimeout(900);
      // put the grid's top just below the sticky header so the header covers no cell
      await page.evaluate(() => { const g = document.querySelector('#garments'); const h = [...document.querySelectorAll('header')].find((e) => /fixed|sticky/.test(getComputedStyle(e).position)); const top = g.getBoundingClientRect().top - (h ? h.getBoundingClientRect().height : 0) - 8; window.scrollBy(0, top); });
      await page.waitForTimeout(300);
      tapped = path.join(OUT, 'screens', `garment-grid-tap-${size}.jpg`);
      await L.shot(page, tapped);
    }
    out.push({ file: rel(f), tapped: tapped && rel(tapped), cells, errors: p.errors });
    if (p.errors.length) report.errors[`grid:${size}`] = p.errors;
    await context.close();
  }
  report.items.grid = out;
}

const MIDI_DRESS = [w('n-tee', 'side2'), w('n-sleeves', 'side2'), w('n-mini'), w('n-midi')];
const LONG_JUMPSUIT = [w('n-tee', 'side2'), w('n-sleeves', 'side2'), w('n-shorts'), w('n-trouser')];

async function apart(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await openCreate(context);
    const page = p.page;
    await dress(page, MIDI_DRESS);
    if (size === '390') await page.locator('.ws-stage').scrollIntoViewIfNeeded();
    await page.click('#pieces-apart');
    await page.waitForFunction(() => document.querySelectorAll('#stage-labels .apart-tag').length === 4, null, { timeout: 15000 }).catch(() => {});
    await L.settle(page, 1200);
    const f = path.join(OUT, 'puzzle', `pieces-apart-${size}.jpg`);
    await L.shot(page, f, { locator: page.locator('.ws-stage') });
    const tags = await page.evaluate(() => [...document.querySelectorAll('#stage-labels .apart-tag')].map((n) => n.textContent.trim()));
    out.push({ file: rel(f), tags, label: (await L.stageLabel(page)).name, errors: p.errors });
    if (p.errors.length) report.errors[`apart:${size}`] = p.errors;
    await context.close();
  }
  report.items.apart = out;
}

async function swap(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await openCreate(context);
    const page = p.page;
    await dress(page, LONG_JUMPSUIT);
    if (size === '390') await page.locator('#pieces-shelf').scrollIntoViewIfNeeded();
    // hold the stage's clock, press Swap on the shelf, move the clock 850 ms into the swap
    await page.evaluate(() => {
      const real = performance.now.bind(performance);
      window.__clock = { real, held: real() }; window.__clock.t0 = window.__clock.held;
      performance.now = () => (window.__clock.held == null ? real() : window.__clock.held);
    });
    await page.click('#pieces-shelf [data-swap="n-wide"][data-with="n-trouser"]');
    await page.waitForTimeout(300);
    await page.evaluate(() => { window.__clock.held = window.__clock.t0 + 850; });
    if (size === '390') await page.locator('.ws-stage').scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const f = path.join(OUT, 'puzzle', `mid-swap-${size}.jpg`);
    await L.shot(page, f, { locator: page.locator('.ws-stage') });
    const msg = await page.textContent('#outfit-msg');
    await page.evaluate(() => { window.__clock.held = window.__clock.t0 + 5000; });
    await page.waitForTimeout(400);
    await page.evaluate(() => { performance.now = window.__clock.real; window.__clock = null; });
    await L.settle(page, 800);
    const after = path.join(OUT, 'puzzle', `after-swap-${size}.jpg`);
    await L.shot(page, after, { locator: page.locator('.ws-stage') });
    out.push({ file: rel(f), after: rel(after), msg, label: (await L.stageLabel(page)).name, worn: await L.worn(page), errors: p.errors });
    if (p.errors.length) report.errors[`swap:${size}`] = p.errors;
    await context.close();
  }
  report.items.swap = out;
}

async function tabs(browser) {
  const context = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live });
  const p = await openCreate(context);
  const page = p.page;
  const files = [];
  for (const [name, wear, caption] of [
    ['mini', [w('n-tee'), w('n-mini', 'side2')], 'Waist tab on the mini (Camel face)'],
    ['shorts', [w('n-tee'), w('n-shorts')], 'Waist tab on the shorts (Ink face)'],
  ]) {
    await dress(page, wear);
    const url = await render(page, { yawDeg: 40 }, { w: 720, h: 720, closeup: 'waist-left' });
    const f = path.join(OUT, 'puzzle', `waist-tab-${name}.jpg`);
    await L.pngToJpeg(page, url, f);
    files.push({ f, caption });
  }
  const sheet = path.join(OUT, 'puzzle', 'waist-tabs.jpg');
  await compose(page, files.map((x) => ({ src: fileUrl(x.f), caption: x.caption, sub: 'Two self-covered buttons: each side takes in or lets out 5 cm.' })), sheet, { height: 560 });
  report.items.tabs = { files: files.map((x) => rel(x.f)), sheet: rel(sheet), errors: p.errors };
  if (p.errors.length) report.errors.tabs = p.errors;
  await context.close();
}

async function lacing(browser) {
  const context = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live });
  const p = await openCreate(context);
  const page = p.page;
  const files = [];
  for (const [name, change, caption] of [['laced-in', 0, 'Side lacing laced in (sample figure)'], ['let-out', 4, 'Side lacing let out (body + 4 cm)']]) {
    await dress(page, [w('n-tee'), w('n-mini')], change);
    await L.settle(page, 1000);
    const url = await render(page, { yawDeg: 60 }, { w: 720, h: 720, closeup: 'side-lacing', lacing: true });
    const f = path.join(OUT, 'puzzle', `side-lacing-${name}.jpg`);
    await L.pngToJpeg(page, url, f);
    files.push({ f, caption });
  }
  await dress(page, [w('n-tee'), w('n-mini')], 0);
  const sheet = path.join(OUT, 'puzzle', 'side-lacing.jpg');
  await compose(page, files.map((x) => ({ src: fileUrl(x.f), caption: x.caption, sub: 'Tonal cord and eyelets; hidden in full-length shots.' })), sheet, { height: 560 });
  report.items.lacing = { files: files.map((x) => rel(x.f)), sheet: rel(sheet), errors: p.errors };
  if (p.errors.length) report.errors.lacing = p.errors;
  await context.close();
}

async function refusal(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await L.newPage(context);
    const page = p.page;
    // the prepared example: Try the sample, then the walkthrough sentences (no AI provider)
    await page.goto(`${STUDIO}/?sample=capsule#create`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 60000 });
    await L.waitStage(page);
    await page.waitForFunction(() => { const el = document.querySelector('#stage-garment'); return el && el.textContent.trim() === 'Tee + mini'; }, null, { timeout: 60000 });
    const say = async (t) => {
      if (size === '390') await page.locator('#brief').scrollIntoViewIfNeeded();
      const prev = await page.evaluate(() => { const r = document.querySelector('#brief-reply'); return r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; });
      await page.fill('#brief', t);
      await page.click('#brief-go');
      await page.waitForFunction((prev) => { const r = document.querySelector('#brief-reply'); const x = r && !r.hidden ? document.querySelector('#brief-reply-text').textContent.trim() : ''; return x && x !== prev; }, prev, { timeout: 20000 });
      await page.waitForTimeout(500);
      return page.textContent('#brief-reply-text');
    };
    const r1 = await say('add the long sleeves');
    const r2 = await say('put on the waistcoat');
    await L.settle(page, 900);
    const r3 = await say('put the sleeves on the waistcoat');
    await L.settle(page, 600);
    // the reply under the brief, with the figure (waistcoat, no sleeves) beside it at 1440
    if (size === '390') await page.locator('#brief-reply').scrollIntoViewIfNeeded();
    const f = path.join(OUT, 'puzzle', `refusal-sleeves-on-waistcoat-${size}.jpg`);
    await L.shot(page, f);
    // the shelf: what the sleeves say while the waistcoat is on
    await page.locator('#pieces-shelf').scrollIntoViewIfNeeded();
    const shelf = await page.evaluate(() => (document.querySelector('#pieces-shelf') || {}).innerText || '');
    const f2 = path.join(OUT, 'puzzle', `refusal-shelf-${size}.jpg`);
    await L.shot(page, f2);
    out.push({ file: rel(f), shelfFile: rel(f2), replies: [r1, r2, r3], label: (await L.stageLabel(page)).name, worn: await L.worn(page), shelf: shelf.replace(/\s+/g, ' ').slice(0, 600), errors: p.errors });
    if (p.errors.length) report.errors[`refusal:${size}`] = p.errors;
    await context.close();
  }
  report.items.refusal = out;
}

async function reverse(browser) {
  const context = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live });
  const p = await openCreate(context);
  const page = p.page;
  await dress(page, [w('n-tee'), w('n-mini')]);
  const FRAME = { preset: 'full', yTopCm: 175, yBottomCm: 40, halfWidthCm: 40 };
  const state = async () => page.evaluate(async () => { const { App } = await import('./js/app.js'); const c = App.page.previewController; return { hash: c.meshHash(), worn: App.page.modules.map((m) => `${m.uid}:${m.faceOut || 'side1'}`) }; });
  const outline = async () => page.evaluate(async ({ FRAME }) => {
    const { App } = await import('./js/app.js'); const c = App.page.previewController;
    c.setOutline(true);
    try { return c.renderShot({ yawDeg: 0, framing: FRAME, light: 'studio', motion: 'still', phase: 0 }, { w: 400, h: 600, type: 'image/png', supersample: 1 }); } finally { c.setOutline(false); }
  }, { FRAME });
  const before = { ...(await state()), still: await render(page, { framing: FRAME }, { w: 600, h: 900 }), outline: await outline() };
  // turn the mini, as the shelf's Reverse does
  if (await page.locator('#outfit-list [data-pick][data-uid="n-mini"]').count()) {
    await page.click('#outfit-list [data-pick][data-uid="n-mini"]');
    await page.click('#outfit-list [data-act="reverse"][data-uid="n-mini"]');
  } else {
    await page.evaluate(async () => { const { App } = await import('./js/app.js'); App.page.assemble({ do: 'reverse', piece: 'n-mini' }); });
  }
  await page.waitForFunction(() => /second face/i.test(document.querySelector('#outfit-msg').textContent), null, { timeout: 15000 }).catch(() => {});
  await L.settle(page, 1200);
  const after = { ...(await state()), still: await render(page, { framing: FRAME }, { w: 600, h: 900 }), outline: await outline() };
  // silhouette difference: binarise both outline renders, count differing pixels against garment pixels
  const diff = await page.evaluate(async ({ a, b }) => {
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const W = ia.naturalWidth; const H = ia.naturalHeight;
    const px = (img) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, W, H).data; };
    const da = px(ia); const db = px(ib);
    let garment = 0; let differ = 0;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); const out = g.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const A = da[4 * i] < 128; const B = db[4 * i] < 128;
      if (A || B) garment++;
      if (A !== B) differ++;
      const v = A && B ? 40 : A !== B ? -1 : 246;
      if (v < 0) { out.data[4 * i] = 200; out.data[4 * i + 1] = 30; out.data[4 * i + 2] = 30; } else { out.data[4 * i] = v; out.data[4 * i + 1] = v; out.data[4 * i + 2] = v; }
      out.data[4 * i + 3] = 255;
    }
    g.putImageData(out, 0, 0);
    return { garment, differ, share: garment ? differ / garment : 0, image: c.toDataURL('image/png') };
  }, { a: before.outline, b: after.outline });
  const tmpA = path.join(OUT, 'puzzle', '.rev-a.jpg'); const tmpB = path.join(OUT, 'puzzle', '.rev-b.jpg'); const tmpD = path.join(OUT, 'puzzle', '.rev-d.jpg');
  await L.pngToJpeg(page, before.still, tmpA); await L.pngToJpeg(page, after.still, tmpB); await L.pngToJpeg(page, diff.image, tmpD);
  const sheet = path.join(OUT, 'puzzle', 'reverse-colour-only.jpg');
  const pct = (diff.share * 100).toFixed(2);
  await compose(page, [
    { src: fileUrl(tmpA), caption: 'Before: Tee + mini, the mini Ink side out', sub: `mesh hash ${before.hash}` },
    { src: fileUrl(tmpB), caption: 'After Reverse: the same mini, Camel side out', sub: `mesh hash ${after.hash}` },
    { src: fileUrl(tmpD), caption: `Outline before and after: ${pct}% of garment pixels differ`, sub: 'grey = both, red = only one (none expected)' },
  ], sheet, { height: 720 });
  for (const f of [tmpA, tmpB, tmpD]) fs.rmSync(f, { force: true });
  report.items.reverse = { sheet: rel(sheet), before: { hash: before.hash, worn: before.worn }, after: { hash: after.hash, worn: after.worn }, sameMesh: before.hash === after.hash, silhouette: { garmentPx: diff.garment, differPx: diff.differ, share: diff.share }, errors: p.errors };
  if (p.errors.length) report.errors.reverse = p.errors;
  await context.close();
}

// ---------- BRIEF-UX §7 tasks (docs/archive/hero/UX-TASKS.md) ----------
/** Task 3: attach a piece, reverse only that piece, remove it, the garment in view throughout. */
async function task3(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await openCreate(context, '?sample=capsule#create');
    const page = p.page;
    await page.waitForFunction(() => { const el = document.querySelector('#stage-garment'); return el && el.textContent.trim() === 'Tee + mini'; }, null, { timeout: 60000 });
    const msg = (re) => page.waitForFunction((src) => new RegExp(src, 'i').test(document.querySelector('#outfit-msg').textContent), re.source, { timeout: 20000 }).catch(() => {});
    const snap = async (name) => {
      const f = path.join(OUT, 'ux', `task3-${name}-${size}.jpg`);
      if (size === '390') await page.locator('.ws-stage').scrollIntoViewIfNeeded();
      await L.settle(page, 900);
      await L.shot(page, f);
      return { file: rel(f), label: (await L.stageLabel(page)).name, worn: await L.worn(page), msg: (await page.textContent('#outfit-msg')).trim() };
    };
    // open a worn piece's tools unless they are open already (an attached piece opens selected)
    const pick = async (uid, tool) => { if (!(await page.locator(`#outfit-list ${tool}[data-uid="${uid}"]`).isVisible())) await page.click(`#outfit-list [data-pick][data-uid="${uid}"]`); };
    const steps = [];
    if (size === '390') await page.locator('#pieces-shelf').scrollIntoViewIfNeeded();
    await page.click('#pieces-shelf [data-attach="n-bell"]');
    await msg(/zipped on/);
    steps.push(await snap('1-attach'));
    if (size === '390') await page.locator('#outfit-list').scrollIntoViewIfNeeded();
    await pick('n-bell', '[data-act="reverse"]');
    await page.click('#outfit-list [data-act="reverse"][data-uid="n-bell"]');
    await msg(/second face/);
    steps.push(await snap('2-reverse-only-sleeves'));
    if (size === '390') await page.locator('#outfit-list').scrollIntoViewIfNeeded();
    await pick('n-bell', '[data-remove]');
    await page.click('#outfit-list [data-remove][data-uid="n-bell"]');
    await msg(/off/);
    steps.push(await snap('3-remove'));
    out.push({ size, steps, sideways: await L.sideways(page), errors: p.errors });
    if (p.errors.length) report.errors[`task3:${size}`] = p.errors;
    await context.close();
  }
  report.items.task3 = out;
}

/** Task 4: measurements and patterns from the creator (Fit to me, Make this look), then Back to the same look. */
async function task4(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await openCreate(context, '?sample=capsule#create');
    const page = p.page;
    await page.waitForFunction(() => { const el = document.querySelector('#stage-garment'); return el && el.textContent.trim() === 'Tee + mini'; }, null, { timeout: 60000 });
    const look = () => page.evaluate(async () => { const { App } = await import('./js/app.js'); return App.page.modules.map((m) => `${m.uid}:${m.faceOut || 'side1'}`).join(' '); });
    const before = await look();
    const files = {};
    for (const [name, sel] of [['fit', 'a.ctx-link[href="#fit"]'], ['make', 'a.ctx-link[href="#make"]']]) {
      await page.locator(sel).scrollIntoViewIfNeeded();
      await page.click(sel);
      await page.waitForFunction((n) => document.documentElement.dataset.currentPanel === n, name, { timeout: 15000 });
      await page.waitForTimeout(900);
      await page.evaluate(() => window.scrollTo(0, 0));
      const f = path.join(OUT, 'ux', `task4-${name}-${size}.jpg`);
      await L.shot(page, f);
      files[name] = rel(f);
      await page.click(`#${name} [data-panel-back]`);
      await page.waitForFunction(() => !document.documentElement.dataset.currentPanel, null, { timeout: 15000 });
    }
    await page.waitForTimeout(600);
    const f = path.join(OUT, 'ux', `task4-back-${size}.jpg`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await L.shot(page, f);
    files.back = rel(f);
    out.push({ size, files, sameLook: (await look()) === before, label: (await L.stageLabel(page)).name, errors: p.errors });
    if (p.errors.length) report.errors[`task4:${size}`] = p.errors;
    await context.close();
  }
  report.items.task4 = out;
}

/**
 * Task 5: find cloth for the look at The Remnant Room, and back to the Studio with the outfit intact.
 * Make this look -> "Find cloth at The Remnant Room" (the shop opens in a new tab) -> the capsule's
 * wool crepe card there -> close the shop tab -> Back to the look.
 */
async function task5(browser) {
  const out = [];
  for (const size of ['1440', '390']) {
    const context = await L.newContext(browser, size, { tree: opt.tree, live: opt.live });
    const p = await openCreate(context, '?sample=capsule#create');
    const page = p.page;
    await page.waitForFunction(() => { const el = document.querySelector('#stage-garment'); return el && el.textContent.trim() === 'Tee + mini'; }, null, { timeout: 60000 });
    const look = () => page.evaluate(async () => { const { App } = await import('./js/app.js'); return App.page.modules.map((m) => `${m.uid}:${m.faceOut || 'side1'}`).join(' '); });
    const before = await look();
    await page.locator('a.ctx-link[href="#make"]').scrollIntoViewIfNeeded();
    await page.click('a.ctx-link[href="#make"]');
    await page.waitForFunction(() => document.documentElement.dataset.currentPanel === 'make', null, { timeout: 15000 });
    const link = page.locator('#shop-link a').first();
    await link.waitFor({ timeout: 30000 });
    await link.scrollIntoViewIfNeeded();
    await page.waitForTimeout(600);
    const files = {};
    let f = path.join(OUT, 'ux', `task5-studio-${size}.jpg`);
    await L.shot(page, f); files.studio = rel(f);
    const linkText = ((await link.textContent()) || '').replace(/\s+/g, ' ').trim();
    const [shop] = await Promise.all([context.waitForEvent('page'), link.click()]);
    const shopErrors = [];
    shop.on('pageerror', (e) => shopErrors.push(String(e)));
    await shop.waitForLoadState('load');
    // the capsule's wool crepe: the card that says what one face of each capsule piece takes
    const card = shop.locator('article.fabric-card', { has: shop.locator('.cuts') }).first();
    await card.waitFor({ timeout: 30000 });
    await card.scrollIntoViewIfNeeded();
    await shop.waitForTimeout(1200);
    f = path.join(OUT, 'ux', `task5-shop-arrival-${size}.jpg`);
    await L.shot(shop, f); files.arrival = rel(f);
    const crepe = await card.evaluate((a) => { const h = a.querySelector('h3'); const c = a.querySelector('.cuts'); return { name: h ? h.textContent.trim() : '', cuts: c ? c.innerText.replace(/\s+/g, ' ').trim().slice(0, 200) : '' }; });
    const shopSideways = await L.sideways(shop);
    await shop.close();
    const shopClosed = shop.isClosed();
    await page.bringToFront();
    await page.click('#make [data-panel-back]').catch(() => {});
    await page.waitForFunction(() => !document.documentElement.dataset.currentPanel, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(900);
    await page.evaluate(() => window.scrollTo(0, 0));
    f = path.join(OUT, 'ux', `task5-back-${size}.jpg`);
    await L.shot(page, f); files.back = rel(f);
    out.push({ size, files, linkText, crepe, shopClosed, sideways: (await L.sideways(page)) || shopSideways, sameLook: (await look()) === before, label: (await L.stageLabel(page)).name, errors: [...p.errors, ...shopErrors] });
    if (p.errors.length || shopErrors.length) report.errors[`task5:${size}`] = [...p.errors, ...shopErrors];
    await context.close();
  }
  report.items.task5 = out;
}

/** Keyboard: Tab from the top of Studio Home to Try the sample; the focus ring is visible. */
async function focus(browser) {
  const context = await L.newContext(browser, '1440', { tree: opt.tree, live: opt.live });
  const p = await L.newPage(context);
  const page = p.page;
  await page.goto(`${STUDIO}/`, { waitUntil: 'load' });
  await page.waitForTimeout(1000);
  const order = [];
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const t = await page.evaluate(() => { const a = document.activeElement; return a ? (a.textContent || a.getAttribute('aria-label') || a.id || a.tagName).trim().replace(/\s+/g, ' ').slice(0, 40) : ''; });
    order.push(t);
    if (/^Try the sample$/.test(t)) break;
  }
  const f = path.join(OUT, 'ux', 'focus-try-the-sample-1440.jpg');
  await L.shot(page, f);
  report.items.focus = { file: rel(f), tabOrder: order, errors: p.errors };
  if (p.errors.length) report.errors.focus = p.errors;
  await context.close();
}

(async () => {
  const browser = await L.launch({ live: opt.live });
  const items = { screens, grid, apart, swap, tabs, lacing, refusal, reverse, task3, task4, task5, focus };
  try {
    for (const [k, fn] of Object.entries(items)) {
      if (!want(k)) continue;
      const t = Date.now();
      try { await fn(browser); console.log(`${k}: done in ${((Date.now() - t) / 1000).toFixed(1)} s`); } catch (e) { report.errors[k] = [String(e.stack || e).slice(0, 600)]; console.log(`${k}: FAILED ${String(e).slice(0, 300)}`); }
    }
  } finally { await browser.close(); }
  const jf = path.join(OUT, 'evidence', 'evidence.json');
  fs.mkdirSync(path.dirname(jf), { recursive: true });
  let prev = {};
  try { prev = JSON.parse(fs.readFileSync(jf, 'utf8')); } catch { /* first run */ }
  const merged = { ...prev, at: report.at, items: { ...(prev.items || {}), ...report.items }, errors: { ...Object.fromEntries(Object.entries(prev.errors || {}).filter(([k]) => !Object.keys(items).some((i) => want(i) && k.startsWith(i)))), ...report.errors } };
  fs.writeFileSync(jf, JSON.stringify(merged, null, 1));
  console.log(JSON.stringify(report.items, null, 1).slice(0, 4000));
  console.log('errors:', JSON.stringify(report.errors));
  process.exit(Object.keys(report.errors).length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
