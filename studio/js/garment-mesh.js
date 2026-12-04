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

import { ADJUST_RANGE_CM, ADJUSTERS, ARM_AT_SLEEVE_JOIN, DERIVED, FIT_BANDS, joinCircumference } from './standard.js';
import { SHORTS_DEFAULTS, bodyRiseOf } from './garments/shorts.js';
import { hemLength, designNeck, cutoutFn, slitFn, princessX, edgeStrip, drapeOf, designFolds, angleOf, thetaOf, sideSign, angDiff } from './mesh-cuts.js';

const TAU = Math.PI * 2;
const GAP = 0.6;            // cloth clearance over the body (cm): >= 0.5 cm everywhere
const LIMB_GAP = 0.55;      // round an arm or leg (finer cross-sections, so less margin is needed)
const WALL_X = 0.06;        // trouser legs never cross the centre line (|x| >= this)
const LEG_SLIT_CM = 1.6;    // below the join the inner legs part by up to twice this
const SKIRT_COLS = 128;
const LEG_COLS = 64;        // must be divisible by 4 (shorts map leg halves onto the torso)
const ARM_COLS = 48;
const BODICE_COLS = 128;
const SKIRT_JOIN_CM = 30;   // Fit Standard: skirt length join 30 cm below the waist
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
      uvs[ou] = uIn(panelOf[j]);
      const si = softCols.indexOf(j);
      if (si >= 0) uNext[si][i] = uIn(panelOf[j] + 1);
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

/** Remove the parts of a grid part where f(x, y, z) > 0; cut edges follow f = 0. */
function clipPart(part, f) {
  const { rows, cols } = part.grid;
  const C1 = cols + 1;
  const P = part.positions; const N = part.normals; const U = part.uvs;
  void rows; void C1;
  const nV = P.length / 3; // grid vertices plus any soft-break copies
  const fv = new Float64Array(nV);
  for (let i = 0; i < nV; i++) fv[i] = f(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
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
const CUFF_GAP = 0.49;                        // cloth clearance in a cuff (cm): TAU x CUFF_GAP < CUFF_EASE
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
const NOUN = { 'skirt-length': 'skirt length', 'trouser-leg': 'pair of trouser legs', sleeve: 'pair of sleeves', 'skirt-base': 'skirt base', 'shorts-base': 'shorts base', bodice: 'bodice', 'wrap-extension': 'wrap' };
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
/**
 * (2A) A wrap's fit: it hangs from the base's wrap zip, so it fits when that zip is on the same
 * hip and the same length (band); the body is never measured for it (the zip sits on the base).
 */
function wrapFit(draft, c) {
  const label = (draft && draft.label) || 'Wrap';
  const s3 = (draft && draft.shape3d) || {};
  const side = s3.side === 'right' ? 'right' : 'left';
  const Z = Number(s3.zipCm);
  const b = c.wrapBase;
  const out = (status, message, extra = {}) => ({ kind: 'wrap-extension', status, message: `${label}: ${message}`, setting: null, render: {}, ...extra });
  if (!b) return out('fits', 'zips onto a skirt base cut with a wrap zip. Add one to wear it.', { needsBase: true });
  if (!b.zip) return out('mismatch', 'This skirt base has no wrap zip, so the wrap has nothing to zip onto.', { code: 'missing-join' });
  if (b.zip.side !== side) return out('mismatch', `This wrap gathers on the wearer's ${side} hip; your mini's wrap zip runs to the ${b.zip.side} hip.`, { code: 'side' });
  if (Number.isFinite(Z) && Number.isFinite(b.zip.lengthCm) && Math.abs(Z - b.zip.lengthCm) > JOIN_MATCH_CM) {
    return out('mismatch', `This wrap fits a different wrap zip: cut for band ${draft.band || '?'} (${r1(Z)} cm); your mini's is band ${b.band || '?'} (${r1(b.zip.lengthCm)} cm).`, { code: 'band' });
  }
  return out('fits', `zips onto the ${String(b.label).toLowerCase()} along its curved seam (${r1(b.zip.lengthCm)} cm) and gathers to the wearer's ${side} hip.`);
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
  if (kind === 'wrap-extension') return wrapFit(draft, c);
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
    const armCap = num(c.armAtCap, NaN);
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
  // extensions: every ring is fixed by the draft (the join by the standard)
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 40 }, { d: 1, circ: 40 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const hasBase = c.hasBase !== false;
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
    sleeve: hasBase ? 'zips onto the cap sleeve' : 'zips onto a bodice’s cap sleeve',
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
      ? `${label}: snug at ${placeName(worst.d)}: ${r1(worst.circ)} cm of cloth round about ${r1(worst.body)} cm of body leaves ${r1(worst.spare)} cm of ease, less than the ${r1(need)} cm it needs to move freely. ${tipLarger}`
      : `${label}: too tight at ${placeName(worst.d)}: ${r1(worst.circ)} cm of cloth round about ${r1(worst.body)} cm of body, so it can't close there. ${tipLarger}`;
  } else {
    const where = kind === 'sleeve' ? 'your upper arm' : kind === 'trouser-leg' ? 'your thigh' : 'your hips and thighs';
    const spare = atJoin > 0 ? `, about ${Math.max(0, Math.round(J - atJoin))} cm more than ${where} there` : '';
    message = `${label}: ${onto} with its ${r1(J)} cm zip${spare}.${addBase} Nothing to adjust.`;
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
  const y = fit.waistY - SKIRT_JOIN_CM - drop;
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

// ---------------------------------------------------------------------------
// (2A) The wrap zip on a skirt base (Fit Standard 0.2, contract C5): the drafted curved line put on
// the built base, its piped flap, the clasp post and the Vein clasp
// ---------------------------------------------------------------------------

const liftPt = (p, n, by) => [p[0] + n[0] * by, p[1] + n[1] * by, p[2] + n[2] * by];

/**
 * A closed horizontal row as a function of the body angle (0 CF, 90 the wearer's left, 180 CB,
 * 270 her right) and the front quarter's share qF of the girth (the back's is 0.5 - qF), as the
 * drafter places its line: the angle runs in proportion along each finished quarter.
 */
function rowByBodyAngle(row, n) {
  const S = new Float64Array(n + 1);
  const A = new Float64Array(n + 1);
  for (let j = 0; j <= n; j++) {
    const q = j % n;
    if (j) S[j] = S[j - 1] + Math.hypot(row[3 * q] - row[3 * (j - 1)], row[3 * q + 2] - row[3 * (j - 1) + 2]);
    let a = Math.atan2(row[3 * q + 2], row[3 * q]);
    if (a < -Math.PI / 2 - 1e-6) a += TAU; // column 0 is the CB seam (-PI/2); angles rise from there
    if (j === n) a = A[0] + TAU;
    else if (j && a < A[j - 1] - 1e-9) a = A[j - 1];
    A[j] = a;
  }
  const T = S[n];
  let sC = T / 2;
  for (let j = 0; j < n; j++) if (A[j] <= Math.PI / 2 && A[j + 1] >= Math.PI / 2) { const t = (Math.PI / 2 - A[j]) / ((A[j + 1] - A[j]) || 1); sC = S[j] + t * (S[j + 1] - S[j]); break; }
  const uOf = (th, qF) => {
    const t = ((th % 360) + 360) % 360; const qB = 0.5 - qF;
    if (t < 90) return (t / 90) * qF;
    if (t < 180) return qF + ((t - 90) / 90) * qB;
    if (t < 270) return 0.5 + ((t - 180) / 90) * qB;
    return 0.5 + qB + ((t - 270) / 90) * qF;
  };
  return (th, qF = 0.25) => {
    // from CF towards the wearer's left the mesh angle falls, and so does the arc
    const s = ((((sC - uOf(th, qF) * T) % T) + T) % T);
    let lo = 0; let hi = n;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const t = (s - S[lo]) / ((S[hi] - S[lo]) || 1); const a = lo % n; const b = hi % n;
    return [lerp(row[3 * a], row[3 * b], t), lerp(row[3 * a + 1], row[3 * b + 1], t), lerp(row[3 * a + 2], row[3 * b + 2], t)];
  };
}

/**
 * The wrap zip on the built base. rowsW/ds: the base's world rows and their depths below the
 * waist; wz: the draft's shape3d.wrapZip (line [{angleDeg, dCm}] from the high point over the front
 * to the low point and on round the back). Returns the join ring (two equal half polylines from
 * the low point, front and back), the anchors wrap-zip-low and clasp-post, the flap part, the
 * clasp frame and the exploded clasp (showJoins), and `data` for the wrap builder.
 */
function wrapZipOnBase({ rowsW, ds, cols, wz, dJoin, wrapOn = false }) {
  const fns = rowsW.map((r) => rowByBodyAngle(r, cols));
  const dMax = Math.min(dJoin, ds[ds.length - 1]);
  // the front quarter's share of the girth at each depth (the draft's finished girths)
  const GZ = (Array.isArray(wz.girths) ? wz.girths : []).filter((g) => g && g.dCm >= 1 && g.dCm <= dJoin - 1 && g.cm > 0);
  const qAt = (d) => {
    if (!GZ.length) return 0.25;
    const q = (g) => g.frontCm / (2 * g.cm);
    if (d <= GZ[0].dCm) return q(GZ[0]);
    for (let k = 1; k < GZ.length; k++) if (d <= GZ[k].dCm) return lerp(q(GZ[k - 1]), q(GZ[k]), (d - GZ[k - 1].dCm) / (GZ[k].dCm - GZ[k - 1].dCm));
    return q(GZ[GZ.length - 1]);
  };
  const P = (th, d) => {
    const dd = clamp(d, 0, dMax);
    let i = 0; while (i < ds.length - 2 && ds[i + 1] < dd) i++;
    const t = clamp((dd - ds[i]) / ((ds[i + 1] - ds[i]) || 1), 0, 1);
    const a = fns[i](th, qAt(ds[i])); const b = fns[i + 1](th, qAt(ds[i + 1]));
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  };
  const at = (th, d) => {
    const p = P(th, d);
    const a = P(th - 0.6, d); const b = P(th + 0.6, d); const c = P(th, d - 0.4); const e = P(th, d + 0.4);
    let n = norm3(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [e[0] - c[0], e[1] - c[1], e[2] - c[2]]));
    if (n[0] * p[0] + n[2] * p[2] < 0) n = [-n[0], -n[1], -n[2]];
    return { p, n, theta: th, d };
  };
  // the drafted line, resampled finely (angles unwrapped), closed
  const L = wz.line.map((q) => ({ a: Number(q.angleDeg), d: Number(q.dCm) })).filter((q) => Number.isFinite(q.a) && Number.isFinite(q.d));
  for (let i = 1; i < L.length; i++) { while (L[i].a - L[i - 1].a > 180) L[i].a -= 360; while (L[i].a - L[i - 1].a < -180) L[i].a += 360; }
  const span = L[L.length - 1].a - L[0].a;
  if (Math.abs(Math.abs(span) - 360) > 1e-6) L.push({ a: L[0].a + 360 * Math.sign(span || 1), d: L[0].d });
  const SUB = 3; const orig = [];
  for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < SUB; k++) { const t = k / SUB; orig.push({ a: lerp(L[i].a, L[i + 1].a, t), d: lerp(L[i].d, L[i + 1].d, t) }); }
  const N = orig.length;
  let low = 0; for (let i = 1; i < N; i++) if (orig[i].d > orig[low].d) low = i;
  // from the low point over the front (the drafted order runs high -> front -> low) and on round
  // the back to the low point again
  // the ring runs along the zip's teeth, a millimetre off the cloth (the cloth point is kept)
  const ZL = 0.1;
  const atZ = (th, d) => { const g = at(th, d); g.cloth = g.p; g.p = liftPt(g.p, g.n, ZL); return g; };
  const ring = [];
  for (let k = 0; k <= N; k++) { const q = orig[(((low - k) % N) + N) % N]; ring.push(atZ(q.a, q.d)); }
  let s = 0;
  ring.forEach((q, k) => { if (k) s += Math.hypot(q.p[0] - ring[k - 1].p[0], q.p[1] - ring[k - 1].p[1], q.p[2] - ring[k - 1].p[2]); q.s = s; });
  const length = s;
  // the two halves meet at the top stops: the point half the zip from the low point (the high
  // point of the drafted line, within a few mm: the 3D surface slopes a little differently at the
  // front and the back), so both halves are equal, as the standard asks
  let highIndex = 1; while (highIndex < ring.length - 2 && ring[highIndex + 1].s <= length / 2) highIndex++;
  {
    const a = ring[highIndex]; const b = ring[highIndex + 1]; const t = (length / 2 - a.s) / ((b.s - a.s) || 1);
    const mid = atZ(lerp(a.theta, b.theta, t), lerp(a.d, b.d, t)); mid.s = length / 2;
    ring.splice(highIndex + 1, 0, mid); highIndex++;
  }
  const halves = { front: ring[highIndex].s, back: length - ring[highIndex].s };
  const side = wz.side === 'right' ? 'right' : 'left';
  const sg = sideSign(side);
  const lowQ = ring[0];
  const post = at(Number(wz.post && wz.post.angleDeg) || lowQ.theta, Number(wz.post && wz.post.dCm) || lowQ.d - 2.5);
  // the piped flap: caught 1 cm above the zip, lying down over it to a piped edge just below it
  // (rows across the flap: depth offset from the line, lift off the cloth)
  const ACROSS = [[-1.0, 0.03], [-0.65, 0.12], [-0.15, 0.17], [0.0, 0.3], [0.1, 0.4], [0.2, 0.33], [0.27, 0.12], [0.3, 0.02]];
  const cut0 = 0.6; const k0 = ring.findIndex((q) => q.s >= cut0); const k1 = ring.length - 1 - ring.slice().reverse().findIndex((q) => q.s <= length - cut0);
  const along = ring.slice(k0, k1 + 1);
  const taper = (q) => smooth01(Math.min(q.s - cut0, length - cut0 - q.s) / 1.4);
  const rowsF = ACROSS.map(([dd, lift]) => {
    const row = new Float64Array(along.length * 3);
    along.forEach((q, j) => {
      const g = at(q.theta, q.d + dd);
      const p = liftPt(g.p, g.n, lift * (0.35 + 0.65 * taper(q)));
      row[3 * j] = p[0]; row[3 * j + 1] = p[1]; row[3 * j + 2] = p[2];
    });
    return row;
  });
  const flap = gridPart(rowsF, along.length, { v: ACROSS.map(([dd]) => -dd), cRef: 100, gaps: [along.length - 1] });
  flap.name = 'wrap-zip-flap';
  // the tongue: a small rounded self tab at the flap end, over the retainer boxes at the low point
  const cmLow = Math.max(0.05, Math.hypot(...[0, 1, 2].map((o) => P(lowQ.theta + 0.5, lowQ.d)[o] - P(lowQ.theta - 0.5, lowQ.d)[o])));
  const TU = [-1.15, -0.95, -0.6, -0.2, 0.2, 0.6, 0.95, 1.15]; const TV = [-0.75, -0.6, -0.25, 0.2, 0.6, 0.85, 1.0];
  const rowsT = TV.map((v) => {
    const row = new Float64Array(TU.length * 3);
    TU.forEach((u, j) => {
      const edge = Math.min(1.15 - Math.abs(u), Math.min(v + 0.75, 1.0 - v) * 1.3);
      const g = at(lowQ.theta + u / cmLow, lowQ.d + v);
      const p = liftPt(g.p, g.n, 0.08 + 0.42 * smooth01(edge / 0.3));
      row[3 * j] = p[0]; row[3 * j + 1] = p[1]; row[3 * j + 2] = p[2];
    });
    return row;
  });
  const tongue = gridPart(rowsT, TU.length, { v: TV.map((v) => -v), cRef: 100, gaps: [TU.length - 1] });
  tongue.name = 'wrap-zip-tongue';
  // the clasp: the plaque grips the post and overlaps the flap end at the low point; its frame
  // maps plaque (u along the seam towards the front, v up, h off the cloth) onto the base
  const cmPerDeg = Math.max(0.05, Math.hypot(...[0, 1, 2].map((o) => P(post.theta + 0.5, post.d)[o] - P(post.theta - 0.5, post.d)[o])));
  const cv = 0.45; // the plaque's centre sits a little below the post, so it laps the flap end
  const claspFrame = {
    origin: post.p, normal: post.n,
    map: (u, v, h) => { const g = at(post.theta - (sg * u) / cmPerDeg, post.d + cv - v); return liftPt(g.p, g.n, 0.42 + h); },
  };
  // (4A) the Vein clasp from the drape bake's clasp.glb, once it has loaded (setClaspModel): its
  // plate on the post and its plaque over the flap end (lifted over the wrap's tabs when the wrap is
  // on); until then the placeholder outline
  const glb = CLASP_MODEL ? claspFromModel(CLASP_MODEL, post, sg, P, wrapOn) : null;
  if (glb) claspFrame.model = glb;
  const explode = {
    origin: post.p.slice(), normal: post.n.slice(), stepCm: 1,
    parts: [
      { id: 'plate', layer: 0, ...(glb ? glb.plate : finishTrim(veinPlate(post))) },
      { id: 'plaque', layer: 3, ...(glb ? glb.plaqueExploded : finishTrim(addVeinClasp(trimSink(), claspFrame))) },
    ],
  };
  const joinRing = {
    front: ring.slice(0, highIndex + 1).map((q) => q.p.slice()),
    back: ring.slice(highIndex).reverse().map((q) => q.p.slice()),
    y: lowQ.p[1], circ: Number(wz.lengthCm) || length, lengthCm: length, halves, side,
  };
  const anchors = [
    { id: 'wrap-zip-low', point: liftPt(lowQ.cloth, lowQ.n, 0.3), normal: lowQ.n.slice() },
    { id: 'clasp-post', point: liftPt(post.p, post.n, 0.6), normal: post.n.slice() },
  ];
  const data = { side, ring, length, halves, highIndex, post, at, P, claspFrame, lengthCm: Number(wz.lengthCm) || length };
  return { joinRing, anchors, flap, tongue, claspFrame, explode, data };
}

/** The clasp's screw-back plate and its 6 mm post (seen only when the clasp is shown exploded). */
function veinPlate(post) {
  const sink = trimSink();
  addDisc(sink, post.p, post.n, 0.9, 0.12, 16);
  addDisc(sink, liftPt(post.p, post.n, 0.1), post.n, 0.3, 0.55, 12);
  return sink;
}

/**
 * (2A) The Vein clasp, placeholder until the drape bake's clasp.glb: a tapering three-branch
 * plaque 5.5 x 3.5 cm, 0.6 cm thick at its root and 0.25 cm at the tips, with rounded polished
 * edges and open space between the branches. frame.map(u, v, h): plaque cm (u towards the front
 * along the seam, v up, h off the cloth) to world. Returns the sink.
 */
function addVeinClasp(sink, frame) {
  const branches = [
    // [points (u, v)], width root -> tip, thickness root -> tip
    { pts: [[-2.5, -1.4], [-1.6, -1.05], [-0.4, -0.45], [0.9, 0.2], [2.0, 0.85], [2.6, 1.3]], w: [0.95, 0.24], h: [0.6, 0.25] },
    { pts: [[-0.55, -0.4], [0.4, -0.75], [1.4, -0.95], [2.45, -0.8]], w: [0.62, 0.2], h: [0.48, 0.25] },
    { pts: [[-0.7, -0.4], [-0.35, 0.35], [0.1, 1.0], [0.75, 1.55]], w: [0.6, 0.2], h: [0.48, 0.25] },
  ];
  for (const b of branches) addTaperBranch(sink, b.pts, b.w, b.h, frame.map);
  return sink;
}

/** One tapering branch: a flattened rounded section along a (u, v) polyline, mapped to world. */
function addTaperBranch(sink, pts, [w0, w1], [h0, h1], map) {
  const fine = [];
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 6; k++) { const t = k / 6; fine.push([lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]); }
  fine.push(pts[pts.length - 1]);
  const Ls = [0]; for (let i = 1; i < fine.length; i++) Ls.push(Ls[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]));
  const tot = Ls[Ls.length - 1];
  const S = 12; const base = sink.positions.length / 3;
  const n = fine.length;
  for (let i = 0; i < n; i++) {
    const a = fine[Math.max(0, i - 1)]; const b = fine[Math.min(n - 1, i + 1)];
    const tl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const tu = (b[0] - a[0]) / tl; const tv = (b[1] - a[1]) / tl;
    const f = Ls[i] / tot;
    // rounded ends: the width closes over the last few mm at both ends
    const capA = Math.sqrt(clamp(Ls[i] / 0.35, 0, 1)); const capB = Math.sqrt(clamp((tot - Ls[i]) / 0.3, 0, 1));
    const cap = Math.min(capA, capB);
    const w = lerp(w0, w1, Math.pow(f, 0.8)) * (0.25 + 0.75 * cap); const h = lerp(h0, h1, f) * (0.4 + 0.6 * cap);
    for (let k = 0; k < S; k++) {
      const ph = (k / S) * TAU; const c = Math.cos(ph); const sn = Math.sin(ph);
      const u = fine[i][0] - tv * c * w / 2; const v = fine[i][1] + tu * c * w / 2;
      sink.positions.push(...map(u, v, sn > 0 ? sn * h : sn * 0.03));
      sink.normals.push(0, 0, 0);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < S; k++) {
    const k2 = (k + 1) % S;
    const a = base + i * S + k; const b = base + i * S + k2; const c = base + (i + 1) * S + k; const d = base + (i + 1) * S + k2;
    sink.indices.push(a, b, c, b, d, c);
  }
  // end caps (fans)
  for (const [i, flip] of [[0, true], [n - 1, false]]) {
    const ci = sink.positions.length / 3;
    let cx = 0; let cy = 0; let cz = 0;
    for (let k = 0; k < S; k++) { const o = 3 * (base + i * S + k); cx += sink.positions[o]; cy += sink.positions[o + 1]; cz += sink.positions[o + 2]; }
    sink.positions.push(cx / S, cy / S, cz / S); sink.normals.push(0, 0, 0);
    for (let k = 0; k < S; k++) { const a = base + i * S + k; const b = base + i * S + ((k + 1) % S); if (flip) sink.indices.push(ci, b, a); else sink.indices.push(ci, a, b); }
  }
  smoothSinkNormals(sink, base);
}

