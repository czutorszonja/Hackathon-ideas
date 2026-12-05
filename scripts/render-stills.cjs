#!/usr/bin/env node
// Stills of the six collection looks (BUILD-CAPSULE §1.7, §4 C3A) for the collection pages and Home.
// Run locally with the studio served (scratch/servers/start.sh, or a worktree on a spare port); not
// part of npm test and not deployed. Our own 3D only: no reference photo is ever loaded.
//
//   node scripts/render-stills.cjs [--only tee-mini,jumpsuit] [--url http://127.0.0.1:8080/]
//
// For every look in config.js PRESETS (not legacy: the capsule's six, capsule.js CAPSULE_LOOKS) it puts
// the look on the figure the way a visitor does (page.usePreset -> loadSample('capsule', {wear}): the
// capsule draw path, made to measure on the sample figure), and shoots the stage with renderShot at
// 800 x 1200 (supersample 2, studio light, Finished, the clay figure, self-lined) for the shots of
// lookbook-plan.js planShots that are stills: front, back, side (three-quarter) and detail (Pieces
// apart: every piece unzipped and lifted clear, the zips lit). Each is written at 800 and 400 px as WebP
// (Pillow) to studio/media/looks/<id>/<shot>-<w>.webp, with studio/media/looks/stills.json
// ({id, shot, w, h, bytes, q, alt, label, caption}). A still over its byte budget is encoded again at a
// lower quality (recorded as q), never left over budget. Filenames are frozen for C5A.
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'studio', 'media', 'looks');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:8080/');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const FIELD = ['#CFC9BF', '#B9B2A7']; // lookbook-plan.js CAPSULE_FIELD (base.css --stage, --stage-2)
const KB = 1024;
// byte budgets (BUILD-CAPSULE §2): the opening look's front (the collection's first picture) and the rest
const BUDGET = { opening: { 800: 110 * KB, 400: 30 * KB }, other: { 800: 80 * KB, 400: 26 * KB } };
const Q = 84;
const SHOTS = ['front', 'back', 'side', 'detail'];
// full length with a little headroom (heights scaled to the 175 cm figure), method A's framing
const FULL = { preset: 'full', yTopCm: 186, yBottomCm: -8, halfWidthCm: 42 };

