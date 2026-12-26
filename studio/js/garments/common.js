// garments/common.js — shared helpers for the SZUGAR garment modules:
// input checking (body, fit band / made to measure, allowances, options),
// geometry, reversible piece construction, waistband + adjuster tabs, real-size
// SVG, tiled home printing, two-face fabric estimate and leftovers.
//
// Pure ES module: no DOM. Runs in the browser and in Node. Units: centimetres.
// Pattern coordinates: x to the right, y downward; each finished piece is moved
// so its cutting-line bounding box starts at (0, 0) (same as drafting.js).
//
// Piece shape (drafting.js piece + extras):
//   {id, name, cut, copies, onFold, fabric:'both', outline, cutLine, darts,
//    grainline, notches, labels, guides, marks, edges, edgeRuns, edgeTags,
//    segmentAllowances, bbox}
//   edges: {name: [start, end]} — every edge name is one contiguous run of
//   outline segments (makePiece refuses repeats), as in drafting.js.
//   copies = per fabric (every module is cut once in the side-1 print fabric
//   and once in the side-2 plain fabric, then bagged out: seams enclosed).
//   marks: [{type:'button'|'buttonhole'|'tab'|'eyelet'|'slit'|'position'|'snap'|'zip', at:[x,y], angle?, label?}]
//   ('position': where the back band's end sits at a waist-tab setting.)
//
// Shared drafting API for designed pieces (published 6 Dec for the bodice, sleeve and
// lower drafters). Every key below is added to a piece only when it is used, so a piece
// drafted without them is byte for byte what it was before.
//   makePiece({..., cutSingle: true})
//       A one-sided piece (an asymmetric front, a one-sided sleeve, a wrap skirt): cut 1
//       in each fabric, never a pair, never on a fold. piece.cutSingle = true and
//       piece.cut = SINGLE_CUT_TEXT ("Cut 1 in each fabric (right sides together)"): the
//       two fabrics are cut together, right sides facing, so the side-2 layer comes out as
//       the mirror image that bags out onto side 1. estimateFabric lays such a piece once,
//       right side up (face down in the side-2 lay, opts.face 'side2'), and never on a
//       folded lay; layoutToSVG labels it "cut 1".
//   makePiece({..., holes: [{outline, allowCm?, label?}]})
//       Inner holes (cut-outs, keyholes): outline = the stitching line of the hole. The cut
//       line is drawn allowCm (default 1 cm) inside the hole; the two layers are stitched
//       round it before bagging, clipped and turned through. piece.holes = [{outline,
//       cutLine, label?}]. patternToSVG and the print tiles draw them (the cut-away part
//       shaded), layoutToSVG shows them, labels keep clear of them (labels.js).
//   makePiece({..., faceSwap: 'note'})
//       A panel cut the other way round (a princess panel that shows side 2 outside): its
//       outer layer comes from the side-2 fabric and its inner layer from the side-1 print.
//       Each fabric still gets one of it, so estimateFabric's totals are unchanged; it adds
//       a note naming the panel (piece.faceSwap = the note, or a plain default).
//   makePiece({..., pleats: [{x, intakeCm, edges: ['waist', 'join']}]})
//       Pleat intake let into a piece: finishedEdgeLength() subtracts it on the named edges,
//       so an edge "with the pleats closed" can be checked against its target.
//   mirrorOutline(outline, segEdge)   the same outline mirrored about x = 0, tags kept.
//   cutText(copies, onFold, single)   the cutting words ('Cut 1 in each fabric (right sides together)').

import { _internals as D, estimateFabric as estimateFabricD, layoutToSVG as layoutToSVGD, escapeXml } from '../drafting.js';
import * as S from '../standard.js';
import { geom as UG } from './sleeve.js';
import { textWidthCm, fitLabel, tidyLabels, guideLabelPlace } from './labels.js';

export { textWidthCm, fitLabel, tidyLabels };

export { escapeXml, S as standard };

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const COMMON_DEFAULTS = Object.freeze({
  allowances: Object.freeze({ seamAllowanceCm: 1.5, hemAllowanceCm: 3 }),
  waistband: Object.freeze({
    widthCm: 3.5,          // finished waistband width (tabs + buttons need > 3 cm) // check
    underlapCm: 3,         // CB underlap for the waistband button
    cbButtonInsetCm: 1.5,  // CB button / buttonhole centre from the band end
  }),
  // Each tab carries 3 buttonholes 2.5 cm apart (the standard's 3 positions) and
  // buttons onto ONE link button on the front band, so no unused button ever sits
  // under the lapped band or the tab (a belt, not a row of buttons).
  tab: Object.freeze({
    widthCm: 3,            // finished tab width
    seamInCm: 1.5,         // tab length caught in the back band's side end, between its two layers
    nearestHoleCm: 2.5,    // back band end -> nearest buttonhole centre (used at full take-in)
    pastHoleCm: 1.5,       // farthest buttonhole centre -> start of the point
    pointCm: 1.5,          // pointed end
  }),
  // Side vents: the waist tabs lap the back over the front by up to 5 cm per side
  // at the waist, fading to nothing at the vent foot. A deep vent spreads that
  // wedge like a long side dart (5 cm over 16–18 cm ≈ Aldrich's 3 cm over 10 cm)
  // instead of a short beak; the foot stays above the hip line.
  vent: Object.freeze({
    depthCm: 18,           // side vent below the waist (at most) // check
    minDepthCm: 6,
    minAboveHipCm: 3,      // vent foot at least this far above the hip line
    lapCm: 3,              // front lap beyond the side seam at the waist (half at the vent foot)
    pullOnEaseCm: 2,       // girth at the vent foot must pass the body hip by this to drop the CB zip
  }),
  fabric: Object.freeze({
    widthCm: 140,          // default fabric width
    leftoverCellCm: 1,     // grid size for finding the largest unused rectangle
  }),
  // Zero-waste charity makes for leftovers, honestly sized (cutting sizes incl. seams).
  // A single rectangle `one` makes it; or two rectangles of `pair` (folded lay = 2
  // layers); pair null = needs the single rectangle. `size` = the finished make.
  charity: Object.freeze([
    // 40 × 90 body folded at the base + two 8 × 60 straps cut beside it (56 = 40 + 2 × 8)
    { id: 'tote', name: 'an unlined tote bag with two straps', size: 'about 37 × 42 cm', one: [56, 90], pair: null, why: 'carries a weekly shop' },
    { id: 'fruit-bag', name: 'a drawstring fruit and veg bag', size: 'about 27 × 33 cm', one: [30, 70], pair: [30, 35], why: 'replaces plastic produce bags' },
    { id: 'purse', name: 'a small zip purse', size: 'about 13 × 16 cm', one: [16, 36], pair: [16, 18], why: 'holds coins and cards' },
    { id: 'scrunchie', name: 'a scrunchie', size: 'about 12 cm across', one: [10, 50], pair: [10, 25], why: 'makes a quick gift' },
  ]),
});

export const BODY_LIMITS = Object.freeze({
  bust: [60, 180], waist: [45, 165], hip: [65, 180], height: [130, 210], hipDepth: [12, 32],
  bodyRise: [18, 42], thigh: [35, 110], skirtLength: [35, 120], waistToFloor: [80, 135],
  upperArm: [18, 60], armLength: [40, 80], backLength: [32, 55], neck: [28, 55], shoulder: [9, 18],
});

const BODY_LABELS = {
  bust: 'Bust', waist: 'Waist', hip: 'Hip', height: 'Height', hipDepth: 'Waist-to-hip depth',
  bodyRise: 'Body rise (crotch depth)', thigh: 'Thigh', skirtLength: 'Skirt length', waistToFloor: 'Waist to floor',
  upperArm: 'Upper arm', armLength: 'Arm length', backLength: 'Back length', neck: 'Neck', shoulder: 'Shoulder',
};

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
export const fmt = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);
export const r1 = (n) => Math.round(n * 10) / 10;
export const r2 = (n) => Math.round(n * 100) / 100;
export const r4 = (n) => Math.round(n * 10000) / 10000;
export function refuse(field, reason) { return { ok: false, reason, field }; }

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const len = (a) => Math.hypot(a[0], a[1]);
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const lerpPt = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const perpCW = (d) => [-d[1], d[0]]; // rotate +90° on screen (y down): right -> down
export const { sampleBezier, polylineLength, bboxOf, hCrossings, signedArea, offsetPolygon } = D;

export function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
export function rotateAbout(p, c, ang) {
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
}
export function polygonArea(pts) { return Math.abs(signedArea(pts)); }
/** Point at arc length s along a polyline (clamped), with the local direction. */
export function pointAtLength(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (acc + d >= s || i === pts.length - 1) {
      const t = d ? Math.max(0, Math.min(1, (s - acc) / d)) : 0;
      return { pt: lerpPt(pts[i - 1], pts[i], t), dir: unit(sub(pts[i], pts[i - 1])), index: i };
    }
    acc += d;
  }
  return { pt: pts[0].slice(), dir: [1, 0], index: 1 };
}
/** Sub-polyline between arc lengths s0 < s1. */
export function slicePolyline(pts, s0, s1) {
  const out = [];
  let acc = 0;
  out.push(pointAtLength(pts, s0).pt);
  for (let i = 1; i < pts.length; i++) {
    acc += dist(pts[i - 1], pts[i]);
    if (acc > s0 + 1e-9 && acc < s1 - 1e-9) out.push(pts[i].slice());
  }
  out.push(pointAtLength(pts, s1).pt);
  return out;
}
/** Arc of radius r about c, angles in radians (screen coords), n segments. */
export function arcPoints(c, r, a0, a1, n) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); out.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); }
  return out;
}
/** Secant / bisection root finder for a monotone-ish f on [a, b] (f(a), f(b) of opposite sign preferred). */
export function solve(f, a, b, tol = 1e-7, maxIt = 60) {
  let fa = f(a), fb = f(b);
  if (fa * fb > 0) { // fall back to secant from the two guesses
    for (let i = 0; i < maxIt && Math.abs(fb) > tol; i++) {
      const nb = b - fb * (b - a) / ((fb - fa) || 1e-12);
      a = b; fa = fb; b = nb; fb = f(b);
    }
    return b;
  }
  for (let i = 0; i < maxIt; i++) {
    const m = fa !== fb ? b - fb * (b - a) / (fb - fa) : (a + b) / 2;
    const x = (m > Math.min(a, b) && m < Math.max(a, b)) ? m : (a + b) / 2;
    const fx = f(x);
    if (Math.abs(fx) < tol) return x;
    if (fa * fx < 0) { b = x; fb = fx; } else { a = x; fa = fx; }
    if (Math.abs(b - a) < 1e-12) return x;
  }
  return (a + b) / 2;
}

// ---------------------------------------------------------------------------
// Input checking
// ---------------------------------------------------------------------------

export function normaliseAllowances(a) {
  const d = COMMON_DEFAULTS.allowances;
  if (a != null && typeof a !== 'object') return refuse('allowances', 'Allowances are not in the expected form.');
  const o = a || {};
  const sa = o.seamAllowanceCm === undefined ? d.seamAllowanceCm : o.seamAllowanceCm;
  const ha = o.hemAllowanceCm === undefined ? d.hemAllowanceCm : o.hemAllowanceCm;
  if (!isNum(sa) || sa < 0.5 || sa > 3) return refuse('allowances.seamAllowanceCm', 'Seam allowance must be between 0.5 and 3 cm.');
  if (!isNum(ha) || ha < 1 || ha > 8) return refuse('allowances.hemAllowanceCm', 'Hem allowance must be between 1 and 8 cm.');
  return { ok: true, seamAllowanceCm: sa, hemAllowanceCm: ha };
}

/** Check the body measurements (cm) and fill derived ones from the standard. */
export function prepareBody(measurements, required) {
  if (!measurements || typeof measurements !== 'object') return refuse('measurements', 'Measurements are missing.');
  for (const k of required) {
    if (!isNum(measurements[k])) return refuse(k, `${BODY_LABELS[k] || k} is needed, as a number in centimetres.`);
  }
  for (const [k, v] of Object.entries(measurements)) {
    if (!BODY_LIMITS[k] || v === undefined || v === null) continue;
    if (!isNum(v)) return refuse(k, `${BODY_LABELS[k] || k} must be a number in centimetres.`);
    const [lo, hi] = BODY_LIMITS[k];
    if (v < lo || v > hi) return refuse(k, `${BODY_LABELS[k] || k} of ${fmt(v)} cm is outside the range these patterns support (${lo}–${hi} cm). Please check the measurement.`);
  }
  if (isNum(measurements.hip) && isNum(measurements.waist) && measurements.hip < measurements.waist - 12) {
    return refuse('hip', `Hip (${fmt(measurements.hip)} cm) is much smaller than waist (${fmt(measurements.waist)} cm). Measure the hip round the fullest part of the seat.`);
  }
  const c = S.completeMeasurements(measurements);
  return { ok: true, m: c.measurements, derived: c.derived, given: { ...measurements } };
}

/**
 * The band whose joins a made-to-measure LOWER-body module uses: the band your
 * hip falls in, by the Fit Standard's own rule (bandFor: the smallest band whose
 * top covers it, so a hip exactly at a band top is in that band). This is the
 * contract the Fit Standard states: "its joins keep the standard circumference
 * of the band your measurements fall in". Only the hip counts, since the
 * skirt-length and trouser-leg joins hang from it; a band picked by the waist
 * would make the base flare or the legs balloon. The join is sized for the top
 * of that band, so it always clears your finished hip (your hip + 5 cm + ease):
 * the skirt base flares 1–11 cm in all (6 cm in band mode). It is not always the
 * smallest join that would clear it: just above a band top, the band below would
 * too, but the contract names the band your hip falls in.
 * opts.thigh (trouser modules): moved up a band at a time while the trouser-leg
 * join would leave less than opts.thighEaseCm round the thigh.
 * hipGirth is the made-to-measure hip (your hip + ADJUST_RANGE_CM / 2).
 */
