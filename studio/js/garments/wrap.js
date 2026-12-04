// garments/wrap.js — the SZUGAR wrap extension (Fit Standard 0.2, kind 'wrap-extension').
//
// The Lode wrap: one panel that zips on all the way round a skirt base's wrap zip (a curved line,
// lowest at the gather hip, highest diametrically opposite) and gathers to the gather hip, where both
// ends meet on the clasp post. This drafter is the single source of the panel outline: the offline
// drape bake reads exportOutline(draft), never a copy of these numbers.
//
// The panel is a cone hanging from the zip ring with a 7° flare (half-angle), so its flat pattern is
// an annular sector of 360° × sin 7° ≈ 44°, symmetric about its centre line:
//   * top edge: the zip length of the band (JOINS["wrap-zip"]), flat (no fullness) except a 36 cm
//     pleat zone centred on the clasp: 18 cm at each end of the panel, pleats mirrored on both ends.
//     Shallow: 4 pleats × 5 cm intake, stitched down 6 cm then released. Deep: 6 × 5.5 cm, stitched
//     8 cm. Each pleat is let in as a strip from the top to the hem (slash and spread parallel), so
//     the fullness it releases runs on into the drape; the zip tape takes the top with the pleats
//     closed, so the top edge still zips onto exactly the zip length;
//   * an equal drop below the zip at every point (both ends, front, back, centre), so the hem runs
//     parallel to the curved seam and falls lower under the gather by the zip's rise;
//   * pick-ups 26 cm (shallow) or 32 cm (deep) below the top on both ends: a thread loop inside the
//     rolled edge carrying a small eyelet tab; the front one is lifted to the clasp post, the back
//     one stays tucked in the rolled edge;
//   * both open ends and the hem are rolled 2 mm towards the side-2 (graphite) face;
//   * both ends carry a zip pin, so either end starts either half-zip (the wrap reverses).
// The grain runs round the body (the panel is cut railroaded): the panel is longer than a cloth
// width is wide, and the symmetric panel stays symmetric on the grain.
//
// Pure ES module. Units: cm.

import {
  standard as S, prepareModule, makePiece, refuse, fmt, r1, r2, titleLabels, LOWER_FIT, extensionFitNote, joinInfo,
} from './common.js';
import { design3d } from '../design-spec.js';

export const WRAP_DEFAULTS = Object.freeze({
  flareDeg: 7,                 // cone half-angle: the flat sector is 360° × sin 7°
  dropCm: 60,                  // below the zip, everywhere round the panel
  pleatZoneEachCm: 18,         // pleat zone at each end (36 cm centred on the clasp)
  fullness: Object.freeze({
    shallow: Object.freeze({ perEnd: 2, intakeCm: 5, stitchedCm: 6, pickupCm: 26 }),
    deep: Object.freeze({ perEnd: 3, intakeCm: 5.5, stitchedCm: 8, pickupCm: 32 }),
  }),
  notchEveryCm: 10,            // zip notches along the top edge (measured with the pleats closed)
  rolledEdgeCm: 1,             // allowance on the rolled open ends and hem (rolled 2 mm to side 2)
  tab: Object.freeze({ widthCm: 2.5, lengthCm: 4.5 }), // flat eyelet tab: both ends and both pick-ups
  sampleCm: 1.5,               // arc sampling on the curved edges
});

const REQUIRED = ['waist', 'hip', 'height', 'hipDepth'];
const GIRTHS = ['waist', 'hip'];
const DEG = Math.PI / 180;

/** The resolved wrap cut (garments/index.js passes `design`; with none, the Lode default). */
function wrapCut(design) {
  const g = design && design.gather ? design.gather : {};
  return {
    side: g.side === 'right' ? 'right' : 'left',
    fullness: g.fullness === 'deep' ? 'deep' : 'shallow',
    clasp: design && design.clasp === 'none' ? 'none' : 'branch',
  };
}

/**
 * The flat panel for a zip length (cm) and fullness: every number the drafter, the bake and the
 * tests read. Coordinates: the sector's apex at the origin, its centre line down +y.
 */
