// bodice.js — SZUGAR bodice BASE module (kind 'bodice').
//
// A waist-length close-fitting bodice, reversible (two full layers, side 1 print
// and side 2 plain, bagged out with every seam enclosed — no facings), with:
//   • four necklines drafted onto the block: square, boat, high (round), V;
//   • a CF opening closed by a REVERSIBLE SEPARATING ZIP (double-sided rotating
//     puller): the tape is sandwiched between the two layers when the CF edges
//     are bagged out, the teeth sit at the CF edge and the puller works from
//     either face — the same hardware family as the standard's joins;
//   • SIDE LACING (standard adjuster 'side-lacing'): each side seam is a pair of
//     eyelet strips laced over an underlay; drafted so the laced edges meet when
//     worn by the smallest body in range and gap 5 cm per side at the largest;
//   • a set-in CAP SLEEVE ending 10 cm below the shoulder point whose hem is the
//     standard sleeve join (exactly joinCircumference('sleeve', band)).
//
// Method: Winifred Aldrich, "Metric Pattern Cutting for Women's Wear", the
// close-fitting bodice block — rectangle from the nape, armscye-depth (chest)
// line at armscye depth + 0.5 cm, waist line at nape-to-waist, back width and
// chest width lines, neck curves at 1/5 neck, shoulder lines, a bust dart at the
// neck point to the bust point (25.5 cm below the neck point at size 12, as Aldrich's; see
// DEFAULTS.bustPointBelowChestCm), armholes with the
// 2.5 cm (back) / 2 cm (front) diagonal checks. Adaptations: the bust dart is
// rotated (pivot on the bust point) into a front waist dart, so the shoulder
// and side are free for the necklines and the lacing; waist suppression split
// between the waist darts and the side seams. Bust provision: the front neck
// point stands frontBustRise above the back's (Bunka-style), so the front is
// longer over the bust and its armhole grows with the band as the back's does;
// the back-width / chest points never pass the shoulder point (square armhole
// at the shoulder seam in every band). Waists are trued with the darts closed. Size-chart figures (armscye
// depth, back/chest width, dart) are generalised as proportions of the bust
// from Aldrich's size-12 figures — every one is in DEFAULTS; `// check` marks
// values a pattern cutter should verify against her own method.
//
// WHY THE UNDERARM IS OPEN (and the honest compromise behind it): the side
// lacing must let the bodice open by 5 cm per side at the bust, yet the sleeve
// join must keep its exact standard circumference. A cap sleeve sewn all round
// the armhole would tie the two sides together at the underarm and stop the
// lacing there. So the cap sleeve is sewn into the UPPER armhole only (between
// the front and back balance notches); below the notches the bodice armhole and
// the sleeve's underarm crown are separately finished edges — an open underarm,
// like the miyatsukuchi of a kimono — and the lacing runs right up to the
// underarm. The cap sleeve stays a closed tube with its own underarm seam, so
// its hem (the join) never changes size. The price is real and the notes say
// so in numbers: under each arm about 6 cm of bodice armhole and 11 cm of cap
// edge are not joined, and with the arm raised that is a visible opening.
//
// Pure ES module, no DOM. Centimetres. Pieces drawn as halves with the centre
// line (CB fold / CF zip) on the LEFT, side on the RIGHT, neck at the top.

import { joinCircumference, ADJUSTERS, ARMHOLE, JOINS, WAIST_LAP } from '../standard.js';
import { geom, buildPiece, sleeveJoinLine, resolveUpperInput, refuse, SLEEVE_DEFAULTS, SINGLE_CUT_TEXT } from './sleeve.js';
import { tidyLabels } from './labels.js';
import { hemOffsetCm, design3d, resolveCut, WAIST_LAP_CM } from '../design-spec.js';
import { COMMON_DEFAULTS } from './common.js';
const WAIST_BAND_CM = COMMON_DEFAULTS.waistband.widthCm;

const { sub, add, mul, dist, unit, lerp, r1, fmt, clamp, sampleBezier, bezier, polyLen, rotateAbout, lineIntersect, splitAtLength, pointAtLength, curve, squareSeam } = geom;
const deg = (d) => (d * Math.PI) / 180;

export const BODICE_OPTIONS = Object.freeze({ neckline: ['square', 'boat', 'high', 'v'] });
export const BODICE_OPTION_DEFAULTS = Object.freeze({ neckline: 'square' });

export const DEFAULTS = Object.freeze({
  // Ease on the girths at the drafting size (top of band / made-to-measure girth).
  // Aldrich's close-fitting block uses ½ bust + 5 cm (10 cm); a laced bodice is
  // pulled to the body by the lacing, so less is used here.
  ease: Object.freeze({ bustCm: 8, waistCm: 4 }), // check
  // side seam: Aldrich places it midway between the back width line and the (dart-open) chest line
  backNeckRiseCm: 2,           // nape sits 2 cm below the neck-point line (Aldrich 0–1) // check (1.5–2 cm)
  armscyeDepth: (bust) => 21 + 0.06 * (bust - 88), // nape to chest line; Aldrich size 12 (bust 88) = 21 cm; graded +0.24 cm a size (Aldrich +0.5 for regular sizes, less for larger; kept low so the band-F armhole stays near body + 5–6 cm and the 10 cm cap can still carry its crown) // check
  armscyeEaseCm: 0.5,          // Aldrich "1–2 = armscye depth + 0.5 cm"
  backWidth: (bust) => 34.4 + 0.3 * (bust - 88),  // Aldrich size 12: 34.4 cm at bust 88, +1.2 cm a size // check
  chestWidth: (bust) => 32.4 + 0.3 * (bust - 88), // Aldrich size 12: 32.4 cm, +1.2 cm a size // check
  shoulder: (bust) => 12.25 + 0.04 * (bust - 88), // Aldrich size 12: 12.25 cm, +0.125 cm a size (+0.16 cm a size here, as larger sizes need); used unless a shoulder is measured // check
  backWidthExtraCm: 0.5,       // "2–8 = ½ back width + 0.5 cm"
  bustDart: (bust) => clamp(7 + 0.1 * (bust - 88), 5, 11), // Aldrich size 12 dart = 7 cm; graded +0.4 cm a size (Aldrich +0.6) // check
  bustSpan: (bust) => 0.1 * bust + 9,  // apex to apex // check
  // BUST POINT HEIGHT. Aldrich puts the bust point 2.5 cm below the chest line, on a frame whose front neck
  // point sits on the top line 1.5 cm above the nape (0–1): 1.5 + 21 + 0.5 + 2.5 = 25.5 cm below the neck
  // point at size 12. Here the front neck point stands backNeckRiseCm + frontBustRise above the nape (3.5 cm
  // at size 12), so 2.5 cm would put the bust point 27.5 cm down, 2 cm low. 0.5 cm keeps Aldrich's 25.5 cm
  // at size 12 and stays within 1 cm of her grading (+0.5 cm a size) in every band. Bunka's front frame,
  // raised like this one, agrees: bust line B/5 + 8.3 cm below the front neck point (25.9 cm at bust 88).
  // Sources: Aldrich, Metric Pattern Cutting for Women's Wear, close-fitting bodice block; Bunka Fashion
  // College bodice block. // check
  bustPointBelowChestCm: 0.5,
  frontNeckWidth: (neck) => neck / 5 - 0.7, // Aldrich
  frontNeckDepth: (neck) => neck / 5 - 0.2, // Aldrich
  backNeckWidth: (neck) => neck / 5 - 0.2,  // Aldrich
  backShoulderEaseCm: 0.7,     // back shoulder this much longer than the front, eased in over the shoulder blade (Aldrich gives the back ~1 cm, as a dart or ease) // check
  shoulderSlopeDeg: Object.freeze({ back: 18, front: 22 }), // below horizontal. The front is measured with the bust dart CLOSED (in the waist): the shoulder then lies on the same side of the bust-point pivot as the neck, as in a waist-dart block (Bunka's front slope is 22°) // check
  // BUST PROVISION: the front neck point is raised above the back's by this much, so the front is longer
  // over the bust than the back is from the neck point to the waist (Bunka's front frame stands ~2.3 cm
  // above the back's at a 84–86 cm bust; less here for the small bands, where the front armhole would otherwise outgrow the back's). It grows with the bust, so the front armhole and the front length
  // grow with the band as the back's do. // check
  frontBustRise: (bust) => clamp(1.5 + 0.07 * (bust - 88), 1, 4),
  // the back-width / chest point stays at least this far inside the shoulder point (open-dart state for the
  // front), so the armhole leaves the shoulder square on both pieces: in the large bands the graded back
  // width would otherwise pass the shoulder point and put a point on the armhole at the shoulder seam // check
  widthPointInsetCm: Object.freeze({ back: 0.5, front: 1 }),
  widthLineLevel: 0.45,        // back-width / chest point this far from shoulder level down to the chest line
  armholeDiagonalCm: Object.freeze({ back: 2.5, front: 2.0 }), // Aldrich armhole checks
  sideShapingShare: 0.4,       // share of the bust-to-waist suppression taken at the side seam // check
  minDartCm: 0.8,
  // waist suppression moved from the front dart to the back dart: the front's dart already carries the
  // whole bust dart, so its quarter-waist is this much bigger and the back's this much smaller // check
  frontWaistShiftCm: 0.75,
  wideFrontDartCm: 7,          // a wider front waist dart is split in two (Aldrich), each pointing at the bust point
  wideFrontDartDeg: 28,        // ... and so is one steeper than this at its point (a short torso's short dart)
  frontDartSplit: Object.freeze({ gapCm: 4, secondPointBelowBustCm: 4 }), // second dart this far nearer the side (on the waist, dart closed), stopping further below the bust point // check
  frontDartPointBelowBustCm: 2, // waist dart stops short of the bust point
  backDart: Object.freeze({ fromCB: 0.45, maxLengthCm: 14 }), // centre at 45% of the back bust width from CB, under the shoulder blade // check
  notchFromUnderarmCm: Object.freeze({ front: 5, back: 6 }), // balance notches; the cap is sewn above them // check
  lacing: Object.freeze({
    gapPerSideCm: ADJUSTERS['side-lacing'].takesInCm / 2, // 5 cm: 2.5 cm cut from the front edge + 2.5 from the back
    eyeletSpacingCm: ADJUSTERS['side-lacing'].eyeletSpacingCm, // 2.5 cm
    eyeletInsetCm: 1.2,        // eyelet centres from the finished edge
    endClearanceCm: 1.5,       // first/last eyelet from the underarm / waist corner
    stripCm: 3,                // interfaced eyelet strip along each laced edge
    underlayBeyondCm: 7.5,     // underlay reaches 7.5 cm beyond the back edge: 5 cm gap + 2.5 cm under the front
    // REVERSIBLE UNDERLAY: its long edge is caught in the back's laced-edge seam, between the two layers,
    // so it hangs from the very edge and falls to whichever face is inside — print shows through the gap
    // on side 1, plain on side 2, and it never covers the back's eyelets.
    gradeInEdgeCm: 0.6,        // seam allowances inside the laced edges graded to this, so the eyelets (1.2 cm in) clear them
  }),
  capSleeve: Object.freeze({
    lengthCm: JOINS.sleeve.distanceBelowShoulderCm, // 10 cm from the standard
    crownEaseCm: 1,            // ease in the sewn (upper) crown — little, the cap is short and two-layered // check
    minUnderarmSeamCm: 2,      // the join stays at least 2 cm below the armpit
    // a crown lower than this is a flat, winged cap; when the join is generous for the armhole the crown keeps
    // this height and the cap narrows at the armhole instead, flaring out to the join (and the wearer is told) // check
    minCrownCm: 8,
    maxTiltRad: (60 * Math.PI) / 180, // the crown's underarm ends rise at most this much to stay square to a slanting underarm seam
    hollow: Object.freeze({ back: [0.5, 0.62], front: [0.6, 0.4] }), // crown S-curve handles: back fuller over the shoulder blade, front hollower at the underarm
  }),
  necklines: Object.freeze({
    // widenCm: neck point moved along the shoulder (front and back alike, so the
    // shoulder seams still match); depths are changes to the block's CF / CB neck depth.
    // high round (jewel) neck: the block neckline sits right at the base of the neck with no ease, and this
    // neck is non-stretch and two-layered, so it is widened 0.5 cm and dropped 0.5 cm at CF: it finishes
    // at least 1 cm bigger than the neck (summary.necklineCm; the CF zip opens it to get in)
    high:   Object.freeze({ widenCm: 0.5, frontDepthCm: 0.5, backDepthCm: 0 }),
    minNeckEaseCm: 1,
    // boat: wide and shallow in every band — the CF depth is measured from the moved neck point (frontDropCm,
    // graded a little), not from the block's neck depth, which grows with the neck and made band F a scoop // check
    boat:   Object.freeze({ widenCm: 4.5, frontDropCm: 2.6, frontDropPerCmBust: 0.015, backDepthCm: 1.2 }),
    square: Object.freeze({ widenCm: 3,   frontDepthCm: 5,   backDepthCm: 3, cornerCm: 1.2, blendCm: 3 }), // sides curve over the top blendCm to leave the shoulder square // check
    v:      Object.freeze({ widenCm: 1.5, frontDepthCm: 9,   backDepthCm: 0.5, bowCm: 0.4 }),   // V slightly hollowed so it does not gape // check
  }),
  minShoulderSeamCm: 5,
  neckSquareOffCm: 0.6,        // every neckline leaves the neck point square to the shoulder for its last few mm (front + back = 180°: no point at the seam)
});

/** Neckline polyline from the centre point to the (moved) neck point. s = shoulder direction (unit, out from neck). */
function neckline(kind, side, centre, np, s, N) {
  const into = [-s[1], s[0]]; // perpendicular to the shoulder, pointing down into the bodice
  if (kind === 'square' && side) {
    // horizontal across from the centre, a small rounded corner, then up the side, which turns over the
    // last few cm so it leaves the shoulder at a right angle (front + back = 180°: no point at the seam)
    const r = N.cornerCm, depth = centre[1] - np[1];
    const blend = Math.min(N.blendCm, 0.45 * depth);
    const xSide = np[0] - s[1] * blend;            // the side sits where the square-off from the shoulder lands
    const corner = [xSide, centre[1]];
    const top = [xSide, corner[1] - r];
    const k = 0.5 * (top[1] - np[1]);
    return [centre, [corner[0] - r, corner[1]],
      ...sampleBezier([corner[0] - r, corner[1]], [corner[0] - r * 0.45, corner[1]], [corner[0], corner[1] - r * 0.45], top, 6).slice(1),
      ...sampleBezier(top, [top[0], top[1] - k], add(np, mul(into, k)), np, 12).slice(1)];
  }
  // the last few mm run square to the shoulder (q → np), so the front and back necklines meet the shoulder
  // seam at 90° each and the sewn neckline has no point there, however wide and shallow (boat) or straight (V)
  const q = add(np, mul(into, Math.min(DEFAULTS.neckSquareOffCm, 0.35 * (centre[1] - np[1]))));
  if (kind === 'v' && side === 'front') {
    const m = lerp(centre, q, 0.5), d = unit(sub(q, centre)), nrm = [d[1], -d[0]]; // bow towards the neck (up-left)
    const c = add(m, mul(nrm, -N.bowCm));
    return [...sampleBezier(centre, lerp(centre, c, 0.66), add(q, mul(into, 0.3 * dist(centre, q))), q, 20), np];
  }
  // round: square off the centre line, square to the shoulder at the neck point
  const w = q[0] - centre[0], h = centre[1] - q[1];
  // a longer handle at the neck point on shallow necks (boat) spreads the turn into the square-off
  return [...sampleBezier(centre, [centre[0] + 0.55 * w, centre[1]], add(q, mul(into, Math.min(0.8 * h, 0.55 * h + 1))), q, 24), np];
}

/** Armhole from shoulder point to underarm through a width point (vertical there), with the corner diagonal check. */
function armhole(SP, sDir, Wpt, U, uDir, diag) {
  // leave the shoulder square to it, leaning towards the width point when that lies outside the shoulder point
  const down = unit(add([-sDir[1], sDir[0]], mul(unit(sub(Wpt, SP)), Wpt[0] > SP[0] ? 0.8 : 0)));
  const a = sampleBezier(SP, add(SP, mul(down, 0.4 * dist(SP, Wpt))), sub(Wpt, [0, 0.4 * dist(SP, Wpt)]), Wpt, 16);
  // lower part: vertical at W, arriving at U along uDir; handle factor set so the curve passes `diag` from the corner
  const corner = lineIntersect(Wpt, [0, 1], U, uDir) || [Wpt[0], U[1]];
  const H = dist(Wpt, corner), Wd = dist(corner, U);
  const c = clamp(((0.5 - diag / Math.hypot(Wd, H)) * 8) / 3, 0.15, 1);
  const b = sampleBezier(Wpt, add(Wpt, [0, c * H]), sub(U, mul(uDir, c * Wd)), U, 20);
  return [...a, ...b.slice(1)];
}

/**
 * True a waist across one dart. centre = waist at the centre line; sw = waist at the side, sideDir = the side
 * edge's direction (downwards); L, R = dart legs at the waist (centre side, side side); apex = dart point.
 * Returns the waist from the side to the centre with the dart cap, the new legs (equal length) and the
 * finished (dart-closed) waist length.
 */
function trueWaist({ centre, sw, sideDir, L, R, apex }) {
  const ang = Math.atan2(L[1] - apex[1], L[0] - apex[0]) - Math.atan2(R[1] - apex[1], R[0] - apex[0]);
  const fold = (p) => rotateAbout(p, apex, ang), unfold = (p) => rotateAbout(p, apex, -ang);
  const swF = fold(sw), dF = unit(sub(fold(add(apex, sideDir)), fold(apex)));
  let tS = [-dF[1], dF[0]]; if (tS[0] < 0) tS = mul(tS, -1);   // arrive square to the (folded) side edge
  const c = dist(centre, swF);
  const crv = sampleBezier(centre, add(centre, [c / 3, 0]), sub(swF, mul(tS, c / 3)), swF, 40);
  const u = unit(sub(L, apex)), side = (p) => u[0] * (p[1] - apex[1]) - u[1] * (p[0] - apex[0]);
  let i = 0;
  while (i < crv.length - 2 && Math.sign(side(crv[i])) === Math.sign(side(crv[i + 1]))) i++;
  const s0 = side(crv[i]), s1 = side(crv[i + 1]);
  const X = lerp(crv[i], crv[i + 1], s0 / (s0 - s1));
  const far = (q) => dist(q, X) > 0.15;                            // keep the legs themselves on the outline
  const cfPart = [crv[0], ...crv.slice(1, i + 1).filter(far), X];  // centre → X (on the centre-side leg)
  const sidePart = [X, ...crv.slice(i + 1, -1).filter(far), crv[crv.length - 1]].map(unfold); // XR → side
  const XL = X, XR = sidePart[0];
  const tL = unit(sub(XL, cfPart[cfPart.length - 2])), tR = unit(sub(sidePart[1], XR));
  // the cap point lies outside the piece, beyond the line between the legs (away from the dart point) and
  // no deeper than half the dart's width; otherwise (a freak, very wide dart) the legs are simply joined
  let cap = lineIntersect(XL, tL, XR, tR);
  const mid = lerp(XL, XR, 0.5), chord = sub(XR, XL);
  const beyond = (p) => Math.sign(chord[0] * (p[1] - XL[1]) - chord[1] * (p[0] - XL[0])) !== Math.sign(chord[0] * (apex[1] - XL[1]) - chord[1] * (apex[0] - XL[0]));
  if (!cap || !beyond(cap) || dist(cap, mid) > 0.5 * dist(XL, XR)) cap = mid;
  const pts = [...sidePart.slice().reverse(), cap, ...cfPart.slice().reverse()];
  return { pts, legs: [XL, XR], cap, foldedLen: polyLen(crv) };
}