export function madeToMeasureJoinBand(hipGirth, opts = {}) {
  if (!isNum(hipGirth)) return refuse('hip', 'Made to measure needs your hip in centimetres.');
  const hip = hipGirth - S.ADJUST_RANGE_CM / 2;
  const F = S.FIT_BANDS[S.FIT_BANDS.length - 1];
  if (hip > F.hip[1] + 1e-9) {
    return refuse('hip', `Your hip (${fmt(hip)} cm) is beyond band F (hip up to ${F.hip[1]} cm), the largest band whose join sizes the SZUGAR Fit Standard defines so far. A made-to-measure base this size would not zip onto the capsule's skirt lengths or trouser legs yet, so it is not offered; it would need a one-off piece, which the studio can't draft yet.`);
  }
  let i = Math.max(0, S.FIT_BANDS.findIndex((b) => hip <= b.hip[1] + 1e-9));
  const thighBand = { moved: false };
  if (isNum(opts.thigh)) {
    const need = opts.thigh + (isNum(opts.thighEaseCm) ? opts.thighEaseCm : 0);
    while (i < S.FIT_BANDS.length - 1 && S.joinCircumference('trouser-leg', S.FIT_BANDS[i].id) < need - 1e-9) { i++; thighBand.moved = true; }
  }
  return { ok: true, band: S.FIT_BANDS[i].id, movedForThigh: thighBand.moved };
}

/**
 * Drafting girths from the fit choice.
 * band:    {mode:'band', band:'A'..'F'} -> top of the band.
 * measure: {mode:'measure'} -> your girth + ADJUST_RANGE_CM/2; joins use
 *          opts.joinBand(girths) (default: standard bandFor(girths)).
 * opts.adjustable: the girths the module's adjusters act on (the rest are cut
 * as drafted and the notes say so honestly).
 */
export function resolveFit(fit, m, keys, opts = {}) {
  const adjustable = opts.adjustable || keys;
  const fixed = keys.filter((k) => !adjustable.includes(k));
  const notes = [], warnings = [];
  if (fit == null) notes.push('No fit was chosen, so this is drafted made to measure from your measurements.');
  const f = fit == null ? { mode: 'measure' } : fit;
  if (typeof f !== 'object') return refuse('fit', 'Fit must be a band (A–F) or made to measure.');
  const adjTxt = adjustable.length ? `the ${opts.adjusterName || 'adjusters'} take the ${adjustable.join(' and ')} in by up to ${S.ADJUST_RANGE_CM} cm` : '';
  if (f.mode === 'band') {
    const band = S.FIT_BANDS.find((b) => b.id === f.band);
    if (!band) return refuse('fit.band', 'Choose a fit band from A to F.');
    const girths = {};
    for (const k of keys) girths[k] = band[k][1];
    const body = {};
    for (const k of keys) if (isNum(m[k])) body[k] = m[k];
    const bf = S.bandFit(band, body);
    for (const k of Object.keys(bf.takeInCm)) {
      const t = bf.takeInCm[k];
      if (t < 0) warnings.push(`Your ${k} (${fmt(m[k])} cm) is above the top of band ${band.id} (${band[k][1]} cm), so this will be tight there. ${largerOrMeasure(band.id, body, k)}`);
      else if (adjustable.includes(k) && t > S.ADJUST_RANGE_CM) warnings.push(`Band ${band.id} stays ${fmt(t - S.ADJUST_RANGE_CM)} cm loose on your ${k} even fully taken in. ${smallerOrMeasure(band.id, body, k)}`);
      else if (!adjustable.includes(k) && t > S.ADJUST_RANGE_CM / 2) {
        const msg = `At your ${k} (${fmt(m[k])} cm) band ${band.id} has ${fmt(t)} cm more room than at the top of the band, and nothing takes the ${k} in, so it will sit relaxed rather than close there.${t > S.ADJUST_RANGE_CM ? ` ${smallerOrMeasure(band.id, body, k)}` : ' Made to measure would fit it more closely.'}`;
        (t > S.ADJUST_RANGE_CM ? warnings : notes).push(msg);
      }
    }
    let n = `Band ${band.id} (UK ${band.uk}): drafted at the top of the band (${keys.map((k) => `${k} ${band[k][1]}`).join(', ')} cm)`;
    n += adjTxt ? `; ${adjTxt}, so ${adjustable.length === 1 ? 'it fits' : 'they fit'} anywhere in the band.` : '.';
    if (fixed.length) n += ` The ${fixed.join(' and ')} ${fixed.length === 1 ? 'has' : 'have'} no adjuster: cut for the top of the band, ${fixed.length === 1 ? 'it sits' : 'they sit'} up to ${S.ADJUST_RANGE_CM} cm easier on a body lower in the band. That is honest band sizing, not a close fit there; made to measure gives a close fit.`;
    notes.push(n);
    return { ok: true, mode: 'band', band: band.id, girths, notes, warnings };
  }
  if (f.mode === 'measure') {
    const body = {};
    for (const k of keys) {
      if (!isNum(m[k])) return refuse(k, `Made to measure needs your ${k} in centimetres.`);
      body[k] = m[k];
    }
    const girths = S.madeToMeasureGirths(body);
    let bf;
    if (opts.joinBand) bf = opts.joinBand(girths, m);
    else {
      bf = S.bandFor(girths);
      if (!bf.ok) bf = refuse('fit', `Your made-to-measure girths are larger than band F, the largest band whose join sizes the SZUGAR Fit Standard defines so far, so a made-to-measure piece would not join the capsule's other pieces yet.`);
    }
    if (!bf.ok) return bf;
    let n = `Made to measure: drafted at your ${keys.join(' and ')} + ${S.ADJUST_RANGE_CM / 2} cm (${keys.map((k) => `${k} ${fmt(girths[k])}`).join(', ')} cm).`;
    if (adjustable.length) n += ` Worn at the middle adjuster setting, the ${adjustable.join(' and ')} ${adjustable.length === 1 ? 'lets' : 'let'} out or ${adjustable.length === 1 ? 'takes' : 'take'} in ${S.ADJUST_RANGE_CM / 2} cm.`;
    if (fixed.length) n += ` The ${fixed.join(' and ')} ${fixed.length === 1 ? 'is' : 'are'} not adjustable; the extra ${S.ADJUST_RANGE_CM / 2} cm there is room to grow.`;
    n += ` Its joins use band ${bf.band} sizes${opts.joinBasis ? ` (${bf.movedForThigh && opts.joinBasisThigh ? opts.joinBasisThigh : opts.joinBasis})` : ''}, so the capsule's other pieces still zip on.`;
    notes.push(n);
    return { ok: true, mode: 'measure', band: bf.band, girths, notes, warnings, joinMovedForThigh: !!bf.movedForThigh };
  }
  return refuse('fit.mode', "Fit mode must be 'band' or 'measure'.");
}
/** The one fit note an extension carries: its join, which is all that sizes it. */
export function extensionFitNote(fit, baseNoun, J) {
  return fit.mode === 'band'
    ? `Band ${fit.band}: the top edge is the band-${fit.band} join, ${fmt(J)} cm, so it zips onto any band-${fit.band} ${baseNoun}. It has no waist or hip of its own, so nothing on it adjusts.`
    : `Made to measure: the top edge uses the band ${fit.band} join, ${fmt(J)} cm (${fit.joinMovedForThigh ? 'moved up from your hip\'s band so it clears your thigh' : 'the band your hip falls in'}), so it zips onto your made-to-measure ${baseNoun} and any band-${fit.band} ${baseNoun}.`;
}
/**
 * "A smaller band or made to measure fits better", unless there is no smaller band, or the
 * band below is too small for another of your girths (body: {girth: cm}; k: the loose one).
 */
function smallerOrMeasure(id, body = {}, k = null) {
  const i = S.FIT_BANDS.findIndex((b) => b.id === id);
  if (i <= 0) return `Band ${id} is the smallest band, so made to measure fits better.`;
  const below = S.FIT_BANDS[i - 1];
  const tooSmall = Object.keys(body).filter((g) => g !== k && isNum(body[g]) && below[g] && body[g] > below[g][1] + 1e-9);
  if (tooSmall.length) return `Band ${below.id} would be too small for your ${tooSmall.join(' and ')}, so made to measure fits better.`;
  return 'A smaller band or made to measure fits better.';
}
/** Advice when girth k is above band `id`: the first larger band whose top covers it (checked), else made to measure. */
function largerOrMeasure(id, body = {}, k = null) {
  const i = S.FIT_BANDS.findIndex((b) => b.id === id);
  // the first larger band that covers this girth and none smaller than the others
  const covers = (x, g) => !x[g] || !isNum(body[g]) || body[g] <= x[g][1] + 1e-9;
  const b = S.FIT_BANDS.slice(i + 1).find((x) => Object.keys(body).every((g) => covers(x, g)));
  if (!b && S.FIT_BANDS.slice(i + 1).some((x) => covers(x, k))) return 'Made to measure fits better.';
  if (!b) return `No band goes up to your ${k}; band ${S.FIT_BANDS[S.FIT_BANDS.length - 1].id} stops at ${S.FIT_BANDS[S.FIT_BANDS.length - 1][k][1]} cm.`;
  // the bigger band would be looser than the adjusters can take in on another girth
  const loose = Object.keys(body).filter((g) => isNum(body[g]) && b[g] && b[g][1] - body[g] > S.ADJUST_RANGE_CM + 1e-9);
  if (loose.length) return `Band ${b.id} is the smallest band that is not tight, but it would be loose on your ${loose.join(' and ')}, so made to measure fits better.`;
  return `Band ${b.id} would fit.`;
}

/** Merge options with defaults and check them against the allowed values. */
export function normaliseOptions(spec, defaults, options) {
  if (options != null && typeof options !== 'object') return refuse('options', 'Options are not in the expected form.');
  const o = { ...defaults, ...(options || {}) };
  for (const k of Object.keys(options || {})) {
    if (!spec[k]) return refuse(`options.${k}`, `This piece has no "${k}" option.`);
  }
  for (const [k, allowed] of Object.entries(spec)) {
    if (!allowed.includes(o[k])) return refuse(`options.${k}`, `${k[0].toUpperCase()}${k.slice(1)} must be one of: ${allowed.join(', ')}.`);
  }
  return { ok: true, options: o };
}

/** Shared front matter for every module: body, fit, allowances, options. */
export function prepareModule(input, { required, girthKeys, optionSpec = {}, optionDefaults = {}, fitOptions = {} }) {
  if (!input || typeof input !== 'object') return refuse('input', 'Nothing to draft from.');
  const body = prepareBody(input.measurements, required);
  if (!body.ok) return body;
  const fit = resolveFit(input.fit, body.m, girthKeys, fitOptions);
  if (!fit.ok) return fit;
  const al = normaliseAllowances(input.allowances);
  if (!al.ok) return al;
  const op = normaliseOptions(optionSpec, optionDefaults, input.options);
  if (!op.ok) return op;
  return { ok: true, m: body.m, derived: body.derived, given: body.given, fit, SA: al.seamAllowanceCm, HA: al.hemAllowanceCm, options: op.options };
}

// ---------------------------------------------------------------------------
// Pieces
// ---------------------------------------------------------------------------

/** Reversible cutting text. copies = per fabric. */
export const SINGLE_CUT_TEXT = 'Cut 1 in each fabric (right sides together)';
export function cutText(copies, onFold, single = false) {
  if (single) return SINGLE_CUT_TEXT;
  if (onFold) return `Cut ${copies} on fold in each fabric`;
  if (copies === 2) return 'Cut 2 in each fabric (a pair)';
  return `Cut ${copies} in each fabric`;
}

/**
 * Contiguous runs of each edge tag: {name: [[start, end], ...]} (segments
 * start..end-1, so outline.slice(start, end + 1) is the edge). makePiece starts
 * the outline at a run boundary, so no run wraps past the last point.
 */
export function edgeRunsFrom(segEdge) {
  const r = {};
  for (let i = 0; i < segEdge.length; i++) {
    const e = segEdge[i];
    if (i > 0 && segEdge[i - 1] === e) r[e][r[e].length - 1][1] = i + 1;
    else (r[e] = r[e] || []).push([i, i + 1]);
  }
  return r;
}
/** drafting.js-style {name: [start, end]} — only for edges that are one run. */
function edgeRangesFrom(runs) {
  const r = {};
  for (const [e, rs] of Object.entries(runs)) if (rs.length === 1) r[e] = rs[0].slice();
  return r;
}

/**
 * Build a finished piece. `outline` is the stitching line (closed), `segEdge[i]`
 * names the edge of segment i -> i+1, `allow` maps edge names to allowances.
 * Orientation is normalised to clockwise (y down); everything is translated so
 * the cutting line's bounding box starts at (0, 0).
 */