/** Vertex normals of a trim sink's vertices from `from` on (area-weighted face normals). */
function smoothSinkNormals(sink, from = 0) {
  const P = sink.positions; const Nn = sink.normals; const I = sink.indices;
  for (let v = from; v < P.length / 3; v++) { Nn[3 * v] = 0; Nn[3 * v + 1] = 0; Nn[3 * v + 2] = 0; }
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    if (a < from || b < from || c < from) continue;
    const fn = cross([P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]], [P[3 * c] - P[3 * a], P[3 * c + 1] - P[3 * a + 1], P[3 * c + 2] - P[3 * a + 2]]);
    for (const v of [a, b, c]) { Nn[3 * v] += fn[0]; Nn[3 * v + 1] += fn[1]; Nn[3 * v + 2] += fn[2]; }
  }
  for (let v = from; v < P.length / 3; v++) { const l = Math.hypot(Nn[3 * v], Nn[3 * v + 1], Nn[3 * v + 2]) || 1; Nn[3 * v] /= l; Nn[3 * v + 1] /= l; Nn[3 * v + 2] /= l; }
}

/** skirt-base: waist -> hip -> skirt-length join (30 cm below the waist). */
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
  const yAt = (d) => fit.waistY - (d / dJoin) * SKIRT_JOIN_CM;
  const easeW = keysC[0] - fit.girthAt(yAt(0));
  const easeH = hipC - fit.girthAt(yAt(hipRing.d));
  const circAt0 = (d) => (d > 0 && d < hipRing.d ? fit.girthAt(yAt(d)) + lerp(easeW, easeH, smooth01(d / hipRing.d)) : spline(d));
  // (2A) a base with a wrap zip is drawn at its finished girth (the draft's, darts closed) below
  // the waistband, so the zip line on it is the zip's length (the drape bake zips the wrap onto
  // it); the tabs take in the waistband only, easing out over 2.5 cm below it
  const GZ = s3.wrapZip && Array.isArray(s3.wrapZip.girths) ? s3.wrapZip.girths.filter((g) => g && g.dCm >= 1 && g.dCm <= dJoin - 1 && g.cm > 0) : [];
  const gzAt = (d) => {
    if (d <= GZ[0].dCm) return GZ[0].cm;
    for (let k = 1; k < GZ.length; k++) if (d <= GZ[k].dCm) return lerp(GZ[k - 1].cm, GZ[k].cm, (d - GZ[k - 1].dCm) / (GZ[k].dCm - GZ[k - 1].dCm));
    return lerp(GZ[GZ.length - 1].cm, rings[rings.length - 1].circ, clamp((d - GZ[GZ.length - 1].dCm) / Math.max(0.5, dJoin - GZ[GZ.length - 1].dCm), 0, 1));
  };
  const wbZ = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  const circAt = GZ.length > 4 ? (d) => (d > wbZ && d < dJoin ? lerp(circAt0(d), Math.max(circAt0(d), gzAt(d)), smooth01((d - wbZ) / 2.5)) : circAt0(d)) : circAt0;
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
  const coverD = ctx.bodiceLongBy > 0 ? (ctx.bodiceLongBy * dJoin) / SKIRT_JOIN_CM + 1 : 0;
  const pleatStart = Math.max(num(PL && PL.stitchedCm, 8), Math.min(coverD, dJoin - 6));
  const pleatA = (d) => (PL ? clamp(num(PL.depthCm, 1.4), 0, 2.5) * smooth01((d - pleatStart) / 3) * (lengthOn ? 1 - smooth01((d - (dJoin - 5)) / 5) : 1) : 0);
  const pleatW = [];
  let maxOpen = 0;
  for (const d of ds) {
    let sol;
    const y = d > dJoin ? fit.waistY - SKIRT_JOIN_CM - (d - dJoin) : fit.waistY - (d / dJoin) * SKIRT_JOIN_CM;
    if (Math.abs(d - dJoin) < 1e-9) sol = join.sol;
    else if (d > dJoin) {
      // the lip, below the hem zip: the join's ring carried straight down (the pattern's sides run
      // straight on), eased out to the outer lip
      const yl = fit.waistY - SKIRT_JOIN_CM - (d - dJoin);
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
    // (2A) the ring as drawn: a wrap-zip base keeps its finished girth below the waistband
    if (key) ringRows.push({ d: key.d, circ: GZ.length > 4 ? circAt(key.d) : keysC[rings.indexOf(key)], draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols, gaps, openCm: sol.openCm, ...(A > 0.01 ? { pleated: true } : {}) });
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
    const SL = slitFn(DZ.slits, () => yH, { openCm: 4 });
    const cut = clipPart(main, SL.f);
    cut.name = 'skirt-base';
    const st = edgeStrip(cut, { width: 0.6 });
    parts = [cut, ...(st ? [st] : [])];
    baseDesign = { slits: SL.list };
  }
  const metal = trimSink(); const zip = trimSink(); const stitch = trimSink();
  // (2A) the Lode mini base: the wrap zip (a curved seam under a piped flap), its clasp post and
  // the Vein clasp; the same geometry in both displays (the drape bake checks the base surface)
  const WZ = s3.wrapZip && Array.isArray(s3.wrapZip.line) && s3.wrapZip.line.length > 8
    ? wrapZipOnBase({ rowsW, ds, cols, fit, wz: s3.wrapZip, dJoin, wrapOn: !!(ctx.wornKinds && ctx.wornKinds.has('wrap-extension')) }) : null;
  let clasp = trimSink();
  if (WZ) {
    parts.push(WZ.flap, WZ.tongue);
    if (WZ.claspFrame.model) clasp = WZ.claspFrame.model.plaqueSink;
    else addVeinClasp(clasp, WZ.claspFrame);
    // workshop: the two zip halves and the invisible entry zip as lines
    addTube(zip, WZ.data.ring.slice(0, WZ.data.highIndex + 1).map((q) => liftPt(q.cloth, q.n, 0.14)), 0.12, { sides: 5, flat: 0.5 });
    addTube(zip, WZ.data.ring.slice(WZ.data.highIndex).map((q) => liftPt(q.cloth, q.n, 0.14)), 0.12, { sides: 5, flat: 0.5 });
    if (s3.entryZip && Number.isFinite(Number(s3.entryZip.endDCm))) {
      const th = sideSign(s3.entryZip.side) > 0 ? 90 : 270;
      const ez = [];
      for (let d = 0.5; d <= Number(s3.entryZip.endDCm) + wb; d += 1) { const q = WZ.data.at(th, d); if (q) ez.push(liftPt(q.p, q.n, 0.1)); }
      if (ez.length > 1) addTube(zip, ez, 0.07, { sides: 4 });
    }
  }
  // waistband stitch line + tabs
  const bandRowI = ds.findIndex((d) => d >= wb - 1e-9);
  const bandRow = rowsW[Math.max(1, bandRowI)];
  addRowStitch(stitch, bandRow, cols, gaps);
  // (2A) the gather-side tab sits 3 cm towards the back (clear of the entry zip): shape3d.adjusters
  const tabBack = {};
  for (const a of Array.isArray(s3.adjusters) ? s3.adjusters : []) if (sideSign(a && a.side)) tabBack[sideSign(a.side)] = num(a.offsetBackCm, 0);
  addWaistTabs(parts, metal, stitch, rowsW[0], bandRow, cols, adj.setting || { leftButton: 1, rightButton: 1 }, gaps, openSidesOf(rowsW[0], cols, gaps), num(ctx.coverY, Infinity), tabBack);
  if (maxOpen > 0.3) addOpeningEdges(stitch, rowsW.map((r) => ({ p: (k) => [r[3 * k], r[3 * k + 1], r[3 * k + 2]] })), gaps);
  addZip(zip, rowPoints(rowsW[joinI], cols), () => [0, rowsW[joinI][1], 0], 0.14, gaps);
  // centre-back seam (where the print meets itself, or doesn't, as on real cloth)
  const seam = trimSink();
  if (!ctx.luxe) addSeamLine(seam, rowsW.map((r) => [r[0], r[1], r[2]]), (k, p) => [0, p[1], 0]);
  // side seams (closed vents), below the waistband
  if (maxOpen <= 0.3 && !ctx.luxe) for (const g of gaps) addSeamLine(seam, rowsW.slice(Math.max(1, bandRowI)).map((r) => [r[3 * g], r[3 * g + 1], r[3 * g + 2]]), (k, p) => [0, p[1], 0]);
  return {
    parts, trims: { metal, zip, stitch, seam, ...(WZ ? { clasp } : {}) }, ringRows, cRef,
    ringParts: parts[0] !== main ? [main] : null, ...(baseDesign ? { design: baseDesign } : {}),
    topY: fit.waistY, bottomY: rowsW[rowsW.length - 1][1],
    joinRings: { 'skirt-length': { row: rowsW[joinI], y: join.y, circ: J }, ...(WZ ? { 'wrap-zip': WZ.joinRing } : {}) },
    ...(WZ ? { wrapZip: WZ.data, anchors: WZ.anchors, explode: WZ.explode } : {}),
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
  const DR = drapeOf(DZ && DZ.drape);
  let rings = cleanRings(s3.rings, [{ d: 0, circ: 114 }, { d: 40, circ: 130 }]);
  const J = rings[0].circ;
  const L0 = rings[rings.length - 1].d;
  // designed hem: the length below the join at every angle (pattern lengths at CF, CB, sides)
  const HEM = DZ ? hemLength({ base: L0, hem: DZ.hem, asym: DZ.asym, lengthsCm: s3.lengthsCm }) : null;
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
  const godets = DZ && DZ.godets ? { n: clamp(Math.round(num(DZ.godets.count, 6)), 4, 12), depth: num(DZ.godets.depthCm, 25) } : null;
  let F = DZ ? foldsOf(draft) : shapeFolds(shape);
  if (godets) F = { count: godets.n, absorb: 0.7, style: 'skirt', type: 'flare' };
  if (tiers) F = { count: 15, absorb: 0.4, style: 'gather', type: 'gather' };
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
  const heavyCut = !!DZ && !tiers && !godets && cEnd > gravityMax * 1.15;
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    let absorb = F.absorb * smooth01(d / 14);
    if (godets) absorb = F.absorb * smooth01((d - Lg) / Math.max(4, godets.depth * 0.6));
    if (tiers) { const cb = Math.min(c, tierBase(d), gravityMax * 1.1); return { c, cBase: cb, foldMax: 2.4, blend: lerp(0.45, 1, smooth01(d / 20)), asp: lerp(0.8, 0.9, smooth01(d / L)) }; }
    let blend = lerp(0.45, 1, smooth01(d / 20));
    if (DZ && DR.name === 'crisp') { absorb *= 0.4; blend = lerp(0.6, 1, smooth01(d / 10)); }
    // fluid falls closer to the legs: the cloth it does not need goes into soft folds
    if (DZ && DR.name === 'fluid' && !tiers) absorb = Math.max(absorb, DR.absorb * smooth01(d / 18) * (c > J * 1.05 ? 1 : 0.35));
    // luxe display: the cloth skims the hip and the top of the thigh and only breaks into folds
    // lower down (a bias fall), the folds deepening towards the hem
    if (LUX && !tiers && !godets) { const lo = smooth01((d - 4) / Math.max(12, L * 0.55)); absorb = Math.max(absorb * lo, DR.name === 'fluid' ? 0.7 * lo : absorb * lo); }
    const cb = cRef + (1 - absorb) * (c - cRef);
    // gravity: the held-in ring widens gradually from the join to the hem, never a shelf
    const gMax = lerp(J, Math.max(J, gravityMax), smooth01(d / Math.max(10, L * 0.85)));
    return { c, cBase: heavyCut ? Math.min(cb, Math.max(Math.min(cRef, gMax), gMax)) : cb, foldMax: heavyCut ? FOLD_MAX : 0, blend, asp: lerp(0.8, DZ && DR.name === 'crisp' ? Math.max(hemAsp, 0.9) : hemAsp, smooth01(d / L)) };
  };
  // a full hem held in by gravity needs folds to take the surplus: 8-12 vertical folds
  const heavy = heavyCut;
  const wavesD = heavy ? foldWaves(rctx, 12, 'skirt', 0.4, LUX) : DZ && DR.name === 'fluid' && !waves ? foldWaves(rctx, DR.folds, 'skirt', 0.4, LUX) : waves;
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
      const dip = 0.05 * Math.pow(d / L, 3) * F.absorb * 8 * (DZ ? DR.dip : 1);
      for (let j = 0; j < cols; j++) row[3 * j + 1] -= dip * wavesOut[j];
    }
    rowsW.push(row);
    vs.push(-d);
    wts.push(Math.pow(drops[i] / span, 1.5));
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    // (held: gravity keeps a full hem near the body; the cloth beyond what its folds show hangs
    // inside them, so the drawn ring is shorter than the cloth, as with released pleats)
    if (key && !(tiers && d > 0) && !(DZ && key.d > L0 + 0.01)) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols, gaps, openCm: sol.openCm, ...(heavyCut && i > 0 && sol.perim < key.circ * 0.98 ? { held: true } : {}) });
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
    motionScale: DZ ? DR.motion : 1,
    openCm: maxOpen,
    ...(designOut ? { design: designOut } : {}),
  };
}