/**
 * True a waist across two darts (a wide front dart split in two), as trueWaist does for one: close dart 1
 * (rotate everything on its side-side about its point), then dart 2, draw the waist as one smooth line from
 * the centre (square to it) to the side (square to the laced edge), and unfold. darts: [{L, R, apex}], centre
 * side first. Returns the waist from the side to the centre with both caps, each dart's trued legs and cap,
 * and the finished (darts closed) waist length.
 */
function trueWaist2({ centre, sw, sideDir, darts }) {
  const angOf = (d) => Math.atan2(d.L[1] - d.apex[1], d.L[0] - d.apex[0]) - Math.atan2(d.R[1] - d.apex[1], d.R[0] - d.apex[0]);
  const [d1, d2] = darts;
  const a1 = angOf(d1);
  const f1 = (p) => rotateAbout(p, d1.apex, a1);
  const d2f = { L: f1(d2.L), R: f1(d2.R), apex: f1(d2.apex) };
  const a2 = angOf(d2f);
  const f2 = (p) => rotateAbout(p, d2f.apex, a2);
  const fold = (p) => f2(f1(p));
  const swF = fold(sw), dF = unit(sub(fold(add(sw, sideDir)), swF));
  let tS = [-dF[1], dF[0]]; if (tS[0] < 0) tS = mul(tS, -1);
  const c = dist(centre, swF);
  const crv = sampleBezier(centre, add(centre, [c / 3, 0]), sub(swF, mul(tS, c / 3)), swF, 60);
  // where the folded waist crosses each dart's centre-side leg line
  const cross = (from, A, P) => {
    const u = unit(sub(P, A)), side = (q) => u[0] * (q[1] - A[1]) - u[1] * (q[0] - A[0]);
    let i = from;
    while (i < crv.length - 2 && Math.sign(side(crv[i])) === Math.sign(side(crv[i + 1]))) i++;
    const s0 = side(crv[i]), s1 = side(crv[i + 1]);
    return { i, X: lerp(crv[i], crv[i + 1], s0 / (s0 - s1)) };
  };
  const c1 = cross(0, d1.apex, d1.L), c2 = cross(c1.i + 1, d2f.apex, d2f.L);
  const far = (X) => (q) => dist(q, X) > 0.15;
  const u1 = (p) => rotateAbout(p, d1.apex, -a1), u2 = (p) => rotateAbout(p, d2f.apex, -a2);
  const cfPart = [crv[0], ...crv.slice(1, c1.i + 1).filter(far(c1.X)), c1.X];
  const midPart = [c1.X, ...crv.slice(c1.i + 1, c2.i + 1).filter((q) => far(c1.X)(q) && far(c2.X)(q)), c2.X].map(u1);
  const sidePart = [c2.X, ...crv.slice(c2.i + 1, -1).filter(far(c2.X)), crv[crv.length - 1]].map((q) => u1(u2(q)));
  const capOf = (XL, before, XR, after, apex) => {
    const tL = unit(sub(XL, before)), tR = unit(sub(after, XR));
    let cap = lineIntersect(XL, tL, XR, tR);
    const m = lerp(XL, XR, 0.5), chord = sub(XR, XL);
    const beyond = (p) => Math.sign(chord[0] * (p[1] - XL[1]) - chord[1] * (p[0] - XL[0])) !== Math.sign(chord[0] * (apex[1] - XL[1]) - chord[1] * (apex[0] - XL[0]));
    if (!cap || !beyond(cap) || dist(cap, m) > 0.5 * dist(XL, XR)) cap = m;
    return cap;
  };
  const legs1 = [cfPart[cfPart.length - 1], midPart[0]], legs2 = [midPart[midPart.length - 1], sidePart[0]];
  const cap1 = capOf(legs1[0], cfPart[cfPart.length - 2], legs1[1], midPart[1], d1.apex);
  const cap2 = capOf(legs2[0], midPart[midPart.length - 2], legs2[1], sidePart[1], d2.apex);
  const pts = [...sidePart.slice().reverse(), cap2, ...midPart.slice().reverse(), cap1, ...cfPart.slice().reverse()];
  return { pts, darts: [{ legs: legs1, cap: cap1 }, { legs: legs2, cap: cap2 }], foldedLen: polyLen(crv) };
}

function eyeletsAlong(top, bottom, inward, L) {
  const len = dist(top, bottom), d = unit(sub(bottom, top));
  const usable = len - 2 * L.endClearanceCm;
  const n = Math.max(2, Math.floor(usable / L.eyeletSpacingCm + 1e-9) + 1);
  const start = (len - (n - 1) * L.eyeletSpacingCm) / 2; // centred, so front and back strips pair up
  return Array.from({ length: n }, (_, i) => add(add(top, mul(d, start + i * L.eyeletSpacingCm)), mul(inward, L.eyeletInsetCm)));
}

