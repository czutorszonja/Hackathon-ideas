#!/usr/bin/env node
// The capsule's stills for the Studio's Home and How it works (BUILD-CAPSULE §1.6-§1.8, §4 C3A).
// Run locally with the studio served (scratch/servers/start.sh, or a worktree on a spare port); not
// part of npm test and not deployed. Our own 3D only: no reference photo is ever loaded.
//
//   node scripts/render-hero-stills.cjs [--url http://127.0.0.1:8080/] [--only hero,how,grid,flats,paper]
//                                          [--names sleeves-on,tee-gold]   only these film frames and paper dolls
//
// Everything is shot on the Studio stage as a visitor sees it (studio light, luxe display, Finished
// material, the clay figure, made to measure on the sample figure, self-lined), through the page's
// own paths: page.loadSample('capsule', {wear}) dresses the figure, page.assemble attaches and swaps
// (the stage's slide and zip highlight are caught mid-move with the page clock held), renderShot
// {apart} draws Pieces apart, {closeup, lacing} the close-ups. Files (frozen for C5A):
//
//   hero      the Home loop, nine stills, full length, one camera (4:5):
//             tee-mini, sleeves-on, midi-on, midi-dress, apart, long-jumpsuit, swap-legs, jumpsuit, evening
//             -> media/hero/stills/<name>-<1200|780|400>.<avif|webp>
//   how       How it works, five frames (4:5): how-zip-on, how-snap, how-new-shape, how-reverse, and
//             Grows with you as two close-ups side by side: how-tabs and how-lacing
//             -> media/hero/stills/<name>-<1200|780|400>.<avif|webp>
//   grid      the 47 garments of the 6 x 8 grid, one per cell (2:3): grid/<t>-<l>-<320|160>.webp, t the
//             top state (0-4, x = none), l the lower state (0-6, x = none), as capsule.js GRID_TOPS / GRID_LOWERS
//   flats     the flat lay: each of the twelve pieces on its own, side 1 out, cut out on a transparent
//             ground at one scale (every file the same size): flat/<uid>-<480|240>.webp; and the
//             sleeves once more with the Ink face out, for Home's paper doll: flat/n-sleeves-ink-<480|240>.webp
//   paper     Home's paper doll: every hero still once more, cut out (they mask the film, so the two sets are
//             always shot together), and every other top with every lower: media/paper/<name>.webp, 1200 x 1500
//
// and media/hero/stills/stills.json ({name, w, h, format, bytes, q, alt}). A file over its byte budget
// (BUILD-CAPSULE §2: a 1200 px still at most 150 KB, a 400 px still at most 30 KB) is encoded again at a
// lower quality (recorded as q), never left over budget.
const { chromium } = require('playwright');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'studio', 'media', 'hero', 'stills');
const PAPER = path.join(OUT, '../../paper');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:8080/');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const NAMES = arg('--names', '').split(',').filter(Boolean); const named = (n) => !NAMES.length || NAMES.includes(n);
const want = (k) => !ONLY.length || ONLY.includes(k);
const FIELD = ['#F8F0E2', '#EDE1CE']; // base.css --stage, --stage-2
const KEY = ['#2F7F86', '#2F7F86']; // the flats' cut-out key (no garment is this teal)
const PLATES = [['#1C1C1C', '#1C1C1C'], ['#E4E4E4', '#E4E4E4']]; // the paper doll's two grounds: what differs between them is see-through
const KB = 1024;
// byte budgets per width (BUILD-CAPSULE §2), and the first qualities tried
const BUDGET = {
  still: { 1200: 150 * KB, 780: 80 * KB, 400: 30 * KB },
  grid: { 320: 18 * KB, 160: 7 * KB },
  flat: { 480: 30 * KB, 240: 12 * KB },
  paper: 48 * KB,
};
const Q = { webp: 86, avif: 66 };

// full length, crown to shoes (heights scaled to the 175 cm figure), and the crops
const FULL = { preset: 'full', yTopCm: 186, yBottomCm: -8, halfWidthCm: 46 };
const UPPER = { preset: 'crop', yTopCm: 160, yBottomCm: 84, halfWidthCm: 34 };
const LOWER = { preset: 'crop', yTopCm: 112, yBottomCm: -6, halfWidthCm: 44 };
const W = 1200; const H = 1500;

