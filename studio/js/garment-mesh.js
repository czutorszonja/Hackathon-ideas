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

import { ADJUST_RANGE_CM, ADJUSTERS } from './standard.js';

const TAU = Math.PI * 2;
const GAP = 0.6;            // cloth clearance over the body (cm): >= 0.5 cm everywhere
const WALL_X = 0.06;        // trouser legs never cross the centre line (|x| >= this)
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
function foldWaves(ctx, count, style, phase = 0) {
  const w = new Float64Array(ctx.cols);
  if (!count) return w;
  for (let j = 0; j < ctx.cols; j++) {
    const th = Math.atan2(ctx.sin[j], ctx.cos[j]);
    if (style === 'gather') {
      w[j] = Math.sin(count * th + phase) * (1 + 0.22 * Math.sin(3 * th + 1.1)) + 0.22 * Math.sin(2 * count * th + 0.7 + phase);
    } else {
      const x = count * (th - Math.PI / 2 - phase); // a crest at the front
      const m = 1 + 0.22 * Math.sin(2 * th + 0.7) + 0.12 * Math.sin(5 * th + 2.1);
      w[j] = m * (Math.cos(x) - 0.18 * Math.cos(2 * x));
    }
  }
  return w;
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
  const base = (k) => {
    const A = Math.max(0.05, (P0 + TAU * k) / Pu);
    for (let j = 0; j < n; j++) {
      const rell = (A * asp) / Math.hypot(asp * ctx.cos[j], ctx.sin[j]);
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
    for (let g = 0; g < 40; g++) { base(kHi); if (finish(0) >= cBase) break; kHi = kHi * 1.6 + 1; }
    for (let it = 0; it < 40; it++) {
      const mid = (kLo + kHi) / 2;
      base(mid);
      if (finish(0) < cBase) kLo = mid; else kHi = mid;
    }
    k = (kLo + kHi) / 2;
  }
  base(k);
  let perim = finish(0);
  let dF = 0;
  if (waves && circ > perim + 0.02) {
    let meanR = 0;
    for (let j = 0; j < n; j++) meanR += R[j] / n;
    let dHi = 0.42 * meanR;
    for (let g = 0; g < 40 && finish(dHi) < circ; g++) {
      k = k * 1.06 + 0.3; base(k);
      meanR = 0; for (let j = 0; j < n; j++) meanR += R[j] / n;
      dHi = 0.42 * meanR;
    }
    let dLo = 0;
    for (let it = 0; it < 36; it++) {
      const mid = (dLo + dHi) / 2;
      if (finish(mid) < circ) dLo = mid; else dHi = mid;
    }
    dF = (dLo + dHi) / 2;
    perim = finish(dF);
  }
  if (perim > circ * 1.005) tight = true;
  return { xy, perim, tight, dFold: dF, k };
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
    torsoTopY: num(p.torsoTopY, 0.838 * H),
    shoulderPointT: num(p.shoulderPointT, -3 * s),
    armPath: p.armPath || null,
    params: p.params || {},
    polyAt, torsoPolyAt, legAt, armAt,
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
export function gridNormals(pos, nrm, start, rows, cols, sign = 1) {
  const C1 = cols + 1;
  const P = (i, j, o) => pos[(start + i * C1 + j) * 3 + o];
  for (let i = 0; i < rows; i++) {
    const ip = i === 0 ? 0 : i - 1;
    const inx = i === rows - 1 ? i : i + 1;
    for (let j = 0; j <= cols; j++) {
      const jp = j === 0 ? cols - 1 : j - 1;
      const jn = j === cols ? 1 : j + 1;
      const ax = P(i, jn, 0) - P(i, jp, 0);
      const ay = P(i, jn, 1) - P(i, jp, 1);
      const az = P(i, jn, 2) - P(i, jp, 2);
      const bx = P(inx, j, 0) - P(ip, j, 0);
      const by = P(inx, j, 1) - P(ip, j, 1);
      const bz = P(inx, j, 2) - P(ip, j, 2);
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
  for (let i = 0; i < R; i++) {
    const row = rows[i];
    let perim = 0;
    for (let j = 0; j < cols; j++) {
      const k = (j + 1) % cols;
      perim += Math.hypot(row[3 * k] - row[3 * j], row[3 * k + 1] - row[3 * j + 1], row[3 * k + 2] - row[3 * j + 2]);
    }
    perim = perim || 1;
    let cum = 0;
    for (let j = 0; j <= cols; j++) {
      const jj = j % cols;
      if (j > 0) {
        const p = (j - 1) % cols;
        cum += Math.hypot(row[3 * jj] - row[3 * p], row[3 * jj + 1] - row[3 * p + 1], row[3 * jj + 2] - row[3 * p + 2]);
      }
      const o = (i * C1 + j) * 3;
      positions[o] = row[3 * jj]; positions[o + 1] = row[3 * jj + 1]; positions[o + 2] = row[3 * jj + 2];
      const ou = (i * C1 + j) * 2;
      uvs[ou] = opts.uMode === 'angle' ? (j / cols) * cRef : (j === cols ? cRef : (cum / perim) * cRef);
      uvs[ou + 1] = opts.v ? opts.v[i] : -i;
    }
  }
  const indices = [];
  for (let i = 0; i < R - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * C1 + j; const b = a + 1; const c = a + C1; const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }
  // orientation: a face in the middle must point away from the reference
  const mi = Math.max(0, Math.floor((R - 1) / 2));
  const mj = Math.floor(cols / 3);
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
  if (R >= 2) gridNormals(positions, normals, 0, R, cols, sign);
  const weights = new Float32Array(R * C1);
  if (opts.weights) for (let i = 0; i < R; i++) for (let j = 0; j < C1; j++) weights[i * C1 + j] = opts.weights[i];
  return {
    positions, normals, uvs, indices, weights,
    grid: { rows: R, cols, sign, motion: !!opts.field },
    field: opts.field || null,
    hidden: null,
  };
}

/** A thin lip at an open edge, so the cloth shows a little thickness. */
function rollStrip(edgeRow, cols, centre, dirOut, v, cRef, uMode) {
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
  return gridPart([edgeRow, inner], cols, { v: [v, v - Math.sign(dirOut[1] || -1) * ROLL_CM * 0.5], cRef, outwardDir: dirOut, uMode });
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
  const grids = [];
  let vo = 0; let io = 0;
  for (const p of parts) {
    const n = p.positions.length / 3;
    positions.set(p.positions, vo * 3);
    normals.set(p.normals, vo * 3);
    uvs.set(p.uvs, vo * 2);
    if (p.weights) weights.set(p.weights, vo);
    if (p.hidden) hidden.set(p.hidden, vo);
    for (let i = 0; i < p.indices.length; i++) indices[io + i] = p.indices[i] + vo;
    if (p.grid) grids.push({ start: vo, rows: p.grid.rows, cols: p.grid.cols, sign: p.grid.sign, motion: p.grid.motion, field: p.field, name: p.name || null });
    vo += n; io += p.indices.length;
  }
  return { positions, normals, uvs, weights, hidden, indices, grids, vertexCount: nv };
}

function mirrorPart(p) {
  const positions = new Float32Array(p.positions);
  const normals = new Float32Array(p.normals);
  for (let i = 0; i < positions.length; i += 3) { positions[i] = -positions[i]; normals[i] = -normals[i]; }
  const indices = p.indices.slice();
  for (let q = 0; q < indices.length; q += 3) { const t = indices[q + 1]; indices[q + 1] = indices[q + 2]; indices[q + 2] = t; }
  return {
    ...p, positions, normals, indices,
    uvs: new Float32Array(p.uvs), weights: p.weights ? new Float32Array(p.weights) : null,
    hidden: p.hidden ? new Uint8Array(p.hidden) : null,
    grid: p.grid ? { ...p.grid, sign: -p.grid.sign } : null,
    field: p.field ? p.field.replace(/R$/, 'L') : null,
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

/** Zip line along a ring of world points, lifted `lift` cm outward from `centre`. */
function addZip(sink, ringPts, centreOf, lift = 0.14) {
  const pts = ringPts.map((p, j) => {
    const c = centreOf(j);
    const d = norm3([p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
    return [p[0] + d[0] * lift, p[1] + d[1] * lift, p[2] + d[2] * lift];
  });
  addTube(sink, pts, 0.12, { closed: true, sides: 5, flat: 0.5 });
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
  const nV = rows * C1;
  const fv = new Float64Array(nV);
  for (let i = 0; i < nV; i++) fv[i] = f(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
  const pos = []; const nrm = []; const uv = []; const idx = [];
  const vmap = new Map();
  const vert = (i) => {
    let k = vmap.get(i);
    if (k !== undefined) return k;
    k = pos.length / 3;
    pos.push(P[3 * i], P[3 * i + 1], P[3 * i + 2]);
    nrm.push(N[3 * i], N[3 * i + 1], N[3 * i + 2]);
    uv.push(U[2 * i], U[2 * i + 1]);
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
    indices: idx, weights: new Float32Array(pos.length / 3), grid: null, field: null, hidden: null,
  };
}

// ---------------------------------------------------------------------------
// Adjusters: how each module sits on the body (the "your body changes" logic)
// ---------------------------------------------------------------------------

const DEFAULT_EASE = { waist: 1, hip: 4, bust: 8 };

function tabSetting(takeIn) {
  // each side: button 1 (let out), 2 (2.5 cm), 3 (5 cm); total steps of 2.5 cm
  const steps = clamp(Math.floor((takeIn + 1e-6) / 2.5), 0, 4);
  const left = Math.ceil(steps / 2); const right = Math.floor(steps / 2);
  return { steps, takeInCm: steps * 2.5, left: left + 1, right: right + 1 };
}
const BUTTON_WORDS = ['', 'first (let out)', 'middle', 'last (fully in)'];

/**
 * How a drafted module sits on a body with girths {bust, waist, hip, upperArm,
 * thigh}. Returns { kind, status: 'fits'|'loose'|'tight', setting, message,
 * render: girths to draw (cm), takeInCm? , gap? }.
 */
export function moduleFit(draft, girths) {
  const kind = draft && draft.kind;
  const s3 = (draft && draft.shape3d) || {};
  const dg = (draft && draft.draftGirths) || {};
  const g = girths || {};
  const range = ADJUST_RANGE_CM;
  const label = (draft && draft.label) || kind;
  if (kind === 'skirt-base' || kind === 'shorts-base') {
    const rings = cleanRings(s3.rings, null);
    const W = num(s3.waistCirc, rings ? rings[0].circ : 80);
    const Hc = num(s3.hipCirc, rings && rings[1] ? rings[1].circ : W + 26);
    const eW = Number.isFinite(dg.waist) ? W - dg.waist : DEFAULT_EASE.waist;
    const eH = Number.isFinite(dg.hip) ? Hc - dg.hip : DEFAULT_EASE.hip;
    const need = num(g.waist, W - eW - range / 2) + eW;
    const want = W - need; // take-in wanted
    let status = 'fits';
    let set;
    if (want < -0.05) { status = 'tight'; set = tabSetting(0); } else if (want > range + 0.05) { status = 'loose'; set = tabSetting(range); } else set = tabSetting(want);
    const T = set.takeInCm;
    const hipRender = Hc - T * 0.5;
    const hipBody = num(g.hip, Hc - eH);
    if (status !== 'tight' && hipBody + 1 > Hc) status = 'tight';
    const grow = r1(Math.max(0, W - need - 0) - 0); // room before fully let out (take-in available to release)
    let message;
    if (status === 'tight') {
      message = hipBody + 1 > Hc && want >= -0.05
        ? `${label}: snug over the hips even fully let out (${r1(Hc)} cm finished hip). A larger band or made to measure will fit better.`
        : `${label}: too tight at the waist even with both tabs let out (needs ${r1(-want)} cm more). Time for the next band, or made to measure.`;
    } else if (status === 'loose') {
      message = `${label}: still ${r1(want - range)} cm loose at the waist with both tabs fully in. A smaller band will fit better.`;
    } else {
      const both = set.left === set.right ? `both tabs on the ${BUTTON_WORDS[set.left]} button` : `one tab on the ${BUTTON_WORDS[set.left]} button, the other on the ${BUTTON_WORDS[set.right]}`;
      message = `${label}: fits — ${both}, taken in ${T} cm. Room to grow ${r1(T + Math.max(0, want - T))} cm; can take in ${r1(range - T)} cm more.`;
    }
    return {
      kind, status, message,
      setting: { adjuster: 'waist-tabs', leftButton: set.left, rightButton: set.right, takeInCm: T },
      render: { waist: W - T, hip: hipRender, takeInCm: T },
      grow,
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
    let status = 'fits';
    if (gB > maxGap + 0.05 || gW > maxGap + 0.05) status = 'tight';
    else if (gB < -0.05 && gW < -0.05) status = 'loose';
    const gapB = clamp(gB, 0, maxGap); const gapW = clamp(gW, 0, maxGap);
    let message;
    if (status === 'tight') {
      const where = gB > maxGap + 0.05 ? 'bust' : 'waist';
      message = `${label}: the lacing is fully open and it is still tight at the ${where} (${r1(2 * (Math.max(gB, gW) - maxGap))} cm short). A larger band or made to measure will fit better.`;
    } else if (status === 'loose') {
      message = `${label}: laced edge to edge and still ${r1(-2 * Math.max(gB, gW))} cm loose. A smaller band will fit better.`;
    } else {
      message = `${label}: fits — side lacing open ${r1(gapB)} cm at the bust and ${r1(gapW)} cm at the waist on each side. It can let out ${r1(2 * (maxGap - Math.max(gapB, gapW)))} cm more and take in ${r1(2 * Math.min(gapB, gapW))} cm.`;
    }
    return {
      kind, status, message,
      setting: { adjuster: 'side-lacing', gapBustCm: r1(gapB), gapWaistCm: r1(gapW), eyeletSpacingCm: ADJUSTERS['side-lacing'].eyeletSpacingCm },
      render: { bust: C_b + 2 * gapB, waist: C_w + 2 * gapW, gapBust: gapB, gapWaist: gapW },
    };
  }
  // extensions: join size is fixed by the standard
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 40 }, { d: 1, circ: 40 }]);
  const J = rings[0].circ;
  if (kind === 'sleeve') {
    const arm = num(g.upperArm, J - 8);
    const tight = arm + 2.5 > J;
    return {
      kind, status: tight ? 'tight' : 'fits',
      message: tight
        ? `${label}: snug on the upper arm (${r1(arm)} cm arm in a ${r1(J)} cm sleeve join). A larger band's sleeve, or made to measure, will be comfier.`
        : `${label}: zips onto the cap sleeve; ${r1(J - arm)} cm of room around the upper arm. Nothing to adjust.`,
      setting: { adjuster: null, joinCm: J }, render: {},
    };
  }
  if (kind === 'trouser-leg') {
    const thigh = num(g.thigh, J - 14);
    const atJoin = thigh * 0.93; // the join is a little below where the thigh is measured
    const tight = atJoin + 3 > J;
    return {
      kind, status: tight ? 'tight' : 'fits',
      message: tight
        ? `${label}: snug around the thigh at the zip (${r1(J)} cm leg join). A larger band will be comfier.`
        : `${label}: zip onto the shorts; ${r1(J - atJoin)} cm of room around the thigh at the zip. Nothing to adjust.`,
      setting: { adjuster: null, joinCm: J }, render: {},
    };
  }
  if (kind === 'skirt-length') {
    const hip = num(g.hip, J - 14);
    return {
      kind, status: 'fits',
      message: `${label}: zips onto the skirt base at ${r1(J)} cm, well clear of the hips (${r1(J - hip)} cm). Nothing to adjust.`,
      setting: { adjuster: null, joinCm: J }, render: {},
    };
  }
  return { kind, status: 'fits', message: `${label}: nothing to adjust.`, setting: null, render: {} };
}

// ---------------------------------------------------------------------------
// Module builders
// ---------------------------------------------------------------------------

const SEAM_BACK = -Math.PI / 2;

function vRow(world) { return world; }

/** Ring spec for the skirt-length join (shared by skirt base and skirt lengths). */
function skirtJoinRing(fit, circ) {
  const y = fit.waistY - SKIRT_JOIN_CM;
  const ctx = ringCtx(SKIRT_COLS, SEAM_BACK);
  const body = bodyRays(fit.polyAt(y), ctx);
  const sol = solveRing({ ctx, body, blend: 0.45, asp: 0.8, circ, cBase: circ });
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

/** Waistband tabs + buttons at both side seams on a vertical waist ring set. */
function addWaistTabs(clothParts, metal, fit, waistRow, bandRow, cols, setting, cRef) {
  // waistRow / bandRow: world rows at the waist top and the waistband bottom
  const yTop = waistRow[1]; const yBot = bandRow[1];
  const yMid = (yTop + yBot) / 2;
  const hBand = Math.max(1.4, Math.min(2.2, (yTop - yBot) * 0.62));
  const ringAt = (frac) => {
    // interpolate between the two rows at height fraction
    const out = new Float64Array(cols * 3);
    for (let q = 0; q < out.length; q++) out[q] = lerp(waistRow[q], bandRow[q], frac);
    return out;
  };
  const mid = ringAt(0.5);
  const radial = (p) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] / l, 0, p[2] / l]; };
  const at = (row, theta, lift) => {
    // point on the row at angle theta (interpolated), lifted outwards
    const a = ((theta - SEAM_BACK) / TAU) * cols;
    const j0 = Math.floor(((a % cols) + cols) % cols); const j1 = (j0 + 1) % cols; const t = a - Math.floor(a);
    const p = [lerp(row[3 * j0], row[3 * j1], t), lerp(row[3 * j0 + 1], row[3 * j1 + 1], t), lerp(row[3 * j0 + 2], row[3 * j1 + 2], t)];
    const r = radial(p);
    return [p[0] + r[0] * lift, p[1], p[2] + r[2] * lift];
  };
  const radiusOf = (row, theta) => { const p = at(row, theta, 0); return Math.hypot(p[0], p[2]); };
  for (const side of [1, -1]) {
    const thSide = side > 0 ? 0 : Math.PI;
    const R0 = radiusOf(mid, thSide);
    const arcToTh = (arc) => thSide + side * (arc / R0) * (side > 0 ? 1 : -1) * -1; // towards the front
    // front is +z: on the right side (theta 0) front means increasing theta; on the left (theta PI) decreasing
    const thAt = (arc) => (side > 0 ? thSide + arc / R0 : thSide - arc / R0);
    void arcToTh;
    const btn = side > 0 ? setting.rightButton : setting.leftButton;
    const buttons = [1.6, 4.1, 6.6];
    for (let k = 0; k < 3; k++) {
      const p = at(mid, thAt(buttons[k]), 0.32);
      addDisc(metal, [p[0], yMid, p[2]], radial(p), 0.5, 0.2, 12);
    }
    // the tab: from 2.5 cm behind the side seam to just past its button
    const a0 = -2.5; const a1 = buttons[btn - 1] + 0.75;
    const nA = 10; const nB = 4;
    const rowsT = [];
    for (let rI = 0; rI <= nB; rI++) {
      const y = yMid - hBand / 2 + (hBand * rI) / nB;
      const row = new Float64Array((nA + 1) * 3);
      for (let c = 0; c <= nA; c++) {
        const arc = lerp(a0, a1, c / nA);
        const p = at(mid, thAt(arc), 0.22);
        // rounded tab end
        const endT = clamp((arc - (a1 - 0.8)) / 0.8, 0, 1);
        const yy = yMid + (y - yMid) * Math.sqrt(Math.max(0, 1 - endT * endT * 0.85));
        row[3 * c] = p[0]; row[3 * c + 1] = yy; row[3 * c + 2] = p[2];
      }
      rowsT.push(row);
    }
    // open (non-wrapping) grid
    const nV = (nB + 1) * (nA + 1);
    const positions = new Float32Array(nV * 3);
    const normals = new Float32Array(nV * 3);
    const uvs = new Float32Array(nV * 2);
    for (let rI = 0; rI <= nB; rI++) {
      for (let c = 0; c <= nA; c++) {
        const o = rI * (nA + 1) + c;
        positions.set(rowsT[rI].subarray(3 * c, 3 * c + 3), 3 * o);
        const rn = radial([rowsT[rI][3 * c], 0, rowsT[rI][3 * c + 2]]);
        normals.set(rn, 3 * o);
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
    // orient outwards
    const A = [positions[0], positions[1], positions[2]];
    const B = [positions[3], positions[4], positions[5]];
    const C = [positions[(nA + 1) * 3], positions[(nA + 1) * 3 + 1], positions[(nA + 1) * 3 + 2]];
    const fn = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - A[0], C[1] - A[1], C[2] - A[2]]);
    const out = radial(A);
    if (fn[0] * out[0] + fn[2] * out[2] < 0) for (let q = 0; q < indices.length; q += 3) { const t = indices[q + 1]; indices[q + 1] = indices[q + 2]; indices[q + 2] = t; }
    clothParts.push({ positions, normals, uvs, indices, weights: new Float32Array(nV), grid: null, field: null, hidden: null });
    // the button the tab is fastened on sits on top of the tab
    const pb = at(mid, thAt(buttons[btn - 1]), 0.52);
    addDisc(metal, [pb[0], yMid, pb[2]], radial(pb), 0.52, 0.2, 12);
  }
  void fit; void cRef;
}

/** skirt-base: waist -> hip -> skirt-length join (30 cm below the waist). */
function buildSkirtBase(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 80 }, { d: 20, circ: 106 }, { d: 30, circ: 114 }]);
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const T = adj.render && Number.isFinite(adj.render.takeInCm) ? adj.render.takeInCm : 0;
  const dJoin = rings[rings.length - 1].d;
  const J = rings[rings.length - 1].circ;
  const hipRing = rings.find((r) => r.d > 0 && r.d < dJoin) || { d: Math.min(20, dJoin * 0.66), circ: (rings[0].circ + J) / 2 };
  // take-in from the waist tabs: full at the waist, half at the hip, none at the zip
  const keysD = rings.map((r) => r.d);
  const keysC = rings.map((r) => r.circ - (r.d === 0 ? T : r.d <= hipRing.d ? T * (0.5 + 0.5 * (1 - r.d / hipRing.d)) : T * 0.5 * Math.max(0, 1 - (r.d - hipRing.d) / Math.max(1, dJoin - hipRing.d))));
  keysC[keysC.length - 1] = J;
  const circAt = monotone(keysD, keysC);
  const cols = SKIRT_COLS;
  const rctx = ringCtx(cols, SEAM_BACK);
  const ds = rowDistances(keysD, dJoin, 1.2);
  const rowsW = []; const vs = []; const ringRows = [];
  const join = skirtJoinRing(fit, J);
  for (const d of ds) {
    let xy;
    const y = fit.waistY - (d / dJoin) * SKIRT_JOIN_CM;
    if (Math.abs(d - dJoin) < 1e-9) xy = join.sol.xy;
    else {
      const blend = d <= hipRing.d ? 0 : 0.45 * smooth01((d - hipRing.d) / Math.max(1, dJoin - hipRing.d));
      const body = bodyRays(fit.polyAt(y), rctx);
      xy = solveRing({ ctx: rctx, body, blend, asp: 0.8, circ: circAt(d), gap: d < 5 ? 0.5 : GAP }).xy;
    }
    rowsW.push(ringToWorldVertical(xy, cols, y));
    vs.push(-d);
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: keysC[rings.indexOf(key)], draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols });
  }
  const cRef = Math.sqrt(rings[0].circ * J);
  const main = gridPart(rowsW, cols, { v: vs, cRef, outward: (i) => [0, rowsW[i][1], 0] });
  main.name = 'skirt-base';
  const parts = [main];
  const metal = trimSink(); const zip = trimSink(); const stitch = trimSink();
  // waistband stitch line + tabs
  const wb = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  const bandRowI = ds.findIndex((d) => d >= wb - 1e-9);
  const bandRow = rowsW[Math.max(1, bandRowI)];
  addTube(stitch, rowPoints(bandRow, cols).map((p) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] * (1 + 0.06 / l), p[1], p[2] * (1 + 0.06 / l)]; }), 0.07, { closed: true, sides: 4 });
  addWaistTabs(parts, metal, fit, rowsW[0], bandRow, cols, adj.setting || { leftButton: 1, rightButton: 1 }, cRef);
  addZip(zip, rowPoints(rowsW[rowsW.length - 1], cols), () => [0, rowsW[rowsW.length - 1][1], 0]);
  return {
    parts, trims: { metal, zip, stitch }, ringRows, cRef,
    topY: fit.waistY, bottomY: rowsW[rowsW.length - 1][1],
    joinRings: { 'skirt-length': { row: rowsW[rowsW.length - 1], y: join.y, circ: J } },
  };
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
function buildSkirtLength(draft, fit) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 114 }, { d: 40, circ: 130 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const F = shapeFolds(shape);
  const cols = SKIRT_COLS;
  const rctx = ringCtx(cols, SEAM_BACK);
  const waves = F.count ? foldWaves(rctx, F.count, F.style) : null;
  const ds = rowDistances(rings.map((r) => r.d), L, 1.25);
  const hemAsp = shape === 'flared' ? 0.92 : shape === 'a-line' ? 0.86 : 0.8;
  const join = skirtJoinRing(fit, J);
  const cEnd = rings[rings.length - 1].circ;
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 14);
    return { c, cBase: cRef + (1 - absorb) * (c - cRef), blend: lerp(0.45, 1, smooth01(d / 20)), asp: lerp(0.8, hemAsp, smooth01(d / L)) };
  };
  // pass 1: drops from approximate radii; pass 2: solve rings at those heights
  const meanR = ds.map((d) => spec(d).cBase / TAU);
  const drops = meridianDrops(ds, meanR);
  const rowsW = []; const vs = []; const ringRows = []; const wts = [];
  const span = Math.max(1, drops[drops.length - 1]);
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const y = join.y - drops[i];
    let xy;
    if (i === 0) xy = join.sol.xy;
    else {
      const sp = spec(d);
      const body = bodyRays(fit.polyAt(y), rctx);
      xy = solveRing({ ctx: rctx, body, blend: sp.blend, asp: sp.asp, circ: sp.c, cBase: sp.cBase, waves }).xy;
      // the hem of a flared skirt dips a little at the fold crests
      if (F.type === 'flare' && waves) {
        // (kept in xy; the dip is applied to y below)
      }
    }
    const row = ringToWorldVertical(xy, cols, y);
    if (F.type === 'flare' && waves && i > 0) {
      const dip = 0.05 * Math.pow(d / L, 3) * F.absorb * 8;
      for (let j = 0; j < cols; j++) row[3 * j + 1] -= dip * waves[j];
    }
    rowsW.push(row);
    vs.push(-d);
    wts.push(Math.pow(drops[i] / span, 1.5));
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 0, row: rowsW.length - 1, cols });
  }
  const cRef = Math.sqrt(J * Math.max(J, cEnd));
  const main = gridPart(rowsW, cols, { v: vs, cRef, outward: (i) => [0, rowsW[i][1], 0], weights: wts, field: 'skirt' });
  main.name = 'skirt-length';
  const last = rowsW[rowsW.length - 1];
  const hem = rollStrip(last, cols, (j) => [0, last[3 * j + 1], 0], [0, -1, 0], -L, cRef);
  hem.weights.fill(1); hem.field = 'skirt'; hem.grid.motion = true;
  return {
    parts: [main, hem], trims: {}, ringRows, cRef,
    topY: join.y, bottomY: Math.min(...Array.from({ length: cols }, (_, j) => last[3 * j + 1])),
    joinRings: { 'skirt-length': { row: rowsW[0], y: join.y, circ: J } },
    motion: { field: 'skirt', topY: join.y, hemY: join.y - span },
  };
}