export function draftBodice(input) {
  // a designed bodice (draftModule with a cut passes the resolved cut as `design`): see draftDesignedBodice
  if (input && typeof input === 'object' && input.design && typeof input.design === 'object') return draftDesignedBodice(input);
  try {
    const r = resolveUpperInput(input);
    if (!r.ok) return r;
    const inp = input || {};
    const opts = { ...BODICE_OPTION_DEFAULTS, ...(inp.options && typeof inp.options === 'object' ? inp.options : {}) };
    if (!BODICE_OPTIONS.neckline.includes(opts.neckline)) return refuse('options.neckline', "Neckline must be 'square', 'boat', 'high' or 'v'.");
    const C = DEFAULTS, LC = C.lacing, SA = r.SA, F = r.frame;
    const warnings = [...r.girthWarnings, ...r.warnings], notes = [];
    const B = F.bust;                               // body bust the frame is drafted for
    const bustF = r.draftGirths.bust + C.ease.bustCm;   // finished bust, laced fully open
    const waistF = r.draftGirths.waist + C.ease.waistCm;
    const gap = LC.gapPerSideCm, cutBack = gap / 2;

    // ---- frame (Aldrich close-fitting bodice block) ----
    const neckD = C.backNeckRiseCm;                 // nape level
    const yArm = neckD + C.armscyeDepth(B) + C.armscyeEaseCm; // chest (armscye) line
    const yW = neckD + F.backLength;                // waist line
    const yB = yArm + C.bustPointBelowChestCm;      // bust line (through the bust point)
    if (yW - yB < 6) return refuse('measurements.backLength', `A nape-to-waist length of ${fmt(F.backLength)} cm is too short for a ${fmt(B)} cm bust frame (the bust line would fall below the waist).`);
    const bwLine = C.backWidth(B) / 2 + C.backWidthExtraCm;          // "2–8 = ½ back width + 0.5"
    const chestLineO = C.chestWidth(B) / 2 + C.bustDart(B) / 2;      // "½ chest + ½ dart" (dart open)
    const sideGap = bustF / 2 - bwLine - chestLineO;
    if (sideGap < 4) return refuse('measurements.bust', 'The bust is too small for this frame (back width and chest leave no room for the armhole).');
    const bBust = bwLine + sideGap / 2, fBust = chestLineO + sideGap / 2; // back and front at the bust line
    const S = bustF / 4 - waistF / 4;               // suppression per quarter (same front and back)
    let si = S > 0 ? C.sideShapingShare * S : S;    // side intake at the waist (negative: side flares out)
    let dartW = S - si;                             // per-piece waist dart (front: on top of the rotated bust dart)
    if (dartW < C.minDartCm) { si = S; dartW = 0; }
    const sideX = (base, y) => base - si * (y - yB) / (yW - yB); // block side line through (base, yB), (base − si, yW)

    // ---- BACK ----
    const thB = deg(C.shoulderSlopeDeg.back), sB = [Math.cos(thB), Math.sin(thB)];
    const NPb0 = [C.backNeckWidth(F.neck), 0];
    // shoulder length: measured (made to measure, if given) or Aldrich's size-chart figure graded on the bust
    const measuredShoulder = r.mode === 'measure' && inp.measurements && geom.isNum(inp.measurements.shoulder);
    const shoulder = measuredShoulder ? inp.measurements.shoulder : C.shoulder(B);
    F.shoulder = shoulder;
    const SPb = add(NPb0, mul(sB, shoulder + C.backShoulderEaseCm));
    const UBblock = [sideX(bBust, yArm), yArm];
    const UB = [UBblock[0] - cutBack, yArm];        // laced edge: block side line moved 2.5 cm towards CB
    const SWb = [sideX(bBust, yW) - cutBack, yW];
    const Wb = [Math.min(bwLine, SPb[0] - C.widthPointInsetCm.back), SPb[1] + C.widthLineLevel * (yArm - SPb[1])];
    const armBblock = armhole(SPb, sB, Wb, UBblock, [1, 0], C.armholeDiagonalCm.back);

    // ---- FRONT (drafted with the bust dart at the neck point, rotated to the waist) ----
    const rise = C.frontBustRise(B);                  // bust provision: the front stands this much above the back
    const NPf0 = [C.frontNeckWidth(F.neck), -rise];
    const BP = [C.bustSpan(B) / 2, yB];
    const dart = C.bustDart(B);
    const rad = dist(BP, NPf0);
    const phi = 2 * Math.asin(Math.min(0.95, dart / (2 * rad)));   // bust dart angle at the bust point
    // the side part rotates about BP by −phi when the neck-point dart is closed (moves up at the side)
    const rot = (p) => rotateAbout(p, BP, -phi);
    // open state: dart from the neck point (NPf0) to the bust point, second leg D2; shoulder from D2
    const D2 = rotateAbout(NPf0, BP, phi);
    const thF = deg(C.shoulderSlopeDeg.front), sF = [Math.cos(thF), Math.sin(thF)];
    const SPf = add(NPf0, mul(sF, F.shoulder));     // final (dart closed) shoulder
    const SPfO = rotateAbout(SPf, BP, phi);         // the same shoulder point with the dart open (starts at D2)
    const UFblockO = [sideX(fBust, yArm), yArm], UFO = [UFblockO[0] - cutBack, yArm];
    const SWfO = [sideX(fBust, yW) - cutBack, yW];
    const shift = dartW > 0 ? Math.min(C.frontWaistShiftCm, dartW) : 0;
    const aF0 = (dartW - shift) / 2, aB0 = (dartW + shift) / 2; // half waist darts, front and back
    const UF = rot(UFO), SWf = rot(SWfO);
    const sideDirF = unit(sub(SWf, UF));
    const uDirF = [-sideDirF[1], sideDirF[0]];      // square to the side seam, pointing outwards
    const outF = uDirF[0] < 0 ? mul(uDirF, -1) : uDirF;
    // armhole drafted in the open state (Aldrich: chest line = ½ chest + ½ dart), then rotated with the side
    const sFO = unit(sub(SPfO, D2));
    const Cf = [Math.min(C.chestWidth(B) / 2 + dart / 2, SPfO[0] - C.widthPointInsetCm.front), SPfO[1] + C.widthLineLevel * (yArm - SPfO[1])];
    const armFblock = armhole(SPfO, sFO, Cf, UFblockO, [1, 0], C.armholeDiagonalCm.front).map(rot);
    if (!(Cf[0] < UFblockO[0] - 1)) return refuse('measurements', 'These measurements give a front narrower than the chest — check bust and the frame measurements.');

    // ---- neckline variant ----
    const N = C.necklines[opts.neckline];
    const shoulderSeam = F.shoulder - N.widenCm;
    if (shoulderSeam < C.minShoulderSeamCm) return refuse('options.neckline', `The ${opts.neckline} neckline leaves only ${fmt(shoulderSeam)} cm of shoulder seam on this frame — choose another neckline.`);
    const NPb = add(NPb0, mul(sB, N.widenCm)), NPf = add(NPf0, mul(sF, N.widenCm));
    const cbNeck = [0, neckD + N.backDepthCm];
    const cfNeck = [0, N.frontDropCm !== undefined ? NPf[1] + N.frontDropCm + N.frontDropPerCmBust * (B - 88) : -rise + C.frontNeckDepth(F.neck) + N.frontDepthCm];
    const backNeck = neckline(opts.neckline === 'square' ? 'square' : 'round', opts.neckline === 'square' ? 'back' : null, cbNeck, NPb, sB, N);
    const frontNeck = neckline(opts.neckline === 'square' ? 'square' : opts.neckline === 'v' ? 'v' : 'round', 'front', cfNeck, NPf, sF, N);

    // ---- armholes: upper (sewn to the cap) / lower (open underarm, redrawn to the laced edge) ----
    const splitArm = (block, notchCm, Ucut, uDir) => {
      const total = polyLen(block);
      const [upper, lowerBlock] = splitAtLength(block, total - notchCm);
      const N0 = upper[upper.length - 1];
      const tN = unit(sub(N0, upper[upper.length - 2])); // carry on the upper armhole's own direction: no corner at the notch
      const lowerCut = curve(N0, tN, Ucut, uDir, 0.35, 0.35, 16);
      return { upper, lowerBlock, lowerCut, notch: N0, blockLen: total, upperLen: polyLen(upper), lowerLen: polyLen(lowerBlock) };
    };
    const backSideDir0 = unit(sub(SWb, UB));
    const outB = [backSideDir0[1], -backSideDir0[0]][0] > 0 ? [backSideDir0[1], -backSideDir0[0]] : [-backSideDir0[1], backSideDir0[0]];
    const armB = splitArm(armBblock, C.notchFromUnderarmCm.back, UB, outB); // the lower armhole meets the laced edge square
    const armF = splitArm(armFblock, C.notchFromUnderarmCm.front, UF, outF);

    // ---- darts ----
    // Each waist is TRUED WITH ITS DART CLOSED: fold the dart, draw the waist as one smooth line from the
    // centre (square to it) to the side (square to the laced edge), cut through the fold and unfold. The legs
    // come out equal and the waist gets its dart cap, so the bagged-out waist has no point at the dart. The
    // dart is then nudged so the trued waist keeps the finished waist exactly.
    const backDarts = [];
    let backWaistPts, backWaistFinished;
    const backSideDir = unit(sub(SWb, UB));
    if (dartW > 0) {
      const xc = C.backDart.fromCB * bBust; // under the shoulder blade
      const apexY = Math.max(yArm + 1, yW - C.backDart.maxLengthCm);
      const apex = [xc, apexY], target = SWb[0] - 2 * aB0;
      let aB = aB0, tw;
      for (let i = 0; i < 8; i++) {
        tw = trueWaist({ centre: [0, yW], sw: SWb, sideDir: backSideDir, L: [xc - aB, yW], R: [xc + aB, yW], apex });
        if (Math.abs(tw.foldedLen - target) < 1e-5) break;
        aB += (tw.foldedLen - target) / 2;
      }
      backDarts.push({ apex, legs: tw.legs, lengthCm: dist(apex, tw.legs[0]), intakeCm: dist(tw.legs[0], tw.legs[1]), cap: tw.cap });
      backWaistPts = tw.pts; backWaistFinished = tw.foldedLen;
    } else { backWaistPts = [SWb, [0, yW]]; backWaistFinished = SWb[0]; }
    const frontLegs = (aF) => {
      const L = [BP[0] - aF, yW], R = rot([BP[0] + aF, yW]);
      const bis = unit(add(unit(sub(L, BP)), unit(sub(R, BP))));
      return { L, R, apex: add(BP, mul(bis, C.frontDartPointBelowBustCm)) };
    };
    const fl0 = frontLegs(aF0), frontTarget = dist(SWf, fl0.R) + fl0.L[0];
    // A wide front dart (the bust dart and the waist shaping together) is split in two, as Aldrich does
    // for a fitted bodice: both point at the bust point, the second splitGapCm nearer the side, each
    // taking half the wedge (slash to the bust point and rotate the panel between them) and stopping
    // short of the bust point, the side one further. The side panel does not move, so the laced edge
    // and the armhole are unchanged.
    const splitOf = (f) => {
      const ang = Math.atan2(f.R[1] - BP[1], f.R[0] - BP[0]) - Math.atan2(f.L[1] - BP[1], f.L[0] - BP[0]);
      const closedSW = rotateAbout(SWf, BP, -ang);
      const P2 = add(f.L, mul(unit(sub(closedSW, f.L)), C.frontDartSplit.gapCm)); // on the closed waist
      const R1 = rotateAbout(f.L, BP, ang / 2), L2 = rotateAbout(P2, BP, ang / 2), R2 = rotateAbout(P2, BP, ang);
      const apexOf = (a, b, k) => add(BP, mul(unit(add(unit(sub(a, BP)), unit(sub(b, BP)))), k));
      return [{ L: f.L, R: R1, apex: apexOf(f.L, R1, C.frontDartPointBelowBustCm) }, { L: L2, R: R2, apex: apexOf(L2, R2, C.frontDartSplit.secondPointBelowBustCm) }];
    };
    let aF, twF, fl, sp = null;
    const solveFront = (split) => {
      aF = aF0; fl = fl0; sp = null;
      for (let i = 0; i < 8; i++) {
        fl = frontLegs(aF);
        if (split) { sp = splitOf(fl); twF = trueWaist2({ centre: [0, yW], sw: SWf, sideDir: sideDirF, darts: sp }); } else twF = trueWaist({ centre: [0, yW], sw: SWf, sideDir: sideDirF, L: fl.L, R: fl.R, apex: fl.apex });
        if (Math.abs(twF.foldedLen - frontTarget) < 1e-5) break;
        aF += (twF.foldedLen - frontTarget) / 2;
      }
    };
    // decided on the single dart as it is cut (after truing): too wide at the waist, or too wide an
    // angle at its point (a short torso makes a short, steep dart)
    solveFront(false);
    const one = { w: dist(twF.legs[0], twF.legs[1]), len: dist(fl.apex, twF.legs[0]) };
    const split = one.w > C.wideFrontDartCm || 2 * Math.asin(Math.min(1, one.w / 2 / one.len)) * (180 / Math.PI) > C.wideFrontDartDeg;
    if (split) solveFront(true);
    const frontDarts = split
      ? twF.darts.map((t, k) => ({ apex: sp[k].apex, legs: t.legs, lengthCm: dist(sp[k].apex, t.legs[0]), intakeCm: dist(t.legs[0], t.legs[1]), cap: t.cap }))
      : [{ apex: fl.apex, legs: twF.legs, lengthCm: dist(fl.apex, twF.legs[0]), intakeCm: dist(twF.legs[0], twF.legs[1]), cap: twF.cap }];
    const fApex = frontDarts[0].apex, [Lleg, Rleg] = frontDarts[0].legs;
    const frontDartTotal = frontDarts.reduce((a, d) => a + d.intakeCm, 0);
    const wedgeDeg = (d) => (2 * Math.asin(d.intakeCm / 2 / d.lengthCm) * 180) / Math.PI;

    // ---- side lacing ----
    const backLaced = [UB, SWb], frontLaced = [UF, SWf];
    const sideLen = dist(UB, SWb);
    if (Math.abs(sideLen - dist(UF, SWf)) > 1e-6) throw new Error('side seams do not match');
    const inBack = [backSideDir[1], -backSideDir[0]]; // normals of the laced edges, flipped below to point towards the centre
    const inFront = [sideDirF[1], -sideDirF[0]];
    const eyB = eyeletsAlong(UB, SWb, inBack[0] < 0 ? inBack : mul(inBack, -1), LC);
    const eyF = eyeletsAlong(UF, SWf, inFront[0] < 0 ? inFront : mul(inFront, -1), LC);

    // ---- cap sleeve (set into the upper armhole; hem = standard sleeve join) ----
    const J = joinCircumference('sleeve', r.bandId);
    const jl = sleeveJoinLine(J);
    const cap = draftCap({ J, jl, backLower: armB.lowerLen, backUpper: armB.upperLen, frontUpper: armF.upperLen, frontLower: armF.lowerLen, C, SA, r });
    if (!cap.ok) return cap;
    warnings.push(...cap.warnings);
    notes.push(...r.joinNotes);

    // ---- pieces ----
    const bandTxt = r.mode === 'band' ? `Band ${r.bandId}` : `Made to measure (band ${r.bandId} joins)`;
    const nlName = { square: 'Square', boat: 'Boat', high: 'High round', v: 'V' }[opts.neckline];
    const back = buildPiece({
      id: 'back', name: 'Back', cut: 'Cut 1 on fold in each fabric', copies: 1, onFold: true,
      edges: [
        { name: 'neck', pts: backNeck, allowance: SA },
        { name: 'shoulder', pts: [NPb, SPb], allowance: SA },
        { name: 'armhole-upper', pts: [...armB.upper].map((p) => p), allowance: SA },
        { name: 'armhole-lower', pts: armB.lowerCut, allowance: SA },
        { name: 'side', pts: backLaced, allowance: SA },
        { name: 'waist', pts: backWaistPts, allowance: SA },
        { name: 'centre', pts: [[0, yW], cbNeck], allowance: 0 },
      ],
      darts: backDarts,
      grainline: { from: [bBust * 0.62, yArm - 6], to: [bBust * 0.62, yW - 4] },
      notches: [armB.notch, pointAtLength(armBblock, armB.blockLen - C.notchFromUnderarmCm.back - 0.6).p, SPb, UB, SWb], // double balance notch at the back; underlay ends at the laced edge's corners
      guides: [
        { kind: 'fold', label: 'CB fold', from: [0, cbNeck[1]], to: [0, yW] },
        { kind: 'bust', label: 'Bust line', points: [[0, yB], [sideX(bBust, yB) - cutBack, yB]] },
        { kind: 'eyelet-strip', label: 'Interface 3 cm eyelet strip', points: [add(UB, mul([-1, 0], LC.stripCm)), add(SWb, mul([-1, 0], LC.stripCm))] },
      ],
      eyelets: eyB,
      labels: [
        { text: 'BACK', at: [3, yArm - 3], size: 'title' },
        { text: 'Cut 1 on fold in each fabric', at: [3, yArm - 2] },
        { text: `${bandTxt} · ${nlName} neck`, at: [3, yArm - 1.2] },
        { text: 'CB FOLD', at: [0.7, yW - 3], rotate: -90, size: 'small' },
        { text: 'LACED EDGE — eyelets · underlay caught in this seam', at: [UB[0] - 4.4, yArm + 1.5], rotate: 90, size: 'small' },
        { text: 'open underarm', at: [armB.notch[0] - 4.5, armB.notch[1] + 1.2], size: 'small' },
      ],
    });
    const front = buildPiece({
      id: 'front', name: 'Front', cut: 'Cut 2 in each fabric (a pair)', copies: 2, onFold: false,
      edges: [
        { name: 'neck', pts: frontNeck, allowance: SA },
        { name: 'shoulder', pts: [NPf, SPf], allowance: SA },
        { name: 'armhole-upper', pts: armF.upper, allowance: SA },
        { name: 'armhole-lower', pts: armF.lowerCut, allowance: SA },
        { name: 'side', pts: frontLaced, allowance: SA },
        { name: 'waist', pts: twF.pts, allowance: SA },
        { name: 'centre', pts: [[0, yW], cfNeck], allowance: SA },
      ],
      darts: frontDarts,
      grainline: { from: [BP[0] * 0.55, cfNeck[1] + 3], to: [BP[0] * 0.55, yW - 3] },
      notches: [armF.notch, SPf],
      guides: [
        { kind: 'bust', label: 'Bust line', points: [[0, yB], BP, rot([sideX(fBust, yB) - cutBack, yB])] },
        { kind: 'eyelet-strip', label: 'Interface 3 cm eyelet strip', points: [add(UF, mul(inFront[0] < 0 ? inFront : mul(inFront, -1), LC.stripCm)), add(SWf, mul(inFront[0] < 0 ? inFront : mul(inFront, -1), LC.stripCm))] },
        { kind: 'zip', label: 'CF zip', points: [cfNeck, [0, yW]] },
      ],
      markers: [{ kind: 'bust-point', at: BP, label: 'Bust point' }],
      eyelets: eyF,
      labels: [
        { text: 'FRONT', at: [1.5, yB - 3], size: 'title' }, // above the bust line, clear of the waist dart
        { text: 'Cut 2 in each fabric (a pair)', at: [1.5, yB - 2] },
        { text: `${bandTxt} · ${nlName} neck`, at: [1.5, yB - 1.2] },
        { text: 'CF — separating zip', at: [0.7, yW - 3], rotate: -90, size: 'small' },
        { text: 'LACED EDGE — eyelets', at: add(add(UF, mul(sideDirF, 3)), mul(inFront[0] < 0 ? inFront : mul(inFront, -1), 4.4)), rotate: 90 - (Math.atan2(sideDirF[0], sideDirF[1]) * 180) / Math.PI, size: 'small' },
      ],
    });
    const underlayW = LC.underlayBeyondCm; // finished width beyond the back's laced edge: the 5 cm gap + 2.5 cm under the front
    const underlay = buildPiece({
      id: 'underlay', name: 'Lacing underlay', cut: 'Cut 2 in each fabric', copies: 2, onFold: false,
      edges: [
        { name: 'top', pts: [[0, 0], [underlayW, 0]], allowance: SA },
        { name: 'free-edge', pts: [[underlayW, 0], [underlayW, sideLen]], allowance: SA },
        { name: 'bottom', pts: [[underlayW, sideLen], [0, sideLen]], allowance: SA },
        { name: 'caught-edge', pts: [[0, sideLen], [0, 0]], allowance: SA },
      ],
      grainline: { from: [underlayW - 1.2, 3], to: [underlayW - 1.2, sideLen - 3] },
      notches: [[0, 0], [0, sideLen]],
      labels: [
        { text: 'UNDERLAY', at: [3, 2], size: 'title', rotate: 90 },
        { text: 'Cut 2 in each fabric', at: [4.4, 2], rotate: 90, size: 'small' },
        { text: `${fmt(underlayW)} × ${fmt(sideLen)} cm finished`, at: [5.4, 2], rotate: 90, size: 'small' },
        { text: 'caught in back laced-edge seam', at: [0.9, 2], rotate: 90, size: 'small' },
      ],
    });
    const pieces = [front, back, cap.piece, underlay];

    // ---- measurements of the result (from the geometry) ----
    const backBustClosed = sideX(bBust, yB) - cutBack;
    const frontBustClosed = BP[0] + dist(BP, rot([sideX(fBust, yB) - cutBack, yB]));
    const bustClosed = 2 * (backBustClosed + frontBustClosed);
    const backWaistClosed = backWaistFinished;     // trued waist lengths, darts closed
    const frontWaistClosed = twF.foldedLen;
    const waistClosed = 2 * (backWaistClosed + frontWaistClosed);
    const takeIn = 2 * gap;
    const armholeBlock = 2 * (armB.blockLen + armF.blockLen) / 2; // one armhole = back + front
    const cfZip = yW - cfNeck[1];
    const necklineDepth = cfNeck[1] - NPf[1];
    const necklineWidth = 2 * NPf[0];
    const eyeletsPerEdge = eyB.length;
    const necklineLen = 2 * (polyLen(backNeck) + polyLen(frontNeck)); // whole neckline on the stitch line
    const openFront = polyLen(armF.lowerCut), openBack = polyLen(armB.lowerCut), openBodice = openFront + openBack; // open underarm, laced closed
    if (necklineLen < F.neck + C.necklines.minNeckEaseCm - 1e-6) warnings.push(`The ${nlName.toLowerCase()} neckline (${fmt(necklineLen)} cm) is less than ${C.necklines.minNeckEaseCm} cm bigger than the neck (${fmt(F.neck)} cm): it will feel tight — choose a lower neckline.`);

    notes.push(
      `Close-fitting bodice block (Aldrich): chest line ${fmt(yArm - neckD)} cm below the nape (armscye depth ${fmt(C.armscyeDepth(B))} + ${C.armscyeEaseCm} cm), nape to waist ${fmt(F.backLength)} cm, neck ${fmt(F.neck)} cm, shoulder ${fmt(F.shoulder)} cm, back width ${fmt(C.backWidth(B))} cm, chest ${fmt(C.chestWidth(B))} cm, bust dart ${fmt(dart)} cm. The back shoulder is ${fmt(C.backShoulderEaseCm)} cm longer than the front and is eased onto it over the shoulder blade.`,
      `Drafted at ${r.mode === 'band' ? `the top of band ${r.bandId}` : 'your made-to-measure girths (measurement + 5 cm)'}: bust ${fmt(r.draftGirths.bust)} + ${C.ease.bustCm} cm ease = ${fmt(bustF)} cm, waist ${fmt(r.draftGirths.waist)} + ${C.ease.waistCm} cm = ${fmt(waistF)} cm.`,
      `Bust dart moved from the neck point to the waist (pivot on the bust point), ${frontDarts.length > 1 ? `giving ${fmt(frontDartTotal)} cm of front waist dart, split into two darts of ${frontDarts.map((d) => fmt(d.intakeCm)).join(' and ')} cm (${C.frontDartSplit.gapCm} cm apart, so neither is a wide wedge over the bust), stopping ${C.frontDartPointBelowBustCm} and ${C.frontDartSplit.secondPointBelowBustCm} cm below the bust point` : `giving a front waist dart of ${fmt(dist(Lleg, Rleg))} cm stopping ${C.frontDartPointBelowBustCm} cm below the bust point`}; both waists are trued with the darts closed (cut the dart caps as drawn); ${dartW > 0 ? `back waist dart ${fmt(backDarts[0].intakeCm)} cm (${fmt(shift)} cm of the waist shaping moved from the front dart to the back); ` : 'no back dart; '}${fmt(Math.abs(si))} cm ${si >= 0 ? 'taken in' : 'let out'} at each side seam at the waist.`,
      `Side lacing: 2.5 cm is cut from the front and the back at each side, so the laced edges MEET when worn by the smallest body in range (bust ${fmt(bustClosed)} cm, waist ${fmt(waistClosed)} cm finished) and GAP 5 cm per side at the largest (bust ${fmt(bustClosed + takeIn)}, waist ${fmt(waistClosed + takeIn)} cm).${r.mode === 'measure' ? ' Made to measure is worn at the middle: a 2.5 cm gap each side, with 5 cm to let out or take in.' : ''}`,
      `The front's laced edge runs ${fmt(Math.abs(Math.atan2(sideDirF[0], sideDirF[1])) * 180 / Math.PI, 0)}° off the straight grain (the whole bust dart is in the waist, so the side part turns up), against an on-grain back edge: the ${LC.stripCm} cm fusible strip along it is what stops it stretching — cut the strip on the straight grain of the interfacing, parallel to the edge. The laced edges are never seamed to each other, so the grains do not fight.`,
      `Each laced edge has ${eyeletsPerEdge} eyelets ${LC.eyeletSpacingCm} cm apart, ${LC.eyeletInsetCm} cm from the edge, through both layers and a ${LC.stripCm} cm interfacing strip; use hand- or machine-worked eyelets (they look the same on both faces) or two-part eyelets with matching washers. Lace with about ${fmt(Math.ceil((eyeletsPerEdge * 2 * Math.hypot(LC.eyeletSpacingCm, gap + 2 * LC.eyeletInsetCm) + 60) / 10) * 10, 0)} cm of cord or ribbon per side.`,
      `Underlay (cut 2 in each fabric, ${fmt(underlayW)} × ${fmt(sideLen)} cm finished), made to work on BOTH faces: bag out the print and plain underlay layers along three sides, then catch the open long edge in the back's laced-edge seam, between the back's two layers, print side on the print side. Turned through, it hangs from the very edge of the back and folds to whichever face is inside, so it lies behind the gap and ${fmt(underlayW - gap)} cm under the front edge whichever way out the bodice is worn — print shows through the gap on side 1, plain on side 2 — and it never covers the back's eyelets. Grade the seam allowances inside every laced edge to ${LC.gradeInEdgeCm} cm so the eyelets (${LC.eyeletInsetCm} cm in) clear them.`,
      `CF opening: a ${fmt(cfZip)} cm reversible separating zip (double-sided rotating puller, as on reversible jackets). Sandwich the zip tape between the two layers when bagging out the CF edges — the teeth sit at the edge, nothing to face, and it works from either side.`,
      `Cap sleeve: sewn into the upper armhole only, between the balance notches. Below them the bodice and the cap are finished separately and left open (an open underarm, like a kimono's), so the lacing can run up to the armpit without changing the sleeve join.`,
      `What the open underarm means: under each arm ${fmt(openBodice)} cm of the bodice armhole (${fmt(openFront)} cm front, ${fmt(openBack)} cm back) and ${fmt(cap.openEdgeCm)} cm of the cap edge are not joined. Laced closed, the cap edge is ${fmt(cap.openEdgeCm - openBodice)} cm longer and lies in a soft fold. Laced fully open, the ${fmt(gap)} cm lacing gap reaches the armpit and the two edges are about the same length. With your arm down the edges lie together. With your arm raised there is a real opening under the arm, up to about ${fmt(cap.openEdgeCm, 0)} cm long, and your skin or what you wear underneath shows. Wear a vest or camisole if that matters. For a closed underarm, a pattern cutter would stop the lacing about 4 cm below the armpit and sew the cap all the way round.`,
      `The cap ends ${C.capSleeve.lengthCm} cm below the shoulder point. Its hem is the standard sleeve join, exactly ${fmt(J, 2)} cm, closed by a no. 3 reversible separating zip that opens at the underarm seam. The zip's end sits ${fmt(cap.underarmSeamCm)} cm below the armpit, and the cap's underarm seam meets the zip square, so the zipped ring does not kink. Any band-${r.bandId} SZUGAR sleeve zips on.`,
      `Reversible make: sew the darts, shoulders and caps in each layer separately (press the darts of the two layers in opposite directions), place the layers right sides together and bag out every edge — neck, CF with the zip, laced sides, underarms, waist and the cap hem with its zip tape — then turn through a gap at the waist and close it. Work the eyelets last.`,
      `Seam allowance ${fmt(SA)} cm on every edge except the CB fold (bagged out, so no hem allowance is needed).`,
    );
    if (r.mode === 'band') notes.push(`Band garments use the band's frame (neck ${fmt(F.neck)} cm, shoulder ${fmt(F.shoulder)} cm, from the band-top bust ${fmt(B)} cm) and your nape-to-waist length (${fmt(F.backLength)} cm).`);
    if (si < 0) warnings.push('Your waist (with ease) is larger than your bust: there are no waist darts and the side seams flare out to the waist.');
    if (frontDarts.length === 1 && dist(Lleg, Rleg) > C.wideFrontDartCm) notes.push(`The front waist dart is wide (${fmt(dist(Lleg, Rleg))} cm at the waist, about ${fmt(wedgeDeg(frontDarts[0]), 0)}° at the point): a pattern cutter may split it into two darts, or a princess seam, for a smoother fit over a full bust.`);
    if (opts.neckline === 'v' && necklineDepth > 0.5 * (yW - NPf[1])) warnings.push('The V reaches below half the bodice length — a little low for a laced bodice.');

    const draft = {
      kind: 'bodice', label: `${nlName}-neck bodice with cap sleeves`, band: r.bandId, fitMode: r.mode,
      draftGirths: { ...r.draftGirths }, options: { neckline: opts.neckline },
      pieces, reversible: true,
      joins: [{ join: 'sleeve', side: 'provides', circumferenceCm: J, zipLengthCm: J, count: 2 }],
      adjusters: [{ id: 'side-lacing', takesInCm: takeIn, positions: eyeletsPerEdge, spacingCm: LC.eyeletSpacingCm, maxGapPerSideCm: gap, sides: 2 }],
      summary: {
        bustCm: r1(bustClosed + takeIn), bustClosedCm: r1(bustClosed), waistCm: r1(waistClosed + takeIn), waistClosedCm: r1(waistClosed),
        bustEaseCm: C.ease.bustCm, waistEaseCm: C.ease.waistCm,
        backLengthCm: r1(yW - cbNeck[1]), napeToWaistCm: r1(F.backLength), cfLengthCm: r1(cfZip), cfZipCm: r1(cfZip),
        shoulderSeamCm: r1(shoulderSeam), armholeCm: r1(armholeBlock), sideSeamCm: r1(sideLen),
        necklineDepthCm: r1(necklineDepth), necklineWidthCm: r1(necklineWidth), necklineCm: r1(necklineLen), neckCm: r1(F.neck),
        backShoulderSeamCm: r1(shoulderSeam + C.backShoulderEaseCm),
        capSleeveCm: C.capSleeve.lengthCm, sleeveJoinCm: J, eyeletsPerSide: eyeletsPerEdge * 2, lacingGapMaxCm: gap,
        frontDartCm: r1(frontDartTotal), frontDartsCm: frontDarts.map((d) => r1(d.intakeCm)), frontDartMaxDeg: r1(Math.max(...frontDarts.map(wedgeDeg))), backDartCm: r1(backDarts.length ? backDarts[0].intakeCm : 0),
        openUnderarmBodiceCm: r1(openBodice), openUnderarmCapCm: r1(cap.openEdgeCm),
      },
      shape3d: {
        type: 'bodice', anchor: 'waist', bustCirc: r1(bustClosed + takeIn), waistCirc: r1(waistClosed + takeIn),
        bustCircClosed: r1(bustClosed), waistCircClosed: r1(waistClosed),
        backLengthCm: r1(F.backLength), neckline: opts.neckline, necklineDepthCm: r1(necklineDepth), necklineWidthCm: r1(necklineWidth),
        capSleeveCm: C.capSleeve.lengthCm, sleeveJoinCirc: J, lacing: true, lacingGapMaxCm: gap,
      },
      notes, warnings,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The bodice could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

/**
 * Cap sleeve: crown (back lower | back upper | front upper | front lower), the
 * underarm seams, and the hem = the standard join curve. Crown height solved so
 * the crown = block armhole + ease; the bicep is widened (lower crown) if needed
 * so the join stays at least minUnderarmSeamCm below the underarm.
 */
function draftCap({ J, jl, backLower, backUpper, frontUpper, frontLower, C, SA, r, mode = 'cap', ease = null, cutSingle = false, sideWord = '' }) {
  // mode 'cap' (today's cap: sewn to the upper armhole), 'set' (a set-in crown sewn all round the armhole,
  // its underarm seam laced on from the side lacing) or 'flat' (a low, flat crown: a square shoulder line)
  const K0 = C.capSleeve;
  const K = mode === 'set' ? { ...K0, crownEaseCm: ease } : mode === 'flat' ? { ...K0, minCrownCm: DESIGN.flat.crownCm } : K0;
  const Wj = jl.widthCm, rise = jl.riseCm, capLen = K.lengthCm;
  const target = backLower + backUpper + frontUpper + frontLower + K.crownEaseCm;
  const easeB = K.crownEaseCm * backUpper / (backUpper + frontUpper);
  const backTarget = backLower + backUpper + easeB;   // crown length from the back underarm to the shoulder notch
  // crown: back S-curve from (0,h) up to the peak (px,0), front S-curve down to (W,h). The peak sits at the
  // shoulder notch (moved forward/back of the centre so the back crown matches the back armhole + its ease);
  // the underarm ends stay symmetric so the underarm seam still matches.
  // tilt: the crown's two underarm ends rise at this angle (radians) instead of leaving level, so they
  // stay square to an underarm seam that slants (a cap wider at the armhole than at the join)
  let tilt = 0;
  // a short first (last) step, so the crown really leaves the underarm seam square on the cut pattern
  const TS = [0, 0.03, ...Array.from({ length: 24 }, (_, i) => (i + 1) / 24)];
  const ctrl = (W, h, px) => {
    const [kb1, kb2] = K.hollow.back, [kf1, kf2] = K.hollow.front, fw = W - px, c = Math.cos(tilt), sn = Math.sin(tilt);
    return {
      back: [[0, h], [kb1 * px * c, h - kb1 * px * sn], [px - kb2 * px, 0], [px, 0]],
      front: [[W, h], [W - kf1 * fw * c, h - kf1 * fw * sn], [px + kf2 * fw, 0], [px, 0]],
    };
  };
  const halfCurves = (W, h, px) => {
    const q = ctrl(W, h, px);
    return { back: TS.map((t) => bezier(...q.back, t)), front: TS.map((t) => bezier(...q.front, t)).reverse() };
  };
  // the same lengths without building the polylines (the solvers below ask for them thousands of times)
  const bezLen = ([a, b, c, d]) => {
    let L = 0, px = a[0], py = a[1];
    for (let i = 1; i < TS.length; i++) {
      const t = TS[i], u = 1 - t, A = u * u * u, Bq = 3 * u * u * t, Cq = 3 * u * t * t, D = t * t * t;
      const x = A * a[0] + Bq * b[0] + Cq * c[0] + D * d[0], y = A * a[1] + Bq * b[1] + Cq * c[1] + D * d[1];
      L += Math.hypot(x - px, y - py); px = x; py = y;
    }
    return L;
  };
  const peakFor = (W, h) => {
    let lo = 0.4 * W, hi = 0.6 * W;
    for (let i = 0; i < 28; i++) { const m = (lo + hi) / 2; if (bezLen(ctrl(W, h, m).back) > backTarget) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  const crownPts = (W, h) => { const { back, front } = halfCurves(W, h, peakFor(W, h)); return [...back, ...front.slice(1)]; };
  const crownLen = (W, h) => { const q = ctrl(W, h, peakFor(W, h)); return bezLen(q.back) + bezLen(q.front); };
  const heightFor = (W) => {
    let lo = 0.5, hi = 40;
    if (crownLen(W, lo) > target) return null;
    for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (crownLen(W, m) > target) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  const maxH = mode === 'flat' ? K.minCrownCm : capLen + rise - K.minUnderarmSeamCm;
  const warnings = [];
  const solveWH = (hint = null) => {
    const warns = [];
    let W = Wj, h = heightFor(W);
    if (h === null || h < K.minCrownCm) {
      // the join is generous for this armhole: rather than a flat crown, keep a real crown and narrow the cap
      // at the armhole; the underarm seams then flare out to the join, which keeps its exact length
      h = K.minCrownCm;
      let lo = 0.25 * Wj, hi = Wj;
      if (crownLen(lo, h) > target) return { fail: { ok: false, reason: `The armhole (${fmt(target - K.crownEaseCm)} cm) is far too small for the band ${r.bandId} sleeve join (${fmt(J)} cm) — check the bust and upper-arm measurements.`, field: 'fit' } };
      for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (crownLen(m, h) > target) hi = m; else lo = m; }
      W = (lo + hi) / 2;
      warns.push(`The band ${r.bandId} sleeve join (${fmt(J)} cm) is generous for this armhole (${fmt(target - K.crownEaseCm)} cm): the cap sleeve is ${fmt(W)} cm across at the armhole and flares out to the ${fmt(Wj)} cm-wide join, so it stands a little away from the arm.`);
    } else if (h > maxH) {
      // widen the bicep: the crown height is pinned at maxH and one bisection finds the width whose crown
      // is the target length (the crown grows with the width at a fixed height)
      h = maxH;
      let lo = Wj, hi = Wj * 2, n = 32;
      // a nearby width from the last pass brackets it in far fewer steps
      if (hint && crownLen(Math.max(Wj, hint - 1), h) <= target && crownLen(hint + 1, h) >= target) { lo = Math.max(Wj, hint - 1); hi = hint + 1; n = 18; }
      else if (crownLen(hi, h) < target) return { fail: { ok: false, reason: 'The armhole is too large for the standard sleeve join of this band.', field: 'fit' } };
      for (let i = 0; i < n; i++) { const m = (lo + hi) / 2; if (crownLen(m, h) > target) hi = m; else lo = m; }
      W = (lo + hi) / 2;
    }
    return { W, h, warns };
  };
  // the underarm seam is a circular arc from the crown end to the zip (twice the straight line's angle at the crown,
  // square to the zip) rather than an S that hooks when the cap is much wider (or narrower) at the armhole than
  // at the join; its radius is (dx² + dy²) / 2dx, well over the seam allowance. The crown ends tilt to stay
  // square to it (a few passes, as the cap's width moves with the tilt).
  const seamDir = (W, h) => { const dx = (W - Wj) / 2, dy = capLen + rise - h; return Math.max(-K.maxTiltRad, Math.min(K.maxTiltRad, 2 * Math.atan2(dx, dy))); };
  let sol = solveWH();
  if (sol.fail) return sol.fail;
  // solve tilt = seamDir(cap drafted with that tilt) by the secant method (a tilted crown is a little shorter, so
  // the cap widens and the seam slants more: plain repetition overshoots)
  const f = (t) => { tilt = t; const r0 = solveWH(sol.W); return { r0, e: r0.fail ? 0 : seamDir(r0.W, r0.h) - t }; };
  let ta = 0, fa = seamDir(sol.W, sol.h);
  if (Math.abs(fa) > (0.3 * Math.PI) / 180) {
    let tb = fa / 2, rb = f(tb);
    for (let it = 0; it < 6 && !rb.r0.fail && Math.abs(rb.e) > (0.3 * Math.PI) / 180; it++) {
      const tn = Math.max(-K.maxTiltRad, Math.min(K.maxTiltRad, tb - (rb.e * (tb - ta)) / ((rb.e - fa) || 1e-9)));
      ta = tb; fa = rb.e; tb = tn; rb = f(tb);
      if (Math.abs(tb) >= K.maxTiltRad - 1e-9 && rb.e * Math.sign(tb) > 0) break; // the arc would tilt past the limit: a curve instead
    }
    if (rb.r0.fail) return rb.r0.fail;
    // no consistent tilt (the cap is right at the point where it stops widening): stay level, the seam is a
    // gentle S over a small offset there
    if (Math.abs(rb.e) > (1 * Math.PI) / 180 && !(Math.abs(tb) >= K.maxTiltRad - 1e-9 && rb.e * Math.sign(tb) > 0)) { tilt = 0; sol = solveWH(); } else sol = rb.r0;
  }
  const { W, h } = sol;
  warnings.push(...sol.warns);
  const crown = crownPts(W, h);
  // split the crown at the notch positions (lengths from the back underarm end)
  const total = polyLen(crown);
  const sB = backLower, sTop = backTarget, sF = total - frontLower;
  const [cBL, rest1] = splitAtLength(crown, sB);
  const [cBU, rest2] = splitAtLength(rest1, sTop - sB);
  const [cFU, cFL] = splitAtLength(rest2, sF - sTop);
  // hem: the join line, centred under the crown top, 10 cm below it at the centre
  const x0 = (W - Wj) / 2;
  const hem = jl.points.map(([x, y]) => [x + x0, y + capLen]);
  const hl = hem[0], hr = hem[hem.length - 1];
  // underarm seams square to the zip at the hem and to the crown at the top (both are level there): an S-curve
  // when the cap is wider at the armhole than at the join, never a slanted line that kinks the zipped ring
  // seams: from the crown end (leaving along the tilt, square to the crown) to the zip (arriving straight down)
  const capSeam = (p, q) => {
    const dy = q[1] - p[1], dx = q[0] - p[0], sgn = Math.sign(dx) || 1;
    // a level crown (no tilt was needed, or none fitted): square at both ends
    if (Math.abs(dx) < 0.05 || Math.abs(tilt) < 1e-6) return squareSeam(p, q);
    if (Math.abs(2 * Math.atan2(Math.abs(dx), dy)) <= K.maxTiltRad + 1e-9) {
      // the arc, square to the zip at q: centre level with q, on p's side
      const R = (dx * dx + dy * dy) / (2 * Math.abs(dx)), C = [q[0] - sgn * R, q[1]];
      const a0 = Math.atan2(p[1] - C[1], p[0] - C[0]), a1 = Math.atan2(q[1] - C[1], q[0] - C[0]);
      let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      const ts = [0, 0.04, ...Array.from({ length: 11 }, (_, i) => (i + 1) / 12), 0.96, 1];
      return ts.map((t) => [C[0] + R * Math.cos(a0 + da * t), C[1] + R * Math.sin(a0 + da * t)]);
    }
    const t = [sgn * Math.sin(Math.abs(tilt)), Math.cos(tilt)];
    const q1 = [q[0], q[1] - Math.min(0.15, 0.1 * dy)]; // a short straight end: the cut zip end is square too
    return [p, ...sampleBezier(p, add(p, mul(t, 0.45 * dy)), [q1[0], q1[1] - 0.3 * dy], q1, 12).slice(1), q];
  };
  const seamF = capSeam([W, h], hr), seamB = capSeam([0, h], hl).slice().reverse();
  const fmtc = (n) => fmt(n);
  if (mode !== 'cap') {
    const set = mode === 'set';
    const title = set ? 'SET-IN CAP' : 'FLAT CAP';
    const cutTxt = cutSingle ? 'Cut 1 in each fabric (right sides together)' : 'Cut 2 in each fabric (a pair)';
    // set: the underarm seams are laced (the side lacing carries on down the cap), bar-tacked shut over the
    // last 1.5 cm above the zip so the join stays exactly J
    const inside = [W / 2, (h + capLen) / 2];
    const eyF = set ? eyeletsAlongPoly(trimEnd(seamF, DESIGN.set.barTackCm), inside, C.lacing) : [];
    const eyB = set ? eyeletsAlongPoly(trimEnd(seamB.slice().reverse(), DESIGN.set.barTackCm), inside, C.lacing) : [];
    const piece = buildPiece({
      id: `cap-sleeve${sideWord ? `-${sideWord}` : ''}`, name: `${set ? 'Set-in cap' : 'Flat cap'}${sideWord ? ` (${sideWord})` : ''}`, cut: cutTxt, copies: cutSingle ? 1 : 2, onFold: false, cutSingle,
      edges: [
        { name: 'crown-back-lower', pts: cBL, allowance: SA },
        { name: 'crown-back-upper', pts: cBU, allowance: SA },
        { name: 'crown-front-upper', pts: cFU, allowance: SA },
        { name: 'crown-front-lower', pts: cFL, allowance: SA },
        { name: 'underarm-front', pts: seamF, allowance: SA },
        { name: 'join', pts: hem.slice().reverse(), allowance: SA },
        { name: 'underarm-back', pts: seamB, allowance: SA },
      ],
      grainline: { from: [W / 2, 1.5], to: [W / 2, capLen - 1] },
      notches: [cBL[cBL.length - 1], cBU[cBU.length - 1], cFU[cFU.length - 1], hem[Math.floor(hem.length / 2)]],
      eyelets: [...eyB, ...eyF],
      labels: [
        { text: `${title}${sideWord ? ` ${sideWord.toUpperCase()}` : ''}`, at: [W * 0.28, h * 0.55], size: 'title' },
        { text: cutTxt, at: [W * 0.28, h * 0.55 + 0.9] },
        { text: `Hem = sleeve join ${fmtc(J)} cm (band ${r.bandId})`, at: [W * 0.28, h * 0.55 + 1.7] },
        { text: set ? 'Crown sewn all round the armhole' : `Flat crown ${fmtc(h)} cm high`, at: [W * 0.28, h * 0.55 + 2.5] },
      ],
    });
    return { ok: true, piece, warnings, crownHeightCm: h, bicepCm: W, underarmSeamCm: polyLen(seamF), openEdgeCm: set ? 0 : backLower + frontLower, crownCm: total, eyeletsPerSeam: eyF.length };
  }
  const piece = buildPiece({
    id: 'cap-sleeve', name: 'Cap sleeve', cut: 'Cut 2 in each fabric (a pair)', copies: 2, onFold: false,
    edges: [
      { name: 'crown-back-lower', pts: cBL, allowance: SA },
      { name: 'crown-back-upper', pts: cBU, allowance: SA },
      { name: 'crown-front-upper', pts: cFU, allowance: SA },
      { name: 'crown-front-lower', pts: cFL, allowance: SA },
      { name: 'underarm-front', pts: seamF, allowance: SA },
      { name: 'join', pts: hem.slice().reverse(), allowance: SA },
      { name: 'underarm-back', pts: seamB, allowance: SA },
    ],
    grainline: { from: [W / 2, 1.5], to: [W / 2, capLen - 1] },
    notches: [cBL[cBL.length - 1], pointAtLength(crown, sB + 0.6).p, cBU[cBU.length - 1], cFU[cFU.length - 1], hem[Math.floor(hem.length / 2)]],
    labels: [
      { text: 'CAP SLEEVE', at: [W * 0.3, h * 0.55], size: 'title' },
      { text: 'Cut 2 in each fabric (a pair)', at: [W * 0.3, h * 0.55 + 0.9] },
      { text: `Hem = sleeve join ${fmtc(J)} cm (band ${r.bandId})`, at: [W * 0.3, h * 0.55 + 1.7] },
      { text: 'BACK · open below notch', at: [0.4, h + 0.75], size: 'small' },
      { text: 'FRONT · open below notch', at: [W - 5.3, h + 0.75], size: 'small' },
    ],
  });
  return { ok: true, piece, warnings, crownHeightCm: h, bicepCm: W, underarmSeamCm: polyLen(seamF), openEdgeCm: backLower + frontLower, crownCm: total };
}

// ===========================================================================
// DESIGNED BODICE (final plan 3.3 and 3.4)
//
// draftModule(kind, {cut}) passes `design` (the resolved cut from design-spec.js) and `drape`.
// The same Aldrich block as above, with:
//   • the fit table (bust / waist / hip ease, boxiness, the oversized 2 cm armhole drop);
//   • body.flare: the hem width against the fitted width at the hem line;
//   • any hem: crop, underbust, waist and below, shaped by hemOffsetCm (the function the 3D
//     uses, so pattern and mesh share one hem). The hem is drawn from the trued waist out
//     along each panel: above the waist the darts are cut short with equal legs and a cap;
//     below the waist they become DOUBLE-ENDED darts and the side follows the hip line,
//     so a back or a point passes over the hip and seat;
//   • the side lacing kept at least 6 cm long on crops;
//   • necks crew to stand with depth, back depth, width and a curve (a bezier offset that
//     keeps both ends square), a keyhole, and a stand or funnel collar piece;
//   • shoulders cap (today's), set (a set-in crown sewn all round the armhole, its underarm
//     seam laced on from the side lacing), flat (a low, flat crown) and none (sleeveless,
//     the armhole cut in and bagged out, each layer facing the other), and armlets;
//   • a back zip (the front then cut on the fold);
//   • asymmetry (Phase A2): a one-shoulder top (the bare side's armhole runs into a diagonal
//     top edge with a boning channel; no sleeve join on that side), a neck lowered on one
//     side, and a diagonal or off-centre pointed hem. Asymmetric pieces are drafted whole
//     (a fold opened out) or as left and right halves, each cut 1.
// Concept values (halter and strapless necks, sharp, standing and pleated shoulders, a wrap
// front, cut-outs) draft the nearest base, as design-spec.js READY says.
// ===========================================================================

export const DESIGN = Object.freeze({
  fit: Object.freeze({ // final plan 3.3 body.fit
    bodycon: Object.freeze({ bustCm: 4, waistCm: 3, hipCm: 4, boxiness: 0, armholeDropCm: 0 }),
    fitted: Object.freeze({ bustCm: 8, waistCm: 5, hipCm: 6, boxiness: 0, armholeDropCm: 0 }),
    relaxed: Object.freeze({ bustCm: 14, waistCm: 14, hipCm: 12, boxiness: 0.3, armholeDropCm: 0 }),
    oversized: Object.freeze({ bustCm: 24, waistCm: 30, hipCm: 24, boxiness: 0.6, armholeDropCm: 2 }),
  }),
  oversizedShoulderCm: 2,      // an oversized bodice's shoulder runs on this much (a dropped shoulder) // check
  sleevelessCutInCm: 1.5,      // a sleeveless armhole is cut in this much at the shoulder point // check
  minLacingCm: 6,              // the side lacing is never shorter than this (crops)
  minFlareT: 0.25,             // a hem this close to the bust line cannot flare
  dartGoneCm: 2.5,             // a dart the hem leaves shorter than this is dropped
  // below the waist the darts are double-ended, closing at most this far down and at least clearCm above the hem;
  // a hem less than minCm below the waist at a dart just carries its legs on // check
  lowerDart: Object.freeze({ front: 11, back: 13, aboveHipCm: 3, minCm: 2.5, clearCm: 1 }),
  minCfBelowNeckCm: 6,         // the CF (zip or fold) keeps at least this much below the neck
  refNeckWidthCm: 6.7,         // neck.widthCm is the half-width at the band-B neck (Aldrich neck/5 - 0.7 at 37 cm)
  keyhole: Object.freeze({ baseCm: 4, halfWidthCm: 1.8 }),
  collar: Object.freeze({ standTop: 0.94, funnelTop: 1.1, minTopEaseCm: 2 }),
  armlet: Object.freeze({ bandCm: 5, strapWidthCm: 2, strapCm: 5, bareStrapCm: 7, tabCm: 6, tabWidthCm: 3 }),
  set: Object.freeze({ crownEaseCm: 1.5, barTackCm: 1.5 }),
  // how far a top's own armhole may move to the standard one: the underarm down or up, the back and chest wider (share of the gap under the arm) // check
  standardArmhole: Object.freeze({ dropCm: 3, raiseCm: 0.8, wideShare: 0.6 }),
  flat: Object.freeze({ crownCm: 4 }),
  curveShare: 0.12,            // neck.curve 1 bulges the neck edge 12% of its chord
  boningInsetCm: 1.5,
  oneShoulderBustClearCm: 3,
});

const { isNum } = geom;
const SIDE_THETA = { front: { left: 90, right: -90 }, back: { right: 90, left: -90 } };

/** Polyline without its last `cm`. */
function trimEnd(pts, cm) { const L = polyLen(pts); return L <= cm + 0.5 ? pts : splitAtLength(pts, L - cm)[0]; }
/** Point at arc length s, run on straight past the end. */
function pointAlong(pts, s) {
  const L = polyLen(pts);
  if (s <= L) return pointAtLength(pts, Math.max(0, s)).p;
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return add(b, mul(unit(sub(b, a)), s - L));
}
/** The polyline up to arc length s (run on straight past the end). */
function upTo(pts, s) {
  const L = polyLen(pts);
  if (s >= L - 1e-9) return s > L + 1e-6 ? [...pts, pointAlong(pts, s)] : pts.slice();
  return splitAtLength(pts, Math.max(0.01, s))[0];
}
/** Eyelets along a polyline, centred, `inside` = a point inside the piece. */
function eyeletsAlongPoly(pts, inside, L) {
  const len0 = polyLen(pts);
  const n = Math.max(2, Math.floor((len0 - 2 * L.endClearanceCm) / L.eyeletSpacingCm + 1e-9) + 1);
  const start = (len0 - (n - 1) * L.eyeletSpacingCm) / 2;
  return Array.from({ length: n }, (_, i) => {
    const { p, i: k } = pointAtLength(pts, start + i * L.eyeletSpacingCm);
    const d = unit(sub(pts[Math.min(pts.length - 1, k)], pts[Math.max(0, k - 1)]));
    let nrm = [-d[1], d[0]];
    if ((inside[0] - p[0]) * nrm[0] + (inside[1] - p[1]) * nrm[1] < 0) nrm = mul(nrm, -1);
    return add(p, mul(nrm, L.eyeletInsetCm));
  });
}
/** Redraw the start of a polyline (in place) so it leaves pts[0] along `dir`, joining the rest smoothly within `run` cm. */
function trueStart(pts, dir, run) {
  if (pts.length < 3 || run < 0.3) return;
  let acc = 0, k = 1;
  while (k < pts.length - 1 && acc + dist(pts[k - 1], pts[k]) < run) { acc += dist(pts[k - 1], pts[k]); k++; }
  const P0 = pts[0], Pk = pts[k], Tk = unit(sub(pts[Math.min(pts.length - 1, k + 1)], pts[k - 1])), c = dist(P0, Pk);
  const seg = sampleBezier(P0, add(P0, mul(unit(dir), c / 3)), sub(Pk, mul(Tk, c / 3)), Pk, Math.max(4, Math.ceil(c / 0.4)));
  pts.splice(0, k + 1, P0, add(P0, mul(unit(dir), 0.15)), ...seg.slice(1)); // a short straight first step: the cut edge leaves square too
}
/** The body's girth between the waist (t = 0) and the hip line (t = 1): a gentle hip curve. */
function hipCurve(t) {
  const u = Math.max(0, Math.min(1, t));
  return u * (1.2 - 0.2 * u);
}
/** A dart cap: beyond the line between the legs, away from the apex (as trueWaist's). */
function capOf(XL, before, XR, after, apex) {
  const tL = unit(sub(XL, before)), tR = unit(sub(after, XR));
  let cp = lineIntersect(XL, tL, XR, tR);
  const m = lerp(XL, XR, 0.5), chord = sub(XR, XL);
  const sideOf = (p) => Math.sign(chord[0] * (p[1] - XL[1]) - chord[1] * (p[0] - XL[0]));
  if (!cp || sideOf(cp) === sideOf(apex) || dist(cp, m) > 0.5 * dist(XL, XR)) cp = m;
  return cp;
}
/** Neck edge bulged by `amt` cm at its middle (sin², so both ends keep their direction). */
function bulge(pts, amt, dirFn) {
  if (Math.abs(amt) < 1e-6) return pts;
  const L = polyLen(pts);
  let acc = 0;
  return pts.map((p, i) => {
    if (i) acc += dist(pts[i - 1], p);
    const t = L ? acc / L : 0, w = Math.sin(Math.PI * t) ** 2;
    return add(p, mul(dirFn(p), amt * w));
  });
}
function spanAtY(poly, y) {
  const xs = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  xs.sort((p, q) => p - q);
  let best = null;
  for (let i = 0; i + 1 < xs.length; i += 2) if (!best || xs[i + 1] - xs[i] > best[1] - best[0]) best = [xs[i], xs[i + 1]];
  return best;
}
/** A place for a title block (lines 0.8 cm apart): the widest clear row of the outline. */
function labelAnchor(outline, nLines, minW = 10) {
  const ys = outline.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let best = null;
  for (let y = y0 + 1.5; y <= y1 - nLines * 0.8 - 0.5; y += 0.5) {
    let w = Infinity, l = -Infinity;
    for (const yy of [y - 0.9, y + nLines * 0.8 + 0.3]) { const sp = spanAtY(outline, yy); if (!sp) { w = -1; break; } w = Math.min(w, sp[1] - sp[0]); l = Math.max(l, sp[0]); }
    const sp = spanAtY(outline, y);
    if (!sp || w < 0) continue;
    const score = Math.min(w, minW + 6) - 0.02 * Math.abs(y - (y0 + y1) / 2);
    if (!best || score > best.score) best = { score, at: [l + 1.2, y] };
  }
  return best ? best.at : [1, (y0 + y1) / 2];
}
function blockLabels(at, title, lines) {
  return [{ text: title, at, size: 'title' }, ...lines.map((t, i) => ({ text: t, at: [at[0], at[1] + 0.9 + 0.8 * i] }))];
}
const mirrorPt = (p) => [-p[0], p[1]];
const mirrorPts = (pts) => pts.map(mirrorPt);

/** A sweetheart neck (front half): a V notch at CF, a convex lobe over the bust, up to the neck point. */
function sweetheart(centre, np, into) {
  const Dn = centre[1] - np[1], w = np[0];
  const lobe = [0.55 * w, centre[1] - 0.42 * Dn];
  const a = sampleBezier(centre, add(centre, mul(unit([1, -1.15]), 0.35 * dist(centre, lobe))), [lobe[0] - 0.3 * w, lobe[1]], lobe, 16);
  const b = sampleBezier(lobe, [lobe[0] + 0.3 * (np[0] - lobe[0]) + 0.15 * w, lobe[1] - 0.05 * Dn], add(np, mul(into, 0.4 * (lobe[1] - np[1]))), np, 16);
  return [...a, ...b.slice(1)];
}

/** A stand or funnel collar (half, from the fold to the opening): a band whose top edge is Lt and lower edge Lb. */
function collarPiece({ Lb, Lt, h, SA, foldAt, bandTxt, style }) {
  let top, low;
  const n = 24;
  if (Math.abs(Lt - Lb) < 0.05) {
    top = [[0, 0], [Lb, 0]]; low = [[Lb, h], [0, h]];
  } else if (Lt < Lb) { // edges curve up towards the opening: centre above
    const r2 = (h * Lt) / (Lb - Lt), r1 = r2 + h, a = Lt / r2, K = r2;
    top = Array.from({ length: n + 1 }, (_, i) => { const f = (a * i) / n; return [r2 * Math.sin(f), -K + r2 * Math.cos(f)]; });
    low = Array.from({ length: n + 1 }, (_, i) => { const f = a - (a * i) / n; return [r1 * Math.sin(f), -K + r1 * Math.cos(f)]; });
  } else { // edges curve down towards the opening: centre below
    const r1 = (h * Lb) / (Lt - Lb), r2 = r1 + h, a = Lb / r1, K = r2;
    top = Array.from({ length: n + 1 }, (_, i) => { const f = (a * i) / n; return [r2 * Math.sin(f), K - r2 * Math.cos(f)]; });
    low = Array.from({ length: n + 1 }, (_, i) => { const f = a - (a * i) / n; return [r1 * Math.sin(f), K - r1 * Math.cos(f)]; });
  }
  const title = style === 'funnel' ? 'FUNNEL COLLAR' : 'STAND COLLAR';
  const cut = `Cut 1 on fold in each fabric`;
  const mid = lerp(top[Math.floor(top.length / 2)], low[Math.floor(low.length / 2)], 0.5);
  return buildPiece({
    id: 'collar', name: style === 'funnel' ? 'Funnel collar' : 'Stand collar', cut, copies: 1, onFold: true,
    edges: [
      { name: 'top', pts: top, allowance: SA },
      { name: 'opening', pts: [top[top.length - 1], low[0]], allowance: SA },
      { name: 'neck', pts: low, allowance: SA },
      { name: 'fold', pts: [low[low.length - 1], top[0]], allowance: 0 },
    ],
    grainline: { from: [Math.max(1.5, Lb * 0.75), mid[1] - 0.25 * h], to: [Math.max(1.5, Lb * 0.75), mid[1] + 0.25 * h] },
    notches: [low[Math.floor(low.length / 2)]],
    guides: [{ kind: 'fold', label: `${foldAt} fold`, from: low[low.length - 1], to: top[0] }],
    labels: [
      { text: `${title} · ${cut.toLowerCase()} (${foldAt} on the fold)`, at: [1.2, mid[1] - 0.6], size: 'small' },
      { text: `Neck edge ${fmt(2 * Lb)} cm · top ${fmt(2 * Lt)} cm · ${fmt(h)} cm high · ${bandTxt}`, at: [1.2, mid[1] + 0.2], size: 'small' },
    ],
  });
}

/** Armlet pieces: a 5 cm band whose lower edge is the sleeve join curve (exactly J), its strap and snap tab. */
function armletPieces({ J, jl, SA, single, sideWord, strapCm, bandTxt }) {
  const A = DESIGN.armlet, h = A.bandCm, Wj = jl.widthCm;
  const zip = jl.points.map(([x, y]) => [x, y + h]), top = jl.points;
  const n = single ? 1 : 2, cut = single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric (a pair)';
  const suffix = sideWord ? `-${sideWord}` : '';
  const band = buildPiece({
    id: `armlet${suffix}`, name: `Armlet${sideWord ? ` (${sideWord})` : ''}`, cut, copies: n, onFold: false, cutSingle: single,
    edges: [
      { name: 'top', pts: top, allowance: SA },
      { name: 'underarm-front', pts: [top[top.length - 1], zip[zip.length - 1]], allowance: SA },
      { name: 'join', pts: zip.slice().reverse(), allowance: SA },
      { name: 'underarm-back', pts: [zip[0], top[0]], allowance: SA },
    ],
    grainline: { from: [Wj / 2 + 4, 0.4 + jl.riseCm * 0.1], to: [Wj / 2 + 4, h - 0.4] },
    notches: [top[Math.floor(top.length / 2)], zip[Math.floor(zip.length / 2)]],
    marks: [{ type: 'snap', at: [Wj * 0.18, jl.riseCm + h * 0.5] }],
    labels: [
      { text: `ARMLET${sideWord ? ` ${sideWord.toUpperCase()}` : ''} · ${cut.toLowerCase()}`, at: [Wj * 0.3, jl.riseCm + h * 0.45], size: 'small' },
      { text: `Lower edge = sleeve join ${fmt(J, 2)} cm · ${bandTxt}`, at: [Wj * 0.3, jl.riseCm + h * 0.45 + 0.6], size: 'small' },
    ],
  });
  const sw = A.strapWidthCm, sl = strapCm;
  const strap = buildPiece({
    id: `armlet-strap${suffix}`, name: `Armlet strap${sideWord ? ` (${sideWord})` : ''}`, cut: single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric', copies: n, onFold: false, cutSingle: single,
    edges: [
      { name: 'end-top', pts: [[0, 0], [sw, 0]], allowance: SA },
      { name: 'side-b', pts: [[sw, 0], [sw, sl]], allowance: SA },
      { name: 'end-armlet', pts: [[sw, sl], [0, sl]], allowance: SA },
      { name: 'side-a', pts: [[0, sl], [0, 0]], allowance: SA },
    ],
    grainline: { from: [sw * 0.75, 0.6], to: [sw * 0.75, sl - 0.6] },
    labels: [{ text: `STRAP · ${fmt(sw)} × ${fmt(sl)} cm`, at: [sw * 0.3, 0.5], rotate: 90, size: 'small' }],
  });
  const tw = A.tabWidthCm, tl = A.tabCm;
  const tab = buildPiece({
    id: `armlet-tab${suffix}`, name: `Armlet snap tab${sideWord ? ` (${sideWord})` : ''}`, cut: single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric', copies: n, onFold: false, cutSingle: single,
    edges: [
      { name: 'end', pts: [[0, 0], [tw, 0]], allowance: SA },
      { name: 'side-b', pts: [[tw, 0], [tw, tl]], allowance: SA },
      { name: 'point', pts: [[tw, tl], [tw / 2, tl + 1.2], [0, tl]], allowance: SA },
      { name: 'side-a', pts: [[0, tl], [0, 0]], allowance: SA },
    ],
    grainline: { from: [tw * 0.8, 0.8], to: [tw * 0.8, tl - 0.4] },
    marks: [{ type: 'snap', at: [tw / 2, tl - 1.2] }, { type: 'snap', at: [tw / 2, tl - 3.2] }],
    labels: [{ text: 'SNAP TAB', at: [tw * 0.35, 0.6], rotate: 90, size: 'small' }],
  });
  return [band, strap, tab];
}

function draftDesignedBodice(input) {
  try {
    const r = resolveUpperInput(input);
    if (!r.ok) return r;
    const inp = input, ds = inp.design, X = DESIGN;
    const drape = ['crisp', 'medium', 'fluid'].includes(inp.drape) ? inp.drape : 'medium';
    const C = DEFAULTS, LC = C.lacing, SA = r.SA, F = r.frame;
    const warnings = [...r.girthWarnings, ...r.warnings], notes = [], pending = [];
    const m0 = inp.measurements || {};
    const B = F.bust;
    const fitE = X.fit[ds.body.fit] || X.fit.fitted;
    const hipDepth = isNum(m0.hipDepth) ? m0.hipDepth : 20.5;
    const hipBody = isNum(m0.hip) ? m0.hip : r.body.bust + 6;
    const hipDraft = r.mode === 'band' ? r.band.hip[1] : hipBody + 5;
    const asymSide = ds.asym.side;
    const oneShoulder = asymSide !== 'none' && ds.asym.strapless;
    const bare = oneShoulder ? asymSide : null;
    const closure = ds.body.closure === 'back-zip' ? 'back-zip' : 'cf-zip';
    let neckStyle = { halter: 'high', strapless: 'square' }[ds.neck.style] || ds.neck.style;
    // a halter or strapless neck (3D concepts) leaves the shoulders bare: without armlets its nearest
    // base is the sleeveless bodice, so the pattern carries no sleeve joins, as the kit counts them
    const bareNeck = ['halter', 'strapless'].includes(ds.neck.style) && !ds.shoulder.armlets;
    const shoulderStyle = bareNeck ? 'none' : ['sharp', 'standing', 'pleated'].includes(ds.shoulder.style) ? 'cap' : ds.shoulder.style;
    const pDeg = (((ds.hem.pointDeg || 0) % 360) + 360) % 360;
    const asymPiece = asymSide !== 'none' || (ds.hem.shape === 'point' && pDeg !== 0 && pDeg !== 180);
    const J = joinCircumference('sleeve', r.bandId), jl = sleeveJoinLine(J);
    // a top whose sleeves come off at the armhole: all those of one wearer have the same armhole (standard.js ARMHOLE)
    const standardArmhole = inp.detachable === true && ['set', 'flat'].includes(shoulderStyle) && !(fitE.armholeDropCm > 0);
    const bandTxt = r.mode === 'band' ? `Band ${r.bandId}` : `Made to measure (band ${r.bandId} joins)`;
    const dg = r.draftGirths;

    // ---- length: the number shape3d.design carries ----
    const lengthCm = design3d('bodice', ds, { J, backLengthCm: F.backLength, hipDepth, height: F.height, hip: hipBody }, drape).lengthCm;
    const Dbase = (th) => lengthCm + hemOffsetCm(th, ds.hem, ds.asym);

    // ---- frame (the Aldrich block as above, with the fit table) ----
    const neckD = C.backNeckRiseCm;
    const yChest = neckD + C.armscyeDepth(B) + C.armscyeEaseCm;
    let yArm = yChest + fitE.armholeDropCm;
    const yW = neckD + F.backLength;
    const yB = yChest + C.bustPointBelowChestCm;
    if (yW - yB < 6) return refuse('measurements.backLength', `A nape-to-waist length of ${fmt(F.backLength)} cm is too short for a ${fmt(B)} cm bust frame (the bust line would fall below the waist).`);
    const bustF = dg.bust + fitE.bustCm;
    let waistF = dg.waist + fitE.waistCm;
    waistF += fitE.boxiness * Math.max(0, bustF - waistF);
    // flare: the hem against the fitted width at the hem line
    let extFlare = 1;
    const flare = ds.body.flare;
    const dSide = (Dbase(90) + Dbase(270)) / 2;
    if (Math.abs(flare - 1) > 1e-9) {
      if (dSide <= 0.5) {
        const t = (yW + Math.min(0, dSide) - yB) / (yW - yB);
        if (t < X.minFlareT) { warnings.push('The hem sits so close to the bust line that it cannot flare: the flare is left out.'); pending.push('body.flare'); }
        else {
          const fitted = bustF + (waistF - bustF) * t, bodyAt = dg.bust + (dg.waist - dg.bust) * t;
          let target = flare * fitted;
          if (target < bodyAt + 1) { target = bodyAt + 1; warnings.push(`A flare of ${fmt(flare, 2)} would make the hem smaller than the body there; it is held at ${fmt(target / fitted, 2)}.`); }
          waistF = bustF + (target - bustF) / t;
        }
      } else {
        const bodyAt = dg.waist + (hipDraft - dg.waist) * hipCurve(dSide / hipDepth), fittedAt = bodyAt + fitE.waistCm + (fitE.hipCm - fitE.waistCm) * Math.min(1, dSide / hipDepth);
        extFlare = Math.max(flare, (bodyAt + 1) / fittedAt);
        if (extFlare > flare + 1e-9) warnings.push(`A flare of ${fmt(flare, 2)} would make the hem smaller than the body there; it is held at ${fmt(extFlare, 2)}.`);
      }
    }
    const gap = LC.gapPerSideCm, cutBack = gap / 2;
    const bwLine = C.backWidth(B) / 2 + C.backWidthExtraCm;
    const chestLineO = C.chestWidth(B) / 2 + C.bustDart(B) / 2;
    const sideGap = bustF / 2 - bwLine - chestLineO;
    if (sideGap < 4) return refuse('measurements.bust', 'The bust is too small for this frame and fit (back width and chest leave no room for the armhole); try a looser fit.');
    const bBust = bwLine + sideGap / 2, fBust = chestLineO + sideGap / 2;
    const S = bustF / 4 - waistF / 4;
    let si = S > 0 ? C.sideShapingShare * S : S;
    let dartW = S - si;
    if (dartW < C.minDartCm) { si = S; dartW = 0; }
    const sideX = (base, y) => base - si * (y - yB) / (yW - yB);
    const shoulderAdj = (fitE.armholeDropCm > 0 ? X.oversizedShoulderCm : 0) - (shoulderStyle === 'none' ? X.sleevelessCutInCm : 0);

    // ---- back ----
    const thB = deg(C.shoulderSlopeDeg.back), sB = [Math.cos(thB), Math.sin(thB)];
    const NPb0 = [C.backNeckWidth(F.neck), 0];
    const measuredShoulder = r.mode === 'measure' && isNum(m0.shoulder);
    const shoulder = measuredShoulder ? m0.shoulder : C.shoulder(B);
    const SPb = add(NPb0, mul(sB, shoulder + C.backShoulderEaseCm + shoulderAdj));
    const SWb = [sideX(bBust, yW) - cutBack, yW];

    // ---- front ----
    const rise = C.frontBustRise(B);
    const NPf0 = [C.frontNeckWidth(F.neck), -rise];
    const BP = [C.bustSpan(B) / 2, yB];
    const dart = C.bustDart(B);
    const phi = 2 * Math.asin(Math.min(0.95, dart / (2 * dist(BP, NPf0))));
    const rot = (p) => rotateAbout(p, BP, -phi);
    const D2 = rotateAbout(NPf0, BP, phi);
    const thF = deg(C.shoulderSlopeDeg.front), sF = [Math.cos(thF), Math.sin(thF)];
    const SPf = add(NPf0, mul(sF, shoulder + shoulderAdj));
    const SPfO = rotateAbout(SPf, BP, phi);
    const SWfO = [sideX(fBust, yW) - cutBack, yW], SWf = rot(SWfO);
    const shift = dartW > 0 ? Math.min(C.frontWaistShiftCm, dartW) : 0;
    const aF0 = (dartW - shift) / 2, aB0 = (dartW + shift) / 2;
    const sFO = unit(sub(SPfO, D2));

    // ---- armholes (upper to the notch, lower redrawn to the laced edge) ----
    const splitArm = (block, notchCm, Ucut, uDir) => {
      const total = polyLen(block);
      const [upper, lowerBlock] = splitAtLength(block, total - notchCm);
      const N0 = upper[upper.length - 1];
      const tN = unit(sub(N0, upper[upper.length - 2]));
      const lowerCut = curve(N0, tN, Ucut, uDir, 0.35, 0.35, 16);
      return { upper, lowerBlock, lowerCut, notch: N0, blockLen: total, upperLen: polyLen(upper), lowerLen: polyLen(lowerBlock), lowerCutLen: polyLen(lowerCut) };
    };
    // both armholes with the underarm at y; `wide` cuts the back and the chest that much wider above it (a looser top)
    const armholesAt = (y, wide, g = { bBust, fBust, si, SWb, SWf }) => {
      const { SWb, SWf } = g; // (the side's waist points, which the laced edge runs to)
      const sideX = (base, at) => base - g.si * (at - yB) / (yW - yB);
      const UBblock = [sideX(g.bBust, y), y], UB = [UBblock[0] - cutBack, y];
      const Wb = [Math.min(bwLine + wide, SPb[0] - C.widthPointInsetCm.back), SPb[1] + C.widthLineLevel * (y - SPb[1])];
      const backSideDir = unit(sub(SWb, UB));
      const outB = [backSideDir[1], -backSideDir[0]][0] > 0 ? [backSideDir[1], -backSideDir[0]] : [-backSideDir[1], backSideDir[0]];
      const armB = splitArm(armhole(SPb, sB, Wb, UBblock, [1, 0], C.armholeDiagonalCm.back), C.notchFromUnderarmCm.back, UB, outB);
      const UFblockO = [sideX(g.fBust, y), y], UF = rot([UFblockO[0] - cutBack, y]);
      const sideDirF = unit(sub(SWf, UF)), uDirF = [-sideDirF[1], sideDirF[0]];
      const outF = uDirF[0] < 0 ? mul(uDirF, -1) : uDirF;
      const Cf = [Math.min(C.chestWidth(B) / 2 + dart / 2 + wide, SPfO[0] - C.widthPointInsetCm.front), SPfO[1] + C.widthLineLevel * (y - SPfO[1])];
      const armF = splitArm(armhole(SPfO, sFO, Cf, UFblockO, [1, 0], C.armholeDiagonalCm.front).map(rot), C.notchFromUnderarmCm.front, UF, outF);
      return { UB, UF, Cf, UFblockO, backSideDir, sideDirF, outB, outF, armB, armF, sewnCm: armB.upperLen + armB.lowerCutLen + armF.upperLen + armF.lowerCutLen };
    };
    let wide = 0, armholeStandardCm = null;
    if (standardArmhole) {
      // the fitted block for the same measurements: its armhole, to the half centimetre above
      const E = X.fit[ARMHOLE.fit], bust = dg.bust + E.bustCm, waist = dg.waist + E.waistCm, share = (bust / 2 - bwLine - chestLineO) / 2, take = (bust - waist) / 4;
      const b = { bBust: bwLine + share, fBust: chestLineO + share, si: take > 0 ? C.sideShapingShare * take : take }, atWaist = (base) => [base - b.si - cutBack, yW];
      // (its own side line too, not this top's: the number is the wearer's, whatever the cut asking for it)
      const block = armholesAt(yChest, 0, { ...b, SWb: atWaist(b.bBust), SWf: rot(atWaist(b.fBust)) });
      const A = Math.ceil(block.sewnCm / ARMHOLE.stepCm - 0.01) * ARMHOLE.stepCm; armholeStandardCm = A;
      const len = (y, w) => armholesAt(y, w).sewnCm;
      const solve = (f, lo, hi) => { for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (f(m)) hi = m; else lo = m; } return (lo + hi) / 2; };
      const deep = yChest + X.standardArmhole.dropCm, high = yChest - X.standardArmhole.raiseCm, full = X.standardArmhole.wideShare * sideGap / 2;
      if (len(yChest, 0) < A) { if (len(deep, 0) >= A) yArm = solve((y) => len(y, 0) >= A, yChest, deep); }
      else if (len(yChest, full) <= A) wide = solve((w) => len(yChest, w) <= A, 0, full);
      else if (len(high, full) <= A) { wide = full; yArm = solve((y) => len(y, full) >= A, high, yChest); }
    }
    const { UB, UF, Cf, UFblockO, backSideDir, sideDirF, outB, outF, armB, armF } = armholesAt(yArm, wide);
    if (!(Cf[0] < UFblockO[0] - 1)) return refuse('measurements', 'These measurements give a front narrower than the chest — check bust and the frame measurements.');

    // ---- waist darts, trued with the darts closed (as above) ----
    let backDart = null, backWaistPts, backWaistFinished;
    if (dartW > 0) {
      const xc = C.backDart.fromCB * bBust;
      const apex = [xc, Math.max(yArm + 1, yW - C.backDart.maxLengthCm)], target = SWb[0] - 2 * aB0;
      let aB = aB0, tw;
      for (let i = 0; i < 8; i++) {
        tw = trueWaist({ centre: [0, yW], sw: SWb, sideDir: backSideDir, L: [xc - aB, yW], R: [xc + aB, yW], apex });
        if (Math.abs(tw.foldedLen - target) < 1e-5) break;
        aB += (tw.foldedLen - target) / 2;
      }
      backDart = { apex, legs: tw.legs, cap: tw.cap };
      backWaistPts = tw.pts; backWaistFinished = tw.foldedLen;
    } else {
      // no back dart: the waist still leaves the side seam square and the CB square
      let tS = [-backSideDir[1], backSideDir[0]]; if (tS[0] > 0) tS = mul(tS, -1);
      const c = dist(SWb, [0, yW]);
      backWaistPts = sampleBezier(SWb, add(SWb, mul(tS, c / 3)), [c / 3, yW], [0, yW], 24);
      backWaistFinished = polyLen(backWaistPts);
    }
    const frontLegs = (aF) => {
      const L = [BP[0] - aF, yW], R = rot([BP[0] + aF, yW]);
      const bis = unit(add(unit(sub(L, BP)), unit(sub(R, BP))));
      return { L, R, apex: add(BP, mul(bis, C.frontDartPointBelowBustCm)) };
    };
    const fl0 = frontLegs(aF0), frontTarget = dist(SWf, fl0.R) + fl0.L[0];
    const splitOf = (f) => {
      const ang = Math.atan2(f.R[1] - BP[1], f.R[0] - BP[0]) - Math.atan2(f.L[1] - BP[1], f.L[0] - BP[0]);
      const closedSW = rotateAbout(SWf, BP, -ang);
      const P2 = add(f.L, mul(unit(sub(closedSW, f.L)), C.frontDartSplit.gapCm));
      const R1 = rotateAbout(f.L, BP, ang / 2), L2 = rotateAbout(P2, BP, ang / 2), R2 = rotateAbout(P2, BP, ang);
      const apexOf = (a, b, k) => add(BP, mul(unit(add(unit(sub(a, BP)), unit(sub(b, BP)))), k));
      return [{ L: f.L, R: R1, apex: apexOf(f.L, R1, C.frontDartPointBelowBustCm) }, { L: L2, R: R2, apex: apexOf(L2, R2, C.frontDartSplit.secondPointBelowBustCm) }];
    };
    let twF, fl, sp = null;
    const solveFront = (split) => {
      let aF = aF0; fl = fl0; sp = null;
      for (let i = 0; i < 8; i++) {
        fl = frontLegs(aF);
        if (split) { sp = splitOf(fl); twF = trueWaist2({ centre: [0, yW], sw: SWf, sideDir: sideDirF, darts: sp }); } else twF = trueWaist({ centre: [0, yW], sw: SWf, sideDir: sideDirF, L: fl.L, R: fl.R, apex: fl.apex });
        if (Math.abs(twF.foldedLen - frontTarget) < 1e-5) break;
        aF += (twF.foldedLen - frontTarget) / 2;
      }
    };
    let frontDarts = [];
    if (dartW > 0 || fl0.L[0] !== fl0.R[0]) {
      solveFront(false);
      const one = { w: dist(twF.legs[0], twF.legs[1]), len: dist(fl.apex, twF.legs[0]) };
      const split = one.w > C.wideFrontDartCm || 2 * Math.asin(Math.min(1, one.w / 2 / one.len)) * (180 / Math.PI) > C.wideFrontDartDeg;
      if (split) solveFront(true);
      frontDarts = split ? twF.darts.map((t, k) => ({ apex: sp[k].apex, legs: t.legs, cap: t.cap })) : [{ apex: fl.apex, legs: twF.legs, cap: twF.cap }];
    }
    const frontWaistPts = twF.pts, frontWaistFinished = twF.foldedLen;
    const sideAbove = dist(UB, SWb);
    if (Math.abs(sideAbove - dist(UF, SWf)) > 1e-6) throw new Error('side seams do not match');

    // ---- the lacing stays 6 cm long or more (crops) ----
    const need = { left: Math.max(0, X.minLacingCm - (sideAbove + Dbase(90))), right: Math.max(0, X.minLacingCm - (sideAbove + Dbase(270))) };
    if (need.left > 0 || need.right > 0) warnings.push(`The hem is lowered at the side${need.left > 0 && need.right > 0 ? 's' : ''} so the side lacing stays at least ${X.minLacingCm} cm long.`);
    const Dfun = (th) => { const s = Math.sin(th * Math.PI / 180); return Dbase(th) + (s > 0 ? need.left : need.right) * s * s; };

    // ---- per-piece panels: the trued waist split at the dart caps, centre → side ----
    const panelsOf = (pts, darts) => {
      const cs = pts.slice().reverse(), out = [[]];
      for (const p of cs) {
        if (darts.some((d) => d.cap === p)) { out.push([]); continue; }
        out[out.length - 1].push(p);
      }
      return out;
    };
    const P = {
      back: { darts: backDart ? [backDart] : [], waistPts: backWaistPts, U: UB, SW: SWb, finWaist: backWaistFinished, base: [0, 1], out: [1, 0], Ld: X.lowerDart.back, arm: armB },
      front: { darts: frontDarts, waistPts: frontWaistPts, U: UF, SW: SWf, finWaist: frontWaistFinished, base: rot([0, 1]).map((v, i) => v - rot([0, 0])[i]), out: rot([1, 0]).map((v, i) => v - rot([0, 0])[i]), Ld: X.lowerDart.front, arm: armF },
    };
    for (const k of ['back', 'front']) {
      const q = P[k];
      q.panels = panelsOf(q.waistPts, q.darts);
      q.panelLen = q.panels.map((pp) => polyLen(pp));
      q.total = q.panelLen.reduce((a, b) => a + b, 0);
      q.base = unit(q.base); q.out = unit(q.out);
      q.sideDir = unit(sub(q.SW, q.U));
    }

    // ---- the hem of one half: drawn from the trued waist along each panel ----
    // theta(u): 0 = CF, 90 = wearer's left, 180 = CB; u = 0 at the centre, 1 at the side (finished length).
    const hemHalf = (kind, body) => {
      const q = P[kind], sign = Math.sign(SIDE_THETA[kind][body]);
      const thetaOf = (u) => (kind === 'front' ? 0 : 180) + 90 * u * sign;
      const Dk = []; // D at each dart
      let acc = 0;
      for (let k = 0; k < q.darts.length; k++) { acc += q.panelLen[k]; Dk.push(Dfun(thetaOf(acc / q.total))); }
      // sample D across the hem to know how deep it goes
      const Ds = Array.from({ length: 41 }, (_, i) => Dfun(thetaOf(i / 40)));
      const maxD = Math.max(...Ds), Dside = Dfun(thetaOf(1));
      const below = maxD > 0.3;
      // darts: upper part (apex above the waist), lower part (double-ended, below the waist)
      const ld = Math.max(X.lowerDart.minCm, Math.min(q.Ld, hipDepth - X.lowerDart.aboveHipCm));
      const darts = q.darts.map((d, k) => {
        const [L, R] = d.legs, M = lerp(L, R, 0.5);
        const axisDown = unit(sub(M, d.apex)), hU0 = M[1] - d.apex[1];
        const D = Dk[k];
        const hU = D < 0 && -D > hU0 - X.dartGoneCm ? Math.max(hU0, -D) : hU0;
        // below the waist: a double-ended dart closing 2.5 cm or more above the hem; a hem only a little
        // below the waist simply carries the dart's legs on to it
        const Ld = D >= X.lowerDart.minCm ? Math.min(ld, D - X.lowerDart.clearCm) : 0;
        const apexU = add(M, mul(axisDown, -hU * (dist(M, d.apex) / hU0)));
        // the lower half points straight down the body: square to the dart's mouth, so its legs are equal
        let lowAxis = unit([-(R[1] - L[1]), R[0] - L[0]]);
        if (lowAxis[1] < 0) lowAxis = mul(lowAxis, -1);
        const apexL = Ld ? add(M, mul(lowAxis, Ld)) : null;
        return { L, R, M, apex: d.apex, apexU, apexL, axisDown, lowAxis, hU, Ld, D, intake: dist(L, R) };
      });
      const legPt = (dd, P0, D) => {
        if (D < 0) { const f = -D / dd.hU; return f < 1 ? lerp(P0, dd.apexU, f) : add(dd.apexU, mul(dd.axisDown, -(-D - dd.hU))); }
        if (dd.apexL) { const f = D / dd.Ld; return f < 1 ? lerp(P0, dd.apexL, f) : add(dd.apexL, mul(dd.lowAxis, D - dd.Ld)); }
        return add(P0, mul(sub(P0, dd.apexU), D / dd.hU)); // the leg run on straight
      };
      // the side below the waist: the hip line in the piece's own body frame (lengths match front and back:
      // the hem is placed at the same arc length on each)
      // a double-ended dart closes towards its lower point; a dart whose legs run on to the hem widens
      const intakeAt = (d) => darts.reduce((a, dd) => a + (dd.apexL ? (d < dd.Ld ? dd.intake * (1 - d / dd.Ld) : 0) : dd.intake * (1 + d / dd.hU)), 0);
      const intake0 = darts.reduce((a, dd) => a + dd.intake, 0);
      const finQ = (d) => {
        const ft = hipCurve(d / hipDepth);
        const girth = dg.waist + (hipDraft - dg.waist) * ft + fitE.waistCm + (fitE.hipCm - fitE.waistCm) * ft;
        const base = q.finWaist + Math.max(0, (girth - waistF) / 4);
        return base * (1 + (extFlare - 1) * Math.min(1, d / Math.max(1, maxD)));
      };
      const ext = [q.SW];
      // the laced edge turns from its line above the waist into the hip line over the first 3 cm (no corner)
      if (below) for (let d = 0.5; d <= maxD + 1.01; d += 0.5) {
        // never in from the waist line: where the darts close faster than the hip grows, the extra is ease
        const hipPt = add(add(q.SW, mul(q.base, d)), mul(q.out, Math.max(0, (finQ(d) - q.finWaist) - (intake0 - intakeAt(d)))));
        const w = Math.min(1, d / 3), sm = w * w * (3 - 2 * w);
        ext.push(lerp(add(q.SW, mul(q.sideDir, d)), hipPt, sm));
      }
      const sidePt = (D) => (D < 0 ? add(q.SW, mul(q.sideDir, D)) : pointAlong(ext, D));
      // the hem's slope (cm down per cm along the finished hem) at u, on the average front-and-back quarter
      const totalAvg = (P.front.total + P.back.total) / 2;
      const slopeAt = (u) => { const th = thetaOf(u), e = 0.5; return ((Dfun(th + e) - Dfun(th - e)) / (2 * e)) * (90 * sign) / totalAvg; };
      // panels: each point moves along a blend of its two boundaries' paths
      const hem = [];
      let accU = 0;
      const crossings = [];
      for (let k = 0; k < q.panels.length; k++) {
        const pp = q.panels[k], plen = q.panelLen[k];
        const bl = k === 0 ? (D) => [0, yW + D] : (D) => legPt(darts[k - 1], darts[k - 1].R, D);
        const br = k === q.panels.length - 1 ? (D) => sidePt(D) : (D) => legPt(darts[k], darts[k].L, D);
        const b0l = bl(0), b0r = br(0);
        let a2 = 0;
        const pts = pp.map((W, i) => {
          if (i) a2 += dist(pp[i - 1], W);
          const t = plen ? a2 / plen : 0;
          const D = Dfun(thetaOf((accU + a2) / q.total));
          if (i === 0) return bl(D);
          if (i === pp.length - 1) return br(D);
          return add(W, lerp(sub(bl(D), b0l), sub(br(D), b0r), t));
        });
        accU += plen;
        if (k > 0) crossings.push({ k: k - 1, at: hem.length });
        // true the ends: square to the centre and to the side, tilted only by the hem's own slope there
        // (the same slope on the front and the back, so the two meet across the side seam in one line)
        if (k === 0) trueStart(pts, add([1, 0], [0, slopeAt(0)]), Math.min(3, 0.4 * plen));
        if (k === q.panels.length - 1) {
          const sd = unit(sub(sidePt(Dside), sidePt(Dside - 0.4)));
          const outN = [sd[1], -sd[0]][0] > 0 ? [sd[1], -sd[0]] : [-sd[1], sd[0]];
          trueStart(pts.reverse(), mul(unit(add(outN, mul(sd, slopeAt(1)))), -1), Math.min(4, 0.4 * plen)); pts.reverse();
        }
        hem.push(...pts);
      }
      // dart crossings: equal legs, a cap; or a whole (diamond) dart inside; or none
      const out = [], pieceDarts = [];
      const brk = new Set(crossings.map((c) => c.at));
      for (let i = 0; i < hem.length; i++) {
        if (brk.has(i)) {
          const c = crossings.find((x) => x.at === i), dd = darts[c.k];
          const QL = hem[i - 1], QR = hem[i];
          const D = dd.D;
          const upperCross = D < 0 ? -D < dd.hU - 1e-6 : !dd.apexL;
          const lowerCross = false;
          if (upperCross) {
            const apex = dd.apexU;
            const cp = capOf(QL, hem[i - 2] || sub(QL, [1, 0]), QR, hem[i + 1] || add(QR, [1, 0]), apex);
            out.push(cp);
            pieceDarts.push({ apex, legs: [QL, QR], cap: cp, edge: 'hem', lengthCm: dist(apex, QL), intakeCm: dist(QL, QR) });
          }
          if (D >= 0 && dd.apexL) pieceDarts.push({ apex: dd.apexU, legs: [dd.L, dd.R], edge: 'inside', lengthCm: dist(dd.apexU, dd.L), intakeCm: dd.intake });
          if (dd.apexL && D >= dd.Ld - 1e-6) pieceDarts.push({ apex: dd.apexL, legs: [dd.L, dd.R], edge: 'inside', lengthCm: dist(dd.apexL, dd.L), intakeCm: dd.intake });
          if (!upperCross && !lowerCross) {
            out.pop(); // the hem passes the dart's point (or within dartGoneCm of it): one point, no dart on the hem
            if (dist(QL, QR) > 0.05) { out.push(lerp(QL, QR, 0.5)); continue; }
          }
        }
        out.push(hem[i]);
      }
      const side = Dside < 0.05 ? [q.U, sidePt(Dside)] : [q.U, ...upTo(ext, Dside)];
      return { hem: out, side, darts: pieceDarts, Dside, Dcentre: Dfun(thetaOf(0)), maxD, ext, theta: thetaOf, finished: q.total };
    };

    // ---- necks ----
    const REF = X.refNeckWidthCm;
    let widen = Math.max(0, ds.neck.widthCm - REF);
    const maxWiden = shoulder + shoulderAdj - C.minShoulderSeamCm;
    if (widen > maxWiden) { warnings.push(`The neck is held ${fmt(widen - maxWiden)} cm narrower than asked so the shoulder seam keeps ${C.minShoulderSeamCm} cm.`); widen = Math.max(0, maxWiden); }
    const cfDepthFor = (w) => {
      const npf = add(NPf0, mul(sF, w));
      return neckStyle === 'boat' ? npf[1] + Math.max(1, ds.neck.depthCm) + 0.015 * (B - 88) : -rise + C.frontNeckDepth(F.neck) + ds.neck.depthCm;
    };
    const keyhole = neckStyle === 'keyhole';
    const minHemCF = yW + Math.min(Dfun(0), Dfun(180) + 99) - X.minCfBelowNeckCm;
    const neckFor = (w, kind, drop) => {
      const NPb = add(NPb0, mul(sB, w)), NPf = add(NPf0, mul(sF, w));
      let cfY = cfDepthFor(w);
      const cbY = Math.min(neckD + ds.neck.backDepthCm, yW + Dfun(180) - X.minCfBelowNeckCm);
      if (cfY > minHemCF) cfY = minHemCF;
      const intoF = [-sF[1], sF[0]];
      let pts;
      if (kind === 'back') pts = neckline(neckStyle === 'square' ? 'square' : 'round', neckStyle === 'square' ? 'back' : null, [0, cbY], NPb, sB, { cornerCm: 1.2, blendCm: 3 });
      else if (neckStyle === 'square') pts = neckline('square', 'front', [0, cfY], NPf, sF, { cornerCm: 1.2, blendCm: 3 });
      else if (neckStyle === 'v' || neckStyle === 'plunge') pts = neckline('v', 'front', [0, cfY], NPf, sF, { bowCm: 0.4 });
      else if (neckStyle === 'sweetheart') pts = sweetheart([0, cfY], NPf, intoF);
      else pts = neckline('round', 'front', [0, cfY], NPf, sF, {});
      const c0 = pts[0], c1 = pts[pts.length - 1], dch = unit(sub(c1, c0)), nIn = [dch[1], -dch[0]];
      if (ds.neck.curve && neckStyle !== 'square') pts = bulge(pts, ds.neck.curve * X.curveShare * dist(c0, c1), () => nIn);
      if (ds.neck.curve && neckStyle === 'square') {
        // square: the curve bows the level edge across the CF
        // (the level run from the CF to the corner, resampled, rises or dips; it stays square to the CF)
        const run = Math.max(1, pts[1][0]);
        const level = Array.from({ length: 13 }, (_, i) => { const x = (run * i) / 12; return [x, c0[1] - ds.neck.curve * X.curveShare * run * Math.cos((Math.PI / 2) * (x / run)) ** 2]; });
        pts = [...level, ...pts.slice(2)];
      }
      if (drop > 0) pts = bulge(pts, drop, () => [0, 1]);
      return { pts, NP: kind === 'back' ? NPb : NPf, centre: pts[0] };
    };
    // the neckline passes over the head: at least neck + 1 cm (the zip opens it to get in)
    const needNeck = F.neck + C.necklines.minNeckEaseCm;
    for (let i = 0; i < 30 && !oneShoulder; i++) {
      const L = 2 * (polyLen(neckFor(widen, 'back', 0).pts) + polyLen(neckFor(widen, 'front', 0).pts));
      if (L >= needNeck - 1e-6 || widen >= maxWiden) break;
      widen = Math.min(maxWiden, widen + 0.25);
    }

    // ---- which sides carry what ----
    const sideMode = (body) => (body === bare ? 'bare' : shoulderStyle === 'none' ? 'none' : shoulderStyle);
    const sides = asymPiece ? ['left', 'right'] : ['left'];
    const drawnBody = { front: 'left', back: 'right' };
    const otherSide = (s) => (s === 'left' ? 'right' : 'left');

    // ---- one-shoulder top edge (whole-piece coordinates, the drawn half on +x) ----
    const oneTop = {};
    if (oneShoulder) {
      for (const kind of ['front', 'back']) {
        const q = P[kind], drawnIsBare = drawnBody[kind] === bare;
        const NPc = kind === 'front' ? add(NPf0, mul(sF, widen)) : add(NPb0, mul(sB, widen));
        const sDir = kind === 'front' ? sF : sB;
        const into = [-sDir[1], sDir[0]];
        const N0 = q.arm.notch, lc = q.arm.lowerCut;
        const tN = unit(sub(lc[0], lc[1])); // continuing up from the lower armhole
        const P0 = drawnIsBare ? mirrorPt(NPc) : NPc, P3 = drawnIsBare ? N0 : mirrorPt(N0);
        const t3 = drawnIsBare ? tN : [-tN[0], tN[1]];
        const ch = dist(P0, P3);
        let pts = sampleBezier(P0, add(P0, mul(drawnIsBare ? [-into[0], into[1]] : into, 0.3 * ch)), sub(P3, mul(t3, -0.35 * ch)), P3, 48);
        // keep it clear above the bust on the bare side
        if (kind === 'front') {
          const bpx = drawnIsBare ? BP[0] : -BP[0];
          let yAt = null;
          for (let i = 1; i < pts.length; i++) if ((pts[i - 1][0] - bpx) * (pts[i][0] - bpx) <= 0) yAt = pts[i][1];
          if (yAt !== null && yAt > yB - X.oneShoulderBustClearCm) warnings.push('The one-shoulder edge passes close above the bust: check it on a toile.');
        }
        // split at the centre
        let iC = 1;
        while (iC < pts.length && Math.sign(pts[iC][0]) === Math.sign(pts[0][0])) iC++;
        const a = pts[iC - 1], b = pts[iC], f = a[0] / (a[0] - b[0]);
        const Cp = [0, a[1] + (b[1] - a[1]) * f];
        const covered = [Cp, ...pts.slice(0, iC).reverse()]; // centre → covered neck point
        const bareSeg = [Cp, ...pts.slice(iC)];               // centre → bare notch
        const toDrawn = (seg) => (seg[seg.length - 1][0] < 0 ? mirrorPts(seg) : seg);
        oneTop[kind] = { covered: toDrawn(covered), bare: toDrawn(bareSeg), centre: Cp };
      }
    }

    // ---- one half of a piece, in drawn coordinates (centre at x = 0, side to +x) ----
    const halfOf = (kind, body) => {
      const q = P[kind], mode = sideMode(body), h = hemHalf(kind, body), arm = q.arm;
      const sDir = kind === 'front' ? sF : sB;
      const NPw = kind === 'front' ? add(NPf0, mul(sF, widen)) : add(NPb0, mul(sB, widen));
      const SP = kind === 'front' ? SPf : SPb;
      const fold = (kind === 'back') === (closure === 'cf-zip');
      const edges = [];
      let topCentre, neckPts = null;
      if (oneShoulder) {
        const t = oneTop[kind];
        if (mode === 'bare') {
          edges.push({ name: 'top', pts: t.bare }, { name: 'armhole-lower', pts: arm.lowerCut });
        } else {
          edges.push({ name: 'top', pts: t.covered }, { name: 'shoulder', pts: [NPw, SP] });
        }
        topCentre = t.centre;
      } else {
        const nk = neckFor(widen, kind, kind === 'front' && body === asymSide ? ds.asym.neckDropCm : 0);
        neckPts = nk.pts; topCentre = nk.centre;
        edges.push({ name: 'neck', pts: nk.pts }, { name: 'shoulder', pts: [nk.NP, SP] });
      }
      if (mode !== 'bare') {
        if (mode === 'none') edges.push({ name: 'armhole', pts: [...arm.upper, ...arm.lowerCut.slice(1)] });
        else edges.push({ name: 'armhole-upper', pts: arm.upper }, { name: 'armhole-lower', pts: arm.lowerCut });
      }
      edges.push({ name: 'side', pts: h.side }, { name: 'hem', pts: h.hem.slice().reverse() });
      // centre: zip or fold, with a keyhole on the front
      const cBot = [0, yW + h.Dcentre];
      let khPts = null;
      if (keyhole && kind === 'front' && !oneShoulder) {
        const kh = X.keyhole.baseCm + ds.neck.depthCm, hw = X.keyhole.halfWidthCm;
        const top = topCentre, kBot = [0, Math.min(top[1] + kh, cBot[1] - 3)];
        const widest = [hw, top[1] + 0.45 * (kBot[1] - top[1])];
        khPts = [...sampleBezier(kBot, [0.55 * hw, kBot[1]], [hw, widest[1] + 0.35 * (kBot[1] - widest[1])], widest, 10),
          ...sampleBezier(widest, [hw, widest[1] - 0.5 * (widest[1] - top[1])], [0.35, top[1] + 0.1], top, 10).slice(1)];
        edges.push({ name: 'centre', pts: [cBot, kBot] }, { name: 'keyhole', pts: khPts });
      } else edges.push({ name: 'centre', pts: [cBot, topCentre] });
      const allow = (e) => (e.name === 'centre' && fold ? 0 : SA);
      for (const e of edges) e.allowance = allow(e);
      const inside = [Math.max(4, 0.3 * q.SW[0]), (yArm + yW) / 2];
      const eyelets = eyeletsAlongPoly(h.side, add(lerp(h.side[0], h.side[h.side.length - 1], 0.5), mul(kind === 'front' ? outF : outB, -3)), LC);
      return { kind, body, mode, edges, hem: h, fold, topCentre, cBot, neckPts, khPts, eyelets, inside, SP, NPw, arm, sDir };
    };

    // ---- assemble pieces ----
    const pieces = [];
    const halfPieces = { front: {}, back: {} };
    for (const kind of ['front', 'back']) for (const body of sides.length > 1 ? ['left', 'right'] : [drawnBody[kind]]) halfPieces[kind][body] = halfOf(kind, body);
    const sideWords = { left: 'left', right: 'right' };
    const zipCentre = (kind) => (kind === 'front') === (closure === 'cf-zip');
    const guidesFor = (hp, mirror) => {
      const g = [];
      const M = (pts) => (mirror ? mirrorPts(pts) : pts);
      const sd = hp.edges.find((e) => e.name === 'side').pts;
      const inward = mul(hp.kind === 'front' ? outF : outB, -LC.stripCm);
      g.push({ kind: 'eyelet-strip', label: 'Interface 3 cm eyelet strip', points: M(sd.map((p) => add(p, inward))) });
      if (oneShoulder && hp.mode === 'bare') {
        const top = hp.edges.find((e) => e.name === 'top').pts;
        g.push({ kind: 'boning', label: 'Boning channel', points: M(top.map((p) => add(p, [0, X.boningInsetCm]))) });
      }
      return g;
    };
    const titleOf = { front: 'FRONT', back: 'BACK' };
    const describeNeck = oneShoulder ? 'one shoulder' : `${{ crew: 'Crew', square: 'Square', boat: 'Boat', high: 'High', v: 'V', sweetheart: 'Sweetheart', plunge: 'Plunging', keyhole: 'Keyhole', funnel: 'Funnel', stand: 'Stand-collar' }[neckStyle] || 'Round'} neck`;
    const makeFrom = ({ id, name, kind, halves, single, onFold, copies }) => {
      // halves: [{hp, mirror}] — one half, or two joined at the centre (drawn on +x, mirrored on −x)
      const edges = [], darts = [], eyelets = [], guides = [], notches = [];
      if (halves.length === 1) {
        const { hp, mirror } = halves[0];
        const list = mirror ? hp.edges.slice().reverse().map((e) => ({ ...e, pts: mirrorPts(e.pts).reverse() })) : hp.edges;
        edges.push(...list);
        const M = (p) => (mirror ? mirrorPt(p) : p);
        darts.push(...hp.hem.darts.map((d) => ({ ...d, apex: M(d.apex), legs: (mirror ? [d.legs[1], d.legs[0]] : d.legs).map(M), ...(d.cap ? { cap: M(d.cap) } : {}) })));
        eyelets.push(...hp.eyelets.map(M));
        guides.push(...guidesFor(hp, mirror));
        if (hp.mode !== 'none' && hp.mode !== 'bare') notches.push(M(hp.arm.notch), M(hp.SP));
        notches.push(M(hp.edges.find((e) => e.name === 'side').pts[0]));
        const c = hp.edges.find((e) => e.name === 'centre').pts;
        if (onFold) guides.push({ kind: 'fold', label: `${kind === 'front' ? 'CF' : 'CB'} fold`, from: M(c[0]), to: M(c[1]) });
        else guides.push({ kind: 'zip', label: `${kind === 'front' ? 'CF' : 'CB'} zip`, points: [M(c[1]), M(c[0])] });
      } else {
        const [A, Bm] = halves; // A drawn on +x, Bm mirrored on −x
        const sfx = (hp) => `-${hp.body}`;
        const ae = A.hp.edges.filter((e) => e.name !== 'centre' && e.name !== 'keyhole').map((e) => ({ ...e, name: e.name + sfx(A.hp) }));
        const be = Bm.hp.edges.filter((e) => e.name !== 'centre' && e.name !== 'keyhole').slice().reverse().map((e) => ({ ...e, name: e.name + sfx(Bm.hp), pts: mirrorPts(e.pts).reverse() }));
        edges.push(...ae, ...be);
        for (const { hp, mirror } of halves) {
          const M = (p) => (mirror ? mirrorPt(p) : p);
          darts.push(...hp.hem.darts.map((d) => ({ ...d, apex: M(d.apex), legs: (mirror ? [d.legs[1], d.legs[0]] : d.legs).map(M), ...(d.cap ? { cap: M(d.cap) } : {}) })));
          eyelets.push(...hp.eyelets.map(M));
          guides.push(...guidesFor(hp, mirror));
          if (hp.mode !== 'none' && hp.mode !== 'bare') notches.push(M(hp.arm.notch), M(hp.SP));
        }
        guides.push({ kind: 'centre', label: kind === 'front' ? 'CF' : 'CB', points: [[0, A.hp.topCentre[1] + 0.5], [0, A.hp.cBot[1] - 0.5]] });
      }
      // check the outline closes
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i], nx = edges[(i + 1) % edges.length];
        if (dist(e.pts[e.pts.length - 1], nx.pts[0]) > 1e-6) throw new Error(`${id}: edge ${e.name} does not meet ${nx.name}`);
      }
      const outline = edges.flatMap((e) => e.pts.slice(0, -1));
      const cutWords = single ? SINGLE_CUT_TEXT : onFold ? 'Cut 1 on fold in each fabric' : 'Cut 2 in each fabric (a pair)';
      const at = labelAnchor(outline, 3);
      const ys = outline.map((p) => p[1]), yTop = Math.min(...ys), yBot = Math.max(...ys);
      const gx = halves.length === 1 ? (halves[0].mirror ? -1 : 1) * Math.max(3, 0.55 * Math.abs(halves[0].hp.inside[0])) : 0.35 * P[kind].SW[0];
      return buildPiece({
        id, name, cut: cutWords, copies, onFold, cutSingle: single, edges, darts,
        grainline: { from: [gx, yTop + 0.25 * (yBot - yTop)], to: [gx, yTop + 0.8 * (yBot - yTop)] },
        notches, guides, eyelets,
        markers: kind === 'front' ? (halves.length === 1 ? [{ kind: 'bust-point', at: halves[0].mirror ? mirrorPt(BP) : BP, label: 'Bust point' }] : [{ kind: 'bust-point', at: BP, label: 'Bust point' }, { kind: 'bust-point', at: mirrorPt(BP), label: 'Bust point' }]) : [],
        labels: blockLabels(at, name.toUpperCase(), [cutWords, `${bandTxt} · ${describeNeck}`]),
      });
    };
    for (const kind of ['front', 'back']) {
      const hp = halfPieces[kind];
      const zip = zipCentre(kind);
      if (!asymPiece) {
        pieces.push(makeFrom({ id: kind, name: kind === 'front' ? 'Front' : 'Back', kind, halves: [{ hp: hp[drawnBody[kind]], mirror: false }], single: false, onFold: !zip, copies: zip ? 2 : 1 }));
      } else if (zip) {
        for (const body of ['left', 'right']) pieces.push(makeFrom({ id: `${kind}-${body}`, name: `${kind === 'front' ? 'Front' : 'Back'} ${body}`, kind, halves: [{ hp: hp[body], mirror: body !== drawnBody[kind] }], single: true, onFold: false, copies: 1 }));
      } else {
        const d = drawnBody[kind];
        pieces.push(makeFrom({ id: kind, name: kind === 'front' ? 'Front' : 'Back', kind, halves: [{ hp: hp[d], mirror: false }, { hp: hp[otherSide(d)], mirror: true }], single: true, onFold: false, copies: 1 }));
      }
    }

    // ---- caps (cap, set, flat) on the covered sides ----
    const bodySides = ['left', 'right'];
    const capSides = bodySides.filter((b) => ['cap', 'set', 'flat'].includes(sideMode(b)));
    let capInfo = null;
    if (capSides.length) {
      // the sleeve of such a top has a full head of its own, set in all round, whatever line its shoulder draws
      // (an oversized flat shoulder too: its own bigger armhole, but closed all round like the rest)
      const mode = inp.detachable === true && shoulderStyle === 'flat' ? 'set' : shoulderStyle;
      const single = capSides.length === 1;
      const lowerB = mode === 'set' ? armB.lowerCutLen : armB.lowerLen, lowerF = mode === 'set' ? armF.lowerCutLen : armF.lowerLen;
      const cap = draftCap({ J, jl, backLower: lowerB, backUpper: armB.upperLen, frontUpper: armF.upperLen, frontLower: lowerF, C, SA, r, mode, ease: X.set.crownEaseCm, cutSingle: single, sideWord: single ? capSides[0] : '' });
      if (!cap.ok) return cap;
      if (mode === 'cap' && single) {
        Object.assign(cap.piece, { id: `cap-sleeve-${capSides[0]}`, name: `Cap sleeve (${capSides[0]})`, cut: SINGLE_CUT_TEXT, copies: 1, cutSingle: true });
        cap.piece.labels = cap.piece.labels.map((l) => (l.text === 'Cut 2 in each fabric (a pair)' ? { ...l, text: SINGLE_CUT_TEXT } : l));
        tidyLabels(cap.piece);
      }
      warnings.push(...cap.warnings);
      pieces.push(cap.piece);
      capInfo = { ...cap, mode, sides: capSides, armhole: mode === 'set' ? armB.upperLen + armB.lowerCutLen + armF.upperLen + armF.lowerCutLen : armB.upperLen + armF.upperLen };
    }
    // ---- armlets on the bare sides ----
    const bareSides = bodySides.filter((b) => ['none', 'bare'].includes(sideMode(b)));
    const armletSides = ds.shoulder.armlets ? bareSides : [];
    if (ds.shoulder.armlets && !armletSides.length) warnings.push('Armlets go on a bare shoulder; this bodice has a sleeve join on both sides, so they are left off.');
    if (armletSides.length) pieces.push(...armletPieces({ J, jl, SA, single: armletSides.length === 1, sideWord: armletSides.length === 1 ? armletSides[0] : '', strapCm: oneShoulder ? X.armlet.bareStrapCm : X.armlet.strapCm, bandTxt }));

    // ---- underlays (one per side; left and right differ on an asymmetric bodice) ----
    const sideLens = {};
    for (const b of bodySides) {
      const hp = halfPieces.back[b] || halfPieces.back[drawnBody.back];
      sideLens[b] = polyLen(hp.edges.find((e) => e.name === 'side').pts);
    }
    const underlayFor = (len, sideWord, single) => {
      const w = LC.underlayBeyondCm, cut = single ? SINGLE_CUT_TEXT : 'Cut 2 in each fabric';
      return buildPiece({
        id: `underlay${sideWord ? `-${sideWord}` : ''}`, name: `Lacing underlay${sideWord ? ` (${sideWord})` : ''}`, cut, copies: single ? 1 : 2, onFold: false, cutSingle: single,
        edges: [
          { name: 'top', pts: [[0, 0], [w, 0]], allowance: SA },
          { name: 'free-edge', pts: [[w, 0], [w, len]], allowance: SA },
          { name: 'bottom', pts: [[w, len], [0, len]], allowance: SA },
          { name: 'caught-edge', pts: [[0, len], [0, 0]], allowance: SA },
        ],
        grainline: { from: [w - 1.2, 3], to: [w - 1.2, len - 3] },
        notches: [[0, 0], [0, len]],
        labels: [
          { text: `UNDERLAY${sideWord ? ` ${sideWord.toUpperCase()}` : ''}`, at: [3, 2], size: 'title', rotate: 90 },
          { text: cut, at: [4.4, 2], rotate: 90, size: 'small' },
          { text: `${fmt(w)} × ${fmt(len)} cm finished`, at: [5.4, 2], rotate: 90, size: 'small' },
        ],
      });
    };
    if (asymPiece && Math.abs(sideLens.left - sideLens.right) > 0.05) { pieces.push(underlayFor(sideLens.left, 'left', true), underlayFor(sideLens.right, 'right', true)); }
    else pieces.push(underlayFor(sideLens.left, '', false));

    // ---- collar ----
    let collar = null;
    if (['funnel', 'stand'].includes(neckStyle)) {
      if (!oneShoulder) {
        const halfNeck = (b) => polyLen((halfPieces.front[b] || halfPieces.front.left).neckPts) + polyLen((halfPieces.back[b] || halfPieces.back.right).neckPts);
        const Lb = asymPiece ? (halfNeck('left') + halfNeck('right')) / 2 : halfNeck('left');
        const ratio = neckStyle === 'funnel' ? X.collar.funnelTop : Math.min(1, Math.max(X.collar.standTop, (F.neck + X.collar.minTopEaseCm) / (2 * Lb)));
        collar = collarPiece({ Lb, Lt: Lb * ratio, h: ds.neck.heightCm, SA, foldAt: closure === 'cf-zip' ? 'CB' : 'CF', bandTxt, style: neckStyle });
        pieces.push(collar);
        if (asymPiece && Math.abs(halfNeck('left') - halfNeck('right')) > 0.3) warnings.push('The collar is drafted on the average of the two neck halves; ease it onto the lower side.');
      }
    }
    // a one-shoulder top has a diagonal top edge, not a neck: any neck asked for is not drafted
    if (oneShoulder && JSON.stringify(ds.neck) !== JSON.stringify(resolveCut('bodice', {}).neck)) pending.push('neck');

    // ---- joins ----
    const joinCount = capSides.length + armletSides.length;
    const joins = joinCount ? [{ join: 'sleeve', side: 'provides', circumferenceCm: J, zipLengthCm: J, count: joinCount }] : [];

    // ---- measurements of the result ----
    const hb = halfPieces.back[drawnBody.back], hf = halfPieces.front[drawnBody.front];
    const backBustClosed = sideX(bBust, yB) - cutBack;
    const frontBustClosed = BP[0] + dist(BP, rot([sideX(fBust, yB) - cutBack, yB]));
    const bustClosed = 2 * (backBustClosed + frontBustClosed);
    const takeIn = 2 * gap;
    const hemLen = (hp) => polyLen(hp.hem.hem) - hp.hem.darts.filter((d) => d.edge === 'hem').reduce((a, d) => a + dist(d.legs[0], d.cap) + dist(d.cap, d.legs[1]), 0);
    const hemFinished = bodySides.reduce((a, b) => a + hemLen(halfPieces.back[b] || hb) + hemLen(halfPieces.front[b] || hf), 0);
    const lengthsCm = { cf: r1(hf.hem.Dcentre), cb: r1(hb.hem.Dcentre), left: r1(Dfun(90)), right: r1(Dfun(270)) };
    const necklineLen = oneShoulder ? null : bodySides.reduce((a, b) => a + polyLen((halfPieces.back[b] || hb).neckPts) + polyLen((halfPieces.front[b] || hf).neckPts), 0);
    if (necklineLen !== null && necklineLen < F.neck + C.necklines.minNeckEaseCm - 1e-6) warnings.push(`The neckline (${fmt(necklineLen)} cm) is less than ${C.necklines.minNeckEaseCm} cm bigger than the neck (${fmt(F.neck)} cm): it will feel tight.`);
    // (a keyhole is open above the zip: the zip starts at its foot)
    const cfZip = hf.cBot[1] - (hf.khPts ? hf.khPts[0][1] : hf.topCentre[1]) + (collar && closure === 'cf-zip' ? ds.neck.heightCm : 0);
    const maxDepth = Math.max(...bodySides.map((b) => Math.max((halfPieces.back[b] || hb).hem.maxD, (halfPieces.front[b] || hf).hem.maxD)));
    const hipLine = maxDepth >= hipDepth - 2;
    if (maxDepth > 0.3) {
      // the hem passes over the hip and seat?
      const bodyHere = dg.waist + (hipDraft - dg.waist) * hipCurve(maxDepth / hipDepth);
      if (hipLine && hemFinished + takeIn < bodyHere) warnings.push('The hem is smaller than the hip it must pass over: choose a looser fit.');
    }

    // ---- notes ----
    const fitWords = { bodycon: 'bodycon', fitted: 'fitted', relaxed: 'relaxed', oversized: 'oversized' }[ds.body.fit];
    notes.push(
      `Close-fitting bodice block (Aldrich), drafted ${fitWords}: bust ${fmt(dg.bust)} + ${fitE.bustCm} cm ease = ${fmt(bustF)} cm${fitE.boxiness ? `, the waist suppression cut by ${fmt(fitE.boxiness * 100, 0)}% for a boxier line` : ''}${fitE.armholeDropCm ? `, the armhole dropped ${fitE.armholeDropCm} cm and the shoulder run on ${X.oversizedShoulderCm} cm` : ''}. Drafted at ${r.mode === 'band' ? `the top of band ${r.bandId}` : 'your made-to-measure girths (measurement + 5 cm)'}.`,
      `Hem: ${lengthCm >= 0 ? `${fmt(lengthCm)} cm below` : `${fmt(-lengthCm)} cm above`} the waist${ds.hem.shape !== 'level' ? `, ${ds.hem.shape} (CF ${fmt(lengthsCm.cf)} cm, CB ${fmt(lengthsCm.cb)} cm, sides ${fmt(lengthsCm.left)} and ${fmt(lengthsCm.right)} cm from the waist; positive is below)` : ''}${asymSide !== 'none' && ds.asym.hemCm ? `; the ${asymSide} side ${fmt(ds.asym.hemCm)} cm lower, a diagonal hem` : ''}. The pattern and the 3D share one hem function.`,
    );
    if (Math.abs(flare - 1) > 1e-9) notes.push(`Flare ${fmt(flare, 2)}: the hem is ${flare > 1 ? 'wider' : 'narrower'} than the fitted width at the hem line, taken at the side seams and the darts.`);
    if (maxDepth > 0.3) notes.push(`Below the waist the waist darts carry on as double-ended darts (closing ${fmt(Math.max(X.lowerDart.minCm, Math.min(X.lowerDart.back, hipDepth - X.lowerDart.aboveHipCm)), 0)} cm below the waist at the back, ${fmt(Math.max(X.lowerDart.minCm, Math.min(X.lowerDart.front, hipDepth - X.lowerDart.aboveHipCm)), 0)} cm at the front, or 2.5 cm above the hem) and the side follows your hip line (hip ${fmt(hipDraft)} cm drafted, ${fmt(hipDepth)} cm below the waist), so the hem passes over the hip and seat. The open side lacing is the vent.`);
    if (lengthCm < 0) notes.push('Crop: where the hem crosses a waist dart the dart is cut short, its legs kept equal and the hem trued across it with a dart cap.');
    notes.push(`Side lacing: the laced edges meet at the smallest body in range and gap 5 cm per side at the largest; ${fmt(Math.min(sideLens.left, sideLens.right))} cm${asymPiece && Math.abs(sideLens.left - sideLens.right) > 0.05 ? ` (left ${fmt(sideLens.left)}, right ${fmt(sideLens.right)})` : ''} long, never under ${X.minLacingCm} cm.`);
    if (!oneShoulder) notes.push(`${describeNeck}: ${fmt(hf.topCentre[1] - add(NPf0, mul(sF, widen))[1])} cm deep at CF from the neck point, ${fmt(2 * add(NPf0, mul(sF, widen))[0])} cm wide, back ${fmt(Math.min(neckD + ds.neck.backDepthCm, yW + Dfun(180) - X.minCfBelowNeckCm) - neckD)} cm below the nape${ds.neck.curve ? `, the edge ${ds.neck.curve > 0 ? 'bulged' : 'scooped'} by ${fmt(Math.abs(ds.neck.curve * X.curveShare * 10), 1)}% of its length` : ''}; the neckline is ${fmt(necklineLen)} cm${keyhole ? `, with a ${fmt(X.keyhole.baseCm + ds.neck.depthCm)} cm keyhole above the zip (close it at the neck with a hook)` : ''}.`);
    if (asymSide !== 'none' && ds.asym.neckDropCm && !oneShoulder) notes.push(`The neck dips ${fmt(ds.asym.neckDropCm)} cm lower on the ${asymSide} side.`);
    if (collar) notes.push(`${neckStyle === 'funnel' ? 'Funnel' : 'Stand'} collar ${fmt(ds.neck.heightCm)} cm high: its neck edge matches the neckline; its top edge is ${neckStyle === 'funnel' ? 'longer, so it stands away from the neck' : 'a little shorter, so it hugs the neck'}. The ${closure === 'cf-zip' ? 'CF' : 'CB'} zip runs up through it.`);
    if (closure === 'back-zip') notes.push(`Back zip: a ${fmt(hb.cBot[1] - hb.topCentre[1] + (collar ? ds.neck.heightCm : 0))} cm reversible separating zip at CB; the front is cut on the fold.`);
    else notes.push(`CF opening: a ${fmt(cfZip)} cm reversible separating zip (double-sided rotating puller), sandwiched between the layers when the CF edges are bagged out.`);
    if (capInfo) {
      const sideTxt = capInfo.sides.length === 1 ? ` on the ${capInfo.sides[0]} side only` : '';
      if (capInfo.mode === 'set') notes.push(`Set-in shoulder${sideTxt}: the crown (${fmt(capInfo.crownCm)} cm, ${fmt(capInfo.crownHeightCm)} cm high) is sewn all round the armhole (${fmt(capInfo.armhole)} cm + ${X.set.crownEaseCm} cm ease), so the underarm is closed. The cap's underarm seam is laced too, carrying the side lacing down to ${X.set.barTackCm} cm above the zip, where it is bar-tacked shut so the hem stays exactly the ${fmt(J, 2)} cm join. The cap is ${fmt(capInfo.bicepCm)} cm across at the crown, against ${fmt(jl.widthCm)} cm at the join, so it hangs close to the arm.`);
      else if (capInfo.mode === 'flat') notes.push(`Flat shoulder${sideTxt}: a low crown (${fmt(capInfo.crownHeightCm)} cm) sewn into the upper armhole, so the shoulder line runs out flat and square; its hem is the ${fmt(J, 2)} cm sleeve join. Below the notches the underarm is open, as on the cap.`);
      else notes.push(`Cap sleeve${sideTxt}: sewn into the upper armhole only; its hem is the ${fmt(J, 2)} cm sleeve join. Under each arm about ${fmt(armB.lowerCutLen + armF.lowerCutLen)} cm of bodice armhole and ${fmt(capInfo.openEdgeCm)} cm of cap edge are not joined (an open underarm), so the lacing can run up to the armpit.`);
    }
    if (capInfo && armholeStandardCm) notes.push(Math.abs(capInfo.armhole - armholeStandardCm) <= 0.3
      ? `Armhole: ${fmt(capInfo.armhole)} cm on the stitching line, the one armhole all tops of this size are cut to, whatever their fit, so the crown of a sleeve of this size is the right length for any of them.`
      : `Armhole: ${fmt(capInfo.armhole)} cm on the stitching line. The one armhole of this size is ${fmt(armholeStandardCm)} cm; these measurements and this fit do not reach it, so only a sleeve drafted with this top fits it.`);
    if (bareSides.length && !oneShoulder) notes.push(`Sleeveless: the armhole is cut in ${X.sleevelessCutInCm} cm at the shoulder point and bagged out, each layer facing the other, so it finishes the same on both faces.`);
    if (oneShoulder) notes.push(`One shoulder, the ${bare} side bare: the front and back are drafted whole (cut 1), the ${bare} armhole runs into a diagonal top edge from the ${otherSide(bare)} neck point. That edge is bagged out (each layer facing the other) with a 6 mm boning channel stitched through both layers ${X.boningInsetCm} cm below it, so it stays up. There is no sleeve join on the ${bare} side${armletSides.includes(bare) ? ', only the armlet' : ''}.`);
    if (armletSides.length) notes.push(`Armlet${armletSides.length > 1 ? 's' : ''}: a ${X.armlet.bandCm} cm reversible band round the upper arm whose lower edge carries the sleeve-join zip (exactly ${fmt(J, 2)} cm, ${C.capSleeve.lengthCm} cm below the shoulder point), hung from a ${X.armlet.strapWidthCm} cm strap caught in ${oneShoulder ? 'the top edge at the side' : 'the shoulder seam'}, with a snap tab to take the band in at the top.`);
    if (asymPiece && !oneShoulder) notes.push('Asymmetric: the left and right halves differ, so the pieces are cut 1 each (a fold is opened out into a whole piece).');
    // Fit Standard 0.2 looks: one face, a clean (self-faced) edge, the waist lap
    const oneFace = inp.reversible === false;
    const edges = inp.faces && ['clean', 'contrast'].includes(inp.faces.edges) ? inp.faces.edges : null;
    const lap = !!(ds.body.waistLap && ds.body.length === 'waist');
    if (oneFace) notes.push(`One face: cut every piece once in the face fabric and once in a lining; the lining is bagged to the face at every edge, so the bodice is worn one way out. Work the eyelets last. Seam allowance ${fmt(SA)} cm on every edge except a fold.`);
    else notes.push(`Reversible make: sew the darts and shoulders in each layer separately, place the layers right sides together and bag out every edge, turn through a gap in the hem and close it. Work the eyelets last. Seam allowance ${fmt(SA)} cm on every edge except a fold.`);
    if (edges === 'clean') notes.push('Clean edges: the neckline and armholes are self-faced and rolled 2 mm to the inside, so no contrast strip shows on the outside.');
    else if (edges === 'contrast') notes.push('Contrast edges: the lining is rolled 2 mm to the outside along the neckline and armholes, so a fine line of the second face edges them.');
    if (lap) {
      const WL = WAIST_LAP;
      notes.push(`Waist lap: the hem sits ${fmt(WAIST_LAP_CM)} cm below the waist, lapping the ${fmt(WAIST_BAND_CM)} cm skirt or shorts waistband by 1 cm. It is held by ${WL.snaps} hidden no. 2 snaps (${WL.at.join(', ')}), sockets on the band ${fmt(WL.depthCm)} cm below its top; the princess snaps sit clear of the base's side tabs, which lie flat under the lap.`);
    }
    notes.push(...r.joinNotes);

    // ---- what is drafted here ----
    if (hipLine) notes.push('The hem reaches the hip line: it is drafted with double-ended darts over the hip, but the vocabulary still marks hip length and backs past the hip as 3D concepts until a toile is checked.');

    // ---- shape3d ----
    const s3design = design3d('bodice', ds, { J, backLengthCm: F.backLength, hipDepth, height: F.height, hip: hipBody, capRootCirc: capInfo ? r1(capInfo.crownCm) : undefined, capHeightCm: capInfo ? r1(capInfo.crownHeightCm) : undefined }, drape);
    const nlOpt = oneShoulder ? 'boat' : ({ crew: 'high', square: 'square', boat: 'boat', high: 'high', v: 'v', sweetheart: 'square', plunge: 'v', keyhole: 'v', funnel: 'high', stand: 'high' }[neckStyle] || 'square');
    const npF = add(NPf0, mul(sF, widen));
    const draft = {
      kind: 'bodice', label: `${describeNeck} ${fitWords} bodice${capInfo ? ` with ${capInfo.mode === 'set' ? 'set-in' : capInfo.mode === 'flat' ? 'flat' : 'cap'} shoulders` : ', sleeveless'}`.replace(/^./, (c) => c.toUpperCase()),
      band: r.bandId, fitMode: r.mode, draftGirths: { ...dg }, options: { neckline: nlOpt },
      pieces, reversible: !oneFace, joins,
      adjusters: [{ id: 'side-lacing', takesInCm: takeIn, positions: hf.eyelets.length, spacingCm: LC.eyeletSpacingCm, maxGapPerSideCm: gap, sides: 2, at: ['left', 'right'] }],
      summary: {
        bustCm: r1(bustClosed + takeIn), bustClosedCm: r1(bustClosed), bustEaseCm: fitE.bustCm, waistEaseCm: fitE.waistCm,
        hemCm: r1(hemFinished + takeIn), hemClosedCm: r1(hemFinished),
        backLengthCm: r1(hb.cBot[1] - hb.topCentre[1]), napeToWaistCm: r1(F.backLength), cfLengthCm: r1(hf.cBot[1] - hf.topCentre[1]), cfZipCm: r1(cfZip),
        hemLengthsCm: lengthsCm, sideSeamCm: r1(Math.min(sideLens.left, sideLens.right)), sideSeamsCm: { left: r1(sideLens.left), right: r1(sideLens.right) },
        necklineCm: necklineLen === null ? null : r1(necklineLen), neckCm: r1(F.neck),
        sleeveJoinCm: J, sleeveJoins: joinCount, eyeletsPerSide: hf.eyelets.length * 2, lacingGapMaxCm: gap,
        ...(capInfo ? { capCrownCm: r1(capInfo.crownCm), capCrownHeightCm: r1(capInfo.crownHeightCm), armholeSewnCm: r1(capInfo.armhole),
          // how the crown meets the armhole: a set-in crown is the whole armhole plus its designed ease; a cap or a flat
          // crown is sewn into the upper armhole only (armholeSewnCm) and its lower edges hang open (js/join-facts.js)
          capMode: capInfo.mode, ...(armholeStandardCm ? { armholeStandardCm } : {}), ...(capInfo.mode === 'set' ? { capCrownEaseCm: X.set.crownEaseCm } : {}) } : {}),
      },
      shape3d: {
        type: 'bodice', anchor: 'waist', bustCirc: r1(bustClosed + takeIn), waistCirc: r1(2 * (backWaistFinished + frontWaistFinished) + takeIn),
        bustCircClosed: r1(bustClosed), waistCircClosed: r1(2 * (backWaistFinished + frontWaistFinished)),
        backLengthCm: r1(F.backLength), neckline: nlOpt, necklineDepthCm: r1(hf.topCentre[1] - npF[1]), necklineWidthCm: r1(2 * npF[0]),
        capSleeveCm: capInfo ? C.capSleeve.lengthCm : 0, sleeveJoinCirc: J, lacing: true, lacingGapMaxCm: gap,
        lengthsCm, hemCirc: r1(hemFinished + takeIn),
        ...(edges ? { edges } : {}),
        ...(lap ? { lap: { cm: WAIST_LAP_CM, snaps: WAIST_LAP.snaps, depthCm: WAIST_LAP.depthCm, at: WAIST_LAP.at.slice() } } : {}),
        design: s3design,
      },
      notes, warnings, designPending: [...new Set(pending)],
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The bodice could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
