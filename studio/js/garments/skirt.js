// garments/skirt.js — SZUGAR skirt modules.
//
// skirt-base:   close-fitting skirt block (Aldrich, "Metric Pattern Cutting for
//               Women's Wear": ½ hip + ease rectangle, hip line, back and front
//               darts, side seam curved to a raised side waist, CB lowered) from
//               the waist to the skirt-length join 30 cm below it. The half-piece
//               construction is the tested one in ../drafting.js. Below the hip
//               line each side seam flares just enough for the join edge to equal
//               the standard join circumference exactly. The join is split
//               front/back in the hip-line ratio (front ¼ J + 0.5, back ¼ J − 0.5,
//               as the block's hip line), so both side-seam edges flare the same
//               amount and the seam hangs straight; skirt lengths use the same
//               split so the side seams line up with every skirt length.
//               Waistband with side button-tab adjusters over deep side vents;
//               no CB zip unless the vents cannot pass the hip.
// skirt-length: extension from the join to knee / midi / maxi. Straight = tube;
//               a-line and flared = circle-segment (slash-and-spread) panels whose
//               top arc equals the join circumference exactly (same front/back
//               split as the base).
//
// Pure ES module. Units: cm. Every module is reversible (two full layers).

import { _internals as Dr, DEFAULTS as DRAFT_DEFAULTS } from '../drafting.js';
import {
  standard as S, prepareModule, makePiece, refuse, fmt, r1, r2, isNum, dist, edgeLength, finishedEdgeLength,
  titleLabels, faceNote, waistbandPieces, waistbandTotalCm, tabPiece, waistTabsAdjuster, joinInfo, solve, arcPoints, COMMON_DEFAULTS,
  textWidthCm, LOWER_FIT, addSideVent, capDarts, ventSpec, waistNotes, widthAtY, cbOpeningSpec, extensionFitNote,
  hCrossings, polylineLength, mirrorOutline, add, sub, mul, unit, lerpPt, rotateAbout, SINGLE_CUT_TEXT, edgeYAt, pointUpEdge,
} from './common.js';
import { hemOffsetCm, design3d } from '../design-spec.js';

export { edgeYAt, pointUpEdge };

export const SKIRT_DEFAULTS = Object.freeze({
  base: Object.freeze({
    waistEaseCm: 1,          // Aldrich: ¼ waist + 0.25 cm per quarter
    hipEaseCm: 4,            // ½ hip + 2 cm; 4 cm suits two bagged-out layers // check (some editions 3 cm)
    joinBelowWaistCm: S.JOINS['skirt-length'].distanceBelowWaistCm, // 30 cm, from the standard
    minHipAboveJoinCm: 4,    // the hip line must be at least this far above the join line
    zipLengthCm: 20,         // CB zip, only when the side vents cannot pass the hip (reversible two-sided pull) // check
    zipBelowHipCm: 2,        // that zip opens to this far below the hip line
    // Join split front/back like the hip line (drafting.js frontHipExtraCm): front
    // half piece ¼ J + this, back ¼ J − this. Shared by every skirt length.
    joinFrontExtraCm: DRAFT_DEFAULTS.draft.frontHipExtraCm,
    // Below the hip each side-seam edge flares to reach the standard join. Band
    // mode: 1.5 cm per edge. Made to measure (the band your hip falls in): up to
    // about 2.8 cm. Beyond these it stops being a skirt block.
    flareWarnCm: 3.5,        // per side-seam edge: warn
    flareMaxCm: 5,           // per side-seam edge: refuse
    // Dart allocation, darts and waist shaping come from drafting.js DEFAULTS.draft
    // (Aldrich size-12 proportions generalised): back 29 %, front 18 % of the
    // waist suppression, the rest at the side seams.
    // Pleats (design spec pleats): let in as vertical strips from the waist to the join,
    // clear of the darts, the CF fold and the side seam; stitched closed from the waist
    // to stitchedCm and pressed below. Knife = 2 × depth of cloth, box = 4 × depth.
    pleatEndGapCm: 1,        // first pleat at least this far from the CF fold / CB seam
    pleatSideGapCm: 1.5,     // last pleat at least this far in from the side-waist point
    pleatDartGapCm: 0.8,     // and this far clear of a dart (legs and point)
    pleatSpareCm: 0.3,       // between pleats: the folded depth (knife) or twice it (box) plus this
    // Slits (design spec slits) on the 30 cm base: the top of a side slit stays this far
    // below the side-vent foot; any other slit's top stays this far below the hip line.
    slitBelowVentCm: 2,
    slitBelowHipCm: -3,      // negative: up to 3 cm above the hip line is fine on a mini
  }),
  length: Object.freeze({
    // Finished skirt length from the waist, as a fraction of height (UK size-chart
    // proportions, height 168 cm -> knee 58, midi 74, maxi 97) unless measured.
    kneeFromHeight: 0.345,       // hem just below the knee // check
    kneeFromWaistToFloor: 0.561, // the same knee hem from a measured waist-to-floor (0.345 / 0.615)
    // A measured skirtLength (waist to knee, e.g. from the 3D scan) is used for
    // the knee length only inside this share of the waist-to-floor; outside it
    // is not a knee length and the estimate is used instead.
    kneeMeasuredShare: Object.freeze([0.42, 0.68]), // check
    midiFromHeight: 0.44,        // mid-calf // check
    waistToFloorFromHeight: 0.615, // waist height // check
    maxiAboveFloorCm: 6,         // maxi hem at the ankle bone
    minExtensionCm: 8,           // shorter extensions are refused (no room below the join)
    // Hem = join + k × extension length (circle-segment panels). k = 0 straight.
    hemGrowth: Object.freeze({ straight: 0, 'a-line': 0.9, flared: 2.6 }), // check
    // Straight midi / maxi tubes need walking room: slits at both side seams.
    slitCm: Object.freeze({ knee: 0, midi: 20, maxi: 35 }), // check
    // ---- designed lengths (the design spec skirt, hem, asym, wrap, slits) ----
    floorClearCm: 2,             // a floor length clears the floor by this much
    minFloorClearCm: 1,          // and no hem (with its offsets) comes closer than this
    pencilSlitCm: 18,            // a pencil with no slit gets a CB slit this deep
    slitTopBelowJoinCm: 5,       // a slit stops at least this far below the join
    minSlitCm: 6,
    gatherRatio: 1.5,            // folds 'gathered': the top is cut this much longer and gathered into the join
    godetMaxAngle: 2.6,          // a godet's hem arc spans at most this angle (radians) at its point
    godetBelowJoinCm: 5,         // a godet's point stays this far below the join
    circleGoreSuns: 1,           // above this many suns each half of a circle skirt is cut as two gores
    wrapTurnBackCm: 4,           // showReverse: the free edge is folded back this wide, side 2 out
    wrapUnderSlitInCm: 2,        // a slit under the wrap flap sits this far in from the flap's free edge
    ringTab: Object.freeze({ widthCm: 3, lengthCm: 7, ringCm: 3 }),
    tie: Object.freeze({ widthCm: 3, lengthCm: 45 }),
    // folds 'pleated': knife pleats from the join to the hem, closed at the join under the zip tape
    foldPleatDepthCm: 2, foldPleatEveryCm: 8, foldPleatEdgeGapCm: 2,
  }),
});

export const SKIRT_LENGTH_OPTIONS = Object.freeze({
  length: S.MODULE_KINDS['skirt-length'].lengths,
  shape: S.MODULE_KINDS['skirt-length'].shapes,
});
export const SKIRT_LENGTH_DEFAULT_OPTIONS = Object.freeze({ length: 'midi', shape: 'a-line' });

const REQUIRED = ['waist', 'hip', 'height', 'hipDepth'];
const GIRTHS = ['waist', 'hip'];

/** Join share per half piece: front ¼ J + x, back ¼ J − x (x = the hip-line split). */
export function joinQuarters(J) {
  const x = SKIRT_DEFAULTS.base.joinFrontExtraCm;
  return { front: J / 4 + x, back: J / 4 - x };
}

function hemLengthOf(h) {
  let L = 0;
  for (let i = 0; i < h.outline.length; i++) if (h.segEdge[i] === 'hem') L += dist(h.outline[i], h.outline[(i + 1) % h.outline.length]);
  return L;
}

/** Skirt base and skirt lengths refuse the same hip depths (they are worn together). */
function hipDepthCheck(m) {
  const B = SKIRT_DEFAULTS.base, joinY = B.joinBelowWaistCm;
  if (m.hipDepth > joinY - B.minHipAboveJoinCm) {
    return refuse('hipDepth', `Your hip line (${fmt(m.hipDepth)} cm below the waist) is too close to the skirt-length join, which the SZUGAR Fit Standard puts ${joinY} cm below the waist, so a SZUGAR skirt base cannot be drafted and a skirt length would have nothing to zip onto. Please re-check the waist-to-hip depth.`);
  }
  return null;
}

// ---------------------------------------------------------------------------
// Pleats (skirt base) and slits (skirt base and skirt lengths)
// ---------------------------------------------------------------------------

/**
 * Where the pleats of one half piece go: k pleats (ideally) spread evenly over the parts of
 * [a, b] that are clear of the darts, each at least `gap` from the next. Fewer when they do
 * not fit. Returns sorted x positions.
 */
export function pleatPositions(k, a, b, darts, gap) {
  const B = SKIRT_DEFAULTS.base;
  const bad = darts.map((d) => { const xs = [d.legs[0][0], d.legs[1][0], d.apex[0]]; return [Math.min(...xs) - B.pleatDartGapCm, Math.max(...xs) + B.pleatDartGapCm]; })
    .sort((p, q) => p[0] - q[0]);
  let free = [[a, b]];
  for (const [lo, hi] of bad) free = free.flatMap(([u, v]) => (hi <= u || lo >= v ? [[u, v]] : [[u, Math.min(v, lo)], [Math.max(u, hi), v]])).filter(([u, v]) => v - u > 1e-6);
  const total = free.reduce((t, [u, v]) => t + (v - u), 0);
  for (let n = k; n >= 1; n--) {
    // n pleats shared out by the room in each clear stretch (largest remainders)
    const raw = free.map(([u, v]) => (n * (v - u)) / total), cnt = raw.map(Math.floor);
    let left = n - cnt.reduce((t, c) => t + c, 0);
    raw.map((r, i) => [r - cnt[i], i]).sort((p, q) => q[0] - p[0]).forEach(([, i]) => { if (left > 0) { cnt[i]++; left--; } });
    const xs = free.flatMap(([u, v], i) => Array.from({ length: cnt[i] }, (_, j) => u + ((j + 0.5) * (v - u)) / cnt[i]));
    const ok = xs.every((x, i) => i === 0 || x - xs[i - 1] >= gap - 1e-9) && free.every(([u, v], i) => !cnt[i] || (v - u) / cnt[i] >= gap - 1e-9 || cnt[i] === 1);
    if (ok) return xs;
  }
  return [];
}

/**
 * Let pleat intake into a half piece (centre at x = 0, side to the right): at each x a
 * vertical strip `intake` wide, from the waist edge to the join edge, everything to its right
 * moved across. The waist and join keep their length with the pleats closed. Returns the new
 * outline and tags, X (old x -> new x) and, per pleat, its top and bottom corners.
 */
export function insertPleats(outline, segEdge, xs, intake, across = ['waist', 'join']) {
  const X = (x) => x + intake * xs.filter((q) => q < x - 1e-9).length;
  const n = outline.length, pts = [], tags = [], cross = xs.map(() => ({}));
  for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n];
    pts.push([X(a[0]), a[1]]); tags.push(segEdge[i]);
    const hits = xs.map((x, j) => ({ x, j })).filter(({ x }) => (a[0] - x) * (b[0] - x) < 0)
      .map((h) => ({ ...h, t: (h.x - a[0]) / (b[0] - a[0]) })).sort((p, q) => p.t - q.t);
    for (const h of hits) {
      if (!across.includes(segEdge[i])) throw new Error(`a pleat line at x ${fmt(h.x)} would cross the ${segEdge[i]} edge`);
      const y = a[1] + (b[1] - a[1]) * h.t;
      const L = [X(h.x), y], Rt = [X(h.x) + intake, y];
      const pair = b[0] > a[0] ? [L, Rt] : [Rt, L];
      for (const q of pair) { pts.push(q); tags.push(segEdge[i]); }
      cross[h.j][segEdge[i]] = { left: L, right: Rt };
    }
  }
  return { outline: pts, segEdge: tags, X, cross };
}

/** The slit heights of a base or a length: the design's, clamped to [lo, hi] with a warning. */
function clampSlit(sl, hi, lo, where, warnings) {
  const h = Math.max(lo, Math.min(hi, sl.heightCm));
  if (Math.abs(h - sl.heightCm) > 0.05) warnings.push(`The ${slitWords(sl.at)} slit is ${fmt(h)} cm, not ${fmt(sl.heightCm)} cm: ${where}.`);
  return { ...sl, heightCm: r1(h) };
}
export const slitWords = (at) => ({ cf: 'centre-front', cb: 'centre-back', left: 'left side', right: 'right side', 'left-front': 'left-front', 'right-front': 'right-front' })[at] || at;
/** Body angle (0 = CF, 90 = wearer's left, 180 = CB) of a slit position. */
export const SLIT_THETA = Object.freeze({ cf: 0, 'left-front': 45, left: 90, cb: 180, right: 270, 'right-front': 315 });

// ---------------------------------------------------------------------------
// The wrap zip (Fit Standard 0.2 JOINS["wrap-zip"]) on a skirt base: the Lode mini base
// ---------------------------------------------------------------------------

const ZJ_WORDS = { low: `${S.JOINS['wrap-zip'].lowPointDegFromSideSeam}° in front of`, high: `${S.JOINS['wrap-zip'].lowPointDegFromSideSeam}° behind` };

export const WRAP_ZIP_DEFAULTS = Object.freeze({
  entryZipCm: 19,          // invisible coil zip at the gather-side seam, from the waistband top
  entryZipAboveLineCm: 3,  // ... ending at least this far above the wrap-zip line at that seam
  farVentAboveLineCm: 1.5, // the far-side vent stops this far above the line
  minFarVentCm: 4,
  gatherTabBackCm: 3,      // the gather-side adjuster tab sits this far towards the back
  flapCm: 1.2,             // self piped flap over the zip
  postAboveLowCm: 2.5,     // clasp post above the zip's low point (standard: at least 2)
  tongue: Object.freeze({ widthCm: 4, lengthCm: 3 }),
  samples: 720,
});

/** A dart's open width and left edge at depth y (null at or below its point). */
function dartAt(d, y) {
  const [L, R] = d.legs, A = d.apex;
  const ly = (L[1] + R[1]) / 2;
  if (y >= A[1] - 1e-9 || A[1] - ly < 1e-9) return null;
  const t = Math.max(0, (y - ly) / (A[1] - ly));
  const xl = L[0] + (A[0] - L[0]) * t, xr = R[0] + (A[0] - R[0]) * t;
  return { xl: Math.min(xl, xr), w: Math.abs(xr - xl) };
}

