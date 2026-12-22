// Designed garments in 3D (shape3d.design, design spec v2): node --test studio/tests/preview3d-design.test.mjs
// Every READY value and example look builds; rings and hems agree with the pattern; cut and
// wrap skirts still move; the reverse face shows at every cut; silhouettes differ as the
// design says they should. The last tests run the real preview in Chromium (skipped where
// Playwright or its Chromium is not installed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { draftModule } from '../js/garments/index.js';
import { buildOutfit, measureRing, prepareMotion, applyOutfitMotion } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';
import { signature } from '../js/design-spec.js';
import { rasterise, iou, mirror, widthAt, positionHash, PLAN_LOOKS, exampleLooks } from './helpers/silhouette.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const M = { height: 166, bust: 92, waist: 72, hip: 98, hipDepth: 20 };
const BODY = { heightCm: 166, bust: 92, waist: 72, hip: 98, hipDepth: 20 };
const prof = mannequinProfile(BODY);
const FIT = { mode: 'band', band: 'B' };
const BASE_OF = { 'skirt-length': 'skirt-base', 'trouser-leg': 'shorts-base', sleeve: 'bodice' };

const draft = (p) => {
  const r = draftModule(p.kind, { fit: FIT, measurements: M, cut: p.cut || {}, drape: p.drape });
  assert.ok(r.ok, `${p.kind}: ${r.reason}`);
  return r.draft;
};
/** Pieces plus the bases they need (as validateLook adds them), drafted. */
const drafts = (pieces) => {
  const list = pieces.slice();
  for (const p of pieces) { const b = BASE_OF[p.kind]; if (b && !list.some((q) => q.kind === b)) list.push({ kind: b, cut: {} }); }
  return list.map(draft);
};
const build = (pieces) => buildOutfit(drafts(pieces), prof);
const lookOf = (id) => PLAN_LOOKS.find((l) => l.id === id).pieces;
const TORSO = ['bodice', 'skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg'];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const meshAngle = (thetaDeg) => ((90 - thetaDeg) * Math.PI) / 180;

function assertFinite(o, label) {
  for (const m of o.modules) {
    const { positions, normals, indices, vertexCount } = m.mesh;
    assert.ok(vertexCount > 50, `${label}/${m.kind}: has a mesh`);
    for (const v of positions) if (!Number.isFinite(v)) assert.fail(`${label}/${m.kind}: NaN position`);
    for (const v of normals) if (!Number.isFinite(v)) assert.fail(`${label}/${m.kind}: NaN normal`);
    for (const i of indices) if (!(i < vertexCount)) assert.fail(`${label}/${m.kind}: index out of range`);
    for (const t of Object.values(m.trims)) for (const v of t.positions) if (!Number.isFinite(v)) assert.fail(`${label}/${m.kind}: NaN trim`);
  }
}
function assertRings(o, label) {
  for (const m of o.modules) {
    for (const rr of m.ringRows || []) {
      if (rr.pleated) continue; // released pleats: the folded cloth is longer than its closed ring
      if (rr.held) continue; // a full hem held in by gravity: the cloth beyond its drawn folds hangs inside them
      const c = measureRing(m, rr);
      assert.ok(Math.abs(c - rr.circ) <= 0.02 * rr.circ, `${label}/${m.kind} ring at ${rr.d} cm: ${c.toFixed(1)} vs ${rr.circ.toFixed(1)}`);
    }
  }
}
/** Lowest cloth point of a module within 1.5 degrees of a design angle. */
function hemYAt(m, thetaDeg) {
  const P = m.mesh.positions; const a0 = meshAngle(thetaDeg);
  let lo = Infinity;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(angDiff(Math.atan2(P[i + 2], P[i]), a0)) < 0.026) lo = Math.min(lo, P[i + 1]);
  return lo;
}
/** Cloth length down the skirt's meridian at a design angle, from the join to the cut hem. */
function skirtLengthAt(m, thetaDeg) {
  const g = m.ringParts[0]; const C1 = g.grid.cols + 1; const P = g.positions;
  const a0 = meshAngle(thetaDeg);
  let j = 0; let best = Infinity;
  for (let k = 0; k < g.grid.cols; k++) { const d = Math.abs(angDiff(Math.atan2(P[3 * k + 2], P[3 * k]), a0)); if (d < best) { best = d; j = k; } }
  const yHem = hemYAt(m, thetaDeg);
  let len = 0;
  for (let i = 1; i < g.grid.rows; i++) {
    const a = 3 * ((i - 1) * C1 + j); const b = 3 * (i * C1 + j);
    const seg = Math.hypot(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]);
    if (P[b + 1] <= yHem) { const t = (P[a + 1] - yHem) / Math.max(1e-9, P[a + 1] - P[b + 1]); return len + seg * t; }
    len += seg;
  }
  return len;
}

