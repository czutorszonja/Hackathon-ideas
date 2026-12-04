// hero.js — the SZUGAR hero look, Lode (BUILD §2, contract C4). Pure data, no DOM: the
// Studio's sample, the assembly code, the assistant and the tests read it.
//
// Lode: a held silver one-shoulder bodice and a crisp silver mini base, plus a fluid wrap that zips
// on along the base's curved seam (the Fit Standard 0.2 wrap zip) and gathers to the wearer's left
// hip under one branching clasp. Only the wrap is reversible (silver face, graphite face).
//
// Sides (BUILD §2.1): x > 0 is the wearer's left. In the design spec `asym.side` names the side that
// is lowered or bare, so a one-shoulder bodice with asym.side 'left' and asym.strapless true leaves
// the wearer's LEFT shoulder bare and covers the wearer's RIGHT shoulder (COVERED_RIGHT below).

import { DISPLAY_FIGURE } from './display-figure.js';

/** The asym.side that covers the wearer's right shoulder (the bare side is the one named). */
export const COVERED_RIGHT = Object.freeze({ asymSide: 'left', bareShoulder: 'left', coveredShoulder: 'right' });

/** The sample figure is the display figure (display-figure.js exports no SAMPLE_FIGURE). */
export const SAMPLE_FIGURE = DISPLAY_FIGURE;

const SILVER_HELD = { side1: { colour: 'silver', finish: 'duchess' }, side2: { colour: 'graphite', finish: 'satin' } };

const BODICE = {
  kind: 'bodice',
  cut: {
    body: { length: 'waist', fit: 'bodycon', closure: 'back-zip', waistLap: true },
    asym: { side: COVERED_RIGHT.asymSide, strapless: true },
    shoulder: { style: 'none' },
  },
  faces: { ...SILVER_HELD, edges: 'clean' },
  drape: 'crisp',
  reversible: false,
};
const BASE = {
  kind: 'skirt-base',
  cut: { wrapZip: 'left', hemLip: true },
  faces: { ...SILVER_HELD },
  drape: 'crisp',
  reversible: false,
};
const WRAP = {
  kind: 'wrap-extension',
  cut: { gather: { side: 'left', fullness: 'shallow' }, clasp: 'branch' },
  faces: { side1: { colour: 'silver', finish: 'lame' }, side2: { colour: 'graphite', finish: 'satin' } },
  drape: 'fluid',
  reversible: true,
};

const deep = (o) => JSON.parse(JSON.stringify(o));
const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };

/** The make_design JSON of Lode (mode create, scope new). */
export const LODE_DESIGN = freeze({
  name: 'Lode',
  brief: {
    concept: 'A silver one-shoulder mini with a wrap that zips on and gathers to one hip under a branching clasp.',
    silhouette: 'Fitted one-shoulder bodice, short crisp skirt; a fluid wrap spirals from the covered right shoulder to the gather at the left hip.',
    construction: 'Wrap zip on the mini base, lowest at the left hip; the wrap zips on along it and gathers to the clasp post.',
    fabric: 'Silver duchess satin for the bodice and mini, silver lame for the wrap, graphite satin on the reverse.',
  },
  note: 'Bodice and mini are one-faced and held; the wrap is fluid and reversible, silver or graphite face out.',
  pieces: [deep(BODICE), deep(BASE), deep(WRAP)],
});
export const LODE_DESIGN_JSON = JSON.stringify(LODE_DESIGN);

/** The mini alone (bodice and base): way 1 of §2.5. */
export const LODE_MINI_DESIGN = freeze({ ...deep(LODE_DESIGN), name: 'Lode mini', pieces: [deep(BODICE), deep(BASE)] });

/** The pieces in the look, with the piece details of BUILD §2.6. */
export const LODE_PIECES = freeze([
  { id: 'lode-bodice', name: 'Lode bodice', kind: 'bodice', reversible: false, faces: ['Silver face'], finishes: { side1: 'duchess' }, detail: "One shoulder, covered on the wearer's right. Clean neckline." },
  { id: 'lode-mini-base', name: 'Lode mini base', kind: 'skirt-base', reversible: false, faces: ['Silver face'], finishes: { side1: 'duchess' }, detail: "Short skirt. Its curved seam ends in the clasp at the wearer's left hip.", hardware: ['vein-clasp'] },
  { id: 'lode-wrap', name: 'Lode wrap', kind: 'wrap-extension', reversible: true, faces: ['Silver face', 'Graphite face'], finishes: { side1: 'lame', side2: 'satin' }, detail: 'Zips on along the curved seam and gathers to the clasp. Two faces.' },
  { id: 'vein-clasp', name: 'Vein clasp', kind: 'hardware', reversible: false, faces: [], finishes: {}, detail: "Ends the curved seam; holds the wrap's ends when it is on.", listedUnder: 'lode-mini-base' },
]);

