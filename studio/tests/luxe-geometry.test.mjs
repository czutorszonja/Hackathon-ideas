// Luxe garment geometry (package 1B): node --test studio/tests/luxe-geometry.test.mjs
// The luxe display (buildOutfit opts.display 'luxe') draws finished garments; carrying it from the
// luxe working copy brought regressions, each asserted here numerically on the display figure
// (175 / 87 / 65 / 93, hip depth 20), band B:
//   - princess piping only on a metal outer face (or a seam accent), symmetric on a symmetric cut;
//   - crisp cut edges with no wave, and a closed rolled edge (no slot for the reverse to show);
//   - the underarm scoop kept (strapless, bare one-shoulder side), as in the workshop display;
//   - a slim centre-back zip on a back-zip design;
//   - a long bodice lies onto the skirt base under it and falls from the base's hem (no shelf);
//   - unknown kinds are not drawn and never throw (rendering 'none', contract C5);
//   - each look builds in well under 5 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftModule } from '../js/garments/index.js';
import { buildOutfit, metalOuter, registerBuilder } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';

const M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
const FIT = { mode: 'band', band: 'B' };
const MATTE = { side1: { print: 'plain', colors: ['#9C9A97'] }, side2: { print: 'plain', colors: ['#5E5C59'] } };
const LAME = { side1: { print: 'lame', colors: ['#C9CCD0'] }, side2: { print: 'plain', colors: ['#141414'] } };

const draft = (p, faces) => {
  const r = draftModule(p.kind, { fit: FIT, measurements: M, cut: p.cut || {}, drape: p.drape });
  assert.ok(r.ok, `${p.kind}: ${r.reason}`);
  return faces ? { ...r.draft, faces } : r.draft;
};
const LOOKS = {
  // a strapless sweetheart mini column over the skirt base (back zip, princess lines)
  strapless: [
    { kind: 'bodice', cut: { body: { length: 'mini', fit: 'bodycon', lines: 'princess', closure: 'back-zip' }, neck: { style: 'strapless', curve: 0.45 }, shoulder: { style: 'none' } }, drape: 'medium' },
    { kind: 'skirt-base', cut: {}, drape: 'medium' },
  ],
  straight: [
    { kind: 'bodice', cut: { body: { length: 'mini', fit: 'bodycon' }, neck: { style: 'strapless' }, shoulder: { style: 'none' } } },
    { kind: 'skirt-base', cut: {} },
  ],
  // a one-shoulder bodycon bodice over the skirt base
  oneshoulder: [
    { kind: 'bodice', cut: { body: { length: 'waist', fit: 'bodycon', lines: 'princess', closure: 'back-zip' }, asym: { side: 'right', strapless: true } }, drape: 'medium' },
    { kind: 'skirt-base', cut: {}, drape: 'medium' },
  ],
  // a loose top: oversized hip-length boat neck, elbow bell sleeves, wide floor trousers
  loose: [
    { kind: 'bodice', cut: { body: { length: 'hip', fit: 'oversized' }, neck: { style: 'boat' }, shoulder: { style: 'set' } }, drape: 'fluid' },
    { kind: 'sleeve', cut: { sleeve: { length: 'elbow', profile: 'bell' } }, drape: 'fluid' },
    { kind: 'shorts-base', cut: {}, drape: 'fluid' },
    { kind: 'trouser-leg', cut: { leg: { length: 'floor', silhouette: 'wide' } }, drape: 'fluid' },
  ],
  wrap: [
    { kind: 'bodice', cut: { body: { length: 'waist', fit: 'bodycon', lines: 'princess', closure: 'back-zip' }, asym: { side: 'right', strapless: true } }, drape: 'medium' },
    { kind: 'skirt-base', cut: {}, drape: 'medium' },
    { kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette: 'straight' }, wrap: { overlapCm: 20, side: 'right' }, asym: { side: 'left', hemCm: 20 } }, drape: 'fluid' },
  ],
};
const cache = new Map();
function build(name, faces = MATTE, display = 'luxe') {
  const key = `${name}|${faces === LAME ? 'lame' : 'matte'}|${display}`;
  if (!cache.has(key)) {
    const t0 = performance.now();
    const o = buildOutfit(LOOKS[name].map((p) => draft(p, faces)), prof, { display });
    o.ms = performance.now() - t0;
    cache.set(key, o);
  }
  return cache.get(key);
}
/** The outermost crossing of a mesh with the ray from the body's axis at (angle th, height y). */
function rayCaster(mesh) {
  const P = mesh.positions; const I = mesh.indices; const NB = 360;
  const buckets = Array.from({ length: NB }, () => []);
  const angB = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NB) % NB) + NB) % NB;
  for (let t = 0; t < I.length; t += 3) {
    const bs = [I[t], I[t + 1], I[t + 2]].map((v) => angB(P[3 * v], P[3 * v + 2]));
    let lo = Math.min(...bs); let hi = Math.max(...bs);
    if (hi - lo > NB / 2) { [lo, hi] = [hi, lo + NB]; }
    for (let b = lo; b <= hi; b++) buckets[b % NB].push(t);
  }
  return (th, y) => {
    const d = [Math.cos(th), 0, Math.sin(th)]; const o = [0, y, 0]; let best = -1;
    for (const t of buckets[angB(d[0], d[2])]) {
      const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
      const e1 = [0, 1, 2].map((k) => P[3 * b + k] - P[3 * a + k]); const e2 = [0, 1, 2].map((k) => P[3 * c + k] - P[3 * a + k]);
      const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
      const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2]; if (Math.abs(det) < 1e-9) continue;
      const tv = [0, 1, 2].map((k) => o[k] - P[3 * a + k]);
      const u = (tv[0] * p[0] + tv[1] * p[1] + tv[2] * p[2]) / det; if (u < 0 || u > 1) continue;
      const q = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
      const w = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det; if (w < 0 || u + w > 1) continue;
      const r = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det; if (r > best) best = r;
    }
    return best;
  };
}
const mod = (o, kind) => o.modules.find((m) => m.kind === kind);
const yRange = (A) => { let lo = Infinity; let hi = -Infinity; for (let i = 1; i < A.length; i += 3) { lo = Math.min(lo, A[i]); hi = Math.max(hi, A[i]); } return [lo, hi]; };

