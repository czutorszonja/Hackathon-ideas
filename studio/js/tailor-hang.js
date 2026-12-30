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
/**
 * The cloth a built piece is drawn in (garment-mesh clothOfDraft; cloth.js): its factors k (1 in
 * the cloth it was designed in), the class it follows now and the class it was designed in. step(T)
 * is the class move for a table T of per-class multipliers: T[now] / T[designed], 1 unless the
 * cloth moved, so every piece in its own cloth is laid exactly as before.
 */
const HAND_ONE = Object.freeze({ foldCount: 1, foldDepth: 1, flareHold: 1, puffHold: 1, creaseHold: 1, sag: 1, motion: 1 });
function clothOfBuilt(m) {
  const design = (m && m.shape3d && m.shape3d.design && m.shape3d.design.drape) || 'medium';
  const c = m && m.cloth; const drape = (c && c.drape) || design; const moved = !!(c && c.moved);
  const step = (T) => (moved ? (T[drape] ?? 1) / (T[design] ?? 1) : 1);
  return { k: (c && c.k) || HAND_ONE, drape, design, moved, step };
}
// per class: how deep and how many the folds, how pressed a tube, how much of a flare is held
const FOLD_DEPTH = Object.freeze({ fluid: 1, medium: 1, crisp: 0.7 });
const FOLD_COUNT = Object.freeze({ fluid: 1.33, medium: 1, crisp: 0.85 });
const FLUTE_MAX_CM = 3.2;  // a skirt's flute at most this deep either side of its mean line
/** A smooth max: b where it clears a by k, a where it is under, rounded between (no hard facet). */
const smax = (a, b, k) => { if (b - a >= k) return b; if (a - b >= k) return a; const h = 0.5 + 0.5 * (b - a) / k; return lerp(a, b, h) + k * h * (1 - h); };
const PRESS = Object.freeze({ fluid: 0.55, medium: 1, crisp: 1.1 });
// (the crepe's flutes already take up about 7 % of its cone: a fluid cloth must fall well inside that
// to read as one; it keeps half of the flare's slack at the hem)
const HOLD = Object.freeze({ fluid: 0.5, medium: 1, crisp: 1.15 });
const HEM_WAVE = Object.freeze({ fluid: 1.3, medium: 1, crisp: 0.7 });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

const WALL_X = 0.06;      // the two trouser halves meet at |x| = this (garment-mesh WALL_X)
const CROTCH_DROP = 2.75; // cloth crotch point below the body crotch (cm)
const CURVE_F = 3;        // the front seam turns under over this height above the crotch point ...
const CURVE_B = 5.5;      // ... the back seam over this (the back rise is the longer curve; CFA 4.5 -> 5.5)
const DIP_F = 2.2;        // how far the seam point draws back from the front / back plane there
const DIP_B = 2.0;        // (CFA 3.0 -> 2.0: a cleft showed at the back crotch)
const TAPERED = 0.7;      // a leg whose hem is less than this share of its top is a slim leg
const COLUMN_TURN_CM = 21; // the front and back seam's columns turn in to the inseam over this height (12: they swung round the leg's inner corner
                           // within 4 cm and the triangles cut it: a fold at the inner thigh, open as a tear on fuller figures)
const LEG_BLEND = 7;      // below the crotch point the legs part: the fork rounds into two tubes (CFA 5 -> 7)
const K = 48;             // samples across a half section (front and back profiles)
const HEM_EASE = 0.9;     // the leg tube clears the leg by at least this at the knee and calf
const THIGH_EASE = 1.4;   // ... and this at the thigh
const HIP_SIG_CM = 2.2;      // how softly the skirt's line turns over the hip and the seat
const SKIRT_HIP_EASE = 1.0;  // radial ease at the hip (girth + ~6 cm)
const WAIST_EASE = 0.5;
// (C4A) legs wide enough to touch (the wide legs, the bermudas) are two pressed tubes from the fork
const PART_CM = 3.2;       // the wide legs: the gap between the two hems (a fork of light from the crotch)
const PART_SHORT_CM = 2.8; // the bermudas: the gap between the two hems at the knee
const WIDE_ASPECT = 0.85;  // a pressed wide leg hangs a little deeper (crease to crease) than it is wide (FU1A 0.62 -> 0.85: at 0.62 it was a deep box that read no wider than the slim leg from the front)
const SHORT_ASPECT = 0.88; // ... the bermudas rounder (CFA 0.74 -> 0.88: a deep box in side view)
const OUT_IN_CM = 2.0;     // the outer hem at least this inside the hip: the leg falls from the thigh (CFA 1.4 -> 2.0)
const WIDE_OUT_IN_CM = 0.42; // (FU1A) the wide legs' outer hem: straight down from the hip, this far inside the body's hip line
const SHORT_HEM_EASE = 13; // (CFA) the bermudas' hem at most the knee's girth + this (the draft's stood far off the knee; the judge's +9 read as a slim short)
const HIP_ROUND = 0.3;     // (CFA) the shorts' hip section: this far toward an ellipse (no square hip corners)
const SLIM_CLEAR_CM = 0.75; // slim legs: the cloth's line this far off the thigh, knee and calf
const SLIM_EASE_CM = 3.5; // ... its turns eased over this much
// legs cut fuller at the hem than at the zip (the floor-length wide legs, a flare): what the hem adds to a
// straight fall from the hip goes a little outwards and to the front and back, the rest into soft folds
const FULL_LEG = 1.03;       // a leg this much fuller somewhere than at its join falls this way
const FULL_OUT = 0.2;        // cm outwards per cm of extra girth (a crisp cloth stands out more: x 1.4)
const PUFF = [0.3, 0.13];    // a balloon rounds out both ways instead
const FULL_DEEP = 0.06;      // ... and to the front, and to the back
const LEG_FOLDS = 7;
const LEG_FOLD_MAX = 1.9;    // a fold at the hem at most this deep (cm either side of the ring)
const LEG_FOLD_FROM = 34;    // the folds grow from nothing at the zip to full over this many cm
export const FLOOR_HEM_CM = 5.5; // a hem this low hides the figure's feet (preview3d.js standIn), and
export const FEET_CM = 9;        // the feet are the figure below this height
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
function tubeProfile(xIn, xOut, zB, zF, n = 2.25) {
  const x = new Float64Array(K + 1); const fr = new Float64Array(K + 1); const bk = new Float64Array(K + 1);
  const cz = (zF + zB) / 2; const b = (zF - zB) / 2;
  for (let k = 0; k <= K; k++) {
    const c = Math.cos((Math.PI * k) / K);
    let s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(c), n)), 1 / n);
    x[k] = lerp(xIn, xOut, cosSpace(k)); fr[k] = cz + b * s; bk[k] = cz - b * s;
  }
  return { x, fr, bk };
}
/** The length round a closed polygon. */
function polyLength(poly) { let q = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i]; const b = poly[(i + 1) % poly.length]; q += Math.hypot(b[0] - a[0], b[1] - a[1]); } return q; }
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

