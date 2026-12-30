// sleeve.js — SZUGAR sleeve EXTENSION module (kind 'sleeve') and the shared
// upper-body helpers used by bodice.js (input resolution, the standard sleeve
// join line, small geometry kit, piece builder).
//
// Pure ES module, no DOM. Units: centimetres. Pattern coordinates: x to the
// right, y downward; each finished piece is translated so its cut line's
// bounding box starts at (0, 0) (same convention as drafting.js).
//
// THE SLEEVE JOIN LINE (shared by every band-X bodice and every band-X sleeve):
// the standard puts the join "around the arm, 10 cm below the shoulder point".
// A ring at right angles to the arm 10 cm down the outside of the arm would pass
// through the armpit (a set-in sleeve's underarm sits ~13–15 cm below the
// shoulder point), so the join is a shallow curve: 10 cm below the shoulder
// point on top of the arm and JOIN_RISE_CM lower underneath, i.e. on the flat
// pattern a cosine curve whose two ends are JOIN_RISE_CM lower than its centre.
// Its length is exactly standard.joinCircumference('sleeve', band) and its shape
// depends only on that number, so the cap sleeve's hem and every sleeve's top
// edge are the same curve: the zip tapes match tooth for tooth. The curve is level
// at its ends and every underarm seam that meets it (the cap's and each sleeve's)
// leaves it at a right angle, so the zipped ring has no kink under the arm.
//
// The sleeve itself: one-piece sleeve with an underarm seam, from the join to the
// elbow or the wrist. Length = arm length (shoulder point to wrist) + bend ease
// − the 10 cm cap. Shapes: straight (tapered to elbow/wrist + ease), bell
// (flared), bishop (full, gathered into a cuff), puff (gathered at the top into a
// join band and at the hem into a hem band). REVERSIBLE: two full layers (side 1
// print, side 2 plain) bagged out at the hem and along the zip, so every piece is
// "Cut … in each fabric" and copies count per fabric.

import {
  ARM_AT_SLEEVE_JOIN, DERIVED, FIT_BANDS, completeMeasurements, joinCircumference, madeToMeasureGirths, JOINS,
} from '../standard.js';
import { tidyLabels } from './labels.js';

export const SLEEVE_DEFAULTS = Object.freeze({
  join: Object.freeze({
    riseCm: 6,            // underarm ends of the join curve sit 6 cm lower than its centre: 10 cm below the shoulder point on top of the arm, ~2 cm below the armpit underneath // check
    capLengthCm: JOINS.sleeve.distanceBelowShoulderCm, // 10 cm, from the standard
    // least ease round the arm at the join (which crosses the deltoid, ARM_AT_SLEEVE_JOIN × the
    // upper arm) for a woven, two-layer sleeve; less and the wearer is warned. Kept a touch above
    // the 3D fit check's limb ease (garment-mesh.js LIMB_EASE, 3.6 cm), so a top drafted without
    // a warning never shows as snug on the preview body.
    minArmEaseCm: 3.7,
    roomyArmEaseCm: 13,   // more ease than this round the upper arm and the wearer is told the cap and a straight sleeve will stand away from the arm // check
    samples: 64,          // polyline resolution of the join curve
    // ZIP EDGE SQUARE TO THE UNDERARM SEAM: the join curve is level at its ends, so every underarm seam
    // leaves it straight down and turns into its taper or flare over the first squareOffCm (see squareStart):
    // the zipped ring has no kink under the arm. The slash lines, the hem and the join are not changed.
    squareOffCm: 4,
    minTurnRadiusCm: 3,   // the tightest turn a seam that squares off at the join may make (2 × the 1.5 cm seam allowance)
  }),
  // Arm proportions used when no tape measurement is given (girths in cm). // check
  elbowGirth: (upperArm) => 0.75 * upperArm + 4,   // ≈ 25 cm for a 28 cm upper arm
  wristGirth: (upperArm) => 0.35 * upperArm + 6,   // ≈ 15.8 cm for a 28 cm upper arm
  elbowFromShoulder: 0.59,  // shoulder point to elbow as a fraction of arm length // check
  bendEaseCm: 1,            // extra length so a full-length sleeve still reaches the wrist with the arm bent // check
  elbowBelowCm: 1,          // elbow-length sleeves end 1 cm below the elbow
  handPassCm: 23,           // smallest opening a hand slides through without a placket // check
  ease: Object.freeze({ elbowCm: 6, wristCm: 8 }), // straight sleeve: girth + ease at the hem
  // hem = factor × join // check. The wrist bell flares from the elbow, so its spread is also capped at
  // wristMaxSpreadDeg: otherwise a band-F bell (50 cm join, a 95 cm hem on the same elbow-to-wrist length)
  // would turn into a trumpet flounce. The cap keeps the same bell character in every band.
  bell: Object.freeze({ elbowHemFactor: 1.6, wristHemFactor: 1.9, wristElbowEaseCm: 7, wristMaxSpreadDeg: 42 }),
  // slash and spread (bell, bishop): see flareBody()
  flare: Object.freeze({
    maxSpreadDeg: 75,     // the underarm seam never leans out more than this; a bigger flare is refused down to it (and the note says so)
    endBlend: 0.5,        // most of the hem (share, from each underarm end) that may be redrawn square to the seam (trueHemEnds)
    squareRunCm: 3,       // ... and over its first 3 cm the trued hem bends at least squareRunFlatter × more gently than anywhere else
    squareRunFlatter: 2,
    // the underarm of a spread sleeve is on the bias and drops in wear, so truing may shorten the underarm
    // seam a little (as a pattern cutter takes the drop out of a bias hem): at most this much, and this share of it
    maxLiftCm: 3, maxLiftShare: 0.2,
    hemSamples: 160,      // hem polyline resolution (fine, so the hem really leaves the seam square)
    blousePeak: 0.35,     // bishop blouse peaks 35% of the width from the back seam: behind the elbow, not at the top of the arm
  }),
  bishop: Object.freeze({ elbowBodyFactor: 1.35, wristBodyFactor: 1.5, blouseCm: Object.freeze({ elbow: 2, wrist: 3.5 }),
    minGatherRatio: 1.3,  // the gathered hem is always at least 1.3 × the cuff, whatever the arm measurements
    cuffCm: Object.freeze({ elbow: 4, wrist: 5 }), cuffEaseCm: Object.freeze({ elbow: 5, wrist: 6 }) }),
  // puff: the top follows the join band's lower edge (the join curve, ends 6 cm lower) widened
  // by topFactor and lifted crownLiftCm more at the centre so the puff stands up at the shoulder
  puff: Object.freeze({ topFactor: 1.6, hemFactor: 1.5, joinBandCm: 3, crownLiftCm: 3,
    extraLengthCm: Object.freeze({ elbow: 5, wrist: 6 }), hemBandCm: Object.freeze({ elbow: 3, wrist: 4 }),
    hemBandEaseCm: Object.freeze({ elbow: 4, wrist: 6 }) }),
  seamAllowanceCm: 1.5,
});

/** The cutting words of a one-sided piece; the same string as common.js SINGLE_CUT_TEXT (a test pins them equal). */
export const SINGLE_CUT_TEXT = 'Cut 1 in each fabric (right sides together)';

export const SLEEVE_OPTIONS = Object.freeze({ length: ['elbow', 'wrist'], shape: ['straight', 'bell', 'bishop', 'puff'] });
// same defaults as garments/index.js MODULES.sleeve, so draftSleeve() and draftModule('sleeve') agree
export const SLEEVE_OPTION_DEFAULTS = Object.freeze({ length: 'wrist', shape: 'bishop' });

// Frame proportions for the upper body when no tape measurement is given.
export const UPPER_FRAME = Object.freeze({
  // Aldrich size 12 (bust 88) neck 37 cm, +1 cm a size (0.25 cm per cm of bust). The standard's
  // DERIVED.neck (0.36 × bust + 3.5) grades faster: 52.5 cm at a 136 cm bust, which made band-F
  // high necks gape by several cm. Used for the bodice frame unless a neck is measured. // check
  neck: (bust) => 37 + 0.25 * (bust - 88),
});

// ---------------------------------------------------------------------------
// Geometry kit (shared with bodice.js)
// ---------------------------------------------------------------------------
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const r4 = (n) => Math.round(n * 10000) / 10000;
const r1 = (n) => Math.round(n * 10) / 10;
const fmt = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]];
}
function sampleBezier(p0, p1, p2, p3, n = 24) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(bezier(p0, p1, p2, p3, i / n));
  return out;
}
function polyLen(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += dist(pts[i - 1], pts[i]); return s; }
function rotateAbout(p, c, ang) {
  const cs = Math.cos(ang), sn = Math.sin(ang), dx = p[0] - c[0], dy = p[1] - c[1];
  return [c[0] + dx * cs - dy * sn, c[1] + dx * sn + dy * cs];
}
function signedArea(pts) {
  let s = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2; // > 0 => clockwise on screen (y down)
}
function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
function lineIntersect(p, d, q, e) {
  const den = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / den;
  return add(p, mul(d, t));
}
/** Point at arc length s along a polyline (clamped), plus the index of the segment it falls in. */
function pointAtLength(pts, s) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = dist(pts[i - 1], pts[i]);
    if (acc + d >= s - 1e-12) return { p: lerp(pts[i - 1], pts[i], d ? (s - acc) / d : 0), i };
    acc += d;
  }
  return { p: pts[pts.length - 1].slice(), i: pts.length - 1 };
}
/** Split a polyline at arc length s → [before, after] (both include the split point). A vertex
 *  within `snap` cm of the split point is dropped, so no near-duplicate point (a zero-length
 *  segment whose direction is noise) reaches the seam-allowance offset and loops the cut line. */
function splitAtLength(pts, s, snap = 0.02) {
  const { p, i } = pointAtLength(pts, s);
  const before = pts.slice(0, i), after = pts.slice(i);
  if (before.length > 1 && dist(before[before.length - 1], p) < snap) before.pop();
  if (after.length > 1 && dist(after[0], p) < snap) after.shift();
  return [[...before, p], [p, ...after]];
}
/** Offset a clockwise closed polygon outward; segAllow[i] is for segment i→i+1 (mitred corners). */
function offsetPolygon(pts, segAllow) {
  const n = pts.length, dirs = [], norms = [];
  for (let i = 0; i < n; i++) { const d = unit(sub(pts[(i + 1) % n], pts[i])); dirs.push(d); norms.push([d[1], -d[0]]); }
  const out = [];
  for (let i = 0; i < n; i++) {
    const ip = (i - 1 + n) % n;
    const a = add(pts[i], mul(norms[ip], segAllow[ip])), b = add(pts[i], mul(norms[i], segAllow[i]));
    const cross = dirs[ip][0] * dirs[i][1] - dirs[ip][1] * dirs[i][0];
    const dot = dirs[ip][0] * dirs[i][0] + dirs[ip][1] * dirs[i][1];
    let p = null;
    if (Math.abs(cross) > 1e-6 && dot < 0.9999) p = lineIntersect(a, dirs[ip], b, dirs[i]);
    const maxA = Math.max(segAllow[ip], segAllow[i]);
    if (!p || dist(p, pts[i]) > 4 * maxA + 1e-9) {
      if (Math.abs(segAllow[ip] - segAllow[i]) > 1e-9) out.push(a);
      p = Math.abs(segAllow[ip] - segAllow[i]) < 1e-9 ? lerp(a, b, 0.5) : b;
    }
    out.push(p);
  }
  return out;
}
/** Proper crossing point of segments ab and cd (interiors only), or null. */
function segCross(a, b, c, d) {
  const r = sub(b, a), q = sub(d, c), den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  const e = 1e-9;
  return t > e && t < 1 - e && u > e && u < 1 - e ? add(a, mul(r, t)) : null;
}
/** Number of proper self-crossings of a closed polygon (0 for a simple outline). */
function selfCrossings(pts) {
  let k = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) k++;
  }
  return k;
}
/**
 * Cut out the small "swallowtail" loops an outward offset makes at tight
 * concave corners (a corner radius smaller than the seam allowance): where two
 * segments cross, the points between them are replaced by the crossing point,
 * which is the sharp corner a cutter would clip into anyway. The shorter side
 * of each crossing is the loop.
 */
