// drafting.js — women's close-fitting skirt block, style variations, real-size
// SVG output, tiled home printing and fabric estimation.
//
// Pure ES module: no DOM, no imports. Runs in the browser and in Node.
//
// Method: the close-fitting straight skirt block as taught in Winifred
// Aldrich, "Metric Pattern Cutting for Women's Wear" (rectangle of half hip
// plus ease, hip line squared across, side seam placed on the hip line, back
// and front darts, side seam curved from hip to a raised side-waist point,
// centre back lowered, waistline trued at right angles to CB/CF and side).
// Where the book gives fixed figures for a size 12 they are generalised here
// as proportions so any size drafts sensibly. Every number is in DEFAULTS so
// a pattern cutter can retune it to their own method. Items marked `// check`
// are industry-standard values the author should verify against their edition.
//
// Units: centimetres everywhere. Pattern coordinates: x to the right, y
// downward, origin at the top-left of each piece's cutting-line bounding box.
// The skirt pieces are drawn as half-pieces with the centre line (CB / CF) on
// the LEFT and the side seam on the RIGHT, waist at the top.

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const DEFAULTS = Object.freeze({
  draft: Object.freeze({
    // Step "0–3 = ½ hip + ease": rectangle width. Default style ease below.
    // Side seam position on the hip line (step "2–5 = ½ 2–3 ± 0.5 cm").
    // Positive = front quarter wider than back by 2× this value.
    frontHipExtraCm: 0.5, // check — direction/amount of the side-seam offset differs between editions/methods
    // Waist shaping (step "lower CB", "raise side waist"):
    cbDropCm: 1.0,        // centre back lowered 1 cm
    cfDropCm: 0,          // centre front stays on the waist line
    sideWaistRaiseCm: 1.25, // side-waist point raised above the squared waist line // check
    // Dart allocation — share of the total waist suppression per half
    // (half hip − half waist, both with ease). Remainder goes to the side seams.
    // Derived from Aldrich size 12 proportions (back darts ≈ 4 cm, front ≈ 2 cm
    // of ≈ 14 cm per half, the rest taken out at the side seam).
    // Aldrich size 12 (W 68, H 94): back 4 cm, front 2.5 cm of 14 cm => 0.29 / 0.18.
    backDartShare: 0.29,  // check
    frontDartShare: 0.18, // check
    // Dart sizes (step "construct darts"):
    maxSingleDartCm: Object.freeze({ back: 3.5, front: 3.0 }), // above this the intake is split into two darts // check
    minDartCm: 0.8,       // smaller darts are dropped and the shaping moved to the side seam
    dartLengthCm: Object.freeze({ back: [14, 12.5], front: [10, 9] }), // [dart nearer centre, second dart] // check
    dartMinAboveHipCm: 3, // dart points kept at least this far above the hip line
    dartTrueCm: 2,        // a-line/flared: waist trued over this distance each side of a fully closed dart
    dartBlendCm: 1.5,     // waist curve blended into the trued (equal-length) dart legs over this distance
    // Dart position along the waist (fraction of centre→side-waist distance)
    dartPositions: Object.freeze({
      back: Object.freeze({ one: [0.45], two: [0.38, 0.66] }),
      front: Object.freeze({ one: [0.5], two: [0.36, 0.64] }),
    }),
    // Construction curve controls (French-curve substitutes)
    hipCurveStart: 0.45,  // side seam leaves the waist this far (fraction of hip-to-waist shaping) towards the hip
    hipCurveVertical: 0.45, // fraction of side-waist→hip depth over which the side seam is vertical above the hip
    hipBlendCm: 6,        // a-line/flared: new side seam blended into the hip curve over this distance below the hip line
    // Closure
    zipLengthCm: 20,      // CB zip opening; notch marks the zip end // check
    waistbandUnderlapCm: 3, // waistband extension at CB for the fastening // check
    // Walking ease advice
    ventAdviceBelowHipCm: 30, // straight skirts longer than hip depth + this get vent/kick-pleat advice
    ventLengthCm: 18,       // suggested vent length // check
  }),
  // Silhouette presets (A-line / flared follow Aldrich's "close the dart to
  // open the hem" method, pivoting from the hip line below the dart).
  silhouettes: Object.freeze({
    straight: Object.freeze({ hemFlareCm: 0, dartTransfer: 0 }),
    'a-line': Object.freeze({ hemFlareCm: 4, dartTransfer: 0.5 }), // check
    flared: Object.freeze({ hemFlareCm: 10, dartTransfer: 1 }),    // check
  }),
  style: Object.freeze({
    silhouette: 'straight',
    lengthCm: null,      // null => measurements.skirtLength
    waistEaseCm: 1,      // ¼ waist + 0.25 cm per quarter => 1 cm total
    hipEaseCm: 3,        // ½ hip + 1.5 cm => 3 cm total // check (some editions use 4 cm)
    hemFlareCm: null,    // null => silhouette default
    waistband: Object.freeze({ on: true, widthCm: 3 }),
    seamAllowanceCm: 1.5,
    hemAllowanceCm: 4,
    closure: 'cb-zip',
  }),
  fabric: Object.freeze({
    straighteningAllowanceCm: 10, // added to the layout length for straightening grain / shrinkage
    pieceGapCm: 0,                // gap between bounding boxes in the lay plan
    nestGapCm: 0.3,               // gap between nested (head-to-tail) pieces
    profileStepCm: 0.5,
    widthStepCm: 0.1,
  }),
});

export const LIMITS = Object.freeze({
  waist: Object.freeze({ min: 50, max: 150 }),
  hip: Object.freeze({ min: 70, max: 170 }),
  hipDepth: Object.freeze({ min: 14, max: 30 }),
  skirtLength: Object.freeze({ min: 30, max: 120 }),
  hipBelowWaistToleranceCm: 5, // hip may be at most this much smaller than waist
  hipAboveWaistMaxCm: 60,      // larger hip–waist differences need a different block (darts too big to sew flat)
  minLengthBelowHipCm: 8,     // skirt must reach at least this far below the hip line
  lengthCm: Object.freeze({ min: 30, max: 120 }),
  waistEaseCm: Object.freeze({ min: 0, max: 10 }),
  hipEaseCm: Object.freeze({ min: 0, max: 16 }),
  hemFlareCm: Object.freeze({ min: 0, max: 30 }),
  waistbandWidthCm: Object.freeze({ min: 2, max: 10 }),
  seamAllowanceCm: Object.freeze({ min: 0.5, max: 3 }),
  hemAllowanceCm: Object.freeze({ min: 1, max: 8 }),
  fabricWidthCm: Object.freeze({ min: 70, max: 300 }),
  silhouettes: Object.freeze(['straight', 'a-line', 'flared']),
  closures: Object.freeze(['cb-zip']),
});

const PAPER = { A4: { w: 21, h: 29.7 }, Letter: { w: 21.59, h: 27.94 } };
const PAGE_MARGIN = 1;

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const MEASUREMENT_LABELS = {
  waist: 'Waist', hip: 'Hip', hipDepth: 'Waist-to-hip depth', skirtLength: 'Skirt length',
};

function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fmt(n, d = 2) { return String(Math.round(n * 10 ** d) / 10 ** d); }
function refuse(field, reason) { return { ok: false, reason, field }; }

function checkRange(value, lim, field, label) {
  if (!isNum(value)) return refuse(field, `${label} must be a number in centimetres.`);
  if (value < lim.min || value > lim.max) {
    return refuse(field, `${label} of ${fmt(value)} cm is outside the range this block supports (${lim.min}–${lim.max} cm). Please check the measurement.`);
  }
  return null;
}

export function validateMeasurements(m) {
  if (!m || typeof m !== 'object') return refuse('measurements', 'Measurements are missing.');
  for (const f of ['waist', 'hip', 'hipDepth', 'skirtLength']) {
    const r = checkRange(m[f], LIMITS[f], f, MEASUREMENT_LABELS[f]);
    if (r) return r;
  }
  if (m.hip < m.waist - LIMITS.hipBelowWaistToleranceCm) {
    return refuse('hip', `Hip (${fmt(m.hip)} cm) is much smaller than waist (${fmt(m.waist)} cm). Measure the hip round the fullest part of the seat, about ${fmt(m.hipDepth)} cm below the waist.`);
  }
  if (m.hip - m.waist > LIMITS.hipAboveWaistMaxCm) {
    return refuse('hip', `Hip (${fmt(m.hip)} cm) is more than ${LIMITS.hipAboveWaistMaxCm} cm bigger than waist (${fmt(m.waist)} cm). Please re-check both measurements — this block cannot take that much shaping in darts.`);
  }
  if (m.skirtLength < m.hipDepth + LIMITS.minLengthBelowHipCm) {
    return refuse('skirtLength', `Skirt length must be at least ${LIMITS.minLengthBelowHipCm} cm longer than the waist-to-hip depth.`);
  }
  return { ok: true };
}