/** Ring spec for the trouser-leg join (right leg), shared by shorts and trouser legs. */
function legRingAt(fit, y, circ, blend = 0.35, extra = {}) {
  const k = fit.legAt(y, 'right');
  const ctx = ringCtx(LEG_COLS, Math.PI); // seam on the inside leg
  const body = bodyRays(ellipsePoly(k.a, k.b, 64), ctx);
  const wall = WALL_X + (extra.slit || 0);
  const sol = solveSplit({ ctx, body, blend, asp: 1, circ, cBase: extra.cBase ?? circ, waves: extra.waves || null, clampMinX: wall - k.cx, gap: extra.gap ?? LIMB_GAP }, SPLITS.leg);
  return { k, ctx, sol };
}

function legJoinY(fit, shortsS3) {
  let rise = shortsS3 ? num(shortsS3.riseCm, NaN) : NaN;
  // no shorts base in the outfit: where a shorts base drafted for this body would put it
  const P = fit.params || {};
  if (!Number.isFinite(rise) && Number.isFinite(P.hip)) rise = bodyRiseOf(P, { height: fit.H, hip: P.hip }).cm + SHORTS_DEFAULTS.base.crotchEaseCm;
  const crotch = Number.isFinite(rise) ? fit.waistY - rise : fit.crotchY - 3;
  // the cloth crotch sits just below the body's crotch
  const yc = Math.min(crotch, fit.crotchY - 4.5);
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
  const J = num(s3.legJoinCirc, 75);
  const wb = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  const { yc, yJoin } = legJoinY(fit, s3);
  const rise = fit.waistY - yc;
  const Lc = LEG_COLS;
  const { C, q1, q3 } = SH;
  const tctx = ringCtx(Lc, Math.PI);
  // waist -> hip: the cloth follows the body (darts) with the ease blending
  // from the waist's to the hip's; below the hip line the seat keeps its size
  const easeW = W - fit.girthAt(fit.waistY);
  const easeH = Hh - fit.girthAt(fit.waistY - hipD);
  const circAt = (d) => (d <= 0 ? W : d < hipD ? fit.girthAt(fit.waistY - d) + lerp(easeW, easeH, smooth01(d / hipD)) : Hh);
  const dsTop = rowDistances([hipD], rise, 1.2);
  const rows = []; const vs = []; const hid = []; const ringRows = [];
  const isOuter = (j) => j >= q1 && j <= q3;
  const innerS = (j) => (((j - q3) + C) % C) / (C - q3 + q1); // 0 at CF -> 1 at CB
  let maxOpen = 0;
  const upperRow = (y, circ, d) => {
    const body = bodyRays(fit.polyAt(y), tctx);
    const gap = d <= wb ? WAIST_GAP : d < hipD ? clamp((circ - fit.girthAt(y) - 0.3) / TAU, WAIST_GAP, GAP) : GAP;
    // luxe display: below the high hip the cloth bridges the hollows (between the thighs, under the
    // seat) as tailored cloth does, instead of following every curve of the body
    const blend = ctx.luxe ? 0.14 * smooth01((d - hipD * 0.4) / Math.max(1, hipD * 0.6)) + 0.16 * smooth01((d - hipD) / Math.max(1, rise - hipD)) : 0;
    const sol = solveRing({ ctx: tctx, body, blend, asp: 0.78, circ, gap });
    // the half carries one side vent: half of whatever the body needs beyond the cloth
    const sp = splitRing(sol.xy, Lc, SPLITS.torsoHalf, sol.excess > 0.05 ? sol.excess / 2 : 0);
    maxOpen = Math.max(maxOpen, sp.openCm);
    const xy = sp.xy;
    const row = new Float64Array(C * 3);
    const cf = [xy[2 * q3], xy[2 * q3 + 1]]; const cb = [xy[2 * q1], xy[2 * q1 + 1]];
    // the hidden centre wall runs just inside the body, from CF to CB
    const zIn = (z) => (y > fit.crotchY - 3.6 ? z - Math.sign(z) * 1.2 : z);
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
  const torsoBottom = fit.crotchY - 3.4;
  for (const d of dsTop) {
    const y = fit.waistY - d;
    const u = upperRow(y, circAt(d), d);
    rows.push(u.row);
    vs.push(-d);
    hid.push(y > torsoBottom - 0.2);
    if (Math.abs(d) < 1e-9) ringRows.push({ d: 0, circ: W, draftCirc: W0, part: 'torso', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: 2 * u.openCm });
    if (Math.abs(d - hipD) < 1e-9) ringRows.push({ d: hipD, circ: Hh, draftCirc: H0, part: 'torso', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: 2 * u.openCm });
  }
  // transition: crotch -> leg join
  const nT = 9;
  let joinOpen = 0;
  for (let i = 1; i <= nT; i++) {
    const u = i / nT;
    const y = yc - u * INSEAM_CM;
    const A = upperRow(y, Hh, rise + u * INSEAM_CM).row;
    const B = legRingAt(fit, y, J);
    if (i === nT) joinOpen = B.sol.openCm;
    maxOpen = Math.max(maxOpen, B.sol.openCm);
    const w = i === nT ? 1 : smooth01(Math.pow(u, 0.8));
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
    vs.push(-(rise + u * INSEAM_CM));
    hid.push(false);
  }
  ringRows.push({ d: rise + INSEAM_CM, circ: J, draftCirc: J, part: 'leg', row: rows.length - 1, cols: C, gaps: SH.gaps, openCm: joinOpen });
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
  addWaistTabs(parts, metal, stitch, waistFull.row, bandFull.row, waistFull.cols, adj.setting || { leftButton: 1, rightButton: 1 }, waistFull.gaps, openSidesOf(waistFull.row, waistFull.cols, waistFull.gaps), num(ctx.coverY, Infinity));
  if (maxOpen > 0.3) {
    for (const sg of [1, -1]) addOpeningEdges(stitch, rows.map((r) => ({ p: (k) => [sg * r[3 * k], r[3 * k + 1], r[3 * k + 2]] })), SH.gaps);
  }
  const joinRow = rows[rows.length - 1];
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
    topY: fit.waistY, bottomY: yJoin,
    joinRings: { 'trouser-leg': { row: joinRow, y: yJoin, circ: J } },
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
  const F = foldsOf(draft);
  const ds = rowDistances(rings.map((r) => r.d), L, 1.25);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 10);
    return { c, cBase: cRef + (1 - absorb) * (c - cRef), blend: lerp(0.35, 1, smooth01(d / 22)) };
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
  const hemY = floorLen ? want : Math.max(floorY, want);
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
  const DR = drapeOf(DZ && DZ.drape);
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
  if (DZ && DZ.crease) {
    for (const row of rows) {
      const k = fit.legAt(row[1]);
      let jb = 0; let best = -Infinity;
      for (let j = 0; j < cols; j++) { const dz = row[3 * j + 2] - k.cz; if (dz > best) { best = dz; jb = j; } }
      creaseCols.push(jb);
      // (luxe display: the crease is pressed in below the join, so the join ring stays one cloth)
      const fade = ctx.luxe ? smooth01((yJoin - row[1]) / 10) : 1;
      for (const [j, a] of [[jb, 0.32], [(jb + 1) % cols, 0.12], [(jb - 1 + cols) % cols, 0.12]]) row[3 * j + 2] += a * fade;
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
  if (DZ && (floorLen || num(DZ.hemSplit, 0) > 0.5)) {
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
    motionScale: DZ ? DR.motion : 1, ...(legDesign ? { design: legDesign } : {}),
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
function sleeveLayout(rings, F) {
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const ds = rowDistances(rings.map((r) => r.d), L, 1.0);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 6);
    return { c, cBase: cRef + (1 - absorb) * (c - cRef), blend: lerp(0.3, 0.85, smooth01(d / 18)) };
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
function buildSleeve(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 37 }, { d: 45, circ: 24 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const DZ = s3.design && typeof s3.design === 'object' && s3.design.kind === 'sleeve' ? s3.design : null;
  const DR = drapeOf(DZ && DZ.drape);
  // a designed flared cuff (a 3D concept): the last lenCm of the sleeve opens into a cone
  const cuffF = DZ && DZ.cuff && DZ.cuff.type === 'flare' ? { len: clamp(num(DZ.cuff.lenCm, 6), 3, 20), k: clamp(num(DZ.cuff.flare, 1.4), 1, 2) } : null;
  const circAt0 = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const circAt = cuffF ? (d) => circAt0(d) * (1 + (cuffF.k - 1) * smooth01((d - (L - cuffF.len)) / cuffF.len)) : circAt0;
  const F = foldsOf(draft);
  // (luxe display: a sleeve worn detached, on a bare shoulder, starts 5 cm further down the arm, a
  // clean ring round the upper arm, clear of the body beside the hanging arm)
  const detachedLux = !!(ctx.luxe && ctx.bodiceBare && (ctx.bodiceBare[1] || ctx.bodiceBare[-1]));
  const tJ = sleeveJoinT(fit, ctx.capSleeveCm || 10) + joinGapOf(ctx) + (detachedLux ? 5 : 0);
  const cols = ARM_COLS + SPLITS.arm.cols.length;
  const gaps = SPLITS.arm.cols.slice();
  const actx = ringCtx(ARM_COLS, Math.PI);
  const waves = F.count ? foldWaves(actx, F.count, F.style, 0.3, !!ctx.luxe) : null;
  const lay0 = sleeveLayout(rings, F);
  const { ds, ax } = lay0;
  const spec = !DZ ? lay0.spec : (d) => {
    // designed: crisp holds a smooth even tube off the arm; fluid hangs and folds
    const sp = lay0.spec(d);
    const c = circAt(d);
    return { c, cBase: Math.min(c, sp.cBase * (c / Math.max(1e-6, circAt0(d)))), blend: clamp(sp.blend + Math.max(0, DR.blend) * smooth01(d / 10), 0, 1) };
  };
  // a close cuff may sit nearer the arm than the sleeve above it (CUFF_EASE): only as near as
  // its size needs, down to CUFF_GAP; a looser cuff keeps the usual clearance
  const cuffD = cuffStart(rings);
  const gapAt = (d, t) => {
    if (d < cuffD - 1e-6) return LIMB_GAP;
    const kk = fit.armAt(Math.min(t, tMax), 'right');
    return clamp((circAt(d) - ellipsePerim(kk.a, kk.b) - 0.05) / TAU, CUFF_GAP, LIMB_GAP);
  };
  const tMax = fit.armPath ? fit.armPath.tEnd - 4 : tJ + L;
  const rows = []; const vs = []; const wts = []; const ringRows = []; const frames = [];
  let maxOpen = 0;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const t = Math.min(tJ + ax[i], tMax);
    let R; let k;
    if (i === 0) { R = armRing(fit, tJ, J); k = R.k; } else {
      const sp = spec(d);
      R = armRing(fit, t, sp.c, { cBase: sp.cBase, waves, blend: sp.blend, gap: gapAt(d, t) });
      k = R.k;
    }
    // loose sleeves hang a little: shift the ring centre downwards (towards -u)
    let sag = [0, 0];
    if (i > 0) {
      const armR = (k.a + k.b) / 2;
      const sp = spec(d);
      const excess = Math.max(0, sp.cBase / TAU - armR - gapAt(d, t));
      const m = Math.min(0.75 * Math.min(k.a, k.b), 0.5 * excess * (DZ ? DR.sag : 1)) * smooth01(d / 8);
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
        const er = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang)) + (d >= cuffD - 1e-6 ? gapAt(d, t) : GAP);
        const rr = Math.hypot(X, Y) || 1;
        if (rr < er) { xy[2 * j] = (X / rr) * er - sag[0]; xy[2 * j + 1] = (Y / rr) * er - sag[1]; }
      }
    }
    // the join row is pushed exactly like the cap's join row so the two coincide
    rows.push(pushArmRow(armRowWorld(k, R.sol.xy, cols, sag), fit, i === 0 ? null : ctx.bodiceRadius, k.T));
    vs.push(-d);
    wts.push(Math.pow(d / L, 1.6));
    frames.push(k);
    maxOpen = Math.max(maxOpen, R.sol.openCm);
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key && !(cuffF && key.d > L - cuffF.len + 1e-6)) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 'sleeve', row: rows.length - 1, cols, gaps, plane: k.T.slice(), openCm: R.sol.openCm });
  }
  const cRef = Math.sqrt(J * Math.max(J * 0.6, cEnd));
  const centreOf = (i) => { const k = fit.armAt(Math.min(tJ + ax[i], tMax)); return k.c; };
  const right = gridPart(rows, cols, { v: vs, cRef, outward: centreOf, weights: wts, field: 'armR', gaps, uSinglePanel: true });
  right.frames = frames;
  right.name = 'sleeve-right';
  const last = rows[rows.length - 1];
  const kE = fit.armAt(Math.min(tJ + ax[ax.length - 1], tMax));
  const hem = rollStrip(last, cols, kE.c, kE.T, -L, cRef, undefined, gaps, { uSinglePanel: true });
  hem.weights.fill(1); hem.field = 'armR'; hem.grid.motion = true;
  hem.frames = [frames[frames.length - 1], frames[frames.length - 1]];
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
    parts: sleeveParts, trims, ringRows, cRef, openCm: maxOpen, ringParts: sides.length === 2 ? null : [right], motionScale: DZ ? DR.motion : 1, side: sides.length === 2 ? 'both' : DZ.side,
    topY: rows[0][1], bottomY: Math.min(...Array.from({ length: cols }, (_, j) => last[3 * j + 1])),
    joinRings: { sleeve: { row: rows[0], t: tJ, circ: J } },
    motion: { field: 'arm', tJ, L },
  };
}