/** Ring spec for the trouser-leg join (right leg), shared by shorts and trouser legs. */
function legRingAt(fit, y, circ, blend = 0.35, extra = {}) {
  const k = fit.legAt(y, 'right');
  const ctx = ringCtx(LEG_COLS, Math.PI); // seam on the inside leg
  const body = bodyRays(ellipsePoly(k.a, k.b, 32), ctx);
  const wall = WALL_X + (extra.slit || 0);
  const sol = solveRing({ ctx, body, blend, asp: 1, circ, cBase: extra.cBase ?? circ, waves: extra.waves || null, clampMinX: wall - k.cx });
  return { k, ctx, sol };
}

function legJoinY(fit, shortsS3) {
  const rise = shortsS3 ? num(shortsS3.riseCm, NaN) : NaN;
  const crotch = Number.isFinite(rise) ? fit.waistY - rise : fit.crotchY - 3;
  // the cloth crotch sits just below the body's crotch
  const yc = Math.min(crotch, fit.crotchY - 4.5);
  return { yc, yJoin: yc - INSEAM_CM };
}

/** shorts-base: waist -> crotch as one garment, splitting into two legs down to the leg joins. */
function buildShorts(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const T = adj.render && Number.isFinite(adj.render.takeInCm) ? adj.render.takeInCm : 0;
  const W = num(s3.waistCirc, 80) - T;
  const Hh = num(s3.hipCirc, 106) - T * 0.5;
  const hipD = clamp(num(s3.hipDepth, fit.waistY - fit.hipY), 8, 30);
  const J = num(s3.legJoinCirc, 75);
  const { yc, yJoin } = legJoinY(fit, s3);
  const rise = fit.waistY - yc;
  const Lc = LEG_COLS;
  const tctx = ringCtx(Lc, Math.PI);
  const circAt = monotone([0, hipD, rise], [W, Hh, Hh]);
  const dsTop = rowDistances([hipD], rise, 1.2);
  const rows = []; const vs = []; const hid = []; const ringRows = [];
  const q1 = Lc / 4; const q3 = (3 * Lc) / 4;
  const isOuter = (j) => j >= q1 && j <= q3;
  const innerS = (j) => (((j - q3) + Lc) % Lc) / (Lc / 2); // 0 at CF -> 1 at CB
  const upperRow = (y, circ) => {
    const body = bodyRays(fit.polyAt(y), tctx);
    const sol = solveRing({ ctx: tctx, body, blend: 0, asp: 0.8, circ, gap: fit.waistY - y < 5 ? 0.5 : GAP });
    const xy = sol.xy;
    const row = new Float64Array(Lc * 3);
    const cf = [xy[2 * q3], xy[2 * q3 + 1]]; const cb = [xy[2 * q1], xy[2 * q1 + 1]];
    for (let j = 0; j < Lc; j++) {
      if (isOuter(j)) { row[3 * j] = Math.max(xy[2 * j], 0); row[3 * j + 2] = xy[2 * j + 1]; } else {
        const s = innerS(j);
        row[3 * j] = WALL_X; row[3 * j + 2] = lerp(cf[1], cb[1], s);
      }
      row[3 * j + 1] = y;
    }
    // outer arc endpoints sit on the centre line
    row[3 * q1] = 0; row[3 * q3] = 0;
    return row;
  };
  const torsoBottom = fit.crotchY - 3.4;
  for (const d of dsTop) {
    const y = fit.waistY - d;
    rows.push(upperRow(y, circAt(d)));
    vs.push(-d);
    hid.push(y > torsoBottom - 0.2);
    if (Math.abs(d) < 1e-9) ringRows.push({ d: 0, circ: W, draftCirc: num(s3.waistCirc, 80), part: 'torso', row: rows.length - 1, cols: Lc });
    if (Math.abs(d - hipD) < 1e-9) ringRows.push({ d: hipD, circ: Hh, draftCirc: num(s3.hipCirc, 106), part: 'torso', row: rows.length - 1, cols: Lc });
  }
  // transition: crotch -> leg join
  const nT = 9;
  for (let i = 1; i <= nT; i++) {
    const u = i / nT;
    const y = yc - u * INSEAM_CM;
    const A = upperRow(y, Hh);
    const B = legRingAt(fit, y, J);
    const w = i === nT ? 1 : smooth01(Math.pow(u, 0.8));
    const row = new Float64Array(Lc * 3);
    for (let j = 0; j < Lc; j++) {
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
  ringRows.push({ d: rise + INSEAM_CM, circ: J, draftCirc: J, part: 'leg', row: rows.length - 1, cols: Lc });
  const cRef = J;
  const right = gridPart(rows, Lc, {
    v: vs, cRef,
    outward: (i) => { const y = rows[i][1]; return y >= yc ? [0, y, 0] : [fit.legAt(y).cx, y, fit.legAt(y).cz]; },
  });
  // hidden centre walls inside the body (never seen; excluded from clearance checks)
  right.hidden = new Uint8Array(rows.length * (Lc + 1));
  for (let i = 0; i < rows.length; i++) {
    if (!hid[i]) continue;
    for (let j = 0; j <= Lc; j++) if (!isOuter(j % Lc) && (j % Lc) !== q1 && (j % Lc) !== q3) right.hidden[i * (Lc + 1) + j] = 1;
  }
  right.name = 'shorts-right';
  const left = mirrorPart(right); left.name = 'shorts-left';
  const parts = [right, left];
  // trims
  const metal = trimSink(); const zip = trimSink(); const stitch = trimSink();
  // full waist ring (both halves, outer arcs) for the tabs and stitching
  const fullRow = (rowR) => {
    const out = new Float64Array(Lc * 3);
    // angle-ordered ring: right outer arc covers theta -PI/2..PI/2 (cols q1..q3),
    // left outer arc mirrors it
    for (let j = 0; j < Lc; j++) {
      const th = SEAM_BACK + (j / Lc) * TAU; // our own ring order (seam at the back)
      const right = Math.cos(th) >= 0;
      // column in the leg grid with the same angle on the right half
      const thR = right ? th : Math.PI - th;
      let a = ((thR - Math.PI) / TAU) * Lc; a = ((a % Lc) + Lc) % Lc;
      const j0 = Math.floor(a); const j1 = (j0 + 1) % Lc; const t = a - j0;
      const x = lerp(rowR[3 * j0], rowR[3 * j1], t); const y = rowR[3 * j0 + 1]; const z = lerp(rowR[3 * j0 + 2], rowR[3 * j1 + 2], t);
      out[3 * j] = right ? x : -x; out[3 * j + 1] = y; out[3 * j + 2] = z;
    }
    return out;
  };
  const wb = clamp(num(s3.waistbandCm, 3.5), 2, 6);
  const bandI = dsTop.findIndex((d) => d >= wb - 1e-9);
  const waistFull = fullRow(rows[0]);
  const bandFull = fullRow(rows[Math.max(1, bandI)]);
  addTube(stitch, rowPoints(bandFull, Lc).map((p) => { const l = Math.hypot(p[0], p[2]) || 1; return [p[0] * (1 + 0.06 / l), p[1], p[2] * (1 + 0.06 / l)]; }), 0.07, { closed: true, sides: 4 });
  addWaistTabs(parts, metal, fit, waistFull, bandFull, Lc, adj.setting || { leftButton: 1, rightButton: 1 }, cRef);
  const joinRow = rows[rows.length - 1];
  const kJ = fit.legAt(yJoin);
  for (const sg of [1, -1]) {
    addZip(zip, rowPoints(joinRow, Lc).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.cx, yJoin, kJ.cz]);
  }
  return {
    parts, trims: { metal, zip, stitch }, ringRows, cRef,
    topY: fit.waistY, bottomY: yJoin,
    joinRings: { 'trouser-leg': { row: joinRow, y: yJoin, circ: J } },
    yc, yJoin,
  };
}

/** trouser-leg: two legs from the leg join down (shape: straight / wide / flared / balloon). */
function buildTrouserLeg(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 75 }, { d: 60, circ: 50 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const F = shapeFolds(shape);
  const { yJoin } = legJoinY(fit, ctx.shortsShape);
  const Lc = LEG_COLS;
  const lctx = ringCtx(Lc, Math.PI);
  const waves = F.count ? foldWaves(lctx, F.count, F.style, 0.4) : null;
  const ds = rowDistances(rings.map((r) => r.d), L, 1.25);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 10);
    return { c, cBase: cRef + (1 - absorb) * (c - cRef), blend: lerp(0.35, 1, smooth01(d / 22)) };
  };
  const drops = meridianDrops(ds, ds.map((d) => spec(d).cBase / TAU));
  const rows = []; const vs = []; const wts = []; const ringRows = [];
  const span = Math.max(1, drops[drops.length - 1]);
  const floorY = 1.5;
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const y = Math.max(floorY, yJoin - drops[i]);
    const sp = spec(d);
    const R = i === 0 ? legRingAt(fit, yJoin, J) : legRingAt(fit, y, sp.c, sp.blend, { cBase: sp.cBase, waves, slit: 0.7 * smooth01((d - 6) / 18) });
    const k = i === 0 ? fit.legAt(yJoin) : R.k;
    const row = new Float64Array(Lc * 3);
    for (let j = 0; j < Lc; j++) { row[3 * j] = k.cx + R.sol.xy[2 * j]; row[3 * j + 1] = y; row[3 * j + 2] = k.cz + R.sol.xy[2 * j + 1]; }
    rows.push(row);
    vs.push(-d);
    wts.push(Math.pow(drops[i] / span, 1.6));
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 'leg', row: rows.length - 1, cols: Lc });
  }
  const cRef = Math.sqrt(J * Math.max(J * 0.5, cEnd));
  const right = gridPart(rows, Lc, { v: vs, cRef, outward: (i) => { const k = fit.legAt(rows[i][1]); return [k.cx, rows[i][1], k.cz]; }, weights: wts, field: 'legR' });
  right.name = 'leg-right';
  const last = rows[rows.length - 1];
  const kEnd = fit.legAt(last[1]);
  const hem = rollStrip(last, Lc, [kEnd.cx, last[1], kEnd.cz], [0, -1, 0], -L, cRef);
  hem.weights.fill(1); hem.field = 'legR'; hem.grid.motion = true;
  const left = mirrorPart(right); const hemL = mirrorPart(hem);
  return {
    parts: [right, hem, left, hemL], trims: {}, ringRows, cRef,
    topY: yJoin, bottomY: last[1],
    joinRings: { 'trouser-leg': { row: rows[0], y: yJoin, circ: J } },
    motion: { field: 'leg', topY: yJoin, hemY: last[1] },
  };
}