/** The shelf: other wraps for the swap; the right-hip one is refused on this mini (code side). */
export const LODE_SHELF = freeze([
  { id: 'lode-wrap', name: 'Lode wrap', kind: 'wrap-extension', cut: deep(WRAP.cut), compatible: true },
  { id: 'lode-wrap-deep', name: 'Lode wrap, deep', kind: 'wrap-extension', cut: { gather: { side: 'left', fullness: 'deep' }, clasp: 'branch' }, compatible: true },
  { id: 'lode-wrap-right', name: 'Lode wrap, right hip', kind: 'wrap-extension', cut: { gather: { side: 'right', fullness: 'shallow' }, clasp: 'branch' }, compatible: false, code: 'side', reason: "This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip." },
]);

/** The prefilled sample brief (the visitor's own voice) and the empty-brief placeholder. */
export const SAMPLE_BRIEF = 'A silver one-shoulder mini with a clean neckline and a short finished skirt, plus a wrap that zips on and gathers to my left hip under a small branching clasp. Graphite satin on the reverse.';
export const BRIEF_PLACEHOLDER = 'For example: a black linen day dress with a square neck';
export const LOOK_LINE = "A silver one-shoulder mini. A wrap zips on along its curved seam and gathers to the wearer's left hip under a branching clasp.";

/** Status lines (BUILD §2.6). */
export const NOTES = freeze({
  afterCreate: "The curved seam runs from the wearer's right waist down to the clasp at the left hip. The wrap zips on there.",
  afterAttach: "Wrap zipped on along the curved seam. The clasp gathers it at the wearer's left hip; the lifted front edge pulls the folds diagonally.",
  afterAttachSimplified: "Wrap zipped on along the curved seam. Simplified preview: the draped folds aren't shown.",
  firstReverse: 'Same wrap, second face.',
  reverse: { graphite: 'Graphite face out.', silver: 'Silver face out.' },
  oneFace: 'This piece has one face.',
  claspJoins: 'Both ends of the wrap meet on the clasp post.',
  gatherMoved: (side = 'right') => (side === 'right'
    ? "Gather moved to the wearer's right hip: the wrap is recut and the mini's seam now runs the other way. Neckline kept, so shoulder and gather are both on the right."
    : "Gather moved to the wearer's left hip: the wrap is recut and the mini's seam now runs the other way. Neckline kept: the shoulder is covered on the right, the gather on the left."),
  remove: 'Back to the mini. The wrap waits under Can attach.',
  save: 'Saved. Reopen it from Your looks.',
  deepest: 'This is the deepest prepared drape. Deeper fullness can be drafted, but it cannot be shown as draped on screen yet.',
  patternsOnly: 'The one-shoulder bodice is still a 3D concept here, so "Make this look" offers the mini base and wrap patterns only.',
});

/** The two design edits of §2.5, as make_design patches on LODE_DESIGN (pieces: 0 bodice, 1 base, 2 wrap). */
export const LODE_EDITS = freeze({
  moveGather: (side = 'right') => ({ scope: 'silhouette', patches: [{ index: 2, cut: { gather: { side } } }, { index: 1, cut: { wrapZip: side } }] }),
  deepen: { scope: 'proportion', patches: [{ index: 2, cut: { gather: { fullness: 'deep' } } }] },
});

/** The prepared-drape key of a wrap (drapes manifest C9): band, gather side and fullness, e.g. "A-left-shallow". */
export function drapeKey(band, wrapCut) {
  const g = (wrapCut && wrapCut.gather) || {};
  return `${band}-${g.side === 'right' ? 'right' : 'left'}-${g.fullness === 'deep' ? 'deep' : 'shallow'}`;
}