/** Ordered boundary loops of a clipped part, through its cut vertices only. */
function cutLoops(part) {
  const I = part.indices; const cnt = new Map();
  const k = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) cnt.set(k(a, b), (cnt.get(k(a, b)) || 0) + 1);
  const adj = new Map();
  const link = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
  for (const [kk, c] of cnt) {
    if (c !== 1) continue;
    const a = Math.floor(kk / 4194304); const b = kk % 4194304;
    if (part.cut[a] && part.cut[b]) { link(a, b); link(b, a); }
  }
  const seen = new Set(); const loops = [];
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    // walk both ways from the start (it may lie mid-way along an open edge), so one edge is one loop
    const L = [s]; seen.add(s);
    for (const dir of [1, -1]) {
      let cur = s; let prev = dir > 0 ? -1 : L[1] ?? -1;
      for (;;) {
        const nx = adj.get(cur).find((v) => v !== prev && !seen.has(v));
        if (nx == null) break;
        if (dir > 0) L.push(nx); else L.unshift(nx);
        seen.add(nx); prev = cur; cur = nx;
      }
    }
    loops.push(L);
  }
  return loops;
}

/**
 * The wave of an edge: at each point of the front top edge (|x| < 12, z > 0, y > yMin), the
 * height and the radius minus a least-squares quadratic through the points within W cm of arc
 * either side (the edge's own curve, a sweetheart peak or a dip, is not a wave). Max over points.
 */