const w = (uid, face = 'side1') => ({ uid, face });
// faces: crew top and sleeves side1 Pearl / side2 Ink; waistcoat side1 Camel / side2 Oxblood; lowers side1 Ink / side2 Camel
const LOOK = {
  teeMini: [w('n-tee'), w('n-mini')],
  sleevesMini: [w('n-tee'), w('n-sleeves'), w('n-mini')],
  sleevesMidi: [w('n-tee'), w('n-sleeves'), w('n-mini'), w('n-midi')],
  midiDress: [w('n-tee', 'side2'), w('n-sleeves', 'side2'), w('n-mini'), w('n-midi')],
  longJumpsuit: [w('n-tee', 'side2'), w('n-sleeves', 'side2'), w('n-shorts'), w('n-trouser')],
  jumpsuit: [w('n-waistcoat'), w('n-shorts', 'side2'), w('n-wide', 'side2')],
  evening: [w('n-waistcoat', 'side2'), w('n-mini'), w('n-knee')],
  inkTeeMini: [w('n-tee', 'side2'), w('n-mini')],
  camelWaistcoat: [w('n-waistcoat'), w('n-mini'), w('n-knee')],
  slimTrousers: [w('n-tee'), w('n-shorts'), w('n-trouser')],
};

// The sleeve frames are caught late in the slide (C5A): since C4A the sleeves slide along each arm,
// and earlier than about 240 ms (sleeve 6+ cm out) the bent forearm shows through the sleeve.
// Each still: how the figure is dressed (wear), what happens before the shot (attach / swap caught at
// `at` ms into the move), the camera, and its words. pair: two shots side by side in one frame.
const HERO = [
  { name: 'tee-mini', wear: LOOK.teeMini, alt: 'Tee + mini: the Pearl crew top over the Ink mini, full length on the clay figure.' },
  { name: 'sleeves-on', wear: LOOK.teeMini, attach: 'n-sleeves', at: 310, // (at 280 the hand came through the cuff)
    alt: 'The Pearl long sleeves sliding up the arms to zip onto the crew top at the cap, the zip lit.' },
  { name: 'midi-on', wear: LOOK.sleevesMini, attach: 'n-midi', at: 170, alt: 'The Ink midi length sliding up to zip onto the mini 36 cm below the waist.' },
  { name: 'midi-dress', wear: LOOK.midiDress, alt: 'The crew top and sleeves turned to Ink over the Ink mini and midi: a long-sleeve midi dress.' },
  { name: 'apart', wear: LOOK.midiDress, apart: true, alt: 'Pieces apart: the crew top, two sleeves, the mini and the midi length unzipped and lifted clear, a fine tonal zip at each join.' },
  { name: 'long-jumpsuit', wear: LOOK.longJumpsuit, alt: 'The same Ink top and sleeves over Ink shorts with the slim ankle legs zipped on: a long-sleeve jumpsuit.' },
  { name: 'swap-legs', wear: LOOK.longJumpsuit, swap: ['n-trouser', 'n-wide'], at: 850, hideFeet: true, alt: 'Mid-swap: the slim legs are off and the wide legs slide up to zip onto the same shorts.' },
  { name: 'jumpsuit', wear: LOOK.jumpsuit, alt: 'The waistcoat, shorts and wide legs all on their Camel face: the Waistcoat wide-leg jumpsuit.' },
  { name: 'evening', wear: LOOK.evening, alt: 'The waistcoat turned to Oxblood over the Ink mini with the knee length zipped on: waistcoat and pencil skirt.' },
];
// flats shot a second time with the other face out: file name -> [piece, face]. The sleeves' Ink
// face is the cut-out Home's paper doll shows while the Ink top is on (index.html data-ink).
const FLAT_FACES = { 'n-sleeves-ink': ['n-sleeves', 'side2'] };
const HOW = [
  { name: 'how-zip-on', wear: LOOK.teeMini, attach: 'n-sleeves', at: 240, framing: UPPER, yawDeg: 20, alt: 'Close up: a Pearl sleeve sliding up to the crew top cap, its tonal zip lit.' },
  { name: 'how-snap', pair: [{ wear: LOOK.teeMini }, { wear: LOOK.inkTeeMini }], alt: 'Left, the Pearl crew top over the Ink mini: separates. Right, the same top turned to Ink: one colour, a mini dress.' },
  { name: 'how-new-shape', wear: LOOK.slimTrousers, swap: ['n-trouser', 'n-wide'], at: 850, hideFeet: true, framing: LOWER, yawDeg: 15, alt: 'The slim ankle legs are off; the wide legs slide up to zip onto the same Ink shorts.' },
  { name: 'how-reverse', pair: [{ wear: LOOK.camelWaistcoat }, { wear: LOOK.evening }], alt: 'The same waistcoat on its Camel face, then turned inside out to its Oxblood face, over the Ink pencil skirt.' },
  { name: 'how-tabs', wear: [w('n-tee'), w('n-mini', 'side2')], closeup: 'waist-left', yawDeg: 40, alt: 'Close up of the waist tab at the side of the Camel mini: a tonal tab with two self-covered buttons, below the crew top.' },
  { name: 'how-lacing', wear: [w('n-tee'), w('n-mini')], closeup: 'side-lacing', lacing: true, yawDeg: 60, preview: { bodyChangeCm: 4 }, alt: 'Close up of the side lacing on the Pearl crew top, let out: tonal cord through tonal eyelets.' },
];

