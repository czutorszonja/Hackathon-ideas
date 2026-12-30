// Pieces apart and the attach / remove moves (BUILD C2B, K8): node --test studio/tests/explode.test.mjs
// The real preview in Chromium (skipped where Playwright or its Chromium is not installed), on
// the capsule pieces. Until C2A's modules carry K7 explode data the test lays it on the built
// modules itself ({axis, distCm}, as K7 names it). explodeLook(true) moves each piece along its
// axis by its distance (trims with it) and lights its zips; explodeLook(false) puts every
// position and trim buffer back bit for bit; a look without explode data is left alone and
// resolves []; renderShot({apart}) restores the stage; setOutfit({animate}) slides a removed piece
// out and lets it go, and under reduced motion only lights it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const ORIGIN = 'http://127.0.0.1:8299';
const HARNESS = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#s{width:360px;height:540px}</style><div id="s"></div>
<script type="module">
import { createPreview } from '/js/preview3d.js';
const M = ${JSON.stringify(M)};
window.ctl = createPreview(document.getElementById('s'), { body: ${JSON.stringify(BODY)}, motion: 'still', crossFade: false });
window.M = M;
window.capsule = async (uids) => {
  const { draftOutfit } = await import('/js/garments/index.js');
  const { pieceByUid } = await import('/js/capsule.js');
  const { setProofCut } = await import('/js/garment-mesh.js');
  setProofCut(true);
  const list = uids.map((u) => { const p = pieceByUid(u); return { kind: p.kind, cut: p.cut, drape: p.drape, faces: p.faces, reversible: true, fit: { mode: 'measure' } }; });
  const o = draftOutfit(list, { measurements: { ...M, upperArm: 30 }, fabric: false });
  // each piece wears its capsule faces, colours named by id as the capsule names them
  return o.drafts.map((d, i) => ({ ...d, uid: uids[i], faces: pieceByUid(uids[i]).faces }));
};
const G = () => window.ctl._three.outfitGroup;
window.cloth = () => G().children.filter((m) => m.isMesh && /:cloth$/.test(m.name));
window.trims = () => G().children.filter((m) => m.isMesh && /^trim:/.test(m.name));
// K7 explode data, as C2A will give it: the top up, sleeves out along the arm, lengths down
window.EXPLODE = { bodice: { axis: [0, 2, 0], distCm: 4 }, sleeve: { axis: [0.25, -0.97, 0], distCm: 6 }, 'skirt-length': { axis: [0, -1, 0], distCm: 8 }, 'trouser-leg': { axis: [0, -1, 0], distCm: 8 } };
window.inject = () => { for (const m of window.ctl._three.outfit.modules) if (window.EXPLODE[m.kind]) m.explode = window.EXPLODE[m.kind]; };
// every cloth position and every trim buffer, to compare bit for bit
window.state = () => ({
  pos: Object.fromEntries(window.cloth().map((m) => [m.userData.uid, m.position.toArray()])),
  trims: window.trims().map((t) => Array.from(t.geometry.attributes.position.array).join(',')),
  glows: G().getObjectsByProperty('name', 'zip-glow').length,
});
window.ready = true;
</script>`;

async function openHarness(opts = {}) {
  const context = await browser.newContext({ viewport: { width: 380, height: 560 }, deviceScaleFactor: 1, ...opts });
  await context.route(new RegExp(`^${ORIGIN.replace(/[.:/]/g, '\\$&')}/`), async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/__explode.html') { await route.fulfill({ contentType: 'text/html', body: HARNESS }); return; }
    const file = path.join(ROOT, 'studio', decodeURIComponent(url.pathname));
    if (!file.startsWith(path.join(ROOT, 'studio'))) { await route.fulfill({ status: 404, body: '' }); return; }
    try {
      const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.json') ? 'application/json' : 'application/octet-stream';
      await route.fulfill({ body: await readFile(file), contentType: type });
    } catch { await route.fulfill({ status: 404, body: '' }); }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${ORIGIN}/__explode.html`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return { context, page, errors };
}

