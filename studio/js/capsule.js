// capsule.js — the SZUGAR capsule (scratch/hero/capsule/BUILD-CAPSULE.md §1, contract K1).
// Pure data, no DOM. Twelve reversible everyday pieces in matte wool crepe that zip and snap into
// 47 garments: "12 pieces. 47 garments."
//
// Every piece uses the six existing kinds with fields drafted as real patterns: no new join,
// drafter, verb or enum. Cut rules (BUILD-CAPSULE §1.3): never a sleeve.shape unless
// profile 'custom' (only the bell); never a leg.shape above the straight multiples except the wide
// legs at exactly their values; profile and leg silhouette always explicit. The uids are stable:
// the shelf, the walkthrough, saved looks and the tests use them.
//
// Read by app.js loadSample('capsule') (the Studio's prepared example), the capsule draw path,
// copy.js (SAMPLE_BRIEF), design-dock.js and the render scripts (CHECK_OUTFITS).

import { DISPLAY_FIGURE } from './display-figure.js';

const crepe = (side1, side2) => ({ side1: { colour: side1, finish: 'crepe' }, side2: { colour: side2, finish: 'crepe' }, edges: 'clean' });
const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const deep = (o) => JSON.parse(JSON.stringify(o));

/** The headline and the line under it (BUILD-CAPSULE §1.1). */
export const HEADLINE = 'A few pieces. Endless outfits.';
/** What the twelve basics make between them, over the chart of all 47. */
export const CAPSULE_COUNT = '12 pieces, 47 garments';
export const LOOK_LINE = 'Everyday pieces that zip and snap together. Take off a length, zip on a new shape. Every piece turns inside out to a second colour.';

/**
 * The twelve pieces (§1.3). group: top | sleeve | skirt-base | skirt-length | shorts-base |
 * trouser-leg. Side 1 is the face out by default.
 */
