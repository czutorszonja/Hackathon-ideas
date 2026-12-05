// tailor-hang.js — (method A, capsule/hang) lower garments that HANG like cut cloth.
//
// The lower pieces (skirt base + lengths, shorts base + trouser legs) were drawn as the body
// pushed outward, so they copied the lower belly, the crotch and the inner thighs; a partial
// "bridge the hollows" pass then left a pouch and a cleft at the centre front and back. This pass
// re-lays every vertex of those pieces onto a tailored target surface instead:
//
//   waist -> high hip   the body, eased a little (fitted, as before)
//   high hip -> down    the cloth falls from the fullest points: per height the section is the
//                       convex hull of every body section above it (belly, seat, hip), eased;
//                       nothing below the fullest girth can draw it back in
//   skirt               below the hip it drops straight, or (pencil) tapers smoothly toward the
//                       hem, never inside the convex hull of both legs: no dip between the legs
//   trousers            a real crotch: the front and back seams curve under to a crotch point
//                       ~2.75 cm below the body's (the front curve shorter than the back); each
//                       leg is a smooth pressed tube hanging from the hip/seat width, tapering
//                       in straight lines to the drafted hem, with a pressed front crease (and a
//                       softer back crease below the seat); no inner-thigh cling, no pouch
//
// Heights never change (hems stay level, joins stay joined): each vertex only moves in its
// horizontal plane, along the ray from its section's centre. A piece made to measure still is:
// every target is built from the body the stage is dressed on and the piece's own draft.
// Pure: no DOM, no THREE. Called from garment-mesh.js buildOutfit (proof cut, luxe display).

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

const WALL_X = 0.06;      // the two trouser halves meet at |x| = this (garment-mesh WALL_X)
const CROTCH_DROP = 2.75; // cloth crotch point below the body crotch (cm)
const CURVE_F = 3;        // the front seam turns under over this height above the crotch point ...
const CURVE_B = 4.5;      // ... the back seam over this (the back rise is the longer curve)
const DIP_F = 2.2;        // how far the seam point draws back from the front / back plane there
const DIP_B = 3.0;
const LEG_BLEND = 5;      // below the crotch point the legs part: the fork rounds into two tubes
const K = 48;             // samples across a half section (front and back profiles)
const HEM_EASE = 0.9;     // the leg tube clears the leg by at least this at the knee and calf
const THIGH_EASE = 1.4;   // ... and this at the thigh
const SKIRT_HIP_EASE = 1.0;  // radial ease at the hip (girth + ~6 cm)
const WAIST_EASE = 0.5;
// (C2A) legs that touch part toward the hem (tailorTrousers)
const PART_CM = 2.4;       // the wide legs: the gap between the two hems
const STANCE_CM = 0.6;     // ... and how far each hem stands out over the drafted ring's centre
const WIDE_FLAT_CM = 31.5; // ... one flat front this far below the join, then the fork opens
const PART_SHORT_CM = 2.6; // the bermudas: the gap between the two hems at the knee
const BREAK_CM = 0.55;     // the wide legs' break on the shoe (a soft forward fold over the instep)

// ---- 2D helpers (sections in the XZ plane, [x, z]) ---------------------------------------

function hull2(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = []; for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  const up = []; for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  lo.pop(); up.pop();
  return lo.concat(up);
}

/** A convex polygon grown outward by e (its Minkowski sum with a disc), as a convex polygon. */
function grow(poly, e, n = 10) {
  if (!(e > 0)) return poly;
  const pts = [];
  for (const [x, z] of poly) for (let k = 0; k < n; k++) { const a = (k / n) * TAU; pts.push([x + e * Math.cos(a), z + e * Math.sin(a)]); }
  return hull2(pts);
}

/** z extent of a convex polygon along the vertical line x (null when it misses). */
function zRange(poly, x) {
  let lo = Infinity; let hi = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    const x0 = Math.min(a[0], b[0]); const x1 = Math.max(a[0], b[0]);
    if (x < x0 - 1e-9 || x > x1 + 1e-9) continue;
    const t = Math.abs(b[0] - a[0]) < 1e-9 ? 0.5 : (x - a[0]) / (b[0] - a[0]);
    const z = lerp(a[1], b[1], clamp(t, 0, 1));
    lo = Math.min(lo, z); hi = Math.max(hi, z);
    if (Math.abs(b[0] - a[0]) < 1e-9) { lo = Math.min(lo, a[1], b[1]); hi = Math.max(hi, a[1], b[1]); }
  }
  return lo <= hi ? [lo, hi] : null;
}

/** Farthest hit of the ray from (cx, cz) along (dx, dz) with a closed polygon (distance). */
function rayHit(poly, cx, cz, dx, dz) {
  let best = -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    const ax = a[0] - cx; const az = a[1] - cz;
    const ex = b[0] - a[0]; const ez = b[1] - a[1];
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (ax * ez - az * ex) / den;
    const u = (ax * dz - az * dx) / den;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t > best) best = t;
  }
  return best;
}

const cosSpace = (k) => (1 - Math.cos((Math.PI * k) / K)) / 2;

/** A half section as front / back profiles over x (k = 0..K, cosine spaced), closed into a polygon. */
function profilePoly(pr) {
  const out = [];
  for (let k = 0; k <= K; k++) out.push([pr.x[k], pr.fr[k]]);
  for (let k = K; k >= 0; k--) {
    if ((k === K || k === 0) && Math.abs(pr.bk[k] - pr.fr[k]) < 1e-6) continue;
    out.push([pr.x[k], pr.bk[k]]);
  }
  return out;
}
function profileCentre(pr) {
  let hi = -Infinity; let lo = Infinity;
  for (let k = 0; k <= K; k++) { hi = Math.max(hi, pr.fr[k]); lo = Math.min(lo, pr.bk[k]); }
  return [(pr.x[0] + pr.x[K]) / 2, (hi + lo) / 2];
}
/** The x >= x0 part of a convex polygon as profiles. */
function halfProfile(poly, x0) {
  let xm = -Infinity; for (const [x] of poly) xm = Math.max(xm, x);
  const x = new Float64Array(K + 1); const fr = new Float64Array(K + 1); const bk = new Float64Array(K + 1);
  for (let k = 0; k <= K; k++) {
    const xx = lerp(x0, xm, cosSpace(k));
    const r = zRange(poly, k === K ? xm - 1e-6 : xx) || [0, 0];
    x[k] = xx; fr[k] = r[1]; bk[k] = r[0];
  }
  const mid = (fr[K] + bk[K]) / 2; fr[K] = mid; bk[K] = mid;
  return { x, fr, bk };
}
/** A rounded (super-elliptic, exponent n) tube section from its four extents. */
function tubeProfile(xIn, xOut, zB, zF, n = 2.25, flatIn = 0) {
  const x = new Float64Array(K + 1); const fr = new Float64Array(K + 1); const bk = new Float64Array(K + 1);
  const cz = (zF + zB) / 2; const b = (zF - zB) / 2;
  for (let k = 0; k <= K; k++) {
    const c = Math.cos((Math.PI * k) / K);
    let s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), n)), 1 / n);
    // flatIn (legs that touch): the inner side is a flat wall onto the centre line, the front and
    // back faces running square into it (a D, not an oval), so two legs meet as one pressed plane
    if (flatIn > 0 && c > 0) s = lerp(s, 1, flatIn * smooth01((c - 0.2) / 0.6));
    x[k] = lerp(xIn, xOut, cosSpace(k)); fr[k] = cz + b * s; bk[k] = cz - b * s;
  }
  return { x, fr, bk };
}
const mixProfile = (A, B, t) => ({
  x: A.x.map((v, k) => lerp(v, B.x[k], t)), fr: A.fr.map((v, k) => lerp(v, B.fr[k], t)), bk: A.bk.map((v, k) => lerp(v, B.bk[k], t)),
});

