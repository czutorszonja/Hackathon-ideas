#!/usr/bin/env node
// Method A renders (capsule/hang): the three test outfits on the Studio stage, front /
// three-quarter / side / back, same figure, camera and stage colour as the capsule proofs.
// Not part of npm test, not deployed. Our own 3D only: no reference photo.
//
//   node scripts/render-method-a.cjs --url http://127.0.0.1:9193/ --out <dir> [--only o1,o2] [--angles front,side]
//
// Writes <out>/<outfit>-<angle>.png (deviceScaleFactor 2, supersample 2).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { openStudio, shoot } = require('./capsule-shots.cjs');

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:9193/');
const OUT = path.resolve(arg('--out', 'method-a'));
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const ANG = (arg('--angles', '') || '').split(',').filter(Boolean);
const FULL = { preset: 'full', yTopCm: 188, yBottomCm: -12, halfWidthCm: 40 };

const OUTFITS = [
  { id: 'o1', name: 'Flight', wear: [['n-tee', 'side1'], ['n-sleeves', 'side1'], ['n-shorts', 'side1'], ['n-trouser', 'side1']] },
  { id: 'o2', name: 'Dinner', wear: [['n-waistcoat', 'side1'], ['n-mini', 'side2'], ['n-knee', 'side2']] },
  { id: 'o3a', name: 'Elbow sleeves', wear: [['n-tee', 'side1'], ['n-elbow', 'side1'], ['n-mini', 'side1']] },
  { id: 'o3b', name: 'Bell sleeves', wear: [['n-tee', 'side1'], ['n-bell', 'side1'], ['n-mini', 'side1']] },
  { id: 'o4', name: 'Long-sleeve midi dress', wear: [['n-tee', 'side2'], ['n-sleeves', 'side2'], ['n-mini', 'side1'], ['n-midi', 'side1']] },
  { id: 'o5', name: 'Sleeveless wide-leg jumpsuit', wear: [['n-waistcoat', 'side1'], ['n-shorts', 'side2'], ['n-wide', 'side2']] },
  { id: 'o6', name: 'Long-sleeve top + wide-leg trousers', wear: [['n-tee', 'side1'], ['n-sleeves', 'side1'], ['n-shorts', 'side1'], ['n-wide', 'side1']] },
  { id: 'o7', name: 'Tee + mini', wear: [['n-tee', 'side1'], ['n-mini', 'side1']] },
];
const ANGLES = [['front', 0], ['three', 35], ['side', 90], ['back', 180]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const { page, errors } = await openStudio(browser, BASE);
  for (const o of OUTFITS) {
    if (ONLY.length && !ONLY.includes(o.id)) continue;
    for (const [a, yawDeg] of ANGLES) {
      if (ANG.length && !ANG.includes(a)) continue;
      const s = { name: `${o.id}-${a}`, wear: o.wear.map(([uid, face]) => ({ uid, face })), yawDeg, framing: FULL, w: 600, h: 900, opts: { selfLined: true } };
      const url = await shoot(page, s);
      if (!url || !url.startsWith('data:image/png')) throw new Error(`${s.name}: the stage did not draw`);
      fs.writeFileSync(path.join(OUT, `${s.name}.png`), Buffer.from(url.split(',')[1], 'base64'));
      process.stdout.write(`${s.name} `);
    }
  }
  console.log();
  await browser.close();
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