function removeLoops(poly) {
  let pts = poly.slice();
  for (let guard = 0; guard < 200; guard++) {
    const n = pts.length;
    let hit = null;
    for (let i = 0; i < n && !hit; i++) {
      for (let k = 2; k <= Math.floor(n / 2) && !hit; k++) {
        const j = (i + k) % n;
        if ((j + 1) % n === i) continue;
        const p = segCross(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n]);
        if (p) hit = { i, j, p };
      }
    }
    if (!hit) break;
    const { i, j, p } = hit;
    pts = j > i ? [...pts.slice(0, i + 1), p, ...pts.slice(j + 1)] : [p, ...pts.slice(j + 1, i + 1)];
  }
  return pts;
}
/** Cubic arc through p0→p3 with given unit tangents (out of p0, into p3), handle = k × chord. */
function curve(p0, t0, p3, t3, k0 = 0.4, k3 = 0.4, n = 24) {
  const c = dist(p0, p3);
  return sampleBezier(p0, add(p0, mul(t0, k0 * c)), sub(p3, mul(t3, k3 * c)), p3, n);
}

/** A seam that starts on a level edge (the join): it leaves the edge straight down, then rejoins its own first
 *  leg along two arcs of one radius (a gentle S: out, then back onto the line), and everything after that is
 *  kept. The radius is squareOffCm, never under minTurnRadiusCm (twice a seam allowance), so the cut line
 *  1.5 cm outside still turns smoothly instead of folding into a kink below the zip. */
function squareStart(seam, d0 = SLEEVE_DEFAULTS.join.squareOffCm) {
  const J = seam[0], leg = dist(J, seam[1]), dir = unit(sub(seam[1], J)), v = [0, Math.sign(dir[1]) || 1];
  const sinT = Math.abs(dir[0]);
  if (sinT < Math.sin((0.25 * Math.PI) / 180)) return seam; // already square
  const th = Math.asin(Math.min(1, sinT)), nrm = [Math.sign(dir[0]), 0];
  const along = (p) => (p[0] - J[0]) * dir[0] + (p[1] - J[1]) * dir[1];
  const off = (p) => dir[0] * (p[1] - J[1]) - dir[1] * (p[0] - J[0]);
  const build = (R, phi, sample = false) => {
    const C1 = add(J, mul(nrm, R));
    const P = (h) => add(sub(C1, mul(nrm, R * Math.cos(h))), mul(v, R * Math.sin(h)));
    const P1 = P(phi), q = add(mul(nrm, -Math.cos(phi)), mul(v, Math.sin(phi))), C2 = add(P1, mul(q, R));
    const Q = (h) => sub(C2, mul(add(mul(nrm, -Math.cos(h)), mul(v, Math.sin(h))), R));
    if (!sample) return Q(th);
    const n1 = Math.max(4, Math.ceil((R * phi) / 0.4)), n2 = Math.max(4, Math.ceil((R * (phi - th)) / 0.4));
    const h0 = Math.min(0.15 / R, phi / n1 / 2); // a short first step (kept: over buildPiece's 0.1 cm spacing): the cut line leaves the zip square too
    return [J, P(h0), ...Array.from({ length: n1 }, (_, i) => P((phi * (i + 1)) / n1)), ...Array.from({ length: n2 }, (_, i) => Q(phi - ((phi - th) * (i + 1)) / n2))];
  };
  const solveFor = (R) => {
    let lo = th, hi = th + Math.PI / 2;
    const sg = Math.sign(off(build(R, lo)));
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (Math.sign(off(build(R, m))) === sg) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  let R = Math.max(d0, SLEEVE_DEFAULTS.join.minTurnRadiusCm), phi = solveFor(R);
  for (let i = 0; i < 20 && along(build(R, phi)) > 0.6 * leg; i++) { R *= 0.85; phi = solveFor(R); } // a short leg: a smaller S
  const pts = build(R, phi, true);
  const rest = along(pts[pts.length - 1]) < leg - 0.1 ? seam.slice(1) : seam.slice(2);
  return [...pts, ...rest];
}
/** A short seam from p to q that leaves BOTH ends vertically (an S-curve if they are not in line), so it is
 *  square to a level edge at each end: the cap sleeve's underarm seam, from the crown to the zip. */
function squareSeam(p, q) {
  const dy = q[1] - p[1], a = Math.min(0.3, 0.15 * Math.abs(dy)), sg = Math.sign(dy) || 1;
  const p1 = [p[0], p[1] + sg * a], q1 = [q[0], q[1] - sg * a], k = 0.4 * (q1[1] - p1[1]);
  return [p, ...sampleBezier(p1, [p1[0], p1[1] + k], [q1[0], q1[1] - k], q1, 8), q];
}

export const geom = Object.freeze({
  isNum, sub, add, mul, len, dist, unit, lerp, r4, r1, fmt, clamp, bezier, sampleBezier, polyLen,
  rotateAbout, signedArea, bboxOf, lineIntersect, pointAtLength, splitAtLength, offsetPolygon, curve,
  segCross, selfCrossings, removeLoops, squareStart, squareSeam,
});

// ---------------------------------------------------------------------------
// Piece builder (shared with bodice.js)
// ---------------------------------------------------------------------------
/**
 * Build a finished piece from edges listed CLOCKWISE (on screen). Each edge is
 * {name, pts:[start…end], allowance}; an edge's end must equal the next edge's
 * start. Returns a drafting.js-shaped piece plus `edges` (outline index ranges
 * [i0, i1], following the outline forwards and wrapping) and `segmentAllowances`.
 */
export function buildPiece(spec) {
  const outline = [], segAllow = [], ranges = {};
  for (const e of spec.edges) {
    const start = outline.length;
    const pts = dedupe(e.pts).slice(0, -1);
    for (const p of pts) { outline.push([p[0], p[1]]); segAllow.push(e.allowance); }
    ranges[e.name] = [start, start + pts.length]; // end = next edge's start (wraps for the last edge)
  }
  const n = outline.length;
  for (const k of Object.keys(ranges)) if (ranges[k][1] >= n) ranges[k][1] = 0;
  if (signedArea(outline) <= 0) throw new Error(`piece ${spec.id} is not clockwise`);
  // offset, drop cut points within 0.02 cm of the previous one (a near-zero mitre segment that can run
  // backwards), then cut out any swallowtail loop
  const cutLine = removeLoops(offsetPolygon(outline, segAllow).filter((q, i, a) => i === 0 || dist(q, a[i - 1]) >= 0.02));
  const eyelets = spec.eyelets || [], markers = spec.markers || [];
  // `marks` is what the shared renderer (garments/common.js pieceSVG) prints on the
  // real-size and tiled patterns: every eyelet and the bust point go there too.
  const marks = [
    ...(spec.marks || []),
    ...eyelets.map((at) => ({ type: 'eyelet', at })),
    ...markers.map((m) => ({ type: m.kind, at: m.at, ...(m.label ? { label: m.label } : {}) })),
  ];
  // a one-sided piece (common.js makePiece cutSingle): cut 1 in each fabric, right sides together
  const single = !!spec.cutSingle;
  const piece = {
    id: spec.id, name: spec.name, cut: single ? SINGLE_CUT_TEXT : spec.cut, copies: single ? 1 : spec.copies, onFold: single ? false : !!spec.onFold, fabric: 'both',
    outline, cutLine, darts: spec.darts || [], grainline: spec.grainline, notches: spec.notches || [],
    labels: spec.labels || [], guides: spec.guides || [], eyelets, markers, marks,
    edges: ranges, segmentAllowances: segAllow, bbox: null,
  };
  if (single) piece.cutSingle = true; // only when used: a piece without it is unchanged
  return finalisePiece(piece);
}
/** Drop points closer than MIN_SPACING_CM to the previous one (keeps both ends). A segment shorter than the
 *  mitre shift at its ends (SA·tan(turn/2), ~0.07 cm for a 5° turn) makes the offset cut line run backwards
 *  in a tiny loop, so near-duplicates (e.g. where an edge was split at a notch) are dropped; on these curves
 *  (points ≥ 0.3 cm apart) that changes a length by well under 0.001 cm. */
const MIN_SPACING_CM = 0.1;
function dedupe(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const last = i === pts.length - 1;
    if (dist(pts[i], out[out.length - 1]) < MIN_SPACING_CM) {
      if (last && out.length > 1) out[out.length - 1] = pts[i];
      continue;
    }
    out.push(pts[i]);
  }
  if (out.length === 1) out.push(pts[pts.length - 1]);
  return out;
}
function finalisePiece(piece) {
  const bb = bboxOf(piece.cutLine);
  const T = (p) => [r4(p[0] - bb.x), r4(p[1] - bb.y)];
  piece.outline = piece.outline.map(T);
  piece.cutLine = removeLoops(piece.cutLine.map(T)); // rounding to 0.1 mm must not reintroduce a crossing
  piece.darts = piece.darts.map((d) => ({ ...d, apex: T(d.apex), legs: d.legs.map(T), ...(d.cap ? { cap: T(d.cap) } : {}), lengthCm: r4(d.lengthCm), intakeCm: r4(d.intakeCm) }));
  piece.grainline = { from: T(piece.grainline.from), to: T(piece.grainline.to) };
  piece.notches = piece.notches.map(T);
  piece.labels = piece.labels.map((l) => ({ ...l, at: T(l.at) }));
  piece.guides = piece.guides.map((g) => ({ ...g, ...(g.from ? { from: T(g.from) } : {}), ...(g.to ? { to: T(g.to) } : {}), ...(g.points ? { points: g.points.map(T) } : {}) }));
  piece.eyelets = piece.eyelets.map(T);
  piece.markers = piece.markers.map((m) => ({ ...m, at: T(m.at) }));
  piece.marks = piece.marks.map((m) => ({ ...m, at: T(m.at) }));
  piece.bbox = { x: 0, y: 0, width: r4(bb.width), height: r4(bb.height) };
  return tidyLabels(piece); // no label across the stitching line, the grainline or another label
}

// ---------------------------------------------------------------------------
// The standard sleeve join line
// ---------------------------------------------------------------------------
/**
 * The join curve for a join circumference J: points from the back underarm end
 * (x = 0) to the front underarm end (x = width), y(x) = rise·(1 + cos(2πx/width))/2,
 * so the ends are `rise` lower than the centre and the curve is level at the
 * ends (smooth across the underarm seam) and at the centre. The polyline's
 * length is exactly J.
 */
export function sleeveJoinLine(J, riseCm = SLEEVE_DEFAULTS.join.riseCm) {
  const n = SLEEVE_DEFAULTS.join.samples;
  // samples bunch up towards the ends (spacing 0.4× the mean there), so the end segments really are level
  // (under 1°) and the zip edge meets the square underarm seam at 90° on the paper, not just in theory
  const at = (t) => t - (0.6 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
  const make = (W) => Array.from({ length: n + 1 }, (_, i) => { const x = W * at(i / n); return [x, (riseCm * (1 + Math.cos((2 * Math.PI * x) / W))) / 2]; });
  let lo = J * 0.5, hi = J;
  for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; if (polyLen(make(mid)) > J) hi = mid; else lo = mid; }
  const W = (lo + hi) / 2, pts = make(W); // bisection to ~1e-20 relative: the length is J
  return { widthCm: W, riseCm, points: pts, lengthCm: polyLen(pts) };
}

// ---------------------------------------------------------------------------
// Input resolution (shared with bodice.js)
// ---------------------------------------------------------------------------
const LIMITS = {
  bust: [60, 200], waist: [45, 200], height: [130, 210], hip: [60, 220], hipDepth: [10, 35],
  backLength: [30, 60], armLength: [40, 80], shoulder: [8, 20], neck: [25, 60], upperArm: [18, 65],
  elbow: [15, 55], wrist: [10, 35],
};
const LABELS = { bust: 'bust', waist: 'waist', height: 'height', hip: 'hip', hipDepth: 'hip depth', backLength: 'nape-to-waist length', armLength: 'arm length', shoulder: 'shoulder length', neck: 'neck', upperArm: 'upper arm', elbow: 'elbow', wrist: 'wrist' };
export const refuse = (field, reason) => ({ ok: false, reason, field });