export function makePiece(o) {
  let pts = o.outline.map((p) => p.slice());
  let tags = o.segEdge.slice();
  const dd = D.dedupe(pts, tags);
  pts = dd.pts; tags = dd.tags;
  if (signedArea(pts) < 0) {
    const n = pts.length;
    const P = pts.slice().reverse();
    const T = P.map((_, k) => tags[(n - 2 - k + n) % n]);
    pts = P; tags = T;
  }
  // start at a run boundary so no edge run wraps round the end of the list
  if (tags.length > 1 && tags[0] === tags[tags.length - 1] && tags.some((t) => t !== tags[0])) {
    let k = 0;
    while (tags[k] === tags[0]) k++;
    pts = [...pts.slice(k), ...pts.slice(0, k)];
    tags = [...tags.slice(k), ...tags.slice(0, k)];
  }
  const segAllow = tags.map((e) => {
    const a = o.allow[e];
    if (!isNum(a)) throw new Error(`no allowance for edge "${e}"`);
    return a;
  });
  // an outward offset loops back on itself where a curve turns tighter than its allowance
  // (a dart leg, a short step at a corner): cut those swallowtails out (a cutter clips there)
  const cutLine = UG.removeLoops(offsetPolygon(pts, segAllow).filter((q, i, a) => i === 0 || dist(q, a[i - 1]) >= 0.005));
  const single = !!o.cutSingle;
  const copies = single ? 1 : o.copies, onFold = single ? false : !!o.onFold;
  const piece = {
    id: o.id, name: o.name, cut: cutText(copies, onFold, single), copies, onFold, fabric: 'both',
    outline: pts, cutLine, darts: o.darts || [], grainline: o.grainline, notches: o.notches || [],
    labels: o.labels || [], guides: o.guides || [], marks: o.marks || [],
    edges: null, edgeRuns: edgeRunsFrom(tags), edgeTags: tags, segmentAllowances: segAllow, bbox: null,
  };
  // the shared API keys, only when used (a piece without them is unchanged)
  if (single) piece.cutSingle = true;
  if (Array.isArray(o.holes) && o.holes.length) piece.holes = o.holes.map(holeOf);
  if (o.faceSwap) piece.faceSwap = typeof o.faceSwap === 'string' ? o.faceSwap : `The ${String(o.name).toLowerCase()} is face-swapped: its outer layer is cut from the side-2 plain and its inner layer from the side-1 print, so the plain shows on it when side 1 is worn out.`;
  if (Array.isArray(o.pleats) && o.pleats.length) piece.pleats = o.pleats.map((p) => ({ x: p.x, intakeCm: p.intakeCm, edges: (p.edges || ['waist']).slice(), ...(p.style ? { style: p.style } : {}) }));
  piece.edges = edgeRangesFrom(piece.edgeRuns);
  for (const e of Object.keys(piece.edgeRuns)) if (!piece.edges[e]) throw new Error(`edge "${e}" of ${o.id} is not one run; give each edge its own name`);
  const bb = bboxOf(cutLine);
  translatePiece(piece, -bb.x, -bb.y);
  piece.bbox = { x: 0, y: 0, width: r4(bb.width), height: r4(bb.height) };
  return tidyLabels(piece); // no label across the stitching line, the grainline or another label
}

/** A hole of a piece: its stitching line (clockwise) and its cut line allowCm inside it. */
function holeOf(h) {
  let pts = (Array.isArray(h) ? h : h.outline).map((p) => p.slice());
  if (signedArea(pts) < 0) pts = pts.reverse(); // clockwise, as the outer outline
  const a = isNum(h.allowCm) ? h.allowCm : 1;
  // offsetPolygon moves a clockwise polygon outward: run it the other way round to move inward
  const ccw = pts.slice().reverse();
  const cut = UG.removeLoops(offsetPolygon(ccw, ccw.map(() => a)).filter((q, i, arr) => i === 0 || dist(q, arr[i - 1]) >= 0.005)).reverse();
  return { outline: pts, cutLine: cut, allowCm: a, ...(h.label ? { label: String(h.label) } : {}) };
}

/** An outline mirrored about x = 0 (the other side of the body), still clockwise, each segment keeping its tag. */
export function mirrorOutline(outline, segEdge) {
  const n = outline.length;
  const pts = outline.map(([x, y]) => [-x, y]).reverse();
  // segment i of the mirrored list runs from mirrored point n-1-i to n-2-i: the original segment n-2-i
  const tags = pts.map((_, i) => segEdge[(n - 2 - i + n) % n]);
  return { outline: pts, segEdge: tags };
}

export function translatePiece(piece, dx, dy) {
  const T = (p) => [r4(p[0] + dx), r4(p[1] + dy)];
  piece.outline = piece.outline.map(T);
  piece.cutLine = piece.cutLine.map(T);
  piece.darts = piece.darts.map((d) => ({ ...d, apex: T(d.apex), legs: d.legs.map(T), ...(d.cap ? { cap: T(d.cap) } : {}), lengthCm: r4(d.lengthCm), intakeCm: r4(d.intakeCm) }));
  piece.grainline = { from: T(piece.grainline.from), to: T(piece.grainline.to) };
  piece.notches = piece.notches.map(T);
  piece.labels = piece.labels.map((l) => ({ ...l, at: T(l.at) }));
  piece.guides = piece.guides.map((g) => ({ ...g, from: T(g.from), to: T(g.to), ...(g.points ? { points: g.points.map(T) } : {}) }));
  piece.marks = piece.marks.map((m) => ({ ...m, at: T(m.at) }));
  if (piece.holes) piece.holes = piece.holes.map((h) => ({ ...h, outline: h.outline.map(T), cutLine: h.cutLine.map(T) }));
  if (piece.pleats) piece.pleats = piece.pleats.map((p) => ({ ...p, x: r4(p.x + dx) }));
}

/** Length of a named edge of a finished piece, measured on the stitching line. */
export function edgeLength(piece, edge) {
  const tags = piece.edgeTags, o = piece.outline, n = o.length;
  let L = 0;
  for (let i = 0; i < n; i++) if (tags[i] === edge) L += dist(o[i], o[(i + 1) % n]);
  return L;
}
/** Waist length of a piece minus its darts (the opening, or the cap where the dart has one). */
export function finishedEdgeLength(piece, edge) {
  let L = edgeLength(piece, edge);
  for (const d of piece.darts) if (d.edge === edge || (!d.edge && edge === 'waist')) L -= d.cap ? dist(d.legs[0], d.cap) + dist(d.cap, d.legs[1]) : d.intakeCm;
  for (const p of piece.pleats || []) if (p.edges.includes(edge)) L -= p.intakeCm; // with the pleats closed
  return L;
}

/**
 * Dart cap (Aldrich: fold the dart, press it, true the edge across it, cut): with the dart
 * closed and pressed towards legs[0] (the centre side), its folded cloth must follow the
 * edge it lies under, so the edge gets a small peak on the dart's centre line. `before` is
 * a point on the edge a little way beyond legs[0]. Returns the cap point.
 */
export function dartCapPoint(dart, before) {
  const [L, R] = dart.legs, A = dart.apex;
  const M = mid(L, R);
  const uL = unit(sub(L, A));
  // reflect a point across the line A + t·uL
  const refl = (p) => { const v = sub(p, A), t = v[0] * uL[0] + v[1] * uL[1]; return sub(add(A, mul(uL, 2 * t)), v); };
  const cM = refl(M);                  // the dart's centre line, folded over onto the centre side
  const tL = unit(sub(before, L));     // the edge, carrying on from L away from the dart
  const d = unit(sub(cM, A));
  const den = d[0] * tL[1] - d[1] * tL[0];
  if (Math.abs(den) < 1e-9) return M;
  const t = ((L[0] - A[0]) * tL[1] - (L[1] - A[1]) * tL[0]) / den;
  const Q = add(A, mul(d, t));         // where the folded centre line meets the edge
  const C = refl(Q);
  // a freak dart (cap deeper than half its width) is simply joined straight across
  return dist(C, M) > 0.5 * dist(L, R) ? M : C;
}

/**
 * True every dart on an edge and give it its cap, as Aldrich does: close the dart (fold the side-side
 * part about the dart point), redraw the edge as one smooth curve across the closed dart (from about
 * 3 cm before it to about 3 cm after, keeping the edge's own direction at both ends), cut through the
 * fold and unfold. The legs come out equal, the edge is a smooth line when the dart is sewn, and the
 * folded cloth gets its cap (dartCapPoint). darts: [{legs, apex, ...}]; each dart's legs must be
 * consecutive outline points (centre side first). Returns {outline, segEdge, darts} with each dart's
 * legs, intake, length and cap updated.
 */
export function capDarts(outline, segEdge, darts, spanCm = 3) {
  let pts = outline.map((p) => p.slice()), tags = segEdge.slice();
  const allLegs = () => darts.flatMap((d) => d.legs);
  const out = [];
  for (const d0 of darts) {
    const d = { ...d0 };
    const n = pts.length;
    const iL = pts.findIndex((p) => dist(p, d.legs[0]) < 1e-6), iR = (iL + 1) % n;
    if (iL < 0 || dist(pts[iR], d.legs[1]) > 1e-6) { out.push(d); continue; }
    const tag = tags[iL], A = d.apex;
    const others = [...allLegs(), ...out.flatMap((x) => [...x.legs, ...(x.cap ? [x.cap] : [])])].filter((q) => dist(q, d.legs[0]) > 1e-6 && dist(q, d.legs[1]) > 1e-6);
    // walk along the edge from a leg, away from the dart, up to the span (stopping at a corner or another dart)
    const walk = (i0, step) => {
      let i = i0, sum = 0;
      for (;;) {
        const j = (i + step + n) % n, segTag = step < 0 ? tags[j] : tags[i];
        if (segTag !== tag || others.some((q) => dist(q, pts[j]) < 1e-6) || j === i0) break;
        sum += dist(pts[i], pts[j]); i = j;
        if (sum >= spanCm) break;
      }
      return { i, sum };
    };
    const bk = walk(iL, -1), fw = walk(iR, 1);
    if (bk.sum < 0.3 || fw.sum < 0.3) { out.push(d); continue; }
    const ang = Math.atan2(d.legs[0][1] - A[1], d.legs[0][0] - A[0]) - Math.atan2(d.legs[1][1] - A[1], d.legs[1][0] - A[0]);
    const fold = (p) => rotateAbout(p, A, ang), unfold = (p) => rotateAbout(p, A, -ang);
    const P = pts[bk.i], Qo = pts[fw.i], Q = fold(Qo);
    const prevP = pts[(bk.i - 1 + n) % n], nextQ = pts[(fw.i + 1) % n];
    const tP = tags[(bk.i - 1 + n) % n] === tag ? unit(sub(P, prevP)) : unit(sub(pts[(bk.i + 1) % n], P));
    const tQ = tags[fw.i] === tag ? unit(sub(fold(nextQ), Q)) : unit(sub(Q, fold(pts[(fw.i - 1 + n) % n])));
    const k = dist(P, Q) / 3;
    const crv = sampleBezier(P, add(P, mul(tP, k)), sub(Q, mul(tQ, k)), Q, 40);
    // where the smooth closed edge crosses the (closed) leg line
    const u = unit(sub(d.legs[0], A)), side = (q) => u[0] * (q[1] - A[1]) - u[1] * (q[0] - A[0]);
    let c = -1;
    for (let i = 0; i < crv.length - 1; i++) if (Math.sign(side(crv[i])) !== Math.sign(side(crv[i + 1]))) { c = i; break; }
    if (c < 0) { out.push(d); continue; }
    const s0 = side(crv[c]), s1 = side(crv[c + 1]);
    const X = lerpPt(crv[c], crv[c + 1], s0 / (s0 - s1)), XR = unfold(X);
    const far = (q) => dist(q, X) > 0.1;
    const centre = crv.slice(1, c + 1).filter(far), sideS = crv.slice(c + 1, -1).filter(far).map(unfold);
    const repl = [P, ...centre, X, XR, ...sideS, Qo];
    const replTags = repl.map(() => tag);
    // splice the run bk.i .. fw.i (it may not wrap: an edge run never does, makePiece starts at a run boundary)
    if (fw.i < bk.i) { out.push(d); continue; }
    pts = [...pts.slice(0, bk.i), ...repl, ...pts.slice(fw.i + 1)];
    tags = [...tags.slice(0, bk.i), ...replTags.slice(0, -1), tags[fw.i], ...tags.slice(fw.i + 1)];
    d.legs = [X, XR];
    d.intakeCm = dist(X, XR);
    d.lengthCm = dist(A, X);
    // the cap: the edge carries on from X towards the centre
    const iX = bk.i + 1 + centre.length;
    let kk = iX, sum = 0;
    while (sum < 1.5 && kk > 0 && tags[kk - 1] === tag) { sum += dist(pts[kk - 1], pts[kk]); kk--; }
    const cap = kk < iX ? dartCapPoint(d, pts[kk]) : null;
    if (cap && dist(cap, mid(X, XR)) > 1e-6) {
      pts.splice(iX + 1, 0, cap); tags.splice(iX + 1, 0, tag);
      d.cap = cap;
    }
    out.push(d);
  }
  return { outline: pts, segEdge: tags, darts: out };
}

/** Title block of labels starting at `at`. */
export function titleLabels(at, title, lines) {
  const out = [{ text: title, at: [at[0], at[1]], size: 'title' }];
  lines.filter(Boolean).forEach((t, i) => out.push({ text: t, at: [at[0], at[1] + 1.1 + i * 0.75] }));
  return out;
}

export function faceNote() {
  return 'Reversible: cut every piece once in the side-1 (print) fabric and once in the side-2 (plain) fabric. Sew each layer, then place them right sides together, stitch round the outer edges and turn through a gap so every seam is enclosed.';
}

