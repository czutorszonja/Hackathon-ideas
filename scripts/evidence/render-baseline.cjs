#!/usr/bin/env node
// The "before" garment renders for the hero comparison (BUILD.md §7 0A). Not part of npm test and
// not deployed. Our own 3D only: no reference photo is ever loaded.
//
//   node scripts/evidence/render-baseline.cjs [--commit 31b6157] [--out docs/archive/hero/baseline]
//                                             [--faces design|grey] [--port 9188] [--keep]
//
// It exports studio/ exactly as it was at --commit (git archive, so the working tree and any later
// merge do not matter), swaps ONLY that tree's CAMERA_PRESETS for the luxe presets recorded in
// scripts/evidence/shots.json (the "maincam" spec: same lens and framing as the luxe stage of
// wave 1, the earlier hero look; history only since the capsule), serves it on a local port, sets the shared figure (175/87/65/93, hipDepth 20) and
// renders the baseline look (shots.json baseline.pieces, main's nearest look to the hero) through
// that tree's own renderLookShots with the four shots of shots.json: front, three-quarter, back and
// hip detail. Each is written as <out>/baseline[-grey]-<key>.jpg, and <out>/baseline.json records
// what was rendered (commit, spec, faces, sizes, bytes, sha256). --faces grey renders every piece
// in the neutral grey pair of shots.json instead of the design's own faces (for a matte-against-
// matte comparison); the committed set uses the design's faces.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const SPEC = JSON.parse(fs.readFileSync(path.join(__dirname, 'shots.json'), 'utf8'));
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const COMMIT = arg('--commit', SPEC.baseline.commit);
const OUT = path.resolve(ROOT, arg('--out', SPEC.baseline.outDir));
const FACES = arg('--faces', 'design');
const PORT = Number(arg('--port', 9188));
const KEEP = process.argv.includes('--keep');
if (!['design', 'grey'].includes(FACES)) throw new Error('--faces must be design or grey');

// 1. the tree: studio/ at COMMIT, with only the camera presets replaced
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'szugar-baseline-'));
const tar = execFileSync('git', ['-C', ROOT, 'archive', '--format=tar', COMMIT, 'studio'], { maxBuffer: 1 << 30 });
execFileSync('tar', ['-x', '-C', work], { input: tar, maxBuffer: 1 << 30 });
const SITE = path.join(work, 'studio');
const p3d = path.join(SITE, 'js', 'preview3d.js');
let src = fs.readFileSync(p3d, 'utf8');
for (const [key, line] of Object.entries(SPEC.camera.presets)) {
  const k = key.includes('-') ? `'${key}'` : key;
  const re = new RegExp(`^  ${k.replace(/[.*+?^${}()|[\]\\']/g, '\\$&')}: Object\\.freeze\\(\\{ fov:[^\\n]*$`, 'm');
  if (!re.test(src)) throw new Error(`camera preset ${key} not found in ${COMMIT}:studio/js/preview3d.js`);
  src = src.replace(re, line);
}
fs.writeFileSync(p3d, src);

// 2. a plain static server for that tree
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.obj': 'text/plain', '.txt': 'text/plain', '.md': 'text/markdown',
};
const server = http.createServer((req, res) => {
  let rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(SITE, path.normalize(rel));
  if (!file.startsWith(SITE) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errs = [];
  try {
    const { width, height, deviceScaleFactor } = SPEC.viewport;
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
    page.on('pageerror', (e) => errs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(`http://127.0.0.1:${PORT}/`);
    await page.waitForFunction(() => document.querySelector('#outfit-list li'), null, { timeout: 180000 });
    await page.evaluate(() => document.querySelector('#preview') && document.querySelector('#preview').scrollIntoView());
    const res = await page.evaluate(async ({ SPEC, FACES }) => {
      const { App } = await import('./js/app.js');
      for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
      const P = App.page; const ctl = P.previewController;
      await ctl.whenReady();
      const m = P.setMeasurements(SPEC.figure);
      if (m && m.ok === false) return { error: 'measurements refused: ' + JSON.stringify(m) };
      P.setPreview({ motion: 'still', outline: false });
      await new Promise((r) => setTimeout(r, 500));
      const drafts = P.lookPreviewDrafts(SPEC.baseline.pieces.map((p) => JSON.parse(JSON.stringify(p))));
      if (drafts.length !== SPEC.baseline.pieces.length) return { error: `drafted ${drafts.length} of ${SPEC.baseline.pieces.length} pieces` };
      if (FACES === 'grey') for (const d of drafts) d.faces = SPEC.baseline.greyFaces;
      const out = [];
      for (const s of SPEC.shots) {
        const [w, h] = s.size;
        out.push([s.key, ctl.renderLookShots(drafts, [s.shot], { w, h, type: SPEC.output.type, quality: SPEC.output.quality, supersample: 1 })[0]]);
      }
      return { out, kinds: drafts.map((d) => d.kind || d.type) };
    }, { SPEC, FACES });
    if (res.error) throw new Error(res.error);
    fs.mkdirSync(OUT, { recursive: true });
    const stem = FACES === 'grey' ? 'baseline-grey' : 'baseline';
    const files = [];
    for (const [key, url] of res.out) {
      if (!url || !url.startsWith('data:image/jpeg')) throw new Error(`shot ${key}: no JPEG returned`);
      const buf = Buffer.from(url.split(',')[1], 'base64');
      const name = `${stem}-${key}.jpg`;
      fs.writeFileSync(path.join(OUT, name), buf);
      const s = SPEC.shots.find((x) => x.key === key);
      files.push({ key, label: s.label, file: name, w: s.size[0], h: s.size[1], bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') });
      console.log(`${name}  ${s.size.join('x')}  ${(buf.length / 1024).toFixed(1)} KB`);
    }
    const recPath = path.join(OUT, 'baseline.json');
    const rec = fs.existsSync(recPath) ? JSON.parse(fs.readFileSync(recPath, 'utf8')) : {};
    rec.about = 'Before renders of main\'s nearest look to the hero, by scripts/evidence/render-baseline.cjs with the shot spec of scripts/evidence/shots.json.';
    rec.commit = execFileSync('git', ['-C', ROOT, 'rev-parse', '--short', COMMIT]).toString().trim();
    rec.spec = SPEC.spec;
    rec.look = SPEC.baseline.look;
    rec.kinds = res.kinds;
    rec.sets = rec.sets || {};
    rec.sets[FACES] = files;
    fs.writeFileSync(recPath, JSON.stringify(rec, null, 2) + '\n');
    if (errs.length) console.log('page errors (first 6):', errs.slice(0, 6));
  } finally {
    await browser.close();
    server.close();
    if (KEEP) console.log('tree kept at', work); else fs.rmSync(work, { recursive: true, force: true });
  }
})().catch((e) => { console.error(e); process.exitCode = 1; server.close(); });