// Home's paper doll: every top with every lower. The ones the film already shows keep the film's name.
const PAPER_TOPS = { tee: [w('n-tee')], ink: [w('n-tee', 'side2')], long: [w('n-tee'), w('n-sleeves')], black: [w('n-tee', 'side2'), w('n-sleeves', 'side2')], wine: [w('n-waistcoat', 'side2')], camel: [w('n-waistcoat')] };
const PAPER_LOWERS = { mini: [w('n-mini')], midi: [w('n-mini'), w('n-midi')], slim: [w('n-shorts'), w('n-trouser')], wide: [w('n-shorts'), w('n-wide')], gold: [w('n-shorts', 'side2'), w('n-wide', 'side2')], pencil: [w('n-mini'), w('n-knee')] };
const PAPER_FILM = { 'tee-mini': 'tee-mini', 'black-midi': 'midi-dress', 'black-slim': 'long-jumpsuit', 'wine-pencil': 'evening', 'camel-gold': 'jumpsuit' };

// Pillow: PNGs in, each written at its widths and formats within its budget; pairs and flats composed.
const ENCODE = String.raw`
import io, json, sys
from PIL import Image, ImageChops, ImageFilter
job = json.loads(sys.argv[1])
def fit(im, lim, fmt, q0, alpha=False):
    q = q0
    while True:
        buf = io.BytesIO()
        if fmt == 'webp':
            im.save(buf, 'WEBP', quality=q, method=6, **({'exact': False} if alpha else {}))
        else:
            im.save(buf, 'AVIF', quality=q, speed=4)
        if buf.tell() <= lim or q <= 30:
            return buf, q
        q -= 6
def cutout(png, key):
    # alpha from the largest channel difference to the key, not its luminance: Camel against the teal
    # key differs mostly in red (luminance of the difference about 41), so a luminance key left the
    # Camel waistcoat half transparent and greyed (C5A fix)
    im = Image.open(png).convert('RGB')
    k = Image.new('RGB', im.size, key)
    r, g, b = ImageChops.difference(im, k).split()
    d = ImageChops.lighter(ImageChops.lighter(r, g), b)
    a = d.point(lambda v: 0 if v < 18 else (255 if v > 60 else int((v - 18) * 255 / 42)))
    # take the key's colour back out of the soft edge (c = a * fg + (1 - a) * key)
    al = list(a.getdata()); kc = Image.new('RGB', (1, 1), key).getpixel((0, 0))
    ch = []
    for band, kv in zip(im.split(), kc):
        band.putdata([v if t >= 250 or t == 0 else max(0, min(255, round((v - (1 - t / 255) * kv) * 255 / t))) for v, t in zip(band.getdata(), al)])
        ch.append(band)
    # (CFA) despill and a 1 px erode: the soft edge kept a faint teal fringe. In a band 3 px round
    # the edge, the cyan excess (min(g, b) over r, past 8, which no capsule colour has) comes out of
    # g and b; then the alpha gives up its outer pixel
    edge = a.point(lambda t: 255 if t < 250 else 0).filter(ImageFilter.MaxFilter(7))
    rr, gg, bb = ch
    R = list(rr.getdata()); G = list(gg.getdata()); B = list(bb.getdata()); E = list(edge.getdata())
    for i, e in enumerate(E):
        if e:
            x = min(G[i], B[i]) - R[i] - 8
            if x > 0:
                G[i] -= x; B[i] -= x
    gg.putdata(G); bb.putdata(B)
    a = a.filter(ImageFilter.MinFilter(3))
    out = Image.merge('RGB', (rr, gg, bb)); out.putalpha(a)
    return out
def matte(on, plates):
    # the same frame on a dark and on a light ground: alpha is what does not change between them, exactly
    import numpy as np
    a, b, a0, b0 = [np.asarray(Image.open(p).convert('RGB'), dtype=np.float32) for p in (*on, *plates)]
    al = np.clip(1 - (b - a).mean(axis=2) / np.maximum(1, (b0 - a0).mean(axis=2)), 0, 1)
    al[al < 0.02] = 0; al[al > 0.985] = 1
    k = np.maximum(al, 1e-3)[..., None]
    fg = np.clip((a - (1 - al[..., None]) * a0) / k, 0, 255); fg[al == 0] = 0
    return Image.fromarray(np.dstack([fg, al * 255]).round().astype('uint8'), 'RGBA')
out = []
for it in job['items']:
    if it.get('paper'):
        im = matte(it['paper'], it['plates'])
        buf, q = fit(im, it['budget'], 'webp', job['q']['webp'], alpha=True)
        open('%s/%s.webp' % (job['paperOut'], it['name']), 'wb').write(buf.getvalue())
        out.append({'name': 'paper-' + it['name'], 'paper': True, 'file': it['name'], 'w': im.width, 'h': im.height, 'format': 'webp', 'bytes': buf.tell(), 'q': q, 'over': buf.tell() > it['budget']})
        continue
    if it.get('pair'):
        a = Image.open(it['pair'][0]).convert('RGB'); b = Image.open(it['pair'][1]).convert('RGB')
        src = Image.new('RGB', (a.width, a.height))
        hw = a.width // 2
        src.paste(a.crop((a.width // 4, 0, a.width // 4 + hw, a.height)), (0, 0))
        src.paste(b.crop((b.width // 4, 0, b.width // 4 + hw, b.height)), (hw, 0))
    elif it.get('flats'):
        continue
    else:
        src = Image.open(it['png']).convert('RGB')
    for wd in it['widths']:
        h = round(src.height * wd / src.width)
        im = src if wd == src.width else src.resize((wd, h), Image.LANCZOS)
        for fmt in it['formats']:
            buf, q = fit(im, it['budget'][str(wd)], fmt, job['q'][fmt])
            p = '%s/%s-%d.%s' % (job['out'], it['file'], wd, fmt)
            open(p, 'wb').write(buf.getvalue())
            out.append({'name': it['name'], 'file': it['file'], 'w': wd, 'h': h, 'format': fmt, 'bytes': buf.tell(), 'q': q, 'over': buf.tell() > it['budget'][str(wd)]})
# the flat lay: every piece cut out, trimmed to its own box, then centred at one scale on a canvas
# the size of the largest piece (+6 % margin), so all twelve files are the same size and one scale
fl = [it for it in job['items'] if it.get('flats')]
if fl:
    it = fl[0]
    cuts = {uid: cutout(png, job['key']) for uid, png in it['flats'].items()}
    boxes = {uid: c.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox() for uid, c in cuts.items()}
    mw = max(b[2] - b[0] for b in boxes.values()); mh = max(b[3] - b[1] for b in boxes.values())
    cw = int(mw * 1.06); ch = int(mh * 1.06)
    for uid, c in cuts.items():
        b = boxes[uid]; piece = c.crop(b)
        canvas = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
        canvas.paste(piece, ((cw - piece.width) // 2, (ch - piece.height) // 2))
        for wd in it['widths']:
            h = round(ch * wd / cw)
            im = canvas.resize((wd, h), Image.LANCZOS)
            buf, q = fit(im, it['budget'][str(wd)], 'webp', job['q']['webp'], alpha=True)
            p = '%s/flat/%s-%d.webp' % (job['out'], uid, wd)
            open(p, 'wb').write(buf.getvalue())
            out.append({'name': 'flat-' + uid, 'file': 'flat/' + uid, 'w': wd, 'h': h, 'format': 'webp', 'bytes': buf.tell(), 'q': q, 'over': buf.tell() > it['budget'][str(wd)]})
print(json.dumps(out))
`;

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.goto(`${BASE}?sample=capsule#create`);
  await page.evaluate(async () => {
    for (let i = 0; i < 600 && !(window.SZUGAR_VIEWS); i++) await new Promise((r) => setTimeout(r, 50));
    const { App } = await import('./js/app.js');
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    if (!App.page.previewController) throw new Error('the 3D stage did not start');
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: 'still', outline: false, display: 'luxe', material: 'finished', light: 'studio' });
  });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capsule-stills-'));
  const settle = (ms = 500) => page.evaluate((ms) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))), ms);

  /** Dress the figure (and set the body change first, so waist tabs and lacing follow it). */
  const dress = async (s) => {
    await page.evaluate(async (s) => {
      const { App } = await import('./js/app.js');
      const P = App.page;
      P.setPreview({ bodyChangeCm: (s.preview && s.preview.bodyChangeCm) || 0 });
      const r = P.loadSample('capsule', { wear: s.wear });
      if (!r.ok) throw new Error(`${s.name}: ${r.reason}`);
    }, s);
    await settle(s.preview ? 1200 : 600);
  };
  /** Attach or swap with the page clock held, then move the clock to `at` ms into the stage's move. */
  const move = async (s) => {
    await page.evaluate(async (s) => {
      const real = performance.now.bind(performance);
      window.__clock = { real, held: real() }; window.__clock.t0 = window.__clock.held;
      performance.now = () => (window.__clock.held == null ? real() : window.__clock.held);
      const { App } = await import('./js/app.js');
      const r = s.attach ? App.page.assemble({ do: 'attach', piece: s.attach }) : App.page.assemble({ do: 'swap', piece: s.swap[0], with: s.swap[1] });
      if (!r.ok) throw new Error(`${s.name}: ${r.reason}`);
    }, s);
    await page.waitForTimeout(300);
    await page.evaluate((at) => { window.__clock.held = window.__clock.t0 + at; }, s.at);
    await page.waitForTimeout(450);
  };
  const release = () => page.evaluate(() => { if (window.__clock) { window.__clock.held = window.__clock.t0 + 5000; } return new Promise((r) => setTimeout(() => { if (window.__clock) performance.now = window.__clock.real; window.__clock = null; r(); }, 300)); });
  /** renderShot of the stage as it is now (the stage's A-pose, as on Create), as a PNG file. */
  const shoot = async (file, s, size = [W, H], extra = {}) => {
    const url = await page.evaluate(async ({ s, size, field, full, extra }) => {
      const { App } = await import('./js/app.js');
      const ctl = App.page.previewController;
      const shot = { yawDeg: s.yawDeg || 0, framing: s.framing || full, light: 'studio', motion: 'still', phase: 0 };
      // the stage's own A-pose (method A's framing; arms clear of the body, so no sleeve meets the side seam)
      try {
        return ctl.renderShot(shot, { w: size[0], h: size[1], type: 'image/png', field, supersample: 2, selfLined: true,
          ...(s.apart ? { apart: true } : {}), ...(s.closeup ? { closeup: s.closeup } : {}), ...(s.lacing ? { lacing: true } : {}), ...(s.hideFeet ? { hideFeet: true } : {}), ...extra });
      } finally { /* nothing to restore */ }
    }, { s, size, field: FIELD, full: FULL, extra });
    if (!url || !url.startsWith('data:image/png')) throw new Error(`${file}: the stage did not draw`);
    const png = path.join(tmp, `${file.replace(/\//g, '_')}.png`);
    fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
    process.stdout.write(`${file} `);
    return png;
  };
  /** One still: dress, move if asked, shoot. */
  const still = async (s, file = s.name, size = [W, H]) => {
    if (s.attach || s.swap) {
      await dress(s);
      await move(s);
      const png = await shoot(file, s, size);
      await release();
      return png;
    }
    await dress(s);
    return shoot(file, s, size);
  };

  const items = [];
  const meta = {};
  /** The paper doll's cut-out of the stage as it is now: the still's own camera, on two grounds. */
  let plates = null;
  const cut = async (s) => {
    if (!plates) { plates = []; for (const [i, field] of PLATES.entries()) plates.push(await shoot(`plate-${i}`, { name: 'plate' }, [W, H], { field, noFloor: true, hideFigure: true, onlyUids: [] })); }
    const paper = [];
    for (const [i, field] of PLATES.entries()) paper.push(await shoot(`paper-${s.name}-${i}`, s, [W, H], { field, noFloor: true }));
    items.push({ name: s.name, paper, plates, budget: BUDGET.paper });
  };
  if (want('hero') || want('paper')) {
    for (const s of HERO.filter((x) => named(x.name))) {
      await dress(s);
      if (s.attach || s.swap) await move(s);
      if (want('hero')) {
        items.push({ name: s.name, file: s.name, png: await shoot(s.name, s), widths: [1200, 780, 400], formats: ['avif', 'webp'], budget: BUDGET.still });
        meta[s.name] = { alt: s.alt, set: 'hero' };
      }
      if (want('paper')) await cut(s);
      if (s.attach || s.swap) await release();
    }
  }
  if (want('paper')) {
    for (const [t, top] of Object.entries(PAPER_TOPS)) {
      for (const [l, lower] of Object.entries(PAPER_LOWERS)) {
        if (PAPER_FILM[`${t}-${l}`] || !named(`${t}-${l}`)) continue;
        const s = { name: `${t}-${l}`, wear: [...top, ...lower] };
        await dress(s);
        await cut(s);
      }
    }
  }
  if (want('how')) {
    for (const s of HOW) {
      if (s.pair) {
        const pngs = [];
        for (let i = 0; i < s.pair.length; i++) pngs.push(await still({ ...s, ...s.pair[i], name: `${s.name}-${i}` }, `${s.name}-${i}`));
        items.push({ name: s.name, file: s.name, pair: pngs, widths: [1200, 780, 400], formats: ['avif', 'webp'], budget: BUDGET.still });
      } else {
        items.push({ name: s.name, file: s.name, png: await still(s), widths: [1200, 780, 400], formats: ['avif', 'webp'], budget: BUDGET.still });
      }
      meta[s.name] = { alt: s.alt, set: 'how' };
    }
  }
  if (want('grid')) {
    fs.mkdirSync(path.join(OUT, 'grid'), { recursive: true });
    const cells = await page.evaluate(async () => {
      const C = await import('./js/capsule.js');
      const all = [...C.GRID_TOPS.map((_, t) => [t, null]), ...C.GRID_LOWERS.map((_, l) => [null, l]), ...C.GRID_TOPS.flatMap((_, t) => C.GRID_LOWERS.map((__, l) => [t, l]))];
      return all.map(([t, l]) => ({ t, l, wear: C.gridWear(t, l), name: C.gridName(t, l), tops: t == null ? [] : C.GRID_TOPS[t].pieces }));
    });
    for (const c of cells) {
      const id = `${c.t == null ? 'x' : c.t}-${c.l == null ? 'x' : c.l}`;
      // a top worn alone still drafts over a lower (its waist lap needs one): the mini, not drawn
      const wear = c.l == null ? [...c.wear, w('n-mini')] : c.wear;
      const png = await still({ name: `grid-${id}`, wear, framing: { preset: 'full', yTopCm: 184, yBottomCm: -6, halfWidthCm: 40 } }, `grid/${id}`, [640, 960]);
      if (c.l == null) { // re-shoot with only the top's pieces drawn
        const only = await shoot(`grid/${id}`, { name: id, framing: { preset: 'full', yTopCm: 184, yBottomCm: -6, halfWidthCm: 40 } }, [640, 960], { onlyUids: c.tops });
        fs.renameSync(only, png);
      }
      items.push({ name: `grid-${id}`, file: `grid/${id}`, png, widths: [320, 160], formats: ['webp'], budget: BUDGET.grid });
      meta[`grid-${id}`] = { alt: `${c.name}: ${c.wear.map((x) => x.uid).join(' + ')}`, set: 'grid', cell: id, label: c.name };
    }
  }
  if (want('flats')) {
    fs.mkdirSync(path.join(OUT, 'flat'), { recursive: true });
    // each piece drafted where it is worn (a top over the mini for its waist lap, sleeves on the crew top)
    const CTX = { 'n-tee': ['n-tee', 'n-mini'], 'n-waistcoat': ['n-waistcoat', 'n-mini'], 'n-sleeves': ['n-tee', 'n-sleeves', 'n-mini'],
      'n-elbow': ['n-tee', 'n-elbow', 'n-mini'], 'n-bell': ['n-tee', 'n-bell', 'n-mini'], 'n-mini': ['n-mini'], 'n-knee': ['n-mini', 'n-knee'],
      'n-midi': ['n-mini', 'n-midi'], 'n-shorts': ['n-shorts'], 'n-bermuda': ['n-shorts', 'n-bermuda'], 'n-trouser': ['n-shorts', 'n-trouser'], 'n-wide': ['n-shorts', 'n-wide'] };
    const flats = {};
    for (const [uid, ctx] of Object.entries(CTX)) {
      await dress({ name: `flat-${uid}`, wear: ctx.map((u) => w(u)) });
      flats[uid] = await shoot(`flat/${uid}`, { name: uid, framing: { preset: 'full', yTopCm: 186, yBottomCm: -8, halfWidthCm: 46 } }, [1000, 1250], { field: KEY, hideFigure: true, onlyUids: [uid] });
      meta[`flat-${uid}`] = { alt: '', set: 'flat' };
    }
    // a second face, shot exactly as the first is (same key, framing and cut-out), for the pieces
    // Home's paper doll shows in the colour of the top that is on: flat/n-sleeves-ink
    for (const [file, [uid, face]] of Object.entries(FLAT_FACES)) {
      await dress({ name: `flat-${file}`, wear: CTX[uid].map((u) => w(u, u === uid ? face : 'side1')) });
      flats[file] = await shoot(`flat/${file}`, { name: file, framing: { preset: 'full', yTopCm: 186, yBottomCm: -8, halfWidthCm: 46 } }, [1000, 1250], { field: KEY, hideFigure: true, onlyUids: [uid] });
      meta[`flat-${file}`] = { alt: '', set: 'flat' };
    }
    items.push({ name: 'flats', flats, widths: [480, 240], budget: BUDGET.flat });
  }
  await browser.close();

  const py = spawnSync('python3', ['-I', '-c', ENCODE, JSON.stringify({ items, out: OUT, paperOut: PAPER, q: Q, key: KEY[0] })], { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (py.status !== 0) throw new Error(`encoding failed\n${py.stderr}`);
  const rows = JSON.parse(py.stdout);
  for (const f of rows) if (f.over) errors.push(`${f.file}-${f.w}.${f.format}: ${f.bytes} B is over its budget`);
  console.log(`\n${rows.length} files, ${rows.reduce((t, f) => t + f.bytes, 0)} B`);
  fs.rmSync(tmp, { recursive: true, force: true });

  const prev = fs.existsSync(path.join(OUT, 'stills.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'stills.json'), 'utf8')) : { stills: [] };
  const done = new Set(rows.map((r) => r.name));
  const now = rows.filter((r) => !r.paper).map((r) => ({ name: r.name, file: r.file, w: r.w, h: r.h, format: r.format, bytes: r.bytes, q: r.q, alt: (meta[r.name] || {}).alt || '', set: (meta[r.name] || {}).set || '', ...((meta[r.name] || {}).label ? { label: meta[r.name].label } : {}) }));
  const order = [...HERO.map((s) => s.name), ...HOW.map((s) => s.name)];
  const rank = (n) => (order.includes(n) ? order.indexOf(n) : order.length);
  const all = [...now, ...(prev.stills || []).filter((r) => !done.has(r.name) && r.file)]
    .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name) || b.w - a.w || a.format.localeCompare(b.format));
  const doc = {
    note: "Written by scripts/render-hero-stills.cjs from the Studio's own 3D stage (the capsule). Do not edit by hand.",
    look: 'capsule',
    field: FIELD,
    hero: HERO.map((s) => s.name),
    how: HOW.map((s) => s.name),
    stills: all,
  };
  fs.writeFileSync(path.join(OUT, 'stills.json'), `${JSON.stringify(doc, null, 1)}\n`);
  if (errors.length) { console.error(`problems:\n${errors.join('\n')}`); process.exitCode = 1; }
})().catch((e) => { console.error(e); process.exit(1); });