/** A quarter (half piece, centre at x = 0, side to the right) at depth y: finished width and its darts. */
function quarterAt(Q, y) {
  const ds = Q.darts.map((d) => dartAt(d, y)).filter(Boolean).sort((a, b) => a.xl - b.xl);
  return { f: widthAtY(Q.outline, y) - ds.reduce((t, d) => t + d.w, 0), ds };
}
/** Finished distance from the centre -> x on the cut half piece (darts open). */
function cutX(Q, pf, y) {
  let x = pf;
  for (const d of quarterAt(Q, y).ds) if (x >= d.xl - 1e-9) x += d.w;
  return x;
}

/**
 * The wrap-zip line on a skirt base. front/back: the capped half pieces {outline, darts}
 * (centre at x = 0, side to the right, y down from the waistline). The line is a cosine in the
 * fraction u of the finished girth: lowest (yL) at the low point, in the gather front quarter
 * lowPointDegFromSideSeam in front of the side seam, highest (waistDropCm) half the girth away.
 * Length element ds² = (G(y) du)² + dy², so the two halves are equal by construction.
 * With targetCm, the low depth is solved so the line is exactly the standard's length.
 */
export function wrapZipLine({ front, back, hipDepth, targetCm = null }) {
  const J = S.JOINS['wrap-zip'], N = WRAP_ZIP_DEFAULTS.samples;
  const yH = J.waistDropCm, yL0 = hipDepth + J.hipDropCm;
  const G = (y) => 2 * (quarterAt(front, y).f + quarterAt(back, y).f);
  const lowFrac = 1 - J.lowPointDegFromSideSeam / 90;
  const build = (yL) => {
    const uL = (lowFrac * quarterAt(front, yL).f) / G(yL);
    const yOf = (u) => yH + ((yL - yH) * (1 + Math.cos(2 * Math.PI * (u - uL)))) / 2;
    const pts = [];
    for (let i = 0; i <= N; i++) { const u = uL - 0.5 + i / N; pts.push({ u, y: yOf(u) }); }
    const halves = [0, 0];
    for (let i = 1; i <= N; i++) {
      const a = pts[i - 1], b = pts[i];
      halves[i <= N / 2 ? 0 : 1] += Math.hypot(G((a.y + b.y) / 2) * (b.u - a.u), b.y - a.y);
    }
    return { yL, yH, uL, yOf, pts, halves: { front: halves[0], back: halves[1] }, total: halves[0] + halves[1] };
  };
  const natural = build(yL0);
  let L = natural;
  if (targetCm) {
    const yl = solve((y) => build(y).total - targetCm, yH + 4, 29.5, 1e-6);
    L = build(yl);
  }
  // where each sample lies: quarter, body angle (gather on the wearer's left), finished position p
  const place = (u, y) => {
    const fF = quarterAt(front, y).f, fB = quarterAt(back, y).f, g = 2 * (fF + fB);
    const p = (((u % 1) + 1) % 1) * g;
    if (p < fF) return { q: 'gf', a: (90 * p) / fF, x: cutX(front, p, y) };
    if (p < fF + fB) return { q: 'gb', a: 90 + (90 * (p - fF)) / fB, x: cutX(back, fB - (p - fF), y) };
    if (p < fF + 2 * fB) return { q: 'fb', a: 180 + (90 * (p - fF - fB)) / fB, x: cutX(back, p - fF - fB, y) };
    return { q: 'ff', a: 270 + (90 * (p - fF - 2 * fB)) / fF, x: cutX(front, fF - (p - fF - 2 * fB), y) };
  };
  return { ...L, natural: natural.total, naturalLowCm: yL0, place, G };
}

function segCross(a, b, c, d) {
  const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]];
  const den = r[0] * s[1] - r[1] * s[0];
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / den;
  const u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  return { t, u, p: [a[0] + t * r[0], a[1] + t * r[1]] };
}

/** Split a closed outline by a polyline that crosses it exactly twice: [partA, partB], the cut tagged `tag`. */
export function splitByLine(outline, segEdge, line, tag) {
  const n = outline.length, hits = [];
  for (let k = 0; k < line.length - 1; k++) for (let i = 0; i < n; i++) {
    const h = segCross(line[k], line[k + 1], outline[i], outline[(i + 1) % n]);
    if (h) hits.push({ k, i, s: k + h.t, e: h.u, p: h.p });
  }
  hits.sort((a, b) => a.s - b.s);
  const uniq = hits.filter((h, j) => j === 0 || dist(h.p, hits[j - 1].p) > 1e-6);
  if (uniq.length !== 2) throw new Error(`the wrap-zip line crosses a piece ${uniq.length} times, not twice`);
  const [h1, h2] = uniq;
  const walk = (from, to) => {
    const pts = [from.p], tags = [segEdge[from.i]];
    if (!(from.i === to.i && to.e > from.e)) {
      let i = (from.i + 1) % n;
      for (let g = 0; g <= n; g++) { pts.push(outline[i]); tags.push(segEdge[i]); if (i === to.i) break; i = (i + 1) % n; }
    }
    pts.push(to.p); tags.push(tag);
    return { outline: pts, segEdge: tags };
  };
  const inner = line.slice(h1.k + 1, h2.k + 1);
  const A = walk(h1, h2); for (const q of inner.slice().reverse()) { A.outline.push(q); A.segEdge.push(tag); }
  const B = walk(h2, h1); for (const q of inner) { B.outline.push(q); B.segEdge.push(tag); }
  return [A, B];
}

/** Run the edge tagged `edge` down by `by` cm (the lip below the hem zip), the sides carried straight down. */
function extendEdgeDown(outline, segEdge, edge, by) {
  const n = outline.length;
  const s = segEdge.findIndex((t, i) => t === edge && segEdge[(i - 1 + n) % n] !== edge);
  const P = [...outline.slice(s), ...outline.slice(0, s)], T = [...segEdge.slice(s), ...segEdge.slice(0, s)];
  let L = 0; while (T[L] === edge) L++;
  const out = [P[0]], tags = [T[n - 1]];
  for (let i = 0; i <= L; i++) { out.push([P[i][0], P[i][1] + by]); tags.push(i < L ? edge : T[L]); }
  for (let i = L; i < n; i++) { out.push(P[i]); tags.push(T[i]); }
  return { outline: out, segEdge: tags };
}

/** Two half pieces (A on the right as drawn, B already mirrored to the left) joined along the CF fold. */
function joinAtCentre(A, B) {
  const path = (H) => {
    const n = H.outline.length;
    const s = H.segEdge.findIndex((t, i) => t === 'centre' && H.segEdge[(i - 1 + n) % n] !== 'centre');
    let e = s; while (H.segEdge[(e + 1) % n] === 'centre') e = (e + 1) % n;
    const pts = [], tags = [];
    for (let i = (e + 1) % n, g = 0; g < n; g++, i = (i + 1) % n) { pts.push(H.outline[i]); tags.push(H.segEdge[i]); if (i === s) break; }
    return { pts, tags };
  };
  const a = path(A), b = path(B);
  return { outline: [...a.pts.slice(0, -1), ...b.pts.slice(0, -1)], segEdge: [...a.tags.slice(0, -1), ...b.tags.slice(0, -1)] };
}

/** A point with room for a title block, and a vertical grainline there. */
function roomOf(outline) {
  const xs = outline.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const sw = outline.map(([x, y]) => [y, x]);
  let best = null;
  for (let i = 1; i < 24; i++) {
    const x = x0 + ((x1 - x0) * i) / 24, ys = hCrossings(sw, x);
    if (ys.length >= 2 && (!best || ys[ys.length - 1] - ys[0] > best.h)) best = { x, top: ys[0], bot: ys[ys.length - 1], h: ys[ys.length - 1] - ys[0] };
  }
  return best;
}


/**
 * The Lode mini base pieces: the base cut apart along the wrap-zip line (upper and lower pieces),
 * an entry zip at the gather-side seam, a shortened vent at the far side, the lip below the hem
 * zip, the piped flap and the tongue. Everything is drawn for a wearer-left gather and mirrored
 * as a whole for a wearer-right one. Returns {pieces, wz (shape3d.wrapZip), entryZip, ...}.
 */
