#!/usr/bin/env node
// Presses the By hand controls, which left the site on 25 December 2026 (docs/PROGRESS.md D17): run it from a checkout of 19b9caa or earlier.
// The capsule check sheet's renders (scratch/hero/capsule/BUILD-CAPSULE.md §1.6-1.8, package C2C).
// Not part of npm test, not deployed. Our own 3D only: no reference photo is read or written.
//
//   node scripts/render-capsule-proofs.cjs --url http://127.0.0.1:9199/ [--out scratch/hero/capsule/check]
//        [--only flats,looks,more,grid,apart,swap,tabs,lacing,figure]
//   python3 -I scripts/capsule-contact-sheet.py scratch/hero/capsule/check
//
// Everything is shot on the Studio stage (studio light, luxe display, Finished material, made to
// measure, deviceScaleFactor 2, supersample 2, self-lined: the inside drawn in the face that is out)
// through scripts/capsule-shots.cjs, to <out>/raw/*.png, plus <out>/raw/check.json (what was shot,
// the names, the faces, the swap timings and any page errors). The default <out> is git-ignored.
//   flats   the twelve pieces alone, each face from the front, cut out by the composer against a
//           teal key (the empty stage is shot too)
//   looks   the six collection looks (capsule.js CAPSULE_LOOKS) front, three-quarter, side and back:
//           method A's framing and angles (this replaces scripts/render-method-a.cjs)
//   more    the rest of capsule.js CHECK_OUTFITS (method A's test outfits), the same four angles
//   grid    the 47 garments: 5 tops alone, 7 lowers alone, the 35 one-colour garments
//   apart   Pieces apart (renderShot {apart}) for every look, front and three-quarter
//   swap    the live swap on the stage (the shelf's Swap), slim ankle legs off and wide legs on: the
//           stage screenshotted at 0.1-1.4 s into the 1.2 s move (its clock held), and before and after
//   tabs    the waist tabs close up (closeup 'waist-left', from 40 degrees: at its own 62 the A-pose arm
//           covers the side seam) on buttons 1, 2 and 3 (body change +4, 0, -4 cm; the fit report's
//           buttons are written to check.json)
//   lacing  the side lacing close up (lacing:true, closeup 'side-lacing', from 60 degrees: at its own 84
//           the arm hides it) open and closed (body change +4 / -4 cm), and concealed as in the full shots
//   figure  the build check (display figure and a fuller medium build), last
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { openStudio, shoot, FIELD } = require('./capsule-shots.cjs');

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:9199/');
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'scratch', 'hero', 'capsule', 'check')));
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);

// method A: full figure down to just below the feet, 600 x 900, the four angles
const FULL = { preset: 'full', yTopCm: 188, yBottomCm: -12, halfWidthCm: 40 };
const ANGLES = [['front', 0], ['three', 35], ['side', 90], ['back', 180]];
const SELF = { selfLined: true };
const KEY = { field: ['#2F7F86', '#2F7F86'] };
// the pieces each flat is drafted in (a top over a lower for its waist lap; sleeves on the crew top)
const CTX = { 'n-tee': ['n-tee', 'n-mini'], 'n-waistcoat': ['n-waistcoat', 'n-mini'], 'n-sleeves': ['n-tee', 'n-sleeves', 'n-mini'],
  'n-elbow': ['n-tee', 'n-elbow', 'n-mini'], 'n-bell': ['n-tee', 'n-bell', 'n-mini'],
  'n-mini': ['n-mini'], 'n-knee': ['n-mini', 'n-knee'], 'n-midi': ['n-mini', 'n-midi'],
  'n-shorts': ['n-shorts'], 'n-bermuda': ['n-shorts', 'n-bermuda'], 'n-trouser': ['n-shorts', 'n-trouser'], 'n-wide': ['n-shorts', 'n-wide'] };
// body change (cm) for each waist-tab button: let out (1), the middle (2), fully in (3)
const TAB_CHANGE = [[1, 4], [2, 0], [3, -4]];