// ---- bodice -----------------------------------------------------------------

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
    const yMax = Math.max(...base.map((p) => p[1]));
    const h = neck.collar.heightCm * fit.s;
    const funnel = neck.collar.style === 'funnel';
    const nR = 7;
    const rowsC = []; const vs = [];
    for (let i = 0; i < nR; i++) {
      const k = i / (nR - 1);
      const row = new Float64Array(cols * 3);
      for (let j = 0; j < cols; j++) {
        const p = base[j];
        const yTopC = funnel ? lerp(p[1] + h, yMax + h * 0.8, 0.75) : lerp(p[1] + h, yMax + h * 0.85, 0.35);
        const y = lerp(p[1], yTopC, k);
        const dx = p[0]; const dz = p[2] - zc; const r0 = Math.hypot(dx, dz) || 1;
        const grow = funnel ? 0.35 + 2.6 * Math.pow(k, 1.4) : 0.3 - 0.25 * k;
        const r = Math.max(r0 + grow, 6.6 * fit.s + 0.9);
        row[3 * j] = (dx / r0) * r; row[3 * j + 1] = y; row[3 * j + 2] = zc + (dz / r0) * r;
      }
      rowsC.push(row); vs.push(h * k);
    }
    let collar = gridPart(rowsC, cols, { v: vs, cRef: 50, outward: (i) => [0, rowsC[i][1], zc], uWrap: true });
    collar.name = 'collar';
    collar = markRows(collar, [nR - 1]);
    const st = edgeStrip(collar, { width: 0.7 });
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
  const DR = drapeOf(DZ && DZ.drape);
  const HEM = DZ ? hemLength({ base: num(DZ.lengthCm, 0), hem: DZ.hem, asym: DZ.asym, lengthsCm: s3.lengthsCm }) : null;
  const hemYAt = HEM ? (a) => fit.waistY - HEM.lenAt(a) : null;
  const shoulderStyle = DZ ? String((DZ.shoulder && DZ.shoulder.style) || 'cap') : 'cap';
  // which shoulders carry no cap: x > 0 is the wearer's left (mesh-cuts.js)
  const bare = { 1: false, '-1': false };
  // a set shoulder with no sleeve zipped on is a clean sleeveless armhole: cap height 0, never a dome
  const setBare = !!DZ && shoulderStyle === 'set' && !ctx.hasSleeves && !DZ.armlets;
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
  const tailWaves = DZ && DR.name === 'fluid' ? foldWaves(bctx, 12, 'skirt', 0.3) : null;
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
  const tRoot = fit.armPath ? fit.armPath.tStart : -3.5 * fit.s;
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
  const capRing = (t) => {
    if (t >= tJ && !setLies) return armRing(fit, tJ, J, { blend: 0.3 });
    const k = fit.armAt(Math.min(t, tJ));
    const armG = TAU * Math.sqrt((k.a * k.a + k.b * k.b) / 2);
    const u = smooth01((t - tRoot) / Math.max(1, tJ - tRoot));
    let circ = Math.max(armG + TAU * 0.75, lerp(armG + TAU * 0.75, J, Math.pow(u, 0.7)));
    if (setLies) return armRing(fit, Math.min(t, tJ), armG + TAU * 0.35, { blend: 0.3 });
    if (head === 'set') circ = Math.max(armG + TAU * 0.4, lerp(armG + TAU * 0.4, J, Math.pow(clamp((t - tRoot) / Math.max(1, tJ - tRoot), 0, 1), 1.6)));
    if (head === 'flat') circ = Math.max(armG + TAU * 0.6, lerp(armG + TAU * 0.6, J, u));
    // sharp and standing keep a close, flat crown: the line comes from the extended shoulder
    // (sharpenShoulder below) or the fin (shoulderFin), never from a domed sleeve head
    if (head === 'sharp' || head === 'standing') circ = Math.max(armG + TAU * 0.6, lerp(armG + TAU * 0.6, J, u));
    if (head === 'pleated') { const c2 = J * lerp(1.9, 1, smooth01(u)); return armRing(fit, t, Math.max(circ, c2), { blend: 0.6, waves: capWaves, cBase: Math.max(circ, c2 * 0.8) }); }
    return armRing(fit, t, circ, { blend: 0.3 });
  };
  const rootR = capRing(tRoot);
  const domeR = (head === 'set' ? 0.45 : head === 'flat' ? 1.2 : head === 'sharp' ? 0.5 : head === 'standing' ? 0.5 : 2.2) * fit.s; // the rounded top of the cap over the shoulder (sharp and standing: crown under 2 cm)
  const DOME = 6;
  for (let q = DOME; q >= 1; q--) {
    const ph = (q / DOME) * (Math.PI / 2);
    const xy = rootR.sol.xy.map((v) => v * Math.cos(ph));
    const t = tRoot - domeR * Math.sin(ph);
    // (T at the root points from the root towards the shoulder joint)
    const k = { ...rootR.k, c: rootR.k.c.map((v, i) => v - rootR.k.T[i] * domeR * Math.sin(ph)) };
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
  const capCentre = (i) => {
    const t = capT[i];
    if (t >= tRoot) return fit.armAt(t).c;
    return rootR.k.c.map((v, q) => v - rootR.k.T[q] * (tRoot - t));
  };
  if (head === 'sharp') sharpenShoulder(capRows, capT, capCentre, { tStart: tRoot - domeR, tPeak: fit.shoulderPointT + 1.5, tEnd: tJ, extendCm: 5 * fit.s, raiseCm: 1.2 });
  const capPart = gridPart(capRows, capCols, { v: capT.map((t) => -(t - fit.shoulderPointT)), cRef: J, outward: capCentre, gaps: capGaps, uSinglePanel: true });
  // standing: a single-layer fin on the shoulder seam (built from the cap's top line)
  const finR = head === 'standing' ? shoulderFin(capRows, capT, { tPeak: fit.shoulderPointT + 1, standCm, cRef: J, fit }) : null;
  // radius of the cap tube around the arm axis (dome included), for clipping the bodice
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
    if (t > tFar || t < tRoot - domeR) return null;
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
    return { R, r: Math.hypot(X, Y) };
  };

  // designed open edges: the neckline (or top edge), the hem, cut-outs and cut-in armholes
  const CUTS = DZ && (DZ.cutouts || []).length ? cutoutFn(DZ.cutouts, fit) : null;
  const fArmBare = (x, y, z) => {
    if (!cutIn || !bare[x >= 0 ? 1 : -1]) return -1;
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
  const fBodice = (x, y, z) => {
    let f = DZ ? fOpen(x, y, z) : neck.f(x, y, z);
    // (1B: the underarm scoop round the hanging arm is kept on a bare side in luxe too; the
    // slivers it can leave go with dropIslands below)
    const c = capRadiusAt([x, y, z]);
    if (c && c.R > 0) f = Math.max(f, c.R - c.r - 0.05);
    const gh = gapHalfAt(y);
    if (gh > 0.02) f = Math.max(f, gh - sideArc(x, y, z));
    return f;
  };
  const fCap = (x, y, z) => {
    let f = neck.f(x, y, z);
    const rb2 = bodiceR(y, Math.atan2(z, x));
    if (rb2 > 0) f = Math.max(f, rb2 - Math.hypot(x, z) + 0.02);
    return f;
  };
  const bodicePart0 = clipPart(surface, fBodice);
  // (luxe display: slivers of cloth the cuts leave cut off from the bodice, under an arm, go)
  const bodicePart = LUX ? smoothCutEdges(dropIslands(bodicePart0, 0.04)) : bodicePart0;
  // the zip: centre front, or centre back for a back-zip design
  const cf = DZ && DZ.closure === 'back-zip' ? 0 : cols / 2;
  const seamPts = rowsW.map((r) => [r[3 * cf], r[3 * cf + 1], r[3 * cf + 2]]).filter((p) => fBodice(p[0], p[1], p[2]) < -0.3);
  const capR = clipPart(capPart, fCap);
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
  if (DZ) {
    const st = edgeStrip(bodicePart, { keep: (x, y, z) => Math.abs(fOpen(x, y, z)) < 0.15 && !(seamless && y < fit.waistY + 0.6), ...(LUX || cleanEdge ? { roll: 0.24, outer: !cleanEdge } : {}) });
    if (st) { if (cleanEdge) st.band = true; parts.push(st); }
  } // (round 3: luxe, a rolled edge)
  if (!bare[1]) parts.push(capR);
  if (!bare[-1]) parts.push(capL);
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
  if (LUX && DZ && DZ.closure === 'back-zip' && seamPts.length >= 2) {
    const zp = seamPts.map((p) => { const d = norm3([p[0], 0, p[2]]); return [p[0] + d[0] * 0.06, p[1], p[2] + d[2] * 0.06]; });
    addTube(zipCB, zp, 0.06, { sides: 5, flat: 0.45 });
    const top = zp[zp.length - 1]; const out = norm3([top[0], 0, top[2]]);
    addDisc(zipCB, [top[0] + out[0] * 0.05, top[1] - 0.6, top[2] + out[2] * 0.05], out, 0.16, 0.05, 8);
  }
  {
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
    parts, trims: { metal, ribbon, zip, stitch, seam, ...accents, ...(zipCB.positions.length ? { zipCB } : {}) }, ringRows, cRef: bustC,
    surfaceRows: rowsW, surfaceCols: cols,
    topY: fit.torsoTopY, bottomY: HEM ? fit.waistY - HEM.max : yBot,
    ...(DZ ? { design: { hem: HEM, hemYAt, bare, armlet, neck: { kind: neck.kind, topEdge: neck.topEdge, collar: neck.collar }, drape: DR.name } } : {}),
    ...(DZ && tailSpan > 8 ? { motion: { field: 'skirt', topY: fit.waistY, hemY: fit.waistY - HEM.max } } : {}),
    ...(DZ ? { motionScale: DR.motion } : {}),
    joinRings: { sleeve: { row: capJoinRow, t: tJ, circ: J } },
    lacing: { gapBustCm: lacingGap(fit.bustY), gapWaistCm: lacingGap(fit.waistY), maxGapCm: maxGap, eyelets: eyelets.length, topY: lacingTop, underlayHalfCm: underHalf },
    neckline: { kind: neck.kind, depthCm: neck.D, widthCm: neck.half * 2, yN: neck.yN },
    capRows, bodiceRadius: bodiceR, openCm: Math.max(capOpen, Math.max(lacingGap(fit.bustY), lacingGap(fit.waistY)) - maxGap),
  };
}