// ---- arms -------------------------------------------------------------------

function armRing(fit, t, circ, extra = {}) {
  const k = fit.armAt(t, 'right');
  const ctx = ringCtx(ARM_COLS, Math.PI); // seam under the arm (-u)
  const body = bodyRays(ellipsePoly(k.a, k.b, 24), ctx);
  const sol = solveRing({ ctx, body, blend: extra.blend ?? 0.3, asp: extra.asp ?? 1, circ, cBase: extra.cBase ?? circ, waves: extra.waves || null });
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
    if (y > fit.torsoTopY || y < fit.waistY - 5) return 0;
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
    row[3 * j] = x; row[3 * j + 1] = y; row[3 * j + 2] = z;
  }
  return row;
}

/** sleeve: from the sleeve join along the arm to elbow / wrist. */
function buildSleeve(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const shape = s3.shape || (draft.options && draft.options.shape) || 'straight';
  const rings = cleanRings(s3.rings, [{ d: 0, circ: 37 }, { d: 45, circ: 24 }]);
  const J = rings[0].circ;
  const L = rings[rings.length - 1].d;
  const cEnd = rings[rings.length - 1].circ;
  const circAt = monotone(rings.map((r) => r.d), rings.map((r) => r.circ));
  const F = shapeFolds(shape);
  const tJ = sleeveJoinT(fit, ctx.capSleeveCm || 10);
  const cols = ARM_COLS;
  const actx = ringCtx(cols, Math.PI);
  const waves = F.count ? foldWaves(actx, F.count, F.style, 0.3) : null;
  const ds = rowDistances(rings.map((r) => r.d), L, 1.0);
  const spec = (d) => {
    const c = circAt(d);
    const cRef = F.type === 'gather' ? Math.min(c, lerp(J, cEnd, d / L)) : Math.min(c, J);
    const absorb = F.absorb * smooth01(d / 6);
    return { c, cBase: cRef + (1 - absorb) * (c - cRef), blend: lerp(0.3, 0.85, smooth01(d / 18)) };
  };
  const ax = meridianDrops(ds, ds.map((d) => spec(d).cBase / TAU));
  const tMax = fit.armPath ? fit.armPath.tEnd - 4 : tJ + L;
  const rows = []; const vs = []; const wts = []; const ringRows = [];
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    const t = Math.min(tJ + ax[i], tMax);
    let R; let k;
    if (i === 0) { R = armRing(fit, tJ, J); k = R.k; } else {
      const sp = spec(d);
      R = armRing(fit, t, sp.c, { cBase: sp.cBase, waves, blend: sp.blend });
      k = R.k;
    }
    // loose sleeves hang a little: shift the ring centre downwards (towards -u)
    let sag = [0, 0];
    if (i > 0) {
      const armR = (k.a + k.b) / 2;
      const sp = spec(d);
      const excess = Math.max(0, sp.cBase / TAU - armR - GAP);
      const m = Math.min(0.75 * Math.min(k.a, k.b), 0.5 * excess) * smooth01(d / 8);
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
        const er = (k.a * k.b) / Math.hypot(k.b * Math.cos(ang), k.a * Math.sin(ang)) + GAP;
        const rr = Math.hypot(X, Y) || 1;
        if (rr < er) { xy[2 * j] = (X / rr) * er - sag[0]; xy[2 * j + 1] = (Y / rr) * er - sag[1]; }
      }
    }
    // the join row is pushed exactly like the cap's join row so the two coincide
    rows.push(pushArmRow(armRowWorld(k, R.sol.xy, cols, sag), fit, i === 0 ? null : ctx.bodiceRadius, k.T));
    vs.push(-d);
    wts.push(Math.pow(d / L, 1.6));
    const key = rings.find((r) => Math.abs(r.d - d) < 1e-9);
    if (key) ringRows.push({ d: key.d, circ: key.circ, draftCirc: key.circ, part: 'sleeve', row: rows.length - 1, cols, plane: k.T.slice() });
  }
  const cRef = Math.sqrt(J * Math.max(J * 0.6, cEnd));
  const centreOf = (i) => { const k = fit.armAt(Math.min(tJ + ax[i], tMax)); return k.c; };
  const right = gridPart(rows, cols, { v: vs, cRef, outward: centreOf, weights: wts, field: 'armR' });
  right.name = 'sleeve-right';
  const last = rows[rows.length - 1];
  const kE = fit.armAt(Math.min(tJ + ax[ax.length - 1], tMax));
  const hem = rollStrip(last, cols, kE.c, kE.T, -L, cRef);
  hem.weights.fill(1); hem.field = 'armR'; hem.grid.motion = true;
  const left = mirrorPart(right); const hemL = mirrorPart(hem);
  return {
    parts: [right, hem, left, hemL], trims: {}, ringRows, cRef,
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

/** bodice: waist -> shoulders with the neckline cut, cap sleeves to the sleeve join, side lacing. */
function buildBodice(draft, fit, ctx) {
  const s3 = draft.shape3d || {};
  const adj = ctx.fit || moduleFit(draft, ctx.girths);
  const rb = adj.render || {};
  const bustC = num(rb.bust, num(s3.bustCirc, 100) - 5);
  const waistC = num(rb.waist, num(s3.waistCirc, 82) - 5);
  const gapB = num(rb.gapBust, 2.5); const gapW = num(rb.gapWaist, 2.5);
  const J = num(s3.sleeveJoinCirc, 37);
  const capCm = num(s3.capSleeveCm, 10);
  const tJ = sleeveJoinT(fit, capCm);
  const neck = necklineFn(fit, s3);
  const cols = BODICE_COLS;
  const bctx = ringCtx(cols, SEAM_BACK);
  const hasLower = !!ctx.lowerWaist;
  const yBot = fit.waistY - (hasLower ? 2.6 : 0.5);
  const yTop = fit.torsoTopY - 0.2;
  // offsets: from the drafted girths at waist and bust, fitted (0.7 cm) over the shoulders
  const gW = fit.torsoGirthAt(fit.waistY); const gB = fit.torsoGirthAt(fit.bustY);
  const eW = Math.max(GAP, (waistC - gW) / TAU); const eB = Math.max(GAP, (bustC - gB) / TAU);
  const eTop = 0.7;
  const offsetAt = (y) => {
    if (y <= fit.waistY) return eW;
    if (y <= fit.bustY) return lerp(eW, eB, smooth01((y - fit.waistY) / (fit.bustY - fit.waistY)));
    return lerp(eB, eTop, smooth01((y - fit.bustY) / Math.max(1, fit.armpitY + 4 - fit.bustY)));
  };
  // rows: finer above the armpit where the shoulders turn
  const ys = [];
  for (let y = yBot; y < fit.armpitY; y += 1.0) ys.push(y);
  for (let y = fit.armpitY; y < yTop; y += 0.5) ys.push(y);
  ys.push(yTop);
  for (const yk of [fit.waistY, fit.bustY]) if (!ys.some((y) => Math.abs(y - yk) < 1e-6)) ys.push(yk);
  ys.sort((a, b) => a - b);
  const rowsW = []; const radii = []; const ringRows = [];
  for (const y of ys) {
    const poly = fit.torsoPolyAt(y);
    const body = bodyRays(poly, bctx);
    const g = body ? body.P0 : 0;
    const circ = g + TAU * offsetAt(y);
    const target = Math.abs(y - fit.waistY) < 1e-6 ? waistC : Math.abs(y - fit.bustY) < 1e-6 ? bustC : circ;
    const sol = solveRing({ ctx: bctx, body, blend: 0, asp: 0.75, circ: target });
    const xy = sol.xy;
    // worn over a skirt / shorts: the bodice hem sits outside their waistband
    if (hasLower && y <= fit.waistY + 1.2) {
      for (let j = 0; j < cols; j++) {
        const th = SEAM_BACK + (j / cols) * TAU;
        const rl = ctx.lowerWaist(th) + 0.45 + 0.35 * clamp((fit.waistY + 1.2 - y) / 3, 0, 1);
        const rr = Math.hypot(xy[2 * j], xy[2 * j + 1]) || 1;
        if (rr < rl) { xy[2 * j] *= rl / rr; xy[2 * j + 1] *= rl / rr; }
      }
    }
    const rad = new Float64Array(cols);
    for (let j = 0; j < cols; j++) rad[j] = Math.hypot(xy[2 * j], xy[2 * j + 1]);
    radii.push(rad);
    rowsW.push(ringToWorldVertical(xy, cols, y));
    if (Math.abs(y - fit.waistY) < 1e-6) ringRows.push({ d: 0, circ: waistC, draftCirc: num(s3.waistCirc, 82), part: 'bodice-surface', row: rowsW.length - 1, cols, name: 'waist' });
    if (Math.abs(y - fit.bustY) < 1e-6) ringRows.push({ d: fit.bustY - fit.waistY, circ: bustC, draftCirc: num(s3.bustCirc, 100), part: 'bodice-surface', row: rowsW.length - 1, cols, name: 'bust' });
  }
  const bodiceR = ringStack(ys, radii, cols, SEAM_BACK);
  const vRows = ys.map((y) => y - fit.waistY);
  const surface = gridPart(rowsW, cols, { v: vRows, cRef: bustC, uMode: 'angle', outward: (i) => [0, ys[i], 0] });

  // ---- cap sleeves (right; mirrored) ----
  const capCols = ARM_COLS;
  const k0 = fit.armAt(fit.armPath ? fit.armPath.tStart : -3.5, 'right');
  const tRoot = fit.armPath ? fit.armPath.tStart : -3.5 * fit.s;
  const capRows = []; const capT = []; const capRad = [];
  const tsCap = [];
  for (let t = tRoot; t < tJ; t += 0.8) tsCap.push(t);
  tsCap.push(tJ);
  // the cap hugs the shoulder at the top and opens to the join circumference
  const capRing = (t) => {
    if (t >= tJ) return armRing(fit, tJ, J, { blend: 0.3 });
    const k = fit.armAt(t);
    const armG = TAU * Math.sqrt((k.a * k.a + k.b * k.b) / 2);
    const u = smooth01((t - tRoot) / Math.max(1, tJ - tRoot));
    const circ = Math.max(armG + TAU * 0.75, lerp(armG + TAU * 0.75, J, Math.pow(u, 0.7)));
    return armRing(fit, t, circ, { blend: 0.3 });
  };
  const rootR = capRing(tRoot);
  const domeR = 2.2 * fit.s; // the rounded top of the cap over the shoulder
  const DOME = 6;
  for (let q = DOME; q >= 1; q--) {
    const ph = (q / DOME) * (Math.PI / 2);
    const xy = rootR.sol.xy.map((v) => v * Math.cos(ph));
    const t = tRoot - domeR * Math.sin(ph);
    const k = { ...rootR.k, c: rootR.k.c.map((v, i) => v - rootR.k.T[i] * domeR * Math.sin(ph)) };
    // (T at the root points from the root towards the shoulder joint)
    capRows.push(armRowWorld(k, xy, capCols)); capT.push(t);
  }
  for (const t of tsCap) {
    const R = capRing(t);
    capRows.push(t >= tJ - 3 ? pushArmRow(armRowWorld(R.k, R.sol.xy, capCols), fit, null, R.k.T) : armRowWorld(R.k, R.sol.xy, capCols)); capT.push(t);
    const rad = new Float64Array(capCols);
    for (let j = 0; j < capCols; j++) rad[j] = Math.hypot(R.sol.xy[2 * j], R.sol.xy[2 * j + 1]);
    capRad.push(rad);
  }
  void k0;
  const capCentre = (i) => {
    const t = capT[i];
    if (t >= tRoot) return fit.armAt(t).c;
    return rootR.k.c.map((v, q) => v - rootR.k.T[q] * (tRoot - t));
  };
  const capPart = gridPart(capRows, capCols, { v: capT.map((t) => -(t - fit.shoulderPointT)), cRef: J, outward: capCentre });
  // radius of the cap tube around the arm axis (dome included), for clipping the bodice
  const capStack = ringStack(tsCap, capRad, capCols, Math.PI);
  const capRadiusAt = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    const ap = fit.armPath;
    if (!ap) return -1;
    const rel = [q[0] - ap.shoulder[0], q[1] - ap.shoulder[1], q[2] - ap.shoulder[2]];
    let t = rel[0] * ap.d1[0] + rel[1] * ap.d1[1] + rel[2] * ap.d1[2];
    const d0 = ap.d0 || ap.d1.map((v) => -v);
    if (t < 0) t = -(rel[0] * d0[0] + rel[1] * d0[1] + rel[2] * d0[2]);
    if (t > tJ + 10 || t < tRoot - domeR) return null;
    const k = fit.armAt(clamp(t, tRoot, tJ + 10));
    const c = t < 0 ? ap.shoulder.map((v, i) => v - d0[i] * t) : ap.shoulder.map((v, i) => v + ap.d1[i] * t);
    const dd = [q[0] - c[0], q[1] - c[1], q[2] - c[2]];
    const X = dd[0] * k.u[0] + dd[1] * k.u[1] + dd[2] * k.u[2];
    const Y = dd[0] * k.v[0] + dd[1] * k.v[1] + dd[2] * k.v[2];
    const ang = Math.atan2(Y, X);
    let R;
    if (t > tJ) {
      const kk = fit.armAt(t);
      const er = (kk.a * kk.b) / Math.hypot(kk.b * Math.cos(ang), kk.a * Math.sin(ang)) + GAP + 0.1;
      R = ctx.hasSleeves ? Math.max(er, capStack(tJ, ang)) : er;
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

  // ---- lacing opening at both side seams ----
  const lacingTop = fit.armpitY - 7;
  const lacingBot = fit.waistY - (hasLower ? 1.0 : 0) + 0.2;
  const gapHalfAt = (y) => {
    if (y > lacingTop || y < yBot - 1) return -1;
    const t = clamp((y - fit.waistY) / Math.max(1, fit.bustY - fit.waistY), 0, 1.4);
    const g = lerp(gapW, gapB, Math.min(1, t)) / 2;
    const taper = smooth01((lacingTop - y) / 2.2);
    return g * taper;
  };
  const sideArc = (x, z) => {
    const r = Math.hypot(x, z);
    return Math.abs(Math.atan2(z, Math.abs(x))) * r;
  };
  void lacingBot;

  const fBodice = (x, y, z) => {
    let f = neck.f(x, y, z);
    const c = capRadiusAt([x, y, z]);
    if (c && c.R > 0) f = Math.max(f, c.R - c.r - 0.05);
    const gh = gapHalfAt(y);
    if (gh > 0.02) f = Math.max(f, gh - sideArc(x, z));
    return f;
  };
  const fCap = (x, y, z) => {
    let f = neck.f(x, y, z);
    const rb2 = bodiceR(y, Math.atan2(z, x));
    if (rb2 > 0) f = Math.max(f, rb2 - Math.hypot(x, z) + 0.02);
    return f;
  };
  const bodicePart = clipPart(surface, fBodice);
  const capR = clipPart(capPart, fCap);
  const capL = mirrorPart(capR);
  const parts = [bodicePart, capR, capL];

  // ---- underlay strips behind the lacing (the other face shows through) ----
  const metal = trimSink(); const ribbon = trimSink(); const zip = trimSink();
  const lyRows = ys.filter((y) => y <= lacingTop && y >= yBot);
  if (lyRows.length >= 2) {
    for (const sideTh of [0, Math.PI]) {
      const nA = 8;
      const rowsU = [];
      for (const y of lyRows) {
        const gh = Math.max(0, gapHalfAt(y));
        const row = new Float64Array((nA + 1) * 3);
        const r0 = bodiceR(y, sideTh);
        const halfW = gh + 1.4;
        for (let c = 0; c <= nA; c++) {
          const arc = lerp(-halfW, halfW, c / nA);
          const th = sideTh + arc / Math.max(5, r0);
          const r = Math.max(bodiceR(y, th) - 0.1, 0);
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
          const n = norm3([p[0], 0, p[2]]);
          normals.set(n, 3 * o);
          uvs[2 * o] = c * 0.5; uvs[2 * o + 1] = lyRows[i] - fit.waistY;
        }
      }
      const idx = [];
      for (let i = 0; i < nR - 1; i++) for (let c = 0; c < nA; c++) {
        const a = i * (nA + 1) + c; const b = a + 1; const cc = a + nA + 1; const d = cc + 1;
        idx.push(a, b, cc, b, d, cc);
      }
      // orient outwards
      const A = positions.subarray(0, 3); const B = positions.subarray(3, 6); const Cc = positions.subarray((nA + 1) * 3, (nA + 1) * 3 + 3);
      const fn = cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]]);
      if (fn[0] * A[0] + fn[2] * A[2] < 0) for (let q = 0; q < idx.length; q += 3) { const t = idx[q + 1]; idx[q + 1] = idx[q + 2]; idx[q + 2] = t; }
      parts.push({ positions, normals, uvs, indices: idx, weights: new Float32Array(nR * (nA + 1)), grid: null, field: null, hidden: null, underlay: true });
    }
  }

  // ---- eyelets + criss-cross ribbon ----
  const eyelets = [];
  for (const sideTh of [0, Math.PI]) {
    const sg = sideTh === 0 ? 1 : -1;
    const pts = { front: [], back: [] };
    for (let y = fit.waistY + 1.0; y <= lacingTop - 1.2; y += ADJUSTERS['side-lacing'].eyeletSpacingCm) {
      const gh = Math.max(0, gapHalfAt(y));
      for (const fb of [1, -1]) {
        const r0 = bodiceR(y, sideTh);
        const arc = fb * (gh + 0.75);
        const th = sideTh + sg * arc / Math.max(5, r0);
        const r = bodiceR(y, th) + 0.06;
        const p = [r * Math.cos(th), y, r * Math.sin(th)];
        const n = norm3([Math.cos(th), 0, Math.sin(th)]);
        // eyelet ring
        const loop = [];
        const tU = norm3([-Math.sin(th), 0, Math.cos(th)]);
        for (let q = 0; q < 10; q++) {
          const a = (q / 10) * TAU;
          loop.push([p[0] + (tU[0] * Math.cos(a)) * 0.3, p[1] + Math.sin(a) * 0.3, p[2] + (tU[2] * Math.cos(a)) * 0.3]);
        }
        addTube(metal, loop, 0.085, { closed: true, sides: 5 });
        eyelets.push(p);
        (fb > 0 ? pts.front : pts.back).push({ p, n });
      }
    }
    // criss-cross: front i -> back i+1 and back i -> front i+1, riding just above the underlay
    const lift = (a, b, s) => {
      const m = [lerp(a.p[0], b.p[0], s), lerp(a.p[1], b.p[1], s), lerp(a.p[2], b.p[2], s)];
      const n = norm3([lerp(a.n[0], b.n[0], s), 0, lerp(a.n[2], b.n[2], s)]);
      const h = 0.22 * Math.sin(Math.PI * s);
      return [m[0] + n[0] * h, m[1], m[2] + n[2] * h];
    };
    const segs = (a, b) => { const out = []; for (let q = 0; q <= 6; q++) out.push(lift(a, b, q / 6)); return out; };
    for (let i = 0; i < pts.front.length - 1; i++) {
      addTube(ribbon, segs(pts.front[i], pts.back[i + 1]), 0.13, { sides: 4, flat: 0.4 });
      addTube(ribbon, segs(pts.back[i], pts.front[i + 1]), 0.13, { sides: 4, flat: 0.4 });
    }
    // bow at the top
    if (pts.front.length) {
      const a = pts.front[pts.front.length - 1]; const b = pts.back[pts.back.length - 1];
      const top = lift(a, b, 0.5);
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
    addZip(zip, rowPoints(capJoinRow, capCols).map((p) => [sg * p[0], p[1], p[2]]), () => [sg * kJ.c[0], kJ.c[1], kJ.c[2]]);
  }
  return {
    parts, trims: { metal, ribbon, zip }, ringRows, cRef: bustC,
    surfaceRows: rowsW, surfaceCols: cols,
    topY: fit.torsoTopY, bottomY: yBot,
    joinRings: { sleeve: { row: capJoinRow, t: tJ, circ: J } },
    lacing: { gapBustCm: gapB, gapWaistCm: gapW, eyelets: eyelets.length, topY: lacingTop },
    neckline: { kind: neck.kind, depthCm: neck.D, widthCm: neck.half * 2, yN: neck.yN },
    capRows, bodiceRadius: bodiceR,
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

function typeOf(d) {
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
 * Build every module of an outfit on one body.
 * drafts: module drafts with shape3d (garment-module contract).
 * profile: mannequin profile (or a scan profile with mannequin limbs).
 * opts: { girths } body girths for the adjusters (default from profile.params).
 * Returns { modules: [{ index, kind, label, type, fit, mesh, trims, ringRows,
 *   cRef, topY, bottomY, joinRings, motion }], fits, bounds }.
 */
export function buildOutfit(drafts, profile, opts = {}) {
  const fit = bodyFitFrom(profile);
  const list = (Array.isArray(drafts) ? drafts : []).filter((d) => d && typeOf(d));
  const girths = opts.girths || bodyGirths(profile);
  const fits = list.map((d) => moduleFit(d, girths));
  const ctx = { girths };
  const shorts = list.find((d) => typeOf(d) === 'shorts');
  ctx.shortsShape = shorts ? shorts.shape3d : null;
  const bodice = list.find((d) => typeOf(d) === 'bodice');
  ctx.capSleeveCm = bodice ? num(bodice.shape3d && bodice.shape3d.capSleeveCm, 10) : 10;
  const out = [];
  const built = new Array(list.length);
  // lower bases first (a bodice is worn over them)
  const PRI = { shorts: 0, tube: 0, leg: 1, bodice: 2, sleeve: 3 };
  const order = list.map((d, i) => i).sort((a, b) => (PRI[typeOf(list[a])] - PRI[typeOf(list[b])]) || (a - b));
  ctx.hasSleeves = list.some((d) => typeOf(d) === 'sleeve');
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
      }
    }
    if (type === 'sleeve') {
      const b = built.find((x) => x && x.type === 'bodice');
      if (b) mctx.bodiceRadius = b.bodiceRadius;
    }
    const res = BUILDERS[type](d, fit, mctx);
    const mesh = mergeParts(res.parts.map((p) => ({ ...p, field: p.field || null })));
    const trims = {};
    for (const [k, sink] of Object.entries(res.trims || {})) if (sink && sink.positions.length) trims[k] = finishTrim(sink);
    let waistRow = null;
    if (d.kind === 'skirt-base' || d.kind === 'shorts-base') {
      const p = res.parts[0];
      const C1 = p.grid.cols + 1;
      waistRow = new Float64Array(p.grid.cols * 3);
      for (let j = 0; j < p.grid.cols; j++) for (let o = 0; o < 3; o++) waistRow[3 * j + o] = p.positions[j * 3 + o];
      if (d.kind === 'shorts-base') {
        // full ring from both halves: outer arcs of the right half + mirror
        const cols = p.grid.cols; const q1 = cols / 4; const q3 = (3 * cols) / 4;
        const ring = [];
        for (let j = q1; j <= q3; j++) ring.push([p.positions[j * 3], p.positions[j * 3 + 1], p.positions[j * 3 + 2]]);
        for (let j = q3; j >= q1; j--) ring.push([-p.positions[j * 3], p.positions[j * 3 + 1], p.positions[j * 3 + 2]]);
        waistRow = new Float64Array(ring.length * 3);
        ring.forEach((q, k) => { waistRow[3 * k] = q[0]; waistRow[3 * k + 1] = q[1]; waistRow[3 * k + 2] = q[2]; });
      }
      void C1;
    }
    built[i] = {
      index: i, kind: d.kind, label: d.label || d.kind, type, fit: fits[i],
      mesh, trims, ringRows: res.ringRows, parts: res.parts,
      cRef: res.cRef, topY: res.topY, bottomY: res.bottomY, joinRings: res.joinRings || {},
      motion: res.motion || null, extra: { lacing: res.lacing, neckline: res.neckline, yc: res.yc, yJoin: res.yJoin },
      waistRow,
      surfaceRows: res.surfaceRows || null,
      bodiceRadius: res.bodiceRadius || null,
      capRows: res.capRows || null,
      shape3d: d.shape3d,
    };
  }
  for (const b of built) if (b) out.push(b);
  let minY = Infinity; let maxY = -Infinity;
  for (const m of out) { minY = Math.min(minY, m.bottomY); maxY = Math.max(maxY, m.topY); }
  return { modules: out, fits, bounds: { minY, maxY }, fit };
}