const save = (RAW, name, url) => {
  if (!url || !url.startsWith('data:image/png')) throw new Error(`${name}: the stage did not draw`);
  fs.writeFileSync(path.join(RAW, `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  process.stdout.write(`${name} `);
};

/** Set the body change, wait for the stage, return each piece's fit setting (the waist-tab buttons). */
async function bodyChange(page, cm) {
  return page.evaluate(async (cm) => {
    const { App } = await import('./js/app.js');
    const r = App.page.setPreview({ bodyChangeCm: cm });
    if (r && r.ok === false) throw new Error(r.reason);
    await new Promise((res) => setTimeout(res, 900));
    const rep = (App.page.derived && App.page.derived.fitReport) || [];
    return rep.filter(Boolean).map((x) => ({ kind: x.kind, status: x.status, setting: x.setting || null }));
  }, cm);
}

(async () => {
  const RAW = path.join(OUT, 'raw');
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await chromium.launch();
  const { page, errors } = await openStudio(browser, BASE);
  const caps = await page.evaluate(async () => {
    const C = await import('./js/capsule.js');
    const { lookName } = await import('./js/copy.js');
    const looks = C.CAPSULE_LOOKS.map((l) => ({ id: l.id, name: l.name, wear: l.wear }));
    const ids = new Set(looks.map((l) => l.id));
    const more = C.CHECK_OUTFITS.filter((o) => !ids.has(o.id)).map((o) => ({ id: o.id, name: o.name, wear: o.wear }));
    const grid = [...C.GRID_TOPS.map((_, t) => [t, null]), ...C.GRID_LOWERS.map((_, l) => [null, l]), ...C.GRID_TOPS.flatMap((_, t) => C.GRID_LOWERS.map((__, l) => [t, l]))]
      .map(([t, l]) => ({ t, l, wear: C.gridWear(t, l), name: C.gridName(t, l), tops: t == null ? [] : C.GRID_TOPS[t].pieces }));
    for (const g of grid) g.label = lookName(g.wear).label;
    return { looks, more, grid, pieces: C.CAPSULE_PIECES.map((p) => ({ uid: p.uid, name: p.name, kind: p.kind })), fuller: C.CAPSULE_FULLER };
  });
  const report = { base: BASE, looks: caps.looks, more: caps.more, grid: caps.grid, pieces: caps.pieces, shots: [], swap: null, tabs: [], lacing: [], errors };
  const run = async (s) => { save(RAW, s.name, await shoot(page, s)); report.shots.push(s.name); };

  if (want('flats')) {
    for (const p of caps.pieces) {
      for (const face of ['side1', 'side2']) {
        const wear = CTX[p.uid].map((u) => ({ uid: u, face: u === p.uid ? face : 'side1' }));
        await run({ name: `flat-${p.uid}-${face}`, wear, framing: FULL, w: 600, h: 900, opts: { ...SELF, ...KEY, hideFigure: true, onlyUids: [p.uid] } });
      }
    }
    await run({ name: 'flat-stage', wear: [{ uid: 'n-mini', face: 'side1' }], framing: FULL, w: 600, h: 900, opts: { ...KEY, hideFigure: true, onlyUids: [] } });
  }
  for (const [set, list] of [['looks', caps.looks], ['more', caps.more]]) {
    if (!want(set)) continue;
    for (const o of list) for (const [a, yawDeg] of ANGLES) await run({ name: `${set === 'looks' ? 'look' : 'more'}-${o.id}-${a}`, wear: o.wear, yawDeg, framing: FULL, w: 600, h: 900, opts: SELF });
  }
  if (want('grid')) {
    for (const c of caps.grid) {
      // a top worn alone still drafts over a lower (the waist lap needs one): the mini, hidden
      const wear = c.l == null ? [...c.wear, { uid: 'n-mini', face: 'side1' }] : c.wear;
      await run({ name: `grid-${c.t == null ? 'x' : c.t}-${c.l == null ? 'x' : c.l}`, wear, framing: FULL, w: 400, h: 600, opts: { ...SELF, ...(c.l == null ? { onlyUids: c.tops } : {}) } });
    }
  }
  if (want('apart')) {
    for (const o of caps.looks) for (const [a, yawDeg] of [['front', 0], ['three', 35]]) await run({ name: `apart-${o.id}-${a}`, wear: o.wear, yawDeg, framing: FULL, w: 600, h: 900, opts: { ...SELF, apart: true } });
  }
  if (want('swap')) {
    // the live stage, as a visitor sees it (label, counter and toolbar included): the trousers look,
    // then the shelf's Swap for the wide legs. The stage's moves read performance.now, so its clock is
    // held at each moment and the stage screenshotted (an off-stage renderShot would not hold the new
    // piece back during the old one's exit)
    const look = caps.looks.find((l) => l.id === 'trousers');
    await run({ name: 'swap-0-before', wear: look.wear, yawDeg: 0, framing: FULL, w: 600, h: 900, opts: SELF });
    await page.evaluate(async () => {
      const { App } = await import('./js/app.js');
      App.page.usePreset('trousers');
      App.page.setPreview({ motion: 'still', shot: 'front' });
    });
    await page.waitForTimeout(2500);
    await page.evaluate(() => {
      const btn = document.querySelector('#pieces-shelf [data-swap="n-wide"]');
      if (!btn) throw new Error('no Swap for the wide legs on the shelf');
      const real = performance.now.bind(performance);
      window.__swapClock = { real, held: real() };
      window.__swapClock.t0 = window.__swapClock.held;
      performance.now = () => (window.__swapClock.held == null ? real() : window.__swapClock.held);
      btn.click();
    });
    const frames = [];
    const stage = page.locator('.ws-stage').first();
    for (const at of [100, 300, 500, 700, 900, 1400]) {
      await page.evaluate((at) => { window.__swapClock.held = window.__swapClock.t0 + at; }, at);
      await page.waitForTimeout(350);
      const name = `swap-${frames.length + 1}-live`;
      await stage.screenshot({ path: path.join(RAW, `${name}.png`) });
      process.stdout.write(`${name} `);
      report.shots.push(name);
      frames.push({ at, name });
    }
    report.swap = await page.evaluate(() => {
      performance.now = window.__swapClock.real;
      return { label: document.querySelector('#stage-garment').textContent, counter: document.querySelector('#stage-counter').textContent, msg: document.querySelector('#outfit-msg').textContent };
    });
    report.swap.frames = frames;
    await page.waitForTimeout(1500);
    const after = look.wear.map((w) => (w.uid === 'n-trouser' ? { ...w, uid: 'n-wide' } : w));
    await run({ name: 'swap-9-after', wear: after, yawDeg: 0, framing: FULL, w: 600, h: 900, opts: SELF });
  }
  if (want('tabs')) {
    // the mini alone and the shorts alone (a top's lap reaches over the tab's top)
    for (const [id, wear] of [['mini', [{ uid: 'n-mini', face: 'side2' }]], ['shorts', [{ uid: 'n-shorts', face: 'side2' }]], ['tee-mini', [{ uid: 'n-tee', face: 'side1' }, { uid: 'n-mini', face: 'side2' }]]]) {
      for (const [button, cm] of TAB_CHANGE) {
        const name = `tabs-${id}-b${button}`;
        await run({ name, wear, yawDeg: 40, preview: { bodyChangeCm: cm }, w: 800, h: 800, opts: { ...SELF, closeup: 'waist-left' } });
        const fit = await bodyChange(page, cm);
        report.tabs.push({ name, wear, bodyChangeCm: cm, want: button, fit });
      }
    }
    await bodyChange(page, 0);
  }
  if (want('lacing')) {
    for (const [id, wear] of [['tee', [{ uid: 'n-tee', face: 'side1' }, { uid: 'n-mini', face: 'side1' }]], ['waistcoat', [{ uid: 'n-waistcoat', face: 'side1' }, { uid: 'n-mini', face: 'side2' }]]]) {
      for (const [state, cm] of [['open', 4], ['closed', -4]]) {
        const name = `lacing-${id}-${state}`;
        await run({ name, wear, yawDeg: 60, preview: { bodyChangeCm: cm }, w: 800, h: 800, opts: { ...SELF, lacing: true, closeup: 'side-lacing' } });
        const fit = await bodyChange(page, cm);
        report.lacing.push({ name, wear, bodyChangeCm: cm, fit });
      }
      await run({ name: `lacing-${id}-concealed`, wear, yawDeg: 60, preview: { bodyChangeCm: 0 }, w: 800, h: 800, opts: { ...SELF, closeup: 'side-lacing' } });
    }
  }
  if (want('figure')) {
    await run({ name: 'figure-display', wear: caps.looks[0].wear, framing: FULL, w: 600, h: 900, opts: SELF });
    // last: setMeasurements makes the measurements the visitor's, so later samples would keep them
    await run({ name: 'figure-fuller', wear: caps.looks[0].wear, framing: FULL, w: 600, h: 900, measurements: caps.fuller, opts: SELF });
  }
  console.log();
  let old = {};
  try { old = JSON.parse(fs.readFileSync(path.join(RAW, 'check.json'), 'utf8')); } catch { /* first run */ }
  // a partial run (--only) keeps what the last full run recorded for the other sections
  const merged = { ...old, ...report, shots: [...new Set([...(old.shots || []), ...report.shots])], swap: report.swap || old.swap || null,
    tabs: report.tabs.length ? report.tabs : old.tabs || [], lacing: report.lacing.length ? report.lacing : old.lacing || [] };
  fs.writeFileSync(path.join(RAW, 'check.json'), JSON.stringify(merged, null, 1));
  await browser.close();
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
