#!/usr/bin/env node
// Pictures of the designer shops' pieces (BUILD-CAPSULE §4 C3C; first made in BUILD 3D).
//
//   node scripts/render-pieces.cjs [--only pipacs|kavics] [--pieces id,id] [--debug <dir>]
//
// Every Pipacs and Kavics piece is an add-on for the SZUGAR capsule, cut exactly as a capsule
// piece (catalogue.json `capsule` and `cut`). So each is shown the way the Studio draws the capsule:
// the Studio's own stage (studio/, served from disk by Playwright: no server or port is needed),
// loadSample('capsule') with the piece zipped onto the capsule base it fits (sleeves on the crew top,
// legs on the shorts, a length on the mini), made to measure on the medium clay display figure,
// luxe display, Finished material, studio light, the zip tapes visible, 4:5, on the
// stage's warm grey field. The base wears the face that contrasts with the piece (Ink under Pearl
// and Camel, Camel under Ink), so the card's piece is the one that stands out. A partner colourway
// the capsule does not have (Camel sleeves) is drawn by giving the piece the catalogue's face
// colours on the stage (renderShot `faces`); the Pearl or Camel reverse of a Kavics colourway is the
// capsule piece turned to its Camel face.
//
// Each picture is written as designers/<id>/brand/pieces/<piece-id>-{400,800}.webp (the 400 under
// 60 KB, the 800 under 150 KB, the quality stepped down until it is) and the image / imageAlt lines
// for js/catalogue.js are printed. Our own 3D only: no photograph is ever loaded. Not part of
// npm test and not deployed.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const SITES = (arg('--only', '') || 'pipacs,kavics').split(',').filter(Boolean);
const ONLY = (arg('--pieces', '') || '').split(',').filter(Boolean);
const DEBUG = arg('--debug', '');
const STUDIO = 'http://127.0.0.1:8298/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.obj': 'text/plain', '.glb': 'model/gltf-binary', '.avif': 'image/avif', '.jpg': 'image/jpeg' };
const Q = 0.8;
const BUDGET = { 400: 60 * 1024, 800: 150 * 1024 };
// the stage's warm grey field (scripts/capsule-shots.cjs)
const FIELD = ['#CFC9BF', '#B9B2A7'];

// The capsule base each kind zips onto, the piece that completes the outfit (sleeves: the crew
// top over the Ink mini; legs and lengths: under the Pearl crew top), the crop (cm on the display
// figure, top to bottom; half the width follows from the 4:5 frame) and the turn (a little, so a
// pair of legs reads as two legs).
const SHOW = {
  sleeve: { base: 'n-tee', with: { uid: 'n-mini', face: 'side1' }, top: 156, bottom: 76, yaw: 0 },
  'trouser-leg': { base: 'n-shorts', with: { uid: 'n-tee', face: 'side1' }, top: 150, bottom: -6, yaw: 20 },
  'skirt-length': { base: 'n-mini', with: { uid: 'n-tee', face: 'side1' }, top: 150, bottom: -6, yaw: 20 },
};
const NAME = { 'n-tee': 'crew top', 'n-shorts': 'shorts', 'n-mini': 'mini' };