// ---------------------------------------------------------------------------
// (2A, C5) The wrap: a procedural preview on the base's curved zip
// ---------------------------------------------------------------------------

/** A point of the built wrap-zip ring at arc s from the low point (front half first). */
function ringAt(ring, s) {
  let lo = 0; let hi = ring.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ring[m].s <= s) lo = m; else hi = m; }
  const a = ring[lo]; const b = ring[hi]; const t = clamp((s - a.s) / ((b.s - a.s) || 1), 0, 1);
  const L3 = (u, v) => [lerp(u[0], v[0], t), lerp(u[1], v[1], t), lerp(u[2], v[2], t)];
  return { p: L3(a.p, b.p), n: norm3(L3(a.n, b.n)), theta: lerp(a.theta, b.theta, t), d: lerp(a.d, b.d, t) };
}

/** Flat eyelet tabs (2.5 x 4.5 cm) on the clasp post: the two wrap ends and the lifted pick-up. */
function wrapTabs(frame, us) {
  const sink = trimSink();
  for (const [u, tilt] of us) addTaperBranch(sink, [[u, 1.25], [u + tilt, -3.25]], [2.5, 2.3], [0.16, 0.14], frame.map);
  return sink;
}

/**
 * The wrap drawn procedurally (rendering 'simplified', until a prepared drape is registered for
 * the kind): one panel hanging from the whole wrap-zip ring of the worn base, a cone with the
 * draft's flare (7 degrees), an equal drop below the zip everywhere (so the hem runs parallel to
 * the curved seam), pushed out (never in) over the base and the legs. Outward-only folds, deeper
 * where the pleats near both ends are released below their stitching; the front end (A) laps over
 * end B at the low point and its pick-up is lifted to the clasp post, which opens the front
 * diagonally. The open ends and the hem are the edge band (group 1). Returns null when it can't
 * hang (no wrap zip on the worn base, or a zip on the other hip).
 */