export function panelGeometry(zipCm, fullness = 'shallow', opts = {}) {
  const W = WRAP_DEFAULTS;
  const F = W.fullness[fullness] || W.fullness.shallow;
  const drop = opts.dropCm || W.dropCm;
  const theta = 2 * Math.PI * Math.sin(W.flareDeg * DEG);   // sector angle (rad)
  const r0 = zipCm / theta, r1o = r0 + drop;
  // pleats: positions along the closed top edge, measured from each end, inside the 18 cm zone
  const step = W.pleatZoneEachCm / F.perEnd;
  const fromEnd = Array.from({ length: F.perEnd }, (_, k) => r2(step * (k + 0.5)));
  const pleats = [
    ...fromEnd.map((s) => ({ end: 'A', fromEndCm: s, sZipCm: s })),
    ...fromEnd.map((s) => ({ end: 'B', fromEndCm: s, sZipCm: zipCm - s })),
  ].sort((a, b) => a.sZipCm - b.sZipCm).map((p) => ({ ...p, phi: -theta / 2 + p.sZipCm / r0, intakeCm: F.intakeCm, stitchedCm: F.stitchedCm }));
  const tang = (phi) => [Math.cos(phi), -Math.sin(phi)];
  const offset = (phi, inclusive) => {
    let o = [0, 0];
    for (const p of pleats) if (p.phi < phi - 1e-12 || (inclusive && Math.abs(p.phi - phi) <= 1e-12)) { const t = tang(p.phi); o = [o[0] + p.intakeCm * t[0], o[1] + p.intakeCm * t[1]]; }
    return o;
  };
  const at = (r, phi, inclusive = false) => { const o = offset(phi, inclusive); return [r * Math.sin(phi) + o[0], r * Math.cos(phi) + o[1]]; };
  // an arc at radius r from phi a to b, with the pleat jumps (the strip's two edges) on the way
  const arc = (r, a, b) => {
    const dir = Math.sign(b - a);
    const cuts = pleats.map((p) => p.phi).filter((q) => (q - a) * dir > 1e-12 && (b - q) * dir > 1e-12);
    const n = Math.max(8, Math.ceil((Math.abs(b - a) * r) / W.sampleCm));
    const phis = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    const all = [...phis.filter((q) => !cuts.some((c) => Math.abs(c - q) < 1e-9)), ...cuts].sort((u, v) => (u - v) * dir);
    const out = [];
    for (const q of all) {
      if (cuts.some((c) => Math.abs(c - q) <= 1e-12)) out.push({ p: at(r, q, dir < 0), phi: q }, { p: at(r, q, dir > 0), phi: q });
      else out.push({ p: at(r, q), phi: q });
    }
    return out;
  };
  const top = arc(r0, -theta / 2, theta / 2).map((q) => ({ x: q.p[0], y: q.p[1], sZipCm: r2((q.phi + theta / 2) * r0) }));
  const hem = arc(r1o, theta / 2, -theta / 2).map((q) => ({ x: q.p[0], y: q.p[1] }));
  const endB = [at(r0, theta / 2), at(r1o, theta / 2)];
  const endA = [at(r1o, -theta / 2), at(r0, -theta / 2)];
  const topCut = top.reduce((t, q, i) => (i ? t + Math.hypot(q.x - top[i - 1].x, q.y - top[i - 1].y) : 0), 0);
  const strip = (p) => ({
    end: p.end, fromEndCm: p.fromEndCm, sZipCm: r2(p.sZipCm), intakeCm: p.intakeCm, stitchedCm: p.stitchedCm,
    fold: [at(r0, p.phi, false), at(r1o, p.phi, false)], to: [at(r0, p.phi, true), at(r1o, p.phi, true)],
    stitch: [at(r0 + p.stitchedCm, p.phi, false), at(r0 + p.stitchedCm, p.phi, true)],
  });
  const pickups = ['A', 'B'].map((end) => ({ end, belowTopCm: F.pickupCm, at: at(r0 + F.pickupCm, end === 'A' ? -theta / 2 : theta / 2) }));
  const notches = [];
  for (let s = W.notchEveryCm; s < zipCm - 1; s += W.notchEveryCm) {
    const phi = -theta / 2 + s / r0;
    notches.push({ sZipCm: s, at: at(r0, phi, pleats.some((p) => Math.abs(p.phi - phi) < 1e-9)) });
  }
  return {
    zipCm: r2(zipCm), fullness, flareDeg: W.flareDeg, sectorDeg: r2(theta / DEG), r0Cm: r2(r0), dropCm: drop,
    topCutCm: r2(topCut), topRatio: r2(topCut / zipCm), pleatZoneCm: { eachEnd: W.pleatZoneEachCm, total: 2 * W.pleatZoneEachCm },
    pleats: pleats.map(strip), pickups, notches, top, hem, endA, endB,
    lengthsCm: { front: drop, back: drop, ends: drop, centre: drop },
  };
}