/**
 * Validate {measurements, fit, allowances} for an upper-body module and work out
 * the drafting girths, the band (whose join it uses) and the frame measurements.
 * Band mode drafts a generic band garment: girths, neck, shoulder and upper arm
 * from the TOP of the band; lengths (nape to waist, arm) from the wearer.
 * Made to measure uses the wearer's own figures, girths + ADJUST_RANGE_CM/2;
 * its sleeve join is the band of the wearer's own bust, moved up if the upper
 * arm needs a bigger join (the waist plays no part in a join round the arm).
 */
/** The least sleeve join (cm) an upper arm needs: the arm where the join crosses it, plus ease to move. */
export function armNeedsCm(upperArm) {
  return Math.round((ARM_AT_SLEEVE_JOIN * upperArm + SLEEVE_DEFAULTS.join.minArmEaseCm) * 10) / 10;
}

export function resolveUpperInput(input) {
  const inp = input && typeof input === 'object' ? input : {};
  const m0 = inp.measurements;
  if (!m0 || typeof m0 !== 'object') return refuse('measurements', 'Measurements are needed: at least bust, waist and height in cm.');
  for (const k of ['bust', 'waist', 'height']) {
    if (!isNum(m0[k])) return refuse(`measurements.${k}`, `Give your ${LABELS[k]} in centimetres.`);
  }
  for (const [k, [a, b]] of Object.entries(LIMITS)) {
    if (m0[k] === undefined || m0[k] === null) continue;
    if (!isNum(m0[k])) return refuse(`measurements.${k}`, `The ${LABELS[k]} must be a number in centimetres.`);
    if (m0[k] < a || m0[k] > b) return refuse(`measurements.${k}`, `A ${LABELS[k]} of ${m0[k]} cm is outside what this pattern can draft (${a}–${b} cm). Check the units are centimetres.`);
  }
  // the arm narrows from the upper arm to the elbow to the wrist
  if (isNum(m0.wrist) && isNum(m0.elbow) && m0.wrist >= m0.elbow) return refuse('measurements.wrist', `A wrist of ${m0.wrist} cm is not smaller than the elbow (${m0.elbow} cm) — check the two measurements.`);
  if (isNum(m0.elbow) && isNum(m0.upperArm) && m0.elbow >= m0.upperArm) return refuse('measurements.elbow', `An elbow of ${m0.elbow} cm is not smaller than the upper arm (${m0.upperArm} cm) — check the two measurements.`);
  const allow = inp.allowances && typeof inp.allowances === 'object' ? inp.allowances : {};
  const SA = allow.seamAllowanceCm === undefined ? SLEEVE_DEFAULTS.seamAllowanceCm : allow.seamAllowanceCm;
  if (!isNum(SA) || SA < 0.5 || SA > 3) return refuse('allowances.seamAllowanceCm', 'Seam allowance must be between 0.5 and 3 cm.');
  if (allow.hemAllowanceCm !== undefined && (!isNum(allow.hemAllowanceCm) || allow.hemAllowanceCm < 1 || allow.hemAllowanceCm > 8)) return refuse('allowances.hemAllowanceCm', 'Hem allowance must be between 1 and 8 cm.');
  const body = completeMeasurements({ ...m0 }).measurements;
  const fit = inp.fit && typeof inp.fit === 'object' ? inp.fit : null;
  if (!fit) return refuse('fit', "Choose a fit: a band (A–F) or made to measure.");
  const warnings = [], girthWarnings = [];
  let band, mode, draftGirths, frameBust;
  if (fit.mode === 'band') {
    band = FIT_BANDS.find((b) => b.id === fit.band);
    if (!band) return refuse('fit.band', 'The band must be one of A, B, C, D, E or F.');
    mode = 'band';
    draftGirths = { bust: band.bust[1], waist: band.waist[1] };
    frameBust = band.bust[1];
    for (const k of ['bust', 'waist']) {
      const top = band[k][1];
      if (body[k] > top) girthWarnings.push(`Your ${k} (${fmt(body[k])} cm) is above band ${band.id} (up to ${top} cm): this bodice would be tight even fully let out — ${band === FIT_BANDS[FIT_BANDS.length - 1] ? 'made to measure fits' : 'try the next band up or made to measure'}.`);
      else if (top - body[k] > 10) {
        // a smaller band only helps when it still fits the other girth
        const below = FIT_BANDS[FIT_BANDS.indexOf(band) - 1], other = k === 'bust' ? 'waist' : 'bust';
        const todo = !below ? `band ${band.id} is the smallest band, so made to measure fits better`
          : body[other] > below[other][1] ? `band ${below.id} would be too small for your ${other}, so made to measure fits better` : 'try a smaller band or made to measure';
        girthWarnings.push(`Your ${k} (${fmt(body[k])} cm) is more than 10 cm under the top of band ${band.id}: it will stay loose there even laced fully closed — ${todo}.`);
      }
    }
  } else if (fit.mode === 'measure') {
    mode = 'measure';
    draftGirths = madeToMeasureGirths({ bust: body.bust, waist: body.waist });
    frameBust = body.bust;
    // The sleeve join goes round the ARM, so a made-to-measure top takes the join of the band its
    // wearer's own BUST falls in (the band a ready-made bodice would be), moved up below if the upper
    // arm needs a bigger join. The waist plays no part: a pregnant or apple-shaped body with a waist
    // at or above the bust must not get a band-F join (a flat, winged cap) on an ordinary arm.
    const bi = FIT_BANDS.findIndex((b) => body.bust <= b.bust[1]);
    band = bi >= 0 ? FIT_BANDS[bi] : FIT_BANDS[FIT_BANDS.length - 1];
  } else {
    return refuse('fit.mode', "Fit mode must be 'band' or 'measure'.");
  }
  const bandFrame = { bust: frameBust };
  const frame = {
    height: body.height,
    backLength: body.backLength,
    armLength: body.armLength,
    neck: mode === 'band' ? UPPER_FRAME.neck(frameBust) : (isNum(m0.neck) ? m0.neck : UPPER_FRAME.neck(frameBust)),
    shoulder: mode === 'band' ? DERIVED.shoulder(bandFrame) : body.shoulder,
    upperArm: mode === 'band' ? DERIVED.upperArm(bandFrame) : body.upperArm,
    bust: frameBust,
  };
  // The sleeve join is fixed by the band (made to measure: the band of its girths),
  // so the wearer's own upper arm is checked against it: the cap and every sleeve
  // pass round the arm at the join, whatever the bust says.
  const joinNotes = [];
  const armNeeds = armNeedsCm(body.upperArm);
  const armMeasured = isNum(m0.upperArm);
  const armWords = (long) => (armMeasured ? 'your upper arm' : `your upper arm (estimated from your bust${long ? ' — measure it to be sure' : ''})`);
  // the arm with its figure, in one bracket: "your upper arm (44.4 cm, estimated from your bust — …)"
  const armWithCm = () => (armMeasured ? `your upper arm (${fmt(body.upperArm)} cm)` : `your upper arm (${fmt(body.upperArm)} cm, estimated from your bust — measure it to be sure)`);
  const largest = FIT_BANDS[FIT_BANDS.length - 1];
  // made to measure promises ADJUST_RANGE_CM / 2 of room to grow; the arm grows with the bust (DERIVED)
  const growCm = madeToMeasureGirths({ bust: 0 }).bust;
  const grownNeeds = armNeedsCm(body.upperArm + DERIVED.upperArm({ bust: growCm }) - DERIVED.upperArm({ bust: 0 }));
  const roomBand = mode === 'measure' && armNeeds <= joinCircumference('sleeve', largest.id) + 1e-9
    ? FIT_BANDS.slice(FIT_BANDS.indexOf(band)).find((b) => joinCircumference('sleeve', b.id) >= grownNeeds - 1e-9) || largest : band;
  if (roomBand !== band) {
    joinNotes.push(`Sleeve join: your bust is in band ${band.id}, but this made-to-measure top uses the band ${roomBand.id} join (${joinCircumference('sleeve', roomBand.id)} cm), so ${armWords(false)} keeps room to move if your body grows ${growCm} cm: band-${roomBand.id} SZUGAR sleeves zip on.`);
    band = roomBand;
  } else if (mode === 'measure' && armNeeds > joinCircumference('sleeve', band.id) + 1e-9) {
    // made to measure: move the join up to the first band whose join passes round this arm.
    // No band's join is big enough: refuse, as a made-to-measure lower base beyond band F is
    // refused, rather than draft a cap and sleeves that are tight round the arm.
    const up = FIT_BANDS.slice(FIT_BANDS.indexOf(band) + 1).find((b) => joinCircumference('sleeve', b.id) >= armNeeds);
    if (!up) {
      return refuse(armMeasured ? 'measurements.upperArm' : 'measurements.bust', `Y${armWithCm().slice(1)} needs a sleeve join of at least ${fmt(armNeeds)} cm to move freely, more than band ${largest.id}'s ${joinCircumference('sleeve', largest.id)} cm, the largest join the SZUGAR Fit Standard defines so far. A made-to-measure top with a bigger cap sleeve would not zip onto the capsule's sleeves yet, so it is not offered; it would need a one-off piece, which the studio can't draft yet.`);
    }
    joinNotes.push(`Sleeve join: your bust is in band ${band.id}, but ${armWithCm()} needs at least ${fmt(armNeeds)} cm, so this made-to-measure top uses the band ${up.id} join (${joinCircumference('sleeve', up.id)} cm): band-${up.id} SZUGAR sleeves zip on.`);
    band = up;
  } else if (mode === 'measure' && body.bust > largest.bust[1]) {
    joinNotes.push(`Sleeve join: your bust is beyond band ${largest.id}, so this made-to-measure top uses the band ${largest.id} join (${joinCircumference('sleeve', largest.id)} cm), which passes round ${armWords(false)} with room to move.`);
  }
  const J = joinCircumference('sleeve', band.id);
  if (mode === 'measure' && grownNeeds > J + 1e-9 && armNeeds <= J + 1e-9) {
    const perCm = (DERIVED.upperArm({ bust: growCm }) - DERIVED.upperArm({ bust: 0 })) / growCm;
    const room = Math.max(0, ((J - SLEEVE_DEFAULTS.join.minArmEaseCm) / ARM_AT_SLEEVE_JOIN - body.upperArm) / perCm);
    warnings.push(`Band ${band.id}'s sleeve join (${J} cm) is the largest the SZUGAR Fit Standard defines, so ${armWords(false)} has room for your body to grow only about ${fmt(Math.floor(room * 10) / 10)} cm, not the full ${growCm} cm.`);
  }
  const armEase = J - body.upperArm;
  if (armEase > SLEEVE_DEFAULTS.join.roomyArmEaseCm + 1e-9) {
    warnings.push(`The band ${band.id} sleeve join is ${J} cm round and ${armWords(false)} is ${fmt(body.upperArm)} cm: ${fmt(armEase)} cm of ease, so the cap and a straight sleeve will stand away from the arm (bell, bishop and puff sleeves are meant to be full).${mode === 'band' ? (band.id === FIT_BANDS[0].id ? ' Made to measure fits closer.' : ' A smaller band, or made to measure, fits closer.') : ''}`);
  }
  if (armNeeds > J + 1e-9) {
    // only band mode gets here: made to measure moved the join up or refused above
    const fits = FIT_BANDS.find((b) => joinCircumference('sleeve', b.id) >= armNeeds);
    const go = fits
      ? `choose band ${fits.id} (join ${joinCircumference('sleeve', fits.id)} cm) for the bodice and the sleeves together, or made to measure`
      : `no band's join is large enough (band ${largest.id}'s is the largest), so these sleeves will be tight; they would need a one-off piece, which the studio can't draft yet`;
    warnings.push(`The band ${band.id} sleeve join is ${J} cm round, and ${armWords(true)} is ${fmt(body.upperArm)} cm: the join crosses the arm where it is fuller than that, and with room to move it needs ${fmt(armNeeds)} cm, so the cap and sleeves will be tight round the arm — ${go}.`);
  }
  return { ok: true, mode, band, bandId: band.id, body, frame, draftGirths, SA, warnings, girthWarnings, joinNotes, armMeasured };
}