const close = (a, b, eps = 1e-4) => a.every((v, i) => Math.abs(v - b[i]) <= eps);

test('explodeLook moves each piece along its axis by its distance, lights its zips, and restores exactly', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini', 'n-knee']));
      await c.whenReady();
      window.inject();
      const s0 = window.state();
      const kinds = Object.fromEntries(window.ctl._three.outfit.modules.map((m, i) => [window.cloth()[i] && window.cloth()[i].userData.uid, m.kind]));
      const labels = await c.explodeLook(true, { labels: true });
      const s1 = window.state();
      const apart1 = c.apart;
      const again = await c.explodeLook(true);
      const s1b = window.state();
      const shut = await c.explodeLook(false);
      const s2 = window.state();
      return { s0, s1, s1b, s2, labels, apart1, apart2: c.apart, again: again.length, shut, kinds };
    });
    const dist = (uid) => r.s1.pos[uid].map((v, i) => v - r.s0.pos[uid][i]);
    const unit = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };
    // sleeves 6 cm out along the arm, lengths 8 cm down, the top (no data) stays
    assert.ok(close(dist('n-sleeves'), unit([0.25, -0.97, 0]).map((v) => v * 6)), `sleeves moved ${dist('n-sleeves')}`);
    assert.ok(close(dist('n-knee'), [0, -8, 0]), `knee moved ${dist('n-knee')}`);
    assert.ok(close(dist('n-mini'), [0, 0, 0]), `the mini (a skirt base, no data) stays: ${dist('n-mini')}`);
    assert.ok(close(dist('n-tee'), [0, 4, 0]), `the top 4 cm up (axis normalised): ${dist('n-tee')}`);
    assert.equal(r.apart1, true);
    assert.ok(r.s1.glows > 0, 'the zip tapes are lit while apart');
    // the capsule's trims (the top's seam and zip cords) move with the top, by the same 4 cm
    assert.ok(r.s0.trims.length > 0, 'the top has trims');
    r.s0.trims.forEach((t, k) => {
      const a = t.split(',').map(Number); const b = r.s1.trims[k].split(',').map(Number);
      for (let i = 0; i < a.length; i += 3) assert.ok(Math.abs(b[i] - a[i]) < 1e-4 && Math.abs(b[i + 1] - a[i + 1] - 4) < 1e-4 && Math.abs(b[i + 2] - a[i + 2]) < 1e-4, `trim ${k} vertex ${i / 3}`);
    });
    // labels: one per piece, named as the capsule names it, with the colour
    assert.deepEqual(r.labels.map((l) => l.uid).sort(), ['n-knee', 'n-mini', 'n-sleeves', 'n-tee']);
    for (const l of r.labels) { assert.ok(Number.isFinite(l.x) && Number.isFinite(l.y)); assert.match(l.label, /\S · (Ink|Pearl|Camel|Oxblood)$/); }
    assert.equal(r.again, 4, 'asking again when already apart resolves the labels at once');
    assert.deepEqual(r.s1b.pos, r.s1.pos, 'and moves nothing');
    // back together: bit for bit
    assert.deepEqual(r.shut, []);
    assert.equal(r.apart2, false);
    assert.deepEqual(r.s2.pos, r.s0.pos, 'every piece back at its built position exactly');
    assert.deepEqual(r.s2.trims, r.s0.trims, 'every trim buffer back exactly');
    assert.equal(r.s2.glows, 0, 'the zip light is gone');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('explodeLook without explode data is a no-op that resolves []; renderShot({apart}) restores the stage', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      const empty = await c.explodeLook(true, { labels: true });
      c.setOutfit(await window.capsule(['n-tee', 'n-mini', 'n-knee']));
      await c.whenReady();
      for (const m of window.ctl._three.outfit.modules) delete m.explode;
      const s0 = window.state();
      const none = await c.explodeLook(true, { labels: true });
      const s1 = window.state();
      const apartNone = c.apart;
      const offNone = await c.explodeLook(false);
      // apart in a still only: the stage is as it was afterwards
      window.inject();
      const shot = { yawDeg: 20, framing: 'full', light: 'studio', motion: 'still', phase: 0 };
      const plain = c.renderShot(shot, { w: 200, h: 300, type: 'image/png' });
      const apartStill = c.renderShot(shot, { w: 200, h: 300, type: 'image/png', apart: true });
      const s2 = window.state();
      const closeup = c.renderShot({ ...shot, yawDeg: 0 }, { w: 200, h: 200, type: 'image/png', closeup: 'waist-left' });
      return { empty, none, offNone, apartNone, s0, s1, s2, plain: plain.slice(0, 22), differs: plain !== apartStill, still: apartStill.slice(0, 22), closeup: String(closeup).slice(0, 22), apartAfter: c.apart };
    });
    assert.deepEqual(r.empty, [], 'no outfit: []');
    assert.deepEqual(r.none, [], 'no explode data: []');
    assert.deepEqual(r.offNone, []);
    assert.equal(r.apartNone, false);
    assert.deepEqual(r.s1, r.s0, 'nothing moved');
    assert.match(r.plain, /^data:image\/png;base64/); assert.match(r.still, /^data:image\/png;base64/); assert.match(r.closeup, /^data:image\/png;base64/);
    assert.ok(r.differs, 'the apart still shows the pieces apart');
    assert.deepEqual(r.s2, r.s0, 'after the apart still every piece and trim is back');
    assert.equal(r.apartAfter, false);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('setOutfit({animate:{remove}}) slides the piece out along its axis and lets it go; the others stay put', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      const all = await window.capsule(['n-tee', 'n-mini', 'n-knee']);
      c.setOutfit(all);
      await c.whenReady();
      window.inject();
      const knee0 = window.cloth().find((m) => m.userData.uid === 'n-knee').position.toArray();
      const tee0 = window.cloth().find((m) => m.userData.uid === 'n-tee').position.toArray();
      // the stage's clock, held by the test (a software GL frame can take a second): the move is
      // read at a quarter of the way, whatever the frame rate
      const realNow = performance.now.bind(performance);
      let fake = realNow();
      performance.now = () => fake;
      const ghost = () => window.cloth().find((m) => m.userData.uid === 'n-knee');
      const frame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
      let mid = null;
      try {
        c.setOutfit(all.filter((d) => d.uid !== 'n-knee'), { animate: { remove: ['n-knee'] } });
        await frame(); await frame(); // the clock starts on the first frame drawn
        fake += 0.25 * 500;
        for (let k = 0; k < 20 && ghost() && !(ghost().position.y < knee0[1]); k++) await frame();
        mid = ghost() ? ghost().position.toArray() : null;
        fake += 2000;
        for (let k = 0; k < 20 && ghost(); k++) await frame();
      } finally { performance.now = realNow; }
      await new Promise((res) => setTimeout(res, 800));
      const gone = !ghost();
      const tee1 = window.cloth().find((m) => m.userData.uid === 'n-tee').position.toArray();
      // attach back: it lands exactly where it is built (no explode data on the new module: a zip
      // light only). The moves run on the stage's clock, which starts on the first frame drawn after
      // the rebuild; under load (a full npm test run, software GL) that frame alone can take longer
      // than a fixed wait, so the light was still on when a 900 ms timer read it. The clock is held
      // here as above: the first frame starts the move, then time jumps past the end of every move
      // (the 0.5 s light, then any tail), a frame at a time, before the light is counted.
      let lit = 0;
      let back = null;
      fake = realNow();
      performance.now = () => fake;
      try {
        c.setOutfit(all, { animate: { attach: ['n-knee'] } });
        await frame(); await frame(); // the move's clock starts on the first frame drawn
        lit = window.state().glows; // the attached piece lights up as it lands
        for (let k = 0; k < 6; k++) { fake += 2000; await frame(); }
        back = window.cloth().find((m) => m.userData.uid === 'n-knee');
      } finally { performance.now = realNow; }
      return { knee0, tee0, mid, gone, tee1, backPos: back && back.position.toArray(), lit, glows: window.state().glows };
    });
    assert.ok(r.mid, 'the removed piece is still drawn while it leaves');
    // a quarter of the way through the eased 0.5 s: 10 cm x ease(0.25) = 0.625 cm down the axis
    assert.ok(Math.abs(r.mid[1] - (r.knee0[1] - 10 * 4 * 0.25 ** 3)) < 1e-6 && close([r.mid[0], r.mid[2]], [r.knee0[0], r.knee0[2]]), `it slides down its axis (y ${r.knee0[1]} -> ${r.mid[1]})`);
    assert.ok(r.gone, 'then it goes');
    assert.deepEqual(r.tee1, r.tee0, 'the other pieces do not move');
    assert.ok(r.backPos && close(r.backPos, r.knee0, 1e-9), 'an attached piece lands at its built place');
    assert.ok(r.lit > 0, 'the attached piece is lit while it lands');
    assert.equal(r.glows, 0, 'no zip light left once the moves end');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('reduced motion: Pieces apart jumps, a removed piece only lights up where it is', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness({ reducedMotion: 'reduce' });
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      const all = await window.capsule(['n-tee', 'n-mini', 'n-knee']);
      c.setOutfit(all);
      await c.whenReady();
      window.inject();
      const s0 = window.state();
      // no glide: the pieces are apart as soon as it is asked, before the promise settles
      const p = c.explodeLook(true, { labels: false });
      const s1 = window.state();
      await p;
      await c.explodeLook(false);
      const s2 = window.state();
      c.setOutfit(all.filter((d) => d.uid !== 'n-knee'), { animate: { remove: ['n-knee'] } });
      // watch it go, frame by frame: it never moves, and it is lit (a machine slow enough to skip
      // the whole 0.5 s in one frame shows no frame of it at all)
      const ghost = () => window.cloth().find((m) => m.userData.uid === 'n-knee');
      const seen = []; let glowSeen = false;
      const present = !!ghost();
      for (let k = 0; k < 60 && ghost(); k++) {
        await new Promise((res) => requestAnimationFrame(() => res()));
        const g = ghost(); if (!g) break;
        seen.push(g.position.toArray());
        if (g.getObjectsByProperty('name', 'zip-glow').some((m) => m.material.opacity > 0)) glowSeen = true;
      }
      return { moved: s1.pos['n-knee'][1] - s0.pos['n-knee'][1], s0, s2, present, seen, glowSeen, goneAfter: !ghost() };
    });
    assert.ok(Math.abs(r.moved + 8) < 1e-4, `the pieces are apart at once (knee moved ${r.moved})`);
    assert.deepEqual(r.s2, r.s0, 'and back exactly');
    assert.ok(r.present, 'the removed piece is still drawn as it goes');
    for (const p of r.seen) assert.ok(close(p, r.s0.pos['n-knee'], 1e-9), `the removed piece does not slide: ${p}`);
    assert.ok(r.glowSeen || r.seen.length <= 1, `it is lit as it goes (${r.seen.length} frames seen)`);
    assert.ok(r.goneAfter, 'then it goes');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// (C2 close) the same verbs on C2A's own K7 data, nothing injected: each module's explode