/**
 * The panel outline for the drape bake (C2b): the flat sector in cm with its top edge's zip
 * positions, the pleat strips, the pick-ups, the lengths. Takes a wrap draft (or its shape3d).
 */
export function exportOutline(draft) {
  const s3 = draft && draft.shape3d ? draft.shape3d : draft;
  const w = s3 && s3.wrap;
  if (!w) return null;
  const g = panelGeometry(w.zipCm, w.fullness, { dropCm: w.dropCm });
  return {
    units: 'cm', side: w.side, fullness: w.fullness, zipCm: g.zipCm, flareDeg: g.flareDeg, sectorDeg: g.sectorDeg, r0Cm: g.r0Cm, dropCm: g.dropCm,
    topCutCm: g.topCutCm, topRatio: g.topRatio, pleatZoneCm: g.pleatZoneCm,
    top: g.top.map((q) => ({ x: r2(q.x), y: r2(q.y), sZipCm: q.sZipCm })),
    hem: g.hem.map((q) => [r2(q.x), r2(q.y)]),
    ends: { A: { role: 'front', points: g.endA.map((p) => p.map(r2)) }, B: { role: 'back', points: g.endB.map((p) => p.map(r2)) } },
    outline: [...g.top.map((q) => [r2(q.x), r2(q.y)]), ...g.endB.slice(1).map((p) => p.map(r2)), ...g.hem.slice(1).map((q) => [r2(q.x), r2(q.y)]), ...g.endA.slice(1, -1).map((p) => p.map(r2))],
    pleats: g.pleats.map((p) => ({ end: p.end, fromEndCm: p.fromEndCm, sZipCm: p.sZipCm, intakeCm: p.intakeCm, stitchedCm: p.stitchedCm })),
    pickups: g.pickups.map((p) => ({ end: p.end, belowTopCm: p.belowTopCm, at: p.at.map(r2), lifted: p.end === 'A' })),
    lengthsCm: { ...g.lengthsCm }, hemDropUnderGatherCm: w.hemDropUnderGatherCm,
  };
}

