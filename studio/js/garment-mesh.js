// Garment geometry for whole SZUGAR outfits: one builder per shape3d type in
// the garment-module contract (skirt base + skirt lengths, shorts base +
// trouser legs, bodice with cap sleeves + sleeves), fitted to a body, plus the
// adjuster logic for "your body changes" and a gentle sway/walk deformation.
// Pure module: no DOM, no THREE. Outputs plain typed arrays that the preview
// turns into BufferGeometry; runs in browsers and Node (unit tested).
//
// Conventions: centimetres, Y up, feet at y = 0, body centred on x = z = 0,
// facing +Z. Ring angles in the XZ plane run from +X towards +Z (x = r cos a,
// z = r sin a): a = PI/2 is centre front, -PI/2 centre back (the texture seam).
// Limb rings use the limb's own frame (u, v) with the seam on the inside leg /
// underarm. Grids are rows x (cols + 1) vertices; the last column repeats the
// first so the print wraps without a visible seam.

import { ADJUST_RANGE_CM, ADJUSTERS, ARM_AT_SLEEVE_JOIN, DERIVED, FIT_BANDS, JOINS, joinCircumference } from './standard.js';
import { SHORTS_DEFAULTS, bodyRiseOf } from './garments/shorts.js';
import { tailorLower } from './tailor-hang.js';
import { clothOf } from './cloth.js';
import { hemLength, designNeck, cutoutFn, slitFn, princessX, edgeStrip, drapeOf, designFolds, angleOf, thetaOf, sideSign, angDiff } from './mesh-cuts.js';

const TAU = Math.PI * 2;
// (capsule proofs) the flush cap (buildBodice): the shoulder point's height over the arm joint's
// shoulder point, the deltoid's rounding radius and the clearance kept over the arm (cm)
const CAP_OPEN_POW = 1.6; // (C4A) a flush cap's girth opens from the crown to the join as u^this
const CAP_OPEN_POW_SLEEVED = 2.2; // (CFA) ... with a sleeve zipped on: the cap hugs the arm down to the join (no puff over the sleeve head)
const CROWN_RZ = 6; // (C4A 7.5; CFA 6) the crown's half-depth front to back (flushCrown): rounder, no flat lit plate in side views
// (C2A: 2.0 / 6 in method A. CFA tried the judge's 0.6 / 10 / 4.5 and 1.0 / 10 / 6: the lower, wider
// crown tore the cap's front edge into shards over the bodice; kept at C4A's values. The puff and the
// ledge went instead with the flush fading out before the zip, CAP_OPEN_POW_SLEEVED and CROWN_RZ 6.)
const SH_YS = 1.5; const SH_RC = 8; const SH_WALL = 6; const SH_CLEAR = 0.7; // (FU1A: the judge's 0.6 / 10 / 4.5 tried again with no dome: faceted the crown in side view)
const FLUSH_FADE_FROM = 1; const FLUSH_FADE_CM = 6; // (CFA) the crown flush fades out over these cm past the shoulder point
const CAP_DOME_BARE = 1.3; // (CFA) the crew top worn alone: a lower dome over the shoulder (2.2 peaked like a small puff)
const BODICE_UNDER_CAP_CM = 1.2; // (CFA) the bodice reaches this far in under a flush cap (no slot at the shoulder)
const SEAM_TOP_DY_CM = 0; // (FU2A) above the arm's axis the bodice runs on to the cap seam (fBodice)
const ANKLE_DROP_CM = 3; // (capsule proofs) legLayout: an ankle hem this far below the instep's top
// The capsule cut (BUILD-CAPSULE §1.9 #5; the function keeps its method-A name setProofCut): the
// capsule draw path, on while every piece on the figure is a capsule piece (app.js commit). Off,
// every garment is drawn exactly as before; on: the flush cap shoulder and smooth cut-in armhole,
// the fitted trouser seat and bridged crotch, the ankle hem at the ankle bone, the waistcoat's
// centre-front zip line and the stage albedo (preview3d.js). The mini is drawn to the Standard's
// skirt join (36 cm, read from S.JOINS, K5) on every path.
let PROOF_CUT = false;
export function setProofCut(on) { PROOF_CUT = !!on; }
export const proofCut = () => PROOF_CUT;
const GAP = 0.6;            // cloth clearance over the body (cm): >= 0.5 cm everywhere
const LIMB_GAP = 0.55;      // round an arm or leg (finer cross-sections, so less margin is needed)
const WALL_X = 0.06;        // trouser legs never cross the centre line (|x| >= this)
const LEG_SLIT_CM = 1.6;    // below the join the inner legs part by up to twice this
const SKIRT_COLS = 128;
const LEG_COLS = 64;        // must be divisible by 4 (shorts map leg halves onto the torso)
const ARM_COLS = 48;
const BODICE_COLS = 128;
// Fit Standard (K5): the skirt length join, read from the standard (36 cm below the waist)
const SKIRT_JOIN_CM = Number(JOINS['skirt-length'].distanceBelowWaistCm);
// where the 3D skirt join is drawn: the standard's join, for every draw path (K5)
const skirtJoinCm = () => SKIRT_JOIN_CM;
const INSEAM_CM = 6;        // trouser leg join 6 cm below the crotch
const ROLL_CM = 0.35;       // visible cloth thickness at open edges

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const num = (v, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d);
const r1 = (v) => Math.round(v * 10) / 10;

// ---------------------------------------------------------------------------
// Interpolation
// ---------------------------------------------------------------------------

/** Monotone cubic (Fritsch–Carlson): through every key, no overshoot. */
export function monotone(xs, ys) {
  const n = xs.length;
  if (n === 1) return () => ys[0];
  const d = new Array(n - 1);
  const m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / Math.max(1e-9, xs[i + 1] - xs[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]);
      const w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]);
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    let hi = n - 1;
    while (hi - i > 1) { const mid = (i + hi) >> 1; if (xs[mid] > x) hi = mid; else i = mid; }
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

/** Clean, sorted ring list [{d, circ}] (duplicates at the same d merged). */
function cleanRings(rings, fallback) {
  const list = (Array.isArray(rings) ? rings : [])
    .map((r) => ({ d: num(r && r.d, NaN), circ: num(r && r.circ, NaN) }))
    .filter((r) => Number.isFinite(r.d) && Number.isFinite(r.circ) && r.circ > 5 && r.d >= 0)
    .sort((a, b) => a.d - b.d);
  const out = [];
  for (const r of list) {
    if (out.length && Math.abs(out[out.length - 1].d - r.d) < 1e-6) out[out.length - 1] = r;
    else out.push(r);
  }
  return out.length >= 2 ? out : fallback;
}

/** Row distances from 0 to len: every key exactly, steps of at most `step`. */
function rowDistances(keys, len, step) {
  const ks = Array.from(new Set([0, ...keys.filter((k) => k > 0 && k < len), len])).sort((a, b) => a - b);
  const out = [ks[0]];
  for (let i = 0; i < ks.length - 1; i++) {
    const k = Math.max(1, Math.ceil((ks[i + 1] - ks[i]) / step));
    for (let j = 1; j <= k; j++) out.push(ks[i] + ((ks[i + 1] - ks[i]) * j) / k);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Ring solver: a closed cross-section with an exact circumference
// ---------------------------------------------------------------------------

const ctxCache = new Map();
/** Ray directions for `cols` columns starting at `seam`. */
function ringCtx(cols, seam) {
  const key = `${cols}:${seam.toFixed(6)}`;
  let c = ctxCache.get(key);
  if (c) return c;
  const cos = new Float64Array(cols);
  const sin = new Float64Array(cols);
  for (let j = 0; j < cols; j++) {
    const a = seam + (j / cols) * TAU;
    cos[j] = Math.cos(a); sin[j] = Math.sin(a);
  }
  c = { cols, seam, cos, sin, unitPerim: new Map() };
  ctxCache.set(key, c);
  return c;
}

function closedPerim(xy, n) {
  let p = 0;
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    p += Math.hypot(xy[2 * k] - xy[2 * j], xy[2 * k + 1] - xy[2 * j + 1]);
  }
  return p;
}

function polyPerim(poly) {
  let p = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    p += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return p;
}

/** Ray from the origin at (dx, dy) to a convex polygon: far hit distance and 1/cos to the edge normal. */
function rayPoly(poly, dx, dy) {
  let best = -1;
  let inv = 1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (a[0] * ey - a[1] * ex) / den;
    const u = (a[0] * dy - a[1] * dx) / den;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t > best) {
      best = t;
      const l = Math.hypot(ex, ey) || 1;
      let nx = ey / l; let ny = -ex / l;
      if (nx * (a[0] + ex / 2) + ny * (a[1] + ey / 2) < 0) { nx = -nx; ny = -ny; }
      inv = 1 / Math.max(0.3, nx * dx + ny * dy);
    }
  }
  return best > 0 ? { t: best, inv } : null;
}

/** Body radii along each ring column, for a polygon in ring-local coordinates. */
function bodyRays(poly, ctx) {
  if (!poly || poly.length < 3) return null;
  const r = new Float64Array(ctx.cols);
  const inv = new Float64Array(ctx.cols);
  let ok = 0;
  for (let j = 0; j < ctx.cols; j++) {
    const h = rayPoly(poly, ctx.cos[j], ctx.sin[j]);
    if (h) { r[j] = h.t; inv[j] = h.inv; ok++; } else { r[j] = 0; inv[j] = 1; }
  }
  if (!ok) return null;
  return { r, inv, P0: polyPerim(poly) };
}

function ellipseUnitPerim(ctx, asp) {
  const key = Math.round(asp * 1e4);
  let p = ctx.unitPerim.get(key);
  if (p) return p;
  const xy = new Float64Array(ctx.cols * 2);
  for (let j = 0; j < ctx.cols; j++) {
    const r = asp / Math.hypot(asp * ctx.cos[j], ctx.sin[j]);
    xy[2 * j] = r * ctx.cos[j]; xy[2 * j + 1] = r * ctx.sin[j];
  }
  p = closedPerim(xy, ctx.cols);
  ctx.unitPerim.set(key, p);
  return p;
}

/** Fold / gather profile around a ring (roughly in [-1, 1]). */
function foldWaves(ctx, count, style, phase = 0, irregular = false) {
  const w = new Float64Array(ctx.cols);
  if (!count) return w;
  for (let j = 0; j < ctx.cols; j++) {
    const th = Math.atan2(ctx.sin[j], ctx.cos[j]);
    if (irregular && style !== 'gather') {
      // cloth as it falls (luxe display): folds of uneven width and depth, rounded crests, the
      // spacing drifting round the body, so no two folds repeat like a tube's flutes
      const x = count * (th - Math.PI / 2 - phase) + 1.1 * Math.sin(2 * th + 0.4) + 0.7 * Math.sin(3 * th + 2.0) + 0.35 * Math.sin(5 * th + 1.1);
      const m = 1 + 0.38 * Math.sin(3 * th + 1.3) + 0.22 * Math.sin(5 * th + 0.2) + 0.12 * Math.sin(7 * th + 2.6);
      w[j] = m * (Math.cos(x) - 0.22 * Math.cos(2 * x) + 0.08 * Math.cos(3 * x + 0.5));
    } else if (style === 'gather') {
      w[j] = Math.sin(count * th + phase) * (1 + 0.22 * Math.sin(3 * th + 1.1)) + 0.22 * Math.sin(2 * count * th + 0.7 + phase);
    } else {
      const x = count * (th - Math.PI / 2 - phase); // a crest at the front
      const m = 1 + 0.22 * Math.sin(2 * th + 0.7) + 0.12 * Math.sin(5 * th + 2.1);
      w[j] = m * (Math.cos(x) - 0.18 * Math.cos(2 * x));
    }
  }
  return w;
}

/** Root of an increasing f on [lo, hi] (f(lo) = fLo < 0 <= f(hi) = fHi): Illinois regula falsi, bisection-safe. */
function rootFind(f, lo, hi, fLo, fHi, tol = 2e-5) {
  if (!(fLo < 0)) return lo;
  if (!(fHi > 0)) return hi;
  let side = 0;
  let x = lo;
  for (let it = 0; it < 60; it++) {
    x = (lo * fHi - hi * fLo) / (fHi - fLo);
    if (!(x > lo && x < hi)) x = (lo + hi) / 2;
    const fx = f(x);
    if (Math.abs(fx) < tol || hi - lo < 1e-9) return x;
    if (fx < 0) { lo = x; fLo = fx; if (side === -1) fHi /= 2; side = -1; } else { hi = x; fHi = fx; if (side === 1) fLo /= 2; side = 1; }
  }
  return x;
}

/**
 * Solve one ring. Shape = blend of the body outline offset outwards (blend 0)
 * and an ellipse (blend 1); size chosen so the cloth (after keeping clear of
 * the body) measures `cBase`; then folds take it to `circ`.
 * Returns { xy: Float64Array(2 * cols) ring-local points, perim, tight }.
 */
function solveRing(o) {
  const ctx = o.ctx;
  const n = ctx.cols;
  const body = o.body;
  const P0 = body ? body.P0 : 0;
  const asp = clamp(o.asp || 0.8, 0.3, 1.2);
  const blend = body ? clamp(o.blend ?? 0, 0, 1) : 1;
  const Pu = ellipseUnitPerim(ctx, asp);
  const waves = o.waves;
  const gap = o.gap ?? GAP;
  const cx0 = o.clampMinX;
  const xy = new Float64Array(2 * n);
  const R = new Float64Array(n);
  const E = new Float64Array(n); // unit ellipse radius along each column
  for (let j = 0; j < n; j++) E[j] = asp / Math.hypot(asp * ctx.cos[j], ctx.sin[j]);
  const base = (k) => {
    const A = Math.max(0.05, (P0 + TAU * k) / Pu);
    for (let j = 0; j < n; j++) {
      const rell = A * E[j];
      if (body) {
        const roff = Math.max(0.05, body.r[j] + k * body.inv[j]);
        R[j] = roff + (rell - roff) * blend;
      } else R[j] = rell;
    }
  };
  const finish = (dF) => {
    for (let j = 0; j < n; j++) {
      let r = R[j] + (waves ? dF * waves[j] : 0);
      // gap measured along the surface normal, not along the ray
      if (body && body.r[j] > 0) r = Math.max(r, body.r[j] + gap * Math.min(body.inv[j], 2));
      let x = r * ctx.cos[j];
      const y = r * ctx.sin[j];
      if (cx0 != null && x < cx0) {
        // flatten against the centre line, but never into the body
        x = cx0;
        if (body && body.r[j] > 0) {
          const need = body.r[j] + gap;
          if (x * x + y * y < need * need) x = -Math.sqrt(Math.max(0, need * need - y * y));
        }
      }
      xy[2 * j] = x; xy[2 * j + 1] = y;
    }
    return closedPerim(xy, n);
  };
  const cBase = Math.max(1, o.cBase ?? o.circ);
  const circ = Math.max(cBase, o.circ);
  let kLo = -P0 / TAU * 0.98;
  base(kLo);
  let tight = finish(0) > cBase + 1e-6;
  let k = kLo;
  if (!tight) {
    let kHi = Math.max(2, (cBase - P0) / TAU * 1.3 + 2);
    let fHi = 0;
    for (let g = 0; g < 40; g++) { base(kHi); fHi = finish(0) - cBase; if (fHi >= 0) break; kHi = kHi * 1.6 + 1; }
    base(kLo);
    // perimeter grows smoothly (nearly linearly) with the offset k: regula
    // falsi (Illinois) converges in a handful of steps where bisection took 40
    k = rootFind((kk) => { base(kk); return finish(0) - cBase; }, kLo, kHi, finish(0) - cBase, fHi);
  }
  base(k);
  let perim = finish(0);
  let dF = 0;
  if (waves && circ > perim + 0.02) {
    let meanR = 0;
    for (let j = 0; j < n; j++) meanR += R[j] / n;
    let dHi = 0.42 * meanR;
    // o.foldMax: gravity holds the ring at cBase; folds deeper than this are not drawn (the cloth
    // beyond what they take hangs inside them), so the ring never grows to make room
    if (o.foldMax > 0) dHi = Math.min(dHi, o.foldMax);
    for (let g = 0; g < 40 && !(o.foldMax > 0) && finish(dHi) < circ; g++) {
      k = k * 1.06 + 0.3; base(k);
      meanR = 0; for (let j = 0; j < n; j++) meanR += R[j] / n;
      dHi = 0.42 * meanR;
    }
    dF = o.foldMax > 0 && finish(dHi) < circ ? dHi : rootFind((d) => finish(d) - circ, 0, dHi, finish(0) - circ, finish(dHi) - circ);
    perim = finish(dF);
  }
  if (perim > circ * 1.005) tight = true;
  // the cloth is `circ` long: anything the body needs beyond that is an opening
  return { xy, perim, tight, dFold: dF, k, excess: Math.max(0, perim - circ) };
}

// ---------------------------------------------------------------------------
// Openings: a garment that is too small for the body is never drawn bigger.
// Its cloth keeps the finished circumference; what the body needs on top of
// that shows as an opening at the garment's own fastening (side vents of a
// waistband, the outer side seam of a leg, the top seam of a sleeve), where a
// real garment would gape. Every ring carries the same "split" columns: a
// pair of columns that coincide while the ring is closed and part to show the
// opening; the quad between them is never drawn.
// ---------------------------------------------------------------------------

const SPLITS = {
  skirt: { cols: [SKIRT_COLS / 4, (3 * SKIRT_COLS) / 4], anchors: [] }, // both side seams (vents)
  leg: { cols: [LEG_COLS / 2], anchors: [] },                           // outer side seam
  torsoHalf: { cols: [LEG_COLS / 2], anchors: [LEG_COLS / 4, (3 * LEG_COLS) / 4] }, // shorts half: side vent, CB and CF fixed
  arm: { cols: [ARM_COLS / 2], anchors: [] },                           // top (outer) seam of the sleeve
};
const MAX_OPEN_FRAC = 0.45; // never open more than this share of a ring

/** Cumulative arc length of a closed 2D ring (xy flat, n points): s[0..n], s[n] = perimeter. */
function ringArc(xy, n) {
  const s = new Float64Array(n + 1);
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    s[j + 1] = s[j] + Math.hypot(xy[2 * k] - xy[2 * j], xy[2 * k + 1] - xy[2 * j + 1]);
  }
  return s;
}

function ringPointAt(xy, n, s, arc) {
  const P = s[n];
  let a = ((arc % P) + P) % P;
  let lo = 0; let hi = n;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (s[mid] > a) hi = mid; else lo = mid; }
  const j = lo; const k = (j + 1) % n;
  const t = (a - s[j]) / Math.max(1e-12, s[j + 1] - s[j]);
  return [lerp(xy[2 * j], xy[2 * k], t), lerp(xy[2 * j + 1], xy[2 * k + 1], t)];
}

/**
 * Insert the split columns of `spec` into a closed ring of n points and open
 * them by `openCm` in total (shared equally). Columns between boundaries
 * (splits and fixed anchors) are spread over the remaining cloth, so the cloth
 * keeps its length exactly. Returns { xy: Float64Array(2 (n + S)), gaps:
 * [output column k: the segment k -> k + 1 is the opening], openCm }.
 * With openCm = 0 the ring is unchanged (split columns sit on top of each other).
 */
function splitRing(xy, n, spec, openCm = 0) {
  const S = spec.cols.length;
  const s = ringArc(xy, n);
  const P = s[n];
  const O = clamp(openCm, 0, MAX_OPEN_FRAC * P);
  const half = S ? O / S / 2 : 0;
  const bounds = [
    ...spec.cols.map((c) => ({ col: c, split: true })),
    ...spec.anchors.map((c) => ({ col: c, split: false })),
  ].sort((a, b) => a.col - b.col);
  const out = new Float64Array(2 * (n + S));
  const gaps = [];
  let o = 0;
  const put = (p) => { out[2 * o] = p[0]; out[2 * o + 1] = p[1]; o++; };
  const B = bounds.length;
  for (let j = 0; j < n; j++) {
    const bi = bounds.findIndex((b) => b.col === j);
    if (bi >= 0) {
      const b = bounds[bi];
      if (b.split) { gaps.push(o); put(ringPointAt(xy, n, s, s[j] - half)); put(ringPointAt(xy, n, s, s[j] + half)); } else put([xy[2 * j], xy[2 * j + 1]]);
      continue;
    }
    if (!B || O === 0) { put([xy[2 * j], xy[2 * j + 1]]); continue; }
    // boundaries before / after j (wrapping round the seam)
    let k1 = bounds.findIndex((b) => b.col > j);
    if (k1 < 0) k1 = 0;
    const k0 = (k1 - 1 + B) % B;
    const b0 = bounds[k0]; const b1 = bounds[k1];
    let s0 = s[b0.col]; let s1 = s[b1.col]; let sj = s[j];
    if (s1 <= s0) { s1 += P; if (sj < s0) sj += P; }
    if (sj < s0) sj += P;
    const a = s0 + (b0.split ? half : 0);
    const e = s1 - (b1.split ? half : 0);
    put(ringPointAt(xy, n, s, a + ((sj - s0) * (e - a)) / Math.max(1e-9, s1 - s0)));
  }
  return { xy: out, gaps, openCm: O };
}

/** Solve a ring and give it the family's split columns, opened by whatever the body needs beyond the cloth. */
function solveSplit(o, spec) {
  const sol = solveRing(o);
  const sp = splitRing(sol.xy, o.ctx.cols, spec, sol.excess > 0.05 ? sol.excess : 0);
  return { ...sol, xy: sp.xy, gaps: sp.gaps, openCm: sp.openCm, cols: o.ctx.cols + spec.cols.length };
}

/** Ring-local polygon of an ellipse (limb cross-section). */
function ellipsePoly(a, b, n = 32, cx = 0, cy = 0) {
  const out = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU; out.push([cx + a * Math.cos(t), cy + b * Math.sin(t)]); }
  return out;
}

// ---------------------------------------------------------------------------
// Body access (mannequin profile or a scan with mannequin limbs)
// ---------------------------------------------------------------------------

/**
 * Wrap a body profile (mannequin.js mannequinProfile, or a scan profile with
 * the same fields) into what the builders need. Fields used: waistY, hipY,
 * crotchY, bustY, armpitY, shoulderY, neckBaseY, torsoTopY, heightCm,
 * radiusAt(y, a), sectionAt?(y), torsoSectionAt?(y), legAt?(y, side),
 * armAt?(t, side), shoulderPointT, armPath, params.
 */
export function bodyFitFrom(profile) {
  const p = profile || {};
  const H = num(p.heightCm, 165);
  const waistY = num(p.waistY, 0.63 * H);
  const hipY = num(p.hipY, waistY - 20);
  const polyCache = new Map();
  const raysPoly = (y, fn) => {
    const out = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU;
      const r = fn(y, a);
      if (r > 0) out.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return out.length >= 3 ? out : null;
  };
  const polyAt = (y) => {
    const key = Math.round(y * 50);
    if (polyCache.has(key)) return polyCache.get(key);
    let poly = null;
    if (typeof p.sectionAt === 'function') { const h = p.sectionAt(y); poly = h && h.length >= 3 ? h : null; }
    if (!poly && typeof p.radiusAt === 'function') poly = raysPoly(y, p.radiusAt);
    if (polyCache.size > 3000) polyCache.clear();
    polyCache.set(key, poly);
    return poly;
  };
  const torsoPolyAt = (y) => {
    if (typeof p.torsoSectionAt === 'function') { const h = p.torsoSectionAt(y); if (h && h.length >= 3) return h; }
    return polyAt(y);
  };
  const s = H / 165;
  const legAt = typeof p.legAt === 'function' ? p.legAt : (y, side = 'right') => {
    const sg = side === 'left' || side === -1 ? -1 : 1;
    const t = clamp((y - 5) / Math.max(1, (p.crotchY || 0.47 * H) - 5), 0, 1);
    const r = lerp(3.6, 9, t) * s;
    return { cx: sg * Math.max(7.5 * s, r + 0.8), cz: 0, a: r, b: r, inRange: true };
  };
  const armAt = typeof p.armAt === 'function' ? p.armAt : null;
  return {
    H, s, waistY, hipY,
    crotchY: num(p.crotchY, Math.min(0.472 * H, hipY - 5)),
    bustY: num(p.bustY, 0.722 * H),
    armpitY: num(p.armpitY, 0.752 * H),
    shoulderY: num(p.shoulderY, 0.8 * H),
    neckBaseY: num(p.neckBaseY, 0.838 * H),
    footTopY: num(p.footTopY, 0.06 * H),
    kneeY: num(p.kneeY, 0.285 * H),
    torsoTopY: num(p.torsoTopY, 0.838 * H),
    shoulderPointT: num(p.shoulderPointT, -3 * s),
    armPath: p.armPath || null,
    params: p.params || {},
    polyAt, torsoPolyAt, legAt, armAt,
    armClear: typeof p.clearance === 'function' ? (q) => p.clearance(q, ['arms']) : null,
    girthAt: (y) => { const poly = polyAt(y); return poly ? polyPerim(poly) : 0; },
    torsoGirthAt: (y) => { const poly = torsoPolyAt(y); return poly ? polyPerim(poly) : 0; },
    profile: p,
  };
}

const shiftPoly = (poly, dx, dy) => (poly ? poly.map(([x, y]) => [x - dx, y - dy]) : null);

// ---------------------------------------------------------------------------
// Grid assembly
// ---------------------------------------------------------------------------

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function norm3(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }

/** Normals for a rows x (cols + 1) grid (last column repeats the first). */
export function gridNormals(pos, nrm, start, rows, cols, sign = 1, gaps = null) {
  const C1 = cols + 1;
  const gap = gaps && gaps.length ? new Set(gaps) : null;
  const P = (i, j, o) => pos[(start + i * C1 + j) * 3 + o];
  for (let i = 0; i < rows; i++) {
    const ip = i === 0 ? 0 : i - 1;
    const inx = i === rows - 1 ? i : i + 1;
    for (let j = 0; j <= cols; j++) {
      let jp = j === 0 ? cols - 1 : j - 1;
      let jn = j === cols ? 1 : j + 1;
      // one-sided differences at the edges of an opening
      if (gap && gap.has(j % cols)) jn = j;
      if (gap && gap.has(jp)) jp = j;
      const ax = P(i, jn, 0) - P(i, jp, 0);
      const ay = P(i, jn, 1) - P(i, jp, 1);
      const az = P(i, jn, 2) - P(i, jp, 2);
      // down the rows: a non-uniform central difference, so a row that sits
      // close to its neighbour (a key row) doesn't take a one-sided slope
      let bx; let by; let bz;
      if (ip === i || inx === i) {
        bx = P(inx, j, 0) - P(ip, j, 0); by = P(inx, j, 1) - P(ip, j, 1); bz = P(inx, j, 2) - P(ip, j, 2);
      } else {
        const px = P(i, j, 0) - P(ip, j, 0); const py = P(i, j, 1) - P(ip, j, 1); const pz = P(i, j, 2) - P(ip, j, 2);
        const qx = P(inx, j, 0) - P(i, j, 0); const qy = P(inx, j, 1) - P(i, j, 1); const qz = P(inx, j, 2) - P(i, j, 2);
        const h1 = Math.hypot(px, py, pz); const h2 = Math.hypot(qx, qy, qz);
        if (h1 < 1e-6 || h2 < 1e-6) { bx = px + qx; by = py + qy; bz = pz + qz; } else {
          const w1 = h2 / h1; const w2 = h1 / h2;
          bx = px * w1 + qx * w2; by = py * w1 + qy * w2; bz = pz * w1 + qz * w2;
        }
      }
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      const ll = Math.hypot(nx, ny, nz);
      const o = (start + i * C1 + j) * 3;
      if (ll < 1e-9) { nrm[o] = 0; nrm[o + 1] = 0; nrm[o + 2] = 0; continue; }
      const l = ll * sign;
      nrm[o] = nx / l; nrm[o + 1] = ny / l; nrm[o + 2] = nz / l;
    }
  }
  // degenerate rows (a pole where a ring shrinks to a point): use the mean of
  // the neighbouring row's normals so the pole is not drawn black
  for (let i = 0; i < rows; i++) {
    const o0 = (start + i * C1) * 3;
    if (nrm[o0] !== 0 || nrm[o0 + 1] !== 0 || nrm[o0 + 2] !== 0) continue;
    const k = i === 0 ? 1 : i - 1;
    if (k >= rows) continue;
    let mx = 0; let my = 0; let mz = 0;
    for (let j = 0; j < cols; j++) { const q = (start + k * C1 + j) * 3; mx += nrm[q]; my += nrm[q + 1]; mz += nrm[q + 2]; }
    const l = Math.hypot(mx, my, mz) || 1;
    for (let j = 0; j <= cols; j++) {
      const q = (start + i * C1 + j) * 3;
      if (nrm[q] === 0 && nrm[q + 1] === 0 && nrm[q + 2] === 0) { nrm[q] = mx / l; nrm[q + 1] = my / l; nrm[q + 2] = mz / l; }
    }
  }
}

/**
 * Build a grid part from rows of world points (each row: Float64Array(cols*3)).
 * opts: { v: per-row v (cm), cRef: texture reference circumference, outward:
 * (i) -> centre point of row i (normals point away from it) or a fixed
 * direction via outwardDir, weights: per-row motion weight, field }.
 */
function gridPart(rows, cols, opts = {}) {
  const R = rows.length;
  const C1 = cols + 1;
  const positions = new Float32Array(R * C1 * 3);
  const uvs = new Float32Array(R * C1 * 2);
  const cRef = opts.cRef || 100;
  const gaps = new Set(opts.gaps || []);
  // u: cloth arc length (cm) round the ring, so the print keeps its true scale
  // on flared hems and full sleeves. The ring is cut into panels, as cloth is:
  // breaks at the seam (column 0 / cols, separate vertices), at every opening
  // (split columns) and at opts.uBreaks; each panel's u is measured from its
  // middle (its grain line), so a panel never shears much and the print stops
  // and starts again at the seams, as on real cut cloth. opts.uSinglePanel: a
  // one-piece tube (a sleeve) with its only break at the seam. opts.uWrap: the
  // seam column is a fold (cut on the fold), so the panels either side of it
  // are one panel and the print runs on across it.
  const hard = opts.uSinglePanel ? [] : [...gaps];
  const soft = opts.uSinglePanel ? [] : (opts.uBreaks || []).filter((c) => c > 0 && c < cols);
  const panels = []; // [first column, last column]
  {
    const ends = [...new Set([...hard.map((g) => g), ...soft])].filter((c) => c >= 0 && c < cols).sort((a, b) => a - b);
    let a = 0;
    for (const e of ends) {
      if (e < a) continue;
      panels.push([a, e]);
      a = hard.includes(e) ? e + 1 : e; // a soft break shares its column (the print smears over one column there)
    }
    panels.push([a, cols]);
  }
  const panelOf = new Int32Array(C1);
  panels.forEach(([a, b], k) => { for (let j = a; j <= b; j++) panelOf[j] = k; });
  // a soft break's column is shared by two panels: it gets a second copy of
  // its vertices (appended after the grid) carrying the next panel's u
  const softCols = panels.slice(1).map(([a]) => a).filter((a) => soft.includes(a) && !hard.includes(a));
  const uNext = softCols.map(() => new Float64Array(R));
  const cum = new Float64Array(C1);
  for (let i = 0; i < R; i++) {
    const row = rows[i];
    cum[0] = 0;
    for (let j = 1; j <= cols; j++) {
      const jj = j % cols; const p = j - 1;
      cum[j] = cum[j - 1] + (gaps.has(p) ? 0 : Math.hypot(row[3 * jj] - row[3 * p], row[3 * jj + 1] - row[3 * p + 1], row[3 * jj + 2] - row[3 * p + 2]));
    }
    const mid = panels.map(([a, b]) => (cum[a] + cum[b]) / 2);
    const wrap = opts.uWrap && panels.length > 1;
    let wrapMid = 0;
    if (wrap) {
      // the last panel continues through the fold into the first: arc measured back from the fold
      const [a0, b0] = panels[0]; const [aN] = panels[panels.length - 1];
      wrapMid = ((cum[aN] - cum[cols]) + cum[b0]) / 2;
      void a0;
    }
    for (let j = 0; j <= cols; j++) {
      const jj = j % cols;
      const o = (i * C1 + j) * 3;
      positions[o] = row[3 * jj]; positions[o + 1] = row[3 * jj + 1]; positions[o + 2] = row[3 * jj + 2];
      const ou = (i * C1 + j) * 2;
      const uIn = (pk) => (opts.uMode === 'angle' ? (j / cols) * cRef
        : wrap && pk === 0 ? cum[j] - wrapMid
          : wrap && pk === panels.length - 1 ? cum[j] - cum[cols] - wrapMid
            : cum[j] - mid[pk]);
      // (FU1A) a soft break's column belongs (panelOf) to the panel it starts: the grid vertex keeps
      // the panel before it and the copy takes this one. (It read the panel after next: past the
      // last panel that was NaN, and a NaN u made a NaN normal, a black line up the left side seam,
      // over the shoulder and into the neck point.)
      const si = softCols.indexOf(j);
      uvs[ou] = uIn(si >= 0 ? panelOf[j] - 1 : panelOf[j]);
      if (si >= 0) uNext[si][i] = uIn(panelOf[j]);
      uvs[ou + 1] = opts.v ? opts.v[i] : -i;
    }
  }
  const indices = [];
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < cols; j++) {
      if (gaps.has(j)) continue;
      const a = i * C1 + j; const b = a + 1; const c = a + C1; const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  // orientation: a face in the middle must point away from the reference
  const mi = Math.max(0, Math.floor((R - 1) / 2));
  let mj = Math.floor(cols / 3);
  while (gaps.has(mj) || gaps.has(mj - 1)) mj++;
  const P = (i, j) => [positions[(i * C1 + j) * 3], positions[(i * C1 + j) * 3 + 1], positions[(i * C1 + j) * 3 + 2]];
  let sign = 1;
  if (R >= 2) {
    const A = P(mi, mj); const B = P(mi, mj + 1); const Cc = P(mi + 1, mj);
    const fn = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]]);
    let out;
    if (opts.outwardDir) out = opts.outwardDir;
    else {
      const c = opts.outward ? opts.outward(mi) : [0, A[1], 0];
      out = [A[0] - c[0], A[1] - c[1], A[2] - c[2]];
    }
    if (fn[0] * out[0] + fn[1] * out[1] + fn[2] * out[2] < 0) {
      for (let q = 0; q < indices.length; q += 3) { const t = indices[q + 1]; indices[q + 1] = indices[q + 2]; indices[q + 2] = t; }
    }
    // grid normals use (column step x row step); match the face orientation
    const ng = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]]);
    sign = (ng[0] * out[0] + ng[1] * out[1] + ng[2] * out[2]) < 0 ? -1 : 1;
  }
  const normals = new Float32Array(positions.length);
  if (R >= 2) gridNormals(positions, normals, 0, R, cols, sign, [...gaps]);
  let weights = new Float32Array(R * C1);
  if (opts.weights) for (let i = 0; i < R; i++) for (let j = 0; j < C1; j++) weights[i * C1 + j] = opts.weights[i];
  let outP = positions; let outN = normals; let outU = uvs;
  let dups = null;
  if (softCols.length && opts.uMode !== 'angle') {
    const nG = R * C1; const nD = softCols.length * R;
    outP = new Float32Array((nG + nD) * 3); outP.set(positions);
    outN = new Float32Array((nG + nD) * 3); outN.set(normals);
    outU = new Float32Array((nG + nD) * 2); outU.set(uvs);
    const w2 = new Float32Array(nG + nD); w2.set(weights);
    dups = new Int32Array(nD * 2);
    const dupOf = new Map();
    softCols.forEach((b, si) => {
      for (let i = 0; i < R; i++) {
        const src = i * C1 + b; const d = nG + si * R + i;
        for (let o = 0; o < 3; o++) { outP[3 * d + o] = positions[3 * src + o]; outN[3 * d + o] = normals[3 * src + o]; }
        outU[2 * d] = uNext[si][i]; outU[2 * d + 1] = uvs[2 * src + 1];
        w2[d] = weights[src];
        dups[2 * (si * R + i)] = d; dups[2 * (si * R + i) + 1] = src;
        dupOf.set(src, d);
      }
    });
    // the cells just after each break use the copies
    const colOf = (v) => v % C1;
    for (let q = 0; q < indices.length; q += 3) {
      const tri = [indices[q], indices[q + 1], indices[q + 2]];
      for (const b of softCols) {
        if (!tri.some((v) => colOf(v) === b + 1)) continue;
        for (let k = 0; k < 3; k++) if (colOf(tri[k]) === b && dupOf.has(tri[k])) indices[q + k] = dupOf.get(tri[k]);
      }
    }
    weights = w2;
  }
  return {
    positions: outP, normals: outN, uvs: outU, indices, weights,
    grid: { rows: R, cols, sign, motion: !!opts.field, gaps: [...gaps] },
    field: opts.field || null,
    hidden: null,
    dups,
  };
}

/** A thin lip at an open edge, so the cloth shows a little thickness. */
function rollStrip(edgeRow, cols, centre, dirOut, v, cRef, uMode, gaps = [], extra = {}) {
  const inner = new Float64Array(edgeRow.length);
  for (let j = 0; j < cols; j++) {
    const p = [edgeRow[3 * j], edgeRow[3 * j + 1], edgeRow[3 * j + 2]];
    const c = typeof centre === 'function' ? centre(j) : centre;
    // outwards (a narrow folded lip), perpendicular to the tube axis dirOut
    let d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const dd = d[0] * dirOut[0] + d[1] * dirOut[1] + d[2] * dirOut[2];
    d = norm3([d[0] - dd * dirOut[0], d[1] - dd * dirOut[1], d[2] - dd * dirOut[2]]);
    inner[3 * j] = p[0] + d[0] * ROLL_CM; inner[3 * j + 1] = p[1] + d[1] * ROLL_CM; inner[3 * j + 2] = p[2] + d[2] * ROLL_CM;
  }
  return gridPart([edgeRow, inner], cols, { v: [v, v - Math.sign(dirOut[1] || -1) * ROLL_CM * 0.5], cRef, outwardDir: dirOut, uMode, gaps, ...extra });
}

/** Merge parts into one indexed mesh (grids keep their vertex ranges for normals / motion). */
function mergeParts(parts) {
  let nv = 0; let ni = 0;
  for (const p of parts) { nv += p.positions.length / 3; ni += p.indices.length; }
  const positions = new Float32Array(nv * 3);
  const normals = new Float32Array(nv * 3);
  const uvs = new Float32Array(nv * 2);
  const weights = new Float32Array(nv);
  const hidden = new Uint8Array(nv);
  const indices = new Uint32Array(ni);
  // (2A) the edge band (BUILD C1 group 1): vertices of parts marked `band`; the groups are made
  // from this mask when the outfit is finished (bandGroups), so later index edits can't skew them
  let band = null;
  const grids = [];
  const dups = [];
  // clipped cloth that moves (a cut or slit skirt): vertex and index ranges, for motion
  const tris = [];
  let faceSwap = null;
  // limb frames per vertex (centre, u, v, semi-axes a, b) for keeping moving sleeves off the arm
  let frames = null;
  let vo = 0; let io = 0;
  for (const p of parts) {
    const n = p.positions.length / 3;
    if (p.frames && p.grid) {
      if (!frames) frames = new Float32Array(nv * 11).fill(NaN);
      const C1 = p.grid.cols + 1;
      for (let i = 0; i < p.grid.rows; i++) {
        const k = p.frames[Math.min(i, p.frames.length - 1)];
        for (let j = 0; j < C1; j++) {
          const o = (vo + i * C1 + j) * 11;
          frames.set(k.c, o); frames.set(k.u, o + 3); frames.set(k.v, o + 6); frames[o + 9] = k.a; frames[o + 10] = k.b;
        }
      }
    }
    positions.set(p.positions, vo * 3);
    normals.set(p.normals, vo * 3);
    uvs.set(p.uvs, vo * 2);
    if (p.weights) weights.set(p.weights, vo);
    if (p.hidden) hidden.set(p.hidden, vo);
    for (let i = 0; i < p.indices.length; i++) indices[io + i] = p.indices[i] + vo;
    if (p.grid) grids.push({ start: vo, rows: p.grid.rows, cols: p.grid.cols, sign: p.grid.sign, motion: p.grid.motion, field: p.field, name: p.name || null, gaps: p.grid.gaps || [] });
    if (p.grid && p.dups) for (let k = 0; k < p.dups.length; k++) dups.push(p.dups[k] + vo);
    if (!p.grid && p.motionTri && p.vfield) tris.push({ start: vo, count: n, i0: io, i1: io + p.indices.length, field: p.vfield });
    if (p.faceSwap) { if (!faceSwap) faceSwap = new Float32Array(nv); faceSwap.set(p.faceSwap, vo); }
    if (p.band) { if (!band) band = new Uint8Array(nv); band.fill(1, vo, vo + n); }
    else if (p.bandMask) { if (!band) band = new Uint8Array(nv); band.set(p.bandMask.subarray(0, n), vo); }
    vo += n; io += p.indices.length;
  }
  const out = { positions, normals, uvs, weights, hidden, indices, grids, vertexCount: nv, frames, dups: dups.length ? Int32Array.from(dups) : null };
  if (tris.length) out.tris = tris;
  if (faceSwap) out.faceSwap = faceSwap;
  if (band) out.band = band;
  return out;
}

function mirrorPart(p) {
  const positions = new Float32Array(p.positions);
  const normals = new Float32Array(p.normals);
  for (let i = 0; i < positions.length; i += 3) { positions[i] = -positions[i]; normals[i] = -normals[i]; }
  // printed cloth on the other side is the same cloth, not its mirror image: run u the other way
  const uvs = new Float32Array(p.uvs);
  for (let i = 0; i < uvs.length; i += 2) uvs[i] = -uvs[i];
  const indices = p.indices.slice();
  for (let q = 0; q < indices.length; q += 3) { const t = indices[q + 1]; indices[q + 1] = indices[q + 2]; indices[q + 2] = t; }
  return {
    ...p, positions, normals, indices,
    uvs, weights: p.weights ? new Float32Array(p.weights) : null,
    hidden: p.hidden ? new Uint8Array(p.hidden) : null,
    grid: p.grid ? { ...p.grid, sign: -p.grid.sign } : null,
    field: p.field ? p.field.replace(/R$/, 'L') : null,
    vfield: p.vfield ? p.vfield.replace(/R$/, 'L') : null,
    frames: p.frames ? p.frames.map((k) => ({ ...k, c: [-k.c[0], k.c[1], k.c[2]], u: [-k.u[0], k.u[1], k.u[2]], v: [-k.v[0], k.v[1], k.v[2]] })) : null,
  };
}

// ---------------------------------------------------------------------------
// Trims: zips, buttons, eyelets, ribbons (tubes along polylines)
// ---------------------------------------------------------------------------

function trimSink() { return { positions: [], normals: [], indices: [] }; }

/** Tube of `radius` along a polyline (closed when `closed`). */
function addTube(sink, pts, radius, { closed = false, sides = 6, flat = 1 } = {}) {
  const n = pts.length;
  if (n < 2) return;
  const base = sink.positions.length / 3;
  let prevN = null;
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
    const b = pts[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const T = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    let N = prevN || (Math.abs(T[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]);
    const d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2];
    N = norm3([N[0] - d * T[0], N[1] - d * T[1], N[2] - d * T[2]]);
    prevN = N;
    const Bv = cross(T, N);
    for (let k = 0; k < sides; k++) {
      const ang = (k / sides) * TAU;
      const cx = Math.cos(ang); const sx = Math.sin(ang) * flat;
      const nx = N[0] * cx + Bv[0] * sx; const ny = N[1] * cx + Bv[1] * sx; const nz = N[2] * cx + Bv[2] * sx;
      sink.positions.push(p[0] + nx * radius, p[1] + ny * radius, p[2] + nz * radius);
      const nn = norm3([N[0] * Math.cos(ang) + Bv[0] * Math.sin(ang) / Math.max(0.2, flat), N[1] * Math.cos(ang) + Bv[1] * Math.sin(ang) / Math.max(0.2, flat), N[2] * Math.cos(ang) + Bv[2] * Math.sin(ang) / Math.max(0.2, flat)]);
      sink.normals.push(nn[0], nn[1], nn[2]);
    }
  }
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const i2 = (i + 1) % n;
    for (let k = 0; k < sides; k++) {
      const k2 = (k + 1) % sides;
      const a = base + i * sides + k; const b = base + i * sides + k2;
      const c = base + i2 * sides + k; const d = base + i2 * sides + k2;
      sink.indices.push(a, c, b, b, c, d);
    }
  }
}

/**
 * (looks round 2) A raised welt lying ON the cloth along pts: a half-elliptic bead, w wide across
 * the surface and h high along the outward normal (round the body axis), tapering to nothing at
 * both ends. Unlike a round tube it reads as sculpted line-work, not as two thin highlights.
 */
function addWelt(sink, pts, w, h, sides = 10) {
  const n = pts.length;
  if (n < 2) return;
  const base = sink.positions.length / 3;
  const L = [0]; for (let i = 1; i < n; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const tot = L[n - 1] || 1; const tap = Math.min(4, tot / 3);
  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(n - 1, i + 1)];
    const T = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    let D = norm3([p[0], 0, p[2]]);
    const dt = D[0] * T[0] + D[1] * T[1] + D[2] * T[2];
    D = norm3([D[0] - dt * T[0], D[1] - dt * T[1], D[2] - dt * T[2]]);
    const B = cross(T, D);
    const k = Math.min(smooth01(L[i] / tap), smooth01((tot - L[i]) / tap));
    const ww = w * (0.35 + 0.65 * k); const hh = h * k;
    for (let q = 0; q <= sides; q++) {
      const ang = (q / sides) * Math.PI; const c = Math.cos(ang); const sn = Math.sin(ang);
      sink.positions.push(p[0] + B[0] * c * ww + D[0] * (sn * hh - 0.04), p[1] + B[1] * c * ww + D[1] * (sn * hh - 0.04), p[2] + B[2] * c * ww + D[2] * (sn * hh - 0.04));
      const nn = norm3([B[0] * c / Math.max(0.05, ww) * h + D[0] * sn * 1.2, B[1] * c / Math.max(0.05, ww) * h + D[1] * sn * 1.2, B[2] * c / Math.max(0.05, ww) * h + D[2] * sn * 1.2]);
      sink.normals.push(nn[0], nn[1], nn[2]);
    }
  }
  const S = sides + 1;
  for (let i = 0; i < n - 1; i++) for (let q = 0; q < sides; q++) {
    const a = base + i * S + q; const b = base + i * S + q + 1; const c = base + (i + 1) * S + q; const d = base + (i + 1) * S + q + 1;
    // both windings: the bead is seen from outside whichever way the run goes
    sink.indices.push(a, c, b, b, c, d, a, b, c, b, d, c);
  }
}

/** A small disc (button / zip pull) at p facing normal nrm. */
function addDisc(sink, p, nrm, radius, thick, sides = 12) {
  const N = norm3(nrm);
  const ref = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const U = norm3(cross(ref, N));
  const V = cross(N, U);
  const base = sink.positions.length / 3;
  const top = [p[0] + N[0] * thick, p[1] + N[1] * thick, p[2] + N[2] * thick];
  // rim (two rings) + top cap
  for (const lift of [0, thick]) {
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * TAU;
      const d = [U[0] * Math.cos(a) + V[0] * Math.sin(a), U[1] * Math.cos(a) + V[1] * Math.sin(a), U[2] * Math.cos(a) + V[2] * Math.sin(a)];
      const rr = lift ? radius * 0.86 : radius;
      sink.positions.push(p[0] + d[0] * rr + N[0] * lift, p[1] + d[1] * rr + N[1] * lift, p[2] + d[2] * rr + N[2] * lift);
      const nn = norm3([d[0] + N[0] * 0.6, d[1] + N[1] * 0.6, d[2] + N[2] * 0.6]);
      sink.normals.push(nn[0], nn[1], nn[2]);
    }
  }
  sink.positions.push(top[0], top[1], top[2]);
  sink.normals.push(N[0], N[1], N[2]);
  const ci = base + 2 * sides;
  for (let k = 0; k < sides; k++) {
    const k2 = (k + 1) % sides;
    sink.indices.push(base + k, base + k2, base + sides + k, base + k2, base + sides + k2, base + sides + k);
    sink.indices.push(base + sides + k, base + sides + k2, ci);
  }
}

function finishTrim(sink) {
  return {
    positions: new Float32Array(sink.positions),
    normals: new Float32Array(sink.normals),
    indices: new Uint32Array(sink.indices),
  };
}

/**
 * Zip line along a ring of world points, lifted `lift` cm outward from
 * `centre`. Where the ring is open (gaps wider than a few mm) the zip can't
 * close: its two halves are drawn on each edge, apart.
 */
function addZip(sink, ringPts, centreOf, lift = 0.14, gaps = []) {
  const n = ringPts.length;
  const pts = ringPts.map((p, j) => {
    const c = centreOf(j);
    const d = norm3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
    return [p[0] + d[0] * lift, p[1] + d[1] * lift, p[2] + d[2] * lift];
  });
  const open = gaps.filter((k) => Math.hypot(pts[(k + 1) % n][0] - pts[k][0], pts[(k + 1) % n][1] - pts[k][1], pts[(k + 1) % n][2] - pts[k][2]) > 0.25);
  if (!open.length) addTube(sink, pts, 0.12, { closed: true, sides: 5, flat: 0.5 });
  else {
    const gap = new Set(open);
    const start = (open[0] + 1) % n;
    let run = [];
    for (let q = 0; q <= n; q++) {
      const j = (start + q) % n;
      run.push(pts[j]);
      if (gap.has(j) || q === n) { if (run.length > 1) addTube(sink, run, 0.12, { sides: 5, flat: 0.5 }); run = []; }
    }
  }
  // the zip pull at the start of the zip (the seam / side the standard names)
  const p = pts[0]; const c = centreOf(0);
  const out = norm3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
  addDisc(sink, [p[0] + out[0] * 0.12, p[1] - 0.45, p[2] + out[2] * 0.12], out, 0.32, 0.1, 8);
}

// ---------------------------------------------------------------------------
// Implicit clipping of a grid (smooth necklines, armholes, lacing openings)
// ---------------------------------------------------------------------------

/**
 * Remove the parts of a grid part where f(x, y, z) > 0; cut edges follow f = 0.
 * opts.noPinholes: a few vertices (at most PINHOLE_MAX_VERTS, joined) over the cut but surrounded
 * by kept cloth, away from the part's own edges, are kept (see keepPinholes).
 */
function clipPart(part, f, opts = {}) {
  const { rows, cols } = part.grid;
  const C1 = cols + 1;
  const P = part.positions; const N = part.normals; const U = part.uvs;
  void rows; void C1;
  const nV = P.length / 3; // grid vertices plus any soft-break copies
  const fv = new Float64Array(nV);
  for (let i = 0; i < nV; i++) fv[i] = f(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
  if (opts.noPinholes) keepPinholes(part.indices, fv);
  const pos = []; const nrm = []; const uv = []; const idx = []; const wt = []; const cut = []; const fs = [];
  const W = part.weights || null; const FS = part.faceSwap || null; const CUT = part.cut || null;
  const vmap = new Map();
  const vert = (i) => {
    let k = vmap.get(i);
    if (k !== undefined) return k;
    k = pos.length / 3;
    pos.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
    nrm.push(N[3 * i], N[3 * i + 1], N[3 * i + 2]);
    uv.push(U[2 * i], U[2 * i + 1]);
    wt.push(W ? W[i] : 0); cut.push(CUT ? CUT[i] : 0); fs.push(FS ? FS[i] : 0);
    vmap.set(i, k);
    return k;
  };
  const edge = (a, b) => {
    const key = a < b ? `e${a}_${b}` : `e${b}_${a}`;
    let k = vmap.get(key);
    if (k !== undefined) return k;
    const fa = fv[a]; const fb = fv[b];
    let lo = 0; let hi = 1;
    let t = fa / (fa - fb);
    // refine on the true function along the straight edge
    const at = (s) => f(lerp(P[3 * a], P[3 * b], s), lerp(P[3 * a + 1], P[3 * b + 1], s), lerp(P[3 * a + 2], P[3 * b + 2], s));
    const sa = fa > 0;
    for (let it = 0; it < 6; it++) {
      const v = at(t);
      if ((v > 0) === sa) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    k = pos.length / 3;
    for (let o = 0; o < 3; o++) pos.push(lerp(P[3 * a + o], P[3 * b + o], t));
    const nn = norm3([lerp(N[3 * a], N[3 * b], t), lerp(N[3 * a + 1], N[3 * b + 1], t), lerp(N[3 * a + 2], N[3 * b + 2], t)]);
    nrm.push(nn[0], nn[1], nn[2]);
    uv.push(lerp(U[2 * a], U[2 * b], t), lerp(U[2 * a + 1], U[2 * b + 1], t));
    wt.push(W ? lerp(W[a], W[b], t) : 0); cut.push(1); fs.push(FS ? (t < 0.5 ? FS[a] : FS[b]) : 0);
    vmap.set(key, k);
    return k;
  };
  const tri = (a, b, c) => {
    const vs = [a, b, c];
    const inside = vs.map((v) => fv[v] <= 0);
    if (inside[0] && inside[1] && inside[2]) { idx.push(vert(a), vert(b), vert(c)); return; }
    if (!inside[0] && !inside[1] && !inside[2]) return;
    const poly = [];
    for (let q = 0; q < 3; q++) {
      const v = vs[q]; const w = vs[(q + 1) % 3];
      const vi = inside[q]; const wi = inside[(q + 1) % 3];
      if (vi) poly.push(vert(v));
      if (vi !== wi) poly.push(edge(v, w));
    }
    for (let q = 1; q < poly.length - 1; q++) idx.push(poly[0], poly[q], poly[q + 1]);
  };
  // keep the part's own winding (indices already oriented)
  for (let q = 0; q < part.indices.length; q += 3) tri(part.indices[q], part.indices[q + 1], part.indices[q + 2]);
  return {
    positions: new Float32Array(pos), normals: new Float32Array(nrm), uvs: new Float32Array(uv),
    indices: idx, weights: new Float32Array(wt), grid: null, field: null, hidden: null,
    // designed garments: which vertices lie on a cut (edge strips), the motion field the
    // clipped cloth keeps (a cut skirt still sways), the reverse-face panels
    cut: Uint8Array.from(cut), vfield: part.field || part.vfield || null,
    motionTri: !!((part.grid && part.grid.motion) || part.motionTri),
    faceSwap: FS ? Float32Array.from(fs) : null,
  };
}

/**
 * (CU2 repair 2) A cut function that rises just over zero at a lone vertex inside the cloth (the
 * crew top's armhole seam side, where its terms meet near the back of the shoulder) cut a pinhole
 * there: a hexagon of 0.2-0.3 cm round that one vertex. It was under the cap's lap until the cap's
 * cut edge was smoothed (CU2, PO), and then showed the skin through it as a dark speck on Pearl (a
 * light one on Ink) behind the shoulder in the editorial pose. Such a patch (at most
 * PINHOLE_MAX_VERTS vertices joined, none of them on the part's own edge or a panel break, where a
 * small cut is a notch in an edge) is kept. fv: the cut function per vertex, changed in place.
 */
const PINHOLE_MAX_VERTS = 4;
function keepPinholes(indices, fv) {
  const nV = fv.length; const nb = Array.from({ length: nV }, () => []); const edgeN = new Map();
  for (let q = 0; q < indices.length; q += 3) for (let e = 0; e < 3; e++) {
    const a = indices[q + e]; const b = indices[q + ((e + 1) % 3)]; nb[a].push(b); nb[b].push(a);
    const k = a < b ? a * nV + b : b * nV + a; edgeN.set(k, (edgeN.get(k) || 0) + 1);
  }
  const rim = new Uint8Array(nV);
  for (const [k, c] of edgeN) if (c === 1) { rim[Math.floor(k / nV)] = 1; rim[k % nV] = 1; }
  const seen = new Uint8Array(nV); let kept = 0;
  for (let i = 0; i < nV; i++) {
    if (!(fv[i] > 0) || seen[i] || !nb[i].length) continue;
    const comp = [i]; seen[i] = 1; let open = false;
    for (let k = 0; k < comp.length; k++) {
      if (rim[comp[k]]) open = true;
      for (const b of nb[comp[k]]) if (fv[b] > 0 && !seen[b]) { seen[b] = 1; comp.push(b); }
    }
    if (open || comp.length > PINHOLE_MAX_VERTS) continue;
    for (const v of comp) fv[v] = -1e-6;
    kept += comp.length;
  }
  return kept;
}

// ---------------------------------------------------------------------------
// Adjusters: how each module sits on the body (the "your body changes" logic)
// ---------------------------------------------------------------------------

const DEFAULT_EASE = { waist: 1, hip: 4, bust: 8 };
const WAIST_GAP = 0.155;                      // a waistband sits snug: cloth this far over the body (cm)
const WAIST_MIN_EASE = TAU * WAIST_GAP;       // girth a waistband needs over the body to be drawn outside it
const CLOTH_EASE = TAU * GAP + 0.15;          // girth any other ring needs over the body (clearance GAP)
const LIMB_EASE = TAU * LIMB_GAP + 0.15;      // ... round an arm or a leg
const ARM_PER_BUST = DERIVED.upperArm({ bust: 1 }) - DERIVED.upperArm({ bust: 0 }); // upper arm grows 0.31 cm per cm of bust
const THIGH_PER_HIP = DERIVED.thigh({ hip: 1 }) - DERIVED.thigh({ hip: 0 });         // thigh grows 0.6 cm per cm of hip
const ARM_JOIN_EASE = 3.7;                    // least room round the arm at the sleeve join (garments/sleeve.js minArmEaseCm)
const SLEEVE_NEAR = 0.38;                     // least clearance drawn in a close sleeve, cuff or set-in crown
const CUT_NEAR = 0.15;                        // ... in a sleeve cut from a design: drafted for this arm, it may lie as near as its own size asks
const CUFF_EASE = 3.2;                        // least room in a cuff or hem band over the arm (a close cuff, as Aldrich: wrist + about 3 cm)
const CUFF_CLEAR = 1;                         // ... and over the forearm above the wrist, where the cuff's top edge sits
const LEG_BAND_GAP = 0.15;                    // least clearance drawn at a leg band's edge (TAU x 0.15 < CUFF_CLEAR)
const THIGH_EASE = 4;                         // least room round the thigh at the leg zip (garments/common.js THIGH_MIN_EASE_CM)

const BODICE_LAP_CM = 2.6; // a bodice worn over a skirt or shorts base laps this far below the waist, over the waistband
const TAB_STEP_CM = 2.5;
const TAB_TOLERANCE_CM = 0.5; // a step within this of the take-in wanted counts (made to measure sits on the middle buttons)
function tabSetting(takeIn) {
  // each side: button 1 (let out), 2 (2.5 cm), 3 (5 cm); total steps of 2.5 cm
  const steps = clamp(Math.floor((takeIn + TAB_TOLERANCE_CM) / TAB_STEP_CM), 0, 4);
  const left = Math.ceil(steps / 2); const right = Math.floor(steps / 2);
  return { steps, takeInCm: steps * 2.5, left: left + 1, right: right + 1 };
}
// where one side's tab sits: button 1 (let out), 2 (middle), 3 (fully in)
const tabOn = (button) => (button >= 3 ? 'fully in on the last button' : button === 2 ? 'on the middle button' : 'let out to the first button');
const ellipsePerim = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
/** Room left to grow and to shrink, in plain words: never 'about 0 cm'. */
const room = (grow, shrink, draft) => {
  const g = r1(Math.max(0, grow)), s = r1(Math.max(0, shrink));
  const before = draft && draft.fitMode === 'measure' ? 'it needs re-drafting' : 'another band is needed';
  if (g <= 0 && s <= 0) return `There is no room left to grow or shrink before ${before}.`;
  if (g <= 0) return `There is no room left to grow before ${before}; room to shrink about ${s} cm.`;
  if (s <= 0) return `Room to grow about ${g} cm before ${before}; there is no room left to shrink.`;
  return `Room to grow about ${g} cm, or to shrink about ${s} cm, before ${before}.`;
};
/**
 * What to do when a piece no longer fits: another band, or (made to measure) a re-draft.
 * g: the body girths (g.deltaCm: the body change being shown, 0 = as measured today).
 * joinLimited: the tight place is the join itself, whose size the band fixes, so only a
 * bigger band's join helps (and there is none past the largest band).
 */
function advice(draft, dir, g = null, joinLimited = false) {
  const band = draft && draft.band;
  const largest = FIT_BANDS[FIT_BANDS.length - 1].id;
  const smallest = FIT_BANDS[0].id;
  const changed = !!g && Math.abs(Number(g.deltaCm) || 0) > 0.05;
  if (draft && draft.fitMode === 'measure') {
    if (joinLimited && band === largest) return `Its join is already band ${largest}'s, the largest the SZUGAR Fit Standard defines, so a re-draft can't make it bigger; it would need a one-off piece, which the studio can't draft yet.`;
    return changed
      ? 'It was made to measure: re-draft it to your new measurements.'
      : 'It was made to measure from these measurements, so check them; a re-draft follows any correction.';
  }
  if (dir === 'smaller') return band === smallest ? `Band ${smallest} is the smallest band, so made to measure will fit better.` : 'A smaller band will fit better.';
  if (joinLimited && band === largest) return `No band has a bigger join than band ${largest}; it would need a one-off piece, which the studio can't draft yet.`;
  return band === largest ? `Band ${largest} is the largest band, so made to measure will fit better.` : 'A larger band, or made to measure, will fit better.';
}
/** Advice when one girth fits the band and another stays loose: a smaller band would not fit the first. */
function oneGirthAdvice(draft, g = null) {
  if (draft && draft.fitMode === 'measure') return advice(draft, 'smaller', g);
  return 'A smaller band would not fit your other measurement; made to measure will fit better.';
}
/** What to do when the thigh needs more than a trouser-leg join gives (need = thigh + ease, cm). */
function thighJoinAdvice(draft, need) {
  const b = FIT_BANDS.find((x) => joinCircumference('trouser-leg', x.id) >= need - 0.05);
  if (!b) return `No band has a bigger leg join than band ${FIT_BANDS[FIT_BANDS.length - 1].id}; it would need a one-off piece, which the studio can't draft yet.`;
  const J = joinCircumference('trouser-leg', b.id);
  const drafted = draft && draft.shape3d && Number.isFinite(Number(draft.shape3d.thighCm));
  const order = (id) => FIT_BANDS.findIndex((x) => x.id === id);
  // drafted with a thigh measurement and already in that band: the thigh here is bigger than the one drafted for
  if (draft && draft.fitMode === 'measure' && drafted && order(b.id) <= order(draft.band)) {
    return `These were drafted for a ${r1(Number(draft.shape3d.thighCm))} cm thigh. Check your thigh measurement, then re-draft the shorts and the legs made to measure.`;
  }
  return draft && draft.fitMode === 'measure'
    ? `Re-draft the shorts and the legs made to measure with your thigh measurement: their leg join moves up to band ${b.id} (${J} cm).`
    : `Choose band ${b.id} (leg join ${J} cm) for the shorts and the legs together, or made to measure.`;
}
const NOUN1 = { 'skirt-length': 'skirt length', 'trouser-leg': 'trouser leg', sleeve: 'sleeve' };
const NOUN = { 'skirt-length': 'skirt length', 'trouser-leg': 'pair of trouser legs', sleeve: 'pair of sleeves', 'skirt-base': 'skirt base', 'shorts-base': 'shorts base', bodice: 'bodice' };
/** The join a base provides: { join, circ } (from its joins list, else its shape3d). */
export function providedJoin(draft) {
  if (!draft) return null;
  const j = (draft.joins || []).find((x) => x && x.side === 'provides' && Number.isFinite(Number(x.circumferenceCm)));
  if (j) return { join: j.join, circ: Number(j.circumferenceCm) };
  const s3 = draft.shape3d || {};
  if (draft.kind === 'skirt-base') {
    const rings = cleanRings(s3.rings, null);
    const r = rings && (rings.find((q) => Math.abs(q.d - SKIRT_JOIN_CM) < 1e-6) || rings[rings.length - 1]);
    return r ? { join: 'skirt-length', circ: r.circ } : null;
  }
  if (draft.kind === 'shorts-base' && Number.isFinite(Number(s3.legJoinCirc))) return { join: 'trouser-leg', circ: Number(s3.legJoinCirc) };
  if (draft.kind === 'bodice' && Number.isFinite(Number(s3.sleeveJoinCirc))) return { join: 'sleeve', circ: Number(s3.sleeveJoinCirc) };
  return null;
}
/** Body girth along a limb from its join, as a share of the upper arm / thigh: [d cm, share]. */
const ARM_TAPER = [[0, 1.03], [10, 0.94], [20, 0.8], [30, 0.8], [40, 0.59], [46, 0.54]];
const LEG_TAPER = [[0, 0.99], [12, 0.75], [24, 0.6], [30, 0.57], [42, 0.58], [54, 0.42], [62, 0.37]];
function taper(table, d) {
  if (d <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [d1, v1] = table[i];
    if (d <= d1) { const [d0, v0] = table[i - 1]; return lerp(v0, v1, (d - d0) / (d1 - d0)); }
  }
  return table[table.length - 1][1];
}
/** Join circumferences must match exactly (Fit Standard); allow float noise only. */
const JOIN_MATCH_CM = 0.25;

/**
 * How a drafted module sits on a body with girths {bust, waist, hip, upperArm,
 * thigh}. ctx (optional, from the body itself): { bodyAlong(d): body girth
 * under an extension's ring at distance d, armAtCap: arm girth at the bodice's
 * cap-sleeve edge, hasBase: the extension's base is in the outfit, baseJoin:
 * { circ, band, kind } of that base's join }.
 * Returns { kind, status: 'fits'|'loose'|'tight'|'wontfit'|'mismatch', setting, message, render:
 * girths to draw (cm) }. 'wontfit': a join smaller than (or the same as) the limb it
 * must pass round, so it can't be worn at all; 'tight': it closes, with too little room. Drawn sizes never exceed the finished garment: a body
 * too big for it shows as an opening at the garment's fastening.
 */
export function moduleFit(draft, girths, ctx = {}) {
  const kind = draft && draft.kind;
  const s3 = (draft && draft.shape3d) || {};
  const dg = (draft && draft.draftGirths) || {};
  const g = girths || {};
  const range = ADJUST_RANGE_CM;
  const label = (draft && draft.label) || kind;
  const c = ctx || {};
  if (kind === 'skirt-base' || kind === 'shorts-base') {
    const rings = cleanRings(s3.rings, null);
    const W = num(s3.waistCirc, rings ? rings[0].circ : 80);
    const Hc = num(s3.hipCirc, rings && rings[1] ? rings[1].circ : W + 26);
    const eW = Number.isFinite(dg.waist) ? W - dg.waist : DEFAULT_EASE.waist;
    const eH = Number.isFinite(dg.hip) ? Hc - dg.hip : DEFAULT_EASE.hip;
    const gw = num(g.waist, W - eW - range / 2);
    const gh = num(g.hip, Hc - eH);
    const want = W - (gw + Math.max(eW, WAIST_MIN_EASE)); // take-in wanted at the waist
    const hipNeed = gh + CLOTH_EASE;                        // the hip line must clear the hips
    const hipShort = hipNeed - Hc;
    // the hip line is drafted for the band top (or your hip + half the range); fully
    // taken in it still sits this much looser than intended over your hips
    const hipLoose = (Hc - eH) - gh - range;
    let status = 'fits';
    let set;
    if (want < -0.05) { status = 'tight'; set = tabSetting(0); } else if (hipShort > 0.05) { status = 'tight'; set = tabSetting(0); } else if (want > range + 0.05 || hipLoose > 0.05) { status = 'loose'; set = tabSetting(Math.min(want, range)); } else set = tabSetting(want);
    const T = set.takeInCm;
    // the tabs take in the waist fully and the hip line by up to half; the hip
    // is never drawn smaller than the hips need nor bigger than it is finished
    const hipRender = clamp(hipNeed, Hc - T * 0.5, Hc);
    const vent = kind === 'shorts-base' ? 'side vents' : 'side vents';
    let message;
    if (status === 'tight' && want < -0.05) {
      message = `${label}: too tight at the waist even with both tabs let right out, so the ${vent} can't close (about ${r1(-want)} cm short). ${advice(draft, 'larger', g)}`;
    } else if (status === 'tight') {
      message = `${label}: snug over the hips: the finished hip is ${r1(Hc)} cm and your hips need about ${r1(hipShort)} cm more${want > range + 0.05 ? ', even though the waist is loose' : ''}. ${advice(draft, 'larger', g)}`;
    } else if (status === 'loose' && want > range + 0.05) {
      const hipToo = hipLoose > 0.05 ? `, and about ${r1(hipLoose)} cm loose over the hips` : '';
      // a hip that fits (or is snug) would not fit a smaller band: only made to measure helps
      message = `${label}: still ${r1(want - range)} cm loose at the waist with both tabs fully in${hipToo}. ${hipLoose > 0.05 ? advice(draft, 'smaller', g) : oneGirthAdvice(draft, g)}`;
    } else if (status === 'loose') {
      message = `${label}: the waist fits with the tabs taken in ${set.takeInCm} cm, but it stays about ${r1(hipLoose)} cm loose over the hips even fully taken in. ${oneGirthAdvice(draft, g)}`;
    } else {
      const both = T === 0 ? 'both tabs let right out (on the first button)'
        : set.left === set.right ? `both tabs ${tabOn(set.left)} (taken in ${T} cm)`
          : `one tab ${tabOn(set.left)}, the other ${tabOn(set.right)} (taken in ${T} cm)`;
      // the leg openings fix the room too: the thigh grows with the hip (DERIVED.thigh)
      const legRoom = kind === 'shorts-base' && Number.isFinite(num(s3.legJoinCirc, NaN)) && Number.isFinite(g.thigh)
        ? Math.floor(((s3.legJoinCirc - g.thigh - THIGH_EASE) / THIGH_PER_HIP) * 10) / 10 : Infinity;
      message = `${label}: fits, with ${both}. ${room(Math.min(want, -hipShort, legRoom), range - want, draft)}`;
    }
    // the leg openings must clear the thighs too (the trouser-leg join, fixed per band)
    const legJ = num(s3.legJoinCirc, NaN);
    if (kind === 'shorts-base' && Number.isFinite(legJ) && Number.isFinite(g.thigh) && r1(legJ - g.thigh) < THIGH_EASE) {
      const legMsg = r1(legJ - g.thigh) <= 0
        ? `the ${r1(legJ)} cm leg openings are ${r1(legJ - g.thigh) < 0 ? 'smaller than' : 'the same as'} your thigh (${r1(g.thigh)} cm), so the legs won’t fit.`
        : `the ${r1(legJ)} cm leg openings leave only ${r1(legJ - g.thigh)} cm round your thigh (${r1(g.thigh)} cm), less than the ${THIGH_EASE} cm it needs.`;
      message = status === 'tight' ? `${message} Also, ${legMsg}` : `${label}: ${legMsg} ${thighJoinAdvice(draft, g.thigh + THIGH_EASE)}`;
      status = r1(legJ - g.thigh) <= 0 ? 'wontfit' : 'tight';
    }
    return {
      kind, status, message,
      setting: { adjuster: 'waist-tabs', leftButton: set.left, rightButton: set.right, takeInCm: T },
      // (a setting within the tolerance of the take-in wanted never draws the band into the body)
      render: { waist: Math.min(W, Math.max(W - T, gw + WAIST_MIN_EASE)), hip: hipRender, takeInCm: T },
      grow: r1(Math.max(0, Math.min(want, -hipShort))),
    };
  }
  if (kind === 'bodice') {
    const O_b = num(s3.bustCirc, 100); const O_w = num(s3.waistCirc, 82);
    const C_b = num(s3.bustCircClosed, O_b - range); const C_w = num(s3.waistCircClosed, O_w - range);
    const maxGap = num(s3.lacingGapMaxCm, (O_b - C_b) / 2);
    const eB = Number.isFinite(dg.bust) ? O_b - dg.bust : DEFAULT_EASE.bust;
    const eW = Number.isFinite(dg.waist) ? O_w - dg.waist : DEFAULT_EASE.bust;
    const needB = num(g.bust, O_b - eB - range / 2) + eB;
    const needW = num(g.waist, O_w - eW - range / 2) + eW;
    const gB = (needB - C_b) / 2; const gW = (needW - C_w) / 2;
    const J = num(s3.sleeveJoinCirc, 37);
    const armCap = s3.detachable ? NaN : num(c.armAtCap, NaN);
    // compared as the message shows them (to 0.1 cm), so 'needs more' is never 0.0 cm
    const capShort = Number.isFinite(armCap) ? r1(ARM_JOIN_EASE) - r1(J - armCap) : -1;
    let status = 'fits';
    if (gB > maxGap + 0.05 || gW > maxGap + 0.05 || capShort > 0.05) status = 'tight';
    else if (gB < -0.05 || gW < -0.05) status = 'loose'; // laced edge to edge and still loose on bust or waist
    const gapB = clamp(gB, 0, maxGap); const gapW = clamp(gW, 0, maxGap);
    let message;
    if (status === 'tight' && (gB > maxGap + 0.05 || gW > maxGap + 0.05)) {
      const where = gB - maxGap >= gW - maxGap ? 'bust' : 'waist';
      message = `${label}: the side lacing is fully open and it is still tight at the ${where} (${r1(2 * (Math.max(gB, gW) - maxGap))} cm short), so the lacing gapes past its underlay. ${advice(draft, 'larger', g)}`;
    } else if (status === 'tight') {
      message = `${label}: the cap sleeves are snug on the upper arm (they open to ${r1(J)} cm; your arm needs about ${r1(capShort)} cm more). ${advice(draft, 'larger', g, true)}`;
    } else if (status === 'loose' && gB < -0.05 && gW < -0.05) {
      message = `${label}: laced edge to edge and still ${r1(-2 * gB)} cm loose at the bust and ${r1(-2 * gW)} cm at the waist. ${advice(draft, 'smaller', g)}`;
    } else if (status === 'loose') {
      const [lw, fw, fg, fgap] = gB < -0.05 ? ['bust', 'waist', gW, gapW] : ['waist', 'bust', gB, gapB];
      const fitsAt = fg > 0.05 ? `open ${r1(fgap)} cm each side at the ${fw}` : `closed at the ${fw}`;
      message = `${label}: the side lacing fits the ${fw} (${fitsAt}), but laced edge to edge it stays ${r1(-2 * Math.min(gB, gW))} cm loose at the ${lw}. ${oneGirthAdvice(draft, g)}`;
    } else {
      const at = (gg, gap, where) => (gg < -0.05 ? `closed at the ${where} with ${r1(-2 * gg)} cm to spare` : r1(gap) <= 0 ? `closed at the ${where}` : `open ${r1(gap)} cm each side at the ${where}`);
      // the cap sleeves fix the room too: the arm grows with the bust (DERIVED.upperArm)
      const capRoom = Number.isFinite(armCap) ? (J - armCap - ARM_JOIN_EASE) / (ARM_AT_SLEEVE_JOIN * ARM_PER_BUST) : Infinity;
      message = `${label}: fits, with the side lacing ${at(gB, gapB, 'bust')} and ${at(gW, gapW, 'waist')}. ${room(Math.min(2 * (maxGap - Math.max(gB, gW)), Math.floor(capRoom * 10) / 10), 2 * Math.max(gB, gW), draft)}`;
    }
    return {
      kind, status, message,
      setting: { adjuster: 'side-lacing', gapBustCm: r1(gapB), gapWaistCm: r1(gapW), eyeletSpacingCm: ADJUSTERS['side-lacing'].eyeletSpacingCm },
      render: { bust: C_b + 2 * gapB, waist: C_w + 2 * gapW, gapBust: gapB, gapWaist: gapW, closedBust: C_b, closedWaist: C_w, maxGap },
    };
  }
  // A mini ends at the upper arm. Its hem is the only ring that needs to
  // clear the arm, so there is no extension length or cuff to fit.
  if (kind === 'sleeve' && s3.mini) {
    const spare = r1(s3.hemCm - num(c.armAtCap, g.upperArm));
    const status = spare <= 0 ? 'wontfit' : spare < ARM_JOIN_EASE ? 'tight' : 'fits';
    const message = status === 'fits' ? 'Mini sleeves attach at the armholes. Check the fastening on a toile.'
      : 'The mini sleeve hem needs more room at the upper arm.';
    return { kind, status, message, setting: {adjuster:null,joinCm:s3.hemCm}, render:{} };
  }
  // extensions: every ring is fixed by the draft (the join by the standard)
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 40 }, { d: 1, circ: 40 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const hasBase = c.hasBase !== false;
  // a sleeve with its own head (garments/mini.js): its zip runs round the armhole, not round the arm
  const armholeZip = kind === 'sleeve' && s3.detachable ? num(((draft.joins || []).find((x) => x.join === 'sleeve') || {}).zipLengthCm, 0) : 0;
  // body girth under each ring: from the body itself when known, else from the measurements
  // (typical limb tapers, as shares of the upper arm / thigh, measured on the
  // mannequin: elbow ~0.8, wrist ~0.54; knee ~0.57, calf ~0.58, ankle ~0.37)
  const fallback = {
    sleeve: (d) => num(g.upperArm, J - 8) * taper(ARM_TAPER, d),
    'trouser-leg': (d) => num(g.thigh, J - 14) * taper(LEG_TAPER, d),
    'skirt-length': (d) => num(g.hip, J - 14) * lerp(0.967, 0.8, clamp(d / 30, 0, 1)),
  }[kind];
  const along0 = typeof c.bodyAlong === 'function' ? c.bodyAlong : fallback;
  // your thigh measurement always counts at the zip, even where the body model is slimmer
  const thighKnown = kind === 'trouser-leg' && Number.isFinite(g.thigh);
  const along = thighKnown ? (d) => (d < 6 ? Math.max(along0(d) || 0, g.thigh) : along0(d)) : along0;
  // a sleeve's cuff or hem band sits close round the wrist or elbow, a balloon leg's band round the leg
  const cuffD = kind === 'sleeve' || kind === 'trouser-leg' ? cuffStart(rings) : Infinity;
  // ease each ring needs; at the leg zip, the drafts' least thigh ease
  const needAt = (d) => (kind === 'skirt-length' ? CLOTH_EASE : kind === 'trouser-leg' && d < 6 ? THIGH_EASE : kind === 'sleeve' && d < 6 ? ARM_JOIN_EASE : LIMB_EASE);
  // every close band needs CUFF_EASE where it is sized to close. A sleeve's cuff is sized on the
  // wrist (or elbow), 1 cm above its hem (garments/sleeve.js bendEaseCm, elbowBelowCm); a leg
  // band is centred on the knee or ankle it is sized for (garments/shorts.js). Judged there,
  // its edges only have to clear the limb.
  const legBand = kind === 'trouser-leg' && Number.isFinite(cuffD);
  const fitD = kind === 'sleeve' ? Math.max(cuffD, L - 1) : legBand ? (cuffD + L) / 2 : -Infinity;
  const checks = [];
  for (const r of rings) {
    if (r.d < cuffD - 1e-6) checks.push({ r, b: along && along(r.d), need: needAt(r.d) });
    else if (r.d < fitD || legBand) checks.push({ r, b: along && along(fitD), need: CUFF_EASE }, { r, b: along && along(r.d), need: CUFF_CLEAR });
    else checks.push({ r, b: along && along(r.d), need: CUFF_EASE });
  }
  let worst = null;
  for (const { r, b, need } of checks) {
    if (!(b > 0)) continue;
    const spare = r.circ - b;
    if (!worst || spare - need < worst.spare - worst.need) worst = { d: r.d, spare, circ: r.circ, body: b, need };
  }
  const atJoin = along ? along(0) : 0;
  // compared as the message shows them (to 0.1 cm): never 'leaves 3.6 cm, less than the 3.6 cm it needs'
  const tight = !!worst && r1(worst.spare) < r1(worst.need);
  // only the join ring itself is 'the zip'; a ring a few cm below it is named by where it is
  const atZip = !!worst && worst.d < 0.5 && kind !== 'skirt-length';
  const placeName = (d) => {
    if (kind === 'sleeve') return d < 0.5 ? 'the upper arm at the zip' : d < 6 ? `the upper arm ${r1(d)} cm below the zip` : d >= L - 6 ? (L > 35 ? 'the wrist' : 'the elbow') : 'the arm';
    if (kind === 'trouser-leg') return d < 0.5 ? 'the thigh at the zip' : d < 6 ? `the thigh ${r1(d)} cm below the zip` : d >= L - 6 ? (L > 45 ? 'the ankle' : 'the knee') : 'the leg';
    return d < 6 ? 'the hips and thighs at the zip' : 'the legs';
  };
  const onto = {
    sleeve: s3.detachable ? 'zips in at the armhole' : hasBase ? 'zips onto the cap sleeve' : 'zips onto a bodice’s cap sleeve',
    'trouser-leg': hasBase ? 'zips onto the shorts' : 'zips onto a shorts base',
    'skirt-length': hasBase ? 'zips onto the skirt base' : 'zips onto a skirt base',
  }[kind];
  if (!onto) return { kind, status: 'fits', message: `${label}: nothing to adjust.`, setting: null, render: {} };
  const addBase = hasBase ? '' : ` Add a ${{ sleeve: 'bodice', 'trouser-leg': 'shorts base', 'skirt-length': 'skirt base' }[kind]} to wear it.`;
  // the join zips must be the same length (same band): pieces from other bands won't zip on
  const base = c.baseJoin;
  if (hasBase && base && Number.isFinite(base.circ) && Math.abs(base.circ - J) > JOIN_MATCH_CM) {
    const eb = draft && draft.band ? `band ${draft.band} ` : '';
    const bb = base.band ? `band ${base.band} ` : '';
    const baseNoun = NOUN[base.kind] || 'base';
    const message = `${label}: won’t zip on. This ${eb}${NOUN1[kind]}’s zip is ${r1(J)} cm and the ${bb}${baseNoun}’s is ${r1(base.circ)} cm; Fit Standard zips only join pieces of the same band.${base.band ? ` A band ${base.band} ${NOUN1[kind]} will zip on.` : ''}`;
    return {
      kind, status: 'mismatch', message,
      setting: { adjuster: null, joinCm: J, baseJoinCm: base.circ }, render: { joinGapCm: 2.5 },
    };
  }
  let message;
  if (tight) {
    const need = worst.need;
    // a leg's hem band is sized from the band's join, as made to measure in the same band is:
    // only a larger band's band is bigger
    const bandTip = legBand && worst.d >= cuffD - 1e-6 && draft && draft.fitMode !== 'measure' && draft.band !== FIT_BANDS[FIT_BANDS.length - 1].id;
    const tipLarger = bandTip ? 'A larger band will fit better.' : advice(draft, 'larger', g, atZip);
    message = kind === 'trouser-leg' && atZip
      ? `${label}: ${r1(worst.spare) > 0 ? `tight at the thigh: the ${r1(worst.circ)} cm zip leaves only ${r1(worst.spare)} cm round your thigh (${worst.body === g.thigh ? '' : 'about '}${r1(worst.body)} cm), less than the ${r1(need)} cm it needs to move` : `won’t fit: the ${r1(worst.circ)} cm zip is ${r1(worst.spare) < 0 ? 'smaller than' : 'the same as'} your thigh (${worst.body === g.thigh ? '' : 'about '}${r1(worst.body)} cm)`}. ${thighJoinAdvice(draft, worst.body + need)}`
      : worst.spare > 0.05
      ? `${label}: snug at ${placeName(worst.d)}: ${r1(worst.circ)} cm of fabric round about ${r1(worst.body)} cm of body leaves ${r1(worst.spare)} cm of ease, less than the ${r1(need)} cm it needs to move freely. ${tipLarger}`
      : `${label}: too tight at ${placeName(worst.d)}: ${r1(worst.circ)} cm of fabric round about ${r1(worst.body)} cm of body, so it can't close there. ${tipLarger}`;
  } else {
    const where = kind === 'sleeve' ? 'your upper arm' : kind === 'trouser-leg' ? 'your thigh' : 'your hips and thighs';
    const room = Math.max(0, Math.round(J - atJoin));
    // (the armhole zip goes round the shoulder, so it is never compared with the arm: the sleeve itself is)
    const spare = !(atJoin > 0) ? '' : armholeZip ? `, and has about ${room} cm of room round ${where}` : `, about ${room} cm more than ${where} there`;
    message = `${label}: ${onto} with its ${r1(armholeZip || J)} cm zip${spare}.${addBase} Nothing to adjust.`;
  }
  return {
    kind, status: !tight ? 'fits' : (kind === 'trouser-leg' || kind === 'sleeve') && atZip && r1(worst.spare) <= 0 ? 'wontfit' : 'tight', message,
    setting: { adjuster: null, joinCm: J }, render: {},
  };
}

// ---------------------------------------------------------------------------
// Module builders
// ---------------------------------------------------------------------------

const SEAM_BACK = -Math.PI / 2;

function vRow(world) { return world; }

/** Ring spec for the skirt-length join (shared by skirt base and skirt lengths). */
function skirtJoinRing(fit, circ, drop = 0) {
  const y = fit.waistY - skirtJoinCm() - drop;
  const ctx = ringCtx(SKIRT_COLS, SEAM_BACK);
  const body = bodyRays(fit.polyAt(y), ctx);
  const sol = solveSplit({ ctx, body, blend: 0.45, asp: 0.8, circ, cBase: circ }, SPLITS.skirt);
  return { y, ctx, body, sol };
}

function ringToWorldVertical(xy, cols, y, cx = 0, cz = 0) {
  const row = new Float64Array(cols * 3);
  for (let j = 0; j < cols; j++) { row[3 * j] = cx + xy[2 * j]; row[3 * j + 1] = y; row[3 * j + 2] = cz + xy[2 * j + 1]; }
  return row;
}

function rowPoints(row, cols) {
  const pts = [];
  for (let j = 0; j < cols; j++) pts.push([row[3 * j], row[3 * j + 1], row[3 * j + 2]]);
  return pts;
}

/**
 * Point of a horizontal world row (closed, around the y axis) in the direction
 * theta (XZ angle), or null where theta falls in an opening.
 */
function rowAtAngle(row, cols, theta, gaps = []) {
  const gap = new Set(gaps);
  let best = null;
  for (let j = 0; j < cols; j++) {
    if (gap.has(j)) continue;
    const k = (j + 1) % cols;
    const ax = row[3 * j]; const az = row[3 * j + 2]; const bx = row[3 * k]; const bz = row[3 * k + 2];
    const a0 = Math.atan2(az, ax); let a1 = Math.atan2(bz, bx);
    let d = a1 - a0; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU;
    let t0 = theta - a0; t0 = Math.atan2(Math.sin(t0), Math.cos(t0));
    if (Math.abs(d) < 1e-9) { if (Math.abs(t0) < 1e-6) best = [ax, row[3 * j + 1], az]; continue; }
    const t = t0 / d;
    if (t < -1e-9 || t > 1 + 1e-9) continue;
    const p = [lerp(ax, bx, t), lerp(row[3 * j + 1], row[3 * k + 1], t), lerp(az, bz, t)];
    if (!best || Math.hypot(p[0], p[2]) > Math.hypot(best[0], best[2])) best = p;
    void a1;
  }
  return best;
}

/** The finished tab outline as a quad grid; a raised, stitched strap with a rounded end. */
function tabMesh(rowsT, nA, nB, radial) {
  const nV = (nB + 1) * (nA + 1);
  const positions = new Float32Array(nV * 3);
  const normals = new Float32Array(nV * 3);
  const uvs = new Float32Array(nV * 2);
  for (let rI = 0; rI <= nB; rI++) {
    for (let c = 0; c <= nA; c++) {
      const o = rI * (nA + 1) + c;
      positions.set(rowsT[rI].subarray(3 * c, 3 * c + 3), 3 * o);
      normals.set(radial([rowsT[rI][3 * c], 0, rowsT[rI][3 * c + 2]]), 3 * o);
      uvs[2 * o] = (c / nA) * 9; uvs[2 * o + 1] = (rI / nB) * 2;
    }
  }
  const indices = [];
  for (let rI = 0; rI < nB; rI++) {
    for (let c = 0; c < nA; c++) {
      const a = rI * (nA + 1) + c; const b = a + 1; const cc = a + nA + 1; const d = cc + 1;
      indices.push(a, b, cc, b, d, cc);
    }
  }
  const A = [positions[0], positions[1], positions[2]];
  const B = [positions[3], positions[4], positions[5]];
  const C = [positions[(nA + 1) * 3], positions[(nA + 1) * 3 + 1], positions[(nA + 1) * 3 + 2]];
  const fn = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]);
  const out = radial(A);
  if (fn[0] * out[0] + fn[2] * out[2] < 0) for (let q = 0; q < indices.length; q += 3) { const t = indices[q + 1]; indices[q + 1] = indices[q + 2]; indices[q + 2] = t; }
  return { positions, normals, uvs, indices, weights: new Float32Array(nV), grid: null, field: null, hidden: null };
}

/**
 * Waistband tabs + buttons at both side seams. waistRow / bandRow: world rows
 * (cols points, may hold openings `gaps`) at the waist and the waistband's foot.
 * A side whose vent is open (the body is too big) shows its buttons but no
 * tab: it can't reach across.
 */
function addWaistTabs(clothParts, metal, stitch, waistRow, bandRow, cols, setting, gaps = [], openSides = {}, coverY = Infinity, backCm = {}) {
  const yTop = waistRow[1]; const yBot = bandRow[1];
  const yMid = (yTop + yBot) / 2;
  // under a bodice (its hem at coverY) the tabs are hidden; a tab whose buttons show below the
  // hem is drawn up to the hem only (a bare sliver of tab, buttons covered, is left out)
  const hFull = Math.max(1.4, Math.min(2.2, (yTop - yBot) * 0.62));
  if (yMid + 0.55 > coverY - 0.1) return;
  const yLo = yMid - hFull / 2; const yHi = Math.min(yMid + hFull / 2, coverY - 0.15);
  const hBand = yHi - yLo;
  const mid = new Float64Array(cols * 3);
  for (let q = 0; q < mid.length; q++) mid[q] = lerp(waistRow[q], bandRow[q], 0.5);
  const radial = (p) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] / l, 0, p[2] / l]; };
  const at = (theta, lift) => {
    const p = rowAtAngle(mid, cols, theta, gaps);
    if (!p) return null;
    const r = radial(p);
    return [p[0] + r[0] * lift, p[1], p[2] + r[2] * lift];
  };
  for (const side of [1, -1]) {
    const thSide = side > 0 ? 0 : Math.PI;
    const ps = at(thSide, 0) || at(thSide + side * 0.15, 0);
    const R0 = ps ? Math.hypot(ps[0], ps[2]) : 12;
    // front is +z: on the right side (theta 0) front means increasing theta; on the left (theta PI) decreasing
    // (2A) backCm[side]: the whole tab and its buttons moved that far towards the back
    const off = num(backCm[side], 0);
    const thAt = (arc) => (side > 0 ? thSide + (arc - off) / R0 : thSide - (arc - off) / R0);
    const btn = side > 0 ? setting.rightButton : setting.leftButton;
    const buttons = [1.6, 4.1, 6.6];
    for (let k = 0; k < 3; k++) {
      const p = at(thAt(buttons[k]), 0.32);
      if (p) addDisc(metal, [p[0], yMid, p[2]], radial(p), 0.5, 0.2, 12);
    }
    if (openSides[side > 0 ? 'right' : 'left']) continue;
    // the tab: from 2.5 cm behind the side seam to just past its button
    const a0 = -2.5; const a1 = buttons[btn - 1] + 0.75;
    const nA = 12; const nB = 4;
    const rowsT = [];
    let ok = true;
    for (let rI = 0; rI <= nB; rI++) {
      const y = yLo + (hBand * rI) / nB;
      const row = new Float64Array((nA + 1) * 3);
      for (let c = 0; c <= nA; c++) {
        const arc = lerp(a0, a1, c / nA);
        const p = at(thAt(arc), 0.26);
        if (!p) { ok = false; break; }
        // rounded tab end
        const endT = clamp((arc - (a1 - 0.8)) / 0.8, 0, 1);
        const yc = (yLo + yHi) / 2;
        const yy = yc + (y - yc) * Math.sqrt(Math.max(0, 1 - endT * endT * 0.85));
        row[3 * c] = p[0]; row[3 * c + 1] = yy; row[3 * c + 2] = p[2];
      }
      if (!ok) break;
      rowsT.push(row);
    }
    if (!ok) continue;
    clothParts.push(tabMesh(rowsT, nA, nB, radial));
    // edge stitching round the tab, so it reads as a sewn strap with an edge
    const outline = [];
    const inset = (rI, c, dy) => { const r = rowsT[rI]; const p = [r[3 * c], r[3 * c + 1] + dy, r[3 * c + 2]]; const n = radial(p); return [p[0] + n[0] * 0.05, p[1], p[2] + n[2] * 0.05]; };
    for (let c = 1; c <= nA - 1; c++) outline.push(inset(0, c, 0.22));
    for (let c = nA - 1; c >= 1; c--) outline.push(inset(nB, c, -0.22));
    addTube(stitch, outline, 0.045, { closed: true, sides: 4 });
    // the tab's shadowed lower edge: a slim roll under it
    const lip = [];
    for (let c = 0; c <= nA; c++) { const r = rowsT[0]; const p = [r[3 * c], r[3 * c + 1], r[3 * c + 2]]; const n = radial(p); lip.push([p[0] - n[0] * 0.08, p[1] + 0.02, p[2] - n[2] * 0.08]); }
    addTube(stitch, lip, 0.09, { sides: 5 });
    // the button the tab is fastened on sits on top of the tab
    const pb = at(thAt(buttons[btn - 1]), 0.52);
    if (pb) addDisc(metal, [pb[0], yMid, pb[2]], radial(pb), 0.52, 0.2, 12);
  }
}

/** Where a top's lap hides the builders' own waist tabs (the capsule's luxe path draws its own, below the lap). */
const tabCover = (ctx) => (ctx.capsule && ctx.luxe ? -Infinity : num(ctx.coverY, Infinity));

/** Is the opening at a split column wide enough to show (either side)? */
function openSidesOf(row, cols, gaps) {
  const out = {};
  for (const k of gaps) {
    const w = Math.hypot(row[3 * (k + 1)] - row[3 * k], row[3 * (k + 1) + 2] - row[3 * k + 2]);
    if (w > 0.3) out[row[3 * k] >= 0 ? 'right' : 'left'] = true;
  }
  return out;
}

/** Edge rolls along both sides of an opening (cloth edges, not a cut), as trims. */
function addOpeningEdges(sink, rows, gapCols) {
  for (const k of gapCols) {
    for (const side of [0, 1]) {
      const pts = [];
      for (const row of rows) {
        const a = row.p(k); const b = row.p(k + 1);
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.25) { if (pts.length > 1) addTube(sink, pts.splice(0), 0.12, { sides: 5 }); pts.length = 0; continue; }
        pts.push(side ? b : a);
      }
      if (pts.length > 1) addTube(sink, pts, 0.12, { sides: 5 });
    }
  }
}

/** skirt-base: waist -> hip -> skirt-length join (36 cm below the waist, Fit Standard). */
function buildSkirtBase(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 80 }, { d: 20, circ: 106 }, { d: 30, circ: 114 }]);
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const rnd = adj.render || {};
  const T = Number.isFinite(rnd.takeInCm) ? rnd.takeInCm : 0;
  const dJoin = rings[rings.length - 1].d;
  const J = rings[rings.length - 1].circ;
  const hipRing = rings.find((r) => r.d > 0 && r.d < dJoin) || { d: Math.min(20, dJoin * 0.66), circ: (rings[0].circ + J) / 2 };
  // take-in from the waist tabs: full at the waist, the hip as moduleFit sets it, none at the zip
  const hipC = Number.isFinite(rnd.hip) ? rnd.hip : hipRing.circ;
  const hipT = hipRing.circ - hipC;
  const keysD = rings.map((r) => r.d);
  const keysC = rings.map((r) => r.circ - (r.d === 0 ? T : r.d <= hipRing.d ? lerp(T, hipT, r.d / hipRing.d) : hipT * Math.max(0, 1 - (r.d - hipRing.d) / Math.max(1, dJoin - hipRing.d))));
  keysC[keysC.length - 1] = J;
  const spline = monotone(keysD, keysC);
  // between the waist and the hip line the darts shape the cloth to the body:
  // it follows the body with the ease blending from the waist's to the hip's
  const yAt = (d) => fit.waistY - (d / dJoin) * skirtJoinCm();
  const easeW = keysC[0] - fit.girthAt(yAt(0));
  const easeH = hipC - fit.girthAt(yAt(hipRing.d));
  const circAt0 = (d) => (d > 0 && d < hipRing.d ? fit.girthAt(yAt(d)) + lerp(easeW, easeH, smooth01(d / hipRing.d)) : spline(d));
  const circAt = circAt0;
  const n = SKIRT_COLS;
  const rctx = ringCtx(n, SEAM_BACK);
  // (2A) a lip hem (Fit Standard 0.2 hemLipCm): both layers run on past the hem zip; the outer
  // lip is drawn, a little outside the join ring so a skirt length zipped in sits under it
  const LIP = clamp(num(s3.hemLipCm, 0), 0, 6);
  const LIP_OUT = 0.25;
  const ds = rowDistances(keysD, dJoin, 1.2);
  if (LIP > 0) for (const k of [0.5, 1.2, 2.2, 3.2, LIP].filter((v) => v <= LIP + 1e-9)) ds.push(dJoin + k);
  const joinI = ds.findIndex((d) => Math.abs(d - dJoin) < 1e-9);
  const rowsW = []; const vs = []; const ringRows = [];
  const join = skirtJoinRing(fit, J);
  const cols = join.sol.cols;
  const gaps = join.sol.gaps;
  const wb = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  // designed pleats: stitched down to stitchedCm, released below as a radial zig-zag (knife)
  // or square wave (box); closed again at the join when a skirt length zips on
  const DZ = s3.design && typeof s3.design === 'object' && s3.design.kind === 'skirt-base' ? s3.design : null;
  const PL = DZ && DZ.pleats && DZ.pleats.style && DZ.pleats.style !== 'none' ? DZ.pleats : null;
  const lengthOn = !!(ctx.wornKinds && ctx.wornKinds.has('skirt-length'));
  // under a long bodice the pleats open only below its hem (the part it covers lies flat, as a
  // stitched yoke would), so they never push the bodice out into a smock
  const coverD = ctx.bodiceLongBy > 0 ? (ctx.bodiceLongBy * dJoin) / skirtJoinCm() + 1 : 0;
  const pleatStart = Math.max(num(PL && PL.stitchedCm, 8), Math.min(coverD, dJoin - 6));
  const pleatA = (d) => (PL ? clamp(num(PL.depthCm, 1.4), 0, 2.5) * smooth01((d - pleatStart) / 3) * (lengthOn ? 1 - smooth01((d - (dJoin - 5)) / 5) : 1) : 0);
  const pleatW = [];
  let maxOpen = 0;
  for (const d of ds) {
    let sol;
    const y = d > dJoin ? fit.waistY - skirtJoinCm() - (d - dJoin) : fit.waistY - (d / dJoin) * skirtJoinCm();
    if (Math.abs(d - dJoin) < 1e-9) sol = join.sol;
    else if (d > dJoin) {
      // the lip, below the hem zip: the join's ring carried straight down (the pattern's sides run
      // straight on), eased out to the outer lip
      const yl = fit.waistY - skirtJoinCm() - (d - dJoin);
      const circ = J + TAU * LIP_OUT * smooth01((d - dJoin) / 1);
      sol = solveSplit({ ctx: rctx, body: bodyRays(fit.polyAt(yl), rctx), blend: 0.45, asp: 0.8, circ, cBase: circ, gap: GAP }, SPLITS.skirt);
    } else {
      const blend = d <= hipRing.d ? 0 : 0.45 * smooth01((d - hipRing.d) / Math.max(1, dJoin - hipRing.d));
      const body = bodyRays(fit.polyAt(y), rctx);
      // a snug waistband sits close; below it the clearance grows as the ease allows
      const gap = d <= wb ? WAIST_GAP : d < hipRing.d ? clamp((circAt(d) - fit.girthAt(y) - 0.3) / TAU, WAIST_GAP, GAP) : GAP;
      sol = solveSplit({ ctx: rctx, body, blend, asp: 0.8, circ: circAt(d), gap }, SPLITS.skirt);
    }
    maxOpen = Math.max(maxOpen, sol.openCm);
    const A = pleatA(d);
    const wRow = new Float64Array(cols);
    if (A > 0.01) {
      const n2 = clamp(Math.round(num(PL.count, 24)), 6, 40);
      const xy = sol.xy.slice();
      for (let j = 0; j < cols; j++) {
        const x = xy[2 * j]; const z = xy[2 * j + 1]; const th = Math.atan2(z, x); const r = Math.hypot(x, z) || 1;
        const ph = ((((th + Math.PI) / TAU) * n2) % 1 + 1) % 1;
        const w = PL.style === 'box' ? (ph < 0.5 ? 0.5 : -0.5) + 0.18 * Math.sin(ph * TAU) : ph - 0.5;
        wRow[j] = w;
        // outwards only: the recess (the folded underlay, side 2) stays on the ring, which is clear
        // of the body, so the cloth is one closed surface with nothing showing through it
        const rr = r + A * (w + 0.5) * 1.6;
        xy[2 * j] = (x / r) * rr; xy[2 * j + 1] = (z / r) * rr;
      }
      sol = { ...sol, xy };
    }
    pleatW.push({ A, w: wRow });
    rowsW.push(ringToWorldVertical(sol.xy, cols, y));
    vs.push(-d);
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: keysC[rings.indexOf(key)], draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols, gaps, openCm: sol.openCm, ...(A > 0.01 ? { pleated: true } : {}) });
  }
  const cRef = Math.sqrt(rings[0].circ * J);
  const main = gridPart(rowsW, cols, { v: vs, cRef, outward: (i) => [0, rowsW[i][1], 0], gaps });
  main.name = 'skirt-base';
  let parts = [main];
  if (PL) {
    // the pleat recesses show the reverse face
    const C1 = cols + 1;
    const fsw = new Float32Array(main.positions.length / 3);
    for (let i = 0; i < rowsW.length; i++) for (let j = 0; j <= cols; j++) { const q = pleatW[i]; if (q.A > 0.35 && q.w[j % cols] < -0.15) fsw[i * C1 + j] = 1; }
    main.faceSwap = fsw;
  }
  let baseDesign = null;
  if (DZ && (DZ.slits || []).length) {
    const yH = rowsW[rowsW.length - 1][1];
    // (a vent in the lip parts by a finger's width; a slit in the hem opens over the leg)
    const SL = slitFn(DZ.slits, () => yH, { openCm: DZ.slits.every((x) => x.inLip) ? 1.1 : 4 });
    const cut = clipPart(main, SL.f);
    cut.name = 'skirt-base';
    // (as on a length: on the finished look the edge of a slit is the cloth itself, rolled in)
    const st = edgeStrip(cut, ctx.luxe ? { roll: 0.26, outer: true } : { width: 0.6 });
    parts = [cut, ...(st ? [st] : [])];
    baseDesign = { slits: SL.list };
  }
  const metal = trimSink(); const zip = trimSink(); const stitch = trimSink();
  // waistband stitch line + tabs
  const bandRowI = ds.findIndex((d) => d >= wb - 1e-9);
  const bandRow = rowsW[Math.max(1, bandRowI)];
  addRowStitch(stitch, bandRow, cols, gaps);
  // a tab may sit towards the back (shape3d.adjusters offsetBackCm)
  const tabBack = {};
  for (const a of Array.isArray(s3.adjusters) ? s3.adjusters : []) if (sideSign(a && a.side)) tabBack[sideSign(a.side)] = num(a.offsetBackCm, 0);
  addWaistTabs(parts, metal, stitch, rowsW[0], bandRow, cols, adj.setting || { leftButton: 1, rightButton: 1 }, gaps, openSidesOf(rowsW[0], cols, gaps), tabCover(ctx), tabBack);
  if (maxOpen > 0.3) addOpeningEdges(stitch, rowsW.map((r) => ({ p: (k) => [r[3 * k], r[3 * k + 1], r[3 * k + 2]] })), gaps);
  addZip(zip, rowPoints(rowsW[joinI], cols), () => [0, rowsW[joinI][1], 0], 0.14, gaps);
  // centre-back seam (where the print meets itself, or doesn't, as on real cloth)
  const seam = trimSink();
  if (!ctx.luxe) addSeamLine(seam, rowsW.map((r) => [r[0], r[1], r[2]]), (k, p) => [0, p[1], 0]);
  // side seams (closed vents), below the waistband
  if (maxOpen <= 0.3 && !ctx.luxe) for (const g of gaps) addSeamLine(seam, rowsW.slice(Math.max(1, bandRowI)).map((r) => [r[3 * g], r[3 * g + 1], r[3 * g + 2]]), (k, p) => [0, p[1], 0]);
  return {
    parts, trims: { metal, zip, stitch, seam }, ringRows, cRef,
    ringParts: parts[0] !== main ? [main] : null, ...(baseDesign ? { design: baseDesign } : {}),
    topY: fit.waistY, bottomY: rowsW[rowsW.length - 1][1],
    joinRings: { 'skirt-length': { row: rowsW[joinI], y: join.y, circ: J } },
    ...(LIP > 0 ? { lipCm: LIP } : {}), // the outer lip over the hem zip (aoShade: what it laps is in its shade)
    openCm: maxOpen,
  };
}

/** A stitch line along a row, just outside the cloth, broken at openings. */
function addRowStitch(sink, row, cols, gaps = []) {
  const gap = new Set(gaps);
  const lift = (j) => { const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]]; const l = Math.hypot(p[0], p[2]) || 1; return [p[0] * (1 + 0.06 / l), p[1], p[2] * (1 + 0.06 / l)]; };
  if (!gaps.length) { addTube(sink, Array.from({ length: cols }, (_, j) => lift(j)), 0.07, { closed: true, sides: 4 }); return; }
  // runs between openings (the ring wraps through column 0)
  const start = (gaps[0] + 1) % cols;
  let run = [];
  for (let q = 0; q <= cols; q++) {
    const j = (start + q) % cols;
    run.push(lift(j));
    if (gap.has(j) || q === cols) { if (run.length > 1) addTube(sink, run, 0.07, { sides: 4 }); run = []; }
  }
}

/** A seam's stitch line down a polyline of cloth points, lifted off the cloth away from centreOf(k). */
function addSeamLine(sink, pts, centreOf, lift = 0.06) {
  const out = pts.map((p, k) => {
    const c = centreOf(k, p);
    const d = norm3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
    return [p[0] + d[0] * lift, p[1] + d[1] * lift, p[2] + d[2] * lift];
  });
  if (out.length >= 2) addTube(sink, out, 0.04, { sides: 4 });
}

function shapeFolds(shape) {
  switch (shape) {
    case 'a-line': return { count: 7, absorb: 0.16, style: 'skirt', type: 'flare' };
    case 'flared': return { count: 11, absorb: 0.5, style: 'skirt', type: 'flare' };
    case 'wide': return { count: 6, absorb: 0.3, style: 'skirt', type: 'flare' };
    case 'bell': return { count: 7, absorb: 0.38, style: 'skirt', type: 'flare' };
    case 'balloon': return { count: 12, absorb: 0.42, style: 'gather', type: 'gather' };
    case 'bishop': return { count: 12, absorb: 0.45, style: 'gather', type: 'gather' };
    case 'puff': return { count: 14, absorb: 0.42, style: 'gather', type: 'gather' };
    default: return { count: 0, absorb: 0, style: 'skirt', type: 'none' };
  }
}

/** Fold profile of a draft: its design's folds and drape when it has a design, else its shape's. */
function foldsOf(d) {
  const s3 = (d && d.shape3d) || {};
  const legacy = shapeFolds(s3.shape || (d && d.options && d.options.shape) || 'straight');
  const D = s3.design;
  if (!D || typeof D !== 'object') return legacy;
  if (D.kind === 'sleeve' || D.kind === 'skirt-length') return designFolds(D.folds, D.drape, legacy);
  if (D.kind === 'trouser-leg') {
    const dr = drapeOf(D.drape);
    if (D.silhouette === 'tapered' || D.silhouette === 'column') return dr.name === 'fluid' ? { count: 6, absorb: 0.15, style: 'skirt', type: 'flare' } : { count: 0, absorb: 0, style: 'skirt', type: 'none' };
    if (dr.name === 'crisp') return { ...legacy, absorb: legacy.absorb * 0.5 };
    if (dr.name === 'fluid') return { ...legacy, count: legacy.count || 6, absorb: Math.min(0.6, legacy.absorb * 1.4 + 0.1) };
    return legacy;
  }
  return legacy;
}

/**
 * The cloth a draft is drawn in (cloth.js): the Remnant Room cloth on its outer face when one is
 * chosen, else the design's own drape word (a studio colour is the capsule's crepe). CL.drape is the
 * class the builder follows; CL.k scales folds, flare, puff, crease, sag and motion against that
 * class's reference cloth, so a piece in its own cloth is drawn as before.
 */
function clothCtx(draft, DZ) {
  const face = draft && draft.faces && draft.faces[draft.faceOut || 'side1'];
  return clothOf(face && typeof face.fabric === 'string' ? face.fabric : null, DZ && DZ.drape, (draft && draft.madeIn) || null);
}
/** The cloth a draft is drawn in (for the luxe passes and the marketplace fullness). */
export function clothOfDraft(draft) {
  const s3 = draft && draft.shape3d;
  return clothCtx(draft, s3 && s3.design && typeof s3.design === 'object' ? s3.design : null);
}
/** Fold count and depth for the cloth: light and supple breaks into more, deeper folds; heavy and stiff into fewer, shallower. */
function clothFolds(F, CL, cols) {
  if (!F || !F.count || CL.k.foldCount === 1 && CL.k.foldDepth === 1) return F;
  const count = clamp(Math.round(F.count * CL.k.foldCount), 3, Math.floor(cols / 6));
  return { ...F, count, absorb: clamp(F.absorb * CL.k.foldDepth, 0, 0.8) };
}
/** How much of the cloth beyond the held ring stands out: gathers by the cloth's puff hold, flare by its flare hold. */
function holdOf(F, CL) { return clamp(F && F.type === 'gather' ? CL.k.puffHold : CL.k.flareHold, 0.5, 1.5); }

/** Vertical drop for rows at cloth distances ds, given a mean radius per row. */
function meridianDrops(ds, meanR) {
  const out = [0];
  for (let i = 1; i < ds.length; i++) {
    const dd = ds[i] - ds[i - 1];
    const dr = meanR[i] - meanR[i - 1];
    out.push(out[i - 1] + Math.sqrt(Math.max(dd * dd - dr * dr, (0.2 * dd) ** 2)));
  }
  return out;
}

/** skirt-length: from the join down to the hem. */
/** A piece that won't zip on (join sizes differ) hangs this far below its base, unzipped. */
function joinGapOf(ctx) { const g = ctx && ctx.fit && ctx.fit.render ? Number(ctx.fit.render.joinGapCm) : 0; return g > 0 ? g : 0; }

/** The extension's own half of a zip that is not zipped to anything (a join that doesn't match). */
function looseZip(trims, row, cols, centre, gaps) {
  const zip = trimSink();
  addZip(zip, rowPoints(row, cols), centre, 0.14, gaps);
  trims.zip = zip;
}

function buildSkirtLength(draft, fit, ctx = {}) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const DZ = s3.design && typeof s3.design === 'object' && s3.design.kind === 'skirt-length' ? s3.design : null;
  const CL = clothCtx(draft, DZ); const DR = drapeOf(CL.drape); const SOFT = !!DZ || CL.shop;
  let rings = cleanRings(s3.rings, [{ d: 0, circ: 114 }, { d: 40, circ: 130 }]);
  const lengthsCm = s3.lengthsCm;
  const J = rings[0].circ;
  const L0 = rings[rings.length - 1].d;
  // designed hem: the length below the join at every angle (pattern lengths at CF, CB, sides)
  const HEM = DZ ? hemLength({ base: L0, hem: DZ.hem, asym: DZ.asym, lengthsCm }) : null;
  if (HEM && HEM.max > L0 + 0.5) {
    // the drafted cone runs on below its last ring to the longest point of the hem
    const a = rings[rings.length - 2]; const b = rings[rings.length - 1];
    const slope = Math.max(0, (b.circ - a.circ) / Math.max(1e-6, b.d - a.d));
    rings = [...rings, { d: HEM.max + 1, circ: b.circ + slope * (HEM.max + 1 - b.d) }];
  }
  const L = rings[rings.length - 1].d;
  // tiers (a 3D concept until drafted): each tier gathers onto the one above it
  const tiers = DZ && DZ.tiers ? { n: clamp(Math.round(num(DZ.tiers.count, 3)), 2, 4), r: clamp(num(DZ.tiers.ruffle, 1.4), 1, 2) } : null;
  const tierLen = tiers ? (HEM ? HEM.max : L0) / tiers.n : 0;
  const tierOf = (d) => (tiers ? clamp(Math.floor(d / tierLen), 0, tiers.n - 1) : 0);
  const circAt0 = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  // a tier's cloth is ruffle x the tier above; it is gathered onto that tier's hem and opens out below
  const circAt = tiers ? (d) => J * Math.pow(tiers.r, tierOf(d)) : circAt0;
  // the tiers hang: each tier's hem is at most 1.2x the tier above (the rest of the ruffle is gathers)
  const tierBase = (d) => { const k = tierOf(d); const rr = Math.min(tiers.r, 1.2); const c = J * Math.pow(rr, k); const prev = k ? J * Math.pow(rr, k - 1) * 1.02 : J; return lerp(prev, c, Math.pow(smooth01((d - k * tierLen) / tierLen), 0.8)); };
  // gravity: at rest a hem stands out no more than 1.25x (fluid), 1.4x (medium) or 1.6x (crisp)
  // the hip; the cloth beyond that hangs in vertical folds
  const hipCirc = fit.girthAt ? fit.girthAt(fit.hipY) + 6 : J;
  // (measured on the silhouette, folds included: the ring itself is held nearer the hip and the
  // folds, at most FOLD_MAX deep, make up the rest)
  const FOLD_MAX = DR.name === 'fluid' ? 3.2 : DR.name === 'crisp' ? 4.5 : 3.8;
  const gravityMax = Math.max(J * 1.02, hipCirc * (DR.name === 'fluid' ? 1.06 : DR.name === 'crisp' ? 1.32 : 1.18));
  // a mermaid line: slim, then open to the hem (godets from their points; a trumpet from about the knee)
  const godets = DZ && DZ.godets ? { n: clamp(Math.round(num(DZ.godets.count, 6)), 4, 12), depth: num(DZ.godets.depthCm, 25) }
    : DZ && DZ.silhouette === 'trumpet' && !tiers ? { n: 7, depth: L0 * 0.62 } : null;
  let F = DZ ? foldsOf(draft) : shapeFolds(shape);
  if (godets) F = { count: clamp(godets.n + 5, 9, 15), absorb: 0.6, style: 'skirt', type: 'flare' };
  if (tiers) F = { count: 15, absorb: 0.4, style: 'gather', type: 'gather' };
  F = clothFolds(F, CL, SKIRT_COLS);
  const rctx = ringCtx(SKIRT_COLS, SEAM_BACK);
  const LUX = !!ctx.luxe;
  const waves = F.count ? foldWaves(rctx, F.count, F.style, 0, LUX) : null;
  const keys = rings.map((r) => r.d);
  if (tiers) for (let k = 1; k < tiers.n; k++) keys.push(k * tierLen - 0.4, k * tierLen);
  const ds = rowDistances(keys.sort((a, b) => a - b), L, 1.25);
  const hemAsp = shape === 'flared' ? 0.92 : shape === 'a-line' ? 0.86 : 0.8;
  const join = skirtJoinRing(fit, J, joinGapOf(ctx));
  const cols = join.sol.cols; const gaps = join.sol.gaps;
  const cEnd = rings[rings.length - 1].circ;
  const Lg = godets ? Math.max(4, L0 - godets.depth) : 0;
  const heavyCut = SOFT && !tiers && !godets && cEnd > gravityMax * 1.15;
  const spec = (d) => {
    // (a trumpet's cone opens from the knee: what the cut holds above it stays inside the slim line)
    const c = godets && !DZ.godets ? J + (cEnd - J) * clamp((d - Lg) / Math.max(4, L0 - Lg), 0, 1) : circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    let absorb = F.absorb * smooth01(d / 14);
    // godets: the line runs on past their points and opens in a curve into folds, never out to a shelf
    if (godets) { const t = clamp((d - Lg) / Math.max(4, L0 - Lg), 0, 1); return { c, cBase: cRef + holdOf(F, CL) * (1 - F.absorb) * (c - cRef) * Math.pow(t, 0.7), foldMax: FOLD_MAX, blend: lerp(0.45, 1, smooth01(d / 20)), asp: lerp(0.8, 0.92, smooth01(d / L)) }; }
    if (tiers) { const cb = Math.min(c, tierBase(d), gravityMax * 1.1); return { c, cBase: cb, foldMax: 2.4, blend: lerp(0.45, 1, smooth01(d / 20)), asp: lerp(0.8, 0.9, smooth01(d / L)) }; }
    let blend = lerp(0.45, 1, smooth01(d / 20));
    if (SOFT && DR.name === 'crisp') { absorb *= 0.4; blend = lerp(0.6, 1, smooth01(d / 10)); }
    // fluid falls closer to the legs: the cloth it does not need goes into soft folds
    if (SOFT && DR.name === 'fluid' && !tiers) absorb = Math.max(absorb, DR.absorb * smooth01(d / 18) * (c > J * 1.05 ? 1 : 0.35));
    // luxe display: the cloth skims the hip and the top of the thigh and only breaks into folds
    // lower down (a bias fall), the folds deepening towards the hem
    if (LUX && !tiers && !godets) { const lo = smooth01((d - 4) / Math.max(12, L * 0.55)); absorb = Math.max(absorb * lo, DR.name === 'fluid' ? 0.7 * lo : absorb * lo); }
    const cb = Math.min(c, cRef + holdOf(F, CL) * (1 - absorb) * (c - cRef));
    // gravity: the held-in ring widens gradually from the join to the hem, never a shelf
    const gMax = lerp(J, Math.max(J, gravityMax), smooth01(d / Math.max(10, L * 0.85)));
    return { c, cBase: heavyCut ? Math.min(cb, Math.max(Math.min(cRef, gMax), gMax)) : cb, foldMax: heavyCut ? FOLD_MAX : 0, blend, asp: lerp(0.8, SOFT && DR.name === 'crisp' ? Math.max(hemAsp, 0.9) : hemAsp, smooth01(d / L)) };
  };
  // a full hem held in by gravity needs folds to take the surplus: 8-12 vertical folds
  const heavy = heavyCut;
  const wavesD = heavy ? foldWaves(rctx, 12, 'skirt', 0.4, LUX) : SOFT && DR.name === 'fluid' && !waves ? foldWaves(rctx, DR.folds, 'skirt', 0.4, LUX) : waves;
  // pass 1: drops from approximate radii; pass 2: solve rings at those heights
  const meanR = ds.map((d) => spec(d).cBase / TAU);
  const drops = meridianDrops(ds, meanR);
  const rowsW = []; const vs = []; const ringRows = []; const wts = [];
  const span = Math.max(1, drops[drops.length - 1]);
  // fold offsets per output column (the split columns repeat their neighbour's)
  const wavesOut = wavesD ? Float64Array.from({ length: cols }, (_, j) => wavesD[Math.min(SKIRT_COLS - 1, j - gaps.filter((k) => k < j).length)]) : null;
  let maxOpen = join.sol.openCm;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const y = join.y - drops[i];
    let sol;
    if (i === 0) sol = join.sol;
    else {
      const sp = spec(d);
      const body = bodyRays(fit.polyAt(y), rctx);
      sol = solveSplit({ ctx: rctx, body, blend: sp.blend, asp: sp.asp, circ: sp.c, cBase: sp.cBase, waves: wavesD, foldMax: sp.foldMax }, SPLITS.skirt);
      maxOpen = Math.max(maxOpen, sol.openCm);
    }
    const row = ringToWorldVertical(sol.xy, cols, y);
    if (F.type === 'flare' && wavesOut && i > 0) {
      // the hem of a flared skirt dips a little at the fold crests
      const dip = 0.05 * Math.pow(d / L, 3) * F.absorb * 8 * (SOFT ? DR.dip : 1) * CL.k.sag;
      for (let j = 0; j < cols; j++) row[3 * j + 1] -= dip * wavesOut[j];
    }
    rowsW.push(row);
    vs.push(-d);
    wts.push(Math.pow(drops[i] / span, 1.5));
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    // (held: gravity keeps a full hem near the body; the cloth beyond what its folds show hangs
    // inside them, so the drawn ring is shorter than the cloth, as with released pleats)
    if (key && !(tiers && d > 0) && !(DZ && key.d > L0 + 0.01)) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols, gaps, openCm: sol.openCm, ...((heavyCut || godets) && i > 0 && sol.perim < key.circ * 0.98 ? { held: true } : {}) });
  }
  const cRef = Math.sqrt(J * Math.max(J, cEnd));
  // panels as drafted: straight / a-line front and back cut on the fold; a
  // flared skirt is a pair of fronts (matched at the centre front) and a pair
  // of backs (centre-back seam)
  const uOpts = shape === 'flared' ? {} : { uWrap: true };
  const main = gridPart(rowsW, cols, { v: vs, cRef, outward: (i) => [0, rowsW[i][1], 0], weights: wts, field: 'skirt', gaps, ...uOpts });
  main.name = 'skirt-length';
  const last = rowsW[rowsW.length - 1];
  const hem = rollStrip(last, cols, (j) => [0, last[3 * j + 1], 0], [0, -1, 0], -L, cRef, undefined, gaps, uOpts);
  hem.weights.fill(1); hem.field = 'skirt'; hem.grid.motion = true;
  const trims = {};
  if (maxOpen > 0.3) { const st = trimSink(); addOpeningEdges(st, rowsW.map((r) => ({ p: (k) => [r[3 * k], r[3 * k + 1], r[3 * k + 2]] })), gaps); trims.stitch = st; }
  if (joinGapOf(ctx)) looseZip(trims, rowsW[0], cols, () => [0, join.y, 0], gaps);
  let parts = [main, hem];
  let bottomY = Math.min(...Array.from({ length: cols }, (_, j) => last[3 * j + 1]));
  let designOut = null;
  if (DZ) {
    // cloth distance below the join <-> height (the rows are level rings)
    const yOfD = monotone(ds, ds.map((d, i) => join.y - drops[i]));
    const negY = ds.map((d, i) => -(join.y - drops[i]));
    const dOfY = monotone(negY, ds);
    const dAt = (y) => dOfY(-y);
    const hemYAt = (a) => yOfD(HEM.lenAt(a));
    const slitList = Array.isArray(s3.slits) && s3.slits.length ? s3.slits : (DZ.slits || []);
    // (luxe display: a slit parts as the cloth falls away from the leg, so the leg shows)
    const open = (DR.name === 'crisp' ? 3.5 : DR.name === 'fluid' ? 8 : 5.5) * (LUX ? 1.8 : 1);
    const SL = slitFn(slitList, hemYAt, { openCm: open });
    const fHem = (x, y, z) => dAt(y) - HEM.lenAt(Math.atan2(z, x));
    const fMain = (x, y, z) => Math.max(fHem(x, y, z), SL.f(x, y, z));
    const cutMain = clipPart(main, fMain);
    cutMain.name = 'skirt-length';
    // (luxe display: a slit or a cut hem is a clean turned edge; the facing strip read as a ladder)
    // (round 3: luxe draws it as a soft rolled edge of the outer cloth)
    const strip = edgeStrip(cutMain, LUX ? { roll: 0.26, outer: true } : { width: 0.6 });
    parts = [cutMain, ...(strip ? [strip] : [])];
    // the wrap: a flap that continues past the side seam over the front, its free edge
    // turned back to show the reverse face (WP-2: the flap laps over the left front
    // for side 'right'; side 'left' mirrors it)
    if (DZ.wrap) {
      const sgw = DZ.wrap.side === 'left' ? -1 : 1; // +1: the flap lies over the wearer's left front
      const thFree0 = Number.isFinite(s3.wrapFreeEdgeDeg) ? s3.wrapFreeEdgeDeg : clamp(90 - (90 * num(DZ.wrap.overlapCm, 18)) / (J / 4 + 0.5), 5, 80);
      const thFree = sgw > 0 ? thFree0 : 360 - thFree0;
      const aFree = angleOf(thFree); const aSide = angleOf(sgw > 0 ? 104 : 256);
      const span2 = Math.abs(angDiff(aSide, aFree));
      const mid = aFree + angDiff(aSide, aFree) / 2;
      const lift = 0.45 + (DR.name === 'crisp' ? 0.3 : 0);
      const flapRows = rowsW.map((r) => { const o = new Float64Array(r.length); for (let j = 0; j < cols; j++) { const x = r[3 * j]; const z = r[3 * j + 2]; const rr = Math.hypot(x, z) || 1; o[3 * j] = x * (1 + lift / rr); o[3 * j + 1] = r[3 * j + 1]; o[3 * j + 2] = z * (1 + lift / rr); } return o; });
      const flap0 = gridPart(flapRows, cols, { v: vs, cRef, outward: (i) => [0, flapRows[i][1], 0], weights: wts, field: 'flap', gaps, ...uOpts });
      const fAng = (x, y, z) => Math.abs(angDiff(Math.atan2(z, x), mid)) * Math.hypot(x, z) - (span2 / 2) * Math.hypot(x, z);
      const fFlap = (x, y, z) => Math.max(fHem(x, y, z), fAng(x, y, z));
      const flap = clipPart(flap0, fFlap);
      flap.name = 'wrap-flap';
      const nearFree = (x, y, z) => Math.abs(angDiff(Math.atan2(z, x), aFree)) * Math.hypot(x, z) < 0.25 && fHem(x, y, z) < -0.2;
      const freeStrip = edgeStrip(flap, { width: DZ.wrap.showReverse === false ? 0.6 : 4, keep: nearFree });
      const hemStrip = edgeStrip(flap, { width: 0.6, keep: (x, y, z) => !nearFree(x, y, z) && Math.abs(fHem(x, y, z)) < 0.2 });
      parts.push(flap, ...(freeStrip ? [freeStrip] : []), ...(hemStrip ? [hemStrip] : []));
      // two snaps and a ring tab at the flap's top corner
      const metal = trimSink();
      for (const dy of [2.5, 9]) {
        const y = join.y - dy; const r = Math.hypot(flapRows[0][0], flapRows[0][2]);
        const aa = aFree + sgw * (-1.6 / Math.max(10, r));
        const p0 = rowAtAngle(flapRows[Math.min(flapRows.length - 1, Math.round(dy / 1.25))], cols, aa, gaps);
        if (p0) addDisc(metal, [p0[0], y, p0[2]], [Math.cos(aa), 0, Math.sin(aa)], 0.42, 0.18, 12);
      }
      trims.metal = metal;
      designOut = { wrapFreeA: aFree };
    }
    bottomY = join.y - drops[drops.length - 1];
    let lo = Infinity; for (let k = 0; k < 360; k += 3) lo = Math.min(lo, hemYAt(angleOf(k)));
    bottomY = lo;
    designOut = { ...(designOut || {}), hem: HEM, hemYAt, dAt, yOfD, slits: SL.list, joinY: join.y };
  }
  return {
    parts, trims, ringRows, cRef,
    ringParts: DZ ? [main] : null,
    topY: join.y, bottomY,
    joinRings: { 'skirt-length': { row: rowsW[0], y: join.y, circ: J } },
    motion: { field: 'skirt', topY: join.y, hemY: join.y - span },
    motionScale: (SOFT ? DR.motion : 1) * CL.k.motion,
    openCm: maxOpen,
    ...(designOut ? { design: designOut } : {}),
  };
}

/** Ring spec for the trouser-leg join (right leg), shared by shorts and trouser legs. */
function legRingAt(fit, y, circ, blend = 0.35, extra = {}) {
  const k = fit.legAt(y, 'right');
  const ctx = ringCtx(LEG_COLS, Math.PI); // seam on the inside leg
  const body = bodyRays(ellipsePoly(k.a, k.b, 64), ctx);
  const gap = extra.gap ?? LIMB_GAP;
  // the legs part only as far as the leg inside leaves room for: a wall further out than the knee let
  // the knee push a ridge through the flat inner side
  const wall = WALL_X + Math.max(0, Math.min(extra.slit || 0, k.cx - k.a - gap - WALL_X));
  const sol = solveSplit({ ctx, body, blend, asp: 1, circ, cBase: extra.cBase ?? circ, waves: extra.waves || null, clampMinX: wall - k.cx, gap }, SPLITS.leg);
  return { k, ctx, sol };
}

function legJoinY(fit, shortsS3) {
  let rise = shortsS3 ? num(shortsS3.riseCm, NaN) : NaN;
  // no shorts base in the outfit: where a shorts base drafted for this body would put it
  const P = fit.params || {};
  if (!Number.isFinite(rise) && Number.isFinite(P.hip)) rise = bodyRiseOf(P, { height: fit.H, hip: P.hip }).cm + SHORTS_DEFAULTS.base.crotchEaseCm;
  const crotch = Number.isFinite(rise) ? fit.waistY - rise : fit.crotchY - 3;
  // the cloth crotch sits just below the body's crotch
  // (capsule proofs, round 3) the crotch bridge 1.8 cm lower: the fitted seat skims, it does not cut in
  const yc = Math.min(crotch, fit.crotchY - 4.5) - (PROOF_CUT ? 1.8 : 0);
  return { yc, yJoin: yc - INSEAM_CM };
}

// column layout of a shorts half (LEG_COLS + 1 columns): CB, the side vent, CF
const SH = (() => {
  const C = LEG_COLS + 1;
  const q1 = LEG_COLS / 4;            // centre back (anchor)
  const side = LEG_COLS / 2;          // side vent: the opening is side -> side + 1
  const q3 = (3 * LEG_COLS) / 4 + 1;  // centre front (anchor), after the split column
  return { C, q1, q3, side, gaps: [side] };
})();

/** Full closed waist ring of a pair of shorts (both halves' outer arcs), with its openings. */
function shortsFullRing(rowR) {
  const pts = [];
  for (let j = SH.q1; j <= SH.q3; j++) pts.push([rowR[3 * j], rowR[3 * j + 1], rowR[3 * j + 2]]);
  for (let j = SH.q3 - 1; j > SH.q1; j--) pts.push([-rowR[3 * j], rowR[3 * j + 1], rowR[3 * j + 2]]);
  const row = new Float64Array(pts.length * 3);
  pts.forEach((q, k) => { row[3 * k] = q[0]; row[3 * k + 1] = q[1]; row[3 * k + 2] = q[2]; });
  const gR = SH.side - SH.q1;
  const gL = (SH.q3 - SH.q1 + 1) + (SH.q3 - 1 - (SH.side + 1));
  return { row, cols: pts.length, gaps: [gR, gL] };
}

/** shorts-base: waist -> crotch as one garment, splitting into two legs down to the leg joins. */
function buildShorts(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const rnd = adj.render || {};
  const T = Number.isFinite(rnd.takeInCm) ? rnd.takeInCm : 0;
  const W0 = num(s3.waistCirc, 80); const H0 = num(s3.hipCirc, 106);
  const W = W0 - T;
  const Hh = Number.isFinite(rnd.hip) ? rnd.hip : H0 - T * 0.5;
  const hipD = clamp(num(s3.hipDepth, fit.waistY - fit.hipY), 8, 30);
  const J0 = num(s3.legJoinCirc, 75);
  const wb = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  const { yc, yJoin: yJoin0 } = legJoinY(fit, s3);
  // (capsule proofs, round 3) shorts worn on their own: the Fit Standard's leg-join girth (sized for
  // a trouser leg to zip on) flared the hem like a skort. Drawn alone, each leg opening is the thigh
  // plus 7 cm, so the two legs read as separate, straight, slightly tapered openings.
  const alone = PROOF_CUT && ctx.luxe && !(ctx.wornKinds && ctx.wornKinds.has('trouser-leg'));
  const thighAt = (y) => { const k = fit.legAt(y, 'right'); const a = k.a; const b = k.b; return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); };
  // ... and the inseam runs 10 cm below the crotch (not the join's 6), so the leg split shows
  const INS = alone ? 10 : INSEAM_CM;
  const yJoin = yc - INS;
  const J = alone ? Math.min(J0, thighAt(yJoin) + 5) : J0;
  const rise = fit.waistY - yc;
  const Lc = LEG_COLS;
  const { C, q1, q3 } = SH;
  const tctx = ringCtx(Lc, Math.PI);
  // waist -> hip: the cloth follows the body (darts) with the ease blending
  // from the waist's to the hip's; below the hip line the seat keeps its size
  const easeW = W - fit.girthAt(fit.waistY);
  const easeH = Hh - fit.girthAt(fit.waistY - hipD);
  // (capsule proofs, luxe) below the hip line a fitted trouser falls from the seat to the thigh: the
  // ring eases in towards the crotch (to the body + 3 cm) instead of keeping the full seat girth,
  // which stood out at both sides as saddlebags
  const seatIn = (d) => {
    if (!ctx.luxe || !PROOF_CUT || d <= hipD) return Hh;
    const y = fit.waistY - d; const g = fit.girthAt(y);
    const floor = g > 0 ? Math.min(Hh + SEAT_EASE, g + 6 + TAU * GAP) : Hh;
    return lerp(Hh + SEAT_EASE, floor, smooth01((d - hipD) / Math.max(1, rise - hipD)));
  };
  // (capsule proofs, round 3) a little ease through the seat and the front rise (2.5 cm round), so
  // the cloth skims the body below the high hip instead of tracing it like a legging
  const SEAT_EASE = ctx.luxe && PROOF_CUT ? 2.5 : 0;
  const circAt = (d) => (d <= 0 ? W : d < hipD ? fit.girthAt(fit.waistY - d) + lerp(easeW, easeH + SEAT_EASE, smooth01(d / hipD)) : seatIn(d));
  const dsTop = rowDistances([hipD], rise, 1.2);
  const rows = []; const vs = []; const hid = []; const ringRows = [];
  const isOuter = (j) => j >= q1 && j <= q3;
  // where the hidden centre wall ends (just above the cloth crotch; the proof cut's crotch is lower)
  const torsoBottom = PROOF_CUT ? Math.min(fit.crotchY - 3.4, yc + 1.1) : fit.crotchY - 3.4;
  const innerS = (j) => (((j - q3) + C) % C) / (C - q3 + q1); // 0 at CF -> 1 at CB
  let maxOpen = 0;
  const upperRow = (y, circ, d) => {
    const body = bodyRays(fit.polyAt(y), tctx);
    const gap = d <= wb ? WAIST_GAP : d < hipD ? clamp((circ - fit.girthAt(y) - 0.3) / TAU, WAIST_GAP, GAP) : GAP;
    // luxe display: below the high hip the cloth bridges the hollows (between the thighs, under the
    // seat) as tailored cloth does, instead of following every curve of the body
    // (capsule proofs: the crotch bridged more, so no dark cleft runs up the centre front)
    const blend = ctx.luxe ? 0.14 * smooth01((d - hipD * 0.4) / Math.max(1, hipD * 0.6)) + (PROOF_CUT ? 0.75 : 0.16) * smooth01((d - hipD) / Math.max(1, rise - hipD)) : 0;
    const sol = solveRing({ ctx: tctx, body, blend, asp: 0.78, circ, gap });
    // the half carries one side vent: half of whatever the body needs beyond the cloth
    const sp = splitRing(sol.xy, Lc, SPLITS.torsoHalf, sol.excess > 0.05 ? sol.excess / 2 : 0);
    maxOpen = Math.max(maxOpen, sp.openCm);
    const xy = sp.xy;
    const row = new Float64Array(C * 3);
    const cf = [xy[2 * q3], xy[2 * q3 + 1]]; const cb = [xy[2 * q1], xy[2 * q1 + 1]];
    // the hidden centre wall runs just inside the body, from CF to CB
    const zIn = (z) => (y > torsoBottom - 0.2 ? z - Math.sign(z) * 1.2 : z);
    for (let j = 0; j < C; j++) {
      if (isOuter(j)) { row[3 * j] = Math.max(xy[2 * j], 0); row[3 * j + 2] = xy[2 * j + 1]; } else {
        const s = innerS(j);
        row[3 * j] = WALL_X; row[3 * j + 2] = lerp(zIn(cf[1]), zIn(cb[1]), s);
      }
      row[3 * j + 1] = y;
    }
    // outer arc endpoints sit on the centre line
    row[3 * q1] = 0; row[3 * q3] = 0;
    return { row, openCm: sp.openCm };
  };
  for (const d of dsTop) {
    const y = fit.waistY - d;
    const u = upperRow(y, circAt(d), d);
    rows.push(u.row);
    vs.push(-d);
    hid.push(y > torsoBottom + (PROOF_CUT ? 1.6 : -0.2));
    if (Math.abs(d) < 1e-9) ringRows.push({ d: 0, circ: W, draftCirc: W0, part: 'torso', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: 2 * u.openCm });
    if (Math.abs(d - hipD) < 1e-9) ringRows.push({ d: hipD, circ: Hh, draftCirc: H0, part: 'torso', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: 2 * u.openCm });
  }
  // transition: crotch -> leg join
  const nT = 9;
  let joinOpen = 0;
  for (let i = 1; i <= nT; i++) {
    const u = i / nT;
    const y = yc - u * INS;
    const A = upperRow(y, seatIn(rise), rise + u * INS).row;
    const B = legRingAt(fit, y, J);
    if (i === nT) joinOpen = B.sol.openCm;
    maxOpen = Math.max(maxOpen, B.sol.openCm);
    // (capsule proofs, round 3) the cloth stays bridged longer before the legs part: a soft crotch,
    // not a sharp inverted V
    const w = i === nT ? 1 : smooth01(Math.pow(u, PROOF_CUT && ctx.luxe && !alone ? 1.35 : 0.8));
    const row = new Float64Array(C * 3);
    for (let j = 0; j < C; j++) {
      const bx = B.k.cx + B.sol.xy[2 * j]; const bz = B.k.cz + B.sol.xy[2 * j + 1];
      let x = lerp(A[3 * j], bx, w); let z = lerp(A[3 * j + 2], bz, w);
      if (i < nT) {
        // keep clear of the right leg and of the centre line
        const dx = x - B.k.cx; const dz = z - B.k.cz;
        const ang = Math.atan2(dz, dx);
        const er = (B.k.a * B.k.b) / Math.hypot(B.k.b * Math.cos(ang), B.k.a * Math.sin(ang));
        const rr = Math.hypot(dx, dz) || 1;
        if (rr < er + GAP) { x = B.k.cx + (dx / rr) * (er + GAP); z = B.k.cz + (dz / rr) * (er + GAP); }
        x = Math.max(x, WALL_X);
      }
      row[3 * j] = x; row[3 * j + 1] = y; row[3 * j + 2] = z;
    }
    rows.push(row);
    vs.push(-(rise + u * INS));
    hid.push(false);
  }
  ringRows.push({ d: rise + INS, circ: J, draftCirc: J, part: 'leg', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: joinOpen });
  const joinI = rows.length - 1;
  // the lap hem (Fit Standard hemLipCm): the shorts run on past the leg zip and lap the legs zipped on inside it
  // (tuckUnderLip lays the one over the other). Worn alone they are drawn that long already (INS above)
  const LIP = alone ? 0 : clamp(num(s3.hemLipCm, 0), 0, 6);
  if (LIP > 0) for (const k of [0.5, 1.2, 2.2, 3.2, LIP].filter((v, i, a) => v <= LIP + 1e-9 && a.indexOf(v) === i)) {
    const B = legRingAt(fit, yJoin - k, J + TAU * 0.25 * smooth01(k)); maxOpen = Math.max(maxOpen, B.sol.openCm);
    const row = new Float64Array(C * 3); for (let j = 0; j < C; j++) { row[3 * j] = B.k.cx + B.sol.xy[2 * j]; row[3 * j + 1] = yJoin - k; row[3 * j + 2] = B.k.cz + B.sol.xy[2 * j + 1]; }
    rows.push(row); vs.push(-(rise + INS + k)); hid.push(false);
  }
  const cRef = J;
  const right = gridPart(rows, C, {
    v: vs, cRef, gaps: SH.gaps,
    outward: (i) => { const y = rows[i][1]; return y >= yc ? [0, y, 0] : [fit.legAt(y).cx, y, fit.legAt(y).cz]; },
  });
  // hidden centre walls inside the body (never seen; excluded from clearance checks)
  right.hidden = new Uint8Array(rows.length * (C + 1));
  for (let i = 0; i < rows.length; i++) {
    if (!hid[i]) continue;
    for (let j = 0; j <= C; j++) { const jj = j % C; if (!isOuter(jj) && jj !== q1 && jj !== q3) right.hidden[i * (C + 1) + j] = 1; }
  }
  // the centre-front and centre-back seam columns sit on the centre line, next
  // to the hidden wall: give them the symmetric outward normal (no crease)
  for (let i = 0; i < rows.length; i++) {
    if (rows[i][1] < torsoBottom) continue;
    for (const j of [q1, q3]) {
      const o = (i * (C + 1) + j) * 3;
      const ny = right.normals[o + 1]; const nz = right.normals[o + 2];
      const l = Math.hypot(ny, nz) || 1;
      right.normals[o] = 0; right.normals[o + 1] = ny / l; right.normals[o + 2] = nz / l;
    }
  }
  right.name = 'shorts-right';
  const left = mirrorPart(right); left.name = 'shorts-left';
  const parts = [right, left];
  // trims
  const metal = trimSink(); const zip = trimSink(); const stitch = trimSink();
  const bandI = dsTop.findIndex((d) => d >= wb - 1e-9);
  const waistFull = shortsFullRing(rows[0]);
  const bandFull = shortsFullRing(rows[Math.max(1, bandI)]);
  addRowStitch(stitch, bandFull.row, bandFull.cols, bandFull.gaps);
  addWaistTabs(parts, metal, stitch, waistFull.row, bandFull.row, waistFull.cols, adj.setting || { leftButton: 1, rightButton: 1 }, waistFull.gaps, openSidesOf(waistFull.row, waistFull.cols, waistFull.gaps), tabCover(ctx));
  if (maxOpen > 0.3) {
    for (const sg of [1, -1]) addOpeningEdges(stitch, rows.map((r) => ({ p: (k) => [sg * r[3 * k], r[3 * k + 1], r[3 * k + 2]] })), SH.gaps);
  }
  const joinRow = rows[joinI];
  const kJ = fit.legAt(yJoin);
  for (const sg of [1, -1]) {
    addZip(zip, rowPoints(joinRow, C).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.cx, yJoin, kJ.cz], 0.14, SH.gaps);
  }
  // centre-front and centre-back seams, waist to crotch
  const seam = trimSink();
  for (const j of ctx.luxe ? [] : [q1, q3]) {
    const pts = rows.filter((r) => r[1] >= torsoBottom).map((r) => [0, r[3 * j + 1], r[3 * j + 2]]);
    addSeamLine(seam, pts, (k, p) => [0, p[1], 0]);
  }
  return {
    parts, trims: { metal, zip, stitch, seam }, ringRows, cRef,
    topY: fit.waistY, bottomY: yJoin - LIP,
    joinRings: { 'trouser-leg': { row: joinRow, y: yJoin, circ: J } },
    ...(LIP > 0 ? { lipCm: LIP } : {}),
    yc, yJoin, openCm: maxOpen,
    waistRing: waistFull,
  };
}

/**
 * How a trouser leg hangs from its join at yJoin: row distances ds (cm down the leg from the
 * join, as the draft's rings give them), each row's ring spec, and yAt(d): the height of the
 * row at distance d.
 * The hem sits where the draft puts it on the body: a knee length just below the knee
 * centre, an ankle length just above the instep (garments/shorts.js), never through
 * the foot. The draft's waist-to-floor (0.615 H) and this body's (0.63 H) differ a little,
 * so the cloth above any hem band is eased (stretched or squeezed) to reach that height;
 * a close band keeps its drafted depth. The fit checks read the body at the same heights.
 */
function legLayout(draft, fit, yJoin) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const length = s3.length || (draft.options && draft.options.length) || null;
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 75 }, { d: 60, circ: 50 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const CL = clothCtx(draft, s3.design && typeof s3.design === 'object' ? s3.design : null);
  const F = clothFolds(foldsOf(draft), CL, LEG_COLS);
  const hold = holdOf(F, CL);
  const ds = rowDistances(rings.map((r) => r.d), L, 1.25);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 10);
    return { c, cBase: Math.min(c, cRef + hold * (1 - absorb) * (c - cRef)), blend: lerp(0.35, 1, smooth01(d / 22)) };
  };
  // a leg's rings are stations down the leg (garments/shorts.js): a balloon's gathered edge
  // puffs over its band rather than taking up height, so the stations are heights, not cloth
  const drops = ds.slice();
  const span = Math.max(1, drops[drops.length - 1]);
  const floorY = fit.footTopY + 1.2;
  const LG = SHORTS_DEFAULTS.leg;
  const D3 = s3.design && typeof s3.design === 'object' ? s3.design : null;
  // a designed floor length falls to just above the floor behind the foot (its front is cut
  // up over the instep, buildTrouserLeg)
  const floorLen = !!(D3 && D3.length === 'floor');
  const want = floorLen ? clamp(num(s3.hemAboveFloorCm, 3), 1.5, 8) : length === 'knee' ? fit.kneeY - LG.kneeHemBelowKneeCm : length === 'ankle' ? LG.ankleHemAboveFloorCm : yJoin - span;
  // (capsule proofs) an ankle-length leg on a heeled figure stopped at the instep's top + 1.2 cm,
  // which reads as a 7/8 crop: it now falls to the ankle bone, ANKLE_DROP_CM below the instep's top
  const hemY = floorLen ? want : Math.max(PROOF_CUT && length === 'ankle' ? fit.footTopY - ANKLE_DROP_CM : floorY, want);
  // a close hem band (balloon) keeps its depth; the cloth above it takes up the difference
  const cuffD = cuffStart(rings);
  const iBand = Number.isFinite(cuffD) ? ds.findIndex((d) => d >= cuffD - 1e-6) : ds.length - 1;
  const upper = drops[iBand];
  const bandDrop = span - upper;
  const k = clamp((yJoin - hemY - bandDrop) / Math.max(1, upper), 0.2, 1.6);
  const ys = drops.map((dr, i) => yJoin - (i <= iBand ? dr * k : upper * k + (dr - drops[iBand])));
  const yAt = monotone(ds, ys);
  return { shape, length, rings, J, L, cEnd, F, ds, spec, ys, floorLen, yAt: (d) => (d <= 0 ? yJoin - d : d >= L ? ys[ys.length - 1] - (d - L) : yAt(d)) };
}

/** trouser-leg: two legs from the leg join down (shape: straight / wide / flared / balloon). */
function buildTrouserLeg(draft, fit, ctx) {
  const yJoin = legJoinY(fit, ctx.shortsShape).yJoin - joinGapOf(ctx);
  const { shape, rings, J, L, cEnd, F, ds, spec, ys, floorLen } = legLayout(draft, fit, yJoin);
  const DZ = draft.shape3d && draft.shape3d.design && draft.shape3d.design.kind === 'trouser-leg' ? draft.shape3d.design : null;
  const CL = clothCtx(draft, DZ); const DR = drapeOf(CL.drape); const SOFT = !!DZ || CL.shop;
  const cuffD = cuffStart(rings);
  const lctx = ringCtx(LEG_COLS, Math.PI);
  const waves = F.count ? foldWaves(lctx, F.count, F.style, 0.4, !!ctx.luxe) : null;
  const rows = []; const vs = []; const wts = []; const ringRows = [];
  const span = Math.max(1, yJoin - ys[ys.length - 1]);
  let cols = LEG_COLS + 1; const gaps = SH.gaps;
  let maxOpen = 0;
  const frames = [];
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const y = ys[i];
    const sp = spec(d);
    // a close hem band sits as near the leg as its size needs (it is judged at the knee or ankle
    // it is sized for; its edges only clear the leg), down to LEG_BAND_GAP
    let gap = LIMB_GAP;
    if (d >= cuffD - 1e-6) { const kk = fit.legAt(y); gap = clamp((sp.c - ellipsePerim(kk.a, kk.b) - 0.05) / TAU, LEG_BAND_GAP, LIMB_GAP); }
    // the legs part a little below the join, so they read as two legs
    const R = i === 0 ? legRingAt(fit, yJoin, J) : legRingAt(fit, y, sp.c, sp.blend, { cBase: sp.cBase, waves, slit: LEG_SLIT_CM * smooth01((d - 4) / 16), gap });
    const k = i === 0 ? fit.legAt(yJoin) : R.k;
    cols = R.sol.cols;
    maxOpen = Math.max(maxOpen, R.sol.openCm);
    const row = new Float64Array(cols * 3);
    for (let j = 0; j < cols; j++) { row[3 * j] = k.cx + R.sol.xy[2 * j]; row[3 * j + 1] = y; row[3 * j + 2] = k.cz + R.sol.xy[2 * j + 1]; }
    rows.push(row);
    vs.push(-d);
    wts.push(Math.pow((yJoin - y) / span, 1.6));
    const kf = fit.legAt(y);
    frames.push({ c: [kf.cx, y, kf.cz], u: [1, 0, 0], v: [0, 0, 1], a: kf.a, b: kf.b });
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 'leg', row: rows.length - 1, cols, gaps, openCm: R.sol.openCm });
  }
  const cRef = Math.sqrt(J * Math.max(J * 0.5, cEnd));
  // a pressed crease: the front line of each leg stands out a little, as a sharp edge
  const creaseCols = [];
  const creaseK = Math.min(1.25, CL.k.creaseHold);
  if (DZ && DZ.crease && creaseK >= 0.45) {
    for (const row of rows) {
      const k = fit.legAt(row[1]);
      let jb = 0; let best = -Infinity;
      for (let j = 0; j < cols; j++) { const dz = row[3 * j + 2] - k.cz; if (dz > best) { best = dz; jb = j; } }
      creaseCols.push(jb);
      // (luxe display: the crease is pressed in below the join, so the join ring stays one cloth)
      const fade = ctx.luxe ? smooth01((yJoin - row[1]) / 10) : 1;
      for (const [j, a] of [[jb, 0.32], [(jb + 1) % cols, 0.12], [(jb - 1 + cols) % cols, 0.12]]) row[3 * j + 2] += a * fade * creaseK;
    }
  }
  let right = gridPart(rows, cols, { v: vs, cRef, gaps, outward: (i) => { const k = fit.legAt(rows[i][1]); return [k.cx, rows[i][1], k.cz]; }, weights: wts, field: 'legR' });
  right.frames = frames;
  right.name = 'leg-right';
  const last = rows[rows.length - 1];
  const kEnd = fit.legAt(last[1]);
  let hem = rollStrip(last, cols, [kEnd.cx, last[1], kEnd.cz], [0, -1, 0], -L, cRef, undefined, gaps);
  hem.weights.fill(1); hem.field = 'legR'; hem.grid.motion = true;
  hem.frames = [frames[frames.length - 1], frames[frames.length - 1]];
  let legDesign = null;
  // (luxe display: a floor hem is level, so without a split nothing is cut and the leg stays a whole
  // grid, which the passes that hang the shorts and the legs as one cloth can follow)
  if (DZ && ((floorLen && !ctx.luxe) || num(DZ.hemSplit, 0) > 0.5)) {
    // a floor hem rises over the instep at the front; a hem split opens at the crease
    // (or at the outer side seam without one), showing the reverse face
    const kA = fit.legAt(last[1] + 2);
    const yBackHem = last[1];
    // (luxe display: the figure stands in heels, so a floor hem falls level over the shoe)
    const yFrontHem = floorLen && !ctx.luxe ? Math.max(yBackHem, fit.footTopY + 1.8) : yBackHem;
    const frontA = Math.PI / 2;
    const hemYAt = (a) => yBackHem + (yFrontHem - yBackHem) * Math.pow(Math.max(0, Math.sin(a)), 1.6);
    const fHem = (x, y, z) => hemYAt(Math.atan2(z - kA.cz, x - kA.cx)) - y;
    const split = num(DZ.hemSplit, 0) > 0.5 ? [{ thetaDeg: 0, heightCm: num(DZ.hemSplit, 0) }] : [];
    const SL = slitFn(split, (a) => hemYAt(a), { openCm: DR.name === 'crisp' ? 3 : 4.5, cx: kA.cx, cz: kA.cz, axisAngle: () => (DZ.crease ? frontA : 0) });
    const fLeg = (x, y, z) => Math.max(fHem(x, y, z), SL.f(x, y, z));
    const cutLeg = clipPart(right, fLeg);
    cutLeg.frames = null; cutLeg.name = 'leg-right';
    const st = edgeStrip(cutLeg, ctx.luxe ? { roll: 0.24, outer: true } : { width: 0.6 }); // (round 3: luxe, a rolled hem)
    right = cutLeg;
    hem = st ? { ...st } : null;
    legDesign = { hemYAt, splitAt: DZ.crease ? 'crease' : 'side' };
  }
  const left = mirrorPart(right); const hemL = hem ? mirrorPart(hem) : null;
  const trims = {};
  if (creaseCols.length) {
    const sm = trimSink();
    for (const sg of [1, -1]) addSeamLine(sm, rows.map((r, i) => [sg * r[3 * creaseCols[i]], r[3 * creaseCols[i] + 1], r[3 * creaseCols[i] + 2]]), (k, p) => { const kk = fit.legAt(p[1]); return [sg * kk.cx, p[1], kk.cz]; }, 0.05);
    trims.seam = sm;
  }
  if (maxOpen > 0.3) {
    const st = trimSink();
    for (const sg of [1, -1]) addOpeningEdges(st, rows.map((r) => ({ p: (q) => [sg * r[3 * q], r[3 * q + 1], r[3 * q + 2]] })), gaps);
    trims.stitch = st;
  }
  if (joinGapOf(ctx)) {
    const kJ = fit.legAt(yJoin);
    const zip = trimSink();
    for (const sg of [1, -1]) addZip(zip, rowPoints(rows[0], cols).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.cx, yJoin, kJ.cz], 0.14, gaps);
    trims.zip = zip;
  }
  return {
    parts: [right, hem, left, hemL].filter(Boolean), trims, ringRows, cRef,
    ringParts: legDesign ? [gridPart(rows, cols, { v: vs, cRef, gaps, outward: (i) => { const k = fit.legAt(rows[i][1]); return [k.cx, rows[i][1], k.cz]; } })] : null,
    motionScale: (SOFT ? DR.motion : 1) * CL.k.motion, ...(legDesign ? { design: legDesign } : {}),
    topY: yJoin, bottomY: last[1],
    joinRings: { 'trouser-leg': { row: rows[0], y: yJoin, circ: J } },
    motion: { field: 'leg', topY: yJoin, hemY: last[1] },
    openCm: maxOpen,
  };
}

// ---- arms -------------------------------------------------------------------

/**
 * A sharp shoulder: a flat, extended shoulder line, not a dome. The upper, outer part of the
 * cap is pushed out (up to extendCm past the shoulder point, raised at most raiseCm) and falls
 * back to the arm at the sleeve join, so the outer wall drops almost vertically: the shoulder
 * reads as a crease, with the line square and level. Works on the cap rows in place.
 */
function sharpenShoulder(rows, ts, centreOf, { tStart, tPeak, tEnd, extendCm = 5, raiseCm = 1.2, slope = 0.36 }) {
  const gOf = (t) => (t <= tPeak ? smooth01((t - tStart) / Math.max(0.5, tPeak - tStart)) : 1 - smooth01((t - tPeak) / Math.max(1, tEnd - tPeak)));
  rows.forEach((row, i) => {
    const g = gOf(ts[i]);
    if (g <= 0) return;
    const c = centreOf(i);
    const sx = Math.sign(c[0]) || -1;
    const n = row.length / 3;
    let yTop = -Infinity;
    for (let j = 0; j < n; j++) yTop = Math.max(yTop, row[3 * j + 1]);
    for (let j = 0; j < n; j++) {
      const d = [row[3 * j] - c[0], row[3 * j + 1] - c[1], row[3 * j + 2] - c[2]];
      const r = Math.hypot(d[0], d[1], d[2]) || 1;
      const ny = d[1] / r;
      const score = ny + 0.6 * (d[0] * sx) / r; // 1 on top, 0.6 on the outside, -1 under the arm
      const w = smooth01(score / 0.35);
      // a flat top: the upper part of the ring is brought up to one level (a plateau, so the
      // corner at the shoulder point is a crease, not a rounded dome)
      if (ny > 0) row[3 * j + 1] = lerp(row[3 * j + 1], yTop, g * smooth01(ny / 0.45));
      // out along the shoulder's own slope, raised at most raiseCm above that line
      row[3 * j] += sx * extendCm * g * w;
      row[3 * j + 1] += (raiseCm - slope * extendCm) * g * w;
    }
  });
}

/**
 * A standing shoulder: one vertical fin of crisp cloth, 0.3 cm thick and standCm tall, rising
 * from the shoulder seam. Its foot follows the top of the cap from the shoulder towards the
 * neck; it is full height at the shoulder point, square at the outer end and slopes down at
 * the neck end. Nothing is domed over the sleeve head.
 */
function shoulderFin(rows, ts, { tPeak, standCm, cRef, fit }) {
  // the foot: the highest point of each cap row up to the shoulder point (+1 cm)
  const foot = [];
  rows.forEach((row, i) => {
    if (ts[i] > tPeak) return;
    let best = null;
    for (let j = 0; j < row.length / 3; j++) if (!best || row[3 * j + 1] > best[1]) best = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
    foot.push(best);
  });
  if (foot.length < 2) return null;
  // the outer end at the shoulder point; the foot runs 8 cm in towards the neck along the
  // shoulder's slope (about 20 degrees), so the fin sits on the seam, not on the arm
  const b = foot[foot.length - 1];
  const sx = Math.sign(b[0]) || -1;
  const pts = [];
  // the shoulder's surface under each point: the highest torso section that reaches it
  const surfY = (x, z, yGuess) => {
    if (!fit || !fit.torsoPolyAt) return yGuess;
    const th = Math.atan2(z, x); const r = Math.hypot(x, z);
    for (let y = fit.torsoTopY + 6; y > fit.armpitY; y -= 0.25) {
      const poly = fit.torsoPolyAt(y);
      if (!poly) continue;
      const h = rayPoly(poly, Math.cos(th), Math.sin(th));
      if (h && h.t >= r) return y;
    }
    return yGuess;
  };
  for (let k = 0; k <= 8; k++) {
    const d = 8 - k;
    const x = b[0] - sx * d;
    const y = k === 8 ? b[1] : Math.min(b[1] + 0.36 * d, surfY(x, b[2], b[1] + 0.36 * d) + 0.9);
    pts.push([x, y - 0.2, b[2]]);
  }
  // even spacing from the neck end (pts[0]) to the outer end
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]));
  const total = L[L.length - 1];
  const N = 12;
  const line = [];
  for (let k = 0; k <= N; k++) {
    const s = (k / N) * total;
    let i = 1; while (i < L.length - 1 && L[i] < s) i++;
    const f = clamp((s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), 0, 1);
    line.push(pts[i - 1].map((v, q) => lerp(v, pts[i][q], f)));
  }
  const along = norm3([line[N][0] - line[0][0], 0, line[N][2] - line[0][2]]);
  const side = norm3(cross(along, [0, 1, 0]));
  const T = 0.15;
  void tPeak;
  // one ring per height: out along one face, back along the other (a thin closed blade)
  const ring = (hFrac) => {
    const r = new Float64Array((2 * (N + 1)) * 3);
    let q = 0;
    // a straight top edge: standCm above the shoulder point, sloping down to 40% at the neck end
    const topY = (k) => lerp(line[0][1] + 0.4 * standCm, line[N][1] + standCm, k / N);
    const put = (p, sgn, k) => {
      const y0 = p[1] - 0.3;
      r[q++] = p[0] + side[0] * T * sgn; r[q++] = y0 + hFrac * (topY(k) - y0); r[q++] = p[2] + side[2] * T * sgn;
    };
    for (let k = 0; k <= N; k++) put(line[k], 1, k);
    for (let k = N; k >= 0; k--) put(line[k], -1, k);
    return r;
  };
  const H = [0, 0.5, 1];
  const rowsF = H.map(ring);
  const mid = line[Math.floor(N / 2)];
  return gridPart(rowsF, 2 * (N + 1), { v: H.map((h) => h * standCm), cRef, outward: (i) => [mid[0], mid[1] - 0.3 + standCm * H[i] * 0.5, mid[2]], uSinglePanel: true });
}

function armRing(fit, t, circ, extra = {}) {
  const k = fit.armAt(t, 'right');
  const ctx = ringCtx(ARM_COLS, Math.PI); // seam under the arm (-u)
  const body = bodyRays(ellipsePoly(k.a, k.b, 48), ctx);
  const sol = solveSplit({ ctx, body, blend: extra.blend ?? 0.3, asp: extra.asp ?? 1, circ, cBase: extra.cBase ?? circ, waves: extra.waves || null, gap: extra.gap ?? LIMB_GAP }, SPLITS.arm);
  return { k, ctx, sol };
}

function armRowWorld(k, xy, cols, sag = [0, 0]) {
  const row = new Float64Array(cols * 3);
  for (let j = 0; j < cols; j++) {
    const X = xy[2 * j] + sag[0]; const Y = xy[2 * j + 1] + sag[1];
    row[3 * j] = k.c[0] + k.u[0] * X + k.v[0] * Y;
    row[3 * j + 1] = k.c[1] + k.u[1] * X + k.v[1] * Y;
    row[3 * j + 2] = k.c[2] + k.u[2] * X + k.v[2] * Y;
  }
  return row;
}

function sleeveJoinT(fit, capCm = 10) { return fit.shoulderPointT + capCm; }

/**
 * Keep arm cloth clear of the torso (the mannequin's arm root merges into the
 * torso at the armpit) and, below the armpit, of a bodice worn underneath.
 */
function pushArmRow(row, fit, bodiceR, T = null) {
  const n = row.length / 3;
  const needAt = (x, y, z) => {
    if (y > fit.torsoTopY || y < fit.crotchY - 6) return 0; // the torso, down past the hips an arm hangs beside
    const th = Math.atan2(z, x);
    const poly = fit.torsoPolyAt(y);
    let need = 0;
    if (poly) { const h = rayPoly(poly, Math.cos(th), Math.sin(th)); if (h) need = h.t + GAP; }
    if (bodiceR && y < fit.armpitY - 1) { const rb = bodiceR(y, th); if (rb > 0) need = Math.max(need, rb + 0.3); }
    return need;
  };
  for (let j = 0; j < n; j++) {
    let x = row[3 * j]; let y = row[3 * j + 1]; let z = row[3 * j + 2];
    let need = needAt(x, y, z);
    if (Math.hypot(x, z) >= need) continue;
    if (T) {
      // in the armpit crease: slide the cloth down the arm (keeps its distance
      // from the arm) until it is clear of the torso
      for (let k = 0; k < 40 && Math.hypot(x, z) < need; k++) {
        x += T[0] * 0.4; y += T[1] * 0.4; z += T[2] * 0.4;
        need = needAt(x, y, z);
      }
    }
    const r = Math.hypot(x, z) || 1;
    if (r < need) { x = (x / r) * need; z = (z / r) * need; }
    if (y < fit.crotchY + 2) {
      // a long sleeve on an arm hanging close to the body: keep off the thigh too
      const k = fit.legAt(y, x >= 0 ? 'right' : 'left');
      const dx = x - k.cx; const dz = z - k.cz;
      const er = (k.a * k.b) / Math.hypot(k.b * Math.cos(Math.atan2(dz, dx)), k.a * Math.sin(Math.atan2(dz, dx))) + GAP;
      const rr = Math.hypot(dx, dz) || 1;
      if (rr < er) { x = k.cx + (dx / rr) * er; z = k.cz + (dz / rr) * er; }
    }
    row[3 * j] = x; row[3 * j + 1] = y; row[3 * j + 2] = z;
  }
  return row;
}

/** Where a sleeve's cuff or hem band starts (cm from the join): the level run of rings at its hem, or Infinity. */
function cuffStart(rings) {
  let k = rings.length - 1;
  while (k > 1 && Math.abs(rings[k - 1].circ - rings[k].circ) < 0.05) k--;
  return k < rings.length - 1 ? rings[k].d : Infinity;
}

/**
 * How a sleeve lies along the arm: row distances ds (cm of cloth from the join), each
 * row's ring spec, and ax: how far down the arm each row sits (a gathered puff takes up
 * cloth length, so its band sits higher than its cloth length). axisAt(d) interpolates.
 */
function sleeveLayout(rings, F, hold = 1) {
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const ds = rowDistances(rings.map((r) => r.d), L, 1.0);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 6);
    return { c, cBase: Math.min(c, cRef + hold * (1 - absorb) * (c - cRef)), blend: lerp(0.3, 0.85, smooth01(d / 18)) };
  };
  // fullness never shortens the sleeve much: its rings are placed along the arm as drafted
  // (0.97: the cloth follows the arm's slight curve), so a cuff or band reaches the wrist
  const ax = meridianDrops(ds, ds.map((d) => spec(d).cBase / TAU)).map((a, i) => Math.max(a, 0.97 * ds[i]));
  const axisAt = (d) => {
    if (d <= ds[0]) return ax[0];
    for (let i = 1; i < ds.length; i++) if (d <= ds[i]) return lerp(ax[i - 1], ax[i], (d - ds[i - 1]) / Math.max(1e-9, ds[i] - ds[i - 1]));
    return ax[ax.length - 1] + (d - ds[ds.length - 1]);
  };
  return { ds, spec, ax, axisAt };
}

/** sleeve: from the sleeve join along the arm to elbow / wrist. */
// (capsule proofs) flush shoulder crown: the arm root turns up towards the neck, so a cap tube's top
// stood above the shoulder slope as a peaked, padded 80s shoulder. Every vertex above the slope
// (neck point -> shoulder point, then a quarter circle rounding down over the deltoid, then the side
// wall) is laid back onto it, lift cm over the body line. weightOf(i) (0..1) eases it out along the
// rows.
function flushCrown(rows, cols, fit, lift, weightOf = null) {
  const ap = fit.armPath;
  const xN = 6.6 * fit.s; const yN = fit.neckBaseY - 0.6 * fit.s;
  const spC = ap.shoulder.map((v, i) => v - (ap.d0 || [-0.86, 0.5, 0])[i] * fit.shoulderPointT);
  const xS = spC[0] + 1.2 * fit.s; const yS = spC[1] + SH_YS * fit.s;
  // (C2A) the shoulder slope runs on past the shoulder point and the deltoid's rounding circle is
  // TANGENT to it (method A's circle sat level on top of the slope's end, so the line dipped and
  // rose again into a flat ledge: the square, padded shoulder). The circle's outer wall stays where
  // method A had it (xS + SH_WALL); a larger radius rounds the point.
  const tanA = (yN - yS) / Math.max(1, xS - xN); const al = Math.atan(tanA);
  const slopeY = (x) => yN + (yS - yN) * ((x - xN) / Math.max(1, xS - xN)); // extended past xS
  const Rc = SH_RC * fit.s; const cx = xS + SH_WALL * fit.s - Rc;
  const xT = cx + Rc * Math.sin(al); const cy = slopeY(xT) + lift - Rc * Math.cos(al);
  const soft = (d, w = 1) => (d >= w ? -w : d > -w ? -((d + w) * (d + w)) / (4 * w) : 0) + 0; // added to d
  // (C4A) the crown is round front to back as well: the line drops away from the arm's own depth
  // like the shoulder under it (an ellipse of half-depth CROWN_RZ), so a cap's top is never laid
  // flat into a box with a crease down its front and back edges (the square shoulder at three-quarter)
  const z0 = ap.shoulder[2]; const Rz = CROWN_RZ * fit.s;
  const zDrop = (z) => { const dz = Math.min(Math.abs(z - z0), Rz * 0.92); return Rz - Math.sqrt(Rz * Rz - dz * dz); };
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]; const w = weightOf ? weightOf(i) : 1;
    if (w <= 0) continue;
    for (let j = 0; j < cols; j++) {
      const x = row[3 * j]; const ax = Math.abs(x); const y = row[3 * j + 1];
      const zd = zDrop(row[3 * j + 2]);
      if (ax <= xT) {
        const d = y - (slopeY(Math.max(ax, xN)) + lift - zd);
        row[3 * j + 1] = y + w * (d >= 1 ? -d : soft(d));
      } else if (y > cy) {
        const dx = ax - cx; const dy = y - cy; const dist = Math.hypot(dx, dy);
        const Rz2 = Math.max(Rc * 0.6, Rc - zd);
        const d = dist - Rz2;
        const nd = d >= 1 ? Rz2 : dist + soft(d);
        const k = nd / Math.max(1e-6, dist);
        row[3 * j] = lerp(x, Math.sign(x || 1) * (cx + dx * k), w); row[3 * j + 1] = lerp(y, cy + dy * k, w);
      } else {
        // below the circle's centre the side wall opens out gently to the cap's own width
        const xMax = cx + Rc + 0.7 * (cy - y);
        const d = ax - xMax;
        if (d > -1) row[3 * j] = Math.sign(x || 1) * (ax + w * (d >= 1 ? -d : soft(d)));
      }
    }
  }
  return { xT };
}

/**
 * (FU1A) Taubin smoothing (lambda / mu, no shrink) of a cap's rows, in place. wOf(i) in 0..1 weighs
 * each row (0: fixed). The first row (the dome's pole) stays put; a split column pair moves as one
 * (its neighbours are taken past the pair), so the seam stays closed.
 */
const CROWN_SMOOTH_ITERS = 14;
const ROOT_SETTLE_CM = 0.8; const ROOT_UNDER_CM = 0.35; const ROOT_SMOOTH_ITERS = 4; // (FU1A) the cap's root runs under the bodice, rising over these cm past the seam
const SEAM_PAST_SP_CM = 1.0; const SEAM_OVER_CM = 0.6; const CROWN_OVER_BODICE_CM = 0.08; // (FU1A) the crown at the bodice's own level: no step at the seam
function smoothCapCrown(rows, cols, gaps, wOf, iters) {
  const n = rows.length; if (n < 3) return;
  const pairR = new Set(gaps); const pairL = new Set(gaps.map((k) => k + 1));
  const left = (j) => { let a = (j - 1 + cols) % cols; if (pairL.has(j)) a = (j - 2 + cols) % cols; return a; };
  const right = (j) => { let b = (j + 1) % cols; if (pairR.has(j)) b = (j + 2) % cols; return b; };
  const r0 = rows[0]; let span = 0; for (let j = 1; j < cols; j++) span = Math.max(span, Math.hypot(r0[3 * j] - r0[0], r0[3 * j + 1] - r0[1], r0[3 * j + 2] - r0[2]));
  const pole = span < 0.5;
  const w = rows.map((_, i) => (i === 0 && pole ? 0 : clamp(wOf(i), 0, 1)));
  const step = (lam) => {
    const out = rows.map((r) => r.slice());
    for (let i = 0; i < n - 1; i++) {
      if (!(w[i] > 0)) continue;
      const a = i > 0 ? rows[i - 1] : null; const b = rows[i + 1]; const r = rows[i];
      for (let j = 0; j < cols; j++) {
        const l = left(j); const rr = right(j);
        for (let o = 0; o < 3; o++) {
          const avg = a ? (a[3 * j + o] + b[3 * j + o] + r[3 * l + o] + r[3 * rr + o]) / 4 : (2 * r[3 * l + o] + 2 * r[3 * rr + o] + b[3 * j + o] - r[3 * j + o]) / 4;
          out[i][3 * j + o] = r[3 * j + o] + lam * w[i] * (avg - r[3 * j + o]);
        }
      }
    }
    for (let i = 0; i < n; i++) rows[i].set(out[i]);
  };
  for (let it = 0; it < iters; it++) { step(0.5); step(-0.53); }
}

/**
 * (C2A) The capsule bell (BUILD-CAPSULE §1.3 S3, §4 C2A 4): its custom rings stay close to the
 * elbow and open only in the last few cm (the "a bit flouncy" cuff). Drawn on the capsule path, the
 * girth spreads from the elbow (the narrowest ring past the join) to the drafted hem along one
 * smooth, monotone curve (BELL_EASE), so the sleeve widens gradually from the elbow to a level hem.
 * Rings without such a flare (straight sleeves) are returned as they are.
 */
const BELL_EASE = 1.35;
function bellFromElbow(rings) {
  const n = rings.length;
  if (n < 3) return rings;
  let iMin = 1;
  for (let i = 1; i < n - 1; i++) if (rings[i].circ < rings[iMin].circ) iMin = i;
  const a = rings[iMin]; const b = rings[n - 1];
  if (!(b.circ > a.circ * 1.12) || !(b.d - a.d > 4)) return rings;
  const out = rings.slice(0, iMin + 1).map((r) => ({ ...r }));
  for (const u of [0.2, 0.4, 0.6, 0.8]) out.push({ d: a.d + u * (b.d - a.d), circ: a.circ + (b.circ - a.circ) * Math.pow(u, BELL_EASE) });
  out.push({ ...b });
  return out;
}

/**
 * (C2A) A rolled edge turned INWARD at an open hem: from the edge the cloth rounds over (radius
 * INROLL_R) to the inside and runs back up as a short self facing (INROLL_FACING cm), so its visible
 * surfaces are all the outer face: no reverse-face rim at a cuff or hem, and the edge reads as a soft
 * rounded fold. radialOf(j): the outward direction at column j (any length; made square to T), T:
 * the tube's axis pointing past the hem. Normals are set analytically (the round).
 */
const INROLL_R = 0.2; const INROLL_R_SLEEVE = 0.13; const INROLL_FACING = 1.2; const INROLL_FACING_FLARED = 0.8;
function inwardRoll(edgeRow, cols, radialOf, T, v, cRef, gaps = [], extra0 = {}) {
  // (CFA) extra.facing: the facing's length (default INROLL_FACING); extra.push: the facing rows
  // stand this much further out (toward the edge) so they clear what is under the hem
  // (PW) extra.innerFacing: the far half of the round and the facing shade as the piece's inside
  // (faceSwap: the inner face's soft occlusion, as the tube's own inside beyond them)
  const { facing = INROLL_FACING, push = 0, innerFacing = false, ...extra } = extra0;
  const PH = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI];
  const rows = []; const nrm = [];
  const dirs = [];
  for (let j = 0; j < cols; j++) {
    const r = radialOf(j); const dd = r[0] * T[0] + r[1] * T[1] + r[2] * T[2];
    dirs.push(norm3([r[0] - dd * T[0], r[1] - dd * T[1], r[2] - dd * T[2]]));
  }
  const at = (fn) => { const row = new Float64Array(cols * 3); const nr = new Float64Array(cols * 3); for (let j = 0; j < cols; j++) { const [p, q] = fn(j, [edgeRow[3 * j], edgeRow[3 * j + 1], edgeRow[3 * j + 2]], dirs[j]); row.set(p, 3 * j); nr.set(q, 3 * j); } rows.push(row); nrm.push(nr); };
  // (PW innerFacing) the outer half of the round shades nearer the cloth above it (its normal turns
  // 0.3 pi by the edge, not 0.5 pi): the full turn put the edge's underside out of the key light, a
  // grey ring round a Pearl wrist and a black one round an Ink wrist; the inner half turns the rest
  // (PW innerFacing) a finer round (0.13 cm, not 0.2): crepe turned on itself, not a bound edge; seen
  // from below the cuff its underside was a broad grey ring
  const R = innerFacing ? INROLL_R_SLEEVE : INROLL_R;
  const shadeAt = (ph) => (!innerFacing ? ph : ph <= Math.PI / 2 ? 0.6 * ph : 0.3 * Math.PI + 1.4 * (ph - Math.PI / 2));
  for (const ph of PH) at((j, p, n) => [[0, 1, 2].map((o) => p[o] + R * (Math.sin(ph) * T[o] - (1 - Math.cos(ph)) * n[o])), norm3([0, 1, 2].map((o) => Math.cos(shadeAt(ph)) * n[o] + Math.sin(shadeAt(ph)) * T[o]))]);
  for (const h of [facing * 0.5, facing]) at((j, p, n) => [[0, 1, 2].map((o) => p[o] - Math.max(0.05, 2 * R - push * (h / facing) * 0.5) * n[o] - h * T[o]), n.map((q) => -q)]);
  const vs = [0, 0.15, 0.3, 0.45, 0.6, 1.2, 1.8].map((dv) => v - dv);
  // (oriented by the round's middle row, whose outer face looks along T)
  const part = gridPart(rows, cols, { v: vs, cRef, outwardDir: T, gaps, ...extra });
  // the analytic normals of the round (gridPart's are one-sided at the turn)
  const C1 = cols + 1;
  for (let i = 0; i < rows.length; i++) for (let j = 0; j <= cols; j++) { const q = 3 * (j % cols); const o = 3 * (i * C1 + j); part.normals[o] = nrm[i][q]; part.normals[o + 1] = nrm[i][q + 1]; part.normals[o + 2] = nrm[i][q + 2]; }
  // (PW) the facing's front looks in at the arm, so it was lit as the outside, full room light and no
  // inner shade: inside a long sleeve it read as a light ring round the wrist, paler than the tube's
  // inside beyond it (dark Ink) and the round's underside (Pearl). It is turned to the inside's shade.
  if (innerFacing) { part.faceSwap = new Float32Array(rows.length * C1); part.faceSwap.fill(1, (PH.length - 1) * C1); }
  part.grid.motion = false;
  part.name = 'hem-roll';
  return part;
}

/**
 * (CFA) The capsule's straight sleeves (elbow and long) follow the arm: the drafted rings (30.5 cm
 * all the way from the elbow down on the elbow sleeve) stood off the forearm as a wide, stiff tube.
 * Each ring is held to the arm's own girth there plus an ease that runs from the join's (the cap's
 * girth, unchanged) to STRAIGHT_HEM_EASE at the hem (elbow 5 cm, long 6 cm over the wrist, and never
 * under 0.64 x the join on the long sleeve: the 10 cm snap split still passes the hand). Only ever
 * narrower than the draft; the join ring is untouched (it meets the cap's zip).
 */
const STRAIGHT_HEM_EASE = { elbow: 4, long: 6 };
const SLEEVE_BODICE_CM = 0.3; // (PN) ... and below the armpit at least this far outside the bodice's side (as pushArmRow)
const SLEEVE_ARM_MIN_CM = 0.1; // (PN) ... moving in toward the arm for it, never closer than this to the arm
const SLEEVE_FIELD_CM = 0.5; // (PN) a shrink-wrapped top's sleeve: its first rows at least this far off the shoulder field
const SLEEVE_JOIN_BLEND_CM = 10; // (CFA) the sleeve eases from the cap's join row over this length
function straightOnArm(rings, fit, tJ) {
  const n = rings.length;
  if (n < 2 || !fit.armAt) return rings;
  const J = rings[0].circ; const L = rings[n - 1].d;
  const long = L > 40;
  const tMax = fit.armPath ? fit.armPath.tEnd - 4 : tJ + L;
  const armG = (d) => { const k = fit.armAt(Math.min(tJ + d, tMax), 'right'); return ellipsePerim(k.a, k.b); };
  const e0 = J - armG(0); const eH = long ? STRAIGHT_HEM_EASE.long : STRAIGHT_HEM_EASE.elbow;
  const floorH = long ? 0.64 * J : 0;
  // a few more rings, so the taper runs as one smooth line (key rings keep their d)
  const ds = [...new Set([...rings.map((r) => r.d), ...[0.2, 0.4, 0.6, 0.8].map((u) => u * L)])].sort((a, b) => a - b);
  const draftAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  return ds.map((d, i) => {
    if (i === 0) return { ...rings[0] };
    const u = smooth01(d / L);
    const want = Math.max(armG(d) + lerp(e0, eH, u), lerp(J, floorH, u) * (long ? 1 : 0));
    return { d, circ: Math.min(draftAt(d), want) };
  });
}

function buildSleeve(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const rings00 = cleanRings(s3.rings, [{ d: 0, circ: 37 }, { d: 45, circ: 24 }]);
  // (CFA) the capsule's straight sleeves taper onto the arm
  const rings0 = PROOF_CUT && ctx.luxe && shape === 'straight' ? straightOnArm(rings00, fit, sleeveJoinT(fit, ctx.capSleeveCm || 10) + joinGapOf(ctx)) : rings00;
  // (C2A) the capsule bell spreads from the elbow, never as a flounce in its last few cm
  const rings = PROOF_CUT ? bellFromElbow(rings0) : rings0;
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const DZ = s3.design && typeof s3.design === 'object' && s3.design.kind === 'sleeve' ? s3.design : null;
  const CL = clothCtx(draft, DZ); const DR = drapeOf(CL.drape); const SOFT = !!DZ || CL.shop;
  // a designed flared cuff (a 3D concept): the last lenCm of the sleeve opens into a cone
  const cuffF = DZ && DZ.cuff && DZ.cuff.type === 'flare' ? { len: clamp(num(DZ.cuff.lenCm, 6), 3, 20), k: clamp(num(DZ.cuff.flare, 1.4), 1, 2) } : null;
  const circAt0 = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const circAt = cuffF ? (d) => circAt0(d) * (1 + (cuffF.k - 1) * smooth01((d - (L - cuffF.len)) / cuffF.len)) : circAt0;
  const F = clothFolds(foldsOf(draft), CL, ARM_COLS);
  // (luxe display: a sleeve worn detached, on a bare shoulder, starts 5 cm further down the arm, a
  // clean ring round the upper arm, clear of the body beside the hanging arm)
  const detachedLux = !!(ctx.luxe && ctx.bodiceBare && (ctx.bodiceBare[1] || ctx.bodiceBare[-1]));
  const tJ = sleeveJoinT(fit, ctx.capSleeveCm || 10) + joinGapOf(ctx) + (detachedLux ? 5 : 0);
  const cols = ARM_COLS + SPLITS.arm.cols.length;
  const gaps = SPLITS.arm.cols.slice();
  const actx = ringCtx(ARM_COLS, Math.PI);
  const waves = F.count ? foldWaves(actx, F.count, F.style, 0.3, !!ctx.luxe) : null;
  const lay0 = sleeveLayout(rings, F, holdOf(F, CL));
  const { ds, ax } = lay0;
  const spec = !SOFT ? lay0.spec : (d) => {
    // designed: crisp holds a smooth even tube off the arm; fluid hangs and folds
    const sp = lay0.spec(d);
    const c = circAt(d);
    return { c, cBase: Math.min(c, sp.cBase * (c / Math.max(1e-6, circAt0(d)))), blend: clamp(sp.blend + Math.max(0, DR.blend) * smooth01(d / 10), 0, 1) };
  };
  // a close cuff, and a close sleeve above it, may sit nearer the arm than a loose one: only as near as
  // its size needs, down to SLEEVE_NEAR, or CUT_NEAR when it is cut from a design (held to the usual
  // clearance, a sleeve with 1.5 cm of ease round the forearm was drawn torn open over an arm it fits). Whether it is snug to wear is
  // judged on its own (CUFF_EASE); a looser sleeve keeps the usual clearance
  const cuffD = cuffStart(rings);
  const gapAt = (d, t) => {
    const kk = fit.armAt(Math.min(t, tMax), 'right');
    return clamp((circAt(d) - ellipsePerim(kk.a, kk.b) - 0.05) / TAU, DZ ? CUT_NEAR : SLEEVE_NEAR, LIMB_GAP);
  };
  const tMax = fit.armPath ? fit.armPath.tEnd - 4 : tJ + L;
  const SWS = PROOF_CUT && ctx.luxe && !!ctx.capShrinkWrapped && !detachedLux;
  const rows = []; const vs = []; const wts = []; const ringRows = []; const frames = [];
  let maxOpen = 0;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const t = Math.min(tJ + ax[i], tMax);
    let R; let k;
    // (capsule proofs, round 3) a clean cuff: over the last 7 cm the sleeve closes into one smooth even
    // tube (full blend, no hang), so the wrist ends in a neat, level edge, not a splayed one
    const cuffK = PROOF_CUT && ctx.luxe && !cuffF ? smooth01((d - (L - 9)) / 5) : 0;
    if (i === 0) { R = armRing(fit, tJ, J); k = R.k; } else {
      const sp = spec(d);
      R = armRing(fit, t, sp.c, { cBase: sp.cBase, waves: cuffK > 0.5 ? null : waves, blend: lerp(sp.blend, 1, cuffK), gap: gapAt(d, t) });
      k = R.k;
    }
    // loose sleeves hang a little: shift the ring centre downwards (towards -u)
    let sag = [0, 0];
    if (i > 0) {
      const armR = (k.a + k.b) / 2;
      const sp = spec(d);
      const excess = Math.max(0, sp.cBase / TAU - armR - gapAt(d, t));
      const m = Math.min(0.75 * Math.min(k.a, k.b), 0.5 * excess * (SOFT ? DR.sag : 1) * CL.k.sag) * smooth01(d / 8) * (1 - 0.8 * cuffK);
      // gravity projected on the ring plane, in (u, v) components
      const g = [0, -1, 0];
      const gu = g[0] * k.u[0] + g[1] * k.u[1] + g[2] * k.u[2];
      const gv = g[0] * k.v[0] + g[1] * k.v[1] + g[2] * k.v[2];
      const gl = Math.hypot(gu, gv) || 1;
      sag = [(gu / gl) * m, (gv / gl) * m];
      // keep the shifted cloth clear of the arm on the far side
      const xy = R.sol.xy;
      for (let j = 0; j < cols; j++) {
        const X = xy[2 * j] + sag[0]; const Y = xy[2 * j + 1] + sag[1];
        const ang = Math.atan2(Y, X);
        const er = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang)) + (d >= cuffD - 1e-6 || gapAt(d, t) < LIMB_GAP ? gapAt(d, t) : GAP);
        const rr = Math.hypot(X, Y) || 1;
        if (rr < er) { xy[2 * j] = (X / rr) * er - sag[0]; xy[2 * j + 1] = (Y / rr) * er - sag[1]; }
      }
    }
    // the join row is pushed exactly like the cap's join row so the two coincide
    // (SHA) on a shrink-wrapped crew top the sleeve keeps its own round line beside the bodice: with
    // the arm hanging close (the still pose) the arm lies 2-3 cm into the trunk for some 7 cm below
    // the zip, and the push (slid down the arm, then out from the body's axis onto the bodice's side)
    // stood the underarm columns out beside the arm as a flap, ragged where it met the bodice. The
    // sleeve's inner side now passes cleanly under the bodice there (the bodice runs on over the side,
    // uncut); the push is kept only below the bodice, where a hanging forearm passes the hip
    const raw = armRowWorld(k, R.sol.xy, cols, sag);
    if (SWS) {
      const pushed = pushArmRow(raw.slice(), fit, i === 0 ? null : ctx.bodiceRadius, k.T);
      for (let j = 0; j < cols; j++) {
        const w = 1 - smooth01((raw[3 * j + 1] - (fit.waistY - 6)) / 4);
        for (let o = 0; o < 3; o++) raw[3 * j + o] += (pushed[3 * j + o] - raw[3 * j + o]) * w;
      }
      rows.push(raw);
    } else rows.push(pushArmRow(raw, fit, i === 0 ? null : ctx.bodiceRadius, k.T));
    vs.push(-d);
    wts.push(Math.pow(d / L, 1.6));
    frames.push(k);
    maxOpen = Math.max(maxOpen, R.sol.openCm);
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key && !(cuffF && key.d > L - cuffF.len + 1e-6)) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 'sleeve', row: rows.length - 1, cols, gaps, plane: k.T.slice(), openCm: R.sol.openCm });
  }
  // (capsule proofs) the bodice cap's join row is laid flush onto the shoulder after it is pushed
  // (flushCrown), so the sleeve's own first row no longer met it and the sleeve head stood proud of
  // the shoulder as a lip. The sleeve takes the cap's final join row and eases that change out over
  // its first few cm, so the head sits flush on the shoulder point.
  const capJ = PROOF_CUT && ctx.luxe && !detachedLux && !joinGapOf(ctx) ? ctx.capJoinRow : null;
  if (capJ && capJ.length === rows[0].length) {
    const dl = rows[0].map((v, q) => capJ[q] - v);
    for (let i = 0; i < rows.length; i++) {
      const w = 1 - smooth01(ds[i] / SLEEVE_JOIN_BLEND_CM); // (CFA: over 10 cm, was 7 * fit.s)
      if (w <= 0) break;
      for (let q = 0; q < dl.length; q++) rows[i][q] += w * dl[q];
    }
    // (CFA) no step below the tape: over its first 10 cm the sleeve stands no further off its arm
    // axis than the cap's join ring does (+0.2 cm), column by column
    const c0 = frames[0].c; const rJ = [];
    for (let j = 0; j < cols; j++) rJ.push(Math.hypot(capJ[3 * j] - c0[0], capJ[3 * j + 1] - c0[1], capJ[3 * j + 2] - c0[2]));
    // (PN) on a shrink-wrapped crew top the clamp eases where the cap's join ring runs close to the
    // arm (the inner and underarm columns, ~0.2 cm): there the sleeve's first rows keep at least
    // SLEEVE_FIELD_CM off the shoulder field, the cap's own 0.4-0.6 cm (held to the cap ring + 0.2 cm
    // they nearly touched the arm, and the skin showed as a jagged sliver just below the zip)
    const SF = ctx.capShrinkWrapped && fit.profile && fit.profile.shoulderField ? fit.profile.shoulderField : null;
    for (let i = 1; i < rows.length && ds[i] < SLEEVE_JOIN_BLEND_CM; i++) {
      const c = frames[i].c; const row = rows[i];
      for (let j = 0; j < cols; j++) {
        const dx = row[3 * j] - c[0]; const dy = row[3 * j + 1] - c[1]; const dz = row[3 * j + 2] - c[2];
        const r = Math.hypot(dx, dy, dz); let lim = rJ[j] + 0.2;
        if (SF && r > 1e-6) {
          const dir = [dx / r, dy / r, dz / r];
          let rF = SF.along(c, dir, SLEEVE_FIELD_CM, r + 2);
          // (SHA) only the field round the arm itself: the crease out beside a hanging arm stood the
          // sleeve's front and back columns out as a flap below the zip
          if (SWS && rF !== null) {
            const fk = frames[i];
            const ang = Math.atan2(dx * fk.v[0] + dy * fk.v[1] + dz * fk.v[2], dx * fk.u[0] + dy * fk.u[1] + dz * fk.u[2]);
            if (rF > (fk.a * fk.b) / Math.hypot(fk.b * Math.cos(ang), fk.a * Math.sin(ang)) + 1.5) rF = null;
          }
          if (rF !== null && rF > lim) lim = rF;
          if (rF !== null && r < rF) { row[3 * j] = c[0] + dir[0] * rF; row[3 * j + 1] = c[1] + dir[1] * rF; row[3 * j + 2] = c[2] + dir[2] * rF; }
          else if (r > lim) { const k = lim / r; row[3 * j] = c[0] + dx * k; row[3 * j + 1] = c[1] + dy * k; row[3 * j + 2] = c[2] + dz * k; }
          continue;
        }
        if (r > lim && r > 1e-6) { const k = lim / r; row[3 * j] = c[0] + dx * k; row[3 * j + 1] = c[1] + dy * k; row[3 * j + 2] = c[2] + dz * k; }
      }
    }
    // (PN) ... and below the armpit the underarm columns stay clear outside the bodice's side, as
    // pushArmRow left them (pulled back in, they ran in and out of it: the jagged sliver below the
    // zip). The push is spread over the neighbouring rows and columns, so no row folds over another.
    if (SF && ctx.bodiceRadius) {
      const R = []; let any = false;
      for (let i = 1; i < rows.length && ds[i] < SLEEVE_JOIN_BLEND_CM; i++) {
        const row = rows[i]; const dl = new Float64Array(cols);
        for (let j = 0; j < cols; j++) {
          const x = row[3 * j]; const y = row[3 * j + 1]; const z = row[3 * j + 2];
          if (!(y < fit.armpitY - 1)) continue;
          const rb = ctx.bodiceRadius(y, Math.atan2(z, x));
          if (rb > 0) { dl[j] = Math.max(0, rb + SLEEVE_BODICE_CM - Math.hypot(x, z)); if (dl[j] > 0) any = true; }
        }
        R.push(dl);
      }
      if (any && !SWS) {
        const SPR = 4; const SPC = 5;
        for (let i = 0; i < R.length; i++) {
          const row = rows[i + 1];
          for (let j = 0; j < cols; j++) {
            let m = 0;
            for (let a = Math.max(0, i - SPR + 1); a < Math.min(R.length, i + SPR); a++) {
              for (let b = -SPC + 1; b < SPC; b++) {
                const v = R[a][(j + b + cols) % cols];
                if (v > 0) m = Math.max(m, v * (1 - Math.abs(a - i) / SPR) * (1 - Math.abs(b) / SPC));
              }
            }
            if (!(m > 0)) continue;
            // moved in toward the arm's own axis on its own column (sliding it out sideways round the
            // arm folded the columns behind the underarm into a fan), only where the column faces
            // the trunk, and never closer than SLEEVE_ARM_MIN_CM to the arm
            const c = frames[i + 1].c; const x = row[3 * j]; const y = row[3 * j + 1]; const z = row[3 * j + 2];
            const d = [x - c[0], y - c[1], z - c[2]]; const r = Math.hypot(d[0], d[1], d[2]); const rh = Math.hypot(x, z);
            if (!(r > 1e-6 && rh > 1e-6)) continue;
            const dir = [d[0] / r, d[1] / r, d[2] / r];
            const dot = -(dir[0] * x + dir[2] * z) / rh; // the inward move's share along the trunk's radius
            if (!(dot > 0.35)) continue;
            const rMin = SF.along(c, dir, SLEEVE_ARM_MIN_CM, r + 2);
            const rr = Math.max(rMin === null ? r : Math.min(r, rMin), r - m / dot);
            for (let o = 0; o < 3; o++) row[3 * j + o] = c[o] + dir[o] * rr;
          }
        }
      }
      // the rows keep their order down the arm, column by column (pushArmRow slid some of the first
      // rows down the arm past the next one at the underarm: a fold that caught the light as a shard)
      const T0 = frames[0].T; const c00 = frames[0].c;
      const along = (row, j) => (row[3 * j] - c00[0]) * T0[0] + (row[3 * j + 1] - c00[1]) * T0[1] + (row[3 * j + 2] - c00[2]) * T0[2];
      for (let j = 0; j < cols; j++) {
        // from the first row clear of the blend back up to row 1: each row at least ROW_GAP above the next
        let iEnd = 1; while (iEnd < rows.length - 1 && ds[iEnd] < SLEEVE_JOIN_BLEND_CM) iEnd++;
        let prev = along(rows[0], j);
        for (let i = 1; i <= iEnd; i++) {
          const want = prev + 0.12 * Math.min(1, ds[i] - ds[i - 1] + 0.5);
          const a = along(rows[i], j);
          if (a < want && i < iEnd) { const k = want - a; for (let o = 0; o < 3; o++) rows[i][3 * j + o] += T0[o] * k; prev = want; } else prev = Math.max(a, prev);
        }
      }
    }
  }
  const cRef = Math.sqrt(J * Math.max(J * 0.6, cEnd));
  const centreOf = (i) => { const k = fit.armAt(Math.min(tJ + ax[i], tMax)); return k.c; };
  const right = gridPart(rows, cols, { v: vs, cRef, outward: centreOf, weights: wts, field: 'armR', gaps, uSinglePanel: true });
  // (SH2) the capsule sleeve's top seam is closed: it shades as one cloth (no line down the sleeve)
  if (PROOF_CUT && ctx.luxe && maxOpen <= 0.3) weldSplitNormals(right, cols, gaps);
  right.frames = frames;
  right.name = 'sleeve-right';
  const last = rows[rows.length - 1];
  const kE = fit.armAt(Math.min(tJ + ax[ax.length - 1], tMax));
  // (C2A) the capsule sleeve's hem turns INWARD in the face colour (a self-faced rolled edge), so
  // no reverse-face rim shows at the wrist; elsewhere the outward lip as before
  // (CFA) a flared hem (the bell) turns in a shorter facing, pushed out by the limb clearance: the
  // full facing crossed the hip at the far side as white shards
  const flaredHem = cEnd > J * 1.02;
  const hem = PROOF_CUT && ctx.luxe ? inwardRoll(last, cols, (j) => [last[3 * j] - kE.c[0], last[3 * j + 1] - kE.c[1], last[3 * j + 2] - kE.c[2]], kE.T, -L, cRef, gaps, { uSinglePanel: true, innerFacing: true, ...(flaredHem ? { facing: INROLL_FACING_FLARED, push: LIMB_GAP } : {}) })
    : rollStrip(last, cols, kE.c, kE.T, -L, cRef, undefined, gaps, { uSinglePanel: true });
  hem.weights.fill(1); hem.field = 'armR'; hem.grid.motion = true;
  hem.frames = Array.from({ length: hem.grid.rows }, () => frames[frames.length - 1]);
  const left = mirrorPart(right); const hemL = mirrorPart(hem);
  // one-sided sleeves (design sides left / right): the arm at +X is the wearer's left
  const sides = DZ && (DZ.side === 'left' || DZ.side === 'right') ? [sideSign(DZ.side)] : [1, -1];
  const trims = {};
  if (maxOpen > 0.3) {
    const st = trimSink();
    for (const sg of sides) addOpeningEdges(st, rows.map((r) => ({ p: (q) => [sg * r[3 * q], r[3 * q + 1], r[3 * q + 2]] })), gaps);
    trims.stitch = st;
  }
  if (joinGapOf(ctx)) {
    const kJ = fit.armAt(tJ);
    const zip = trimSink();
    for (const sg of sides) addZip(zip, rowPoints(rows[0], cols).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.c[0], kJ.c[1], kJ.c[2]], 0.14, gaps);
    trims.zip = zip;
  }
  // a hand-length sleeve: a thumb loop at the hem
  if (DZ && DZ.thumbLoop) {
    const kE = fit.armAt(Math.min(tJ + ax[ax.length - 1], tMax));
    const met = trimSink();
    for (const sg of sides) {
      const c = [kE.c[0] + kE.T[0] * 2.5 + kE.v[0] * 1.6, kE.c[1] + kE.T[1] * 2.5 + kE.v[1] * 1.6, kE.c[2] + kE.T[2] * 2.5 + kE.v[2] * 1.6];
      const loop = [];
      for (let q = 0; q < 12; q++) { const a = (q / 12) * TAU; loop.push([sg * (c[0] + kE.T[0] * Math.cos(a) * 1.8 + kE.v[0] * Math.sin(a) * 1.1), c[1] + kE.T[1] * Math.cos(a) * 1.8 + kE.v[1] * Math.sin(a) * 1.1, c[2] + kE.T[2] * Math.cos(a) * 1.8 + kE.v[2] * Math.sin(a) * 1.1]); }
      addTube(met, loop, 0.22, { closed: true, sides: 5 });
    }
    trims.ribbon = met;
  }
  // luxe display: a sleeve worn detached (the bodice is bare on that side) is finished at its top
  // with one slim polished band: the look's hardware accent
  if (ctx.luxe && ctx.bodiceBare) {
    const kJ = fit.armAt(tJ);
    const band = trimSink();
    for (const sg of sides) {
      if (!ctx.bodiceBare[sg]) continue;
      // (looks round 2: a 1.4 cm polished cuff ring, closed all round, not a hairline)
      // (round 2: the ring is round the ARM, square to it, just over the sleeve's top: the sleeve's
      // own top row is slanted and eased, and a band on it stood off the arm like a clip)
      const top = rowPoints(rows[0], cols);
      const ringAt = (dt) => {
        const k = fit.armAt(tJ + dt, 'right');
        // the sleeve's cloth radius at this angle (so the ring sits ON the sleeve, never in it)
        const out = [];
        for (let q = 0; q < 48; q++) {
          const a = (q / 48) * TAU; const cu = Math.cos(a); const sv = Math.sin(a);
          const dir = [k.u[0] * cu + k.v[0] * sv, k.u[1] * cu + k.v[1] * sv, k.u[2] * cu + k.v[2] * sv];
          let rc = Math.hypot(k.a * cu, k.b * sv);
          for (const p of top) { const d = [p[0] - k.c[0], p[1] - k.c[1], p[2] - k.c[2]]; const along = d[0] * k.T[0] + d[1] * k.T[1] + d[2] * k.T[2]; if (Math.abs(along) > 3) continue; const pr = d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]; const perp = Math.hypot(d[0] - along * k.T[0] - pr * dir[0], d[1] - along * k.T[1] - pr * dir[1], d[2] - along * k.T[2] - pr * dir[2]); if (perp < 0.9 && pr > rc) rc = Math.min(pr, Math.hypot(k.a * cu, k.b * sv) + 1.2); }
          const r = rc + 0.25;
          out.push([sg * (k.c[0] + dir[0] * r), k.c[1] + dir[1] * r, k.c[2] + dir[2] * r]);
        }
        return out;
      };
      const A = ringAt(0.6); const B = ringAt(2.0);
      const base = band.positions.length / 3; const n = A.length;
      for (let j = 0; j < n; j++) {
        for (const P of [A[j], B[j]]) {
          const d = norm3([P[0] - sg * kJ.c[0], P[1] - kJ.c[1], P[2] - kJ.c[2]]);
          band.positions.push(P[0], P[1], P[2]); band.normals.push(d[0], d[1], d[2]);
        }
      }
      for (let j = 0; j < n; j++) {
        const a = base + 2 * j; const b = a + 1; const c = base + 2 * ((j + 1) % n); const e = c + 1;
        band.indices.push(a, b, c, b, e, c, a, c, b, b, c, e); // both faces (the band is seen from either side)
      }
      addTube(band, A, 0.14, { closed: true, sides: 8 });
      addTube(band, B, 0.14, { closed: true, sides: 8 });
    }
    if (band.positions.length) trims[accentKeyOf(draft)] = band;
  }
  const sleeveParts = sides.length === 2 ? [right, hem, left, hemL] : sides[0] > 0 ? [right, hem] : [left, hemL];
  return {
    parts: sleeveParts, trims, ringRows, cRef, openCm: maxOpen, ringParts: sides.length === 2 ? null : [right], motionScale: (SOFT ? DR.motion : 1) * CL.k.motion, side: sides.length === 2 ? 'both' : DZ.side,
    topY: rows[0][1], bottomY: Math.min(...Array.from({ length: cols }, (_, j) => last[3 * j + 1])),
    joinRings: { sleeve: { row: rows[0], t: tJ, circ: J } },
    motion: { field: 'arm', tJ, L },
  };
}

// ---- bodice -----------------------------------------------------------------

const COLLAR_EASE_CM = 0.75; const COLLAR_FUNNEL_CM = 2.1; // a stand collar's and a funnel's room round the neck, at the top
const COLLAR_UNDER_CM = 0.7; // the collar's foot runs this far under the top's own turned edge
const NECK_DEFAULTS = {
  square: { depth: 11, width: 19 },
  boat: { depth: 4, width: 27 },
  high: { depth: 2.5, width: 15 },
  v: { depth: 15, width: 17 },
};

function smoothMin(a, b, k = 1.2) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return lerp(b, a, h) - k * h * (1 - h);
}

/** Neckline as an implicit function: > 0 above the neckline (removed). */
function necklineFn(fit, s3) {
  const kind = NECK_DEFAULTS[s3.neckline] ? s3.neckline : 'square';
  const D = clamp(num(s3.necklineDepthCm, NECK_DEFAULTS[kind].depth), 1, 26);
  let Wd = num(s3.necklineWidthCm, NECK_DEFAULTS[kind].width);
  const neckR = 6.6 * fit.s;
  Wd = clamp(Wd, 2 * neckR + 2, 36);
  const half = Wd / 2;
  const yN = fit.neckBaseY - 0.6 * fit.s; // neck point (HPS) height
  const Db = kind === 'v' ? 3 : Math.min(D, 2.2);
  const depthAt = (x, front) => {
    const u = clamp(Math.abs(x) / half, 0, 1);
    const DD = front ? D : Db;
    if (!front) return DD * Math.sqrt(1 - u * u);
    if (kind === 'v') return DD * (1 - u);
    if (kind === 'boat') return DD * (1 - u * u);
    if (kind === 'high') return DD * Math.sqrt(1 - u * u);
    return DD; // square
  };
  return {
    kind, D, half, yN,
    f(x, y, z) {
      const front = z > 0;
      if (kind === 'square' && front) {
        return smoothMin(half - Math.abs(x), y - (yN - D), 1.0);
      }
      if (Math.abs(x) >= half) return -1 - (Math.abs(x) - half);
      return y - (yN - depthAt(x, front));
    },
  };
}

/** Radius lookup on a stack of rings (rows of radii along fixed ray angles). */
function ringStack(ys, radii, cols, seam) {
  return (y, theta) => {
    const n = ys.length;
    if (y < ys[0] || y > ys[n - 1]) return 0;
    let i = 0;
    while (i < n - 2 && ys[i + 1] < y) i++;
    const t = clamp((y - ys[i]) / Math.max(1e-6, ys[i + 1] - ys[i]), 0, 1);
    let a = ((theta - seam) / TAU) * cols; a = ((a % cols) + cols) % cols;
    const j0 = Math.floor(a); const j1 = (j0 + 1) % cols; const s = a - j0;
    const r0 = lerp(radii[i][j0], radii[i][j1], s);
    const r1v = lerp(radii[i + 1][j0], radii[i + 1][j1], s);
    return lerp(r0, r1v, t);
  };
}

/** Mark the vertices of grid rows (by row index) as a cut, so edgeStrip runs along them. */
function markRows(part, rowsIdx) {
  const C1 = part.grid.cols + 1;
  const cut = new Uint8Array(part.positions.length / 3);
  for (const i of rowsIdx) for (let j = 0; j < C1; j++) cut[i * C1 + j] = 1;
  return { ...part, cut };
}

/** An open ribbon (strap) along a polyline: width cm, lying on the surface normals given. */
function ribbonPart(pts, nrms, width) {
  const n = pts.length;
  const positions = new Float32Array(n * 2 * 3); const normals = new Float32Array(n * 2 * 3); const uvs = new Float32Array(n * 2 * 2);
  let along = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]; const b = pts[Math.min(n - 1, i + 1)];
    const T = norm3([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const N = norm3(nrms[i]);
    const B = norm3(cross(T, N));
    if (i) along += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    for (let k = 0; k < 2; k++) {
      const sg = k ? 0.5 : -0.5; const o = (2 * i + k) * 3;
      positions[o] = pts[i][0] + B[0] * width * sg; positions[o + 1] = pts[i][1] + B[1] * width * sg; positions[o + 2] = pts[i][2] + B[2] * width * sg;
      normals[o] = N[0]; normals[o + 1] = N[1]; normals[o + 2] = N[2];
      uvs[(2 * i + k) * 2] = sg * width; uvs[(2 * i + k) * 2 + 1] = -along;
    }
  }
  const indices = [];
  for (let i = 0; i < n - 1; i++) {
    const a = 2 * i; const b = a + 1; const c = a + 2; const d = a + 3;
    // front faces outwards (along the normals)
    const pa = positions.subarray(3 * a, 3 * a + 3); const pb = positions.subarray(3 * b, 3 * b + 3); const pc = positions.subarray(3 * c, 3 * c + 3);
    const fn = cross([pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]]);
    if (fn[0] * normals[3 * a] + fn[1] * normals[3 * a + 1] + fn[2] * normals[3 * a + 2] >= 0) indices.push(a, b, c, b, d, c);
    else indices.push(a, c, b, b, c, d);
  }
  return { positions, normals, uvs, indices, weights: new Float32Array(n * 2), grid: null, field: null, hidden: null };
}

/**
 * The designed extras of a bodice: armlets (a 5 cm band carrying the sleeve-join zip,
 * with a 2 cm strap up to the bodice and a visible gap below the bare shoulder), a
 * funnel or stand collar, princess seam lines. Cloth parts are pushed onto o.parts;
 * returns { seams: [polyline] } for the seam trims.
 */
function buildBodiceDesignParts(o) {
  const { DZ, fit, ctx, neck, fOpen, fBodice, rowsW, ys, cols, bodiceR, capCols, capGaps, tJ, J, bare, armlet, parts, pipingOn, pipingMirror } = o;
  const seams = [];
  const clearOf = typeof (fit.profile && fit.profile.clearance) === 'function' ? (q) => fit.profile.clearance(q) : null;
  const pushOut = (q, need) => {
    // move a point out of the body along the clearance gradient
    if (!clearOf) return q;
    let p = q.slice();
    for (let k = 0; k < 24; k++) {
      const c = clearOf(p);
      if (!(c < need)) break;
      const e = 0.05;
      const g = norm3([clearOf([p[0] + e, p[1], p[2]]) - clearOf([p[0] - e, p[1], p[2]]), clearOf([p[0], p[1] + e, p[2]]) - clearOf([p[0], p[1] - e, p[2]]), clearOf([p[0], p[1], p[2] + e]) - clearOf([p[0], p[1], p[2] - e])]);
      p = [p[0] + g[0] * (need - c + 0.02), p[1] + g[1] * (need - c + 0.02), p[2] + g[2] * (need - c + 0.02)];
    }
    return p;
  };
  // ---- armlets ----
  for (const sg of [1, -1]) {
    if (!armlet[sg]) continue;
    const ts = []; for (let t = tJ - 5; t < tJ - 1e-6; t += 1) ts.push(t); ts.push(tJ);
    const rows = ts.map((t) => { const R = armRing(fit, t, J, { blend: 0.3 }); return pushArmRow(armRowWorld(R.k, R.sol.xy, capCols), fit, null, R.k.T); });
    let band = gridPart(rows, capCols, { v: ts.map((t) => -(t - fit.shoulderPointT)), cRef: J, outward: (i) => fit.armAt(ts[i]).c, gaps: capGaps, uSinglePanel: true });
    band = markRows(band, [0]);
    const strip = edgeStrip(band, { width: 0.5 });
    let pieces = [band, ...(strip ? [strip] : [])];
    // the strap: from the band's outer top edge up to the bodice
    const top = rows[0];
    const jTop = ARM_COLS / 2; // the outer (top) line of the arm
    const P0 = [top[3 * jTop], top[3 * jTop + 1], top[3 * jTop + 2]];
    const ap = fit.armPath;
    let P1;
    if (neck.topEdge === 'neck' || neck.topEdge === 'halter') {
      // over the shoulder: to the bodice's shoulder, a little in from the shoulder point
      const sh = ap ? ap.shoulder : [15 * fit.s, fit.shoulderY, 0];
      P1 = [sh[0] - 4.2 * fit.s, fit.shoulderY + 1.6 * fit.s, sh[2] + 0.5];
    } else {
      // to the bodice's top edge at the side front
      const a = Math.PI / 2 - 1.05; // (right arm built at +X: mirrored below)
      let lo = fit.bustY - 14; let hi = fit.armpitY + 4;
      const pt = (y) => { const r = bodiceR(y, a); return [r * Math.cos(a), y, r * Math.sin(a)]; };
      for (let it = 0; it < 30; it++) { const mid = (lo + hi) / 2; const q = pt(mid); if (fOpen(q[0], q[1], q[2]) > 0) hi = mid; else lo = mid; }
      P1 = pt(lo - 1.2);
    }
    const pts = []; const nrms = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      let q = [lerp(P0[0], P1[0], t), lerp(P0[1], P1[1], t) + 2.2 * Math.sin(Math.PI * t), lerp(P0[2], P1[2], t)];
      q = pushOut(q, GAP + 0.35);
      const r = bodiceR(q[1], Math.atan2(q[2], q[0]));
      if (r > 0 && Math.hypot(q[0], q[2]) < r + 0.25) { const k = (r + 0.25) / (Math.hypot(q[0], q[2]) || 1); q = [q[0] * k, q[1], q[2] * k]; }
      pts.push(q);
    }
    for (let i = 0; i <= n; i++) {
      const q = pts[i];
      let nn = [q[0], 0, q[2]];
      if (clearOf) { const e = 0.05; nn = [clearOf([q[0] + e, q[1], q[2]]) - clearOf([q[0] - e, q[1], q[2]]), clearOf([q[0], q[1] + e, q[2]]) - clearOf([q[0], q[1] - e, q[2]]), clearOf([q[0], q[1], q[2] + e]) - clearOf([q[0], q[1], q[2] - e])]; }
      nrms.push(norm3(nn));
    }
    pieces.push(ribbonPart(pts, nrms, 2));
    if (sg < 0) pieces = pieces.map(mirrorPart);
    parts.push(...pieces);
  }
  // ---- collar (funnel or stand) ----
  if (neck.collar) {
    const R = rowsW.length;
    const base = [];
    for (let j = 0; j < cols; j++) {
      let p = null;
      const at = (i) => [rowsW[i][3 * j], rowsW[i][3 * j + 1], rowsW[i][3 * j + 2]];
      const fN = (q) => neck.f(q[0], q[1], q[2]);
      const qTop = at(R - 1);
      if (fN(qTop) <= 0) p = qTop;
      else {
        for (let i = R - 2; i >= 0; i--) {
          const a = at(i); const b = at(i + 1);
          const fa = fN(a); const fb = fN(b);
          if (fa <= 0 && fb > 0) { const t = fa / (fa - fb); p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; break; }
        }
      }
      base.push(p || at(R - 1));
    }
    let zc = 0; for (const p of base) zc += p[2] / cols;
    // (the collar was a straight tube hung from the neckline's raw edge: it stood 3 cm off the neck,
    // with a dent at each shoulder) It starts just under the top's own turned edge, evened round,
    // follows the body in and stands close to the neck (COLLAR_EASE_CM), a funnel a little open
    const h = neck.collar.heightCm * fit.s;
    const funnel = neck.collar.style === 'funnel';
    const even = (v) => { let a = v; for (let it = 0; it < 4; it++) a = a.map((q, i) => 0.5 * q + 0.25 * (a[(i + 1) % a.length] + a[(i + a.length - 1) % a.length])); return a; };
    const rB = even(base.map((p) => Math.hypot(p[0], p[2] - zc))); const yB = even(base.map((p) => p[1]));
    const dirs = base.map((p) => { const l = Math.hypot(p[0], p[2] - zc) || 1; return [p[0] / l, (p[2] - zc) / l]; });
    const yNeck = fit.neckBaseY + 1.5 * fit.s; // the neck runs straight up from here
    const bodyR = (y, [dx, dz]) => {
      const poly = fit.torsoPolyAt(Math.min(y, yNeck)); let r = 0;
      if (poly) for (let q = 0; q < poly.length; q++) {
        const [ax, az0] = poly[q]; const [bx, bz0] = poly[(q + 1) % poly.length]; const az = az0 - zc; const bz = bz0 - zc;
        const ex = bx - ax; const ez = bz - az; const den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
        const t = (ax * ez - az * ex) / den; const w = (ax * dz - az * dx) / den;
        if (t > 0 && w >= -1e-6 && w <= 1 + 1e-6) r = Math.max(r, t);
      }
      return r;
    };
    const nR = 12;
    const rowsC = []; const vs = [];
    for (let i = 0; i < nR; i++) {
      const k = i / (nR - 1);
      const row = new Float64Array(cols * 3);
      for (let j = 0; j < cols; j++) {
        const front = 0.5 + 0.5 * dirs[j][1];
        // the top edge is nearly level, a little lower under the chin
        const yTopC = fit.neckBaseY + h * (funnel ? 0.72 : 0.8) + (funnel ? 0 : 0.6) - (funnel ? 0.8 : 1.1) * front * front;
        const y = lerp(yB[j] - COLLAR_UNDER_CM, yTopC, k);
        const rTop = bodyR(yNeck, dirs[j]) + (funnel ? COLLAR_FUNNEL_CM : COLLAR_EASE_CM);
        // in toward the neck first, then straight up it (a funnel opens again at the top)
        const inTo = 1 - (1 - k) ** 1.9;
        const r = lerp(rB[j] - 0.18, rTop - (funnel ? 0.9 * Math.sin(Math.PI * k) : 0), inTo);
        const rr = Math.max(r, bodyR(y, dirs[j]) + 0.42);
        row[3 * j] = dirs[j][0] * rr; row[3 * j + 1] = y; row[3 * j + 2] = zc + dirs[j][1] * rr;
      }
      let up = 0; // (the cloth's own height, so its weave is not stretched)
      if (i) { const q = rowsC[i - 1]; for (let j = 0; j < cols; j++) up += Math.hypot(row[3 * j] - q[3 * j], row[3 * j + 1] - q[3 * j + 1], row[3 * j + 2] - q[3 * j + 2]) / cols; }
      rowsC.push(row); vs.push(i ? vs[i - 1] + up : 0);
    }
    let collar = gridPart(rowsC, cols, { v: vs, cRef: 50, outward: (i) => [0, rowsC[i][1], zc], uWrap: true });
    collar.name = 'collar';
    collar = markRows(collar, [nR - 1]);
    const st = edgeStrip(collar, ctx.luxe ? { roll: 0.2, outer: true } : { width: 0.7 });
    parts.push(collar);
    if (st) parts.push(st);
  }
  // ---- princess seam lines ----
  // (luxe display: the front princess seams are also drawn as a raised, softly sinuous piping in
  // polished metal, the one sculpted line of the piece: o.piping)
  // (1B: only when the piece asks for it, a metal outer face or a seam accent (pipingOn); on a
  // symmetric cut the wearer-right run is the mirror of the wearer-left one (pipingMirror))
  const piping = [];
  if ((DZ.seams || []).length) {
    for (const front of [true, false]) {
      for (const sg of [1, -1]) {
       for (const pipe of ctx.luxe && pipingOn && front && !(pipingMirror && sg < 0) ? [false, true] : [false]) {
        let run = [];
        const out = pipe ? piping : seams;
        for (let i = 0; i < rowsW.length; i++) {
          const row = rowsW[i]; const y = ys[i];
          const wave = pipe ? 1.8 * Math.sin((y - fit.waistY) / 5.5 + 0.6) * smooth01((y - (fit.waistY - 14)) / 10) : 0;
          const X = sg * (princessX(fit, y, front) + wave);
          let hit = null;
          for (let j = 0; j < cols; j++) {
            const k = (j + 1) % cols;
            const za = row[3 * j + 2]; const zb = row[3 * k + 2];
            if (front ? (za <= 0 || zb <= 0) : (za >= 0 || zb >= 0)) continue;
            const xa = row[3 * j]; const xb = row[3 * k];
            if ((xa - X) * (xb - X) > 0 || xa === xb) continue;
            const t = (X - xa) / (xb - xa);
            hit = [X, y, lerp(za, zb, t)];
            break;
          }
          if (hit && fBodice(hit[0], hit[1], hit[2]) < (pipe ? -0.6 : -0.3)) run.push(hit);
          else if (run.length) { if (run.length > 1) out.push(run); run = []; }
        }
        if (run.length > 1) out.push(run);
       }
      }
    }
  }
  // (the mirrored run is walked the other way, so the welt built along it keeps its handedness and
  // its faces stay wound outwards)
  if (pipingMirror) for (const run of piping.slice()) piping.push(run.map((p) => [-p[0], p[1], p[2]]).reverse());
  return { seams, piping };
}

/** (SH2) A closed split (an opening drawn shut) shades as one cloth: each split pair takes the mean of its two normals. */
function weldSplitNormals(part, cols, gaps) {
  const C1 = cols + 1; const N = part.normals; const R = N.length / 3 / C1;
  for (let i = 0; i < R; i++) for (const k of gaps) {
    const a = 3 * (i * C1 + k); const b = 3 * (i * C1 + k + 1);
    const x = N[a] + N[b]; const y = N[a + 1] + N[b + 1]; const z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z);
    if (!(l > 1e-6)) continue;
    N[a] = N[b] = x / l; N[a + 1] = N[b + 1] = y / l; N[a + 2] = N[b + 2] = z / l;
  }
}

/**
 * (SH2) The crew top's shoulder shrink-wrapped onto the figure's shoulder field (mannequin.js
 * shoulderFieldOf: trunk and arm joined in one smooth surface held inside the round shoulder line;
 * the drawn figure is laid onto the same field). The bodice over the shoulder lies SW_BODICE_CM
 * over it and ends on the armhole seam (swSeamSide); the cap lies just over it (SW_OVER_CM), cut at
 * its seam allowance (SW_CAP_LAP_CM onto the bodice: the seam is a fine edge, never a ledge or a
 * slot) and eases out to the join's own girth at the zip (SW_JOIN_*), so the cap is a short
 * continuation of the shoulder line that hugs
 * the deltoid with slight ease: no puff, no peak, no squared block. Its rings turn smoothly from
 * the root's plane to the arm's (SW_TURN_CM), so no two rings cross at the underarm.
 */
const SW_SKIN_CM = 0.3; // the bodice beside the arm lies at least this far over the skin
const SW_BODICE_CM = 0.42; const SW_OVER_CM = 0.58;
const SW_SEAM_RAMP_CM = 1.0; // past the seam (cm of seam t) the cap starts to open from SW_OVER_CM to the join's ease
// the ease at the zip (from the drafted join girth)
// (UA) 0.5-0.62, was 0.7-1.25: at the drafted 0.87 the cap's hem stood off the arm all round and,
// with the walls above it, the side view read as a squared box; a fitted tee's sleeve hem lies close
const SW_JOIN_MIN_CM = 0.5; const SW_JOIN_MAX_CM = 0.62;
// (CU3 repair 1) ... but with a sleeve zipped on, in the photo pose (the arm hanging close, swStageGate
// 0), the join keeps the live site's 0.7-1.25 (bb86c66), easing to the close hem by the stage pose.
// At the close hem the sleeve's first 10 cm (held to the cap's join ring + 0.2 cm) were 0.4-0.6 cm
// slimmer than the drafted sleeve, and from behind (back three-quarter) the bodice's side showed past
// the sleeve's back edge: a dark sliver of Ink beside a Pearl sleeve. The sleeve covers the cap's hem
// there, so the close hem's gain (the crew alone's side view) does not apply
const SW_JOIN_SLEEVED_MIN_CM = 0.7; const SW_JOIN_SLEEVED_MAX_CM = 1.25;
const SW_TURN_CM = 7.5; // the rings turn from the root's plane to the arm's over these cm from the root
const HOLE_SHOULDER = 0.83; // the plain sleeveless top's shoulder ends at this share of the way out to the arm's root
const HOLE_TOP_IN = 0.9; // a marketplace top's shoulder ends at this share of the way out to the shoulder point
const HOLE_CREASE_CM = 0.7; // a bare armhole's edge keeps this far on the trunk's side of the arm's crease
const SW_CREASE_UNDER_CM = 1.0; // ... and, with the arm hanging, further above the armpit, where a real chest meets the arm in a deeper crease (a pinhole showed there)
const SW_ARMHOLE_UNDER_CM = 0.2; // down the armhole the bodice runs this far past the arm/trunk crease, under the cap
const SW_FULLER_SEAM = 0.92; // ... where the seam falls from this share of the way out to the arm's root (a little further on the largest)
const SW_FULLER_UNDER_CM = 2.4; const SW_FULLER_ARM_CM = 4.7; // ... and this much further under it on an arm fuller than this (its radius at the root)
const SW_CAP_LAP_CM = 0.55; // the cap runs this far onto the bodice's side of the seam, over the bodice
const SW_HEM_CLEAN_CM = 3.5; // (SHA) over its last cm before the zip the cap closes onto a clean ring round the arm
const SW_EDGE_CM = SW_BODICE_CM + 0.06; // (SHA) over its allowance the cap lies just over the bodice (no step in the silhouette; laid on it exactly, the two shaded in shards where they crossed)
const SW_EASE_BAND_CM = 3; // (SHA) the cap's ease rises from the seam over this band (cm of seam side)
const SW_HOLD_PAST_CM = 0.5; // (UA) a ray that runs on past the seam is held on the surface this far past the cap's cut line
const SW_HOLD_RELAX_ITERS = 24; // (UA) relaxation passes over the held vertices
const SW_BODICE_RELAX_ITERS = 6; // (UA) relaxation passes over the bodice in the armpit's hollow
const SW_RELAX_BAND_CM = 1.5; // (UA) the bodice relaxes where the trunk and arm fields are this close (cm), easing out over 2.5 cm more
const SW_COL_MIN_CM = 0.5; // (UA) smoothed down its column the cap keeps at least this far off the figure
const SW_COL_ITERS = 40; // (UA) smoothing passes down each column
// (CU3) ... eased off over this many cm before the zip: the columns under the arm (held rays) are
// never smoothed, and the rows just over the zip stood 0.01-0.035 cm proud of the sleeve's top in the
// smoothed columns beside them, so where the two met the cap's edge over a different-coloured
// sleeve's zip tape stepped by a pixel or two (mixed wears, editorial pose); at the zip every column
// closes onto the same clean ring
const SW_COL_HEM_CM = 1.0;
const SW_RELAX_STEP = 0.5; // (UA) each relaxation pass moves a vertex this far towards its neighbours' mean
const SW_CAP_IN_CM = 0.3; // (UA) under the bodice (nearer the figure than this) is never the cap's at the underarm
// (PO) the cap's cut edge (the armhole seam line a set-in sleeve shows) is smoothed harder than other
// cut edges: its rows lie 0.8 cm apart down the arm, and where the seam crossed them at a slant the
// edge kept a step of a row's height wherever its turn passed the default 35-degree corner (the
// stepped notch at the top of the front seam in the editorial pose, the angular step along the back
// of the armhole at the stage's back three-quarter). Only the cut edge itself moves (never the hem
// ring or the vertices where the cut meets it) and Taubin steps keep it from shrinking. Within
// SW_CAP_EDGE_HEM_KEEP_CM of the zip ring it keeps the default smoothing: there the cut edge runs into
// the hem's corner over the sleeve's zip roll, and moved it bit a dark nick out of that corner
const SW_CAP_EDGE_ITERS = 20; const SW_CAP_EDGE_CORNER_DEG = 80; const SW_CAP_EDGE_HEM_KEEP_CM = 1.5;
/** The cap ring frame at arm parameter t: a smooth turn through the shoulder joint. */
function swFrame(fit, t, tRoot) {
  const ap = fit.armPath;
  const Ta = ap.d0.map((v) => -v);
  const w = smooth01((t - tRoot) / (SW_TURN_CM * fit.s));
  const T = norm3([0, 1, 2].map((i) => lerp(Ta[i], ap.d1[i], w)));
  const tA = -2.5 * fit.s; const tB = 2.5 * fit.s;
  let c;
  if (t <= tA || t >= tB) c = fit.armAt(t).c.slice();
  else {
    const u = (t - tA) / (tB - tA); const P0 = fit.armAt(tA).c; const P2 = fit.armAt(tB).c; const P1 = ap.shoulder;
    c = [0, 1, 2].map((i) => (1 - u) * (1 - u) * P0[i] + 2 * u * (1 - u) * P1[i] + u * u * P2[i]);
  }
  const dot = T[0];
  const u = norm3([1 - dot * T[0], -dot * T[1], -dot * T[2]]);
  const v = [u[1] * T[2] - u[2] * T[1], u[2] * T[0] - u[0] * T[2], u[0] * T[1] - u[1] * T[0]];
  return { c, T, u, v };
}
/**
 * The seam parameter of a point: the t of the cap ring plane through it (swFrame: the rings turn
 * smoothly from the root's plane to the arm's through the joint).
 * (SHA) Measured along the arm below the joint and back along the root above it, the parameter
 * jumped where the two met (with the arm hanging, as in the still pose, the two directions some 80
 * degrees apart): over the outer deltoid it ran 3.4, 0.8, 2.0 down one column of the cap, and the
 * ease and the seam rippled with it (the dotted ticks, the stepped crescent and the squared walls).
 * The ring planes are one smooth family in any pose, so the parameter is smooth and monotone down
 * every column over the deltoid. Where planes cross (deep in the underarm, beyond the turn's
 * radius) the root nearest the old measure is taken; no plane through the point, the old measure.
 */
const SW_PLANE_REACH_CM = 8.5;
const swPlaneMemo = new WeakMap();
function swPlanes(fit) {
  let m = swPlaneMemo.get(fit);
  if (m) return m;
  const ap = fit.armPath; const tRoot = ap.tStart;
  const t0 = tRoot - 8; const t1 = Math.max(tRoot + 30, (ap.L1 || 30) + 6); const dt = 0.25;
  const ts = []; const C = []; const T = [];
  for (let t = t0; t <= t1 + 1e-9; t += dt) { const f = swFrame(fit, t, tRoot); ts.push(t); C.push(f.c); T.push(f.T); }
  m = { ts, C, T };
  swPlaneMemo.set(fit, m);
  return m;
}
function swSeamTOld(fit, p) {
  const ap = fit.armPath;
  const rel = [Math.abs(p[0]) - ap.shoulder[0], p[1] - ap.shoulder[1], p[2] - ap.shoulder[2]];
  const t = rel[0] * ap.d1[0] + rel[1] * ap.d1[1] + rel[2] * ap.d1[2];
  return t >= 0 ? t : -(rel[0] * ap.d0[0] + rel[1] * ap.d0[1] + rel[2] * ap.d0[2]);
}
function swSeamT(fit, p) {
  const P = swPlanes(fit); const q = [Math.abs(p[0]), p[1], p[2]];
  const g = (k) => (q[0] - P.C[k][0]) * P.T[k][0] + (q[1] - P.C[k][1]) * P.T[k][1] + (q[2] - P.C[k][2]) * P.T[k][2];
  const old = swSeamTOld(fit, p);
  let best = null; let gPrev = g(0);
  for (let k = 1; k < P.ts.length; k++) {
    const gk = g(k);
    if ((gPrev > 0) !== (gk > 0)) {
      const u = gPrev / (gPrev - gk);
      const t = P.ts[k - 1] + (P.ts[k] - P.ts[k - 1]) * u;
      // only a plane that passes through the point near the arm (the cap's own reach round it): a
      // point out on the chest or the back meets some far plane at any t
      const c = [0, 1, 2].map((o) => P.C[k - 1][o] + (P.C[k][o] - P.C[k - 1][o]) * u);
      if (Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) > SW_PLANE_REACH_CM * fit.s) { gPrev = gk; continue; }
      // a crossing from in front of the plane to behind it (the regular, outer side) is preferred
      const regular = gPrev > 0;
      const score = Math.abs(t - old) + (regular ? 0 : 6);
      if (!best || score < best.score) best = { t, score };
    }
    gPrev = gk;
  }
  return best ? best.t : old;
}
/** How much fuller than the sample's the arm is at its root (0 the sample's and slimmer, 1 from about UK 14). */
const swFuller = (fit) => smooth01((fit.armAt(0).a / fit.s - SW_FULLER_ARM_CM) / 0.6);
/**
 * (SH2) Which side of the crew top's armhole seam a point is on (cm-like, > 0 on the cap's side):
 * over the top of the shoulder the seam is the plane tSeam across the arm root; round the front and
 * back of the arm it runs down the crease where the arm meets the trunk (nearer the arm's surface
 * than the trunk's) to the underarm. Smooth, so the bodice's cut edge and the cap's rise from under
 * it to over it follow one clean curve.
 */
function swSeamSide(fit, F, tSeam, p, tJ, under = 0) {
  const ts = swSeamT(fit, p);
  // (below the sleeve join nothing is the cap's: the arm hangs against the side seam there)
  const b1 = Math.min(ts - tSeam, tJ + 0.5 - ts);
  // (SHA) over the top of the shoulder the seam is the plane across the root; round the front and
  // back it runs down the crease. Which of the two holds is read from the surface itself (its
  // normal turning from up to sideways), not from the height over the arm's axis: with the arm
  // hanging every point round the cap was at about the axis' height, the two were mixed half and
  // half all round, and the seam wandered (the stepped crescent and the notch at its foot)
  // (only near the arm: the top of the bust faces up too)
  const n = F.grad(p);
  const pr = F.parts(p);
  const b2 = 0.5 * (pr.trunk - pr.arm) - under;
  const wTop = smooth01((n[1] - 0.2) / 0.45) * smooth01((b2 + 4) / 2);
  const side = wTop >= 1 ? b1 : wTop * b1 + (1 - wTop) * Math.min(b1, b2);
  // (on a fuller arm the crease runs nearly level over the chest and the back before it turns down: the cap ran out
  // along it as a pointed wing. There the seam falls from the shoulder in one line, as a set-in sleeve's does)
  const wide = swFuller(fit);
  return wide > 0 ? lerp(side, -roundMax(-side, (SW_FULLER_SEAM + 0.05 * smooth01((fit.armAt(0).a / fit.s - 5.8) / 1.2)) * fit.armPath.shoulder[0] + under - Math.abs(p[0]), 2), wide) : side;
}
/** The first r along c + dir r where the field reaches e; else the r of its closest approach (hit false). */
function swAlong(F, c, dir, e, rMax) {
  const at = (r) => F.G([c[0] + dir[0] * r, c[1] + dir[1] * r, c[2] + dir[2] * r]) - e;
  let prev = 0; let gPrev = at(0); let best = 0; let gBest = gPrev;
  if (gPrev >= 0) return { r: 0, hit: true };
  const step = 0.35;
  for (let r = step; r <= rMax + 1e-9; r += step) {
    const g = at(r);
    if (g >= 0) {
      let lo = prev; let hi = r;
      for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (at(m) >= 0) hi = m; else lo = m; }
      return { r: (lo + hi) / 2, hit: true };
    }
    if (g > gBest) { gBest = g; best = r; }
    prev = r; gPrev = g;
  }
  return { r: best, hit: false, g: gBest };
}

/**
 * (UA) The crew top's bodice projected onto the shoulder field, but below the armpit onto the trunk
 * alone: there the field joins the trunk and the hanging arm with no fillet (a sharp crease), and
 * the bodice's rows, put one by one onto the nearer of the two, folded across it (a vertex on the
 * arm, its neighbour on the trunk): cut along the armhole those folds stood as the shards and the
 * stepped flap at the back underarm and the gash at the front. The arm is the cap's; the bodice
 * keeps to the trunk there and its armhole cut (swSeamSide) runs where the arm meets it.
 */
const SW_TRUNK_FROM_CM = 1.0; // (UA) the bodice keeps to the trunk alone from this far above the armpit down
const SW_TRUNK_BAND_CM = 2.5; // (UA) ... easing in over this band above it
// (RB) the arm's posed angle from the body (degrees) over which the underarm repairs made for the
// stage's A-pose come in: none at or below the first (the editorial pose, 9 degrees), in full from
// the second (the stage's 30, the side-lacing close-up's 26 and 45), on a smooth ramp between
const SW_STAGE_GATE_DEG = [12, 22];
// (CU2 repair 2) in the A-pose the wrap below the armpit eases back into the drafted bodice over
// this much more (cm), 6 cm in all (2.5 cm with the arm hanging close, as before)
const SW_STAGE_BAND_CM = 3.5;
// (CU3 repair 1) with a sleeve zipped on, in the A-pose, the bodice's side under the arm reaches out
// to the sleeve (buildBodice): over this band below the armpit (cm), starting this far under it, by
// this share of its distance past this much off the arm's skin
const SW_REACH_CM = 6; const SW_REACH_TOP_CM = 0.3; const SW_REACH_K = 0.9; const SW_REACH_OFF_CM = 0.6;
/**
 * (RB) How far the arm hangs out from the body, as the weight (0-1) of the A-pose underarm repairs.
 * With the arm 30 degrees out the bodice under it keeps to the trunk (swProjectBodice); with the
 * arm hanging close (the editorial 9 degrees) the trunk-only bodice stood out past the arm, and its
 * side line bulged into the sleeve's inner edge with a corner a few cm below the armpit (a V-kink
 * in the card pose (9°), a dark tick on Pearl): there the shoulder field's own surface (the arm and
 * the trunk joined) gives the straight side line into the sleeve, as before the close-up round.
 */
export function swStageGate(fit) {
  const d1 = fit && fit.armPath && fit.armPath.d1;
  if (!d1) return 1;
  const deg = (Math.asin(clamp(Math.abs(d1[0]), 0, 1)) * 180) / Math.PI;
  return smooth01((deg - SW_STAGE_GATE_DEG[0]) / (SW_STAGE_GATE_DEG[1] - SW_STAGE_GATE_DEG[0]));
}
/**
 * (CU4 BK) The crew top's back between the armpit and the bust, with the arm hanging close (the
 * editorial 9 degree pose). Drafted ring by ring at the trunk's girth plus the ease, the back took
 * the trunk's own profile: nearly straight down from under the arm, then out over the bust row (the
 * trunk's girth and the bust ease both peak there) and sharply in towards the waist. From a back
 * three-quarter view (yaw 145 / 215) that read as a pinch under the arm and a bump a hand lower: a
 * step in the side line next to the arm. Each back column's radius is faired down its height (a few
 * passes towards the chord of its neighbours, the end rows held), so the line runs from the armpit
 * over the bust row to the waist as one curve, like a fitted top's: the bump eases in by up to
 * 0.25 cm (the cloth stays a centimetre off the trunk), the shallow part under the arm eases out.
 * Front columns (and the side under the arm) are untouched, so front views do not move; in the
 * stage's A-pose (swStageGate) nothing changes either.
 */
const SW_FAIR_TOP_CM = 0.5; const SW_FAIR_BELOW_BUST_CM = 4; const SW_FAIR_ITERS = 10; const SW_FAIR_STEP = 0.5;
const SW_FAIR_BACK = [0.05, 0.35]; // the back share of a column's direction (-z / r) over which the fairing comes in
function swFairBack(ys, radii, rowsW, cols, fit) {
  const g = 1 - swStageGate(fit);
  if (!(g > 0)) return;
  const yTop = fit.armpitY + SW_FAIR_TOP_CM * fit.s; const yBot = fit.bustY - SW_FAIR_BELOW_BUST_CM * fit.s;
  const I = [];
  for (let i = 0; i < ys.length; i++) if (ys[i] <= yTop + 1e-6 && ys[i] >= yBot - 1e-6) I.push(i);
  if (I.length < 3) return;
  const yy = I.map((i) => ys[i]); const n = I.length;
  for (let j = 0; j < cols; j++) {
    const r0 = rowsW[I[0]]; const back = -r0[3 * j + 2] / (Math.hypot(r0[3 * j], r0[3 * j + 2]) || 1);
    const w = g * smooth01((back - SW_FAIR_BACK[0]) / (SW_FAIR_BACK[1] - SW_FAIR_BACK[0]));
    if (!(w > 0)) continue;
    const rIn = I.map((i) => radii[i][j]); const r = rIn.slice();
    for (let it = 0; it < SW_FAIR_ITERS; it++) {
      const nr = r.slice();
      for (let k = 1; k < n - 1; k++) {
        const t = (yy[k] - yy[k - 1]) / (yy[k + 1] - yy[k - 1]);
        nr[k] = r[k] + (r[k - 1] + (r[k + 1] - r[k - 1]) * t - r[k]) * SW_FAIR_STEP;
      }
      for (let k = 1; k < n - 1; k++) r[k] = nr[k];
    }
    for (let k = 1; k < n - 1; k++) {
      if (!(rIn[k] > 0)) continue;
      const rn = rIn[k] + (r[k] - rIn[k]) * w; const sc = rn / rIn[k]; const row = rowsW[I[k]];
      row[3 * j] *= sc; row[3 * j + 2] *= sc; radii[I[k]][j] = rn;
    }
  }
}
/** (CU3) The distance the bodice is laid on at p (swProjectBodice's blend of the joined field and the trunk). */
function swBodiceG(F, fit, p, gate = 1) {
  if (!(gate > 0)) return F.G(p);
  const yT = fit.armpitY + SW_TRUNK_FROM_CM * fit.s;
  const w = gate * (1 - smooth01((p[1] - yT) / (SW_TRUNK_BAND_CM * fit.s)));
  if (!(w > 0)) return F.G(p);
  if (w >= 1) return F.trunk(p);
  const r = F.gTrunk(p); return lerp(r.g, r.trunk, w);
}
function swProjectBodice(F, fit, p, e, gate = 1) {
  if (!(gate > 0)) return F.project(p, e);
  const yT = fit.armpitY + SW_TRUNK_FROM_CM * fit.s;
  const wOf = (q) => gate * (1 - smooth01((q[1] - yT) / (SW_TRUNK_BAND_CM * fit.s)));
  if (!(wOf(p) > 0) && p[1] > yT + SW_TRUNK_BAND_CM * fit.s + 2.5) return F.project(p, e);
  // (CU) the same blend with one trunk evaluation per call (it ran the trunk twice and the arm when unused)
  const Gb = (q) => { const w = wOf(q); if (w >= 1) return F.trunk(q); const r = F.gTrunk(q); return lerp(r.g, r.trunk, w); };
  let q = [p[0], p[1], p[2]]; const H = 0.04;
  for (let it = 0; it < 10; it++) {
    const g0 = Gb(q); const d = g0 - e; if (Math.abs(d) < 0.004) break;
    const gx = (Gb([q[0] + H, q[1], q[2]]) - g0) / H; const gy = (Gb([q[0], q[1] + H, q[2]]) - g0) / H; const gz = (Gb([q[0], q[1], q[2] + H]) - g0) / H;
    const l = Math.hypot(gx, gy, gz) || 1; const st = clamp(d / Math.max(0.3, l), -2, 2);
    q = [q[0] - (gx / l) * st, q[1] - (gy / l) * st, q[2] - (gz / l) * st];
  }
  return q;
}

/**
 * (CU3) The field the crew top's cap is laid on: the shoulder field, but below the armpit, with the
 * arm out (the stage's A-pose, swStageGate), the arm alone (blended in over the same band as the
 * bodice's trunk-only wrap, swProjectBodice). Round 1 laid the bodice under the arm onto the trunk
 * alone, so its armhole edge ends in the crease, on the arm's skin; the cap, still wrapped onto the
 * joined field, bridged the crease at its corner, 0.6 cm off both the arm and the trunk, and from a
 * front three-quarter view the arm's skin in the crease showed between the two edges (a dark wedge
 * on Pearl beside the cap or the zipped sleeve). On the arm alone the cap runs down into the crease
 * like a set-in sleeve and passes under the bodice (its cut at SW_CAP_IN_CM off the trunk, under the
 * bodice's SW_BODICE_CM): the bodice on the trunk, the cap on the arm, lapped, no skin between.
 * With the arm hanging close (gate 0) it is the shoulder field itself.
 */
function swCapField(F, fit, gate) {
  const yT = fit.armpitY + SW_TRUNK_FROM_CM * fit.s; const band = SW_TRUNK_BAND_CM * fit.s;
  const wAt = (q) => (gate > 0 ? gate * (1 - smooth01((q[1] - yT) / band)) : 0);
  const H = 0.04;
  const make = (G) => {
    const grad = (p, g0 = G(p)) => {
      const gx = (G([p[0] + H, p[1], p[2]]) - g0) / H; const gy = (G([p[0], p[1] + H, p[2]]) - g0) / H; const gz = (G([p[0], p[1], p[2] + H]) - g0) / H;
      const l = Math.hypot(gx, gy, gz) || 1;
      return [gx / l, gy / l, gz / l, l];
    };
    const project = (p, e = 0, iters = 8) => {
      let q = [p[0], p[1], p[2]];
      for (let it = 0; it < iters; it++) {
        const g0 = G(q) - e; if (Math.abs(g0) < 0.004) break;
        const n = grad(q, g0 + e); const st = clamp(g0 / Math.max(0.3, n[3]), -2, 2);
        q = [q[0] - n[0] * st, q[1] - n[1] * st, q[2] - n[2] * st];
      }
      return q;
    };
    return { ...F, G, grad, project };
  };
  const blend = (q, w) => { if (!(w > 0)) return F.G(q); const a = F.parts(q).arm; return w >= 1 ? a : lerp(F.G(q), a, w); };
  // (a ray keeps one weight all along it, read where it would meet the arm's own section: weighted
  // point by point, a ray from the arm's axis up to the chest crossed the band and met the arm alone
  // there, short of the seam it used to run on to and be held at, and the seam above moved with it)
  const memo = new Map();
  const withW = (w) => {
    if (!(w > 0)) return F;
    const k = Math.round(w * 200); let f = memo.get(k);
    if (!f) { const wk = k / 200; f = make((q) => blend(q, wk)); memo.set(k, f); }
    return f;
  };
  // point by point (each test at the vertex itself: the cull of turned triangles, the normals)
  const local = gate > 0 ? make((q) => blend(q, wAt(q))) : F;
  return { wAt, withW, local };
}

/**
 * (UB, grafted at CU) The cap's v (cm) measured down each column's own cloth from the zip (vJoin there),
 * so the crepe keeps its scale where the rows fan out round the turn of the shoulder (spaced by the arm
 * parameter, the grain stretched into a dark streak across the cap in side views). Run on the cap's
 * final positions, after UA's column and hold smoothing.
 */
function arcLengthV(part, vJoin) {
  const { rows, cols } = part.grid; const C1 = cols + 1;
  const P = part.positions; const U = part.uvs;
  for (let j = 0; j <= cols; j++) {
    let v = vJoin;
    for (let i = rows - 1; i >= 0; i--) {
      const a = i * C1 + j;
      if (i < rows - 1) { const b = (i + 1) * C1 + j; v += Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]); }
      U[2 * a + 1] = v;
    }
  }
}

/** bodice: waist -> shoulders with the neckline cut, cap sleeves to the sleeve join, side lacing. */
function buildBodice(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const rb = adj.render || {};
  // planned rings: the fabric (fixed by the draft) plus the lacing gaps the adjuster sets
  const bustC = num(rb.bust, num(s3.bustCirc, 100) - 5);
  const waistC = num(rb.waist, num(s3.waistCirc, 82) - 5);
  const gapB0 = num(rb.gapBust, 2.5); const gapW0 = num(rb.gapWaist, 2.5);
  const closedB = num(rb.closedBust, bustC - 2 * gapB0); const closedW = num(rb.closedWaist, waistC - 2 * gapW0);
  // luxe display: the side lacing is drawn closed and concealed (a finished, fitted bodice)
  const LUX = !!ctx.luxe;
  const maxGap = num(rb.maxGap, num(s3.lacingGapMaxCm, 5));
  const J = num(s3.sleeveJoinCirc, 37);
  const capCm = num(s3.capSleeveCm, 10);
  const DZ = s3.design && typeof s3.design === 'object' && s3.design.kind === 'bodice' ? s3.design : null;
  // a bodice with no cap (sleeveless, armlets) still has its sleeve join 10 cm below the shoulder point
  const tJ = sleeveJoinT(fit, DZ && !(capCm > 0) ? 10 : capCm);
  const neck = DZ ? designNeck(fit, DZ.neck || {}, DZ.asym || {}, { depthCm: s3.necklineDepthCm, widthCm: s3.necklineWidthCm }) : necklineFn(fit, s3);
  const cols = BODICE_COLS;
  const bctx = ringCtx(cols, SEAM_BACK);
  const hasLower = !!ctx.lowerWaist;
  // ---- design (shape3d.design): hem, drape, bare shoulders, armlets ----
  const CL = clothCtx(draft, DZ); const DR = drapeOf(CL.drape); const SOFT = !!DZ || CL.shop;
  const HEM = DZ ? hemLength({ base: num(DZ.lengthCm, 0), hem: DZ.hem, asym: DZ.asym, lengthsCm: s3.lengthsCm }) : null;
  const hemYAt = HEM ? (a) => fit.waistY - HEM.lenAt(a) : null;
  const shoulderStyle = DZ ? String((DZ.shoulder && DZ.shoulder.style) || 'cap') : 'cap';
  // which shoulders carry no cap: x > 0 is the wearer's left (mesh-cuts.js)
  const bare = { 1: false, '-1': false };
  // a set shoulder with no sleeve zipped on is a clean sleeveless armhole: cap height 0, never a dome
  const setBare = !!DZ && (shoulderStyle === 'set' || s3.detachable) && !ctx.hasSleeves && !DZ.armlets;
  if (DZ && (shoulderStyle === 'none' || setBare || neck.topEdge === 'halter' || neck.topEdge === 'strapless')) { bare[1] = true; bare[-1] = true; }
  if (DZ && neck.topEdge === 'one-shoulder') bare[sideSign(neck.bareSide)] = true;
  const armlet = { 1: !!(DZ && DZ.armlets) && bare[1], '-1': !!(DZ && DZ.armlets) && bare[-1] };
  // sleeveless with the shoulder kept (shoulder none, halter): the armhole is cut in
  // (1B: the underarm scoop is kept in every display: luxe no longer drops it under a strapless edge)
  const cutIn = DZ && (shoulderStyle === 'none' || setBare || neck.topEdge === 'halter');
  // (luxe display: a short lap, so the bodice's edge meets the skirt as a waist seam, not a ledge)
  // (round 3: luxe, a level waist-length bodice over a lower piece laps 1.4 cm further down, so
  // luxeWaistJoin can lay it onto the lower piece and tuck its hem under: one cloth, no seam)
  const seamless = !!ctx.luxe && hasLower && !!HEM && HEM.max < 3;
  const seamDrop = seamless ? 1.4 : 0;
  const yBot = HEM ? fit.waistY - HEM.max - 0.8 - seamDrop : fit.waistY - (hasLower ? (ctx.luxe ? 1.1 : BODICE_LAP_CM) : 0.5);
  const yTop = fit.torsoTopY - 0.2;
  // the lacing runs from the waist to just above the bust line, below the
  // armhole and clear of the arm hanging beside it
  const lacingTop = clamp(fit.bustY + 2.4, fit.armpitY - 7, fit.armpitY - 2);
  // offsets: from the planned girths at waist and bust, fitted (0.7 cm) over the shoulders
  const gW = fit.torsoGirthAt(fit.waistY); const gB = fit.torsoGirthAt(fit.bustY);
  const eW = Math.max(GAP, (waistC - gW) / TAU); const eB = Math.max(GAP, (bustC - gB) / TAU);
  const eTop = 0.7 + (DZ && DZ.ease ? num(DZ.ease.armholeDropCm, 0) * 0.5 : 0);
  // below the waist (designed hip, tunic and mini lengths, long backs): the cloth follows
  // the body to the hip with the design's hip ease, then hangs from the hip over the legs
  const gHip = fit.girthAt(fit.hipY);
  const hipC = gHip + (DZ && DZ.ease ? num(DZ.ease.hipCm, 6) : 6) + TAU * GAP;
  const eHip = Math.max(GAP, (hipC - gHip) / TAU);
  const flare = DZ ? clamp(num(DZ.flare, 1), 0.8, 1.5) : 1;
  // (above the waist the drafted waist ring already carries the flare; below it the hem
  // widens to flare x the hip, as the drafted hem circumference does)
  const flareAt = (y) => (flare === 1 || !HEM || y >= fit.waistY ? 1 : 1 + (flare - 1) * smooth01((fit.waistY - y) / Math.max(4, fit.waistY - yBot)));
  // bodycon below the hip keeps following the body (and the lower piece under it), so its hem
  // never stands off as a shelf; other fits hang from the hip
  const hugBelow = !!DZ && !!DZ.ease && num(DZ.ease.hipCm, 6) <= 4;
  const circBelow = (y, g) => {
    if (y >= fit.hipY) return g + TAU * lerp(eW, eHip, smooth01((fit.waistY - y) / Math.max(1, fit.waistY - fit.hipY)));
    if (hugBelow) return g + TAU * Math.max(GAP, eHip * 0.8);
    return Math.max(hipC, g + TAU * GAP);
  };
  const offsetAt = (y) => {
    if (y <= fit.waistY) return eW;
    if (y <= fit.bustY) return lerp(eW, eB, smooth01((y - fit.waistY) / (fit.bustY - fit.waistY)));
    return lerp(eB, eTop, smooth01((y - fit.bustY) / Math.max(1, fit.armpitY + 4 - fit.bustY)));
  };
  // rows: finer above the armpit where the shoulders turn
  // (evenly spaced between the key heights, so no two rows nearly coincide:
  // a near-duplicate row at the bust apex shaded as a crease)
  const ys = [yBot];
  const keysY = [...(HEM ? [fit.crotchY, fit.hipY] : []), fit.waistY, fit.bustY, fit.armpitY].filter((y) => y > yBot + 0.3 && y < yTop - 0.3);
  const stops = [...keysY, yTop];
  for (const yk of stops) {
    const y0 = ys[ys.length - 1];
    const step = y0 >= fit.armpitY - 1e-6 ? 0.5 : 1.0;
    const k = Math.max(1, Math.round((yk - y0) / step));
    for (let q = 1; q <= k; q++) ys.push(q === k ? yk : y0 + ((yk - y0) * q) / k);
  }
  const rowsW = []; const radii = []; const extra = [];
  const luxeHug = !!ctx.luxe && !!DZ && !!DZ.ease && num(DZ.ease.hipCm, 6) <= 4;
  // designed drape: crisp holds an even, smooth ring off the body below the bust; fluid
  // falls closer and takes up the cloth in soft folds below the waist
  const boxy = DZ && DZ.ease ? num(DZ.ease.boxiness, 0) : 0;
  const tailWaves = SOFT && DR.name === 'fluid' ? foldWaves(bctx, 12, 'skirt', 0.3) : null;
  for (const y of ys) {
    const below = HEM && y < fit.waistY - 1e-6;
    // the torso to the crotch; below it both legs together (a long back hangs over them)
    const poly = below && y < fit.crotchY ? fit.polyAt(y) : fit.torsoPolyAt(y);
    const body = bodyRays(poly, bctx);
    const g = body ? body.P0 : 0;
    const circ = below ? circBelow(y, g) * flareAt(y) : (g + TAU * offsetAt(y)) * flareAt(y);
    let target = Math.abs(y - fit.waistY) < 1e-6 ? waistC * flareAt(y) : Math.abs(y - fit.bustY) < 1e-6 ? bustC : circ;
    // (looks round 2) luxe display, bodycon: the bodice is sculpted to the body (a corset's nip at
    // the waist, close over the bust, the top edge lying on the skin), never wider than drafted
    if (luxeHug && body) {
      const hugOff = y <= fit.waistY ? 0.3 : y <= fit.bustY ? lerp(0.3, 0.45, smooth01((y - fit.waistY) / (fit.bustY - fit.waistY))) : lerp(0.45, 0.35, smooth01((y - fit.bustY) / Math.max(1, fit.armpitY - fit.bustY)));
      target = Math.min(target, g + TAU * hugOff);
    }
    let sol;
    if (!DZ) sol = solveRing({ ctx: bctx, body, blend: 0, asp: 0.75, circ: target });
    else {
      const under = smooth01((fit.bustY - y) / 6);
      const blend = clamp((boxy * 0.8 + Math.max(0, DR.blend)) * smooth01((fit.armpitY - y) / 8) + (below && !hugBelow ? 0.25 * smooth01((fit.hipY - y) / 10) : 0), 0, 1);
      const tail = below ? smooth01((fit.waistY - y) / 12) : 0;
      sol = tailWaves && tail > 0
        ? solveRing({ ctx: bctx, body, blend: Math.max(blend, 0.35 * tail), asp: 0.75, circ: target, cBase: Math.max(g + TAU * GAP + 2, target * (1 - DR.absorb * 0.4 * tail)), waves: tailWaves })
        : solveRing({ ctx: bctx, body, blend: blend * (DR.name === 'crisp' ? 1 : under), asp: DR.name === 'crisp' ? 0.82 : 0.75, circ: target });
    }
    const xy = sol.xy;
    // worn over a skirt / shorts: the bodice hem sits outside their waistband
    if (hasLower && y <= fit.waistY + 1.2) {
      for (let j = 0; j < cols; j++) {
        const th = Math.atan2(xy[2 * j + 1], xy[2 * j]); // where this point of the ring really is
        // at and above the waist the bodice's own waist goes round the waistband's top edge; below
        // it, where it only laps over the waistband, the waistband's whole surface counts
        const lap = y < fit.waistY - 1e-6;
        // (far below the waist, on a long designed back, only the lower piece's surface counts)
        const nearWaist = !DZ || y > fit.waistY - BODICE_LAP_CM - 1;
        const under = Math.max(nearWaist ? ctx.lowerWaist(th) : 0, lap && ctx.lowerAt ? ctx.lowerAt(th, y) : 0);
        // just clear of it, not a waistband's width out: from 0.2 cm at the waist to 0.5 cm at the
        // hem, over what a 16-bit depth buffer resolves at the camera's distance (about 0.14 cm)
        const rl = under > 0 ? under + 0.2 + 0.3 * clamp((fit.waistY - y) / BODICE_LAP_CM, 0, 1) : 0;
        const rr = Math.hypot(xy[2 * j], xy[2 * j + 1]) || 1;
        if (rr < rl) { xy[2 * j] *= rl / rr; xy[2 * j + 1] *= rl / rr; }
      }
    }
    const P = closedPerim(xy, cols);
    // girth the body takes beyond the planned ring (below the waist, where the bodice only
    // laps over the lower waistband to hide the join, the waist's: that lap is not a fit)
    extra.push(y < fit.waistY - 1e-6 && hasLower ? -1 : Math.max(0, P - target));
    const rad = new Float64Array(cols);
    for (let j = 0; j < cols; j++) rad[j] = Math.hypot(xy[2 * j], xy[2 * j + 1]);
    radii.push(rad);
    rowsW.push(ringToWorldVertical(xy, cols, y));
  }
  // A zip-on crown in a contrasting colour needs the same continuous shoulder
  // surface as the crew cap. Keep the bare armhole when the sleeve comes off.
  const wrapCrown = shoulderStyle === 'cap' || (s3.detachable && ctx.hasSleeves && shoulderStyle === 'set');
  const SWF = PROOF_CUT && DZ && wrapCrown && fit.armPath && fit.profile && fit.profile.shoulderField;
  if (SWF) swFairBack(ys, radii, rowsW, cols, fit);
  // a bare armhole: the figure's skin is drawn with a fillet where the arm grows out of the trunk, and
  // cloth taken from the trunk alone lay under it at the front and back of the shoulder. It goes out to
  // BARE_CLEAR_CM over that same surface (level with where it was, so the rows stay rows)
  const SKIN = PROOF_CUT && cutIn && !SWF && fit.armPath && fit.profile && fit.profile.shoulderField;
  if (SKIN) {
   const armDown = fit.armPath.d1[1] < -0.95;
   const moves = ys.map(() => new Float64Array(cols));
   for (let i = 0; i < ys.length; i++) {
    // (with the arm hanging, not at the foot of the hole: there the arm lies over the cloth, never the cloth over the arm)
    const down = armDown ? 3.2 * fit.s : 0;
    const w = smooth01((ys[i] - fit.armpitY + 3 * fit.s - down) / (3 * fit.s)); if (!(w > 0)) continue;
    const wIn = smooth01((ys[i] - fit.armpitY - 1 * fit.s) / (3 * fit.s)); // (and in to it over the shoulder, above the ease)
    const row = rowsW[i]; const out = moves[i];
    for (let j = 0; j < cols; j++) {
      const x = row[3 * j]; const y = row[3 * j + 1]; const z = row[3 * j + 2];
      const wx = smooth01((Math.abs(x) - 5 * fit.s) / (4 * fit.s)); if (!(wx > 0) || !bare[x >= 0 ? 1 : -1]) continue;
      const r = Math.hypot(x, z); const at = (dr) => { const k = 1 + dr / r; return SKIN.G([x * k, y, z * k]) - BARE_CLEAR_CM; };
      const g0 = at(0); let dr = 0;
      if (g0 < -0.02) {
        let lo = 0; let hi = 0; while (hi < BARE_PUSH_CM && at(hi) < 0) { lo = hi; hi = Math.min(BARE_PUSH_CM, hi + 0.25); }
        for (let it = 0; it < 8; it++) { const q = (lo + hi) / 2; if (at(q) < 0) lo = q; else hi = q; }
        dr = hi < BARE_PUSH_CM - 0.01 ? hi * w : NaN; // (NaN: level with the arm, no way out: inside the hole)
      } else if (g0 > 0.02 && wIn > 0) {
        let lo = 0; let hi = 0; while (hi > -BARE_PUSH_CM && at(hi) > 0) { lo = hi; hi = Math.max(-BARE_PUSH_CM, hi - 0.25); }
        for (let it = 0; it < 8; it++) { const q = (lo + hi) / 2; if (at(q) > 0) lo = q; else hi = q; }
        dr = lo * wIn;
      }
      out[j] = wx * dr;
    }
    // a point level with the arm goes out as far as its nearest neighbours do, so the hole is cut in an even cloth
    const raw = out.slice(); const has = raw.some((v) => Number.isFinite(v));
    for (let j = 0; j < cols; j++) if (Number.isNaN(raw[j])) {
      let a = 1; let b = 1; while (has && Number.isNaN(raw[(j - a + cols * 2) % cols])) a++; while (has && Number.isNaN(raw[(j + b) % cols])) b++;
      out[j] = has ? lerp(raw[(j - a + cols * 2) % cols], raw[(j + b) % cols], a / (a + b)) : 0;
    }
   }
   // (evened out along the rows and across them: no stray point stands out of the edge)
   for (let it = 0; it < 3; it++) {
    const m0 = moves.map((m) => m.slice());
    for (let i = 0; i < ys.length; i++) for (let j = 0; j < cols; j++) {
      const u = m0[Math.min(ys.length - 1, i + 1)][j]; const d = m0[Math.max(0, i - 1)][j];
      moves[i][j] = (4 * m0[i][j] + m0[i][(j + 1) % cols] + m0[i][(j - 1 + cols) % cols] + u + d) / 8;
    }
   }
   for (let i = 0; i < ys.length; i++) for (let j = 0; j < cols; j++) {
    if (!moves[i][j]) continue;
    const row = rowsW[i]; const k = 1 + moves[i][j] / Math.hypot(row[3 * j], row[3 * j + 2]); row[3 * j] *= k; row[3 * j + 2] *= k; radii[i][j] *= k;
   }
  }
  const iWaist = ys.findIndex((y) => y >= fit.waistY - 1e-6);
  for (let i = 0; i < extra.length; i++) if (extra[i] < 0) extra[i] = iWaist >= 0 ? extra[iWaist] : 0;
  const bodiceR = ringStack(ys, radii, cols, SEAM_BACK);
  // where the arm hangs against the side, the lacing tucks under it (hidden, never through it)
  const armClear = typeof fit.armClear === 'function' ? fit.armClear : () => Infinity;
  // distance along each ring from the nearest side seam (true arc length), for the lacing gaps
  const sideCols = [cols / 4, (3 * cols) / 4];
  const arcs = rowsW.map((row) => {
    const xy = new Float64Array(2 * cols);
    for (let j = 0; j < cols; j++) { xy[2 * j] = row[3 * j]; xy[2 * j + 1] = row[3 * j + 2]; }
    const sA = ringArc(xy, cols); const P = sA[cols];
    const out = new Float64Array(cols);
    for (let j = 0; j < cols; j++) {
      let best = Infinity;
      for (const c of sideCols) { const d = Math.abs(sA[j] - sA[c]); best = Math.min(best, d, P - d); }
      out[j] = best;
    }
    return out;
  });
  const arcStack = ringStack(ys, arcs, cols, SEAM_BACK);

  // ---- lacing gaps at both side seams: what the adjuster sets, plus whatever
  // the body takes beyond it (the fabric never grows; the lacing gapes) ----
  const taperAt = (y) => smooth01((lacingTop - y) / 2.2);
  // a designed crop laces from just above its side hems (the drafter keeps 6 cm or more)
  const lacingBot = HEM ? Math.max(Math.max(hemYAt(0), hemYAt(Math.PI)) + 0.6, Math.min(fit.waistY - 0.5, lacingTop - 6)) : yBot;
  const needSide = ys.map((y, i) => {
    if (y > lacingTop || y < lacingBot - 1) return 0;
    const t = clamp((y - fit.waistY) / Math.max(1, fit.bustY - fit.waistY), 0, 1);
    return (lerp(gapW0, gapB0, t) + extra[i] / 2) * taperAt(y);
  });
  // never narrower than needed anywhere, and changing gently up the side (the
  // cord can't make a sudden notch): a gap ramps by at most 0.8 cm per cm
  const gapSideRow = ys.map((y, i) => {
    if (needSide[i] <= 0 && (y > lacingTop || y < lacingBot - 1)) return 0;
    let g = needSide[i];
    for (let j = 0; j < ys.length; j++) g = Math.max(g, needSide[j] - 0.8 * Math.abs(ys[j] - y));
    return g * (y > lacingTop - 2.2 ? taperAt(y) : 1);
  });
  const gapHalfAt = (y) => {
    if (LUX || y > lacingTop || y < lacingBot - 1) return -1;
    if (y <= ys[0]) return gapSideRow[0] / 2;
    let i = 0;
    while (i < ys.length - 2 && ys[i + 1] < y) i++;
    const t = clamp((y - ys[i]) / Math.max(1e-6, ys[i + 1] - ys[i]), 0, 1);
    return lerp(gapSideRow[i], gapSideRow[i + 1], t) / 2;
  };
  const sideArc = (x, y, z) => arcStack(clamp(y, ys[0], ys[ys.length - 1]), Math.atan2(z, x));
  // angle on a ring at height y whose arc from the side seam `sideTh` is `arc` (towards +/- dir)
  const thAtArc = (y, sideTh, dir, arc) => {
    let lo = 0; let hi = 1.2;
    for (let it = 0; it < 30; it++) { const mid = (lo + hi) / 2; if (arcStack(y, sideTh + dir * mid) < arc) lo = mid; else hi = mid; }
    return sideTh + dir * (lo + hi) / 2;
  };
  const ringRows = [];
  ys.forEach((y, i) => {
    if (Math.abs(y - fit.waistY) < 1e-6) ringRows.push({ d: 0, circ: waistC + extra[i], draftCirc: num(s3.waistCirc, 82), fabricCirc: closedW, gapHalf: Math.max(0, gapHalfAt(y)), part: 'bodice-surface', row: i, cols, name: 'waist' });
    if (Math.abs(y - fit.bustY) < 1e-6) ringRows.push({ d: fit.bustY - fit.waistY, circ: bustC + extra[i], draftCirc: num(s3.bustCirc, 100), fabricCirc: closedB, gapHalf: Math.max(0, gapHalfAt(y)), part: 'bodice-surface', row: i, cols, name: 'bust' });
  });
  const vRows = ys.map((y) => y - fit.waistY);
  // (SH2) the capsule crew top: the bodice over the shoulder and round the armhole shrink-wrapped
  // onto the shoulder field (the cap, below, is wrapped onto the same field)
  const SWR = SWF ? fit.profile.shoulderRound : null;
  const swRelax = [];
  const swGate = SWF ? swStageGate(fit) : 1;
  if (SWF && SWR) {
    // (CU2 repair 2) Below the armpit the wrap eases back into the drafted bodice (its ease off the
    // trunk 1.2 cm where the wrap leaves it 0.42). With the arm 30 degrees out the bodice there keeps to
    // the trunk alone (swProjectBodice), and eased back over 2.5 cm (and the relax passes below pulling
    // the eased rows on to the trunk all the same) its side line ran in under the armhole and turned
    // back out at a corner 3 cm below it: a V-kink in Pieces apart, where the figure steps out. In the
    // A-pose the band is 6 cm (the drafted side narrowing to the waist meets it in one smooth line),
    // and the relax passes keep each row's own ease (below)
    const band = (2.5 + SW_STAGE_BAND_CM * swGate) * fit.s;
    for (let i = 0; i < rowsW.length; i++) {
      const y = ys[i];
      const wy = smooth01((y - (fit.armpitY - 1 * fit.s - band)) / band);
      if (!(wy > 0)) continue;
      const row = rowsW[i];
      for (let j = 0; j < cols; j++) {
        const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
        const wx = smooth01((Math.abs(p[0]) - (SWR.x0 - 4 * fit.s)) / (3 * fit.s));
        if (!(wx > 0)) continue;
        const dA = SWF.parts(p).arm;
        // (inside the arm too: left there, the cut edge down the armhole ran in and out of the arm in steps)
        const w = wy * wx * (1 - smooth01((dA - 3) / 3));
        if (!(w > 0)) continue;
        const q = swProjectBodice(SWF, fit, p, SW_BODICE_CM, swGate);
        for (let o = 0; o < 3; o++) row[3 * j + o] = p[o] + (q[o] - p[o]) * w;
        // (UA) near the crease between the arm and the trunk the projected cloth relaxes (below)
        // (RB) in the A-pose only (swGate): with the arm hanging close the cloth there lies on the
        // joined surface, unfolded, and the passes were a tenth of the build for nothing
        if (swGate > 0) {
          const pr = SWF.parts(q);
          const wc = swGate * w * (1 - smooth01((Math.abs(pr.trunk - pr.arm) - SW_RELAX_BAND_CM) / 2.5));
          // (CU2 repair 2) the eased rows below the armpit keep to the wrap's own blend (w); from just
          // under the armpit up the passes put the cloth back onto the surface itself, as before
          const wD = w + (1 - w) * smooth01((y - (fit.armpitY - 1.5 * fit.s)) / fit.s);
          if (wc > 0.02) swRelax.push([i, j, wc, p, wD]);
        }
      }
    }
    // (UA) projected one by one onto the surface, the bodice's vertices in the hollow of the armpit
    // crossed over each other (a fold, cut open as a gash at the front and back underarm): a few
    // umbrella steps over the surface, each put back onto it, lay them out evenly
    // (CU2 repair 2) ... put back where the wrap set it: onto the surface eased back toward its drafted
    // place pD by its wrap weight wD (1 in the armpit's hollow, so the same there); put back onto the
    // surface itself, six passes drew the eased rows below the armpit right in to the trunk
    for (let it = 0; it < SW_BODICE_RELAX_ITERS && swRelax.length; it++) {
      const moves = [];
      for (const [i, j, wc, pD, wD] of swRelax) {
        if (i === 0 || i >= rowsW.length - 1) continue;
        const nb = [rowsW[i - 1], rowsW[i + 1]].map((r) => [r[3 * j], r[3 * j + 1], r[3 * j + 2]]);
        for (const jj of [(j + 1) % cols, (j - 1 + cols) % cols]) nb.push([rowsW[i][3 * jj], rowsW[i][3 * jj + 1], rowsW[i][3 * jj + 2]]);
        const r = rowsW[i]; const p = [r[3 * j], r[3 * j + 1], r[3 * j + 2]];
        const m = [0, 1, 2].map((o) => (nb[0][o] + nb[1][o] + nb[2][o] + nb[3][o]) / 4);
        const qs = swProjectBodice(SWF, fit, p.map((v, o) => v + (m[o] - v) * SW_RELAX_STEP * wc), SW_BODICE_CM, swGate);
        const q = qs.map((v, o) => pD[o] + (v - pD[o]) * wD);
        moves.push([i, j, p.map((v, o) => v + (q[o] - v) * wc)]);
      }
      for (const [i, j, q] of moves) for (let o = 0; o < 3; o++) rowsW[i][3 * j + o] = q[o];
    }
    // (CU3 repair 1) With a sleeve zipped on, in the A-pose, the bodice's side reaches out to the
    // sleeve under the arm. Kept to the trunk there (round 1, against the folds and tabs at the
    // armhole), and its side line eased into the drafted bodice over 6 cm (CU2 repair 2, against the
    // V-kink), the bodice's side under the armpit stood in from the arm, and from the front a slot
    // of background opened between the sleeve and the bodice from right below the zip tape, where
    // the live site's bodice (bb86c66) bridged the crease onto the arm and met the sleeve. Each bodice
    // vertex near the arm, from just under the armpit down SW_REACH_CM, now moves across towards
    // the arm (horizontally, along the arm's own distance) by SW_REACH_K of its distance past
    // SW_REACH_OFF_CM off the arm's skin, fading out smoothly down the band and with distance from the
    // arm: a smooth fullness under the arm, no fold (the cloth still lies on the trunk's side of the
    // crease) and no corner in the side line. Crew alone (no sleeve, the arm's skin there) is unchanged.
    if (ctx.hasSleeves && swGate > 0) {
      const L = SW_REACH_CM * fit.s; const yR = fit.armpitY - SW_REACH_TOP_CM * fit.s; const off = SW_REACH_OFF_CM * fit.s; const Hh = 0.05;
      for (let i = 0; i < rowsW.length; i++) {
        const y = ys[i];
        const fy = swGate * (1 - smooth01((yR - y) / L)) * (1 - smooth01((y - yR) / (0.75 * fit.s)));
        if (!(fy > 0)) continue;
        const row = rowsW[i];
        for (let j = 0; j < cols; j++) {
          const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
          const dA = SWF.parts(p).arm;
          const wa = 1 - smooth01((dA - 2.5 * fit.s) / (2.5 * fit.s));
          if (!(wa > 0) || !(dA > off)) continue;
          const gx = (SWF.parts([p[0] + Hh, p[1], p[2]]).arm - dA) / Hh; const gz = (SWF.parts([p[0], p[1], p[2] + Hh]).arm - dA) / Hh;
          const l = Math.hypot(gx, gz) || 1; const m = (dA - off) * SW_REACH_K * fy * wa;
          row[3 * j] = p[0] - (gx / l) * m; row[3 * j + 2] = p[2] - (gz / l) * m;
        }
      }
    }
    // (never under the skin beside the arm: on the largest sizes the drafted side lay a centimetre inside the back
    // there, and eased back towards it the cloth opened in a hole)
    for (let i = 0; i < rowsW.length; i++) {
      if (ys[i] < fit.armpitY - 7 * fit.s || ys[i] > fit.armpitY + SW_TRUNK_FROM_CM * fit.s) continue;
      const row = rowsW[i];
      for (let j = 0; j < cols; j++) {
        const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
        if (Math.abs(p[0]) < SWR.x0 - 4 * fit.s || !(SWF.trunk(p) < SW_SKIN_CM)) continue;
        const q = swProjectBodice(SWF, fit, p, SW_SKIN_CM, 1);
        for (let o = 0; o < 3; o++) row[3 * j + o] = q[o];
      }
    }
    // (CU2 repair) No dip under the cap's seam allowance. Round 1 (UA) eased the bodice in to 0.3 cm
    // there so the cap's edge lay clear over it (against the ragged pockets at the top of the front
    // seam), but the 0.18 cm step it left under the cap's cut edge read as a dark notch where the seam
    // crosses the top of the shoulder (3-4x the live site's, in both poses), and with the arm hanging
    // (no relax passes, swGate 0) a dipped vertex beside an undipped one opened a thin dark slash on
    // the back armhole seam. The bodice lies at SW_BODICE_CM round the whole armhole again, as on the
    // live site (bb86c66), with the cap's edge SW_EDGE_CM over it
  }
  // panels as drafted: the back cut on the fold (the print runs on round the
  // centre back), a pair of fronts matched at the centre-front seam, side seams
  // under the lacing (where the print breaks)
  const surface = gridPart(rowsW, cols, { v: vRows, cRef: bustC, outward: (i) => [0, ys[i], 0], uBreaks: [cols / 4, (3 * cols) / 4], uWrap: true });
  // a long designed back (or tunic) swings a little below the waist
  const tailSpan = HEM ? Math.max(0, HEM.max) : 0;
  if (DZ && tailSpan > 8) {
    const C1 = cols + 1;
    for (let i = 0; i < ys.length; i++) {
      // worn over a lower piece, it swings only below that piece (cloth never passes through it)
      const yFree = hasLower ? Math.min(fit.waistY, fit.crotchY - 2) : fit.waistY;
      const w = ys[i] < yFree ? Math.pow((yFree - ys[i]) / Math.max(4, yFree - (fit.waistY - tailSpan)), 1.5) * 0.55 : 0;
      for (let j = 0; j < C1; j++) surface.weights[i * C1 + j] = w;
    }
    surface.field = 'skirt'; surface.grid.motion = true;
  }
  // a princess panel: the centre-front panel shows the reverse face
  if (DZ && (DZ.panels || []).length) {
    const n = surface.positions.length / 3;
    const fsw = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = surface.positions[3 * i]; const y = surface.positions[3 * i + 1]; const z = surface.positions[3 * i + 2];
      if (z > 0 && Math.abs(x) < princessX(fit, y, true)) fsw[i] = 1;
    }
    surface.faceSwap = fsw;
  }

  // ---- cap sleeves (right; mirrored) ----
  const capCols = ARM_COLS + SPLITS.arm.cols.length;
  const capGaps = SPLITS.arm.cols.slice();
  // (capsule proofs) a designed cap, set or flat shoulder lies flush with the shoulder line: see
  // flushShoulder below
  const flushHead = PROOF_CUT && DZ && ['cap', 'set', 'flat'].includes(shoulderStyle);
  const tRoot = fit.armPath ? fit.armPath.tStart : -3.5 * fit.s;
  const tSeam = fit.shoulderPointT + SEAM_PAST_SP_CM; // (FU1A) the armhole seam of a flush cap
  const capRows = []; const capT = []; const capRad = [];
  const tsCap = [];
  for (let t = tRoot; t < tJ; t += 0.8) tsCap.push(t);
  tsCap.push(tJ);
  // the cap hugs the shoulder at the top and opens to the join circumference
  // designed shoulders (the cap keeps today's dome): set is a low crown that follows the
  // arm; flat lower still; sharp a squared, extended shoulder; standing rises above the
  // shoulder point; pleated gathers its fullness into pleats round the crown
  const head = DZ ? shoulderStyle : 'cap';
  const capWaves = head === 'pleated' ? foldWaves(ringCtx(ARM_COLS, Math.PI), 9, 'skirt', 0.2) : null;
  const standCm = DZ && DZ.shoulder ? clamp(num(DZ.shoulder.standCm, 5), 4, 10) : 5;
  // set without a sleeve zipped on: the open join edge has nothing to hold it out, so the crown lies
  // on the arm instead of standing off it as a puffed cap
  const setLies = head === 'set' && !ctx.hasSleeves;
  // a set-in crown is meant to lie close: it sits as near the arm as its own line asks, down to
  // SLEEVE_NEAR (held to the usual clearance it could not close, so every set-in top was drawn with a
  // slit at the shoulder point and told its wearer it was 1.2 cm too small)
  const nearArm = (t, circ) => { const kk = fit.armAt(t, 'right'); return clamp((circ - ellipsePerim(kk.a, kk.b) - 0.05) / TAU, SLEEVE_NEAR, LIMB_GAP); };
  const capRing = (t) => {
    if (t >= tJ && !setLies) return armRing(fit, tJ, J, { blend: 0.3 });
    const k = fit.armAt(Math.min(t, tJ));
    const armG = TAU * Math.sqrt((k.a * k.a + k.b * k.b) / 2);
    const u = smooth01((t - tRoot) / Math.max(1, tJ - tRoot));
    // (C4A) the capsule's flush cap hugs the arm under the crown and opens to the join lower down
    // (u^0.7 stood it off the deltoid at once: a puffed, padded crown)
    let circ = Math.max(armG + TAU * 0.75, lerp(armG + TAU * 0.75, J, Math.pow(u, flushHead ? (ctx.hasSleeves ? CAP_OPEN_POW_SLEEVED : CAP_OPEN_POW) : 0.7)));
    if (setLies) return armRing(fit, Math.min(t, tJ), armG + TAU * 0.42, { blend: 0.3, gap: nearArm(Math.min(t, tJ), armG + TAU * 0.42) });
    if (head === 'set') circ = Math.max(armG + TAU * 0.4, lerp(armG + TAU * 0.4, J, Math.pow(clamp((t - tRoot) / Math.max(1, tJ - tRoot), 0, 1), 1.6)));
    if (head === 'flat') circ = Math.max(armG + TAU * 0.6, lerp(armG + TAU * 0.6, J, u));
    // sharp and standing keep a close, flat crown: the line comes from the extended shoulder
    // (sharpenShoulder below) or the fin (shoulderFin), never from a domed sleeve head
    if (head === 'sharp' || head === 'standing') circ = Math.max(armG + TAU * 0.6, lerp(armG + TAU * 0.6, J, u));
    if (head === 'pleated') { const c2 = J * lerp(1.9, 1, smooth01(u)); return armRing(fit, t, Math.max(circ, c2), { blend: 0.6, waves: capWaves, cBase: Math.max(circ, c2 * 0.8) }); }
    return armRing(fit, t, circ, { blend: 0.3, ...(head === 'set' ? { gap: nearArm(t, circ) } : {}) });
  };
  const rootR = capRing(tRoot);
  const domeR = (head === 'set' ? 0.45 : head === 'flat' ? 1.2 : head === 'sharp' ? 0.5 : head === 'standing' ? 0.5 : flushHead && !ctx.hasSleeves ? CAP_DOME_BARE : 2.2) * fit.s; // the rounded top of the cap over the shoulder (sharp and standing: crown under 2 cm)
  // (FU1A) a flush cap has no dome over the shoulder: laid back onto the slope its dome rows folded
  // over themselves (the ragged rim round the crown and the shards at the seam); the bodice runs on
  // over the shoulder instead and the cap starts at its root ring, tucked under it. The root ring is
  // closed by a flat lid in its own plane (inside the figure but for a sliver under the rim), so no
  // opening into the tube ever shows dark between the rim and the bodice
  const LID = flushHead && !!fit.armPath;
  const DOME = LID ? 4 : 6;
  const domeT = LID ? 0.02 * fit.s : domeR;
  for (let q = DOME; q >= 1; q--) {
    const ph = (q / DOME) * (Math.PI / 2);
    const xy = rootR.sol.xy.map((v) => v * Math.cos(ph));
    const t = tRoot - domeT * Math.sin(ph);
    // (T at the root points from the root towards the shoulder joint)
    const k = { ...rootR.k, c: rootR.k.c.map((v, i) => v - rootR.k.T[i] * domeT * Math.sin(ph)) };
    capRows.push(armRowWorld(k, xy, capCols)); capT.push(t);
  }
  let capOpen = 0;
  const skipK = capGaps.map((k) => k + 1);
  for (const t of tsCap) {
    const R = capRing(t);
    capOpen = Math.max(capOpen, R.sol.openCm);
    capRows.push(t >= tJ - 3 ? pushArmRow(armRowWorld(R.k, R.sol.xy, capCols), fit, null, R.k.T) : armRowWorld(R.k, R.sol.xy, capCols)); capT.push(t);
    const rad = new Float64Array(ARM_COLS);
    for (let j = 0, q = 0; j < capCols; j++) { if (skipK.includes(j)) continue; rad[q++] = Math.hypot(R.sol.xy[2 * j], R.sol.xy[2 * j + 1]); }
    capRad.push(rad);
  }
  // (SH2) the crew top's cap shrink-wrapped onto the shoulder field: each ring in a smoothly turning
  // frame, each column on its own angle, at the ease the seam and the join set (see SW_* above)
  const SWC = SWF && flushHead && LID;
  // (swNoHit: the vertices whose rays reach no surface, keyed by their stored (float32) position, so
  // the cap's cut takes them off whatever side of the seam they fall on)
  const swFrames = []; const swNoHit = new Set(); const swHeld = [];
  const swKey = (q) => q.map((v) => Math.round(Math.fround(v) * 200)).join(',');
  // (CU3) the field the cap is laid on (the arm alone below the armpit in the A-pose, see swCapField)
  const SWFC = SWC ? swCapField(SWF, fit, swGate) : null;
  if (SWC) {
    const kJ0 = fit.armAt(tJ);
    const eJ0 = (J - ellipsePerim(kJ0.a, kJ0.b)) / TAU;
    const eJ = ctx.hasSleeves ? lerp(clamp(eJ0, SW_JOIN_SLEEVED_MIN_CM, SW_JOIN_SLEEVED_MAX_CM), clamp(eJ0, SW_JOIN_MIN_CM, SW_JOIN_MAX_CM), swGate) : clamp(eJ0, SW_JOIN_MIN_CM, SW_JOIN_MAX_CM);
    const tS1 = tSeam + SW_SEAM_RAMP_CM;
    // just over the bodice at the seam, opening down the arm to the join's ease. The cap is cut at
    // its seam allowance (SW_CAP_LAP_CM onto the bodice's side of the seam) and lies over the bodice
    // there: it never crosses the bodice's surface (they met in a toothed, mesh-sized line) and its own
    // cut edge is the seam line a set-in sleeve shows. Over the allowance it stays close to the bodice
    // whatever the row (at the join's ease its corner stood off the chest as a flap)
    const easeAt = (q) => {
      const ts = swSeamT(fit, q);
      const far = lerp(SW_OVER_CM, eJ, smooth01((ts - tS1) / Math.max(1, tJ - tS1)));
      const sd = swSeamSide(fit, SWF, tSeam, q, Infinity);
      // (SHA) over its allowance the cap lies just under the bodice (SW_EDGE_CM) and rises out from
      // under the bodice's cut edge past the seam: at SW_OVER_CM all the way to its own edge it
      // stood a step proud of the bodice in the silhouette at the shoulder seam
      const base = lerp(SW_EDGE_CM, SW_OVER_CM, smooth01((sd - 0.15) / 1.2));
      return lerp(base, far, smooth01(sd / SW_EASE_BAND_CM));
    };
    const swCol = new Array(capRows.length * capCols).fill(null);
    for (let i = DOME; i < capRows.length; i++) {
      const t = capT[i]; const row = capRows[i];
      const k = fit.armAt(t); const fr = swFrame(fit, t, tRoot);
      swFrames[i] = fr;
      for (let j = 0; j < capCols; j++) {
        const d = [row[3 * j] - k.c[0], row[3 * j + 1] - k.c[1], row[3 * j + 2] - k.c[2]];
        const ang = Math.atan2(d[0] * k.v[0] + d[1] * k.v[1] + d[2] * k.v[2], d[0] * k.u[0] + d[1] * k.u[1] + d[2] * k.u[2]);
        const dir = [0, 1, 2].map((o) => fr.u[o] * Math.cos(ang) + fr.v[o] * Math.sin(ang));
        // far enough to reach the crease between the arm and the trunk (a ray that runs on into the
        // chest or the back lands on the bodice's side of the seam and the cap's cut takes it off)
        const rMax = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang)) + 7;
        // the join ring is the arm's own section plus the join's ease (the sleeve meets it there)
        const last = i === capRows.length - 1;
        let e = last ? eJ : SW_OVER_CM;
        // (CU3) the field this ray is laid on (swCapField: the arm alone under the arm in the A-pose)
        const rA0 = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang));
        const FR = SWFC.withW(SWFC.wAt([0, 1, 2].map((o) => fr.c[o] + dir[o] * (rA0 + e))));
        let h = swAlong(FR, fr.c, dir, e, rMax);
        if (h.hit) {
          const q0 = [0, 1, 2].map((o) => fr.c[o] + dir[o] * h.r);
          e = easeAt(q0);
          h = swAlong(FR, fr.c, dir, e, rMax);
        }
        let q = [0, 1, 2].map((o) => fr.c[o] + dir[o] * h.r);
        const rA = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang));
        const rC = rA + e;
        const wH = smooth01((t - (tJ - SW_HEM_CLEAN_CM)) / SW_HEM_CLEAN_CM);
        // (UA) a ray that runs on past the seam (at a grazing angle across the crease between the arm
        // and the trunk, or into it) is held where it crosses the cap's cut line: its vertex goes onto
        // the surface just past the seam (SW_HOLD_PAST_CM), so the cap's cut runs between near
        // neighbours. Left where the ray met the surface (6 cm out on the back or the chest) or inside
        // the torso, the cut ran along chords across the crease: the stepped flap at the back
        // underarm, the gash at the front, the tick and the kink in the still pose
        let held = false;
        if (!last && (!h.hit || h.r > rC + 0.25)) {
          const at = (r) => [0, 1, 2].map((o) => fr.c[o] + dir[o] * r);
          const side = (r) => swSeamSide(fit, SWF, tSeam, at(r), tJ);
          const LIM = -SW_CAP_LAP_CM - SW_HOLD_PAST_CM;
          if (side(rC) > LIM) {
            const rEnd = h.hit ? h.r : rMax;
            let lo = rC; let rs = null;
            for (let r = rC + 0.35; r <= rEnd + 0.35; r += 0.35) {
              const rr = Math.min(r, rEnd);
              if (side(rr) <= LIM) {
                let a = lo; let b = rr;
                for (let it = 0; it < 8; it++) { const m = (a + b) / 2; if (side(m) <= LIM) b = m; else a = m; }
                rs = b; break;
              }
              lo = rr;
            }
            if (rs !== null) {
              const pS = FR.project(at(rs), e); const pC = at(rC);
              // (towards the zip onto the clean ring, only where that ring lies out on the surface: one in
              // the crease mixed the two into crumpled corners at the hem)
              const wC = FR.G(pC) >= e - 0.05 ? wH : 0;
              q = pS.map((v, o) => lerp(v, pC[o], wC));
              held = true; swHeld.push([i, j, e, 1 - wC, FR]);
            }
          } else if (h.hit) {
            // already past the cut at the arm (above the seam, or where the arm meets the trunk):
            // the vertex is cut whatever, so it stays near the arm, where the chord to its kept
            // neighbour is short (6 cm out it pulled the cut edge into a flap over the crease)
            q = FR.project(at(rC), e);
            held = true; swHeld.push([i, j, e, 1, FR]);
          }
        }
        // (SHA) towards the zip the cap closes onto one clean ring round the arm (the arm's own
        // section plus the ease): with the arm hanging into the trunk, a ray at the front or back of
        // the arm met the crease between the two well out from the arm, and the ring's two ends stood
        // out there as stubs (carried down the sleeve as a flap below the zip). Pulled in, those
        // columns pass under the bodice
        if (!held && h.hit && h.r > rC && wH > 0) { const r = lerp(h.r, rC, wH); q = [0, 1, 2].map((o) => fr.c[o] + dir[o] * r); }
        if (!held && !h.hit) {
          // a ray that never reaches the surface (it runs into the chest, the back or the underarm's
          // crease) keeps its vertex on the arm's own section plus the ease, inside the torso, and the
          // cap's cut takes it off (put onto the nearest surface, these vertices all ran together into
          // the crease: the crumpled shards at the seam's foot)
          q = [0, 1, 2].map((o) => fr.c[o] + dir[o] * Math.min(h.r, rC));
          swNoHit.add(swKey(q));
        }
        for (let o = 0; o < 3; o++) row[3 * j + o] = q[o];
        swCol[i * capCols + j] = held || !h.hit ? null : { dir, rA, e, r: Math.hypot(q[0] - fr.c[0], q[1] - fr.c[1], q[2] - fr.c[2]) };
      }
    }
    // (UA) down each column the cap is one smooth line from the deltoid to the zip: the figure's round
    // shoulder line holds the deltoid inside the arm's own section and lets go some 3 cm above the
    // zip, and the cap, laid at its ease over each row in turn, stepped out there by 0.4 cm in one
    // row (with the walls below standing straight and the hem off the arm: the squared box of the
    // side view). The excess over the arm's section is smoothed down each column between the first
    // rows past the seam and the zip ring (never nearer the figure than SW_COL_MIN_CM over the field),
    // so the cap bridges that step as cloth does and runs on down the arm in one soft line
    for (let j = 0; j < capCols; j++) {
      const iA = capT.findIndex((t, i) => i >= DOME && t >= tSeam + SW_SEAM_RAMP_CM);
      const iZ = capRows.length - 1;
      if (iA < 0 || iZ - iA < 3) continue;
      let ok = true;
      for (let i = iA; i <= iZ && ok; i++) ok = !!swCol[i * capCols + j];
      if (!ok) continue;
      const x = []; const lo = [];
      for (let i = iA; i <= iZ; i++) {
        const c = swCol[i * capCols + j];
        x.push(c.r - c.rA); lo.push(c.r - c.rA - Math.max(0, c.e - SW_COL_MIN_CM));
      }
      const x0 = x.slice();
      for (let it = 0; it < SW_COL_ITERS; it++) {
        const nx = x.slice();
        for (let k = 1; k < x.length - 1; k++) {
          // (by the rows' spacing down the arm: the last two rows lie 0.1 cm apart at the zip)
          const h0 = Math.max(1e-3, capT[iA + k] - capT[iA + k - 1]); const h1 = Math.max(1e-3, capT[iA + k + 1] - capT[iA + k]);
          nx[k] = Math.max(lo[k], 0.5 * x[k] + 0.5 * (h1 * x[k - 1] + h0 * x[k + 1]) / (h0 + h1));
        }
        for (let k = 1; k < x.length - 1; k++) x[k] = nx[k];
      }
      for (let k = 1; k < x.length - 1; k++) {
        const i = iA + k; const c = swCol[i * capCols + j];
        // (CU3) eased off over the last SW_COL_HEM_CM before the zip (see SW_COL_HEM_CM)
        const xk = x0[k] + (x[k] - x0[k]) * smooth01((tJ - capT[i]) / (SW_COL_HEM_CM * fit.s));
        if (Math.abs(xk - x0[k]) < 1e-4) continue;
        const r = c.rA + xk; const fr = swFrames[i]; const row = capRows[i];
        for (let o = 0; o < 3; o++) row[3 * j + o] = fr.c[o] + c.dir[o] * r;
      }
    }
    // (UA) the held vertices relax over the surface between their neighbours (an umbrella step, then
    // back onto the surface at their ease): projected one by one they bunched in the crease, crossed
    // and crumpled into shards along the cut
    if (swHeld.length) {
      const isNoHit = (i, j) => { const r = capRows[i]; return swNoHit.has(swKey([r[3 * j], r[3 * j + 1], r[3 * j + 2]])); };
      for (let it = 0; it < SW_HOLD_RELAX_ITERS; it++) {
        const moves = [];
        for (const [i, j, e, w, FR] of swHeld) {
          // (CU3 repair 1) never the root ring's: the lid below is built from it after these passes,
          // and the held root vertices relaxed 0.5-1.8 cm down the front and back of the shoulder towards
          // the next ring took the lid's rim with them out of the region the cut takes off. The lid's
          // vertices, 1-2.5 cm inside the shoulder, were kept, and the cap's cut edge ran down to them
          // under the bodice: the bodice's edge showed through as a grey tick at the top of the front
          // cap seam (photo pose, front three-quarter; bb86c66 has none)
          if (i === DOME) continue;
          const row = capRows[i]; const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
          const nb = [];
          for (const [a, b] of [[i - 1, j], [i + 1, j], [i, (j + 1) % capCols], [i, (j - 1 + capCols) % capCols]]) {
            if (a < DOME || a >= capRows.length || isNoHit(a, b)) continue;
            nb.push([capRows[a][3 * b], capRows[a][3 * b + 1], capRows[a][3 * b + 2]]);
          }
          if (nb.length < 2) continue;
          const m = [0, 1, 2].map((o) => nb.reduce((sum, v) => sum + v[o], 0) / nb.length);
          const q = FR.project(p.map((v, o) => v + (m[o] - v) * 0.6 * w), e);
          moves.push([i, j, q]);
        }
        for (const [i, j, q] of moves) for (let o = 0; o < 3; o++) capRows[i][3 * j + o] = q[o];
      }
      // each held vertex lies past the cut line: the cut takes it off (relaxed towards a kept
      // neighbour, some crept back over the line and stood as a folded fin along the cap's edge)
      for (const [i, j] of swHeld) { const r = capRows[i]; swNoHit.add(swKey([r[3 * j], r[3 * j + 1], r[3 * j + 2]])); }
    }
    // the lid closes the root ring in its own plane (inside the figure, under the bodice)
    const root = capRows[DOME]; const cen = [0, 0, 0];
    for (let j = 0; j < capCols; j++) for (let o = 0; o < 3; o++) cen[o] += root[3 * j + o] / capCols;
    for (let i = 0; i < DOME; i++) {
      const ph = ((DOME - i) / DOME) * (Math.PI / 2);
      for (let j = 0; j < capCols; j++) for (let o = 0; o < 3; o++) capRows[i][3 * j + o] = cen[o] + (root[3 * j + o] - cen[o]) * Math.cos(ph);
    }
  }
  const capCentre = (i) => {
    const t = capT[i];
    if (SWC && swFrames[i]) return swFrames[i].c;
    if (t >= tRoot) return fit.armAt(t).c;
    return rootR.k.c.map((v, q) => v - rootR.k.T[q] * (tRoot - t));
  };
  if (head === 'sharp') sharpenShoulder(capRows, capT, capCentre, { tStart: tRoot - domeR, tPeak: fit.shoulderPointT + 1.5, tEnd: tJ, extendCm: 5 * fit.s, raiseCm: 1.2 });
  // (capsule proofs) flush shoulder: the arm root turns up towards the neck, so the cap tube's top
  // stood above the shoulder slope as a peaked, padded 80s shoulder. Every cap vertex above the
  // slope (neck point -> shoulder point, then rounding down over the deltoid) is laid back onto it,
  // a little over the cloth's own clearance: a neat tee shoulder with no lift.
  if (flushHead && fit.armPath && !SWC) {
    // (CFA) the flush eases out down the arm: by the zip it is off, so the join row is the clean
    // ring round the arm (laid flat onto the side wall there it folded over itself when pushed back
    // out of the arm: the ledge and the 51 cm puffed ring the sleeve had to meet)
    const crown = flushCrown(capRows, capCols, fit, eTop + (LID ? CROWN_OVER_BODICE_CM : 0.55), (i) => 1 - smooth01((capT[i] - (fit.shoulderPointT + FLUSH_FADE_FROM)) / FLUSH_FADE_CM));
    // never into the arm: a laid-back vertex inside the arm's own section (plus the limb clearance)
    // is pushed back out to it, so the deltoid never shows through the crown
    for (let i = 0; i < capRows.length; i++) {
      const row = capRows[i]; const t = capT[i];
      const k = fit.armAt(clamp(t, tRoot, tJ)); const c = capCentre(i);
      for (let j = 0; j < capCols; j++) {
        const dd = [row[3 * j] - c[0], row[3 * j + 1] - c[1], row[3 * j + 2] - c[2]];
        const X = dd[0] * k.u[0] + dd[1] * k.u[1] + dd[2] * k.u[2];
        const Y = dd[0] * k.v[0] + dd[1] * k.v[1] + dd[2] * k.v[2];
        const r = Math.hypot(X, Y); if (r < 1e-6) continue;
        const ang = Math.atan2(Y, X);
        // the dome rows (inboard of the arm root) close over the shoulder: their section shrinks with
        // the dome, so the root's full ellipse would stand them up as a peak at the seam
        const dome = t < tRoot ? Math.cos(Math.asin(clamp((tRoot - t) / Math.max(1e-6, domeT), 0, 1))) : 1;
        const er = dome * ((k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang)) + SH_CLEAR);
        if (r >= er) continue;
        const f = er / r - 1;
        row[3 * j] += (k.u[0] * X + k.v[0] * Y) * f; row[3 * j + 1] += (k.u[1] * X + k.v[1] * Y) * f; row[3 * j + 2] += (k.u[2] * X + k.v[2] * Y) * f;
      }
    }
    // (C2A) ... nor into the shoulder itself (the rounder, lower crown passes close over the
    // figure's deltoid): a crown vertex nearer the body than SH_CLEAR moves out from the cap's axis
    const clr = fit.profile && typeof fit.profile.clearance === 'function' ? (q) => fit.profile.clearance(q) : null;
    if (clr) {
      for (let i = 0; i < capRows.length; i++) {
        const row = capRows[i]; const c = capCentre(i);
        for (let j = 0; j < capCols; j++) {
          let q = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
          if (q[1] < fit.armpitY || Math.abs(q[0]) < crown.xT - 0.5) continue; // the deltoid, past the slope
          const d = norm3([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
          // (only near the surface: a vertex deep in the figure is a root row the bodice covers)
          let moved = 0;
          for (let it = 0; it < 6; it++) { const cl = clr(q); if (!(cl < SH_CLEAR) || cl < -1.5 || moved > 1.6) break; const add = Math.min(SH_CLEAR - cl + 0.05, 1.6 - moved); moved += add; q = [q[0] + d[0] * add, q[1] + d[1] * add, q[2] + d[2] * add]; }
          row[3 * j] = q[0]; row[3 * j + 1] = q[1]; row[3 * j + 2] = q[2];
        }
      }
    }
  }
  // (FU1A) the laid-back crown rounded: the flat slope plane met the arm's own section in two
  // creases (the squared block with a flat lit top in side views) and the push-out passes left a
  // small peak at the shoulder point. A Taubin pass over the crown rows (fading out with the flush,
  // never on the join rows) turns both into one round sleeve head; the body clearance is kept.
  if (flushHead && fit.armPath && !SWC) {
    const wOf = (i) => (capT[i] >= tJ - 3 ? 0 : 1 - smooth01((capT[i] - (fit.shoulderPointT + FLUSH_FADE_FROM + 2)) / (FLUSH_FADE_CM + 2)));
    smoothCapCrown(capRows, capCols, capGaps, wOf, CROWN_SMOOTH_ITERS);
    const clr = fit.profile && typeof fit.profile.clearance === 'function' ? (q) => fit.profile.clearance(q) : null;
    if (clr) {
      for (let i = 0; i < capRows.length; i++) {
        if (!(wOf(i) > 0)) continue;
        const row = capRows[i]; const c = capCentre(i);
        for (let j = 0; j < capCols; j++) {
          let q = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
          const d = norm3([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
          let moved = 0;
          for (let it = 0; it < 6; it++) { const cl = clr(q); if (!(cl < SH_CLEAR) || cl < -1.5 || moved > 1.6) break; const add = Math.min(SH_CLEAR - cl + 0.05, 1.6 - moved); moved += add; q = [q[0] + d[0] * add, q[1] + d[1] * add, q[2] + d[2] * add]; }
          row[3 * j] = q[0]; row[3 * j + 1] = q[1]; row[3 * j + 2] = q[2];
        }
      }
      // (FU1A) with no dome, the cap's root edge is laid down onto the bodice: pushed out to the
      // arm's root section it stood 2 cm proud and the open tube showed as a dark slot at the top
      for (let i = 0; i < capRows.length; i++) {
        // under the bodice up to the seam (ROOT_UNDER_CM over the body), rising to the cap's own
        // clearance past it
        // (it meets the bodice's level, eTop, right at the seam, so the bodice's cut edge sits on it)
        const wr = 1 - smooth01((capT[i] - tSeam) / ROOT_SETTLE_CM);
        if (!(wr > 0) || !LID) continue;
        const want = lerp(ROOT_UNDER_CM, eTop, smooth01((capT[i] - (tSeam - 1.6)) / 1.6));
        const row = capRows[i]; const c = capCentre(i);
        for (let j = 0; j < capCols; j++) {
          const q = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
          if (q[1] < fit.armpitY) continue;
          const cl = clr(q);
          if (!(cl > want) || cl > 6) continue;
          const d = norm3([c[0] - q[0], c[1] - q[1], c[2] - q[2]]);
          // in toward the arm's axis until the clearance is `want` (bisection over the move)
          let lo = 0; let hi = Math.min(4, cl - want + 1);
          for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (clr([q[0] + d[0] * m, q[1] + d[1] * m, q[2] + d[2] * m]) > want) lo = m; else hi = m; }
          const mv = lo * wr;
          row[3 * j] = q[0] + d[0] * mv; row[3 * j + 1] = q[1] + d[1] * mv; row[3 * j + 2] = q[2] + d[2] * mv;
        }
      }
      // (FU2A) the settle moves each root vertex in by its own amount, which creased the root ring
      // over itself at the front of the armhole (a back face showing as a dark tick there): a light
      // Taubin pass over the root rows takes the crease out
      if (LID) smoothCapCrown(capRows, capCols, capGaps, (i) => (capT[i] >= tJ - 3 ? 0 : 1 - smooth01((capT[i] - tSeam) / (ROOT_SETTLE_CM + 1))), ROOT_SMOOTH_ITERS);
    }
  }
  // (C4A) a flush cap's top seam stays closed: the crown and the clearance passes can part its two
  // split columns by a few millimetres at the shoulder point, which showed the dark inside as a
  // small black tick on the shoulder; the pair is laid onto its midpoint
  if (flushHead) {
    for (const row of capRows) for (const k of capGaps) {
      for (let o = 0; o < 3; o++) { const m = (row[3 * k + o] + row[3 * (k + 1) + o]) / 2; row[3 * k + o] = m; row[3 * (k + 1) + o] = m; }
    }
  }
  const capPart = gridPart(capRows, capCols, { v: capT.map((t) => -(t - fit.shoulderPointT)), cRef: J, outward: capCentre, gaps: capGaps, uSinglePanel: true });
  // (UB graft) the cap's v runs by its length down the arm (see arcLengthV)
  if (SWC) arcLengthV(capPart, -(tJ - fit.shoulderPointT));
  // (SH2) the closed top seam shades as one cloth: the split pair shares its normal (each side took
  // its own, and the cap showed a pale or dark line straight down its outer side)
  if (SWC) weldSplitNormals(capPart, capCols, capGaps);
  // standing: a single-layer fin on the shoulder seam (built from the cap's top line)
  const finR = head === 'standing' ? shoulderFin(capRows, capT, { tPeak: fit.shoulderPointT + 1, standCm, cRef: J, fit }) : null;
  // radius of the cap tube around the arm axis (dome included), for clipping the bodice
  // (CFA) a flush cap clips the bodice by where its cloth now is: its radii were taken before the
  // crown was laid back, so the bodice was cut away under the old, higher crown and a slot opened
  // between the two at the shoulder (the dark notch at the neck end of the shoulder seam)
  if (flushHead && fit.armPath) {
    for (let q = 0; q < tsCap.length; q++) {
      const i = capRows.length - tsCap.length + q; const row = capRows[i];
      const k = fit.armAt(clamp(capT[i], tRoot, tJ)); const c = capCentre(i); const rad = capRad[q];
      for (let j = 0, n = 0; j < capCols; j++) {
        if (skipK.includes(j)) continue;
        const dd = [row[3 * j] - c[0], row[3 * j + 1] - c[1], row[3 * j + 2] - c[2]];
        const X = dd[0] * k.u[0] + dd[1] * k.u[1] + dd[2] * k.u[2]; const Y = dd[0] * k.v[0] + dd[1] * k.v[1] + dd[2] * k.v[2];
        // (SH2) a hidden vertex (under the chest or the back) cuts no bodice away over it
        rad[n] = SWC ? Math.hypot(X, Y) : Math.min(rad[n], Math.hypot(X, Y)); n++;
      }
    }
  }
  const capStack = ringStack(tsCap, capRad, ARM_COLS, Math.PI);
  const capRadiusAt = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    const ap = fit.armPath;
    if (!ap) return -1;
    const rel = [q[0] - ap.shoulder[0], q[1] - ap.shoulder[1], q[2] - ap.shoulder[2]];
    let t = rel[0] * ap.d1[0] + rel[1] * ap.d1[1] + rel[2] * ap.d1[2];
    const d0 = ap.d0 || ap.d1.map((v) => -v);
    if (t < 0) t = -(rel[0] * d0[0] + rel[1] * d0[1] + rel[2] * d0[2]);
    // down to the elbow: where a full arm rests against the side, the bodice tucks under it
    const tFar = Math.max(tJ + 10, (ap.L1 || 30) + 4);
    if (t > tFar || t < tRoot - (LID ? 0 : domeR)) return null;
    const k = fit.armAt(clamp(t, tRoot, tFar));
    const c = t < 0 ? ap.shoulder.map((v, i) => v - d0[i] * t) : ap.shoulder.map((v, i) => v + ap.d1[i] * t);
    const dd = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
    const X = dd[0] * k.u[0] + dd[1] * k.u[1] + dd[2] * k.u[2];
    const Y = dd[0] * k.v[0] + dd[1] * k.v[1] + dd[2] * k.v[2];
    const ang = Math.atan2(Y, X);
    let R;
    if (t > tJ) {
      const kk = fit.armAt(t);
      const er = (kk.a * kk.b) / Math.hypot(kk.b * Math.cos(ang), kk.a * Math.sin(ang)) + GAP + 0.1;
      R = ctx.hasSleeves && t < tJ + 10 ? Math.max(er, capStack(tJ, ang)) : er;
    } else if (t >= tRoot) {
      // capStack is indexed by t in place of y
      R = capStack(t, ang);
    } else {
      const R0 = capStack(tRoot, ang);
      const u = (tRoot - t) / domeR;
      R = R0 * Math.sqrt(Math.max(0, 1 - u * u));
    }
    return { R, r: Math.hypot(X, Y), t, dy: q[1] - c[1] };
  };

  // designed open edges: the neckline (or top edge), the hem, cut-outs and cut-in armholes
  const CUTS = DZ && (DZ.cutouts || []).length ? cutoutFn(DZ.cutouts, fit) : null;
  // (capsule proofs) the cut-in armhole as it is drafted: one smooth oval seen from the side, from the
  // top of the shoulder to a little under the armpit, clear of the arm in front and behind (a hole cut
  // to the arm's mean radius ran inside the arm, and the cloth met the skin in a ragged line)
  const HOLE = cutIn && (PROOF_CUT || LUX) && fit.armPath ? (() => {
    const [, sy, sz] = fit.armPath.shoulder; const k = fit.armAt(0);
    const top = sy + k.a * 1.1; let bot = fit.armpitY - 2.3 * fit.s;
    const F = fit.profile && fit.profile.shoulderField;
    const trunkAt = (y, z) => { let a = 0; let b = 1.6 * fit.armPath.shoulder[0]; for (let it = 0; it < 24; it++) { const q = (a + b) / 2; if (F.parts([q, y, z]).trunk < BARE_CLEAR_CM) a = q; else b = q; } return a; };
    // (a fuller arm meets the side lower down: the foot of the hole goes down to where the cloth is clear of it)
    if (PROOF_CUT && F && fit.armPath.d1[1] >= -0.95) for (let n = 0; n < 14 && F.parts([trunkAt(bot, sz), bot, sz]).arm < 0.1; n++) bot -= 0.25 * fit.s;
    const az = Math.max(k.a, k.b) + 1.3 * fit.s;
    // (a fuller arm is deeper than the chest beside it: the oval goes no further to the front and back than the trunk
    // does there, or it bit the edge of the hole in towards the neck)
    const hull = fit.profile && typeof fit.profile.torsoSectionAt === 'function' ? fit.profile.torsoSectionAt((top + bot) / 2) : null; const xb = 0.9 * fit.armPath.shoulder[0];
    const deep = (sg) => { let d = 0; if (hull) for (let i = 0; i < hull.length; i++) { const [ax, bz] = hull[i]; const [cx, dz] = hull[(i + 1) % hull.length]; if (ax === cx || (ax - xb) * (cx - xb) > 0) continue; d = Math.max(d, sg * (bz + ((dz - bz) * (xb - ax)) / (cx - ax) - sz)); } return d > 3 * fit.s ? Math.min(az, Math.max(d + 0.4 * fit.s, 5.8 * fit.s)) : az; }; // (5.8: the oval on the sample figure)
    const cy = (top + bot) / 2; const front = deep(1); const back = deep(-1);
    // (how far out the edge lies at the end of the shoulder, and halfway down in front and behind: there no
    // further than the shoulder's own width, as a sleeveless top is cut)
    const xSh = HOLE_SHOULDER * fit.armPath.shoulder[0]; const outAt = (y, z) => { let a = 0.45 * fit.armPath.shoulder[0]; let b = 1.6 * fit.armPath.shoulder[0]; for (let it = 0; it < 24; it++) { const q = (a + b) / 2; if (F.G([q, y, z]) < BARE_CLEAR_CM) a = q; else b = q; } return a; };
    const line = PROOF_CUT && F ? { xSh, xFoot: trunkAt(bot, sz), xFront: Math.min(outAt(cy, sz + front), xSh + 0.7 * fit.s), xBack: Math.min(outAt(cy, sz - back), xSh + 0.7 * fit.s) } : null;
    return { xIn: fit.armPath.shoulder[0] * 0.45, xTop: fit.armPath.shoulder[0] * HOLE_TOP_IN, ySh: top, bot, cy, cz: sz, ay: (top - bot) / 2, az, front, back, F, ...line };
  })() : null;
  const fArmBare = (x, y, z) => {
    if (!cutIn || !bare[x >= 0 ? 1 : -1]) return -1;
    // (a side without a shoulder, strapless or the open side of a one-shoulder top, keeps the scoop round the arm)
    if (HOLE && !(neck.topEdge === 'strapless' || (neck.bareSide && sideSign(neck.bareSide) === (x >= 0 ? 1 : -1)))) {
      if (Math.abs(x) < HOLE.xIn) return -1;
      const oval = (1 - Math.hypot((y - HOLE.cy) / HOLE.ay, (z - HOLE.cz) / (z > HOLE.cz ? HOLE.front : HOLE.back))) * HOLE.az;
      // (arms held out: the plain oval, a clean line; seen from above it cut a notch into the top of the
      // shoulder, so up there the cloth runs out to one line, a little in from the shoulder point)
      if (PROOF_CUT && HOLE.F) {
        // (seen from the front or the back the edge falls from the end of the shoulder in one line: on the oval alone it
        // rode out over the root of the arm and in again, a bulge with a notch under it)
        const up = (y - HOLE.cy) / HOLE.ay; const mid = z > HOLE.cz ? HOLE.xFront : HOLE.xBack;
        const u = clamp(-up, 0, 1); // (and turns out under the arm in a quarter round)
        const line = Math.abs(x) - lerp(mid, HOLE.xSh, smooth01(up)) - Math.max(1, HOLE.xFoot - mid + 0.6) * (1 - Math.sqrt(1 - u * u)) - 8 * smooth01(-2 * up - 2);
        // (never far round to the front or the back, and its lower half a round scoop, no square corner)
        const wide = (z > HOLE.cz ? HOLE.front : HOLE.back) + 0.6; const v = clamp(-up - 0.1, 0, 1.1) / 1.1; const reach = (1 - Math.hypot(v, (z - HOLE.cz) / wide)) * wide;
        // (a fuller arm meets the trunk lower down, inside the oval: there the edge turns down the crease between the
        // two, or a tip of cloth ran out over the front of the arm)
        const pr = up < 0.2 ? HOLE.F.parts([x, y, z]) : null; const crease = pr ? 0.5 * (pr.trunk - pr.arm) - 4 * smooth01(up * 4 + 0.2) : -4;
        return roundMax(-roundMax(-line, -reach, 1), crease, 0.8);
      }
      if (!HOLE.F || fit.armPath.d1[1] >= -0.95) return PROOF_CUT ? oval : smoothMin(oval, Math.abs(x) - lerp(HOLE.xIn, HOLE.xTop, smooth01((y - HOLE.ySh + 6 * fit.s) / (4 * fit.s))), 0.8);
      // with the arm hanging the front and back of the shoulder run on into the arm: the hole never
      // passes the crease between the two (HOLE_CREASE_CM on the trunk's side of it), so no cloth
      // lies out over the arm
      const pr = HOLE.F.parts([x, y, z]);
      // (its foot is a round scoop under the arm: it rises to the front and back, no square corner)
      const u = Math.min(1, Math.abs(z - HOLE.cz) / (HOLE.az * 1.22)); const foot = HOLE.bot + HOLE.ay * (1 - Math.sqrt(1 - u * u));
      const side = 0.5 * (pr.trunk - pr.arm) + HOLE_CREASE_CM; const low = (y - foot) * 0.8;
      const hs = clamp(0.5 + (low - side) / 4, 0, 1); const crease = lerp(low, side, hs) - hs * (1 - hs);
      const h = clamp(0.5 + (crease - oval) / 3, 0, 1);
      return lerp(oval, crease, h) + 0.75 * h * (1 - h);
    }
    const c = capRadiusAt([x, y, z]);
    return c && c.R > 0 ? c.R * 1.22 + 1.8 - c.r : -1;
  };
  const fOpen = (x, y, z) => {
    let f = neck.f(x, y, z);
    if (HEM) f = Math.max(f, hemYAt(Math.atan2(z, x)) - seamDrop - y);
    if (CUTS) f = Math.max(f, CUTS.f(x, y, z));
    if (cutIn) f = Math.max(f, fArmBare(x, y, z));
    return f;
  };
  // (a fuller arm meets the chest and the back at a slant the cap's rings pass over: the bodice runs on further under
  // the cap there, or skin showed between the two from UK 12 up)
  const underFuller = SWC ? SW_FULLER_UNDER_CM * swFuller(fit) : 0;
  const fBodice = (x, y, z) => {
    let f = DZ ? fOpen(x, y, z) : neck.f(x, y, z);
    // (1B: the underarm scoop round the hanging arm is kept on a bare side in luxe too; the
    // slivers it can leave go with dropIslands below)
    const c = capRadiusAt([x, y, z]);
    // (a bare armhole ends on its own oval: it has no sleeve, so not on the sleeve's seam nor under a cap)
    const bareHole = HOLE && bare[x >= 0 ? 1 : -1];
    // (CFA) under a flush cap the bodice runs on BODICE_UNDER_CAP_CM beneath it, so where the laid-back
    // crown leaves the old cut edge uncovered the slot shows the bodice's own cloth, never the inside
    // (FU2A) ... but over the top of the shoulder a flush cap's bodice runs on to the seam: cut back
    // here it ended 2-3 cm short of the seam and the cap's root lid showed through as a dark slot
    // at the shoulder (front, three-quarter and side views)
    // (SH2) the shrink-wrapped crew top: the bodice ends on the armhole seam itself (swSeamSide)
    if (SWC) {
      // (down the armhole the bodice runs on SW_ARMHOLE_UNDER_CM past the crease, under the cap: a
      // cap ray that reaches no surface there leaves no slot of skin between the two)
      if (!bareHole) f = Math.max(f, swSeamSide(fit, SWF, tSeam, [x, y, z], tJ, SW_ARMHOLE_UNDER_CM + underFuller + (fit.armPath.d1[1] < -0.95 ? SW_CREASE_UNDER_CM : 0) * smooth01((y - fit.armpitY - 3) / 3)));
      const gh0 = gapHalfAt(y);
      if (gh0 > 0.02) f = Math.max(f, gh0 - sideArc(x, y, z));
      return f;
    }
    const toSeam = flushHead && fit.armPath && c && Number.isFinite(c.t) && c.t < tSeam && c.dy > SEAM_TOP_DY_CM;
    if (c && c.R > 0 && !toSeam && !bareHole) f = Math.max(f, c.R - c.r - (flushHead ? BODICE_UNDER_CAP_CM : 0.05));
    // (FU1A) a flush cap and the bodice lay nearly on one surface over the shoulder, so neither was
    // reliably on top (shards, a peak and notches along the seam). The layers are now set: the
    // bodice ends at a clean armhole seam (a plane across the arm at tSeam) over the cap's root, and
    // past it the cap is on top (the bodice is cut away up to SEAM_OVER_CM outside the cap)
    if (flushHead && !bareHole && fit.armPath && c && c.R > 0 && Number.isFinite(c.t)) {
      const over = lerp(-BODICE_UNDER_CAP_CM, SEAM_OVER_CM, smooth01((c.dy + 4) / 4));
      f = Math.max(f, Math.min(c.t - tSeam, c.R + over - c.r));
    }
    const gh = gapHalfAt(y);
    if (gh > 0.02) f = Math.max(f, gh - sideArc(x, y, z));
    return f;
  };
  // (UA) the armpit's hollow, where the bodice and cap cuts cross the crease
  const swUnderarm = (x, y) => y > fit.armpitY - 5 && y < fit.armpitY + 4 && x > 4;
  // (PO) a cap cut-edge vertex smoothed through the turns past the default corner: not near the zip ring
  const swCapEdgeFree = (x, y, z) => {
    const ap = fit.armPath; if (!ap) return true;
    const t = (Math.abs(x) - ap.shoulder[0]) * ap.d1[0] + (y - ap.shoulder[1]) * ap.d1[1] + (z - ap.shoulder[2]) * ap.d1[2];
    return t < tJ - SW_CAP_EDGE_HEM_KEEP_CM * fit.s;
  };
  const fCap = (x, y, z) => {
    let f = neck.f(x, y, z);
    // (capsule proofs) a flush cap is laid back over the shoulder, partly inside the bodice's rings:
    // it is kept whole there (the same cloth over the same cloth), never cut into a hole
    if (SWC) {
      if (swNoHit.has(swKey([x, y, z]))) return 1;
      // (UA) at the underarm, nothing under the bodice is the cap's: an edge from a kept vertex to one
      // left inside the torso (swNoHit) was cut where the seam side crossed along it, under the bodice,
      // and the cap's cut edge dived in there and lit as a pale sliver along the front underarm (still
      // pose); cut where the edge passes under the bodice's layer, the cap's edge stays over it
      // (CU3) under the bodice's own surface: in the A-pose, under the arm, that is the trunk's (swBodiceG)
      const inw = swUnderarm(Math.abs(x), y) ? 4 * (SW_CAP_IN_CM - swBodiceG(SWF, fit, [x, y, z], swGate)) : -1;
      return Math.max(f, -SW_CAP_LAP_CM - swSeamSide(fit, SWF, tSeam, [x, y, z], tJ), inw);
    }
    if (flushHead) return f;
    const rb2 = bodiceR(y, Math.atan2(z, x));
    if (rb2 > 0) f = Math.max(f, rb2 - Math.hypot(x, z) + 0.02);
    return f;
  };
  // (CU2 repair 2) no pinholes in the crew top's bodice (keepPinholes)
  const bodicePart0 = clipPart(surface, fBodice, { noPinholes: !!SWC });
  // (luxe display: slivers of cloth the cuts leave cut off from the bodice, under an arm, go)
  // (FU2A) a flush cap top: the closed shoulder seam split is welded first (each coincident pair
  // above the armpit shares one vertex), so the neckline's cut edge runs on across the neck point:
  // split there it was two edges that each stopped short, with a dark V notch between their ends
  const bodicePart1 = LUX ? smoothCutEdges(flushHead ? weldCoincident(dropIslands(bodicePart0, 0.04), (x, y) => y > fit.armpitY && Math.abs(x) > 2) : dropIslands(bodicePart0, 0.04)) : bodicePart0;
  // (the cloth beside a bare armhole lies evenly over the shoulder: where it runs out onto the arm the rows, moved
  // level, left it a finger's width off the figure, and the edge bulged there, front and back)
  if (SKIN && LUX) settleBare(bodicePart1, SKIN, fit, (x) => bare[x >= 0 ? 1 : -1]);
  // (UA) ... with its normals checked against its faces (see faceNormalsFix)
  // (CU2 repair) but never turned to the shoulder field's gradient: below the armpit the bodice keeps
  // to the trunk alone (swProjectBodice, stage pose), where the joined field's gradient points across
  // the crease towards the arm, and the cloth beside the arm shaded as a dark grey smudge with a dark
  // tick (front three-quarter, the How it works 'Zip on' still). Its own faces give its normals there
  const bodicePart = SWC && LUX ? faceNormalsFix(bodicePart1) : bodicePart1;
  // the zip: centre front, or centre back for a back-zip design
  const cf = DZ && DZ.closure === 'back-zip' ? 0 : cols / 2;
  const seamPts = rowsW.map((r) => [r[3 * cf], r[3 * cf + 1], r[3 * cf + 2]]).filter((p) => fBodice(p[0], p[1], p[2]) < -0.3);
  const capR = SWC && LUX ? faceNormalsFix(smoothCutEdges(dropIslands(dropFlipped(clipPart(capPart, fCap), SWFC.local, swUnderarm), 0.04), SW_CAP_EDGE_ITERS, SW_CAP_EDGE_CORNER_DEG, swCapEdgeFree), SWFC.local, swUnderarm) : clipPart(capPart, fCap);
  const capL = mirrorPart(capR);
  const parts = [bodicePart];
  // the reverse face along every open edge (neckline, hem, cut-outs, cut-in armholes)
  // (luxe display: a fine turned edge, 0.25 cm, not a binding)
  // (round 3: luxe, a level waist-length bodice over a lower piece runs on into it as one cloth:
  // no edge is drawn at its hem, luxeWaistJoin lays the hem onto the lower piece)
  // (2A) edges 'clean' (Fit Standard 0.2: self-faced, rolled 2 mm inside, no contrast strip): a
  // rolled edge in both displays, drawn as the edge band (BUILD C1 group 1, always side 1), so no
  // reverse face shows along it from either side
  const cleanEdge = s3.edges === 'clean';
  // (FU2A) the cut edge's vertices smoothed by smoothCutEdges can sit a little off fOpen = 0; at the
  // neck point the shoulder seam's split made them do so by more than 0.15 (and neck.f is clamped
  // there), so the rolled edge stopped 0.7 cm short of the seam on each side and left a dark V notch
  // (a flush cap only: every cut edge near the neck point is the neckline's)
  const OPEN_EDGE_TOL = flushHead ? 0.6 : 0.15;
  if (DZ) {
    const st = edgeStrip(bodicePart, { keep: (x, y, z) => (Math.abs(fOpen(x, y, z)) < OPEN_EDGE_TOL || (flushHead && y > fit.neckBaseY - 3 && Math.abs(x) < 10)) && !(seamless && y < fit.waistY + 0.6), ...(LUX || cleanEdge ? { roll: 0.24, outer: !cleanEdge, flush: (x, y) => y < fit.waistY + 3 } : {}) });
    if (st) { if (cleanEdge) st.band = true; parts.push(st); }
  } // (round 3: luxe, a rolled edge)
  // An optional sleeve head belongs to the sleeve mesh. Its cloth, reverse
  // face and movement then follow that piece all the way up to the shoulder.
  const heads = s3.detachable ? [] : parts;
  if (!bare[1]) heads.push(capR);
  if (!bare[-1]) heads.push(capL);
  if (finR) { if (!bare[1]) parts.push(finR); if (!bare[-1]) parts.push(mirrorPart(finR)); }
  // a halter's neck band: a strap of the cloth round the neck, just above its base
  if (DZ && neck.ring && neck.ring.bandY) {
    // (the body's sections stop at the neck base: the neck just above it is that section's size)
    const pl = fit.polyAt(Math.min(neck.ring.bandY, fit.neckBaseY - 0.3));
    if (pl) {
      const pts = []; const nrms = [];
      for (let q = 0; q <= 48; q++) {
        const a = (q / 48) * TAU;
        // (that section is the neck's flare into the shoulders: the neck itself is ~15% narrower)
        const h = rayPoly(pl, Math.cos(a), Math.sin(a)); const r = (h ? h.t : 5.5);
        const x = r * Math.cos(a) * 0.85; const z = r * Math.sin(a);
        const off = neck.ring.off || 0.3;
        pts.push([x + off * Math.cos(a), neck.ring.bandY, z + off * Math.sin(a)]); nrms.push([Math.cos(a), 0, Math.sin(a)]);
      }
      const band = ribbonPart(pts, nrms, neck.ring.bandW);
      band.name = 'halter-band';
      parts.push(band);
    }
  }
  // (1B) the luxe piping is a decoration the piece must ask for: a metal outer face or a seam accent
  const pipingOn = LUX && !!DZ && (metalOuter(draft) || !!DZ.seamAccent);
  const pipingMirror = pipingOn && symmetricCut(DZ, neck);
  const designTrims = DZ ? buildBodiceDesignParts({ DZ, fit, ctx, neck, fOpen, fBodice, rowsW, ys, cols, bodiceR, capCols, capGaps, tJ, J, bare, armlet, cutIn, parts, HEM, pipingOn, pipingMirror }) : null;

  // ---- underlay strips behind the lacing: a fixed-width piece showing the
  // other face (wound inwards, so the inner-face material draws it) ----
  const metal = trimSink(); const ribbon = trimSink(); const zip = trimSink(); const stitch = trimSink();
  // centre-front seam, and the armhole seams where the cap sleeves meet the body
  // of the bodice (the print doesn't run on across a seam)
  const seam = trimSink();
  if (!LUX) addSeamLine(seam, seamPts, (k, p) => [0, p[1], 0]);
  // the centre-front separating zip (bodice.js: the CF opening, neck to waist), with its
  // pull at the neck: chrome teeth sitting on the seam
  if (seamPts.length >= 2 && !LUX) {
    const zp = seamPts.map((p) => { const d = norm3([p[0], 0, p[2]]); return [p[0] + d[0] * 0.12, p[1], p[2] + d[2] * 0.12]; });
    addTube(zip, zp, 0.12, { sides: 5, flat: 0.5 });
    const top = zp[zp.length - 1]; const out = norm3([top[0], 0, top[2]]);
    addDisc(metal, [top[0] + out[0] * 0.12, top[1] - 0.8, top[2] + out[2] * 0.12], out, 0.3, 0.08, 8);
  }
  // (1B) luxe display, a back-zip design: a slim concealed zip at centre back, a fine line with a
  // small flat pull at the top edge (luxeFinish keeps it as the module's 'zip' trim, so the stage
  // draws it as a zip line in a full view and as teeth in a close detail)
  const zipCB = trimSink();
  // (capsule proofs) a centre-front zip design gets the same fine line at centre front (the waistcoat)
  if (LUX && DZ && (DZ.closure === 'back-zip' || (PROOF_CUT && DZ.closure === 'cf-zip')) && seamPts.length >= 2) {
    const zp = seamPts.map((p) => { const d = norm3([p[0], 0, p[2]]); return [p[0] + d[0] * 0.06, p[1], p[2] + d[2] * 0.06]; });
    addTube(zipCB, zp, 0.06, { sides: 5, flat: 0.45 });
    const top = zp[zp.length - 1]; const out = norm3([top[0], 0, top[2]]);
    addDisc(zipCB, [top[0] + out[0] * 0.05, top[1] - 0.6, top[2] + out[2] * 0.05], out, 0.16, 0.05, 8);
  }
  // (FU1A) not on a flush cap: there the cap meets the bodice at the bodice's own clean cut edge,
  // and this line (where the cap's rows pass the bodice's radius) ran along the top of the shoulder
  // as a black line from the neck point to the cap (and down the armhole in jagged steps)
  if (!(flushHead && fit.armPath)) {
    const gCap = (x, y, z) => { const rb2 = bodiceR(y, Math.atan2(z, x)); return rb2 > 0 ? rb2 - Math.hypot(x, z) + 0.02 : -1; };
    const gapSet = new Set(capGaps);
    const pts = [];
    for (let j = 0; j < capCols; j++) {
      let hit = null;
      for (let i = 1; i < capRows.length; i++) {
        const a = capRows[i - 1]; const b = capRows[i];
        const ga = gCap(a[3 * j], a[3 * j + 1], a[3 * j + 2]); const gb = gCap(b[3 * j], b[3 * j + 1], b[3 * j + 2]);
        if (ga > 0 && gb <= 0) {
          const t = ga / (ga - gb);
          hit = { p: [0, 1, 2].map((o) => lerp(a[3 * j + o], b[3 * j + o], t)), i };
        }
      }
      if (hit && neck.f(hit.p[0], hit.p[1], hit.p[2]) < -0.2) pts.push({ j, ...hit }); else pts.push(null);
    }
    const runs = [];
    let run = [];
    const startJ = capGaps.length ? (capGaps[0] + 1) % capCols : 0;
    for (let q = 0; q <= capCols; q++) {
      const j = (startJ + q) % capCols;
      const e = pts[j];
      if (e) run.push(e);
      if (!e || gapSet.has(j) || q === capCols) { if (run.length > 2) runs.push(run); run = []; }
    }
    for (const r of runs) {
      for (const sg of [1, -1]) {
        if (bare[sg]) continue;
        addSeamLine(seam, r.map((e) => [sg * e.p[0], e.p[1], e.p[2]]), (k) => { const c = capCentre(r[k].i); return [sg * c[0], c[1], c[2]]; }, 0.08);
      }
    }
  }
  const lyRows = ys.filter((y) => y <= lacingTop && y >= lacingBot);
  const underHalf = maxGap / 2 + 1.4;
  if (lyRows.length >= 2 && !LUX) {
    for (const sideTh of [0, Math.PI]) {
      const nA = 10;
      const rowsU = [];
      for (const y of lyRows) {
        const gh = Math.max(0, gapHalfAt(y));
        const row = new Float64Array((nA + 1) * 3);
        const halfW = Math.min(gh, maxGap / 2) * taperAt(y) + 1.4 * Math.max(0.3, taperAt(y));
        for (let c = 0; c <= nA; c++) {
          const arc = lerp(-halfW, halfW, c / nA);
          const th = thAtArc(y, sideTh, Math.sign(arc) || 1, Math.abs(arc));
          // just inside the bodice, and (worn over a waistband) still outside that
          const r = Math.max(bodiceR(y, th) - 0.1, hasLower && ctx.lowerAt && y < fit.waistY - 1e-6 ? ctx.lowerAt(th, y) + 0.1 : 0, 0);
          row[3 * c] = r * Math.cos(th); row[3 * c + 1] = y; row[3 * c + 2] = r * Math.sin(th);
        }
        rowsU.push(row);
      }
      const nR = rowsU.length;
      const positions = new Float32Array(nR * (nA + 1) * 3);
      const normals = new Float32Array(positions.length);
      const uvs = new Float32Array(nR * (nA + 1) * 2);
      for (let i = 0; i < nR; i++) {
        for (let c = 0; c <= nA; c++) {
          const o = i * (nA + 1) + c;
          positions.set(rowsU[i].subarray(3 * c, 3 * c + 3), 3 * o);
          const p = rowsU[i].subarray(3 * c, 3 * c + 3);
          const nn = norm3([-p[0], 0, -p[2]]); // inward: drawn by the inner-face (back) material
          normals.set(nn, 3 * o);
          uvs[2 * o] = (c / nA) * 2 * underHalf; uvs[2 * o + 1] = lyRows[i] - fit.waistY;
        }
      }
      const idx = [];
      for (let i = 0; i < nR - 1; i++) for (let c = 0; c < nA; c++) {
        const a = i * (nA + 1) + c; const b = a + 1; const cc = a + nA + 1; const d = cc + 1;
        idx.push(a, b, cc, b, d, cc);
      }
      // orient inwards
      const A = positions.subarray(0, 3); const B = positions.subarray(3, 6); const Cc = positions.subarray((nA + 1) * 3, (nA + 1) * 3 + 3);
      const fn = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]]);
      if (fn[0] * A[0] + fn[2] * A[2] > 0) for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; }
      const under = { positions, normals, uvs, indices: idx, weights: new Float32Array(nR * (nA + 1)), grid: { rows: nR, cols: nA }, field: null, hidden: null };
      // (luxe display: the concealed lacing's underlay is the outer cloth, not a dark reverse tab)
      if (LUX) under.faceSwap = new Float32Array(nR * (nA + 1)).fill(1);
      const clipped = clipPart(under, (x, y, z) => GAP - armClear([x, y, z]));
      clipped.underlay = true;
      if (clipped.indices.length) parts.push(clipped);
    }
  }

  // ---- eyelets + criss-cross ribbon (the cord follows the surface over the underlay) ----
  const eyelets = [];
  const cordAt = (a, b, s, lift = 0.17) => {
    const y = lerp(a.y, b.y, s);
    const th = lerp(a.th, b.th, s);
    const r = Math.max(bodiceR(y, th), bodiceR(y, a.th * (1 - s) + b.th * s)) + lift + 0.12 * Math.sin(Math.PI * s);
    return [r * Math.cos(th), y, r * Math.sin(th)];
  };
  for (const sideTh of LUX ? [] : [0, Math.PI]) {
    const sg = sideTh === 0 ? 1 : -1;
    const pts = { front: [], back: [] };
    for (let y = Math.max(fit.waistY, lacingBot) + 1.0; y <= lacingTop - 1.2; y += ADJUSTERS['side-lacing'].eyeletSpacingCm) {
      const gh = Math.max(0, gapHalfAt(y));
      for (const fb of [1, -1]) {
        const th = thAtArc(y, sideTh, sg * fb, gh + 0.75);
        const r = bodiceR(y, th) + 0.06;
        const p = [r * Math.cos(th), y, r * Math.sin(th)];
        // eyelet ring
        const loop = [];
        const tU = norm3([-Math.sin(th), 0, Math.cos(th)]);
        for (let q = 0; q < 10; q++) {
          const a = (q / 10) * TAU;
          loop.push([p[0] + (tU[0] * Math.cos(a)) * 0.3, p[1] + Math.sin(a) * 0.3, p[2] + (tU[2] * Math.cos(a)) * 0.3]);
        }
        if (armClear(p) > 0.9) addTube(metal, loop, 0.085, { closed: true, sides: 5 });
        eyelets.push(p);
        (fb > 0 ? pts.front : pts.back).push({ p, y, th });
      }
    }
    const segs = (a, b) => { const out = []; for (let q = 0; q <= 10; q++) out.push(cordAt(a, b, q / 10)); return out; };
    const cord = (a, b) => {
      // drawn in runs that stay clear of the arm
      let run = [];
      for (const q of segs(a, b)) {
        if (armClear(q) > 0.45) run.push(q); else { if (run.length > 1) addTube(ribbon, run, 0.13, { sides: 4, flat: 0.4 }); run = []; }
      }
      if (run.length > 1) addTube(ribbon, run, 0.13, { sides: 4, flat: 0.4 });
    };
    for (let i = 0; i < pts.front.length - 1; i++) {
      cord(pts.front[i], pts.back[i + 1]);
      cord(pts.back[i], pts.front[i + 1]);
    }
    // bow at the top
    if (pts.front.length && armClear(cordAt(pts.front[pts.front.length - 1], pts.back[pts.back.length - 1], 0.5, 0.2)) > 3) {
      const a = pts.front[pts.front.length - 1]; const b = pts.back[pts.back.length - 1];
      const top = cordAt(a, b, 0.5, 0.2);
      const n = norm3([top[0], 0, top[2]]);
      const tng = norm3([-n[2], 0, n[0]]);
      for (const s of [1, -1]) {
        const loop = [];
        for (let q = 0; q <= 8; q++) {
          const a2 = (q / 8) * TAU;
          loop.push([top[0] + n[0] * 0.25 + tng[0] * s * (0.7 + 0.7 * Math.cos(a2)), top[1] + 0.45 * Math.sin(a2), top[2] + n[2] * 0.25 + tng[2] * s * (0.7 + 0.7 * Math.cos(a2))]);
        }
        addTube(ribbon, loop, 0.1, { sides: 4, flat: 0.4 });
        addTube(ribbon, [top, [top[0] + tng[0] * s * 0.5, top[1] - 3, top[2] + tng[2] * s * 0.5]].map((p) => [p[0] + n[0] * 0.25, p[1], p[2] + n[2] * 0.25]), 0.11, { sides: 4, flat: 0.4 });
      }
    }
  }
  // sleeve-join zips at the cap hems (both arms)
  const capJoinRow = capRows[capRows.length - 1];
  const kJ = fit.armAt(tJ);
  for (const sg of [1, -1]) {
    if (bare[sg] && !armlet[sg]) continue;
    addZip(zip, rowPoints(capJoinRow, capCols).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.c[0], kJ.c[1], kJ.c[2]], 0.14, capGaps);
  }
  // (luxe display: where a raised piping draws the front princess line, the flat seam shadow beside it goes)
  // (round 2: luxe draws no flat seam lines at all; on satin or metal they read as scratches)
  if (designTrims && !LUX) for (const pts of designTrims.seams) addSeamLine(seam, pts, (k, p) => [0, p[1], 0]);
  if (capOpen > 0.3) {
    for (const sg of [1, -1]) if (!bare[sg]) addOpeningEdges(stitch, capRows.slice(DOME).map((r) => ({ p: (q) => [sg * r[3 * q], r[3 * q + 1], r[3 * q + 2]] })), capGaps);
  }
  const lacingGap = (y) => 2 * Math.max(0, gapHalfAt(y));
  // luxe display: a halter fastens through one polished ring at the front of the neck (the look's
  // hardware accent)
  const accents = {};
  if (LUX && neck.topEdge === 'halter' && !(neck.ring && neck.ring.high)) {
    const ring = trimSink();
    const yR = neck.ring ? neck.ring.y : lerp(fit.bustY + 3 * fit.s, neck.yN, 0.58);
    const rR = neck.ring ? neck.ring.r : 1.55;
    const zAt = (y) => { const pl = fit.polyAt(y); const rb = y <= ys[ys.length - 1] ? bodiceR(y, Math.PI / 2) : 0; const h = pl ? rayPoly(pl, 0, 1) : null; return Math.max(rb, h ? h.t + 0.3 : 0); };
    const loop = [];
    // the ring lies on the slope of the chest, tilted with it
    // (each point just proud of the chest below it; the body's sections stop at the neck base)
    const zMax = (y) => zAt(Math.min(y, fit.neckBaseY - 0.3));
    for (let q = 0; q < 32; q++) { const a = (q / 32) * TAU; const sy = Math.sin(a); const y = yR + rR * sy; loop.push([rR * Math.cos(a), y, zMax(y) + 0.5]); }
    addTube(ring, loop, 0.33, { closed: true, sides: 10 });
    accents[accentKeyOf(draft)] = ring;
  }
  if (LUX && designTrims && designTrims.piping.length) {
    const pipe = trimSink();
    for (const run of designTrims.piping) {
      // proud of the cloth along its outward normal (round the body axis), finer at its ends
      // (round 2: a low sculpted welt on the cloth, 1.1 cm wide and 0.3 cm high, not a round tube)
      const pts = run.map((p) => { const d = norm3([p[0], 0, p[2]]); return [p[0] + d[0] * 0.08, p[1], p[2] + d[2] * 0.08]; });
      addWelt(pipe, pts, 0.55, 0.3);
    }
    accents.accent = pipe;
  }
  return {
    parts, sleeveHeads:s3.detachable ? heads : null, trims: { metal, ribbon, zip, stitch, seam, ...accents, ...(zipCB.positions.length ? { zipCB } : {}) }, ringRows, cRef: bustC,
    surfaceRows: rowsW, surfaceCols: cols,
    topY: fit.torsoTopY, bottomY: HEM ? fit.waistY - HEM.max : yBot,
    ...(DZ ? { design: { hem: HEM, hemYAt, bare, armlet, neck: { kind: neck.kind, topEdge: neck.topEdge, collar: neck.collar }, drape: DR.name } } : {}),
    ...(DZ && tailSpan > 8 ? { motion: { field: 'skirt', topY: fit.waistY, hemY: fit.waistY - HEM.max } } : {}),
    ...(DZ ? { motionScale: DR.motion * CL.k.motion } : {}), // the cloth's own swing, as every other builder
    joinRings: { sleeve: { row: capJoinRow, t: tJ, circ: J } },
    lacing: { gapBustCm: lacingGap(fit.bustY), gapWaistCm: lacingGap(fit.waistY), maxGapCm: maxGap, eyelets: eyelets.length, topY: lacingTop, underlayHalfCm: underHalf },
    neckline: { kind: neck.kind, depthCm: neck.D, widthCm: neck.half * 2, yN: neck.yN },
    capRows, bodiceRadius: bodiceR, ...(SWF ? { shrinkWrapped: true } : {}), ...(SKIN && bare[1] && bare[-1] ? { onSkin: true } : {}), openCm: Math.max(capOpen, Math.max(lacingGap(fit.bustY), lacingGap(fit.waistY)) - maxGap),
  };
}

// ---------------------------------------------------------------------------
// (1B, contract C5) Builders by kind for pieces that hang on another one's join
// ---------------------------------------------------------------------------

/**
 * registerBuilder(kind, fn) sets the builder of a kind the standard builders do not draw
 * (fn(draft, fit, ctx) -> a module result or null when it can't be drawn) and returns the one it
 * replaced; fn null removes it. No kind has a default builder today.
 */
const KIND_BUILDERS = {};
export function registerBuilder(kind, fn) {
  if (typeof kind !== 'string' || !kind) throw new TypeError('registerBuilder: kind must be a string');
  const prev = KIND_BUILDERS[kind] || null;
  if (fn == null) delete KIND_BUILDERS[kind];
  else if (typeof fn === 'function') KIND_BUILDERS[kind] = fn;
  else throw new TypeError('registerBuilder: fn must be a function or null');
  return prev;
}

// ---------------------------------------------------------------------------
// Outfit
// ---------------------------------------------------------------------------

const BUILDERS = {
  tube: (d, fit, ctx) => (d.shape3d && d.shape3d.anchor === 'join:skirt-length' ? buildSkirtLength(d, fit, ctx) : buildSkirtBase(d, fit, ctx)),
  shorts: buildShorts,
  leg: buildTrouserLeg,
  bodice: buildBodice,
  sleeve: buildSleeve,
};

// the kinds the builders draw; a draft naming any other kind is not drawn by them, even
// when its shape3d borrows one of their types (1B, contract C5)
const BUILT_KINDS = new Set(['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg', 'bodice', 'sleeve']);
function typeOf(d) {
  if (d && typeof d.kind === 'string' && !BUILT_KINDS.has(d.kind)) return KIND_BUILDERS[d.kind] ? 'ext' : null;
  const t = d && d.shape3d && d.shape3d.type;
  if (BUILDERS[t]) return t;
  switch (d && d.kind) {
    case 'skirt-base': case 'skirt-length': return 'tube';
    case 'shorts-base': return 'shorts';
    case 'trouser-leg': return 'leg';
    case 'bodice': return 'bodice';
    case 'sleeve': return 'sleeve';
    default: return null;
  }
}

/** Body girths the adjusters see: profile params (+ delta), or the girths given. */
export function bodyGirths(profile, deltaCm = 0) {
  const p = (profile && profile.params) || {};
  const d = Number(deltaCm) || 0;
  const bust = num(p.bust, 90); const waist = num(p.waist, 70); const hip = num(p.hip, 96);
  return {
    bust, waist, hip,
    upperArm: num(p.upperArm, 0.31 * bust + 1),
    thigh: num(p.thigh, 0.6 * hip + 0.5),
    deltaCm: d,
  };
}

/**
 * What each module's fit check needs from the body itself (not just the
 * tape-measure girths): the body girth under each ring of an extension, the
 * arm at the bodice's cap edge, and whether the extension's base is worn.
 * extraDeltaCm: a body change the body shape doesn't show (a scan can't be
 * reshaped), applied in proportion (hips 1, thighs 0.6, arms 0.31).
 */
const BASE_OF = { 'skirt-length': 'skirt-base', 'trouser-leg': 'shorts-base', sleeve: 'bodice' };

/**
 * Which drafts the body wears at once: one lower base (skirt or shorts) and one bodice,
 * the last given winning, and one extension per join, on its own base when that base is
 * worn (an extension given with no base at all is still drawn, to look at). Two bases on
 * one body would sit in the same place (cloth through cloth), so the others are kept to
 * swap in, not drawn. Returns the worn indices, in order.
 */
export function wornDrafts(drafts) {
  const list = Array.isArray(drafts) ? drafts : [];
  const last = (pred) => list.findLastIndex((d) => d && pred(d.kind));
  const worn = [last((k) => k === 'skirt-base' || k === 'shorts-base'), last((k) => k === 'bodice')].filter((i) => i >= 0);
  const lower = (k) => k === 'skirt-base' || k === 'shorts-base';
  for (const [ext, base] of Object.entries(BASE_OF)) {
    // drawn only on its own base (as the page's wornModules). A lone one, with no base in its
    // place at all, is drawn to look at; never next to the other kind of base (cloth through cloth).
    if (!worn.some((i) => list[i].kind === base)) {
      if (list.some((d) => d && d.kind === base)) continue;
      if (lower(base) && worn.some((i) => lower(list[i].kind))) continue;
    }
    const i = last((k) => k === ext);
    if (i >= 0) worn.push(i);
  }
  // (1B, C5) a kind drawn by a registered builder: the last given of each such kind
  for (const k of new Set(list.filter((d) => d && KIND_BUILDERS[d.kind] && !BUILT_KINDS.has(d.kind)).map((d) => d.kind))) worn.push(last((x) => x === k));
  return worn.sort((a, b) => a - b);
}

/** The fit report entry for a draft that is kept to swap in (not drawn): says which piece is shown instead. */
function keptFit(f, d, list, worn) {
  const slot = d.kind === 'skirt-base' || d.kind === 'shorts-base' ? ['skirt-base', 'shorts-base'] : d.kind === 'bodice' ? ['bodice'] : [d.kind];
  const instead = worn.map((i) => list[i]).find((x) => slot.includes(x.kind));
  const label = d.label || d.kind;
  const baseIn = BASE_OF[d.kind] && list.some((x) => x && x.kind === BASE_OF[d.kind]);
  const why = (instead
    ? `kept to swap in, not drawn on the body: you wear one ${slot.length > 1 ? 'base' : NOUN[d.kind] || 'piece'} at a time, and the ${String(instead.label || instead.kind).toLowerCase()} is shown.`
    : `not drawn on the body: ${baseIn ? `its ${NOUN[BASE_OF[d.kind]]} is kept to swap in` : `it needs a ${NOUN[BASE_OF[d.kind]] || 'base'}`}.`);
  const rest = String(f.message || '').startsWith(`${label}: `) ? String(f.message).slice(label.length + 2) : String(f.message || '');
  return { ...f, shown: false, message: `${label}: ${why} ${rest.charAt(0).toUpperCase()}${rest.slice(1)}` };
}
/**
 * The outer radius of a built module round the vertical axis, as a function (th, y), between
 * heights yLo and yHi: the largest radius of its vertices near that angle and height (0 where
 * it has none). Used to keep one module clear of another worn over it.
 */
function surfaceRadius(arrays, yLo, yHi, NB = 256, YB = 0.25) {
  const NY = Math.max(1, Math.ceil((yHi - yLo) / YB) + 1);
  const grid = new Float64Array(NB * NY);
  const binOf = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * NB) % NB) + NB) % NB;
  for (const pos of arrays) {
    for (let i = 0; i < pos.length; i += 3) {
      const y = pos[i + 1];
      if (y < yLo - YB || y > yHi + YB) continue;
      const b = binOf(pos[i], pos[i + 2]); const r = Math.hypot(pos[i], pos[i + 2]);
      const q = clamp(Math.round((y - yLo) / YB), 0, NY - 1);
      const c = b * NY + q; if (r > grid[c]) grid[c] = r;
    }
  }
  // columns of cloth lie some way apart too (a few degrees round a waist): fill each row
  // round the circle between them, so no angle between two columns reads as bare
  for (let q = 0; q < NY; q++) {
    const filled = [];
    for (let b = 0; b < NB; b++) if (grid[b * NY + q] > 0) filled.push(b);
    if (!filled.length) continue;
    for (let k = 0; k < filled.length && filled.length > 1; k++) {
      const b0 = filled[k]; const b1 = filled[(k + 1) % filled.length];
      const span = (b1 - b0 + NB) % NB;
      if (span <= 1 || span > NB / 8) continue;
      // the larger of the two (a facet between them never stands further out)
      for (let t = 1; t < span; t++) grid[((b0 + t) % NB) * NY + q] = Math.max(grid[b0 * NY + q], grid[b1 * NY + q]);
    }
    // ... and each column counts a bin either side (a vertex sits anywhere in its bin)
    const row = Array.from({ length: NB }, (_, b) => grid[b * NY + q]);
    for (let b = 0; b < NB; b++) grid[b * NY + q] = Math.max(row[(b + NB - 1) % NB], row[b], row[(b + 1) % NB]);
  }
  // rows of cloth lie some way apart: fill each column between them (a straight line in y)
  for (let b = 0; b < NB; b++) {
    let last = -1;
    for (let q = 0; q < NY; q++) {
      if (!(grid[b * NY + q] > 0)) continue;
      if (last >= 0 && q - last > 1) for (let k = last + 1; k < q; k++) grid[b * NY + k] = lerp(grid[b * NY + last], grid[b * NY + q], (k - last) / (q - last));
      last = q;
    }
  }
  return (th, y) => {
    const b = binOf(Math.cos(th), Math.sin(th));
    const f = clamp((y - yLo) / YB, 0, NY - 1);
    return Math.max(grid[b * NY + Math.floor(f)], grid[b * NY + Math.ceil(f)]);
  };
}

/**
 * (1B) The outermost crossing of a mesh with the horizontal ray from the body's axis at (angle th,
 * height y): a function (th, y) -> radius, or -1 where the ray misses. Exact on the triangles
 * (surfaceRadius bins vertices and takes the largest, which stands up to a few mm proud).
 */
function outerRayCaster(P, I) {
  const NB = 360;
  const buckets = Array.from({ length: NB }, () => []);
  const angB = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * NB) % NB) + NB) % NB;
  for (let t = 0; t < I.length; t += 3) {
    const b0 = angB(P[3 * I[t]], P[3 * I[t] + 2]); const b1 = angB(P[3 * I[t + 1]], P[3 * I[t + 1] + 2]); const b2 = angB(P[3 * I[t + 2]], P[3 * I[t + 2] + 2]);
    let lo = Math.min(b0, b1, b2); let hi = Math.max(b0, b1, b2);
    if (hi - lo > NB / 2) { const l = hi; hi = lo + NB; lo = l; } // across the seam at -pi
    for (let b = lo; b <= hi; b++) buckets[b % NB].push(t);
  }
  return (th, y) => {
    const dx = Math.cos(th); const dz = Math.sin(th); let best = -1;
    for (const t of buckets[angB(dx, dz)]) {
      const a = 3 * I[t]; const b = 3 * I[t + 1]; const c = 3 * I[t + 2];
      const e1x = P[b] - P[a]; const e1y = P[b + 1] - P[a + 1]; const e1z = P[b + 2] - P[a + 2];
      const e2x = P[c] - P[a]; const e2y = P[c + 1] - P[a + 1]; const e2z = P[c + 2] - P[a + 2];
      // Moller-Trumbore with d = (dx, 0, dz), origin (0, y, 0)
      const px = -dz * e2y; const py = dz * e2x - dx * e2z; const pz = dx * e2y;
      const det = e1x * px + e1y * py + e1z * pz; if (Math.abs(det) < 1e-9) continue;
      const tx = -P[a]; const ty = y - P[a + 1]; const tz = -P[a + 2];
      const u = (tx * px + ty * py + tz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y; const qy = tz * e1x - tx * e1z; const qz = tx * e1y - ty * e1x;
      const w = (dx * qx + dz * qz) / det; if (w < 0 || u + w > 1) continue;
      const r = (e2x * qx + e2y * qy + e2z * qz) / det; if (r > best) best = r;
    }
    return best;
  };
}

/** The base an extension zips onto in this outfit: { circ, band, kind } of its join, or null. */
function baseJoinFor(list, d) {
  const bk = BASE_OF[d && d.kind];
  const base = bk ? list.find((x) => x && x.kind === bk) : null;
  const j = base ? providedJoin(base) : null;
  return j ? { circ: j.circ, band: base.band || null, kind: base.kind, label: base.label || base.kind } : null;
}

function fitContexts(list, fit, shortsShape, capCm, extraDeltaCm = 0) {
  const kinds = new Set(list.map((d) => d.kind));
  const dx = Number(extraDeltaCm) || 0;
  const tJ = sleeveJoinT(fit, capCm);
  // the arm grows less towards the wrist (the sleeve draft's elbow and wrist follow the upper arm at 0.75 and 0.35)
  const ap = fit.armPath;
  const grow = (t) => (!ap ? 1 : t <= 15 * ap.s ? 1 : t <= ap.L1 ? lerp(1, 0.75, (t - 15 * ap.s) / Math.max(1e-6, ap.L1 - 15 * ap.s)) : lerp(0.75, 0.35, clamp((t - ap.L1) / ap.L2, 0, 1)));
  const armG = (t) => { if (!fit.armAt) return NaN; const k = fit.armAt(t); return ellipsePerim(k.a, k.b) + ARM_PER_BUST * dx * grow(t); };
  return list.map((d) => {
    const c = {};
    if (BASE_OF[d.kind]) c.baseJoin = baseJoinFor(list, d);
    if (d.kind === 'skirt-length') {
      c.hasBase = kinds.has('skirt-base');
      c.bodyAlong = (dd) => { const g = fit.girthAt(fit.waistY - skirtJoinCm() - 0.97 * dd); return g > 0 ? g + dx : NaN; };
    } else if (d.kind === 'trouser-leg') {
      c.hasBase = kinds.has('shorts-base');
      // the leg under each ring, where the builder puts that ring (legLayout); a body change
      // grows the leg in proportion (the thigh 0.6 cm per cm of hip, the knee about half that)
      const { yJoin } = legJoinY(fit, shortsShape);
      const lay = legLayout(d, fit, yJoin);
      const legG = (y) => { const k = fit.legAt(y); return ellipsePerim(k.a, k.b); };
      const g0 = legG(yJoin);
      c.bodyAlong = (dd) => { const y = lay.yAt(dd); if (y < 4) return NaN; const b = legG(y); return b + THIGH_PER_HIP * dx * (g0 > 0 ? b / g0 : 1); };
    } else if (d.kind === 'sleeve') {
      c.hasBase = kinds.has('bodice');
      if (d.shape3d?.mini) { c.armAtCap=armG(tJ); return c; }
      // the arm under each ring, where the builder puts that ring (sleeveLayout)
      const lay = sleeveLayout(cleanRings(d.shape3d && d.shape3d.rings, [{ d: 0, circ: 37 }, { d: 45, circ: 24 }]), foldsOf(d));
      const tMax = fit.armPath ? fit.armPath.tEnd - 4 : Infinity;
      c.bodyAlong = (dd) => armG(Math.min(tJ + lay.axisAt(dd), tMax));
    } else if (d.kind === 'bodice') {
      c.armAtCap = armG(tJ);
    }
    return c;
  });
}

/**
 * Build every module of an outfit on one body.
 * drafts: module drafts with shape3d (garment-module contract).
 * profile: mannequin profile (or a scan profile with mannequin limbs).
 * opts: { girths } body girths for the adjusters (default from profile.params);
 * { reportDeltaCm } a body change to report on that the body shape doesn't
 * show (scans): the geometry is built for the body as it is.
 * Returns { modules: [{ index, kind, label, type, fit, mesh, trims, ringRows,
 *   cRef, topY, bottomY, joinRings, motion, openCm }], fits, bounds }.
 * Garments are drawn at their finished sizes; where the body needs more, the
 * module shows an opening (openCm) and its fit says 'tight'.
 */
/**
 * A bodice that falls below the waist (hip, tunic, mini, a long back) covers the top of the
 * lower pieces. Their faces above its hem (with 1.2 cm to spare) are not drawn, nor their trims
 * there (waist tabs, the waistband zip), so nothing under the bodice can poke through it.
 */
function hideCovered(built, fit) {
  const b = built.find((x) => x && x.type === 'bodice' && x.design && typeof x.design.hemYAt === 'function');
  if (!b) return;
  const hemYAt = b.design.hemYAt;
  const lowest = Math.min(...Array.from({ length: 24 }, (_, k) => hemYAt((k / 24) * TAU - Math.PI)));
  if (!(lowest < fit.waistY - BODICE_LAP_CM)) return; // only a bodice that laps well below the waist
  const covered = (P, v) => { const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2]; return y > hemYAt(Math.atan2(z, x)) + 1.2 && y < fit.waistY + 4; };
  const keep = (P, I) => {
    const out = [];
    for (let t = 0; t < I.length; t += 3) if (!(covered(P, I[t]) && covered(P, I[t + 1]) && covered(P, I[t + 2]))) out.push(I[t], I[t + 1], I[t + 2]);
    return out.length === I.length ? I : Uint32Array.from(out);
  };
  // what is left ends in whole squares of the mesh: their covered corners slide down to the line, so
  // the edge runs along the hem (Pieces apart shows it)
  const trimmed = (P, I) => {
    const to = new Map();
    for (let t = 0; t < I.length; t += 3) {
      const T = [I[t], I[t + 1], I[t + 2]];
      for (const v of T) {
        if (!covered(P, v)) continue;
        for (const u of T) {
          if (covered(P, u)) continue;
          const d = Math.hypot(P[3 * u] - P[3 * v], P[3 * u + 2] - P[3 * v + 2]); const was = to.get(v);
          if (!was || d < was.d) to.set(v, { u, d });
        }
      }
    }
    const moved = [...to].map(([v, { u }]) => {
      const line = hemYAt(Math.atan2(P[3 * v + 2], P[3 * v])) + 1.2; const y = P[3 * v + 1];
      const k = clamp((y - line) / Math.max(1e-6, y - P[3 * u + 1]), 0, 1);
      return [v, lerp(P[3 * v], P[3 * u], k), lerp(y, P[3 * u + 1], k), lerp(P[3 * v + 2], P[3 * u + 2], k)];
    });
    for (const [v, x, y, z] of moved) { P[3 * v] = x; P[3 * v + 1] = y; P[3 * v + 2] = z; }
  };
  for (const m of built) {
    if (!m || !['skirt-base', 'shorts-base', 'skirt-length', 'trouser-leg'].includes(m.kind)) continue;
    const P = m.mesh.positions; const all = m.mesh.indices;
    m.mesh.indices = keep(P, all);
    if (m.mesh.indices !== all) trimmed(P, m.mesh.indices);
    for (const [k, t] of Object.entries(m.trims)) {
      const I = keep(t.positions, t.indices);
      if (I !== t.indices) m.trims[k] = { ...t, indices: I };
    }
  }
}

/**
 * (2A) The edge band (BUILD C1 group 1): the triangles of a mesh's band vertices (parts marked
 * `band`: a clean rolled edge, a wrap's rolled open edges and hem) moved to the end of the index
 * buffer as group 1, so the preview draws them in side 1 on both surfaces.
 */
function bandGroups(mesh) {
  const B = mesh && mesh.band;
  if (!B) return;
  const I = mesh.indices; const a = []; const b = [];
  for (let t = 0; t < I.length; t += 3) (B[I[t]] && B[I[t + 1]] && B[I[t + 2]] ? b : a).push(I[t], I[t + 1], I[t + 2]);
  if (!b.length) { delete mesh.groups; return; }
  mesh.indices = Uint32Array.from(a.concat(b));
  mesh.groups = [{ start: 0, count: a.length, materialIndex: 0 }, { start: a.length, count: b.length, materialIndex: 1 }];
}

/**
 * The luxe display: concealed hardware (no zip teeth, join lines, tabs, eyelets or lacing
 * cord; a module may keep a deliberate accent as trims.accent) and one continuous surface
 * across each join: where two pieces meet on the same ring, their normals are averaged so the
 * join shades as one cloth (a skirt base and its length, shorts and legs, a cap and a sleeve).
 */
/** Finishes that read as metal (luxe display): luxe-materials / chrome-prints ids with metalness >= 0.75. */
const METAL_FINISHES = new Set(['lame', 'chrome', 'silver', 'gold', 'relief', 'thorn', 'flow', 'metallic', 'mirror']);
/**
 * (1B) Is a draft's outer face a metal? Reads the face's print or finish id (faces.side1.print,
 * faces.side1.finish, faces.finish, draft.finish): matte, satin, duchess, crepe and leather are not.
 */
export function metalOuter(draft) {
  const f = draft && draft.faces;
  const s1 = f && f.side1;
  const ids = [s1 && s1.finish, s1 && s1.print, f && f.finish, draft && draft.finish];
  return ids.some((id) => typeof id === 'string' && METAL_FINISHES.has(id.toLowerCase()));
}

/** (1B) A bodice cut that is the same on both sides (no one-shoulder, asymmetric hem or one-sided cut-out). */
function symmetricCut(DZ, neck) {
  if (!DZ) return true;
  if (neck && neck.topEdge === 'one-shoulder') return false;
  if (neck && (neck.bareSide === 'left' || neck.bareSide === 'right')) return false;
  const a = DZ.asym || {};
  if (a.side && a.side !== 'none') return false;
  if ((DZ.cutouts || []).some((c) => c && /left|right/.test(String(c.at || c.side || '')))) return false;
  if (DZ.wrap) return false;
  return true;
}

/**
 * (1B) Luxe display: the cut edges of a clipped part, smoothed along themselves. A cut through the
 * cloth's grid leaves an edge that steps a millimetre or two from one triangle to the next; under
 * a bare rolled edge (no binding over it) that read as a rippled neckline. Each cut vertex on the
 * part's boundary moves towards the mean of its two neighbours along the edge (Taubin lambda/mu, so
 * the edge does not shrink); corners (a turn over 35 degrees: a scoop starting, a V) stay put.
 */
/**
 * (FU2A) Weld a part's coincident vertex pairs (a closed split seam) where where(x, y, z): the
 * triangles of the later copy use the earlier one, which takes the mean normal and the cut flag of
 * either. The part is changed in place and returned; unused copies stay (they are not drawn).
 */
function weldCoincident(part, where) {
  const P = part.positions; const N = part.normals; const I = part.indices; const cut = part.cut;
  if (!I || !I.length) return part;
  const nV = P.length / 3; const seen = new Map(); const to = new Int32Array(nV).fill(-1);
  for (let v = 0; v < nV; v++) {
    const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    if (!where(x, y, z)) continue;
    const k = `${Math.round(x * 2000)},${Math.round(y * 2000)},${Math.round(z * 2000)}`;
    const w = seen.get(k);
    if (w === undefined) { seen.set(k, v); continue; }
    to[v] = w;
    const a = 3 * w; const b = 3 * v; const nx = N[a] + N[b]; const ny = N[a + 1] + N[b + 1]; const nz = N[a + 2] + N[b + 2]; const l = Math.hypot(nx, ny, nz);
    if (l > 0.2) { N[a] = nx / l; N[a + 1] = ny / l; N[a + 2] = nz / l; }
    if (cut && cut[v]) cut[w] = 1;
  }
  let n = 0;
  for (let i = 0; i < I.length; i++) if (to[I[i]] >= 0) { I[i] = to[I[i]]; n++; }
  if (n) {
    // a triangle that collapsed onto a welded pair goes
    const out = [];
    for (let t = 0; t < I.length; t += 3) if (I[t] !== I[t + 1] && I[t + 1] !== I[t + 2] && I[t] !== I[t + 2]) out.push(I[t], I[t + 1], I[t + 2]);
    part.indices = Array.isArray(I) ? out : (I.constructor === Uint32Array ? Uint32Array.from(out) : out);
  }
  return part;
}

/** The larger of two, rounded over `k` where they cross. */
const roundMax = (a, b, k) => { const h = clamp(0.5 + (b - a) / (2 * k), 0, 1); return lerp(a, b, h) + k * h * (1 - h); };
/** Lays the cloth round a bare armhole down to BARE_LIES_CM over the drawn shoulder F, along the shoulder's own normal. */
function settleBare(part, F, fit, bareSide) {
  const P = part.positions; const mask = new Uint8Array(P.length / 3); let any = false; const h = 0.05;
  for (let v = 0; v < mask.length; v++) {
    const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]]; if (!bareSide(p[0])) continue;
    const w = smooth01((p[1] - fit.armpitY - 1 * fit.s) / (4 * fit.s)) * smooth01((Math.abs(p[0]) - 7 * fit.s) / (4 * fit.s)); if (!(w > 0)) continue;
    let g = F.G(p); const over = g - BARE_LIES_CM; if (!(over > 0.02)) continue;
    const want = g - w * (over - 0.2 * (1 - Math.exp(-over / 0.2)));
    for (let it = 0; it < 3 && g - want > 0.01; it++) {
      const d = [0, 1, 2].map((e) => { const q = p.slice(); q[e] += h; return (F.G(q) - g) / h; }); const n = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (n < 0.05) break;
      for (let e = 0; e < 3; e++) p[e] -= ((g - want) * d[e]) / n;
      g = F.G(p);
    }
    for (let e = 0; e < 3; e++) P[3 * v + e] = p[e]; mask[v] = 1; any = true;
  }
  if (!any) return;
  const I = part.indices; const near = mask.slice();
  for (let t = 0; t < I.length; t += 3) if (mask[I[t]] || mask[I[t + 1]] || mask[I[t + 2]]) { near[I[t]] = 1; near[I[t + 1]] = 1; near[I[t + 2]] = 1; }
  recomputeNormals(part, Infinity, near);
}
function smoothCutEdges(part, iters = 6, cornerDeg = 35, free = null) {
  const P = part.positions; const I = part.indices; const cut = part.cut;
  if (!cut || !I || !I.length) return part;
  const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  const use = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(I[t + e], I[t + ((e + 1) % 3)]); use.set(k, (use.get(k) || 0) + 1); }
  const nb = new Map();
  for (const [k, c] of use) {
    if (c !== 1) continue;
    const a = Math.floor(k / 4194304); const b = k % 4194304;
    if (!cut[a] || !cut[b]) continue;
    (nb.get(a) || nb.set(a, []).get(a)).push(b);
    (nb.get(b) || nb.set(b, []).get(b)).push(a);
  }
  const vs = [];
  for (const [v, l] of nb) {
    if (l.length !== 2) continue;
    const [a, b] = l;
    const u = [P[3 * v] - P[3 * a], P[3 * v + 1] - P[3 * a + 1], P[3 * v + 2] - P[3 * a + 2]];
    const w = [P[3 * b] - P[3 * v], P[3 * b + 1] - P[3 * v + 1], P[3 * b + 2] - P[3 * v + 2]];
    const lu = Math.hypot(...u); const lw = Math.hypot(...w);
    if (lu < 1e-6 || lw < 1e-6) continue;
    const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (lu * lw);
    // (a corner; past the default 35 degrees only where `free` allows the harder smoothing)
    const lim = cornerDeg > 35 && free && !free(P[3 * v], P[3 * v + 1], P[3 * v + 2]) ? 35 : cornerDeg;
    if (cos < Math.cos((lim * Math.PI) / 180)) continue;
    vs.push([v, a, b]);
  }
  const step = (f) => {
    const next = vs.map(([v, a, b]) => [0, 1, 2].map((o) => P[3 * v + o] + f * ((P[3 * a + o] + P[3 * b + o]) / 2 - P[3 * v + o])));
    vs.forEach(([v], i) => { for (let o = 0; o < 3; o++) P[3 * v + o] = next[i][o]; });
  };
  for (let it = 0; it < iters; it++) { step(0.5); step(-0.53); }
  return part;
}

/**
 * (UA) A shrink-wrapped part without the triangles that face into the figure: where a cut runs
 * through the fold of the armpit's crease, a few triangles at the cut edge are turned over (their
 * face against the shoulder field's gradient) and read as pale flecks and ticks. `near(x, y, z)`
 * limits the cull to that region; the part's own winding is read from the majority of its faces.
 */
function dropFlipped(part, F, near, cosMax = -0.2) {
  const P = part.positions; const I = part.indices;
  if (!I || !I.length) return part;
  const nT = I.length / 3;
  const dots = new Float32Array(nT); const inR = new Uint8Array(nT);
  let pos = 0; let neg = 0;
  for (let t = 0; t < nT; t++) {
    const a = 3 * I[3 * t]; const b = 3 * I[3 * t + 1]; const c = 3 * I[3 * t + 2];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const ln = Math.hypot(...n); if (ln < 1e-12) continue;
    const m = [(P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3];
    const g = F.grad(m);
    const d = (n[0] * g[0] + n[1] * g[1] + n[2] * g[2]) / ln;
    dots[t] = d; if (d > 0) pos++; else neg++;
    inR[t] = near(m[0], m[1], m[2]) ? 1 : 0;
  }
  const sg = pos >= neg ? 1 : -1;
  const out = [];
  for (let t = 0; t < nT; t++) if (!(inR[t] && sg * dots[t] < cosMax)) out.push(I[3 * t], I[3 * t + 1], I[3 * t + 2]);
  if (out.length === I.length) return part;
  return { ...part, indices: Array.isArray(I) ? out : Uint32Array.from(out) };
}

/**
 * (UA) A part's vertex normals checked against its faces: a grid normal is taken from the grid's
 * neighbours, and where those were rays that ran on past the seam (cut off later) it could point
 * into the figure; luxeFinish's smoothing keeps a normal its neighbours oppose, so the cap's cut
 * edge at the back of the armpit kept two inward normals and lit as pale flecks. A normal more than
 * ~70 degrees off its faces' area-weighted normal takes that one; within `near` a normal still
 * facing into the shoulder field `F` takes the field's gradient (the bodice's fold in the crease).
 * Its faces are only asked where they can be trusted: smoothing a cut edge can carry a point just past
 * the grid's own (by 0.003 cm on the crew neck), and the slivers there turn over. Such faces oppose the
 * cloth round them; the point then keeps its own normal, or takes that cloth's. (It took the slivers':
 * the turned edge stood up on the outside, a dark fleck on the plain top's neckline.)
 */
function faceNormalsFix(part, F = null, near = null, cosMin = 0.35) {
  const P = part.positions; const N = part.normals; const I = part.indices;
  if (!N || !I || !I.length) return part;
  const acc = new Float64Array(N.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t]; const b = 3 * I[t + 1]; const c = 3 * I[t + 2];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (const v of [a, b, c]) for (let o = 0; o < 3; o++) acc[v + o] += n[o];
  }
  // the cloth round each point: its neighbours' faces with its own
  const wide = new Float64Array(N.length);
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const v = 3 * I[t + e]; for (let k = 0; k < 3; k++) for (let o = 0; o < 3; o++) wide[v + o] += acc[3 * I[t + k] + o]; }
  const along = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  for (let v = 0; v < N.length; v += 3) {
    const l = Math.hypot(acc[v], acc[v + 1], acc[v + 2]); if (l < 1e-12) continue;
    let f = [acc[v] / l, acc[v + 1] / l, acc[v + 2] / l]; const own = [N[v], N[v + 1], N[v + 2]];
    const round = [wide[v], wide[v + 1], wide[v + 2]];
    if (along(f, round) < 0) { const r = Math.hypot(...round); f = along(own, round) > cosMin * r ? own : round.map((x) => x / r); }
    else if (along(f, own) >= cosMin) f = own;
    // ... and in the armpit's fold, where the faces themselves turn over, the field's own normal
    if (F && near && near(P[v], P[v + 1], P[v + 2])) {
      const g = F.grad([P[v], P[v + 1], P[v + 2]]);
      if (f[0] * g[0] + f[1] * g[1] + f[2] * g[2] < cosMin) f = [g[0], g[1], g[2]];
    }
    N[v] = f[0]; N[v + 1] = f[1]; N[v + 2] = f[2];
  }
  return part;
}

/** A clipped part without its small disconnected pieces (each under `frac` of the largest's triangle count). */
function dropIslands(part, frac) {
  const I = part.indices; const nT = I.length / 3;
  if (!nT) return part;
  const nV = part.positions.length / 3;
  const parent = Int32Array.from({ length: nV }, (_, i) => i);
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  const P = part.positions;
  // vertices at the same place are one (a soft break duplicates them)
  const seen = new Map();
  for (let v = 0; v < nV; v++) { const k = `${Math.round(P[3 * v] * 50)},${Math.round(P[3 * v + 1] * 50)},${Math.round(P[3 * v + 2] * 50)}`; const o = seen.get(k); if (o === undefined) seen.set(k, v); else parent[find(v)] = find(o); }
  for (let t = 0; t < nT; t++) { const a = find(I[3 * t]); parent[find(I[3 * t + 1])] = a; parent[find(I[3 * t + 2])] = a; }
  const count = new Map();
  for (let t = 0; t < nT; t++) { const r = find(I[3 * t]); count.set(r, (count.get(r) || 0) + 1); }
  const big = Math.max(...count.values());
  if (count.size < 2) return part;
  const out = [];
  for (let t = 0; t < nT; t++) if (count.get(find(I[3 * t])) >= big * frac) out.push(I[3 * t], I[3 * t + 1], I[3 * t + 2]);
  return { ...part, indices: out };
}

/** The metal of a piece's one hardware accent (luxe display): soft gold on a warm cloth, else polished silver. */
function accentKeyOf(draft) {
  const c = draft && draft.faces && draft.faces.side1 && ((draft.faces.side1.colors && draft.faces.side1.colors[0]) || draft.faces.side1.color);
  const m = typeof c === 'string' && /^#?([0-9a-f]{6})$/i.exec(c.trim());
  if (!m) return 'accent';
  const v = parseInt(m[1], 16); const r = (v >> 16) / 255; const b = (v & 255) / 255;
  return r - b > 0.12 ? 'accentGold' : 'accent';
}

function luxeFinish(built) {
  const mods = built.filter(Boolean);
  for (const m of mods) {
    for (const k of Object.keys(m.trims)) if (k !== 'seam' && k !== 'accent' && k !== 'accentGold' && k !== 'zipCB') delete m.trims[k];
    // (1B) the slim centre-back zip of a back-zip design stays, as the module's zip line
    if (m.trims.zipCB) { m.trims.zip = m.trims.zipCB; delete m.trims.zipCB; }
  }
  const Q = 0.04; // cm: vertices this close are the same point of the join
  const key = (x, y, z) => `${Math.round(x / Q)},${Math.round(y / Q)},${Math.round(z / Q)}`;
  const map = new Map();
  mods.forEach((m, mi) => {
    const P = m.mesh.positions;
    for (let v = 0; v < P.length / 3; v++) {
      const k = key(P[3 * v], P[3 * v + 1], P[3 * v + 2]);
      let e = map.get(k);
      if (!e) { e = []; map.set(k, e); }
      e.push(mi, v);
    }
  });
  // welded groups that span modules (a join)
  // (SH2) ... and, in a shrink-wrapped top, coincident vertices within the one piece (the cap's top
  // split drawn shut): smoothed apart, each side of it took its own normal, a line down the cap)
  // (its sleeves too: their closed split is welded in buildSleeve, and the smoothing parted it again)
  const groups = []; const swTop = mods.some((m) => m.shrinkWrapped);
  for (const e of map.values()) {
    if (e.length < 4) continue;
    const own = !!mods[e[0]].shrinkWrapped || (swTop && mods[e[0]].kind === 'sleeve');
    let joins = false; for (let q = 2; q < e.length; q += 2) if (e[q] !== e[0]) joins = true;
    if (joins) { groups.push(e); continue; }
    if (!own) continue;
    // (within one piece only what faces the same way is one surface: the edge turned in at a hem lies on the
    // hem's own points and looks up, and averaged with it the hem lit in pale patches above the waist)
    const N = mods[e[0]].mesh.normals; const sides = [];
    for (let q = 0; q < e.length; q += 2) {
      const o = 3 * e[q + 1];
      const side = sides.find((g) => { const r = 3 * g[1]; return N[o] * N[r] + N[o + 1] * N[r + 1] + N[o + 2] * N[r + 2] > 0.5; });
      if (side) side.push(e[q], e[q + 1]); else sides.push([e[q], e[q + 1]]);
    }
    for (const g of sides) if (g.length >= 4) groups.push(g);
  }
  // smooth normals (3 passes over the triangles, as the preview does for reflective cloth), summed
  // across each join so both pieces end on the same normal; the preview then leaves them alone
  for (let pass = 0; pass < 3; pass++) {
    const accs = mods.map((m) => {
      const N = m.mesh.normals; const I = m.mesh.indices; const acc = Float32Array.from(N);
      for (let t = 0; t < I.length; t += 3) {
        const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
        for (let o = 0; o < 3; o++) { const na = N[3 * a + o]; const nb = N[3 * b + o]; const nc = N[3 * c + o]; acc[3 * a + o] += nb + nc; acc[3 * b + o] += na + nc; acc[3 * c + o] += na + nb; }
      }
      return acc;
    });
    for (const e of groups) {
      const A0 = accs[e[0]]; const o0 = 3 * e[1];
      let x = 0; let y = 0; let z = 0;
      for (let q = 0; q < e.length; q += 2) { const A = accs[e[q]]; const o = 3 * e[q + 1]; if (A[o] * A0[o0] + A[o + 1] * A0[o0 + 1] + A[o + 2] * A0[o0 + 2] < 0) continue; x += A[o]; y += A[o + 1]; z += A[o + 2]; }
      for (let q = 0; q < e.length; q += 2) { const A = accs[e[q]]; const o = 3 * e[q + 1]; if (A[o] * x + A[o + 1] * y + A[o + 2] * z < 0) continue; A[o] = x; A[o + 1] = y; A[o + 2] = z; }
    }
    mods.forEach((m, mi) => {
      const N = m.mesh.normals; const acc = accs[mi];
      for (let v = 0; v < N.length / 3; v++) {
        const x = acc[3 * v]; const y = acc[3 * v + 1]; const z = acc[3 * v + 2];
        if (x * N[3 * v] + y * N[3 * v + 1] + z * N[3 * v + 2] <= 0) continue;
        const l = Math.hypot(x, y, z) || 1;
        N[3 * v] = x / l; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l;
      }
    });
  }
  for (const m of mods) m.mesh.normalsSmoothed = true;
  for (const e of map.values()) {
    if (e.length < 4) continue;
    let multi = false;
    for (let q = 2; q < e.length; q += 2) if (e[q] !== e[0]) { multi = true; break; }
    if (!multi) continue;
    let nx = 0; let ny = 0; let nz = 0;
    const ref = mods[e[0]].mesh.normals; const r0 = 3 * e[1];
    for (let q = 0; q < e.length; q += 2) {
      const N = mods[e[q]].mesh.normals; const o = 3 * e[q + 1];
      // only normals facing the same way (an outer face, not the inside of a hem roll)
      if (N[o] * ref[r0] + N[o + 1] * ref[r0 + 1] + N[o + 2] * ref[r0 + 2] < 0.2) continue;
      nx += N[o]; ny += N[o + 1]; nz += N[o + 2];
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    for (let q = 0; q < e.length; q += 2) {
      const N = mods[e[q]].mesh.normals; const o = 3 * e[q + 1];
      if (N[o] * nx + N[o + 1] * ny + N[o + 2] * nz < 0) continue;
      N[o] = nx / l; N[o + 1] = ny / l; N[o + 2] = nz / l;
    }
  }
}

/**
 * Luxe display, trousers: cloth hangs from the seat and the hip, it does not cling to the top of
 * the thigh and flare again. Below the hip line, each point of a shorts base and its trouser legs
 * is pushed out (never in) to an envelope that falls from everything above it at no more than
 * HANG_SLOPE cm per cm, measured round each leg's own vertical axis; the inner side (towards the
 * other leg) is left alone. Coincident points move together, so joins stay closed.
 */
const HANG_SLOPE = 0.16;
function luxeHang(built, fit) {
  const mods = built.filter((m) => m && (m.kind === 'shorts-base' || m.kind === 'trouser-leg'));
  if (!mods.some((m) => m.kind === 'trouser-leg')) return;
  const yTop = fit.hipY + 1;
  const kK = fit.legAt(fit.kneeY + 8);
  const NB = 72; const YB = 1;
  let yMin = Infinity;
  for (const m of mods) { const P = m.mesh.positions; for (let v = 1; v < P.length; v += 3) yMin = Math.min(yMin, P[v]); }
  if (!(yMin < yTop)) return;
  const NY = Math.ceil((yTop - yMin) / YB) + 2;
  for (const side of [1, -1]) {
    const cx = side * Math.abs(kK.cx); const cz = kK.cz;
    const env = new Float64Array(NB * NY).fill(-Infinity);
    const binOf = (x, z) => { const a = Math.atan2(z - cz, x - cx); return ((Math.floor(((a + Math.PI) / TAU) * NB) % NB) + NB) % NB; };
    const outward = (x, z) => { const dx = x - cx; const dz = z - cz; const l = Math.hypot(dx, dz) || 1; return (dx / l) * side > -0.25; };
    // raw radii per (angle, height) from the visible cloth on this side
    for (const m of mods) {
      const P = m.mesh.positions; const H = m.mesh.hidden;
      for (let v = 0; v < P.length / 3; v++) {
        if (H && H[v]) continue;
        const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
        if (x * side < 0 || y > yTop + 1.5 || !outward(x, z)) continue;
        const iy = Math.max(0, Math.floor((yTop - y) / YB));
        if (iy >= NY) continue;
        const b = binOf(x, z); const r = Math.hypot(x - cx, z - cz);
        const k = b * NY + iy; if (r > env[k]) env[k] = r;
      }
    }
    // (looks round 2) no width below the hip: between the hip line and 12 cm under the crotch the
    // cloth stands out no further than it does at the hip (per angle round the leg's axis), so the
    // join of the shorts base and the trouser leg can never jut out as a ridge or a saddlebag
    {
      const capRows = Math.min(NY, Math.ceil(4 / YB));
      const yCapLo = fit.crotchY - 12;
      const cap = new Float64Array(NB).fill(-Infinity);
      for (let b = 0; b < NB; b++) for (let iy = 0; iy < capRows; iy++) cap[b] = Math.max(cap[b], env[b * NY + iy]);
      const capS = new Float64Array(NB);
      for (let b = 0; b < NB; b++) { let best = -Infinity; for (let d = -2; d <= 2; d++) best = Math.max(best, cap[((b + d + NB) % NB)] - Math.abs(d) * 0.2); capS[b] = best + 0.25; }
      for (const m of mods) {
        const P = m.mesh.positions; const H = m.mesh.hidden;
        let moved = false;
        for (let v = 0; v < P.length / 3; v++) {
          if (H && H[v]) continue;
          const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
          if (x * side < 0 || y > yTop - 3 || y < yCapLo - 6 || !outward(x, z)) continue;
          const c = capS[binOf(x, z)]; if (!Number.isFinite(c)) continue;
          const r = Math.hypot(x - cx, z - cz);
          if (!(r > c)) continue;
          // full from 3 cm under the hip to the cap's foot, fading out over the 6 cm below it
          const w = smooth01((yTop - 3 - y) / 3) * (y >= yCapLo ? 1 : smooth01((y - (yCapLo - 6)) / 6));
          const rr = r + (c - r) * w;
          P[3 * v] = cx + ((x - cx) / (r || 1)) * rr; P[3 * v + 2] = cz + ((z - cz) / (r || 1)) * rr;
          moved = true;
        }
        if (moved) m.luxeMoved = true;
      }
      for (let b = 0; b < NB; b++) for (let iy = capRows; iy < NY; iy++) {
        const y = yTop - iy * YB; if (y < yCapLo) break;
        const k = b * NY + iy; if (Number.isFinite(capS[b])) env[k] = Math.min(env[k], capS[b]);
      }
    }
    // the fall: envelope(y) = max(raw(y), envelope(y + 1) - slope), smoothed across angle
    for (let b = 0; b < NB; b++) for (let iy = 1; iy < NY; iy++) { const k = b * NY + iy; env[k] = Math.max(env[k], env[k - 1] - HANG_SLOPE * YB); }
    const sm = new Float64Array(env.length);
    for (let b = 0; b < NB; b++) for (let iy = 0; iy < NY; iy++) {
      let best = -Infinity;
      for (let d = -1; d <= 1; d++) { const e = env[((b + d + NB) % NB) * NY + iy] - Math.abs(d) * 0.35; if (e > best) best = e; }
      sm[b * NY + iy] = best;
    }
    for (const m of mods) {
      const P = m.mesh.positions; const H = m.mesh.hidden;
      let moved = false;
      for (let v = 0; v < P.length / 3; v++) {
        if (H && H[v]) continue;
        const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
        if (x * side < 0 || y > yTop || !outward(x, z)) continue;
        const iy = Math.floor((yTop - y) / YB);
        if (iy < 1 || iy >= NY) continue;
        const r = Math.hypot(x - cx, z - cz);
        // eased in over the first few cm below the hip, and only towards the outside
        const want = sm[binOf(x, z) * NY + iy] - 0.15;
        if (!(want > r)) continue;
        const w = smooth01((yTop - y) / 4);
        const rr = r + (want - r) * w;
        P[3 * v] = cx + ((x - cx) / (r || 1)) * rr; P[3 * v + 2] = cz + ((z - cz) / (r || 1)) * rr;
        moved = true;
      }
      if (moved) m.luxeMoved = true;
    }
  }
  // the crotch: tailored cloth bridges between the legs at the front and back, so the crotch
  // reads as a soft fold, not a V notch. Per height, the front (back) of both legs is pushed out
  // to the upper (lower) convex hull of the cloth's plan, fully at the cloth crotch and fading
  // out above and below it.
  const sh = mods.find((m) => m.kind === 'shorts-base');
  const yc = sh && sh.extra && Number.isFinite(sh.extra.yc) ? sh.extra.yc : fit.crotchY - 4.5;
  const yA = yc + 5; const yB = yc - 16;
  const NYc = Math.ceil(yA - yB) + 1;
  const pts = Array.from({ length: NYc }, () => []);
  for (const m of mods) {
    const P = m.mesh.positions; const H = m.mesh.hidden;
    for (let v = 0; v < P.length / 3; v++) {
      if (H && H[v]) continue;
      const y = P[3 * v + 1]; if (y > yA || y < yB) continue;
      pts[Math.min(NYc - 1, Math.floor(yA - y))].push(P[3 * v], P[3 * v + 2]);
    }
  }
  const hullOf = (arr, sign) => {
    // upper hull of (x, sign * z), as a polyline sorted by x
    const q = []; for (let i = 0; i < arr.length; i += 2) q.push([arr[i], sign * arr[i + 1]]);
    q.sort((a, b) => a[0] - b[0]);
    const h = [];
    for (const p of q) {
      while (h.length >= 2) { const a = h[h.length - 2]; const b = h[h.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0) h.pop(); else break; }
      h.push(p);
    }
    return h;
  };
  const hullAt = (h, x) => { for (let i = 1; i < h.length; i++) if (x <= h[i][0]) { const a = h[i - 1]; const b = h[i]; const t = (x - a[0]) / Math.max(1e-6, b[0] - a[0]); return lerp(a[1], b[1], t); } return null; };
  const hulls = pts.map((arr) => (arr.length > 12 ? [hullOf(arr, 1), hullOf(arr, -1)] : null));
  for (const m of mods) {
    const P = m.mesh.positions; const H = m.mesh.hidden;
    let moved = false;
    for (let v = 0; v < P.length / 3; v++) {
      if (H && H[v]) continue;
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      if (y > yA || y < yB) continue;
      const hh = hulls[Math.min(NYc - 1, Math.floor(yA - y))];
      if (!hh) continue;
      const kL = fit.legAt(Math.min(y, fit.crotchY - 1));
      if (Math.abs(x) > Math.abs(kL.cx) + 1) continue; // the inner halves of the legs only
      const w = y >= yc ? smooth01((yA - y) / (yA - yc)) : smooth01((y - yB) / (yc - yB));
      const front = z > kL.cz;
      const zh = hullAt(hh[front ? 0 : 1], x);
      if (zh == null) continue;
      const target = front ? zh - 0.1 : -zh + 0.1;
      if (front ? target > z : target < z) { P[3 * v + 2] = z + (target - z) * w; moved = true; }
    }
    if (moved) m.luxeMoved = true;
  }
  for (const m of mods) if (m.luxeMoved) recomputeNormals(m.mesh, fit.hipY + 2);
}

/**
 * Luxe display (looks round 2): the trouser legs leave the shorts base at exactly its width, per
 * angle round each leg's own axis, so the join reads as one cloth (no step in, no ridge). The leg's
 * top is eased out to the base's hem over 10 cm below the join; the base's hem only ever grows.
 */
function luxeJoinMatch(built, fit) {
  const sb = built.find((m) => m && m.kind === 'shorts-base');
  const tl = built.find((m) => m && m.kind === 'trouser-leg');
  if (!sb || !tl) return;
  const kK = fit.legAt(fit.kneeY + 8);
  const NB = 64;
  const yS = (() => { let lo = Infinity; const P = sb.mesh.positions; const H = sb.mesh.hidden; for (let v = 0; v < P.length / 3; v++) if (!(H && H[v])) lo = Math.min(lo, P[3 * v + 1]); return lo; })();
  if (!Number.isFinite(yS)) return;
  for (const side of [1, -1]) {
    const cx = side * Math.abs(kK.cx); const cz = kK.cz;
    const binOf = (x, z) => { const a = Math.atan2(z - cz, x - cx); return ((Math.floor(((a + Math.PI) / TAU) * NB) % NB) + NB) % NB; };
    const rS = new Float64Array(NB).fill(-Infinity);
    { const P = sb.mesh.positions; const H = sb.mesh.hidden;
      for (let v = 0; v < P.length / 3; v++) {
        if (H && H[v]) continue;
        const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
        if (x * side < 0 || y > yS + 2) continue;
        const b = binOf(x, z); rS[b] = Math.max(rS[b], Math.hypot(x - cx, z - cz));
      } }
    // inner bins (towards the other leg) are left alone: the crotch has its own pass
    const sm = new Float64Array(NB);
    for (let b = 0; b < NB; b++) { let best = -Infinity; for (let d = -1; d <= 1; d++) best = Math.max(best, rS[((b + d + NB) % NB)] - Math.abs(d) * 0.3); sm[b] = best; }
    const P = tl.mesh.positions; const H = tl.mesh.hidden;
    let moved = false;
    for (let v = 0; v < P.length / 3; v++) {
      if (H && H[v]) continue;
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      if (x * side < 0 || y > yS + 3 || y < yS - 12) continue;
      const dx = x - cx; const dz = z - cz; const r = Math.hypot(dx, dz) || 1;
      if ((dx / r) * side < -0.3) continue;
      const want = sm[binOf(x, z)] - 0.05;
      if (!(want > r)) continue;
      const w = 1 - smooth01((yS - y) / 12);
      const rr = r + (want - r) * w;
      P[3 * v] = cx + (dx / r) * rr; P[3 * v + 2] = cz + (dz / r) * rr;
      moved = true;
    }
    if (moved) tl.luxeMoved = true;
  }
  if (tl.luxeMoved) recomputeNormals(tl.mesh, fit.hipY + 2);
}

/**
 * Luxe display: relax the cloth in a height band (Taubin smoothing over the welded surface of
 * several pieces, so a crotch transition or a join reads as one smooth cloth, not a pucker).
 * Open edges (hems, slits, waist) stay put; nothing is drawn into the body (pushed back out
 * along the body's clearance gradient); hidden walls are dropped from the drawing.
 */
function luxeRelax(mods, fit, { yLo, yHi, iters = 20, feather = 4 }) {
  const clearOf = typeof (fit.profile && fit.profile.clearance) === 'function' ? (q) => fit.profile.clearance(q) : null;
  const Q = 0.04;
  const ids = new Map(); const ref = []; // welded id -> [[mod, v], ...]
  const vid = mods.map((m) => new Int32Array(m.mesh.positions.length / 3));
  mods.forEach((m, mi) => {
    const P = m.mesh.positions; const H = m.mesh.hidden;
    // hidden centre walls are never seen: drop their triangles so no sliver shows at a seam
    if (H && H.some((h) => h)) {
      const I = m.mesh.indices; const out = [];
      for (let t = 0; t < I.length; t += 3) if (!(H[I[t]] || H[I[t + 1]] || H[I[t + 2]])) out.push(I[t], I[t + 1], I[t + 2]);
      if (out.length !== I.length) m.mesh.indices = Uint32Array.from(out);
    }
    for (let v = 0; v < P.length / 3; v++) {
      const k = `${Math.round(P[3 * v] / Q)},${Math.round(P[3 * v + 1] / Q)},${Math.round(P[3 * v + 2] / Q)}`;
      let id = ids.get(k);
      if (id === undefined) { id = ref.length; ids.set(k, id); ref.push([]); }
      ref[id].push(mi, v); vid[mi][v] = id;
    }
  });
  const n = ref.length;
  const pos = new Float64Array(n * 3);
  for (let id = 0; id < n; id++) { const r = ref[id]; const P = mods[r[0]].mesh.positions; pos.set([P[3 * r[1]], P[3 * r[1] + 1], P[3 * r[1] + 2]], 3 * id); }
  // edges (and boundary edges: used by one triangle only)
  const edgeCount = new Map();
  const nb = Array.from({ length: n }, () => new Set());
  mods.forEach((m, mi) => {
    const I = m.mesh.indices;
    for (let t = 0; t < I.length; t += 3) for (let q = 0; q < 3; q++) {
      const a = vid[mi][I[t + q]]; const b = vid[mi][I[t + (q + 1) % 3]];
      if (a === b) continue;
      nb[a].add(b); nb[b].add(a);
      const k = a < b ? a * n + b : b * n + a;
      edgeCount.set(k, (edgeCount.get(k) || 0) + 1);
    }
  });
  const fixed = new Uint8Array(n);
  for (const [k, c] of edgeCount) if (c === 1) { fixed[Math.floor(k / n)] = 1; fixed[k % n] = 1; }
  const wt = new Float64Array(n);
  for (let id = 0; id < n; id++) {
    const y = pos[3 * id + 1];
    if (fixed[id] || y < yLo || y > yHi || !nb[id].size) continue;
    wt[id] = Math.min(smooth01((y - yLo) / feather), smooth01((yHi - y) / feather));
  }
  const tmp = new Float64Array(n * 3);
  const step = (lam) => {
    for (let id = 0; id < n; id++) {
      if (!wt[id]) continue;
      let sx = 0; let sy = 0; let sz = 0; let c = 0;
      for (const j of nb[id]) { sx += pos[3 * j]; sy += pos[3 * j + 1]; sz += pos[3 * j + 2]; c++; }
      const f = lam * wt[id];
      tmp[3 * id] = pos[3 * id] + f * (sx / c - pos[3 * id]);
      tmp[3 * id + 1] = pos[3 * id + 1] + f * 0.5 * (sy / c - pos[3 * id + 1]);
      tmp[3 * id + 2] = pos[3 * id + 2] + f * (sz / c - pos[3 * id + 2]);
    }
    for (let id = 0; id < n; id++) if (wt[id]) { pos[3 * id] = tmp[3 * id]; pos[3 * id + 1] = tmp[3 * id + 1]; pos[3 * id + 2] = tmp[3 * id + 2]; }
  };
  for (let it = 0; it < iters; it++) { step(0.55); step(-0.58); }
  // never into the body
  if (clearOf) {
    const need = GAP * 0.8;
    for (let id = 0; id < n; id++) {
      if (!wt[id]) continue;
      let p = [pos[3 * id], pos[3 * id + 1], pos[3 * id + 2]];
      for (let k = 0; k < 12; k++) {
        const c = clearOf(p);
        if (!(c < need)) break;
        const e = 0.05;
        const g = norm3([clearOf([p[0] + e, p[1], p[2]]) - clearOf([p[0] - e, p[1], p[2]]), clearOf([p[0], p[1] + e, p[2]]) - clearOf([p[0], p[1] - e, p[2]]), clearOf([p[0], p[1], p[2] + e]) - clearOf([p[0], p[1], p[2] - e])]);
        p = [p[0] + g[0] * (need - c + 0.02), p[1] + g[1] * (need - c + 0.02), p[2] + g[2] * (need - c + 0.02)];
      }
      pos[3 * id] = p[0]; pos[3 * id + 1] = p[1]; pos[3 * id + 2] = p[2];
    }
  }
  for (let id = 0; id < n; id++) {
    if (!wt[id]) continue;
    const r = ref[id];
    for (let q = 0; q < r.length; q += 2) { const P = mods[r[q]].mesh.positions; const v = r[q + 1]; P[3 * v] = pos[3 * id]; P[3 * v + 1] = pos[3 * id + 1]; P[3 * v + 2] = pos[3 * id + 2]; }
  }
  for (const m of mods) recomputeNormals(m.mesh, yHi + 1);
}

/**
 * (capsule proofs, round 3) a fitted skirt falls in one straight line from the hip to the hem. The
 * drafted rings followed the body below the hip (a hollow under the seat, a swell over the thigh),
 * which read as horizontal ripples, and the mini kicked out at the hem. For every angle round the
 * skirt the outer surface's radius between the hip line and the hem is replaced by a straight line
 * from the radius at the hip to the radius just above the hem (never wider at the hem than at the
 * hip); every vertex in that bin moves by the same amount, so the hem roll and slits keep their form.
 * Heights never change, so the hem stays level. Nothing is drawn into the body.
 */
function skirtStraight(mods, fit) {
  const NA = 96; const YB = 0.75;
  const yHip = fit.hipY + 1;
  let yMin = Infinity; let zs = 0; let zn = 0;
  for (const m of mods) {
    const P = m.mesh.positions;
    for (let v = 0; v < P.length / 3; v++) {
      const y = P[3 * v + 1]; yMin = Math.min(yMin, y);
      if (Math.abs(y - yHip) < 1.5) { zs += P[3 * v + 2]; zn++; }
    }
  }
  if (!(yMin < yHip - 4) || !zn) return;
  const cz = zs / zn;
  const NY = Math.ceil((yHip - yMin) / YB) + 2;
  const env = new Float64Array(NA * NY).fill(-1);
  const bin = (x, z) => ((Math.floor(((Math.atan2(z - cz, x) + Math.PI) / TAU) * NA) % NA) + NA) % NA;
  const yiOf = (y) => Math.round((yHip - y) / YB);
  for (const m of mods) {
    const P = m.mesh.positions; const H = m.mesh.hidden;
    for (let v = 0; v < P.length / 3; v++) {
      if (H && H[v]) continue;
      const y = P[3 * v + 1]; if (y > yHip + 0.4) continue;
      const yi = yiOf(y); if (yi < 0 || yi >= NY) continue;
      const a = bin(P[3 * v], P[3 * v + 2]); const r = Math.hypot(P[3 * v], P[3 * v + 2] - cz);
      if (r > env[yi * NA + a]) env[yi * NA + a] = r;
    }
  }
  // per angle: the radius at the hip and just above the hem, and the displacement of each row
  const disp = new Float64Array(NA * NY);
  const rHipA = new Float64Array(NA); const rHemA = new Float64Array(NA); const yiHemA = new Int32Array(NA);
  for (let a = 0; a < NA; a++) {
    let top = -1; let bot = -1;
    for (let yi = 0; yi < NY; yi++) if (env[yi * NA + a] > 0) { if (top < 0) top = yi; bot = yi; }
    if (top < 0 || bot - top < 6) { yiHemA[a] = -1; continue; }
    const hemRow = Math.max(top, bot - Math.round(2 / YB));
    const near = (yi) => { for (let k = 0; k < 4; k++) { if (yi - k >= 0 && env[(yi - k) * NA + a] > 0) return env[(yi - k) * NA + a]; if (yi + k < NY && env[(yi + k) * NA + a] > 0) return env[(yi + k) * NA + a]; } return -1; };
    rHipA[a] = near(top); rHemA[a] = near(hemRow); yiHemA[a] = bot;
  }
  // smooth the end radii round the skirt (a bin that caught a slit or seam edge would dent it)
  const smoothA = (arr) => { const o = Float64Array.from(arr); for (let a = 0; a < NA; a++) { let s = 0; let c = 0; for (let k = -2; k <= 2; k++) { const b = (a + k + NA) % NA; if (yiHemA[b] >= 0) { s += arr[b]; c++; } } if (c) o[a] = s / c; } return o; };
  const rHip = smoothA(rHipA); const rHem0 = smoothA(rHemA);
  for (let a = 0; a < NA; a++) {
    if (yiHemA[a] < 0) continue;
    const rHem = Math.min(rHem0[a], rHip[a]);
    const span = Math.max(1, yiHemA[a]);
    let last = 0;
    for (let yi = 0; yi < NY; yi++) {
      const t = clamp(yi / span, 0, 1);
      const target = lerp(rHip[a], rHem, t);
      const e = env[yi * NA + a];
      if (e > 0) last = target - e;
      // above the hip line nothing moves; it fades in over the first 3 cm below it
      disp[yi * NA + a] = last * smooth01((yi * YB) / 3);
    }
  }
  // smooth the displacement over the bins (no seams between angle bins)
  const d2 = Float64Array.from(disp);
  for (let yi = 0; yi < NY; yi++) for (let a = 0; a < NA; a++) {
    let s = 0; let c = 0;
    for (let k = -1; k <= 1; k++) for (let q = -1; q <= 1; q++) { const yy = yi + q; if (yy < 0 || yy >= NY) continue; s += disp[yy * NA + ((a + k + NA) % NA)]; c++; }
    d2[yi * NA + a] = s / c;
  }
  const clearOf = typeof (fit.profile && fit.profile.clearance) === 'function' ? (q) => fit.profile.clearance(q) : null;
  for (const m of mods) {
    const P = m.mesh.positions;
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      if (y > yHip) continue;
      const yf = (yHip - y) / YB; const y0 = clamp(Math.floor(yf), 0, NY - 1); const y1 = Math.min(NY - 1, y0 + 1); const fy = clamp(yf - y0, 0, 1);
      const a = bin(x, z);
      const dd = lerp(d2[y0 * NA + a], d2[y1 * NA + a], fy);
      const r = Math.hypot(x, z - cz) || 1;
      let nx = x + (x / r) * dd; let nz = z + ((z - cz) / r) * dd;
      if (clearOf) {
        // never into the body: pushed back out along the radius
        for (let k = 0; k < 8; k++) { const c = clearOf([nx, y, nz]); if (!(c < GAP * 0.8)) break; const rr = Math.hypot(nx, nz - cz) || 1; const add = GAP * 0.8 - c + 0.05; nx += (nx / rr) * add; nz += ((nz - cz) / rr) * add; }
      }
      P[3 * v] = nx; P[3 * v + 2] = nz;
    }
    recomputeNormals(m.mesh, yHip + 1);
  }
}

/**
 * (round 3) Luxe display: a waist-length bodice worn over a skirt or shorts base runs on into it as
 * one surface. The bodice's lowest 2.5 cm are laid onto the lower piece's outer surface (0.06 cm
 * proud of it, the very hem tucking 0.3 cm under it), blending from the bodice's own fit above, so
 * no step, ledge or edge line marks the waist; the shading follows the lower piece across it.
 */
function luxeWaistJoin(built, fit) {
  const bod = built.find((m) => m && m.kind === 'bodice');
  const low = built.find((m) => m && (m.kind === 'skirt-base' || m.kind === 'shorts-base'));
  if (!bod || !low || !(bod.bottomY > fit.waistY - 3)) return;
  let y0 = Infinity;
  { const Pb = bod.mesh.positions; for (let v = 1; v < Pb.length; v += 3) y0 = Math.min(y0, Pb[v]); }
  const yB = y0 + 3;
  const NA = 180; const YB = 0.25; const NY = Math.ceil((yB + 1 - (y0 - 1)) / YB) + 1;
  const env = new Float64Array(NA * NY).fill(-1);
  const envN = new Float64Array(NA * NY * 3);
  const P2 = low.mesh.positions; const H2 = low.mesh.hidden; const N2 = low.mesh.normals;
  const bin = (x, z) => ((Math.round(((Math.atan2(z, x) + Math.PI) / TAU) * NA) % NA) + NA) % NA;
  for (let v = 0; v < P2.length / 3; v++) {
    if (H2 && H2[v]) continue;
    const y = P2[3 * v + 1]; if (y < y0 - 1 || y > yB + 1) continue;
    const yi = Math.round((y - (y0 - 1)) / YB); const ai = bin(P2[3 * v], P2[3 * v + 2]);
    const r = Math.hypot(P2[3 * v], P2[3 * v + 2]);
    if (r > env[yi * NA + ai]) { env[yi * NA + ai] = r; for (let o = 0; o < 3; o++) envN[3 * (yi * NA + ai) + o] = N2[3 * v + o]; }
  }
  // fill empty bins round each row from their neighbours (the ring's points are sparser than the bins)
  for (let yi = 0; yi < NY; yi++) {
    for (let pass = 0; pass < 6; pass++) {
      for (let ai = 0; ai < NA; ai++) {
        if (env[yi * NA + ai] > 0) continue;
        const l = env[yi * NA + ((ai + NA - 1) % NA)]; const r = env[yi * NA + ((ai + 1) % NA)];
        const il = yi * NA + ((ai + NA - 1) % NA); const ir = yi * NA + ((ai + 1) % NA); const ic = yi * NA + ai;
        if (l > 0 && r > 0) { env[ic] = (l + r) / 2; for (let o = 0; o < 3; o++) envN[3 * ic + o] = envN[3 * il + o] + envN[3 * ir + o]; } else if (l > 0 || r > 0) { const is = l > 0 ? il : ir; env[ic] = env[is]; for (let o = 0; o < 3; o++) envN[3 * ic + o] = envN[3 * is + o]; }
      }
    }
  }
  const lowR = (x, y, z) => {
    const yf = (y - (y0 - 1)) / YB; const yi = clamp(Math.floor(yf), 0, NY - 2); const t = clamp(yf - yi, 0, 1);
    const ai = bin(x, z);
    let best = -1;
    for (const dy of [0, 1]) { const r = env[(yi + dy) * NA + ai]; if (r > 0) best = best < 0 ? r : lerp(best, r, t); }
    return best;
  };
  const P = bod.mesh.positions; let moved = false;
  for (let v = 0; v < P.length / 3; v++) {
    const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    if (y > yB) continue;
    const R = lowR(x, Math.max(y, y0), z); const r = Math.hypot(x, z) || 1;
    if (!(R > 0) || Math.abs(r - R) > 2.5) continue;
    const w = smooth01((yB - y) / 3);
    const off = lerp(0.06, -0.3, smooth01((y0 + 0.5 - y) / 0.5));
    const rr = lerp(r, R + off, w);
    P[3 * v] = (x / r) * rr; P[3 * v + 2] = (z / r) * rr; moved = true;
  }
  if (!moved) return;
  recomputeNormals(bod.mesh, yB + 1);
  // the shading across the join: the bodice's normals turn to the lower piece's over the lap
  // (and fade back to its own 4 cm above), so a mirror cloth reflects one continuous surface
  let yTopLow = -Infinity; for (let v = 1; v < P2.length; v += 3) yTopLow = Math.max(yTopLow, P2[v]);
  const N = bod.mesh.normals;
  for (let v = 0; v < P.length / 3; v++) {
    const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    if (y > yB + 4) continue;
    const yq = Math.min(y, yTopLow - 0.1);
    const yi = clamp(Math.round((yq - (y0 - 1)) / YB), 0, NY - 1); const c = yi * NA + bin(x, z);
    if (!(env[c] > 0)) continue;
    let nx = envN[3 * c]; let ny = envN[3 * c + 1]; let nz = envN[3 * c + 2];
    const nl = Math.hypot(nx, ny, nz); if (nl < 1e-6) continue;
    nx /= nl; ny /= nl; nz /= nl;
    if (nx * N[3 * v] + ny * N[3 * v + 1] + nz * N[3 * v + 2] < 0) continue; // the other side of a roll
    const w = smooth01((yB + 4 - y) / 5);
    const mx = lerp(N[3 * v], nx, w); const my = lerp(N[3 * v + 1], ny, w); const mz = lerp(N[3 * v + 2], nz, w);
    const ml = Math.hypot(mx, my, mz) || 1;
    N[3 * v] = mx / ml; N[3 * v + 1] = my / ml; N[3 * v + 2] = mz / ml;
  }
  bod.mesh.normalsSmoothed = true;
}

/**
 * (1B) Luxe display: a bodice that runs on below the waist over a skirt or shorts base (a mini or
 * hip length) lies ONTO the base where it covers it, LAP_GAP_CM proud of the base's smoothed outer
 * surface, instead of standing off it on its own ease (the stepped shelf at its hem); below the
 * base's hem it falls from that hem at no more than HANG_SLOPE cm per cm (the build already hangs
 * it there, see buildOutfit; this only trues it up, in by at most 0.6 cm).
 * Only the bodice moves (the base, the drape's collider, is never touched). The move is one smooth
 * field over (angle, height), measured on the bodice's main cloth and applied to all its vertices,
 * so the rolled edges move with the cloth they finish. Only a close bodice moves (hip ease up to
 * 6 cm, no peplum flare, median standoff up to 2 cm): a relaxed or oversized one keeps its own fall.
 */
const LAP_GAP_CM = 0.1;
function luxeLongLap(built, fit) {
  const bod = built.find((m) => m && m.kind === 'bodice');
  const low = built.find((m) => m && (m.kind === 'skirt-base' || m.kind === 'shorts-base'));
  if (!bod || !low || !(bod.bottomY <= fit.waistY - 3)) return;
  const dz = bod.shape3d && bod.shape3d.design;
  if (!dz || !dz.ease || !(num(dz.ease.hipCm, 99) <= 6) || num(dz.flare, 1) > 1.05) return;
  const P2 = low.mesh.positions;
  let lowBot = Infinity; let lowTop = -Infinity;
  for (let v = 1; v < P2.length; v += 3) { lowBot = Math.min(lowBot, P2[v]); lowTop = Math.max(lowTop, P2[v]); }
  const yTop = Math.min(lowTop, fit.waistY);
  const Pb = bod.mesh.positions;
  const n0 = bod.parts && bod.parts[0] ? bod.parts[0].positions.length / 3 : Pb.length / 3;
  let bodBot = Infinity; for (let v = 0; v < n0; v++) bodBot = Math.min(bodBot, Pb[3 * v + 1]);
  const y0 = Math.min(lowBot, bodBot) - 1;
  const NA = 180; const YB = 0.5; const NY = Math.ceil((yTop + 1 - y0) / YB) + 1;
  const angOf = (a) => (a / NA) * TAU - Math.PI + TAU / (2 * NA);
  const binOf = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * NA) % NA) + NA) % NA;
  // the base's hem per angle (its lowest point), filled round the circle
  const hemY = new Float64Array(NA).fill(Infinity);
  for (let v = 0; v < P2.length / 3; v++) { const a = binOf(P2[3 * v], P2[3 * v + 2]); hemY[a] = Math.min(hemY[a], P2[3 * v + 1]); }
  for (let a = 0; a < NA; a++) if (!Number.isFinite(hemY[a])) hemY[a] = lowBot;
  // the base's outer surface on a grid (angle bin centres x YB rows), cast on all its triangles
  // (mesh.indices leaves out the faces the bodice covers; the parts keep them)
  const I2 = []; { let vo = 0; for (const part of low.parts || []) { for (const i of part.indices) I2.push(i + vo); vo += part.positions.length / 3; } }
  const cast = outerRayCaster(P2, I2.length ? I2 : low.mesh.indices);
  const SG = new Float64Array(NA * NY);
  for (let iy = 0; iy < NY; iy++) for (let a = 0; a < NA; a++) SG[iy * NA + a] = cast(angOf(a), y0 + iy * YB);
  // ... and smoothed over about 4 degrees and 2 cm (only cells on the cloth count)
  const SM = new Float64Array(NA * NY).fill(-1);
  for (let iy = 0; iy < NY; iy++) for (let a = 0; a < NA; a++) {
    if (!(SG[iy * NA + a] > 0)) continue;
    let s = 0; let n = 0;
    for (let dy = -2; dy <= 2; dy++) { const q = iy + dy; if (q < 0 || q >= NY) continue; for (let da = -2; da <= 2; da++) { const r = SG[q * NA + ((a + da + NA) % NA)]; if (r > 0) { s += r; n++; } } }
    SM[iy * NA + a] = s / n;
  }
  const sample = (G, th, y) => {
    const f = ((th + Math.PI) / TAU) * NA - 0.5; const a0 = Math.floor(f); const ta = f - a0;
    const g = clamp((y - y0) / YB, 0, NY - 1); const i0 = Math.min(Math.floor(g), NY - 2); const ty = g - i0;
    const A0 = ((a0 % NA) + NA) % NA; const A1 = (A0 + 1) % NA;
    let s = 0; let w = 0;
    for (const [i, A, k] of [[i0, A0, (1 - ta) * (1 - ty)], [i0, A1, ta * (1 - ty)], [i0 + 1, A0, (1 - ta) * ty], [i0 + 1, A1, ta * ty]]) { const r = G[i * NA + A]; if (r > 0 && k > 0) { s += r * k; w += k; } }
    return w > 1e-9 ? s / w : -1;
  };
  // the target: the smoothed surface, never inside the exact one, plus the gap
  const target = (th, y, a) => {
    const yy = clamp(y, hemY[a] + 0.1, lowTop - 0.1);
    return Math.max(sample(SM, th, yy), sample(SG, th, yy)) + LAP_GAP_CM;
  };
  const hemR = new Float64Array(NA);
  for (let a = 0; a < NA; a++) hemR[a] = target(angOf(a), hemY[a] + 0.75, a);
  // the move each main-cloth vertex wants, gathered on the grid
  const sum = new Float64Array(NA * NY); const cnt = new Float64Array(NA * NY);
  const gaps = [];
  const own = new Float64Array(n0).fill(NaN); // the exact move of each main-cloth vertex
  for (let v = 0; v < n0; v++) {
    const x = Pb[3 * v]; const y = Pb[3 * v + 1]; const z = Pb[3 * v + 2];
    if (y > yTop + 0.5) continue;
    const a = binOf(x, z); const r = Math.hypot(x, z);
    let d;
    if (y >= hemY[a]) {
      const t = target(Math.atan2(z, x), y, a); d = t - r;
      if (y < yTop - 2 && y > hemY[a] + 1) gaps.push(r - t);
    } else d = Math.max(-0.6, hemR[a] - HANG_SLOPE * (hemY[a] - y) - r); // (in by at most 0.6 cm: the build's hang stood a little proud)
    const k = clamp(Math.round((y - y0) / YB), 0, NY - 1) * NA + a;
    sum[k] += d; cnt[k]++; own[v] = d;
  }
  if (!gaps.length) return;
  gaps.sort((p, q) => p - q);
  if (gaps[Math.floor(gaps.length / 2)] > 2) return;
  const field = new Float64Array(NA * NY).fill(NaN);
  for (let k = 0; k < field.length; k++) if (cnt[k]) field[k] = sum[k] / cnt[k];
  // fill the empty cells: up and down each column (straight lines, the ends held), then round each row
  for (let a = 0; a < NA; a++) {
    let last = -1;
    for (let iy = 0; iy < NY; iy++) {
      const k = iy * NA + a; if (Number.isNaN(field[k])) continue;
      if (last < 0) for (let q = 0; q < iy; q++) field[q * NA + a] = field[k];
      else for (let q = last + 1; q < iy; q++) field[q * NA + a] = lerp(field[last * NA + a], field[k], (q - last) / (iy - last));
      last = iy;
    }
    if (last >= 0) for (let q = last + 1; q < NY; q++) field[q * NA + a] = field[last * NA + a];
  }
  for (let iy = 0; iy < NY; iy++) {
    for (let pass = 0; pass < NA; pass++) {
      let changed = false;
      for (let a = 0; a < NA; a++) {
        const k = iy * NA + a; if (!Number.isNaN(field[k])) continue;
        const l = field[iy * NA + ((a + NA - 1) % NA)]; const r = field[iy * NA + ((a + 1) % NA)];
        if (!Number.isNaN(l) || !Number.isNaN(r)) { field[k] = Number.isNaN(l) ? r : Number.isNaN(r) ? l : (l + r) / 2; changed = true; }
      }
      if (!changed) break;
    }
    for (let a = 0; a < NA; a++) if (Number.isNaN(field[iy * NA + a])) field[iy * NA + a] = 0;
  }
  // smoothed (3 x 3, twice): the move never makes a ridge of its own
  for (let pass = 0; pass < 2; pass++) {
    const src = field.slice();
    for (let iy = 0; iy < NY; iy++) for (let a = 0; a < NA; a++) {
      let s = 0; let n = 0;
      for (let dy = -1; dy <= 1; dy++) { const q = iy + dy; if (q < 0 || q >= NY) continue; for (let da = -1; da <= 1; da++) { s += src[q * NA + ((a + da + NA) % NA)]; n++; } }
      field[iy * NA + a] = s / n;
    }
  }
  const moveAt = (x, y, z) => {
    const f = ((Math.atan2(z, x) + Math.PI) / TAU) * NA - 0.5; const a0 = Math.floor(f); const ta = f - a0;
    const g = clamp((y - y0) / YB, 0, NY - 1); const i0 = Math.min(Math.floor(g), NY - 2); const ty = g - i0;
    const A0 = ((a0 % NA) + NA) % NA; const A1 = (A0 + 1) % NA;
    const at = (i, A) => field[i * NA + A];
    return lerp(lerp(at(i0, A0), at(i0, A1), ta), lerp(at(i0 + 1, A0), at(i0 + 1, A1), ta), ty);
  };
  // the main cloth moves exactly onto its target; every other vertex (rolled edges, seams) with
  // the main-cloth vertex nearest to it (within 1 cm), else with the smooth field
  const HC = 0.5; const hash = new Map();
  const hk = (x, y, z) => `${Math.floor(x / HC)},${Math.floor(y / HC)},${Math.floor(z / HC)}`;
  for (let v = 0; v < n0; v++) {
    if (Number.isNaN(own[v])) continue;
    const k = hk(Pb[3 * v], Pb[3 * v + 1], Pb[3 * v + 2]);
    const l = hash.get(k); if (l) l.push(v); else hash.set(k, [v]);
  }
  const nearMove = (x, y, z) => {
    const cx = Math.floor(x / HC); const cy = Math.floor(y / HC); const cz = Math.floor(z / HC);
    let best = 1; let d = null;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      const l = hash.get(`${cx + i},${cy + j},${cz + k}`); if (!l) continue;
      for (const v of l) { const q = Math.hypot(Pb[3 * v] - x, Pb[3 * v + 1] - y, Pb[3 * v + 2] - z); if (q < best) { best = q; d = own[v]; } }
    }
    return d;
  };
  const moves = new Float64Array(Pb.length / 3);
  for (let v = 0; v < Pb.length / 3; v++) {
    const x = Pb[3 * v]; const y = Pb[3 * v + 1]; const z = Pb[3 * v + 2];
    if (y > yTop) continue;
    let d = v < n0 ? own[v] : nearMove(x, y, z);
    if (d == null || Number.isNaN(d)) d = moveAt(x, y, z);
    moves[v] = d;
  }
  // the bodice's trims (a piping, the CB zip) move with the cloth under them
  const trimMoves = Object.values(bod.trims || {}).map((t) => {
    const T = t.positions; const m = new Float64Array(T.length / 3);
    for (let v = 0; v < m.length; v++) {
      const x = T[3 * v]; const y = T[3 * v + 1]; const z = T[3 * v + 2];
      if (y > yTop) continue;
      const d = nearMove(x, y, z);
      m[v] = d == null || Number.isNaN(d) ? moveAt(x, y, z) : d;
    }
    return [T, m];
  });
  const shiftOut = (A, v, d) => { const x = A[3 * v]; const z = A[3 * v + 2]; const r = Math.hypot(x, z) || 1; A[3 * v] = (x / r) * (r + d); A[3 * v + 2] = (z / r) * (r + d); };
  for (const [T, m] of trimMoves) for (let v = 0; v < m.length; v++) if (m[v]) shiftOut(T, v, m[v] * smooth01((yTop - 0.3 - T[3 * v + 1]) / 2.5));
  let moved = false;
  for (let v = 0; v < Pb.length / 3; v++) {
    const x = Pb[3 * v]; const y = Pb[3 * v + 1]; const z = Pb[3 * v + 2];
    if (y > yTop) continue;
    // full from 2.5 cm under the waist down, fading to nothing at the waist (the bodice's own fit above)
    const d = moves[v] * smooth01((yTop - 0.3 - y) / 2.5);
    if (!(Math.abs(d) > 1e-4)) continue;
    shiftOut(Pb, v, d); moved = true;
  }
  if (moved) recomputeNormals(bod.mesh, yTop + 1);
}

/** Smooth vertex normals from the triangles, for the vertices below yMax (keeps each normal's side). */
/** Drop the triangles of hidden vertices (centre walls inside the body) from a mesh's drawing. */
function dropHidden(mesh) {
  const H = mesh.hidden; if (!H || !H.some((x) => x)) return;
  const I = mesh.indices; const out = [];
  for (let t = 0; t < I.length; t += 3) if (!(H[I[t]] || H[I[t + 1]] || H[I[t + 2]])) out.push(I[t], I[t + 1], I[t + 2]);
  if (out.length !== I.length) mesh.indices = Uint32Array.from(out);
}

/** Per vertex of a mesh's legR/legL/skirt sheets (grids of many rows): 1 or -1, the side its triangles are wound to; 0 elsewhere. */
function sheetSides(mesh) {
  const G = [];
  for (const g of mesh.grids || []) if (g.rows > 6 && /^(leg[RL]|skirt)$/.test(g.field || '')) G.push({ start: g.start, count: g.rows * (g.cols + 1) });
  // a cut sheet (a shaped hem, a slit) is no grid any more, but one cloth all the same: without it
  // the vote fell back to each vertex's old normal, and a steep fold's sideways normal left a few
  // vertices facing in after the re-lay (small bright plates on a pale silk skirt)
  for (const t of mesh.tris || []) if (/^(leg[RL]|skirt)$/.test(t.field || '')) G.push({ start: t.start, count: t.count });
  if (!G.length) return null;
  const P = mesh.positions; const N = mesh.normals; const I = mesh.indices; const of = new Int32Array(P.length / 3); const votes = new Float64Array(G.length + 1); const all = new Float64Array(G.length + 1);
  G.forEach((g, k) => of.fill(k + 1, g.start, g.start + g.count));
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]]; const k = of[I[t]]; if (!k) continue;
    const n = cross([P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]]);
    const w = n[0] * N[a] + n[1] * N[a + 1] + n[2] * N[a + 2]; votes[k] += Math.sign(w); all[k]++;
  }
  const side = [...votes].map((v, k) => (all[k] && Math.abs(v) > 0.7 * all[k] ? Math.sign(v) : 0));
  return side.some(Boolean) ? Int8Array.from(of, (k) => side[k]) : null;
}

function recomputeNormals(mesh, yMax, only = null) {
  const P = mesh.positions; const N = mesh.normals; const I = mesh.indices;
  const sheet = sheetSides(mesh);
  const acc = new Float64Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    const ux = P[3 * b] - P[3 * a]; const uy = P[3 * b + 1] - P[3 * a + 1]; const uz = P[3 * b + 2] - P[3 * a + 2];
    const vx = P[3 * c] - P[3 * a]; const vy = P[3 * c + 1] - P[3 * a + 1]; const vz = P[3 * c + 2] - P[3 * a + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) {
      // a triangle wound against this vertex's normal belongs to the other side of a roll
      // (the main sheet of a leg or skirt is one cloth: its own winding says which side is out, however far a
      // deep fold has turned the cloth since its old normal was taken)
      const s = sheet && sheet[q] ? sheet[q] : nx * N[3 * q] + ny * N[3 * q + 1] + nz * N[3 * q + 2] >= 0 ? 1 : -1;
      acc[3 * q] += s * nx; acc[3 * q + 1] += s * ny; acc[3 * q + 2] += s * nz;
    }
  }
  for (let v = 0; v < P.length / 3; v++) {
    if (P[3 * v + 1] > yMax || (only && !only[v])) continue;
    const l = Math.hypot(acc[3 * v], acc[3 * v + 1], acc[3 * v + 2]);
    if (l < 1e-9) continue;
    N[3 * v] = acc[3 * v] / l; N[3 * v + 1] = acc[3 * v + 1] / l; N[3 * v + 2] = acc[3 * v + 2] / l;
  }
}

/** The join rings a piece shows (Show joins, hotspots): a bodice cut bare at the shoulder (shoulder
 *  none, or a halter or strapless neck, without armlets; the waistcoat) has no sleeve zip, so it
 *  draws no sleeve ring (the same rule as the page's kit and its missing-join refusal). */
function declaredRings(d, rings) {
  if (!rings) return {};
  const c = d && d.kind === 'bodice' && d.cut;
  const bare = c && c.shoulder && !c.shoulder.armlets && (c.shoulder.style === 'none' || (c.neck && ['halter', 'strapless'].includes(c.neck.style)));
  if (!bare || !rings.sleeve) return rings;
  const { sleeve, ...rest } = rings;
  return rest;
}
// ---------------------------------------------------------------------------
// (C2A) The capsule draw path: the puzzle on the cloth, soft AO and the explode data (K7)
// ---------------------------------------------------------------------------
//
// BUILD-CAPSULE §1.6 and §4 C2A 6-7. Run by buildOutfit on the capsule draw path, after every
// luxe pass, on the finished module meshes. Everything it adds is CLOTH (appended to the module's
// own mesh, so it takes the face that is out and turns with the piece): the thin tonal zip tape and
// its small self-covered pull at every join (never hidden), the faint stitch line of the waist lap,
// the waist tabs with two self-covered buttons on the skirt and shorts bases (below a top's lap, so
// they read with a top on), the side lacing (only with ctx.lacing 'show'), and an inward-turned
// rolled hem where a hem is open. Then, per module (K7): explode {axis, distCm}, zipTapes
// [{join, mesh}], labelAnchor, and the float attribute aoShade on the cloth.

// (founder, 23 Dec: "I don't want to see these bulky attachments, I want to see them being smooth")
// every join is a concealed zip: the two edges meet flush over it and only a fine seam shows
const ZIP_TAPE_CM = 0.3;     // the seam's width across the join (was a 0.6 tape)
const ZIP_LIFT_CM = 0.03;    // the seam lies this far over the cloth, flat (was a 0.1 crown)
const ZIP_TOOTH_CM = 0.28;   // the teeth: a ripple of the normal along the middle 0.3 cm (no metal)
const ZIP_TOOTH_EVEN = 0; // concealed: no teeth on the outside. Was 0.75: // (CU3) the teeth's even strength (the old beat's peaks were 1, its mean |sin| 0.64)
const ZIP_TONE_L = 2;        // the tape is this many L* off the face (darker on Pearl / Camel, lighter on Ink)
const ZIP_GROOVE = 0.55;     // how far the edges' shading turns in toward the seam
const ZIP_STEP_CM = 0.14;    // tape samples along the ring
const ZIP_PULLS = false;     // a concealed zip's pull is tucked inside: nothing hangs on the cloth
const PULL_W_CM = 0.85; const PULL_H_CM = 1.5; const PULL_LIFT_CM = 0.16;
// (CU3 repair 1) the sleeve join's pull, at the underarm, is shorter (0.9 cm): it hangs on the
// sleeve's inside face, toward the body, and with the arm out (the stage's 30 degrees) the 1.5 cm
// pull reached down past the bodice's side into the gap that opens between the arm and the trunk,
// seen edge-on from the front as a dark wedge with a light rim beside the sleeve (the live site's
// fuller underarm hid it). At 0.9 cm it stays up in the underarm, behind the bodice's side
const PULL_H_SLEEVE_CM = 0.9;
const LACE_CORD_R = 0.07; // (CFA, was 0.09) the lacing cord's radius
const TAB_FROM_SEAM_CM = 0.3; // (CFA, was -2.5) the tab starts nearer the side seam: past it the nub stood out of the silhouette
const TAB_H_CM = 2.0; const TAB_LIFT_CM = 0.06; const TAB_BELOW_WAIST_CM = 2.45; const TAB_UNDER_HEM_CM = 0.3; // (CFA TAB_H 1.6 -> 2.0)
const TAB_BUTTONS_CM = [1.6, 4.1, 6.6]; // the three button places in front of the side seam (as addWaistTabs)
const BUTTON_R_CM = 0.4; const BUTTON_H = 0.5; // a flat covered button (its dome half as high as before)
const STITCH_ABOVE_HEM_CM = 0.55; const STITCH_DASH_CM = 0.32; const STITCH_PITCH_CM = 0.55;
const LACE_ARC_CM = 0.8;     // each eyelet column this far either side of the side seam
// K7 explode: sleeves 6 cm out along the arm, lengths and legs 8 cm down, the top 4 cm up, bases 0
const APART_CM = { sleeve: 6, 'skirt-length': 8, 'trouser-leg': 8, bodice: 4, 'skirt-base': 0, 'shorts-base': 0 };
const JOIN_OF_KIND = { sleeve: 'sleeve', 'skirt-length': 'skirt-length', 'trouser-leg': 'trouser-leg' };
const BODICE_SEAM_CLOSE_CM = 1.0; // (CFA) the same for the bodice's seams (the neck-point notch)
const SEAM_CLOSE_CM = 1.5; // (C2A) a sleeve's top seam torn open less than this at the elbow is closed
// soft AO (shading.md §3.3 b): every term multiplies; the result is clamped to [AO_MIN, 1]
const AO_MIN = 0.55;

/** A cloth part from plain arrays (no grid): weights 0, so it never moves (joins and waists don't). */
function plainPart(pos, nrm, idx, uv = null) {
  const n = pos.length / 3;
  return {
    positions: Float32Array.from(pos), normals: Float32Array.from(nrm), indices: idx.slice(),
    uvs: uv ? Float32Array.from(uv) : new Float32Array(n * 2), weights: new Float32Array(n), grid: null, field: null, hidden: null,
  };
}

/** Append parts to a merged module mesh (as mergeParts would have laid them out). */
function appendParts(mesh, parts) {
  const add = parts.filter((p) => p && p.positions.length);
  if (!add.length) return [];
  const n0 = mesh.positions.length / 3;
  let nv = n0; let ni = mesh.indices.length;
  for (const p of add) { nv += p.positions.length / 3; ni += p.indices.length; }
  const grow = (A, k, Ctor, fill = 0) => { const B = new Ctor(nv * k); if (fill) B.fill(fill); if (A) B.set(A.subarray(0, Math.min(A.length, n0 * k))); return B; };
  const positions = grow(mesh.positions, 3, Float32Array); const normals = grow(mesh.normals, 3, Float32Array);
  const uvs = grow(mesh.uvs, 2, Float32Array); const weights = grow(mesh.weights, 1, Float32Array);
  const hidden = grow(mesh.hidden, 1, Uint8Array);
  const frames = mesh.frames ? grow(mesh.frames, 11, Float32Array, NaN) : null;
  const faceSwap = mesh.faceSwap ? grow(mesh.faceSwap, 1, Float32Array) : null;
  const band = mesh.band ? grow(mesh.band, 1, Uint8Array) : null;
  const indices = new Uint32Array(ni); indices.set(mesh.indices);
  let vo = n0; let io = mesh.indices.length;
  const ranges = [];
  for (const p of add) {
    const n = p.positions.length / 3;
    positions.set(p.positions, vo * 3); normals.set(p.normals, vo * 3); uvs.set(p.uvs, vo * 2);
    if (p.weights) weights.set(p.weights, vo);
    if (frames && p.frames) for (let v = 0; v < n; v++) frames.set(p.frames.subarray(11 * v, 11 * v + 11), 11 * (vo + v));
    for (let i = 0; i < p.indices.length; i++) indices[io + i] = p.indices[i] + vo;
    if (p.grid) mesh.grids.push({ start: vo, rows: p.grid.rows, cols: p.grid.cols, sign: p.grid.sign, motion: p.grid.motion, field: p.field, name: p.name || null, gaps: p.grid.gaps || [] });
    ranges.push([vo, vo + n]);
    vo += n; io += p.indices.length;
  }
  Object.assign(mesh, { positions, normals, uvs, weights, hidden, indices, vertexCount: nv });
  if (frames) mesh.frames = frames;
  if (faceSwap) mesh.faceSwap = faceSwap;
  if (band) mesh.band = band;
  return ranges;
}

/** A ring of a grid row as {p, n, down} per column (down: toward the next row, or away from it). */
function gridRing(mesh, g, row, towardRow) {
  const P = mesh.positions; const N = mesh.normals; const C1 = g.cols + 1;
  const out = [];
  for (let j = 0; j < g.cols; j++) {
    const v = g.start + row * C1 + j; const w = g.start + towardRow * C1 + j;
    out.push({
      p: [P[3 * v], P[3 * v + 1], P[3 * v + 2]], n: [N[3 * v], N[3 * v + 1], N[3 * v + 2]],
      down: norm3([P[3 * w] - P[3 * v], P[3 * w + 1] - P[3 * v + 1], P[3 * w + 2] - P[3 * v + 2]]), j,
    });
  }
  return out;
}

/** Faces of a strip wound so they look along `n` (the outer face out). */
function orientTris(pos, idx, from, nAt) {
  for (let t = from; t < idx.length; t += 3) {
    const a = idx[t]; const b = idx[t + 1]; const c = idx[t + 2];
    const e1 = [pos[3 * b] - pos[3 * a], pos[3 * b + 1] - pos[3 * a + 1], pos[3 * b + 2] - pos[3 * a + 2]];
    const e2 = [pos[3 * c] - pos[3 * a], pos[3 * c + 1] - pos[3 * a + 1], pos[3 * c + 2] - pos[3 * a + 2]];
    const f = cross(e1, e2); const n = nAt(a);
    if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) { idx[t + 1] = c; idx[t + 2] = b; }
  }
}

/**
 * The zip tape along a closed ring of the cloth (§1.6 1): ZIP_TAPE_CM wide, centred on the join,
 * a low rounded crown (ZIP_LIFT_CM), fine teeth by the normal only, sampled every ZIP_STEP_CM.
 * skip(p): leave a stretch out (a centre wall between two legs, never seen). Returns plain arrays
 * and the samples (for the pull).
 */
function zipTape(ring, skip = null) {
  const n = ring.length;
  const L = [0];
  for (let j = 1; j <= n; j++) { const a = ring[j - 1].p; const b = ring[j % n].p; L.push(L[j - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
  const tot = L[n];
  // (CU3) an even count, so the teeth (one tilt each way per pair of samples, see below) close round the ring
  const NS = 2 * Math.max(8, Math.ceil(tot / (2 * ZIP_STEP_CM)));
  const S = [];
  let j = 0;
  for (let k = 0; k < NS; k++) {
    const s = (k / NS) * tot;
    while (j < n - 1 && L[j + 1] < s) j++;
    const f = clamp((s - L[j]) / Math.max(1e-9, L[j + 1] - L[j]), 0, 1);
    const a = ring[j]; const b = ring[(j + 1) % n];
    const mix = (u, w) => [lerp(u[0], w[0], f), lerp(u[1], w[1], f), lerp(u[2], w[2], f)];
    S.push({ p: mix(a.p, b.p), n: norm3(mix(a.n, b.n)), down: norm3(mix(a.down, b.down)), s, j: f < 0.5 ? a.j : b.j });
  }
  const OFF = [-0.5, -0.25, 0, 0.25, 0.5].map((q) => q * ZIP_TAPE_CM);
  const pos = []; const nrm = []; const uv = []; const idx = [];
  const keep = S.map((q) => !(skip && skip(q.p)));
  for (let k = 0; k < NS; k++) {
    const q = S[k]; const prev = S[(k - 1 + NS) % NS]; const next = S[(k + 1) % NS];
    const T = norm3([next.p[0] - prev.p[0], next.p[1] - prev.p[1], next.p[2] - prev.p[2]]);
    const N = q.n;
    const dn = q.down[0] * N[0] + q.down[1] * N[1] + q.down[2] * N[2];
    const A = norm3([q.down[0] - dn * N[0], q.down[1] - dn * N[1], q.down[2] - dn * N[2]]);
    // (CU3) the teeth tilt the normal one way and then the other at alternate samples (a ZIP_TOOTH_CM
    // pitch at ZIP_STEP_CM = ZIP_TOOTH_CM / 2). Was sin(TAU * s / ZIP_TOOTH_CM): sampled at almost exactly
    // two samples a tooth it was an alias beat whose phase hung on the ring's length, so the teeth came
    // and went with a few hundredths of a cm of ring (gone on the 30 degree sleeve ring after close-up 3).
    const tooth = (k & 1) ? -ZIP_TOOTH_EVEN : ZIP_TOOTH_EVEN;
    for (const o of OFF) {
      const u = (Math.PI * o) / ZIP_TAPE_CM;
      const lift = ZIP_LIFT_CM;
      const slope = ZIP_GROOVE * Math.sin(2 * u); // the two edges turn in to each other: a fine seam
      pos.push(q.p[0] + A[0] * o + N[0] * lift, q.p[1] + A[1] * o + N[1] * lift, q.p[2] + A[2] * o + N[2] * lift);
      const t = Math.abs(o) <= ZIP_TAPE_CM * 0.26 ? 0.28 * tooth : 0;
      const nn = norm3([N[0] - A[0] * slope + T[0] * t, N[1] - A[1] * slope + T[1] * t, N[2] - A[2] * slope + T[2] * t]);
      nrm.push(nn[0], nn[1], nn[2]);
      uv.push(q.s, o);
    }
  }
  const W = OFF.length;
  for (let k = 0; k < NS; k++) {
    const k2 = (k + 1) % NS;
    if (!keep[k] || !keep[k2]) continue;
    for (let i = 0; i < W - 1; i++) { const a = k * W + i; const b = k2 * W + i; const c = a + 1; const d = b + 1; idx.push(a, b, c, b, d, c); }
  }
  orientTris(pos, idx, 0, (v) => [nrm[3 * v], nrm[3 * v + 1], nrm[3 * v + 2]]);
  return { pos, nrm, uv, idx, samples: S };
}

/** A small flat self-covered pull hanging from the tape at sample q (a rounded plate with a rim). */
function zipPull(q, sink, hCm = PULL_H_CM) {
  const N = q.n;
  const dn = q.down[0] * N[0] + q.down[1] * N[1] + q.down[2] * N[2];
  const A = norm3([q.down[0] - dn * N[0], q.down[1] - dn * N[1], q.down[2] - dn * N[2]]);
  const T = norm3(cross(N, A));
  const c = [0, 1, 2].map((o) => q.p[o] + A[o] * (ZIP_TAPE_CM * 0.25 + hCm * 0.5));
  const base = sink.pos.length / 3; const K = 18;
  const ringAt = (lift, k, s) => {
    const a = (k / K) * TAU; const cs = Math.cos(a); const sn = Math.sin(a);
    const e = 4; // a rounded rectangle (superellipse)
    const rx = (PULL_W_CM / 2) * s * Math.sign(cs) * Math.pow(Math.abs(cs), 2 / e); const ry = (hCm / 2) * s * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / e);
    return [0, 1, 2].map((o) => c[o] + T[o] * rx + A[o] * ry + N[o] * lift);
  };
  sink.pos.push(...c.map((v, o) => v + N[o] * (PULL_LIFT_CM + 0.03))); sink.nrm.push(...N); sink.uv.push(0, 0);
  for (const [lift, s] of [[PULL_LIFT_CM, 0.82], [PULL_LIFT_CM - 0.02, 1], [0.04, 1.04]]) {
    for (let k = 0; k < K; k++) {
      const p = ringAt(lift, k, s);
      const out = norm3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
      const w = s < 1 ? 0.15 : 0.75;
      const nn = norm3([N[0] * (1 - w) + out[0] * w, N[1] * (1 - w) + out[1] * w, N[2] * (1 - w) + out[2] * w]);
      sink.pos.push(...p); sink.nrm.push(...nn); sink.uv.push(k / K, lift);
    }
  }
  const from = sink.idx.length;
  for (let k = 0; k < K; k++) {
    const k2 = (k + 1) % K;
    sink.idx.push(base, base + 1 + k, base + 1 + k2);
    for (let r = 0; r < 2; r++) { const a = base + 1 + r * K + k; const b = base + 1 + r * K + k2; const cc = a + K; const d = b + K; sink.idx.push(a, cc, b, b, cc, d); }
  }
  orientTris(sink.pos, sink.idx, from, (v) => [sink.nrm[3 * v], sink.nrm[3 * v + 1], sink.nrm[3 * v + 2]]);
}

/** The cloth surface point at (angle th, height y) over a radius function, lifted along its radial. */
const onSurface = (rad, th, y, lift = 0) => { const r = rad(th, y) + lift; return [r * Math.cos(th), y, r * Math.sin(th)]; };

/** A domed self-covered button (cloth) at p facing radial n. */
function clothButton(sink, p, n, r = BUTTON_R_CM) {
  const N = norm3(n); const ref = Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const U = norm3(cross(ref, N)); const V = cross(N, U);
  const base = sink.pos.length / 3; const K = 14;
  sink.pos.push(p[0] + N[0] * 0.2 * BUTTON_H, p[1] + N[1] * 0.2 * BUTTON_H, p[2] + N[2] * 0.2 * BUTTON_H); sink.nrm.push(...N); sink.uv.push(0, 0);
  for (const [rr, h, w] of [[0.6, 0.17 * BUTTON_H, 0.3], [1, 0.07 * BUTTON_H, 0.7]]) {
    for (let k = 0; k < K; k++) {
      const a = (k / K) * TAU; const d = [0, 1, 2].map((o) => U[o] * Math.cos(a) + V[o] * Math.sin(a));
      sink.pos.push(...[0, 1, 2].map((o) => p[o] + d[o] * r * rr + N[o] * h));
      sink.nrm.push(...norm3([0, 1, 2].map((o) => N[o] * (1 - w) + d[o] * w))); sink.uv.push(Math.cos(a), Math.sin(a));
    }
  }
  const from = sink.idx.length;
  for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; sink.idx.push(base, base + 1 + k, base + 1 + k2); const a = base + 1 + k; const b = base + 1 + k2; sink.idx.push(a, a + K, b, b, a + K, b + K); }
  orientTris(sink.pos, sink.idx, from, (v) => [sink.nrm[3 * v], sink.nrm[3 * v + 1], sink.nrm[3 * v + 2]]);
}

/** A slim cloth tube (stitch dash, lacing cord) into a plain sink. */
function clothTube(sink, pts, radius, sides = 4) {
  const tmp = trimSink(); addTube(tmp, pts, radius, { sides });
  const base = sink.pos.length / 3;
  sink.pos.push(...tmp.positions); sink.nrm.push(...tmp.normals); for (let i = 0; i < tmp.positions.length / 3; i++) sink.uv.push(0, 0);
  // addTube winds its faces for the trim materials (seen from inside); cloth's front face is
  // its outer face, so each triangle is turned over
  const I = tmp.indices;
  for (let t = 0; t < I.length; t += 3) sink.idx.push(I[t] + base, I[t + 2] + base, I[t + 1] + base);
}
const newSink = () => ({ pos: [], nrm: [], uv: [], idx: [] });
const sinkPart = (s) => (s.pos.length ? plainPart(s.pos, s.nrm, s.idx, s.uv) : null);

/** The radius of a module's cloth round the body axis at (th, y) (vertex bins; see surfaceRadius). */
const radiusOf = (m, yLo, yHi) => surfaceRadius([m.mesh.positions], yLo, yHi, 192, 0.25);

/** Main grids of a module (its cloth tubes, not its hem rolls). */
const mainGrids = (m) => (m.mesh.grids || []).filter((g) => g.rows > 3 && g.name !== 'hem-roll');

/**
 * (C2A) Weld the normals across a grid's split columns where the split is closed (the sleeve's top
 * seam, the skirt's side vents, the legs' outer seams): gridNormals takes one-sided differences
 * there, so a closed seam shaded as a dark line down the piece. Coincident pairs share their mean
 * normal; the pairs are kept (mesh.weld) so the motion keeps them welded.
 */
function weldSplits(mesh, closeCm = 0) {
  const P = mesh.positions; const N = mesh.normals; const pairs = [];
  for (const g of mesh.grids || []) {
    const C1 = g.cols + 1;
    const cols = [...(g.gaps || [])].map((k) => [k, k + 1]);
    cols.push([0, g.cols]);
    for (let i = 0; i < g.rows; i++) for (const [ja, jb] of cols) {
      const a = g.start + i * C1 + ja; const b = g.start + i * C1 + jb;
      const d = Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]);
      if (d > 0.05) {
        // closeCm: a seam that tore a little where the arm bends (a sleeve's top seam at the elbow)
        // is closed again at its midpoint; a real vent (wider) stays open
        if (!(d < closeCm)) continue;
        for (let o = 0; o < 3; o++) { const m = (P[3 * a + o] + P[3 * b + o]) / 2; P[3 * a + o] = m; P[3 * b + o] = m; }
      }
      pairs.push(a, b);
    }
  }
  weldPairs(N, pairs);
  if (pairs.length) mesh.weld = Int32Array.from(pairs);
}
function weldPairs(N, pairs) {
  for (let k = 0; k < pairs.length; k += 2) {
    const a = 3 * pairs[k]; const b = 3 * pairs[k + 1];
    if (N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2] < 0.2) continue;
    const x = N[a] + N[b]; const y = N[a + 1] + N[b + 1]; const z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z) || 1;
    N[a] = N[b] = x / l; N[a + 1] = N[b + 1] = y / l; N[a + 2] = N[b + 2] = z / l;
  }
}

/** Drop a mesh's triangles that use any vertex of the given grids (the outward hem lips). */
function dropGridTris(mesh, grids) {
  if (!grids.length) return;
  const inG = (v) => grids.some((g) => v >= g.start && v < g.start + g.rows * (g.cols + 1));
  const I = mesh.indices; const out = [];
  for (let t = 0; t < I.length; t += 3) if (!(inG(I[t]) || inG(I[t + 1]) || inG(I[t + 2]))) out.push(I[t], I[t + 1], I[t + 2]);
  if (out.length !== I.length) mesh.indices = Uint32Array.from(out);
}

/** An inward rolled hem on a main grid's last row (post-pass: legs, the mini alone). */
function inwardHemOn(m, g) {
  const P = m.mesh.positions; const N = m.mesh.normals; const W = m.mesh.weights; const C1 = g.cols + 1;
  const last = g.start + (g.rows - 1) * C1;
  const edge = new Float64Array(g.cols * 3);
  for (let j = 0; j < g.cols; j++) for (let o = 0; o < 3; o++) edge[3 * j + o] = P[3 * (last + j) + o];
  const roll = inwardRoll(edge, g.cols, (j) => [N[3 * (last + j)], N[3 * (last + j) + 1], N[3 * (last + j) + 2]], [0, -1, 0], 0, 100, g.gaps || []);
  for (let i = 0; i < roll.grid.rows; i++) for (let j = 0; j <= g.cols; j++) roll.weights[i * C1 + j] = W[last + (j % g.cols)];
  if (m.mesh.frames) {
    roll.frames = new Float32Array(roll.positions.length / 3 * 11);
    for (let i = 0; i < roll.grid.rows; i++) for (let j = 0; j <= g.cols; j++) roll.frames.set(m.mesh.frames.subarray(11 * (last + (j % g.cols)), 11 * (last + (j % g.cols)) + 11), 11 * (i * C1 + j));
  }
  roll.field = g.field; roll.grid.motion = !!g.motion;
  return roll;
}

/**
 * (C4A) The round shoulder (BUILD-CAPSULE §4 C4A): a capsule top is laid inside the figure's round
 * shoulder line (mannequin.js shoulderRoundOf, the line the drawn form is laid on too) grown by the
 * cloth's clearance: the ledge over the arm root and the corner where it turned down the arm (the
 * square, padded shoulder) go, the slope from the neck runs on and rounds down over the deltoid.
 * Only the cloth above that line moves (the trims with it); its normals are taken again there.
 */
// (FU1A) cloth over the round line is eased onto [LINE, LINE + EASE) cm proud of it (order kept), so it
// never sits more than 0.9 cm proud (was laid flat at 0.75)
const BARE_LIES_CM = 0.55; const BARE_CLEAR_CM = 0.5; const BARE_PUSH_CM = 2.5; // a bare armhole's cloth over the drawn shoulder (cm), and the most it is moved out
const SKIN_OVER_CM = 0.25; const SKIN_KEEP_CM = 0.35; // the least a top laid on the line keeps over the drawn skin, and how layers keep their order there
const SHOULDER_LINE_CM = 0.15; const SHOULDER_EASE_CM = 0.15;
// (FU2A) the round line moves each vertex along the line's normal by its own amount, which folded a
// row over its neighbour here and there near the seam (a back face showing as a dark tick at the cap's
// front in the hanging pose): the moved cloth is relaxed (Taubin, interior vertices only, edges kept)
const SHOULDER_RELAX_ITERS = 3;
function relaxMoved(mesh, mask, iters) {
  const P = mesh.positions; const I = mesh.indices; const nV = P.length / 3;
  const use = new Map(); const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(I[t + e], I[t + ((e + 1) % 3)]); use.set(k, (use.get(k) || 0) + 1); }
  const edge = new Uint8Array(nV); const nb = Array.from({ length: nV }, () => null);
  for (const [k, c] of use) {
    const a = Math.floor(k / 4194304); const b = k % 4194304;
    if (c === 1) { edge[a] = 1; edge[b] = 1; }
    if (mask[a] || mask[b]) { (nb[a] || (nb[a] = [])).push(b); (nb[b] || (nb[b] = [])).push(a); }
  }
  const vs = []; for (let v = 0; v < nV; v++) if (mask[v] && !edge[v] && nb[v] && nb[v].length >= 3) vs.push(v);
  const tmp = new Float64Array(vs.length * 3);
  const step = (lam) => {
    vs.forEach((v, q) => { const n = nb[v]; let x = 0; let y = 0; let z = 0; for (const w of n) { x += P[3 * w]; y += P[3 * w + 1]; z += P[3 * w + 2]; } x /= n.length; y /= n.length; z /= n.length; tmp[3 * q] = P[3 * v] + lam * (x - P[3 * v]); tmp[3 * q + 1] = P[3 * v + 1] + lam * (y - P[3 * v + 1]); tmp[3 * q + 2] = P[3 * v + 2] + lam * (z - P[3 * v + 2]); });
    vs.forEach((v, q) => { P[3 * v] = tmp[3 * q]; P[3 * v + 1] = tmp[3 * q + 1]; P[3 * v + 2] = tmp[3 * q + 2]; });
  };
  for (let it = 0; it < iters; it++) { step(0.5); step(-0.53); }
}
function roundShoulders(m, fit) {
  const sr = fit.profile && fit.profile.shoulderRound;
  if (!m || !sr) return;
  // (FU1A) the round line drops away front and back (sr.depthDrop, as the drawn form's): laid onto
  // one line at every depth the cloth was a flat plate across the shoulder (the squared block with
  // a lit top in side views). And the cloth is eased down to just over the line rather than laid on
  // it: a point e cm over keeps D (1 - exp(-e / D)) of it, so cloth over cloth (the cap over the
  // bodice) stays in its order instead of meeting on one surface (shards and pin holes at the seam)
  const drop = typeof sr.depthDrop === 'function' ? sr.depthDrop : () => 0;
  const SKIN = fit.profile.shoulderField || null;
  const move = (P, mask) => {
    let n = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      let [ax, ny] = sr.round(Math.abs(x), y, SHOULDER_LINE_CM - drop(z));
      if (Math.abs(ax - Math.abs(x)) + Math.abs(ny - y) < 1e-4) continue;
      const e = Math.hypot(Math.abs(x) - ax, y - ny); const keep = (SHOULDER_EASE_CM * (1 - Math.exp(-e / SHOULDER_EASE_CM))) / e;
      ax += (Math.abs(x) - ax) * keep; ny += (y - ny) * keep;
      // never down through the skin: in front of the arm and behind it the line drops faster than the
      // drawn shoulder does (its field joins the arm to the trunk), so the cloth stops just over that
      const g0 = SKIN ? SKIN.G([Math.abs(x), y, z]) : 0;
      if (g0 > SKIN_OVER_CM) {
        const want = SKIN_OVER_CM + SKIN_KEEP_CM * (1 - Math.exp((SKIN_OVER_CM - g0) / SKIN_KEEP_CM));
        if (SKIN.G([ax, ny, z]) < want) {
          let lo = 0; let hi = 1; const x0 = Math.abs(x);
          for (let it = 0; it < 12; it++) { const q = (lo + hi) / 2; if (SKIN.G([x0 + (ax - x0) * q, y + (ny - y) * q, z]) < want) hi = q; else lo = q; }
          ax = x0 + (ax - x0) * lo; ny = y + (ny - y) * lo;
        }
      }
      P[3 * v] = Math.sign(x || 1) * ax; P[3 * v + 1] = ny; n++;
      if (mask) mask[v] = 1;
    }
    return n;
  };
  const mask = new Uint8Array(m.mesh.positions.length / 3);
  if (!move(m.mesh.positions, mask)) return;
  for (const t of Object.values(m.trims || {})) if (t && t.positions) move(t.positions, null);
  relaxMoved(m.mesh, mask, SHOULDER_RELAX_ITERS);
  // the moved cloth and a ring of its neighbours take their normals again
  // (CFA: two rings, so the crown's normals turn smoothly into the cloth round it: no flat lit plate)
  const I = m.mesh.indices; let near = mask.slice();
  for (let ring = 0; ring < 2; ring++) {
    const nx = near.slice();
    for (let t = 0; t < I.length; t += 3) if (near[I[t]] || near[I[t + 1]] || near[I[t + 2]]) { nx[I[t]] = 1; nx[I[t + 1]] = 1; nx[I[t + 2]] = 1; }
    near = nx;
  }
  recomputeNormals(m.mesh, Infinity, near);
}

/**
 * The capsule finish (K7). built: the outfit's modules (luxe passes done). ctx: buildOutfit's
 * context ({ luxe, lacing, tabs }).
 */
const WAIST_LAP_STITCH = false;
function capsuleFinish(built, fit, ctx) {
  const mods = built.filter((m) => m && BUILT_KINDS.has(m.kind));
  // (CFA) no opening-edge stitch dashes on the capsule in the finished view: along a sleeve's
  // underseam, the side seam and the cap they read as pale dotted lines on Ink and dark ticks on
  // Pearl (the waist lap's own stitch line is drawn in the cloth below)
  if (ctx.luxe) for (const m of mods) if (m.trims && m.trims.stitch) delete m.trims.stitch;
  // (SH2) a top shrink-wrapped onto the shoulder field is already inside the round line
  { const bd = mods.find((m) => m.kind === 'bodice'); if (bd && !bd.shrinkWrapped && !bd.onSkin) roundShoulders(bd, fit); }
  const by = (k) => mods.find((m) => m.kind === k) || null;
  const bodice = by('bodice'); const sleeve = by('sleeve');
  const skb = by('skirt-base'); const sl = by('skirt-length'); const sb = by('shorts-base'); const tl = by('trouser-leg');
  for (const m of mods) { m.zipTapes = []; m.zipRanges = []; m.puzzle = { zipTapes: 0, pulls: 0, tabs: 0, buttons: 0, eyelets: 0, stitches: 0, rolls: 0 }; }
  const { hemAt, hemY, NB } = topHemLine(bodice, fit);
  if (ctx.luxe) {
    // ---- inward rolled hems on the open hems the builders left with an outward lip ----
    if (tl) {
      dropGridTris(tl.mesh, (tl.mesh.grids || []).filter((g) => g.rows <= 3));
      const rolls = mainGrids(tl).map((g) => inwardHemOn(tl, g));
      appendParts(tl.mesh, rolls); tl.puzzle.rolls += rolls.length;
    }
    if (skb && !sl) {
      const g = mainGrids(skb)[0];
      if (g) { appendParts(skb.mesh, [inwardHemOn(skb, g)]); skb.puzzle.rolls++; }
    }
    if (sleeve) sleeve.puzzle.rolls = (sleeve.mesh.grids || []).filter((g) => g.name === 'hem-roll').length;
    // ---- zip tapes and pulls at every worn join (never hidden) ----
    const tapeOn = (ext, join, rings, pullPick, skip = null, pullCm = PULL_H_CM) => {
      const parts = []; const copy = newSink();
      for (const ring of rings) {
        const t = zipTape(ring, skip);
        const sink = { pos: t.pos.slice(), nrm: t.nrm.slice(), uv: t.uv.slice(), idx: t.idx.slice() };
        const q = pullPick(t.samples);
        if (q && ZIP_PULLS) { zipPull(q, sink, pullCm); ext.puzzle.pulls++; }
        parts.push(sinkPart(sink));
        // the K7 copy: the same tape, 0.03 cm proud, for a highlight or a tinted overlay
        const base = copy.pos.length / 3;
        for (let v = 0; v < sink.pos.length / 3; v++) { for (let o = 0; o < 3; o++) copy.pos.push(sink.pos[3 * v + o] + sink.nrm[3 * v + o] * 0.03); copy.nrm.push(sink.nrm[3 * v], sink.nrm[3 * v + 1], sink.nrm[3 * v + 2]); }
        for (const i of sink.idx) copy.idx.push(i + base);
      }
      // (C4A) the tape's vertices carry zipTone 1: the stage sets the tape ZIP_TONE_L off the face
      for (const [a, b] of appendParts(ext.mesh, parts)) (ext.zipRanges || (ext.zipRanges = [])).push([a, b]);
      ext.zipTapes.push({ join, mesh: { positions: Float32Array.from(copy.pos), normals: Float32Array.from(copy.nrm), indices: Uint32Array.from(copy.idx), userData: { zipTape: join, toneL: ZIP_TONE_L } } });
      ext.puzzle.zipTapes += rings.length;
    };
    // the sleeve join (10 cm below the shoulder point on the cap): the sleeves' first rows; the pull
    // at the underarm (the ring's seam column)
    if (sleeve && bodice) {
      const rings = (sleeve.mesh.grids || []).filter((g) => g.name === 'sleeve-right').map((g) => gridRing(sleeve.mesh, g, 0, 1));
      tapeOn(sleeve, 'sleeve', rings, (S) => S.find((q) => q.j === 0) || S[0], null, PULL_H_SLEEVE_CM);
    }
    // the skirt-length join (36 cm): the mini's last row; the pull at the left side seam (+x)
    if (sl && skb) {
      const g = mainGrids(skb)[0];
      if (g) tapeOn(sl, 'skirt-length', [gridRing(skb.mesh, g, g.rows - 1, g.rows - 2)].map((r) => r.map((q) => ({ ...q, down: q.down.map((v) => -v) }))), (S) => S.reduce((a, b) => (b.p[0] > a.p[0] ? b : a)));
    }
    // the trouser-leg join (6 cm below the crotch): each leg's first row; the pull at the outside
    // seam (as the skirt's, at the side); nothing on a centre wall between the legs
    if (tl && sb) {
      const rings = mainGrids(tl).filter((g) => g.cols === 65 || g.rows > 3).map((g) => gridRing(tl.mesh, g, 0, 1));
      tapeOn(tl, 'trouser-leg', rings, (S) => S.reduce((a, b) => (Math.abs(b.p[0]) > Math.abs(a.p[0]) ? b : a)), (p) => Math.abs(p[0]) < 0.35);
    }
    // ---- the waist lap: a faint stitch line along the top's hem ----
    // (FU1A) off: at every size the dashes read as stitch ticks along the hem (the founder's audit);
    // the lap reads by its own edge and shade
    if (WAIST_LAP_STITCH && bodice && (skb || sb)) {
      if (hemY.every(Number.isFinite)) {
        const rad = radiusOf(bodice, fit.waistY - 4, fit.waistY + 5);
        const sink = newSink();
        const ring = [];
        for (let k = 0; k < NB; k++) { const th = ((k + 0.5) / NB) * TAU - Math.PI; const y = (hemY[k] + hemY[(k + 1) % NB] + hemY[(k + NB - 1) % NB]) / 3 + STITCH_ABOVE_HEM_CM; ring.push(onSurface(rad, th, y, 0.035)); }
        // dashes along the ring
        const L = [0]; for (let k = 1; k <= NB; k++) { const a = ring[k - 1]; const b = ring[k % NB]; L.push(L[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); }
        const at = (s) => { let k = 0; while (k < NB - 1 && L[k + 1] < s) k++; const f = (s - L[k]) / Math.max(1e-9, L[k + 1] - L[k]); const a = ring[k]; const b = ring[(k + 1) % NB]; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)]; };
        for (let s = 0; s + STITCH_DASH_CM < L[NB]; s += STITCH_PITCH_CM) { clothTube(sink, [at(s), at(s + STITCH_DASH_CM / 2), at(s + STITCH_DASH_CM)], 0.03, 4); bodice.puzzle.stitches++; }
        appendParts(bodice.mesh, [sinkPart(sink)]);
      }
    }
    // ---- waist tabs on the skirt and shorts bases (§1.6 4): a tonal tab in the face cloth with two
    // self-covered buttons, below the top's lap so it reads with a top on ----
    if (ctx.tabs !== 'hide') for (const base of [skb, sb].filter(Boolean)) {
      const rad = radiusOf(base, fit.waistY - 9, fit.waistY + 1);
      const setting = (base.fit && base.fit.setting) || {};
      const sink = newSink();
      for (const side of [1, -1]) {
        const th0 = side > 0 ? 0 : Math.PI;
        // just under the top's hem at this side (over the buttons' arc), or below the waistband alone
        let hem = Infinity;
        if (bodice) for (let a = -3; a <= 8; a += 1) hem = Math.min(hem, hemAt(side > 0 ? th0 + a / 14 : th0 - a / 14));
        const yC = Number.isFinite(hem) ? Math.min(fit.waistY - TAB_BELOW_WAIST_CM, hem - TAB_H_CM / 2 - TAB_UNDER_HEM_CM) : fit.waistY - TAB_BELOW_WAIST_CM;
        const R0 = rad(th0, yC) || 14;
        const thAt = (arc) => (side > 0 ? th0 + arc / R0 : th0 - arc / R0);
        // the tab lies on the cloth, so it is lit as the cloth under it is (a level normal on the
        // sloping hip made it a dark patch)
        const clothN = (th, y) => {
          const a = onSurface(rad, th - 0.06, y); const b = onSurface(rad, th + 0.06, y); const c = onSurface(rad, th, y - 0.8); const d = onSurface(rad, th, y + 0.8);
          const n = norm3(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - c[0], d[1] - c[1], d[2] - c[2]]));
          return n[0] * Math.cos(th) + n[2] * Math.sin(th) < 0 ? [-n[0], -n[1], -n[2]] : n;
        };
        // (C4A) +x is the wearer's left (the 'waist-left' close-up): its tab follows leftButton, so
        // the drawing moves with the fit report's buttons 1-3 on the side the close-up shows
        const btn = clamp(Math.round(num(side > 0 ? setting.leftButton : setting.rightButton, 1)), 1, 3);
        const a0 = TAB_FROM_SEAM_CM; const a1 = TAB_BUTTONS_CM[btn - 1] + 0.75;
        const nA = 14; const nB = 4; const base0 = sink.pos.length / 3;
        for (let rI = 0; rI <= nB; rI++) {
          for (let c = 0; c <= nA; c++) {
            const arc = lerp(a0, a1, c / nA);
            const endT = clamp((arc - (a1 - 0.8)) / 0.8, 0, 1);
            const y = yC + (rI / nB - 0.5) * TAB_H_CM * Math.sqrt(Math.max(0, 1 - endT * endT * 0.85));
            const th = thAt(arc);
            const edge = rI === 0 || rI === nB || c === nA ? 0.6 : 1; // the tab's edges round down a little
            const p = onSurface(rad, th, y, TAB_LIFT_CM * edge);
            sink.pos.push(...p); sink.nrm.push(...clothN(th, y)); sink.uv.push(arc, y);
          }
        }
        const from = sink.idx.length;
        for (let rI = 0; rI < nB; rI++) for (let c = 0; c < nA; c++) { const a = base0 + rI * (nA + 1) + c; const b = a + 1; const cc = a + nA + 1; const d = cc + 1; sink.idx.push(a, b, cc, b, d, cc); }
        // the tab's lower edge: a slim roll down to the cloth, so it reads as a sewn strap
        const lip = []; for (let c = 0; c <= nA; c++) { const arc = lerp(a0, a1, c / nA); lip.push(onSurface(rad, thAt(arc), yC - TAB_H_CM / 2 - 0.02, TAB_LIFT_CM * 0.45)); }
        orientTris(sink.pos, sink.idx, from, (v) => [sink.nrm[3 * v], sink.nrm[3 * v + 1], sink.nrm[3 * v + 2]]);
        clothTube(sink, lip, 0.03, 5);
        // two self-covered buttons: the one it is fastened on (on the tab) and the next (on the band)
        const pair = btn === 3 ? [2, 3] : [btn, btn + 1];
        for (const b of pair) {
          const th = thAt(TAB_BUTTONS_CM[b - 1]);
          clothButton(sink, onSurface(rad, th, yC, b === btn ? TAB_LIFT_CM + 0.01 : 0.02), clothN(th, yC));
          base.puzzle.buttons++;
        }
        base.puzzle.tabs++;
      }
      // (CFA) the tab and its buttons are toned like the zip tape (a little lighter on Ink, darker on
      // Camel): on Ink they read as two black holes at full-figure size
      for (const [a, b] of appendParts(base.mesh, [sinkPart(sink)])) (base.zipRanges || (base.zipRanges = [])).push([a, b]);
    }
    // ---- side lacing on the tops (§1.6 5): only when asked (ctx.lacing 'show', the close-up) ----
    if (bodice && ctx.lacing === 'show') {
      const lac = (bodice.extra && bodice.extra.lacing) || {};
      const yTop = num(lac.topY, fit.bustY + 2) - 1.2; const yBot = fit.waistY + 1;
      const rad = radiusOf(bodice, yBot - 2, yTop + 2);
      const sink = newSink(); const cordSink = newSink(); const step = ADJUSTERS['side-lacing'].eyeletSpacingCm;
      for (const side of [1, -1]) {
        const th0 = side > 0 ? 0 : Math.PI;
        const ys = []; for (let y = yBot; y <= yTop; y += step) ys.push(y);
        // (C4A) the laced edges stand apart by the fit report's gap (open on a larger body, closed on
        // a smaller one): gapBustCm at the top, gapWaistCm at the waist, half to each column
        const ls = (bodice.fit && bodice.fit.setting) || {};
        const gB = clamp(num(ls.gapBustCm, 0), 0, 6); const gW = clamp(num(ls.gapWaistCm, gB), 0, 6);
        const gapAt = (y) => lerp(gW, gB, clamp((y - yBot) / Math.max(1, yTop - yBot), 0, 1));
        const eye = (y, s) => { const R = rad(th0, y) || 12; const th = th0 + (s * (LACE_ARC_CM + gapAt(y) / 2)) / R; return { th, p: onSurface(rad, th, y, 0.1) }; };
        for (const y of ys) for (const s of [-1, 1]) {
          const { th, p } = eye(y, s); const n = [Math.cos(th), 0, Math.sin(th)];
          // an eyelet: a flat self-covered ring
          const ref = [0, 1, 0]; const U = norm3(cross(ref, n)); const base0 = sink.pos.length / 3; const K = 10;
          for (const [r, h] of [[0.3, 0.05], [0.15, 0.1]]) for (let k = 0; k < K; k++) { const a = (k / K) * TAU; sink.pos.push(...[0, 1, 2].map((o) => p[o] + (U[o] * Math.cos(a) + ref[o] * Math.sin(a)) * r + n[o] * h)); sink.nrm.push(...n); sink.uv.push(0, 0); }
          const from = sink.idx.length;
          for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; sink.idx.push(base0 + k, base0 + k2, base0 + K + k, base0 + k2, base0 + K + k2, base0 + K + k); }
          orientTris(sink.pos, sink.idx, from, () => n);
          bodice.puzzle.eyelets++;
        }
        // the cord, criss-cross between the two columns (tonal: the face cloth)
        for (let i = 0; i + 1 < ys.length; i++) {
          for (const s of [-1, 1]) {
            // (C4A) the cord laid over the cloth (a straight chord sinks into it once the edges open)
            const A = eye(ys[i], s); const B = eye(ys[i + 1], -s);
            const cord = []; for (let k = 0; k <= 4; k++) { const t = k / 4; cord.push(onSurface(rad, lerp(A.th, B.th, t), lerp(ys[i], ys[i + 1], t), 0.18)); }
            clothTube(cordSink, cord, LACE_CORD_R, 5);
          }
        }
      }
      appendParts(bodice.mesh, [sinkPart(sink)]);
      // (CFA) the cord is toned like the zip tape (on Pearl a few L* darker): in the face's own tone
      // it read as white X-stitching
      if (cordSink.pos.length) for (const [a, b] of appendParts(bodice.mesh, [sinkPart(cordSink)])) (bodice.zipRanges || (bodice.zipRanges = [])).push([a, b]);
    }
  }
  apartData(mods, fit, ctx);
  // (CFA) the bodice too (1 cm): its shoulder seam's two split columns parted at the neck point after
  // roundShoulders (a dark notch on the crew top, both faces); a real vent (wider) stays open
  for (const m of mods) weldSplits(m.mesh, m.kind === 'sleeve' ? SEAM_CLOSE_CM : m.kind === 'bodice' ? BODICE_SEAM_CLOSE_CM : 0);
  aoShade(mods, fit, bodice ? hemAt : null);
  for (const m of mods) zipToneOn(m);
}

/**
 * K7: how each piece comes away from the look (Pieces apart) and where its label sits: explode
 * {axis, distCm}, labelAnchor. For the capsule and for the marketplace's designs alike.
 */
function apartData(mods, fit, ctx) {
  for (const m of mods) {
    const P = m.mesh.positions;
    const dist = APART_CM[m.kind] || 0;
    let axis = m.kind === 'bodice' ? [0, 1, 0] : [0, -1, 0];
    let extra = {};
    if (m.kind === 'sleeve' && fit.armAt && fit.armPath) {
      // one module carries both sleeves: axis is their shared direction (x = 0, down the arms);
      // axisRight is the wearer's left arm's (+x) own direction, mirrored in x for the other
      const k = fit.armAt(sleeveJoinT(fit, ctx.capSleeveCm || 10) + 6);
      const T = norm3(k.T);
      axis = norm3([0, T[1], T[2]]);
      // pull: the way a sleeve is put on, over the hand and up: the forearm bends forward, so it is not quite the upper arm's own
      const from = fit.armAt(sleeveJoinT(fit, ctx.capSleeveCm || 10) + 14).c, to = fit.armAt(Math.min(fit.armPath.tEnd - 4, 67)).c;
      const way = norm3([to[0] - from[0], to[1] - from[1], to[2] - from[2]]);
      extra = { axisRight: T, mirrorX: true, pull: { axis: norm3([0, way[1], way[2]]), axisRight: way } };
    }
    m.explode = { ...(m.explode || {}), axis, distCm: dist, ...extra };
    // the label's anchor: a point on the piece's front, world cm (before any explode)
    let best = -1; let bz = -Infinity;
    let yLo = m.bottomY; let yHi = m.topY;
    if (m.kind === 'bodice') { yLo = fit.bustY - 8; yHi = fit.bustY; } else if (m.kind === 'sleeve') { const mid = (m.topY + m.bottomY) / 2; yLo = mid - 3; yHi = mid + 3; } else { const mid = (m.topY + m.bottomY) / 2; yLo = mid - 2; yHi = mid + 2; }
    for (let v = 0; v < P.length / 3; v++) {
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      if (y < yLo || y > yHi) continue;
      if (m.kind === 'sleeve' ? x < 0 : Math.abs(x) > (m.kind === 'trouser-leg' ? 12 : 4)) continue;
      if (m.kind === 'trouser-leg' && x < 1) continue;
      if (z > bz) { bz = z; best = v; }
    }
    m.labelAnchor = best >= 0 ? [P[3 * best], P[3 * best + 1], P[3 * best + 2]] : [0, (m.topY + m.bottomY) / 2, 0];
  }
}

/**
 * (C4A) mesh.zipTone: one float per vertex, 1 on a zip tape (and its pull), 0 on the cloth. The
 * stage multiplies the tape's albedo so it reads ZIP_TONE_L off the face (darker on Pearl and
 * Camel, lighter on Ink and Oxblood): a fine seam on every face, never a stripe.
 */
function zipToneOn(m) {
  const n = m.mesh.positions.length / 3;
  const ranges = m.zipRanges || [];
  delete m.zipRanges;
  if (!ranges.length) { delete m.mesh.zipTone; return; }
  const t = new Float32Array(n);
  for (const [a, b] of ranges) t.fill(1, a, Math.min(b, n));
  m.mesh.zipTone = t;
  m.mesh.zipToneL = ZIP_TONE_L;
}

/**
 * A skirt tailor-hang.js can lay as one cut: a base without pleats, alone or with a smooth, level straight, pencil or
 * A-line length. (Not under a top that covers the fullest hip: that top was draped onto the skirt as it is.)
 */
function plainSkirt(built, fit) {
  const of = (kind) => built.find((m) => m && m.kind === kind);
  const top = of('bodice'); if (top) for (let v = 1; v < top.mesh.positions.length; v += 3) if (top.mesh.positions[v] < fit.hipY + 1) return false;
  const base = of('skirt-base'); const len = of('skirt-length'); if (!base || (base.shape3d.design && base.shape3d.design.pleats && base.shape3d.design.pleats.style !== 'none')) return false;
  if (!len) return true;
  const D = len.shape3d.design;
  return !!D && ['straight', 'pencil', 'a-line'].includes(D.silhouette) && D.folds === 'smooth' && !D.wrap && !D.tiers && !D.godets
    && (!D.hem || D.hem.shape === 'level') && (!D.asym || D.asym.side === 'none');
}

/** The lower edge of a base's lip hem, by angle round the body: its lowest cloth in each of 72 bins. */
function lipLine(base) {
  const NB = 72; const ys = new Float64Array(NB).fill(Infinity); const P = base.mesh.positions;
  const bin = (th) => ((Math.floor(((th + Math.PI) / TAU) * NB) % NB) + NB) % NB;
  for (let v = 0; v < P.length; v += 3) { const k = bin(Math.atan2(P[v + 2], P[v])); if (P[v + 1] < ys[k]) ys[k] = P[v + 1]; }
  return (th) => { const k = bin(th); return Math.min(ys[(k + NB - 1) % NB], ys[k], ys[(k + 1) % NB]); };
}

/**
 * A length zipped on under a base's lip lies under it. The two are built on one join ring and each
 * then follows the body in its own way, so at the zip they lay in one surface (the length came through
 * as a thin line round the skirt), and lower down the lip dipped in between the thighs behind the
 * length that hangs straight across them (the length came out over the lip at the front). So: the part
 * the lip covers goes in by the thickness of the two layers and comes back out below the lip's edge,
 * and the lip hangs on the length: from the zip down it runs, evenly all round, to LIP_OVER_CM outside it.
 */
const LIP_TUCK_CM = 0.35; const LIP_TUCK_OUT_CM = 2.5; const LIP_OVER_CM = 0.4;
function tuckUnderLip(built) {
  tuckLegsUnderLip(built);
  const base = built.find((m) => m && m.kind === 'skirt-base' && m.lipCm > 0);
  const len = base && built.find((m) => m && m.kind === 'skirt-length' && m.mesh);
  if (!len) return;
  const lipAt = lipLine(base); const P = len.mesh.positions;
  for (let v = 0; v < P.length; v += 3) {
    const x = P[v]; const z = P[v + 2]; const r = Math.hypot(x, z); if (r < 1) continue;
    const ly = lipAt(Math.atan2(z, x)); if (!(ly < Infinity)) continue;
    const t = LIP_TUCK_CM * smooth01((P[v + 1] - (ly - LIP_TUCK_OUT_CM)) / LIP_TUCK_OUT_CM);
    if (t > 0) { P[v] = x * (1 - t / r); P[v + 2] = z * (1 - t / r); }
  }
  // how far out each of the two lies near the lip's edge, by angle: the outermost cloth, evened out
  const NB = 72; const bin = (x, z) => ((Math.atan2(z, x) + Math.PI) / TAU) * NB; const wrap = (k) => ((k % NB) + NB) % NB;
  const reach = (Q, lo, hi) => {
    const R = new Float64Array(NB);
    for (let v = 0; v < Q.length; v += 3) { const ly = lipAt(Math.atan2(Q[v + 2], Q[v])); if (Q[v + 1] < ly + lo || Q[v + 1] > ly + hi) continue; const k = wrap(Math.floor(bin(Q[v], Q[v + 2]))); R[k] = Math.max(R[k], Math.hypot(Q[v], Q[v + 2])); }
    const full = R.map((r, k) => { if (r) return r; let a = 1; let b = 1; while (a < NB && !R[wrap(k - a)]) a++; while (b < NB && !R[wrap(k + b)]) b++; return a >= NB ? 0 : lerp(R[wrap(k - a)], R[wrap(k + b)], a / (a + b)); });
    return full.map((r, k) => (full[wrap(k - 1)] + 2 * r + full[wrap(k + 1)]) / 4);
  };
  const B = base.mesh.positions; const under = reach(P, -0.6, 1.8); const over = reach(B, -0.1, 0.9);
  if (!under.some(Boolean) || !over.some(Boolean)) return;
  const out = under.map((r, k) => (r && over[k] ? r + LIP_OVER_CM - over[k] : 0));
  let top = -Infinity;
  for (let v = 0; v < B.length; v += 3) {
    const x = B[v]; const z = B[v + 2]; const r = Math.hypot(x, z); if (r < 1) continue;
    const ly = lipAt(Math.atan2(z, x)); const u = (ly + base.lipCm - B[v + 1]) / base.lipCm; if (!(u > 0)) continue; // (above the zip nothing moves)
    const f = bin(x, z) - 0.5; const k = Math.floor(f); const d = lerp(out[wrap(k)], out[wrap(k + 1)], f - k) * smooth01(Math.min(1, u));
    B[v] = x * (1 + d / r); B[v + 2] = z * (1 + d / r); top = Math.max(top, ly + base.lipCm);
  }
  if (top > -Infinity) recomputeNormals(base.mesh, top + 1);
}

/** The same for shorts whose hem laps the legs: each leg by itself, round its own middle; the hem is level. */
function tuckLegsUnderLip(built) {
  const base = built.find((m) => m && m.kind === 'shorts-base' && m.lipCm > 0);
  const legs = base && built.find((m) => m && m.kind === 'trouser-leg' && m.mesh);
  if (!legs) return;
  const P = legs.mesh.positions; const B = base.mesh.positions; let ly = Infinity; for (let v = 1; v < B.length; v += 3) ly = Math.min(ly, B[v]);
  const NB = 72; const wrap = (k) => ((k % NB) + NB) % NB; const LIP = base.lipCm; let moved = false;
  for (const s of [1, -1]) {
    // the middle of this leg where the hem ends
    let x0 = Infinity; let x1 = -Infinity; let z0 = Infinity; let z1 = -Infinity;
    for (let v = 0; v < P.length; v += 3) if (P[v] * s > 0 && Math.abs(P[v + 1] - ly) < 2) { x0 = Math.min(x0, P[v]); x1 = Math.max(x1, P[v]); z0 = Math.min(z0, P[v + 2]); z1 = Math.max(z1, P[v + 2]); }
    if (!(x1 > x0)) continue;
    const cx = (x0 + x1) / 2; const cz = (z0 + z1) / 2; const bin = (x, z) => ((Math.atan2(z - cz, x - cx) + Math.PI) / TAU) * NB;
    for (let v = 0; v < P.length; v += 3) {
      if (P[v] * s <= 0) continue; const dx = P[v] - cx; const dz = P[v + 2] - cz; const r = Math.hypot(dx, dz); if (r < 1) continue;
      const t = LIP_TUCK_CM * smooth01((P[v + 1] - (ly - LIP_TUCK_OUT_CM)) / LIP_TUCK_OUT_CM); if (t > 0) { P[v] = cx + dx * (1 - t / r); P[v + 2] = cz + dz * (1 - t / r); }
    }
    const reach = (Q, lo, hi) => {
      const R = new Float64Array(NB);
      for (let v = 0; v < Q.length; v += 3) { if (Q[v] * s <= 0 || Q[v + 1] < ly + lo || Q[v + 1] > ly + hi) continue; const k = wrap(Math.floor(bin(Q[v], Q[v + 2]))); R[k] = Math.max(R[k], Math.hypot(Q[v] - cx, Q[v + 2] - cz)); }
      const full = R.map((r, k) => { if (r) return r; let a = 1; let b = 1; while (a < NB && !R[wrap(k - a)]) a++; while (b < NB && !R[wrap(k + b)]) b++; return a >= NB ? 0 : lerp(R[wrap(k - a)], R[wrap(k + b)], a / (a + b)); });
      return full.map((r, k) => (full[wrap(k - 1)] + 2 * r + full[wrap(k + 1)]) / 4);
    };
    const under = reach(P, -0.6, 1.8); const over = reach(B, -0.1, 0.9); if (!under.some(Boolean) || !over.some(Boolean)) continue;
    // (one even step round the leg: the most it needs within a hand's width, smoothed, so the hem has no pinches)
    const need = under.map((r, k) => (r && over[k] ? r + LIP_OVER_CM - over[k] : 0)); const wide = need.map((_, k) => { let m = -9; for (let d = -4; d <= 4; d++) m = Math.max(m, need[wrap(k + d)]); return m; });
    const out = wide.map((_, k) => { let m = 0; for (let d = -5; d <= 5; d++) m += wide[wrap(k + d)]; return m / 11; });
    for (let v = 0; v < B.length; v += 3) {
      const u = (ly + LIP - B[v + 1]) / LIP; if (!(u > 0) || B[v] * s <= 0) continue; // (above the zip nothing moves)
      const dx = B[v] - cx; const dz = B[v + 2] - cz; const r = Math.hypot(dx, dz); if (r < 1) continue;
      const f = bin(B[v], B[v + 2]) - 0.5; const k = Math.floor(f); const d = lerp(out[wrap(k)], out[wrap(k + 1)], f - k) * smooth01(Math.min(1, u));
      B[v] = s * Math.max(0.06, s * (cx + dx * (1 + d / r))); B[v + 2] = cz + dz * (1 + d / r); moved = true;
    }
  }
  if (!moved) return;
  // (the way the moved cloth faces comes in over a few cm, so the light has no step where it begins to move)
  const N = base.mesh.normals; const was = N.slice(); recomputeNormals(base.mesh, ly + LIP + 1);
  for (let v = 0; v < N.length; v += 3) {
    const w = smooth01((ly + LIP + 1 - B[v + 1]) / 4); if (w >= 1) continue;
    const n = [0, 1, 2].map((c) => lerp(was[v + c], N[v + c], w)); const l = Math.hypot(n[0], n[1], n[2]) || 1; for (let c = 0; c < 3; c++) N[v + c] = n[c] / l;
  }
}

/** The top's hem, by angle round the body: its lowest cloth in each of 96 bins (Infinity where none). */
function topHemLine(bodice, fit) {
  const NB = 96;
  const hemY = new Float64Array(NB).fill(Infinity);
  const binA = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * NB) % NB) + NB) % NB;
  if (bodice) {
    const P = bodice.mesh.positions;
    for (let v = 0; v < P.length; v += 3) { if (P[v + 1] > fit.waistY + 4) continue; const k = binA(P[v], P[v + 2]); if (P[v + 1] < hemY[k]) hemY[k] = P[v + 1]; }
  }
  const hemAt = (th) => { const k = binA(Math.cos(th), Math.sin(th)); let y = Infinity; for (let d = -2; d <= 2; d++) y = Math.min(y, hemY[(k + d + NB) % NB]); return y; };
  return { hemAt, hemY, NB };
}

/**
 * (C2A) Soft AO (shading.md §3.3 b, BUILD-CAPSULE §4 C2A 7): mesh.aoShade, one float per vertex in
 * [AO_MIN, 1] (1 = open). Terms (each multiplies):
 *  - under-lap: a lower piece within 4 cm below the top's hem (the waist lap) darkens toward it;
 *  - lip: a skirt length zipped under a base's lip hem darkens toward the lip's edge (LIP_SHADE at the
 *    edge, clear LIP_FADE_CM below), so the lap reads as one layer over another, not a stripe;
 *  - seam valleys: cloth within 0.45 cm of a zip tape's join ring (either piece) takes 0.86; not on a
 *    base with a lip, whose zip is behind the lip;
 *  - cavity: concave vertices (their neighbours lie above their tangent plane) darken, 0.86 .. 1;
 *  - clearance: a sleeve's inner side near the torso, a top's side under the arm, a leg's inner side
 *    toward the other leg: each darkens as the gap closes (0.72 .. 1).
 * One pass over the vertices and the triangles; a few ms per rebuild.
 */
const AO_LEGS = 0.84; const AO_BACK_FORK = 0.88; // (were 0.72 and 0.78: between the legs the shade read as a hole)
const AO_HEM_ROLL = 0.85; // (CFA)
const LIP_SHADE = 0.55; const LIP_FADE_CM = 3;
function aoShade(mods, fit, hemAt) {
  const joinYs = [];
  for (const m of mods) for (const z of m.zipTapes || []) {
    if (z.join === 'skirt-length' || z.join === 'trouser-leg') { const P = z.mesh.positions; let y = 0; for (let v = 1; v < P.length; v += 3) y += P[v]; joinYs.push(y / (P.length / 3)); }
  }
  const lipped = mods.find((m) => m.kind === 'skirt-base' && m.lipCm > 0) || null;
  const lipAt = lipped && mods.some((m) => m.kind === 'skirt-length') ? lipLine(lipped) : null;
  const lapped = mods.find((m) => m.kind === 'shorts-base' && m.lipCm > 0 && mods.some((q) => q.kind === 'trouser-leg')) || null;
  let lapY = Infinity; if (lapped) for (let v = 1; v < lapped.mesh.positions.length; v += 3) lapY = Math.min(lapY, lapped.mesh.positions[v]);
  const ap = fit.armPath;
  // the body's sections, cached by half-centimetre (the slow part of the pass)
  const polyC = new Map(); const armC = new Map();
  const polyAt = (y) => { const k = Math.round(y * 2); if (!polyC.has(k)) polyC.set(k, fit.torsoPolyAt(k / 2)); return polyC.get(k); };
  const armAtC = (t) => { const k = Math.round(t * 2); if (!armC.has(k)) armC.set(k, fit.armAt(k / 2)); return armC.get(k); };
  for (const m of mods) {
    const mesh = m.mesh; const P = mesh.positions; const N = mesh.normals; const n = P.length / 3;
    const ao = new Float32Array(n).fill(1);
    // cavity: sum over triangle edges of dot(n_a, p_b - p_a), normalised by the edge length
    const cav = new Float32Array(n); const cnt = new Uint8Array(n);
    const I = mesh.indices;
    for (let t = 0; t < I.length; t += 3) {
      for (let e = 0; e < 3; e++) {
        const a = I[t + e]; const b = I[t + ((e + 1) % 3)];
        const dx = P[3 * b] - P[3 * a]; const dy = P[3 * b + 1] - P[3 * a + 1]; const dz = P[3 * b + 2] - P[3 * a + 2];
        const l2 = dx * dx + dy * dy + dz * dz; if (l2 < 1e-8) continue;
        const il = 1 / Math.sqrt(l2);
        cav[a] += (N[3 * a] * dx + N[3 * a + 1] * dy + N[3 * a + 2] * dz) * il; cav[b] -= (N[3 * b] * dx + N[3 * b + 1] * dy + N[3 * b + 2] * dz) * il;
        if (cnt[a] < 250) cnt[a]++; if (cnt[b] < 250) cnt[b]++;
      }
    }
    // (SH2) coincident vertices (a split drawn shut, the seam column of a tube) share their cavity:
    // each saw only its own side's neighbours, and a closed seam shaded lighter on one side than the
    // other (a pale or dark line straight down a cap or a sleeve)
    {
      const at = new Map(); const key = (v) => `${Math.round(P[3 * v] * 500)},${Math.round(P[3 * v + 1] * 500)},${Math.round(P[3 * v + 2] * 500)}`;
      for (let v = 0; v < n; v++) { if (!cnt[v]) continue; const k = key(v); const g = at.get(k); if (g) g.push(v); else at.set(k, [v]); }
      for (const g of at.values()) {
        if (g.length < 2) continue;
        let c = 0; let k = 0; for (const v of g) { c += cav[v]; k += cnt[v]; }
        for (const v of g) { cav[v] = (c / k) * cnt[v]; }
      }
    }
    const lower = m.kind === 'skirt-base' || m.kind === 'shorts-base';
    const isSleeve = m.kind === 'sleeve'; const isTop = m.kind === 'bodice';
    const legish = m.kind === 'trouser-leg' || m.kind === 'shorts-base';
    for (let v = 0; v < n; v++) {
      const x = P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
      let a = 1;
      const c = cnt[v] ? cav[v] / cnt[v] : 0;
      if (c > 0) a *= 1 - Math.min(0.14, c * 0.9);
      if (lower && hemAt && y < fit.waistY + 2 && y > fit.waistY - 14) { const hy = hemAt(Math.atan2(z, x)); if (y < hy) a *= lerp(0.62, 1, smooth01((hy - y) / 4)); }
      if ((!lipAt || m !== lipped) && m !== lapped) for (const yj of joinYs) { const d = Math.abs(y - yj); if (d < 0.4) a *= lerp(0.88, 1, smooth01((d - 0.1) / 0.3)); }
      if (lipAt && m.kind === 'skirt-length') { const ly = lipAt(Math.atan2(z, x)); if (ly < Infinity) a *= lerp(LIP_SHADE, 1, smooth01((ly - y) / LIP_FADE_CM)); }
      if (lapped && m.kind === 'trouser-leg') a *= lerp(LIP_SHADE, 1, smooth01((lapY - y) / LIP_FADE_CM));
      if (isSleeve && y < fit.armpitY && y > fit.waistY - 25) {
        const poly = polyAt(y);
        if (poly && Math.abs(x) < 26) { const th = Math.atan2(z, x); const h = rayPoly(poly, Math.cos(th), Math.sin(th)); if (h) a *= lerp(0.72, 1, smooth01((Math.sqrt(x * x + z * z) - h.t - 0.6) / 5)); }
      }
      if (isTop && ap && y < fit.armpitY + 1 && y > fit.waistY) {
        // the side under the hanging arm: the gap to the arm's axis line, less its radius
        const ax = Math.abs(x); const q = [ax - ap.shoulder[0], y - ap.shoulder[1], z - ap.shoulder[2]];
        const t = q[0] * ap.d1[0] + q[1] * ap.d1[1] + q[2] * ap.d1[2];
        if (t > 0) { const k = armAtC(t); const ex = ax - k.c[0]; const ey = y - k.c[1]; const ez = z - k.c[2]; const d = Math.sqrt(ex * ex + ey * ey + ez * ez) - (k.a + k.b) / 2; a *= lerp(0.74, 1, smooth01((d - 0.5) / 5)); }
      }
      if (legish && y < fit.crotchY) {
        // a leg's inner side, facing the other leg
        const facing = Math.max(0, -Math.sign(x) * N[3 * v]);
        // (CFA) never below AO_BACK_FORK on the back half: the seat's cleft was darkened into a hole
        if (facing > 0) a *= Math.max(z < 0 ? AO_BACK_FORK : 0, lerp(1, lerp(AO_LEGS, 1, smooth01((Math.abs(x) - 0.3) / 5)), facing));
      }
      ao[v] = Math.max(AO_MIN, Math.min(1, a));
    }
    // (CFA) a rolled hem is lit like the cloth above it (>= AO_HEM_ROLL): a dark band showed under
    // the mini's and the pencil's hems
    for (const g of mesh.grids || []) {
      if (g.name !== 'hem-roll') continue;
      for (let v = g.start; v < g.start + g.rows * (g.cols + 1) && v < n; v++) ao[v] = Math.max(ao[v], AO_HEM_ROLL);
    }
    mesh.aoShade = ao;
  }
}

export function buildOutfit(drafts, profile, opts = {}) {
  const fit = bodyFitFrom(profile);
  const src = Array.isArray(drafts) ? drafts : [];
  // (1B, contract C5) a draft of a kind no builder knows (no builder registered for it)
  // is not drawn and never throws: it is listed in `unrendered` with rendering 'none'. The others
  // keep their order; each built module carries `draftIndex`, its index in `drafts`.
  const draftIndex = [];
  const unrendered = [];
  src.forEach((d, i) => {
    if (d && typeOf(d)) draftIndex.push(i);
    else if (d && typeof d === 'object') unrendered.push({ draftIndex: i, kind: d.kind || null, label: d.label || d.kind || null, rendering: 'none' });
  });
  const list = draftIndex.map((i) => src[i]);
  const girths = opts.girths || bodyGirths(profile);
  const shorts = list.find((d) => typeOf(d) === 'shorts');
  const bodice = list.find((d) => typeOf(d) === 'bodice');
  const capCm0 = bodice ? num(bodice.shape3d && bodice.shape3d.capSleeveCm, 10) : 10;
  const capCm = capCm0 > 0 ? capCm0 : 10; // sleeveless designs (armlets) join 10 cm below the shoulder point
  const fctx = fitContexts(list, fit, shorts ? shorts.shape3d : null, capCm);
  const worn = wornDrafts(list);
  const fits = list.map((d, i) => { const f = moduleFit(d, girths, fctx[i]); return worn.includes(i) ? { ...f, shown: true } : keptFit(f, d, list, worn); });
  const ctx = { girths };
  // display 'luxe' (the studio's editorial and stage view): the pieces are drawn as finished
  // garments: the adjusters (side lacing, waist tabs) closed and concealed, the zips and join
  // bands invisible, the cloth continuous across a join. The drafts, fit and joins are unchanged.
  ctx.luxe = opts.display === 'luxe';
  // (C2A, K7) the capsule draw path (every worn piece a capsule piece, or opts.capsule): the puzzle
  // is drawn on the cloth (zip tapes, waist tabs below a top's lap, the lap's stitch line); the
  // side lacing only with opts.lacing 'show'; opts.tabs 'hide' leaves the waist tabs out
  ctx.capsule = opts.capsule ?? PROOF_CUT;
  ctx.lacing = opts.lacing === 'show' ? 'show' : 'hide';
  ctx.tabs = opts.tabs === 'hide' ? 'hide' : 'show';
  ctx.shortsShape = shorts ? shorts.shape3d : null;
  ctx.capSleeveCm = capCm;
  const out = [];
  const built = new Array(list.length);
  // lower bases first (a bodice is worn over them)
  const PRI = { shorts: 0, tube: 0, leg: 1, bodice: 2, sleeve: 3, ext: 4 };
  // only what is worn is drawn: two bases (or two pieces at one join) never overlap
  const order = worn.slice().sort((a, b) => (PRI[typeOf(list[a])] - PRI[typeOf(list[b])]) || (a - b));
  ctx.hasSleeves = worn.some((i) => typeOf(list[i]) === 'sleeve');
  let sleeveHeads = null;
  ctx.wornKinds = new Set(worn.map((i) => list[i].kind));
  // a worn bodice laps over the lower waistband: the waist tabs under it are hidden
  if (worn.some((i) => typeOf(list[i]) === 'bodice')) ctx.coverY = fit.waistY - BODICE_LAP_CM;
  // how far a worn designed bodice falls below the waist at its shortest (for pleats under it)
  {
    const bi = worn.find((i) => typeOf(list[i]) === 'bodice');
    const lens = bi != null && list[bi].shape3d && list[bi].shape3d.design && list[bi].shape3d.lengthsCm;
    const v = lens ? Object.values(lens).filter(Number.isFinite) : [];
    ctx.bodiceLongBy = v.length ? Math.max(0, Math.min(...v)) : 0;
  }
  for (const i of order) {
    const d = list[i];
    const type = typeOf(d);
    const mctx = { ...ctx, fit: fits[i] };
    if (type === 'bodice') {
      const lower = built.find((b) => b && (b.kind === 'skirt-base' || b.kind === 'shorts-base'));
      if (lower) {
        // the lower base's waist ring (radius along each angle)
        const top = lower.waistRow;
        const cols = top.length / 3;
        const rad = [];
        for (let j = 0; j < cols; j++) rad.push([Math.atan2(top[3 * j + 2], top[3 * j]), Math.hypot(top[3 * j], top[3 * j + 2])]);
        rad.sort((a, b) => a[0] - b[0]);
        mctx.lowerWaist = (th) => {
          let a = Math.atan2(Math.sin(th), Math.cos(th));
          let k = rad.findIndex((r) => r[0] >= a);
          if (k <= 0) { k = 0; a = Math.max(a, rad[0][0]); }
          const r0 = rad[Math.max(0, k - 1)]; const r1v = rad[k];
          const t = r1v[0] === r0[0] ? 0 : clamp((a - r0[0]) / (r1v[0] - r0[0]), 0, 1);
          return lerp(r0[1], r1v[1], t) + 0.25; // + the waistband's own thickness
        };
        // ... and its whole surface where the bodice laps over it (a waistband flares to the hip)
        // (a designed bodice that falls below the waist laps over the whole lower piece it covers)
        const ds3 = d.shape3d && d.shape3d.design;
        const lens = d.shape3d && d.shape3d.lengthsCm;
        const longBy = ds3 && lens ? Math.max(0, ...Object.values(lens).filter(Number.isFinite)) : 0;
        const lowMeshes = [lower, ...built.filter((b) => b && (b.kind === 'trouser-leg' || b.kind === 'skirt-length') && longBy > BODICE_LAP_CM)];
        // a long bodice: the lower pieces' faces it covers are not drawn (hideCovered), so it follows
        // a smoothed surface of them, without their trims: no tab or seam shows through as a lump
        const long = longBy > BODICE_LAP_CM;
        const surf = surfaceRadius(lowMeshes.flatMap((b) => [b.mesh.positions, ...(long ? [] : Object.values(b.trims).map((t) => t.positions))]), fit.waistY - Math.max(BODICE_LAP_CM, longBy) - 1, fit.waistY + 1.5);
        mctx.lowerAt = long ? (th, y) => {
          let sum = 0; let n = 0;
          for (let a = -2; a <= 2; a++) for (let q = -2; q <= 2; q++) { sum += surf(th + a * 0.07, y + q * 1.2); n++; }
          return Math.max(sum / n, surf(th, y) - 0.3) + 0.35;
        } : (th, y) => surf(th, y) + 0.25;
        // (1B) luxe display: below the lower pieces' hem a long bodice falls from that hem (at most
        // HANG_SLOPE cm in per cm down), never back in round the legs: a step in under the hem is
        // the shelf a mini bodice showed over a skirt base
        if (ctx.luxe && long) {
          const NB = 128; const hemY = new Float64Array(NB).fill(Infinity);
          const binA = (th) => ((Math.floor(((Math.atan2(Math.sin(th), Math.cos(th)) + Math.PI) / TAU) * NB) % NB) + NB) % NB;
          for (const b of lowMeshes) {
            const P = b.mesh.positions;
            for (let v = 0; v < P.length; v += 3) { const k = binA(Math.atan2(P[v + 2], P[v])); if (P[v + 1] < hemY[k]) hemY[k] = P[v + 1]; }
          }
          let lo = Infinity; for (let k = 0; k < NB; k++) if (Number.isFinite(hemY[k])) lo = Math.min(lo, hemY[k]);
          for (let k = 0; k < NB; k++) if (!Number.isFinite(hemY[k])) hemY[k] = lo;
          const over = mctx.lowerAt;
          mctx.lowerAt = (th, y) => {
            const h = hemY[binA(th)];
            if (y >= h) return over(th, y);
            return Math.max(0, surf(th, h + 0.5) + 0.05 - HANG_SLOPE * (h - y));
          };
        }
      }
    }
    if (type === 'sleeve') {
      const b = built.find((x) => x && x.type === 'bodice');
      if (b) mctx.bodiceRadius = b.bodiceRadius;
      if (b && b.capJoinRow) mctx.capJoinRow = b.capJoinRow;
      if (b && b.shrinkWrapped) mctx.capShrinkWrapped = true;
      if (b && b.design && b.design.bare) mctx.bodiceBare = b.design.bare;
    }
    let res;
    if (type === 'ext') {
      // (1B, C5) a piece of a kind with a registered builder: built by it on the worn pieces as
      // built (mctx.built); when it can't be drawn it is not drawn (rendering 'none')
      mctx.built = built.filter(Boolean);
      try { res = KIND_BUILDERS[d.kind] ? KIND_BUILDERS[d.kind](d, fit, mctx) : null; } catch (e) { res = null; }
      if (!res || !Array.isArray(res.parts) || !res.parts.length || res.rendering === 'none') {
        unrendered.push({ draftIndex: draftIndex[i], kind: d.kind, label: d.label || d.kind, rendering: 'none' });
        continue;
      }
    } else if (type === 'sleeve' && d.shape3d?.mini) {
      if (!sleeveHeads?.length) {
        unrendered.push({draftIndex:draftIndex[i],kind:d.kind,label:d.label,rendering:'none'});
        continue;
      }
      const top = built.find(m=>m?.kind==='bodice');
      res = {parts:sleeveHeads,ringRows:[],cRef:d.summary.hemCm,topY:top.topY,
        bottomY:top.capJoinRow[1],joinRings:top.joinRings};
    } else {
      res = BUILDERS[type](d, fit, mctx);
      if (type === 'bodice') sleeveHeads = res.sleeveHeads;
      if (type === 'sleeve' && sleeveHeads?.length) res.parts.push(...sleeveHeads);
    }
    const mesh = mergeParts(res.parts.map((p) => ({ ...p, field: p.field || null })));
    // a builder that made its own smooth normals: no smoothing over them
    if (res.normalsReady) mesh.normalsSmoothed = true;
    if (res.motion) mesh.motionSpan = res.motion.L || Math.max(0, (res.motion.topY || 0) - (res.motion.hemY || 0));
    if (Number(res.motionScale) > 0 && res.motionScale !== 1) mesh.motionScale = res.motionScale;
    const trims = {};
    for (const [k, sink] of Object.entries(res.trims || {})) if (sink && sink.positions.length) trims[k] = finishTrim(sink);
    let waistRow = null;
    if (d.kind === 'shorts-base' && res.waistRing) waistRow = res.waistRing.row;
    else if (d.kind === 'skirt-base') {
      const p = (res.ringParts && res.ringParts[0]) || res.parts[0];
      waistRow = new Float64Array(p.grid.cols * 3);
      for (let j = 0; j < p.grid.cols; j++) for (let o = 0; o < 3; o++) waistRow[3 * j + o] = p.positions[j * 3 + o];
    }
    // safety net: a module that had to open must never report 'fits'
    const openCm = res.openCm || 0;
    if (openCm > 0.5 && fits[i].status !== 'tight' && fits[i].status !== 'wontfit' && fits[i].status !== 'mismatch') {
      fits[i] = { ...fits[i], status: 'tight', message: `${d.label || d.kind}: too small for this body in places, so it can't close there (about ${r1(openCm)} cm short). ${advice(d, 'larger', girths)}` };
    }
    built[i] = {
      index: i, draftIndex: draftIndex[i], rendering: res.rendering || 'full', kind: d.kind, label: d.label || d.kind, type, fit: fits[i],
      mesh, trims, ringRows: res.ringRows, parts: res.parts, ringParts: res.ringParts || null, design: res.design || null,
      cRef: res.cRef, topY: res.topY, bottomY: res.bottomY, joinRings: declaredRings(d, res.joinRings),
      capJoinRow: (res.joinRings && res.joinRings.sleeve && type === 'bodice') ? res.joinRings.sleeve.row : null,
      motion: res.motion || null, ...(res.lipCm ? { lipCm: res.lipCm } : {}), extra: { lacing: res.lacing, neckline: res.neckline, yc: res.yc, yJoin: res.yJoin },
      waistRow, openCm,
      surfaceRows: res.surfaceRows || null,
      bodiceRadius: res.bodiceRadius || null,
      ...(res.shrinkWrapped ? { shrinkWrapped: true } : {}), ...(res.onSkin ? { onSkin: true } : {}),
      // (2A, C5) named anchors and exploded parts (showJoins) a builder adds; whether the piece has two faces
      anchors: res.anchors || null, explode: res.explode || null,
      reversible: d.reversible !== false,
      capRows: res.capRows || null,
      shape3d: d.shape3d,
      // the cloth it is drawn in (cloth.js): the luxe passes and the marketplace fullness follow it too
      cloth: clothOfDraft(d),
    };
    // the draft it was built from (not enumerable: module records stay plain data to look at)
    Object.defineProperty(built[i], 'draft', { value: d, enumerable: false });
  }
  hideCovered(built, fit);
  if (ctx.luxe) {
    // (method A, capsule/hang) the proof cut's lower pieces hang from the fullest points as cut
    // cloth (tailor-hang.js): the older shrink-wrap passes below are skipped for what it tailored
    // ... and so do shorts with legs on, from any maker: the older passes met at the zip but left the
    // seat's bulge above it and the thighs' below, so the two pieces never read as one pair of trousers
    const legsOn = built.some((m) => m && m.kind === 'trouser-leg') && built.some((m) => m && m.kind === 'shorts-base');
    const topHem = built.find((m) => m && m.kind === 'bodice' && m.design && typeof m.design.hemYAt === 'function');
    const yFrom = topHem && !PROOF_CUT ? Math.max(...Array.from({ length: 24 }, (_, k) => topHem.design.hemYAt((k / 24) * TAU - Math.PI))) + 1 : Infinity;
    // ... and so does a plainly cut skirt from any maker: drawn as the body pushed outward, a wool mini
    // dented in over the thighs, and the visitor's own skirt changed shape when a marketplace sleeve joined it
    const skirt = PROOF_CUT || plainSkirt(built, fit);
    const tailored = skirt || legsOn ? tailorLower(built, fit, { recomputeNormals }, { skirt, yFrom }) : { skirt: false, trousers: false };
    if (!tailored.trousers) luxeHang(built, fit);
    const tl = built.find((m) => m && m.kind === 'trouser-leg');
    const sb = built.find((m) => m && m.kind === 'shorts-base');
    if (tailored.trousers) {
      // the hidden centre walls are never seen: their triangles are dropped (as luxeRelax did)
      for (const m of [tl, sb]) if (m) dropHidden(m.mesh);
    } else if (tl && sb) {
      luxeRelax(built.filter((m) => m && (m.kind === 'shorts-base' || m.kind === 'trouser-leg')), fit, { yLo: tl.topY - 26, yHi: fit.hipY + 4, iters: 90, feather: 8 });
      luxeJoinMatch(built, fit);
    } else if (sb && PROOF_CUT) {
      // (capsule proofs, round 3) shorts alone: the seat relaxed too (no horizontal ripples)
      luxeRelax([sb], fit, { yLo: sb.bottomY - 1, yHi: fit.hipY + 6, iters: 60, feather: 5 });
    }
    const sl = built.find((m) => m && m.kind === 'skirt-length');
    const skb = built.find((m) => m && m.kind === 'skirt-base');
    if (!tailored.skirt) {
      if (sl && skb) luxeRelax([skb, sl], fit, { yLo: sl.topY - 16, yHi: sl.topY + 10, iters: 40, feather: 6 });
      // (capsule proofs, round 3) the skirt falls in one straight line from the hip to the hem
      if (skb && PROOF_CUT) skirtStraight(sl ? [skb, sl] : [skb], fit);
    }
    luxeLongLap(built, fit);
    luxeWaistJoin(built, fit);
    // a piece drawn by a registered builder is finished on its own: it never welds to, or
    // reshades, the piece it hangs on
    luxeFinish(built.filter((m) => m && m.type !== 'ext'));
    luxeFinish(built.filter((m) => m && m.type === 'ext' && !m.mesh.normalsSmoothed));
  }
  tuckUnderLip(built);
  if (ctx.capsule) capsuleFinish(built, fit, ctx);
  else if (ctx.luxe) {
    apartData(built.filter((m) => m && m.type !== 'ext' && m.kind in APART_CM && !(m.explode && m.explode.axis)), fit, ctx);
    // the same soft shade as the capsule's: a look with a marketplace piece in it had none, so its folds,
    // its waist lap and the side under the arm were lit as if nothing lay over them
    const soft = built.filter((m) => m && m.mesh && m.type !== 'ext' && BUILT_KINDS.has(m.kind));
    const top = soft.find((m) => m.kind === 'bodice') || null;
    aoShade(soft, fit, top ? topHemLine(top, fit).hemAt : null);
  }
  for (const b of built) if (b) { bandGroups(b.mesh); out.push(b); }
  let minY = Infinity; let maxY = -Infinity;
  for (const m of out) { minY = Math.min(minY, m.bottomY); maxY = Math.max(maxY, m.topY); }
  const fitsOut = opts.reportDeltaCm ? outfitFitReport(list, changedGirths(girths, opts.reportDeltaCm), { profile, deltaCm: opts.reportDeltaCm }).map((r, i) => ({ ...fits[i], ...r })) : fits;
  unrendered.sort((a, b) => a.draftIndex - b.draftIndex);
  return { modules: out, fits: fitsOut, bounds: { minY, maxY }, fit, unrendered };
}

/**
 * Plain-English fit report for drafts on a body (no geometry; works without
 * WebGL). opts: { profile } the body (mannequin or scan profile) for the
 * checks that need its shape; { deltaCm } a change that profile doesn't show.
 */
export function outfitFitReport(drafts, girths, opts = {}) {
  const list = (Array.isArray(drafts) ? drafts : []).filter((d) => d && typeOf(d));
  let fctx = list.map(() => ({}));
  if (opts.profile) {
    const fit = bodyFitFrom(opts.profile);
    const shorts = list.find((d) => typeOf(d) === 'shorts');
    const bodice = list.find((d) => typeOf(d) === 'bodice');
    fctx = fitContexts(list, fit, shorts ? shorts.shape3d : null, (bodice ? num(bodice.shape3d && bodice.shape3d.capSleeveCm, 10) : 10) || 10, opts.deltaCm || 0);
  } else {
    const kinds = new Set(list.map((d) => d.kind));
    fctx = list.map((d) => (BASE_OF[d.kind] ? { hasBase: kinds.has(BASE_OF[d.kind]), baseJoin: baseJoinFor(list, d) } : {}));
  }
  const worn = wornDrafts(list);
  return list.map((d, i) => {
    let f = moduleFit(d, girths, fctx[i]);
    f = worn.includes(i) ? { ...f, shown: true } : keptFit(f, d, list, worn);
    return { kind: f.kind, status: f.status, setting: f.setting, message: f.message, shown: f.shown };
  });
}

/** Girths after the body changes by deltaCm (limbs follow in proportion, as in the Fit Standard). */
export function changedGirths(base, deltaCm = 0) {
  const d = Number(deltaCm) || 0;
  return {
    ...base,
    bust: base.bust + d, waist: base.waist + d, hip: base.hip + d,
    upperArm: base.upperArm + 0.31 * d, thigh: base.thigh + 0.6 * d, deltaCm: d,
  };
}

/**
 * Length of cloth in a built ring (for tests / checks): see ringRows entries.
 * Openings are not cloth and are left out. For the bodice this is the whole
 * ring including the lacing gaps; measureFabric gives the fabric alone.
 */
export function measureRing(module, ringRow) {
  const { part, row, cols } = ringRow;
  const C1 = cols + 1;
  const gaps = new Set(ringRow.gaps || []);
  // measured in the ring's own plane: horizontal for body tubes, across the arm for sleeves
  const nP = ringRow.plane ? norm3(ringRow.plane) : [0, 1, 0];
  const seg = (ax, ay, az, bx, by, bz) => {
    const dx = bx - ax; const dy = by - ay; const dz = bz - az;
    const dn = dx * nP[0] + dy * nP[1] + dz * nP[2];
    return Math.hypot(dx - dn * nP[0], dy - dn * nP[1], dz - dn * nP[2]);
  };
  const pathLen = (pos, start, j0, j1) => {
    let p = 0;
    for (let j = j0; j < j1; j++) {
      if (gaps.has(j)) continue;
      const a = (start + row * C1 + j) * 3; const b = (start + row * C1 + j + 1) * 3;
      p += seg(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2]);
    }
    return p;
  };
  const parts = module.ringParts || module.parts;
  if (part === 'torso') {
    // shorts: outer arcs of both halves (CB -> side -> CF)
    const R = parts[0]; const L = parts[1];
    return pathLen(R.positions, 0, SH.q1, SH.q3) + pathLen(L.positions, 0, SH.q1, SH.q3);
  }
  if (part === 'bodice-surface') {
    const rowW = module.surfaceRows[row];
    let p = 0;
    for (let j = 0; j < cols; j++) {
      const k = (j + 1) % cols;
      p += seg(rowW[3 * j], rowW[3 * j + 1], rowW[3 * j + 2], rowW[3 * k], rowW[3 * k + 1], rowW[3 * k + 2]);
    }
    return p;
  }
  const idx = typeof part === 'number' ? part : 0;
  return pathLen(parts[idx].positions, 0, 0, cols);
}

/** Bodice: the fabric in a ring, without the lacing gaps at the side seams. */
export function measureFabric(module, ringRow) {
  if (ringRow.part !== 'bodice-surface') return measureRing(module, ringRow);
  const rowW = module.surfaceRows[ringRow.row];
  const cols = ringRow.cols;
  const gh = ringRow.gapHalf || 0;
  // the ring's length less the two gaps, each 2 gh of arc centred on a side seam
  let p = 0;
  for (let j = 0; j < cols; j++) {
    const k = (j + 1) % cols;
    p += Math.hypot(rowW[3 * k] - rowW[3 * j], rowW[3 * k + 2] - rowW[3 * j + 2]);
  }
  return p - 4 * gh;
}

// ---------------------------------------------------------------------------
// Motion: gentle sway / walk for hems (skirt lengths, trouser legs, sleeves)
// ---------------------------------------------------------------------------

/**
 * Prepare per-vertex motion data for a built module mesh. Returns null when
 * nothing on the module moves (bases, bodice).
 */
export function prepareMotion(mesh) {
  const n = mesh.vertexCount;
  let any = false;
  for (let i = 0; i < n; i++) if (mesh.weights[i] > 0) { any = true; break; }
  if (!any) return null;
  const field = new Int8Array(n); // 1 skirt, 2 legR, 3 legL, 4 armR, 5 armL
  const code = { skirt: 1, legR: 2, legL: 3, armR: 4, armL: 5, flap: 6 };
  for (const g of mesh.grids) {
    const c = code[g.field] || 0;
    const cnt = g.rows * (g.cols + 1);
    for (let i = 0; i < cnt; i++) field[g.start + i] = c;
  }
  for (const r of mesh.tris || []) {
    const c = code[r.field] || 0;
    for (let i = 0; i < r.count; i++) field[r.start + i] = c;
  }
  if (mesh.field) field.set(mesh.field); // (a decorated piece names every point's field itself)
  const rest = new Float32Array(mesh.positions);
  const restN = new Float32Array(mesh.normals);
  const r = new Float32Array(n); const th = new Float32Array(n);
  for (let i = 0; i < n; i++) { r[i] = Math.hypot(rest[3 * i], rest[3 * i + 2]); th[i] = Math.atan2(rest[3 * i + 2], rest[3 * i]); }
  // how far the moving part hangs (cm): longer skirts, legs and sleeves swing further
  const span = Number(mesh.motionSpan) > 0 ? Number(mesh.motionSpan) : 45;
  return { rest, restN, r, th, field, span, atRest: true };
}

/**
 * Deform a module mesh in place for time t (s). mode 'sway' | 'walk' | 'still'.
 * Weights are 0 at every join, so joins never open; the motion grows towards hems.
 */
export function applyOutfitMotion(mesh, prep, t, { amplitude = 1, mode = 'sway' } = {}) {
  if (!prep) return false;
  const pos = mesh.positions;
  // a fluid cloth swings more than a crisp one (shape3d.design drape)
  const amp = Math.max(0, Number(amplitude) || 0) * (Number(mesh.motionScale) > 0 ? Number(mesh.motionScale) : 1);
  if (mode === 'still' || amp === 0) {
    if (!prep.atRest) { pos.set(prep.rest); mesh.normals.set(prep.restN); prep.atRest = true; return true; }
    return false;
  }
  prep.atRest = false;
  const walk = mode === 'walk';
  // 'walk': one stride (left + right step) per ~1.1 s, cloth swinging fore and aft;
  // 'sway': a slow breeze
  const omega = TAU * (walk ? 0.9 : 0.42);
  const scSkirt = clamp(prep.span / 45, 0.6, 1.5);
  const scLimb = clamp(prep.span / 45, 0.6, 1.3);
  const n = mesh.vertexCount;
  const W = mesh.weights;
  for (let i = 0; i < n; i++) {
    const w = W[i];
    const o = 3 * i;
    if (w === 0) { pos[o] = prep.rest[o]; pos[o + 1] = prep.rest[o + 1]; pos[o + 2] = prep.rest[o + 2]; continue; }
    const f = prep.field[i];
    const ph = omega * t - 1.1 * w;
    let dx = 0; let dz = 0; let dy = 0;
    if (f === 1 || f === 6) {
      const th0 = prep.th[i];
      const ripple = 1.1 * w * scSkirt * Math.sin(5 * th0 - 1.6 * omega * t + 2 * w);
      if (walk) {
        // each step kicks the hem forward on that side, and the whole hem swings
        // fore and aft with every step (twice a stride): seen from the side, a walk
        const side = Math.cos(th0);
        dz = scSkirt * w * (2.4 * Math.sin(ph) * side + 3 * Math.sin(2 * ph - 0.6));
        dx = scSkirt * w * 0.6 * Math.sin(ph + 0.8);
      } else { dx = 3.4 * scSkirt * w * Math.sin(ph); dz = 1.1 * scSkirt * w * Math.sin(0.5 * omega * t + 1.3 - w); }
      dx += ripple * Math.cos(th0) * 0.5; dz += ripple * Math.sin(th0) * 0.5;
      if (f === 6) {
        // a wrap flap opens outwards as the leg beneath it steps forward
        const openK = (walk ? 6.5 * Math.max(0, Math.sin(ph + 0.5)) : 1.4 * (0.5 + 0.5 * Math.sin(ph))) * w * scSkirt;
        dx += openK * Math.cos(th0); dz += openK * Math.sin(th0) + (walk ? 0.8 * openK : 0);
      }
    } else if (f === 2 || f === 3) {
      const sgn = f === 2 ? 1 : -1;
      if (walk) { dz = 5.5 * scLimb * w * Math.sin(ph + (sgn > 0 ? 0 : Math.PI)); dx = 0.4 * scLimb * w * Math.sin(2 * ph); } else { dx = 1.6 * scLimb * w * Math.sin(ph); dz = 0.8 * scLimb * w * Math.sin(0.5 * omega * t + sgn); }
    } else if (f === 4 || f === 5) {
      const sgn = f === 4 ? 1 : -1;
      // sleeves swing fore and aft (antiphase to the legs when walking)
      dz = (walk ? 4.5 : 1.6) * scLimb * w * Math.sin(ph + (walk && sgn > 0 ? Math.PI : 0));
      dx = sgn * 0.5 * scLimb * w * Math.sin(2 * ph + 0.5);
    }
    dx *= amp; dz *= amp;
    dy = (dx * dx + dz * dz) * 0.02;
    let x = prep.rest[o] + dx; let y = prep.rest[o + 1] + dy; let z = prep.rest[o + 2] + dz;
    const F = mesh.frames;
    if (F && f >= 2 && F[11 * i] === F[11 * i]) {
      // the limbs don't move: keep a moving sleeve or leg (a tight cuff) clear of them
      const q = 11 * i;
      const ex = x - F[q]; const ey = y - F[q + 1]; const ez = z - F[q + 2];
      const X = ex * F[q + 3] + ey * F[q + 4] + ez * F[q + 5];
      const Y = ex * F[q + 6] + ey * F[q + 7] + ez * F[q + 8];
      const a = F[q + 9]; const b = F[q + 10];
      const ang = Math.atan2(Y, X);
      const need = (a * b) / Math.hypot(b * Math.cos(ang), a * Math.sin(ang)) + GAP + 0.15;
      const r = Math.hypot(X, Y);
      if (r < need && r > 1e-6) {
        const k = need / r - 1;
        x += (F[q + 3] * X + F[q + 6] * Y) * k; y += (F[q + 4] * X + F[q + 7] * Y) * k; z += (F[q + 5] * X + F[q + 8] * Y) * k;
      }
    }
    pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
  }
  // (a decorated piece keeps the light of its folds: they swing with it)
  if (mesh.field) return true;
  for (const g of mesh.grids) if (g.motion) gridNormals(pos, mesh.normals, g.start, g.rows, g.cols, g.sign, g.gaps);
  // (C2A) closed seams stay welded while the piece moves
  if (mesh.weld) weldPairs(mesh.normals, mesh.weld);
  for (const r of mesh.tris || []) triNormals(pos, mesh.normals, mesh.indices, r, prep.restN);
  const D = mesh.dups;
  if (D) for (let k = 0; k < D.length; k += 2) { const d = 3 * D[k]; const sI = 3 * D[k + 1]; mesh.normals[d] = mesh.normals[sI]; mesh.normals[d + 1] = mesh.normals[sI + 1]; mesh.normals[d + 2] = mesh.normals[sI + 2]; }
  // (method A) a join never moves (weight 0): it keeps the normal it was finished with, welded to
  // the piece above it (luxeFinish), so the join does not show as a shaded line while it sways
  if (mesh.normalsSmoothed) { const W = mesh.weights; for (let i = 0; i < n; i++) if (!(W[i] > 0)) { const o = 3 * i; mesh.normals[o] = prep.restN[o]; mesh.normals[o + 1] = prep.restN[o + 1]; mesh.normals[o + 2] = prep.restN[o + 2]; } }
  return true;
}

/**
 * Normals of a moving clipped part (no grid): area-weighted face normals, each kept on
 * the side of its rest normal (an edge strip's normals point inwards and stay so).
 */
function triNormals(pos, nrm, idx, r, restN) {
  const acc = new Float64Array(r.count * 3);
  for (let q = r.i0; q < r.i1; q += 3) {
    const a = idx[q]; const b = idx[q + 1]; const c = idx[q + 2];
    const ax = pos[3 * b] - pos[3 * a]; const ay = pos[3 * b + 1] - pos[3 * a + 1]; const az = pos[3 * b + 2] - pos[3 * a + 2];
    const bx = pos[3 * c] - pos[3 * a]; const by = pos[3 * c + 1] - pos[3 * a + 1]; const bz = pos[3 * c + 2] - pos[3 * a + 2];
    const nx = ay * bz - az * by; const ny = az * bx - ax * bz; const nz = ax * by - ay * bx;
    for (const v of [a, b, c]) { const o = 3 * (v - r.start); acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; }
  }
  for (let i = 0; i < r.count; i++) {
    const o = 3 * (r.start + i); const k = 3 * i;
    const l = Math.hypot(acc[k], acc[k + 1], acc[k + 2]);
    if (l < 1e-12) continue;
    let s = 1 / l;
    if (acc[k] * restN[o] + acc[k + 1] * restN[o + 1] + acc[k + 2] * restN[o + 2] < 0) s = -s;
    nrm[o] = acc[k] * s; nrm[o + 1] = acc[k + 1] * s; nrm[o + 2] = acc[k + 2] * s;
  }
}

export const GARMENT_MESH_CONSTANTS = Object.freeze({ GAP, SKIRT_JOIN_CM, INSEAM_CM, SKIRT_COLS, LEG_COLS, ARM_COLS, BODICE_COLS });
