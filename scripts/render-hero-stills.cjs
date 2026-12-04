#!/usr/bin/env node
// Stills of the hero look, Lode, for the Studio's home and How it works (BUILD §7 3C, §1 #11 and #20).
// Run locally with the studio served (default http://127.0.0.1:8080/, scratch/servers/start.sh); not
// part of npm test and not deployed. Our own 3D only: no reference photo is ever loaded.
//
//   node scripts/render-hero-stills.cjs [--url http://127.0.0.1:8080/] [--only wrap-front,mini]
//
// It opens the Studio, puts the prepared example on the sample figure (page.loadSample("hero"): the
// Lode bodice and mini base), then zips on the Lode wrap and reverses it through page.assemble, the
// same path a visitor's buttons take, and shoots the stage itself after each step:
//
//   lode-wrap-front   the home's hero: the whole look with the wrap, from the front, crown to shoes
//   lode-mini         How it works 1: the mini (bodice and base)
//   lode-wrap         How it works 2: the wrap zipped on along the curved seam
//   lode-reversed     How it works 3: the same wrap turned to its graphite face
//
// The three How it works frames share one camera, so only the outfit changes between them. Each
// still is drawn at 1200 x 1500 (4:5, supersampled) on the stage's warm grey field (base.css
// --stage, --stage-2), then written at 1200, 780 and 400 px wide as AVIF and WebP by Pillow
// (python3), to studio/media/hero/stills/lode-<name>-<w>.<avif|webp>, with stills.json beside them
// ({name, w, h, format, bytes, q, alt}). A file over its byte budget is encoded again at a lower
// quality (recorded as q), never left over budget.
//
// Until the prepared drape lands (4A) the wrap is the procedural one ("Simplified preview"); the
// manifest says which renderer drew it, and 6A renders these files again at the same paths.
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'studio', 'media', 'hero', 'stills');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:8080/');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const W = 1200; const H = 1500;
const WIDTHS = [1200, 780, 400];
const FIELD = ['#CFC9BF', '#B9B2A7']; // base.css --stage, --stage-2
const KB = 1024;
// Byte budgets (BUILD §1 #20): the hero at 780 px (the phone file) at most 120 KB, a How it works
// frame at 400 px (the size the home shows) at most 30 KB.
const BUDGET = {
  hero: { 1200: 220 * KB, 780: 120 * KB, 400: 45 * KB },
  frame: { 1200: 120 * KB, 780: 60 * KB, 400: 30 * KB },
};
const Q = { webp: 80, avif: 62 };

// The hero, front on: crown to shoes with about 4% headroom (yTopCm/yBottomCm are scaled to the
// figure's height, 175 cm here). The frames: one camera a little towards the wearer's left, so the
// gathered hip and the clasp turn into the light.
const SHOTS = {
  hero: { yawDeg: 0, framing: { preset: 'full', yTopCm: 183, yBottomCm: -9, halfWidthCm: 46 }, light: 'studio', motion: 'still', phase: 0 },
  frame: { yawDeg: 18, framing: { preset: 'full', yTopCm: 183, yBottomCm: -9, halfWidthCm: 46 }, light: 'studio', motion: 'still', phase: 0 },
};
const STILLS = [
  { name: 'wrap-front', step: 'wrap', shot: 'hero', alt: "Lode, full length from the front: a silver one-shoulder mini, covered on the wearer's right shoulder, with a silver wrap zipped on along its curved seam and gathered to the wearer's left hip under a branching clasp." },
  { name: 'mini', step: 'mini', shot: 'frame', alt: "Lode as a mini: the silver one-shoulder bodice over a short silver skirt whose curved seam runs down to the clasp at the wearer's left hip." },
  { name: 'wrap', step: 'wrap', shot: 'frame', alt: "Lode with the wrap zipped on along the curved seam: the silver wrap falls longer and gathers to the clasp at the wearer's left hip." },
  { name: 'reversed', step: 'reversed', shot: 'frame', alt: 'Lode with the same wrap turned to its graphite face; the bodice and the mini stay silver.' },
];