function lodeBase(o) {
  const { frH, bkH, tagMap, m, SA, vent, A, LIP, side, band, joinY } = o;
  const WD = WRAP_ZIP_DEFAULTS, ZJ = S.JOINS['wrap-zip'];
  const Z = S.joinCircumference('wrap-zip', band);
  const capF = capDarts(frH.outline, frH.segEdge.map(tagMap), frH.darts);
  const capB = capDarts(bkH.outline, bkH.segEdge.map(tagMap), bkH.darts);
  const L = wrapZipLine({ front: capF, back: capB, hipDepth: m.hipDepth, targetCm: Z });
  const sg = side === 'left' ? 1 : -1;
  const ang = (a) => r1(side === 'left' ? a : (360 - a) % 360);
  // the line's samples by quarter (half-piece coordinates), with the seam and centre points put in exactly
  const Q = { gf: [], gb: [], fb: [], ff: [] };
  const at = (u) => { const y = L.yOf(u); return { u, y, ...L.place(u, y) }; };
  let prev = at(L.pts[0].u);
  Q[prev.q].push(prev);
  for (let i = 1; i < L.pts.length; i++) {
    const cur = at(L.pts[i].u);
    if (cur.q !== prev.q) {
      let lo = prev.u, hi = cur.u;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (at(mid).q === prev.q) lo = mid; else hi = mid; }
      const y = L.yOf(lo);
      const edgeX = (q, other) => {
        const seam = (q === 'gf' && other === 'gb') || (q === 'gb' && other === 'gf') || (q === 'ff' && other === 'fb') || (q === 'fb' && other === 'ff');
        if (!seam) return 0; // CF or CB
        return widthAtY((q === 'gf' || q === 'ff' ? capF : capB).outline, y);
      };
      Q[prev.q].push({ u: lo, y, q: prev.q, x: edgeX(prev.q, cur.q), seam: true });
      Q[cur.q].push({ u: lo, y, q: cur.q, x: edgeX(cur.q, prev.q), seam: true });
    }
    Q[cur.q].push(cur);
    prev = cur;
  }
  const seamY = (q1, q2) => { const p = Q[q1].find((s) => s.seam && Q[q2].some((t) => t.seam && Math.abs(t.u - s.u) < 1e-12)); return p ? p.y : null; };
  const yG = seamY('gf', 'gb'), yF = seamY('ff', 'fb');
  const wbW = COMMON_DEFAULTS.waistband.widthCm;
  // entry zip from the waistband top, ending at least 3 cm above the line at the gather seam
  const zipLen = Math.floor(2 * Math.min(WD.entryZipCm, yG - WD.entryZipAboveLineCm + wbW)) / 2;
  const zipEnd = zipLen - wbW;
  // far vent: stops 1.5 cm above the line at the far seam
  const corner = (cap) => cap.outline.find((p, i) => cap.segEdge[i] === 'side' && cap.segEdge[(i - 1 + cap.outline.length) % cap.outline.length] === 'waist');
  const ventF = Math.max(WD.minFarVentCm, Math.min(vent.depthCm, yF - WD.farVentAboveLineCm - corner(capF)[1]));
  const ventB = Math.max(WD.minFarVentCm, Math.min(vent.depthCm, yF - WD.farVentAboveLineCm - corner(capB)[1]));
  const vF = addSideVent(capF.outline, capF.segEdge, { depthCm: ventF, lapCm: vent.lapCm, takeIn: { perSideCm: A.takesInCm / 2, spacingCm: A.spacingCm } });
  const vB = addSideVent(capB.outline, capB.segEdge, { depthCm: ventB, lapCm: 0 });
  const MX = ([x, y]) => [-x, y];
  const mirrorDart = (d) => ({ ...d, apex: MX(d.apex), legs: [MX(d.legs[1]), MX(d.legs[0])], ...(d.cap ? { cap: MX(d.cap) } : {}) });
  const rename = (H, sideTag) => ({ outline: H.outline.map((p) => p.slice()), segEdge: H.segEdge.map((t) => (t === 'side' ? sideTag : t)) });
  // front: gather half on the wearer's side (+x for a wearer-left gather as the front is seen from outside)
  const gHalfF = rename(capF, 'sideG'), fHalfF = rename({ outline: vF.outline, segEdge: vF.segEdge }, 'sideF');
  const right = sg > 0 ? gHalfF : fHalfF, left = sg > 0 ? fHalfF : gHalfF;
  const front = joinAtCentre(right, mirrorOutline(left.outline, left.segEdge));
  const frontDarts = [...capF.darts.map((d) => ({ ...d })), ...capF.darts.map(mirrorDart)];
  const frontLine = [...Q.ff.map((s) => [-sg * s.x, s.y]), ...Q.gf.map((s) => [sg * s.x, s.y])]
    .sort((a, b) => a[0] - b[0]).filter((p, i, a) => i === 0 || Math.abs(p[0] - a[i - 1][0]) > 1e-7);
  // backs (half coordinates, CB at x = 0): seen from outside the wearer-left back has its side seam on the left
  const gBack = rename(capB, 'sideG'), fBack = rename({ outline: vB.outline, segEdge: vB.segEdge }, 'sideF');
  const gLine = Q.gb.map((s) => [s.x, s.y]).sort((a, b) => a[0] - b[0]);
  const fLine = Q.fb.map((s) => [s.x, s.y]).sort((a, b) => a[0] - b[0]);
  const ext = (ln) => { const a = ln[0], b = ln[ln.length - 1]; return [[a[0] - 1.5, a[1]], ...ln, [b[0] + 1.5, b[1]]]; };
  const yOnLine = (ln, x) => {
    for (let i = 1; i < ln.length; i++) if ((ln[i - 1][0] - x) * (ln[i][0] - x) <= 0) { const t = (x - ln[i - 1][0]) / ((ln[i][0] - ln[i - 1][0]) || 1); return ln[i - 1][1] + t * (ln[i][1] - ln[i - 1][1]); }
    return null;
  };
  const splitDarts = (darts, ln) => {
    const up = [], low = [];
    for (const d of darts) {
      const yl = yOnLine(ln, d.apex[0]);
      if (yl == null || d.apex[1] <= yl + 0.3) { up.push({ ...d, edge: 'waist' }); continue; }
      const t = (P) => { const s = (yl - P[1]) / (d.apex[1] - P[1]); return [P[0] + s * (d.apex[0] - P[0]), yl]; };
      const legs = [t(d.legs[0]), t(d.legs[1])];
      const M = [(d.legs[0][0] + d.legs[1][0]) / 2, (d.legs[0][1] + d.legs[1][1]) / 2], ye = yl - 0.3;
      up.push({ ...d, edge: 'waist', apex: [M[0] + ((ye - M[1]) / (d.apex[1] - M[1])) * (d.apex[0] - M[0]), ye], lengthCm: r2(ye - M[1]), endsAt: 'wrapZip' });
      low.push({ apex: d.apex, legs, intakeCm: r2(dist(legs[0], legs[1])), lengthCm: r2(d.apex[1] - yl), edge: 'wrapZip' });
    }
    return { up, low };
  };
  const bandTxt = o.bandTxt;
  const pieces = [];
  const mk = (id, name, part, darts, extra, title, lines, isUpper) => {
    const allow = {};
    for (const t of new Set(part.segEdge)) allow[t] = t === 'centre' ? SA : SA;
    // title block at the left of the piece where it is tall enough, the grainline just right of it
    const tw = Math.max(textWidthCm(title, 0.8, true), ...lines.map((t) => textWidthCm(t, 0.5)));
    const blockH = 1.1 + 0.75 * lines.length + 0.6;
    const xs = part.outline.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const sw = part.outline.map(([x, y]) => [y, x]);
    const spanY = (x) => { const ys = hCrossings(sw, x); return ys.length >= 2 ? [ys[0], ys[ys.length - 1]] : null; };
    let lx = null, ly = 0;
    for (let x = x0 + 1; x + tw + 3 < x1 && lx === null; x += 0.5) {
      const a = spanY(x), b = spanY(x + tw), c = spanY(x + tw + 2);
      if (!a || !b || !c) continue;
      const top = Math.max(a[0], b[0], c[0]) + 1.2, bot = Math.min(a[1], b[1], c[1]) - 0.8;
      if (bot - top >= blockH) { lx = x; ly = top + 0.6; }
    }
    const room = roomOf(part.outline);
    const labels = lx !== null ? titleLabels([lx, ly], title, lines) : room ? titleLabels([room.x + 0.8, room.top + 1.6], title, lines) : [];
    const gx = lx !== null ? lx + tw + 1.2 : room ? room.x - 1 : null;
    const gs = gx !== null ? spanY(gx) : null;
    const p = makePiece({
      id, name, copies: 1, onFold: false, cutSingle: true, outline: part.outline, segEdge: part.segEdge, allow,
      darts, notches: extra.notches || [], marks: extra.marks || [], guides: extra.guides || [], labels: [...labels, ...(extra.labels || [])],
      grainline: gs ? { from: [gx, gs[0] + 1], to: [gx, Math.max(gs[0] + 3, gs[1] - 1)] } : undefined,
    });
    pieces.push(p);
    return p;
  };
  const halves = (whole, ln, darts) => {
    const [a, b] = splitByLine(whole.outline, whole.segEdge, ext(ln), 'wrapZip');
    const up = a.segEdge.includes('waist') ? a : b, low = up === a ? b : a;
    const dd = splitDarts(darts, ln);
    const lowLip = LIP ? extendEdgeDown(low.outline, low.segEdge, 'join', LIP) : low;
    return { up, low: lowLip, dd };
  };
  const lineGuide = (ln, label) => ({ kind: 'line', label, from: ln[0], to: ln[ln.length - 1], points: ln.map((p) => p.slice()) });
  const joinGuide = (whole) => { const pts = whole.outline.filter((p, i) => whole.segEdge[i] === 'join' || whole.segEdge[(i - 1 + whole.outline.length) % whole.outline.length] === 'join'); const s = pts.slice().sort((a, b) => a[0] - b[0]); return { kind: 'line', label: LIP ? `HEM ZIP (skirt-length join) · lip ${fmt(LIP)} cm below` : '', from: s[0], to: s[s.length - 1], points: s }; };
  const cutTxt = 'Cut 1 face cloth, 1 lining';
  const gWord = `wearer's ${side}`, fWord = `wearer's ${side === 'left' ? 'right' : 'left'}`;
  // the low point, the post and the tongue (gather front quarter)
  const low = Q.gf.reduce((b, s) => (s.y > b.y ? s : b), Q.gf[0]);
  const lowPt = [sg * low.x, low.y];
  const postY = low.y - WD.postAboveLowCm;
  const postPt = [sg * cutX(capF, quarterAt(capF, postY).f * (1 - ZJ.lowPointDegFromSideSeam / 90), postY), postY];
  // front
  {
    const H = halves(front, frontLine, frontDarts);
    const gx = sg * widthAtY(capF.outline, zipEnd);
    const vGuides = vF.positionGuides.map((g) => (sg > 0 ? { ...g, from: MX(g.from), to: MX(g.to), ...(g.points ? { points: g.points.map(MX) } : {}) } : g));
    const footF = sg > 0 ? MX(vF.foot) : vF.foot;
    const seamPts = [frontLine[0], frontLine[frontLine.length - 1]];
    mk('skirt-base/front-upper', 'Mini base front, upper', H.up, H.dd.up, {
      notches: [...seamPts, [0, yOnLine(frontLine, 0)], lowPt, [gx, zipEnd], footF],
      marks: [{ type: 'eyelet', at: postPt, label: 'clasp post (stay behind)' }, { type: 'zip', at: [gx - sg * 0.8, zipEnd - 3], label: `entry zip ${fmt(zipLen)} cm` }],
      guides: [...vGuides, { kind: 'line', label: 'CF', from: [0, 2], to: [0, yOnLine(frontLine, 0) - 1] }],
      labels: [{ text: `LAP · vent ${fmt(ventF)} cm`, at: [footF[0] + sg * 0.6, Math.max(1, footF[1] - 4)], rotate: 90, size: 'small' }],
    }, 'FRONT · UPPER', [cutTxt, `${bandTxt} · gather ${side} hip`, 'Wrap zip on the lower edge'], true);
    mk('skirt-base/front-lower', 'Mini base front, lower', H.low, H.dd.low, {
      notches: [...seamPts, [0, yOnLine(frontLine, 0)], lowPt],
      marks: [{ type: 'position', at: [lowPt[0], lowPt[1] + 1.2], label: 'tongue: retainer boxes' }],
      guides: [joinGuide(front)],
    }, 'FRONT · LOWER', [cutTxt, LIP ? `Lip ${fmt(LIP)} cm below the hem zip` : 'Hem zip on the lower edge'], false);
  }
  // backs: half coordinates, then the wearer-left one mirrored (as seen from outside)
  const backPiece = (whole, ln, which) => {
    const isG = which === 'g', wearerLeft = isG ? side === 'left' : side !== 'left';
    const H = halves(whole, ln, capB.darts.map((d) => ({ ...d })));
    const T = wearerLeft ? MX : (p) => p;
    const tf = (part) => (wearerLeft ? mirrorOutline(part.outline, part.segEdge) : part);
    const td = (ds) => (wearerLeft ? ds.map(mirrorDart) : ds);
    const seamPts = [ln[0], ln[ln.length - 1]].map(T);
    const ex = isG
      ? { notches: [T([widthAtY(capB.outline, zipEnd), zipEnd])], marks: [{ type: 'position', at: T([widthAtY(capB.outline, 1.2) - WD.gatherTabBackCm, 1.2]), label: `adjuster tab ${fmt(WD.gatherTabBackCm)} cm back` }] }
      : { notches: [T(vB.foot)], guides: vB.positionGuides.map((g) => ({ ...g, from: T(g.from), to: T(g.to), ...(g.points ? { points: g.points.map(T) } : {}) })), labels: [{ text: `VENT ${fmt(ventB)} cm`, at: T([vB.top[0] - 0.9, vB.top[1] + 1.2]), rotate: 90, size: 'small' }] };
    const hi = !isG ? ln.reduce((b, p) => (p[1] < b[1] ? p : b), ln[0]) : null;
    const tag = wearerLeft ? 'left' : 'right';
    mk(`skirt-base/back-${tag}-upper`, `Mini base back ${tag}, upper`, tf(H.up), td(H.dd.up), {
      ...ex, notches: [...(ex.notches || []), ...seamPts, ...(hi ? [T(hi)] : [])],
    }, `BACK ${tag.toUpperCase()} · UPPER`, [cutTxt, isG ? `Entry zip ${fmt(zipLen)} cm in the side seam` : 'High point notched'], true);
    mk(`skirt-base/back-${tag}-lower`, `Mini base back ${tag}, lower`, tf(H.low), td(H.dd.low), {
      notches: [...seamPts, ...(hi ? [T(hi)] : [])], guides: [((g) => ({ ...g, from: T(g.from), to: T(g.to), points: g.points.map(T) }))(joinGuide(whole))],
    }, `BACK ${tag.toUpperCase()} · LOWER`, [cutTxt, LIP ? `Lip ${fmt(LIP)} cm below the hem zip` : 'Hem zip on the lower edge'], false);
  };
  const order = side === 'left' ? [['f', fBack, fLine], ['g', gBack, gLine]] : [['g', gBack, gLine], ['f', fBack, fLine]];
  for (const [w, whole, ln] of order) backPiece(whole, ln, w);
  // the piped flap (two halves) and the tongue
  const half = Z / 2, fw = 2 * WD.flapCm;
  pieces.push(makePiece({
    id: 'skirt-base/flap', name: 'Piped flap', copies: 2, onFold: false,
    outline: [[0, 0], [fw, 0], [fw, half + 1], [0, half + 1]], segEdge: ['end', 'raw', 'end2', 'fold'],
    allow: { end: 1, raw: SA, end2: 1, fold: 0 },
    guides: [{ kind: 'fold', label: 'fold, piping cord inside', from: [WD.flapCm, 0.5], to: [WD.flapCm, half + 0.5] }],
    notches: Array.from({ length: Math.floor(half / 10) }, (_, k) => [fw, 0.5 + 10 * (k + 1)]),
    labels: [{ text: `PIPED FLAP · cut 2 (front half, back half) · ${fmt(half)} cm finished`, at: [0.3, 2], rotate: 90, size: 'small' }],
    grainline: { from: [fw - 0.4, 3], to: [fw - 0.4, half - 3] },
  }));
  const Tg = WD.tongue;
  pieces.push(makePiece({
    id: 'skirt-base/tongue', name: 'Tongue', copies: 2, onFold: false,
    outline: [[0, 0], [Tg.widthCm, 0], [Tg.widthCm, Tg.lengthCm - 1], [Tg.widthCm / 2, Tg.lengthCm], [0, Tg.lengthCm - 1]], segEdge: ['seam', 'edge', 'edge', 'edge', 'edge'],
    allow: { seam: SA, edge: 0.6 },
    labels: [{ text: 'TONGUE · cut 2', at: [0.3, 0.6], size: 'small' }],
    grainline: { from: [Tg.widthCm - 0.6, 0.4], to: [Tg.widthCm - 0.6, Tg.lengthCm - 1.2] },
  }));
  const lineOut = [];
  // (2A, C2b) 180 samples, to 0.01 degree: the 3D base puts the line on itself from these
  const step = Math.max(1, Math.round(L.pts.length / 180));
  for (let i = 0; i < L.pts.length; i += step) { const s = at(L.pts[i].u); lineOut.push({ angleDeg: r2(side === 'left' ? s.a : (360 - s.a) % 360), dCm: r2(s.y) }); }
  const wz = {
    side, lengthCm: Z, naturalCm: r2(L.natural),
    low: { dCm: r2(L.yL), angleDeg: ang(90 - ZJ.lowPointDegFromSideSeam), belowHipCm: r2(L.yL - m.hipDepth) },
    high: { dCm: r2(L.yH), angleDeg: ang(270 - ZJ.lowPointDegFromSideSeam) },
    halves: { front: { lengthCm: r2(L.halves.front) }, back: { lengthCm: r2(L.halves.back) } },
    atSeams: { gatherCm: r2(yG), farCm: r2(yF) },
    flapCm: WD.flapCm, post: { dCm: r2(postY), aboveLowCm: WD.postAboveLowCm, angleDeg: ang(90 - ZJ.lowPointDegFromSideSeam) },
    line: lineOut,
    // (2A, C2b) the finished girth of the base (darts closed) and its front half, every cm down to
    // the hem zip: the 3D base is drawn at this size round the wrap zip, and the line is put on it
    // by girth share, exactly as it is drafted
    girths: Array.from({ length: Math.floor(joinY) + 1 }, (_, d) => { const f = quarterAt(capF, d).f; const b = quarterAt(capB, d).f; return { dCm: d, cm: r2(2 * (f + b)), frontCm: r2(2 * f) }; }),
  };
  const entryZip = { side, lengthCm: zipLen, endDCm: r2(zipEnd), aboveLineCm: r2(yG - zipEnd) };
  const adjusters = [{ side, offsetBackCm: WD.gatherTabBackCm }, { side: side === 'left' ? 'right' : 'left', offsetBackCm: 0 }];
  return { pieces, wz, entryZip, adjusters, ventF: r1(Math.min(ventF, ventB)), Z, lowY: L.yL, yG, yF, zipLen, zipEnd, capF, capB, fWord, gWord };
}

// ---------------------------------------------------------------------------
// skirt-base
// ---------------------------------------------------------------------------

