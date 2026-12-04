// capsule.js — SZUGAR Nine, the everyday capsule (scratch/hero/capsule/CAPSULE.md §1-§2).
// Pure data, no DOM. Nine reversible pieces in fine wool crepe that zip and snap into 27 garments.
// PROOF STAGE: read by app.js loadSample('capsule') and scripts/render-capsule-proofs.cjs only.
//
// Every piece uses the six existing kinds with fields drafted as real patterns: no new join,
// drafter, verb or enum. Cut rules (CAPSULE §1.2): never a sleeve.shape with a non-custom profile,
// never a leg.shape above the straight values; profile and silhouette always set explicitly.

const crepe = (side1, side2) => ({ side1: { colour: side1, finish: 'crepe' }, side2: { colour: side2, finish: 'crepe' }, edges: 'clean' });
const freeze = (o) => { if (o && typeof o === 'object') { Object.values(o).forEach(freeze); Object.freeze(o); } return o; };
const deep = (o) => JSON.parse(JSON.stringify(o));

/** The nine pieces (uid, name, kind, cut, faces, drape). Side 1 is the face out by default. */
export const NINE_PIECES = freeze([
  { uid: 'n-tee', name: 'Crew top', kind: 'bodice',
    // shoulder 'cap' (not CAPSULE's 'set'): on the stage a set crown with no sleeve renders as a bare
    // armhole (a tank); the cap draws a short sleeve, so alone the crew top reads as a neat tee
    cut: { body: { length: 'waist', fit: 'fitted', closure: 'back-zip', waistLap: true }, neck: { style: 'crew' }, shoulder: { style: 'cap' }, hem: { shape: 'level' } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-waistcoat', name: 'Waistcoat', kind: 'bodice',
    cut: { body: { length: 'waist', fit: 'fitted', closure: 'cf-zip', waistLap: true }, neck: { style: 'v', depthCm: 14, widthCm: 7 }, shoulder: { style: 'none' }, hem: { shape: 'level' } },
    faces: crepe('caramel', 'oxblood') },
  { uid: 'n-sleeves', name: 'Long sleeves', kind: 'sleeve',
    cut: { sleeve: { length: 'wrist', profile: 'straight', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-mini', name: 'Mini', kind: 'skirt-base',
    cut: { pleats: { style: 'none' } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-knee', name: 'Knee length', kind: 'skirt-length',
    cut: { skirt: { length: 'knee', silhouette: 'pencil', taper: 0.85 }, slits: [{ at: 'cb', heightCm: 15 }] },
    faces: crepe('black', 'caramel') },
  { uid: 'n-midi', name: 'Midi length', kind: 'skirt-length',
    cut: { skirt: { length: 'midi', silhouette: 'straight' }, slits: [{ at: 'cb', heightCm: 16 }] },
    faces: crepe('black', 'caramel') },
  { uid: 'n-shorts', name: 'Shorts', kind: 'shorts-base',
    cut: {},
    faces: crepe('black', 'caramel') },
  { uid: 'n-bermuda', name: 'Knee legs', kind: 'trouser-leg',
    cut: { leg: { length: 'knee', silhouette: 'straight', crease: true } },
    faces: crepe('black', 'caramel') },
  { uid: 'n-trouser', name: 'Ankle legs', kind: 'trouser-leg',
    cut: { leg: { length: 'ankle', silhouette: 'column', shape: { knee: 0.64, hem: 0.5 }, crease: true } },
    faces: crepe('black', 'caramel') },
].map((p) => ({ ...p, drape: 'medium', reversible: true })));

/** Proof alternative P4b-alt: the square tank in the waistcoat's colours. */
export const SQUARE_TANK = freeze({
  uid: 'n-tank', name: 'Square tank', kind: 'bodice', drape: 'medium', reversible: true,
  cut: { body: { length: 'waist', fit: 'fitted', closure: 'back-zip', waistLap: true }, neck: { style: 'square', depthCm: 8, widthCm: 9 }, shoulder: { style: 'none' }, hem: { shape: 'level' } },
  faces: crepe('caramel', 'oxblood'),
});

/** The waistcoat with its Oxblood face in silk satin (round 2's P4a; dropped from the proofs in round 3: it read as PVC). */
export const WAISTCOAT_SATIN = freeze({
  ...JSON.parse(JSON.stringify(NINE_PIECES.find((p) => p.uid === 'n-waistcoat'))), uid: 'n-waistcoat-satin', name: 'Waistcoat (satin reverse)',
  faces: { side1: { colour: 'caramel', finish: 'crepe' }, side2: { colour: 'oxblood', finish: 'satin' }, edges: 'clean' },
});

/**
 * (method A) Detachable sleeves in more styles and lengths, drafted by the existing sleeve drafter
 * (sleeve.length / sleeve.profile): an elbow straight sleeve and a three-quarter bell. Both zip to
 * the crew top's cap like the long sleeves, both reversible Pearl / Ink.
 */
export const SLEEVE_STYLES = freeze([
  { uid: 'n-sleeves-elbow', name: 'Elbow sleeves', kind: 'sleeve',
    cut: { sleeve: { length: 'elbow', profile: 'straight', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
  { uid: 'n-sleeves-bell', name: 'Bell sleeves', kind: 'sleeve',
    cut: { sleeve: { length: 'three-quarter', profile: 'bell', cuff: { type: 'none' } } },
    faces: crepe('pearl', 'black') },
].map((p) => ({ ...p, drape: 'medium', reversible: true })));

const EXTRA = [SQUARE_TANK, WAISTCOAT_SATIN, ...SLEEVE_STYLES];
export const pieceByUid = (uid) => NINE_PIECES.find((p) => p.uid === uid) || EXTRA.find((p) => p.uid === uid) || null;

/**
 * The capsule's sample figure on top of the display figure (175 cm, 87/65/93): a fuller upper arm
 * (30 cm, the default from the bust is 28) so the arms read as a medium build, not spindly.
 */
export const CAPSULE_FIGURE = freeze({ upperArm: 30 });
/** A fuller medium build for the P6 side-by-side (bust/waist/hip). */
export const CAPSULE_FULLER = freeze({ bust: 89, waist: 69, hip: 96, upperArm: 31 });

/** The opening look: Pearl crew top over an Ink mini. */
export const NINE_START = freeze(['n-tee', 'n-mini']);

/** The 27 garments: each a distinct set of pieces, with the face that makes it one garment. */
const T = 'n-tee'; const W = 'n-waistcoat'; const SL = 'n-sleeves';
const LOWERS = [['Mini skirt', ['n-mini']], ['Pencil skirt', ['n-mini', 'n-knee']], ['Midi skirt', ['n-mini', 'n-midi']],
  ['Shorts', ['n-shorts']], ['Bermudas', ['n-shorts', 'n-bermuda']], ['Trousers', ['n-shorts', 'n-trouser']]];
const TOPS = [['Crew top', [T]], ['Long-sleeve top', [T, SL]], ['Waistcoat', [W]]];
const ONE = {
  'Crew top': ['Crew mini dress', 'Crew pencil dress', 'Crew midi dress', 'Playsuit', 'Bermuda playsuit', 'Short-sleeve jumpsuit'],
  'Long-sleeve top': ['Long-sleeve mini dress', 'Long-sleeve pencil dress', 'Long-sleeve midi dress', 'Long-sleeve playsuit', 'Long-sleeve bermuda playsuit', 'Long-sleeve jumpsuit'],
  'Waistcoat': ['Waistcoat mini dress', 'Waistcoat pencil dress', 'Waistcoat midi dress', 'Sleeveless playsuit', 'Sleeveless bermuda playsuit', 'Sleeveless jumpsuit'],
};
/** The one-colour garment names by top row and lower column (the grid's inner cells). */
export const GRID_ONE = freeze(deep(ONE));
export const NINE_GARMENTS = freeze([
  ...TOPS.map(([name, pieces]) => ({ name, type: 'top', pieces, row: 0, col: TOPS.findIndex((t) => t[0] === name) })),
  ...LOWERS.map(([name, pieces], i) => ({ name, type: i < 3 ? 'skirt' : i < 4 ? 'shorts' : i === 5 ? 'trousers' : 'shorts', pieces })),
  ...TOPS.flatMap(([top, tp]) => LOWERS.map(([, lp], i) => ({
    name: ONE[top][i], type: i < 3 ? 'dress' : 'one-piece', pieces: [...tp, ...lp], matched: top === 'Waistcoat' ? 'caramel' : 'black',
  }))),
]);

/**
 * The garment grid (CAPSULE §6, P6): tops down the side, lowers across the top, each inner cell the
 * top and the lower worn as one garment in one colour. GRID_TOPS / GRID_LOWERS list the pieces and
 * the face each shows alone; gridWear(top, lower) the pieces and faces of a cell (either may be null:
 * a top or a lower worn on its own). One colour per cell: the crew top rows in Ink (the top turned to
 * its Ink face, the lowers on theirs), the waistcoat row in Camel (the lowers turned to Camel).
 */
// (round 3) a top worn alone shows its row's colour, so each row reads in one colour
export const GRID_TOPS = freeze(TOPS.map(([name, pieces]) => ({ name, pieces, face: pieces[0] === W ? 'side1' : 'side2', oneFace: pieces[0] === W ? 'side1' : 'side2', lowerFace: pieces[0] === W ? 'side2' : 'side1' })));
export const GRID_LOWERS = freeze(LOWERS.map(([name, pieces]) => ({ name, pieces, face: 'side1' })));
export function gridWear(top, lower) {
  const t = top == null ? null : GRID_TOPS[top]; const l = lower == null ? null : GRID_LOWERS[lower];
  const out = [];
  if (t) for (const uid of t.pieces) out.push({ uid, face: l ? t.oneFace : t.face });
  if (l) for (const uid of l.pieces) out.push({ uid, face: t ? t.lowerFace : l.face });
  return out;
}
/** The grid cell's garment name (NINE_GARMENTS), for captions. */
export function gridName(top, lower) {
  if (top == null) return GRID_LOWERS[lower].name;
  if (lower == null) return GRID_TOPS[top].name;
  return ONE[GRID_TOPS[top].name][lower];
}

/** A worn piece in an outfit: its uid and which face is out. */
export const wear = (uid, face = 'side1') => ({ uid, face });

/**
 * The proof outfits (CAPSULE §6). `wear` lists the pieces on the figure and the face each shows.
 * Faces: tee/sleeves side1 Pearl, side2 Ink; waistcoat side1 Camel, side2 Oxblood;
 * every lower side1 Ink, side2 Camel.
 */
export const PROOF_OUTFITS = freeze([
  { id: 'p1-tee-mini', proof: 'P1', name: 'Tee + mini', note: 'Pearl crew top over an Ink mini (the opening look)',
    wear: [wear('n-tee'), wear('n-mini')] },
  { id: 'p2-long-sleeve-midi-dress', proof: 'P2', name: 'Long-sleeve midi dress', note: 'Crew top + long sleeves + mini + midi length, all Ink',
    wear: [wear('n-tee', 'side2'), wear('n-sleeves', 'side2'), wear('n-mini'), wear('n-midi')] },
  { id: 'p3-waistcoat-pencil-dress', proof: 'P3', name: 'Waistcoat pencil dress', note: "'Dinner': waistcoat + mini + knee length, all Camel",
    wear: [wear('n-waistcoat'), wear('n-mini', 'side2'), wear('n-knee', 'side2')] },
  { id: 'p4-oxblood-evening', proof: 'P4', name: 'Oxblood evening', note: 'Waistcoat reversed to its Oxblood crepe face over an Ink mini + midi length (the satin option is dropped)',
    wear: [wear('n-waistcoat', 'side2'), wear('n-mini'), wear('n-midi')] },
  { id: 'p4b-square-tank-evening', proof: 'P4 alt', name: 'Oxblood square tank', note: 'Square tank (alternative to the waistcoat) in Oxblood crepe over an Ink mini + midi',
    wear: [wear('n-tank', 'side2'), wear('n-mini'), wear('n-midi')] },
  { id: 'p5-sleeveless-jumpsuit', proof: 'P5', name: 'Sleeveless jumpsuit', note: 'Waistcoat + shorts + ankle legs, all Camel',
    wear: [wear('n-waistcoat'), wear('n-shorts', 'side2'), wear('n-trouser', 'side2')] },
  { id: 'p5b-long-sleeve-top-trousers', proof: 'P5', name: 'Long-sleeve top + trousers', note: "'Flight': crew top + sleeves in Pearl, shorts + ankle legs in Ink",
    wear: [wear('n-tee'), wear('n-sleeves'), wear('n-shorts'), wear('n-trouser')] },
  { id: 'o3a-elbow-sleeves', proof: 'O3a', name: 'Elbow sleeves', note: 'Pearl crew top + elbow straight sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-sleeves-elbow'), wear('n-mini')] },
  { id: 'o3b-bell-sleeves', proof: 'O3b', name: 'Bell sleeves', note: 'Pearl crew top + three-quarter bell sleeves over the Ink mini',
    wear: [wear('n-tee'), wear('n-sleeves-bell'), wear('n-mini')] },
]);

/** A proof outfit as make_design JSON pieces, each with the face that is out moved to side 1. */
export function outfitPieces(outfit) {
  return outfit.wear.map(({ uid, face }) => {
    const p = deep(pieceByUid(uid));
    if (face === 'side2') p.faces = { ...p.faces, side1: p.faces.side2, side2: p.faces.side1 };
    return { uid, name: p.name, kind: p.kind, cut: p.cut, faces: p.faces, drape: p.drape, reversible: true, faceOut: face };
  });
}

export const SAMPLE_BRIEF = 'A fitted pearl crew top that zips into long sleeves, and an ink mini that zips down to a midi.';
export const LOOK_LINE = 'Nine reversible everyday pieces that zip and snap into 27 garments.';
