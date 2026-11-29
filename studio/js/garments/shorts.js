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
//              Waistband with side button-tab adjusters; CB zip.
// trouser-leg: leg extension from the join to knee or ankle, straight / wide /
//              flared / balloon (gathered into a narrower band).
//
// Pure ES module. Units: cm. Every module is reversible (two full layers).

import {
  standard as S, prepareModule, makePiece, refuse, fmt, r1, r2, isNum, add, sub, mul, dist, unit, len,
  edgeLength, finishedEdgeLength, titleLabels, faceNote, waistbandPieces, waistbandTotalCm, tabPiece, waistTabsAdjuster, joinInfo,
  solve, sampleBezier, polylineLength, pointAtLength, slicePolyline, assemble, roundCorners, COMMON_DEFAULTS,
  LOWER_FIT, addSideVent, ventSpec, waistNotes,
} from './common.js';

export const SHORTS_DEFAULTS = Object.freeze({
  base: Object.freeze({
    waistEaseCm: 1,          // total waist ease
    hipEaseCm: 4,            // total hip ease: front ¼ hip + 0.5, back ¼ hip + 1.5 (Aldrich classic trouser) // check
    frontHipShiftCm: 0.5,    // front quarter = ¼ (hip + ease) − 0.5, back = + 0.5
    crotchEaseCm: 1,         // crotch line = body rise + 1 cm
    backForkDropCm: 0.5,     // back crotch point dropped below the front (Aldrich 0.5–1 cm); the back inside leg is stretched to fit // check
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
    zipLengthCm: 18,         // CB zip (reversible, two-sided pull) // check
    inseamCm: S.JOINS['trouser-leg'].distanceBelowCrotchCm, // 6 cm, from the standard
    // Leg-join split: the standard fixes only the circumference; SZUGAR modules
    // put 45 % at the front and 55 % at the back so side seams and inside legs
    // line up between any shorts base and any trouser legs. // check
    legFrontShare: 0.45,
    minThighEaseCm: 4,       // warn when the leg opening is closer than this to the thigh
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
    ankleHemAboveFloorCm: 5,       // ankle-length hem
    minLengthCm: 10,
    // Circumferences per leg as functions of the join J (cm). // check
    // Straight: knee ≈ 49–62 cm and ankle hem ≈ 43–52 cm from band A to F, so a
    // straight leg stays a straight leg at large bands.
    straight: Object.freeze({ knee: (J) => 0.4 * J + 22, ankleHem: (J) => 0.3 * J + 22, kneeHem: (J) => 0.4 * J + 24 }),
    wide: Object.freeze({ knee: (J) => J, ankleHem: (J) => J + 8, kneeHem: (J) => J + 6 }),
    flared: Object.freeze({ knee: (J) => 0.4 * J + 22, ankleHem: (J) => J + 4, kneeHem: (J) => J + 16 }),
    // Balloon: the panel widens to hemFactor × J (slash-and-spread at the hem)
    // and is gathered into the band; blouson = extra length that puffs over it.
    balloon: Object.freeze({ ankleBand: (J) => 0.25 * J + 14, kneeBand: (J) => 0.45 * J + 8, hemFactor: 1.15, blousonCm: Object.freeze({ ankle: 6, knee: 4 }), bandWidthCm: 4, slitCm: 12, bandUnderlapCm: 2.5 }), // check
    backWiderCm: 2,                // below the top, back = circ/2 + 2, front = circ/2 − 2 (Aldrich)
    cornerBlendCm: 14,             // seam corners at the knee blended over this distance (max 45 % of a segment)
  }),
});

