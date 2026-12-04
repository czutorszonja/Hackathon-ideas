// The Lode geometry (BUILD §2, package 2A, contract C5): the one-shoulder bodice, the mini base with
// its split-ring wrap zip, piped flap, fixed clasp post and lip hem, and the procedural wrap on the
// curved zip, built on the display figure.
// hero.js imports display-figure.js (luxe stage, package 1A); without it these tests are skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import * as S from '../js/standard.js';
import { draftOutfit } from '../js/garments/index.js';
import { buildOutfit, registerBuilder, wornDrafts } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';

const hasFigure = existsSync(new URL('../js/display-figure.js', import.meta.url));
const skip = hasFigure ? false : 'display-figure.js (package 1A) is not in this tree yet';
const H = hasFigure ? await import('../js/hero.js') : null;

const fig = () => H.SAMPLE_FIGURE;
const meas = () => ({ bust: fig().bust, waist: fig().waist, hip: fig().hip, hipDepth: fig().hipDepth, height: fig().heightCm });
/** The Lode pieces as outfit modules: 'bodice', 'base', 'wrap' (wrap options: side, fullness, band). */
function lode(names, { side = 'left', baseSide = side, fullness = 'shallow', wrapBand = 'A', wrapZip } = {}) {
  const [bod, base, wrap] = H.LODE_DESIGN.pieces;
  const mods = {
    bodice: { kind: 'bodice', cut: bod.cut, drape: bod.drape, faces: bod.faces, reversible: false, fit: { mode: 'measure' } },
    base: { kind: 'skirt-base', cut: { ...base.cut, wrapZip: wrapZip || baseSide }, drape: base.drape, faces: base.faces, reversible: false, fit: { mode: 'band', band: 'A' } },
    wrap: { kind: 'wrap-extension', cut: { ...wrap.cut, gather: { side, fullness } }, drape: wrap.drape, faces: wrap.faces, fit: { mode: 'band', band: wrapBand } },
    length: { kind: 'skirt-length', fit: { mode: 'band', band: 'A' } },
  };
  const o = draftOutfit(names.map((n) => mods[n]), { measurements: meas(), fabric: false });
  assert.ok(o.ok, o.reason);
  return o.drafts;
}
let PROF = null;
const prof = () => (PROF = PROF || mannequinProfile(fig()));
const build = (drafts, display = 'luxe') => buildOutfit(drafts, prof(), { display });
const mod = (res, kind) => res.modules.find((m) => m.kind === kind);
const plen = (pl) => pl.reduce((t, p, i) => (i ? t + Math.hypot(p[0] - pl[i - 1][0], p[1] - pl[i - 1][1], p[2] - pl[i - 1][2]) : 0), 0);

/** Vertices of a mesh inside the body (the body's convex cross-section at each vertex height). */
function insideBody(fit, P) {
  let inside = 0; let minClear = Infinity;
  for (let v = 0; v < P.length / 3; v++) {
    const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    const poly = fit.polyAt(y); if (!poly) continue;
    const a = Math.atan2(z, x); let best = -1;
    for (let i = 0; i < poly.length; i++) {
      const A = poly[i]; const B = poly[(i + 1) % poly.length];
      const ex = B[0] - A[0]; const ey = B[1] - A[1];
      const den = Math.cos(a) * ey - Math.sin(a) * ex; if (Math.abs(den) < 1e-12) continue;
      const t = (A[0] * ey - A[1] * ex) / den; const u = (A[0] * Math.sin(a) - A[1] * Math.cos(a)) / den;
      if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t > best) best = t;
    }
    if (best > 0) { const c = Math.hypot(x, z) - best; minClear = Math.min(minClear, c); if (c < 0) inside++; }
  }
  return { inside, minClear };
}

