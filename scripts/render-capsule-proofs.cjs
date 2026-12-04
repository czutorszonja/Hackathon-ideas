#!/usr/bin/env node
// Proof renders of SZUGAR Nine, the everyday capsule (scratch/hero/capsule/CAPSULE.md §6), for the
// founder's approval. Not part of npm test, not deployed. Our own 3D only: no reference photo.
//
//   node scripts/render-capsule-proofs.cjs --url http://127.0.0.1:9196/ --out <dir> [--only outfits,details,grid,pieces,figure]
//
// Everything is shot on the Studio stage (studio light, luxe display, Finished material, made to
// measure, deviceScaleFactor 2, supersample 2) through scripts/capsule-shots.cjs, to <out>/raw/*.png:
//   outfits  each capsule.js PROOF_OUTFITS entry front, three-quarter and back
//   details  close crops: P2 back slit and skirt seam, P5 back waist lap, P3 centre-front zip, P1 shoulder
//   grid     the 27 garments of the P6 grid (3 tops alone, 6 lowers alone, 18 one-colour garments)
//   pieces   each of the nine pieces alone (drafted in context, the rest hidden), both faces, with its
//            zip join drawn as a cord, plus the empty stage the composer cuts them out against
//   figure   the build check (display figure vs a fuller medium build) and the tone check (clay vs stone)
// Every outfit shot is selfLined (the inside drawn in the face that is out: the reverse shows only
// when a piece is turned). scripts/capsule-contact-sheet.py composes the JPEGs.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { openStudio, shoot } = require('./capsule-shots.cjs');

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:9196/');
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'scratch', 'capsule-proofs')));
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const want = (k) => !ONLY.length || ONLY.includes(k);

// full figure, cropped by the composer just above the ankle-to-foot join (the pumps are not shown)
const FULL = { preset: 'full', yTopCm: 186, yBottomCm: -4, halfWidthCm: 40 };
const crop = (target, half) => ({ preset: 'crop', target, halfHeightCm: half });
const SELF = { selfLined: true };

