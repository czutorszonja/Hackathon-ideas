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
export const HEADLINE = '12 pieces. 47 garments.';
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
    cut: { pleats: { style: 'none' } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-knee', name: 'Knee length', chip: 'Knee · pencil', kind: 'skirt-length', group: 'skirt-length',
    cut: { skirt: { length: 'knee', silhouette: 'pencil', taper: 0.85 }, slits: [{ at: 'cb', heightCm: 15 }] },
    faces: crepe('black', 'caramel') },
  { uid: 'n-midi', name: 'Midi length', chip: 'Midi · A-line', kind: 'skirt-length', group: 'skirt-length',
    // the vocabulary A-line (hem 1.35 x the join), no slit: it walks freely
    cut: { skirt: { length: 'midi', silhouette: 'a-line' } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-shorts', name: 'Shorts', chip: 'Shorts · base', kind: 'shorts-base', group: 'shorts-base',
    cut: {},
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
export const BRIEF_PLACEHOLDER = 'For example: a black linen day dress with a square neck';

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

// ---------- the garment grid (the render scripts' 6 x 8 sheet; C2C owns the names) ----------

const T_NAMES = { 'n-tee': 'Tee', 'n-tee+n-sleeves': 'Long-sleeve top', 'n-tee+n-elbow': 'Elbow-sleeve top', 'n-tee+n-bell': 'Bell-sleeve top', 'n-waistcoat': 'Waistcoat' };
const L_NAMES = { 'n-mini': 'Mini skirt', 'n-mini+n-knee': 'Pencil skirt', 'n-mini+n-midi': 'A-line midi skirt', 'n-shorts': 'Shorts', 'n-shorts+n-bermuda': 'Bermudas', 'n-shorts+n-trouser': 'Slim trousers', 'n-shorts+n-wide': 'Wide-leg trousers' };
const tKey = (pieces) => pieces.join('+');

/**
 * Tops down the side, lowers across the top. GRID_TOPS / GRID_LOWERS: the pieces and the face each
 * shows alone; a cell is the top and the lower worn in one colour (the crew rows in Ink, the
 * waistcoat row in Camel: Ink is each lower's side 1, Camel its side 2).
 */
export const GRID_TOPS = freeze(TOP_STATES.map((pieces) => {
  const w = pieces[0] === 'n-waistcoat';
  return { name: T_NAMES[tKey(pieces)] || tKey(pieces), pieces: [...pieces], face: w ? 'side1' : 'side2', oneFace: w ? 'side1' : 'side2', lowerFace: w ? 'side2' : 'side1' };
}));
export const GRID_LOWERS = freeze(LOWER_STATES.map((pieces) => ({ name: L_NAMES[tKey(pieces)] || tKey(pieces), pieces: [...pieces], face: 'side1' })));
/** The pieces and faces of a grid cell (either index may be null: a top or a lower alone). */
export function gridWear(top, lower) {
  const t = top == null ? null : GRID_TOPS[top]; const l = lower == null ? null : GRID_LOWERS[lower];
  const out = [];
  if (t) for (const uid of t.pieces) out.push({ uid, face: l ? t.oneFace : t.face });
  if (l) for (const uid of l.pieces) out.push({ uid, face: t ? t.lowerFace : l.face });
  return out;
}
/** A grid cell's caption: the top's and the lower's names. */
export function gridName(top, lower) {
  if (top == null) return GRID_LOWERS[lower].name;
  if (lower == null) return GRID_TOPS[top].name;
  return `${GRID_TOPS[top].name} + ${GRID_LOWERS[lower].name.toLowerCase()}`;
}

// ---------- check outfits (the render scripts; the method-A proof outfits, renamed) ----------

/** A worn piece in an outfit: its uid and which face is out. */
export const wear = (uid, face = 'side1') => ({ uid, face });

/**
 * Outfits the render scripts shoot. `wear` lists the pieces on the figure and the face each shows.
 * Faces: crew top and sleeves side1 Pearl, side2 Ink; waistcoat side1 Camel, side2 Oxblood; every
 * lower side1 Ink, side2 Camel.
 */
export const CHECK_OUTFITS = freeze([
  { id: 'tee-mini', name: 'Tee + mini', note: 'Pearl crew top over an Ink mini (the opening look)',
    wear: [wear('n-tee'), wear('n-mini')] },
  { id: 'midi-dress', name: 'Long-sleeve midi dress', note: 'Crew top + long sleeves + mini + A-line midi length, all Ink',
    wear: [wear('n-tee', 'side2'), wear('n-sleeves', 'side2'), wear('n-mini'), wear('n-midi')] },
  { id: 'dinner', name: 'Waistcoat pencil dress', note: 'Waistcoat + mini + knee length, all Camel',
    wear: [wear('n-waistcoat'), wear('n-mini', 'side2'), wear('n-knee', 'side2')] },
  { id: 'evening', name: 'Waistcoat + pencil skirt', note: 'Waistcoat reversed to Oxblood over an Ink mini + knee length',
    wear: [wear('n-waistcoat', 'side2'), wear('n-mini'), wear('n-knee')] },
  { id: 'flight', name: 'Long-sleeve top + slim trousers', note: 'Crew top + long sleeves in Pearl, shorts + slim ankle legs in Ink',
    wear: [wear('n-tee'), wear('n-sleeves'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'trousers', name: 'Elbow-sleeve top + slim trousers', note: 'Crew top + elbow sleeves in Pearl, shorts + slim ankle legs in Ink',
    wear: [wear('n-tee'), wear('n-elbow'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'jumpsuit', name: 'Sleeveless wide-leg jumpsuit', note: 'Waistcoat + shorts + wide legs, all Camel',
    wear: [wear('n-waistcoat'), wear('n-shorts', 'side2'), wear('n-wide', 'side2')] },
  { id: 'bermudas', name: 'Bell-sleeve top + bermudas', note: 'Crew top + bell sleeves in Pearl, shorts + knee legs in Camel',
    wear: [wear('n-tee'), wear('n-bell'), wear('n-shorts', 'side2'), wear('n-bermuda', 'side2')] },
  { id: 'elbow', name: 'Elbow-sleeve top + mini', note: 'Pearl crew top + elbow sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-elbow'), wear('n-mini')] },
  { id: 'bell', name: 'Bell-sleeve top + mini', note: 'Pearl crew top + bell sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-bell'), wear('n-mini')] },
  { id: 'wide-trousers', name: 'Long-sleeve top + wide-leg trousers', note: 'Crew top + long sleeves in Pearl, shorts + wide legs in Ink',
    wear: [wear('n-tee'), wear('n-sleeves'), wear('n-shorts'), wear('n-wide')] },
]);

/** An outfit as make_design JSON pieces, each with the face that is out moved to side 1. */
export function outfitPieces(outfit) {
  return outfit.wear.map(({ uid, face }) => {
    const p = deep(pieceByUid(uid));
    if (face === 'side2') p.faces = { ...p.faces, side1: p.faces.side2, side2: p.faces.side1 };
    return { uid, name: p.name, kind: p.kind, cut: p.cut, faces: p.faces, drape: p.drape, reversible: true, faceOut: face };
  });
}