export function draftWrap(input) {
  try {
    const P = prepareModule(input, { required: REQUIRED, girthKeys: GIRTHS, fitOptions: LOWER_FIT });
    if (!P.ok) return P;
    const { m, fit, SA } = P;
    const W = WRAP_DEFAULTS;
    const band = fit.band;
    const Z = S.joinCircumference('wrap-zip', band);
    if (!Z) return refuse('fit.band', 'The wrap zip has no length for this band.');
    const design = input.design && typeof input.design === 'object' ? input.design : null;
    const cut = wrapCut(design);
    const F = W.fullness[cut.fullness];
    const g = panelGeometry(Z, cut.fullness);
    const J = S.JOINS['wrap-zip'];
    // the zip's rise on this body: low point 3 cm below the hip line, high point 7.5 cm below the waist
    const riseCm = r1(m.hipDepth + J.hipDropCm - J.waistDropCm);

    // rotate a quarter turn so the panel's length runs down the page (railroaded: the grain runs
    // round the body); the sector is symmetric, so the pattern is the same for either gather side
    const R = ([x, y]) => [-y, x];
    const outline = [], segEdge = [];
    const push = (pts, tag) => { for (const p of pts) { outline.push(R(p)); segEdge.push(tag); } };
    push(g.top.map((q) => [q.x, q.y]).slice(0, -1), 'top');
    push(g.endB.slice(0, -1), 'endB');
    push(g.hem.map((q) => [q.x, q.y]).slice(0, -1), 'hem');
    push(g.endA.slice(0, -1), 'endA');
    const guides = [], labels = [], marks = [], notches = [];
    for (const [k, p] of g.pleats.entries()) {
      guides.push({ kind: 'line', label: k === 0 ? 'fold' : '', from: R(p.fold[0]), to: R(p.fold[1]) });
      guides.push({ kind: 'line', label: k === 0 ? 'to' : '', from: R(p.to[0]), to: R(p.to[1]) });
      guides.push({ kind: 'line', label: '', from: R(p.stitch[0]), to: R(p.stitch[1]) });
    }
    for (const n of g.notches) notches.push(R(n.at));
    for (const p of g.pickups) { marks.push({ type: 'position', at: R(p.at), label: p.end === 'A' ? 'pick-up: lifted to the clasp' : 'pick-up: tucked in the rolled edge' }); notches.push(R(p.at)); }
    // centre line (the panel's symmetry line: the high point, opposite the clasp)
    const cTop = R([0, g.r0Cm]), cHem = R([0, g.r0Cm + g.dropCm]);
    const midIdx = Math.floor(g.top.length / 2);
    const cTopP = R([g.top[midIdx].x, g.top[midIdx].y]);
    guides.push({ kind: 'line', label: 'centre line: high point of the zip', from: cTopP, to: [cTopP[0] - g.dropCm, cTopP[1]] });
    void cTop; void cHem;
    // grainline round the body: along the page (the chord direction), inside the panel
    const yMid = g.r0Cm + 0.55 * g.dropCm;
    const halfW = 0.45 * yMid * Math.tan((g.sectorDeg * DEG) / 2);
    const grain = { from: R([-halfW, yMid]), to: R([halfW, yMid]) };
    const tx = R([-halfW * 0.8, g.r0Cm + 0.2 * g.dropCm]);
    const bandTxt = fit.mode === 'band' ? `band ${band}` : `made to measure (joins band ${band})`;
    labels.push(...titleLabels([tx[0] - 6, tx[1]], 'WRAP PANEL', [
      'Cut 1 in each fabric, or once in woven double cloth',
      `${cut.fullness} · gathers to the ${cut.side} hip · ${bandTxt}`,
      `Top ${fmt(g.topCutCm)} cm cut, ${fmt(Z)} cm with the pleats closed (the wrap zip)`,
      `Drop ${fmt(g.dropCm)} cm below the zip all round · grain runs round the body`,
    ]));
    labels.push({ text: 'END A (front): pin, end tab, pick-up lifted', at: R([g.endA[1][0] + 1.5, g.endA[1][1] + 6]), size: 'small', rotate: 90 });
    labels.push({ text: 'END B (back): pin, end tab, pick-up tucked', at: R([g.endB[0][0] - 1.5, g.endB[0][1] + 6]), size: 'small', rotate: 90 });
    labels.push({ text: 'TOP: zips onto the wrap zip, pleats closed', at: R([g.top[midIdx].x - 25, g.top[midIdx].y + 1.2]), size: 'small', rotate: 90 });
    const panel = makePiece({
      id: 'wrap-extension/panel', name: 'Wrap panel', copies: 1, onFold: false,
      outline, segEdge, allow: { top: SA, endA: W.rolledEdgeCm, endB: W.rolledEdgeCm, hem: W.rolledEdgeCm },
      notches, marks, labels, guides, grainline: grain,
    });
    const T = W.tab;
    const tab = makePiece({
      id: 'wrap-extension/eyelet-tab', name: 'Eyelet tab', copies: 4,
      outline: [[0, 0], [T.widthCm, 0], [T.widthCm, T.lengthCm], [0, T.lengthCm]], segEdge: ['end', 'edge', 'loop', 'edge2'],
      allow: { end: SA, edge: 0.6, loop: 0.6, edge2: 0.6 },
      marks: [{ type: 'eyelet', at: [T.widthCm / 2, T.lengthCm - 1.2] }],
      labels: [{ text: 'EYELET TAB · cut 4', at: [0.4, 0.6], rotate: 90, size: 'small' }],
      grainline: { from: [T.widthCm - 0.5, 0.8], to: [T.widthCm - 0.5, T.lengthCm - 0.8] },
    });
    const notes = [
      extensionFitNote(fit, 'skirt base cut with a wrap zip', Z),
      `Wrap panel: a cone hanging from the wrap zip with a ${W.flareDeg}° flare, so it lies flat as a ${fmt(g.sectorDeg)}° sector, symmetric about its centre line (the zip's high point, opposite the clasp). It drops ${fmt(g.dropCm)} cm below the zip at every point, so the hem runs parallel to the curved seam and falls about ${fmt(riseCm)} cm lower under the gather than at the high point.`,
      `Top edge ${fmt(g.topCutCm)} cm as cut (${fmt(g.topRatio, 2)} × the zip): flat except the 36 cm round the clasp, where ${2 * F.perEnd} pleats, ${F.perEnd} at each end, take in ${fmt(F.intakeCm)} cm each. Fold each pleat ('fold' to 'to'), stitch it closed ${fmt(F.stitchedCm)} cm down (the short cross line) and let it open below, so its fullness falls into the drape. With the pleats closed the top is exactly the ${fmt(Z)} cm wrap zip; notches every ${W.notchEveryCm} cm match the zip.`,
      `Ends: each end carries a zip pin, so either end starts either half-zip and the wrap turns over to its second face with the same hem and opening. A flat eyelet tab is caught at the top of each end, and a thread loop ${fmt(F.pickupCm)} cm below the top of each end, inside the rolled edge, carries another; the front one is lifted onto the clasp post, which pulls the folds diagonally, and the back one stays tucked in the rolled edge.`,
      `The open ends and the hem are rolled 2 mm towards side 2, so with side 2 out the edge is clean and with side 1 out a fine line of side 2 shows. Allowance ${fmt(W.rolledEdgeCm)} cm on the rolled edges and ${fmt(SA)} cm on the top edge (the zip tape).`,
      'Cloth: a woven double cloth (lamé face, satin back) hangs best; if two layers are bagged instead, tack them together at each pleat release and every 15 cm along the hem so they do not drift apart. The grain runs round the body: the panel is longer than a cloth width.',
      'On and off: take the plaque off the clasp post, start both halves at the low point under the tongue, close the front half to the high point, then the back half, slip the end tabs and the front pick-up tab onto the post and click the plaque on. Easiest before stepping in.',
    ];
    const zipInfo = joinInfo('wrap-zip', 'attaches', band, { hip: cut.side, halves: 2, halfCm: r2(Z / 2) });
    const draft = {
      kind: 'wrap-extension', label: 'Wrap', band, fitMode: fit.mode, draftGirths: { waist: fit.girths.waist, hip: fit.girths.hip },
      pieces: [panel, tab], reversible: true,
      joins: [zipInfo], adjusters: [],
      summary: {
        zipCm: Z, side: cut.side, fullness: cut.fullness, clasp: cut.clasp, topCutCm: g.topCutCm, topRatio: g.topRatio,
        pleats: 2 * F.perEnd, pleatIntakeCm: F.intakeCm, stitchedCm: F.stitchedCm, pickupCm: F.pickupCm,
        sectorDeg: g.sectorDeg, flareDeg: W.flareDeg, dropCm: g.dropCm, lengthsCm: { ...g.lengthsCm }, hemDropUnderGatherCm: riseCm,
      },
      shape3d: {
        type: 'wrap', anchor: 'join:wrap-zip', side: cut.side, fullness: cut.fullness, clasp: cut.clasp, rendering: 'simplified',
        zipCm: Z, lengthsCm: { ...g.lengthsCm }, pickupCm: F.pickupCm,
        wrap: {
          side: cut.side, fullness: cut.fullness, zipCm: Z, dropCm: g.dropCm, flareDeg: W.flareDeg, sectorDeg: g.sectorDeg, topCutCm: g.topCutCm,
          pleatZoneCm: g.pleatZoneCm, pleats: g.pleats.map((p) => ({ end: p.end, fromEndCm: p.fromEndCm, sZipCm: p.sZipCm, intakeCm: p.intakeCm, stitchedCm: p.stitchedCm })),
          pickups: g.pickups.map((p) => ({ end: p.end, belowTopCm: p.belowTopCm, lifted: p.end === 'A' })), hemDropUnderGatherCm: riseCm,
        },
      },
      notes, warnings: [...fit.warnings.filter(() => false)],
      designPending: [],
    };
    draft.shape3d.design = design3d('wrap-extension', { gather: { side: cut.side, fullness: cut.fullness }, clasp: cut.clasp }, { J: Z }, input.drape);
    return { ok: true, draft };
  } catch (err) {
    return { ok: false, reason: `The wrap could not be drafted with these settings (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
