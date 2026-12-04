#!/usr/bin/env node
// Proof renders of SZUGAR Nine, the everyday capsule (scratch/hero/capsule/CAPSULE.md §6), for the
// founder's approval. Not part of npm test, not deployed. Our own 3D only: no reference photo.
//
//   node scripts/render-capsule-proofs.cjs --url http://127.0.0.1:9196/ --out <dir> [--only p1-tee-mini]
//
// For each capsule.js PROOF_OUTFITS entry it opens the Studio, puts the outfit on the sample figure
// (page.loadSample('capsule', {outfit}): made to measure, luxe display, Finished material) and shoots
// the stage front on (deviceScaleFactor 2, supersample 2) to <out>/raw/<id>.png. It also shoots each
// of the nine pieces without the figure to <out>/raw/piece-<uid>.png, and a tone/build check.
// scripts/capsule-contact-sheet.py composes the JPEG singles, the pieces strip and the contact sheet.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:9196/');
const OUT = path.resolve(arg('--out', path.join(__dirname, '..', 'scratch', 'capsule-proofs')));
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const W = 800; const H = 1200;
const FIELD = ['#CFC9BF', '#B9B2A7']; // the stage field (preview3d STAGE_FIELD)
const FRONT = { yawDeg: 0, framing: { preset: 'full', yTopCm: 186, yBottomCm: -6, halfWidthCm: 44 }, light: 'studio', motion: 'still', phase: 0 };

(async () => {
  fs.mkdirSync(path.join(OUT, 'raw'), { recursive: true });
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}#create`);
  await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: 'still', outline: false, display: 'luxe', material: 'finished', light: 'studio' });
  });
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 500)))));
  const save = (name, url) => {
    if (!url || !url.startsWith('data:image/png')) throw new Error(`${name}: the stage did not draw`);
    fs.writeFileSync(path.join(OUT, 'raw', `${name}.png`), Buffer.from(url.split(',')[1], 'base64'));
  };
  const outfits = await page.evaluate(async () => (await import('./js/capsule.js')).PROOF_OUTFITS.map((o) => o.id));
  const report = [];
  const shootOutfit = async (id, extra = {}) => {
    const info = await page.evaluate(async ({ id }) => {
      const { App } = await import('./js/app.js');
      const P = App.page;
      const r = P.loadSample('capsule', { outfit: id });
      if (!r.ok) throw new Error(`${id}: ${r.reason}`);
      const fit = P.derived && P.derived.fitReport ? P.derived.fitReport : null;
      return { worn: P.modules.map((m) => `${m.uid}:${m.faceOut}`), fit: JSON.stringify(fit).slice(0, 600), warnings: (P.lastWarnings || []).slice(0, 5) };
    }, { id });
    await settle();
    const url = await page.evaluate(async ({ shot, w, h, field, extra }) => {
      const { App } = await import('./js/app.js');
      const { shotPose } = await import('./js/lookbook-plan.js');
      const ctl = App.page.previewController;
      ctl.setPose(shotPose(shot));
      try { return ctl.renderShot(shot, { w, h, type: 'image/png', field, supersample: 2, ...extra }); } finally { ctl.setPose(null); }
    }, { shot: FRONT, w: W, h: H, field: FIELD, extra });
    return { info, url };
  };

  for (const id of outfits) {
    if (ONLY.length && !ONLY.includes(id)) continue;
    const { info, url } = await shootOutfit(id);
    save(id, url);
    report.push({ id, ...info });
    console.log(id, info.worn.join(' '));
  }

  if (!ONLY.length || ONLY.includes('tone')) {
    // tone check: the opening look and the camel look on the chosen clay and on the stone of CAPSULE §1.1
    for (const [tone, hex] of [['clay', null], ['stone', '#76706A']]) {
      for (const id of ['p1-tee-mini', 'p3-waistcoat-pencil-dress']) {
        const { url } = await shootOutfit(id, hex ? { mannequinTone: hex } : {});
        save(`tone-${tone}-${id}`, url);
      }
    }
  }

  if (!ONLY.length || ONLY.includes('pieces')) {
    // each piece alone, without the form: drafted in context (its base worn under it), shot alone
    const pieces = await page.evaluate(async () => (await import('./js/capsule.js')).NINE_PIECES.map((p) => p.uid));
    for (const uid of pieces) {
      const url = await page.evaluate(async ({ uid, shot, w, h, field }) => {
        const { App } = await import('./js/app.js');
        const { NINE_PIECES } = await import('./js/capsule.js');
        const { shotPose } = await import('./js/lookbook-plan.js');
        const P = App.page; const ctl = P.previewController;
        const p = NINE_PIECES.find((x) => x.uid === uid);
        const ctx = { 'n-sleeves': ['n-tee', 'n-sleeves', 'n-mini'], 'n-knee': ['n-tee', 'n-mini', 'n-knee'], 'n-midi': ['n-tee', 'n-mini', 'n-midi'],
          'n-bermuda': ['n-tee', 'n-shorts', 'n-bermuda'], 'n-trouser': ['n-tee', 'n-shorts', 'n-trouser'], 'n-tee': ['n-tee', 'n-mini'], 'n-waistcoat': ['n-waistcoat', 'n-mini'] }[uid] || ['n-tee', uid];
        const list = ctx.map((u) => NINE_PIECES.find((x) => x.uid === u)).map((x) => ({ kind: x.kind, cut: x.cut, faces: x.faces, drape: x.drape, reversible: true }));
        const drafts = P.lookPreviewDrafts(list);
        const want = ctx.indexOf(uid);
        const mine = drafts.filter((d) => d.index === want);
        if (!mine.length) throw new Error(`${uid}: did not draft`);
        void p;
        return ctl.renderLookShots(mine, [shot], { w, h, type: 'image/png', field, supersample: 2, hideFigure: true, pose: shotPose(shot) })[0];
      }, { uid, shot: FRONT, w: W, h: H, field: FIELD });
      save(`piece-${uid}`, url);
    }
    // the empty stage in the same shot (no form, no cloth): the composer cuts each piece out against it
    const bg = await page.evaluate(async ({ shot, w, h, field }) => {
      const { App } = await import('./js/app.js');
      const { NINE_PIECES } = await import('./js/capsule.js');
      const { shotPose } = await import('./js/lookbook-plan.js');
      const P = App.page; const ctl = P.previewController;
      const x = NINE_PIECES.find((q) => q.uid === 'n-mini');
      const drafts = P.lookPreviewDrafts([{ kind: x.kind, cut: x.cut, faces: x.faces, drape: x.drape }]);
      return ctl.renderLookShots(drafts, [shot], { w, h, type: 'image/png', field, supersample: 2, hideFigure: true, bare: true, pose: shotPose(shot) })[0];
    }, { shot: FRONT, w: W, h: H, field: FIELD });
    save('piece-stage', bg);
  }

  fs.writeFileSync(path.join(OUT, 'raw', 'report.json'), JSON.stringify({ report, errors }, null, 1));
  await browser.close();
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