(async () => {
  const RAW = path.join(OUT, 'raw');
  fs.mkdirSync(RAW, { recursive: true });
  const browser = await chromium.launch();
  const { page, errors } = await openStudio(browser, BASE);
  const caps = await page.evaluate(async () => {
    const C = await import('./js/capsule.js');
    return {
      outfits: C.PROOF_OUTFITS.map((o) => o.id),
      pieces: C.NINE_PIECES.map((p) => p.uid),
      tops: C.GRID_TOPS.length, lowers: C.GRID_LOWERS.length,
      grid: [...C.GRID_TOPS.map((_, t) => [t, null]), ...C.GRID_LOWERS.map((_, l) => [null, l]), ...C.GRID_TOPS.flatMap((_, t) => C.GRID_LOWERS.map((__, l) => [t, l]))]
        .map(([t, l]) => ({ t, l, wear: C.gridWear(t, l), name: C.gridName(t, l), tops: t == null ? [] : C.GRID_TOPS[t].pieces })),
      fuller: C.CAPSULE_FULLER,
    };
  });
  const shots = [];
  if (want('outfits')) {
    for (const id of caps.outfits) {
      shots.push({ name: `${id}-front`, outfit: id, framing: FULL, opts: SELF });
      shots.push({ name: `${id}-three`, outfit: id, yawDeg: 35, framing: FULL, opts: SELF });
      shots.push({ name: `${id}-back`, outfit: id, yawDeg: 180, framing: FULL, opts: SELF });
    }
  }
  if (want('details')) {
    shots.push({ name: 'detail-p2-back-slit', outfit: 'p2-long-sleeve-midi-dress', yawDeg: 180, framing: crop([0, 58, 0], 24), w: 800, h: 900, opts: { ...SELF, noTeeth: true } });
    shots.push({ name: 'detail-p5-back-lap', outfit: 'p5-sleeveless-jumpsuit', yawDeg: 180, framing: crop([0, 106, 0], 14), w: 800, h: 900, opts: { ...SELF, noTeeth: true } });
    shots.push({ name: 'detail-p3-front-zip', outfit: 'p3-waistcoat-pencil-dress', framing: crop([0, 120, 0], 16), w: 800, h: 900, opts: { ...SELF, noTeeth: true } });
    shots.push({ name: 'detail-p1-shoulder', outfit: 'p1-tee-mini', yawDeg: 20, framing: crop([0, 132, 0], 16), w: 800, h: 900, opts: SELF });
  }
  if (want('grid')) {
    for (const c of caps.grid) {
      const name = `grid-${c.t == null ? 'x' : c.t}-${c.l == null ? 'x' : c.l}`;
      // a top worn alone still drafts over a lower (the waist lap needs one): the mini, hidden
      const wear = c.l == null ? [...c.wear, { uid: 'n-mini', face: 'side1' }] : c.wear;
      shots.push({ name, wear, framing: FULL, w: 480, h: 720, opts: { ...SELF, ...(c.l == null ? { onlyUids: c.tops } : {}) } });
    }
  }
  if (want('pieces')) {
    const CTX = { 'n-tee': ['n-tee', 'n-mini'], 'n-waistcoat': ['n-waistcoat', 'n-mini'], 'n-sleeves': ['n-tee', 'n-sleeves', 'n-mini'],
      'n-mini': ['n-mini'], 'n-knee': ['n-mini', 'n-knee'], 'n-midi': ['n-mini', 'n-midi'],
      'n-shorts': ['n-shorts'], 'n-bermuda': ['n-shorts', 'n-bermuda'], 'n-trouser': ['n-shorts', 'n-trouser'] };
    // the waistcoat zips onto nothing (no sleeve zip, by design; it laps the waistband): no cord drawn
    const NO_ZIP = new Set(['n-waistcoat']);
    // a teal backdrop far from every face colour, so the composer can cut a Pearl piece out cleanly
    const KEY = { field: ['#2F7F86', '#2F7F86'] };
    const DARK = { side1: new Set(['n-mini', 'n-knee', 'n-midi', 'n-shorts', 'n-bermuda', 'n-trouser']), side2: new Set(['n-tee', 'n-sleeves', 'n-waistcoat']) };
    for (const uid of caps.pieces) {
      for (const face of ['side1', 'side2']) {
        const wear = CTX[uid].map((u) => ({ uid: u, face: u === uid ? face : 'side1' }));
        // side 2 is shown from the back: the piece turned, so its back (slits, zips) shows too
        shots.push({ name: `piece-${uid}-${face}`, wear, yawDeg: face === 'side2' ? 180 : 0, framing: FULL, w: 600, h: 900,
          opts: { ...SELF, ...KEY, hideFigure: true, onlyUids: [uid], ...(NO_ZIP.has(uid) ? {} : { joinsOf: uid }), joinColor: DARK[face].has(uid) ? '#E9E2D4' : '#2A2622' } });
      }
    }
    for (const yawDeg of [0, 180]) shots.push({ name: `piece-stage-${yawDeg}`, wear: [{ uid: 'n-mini', face: 'side1' }], yawDeg, framing: FULL, w: 600, h: 900, opts: { ...KEY, hideFigure: true, onlyUids: [] } });
  }
  if (want('figure')) {
    shots.push({ name: 'tone-clay', outfit: 'p3-waistcoat-pencil-dress', framing: FULL, w: 600, h: 900, opts: SELF });
    shots.push({ name: 'tone-stone', outfit: 'p3-waistcoat-pencil-dress', framing: FULL, w: 600, h: 900, opts: { ...SELF, mannequinTone: '#76706A' } });
    shots.push({ name: 'build-display', outfit: 'p1-tee-mini', framing: FULL, w: 600, h: 900, opts: SELF });
    // last: setMeasurements makes the measurements the visitor's, so later samples would keep them
    shots.push({ name: 'build-fuller', outfit: 'p1-tee-mini', framing: FULL, w: 600, h: 900, measurements: caps.fuller, opts: SELF });
  }
  for (const s of shots) {
    const url = await shoot(page, s);
    if (!url || !url.startsWith('data:image/png')) throw new Error(`${s.name}: the stage did not draw`);
    fs.writeFileSync(path.join(RAW, `${s.name}.png`), Buffer.from(url.split(',')[1], 'base64'));
    process.stdout.write(`${s.name} `);
  }
  console.log();
  fs.writeFileSync(path.join(RAW, 'grid.json'), JSON.stringify(caps.grid, null, 1));
  fs.writeFileSync(path.join(RAW, 'report.json'), JSON.stringify({ shots: shots.map((s) => s.name), errors }, null, 1));
  await browser.close();
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
