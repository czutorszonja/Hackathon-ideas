// garments/shorts.js — SZUGAR lower-body trouser modules.
//
// shorts-base: the classic trouser block (Aldrich, "Metric Pattern Cutting for
//              Women's Wear": crotch line at body rise + 1 cm, hip line, front
//              and back quarters of hip + ease, crotch extensions of about 1/16
//              hip (front) and more at the back, slanted and raised CB, front
//              dart on the crease, back darts, crotch curves through the
//              corner-distance points) cut off 6 cm below the crotch — the
//              standard trouser-leg join. The leg opening is shaped so its
//              circumference is exactly the band's join circumference, split
//              front/back by a fixed share so every designer's legs line up.
//              Zip-off trousers are drafted as one trouser and cut at the zip, so
//              side seams and inside legs cross the join already sloping toward
//              the knee (ZIP_SLOPE_DEG, as on a trouser block 6 cm below the
//              crotch line), and every trouser leg leaves the join at that same
//              angle: one line, no corner at the zip. Waistband with side
//              button-tab adjusters over deep side vents; no CB zip unless the
//              vents cannot pass the hip.
// trouser-leg: leg extension from the join to knee or ankle, straight / wide /
//              flared / balloon (a cocoon panel gathered gently into a band).
//              Seams are smooth cubic curves through the stations (join, knee
//              line, hem) that leave the join at ZIP_SLOPE_DEG.
//
// Pure ES module. Units: cm. Every module is reversible (two full layers).

import {
  standard as S, prepareModule, makePiece, refuse, fmt, r1, r2, isNum, add, sub, mul, dist, unit, len,
  edgeLength, finishedEdgeLength, titleLabels, faceNote, waistbandPieces, waistbandTotalCm, tabPiece, waistTabsAdjuster, joinInfo,
  solve, sampleBezier, bezier, polylineLength, pointAtLength, slicePolyline, assemble, COMMON_DEFAULTS,
  TROUSER_FIT, THIGH_MIN_EASE_CM, capDarts, thighAdvice, thighRoomWarning, addSideVent, ventSpec, waistNotes, widthAtY, cbOpeningSpec, extensionFitNote,
  pointUpEdge, mirrorOutline, extendEdgeDown,
} from './common.js';
import { design3d, LEG_SHAPES } from '../design-spec.js';

export const SHORTS_DEFAULTS = Object.freeze({
  base: Object.freeze({
    waistEaseCm: 1,          // total waist ease
    hipEaseCm: 4,            // total hip ease: front ¼ hip + 0.5, back ¼ hip + 1.5 (Aldrich classic trouser) // check
    frontHipShiftCm: 0.5,    // front quarter = ¼ (hip + ease) − 0.5, back = + 0.5
    crotchEaseCm: 1,         // crotch line = body rise + 1 cm
    // Aldrich drops the back fork 0.5–1 cm and stretches the back inside leg to
    // the front between fork and knee (~25 cm). Here the inside leg is only 6 cm
    // and ends at a rigid separating zip, in two bagged layers: nothing to stretch
    // over. So no drop: front and back inside legs are the same length.
    backForkDropCm: 0,
    frontExtFromHip: 1 / 16, // front crotch extension = hip / 16 // check
    backExtFromHip: 1 / 16 + 1 / 20, // back crotch extension (from the CB hip point) = hip / 16 + hip / 20 // check
    frontCornerFromHip: 0.028, // crotch curve passes this × hip from the front corner (≈ 2.8 cm at hip 100) // check
    backCornerFromHip: 0.04,   // and this × hip from the back corner (≈ 4 cm) // check
    cfInCm: 1,               // CF moved in at the waist
    cbInFromHip: 0.035,      // CB moved in at the waist (seat angle), × hip // check
    cbRaiseFromHip: 0.025,   // CB raised above the waist line, × hip // check
    // Waist suppression left after CF / CB shaping: front dart, back dart(s), sides.
    frontDartShare: 0.22,    // check
    backDartShare: 0.33,     // check
    minDartCm: 0.8,
    maxSingleDartCm: Object.freeze({ front: 2.5, back: 3.2 }),
    dartLengthCm: Object.freeze({ front: [7, 6.5], back: [12, 11] }), // check
    dartPositions: Object.freeze({ back: Object.freeze({ one: [0.45], two: [0.34, 0.62] }) }),
    zipLengthCm: 18,         // CB zip, only when the side vents cannot pass the hip (reversible, two-sided pull) // check
    inseamCm: S.JOINS['trouser-leg'].distanceBelowCrotchCm, // 6 cm, from the standard
    // Leg-join split: the standard fixes only the circumference; SZUGAR modules
    // put 46 % at the front and 54 % at the back so side seams and inside legs
    // line up between any shorts base and any trouser legs. 46 % is the block's
    // own front share at the crotch line (front ¼ hip + ext ≈ 45.8 % in every
    // band), so neither inside leg has to slant to reach it. // check
    legFrontShare: 0.46,
    // Seam angle at the leg join: side seams and inside legs of every SZUGAR shorts
    // base and trouser leg cross the join sloping this far toward the crease (in, as
    // the leg narrows to the knee), so any legs carry on the shorts' line with no
    // corner. An Aldrich trouser leg 6 cm below the crotch line slopes about 7–10°
    // at the side seam; 8° keeps the shorts' side seam from bulging below the hip
    // in the small bands, where the join is widest for the block. // check
    zipSlopeDeg: 8,
    minThighEaseCm: THIGH_MIN_EASE_CM, // warn when the leg opening is closer than this to the thigh
    // Body rise when not measured (Aldrich size table: 28 cm at UK 12 / height
    // 166 cm, +0.7 cm per size): 0.169 × height + 0.14 × (hip − 94). The
    // standard's DERIVED.bodyRise (0.17 × height + 0.06 × hip) gives ~6 cm
    // more, which drops the crotch too low for a trouser block. // check
    bodyRiseFromHeight: 0.169,
    bodyRisePerHipCm: 0.14,
  }),
  leg: Object.freeze({
    waistToFloorFromHeight: 0.615, // check
    kneeCentreFromHeight: 0.285,   // knee centre above the floor // check
    kneeCentreShareOfWtf: 0.285 / 0.615, // the same, from a measured waist-to-floor
    kneeHemBelowKneeCm: 2,         // knee-length hem just below the knee centre
    ankleHemAboveFloorCm: 5,       // the 3D body's lowest ankle hem (garment-mesh.js): it then stops just above the instep
    ankleHemAboveFloorFromHeight: 0.065, // ankle-length hem: at the ankle, just above the top of the foot (10.8 cm at 166 cm tall) // check
    minLengthCm: 10,
    // Circumferences per leg as functions of the join J (cm). // check
    // Straight: a classic straight trouser, fitted to about the knee + 12 cm (knee ≈ 45 / 53 / 63 cm in
    // bands A / C / F) and falling straight on to a hem 2 cm narrower. Knee length: a hem of 0.8 × J,
    // so the leg narrows gently over its short length (a Bermuda, not a funnel).
    // Flared: fitted a little easier than the straight leg at the knee, then flaring to the hem.
    // The seams run as nearly straight lines join -> knee -> hem, each corner blended over a long
    // curve (see legSeam), so no shape pinches in under the knee.
    straight: Object.freeze({ knee: (J) => 0.6 * J + 4, ankleHem: (J) => 0.6 * J + 2, kneeHem: (J) => 0.8 * J }),
    // wide: eases in 4 cm to the knee (the zip angle carries on gently), then falls wide
    wide: Object.freeze({ knee: (J) => J - 4, ankleHem: (J) => J + 8, kneeHem: (J) => J + 6 }),
    flared: Object.freeze({ knee: (J) => 0.65 * J + 4, ankleHem: (J) => J + 4, kneeHem: (J) => J + 16 }),
    // Balloon (cocoon): the panel's volume is in its shape, not in gathers. It
    // swells (slash-and-spread at the knee) to maxFactor × J half-way down, then
    // comes back in to gatherRatio × band at its lower edge, which is gathered
    // gently into the band; blouson = extra length that puffs over the band.
    balloon: Object.freeze({
      ankleBand: (J) => 0.25 * J + 14,
      // the knee band sits round the knee itself and must let it bend: about the knee + 7 cm (A 44.5, C 50.5, F 59.5)
      kneeBand: (J) => 0.5 * J + 10,
      // and it is never smaller than the leg where it sits (a short leg puts it above the knee) + this ease
      bandEaseCm: 4,
      // ankle: a cocoon (swell 1.3 × J at mid-calf, 1.5 : 1 gathers); knee: a bloomer —
      // the band is about half the join only 20 cm lower, so a gentle swell and
      // 1.8 : 1 gathers rather than a steep pull-in
      maxFactor: Object.freeze({ ankle: 1.3, knee: 1.05 }), maxAt: Object.freeze({ ankle: 0.5, knee: 0.5 }), gatherRatio: Object.freeze({ ankle: 1.5, knee: 1.8 }),
      blousonCm: Object.freeze({ ankle: 6, knee: 4 }), bandWidthCm: 4, slitCm: 12, bandUnderlapCm: 2.5,
    }), // check
    backWiderCm: 2,                // below the top, back = circ/2 + 2, front = circ/2 − 2 (Aldrich)
    // Knee line for shaping a full-length leg (Aldrich classic trouser block):
    // half-way from the crotch line to the floor, then 5 cm up.
    kneeLineUpCm: 5,
    seamSamples: 24,               // points per seam span between stations
    // Leg girth below the zip as a share of the thigh, [cm below the zip, share]: the same taper as
    // the 3D body's leg (garment-mesh.js LEG_TAPER), so a band is never drafted smaller than the leg it sits on.
    legGirthShare: Object.freeze([[0, 0.99], [12, 0.75], [24, 0.6], [30, 0.57], [42, 0.58], [54, 0.42], [62, 0.37]]),
    // corners of a straight / wide / flared leg: blended over this much of the leg (cm, at most)
    topBlendCm: 10, kneeBlendCm: 12,
    // ---- designed legs (the design spec leg) ----
    croppedAboveAnkleCm: 8,        // cropped: the hem this far above the ankle-length hem
    floorClearCm: 3,               // floor: the hem this far above the floor
    minRoundLegCm: 6,              // a tapered or column station is never closer than this to the leg (ankle girth + 6 cm)
    ankleZipBelowCm: 36,           // a hem under this gets an ankle zip
    ankleZipCm: 14,                // that zip's length, in the side seam
    cuffBandCm: 5,                 // leg.cuff 'band': a band this wide, finished
    cuffUnderlapCm: 2.5,           // the band's underlap when the hem opens (ankle zip or a split at the side)
  }),
});