/** Plain-English fit report for drafts on a body (no geometry; works without WebGL). */
export function outfitFitReport(drafts, girths) {
  return (Array.isArray(drafts) ? drafts : []).filter((d) => d && typeOf(d)).map((d) => {
    const f = moduleFit(d, girths);
    return { kind: f.kind, status: f.status, setting: f.setting, message: f.message };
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

/** Perimeter of a built ring (for tests / checks): see ringRows entries. */
export function measureRing(module, ringRow) {
  const { part, row, cols } = ringRow;
  const C1 = cols + 1;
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
      const a = (start + row * C1 + j) * 3; const b = (start + row * C1 + j + 1) * 3;
      p += seg(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2]);
    }
    return p;
  };
  const parts = module.parts;
  if (part === 'torso') {
    // shorts: outer arcs of both halves (columns cols/4 .. 3cols/4)
    const R = parts[0]; const L = parts[1];
    return pathLen(R.positions, 0, cols / 4, (3 * cols) / 4) + pathLen(L.positions, 0, cols / 4, (3 * cols) / 4);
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
  const code = { skirt: 1, legR: 2, legL: 3, armR: 4, armL: 5 };
  for (const g of mesh.grids) {
    const c = code[g.field] || 0;
    const cnt = g.rows * (g.cols + 1);
    for (let i = 0; i < cnt; i++) field[g.start + i] = c;
  }
  const rest = new Float32Array(mesh.positions);
  const restN = new Float32Array(mesh.normals);
  const r = new Float32Array(n); const th = new Float32Array(n);
  for (let i = 0; i < n; i++) { r[i] = Math.hypot(rest[3 * i], rest[3 * i + 2]); th[i] = Math.atan2(rest[3 * i + 2], rest[3 * i]); }
  return { rest, restN, r, th, field, atRest: true };
}

/**
 * Deform a module mesh in place for time t (s). mode 'sway' | 'walk' | 'still'.
 * Weights are 0 at every join, so joins never open; the motion grows towards hems.
 */
export function applyOutfitMotion(mesh, prep, t, { amplitude = 1, mode = 'sway' } = {}) {
  if (!prep) return false;
  const pos = mesh.positions;
  const amp = Math.max(0, Number(amplitude) || 0);
  if (mode === 'still' || amp === 0) {
    if (!prep.atRest) { pos.set(prep.rest); mesh.normals.set(prep.restN); prep.atRest = true; return true; }
    return false;
  }
  prep.atRest = false;
  const walk = mode === 'walk';
  const omega = TAU * (walk ? 0.9 : 0.42);
  const n = mesh.vertexCount;
  const W = mesh.weights;
  for (let i = 0; i < n; i++) {
    const w = W[i];
    const o = 3 * i;
    if (w === 0) { pos[o] = prep.rest[o]; pos[o + 1] = prep.rest[o + 1]; pos[o + 2] = prep.rest[o + 2]; continue; }
    const f = prep.field[i];
    const ph = omega * t - 1.1 * w;
    let dx = 0; let dz = 0; let dy = 0;
    if (f === 1) {
      const th0 = prep.th[i];
      const ripple = 0.9 * w * Math.sin(5 * th0 - 1.6 * omega * t + 2 * w);
      if (walk) { dx = 1.4 * w * Math.sin(ph); dz = 1.8 * w * Math.sin(2 * ph); } else { dx = 2.6 * w * Math.sin(ph); dz = 0.7 * w * Math.sin(0.5 * omega * t + 1.3 - w); }
      dx += ripple * Math.cos(th0) * 0.5; dz += ripple * Math.sin(th0) * 0.5;
    } else if (f === 2 || f === 3) {
      const sgn = f === 2 ? 1 : -1;
      if (walk) { dz = 1.6 * w * Math.sin(ph + (sgn > 0 ? 0 : Math.PI)); dx = 0.3 * w * Math.sin(2 * ph); } else { dx = 0.7 * w * Math.sin(ph); dz = 0.4 * w * Math.sin(0.5 * omega * t + sgn); }
    } else if (f === 4 || f === 5) {
      const sgn = f === 4 ? 1 : -1;
      dz = (walk ? 1.4 : 0.8) * w * Math.sin(ph + (walk && sgn < 0 ? Math.PI : 0));
      dx = sgn * 0.3 * w * Math.sin(2 * ph + 0.5);
    }
    dx *= amp; dz *= amp;
    dy = (dx * dx + dz * dz) * 0.02;
    pos[o] = prep.rest[o] + dx;
    pos[o + 1] = prep.rest[o + 1] + dy;
    pos[o + 2] = prep.rest[o + 2] + dz;
  }
  for (const g of mesh.grids) if (g.motion) gridNormals(pos, mesh.normals, g.start, g.rows, g.cols, g.sign);
  return true;
}

export const GARMENT_MESH_CONSTANTS = Object.freeze({ GAP, SKIRT_JOIN_CM, INSEAM_CM, SKIRT_COLS, LEG_COLS, ARM_COLS, BODICE_COLS });