function edgeWave(pts, yMin, W = 1.0) { // (a wider window than the 0.8 before the natural bust: it sees longer waves, and always holds 6 points)
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const det3 = (m) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  let worst = 0; let n = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p[1] < yMin || p[2] <= 0 || Math.abs(p[0]) > 12) continue;
    if (s[i] - s[0] < W || s[s.length - 1] - s[i] < W) continue;
    const J = []; for (let j = 0; j < pts.length; j++) if (Math.abs(s[j] - s[i]) <= W) J.push(j);
    if (J.length < 6) continue;
    const at0 = (val) => {
      const S = [0, 0, 0, 0, 0]; const T = [0, 0, 0];
      for (const j of J) { const t = s[j] - s[i]; const v = val(pts[j]); let q = 1; for (let e = 0; e < 5; e++) { S[e] += q; if (e < 3) T[e] += q * v; q *= t; } }
      const A = [[S[0], S[1], S[2]], [S[1], S[2], S[3]], [S[2], S[3], S[4]]];
      return det3(A.map((r, e) => [T[e], r[1], r[2]])) / det3(A);
    };
    const dy = p[1] - at0((q) => q[1]);
    const dr = Math.hypot(p[0], p[2]) - at0((q) => Math.hypot(q[0], q[2]));
    worst = Math.max(worst, Math.abs(dy), Math.abs(dr)); n++;
  }
  return { worst, n };
}

test('princess piping: none on a matte face, present on a metal face, mirrored on a symmetric cut', () => {
  for (const name of ['strapless', 'oneshoulder']) {
    assert.equal(mod(build(name, MATTE), 'bodice').trims.accent, undefined, `${name}: no piping on matte`);
    assert.ok(mod(build(name, LAME), 'bodice').trims.accent, `${name}: piping on lame`);
  }
  // the workshop display never draws it
  assert.equal(mod(build('strapless', LAME, 'workshop'), 'bodice').trims.accent, undefined);
  // the strapless cut is symmetric: every piping vertex has its mirror image. Compared by angle round
  // the body and height (the piping lies on the cloth, which is moved only along the radius onto a
  // base that is not exactly symmetric), arc lengths at a 15 cm radius
  const A = mod(build('strapless', LAME), 'bodice').trims.accent.positions;
  const pts = []; let left = 0;
  for (let v = 0; v < A.length / 3; v++) { pts.push([15 * Math.atan2(A[3 * v + 2], A[3 * v]), A[3 * v + 1]]); if (A[3 * v] < 0) left++; }
  const cell = new Map(); const ck = (u, y) => `${Math.floor(u / 0.5)},${Math.floor(y / 0.5)}`;
  pts.forEach((p, i) => { const k = ck(p[0], p[1]); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(i); });
  const nearest = (u, y) => {
    const cu = Math.floor(u / 0.5); const cy = Math.floor(y / 0.5); let best = 1;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of cell.get(`${cu + i},${cy + j}`) || []) best = Math.min(best, Math.hypot(pts[q][0] - u, pts[q][1] - y));
    return best;
  };
  // the mirror x -> -x takes the angle a to pi - a (front, z > 0) or -pi - a (back)
  const dist = pts.map(([u, y]) => nearest(u >= 0 ? 15 * Math.PI - u : -15 * Math.PI - u, y)).sort((p, q) => p - q);
  assert.ok(left > 0 && left * 2 === A.length / 3, `half the piping on each side (${left} of ${A.length / 3})`);
  const p95 = dist[Math.floor(dist.length * 0.95)]; const worst = dist[dist.length - 1];
  assert.ok(p95 < 0.15 && worst < 0.4, `mirror image within ${p95.toFixed(2)} cm (95%), ${worst.toFixed(2)} cm at worst`);
  // the metal test reads the finish or print id of the outer face
  for (const id of ['lame', 'chrome', 'silver', 'gold', 'relief']) assert.ok(metalOuter({ faces: { side1: { print: id } } }), id);
  for (const id of ['matte', 'plain', 'satin', 'duchess', 'crepe', 'leather', 'holo']) assert.ok(!metalOuter({ faces: { side1: { finish: id } } }), id);
  assert.ok(metalOuter({ faces: { side1: { colour: 'silver', finish: 'lame' } } }));
  assert.ok(!metalOuter({ faces: { side1: { colour: 'silver', finish: 'duchess' } } }), 'a silver colour in duchess is not a metal');
});

