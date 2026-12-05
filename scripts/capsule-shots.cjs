#!/usr/bin/env node
// Ad-hoc capsule shots for the proof stage (scratch/hero/capsule/CAPSULE.md §6): any outfit or
// wear list, any camera, any figure. Not part of npm test, not deployed.
//
//   node scripts/capsule-shots.cjs --url http://127.0.0.1:9196/ --spec shots.json --out <dir>
//
// shots.json: [{ name, outfit? | wear?: [{uid, face}], yawDeg?, framing?, w?, h?,
//   measurements?: {bust, waist, hip, upperArm, ...}, preview?: {bodyChangeCm},
//   opts?: {mannequinTone, hideFigure, apart, lacing, closeup, ...} }]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:9196/');
const FIELD = ['#CFC9BF', '#B9B2A7'];
const FULL = { preset: 'full', yTopCm: 188, yBottomCm: -12, halfWidthCm: 44 };

async function openStudio(browser, base = BASE) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${base}#create`);
  await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: 'still', outline: false, display: 'luxe', material: 'finished', light: 'studio' });
  });
  return { page, errors };
}

/** Put a capsule outfit on the figure and shoot it; returns a PNG data url. */
async function shoot(page, s) {
  await page.evaluate(async (s) => {
    const { App } = await import('./js/app.js');
    const P = App.page;
    // the body change first, so the outfit is dressed (its waist tabs set) for the changed body
    if (s.preview) P.setPreview(s.preview);
    const r = P.loadSample('capsule', s.outfit ? { outfit: s.outfit } : { wear: s.wear });
    if (!r.ok) throw new Error(`${s.name}: ${r.reason}`);
    if (s.preview) {
      // e.g. { bodyChangeCm }: the waist tabs and the side lacing follow the body change
      const v = P.setPreview(s.preview);
      if (v && v.ok === false) throw new Error(`${s.name}: ${v.reason}`);
    }
    if (s.measurements) {
      const m = P.setMeasurements(s.measurements);
      if (m && m.ok === false) throw new Error(`${s.name}: ${m.reason}`);
    }
  }, s);
  await page.evaluate((ms) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))), s.preview ? 1200 : 500);
  return page.evaluate(async ({ s, field, full }) => {
    const { App } = await import('./js/app.js');
    const { shotPose } = await import('./js/lookbook-plan.js');
    const ctl = App.page.previewController;
    const shot = { yawDeg: s.yawDeg || 0, framing: s.framing || full, light: 'studio', motion: 'still', phase: 0 };
    ctl.setPose(shotPose(shot));
    try { return ctl.renderShot(shot, { w: s.w || 800, h: s.h || 1200, type: 'image/png', field, supersample: 2, ...(s.opts || {}) }); } finally { ctl.setPose(null); }
  }, { s, field: FIELD, full: FULL });
}

module.exports = { openStudio, shoot, FIELD, FULL };

if (require.main === module) {
  const OUT = path.resolve(arg('--out', 'capsule-shots'));
  const SPEC = JSON.parse(fs.readFileSync(arg('--spec'), 'utf8'));
  (async () => {
    fs.mkdirSync(OUT, { recursive: true });
    const browser = await chromium.launch();
    const { page, errors } = await openStudio(browser);
    for (const s of SPEC) {
      const url = await shoot(page, s);
      if (!url || !url.startsWith('data:image/png')) throw new Error(`${s.name}: the stage did not draw`);
      fs.writeFileSync(path.join(OUT, `${s.name}.png`), Buffer.from(url.split(',')[1], 'base64'));
      console.log(s.name);
    }
    await browser.close();
    if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
  })().catch((e) => { console.error(e); process.exit(1); });
}
