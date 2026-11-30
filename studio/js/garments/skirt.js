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
  LOWER_FIT, addSideVent, capDarts, ventSpec, waistNotes, widthAtY, cbOpeningSpec, extensionFitNote,
} from './common.js';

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
    const cb = cbOpeningSpec({ frontW: widthAtY(fr.h.outline, footY), backW: widthAtY(bk.h.outline, footY), bodyHip, footY: vent.depthCm, hipY: m.hipDepth });
    const zipLen = cb.zip ? Math.min(B.zipLengthCm, m.hipDepth + B.zipBelowHipCm - C.cbDropCm, joinY - C.cbDropCm - 4) : 0;
    const bandTxt = fit.mode === 'band' ? `band ${band}` : `made to measure (joins band ${band})`;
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
      const gx = Math.max(4, w * 0.7);
      // dart caps: each waist dart is pressed towards the centre and the waist trued across it
      const capped = capDarts(h.outline, h.segEdge.map(tagMap), h.darts);
      const v = addSideVent(capped.outline, capped.segEdge, { depthCm: vent.depthCm, lapCm: isFront ? vent.lapCm : 0, takeIn: isFront ? { perSideCm: A.takesInCm / 2, spacingCm: A.spacingCm } : null });
      guides.push(...v.positionGuides);
      if (isFront) notches.push(v.foot); else notches.push([v.foot[0], v.foot[1] - 0.4], [v.foot[0], v.foot[1] + 0.4]);
      labels.push({ text: isFront ? `LAP · vent ${fmt(vent.depthCm)} cm` : `VENT ${fmt(vent.depthCm)} cm`, at: [v.top[0] - (isFront ? 0.3 : 0.9), v.top[1] + 1.2], rotate: 90, size: 'small' });
      return makePiece({
        id: `skirt-base/${kind}`, name: isFront ? 'Skirt base front' : 'Skirt base back', copies: isFront ? 1 : 2, onFold: isFront,
        outline: v.outline, segEdge: v.segEdge,
        allow: { waist: SA, side: SA, join: SA, centre: isFront ? 0 : SA, vent: SA, lapTop: SA },
        darts: capped.darts.map((d) => ({ ...d, edge: 'waist' })), notches, labels, guides,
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
    const joinCm = 2 * (edgeLength(frontP, 'join') + edgeLength(backP, 'join'));
    const pieces = [frontP, backP,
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

    const draft = {
      kind: 'skirt-base', label: 'Skirt base', band, fitMode: fit.mode, draftGirths: { waist: Wg, hip: Hg },
      pieces, reversible: true,
      joins: [joinInfo('skirt-length', 'provides', band, { frontCm: r2(2 * jq.front), backCm: r2(2 * jq.back) })],
      adjusters: [waistTabsAdjuster(vent, cb)],
      summary: {
        waistCm: r2(waistCm), hipCm: r2(2 * (frontHip + backHip)), joinCm: J, joinMeasuredCm: r2(joinCm),
        lengthCm: joinY, hipDepthCm: m.hipDepth, waistbandWidthCm: wbW, waistbandLengthCm: r2(wbTotal), waistSmallestCm: r2(waistCm - 10),
        ventDepthCm: r1(vent.depthCm), cbZipCm: r1(zipLen), pullOnCm: cb.pullOnCm,
        hipEaseCm: fit.mode === 'band' ? { atBandTop: B.hipEaseCm, atBandBottom: B.hipEaseCm + S.ADJUST_RANGE_CM } : { asDrafted: B.hipEaseCm + S.ADJUST_RANGE_CM / 2 },
        sideFlareFrontCm: r2(fr.f), sideFlareBackCm: r2(bk.f),
        dartsPerPiece: { front: frontP.darts.length, back: backP.darts.length },
      },
      shape3d: {
        type: 'tube', anchor: 'waist', waistbandCm: wbW,
        rings: [{ d: 0, circ: r2(waistCm) }, { d: m.hipDepth, circ: r2(Hd) }, { d: joinY, circ: J }],
      },
      notes, warnings,
    };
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