export const TROUSER_LEG_OPTIONS = Object.freeze({
  length: S.MODULE_KINDS['trouser-leg'].lengths,
  shape: S.MODULE_KINDS['trouser-leg'].shapes,
});
export const TROUSER_LEG_DEFAULT_OPTIONS = Object.freeze({ length: 'ankle', shape: 'wide' });

/** The seam angle at the leg join (degrees from the grain, toward the crease). */
export const ZIP_SLOPE_DEG = SHORTS_DEFAULTS.base.zipSlopeDeg;
const ZIP_SLOPE = Math.tan(ZIP_SLOPE_DEG * Math.PI / 180); // cm in per cm down

/**
 * The zip edge of the trouser-leg join, as the shorts base ends and every trouser leg starts.
 * Side seam and inside leg cross the join sloping ZIP_SLOPE_DEG in, so a straight zip edge
 * would meet them at 82° and 98°. The leg is a cone there, and a ring square to the leg is
 * an arc on the flat pattern: this one turns ZIP_SLOPE_DEG at each end, so it meets both
 * seams at 90°. Its length is exactly `len` (the polyline scales with its radius).
 * Returns {pts: left (inside leg) -> right (side seam), y = 0 at the ends and -sag at the
 * middle (towards the waist), x centred on 0; chord; sag}.
 */
export function joinArc(len, n = 32) {
  const th = ZIP_SLOPE_DEG * Math.PI / 180;
  const make = (R) => Array.from({ length: n + 1 }, (_, i) => { const a = -th + (2 * th * i) / n; return [R * Math.sin(a), -R * (Math.cos(a) - Math.cos(th))]; });
  const R = len / polylineLength(make(1));
  const pts = make(R);
  return { pts, chord: pts[n][0] - pts[0][0], sag: -pts[n / 2][1] };
}

/**
 * A hem square to both seams of a symmetric leg piece: the arc centred where the seam's last
 * line meets the crease (x = 0), through the hem corner (x, y) and its mirror. A seam that
 * flares gives a hem that dips at the crease, one that narrows a hem that rises: worn, the
 * leg is a cone and the hem a level ring. Returns points right -> left.
 */
export function squareHem(corner, dir, n = 24) {
  const [x, y] = corner;
  if (Math.abs(dir[0]) < 1e-6 || Math.abs(x) < 1e-9) return [[x, y], [-x, y]];
  const t = x / dir[0];
  const O = [0, y - dir[1] * t];                   // seam line meets the crease
  const r = Math.hypot(x, y - O[1]);
  const a0 = Math.atan2(y - O[1], x), a1 = Math.PI - a0;
  // through the crease on the hem side of O: the short way round
  let da = a1 - a0;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (da * i) / n; return [O[0] + r * Math.cos(a), O[1] + r * Math.sin(a)]; });
}

const REQUIRED = ['waist', 'hip', 'height', 'hipDepth'];
const GIRTHS = ['waist', 'hip'];

/** Body rise (crotch depth) and where it came from. */
export function bodyRiseOf(given, m) {
  if (isNum(given.bodyRise)) return { cm: given.bodyRise, measured: true };
  const B = SHORTS_DEFAULTS.base;
  return { cm: r1(B.bodyRiseFromHeight * m.height + B.bodyRisePerHipCm * (m.hip - 94)), measured: false };
}

// ---------------------------------------------------------------------------
// Waist with darts
// ---------------------------------------------------------------------------

/**
 * Waist from centre point C to side point S as a cubic curve leaving C along tC
 * and arriving at S along tS, with darts cut out at arc fractions. Dart legs are
 * trued to equal length. Returns the waist polyline (C..legs..S), darts and the
 * finished length (without the dart openings).
 */
function waistWithDarts(C, tC, Spt, tS, darts) {
  const chord = dist(C, Spt);
  const curve = sampleBezier(C, add(C, mul(tC, 0.35 * chord)), sub(Spt, mul(tS, 0.35 * chord)), Spt, 200);
  const Lc = polylineLength(curve);
  const out = [], dOut = [];
  let s0 = 0;
  for (const d of darts) {
    const sc = d.frac * Lc;
    const sl = sc - d.intake / 2, sr = sc + d.intake / 2;
    const pc = pointAtLength(curve, sc);
    const nrm = [-pc.dir[1], pc.dir[0]];
    const apex = add(pc.pt, mul(nrm, d.length));
    let L = pointAtLength(curve, sl).pt, R = pointAtLength(curve, sr).pt;
    const dl = dist(L, apex), dr = dist(R, apex), m = Math.max(dl, dr);
    L = add(apex, mul(unit(sub(L, apex)), m)); R = add(apex, mul(unit(sub(R, apex)), m));
    const seg = slicePolyline(curve, s0, sl); seg[seg.length - 1] = L;
    if (out.length) seg.shift();
    out.push(...seg);
    dOut.push({ apex, legs: [L, R], lengthCm: m, intakeCm: dist(L, R), edge: 'waist' });
    out.push(R);
    s0 = sr;
  }
  const last = slicePolyline(curve, s0, Lc);
  last[0] = out.length ? out[out.length - 1] : last[0];
  if (out.length) last.shift();
  out.push(...last);
  let finished = polylineLength(out);
  for (const d of dOut) finished -= d.intakeCm;
  return { waist: out, darts: dOut, finished };
}

function dartList(total, kind, fracs) {
  const B = SHORTS_DEFAULTS.base;
  if (total < B.minDartCm) return [];
  const n = total > B.maxSingleDartCm[kind] ? 2 : 1;
  const L = B.dartLengthCm[kind];
  return fracs[n === 1 ? 'one' : 'two'].map((f, i) => ({ frac: f, intake: total / n, length: L[i] }));
}

/** Cubic from A (tangent tA) to B (arriving horizontally) passing `target` cm from `corner`. */
function crotchCurve(A, tA, Bp, corner, target) {
  const a = dist(A, corner), b = Math.abs(corner[0] - Bp[0]);
  const make = (k) => sampleBezier(A, add(A, mul(tA, k * a)), [Bp[0] + k * b * Math.sign(corner[0] - Bp[0]), Bp[1]], Bp, 60);
  const dmin = (pts) => Math.min(...pts.map((p) => dist(p, corner)));
  let lo = 0, hi = 1;
  if (dmin(make(lo)) <= target) return make(lo);
  for (let i = 0; i < 50; i++) { const k = (lo + hi) / 2; if (dmin(make(k)) > target) lo = k; else hi = k; }
  return make((lo + hi) / 2);
}

// ---------------------------------------------------------------------------
// shorts-base
// ---------------------------------------------------------------------------