function buildWrapProcedural(d, fit, ctx) {
  const base = ctx && ctx.wrapBase;
  const WZ = base && base.wrapZip;
  const s3 = (d && d.shape3d) || {};
  const w = s3.wrap || {};
  if (!WZ || !Array.isArray(WZ.ring) || WZ.ring.length < 8) return null;
  if ((w.side || s3.side || 'left') !== WZ.side) return null;
  const ring = WZ.ring; const L = WZ.length;
  const DROP = num(w.dropCm, num(s3.lengthsCm && s3.lengthsCm.front, 60));
  const fl = (num(w.flareDeg, 7) * Math.PI) / 180;
  const pleats = Array.isArray(w.pleats) ? w.pleats : [];
  const lifted = (Array.isArray(w.pickups) ? w.pickups : []).find((q) => q && q.lifted);
  const PICK = Math.min(DROP - 10, num(lifted && lifted.belowTopCm, num(s3.pickupCm, 26)));
  const deep = (w.fullness || s3.fullness) === 'deep';
  // columns along the zip (from the low point over the front: end A, round the back: end B), rows down
  const EB = 0.3; // the edge band's width (the rolled edge, 2 mm, and its shadow)
  const sCols = [0, EB];
  { const n = Math.max(60, Math.round((L - 2 * EB) / 0.6)); for (let k = 1; k < n; k++) sCols.push(EB + ((L - 2 * EB) * k) / n); }
  sCols.push(L - EB, L);
  const tRows = [];
  for (let t = 0; t < DROP - EB - 1e-6; t += 1.2) tRows.push(t);
  tRows.push(DROP - EB, DROP);
  const C = sCols.length; const R = tRows.length;
  // what the panel hangs over: the base without its flap (the wrap's top edge lies under the
  // flap) and the body (the legs' hull below the crotch)
  const baseParts = (base.parts || []).filter((q) => q && q.name !== 'wrap-zip-flap' && q.name !== 'wrap-zip-tongue');
  let yTop = -Infinity; for (const q of ring) yTop = Math.max(yTop, q.p[1]);
  const yBot = yTop - DROP - 2;
  const surf = surfaceRadius(baseParts.map((q) => q.positions), Math.min(base.bottomY, yTop) - 1, yTop + 1);
  const baseBot = base.bottomY;
  const bodyR = (th, y) => { const poly = fit.polyAt(y); const h = poly ? rayPoly(poly, Math.cos(th), Math.sin(th)) : null; return h ? h.t : 0; };
  const need = (th, y) => Math.max(y >= baseBot - 0.2 ? surf(th, y) + 0.35 : 0, bodyR(th, y) + GAP + 0.4);
  // end A's pick-up: lifted to the post, fading round the front; its lap over end B
  const wA = (s) => Math.exp(-((s / 24) ** 2));
  const lapA = (s) => 0.55 * Math.exp(-((s / 5) ** 2));
  const pleatAmp = (s, t) => {
    let a = 0;
    for (const q of pleats) {
      const st = num(q.stitchedCm, 6); const at = num(q.sZipCm, 0);
      const ds = Math.min(Math.abs(s - at), Math.abs(s - at - L), Math.abs(s - at + L));
      a += Math.exp(-((ds / 2.6) ** 2)) * smooth01((t - st) / 9) * (deep ? 2.6 : 2.1);
    }
    return a;
  };
  const LAM = L / Math.max(8, Math.round(L / 9.5)); // fold spacing round the zip (a whole number of folds)
  const rows = Array.from({ length: R }, () => new Float64Array(C * 3));
  const push = new Float64Array(C);
  const cols = sCols.map((s) => ringAt(ring, s));
  for (let i = 0; i < R; i++) {
    const t0 = tRows[i];
    for (let j = 0; j < C; j++) {
      const s = sCols[j]; const Z = cols[j];
      const a = wA(s);
      // the pick-up: cloth above it gathers up towards the post (bunched out a little), cloth
      // below it hangs from the post
      const lift = PICK * a * Math.min(1, t0 / PICK);
      const t = t0 - 0.92 * lift;
      const bunch = 0.11 * PICK * a * Math.sin(Math.PI * Math.min(1, t0 / PICK)) + (t0 > PICK ? 0.6 * a * smooth01((t0 - PICK) / 6) : 0);
      // top edge: on the zip tape (under the flap), 1.5 mm proud of the teeth
      const top = liftPt(Z.p, Z.n, 0.15 + lapA(s));
      const th = Math.atan2(top[2], top[0]);
      const out = [Math.cos(th), 0, Math.sin(th)];
      // the cone: down at the flare angle, outward
      let x = top[0] + t * Math.sin(fl) * out[0]; let y = top[1] - t * Math.cos(fl); let z = top[2] + t * Math.sin(fl) * out[2];
      // folds: outward only, opening down the drop; near end A they run diagonally to the post
      const diag = 0.55 * Math.exp(-((s / 34) ** 2)) * t;
      const ph = (TAU * (s + diag)) / LAM;
      const amp = (deep ? 2.3 : 1.8) * smooth01((t - 2) / 26) * (0.75 + 0.25 * Math.sin(ph * 0.37 + 1.3));
      const fold = amp * 0.5 * (1 - Math.cos(ph)) + pleatAmp(s, t) * 0.5 * (1 - Math.cos((TAU * s) / 3.2)) + bunch + lapA(s);
      let r = Math.hypot(x, z) + fold;
      const rq = need(th, y);
      push[j] = i === 0 ? Math.max(0, rq - r) : Math.max(push[j] * 0.985, rq - r);
      r += push[j];
      x = r * Math.cos(th); z = r * Math.sin(th);
      rows[i][3 * j] = x; rows[i][3 * j + 1] = y; rows[i][3 * j + 2] = z;
    }
    // a hanging cloth never kinks round the circle: soften the push across neighbouring columns
    // (never inwards of what the body and base need)
    if (i > 0) {
      for (let pass = 0; pass < 2; pass++) {
        const rr = Array.from({ length: C }, (_, j) => Math.hypot(rows[i][3 * j], rows[i][3 * j + 2]));
        for (let j = 1; j < C - 1; j++) {
          const want = Math.max(rr[j], (rr[j - 1] + 2 * rr[j] + rr[j + 1]) / 4);
          const th = Math.atan2(rows[i][3 * j + 2], rows[i][3 * j]);
          rows[i][3 * j] = want * Math.cos(th); rows[i][3 * j + 2] = want * Math.sin(th);
        }
      }
    }
  }
  const part = gridPart(rows, C, { v: tRows.map((t) => -t), cRef: 100, gaps: [C - 1], outward: (i) => [0, rows[i][1], 0] });
  part.name = 'wrap-panel';
  // the edge band: the rolled open ends and the hem (vertices of the outer column pairs and row pair)
  const C1 = C + 1; const mask = new Uint8Array(part.positions.length / 3);
  for (let i = 0; i < R; i++) for (let j = 0; j <= C; j++) if (j <= 1 || j >= C - 2 || i >= R - 2) mask[i * C1 + j] = 1;
  part.bandMask = mask;
  let bottomY = Infinity; for (const r of rows) for (let j = 0; j < C; j++) bottomY = Math.min(bottomY, r[3 * j + 1]);
  // the clasp exploded (showJoins): the two end tabs (1 cm out from the plate) and the pick-up tab
  const F = WZ.claspFrame;
  const explode = F ? {
    origin: WZ.post.p.slice(), normal: WZ.post.n.slice(), stepCm: 1,
    parts: [
      { id: 'end-tabs', layer: 1, ...finishTrim(wrapTabs(F, [[0.55, 0.1], [-0.55, -0.1]])) },
      { id: 'pickup-tab', layer: 2, ...finishTrim(wrapTabs(F, [[0, 0.5]])) },
    ],
  } : null;
  return {
    parts: [part], trims: {}, cRef: 100, topY: yTop, bottomY, joinRings: {},
    rendering: 'simplified', motion: null, explode,
  };
}

/**
 * (2A, C5) Builders by kind for the pieces that hang on another one's join: today the wrap, drawn
 * procedurally until the drape bake registers its prepared builder (4A). registerBuilder(kind, fn)
 * sets the builder (fn(draft, fit, ctx) -> a module result or null when it can't be drawn; ctx.wrapBase
 * is the worn base as built) and returns the one it replaced; fn null restores the default.
 */
const DEFAULT_KIND_BUILDERS = Object.freeze({ 'wrap-extension': buildWrapProcedural });
const KIND_BUILDERS = { ...DEFAULT_KIND_BUILDERS };
export function registerBuilder(kind, fn) {
  if (typeof kind !== 'string' || !kind) throw new TypeError('registerBuilder: kind must be a string');
  const prev = KIND_BUILDERS[kind] || null;
  if (fn == null) { if (DEFAULT_KIND_BUILDERS[kind]) KIND_BUILDERS[kind] = DEFAULT_KIND_BUILDERS[kind]; else delete KIND_BUILDERS[kind]; }
  else if (typeof fn === 'function') KIND_BUILDERS[kind] = fn;
  else throw new TypeError('registerBuilder: fn must be a function or null');
  return prev;
}

// ---------------------------------------------------------------------------
// (4A) The Vein clasp from clasp.glb, and the wrap from a prepared drape (the Blender bake)
// ---------------------------------------------------------------------------

/**
 * The clasp model (BUILD C9 `clasp`): { plate: {positions, normals, indices}, plaque: {...} } in the
 * clasp's own frame, cm: origin at the post foot on the base cloth, +Z out along the post normal,
 * +Y up, +X along the curved seam towards the front; liftCm {on, off}: how far the plaque stands
 * off along +Z with the wrap on (over its tabs) and off (over the flap end). null: the placeholder.
 */
let CLASP_MODEL = null;
export function setClaspModel(model) {
  const ok = (q) => q && q.positions && q.positions.length >= 9 && q.indices && q.indices.length >= 3;
  const prev = CLASP_MODEL;
  CLASP_MODEL = model && ok(model.plate) && ok(model.plaque) ? model : null;
  return prev;
}
export function claspModel() { return CLASP_MODEL; }

/**
 * The clasp model put on a built base's post: the frame (X along the seam towards the front, Y up
 * across it, Z the post normal) is a rotation on a wearer-right gather and a mirror on a wearer-left
 * one (determinant -1), so the branches always run forwards; a mirror turns the triangles' winding.
 */
function claspFromModel(model, post, sg, P, wrapOn) {
  const Z = norm3(post.n);
  const a = P(post.theta - sg * 0.6, post.d); const b = P(post.theta + sg * 0.6, post.d);
  let X = [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const xz = X[0] * Z[0] + X[1] * Z[1] + X[2] * Z[2];
  X = norm3([X[0] - xz * Z[0], X[1] - xz * Z[1], X[2] - xz * Z[2]]);
  let Y = cross(Z, X); let det = 1;
  if (Y[1] < 0) { Y = [-Y[0], -Y[1], -Y[2]]; det = -1; }
  const O = post.p;
  const lift = model.liftCm || {};
  const put = (q, h) => {
    const n = q.positions.length / 3;
    const positions = new Float32Array(n * 3); const normals = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const x = q.positions[3 * i]; const y = q.positions[3 * i + 1]; const z = q.positions[3 * i + 2] + h;
      for (let o = 0; o < 3; o++) positions[3 * i + o] = O[o] + X[o] * x + Y[o] * y + Z[o] * z;
      if (q.normals) {
        const nx = q.normals[3 * i]; const ny = q.normals[3 * i + 1]; const nz = q.normals[3 * i + 2];
        const v = norm3([X[0] * nx + Y[0] * ny + Z[0] * nz, X[1] * nx + Y[1] * ny + Z[1] * nz, X[2] * nx + Y[2] * ny + Z[2] * nz]);
        normals[3 * i] = v[0]; normals[3 * i + 1] = v[1]; normals[3 * i + 2] = v[2];
      }
    }
    const indices = Uint32Array.from(q.indices);
    if (det < 0) for (let t = 0; t < indices.length; t += 3) { const k = indices[t + 1]; indices[t + 1] = indices[t + 2]; indices[t + 2] = k; }
    return { positions, normals, indices };
  };
  const hOn = num(lift.on, 0.75); const hOff = num(lift.off, 0.42);
  const plaque = put(model.plaque, wrapOn ? hOn : hOff);
  return {
    det, frame: { origin: O.slice(), x: X, y: Y, z: Z },
    plate: put(model.plate, 0),
    plaqueExploded: put(model.plaque, hOff),
    plaque,
    plaqueSink: { positions: Array.from(plaque.positions), normals: Array.from(plaque.normals), indices: Array.from(plaque.indices) },
  };
}

/** The nearest point of a polyline (array of [x, y, z]) to p: { point, dist }. */
function nearestOnPolyline(pts, p) {
  let best = null; let bd = Infinity;
  for (let k = 0; k < pts.length - 1; k++) {
    const a = pts[k]; const b = pts[k + 1];
    const ex = b[0] - a[0]; const ey = b[1] - a[1]; const ez = b[2] - a[2];
    const L2 = ex * ex + ey * ey + ez * ez || 1;
    const t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey + (p[2] - a[2]) * ez) / L2, 0, 1);
    const q = [a[0] + ex * t, a[1] + ey * t, a[2] + ez * t];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
    if (d < bd) { bd = d; best = q; }
  }
  return { point: best, dist: bd };
}

/** Each vertex's neighbours (CSR: start offsets and a flat list) from a triangle index list. */
function vertexNeighbours(n, I) {
  const sets = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    sets[a].add(b); sets[a].add(c); sets[b].add(a); sets[b].add(c); sets[c].add(a); sets[c].add(b);
  }
  const start = new Int32Array(n + 1); for (let i = 0; i < n; i++) start[i + 1] = start[i] + sets[i].size;
  const list = new Int32Array(start[n]); for (let i = 0; i < n; i++) { let k = start[i]; for (const j of sets[i]) list[k++] = j; }
  return { start, list };
}