/** The angle a share r of the way from angle a to angle b, measured along the section (side -1: angles counted the other way round). */
function slideAlong(poly, cx, cz, a, b, r, side = 1) {
  const N = 40; const at = []; let len = 0; let px = 0; let pz = 0;
  for (let i = 0; i <= N; i++) {
    const t = a + ((b - a) * i) / N; const dx = Math.cos(t); const dz = side * Math.sin(t); const R = Math.max(0, rayHit(poly, cx, cz, dx, dz)); const x = R * dx; const z = R * dz;
    if (i) len += Math.hypot(x - px, z - pz);
    at.push(len); px = x; pz = z;
  }
  const want = r * len; let i = 1; while (i < N && at[i] < want) i++;
  return a + ((b - a) * (i - 1 + (want - at[i - 1]) / Math.max(1e-9, at[i] - at[i - 1]))) / N;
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
// the mini alone hangs at the girth it is cut to (its drafted hem, the 104 cm join in band A). It was drawn 10 cm wider
// than its own pattern (1.17 x the hip), so the same mini changed shape when a length was zipped on.
const MINI_DEPTH_CM = -0.6;  // front to back its hem against the hip's depth, either side (a little nearer: it hangs from the seat)
// (MI2) the mini alone hangs soft, like the midi (it read as a crisp trapezoid with square hem corners):
// (MP) the side line from the hip to the hem: its spread rate (girth per cm) runs as t^MINI_RISE (1 - t)^MINI_EASE
// + MINI_SLOPE_HEM (t = 0 at the fullest hip, 1 at the hem): it leaves the hip tangent (no knot to shade as
// a band there), flares soonest about a third of the way down and eases into the hem, one convex curve
// over most of its length (MI2's cubic spread almost evenly and read as a straight-sided trapezoid)
const MINI_RISE = 0.4;
const MINI_EASE = 4.2;
const MINI_SIG_CM = 2.5;    // (MP) the mini's table smoothed this much along the height (1.5 left a soft knot at the hip) ...
const MINI_SLOPE_HEM = 0.06; // ... its rate at the hem, as a share of the mean (the hem never a cylinder)
const MINI_FLUTES = 6;       // very soft shallow flutes at the hem, crests at the side seams and either side of the centre
                             // front (a trough at the side, as the midi's, pulled the short hem in: it read as a column)
const MINI_FLUTE_CM = 0.6;   // ... this deep at the hem, growing from the hip (the midi: FLUTE_CM)
const MINI_TURN_CM = 0.62;   // the hem turns under at the sides over its last MINI_TURN_H cm: a rounded corner from the front
const MINI_TURN_H = 2.8;
const MINI_SIDE_LIFT_CM = 0.7; // the hem rises this much at the side seams (an elliptical hem, no square corner) ...
const MINI_HEM_WAVE_CM = 0.22; // ... and rises and falls +-this with the flutes (the outward folds a little lower)
const MINI_HEM_H = 6;          // over its last this many cm
const FLUTES = 6;            // the A-line midi: soft flutes (5-7) ... (CFA 6 -> 7; FU1A 7 -> 6: with seven, a grey slit
                             // opened at the front-right hem in every pose; six flutes at the same depth close it)
// ... this deep at the hem (CFA 1.4 -> 2.4, over C2A's 1.5 cap: at full figure 1.5 read as a stiff
// cone, "the skirt has more flow" was not delivered; logged for BUILD-CAPSULE)
const FLUTE_CM = 2.4;
const HEM_WAVE_CM = 0.5;     // (CFA) the midi's hem rises and falls +-this with the flutes (a dead level ring read stiff)
const ROUND_MIX = 0.9;       // how far the section rounds from the hip's hull to an ellipse by the join
const ROUNDER = 0.35;        // ... an ellipse rounder than the hip (CFA 0.22 -> 0.35: an ellipse, not a rounded box)
const PENCIL_HEM_MAX = 0.90; // (CFA) the pencil's hem at most this x the hip girth (0.96 read straight)
const PENCIL_ROUND = 0.5;    // (CFA) the pencil's section mixes this far to the rounder ellipse (no box corners at the hem)

/**
 * The mini alone and the A-line midi (BUILD-CAPSULE §4 C2A 1-2): below the fullest hip the skirt
 * falls as an A-line, never a cylinder. The girth grows from the hip's (the hang hull, eased) to the
 * drafted base hem at the 36 cm join (the mini, a slight A-line) and on along the drafted rings of an
 * A-line length (the midi), one monotone curve; the section rounds from the hip's hull to an ellipse
 * a little rounder than the hip (no box corners at the side seams). (MI2) The mini alone hangs soft,
 * like the midi: one cubic side line easing toward the hem, very shallow flutes (MINI_FLUTES), the hem
 * turned under at the sides (and, in tailorSkirt, lifted there: rounded corners); the midi soft
 * flutes (FLUTES, at most FLUTE_CM deep, growing to the hem, levels unchanged). Never inside the legs' hull (with ease): it swings clear, no knee print.
 * Returns the radius table round (0, cz0) per row and angle, and the legs' floor.
 */
/** (MP) the mini alone: girth below the fullest hip, s cm down (sHem to the hem), from g0 to g1 (see MINI_RISE). */
function miniSpread(sHem, g0, g1) {
  const K = 64; const cum = new Float64Array(K + 1);
  const rate = (t) => Math.pow(t, MINI_RISE) * Math.pow(1 - t, MINI_EASE);
  let mean = 0; for (let k = 0; k < K; k++) mean += rate((k + 0.5) / K) / K;
  const r = (t) => rate(t) + MINI_SLOPE_HEM * mean;
  for (let k = 0; k < K; k++) cum[k + 1] = cum[k] + r((k + 0.5) / K) / K;
  const tot = cum[K];
  return (s) => {
    const t = s / Math.max(1e-6, sHem);
    if (t >= 1) return g1 + (g1 - g0) * (MINI_SLOPE_HEM * mean / tot) * (t - 1);
    const f = clamp(t, 0, 1) * K; const k = Math.min(K - 1, Math.floor(f));
    return g0 + (g1 - g0) * lerp(cum[k], cum[k + 1], f - k) / tot;
  };
}

function aLineTable({ base, len, fit, hipPoly, hipG, cz0, yFull, yHem, sil, NA, angA, q0, NQ, YB }) {
  // the cloth (cloth.js): a fluid cloth lets the flare fall toward the legs and breaks the surplus
  // into deeper flutes; a crisp one stands the drafted cone; the capsule's crepe as before
  const CL = clothOfBuilt(len || base); const KH = CL.k;
  const hold = clamp(CL.step(HOLD) * KH.flareHold, 0.45, 1);
  // (128 columns round the skirt: a flute needs about ten to draw as a curve)
  const nFlutes = clamp(Math.round(FLUTES * CL.step(FOLD_COUNT) * KH.foldCount), 4, 12);
  // the flutes' least depth: the crepe's, at six; more flutes share the same crinkle (depth as
  // 1 / count); fewer (a crisp cloth) are no deeper for it
  const fluteCm = FLUTE_CM * Math.min(1, FLUTES / nFlutes) * CL.step(FOLD_DEPTH) * KH.foldDepth; const miniFluteCm = MINI_FLUTE_CM * CL.step(FOLD_DEPTH) * KH.foldDepth;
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
  // (MP) the mini alone: one convex spread from the hip's girth to the hem's (miniSpread)
  const C = len ? monotone1(xs, ys) : miniSpread(xs[1], ys[0], ys[1]);
  // shapes, per angle: the hip's hull and the rounder ellipse, each scaled to a unit girth
  let xm = 0; let zlo = Infinity; let zhi = -Infinity;
  for (const [x, z] of hipPoly) { xm = Math.max(xm, Math.abs(x)); zlo = Math.min(zlo, z); zhi = Math.max(zhi, z); }
  let asp = lerp(xm / Math.max(1, (zhi - zlo) / 2), 1, ROUNDER);
  // the mini alone: the pattern puts its extra girth in at the side seams (the centre lines are straight), so front and
  // back hang as deep as the hip and the hem widens to the sides: the ellipse of that depth that goes round the cut hem
  if (!len) {
    const b = (zhi - zlo) / 2 + MINI_DEPTH_CM; const round = (a) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    let lo = b; let hi = 2 * b; for (let i = 0; i < 24; i++) { const a = (lo + hi) / 2; if (round(a) < Cj) lo = a; else hi = a; }
    asp = lo / b;
  }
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
    const m = len ? ROUND_MIX * smooth01(s / Math.max(4, yFull - yJ)) : clamp((girth - hipG) / Math.max(0.5, Cj - hipG), 0, 1);
    const u = flare ? clamp((yJ - y) / Math.max(1, yJ - yHem), 0, 1) : 0;
    const flute = flare ? fluteCm * Math.pow(u, 1.1) : 0;
    // (MI2) the mini alone: soft flutes growing from the hip, and the hem turned under at the sides
    const mu = !len ? clamp((yFull - y) / Math.max(1, yFull - yHem), 0, 1) : 0;
    const mFlute = !len ? miniFluteCm * Math.pow(mu, 2.5) : 0;
    const turn = !len ? MINI_TURN_CM * Math.pow(smooth01((yHem + MINI_TURN_H - y) / MINI_TURN_H), 2) : 0;
    // the line the cloth holds: all of the drafted girth in a crisp cloth; in a softer one the flare
    // falls part of the way back toward the hip's line, and the surplus goes into the flutes
    const held = hold < 1 && flare ? hipG + (girth - hipG) * lerp(1, hold, u) : girth;
    // the legs' floor at this height (with their ease): a flute's trough drapes over the leg, never
    // into it, and rounds onto it (a hard clamp stood as a flat facet in the hem)
    for (let a = 0; a < NA; a++) { const t = angA(a); floor[i * NA + a] = legPts.length >= 3 ? Math.max(0, rayHit(legPts, 0, cz0, Math.cos(t), Math.sin(t))) : 0; }
    const onFloor = (a, r) => (floor[i * NA + a] > 0 ? smax(floor[i * NA + a], r, 1.2) : r);
    // the ring: a mean line between the held line (t = 0) and the drafted cone (t = 1), flutes of
    // depth A about it; it must measure the drafted girth. The cloth hangs no closer than its hold
    // and no wider than its draft: when the least flutes alone take up more than the slack at the
    // held line, the mean line opens toward the cone; when they take up less, they deepen (to a cap;
    // past it the ring is scaled out). A crisp cloth (held = girth) keeps the cone, scaled as before.
    const ringAt = (A, t) => { const g = held + (girth - held) * t; for (let a = 0; a < NA; a++) { const th = angA(a) - Math.PI / 2; row[a] = onFloor(a, g * lerp(rH[a], rE[a], m) + A * Math.cos(nFlutes * th) + mFlute * Math.cos(MINI_FLUTES * th + Math.PI)); } return perim(row); };
    let A = flute; let t = 0;
    if (held < girth - 1e-6) {
      if (ringAt(flute, 0) > girth) {
        if (ringAt(flute, 1) > girth) t = 1;
        else { let lo = 0; let hi = 1; for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2; if (ringAt(flute, mid) < girth) lo = mid; else hi = mid; } t = hi; }
      } else {
        let lo = flute; let hi = Math.max(flute, FLUTE_MAX_CM);
        if (ringAt(hi, 0) > girth) for (let it = 0; it < 16; it++) { const mid = (lo + hi) / 2; if (ringAt(mid, 0) < girth) lo = mid; else hi = mid; }
        A = hi;
      }
    }
    ringAt(A, t);
    // (what the flutes could not take up, or took up beyond the cone: the ring is scaled to the drafted girth)
    const k = girth / perim(row);
    for (let a = 0; a < NA; a++) {
      const t = angA(a);
      const sd = Math.cos(t); // 1 at the side seams (x), 0 at centre front and back
      R[i * NA + a] = onFloor(a, row[a] * k - turn * (0.6 + 0.4 * sd * sd));
    }
  }
  return { R, floor, yJoin: yJ, nFlutes, waveCm: HEM_WAVE_CM * CL.step(HEM_WAVE) * KH.sag };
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
  const sHem = pencil && Number.isFinite(hemDraft) ? Math.min(clamp(hemDraft / hipG, 0.78, 1), PENCIL_HEM_MAX) : 1;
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
    // (CFA) the taper starts at the fullest hip (the 0.15 lead-in kept it straight too long)
    // (FU2A) flareAt is 1 off an A-line, and max(.., 1) held the pencil straight: it never tapered
    return flare ? Math.max(lerp(1, sHem, t), flareAt(y)) : lerp(1, sHem, t);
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
      // (CFA) the pencil's section rounds toward an ellipse of the same girth (rounder than the hip),
      // more so toward the hem: no box corners at the side seams; never inside the legs' floor
      if (pencil) {
        const m = PENCIL_ROUND * smooth01((yFull - q) / Math.max(4, yFull - yHem));
        if (m > 0) {
          const rr = raw.subarray(i * NA, (i + 1) * NA);
          const per = (R) => { let p = 0; for (let a = 0; a < NA; a++) { const b = (a + 1) % NA; const t0 = angA(a); const t1 = angA(b); p += Math.hypot(R[b] * Math.cos(t1) - R[a] * Math.cos(t0), R[b] * Math.sin(t1) - R[a] * Math.sin(t0)); } return p; };
          let xm = 0; let zm = 0; for (let a = 0; a < NA; a++) { const t = angA(a); xm = Math.max(xm, Math.abs(rr[a] * Math.cos(t))); zm = Math.max(zm, Math.abs(rr[a] * Math.sin(t))); }
          const asp = lerp(xm / Math.max(1, zm), 1, ROUNDER);
          const el = new Float64Array(NA); for (let a = 0; a < NA; a++) { const t = angA(a); el[a] = asp / Math.hypot(Math.cos(t), asp * Math.sin(t)); }
          const k = per(rr) / Math.max(1e-6, per(el));
          for (let a = 0; a < NA; a++) rr[a] = Math.max(floorR[i * NA + a], lerp(rr[a], el[a] * k, m));
        }
      }
    }
  }
  // above the table, up to the waist: the hang hull, its ease growing from the waist's to the full
  // hip's, in the same table: one continuous line from the waist over the hip to the hem (two shapes
  // that met at the fullest hip left a ledge across the front, and the hull's half-centimetre steps
  // showed as a stepped side)
  const NT = NQ + Math.max(1, Math.ceil((fit.waistY + 2 - (q0 + (NQ - 1) * YB)) / YB));
  const upR = new Float64Array((NT - NQ) * NA);
  for (let i = NQ; i < NT; i++) {
    const y = Math.min(fit.waistY, q0 + i * YB);
    const pT = grow(hang(y), lerp(WAIST_EASE, SKIRT_HIP_EASE, smooth01((fit.waistY - y) / Math.max(4, fit.waistY - yFull))));
    for (let a = 0; a < NA; a++) { const t = angA(a); upR[(i - NQ) * NA + a] = Math.max(0, rayHit(pT, 0, cz0, Math.cos(t), Math.sin(t))); }
  }
  // the A-line table is smooth by construction: a short vertical smoothing only (the hip line)
  const mini = !!(aLine && !len);
  const sm = new Float64Array(NT * NA);
  // the legs' floor comes in over the first 6 cm under the fullest hip (at full strength there it stood
  // 0.3 cm outside the smoothed line, a ledge)
  const floorAt = (i, a) => (i < NQ ? floorR[i * NA + a] - 0.6 * (1 - smooth01((yFull - q0 - i * YB) / 6)) : 0);
  for (let i = 0; i < NT; i++) {
    const SIG = lerp(mini ? MINI_SIG_CM : aLine ? 1.5 : 4, HIP_SIG_CM, smooth01((q0 + i * YB - yFull + 6) / 6)) / YB; const KW = Math.ceil(3 * SIG);
    for (let a = 0; a < NA; a++) {
      let acc = 0; let wsum = 0;
      for (let k = -KW; k <= KW; k++) { const w = Math.exp(-(k * k) / (2 * SIG * SIG)); const j = Math.min(NT - 1, i + k); const v = j < 0 ? raw[a] : j >= NQ ? upR[(j - NQ) * NA + a] : raw[j * NA + a]; acc += w * v; wsum += w; }
      // never inside the legs (with their ease)
      sm[i * NA + a] = Math.max(floorAt(i, a), acc / wsum);
    }
  }
  // ... and a little round the circle (about 7.5 degrees) to soften the hull's corners
  const sm2 = new Float64Array(NT * NA);
  for (let i = 0; i < NT; i++) for (let a = 0; a < NA; a++) {
    let acc = 0; let wsum = 0;
    for (let k = -3; k <= 3; k++) { const w = Math.exp(-(k * k) / 4.5); acc += w * sm[i * NA + ((a + k + NA) % NA)]; wsum += w; }
    sm2[i * NA + a] = Math.max(floorAt(i, a), acc / wsum);
  }
  const radiusAt = (y, dx, dz) => {
    const f = clamp((y - q0) / YB, 0, NT - 1); const i = Math.min(NT - 2, Math.floor(f)); const fy = f - i;
    const g = ((Math.atan2(dz, dx) + Math.PI) / (2 * Math.PI)) * NA; const a = Math.floor(g); const fa = g - a;
    const a0 = ((a % NA) + NA) % NA; const a1 = (a0 + 1) % NA;
    const r0 = lerp(sm2[i * NA + a0], sm2[i * NA + a1], fa); const r1 = lerp(sm2[(i + 1) * NA + a0], sm2[(i + 1) * NA + a1], fa);
    return lerp(r0, r1, fy);
  };
  // a hem at the floor hangs straight past the toes, which are not drawn under it (preview3d.js standIn): held off them,
  // it had a bump over each foot
  const feetY = yHem < FLOOR_HEM_CM ? FEET_CM : -Infinity;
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
        const R = radiusAt(y, dx, dz);
        if (!(R > 0)) continue;
        let nx = dx * R; let nz = cz0 + dz * R;
        if (y > feetY) [nx, nz] = clearOut(clearOf, nx, y, nz, dx, dz, 0.5);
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
    // (CFA) the A-line midi's hem rises and falls with its flutes (+-HEM_WAVE_CM, the outward folds
    // hanging a little lower), over its last 12 cm: every vertex of the piece, rolls and trims too
    if (aLine && flare && len && m === len) {
      const wave = (Q) => { for (let v = 0; v < Q.length / 3; v++) { const y = Q[3 * v + 1]; const w = smooth01((yHem + 12 - y) / 12); if (w <= 0) continue; const th = Math.atan2(Q[3 * v + 2] - cz0, Q[3 * v]) - Math.PI / 2; Q[3 * v + 1] = y - aLine.waveCm * w * Math.cos(aLine.nFlutes * th); } };
      wave(P);
      for (const t of Object.values(m.trims || {})) if (t && t.positions) wave(t.positions);
    }
    // (MI2) the mini alone: an elliptical hem, rising a little at the side seams (a rounded corner from
    // the front, not a square one) and softly with its flutes, over its last MINI_HEM_H cm (rolls and trims too)
    if (aLine && !len && m === base) {
      const lift = (Q) => { for (let v = 0; v < Q.length / 3; v++) { const y = Q[3 * v + 1]; const w = smooth01((yHem + MINI_HEM_H - y) / MINI_HEM_H); if (w <= 0) continue; const x = Q[3 * v]; const dz = Q[3 * v + 2] - cz0; const r = Math.hypot(x, dz); if (r < 1e-6) continue; const sd = x / r; const th = Math.atan2(dz, x) - Math.PI / 2; Q[3 * v + 1] = y + w * (MINI_SIDE_LIFT_CM * sd * sd - MINI_HEM_WAVE_CM * Math.cos(MINI_FLUTES * th + Math.PI)); } };
      lift(P);
      for (const t of Object.values(m.trims || {})) if (t && t.positions) lift(t.positions);
    }
    m.luxeMoved = true;
    h.recomputeNormals(m.mesh, Infinity);
  }
  return true;
}