export function draftSkirtBase(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, fitOptions: LOWER_FIT });
    if (!P.ok) return P;
    const { m, fit, SA } = P;
    const B = SKIRT_DEFAULTS.base, C = DRAFT_DEFAULTS.draft;
    const joinY = B.joinBelowWaistCm;
    const hd = hipDepthCheck(m);
    if (hd) return hd;
    const band = fit.band;
    const J = S.joinCircumference('skirt-length', band);
    const Wg = fit.girths.waist, Hg = fit.girths.hip;
    const Wd = Wg + B.waistEaseCm, Hd = Hg + B.hipEaseCm;
    const notes = [...fit.notes], warnings = [...fit.warnings];
    // the design spec (garments/index.js passes the resolved cut): pleats and slits
    const design = input.design && typeof input.design === 'object' ? input.design : null;
    // Fit Standard 0.2: a wrap zip (the Lode mini base) and the lip hem
    const WZ = design && (design.wrapZip === 'left' || design.wrapZip === 'right') ? design.wrapZip : null;
    const LIP = design && design.hemLip === true ? S.MODULE_KINDS['skirt-base'].hemLipCm[1] : 0;
    const PL0 = design && design.pleats && design.pleats.style !== 'none' && design.pleats.depthCm >= 0.2 ? design.pleats : null;
    if (WZ && PL0) warnings.push('A base with a wrap zip is drafted without pleats: the zip line crosses every pleat.');
    const PL = WZ ? null : PL0;
    const pleatIntake = PL ? (PL.style === 'box' ? 4 : 2) * PL.depthCm : 0;
    const pleatCount = { front: 0, back: 0 };

    // Aldrich block quarters (as drafting.js draftSkirt).
    const hipHalf = Hd / 2, waistHalf = Wd / 2;
    const suppression = hipHalf - waistHalf;
    const backHip = hipHalf / 2 - C.frontHipExtraCm;
    const frontHip = hipHalf / 2 + C.frontHipExtraCm;
    let backDarts = Math.max(0, suppression * C.backDartShare);
    let frontDarts = Math.max(0, suppression * C.frontDartShare);
    if (backDarts > 0 && backDarts < C.minDartCm) { notes.push('The back dart would be tiny, so that shaping is taken out at the side seams.'); backDarts = 0; }
    if (frontDarts > 0 && frontDarts < C.minDartCm) { notes.push('The front dart would be tiny, so that shaping is taken out at the side seams.'); frontDarts = 0; }
    const sideEach = (suppression - backDarts - frontDarts) / 2;
    const common = { hipY: m.hipDepth, hemY: joinY, raise: C.sideWaistRaiseCm, transfer: 0 };
    // corr: what truing the waist across the closed darts (capDarts) takes off, given back to the waist
    const waistTargets = { back: backHip - backDarts - sideEach, front: frontHip - frontDarts - sideEach }, corr = { back: 0, front: 0 };
    const half = (kind, flare) => Dr.makeHalfPiece(kind, {
      ...common, sideFlare: flare,
      hipW: kind === 'back' ? backHip : frontHip,
      waistTarget: waistTargets[kind] + corr[kind],
      dartTotal: kind === 'back' ? backDarts : frontDarts,
      centreDrop: kind === 'back' ? C.cbDropCm : C.cfDropCm,
    });
    // Flare each half below the hip so its join edge is exactly its share of J
    // (front ¼ J + x, back ¼ J − x: the hip-line split, so both edges flare alike).
    const jq = joinQuarters(J);
    const solveHalf = (kind) => {
      const hipW = kind === 'back' ? backHip : frontHip;
      const q = kind === 'back' ? jq.back : jq.front;
      const f = solve((fl) => hemLengthOf(half(kind, fl)) - q, 0, Math.max(0.5, q - hipW + 1), 1e-9);
      return { f, h: half(kind, f) };
    };
    let fr = solveHalf('front'), bk = solveHalf('back');
    const maxFlare = Math.max(fr.f, bk.f);
    if (maxFlare > B.flareMaxCm) {
      return refuse(fit.mode === 'measure' ? 'hip' : 'fit.band', `To reach the band-${band} skirt-length join (${fmt(J)} cm) from your finished hip (${fmt(Hd)} cm) the skirt base would flare ${fmt(maxFlare)} cm per side-seam edge in the ${fmt(joinY - m.hipDepth)} cm below the hip — no longer a skirt block. ${fit.mode === 'measure' ? 'The SZUGAR Fit Standard has no smaller join yet.' : 'Choose the band that fits your hip, or made to measure.'}`);
    }
    if (maxFlare > B.flareWarnCm) warnings.push(`The side seams flare ${fmt(maxFlare)} cm per edge below the hip to reach the ${fmt(J)} cm join, so the base kicks out a little at the hem.`);
    if (fr.f < -1e-6 || bk.f < -1e-6) warnings.push('The join circumference is smaller than the hip here; the skirt base narrows below the hip.');
    const vent = ventSpec(m.hipDepth);
    const tagMap = (t) => (t === 'hem' ? 'join' : t);
    const A = S.ADJUSTERS['waist-tabs'];
    // Pull-on check: girth at the vent foot (the vents open everything above it).
    const footY = addSideVent(fr.h.outline, fr.h.segEdge.map(tagMap), { depthCm: vent.depthCm }).foot[1];
    // band: the same garment for every body in the band, so pass the top-of-band hip
    const bodyHip = fit.mode === 'band' ? S.FIT_BANDS.find((b) => b.id === fit.band).hip[1] : m.hip;
    const cb0 = cbOpeningSpec({ frontW: widthAtY(fr.h.outline, footY), backW: widthAtY(bk.h.outline, footY), bodyHip, footY: vent.depthCm, hipY: m.hipDepth });
    // with a wrap zip the entry zip at the gather-side seam opens the base instead (its note comes later)
    const cb = WZ ? { ...cb0, zip: false, note: '' } : cb0;
    const zipLen = cb.zip ? Math.min(B.zipLengthCm, m.hipDepth + B.zipBelowHipCm - C.cbDropCm, joinY - C.cbDropCm - 4) : 0;
    const bandTxt = fit.mode === 'band' ? `band ${band}` : `made to measure (joins band ${band})`;
    // slits on the 30 cm base, clamped below the vent foot (side) or near the hip line (others)
    if (WZ && design.slits && design.slits.length) warnings.push('A base with a wrap zip is drafted without slits: the wrap covers them.');
    const baseSlits = (design && !WZ ? design.slits : []).map((sl) => {
      const side = sl.at === 'left' || sl.at === 'right';
      let hi = side ? joinY - vent.depthCm - B.slitBelowVentCm : joinY - m.hipDepth - B.slitBelowHipCm;
      if (sl.at === 'cb' && zipLen) hi = Math.min(hi, joinY - (C.cbDropCm + zipLen + 2));
      return clampSlit(sl, hi, Math.min(4, hi), side ? `on the 30 cm skirt base a side slit stops ${fmt(B.slitBelowVentCm)} cm below the side vent` : 'on the 30 cm skirt base a slit stops near the hip line', warnings);
    });
    /** Mark one slit on a finished half (seam slits: a notch on the seam; others: a slit line to cut). */
    const addBaseSlit = (sl, { isFront, outline, segEdge, notches, guides, marks, pleats, intake }) => {
      const side = sl.at === 'left' || sl.at === 'right';
      const only = sl.at === 'cf' || sl.at === 'cb' ? '' : ` · ${sl.at.startsWith('left') ? 'left' : 'right'} side only`;
      const label = `${slitWords(sl.at)} slit ${fmt(sl.heightCm)} cm${only}`;
      if (side) {
        const pt = pointUpEdge(outline, segEdge, 'side', 'join', sl.heightCm);
        notches.push(pt.at);
        marks.push({ type: 'slit', at: add(pt.at, mul(pt.inward, 1.2)) });
        guides.push({ kind: 'line', label, from: pt.at, to: pt.bottom, points: pt.path });
        return;
      }
      if (sl.at === 'cb' && isFront) return;
      if (sl.at !== 'cb' && !isFront) return;
      // cf (on the fold), cb (the back seam) or left/right-front (a slit line on the front)
      let x = 0;
      if (sl.at.endsWith('-front')) {
        const xs = outline.filter((q, i) => segEdge[i] === 'join').map((q) => q[0]);
        x = 0.5 * Math.max(...xs);
        for (const pd of pleats || []) if (x > pd.x - 0.6 && x < pd.x + intake + 0.6) x = pd.x + intake + 0.8;
      }
      const yJ = edgeYAt(outline, segEdge, 'join', x);
      const top = [x, yJ - sl.heightCm];
      if (sl.at === 'cb') notches.push([0, top[1]]); else marks.push({ type: 'slit', at: top });
      guides.push({ kind: 'line', label, from: [x, yJ], to: top });
    };
    const mkHalf = (h, kind, flare) => {
      const isFront = kind === 'front';
      const hipSide = h.hipLine[h.hipLine.length - 1];
      const notches = [];
      if (isFront) notches.push(hipSide); else notches.push([hipSide[0], hipSide[1] - 0.4], [hipSide[0], hipSide[1] + 0.4]);
      if (!isFront && zipLen) notches.push([0, C.cbDropCm + zipLen]);
      for (const d of h.darts) notches.push(d.legs[0], d.legs[1]);
      const w = hipSide[0];
      // title block below the hip line, or above it when the hip is close to the join label
      const ly = m.hipDepth + 1.8 + 3 <= joinY - 1.2 ? m.hipDepth + 1.8 : m.hipDepth - 6.5;
      const labels = [
        ...titleLabels([1.2, ly], isFront ? 'SKIRT BASE FRONT' : 'SKIRT BASE BACK', [
          isFront ? 'Cut 1 on fold in each fabric' : 'Cut 2 in each fabric (a pair)',
          `${bandTxt} · W ${fmt(Wd)} H ${fmt(Hd)} cm finished`,
          `Join edge ${fmt(isFront ? jq.front : jq.back, 2)} cm of ${fmt(J)} cm (×4)`,
        ]),
        { text: 'HIP LINE', at: [isFront ? 2.4 : 1, m.hipDepth - 0.3], size: 'small' },
        { text: isFront ? 'CF — PLACE ON FOLD' : (zipLen ? `CB SEAM — zip ${fmt(zipLen)} cm` : 'CB SEAM'), at: [0.6, isFront ? 0.72 * m.hipDepth : Math.min(joinY - 1.5, m.hipDepth - 1.5)], rotate: -90, size: 'small' },
        { text: 'SKIRT-LENGTH JOIN — separating zip between the layers', at: [w * 0.12, joinY - 0.4], size: 'small' },
      ];
      const guides = [{ kind: 'line', label: '', from: [0, m.hipDepth], to: hipSide, points: h.hipLine.map((p) => p.slice()) }];
      if (isFront) guides.push({ kind: 'fold', label: 'Place on fold', from: [0, h.outline[0][1]], to: [0, joinY] });
      let gx = Math.max(4, w * 0.7);
      // dart caps: each waist dart is pressed towards the centre and the waist trued across it
      let capped = capDarts(h.outline, h.segEdge.map(tagMap), h.darts);
      // pleats: vertical strips from the waist to the join, clear of the darts and the side
      let pleatDefs = null;
      if (PL) {
        const sideWaistX = Math.max(...capped.outline.filter((q, i) => capped.segEdge[i] === 'waist').map((q) => q[0]));
        const gap = (PL.style === 'box' ? 2 : 1) * PL.depthCm + B.pleatSpareCm;
        const xs = pleatPositions(Math.round(PL.count / 4), B.pleatEndGapCm, sideWaistX - B.pleatSideGapCm, capped.darts, gap);
        pleatCount[kind] = xs.length;
        if (xs.length) {
          const ip = insertPleats(capped.outline, capped.segEdge, xs, pleatIntake);
          const T = (q) => [ip.X(q[0]), q[1]];
          capped = { outline: ip.outline, segEdge: ip.segEdge, darts: capped.darts.map((d) => ({ ...d, apex: T(d.apex), legs: d.legs.map(T), ...(d.cap ? { cap: T(d.cap) } : {}) })) };
          for (let i = 0; i < notches.length; i++) notches[i] = T(notches[i]);
          for (let i = 0; i < labels.length; i++) labels[i] = { ...labels[i], at: T(labels[i].at) };
          for (let i = 0; i < guides.length; i++) guides[i] = { ...guides[i], from: T(guides[i].from), to: T(guides[i].to), ...(guides[i].points ? { points: guides[i].points.map(T) } : {}) };
          gx = ip.X(gx);
          pleatDefs = ip.cross.map((c, j) => {
            const top = c.waist.left, bot = c.join.left, x0 = top[0];
            const lines = PL.style === 'box' ? [0, pleatIntake / 2, pleatIntake] : [0, pleatIntake];
            for (const [k2, off] of lines.entries()) {
              const label = j === 0 ? (PL.style === 'box' ? ['fold', 'centre', 'fold'][k2] : ['to', 'fold'][k2]) : '';
              guides.push({ kind: 'line', label, from: [x0 + off, top[1]], to: [x0 + off, bot[1]] });
            }
            guides.push({ kind: 'line', label: '', from: [x0 - 0.4, top[1] + PL.stitchedCm], to: [x0 + pleatIntake + 0.4, top[1] + PL.stitchedCm] });
            return { x: r2(x0), intakeCm: pleatIntake, edges: ['waist', 'join'], style: PL.style };
          });
          // a grainline in a pleat strip moves just clear of it
          for (const pd of pleatDefs) if (gx > pd.x - 0.5 && gx < pd.x + pleatIntake + 0.5) gx = pd.x + pleatIntake + 0.8;
        }
      }
      const v = addSideVent(capped.outline, capped.segEdge, { depthCm: vent.depthCm, lapCm: isFront ? vent.lapCm : 0, takeIn: isFront ? { perSideCm: A.takesInCm / 2, spacingCm: A.spacingCm } : null });
      guides.push(...v.positionGuides);
      if (isFront) notches.push(v.foot); else notches.push([v.foot[0], v.foot[1] - 0.4], [v.foot[0], v.foot[1] + 0.4]);
      labels.push({ text: isFront ? `LAP · vent ${fmt(vent.depthCm)} cm` : `VENT ${fmt(vent.depthCm)} cm`, at: [v.top[0] - (isFront ? 0.3 : 0.9), v.top[1] + 1.2], rotate: 90, size: 'small' });
      const marks = [];
      for (const sl of baseSlits) addBaseSlit(sl, { isFront, outline: v.outline, segEdge: v.segEdge, notches, guides, marks, pleats: pleatDefs, intake: pleatIntake });
      if (pleatDefs) labels.push({ text: `${pleatDefs.length} ${PL.style} pleats · stitch ${fmt(PL.stitchedCm)} cm`, at: [Math.max(1.2, gx - 9), joinY - 2.2], size: 'small' });
      // lip hem: both layers run on past the hem zip (the join), so the zip sits inside a finished edge
      const lip = LIP ? extendEdgeDown(v.outline, v.segEdge, 'join', LIP) : v;
      if (LIP) {
        const jp = v.outline.filter((q, i) => v.segEdge[i] === 'join' || v.segEdge[(i - 1 + v.outline.length) % v.outline.length] === 'join').sort((a, b) => a[0] - b[0]);
        guides.push({ kind: 'line', label: `HEM ZIP (skirt-length join) · lip ${fmt(LIP)} cm below`, from: jp[0], to: jp[jp.length - 1], points: jp });
      }
      return makePiece({
        id: `skirt-base/${kind}`, name: isFront ? 'Skirt base front' : 'Skirt base back', copies: isFront ? 1 : 2, onFold: isFront,
        outline: lip.outline, segEdge: lip.segEdge,
        allow: { waist: SA, side: SA, join: SA, centre: isFront ? 0 : SA, vent: SA, lapTop: SA },
        darts: capped.darts.map((d) => ({ ...d, edge: 'waist' })), notches, labels, guides,
        ...(marks.length ? { marks } : {}),
        ...(pleatDefs ? { pleats: pleatDefs } : {}),
        grainline: { from: [gx, 4], to: [gx, joinY - 3] },
      });
    };
    let frontP = mkHalf(fr.h, 'front', fr.f), backP = mkHalf(bk.h, 'back', bk.f);
    // truing the waist across the closed darts changes it by a millimetre or two: draft again with that given back
    for (let it = 0; it < 3; it++) {
      const eF = waistTargets.front - finishedEdgeLength(frontP, 'waist'), eB = waistTargets.back - finishedEdgeLength(backP, 'waist');
      if (Math.abs(eF) < 2e-3 && Math.abs(eB) < 2e-3) break;
      corr.front += eF; corr.back += eB;
      fr = solveHalf('front'); bk = solveHalf('back');
      frontP = mkHalf(fr.h, 'front', fr.f); backP = mkHalf(bk.h, 'back', bk.f);
    }
    const frontQ = finishedEdgeLength(frontP, 'waist'), backQ = finishedEdgeLength(backP, 'waist');
    const waistCm = 2 * (frontQ + backQ);
    const joinCm = 2 * (finishedEdgeLength(frontP, 'join') + finishedEdgeLength(backP, 'join')); // with any pleats closed
    // the Lode mini base: cut apart along the wrap zip, entry zip at the gather side, no CB zip
    const lode = WZ ? lodeBase({ frH: fr.h, bkH: bk.h, tagMap, m, SA, vent, A, LIP, side: WZ, band, joinY, bandTxt }) : null;
    const pieces = [...(lode ? lode.pieces : [frontP, backP]),
      ...waistbandPieces({ idPrefix: 'skirt-base', backQ, frontQ, SA, lapCm: vent.lapCm, cbZip: cb.zip }),
      tabPiece({ idPrefix: 'skirt-base', SA })];
    const wbW = COMMON_DEFAULTS.waistband.widthCm;
    const wbTotal = waistbandTotalCm(waistCm, vent.lapCm, cb.zip);
    const flareTxt = maxFlare <= 2.1
      ? 'so this base is very slightly A-line below the hip on purpose: it is the walking room every SZUGAR skirt length shares.'
      : `so this base is A-line below the hip (more than in band mode: a made-to-measure base uses the join of the band your hip falls in, band ${band}, which is sized for the top of that band, and your hip is lower in it).`;

    notes.unshift(
      `Close-fitting skirt block (Aldrich method) from the waist to the skirt-length join ${joinY} cm below it: ½ hip + ease = ${fmt(hipHalf, 2)} cm, hip line ${fmt(m.hipDepth)} cm down, front ${fmt(2 * C.frontHipExtraCm)} cm wider than the back on the hip line.`,
      `Waist suppression per half ${fmt(suppression, 2)} cm: back darts ${fmt(backDarts, 2)} cm, front dart${frontP.darts.length > 1 ? 's' : ''} ${fmt(frontDarts, 2)} cm, ${fmt(2 * sideEach, 2)} cm at the side seams.`,
      `Below the hip line each side-seam edge flares ${fmt((fr.f + bk.f) / 2, 2)} cm (front ${fmt(fr.f, 2)}, back ${fmt(bk.f, 2)}) so the join edge measures exactly ${fmt(J)} cm — the band-${band} skirt-length join (top-of-band hip + 6 cm ease + 4 cm swing). A straight block would hang at ${fmt(Hd)} cm there, ${flareTxt}`,
      `Join split like the hip line: ${fmt(jq.front, 2)} cm per front half piece, ${fmt(jq.back, 2)} cm per back half (front ${fmt(2 * jq.front, 2)} + back ${fmt(2 * jq.back, 2)} cm), so front and back flare alike, the side seam hangs straight, and it lines up with every SZUGAR skirt length.`,
      cb.note + (cb.zip ? ' The back bands fasten at CB with a link button.' : ''),
      ...waistNotes({ waistCm, wbW, wbTotal, vent, cbZip: cb.zip, hipY: m.hipDepth }),
      'Dart caps: the waist was trued with each dart closed, so the waist edge has a small peak over each dart. Cut it as drawn: it fills the folded dart and the waist stays a smooth line. Sew the darts in each layer and press them in opposite directions so the two layers lie flat together.',
      faceNote(),
      `Seam allowance ${fmt(SA)} cm everywhere (none on the CF fold); the join edge takes the zip tape between the layers.`,
    );
    if (PL) {
      const nP = 2 * (pleatCount.front + pleatCount.back);
      if (nP) {
        notes.push(PL.style === 'box'
          ? `${nP} box pleats, ${fmt(PL.depthCm)} cm deep (${fmt(pleatIntake)} cm of cloth each), let in between the darts: on each pleat bring the two fold lines to the centre line on the inside and press. Seen from side 2 they are inverted pleats, so the skirt reads differently on each face.`
          : `${nP} knife pleats, ${fmt(PL.depthCm)} cm deep (${fmt(pleatIntake)} cm of cloth each), let in between the darts, all facing towards the side seams: bring each fold line to its placement line ('to') and press.`,
          `Sew the pleats closed through both layers from the waist down ${fmt(PL.stitchedCm)} cm (the short cross line), then press them below. Fold them closed along the join edge before the zip tape goes on: the join measures exactly ${fmt(J)} cm with the pleats closed, so every SZUGAR skirt length still zips on, and below the stitching the pleats open as you move.`);
        if (nP < 4 * Math.round(PL.count / 4)) warnings.push(`${nP} ${PL.style} pleats fit between the darts at this size, not ${PL.count}: each needs ${fmt((PL.style === 'box' ? 2 : 1) * PL.depthCm + B.pleatSpareCm)} cm of room.`);
      } else warnings.push(`No ${PL.style} pleats fit between the darts at this size; the base is drafted plain.`);
    }
    for (const sl of baseSlits) {
      const side = sl.at === 'left' || sl.at === 'right';
      notes.push(side || sl.at === 'cb'
        ? `${slitWords(sl.at)[0].toUpperCase()}${slitWords(sl.at).slice(1)} slit ${fmt(sl.heightCm)} cm: leave the seam open ${fmt(sl.heightCm)} cm above the join (notch)${side ? ' on that side only' : ''} and bag the slit edges with the layers.`
        : `${slitWords(sl.at)[0].toUpperCase()}${slitWords(sl.at).slice(1)} slit ${fmt(sl.heightCm)} cm${sl.at === 'cf' ? ', on the fold line' : `, on the ${sl.at.startsWith('left') ? 'left' : 'right'} half only`}: before bagging, stitch the two layers together 0.5 cm each side of the slit line and across its top, cut the line to the stitching, then turn through as usual, so its edges come out finished on both faces.`);
    }

    if (LIP) notes.push(`Lip hem: both layers run ${fmt(LIP)} cm on past the hem zip (the skirt-length join, marked HEM ZIP) and are bagged separately, so the finished length is ${fmt(joinY + LIP)} cm and any SZUGAR skirt length still zips on between the lips.`);
    if (lode) {
      const L = lode, far = L.fWord, g = L.gWord;
      notes.push(
        `Wrap zip: a curved seam ${fmt(L.Z)} cm round (the band-${band} wrap zip of the Fit Standard), lowest ${fmt(L.wz.low.dCm)} cm below the waist (${fmt(L.wz.low.belowHipCm)} cm below the hip line) ${ZJ_WORDS.low} the ${g} side seam, rising to ${fmt(L.wz.high.dCm)} cm below the waist diametrically opposite, ${ZJ_WORDS.high} the ${far} side seam. Front and back halves ${fmt(L.wz.halves.front.lengthCm)} and ${fmt(L.wz.halves.back.lengthCm)} cm.`,
        'The front is cut whole (the line is not symmetric) and every base piece is cut apart along the wrap zip: sew each upper piece to its lower piece with the two halves of the separating zip between them, front half from the low point to the high point over the front, back half over the back. Retainer boxes meet at the low point under the tongue; top stops at the high point. Where a dart crosses the line it is sewn to the seam and the seam is sewn with it closed.',
        `A ${fmt(L.wz.flapCm)} cm self piped flap (cut 2, one per half) is caught into the seam above the zip and lies down over it, so with nothing attached the base shows one curved seam ending at the clasp.`,
        `Clasp post: fixed ${fmt(L.wz.post.aboveLowCm)} cm above the low point through an eyelet, a screw-back plate behind an interfaced stay. The plaque grips the post with a spring clutch and overlaps the flap end.`,
        `Entry: a ${fmt(L.zipLen)} cm invisible coil zip in the ${g} side seam from the waistband top, ending ${fmt(L.entryZip.aboveLineCm)} cm above the wrap zip at that seam. The ${far} side keeps a ${fmt(L.ventF)} cm vent (shortened so it stops above the wrap zip).`,
        `Adjusters: a button tab at each side waist (5 cm each). The ${g} tab sits ${fmt(WRAP_ZIP_DEFAULTS.gatherTabBackCm)} cm towards the back, clear of the entry zip; both lie flat under the bodice lap.`,
        'One face: the flap, the clasp post and the invisible zip exist on the face side only, so this base is cut once in the face cloth and once in a lining, bagged at the waist, the lip and the zip seams; it is not worn inside out.',
      );
    }
    const draft = {
      kind: 'skirt-base', label: 'Skirt base', band, fitMode: fit.mode, draftGirths: { waist: Wg, hip: Hg },
      pieces, reversible: !lode && input.reversible !== false,
      joins: [joinInfo('skirt-length', 'provides', band, { frontCm: r2(2 * jq.front), backCm: r2(2 * jq.back) }),
        ...(lode ? [joinInfo('wrap-zip', 'provides', band, { hip: WZ, halves: 2, halfCm: r2(lode.Z / 2) })] : [])],
      adjusters: [waistTabsAdjuster(vent, cb)],
      summary: {
        waistCm: r2(waistCm), hipCm: r2(2 * (frontHip + backHip)), joinCm: J, joinMeasuredCm: r2(joinCm),
        lengthCm: joinY, hipDepthCm: m.hipDepth, waistbandWidthCm: wbW, waistbandLengthCm: r2(wbTotal), waistSmallestCm: r2(waistCm - 10),
        ventDepthCm: r1(vent.depthCm), cbZipCm: r1(zipLen), pullOnCm: cb.pullOnCm,
        hipEaseCm: fit.mode === 'band' ? { atBandTop: B.hipEaseCm, atBandBottom: B.hipEaseCm + S.ADJUST_RANGE_CM } : { asDrafted: B.hipEaseCm + S.ADJUST_RANGE_CM / 2 },
        sideFlareFrontCm: r2(fr.f), sideFlareBackCm: r2(bk.f),
        dartsPerPiece: { front: frontP.darts.length, back: backP.darts.length },
        ...(design ? { pleats: PL ? { style: PL.style, count: 2 * (pleatCount.front + pleatCount.back), intakeCm: r2(pleatIntake), stitchedCm: PL.stitchedCm } : null, slits: baseSlits.map((x) => ({ ...x })) } : {}),
      },
      shape3d: {
        type: 'tube', anchor: 'waist', waistbandCm: wbW,
        rings: [{ d: 0, circ: r2(waistCm) }, { d: m.hipDepth, circ: r2(Hd) }, { d: joinY, circ: J }],
        ...(LIP ? { hemLipCm: LIP } : {}),
        ...(lode ? { wrapZip: lode.wz, entryZip: lode.entryZip, adjusters: lode.adjusters } : {}),
      },
      notes, warnings,
    };
    if (LIP || lode) {
      draft.summary.finishedLengthCm = joinY + LIP;
      if (LIP) draft.summary.hemLipCm = LIP;
      if (lode) {
        draft.summary.ventDepthCm = lode.ventF;
        draft.summary.wrapZip = { side: WZ, lengthCm: lode.Z, naturalCm: lode.wz.naturalCm, lowDCm: lode.wz.low.dCm, highDCm: lode.wz.high.dCm, halves: { front: lode.wz.halves.front.lengthCm, back: lode.wz.halves.back.lengthCm } };
        draft.summary.entryZip = { ...lode.entryZip };
      }
    }
    if (design) {
      draft.designPending = [];
      draft.shape3d.design = design3d('skirt-base', { ...design, slits: baseSlits, pleats: PL ? { ...PL, count: 2 * (pleatCount.front + pleatCount.back) || PL.count } : design.pleats }, { J }, input.drape);
    }
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The skirt base could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