// ---- the body as cloth hangs on it ---------------------------------------------------------

/**
 * hang(y): the convex hull of every body section from the waist down to y (torso only above the
 * body crotch; below it, sec(y) of the legs joins). Cloth draped from the waist cannot come back
 * in under a fuller part: it falls from the belly, the seat and the hip.
 */
function hangHull(fit, { legs = false } = {}) {
  const yW = fit.waistY; const STEP = 0.5;
  const cache = new Map();
  const torso = (y) => fit.torsoPolyAt(y) || fit.polyAt(y) || [];
  let acc = []; const rows = [];
  for (let y = yW; y >= fit.crotchY - 0.01; y -= STEP) { acc = hull2(acc.concat(torso(y))); rows.push([y, acc]); }
  const atCrotch = acc;
  return (y) => {
    const key = Math.round(y / STEP);
    if (cache.has(key)) return cache.get(key);
    let h;
    if (y >= fit.crotchY) {
      const i = clamp(Math.round((yW - y) / STEP), 0, rows.length - 1);
      h = rows[i][1];
    } else if (legs) {
      const s = fit.polyAt(y);
      h = s && s.length >= 3 ? hull2(atCrotch.concat(s)) : atCrotch;
    } else h = atCrotch;
    if (cache.size > 2000) cache.clear();
    cache.set(key, h);
    return h;
  };
}

/** The height (between the waist and the crotch) where the body's convex girth is largest. */
function fullestY(fit) {
  let best = fit.hipY; let g = -1;
  for (let y = fit.waistY - 6; y >= fit.crotchY; y -= 0.5) { const v = fit.girthAt(y); if (v > g) { g = v; best = y; } }
  return best;
}

const easeAt = (fit, y, hipEase) => lerp(WAIST_EASE, hipEase, smooth01((fit.waistY - y) / Math.max(4, fit.waistY - fit.hipY)));

// ---- moving vertices -----------------------------------------------------------------------

/** Vertex ranges of a built module's parts (the order mergeParts laid them out). */
function partRanges(m) {
  const out = []; let vo = 0;
  for (const p of m.parts) { const n = p.positions.length / 3; out.push({ p, start: vo, n }); vo += n; }
  return out;
}

/** Push a point out of the body along (dx, dz) until it clears it by `need`. */
function clearOut(clearOf, x, y, z, dx, dz, need) {
  if (!clearOf) return [x, z];
  for (let k = 0; k < 10; k++) {
    const c = clearOf([x, y, z]);
    if (!(c < need)) break;
    const add = need - c + 0.05; x += dx * add; z += dz * add;
  }
  return [x, z];
}

/**
 * Attached parts (rolled hems, slit facings, edge strips) and trims follow the surface: each of
 * their vertices moves by the displacement of the nearest surface vertex (a 3D hash lookup).
 */
function followNearest(srcP, dispX, dispZ, P, from, to) {
  const H = 1.5; const map = new Map();
  const key = (x, y, z) => `${Math.floor(x / H)},${Math.floor(y / H)},${Math.floor(z / H)}`;
  for (let v = 0; v < srcP.length / 3; v++) {
    const k = key(srcP[3 * v], srcP[3 * v + 1], srcP[3 * v + 2]);
    let e = map.get(k); if (!e) { e = []; map.set(k, e); } e.push(v);
  }
  for (let v = from; v < to; v++) {
    const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    const ix = Math.floor(x / H); const iy = Math.floor(y / H); const iz = Math.floor(z / H);
    let best = -1; let bd = Infinity;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const e = map.get(`${ix + a},${iy + b},${iz + c}`); if (!e) continue;
      for (const s of e) { const d = (srcP[3 * s] - x) ** 2 + (srcP[3 * s + 1] - y) ** 2 + (srcP[3 * s + 2] - z) ** 2; if (d < bd) { bd = d; best = s; } }
    }
    if (best >= 0) { P[3 * v] = x + dispX[best]; P[3 * v + 2] = z + dispZ[best]; }
  }
}

// ---- skirts ----------------------------------------------------------------------------------

/** Fritsch-Carlson monotone cubic through (xs ascending, ys); flat beyond the ends' slopes. */
function monotone1(xs, ys) {
  const n = xs.length;
  if (n === 1) return () => ys[0];
  const dx = []; const m = [];
  for (let i = 0; i < n - 1; i++) { dx.push(xs[i + 1] - xs[i]); m.push((ys[i + 1] - ys[i]) / Math.max(1e-9, dx[i])); }
  const t = [m[0]];
  for (let i = 1; i < n - 1; i++) t.push(m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]));
  t.push(m[n - 2]);
  return (x) => {
    if (x <= xs[0]) return ys[0] + t[0] * (x - xs[0]);
    if (x >= xs[n - 1]) return ys[n - 1] + t[n - 1] * (x - xs[n - 1]);
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = dx[i]; const s = (x - xs[i]) / h;
    const h00 = (1 + 2 * s) * (1 - s) * (1 - s); const h10 = s * (1 - s) * (1 - s); const h01 = s * s * (3 - 2 * s); const h11 = s * s * (s - 1);
    return h00 * ys[i] + h10 * h * t[i] + h01 * ys[i + 1] + h11 * h * t[i + 1];
  };
}