export function draftShortsBase(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, fitOptions: TROUSER_FIT });
    if (!P.ok) return P;
    const { m, fit, SA, given } = P;
    const B = SHORTS_DEFAULTS.base;
    const band = fit.band;
    const J = S.joinCircumference('trouser-leg', band);
    const Wg = fit.girths.waist, Hg = fit.girths.hip;
    const Wd = Wg + B.waistEaseCm, Hd = Hg + B.hipEaseCm;
    const notes = [...fit.notes], warnings = [...fit.warnings];
    const rise = bodyRiseOf(given, m);
    const crotchY = rise.cm + B.crotchEaseCm;
    let hipY = m.hipDepth;
    if (hipY > crotchY - 4) { hipY = r1(crotchY - 4); notes.push(`Hip line placed ${fmt(hipY)} cm below the waist (4 cm above the crotch line) — your waist-to-hip depth is close to your body rise; re-measure both if the fit feels off.`); }
    const hemY = crotchY + B.inseamCm;
    const vent = ventSpec(hipY);
    const A = S.ADJUSTERS['waist-tabs'];
    const drop = B.backForkDropCm;
    // the lap hem (Fit Standard hemLipCm): both layers run on past the leg zip, so the shorts are finished on
    // their own and the zip lies inside the hem when legs are on
    const LIP = input.design && typeof input.design === 'object' && input.design.hemLip === true ? S.MODULE_KINDS['shorts-base'].hemLipCm[1] : 0;

    const hipF = Hd / 4 - B.frontHipShiftCm, hipB = Hd / 4 + B.frontHipShiftCm;
    const extF = Hg * B.frontExtFromHip, extB = Hg * B.backExtFromHip;
    const cfIn = B.cfInCm, cbIn = Hg * B.cbInFromHip, cbRaise = Hg * B.cbRaiseFromHip;
    // Waist shaping
    const R = hipF + hipB - Wd / 2 - cfIn - cbIn;
    let fd = Math.max(0, R * B.frontDartShare), bd = Math.max(0, R * B.backDartShare);
    if (fd < B.minDartCm) fd = 0;
    if (bd < B.minDartCm) bd = 0;
    const sideEach = (R - fd - bd) / 2;
    // Leg opening (the trouser-leg join). Both inside legs run in at the zip angle
    // over their 6 cm (straight, equal lengths); the side seams make up the width.
    const Fj = J * B.legFrontShare, Bj = J - Fj;
    // the zip edge is an arc square to both seams (joinArc): its chord is a touch under its length
    const arcF = joinArc(Fj), arcB = joinArc(Bj);
    const F0 = hipF + extF, B0 = hipB + extB;
    const inIn = B.inseamCm * ZIP_SLOPE;        // inside legs move in this far
    const sF = arcF.chord - F0 + inIn, sB = arcB.chord - B0 + inIn; // side seams move out (front, back)
    const s = (sF + sB) / 2;

    const build = (kind, corr = 0) => {
      const isFront = kind === 'front';
      const hipW = isFront ? hipF : hipB, ext = isFront ? extF : extB;
      const C = isFront ? [cfIn, 0] : [cbIn, -cbRaise];
      const H0 = [0, hipY];
      const cDir = unit(sub(H0, C));
      const tC = [cDir[1], -cDir[0]];
      const target0 = isFront ? hipF - cfIn - fd - sideEach : hipB - cbIn - bd - sideEach, target = target0 + corr;
      const hemSide = [hipW + (isFront ? sF : sB), hemY], hemIn = [-ext + inIn, hemY];
      const crease = (hemSide[0] + hemIn[0]) / 2;
      const arc = isFront ? arcF : arcB;
      // the zip edge, side seam -> inside leg, rising to the crease (square to both seams)
      const joinPts = arc.pts.map(([x, y]) => [crease + x, hemY + y]).reverse();
      joinPts[0] = hemSide; joinPts[joinPts.length - 1] = hemIn;
      const make = (sx) => {
        const Spt = [sx, 0];
        const s1 = [sx + 0.45 * (hipW - sx), 0.33 * hipY], s2 = [hipW, hipY - 0.45 * hipY];
        const d0 = unit(sub(s1, Spt));
        const tS = [d0[1], -d0[0]];
        const fr = isFront
          ? (fd > 0 ? (fd > B.maxSingleDartCm.front ? [crease, crease + 4] : [crease]).map((x) => Math.min(0.8, Math.max(0.2, (x - C[0]) / (sx - C[0])))) : [])
          : null;
        const dl = isFront
          ? dartList(fd, 'front', { one: fr.slice(0, 1), two: fr })
          : dartList(bd, 'back', B.dartPositions.back);
        const ww = waistWithDarts(C, tC, Spt, tS, dl);
        return { ...ww, Spt, upper: sampleBezier(Spt, s1, s2, [hipW, hipY], 24) };
      };
      const guess = C[0] + target + (isFront ? fd : bd);
      const sx = solve((x) => make(x).finished - target, guess, guess + 1, 1e-8);
      const w = make(sx);
      const Hs = [hipW, hipY];
      const Ly = hemY - hipY;
      // leaves the hip line on the grain and arrives at the join sloping in at the
      // zip angle, the line every trouser leg carries on
      const lc = [Hs, add(Hs, [0, Ly / 3]), add(hemSide, [ZIP_SLOPE * Ly / 3, -Ly / 3]), hemSide];
      const lower = sampleBezier(...lc, 24);
      lower.splice(lower.length - 1, 0, bezier(...lc, 1 - 0.1 / 24)); // a short last step: arrives exactly at the zip angle
      const forkY = crotchY + (isFront ? 0 : drop);
      const crotchPt = [-ext, forkY];
      const tA = isFront ? [0, 1] : cDir;
      const corner = isFront ? [0, crotchY] : add(H0, mul(cDir, (forkY - hipY) / cDir[1]));
      const cc = crotchCurve(H0, tA, crotchPt, corner, Hg * (isFront ? B.frontCornerFromHip : B.backCornerFromHip));
      const asm = assemble([
        { pts: w.waist, tag: 'waist' },
        { pts: w.upper, tag: 'side' },
        { pts: lower, tag: 'side' },
        { pts: joinPts, tag: 'join' },
        { pts: [hemIn, crotchPt], tag: 'inseam' },
        { pts: cc.slice().reverse(), tag: 'crotch' },
        { pts: [H0, C], tag: 'crotch' },
      ]);
      // dart caps: each waist dart is pressed towards the centre and the waist trued across it
      const capped = capDarts(asm.outline, asm.segEdge, w.darts);
      const v = addSideVent(capped.outline, capped.segEdge, { depthCm: vent.depthCm, lapCm: isFront ? vent.lapCm : 0, takeIn: isFront ? { perSideCm: A.takesInCm / 2, spacingCm: A.spacingCm } : null });
      const { outline, segEdge } = LIP ? extendEdgeDown(v.outline, v.segEdge, 'join', LIP) : v;
      const footY = v.foot[1];
      const widthAtFoot = widthAtY(asm.outline, footY);
      // marks
      const notches = [];
      if (isFront) notches.push(Hs, H0);
      else notches.push([Hs[0], Hs[1] - 0.4], [Hs[0], Hs[1] + 0.4], add(H0, mul(cDir, -0.4)), add(H0, mul(cDir, 0.4)));
      const zipLen = cbZip ? Math.min(B.zipLengthCm, 0.85 * dist(C, H0)) : 0;
      if (!isFront && zipLen) notches.push(add(C, mul(cDir, zipLen)));
      for (const d of w.darts) notches.push(d.legs[0], d.legs[1]);
      notches.push([crease, hemY - arc.sag + LIP]);
      if (LIP) notches.push(hemSide, hemIn); // where the zip line meets the side seam and the inside leg
      if (isFront) notches.push(v.foot); else notches.push([v.foot[0], v.foot[1] - 0.4], [v.foot[0], v.foot[1] + 0.4]);
      const bandTxt = fit.mode === 'band' ? `band ${band}` : `MTM (joins band ${band})`;
      const lx = crease + 1;
      const ly = Math.max(...w.darts.map((d) => d.apex[1]), 3) + 1.6;
      const labels = [
        ...titleLabels([lx, ly], isFront ? 'SHORTS FRONT' : 'SHORTS BACK', [
          'Cut 2 in each fabric (a pair)',
          bandTxt,
          `W ${fmt(Wd)} H ${fmt(Hd)} cm finished`,
          `Leg join ${fmt(isFront ? Fj : Bj, 2)} of ${fmt(J)} cm`,
        ]),
        { text: 'HIP LINE', at: [hipW - 4.5, hipY - 0.3], size: 'small' },
        { text: 'CROTCH LINE', at: [-ext + 0.8, crotchY - 0.3], size: 'small' },
        { text: LIP ? 'LEG ZIP — inside the hem' : 'LEG JOIN — zip', at: [hemIn[0] + 1.2, hemY - 0.4 - arc.sag], size: 'small' },
        { text: isFront ? 'CF' : (zipLen ? `CB — zip ${fmt(zipLen)} cm` : 'CB SEAM'), at: add(C, add(mul(cDir, isFront ? 6 : 3), [0.55, 0])), rotate: Math.atan2(cDir[1], cDir[0]) * 180 / Math.PI, size: 'small' },
        { text: isFront ? `LAP · vent ${fmt(vent.depthCm)} cm` : `VENT ${fmt(vent.depthCm)} cm`, at: [v.top[0] - (isFront ? 0.3 : 0.9), v.top[1] + 1.2], rotate: 90, size: 'small' },
      ];
      const guides = [
        { kind: 'line', label: '', from: H0, to: Hs },
        { kind: 'line', label: '', from: crotchPt, to: [xOnSeam(lower, crotchY), crotchY] },
        ...v.positionGuides,
        ...(LIP ? [{ kind: 'line', label: `LEG ZIP (trouser-leg join) · hem laps ${fmt(LIP)} cm below`, from: joinPts[joinPts.length - 1], to: joinPts[0], points: joinPts.slice().reverse() }] : []),
      ];
      const piece = makePiece({
        id: `shorts-base/${kind}`, name: isFront ? 'Shorts front' : 'Shorts back', copies: 2, onFold: false,
        outline, segEdge, allow: { waist: SA, side: SA, join: SA, inseam: SA, crotch: SA, vent: SA, lapTop: SA },
        darts: capped.darts, notches, labels, guides,
        grainline: { from: [crease, Math.max(3, ...w.darts.map((d) => (Math.abs(d.apex[0] - crease) < 1.5 ? d.apex[1] + 1 : 0)))], to: [crease, hemY - 1.5] },
      });
      const crotchLen = polylineLength([...cc]) + dist(H0, C);
      return { piece, target0, crotchLen, ext, corner, zipLen, inseamLen: dist(hemIn, crotchPt), footY, widthAtFoot, sideBulgeCm: Math.max(...lower.map((p) => p[0])) - hemSide[0] };
    };
    // First pass without a CB zip; the vent foot girth then says whether one is needed.
    let cbZip = false;
    let fr = build('front'), bk = build('back');
    const bodyHip = fit.mode === 'band' ? S.FIT_BANDS.find((b) => b.id === fit.band).hip[1] : m.hip;
    const cb = cbOpeningSpec({ frontW: fr.widthAtFoot, backW: bk.widthAtFoot, bodyHip, footY: vent.depthCm, hipY });
    if (cb.zip) { cbZip = true; fr = build('front'); bk = build('back'); }
    // truing the waist across the closed darts changes it by a millimetre or two: draft again with that given back
    for (let it = 0, cF = 0, cB = 0; it < 3; it++) {
      const eF = fr.target0 - finishedEdgeLength(fr.piece, 'waist'), eB = bk.target0 - finishedEdgeLength(bk.piece, 'waist');
      if (Math.abs(eF) < 2e-3 && Math.abs(eB) < 2e-3) break;
      cF += eF; cB += eB; fr = build('front', cF); bk = build('back', cB);
    }
    const frontQ = finishedEdgeLength(fr.piece, 'waist'), backQ = finishedEdgeLength(bk.piece, 'waist');
    const waistCm = 2 * (frontQ + backQ);
    const legMeasured = edgeLength(fr.piece, 'join') + edgeLength(bk.piece, 'join');
    const pieces = [fr.piece, bk.piece,
      ...waistbandPieces({ idPrefix: 'shorts-base', backQ, frontQ, SA, lapCm: vent.lapCm, cbZip }),
      tabPiece({ idPrefix: 'shorts-base', SA })];
    const wbW = COMMON_DEFAULTS.waistband.widthCm;
    const wbTotal = waistbandTotalCm(waistCm, vent.lapCm, cbZip);

    const thigh = m.thigh;
    if (isNum(thigh) && J - thigh < B.minThighEaseCm) warnings.push(thighAdvice('shorts', fit, J, thigh));
    else { const w = thighRoomWarning('shorts', fit, J, thigh); if (w) warnings.push(w); }
    notes.unshift(
      `Classic trouser block (Aldrich method): crotch line ${fmt(crotchY)} cm below the waist (body rise ${fmt(rise.cm)} cm + ${fmt(B.crotchEaseCm)} cm), hip line ${fmt(hipY)} cm, front ¼ hip + ease − ${fmt(B.frontHipShiftCm)} = ${fmt(hipF, 2)} cm, back + ${fmt(B.frontHipShiftCm)} = ${fmt(hipB, 2)} cm.`,
      rise.measured ? `Body rise ${fmt(rise.cm)} cm, as measured.` : `Body rise not measured, so estimated at ${fmt(rise.cm)} cm from your height and hip (Aldrich proportions). Measure it seated, waist to chair, for a better crotch fit.`,
      `Crotch extensions: front ${fmt(extF, 2)} cm, back ${fmt(extB, 2)} cm; CB raised ${fmt(cbRaise, 2)} cm and moved in ${fmt(cbIn, 2)} cm at the waist for the seat; crotch curves pass ${fmt(Hg * B.frontCornerFromHip, 1)} cm (front) and ${fmt(Hg * B.backCornerFromHip, 1)} cm (back) from the corners.`,
      `Waist: CF in ${fmt(cfIn)} cm, front dart${fr.piece.darts.length > 1 ? 's' : ''} ${fmt(fd, 2)} cm on the crease, back dart${bk.piece.darts.length > 1 ? 's' : ''} ${fmt(bd, 2)} cm, ${fmt(2 * sideEach, 2)} cm at the side seams. The waist is trued with each dart closed, so it has a small dart cap over each dart: cut it as drawn.`,
      `The shorts end ${B.inseamCm} cm below the crotch at the trouser-leg join. The leg opening is exactly ${fmt(J)} cm (band ${band}): ${fmt(Fj, 2)} cm front + ${fmt(Bj, 2)} cm back, so the side seams and inside legs line up with every designer's trouser legs. As on a zip-off trouser, the side seams and inside legs cross the join sloping ${ZIP_SLOPE_DEG}° in toward the knee, and every SZUGAR trouser leg leaves the join at that angle, so the line carries on with no corner at the zip. The zip edge is a shallow arc (${fmt(arcF.sag, 1)} cm higher at the crease than at the seams), square to the side seam and the inside leg, the same arc as the top of every trouser leg. The side seams ${s >= 0 ? 'widen' : 'narrow'} ${fmt(Math.abs(s), 1)} cm below the hip to reach the opening. Worn alone, the shorts taper a little at the hem, like cut-off trousers.`,
      drop > 0
        ? `Back crotch point ${fmt(drop)} cm below the front (Aldrich): the back inside leg is ${fmt(fr.inseamLen - bk.inseamLen, 1)} cm shorter; stretch it to the front.`
        : `No back fork drop: Aldrich drops the back crotch point 0.5–1 cm and stretches the back inside leg to the front down to the knee, but here the inside leg is only ${B.inseamCm} cm long and ends at a rigid zip, so front and back inside legs are cut the same length (${fmt(fr.inseamLen, 1)} cm) and the seat fit comes from the longer back extension and the raised, slanted CB.`,
      cb.note + (cbZip ? ' The back bands fasten at CB with a link button.' : ''),
      ...waistNotes({ waistCm, wbW, wbTotal, vent, cbZip, hipY }),
      faceNote(),
      `Seam allowance ${fmt(SA)} cm everywhere; ${LIP ? 'the hem is turned at its lower edge, below the leg zip.' : 'the leg join takes the zip tape between the layers and doubles as the shorts hem when no legs are zipped on.'}`,
    );
    if (LIP) notes.push(`Lap hem: both layers run ${fmt(LIP)} cm on past the leg zip (the line marked LEG ZIP) and are finished separately, so the inside leg is ${fmt(B.inseamCm + LIP)} cm and the shorts are complete on their own. Any SZUGAR trouser legs zip on inside the hem, which laps over the zip.`);
    const draft = {
      kind: 'shorts-base', label: 'Shorts base', band, fitMode: fit.mode, draftGirths: { waist: Wg, hip: Hg },
      pieces, reversible: true,
      joins: [joinInfo('trouser-leg', 'provides', band, { frontCm: r2(Fj), backCm: r2(Bj), perLeg: true, count: 2 })],
      adjusters: [waistTabsAdjuster(vent, cb)],
      summary: {
        waistCm: r2(waistCm), hipCm: r2(2 * (hipF + hipB)), cbZipCm: r1(bk.zipLen), pullOnCm: cb.pullOnCm,
        hipEaseCm: fit.mode === 'band' ? { atBandTop: B.hipEaseCm, atBandBottom: B.hipEaseCm + S.ADJUST_RANGE_CM } : { asDrafted: B.hipEaseCm + S.ADJUST_RANGE_CM / 2 }, riseCm: r2(crotchY), bodyRiseCm: rise.cm, bodyRiseMeasured: rise.measured,
        hipDepthCm: hipY, legJoinCm: J, legJoinMeasuredCm: r2(legMeasured), legJoinFrontCm: r2(Fj), legJoinBackCm: r2(Bj),
        inseamCm: B.inseamCm, frontCrotchCm: r2(fr.crotchLen), backCrotchCm: r2(bk.crotchLen), crotchLengthCm: r2(fr.crotchLen + bk.crotchLen),
        frontExtensionCm: r2(extF), backExtensionCm: r2(extB), thighCm: isNum(thigh) ? r1(thigh) : null,
        waistbandWidthCm: wbW, waistbandLengthCm: r2(wbTotal), waistSmallestCm: r2(waistCm - 10), ventDepthCm: r1(vent.depthCm),
        frontInseamCm: r2(fr.inseamLen), backInseamCm: r2(bk.inseamLen), backForkDropCm: drop,
        zipSlopeDeg: ZIP_SLOPE_DEG, sideBulgeCm: r2(Math.max(fr.sideBulgeCm, bk.sideBulgeCm)),
      },
      shape3d: { type: 'shorts', anchor: 'waist', waistCirc: r2(waistCm), hipCirc: r2(Hd), hipDepth: hipY, riseCm: r2(crotchY), legJoinCirc: J, inseamCm: B.inseamCm, waistbandCm: wbW, ...(LIP ? { hemLipCm: LIP } : {}) },
      notes, warnings,
    };
    if (LIP) { draft.summary.hemLipCm = LIP; draft.summary.finishedInseamCm = B.inseamCm + LIP; }
    if (input.design && typeof input.design === 'object') draft.designPending = []; // (its one cut field, the lap hem, is drafted above)
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The shorts base could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