// ---------------------------------------------------------------------------
// Waistband + adjuster tabs (waist-tabs adjuster from the standard)
// ---------------------------------------------------------------------------
//
// Construction (reversible, every edge bagged):
//  * The side seams of the base are left open as side vents, `vent.depthCm`
//    (up to 18 cm) below the waist, the foot at least 3 cm above the hip line. Each
//    front piece carries a lap beyond the side seam line (`vent.lapCm` at the
//    waist, half that at the vent foot), its top level with the side-waist
//    point; the back vent edge is a plain bagged edge.
//  * The waistband is split at the side seams: a front band (side lap to side
//    lap) and the back. When the vents alone let the base pass over the hips
//    (girth at the vent foot >= body hip + 2 cm, true for almost every body)
//    the back is one band, side to side, and there is no CB zip; otherwise two
//    back bands fasten at a short CB zip with a link button. Bands are drawn
//    with their length down the page (grainline down the fabric).
//  * A bagged tab (one layer of each fabric) is caught in each side end of the
//    back band, between its two layers, so it folds to either face. It has 3
//    buttonholes 2.5 cm apart and buttons onto ONE link button on the front band
//    (a button on each face joined by a thread shank). Farthest hole: the back
//    vent edge meets the front side seam line (largest waist). Nearest hole: the
//    back laps 5 cm over the front at the waist, fading to nothing at the vent
//    foot (smallest waist). Ticks on the front band show where the back band end
//    sits at each setting; guides on the front piece show the lapped vent edge.
//    No unused button ever sits under the lapped band or the tab.

export const LOWER_FIT = Object.freeze({
  adjustable: Object.freeze(['waist']),
  adjusterName: 'waist tabs',
  joinBand: (g) => madeToMeasureJoinBand(g.hip),
  joinBasis: 'the band your hip falls in, as the joins hang from the hip',
});
/** Shorts base and trouser legs: the hip's band, moved up if your thigh needs a bigger leg join. */
export const TROUSER_FIT = Object.freeze({
  ...LOWER_FIT,
  // made to measure keeps its room to grow at the thigh too: the thigh grows with the hip (DERIVED)
  joinBand: (g, m) => madeToMeasureJoinBand(g.hip, { thigh: m && m.thigh, thighEaseCm: THIGH_MIN_EASE_CM + thighGrowCm() }),
  joinBasisThigh: 'moved up from your hip\'s band so the legs clear your thigh with room to grow',
});
/** Least room (cm) a trouser-leg join leaves round the thigh before the legs are too snug. */
export const THIGH_MIN_EASE_CM = 4;
/** How much the thigh grows (cm) while the body grows the made-to-measure room (ADJUST_RANGE_CM / 2 at the hip). */
export function thighGrowCm() {
  return S.DERIVED.thigh({ hip: S.ADJUST_RANGE_CM / 2 }) - S.DERIVED.thigh({ hip: 0 });
}
/** The smallest band whose trouser-leg join leaves THIGH_MIN_EASE_CM round the thigh (plus `growCm`), or null. */
export function bandForThigh(thigh, growCm = 0) {
  const b = S.FIT_BANDS.find((x) => S.joinCircumference('trouser-leg', x.id) >= thigh + growCm + THIGH_MIN_EASE_CM - 1e-9);
  return b ? b.id : null;
}
/**
 * Made to measure promises room to grow; at the thigh that is thighGrowCm(). When the
 * leg join (the largest band's) cannot give it, say how much growth it does leave
 * (null when the full room is there, or when the thigh is too big for the join anyway).
 */
export function thighRoomWarning(what, fit, J, thigh) {
  if (!fit || fit.mode !== 'measure' || !isNum(thigh)) return null;
  const grow = thighGrowCm(), spare = J - thigh - THIGH_MIN_EASE_CM;
  if (spare < 0 || spare >= grow - 1e-9) return null;
  const perHip = grow / (S.ADJUST_RANGE_CM / 2);
  const room = Math.floor((spare / perHip) * 10) / 10;
  const noun = what === 'shorts' ? 'leg openings' : 'top of these legs';
  return `The ${noun} (${fmt(J)} cm, band ${S.FIT_BANDS[S.FIT_BANDS.length - 1].id}'s leg join, the largest the SZUGAR Fit Standard defines) leave${what === 'shorts' ? '' : 's'} room round your thigh (${fmt(thigh)} cm) for your body to grow only about ${fmt(room)} cm, not the full ${S.ADJUST_RANGE_CM / 2} cm.`;
}
/** Plain warning when a trouser-leg join is too close to the thigh: what is wrong and what to do. */
export function thighAdvice(what, fit, J, thigh) {
  const noun = what === 'shorts' ? 'leg opening' : 'top of these legs';
  // compared as shown (to 0.1 cm): no room at all is 'won't fit', the same as smaller
  const spare = r1(J - thigh);
  const problem = spare <= 0
    ? `The ${noun} is ${fmt(J)} cm round, ${spare < 0 ? 'smaller than' : 'the same as'} your thigh (${fmt(thigh)} cm), so ${what === 'shorts' ? 'the shorts legs' : 'these legs'} won't fit.`
    : `The ${noun} is ${fmt(J)} cm round and leaves only ${fmt(J - thigh)} cm round your thigh (${fmt(thigh)} cm); it needs at least ${THIGH_MIN_EASE_CM} cm to move freely, so it will be tight.`;
  // made to measure keeps its room to grow at the thigh, so it moves up for the grown thigh
  const b = bandForThigh(thigh, fit && fit.mode === 'measure' ? thighGrowCm() : 0);
  const F = S.FIT_BANDS[S.FIT_BANDS.length - 1].id;
  let todo;
  if (!b) todo = `No band has a bigger leg join than band ${F} (${S.joinCircumference('trouser-leg', F)} cm). It would need a one-off piece, which the studio can't draft yet.`;
  else if (fit.mode === 'band') todo = `Choose band ${b} (leg join ${S.joinCircumference('trouser-leg', b)} cm) for the shorts and the legs together, or made to measure. Check your thigh measurement first.`;
  else todo = `Made to measure with this thigh uses band ${b}'s leg join (${S.joinCircumference('trouser-leg', b)} cm). Re-draft the shorts and the legs together.`;
  return `${problem} ${todo}`;
}

function outwardNormal(poly, a, b) {
  const d = unit(sub(b, a));
  let nrm = [d[1], -d[0]];
  const m = mid(a, b);
  if (pointInPoly(add(m, mul(nrm, 0.01)), poly)) nrm = mul(nrm, -1);
  return nrm;
}

/**
 * Open the top `depthCm` of the side seam (measured along it from the waist
 * corner) as a bagged side vent. With lapCm > 0 the vent gets a lap beyond the
 * seam line, lapCm wide at the waist and lapCm / 2 at the vent foot, squared
 * back to the seam there; the lap top runs level from the side-waist point.
 * Vent edges are tagged 'vent'; the lap top (sewn into the waistband with the
 * waist) 'lapTop'. With takeIn = {perSideCm, spacingCm} (front piece) it also
 * returns guides showing where the lapped back vent edge lies at each tab
 * setting. Returns {outline, segEdge, foot, top, positionGuides}.
 */
export function addSideVent(outline, segEdge, { depthCm, lapCm = 0, takeIn = null }) {
  const n = outline.length;
  let iS = -1;
  for (let i = 0; i < n; i++) if (segEdge[i] === 'side' && segEdge[(i - 1 + n) % n] === 'waist') { iS = i; break; }
  if (iS < 0) throw new Error('no side seam below the waist');
  // walk the side chain from the waist corner
  const chain = [outline[iS]];
  let acc = 0, foot = null, j = iS;
  while (segEdge[j] === 'side') {
    const a = outline[j], b = outline[(j + 1) % n], d = dist(a, b);
    if (acc + d >= depthCm) { foot = lerpPt(a, b, (depthCm - acc) / d); break; }
    acc += d; j = (j + 1) % n; chain.push(outline[j]);
  }
  if (!foot) throw new Error('side seam shorter than the vent');
  const pts = [...chain, foot];
  const arc = [0];
  for (let i = 1; i < pts.length; i++) arc.push(arc[i - 1] + dist(pts[i - 1], pts[i]));
  const normals = pts.map((_, i) => {
    const nA = i > 0 ? outwardNormal(outline, pts[i - 1], pts[i]) : null;
    const nB = i < pts.length - 1 ? outwardNormal(outline, pts[i], pts[i + 1]) : null;
    return unit(nA && nB ? add(nA, nB) : (nA || nB));
  });
  const ventPts = [];
  if (lapCm > 0) {
    for (let i = 0; i < pts.length; i++) ventPts.push(add(pts[i], mul(normals[i], lapCm * (1 - 0.5 * arc[i] / depthCm))));
    // lap top level with the side-waist point (the straight band lap it is sewn to). A very short first
    // step of the side seam can throw the next lap point up to (or above) that level, which would make a
    // spike in the stitching line: drop such points first, and any within 1 mm of the lap top corner.
    const S0 = pts[0];
    while (ventPts.length > 2 && ventPts[1][1] <= S0[1] + 0.1) ventPts.splice(1, 1);
    const p1 = ventPts[1], p0 = ventPts[0];
    if (Math.abs(p0[1] - p1[1]) > 1e-6) {
      const t = (S0[1] - p1[1]) / (p0[1] - p1[1]);
      ventPts[0] = [p1[0] + t * (p0[0] - p1[0]), S0[1]];
    }
    while (ventPts.length > 2 && dist(ventPts[0], ventPts[1]) < 0.1) ventPts.splice(1, 1);
  }
  const positionGuides = [];
  if (takeIn && takeIn.perSideCm > 0) {
    const steps = Math.round(takeIn.perSideCm / takeIn.spacingCm);
    if (lapCm > 0) positionGuides.push({ kind: 'line', label: 'side seam line', from: pts[0], to: foot, points: pts.map((p) => p.slice()), takeInCm: 0 });
    for (let k = 1; k <= steps; k++) {
      const a = k * takeIn.spacingCm;
      const g = pts.map((p, i) => sub(p, mul(normals[i], a * (1 - arc[i] / depthCm))));
      positionGuides.push({ kind: 'line', label: k === steps ? `back edge at ${fmt(a)} cm take-in` : `${fmt(a)} cm`, from: g[0], to: g[g.length - 1], points: g, takeInCm: a });
    }
  }
  // rebuild: outline[0..iS] (waist ends at the corner), vent, foot, rest of the side
  const out = [], tags = [];
  for (let i = 0; i <= iS; i++) { out.push(outline[i]); tags.push(segEdge[i]); }
  tags.pop(); // the corner's outgoing tag is set below
  if (lapCm > 0) {
    tags.push('lapTop');
    for (let i = 0; i < ventPts.length; i++) { out.push(ventPts[i]); tags.push('vent'); }
    out.push(foot); tags.push('side');
  } else {
    for (let i = 1; i < pts.length; i++) { tags.push('vent'); out.push(pts[i]); }
    tags.push('side');
  }
  for (let i = j + 1; i < n; i++) { out.push(outline[i]); tags.push(segEdge[i]); }
  return { outline: out, segEdge: tags, foot, top: lapCm > 0 ? ventPts[0] : outline[iS], positionGuides };
}

/** The side-vent figures for a base whose hip line is hipY below the waist. */
export function ventSpec(hipY) {
  const V = COMMON_DEFAULTS.vent;
  return { depthCm: Math.min(V.depthCm, Math.max(V.minDepthCm, hipY - V.minAboveHipCm)), lapCm: V.lapCm };
}

/** y of a (roughly horizontal) edge at x, from the outline segments tagged `tag`. */
export function edgeYAt(outline, segEdge, tag, x) {
  const n = outline.length;
  for (let i = 0; i < n; i++) {
    if (segEdge[i] !== tag) continue;
    const a = outline[i], b = outline[(i + 1) % n];
    if ((x - a[0]) * (x - b[0]) <= 0 && Math.abs(b[0] - a[0]) > 1e-12) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  }
  const pts = outline.filter((q, i) => segEdge[i] === tag);
  return pts.reduce((best, q) => (Math.abs(q[0] - x) < Math.abs(best[0] - x) ? q : best), pts[0])[1];
}
/**
 * The point `d` cm up a seam (tag) from the corner where it meets `endTag` (the hem or join
 * edge), measured along the seam: {at, bottom, path (bottom -> at), inward (unit normal into the piece)}.
 */
export function pointUpEdge(outline, segEdge, tag, endTag, d) {
  const n = outline.length;
  let k = -1;
  for (let i = 0; i < n; i++) if (segEdge[i] === tag && segEdge[(i + 1) % n] === endTag) { k = (i + 1) % n; break; }
  if (k < 0) for (let i = 0; i < n; i++) if (segEdge[(i - 1 + n) % n] === endTag && segEdge[i] === tag) { k = i; break; }
  if (k < 0) throw new Error(`no ${tag} seam meets the ${endTag} edge`);
  // walk away from the corner along the seam
  const forward = segEdge[k] === tag;
  const path = [outline[k]];
  let i = k, acc = 0, at = outline[k];
  for (let g = 0; g < n; g++) {
    const j = forward ? (i + 1) % n : (i - 1 + n) % n;
    if ((forward ? segEdge[i] : segEdge[j]) !== tag) break;
    const L = dist(outline[i], outline[j]);
    if (acc + L >= d) { at = lerpPt(outline[i], outline[j], (d - acc) / L); path.push(at); acc = d; break; }
    acc += L; i = j; at = outline[j]; path.push(at);
  }
  const dir = unit(sub(path[path.length - 1], path[Math.max(0, path.length - 2)]));
  let inward = [-dir[1], dir[0]];
  const c = outline.reduce((s, q) => [s[0] + q[0] / n, s[1] + q[1] / n], [0, 0]);
  if ((c[0] - at[0]) * inward[0] + (c[1] - at[1]) * inward[1] < 0) inward = mul(inward, -1);
  return { at, bottom: outline[k], path, inward };
}