// (C2A) the capsule's A-line skirts (BUILD-CAPSULE §4 C2A 1-2)
const MINI_WAVE_CM = 0.28;   // the mini's soft hem: a low radial wave (0.56 cm peak to peak, <= 0.6)
const MINI_WAVE_LOBES = 7;
const FLUTES = 6;            // the A-line midi: soft flutes (5-7) ...
const FLUTE_CM = 1.4;        // ... at most this deep (<= 1.5 cm) at the hem
const ROUND_MIX = 0.9;       // how far the section rounds from the hip's hull to an ellipse by the join
const ROUNDER = 0.22;        // ... an ellipse a little rounder than the hip (never boxy at three-quarter)

/**
 * The mini alone and the A-line midi (BUILD-CAPSULE §4 C2A 1-2): below the fullest hip the skirt
 * falls as an A-line, never a cylinder. The girth grows from the hip's (the hang hull, eased) to the
 * drafted base hem at the 36 cm join (the mini, a slight A-line) and on along the drafted rings of an
 * A-line length (the midi), one monotone curve; the section rounds from the hip's hull to an ellipse
 * a little rounder than the hip (no box corners at the side seams). The mini alone gets a soft hem
 * (a low wave of at most 0.6 cm); the midi soft flutes (FLUTES, at most FLUTE_CM deep, growing to
 * the hem, levels unchanged). Never inside the legs' hull (with ease): it swings clear, no knee print.
 * Returns the radius table round (0, cz0) per row and angle, and the legs' floor.
 */
function aLineTable({ base, len, fit, hipPoly, hipG, cz0, yFull, yHem, sil, NA, angA, q0, NQ, YB }) {
  const P = base.mesh.positions;
  let yJ = Infinity; for (let v = 1; v < P.length; v += 3) yJ = Math.min(yJ, P[v]);
  if (!(yJ < yFull - 2)) return null;
  const bRings = base.shape3d && Array.isArray(base.shape3d.rings) ? base.shape3d.rings : [];
  let Cj = bRings.length ? Number(bRings[bRings.length - 1].circ) : NaN;
  if (!Number.isFinite(Cj)) Cj = hipG * 1.07;
  Cj = Math.max(Cj, hipG + 2);
  const xs = [0, yFull - yJ]; const ys = [hipG, Cj];
  const flare = !!(len && (sil === 'a-line' || sil === 'flared'));
  if (flare) {
    const rings = len.shape3d && Array.isArray(len.shape3d.rings) ? len.shape3d.rings : [];
    for (const r of rings) {
      const d = Number(r.d); const c = Number(r.circ);
      if (!(d > 0.5) || !Number.isFinite(c)) continue;
      xs.push(yFull - yJ + d); ys.push(Math.max(c, ys[ys.length - 1]));
    }
  } else if (len) return null;
  const C = monotone1(xs, ys);
  // shapes, per angle: the hip's hull and the rounder ellipse, each scaled to a unit girth
  let xm = 0; let zlo = Infinity; let zhi = -Infinity;
  for (const [x, z] of hipPoly) { xm = Math.max(xm, Math.abs(x)); zlo = Math.min(zlo, z); zhi = Math.max(zhi, z); }
  const asp = lerp(xm / Math.max(1, (zhi - zlo) / 2), 1, ROUNDER);
  const perim = (R) => { let p = 0; for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; const t0 = angA(a); const t1 = angA(b); p += Math.hypot(R[b] * Math.cos(t1) - R[a] * Math.cos(t0), R[b] * Math.sin(t1) - R[a] * Math.sin(t0)); } return p; };
  const rH = new Float64Array(NA); const rE = new Float64Array(NA);
  for (let a = 0; a < NA; a++) {
    const t = angA(a); const c = Math.cos(t); const s = Math.sin(t);
    rH[a] = Math.max(0, rayHit(hipPoly, 0, cz0, c, s));
    rE[a] = (asp * 1) / Math.hypot(c, asp * s); // semi-axes asp (x) and 1 (z)
  }
  const pH = perim(rH); const pE = perim(rE);
  for (let a = 0; a < NA; a++) { rH[a] /= pH; rE[a] /= pE; }
  const R = new Float64Array(NQ * NA); const floor = new Float64Array(NQ * NA);
  let legPts = [];
  const row = new Float64Array(NA);
  for (let i = 0; i < NQ; i++) {
    const y = q0 + i * YB;
    const sct = fit.polyAt(y);
    if (sct && sct.length >= 3) legPts = hull2(legPts.concat(grow(hull2(sct), SKIRT_HIP_EASE + 0.2)));
    const s = Math.max(0, yFull - y);
    const girth = C(s);
    const m = ROUND_MIX * smooth01(s / Math.max(4, yFull - yJ));
    const u = flare ? clamp((yJ - y) / Math.max(1, yJ - yHem), 0, 1) : 0;
    const flute = flare ? FLUTE_CM * Math.pow(u, 1.1) : 0;
    const wave = !len ? MINI_WAVE_CM * smooth01((yHem + 9 - y) / 9) : 0;
    for (let a = 0; a < NA; a++) {
      const th = angA(a) - Math.PI / 2; // from the centre front (both are symmetric about x = 0)
      row[a] = girth * lerp(rH[a], rE[a], m) + flute * Math.cos(FLUTES * th) + wave * Math.cos(MINI_WAVE_LOBES * th);
    }
    const k = girth / perim(row);
    for (let a = 0; a < NA; a++) {
      const t = angA(a);
      const f = legPts.length >= 3 ? Math.max(0, rayHit(legPts, 0, cz0, Math.cos(t), Math.sin(t))) : 0;
      floor[i * NA + a] = f;
      R[i * NA + a] = Math.max(f, row[a] * k);
    }
  }
  return { R, floor, yJoin: yJ };
}