test('cut edges have no wave (< 0.1 cm), on the cloth and on the rolled edge', () => {
  for (const name of ['straight', 'strapless', 'oneshoulder']) {
    const b = mod(build(name), 'bodice');
    const P = b.parts[0].positions;
    const strip = b.parts.find((p) => p.edge);
    assert.ok(strip, `${name}: a rolled edge`);
    // the rolled edge: 9 rows per cut vertex, row 4 is the cut edge itself
    const S = strip.positions; const rowOf = new Map();
    const k3 = (A, v) => `${A[3 * v].toFixed(4)},${A[3 * v + 1].toFixed(4)},${A[3 * v + 2].toFixed(4)}`;
    assert.equal((S.length / 3) % 9, 0, 'nine rows per edge vertex');
    for (let i = 0; i < S.length / 27; i++) rowOf.set(k3(S, 9 * i + 4), 9 * i);
    let checked = 0;
    for (const L of cutLoops(b.parts[0])) {
      const cloth = L.map((v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]]);
      const w = edgeWave(cloth, 125);
      assert.ok(w.worst < 0.1, `${name}: cut edge wave ${w.worst.toFixed(3)} cm`);
      checked += w.n;
      for (const row of [1, 7]) {
        const vs = L.map((v) => rowOf.get(k3(P, v))).filter((r) => r != null);
        const crown = vs.map((r) => [S[3 * (r + row)], S[3 * (r + row) + 1], S[3 * (r + row) + 2]]);
        const c = edgeWave(crown, 125);
        assert.ok(c.worst < 0.1, `${name}: rolled edge row ${row} wave ${c.worst.toFixed(3)} cm`);
      }
    }
    assert.ok(checked > 8, `${name}: ${checked} front edge points checked`);
  }
});

test('the rolled edge folds inside and ends flush with the cloth, never standing proud of it', () => {
  const b = mod(build('strapless'), 'bodice');
  const strip = b.parts.find((p) => p.edge);
  const S = strip.positions; const N = b.parts[0].normals; const P = b.parts[0].positions;
  const at = new Map();
  for (let v = 0; v < P.length / 3; v++) at.set(`${P[3 * v].toFixed(4)},${P[3 * v + 1].toFixed(4)},${P[3 * v + 2].toFixed(4)}`, v);
  let n = 0; let bad = 0;
  for (let i = 0; i < S.length / 27; i++) {
    const e = 9 * i + 4;
    const v = at.get(`${S[3 * e].toFixed(4)},${S[3 * e + 1].toFixed(4)},${S[3 * e + 2].toFixed(4)}`);
    if (v == null) continue;
    const nl = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]) || 1;
    const side = (r) => ((S[3 * r] - P[3 * v]) * N[3 * v] + (S[3 * r + 1] - P[3 * v + 1]) * N[3 * v + 1] + (S[3 * r + 2] - P[3 * v + 2]) * N[3 * v + 2]) / nl;
    const far = (r) => Math.hypot(S[3 * r] - P[3 * v], S[3 * r + 1] - P[3 * v + 1], S[3 * r + 2] - P[3 * v + 2]);
    n++;
    if (!(side(9 * i) < 0 && side(9 * i + 8) < 0.06 && side(9 * i + 8) > -0.06 && [1, 2, 3, 4, 5, 6, 7].every((r) => side(9 * i + r) < 0.06) && far(9 * i) < 0.8 && far(9 * i + 8) < 0.8)) bad++;
  }
  assert.ok(n > 50, `${n} edge vertices`);
  assert.equal(bad, 0, `${bad} of ${n} bead ends off the cloth`);
  // and its quads face one way: at most 1% of its triangles wound against their own normals
  const I = strip.indices; const SN = strip.normals; let flipped = 0;
  for (let t = 0; t < I.length; t += 3) {
    const [a, c1, c2] = [I[t], I[t + 1], I[t + 2]];
    const u = [0, 1, 2].map((o) => S[3 * c1 + o] - S[3 * a + o]); const w = [0, 1, 2].map((o) => S[3 * c2 + o] - S[3 * a + o]);
    const fn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const nn = [0, 1, 2].map((o) => SN[3 * a + o] + SN[3 * c1 + o] + SN[3 * c2 + o]);
    if (fn[0] * nn[0] + fn[1] * nn[1] + fn[2] * nn[2] < 0) flipped++;
  }
  assert.ok(flipped <= I.length / 3 * 0.01, `${flipped} of ${I.length / 3} bead triangles flipped`);
});