/** Width of a piece outline (before seam allowance) at height y. */
export function widthAtY(outline, y) {
  const xs = hCrossings(outline, y);
  return xs.length >= 2 ? xs[xs.length - 1] - xs[0] : 0;
}

/**
 * Does the base need a CB zip? frontW / backW = widths of the front and back
 * pieces (each a quarter of the body) at the vent foot; above it the vents open
 * the waist completely. bodyHip = the largest hip the base must pass over.
 */
export function cbOpeningSpec({ frontW, backW, bodyHip, footY, hipY }) {
  const V = COMMON_DEFAULTS.vent;
  const pullOnCm = 2 * (frontW + backW);
  const zip = pullOnCm < bodyHip + V.pullOnEaseCm;
  return {
    zip, pullOnCm: r1(pullOnCm), bodyHipCm: bodyHip,
    note: zip
      ? `CB zip: the side vents open the waist, but the base measures only ${fmt(pullOnCm)} cm round at the vent foot (${fmt(footY)} cm below the waist), less than your hip (${fmt(bodyHip)} cm) + ${fmt(V.pullOnEaseCm)} cm, so the CB seam opens to just below the hip line (${fmt(hipY)} cm) for a reversible zip.`
      : `No CB zip: the two side vents open the waistband completely, and the base measures ${fmt(pullOnCm)} cm round at the vent foot (${fmt(footY)} cm below the waist), enough to pass over a ${fmt(bodyHip)} cm hip, so it steps in and the CB is a plain seam — one less zip to make reversible.`,
  };
}

/** Tab geometry shared by the band, the tab piece and the notes. */
function tabGeometry() {
  const T = COMMON_DEFAULTS.tab, A = S.ADJUSTERS['waist-tabs'];
  const holes = Array.from({ length: A.positions }, (_, k) => T.nearestHoleCm + k * A.spacingCm); // from the band end
  return { holes, buttonFromSideCm: holes[holes.length - 1], spacing: A.spacingCm, positions: A.positions };
}

/**
 * Waistband pieces for a base with side vents: front band (lap to lap) and the
 * back — one band side to side, or (cbZip) left / right back bands with the CB
 * underlap on the right. backQ / frontQ = finished half-back / half-front waist.
 * Drawn with the band length down the page (grainline down the fabric).
 * Labels keep to x <= 2.6 cm; the grainline runs near the far edge.
 */
export function waistbandPieces({ idPrefix, backQ, frontQ, SA, lapCm, cbZip = false, closureLabel = 'CB' }) {
  const W = COMMON_DEFAULTS.waistband, A = S.ADJUSTERS['waist-tabs'];
  const tg = tabGeometry();
  const w = W.widthCm, cx = w / 2, gx = w - 0.45;
  const rect = (L) => [[0, 0], [w, 0], [w, L], [0, L]];
  const segEdge = ['endA', 'waistSeam', 'endB', 'topEdge'];
  const allow = { endA: SA, waistSeam: SA, endB: SA, topEdge: SA };
  const lab = (text, x, y, size) => ({ text, at: [x, y], rotate: 90, ...(size ? { size } : {}) });
  const grainSpan = (y0, y1) => (y1 - y0 >= 5 ? { from: [gx, y0], to: [gx, y1] } : { from: [gx, Math.max(1, (y0 + y1) / 2 - 2.5)], to: [gx, (y0 + y1) / 2 + 2.5] });
  // Front: y = 0 at the wearer's right lap end, through CF, to the left lap end.
  const Lf = 2 * frontQ + 2 * lapCm;
  const sR = lapCm, cf = lapCm + frontQ, sL = lapCm + 2 * frontQ;
  const bR = sR + tg.buttonFromSideCm, bL = sL - tg.buttonFromSideCm;
  const fMarks = [{ type: 'button', at: [cx, bR], label: undefined }, { type: 'button', at: [cx, bL] }];
  for (let k = 1; k < tg.positions; k++) fMarks.push({ type: 'position', at: [cx, sR + k * tg.spacing] }, { type: 'position', at: [cx, sL - k * tg.spacing] });
  const r1y = bR + 1.5;
  const front = makePiece({
    id: `${idPrefix}/waistband-front`, name: 'Front waistband', copies: 1, onFold: false,
    outline: rect(Lf), segEdge, allow,
    notches: [[0, sR], [w, sR], [0, cf], [w, cf], [0, sL], [w, sL]],
    marks: fMarks.map(({ label, ...m }) => m),
    labels: [
      lab('FRONT BAND', 0.6, r1y, 'title'),
      lab(cutText(1, false), 1.55, r1y),
      lab(`${fmt(w)} cm finished · interface print`, 2.2, r1y, 'small'),
      lab('ticks: back band end at', 1.55, cf + 1.4, 'small'),
      lab(`0 / ${fmt(tg.spacing)} / ${fmt(2 * tg.spacing)} cm take-in`, 2.1, cf + 1.4, 'small'),
      lab('R lap', 0.5, 0.4, 'small'), lab('R side', 0.5, sR + 0.3, 'small'),
      lab('CF', 0.5, cf + 0.3, 'small'), lab('L side', 0.5, sL + 0.3, 'small'),
    ],
    grainline: grainSpan(Math.max(r1y, cf - 6), Math.min(bL - 1.5, cf + 6)),
  });
  const tabMark = (y) => ({ type: 'tab', at: [cx, y], angle: 90 });
  if (!cbZip) {
    // One back band: y = 0 at the right side end, CB at backQ, left side end at 2 backQ.
    const Lb = 2 * backQ;
    const back = makePiece({
      id: `${idPrefix}/waistband-back`, name: 'Back waistband', copies: 1, onFold: false,
      outline: rect(Lb), segEdge, allow,
      notches: [[0, backQ], [w, backQ]],
      marks: [tabMark(0.6), tabMark(Lb - 0.6)],
      labels: [
        lab('BACK BAND', 0.6, 2.2, 'title'),
        lab(cutText(1, false), 1.55, 2.2),
        lab('interface print · tabs caught in both ends', 2.2, 2.2, 'small'),
        lab('CB', 0.5, backQ + 0.3, 'small'),
      ],
      grainline: grainSpan(backQ + 1.5, Lb - 2),
    });
    return [front, back];
  }
  // Back left: y = 0 at CB (buttonhole end) to the left side end (tab caught in).
  const backL = makePiece({
    id: `${idPrefix}/waistband-back-left`, name: 'Back waistband, left', copies: 1, onFold: false,
    outline: rect(backQ), segEdge, allow,
    notches: [],
    marks: [{ type: 'buttonhole', at: [cx, W.cbButtonInsetCm], angle: 90 }, tabMark(backQ - 0.6)],
    labels: [
      lab('BACK BAND L', 0.6, 3, 'title'),
      lab(cutText(1, false), 1.55, 3),
      lab(`${closureLabel} end at top · tab end below`, 2.2, 3, 'small'),
    ],
    grainline: grainSpan(3, backQ - 1.6),
  });
  // Back right: y = 0 at the right side end (tab) to CB + underlap.
  const Lr = backQ + W.underlapCm;
  const backR = makePiece({
    id: `${idPrefix}/waistband-back-right`, name: 'Back waistband, right', copies: 1, onFold: false,
    outline: rect(Lr), segEdge, allow,
    notches: [[0, backQ], [w, backQ]],
    marks: [tabMark(0.6), { type: 'button', at: [cx, backQ + W.cbButtonInsetCm] }],
    labels: [
      lab('BACK BAND R', 0.6, 2.2, 'title'),
      lab(cutText(1, false), 1.55, 2.2),
      lab(`tab end at top · ${closureLabel} underlap ${fmt(W.underlapCm)} cm`, 2.2, 2.2, 'small'),
    ],
    grainline: grainSpan(2.2, backQ - 1),
  });
  return [front, backL, backR];
}

/** Total finished waistband length: front (with laps) + back (+ the CB underlap with a CB zip). */
export function waistbandTotalCm(waistCm, lapCm, cbZip = false) {
  return waistCm + 2 * lapCm + (cbZip ? COMMON_DEFAULTS.waistband.underlapCm : 0);
}

/** How the split waistband, vents and tabs go together (shared with the shorts). */
export function waistNotes({ waistCm, wbW, wbTotal, vent, cbZip, hipY }) {
  const U = COMMON_DEFAULTS.waistband.underlapCm;
  const tg = tabGeometry();
  const max = (tg.positions - 1) * tg.spacing;
  return [
    `Waistband ${fmt(wbW)} cm finished, split at the side seams into a front band and ${cbZip ? 'two back bands that fasten at the CB zip with a link button' : 'one back band'} (${fmt(wbTotal, 1)} cm in all: finished waist ${fmt(waistCm, 2)} + ${fmt(vent.lapCm)} cm lap each side${cbZip ? ` + ${fmt(U)} cm CB underlap` : ''}). Each is cut with its length down the grain, so it fits any fabric width.`,
    `Side vents: the side seams stay open ${fmt(vent.depthCm)} cm below the waist (the foot ${fmt(hipY - vent.depthCm)} cm above the hip line). The front carries a ${fmt(vent.lapCm)} cm lap (level with the side waist at the top, half as wide at the vent foot) under the back vent edge; bag both vent edges, then bar-tack across the vent foot.`,
    `Adjuster tabs: bag each tab (one layer of each fabric) and catch it in a side end of the back band, between its two layers, so it folds to whichever face is out. Each tab has ${tg.positions} buttonholes ${fmt(tg.spacing)} cm apart and buttons onto one link button (a button on each face joined by a thread shank; use flat sew-through buttons) ${fmt(tg.buttonFromSideCm)} cm in front of the side seam. Farthest hole: the back vent edge meets the side seam line (waist ${fmt(waistCm, 1)} cm). Nearest hole: the back laps ${fmt(max)} cm over the front at the waist, fading to nothing at the vent foot (waist ${fmt(waistCm - 2 * max, 1)} cm) — like a ${fmt(max)} × ${fmt(vent.depthCm)} cm side dart, shown on the front piece by the dashed guides. The take-in is a flat lap, not a pleat, it works on either face because both vent edges are free, and no spare button sits under the lap.`,
    `The waist tabs adjust the waist (up to ${fmt(2 * max)} cm) and, fading down the vents, the high hip (about ${fmt(max)} cm half-way down); the hip itself is cut as drafted, because the join below it is a fixed size.`,
  ];
}

export function tabPiece({ idPrefix, SA }) {
  const T = COMMON_DEFAULTS.tab;
  const tg = tabGeometry();
  const w = T.widthCm, Lr = T.seamInCm + tg.holes[tg.holes.length - 1] + T.pastHoleCm, P = T.pointCm;
  const outline = [[0, 0], [w, 0], [w, Lr], [w / 2, Lr + P], [0, Lr]];
  const segEdge = ['seam', 'edge', 'edge', 'edge', 'edge'];
  return makePiece({
    id: `${idPrefix}/tab`, name: 'Adjuster tab', copies: 2, onFold: false, outline, segEdge,
    allow: { seam: SA, edge: Math.min(SA, 1) },
    notches: [[0, T.seamInCm], [w, T.seamInCm]],
    marks: tg.holes.map((h) => ({ type: 'buttonhole', at: [w / 2, T.seamInCm + h], angle: 90 })),
    labels: [
      { text: 'TAB · cut 2 in each fabric', at: [0.3, T.seamInCm + 0.5], rotate: 90, size: 'small' },
      { text: `${tg.positions} holes · ${fmt(tg.spacing)} cm apart`, at: [0.8, T.seamInCm + 0.5], rotate: 90, size: 'small' },
      { text: 'into band end', at: [0.3, 0.4], size: 'small' },
    ],
    grainline: { from: [w - 0.5, T.seamInCm + 0.8], to: [w - 0.5, Lr - 0.3] },
  });
}

export function waistTabsAdjuster(vent, cb = null) {
  const A = S.ADJUSTERS['waist-tabs'];
  const tg = tabGeometry();
  const perSide = (tg.positions - 1) * tg.spacing;
  return {
    id: 'waist-tabs', takesInCm: A.takesInCm, positions: A.positions, spacingCm: A.spacingCm, name: A.name, how: A.how,
    perSideCm: A.takesInCm / 2, ventDepthCm: r1(vent.depthCm), lapCm: vent.lapCm,
    // what the tabs take in at each level (cm of girth, fully taken in)
    reach: { waistCm: 2 * perSide, highHipCm: perSide, highHipBelowWaistCm: r1(vent.depthCm / 2), hipCm: 0 },
    tabHoles: tg.positions, buttonFromSideCm: tg.buttonFromSideCm, cbZip: !!(cb && cb.zip),
    construction: `Waistband split at the side seams over ${fmt(vent.depthCm)} cm side vents. A bagged tab caught in each side end of the back band (between its layers, so it folds to either face) has ${A.positions} buttonholes ${A.spacingCm} cm apart and buttons onto one link button on the front band; the back laps over the front's ${fmt(vent.lapCm)} cm lap by 0, ${fmt(A.spacingCm)} or ${fmt(2 * A.spacingCm)} cm per side at the waist, fading to nothing at the vent foot.`,
  };
}

