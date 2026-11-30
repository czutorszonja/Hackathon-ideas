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

import { joinCircumference, ADJUSTERS, JOINS } from '../standard.js';
import { geom, buildPiece, sleeveJoinLine, resolveUpperInput, refuse, SLEEVE_DEFAULTS } from './sleeve.js';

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
function draftCap({ J, jl, backLower, backUpper, frontUpper, frontLower, C, SA, r }) {
  const K = C.capSleeve, Wj = jl.widthCm, rise = jl.riseCm, capLen = K.lengthCm;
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
  const maxH = capLen + rise - K.minUnderarmSeamCm;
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
  return { ok: true, piece, warnings, crownHeightCm: h, bicepCm: W, underarmSeamCm: polyLen(seamF), openEdgeCm: backLower + frontLower };
}