// ---------------------------------------------------------------------------
// skirt-length
// ---------------------------------------------------------------------------

/** Finished skirt length from the waist for a length option. */
export function skirtLengthFromWaist(m, length) {
  return skirtLengthInfo(m, length).cm;
}

/** Finished length from the waist and where it came from: {cm, source, note?}. */
export function skirtLengthInfo(m, length) {
  const L = SKIRT_DEFAULTS.length;
  const measuredWtf = isNum(m.waistToFloor);
  const wtf = measuredWtf ? m.waistToFloor : L.waistToFloorFromHeight * m.height;
  // Scale every length by the waist-to-floor when it is measured, so knee,
  // midi and maxi stay consistent with each other.
  const k = measuredWtf ? wtf / (L.waistToFloorFromHeight * m.height) : 1;
  if (length === 'knee') {
    const est = measuredWtf ? L.kneeFromWaistToFloor * wtf : L.kneeFromHeight * m.height;
    if (isNum(m.skirtLength)) {
      const [lo, hi] = L.kneeMeasuredShare;
      if (m.skirtLength >= lo * wtf && m.skirtLength <= hi * wtf) return { cm: m.skirtLength, source: 'measured' };
      return { cm: est, source: 'estimated', note: `Your skirt length (${fmt(m.skirtLength)} cm) is not a knee length for a ${fmt(wtf)} cm waist-to-floor, so the knee length is estimated at ${fmt(est)} cm instead.` };
    }
    return { cm: est, source: 'estimated' };
  }
  if (length === 'midi') return { cm: L.midiFromHeight * m.height * k, source: 'estimated' };
  return { cm: wtf - L.maxiAboveFloorCm, source: measuredWtf ? 'measured' : 'estimated' };
}