export function joinInfo(join, side, band, extra = {}) {
  const c = S.joinCircumference(join, band);
  return { join, side, band, circumferenceCm: c, zipLengthCm: c, fastening: S.JOINS[join].fastening, ...extra };
}

// ---------------------------------------------------------------------------
// SVG (real size, cm units)
// ---------------------------------------------------------------------------

const n2 = (v) => String(Math.round(v * 1000) / 1000);
const ptsAttr = (pts) => pts.map((p) => `${n2(p[0])},${n2(p[1])}`).join(' ');
function arrowHead(tip, from, size) {
  const d = unit(sub(tip, from));
  const nrm = [-d[1], d[0]];
  const base = sub(tip, mul(d, size));
  return [tip, add(base, mul(nrm, size * 0.4)), sub(base, mul(nrm, size * 0.4))];
}
function segDist(p, a, b) {
  const ab = sub(b, a), ap = sub(p, a);
  const L2 = ab[0] * ab[0] + ab[1] * ab[1];
  const t = L2 ? Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1]) / L2)) : 0;
  return dist(p, add(a, mul(ab, t)));
}
function nearestSegNormal(poly, p) {
  const ds = poly.map((a, i) => segDist(p, a, poly[(i + 1) % poly.length]));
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
function distToPoly(p, poly) { let m = Infinity; for (let i = 0; i < poly.length; i++) m = Math.min(m, segDist(p, poly[i], poly[(i + 1) % poly.length])); return m; }
function pointInPoly(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

export function pieceSVG(piece, showSA = true) {
  const out = [];
  const k = '#111';
  if (showSA) out.push(`<polygon points="${ptsAttr(piece.cutLine)}" fill="#fff" stroke="${k}" stroke-width="0.04" stroke-dasharray="0.5 0.25"/>`);
  out.push(`<polygon points="${ptsAttr(piece.outline)}" fill="${showSA ? 'none' : '#fff'}" stroke="${k}" stroke-width="0.06"/>`);
  // inner holes: the part cut away is shaded; solid = stitching line, dashed = cut line
  for (const h of piece.holes || []) {
    const cutAway = showSA ? h.cutLine : h.outline;
    out.push(`<polygon points="${ptsAttr(cutAway)}" fill="#e4e4e4" stroke="${k}" stroke-width="0.04"${showSA ? ' stroke-dasharray="0.5 0.25"' : ''}/>`);
    out.push(`<polygon points="${ptsAttr(h.outline)}" fill="none" stroke="${k}" stroke-width="0.06"/>`);
    const c = h.outline.reduce((a, q) => [a[0] + q[0] / h.outline.length, a[1] + q[1] / h.outline.length], [0, 0]);
    out.push(`<text x="${n2(c[0])}" y="${n2(c[1] + 0.15)}" font-size="0.4" text-anchor="middle" fill="#555">${escapeXml(h.label || 'cut out')}</text>`);
  }
  for (const g of piece.guides || []) {
    if (g.kind === 'fold') {
      const d = unit(sub(g.to, g.from));
      let nrm = [-d[1], d[0]];
      const mp = mid(g.from, g.to);
      if (!pointInPoly(add(mp, mul(nrm, 1)), piece.outline)) nrm = mul(nrm, -1);
      const L = dist(g.from, g.to), inset = Math.min(8, L * 0.2);
      const a = add(g.from, mul(d, inset)), b = sub(g.to, mul(d, inset));
      const a2 = add(a, mul(nrm, 1.6)), b2 = add(b, mul(nrm, 1.6));
      out.push(`<polyline points="${ptsAttr([add(a, mul(nrm, 0.15)), a2, b2, add(b, mul(nrm, 0.15))])}" fill="none" stroke="${k}" stroke-width="0.04"/>`);
      out.push(`<polygon points="${ptsAttr(arrowHead(add(a, mul(nrm, 0.1)), a2, 0.6))}" fill="${k}"/>`);
      out.push(`<polygon points="${ptsAttr(arrowHead(add(b, mul(nrm, 0.1)), b2, 0.6))}" fill="${k}"/>`);
    } else {
      const pts = g.points || [g.from, g.to];
      out.push(`<polyline points="${ptsAttr(pts)}" fill="none" stroke="#666" stroke-width="0.03" stroke-dasharray="0.25 0.2"/>`);
      if (g.label) {
        const { at, ang } = guideLabelPlace(pts);
        out.push(`<text x="${n2(at[0])}" y="${n2(at[1] - 0.25)}" font-size="0.4" fill="#555" transform="rotate(${n2((ang * 180) / Math.PI)} ${n2(at[0])} ${n2(at[1])})">${escapeXml(g.label)}</text>`);
      }
    }
  }
  for (const d of piece.darts) {
    out.push(`<polyline points="${ptsAttr([d.legs[0], d.apex, d.legs[1]])}" fill="none" stroke="${k}" stroke-width="0.04"/>`);
    const m = mid(d.legs[0], d.legs[1]);
    out.push(`<line x1="${n2(m[0])}" y1="${n2(m[1])}" x2="${n2(d.apex[0])}" y2="${n2(d.apex[1])}" stroke="#888" stroke-width="0.02" stroke-dasharray="0.3 0.2"/>`);
    const hole = add(d.apex, mul(unit(sub(m, d.apex)), 1));
    out.push(`<circle cx="${n2(hole[0])}" cy="${n2(hole[1])}" r="0.15" fill="none" stroke="${k}" stroke-width="0.03"/>`);
  }
  const g = piece.grainline;
  out.push(`<line x1="${n2(g.from[0])}" y1="${n2(g.from[1])}" x2="${n2(g.to[0])}" y2="${n2(g.to[1])}" stroke="${k}" stroke-width="0.05"/>`);
  const ah = Math.min(1, dist(g.from, g.to) / 4);
  out.push(`<polygon points="${ptsAttr(arrowHead(g.from, g.to, ah))}" fill="${k}"/><polygon points="${ptsAttr(arrowHead(g.to, g.from, ah))}" fill="${k}"/>`);
  for (const p of piece.notches) {
    const nrm = nearestSegNormal(piece.outline, p);
    const sa = showSA ? distToPoly(p, piece.cutLine) : 0;
    const a = add(p, mul(nrm, sa)), b = add(p, mul(nrm, sa - 0.6));
    out.push(`<line x1="${n2(a[0])}" y1="${n2(a[1])}" x2="${n2(b[0])}" y2="${n2(b[1])}" stroke="${k}" stroke-width="0.05"/>`);
  }
  for (const mk of piece.marks || []) {
    const [x, y] = mk.at;
    if (mk.type === 'button') {
      out.push(`<circle cx="${n2(x)}" cy="${n2(y)}" r="0.55" fill="none" stroke="${k}" stroke-width="0.04"/><path d="M${n2(x - 0.3)} ${n2(y)}H${n2(x + 0.3)}M${n2(x)} ${n2(y - 0.3)}V${n2(y + 0.3)}" stroke="${k}" stroke-width="0.03"/>`);
    } else if (mk.type === 'buttonhole') {
      const a = ((mk.angle || 0) * Math.PI) / 180, dx = Math.cos(a) * 0.8, dy = Math.sin(a) * 0.8;
      out.push(`<line x1="${n2(x - dx)}" y1="${n2(y - dy)}" x2="${n2(x + dx)}" y2="${n2(y + dy)}" stroke="${k}" stroke-width="0.12"/>`);
    } else if (mk.type === 'eyelet') {
      out.push(`<circle cx="${n2(x)}" cy="${n2(y)}" r="0.35" fill="none" stroke="${k}" stroke-width="0.05"/><circle cx="${n2(x)}" cy="${n2(y)}" r="0.15" fill="${k}"/>`);
    } else if (mk.type === 'position') {
      out.push(`<line x1="${n2(x - 1.5)}" y1="${n2(y)}" x2="${n2(x + 1.5)}" y2="${n2(y)}" stroke="${k}" stroke-width="0.04" stroke-dasharray="0.2 0.12"/>`);
    } else if (mk.type === 'snap') {
      out.push(`<circle cx="${n2(x)}" cy="${n2(y)}" r="0.5" fill="none" stroke="${k}" stroke-width="0.04"/><circle cx="${n2(x)}" cy="${n2(y)}" r="0.18" fill="none" stroke="${k}" stroke-width="0.04"/>`);
    } else if (mk.type === 'zip') {
      const a = ((mk.angle || 0) * Math.PI) / 180, dx = Math.cos(a) * 0.7, dy = Math.sin(a) * 0.7;
      out.push(`<line x1="${n2(x - dx)}" y1="${n2(y - dy)}" x2="${n2(x + dx)}" y2="${n2(y + dy)}" stroke="${k}" stroke-width="0.1"/>`);
    } else if (mk.type === 'tab') {
      out.push(`<rect x="${n2(x - 0.9)}" y="${n2(y - 0.35)}" width="1.8" height="0.7" fill="none" stroke="${k}" stroke-width="0.04" stroke-dasharray="0.15 0.1"/>`);
    } else {
      out.push(`<circle cx="${n2(x)}" cy="${n2(y)}" r="0.25" fill="${k}"/>`);
    }
    if (mk.label && mk.type !== 'tab') out.push(`<text x="${n2(x + 0.8)}" y="${n2(y + 0.15)}" font-size="0.35">${escapeXml(mk.label)}</text>`);
  }
  for (const l of piece.labels) {
    const fs0 = l.size === 'title' ? 0.8 : l.size === 'small' ? 0.4 : 0.5;
    const wt = l.size === 'title' ? ' font-weight="bold"' : '';
    const tr = l.rotate ? ` transform="rotate(${l.rotate} ${n2(l.at[0])} ${n2(l.at[1])})"` : '';
    // a level label is kept inside the piece's stitching line: moved left, or set smaller
    const { x, fs } = l.rotate ? { x: l.at[0], fs: fs0 } : fitLabel(l.text, l.at, fs0, piece.outline, l.size === 'title');
    out.push(`<text x="${n2(x)}" y="${n2(l.at[1])}" font-size="${n2(fs)}"${wt}${tr}>${escapeXml(l.text)}</text>`);
  }
  return out.join('');
}

function testSquare(x, y) {
  return `<g><rect x="${x}" y="${y}" width="5" height="5" fill="none" stroke="#000" stroke-width="0.04"/>` +
    `<line x1="${x}" y1="${y + 2.5}" x2="${x + 5}" y2="${y + 2.5}" stroke="#999" stroke-width="0.02"/>` +
    `<line x1="${x + 2.5}" y1="${y}" x2="${x + 2.5}" y2="${y + 5}" stroke="#999" stroke-width="0.02"/>` +
    `<text x="${x}" y="${y + 5.7}" font-size="0.45">${escapeXml('5 cm — check before cutting')}</text></g>`;
}

/** Drafts of a draft or an outfit ({drafts:[...]}) as a flat list. */
export function draftsOf(x) {
  if (x && Array.isArray(x.drafts)) return x.drafts;
  if (x && Array.isArray(x.pieces)) return [x];
  throw new TypeError('garments: expected a draft (with pieces) or an outfit (with drafts)');
}
/**
 * All pieces of a draft or outfit with ids unique across the outfit: ids are
 * prefixed with the module kind when they lack one, and the 2nd, 3rd... module
 * of the same kind gets '#2', '#3'... (two skirt lengths to swap, say), so the
 * cutting layout and the leftovers always look up the right shape.
 */
export function piecesOf(x) {
  const out = [], seen = {};
  for (const d of draftsOf(x)) {
    const k = String(d.kind || 'module');
    seen[k] = (seen[k] || 0) + 1;
    const suffix = seen[k] > 1 ? `#${seen[k]}` : '';
    for (const p of d.pieces) {
      const base = String(p.id).includes('/') ? String(p.id) : `${k}/${p.id}`;
      out.push(base === p.id && !suffix ? p : { ...p, id: base + suffix, ...(suffix ? { name: `${p.name} (${d.label})` } : {}) });
    }
  }
  const ids = new Set();
  for (const p of out) {
    if (ids.has(p.id)) throw new Error(`duplicate piece id ${p.id}`);
    ids.add(p.id);
  }
  return out;
}

function shelfLayout(pieces, maxW) {
  const margin = 1.5, gap = 3, leftCol = 9;
  const rowW = Math.max(maxW, ...pieces.map((p) => p.bbox.width + leftCol + margin));
  let x = leftCol, y = margin, rowH = 0, width = 0;
  const pos = [];
  for (const p of pieces) {
    if (x > leftCol && x + p.bbox.width > rowW) { x = leftCol; y += rowH + gap; rowH = 0; }
    pos.push({ piece: p, x, y });
    x += p.bbox.width + gap; rowH = Math.max(rowH, p.bbox.height); width = Math.max(width, x - gap + margin);
  }
  return { pos, width: Math.max(width, 20), height: Math.max(y + rowH + margin, 20) };
}

function drawing(x, opts = {}) {
  const showSA = opts.showSeamAllowance !== false;
  const drafts = draftsOf(x);
  const pieces = piecesOf(x);
  const L = shelfLayout(pieces, opts.maxRowWidthCm || 150);
  const parts = ['<g font-family="Helvetica, Arial, sans-serif" fill="#111">', testSquare(1.5, 1.5)];
  const info = ['SZUGAR patterns'];
  for (const d of drafts) info.push(`${d.label}${d.fitMode === 'band' ? ` · band ${d.band}` : ` · made to measure (joins band ${d.band})`}`);
  info.push('Reversible: cut each piece', 'in BOTH fabrics', showSA ? 'Solid: stitch line' : 'Seam allowance not shown', showSA ? 'Dashed: cut line' : '');
  info.filter(Boolean).forEach((t, i) => parts.push(`<text x="1.5" y="${n2(9 + i * 0.7)}" font-size="${i === 0 ? 0.6 : 0.4}"${i === 0 ? ' font-weight="bold"' : ''}>${escapeXml(t)}</text>`));
  for (const { piece, x: px, y: py } of L.pos) parts.push(`<g transform="translate(${n2(px)} ${n2(py)})">${pieceSVG(piece, showSA)}</g>`);
  parts.push('</g>');
  return { content: parts.join(''), width: L.width, height: L.height };
}

/** Real-size SVG (1 user unit = 1 cm) of a draft or an outfit. */
export function patternToSVG(x, opts = {}) {
  const { content, width, height } = drawing(x, opts || {});
  const w = n2(width), h = n2(height);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}cm" height="${h}cm" viewBox="0 0 ${w} ${h}">` +
    `<title>${escapeXml('SZUGAR pattern (real size)')}</title><rect x="0" y="0" width="${w}" height="${h}" fill="#fff"/>${content}</svg>`;
}

const rowName = (r) => { let s = ''; r += 1; while (r > 0) { const k = (r - 1) % 26; s = String.fromCharCode(65 + k) + s; r = Math.floor((r - 1) / 26); } return s; };

/** Tile the real-size drawing onto A4 / Letter pages with overlap and registration marks. */
export function patternToPrintTiles(x, opts = {}) {
  const paperName = (opts && opts.paper) || 'A4';
  const paper = D.PAPER[paperName];
  if (!paper) return { ok: false, reason: 'Paper size must be A4 or Letter.', field: 'paper', pages: [], rows: 0, cols: 0 };
  const ov = isNum(opts && opts.overlapCm) ? Math.max(0, Math.min(5, opts.overlapCm)) : 1;
  const M = D.PAGE_MARGIN, pw = paper.w - 2 * M, ph = paper.h - 2 * M;
  const stepX = pw - ov, stepY = ph - ov;
  const { content, width, height } = drawing(x, { ...opts, maxRowWidthCm: opts.maxRowWidthCm || 4 * stepX });
  const cols = Math.max(1, Math.ceil((width - ov) / stepX - 1e-9));
  const rows = Math.max(1, Math.ceil((height - ov) / stepY - 1e-9));
  const reg = [];
  const cross = (cx, cy) => `<circle cx="${n2(cx)}" cy="${n2(cy)}" r="0.3" fill="none" stroke="#000" stroke-width="0.02"/><path d="M${n2(cx - 0.45)} ${n2(cy)}H${n2(cx + 0.45)}M${n2(cx)} ${n2(cy - 0.45)}V${n2(cy + 0.45)}" stroke="#000" stroke-width="0.02"/>`;
  for (let c = 1; c < cols; c++) for (let r = 0; r < rows; r++) for (const f of [0.25, 0.5, 0.75]) reg.push(cross(c * stepX + ov / 2, r * stepY + ov + f * (stepY - ov)));
  for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) for (const f of [0.25, 0.5, 0.75]) reg.push(cross(c * stepX + ov + f * (stepX - ov), r * stepY + ov / 2));
  const regLayer = reg.join('');
  const pages = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const id = `${rowName(r)}${c + 1}`;
      const pg = [`<svg xmlns="http://www.w3.org/2000/svg" width="${paper.w}cm" height="${paper.h}cm" viewBox="0 0 ${paper.w} ${paper.h}">`,
        `<title>${escapeXml(`Page ${id} of ${rows}×${cols}`)}</title>`, `<rect x="0" y="0" width="${paper.w}" height="${paper.h}" fill="#fff"/>`,
        `<svg x="${M}" y="${M}" width="${n2(pw)}" height="${n2(ph)}" viewBox="${n2(c * stepX)} ${n2(r * stepY)} ${n2(pw)} ${n2(ph)}" overflow="hidden">${content}${regLayer}</svg>`,
        `<text x="${M}" y="${n2(M - 0.3)}" font-family="Helvetica, Arial, sans-serif" font-size="0.35">${escapeXml(`${id} (row ${rowName(r)}, column ${c + 1} of ${rows}×${cols} pages, ${fmt(ov)} cm overlap)`)}</text>`,
        `<g font-family="Helvetica, Arial, sans-serif"><rect x="${n2(M + pw - 2.6)}" y="${n2(M + ph - 1.5)}" width="2.4" height="1.3" fill="#fff" stroke="#000" stroke-width="0.03"/><text x="${n2(M + pw - 1.4)}" y="${n2(M + ph - 0.5)}" font-size="0.9" font-weight="bold" text-anchor="middle">${escapeXml(id)}</text></g>`,
        '</svg>'];
      pages.push({ row: r, col: c, id, svg: pg.join('') });
    }
  }
  return { ok: true, pages, rows, cols, paper: paperName, overlapCm: ov };
}