// ---------------------------------------------------------------------------
// trouser-leg
// ---------------------------------------------------------------------------

/** x of a top-to-bottom seam polyline (y increasing) at height y. */
function xOnSeam(pts, y) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if ((y >= a[1] && y <= b[1]) || (y <= a[1] && y >= b[1])) {
      const t = b[1] !== a[1] ? (y - a[1]) / (b[1] - a[1]) : 0;
      return a[0] + (b[0] - a[0]) * t;
    }
  }
  return y < pts[0][1] ? pts[0][0] : pts[pts.length - 1][0];
}

/**
 * A leg seam through stations [[d, x], ...] (d down the leg from the join, x =
 * half the piece width). Returns [[x, y], ...] top to hem, at most 0.8 cm apart.
 *
 * Drafted like the leg of a zip-off trouser: the seam leaves the join sloping in
 * at the zip angle (topSlope, cm across per cm down; the shorts base arrives at
 * the same slope), then runs as one smooth cubic to the knee line, where it meets
 * the line from the knee to the hem without a corner. With no knee station
 * (knee-length legs) one cubic runs from the join to the hem and arrives along
 * its chord. A balloon (cocoon) panel (curved) swells from the join to its
 * widest point and back in to the gathered edge: Fritsch–Butland slopes inside
 * (no overshoot), meeting the gathered edge at endSlopeFactor × its last span.
 */