export function draftSkirtLength(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, optionSpec: SKIRT_LENGTH_OPTIONS, optionDefaults: SKIRT_LENGTH_DEFAULT_OPTIONS, fitOptions: LOWER_FIT });
    if (!P.ok) return P;
    if (input.design && typeof input.design === 'object') return draftDesignedLength(P, input);
    const { m, fit, SA, HA, options } = P;
    const { length, shape } = options;
    const D = SKIRT_DEFAULTS.length;
    const band = fit.band;
    const J = S.joinCircumference('skirt-length', band);
    const joinY = SKIRT_DEFAULTS.base.joinBelowWaistCm;
    const hd = hipDepthCheck(m);
    if (hd) return hd;
    const li = skirtLengthInfo(m, length);
    const total = li.cm;
    const L = total - joinY;
    if (L < D.minExtensionCm) {
      return refuse('options.length', `A ${length} length would end ${fmt(total)} cm below your waist, too close to the join (${joinY} cm). Choose a longer length.`);
    }
    // an extension has no waist or hip of its own: only its join matters, so the base's
    // girth notes and warnings (waist tabs, loose hip) are not repeated here
    const notes = [extensionFitNote(fit, 'skirt base', J)], warnings = [];
    if (li.note) notes.push(li.note);
    const jq = joinQuarters(J); // per half piece: front ¼ J + x, back ¼ J − x (as the base)
    const k = D.hemGrowth[shape];
    const hemCirc = J + k * L;
    const flared = shape === 'flared';
    const slit = shape === 'straight' ? D.slitCm[length] : 0;
    const bandTxt = fit.mode === 'band' ? `band ${band}` : `made to measure (joins band ${band})`;

    // Half-piece geometry: centre on the left (x = 0), side seam on the right.
    // Every half piece turns the same angle, so front (top q = ¼ J + x) and back
    // (¼ J − x) hems both open by L × th and the side seams stay radial.
    const Theta = (hemCirc - J) / L;         // total spread angle round the body (radians)
    const th = Theta / 4;                    // per half piece
    const geom = (q) => {
      let top, hem;
      if (k === 0) {
        top = [[0, 0], [q, 0]];
        hem = [[q, L], [0, L]];
      } else {
        const r = q / th;                    // top arc radius
        const O = [0, -r];
        const n = Math.max(12, Math.ceil(th * 60));
        top = arcPoints(O, r, Math.PI / 2, Math.PI / 2 - th, n);
        hem = arcPoints(O, r + L, Math.PI / 2 - th, Math.PI / 2, Math.max(16, Math.ceil(th * 90)));
      }
      const outline = [...top, ...hem];
      const segEdge = [...top.map(() => 'join'), ...hem.map(() => 'hem')];
      segEdge[top.length - 1] = 'side';
      segEdge[outline.length - 1] = 'centre';
      return { outline, segEdge, sideTop: top[top.length - 1], sideHem: hem[0] };
    };

    const mk = (kind) => {
      const isFront = kind === 'front';
      const q = isFront ? jq.front : jq.back;
      const { outline, segEdge, sideTop, sideHem } = geom(q);
      const onFold = !flared;
      const notches = [];
      const sideDir = [(sideHem[0] - sideTop[0]) / L, (sideHem[1] - sideTop[1]) / L];
      const at = (d) => [sideTop[0] + sideDir[0] * d, sideTop[1] + sideDir[1] * d];
      if (isFront) notches.push(at(10)); else notches.push(at(9.6), at(10.4));
      if (slit) notches.push(at(L - slit));
      const marks = slit ? [{ type: 'slit', at: at(L - slit), label: `slit ${slit} cm` }] : [];
      const gx = Math.min(q * 0.35, 8);
      const labels = [
        ...titleLabels([gx + 1.2, 4], `SKIRT LENGTH ${isFront ? 'FRONT' : 'BACK'}`, [
          onFold ? 'Cut 1 on fold in each fabric' : 'Cut 2 in each fabric (a pair)',
          `${length} · ${shape} · ${bandTxt}`,
          `Top edge ${fmt(q, 2)} cm of the ${fmt(J)} cm join · hem ${fmt(hemCirc)} cm`,
          `Length ${fmt(L)} cm below the join (${fmt(total)} cm from the waist)`,
        ]),
        { text: onFold ? (isFront ? 'CF — PLACE ON FOLD' : 'CB — PLACE ON FOLD') : (isFront ? 'CF SEAM' : 'CB SEAM'), at: [0.6, Math.min(L - 2, 24)], rotate: -90, size: 'small' },
        { text: 'JOIN — zips to the skirt base', at: [1, 1.1], size: 'small' },
      ];
      const guides = onFold ? [{ kind: 'fold', label: 'Place on fold', from: [0, 0], to: [0, L] }] : [];
      return makePiece({
        id: `skirt-length/${kind}`, name: `Skirt length ${kind}`, copies: onFold ? 1 : 2, onFold,
        outline, segEdge, allow: { join: SA, side: SA, hem: HA, centre: onFold ? 0 : SA },
        notches, marks, labels, guides,
        grainline: { from: [gx, 3], to: [gx, L - 3] },
      });
    };
    const pieces = [mk('front'), mk('back')];
    const topMeasured = 2 * (edgeLength(pieces[0], 'join') + edgeLength(pieces[1], 'join'));

    notes.unshift(
      `Skirt length extension: ${length} (${fmt(total)} cm from the waist, ${fmt(L)} cm below the join), ${shape}. Top edge exactly ${fmt(J)} cm — the band-${band} skirt-length join — split like the base (${fmt(jq.front, 2)} cm per front half piece, ${fmt(jq.back, 2)} cm per back half) so the side seams line up with every SZUGAR skirt base.`,
      k === 0
        ? `Straight tube: hem ${fmt(hemCirc)} cm, the same as the join.`
        : `${shape === 'flared' ? 'Flared' : 'A-line'}: slash-and-spread to a circle segment — each half piece turns ${fmt(th * 180 / Math.PI)}° so its top keeps its share of the join and the hem opens to ${fmt(hemCirc)} cm round. Top and hem meet the seams at right angles.`,
      faceNote(),
      `Seam allowance ${fmt(SA)} cm, hem allowance ${fmt(HA)} cm: the two layers are stitched together at the hem line and turned (a bagged hem), so level the hem on the body first, then trim the allowance to 1 cm.`,
    );
    if (flared) notes.push('Flared panels are too wide to cut on the fold, so CF and CB are seams. Let the panels hang for a day before levelling the hem — the bias drops.');
    if (slit) notes.push(`A straight ${length} tube needs walking room: leave the side seams open ${slit} cm above the hem (notch) and bag the slit edges with the hem.`);

    const rings = [];
    const steps = Math.max(2, Math.ceil(L / 10));
    for (let i = 0; i <= steps; i++) { const d = (L * i) / steps; rings.push({ d: r1(d), circ: r2(J + (hemCirc - J) * (d / L)) }); }
    rings[0].circ = J;

    const draft = {
      kind: 'skirt-length', label: `Skirt length (${length}, ${shape})`, band, fitMode: fit.mode, draftGirths: { waist: fit.girths.waist, hip: fit.girths.hip },
      options: { length, shape }, pieces, reversible: true,
      joins: [joinInfo('skirt-length', 'attaches', band, { frontCm: r2(2 * jq.front), backCm: r2(2 * jq.back) })],
      adjusters: [],
      summary: { joinCm: J, joinMeasuredCm: r2(topMeasured), hemCm: r2(hemCirc), lengthCm: r2(L), totalLengthFromWaistCm: r2(total), slitCm: slit },
      shape3d: { type: 'tube', anchor: 'join:skirt-length', shape, rings },
      notes, warnings,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The skirt length could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

// ---------------------------------------------------------------------------
// skirt-length with a cut (the design spec): one cone development for every shape
// ---------------------------------------------------------------------------
//
// Body angle theta: 0 = CF, 90 = the wearer's left, 180 = CB, 270 = the wearer's right.
// U(theta) is the position along the join from CF (front quarter ¼ J + x, back ¼ J − x,
// as the base), increasing towards the left and round. A panel covering [ta, tb] is the
// development of a cone: its top is an arc of curvature kappa = Theta / (g·J) (Theta the
// total spread angle, negative for a pencil; g the gather ratio), and every point of the
// hem lies L + hemOffsetCm(theta) down the radial line from its top point, so the pattern
// and the 3D share one hem function. Each piece is drawn as seen from outside (side 1 up):
// front with the wearer's left to the right, back with the wearer's right to the right.

/** U(theta): position along the join from CF (cm), continuous and increasing round the body. */
function joinPos(theta, jq) {
  const J = 2 * (jq.front + jq.back);
  const k = Math.floor((theta + 180) / 360);
  const t = theta - 360 * k; // [-180, 180)
  const a = Math.abs(t), sg = t < 0 ? -1 : 1;
  const u = a <= 90 ? (jq.front * a) / 90 : jq.front + (jq.back * (a - 90)) / 90;
  return J * k + sg * u;
}
/** Top point and downward radial direction at arc position s from the anchor line. */
function coneAt(s, kappa) {
  if (Math.abs(kappa) < 1e-12) return { top: [s, 0], dir: [0, 1] };
  const ph = kappa * s;
  return { top: [Math.sin(ph) / kappa, -(1 - Math.cos(ph)) / kappa], dir: [Math.sin(ph), Math.cos(ph)] };
}

function draftDesignedLength(P, input) {
  const { m, fit, SA, HA } = P;
  const design = input.design, sk = design.skirt;
  const D = SKIRT_DEFAULTS.length;
  const band = fit.band;
  const J = S.joinCircumference('skirt-length', band);
  const joinY = SKIRT_DEFAULTS.base.joinBelowWaistCm;
  const hd = hipDepthCheck(m);
  if (hd) return hd;
  const notes = [extensionFitNote(fit, 'skirt base', J)], warnings = [], pending = [];
  const jq = joinQuarters(J);
  const bandTxt = fit.mode === 'band' ? `band ${band}` : `made to measure (joins band ${band})`;

  // ---- what is drafted: the nearest base for E and C silhouettes, gathers, pleated folds
  let shape = sk.silhouette;
  if (shape === 'tiered' || shape === 'trumpet') shape = 'flared';
  let foldPleats = sk.folds === 'pleated';
  if (foldPleats && (shape === 'godet' || shape === 'circle' || (design.wrap && typeof design.wrap === 'object'))) { pending.push('skirt.folds=pleated'); foldPleats = false; }
  const g = sk.folds === 'gathered' && ['straight', 'a-line', 'flared'].includes(sk.silhouette) ? D.gatherRatio : 1;
  let wrap = design.wrap && typeof design.wrap === 'object' ? design.wrap : null;
  if (wrap && !['pencil', 'straight', 'a-line', 'flared'].includes(shape)) {
    pending.push('wrap');
    warnings.push(`A wrap on a ${sk.silhouette} skirt is a 3D concept for now (the one-piece wrap is drafted for pencil, straight, A-line and flared skirts); this is the ${sk.silhouette} skirt without the wrap.`);
    wrap = null;
  }
  if (wrap && wrap.side === 'left') pending.push('wrap.side=left');

  // ---- length (finished, from the waist) and the hem function
  const wtf = isNum(m.waistToFloor) ? m.waistToFloor : D.waistToFloorFromHeight * m.height;
  const li = sk.length === 'floor' ? { cm: wtf - D.floorClearCm, source: isNum(m.waistToFloor) ? 'measured' : 'estimated' } : skirtLengthInfo(m, sk.length);
  if (li.note) notes.push(li.note);
  let total = li.cm + sk.extraCm;
  const hemD = design.hem.shape === 'handkerchief' ? { ...design.hem, shape: 'level' } : design.hem;
  const asymD = design.asym && design.asym.side !== 'none' && Math.abs(design.asym.hemCm) > 1e-9 ? design.asym : null;
  const off0 = (th) => hemOffsetCm(th, hemD, asymD);
  let maxOff = -Infinity;
  for (let th = 0; th < 360; th += 1) maxOff = Math.max(maxOff, off0(th));
  if (total + maxOff > wtf - D.minFloorClearCm + 1e-9) {
    const cut = total + maxOff - (wtf - D.minFloorClearCm);
    warnings.push(`The lowest point of the hem would reach the floor, so the whole length is ${fmt(cut)} cm shorter: it now clears the floor by ${fmt(D.minFloorClearCm)} cm at its lowest.`);
    total -= cut;
  }
  const L = total - joinY;
  if (L < D.minExtensionCm) return refuse('cut.skirt.length', `A ${sk.length} length would end ${fmt(total)} cm below your waist, too close to the join (${joinY} cm). Choose a longer length.`);
  const off = (th) => Math.max(off0(th), D.minExtensionCm - L);
  const lenAt = (th) => L + off(th);

  // ---- spread angle Theta (radians round the whole skirt)
  let Theta;
  if (shape === 'pencil') Theta = ((sk.taper - 1) * J) / L;
  else if (shape === 'circle') Theta = 2 * Math.PI * sk.suns;
  else if (shape === 'godet') Theta = 0;
  else Theta = D.hemGrowth[shape];
  const kappa = Theta / (g * J);
  const Uc = (th) => g * joinPos(th, jq);
  const hemCirc = g * J + Theta * L; // at the nominal length, before godets

  // ---- slits: the design's, or the walking room a straight or pencil skirt needs
  let slits = design.slits.map((x) => ({ ...x }));
  if (!slits.length && shape === 'pencil') { slits = [{ at: 'cb', heightCm: D.pencilSlitCm }]; notes.push(`A pencil skirt needs walking room, so it has a ${D.pencilSlitCm} cm CB slit.`); }
  const walking = !slits.length && shape === 'straight' && !wrap ? D.slitCm[sk.length === 'floor' ? 'maxi' : sk.length] || 0 : 0;
  if (walking) slits = [{ at: 'left', heightCm: walking }, { at: 'right', heightCm: walking }];
  // the wrap flap: its free edge falls on the left front (the join zip starts at the left side seam)
  const ov = wrap ? wrap.overlapCm : 0;
  const thFree = wrap ? 90 - (90 * Math.min(ov, jq.front)) / jq.front : null;
  slits = slits.map((sl) => {
    let th = SLIT_THETA[sl.at];
    if (wrap && th > thFree - 1e-9 && th <= 90 + 1e-9) th = thFree + (90 * D.wrapUnderSlitInCm) / jq.front; // under the flap, by its free edge
    const hi = lenAt(th) - D.slitTopBelowJoinCm;
    return { ...clampSlit(sl, hi, Math.min(D.minSlitCm, hi), `it stops ${fmt(D.slitTopBelowJoinCm)} cm below the join`, warnings), theta: th };
  });

  // ---- godets: triangle inserts set into slits from the hem, evenly round the body from CF
  let godets = null;
  if (shape === 'godet') {
    const gd = sk.godets;
    let depth = gd.depthCm, width = gd.widthCm;
    const minLen = Math.min(...Array.from({ length: 360 }, (_, t) => lenAt(t)));
    if (depth > minLen - D.godetBelowJoinCm) { depth = r1(minLen - D.godetBelowJoinCm); warnings.push(`The godets are ${fmt(depth)} cm deep, not ${fmt(gd.depthCm)} cm: their points stay ${fmt(D.godetBelowJoinCm)} cm below the join.`); }
    if (width > D.godetMaxAngle * depth) { width = r1(D.godetMaxAngle * depth); warnings.push(`The godets are ${fmt(width)} cm wide at the hem, not ${fmt(gd.widthCm)} cm: a godet this deep opens at most to a ${Math.round((D.godetMaxAngle * 180) / Math.PI)}° fan.`); }
    godets = { count: gd.count, depthCm: depth, widthCm: width, thetas: Array.from({ length: gd.count }, (_, k) => (360 * k) / gd.count) };
  }

  // ---- symmetric or one-sided
  const pointAsym = hemD.shape === 'point' && hemD.pointDeg % 180 !== 0;
  const symmetric = !asymD && !pointAsym && !wrap;
  const gores = shape === 'circle' && sk.suns > D.circleGoreSuns;
  const seamy = shape === 'flared' || shape === 'circle';
  const cfSeam = seamy || slits.some((x) => x.at === 'cf');
  const cbSeam = seamy || slits.some((x) => x.at === 'cb');

  /** One panel: [ta, tb] (ta < tb), anchor t0, edge tags; returns outline, tags, and where things are. */
  const panel = ({ ta, tb, t0, leftTag, rightTag, topTags = null }) => {
    const ths = [ta];
    const step = 1;
    for (let t = Math.ceil(ta / step) * step; t < tb - 1e-9; t += step) if (t > ta + 1e-9) ths.push(t);
    for (const b of [-270, -180, -90, 0, 90, 180, 270, 360]) if (b > ta + 1e-9 && b < tb - 1e-9 && !ths.some((t) => Math.abs(t - b) < 1e-9)) ths.push(b);
    ths.push(tb);
    ths.sort((a, b) => a - b);
    const at = (th) => { const c = coneAt(Uc(th) - Uc(t0), kappa); return { top: c.top, dir: c.dir, hem: add(c.top, mul(c.dir, lenAt(th))) }; };
    const P2 = ths.map(at);
    const outline = [], tags = [];
    P2.forEach((q, i) => { outline.push(q.top); tags.push(i === P2.length - 1 ? rightTag : (topTags ? topTags(ths[i], ths[i + 1]) : 'join')); });
    for (let i = P2.length - 1; i >= 0; i--) { outline.push(P2[i].hem); tags.push(i === 0 ? leftTag : 'hem'); }
    return { outline, segEdge: tags, at, ta, tb, t0 };
  };

  // ---- the panels round the body
  const sideTag = (b) => (symmetric ? (b % 180 === 90 ? 'side' : b % 180 === 0 ? 'centre' : 'seam') : ({ 90: 'sideL', 270: 'sideR', [-90]: 'sideR', 0: 'centre', 180: 'centre', [-180]: 'centre', 360: 'centre' })[b] || `seam${((b % 360) + 360) % 360}`);
  const plans = [];
  if (wrap) {
    plans.push({ id: 'wrap', name: 'Wrap skirt length', ta: thFree - 360, tb: 90, wrap: true });
  } else {
    // seams round the body (degrees in [-90, 270)): sides always; CF, CB when needed; gores
    const cuts = [-90, 90, ...(cfSeam ? [0] : []), ...(cbSeam ? [180] : []), ...(gores ? [-45, 45, 135, 225] : [])].sort((a, b) => a - b);
    const ranges = cuts.map((c, i) => [c, i + 1 < cuts.length ? cuts[i + 1] : cuts[0] + 360]);
    for (const [a, b] of ranges) {
      const front = a < 90 && b <= 90 + 1e-9;
      const lo = front ? a : a, hi = b;
      if (symmetric) {
        // a half piece stands for both sides: keep [0, 90] and [180, 270] (with the fold, if any, at 0 or 180)
        const inFront = lo >= -1e-9 && hi <= 90 + 1e-9, inBack = lo >= 180 - 1e-9 && hi <= 270 + 1e-9;
        const foldF = !cfSeam && lo < 0 && hi > 0, foldB = !cbSeam && lo < 180 && hi > 180;
        if (foldF) plans.push({ ta: 0, tb: hi, fold: true, front: true });
        else if (foldB) plans.push({ ta: 180, tb: hi, fold: true, front: false });
        else if (inFront || inBack) plans.push({ ta: lo, tb: hi, front: inFront });
      } else plans.push({ ta: lo, tb: hi, front: front || (lo < 90 && hi <= 90) });
    }
  }
  const nameOf = (pl) => {
    if (pl.wrap) return ['wrap', 'Wrap skirt length'];
    const fr = pl.ta < 90 - 1e-9 && pl.tb <= 90 + 1e-9;
    const part = fr ? 'front' : 'back';
    if (symmetric) {
      if (!gores) return [part, `Skirt length ${part}`];
      const centreSide = Math.abs(pl.ta % 180) < 1e-9;
      return [`${part}-${centreSide ? 'centre' : 'side'}`, `Skirt length ${part} ${centreSide ? 'centre' : 'side'} gore`];
    }
    const mid = (pl.ta + pl.tb) / 2, side = (Math.sin((mid * Math.PI) / 180) > 0.2) ? 'left' : (Math.sin((mid * Math.PI) / 180) < -0.2) ? 'right' : '';
    const crossesCentre = pl.ta < (fr ? 0 : 180) - 1e-9 && pl.tb > (fr ? 0 : 180) + 1e-9;
    if (crossesCentre && !gores) return [part, `Skirt length ${part}`];
    const gore = gores ? (Math.abs(((pl.ta % 90) + 90) % 90) < 1e-9 && Math.abs(((pl.tb % 90) + 90) % 90 - 45) < 1e-9 ? 'centre-' : Math.abs(((pl.tb % 90) + 90) % 90) < 1e-9 && Math.abs(((pl.ta % 90) + 90) % 90 - 45) < 1e-9 ? 'side-' : '') : '';
    return [`${part}-${gore}${side || 'centre'}`, `Skirt length ${part} ${gore.replace('-', ' ')}${side || 'centre'}`];
  };

  const pieces = [], hemEdges = [];
  const ids = new Set();
  for (const pl of plans) {
    const [id0, name] = nameOf(pl);
    let id = id0, k = 2;
    while (ids.has(id)) id = `${id0}-${k++}`;
    ids.add(id);
    const anchor = pl.wrap ? null : (pl.ta <= 0 + 1e-9 && pl.tb >= 0 - 1e-9 ? 0 : pl.ta <= 180 + 1e-9 && pl.tb >= 180 - 1e-9 ? 180 : (pl.ta + pl.tb) / 2);
    const t0 = pl.wrap ? (pl.ta + pl.tb) / 2 : (pl.fold ? pl.ta : anchor);
    const leftTag = pl.wrap ? 'wrapEdge' : sideTag(pl.ta), rightTag = pl.wrap ? 'innerEnd' : sideTag(pl.tb);
    const topTags = pl.wrap ? (a) => (a < -270 - 1e-9 ? 'overlapTop' : 'join') : null;
    const pn = panel({ ta: pl.ta, tb: pl.tb, t0, leftTag, rightTag, topTags });
    let { outline, segEdge } = pn;
    const notches = [], marks = [], guides = [], labels = [];
    const allow = { join: SA, hem: HA, side: SA, sideL: SA, sideR: SA, centre: pl.fold ? 0 : SA, seam: SA, overlapTop: SA, wrapEdge: SA, innerEnd: SA, turnBackTop: SA };
    for (const t of segEdge) if (allow[t] === undefined) allow[t] = SA;
    const isFront = pl.ta < 90 - 1e-9 && pl.tb <= 90 + 1e-9;
    // side-seam notches: one on the front, two on the back (10 cm down), as every SZUGAR length
    for (const [th, tag] of [[pl.ta, leftTag], [pl.tb, rightTag]]) {
      if (!/^side/.test(tag)) continue;
      const a = pn.at(th), p0 = (d) => add(a.top, mul(a.dir, d));
      if (isFront) notches.push(p0(10)); else notches.push(p0(9.6), p0(10.4));
    }
    // the wrap: a turn-back along the free edge (side 2 out), its fold line, snaps and the ring tab
    let wrapInfo = null;
    if (pl.wrap) {
      const a = pn.at(pl.ta), tb2 = wrap.showReverse ? D.wrapTurnBackCm : 0;
      const nrm = [-a.dir[1], a.dir[0]]; // perpendicular to the free edge, outward (to the left)
      const out = (nrm[0] < 0 ? nrm : mul(nrm, -1));
      if (tb2) {
        // replace the free edge (hem corner -> top corner) with the turn-back strip beyond it
        const n = outline.length;
        const H = outline[n - 1], T = outline[0]; // hem at ta, top at ta
        const H2 = add(H, mul(out, tb2)), T2 = add(T, mul(out, tb2));
        outline = [T2, ...outline.slice(0, n - 1), H, H2];
        segEdge = ['turnBackTop', ...segEdge.slice(0, n - 1), 'hem', 'wrapEdge'];
        // the hem segment H -> H2 continues the hem; outline[n] (H) was tagged wrapEdge: make it hem
        guides.push({ kind: 'line', label: 'fold back · side 2 shows', from: H, to: T });
      }
      // snaps: on the flap's inside at its free edge (under the ring tab) and half-way along it,
      // and their partners on the layer underneath, at the same place round the body
      const sAt = (th) => pn.at(th).top;
      const thTab = thFree - 360 + (90 * 2) / jq.front, thMid = thFree - 360 + (90 * (ov / 2)) / jq.front;
      const inward = (th) => add(sAt(th), mul(pn.at(th).dir, 2));
      marks.push({ type: 'snap', at: inward(thTab) }, { type: 'snap', at: inward(thMid) }, { type: 'snap', at: inward(thTab + 360) }, { type: 'snap', at: inward(thMid + 360) });
      marks.push({ type: 'tab', at: add(sAt(pl.ta + (90 * 0.8) / jq.front), mul(pn.at(pl.ta).dir, 0.6)), angle: 0 });
      // the zip runs from the left side seam (here) round to the inner end
      const zs = pn.at(-270).top;
      notches.push(zs);
      wrapInfo = { thFree, zipStart: zs };
    }
    // slits on this piece: seam slits as a notch up the seam, others as a slit line to cut
    const pieceSlits = [];
    const within = (th) => {
      // the angle as this piece sees it (symmetric half pieces stand for both sides)
      const cands = [th, th - 360, th + 360, ...(symmetric ? [-th, 360 - th, -th + 360, 180 - (th - 180)] : [])];
      return cands.find((c) => c >= pl.ta - 1e-6 && c <= pl.tb + 1e-6);
    };
    for (const sl of slits) {
      const th = within(sl.theta);
      if (th === undefined) continue;
      const a = pn.at(th), top = add(a.hem, mul(a.dir, -sl.heightCm));
      const only = symmetric && sl.at !== 'cf' && sl.at !== 'cb' ? ` · ${sl.at.startsWith('left') ? 'left' : 'right'} side only` : '';
      const label = `${slitWords(sl.at)} slit ${fmt(sl.heightCm)} cm${only}`;
      const onEdge = Math.abs(th - pl.ta) < 1e-6 || Math.abs(th - pl.tb) < 1e-6;
      const edgeTag = Math.abs(th - pl.ta) < 1e-6 ? leftTag : rightTag;
      if (onEdge && !(pl.fold && Math.abs(th - pl.ta) < 1e-6)) notches.push(top);
      else marks.push({ type: 'slit', at: top });
      guides.push({ kind: 'line', label, from: a.hem, to: top });
      pieceSlits.push({ at: sl.at, heightCm: sl.heightCm, theta: th, onEdge: onEdge ? edgeTag : null });
    }
    // godets: slit lines from the hem (or the seam opened) where each godet is set in
    const pieceGodets = [];
    if (godets) {
      for (const gth of godets.thetas) {
        const th = within(gth);
        if (th === undefined || pieceGodets.some((q) => Math.abs(q - th) < 1e-6)) continue;
        const a = pn.at(th), top = add(a.hem, mul(a.dir, -godets.depthCm));
        const onEdge = Math.abs(th - pl.ta) < 1e-6 || Math.abs(th - pl.tb) < 1e-6;
        if (onEdge && !(pl.fold && Math.abs(th - pl.ta) < 1e-6)) notches.push(top); else marks.push({ type: 'slit', at: top });
        guides.push({ kind: 'line', label: pieceGodets.length ? '' : 'godet', from: a.hem, to: top });
        pieceGodets.push(th);
      }
    }
    // folds 'pleated': knife pleats let in as strips from the join to the hem, clear of the edges,
    // slit lines and godets (drawn after the marks above, which are moved across with them)
    let piecePleats = null;
    if (foldPleats) {
      const D2 = D.foldPleatDepthCm, intake = 2 * D2;
      const topXs = outline.filter((q, i) => segEdge[i] === 'join').map((q) => q[0]);
      const hemXs = outline.filter((q, i) => segEdge[i] === 'hem').map((q) => q[0]);
      const lo = Math.max(Math.min(...topXs), Math.min(...hemXs)) + D.foldPleatEdgeGapCm, hi = Math.min(Math.max(...topXs), Math.max(...hemXs)) - D.foldPleatEdgeGapCm;
      const avoid = [...marks.map((mk) => mk.at[0]), ...guides.map((gd) => gd.from[0])];
      const n = Math.max(0, Math.round((hi - lo) / D.foldPleatEveryCm));
      const xs = Array.from({ length: n }, (_, j) => lo + ((j + 0.5) * (hi - lo)) / n).filter((x) => avoid.every((a) => Math.abs(a - x) > 1.2));
      if (xs.length) {
        const ip = insertPleats(outline, segEdge, xs, intake, ['join', 'hem']);
        const T = (q) => [ip.X(q[0]), q[1]];
        outline = ip.outline; segEdge = ip.segEdge;
        for (let i = 0; i < notches.length; i++) notches[i] = T(notches[i]);
        for (const mk of marks) mk.at = T(mk.at);
        for (const gd of guides) { gd.from = T(gd.from); gd.to = T(gd.to); }
        piecePleats = ip.cross.map((c, j) => {
          const top = c.join.left, bot = c.hem.left;
          guides.push({ kind: 'line', label: j === 0 ? 'to' : '', from: top, to: bot }, { kind: 'line', label: j === 0 ? 'fold' : '', from: [top[0] + intake, top[1]], to: [bot[0] + intake, bot[1]] });
          return { x: r2(top[0]), intakeCm: intake, edges: ['join', 'hem'], style: 'knife' };
        });
      }
    }
    // the railroaded wrap: turned a quarter so the grain runs round the body
    const rot = pl.wrap ? (q) => [-q[1], q[0]] : (q) => q;
    if (pl.wrap) {
      outline = outline.map(rot);
      for (const arr of [notches]) for (let i = 0; i < arr.length; i++) arr[i] = rot(arr[i]);
      for (const mk of marks) mk.at = rot(mk.at);
      for (const gd of guides) { gd.from = rot(gd.from); gd.to = rot(gd.to); }
    }
    // labels and grain
    const xs = outline.map((q) => q[0]), ys = outline.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const single = !symmetric;
    const copies = pl.fold ? 1 : single ? 1 : 2;
    const cutWords = pl.fold ? 'Cut 1 on fold in each fabric' : single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric (a pair)';
    const lengthWords = `Length ${fmt(L)} cm below the join (${fmt(total)} cm from the waist)`;
    let grain;
    if (pl.wrap) {
      const gx = x0 + (x1 - x0) * 0.62;
      grain = { from: [gx, y0 + 4], to: [gx, y1 - 4] };
      labels.push(...titleLabels([x0 + 0.25 * (x1 - x0), y0 + 0.4 * (y1 - y0)], 'WRAP SKIRT LENGTH', [
        cutWords, `${sk.length} · ${sk.silhouette} wrap · ${bandTxt}`,
        `Zip edge ${fmt(J)} cm + overlap ${fmt(ov)} cm`, lengthWords, 'Grain runs round the body',
      ]));
    } else {
      const gx = pl.fold ? Math.min((x1 - x0) * 0.35, 8) : Math.max(x0 + 3, Math.min(x1 - 3, Math.abs(x0) < 1e-6 ? 4 : Math.abs(x1) < 1e-6 ? -4 : 0));
      const gTop = Math.max(3, edgeYAt(outline, segEdge, 'join', gx) + 3), gBot = edgeYAt(outline, segEdge, 'hem', gx) - 3;
      grain = { from: [gx, gTop], to: [gx, Math.max(gTop + 3, gBot)] };
      const tx = pl.fold ? gx + 1.2 : x0 + 1.5;
      labels.push(...titleLabels([tx, 4], name.toUpperCase(), [
        cutWords, `${sk.length} · ${sk.silhouette}${hemD.shape !== 'level' ? ` · ${hemD.shape} hem` : ''}${asymD ? ' · diagonal hem' : ''}`,
        `Top ${fmt(Math.abs(Uc(pl.tb) - Uc(pl.ta)) / g, 2)} cm of the ${fmt(J)} cm join${g > 1 ? ` (cut ${fmt(Math.abs(Uc(pl.tb) - Uc(pl.ta)), 1)}, gathered)` : ''}`,
        lengthWords, bandTxt,
      ]));
      if (pl.fold) labels.push({ text: isFront ? 'CF — PLACE ON FOLD' : 'CB — PLACE ON FOLD', at: [0.6, Math.min(L - 2, 24)], rotate: -90, size: 'small' });
      labels.push({ text: 'JOIN — zips to the skirt base', at: [x0 + 1, 1.1], size: 'small' });
    }
    const guidesAll = [...(pl.fold ? [{ kind: 'fold', label: 'Place on fold', from: pn.at(pl.ta).top, to: pn.at(pl.ta).hem }] : []), ...guides];
    const piece = makePiece({
      id: `skirt-length/${id}`, name: pl.wrap ? 'Wrap skirt length' : name, copies, onFold: !!pl.fold, cutSingle: single,
      outline, segEdge, allow, notches, marks, labels, guides: guidesAll, grainline: grain,
      ...(piecePleats ? { pleats: piecePleats } : {}),
    });
    pieces.push(piece);
    hemEdges.push({ piece, pl, slits: pieceSlits, godets: pieceGodets, wrapInfo });
  }
  // the wrap's ring tab or ties; the godets
  if (wrap) {
    if (wrap.fasten === 'tie') {
      const T = D.tie;
      pieces.push(makePiece({
        id: 'skirt-length/tie', name: 'Wrap tie', copies: 2, outline: [[0, 0], [T.widthCm, 0], [T.widthCm, T.lengthCm], [0, T.lengthCm]], segEdge: ['end', 'edge', 'tip', 'edge2'],
        allow: { end: SA, edge: 1, tip: 1, edge2: 1 },
        labels: [{ text: 'WRAP TIE · cut 2 in each fabric', at: [0.4, 2], rotate: 90, size: 'small' }],
        grainline: { from: [T.widthCm - 0.6, 3], to: [T.widthCm - 0.6, T.lengthCm - 3] },
      }));
    } else {
      const R = D.ringTab;
      pieces.push(makePiece({
        id: 'skirt-length/ring-tab', name: 'Ring tab', copies: 1, outline: [[0, 0], [R.widthCm, 0], [R.widthCm, R.lengthCm], [0, R.lengthCm]], segEdge: ['end', 'edge', 'loop', 'edge2'],
        allow: { end: SA, edge: 1, loop: 1, edge2: 1 },
        marks: [{ type: 'snap', at: [R.widthCm / 2, R.lengthCm - 1.6] }],
        labels: [{ text: 'RING TAB', at: [0.5, 1], rotate: 90, size: 'small' }],
        grainline: { from: [R.widthCm - 0.5, 1], to: [R.widthCm - 0.5, R.lengthCm - 1] },
      }));
    }
  }
  if (godets) {
    const { depthCm: dg, widthCm: wg, count } = godets;
    const ang = wg / dg, n = Math.max(12, Math.ceil(wg / 0.8));
    const hemArc = Array.from({ length: n + 1 }, (_, i) => { const a = ang / 2 - (ang * i) / n; return [dg * Math.sin(a), dg * Math.cos(a)]; });
    const outline = [[0, 0], ...hemArc];
    const segEdge = ['godetR', ...hemArc.slice(0, -1).map(() => 'hem'), 'godetL'];
    pieces.push(makePiece({
      id: 'skirt-length/godet', name: 'Godet', copies: count, outline, segEdge, allow: { godetR: SA, godetL: SA, hem: HA },
      labels: [{ text: 'GODET', at: [-1.4, dg * 0.55], size: 'title' }, { text: `Cut ${count} in each fabric`, at: [-1.6, dg * 0.55 + 1.1], size: 'small' }],
      grainline: { from: [0, 2], to: [0, dg - 2] },
    }));
  }

  // ---- what was drafted, in numbers
  const lens = { cf: r2(lenAt(0)), left: r2(lenAt(90)), cb: r2(lenAt(180)), right: r2(lenAt(270)) };
  const joinCut = pieces.filter((p) => !/godet|tie|ring-tab/.test(p.id)).reduce((t, p) => t + finishedEdgeLength(p, 'join') * (p.onFold ? 2 : p.copies === 2 ? 2 : 1), 0);
  const joinMeasured = joinCut / g;
  const godetHem = godets ? godets.count * godets.widthCm : 0;
  const hemNominal = hemCirc + godetHem;
  const kneeD = Math.max(0, Math.min(L, (isNum(m.waistToFloor) ? D.kneeFromWaistToFloor * wtf : D.kneeFromHeight * m.height) - joinY));
  const ringAt = (d) => r2(g * J + Theta * d + (godets ? godetHem * Math.max(0, Math.min(1, (d - (L - godets.depthCm)) / godets.depthCm)) : 0));
  const rings = [];
  const steps = Math.max(2, Math.ceil(L / 10));
  for (let i = 0; i <= steps; i++) { const d = (L * i) / steps; rings.push({ d: r1(d), circ: ringAt(d) }); }
  // the top ring is the join itself (the gathers are drawn up into it); the gathered fullness reaches the mesh as gatherRatio
  rings[0].circ = r2(J);

  // ---- notes
  const what = {
    pencil: `Pencil: the panels narrow below the join (a negative spread, each half piece turning ${fmt(Math.abs(Theta / 4) * 180 / Math.PI, 1)}° inward), from ${fmt(J)} cm at the join to ${fmt(hemCirc)} cm at the hem (${fmt(sk.taper, 2)} × the join). It tapers only below the join: above it the base keeps the Fit Standard's room over the hip.`,
    straight: `Straight: the hem is ${fmt(hemCirc)} cm, the same as the join${g > 1 ? ' gathered' : ''}.`,
    'a-line': `A-line: slash-and-spread to a circle segment, the hem opening to ${fmt(hemCirc)} cm.`,
    flared: `Flared: slash-and-spread to a circle segment, the hem opening to ${fmt(hemCirc)} cm; CF and CB are seams. Let the panels hang for a day before levelling the hem — the bias drops.`,
    circle: `Circle skirt, ${fmt(sk.suns, 2)} of a full circle: the top is an arc of radius ${fmt(Math.abs(1 / kappa) / (2 * Math.PI) * 2 * Math.PI, 1)} cm and the hem opens to ${fmt(hemCirc)} cm${gores ? '; each half is cut as two gores so every piece fits the cloth' : ''}. Hang it for a day before levelling the hem.`,
    godet: godets ? `Godet skirt: straight panels with ${godets.count} godets, each a ${fmt(godets.widthCm)} cm wide fan set ${fmt(godets.depthCm)} cm up into a slit (or an opened seam) from the hem, evenly round the body from CF; the hem opens to ${fmt(hemNominal)} cm. Stitch each side of the godet to its slit edge, pivoting at the point.` : '',
  }[shape];
  notes.unshift(
    `Skirt length extension: ${sk.length}${sk.extraCm ? ` ${sk.extraCm > 0 ? '+' : ''}${fmt(sk.extraCm)} cm` : ''} (${fmt(total)} cm from the waist, ${fmt(L)} cm below the join), ${sk.silhouette}${shape !== sk.silhouette ? ` drafted as the nearest pattern, ${shape}` : ''}. Top edge exactly ${fmt(J)} cm — the band-${band} skirt-length join — split like the base (${fmt(jq.front, 2)} cm per front quarter, ${fmt(jq.back, 2)} cm per back quarter) so the side seams line up with every SZUGAR skirt base.`,
    what,
  );
  if (sk.length === 'floor') notes.push(`Floor length: the hem clears the floor by ${fmt(wtf - total)} cm at your ${isNum(m.waistToFloor) ? 'measured' : 'estimated'} waist-to-floor (${fmt(wtf)} cm).`);
  if (foldPleats) notes.push(`Pleated: knife pleats ${fmt(D.foldPleatDepthCm)} cm deep let into every panel from the join to the hem. Bring each fold line to its placement line ('to'), press, and fold them closed along the join before the zip tape goes on, so the join still measures exactly ${fmt(J)} cm; below it they are pressed, not sewn, and open as you move.`);
  if (g > 1) notes.push(`Gathered: each panel's top is cut ${fmt(g, 1)} times its share of the join and gathered into it; the zip tape goes on over the gathers, so the join still measures exactly ${fmt(J)} cm.`);
  if (hemD.shape !== 'level' || asymD) {
    notes.push(`Hem: ${hemD.shape !== 'level' ? `${hemD.shape} ` : ''}${asymD ? `with a diagonal, the ${asymD.side} side ${fmt(asymD.hemCm)} cm lower ` : ''}— below the join it is ${fmt(lens.cf)} cm at CF, ${fmt(lens.left)} cm at the left side, ${fmt(lens.cb)} cm at CB and ${fmt(lens.right)} cm at the right side. Every hem point lies its length down the panel's straight grain line from the join, so front and back side seams are the same length and the hem runs on smoothly across each seam.`);
  }
  if (!symmetric && !wrap) notes.push(`One-sided hem: the ${pieces.length === 2 ? 'front and the back are each cut as one whole piece' : 'pieces are cut one by one'}, ${SINGLE_CUT_TEXT.toLowerCase().replace('cut 1 in each fabric ', 'once in each fabric ')}, never as a pair or on a fold.`);
  for (const sl of slits) {
    const side = sl.at === 'left' || sl.at === 'right';
    const seam = side || (sl.at === 'cb' && cbSeam) || (sl.at === 'cf' && cfSeam);
    const under = wrap && sl.theta > thFree - 1e-9 && sl.theta <= 90 + 1e-9;
    notes.push(seam && !under
      ? `${slitWords(sl.at)[0].toUpperCase()}${slitWords(sl.at).slice(1)} slit ${fmt(sl.heightCm)} cm: leave the seam open above the hem to the notch and bag the slit edges with the hem.`
      : `${slitWords(sl.at)[0].toUpperCase()}${slitWords(sl.at).slice(1)} slit ${fmt(sl.heightCm)} cm${under ? ', in the layer under the wrap flap, just inside its free edge, so it opens with the flap' : ''}: before bagging, stitch the two layers together 0.5 cm each side of the slit line and across its top, cut the line to the stitching, then turn through as usual; the edges come out finished and side 2 shows inside the slit.`);
  }
  if (wrap) {
    notes.push(
      `Wrap: one piece, cut once in each fabric. Its top edge is the ${fmt(J)} cm join (the zip runs from the left side seam, notched, once round) plus a ${fmt(ov)} cm flap beyond it that laps over the left front, outside the zip, so the join still works and the skirt still grows with the body. The flap's free edge falls ${fmt(Math.round(thFree))}° round from CF, on the left front.`,
      wrap.fasten === 'tie'
        ? `It ties: one tie at the flap's free corner, one at the left side seam; tie them at the left hip over the flap.`
        : `It fastens with two snaps inside the flap (half-way along it and at its free corner) onto their partners on the layer underneath, and a ${fmt(D.ringTab.ringCm)} cm ring on a bagged tab at the free corner, which carries the corner snap.`,
      wrap.showReverse ? `The free edge is folded back ${fmt(D.wrapTurnBackCm)} cm to the outside along the fold line and edge-stitched at the top, so side 2 shows in a band down the overlap edge.` : 'The flap edge is a plain bagged edge.',
      `The grain runs round the body (the piece is cut railroaded), so the one-piece wrap fits the cloth width; use fabrics as stable crosswise as lengthwise, and cut side 2 the same way.`,
    );
    if (wrap.side === 'left') notes.push(`A left-over-right front wrap would open on the right, but the SZUGAR join zip starts at the left side seam, so the flap can only lie over the left front: the pattern is that wrap, and the left-over-right wrap is a 3D concept for now.`);
  }
  notes.push(faceNote(), `Seam allowance ${fmt(SA)} cm, hem allowance ${fmt(HA)} cm: the two layers are stitched together at the hem line and turned (a bagged hem), so level the hem on the body first, then trim the allowance to 1 cm.`);

  const derivedLength = { knee: 'knee', midi: 'midi', maxi: 'maxi', floor: 'maxi' }[sk.length];
  const optShape = SKIRT_LENGTH_OPTIONS.shape.includes(P.options.shape) ? P.options.shape : 'a-line';
  const summary = {
    joinCm: J, joinMeasuredCm: r2(joinMeasured), hemCm: r2(hemNominal), lengthCm: r2(L), totalLengthFromWaistCm: r2(total),
    slitCm: slits.length ? Math.max(...slits.map((x) => x.heightCm)) : 0,
    silhouette: sk.silhouette, draftedAs: shape, lengthsCm: lens, slits: slits.map(({ at, heightCm }) => ({ at, heightCm })),
    ...(sk.length === 'floor' || total > wtf - 6 ? { floorClearCm: r2(wtf - total - Math.max(0, maxOff)) } : {}),
    ...(godets ? { godets: { count: godets.count, widthCm: godets.widthCm, depthCm: godets.depthCm } } : {}),
    ...(wrap ? { wrap: { overlapCm: ov, side: wrap.side, freeEdgeDeg: r1(thFree), fasten: wrap.fasten, turnBackCm: wrap.showReverse ? D.wrapTurnBackCm : 0 } } : {}),
    ...(g > 1 ? { gatherRatio: g } : {}),
  };
  const draft = {
    kind: 'skirt-length', label: `Skirt length (${sk.length}, ${sk.silhouette}${wrap ? ' wrap' : ''})`, band, fitMode: fit.mode, draftGirths: { waist: fit.girths.waist, hip: fit.girths.hip },
    options: { length: derivedLength, shape: optShape }, pieces, reversible: true,
    joins: [joinInfo('skirt-length', 'attaches', band, { frontCm: r2(2 * jq.front), backCm: r2(2 * jq.back) })],
    adjusters: [], summary,
    shape3d: { type: 'tube', anchor: 'join:skirt-length', shape: optShape, rings, lengthsCm: lens, ...(godets ? { godets: { count: godets.count, widthCm: godets.widthCm, depthCm: godets.depthCm } } : {}), ...(wrap ? { wrapFreeEdgeDeg: r1(thFree) } : {}), ...(g > 1 ? { gatherRatio: g } : {}) },
    notes, warnings, designPending: pending,
  };
  // shape3d.design: the spec's skeleton with the drafted numbers
  const d3 = design3d('skirt-length', design, { J }, input.drape);
  const drafted = { join: g * J, knee: ringAt(Math.min(kneeD, L)), hem: hemNominal };
  d3.rings = d3.rings.map((r) => ({ at: r.at, ratio: r2(drafted[r.at] / J), circ: r1(drafted[r.at]) }));
  // shape3d.design keeps the design's own slits (clamped); the walking slits a pencil or a straight
  // tube adds are in shape3d.slits beside it, with every other drafted slit
  d3.slits = design.slits.map((x) => { const got = slits.find((y) => y.at === x.at); return { at: x.at, heightCm: got ? got.heightCm : x.heightCm }; });
  draft.shape3d.slits = slits.map(({ at, heightCm, theta }) => ({ at, heightCm, thetaDeg: r1(theta) }));
  if (sk.length === 'floor') d3.extraCm = r1(total - (wtf - D.maxiAboveFloorCm));
  if (godets && d3.godets) d3.godets = { count: godets.count, widthCm: godets.widthCm, depthCm: godets.depthCm };
  draft.shape3d.design = d3;
  return { ok: true, draft };
}