// ---------------------------------------------------------------------------
// Sleeve extension
// ---------------------------------------------------------------------------
/** Hem arc of a sleeve whose two underarm seams end at the given lines. The hem
 *  is an arc centred on the seams' intersection (square to both seams) through
 *  the centre hem point; returns the arc points left→right (or a straight line). */
function hemArc(cx, yHem, leftTop, leftDir, rightTop, rightDir) {
  const O = lineIntersect(leftTop, leftDir, rightTop, rightDir);
  const C = [cx, yHem];
  if (!O || dist(O, C) > 2000) {
    // parallel seams: straight hem
    const yl = yHem, L = lineIntersect(leftTop, leftDir, [0, yl], [1, 0]), R = lineIntersect(rightTop, rightDir, [0, yl], [1, 0]);
    return [L, R];
  }
  const r = dist(O, C);
  const angOf = (p) => Math.atan2(p[1] - O[1], p[0] - O[0]);
  // where each seam line meets the circle (the root on the hem side)
  const hit = (P, d) => {
    const f = sub(P, O), b = 2 * (f[0] * d[0] + f[1] * d[1]), c = f[0] * f[0] + f[1] * f[1] - r * r;
    const disc = Math.sqrt(Math.max(0, b * b - 4 * c));
    const t1 = (-b + disc) / 2, t2 = (-b - disc) / 2;
    const p1 = add(P, mul(d, t1)), p2 = add(P, mul(d, t2));
    return dist(p1, C) < dist(p2, C) ? p1 : p2;
  };
  const L = hit(leftTop, leftDir), R = hit(rightTop, rightDir);
  let a0 = angOf(L), a1 = angOf(R), ac = angOf(C);
  // go from L to R through C
  const norm = (a) => { while (a < a0) a += 2 * Math.PI; return a; };
  a1 = norm(a1); ac = norm(ac);
  if (ac > a1) a1 -= 2 * Math.PI;
  const n = 32, out = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; out.push([O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)]); }
  return out;
}

/** Straight (tapered) sleeve: straight underarm seams squared off at the join (squareStart), hem arc squared to both (see hemArc). */
function sleeveBody({ joinW, rise, x0, L, hemCirc }) {
  const cx = x0 + joinW / 2;
  const leftTop = [x0, rise], rightTop = [x0 + joinW, rise];
  const build = (hemHalf) => {
    const lh = [cx - hemHalf, L], rh = [cx + hemHalf, L];
    return hemArc(cx, L, leftTop, unit(sub(lh, leftTop)), rightTop, unit(sub(rh, rightTop)));
  };
  // solve the hem half-width so the hem arc length equals hemCirc (seams converge, so the arc is shallow)
  let lo = 0.5, hi = hemCirc;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (polyLen(build(mid)) > hemCirc) hi = mid; else lo = mid; }
  const arc = build((lo + hi) / 2);
  return { leftSeam: squareStart([leftTop, arc[0]]), rightSeam: squareStart([rightTop, arc[arc.length - 1]]), hem: arc, cx };
}

/**
 * Flared sleeve body by SLASH AND SPREAD from the hem, pivoting on the top edge.
 * The base is the plain sleeve: from each point B(u) of its top edge (the join
 * curve, or a straight elbow line for a sleeve fitted to the elbow) a slash line
 * runs down the arm with the plain sleeve's length ℓ(u) (L − y on the join, so
 * the hem is level when the arm hangs). Spreading rotates each slash line about
 * its top point by θ(u) = θmax·(2u − 1) — outwards on both halves, nothing at
 * the top of the arm — so every slash line keeps its length and the top edge is
 * untouched (still the exact join curve). The spread hem then leaves each seam
 * well off square, so it is trued as a pattern cutter does (trueHemEnds): redrawn
 * near each seam as one smooth curve square to the seam for its first few cm,
 * bending one way only, with the seam end raised at most maxLiftCm (the underarm
 * is on the bias and drops in wear). `blouse` then adds extra length peaking
 * towards the back of the arm (bishop), none at the seams. θmax is solved so the
 * hem length is `hemTarget`; it is capped at maxSpreadDeg so the seam never turns
 * back up. Returns the seams (top→hem), the hem (back → front), the angle used
 * and how much shorter the underarm seam is than the plain sleeve's (liftCm).
 */
function flareBody({ joinPts, L, hemTarget, elbow = null, blouse = 0, maxSpreadDeg = SLEEVE_DEFAULTS.flare.maxSpreadDeg }) {
  const D = SLEEVE_DEFAULTS.flare, nj = joinPts.length - 1, n = D.hemSamples;
  const x0 = joinPts[0][0], Wj = joinPts[nj][0] - x0, cx = x0 + Wj / 2, rise = joinPts[0][1];
  const u = Array.from({ length: n + 1 }, (_, i) => i / n);
  // base: start points (the join curve itself, evaluated finely — same formula as sleeveJoinLine — or
  // the straight elbow line) and the plain sleeve's slash-line lengths
  const base = elbow ? u.map((t) => [cx + (t - 0.5) * elbow.width, elbow.y]) : u.map((t) => [x0 + Wj * t, (rise * (1 + Math.cos(2 * Math.PI * t))) / 2]);
  const len0 = elbow ? u.map(() => L - elbow.y) : base.map((p) => L - p[1]);
  // blouse: a smooth rise from each seam to its peak at blousePeak of the hem (smootherstep each way)
  const tp = D.blousePeak, S5 = (x) => x * x * x * (10 - 15 * x + 6 * x * x);
  const nb = base.length - 1;
  const build = (th, trued = true) => {
    const raw = base.map((b, i) => {
      const a = th * (2 * u[i] - 1);
      return [b[0] + len0[i] * Math.sin(a), b[1] + len0[i] * Math.cos(a)];
    });
    // true each end: the end slash lines are the seams
    const hem = th < 1e-6 || !trued ? raw : trueHemEnds(raw, [Math.sin(-th), Math.cos(-th)], [Math.sin(th), Math.cos(th)], D.endBlend, Math.min(D.maxLiftCm, D.maxLiftShare * len0[0]));
    if (!blouse) return hem;
    // then lengthen down the slash lines for the blouse, nothing within squareRunCm of either seam
    // (so the hem stays square there)
    const H = polyLen(hem), e = Math.min(D.squareRunCm, 0.1 * H), sp = tp * H;
    let acc = 0;
    return hem.map((p, i) => {
      if (i) acc += dist(hem[i - 1], p);
      const a = th * ((2 * acc) / H - 1);
      const l = blouse * (acc <= e || acc >= H - e ? 0 : acc <= sp ? S5((acc - e) / (sp - e)) : S5((H - e - acc) / (H - e - sp)));
      return [p[0] + l * Math.sin(a), p[1] + l * Math.cos(a)];
    });
  };
  const cap = (Math.min(maxSpreadDeg, D.maxSpreadDeg) * Math.PI) / 180;
  let th = 0;
  if (polyLen(build(0)) < hemTarget) {
    if (polyLen(build(cap)) <= hemTarget) th = cap;
    else {
      // solve the spread on the untrued hem (quick), then a few secant steps on the trued one
      let lo = 0, hi = cap;
      for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (polyLen(build(m, false)) > hemTarget) hi = m; else lo = m; }
      let t0 = (lo + hi) / 2, t1 = Math.min(cap, t0 * 1.03);
      let f0 = polyLen(build(t0)) - hemTarget, f1 = polyLen(build(t1)) - hemTarget;
      for (let i = 0; i < 8 && Math.abs(f1) > 0.005 && Math.abs(f1 - f0) > 1e-9; i++) {
        const t2 = Math.max(0, Math.min(cap, t1 - (f1 * (t1 - t0)) / (f1 - f0)));
        t0 = t1; f0 = f1; t1 = t2; f1 = polyLen(build(t1)) - hemTarget;
      }
      th = t1;
    }
  }
  const hem = build(th);
  // the end slash lines are the seams (fitted to the elbow line first, if any), squared off at the join
  const nh = hem.length - 1;
  const leftSeam = squareStart(elbow ? roundCorner([joinPts[0], base[0], hem[0]]) : [joinPts[0], hem[0]]);
  const rightSeam = squareStart(elbow ? roundCorner([joinPts[nj], base[nb], hem[nh]]) : [joinPts[nj], hem[nh]]);
  // a ring part-way down the flare (for the 3D view)
  const ringAt = (f) => polyLen(base.map((b, i) => { const a = th * (2 * u[i] - 1), l = f * len0[i]; return [b[0] + l * Math.sin(a), b[1] + l * Math.cos(a)]; }));
  const liftCm = Math.max(0, len0[0] - dist(base[0], hem[0]));
  return { leftSeam, rightSeam, hem, cx, thetaDeg: (th * 180) / Math.PI, capDeg: (cap * 180) / Math.PI, reached: polyLen(hem) >= hemTarget - 0.05, ringAt, liftCm };
}
/** Smallest radius (cm) of a cubic Bézier, overall and over its first `startCm`; 0 if it bends both ways (an S). */
function bezierRadii(p0, p1, p2, p3, startCm, n = 32) {
  let m = Infinity, m0 = Infinity, sign = 0, s = 0, prev = p0;
  for (let j = 0; j <= n; j++) {
    const t = j / n, u = 1 - t, pt = bezier(p0, p1, p2, p3, t);
    s += dist(prev, pt); prev = pt;
    const d1 = [3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]), 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1])];
    const d2 = [6 * u * (p2[0] - 2 * p1[0] + p0[0]) + 6 * t * (p3[0] - 2 * p2[0] + p1[0]), 6 * u * (p2[1] - 2 * p1[1] + p0[1]) + 6 * t * (p3[1] - 2 * p2[1] + p1[1])];
    const cr = d1[0] * d2[1] - d1[1] * d2[0], sp = len(d1);
    if (Math.abs(cr) < 1e-9) continue;
    if (sign && Math.sign(cr) !== sign) return { min: 0, start: 0 };
    sign = Math.sign(cr);
    const R = (sp * sp * sp) / Math.abs(cr);
    m = Math.min(m, R);
    if (s <= startCm) m0 = Math.min(m0, R);
  }
  return { min: m, start: m0 };
}
/**
 * True the start of a spread hem to its seam, as a pattern cutter redraws it: from
 * the seam end (raised up the seam by at most `liftCm`) the hem is redrawn as one
 * smooth curve (a cubic) that leaves the seam at a right angle and runs into the
 * spread hem tangentially, bending one way only. The run-in point (up to
 * `maxShare` of the hem along), the lift and the handles are chosen so the
 * tightest bend is as gentle as it can be, and over the first squareRunCm at
 * least squareRunFlatter × gentler still (the hem stays square to the seam there).
 * Returns the new hem (same direction).
 */