test('Lode bodice: fits on the display figure; the strap covers the wearer\'s right shoulder (x < 0); clean edge band; one face', { skip }, () => {
  const res = build(lode(['bodice', 'base']));
  const b = mod(res, 'bodice');
  assert.equal(b.fit.status, 'fits', b.fit.message);
  const P = b.mesh.positions; const sy = res.fit.shoulderY;
  let strap = 0; let maxX = -Infinity; let top = -Infinity;
  for (let v = 0; v < P.length; v += 3) { top = Math.max(top, P[v + 1]); if (P[v + 1] > sy) { strap++; maxX = Math.max(maxX, P[v]); } }
  assert.ok(strap > 50 && top > sy + 3, `a strap over the shoulder (${strap} vertices above the shoulder line, top ${top.toFixed(1)})`);
  assert.ok(maxX < 0, `every strap vertex on the wearer's right (largest x ${maxX.toFixed(2)})`);
  // the wearer's left underarm is bare: nothing above the armpit + 8 cm on that side
  let leftHigh = 0; for (let v = 0; v < P.length; v += 3) if (P[v] > 3 && P[v + 1] > res.fit.armpitY + 8) leftHigh++;
  assert.equal(leftHigh, 0);
  // the clean neckline is drawn as the edge band (group 1), not a contrast strip
  assert.ok(b.mesh.groups && b.mesh.groups.some((g) => g.materialIndex === 1 && g.count > 0));
  assert.equal(b.reversible, false);
  assert.equal(mod(res, 'skirt-base').reversible, false);
  // the waist lap: the bodice's hem at waist - 4.5, over the base's waistband, with no shelf
  assert.ok(Math.abs(b.bottomY - (res.fit.waistY - 4.5)) < 0.6, `bodice hem ${b.bottomY.toFixed(2)}`);
});

test('Lode mini base: the split-ring wrap zip is the standard length, with equal halves; the post is fixed 2 cm or more above the low point', { skip }, () => {
  for (const side of ['left', 'right']) {
    const res = build(lode(['bodice', 'base'], { side }));
    const sb = mod(res, 'skirt-base');
    const jr = sb.joinRings['wrap-zip'];
    assert.ok(jr && jr.front && jr.back, 'joinRings["wrap-zip"] has front and back halves');
    const f = plen(jr.front); const bk = plen(jr.back);
    const std = S.joinCircumference('wrap-zip', 'A');
    assert.ok(Math.abs(f + bk - std) <= 0.5, `${side}: ring ${(f + bk).toFixed(2)} cm, standard ${std} cm`);
    assert.ok(Math.abs(f - bk) <= 0.3, `${side}: halves ${f.toFixed(2)} / ${bk.toFixed(2)} cm`);
    // both halves start at the low point and meet at the high point
    assert.deepEqual(jr.front[0], jr.back[0]);
    assert.deepEqual(jr.front[jr.front.length - 1], jr.back[jr.back.length - 1]);
    const low = jr.front[0]; const high = jr.front[jr.front.length - 1];
    assert.ok(high[1] - low[1] > 10, 'the high point is well above the low point');
    // the low point on the gather hip (x > 0 is the wearer's left), in front of the side seam
    assert.ok(side === 'left' ? low[0] > 10 : low[0] < -10, `${side}: low point x ${low[0].toFixed(1)}`);
    assert.ok(low[2] > 0, 'the low point is in front of the side seam');
    // anchors C5 and the fixed post
    const ids = (sb.anchors || []).map((a) => a.id);
    assert.deepEqual(ids, ['wrap-zip-low', 'clasp-post']);
    for (const a of sb.anchors) { assert.equal(a.point.length, 3); assert.equal(a.normal.length, 3); }
    const wz = sb.wrapZip;
    assert.ok(wz.post.p[1] - wz.ring[0].cloth[1] >= 2, `post ${(wz.post.p[1] - wz.ring[0].cloth[1]).toFixed(2)} cm above the low point`);
    // the Vein clasp (mirror metal) ends the seam; shown exploded: plate under, plaque over
    assert.ok(sb.trims.clasp && sb.trims.clasp.positions.length > 0, 'the clasp is drawn (it stays in the luxe display)');
    assert.deepEqual(sb.explode.parts.map((p) => [p.id, p.layer]), [['plate', 0], ['plaque', 3]]);
    // the plaque is the final 5.5 x 3.5 cm size (within 0.4 cm)
    const pl = sb.explode.parts[1].positions; const n = sb.explode.normal; const o = sb.explode.origin;
    const up = [0, 1, 0]; const ux = [up[1] * n[2] - up[2] * n[1], up[2] * n[0] - up[0] * n[2], up[0] * n[1] - up[1] * n[0]];
    const ul = Math.hypot(...ux); const U = ux.map((c) => c / ul);
    const V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]];
    let u0 = Infinity; let u1 = -Infinity; let v0 = Infinity; let v1 = -Infinity;
    for (let i = 0; i < pl.length; i += 3) { const d = [pl[i] - o[0], pl[i + 1] - o[1], pl[i + 2] - o[2]]; const u = d[0] * U[0] + d[1] * U[1] + d[2] * U[2]; const v = d[0] * V[0] + d[1] * V[1] + d[2] * V[2]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    assert.ok(Math.abs(u1 - u0 - 5.5) <= 0.4 && Math.abs(Math.abs(v1 - v0) - 3.5) <= 0.4, `plaque ${(u1 - u0).toFixed(2)} x ${Math.abs(v1 - v0).toFixed(2)} cm`);
  }
});