function tailorSkirt(built, fit, h) {
  const base = built.find((m) => m && m.kind === 'skirt-base');
  if (!base) return false;
  const len = built.find((m) => m && m.kind === 'skirt-length');
  const mods = [base, len].filter(Boolean);
  const clearOf = typeof (fit.profile && fit.profile.clearance) === 'function' ? (q) => fit.profile.clearance(q) : null;
  const hang = hangHull(fit, { legs: true });
  const yFull = fullestY(fit);
  // the skirt's own hem (the lowest cloth) and the drafted hem girth of the length piece
  let yHem = Infinity;
  for (const m of mods) { const P = m.mesh.positions; for (let v = 1; v < P.length; v += 3) yHem = Math.min(yHem, P[v]); }
  const top = mods[mods.length - 1];
  const rings = top.shape3d && Array.isArray(top.shape3d.rings) ? top.shape3d.rings : null;
  const hemDraft = rings && rings.length ? Number(rings[rings.length - 1].circ) : NaN;
  const sil = top.shape3d && top.shape3d.design ? top.shape3d.design.silhouette : null;
  const hipPoly = grow(hang(yFull), SKIRT_HIP_EASE);
  let cz0 = 0; { let lo = Infinity; let hi = -Infinity; for (const [, z] of hipPoly) { lo = Math.min(lo, z); hi = Math.max(hi, z); } cz0 = (lo + hi) / 2; }
  const hipG = (() => { let p = 0; for (let i = 0; i < hipPoly.length; i++) { const a = hipPoly[i]; const b = hipPoly[(i + 1) % hipPoly.length]; p += Math.hypot(b[0] - a[0], b[1] - a[1]); } return p; })();
  // pencil: the hem girth the draft asks for (never less than the legs need); straight: the hip's
  const pencil = len && (sil === 'pencil' || (Number.isFinite(hemDraft) && hemDraft < hipG * 0.96));
  const sHem = pencil && Number.isFinite(hemDraft) ? clamp(hemDraft / hipG, 0.78, 1) : 1;
  // A-line (the capsule midi): straight from the hip to the join, then the drafted rings' own
  // widening below it (circ / hip girth at each ring, never narrower than straight, at most 1.5)
  const flare = len && rings && rings.length > 1 && (sil === 'a-line' || sil === 'flared') && hemDraft > hipG;
  const jr = len && len.joinRings && len.joinRings['skirt-length'];
  const yJoin = flare ? (jr && Number.isFinite(jr.y) ? jr.y : len.topY) : NaN;
  const flareAt = (y) => {
    if (!flare) return 1;
    const d = yJoin - y; if (!(d > 0)) return 1;
    let c = Number(rings[rings.length - 1].circ);
    for (let i = 1; i < rings.length; i++) {
      const a = rings[i - 1]; const b = rings[i];
      if (d <= Number(b.d)) { c = lerp(Number(a.circ), Number(b.circ), (d - Number(a.d)) / Math.max(1e-6, Number(b.d) - Number(a.d))); break; }
    }
    const c0 = Number(rings[0].circ);
    // the widening the draft adds below the join, on the hip girth the skirt hangs from
    return clamp(1 + (c - c0) / hipG, 1, 1.5);
  };
  // Below the fullest girth: the hip section tapered by sT(y) about its centre (x by s, z a little
  // less), unioned (convex hull) with the legs' floor. The floor at y is the hull of the grown leg
  // sections at y and at every height under it, so a knee that needs room drops the skirt straight
  // from the knee instead of printing as a bump, and the taper never cuts back in above it. The
  // radii are tabled per angle and smoothed along the height (sigma 4 cm), so the line turns gently
  // where the floor takes over: no ring, no step.
  const scaledAt = (s) => hipPoly.map(([x, z]) => [x * s, cz0 + (z - cz0) * lerp(1, s, 0.6)]);
  const taperAt = (y) => {
    const t = clamp((yFull - y) / Math.max(4, yFull - yHem), 0, 1);
    // a gentle start under the hip, then a straight taper to the hem
    const tau = t < 0.15 ? (t * t) / 0.3 : t - 0.075;
    return Math.max(lerp(1, sHem, clamp(tau / 0.925, 0, 1)), flareAt(y));
  };
  const NA = 144; const YB = 0.5;
  const q0 = Math.floor(yHem * 2) / 2 - 1; const NQ = Math.max(2, Math.ceil((yFull - q0) / YB) + 1);
  const angA = (a) => (a / NA) * 2 * Math.PI - Math.PI;
  const raw = new Float64Array(NQ * NA); const floorR = new Float64Array(NQ * NA);
  // (C2A) the mini alone and the A-line midi: an A-line from the hip (aLineTable); the pencil keeps
  // method A's straight-then-taper column below
  const aLine = !pencil ? aLineTable({ base, len, fit, hang, hipPoly, hipG, cz0, yFull, yHem, sil, NA, angA, q0, NQ, YB }) : null;
  if (aLine) { raw.set(aLine.R); floorR.set(aLine.floor); } else {
    let legPts = [];
    for (let i = 0; i < NQ; i++) {
      const q = q0 + i * YB;
      const sct = fit.polyAt(q);
      if (sct && sct.length >= 3) legPts = hull2(legPts.concat(grow(hull2(sct), SKIRT_HIP_EASE + 0.2)));
      const poly = legPts.length >= 3 ? hull2(scaledAt(taperAt(q)).concat(legPts)) : scaledAt(taperAt(q));
      for (let a = 0; a < NA; a++) {
        const t = angA(a); const dx = Math.cos(t); const dz = Math.sin(t);
        raw[i * NA + a] = Math.max(0, rayHit(poly, 0, cz0, dx, dz));
        floorR[i * NA + a] = legPts.length >= 3 ? Math.max(0, rayHit(legPts, 0, cz0, dx, dz)) : 0;
      }
    }
  }
  // above the table: the hang hull at the fullest girth (what the skirt is right above it)
  const topR = new Float64Array(NA);
  { const pT = grow(hang(yFull), easeAt(fit, yFull, SKIRT_HIP_EASE)); for (let a = 0; a < NA; a++) { const t = angA(a); topR[a] = Math.max(0, rayHit(pT, 0, cz0, Math.cos(t), Math.sin(t))); } }
  // the A-line table is smooth by construction: a short vertical smoothing only (the hip line)
  const SIG = (aLine ? 1.5 : 4) / YB; const KW = Math.ceil(3 * SIG); const sm = new Float64Array(NQ * NA);
  for (let i = 0; i < NQ; i++) for (let a = 0; a < NA; a++) {
    let acc = 0; let wsum = 0;
    for (let k = -KW; k <= KW; k++) { const w = Math.exp(-(k * k) / (2 * SIG * SIG)); const j = i + k; const v = j < 0 ? raw[a] : j >= NQ ? topR[a] : raw[j * NA + a]; acc += w * v; wsum += w; }
    // never inside the legs (with their ease)
    sm[i * NA + a] = Math.max(floorR[i * NA + a], acc / wsum);
  }
  // ... and a little round the circle (about 7.5 degrees) to soften the hull's corners
  const sm2 = new Float64Array(NQ * NA);
  for (let i = 0; i < NQ; i++) for (let a = 0; a < NA; a++) {
    let acc = 0; let wsum = 0;
    for (let k = -3; k <= 3; k++) { const w = Math.exp(-(k * k) / 4.5); acc += w * sm[i * NA + ((a + k + NA) % NA)]; wsum += w; }
    sm2[i * NA + a] = Math.max(floorR[i * NA + a], acc / wsum);
  }
  const radiusAt = (y, dx, dz) => {
    const f = clamp((y - q0) / YB, 0, NQ - 1); const i = Math.min(NQ - 2, Math.floor(f)); const fy = f - i;
    const g = ((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * NA; const a = Math.floor(g); const fa = g - a;
    const a0 = ((a % NA) + NA) % NA; const a1 = (a0 + 1) % NA;
    const r0 = lerp(sm2[i * NA + a0], sm2[i * NA + a1], fa); const r1 = lerp(sm2[(i + 1) * NA + a0], sm2[(i + 1) * NA + a1], fa);
    return lerp(r0, r1, fy);
  };
  const polys = new Map();
  const target = (y) => {
    const key = Math.round(y * 4);
    if (polys.has(key)) return polys.get(key);
    const poly = grow(hang(y), easeAt(fit, y, SKIRT_HIP_EASE));
    polys.set(key, poly);
    return poly;
  };
  for (const m of mods) {
    const P = m.mesh.positions;
    const ranges = partRanges(m);
    const dX = new Float64Array(P.length / 3); const dZ = new Float64Array(P.length / 3);
    const surf = new Uint8Array(P.length / 3);
    // the surface: the main (named) parts; strips and rolls follow it
    const main = ranges.filter((r) => r.p.name === m.kind || (r.p.grid && r.p.grid.rows > 3));
    for (const r of main) {
      for (let v = r.start; v < r.start + r.n; v++) {
        const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
        const w = 1 - smooth01((y - (fit.waistY - 9)) / 5); // the waist stays as drafted
        if (w <= 0) { surf[v] = 1; continue; }
        const rr = Math.hypot(x, z - cz0); if (rr < 1e-6) continue;
        const dx = x / rr; const dz = (z - cz0) / rr;
        const R = y >= yFull ? rayHit(target(y), 0, cz0, dx, dz) : radiusAt(y, dx, dz);
        if (!(R > 0)) continue;
        let nx = dx * R; let nz = cz0 + dz * R;
        [nx, nz] = clearOut(clearOf, nx, y, nz, dx, dz, 0.5);
        nx = lerp(x, nx, w); nz = lerp(z, nz, w);
        dX[v] = nx - x; dZ[v] = nz - z; surf[v] = 1;
      }
    }
    // attached parts follow the nearest surface vertex
    const src = []; const sx = []; const sz = [];
    for (let v = 0; v < P.length / 3; v++) if (surf[v]) { src.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); sx.push(dX[v]); sz.push(dZ[v]); }
    const srcP = Float64Array.from(src);
    for (const r of ranges) if (!main.includes(r)) followNearest(srcP, sx, sz, P, r.start, r.start + r.n);
    for (const t of Object.values(m.trims || {})) followNearest(srcP, sx, sz, t.positions, 0, t.positions.length / 3);
    for (let v = 0; v < P.length / 3; v++) if (surf[v]) { P[3 * v] += dX[v]; P[3 * v + 2] += dZ[v]; }
    m.luxeMoved = true;
    h.recomputeNormals(m.mesh, Infinity);
  }
  return true;
}

// ---- trousers / shorts -------------------------------------------------------------------------

function tailorTrousers(built, fit, h) {
  const sb = built.find((m) => m && m.kind === 'shorts-base');
  if (!sb) return false;
  const tl = built.find((m) => m && m.kind === 'trouser-leg');
  const mods = [sb, tl].filter(Boolean);
  const clearOf = typeof (fit.profile && fit.profile.clearance) === 'function' ? (q) => fit.profile.clearance(q) : null;
  const hang = hangHull(fit);
  const yCG = fit.crotchY - CROTCH_DROP;
  const zCG = fit.legAt(fit.crotchY - 1).cz;
  let yHem = Infinity;
  for (const m of mods) { const P = m.mesh.positions; for (let v = 1; v < P.length; v += 3) yHem = Math.min(yHem, P[v]); }
  // the hem: the drafted hem girth round the ankle (or the shorts' leg opening), on the leg's axis
  const rings = tl && tl.shape3d && Array.isArray(tl.shape3d.rings) ? tl.shape3d.rings : null;
  let hemC = rings && rings.length ? Number(rings[rings.length - 1].circ) : NaN;
  if (!Number.isFinite(hemC)) { const jr = sb.joinRings && sb.joinRings['trouser-leg']; hemC = jr && Number.isFinite(jr.circ) ? jr.circ : 60; }
  const kH = fit.legAt(yHem + 2);
  const rH = hemC / TAU;
  // legs wide enough to meet on the centre line all the way down (the capsule's wide legs): their
  // inner faces close square onto it like a pressed fold (see legAtY and layRow)
  const touch = tl ? clamp((WALL_X + 2 - (kH.cx - rH * 1.03)) / 2, 0, 1) : 0;
  // the half above the crotch: the hang hull of the torso, eased, x >= 0
  const Dcache = new Map();
  const D = (y) => {
    const key = Math.round(y * 4);
    if (!Dcache.has(key)) Dcache.set(key, halfProfile(grow(hang(y), easeAt(fit, y, SKIRT_HIP_EASE)), 0));
    return Dcache.get(key);
  };
  const Kb = (u) => (u < 1 ? (1 - u * u) ** 2 : 0);
  // just above the crotch point the centre seams turn under: a short, narrow fold at the front
  // and a longer one at the back (the front rise is the shorter curve); no pouch, no cleft above
  const pinched = (y) => {
    const d = D(y);
    const uF = clamp((y - yCG) / CURVE_F, 0, 1); const uB = clamp((y - yCG) / CURVE_B, 0, 1);
    const dipF = (1 - touch) * DIP_F * (1 - Math.sqrt(1 - (1 - uF) ** 2)); const dipB = (1 - touch) * DIP_B * (1 - Math.sqrt(1 - (1 - uB) ** 2));
    if (dipF < 1e-6 && dipB < 1e-6) return d;
    const wF = 3; const wB = 3.6;
    return { x: d.x, fr: d.fr.map((v, k) => v - dipF * Kb(d.x[k] / wF)), bk: d.bk.map((v, k) => v + dipB * Kb(d.x[k] / wB)) };
  };
  const top = pinched(yCG);
  const topD = D(yCG);
  /** The crotch section's front (side 1) or back (side 0) at x. */
  const topAt = (x, side) => {
    const xs = topD.x; const zs = side ? topD.fr : topD.bk;
    if (x <= xs[0]) return zs[0];
    if (x >= xs[K]) return zs[K];
    let k = 1; while (k < K && xs[k] < x) k++;
    const t = (x - xs[k - 1]) / Math.max(1e-9, xs[k] - xs[k - 1]);
    return lerp(zs[k - 1], zs[k], t);
  };
  let tFr = -Infinity; let tBk = Infinity; for (let k = 0; k <= K; k++) { tFr = Math.max(tFr, top.fr[k]); tBk = Math.min(tBk, top.bk[k]); }
  const ext0 = { xIn: WALL_X, xOut: top.x[K], zF: tFr, zB: tBk };
  const ext1 = { xIn: kH.cx - rH * 1.03, xOut: kH.cx + rH * 1.03, zF: kH.cz + rH / 1.03, zB: kH.cz - rH / 1.03 };
  // straight lines from the crotch to the hem that still clear the leg everywhere
  const span = Math.max(1, yCG - yHem);
  for (let y = yCG - 2; y >= yHem; y -= 1) {
    const t = (yCG - y) / span; if (t < 0.12) continue;
    const k = fit.legAt(y); const c = lerp(THIGH_EASE, HEM_EASE, smooth01((fit.crotchY - 8 - y) / 20));
    const need = (key, req, outward) => {
      const v = (req - ext0[key] * (1 - t)) / t;
      ext1[key] = outward ? Math.max(ext1[key], v) : Math.min(ext1[key], v);
    };
    need('xOut', k.cx + k.a + c, true); need('zF', k.cz + k.b + c, true); need('zB', k.cz - k.b - c, false);
    if (k.cx - k.a - c > WALL_X + 0.2) need('xIn', k.cx - k.a - c, false);
  }
  // a leg section: a pressed tube (squarer at the top, a rounded panel front and back and a crisp
  // turn into the inseam; rounder toward the hem) inside the crotch section scaled to the same
  // extents (the outer side falls from the hip's curve), the two joined by a smooth minimum
  const smin = (a, b, k = 2) => { const hh = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - hh * hh * k / 4; };
  // (C2A) legs that touch (the wide legs, the bermudas) part toward the hem: a narrow fork of light
  // between the two legs, so they read as trousers and never as a column skirt. Each leg's inner side
  // moves off the centre line by up to PART_CM / 2 and its outer side out by STANCE_CM (the stance),
  // the lost width going into its depth (a pressed leg hangs flatter side to side than front to
  // back), so the hem keeps the drafted girth. The wide legs stay one flat front down to 31.5 cm
  // below the join (the fork as method A, no groove), the bermudas part from the join.
  let yLegTop = -Infinity;
  if (tl) { const Q = tl.mesh.positions; for (let v = 1; v < Q.length; v += 3) yLegTop = Math.max(yLegTop, Q[v]); }
  const shortLegs = yHem > fit.kneeY - 8;
  const PART = touch > 0.5 && tl ? (shortLegs ? { top: yLegTop - 1, G: PART_SHORT_CM, st: 0.5 } : { top: yLegTop - WIDE_FLAT_CM, G: PART_CM, st: STANCE_CM }) : null;
  // the drafted leg girth at a height: the leg's rings laid evenly from the join to the hem
  const lr = tl && tl.shape3d && Array.isArray(tl.shape3d.rings) ? tl.shape3d.rings.map((r) => [Number(r.d), Number(r.circ)]).filter(([d, c]) => Number.isFinite(d) && Number.isFinite(c)) : [];
  const girthAt = lr.length > 1 ? (y) => {
    const dl = lr[lr.length - 1][0]; const d = clamp(((yLegTop - y) / Math.max(1, yLegTop - yHem)) * dl, 0, dl);
    let i = 1; while (i < lr.length - 1 && lr[i][0] < d) i++;
    return lerp(lr[i - 1][1], lr[i][1], clamp((d - lr[i - 1][0]) / Math.max(1e-6, lr[i][0] - lr[i - 1][0]), 0, 1));
  } : null;
  const partAt = (y) => (PART && y < PART.top ? smooth01((PART.top - y) / Math.max(1, PART.top - yHem)) : 0);
  // the wide legs' hem just breaks on the shoe: a soft forward fold over the instep
  const BREAK = touch > 0.5 && tl && !shortLegs;
  const breakAt = (y) => (BREAK ? BREAK_CM * Math.exp(-(((y - (yHem + 2.4)) / 1.7) ** 2)) : 0);
  const legAtY = (y) => {
    const t = clamp((yCG - y) / span, 0, 1);
    const e = { xIn: lerp(ext0.xIn, ext1.xIn, t), xOut: lerp(ext0.xOut, ext1.xOut, t), zB: lerp(ext0.zB, ext1.zB, t), zF: lerp(ext0.zF, ext1.zF, t) };
    const p = partAt(y);
    if (p > 0) {
      const w0 = e.xOut - Math.max(e.xIn, WALL_X);
      e.xIn = Math.max(e.xIn * (1 - p), WALL_X) + (p * PART.G) / 2;
      e.xOut += p * PART.st;
      const loss = w0 - (e.xOut - e.xIn);
      e.zF += loss * 0.5; e.zB -= loss * 0.5;
    }
    const tube = tubeProfile(e.xIn, e.xOut, e.zB, e.zF, lerp(lerp(6, 14, touch), 2.3, smooth01(t * lerp(1.4, 0.9, touch))), touch > 0.5 ? touch * (1 - p) : 0);
    const xm = topD.x[K]; const zs = (e.zF - e.zB) / Math.max(1e-6, ext0.zF - ext0.zB);
    for (let k = 0; k <= K; k++) {
      const xd = ((tube.x[k] - e.xIn) / Math.max(1e-6, e.xOut - e.xIn)) * xm;
      const dF = e.zB + (topAt(xd, 1) - ext0.zB) * zs; const dB = e.zB + (topAt(xd, 0) - ext0.zB) * zs;
      tube.fr[k] = smin(tube.fr[k], dF); tube.bk[k] = -smin(-tube.bk[k], -dB);
    }
    tube.fr[K] = tube.bk[K] = (tube.fr[K] + tube.bk[K]) / 2;
    // (C2A) where the legs part, each leg keeps the drafted girth (its rings, laid from the join to
    // the hem): the section deepens front to back about its centre until its girth is the ring's
    if (p > 0 && girthAt) {
      const want = girthAt(y);
      const cz = (e.zF + e.zB) / 2;
      const per = (k) => { let q = 0; const poly = profilePoly({ x: tube.x, fr: tube.fr.map((v) => cz + (v - cz) * k), bk: tube.bk.map((v) => cz + (v - cz) * k) }); for (let i = 0; i < poly.length; i++) { const a = poly[i]; const b = poly[(i + 1) % poly.length]; q += Math.hypot(b[0] - a[0], b[1] - a[1]); } return q; };
      let k = 1;
      for (let it = 0; it < 4; it++) { const g = per(k); if (!(g > 0)) break; k = clamp(k * (1 + ((want - g) / g) * 1.6), 0.8, 1.6); }
      k = lerp(1, k, p);
      for (let i = 0; i <= K; i++) { tube.fr[i] = cz + (tube.fr[i] - cz) * k; tube.bk[i] = cz + (tube.bk[i] - cz) * k; }
    }
    return tube;
  };
  const shapes = new Map();
  const shapeAt = (y) => {
    const key = Math.round(y * 8);
    if (shapes.has(key)) return shapes.get(key);
    let pr;
    if (y >= yCG) pr = pinched(y);
    else {
      const v = smooth01((yCG - y) / LEG_BLEND);
      pr = v >= 1 ? legAtY(y) : mixProfile(top, legAtY(y), v);
      pr.x = pr.x.map((x) => Math.max(x, WALL_X));
    }
    const s = { pr, poly: profilePoly(pr), c: profileCentre(pr), leg: y < yCG - 1 };
    s.brk = breakAt(y);
    s.creaseF = 0.32 * smooth01((yCG - 3 - y) / 8) * (1 - 0.7 * s.brk / BREAK_CM);
    s.creaseB = 0.16 * smooth01((yCG - 20 - y) / 10);
    shapes.set(key, s);
    return s;
  };
  // the shorts' column layout (garment-mesh SH): outer arc CB (q1) -> side -> CF (q3), then the wall
  const SHQ = { q1: 16, q3: 49 };
  if ((sb.mesh.grids || []).some((g) => g.rows > 3 && g.cols !== 65)) return false; // not the layout this pass knows
  const yWallLo = Number.isFinite(sb.extra && sb.extra.yc) ? sb.extra.yc - 0.01 : fit.crotchY - 6;
  const yBlendTop = fit.waistY - 4; const yBlendBot = fit.waistY - 10;
  // natural half-width of the inner arc on a leg (the 31 inner columns of 65, evenly round)
  const BETA_LEG = (Math.PI * 31) / 65;
  /**
   * Lay one ring row (x >= 0 side) onto the target by column: every shorts and trouser-leg ring
   * has the same 65 columns (garment-mesh SH / legRingAt): CB (16) -> back crease (24) -> side
   * (32 | 33, the vent pair, one point) -> front crease (41) -> CF (49), then the inner columns
   * (50 .. 64, 0 .. 15) back round to CB. Each column gets a fixed angle round the section's
   * centre (the creases exactly front and back, the side exactly out), so the columns run as
   * straight warp lines and nothing folds over; the corners follow the seam points above the
   * crotch and open to an even inner arc round each leg below it.
   */
  const layRow = (pts, y) => {
    const s = shapeAt(y);
    const [cx, cz] = s.c;
    const pr = s.pr;
    let tCF = Math.atan2(pr.fr[0] - cz, pr.x[0] - cx); let tCB = Math.atan2(pr.bk[0] - cz, pr.x[0] - cx);
    if (tCF < 0) tCF += TAU;
    if (tCB > 0) tCB -= TAU;
    if (tCF - tCB > TAU) { const m = (tCF + tCB + TAU) / 2; tCF = m; tCB = m - TAU; }
    const r = smooth01((yCG - y) / 12);
    tCF = clamp(lerp(tCF, Math.PI - BETA_LEG, r), Math.PI / 2 + 0.3, 1.5 * Math.PI);
    tCB = clamp(lerp(tCB, -Math.PI + BETA_LEG, r), -1.5 * Math.PI, -Math.PI / 2 - 0.3);
    // legs that touch (wide), below the crotch point: the CF and CB columns sit exactly on the
    // section's square corners onto the centre line (the front and back faces at the wall), so
    // the front stays one flat pressed plane across the centre; aimed at the profile's first
    // point (its inner side's middle, where the tube closes) they fell back onto the wall and the
    // fork read as a pulled-in dimple
    if (touch > 0.5 && y < yCG) {
      let zF = -Infinity; let zB = Infinity; let xF = pr.x[0]; let xB = pr.x[0];
      for (let k = 0; k <= K && pr.x[k] - pr.x[0] < 0.6; k++) {
        if (pr.fr[k] > zF) { zF = pr.fr[k]; xF = pr.x[k]; }
        if (pr.bk[k] < zB) { zB = pr.bk[k]; xB = pr.x[k]; }
      }
      let aF = Math.atan2(zF - cz, Math.max(pr.x[0], xF - 0.05) - cx); if (aF < 0) aF += TAU;
      let aB = Math.atan2(zB - cz, Math.max(pr.x[0], xB - 0.05) - cx); if (aB > 0) aB -= TAU;
      tCF = aF; tCB = aB;
    }
    const pin = (j, j0, j1, a0, a1) => a0 + ((j - j0) / (j1 - j0)) * (a1 - a0);
    // legs that touch (wide): the inner columns are spaced by arc length round the section, not
    // by angle, so the square corner onto the centre line gets its own columns and is not cut
    // across by one long triangle (which read as a groove opening at the crotch)
    let innerAt = null;
    if (s.leg && touch > 0.5) {
      const NS = 360; const a0 = tCF; const a1 = tCB + TAU; const L = [0]; const A = [a0];
      let prev = null;
      for (let i = 0; i <= NS; i++) {
        const a = a0 + ((a1 - a0) * i) / NS; const R = rayHit(s.poly, cx, cz, Math.cos(a), Math.sin(a));
        const q = [cx + Math.cos(a) * R, cz + Math.sin(a) * R];
        if (prev) { L.push(L[L.length - 1] + Math.hypot(q[0] - prev[0], q[1] - prev[1])); A.push(a); }
        prev = q;
      }
      const tot = L[L.length - 1];
      innerAt = (w) => {
        const target = (w / 32) * tot; let i = 1; while (i < L.length - 1 && L[i] < target) i++;
        const f = (target - L[i - 1]) / Math.max(1e-9, L[i] - L[i - 1]);
        return lerp(A[i - 1], A[i], clamp(f, 0, 1));
      };
    }
    const phi = pts.map((_, j0) => {
      const j = j0 % 65;
      if (j >= 16 && j <= 24) return pin(j, 16, 24, tCB, -Math.PI / 2);
      if (j > 24 && j <= 32) return pin(j, 24, 32, -Math.PI / 2, 0);
      if (j === 33) return 0;
      if (j > 33 && j <= 41) return pin(j, 33, 41, 0, Math.PI / 2);
      if (j > 41 && j <= 49) return pin(j, 41, 49, Math.PI / 2, tCF);
      const w = j >= 49 ? j - 49 : j + 16; // 1 .. 31 round the inner side
      return innerAt ? innerAt(w) : pin(w, 0, 32, tCF, tCB + TAU);
    });
    return phi.map((p, j) => {
      const dx = Math.cos(p); const dz = Math.sin(p);
      let R = rayHit(s.poly, cx, cz, dx, dz);
      if (!(R > 0)) return pts[j];
      if (s.leg) {
        const jj = j % 65;
        R += jj === 41 ? s.creaseF : jj === 24 ? s.creaseB : jj === 40 || jj === 42 ? 0.2 * s.creaseF : jj === 23 || jj === 25 ? 0.2 * s.creaseB : 0;
        if (s.brk > 0 && jj >= 35 && jj <= 47) R += s.brk * Math.cos(((jj - 41) / 7) * (Math.PI / 2)) ** 2;
      }
      let nx = cx + dx * R; let nz = cz + dz * R;
      if (nx > WALL_X + 0.3) [nx, nz] = clearOut(clearOf, nx, y, nz, dx, dz, 0.55);
      // legs that touch meet on the centre line itself (no hairline gap between the halves, which
      // showed the light behind as a pale line down the centre; their inner walls are dropped)
      return [Math.max(nx, y < yCG && touch <= 0.5 ? WALL_X : 0), nz];
    });
  };
  for (const m of mods) {
    const P = m.mesh.positions;
    const dX = new Float64Array(P.length / 3); const dZ = new Float64Array(P.length / 3);
    const done = new Uint8Array(P.length / 3);
    const grids = m.mesh.grids || [];
    // main grids: every row is a ring at one height
    const mains = grids.filter((g) => g.rows > 3);
    for (const g of mains) {
      const C1 = g.cols + 1;
      for (let i = 0; i < g.rows; i++) {
        const o = g.start + i * C1;
        const y = P[3 * o + 1];
        const w = y >= yBlendTop ? 0 : y <= yBlendBot ? 1 : smooth01((yBlendTop - y) / (yBlendTop - yBlendBot));
        const sgn = P[3 * (o + Math.floor(C1 / 2))] < 0 ? -1 : 1;
        const pts = []; for (let j = 0; j < C1; j++) pts.push([sgn * P[3 * (o + j)], P[3 * (o + j) + 2]]);
        const wall = m === sb && y >= yWallLo;
        const out = w > 0 && g.cols === 65 ? layRow(pts, y) : pts;
        // the centre wall is hidden (and not drawn) only well above the crotch point
        if (m === sb && m.mesh.hidden) for (let j = 0; j < C1; j++) { const jj = j % g.cols; m.mesh.hidden[o + j] = y > yCG + 1.5 && !(jj >= SHQ.q1 && jj <= SHQ.q3) ? 1 : 0; }
        for (let j = 0; j < C1; j++) {
          const v = o + j;
          dX[v] = lerp(pts[j][0], out[j][0], w) * sgn - P[3 * v]; dZ[v] = lerp(pts[j][1], out[j][1], w) - P[3 * v + 2];
          done[v] = 1;
        }
      }
    }
    // hem rolls (two-row grids under a main grid): each column moves with the main grid's last row
    for (const g of grids.filter((q) => q.rows <= 3)) {
      const C1 = g.cols + 1;
      const yR = P[3 * g.start + 1]; const xs = Math.sign(P[3 * g.start] || 1);
      const host = mains.find((q) => q.cols === g.cols && Math.abs(P[3 * (q.start + (q.rows - 1) * C1) + 1] - yR) < 0.05 && Math.sign(P[3 * (q.start + (q.rows - 1) * C1)] || 1) === xs);
      for (let i = 0; i < g.rows; i++) for (let j = 0; j < C1; j++) {
        const v = g.start + i * C1 + j;
        if (host) { const hv = host.start + (host.rows - 1) * C1 + j; dX[v] = dX[hv]; dZ[v] = dZ[hv]; done[v] = 1; }
      }
    }
    const src = []; const sx = []; const sz = [];
    for (let v = 0; v < P.length / 3; v++) if (done[v]) { src.push(P[3 * v], P[3 * v + 1], P[3 * v + 2]); sx.push(dX[v]); sz.push(dZ[v]); }
    const srcP = Float64Array.from(src);
    // anything else (clipped design hems, trims) follows the nearest surface vertex
    const rest = []; for (let v = 0; v < P.length / 3; v++) if (!done[v]) rest.push(v);
    if (rest.length) { const lo = rest[0]; const hi = rest[rest.length - 1] + 1; followNearest(srcP, sx, sz, P, lo, hi); }
    for (const [k, t] of Object.entries(m.trims || {})) {
      if (k === 'seam' && m.kind === 'trouser-leg') { delete m.trims[k]; continue; } // the crease is in the cloth now
      followNearest(srcP, sx, sz, t.positions, 0, t.positions.length / 3);
    }
    for (let v = 0; v < P.length / 3; v++) if (done[v]) { P[3 * v] += dX[v]; P[3 * v + 2] += dZ[v]; }
    m.luxeMoved = true;
    // legs that touch: the triangles lying wholly on the centre plane (the two halves' inner walls,
    // 2 x WALL_X apart and facing each other) are never seen between the legs, and where the fork
    // opens a little in front of them they z-fight; they are dropped
    if (touch > 0.5) {
      const I = m.mesh.indices; const keep = [];
      const onWall = (v) => Math.abs(P[3 * v]) <= WALL_X + 0.03 && P[3 * v + 1] < yCG + 2;
      for (let t = 0; t < I.length; t += 3) if (!(onWall(I[t]) && onWall(I[t + 1]) && onWall(I[t + 2]))) keep.push(I[t], I[t + 1], I[t + 2]);
      if (keep.length !== I.length) m.mesh.indices = Uint32Array.from(keep);
    }
    h.recomputeNormals(m.mesh, Infinity);
    weldCentre(m.mesh);
  }
  return true;
}

/** The two halves meet on the centre line (CF / CB seams): coincident points share one normal. */
function weldCentre(mesh) {
  const P = mesh.positions; const N = mesh.normals; const map = new Map();
  for (let v = 0; v < P.length / 3; v++) {
    if (Math.abs(P[3 * v]) > 0.08) continue;
    const k = `${Math.round(P[3 * v + 1] / 0.02)},${Math.round(P[3 * v + 2] / 0.02)}`;
    let e = map.get(k); if (!e) { e = []; map.set(k, e); } e.push(v);
  }
  for (const e of map.values()) {
    if (e.length < 2) continue;
    let y = 0; let z = 0; for (const v of e) { y += N[3 * v + 1]; z += N[3 * v + 2]; }
    const l = Math.hypot(y, z) || 1;
    for (const v of e) { N[3 * v] = 0; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l; }
  }
}

/**
 * (method A) Re-lay the worn lower pieces so they hang. Returns the kinds it tailored
 * ({ skirt, trousers }); garment-mesh skips its older shrink-wrap passes for those.
 */
export function tailorLower(built, fit, helpers) {
  return { skirt: tailorSkirt(built, fit, helpers), trousers: tailorTrousers(built, fit, helpers) };
}

export const _test = { hull2, grow, zRange, rayHit, halfProfile, tubeProfile, profilePoly, hangHull, fullestY, CROTCH_DROP };