function trueHemStart(hem, dir, maxShare, liftCm = 0) {
  const H = polyLen(hem);
  let sq = [dir[1], -dir[0]];
  if (sq[0] * (hem[1][0] - hem[0][0]) + sq[1] * (hem[1][1] - hem[0][1]) < 0) sq = mul(sq, -1);
  const tangentAt = (i) => unit(sub(hem[Math.min(i + 1, hem.length - 1)], hem[Math.max(i - 1, 0)]));
  // already square: leave it
  if (Math.abs(tangentAt(1)[0] * dir[0] + tangentAt(1)[1] * dir[1]) < Math.sin((0.5 * Math.PI) / 180)) return hem;
  const F = [0.2, 0.32, 0.44, 0.56, 0.68, 0.8], D = SLEEVE_DEFAULTS.flare;
  let best = null;
  for (const lift of liftCm > 0 ? [0, 0.5, 1].map((f) => f * liftCm) : [0]) {
    const Q = sub(hem[0], mul(dir, lift));
    let acc = 0;
    for (let i = 1; i < hem.length - 1; i++) {
      acc += dist(hem[i - 1], hem[i]);
      if (acc > maxShare * H + 1e-9) break;
      if (acc < 0.05 * H || i % 3) continue;
      // a curve leaving Q square to the seam and running into the hem at P along its tangent: it rounds
      // the corner Q → X → P, where X is where the line square to the seam meets the hem's tangent at P
      const P = hem[i], T = tangentAt(i), X = lineIntersect(Q, sq, P, T);
      if (!X || (X[0] - Q[0]) * sq[0] + (X[1] - Q[1]) * sq[1] <= 0 || (P[0] - X[0]) * T[0] + (P[1] - X[1]) * T[1] <= 0) continue;
      for (const fa of F) for (const fb of F) {
        const c1 = lerp(Q, X, fa), c2 = lerp(P, X, fb / 0.8);
        const rr = bezierRadii(Q, c1, c2, P, D.squareRunCm), R = Math.min(rr.min, rr.start / D.squareRunFlatter);
        if (!best || R > best.R) best = { R, i, Q, c1, c2 };
      }
    }
  }
  if (!best || best.R <= 0) return hem;
  const { Q } = best, P = hem[best.i], k = Math.max(8, Math.ceil(dist(Q, P) / 0.4)), out = [];
  for (let j = 0; j < k; j++) out.push(bezier(Q, best.c1, best.c2, P, j / k));
  return [...out, ...hem.slice(best.i)];
}
/** True both ends of a spread hem to their seams (see trueHemStart). The raw hem is symmetric, so both seams end up the same length. */
function trueHemEnds(hem, dirL, dirR, maxShare, liftCm = 0) {
  const left = trueHemStart(hem, dirL, maxShare, liftCm);
  return trueHemStart(left.slice().reverse(), dirR, maxShare, liftCm).reverse();
}
/** Plain words on how a spread sleeve's hem was trued (see flareBody). */
function trueNote(body, level = true) {
  const lift = body.liftCm >= 0.05 ? ` The underarm seam is ${fmt(body.liftCm)} cm shorter than a plain sleeve's: the underarm is on the bias and drops in wear.` : '';
  return `${level ? 'The slash lines keep their length, so the hem hangs level across the arm. ' : ''}Near the underarm the hem is redrawn as a smooth curve, square to the seam, so there is no point or dip once sewn.${lift}`;
}
/** Round the corner of a 3-point seam (where the fitted part turns into the flare) over up to 3 cm each way (a larger blend would shorten the underarm noticeably). */
function roundCorner([t, e, h]) {
  const R = Math.min(3, 0.4 * dist(t, e), 0.4 * dist(e, h));
  const a = add(e, mul(unit(sub(t, e)), R)), b = add(e, mul(unit(sub(h, e)), R));
  const q = [];
  for (let i = 0; i <= 8; i++) { const v = i / 8, w = 1 - v; q.push([w * w * a[0] + 2 * w * v * e[0] + v * v * b[0], w * w * a[1] + 2 * w * v * e[1] + v * v * b[1]]); }
  return [t, ...q, h];
}

function textLabels(lines, at, step = 0.75) {
  return lines.map((t, i) => ({ text: t, at: [at[0], at[1] + i * step], size: i === 0 ? 'title' : undefined }));
}