test('Lode mini base: no vertex inside the body; the lip hem at least 6 cm below the crotch; luxe and workshop surfaces identical', { skip }, () => {
  const drafts = lode(['bodice', 'base']);
  const lux = build(drafts, 'luxe'); const ws = build(drafts, 'workshop');
  const a = mod(lux, 'skirt-base'); const b = mod(ws, 'skirt-base');
  const ins = insideBody(lux.fit, a.mesh.positions);
  assert.equal(ins.inside, 0, `smallest clearance ${ins.minClear.toFixed(3)} cm`);
  assert.ok(lux.fit.crotchY - a.bottomY >= 6, `hem ${a.bottomY.toFixed(1)}, crotch ${lux.fit.crotchY.toFixed(1)}`);
  assert.equal(a.mesh.positions.length, b.mesh.positions.length);
  let mx = 0; for (let i = 0; i < a.mesh.positions.length; i++) mx = Math.max(mx, Math.abs(a.mesh.positions[i] - b.mesh.positions[i]));
  assert.ok(mx <= 0.01, `luxe and workshop bases differ by ${mx.toFixed(4)} cm`);
  // the lip: the base's hem ring sits below its 30 cm join (both lips run past the hem zip)
  assert.ok(a.joinRings['skirt-length'].y - a.bottomY > 3, 'the lip runs past the hem join');
});

test('the base mesh is unchanged by attaching the wrap, and by the bodice apart from hideCovered', { skip }, () => {
  for (const display of ['luxe', 'workshop']) {
    const mini = mod(build(lode(['bodice', 'base']), display), 'skirt-base');
    const withWrap = mod(build(lode(['bodice', 'base', 'wrap']), display), 'skirt-base');
    // attach: identical, every vertex, normal and triangle
    assert.deepEqual(Array.from(withWrap.mesh.positions), Array.from(mini.mesh.positions), `${display}: positions`);
    assert.deepEqual(Array.from(withWrap.mesh.normals), Array.from(mini.mesh.normals), `${display}: normals`);
    assert.deepEqual(Array.from(withWrap.mesh.indices), Array.from(mini.mesh.indices), `${display}: triangles`);
    // apart from hideCovered: the base's drawn triangles are its own parts' triangles, and the ones
    // left out all lie under the bodice (above its hem)
    const all = new Set(); const parts = [];
    { let vo = 0; for (const p of withWrap.parts) { for (let t = 0; t < p.indices.length; t += 3) { const k = `${p.indices[t] + vo},${p.indices[t + 1] + vo},${p.indices[t + 2] + vo}`; all.add(k); parts.push(k); } vo += p.positions.length / 3; } }
    const drawn = new Set(); for (let t = 0; t < withWrap.mesh.indices.length; t += 3) drawn.add(`${withWrap.mesh.indices[t]},${withWrap.mesh.indices[t + 1]},${withWrap.mesh.indices[t + 2]}`);
    for (const k of drawn) assert.ok(all.has(k), `${display}: triangle ${k} is the base's own`);
    const hem = mod(build(lode(['bodice', 'base', 'wrap']), display), 'bodice').bottomY;
    const P = withWrap.mesh.positions; let hidden = 0;
    for (const k of parts) if (!drawn.has(k)) { hidden++; for (const v of k.split(',').map(Number)) assert.ok(P[3 * v + 1] > hem, `${display}: a hidden face below the bodice's hem (${P[3 * v + 1].toFixed(2)})`); }
    assert.ok(hidden > 0, `${display}: the bodice covers the top of the waistband`);
  }
});