test('the underarm scoop is kept: the cloth at the side seam stays clear of the armpit, as in the workshop', () => {
  const sideTop = (o, sg) => {
    const P = mod(o, 'bodice').parts[0].positions; let top = -Infinity;
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[3 * v]; const z = P[3 * v + 2];
      if (sg * x <= 0 || Math.atan2(Math.abs(z), Math.abs(x)) > (12 * Math.PI) / 180) continue;
      top = Math.max(top, P[3 * v + 1]);
    }
    return top;
  };
  // strapless: both sides; one-shoulder (asym side right): the bare side is x < 0
  for (const [name, sides] of [['straight', [1, -1]], ['strapless', [1, -1]], ['oneshoulder', [-1]]]) {
    const lux = build(name); const ws = build(name, MATTE, 'workshop');
    for (const sg of sides) {
      const yl = sideTop(lux, sg); const yw = sideTop(ws, sg);
      assert.ok(yl <= lux.fit.armpitY - 4, `${name} ${sg}: side top ${yl.toFixed(1)} vs armpit ${lux.fit.armpitY.toFixed(1)}`);
      assert.ok(Math.abs(yl - yw) < 1, `${name} ${sg}: scoop as deep as the workshop's (${yl.toFixed(1)} vs ${yw.toFixed(1)})`);
    }
  }
});

test('a back-zip design shows a slim centre-back zip in luxe', () => {
  for (const name of ['strapless', 'oneshoulder']) {
    const b = mod(build(name), 'bodice');
    const z = b.trims.zip;
    assert.ok(z && z.positions.length, `${name}: a zip trim`);
    const Z = z.positions; let maxX = 0; let back = 0;
    for (let v = 0; v < Z.length / 3; v++) { maxX = Math.max(maxX, Math.abs(Z[3 * v])); if (Z[3 * v + 2] < 0) back++; }
    assert.equal(back, Z.length / 3, 'all of it at the back');
    assert.ok(maxX < 0.5, `slim, on the centre back (|x| up to ${maxX.toFixed(2)} cm)`);
    const [lo, hi] = yRange(Z);
    assert.ok(hi - lo > 10, `runs down the back (${(hi - lo).toFixed(1)} cm)`);
  }
  // no zip on a piece without a back zip
  assert.equal(mod(build('straight'), 'bodice').trims.zip, undefined);
});

