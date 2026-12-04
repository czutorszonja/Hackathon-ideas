#!/usr/bin/env node
// Pictures of the designer shops' pieces (UX-PLAN package D task 7, BUILD 3D).
//
//   node scripts/render-pieces.cjs [--only pipacs|kavics] [--pieces id,id]
//
// Each catalogue piece of designers/<id>/catalogue.json is put on the Studio's own standard
// figure through the Studio's own 3D preview (studio/, served from disk by Playwright: no server
// or port is needed), front view, 4:5, on the stage's warm grey field, in the piece's side-1
// face. An extension is shown on a plain matte graphite base of the kind it zips onto (a skirt
// length on a skirt base, sleeves on a bodice), so the piece the card sells is the one in its
// cloth, and the base reads as a garment, not as the figure. Each is
// written as designers/<id>/brand/pieces/<piece-id>-{400,800}.webp (the 400 under 60 KB, the
// quality stepped down until it is) and the lines to paste into js/catalogue.js are printed:
// image and imageAlt per piece. A piece that does not draw keeps the card's swatch fallback.
// Our own 3D only: no photograph is ever loaded. Not part of npm test and not deployed.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const SITES = (arg('--only', '') || 'pipacs,kavics').split(',').filter(Boolean);
const ONLY = (arg('--pieces', '') || '').split(',').filter(Boolean);
const STUDIO = 'http://127.0.0.1:8298/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.obj': 'text/plain', '.glb': 'model/gltf-binary', '.avif': 'image/avif', '.jpg': 'image/jpeg' };
const Q = 0.8;
const BUDGET = { 400: 60 * 1024, 800: 150 * 1024 };