(async () => {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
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
  // The Studio's partner sites are not needed: the pieces are drawn from the capsule.
  await context.route(/^http:\/\/(\[::1\]|localhost):808[123]\//, (route) => route.abort('connectionrefused'));
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource|ERR_CONNECTION_REFUSED/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${STUDIO}#create`);
  await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: 'still', outline: false, display: 'luxe', material: 'finished', light: 'studio' });
  });
  const lines = {};
  let failed = 0;
  for (const site of SITES) {
    const catalogue = JSON.parse(fs.readFileSync(path.join(ROOT, 'designers', site, 'catalogue.json'), 'utf8'));
    const out = path.join(ROOT, 'designers', site, 'brand', 'pieces');
    fs.mkdirSync(out, { recursive: true });
    lines[site] = [];
    for (const piece of catalogue.pieces) {
      if (ONLY.length && !ONLY.includes(piece.id)) continue;
      const show = SHOW[piece.kind];
      if (!show || !piece.capsule) { failed += 1; console.error(`${site}/${piece.id}: not a capsule add-on (the card keeps its swatches)`); continue; }
      const res = await page.evaluate(async ({ piece, show, Q, budget, field }) => {
        const { App } = await import('./js/app.js');
        const C = await import('./js/capsule.js');
        const { shotPose } = await import('./js/lookbook-plan.js');
        const P = App.page; const ctl = P.previewController;
        const cap = C.pieceByUid(piece.capsule);
        if (!cap) return { error: `no capsule piece ${piece.capsule}` };
        if (JSON.stringify(cap.cut) !== JSON.stringify(piece.cut)) return { error: `the cut is not the capsule ${cap.name}'s` };
        const hexOf = (id) => {
          const map = { black: '#16181C', pearl: '#E6E3DE', caramel: '#A47B52', oxblood: '#581213' };
          return map[id];
        };
        const want = piece.faces.side1.colors[0].toUpperCase();
        // the piece's face out: the capsule face of that colour, or side 1 recoloured (a colourway)
        const face = hexOf(cap.faces.side2.colour) === want ? 'side2' : 'side1';
        const recolour = hexOf(cap.faces[face].colour) !== want;
        const base = C.pieceByUid(show.base);
        // the base contrasts: Camel under Ink, Ink under Pearl or Camel
        const baseFace = want === '#16181C' ? (hexOf(base.faces.side1.colour) === '#16181C' ? 'side2' : 'side1') : (hexOf(base.faces.side1.colour) === '#16181C' ? 'side1' : 'side2');
        const wear = [{ uid: show.base, face: baseFace }, { uid: piece.capsule, face }, show.with];
        const r = P.loadSample('capsule', { wear });
        if (!r.ok) return { error: `capsule refused: ${r.reason}` };
        await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 600))));
        if (recolour) {
          // a colourway: the worn piece gets the catalogue's two face colours (its cut and finish stay)
          const { FACE_COLOURS } = await import('./js/config.js');
          const id = (hex) => (FACE_COLOURS.find((c) => c.hex.toUpperCase() === hex.toUpperCase()) || {}).id;
          const i = P.modules.findIndex((m) => m.uid === piece.capsule);
          const f = P.setFaces(i, { side1: { colour: id(piece.faces.side1.colors[0]) }, side2: { colour: id(piece.faces.side2.colors[0]) } });
          if (!f || f.ok === false) return { error: `colourway refused: ${f && f.reason}` };
          await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 600))));
        }
        const half = (show.top - show.bottom) / 2;
        const shot = { yawDeg: show.yaw, framing: { preset: 'crop', yTopCm: show.top, yBottomCm: show.bottom, halfWidthCm: half * 0.8, centreThDeg: 0, centreRadiusCm: 0 }, light: 'studio', motion: 'still', phase: 0 };
        ctl.setPose(shotPose(shot));
        let png;
        try {
          png = ctl.renderShot(shot, { w: 800, h: 1000, type: 'image/png', field, supersample: 2, selfLined: true, noTeeth: true });
        } finally { ctl.setPose(null); }
        if (!png || !png.startsWith('data:image/png')) return { error: 'nothing rendered' };
        const img = await new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = png; });
        const out = { png, base: base.name, baseColour: base.faces[baseFace].colour === 'black' ? 'Ink' : 'Camel' };
        for (const W of [800, 400]) {
          const c = document.createElement('canvas'); c.width = W; c.height = W * 1.25;
          const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          g.drawImage(img, 0, 0, c.width, c.height);
          let q = Q; let u = c.toDataURL('image/webp', q);
          while (Math.ceil((u.length - u.indexOf(',') - 1) * 3 / 4) > budget[W] && q > 0.4) { q = Math.round((q - 0.05) * 100) / 100; u = c.toDataURL('image/webp', q); }
          out[W] = u; out[`q${W}`] = q;
        }
        return out;
      }, { piece, show, Q, budget: BUDGET, field: FIELD });
      if (res.error) {
        failed += 1;
        console.error(`${site}/${piece.id}: ${res.error} (the card keeps its swatches)`);
        continue;
      }
      if (DEBUG) { fs.mkdirSync(DEBUG, { recursive: true }); fs.writeFileSync(path.join(DEBUG, `${piece.id}.png`), Buffer.from(res.png.split(',')[1], 'base64')); }
      const bytes = {};
      for (const w of [800, 400]) {
        const buf = Buffer.from(res[w].split(',')[1], 'base64');
        if (buf.subarray(8, 12).toString() !== 'WEBP') throw new Error(`${piece.id}-${w}: the browser did not write WebP`);
        fs.writeFileSync(path.join(out, `${piece.id}-${w}.webp`), buf);
        bytes[w] = buf.length;
      }
      const baseColour = res.baseColour;
      const baseWords = `${baseColour === 'Ink' ? 'an Ink' : 'a Camel'} ${NAME[show.base]}`.replace(/^an Ink shorts|^a Camel shorts/, (m) => m.replace(/^an? /, ''));
      const withWords = show.with.uid === 'n-tee' ? ', with a Pearl crew top' : ', over an Ink mini';
      const alt = `${piece.name} on the SZUGAR standard figure, zipped onto ${baseWords}${withWords}.`;
      lines[site].push({ id: piece.id, image: `brand/pieces/${piece.id}-400.webp`, imageAlt: alt });
      console.log(`${site}/${piece.id}: 800 ${bytes[800]} B (q ${res.q800}), 400 ${bytes[400]} B (q ${res.q400}) on ${baseWords}`);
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
})().catch((e) => { console.error(e); process.exit(1); });