export const TROUSER_LEG_OPTIONS = Object.freeze({
  length: S.MODULE_KINDS['trouser-leg'].lengths,
  shape: S.MODULE_KINDS['trouser-leg'].shapes,
});
export const TROUSER_LEG_DEFAULT_OPTIONS = Object.freeze({ length: 'ankle', shape: 'wide' });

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
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, fitOptions: LOWER_FIT });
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
    const drop = B.backForkDropCm;

    const hipF = Hd / 4 - B.frontHipShiftCm, hipB = Hd / 4 + B.frontHipShiftCm;
    const extF = Hg * B.frontExtFromHip, extB = Hg * B.backExtFromHip;
    const cfIn = B.cfInCm, cbIn = Hg * B.cbInFromHip, cbRaise = Hg * B.cbRaiseFromHip;
    // Waist shaping
    const R = hipF + hipB - Wd / 2 - cfIn - cbIn;
    let fd = Math.max(0, R * B.frontDartShare), bd = Math.max(0, R * B.backDartShare);
    if (fd < B.minDartCm) fd = 0;
    if (bd < B.minDartCm) bd = 0;
    const sideEach = (R - fd - bd) / 2;
    // Leg opening (the trouser-leg join)
    const Fj = J * B.legFrontShare, Bj = J - Fj;
    const F0 = hipF + extF, B0 = hipB + extB;
    const s = (J - F0 - B0) / 2;              // side seams move out by s (both pieces: equal side seams)
    const e = ((Fj - Bj) - (F0 - B0)) / 2;     // front inseam out by e, back in by e (equal inside legs)

    const build = (kind) => {
      const isFront = kind === 'front';
      const hipW = isFront ? hipF : hipB, ext = isFront ? extF : extB;
      const C = isFront ? [cfIn, 0] : [cbIn, -cbRaise];
      const H0 = [0, hipY];
      const cDir = unit(sub(H0, C));
      const tC = [cDir[1], -cDir[0]];
      const target = isFront ? hipF - cfIn - fd - sideEach : hipB - cbIn - bd - sideEach;
      const hemSide = [hipW + s, hemY], hemIn = [-ext + (isFront ? -e : e), hemY];
      const crease = (hemSide[0] + hemIn[0]) / 2;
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
      const ldir = unit(sub(hemSide, Hs));
      // arrives square to the join line, like the trouser leg leaves it
      const lower = sampleBezier(Hs, add(Hs, [0, Ly / 3]), sub(hemSide, [0, Ly / 3]), hemSide, 12);
      const forkY = crotchY + (isFront ? 0 : drop);
      const crotchPt = [-ext, forkY];
      const tA = isFront ? [0, 1] : cDir;
      const corner = isFront ? [0, crotchY] : add(H0, mul(cDir, (forkY - hipY) / cDir[1]));
      const cc = crotchCurve(H0, tA, crotchPt, corner, Hg * (isFront ? B.frontCornerFromHip : B.backCornerFromHip));
      const asm = assemble([
        { pts: w.waist, tag: 'waist' },
        { pts: w.upper, tag: 'side' },
        { pts: lower, tag: 'side' },
        { pts: [hemSide, hemIn], tag: 'join' },
        { pts: [hemIn, crotchPt], tag: 'inseam' },
        { pts: cc.slice().reverse(), tag: 'crotch' },
        { pts: [H0, C], tag: 'crotch' },
      ]);
      const v = addSideVent(asm.outline, asm.segEdge, { depthCm: vent.depthCm, lapCm: isFront ? vent.lapCm : 0 });
      const { outline, segEdge } = v;
      // marks
      const notches = [];
      if (isFront) notches.push(Hs, H0);
      else notches.push([Hs[0], Hs[1] - 0.4], [Hs[0], Hs[1] + 0.4], add(H0, mul(cDir, -0.4)), add(H0, mul(cDir, 0.4)));
      const zipLen = Math.min(B.zipLengthCm, 0.85 * dist(C, H0));
      if (!isFront) notches.push(add(C, mul(cDir, zipLen)));
      for (const d of w.darts) notches.push(d.legs[0], d.legs[1]);
      notches.push([crease, hemY]);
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
        { text: 'LEG JOIN — zip', at: [hemIn[0] + 1.2, hemY - 0.4], size: 'small' },
        { text: isFront ? 'CF' : `CB — zip ${fmt(zipLen)} cm`, at: add(C, add(mul(cDir, isFront ? 6 : 3), [0.55, 0])), rotate: Math.atan2(cDir[1], cDir[0]) * 180 / Math.PI, size: 'small' },
        { text: isFront ? `LAP · vent ${fmt(vent.depthCm)} cm` : `VENT ${fmt(vent.depthCm)} cm`, at: [v.top[0] - (isFront ? 0.3 : 0.9), v.top[1] + 1.2], rotate: 90, size: 'small' },
      ];
      const guides = [
        { kind: 'line', label: '', from: H0, to: Hs },
        { kind: 'line', label: '', from: crotchPt, to: [hipW + s * (crotchY - hipY) / Ly, crotchY] },
      ];
      const piece = makePiece({
        id: `shorts-base/${kind}`, name: isFront ? 'Shorts front' : 'Shorts back', copies: 2, onFold: false,
        outline, segEdge, allow: { waist: SA, side: SA, join: SA, inseam: SA, crotch: SA, vent: SA, lapTop: SA },
        darts: w.darts, notches, labels, guides,
        grainline: { from: [crease, Math.max(3, ...w.darts.map((d) => (Math.abs(d.apex[0] - crease) < 1.5 ? d.apex[1] + 1 : 0)))], to: [crease, hemY - 1.5] },
      });
      const crotchLen = polylineLength([...cc]) + dist(H0, C);
      return { piece, crotchLen, ext, corner, zipLen, inseamLen: dist(hemIn, crotchPt) };
    };
    const fr = build('front'), bk = build('back');
    const frontQ = finishedEdgeLength(fr.piece, 'waist'), backQ = finishedEdgeLength(bk.piece, 'waist');
    const waistCm = 2 * (frontQ + backQ);
    const legMeasured = edgeLength(fr.piece, 'join') + edgeLength(bk.piece, 'join');
    const pieces = [fr.piece, bk.piece,
      ...waistbandPieces({ idPrefix: 'shorts-base', backQ, frontQ, SA, lapCm: vent.lapCm }),
      tabPiece({ idPrefix: 'shorts-base', SA })];
    const wbW = COMMON_DEFAULTS.waistband.widthCm;
    const wbTotal = waistbandTotalCm(waistCm, vent.lapCm);

    const thigh = m.thigh;
    if (isNum(thigh) && J - thigh < B.minThighEaseCm) {
      warnings.push(`The band-${band} leg opening (${fmt(J)} cm) leaves only ${fmt(J - thigh)} cm ease round your thigh (${fmt(thigh)} cm). The legs may feel snug; check your thigh measurement or try the next band.`);
    }
    notes.unshift(
      `Classic trouser block (Aldrich method): crotch line ${fmt(crotchY)} cm below the waist (body rise ${fmt(rise.cm)} cm + ${fmt(B.crotchEaseCm)} cm), hip line ${fmt(hipY)} cm, front ¼ hip + ease − ${fmt(B.frontHipShiftCm)} = ${fmt(hipF, 2)} cm, back + ${fmt(B.frontHipShiftCm)} = ${fmt(hipB, 2)} cm.`,
      rise.measured ? `Body rise ${fmt(rise.cm)} cm, as measured.` : `Body rise not measured, so estimated at ${fmt(rise.cm)} cm from your height and hip (Aldrich proportions). Measure it seated, waist to chair, for a better crotch fit.`,
      `Crotch extensions: front ${fmt(extF, 2)} cm, back ${fmt(extB, 2)} cm; CB raised ${fmt(cbRaise, 2)} cm and moved in ${fmt(cbIn, 2)} cm at the waist for the seat; crotch curves pass ${fmt(Hg * B.frontCornerFromHip, 1)} cm (front) and ${fmt(Hg * B.backCornerFromHip, 1)} cm (back) from the corners.`,
      `Waist: CF in ${fmt(cfIn)} cm, front dart${fr.piece.darts.length > 1 ? 's' : ''} ${fmt(fd, 2)} cm on the crease, back dart${bk.piece.darts.length > 1 ? 's' : ''} ${fmt(bd, 2)} cm, ${fmt(2 * sideEach, 2)} cm at the side seams.`,
      `The shorts end ${B.inseamCm} cm below the crotch at the trouser-leg join. The leg opening is exactly ${fmt(J)} cm (band ${band}): ${fmt(Fj, 2)} cm front + ${fmt(Bj, 2)} cm back, so the side seams and inside legs line up with every designer's trouser legs. Side seams ${s >= 0 ? 'widen' : 'narrow'} ${fmt(Math.abs(s), 2)} cm below the hip to reach it; front inside leg ${e >= 0 ? 'out' : 'in'} ${fmt(Math.abs(e), 2)} cm, back ${e >= 0 ? 'in' : 'out'} by the same, so front and back seams are the same length.`,
      `Back crotch point ${fmt(drop)} cm below the front (Aldrich): the back inside leg is ${fmt(fr.inseamLen - bk.inseamLen, 1)} cm shorter — stretch it to the front between the fork and the leg-join notch (it is on the bias there) so the seat sits close.`,
      `CB seam open ${fmt(bk.zipLen)} cm for a reversible zip (two-sided pull); the back bands fasten at CB with a link button.`,
      ...waistNotes({ waistCm, wbW, wbTotal, vent }),
      faceNote(),
      `Seam allowance ${fmt(SA)} cm everywhere; the leg join takes the zip tape between the layers and doubles as the shorts hem when no legs are zipped on.`,
    );
    const draft = {
      kind: 'shorts-base', label: 'Shorts base', band, fitMode: fit.mode, draftGirths: { waist: Wg, hip: Hg },
      pieces, reversible: true,
      joins: [joinInfo('trouser-leg', 'provides', band, { frontCm: r2(Fj), backCm: r2(Bj), perLeg: true })],
      adjusters: [waistTabsAdjuster(vent)],
      summary: {
        waistCm: r2(waistCm), hipCm: r2(2 * (hipF + hipB)), riseCm: r2(crotchY), bodyRiseCm: rise.cm, bodyRiseMeasured: rise.measured,
        hipDepthCm: hipY, legJoinCm: J, legJoinMeasuredCm: r2(legMeasured), legJoinFrontCm: r2(Fj), legJoinBackCm: r2(Bj),
        inseamCm: B.inseamCm, frontCrotchCm: r2(fr.crotchLen), backCrotchCm: r2(bk.crotchLen), crotchLengthCm: r2(fr.crotchLen + bk.crotchLen),
        frontExtensionCm: r2(extF), backExtensionCm: r2(extB), thighCm: isNum(thigh) ? r1(thigh) : null,
        waistbandWidthCm: wbW, waistbandLengthCm: r2(wbTotal), waistSmallestCm: r2(waistCm - 10), ventDepthCm: r1(vent.depthCm),
        frontInseamCm: r2(fr.inseamLen), backInseamCm: r2(bk.inseamLen), backForkDropCm: drop,
      },
      shape3d: { type: 'shorts', anchor: 'waist', waistCirc: r2(waistCm), hipCirc: r2(Hd), hipDepth: hipY, riseCm: r2(crotchY), legJoinCirc: J, inseamCm: B.inseamCm, waistbandCm: wbW },
      notes, warnings,
    };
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