test('a mini bodice lies onto the skirt base (gap under 0.2 cm) and falls from its hem with no shelf', () => {
  for (const faces of [MATTE, LAME]) {
    const o = build('strapless', faces);
    const b = mod(o, 'bodice'); const base = mod(o, 'skirt-base');
    const [baseLo, baseHi] = yRange(base.mesh.positions);
    const NA = 72; const bin = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NA) % NA) + NA) % NA;
    // each main-cloth bodice vertex over the base against the base's surface on the same ray from
    // the body's axis (its outermost crossing)
    // (the base's whole surface: its faces under the bodice are left out of mesh.indices, not drawn)
    const all = []; let vo = 0;
    for (const part of base.parts) { for (const i of part.indices) all.push(i + vo); vo += part.positions.length / 3; }
    const cast = rayCaster({ positions: base.mesh.positions, indices: all });
    const P = b.mesh.positions; const n0 = b.parts[0].positions.length / 3;
    const gaps = [];
    for (let v = 0; v < n0; v += 2) {
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      if (y < baseLo + 2 || y > o.fit.waistY - 4) continue;
      const R = cast(Math.atan2(z, x), y);
      if (R > 0) gaps.push(Math.hypot(x, z) - R);
    }
    gaps.sort((p, q) => p - q);
    const med = gaps[gaps.length >> 1]; const p90 = gaps[Math.floor(gaps.length * 0.9)];
    assert.ok(gaps.length > 300, `${gaps.length} samples`);
    assert.ok(gaps[0] > -0.15, `never inside the base (${gaps[0].toFixed(2)} cm)`);
    assert.ok(med < 0.2 && p90 < 0.35, `gap median ${med.toFixed(2)}, 90% ${p90.toFixed(2)} cm`);
    // across the base's hem the bodice never steps in: 1.5 cm below it, it is no more than 0.6 cm
    // inside where it is 1 cm above it (the luxe copy stepped in by about 3.5 cm: the shelf)
    const ring = (y) => { const out = new Float64Array(NA); const P = b.mesh.positions; const n0 = b.parts[0].positions.length / 3; for (let v = 0; v < n0; v++) if (Math.abs(P[3 * v + 1] - y) < 0.5) { const a = bin(P[3 * v], P[3 * v + 2]); out[a] = Math.max(out[a], Math.hypot(P[3 * v], P[3 * v + 2])); } return out; };
    const above = ring(baseLo + 1); const below = ring(baseLo - 1.5);
    let worst = 0;
    for (let a = 0; a < NA; a++) if (above[a] > 0 && below[a] > 0) worst = Math.max(worst, above[a] - below[a]);
    assert.ok(worst < 0.6, `steps in by ${worst.toFixed(2)} cm under the base's hem`);
    void baseHi;
  }
});

test('the piping and the zip move with the cloth: no jog where the bodice crosses the base hem', () => {
  const o = build('strapless', LAME);
  const b = mod(o, 'bodice');
  const A = b.trims.accent.positions;
  // the piping's mean x per 1 cm of height (wearer-left run, front): steps under 0.8 cm (its own
  // sinuous line moves up to about 0.5 cm per cm; the luxe copy jogged 3.3 cm at the base's hem)
  const xs = new Map();
  for (let v = 0; v < A.length / 3; v++) {
    if (A[3 * v] <= 0 || A[3 * v + 2] <= 0) continue;
    const y = Math.round(A[3 * v + 1]); const e = xs.get(y) || [0, 0]; e[0] += A[3 * v]; e[1]++; xs.set(y, e);
  }
  const ys = [...xs.keys()].sort((p, q) => p - q);
  let jog = 0;
  for (let i = 1; i < ys.length; i++) if (ys[i] - ys[i - 1] === 1) jog = Math.max(jog, Math.abs(xs.get(ys[i])[0] / xs.get(ys[i])[1] - xs.get(ys[i - 1])[0] / xs.get(ys[i - 1])[1]));
  assert.ok(ys.length > 20, `${ys.length} rows of piping`);
  assert.ok(jog < 0.8, `the piping jogs ${jog.toFixed(2)} cm between neighbouring rows`);
});

test('relaxed and oversized bodices keep their own fall over a base', () => {
  const lux = build('loose'); const ws = build('loose', MATTE, 'workshop');
  const b = mod(lux, 'bodice');
  const [lo] = yRange(b.mesh.positions);
  // the hem of the oversized top stands as far out as the luxe hang leaves it (never pulled in onto the shorts)
  const meanR = (o) => { const P = mod(o, 'bodice').mesh.positions; let s = 0; let n = 0; for (let v = 0; v < P.length / 3; v++) if (P[3 * v + 1] < lo + 2) { s += Math.hypot(P[3 * v], P[3 * v + 2]); n++; } return s / n; };
  const base = mod(lux, 'shorts-base');
  const P2 = base.mesh.positions; let s = 0; let n = 0;
  for (let v = 0; v < P2.length / 3; v++) if (Math.abs(P2[3 * v + 1] - (lo + 1)) < 1) { s += Math.hypot(P2[3 * v], P2[3 * v + 2]); n++; }
  assert.ok(meanR(lux) > s / n + 1.5, `the oversized hem stands ${(meanR(lux) - s / n).toFixed(1)} cm off the shorts`);
  assert.ok(meanR(ws) > s / n + 1.5);
});