export function smoothSeam(st, samples = SHORTS_DEFAULTS.leg.seamSamples, endSlopeFactor = 1, { curved = false, topSlope = -ZIP_SLOPE } = {}) {
  const k = st.length;
  const h = [], dl = [];
  for (let i = 0; i < k - 1; i++) { h.push(st[i + 1][0] - st[i][0]); dl.push((st[i + 1][1] - st[i][1]) / h[i]); }
  const m = new Array(k).fill(0);
  m[0] = topSlope;
  if (curved) {
    for (let i = 1; i < k - 1; i++) {
      m[i] = dl[i - 1] * dl[i] <= 0 ? 0 : (3 * (h[i - 1] + h[i])) / ((2 * h[i] + h[i - 1]) / dl[i - 1] + (h[i] + 2 * h[i - 1]) / dl[i]);
    }
    m[k - 1] = endSlopeFactor * dl[k - 2]; // < 1: the seam meets the lower edge more nearly square
  } else {
    // a cubic to the knee line arriving along the knee-to-hem line, then that straight line
    for (let i = 1; i < k; i++) m[i] = dl[k - 2];
  }
  const out = [[st[0][1], st[0][0]]];
  for (let i = 0; i < k - 1; i++) {
    const [d0, x0] = st[i], [, x1] = st[i + 1];
    const straight = !curved && i > 0;
    const ns = straight ? Math.max(1, Math.ceil(h[i] / 0.8)) : Math.max(samples, Math.ceil(h[i] / 0.8)); // at most 0.8 cm apart
    // a short first step at the join, so the cut line leaves exactly at the zip angle
    const ts = i === 0 && !straight ? [0.1 / ns, ...Array.from({ length: ns }, (_, j) => (j + 1) / ns)] : Array.from({ length: ns }, (_, j) => (j + 1) / ns);
    for (const t of ts) {
      const t2 = t * t, t3 = t2 * t;
      const x = straight ? x0 + (x1 - x0) * t
        : (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h[i] * m[i] + (-2 * t3 + 3 * t2) * x1 + (t3 - t2) * h[i] * m[i + 1];
      out.push([x, d0 + t * h[i]]);
    }
  }
  return out;
}

/** The leg's girth (cm) d cm below the zip, from the thigh (the 3D body's taper). */
export function legGirthAt(d, thigh) {
  const T = SHORTS_DEFAULTS.leg.legGirthShare;
  if (d <= T[0][0]) return thigh * T[0][1];
  for (let i = 1; i < T.length; i++) if (d <= T[i][0]) { const [d0, v0] = T[i - 1], [d1, v1] = T[i]; return thigh * (v0 + (v1 - v0) * (d - d0) / (d1 - d0)); }
  return thigh * T[T.length - 1][1];
}
/** The thigh a leg is drafted for: the top of the band's (band), or yours plus the room to grow (made to measure). */
function thighForLeg(fit, m) {
  const grow = S.DERIVED.thigh({ hip: S.ADJUST_RANGE_CM / 2 }) - S.DERIVED.thigh({ hip: 0 });
  if (fit.mode === 'band') return S.DERIVED.thigh({ hip: S.FIT_BANDS.find((b) => b.id === fit.band).hip[1] });
  return m.thigh + grow;
}

/**
 * A straight, wide or flared leg seam through stations [[d, x], ...] (d down from the join, x =
 * half the piece width), as a pattern cutter draws it: a straight line from the join to the knee
 * line and another on to the hem, the corners blended over long curves. It leaves the join at the
 * zip angle (a short first step, so the cut line does too) and turns into the join-to-knee line
 * over the first topBlendCm; the knee corner is a parabola over kneeBlendCm each way, so a flare
 * turns out gently instead of pinching in under the knee. Two stations (knee length): one cubic.
 * Returns [[x, y], ...] top to hem, points at most 0.8 cm apart.
 */
export function legSeam(st) {
  if (st.length !== 3) return smoothSeam(st);
  const G = SHORTS_DEFAULTS.leg;
  const [[, x0], [kd, xk], [L, xh]] = st;
  const sAK = (xk - x0) / kd, sKH = (xh - xk) / (L - kd);
  const dt = Math.min(G.topBlendCm, 0.45 * kd);
  const bk = Math.min(G.kneeBlendCm, 0.5 * kd, 0.4 * (L - kd));
  const out = [[x0, 0]];
  // top blend: cubic Hermite from the zip angle into the join-to-knee line
  const xT = x0 + sAK * dt, m0 = -ZIP_SLOPE;
  const nt = Math.max(G.seamSamples, Math.ceil(dt / 0.8));
  for (const t of [0.1 / nt, ...Array.from({ length: nt }, (_, j) => (j + 1) / nt)]) {
    const t2 = t * t, t3 = t2 * t;
    out.push([(2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * dt * m0 + (-2 * t3 + 3 * t2) * xT + (t3 - t2) * dt * sAK, t * dt]);
  }
  const line = (d0, xa, d1, xb) => { const n = Math.max(1, Math.ceil((d1 - d0) / 0.8)); for (let j = 1; j <= n; j++) out.push([xa + (xb - xa) * j / n, d0 + (d1 - d0) * j / n]); };
  const d1 = kd - bk, x1 = xk - sAK * bk, d2 = kd + bk, x2 = xk + sKH * bk;
  if (d1 > dt + 1e-9) line(dt, xT, d1, x1);
  // knee blend: quadratic Bezier K1 -> (K) -> K2 (d is linear in t)
  const nk = Math.max(16, Math.ceil((2 * bk) / 0.8));
  for (let j = 1; j <= nk; j++) { const t = j / nk, u = 1 - t; out.push([u * u * x1 + 2 * u * t * xk + t * t * x2, d1 + 2 * bk * t]); }
  line(d2, x2, L, xh);
  return out;
}

/** A polyline with extra points so no segment is longer than `step` cm. */
function densify(pts, step) {
  const out = [pts[0].slice()];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(dist(a, b) / step));
    for (let j = 1; j <= n; j++) out.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]);
  }
  return out;
}

/** Angle (degrees from vertical, + outward) at which a seam [[x, y], ...] leaves its first point. */
export function seamAngleAtTop(pts) {
  const a = pts[0], b = pts[1];
  return Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
}