export const CAPSULE_PIECES = freeze([
  { uid: 'n-tee', name: 'Crew top', chip: 'Crew · cap', kind: 'bodice', group: 'top',
    // shoulder 'cap' (not 'set'): a set crown with no sleeve renders as a bare armhole (a tank); the
    // cap draws a short sleeve, so alone the crew top reads as a neat tee, and the sleeves zip onto it
    cut: { body: { length: 'waist', fit: 'fitted', closure: 'back-zip', waistLap: true }, neck: { style: 'crew' }, shoulder: { style: 'cap' }, hem: { shape: 'level' } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-waistcoat', name: 'Waistcoat', chip: 'V · sleeveless', kind: 'bodice', group: 'top',
    // the capsule cut keeps its raised armhole (2-3 cm below the armpit); no sleeve zip
    cut: { body: { length: 'waist', fit: 'fitted', closure: 'cf-zip', waistLap: true }, neck: { style: 'v', depthCm: 14, widthCm: 7 }, shoulder: { style: 'none' }, hem: { shape: 'level' } },
    faces: crepe('caramel', 'oxblood') },
  { uid: 'n-sleeves', name: 'Long sleeves', chip: 'Wrist · straight', kind: 'sleeve', group: 'sleeve',
    // the drafter adds its 10 cm snap wrist split (an expected clamp note)
    cut: { sleeve: { length: 'wrist', profile: 'straight', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-elbow', name: 'Elbow sleeves', chip: 'Elbow · straight', kind: 'sleeve', group: 'sleeve',
    cut: { sleeve: { length: 'elbow', profile: 'straight', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-bell', name: 'Bell sleeves', chip: 'Three-quarter · bell', kind: 'sleeve', group: 'sleeve',
    // a soft bell: close at the elbow, spreading from it (never the drafter's 1.6x bell flounce)
    cut: { sleeve: { length: 'three-quarter', profile: 'custom', shape: { elbow: 0.8, wrist: 0.95, hem: 1.2 }, folds: 'flared', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-mini', name: 'Mini', chip: 'Mini · base', kind: 'skirt-base', group: 'skirt-base',
    cut: { pleats: { style: 'none' }, hemLip: true },
    faces: crepe('black', 'caramel') },
  { uid: 'n-knee', name: 'Knee length', chip: 'Knee · pencil', kind: 'skirt-length', group: 'skirt-length',
    cut: { skirt: { length: 'knee', silhouette: 'pencil', taper: 0.85 }, slits: [{ at: 'cb', heightCm: 15 }] },
    faces: crepe('black', 'caramel') },
  { uid: 'n-midi', name: 'Midi length', chip: 'Midi · A-line', kind: 'skirt-length', group: 'skirt-length',
    // the vocabulary A-line (hem 1.35 x the join), no slit: it walks freely
    cut: { skirt: { length: 'midi', silhouette: 'a-line' } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-shorts', name: 'Shorts', chip: 'Shorts · base', kind: 'shorts-base', group: 'shorts-base',
    cut: { hemLip: true },
    faces: crepe('black', 'caramel') },
  { uid: 'n-bermuda', name: 'Knee legs', chip: 'Knee · straight', kind: 'trouser-leg', group: 'trouser-leg',
    cut: { leg: { length: 'knee', silhouette: 'straight', crease: true } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-trouser', name: 'Slim ankle legs', chip: 'Ankle · slim', kind: 'trouser-leg', group: 'trouser-leg',
    cut: { leg: { length: 'ankle', silhouette: 'column', shape: { knee: 0.64, hem: 0.5 }, crease: true } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-wide', name: 'Wide legs', chip: 'Ankle · wide', kind: 'trouser-leg', group: 'trouser-leg',
    // tamed: about 62 / 65.5 cm round at a 69 cm join, never the vocabulary wide (1.05 / 1.1, a palazzo)
    cut: { leg: { length: 'ankle', silhouette: 'wide', shape: { knee: 0.9, hem: 0.95 }, crease: true } },
    faces: crepe('black', 'caramel') },
].map((p) => ({ ...p, drape: 'medium', reversible: true })));

/** A capsule piece by uid, or null. */
export const pieceByUid = (uid) => CAPSULE_PIECES.find((p) => p.uid === uid) || null;
/** True when every uid names a capsule piece (the capsule draw path). */
export const isCapsuleUid = (uid) => !!pieceByUid(uid);

/** The opening look: Pearl crew top over an Ink mini. */
export const CAPSULE_START = freeze(['n-tee', 'n-mini']);

/** The sample figure: the display figure (175 cm, 87/65/93, waist to hip 20). */
export const SAMPLE_FIGURE = DISPLAY_FIGURE;
/**
 * The capsule's figure on top of the sample figure: a fuller upper arm (30 cm, the default from the
 * bust is 28) so the arms read as a medium build, not spindly.
 */
export const CAPSULE_FIGURE = freeze({ upperArm: 30 });
/** A fuller medium build, for the build check of the render scripts (bust/waist/hip). */
export const CAPSULE_FULLER = freeze({ bust: 89, waist: 69, hip: 96, upperArm: 31 });

/** The prefilled sample brief (the visitor's own voice) and the empty-brief placeholder. */
export const SAMPLE_BRIEF = 'A fitted pearl crew top that zips into long sleeves, and an ink mini that zips down to a midi.';
export const BRIEF_PLACEHOLDER = 'For example: zip on the long sleeves';

// ---------- counting (§1.4): a garment is a distinct set of pieces ----------

/** Does this top take sleeves? (a bodice with a shoulder: the cap carries the sleeve zip) */
const takesSleeves = (p) => p.group === 'top' && !!(p.cut.shoulder && p.cut.shoulder.style && p.cut.shoulder.style !== 'none');
const byGroup = (g) => CAPSULE_PIECES.filter((p) => p.group === g);

/** States of one base: the base alone, then the base with each extension that zips onto it. */
function statesOf(base, exts) {
  return [[base.uid], ...exts.map((e) => [base.uid, e.uid])];
}
function topStates() {
  return byGroup('top').flatMap((t) => statesOf(t, takesSleeves(t) ? byGroup('sleeve') : []));
}
function lowerStates() {
  return [...byGroup('skirt-base').flatMap((b) => statesOf(b, byGroup('skirt-length'))),
    ...byGroup('shorts-base').flatMap((b) => statesOf(b, byGroup('trouser-leg')))];
}

/** The five top states: crew top alone, with each sleeve pair, the waistcoat. */
export const TOP_STATES = freeze(topStates());
/** The seven lower states: mini, mini + each length, shorts, shorts + each pair of legs. */
export const LOWER_STATES = freeze(lowerStates());

/** The key of a set of pieces: its uids, unique and sorted, joined by "+". */
export function garmentKey(uids) {
  return [...new Set((Array.isArray(uids) ? uids : []).map(String))].sort().join('+');
}

/** The 47 garments: {key, pieces, type: 'top' | 'lower' | 'top+lower'} (tops, lowers, then each top with each lower). */
export const CAPSULE_GARMENTS = freeze([
  ...TOP_STATES.map((pieces) => ({ key: garmentKey(pieces), pieces: [...pieces], type: 'top' })),
  ...LOWER_STATES.map((pieces) => ({ key: garmentKey(pieces), pieces: [...pieces], type: 'lower' })),
  ...TOP_STATES.flatMap((t) => LOWER_STATES.map((l) => ({ key: garmentKey([...t, ...l]), pieces: [...t, ...l], type: 'top+lower' }))),
]);

/** The garment count from the piece table: T + L + T x L (= (T + 1)(L + 1) - 1). */
export function garmentCount() {
  const T = topStates().length; const L = lowerStates().length;
  return T + L + T * L;
}

// ---------- the garment words (BUILD-CAPSULE §1.5; copy.js lookName reads them) ----------

/**
 * The words for each top state, by garmentKey: alone ("Long-sleeve top"), in "Top + lower"
 * (separates) and in a one-piece name (one: "Long-sleeve midi dress"). The waistcoat names every
 * one-piece "Waistcoat …": "Waistcoat midi dress", "Waistcoat playsuit", "Waistcoat wide-leg jumpsuit".
 */
export const TOP_WORDS = freeze({
  'n-tee': { alone: 'Tee', separates: 'Tee', one: 'Tee' },
  'n-sleeves+n-tee': { alone: 'Long-sleeve top', separates: 'Long-sleeve top', one: 'Long-sleeve' },
  'n-elbow+n-tee': { alone: 'Elbow-sleeve top', separates: 'Elbow-sleeve top', one: 'Elbow-sleeve' },
  'n-bell+n-tee': { alone: 'Bell-sleeve top', separates: 'Bell-sleeve top', one: 'Bell-sleeve' },
  'n-waistcoat': { alone: 'Waistcoat', separates: 'Waistcoat', one: 'Waistcoat' },
});
/**
 * The words for each lower state, by garmentKey: alone ("Pencil skirt"), in "Top + lower"
 * ("pencil skirt") and the one-piece name ({w} is the top's word). type: dress (a skirt) or suit
 * (shorts: a playsuit or jumpsuit).
 */
export const LOWER_WORDS = freeze({
  'n-mini': { alone: 'Mini skirt', separates: 'mini', one: '{w} mini dress', type: 'dress' },
  'n-knee+n-mini': { alone: 'Pencil skirt', separates: 'pencil skirt', one: '{w} pencil dress', type: 'dress' },
  'n-midi+n-mini': { alone: 'A-line midi skirt', separates: 'midi skirt', one: '{w} midi dress', type: 'dress' },
  'n-shorts': { alone: 'Shorts', separates: 'shorts', one: '{w} playsuit', type: 'suit' },
  'n-bermuda+n-shorts': { alone: 'Bermudas', separates: 'bermudas', one: '{w} bermuda playsuit', type: 'suit' },
  'n-shorts+n-trouser': { alone: 'Slim trousers', separates: 'slim trousers', one: '{w} jumpsuit', type: 'suit' },
  'n-shorts+n-wide': { alone: 'Wide-leg trousers', separates: 'wide-leg trousers', one: '{w} wide-leg jumpsuit', type: 'suit' },
});

/** The colour a worn piece shows: the face that is out (side1 unless side2 is asked). */
export function faceColour(uid, face = 'side1') {
  const p = pieceByUid(uid);
  return p ? p.faces[face === 'side2' ? 'side2' : 'side1'].colour : null;
}

/**
 * Where a set of worn pieces sits in the grid: {top, lower} as indexes of TOP_STATES /
 * LOWER_STATES (null: none worn), or null when the set is not a capsule garment (a piece that is
 * not the capsule's, sleeves without the crew top, two lengths).
 */
export function garmentCell(uids) {
  const list = [...new Set((Array.isArray(uids) ? uids : []).map(String))];
  if (!list.length || list.some((u) => !pieceByUid(u))) return null;
  const isTop = (u) => ['top', 'sleeve'].includes(pieceByUid(u).group);
  const tops = list.filter(isTop); const lowers = list.filter((u) => !isTop(u));
  const top = tops.length ? TOP_STATES.findIndex((s) => garmentKey(s) === garmentKey(tops)) : null;
  const lower = lowers.length ? LOWER_STATES.findIndex((s) => garmentKey(s) === garmentKey(lowers)) : null;
  if (top === -1 || lower === -1) return null;
  return { top, lower };
}

/**
 * The name of a set of worn pieces (BUILD-CAPSULE §1.5): worn is [{uid, face}]. A top with a lower
 * is a dress, playsuit or jumpsuit only when every worn piece shows the same colour; otherwise it is
 * "Top + lower" (the same garment row, worn as separates). A worn piece may carry the colour its
 * out face has now ({uid, face, colour}: a piece recoloured by a colour edit); otherwise the piece
 * table's colour of that face counts. Returns {label, cell, matched}; label null when the pieces are
 * not a capsule garment, "" when nothing is worn.
 */
export function garmentName(worn) {
  const list = (Array.isArray(worn) ? worn : []).filter((w) => w && (w.uid != null || w.pieceId != null))
    .map((w) => ({ uid: String(w.pieceId != null && pieceByUid(w.pieceId) ? w.pieceId : w.uid), face: (w.face || w.faceOut) === 'side2' ? 'side2' : 'side1', colour: typeof w.colour === 'string' && w.colour ? w.colour : null }));
  if (!list.length) return { label: '', cell: { top: null, lower: null }, matched: false };
  const cell = garmentCell(list.map((w) => w.uid));
  if (!cell) return { label: null, cell: { top: null, lower: null }, matched: false };
  const t = cell.top == null ? null : TOP_WORDS[garmentKey(TOP_STATES[cell.top])];
  const l = cell.lower == null ? null : LOWER_WORDS[garmentKey(LOWER_STATES[cell.lower])];
  if (!l) return { label: t.alone, cell, matched: false };
  if (!t) return { label: l.alone, cell, matched: false };
  const matched = new Set(list.map((w) => w.colour || faceColour(w.uid, w.face))).size === 1;
  const label = matched ? l.one.replace('{w}', t.one) : `${t.separates} + ${l.separates}`;
  return { label, cell, matched };
}

// ---------- the shelf rows (pieces-panel.js) ----------

/**
 * The shelf's rows, in order: each takes the pieces of its kinds. needs: what the folded pieces of
 * the row wait for ("Needs the crew top"), when nothing they zip onto is worn.
 */
export const SHELF_GROUPS = freeze([
  { id: 'tops', label: 'Tops', kinds: ['bodice'], needs: '' },
  { id: 'sleeves', label: 'Sleeves', kinds: ['sleeve'], needs: 'Needs the crew top' },
  { id: 'skirt', label: 'Skirt lengths', kinds: ['skirt-base', 'skirt-length'], needs: 'Needs the mini' },
  { id: 'trousers', label: 'Shorts and legs', kinds: ['shorts-base', 'trouser-leg'], needs: 'Needs the shorts' },
]);
/** The shelf row a piece of this kind goes in (the tops' row for an unknown kind). */
export const shelfGroupOf = (kind) => (SHELF_GROUPS.find((g) => g.kinds.includes(kind)) || SHELF_GROUPS[0]).id;

// ---------- the garment grid (the render scripts' 6 x 8 sheet; Home's grid, C3A) ----------

/**
 * Tops down the side, lowers across the top. GRID_TOPS / GRID_LOWERS: the pieces and the face each
 * shows alone, so the headers show the palette: the crew tops alone in Pearl (side 1), the waistcoat
 * in Camel (side 1), the lowers alone alternating Ink (side 1) and Camel (side 2). An inside cell is
 * the top and the lower worn in one colour (the naming rule: a dress, playsuit or jumpsuit only when
 * every face matches): the crew rows in Ink, the waistcoat row in Camel (Ink is each lower's side 1,
 * Camel its side 2). Every piece reverses, so each garment also comes in its second colour.
 */
export const GRID_TOPS = freeze(TOP_STATES.map((pieces) => {
  const w = pieces[0] === 'n-waistcoat';
  return { name: TOP_WORDS[garmentKey(pieces)].alone, pieces: [...pieces], face: 'side1', oneFace: w ? 'side1' : 'side2', lowerFace: w ? 'side2' : 'side1' };
}));
export const GRID_LOWERS = freeze(LOWER_STATES.map((pieces, i) => ({ name: LOWER_WORDS[garmentKey(pieces)].alone, pieces: [...pieces], face: i % 2 ? 'side2' : 'side1' })));
/** The line under the grid's heading (Home and Collection): the second colour of every garment. */
export const GRID_REVERSE_LINE = 'Every piece reverses, so each garment also comes in its second colour: Pearl/Ink tops, Ink/Camel lowers, Camel/Oxblood waistcoat.';
/** The pieces and faces of a grid cell (either index may be null: a top or a lower alone). */
export function gridWear(top, lower) {
  const t = top == null ? null : GRID_TOPS[top]; const l = lower == null ? null : GRID_LOWERS[lower];
  const out = [];
  if (t) for (const uid of t.pieces) out.push({ uid, face: l ? t.oneFace : t.face });
  if (l) for (const uid of l.pieces) out.push({ uid, face: t ? t.lowerFace : l.face });
  return out;
}
/** A grid cell's caption: the garment's name as worn there (an inner cell is one colour: a dress, playsuit or jumpsuit). */
export function gridName(top, lower) {
  return garmentName(gridWear(top, lower)).label;
}

// ---------- the six collection looks (BUILD-CAPSULE §1.7, contract K9) ----------

/** A worn piece in an outfit: its uid and which face is out. */
export const wear = (uid, face = 'side1') => ({ uid, face });

/**
 * The six looks of the collection, in order (config.js PRESETS and site-actions.js DESIGNED_PRESETS
 * read them). Together they use all twelve pieces and show the Oxblood face once. The page opens on
 * the first. page.usePreset(id) puts one on through loadSample('capsule', {wear}).
 */
export const CAPSULE_LOOKS = freeze([
  { id: 'tee-mini', name: 'Tee + mini', wear: [wear('n-tee'), wear('n-mini')] },
  { id: 'midi-dress', name: 'Long-sleeve midi dress', wear: [wear('n-tee', 'side2'), wear('n-sleeves', 'side2'), wear('n-mini'), wear('n-midi')] },
  { id: 'evening', name: 'Waistcoat + pencil skirt', wear: [wear('n-waistcoat', 'side2'), wear('n-mini'), wear('n-knee')] },
  { id: 'trousers', name: 'Elbow-sleeve top + slim trousers', wear: [wear('n-tee'), wear('n-elbow'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'jumpsuit', name: 'Waistcoat wide-leg jumpsuit', wear: [wear('n-waistcoat'), wear('n-shorts', 'side2'), wear('n-wide', 'side2')] },
  { id: 'bermudas', name: 'Bell-sleeve top + bermudas', wear: [wear('n-tee'), wear('n-bell'), wear('n-shorts', 'side2'), wear('n-bermuda', 'side2')] },
]);
/** A collection look by id, or null. */
export const lookById = (id) => CAPSULE_LOOKS.find((l) => l.id === id) || null;

// ---------- check outfits (the render scripts; the method-A proof outfits, renamed) ----------

/**
 * Outfits the render scripts shoot (the six collection looks first, then the check extras). `wear` lists the pieces on the figure and the face each shows.
 * Faces: crew top and sleeves side1 Pearl, side2 Ink; waistcoat side1 Camel, side2 Oxblood; every
 * lower side1 Ink, side2 Camel.
 */
const LOOK_NOTES = {
  'tee-mini': 'Pearl crew top over an Ink mini (the opening look)',
  'midi-dress': 'Crew top + long sleeves + mini + A-line midi length, all Ink',
  evening: 'Waistcoat reversed to Oxblood over an Ink mini + knee length',
  trousers: 'Crew top + elbow sleeves in Pearl, shorts + slim ankle legs in Ink',
  jumpsuit: 'Waistcoat + shorts + wide legs, all Camel',
  bermudas: 'Crew top + bell sleeves in Pearl, shorts + knee legs in Camel',
};
export const CHECK_OUTFITS = freeze([
  ...CAPSULE_LOOKS.map((l) => ({ id: l.id, name: l.name, note: LOOK_NOTES[l.id], wear: l.wear.map((w) => ({ ...w })) })),
  { id: 'dinner', name: 'Waistcoat pencil dress', note: 'Waistcoat + mini + knee length, all Camel',
    wear: [wear('n-waistcoat'), wear('n-mini', 'side2'), wear('n-knee', 'side2')] },
  { id: 'flight', name: 'Long-sleeve top + slim trousers', note: 'Crew top + long sleeves in Pearl, shorts + slim ankle legs in Ink',
    wear: [wear('n-tee'), wear('n-sleeves'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'elbow', name: 'Elbow-sleeve top + mini', note: 'Pearl crew top + elbow sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-elbow'), wear('n-mini')] },
  { id: 'bell', name: 'Bell-sleeve top + mini', note: 'Pearl crew top + bell sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-bell'), wear('n-mini')] },
  { id: 'wide-trousers', name: 'Long-sleeve top + wide-leg trousers', note: 'Crew top + long sleeves in Pearl, shorts + wide legs in Ink',
    wear: [wear('n-tee'), wear('n-sleeves'), wear('n-shorts'), wear('n-wide')] },
  { id: 'long-jumpsuit', name: 'Long-sleeve jumpsuit', note: 'The demo after the assistant swaps the skirt for trousers: all Ink',
    wear: [wear('n-tee', 'side2'), wear('n-sleeves', 'side2'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'wide-jumpsuit', name: 'Long-sleeve wide-leg jumpsuit', note: 'The demo after "make these wide-leg trousers": all Ink',
    wear: [wear('n-tee', 'side2'), wear('n-sleeves', 'side2'), wear('n-shorts'), wear('n-wide')] },
]);

/** An outfit as make_design JSON pieces, each with the face that is out moved to side 1. */
export function outfitPieces(outfit) {
  return outfit.wear.map(({ uid, face }) => {
    const p = deep(pieceByUid(uid));
    if (face === 'side2') p.faces = { ...p.faces, side1: p.faces.side2, side2: p.faces.side1 };
    return { uid, name: p.name, kind: p.kind, cut: p.cut, faces: p.faces, drape: p.drape, reversible: true, faceOut: face };
  });
}