export function validateStyle(style) {
  if (style == null) return { ok: true }; // all defaults
  if (typeof style !== 'object') return refuse('style', 'Style settings are not in the expected form.');
  const s = style;
  if (s.silhouette !== undefined && !LIMITS.silhouettes.includes(s.silhouette)) {
    return refuse('silhouette', `Silhouette must be one of: ${LIMITS.silhouettes.join(', ')}.`);
  }
  if (s.closure !== undefined && !LIMITS.closures.includes(s.closure)) {
    return refuse('closure', 'Only a centre-back zip closure (cb-zip) is available at the moment.');
  }
  const ranged = [
    ['lengthCm', LIMITS.lengthCm, 'Skirt length', true],
    ['waistEaseCm', LIMITS.waistEaseCm, 'Waist ease', false],
    ['hipEaseCm', LIMITS.hipEaseCm, 'Hip ease', false],
    ['hemFlareCm', LIMITS.hemFlareCm, 'Hem flare', true],
    ['seamAllowanceCm', LIMITS.seamAllowanceCm, 'Seam allowance', false],
    ['hemAllowanceCm', LIMITS.hemAllowanceCm, 'Hem allowance', false],
  ];
  for (const [f, lim, label, nullable] of ranged) {
    const v = s[f];
    if (v === undefined || (nullable && v === null)) continue;
    const r = checkRange(v, lim, f, label);
    if (r) return r;
  }
  if (s.waistband !== undefined) {
    const wb = s.waistband;
    if (!wb || typeof wb !== 'object') return refuse('waistband', 'Waistband settings are not in the expected form.');
    if (wb.on !== undefined && typeof wb.on !== 'boolean') return refuse('waistband.on', 'Waistband on/off must be true or false.');
    if (wb.widthCm !== undefined) {
      const r = checkRange(wb.widthCm, LIMITS.waistbandWidthCm, 'waistband.widthCm', 'Waistband width');
      if (r) return r;
    }
  }
  return { ok: true };
}

export function normalizeStyle(partial) {
  const d = DEFAULTS.style;
  const p = partial && typeof partial === 'object' ? partial : {};
  const pick = (k) => (p[k] === undefined ? d[k] : p[k]);
  const wb = p.waistband && typeof p.waistband === 'object' ? p.waistband : {};
  return {
    silhouette: pick('silhouette'),
    lengthCm: pick('lengthCm'),
    waistEaseCm: pick('waistEaseCm'),
    hipEaseCm: pick('hipEaseCm'),
    hemFlareCm: pick('hemFlareCm'),
    waistband: {
      on: wb.on === undefined ? d.waistband.on : wb.on,
      widthCm: wb.widthCm === undefined ? d.waistband.widthCm : wb.widthCm,
    },
    seamAllowanceCm: pick('seamAllowanceCm'),
    hemAllowanceCm: pick('hemAllowanceCm'),
    closure: pick('closure'),
  };
}

// ---------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------

const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const r4 = (n) => Math.round(n * 10000) / 10000;
const r2 = (n) => Math.round(n * 100) / 100;

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
function sampleBezier(p0, p1, p2, p3, n) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(bezier(p0, p1, p2, p3, i / n));
  return out;
}
function polylineLength(pts) {
  let s = 0;
  for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]);
  return s;
}
function rotateAbout(p, c, ang) {
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
}
function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2; // > 0 => clockwise on screen (y down)
}
function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) {
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
/** x-coordinates where the closed polygon crosses the horizontal line y. */
function hCrossings(poly, y) {
  const xs = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
      xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    } else if (a[1] === y && b[1] === y) { xs.push(a[0], b[0]); }
  }
  return xs.sort((p, q) => p - q);
}
function pointSegDist(p, a, b) {
  const ab = sub(b, a), ap = sub(p, a);
  const L2 = ab[0] * ab[0] + ab[1] * ab[1];
  const t = L2 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / L2)) : 0;
  return dist(p, add(a, mul(ab, t)));
}
function distToPolygon(p, poly) {
  let m = Infinity;
  for (let i = 0; i < poly.length; i++) m = Math.min(m, pointSegDist(p, poly[i], poly[(i + 1) % poly.length]));
  return m;
}
function lineIntersect(p, d, q, e) {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-9) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return add(p, mul(d, t));
}
/** Remove consecutive near-duplicate points (closed polygon), keeping a parallel tag array. */
function dedupe(pts, tags, eps = 1e-6) {
  const P = [], T = [];
  for (let i = 0; i < pts.length; i++) {
    if (P.length && dist(P[P.length - 1], pts[i]) < eps) continue;
    P.push(pts[i]); T.push(tags[i]);
  }
  while (P.length > 1 && dist(P[0], P[P.length - 1]) < eps) { P.pop(); T.pop(); }
  return { pts: P, tags: T };
}
/**
 * Offset a clockwise closed polygon outward. segAllow[i] is the allowance for
 * the segment from pts[i] to pts[i+1]. Corners are mitred (offset lines
 * intersected) so a hem allowance meets a seam allowance cleanly.
 */