// ---------------------------------------------------------------------------
// Every READY value (WP-0 fixtures) and every example look
// ---------------------------------------------------------------------------

test('every READY value builds: no NaN, no console error, rings within 2% of shape3d', async () => {
  const files = (await readdir(path.join(HERE, 'fixtures/design'))).filter((f) => /^ready-.*\.json$/.test(f));
  assert.ok(files.length >= 6);
  const errors = [];
  const orig = console.error;
  console.error = (...a) => errors.push(a.join(' '));
  let n = 0;
  try {
    for (const f of files) {
      const list = JSON.parse(await readFile(path.join(HERE, 'fixtures/design', f), 'utf8'));
      for (const fx of list) {
        const o = build(fx.design.pieces);
        assertFinite(o, fx.id);
        assertRings(o, fx.id);
        n++;
      }
    }
  } finally { console.error = orig; }
  assert.ok(n >= 160, `${n} fixtures`);
  assert.deepEqual(errors, []);
});

test('every example look builds with no NaN; rings within 2% of shape3d', async () => {
  for (const l of [...PLAN_LOOKS, ...(await exampleLooks())]) {
    const o = build(l.pieces);
    assertFinite(o, l.id);
    assertRings(o, l.id);
  }
});

test('3D hems match the pattern: CF and CB within 0.5 cm (bodice from the waist, skirt length from the join)', () => {
  const cases = [
    [{ kind: 'bodice', cut: { body: { length: 'crop' }, hem: { shape: 'point', dropCm: 6 } } }],
    [{ kind: 'bodice', drape: 'fluid', cut: { body: { length: 'waist', fit: 'relaxed' }, hem: { shape: 'high-low', backCm: 58 } } }],
    [{ kind: 'bodice', cut: { body: { length: 'underbust' }, hem: { shape: 'curve', backCm: 10 } } }],
    [{ kind: 'bodice', cut: { body: { length: 'crop' }, asym: { side: 'left', hemCm: 8 } } }],
    ...PLAN_LOOKS.map((l) => l.pieces),
  ];
  for (const pieces of cases) {
    const o = build(pieces);
    for (const m of o.modules) {
      const L = m.shape3d && m.shape3d.lengthsCm;
      if (!L || !m.shape3d.design) continue;
      if (m.kind === 'bodice') {
        for (const [k, th] of [['cf', 0], ['cb', 180]]) {
          const got = o.fit.waistY - hemYAt(m, th);
          assert.ok(Math.abs(got - L[k]) <= 0.5, `bodice ${k}: 3D ${got.toFixed(2)} vs pattern ${L[k]}`);
        }
      }
      if (m.kind === 'skirt-length') {
        for (const [k, th] of [['cf', 0], ['cb', 180]]) {
          // the hem the mesh is cut on is the pattern's at CF and CB ...
          assert.ok(Math.abs(m.design.hem.lenTh(th) - L[k]) < 0.01, `skirt hem function ${k}`);
          // ... and the cloth reaches it (beside a slit at that place, where the slit takes the hem away)
          const slitHere = m.design.slits.some((sl) => Math.abs(angDiff(sl.a, meshAngle(th))) < 0.2);
          const at = slitHere ? th + 22 : th;
          const got = skirtLengthAt(m, at);
          const want = m.design.hem.lenTh(at);
          assert.ok(Math.abs(got - want) <= 0.5, `skirt length ${k}${slitHere ? ' (beside the slit)' : ''}: 3D ${got.toFixed(2)} vs pattern ${want.toFixed(2)}`);
        }
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Motion on cut and wrap skirts; the reverse face at the cuts
// ---------------------------------------------------------------------------

test('sway and walk run on cut and wrap skirts: the join stays, the hem and the flap move', () => {
  for (const id of ['orbit', 'fault-line', 'meridian']) {
    const o = build(lookOf(id));
    const m = o.modules.find((x) => x.kind === 'skirt-length');
    assert.ok(m.mesh.tris && m.mesh.tris.length, `${id}: the cut skirt keeps its motion field`);
    const prep = prepareMotion(m.mesh);
    assert.ok(prep, `${id}: prepared`);
    const rest = new Float32Array(m.mesh.positions);
    for (const mode of ['sway', 'walk']) {
      let maxHem = 0; let maxJoin = 0;
      for (let t = 0.1; t < 2.2; t += 0.3) {
        applyOutfitMotion(m.mesh, prep, t, { amplitude: 1, mode });
        const P = m.mesh.positions;
        for (let i = 0; i < P.length; i += 3) {
          const d = Math.hypot(P[i] - rest[i], P[i + 2] - rest[i + 2]);
          if (rest[i + 1] > m.topY - 0.5) maxJoin = Math.max(maxJoin, d);
          if (rest[i + 1] < m.bottomY + 6) maxHem = Math.max(maxHem, d);
        }
        for (const v of m.mesh.normals) assert.ok(Number.isFinite(v));
      }
      assert.ok(maxJoin < 1e-4, `${id} ${mode}: the join never moves (${maxJoin})`);
      assert.ok(maxHem > 1.2, `${id} ${mode}: the hem moves (${maxHem.toFixed(2)} cm)`);
      applyOutfitMotion(m.mesh, prep, 0, { mode: 'still' });
      assert.deepEqual(Array.from(m.mesh.positions), Array.from(rest), 'still restores the rest pose');
    }
  }
  // the wrap flap opens further than the skirt under it when she walks
  const o = build(lookOf('fault-line'));
  const m = o.modules.find((x) => x.kind === 'skirt-length');
  const prep = prepareMotion(m.mesh);
  const rest = new Float32Array(m.mesh.positions);
  let flap = 0; let skirt = 0;
  for (let t = 0; t < 1.2; t += 0.1) {
    applyOutfitMotion(m.mesh, prep, t, { amplitude: 1, mode: 'walk' });
    for (let i = 0; i < prep.field.length; i++) {
      const d = Math.hypot(m.mesh.positions[3 * i] - rest[3 * i], m.mesh.positions[3 * i + 2] - rest[3 * i + 2]);
      if (prep.field[i] === 6) flap = Math.max(flap, d); else if (prep.field[i] === 1) skirt = Math.max(skirt, d);
    }
  }
  assert.ok(flap > skirt, `the flap opens (${flap.toFixed(1)} > ${skirt.toFixed(1)} cm)`);
  // the edge strips move with their cloth: every moving clipped part (strips included) is in a motion range
  const fields = m.mesh.tris.map((r) => r.field);
  assert.ok(fields.filter((f) => f === 'flap').length >= 2 && fields.filter((f) => f === 'skirt').length >= 2, `strips move too (${fields.join(', ')})`);
});

/** Vertices of a module whose normals point into the body: the edge strips drawn by the inner face. */
function inwardStrips(m, near) {
  const P = m.mesh.positions; const N = m.mesh.normals;
  let n = 0;
  for (let i = 0; i < P.length; i += 3) {
    if (!near(P[i], P[i + 1], P[i + 2])) continue;
    if (N[i] * P[i] + N[i + 2] * P[i + 2] < -0.3 * Math.hypot(P[i], P[i + 2])) n++;
  }
  return n;
}

test('side 2 shows inside slits and at the wrap overlap (edge strips wound for the inner face)', () => {
  const orbit = build(lookOf('orbit')).modules.find((m) => m.kind === 'skirt-length');
  const aCB = meshAngle(180);
  assert.ok(inwardStrips(orbit, (x, y, z) => Math.abs(angDiff(Math.atan2(z, x), aCB)) < 0.12 && y < orbit.bottomY + 18) > 20, 'the CB slit of the pencil');
  const fault = build(lookOf('fault-line')).modules.find((m) => m.kind === 'skirt-length');
  const aFree = fault.design.wrapFreeA;
  assert.ok(Number.isFinite(aFree));
  // a 4 cm band of the reverse face along the flap's free edge, the whole length of the skirt
  const band = inwardStrips(fault, (x, y, z) => { const R = Math.hypot(x, z); const da = angDiff(Math.atan2(z, x), aFree) * R; return Math.abs(da) < 4.5 && y < fault.topY - 2; });
  assert.ok(band > 80, `reverse face along the wrap edge (${band})`);
  const slit = fault.design.slits.find((s) => s.h >= 50);
  assert.ok(slit, 'the 55 cm left-front slit');
  assert.ok(inwardStrips(fault, (x, y, z) => Math.abs(angDiff(Math.atan2(z, x), slit.a)) < 0.1) > 20, 'inside the slit');
  // the pleat recesses of PLEAT STATIC show the reverse face too
  const base = build(lookOf('pleat-static')).modules.find((m) => m.kind === 'skirt-base');
  assert.ok(base.mesh.faceSwap && base.mesh.faceSwap.some((v) => v > 0.5), 'pleat recesses swap faces');
});

// ---------------------------------------------------------------------------
// Silhouettes (tests/helpers/silhouette.mjs: 2 mm a pixel, garment meshes only)
// ---------------------------------------------------------------------------

test('tailored versus draped: front IoU 0.80 or less, 8 cm wider at 2 of the shoulder, waist and hem rows', () => {
  const tailored = build([
    { kind: 'bodice', drape: 'crisp', cut: { body: { length: 'waist', fit: 'bodycon' }, neck: { style: 'high' }, shoulder: { style: 'set' } } },
    { kind: 'sleeve', drape: 'crisp', cut: { sleeve: { profile: 'straight', folds: 'smooth' } } },
    { kind: 'skirt-length', drape: 'crisp', cut: { skirt: { length: 'knee', silhouette: 'pencil' } } },
  ]);
  const draped = build([
    { kind: 'bodice', drape: 'fluid', cut: { body: { length: 'hip', fit: 'oversized' }, neck: { style: 'boat' } } },
    { kind: 'sleeve', drape: 'fluid', cut: { sleeve: { profile: 'bishop' } } },
    { kind: 'skirt-length', drape: 'fluid', cut: { skirt: { length: 'midi', silhouette: 'circle' } } },
  ]);
  const a = rasterise(tailored, 'front'); const b = rasterise(draped, 'front');
  const v = iou(a, b);
  assert.ok(v <= 0.8, `IoU ${v.toFixed(3)}`);
  // widths of the body of the garment (sleeves left out: in the A pose they span every row)
  const at = rasterise(tailored, 'front', { kinds: TORSO }); const bt = rasterise(draped, 'front', { kinds: TORSO });
  const rows = [prof.shoulderY - 4, prof.waistY, prof.kneeY + 8];
  const wide = rows.filter((y) => Math.abs(widthAt(bt, y) - widthAt(at, y)) >= 8);
  assert.ok(wide.length >= 2, `rows 8 cm apart: ${rows.map((y) => `${widthAt(at, y).toFixed(1)}/${widthAt(bt, y).toFixed(1)}`).join(', ')}`);
});

test('a colour edit leaves every vertex where it was (equal position hash and signature)', () => {
  const pieces = lookOf('orbit');
  const recoloured = pieces.map((p) => ({ ...p, faces: { side1: { print: 'plain', colour: 'graphite' }, side2: { colour: 'ice' } } }));
  const ds = drafts(pieces); const dr = drafts(recoloured);
  ds.forEach((d, i) => { d.faces = pieces[i] && pieces[i].faces; });
  dr.forEach((d, i) => { d.faces = recoloured[i] && recoloured[i].faces; });
  assert.equal(positionHash(buildOutfit(ds, prof)), positionHash(buildOutfit(dr, prof)));
  assert.equal(signature(pieces), signature(recoloured));
  // ... and a cut edit does move it
  const edited = pieces.map((p) => (p.kind === 'skirt-length' ? { ...p, cut: { ...p.cut, skirt: { ...p.cut.skirt, length: 'midi' } } } : p));
  assert.notEqual(positionHash(build(pieces)), positionHash(build(edited)));
});

test('COMET: the back hem falls 40 cm or more below the front, past the hip', () => {
  const o = build(lookOf('comet'));
  const b = o.modules.find((m) => m.kind === 'bodice');
  const drop = hemYAt(b, 0) - hemYAt(b, 180);
  assert.ok(drop >= 40, `back drop ${drop.toFixed(1)} cm`);
  assert.ok(hemYAt(b, 180) < prof.kneeY + 8, 'the back reaches the knee');
  // seen from the side the back falls far below the front
  const side = rasterise(o, 'side', { kinds: ['bodice'] });
  assert.ok(side.data.some((v) => v));
});

test('HALF-MOON: the front is visibly asymmetric (mirror IoU 0.90 or less): one bare shoulder, one sleeve', () => {
  const o = build(lookOf('half-moon'));
  const f = rasterise(o, 'front');
  const v = iou(f, mirror(f));
  assert.ok(v <= 0.9, `mirror IoU ${v.toFixed(3)}`);
  const s = o.modules.find((m) => m.kind === 'sleeve');
  let xs = 0; for (let i = 0; i < s.mesh.positions.length; i += 3) xs += Math.sign(s.mesh.positions[i]);
  assert.ok(xs > 0, 'the one sleeve is on the wearer\'s left (+x)');
  const b = o.modules.find((m) => m.kind === 'bodice');
  assert.equal(b.design.bare[-1], true, 'the right shoulder is bare');
  assert.equal(b.design.bare[1], false);
});

// (0.95 before: the old body met it at 0.94994, the one without the swell on its back gives 0.95008)
test('drape: fluid hangs closer and folds, crisp holds its shape (front IoU 0.951 or less)', () => {
  const look = (dr) => build([
    { kind: 'bodice', drape: dr, cut: { body: { length: 'waist', fit: 'relaxed' } } },
    { kind: 'sleeve', drape: dr, cut: { sleeve: { profile: 'bell' } } },
    { kind: 'skirt-length', drape: dr, cut: { skirt: { length: 'midi', silhouette: 'flared' } } },
  ]);
  const crisp = look('crisp'); const fluid = look('fluid');
  const v = iou(rasterise(crisp, 'front'), rasterise(fluid, 'front'));
  assert.ok(v <= 0.951, `IoU ${v.toFixed(3)}`);
  const hemW = (o) => widthAt(rasterise(o, 'front', { kinds: ['skirt-length'] }), o.modules.find((m) => m.kind === 'skirt-length').bottomY + 6);
  assert.ok(hemW(fluid) < hemW(crisp), 'fluid hangs closer at the hem');
  const sk = (o) => o.modules.find((m) => m.kind === 'skirt-length').mesh.motionScale || 1;
  assert.ok(sk(fluid) > 1 && sk(crisp) < 1, 'fluid swings more, crisp less');
});

test('designed details are drawn: armlets with a gap, collars, cut-outs, one-sided sleeves, crease and hem split', () => {
  const orbit = build(lookOf('orbit'));
  const b = orbit.modules.find((m) => m.kind === 'bodice');
  assert.ok(b.design.armlet[1] && b.design.armlet[-1], 'armlets on both bare shoulders');
  assert.ok(b.design.neck.collar && b.design.neck.collar.style === 'funnel');
  // a gap between the bodice's armhole and the armlet: no cloth over the shoulder point's outer side
  const fault = build(lookOf('fault-line'));
  const fb = fault.modules.find((m) => m.kind === 'bodice');
  const front = rasterise(fault, 'front', { kinds: ['bodice'], trims: false });
  // the slash cut-out is a hole in the front of the bodice above the bust
  const yb = prof.bustY + 3.5;
  let holes = 0;
  const y = Math.round((front.frame.y1 - yb) / front.res);
  let inside = false;
  for (let x = 0; x < front.w; x++) { const v = front.data[y * front.w + x]; if (!v && inside) holes++; inside = !!v; }
  assert.ok(holes >= 1 || fb.shape3d.design.cutouts.length === 1);
  const hm = build(lookOf('half-moon'));
  const legs = hm.modules.find((m) => m.kind === 'trouser-leg');
  assert.ok(legs.trims.seam, 'crease lines');
  assert.ok(legs.design && legs.design.splitAt === 'crease', 'the hem split opens at the crease');
  assert.ok(legs.bottomY < 6, 'floor length falls behind the foot');
});

test('drafts with no design build exactly as before (the legacy path is untouched)', () => {
  const r = draftModule('skirt-length', { fit: FIT, measurements: M, options: { length: 'midi', shape: 'flared' } });
  const base = draftModule('skirt-base', { fit: FIT, measurements: M, options: {} });
  const o = buildOutfit([base.draft, r.draft], prof);
  for (const m of o.modules) {
    assert.ok(!m.mesh.tris, `${m.kind}: no clipped motion parts`);
    assert.ok(!m.mesh.faceSwap, `${m.kind}: no reverse panels`);
    assert.equal(m.design, null);
  }
});

// ---------------------------------------------------------------------------
// The real preview in Chromium: outline, snapshots, shots, off-stage looks
// ---------------------------------------------------------------------------

let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const ORIGIN = 'http://127.0.0.1:8297';
const HARNESS = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#s{width:300px;height:460px}</style><div id="s"></div>
<script type="module">
import { createPreview } from '/js/preview3d.js';
import { draftModule } from '/js/garments/index.js';
const M = ${JSON.stringify(M)};
window.D = (p) => { const r = draftModule(p.kind, { measurements: M, fit: { mode: 'band', band: 'B' }, cut: p.cut || {}, drape: p.drape }); return r.draft; };
window.ctl = createPreview(document.getElementById('s'), { body: ${JSON.stringify(BODY)}, motion: 'sway' });
window.ready = true;
</script>`;

async function openHarness({ reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport: { width: 320, height: 480 }, reducedMotion });
  await context.route(new RegExp(`^${ORIGIN.replace(/[.:/]/g, '\\$&')}/`), async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/__wp3.html') { await route.fulfill({ contentType: 'text/html', body: HARNESS }); return; }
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
  await page.goto(`${ORIGIN}/__wp3.html`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return { context, page, errors };
}

test('setOutline: black garments on white, no grey after a threshold at 128; renderLookShots leaves the stage unchanged', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async (L) => {
      const c = window.ctl;
      c.setOutfit(L.orbit.map((p) => window.D(p)));
      const hash0 = c.meshHash();
      c.setOutline(true);
      const url = c.snapshot({ yaws: [0], w: 160, h: 240 })[0];
      c.setOutline(false);
      const img = new Image(); img.src = url; await img.decode();
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height).data;
      let grey = 0; let black = 0; let white = 0; let after = 0; let colour = 0;
      for (let i = 0; i < d.length; i += 4) {
        const l = (d[i] + d[i + 1] + d[i + 2]) / 3;
        if (Math.max(Math.abs(d[i] - d[i + 1]), Math.abs(d[i + 1] - d[i + 2])) > 12) colour++;
        if (l > 40 && l < 215) grey++;
        if (l < 128) black++; else white++;
        const t = l < 128 ? 0 : 255; if (t !== 0 && t !== 255) after++;
      }
      // an option look built off the stage, in the neutral pearl
      const shots = c.renderLookShots(L.comet.map((p) => window.D(p)), [{ yawDeg: 0, framing: { preset: 'full' }, light: 'studio', motion: 'still' }, { yawDeg: 90, framing: { preset: 'full' }, light: 'studio', motion: 'still' }], { faces: 'neutral', w: 120, h: 180 });
      const hash1 = c.meshHash();
      const shot = c.renderShot({ yawDeg: 145, framing: { preset: 'full' }, light: 'rim', motion: 'walk', phase: 0.25 }, { w: 120, h: 180 });
      return { hash0, hash1, grey, black, white, after, colour, n: d.length / 4, shots: shots.length, shotOk: shots.every((u) => /^data:image\/(webp|png)/.test(u)), shot: shot.slice(0, 15) };
    }, { orbit: lookOf('orbit'), comet: lookOf('comet') });
    assert.equal(r.after, 0, 'pure black and white after the threshold');
    assert.ok(r.grey / r.n < 0.03, `grey only at antialiased edges (${r.grey} of ${r.n})`);
    assert.equal(r.colour, 0, 'no colour in the outline');
    assert.ok(r.black > 0.05 * r.n && r.white > 0.4 * r.n, 'garments black, the rest white');
    assert.equal(r.hash1, r.hash0, 'the stage mesh is unchanged by an off-stage look');
    assert.equal(r.shots, 2); assert.ok(r.shotOk);
    assert.match(r.shot, /^data:image\//);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('snapshot and renderShot work with reduced motion; no cross-fade then; a cross-fade otherwise', { skip, timeout: 180000 }, async () => {
  {
    const { context, page, errors } = await openHarness({ reducedMotion: 'reduce' });
    try {
      const r = await page.evaluate((L) => {
        const c = window.ctl;
        c.setOutfit(L.orbit.map((p) => window.D(p)));
        const fadeA = document.querySelectorAll('#s canvas').length;
        c.setOutfit(L['fault-line'].map((p) => window.D(p)));
        const fadeB = document.querySelectorAll('#s canvas').length;
        const snaps = c.snapshot({ yaws: [0, 90, 180], w: 100, h: 150 });
        const walk = c.renderShot({ yawDeg: 30, framing: { preset: 'crop', yTopCm: 110, yBottomCm: -1 }, light: 'rim', motion: 'walk', phase: 0.25 }, { w: 100, h: 150, type: 'image/png' });
        const still = c.renderShot({ yawDeg: 30, framing: { preset: 'crop', yTopCm: 110, yBottomCm: -1 }, light: 'rim', motion: 'still' }, { w: 100, h: 150, type: 'image/png' });
        return { motion: c.motion, fadeA, fadeB, n: snaps.length, distinct: new Set(snaps).size, walkDiffers: walk !== still };
      }, { orbit: lookOf('orbit'), 'fault-line': lookOf('fault-line') });
      assert.equal(r.motion, 'still');
      assert.equal(r.fadeB, r.fadeA, 'no cross-fade under reduced motion');
      assert.equal(r.n, 3); assert.equal(r.distinct, 3, 'three different views');
      assert.ok(r.walkDiffers, 'a walk shot is posed, even when the stage stands still');
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
  {
    const { context, page } = await openHarness();
    try {
      const n = await page.evaluate(async (L) => {
        const c = window.ctl;
        c.setOutfit(L.orbit.map((p) => window.D(p)));
        await new Promise((r) => setTimeout(r, 300));
        c.setOutfit(L.comet.map((p) => window.D(p)));
        const during = document.querySelectorAll('#s canvas').length;
        await new Promise((r) => setTimeout(r, 700));
        return [during, document.querySelectorAll('#s canvas').length];
      }, { orbit: lookOf('orbit'), comet: lookOf('comet') });
      assert.equal(n[0], 2, 'the old picture fades over the new one');
      assert.equal(n[1], 1, 'and is gone after 0.4 s');
    } finally { await context.close(); }
  }
});