export function draftTrouserLeg(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, optionSpec: TROUSER_LEG_OPTIONS, optionDefaults: TROUSER_LEG_DEFAULT_OPTIONS, fitOptions: TROUSER_FIT });
    if (!P.ok) return P;
    const { m, fit, SA, HA, options, given } = P;
    const { length, shape } = options;
    const B = SHORTS_DEFAULTS.base, G = SHORTS_DEFAULTS.leg;
    // the design spec (garments/index.js passes the resolved cut)
    const design = input.design && typeof input.design === 'object' && input.design.leg ? input.design.leg : null;
    const legLen = design ? design.length : length;
    const band = fit.band;
    const J = S.joinCircumference('trouser-leg', band);
    // an extension has no waist or hip of its own: only its join matters (see skirt.js)
    const notes = [extensionFitNote(fit, 'shorts base', J)], warnings = [];
    const rise = bodyRiseOf(given, m);
    const joinY = rise.cm + B.crotchEaseCm + B.inseamCm; // join line below the waist (pattern)
    // Knee height from the same source as the waist-to-floor, so a measured
    // waist-to-floor never mixes with a knee estimated from height.
    const measuredWtf = isNum(m.waistToFloor);
    const wtf = measuredWtf ? m.waistToFloor : G.waistToFloorFromHeight * m.height;
    const kneeAboveFloor = measuredWtf ? G.kneeCentreShareOfWtf * wtf : G.kneeCentreFromHeight * m.height;
    const kneeFromWaist = wtf - kneeAboveFloor;
    // an ankle-length hem (or band) sits at the ankle, just above the top of the foot: the cloth hangs
    // clear of the instep, and it is the height the 3D body shows (garment-mesh.js legLayout)
    const ankleAbove = G.ankleHemAboveFloorFromHeight * (measuredWtf ? wtf / G.waistToFloorFromHeight : m.height);
    const hemFromWaist = legLen === 'knee' ? kneeFromWaist + G.kneeHemBelowKneeCm
      : legLen === 'cropped' ? wtf - ankleAbove - G.croppedAboveAnkleCm
        : legLen === 'floor' ? wtf - G.floorClearCm : wtf - ankleAbove;
    const L = hemFromWaist - joinY;
    if (L < G.minLengthCm) {
      return refuse('options.length', L <= 0
        ? `For your measurements a ${length}-length hem (${fmt(hemFromWaist)} cm below the waist) would sit above the trouser-leg join (${fmt(joinY)} cm below the waist), so there is nothing to add. Please re-check your waist-to-floor and body rise, or choose ankle length.`
        : `A ${length} leg would end only ${fmt(L)} cm below the leg join (${fmt(hemFromWaist)} cm below the waist), too short to be worth zipping on. Choose ${length === 'knee' ? 'ankle length' : 'a longer length'}.`);
    }
    // shaping knee line (Aldrich): half-way from crotch line to floor, less 5 cm
    const crotchLineY = rise.cm + B.crotchEaseCm;
    const kd = crotchLineY + (wtf - crotchLineY) / 2 - G.kneeLineUpCm - joinY;
    const balloon = shape === 'balloon' && !(design && design.silhouette !== 'balloon');
    // a designed leg drafts from its knee and hem multiples when it is tapered, a column or sculpted
    const shapeDefault = design && LEG_SHAPES[design.silhouette];
    const designedStations = !!design && !balloon && (['tapered', 'column'].includes(design.silhouette)
      || Math.abs(design.shape.knee - shapeDefault.knee) > 1e-9 || Math.abs(design.shape.hem - shapeDefault.hem) > 1e-9);
    const Fj = J * B.legFrontShare, Bj = J - Fj;
    const bw = G.backWiderCm;

    // Stations [d, circumference]; the top uses the standard's front/back split.
    let stations, hemCirc, bandCirc = null, panelL = L, slit = 0, maxCirc = null, bandForLeg = false;
    if (balloon) {
      const Bl = G.balloon;
      bandCirc = length === 'ankle' ? Bl.ankleBand(J) : Bl.kneeBand(J);
      // the band must pass round the leg where it sits, with room to bend (and, made to measure,
      // to grow): on a short leg the 'knee' band sits on the lower thigh
      const legAtBand = legGirthAt(L - Bl.bandWidthCm / 2, thighForLeg(fit, m));
      if (legAtBand + Bl.bandEaseCm > bandCirc) { bandCirc = r1(legAtBand + Bl.bandEaseCm); bandForLeg = true; }
      panelL = L - Bl.bandWidthCm + Bl.blousonCm[length];
      maxCirc = Math.max(Bl.maxFactor[length] * J, bandCirc * 1.15); // slash-and-spread at the knee
      hemCirc = Math.min(maxCirc, Bl.gatherRatio[length] * bandCirc); // the gathered lower edge
      stations = [[0, J], [Bl.maxAt[length] * panelL, maxCirc], [panelL, hemCirc]];
      slit = length === 'ankle' ? Bl.slitCm : 0;
    } else if (designedStations) {
      // tapered, column or a sculpted leg: the knee and hem as multiples of the join, never closer
      // to the leg than minRoundLegCm (the ankle girth + 6 cm at the hem)
      const thighD = thighForLeg(fit, m);
      const least = (d) => legGirthAt(d, thighD) + G.minRoundLegCm;
      const kneeC = design.shape.knee * J;
      const knee = kd > 8 && kd < L - 8 && legLen !== 'knee';
      hemCirc = (legLen === 'knee' ? design.shape.knee : design.shape.hem) * J;
      if (hemCirc < least(L)) { warnings.push(`The hem is ${fmt(least(L))} cm round, not ${fmt(hemCirc)} cm: it stays ${fmt(G.minRoundLegCm)} cm clear of the leg there.`); hemCirc = r1(least(L)); }
      let kc = kneeC;
      if (knee && kc < least(kd)) { warnings.push(`The knee line is ${fmt(least(kd))} cm round, not ${fmt(kc)} cm: it stays ${fmt(G.minRoundLegCm)} cm clear of the knee.`); kc = r1(least(kd)); }
      stations = knee ? [[0, J], [kd, kc], [L, hemCirc]] : [[0, J], [L, hemCirc]];
    } else {
      const T = G[shape];
      hemCirc = length === 'ankle' ? T.ankleHem(J) : T.kneeHem(J);
      stations = length === 'ankle' && kd > 8 && kd < L - 8 ? [[0, J], [kd, T.knee(J)], [L, hemCirc]] : [[0, J], [L, hemCirc]];
    }
    // the zip edge is an arc square to the seams (joinArc), so its chord is the top width
    const arcF = joinArc(Fj), arcB = joinArc(Bj);
    const widths = (kind) => stations.map(([d, c], i) => {
      if (i === 0) return [d, kind === 'front' ? arcF.chord : arcB.chord];
      // balloon keeps the join's back-minus-front difference all the way down, so
      // front and back seams curve alike and stay the same length
      if (balloon) return [d, kind === 'front' ? (c - (Bj - Fj)) / 2 : (c + (Bj - Fj)) / 2];
      return [d, kind === 'front' ? c / 2 - bw : c / 2 + bw];
    });
    // Every shape leaves the join at the zip angle (as the shorts base arrives) and ends square to
    // its hem: the hem is an arc square to both seams (squareHem), and the hem station's width is
    // solved so that arc keeps the piece's share of the hem exactly.
    // balloon: one smooth swell, meeting the gathered edge at half its last span's slope;
    // the other shapes: near-straight lines join -> knee -> hem with long blended corners (legSeam).
    const seamFor = (st) => (balloon ? smoothSeam(st, G.seamSamples, 0.5, { curved: true }) : legSeam(st));
    const seamOf = (W, lift) => {
      const st = W.map(([d, w], i) => [i === W.length - 1 ? d - lift : d, w / 2]);
      const target = W[W.length - 1][1];
      let seam = null, hem = null;
      for (let it = 0; it < 8; it++) {
        seam = seamFor(st);
        const n = seam.length;
        hem = squareHem(seam[n - 1], unit(sub(seam[n - 1], seam[n - 2])));
        const err = polylineLength(hem) - target;
        if (Math.abs(err) < 1e-7) break;
        st[st.length - 1][1] *= target / polylineLength(hem);
      }
      return { seam, hem };
    };
    const fW = widths('front'), bW = widths('back');
    const Lf = polylineLength(seamOf(fW, 0).seam);
    // True the back seams to the front by lifting the back hem corners.
    const lift = Math.abs(polylineLength(seamOf(bW, 0).seam) - Lf) < 1e-9 ? 0 : solve((dl) => polylineLength(seamOf(bW, dl).seam) - Lf, -3, 3, 1e-9);
    if (Math.abs(lift) > 1.2) warnings.push(`The back leg seams needed ${fmt(lift)} cm truing at the hem; check the hem line on the body.`);

    const bandTxt = fit.mode === 'band' ? `band ${band}` : `MTM (joins band ${band})`;
    const bw0 = () => G.backWiderCm; // the front's share of the cuff: half the hem less the back's extra
    // designed details: a sewn crease (the front split on the grain), a hem split, an ankle zip, a cuff band
    const crease = !!(design && design.crease);
    const ankleZip = !!design && !balloon && hemCirc < G.ankleZipBelowCm;
    const splitCm = design && !balloon ? design.hemSplit : 0;
    const splitAt = !splitCm ? null : crease ? 'crease' : ankleZip ? 'inseam' : 'side';
    const cuff = !!design && !balloon && design.cuff === 'band';
    const hemOpens = ankleZip || splitAt === 'side' || splitAt === 'inseam';
    if (splitCm && splitCm > L - 6) return refuse('cut.leg.hemSplit', `A ${fmt(splitCm)} cm hem split is too long for a leg ${fmt(L)} cm long.`);
    const mk = (kind) => {
      const isFront = kind === 'front';
      const W = isFront ? fW : bW, dl = isFront ? 0 : lift;
      const arc = isFront ? arcF : arcB;
      const { seam: sideR, hem: hemPts } = seamOf(W, dl); // right (side seam), top -> hem; hem right -> left
      const inL = sideR.map(([x, y]) => [-x, y]);        // left (inside leg), mirrored
      // the zip edge: an arc rising to the crease, square to both seams, exactly its share of the join
      const top = arc.pts.map((p) => p.slice());
      top[0] = inL[0]; top[top.length - 1] = sideR[0];
      const hemTag = balloon ? 'gather' : 'hem';
      const { outline, segEdge } = assemble([
        { pts: top, tag: 'join' },
        { pts: sideR, tag: 'side' },
        { pts: hemPts, tag: hemTag },
        { pts: inL.slice().reverse(), tag: 'inseam' },
      ]);
      const notches = [[0, -arc.sag]];
      const kneeSt = !balloon && stations.length === 3 ? W[1] : null;
      const ky = kneeSt ? kneeSt[0] : Math.min(10, panelL / 2);
      const nx = (y) => xOnSeam(sideR, y);
      if (isFront) notches.push([nx(ky), ky], [-nx(ky), ky]);
      else notches.push([nx(ky - 0.4), ky - 0.4], [nx(ky + 0.4), ky + 0.4], [-nx(ky - 0.4), ky - 0.4], [-nx(ky + 0.4), ky + 0.4]);
      const marks = [];
      const slitX = slit ? xOnSeam(sideR, panelL - slit) : 0;
      if (slit) { notches.push([slitX, panelL - slit]); marks.push({ type: 'slit', at: [slitX - 1.2, panelL - slit], label: undefined }); }
      // the seam labels sit a little inside the narrowest part of the seam beside them
      const inset = (y0, y1) => { let w = Infinity; for (let y = y0; y <= y1; y += 0.5) w = Math.min(w, xOnSeam(sideR, y)); return w; };
      const sy = Math.min(14, panelL * 0.3), iy = Math.min(22, panelL * 0.55);
      // title block just right of the grainline (x = 0), where every leg shape is widest near the top
      const labels = [
        ...titleLabels([1, 4.5], `TROUSER LEG ${isFront ? 'FRONT' : 'BACK'}`, [
          'Cut 2 in each fabric (a pair)',
          `${legLen} · ${design ? design.silhouette : shape} · ${bandTxt}`,
          `Top ${fmt(isFront ? Fj : Bj, 2)} of ${fmt(J)} cm join`,
          balloon ? `Gather hem into ${fmt(bandCirc)} cm band` : `Hem ${fmt(hemCirc)} cm round`,
        ]),
        { text: 'JOIN — zips to the shorts base', at: [-W[0][1] / 2 + 1, 1.1], size: 'small' },
        // along the seams, inside the stitching line over the label's whole length (about 3 cm)
        { text: 'SIDE SEAM', at: [inset(sy - 3.2, sy + 0.2) - 0.7, sy], rotate: 90, size: 'small' },
        { text: 'INSIDE LEG', at: [-inset(iy - 0.2, iy + 3.4) + 0.7, iy], rotate: -90, size: 'small' },
      ];
      if (kneeSt) labels.push({ text: 'KNEE LINE', at: [xOnSeam(sideR, kneeSt[0]) - 3.4, kneeSt[0] - 0.3], size: 'small' });
      if (balloon) labels.push({ text: 'widest', at: [W[1][1] / 2 - 3.2, W[1][0] - 0.3], size: 'small' });
      if (slit) labels.push({ text: `slit ${slit} cm`, at: [slitX - 4.5, panelL - slit - 0.5], size: 'small' });
      const guides = kneeSt ? [{ kind: 'line', label: '', from: [-xOnSeam(sideR, kneeSt[0]), kneeSt[0]], to: [xOnSeam(sideR, kneeSt[0]), kneeSt[0]] }] : [];
      const hemTop = Math.min(...hemPts.map((p) => p[1]));
      const allow = { join: SA, side: SA, inseam: SA, hem: cuff ? SA : HA, gather: SA, crease: SA };
      // the ankle zip and a hem split at the side seam or inside leg: notched up the seam from the hem
      const seamMark = (tag, h, type, words) => {
        const pt = pointUpEdge(outline, segEdge, tag, hemTag, h);
        notches.push(pt.at);
        marks.push({ type, at: add(pt.at, mul(pt.inward, 1.2)), angle: 90 });
        guides.push({ kind: 'line', label: words, from: pt.bottom, to: pt.at, points: pt.path, ...(type === 'slit' ? { slit: true } : {}) }); // (open there: artwork.js)
      };
      if (ankleZip) seamMark('side', G.ankleZipCm, 'zip', `ankle zip ${fmt(G.ankleZipCm)} cm`);
      if (splitAt === 'side' || splitAt === 'inseam') seamMark(splitAt, splitCm, 'slit', `hem split ${fmt(splitCm)} cm`);
      if (!(crease && isFront)) {
        return makePiece({
          id: `trouser-leg/${kind}`, name: `Trouser leg ${kind}`, copies: 2, onFold: false,
          outline, segEdge, allow, notches, marks, labels, guides,
          grainline: { from: [0, 3], to: [0, hemTop - 3] },
        });
      }
      // a sewn crease: the front is cut in two on its grainline (the crease), outer and inner halves
      // the crease meets the top arc and the hem at their middles (x = 0); a straight hem gets that point
      const hp = hemPts.length % 2 ? hemPts : [...hemPts.slice(0, hemPts.length / 2), [0, (hemPts[hemPts.length / 2 - 1][1] + hemPts[hemPts.length / 2][1]) / 2], ...hemPts.slice(hemPts.length / 2)];
      const iT = (top.length - 1) / 2, iH = (hp.length - 1) / 2;
      const topC = top[iT], hemC = hp[iH];
      const half = assemble([
        { pts: top.slice(iT), tag: 'join' },
        { pts: sideR, tag: 'side' },
        { pts: hp.slice(0, iH + 1), tag: hemTag },
        { pts: [hemC, topC], tag: 'crease' },
      ]);
      const inner = mirrorOutline(half.outline, half.segEdge.map((t) => (t === 'side' ? 'inseam' : t)));
      const keep = (pts, sgn) => pts.filter((q) => sgn * q[0] >= -1e-6);
      const out = [];
      for (const [which, o, sgn] of [['outer', half, 1], ['inner', inner, -1]]) {
        const nn = keep(notches, sgn).filter((q) => Math.abs(q[0]) > 1e-6 || q[1] < topC[1] + 1);
        const mm = marks.filter((q) => sgn * q.at[0] >= -1e-6);
        const gg = guides.filter((q) => sgn * q.from[0] >= -1e-6 && sgn * q.to[0] >= -1e-6);
        if (splitAt === 'crease') {
          nn.push([0, hemC[1] - splitCm]);
          gg.push({ kind: 'line', label: which === 'outer' ? `hem split ${fmt(splitCm)} cm` : '', from: hemC, to: [0, hemC[1] - splitCm] });
        }
        const gx = sgn * Math.min(4, Math.abs(sideR[Math.round(sideR.length / 3)][0]) * 0.5);
        const lx = which === 'outer' ? 1 : sgn * Math.abs(sideR[0][0]) + 1;
        out.push(makePiece({
          id: `trouser-leg/front-${which}`, name: `Trouser leg front, ${which} half`, copies: 2, onFold: false,
          outline: o.outline, segEdge: o.segEdge, allow, notches: nn, marks: mm, guides: gg,
          labels: [
            ...titleLabels([lx, 4.5], `FRONT ${which.toUpperCase()}`, ['Cut 2 in each fabric (a pair)', `${legLen} · ${design.silhouette}`, bandTxt]),
            { text: 'CREASE SEAM', at: [sgn * 0.7, Math.min(22, panelL * 0.5)], rotate: sgn > 0 ? 90 : -90, size: 'small' },
          ],
          grainline: { from: [gx, 6], to: [gx, hemTop - 3] },
        }));
      }
      return out;
    };
    const pieces = [mk('front'), mk('back')].flat();
    if (balloon) {
      // Band drawn with its length down the page (grain down the fabric, as the
      // layout lays it). y = 0 at the side seam (front end of the slit), round
      // the front to the inside leg, round the back to the side seam again, then
      // (ankle, with a slit) an underlap that the front end buttons over.
      const bwid = G.balloon.bandWidthCm, U = slit ? G.balloon.bandUnderlapCm : 0;
      const Lb = bandCirc + U, cx = bwid / 2;
      const fq = bandCirc * ((hemCirc - (Bj - Fj)) / 2) / hemCirc; // front share of the gathered edge: equal gathers front and back
      const outline = slit ? [[0, 0], [bwid, 0], [bwid, Lb], [0, Lb]] : [[0, 0], [bwid, 0], [bwid, bandCirc], [0, bandCirc]];
      const notches = [[0, fq], [bwid, fq]];
      if (slit) notches.push([0, bandCirc], [bwid, bandCirc]);
      const marks = slit ? [{ type: 'buttonhole', at: [cx, U / 2], angle: 90 }, { type: 'button', at: [cx, bandCirc + U / 2] }] : [];
      const lab = (text, x, y, size) => ({ text, at: [x, y], rotate: 90, ...(size ? { size } : {}) });
      const nm = length === 'ankle' ? 'ANKLE' : 'KNEE';
      pieces.push(makePiece({
        id: 'trouser-leg/band', name: `${length === 'ankle' ? 'Ankle' : 'Knee'} band`, copies: 2, onFold: false,
        outline, segEdge: ['endA', 'gatherSeam', 'endB', 'topEdge'], allow: { gatherSeam: SA, topEdge: SA, endA: SA, endB: SA },
        notches, marks,
        labels: [
          lab(`${nm} BAND`, 0.7, U + 2, 'title'),
          lab(`Cut 2 in each fabric · ${fmt(bandCirc)} cm finished${U ? ` + ${fmt(U)} cm underlap` : ' (a closed loop: join the ends)'}`, 1.6, U + 2),
          lab(slit ? 'ends = side-seam slit · link button' : 'ends = side seam', 2.4, U + 2, 'small'),
          lab('inside leg', 2.4, fq + 0.4, 'small'),
          ...(slit ? [lab('underlap', 3.05, bandCirc + 0.3, 'small')] : []),
        ],
        grainline: { from: [bwid * 0.85, Math.max(U + 2, bandCirc * 0.55)], to: [bwid * 0.85, bandCirc - 2] },
      }));
    }
    const thigh = m.thigh;
    if (isNum(thigh) && J - thigh < B.minThighEaseCm) warnings.push(thighAdvice('legs', fit, J, thigh));
    else { const w = thighRoomWarning('legs', fit, J, thigh); if (w) warnings.push(w); }
    if (cuff) {
      // a closed band (or, when the hem opens, a band with an underlap and a snap), seamed to the hem
      const U = hemOpens ? G.cuffUnderlapCm : 0, bw = G.cuffBandCm, Lb = hemCirc + U;
      const lab = (text, x, y, size) => ({ text, at: [x, y], rotate: 90, ...(size ? { size } : {}) });
      pieces.push(makePiece({
        id: 'trouser-leg/cuff', name: 'Cuff band', copies: 2, onFold: false,
        outline: [[0, 0], [2 * bw, 0], [2 * bw, Lb], [0, Lb]], segEdge: ['endA', 'hemSeam', 'endB', 'foldEdge'],
        allow: { endA: SA, hemSeam: SA, endB: SA, foldEdge: SA },
        notches: [[0, hemCirc * ((hemCirc / 2 - bw0()) / hemCirc)], [2 * bw, hemCirc * ((hemCirc / 2 - bw0()) / hemCirc)]],
        marks: U ? [{ type: 'snap', at: [bw, U / 2] }, { type: 'snap', at: [bw, hemCirc + U / 2] }] : [],
        guides: [{ kind: 'line', label: '', from: [bw, 0], to: [bw, Lb] }],
        labels: [lab('CUFF BAND', 0.7, U + 2, 'title'), lab(`Cut 2 in each fabric · ${fmt(bw)} cm finished`, 1.6, U + 2), lab(U ? 'ends lap and snap' : 'join the ends in a loop', 2.4, U + 2, 'small')],
        grainline: { from: [2 * bw - 0.8, U + 3], to: [2 * bw - 0.8, Lb - 3] },
      }));
    }
    const legTop = pieces.filter((p) => /^trouser-leg\/(front|back)/.test(p.id)).reduce((t, p) => t + edgeLength(p, 'join'), 0);
    // the corner at the zip: how far the legs' seams leave the shorts' line (the zip angle)
    const zipTurn = Math.max(...[fW, bW].map((W) => Math.abs(seamAngleAtTop(seamOf(W, 0).seam) + ZIP_SLOPE_DEG)));
    const hemHalf = (W) => W[W.length - 1][1], topHalf = (W) => W[0][1];
    const legWay = (W) => (hemHalf(W) > topHalf(W) + 0.5 ? 'widens' : hemHalf(W) < topHalf(W) - 0.5 ? 'narrows' : 'falls straight');
    const way = !balloon && stations.length === 3
      ? (() => {
        const kn = (W) => W[1][1] - topHalf(W), kh = (W) => hemHalf(W) - W[1][1];
        const toKnee = Math.max(kn(fW), kn(bW)) < -0.5 ? 'narrows to the knee line' : Math.min(kn(fW), kn(bW)) > 0.5 ? 'widens to the knee line' : 'falls nearly straight to the knee line';
        const toHem = kh(fW) > 1 ? 'then flares to the hem' : kh(fW) < -1 ? 'then narrows to the hem' : 'then falls straight to the hem';
        return `${toKnee}, ${toHem}`;
      })()
      : `${legWay(fW) === legWay(bW) ? legWay(fW) : 'falls'} to the hem`;

    notes.unshift(
      `Trouser leg extension: ${length} (${fmt(L)} cm below the join, hem ${fmt(hemFromWaist)} cm below the waist), ${shape}. Top edge exactly ${fmt(J)} cm — the band-${band} trouser-leg join — as ${fmt(Fj, 2)} cm front + ${fmt(Bj, 2)} cm back, matching every SZUGAR shorts base.`,
      balloon
        ? `Balloon (${length === 'ankle' ? 'cocoon' : 'bloomer'}): ${length === 'ankle' ? 'most of the volume is cut into the panel rather than gathered in. ' : ''}It leaves the ${fmt(J)} cm join on the shorts' line (sloping ${ZIP_SLOPE_DEG}° in, so no corner at the zip), swells smoothly (slash-and-spread at the knee) to ${fmt(maxCirc)} cm ${fmt(stations[1][0])} cm below the join, then curves back in to ${fmt(hemCirc)} cm at its lower edge, which has ${fmt(G.balloon.blousonCm[length])} cm extra length that puffs over the band and is gathered (${fmt(hemCirc / bandCirc, 1)} : 1${hemCirc / bandCirc <= 1.6 ? ', gentle enough for two layers' : ', a bloomer gather; use a light fabric for both faces'}) into a ${fmt(bandCirc)} cm ${length} band, ${fmt(G.balloon.bandWidthCm)} cm wide.${bandForLeg ? ` On a leg this length the band sits ${fmt(L - G.balloon.bandWidthCm)} cm below the zip, where the leg is fuller than at the ${length}, so the band is cut ${fmt(bandCirc)} cm: round the leg there with ${fmt(G.balloon.bandEaseCm)} cm to move${fit.mode === 'measure' ? ' and room to grow' : ''}.` : ''}${slit ? ` The side seams stay open ${slit} cm above the band so the foot passes through; the band's front end laps ${fmt(G.balloon.bandUnderlapCm)} cm over an underlap and closes with a link button (a button on each face joined by a thread shank), so it fastens on either face.` : ' The band is a closed loop (the foot passes through it).'}`
        : `Leg circumference ${fmt(J)} cm at the join${stations.length === 3 ? `, ${fmt(stations[1][1])} cm at the knee line (Aldrich: half-way from the crotch line to the floor, less ${fmt(G.kneeLineUpCm)} cm)` : ''}, ${fmt(hemCirc)} cm at the hem; below the join the back is ${fmt(2 * bw)} cm wider than the front, with the crease (grainline) in the middle of each piece. The side seam and inside leg leave the join sloping ${ZIP_SLOPE_DEG}° toward the crease, the same angle as the shorts base, so the line carries on from the shorts with no corner at the zip. Then the leg ${way}, in one smooth line. The zip edge is a shallow arc and the hem is curved, each square to both seams, so the zip and the hem lie level when worn.`,
      Math.abs(lift) > 0.005 ? `Back hem corners ${lift > 0 ? 'raised' : 'lowered'} ${fmt(Math.abs(lift), 2)} cm so the back side seam and inside leg are the same length as the front.` : 'Front and back seams are the same length.',
      faceNote(),
      balloon ? `Seam allowance ${fmt(SA)} cm, including the gathered edge.` : `Seam allowance ${fmt(SA)} cm, hem allowance ${fmt(HA)} cm (bagged hem: stitch the layers together at the hem line, level, then trim to 1 cm).`,
    );
    if (design) {
      if (legLen === 'cropped') notes.push(`Cropped: the hem sits ${fmt(G.croppedAboveAnkleCm)} cm above the ankle-length hem, ${fmt(hemFromWaist)} cm below the waist.`);
      if (legLen === 'floor') notes.push(`Floor length: the hem sits ${fmt(G.floorClearCm)} cm above the floor at your ${measuredWtf ? 'measured' : 'estimated'} waist-to-floor (${fmt(wtf)} cm).`);
      if (designedStations) notes.push(`${design.silhouette === 'tapered' ? 'Tapered' : design.silhouette === 'column' ? 'Column' : 'Sculpted'} leg: drafted from the join through ${stations.length === 3 ? `${fmt(stations[1][1])} cm at the knee line to ` : ''}${fmt(hemCirc)} cm at the hem (${fmt(hemCirc / J, 2)} × the join). Below the join the leg ${hemCirc < J ? 'narrows' : 'keeps its width'}; no station comes closer than ${fmt(G.minRoundLegCm)} cm to the leg, so it still bends at the knee and passes the ankle.`);
      if (ankleZip) notes.push(`The hem is ${fmt(hemCirc)} cm round, under ${fmt(G.ankleZipBelowCm)} cm, so the foot needs an opening: a ${fmt(G.ankleZipCm)} cm reversible zip (a pull on each face) in the side seam above the hem, set between the layers.`);
      if (crease) notes.push('Sewn crease: the front is cut in two on its grain line and joined again with a seam on the crease, pressed and edge-stitched through both layers, so the crease stays sharp on either face.');
      if (splitCm) notes.push(`Hem split ${fmt(splitCm)} cm ${splitAt === 'crease' ? 'at the foot of the crease seam' : splitAt === 'side' ? 'in the side seam' : 'in the inside leg'}: leave the seam open to the notch and bag the split edges with the hem.`);
      if (cuff) notes.push(`Cuff band, ${fmt(G.cuffBandCm)} cm finished: fold it in half lengthwise, seam it to the hem through both layers and press the allowance into it${hemOpens ? `; its ends lap ${fmt(G.cuffUnderlapCm)} cm and close with a snap where the hem opens` : '; its ends are joined into a loop first'}.`);
    }
    // Balloon in 3D: the spread panel, its blouson puff just above the band
    // (the gathered edge, hemCirc), then the band.
    const bwd = G.balloon.bandWidthCm;
    const rings = balloon
      ? [{ d: 0, circ: J }, { d: r1(stations[1][0] * (L - bwd) / panelL), circ: r2(maxCirc) }, { d: r1(Math.max(stations[1][0] * (L - bwd) / panelL + 1, L - bwd - 3)), circ: r2(hemCirc) },
        { d: r1(L - bwd), circ: r2(bandCirc) }, { d: r2(L), circ: r2(bandCirc) }]
      : stations.map(([d, c]) => ({ d: r2(d), circ: r2(c) }));
    const draft = {
      kind: 'trouser-leg', label: `Trouser legs (${length}, ${shape})`, band, fitMode: fit.mode, draftGirths: { waist: fit.girths.waist, hip: fit.girths.hip },
      options: { length, shape }, pieces, reversible: true,
      joins: [joinInfo('trouser-leg', 'attaches', band, { frontCm: r2(Fj), backCm: r2(Bj), perLeg: true, count: 2 })],
      adjusters: [],
      summary: {
        joinCm: J, joinMeasuredCm: r2(legTop), lengthCm: r2(L), hemFromWaistCm: r2(hemFromWaist),
        kneeCm: !balloon && stations.length === 3 ? r2(stations[1][1]) : null, hemCm: r2(balloon ? bandCirc : hemCirc),
        bandCm: bandCirc ? r2(bandCirc) : null, gatheredEdgeCm: balloon ? r2(hemCirc) : null, widestCm: balloon ? r2(maxCirc) : null, gatherRatio: balloon ? r2(hemCirc / bandCirc) : null, bandUnderlapCm: balloon && slit ? G.balloon.bandUnderlapCm : null,
        backHemTrueCm: r2(lift), slitCm: slit, zipTurnDeg: r1(zipTurn), kneeLineCm: !balloon && stations.length === 3 ? r2(stations[1][0]) : null, thighCm: isNum(m.thigh) ? r1(m.thigh) : null,
      },
      shape3d: { type: 'leg', anchor: 'join:trouser-leg', shape, rings },
      notes, warnings,
    };
    if (design) {
      draft.designPending = [];
      draft.label = `Trouser legs (${legLen}, ${design.silhouette})`;
      Object.assign(draft.summary, { length: legLen, silhouette: design.silhouette, ankleZipCm: ankleZip ? G.ankleZipCm : 0, crease, hemSplitCm: splitCm, hemSplitAt: splitAt, cuffBandCm: cuff ? G.cuffBandCm : 0, hemAboveFloorCm: r2(wtf - hemFromWaist) });
      draft.shape3d.hemAboveFloorCm = r2(wtf - hemFromWaist);
      const d3 = design3d('trouser-leg', input.design, { J }, input.drape);
      const kneeC = stations.length === 3 && !balloon ? stations[1][1] : balloon ? maxCirc : (hemCirc + J) / 2;
      const drafted = { join: J, knee: legLen === 'knee' ? hemCirc : kneeC, hem: balloon ? bandCirc : hemCirc };
      d3.rings = d3.rings.map((r) => ({ at: r.at, ratio: r2(drafted[r.at] / J), circ: r1(drafted[r.at]) }));
      d3.extraCm = r1((wtf - ankleAbove) - hemFromWaist) === 0 ? 0 : r1(hemFromWaist - (wtf - ankleAbove));
      d3.ankleZip = ankleZip;
      draft.shape3d.design = d3;
    }
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The trouser legs could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