function offsetPolygon(pts, segAllow) {
  const n = pts.length;
  const dirs = [], norms = [];
  for (let i = 0; i < n; i++) {
    const d = unit(sub(pts[(i + 1) % n], pts[i]));
    dirs.push(d); norms.push([d[1], -d[0]]); // outward for clockwise (y-down)
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const ip = (i - 1 + n) % n;
    const a = add(pts[i], mul(norms[ip], segAllow[ip]));
    const b = add(pts[i], mul(norms[i], segAllow[i]));
    const cross = dirs[ip][0] * dirs[i][1] - dirs[ip][1] * dirs[i][0];
    const dot = dirs[ip][0] * dirs[i][0] + dirs[ip][1] * dirs[i][1];
    let p = null;
    if (Math.abs(cross) > 1e-6 && dot < 0.9999) p = lineIntersect(a, dirs[ip], b, dirs[i]);
    const maxA = Math.max(segAllow[ip], segAllow[i]);
    if (!p || dist(p, pts[i]) > 4 * maxA + 1e-9) {
      // nearly collinear (or extreme miter): average the two offsets
      p = Math.abs(segAllow[ip] - segAllow[i]) < 1e-9 ? mid(a, b) : b;
      if (Math.abs(segAllow[ip] - segAllow[i]) > 1e-9) { out.push(a); }
    }
    out.push(p);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Drafting
// ---------------------------------------------------------------------------

function makeHalfPiece(kind, P) {
  // Truing closed darts shortens the waist very slightly; correct for it so
  // the finished waist measured along the stitching line hits the target.
  let target = P.waistTarget, h = null;
  for (let it = 0; it < 10; it++) {
    h = makeHalfPieceOnce(kind, { ...P, waistTarget: target });
    const nW = h.segEdge.indexOf('side');
    let L = polylineLength(h.outline.slice(0, nW + 1));
    for (const d of h.darts) L -= d.intakeCm;
    const err = P.waistTarget - L;
    if (Math.abs(err) < 1e-4) break;
    target += err;
  }
  return h;
}

function makeHalfPieceOnce(kind, P) {
  // P: { hipW, waistTarget, dartTotal, hipY, hemY, centreDrop, raise, sideFlare, transfer }
  const C = DEFAULTS.draft;
  const nDarts = P.dartTotal < C.minDartCm ? 0 : (P.dartTotal > C.maxSingleDartCm[kind] ? 2 : 1);
  const intakes = nDarts === 0 ? [] : Array(nDarts).fill(P.dartTotal / nDarts);
  const fracs = nDarts === 0 ? [] : (nDarts === 1 ? C.dartPositions[kind].one : C.dartPositions[kind].two);
  const lengths = C.dartLengthCm[kind].slice(0, nDarts).map((L) => Math.max(5, Math.min(L, P.hipY - C.dartMinAboveHipCm)));

  // Build waist + upper side seam for a given side-waist x.
  function build(sx) {
    const S = [sx, -P.raise];
    const hip = [P.hipW, P.hipY];
    const span = P.hipY + P.raise;
    const s1 = [sx + C.hipCurveStart * (P.hipW - sx), -P.raise + 0.33 * span];
    const s2 = [P.hipW, P.hipY - C.hipCurveVertical * span];
    const side = sampleBezier(S, s1, s2, hip, 24);
    const dTop = unit(sub(s1, S));
    const e = [dTop[1], -dTop[0]]; // waist direction arriving at S, square to side seam
    const Cpt = [0, P.centreDrop];
    const q1 = [0.4 * sx, P.centreDrop];
    const q2 = sub(S, mul(e, 0.35 * sx));
    // dense sample, x monotone
    const dense = sampleBezier(Cpt, q1, q2, S, 400);
    const yAt = (x) => {
      for (let i = 1; i < dense.length; i++) {
        if (dense[i][0] >= x) {
          const a = dense[i - 1], b = dense[i];
          return a[1] + ((x - a[0]) / ((b[0] - a[0]) || 1)) * (b[1] - a[1]);
        }
      }
      return dense[dense.length - 1][1];
    };
    const darts = intakes.map((w, k) => {
      const c = fracs[k] * sx;
      const xl = c - w / 2, xr = c + w / 2;
      const yl = (yAt(xl) + yAt(xr)) / 2; // legs trued to equal length
      return { c, xl, xr, y: yl, intake: w, length: lengths[k] };
    });
    const waist = []; const tags = [];
    const coarse = sampleBezier(Cpt, q1, q2, S, 60);
    // Dart legs are trued to equal length (both leg tops at the same height),
    // so each leg top sits a millimetre or two off the waist curve. Blend the
    // curve into the leg tops over a short distance instead of leaving a step.
    const B = C.dartBlendCm;
    const smooth = (t) => t * t * (3 - 2 * t);
    const blendY = (x, y) => {
      let dy = 0;
      for (const d of darts) {
        if (x <= d.xl && d.xl - x < B) dy += (d.y - yAt(d.xl)) * smooth(1 - (d.xl - x) / B);
        if (x >= d.xr && x - d.xr < B) dy += (d.y - yAt(d.xr)) * smooth(1 - (x - d.xr) / B);
      }
      return y + dy;
    };
    let di = 0;
    for (const p of coarse) {
      while (di < darts.length && p[0] >= darts[di].xl - 0.05) {
        const d = darts[di];
        waist.push([d.xl, d.y]); tags.push({ leg: 'L', dart: di });
        waist.push([d.xr, d.y]); tags.push({ leg: 'R', dart: di });
        di++;
      }
      const inDart = darts.some((d) => p[0] > d.xl - 0.05 && p[0] < d.xr + 0.05);
      if (!inDart && p[0] > 1e-9 && p[0] < sx - 1e-9) { waist.push([p[0], blendY(p[0], p[1])]); tags.push(null); }
      else if (!inDart) { waist.push(p); tags.push(null); }
    }
    let L = polylineLength(waist);
    for (const d of darts) L -= d.intake;
    return { waist, tags, side, darts, finished: L };
  }

  // Solve side-waist x so the finished waist (minus darts) hits the target.
  let a = P.waistTarget + P.dartTotal, fa = build(a).finished - P.waistTarget;
  let b = a - fa, fb = build(b).finished - P.waistTarget;
  for (let i = 0; i < 30 && Math.abs(fb) > 1e-6; i++) {
    const nb = b - fb * (b - a) / ((fb - fa) || 1e-9);
    a = b; fa = fb; b = nb; fb = build(b).finished - P.waistTarget;
  }
  const g = build(b);
  let waist = g.waist.map((p) => p.slice());
  let tags = g.tags.slice();
  let upperSide = g.side.map((p) => p.slice());
  let hemSide = [P.hipW, P.hemY];
  const notes = [];
  const darts = g.darts.map((d, k) => ({
    k, intake: d.intake, length: d.length, pivot: [d.c, P.hipY], closed: false,
    apex: [d.c, d.y + d.length],
  }));

  // Dart transfer into hem (pivot from the hip line below each dart),
  // outermost dart first so each rotation carries the outer geometry with it.
  let hemOpening = 0;
  if (P.transfer > 0) {
    for (let k = darts.length - 1; k >= 0; k--) {
      const d = darts[k];
      const iL = tags.findIndex((t) => t && t.dart === k && t.leg === 'L');
      const iR = tags.findIndex((t) => t && t.dart === k && t.leg === 'R');
      const Lp = waist[iL], Rp = waist[iR];
      const va = sub(Lp, d.pivot), vb = sub(Rp, d.pivot);
      const alpha = Math.atan2(va[0] * vb[1] - va[1] * vb[0], va[0] * vb[0] + va[1] * vb[1]);
      const phi = -P.transfer * alpha; // closes the dart (alpha > 0 for L left of R above pivot)
      const rot = (p) => rotateAbout(p, d.pivot, phi);
      const before = hemSide;
      for (let i = iR; i < waist.length; i++) waist[i] = rot(waist[i]);
      upperSide = upperSide.map(rot);
      hemSide = rot(hemSide);
      hemOpening += dist(before, hemSide);
      for (const o of darts) if (o.k > k) { o.pivot = rot(o.pivot); o.apex = rot(o.apex); }
      if (P.transfer >= 0.999) {
        d.closed = true;
        waist.splice(iR, 1); tags.splice(iR, 1);
        tags[iL] = { kink: true };
      }
    }
  }
  // True the waistline across fully closed darts (replace the kink with a
  // short smooth curve, as a pattern cutter would with a French curve).
  // The curve runs a fixed arc length either side of the kink (interpolated,
  // so the result varies smoothly with the draft parameters).
  const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const isLeg = (t) => !!(t && t.leg);
  for (let i = 1; i < waist.length - 1; i++) {
    if (!(tags[i] && tags[i].kink)) continue;
    const R = C.dartTrueCm;
    let j = i, s = 0, A = null;
    while (j > 0 && !isLeg(tags[j - 1])) {
      const d = dist(waist[j - 1], waist[j]);
      if (d > 0 && s + d >= R) { A = lerp(waist[j], waist[j - 1], (R - s) / d); break; }
      s += d; j--;
    }
    if (!A) A = waist[j];
    let k = i; s = 0; let B = null;
    while (k < waist.length - 1 && !isLeg(tags[k + 1])) {
      const d = dist(waist[k], waist[k + 1]);
      if (d > 0 && s + d >= R) { B = lerp(waist[k], waist[k + 1], (R - s) / d); break; }
      s += d; k++;
    }
    if (!B) B = waist[k];
    if (dist(A, waist[i]) < 1e-6 || dist(B, waist[i]) < 1e-6) { tags[i] = null; continue; }
    const P1 = waist[i];
    const curve = [A];
    for (let q = 1; q < 8; q++) {
      const t = q / 8, u = 1 - t;
      curve.push([u * u * A[0] + 2 * u * t * P1[0] + t * t * B[0], u * u * A[1] + 2 * u * t * P1[1] + t * t * B[1]]);
    }
    curve.push(B);
    const prefix = waist.slice(0, j), suffix = waist.slice(k + 1);
    const tPre = tags.slice(0, j), tSuf = tags.slice(k + 1);
    waist = [...prefix, ...curve, ...suffix];
    tags = [...tPre, ...curve.map(() => null), ...tSuf];
    i = prefix.length + curve.length - 1;
  }
  const hipLine = [[0, P.hipY], ...(P.transfer > 0 ? darts.map((d) => d.pivot.slice()) : []), upperSide[upperSide.length - 1].slice()];
  // Recompute remaining dart geometry from leg points.
  const outDarts = [];
  for (const d of darts) {
    if (d.closed) continue;
    const iL = tags.findIndex((t) => t && t.dart === d.k && t.leg === 'L');
    const iR = tags.findIndex((t) => t && t.dart === d.k && t.leg === 'R');
    const Lp = waist[iL], Rp = waist[iR];
    const m = mid(Lp, Rp);
    const apex = P.transfer > 0 ? add(m, mul(unit(sub(d.pivot, m)), d.length)) : d.apex;
    outDarts.push({ apex, legs: [Lp.slice(), Rp.slice()], lengthCm: d.length, intakeCm: dist(Lp, Rp) });
  }

  // Side seam below hip: keep its length, add flare at the hem.
  const hip = upperSide[upperSide.length - 1];
  const below = P.hemY - P.hipY;
  const target = add(hemSide, [P.sideFlare, 0]);
  const lowDir = unit(sub(target, hip));
  // Leave the hip tangent to the seam above (no corner at the hip line where
  // flare is added) and reach the hem along the new flared line; the curve is
  // scaled so the hip-to-hem seam length stays equal to the straight block.
  const n0 = upperSide.length;
  const tHip = unit(sub(upperSide[n0 - 1], upperSide[n0 - 2]));
  let reach = below, lowerSide = null;
  for (let it = 0; it < 6; it++) {
    const E = add(hip, mul(lowDir, reach));
    const bl = Math.min(DEFAULTS.draft.hipBlendCm, 0.4 * reach);
    const Q = add(hip, mul(lowDir, bl));
    lowerSide = [...sampleBezier(hip, add(hip, mul(tHip, bl / 3)), sub(Q, mul(lowDir, bl / 3)), Q, 12), E];
    const Lc = polylineLength(lowerSide);
    if (Math.abs(Lc - below) < 1e-6) break;
    reach *= below / Lc;
  }
  hemSide = lowerSide[lowerSide.length - 1];
  // Hem: horizontal at the centre, square to the side seam at the side.
  const centreHem = [0, P.hemY];
  const e2 = [-lowDir[1], lowDir[0]]; // points towards the centre, square to side seam
  const hx = hemSide[0];
  const hem = sampleBezier(hemSide, add(hemSide, mul(e2, 0.35 * hx)), [0.45 * hx, P.hemY], centreHem, 30);

  // Assemble the closed stitching outline (clockwise): waist → side → hem → centre.
  const outline = [];
  const segEdge = [];
  for (let i = 0; i < waist.length; i++) { outline.push(waist[i]); segEdge.push('waist'); }
  for (let i = 1; i < upperSide.length; i++) { outline.push(upperSide[i]); segEdge.push('side'); }
  for (let i = 1; i < lowerSide.length; i++) { outline.push(lowerSide[i]); segEdge.push('side'); }
  // segEdge[i] describes segment i → i+1; fix: the last waist point starts the side seam
  segEdge[waist.length - 1] = 'side';
  for (let i = 1; i < hem.length; i++) { outline.push(hem[i]); segEdge.push('hem'); }
  segEdge[outline.length - hem.length] = 'hem'; // segment from hemSide starts the hem
  segEdge[outline.length - 1] = 'centre'; // closing segment centre hem → centre waist
  const dd = dedupe(outline, segEdge);
  return { outline: dd.pts, segEdge: dd.tags, darts: outDarts, hemOpening, notes, hipY: P.hipY, hipLine };
}

function edgeRanges(segEdge) {
  const r = {};
  for (let i = 0; i < segEdge.length; i++) {
    const e = segEdge[i];
    if (!r[e]) r[e] = [i, i + 1];
    else r[e][1] = i + 1;
  }
  // centre is the closing segment: [lastIndex, 0]
  if (r.centre) r.centre = [segEdge.length - 1, 0];
  return r;
}

function translatePiece(piece, dx, dy) {
  const T = (p) => [r4(p[0] + dx), r4(p[1] + dy)];
  piece.outline = piece.outline.map(T);
  piece.cutLine = piece.cutLine.map(T);
  piece.darts = piece.darts.map((d) => ({ ...d, apex: T(d.apex), legs: d.legs.map(T), lengthCm: r4(d.lengthCm), intakeCm: r4(d.intakeCm) }));
  piece.grainline = { from: T(piece.grainline.from), to: T(piece.grainline.to) };
  piece.notches = piece.notches.map(T);
  piece.labels = piece.labels.map((l) => ({ ...l, at: T(l.at) }));
  if (piece.guides) piece.guides = piece.guides.map((g) => ({ ...g, from: T(g.from), to: T(g.to), ...(g.points ? { points: g.points.map(T) } : {}) }));
}

function finalisePiece(piece) {
  const bb = bboxOf(piece.cutLine);
  translatePiece(piece, -bb.x, -bb.y);
  piece.bbox = { x: 0, y: 0, width: r4(bb.width), height: r4(bb.height) };
  return piece;
}

/** Point on the outline at a given y, on the edge nearest the centre (x min) or side (x max). */
function outlineAtY(outline, y, which) {
  const xs = hCrossings(outline, y);
  if (!xs.length) return null;
  return [which === 'min' ? xs[0] : xs[xs.length - 1], y];
}

export function draftSkirt(measurements, style) {
  try {
    const vm = validateMeasurements(measurements);
    if (!vm.ok) return vm;
    const vs = validateStyle(style);
    if (!vs.ok) return vs;
    const st = normalizeStyle(style);
    const m = { waist: measurements.waist, hip: measurements.hip, hipDepth: measurements.hipDepth, skirtLength: measurements.skirtLength };
    if (st.lengthCm == null) st.lengthCm = m.skirtLength;
    if (st.lengthCm < m.hipDepth + LIMITS.minLengthBelowHipCm) {
      return refuse('lengthCm', `Skirt length must be at least ${LIMITS.minLengthBelowHipCm} cm longer than the waist-to-hip depth (${fmt(m.hipDepth)} cm).`);
    }
    const C = DEFAULTS.draft;
    const sil = DEFAULTS.silhouettes[st.silhouette];
    const sideFlare = st.hemFlareCm == null ? sil.hemFlareCm : st.hemFlareCm;
    const notes = [];
    const warnings = [];

    const hipHalf = (m.hip + st.hipEaseCm) / 2;
    const waistHalf = (m.waist + st.waistEaseCm) / 2;
    const suppression = hipHalf - waistHalf;
    const backHip = hipHalf / 2 - C.frontHipExtraCm;
    const frontHip = hipHalf / 2 + C.frontHipExtraCm;
    let backDarts = Math.max(0, suppression * C.backDartShare);
    let frontDarts = Math.max(0, suppression * C.frontDartShare);
    if (backDarts > 0 && backDarts < C.minDartCm) { notes.push(`Back dart would be under ${C.minDartCm} cm, so that shaping is taken out at the side seam instead.`); backDarts = 0; }
    if (frontDarts > 0 && frontDarts < C.minDartCm) { notes.push(`Front dart would be under ${C.minDartCm} cm, so that shaping is taken out at the side seam instead.`); frontDarts = 0; }

    // Side shaping is shared equally by front and back so the two side seams
    // match in shape and length (Aldrich: side-waist point midway between the
    // back and front waist marks). Waist quarters follow from that.
    const sideEach = (suppression - backDarts - frontDarts) / 2;
    const backWaist = backHip - backDarts - sideEach;
    const frontWaist = frontHip - frontDarts - sideEach;
    const common = { hipY: m.hipDepth, hemY: st.lengthCm, raise: C.sideWaistRaiseCm, sideFlare, transfer: sil.dartTransfer };
    const back = makeHalfPiece('back', { ...common, hipW: backHip, waistTarget: backWaist, dartTotal: backDarts, centreDrop: C.cbDropCm });
    const front = makeHalfPiece('front', { ...common, hipW: frontHip, waistTarget: frontWaist, dartTotal: frontDarts, centreDrop: C.cfDropCm });

    const SA = st.seamAllowanceCm, HA = st.hemAllowanceCm;
    const sizeInfo = `W ${fmt(m.waist)} · H ${fmt(m.hip)} · L ${fmt(st.lengthCm)} cm`;
    const pieces = [];

    function skirtPiece(h, id) {
      const isFront = id === 'front';
      const allow = { waist: SA, side: SA, hem: HA, centre: isFront ? 0 : SA };
      const segAllow = h.segEdge.map((e) => allow[e]);
      const cutLine = offsetPolygon(h.outline, segAllow);
      const edges = edgeRanges(h.segEdge);
      const bbO = bboxOf(h.outline);
      const hipPtSide = h.hipLine[h.hipLine.length - 1];
      const notches = [];
      // hip-line notches at side seam (single front, double back)
      if (hipPtSide) {
        if (isFront) notches.push(hipPtSide);
        else { notches.push([hipPtSide[0], hipPtSide[1] - 0.4], [hipPtSide[0], hipPtSide[1] + 0.4]); }
      }
      if (!isFront) {
        notches.push([0, C.cbDropCm + Math.min(C.zipLengthCm, st.lengthCm - 5)]); // zip end on CB
      }
      for (const d of h.darts) notches.push(d.legs[0], d.legs[1]);
      const gx = Math.max(4, (hipPtSide ? hipPtSide[0] : bbO.width) * 0.72);
      const grain = { from: [gx, h.hipY + 2], to: [gx, st.lengthCm - 6] };
      const lx = Math.min(4, bbO.width * 0.15);
      const ly = h.hipY + 4;
      const labels = [
        { text: isFront ? 'SKIRT FRONT' : 'SKIRT BACK', at: [lx, ly], size: 'title' },
        { text: isFront ? 'Cut 1 on fold' : 'Cut 2 (a pair)', at: [lx, ly + 1.2] },
        { text: sizeInfo, at: [lx, ly + 2.1] },
        { text: `${st.silhouette} · seam ${fmt(SA)} cm, hem ${fmt(HA)} cm incl.`, at: [lx, ly + 2.9] },
        { text: isFront ? 'CF — PLACE ON FOLD' : 'CB SEAM — zip above notch', at: [0.6, Math.min(st.lengthCm - 3, h.hipY + 14)], rotate: -90, size: 'small' },
        { text: 'HIP LINE', at: [isFront ? 2.4 : 1, h.hipY - 0.3], size: 'small' },
      ];
      const piece = {
        id, name: isFront ? 'Skirt front' : 'Skirt back',
        cut: isFront ? 'Cut 1 on fold' : 'Cut 2', copies: isFront ? 1 : 2, onFold: isFront,
        outline: h.outline, cutLine, darts: h.darts, grainline: grain, notches, labels,
        guides: [{ kind: 'hip', label: 'Hip line', from: [0, h.hipY], to: hipPtSide, points: h.hipLine }],
        edges, segmentAllowances: segAllow,
        bbox: null,
      };
      if (isFront) piece.guides.push({ kind: 'fold', label: 'Place on fold', from: [0, h.outline[0][1]], to: [0, st.lengthCm] });
      return finalisePiece(piece);
    }

    const frontP = skirtPiece(front, 'front');
    const backP = skirtPiece(back, 'back');

    // Measure what was actually drafted (from the stitching lines).
    const measureWaist = (p) => {
      const [a, b] = p.edges.waist;
      let L = polylineLength(p.outline.slice(a, b + 1));
      for (const d of p.darts) L -= d.intakeCm;
      return L;
    };
    // hip measured along the (trued) hip line; for a straight skirt this is the horizontal width
    const measureHip = (p) => polylineLength(p.guides[0].points);
    const waistFinished = 2 * measureWaist(frontP) + 2 * measureWaist(backP);
    const hipFinished = 2 * measureHip(frontP) + 2 * measureHip(backP);
    const hemLen = (p) => { const [a, b] = p.edges.hem; return polylineLength(p.outline.slice(a, b + 1)); };
    const hemCirc = 2 * hemLen(frontP) + 2 * hemLen(backP);
    pieces.push(frontP, backP);

    if (st.waistband.on) {
      const w = st.waistband.widthCm;
      const bandLen = waistFinished + C.waistbandUnderlapCm;
      const W2 = 2 * w;
      const outline = [[0, 0], [W2, 0], [W2, bandLen], [0, bandLen]];
      const segAllow = [SA, SA, SA, SA];
      const cutLine = offsetPolygon(outline, segAllow);
      const backQ = measureWaist(backP), frontQ = measureWaist(frontP);
      // from the CB end without underlap: CB, side, CF, side, CB, then underlap
      const ys = [0, backQ, backQ + frontQ, backQ + 2 * frontQ, waistFinished];
      const notches = [[0, ys[1]], [0, ys[2]], [0, ys[3]], [W2, ys[1]], [W2, ys[2]], [W2, ys[3]], [0, waistFinished], [W2, waistFinished]];
      const piece = {
        id: 'waistband', name: 'Waistband', cut: 'Cut 1 (interface)', copies: 1, onFold: false,
        outline, cutLine, darts: [], grainline: { from: [w * 0.5, 6], to: [w * 0.5, bandLen - 6] }, notches,
        labels: [
          { text: 'WAISTBAND', at: [w + 0.9, bandLen * 0.55], rotate: -90, size: 'title' },
          { text: `Cut 1 · interface · finished ${fmt(w)} cm wide`, at: [w + 1.8, bandLen * 0.55], rotate: -90 },
          { text: `CB — ${fmt(C.waistbandUnderlapCm)} cm underlap this end`, at: [W2 - 0.6, bandLen - 1], rotate: -90, size: 'small' },
          { text: 'CF', at: [W2 - 0.6, ys[2] - 0.6], rotate: -90, size: 'small' },
        ],
        guides: [{ kind: 'fold', label: 'Fold line', from: [w, 0], to: [w, bandLen] }],
        edges: { end: [0, 1], side: [1, 2] }, segmentAllowances: segAllow, bbox: null,
      };
      pieces.push(finalisePiece(piece));
      notes.push(`Waistband ${fmt(bandLen)} cm long (finished waist ${fmt(waistFinished)} cm + ${fmt(C.waistbandUnderlapCm)} cm underlap at CB), cut double width and folded to a finished ${fmt(w)} cm.`);
    }

    // Notes
    notes.unshift(
      `Close-fitting skirt block (Aldrich method): rectangle ½ hip + ease = ${fmt(hipHalf)} cm, hip line ${fmt(m.hipDepth)} cm below the waist line, side seam placed with the front ${fmt(2 * C.frontHipExtraCm)} cm wider than the back on the hip line.`,
      `Waist suppression per half: ${fmt(suppression)} cm — back darts ${fmt(backDarts)} cm, front dart${frontDarts > C.maxSingleDartCm.front ? 's' : ''} ${fmt(frontDarts)} cm, the remaining ${fmt(Math.max(0, suppression - backDarts - frontDarts))} cm taken out at the side seams.`,
      `Centre back lowered ${fmt(C.cbDropCm)} cm, side waist raised ${fmt(C.sideWaistRaiseCm)} cm; waistline trued square to CB, CF and the side seam.`,
      `CB seam left open ${fmt(C.zipLengthCm)} cm for the zip (notch marks the zip end).`,
    );
    if (sil.dartTransfer > 0) {
      const pct = Math.round(sil.dartTransfer * 100);
      notes.push(`${st.silhouette === 'flared' ? 'Flared' : 'A-line'}: ${pct === 100 ? 'darts fully closed' : `each dart ${pct}% closed`} by pivoting from the hip line below the dart point, which opens the hem (about ${fmt(back.hemOpening)} cm per back piece, ${fmt(front.hemOpening)} cm on the half front). ${pct < 100 ? 'The remaining dart is kept at its original length. ' : ''}Hip size is unchanged.`);
    }
    if (sideFlare > 0) notes.push(`${fmt(sideFlare)} cm flare added at the hem of each side seam; side seam length kept from hip to hem and the hem curved to meet the side seam at a right angle.`);
    notes.push(`Seam allowance ${fmt(SA)} cm (none on the front fold), hem allowance ${fmt(HA)} cm.`);

    // Warnings
    if (st.silhouette === 'straight' && sideFlare < 2 && st.lengthCm > m.hipDepth + C.ventAdviceBelowHipCm) {
      warnings.push(`A straight skirt this long (${fmt(st.lengthCm)} cm) has a hem of only ${fmt(hemCirc)} cm — add a CB vent or kick pleat about ${C.ventLengthCm} cm long for walking ease, or choose a-line.`);
    }
    if (st.hipEaseCm < 2) warnings.push('Hip ease under 2 cm is very close fitting — use a fabric with some stretch or add ease.');
    if (st.waistEaseCm > 4) warnings.push('More than 4 cm waist ease is unusual for a fitted waistband; the waist may stand away from the body.');
    if (suppression <= 0) warnings.push('Hip (with ease) is not larger than waist (with ease): no darts are needed and the side seam runs straight or slightly outward to the waist.');
    if (st.silhouette !== 'straight' && HA > 3) warnings.push(`A ${fmt(HA)} cm hem is deep for a curved ${st.silhouette} hem — 2–2.5 cm will turn up more smoothly.`);

    const draft = {
      measurements: m,
      style: st,
      pieces,
      summary: {
        waistFinishedCm: r2(waistFinished), hipFinishedCm: r2(hipFinished), hemCircumferenceCm: r2(hemCirc),
        lengthCm: st.lengthCm, hipDepthCm: m.hipDepth, hemFlareCm: sideFlare,
        dartsPerPiece: { front: frontP.darts.length, back: backP.darts.length },
      },
      garmentShape: {
        waistCircumference: r2(waistFinished), hipCircumference: r2(hipFinished), hipDepth: m.hipDepth,
        hemCircumference: r2(hemCirc), length: st.lengthCm, silhouette: st.silhouette,
      },
      notes, warnings,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The pattern could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

// ---------------------------------------------------------------------------
// SVG output
// ---------------------------------------------------------------------------

export function escapeXml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
}
const n2 = (v) => String(Math.round(v * 1000) / 1000);
const ptsAttr = (pts) => pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ');

function assertDraft(draft) {
  if (!draft || !Array.isArray(draft.pieces)) throw new TypeError('drafting: expected a draft object from draftSkirt().draft');
}

function arrowHead(tip, from, size) {
  const d = unit(sub(tip, from));
  const nrm = [-d[1], d[0]];
  const base = sub(tip, mul(d, size));
  return [tip, add(base, mul(nrm, size * 0.4)), sub(base, mul(nrm, size * 0.4))];
}

function nearestSegNormal(poly, p) {
  // nearest segment; among (near-)equally near ones prefer the longest, so a
  // notch on a vertex takes the direction of the main edge, not a sliver
  const ds = poly.map((a, i) => pointSegDist(p, a, poly[(i + 1) % poly.length]));
  const best = Math.min(...ds);
  let bi = 0, bl = -1;
  for (let i = 0; i < poly.length; i++) {
    if (ds[i] > best + 0.01) continue;
    const L = dist(poly[i], poly[(i + 1) % poly.length]);
    if (L > bl) { bl = L; bi = i; }
  }
  const d = unit(sub(poly[(bi + 1) % poly.length], poly[bi]));
  return [d[1], -d[0]];
}

function pieceSVG(piece, showSA) {
  const out = [];
  const stroke = '#111';
  if (showSA) out.push(`<polygon points="${ptsAttr(piece.cutLine)}" fill="#fff" stroke="${stroke}" stroke-width="0.04" stroke-dasharray="0.5 0.25"/>`);
  out.push(`<polygon points="${ptsAttr(piece.outline)}" fill="${showSA ? 'none' : '#fff'}" stroke="${stroke}" stroke-width="0.06"/>`);
  for (const g of piece.guides || []) {
    if (g.kind === 'hip') out.push(`<polyline points="${ptsAttr(g.points || [g.from, g.to])}" fill="none" stroke="#666" stroke-width="0.03" stroke-dasharray="0.2 0.2"/>`);
    if (g.kind === 'fold') {
      if (piece.id === 'waistband') {
        out.push(`<line x1="${n2(g.from[0])}" y1="${n2(g.from[1])}" x2="${n2(g.to[0])}" y2="${n2(g.to[1])}" stroke="#666" stroke-width="0.03" stroke-dasharray="0.6 0.2 0.1 0.2"/>`);
      } else {
        // fold bracket: line parallel to the fold with arrows pointing at it
        const x = g.from[0] + 1.6, y0 = g.from[1] + 8, y1 = g.to[1] - 8;
        out.push(`<polyline points="${ptsAttr([[g.from[0] + 0.15, y0], [x, y0], [x, y1], [g.from[0] + 0.15, y1]])}" fill="none" stroke="${stroke}" stroke-width="0.04"/>`);
        out.push(`<polygon points="${ptsAttr(arrowHead([g.from[0] + 0.1, y0], [x, y0], 0.6))}" fill="${stroke}"/>`);
        out.push(`<polygon points="${ptsAttr(arrowHead([g.from[0] + 0.1, y1], [x, y1], 0.6))}" fill="${stroke}"/>`);
      }
    }
  }
  for (const d of piece.darts) {
    out.push(`<polyline points="${ptsAttr([d.legs[0], d.apex, d.legs[1]])}" fill="none" stroke="${stroke}" stroke-width="0.04"/>`);
    const m = mid(d.legs[0], d.legs[1]);
    out.push(`<line x1="${n2(m[0])}" y1="${n2(m[1])}" x2="${n2(d.apex[0])}" y2="${n2(d.apex[1])}" stroke="#888" stroke-width="0.02" stroke-dasharray="0.3 0.2"/>`);
    const hole = add(d.apex, mul(unit(sub(m, d.apex)), 1)); // drill hole 1 cm inside the point
    out.push(`<circle cx="${n2(hole[0])}" cy="${n2(hole[1])}" r="0.15" fill="none" stroke="${stroke}" stroke-width="0.03"/>`);
  }
  const g = piece.grainline;
  out.push(`<line x1="${n2(g.from[0])}" y1="${n2(g.from[1])}" x2="${n2(g.to[0])}" y2="${n2(g.to[1])}" stroke="${stroke}" stroke-width="0.05"/>`);
  out.push(`<polygon points="${ptsAttr(arrowHead(g.from, g.to, 1))}" fill="${stroke}"/>`);
  out.push(`<polygon points="${ptsAttr(arrowHead(g.to, g.from, 1))}" fill="${stroke}"/>`);
  for (const p of piece.notches) {
    const nrm = nearestSegNormal(piece.outline, p);
    const sa = showSA ? distToPolygon(p, piece.cutLine) : 0;
    const a = add(p, mul(nrm, sa)), b = add(p, mul(nrm, sa - 0.6));
    out.push(`<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="${stroke}" stroke-width="0.05"/>`);
  }
  for (const l of piece.labels) {
    const fs = l.size === 'title' ? 0.8 : l.size === 'small' ? 0.4 : 0.5;
    const wt = l.size === 'title' ? ' font-weight="bold"' : '';
    const tr = l.rotate ? ` transform="rotate(${l.rotate} ${n2(l.at[0])} ${n2(l.at[1])})"` : '';
    out.push(`<text x="${n2(l.at[0])}" y="${n2(l.at[1])}" font-size="${fs}"${wt}${tr}>${escapeXml(l.text)}</text>`);
  }
  return out.join('');
}

function testSquare(x, y) {
  return `<g><rect x="${x}" y="${y}" width="5" height="5" fill="none" stroke="#000" stroke-width="0.04"/>` +
    `<line x1="${x}" y1="${y + 2.5}" x2="${x + 5}" y2="${y + 2.5}" stroke="#999" stroke-width="0.02"/>` +
    `<line x1="${x + 2.5}" y1="${y}" x2="${x + 2.5}" y2="${y + 5}" stroke="#999" stroke-width="0.02"/>` +
    `<text x="${x}" y="${y + 5.7}" font-size="0.45">${escapeXml('5 cm — check before cutting')}</text></g>`;
}

/** Layout of the real-size drawing: positions and overall size (cm). */
function drawingLayout(draft) {
  const margin = 1.5, gap = 3, leftCol = 9;
  let x = leftCol, h = 0;
  const pos = [];
  for (const p of draft.pieces) {
    pos.push({ piece: p, x, y: margin });
    x += p.bbox.width + gap;
    h = Math.max(h, p.bbox.height);
  }
  return { pos, width: x - gap + margin, height: Math.max(h + 2 * margin, 20) };
}

function drawingContent(draft, opts = {}) {
  const showSA = opts.showSeamAllowance !== false;
  const L = drawingLayout(draft);
  const parts = [];
  parts.push(`<g font-family="Helvetica, Arial, sans-serif" fill="#111">`);
  parts.push(testSquare(1.5, 1.5));
  const s = draft.summary;
  const info = [
    'Skirt block',
    `${draft.style.silhouette}`,
    `Waist ${fmt(draft.measurements.waist)} / Hip ${fmt(draft.measurements.hip)}`,
    `Finished waist ${fmt(s.waistFinishedCm)}`,
    `Finished hip ${fmt(s.hipFinishedCm)}`,
    `Hem ${fmt(s.hemCircumferenceCm)} · L ${fmt(s.lengthCm)}`,
    showSA ? 'Solid: stitch line' : 'Seam allowance not shown',
    showSA ? 'Dashed: cut line' : '',
  ].filter(Boolean);
  info.forEach((t, i) => parts.push(`<text x="1.5" y="${n2(9 + i * 0.7)}" font-size="${i === 0 ? 0.6 : 0.42}"${i === 0 ? ' font-weight="bold"' : ''}>${escapeXml(t)}</text>`));
  for (const { piece, x, y } of L.pos) {
    parts.push(`<g transform="translate(${n2(x)} ${n2(y)})">${pieceSVG(piece, showSA)}</g>`);
  }
  parts.push('</g>');
  return { content: parts.join(''), width: L.width, height: L.height };
}

export function patternToSVG(draft, opts = {}) {
  assertDraft(draft);
  const { content, width, height } = drawingContent(draft, opts || {});
  const w = n2(width), h = n2(height);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm" viewBox="0 0 ${w} ${h}">` +
    `<title>${escapeXml('Skirt pattern (real size)')}</title><rect x="0" y="0" width="${w}" height="${h}" fill="#fff"/>${content}</svg>`;
}

const rowName = (r) => { let s = ''; r += 1; while (r > 0) { const k = (r - 1) % 26; s = String.fromCharCode(65 + k) + s; r = Math.floor((r - 1) / 26); } return s; };

export function patternToPrintTiles(draft, opts = {}) {
  assertDraft(draft);
  const paperName = (opts && opts.paper) || 'A4';
  const paper = PAPER[paperName];
  if (!paper) return { ok: false, reason: `Paper size must be A4 or Letter.`, field: 'paper', pages: [], rows: 0, cols: 0 };
  const ovIn = opts && opts.overlapCm;
  // overlap clamped to 0–5 cm so a bad value can never stall the tiling
  const ov = isNum(ovIn) ? Math.max(0, Math.min(5, ovIn)) : 1;
  const pw = paper.w - 2 * PAGE_MARGIN, ph = paper.h - 2 * PAGE_MARGIN;
  const stepX = pw - ov, stepY = ph - ov;
  const { content, width, height } = drawingContent(draft, opts);
  const cols = Math.max(1, Math.ceil((width - ov) / stepX - 1e-9));
  const rows = Math.max(1, Math.ceil((height - ov) / stepY - 1e-9));
  // registration layer in drawing coordinates: the same marks appear on both
  // pages that share an overlap strip, so they can be lined up exactly.
  const reg = [];
  const cross = (x, y) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="0.3" fill="none" stroke="#000" stroke-width="0.02"/><line x1="${n2(x - 0.45)}" y1="${n2(y)}" x2="${n2(x + 0.45)}" y2="${n2(y)}" stroke="#000" stroke-width="0.02"/><line x1="${n2(x)}" y1="${n2(y - 0.45)}" x2="${n2(x)}" y2="${n2(y + 0.45)}" stroke="#000" stroke-width="0.02"/>`;
  const totalW = cols * stepX + ov, totalH = rows * stepY + ov;
  for (let c = 1; c < cols; c++) {
    const x = c * stepX + ov / 2;
    for (let r = 0; r < rows; r++) for (const f of [0.25, 0.5, 0.75]) reg.push(cross(x, r * stepY + ov + f * (stepY - ov)));
    reg.push(`<line x1="${n2(c * stepX)}" y1="0" x2="${n2(c * stepX)}" y2="${n2(totalH)}" stroke="#bbb" stroke-width="0.02" stroke-dasharray="0.3 0.3"/>`);
    reg.push(`<line x1="${n2(c * stepX + ov)}" y1="0" x2="${n2(c * stepX + ov)}" y2="${n2(totalH)}" stroke="#bbb" stroke-width="0.02" stroke-dasharray="0.3 0.3"/>`);
  }
  for (let r = 1; r < rows; r++) {
    const y = r * stepY + ov / 2;
    for (let c = 0; c < cols; c++) for (const f of [0.25, 0.5, 0.75]) reg.push(cross(c * stepX + ov + f * (stepX - ov), y));
    reg.push(`<line x1="0" y1="${n2(r * stepY)}" x2="${n2(totalW)}" y2="${n2(r * stepY)}" stroke="#bbb" stroke-width="0.02" stroke-dasharray="0.3 0.3"/>`);
    reg.push(`<line x1="0" y1="${n2(r * stepY + ov)}" x2="${n2(totalW)}" y2="${n2(r * stepY + ov)}" stroke="#bbb" stroke-width="0.02" stroke-dasharray="0.3 0.3"/>`);
  }
  for (let c = 1; c < cols; c++) for (let r = 1; r < rows; r++) reg.push(cross(c * stepX + ov / 2, r * stepY + ov / 2));
  const regLayer = reg.join('');
  const pages = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = `${rowName(r)}${c + 1}`;
      const vx = c * stepX, vy = r * stepY;
      const neighbours = [];
      if (r > 0) neighbours.push(`above ${rowName(r - 1)}${c + 1}`);
      if (c > 0) neighbours.push(`left ${rowName(r)}${c}`);
      const pg = [];
      pg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${paper.w}cm" height="${paper.h}cm" viewBox="0 0 ${paper.w} ${paper.h}">`);
      pg.push(`<title>${escapeXml(`Page ${id} of ${rows}×${cols}`)}</title>`);
      pg.push(`<rect x="0" y="0" width="${paper.w}" height="${paper.h}" fill="#fff"/>`);
      pg.push(`<svg x="${PAGE_MARGIN}" y="${PAGE_MARGIN}" width="${n2(pw)}" height="${n2(ph)}" viewBox="${n2(vx)} ${n2(vy)} ${n2(pw)} ${n2(ph)}" overflow="hidden">${content}${regLayer}</svg>`);
      // printable-area corner marks
      const m = PAGE_MARGIN, X1 = m + pw, Y1 = m + ph, k = 0.6;
      pg.push(`<path d="M${m} ${m + k}V${m}H${m + k}M${n2(X1 - k)} ${m}H${n2(X1)}V${m + k}M${n2(X1)} ${n2(Y1 - k)}V${n2(Y1)}H${n2(X1 - k)}M${m + k} ${n2(Y1)}H${m}V${n2(Y1 - k)}" fill="none" stroke="#000" stroke-width="0.03"/>`);
      const lab = `${id}  (row ${rowName(r)}, column ${c + 1} — ${rows}×${cols} pages, ${fmt(ov)} cm overlap)${neighbours.length ? ' · overlap onto ' + neighbours.join(', ') : ''}`;
      pg.push(`<text x="${m}" y="${n2(m - 0.3)}" font-family="Helvetica, Arial, sans-serif" font-size="0.35" fill="#000">${escapeXml(lab)}</text>`);
      pg.push(`<g font-family="Helvetica, Arial, sans-serif"><rect x="${n2(X1 - 2.6)}" y="${n2(Y1 - 1.5)}" width="2.4" height="1.3" fill="#fff" stroke="#000" stroke-width="0.03"/><text x="${n2(X1 - 1.4)}" y="${n2(Y1 - 0.5)}" font-size="0.9" font-weight="bold" text-anchor="middle">${escapeXml(id)}</text></g>`);
      pg.push('</svg>');
      pages.push({ row: r, col: c, id, svg: pg.join('') });
    }
  }
  return { ok: true, pages, rows, cols, paper: paperName, overlapCm: ov };
}

// ---------------------------------------------------------------------------
// Fabric estimate
// ---------------------------------------------------------------------------

function transformCut(piece, { rotated = false, flipped = false, opened = false } = {}) {
  const w = piece.bbox.width, h = piece.bbox.height;
  let pts = piece.cutLine.map((p) => p.slice());
  // inner holes (garments/common.js makePiece holes): their cut lines, moved the same way.
  // They are returned apart (holes) so packing treats a piece as solid; only drawings use them.
  let holes = (piece.holes || []).map((hl) => hl.cutLine.map((p) => p.slice()));
  if (opened) {
    // mirror across the fold (x = 0): full piece spans [0, 2w]
    const right = pts.map(([x, y]) => [w + x, y]);
    const left = pts.map(([x, y]) => [w - x, y]);
    const out = { polys: [right, left], width: 2 * w, height: h };
    if (holes.length) out.holes = [...holes.map((q) => q.map(([x, y]) => [w + x, y])), ...holes.map((q) => q.map(([x, y]) => [w - x, y]))];
    return out;
  }
  if (flipped) { pts = pts.map(([x, y]) => [w - x, y]); holes = holes.map((q) => q.map(([x, y]) => [w - x, y])); }
  if (rotated) { pts = pts.map(([x, y]) => [w - x, h - y]); holes = holes.map((q) => q.map(([x, y]) => [w - x, h - y])); }
  const out = { polys: [pts], width: w, height: h };
  if (holes.length) out.holes = holes;
  return out;
}

function profile(polys, height, step) {
  const n = Math.ceil(height / step) + 1;
  const left = new Array(n).fill(Infinity), right = new Array(n).fill(-Infinity);
  for (const poly of polys) {
    for (let i = 0; i < n; i++) {
      for (const f of [0, 0.5, 1]) {
        const y = Math.min(height, (i + f) * step);
        const xs = hCrossings(poly, y);
        if (xs.length) { left[i] = Math.min(left[i], xs[0]); right[i] = Math.max(right[i], xs[xs.length - 1]); }
      }
    }
    for (const [x, y] of poly) {
      const i = Math.min(n - 1, Math.max(0, Math.floor(y / step)));
      left[i] = Math.min(left[i], x); right[i] = Math.max(right[i], x);
    }
  }
  return { left, right };
}

function makeShapes(draft, folded, directional, side2 = false) {
  // Each shape = one placement on the fabric.
  const shapes = [];
  for (const p of draft.pieces) {
    if (p.cutSingle) {
      // a one-sided piece: laid once, right side up (face down in the side-2 lay), never folded
      shapes.push({ pieceId: p.id, piece: p, flipped: side2, copies: 1, orients: directional ? [false] : [false, true] });
    } else if (folded) {
      const orients = p.onFold || directional ? [false] : [false, true];
      shapes.push({ pieceId: p.id, piece: p, foldOnly: p.onFold, copies: p.onFold ? 1 : 2, orients });
    } else {
      if (p.onFold) shapes.push({ pieceId: p.id, piece: p, opened: true, copies: 1, orients: directional ? [false] : [false, true] });
      else {
        for (let k = 0; k < p.copies; k++) {
          shapes.push({ pieceId: p.id, piece: p, flipped: k % 2 === 1, copies: 1, orients: directional ? [false] : [false, true] });
        }
      }
    }
  }
  for (const s of shapes) {
    s.variants = s.orients.map((rotated) => {
      const t = transformCut(s.piece, { rotated, flipped: s.flipped, opened: s.opened });
      return { rotated, ...t, prof: profile(t.polys, t.height, DEFAULTS.fabric.profileStepCm) };
    });
  }
  return shapes;
}

function nestOffset(A, B) {
  // smallest x offset of B (top-aligned) to the right of A without overlap
  const nb = Math.min(A.prof.left.length, B.prof.left.length);
  let off = -Infinity;
  for (let i = 0; i < nb; i++) {
    if (A.prof.right[i] === -Infinity || B.prof.left[i] === Infinity) continue;
    off = Math.max(off, A.prof.right[i] - B.prof.left[i]);
  }
  if (off === -Infinity) off = A.width;
  return Math.max(0, off + DEFAULTS.fabric.nestGapCm);
}

/** Group shapes into units (single or nested pairs). */
function buildUnits(shapes, allowNest) {
  const units = [];
  const used = new Set();
  const order = shapes.map((s, i) => i).sort((a, b) => (shapes[b].foldOnly ? 1 : 0) - (shapes[a].foldOnly ? 1 : 0));
  for (const i of order) {
    if (used.has(i)) continue;
    used.add(i);
    const A = shapes[i];
    const va = A.variants[0];
    let best = null;
    if (allowNest) {
      for (let j = 0; j < shapes.length; j++) {
        if (used.has(j) || shapes[j].foldOnly) continue;
        for (const vb of shapes[j].variants) {
          if (Math.abs(vb.height - va.height) > 0.15 * Math.max(vb.height, va.height)) continue;
          const off = nestOffset(va, vb);
          const w = Math.max(va.width, off + vb.width);
          const saving = va.width + vb.width - w;
          if (saving > 1 && (!best || saving > best.saving)) best = { j, vb, off, w, saving };
        }
      }
    }
    if (best) {
      used.add(best.j);
      units.push({ foldOnly: !!A.foldOnly, width: best.w, height: Math.max(va.height, best.vb.height),
        members: [{ shape: A, v: va, dx: 0 }, { shape: shapes[best.j], v: best.vb, dx: best.off }] });
    } else {
      // single: choose orientation (bbox identical, prefer unrotated)
      units.push({ foldOnly: !!A.foldOnly, width: va.width, height: va.height, members: [{ shape: A, v: va, dx: 0 }] });
    }
  }
  return units;
}

function skyline(units, W) {
  const gap = DEFAULTS.fabric.pieceGapCm;
  let sky = [{ x: 0, w: W, y: 0 }];
  const placed = [];
  const sorted = units.slice().sort((a, b) => (b.foldOnly - a.foldOnly) || (b.height - a.height) || (b.width - a.width));
  for (const u of sorted) {
    if (u.width > W + 1e-9) return null;
    const cands = u.foldOnly ? [0] : sky.map((s) => s.x);
    let best = null;
    for (const x of cands) {
      if (x + u.width > W + 1e-9) continue;
      let y = 0;
      for (const s of sky) if (s.x < x + u.width - 1e-9 && s.x + s.w > x + 1e-9) y = Math.max(y, s.y);
      if (!best || y < best.y - 1e-9 || (Math.abs(y - best.y) < 1e-9 && x < best.x)) best = { x, y };
    }
    if (!best) return null;
    placed.push({ unit: u, x: best.x, y: best.y });
    // update skyline
    const x0 = best.x, x1 = best.x + u.width, top = best.y + u.height + gap;
    const ns = [];
    for (const s of sky) {
      const sx1 = s.x + s.w;
      if (sx1 <= x0 + 1e-9 || s.x >= x1 - 1e-9) { ns.push(s); continue; }
      if (s.x < x0) ns.push({ x: s.x, w: x0 - s.x, y: s.y });
      if (sx1 > x1) ns.push({ x: x1, w: sx1 - x1, y: s.y });
    }
    ns.push({ x: x0, w: x1 - x0, y: top });
    ns.sort((a, b) => a.x - b.x);
    sky = [];
    for (const s of ns) {
      const last = sky[sky.length - 1];
      if (last && Math.abs(last.y - s.y) < 1e-9 && Math.abs(last.x + last.w - s.x) < 1e-9) last.w += s.w; else sky.push({ ...s });
    }
  }
  const length = placed.reduce((mx, p) => Math.max(mx, p.y + p.unit.height), 0);
  return { placed, length };
}

function bestLayout(draft, usable, folded, directional, side2 = false) {
  const step = DEFAULTS.fabric.widthStepCm;
  const Wq = Math.floor(usable / step + 1e-9) * step;
  const candidates = [];
  const nestOpts = directional ? [false, true] : [false, true];
  const shapesD = makeShapes(draft, folded, true, side2);
  const shapesN = directional ? null : makeShapes(draft, folded, false, side2);
  for (const nest of nestOpts) {
    candidates.push(buildUnits(shapesD, nest));
    if (shapesN) candidates.push(buildUnits(shapesN, nest));
  }
  let best = null;
  for (const units of candidates) {
    const minW = Math.max(...units.map((u) => u.width));
    if (minW > Wq + 1e-9) continue;
    // min over all narrower widths too => wider fabric is never worse
    for (let k = Math.round(Wq / step); k * step >= minW - 1e-9; k--) {
      const r = skyline(units, k * step);
      if (r && (!best || r.length < best.length - 1e-9)) best = r;
    }
  }
  return best;
}

export function estimateFabric(draft, opts = {}) {
  try {
    assertDraft(draft);
  } catch (e) {
    return refuse('draft', 'There is no pattern to lay out yet — draft the skirt first.');
  }
  const o = opts && typeof opts === 'object' ? opts : {};
  const fw = o.fabricWidthCm;
  const r = checkRange(fw, LIMITS.fabricWidthCm, 'fabricWidthCm', 'Fabric width');
  if (r) return r;
  if (o.directional !== undefined && typeof o.directional !== 'boolean') return refuse('directional', 'Directional (nap / one-way print) must be true or false.');
  const directional = !!o.directional;
  if (o.face !== undefined && o.face !== 'side1' && o.face !== 'side2') return refuse('face', "Face must be 'side1' or 'side2'.");
  const side2 = o.face === 'side2';
  const notes = [];
  // a one-sided (cut-single) piece is never cut through a folded lay: it would give a mirrored spare
  const anyFold = draft.pieces.some((p) => p.onFold) && !draft.pieces.some((p) => p.cutSingle);
  let folded = anyFold;
  let usable = folded ? fw / 2 : fw;
  let layout = folded ? bestLayout(draft, usable, true, directional, side2) : null;
  if (folded && !layout) {
    const wide = draft.pieces.filter((p) => p.bbox.width > fw / 2 + 1e-9).map((p) => p.name.toLowerCase());
    notes.push(`${wide.length ? wide.join(' and ') : 'The pieces'} will not fit on fabric folded to ${fmt(fw / 2)} cm, so this is a single-layer (open) layout: cut the front as a whole piece (open the pattern out at the fold) and cut each 'Cut 2' piece twice, turning the pattern over for the second.`);
    folded = false; usable = fw;
  }
  if (folded && layout) {
    // A single-layer (open) lay can beat the folded one on narrow fabric;
    // taking the shorter also guarantees wider fabric never needs more.
    const open = bestLayout(draft, fw, false, directional, side2);
    if (open && open.length < layout.length - 1e-6) {
      notes.push(`A single-layer (open) layout is shorter on ${fmt(fw)} cm fabric than cutting on the fold, so it is used here: open the front pattern out at the fold line and cut each 'Cut 2' piece twice, turning the pattern over for the second.`);
      folded = false; usable = fw; layout = open;
    }
  }
  if (!folded && !layout) layout = bestLayout(draft, usable, false, directional, side2);
  if (!layout) {
    const widest = draft.pieces.map((p) => ({ p, w: p.onFold ? 2 * p.bbox.width : p.bbox.width })).sort((a, b) => b.w - a.w)[0];
    return refuse('fabricWidthCm', `The ${widest.p.name.toLowerCase()} is ${fmt(widest.w)} cm wide, wider than your ${fmt(fw)} cm fabric. Choose a wider fabric or add a seam to the piece.`);
  }
  const out = [];
  for (const pl of layout.placed) {
    for (const m of pl.unit.members) {
      out.push({
        pieceId: m.shape.pieceId, x: r4(pl.x + m.dx), y: r4(pl.y), rotated: !!m.v.rotated, copies: m.shape.copies,
        width: r4(m.v.width), height: r4(m.v.height), opened: !!m.shape.opened, flipped: !!m.shape.flipped,
      });
    }
  }
  const lengthCm = r4(layout.length);
  const allowance = DEFAULTS.fabric.straighteningAllowanceCm;
  const recommendedMetres = Math.round((Math.ceil(lengthCm / 10 - 1e-9) / 10 + allowance / 100) * 10) / 10;
  if (folded) {
    notes.unshift(`Fabric folded lengthwise, selvedge to selvedge (${fmt(usable)} cm folded width). The front goes against the fold; 'Cut 2' pieces are cut through both layers at once.`);
    const singles = draft.pieces.filter((p) => !p.onFold && p.copies === 1);
    for (const p of singles) notes.push(`The ${p.name.toLowerCase()} is cut through both layers, giving a spare — use one, or cut it from a single layer.`);
  }
  notes.push(`All grainlines run parallel to the selvedge.${directional ? ' Directional fabric: every piece points the same way (no turning).' : ' Pieces may be turned head-to-tail to save fabric (non-directional fabric only).'}`);
  notes.push(`Layout length ${fmt(lengthCm)} cm, rounded up to the next 10 cm plus ${allowance} cm for straightening the grain and shrinkage.`);
  return { ok: true, lengthCm, recommendedMetres, foldedWidthCm: r4(usable), folded, fabricWidthCm: fw, directional, layout: out, notes };
}

const PIECE_FILL = { front: '#cfe3f5', back: '#f6d6c8', waistband: '#d9ecd0' };

export function layoutToSVG(draft, fabricResult) {
  assertDraft(draft);
  if (!fabricResult || !fabricResult.ok) {
    const msg = fabricResult && fabricResult.reason ? fabricResult.reason : 'No layout available.';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="80" viewBox="0 0 600 80"><text x="10" y="40" font-family="Helvetica, Arial, sans-serif" font-size="14">${escapeXml(msg)}</text></svg>`;
  }
  const U = fabricResult.foldedWidthCm, Lc = Math.max(fabricResult.lengthCm, 10);
  const padL = 6, padT = 8, padB = 10, padR = 6;
  const W = Lc + padL + padR, H = U + padT + padB;
  const scale = Math.min(6, 900 / W);
  const tx = (fx, fy) => [padL + fy, padT + (U - fx)]; // fabric (across, along) -> diagram
  const byId = Object.fromEntries(draft.pieces.map((p) => [p.id, p]));
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(W * scale)}" height="${Math.round(H * scale)}" viewBox="0 0 ${n2(W)} ${n2(H)}" font-family="Helvetica, Arial, sans-serif">`);
  parts.push(`<title>${escapeXml('Cutting layout (not to scale)')}</title>`);
  parts.push(`<rect x="0" y="0" width="${n2(W)}" height="${n2(H)}" fill="#fff"/>`);
  parts.push(`<rect x="${padL}" y="${padT}" width="${n2(Lc)}" height="${n2(U)}" fill="#f7f4ee" stroke="#555" stroke-width="0.25"/>`);
  // edges
  const fs = 2.2;
  if (fabricResult.folded) {
    parts.push(`<line x1="${padL}" y1="${n2(padT + U)}" x2="${n2(padL + Lc)}" y2="${n2(padT + U)}" stroke="#000" stroke-width="0.5" stroke-dasharray="2 1"/>`);
    parts.push(`<text x="${padL}" y="${n2(padT + U + 3)}" font-size="${fs}">FOLD</text>`);
    parts.push(`<text x="${padL}" y="${n2(padT - 1.5)}" font-size="${fs}">SELVEDGES</text>`);
  } else {
    parts.push(`<text x="${padL}" y="${n2(padT + U + 3)}" font-size="${fs}">SELVEDGE (single layer, right side up)</text>`);
    parts.push(`<text x="${padL}" y="${n2(padT - 1.5)}" font-size="${fs}">SELVEDGE</text>`);
  }
  // metre ticks
  for (let d = 0; d <= Lc + 1e-9; d += 10) {
    const x = padL + d;
    parts.push(`<line x1="${n2(x)}" y1="${n2(padT + U + 4)}" x2="${n2(x)}" y2="${n2(padT + U + (d % 50 === 0 ? 6 : 5))}" stroke="#555" stroke-width="0.2"/>`);
    if (d % 50 === 0) parts.push(`<text x="${n2(x)}" y="${n2(padT + U + 8.5)}" font-size="1.8" text-anchor="middle">${escapeXml(d === 0 ? '0' : fmt(d / 100, 2) + ' m')}</text>`);
  }
  parts.push(`<text x="${n2(padL + Lc)}" y="${n2(padT - 1.5)}" font-size="${fs}" text-anchor="end">${escapeXml(`${fmt(fabricResult.fabricWidthCm)} cm fabric · lay ${fmt(fabricResult.lengthCm)} cm · buy ${fmt(fabricResult.recommendedMetres)} m`)}</text>`);
  for (const pl of fabricResult.layout) {
    const p = byId[pl.pieceId];
    if (!p) continue;
    const t = transformCut(p, { rotated: pl.rotated, flipped: pl.flipped, opened: pl.opened });
    const fill = PIECE_FILL[p.id] || '#e5e5e5';
    for (const poly of t.polys) {
      const pts = poly.map(([x, y]) => tx(pl.x + x, pl.y + y));
      parts.push(`<polygon points="${ptsAttr(pts)}" fill="${fill}" stroke="#333" stroke-width="0.25"/>`);
    }
    for (const poly of t.holes || []) {
      const pts = poly.map(([x, y]) => tx(pl.x + x, pl.y + y));
      parts.push(`<polygon points="${ptsAttr(pts)}" fill="#f7f4ee" stroke="#333" stroke-width="0.15"/>`);
    }
    if (pl.opened) {
      const a = tx(pl.x + p.bbox.width, pl.y), b = tx(pl.x + p.bbox.width, pl.y + p.bbox.height);
      parts.push(`<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="#333" stroke-width="0.15" stroke-dasharray="1 0.6"/>`);
    }
    const c = tx(pl.x + t.width / 2, pl.y + t.height / 2);
    const spare = pl.copies > p.copies ? ' (1 spare)' : '';
    // The label stays inside its piece: the name on one line and how it is laid on the
    // next, sized to the piece, and turned to run along a piece that is taller than wide.
    const lines = [`${p.name}${pl.copies > 1 ? ' ×' + pl.copies : ''}${spare}`,
      [p.cutSingle ? 'cut 1' : '', pl.rotated ? '(turned)' : '', pl.flipped ? '(pattern face down)' : ''].filter(Boolean).join(' ')].filter(Boolean);
    const dx = t.height, dy = t.width; // the piece's extent across the diagram (x) and down it (y)
    const vertical = dy > dx * 1.3;
    const room = (vertical ? dy * 0.7 : dx) * 0.9, across = (vertical ? dx : dy) * 0.8;
    const longest = Math.max(...lines.map((l) => l.length));
    const fsz = Math.max(0.7, Math.min(2.2, room / (0.56 * longest), across / (lines.length * 1.25 + 1.6)));
    // grain arrow along fabric length, under the label
    const gy = vertical ? c[1] + dy * 0.4 : c[1] + (lines.length * fsz * 1.2) / 2 + 0.9;
    const ga = Math.min(12, t.height * 0.3);
    const g0 = [c[0] - ga, gy], g1 = [c[0] + ga, gy];
    parts.push(`<line x1="${n2(g0[0])}" y1="${n2(g0[1])}" x2="${n2(g1[0])}" y2="${n2(g1[1])}" stroke="#333" stroke-width="0.25"/>`);
    parts.push(`<polygon points="${ptsAttr(arrowHead(g1, g0, 1.5))}" fill="#333"/><polygon points="${ptsAttr(arrowHead(g0, g1, 1.5))}" fill="#333"/>`);
    const lx = c[0];
    const y0 = c[1] - ((lines.length - 1) * fsz * 1.2) / 2 + (vertical ? fsz * 0.35 : -fsz * 0.2);
    const rot = vertical ? ` transform="rotate(-90 ${n2(lx)} ${n2(c[1])})"` : '';
    const spans = lines.map((l, k) => `<tspan x="${n2(lx)}" y="${n2(y0 + k * fsz * 1.2)}">${escapeXml(l)}</tspan>`).join('');
    parts.push(`<text font-size="${n2(fsz)}" text-anchor="middle"${rot}>${spans}</text>`);
  }
  parts.push('</svg>');
  return parts.join('');
}

// ---------------------------------------------------------------------------
// Internals shared with the garment modules (studio/js/garments/). Read-only;
// the skirt-base module reuses the tested half-piece construction above.
// ---------------------------------------------------------------------------
export const _internals = Object.freeze({
  makeHalfPiece, offsetPolygon, edgeRanges, bboxOf, hCrossings, polylineLength,
  sampleBezier, dedupe, signedArea, transformCut, PAPER, PAGE_MARGIN,
});