// What each kind is shown with, and the crop (cm on the standard figure, top to bottom). Half
// the width follows from the 4:5 frame.
const SHOW = {
  'skirt-base': { with: null, top: 120, bottom: 36 },
  'skirt-length': { with: 'skirt-base', top: 120, bottom: -4 },
  'shorts-base': { with: null, top: 120, bottom: 44 },
  'trouser-leg': { with: 'shorts-base', top: 120, bottom: -4 },
  bodice: { with: null, top: 162, bottom: 84 },
  sleeve: { with: 'bodice', top: 162, bottom: 58 },
};

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  const root = path.join(ROOT, 'studio');
  await context.route(/^http:\/\/127\.0\.0\.1:8298\//, async (route) => {
    const url = new URL(route.request().url());
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(root, rel.endsWith('/') ? `${rel}index.html` : rel);
    if (!file.startsWith(root)) { await route.fulfill({ status: 404, body: '' }); return; }
    try {
      await route.fulfill({ body: fs.readFileSync(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' });
    } catch { await route.fulfill({ status: 404, body: '' }); }
  });
  // The Studio's partner sites are not needed: the catalogue is handed to the page directly.
  await context.route(/^http:\/\/(\[::1\]|localhost):808[123]\//, (route) => route.abort('connectionrefused'));
  const errors = [];
  const lines = {};
  let failed = 0;
  for (const site of SITES) {
    const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'designers', site, 'catalogue.json'), 'utf8'));
    const out = path.join(ROOT, 'designers', site, 'brand', 'pieces');
    fs.mkdirSync(out, { recursive: true });
    lines[site] = [];
    for (const piece of catalogue.pieces) {
      if (ONLY.length && !ONLY.includes(piece.id)) continue;
      // a fresh page per piece: one WebGL context each, nothing carried over
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(`${piece.id}: ${e}`));
      await page.goto(`${STUDIO}#create`);
      await page.waitForFunction(() => document.querySelector('#outfit-list li'), null, { timeout: 90000 });
      await page.evaluate(async () => {
        const { App } = await import('./js/app.js');
        for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
        if (!App.page.previewController) throw new Error('the 3D stage did not start');
        await App.page.previewController.whenReady();
      });
      const res = await page.evaluate(async ({ site, catalogue, piece, show, Q, budget }) => {
        const { App, faceSpec } = await import('./js/app.js');
        const { shotPose } = await import('./js/lookbook-plan.js');
        const { MODULES } = await import('./js/garments/index.js');
        const P = App.page; const ctl = P.previewController;
        P.setPreview({ motion: 'still', outline: false });
        const got = P.receiveCatalogue(site, catalogue, 'catalogue.json');
        if (got && got.ok === false) return { error: `catalogue refused: ${got.reason}` };
        const mods = [];
        if (show.with) {
          const options = Object.fromEntries(Object.entries(MODULES[show.with].options || {}).map(([k, v]) => [k, v[0]]));
          mods.push({ kind: show.with, options, source: null, faces: null });
        }
        const set = P.try({ modules: mods });
        if (set && set.ok === false) return { error: `companion refused: ${set.reason}` };
        const add = P.addModule({ source: { designer: site, pieceId: piece.id } });
        if (!add.ok) return { error: `piece refused: ${add.reason}` };
        const drafts = P.previewDrafts();
        if (drafts.length !== mods.length + 1) return { error: `drew ${drafts.length} of ${mods.length + 1} pieces` };
        const plain = { side1: faceSpec({ print: 'plain', colour: 'graphite' }, 'side1'), side2: faceSpec({ colour: 'graphite' }, 'side2') };
        for (const d of drafts) if (d.kind !== piece.kind) d.faces = plain;
        const half = (show.top - show.bottom) / 2;
        const shot = { id: 'front', yawDeg: 0, framing: { preset: 'crop', yTopCm: show.top, yBottomCm: show.bottom, halfWidthCm: half * 0.8, centreThDeg: 0, centreRadiusCm: 0 }, light: 'studio', motion: 'still', phase: 0 };
        const png = ctl.renderLookShots(drafts, [shot], { w: 800, h: 1000, type: 'image/png', pose: shotPose(shot), supersample: 2 })[0];
        if (!png) return { error: 'nothing rendered' };
        const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = png; });
        const r = {};
        for (const W of [800, 400]) {
          const c = document.createElement('canvas'); c.width = W; c.height = W * 1.25;
          const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, c.width, c.height);
          let q = Q; let u = c.toDataURL('image/webp', q);
          while (Math.ceil((u.length - u.indexOf(',') - 1) * 3 / 4) > budget[W] && q > 0.4) { q = Math.round((q - 0.05) * 100) / 100; u = c.toDataURL('image/webp', q); }
          r[W] = u; r[`q${W}`] = q;
        }
        return { r };
      }, { site, catalogue, piece, show: SHOW[piece.kind], Q, budget: BUDGET });
      await page.close();
      if (res.error) {
        failed += 1;
        console.error(`${site}/${piece.id}: ${res.error} (the card keeps its swatches)`);
        continue;
      }
      const bytes = {};
      for (const w of [800, 400]) {
        const buf = Buffer.from(res.r[w].split(',')[1], 'base64');
        if (buf.subarray(8, 12).toString() !== 'WEBP') throw new Error(`${piece.id}-${w}: the browser did not write WebP`);
        fs.writeFileSync(path.join(out, `${piece.id}-${w}.webp`), buf);
        bytes[w] = buf.length;
      }
      const shownWith = SHOW[piece.kind].with ? `, zipped onto a plain graphite ${SHOW[piece.kind].with.replace('-', ' ')}` : '';
      const face = piece.faces.side1.name.toLowerCase();
      // the face is named only when the piece's name does not already say it
      const inFace = piece.name.toLowerCase().startsWith(face) ? '' : `, in ${face}`;
      const alt = `${piece.name} on the SZUGAR standard figure, front view${inFace}${shownWith}.`;
      lines[site].push({ id: piece.id, image: `brand/pieces/${piece.id}-400.webp`, imageAlt: alt });
      console.log(`${site}/${piece.id}: 800 ${bytes[800]} B (q ${res.r.q800}), 400 ${bytes[400]} B (q ${res.r.q400})`);
    }
  }
  await browser.close();
  console.log('\nLines for js/catalogue.js (one pair per piece):');
  for (const [site, list] of Object.entries(lines)) {
    console.log(`\n// designers/${site}/js/catalogue.js`);
    for (const l of list) console.log(`${l.id}:\n    image: ${JSON.stringify(l.image)},\n    imageAlt: ${JSON.stringify(l.imageAlt)},`);
  }
  if (errors.length) console.error(`page errors:\n${errors.join('\n')}`);
  if (failed || errors.length) process.exitCode = 1;
})();