test('a kind no builder knows is not drawn and does not throw (rendering "none")', () => {
  const base = draft({ kind: 'skirt-base', cut: {} });
  const top = draft({ kind: 'bodice', cut: { body: { length: 'waist', fit: 'fitted' } } });
  // a draft of a kind no builder knows (even one borrowing a tube's shape3d) is listed, not drawn
  const cape = { kind: 'cape', label: 'Cape', shape3d: { ...base.shape3d } };
  for (const display of ['workshop', 'luxe']) {
    let o;
    assert.doesNotThrow(() => { o = buildOutfit([cape, base, { kind: 'cowl', shape3d: { type: 'cowl' } }, top], prof, { display }); });
    assert.deepEqual(o.modules.map((m) => m.kind).sort(), ['bodice', 'skirt-base']);
    assert.deepEqual(o.unrendered.map((u) => [u.draftIndex, u.kind, u.rendering]), [[0, 'cape', 'none'], [2, 'cowl', 'none']]);
    assert.equal(o.unrendered[0].label, 'Cape');
    assert.deepEqual(o.modules.map((m) => [m.kind, m.draftIndex, m.rendering]).sort(), [['bodice', 3, 'full'], ['skirt-base', 1, 'full']]);
    assert.equal(o.fits.length, 2, 'the fit report covers the pieces with a builder');
  }
  // registerBuilder (1B, C5): a registered builder draws its kind on the worn pieces as built; one
  // that returns null leaves it unrendered; null removes the builder again (no kind has a default)
  const seen = [];
  assert.equal(registerBuilder('cape', (d, fit, ctx) => { seen.push(ctx.built.map((b) => b.kind).sort().join()); return { parts: [{ ...ctx.built[0].parts[0] }], trims: {}, topY: 100, bottomY: 80, rendering: 'simplified' }; }), null);
  const drawn = buildOutfit([cape, base, top], prof, { display: 'workshop' });
  assert.deepEqual(drawn.modules.map((m) => [m.kind, m.rendering]).sort(), [['bodice', 'full'], ['cape', 'simplified'], ['skirt-base', 'full']]);
  assert.deepEqual(seen, ['bodice,skirt-base'], 'built after the standard pieces, which it can read');
  registerBuilder('cape', () => null);
  assert.deepEqual(buildOutfit([cape, base, top], prof, { display: 'workshop' }).unrendered.map((u) => u.kind), ['cape']);
  assert.equal(typeof registerBuilder('cape', null), 'function');
  assert.deepEqual(buildOutfit([cape, base], prof).unrendered.map((u) => u.kind), ['cape']);
  assert.deepEqual(buildOutfit([], prof).unrendered, []);
});

test('the luxe display changes nothing but the drawing: same modules, fits and joins as the workshop', () => {
  for (const name of Object.keys(LOOKS)) {
    const lux = build(name); const ws = build(name, MATTE, 'workshop');
    assert.deepEqual(lux.modules.map((m) => m.kind), ws.modules.map((m) => m.kind), name);
    assert.deepEqual(lux.fits.map((f) => [f.kind, f.status, f.setting]), ws.fits.map((f) => [f.kind, f.status, f.setting]), name);
    assert.deepEqual(lux.modules.map((m) => Object.keys(m.joinRings).sort()), ws.modules.map((m) => Object.keys(m.joinRings).sort()), name);
    for (const m of lux.modules) {
      const P = m.mesh.positions;
      for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i])) assert.fail(`${name} ${m.kind}: a non-finite position`);
    }
  }
});

test('each look builds in well under 5 s (luxe and workshop)', () => {
  for (const name of Object.keys(LOOKS)) for (const display of ['luxe', 'workshop']) {
    cache.delete(`${name}|matte|${display}`);
    const o = build(name, MATTE, display);
    assert.ok(o.ms < 5000, `${name} ${display}: ${o.ms.toFixed(0)} ms`);
  }
});