// ---------------------------------------------------------------------------
// Fabric: both faces, leftovers
// ---------------------------------------------------------------------------

/**
 * Cutting layout for any draft or outfit (all pieces, unique ids), both faces
 * alike. Pieces are packed by their real outlines, not their boxes: each goes in
 * the lowest place along the cloth where it fits (bottom-left fill), tried in a few
 * orders (tallest, largest, widest first) and turned head to tail (180°, still on
 * the grain) unless the cloth is one-way; pieces cut on the fold sit at the fold.
 * The shortest lay wins, also against drafting.js's box packing, so it is never
 * worse. Same result shape as drafting.js estimateFabric.
 */
export function estimateFabric(x, opts = {}) {
  const pieces = piecesOf(x);
  const o = opts && typeof opts === 'object' ? opts : {};
  // the page asks again on every change: the same pieces on the same cloth give the same lay
  if (o.face !== undefined && o.face !== 'side1' && o.face !== 'side2') return refuse('face', "Face must be 'side1' or 'side2'.");
  const key = `${o.fabricWidthCm}|${o.directional}|${o.face || ''}|${layoutKey(pieces)}`;
  if (LAY_CACHE.has(key)) return structuredClone(LAY_CACHE.get(key));
  const r = estimateFabricUncached(pieces, opts);
  if (r.ok) {
    LAY_CACHE.set(key, structuredClone(r));
    if (LAY_CACHE.size > 64) LAY_CACHE.delete(LAY_CACHE.keys().next().value);
  }
  return r;
}
const LAY_CACHE = new Map();
/** A short fingerprint of the pieces' ids, copies and cutting lines. */
function layoutKey(pieces) {
  let h = 2166136261;
  const mix = (n) => { h = Math.imul(h ^ (Math.round(n * 100) | 0), 16777619); };
  for (const p of pieces) {
    for (let i = 0; i < p.id.length; i++) mix(p.id.charCodeAt(i));
    mix(p.copies); mix(p.onFold ? 1 : 0); mix(p.cutSingle ? 1 : 0);
    // the shared-API notes name the piece and carry the face-swap words
    for (const t of [p.cutSingle ? p.name : '', p.faceSwap || '']) for (let i = 0; i < t.length; i++) mix(t.charCodeAt(i));
    for (const [px, py] of p.cutLine) { mix(px); mix(py); }
  }
  return `${pieces.length}:${(h >>> 0).toString(36)}`;
}

function estimateFabricUncached(pieces, opts) {
  const base0 = estimateFabricD({ pieces }, opts);
  if (!base0.ok) return base0;
  const extra = sharedNotes(pieces, opts);
  const base = extra.length ? { ...base0, notes: [...base0.notes, ...extra] } : base0;
  const fw = base.fabricWidthCm, directional = base.directional;
  const side2 = opts && opts.face === 'side2';
  let best = null;
  // a cut-single piece is never cut through a folded lay (that would give a mirrored spare)
  const modes = pieces.some((p) => p.onFold) && !pieces.some((p) => p.cutSingle) ? [true, false] : [false];
  // cloth without a one-way print may also be cut as if it had one, so it never needs more
  for (const folded of modes) for (const oneWay of directional ? [true] : [true, false]) {
    const r = packOutlines(pieces, folded ? fw / 2 : fw, folded, oneWay, side2);
    if (r && (!best || r.lengthCm < best.lengthCm - 1e-6)) best = r;
  }
  if (!best || best.lengthCm >= base.lengthCm - 1e-6) return { ...base, packedBy: 'box' };
  const allowance = 10;
  const lengthCm = r4(best.lengthCm);
  const recommendedMetres = Math.round((Math.ceil(lengthCm / 10 - 1e-9) / 10 + allowance / 100) * 10) / 10;
  const notes = [];
  if (best.folded) {
    notes.push(`Fabric folded lengthwise, selvedge to selvedge (${fmt(fw / 2)} cm folded width). Pieces marked 'on fold' go against the fold; 'Cut 2' pieces are cut through both layers at once.`);
    for (const p of pieces.filter((q) => !q.onFold && q.copies % 2 === 1)) notes.push(`The ${p.name.toLowerCase()} is cut through both layers, giving a spare — use one, or cut it from a single layer.`);
  } else if (pieces.some((p) => p.onFold)) {
    notes.push(`A single-layer (open) layout is shorter on ${fmt(fw)} cm fabric than cutting on the fold, so it is used here: open each 'on fold' pattern out at the fold line and cut each 'Cut 2' piece twice, turning the pattern over for the second.`);
  } else {
    notes.push(`Single layer, right side up: cut each 'Cut 2' piece twice, turning the pattern over for the second.`);
  }
  notes.push(`Pieces are packed by their outlines, so they nest into each other's curves. All grainlines run parallel to the selvedge.${directional ? ' One-way fabric: every piece points the same way.' : ' Some pieces are turned head to tail to save fabric (fine on fabric without a one-way print or nap).'}`);
  notes.push(`Layout length ${fmt(lengthCm)} cm, rounded up to the next 10 cm plus ${allowance} cm for straightening the grain and shrinkage.`);
  notes.push(...extra);
  return { ok: true, lengthCm, recommendedMetres, foldedWidthCm: r4(best.usable), folded: best.folded, fabricWidthCm: fw, directional, layout: best.layout, notes, packedBy: 'outline' };
}

/** Notes for cut-single and face-swapped pieces (the shared API); [] when there are none. */
function sharedNotes(pieces, opts) {
  const out = [];
  const singles = pieces.filter((p) => p.cutSingle);
  if (singles.length) {
    const names = singles.map((p) => p.name.toLowerCase());
    out.push(`Cut 1, not a pair: the ${joinNames(names)} ${names.length === 1 ? 'is' : 'are'} one-sided, so ${names.length === 1 ? 'it is' : 'each is'} laid once, ${opts && opts.face === 'side2' ? 'pattern face down on the side-2 plain' : 'pattern face up'}. Simplest: lay the two fabrics right sides together and cut both at once, so the side-2 layer is the mirror image that bags out onto side 1.`);
  }
  for (const p of pieces.filter((q) => q.faceSwap)) out.push(`${p.faceSwap} Each fabric still gets one of every piece, so the amounts are unchanged.`);
  return out;
}
const joinNames = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

const PACK = Object.freeze({ cellCm: 0.5, gapCm: 0.3 });

/** y extent of the polygons in each 0.5 cm column strip: [[top, bottom] | null, ...]. */
function columnSpans(polys, width) {
  const c = PACK.cellCm, n = Math.max(1, Math.ceil(width / c - 1e-9));
  const sw = polys.map((poly) => poly.map(([px, py]) => [py, px]));
  const spans = new Array(n).fill(null);
  const put = (j, y) => { if (j < 0 || j >= n) return; const sp = spans[j]; if (!sp) spans[j] = [y, y]; else { if (y < sp[0]) sp[0] = y; if (y > sp[1]) sp[1] = y; } };
  for (let j = 0; j < n; j++) {
    for (const f of [0.001, 0.25, 0.5, 0.75, 0.999]) {
      const xv = Math.min(width, (j + f) * c);
      for (const q of sw) for (const y of hCrossings(q, xv)) put(j, y);
    }
  }
  for (const poly of polys) for (const [px, py] of poly) put(Math.min(n - 1, Math.floor(px / c)), py);
  return spans;
}

/** Bottom-left fill of real outlines on cloth `usable` cm wide; null if a piece is too wide. */
function packOutlines(pieces, usable, folded, directional, side2 = false) {
  const c = PACK.cellCm, g = PACK.gapCm;
  const ncol = Math.floor(usable / c + 1e-9);
  const shapes = [];
  for (const p of pieces) {
    // turning a fold piece head to tail would put its fold edge on the selvedge side
    const orients = directional || (folded && p.onFold) ? [false] : [false, true];
    const add1 = (o) => shapes.push({ piece: p, ...o, variants: orients.map((rotated) => {
      const t = D.transformCut(p, { rotated, flipped: !!o.flipped, opened: !!o.opened });
      return { rotated, width: t.width, height: t.height, spans: columnSpans(t.polys, t.width) };
    }) });
    if (folded) {
      if (p.onFold) add1({ foldOnly: true, copies: 1 });
      else for (let k = 0; k < Math.ceil(p.copies / 2); k++) add1({ copies: 2 });
    } else if (p.onFold) add1({ opened: true, copies: 1 });
    else if (p.cutSingle) add1({ flipped: side2, copies: 1 });
    else for (let k = 0; k < p.copies; k++) add1({ flipped: k % 2 === 1, copies: 1 });
  }
  if (shapes.some((sh) => sh.variants[0].spans.length > ncol)) return null;
  const orders = [
    (sh) => sh.variants[0].height,
    (sh) => sh.piece.bbox.width * sh.piece.bbox.height,
    (sh) => sh.variants[0].width,
  ];
  let best = null;
  for (const key of orders) {
    const order = shapes.slice().sort((a, b) => (b.foldOnly ? 1 : 0) - (a.foldOnly ? 1 : 0) || key(b) - key(a));
    for (const lowestEnd of [false, true]) {
      const r = fill(order, ncol, c, g, lowestEnd);
      if (r && (!best || r.length < best.length - 1e-9)) best = r;
    }
  }
  if (!best) return null;
  return { lengthCm: best.length, usable, folded, layout: best.layout };
}