/** Area-weighted vertex normals, each kept on the side of a reference normal. */
function faceNormals(P, I, ref) {
  const n = P.length / 3; const acc = new Float64Array(n * 3);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    const ux = P[3 * b] - P[3 * a]; const uy = P[3 * b + 1] - P[3 * a + 1]; const uz = P[3 * b + 2] - P[3 * a + 2];
    const vx = P[3 * c] - P[3 * a]; const vy = P[3 * c + 1] - P[3 * a + 1]; const vz = P[3 * c + 2] - P[3 * a + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) { acc[3 * q] += nx; acc[3 * q + 1] += ny; acc[3 * q + 2] += nz; }
  }
  const N = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    let x = acc[3 * v]; let y = acc[3 * v + 1]; let z = acc[3 * v + 2];
    const l = Math.hypot(x, y, z);
    if (l < 1e-12) { N[3 * v] = ref[3 * v]; N[3 * v + 1] = ref[3 * v + 1]; N[3 * v + 2] = ref[3 * v + 2]; continue; }
    if (x * ref[3 * v] + y * ref[3 * v + 1] + z * ref[3 * v + 2] < 0) { x = -x; y = -y; z = -z; }
    N[3 * v] = x / l; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l;
  }
  return N;
}

/** (4A) Clearances the conform keeps from the body and from the base under the wrap (cm). */
export const DRAPE_CLEARANCE = Object.freeze({ conform: 0.4, body: 0.3, base: 0.15, conceptCm: 2, snapCm: 0.3, edgeBandCm: 0.25 });

/**
 * (4A) The wrap from a prepared drape (BUILD §7 4A, C9): the baked cloth (cm, figure coordinates,
 * the silver face front-facing; uv 0..1 over the pattern, v = 0 the attached top edge, u = 0 and 1
 * the ends, v = 1 the hem) put on the base as built now:
 *  - its top edge snapped onto the base's built half rings (the mean shift moves the whole drape,
 *    what is left fades out down the cloth);
 *  - on the bake figure nothing else moves (a vertex closer than the bake's clearances is pushed
 *    out to them); on another body the cloth is pushed out of the body and the base to 0.4 cm with
 *    a smooth falloff, and a push of more than 2 cm anywhere makes it a concept (returns
 *    { concept: true, maxPushCm }), as does a top edge that would move more than 2 cm;
 *  - drawn on the face material: the open ends and the hem carry a fine rolled edge (a strip just
 *    outside the cloth, group 1, side 1 on both surfaces: a silver edge when the graphite face is
 *    out, a clean edge when the silver face is out).
 * drape: { key, positions (cm), normals, uvs (0..1), indices, uvScaleCm {u, v}, pleats }.
 * opts.exact: the body is the drape's own bake figure.
 */
export function buildWrapFromDrape(d, fit, ctx, drape, opts = {}) {
  const base = ctx && ctx.wrapBase;
  const WZ = base && base.wrapZip;
  if (!WZ || !Array.isArray(WZ.ring) || WZ.ring.length < 8 || !drape || !drape.positions) return null;
  const s3 = (d && d.shape3d) || {};
  const w = s3.wrap || {};
  if ((w.side || s3.side || 'left') !== WZ.side) return null;
  const exact = !!opts.exact;
  const n = drape.positions.length / 3;
  const P = Float64Array.from(drape.positions);
  const UV = drape.uvs; const I = drape.indices;
  const US = num(drape.uvScaleCm && drape.uvScaleCm.u, 121); const VS = num(drape.uvScaleCm && drape.uvScaleCm.v, 60);
  const C = DRAPE_CLEARANCE;
  // the top edge onto the base's built half rings: each top vertex keeps where it lies against the
  // ring it was baked on (the zip's teeth; the folded layers of a pleat stand off in steps of 3 mm,
  // and the front end laps over the back one at the low point), moved with that ring to the ring
  // built now. On the bake figure the two rings are the same and nothing moves.
  const ringNow = WZ.ring.map((q) => q.p);
  const ringBake = !exact && Array.isArray(opts.ringBake) && opts.ringBake.length > 8 ? opts.ringBake : null;
  const top = [];
  for (let i = 0; i < n; i++) if (UV[2 * i + 1] < 1e-3) top.push(i);
  if (top.length < 8) return null;
  const arcs = (pts) => { const s = [0]; for (let k = 1; k < pts.length; k++) s.push(s[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1], pts[k][2] - pts[k - 1][2])); return s; };
  const atArc = (pts, S, f) => {
    const s = clamp(f, 0, 1) * S[S.length - 1];
    let lo = 0; let hi = S.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const t = (s - S[lo]) / ((S[hi] - S[lo]) || 1);
    return [lerp(pts[lo][0], pts[hi][0], t), lerp(pts[lo][1], pts[hi][1], t), lerp(pts[lo][2], pts[hi][2], t)];
  };
  let tdel = top.map(() => [0, 0, 0]);
  if (ringBake) {
    const SB = arcs(ringBake); const SN = arcs(ringNow);
    tdel = top.map((i) => {
      const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
      // the nearest point of the bake ring, as a share of its length
      let bd = Infinity; let bf = 0;
      for (let k = 0; k < ringBake.length - 1; k++) {
        const a = ringBake[k]; const b = ringBake[k + 1];
        const ex = b[0] - a[0]; const ey = b[1] - a[1]; const ez = b[2] - a[2];
        const L2 = ex * ex + ey * ey + ez * ez || 1;
        const t = clamp(((p[0] - a[0]) * ex + (p[1] - a[1]) * ey + (p[2] - a[2]) * ez) / L2, 0, 1);
        const dd = Math.hypot(a[0] + ex * t - p[0], a[1] + ey * t - p[1], a[2] + ez * t - p[2]);
        if (dd < bd) { bd = dd; bf = (SB[k] + t * (SB[k + 1] - SB[k])) / SB[SB.length - 1]; }
      }
      const qb = atArc(ringBake, SB, bf); const qn = atArc(ringNow, SN, bf);
      return [qn[0] - qb[0], qn[1] - qb[1], qn[2] - qb[2]];
    });
  }
  const mean = [0, 1, 2].map((o) => tdel.reduce((s, v) => s + v[o], 0) / tdel.length);
  const res = tdel.map((v) => [v[0] - mean[0], v[1] - mean[1], v[2] - mean[2]]);
  const resMax = Math.max(0, ...res.map((v) => Math.hypot(...v)));
  const topSnapCm = Math.max(0, ...tdel.map((v) => Math.hypot(...v)));
  // what is left of the top's move, by u along the edge (top vertices sorted by u)
  const order = top.map((i, k) => [UV[2 * i], k]).sort((a, b) => a[0] - b[0]);
  const resAt = (u) => {
    let lo = 0; let hi = order.length - 1;
    if (u <= order[0][0]) return res[order[0][1]];
    if (u >= order[hi][0]) return res[order[hi][1]];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (order[m][0] <= u) lo = m; else hi = m; }
    const t = (u - order[lo][0]) / ((order[hi][0] - order[lo][0]) || 1);
    const a = res[order[lo][1]]; const b = res[order[hi][1]];
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  };
  const FALL = 14; // cm of cloth below the top over which the edge's own move fades out
  if (topSnapCm > 0) {
    const topSet = new Set(top);
    for (let i = 0; i < n; i++) {
      const vcm = UV[2 * i + 1] * VS;
      const f = topSet.has(i) ? 1 : 1 - smooth01(vcm / FALL);
      const r = f > 0 ? (topSet.has(i) ? res[top.indexOf(i)] : resAt(UV[2 * i])) : [0, 0, 0];
      for (let o = 0; o < 3; o++) P[3 * i + o] += mean[o] + r[o] * f;
    }
  }
  // out of the body and the base (the base without its flap: the top edge lies under the flap)
  const baseParts = (base.parts || []).filter((q) => q && q.name !== 'wrap-zip-flap' && q.name !== 'wrap-zip-tongue');
  let yTop = -Infinity; for (const q of WZ.ring) yTop = Math.max(yTop, q.p[1]);
  const surf = surfaceRadius(baseParts.map((q) => q.positions), Math.min(base.bottomY, yTop) - 1, yTop + 1);
  const baseBot = base.bottomY;
  // the body's sections on a 2 mm grid in y (interpolated): a few hundred heights, not one per
  // vertex, so the figure's own section cache (keyed by height) keeps what the other pieces put in it
  const ROW = 0.2; const rows = new Map();
  const rowPoly = (k) => { if (!rows.has(k)) rows.set(k, fit.polyAt(k * ROW)); return rows.get(k); };
  const radAt = (k, th) => { const poly = rowPoly(k); const h = poly ? rayPoly(poly, Math.cos(th), Math.sin(th)) : null; return h ? h.t : 0; };
  const bodyR = (th, y) => { const k = Math.floor(y / ROW); const t = y / ROW - k; return radAt(k, th) * (1 - t) + radAt(k + 1, th) * t; };
  const clrBody = exact ? C.body : C.conform; const clrBase = exact ? C.base : C.conform;
  const p0 = new Float64Array(n);
  let maxPush = 0;
  for (let i = 0; i < n; i++) {
    const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2];
    const r = Math.hypot(x, z); const th = Math.atan2(z, x);
    // the base under the cloth, but not at the top edge itself (it is zipped to the base there)
    const vcm = UV[2 * i + 1] * VS;
    const wb = smooth01((vcm - 1) / 3);
    let need = bodyR(th, y) + clrBody;
    if (wb > 0 && y >= baseBot - 0.2 && y <= yTop + 0.5) { const s = surf(th, y); if (s > 0) need = Math.max(need, s + clrBase * wb); }
    p0[i] = Math.max(0, need - r);
    if (p0[i] > maxPush) maxPush = p0[i];
  }
  if (!exact && (maxPush > C.conceptCm || resMax > C.conceptCm)) return { concept: true, maxPushCm: r1(Math.max(maxPush, resMax)) };
  let moved = resMax > 0.05;
  if (maxPush > 0) {
    // a smooth falloff: each vertex takes at least most of its neighbours' push
    const nb = vertexNeighbours(n, I);
    let p = Float64Array.from(p0);
    for (let pass = 0; pass < 8; pass++) {
      const q = Float64Array.from(p);
      for (let i = 0; i < n; i++) {
        let s = 0; const k0 = nb.start[i]; const k1 = nb.start[i + 1];
        for (let k = k0; k < k1; k++) s += p[nb.list[k]];
        if (k1 > k0) q[i] = Math.max(p0[i], 0.85 * (s / (k1 - k0)), p[i] * 0.98);
      }
      p = q;
    }
    for (const i of top) p[i] = 0; // the zipped edge stays on the zip
    for (let i = 0; i < n; i++) {
      if (!(p[i] > 1e-6)) continue;
      const x = P[3 * i]; const z = P[3 * i + 2]; const r = Math.hypot(x, z) || 1;
      P[3 * i] = x * (r + p[i]) / r; P[3 * i + 2] = z * (r + p[i]) / r;
    }
    moved = true;
  }
  const positions = Float32Array.from(P);
  const normals = moved ? faceNormals(P, I, drape.normals) : Float32Array.from(drape.normals);
  const uvs = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uvs[2 * i] = (UV[2 * i] - 0.5) * US; uvs[2 * i + 1] = -UV[2 * i + 1] * VS; }
  const panel = { positions, normals, uvs, indices: Uint32Array.from(I), weights: null, hidden: null, grid: null, name: 'wrap-panel' };
  // the rolled edge: a strip 2.5 mm wide just outside the open ends and the hem (not the top edge)
  const edges = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const tri = [I[t], I[t + 1], I[t + 2]];
    for (let k = 0; k < 3; k++) {
      const a = tri[k]; const b = tri[(k + 1) % 3]; const key = a < b ? `${a},${b}` : `${b},${a}`;
      const e = edges.get(key);
      if (e) e.n++; else edges.set(key, { a, b, c: tri[(k + 2) % 3], n: 1 });
    }
  }
  const isTop = (v) => UV[2 * v + 1] < 1e-3;
  const bnd = [...edges.values()].filter((e) => e.n === 1 && !(isTop(e.a) && isTop(e.b)));
  const inward = new Map();
  for (const e of bnd) {
    for (const v of [e.a, e.b]) {
      const c = [(positions[3 * e.a] + positions[3 * e.b] + positions[3 * e.c]) / 3, (positions[3 * e.a + 1] + positions[3 * e.b + 1] + positions[3 * e.c + 1]) / 3, (positions[3 * e.a + 2] + positions[3 * e.b + 2] + positions[3 * e.c + 2]) / 3];
      const acc = inward.get(v) || [0, 0, 0];
      for (let o = 0; o < 3; o++) acc[o] += c[o] - positions[3 * v + o];
      inward.set(v, acc);
    }
  }
  const sp = []; const sn = []; const su = []; const si = []; const slot = new Map();
  const EB = C.edgeBandCm; const OUT = 0.05;
  for (const [v, acc] of inward) {
    const N = [normals[3 * v], normals[3 * v + 1], normals[3 * v + 2]];
    const dn = acc[0] * N[0] + acc[1] * N[1] + acc[2] * N[2];
    const dir = norm3([acc[0] - dn * N[0], acc[1] - dn * N[1], acc[2] - dn * N[2]]);
    const k = sp.length / 6; slot.set(v, k); // the pair (k: on the edge, k + 1: inward)
    for (const along of [0, EB]) {
      for (let o = 0; o < 3; o++) sp.push(positions[3 * v + o] + dir[o] * along + N[o] * OUT);
      sn.push(N[0], N[1], N[2]); su.push(uvs[2 * v], uvs[2 * v + 1]);
    }
  }
  for (const e of bnd) {
    const A = slot.get(e.a); const B = slot.get(e.b);
    // wound as the cloth's own triangle along that edge (a, b, c), so its front faces outwards too
    si.push(2 * A, 2 * B, 2 * B + 1, 2 * A, 2 * B + 1, 2 * A + 1);
  }
  const parts = [panel];
  if (si.length) parts.push({ positions: new Float32Array(sp), normals: new Float32Array(sn), uvs: new Float32Array(su), indices: si, weights: null, hidden: null, grid: null, band: true, name: 'wrap-edge' });
  let bottomY = Infinity; let topY = -Infinity;
  for (let i = 1; i < positions.length; i += 3) { bottomY = Math.min(bottomY, positions[i]); topY = Math.max(topY, positions[i]); }
  // the clasp exploded (showJoins): the two end tabs (1 cm out from the plate) and the pick-up tab
  const F = WZ.claspFrame;
  const explode = F ? {
    origin: WZ.post.p.slice(), normal: WZ.post.n.slice(), stepCm: 1,
    parts: [
      { id: 'end-tabs', layer: 1, ...finishTrim(wrapTabs(F, [[0.55, 0.1], [-0.55, -0.1]])) },
      { id: 'pickup-tab', layer: 2, ...finishTrim(wrapTabs(F, [[0, 0.5]])) },
    ],
  } : null;
  return {
    parts, trims: {}, cRef: 100, topY, bottomY, joinRings: {},
    rendering: 'prepared', motion: null, explode, normalsReady: true,
    drape: { key: drape.key || null, approximated: !exact, maxPushCm: r1(maxPush), topSnapCm: Math.round(topSnapCm * 100) / 100 },
  };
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