const ENCODE = String.raw`
import io, json, sys
from PIL import Image
job = json.loads(sys.argv[1])
out = []
for it in job['items']:
    src = Image.open(it['png']).convert('RGB')
    for wd in (800, 400):
        h = round(src.height * wd / src.width)
        im = src if wd == src.width else src.resize((wd, h), Image.LANCZOS)
        lim = it['budget'][str(wd)]; q = job['q']
        while True:
            buf = io.BytesIO(); im.save(buf, 'WEBP', quality=q, method=6)
            if buf.tell() <= lim or q <= 40: break
            q -= 6
        open('%s/%s-%d.webp' % (it['dir'], it['shot'], wd), 'wb').write(buf.getvalue())
        out.append({'id': it['id'], 'shot': it['shot'], 'w': wd, 'h': h, 'bytes': buf.tell(), 'q': q, 'over': buf.tell() > lim})
print(json.dumps(out))
`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}?sample=capsule#create`);
  const looks = await page.evaluate(async () => {
    for (let i = 0; i < 600 && !(window.SZUGAR_VIEWS); i++) await new Promise((r) => setTimeout(r, 50));
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: 'still', outline: false, display: 'luxe', material: 'finished', light: 'studio', bodyChangeCm: 0 });
    const { PRESETS } = await import('./js/config.js');
    const { CAPSULE_LOOKS, pieceByUid } = await import('./js/capsule.js');
    const { planShots } = await import('./js/lookbook-plan.js');
    const words = { pearl: 'Pearl', black: 'Ink', caramel: 'Camel', oxblood: 'Oxblood' };
    return PRESETS.filter((p) => !p.legacy).map((p) => {
      const look = CAPSULE_LOOKS.find((l) => l.id === p.id);
      const pieces = look.wear.map((w) => { const c = pieceByUid(w.uid); return `${c.name.toLowerCase()} in ${words[c.faces[w.face].colour]}`; });
      return { id: p.id, name: look.name, pieces, shots: planShots(p).filter((s) => ['front', 'back', 'side', 'detail'].includes(s.id)).map((s) => ({ id: s.id, label: s.label, caption: s.caption, yawDeg: s.yawDeg, apart: !!s.apart })) };
    });
  });
  const todo = ONLY.length ? looks.filter((l) => ONLY.includes(l.id)) : looks;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'look-stills-'));
  const items = []; const meta = {};
  for (const look of todo) {
    await page.evaluate(async (id) => {
      const { App } = await import('./js/app.js');
      const r = App.page.usePreset(id);
      if (!r.ok) throw new Error(`${id}: ${r.reason}`);
    }, look.id);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 700)))));
    const dir = path.join(OUT, look.id);
    fs.mkdirSync(dir, { recursive: true });
    for (const s of look.shots) {
      const url = await page.evaluate(async ({ s, field, full }) => {
        const { App } = await import('./js/app.js');
        const shot = { yawDeg: s.yawDeg, framing: full, light: 'studio', motion: 'still', phase: 0 };
        return App.page.previewController.renderShot(shot, { w: 800, h: 1200, type: 'image/png', field, supersample: 2, selfLined: true, ...(s.apart ? { apart: true } : {}) });
      }, { s, field: FIELD, full: FULL });
      if (!url || !url.startsWith('data:image/png')) throw new Error(`${look.id}/${s.id}: the stage did not draw`);
      const png = path.join(tmp, `${look.id}-${s.id}.png`);
      fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
      const key = look.id === looks[0].id && s.id === 'front' ? 'opening' : 'other';
      items.push({ id: look.id, shot: s.id, png, dir, budget: BUDGET[key] });
      const where = { front: 'from the front, full length', back: 'from behind, full length', side: 'three-quarter from the front, full length' }[s.id];
      const alt = s.id === 'detail' ? `${look.name}, pieces apart: the ${look.pieces.join(', ')}, each unzipped and lifted clear of the next.`
        : `${look.name} ${where}: the ${look.pieces.join(', ')}.`;
      meta[`${look.id}/${s.id}`] = { alt, label: s.label, caption: s.caption };
      process.stdout.write(`${look.id}/${s.id} `);
    }
  }
  await browser.close();
  const py = spawnSync('python3', ['-I', '-c', ENCODE, JSON.stringify({ items, q: Q })], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (py.status !== 0) throw new Error(`encoding failed\n${py.stderr}`);
  const rows = JSON.parse(py.stdout);
  fs.rmSync(tmp, { recursive: true, force: true });
  const stills = rows.map((r) => {
    if (r.over) errors.push(`${r.id}/${r.shot}-${r.w}: ${r.bytes} B is over its budget`);
    return { id: r.id, shot: r.shot, w: r.w, h: r.h, bytes: r.bytes, q: r.q, ...meta[`${r.id}/${r.shot}`] };
  });
  const prev = fs.existsSync(path.join(OUT, 'stills.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'stills.json'), 'utf8')) : { stills: [] };
  const ids = looks.map((l) => l.id);
  const done = new Set(stills.map((s) => `${s.id}/${s.shot}/${s.w}`));
  // keep the entries of looks not rendered this time (--only), never those of looks no longer in PRESETS
  const all = [...stills, ...(prev.stills || []).filter((s) => ids.includes(s.id) && !done.has(`${s.id}/${s.shot}/${s.w}`))];
  all.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id) || SHOTS.indexOf(a.shot) - SHOTS.indexOf(b.shot) || b.w - a.w);
  const total = all.reduce((t, x) => t + x.bytes, 0);
  const doc = { note: "Written by scripts/render-stills.cjs from the Studio's own 3D stage (the capsule looks). Do not edit by hand.", quality: Q, field: FIELD, totalBytes: total, stills: all };
  fs.writeFileSync(path.join(OUT, 'stills.json'), `${JSON.stringify(doc, null, 1)}\n`);
  console.log(`\nstills: ${all.length}, total ${total} B`);
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