function fill(order, ncol, c, g, lowestEnd) {
  const cols = Array.from({ length: ncol }, () => []); // occupied [top, bottom] per column, sorted
  const layout = [];
  let length = 0;
  for (const sh of order) {
    let pick = null;
    for (const v of sh.variants) {
      const n = v.spans.length;
      const xs = sh.foldOnly ? [0] : Array.from({ length: ncol - n + 1 }, (_, k) => k);
      for (const X of xs) {
        const limit = pick ? (lowestEnd ? pick.end : pick.y) : Infinity;
        let Y = 0, moved = true;
        while (moved && Y < limit) {
          moved = false;
          for (let i = 0; i < n && Y < limit; i++) {
            const sp = v.spans[i];
            if (!sp) continue;
            const col = cols[X + i];
            // first interval that ends below the piece's top (intervals are sorted and apart)
            let lo = 0, hi = col.length;
            while (lo < hi) { const m = (lo + hi) >> 1; if (col[m][1] > Y + sp[0] - g + 1e-7) hi = m; else lo = m + 1; }
            for (let k = lo; k < col.length && col[k][0] < Y + sp[1] + g - 1e-7; k++) { Y = col[k][1] - sp[0] + g; moved = true; }
          }
        }
        if (!(Y < limit)) continue;
        const end = Y + v.height;
        const better = !pick || (lowestEnd ? (end < pick.end - 1e-9 || (Math.abs(end - pick.end) < 1e-9 && Y < pick.y - 1e-9)) : (Y < pick.y - 1e-9 || (Math.abs(Y - pick.y) < 1e-9 && end < pick.end - 1e-9)));
        if (better) pick = { v, X, y: Y, end };
      }
    }
    if (!pick) return null;
    const { v, X, y } = pick;
    for (let i = 0; i < v.spans.length; i++) {
      const sp = v.spans[i];
      if (!sp) continue;
      const col = cols[X + i];
      col.push([y + sp[0], y + sp[1]]);
      col.sort((p, q) => p[0] - q[0]);
    }
    length = Math.max(length, y + Math.max(...v.spans.filter(Boolean).map((sp) => sp[1])));
    layout.push({ pieceId: sh.piece.id, x: r4(X * c), y: r4(y), rotated: v.rotated, copies: sh.copies, width: r4(v.width), height: r4(v.height), opened: !!sh.opened, flipped: !!sh.flipped });
  }
  return { length, layout };
}
/** drafting.js layoutToSVG on any draft or outfit. */
export function layoutToSVG(x, fabricResult) {
  return layoutToSVGD({ pieces: piecesOf(x) }, fabricResult);
}

/** Largest empty axis-aligned rectangle (cm) in a cutting layout, plus the unused area. */
export function layoutLeftovers(x, fabricResult) {
  if (!fabricResult || !fabricResult.ok) return null;
  const cell = COMMON_DEFAULTS.fabric.leftoverCellCm;
  const U = fabricResult.foldedWidthCm, L = fabricResult.lengthCm;
  const nx = Math.max(1, Math.floor(U / cell)), ny = Math.max(1, Math.floor(L / cell)); // (whole cells only: a leftover never reaches past the end of the cloth)
  const grid = Array.from({ length: ny }, () => new Uint8Array(nx));
  const byId = Object.fromEntries(piecesOf(x).map((p) => [p.id, p]));
  let used = 0;
  for (const pl of fabricResult.layout) {
    const p = byId[pl.pieceId];
    if (!p) continue;
    const t = D.transformCut(p, { rotated: pl.rotated, flipped: pl.flipped, opened: pl.opened });
    for (const poly of t.polys) {
      const P = poly.map(([px, py]) => [pl.x + px, pl.y + py]);
      used += polygonArea(P);
      for (let j = 0; j < ny; j++) {
        // mark a cell if the piece covers any part of its row band
        for (const fy of [0.02, 0.5, 0.98]) {
          const xs = hCrossings(P, (j + fy) * cell);
          for (let k = 0; k + 1 < xs.length; k += 2) {
            const i0 = Math.max(0, Math.floor(xs[k] / cell)), i1 = Math.min(nx - 1, Math.floor(xs[k + 1] / cell));
            for (let i = i0; i <= i1; i++) grid[j][i] = 1;
          }
        }
      }
    }
  }
  // maximal rectangle via histogram per row
  const h = new Array(nx).fill(0);
  let best = { area: 0, w: 0, hgt: 0 };
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) h[i] = grid[j][i] ? 0 : h[i] + 1;
    const st = [];
    for (let i = 0; i <= nx; i++) {
      const hi = i === nx ? 0 : h[i];
      let start = i;
      while (st.length && st[st.length - 1][1] >= hi) {
        const [s, hh] = st.pop();
        const area = hh * (i - s);
        if (area > best.area) best = { area, w: i - s, hgt: hh };
        start = s;
      }
      st.push([start, hi]);
    }
  }
  const layers = fabricResult.folded ? 2 : 1;
  const areaCm2 = Math.max(0, layers * (U * L - used));
  // the separate offcuts, largest first: take the largest empty rectangle, mark it used, repeat
  // (at most five, none under 6 x 6 cm); on a folded lay each is two layers, so it counts twice
  // (offcutAt: where each lies on the lay, corner and layer, for the picture of the cut cloth: lay-picture.js)
  const offcutsCm = [], offcutAt = [];
  {
    const g = grid.map((row) => Uint8Array.from(row));
    const hh = new Array(nx);
    for (let k = 0; k < 5; k++) {
      hh.fill(0);
      let top = { area: 0 };
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) hh[i] = g[j][i] ? 0 : hh[i] + 1;
        const st = [];
        for (let i = 0; i <= nx; i++) {
          const hi = i === nx ? 0 : hh[i];
          let start = i;
          while (st.length && st[st.length - 1][1] >= hi) {
            const [s, ht] = st.pop();
            if (ht * (i - s) > top.area) top = { area: ht * (i - s), x: s, w: i - s, y: j - ht + 1, h: ht };
            start = s;
          }
          st.push([start, hi]);
        }
      }
      if (!top.area || Math.min(top.w, top.h) * cell < 6) break;
      for (let j = top.y; j < top.y + top.h; j++) for (let i = top.x; i < top.x + top.w; i++) g[j][i] = 1;
      for (let c = 0; c < layers; c++) { offcutsCm.push([top.w * cell, top.h * cell]); offcutAt.push([top.x * cell, top.y * cell, c]); }
    }
  }
  // 2D prefix sums of occupied cells: is there an empty w x h window anywhere?
  const ps = Array.from({ length: ny + 1 }, () => new Float64Array(nx + 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) ps[j + 1][i + 1] = grid[j][i] + ps[j][i + 1] + ps[j + 1][i] - ps[j][i];
  const window = (w, hh) => {
    const cw = Math.ceil(w / cell), ch = Math.ceil(hh / cell);
    if (cw > nx || ch > ny) return false;
    for (let j = 0; j + ch <= ny; j++) for (let i = 0; i + cw <= nx; i++) {
      if (ps[j + ch][i + cw] - ps[j][i + cw] - ps[j + ch][i] + ps[j][i] === 0) return true;
    }
    return false;
  };
  const fits = (need) => window(need[0], need[1]) || window(need[1], need[0]);
  const items = {};
  for (const it of COMMON_DEFAULTS.charity) {
    if (fits(it.one)) items[it.id] = 'one';
    else if (it.pair && (layers >= 2 ? fits(it.pair) : (fits([it.pair[0], 2 * it.pair[1]]) || fits([2 * it.pair[0], it.pair[1]])))) items[it.id] = 'pair';
    else items[it.id] = null;
  }
  // share of the lay the pieces cover, and of the cloth you buy (the lay rounded up, plus
  // the allowance for straightening the grain), and how they were packed
  const usePct = U * L > 0 ? Math.round((100 * used) / (U * L)) : 0;
  const boughtCm = isNum(fabricResult.recommendedMetres) ? 100 * fabricResult.recommendedMetres : L;
  const usePctOfBought = U * boughtCm > 0 ? Math.round((100 * used) / (U * boughtCm)) : 0;
  return { areaCm2: Math.round(areaCm2), largestRectCm: [best.w * cell, best.hgt * cell], offcutsCm, offcutAt, copies: layers, items, usePct, usePctOfBought, boughtMetres: r1(boughtCm / 100), packedBy: fabricResult.packedBy || 'box' };
}

/** An honest zero-waste charity make from leftovers (results of layoutLeftovers, any face). */
export function charityIdea(...leftovers) {
  const los = leftovers.filter(Boolean);
  for (const it of COMMON_DEFAULTS.charity) {
    const lo = los.find((l) => l.items && l.items[it.id]);
    if (!lo) continue;
    const how = lo.items[it.id] === 'one' ? `one ${it.one[0]} × ${it.one[1]} cm piece` : `two ${it.pair[0]} × ${it.pair[1]} cm pieces`;
    return { id: it.id, text: `${packedText(lo, los)} The offcuts are big enough for ${it.name}, ${it.size} finished: cut ${how}. It ${it.why}. SZUGAR plans to sew its own offcuts into things like this, for charity.` };
  }
  const big = los.map((l) => l.largestRectCm).sort((a, b) => b[0] * b[1] - a[0] * a[1])[0] || [0, 0];
  const lo = los.slice().sort((a, b) => (b.usePct || 0) - (a.usePct || 0))[0];
  return { id: 'scraps', text: `${lo ? `${packedText(lo, los)} ` : ''}The largest offcut is only about ${big[0]} × ${big[1]} cm: too small for a bag. Keep the scraps for patchwork, pocket bags or stuffing a draught excluder.` };
}
/** How the lay was packed and how much of the cloth you buy the pieces use, in plain words. */
function packedText(lo, all = []) {
  const how = lo.packedBy === 'outline' ? 'The pieces are packed by their outlines' : 'The pieces are laid out as rectangles, in rows';
  if (isNum(lo.usePctOfBought) && isNum(lo.boughtMetres)) {
    // a reversible make buys each fabric: say which cloth the share is of
    const others = all.filter((l) => l && l !== lo && isNum(l.boughtMetres));
    const of = !others.length ? '' : others.every((l) => l.boughtMetres === lo.boughtMetres) ? ' of each fabric' : lo.faceName ? ` of ${lo.faceName}` : ' of one of the fabrics';
    return `${how} and use about ${lo.usePctOfBought}% of the ${fmt(lo.boughtMetres)} m${of} you buy.`;
  }
  return isNum(lo.usePct) ? `${how} and use about ${lo.usePct}% of the fabric.` : `${how}.`;
}

/**
 * Join chunks [{pts, tag}] (each chunk starting where the previous ended, the
 * last ending at the first point) into a closed outline + per-segment tags.
 */
export function assemble(chunks) {
  const outline = [chunks[0].pts[0].slice()];
  const segEdge = [];
  for (const c of chunks) for (let j = 1; j < c.pts.length; j++) { outline.push(c.pts[j].slice()); segEdge.push(c.tag); }
  segEdge.push(chunks[chunks.length - 1].tag);
  return { outline, segEdge };
}

/** Round the corners of an open polyline with quadratic blends of radius r (cm). */
export function roundCorners(pts, r, n = 8) {
  if (pts.length < 3) return pts.map((p) => p.slice());
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const ra = Math.min(r, dist(a, b) * 0.45), rc = Math.min(r, dist(b, c) * 0.45);
    const p0 = add(b, mul(unit(sub(a, b)), ra)), p2 = add(b, mul(unit(sub(c, b)), rc));
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p2[1]]);
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}

// The lap hem of a base (Fit Standard MODULE_KINDS[...].hemLipCm): skirt.js and shorts.js
/** Run the edge tagged `edge` down by `by` cm (the lip below the hem zip), the sides carried straight down. */
export function extendEdgeDown(outline, segEdge, edge, by) {
  const n = outline.length;
  const s = segEdge.findIndex((t, i) => t === edge && segEdge[(i - 1 + n) % n] !== edge);
  const P = [...outline.slice(s), ...outline.slice(0, s)], T = [...segEdge.slice(s), ...segEdge.slice(0, s)];
  let L = 0; while (T[L] === edge) L++;
  const out = [P[0]], tags = [T[n - 1]];
  for (let i = 0; i <= L; i++) { out.push([P[i][0], P[i][1] + by]); tags.push(i < L ? edge : T[L]); }
  for (let i = L; i < n; i++) { out.push(P[i]); tags.push(T[i]); }
  return { outline: out, segEdge: tags };
}