// Pillow: one 1200 px PNG in, three widths out in both formats, each within its budget.
const ENCODE = `
import io, json, sys
from PIL import Image
job = json.loads(sys.argv[1])
src = Image.open(job['png']).convert('RGB')
out = []
for w in job['widths']:
    h = round(src.height * w / src.width)
    im = src if w == src.width else src.resize((w, h), Image.LANCZOS)
    for fmt, q0 in (('avif', job['q']['avif']), ('webp', job['q']['webp'])):
        lim = job['budget'][str(w)]
        q = q0
        while True:
            buf = io.BytesIO()
            if fmt == 'webp':
                im.save(buf, 'WEBP', quality=q, method=6)
            else:
                im.save(buf, 'AVIF', quality=q, speed=4)
            if buf.tell() <= lim or q <= 30:
                break
            q -= 6
        path = '%s/lode-%s-%d.%s' % (job['out'], job['name'], w, fmt)
        open(path, 'wb').write(buf.getvalue())
        out.append({'w': w, 'h': h, 'format': fmt, 'bytes': buf.tell(), 'q': q, 'over': buf.tell() > lim})
print(json.dumps(out))
`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}#create`);
  await page.evaluate(async () => {
    for (let i = 0; i < 600 && !(window.SZUGAR_VIEWS); i++) await new Promise((r) => setTimeout(r, 50));
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
  });

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lode-stills-'));
  fs.mkdirSync(OUT, { recursive: true });
  const shots = {};
  const steps = await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    const P = App.page;
    P.setPreview({ motion: 'still', outline: false });
    const r = P.loadSample('hero');
    if (!r.ok) throw new Error(`loadSample: ${r.reason}`);
    return { mini: r.message, rendering: null };
  });
  const settle = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 400)))));
  const shoot = async (key) => page.evaluate(async ({ shot, w, h, field }) => {
    const { App } = await import('./js/app.js');
    const { shotPose } = await import('./js/lookbook-plan.js');
    const ctl = App.page.previewController;
    ctl.setPose(shotPose(shot));
    try { return ctl.renderShot(shot, { w, h, type: 'image/png', field, supersample: 2 }); } finally { ctl.setPose(null); }
  }, { shot: SHOTS[key], w: W, h: H, field: FIELD });
  const run = async (step) => {
    await settle();
    for (const s of STILLS.filter((x) => x.step === step && (!ONLY.length || ONLY.includes(x.name)))) {
      const url = await shoot(s.shot);
      if (!url || !url.startsWith('data:image/png')) throw new Error(`${s.name}: the stage did not draw`);
      const png = path.join(tmp, `${s.name}.png`);
      fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
      shots[s.name] = png;
    }
  };
  await run('mini');
  const attach = await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    const P = App.page;
    const wrap = P.available.find((m) => m.kind === 'wrap-extension' && /^Lode wrap$/.test(m.name || ''));
    const r = P.assemble({ do: 'attach', piece: wrap ? wrap.uid : 'Lode wrap' });
    if (!r.ok) throw new Error(`attach: ${r.reason}`);
    const on = P.modules.find((m) => m.kind === 'wrap-extension');
    return { message: r.message, uid: on.uid, rendering: P.renderingFor ? P.renderingFor(on) : null };
  });
  steps.rendering = attach.rendering || 'simplified';
  await run('wrap');
  await page.evaluate(async (uid) => {
    const { App } = await import('./js/app.js');
    const r = App.page.assemble({ do: 'reverse', piece: uid });
    if (!r.ok) throw new Error(`reverse: ${r.reason}`);
  }, attach.uid);
  await run('reversed');
  await browser.close();

  const prev = fs.existsSync(path.join(OUT, 'stills.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'stills.json'), 'utf8')) : { stills: [] };
  const rows = [];
  for (const s of STILLS) {
    if (!shots[s.name]) continue;
    const budget = BUDGET[s.shot === 'hero' ? 'hero' : 'frame'];
    const job = { png: shots[s.name], widths: WIDTHS, out: OUT, name: s.name, q: Q, budget };
    const py = spawnSync('python3', ['-I', '-c', ENCODE, JSON.stringify(job)], { encoding: 'utf8' });
    if (py.status !== 0) throw new Error(`${s.name}: encoding failed\n${py.stderr}`);
    for (const f of JSON.parse(py.stdout)) {
      if (f.over) errors.push(`lode-${s.name}-${f.w}.${f.format}: ${f.bytes} B is over its budget`);
      rows.push({ name: s.name, w: f.w, h: f.h, format: f.format, bytes: f.bytes, q: f.q, alt: s.alt });
      console.log(`lode-${s.name}-${f.w}.${f.format}: ${f.bytes} B (q ${f.q})`);
    }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const done = new Set(rows.map((r) => r.name));
  const order = STILLS.map((s) => s.name);
  const all = [...rows, ...prev.stills.filter((r) => !done.has(r.name))]
    .sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name) || b.w - a.w || a.format.localeCompare(b.format));
  const doc = {
    note: "Written by scripts/render-hero-stills.cjs from the Studio's own 3D stage. Do not edit by hand.",
    look: 'lode',
    wrap: steps.rendering === 'prepared' ? 'prepared drape' : 'procedural (simplified preview); 6A renders these again after the prepared drape lands',
    field: FIELD,
    stills: all,
  };
  fs.writeFileSync(path.join(OUT, 'stills.json'), `${JSON.stringify(doc, null, 1)}\n`);
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