// ---- trousers / shorts -------------------------------------------------------------------------

function tailorTrousers(built, fit, h, yFrom = Infinity) {
  const sb = built.find((m) => m && m.kind === 'shorts-base');
  if (!sb) return false;
  const tl = built.find((m) => m && m.kind === 'trouser-leg');
  const mods = [sb, tl].filter(Boolean);
  const CL = clothOfBuilt(tl); const KH = CL.k;
  const crisp = CL.drape === 'crisp';
  // a fluid cloth's leg is a round soft tube, not a pressed one; a crisp cloth's a little sharper:
  // the tube's exponent moves by the class change from the cloth the piece was designed in (1 there)
  const press = clamp(CL.step(PRESS), 0.5, 1.3);
  const nFolds = clamp(Math.round(LEG_FOLDS * CL.step(FOLD_COUNT) * KH.foldCount), 4, 8); // (64 columns: a fold needs 8 to draw as a curve)
  const foldMax = LEG_FOLD_MAX * CL.step(FOLD_DEPTH) * KH.foldDepth;
  const creaseK = Math.min(1.25, KH.creaseHold);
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
  // (CFA) the bermudas: the hem at most the knee's girth + SHORT_HEM_EASE (the draft's 55 cm stood far
  // off the knee as a deep box); the rings above ease into it (girthAt below)
  const kneeK = fit.legAt(fit.kneeY);
  // the join girth, and whether the leg is cut fuller than that below it (a balloon: fuller only above its hem)
  const joinC = rings && rings.length > 1 ? Number(rings[0].circ) : NaN;
  const mostC = rings ? Math.max(...rings.map((r) => Number(r.circ) || 0)) : 0;
  const full = !!tl && mostC > joinC * FULL_LEG;
  const puff = full && hemC < mostC * 0.85;
  const kneeG = Math.PI * (3 * (kneeK.a + kneeK.b) - Math.sqrt((3 * kneeK.a + kneeK.b) * (kneeK.a + 3 * kneeK.b)));
  const hemDraftC = hemC;
  if (tl && !full && yHem > fit.kneeY - 8) hemC = Math.min(hemC, kneeG + SHORT_HEM_EASE);
  if (full) hemC = joinC; // (the straight fall first; legAtY lets the fullness out below the zip)
  const kH = fit.legAt(yHem + 2);
  const rH = hemC / TAU;
  // (C4A) legs wide enough to meet on the centre line (the wide legs, the bermudas). C2A closed
  // their inner faces square onto it as one pressed plane, which read as a column skirt from the
  // front; now each is its own pressed tube from the fork (method A's crotch, as the slim legs):
  // its inner side parts from the centre line to half a hem gap (PART_CM, a fork of light opening
  // from the crotch), its outer side falls from the thigh to a hem a little inside the hip, and the
  // drafted girth goes into its depth (a pressed leg hangs deeper, crease to crease, than it is
  // wide), so every ring keeps the draft's girth
  const parted = !!tl && clamp((WALL_X + 2 - (kH.cx - rH * 1.03)) / 2, 0, 1) > 0.5;
  // the half above the crotch: the hang hull of the torso, eased, x >= 0
  const Dcache = new Map();
  // (CFA) above the fork the section rounds HIP_ROUND of the way from the hull toward an ellipse of
  // the same girth (from the high hip down): the shorts' front read as a flat plane with square hip corners
  const roundHip = (poly, y) => {
    // (full from the high hip to the hip line, then easing out by the fork: the legs' crotch
    // section stays the hull's, so the parted legs keep their open fork)
    const m = HIP_ROUND * smooth01((fit.waistY - 6 - y) / 6) * (1 - smooth01((fit.hipY - y) / Math.max(2, fit.hipY - yCG)));
    if (m <= 0 || poly.length < 3) return poly;
    let xm = 0; let zlo = Infinity; let zhi = -Infinity;
    for (const [x, z] of poly) { xm = Math.max(xm, Math.abs(x)); zlo = Math.min(zlo, z); zhi = Math.max(zhi, z); }
    const cz = (zlo + zhi) / 2; const bz = (zhi - zlo) / 2;
    const per = (P) => { let q = 0; for (let i = 0; i < P.length; i++) { const a = P[i]; const b = P[(i + 1) % P.length]; q += Math.hypot(b[0] - a[0], b[1] - a[1]); } return q; };
    const NE = 96; const el = [];
    for (let i = 0; i < NE; i++) { const t = (i / NE) * TAU; el.push([xm * Math.cos(t), cz + bz * Math.sin(t)]); }
    const k = per(poly) / per(el);
    const out = [];
    for (let i = 0; i < NE; i++) {
      const t = (i / NE) * TAU; const dx = Math.cos(t); const dz = Math.sin(t);
      const rh = rayHit(poly, 0, cz, dx, dz); if (!(rh > 0)) continue;
      const re = (xm * bz) / Math.hypot(bz * dx, xm * dz) * k;
      const r = lerp(rh, re, m);
      out.push([dx * r, cz + dz * r]);
    }
    return out.length >= 3 ? out : poly;
  };
  const Dat = (key) => {
    if (!Dcache.has(key)) Dcache.set(key, halfProfile(roundHip(grow(hang(key / 2), easeAt(fit, key / 2, SKIRT_HIP_EASE)), key / 2), 0));
    return Dcache.get(key);
  };
  // the hull grows in half-centimetre steps and turns sharply under the seat: the sections are averaged
  // over the height, so the side and the seat run as one soft line
  const Dsm = new Map();
  const D = (y) => {
    const key = Math.round(y * 8);
    if (!Dsm.has(key)) {
      const c = y * 2; const S = HIP_SIG_CM * 2; const o = { x: null, fr: null, bk: null }; let wsum = 0;
      for (let k = Math.ceil(c - 2.6 * S); k <= c + 2.6 * S; k++) {
        const w = Math.exp(-((k - c) ** 2) / (2 * S * S)); const d = Dat(k); wsum += w;
        for (const n of ['x', 'fr', 'bk']) { if (!o[n]) o[n] = new Array(d[n].length).fill(0); for (let i = 0; i < d[n].length; i++) o[n][i] += w * d[n][i]; }
      }
      for (const n of ['x', 'fr', 'bk']) for (let i = 0; i < o[n].length; i++) o[n][i] /= wsum;
      Dsm.set(key, o);
    }
    return Dsm.get(key);
  };
  const Kb = (u) => (u < 1 ? (1 - u * u) ** 2 : 0);
  // just above the crotch point the centre seams turn under: a short, narrow fold at the front
  // and a longer one at the back (the front rise is the shorter curve); no pouch, no cleft above
  const pinched = (y) => {
    const d = D(y);
    const uF = clamp((y - yCG) / CURVE_F, 0, 1); const uB = clamp((y - yCG) / CURVE_B, 0, 1);
    const dipF = DIP_F * (1 - Math.sqrt(1 - (1 - uF) ** 2)); const dipB = DIP_B * (1 - Math.sqrt(1 - (1 - uB) ** 2));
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
  const shortLegs = yHem > fit.kneeY - 8 && !full;
  if (parted) {
    // the hem: width w and depth w / r round the drafted girth (an ellipse's perimeter, near enough;
    // legAtY trues each ring to the draft below)
    const r = shortLegs ? SHORT_ASPECT : WIDE_ASPECT;
    const w = hemC / (Math.PI * Math.sqrt((1 + 1 / (r * r)) / 2));
    const xIn = WALL_X + (shortLegs ? PART_SHORT_CM : PART_CM) / 2;
    // (FU1A) the wide legs fall straight from the hip: the outer hem just inside the body's hip line
    let hipX = Infinity;
    if (!shortLegs && typeof fit.torsoPolyAt === 'function') { hipX = 0; for (const q of fit.torsoPolyAt(fit.hipY) || []) hipX = Math.max(hipX, Math.abs(q[0])); if (!(hipX > 0)) hipX = Infinity; }
    const xOut = Math.min(xIn + w, ext0.xOut - (shortLegs ? OUT_IN_CM : WIDE_OUT_IN_CM), hipX - WIDE_OUT_IN_CM);
    const d = (hemC / Math.PI) ** 2 * 2 / 4; // (a^2 + b^2) of the ellipse
    const b = Math.sqrt(Math.max(1, d - ((xOut - xIn) / 2) ** 2));
    Object.assign(ext1, { xIn, xOut, zF: kH.cz + b, zB: kH.cz - b });
  }
  const span = Math.max(1, yCG - yHem);
  // slim legs: each side is the cloth pulled straight from the fork to the hem over whatever stands out
  // on the way (the thigh in front, the calf behind): no step in at the knee, no dent behind it. The
  // turns are eased over a few centimetres (SLIM_EASE_CM)
  // (a leg cut to taper, or to the knee, falls in these lines on every body, to its own open hem: on fuller figures its
  // hem reaches the centre line, and held to the draft's girth from just under the fork, as a wide leg is, it dipped
  // above the shorts' hem and tore at the inner thigh)
  const slim = !!tl && !full && (!parted || shortLegs || hemC < joinC * TAPERED);
  const slimLines = (join = null) => { // (join: {t, zF, zB}, how far the cloth stands out where the leg zips on, see below)
    const N = Math.max(8, Math.round(span)); const out = {};
    const req = {
      xOut: (k, c) => k.cx + k.a + c, zF: (k, c) => k.cz + k.b + c, zB: (k, c) => -(k.cz - k.b - c), xIn: (k, c) => -Math.max(WALL_X, k.cx - k.a - c),
    };
    for (const key of Object.keys(req)) {
      const g = key === 'zB' || key === 'xIn' ? -1 : 1;
      const pts = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N; const y = yCG - t * span; const k = fit.legAt(y);
        const q = i === 0 ? g * ext0[key] : t < 0.12 ? -Infinity : Math.max(req[key](k, SLIM_CLEAR_CM), i === N ? g * ext1[key] : -Infinity, join && key in join && i === Math.round(join.t * N) ? g * join[key] : -Infinity);
        if (Number.isFinite(q)) pts.push([i, q]);
      }
      const hull = []; // (the upper hull: the taut line over the points)
      for (const p of pts) { while (hull.length > 1) { const [a, b] = [hull[hull.length - 2], hull[hull.length - 1]]; if ((b[1] - a[1]) * (p[0] - a[0]) <= (p[1] - a[1]) * (b[0] - a[0])) hull.pop(); else break; } hull.push(p); }
      const line = []; for (let i = 0, h2 = 0; i <= N; i++) { while (h2 < hull.length - 2 && hull[h2 + 1][0] < i) h2++; const [a, b] = [hull[h2], hull[h2 + 1]]; line.push(lerp(a[1], b[1], (i - a[0]) / Math.max(1e-6, b[0] - a[0]))); }
      const S = (SLIM_EASE_CM * N) / span;
      out[key] = (t) => {
        const u = clamp(t, 0, 1) * N; let ws = 0; let v = 0;
        // (mirrored about both ends, so the fork's and the hem's own sizes stay)
        for (let i = Math.floor(u - 3 * S); i <= Math.ceil(u + 3 * S); i++) { const w = Math.exp(-((i - u) ** 2) / (2 * S * S)); const q = i < 0 ? 2 * line[0] - line[Math.min(N, -i)] : i > N ? 2 * line[N] - line[Math.max(0, 2 * N - i)] : line[i]; v += w * q; ws += w; }
        return (g * v) / ws;
      };
    }
    return out;
  };
  let slimLine = slim ? slimLines() : null;
  // straight lines from the crotch to the hem that still clear the leg everywhere
  for (let y = yCG - 2; y >= yHem; y -= 1) {
    const t = (yCG - y) / span; if (t < 0.12) continue;
    const k = fit.legAt(y); const c = lerp(THIGH_EASE, HEM_EASE, smooth01((fit.crotchY - 8 - y) / 20));
    const need = (key, req, outward) => {
      const v = (req - ext0[key] * (1 - t)) / t;
      ext1[key] = outward ? Math.max(ext1[key], v) : Math.min(ext1[key], v);
    };
    need('xOut', k.cx + k.a + c, true); need('zF', k.cz + k.b + c, true); need('zB', k.cz - k.b - c, false);
    // (thighs that nearly meet: the leg opening goes in to the centre line, it is never cut inside the thigh)
    need('xIn', Math.max(WALL_X + 0.2, k.cx - k.a - c), false);
  }
  // a leg section: a pressed tube (squarer at the top, a rounded panel front and back and a crisp
  // turn into the inseam; rounder toward the hem) inside the crotch section scaled to the same
  // extents (the outer side falls from the hip's curve), the two joined by a smooth minimum
  const smin = (a, b, k = 2) => { const hh = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - hh * hh * k / 4; };
  let yLegTop = -Infinity;
  if (tl) { const Q = tl.mesh.positions; for (let v = 1; v < Q.length; v += 3) yLegTop = Math.max(yLegTop, Q[v]); }
  // the drafted leg girth at a height: the leg's rings laid evenly from the join to the hem
  const lr = tl && tl.shape3d && Array.isArray(tl.shape3d.rings) ? tl.shape3d.rings.map((r) => [Number(r.d), Number(r.circ)]).filter(([d, c]) => Number.isFinite(d) && Number.isFinite(c)) : [];
  const fullG = full ? monotone1(lr.map((r) => r[0]), lr.map((r) => r[1])) : null;
  const girthAt = lr.length > 1 ? (y) => {
    const dl = lr[lr.length - 1][0]; const d = clamp(((yLegTop - y) / Math.max(1, yLegTop - yHem)) * dl, 0, dl);
    if (fullG) return fullG(d); // (one smooth line: no kink at the knee where the flare starts)
    let i = 1; while (i < lr.length - 1 && lr[i][0] < d) i++;
    const g = lerp(lr[i - 1][1], lr[i][1], clamp((d - lr[i - 1][0]) / Math.max(1e-6, lr[i][0] - lr[i - 1][0]), 0, 1));
    // (CFA) a capped hem (the bermudas): the difference eased in along the leg
    return g - Math.max(0, hemDraftC - hemC) * (d / Math.max(1e-6, dl));
  } : null;
  // parted legs are trued to the drafted girth from just under the fork: over 7 cm, and over more the more there
  // is to take in (partH, set below: on a fuller tummy and seat 7 cm made a ledge round the top of the thighs)
  let partH = 7; let trued = 1;
  const partAt = (y) => (parted && !slim ? smooth01((yCG - 1 - y) / partH) : 0);
  // the wide legs' hem just breaks on the shoe: a soft forward fold over the instep
  const BREAK = parted && !shortLegs;
  const breakAt = (y) => (BREAK ? BREAK_CM * Math.exp(-(((y - (yHem + 2.4)) / 1.7) ** 2)) : 0);
  const legAtY = (y) => {
    const t = clamp((yCG - y) / span, 0, 1);
    const e = slimLine ? { xIn: slimLine.xIn(t), xOut: slimLine.xOut(t), zB: slimLine.zB(t), zF: slimLine.zF(t) }
      : { xIn: lerp(ext0.xIn, ext1.xIn, t), xOut: lerp(ext0.xOut, ext1.xOut, t), zB: lerp(ext0.zB, ext1.zB, t), zF: lerp(ext0.zF, ext1.zF, t) };
    const p = partAt(y);
    // (a short leg keeps its flat front panel to the hem: rounding off within a hand's length it cast a
    // fold like a smile from the fork)
    const tube = tubeProfile(e.xIn, e.xOut, e.zB, e.zF, Math.max(2.05, press * lerp(6, lerp(3.6, 2.3, smooth01((span - 14) / 40)), smooth01(t * 1.4))));
    const xm = topD.x[K]; const zs = (e.zF - e.zB) / Math.max(1e-6, ext0.zF - ext0.zB);
    for (let k = 0; k <= K; k++) {
      const xd = ((tube.x[k] - e.xIn) / Math.max(1e-6, e.xOut - e.xIn)) * xm;
      const dF = e.zB + (topAt(xd, 1) - ext0.zB) * zs; const dB = e.zB + (topAt(xd, 0) - ext0.zB) * zs;
      tube.fr[k] = smin(tube.fr[k], dF); tube.bk[k] = -smin(-tube.bk[k], -dB);
    }
    // (the smooth minimum rounds the corners, and took 0.5 cm off the front and the back as well: a dip all round
    // just under the fork. The section is let out again to the line it falls on)
    const mid = (e.zF + e.zB) / 2; let f0 = mid + 1; let b0 = mid - 1; for (let k = 0; k <= K; k++) { f0 = Math.max(f0, tube.fr[k]); b0 = Math.min(b0, tube.bk[k]); }
    // (near the open hem of a knee-length leg it fades out: there it made a wall of cloth between the legs)
    const letOut = shortLegs ? 1 - smooth01((yCG - 6 - y) / 12) : 1;
    const outF = 1 + letOut * ((e.zF - mid) / (f0 - mid) - 1); const outB = 1 + letOut * ((e.zB - mid) / (b0 - mid) - 1);
    for (let k = 0; k <= K; k++) { tube.fr[k] = mid + (tube.fr[k] - mid) * outF; tube.bk[k] = mid + (tube.bk[k] - mid) * outB; }
    tube.fr[K] = tube.bk[K] = (tube.fr[K] + tube.bk[K]) / 2;
    // (C2A) parted legs keep the drafted girth (their rings, laid from the join to the hem): the
    // section deepens (or flattens) front to back about its centre until its girth is the ring's
    if (p > 0 && full) {
      // a full leg: below the zip narrower than the straight fall it draws in all round (a flare's
      // knee), fuller it opens a little outwards and to the front and back (folds take the rest)
      const more = (girthAt(y) - polyLength(profilePoly(tube))) * p;
      const cz = (e.zF + e.zB) / 2; const cx = (e.xIn + e.xOut) / 2;
      const w = e.xOut - e.xIn; const b = (e.zF - e.zB) / 2;
      const [fo, fd] = (puff ? PUFF.map((v) => v * KH.puffHold) : crisp ? [FULL_OUT * 1.4, FULL_DEEP * 1.4] : [FULL_OUT, FULL_DEEP]).map((v, i) => (puff ? v : v * KH.flareHold));
      const q = more < 0 ? clamp(1 + more / polyLength(profilePoly(tube)), 0.45, 1) : 1; trued = q;
      const kx = more > 0 ? 1 + (fo * more) / Math.max(1, w) : q;
      const kz = more > 0 ? 1 + (fd * more) / Math.max(1, b) : q;
      const x0 = more > 0 ? e.xIn : cx;
      // (a hem drawn in close sits round the leg, not out where the straight fall was)
      const dx = more > 0 ? 0 : (fit.legAt(y).cx - cx) * smooth01((1 - q) / 0.35);
      for (let i = 0; i <= K; i++) { tube.x[i] = Math.max(WALL_X, x0 + dx + (tube.x[i] - x0) * kx); tube.fr[i] = cz + (tube.fr[i] - cz) * kz; tube.bk[i] = cz + (tube.bk[i] - cz) * kz; }
    } else if (p > 0 && girthAt) {
      const want = girthAt(y);
      const cz = (e.zF + e.zB) / 2;
      const per = (k) => { let q = 0; const poly = profilePoly({ x: tube.x, fr: tube.fr.map((v) => cz + (v - cz) * k), bk: tube.bk.map((v) => cz + (v - cz) * k) }); for (let i = 0; i < poly.length; i++) { const a = poly[i]; const b = poly[(i + 1) % poly.length]; q += Math.hypot(b[0] - a[0], b[1] - a[1]); } return q; };
      let k = 1;
      for (let it = 0; it < 4; it++) { const g = per(k); if (!(g > 0)) break; k = clamp(k * (1 + ((want - g) / g) * 1.6), 0.8, 1.6); }
      trued = k; k = lerp(1, k, p);
      for (let i = 0; i <= K; i++) { tube.fr[i] = cz + (tube.fr[i] - cz) * k; tube.bk[i] = cz + (tube.bk[i] - cz) * k; }
    }
    return tube;
  };
  // where the leg zips on the cloth has the draft's girth, to 3% (a straight fall to a small hem took more than that
  // off fuller figures): what is missing stands out in front and behind, never further than the fork's own depth
  if (slim && girthAt && yLegTop > yHem && yLegTop < yCG - 0.12 * span) {
    const tJ = (yCG - yLegTop) / span; const join = { t: tJ };
    for (let it = 0; it < 3; it++) {
      const less = 0.97 * girthAt(yLegTop) - polyLength(profilePoly(legAtY(yLegTop))); if (!(less > 0.2)) break;
      join.zF = Math.min(ext0.zF, slimLine.zF(tJ) + less / 3.4); join.zB = Math.max(ext0.zB, slimLine.zB(tJ) - less / 3.4); slimLine = slimLines(join);
    }
  }
  if (parted && !slim && girthAt) { legAtY(yCG - 8); const ledge = ((1 - trued) * (ext0.zF - ext0.zB)) / 2; partH = 7 + 17 * smooth01((ledge - 0.6) / 0.8); }
  // the folds of a full leg: rounded crests of uneven width, one on the front crease; softer on the
  // inside, so the legs stay parted. foldAt: how deep at a height, for the ring to keep its drafted girth
  const foldOf = (p) => {
    const a = p - Math.PI / 2;
    const x = nFolds * a + 0.5 * Math.sin(2 * a) + 0.35 * Math.sin(3 * a);
    return (Math.cos(x) - 0.16 * Math.cos(2 * x)) * (1 + 0.2 * Math.sin(2 * a + 0.9)) * (0.78 + 0.22 * Math.cos(p));
  };
  const foldAt = (y, poly, [cx, cz]) => {
    const grow01 = full ? smooth01((yLegTop - 1.5 - y) / Math.min(LEG_FOLD_FROM, (yLegTop - yHem) * 0.8)) : 0;
    if (!(grow01 > 0)) return 0;
    const N = 128; const R = []; const W = [];
    for (let i = 0; i < N; i++) { const a = (i / N) * TAU; R.push(Math.max(0, rayHit(poly, cx, cz, Math.cos(a), Math.sin(a)))); W.push(foldOf(a)); }
    const len = (A) => polyLength(R.map((r, i) => { const a = (i / N) * TAU; return [(r + A * W[i]) * Math.cos(a), (r + A * W[i]) * Math.sin(a)]; }));
    const want = girthAt(y); let lo = 0; let hi = foldMax;
    if (len(0) >= want) return 0;
    if (len(hi) > want) for (let it = 0; it < 14; it++) { const mid = (lo + hi) / 2; if (len(mid) < want) lo = mid; else hi = mid; }
    return hi * grow01;
  };
  const shapes = new Map();
  const shapeAt = (y) => {
    const key = Math.round(y * 8);
    if (shapes.has(key)) return shapes.get(key);
    let pr;
    if (y >= yCG) pr = pinched(y);
    else {
      const v = smooth01((yCG - y) / (LEG_BLEND + 0.3 * (partH - 7)));
      pr = v >= 1 ? legAtY(y) : mixProfile(top, legAtY(y), v);
      pr.x = pr.x.map((x) => Math.max(x, WALL_X));
    }
    const s = { pr, poly: profilePoly(pr), c: profileCentre(pr), leg: y < yCG - 1 };
    s.brk = breakAt(y);
    s.fold = foldAt(y, s.poly, s.c);
    s.creaseF = 0.32 * creaseK * smooth01((yCG - 3 - y) / 8) * (1 - 0.7 * s.brk / BREAK_CM);
    s.creaseB = 0.16 * creaseK * smooth01((yCG - 20 - y) / 10);
    shapes.set(key, s);
    return s;
  };
  // the shorts' column layout (garment-mesh SH): outer arc CB (q1) -> side -> CF (q3), then the wall
  const SHQ = { q1: 16, q3: 49 };
  if ((sb.mesh.grids || []).some((g) => g.rows > 3 && g.cols !== 65)) return false; // not the layout this pass knows
  const yWallLo = Number.isFinite(sb.extra && sb.extra.yc) ? sb.extra.yc - 0.01 : fit.crotchY - 6;
  // (under a long top the trousers stay as the top was hung over them, and fall from its hem)
  const yBlendTop = Math.min(fit.waistY - 4, yFrom); const yBlendBot = yBlendTop - 6;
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
    const r = smooth01((yCG - y) / COLUMN_TURN_CM);
    if (r > 0 && r < 1) { // (moved along the cloth, not by angle: by angle a column crossed the inner corner in a row or two)
      tCF = slideAlong(s.poly, cx, cz, tCF, Math.PI - BETA_LEG, r); tCB = -slideAlong(s.poly, cx, cz, -tCB, Math.PI - BETA_LEG, r, -1);
    } else { tCF = lerp(tCF, Math.PI - BETA_LEG, r); tCB = lerp(tCB, -Math.PI + BETA_LEG, r); }
    tCF = clamp(tCF, Math.PI / 2 + 0.3, 1.5 * Math.PI);
    tCB = clamp(tCB, -1.5 * Math.PI, -Math.PI / 2 - 0.3);
    const pin = (j, j0, j1, a0, a1) => a0 + ((j - j0) / (j1 - j0)) * (a1 - a0);
    const phi = pts.map((_, j0) => {
      const j = j0 % 65;
      if (j >= 16 && j <= 24) return pin(j, 16, 24, tCB, -Math.PI / 2);
      if (j > 24 && j <= 32) return pin(j, 24, 32, -Math.PI / 2, 0);
      if (j === 33) return 0;
      if (j > 33 && j <= 41) return pin(j, 33, 41, 0, Math.PI / 2);
      if (j > 41 && j <= 49) return pin(j, 41, 49, Math.PI / 2, tCF);
      const w = j >= 49 ? j - 49 : j + 16; // 1 .. 31 round the inner side
      return pin(w, 0, 32, tCF, tCB + TAU);
    });
    return phi.map((p, j) => {
      const dx = Math.cos(p); const dz = Math.sin(p);
      let R = rayHit(s.poly, cx, cz, dx, dz);
      if (!(R > 0)) return pts[j];
      if (s.fold > 0) R += s.fold * foldOf(p);
      if (s.leg) {
        const jj = j % 65;
        R += jj === 41 ? s.creaseF : jj === 24 ? s.creaseB : jj === 40 || jj === 42 ? 0.2 * s.creaseF : jj === 23 || jj === 25 ? 0.2 * s.creaseB : 0;
        if (s.brk > 0 && jj >= 35 && jj <= 47) R += s.brk * Math.cos(((jj - 41) / 7) * (Math.PI / 2)) ** 2;
      }
      let nx = cx + dx * R; let nz = cz + dz * R;
      if (nx > WALL_X + 0.3) [nx, nz] = clearOut(clearOf, nx, y, nz, dx, dz, 0.55);
      return [Math.max(nx, y < yCG ? WALL_X : 0), nz];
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
    // a leg cut open at the hem (a hem split) is no longer a grid: its vertices are laid by the whole
    // leg it was cut from (ringParts), each by the point of that leg's rings it lies on
    const whole = !mains.length && m.ringParts && m.ringParts[0] && m.ringParts[0].grid && m.ringParts[0].grid.cols === 65 ? m.ringParts[0] : null;
    if (whole) {
      const Q = whole.positions; const C1 = 66;
      const lay = [];
      for (let i = 0; i < whole.grid.rows; i++) {
        const y = Q[3 * i * C1 + 1]; const from = [];
        for (let j = 0; j < C1; j++) { const o = 3 * (i * C1 + j); from.push([Q[o], Q[o + 2]]); }
        const to = layRow(from, y);
        lay.push({ y, from, by: to.map((q, j) => [q[0] - from[j][0], q[1] - from[j][1]]) });
      }
      for (let v = 0; v < P.length / 3; v++) {
        const sgn = P[3 * v] < 0 ? -1 : 1; const x = sgn * P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
        let i = 0; while (i < lay.length - 2 && lay[i + 1].y > y) i++;
        const A = lay[i]; const B = lay[i + 1]; const t = clamp((A.y - y) / Math.max(1e-6, A.y - B.y), 0, 1);
        let bd = Infinity; let bx = 0; let bz = 0;
        for (let j = 0; j < C1 - 1; j++) {
          const ax = lerp(A.from[j][0], B.from[j][0], t); const az = lerp(A.from[j][1], B.from[j][1], t);
          const ex = lerp(A.from[j + 1][0], B.from[j + 1][0], t) - ax; const ez = lerp(A.from[j + 1][1], B.from[j + 1][1], t) - az;
          const u = clamp(((x - ax) * ex + (z - az) * ez) / Math.max(1e-9, ex * ex + ez * ez), 0, 1);
          const d = (x - ax - u * ex) ** 2 + (z - az - u * ez) ** 2;
          if (d < bd) { bd = d; bx = lerp(lerp(A.by[j][0], B.by[j][0], t), lerp(A.by[j + 1][0], B.by[j + 1][0], t), u); bz = lerp(lerp(A.by[j][1], B.by[j][1], t), lerp(A.by[j + 1][1], B.by[j + 1][1], t), u); }
        }
        dX[v] = bx * sgn; dZ[v] = bz; done[v] = 1;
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
 * ({ skirt, trousers }); garment-mesh skips its older shrink-wrap passes for those. skirt false: the
 * trousers only; yFrom: the trousers only from this height down.
 */
export function tailorLower(built, fit, helpers, { skirt = true, yFrom } = {}) {
  return { skirt: skirt && tailorSkirt(built, fit, helpers), trousers: tailorTrousers(built, fit, helpers, yFrom) };
}

export const _test = { hull2, grow, zRange, rayHit, halfProfile, tubeProfile, profilePoly, hangHull, fullestY, CROTCH_DROP };