// {axis, distCm} as garment-mesh builds it moves the piece by exactly that vector, and back
test('explodeLook on the built K7 data: every piece moves by its own axis and distance, and back exactly', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini', 'n-knee']));
      await c.whenReady();
      const mods = window.ctl._three.outfit.modules;
      const data = Object.fromEntries(window.cloth().map((m, i) => [m.userData.uid, mods[i] && mods[i].explode ? { axis: mods[i].explode.axis, distCm: mods[i].explode.distCm, kind: mods[i].kind } : null]));
      const s0 = window.state();
      const labels = await c.explodeLook(true, { labels: true });
      const s1 = window.state();
      await c.explodeLook(false);
      const s2 = window.state();
      return { data, s0, s1, s2, labels };
    });
    const want = { bodice: 4, sleeve: 6, 'skirt-base': 0, 'skirt-length': 8 };
    for (const [uid, d] of Object.entries(r.data)) {
      assert.ok(d && Array.isArray(d.axis), `${uid} carries K7 explode data`);
      assert.equal(d.distCm, want[d.kind], `${uid} (${d.kind}) distance`);
      const l = Math.hypot(...d.axis);
      const moved = r.s1.pos[uid].map((v, i) => v - r.s0.pos[uid][i]);
      assert.ok(close(moved, d.axis.map((v) => (v / l) * d.distCm)), `${uid} moved ${moved}`);
    }
    assert.ok(r.s1.pos['n-knee'][1] < r.s0.pos['n-knee'][1] - 7.9, 'the length goes down');
    assert.ok(r.s1.pos['n-tee'][1] > r.s0.pos['n-tee'][1] + 3.9, 'the top goes up');
    assert.deepEqual(r.labels.map((x) => x.uid).sort(), ['n-knee', 'n-mini', 'n-sleeves', 'n-tee']);
    assert.deepEqual(r.s2.pos, r.s0.pos, 'every piece back at its built position exactly');
    assert.deepEqual(r.s2.trims, r.s0.trims, 'every trim buffer back exactly');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