// the kinds the builders draw; a draft naming any other kind (a wrap) is not drawn by them, even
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
  // (2A) a wrap hangs from the worn skirt base's wrap zip: drawn only with that base on and no
  // skirt length at the base's hem (the Studio draws one at a time); the last given wins
  const wi = last((k) => k === 'wrap-extension');
  if (wi >= 0 && worn.some((i) => list[i].kind === 'skirt-base') && !worn.some((i) => list[i].kind === 'skirt-length')) worn.push(wi);
  return worn.sort((a, b) => a - b);
}

/** The fit report entry for a draft that is kept to swap in (not drawn): says which piece is shown instead. */
function keptFit(f, d, list, worn) {
  const slot = d.kind === 'skirt-base' || d.kind === 'shorts-base' ? ['skirt-base', 'shorts-base'] : d.kind === 'bodice' ? ['bodice'] : [d.kind];
  const instead = worn.map((i) => list[i]).find((x) => slot.includes(x.kind));
  const label = d.label || d.kind;
  const baseIn = BASE_OF[d.kind] && list.some((x) => x && x.kind === BASE_OF[d.kind]);
  const wrapWhy = d.kind !== 'wrap-extension' || instead ? null
    : worn.some((i) => list[i].kind === 'skirt-length') ? "not drawn on the body: the Studio can't show the wrap over a skirt length yet. Wear one at a time."
      : worn.some((i) => list[i].kind === 'skirt-base') ? 'not drawn on the body.'
        : 'not drawn on the body: it zips onto a skirt base cut with a wrap zip.';
  const why = wrapWhy || (instead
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
    if (d.kind === 'wrap-extension') {
      // the skirt base it zips onto (the last given, as worn): its wrap zip's side, length and band
      const b = list.findLast((x) => x && x.kind === 'skirt-base');
      const z = b && b.shape3d && b.shape3d.wrapZip;
      c.wrapBase = b ? { label: b.label || 'skirt base', band: b.band || null, zip: z ? { side: z.side, lengthCm: Number(z.lengthCm) } : null } : null;
    } else if (d.kind === 'skirt-length') {
      c.hasBase = kinds.has('skirt-base');
      c.bodyAlong = (dd) => { const g = fit.girthAt(fit.waistY - SKIRT_JOIN_CM - 0.97 * dd); return g > 0 ? g + dx : NaN; };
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
  for (const m of built) {
    if (!m || !['skirt-base', 'shorts-base', 'skirt-length', 'trouser-leg'].includes(m.kind)) continue;
    m.mesh.indices = keep(m.mesh.positions, m.mesh.indices);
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
function smoothCutEdges(part, iters = 6) {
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
    if (cos < Math.cos((35 * Math.PI) / 180)) continue; // a corner
    vs.push([v, a, b]);
  }
  const step = (f) => {
    const next = vs.map(([v, a, b]) => [0, 1, 2].map((o) => P[3 * v + o] + f * ((P[3 * a + o] + P[3 * b + o]) / 2 - P[3 * v + o])));
    vs.forEach(([v], i) => { for (let o = 0; o < 3; o++) P[3 * v + o] = next[i][o]; });
  };
  for (let it = 0; it < iters; it++) { step(0.5); step(-0.53); }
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
    // (2A) the Vein clasp is the look's one metallic accent: it stays
    for (const k of Object.keys(m.trims)) if (k !== 'seam' && k !== 'accent' && k !== 'accentGold' && k !== 'zipCB' && k !== 'clasp') delete m.trims[k];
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
  const groups = [];
  for (const e of map.values()) {
    if (e.length < 4) continue;
    for (let q = 2; q < e.length; q += 2) if (e[q] !== e[0]) { groups.push(e); break; }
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
function recomputeNormals(mesh, yMax) {
  const P = mesh.positions; const N = mesh.normals; const I = mesh.indices;
  const acc = new Float64Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    const ux = P[3 * b] - P[3 * a]; const uy = P[3 * b + 1] - P[3 * a + 1]; const uz = P[3 * b + 2] - P[3 * a + 2];
    const vx = P[3 * c] - P[3 * a]; const vy = P[3 * c + 1] - P[3 * a + 1]; const vz = P[3 * c + 2] - P[3 * a + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    for (const q of [a, b, c]) {
      // a triangle wound against this vertex's normal belongs to the other side of a roll
      const s = nx * N[3 * q] + ny * N[3 * q + 1] + nz * N[3 * q + 2] >= 0 ? 1 : -1;
      acc[3 * q] += s * nx; acc[3 * q + 1] += s * ny; acc[3 * q + 2] += s * nz;
    }
  }
  for (let v = 0; v < P.length / 3; v++) {
    if (P[3 * v + 1] > yMax) continue;
    const l = Math.hypot(acc[3 * v], acc[3 * v + 1], acc[3 * v + 2]);
    if (l < 1e-9) continue;
    N[3 * v] = acc[3 * v] / l; N[3 * v + 1] = acc[3 * v + 1] / l; N[3 * v + 2] = acc[3 * v + 2] / l;
  }
}

export function buildOutfit(drafts, profile, opts = {}) {
  const fit = bodyFitFrom(profile);
  const src = Array.isArray(drafts) ? drafts : [];
  // (1B, contract C5) a draft of a kind no builder knows (a wrap before its builder is registered)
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
  ctx.shortsShape = shorts ? shorts.shape3d : null;
  ctx.capSleeveCm = capCm;
  const out = [];
  const built = new Array(list.length);
  // lower bases first (a bodice is worn over them)
  const PRI = { shorts: 0, tube: 0, leg: 1, bodice: 2, sleeve: 3, ext: 4 };
  // only what is worn is drawn: two bases (or two pieces at one join) never overlap
  const order = worn.slice().sort((a, b) => (PRI[typeOf(list[a])] - PRI[typeOf(list[b])]) || (a - b));
  ctx.hasSleeves = worn.some((i) => typeOf(list[i]) === 'sleeve');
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
      if (b && b.design && b.design.bare) mctx.bodiceBare = b.design.bare;
    }
    let res;
    if (type === 'ext') {
      // (2A, C5) a piece on another one's join (the wrap): built by its registered builder on the
      // worn base as built; when it can't hang there it is not drawn (rendering 'none')
      mctx.wrapBase = built.find((b) => b && b.kind === 'skirt-base' && b.wrapZip) || null;
      try { res = KIND_BUILDERS[d.kind] ? KIND_BUILDERS[d.kind](d, fit, mctx) : null; } catch (e) { res = null; }
      if (!res || !Array.isArray(res.parts) || !res.parts.length || res.rendering === 'none') {
        unrendered.push({ draftIndex: draftIndex[i], kind: d.kind, label: d.label || d.kind, rendering: 'none' });
        continue;
      }
    } else res = BUILDERS[type](d, fit, mctx);
    const mesh = mergeParts(res.parts.map((p) => ({ ...p, field: p.field || null })));
    // (4A) a prepared drape keeps the bake's own normals (already smooth): no smoothing over them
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
      cRef: res.cRef, topY: res.topY, bottomY: res.bottomY, joinRings: res.joinRings || {},
      motion: res.motion || null, extra: { lacing: res.lacing, neckline: res.neckline, yc: res.yc, yJoin: res.yJoin },
      waistRow, openCm,
      surfaceRows: res.surfaceRows || null,
      bodiceRadius: res.bodiceRadius || null,
      // (2A, C5) named anchors (wrap-zip-low, clasp-post), the clasp shown exploded (showJoins), the
      // wrap zip as built (for the wrap's builder), whether the piece has two faces
      anchors: res.anchors || null, explode: res.explode || null, wrapZip: res.wrapZip || null,
      // (4A) the prepared drape it was drawn from: {key, approximated, maxPushCm, topSnapCm}, or null
      drape: res.drape || null,
      reversible: d.reversible !== false,
      capRows: res.capRows || null,
      shape3d: d.shape3d,
    };
    // (4A) the draft it was built from (not enumerable: module records stay plain data to look at);
    // the prepared drape rebuilds the base on its bake figure from it
    Object.defineProperty(built[i], 'draft', { value: d, enumerable: false });
  }
  hideCovered(built, fit);
  if (ctx.luxe) {
    luxeHang(built, fit);
    const tl = built.find((m) => m && m.kind === 'trouser-leg');
    const sb = built.find((m) => m && m.kind === 'shorts-base');
    if (tl && sb) {
      luxeRelax(built.filter((m) => m && (m.kind === 'shorts-base' || m.kind === 'trouser-leg')), fit, { yLo: tl.topY - 26, yHi: fit.hipY + 4, iters: 90, feather: 8 });
      luxeJoinMatch(built, fit);
    }
    const sl = built.find((m) => m && m.kind === 'skirt-length');
    const skb = built.find((m) => m && m.kind === 'skirt-base');
    if (sl && skb) luxeRelax([skb, sl], fit, { yLo: sl.topY - 16, yHi: sl.topY + 10, iters: 40, feather: 6 });
    luxeLongLap(built, fit);
    luxeWaistJoin(built, fit);
    // (2A) a piece hanging on a join (the wrap) is finished on its own: it never welds to, or
    // reshades, the base it hangs on
    luxeFinish(built.filter((m) => m && m.type !== 'ext'));
    luxeFinish(built.filter((m) => m && m.type === 'ext' && !m.mesh.normalsSmoothed));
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
  for (const g of mesh.grids) if (g.motion) gridNormals(pos, mesh.normals, g.start, g.rows, g.cols, g.sign, g.gaps);
  for (const r of mesh.tris || []) triNormals(pos, mesh.normals, mesh.indices, r, prep.restN);
  const D = mesh.dups;
  if (D) for (let k = 0; k < D.length; k += 2) { const d = 3 * D[k]; const sI = 3 * D[k + 1]; mesh.normals[d] = mesh.normals[sI]; mesh.normals[d + 1] = mesh.normals[sI + 1]; mesh.normals[d + 2] = mesh.normals[sI + 2]; }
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