test('the procedural wrap hangs on the curved zip: simplified, edge band as group 1, equal drop, clear of the body and the base', { skip }, () => {
  const res = build(lode(['bodice', 'base', 'wrap']));
  const w = mod(res, 'wrap-extension');
  assert.ok(w, 'the wrap is drawn');
  assert.equal(w.rendering, 'simplified');
  assert.equal(mod(res, 'skirt-base').rendering, 'full');
  assert.equal(w.motion, null);
  assert.equal(w.reversible, true);
  assert.equal(w.fit.status, 'fits', w.fit.message);
  assert.deepEqual(res.unrendered, []);
  const g = w.mesh.groups;
  assert.ok(g && g.length === 2 && g[1].materialIndex === 1 && g[1].count > 0 && g[0].count > g[1].count, JSON.stringify(g));
  assert.equal(g[0].count + g[1].count, w.mesh.indices.length);
  const ins = insideBody(res.fit, w.mesh.positions);
  assert.equal(ins.inside, 0, `wrap: smallest clearance ${ins.minClear.toFixed(3)} cm`);
  // round the back (away from the lifted front pick-up) the hem is the drop below the zip (60 cm at 7 degrees)
  const gr = w.mesh.grids[0]; const C1 = gr.cols + 1; const P = w.mesh.positions;
  for (const j of [Math.round(gr.cols * 0.6), Math.round(gr.cols * 0.75), Math.round(gr.cols * 0.9)]) {
    const top = P[3 * (gr.start + j) + 1]; const hem = P[3 * (gr.start + (gr.rows - 1) * C1 + j) + 1];
    assert.ok(Math.abs(top - hem - 60 * Math.cos((7 * Math.PI) / 180)) < 1.5, `column ${j}: drop ${(top - hem).toFixed(2)} cm`);
  }
  // the front end is lifted to the clasp post: its hem rises (the diagonal opening)
  const hemA = P[3 * (gr.start + (gr.rows - 1) * C1) + 1]; const hemB = P[3 * (gr.start + (gr.rows - 1) * C1 + gr.cols - 1) + 1];
  assert.ok(hemA - hemB > 10, `front end hem ${hemA.toFixed(1)}, back end ${hemB.toFixed(1)}`);
  // the clasp exploded: the wrap adds its two end tabs and its pick-up tab between plate and plaque
  assert.deepEqual(w.explode.parts.map((p) => [p.id, p.layer]), [['end-tabs', 1], ['pickup-tab', 2]]);
  assert.equal(w.draftIndex, 2);
});

test('the wrap is not drawn where it cannot hang, and says why', { skip }, () => {
  // a right-hip wrap on a left-hip zip
  let res = build(lode(['bodice', 'base', 'wrap'], { side: 'right', baseSide: 'left' }));
  assert.equal(mod(res, 'wrap-extension'), undefined);
  assert.deepEqual(res.unrendered.map((u) => [u.kind, u.rendering, u.draftIndex]), [['wrap-extension', 'none', 2]]);
  const fr = res.fits[2];
  assert.equal(fr.status, 'mismatch');
  assert.match(fr.message, /This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip\./);
  // a base without a wrap zip
  res = build(lode(['bodice', 'base', 'wrap'], { wrapZip: 'none' }));
  assert.equal(mod(res, 'wrap-extension'), undefined);
  assert.match(res.fits[2].message, /This skirt base has no wrap zip, so the wrap has nothing to zip onto\./);
  // a wrap cut for another band
  res = build(lode(['bodice', 'base', 'wrap'], { wrapBand: 'C' }));
  assert.match(res.fits[2].message, /This wrap fits a different wrap zip: cut for band C \(120 cm\); your mini's is band A \(101 cm\)\./);
  // with a skirt length on the base the wrap is kept to swap in (one at a time)
  const d = lode(['base', 'length', 'wrap']);
  assert.deepEqual(wornDrafts(d), [0, 1]);
  res = build(d);
  assert.equal(mod(res, 'wrap-extension'), undefined);
  assert.equal(res.fits[2].shown, false);
  assert.match(res.fits[2].message, /can't show the wrap over a skirt length yet/);
});

test('registerBuilder swaps the wrap\'s builder (the prepared drape, 4A) and null restores the procedural one', { skip }, () => {
  const drafts = lode(['base', 'wrap']);
  const seen = [];
  const prepared = (d, fit, ctx) => {
    seen.push([d.kind, !!(ctx.wrapBase && ctx.wrapBase.wrapZip)]);
    const pos = new Float32Array([0, 80, 20, 1, 80, 20, 0, 79, 20]);
    return { parts: [{ positions: pos, normals: new Float32Array(9).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), uvs: new Float32Array(6), indices: [0, 1, 2] }], trims: {}, topY: 80, bottomY: 79, rendering: 'prepared', cRef: 100 };
  };
  const prev = registerBuilder('wrap-extension', prepared);
  try {
    assert.equal(typeof prev, 'function');
    const res = build(drafts);
    assert.deepEqual(seen, [['wrap-extension', true]]);
    assert.equal(mod(res, 'wrap-extension').rendering, 'prepared');
  } finally {
    assert.equal(registerBuilder('wrap-extension', null), prepared);
  }
  assert.equal(mod(build(drafts), 'wrap-extension').rendering, 'simplified');
  assert.throws(() => registerBuilder('wrap-extension', 42), TypeError);
  // a kind with no builder is not drawn and never throws (C5)
  assert.equal(registerBuilder('cape', null), null);
});
