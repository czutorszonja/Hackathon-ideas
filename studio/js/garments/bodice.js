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
// neck point to the bust point (2.5 cm below the chest line), armholes with the
// 2.5 cm (back) / 2 cm (front) diagonal checks. Adaptations: the bust dart is
// rotated (pivot on the bust point) into a front waist dart, so the shoulder
// and side are free for the necklines and the lacing; waist suppression split
// between the waist darts and the side seams. Size-chart figures (armscye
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
// its hem (the join) never changes size.
//
// Pure ES module, no DOM. Centimetres. Pieces drawn as halves with the centre
// line (CB fold / CF zip) on the LEFT, side on the RIGHT, neck at the top.

import { joinCircumference, ADJUSTERS, JOINS } from '../standard.js';
import { geom, buildPiece, sleeveJoinLine, resolveUpperInput, refuse, SLEEVE_DEFAULTS } from './sleeve.js';

const { sub, add, mul, dist, unit, lerp, r1, fmt, clamp, sampleBezier, polyLen, rotateAbout, lineIntersect, splitAtLength, pointAtLength, curve } = geom;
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
  armscyeDepth: (bust) => 21 + 0.08 * (bust - 88), // nape to chest line; Aldrich size 12 (bust 88) = 21 cm; graded +0.32 cm a size (Aldrich +0.5 for regular sizes, less for larger) // check
  armscyeEaseCm: 0.5,          // Aldrich "1–2 = armscye depth + 0.5 cm"
  backWidth: (bust) => 34.4 + 0.3 * (bust - 88),  // Aldrich size 12: 34.4 cm at bust 88, +1.2 cm a size // check
  chestWidth: (bust) => 32.4 + 0.3 * (bust - 88), // Aldrich size 12: 32.4 cm, +1.2 cm a size // check
  shoulder: (bust) => 12.25 + 0.031 * (bust - 88), // Aldrich size 12: 12.25 cm, +0.125 cm a size; used unless a shoulder is measured // check
  backWidthExtraCm: 0.5,       // "2–8 = ½ back width + 0.5 cm"
  bustDart: (bust) => clamp(7 + 0.1 * (bust - 88), 5, 11), // Aldrich size 12 dart = 7 cm; graded +0.4 cm a size (Aldrich +0.6) // check
  bustSpan: (bust) => 0.1 * bust + 9,  // apex to apex // check
  bustPointBelowChestCm: 2.5,  // Aldrich "17–19 = 2.5 cm"
  frontNeckWidth: (neck) => neck / 5 - 0.7, // Aldrich
  frontNeckDepth: (neck) => neck / 5 - 0.2, // Aldrich
  backNeckWidth: (neck) => neck / 5 - 0.2,  // Aldrich
  backShoulderEaseCm: 0.7,     // back shoulder this much longer than the front, eased in over the shoulder blade (Aldrich gives the back ~1 cm, as a dart or ease) // check
  shoulderSlopeDeg: Object.freeze({ back: 18, front: 18 }), // below horizontal; front measured with the bust dart closed (a compromise between a 22–23° body slope and Aldrich's open-dart front, which closes to ~5°; keeps the front armhole within a few cm of the back) // check
  widthLineLevel: 0.45,        // back-width / chest point this far from shoulder level down to the chest line
  armholeDiagonalCm: Object.freeze({ back: 2.5, front: 2.0 }), // Aldrich armhole checks
  sideShapingShare: 0.4,       // share of the bust-to-waist suppression taken at the side seam // check
  minDartCm: 0.8,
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
    boat:   Object.freeze({ widenCm: 4.5, frontDepthCm: -2.8, backDepthCm: 1 }),  // wide, shallow, almost straight // check
    square: Object.freeze({ widenCm: 3,   frontDepthCm: 5,   backDepthCm: 3, cornerCm: 1.2, blendCm: 3 }), // sides curve over the top blendCm to leave the shoulder square // check
    v:      Object.freeze({ widenCm: 1.5, frontDepthCm: 9,   backDepthCm: 0.5, bowCm: 0.4 }),   // V slightly hollowed so it does not gape // check
  }),
  minShoulderSeamCm: 5,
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
  if (kind === 'v' && side === 'front') {
    const m = lerp(centre, np, 0.5), d = unit(sub(np, centre)), nrm = [d[1], -d[0]]; // bow towards the neck (up-left)
    const c = add(m, mul(nrm, -N.bowCm));
    return sampleBezier(centre, lerp(centre, c, 0.66), lerp(np, c, 0.66), np, 16);
  }
  // round: square off the centre line, square to the shoulder at the neck point
  const w = np[0] - centre[0], h = centre[1] - np[1];
  return sampleBezier(centre, [centre[0] + 0.55 * w, centre[1]], add(np, mul(into, 0.55 * h)), np, 20);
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
    const Wb = [Math.min(bwLine, SPb[0] + 2), SPb[1] + C.widthLineLevel * (yArm - SPb[1])];
    const armBblock = armhole(SPb, sB, Wb, UBblock, [1, 0], C.armholeDiagonalCm.back);

    // ---- FRONT (drafted with the bust dart at the neck point, rotated to the waist) ----
    const NPf0 = [C.frontNeckWidth(F.neck), 0];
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
    const a = dartW / 2;
    const Lleg = [BP[0] - a, yW], RlegO = [BP[0] + a, yW];
    const UFblock = rot(UFblockO), UF = rot(UFO), SWf = rot(SWfO), Rleg = rot(RlegO);
    const sideDirF = unit(sub(SWf, UF));
    const uDirF = [-sideDirF[1], sideDirF[0]];      // square to the side seam, pointing outwards
    const outF = uDirF[0] < 0 ? mul(uDirF, -1) : uDirF;
    // armhole drafted in the open state (Aldrich: chest line = ½ chest + ½ dart), then rotated with the side
    const sFO = unit(sub(SPfO, D2));
    const Cf = [Math.min(C.chestWidth(B) / 2 + dart / 2, SPfO[0] + 1.5), SPfO[1] + C.widthLineLevel * (yArm - SPfO[1])];
    const armFblock = armhole(SPfO, sFO, Cf, UFblockO, [1, 0], C.armholeDiagonalCm.front).map(rot);
    if (!(Cf[0] < UFblockO[0] - 1)) return refuse('measurements', 'These measurements give a front narrower than the chest — check bust and the frame measurements.');

    // ---- neckline variant ----
    const N = C.necklines[opts.neckline];
    const shoulderSeam = F.shoulder - N.widenCm;
    if (shoulderSeam < C.minShoulderSeamCm) return refuse('options.neckline', `The ${opts.neckline} neckline leaves only ${fmt(shoulderSeam)} cm of shoulder seam on this frame — choose another neckline.`);
    const NPb = add(NPb0, mul(sB, N.widenCm)), NPf = add(NPf0, mul(sF, N.widenCm));
    const cbNeck = [0, neckD + N.backDepthCm];
    const cfNeck = [0, C.frontNeckDepth(F.neck) + N.frontDepthCm];
    const backNeck = neckline(opts.neckline === 'square' ? 'square' : 'round', opts.neckline === 'square' ? 'back' : null, cbNeck, NPb, sB, N);
    const frontNeck = neckline(opts.neckline === 'square' ? 'square' : opts.neckline === 'v' ? 'v' : 'round', 'front', cfNeck, NPf, sF, N);

    // ---- armholes: upper (sewn to the cap) / lower (open underarm, redrawn to the laced edge) ----
    const splitArm = (block, notchCm, Ucut, uDir) => {
      const total = polyLen(block);
      const [upper, lowerBlock] = splitAtLength(block, total - notchCm);
      const N0 = upper[upper.length - 1];
      const tN = unit(sub(lowerBlock[Math.min(2, lowerBlock.length - 1)], N0));
      const lowerCut = curve(N0, tN, Ucut, uDir, 0.35, 0.35, 16);
      return { upper, lowerBlock, lowerCut, notch: N0, blockLen: total, upperLen: polyLen(upper), lowerLen: polyLen(lowerBlock) };
    };
    const armB = splitArm(armBblock, C.notchFromUnderarmCm.back, UB, [1, 0]);
    const armF = splitArm(armFblock, C.notchFromUnderarmCm.front, UF, outF);

    // ---- darts ----
    const backDarts = [];
    let backWaistPts;
    if (dartW > 0) {
      const xc = C.backDart.fromCB * bBust; // under the shoulder blade
      const Lb = [xc - a, yW], Rb = [xc + a, yW];
      const apexY = Math.max(yArm + 1, yW - C.backDart.maxLengthCm);
      backDarts.push({ apex: [xc, apexY], legs: [Lb, Rb], lengthCm: yW - apexY, intakeCm: dartW });
      backWaistPts = [SWb, Rb, Lb, [0, yW]];
    } else backWaistPts = [SWb, [0, yW]];
    const bis = unit(add(unit(sub(Lleg, BP)), unit(sub(Rleg, BP))));
    const fApex = add(BP, mul(bis, C.frontDartPointBelowBustCm));
    const frontDarts = [{ apex: fApex, legs: [Lleg, Rleg], lengthCm: dist(fApex, Lleg), intakeCm: dist(Lleg, Rleg) }];

    // ---- side lacing ----
    const backLaced = [UB, SWb], frontLaced = [UF, SWf];
    const sideLen = dist(UB, SWb);
    if (Math.abs(sideLen - dist(UF, SWf)) > 1e-6) throw new Error('side seams do not match');
    const backSideDir = unit(sub(SWb, UB));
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
        { text: 'LACED EDGE — eyelets · underlay caught in this seam', at: [UB[0] - 3.2, yArm + 3], rotate: 90, size: 'small' },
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
        { name: 'waist', pts: [SWf, Rleg, Lleg, [0, yW]], allowance: SA },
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
      markers: [{ kind: 'bust-point', at: BP }],
      eyelets: eyF,
      labels: [
        { text: 'FRONT', at: [1.5, yArm + 0.5], size: 'title' },
        { text: 'Cut 2 in each fabric (a pair)', at: [1.5, yArm + 1.5] },
        { text: `${bandTxt} · ${nlName} neck`, at: [1.5, yArm + 2.3] },
        { text: 'CF — separating zip', at: [0.7, yW - 3], rotate: -90, size: 'small' },
        { text: 'LACED EDGE — eyelets', at: add(add(UF, mul(sideDirF, 3)), mul(inFront[0] < 0 ? inFront : mul(inFront, -1), 3.2)), rotate: 90 - (Math.atan2(sideDirF[0], sideDirF[1]) * 180) / Math.PI, size: 'small' },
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
      grainline: { from: [underlayW / 2, 3], to: [underlayW / 2, sideLen - 3] },
      notches: [[0, 0], [0, sideLen]],
      labels: [
        { text: 'UNDERLAY', at: [2.4, 4], size: 'title', rotate: 90 },
        { text: 'Cut 2 in each fabric', at: [3.6, 4], rotate: 90, size: 'small' },
        { text: `${fmt(underlayW)} × ${fmt(sideLen)} cm finished`, at: [4.4, 4], rotate: 90, size: 'small' },
        { text: 'caught in back laced-edge seam', at: [0.6, 4], rotate: 90, size: 'small' },
      ],
    });
    const pieces = [front, back, cap.piece, underlay];

    // ---- measurements of the result (from the geometry) ----
    const backBustClosed = sideX(bBust, yB) - cutBack;
    const frontBustClosed = BP[0] + dist(BP, rot([sideX(fBust, yB) - cutBack, yB]));
    const bustClosed = 2 * (backBustClosed + frontBustClosed);
    const backWaistClosed = SWb[0] - (dartW > 0 ? dartW : 0);
    const frontWaistClosed = dist(SWf, Rleg) + Lleg[0];
    const waistClosed = 2 * (backWaistClosed + frontWaistClosed);
    const takeIn = 2 * gap;
    const armholeBlock = 2 * (armB.blockLen + armF.blockLen) / 2; // one armhole = back + front
    const cfZip = yW - cfNeck[1];
    const necklineDepth = cfNeck[1] - NPf[1];
    const necklineWidth = 2 * NPf[0];
    const eyeletsPerEdge = eyB.length;

    notes.push(
      `Close-fitting bodice block (Aldrich): chest line ${fmt(yArm - neckD)} cm below the nape (armscye depth ${fmt(C.armscyeDepth(B))} + ${C.armscyeEaseCm} cm), nape to waist ${fmt(F.backLength)} cm, neck ${fmt(F.neck)} cm, shoulder ${fmt(F.shoulder)} cm, back width ${fmt(C.backWidth(B))} cm, chest ${fmt(C.chestWidth(B))} cm, bust dart ${fmt(dart)} cm.`,
      `Drafted at ${r.mode === 'band' ? `the top of band ${r.bandId}` : 'your made-to-measure girths (measurement + 5 cm)'}: bust ${fmt(r.draftGirths.bust)} + ${C.ease.bustCm} cm ease = ${fmt(bustF)} cm, waist ${fmt(r.draftGirths.waist)} + ${C.ease.waistCm} cm = ${fmt(waistF)} cm.`,
      `Bust dart moved from the neck point to the waist (pivot on the bust point), giving a front waist dart of ${fmt(dist(Lleg, Rleg))} cm stopping ${C.frontDartPointBelowBustCm} cm below the bust point; ${dartW > 0 ? `back waist dart ${fmt(dartW)} cm; ` : 'no back dart; '}${fmt(Math.abs(si))} cm ${si >= 0 ? 'taken in' : 'let out'} at each side seam at the waist.`,
      `Side lacing: 2.5 cm is cut from the front and the back at each side, so the laced edges MEET when worn by the smallest body in range (bust ${fmt(bustClosed)} cm, waist ${fmt(waistClosed)} cm finished) and GAP 5 cm per side at the largest (bust ${fmt(bustClosed + takeIn)}, waist ${fmt(waistClosed + takeIn)} cm).${r.mode === 'measure' ? ' Made to measure is worn at the middle: a 2.5 cm gap each side, with 5 cm to let out or take in.' : ''}`,
      `Each laced edge has ${eyeletsPerEdge} eyelets ${LC.eyeletSpacingCm} cm apart, ${LC.eyeletInsetCm} cm from the edge, through both layers and a ${LC.stripCm} cm interfacing strip; use hand- or machine-worked eyelets (they look the same on both faces) or two-part eyelets with matching washers. Lace with about ${fmt(Math.ceil((eyeletsPerEdge * 2 * Math.hypot(LC.eyeletSpacingCm, gap + 2 * LC.eyeletInsetCm) + 60) / 10) * 10, 0)} cm of cord or ribbon per side.`,
      `Underlay (cut 2 in each fabric, ${fmt(underlayW)} × ${fmt(sideLen)} cm finished), made to work on BOTH faces: bag out the print and plain underlay layers along three sides, then catch the open long edge in the back's laced-edge seam, between the back's two layers, print side on the print side. Turned through, it hangs from the very edge of the back and folds to whichever face is inside, so it lies behind the gap and ${fmt(underlayW - gap)} cm under the front edge whichever way out the bodice is worn — print shows through the gap on side 1, plain on side 2 — and it never covers the back's eyelets. Grade the seam allowances inside every laced edge to ${LC.gradeInEdgeCm} cm so the eyelets (${LC.eyeletInsetCm} cm in) clear them.`,
      `CF opening: a ${fmt(cfZip)} cm reversible separating zip (double-sided rotating puller, as on reversible jackets). Sandwich the zip tape between the two layers when bagging out the CF edges — the teeth sit at the edge, nothing to face, and it works from either side.`,
      `Cap sleeve: set into the upper armhole only, between the balance notches; below the notches the bodice armhole and the cap's underarm are separately finished (an open underarm, like a kimono's) so the lacing can run up to the underarm without changing the sleeve join. The cost: the zip's box end sits about ${fmt(C.capSleeve.minUnderarmSeamCm)} cm below the armpit and the two finished edges can gape a little under a raised arm — grade the allowances there and use a soft no. 3 zip. If that matters more than lacing right to the top, a pattern cutter would stop the lacing ~4 cm below the underarm and sew the side closed above it. The cap ends ${C.capSleeve.lengthCm} cm below the shoulder point; its hem is the standard sleeve join, exactly ${fmt(J, 2)} cm, closed by a no. 3 reversible separating zip opening at the underarm seam. Any band-${r.bandId} SZUGAR sleeve zips on.`,
      `Reversible make: sew the darts, shoulders and caps in each layer separately (press the darts of the two layers in opposite directions), place the layers right sides together and bag out every edge — neck, CF with the zip, laced sides, underarms, waist and the cap hem with its zip tape — then turn through a gap at the waist and close it. Work the eyelets last.`,
      `Seam allowance ${fmt(SA)} cm on every edge except the CB fold (bagged out, so no hem allowance is needed).`,
    );
    if (r.mode === 'band') notes.push(`Band garments use the band's frame (neck ${fmt(F.neck)} cm, shoulder ${fmt(F.shoulder)} cm, from the band-top bust ${fmt(B)} cm) and your nape-to-waist length (${fmt(F.backLength)} cm).`);
    if (si < 0) warnings.push('Your waist (with ease) is larger than your bust: there are no waist darts and the side seams flare out to the waist.');
    if (dist(Lleg, Rleg) > 9) warnings.push(`The front waist dart is wide (${fmt(dist(Lleg, Rleg))} cm): consider splitting it into two darts, or a princess seam, for a smoother fit over a full bust.`);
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
        necklineDepthCm: r1(necklineDepth), necklineWidthCm: r1(necklineWidth),
        capSleeveCm: C.capSleeve.lengthCm, sleeveJoinCm: J, eyeletsPerSide: eyeletsPerEdge * 2, lacingGapMaxCm: gap,
        frontDartCm: r1(dist(Lleg, Rleg)), backDartCm: r1(dartW),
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
  const halfCurves = (W, h, px) => {
    const [kb1, kb2] = K.hollow.back, [kf1, kf2] = K.hollow.front, fw = W - px;
    const back = sampleBezier([0, h], [kb1 * px, h], [px - kb2 * px, 0], [px, 0], 24);
    const front = sampleBezier([px, 0], [px + kf2 * fw, 0], [W - kf1 * fw, h], [W, h], 24);
    return { back, front };
  };
  const peakFor = (W, h) => {
    let lo = 0.4 * W, hi = 0.6 * W;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (polyLen(halfCurves(W, h, m).back) > backTarget) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  const crownPts = (W, h) => { const { back, front } = halfCurves(W, h, peakFor(W, h)); return [...back, ...front.slice(1)]; };
  const heightFor = (W) => {
    let lo = 0.5, hi = 40;
    if (polyLen(crownPts(W, lo)) > target) return null;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (polyLen(crownPts(W, m)) > target) hi = m; else lo = m; }
    return (lo + hi) / 2;
  };
  const maxH = capLen + rise - K.minUnderarmSeamCm;
  let W = Wj, h = heightFor(W);
  if (h === null) return { ok: false, reason: 'The armhole is too small for the standard sleeve join of this band.', field: 'fit' };
  if (h > maxH) {
    let lo = Wj, hi = Wj * 2;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; const hh = heightFor(m); if (hh !== null && hh > maxH) lo = m; else hi = m; }
    W = (lo + hi) / 2; h = heightFor(W);
  }
  const warnings = [];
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
  const fmtc = (n) => fmt(n);
  const piece = buildPiece({
    id: 'cap-sleeve', name: 'Cap sleeve', cut: 'Cut 2 in each fabric (a pair)', copies: 2, onFold: false,
    edges: [
      { name: 'crown-back-lower', pts: cBL, allowance: SA },
      { name: 'crown-back-upper', pts: cBU, allowance: SA },
      { name: 'crown-front-upper', pts: cFU, allowance: SA },
      { name: 'crown-front-lower', pts: cFL, allowance: SA },
      { name: 'underarm-front', pts: [[W, h], hr], allowance: SA },
      { name: 'join', pts: hem.slice().reverse(), allowance: SA },
      { name: 'underarm-back', pts: [hl, [0, h]], allowance: SA },
    ],
    grainline: { from: [W / 2, 1.5], to: [W / 2, capLen - 1] },
    notches: [cBL[cBL.length - 1], pointAtLength(crown, sB + 0.6).p, cBU[cBU.length - 1], cFU[cFU.length - 1], hem[Math.floor(hem.length / 2)]],
    labels: [
      { text: 'CAP SLEEVE', at: [W * 0.3, h * 0.55], size: 'title' },
      { text: 'Cut 2 in each fabric (a pair)', at: [W * 0.3, h * 0.55 + 0.9] },
      { text: `Hem = sleeve join ${fmtc(J)} cm (band ${r.bandId})`, at: [W * 0.3, h * 0.55 + 1.7] },
      { text: 'BACK', at: [1.2, h - 1], size: 'small' },
      { text: 'FRONT', at: [W - 3.5, h - 1], size: 'small' },
      { text: 'open below notch', at: [0.6, h - 2.2], size: 'small' },
      { text: 'open below notch', at: [W - 5.2, h - 2.2], size: 'small' },
    ],
  });
  if (W > Wj + 0.05) warnings.length = 0; // widening is normal for a short cap; nothing to warn about
  return { ok: true, piece, warnings, crownHeightCm: h, bicepCm: W };
}