export function draftTrouserLeg(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, optionSpec: TROUSER_LEG_OPTIONS, optionDefaults: TROUSER_LEG_DEFAULT_OPTIONS, fitOptions: LOWER_FIT });
    if (!P.ok) return P;
    const { m, fit, SA, HA, options, given } = P;
    const { length, shape } = options;
    const B = SHORTS_DEFAULTS.base, G = SHORTS_DEFAULTS.leg;
    const band = fit.band;
    const J = S.joinCircumference('trouser-leg', band);
    const notes = [...fit.notes], warnings = [...fit.warnings];
    const rise = bodyRiseOf(given, m);
    const joinY = rise.cm + B.crotchEaseCm + B.inseamCm; // join line below the waist (pattern)
    // Knee height from the same source as the waist-to-floor, so a measured
    // waist-to-floor never mixes with a knee estimated from height.
    const measuredWtf = isNum(m.waistToFloor);
    const wtf = measuredWtf ? m.waistToFloor : G.waistToFloorFromHeight * m.height;
    const kneeAboveFloor = measuredWtf ? G.kneeCentreShareOfWtf * wtf : G.kneeCentreFromHeight * m.height;
    const kneeFromWaist = wtf - kneeAboveFloor;
    const hemFromWaist = length === 'knee' ? kneeFromWaist + G.kneeHemBelowKneeCm : wtf - G.ankleHemAboveFloorCm;
    const L = hemFromWaist - joinY;
    if (L < G.minLengthCm) {
      return refuse('options.length', L <= 0
        ? `For your measurements a ${length}-length hem (${fmt(hemFromWaist)} cm below the waist) would sit above the trouser-leg join (${fmt(joinY)} cm below the waist), so there is nothing to add. Please re-check your waist-to-floor and body rise, or choose ankle length.`
        : `A ${length} leg would end only ${fmt(L)} cm below the leg join (${fmt(hemFromWaist)} cm below the waist), too short to be worth zipping on. Choose ${length === 'knee' ? 'ankle length' : 'a longer length'}.`);
    }
    const kd = kneeFromWaist - joinY;
    const balloon = shape === 'balloon';
    const Fj = J * B.legFrontShare, Bj = J - Fj;
    const bw = G.backWiderCm;

    // Stations [d, circumference]; the top uses the standard's front/back split.
    let stations, hemCirc, bandCirc = null, panelL = L, slit = 0;
    if (balloon) {
      const Bl = G.balloon;
      bandCirc = length === 'ankle' ? Bl.ankleBand(J) : Bl.kneeBand(J);
      panelL = L - Bl.bandWidthCm + Bl.blousonCm[length];
      hemCirc = Bl.hemFactor * J; // slash-and-spread: the panel widens to the gathered edge
      stations = [[0, J], [panelL, hemCirc]];
      slit = length === 'ankle' ? Bl.slitCm : 0;
    } else {
      const T = G[shape];
      hemCirc = length === 'ankle' ? T.ankleHem(J) : T.kneeHem(J);
      stations = length === 'ankle' && kd > 8 && kd < L - 8 ? [[0, J], [kd, T.knee(J)], [L, hemCirc]] : [[0, J], [L, hemCirc]];
    }
    const widths = (kind) => stations.map(([d, c], i) => {
      if (i === 0) return [d, kind === 'front' ? Fj : Bj];
      // balloon keeps the standard's front/back share all the way down
      if (balloon) return [d, kind === 'front' ? c * B.legFrontShare : c * (1 - B.legFrontShare)];
      return [d, kind === 'front' ? c / 2 - bw : c / 2 + bw];
    });
    const seamOf = (W, lift) => roundCorners(W.map(([d, w], i) => [w / 2, i === W.length - 1 ? d - lift : d]), G.cornerBlendCm);
    const fW = widths('front'), bW = widths('back');
    const Lf = polylineLength(seamOf(fW, 0));
    // True the back seams to the front by lifting the back hem corners.
    const lift = Math.abs(polylineLength(seamOf(bW, 0)) - Lf) < 1e-9 ? 0 : solve((dl) => polylineLength(seamOf(bW, dl)) - Lf, -3, 3, 1e-9);
    if (Math.abs(lift) > 1.2) warnings.push(`The back leg seams needed ${fmt(lift)} cm truing at the hem; check the hem line on the body.`);

    const bandTxt = fit.mode === 'band' ? `band ${band}` : `MTM (joins band ${band})`;
    const mk = (kind) => {
      const isFront = kind === 'front';
      const W = isFront ? fW : bW, dl = isFront ? 0 : lift;
      const sideR = seamOf(W, dl);                       // right (side seam), top -> hem
      const inL = sideR.map(([x, y]) => [-x, y]);        // left (inside leg), mirrored
      const wH = W[W.length - 1][1];
      const hemPts = [];
      const hy = panelL;
      if (Math.abs(dl) < 1e-6) hemPts.push([wH / 2, hy], [-wH / 2, hy]);
      else for (let i = 0; i <= 16; i++) { const x = wH / 2 - (wH * i) / 16; hemPts.push([x, hy - dl * (2 * x / wH) ** 2]); }
      const top = [inL[0], sideR[0]];
      const hemTag = balloon ? 'gather' : 'hem';
      const { outline, segEdge } = assemble([
        { pts: top, tag: 'join' },
        { pts: sideR, tag: 'side' },
        { pts: hemPts, tag: hemTag },
        { pts: inL.slice().reverse(), tag: 'inseam' },
      ]);
      const notches = [[0, 0]];
      const kneeSt = !balloon && stations.length === 3 ? W[1] : null;
      if (kneeSt) {
        const kx = kneeSt[1] / 2, ky = kneeSt[0];
        if (isFront) notches.push([kx, ky], [-kx, ky]); else notches.push([kx, ky - 0.4], [kx, ky + 0.4], [-kx, ky - 0.4], [-kx, ky + 0.4]);
      } else {
        const ky = Math.min(10, panelL / 2), x = (W[0][1] + (wH - W[0][1]) * (ky / panelL)) / 2;
        if (isFront) notches.push([x, ky], [-x, ky]); else notches.push([x, ky - 0.4], [x, ky + 0.4], [-x, ky - 0.4], [-x, ky + 0.4]);
      }
      const marks = [];
      const slitX = slit ? xOnSeam(sideR, panelL - slit) : 0;
      if (slit) { notches.push([slitX, panelL - slit]); marks.push({ type: 'slit', at: [slitX - 1.2, panelL - slit], label: undefined }); }
      // title block just right of the grainline (x = 0), where every leg shape is widest near the top
      const labels = [
        ...titleLabels([1, 4.5], `TROUSER LEG ${isFront ? 'FRONT' : 'BACK'}`, [
          'Cut 2 in each fabric (a pair)',
          `${length} · ${shape} · ${bandTxt}`,
          `Top ${fmt(isFront ? Fj : Bj, 2)} of ${fmt(J)} cm join`,
          balloon ? `Gather hem into ${fmt(bandCirc)} cm band` : `Hem ${fmt(hemCirc)} cm round`,
        ]),
        { text: 'JOIN — zips to the shorts base', at: [-W[0][1] / 2 + 1, 1.1], size: 'small' },
        // along the seams, inside the stitching line wherever the leg tapers
        { text: 'SIDE SEAM', at: [xOnSeam(sideR, Math.min(14, panelL * 0.3)) - 0.6, Math.min(14, panelL * 0.3)], rotate: 90, size: 'small' },
        { text: 'INSIDE LEG', at: [-xOnSeam(sideR, Math.min(22, panelL * 0.55)) + 0.6, Math.min(22, panelL * 0.55)], rotate: -90, size: 'small' },
      ];
      if (kneeSt) labels.push({ text: 'KNEE', at: [kneeSt[1] / 2 - 3, kneeSt[0] - 0.3], size: 'small' });
      if (slit) labels.push({ text: `slit ${slit} cm`, at: [slitX - 4.5, panelL - slit - 0.5], size: 'small' });
      const guides = kneeSt ? [{ kind: 'line', label: '', from: [-kneeSt[1] / 2, kneeSt[0]], to: [kneeSt[1] / 2, kneeSt[0]] }] : [];
      return makePiece({
        id: `trouser-leg/${kind}`, name: `Trouser leg ${kind}`, copies: 2, onFold: false,
        outline, segEdge, allow: { join: SA, side: SA, inseam: SA, hem: HA, gather: SA },
        notches, marks, labels, guides,
        grainline: { from: [0, 3], to: [0, panelL - 3] },
      });
    };
    const pieces = [mk('front'), mk('back')];
    if (balloon) {
      // Band drawn with its length down the page (grain down the fabric, as the
      // layout lays it). y = 0 at the side seam (front end of the slit), round
      // the front to the inside leg, round the back to the side seam again, then
      // (ankle, with a slit) an underlap that the front end buttons over.
      const bwid = G.balloon.bandWidthCm, U = slit ? G.balloon.bandUnderlapCm : 0;
      const Lb = bandCirc + U, cx = bwid / 2;
      const fq = bandCirc * B.legFrontShare;
      const outline = slit ? [[0, 0], [bwid, 0], [bwid, Lb], [0, Lb]] : [[0, 0], [bwid, 0], [bwid, bandCirc], [0, bandCirc]];
      const notches = [[0, fq], [bwid, fq]];
      if (slit) notches.push([0, bandCirc], [bwid, bandCirc]);
      const marks = slit ? [{ type: 'buttonhole', at: [cx, U / 2], angle: 90 }, { type: 'button', at: [cx, bandCirc + U / 2] }] : [];
      const lab = (text, x, y, size) => ({ text, at: [x, y], rotate: 90, ...(size ? { size } : {}) });
      const nm = length === 'ankle' ? 'ANKLE' : 'KNEE';
      pieces.push(makePiece({
        id: 'trouser-leg/band', name: `${length === 'ankle' ? 'Ankle' : 'Knee'} band`, copies: 2, onFold: false,
        outline, segEdge: ['end', 'seam', 'end', 'seam'], allow: { seam: SA, end: SA },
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
    if (isNum(thigh) && J - thigh < B.minThighEaseCm) {
      warnings.push(`The band-${band} leg join (${fmt(J)} cm) leaves only ${fmt(J - thigh)} cm ease round your thigh (${fmt(thigh)} cm) at the top of these legs. Check your thigh measurement or try the next band.`);
    }
    const legTop = edgeLength(pieces[0], 'join') + edgeLength(pieces[1], 'join');

    notes.unshift(
      `Trouser leg extension: ${length} (${fmt(L)} cm below the join, hem ${fmt(hemFromWaist)} cm below the waist), ${shape}. Top edge exactly ${fmt(J)} cm — the band-${band} trouser-leg join — as ${fmt(Fj, 2)} cm front + ${fmt(Bj, 2)} cm back, matching every SZUGAR shorts base.`,
      balloon
        ? `Balloon: slash-and-spread from ${fmt(J)} cm at the join to ${fmt(hemCirc)} cm at the lower edge, with ${fmt(G.balloon.blousonCm[length])} cm extra length that puffs over the band, gathered (about ${fmt(hemCirc / bandCirc, 1)} : 1) into a ${fmt(bandCirc)} cm ${length} band, ${fmt(G.balloon.bandWidthCm)} cm wide.${slit ? ` The side seams stay open ${slit} cm above the band so the foot passes through; the band's front end laps ${fmt(G.balloon.bandUnderlapCm)} cm over an underlap and closes with a link button (a button on each face joined by a thread shank), so it fastens on either face.` : ' The band is a closed loop (the foot passes through it).'}`
        : `Leg circumference ${fmt(J)} cm at the join${stations.length === 3 ? `, ${fmt(stations[1][1])} cm at the knee` : ''}, ${fmt(hemCirc)} cm at the hem; below the join the back is ${fmt(2 * bw)} cm wider than the front, with the crease (grainline) in the middle of each piece.`,
      Math.abs(lift) > 0.005 ? `Back hem corners ${lift > 0 ? 'raised' : 'lowered'} ${fmt(Math.abs(lift), 2)} cm so the back side seam and inside leg are the same length as the front.` : 'Front and back seams are the same length.',
      faceNote(),
      balloon ? `Seam allowance ${fmt(SA)} cm, including the gathered edge.` : `Seam allowance ${fmt(SA)} cm, hem allowance ${fmt(HA)} cm (bagged hem: stitch the layers together at the hem line, level, then trim to 1 cm).`,
    );
    // Balloon in 3D: the spread panel, its blouson puff just above the band
    // (the gathered edge, hemCirc), then the band.
    const bwd = G.balloon.bandWidthCm;
    const rings = balloon
      ? [{ d: 0, circ: J }, { d: r1((L - bwd) * 0.5), circ: r2(J + (hemCirc - J) * 0.5) }, { d: r1(Math.max((L - bwd) * 0.6, L - bwd - 3)), circ: r2(hemCirc) },
        { d: r1(L - bwd), circ: r2(bandCirc) }, { d: r2(L), circ: r2(bandCirc) }]
      : stations.map(([d, c]) => ({ d: r2(d), circ: r2(c) }));
    const draft = {
      kind: 'trouser-leg', label: `Trouser legs (${length}, ${shape})`, band, fitMode: fit.mode, draftGirths: { waist: fit.girths.waist, hip: fit.girths.hip },
      options: { length, shape }, pieces, reversible: true,
      joins: [joinInfo('trouser-leg', 'attaches', band, { frontCm: r2(Fj), backCm: r2(Bj), perLeg: true })],
      adjusters: [],
      summary: {
        joinCm: J, joinMeasuredCm: r2(legTop), lengthCm: r2(L), hemFromWaistCm: r2(hemFromWaist),
        kneeCm: stations.length === 3 ? r2(stations[1][1]) : null, hemCm: r2(balloon ? bandCirc : hemCirc),
        bandCm: bandCirc ? r2(bandCirc) : null, gatheredEdgeCm: balloon ? r2(hemCirc) : null, bandUnderlapCm: balloon && slit ? G.balloon.bandUnderlapCm : null,
        backHemTrueCm: r2(lift), slitCm: slit, thighCm: isNum(m.thigh) ? r1(m.thigh) : null,
      },
      shape3d: { type: 'leg', anchor: 'join:trouser-leg', shape, rings },
      notes, warnings,
    };
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The trouser legs could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