export function draftSleeve(input) {
  // a designed sleeve (draftModule with a cut passes the resolved cut as `design`): see draftDesignedSleeve
  if (input && typeof input === 'object' && input.design && typeof input.design === 'object') return draftDesignedSleeve(input);
  try {
    const r = resolveUpperInput(input);
    if (!r.ok) return r;
    const inp = input || {};
    const opts = { ...SLEEVE_OPTION_DEFAULTS, ...(inp.options && typeof inp.options === 'object' ? inp.options : {}) };
    if (!SLEEVE_OPTIONS.length.includes(opts.length)) return refuse('options.length', "Sleeve length must be 'elbow' or 'wrist'.");
    if (!SLEEVE_OPTIONS.shape.includes(opts.shape)) return refuse('options.shape', "Sleeve shape must be 'straight', 'bell', 'bishop' or 'puff'.");
    const D = SLEEVE_DEFAULTS, SA = r.SA, cap = D.join.capLengthCm;
    const J = joinCircumference('sleeve', r.bandId);
    const jl = sleeveJoinLine(J);
    const rise = jl.riseCm, Wj = jl.widthCm;
    const F = r.frame;
    const upperArm = F.upperArm;
    const elbowG = r.mode === 'measure' && isNum(r.body.elbow) ? r.body.elbow : D.elbowGirth(upperArm);
    const wristG = r.mode === 'measure' && isNum(r.body.wrist) ? r.body.wrist : D.wristGirth(upperArm);
    // made to measure keeps its room to grow in a close cuff or band too: the arm grows with the bust
    const armGrow = r.mode === 'measure' ? DERIVED.upperArm(madeToMeasureGirths({ bust: 0 })) - DERIVED.upperArm({ bust: 0 }) : 0;
    const bandGrow = opts.length === 'wrist' ? D.wristGirth(upperArm + armGrow) - D.wristGirth(upperArm) : D.elbowGirth(upperArm + armGrow) - D.elbowGirth(upperArm);
    const armLength = F.armLength;
    const elbowFromSP = D.elbowFromShoulder * armLength;
    const wristLen = armLength + D.bendEaseCm - cap;               // join → wrist along the top of the arm
    const elbowLen = elbowFromSP + D.elbowBelowCm - cap;           // join → just below the elbow
    const L = opts.length === 'wrist' ? wristLen : elbowLen;
    const elbowD = elbowFromSP - cap;                              // elbow position below the join
    const notes = [], warnings = [...r.warnings];
    const x0 = 0;
    const joinPts = jl.points.map(([x, y]) => [x + x0, y]);
    const cx = x0 + Wj / 2;
    const pieces = [];
    let hemCirc, rings, bodyInfo = {};
    const label = `${opts.length === 'wrist' ? 'Full-length' : 'Elbow-length'} ${opts.shape} sleeve`;
    const bandTxt = r.mode === 'band' ? `Band ${r.bandId}` : `Made to measure (band ${r.bandId} join)`;

    const mainPiece = ({ id, name, top, seamsHem, cutCopies, extraLabels = [], topEdge = 'join', grain }) => {
      const { leftSeam, rightSeam, hem } = seamsHem;
      const edges = [
        { name: topEdge, pts: top, allowance: SA },
        { name: 'underarm-front', pts: rightSeam, allowance: SA },
        { name: 'hem', pts: hem.slice().reverse(), allowance: SA },
        { name: 'underarm-back', pts: leftSeam.slice().reverse(), allowance: SA },
      ];
      const bb = bboxOf([...top, ...hem]);
      return buildPiece({
        id, name, cut: `Cut ${cutCopies} in each fabric (a pair)`, copies: cutCopies, onFold: false, edges,
        grainline: grain || { from: [cx, Math.max(4, bb.height * 0.12)], to: [cx, bb.height * 0.85] },
        notches: [top[Math.floor(top.length / 2)], hem[Math.floor(hem.length / 2)]],
        labels: [
          ...textLabels([name.toUpperCase(), `Cut ${cutCopies} in each fabric (a pair) — side 1 print, side 2 plain`, bandTxt, ...extraLabels], [cx - Math.min(9, Wj * 0.3), Math.max(6, bb.height * 0.28)]),
          { text: 'BACK', at: [leftSeam[0][0] + 1, rise + 2.5], size: 'small' },
          { text: 'FRONT', at: [rightSeam[0][0] - 3, rise + 2.5], size: 'small' },
        ],
      });
    };

    if (opts.shape === 'straight') {
      const girth = opts.length === 'wrist' ? wristG : elbowG;
      hemCirc = opts.length === 'wrist' ? Math.max(wristG + D.ease.wristCm, D.handPassCm) : elbowG + D.ease.elbowCm;
      if (hemCirc > J) {
        hemCirc = J;
        warnings.push(`Your ${opts.length} (${fmt(girth)} cm) plus ease is more than the ${fmt(J)} cm join, so this straight sleeve is a plain ${fmt(J)} cm tube with no taper — it may feel snug at the ${opts.length}.`);
      }
      notes.push(`Straight sleeve tapered from the ${fmt(J)} cm join to a ${fmt(hemCirc)} cm hem (${opts.length} girth ${fmt(girth)} cm + ease${hemCirc <= D.handPassCm + 1e-9 && opts.length === 'wrist' ? `, never under ${D.handPassCm} cm so the hand slides through` : ''}); the hem is squared to the underarm seam.`);
      const body = sleeveBody({ joinPts, joinW: Wj, rise, x0, L, hemCirc });
      pieces.push(mainPiece({ id: 'sleeve', name: 'Sleeve', top: joinPts, seamsHem: body, cutCopies: 2,
        extraLabels: [`Join ${fmt(J)} cm · hem ${fmt(hemCirc)} cm · ${fmt(L)} cm long`] }));
      rings = [{ d: 0, circ: J }];
      if (opts.length === 'wrist' && elbowD > 0 && elbowD < L) rings.push({ d: r1(elbowD), circ: r1(J + (hemCirc - J) * (elbowD / L)) });
      rings.push({ d: r1(L), circ: r1(hemCirc) });
    } else if (opts.shape === 'bell') {
      let elbow = null, target;
      if (opts.length === 'wrist') {
        const ew = Math.min(Wj, elbowG + D.bell.wristElbowEaseCm);
        elbow = { y: elbowD, width: ew };
        target = D.bell.wristHemFactor * J;
      } else target = D.bell.elbowHemFactor * J;
      const body = flareBody({ joinPts, L, hemTarget: target, elbow, ...(elbow ? { maxSpreadDeg: D.bell.wristMaxSpreadDeg } : {}) });
      hemCirc = polyLen(body.hem); // what the paper pattern really gives
      pieces.push(mainPiece({ id: 'sleeve', name: 'Sleeve', top: joinPts, seamsHem: body, cutCopies: 2,
        extraLabels: [`Join ${fmt(J)} cm · hem ${fmt(hemCirc)} cm · ${fmt(L)} cm long`] }));
      notes.push(elbow
        ? `Bell sleeve: fitted to the elbow (${fmt(elbow.width)} cm there), then slashed and spread from the hem to a ${fmt(hemCirc)} cm hem. ${trueNote(body)}`
        : `Bell sleeve slashed and spread from the hem (pivoting on the join) to a ${fmt(hemCirc)} cm hem at the elbow. ${trueNote(body)}`);
      if (!body.reached) {
        notes.push(elbow
          ? `The bell's spread is capped at ${fmt(body.capDeg, 0)}° at the underarm seam, so it stays a bell in every band rather than a flounce: the hem is ${fmt(hemCirc)} cm rather than ${fmt(target)} cm.`
          : `The flare is limited to a ${fmt(body.capDeg, 0)}° spread at the underarm seam on this short a sleeve, so the hem is ${fmt(hemCirc)} cm rather than ${fmt(target)} cm.`);
      }
      rings = [{ d: 0, circ: J }];
      const d0 = elbow ? elbowD : 0;
      if (elbow) rings.push({ d: r1(elbowD), circ: r1(elbow.width) });
      rings.push({ d: r1(d0 + 0.5 * (L - d0)), circ: r1(body.ringAt(0.5)) });
      rings.push({ d: r1(L), circ: r1(hemCirc) });
      bodyInfo = { spreadDeg: r1(body.thetaDeg), underarmSeamCm: r1(polyLen(body.rightSeam)), underarmShorterCm: r1(body.liftCm) };
    } else if (opts.shape === 'bishop') {
      const cuffH = D.bishop.cuffCm[opts.length];
      const cuffCirc = Math.max((opts.length === 'wrist' ? wristG : elbowG) + bandGrow + D.bishop.cuffEaseCm[opts.length], D.handPassCm);
      const target = Math.max((opts.length === 'wrist' ? D.bishop.wristBodyFactor : D.bishop.elbowBodyFactor) * J, D.bishop.minGatherRatio * cuffCirc);
      const blouse = D.bishop.blouseCm[opts.length];
      const Lb = L - cuffH;
      const body = flareBody({ joinPts, L: Lb, hemTarget: target, blouse });
      const gathered = polyLen(body.hem);
      pieces.push(mainPiece({ id: 'sleeve', name: 'Sleeve', top: joinPts, seamsHem: body, cutCopies: 2,
        extraLabels: [`Join ${fmt(J)} cm · gather hem ${fmt(gathered)} → ${fmt(cuffCirc)} cm`] }));
      pieces.push(bandPiece({ id: 'cuff', name: opts.length === 'wrist' ? 'Cuff' : 'Elbow band', circ: cuffCirc, h: cuffH, SA }));
      hemCirc = cuffCirc;
      bodyInfo = { cuffCm: r1(cuffCirc), cuffHeightCm: cuffH, gatheredHemCm: r1(gathered), spreadDeg: r1(body.thetaDeg), underarmSeamCm: r1(polyLen(body.rightSeam)), underarmShorterCm: r1(body.liftCm) };
      notes.push(`Bishop sleeve: plain at the ${fmt(J)} cm join, slashed and spread from the hem to ${fmt(gathered)} cm, which is gathered into a ${fmt(cuffCirc)} cm × ${fmt(cuffH)} cm ${opts.length === 'wrist' ? 'cuff' : 'elbow band'} (wide enough for the hand to slide through, so no placket). The hem is up to ${fmt(blouse)} cm longer behind the elbow so it blouses over the band. ${trueNote(body, false)}`);
      if (!body.reached) notes.push(`The fullness is limited to a ${fmt(body.capDeg, 0)}° spread at the underarm seam on this short a sleeve (${fmt(gathered)} cm rather than ${fmt(target)} cm to gather).`);
      rings = [{ d: 0, circ: J }, { d: r1(Lb * 0.55), circ: r1(body.ringAt(0.55)) }, { d: r1(Lb - 1.5), circ: r1(0.85 * gathered) }, { d: r1(Lb), circ: r1(cuffCirc) }, { d: r1(L), circ: r1(cuffCirc) }];
    } else { // puff
      const P = D.puff, bh = P.joinBandCm, hbh = P.hemBandCm[opts.length];
      const hemBand = Math.max((opts.length === 'wrist' ? wristG : elbowG) + bandGrow + P.hemBandEaseCm[opts.length], D.handPassCm);
      // join band: top = join line, bottom = the same line bh lower (same length)
      const top = joinPts, bottom = joinPts.map(([x, y]) => [x, y + bh]);
      pieces.push(buildPiece({
        id: 'join-band', name: 'Join band', cut: 'Cut 2 in each fabric (a pair)', copies: 2, onFold: false,
        edges: [
          { name: 'join', pts: top, allowance: SA },
          { name: 'underarm-front', pts: [top[top.length - 1], bottom[bottom.length - 1]], allowance: SA },
          { name: 'gathers', pts: bottom.slice().reverse(), allowance: SA },
          { name: 'underarm-back', pts: [bottom[0], top[0]], allowance: SA },
        ],
        // the same grain as the sleeve (down the arm), as the layout lays it: a short arrow across the band at its centre
        grainline: { from: [cx + 4, 0.35], to: [cx + 4, bh - 0.35] },
        notches: [top[Math.floor(top.length / 2)], bottom[Math.floor(bottom.length / 2)]],
        labels: [{ text: `JOIN BAND · cut 2 in each fabric · join ${fmt(J)} cm`, at: [x0 + 2, rise + bh * 0.6], size: 'small' }],
      }));
      // puff body: its top follows the band's lower edge (the join curve: ends `rise` lower than the
      // centre), widened by topFactor for the gathers and lifted crownLiftCm more at the centre.
      const Wt = P.topFactor * Wj; // flat width of the sleeve top before gathering
      const R = rise + P.crownLiftCm;
      const bodyLen = L - bh - hbh + P.extraLengthCm[opts.length]; // centre length, before the lift
      const bcx = Wt / 2, ns = 32;
      // samples bunch up towards the ends (as on the join line), so the crown really is level where the seams leave it
      const bunch = (t) => t - (0.6 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
      const crown = Array.from({ length: ns + 1 }, (_, i) => { const x = Wt * bunch(i / ns); return [x, (R * (1 + Math.cos((2 * Math.PI * x) / Wt))) / 2]; });
      const hemW = hemBand * P.hemFactor; // flat hem width before gathering
      const Hy = bodyLen + P.crownLiftCm;
      const hl = [bcx - hemW / 2, Hy], hr = [bcx + hemW / 2, Hy];
      // underarm seams leave the level crown square (straight down) and turn into a straight line to the hem;
      // (the hem is squared to them below)
      // the hem: an arc centred where the two seam lines meet, through the centre hem point (hemDrop below the
      // hem line, for the puff), so it leaves both seams square: worn, the lower sleeve is a cone and its hem a
      // level ring. The seams run on (or stop) where they meet it.
      const hemDrop = 2, cL = crown[0], cR = crown[crown.length - 1];
      const arc0 = hemArc(bcx, Hy + hemDrop, cL, unit(sub(hl, cL)), cR, unit(sub(hr, cR)));
      const seamL = squareStart([cL, arc0[0]]), seamR = squareStart([cR, arc0[arc0.length - 1]]);
      const hem = arc0;
      const Hc = hem[Math.floor(hem.length / 2)];
      pieces.push(buildPiece({
        id: 'sleeve', name: 'Sleeve (puff)', cut: 'Cut 2 in each fabric (a pair)', copies: 2, onFold: false,
        edges: [
          { name: 'gathers-top', pts: crown, allowance: SA },
          { name: 'underarm-front', pts: seamR, allowance: SA },
          { name: 'hem', pts: hem.slice().reverse(), allowance: SA },
          { name: 'underarm-back', pts: seamL.slice().reverse(), allowance: SA },
        ],
        grainline: { from: [bcx, 5], to: [bcx, Hy - 5] },
        notches: [[bcx, 0], Hc],
        labels: textLabels(['SLEEVE (PUFF)', 'Cut 2 in each fabric (a pair) — side 1 print, side 2 plain', bandTxt,
          `Gather top ${fmt(polyLen(crown))} → ${fmt(J)} cm band`, `Gather hem ${fmt(polyLen(hem))} → ${fmt(hemBand)} cm band`], [bcx - 9, Math.max(R + 4, Hy * 0.3)]),
      }));
      pieces.push(bandPiece({ id: 'hem-band', name: opts.length === 'wrist' ? 'Wrist band' : 'Elbow band', circ: hemBand, h: hbh, SA }));
      hemCirc = hemBand;
      bodyInfo = { joinBandCm: bh, hemBandCm: r1(hemBand), hemBandHeightCm: hbh, gatheredTopCm: r1(polyLen(crown)), gatheredHemCm: r1(polyLen(hem)) };
      notes.push(`Puff sleeve: a ${fmt(bh)} cm join band carries the ${fmt(J)} cm join exactly; the sleeve top (${fmt(polyLen(crown))} cm, the band's curve widened and lifted ${fmt(P.crownLiftCm)} cm at the shoulder) is gathered into the band and the hem (${fmt(polyLen(hem))} cm) into a ${fmt(hemBand)} cm × ${fmt(hbh)} cm ${opts.length} band. ${fmt(P.extraLengthCm[opts.length])} cm extra length makes the puff.`);
      const mid = bh + (L - bh - hbh) * 0.4;
      rings = [{ d: 0, circ: J }, { d: bh, circ: J }, { d: r1(mid), circ: r1(Math.min(polyLen(crown), J * 1.45)) }, { d: r1(L - hbh), circ: r1(hemBand) }, { d: r1(L), circ: r1(hemBand) }];
    }

    notes.unshift(
      `Sleeve extension for the standard sleeve join, band ${r.bandId}: the top edge is the standard join curve, exactly ${fmt(J, 2)} cm (${fmt(Wj)} cm across, ends ${fmt(rise)} cm lower than the centre), the same curve as the bodice's cap-sleeve hem.`,
      `Length ${fmt(L)} cm from the join along the top of the arm (arm length ${fmt(armLength)} cm${opts.length === 'wrist' ? ` + ${fmt(D.bendEaseCm)} cm bend ease` : `: elbow ${fmt(elbowFromSP)} cm below the shoulder point + ${fmt(D.elbowBelowCm)} cm`} − the ${fmt(cap)} cm cap). One-piece sleeve, seam under the arm.`,
      `Reversible: cut every piece in both fabrics, make two complete sleeves, put one inside the other wrong sides together and bag out the hem; the join edge is closed with the separating zip tape sandwiched between the layers. Zip: no. 3 reversible separating zip, ${fmt(J)} cm, opening at the underarm seam.`,
      `Seam allowance ${fmt(SA)} cm on every edge (bagged out, so no hem allowance is needed).`,
    );
    notes.push(...r.joinNotes);
    if (r.mode === 'band') notes.push(`Band sleeves are drafted on the band's upper arm (${fmt(upperArm)} cm); the length is drafted from your arm (${fmt(armLength)} cm).`);
    if (hemCirc < D.handPassCm - 1e-9) warnings.push(`The ${fmt(hemCirc)} cm hem is too small for most hands — add a placket or choose a wider shape.`);
    const total = L + cap;
    if (total < 0.15 * F.height || total > 0.42 * F.height) warnings.push(`A sleeve reaching ${fmt(total)} cm below the shoulder is unusual for a height of ${fmt(F.height)} cm — check the arm length.`);

    const draft = {
      kind: 'sleeve', label, band: r.bandId, fitMode: r.mode, draftGirths: { upperArm: r1(upperArm), ...r.draftGirths },
      options: { length: opts.length, shape: opts.shape },
      pieces, reversible: true,
      joins: [{ join: 'sleeve', side: 'attaches', circumferenceCm: J, zipLengthCm: J, count: 2 }],
      adjusters: [],
      summary: {
        lengthCm: r1(L), fromShoulderCm: r1(total), topCircumferenceCm: J, hemCircumferenceCm: r1(hemCirc),
        joinWidthCm: r1(Wj), joinRiseCm: rise, upperArmCm: r1(upperArm), elbowCm: r1(elbowG), wristCm: r1(wristG),
        armLengthCm: r1(armLength), ...bodyInfo,
      },
      shape3d: { type: 'sleeve', anchor: 'join:sleeve', rings, shape: opts.shape, length: opts.length },
      notes, warnings,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The sleeve could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

/**
 * A straight band (cuff / hem band): finished circumference × height, seamed into a ring. Drawn
 * with its length down the page, as the cutting layout lays it, so its grain runs round the arm
 * (along the band, the firm way) and the printed grainline agrees with the layout.
 */
function bandPiece({ id, name, circ, h, SA }) {
  const pts = [[0, 0], [h, 0], [h, circ], [0, circ]];
  return buildPiece({
    id, name, cut: 'Cut 2 in each fabric', copies: 2, onFold: false,
    edges: [
      { name: 'end-front', pts: [pts[0], pts[1]], allowance: SA },
      { name: 'bottom', pts: [pts[1], pts[2]], allowance: SA },
      { name: 'end-back', pts: [pts[2], pts[3]], allowance: SA },
      { name: 'top', pts: [pts[3], pts[0]], allowance: SA },
    ],
    grainline: { from: [h * 0.72, Math.min(circ * 0.55, circ - 6)], to: [h * 0.72, circ - 2] },
    notches: [[0, circ / 2], [h, circ / 2]],
    labels: [
      { text: `${name.toUpperCase()} · cut 2 in each fabric`, at: [h * 0.3, 1.5], rotate: 90, size: 'small' },
      { text: `${fmt(circ)} × ${fmt(h)} cm finished · top edge to sleeve`, at: [h * 0.3 + 0.6, 1.5], rotate: 90, size: 'small' },
    ],
  });
}

// ===========================================================================
// DESIGNED SLEEVE: the generic ring-profile drafter (final plan 3.3)
//
// A sleeve is a list of rings below the join, each a multiple of the join J (design-spec.js
// SLEEVE_SHAPES: the named profiles are presets of these numbers, 'custom' gives them directly):
// the join (J, the standard curve), the elbow, the wrist (the volume just above the hem) and
// the hem. One piece, seam under the arm: its flat width at each ring's level IS that ring
// (a one-piece sleeve's width across is its circumference), the underarm seams run through
// those widths on a smooth monotone curve, leave the join square and meet a hem arc square.
// Where the hem is much smaller than the ring above it, the volume is gathered (or pleated)
// into a band; a cuff band takes the bottom of the sleeve; a puff with gathered folds is
// gathered at the top into a join band. Lengths: elbow, three-quarter (halfway from the
// elbow to the wrist), wrist, hand (wrist + 6 cm with a thumb loop). A ring under 23 cm below
// the elbow gets a 10 cm wrist split with snaps (a straight or gauntlet sleeve keeps the
// 23 cm hand opening instead). sides left or right: one sleeve, cut 1, join count 1.
// ===========================================================================

export const SLEEVE_DESIGN = Object.freeze({
  threeQuarterShare: 0.5,      // three-quarter: this share of the way from the elbow to the wrist
  handExtraCm: 6,              // hand length: the wrist + 6 cm, with a thumb loop
  thumbLoop: Object.freeze({ widthCm: 1.2, lengthCm: 7 }),
  wristSplit: Object.freeze({ lengthCm: 10, snaps: 3, underlapCm: 2 }),
  zone: Object.freeze({ share: 0.25, minCm: 5, maxCm: 10 }), // run from the last ring to the hem
  maxSeamDeg: 70,              // a flaring underarm seam leans out at most this much (the run grows instead)
  gatherBelow: 0.85,           // a hem under this share of the ring above it is gathered into a band
  bandCm: 4,                   // a gathered hem with no cuff is finished in a 4 cm band
  minEase: Object.freeze({ elbow: 4, wrist: 5, band: 6, hand: 4 }), // a ring is never under the arm + this
  puff: Object.freeze({ topFactor: 1.4, joinBandCm: 3, crownLiftCm: 3 }),
});

/** Monotone cubic through (xs, ys) (Fritsch–Carlson): no overshoot between rings. */
function pchip(xs, ys) {
  const n = xs.length, h = [], dl = [], m = new Array(n).fill(0);
  for (let i = 0; i < n - 1; i++) { h.push(xs[i + 1] - xs[i]); dl.push((ys[i + 1] - ys[i]) / h[i]); }
  m[0] = dl[0]; m[n - 1] = dl[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / dl[i - 1] + (h[i] + 2 * h[i - 1]) / dl[i]);
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const t = clamp((x - xs[i]) / h[i], 0, 1), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h[i] * m[i + 1];
  };
}

function draftDesignedSleeve(input) {
  try {
    const r = resolveUpperInput(input);
    if (!r.ok) return r;
    const ds = input.design.sleeve, X = SLEEVE_DESIGN, D = SLEEVE_DEFAULTS;
    const drape = ['crisp', 'medium', 'fluid'].includes(input.drape) ? input.drape : 'medium';
    const SA = r.SA, cap = D.join.capLengthCm, F = r.frame;
    const J = joinCircumference('sleeve', r.bandId), jl = sleeveJoinLine(J), rise = jl.riseCm, Wj = jl.widthCm, cx = Wj / 2;
    const upperArm = F.upperArm;
    const elbowG = r.mode === 'measure' && isNum(r.body.elbow) ? r.body.elbow : D.elbowGirth(upperArm);
    const wristG = r.mode === 'measure' && isNum(r.body.wrist) ? r.body.wrist : D.wristGirth(upperArm);
    const armGrow = r.mode === 'measure' ? DERIVED.upperArm(madeToMeasureGirths({ bust: 0 })) - DERIVED.upperArm({ bust: 0 }) : 0;
    const wristGrow = D.wristGirth(upperArm + armGrow) - D.wristGirth(upperArm);
    const elbowFromSP = D.elbowFromShoulder * F.armLength;
    const elbowD = elbowFromSP - cap, wristLen = F.armLength + D.bendEaseCm - cap, elbowLen = elbowD + D.elbowBelowCm;
    const L = { elbow: elbowLen, 'three-quarter': elbowLen + X.threeQuarterShare * (wristLen - elbowLen), wrist: wristLen, hand: wristLen + X.handExtraCm }[ds.length];
    const sh = ds.shape, single = ds.sides !== 'both', sideWord = single ? ds.sides : '';
    const warnings = [...r.warnings], notes = [], pending = [];
    const bandTxt = r.mode === 'band' ? `Band ${r.bandId}` : `Made to measure (band ${r.bandId} join)`;
    const cutWords = single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric (a pair)';

    // ---- rings: [{at, d, circ}] below the join (d along the top of the arm from the join) ----
    const zone = ds.length === 'hand' ? X.handExtraCm : clamp(X.zone.share * (L - (ds.length === 'elbow' ? 0 : elbowD)), X.zone.minCm, X.zone.maxCm);
    const rings = [];
    const minRing = (at) => (at === 'elbow' ? elbowG + X.minEase.elbow : at === 'wrist' ? wristG + wristGrow + X.minEase.wrist : wristG + wristGrow + X.minEase.hand);
    if (ds.length === 'elbow') rings.push({ at: 'elbow', d: L - zone, ratio: sh.elbow });
    else {
      if (elbowD < L - zone - 3) rings.push({ at: 'elbow', d: elbowD, ratio: sh.elbow });
      const dW = ds.length === 'hand' ? wristLen : L - zone;
      const ratioW = ds.length === 'three-quarter' ? sh.elbow + (sh.wrist - sh.elbow) * clamp((dW - elbowD) / (wristLen - elbowD), 0, 1) : sh.wrist;
      rings.push({ at: 'wrist', d: dW, ratio: ratioW });
    }
    rings.push({ at: 'hem', d: L, ratio: sh.hem });
    let split = false;
    const handPass = D.handPassCm, keepsOpening = ['straight', 'gauntlet'].includes(ds.profile);
    for (const rg of rings) {
      rg.circ = rg.ratio * J;
      // an elbow-length hem sits just below the elbow: it is never under the elbow's own minimum
      // (the wrist minimum let a straight elbow sleeve close to 23 cm and gape at its seam)
      const lo = ds.length === 'elbow' && rg.at === 'hem' ? Math.max(minRing('hem'), minRing('elbow')) : minRing(rg.at);
      if (rg.circ < lo) { rg.circ = lo; rg.clamped = true; }
      if (rg.d > elbowD && rg.circ < handPass - 1e-9) {
        if (keepsOpening || rg.at !== 'hem' && L - rg.d > X.wristSplit.lengthCm) { rg.circ = handPass; rg.clamped = true; }
        else split = true;
      }
    }
    // a band (gathered hem or cuff) keeps the hand opening itself, as the bishop's cuff does
    const banded = ds.cuff.type !== 'none' || rings[rings.length - 1].circ < X.gatherBelow * (rings.length > 1 ? rings[rings.length - 2].circ : J);
    if (banded && rings[rings.length - 1].d > elbowD && rings[rings.length - 1].circ < handPass) { rings[rings.length - 1].circ = handPass; rings[rings.length - 1].clamped = true; split = false; }
    if (rings.some((x) => x.clamped)) notes.push(`Some rings are held at the arm's size plus room to move${keepsOpening ? `, and the hand opening at ${handPass} cm` : ''}: the drafted rings are the ones the 3D shows.`);
    const hemRing = rings[rings.length - 1], above = rings.length > 1 ? rings[rings.length - 2] : { circ: J, d: 0 };
    // ---- the bottom: gathered into a band, a cuff band, or an open hem ----
    const gathered = hemRing.circ < X.gatherBelow * above.circ;
    const cuffBand = ds.cuff.type !== 'none'; // a flared cuff (a 3D concept) drafts as a band
    const bandH = cuffBand ? ds.cuff.lenCm : gathered ? X.bandCm : 0;
    const bodyEnd = L - bandH;
    const endCirc = gathered ? above.circ : hemRing.circ;
    // ---- top: the join curve, or for a gathered puff a widened crown under a join band ----
    const puffTop = ds.profile === 'puff' && ds.folds === 'gathered';
    const P = X.puff, bh = puffTop ? P.joinBandCm : 0;
    let top, topW, topY;
    if (puffTop) {
      topW = P.topFactor * Wj; const Rr = rise + P.crownLiftCm;
      const bunch = (t) => t - (0.6 * Math.sin(2 * Math.PI * t)) / (2 * Math.PI);
      top = Array.from({ length: 33 }, (_, i) => { const x = topW * bunch(i / 32); return [x - (topW - Wj) / 2, (Rr * (1 + Math.cos((2 * Math.PI * x) / topW))) / 2 + bh - P.crownLiftCm]; });
      topY = top[0][1];
    } else { top = jl.points.map((p) => p.slice()); topW = Wj; topY = rise; }
    // ---- seams through the ring widths (flat width = circumference), leaving the top square ----
    const knots = [[topY, topW / 2]];
    for (const rg of rings) { if (rg.at === 'hem' || rg.d >= bodyEnd - 1) continue; if (rg.d > knots[knots.length - 1][0] + 2) knots.push([rg.d, rg.circ / 2]); }
    // the run to the bottom: a flare never leans out more than maxSeamDeg
    const last = knots[knots.length - 1];
    let yEnd = bodyEnd;
    const spread = endCirc / 2 - last[1];
    const minRun = spread > 0 ? spread / Math.tan((X.maxSeamDeg * Math.PI) / 180) : 0;
    if (yEnd - last[0] < minRun) {
      if (knots.length > 1) knots.pop();
      if (yEnd - knots[knots.length - 1][0] < minRun) warnings.push('The flare is very sudden: the underarm seam is held at its steepest and the sleeve flares a little higher up.');
    }
    const halfAt = (bottomHalf) => pchip([...knots.map((k) => k[0]), yEnd], [...knots.map((k) => k[1]), bottomHalf]);
    // the seams follow the rings down to the last one, then run straight to a hem arc square to both
    // (centred where the two seam lines meet, so the underarm of a flare is shorter and nothing folds back)
    const buildBody = (bottomHalf) => {
      const f = halfAt(bottomHalf), yK = knots[knots.length - 1][0], ys = [];
      for (let y = topY; y < yK - 1e-9; y += 1) ys.push(y);
      ys.push(yK);
      const left = ys.map((y) => [cx - f(y), y]), right = ys.map((y) => [cx + f(y), y]);
      const kl = left[left.length - 1], kr = right[right.length - 1];
      if (bottomHalf <= kr[0] - cx + 1e-9) {
        // narrowing: the cone's own hem, an arc centred where the seam lines meet below
        const tl = unit(sub([cx - bottomHalf, yEnd], kl)), tr = unit(sub([cx + bottomHalf, yEnd], kr));
        const hem = hemArc(cx, yEnd, kl, tl, kr, tr);
        return { left: [...left, hem[0]], right: [...right, hem[hem.length - 1]], hem };
      }
      // flaring: the hem is level across the arm and turns up over a 4 cm radius to leave each seam square
      // (a cone's own arc would rise above the last ring on a sudden flare); the underarm hangs a little lower
      let th = Math.atan2(bottomHalf - (kr[0] - cx), yEnd - kr[1]), E = null, A = null, R = 4;
      for (let it = 0; it < 6; it++) {
        R = Math.min(4, 0.8 * bottomHalf / Math.max(1e-6, Math.sin(th) + 0.25));
        E = [cx + bottomHalf, yEnd - R * (1 - Math.cos(th))];
        A = [E[0] - R * Math.sin(th), yEnd];
        th = Math.atan2(E[0] - kr[0], E[1] - kr[1]);
      }
      const C0 = [A[0], yEnd - R], n = Math.max(6, Math.ceil((R * th) / 0.4));
      const arcR = Array.from({ length: n + 1 }, (_, i) => { const a = (th * i) / n; return [C0[0] + R * Math.sin(a), C0[1] + R * Math.cos(a)]; });
      const halfHem = [[cx, yEnd], ...arcR.slice(A[0] - cx > 0.05 ? 0 : 1)]; // centre → right seam
      const hem = [...halfHem.slice().reverse().map(([x, y]) => [2 * cx - x, y]), ...halfHem.slice(1)];
      // where the seam turns into the flare, round the turn (up to 3 cm each way)
      const turn = (side, end) => (side.length > 3 ? [...side.slice(0, -2), ...roundCorner([side[side.length - 2], side[side.length - 1], end]).slice(1)] : [...side, end]);
      return { left: turn(left, hem[0]), right: turn(right, hem[hem.length - 1]), hem };
    };
    // solve the bottom width so the hem arc is exactly the ring
    let lo = 1, hi = endCirc, body = null;
    for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; body = buildBody(m); if (polyLen(body.hem) > endCirc) hi = m; else lo = m; }
    body = buildBody((lo + hi) / 2);
    const leftSeam = squareStart(body.left), rightSeam = squareStart(body.right);
    const pieces = [];
    const name = `${sideWord ? `${sideWord[0].toUpperCase()}${sideWord.slice(1)} sleeve` : 'Sleeve'}`;
    const marks = [], notches = [top[Math.floor(top.length / 2)], pointAtLength(body.hem, polyLen(body.hem) / 2).p];
    // wrist split: the underarm seam is left open for 10 cm above the hem, closed by snaps
    let edgesSeam = [{ name: 'underarm-front', pts: rightSeam, allowance: SA }];
    let edgesBack = [{ name: 'underarm-back', pts: leftSeam.slice().reverse(), allowance: SA }];
    if (split && !bandH) {
      const W = X.wristSplit, sl = polyLen(rightSeam);
      const [rTop, rSplit] = splitAtLength(rightSeam, Math.max(2, sl - W.lengthCm));
      const [lTop, lSplit] = splitAtLength(leftSeam, Math.max(2, sl - W.lengthCm));
      edgesSeam = [{ name: 'underarm-front', pts: rTop, allowance: SA }, { name: 'split-front', pts: rSplit, allowance: SA }];
      edgesBack = [{ name: 'split-back', pts: lSplit.slice().reverse(), allowance: SA }, { name: 'underarm-back', pts: lTop.slice().reverse(), allowance: SA }];
      notches.push(rTop[rTop.length - 1], lTop[lTop.length - 1]);
      for (let k = 0; k < W.snaps; k++) {
        const s0 = sl - W.lengthCm + ((k + 0.5) * W.lengthCm) / W.snaps;
        const pr = pointAtLength(rightSeam, s0).p, pl = pointAtLength(leftSeam, s0).p;
        marks.push({ type: 'snap', at: [pr[0] - 1.2, pr[1]] }, { type: 'snap', at: [pl[0] + 1.2, pl[1]] });
      }
    }
    const bb = bboxOf([...top, ...body.hem, ...leftSeam, ...rightSeam]);
    const titleAt = [cx - Math.min(9, Wj * 0.3), Math.max(topY + 4, bb.y + bb.height * 0.3)];
    pieces.push(buildPiece({
      id: sideWord ? `sleeve-${sideWord}` : 'sleeve', name, cut: cutWords, copies: single ? 1 : 2, onFold: false, cutSingle: single,
      edges: [
        { name: puffTop ? 'gathers-top' : 'join', pts: top, allowance: SA },
        ...edgesSeam,
        { name: 'hem', pts: body.hem.slice().reverse(), allowance: SA },
        ...edgesBack,
      ],
      grainline: { from: [cx, Math.max(topY + 3, bb.height * 0.12)], to: [cx, bb.y + bb.height * 0.85] },
      notches, marks,
      labels: [
        ...textLabels([name.toUpperCase(), `${cutWords} — side 1 print, side 2 plain`, bandTxt,
          `${puffTop ? `Gather top ${fmt(polyLen(top))} → ${fmt(J)} cm band` : `Join ${fmt(J)} cm`} · ${gathered ? `gather hem ${fmt(polyLen(body.hem))} → ${fmt(hemRing.circ)} cm` : `hem ${fmt(polyLen(body.hem))} cm`}`], titleAt),
        { text: 'BACK', at: [leftSeam[0][0] + 1, topY + 2.5], size: 'small' },
        { text: 'FRONT', at: [rightSeam[0][0] - 3, topY + 2.5], size: 'small' },
      ],
    }));
    if (puffTop) {
      const tp = jl.points, btm = jl.points.map(([x, y]) => [x, y + bh]);
      pieces.push(buildPiece({
        id: sideWord ? `join-band-${sideWord}` : 'join-band', name: 'Join band', cut: single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric (a pair)', copies: single ? 1 : 2, onFold: false, cutSingle: single,
        edges: [
          { name: 'join', pts: tp, allowance: SA },
          { name: 'underarm-front', pts: [tp[tp.length - 1], btm[btm.length - 1]], allowance: SA },
          { name: 'gathers', pts: btm.slice().reverse(), allowance: SA },
          { name: 'underarm-back', pts: [btm[0], tp[0]], allowance: SA },
        ],
        grainline: { from: [cx + 4, 0.35], to: [cx + 4, bh - 0.35] },
        notches: [tp[Math.floor(tp.length / 2)], btm[Math.floor(btm.length / 2)]],
        labels: [{ text: `JOIN BAND · ${single ? 'cut 1' : 'cut 2'} in each fabric · join ${fmt(J)} cm`, at: [2, rise + bh * 0.6], size: 'small' }],
      }));
    }
    if (bandH) {
      const circ = hemRing.circ + (split ? X.wristSplit.underlapCm : 0);
      const band = bandPiece({ id: sideWord ? `cuff-${sideWord}` : 'cuff', name: cuffBand ? 'Cuff band' : ds.length === 'elbow' ? 'Elbow band' : 'Wrist band', circ, h: bandH, SA });
      if (single) { band.cut = SINGLE_CUT_TEXT; band.copies = 1; band.cutSingle = true; }
      if (split) band.marks = [...band.marks, { type: 'snap', at: [bandH / 2, 1.2] }];
      pieces.push(band);
    }
    if (ds.length === 'hand') {
      const T = X.thumbLoop;
      const loop = bandPiece({ id: sideWord ? `thumb-loop-${sideWord}` : 'thumb-loop', name: 'Thumb loop', circ: T.lengthCm, h: T.widthCm * 2, SA });
      loop.labels = []; // too narrow for words: the piece name says it
      if (single) { loop.cut = SINGLE_CUT_TEXT; loop.copies = 1; loop.cutSingle = true; }
      pieces.push(loop);
    }
    // ---- rings as drafted (the 3D draws these) ----
    // the width of the drafted seams at a level (what the paper really gives there)
    const xAtY = (pts, y) => { for (let i = 1; i < pts.length; i++) if ((pts[i - 1][1] - y) * (pts[i][1] - y) <= 0 && pts[i][1] !== pts[i - 1][1]) return pts[i - 1][0] + ((y - pts[i - 1][1]) * (pts[i][0] - pts[i - 1][0])) / (pts[i][1] - pts[i - 1][1]); return null; };
    const widthAt = (y) => { const a = xAtY(leftSeam, y), b = xAtY(rightSeam, y); return a === null || b === null ? endCirc : b - a; };
    const drafted = [{ at: 'join', ratio: 1, circ: J, d: 0 }];
    // a ring the seams pass through (a flare too sudden for one leaves it out: the flare starts higher)
    for (const rg of rings.filter((x) => x.at !== 'hem')) if (knots.some((k) => Math.abs(k[0] - rg.d) < 1e-9)) drafted.push({ at: rg.at, d: rg.d, circ: widthAt(rg.d) });
    drafted.push({ at: 'hem', d: L, circ: hemRing.circ });
    const legacyRings = [{ d: 0, circ: J }, ...(bh ? [{ d: bh, circ: J }] : []), ...drafted.slice(1, -1).map((x) => ({ d: r1(x.d), circ: r1(x.circ) })), ...(bandH ? [{ d: r1(bodyEnd), circ: r1(endCirc) }] : []), { d: r1(L), circ: r1(hemRing.circ) }];
    const wristSplitCm = split ? X.wristSplit.lengthCm : 0;
    // ---- notes ----
    const prof = { straight: 'Straight', bell: 'Bell', bishop: 'Bishop', puff: 'Puff', lantern: 'Lantern', gauntlet: 'Gauntlet', trumpet: 'Trumpet', sculpted: 'Sculpted', custom: 'Sculpted' }[ds.profile];
    notes.push(
      `${prof} sleeve, ${{ elbow: 'elbow', 'three-quarter': 'three-quarter', wrist: 'wrist', hand: 'hand' }[ds.length]} length (${fmt(L)} cm from the join). The top edge is the standard sleeve join curve, exactly ${fmt(J, 2)} cm.`,
      `Drafted from its rings: ${drafted.map((x) => `${x.at} ${fmt(x.circ)} cm`).join(', ')}. The sleeve's flat width at each ring is that ring, and the underarm seam runs smoothly through them.`,
    );
    if (gathered) notes.push(`The ${fmt(endCirc)} cm of volume is ${ds.folds === 'pleated' ? 'pleated' : 'gathered'} into a ${fmt(hemRing.circ)} × ${fmt(bandH)} cm ${cuffBand ? 'cuff band' : 'band'}.`);
    else if (cuffBand) notes.push(`A ${fmt(bandH)} cm cuff band finishes the hem at ${fmt(hemRing.circ)} cm.`);
    if (ds.cuff.type === 'flare') notes.push('A flared cuff is a 3D concept for now: it is drafted as a straight cuff band.');
    if (puffTop) notes.push(`Puff: the sleeve top (${fmt(polyLen(top))} cm, lifted ${fmt(P.crownLiftCm)} cm at the shoulder) is gathered into a ${fmt(bh)} cm join band carrying the ${fmt(J)} cm join.`);
    if (split) notes.push(`The hem is ${fmt(hemRing.circ)} cm, under the ${handPass} cm a hand needs, so the underarm seam is left open ${fmt(X.wristSplit.lengthCm)} cm above the hem${bandH ? ' and the band laps 2 cm' : ''}, closed by snaps.`);
    if (ds.length === 'hand') notes.push(`Hand length: the sleeve runs ${X.handExtraCm} cm past the wrist; a ${fmt(T_W())} cm thumb loop is caught in the hem on the palm side.`);
    if (single) notes.push(`One sleeve only, on the ${sideWord} arm: cut 1 in each fabric, and the bodice needs a sleeve join on that side.`);
    notes.push('Reversible: cut every piece in both fabrics, make two complete sleeves, put one inside the other wrong sides together and bag out the hem; the join edge is closed with the separating zip tape sandwiched between the layers.', `Seam allowance ${fmt(SA)} cm on every edge.`);
    notes.push(...r.joinNotes);
    function T_W() { return X.thumbLoop.lengthCm; }
    const design = {
      v: 2, kind: 'sleeve', drape, length: ds.length, extraCm: ds.length === 'hand' ? X.handExtraCm : 0, profile: ds.profile,
      rings: drafted.map((x) => ({ at: x.at, ratio: Math.round((x.circ / J) * 100) / 100, circ: r1(x.circ) })),
      folds: ds.folds, side: ds.sides, joinCount: single ? 1 : 2, cuff: { ...ds.cuff }, thumbLoop: ds.length === 'hand', wristSplitCm,
    };
    const draft = {
      kind: 'sleeve', label: `${{ elbow: 'Elbow-length', 'three-quarter': 'Three-quarter', wrist: 'Full-length', hand: 'Hand-length' }[ds.length]} ${prof.toLowerCase()} sleeve${single ? ` (${sideWord} only)` : ''}`,
      band: r.bandId, fitMode: r.mode, draftGirths: { upperArm: r1(upperArm), ...r.draftGirths },
      options: { length: ['elbow', 'three-quarter'].includes(ds.length) ? 'elbow' : 'wrist', shape: { straight: 'straight', bell: 'bell', bishop: 'bishop', puff: 'puff', gauntlet: 'bell', trumpet: 'bell', lantern: 'bishop' }[ds.profile] || 'bishop' },
      pieces, reversible: true,
      joins: [{ join: 'sleeve', side: 'attaches', circumferenceCm: J, zipLengthCm: J, count: single ? 1 : 2 }],
      adjusters: [],
      summary: {
        lengthCm: r1(L), fromShoulderCm: r1(L + cap), topCircumferenceCm: J, hemCircumferenceCm: r1(hemRing.circ), joinWidthCm: r1(Wj), joinRiseCm: rise,
        upperArmCm: r1(upperArm), elbowCm: r1(elbowG), wristCm: r1(wristG), armLengthCm: r1(F.armLength),
        ringsCm: drafted.map((x) => ({ at: x.at, d: r1(x.d), circ: r1(x.circ) })), gathered, bandCm: bandH, wristSplitCm, sleeves: single ? 1 : 2,
      },
      shape3d: { type: 'sleeve', anchor: 'join:sleeve', rings: legacyRings, shape: draftShapeWord(ds.profile), length: ['elbow', 'three-quarter'].includes(ds.length) ? 'elbow' : 'wrist', design },
      notes, warnings, designPending: pending,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The sleeve could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
const draftShapeWord = (p) => ({ straight: 'straight', bell: 'bell', bishop: 'bishop', puff: 'puff', gauntlet: 'bell', trumpet: 'bell' }[p] || 'bishop');