// (C4A) C2 review: the sleeve module moved as one rigid piece straight down (x = 0). Now each
// sleeve parts along its own arm: the mesh moves by the shared axis and the cloth shader adds
// (axisRight - axis) x distance per side, x mirrored on the other arm; back to zero after.
test('(C4A) Pieces apart: each sleeve parts along its own arm (axisRight, mirrored), and back to zero', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini']));
      await c.whenReady();
      const i = window.ctl._three.outfit.modules.findIndex((m) => m.kind === 'sleeve');
      const mod = window.ctl._three.outfit.modules[i];
      const mesh = window.cloth().find((m) => m.userData.uid === 'n-sleeves');
      const f = mesh.userData.faceMat;
      const read = () => f.userData.faceUniforms.szSplit.value.toArray();
      const before = read();
      await c.explodeLook(true, { labels: false });
      const apart = read();
      await c.explodeLook(false);
      return { e: mod.explode, defines: Object.keys(f.defines || {}), before, apart, after: read(), tee: Object.keys(window.cloth().find((m) => m.userData.uid === 'n-tee').userData.faceMat.defines || {}) };
    });
    assert.ok(Array.isArray(r.e.axisRight) && r.e.mirrorX, 'the sleeve carries axisRight and mirrorX');
    assert.ok(r.defines.includes('SZ_SPLIT'), `the sleeve compiles SZ_SPLIT (${r.defines})`);
    assert.ok(!r.tee.includes('SZ_SPLIT'), 'a single piece does not');
    const n = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
    const a = n(r.e.axis); const ar = n(r.e.axisRight);
    const want = ar.map((v, k) => (v - a[k]) * r.e.distCm);
    assert.ok(close(r.apart, want), `split ${r.apart} = (axisRight - axis) x ${r.e.distCm}: ${want}`);
    assert.ok(r.apart[0] > 0.5, `the +x sleeve moves out sideways along its arm (${r.apart[0]})`);
    // so each sleeve's total move is along its own arm: axis*d + split = axisRight*d
    const tot = a.map((v, k) => v * r.e.distCm + r.apart[k]);
    assert.ok(close(tot, ar.map((v) => v * r.e.distCm)), `the sleeve moves along its arm: ${tot}`);
    assert.deepEqual(r.before, [0, 0, 0]);
    assert.deepEqual(r.after, [0, 0, 0], 'back to zero after');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("(D37) a sleeve that is added slides up the arm to its place, goes on after a colour change, and a still taken on the way shows it worn", { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      const { draftOutfit } = await import('/js/garments/index.js');
      const look = (colour) => {
        const face = { side1: { fabric: 'wool-crepe', colour }, side2: { fabric: 'wool-crepe', colour } };
        const o = draftOutfit([{ kind: 'bodice', cut: { shoulder: { style: 'set' } }, drape: 'medium', fit: { mode: 'measure' } }, { kind: 'sleeve', cut: { sleeve: { length: 'wrist', profile: 'bell' } }, drape: 'medium', fit: { mode: 'measure' } }], { measurements: { ...M, upperArm: 30 }, fabric: false });
        return o.drafts.map((d, i) => ({ ...d, uid: ['pc-top', 'pc-sleeve'][i], faces: face }));
      };
      const all = look('ink');
      c.setOutfit([all[0]]); await c.whenReady();
      const sleeve = () => window.cloth().find((m) => m.userData.uid === 'pc-sleeve'), top = () => window.cloth().find((m) => m.userData.uid === 'pc-top');
      const off = () => { const m = sleeve(); return m ? Math.hypot(...m.position.toArray()) : null; };
      const bodice = top().position.toArray(), out = {};
      const realNow = performance.now.bind(performance); let fake = realNow(); performance.now = () => fake;
      const frame = () => new Promise((res) => requestAnimationFrame(() => setTimeout(res, 0)));
      const pass = async (ms) => { while (ms > 0) { fake += Math.min(80, ms); ms -= 80; await frame(); } };
      try {
        c.setOutfit(all, { animate: { attach: ['pc-sleeve'], remove: [], fade: true } });
        await frame(); await frame(); out.start = off();
        const home = await c.snapshot('front'); out.still = !!home; out.afterStill = off();
        fake += 4000; await frame(); await frame(); out.heavy = off(); // one frame of four seconds: a gown's embroidery being drawn
        await pass(800); out.half = off(); out.top = top().position.toArray();
        c.setOutfit(look('cherry')); await frame(); await frame(); out.recoloured = off();
        await pass(2400); out.end = off(); out.glows = window.state().glows;
      } finally { performance.now = realNow; }
      return { ...out, bodice };
    });
    assert.ok(r.start > 40, `it starts off the hand (${r.start} cm away)`);
    assert.ok(r.heavy > 40, `a long frame does not swallow the slide (${r.heavy} cm away after it)`);
    assert.ok(r.still && Math.abs(r.afterStill - r.start) < 1, 'a still on the way leaves the slide where it was');
    assert.ok(r.half > 2 && r.half < r.start - 10, `half-way it is on the arm (${r.half} cm away)`);
    assert.ok(r.recoloured > 1 && r.recoloured <= r.half + 0.5, `a new colour does not cut it short (${r.recoloured} cm away)`);
    assert.equal(r.end, 0, 'it ends exactly in its place');
    assert.deepEqual(r.top, r.bodice, 'the top stays still');
    assert.equal(r.glows, 0);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("(D39) a picture shows the outfit worn, on its mannequin, whatever the stage shows: apart, without the mannequin, or both", { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness({ reducedMotion: 'reduce' });
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl; const uids = ['n-tee', 'n-mini', 'n-sleeves', 'n-midi'];
      const drafts = await window.capsule(uids); c.setOutfit(drafts); await c.whenReady();
      const o = { w: 200, h: 300, type: 'image/png' };
      const take = async () => ({ lookbook: c.renderShot({ yawDeg: 20, framing: { preset: 'full' } }, o), history: await c.snapshot('front'), listing: c.renderPieces(drafts, ['n-sleeves'], { size: 200, supersample: 1, type: 'image/png' }).url, option: c.renderLookShots(drafts, [{ yawDeg: 0, framing: { preset: 'full' } }], o)[0] });
      await take(); const worn = await take(); const other = [];
      const at = () => ({ pos: window.state().pos, body: c._three.mannequin.visible, y: c._three.mannequin.parent.position.y, glows: window.state().glows, apart: c.apart, shown: c.figureShown });
      for (const [what, apart, figure] of [['apart', true, true], ['apart, no mannequin', true, false], ['no mannequin', false, false]]) {
        c.showFigure(figure); await c.explodeLook(apart, { figure: true }); const before = at(); const now = await take();
        other.push({ what, same: Object.keys(worn).filter((k) => now[k] !== worn[k]), before, after: at() });
      }
      return { drawn: Object.values(worn).every((x) => typeof x === 'string' && x.length > 2000), other };
    });
    assert.ok(r.drawn);
    for (const x of r.other) { assert.deepEqual(x.same, [], `${x.what}: these pictures changed`); assert.deepEqual(x.after, x.before, `${x.what}: the stage goes on as it was`); }
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test("(D39) Pieces apart on the mannequin: what zips on slides off it, the top and the base stay, and it can be taken away", { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness({ reducedMotion: 'reduce' });
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      const { draftOutfit } = await import('/js/garments/index.js');
      const face = { side1: { fabric: 'wool-crepe', colour: 'ink' }, side2: { fabric: 'wool-crepe', colour: 'ink' } };
      const m = (kind, cut) => ({ kind, cut, drape: 'medium', fit: { mode: 'measure' }, detachable: kind === 'bodice' || kind === 'sleeve' });
      const uids = ['pc-top', 'pc-sleeve', 'pc-base', 'pc-length'];
      const o = draftOutfit([m('bodice', { shoulder: { style: 'set' } }), m('sleeve', { sleeve: { length: 'wrist', profile: 'bell' } }), m('skirt-base', {}), m('skirt-length', { skirt: { length: 'floor', silhouette: 'a-line' } })], { measurements: { height: 168, bust: 88, waist: 68, hip: 96, hipDepth: 20, upperArm: 28 }, fabric: false });
      if (!o.ok) throw new Error(o.reason);
      const drafts = o.drafts.map((d, i) => ({ ...d, uid: uids[i], faces: face }));
      c.setOutfit(drafts); await c.whenReady();
      const cloth = (uid) => window.cloth().find((x) => x.userData.uid === uid);
      const pos = () => Object.fromEntries(uids.map((u) => [u, cloth(u).position.toArray()]));
      const body = c._three.mannequin; const figure = () => body.parent; // (the clothes stand in the same group)
      const seen = () => ({ pos: pos(), body: body.visible, y: figure().position.y, shown: c.figureShown, apart: c.apart });
      const at = {};
      at.worn = seen();
      at.tags = (await c.explodeLook(true, { figure: true })).map((x) => x.uid).sort();
      at.on = seen();
      c.setOutfit(drafts.map((d) => ({ ...d, faces: { side1: { ...face.side1, colour: 'camel' }, side2: face.side2 } }))); at.recoloured = seen();
      c.showFigure(false); await c.explodeLook(true, { figure: true }); at.off = seen();
      await c.explodeLook(false); at.together = seen();
      c.showFigure(true); at.back = seen();
      await c.explodeLook(true, { figure: true }); await c.explodeLook(false); at.end = seen();
      return at;
    });
    const went = (s, uid) => Math.hypot(...s.pos[uid].map((v, i) => v - r.worn.pos[uid][i]));
    assert.deepEqual(r.tags, ['pc-base', 'pc-length', 'pc-sleeve', 'pc-top']);
    assert.ok(r.on.body && r.on.apart, 'the mannequin stays while the pieces come off it');
    assert.equal(went(r.on, 'pc-top'), 0, 'the top stays on'); assert.equal(went(r.on, 'pc-base'), 0, 'so does the base');
    assert.ok(went(r.on, 'pc-sleeve') > 14 && went(r.on, 'pc-length') > 12, `the sleeves and the length are off (${went(r.on, 'pc-sleeve')}, ${went(r.on, 'pc-length')} cm)`);
    assert.ok(r.on.y > r.worn.y + 3, 'a long hem stops at the floor: the mannequin stands higher');
    assert.deepEqual([r.recoloured.pos, r.recoloured.y, r.recoloured.body], [r.on.pos, r.on.y, true], 'a new colour leaves them apart as they were');
    assert.ok(!r.off.body && r.off.apart && r.off.y === r.worn.y, 'without the mannequin, back on the floor');
    assert.ok(went(r.off, 'pc-top') > 3 && went(r.off, 'pc-sleeve') < 8, 'and every piece moves a little');
    assert.ok(!r.together.body && !r.together.apart && !r.together.shown, 'together, still without it');
    assert.deepEqual(r.together.pos, r.worn.pos);
    assert.ok(r.back.body && r.back.shown);
    assert.deepEqual(r.end, r.worn, 'and everything back exactly');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
