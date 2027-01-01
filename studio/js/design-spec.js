// design-spec.js — the SZUGAR design spec contract, v2 (final plan section 3).
//
// One vocabulary for every garment the studio's design tools make: what the agent may
// write, how each value is drafted (or shown as a 3D concept), how hems are shaped,
// how edits keep their scope, and how alternatives must differ. Pure ES module, no DOM.
// Everyone else imports it read-only; field names are frozen from 4 December 2026 and
// change only through the WP-0 owner.
//
// The design travels inside website_make_design as one JSON string (`design`). It is
// parsed, unknown keys are dropped with a warning, and it is checked with the vendored
// runtime's own validateData against DESIGN_SCHEMA, which stays inside the runtime's
// strict subset (every object lists its properties, additionalProperties false, no
// oneOf, anyOf or null). Cross-field rules follow (validateLook, validateOptions).
//
// Vocabulary: parameters adapted from GarmentCode (Korosteleva and Sorkine-Hornung,
// MIT licence) where they map onto Puzzleware modules; each field records the
// GarmentCode parameter it comes from (`gc`). Photo reading and the names the studio
// gives its designs use Fashionpedia terms (CC BY 4.0), recorded per value (`fp`).
//
// Status of a value: D drafted by the studio's JS pattern; E drafted by the pattern
// engine, and only when the visitor has entered measurements (otherwise it counts as
// not drafted); C a 3D concept, rendered and labelled. Phase: A core, A2 asymmetry and
// sculptural extras, S stretch. Units: cm. Angles: degrees round the body, 0 = centre
// front, 90 = the wearer's left, 180 = centre back.

import { WORKS, MOTIFS, PLACES, SIZES, THREAD_IDS, MAX_DECOR, DRAW_CHARS, checkDecor, decorFor, decorWords, placesFor } from './decoration.js';
import { checkSchema, validateData } from '../runtime/actions.js';
import { MODULE_KINDS, DERIVED, joinCircumference } from './standard.js';
import { FACE_COLOURS, SIDE1_PRINTS } from './config.js';
import { FINISH_IDS, SIDE2_FINISHES } from './finishes.js';

export const SPEC_VERSION = 2;

// The six Standard kinds (the presets, the capsule pieces and the agent's outfit tools use these).
// DESIGN_KINDS, the kinds a design may carry, is the same six.
export const KINDS = Object.freeze(['bodice', 'sleeve', 'skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg']);
export const DESIGN_KINDS = KINDS;
const KIND_LABEL = { bodice: 'bodice', sleeve: 'sleeve', 'skirt-base': 'skirt base', 'skirt-length': 'skirt length', 'shorts-base': 'shorts base', 'trouser-leg': 'trouser leg' };
const A_KIND = { bodice: 'a bodice', sleeve: 'a sleeve', 'skirt-base': 'a skirt base', 'skirt-length': 'a skirt length', 'shorts-base': 'a shorts base', 'trouser-leg': 'a trouser leg' };

/** The sub-objects of CUT that apply to each kind (rule 10). */
export const CUT_FIELDS = Object.freeze({
  bodice: Object.freeze(['body', 'neck', 'shoulder', 'hem', 'asym', 'wrap', 'cutouts']),
  sleeve: Object.freeze(['sleeve']),
  'skirt-base': Object.freeze(['pleats', 'slits', 'hemLip']),
  'skirt-length': Object.freeze(['skirt', 'hem', 'asym', 'wrap', 'slits']),
  'shorts-base': Object.freeze(['hemLip']),
  'trouser-leg': Object.freeze(['leg']),
});
const CUT_KEYS = ['body', 'neck', 'shoulder', 'sleeve', 'skirt', 'leg', 'hem', 'asym', 'wrap', 'slits', 'pleats', 'cutouts', 'hemLip'];

// The default shoulder is `set`: WP-1 drafts it as a real lowered crown and emits
// capRootCirc and capHeightCm, so the 3D draws the drafted numbers (critique 11).
// Bodices with no cut keep today's cap.
export const DEFAULT_SHOULDER = 'set';

// Colours. Side 2 is always a plain colour (finish matte, satin or crepe). The ids are config.js FACE_COLOURS.
const paletteIds = () => FACE_COLOURS.map((c) => c.id);
export const COLOUR_IDS = Object.freeze([...paletteIds()]);
export const PRINTS = Object.freeze([...SIDE1_PRINTS]);
export const DRAPES = Object.freeze(['crisp', 'medium', 'fluid']);
export const NEUTRAL_FACES = Object.freeze({ side1: Object.freeze({ print: 'plain', colour: 'pearl' }), side2: Object.freeze({ colour: 'pearl' }) });
// Fit Standard 0.2 face options: a finish per face (finishes.js) and how the edges are finished:
// 'contrast' (the default: a fine strip of the other face shows at the edge) or 'clean' (self-faced,
// the inner layer rolled 2 mm to the inside, no strip).
export const FINISHES = FINISH_IDS;
export const EDGES = Object.freeze(['clean', 'contrast']);
// A waist-length bodice that laps the base's waistband (Fit Standard 0.2 WAIST_LAP): its hem sits this far
// below the waist, the 3.5 cm waistband plus 1 cm.
export const WAIST_LAP_CM = 4.5;

// ---------------------------------------------------------------------------
// The vocabulary, field by field (final plan 3.3). One table drives the schema,
// the defaults, READY, the edit levels and the Fashionpedia words.
// t: enum | num | int | bool | obj (fixed sub-fields) | list (array of objects)
// level: colour < detail < proportion < silhouette (what an edit scope may change)
// ---------------------------------------------------------------------------

const enumF = (values, def, x = {}) => ({ t: 'enum', values, def, ...x });
const numF = (min, max, def, x = {}) => ({ t: 'num', min, max, def, ...x });
const intF = (min, max, def, x = {}) => ({ t: 'int', min, max, def, ...x });
const boolF = (def, x = {}) => ({ t: 'bool', def, ...x });

const SLEEVE_PROFILES = ['straight', 'bell', 'bishop', 'puff', 'lantern', 'gauntlet', 'trumpet', 'sculpted', 'custom'];
const FOLDS = ['smooth', 'flared', 'gathered', 'pleated'];

export const VOCAB = Object.freeze({
  body: {
    length: enumF(['crop', 'underbust', 'waist', 'hip', 'tunic', 'mini'], 'waist', { gc: 'shirt.length', level: 'proportion', fp: { crop: 'crop (top)', underbust: 'crop (top)', hip: 'hip (length)', tunic: 'tunic (top)', mini: 'mini (length)' }, words: { crop: 'crop length', underbust: 'underbust length', waist: 'waist length', hip: 'hip length', tunic: 'tunic length', mini: 'mini length' } }),
    fit: enumF(['bodycon', 'fitted', 'relaxed', 'oversized'], 'fitted', { gc: 'shirt.width', level: 'proportion', fp: { bodycon: 'tight (fit)', fitted: 'regular (fit)', relaxed: 'loose (fit)', oversized: 'oversized' }, words: { bodycon: 'bodycon fit', fitted: 'fitted', relaxed: 'relaxed fit', oversized: 'oversized fit' } }),
    flare: numF(0.8, 1.5, 1.0, { gc: 'shirt.flare', level: 'proportion', fpOver: [1.15, 'flare'] }),
    closure: enumF(['cf-zip', 'back-zip', 'wrap'], 'cf-zip', { level: 'silhouette', fp: { 'cf-zip': 'zip-up', 'back-zip': 'zip-up', wrap: 'wrapping' }, words: { 'cf-zip': 'front zip', 'back-zip': 'back zip', wrap: 'wrap (surplice) front' } }),
    lines: enumF(['none', 'princess', 'princess-panel'], 'none', { level: 'silhouette', words: { princess: 'princess seams', 'princess-panel': 'princess panel' } }),
    waistLap: boolF(false, { level: 'proportion', words: { true: 'waist lap onto the base' } }),
  },
  neck: {
    style: enumF(['crew', 'square', 'boat', 'high', 'v', 'sweetheart', 'plunge', 'keyhole', 'funnel', 'stand', 'halter', 'strapless'], 'square', { gc: 'collar.f_collar, component Turtle, shirt.strapless', level: 'silhouette',
      fp: { crew: 'crew (neck)', square: 'square (neckline)', boat: 'boat (neck)', high: 'high (neck)', v: 'v-neck', sweetheart: 'sweetheart (neckline)', plunge: 'plunging (neckline)', keyhole: 'keyhole (neck)', funnel: 'turtle (neck)', stand: 'mandarin (collar)', halter: 'halter (neck)', strapless: 'straight across (neck)' },
      words: { crew: 'crew neck', square: 'square neck', boat: 'boat neck', high: 'high neck', v: 'V neck', sweetheart: 'sweetheart neck', plunge: 'plunging neck', keyhole: 'keyhole neck', funnel: 'funnel neck', stand: 'stand collar', halter: 'halter neck', strapless: 'strapless top edge' } }),
    depthCm: numF(0, 30, null, { gc: 'collar.fc_depth', level: 'detail' }),
    backDepthCm: numF(0, 24, null, { gc: 'collar.bc_depth', level: 'detail' }),
    widthCm: numF(0, 12, null, { gc: 'collar.width', level: 'detail' }),
    heightCm: numF(2, 10, null, { gc: 'Turtle collar depth', level: 'proportion' }),
    curve: numF(-1, 1, 0, { gc: 'collar.f_bezier_y, flip_curve', level: 'detail' }),
  },
  shoulder: {
    style: enumF(['set', 'cap', 'flat', 'sharp', 'standing', 'pleated', 'none'], DEFAULT_SHOULDER, { gc: 'standing_shoulder, sleeveless', level: 'silhouette',
      fp: { set: 'set-in sleeve', cap: 'cap (sleeve)', none: 'sleeveless', pleated: 'pleat' },
      words: { set: 'set-in shoulder', cap: 'cap sleeve', flat: 'flat shoulder', sharp: 'sharp shoulder', standing: 'standing shoulder', pleated: 'pleated shoulder', none: 'sleeveless' } }),
    standCm: numF(4, 10, 5, { gc: 'standing_shoulder_len', level: 'proportion' }),
    armlets: boolF(false, { level: 'silhouette', words: { true: 'armlets' } }),
  },
  sleeve: {
    length: enumF(['mini', 'elbow', 'three-quarter', 'wrist', 'hand'], 'wrist', { gc: 'sleeve.length', level: 'proportion', fp: { elbow: 'elbow-length', 'three-quarter': 'three quarter (length)', wrist: 'wrist-length' }, words: { mini: 'detachable mini sleeves', elbow: 'elbow length', 'three-quarter': 'three-quarter length', wrist: 'wrist length', hand: 'hand length with thumb loop' } }),
    profile: enumF(SLEEVE_PROFILES, 'bishop', { gc: 'sleeve.end_width, connecting_width', level: 'silhouette',
      fp: { bell: 'bell (sleeve)', bishop: 'bishop (sleeve)', puff: 'puff (sleeve)', lantern: 'balloon', trumpet: 'trumpet' },
      words: { straight: 'straight sleeve', bell: 'bell sleeve', bishop: 'bishop sleeve', puff: 'puff sleeve', lantern: 'lantern sleeve', gauntlet: 'gauntlet sleeve', trumpet: 'trumpet sleeve', sculpted: 'sculpted sleeve', custom: 'sculpted sleeve' } }),
    shape: { t: 'obj', gc: 'sleeve.connecting_width, end_width', level: 'silhouette', fields: {
      elbow: numF(0.6, 2.2, 1.0), wrist: numF(0.55, 2.2, 1.0), hem: numF(0.55, 2.4, 1.0) } },
    folds: enumF(FOLDS, null, { gc: 'sleeve.connect_ruffle', level: 'detail', fp: { gathered: 'gathering', pleated: 'pleat' } }),
    cuff: { t: 'obj', gc: 'cuff.type, cuff_len, skirt_flare', level: 'proportion', fields: {
      type: enumF(['none', 'band', 'flare'], 'none', { level: 'proportion', words: { band: 'cuff band', flare: 'flared cuff' } }),
      lenCm: numF(3, 20, 6, { level: 'detail' }),
      flare: numF(1, 2, 1.4, { level: 'proportion' }) } },
    sides: enumF(['both', 'left', 'right'], 'both', { gc: 'left.sleeve', level: 'silhouette', fp: { left: 'asymmetrical', right: 'asymmetrical' }, words: { left: 'one sleeve (left)', right: 'one sleeve (right)' } }),
  },
  skirt: {
    length: enumF(['knee', 'midi', 'maxi', 'floor'], 'midi', { gc: 'skirt.length', level: 'proportion', fp: { knee: 'knee (length)', midi: 'midi', maxi: 'maxi (length)', floor: 'floor (length)' }, words: { knee: 'knee length', midi: 'midi length', maxi: 'maxi length', floor: 'floor length' } }),
    extraCm: numF(-8, 8, 0, { level: 'proportion' }),
    silhouette: enumF(['pencil', 'straight', 'a-line', 'flared', 'circle', 'godet', 'tiered', 'trumpet'], 'a-line', { gc: 'PencilSkirt, Skirt2, SkirtCircle, GodetSkirt, SkirtLevels', level: 'silhouette',
      fp: { pencil: 'pencil', straight: 'straight', 'a-line': 'a-line', flared: 'flare', circle: 'circle', godet: 'godet (skirt)', tiered: 'tiered', trumpet: 'trumpet' },
      words: { pencil: 'pencil skirt', straight: 'straight skirt', 'a-line': 'A-line skirt', flared: 'flared skirt', circle: 'circle skirt', godet: 'godet skirt', tiered: 'tiered skirt', trumpet: 'trumpet skirt' } }),
    taper: numF(0.75, 0.95, 0.82, { gc: 'pencil-skirt.flare', level: 'proportion' }),
    suns: numF(0.5, 1.9, 1.0, { gc: 'flare-skirt.suns', level: 'proportion' }),
    godets: { t: 'obj', gc: 'godet-skirt num_inserts, insert_w, insert_depth', level: 'silhouette', fields: {
      count: intF(4, 12, 6), widthCm: numF(10, 40, 18), depthCm: numF(10, 50, 25) } },
    tiers: { t: 'obj', gc: 'levels-skirt num_levels, level_ruffle', level: 'silhouette', fields: {
      count: intF(2, 4, 3), ruffle: numF(1, 2, 1.4) } },
    folds: enumF(FOLDS, null, { level: 'detail', fp: { gathered: 'gathering', pleated: 'pleat' } }),
  },
  leg: {
    length: enumF(['knee', 'cropped', 'ankle', 'floor'], 'ankle', { gc: 'pants.length', level: 'proportion', fp: { knee: 'knee (length)', cropped: 'crop (pants)', floor: 'floor (length)' }, words: { knee: 'knee length', cropped: 'cropped length', ankle: 'ankle length', floor: 'floor length' } }),
    silhouette: enumF(['straight', 'wide', 'flared', 'balloon', 'tapered', 'column'], 'wide', { gc: 'pants.width, pants.flare', level: 'silhouette',
      fp: { straight: 'straight', wide: 'wide leg', flared: 'bell bottom', balloon: 'balloon', tapered: 'peg', column: 'straight' },
      words: { straight: 'straight leg', wide: 'wide leg', flared: 'flared leg', balloon: 'balloon leg', tapered: 'tapered leg', column: 'column leg' } }),
    shape: { t: 'obj', gc: 'pants.width, pants.flare', level: 'silhouette', fields: { knee: numF(0.5, 2.0, 1.0), hem: numF(0.5, 2.4, 1.0) } },
    crease: boolF(false, { level: 'detail', words: { true: 'pressed crease' } }),
    hemSplit: numF(0, 12, 0, { level: 'detail' }),
    cuff: enumF(['none', 'band'], 'none', { gc: 'pants.cuff', level: 'detail', words: { band: 'cuffed hem' } }),
  },
  hem: {
    shape: enumF(['level', 'curve', 'high-low', 'point', 'handkerchief'], 'level', { level: 'proportion', fp: { 'high-low': 'high low' }, words: { curve: 'curved hem', 'high-low': 'high-low hem', point: 'pointed hem', handkerchief: 'handkerchief hem' } }),
    frontCm: numF(-15, 15, 0, { level: 'proportion' }),
    backCm: numF(-10, 65, null, { level: 'proportion' }),
    dropCm: numF(0, 50, null, { level: 'proportion' }),
    pointDeg: intF(0, 359, 0, { level: 'proportion' }),
  },
  asym: {
    side: enumF(['none', 'left', 'right'], 'none', { gc: 'left.enable_asym', level: 'silhouette', fp: { left: 'asymmetrical', right: 'asymmetrical' }, words: { left: 'asymmetric (left lower)', right: 'asymmetric (right lower)' } }),
    strapless: boolF(false, { gc: 'left.shirt.strapless', level: 'silhouette', fp: { true: 'one shoulder' }, words: { true: 'one shoulder' } }),
    hemCm: numF(-20, 40, 0, { gc: 'flare-skirt.asymm.front_length', level: 'proportion' }),
    neckDropCm: numF(0, 20, 0, { level: 'proportion' }),
  },
  wrap: {
    overlapCm: numF(10, 25, 18, { level: 'proportion' }),
    side: enumF(['left', 'right'], 'right', { level: 'silhouette' }),
    fasten: enumF(['snaps', 'tie'], 'snaps', { level: 'detail' }),
    showReverse: boolF(true, { level: 'detail' }),
  },
  slits: { t: 'list', max: 2, gc: 'pencil-skirt front/back/left/right_slit', level: 'detail', fp: 'slit', fields: {
    at: enumF(['cf', 'cb', 'left', 'right', 'left-front', 'right-front'], 'cb'), heightCm: numF(8, 60, 18) } },
  pleats: {
    style: enumF(['none', 'knife', 'box'], 'none', { level: 'silhouette', fp: { knife: 'pleat', box: 'pleat' }, words: { knife: 'knife pleats', box: 'box pleats' } }),
    count: intF(12, 36, 28, { level: 'detail' }),
    depthCm: numF(0, 2.5, 1.4, { level: 'detail' }),
    stitchedCm: numF(6, 15, 8, { level: 'detail' }),
  },
  cutouts: { t: 'list', max: 2, level: 'detail', fp: 'cutout', fields: {
    at: enumF(['waist-pair', 'underbust', 'slash', 'back'], 'slash'), sizeCm: numF(3, 12, 8) } },
  // Fit Standard 0.2. A skirt or shorts base may carry a finished lip hem. hemLip is a single value of the cut
  // (cut.hemLip = true), not a sub-object.
  hemLip: boolF(false, { level: 'proportion', words: { true: 'lip hem' } }),
});
const SCALAR_TYPES = new Set(['enum', 'num', 'int', 'bool']);
/** A cut key that holds a single value (hemLip) rather than a sub-object or a list. */
export const isScalar = (sub) => !!VOCAB[sub] && SCALAR_TYPES.has(VOCAB[sub].t);

// Style-dependent defaults (the agent may override each number).
const NECK_DEFAULTS = {
  crew: { depthCm: 2, widthCm: 8, backDepthCm: 1.5, heightCm: 4 },
  square: { depthCm: 8, widthCm: 9, backDepthCm: 4, heightCm: 4 },
  boat: { depthCm: 2, widthCm: 11, backDepthCm: 3, heightCm: 4 },
  high: { depthCm: 0.5, widthCm: 7, backDepthCm: 1.5, heightCm: 4 },
  v: { depthCm: 14, widthCm: 8, backDepthCm: 2, heightCm: 4 },
  sweetheart: { depthCm: 12, widthCm: 9, backDepthCm: 3, heightCm: 4 },
  plunge: { depthCm: 22, widthCm: 8, backDepthCm: 2, heightCm: 4 },
  keyhole: { depthCm: 3, widthCm: 7, backDepthCm: 1.5, heightCm: 4 },
  funnel: { depthCm: 0, widthCm: 8, backDepthCm: 0, heightCm: 6 },
  stand: { depthCm: 1, widthCm: 7, backDepthCm: 1, heightCm: 4 },
  halter: { depthCm: 6, widthCm: 4, backDepthCm: 16, heightCm: 4 },
  strapless: { depthCm: 0, widthCm: 12, backDepthCm: 0, heightCm: 4 },
};
// Sleeve volume as multiples of the join J at the elbow, the wrist and the hem.
export const SLEEVE_SHAPES = Object.freeze({
  straight: { elbow: 0.8, wrist: 0.62, hem: 0.62 }, bell: { elbow: 0.85, wrist: 1.2, hem: 1.6 },
  bishop: { elbow: 1.0, wrist: 1.3, hem: 0.62 }, puff: { elbow: 1.25, wrist: 0.65, hem: 0.62 },
  lantern: { elbow: 1.5, wrist: 0.9, hem: 0.62 }, gauntlet: { elbow: 0.75, wrist: 0.62, hem: 1.1 },
  trumpet: { elbow: 0.75, wrist: 0.9, hem: 1.9 }, sculpted: { elbow: 0.9, wrist: 0.7, hem: 1.5 },
  custom: { elbow: 1.0, wrist: 1.0, hem: 1.0 },
});
const SLEEVE_FOLDS = { straight: 'smooth', bell: 'flared', bishop: 'smooth', puff: 'gathered', lantern: 'smooth', gauntlet: 'flared', trumpet: 'flared', sculpted: 'smooth' };
export const LEG_SHAPES = Object.freeze({
  straight: { knee: 0.8, hem: 0.75 }, wide: { knee: 1.05, hem: 1.1 }, flared: { knee: 0.8, hem: 1.5 },
  balloon: { knee: 1.35, hem: 0.62 }, tapered: { knee: 0.72, hem: 0.55 },
  // a column is one narrow straight line from the knee to the hem (knowledge 06-shapes); it was
  // 0.95 x J, wider than straight, so 'narrow column trousers' came out baggy (founder check 2)
  column: { knee: 0.68, hem: 0.66 },
});
const SKIRT_FOLDS = { pencil: 'smooth', straight: 'smooth', 'a-line': 'smooth', flared: 'flared', circle: 'flared', godet: 'flared', tiered: 'gathered', trumpet: 'flared' };
const HEM_DEFAULTS = { level: { backCm: 0, dropCm: 0 }, curve: { backCm: 12, dropCm: 0 }, 'high-low': { backCm: 20, dropCm: 0 }, point: { backCm: 0, dropCm: 6 }, handkerchief: { backCm: 0, dropCm: 12 } };
const BODY_EASE = {
  bodycon: { bustCm: 4, waistCm: 3, hipCm: 4, boxiness: 0, armholeDropCm: 0 },
  fitted: { bustCm: 8, waistCm: 5, hipCm: 6, boxiness: 0, armholeDropCm: 0 },
  relaxed: { bustCm: 14, waistCm: 14, hipCm: 12, boxiness: 0.3, armholeDropCm: 0 },
  oversized: { bustCm: 24, waistCm: 30, hipCm: 24, boxiness: 0.6, armholeDropCm: 2 },
};

// ---------------------------------------------------------------------------
// READY: kind -> field -> value -> {phase, status} (final plan 3.3). '*' = any number
// in range; 'true' = the boolean switched on. Conditional rules sit in featureStatus.
// ---------------------------------------------------------------------------

const R = (code) => { const [status, phase] = code.split('/'); return Object.freeze({ status, phase }); };
const all = (values, code) => Object.fromEntries(values.map((v) => [v, R(code)]));
const vals = (sub, f) => VOCAB[sub][f].values;
function freezeReady(o) { for (const k of Object.keys(o)) { for (const f of Object.keys(o[k])) Object.freeze(o[k][f]); Object.freeze(o[k]); } return Object.freeze(o); }

export const READY = freezeReady({
  bodice: {
    'body.length': { crop: R('D/A'), underbust: R('D/A'), waist: R('D/A'), hip: R('C/A'), tunic: R('C/A'), mini: R('C/A') },
    'body.fit': all(vals('body', 'fit'), 'D/A'),
    'body.flare': { '*': R('D/A') },
    'body.closure': { 'cf-zip': R('D/A'), 'back-zip': R('D/A'), wrap: R('C/A2') },
    'body.lines': { none: R('D/A'), princess: R('E/A'), 'princess-panel': R('E/A') },
    'body.waistLap': { true: R('D/A2') },
    'neck.style': { ...all(['crew', 'square', 'boat', 'high', 'v', 'sweetheart', 'plunge', 'keyhole', 'funnel', 'stand'], 'D/A'), halter: R('C/A'), strapless: R('C/A') },
    'neck.depthCm': { '*': R('D/A') }, 'neck.backDepthCm': { '*': R('D/A') }, 'neck.widthCm': { '*': R('D/A') },
    'neck.heightCm': { '*': R('D/A') }, 'neck.curve': { '*': R('D/A') },
    'shoulder.style': { set: R('D/A'), cap: R('D/A'), flat: R('D/A'), none: R('D/A'), sharp: R('C/A'), standing: R('C/A'), pleated: R('C/A') },
    'shoulder.standCm': { '*': R('C/A') },
    'shoulder.armlets': { true: R('D/A') },
    'hem.shape': { level: R('D/A'), curve: R('D/A'), 'high-low': R('D/A'), point: R('D/A'), handkerchief: R('C/A') },
    'hem.frontCm': { '*': R('D/A') }, 'hem.backCm': { '*': R('D/A') }, 'hem.dropCm': { '*': R('D/A') }, 'hem.pointDeg': { '*': R('D/A') },
    'asym.side': { left: R('D/A2'), right: R('D/A2') },
    'asym.strapless': { true: R('D/A2') },
    'asym.hemCm': { '*': R('D/A2') }, 'asym.neckDropCm': { '*': R('D/A2') },
    'wrap.overlapCm': { '*': R('C/A2') }, 'wrap.side': all(['left', 'right'], 'C/A2'), 'wrap.fasten': all(['snaps', 'tie'], 'C/A2'), 'wrap.showReverse': { true: R('C/A2') },
    'cutouts.at': all(VOCAB.cutouts.fields.at.values, 'C/A'), 'cutouts.sizeCm': { '*': R('C/A') },
  },
  sleeve: {
    'sleeve.length': { ...all(vals('sleeve', 'length'), 'D/A'), mini: R('C/A') },
    'sleeve.profile': all(['straight', 'bell', 'bishop', 'puff', 'gauntlet', 'lantern', 'trumpet', 'sculpted', 'custom'], 'D/A'),
    'sleeve.shape': { '*': R('D/A') },
    'sleeve.folds': all(FOLDS, 'D/A'),
    'sleeve.cuff.type': { none: R('D/A'), band: R('D/A'), flare: R('C/A2') },
    'sleeve.cuff.lenCm': { '*': R('D/A') }, 'sleeve.cuff.flare': { '*': R('C/A2') },
    'sleeve.sides': all(vals('sleeve', 'sides'), 'D/A'),
  },
  'skirt-base': {
    'pleats.style': all(vals('pleats', 'style'), 'D/A'),
    'pleats.count': { '*': R('D/A') }, 'pleats.depthCm': { '*': R('D/A') }, 'pleats.stitchedCm': { '*': R('D/A') },
    'slits.at': all(['cf', 'cb', 'left', 'right', 'left-front', 'right-front'], 'D/A'), 'slits.heightCm': { '*': R('D/A') },
    hemLip: { true: R('D/A2') },
  },
  'skirt-length': {
    'skirt.length': all(vals('skirt', 'length'), 'D/A'), 'skirt.extraCm': { '*': R('D/A') },
    'skirt.silhouette': { ...all(['pencil', 'straight', 'a-line', 'flared', 'circle'], 'D/A'), godet: R('D/A2'), tiered: R('E/A2'), trumpet: R('C/A') },
    'skirt.taper': { '*': R('D/A') }, 'skirt.suns': { '*': R('D/A') },
    'skirt.godets': { '*': R('D/A2') }, 'skirt.tiers': { '*': R('E/A2') },
    'skirt.folds': all(FOLDS, 'D/A'),
    'hem.shape': { level: R('D/A'), curve: R('D/A2'), 'high-low': R('D/A2'), point: R('D/A2'), handkerchief: R('C/A2') },
    'hem.frontCm': { '*': R('D/A2') }, 'hem.backCm': { '*': R('D/A2') }, 'hem.dropCm': { '*': R('D/A2') }, 'hem.pointDeg': { '*': R('D/A2') },
    'asym.side': { left: R('D/A2'), right: R('D/A2') }, 'asym.hemCm': { '*': R('D/A2') },
    'wrap.overlapCm': { '*': R('D/A2') }, 'wrap.side': all(['left', 'right'], 'D/A2'), 'wrap.fasten': all(['snaps', 'tie'], 'D/A2'), 'wrap.showReverse': { true: R('D/A2') },
    'slits.at': all(['cf', 'cb', 'left', 'right', 'left-front', 'right-front'], 'D/A'), 'slits.heightCm': { '*': R('D/A') },
  },
  'shorts-base': {},
  'trouser-leg': {
    'leg.length': all(vals('leg', 'length'), 'D/A'),
    'leg.silhouette': all(vals('leg', 'silhouette'), 'D/A'),
    'leg.shape': { '*': R('D/A') }, 'leg.crease': { true: R('D/A') }, 'leg.hemSplit': { '*': R('D/A') }, 'leg.cuff': all(['none', 'band'], 'D/A'),
  },
});

// ---------------------------------------------------------------------------
// Edit levels (final plan 3.7). Paths are relative to a piece's cut; 'drape' and
// 'kinds' are piece-level. Whole-value paths (lists and number groups) compare as one.
// ---------------------------------------------------------------------------

export const LEVELS = Object.freeze(['none', 'colour', 'detail', 'proportion', 'silhouette']);
const LEVEL_RANK = Object.fromEntries(LEVELS.map((l, i) => [l, i]));
const SCOPE_LEVEL = { colour: 'colour', detail: 'detail', proportion: 'proportion', silhouette: 'silhouette', new: 'silhouette' };
const WHOLE = new Set(['sleeve.shape', 'skirt.godets', 'skirt.tiers', 'leg.shape', 'slits', 'cutouts', 'wrap']);

export const FIELD_LEVEL = Object.freeze((() => {
  const out = { drape: 'proportion', kinds: 'silhouette', faces: 'colour', wrap: 'silhouette' };
  for (const [sub, def] of Object.entries(VOCAB)) {
    if (def.t === 'list' || isScalar(sub)) { out[sub] = def.level; continue; }
    for (const [f, fd] of Object.entries(def)) {
      if (fd.t === 'obj') {
        out[`${sub}.${f}`] = fd.level;
        if (!WHOLE.has(`${sub}.${f}`)) for (const [g, gd] of Object.entries(fd.fields)) out[`${sub}.${f}.${g}`] = gd.level || fd.level;
      } else out[`${sub}.${f}`] = fd.level;
    }
  }
  return out;
})());

// ---------------------------------------------------------------------------
// DESIGN_SCHEMA (final plan 3.2), in the runtime's strict subset.
// ---------------------------------------------------------------------------

const sObj = (properties, required) => ({ type: 'object', properties, additionalProperties: false, ...(required ? { required } : {}) });
const sArr = (items, maxItems, minItems) => ({ type: 'array', items, maxItems, ...(minItems ? { minItems } : {}) });
const sStr = (maxLength) => ({ type: 'string', maxLength });
const sEnum = (values) => ({ type: 'string', enum: [...values] });

function fieldSchema(fd) {
  switch (fd.t) {
    case 'enum': return sEnum(fd.values);
    case 'num': return { type: 'number', minimum: fd.min, maximum: fd.max };
    case 'int': return { type: 'integer', minimum: fd.min, maximum: fd.max };
    case 'bool': return { type: 'boolean' };
    case 'obj': return sObj(Object.fromEntries(Object.entries(fd.fields).map(([k, g]) => [k, fieldSchema(g)])));
    case 'list': return sArr(sObj(Object.fromEntries(Object.entries(fd.fields).map(([k, g]) => [k, fieldSchema(g)]))), fd.max);
    default: throw new Error(`design-spec: unknown field type ${fd.t}`);
  }
}
function subSchema(sub) {
  const def = VOCAB[sub];
  if (def.t === 'list' || isScalar(sub)) return fieldSchema(def);
  return sObj(Object.fromEntries(Object.entries(def).map(([f, fd]) => [f, fieldSchema(fd)])));
}

export const CUT_SCHEMA = sObj(Object.fromEntries(CUT_KEYS.map((k) => [k, subSchema(k)])));
export const FACES_SCHEMA = sObj({
  side1: sObj({ print: sEnum(PRINTS), colour: sEnum(COLOUR_IDS), finish: sEnum(FINISH_IDS) }),
  side2: sObj({ colour: sEnum(COLOUR_IDS), finish: sEnum(FINISH_IDS) }),
  edges: sEnum(EDGES),
  // embroidery, sequins, beads and trims (decoration.js checkDecor says the same in words)
  decor: sArr(sObj({ work: sEnum(WORKS), motif: sEnum(MOTIFS), place: sEnum(PLACES), colour: sEnum(THREAD_IDS), accent: sEnum(THREAD_IDS), size: sEnum(SIZES), draw: sStr(DRAW_CHARS) }, ['work']), MAX_DECOR),
});
// reversible: false for a one-faced piece (its lining is side 2; its hardware sits on one face only)
const PIECE_SCHEMA = sObj({ kind: sEnum(DESIGN_KINDS), cut: CUT_SCHEMA, faces: FACES_SCHEMA, drape: sEnum(DRAPES), reversible: { type: 'boolean' } }, ['kind']);
const BORROW_FROM = ['photo1', 'photo2', 'photo3', 'words'];
const BORROW_INTO = ['bodice', 'neck', 'shoulder', 'sleeve', 'hem', 'skirt', 'leg', 'fabric', 'colour', 'drape'];
const BRIEF_SCHEMA = sObj({
  concept: sStr(140), silhouette: sStr(220), front: sStr(160), back: sStr(160), construction: sStr(220), fabric: sStr(160), not: sStr(140),
  borrowed: sArr(sObj({ from: sEnum(BORROW_FROM), take: sStr(100), into: sEnum(BORROW_INTO) }), 6),
}, ['concept', 'silhouette']);
export const LOOKBOOK_DETAILS = Object.freeze(['auto', 'neck', 'shoulder', 'sleeve', 'waist', 'hem', 'back', 'slit', 'pleats', 'wrap', 'leg']);
export const LOOKBOOK_MOVEMENTS = Object.freeze(['auto', 'turn', 'walk', 'sway']);
const LOOKBOOK_SCHEMA = sObj({ detail: sEnum(LOOKBOOK_DETAILS), movement: sEnum(LOOKBOOK_MOVEMENTS) });
// Paths `unset` may name: every cut field, plus drape and the face fields.
const UNSET_PATHS = new Set((() => {
  const out = ['drape', 'faces', 'faces.side1', 'faces.side1.print', 'faces.side1.colour', 'faces.side2', 'faces.side2.colour',
    'faces.side1.finish', 'faces.side2.finish', 'faces.edges', 'faces.decor'];
  for (const [sub, def] of Object.entries(VOCAB)) {
    out.push(sub);
    if (def.t === 'list' || isScalar(sub)) continue;
    for (const [f, fd] of Object.entries(def)) {
      out.push(`${sub}.${f}`);
      if (fd.t === 'obj') for (const g of Object.keys(fd.fields)) out.push(`${sub}.${f}.${g}`);
    }
  }
  return out;
})());

export const DESIGN_SCHEMA = sObj({
  name: sStr(24),
  brief: BRIEF_SCHEMA,
  note: sStr(420),
  keep: sArr({ type: 'integer', minimum: 0, maximum: 15 }, 8),
  option: { type: 'integer', minimum: 1, maximum: 3 },
  asymmetric: { type: 'boolean' }, // a one-sided cut the visitor asked for by name is kept (symmetric by default)
  pieces: sArr(PIECE_SCHEMA, 8),
  patches: sArr(sObj({ index: { type: 'integer', minimum: 0, maximum: 7 }, kind: sEnum(DESIGN_KINDS), cut: CUT_SCHEMA, faces: FACES_SCHEMA, drape: sEnum(DRAPES), unset: sArr(sStr(40), 12) }, ['index']), 8),
  looks: sArr(sObj({ name: sStr(24), direction: sStr(120), brief: BRIEF_SCHEMA, note: sStr(420), asymmetric: { type: 'boolean' }, pieces: sArr(PIECE_SCHEMA, 8) }, ['name', 'pieces']), 3, 2),
  lookbook: LOOKBOOK_SCHEMA,
}, ['name', 'brief', 'note']);

// An edit carries only what changes: the brief is merged with the look's own (looks.js mergeBrief), so it
// may be left out or given in part, and the name defaults to the look's.
const EDIT_BRIEF_SCHEMA = { ...BRIEF_SCHEMA, required: undefined };
delete EDIT_BRIEF_SCHEMA.required;
export const EDIT_DESIGN_SCHEMA = { ...DESIGN_SCHEMA, properties: { ...DESIGN_SCHEMA.properties, brief: EDIT_BRIEF_SCHEMA }, required: ['note'] };

export const DESIGN_MAX_CHARS = 8000;
/** One whole, short design the page accepts as it is: the guide shows it, so a small model has the form to copy. */
export const DESIGN_EXAMPLE = JSON.stringify({
  name: 'Name', brief: { concept: 'mood and tension', silhouette: 'the outline' }, note: 'The key choice, and one practical line.',
  pieces: [
    { kind: 'bodice', cut: { body: { length: 'waist', fit: 'fitted' }, neck: { style: 'boat' } }, faces: { side1: { colour: 'pearl', print: 'plain' }, side2: { colour: 'black' } }, drape: 'medium' },
    { kind: 'trouser-leg', cut: { leg: { length: 'ankle', silhouette: 'straight' } }, faces: { side1: { fabric: 'cotton-poplin', colour: 'white' } }, drape: 'crisp' },
  ],
});
export const MODES = Object.freeze(['create', 'edit', 'options']);
export const SCOPES = Object.freeze(['new', 'silhouette', 'proportion', 'detail', 'colour']);

// The preset shape (final plan 11), fixed here; config.js PRESETS (WP-8) follow it.
// Legacy presets keep {id, label, legacy: true, modules: [{kind, options}]}.
export const PRESET_SCHEMA = sObj({
  id: sStr(32), label: sStr(120), legacy: { type: 'boolean' }, name: sStr(24), note: sStr(420), brief: BRIEF_SCHEMA,
  modules: sArr(sObj({ kind: sEnum(KINDS), cut: CUT_SCHEMA, faces: FACES_SCHEMA, drape: sEnum(DRAPES),
    options: sObj({ neckline: sStr(16), length: sStr(16), shape: sStr(16) }) }, ['kind']), 8, 1),
  lookbook: LOOKBOOK_SCHEMA,
}, ['id', 'label', 'modules']);

checkSchema(DESIGN_SCHEMA);
checkSchema(PRESET_SCHEMA);

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const r1 = (n) => Math.round(n * 10) / 10;
const r2 = (n) => Math.round(n * 100) / 100;
const clampN = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const getPath = (o, path) => path.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
function setPath(o, path, value) {
  const keys = path.split('.');
  let t = o;
  for (const k of keys.slice(0, -1)) { if (!isObj(t[k])) t[k] = {}; t = t[k]; }
  t[keys[keys.length - 1]] = value;
}
function deletePath(o, path) {
  const keys = path.split('.');
  const stack = [o];
  let t = o;
  for (const k of keys.slice(0, -1)) { if (!isObj(t[k])) return false; t = t[k]; stack.push(t); }
  const last = keys[keys.length - 1];
  if (!Object.hasOwn(t, last)) return false;
  delete t[last];
  for (let i = keys.length - 2; i >= 0; i--) { const parent = stack[i]; if (isObj(parent[keys[i]]) && !Object.keys(parent[keys[i]]).length) delete parent[keys[i]]; else break; }
  return true;
}
const canon = (v) => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon(v[k])}`).join(',')}}` : JSON.stringify(v));
function fnv(s, seed) {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
const joinWords = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const defaultJ = (kind, band = 'B') => joinCircumference(kind === 'sleeve' ? 'sleeve' : kind === 'trouser-leg' ? 'trouser-leg' : 'skirt-length', band) || joinCircumference('skirt-length', 'B');
const bodyNumbers = (m = {}) => {
  const height = typeof m.height === 'number' ? m.height : 165;
  const hip = typeof m.hip === 'number' ? m.hip : 98;
  return {
    backLength: typeof m.backLength === 'number' ? m.backLength : DERIVED.backLength({ height }),
    hipDepth: typeof m.hipDepth === 'number' ? m.hipDepth : 20.5,
    rise: typeof m.riseCm === 'number' ? m.riseCm : 0.17 * height + 0.06 * hip - 4,
  };
};

// ---------------------------------------------------------------------------
// resolveCut: every applicable field filled with its (style-dependent) default.
// Tolerant: ignores sub-objects that do not apply and values outside the vocabulary.
// ---------------------------------------------------------------------------

function fillFields(fields, given) {
  const out = {};
  for (const [k, fd] of Object.entries(fields)) {
    const g = isObj(given) ? given[k] : undefined;
    if (fd.t === 'obj') out[k] = fillFields(fd.fields, g);
    else if (fd.t === 'enum') out[k] = fd.values.includes(g) ? g : fd.def;
    else if (fd.t === 'bool') out[k] = typeof g === 'boolean' ? g : fd.def;
    else out[k] = typeof g === 'number' && Number.isFinite(g) ? clampN(fd.t === 'int' ? Math.round(g) : g, fd.min, fd.max) : fd.def;
  }
  return out;
}
const listFill = (def, given) => (Array.isArray(given) ? given.filter(isObj).slice(0, def.max).map((x) => fillFields(def.fields, x)) : []);

/** The full cut of a piece: every field that applies to the kind, defaults filled in. */
export function resolveCut(kind, cut) {
  const c = isObj(cut) ? cut : {};
  const subs = CUT_FIELDS[kind] || [];
  const out = {};
  for (const sub of subs) {
    const def = VOCAB[sub];
    if (def.t === 'list') { out[sub] = listFill(def, c[sub]); continue; }
    if (isScalar(sub)) { out[sub] = fillFields({ v: def }, { v: c[sub] }).v; continue; }
    if (sub === 'wrap') continue;
    out[sub] = fillFields(def, c[sub]);
  }
  // dependent defaults
  if (out.neck) {
    const nd = NECK_DEFAULTS[out.neck.style];
    for (const k of ['depthCm', 'widthCm', 'backDepthCm', 'heightCm']) if (out.neck[k] == null) out.neck[k] = nd[k];
  }
  if (out.hem) {
    const hd = HEM_DEFAULTS[out.hem.shape];
    if (out.hem.backCm == null) out.hem.backCm = hd.backCm;
    if (out.hem.dropCm == null) out.hem.dropCm = hd.dropCm;
  }
  if (out.sleeve) {
    if (out.sleeve.length === 'mini' && !c.sleeve?.profile) out.sleeve.profile='straight';
    const p = out.sleeve.profile;
    if (p !== 'custom') out.sleeve.shape = { ...SLEEVE_SHAPES[p] };
    if (out.sleeve.folds == null) out.sleeve.folds = p === 'custom' ? (out.sleeve.shape.hem > 1.3 ? 'flared' : 'smooth') : SLEEVE_FOLDS[p];
  }
  if (out.skirt && out.skirt.folds == null) out.skirt.folds = SKIRT_FOLDS[out.skirt.silhouette];
  if (out.leg) {
    const given = isObj(c.leg) && isObj(c.leg.shape) ? c.leg.shape : {};
    const base = LEG_SHAPES[out.leg.silhouette];
    out.leg.shape = { knee: typeof given.knee === 'number' ? out.leg.shape.knee : base.knee, hem: typeof given.hem === 'number' ? out.leg.shape.hem : base.hem };
  }
  if (subs.includes('wrap')) {
    const wantWrap = kind === 'bodice' ? (out.body.closure === 'wrap' || (isObj(c.wrap) && !(isObj(c.body) && c.body.closure && c.body.closure !== 'wrap'))) : isObj(c.wrap);
    out.wrap = wantWrap ? fillFields(VOCAB.wrap, c.wrap) : null;
    if (kind === 'bodice' && out.wrap) out.body.closure = 'wrap';
  }
  if (out.asym && kind === 'skirt-length') { out.asym.strapless = false; out.asym.neckDropCm = 0; }
  return out;
}

// ---------------------------------------------------------------------------
// Standard v0.1 options from a cut, so MODULE_KINDS stays untouched (3.7).
// ---------------------------------------------------------------------------

const NECK_TO_OPTION = { crew: 'high', square: 'square', boat: 'boat', high: 'high', v: 'v', sweetheart: 'square', plunge: 'v', keyhole: 'v', funnel: 'high', stand: 'high', halter: 'high', strapless: 'square' };
const SLEEVE_LENGTH_TO_OPTION = { mini: 'elbow', elbow: 'elbow', 'three-quarter': 'elbow', wrist: 'wrist', hand: 'wrist' };
const PROFILE_TO_OPTION = { straight: 'straight', bell: 'bell', bishop: 'bishop', puff: 'puff', lantern: 'bishop', gauntlet: 'bell', trumpet: 'bell' };
const SKIRT_TO_OPTION = { pencil: 'straight', straight: 'straight', 'a-line': 'a-line', flared: 'flared', circle: 'flared', godet: 'flared', tiered: 'flared', trumpet: 'flared' };
const LEG_LENGTH_TO_OPTION = { knee: 'knee', cropped: 'ankle', ankle: 'ankle', floor: 'ankle' };
const LEG_TO_OPTION = { straight: 'straight', wide: 'wide', flared: 'flared', balloon: 'balloon', tapered: 'straight', column: 'straight' };
const SKIRT_LENGTH_TO_OPTION = { knee: 'knee', midi: 'midi', maxi: 'maxi', floor: 'maxi' };

function nearestProfile(shape) {
  let best = 'straight', bestD = Infinity;
  for (const p of ['straight', 'bell', 'bishop']) {
    const s = SLEEVE_SHAPES[p];
    const d = (s.elbow - shape.elbow) ** 2 + (s.wrist - shape.wrist) ** 2 + (s.hem - shape.hem) ** 2;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
const pickAllowed = (value, allowed) => (allowed.includes(value) ? value : allowed[0]);

/** The Standard v0.1 options a cut drafts on (always inside MODULE_KINDS). */
export function deriveOptions(kind, cut) {
  const c = resolveCut(kind, cut);
  const K = MODULE_KINDS[kind];
  switch (kind) {
    case 'bodice': {
      const n = c.asym.side !== 'none' && c.asym.strapless ? 'boat' : NECK_TO_OPTION[c.neck.style];
      return { neckline: pickAllowed(n, K.necklines) };
    }
    case 'sleeve': {
      const shape = PROFILE_TO_OPTION[c.sleeve.profile] || nearestProfile(c.sleeve.shape);
      return { length: pickAllowed(SLEEVE_LENGTH_TO_OPTION[c.sleeve.length], K.lengths), shape: pickAllowed(shape, K.shapes) };
    }
    case 'skirt-length':
      return { length: pickAllowed(SKIRT_LENGTH_TO_OPTION[c.skirt.length], K.lengths), shape: pickAllowed(SKIRT_TO_OPTION[c.skirt.silhouette], K.shapes) };
    case 'trouser-leg':
      return { length: pickAllowed(LEG_LENGTH_TO_OPTION[c.leg.length], K.lengths), shape: pickAllowed(LEG_TO_OPTION[c.leg.silhouette], K.shapes) };
    default: return {};
  }
}

/** The cut that a module chosen with Standard options only (legacy presets, old saved pieces) stands for. */
export function cutFromOptions(kind, options) {
  const o = isObj(options) ? options : {};
  switch (kind) {
    case 'bodice': return { neck: { style: NECK_TO_OPTION[o.neckline] === o.neckline ? o.neckline : 'square' } };
    case 'sleeve': return { sleeve: { length: o.length === 'elbow' ? 'elbow' : 'wrist', profile: ['straight', 'bell', 'bishop', 'puff'].includes(o.shape) ? o.shape : 'bishop' } };
    case 'skirt-length': return { skirt: { length: ['knee', 'midi', 'maxi'].includes(o.length) ? o.length : 'midi', silhouette: ['straight', 'a-line', 'flared'].includes(o.shape) ? o.shape : 'a-line' } };
    case 'trouser-leg': return { leg: { length: o.length === 'knee' ? 'knee' : 'ankle', silhouette: ['straight', 'wide', 'flared', 'balloon'].includes(o.shape) ? o.shape : 'wide' } };
    default: return {};
  }
}
const pieceCut = (p) => (isObj(p.cut) ? p.cut : p.options ? cutFromOptions(p.kind, p.options) : {});

// ---------------------------------------------------------------------------
// Hems (3.4): one function for drafters and mesh, so pattern and 3D cannot drift.
// Positive = below the nominal hem line.
// ---------------------------------------------------------------------------

const DEG = Math.PI / 180;
const angDist = (a, b) => { const d = (((a - b) % 360) + 360) % 360; return Math.min(d, 360 - d); };

/** Hem offset in cm at angle thetaDeg (0 = CF, 90 = wearer's left, 180 = CB). */
export function hemOffsetCm(thetaDeg, hem = {}, asym = null) {
  const h = isObj(hem) ? hem : {};
  const shape = VOCAB.hem.shape.values.includes(h.shape) ? h.shape : 'level';
  const hd = HEM_DEFAULTS[shape];
  const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const front = num(h.frontCm, 0), back = num(h.backCm, hd.backCm), drop = num(h.dropCm, hd.dropCm), p = num(h.pointDeg, 0);
  const th = num(thetaDeg, 0) * DEG, c = Math.cos(th), s = Math.sin(th);
  let y = 0;
  if (shape === 'high-low') y = front + (back - front) * ((1 - c) / 2) ** 1.5;
  else if (shape === 'curve') y = front + (back - front) * (1 - c) / 2 - 2 * s * s;
  else if (shape === 'point') y = drop * Math.max(0, 1 - angDist(num(thetaDeg, 0), p) / 35);
  else if (shape === 'handkerchief') y = drop * (1 + Math.cos(4 * th)) / 2;
  if (isObj(asym) && (asym.side === 'left' || asym.side === 'right')) {
    const sign = asym.side === 'left' ? 1 : -1;
    y += num(asym.hemCm, 0) * (1 + sign * s) / 2;
  }
  return Math.abs(y) < 1e-9 ? 0 : y;
}

// ---------------------------------------------------------------------------
// 3D mapping (3.8): the numbers garment-mesh.js draws. It never reads words.
// sizes (all optional): {J, backLengthCm, hipDepth, riseCm, height, hip, rings}
// ---------------------------------------------------------------------------

function ringsFrom(J, stops) { return stops.map(([at, ratio]) => ({ at, ratio: r2(ratio), circ: J ? r1(ratio * J) : null })); }
function skirtHemRatio(sk, J) {
  switch (sk.silhouette) {
    case 'pencil': return sk.taper;
    case 'straight': return 1.0;
    case 'a-line': return 1.35;
    case 'flared': return 1.75;
    case 'circle': return 1 + 1.6 * sk.suns;
    case 'godet': return 1 + (sk.godets.count * sk.godets.widthCm) / (J || 114);
    case 'tiered': return sk.tiers.ruffle ** (sk.tiers.count - 1);
    case 'trumpet': return 1.8;
    default: return 1.0;
  }
}

/** Does a resolved bodice lap the base's waistband (Fit Standard 0.2)? Only a waist-length bodice does. */
const lapsWaist = (body) => !!(body && body.waistLap && body.length === 'waist');
/** Bodice hem below the waist (cm, negative above) for a resolved body, before the hem shape. */
function bodiceLengthCm(body, nb) {
  const L = { crop: -6, underbust: -0.28 * nb.backLength, waist: 0, hip: nb.hipDepth, tunic: nb.hipDepth + 12, mini: nb.rise + 10 }[body.length];
  return L + (lapsWaist(body) ? WAIST_LAP_CM : 0);
}

/** shape3d.design for a resolved cut (the drafters emit it with their drafted sizes). */
export function design3d(kind, resolvedCut, sizes = {}, drape = 'medium') {
  const c = isObj(resolvedCut) ? resolvedCut : resolveCut(kind, {});
  const z = isObj(sizes) ? sizes : {};
  const dr = DRAPES.includes(drape) ? drape : 'medium';
  const J = typeof z.J === 'number' ? z.J : defaultJ(kind, z.band);
  const nb = bodyNumbers({ backLength: z.backLengthCm, hipDepth: z.hipDepth, riseCm: z.riseCm, height: z.height, hip: z.hip });
  switch (kind) {
    case 'bodice': {
      const L = bodiceLengthCm(c.body, nb);
      const oneShoulder = c.asym.side !== 'none' && c.asym.strapless;
      const bareSide = oneShoulder ? c.asym.side : ['halter', 'strapless'].includes(c.neck.style) ? 'both' : null;
      return {
        v: SPEC_VERSION, kind, drape: dr,
        lengthCm: r1(L), ease: { ...BODY_EASE[c.body.fit] }, flare: c.body.flare, closure: c.body.closure,
        hem: { ...c.hem }, asym: { ...c.asym },
        neck: { style: c.neck.style, frontDepthCm: c.neck.depthCm, backDepthCm: c.neck.backDepthCm, widthCm: c.neck.widthCm, heightCm: ['funnel', 'stand'].includes(c.neck.style) ? c.neck.heightCm : 0, curve: c.neck.curve, bareSide, dropSide: c.asym.side !== 'none' && c.asym.neckDropCm > 0 ? c.asym.side : null },
        shoulder: { style: c.shoulder.style, capRootCirc: typeof z.capRootCirc === 'number' ? z.capRootCirc : null, capHeightCm: typeof z.capHeightCm === 'number' ? z.capHeightCm : null, standCm: c.shoulder.style === 'standing' ? c.shoulder.standCm : 0 },
        armlets: c.shoulder.armlets,
        seams: c.body.lines === 'none' ? [] : ['princess-front', 'princess-back'],
        panels: c.body.lines === 'princess-panel' ? [{ at: 'cf', face: 'side2' }] : [],
        cutouts: c.cutouts.map((x) => ({ ...x })),
        collar: ['funnel', 'stand'].includes(c.neck.style) ? { style: c.neck.style, heightCm: c.neck.heightCm } : null,
        lacing: { sides: true, minCm: 6 },
        wrap: c.wrap ? { ...c.wrap } : null,
        // Fit Standard 0.2 (only when cut so, so every other bodice is drawn as before)
        ...(lapsWaist(c.body) ? { lap: { cm: WAIST_LAP_CM, snaps: 4, depthCm: 1.5 } } : {}),
      };
    }
    case 'sleeve': {
      // The short pair uses the fitted crowns from the bodice, with no cuff or wrist.
      if (c.sleeve.length === 'mini') return {
        v: SPEC_VERSION, kind, drape: dr, length: 'mini', profile: 'straight',
        side: 'both', joinCount: 2, rings: ringsFrom(J, [['hem', 1]]),
      };
      const sh = c.sleeve.shape;
      const rings = ringsFrom(J, [['join', 1], ['elbow', sh.elbow], ['wrist', sh.wrist], ['hem', sh.hem]]);
      const hemCirc = sh.hem * J;
      return {
        v: SPEC_VERSION, kind, drape: dr, length: c.sleeve.length, extraCm: c.sleeve.length === 'hand' ? 6 : 0, profile: c.sleeve.profile,
        rings, folds: c.sleeve.folds, side: c.sleeve.sides, joinCount: c.sleeve.sides === 'both' ? 2 : 1,
        cuff: { ...c.sleeve.cuff }, thumbLoop: c.sleeve.length === 'hand',
        wristSplitCm: c.sleeve.length !== 'elbow' && hemCirc < 23 ? 10 : 0,
      };
    }
    case 'skirt-base':
      return {
        v: SPEC_VERSION, kind, drape: dr, pleats: { ...c.pleats }, slits: c.slits.map((x) => ({ ...x })),
        // Fit Standard 0.2 (only when cut so, so every other base is drawn as before)
        ...(c.hemLip ? { hemLip: true } : {}),
      };
    case 'skirt-length': {
      const sk = c.skirt;
      const hemR = skirtHemRatio(sk, J);
      const stops = sk.silhouette === 'trumpet' ? [['join', 1], ['knee', 0.92], ['hem', hemR]] : sk.silhouette === 'pencil' ? [['join', 1], ['knee', (1 + sk.taper) / 2], ['hem', sk.taper]] : [['join', 1], ['hem', hemR]];
      return {
        v: SPEC_VERSION, kind, drape: dr, length: sk.length, extraCm: sk.length === 'floor' ? 4 + sk.extraCm : sk.extraCm, silhouette: sk.silhouette,
        rings: ringsFrom(J, stops), folds: sk.folds,
        hem: { ...c.hem }, asym: { side: c.asym.side, hemCm: c.asym.hemCm }, slits: c.slits.map((x) => ({ ...x })),
        wrap: c.wrap ? { ...c.wrap } : null,
        godets: sk.silhouette === 'godet' ? { ...sk.godets } : null,
        tiers: sk.silhouette === 'tiered' ? { ...sk.tiers } : null,
      };
    }
    case 'trouser-leg': {
      const lg = c.leg;
      const hemCirc = lg.shape.hem * J;
      return {
        v: SPEC_VERSION, kind, drape: dr, length: lg.length, extraCm: lg.length === 'floor' ? 4 : lg.length === 'cropped' ? -8 : 0, silhouette: lg.silhouette,
        rings: ringsFrom(J, [['join', 1], ['knee', lg.shape.knee], ['hem', lg.shape.hem]]),
        crease: lg.crease, hemSplit: lg.hemSplit, cuff: lg.cuff, ankleZip: hemCirc < 36,
      };
    }
    case 'shorts-base':
      return { v: SPEC_VERSION, kind, drape: dr, ...(c.hemLip ? { hemLip: true } : {}) };
    default: return null;
  }
}

// ---------------------------------------------------------------------------
// Features, status and the honest pattern summary (3.3, 12).
// ---------------------------------------------------------------------------

function fieldDef(path) {
  const [sub, f, g] = path.split('.');
  const def = VOCAB[sub];
  if (!def) return null;
  if (def.t === 'list') return f ? def.fields[f] : def;
  if (isScalar(sub)) return f ? null : def;
  const fd = def[f];
  if (!fd) return null;
  return g ? (fd.fields ? fd.fields[g] : null) : fd;
}

/** Label for a feature in plain words. */
function featureLabel(field, value) {
  const fd = fieldDef(field);
  const words = fd && fd.words && fd.words[String(value)];
  if (words) return words;
  const fp = fd && fd.fp && typeof fd.fp === 'object' && fd.fp[String(value)];
  const named = {
    'hem.backCm': 'back hem depth', 'hem.frontCm': 'front hem level', 'hem.dropCm': 'hem drop', 'hem.pointDeg': 'hem point position',
    'neck.depthCm': 'neck depth', 'neck.backDepthCm': 'back neck depth', 'neck.widthCm': 'neck width', 'neck.heightCm': 'collar height', 'neck.curve': 'neck curve',
    'shoulder.standCm': 'standing shoulder height', 'body.flare': 'flared hem', 'asym.hemCm': 'diagonal hem', 'asym.neckDropCm': 'one-sided neck drop',
    'sleeve.shape': 'sculpted sleeve volume', 'sleeve.cuff.lenCm': 'cuff length', 'sleeve.cuff.flare': 'flared cuff',
    'skirt.taper': 'pencil taper', 'skirt.suns': 'circle fullness', 'skirt.godets': 'godets', 'skirt.tiers': 'tiers', 'skirt.extraCm': 'skirt length adjustment',
    'leg.shape': 'leg shape', 'leg.hemSplit': 'hem split', 'pleats.count': 'pleat count', 'pleats.depthCm': 'pleat depth', 'pleats.stitchedCm': 'stitched pleat depth',
    'wrap.overlapCm': 'wrap overlap', 'wrap.side': 'wrap', 'wrap.fasten': value === 'tie' ? 'tie fastening' : 'snap fastening', 'wrap.showReverse': 'reverse face at the wrap',
    'cutouts.at': `${String(value).replace('-', ' ')} cutout`, 'cutouts.sizeCm': 'cutout size', 'slits.at': `${String(value).replace('-', ' ')} slit`, 'slits.heightCm': 'slit height',
  }[field];
  if (named) return named;
  if (fp) return fp;
  return `${field.split('.').pop()} ${value}`;
}

/** Status of one feature, with the conditional rules (critique 10). */
function featureStatus(kind, field, value, resolved, ctx) {
  const row = READY[kind] && READY[kind][field];
  if (!row) return null;
  const hit = row[typeof value === 'boolean' ? String(value) : typeof value === 'number' || isObj(value) ? '*' : value] || row['*'];
  if (!hit) return null;
  let { status, phase } = hit;
  if (kind === 'bodice' && (field === 'hem.shape' || field === 'hem.backCm') && ['high-low', 'curve'].includes(resolved.hem.shape)) {
    const { hipDepth } = bodyNumbers(ctx && ctx.measurements);
    if (resolved.hem.backCm > hipDepth - 2) status = 'C';
  }
  return { status, phase };
}

/** The features of a piece that differ from its defaults, each with its status. */
export function pieceFeatures(kind, cut, ctx = {}) {
  const c = isObj(cut) ? cut : {};
  const resolved = resolveCut(kind, c);
  const out = [];
  const seen = new Set();
  const push = (field, value) => {
    const key = typeof value === 'string' || typeof value === 'boolean' ? `${field}=${value}` : field;
    if (seen.has(key)) return;
    const st = featureStatus(kind, field, value, resolved, ctx);
    if (!st) return;
    seen.add(key);
    out.push({ key, field, value, label: featureLabel(field, value), status: st.status, phase: st.phase });
  };
  for (const field of Object.keys(READY[kind] || {})) {
    const [sub, f] = field.split('.');
    if (!CUT_FIELDS[kind].includes(sub)) continue;
    const def = VOCAB[sub];
    if (def.t === 'list') {
      for (const item of resolved[sub]) push(field, item[f]);
      continue;
    }
    if (sub === 'wrap') { if (resolved.wrap) { const v = getPath(resolved, field); push(field, v); } continue; }
    const v = getPath(resolved, field);
    if (v === undefined) continue;
    // a feature only when it differs from what the cut would be without it
    const without = clone(c);
    if (isObj(without[sub]) || isScalar(sub)) deletePath(without, field);
    const base = getPath(resolveCut(kind, without), field);
    if (canon(base) === canon(v) && !(field === 'sleeve.shape' && resolved.sleeve.profile === 'custom' && isObj(getPath(c, 'sleeve.shape')))) continue;
    if (fieldDef(field).t === 'bool' && v === false) continue;
    push(field, v);
  }
  return out;
}

/** Pattern status of one piece: drafted, engine (E, needs measurements) or concept (any C). */
export function pieceStatus(kind, cut, ctx = {}) {
  // ctx.pending: feature keys a drafter reports it could not draft yet (they count as C)
  const pending = Array.isArray(ctx.pending) ? ctx.pending : [];
  const isPending = (f) => pending.some((p) => p === f.key || p === f.field || f.field.startsWith(`${p}.`));
  const features = pieceFeatures(kind, cut, ctx).map((f) => (f.status === 'D' && isPending(f) ? { ...f, status: 'C' } : f));
  const concept = features.filter((f) => f.status === 'C');
  const engine = features.filter((f) => f.status === 'E');
  const status = concept.length ? 'concept' : engine.length ? 'engine' : 'drafted';
  return { status, features, concept, engine };
}

/**
 * Pattern summary for a look's pieces ({kind, cut}). E counts as not drafted unless
 * the visitor has entered measurements ({measured: true}); then the engine drafts it.
 */
export function patternSummary(pieces, { measured = false, measurements } = {}) {
  const list = Array.isArray(pieces) ? pieces.filter((p) => isObj(p) && DESIGN_KINDS.includes(p.kind)) : [];
  const per = list.map((p, index) => {
    const st = pieceStatus(p.kind, pieceCut(p), { measurements });
    const drafted = st.concept.length === 0 && (st.engine.length === 0 || measured);
    return { index, kind: p.kind, status: st.status, drafted, by: st.engine.length && measured && !st.concept.length ? 'engine' : 'studio', concept: st.concept.map((f) => f.label), engine: st.engine.map((f) => f.label) };
  });
  const drafted = per.filter((p) => p.drafted).length;
  const concepts = [...new Set(per.flatMap((p) => p.concept))];
  const engines = [...new Set(per.flatMap((p) => p.engine))];
  const parts = [`Pattern: ${drafted} of ${per.length} ${per.length === 1 ? 'piece' : 'pieces'} drafted`];
  if (concepts.length) parts.push(`3D concept for now, with the nearest base pattern drafted: ${joinWords(concepts.map((l) => `the ${l}`))}`);
  if (engines.length) parts.push(measured
    ? `drafted by the pattern engine from your measurements: ${joinWords(engines.map((l) => `the ${l}`))}`
    : `drafted by the pattern engine once you enter your measurements: ${joinWords(engines.map((l) => `the ${l}`))}`);
  return { drafted, total: per.length, pieces: per, text: `${parts.join('; ')}.` };
}

// ---------------------------------------------------------------------------
// Fashionpedia words (5.2): describeCut and fashionpediaTerms.
// ---------------------------------------------------------------------------

function termsForPiece(kind, cut, { fpOnly }) {
  const c = resolveCut(kind, cut);
  const feats = pieceFeatures(kind, cut);
  const has = (key) => feats.some((f) => f.key === key || f.field === key);
  const out = [];
  const add = (field, value, always = false) => {
    if (!always && !has(`${field}=${value}`) && !has(field)) return;
    const fd = fieldDef(field);
    const fp = fd && fd.fp ? (typeof fd.fp === 'string' ? fd.fp : fd.fp[String(value)]) : null;
    if (fp) out.push(fp);
    else if (!fpOnly) out.push(featureLabel(field, value));
  };
  switch (kind) {
    case 'bodice':
      add('body.length', c.body.length);
      add('neck.style', c.neck.style, true);
      if (c.asym.side !== 'none' && c.asym.strapless) add('asym.strapless', true, true);
      if (c.shoulder.style === 'none') { if (!c.shoulder.armlets) out.push('sleeveless'); }
      else if (c.shoulder.style !== DEFAULT_SHOULDER) add('shoulder.style', c.shoulder.style, true);
      add('body.fit', c.body.fit);
      if (c.body.flare >= VOCAB.body.flare.fpOver[0]) out.push(VOCAB.body.flare.fpOver[1]);
      add('hem.shape', c.hem.shape);
      if (c.asym.side !== 'none' && !c.asym.strapless) add('asym.side', c.asym.side, true);
      if (c.wrap) { out.push('wrapping'); out.push('surplice (neck)'); }
      add('body.lines', c.body.lines);
      if (c.shoulder.armlets && !fpOnly) out.push('armlets');
      if (c.cutouts.length) out.push('cutout');
      break;
    case 'sleeve':
      add('sleeve.profile', c.sleeve.profile, true);
      add('sleeve.length', c.sleeve.length, true);
      add('sleeve.folds', c.sleeve.folds);
      if (c.sleeve.sides !== 'both') add('sleeve.sides', c.sleeve.sides, true);
      add('sleeve.cuff.type', c.sleeve.cuff.type);
      break;
    case 'skirt-base':
      if (c.pleats.style !== 'none') add('pleats.style', c.pleats.style, true);
      if (c.slits.length) out.push('slit');
      break;
    case 'skirt-length':
      add('skirt.silhouette', c.skirt.silhouette, true);
      add('skirt.length', c.skirt.length, true);
      if (c.wrap) out.push('wrap (skirt)');
      if (c.asym.side !== 'none') out.push('asymmetrical');
      add('hem.shape', c.hem.shape);
      add('skirt.folds', c.skirt.folds);
      if (c.slits.length) out.push('slit');
      break;
    case 'trouser-leg':
      add('leg.silhouette', c.leg.silhouette, true);
      add('leg.length', c.leg.length);
      if (c.leg.crease && !fpOnly) out.push('pressed crease');
      add('leg.cuff', c.leg.cuff);
      break;
    default: break;
  }
  return [...new Set(out)];
}

/** About 60 characters describing a piece's cut, in Fashionpedia words where they exist. */
export function describeCut(kind, cut) {
  const terms = termsForPiece(kind, cut, { fpOnly: false });
  if (!terms.length) return KIND_LABEL[kind] || String(kind);
  let s = '';
  for (const t of terms) {
    const next = s ? `${s}, ${t}` : t;
    if (next.length > 64 && s) break;
    s = next;
  }
  return s;
}

/** The Fashionpedia terms a look card shows, for example ["crop (top)", "halter (neck)", "bell (sleeve)", "pencil", "slit"]. */
export function fashionpediaTerms(look) {
  const pieces = Array.isArray(look) ? look : isObj(look) && Array.isArray(look.pieces) ? look.pieces : isObj(look) && Array.isArray(look.modules) ? look.modules : [];
  const out = [];
  for (const kind of DESIGN_KINDS) for (const p of pieces) if (isObj(p) && p.kind === kind) out.push(...termsForPiece(kind, pieceCut(p), { fpOnly: true }));
  if (pieces.some((p) => isObj(p) && p.kind === 'bodice') && !pieces.some((p) => isObj(p) && p.kind === 'sleeve')) {
    const b = pieces.find((p) => isObj(p) && p.kind === 'bodice');
    if (resolveCut('bodice', pieceCut(b)).shoulder.style === 'none') out.push('sleeveless');
  }
  // a strapless edge with curve 0.5 or more is drawn as a sweetheart edge (mesh-cuts designNeck)
  const sb = pieces.find((p) => isObj(p) && p.kind === 'bodice');
  if (sb) {
    const n = resolveCut('bodice', pieceCut(sb)).neck;
    const i = out.indexOf('straight across (neck)');
    if (n.style === 'strapless' && n.curve >= 0.5 && i >= 0) out[i] = 'sweetheart (neckline)';
  }
  return [...new Set(out)].slice(0, 9);
}

/** Every term fashionpediaTerms can emit (WP-7's vocabulary file must contain them all). */
export const FASHIONPEDIA_TERMS = Object.freeze((() => {
  const out = new Set(['wrapping', 'surplice (neck)', 'wrap (skirt)', 'asymmetrical', 'slit', 'cutout', 'sleeveless', 'flare']);
  for (const def of Object.values(VOCAB)) {
    const fields = def.t === 'list' ? { _: def } : def;
    for (const fd of Object.values(fields)) {
      for (const x of [fd, ...Object.values(fd.fields || {})]) {
        if (typeof x.fp === 'string') out.add(x.fp);
        else if (isObj(x.fp)) Object.values(x.fp).forEach((t) => out.add(t));
      }
    }
  }
  return [...out].sort();
})());

// ---------------------------------------------------------------------------
// Signature (geometry plus drape; faces excluded) and edit levels.
// ---------------------------------------------------------------------------

const piecesOfLook = (x) => (Array.isArray(x) ? x : isObj(x) && Array.isArray(x.pieces) ? x.pieces : isObj(x) && Array.isArray(x.modules) ? x.modules : []);

/** A short stable id for a look's outline: kinds, every resolved geometry field and drape. Faces do not count. */
export function signature(pieces) {
  const list = piecesOfLook(pieces).filter((p) => isObj(p) && DESIGN_KINDS.includes(p.kind))
    .map((p) => ({ kind: p.kind, cut: sigCut(resolveCut(p.kind, pieceCut(p))), drape: DRAPES.includes(p.drape) ? p.drape : 'medium' }))
    .sort((a, b) => DESIGN_KINDS.indexOf(a.kind) - DESIGN_KINDS.indexOf(b.kind) || canon(a).localeCompare(canon(b)));
  const s = canon(list);
  return `sg-${fnv(s, 2166136261)}${fnv(s, 0x9747b28c)}`;
}

// The Fit Standard 0.2 fields at their defaults are left out of a signature, so every look designed
// before them keeps its id.
function sigCut(r) {
  const out = { ...r };
  if (out.hemLip === false) delete out.hemLip;
  if (isObj(out.body) && out.body.waistLap === false) { out.body = { ...out.body }; delete out.body.waistLap; }
  return out;
}

function levelOf(path, a, b) {
  if (path === 'body.closure') return a === 'wrap' || b === 'wrap' ? 'silhouette' : 'detail';
  if (FIELD_LEVEL[path]) return FIELD_LEVEL[path];
  const parts = path.split('.');
  while (parts.length > 1) { parts.pop(); if (FIELD_LEVEL[parts.join('.')]) return FIELD_LEVEL[parts.join('.')]; }
  return 'detail';
}
function diffCut(a, b, prefix, out) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) {
    const path = prefix ? `${prefix}.${k}` : k;
    const va = a ? a[k] : undefined, vb = b ? b[k] : undefined;
    if (canon(va) === canon(vb)) continue;
    if (WHOLE.has(path) || !isObj(va) || !isObj(vb)) out.push({ field: path, level: levelOf(path, va, vb) });
    else diffCut(va, vb, path, out);
  }
}
function pairPieces(a, b) {
  const pa = piecesOfLook(a).filter((p) => isObj(p) && DESIGN_KINDS.includes(p.kind));
  const pb = piecesOfLook(b).filter((p) => isObj(p) && DESIGN_KINDS.includes(p.kind));
  return { pa, pb };
}
function diffLooks(a, b, { faces }) {
  const { pa, pb } = pairPieces(a, b);
  const out = [];
  const ka = pa.map((p) => p.kind).sort().join(','), kb = pb.map((p) => p.kind).sort().join(',');
  if (ka !== kb) out.push({ field: 'kinds', level: 'silhouette' });
  for (const kind of DESIGN_KINDS) {
    const x = pa.find((p) => p.kind === kind), y = pb.find((p) => p.kind === kind);
    if (!x || !y) continue;
    const d = [];
    diffCut(resolveCut(kind, pieceCut(x)), resolveCut(kind, pieceCut(y)), '', d);
    for (const e of d) out.push({ field: `${kind}.${e.field}`, level: e.level, kind, path: e.field });
    if ((x.drape || 'medium') !== (y.drape || 'medium')) out.push({ field: `${kind}.drape`, level: 'proportion', kind, path: 'drape' });
    if (faces && canon(x.faces || {}) !== canon(y.faces || {})) out.push({ field: `${kind}.faces`, level: 'colour', kind, path: 'faces' });
  }
  return out;
}

/** How two looks differ, field by field, with each field's level. Faces are ignored. */
export function differsBy(a, b) { return diffLooks(a, b, { faces: false }).map(({ field, level }) => ({ field, level })); }

/** The highest level at which `after` differs from `before`: none, colour, detail, proportion or silhouette. */
export function cutLevel(before, after) {
  return diffLooks(before, after, { faces: true }).reduce((lv, d) => (LEVEL_RANK[d.level] > LEVEL_RANK[lv] ? d.level : lv), 'none');
}

// ---------------------------------------------------------------------------
// mergeEdit: patches onto a look; `unset` returns fields to their defaults.
// ---------------------------------------------------------------------------

function mergeInto(target, patch) {
  for (const [k, v] of Object.entries(patch)) {
    if (isObj(v) && isObj(target[k])) mergeInto(target[k], v);
    else target[k] = clone(v);
  }
  return target;
}

/** Apply patches [{index, cut, faces, drape, unset}] to look.pieces. Never mutates its input. */
export function mergeEdit(look, patches, { path = 'design.patches' } = {}) {
  const base = clone(isObj(look) ? look : { pieces: Array.isArray(look) ? look : [] });
  if (!Array.isArray(base.pieces)) base.pieces = [];
  const warnings = [];
  const list = Array.isArray(patches) ? patches : [];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!isObj(p) || !Number.isInteger(p.index) || p.index < 0 || p.index >= base.pieces.length) {
      return { ok: false, field: `${path}[${i}].index`, reason: `There is no piece ${isObj(p) ? p.index : '?'} in this look; the pieces are numbered 0 to ${base.pieces.length - 1}. To add a piece, give its kind too.` };
    }
    const piece = base.pieces[p.index];
    if (!isObj(piece.cut)) piece.cut = clone(pieceCut(piece));
    delete piece.options;
    for (const u of Array.isArray(p.unset) ? p.unset : []) {
      if (!UNSET_PATHS.has(u)) { warnings.push(`${path}[${i}].unset "${u}" is not a design field and was ignored.`); continue; }
      if (u === 'drape') delete piece.drape;
      else if (u.startsWith('faces')) { if (u === 'faces') delete piece.faces; else if (piece.faces) deletePath(piece.faces, u.slice(6)); }
      else deletePath(piece.cut, u);
    }
    if (isObj(p.cut)) mergeInto(piece.cut, p.cut);
    if (isObj(p.faces)) piece.faces = mergeInto(isObj(piece.faces) ? piece.faces : {}, p.faces);
    if (typeof p.drape === 'string') piece.drape = p.drape;
  }
  return { ok: true, look: base, warnings };
}

const BASE_OF = { sleeve: 'bodice', 'skirt-length': 'skirt-base', 'trouser-leg': 'shorts-base' };
const ONLY_IN = { sleeve: 'sleeve', skirt: 'skirt-length', leg: 'trouser-leg' }; // a cut setting that belongs to one kind alone

/**
 * An edit that adds to the look, or names only some of its pieces, as the whole look: {raw, scope, kept: [kind], added: [kind]},
 * or null when the edit is an ordinary one. before = the look's pieces.
 * - A patch adds a piece when its number is new, or its kind is one the look lacks. A patch that names another piece's kind, or
 *   sleeve settings on the top, is for that piece.
 * - design.pieces with sleeves and no top (a length without its mini, legs without their shorts) keeps what they zip onto,
 *   and an edit of the lower pieces alone keeps the top: naming the sleeves never takes the gown away.
 * - A new piece that names no cloth is cut in the cloth of the piece it zips onto.
 */
export function addToLook(raw, before, scope) {
  if (!isObj(raw) || !Array.isArray(before) || !before.length) return null;
  const at = (kind) => before.findIndex((p) => p.kind === kind);
  const bare = (p) => Object.fromEntries(['kind', 'cut', 'faces', 'drape', 'reversible'].filter((k) => p[k] !== undefined).map((k) => [k, clone(p[k])]));
  const dressed = (p) => {
    const base = before[at(BASE_OF[p.kind])], f = isObj(p.faces) ? p.faces : {};
    if (!base || !isObj(base.faces)) return p;
    const own = Object.fromEntries(['side1', 'side2', 'edges'].filter((k) => base.faces[k] !== undefined && f[k] === undefined).map((k) => [k, clone(base.faces[k])]));
    return Object.keys(own).length ? { ...p, faces: { ...own, ...f } } : p;
  };
  if (Array.isArray(raw.pieces) && raw.pieces.length) {
    if (!raw.pieces.every((p) => isObj(p) && DESIGN_KINDS.includes(p.kind))) return null;
    const has = (kind) => raw.pieces.some((p) => p.kind === kind);
    const kept = before.filter((p) => !has(p.kind) && (Object.entries(BASE_OF).some(([ext, base]) => base === p.kind && has(ext))
      || (['bodice', 'sleeve'].includes(p.kind) && at('bodice') >= 0 && !has('bodice') && !(p.kind === 'sleeve' && has('sleeve')))));
    const pieces = raw.pieces.map((p) => (at(p.kind) < 0 ? dressed(p) : p));
    if (!kept.length && pieces.every((p, i) => p === raw.pieces[i])) return null;
    return { raw: { ...raw, pieces: [...kept.map(bare), ...pieces] }, scope, kept: kept.map((p) => p.kind), added: [] };
  }
  const patches = []; const added = []; let moved = false;
  for (const p of Array.isArray(raw.patches) ? raw.patches : []) {
    if (!isObj(p)) { patches.push(p); continue; }
    const cut = isObj(p.cut) ? p.cut : {}, target = Number.isInteger(p.index) && before[p.index] ? before[p.index].kind : null;
    const parts = [];
    if (target === 'bodice' && isObj(cut.sleeve) && (!p.kind || p.kind === 'bodice')) {
      const { sleeve, ...rest } = cut, only = !Object.keys(rest).length;
      parts.push([{ cut: { sleeve }, ...(only && p.faces ? { faces: p.faces } : {}), ...(only && p.drape ? { drape: p.drape } : {}) }, 'sleeve']);
      if (!only) parts.push([{ ...p, cut: rest }, 'bodice']);
    } else parts.push([p, DESIGN_KINDS.includes(p.kind) ? p.kind : target || ONLY_IN[Object.keys(cut).find((k) => ONLY_IN[k])] || null]);
    for (const [q, kind] of parts) {
      if (!kind || kind === target) { patches.push(q); continue; }
      moved = true;
      if (at(kind) >= 0) patches.push({ ...q, index: at(kind) });
      else added.push(dressed({ kind, cut: {}, ...bare({ ...q, kind }) }));
    }
  }
  if (!moved) return null;
  if (!added.length) return { raw: { ...raw, patches }, scope, kept: [], added: [] };
  const m = mergeEdit({ pieces: before.map(bare) }, patches);
  if (!m.ok) return null;
  const { patches: _, ...rest } = raw;
  return { raw: { ...rest, pieces: [...m.look.pieces, ...added] }, scope: 'silhouette', kept: [], added: added.map((p) => p.kind) };
}

// ---------------------------------------------------------------------------
// Parsing, unknown keys and runtime validation (3.1)
// ---------------------------------------------------------------------------

/** Remove keys the schema does not declare (any depth) and shorten over-long free text, with a warning each. */
export function stripUnknown(schema, value, path = 'design', warnings = []) {
  if (schema.type === 'object' && isObj(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (!Object.hasOwn(schema.properties, k) || k === '__proto__' || k === 'constructor' || k === 'prototype') { warnings.push(`${path}.${k} is not a design field and was ignored.`); continue; }
      out[k] = stripUnknown(schema.properties[k], v, `${path}.${k}`, warnings).value;
    }
    return { value: out, warnings };
  }
  if (schema.type === 'array' && Array.isArray(value)) {
    let arr = value;
    if (schema.maxItems !== undefined && arr.length > schema.maxItems) { warnings.push(`${path} has more than ${schema.maxItems} items; the extra items were ignored.`); arr = arr.slice(0, schema.maxItems); }
    return { value: arr.map((v, i) => stripUnknown(schema.items, v, `${path}[${i}]`, warnings).value), warnings };
  }
  if (schema.type === 'string' && !schema.enum && typeof value === 'string' && schema.maxLength !== undefined && value.length > schema.maxLength) {
    warnings.push(`${path} was shortened to ${schema.maxLength} characters.`);
    return { value: shortenText(value, schema.maxLength), warnings };
  }
  return { value, warnings };
}

// Shortens text to max characters at the last full sentence, or else the last whole word, so a
// note or brief line never ends mid-word ("... Make a toile" was shown in a founder check).
export function shortenText(text, max) {
  const cut = text.slice(0, max);
  if (text.length <= max) return text;
  const sentence = Math.max(cut.lastIndexOf('. '), text[max] === ' ' && /\.$/.test(cut) ? max - 1 : -1);
  if (sentence >= max * 0.6) return cut.slice(0, sentence + 1).trim();
  const word = cut.lastIndexOf(' ');
  return (word >= max * 0.5 ? cut.slice(0, word) : cut).replace(/[\s,;:]+$/, '');
}

function schemaAt(schema, path) {
  const tokens = path.replace(/\[(\d+)\]/g, '.$1').split('.').slice(1);
  let s = schema;
  for (const t of tokens) {
    if (!s) return null;
    if (s.type === 'array') s = s.items;
    else if (s.type === 'object') s = s.properties[t];
    else return null;
  }
  return s;
}
const valueAt = (obj, path) => path.replace(/\[(\d+)\]/g, '.$1').split('.').slice(1).reduce((v, k) => (v == null ? undefined : v[k]), obj);

function explainSchemaError(schema, obj, message) {
  const m = /^(Invalid|Missing|Unexpected) (.+?)\.?$/.exec(String(message));
  if (!m) return { field: 'design', reason: String(message) };
  const [, what, path] = m;
  if (what === 'Missing') return { field: path, reason: `${path} is required.` };
  if (what === 'Unexpected') return { field: path, reason: `${path} is not a design field.` };
  const s = schemaAt(schema, path);
  const v = valueAt(obj, path);
  if (!s) return { field: path, reason: `${path} is not valid.` };
  if (/\.faces\.side[12]\.colour$/.test(path)) return { field: path, reason: `${path} must be one of: ${s.enum.join(', ')}${typeof v === 'string' ? ` (got "${v.slice(0, 40)}")` : ''}; for any other colour name a shop fabric with it, such as {"fabric":"cotton-poplin","colour":"white"}.` };
  if (s.enum) return { field: path, reason: `${path} must be one of: ${s.enum.join(', ')}${typeof v === 'string' ? ` (got "${v.slice(0, 40)}")` : ''}.` };
  switch (s.type) {
    case 'number': case 'integer':
      return { field: path, reason: `${path} must be ${s.type === 'integer' ? 'a whole number' : 'a number'} from ${s.minimum} to ${s.maximum}${typeof v === 'number' ? ` (got ${v})` : ''}.` };
    case 'string': return { field: path, reason: `${path} must be text of at most ${s.maxLength} characters.` };
    case 'boolean': return { field: path, reason: `${path} must be true or false.` };
    case 'array': return { field: path, reason: `${path} must be a list of ${s.minItems ? `${s.minItems} to ` : 'at most '}${s.maxItems} items.` };
    case 'object': return { field: path, reason: `${path} must be an object with these fields: ${Object.keys(s.properties).join(', ')}.` };
    default: return { field: path, reason: `${path} is not valid.` };
  }
}

// Every value the schema refuses, as {field, reason} (so one refusal names them all: a small model mends one
// field a step, and runs out of steps before it has met them one by one). A refused object or list is named
// once, without what is inside it. Missing required fields are missingRequired's.
function schemaProblems(schema, value, path, root, whole) {
  if (schema.type === 'object' && isObj(value)) {
    return Object.entries(value).flatMap(([k, v]) => (schema.properties[k] ? schemaProblems(schema.properties[k], v, `${path}.${k}`, root, whole) : []));
  }
  const inside = schema.type === 'array' && Array.isArray(value);
  // a list is checked here for its length only, its items one by one below
  const fits = inside && value.length >= (schema.minItems ?? 0) && value.length <= (schema.maxItems ?? 1000);
  if (!fits) {
    try { validateData(schema, value, path); } catch (err) { return [explainSchemaError(root, whole, err && err.message)]; }
    return [];
  }
  return value.flatMap((v, i) => [
    ...(isObj(v) ? missingRequired(schema.items, v, `${path}[${i}]`).map((f) => ({ field: f, reason: `${f} is required.` })) : []),
    ...schemaProblems(schema.items, v, `${path}[${i}]`, root, whole),
  ]);
}

const NO_PIECES = 'A new design needs design.pieces with at least one piece.';
const PROBLEMS_MAX = 24;
/** One refusal for all the problems: the first one's field, and every reason, numbered when there are more. */
function refuseAll(problems) {
  if (problems.length === 1) return refuse(problems[0].field, problems[0].reason);
  const shown = problems.slice(0, PROBLEMS_MAX), more = problems.length - shown.length;
  return refuse(problems[0].field, `${problems.length} things to correct, all in one new call: ${shown.map((p, i) => `(${i + 1}) ${p.reason}`).join(' ')}${more ? ` And ${more} more.` : ''}`);
}

// A piece's cut settings that only other pieces take (rule 10). What is no real setting ("neck": "none" on
// trousers, or an empty one) asks for nothing, so it is left out with a warning. A real one (wide legs inside
// a bodice) may be the visitor's wish, so it is refused, and gets a piece of its own.
function othersCut(pieces, path, warnings, problems) {
  if (!Array.isArray(pieces)) return pieces;
  return pieces.map((p, i) => {
    if (!isObj(p) || !isObj(p.cut) || !DESIGN_KINDS.includes(p.kind)) return p;
    const cut = { ...p.cut }, left = [];
    for (const [key, v] of Object.entries(p.cut)) {
      if (CUT_FIELDS[p.kind].includes(key)) continue;
      const real = validCutValue(key, v) && v !== false && (typeof v !== 'object' || Object.keys(v).length > 0);
      if (real) problems.push({ field: `${path}[${i}].cut.${key}`, reason: notItsCut(p.kind, key) });
      else { delete cut[key]; left.push(key); }
    }
    if (!left.length) return p;
    warnings.push(`${path}[${i}].cut: ${A_KIND[p.kind]} has no ${left.join(', ')} settings; left out.`);
    return { ...p, cut };
  });
}
function notItsCut(kind, key) {
  const allowed = kind === 'shorts-base' ? `${A_KIND[kind]} has no cut settings but its lap hem (hemLip: true); the Fit Standard fixes the rest` : CUT_FIELDS[kind].length ? `${A_KIND[kind]} takes: ${CUT_FIELDS[kind].join(', ')}` : `${A_KIND[kind]} has no cut settings (the Fit Standard fixes it); leave cut empty`;
  return `${A_KIND[kind][0].toUpperCase()}${A_KIND[kind].slice(1)} has no "${key}" settings; ${allowed}.`;
}
function validCutValue(key, v) {
  try { validateData(CUT_SCHEMA.properties[key], v); return true; } catch { return false; }
}


// ---------------------------------------------------------------------------
// validateLook: cross-field rules 1-11 (3.5). Returns normalised pieces.
// ---------------------------------------------------------------------------

function refuse(field, reason) { return { ok: false, field, reason }; }

const LOWER_KINDS = ['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg'];

// The photos were read, but the brief borrows nothing from them (review: references must shape the design).
function photoWarnings(brief, c, at, warnings) {
  if (!(c.refsCount > 0) || !c.photosRead) return;
  const borrowed = isObj(brief) && Array.isArray(brief.borrowed) ? brief.borrowed : [];
  if (!borrowed.some((b) => /^photo\d$/.test(b.from))) warnings.push(`${at}: the photos were read but nothing is borrowed from them (brief.borrowed names no photo); say why in the note.`);
}

/** A top a sleeve has nothing to zip to on: sleeveless, halter or strapless, and no armlets. */
export function bareShoulders(cut) {
  const r = resolveCut('bodice', cut);
  return !r.shoulder.armlets && (r.shoulder.style === 'none' || ['halter', 'strapless'].includes(r.neck.style));
}
/**
 * The same top, ready for sleeves: a sleeveless one gets a set-in shoulder, so each sleeve goes on at the armhole with
 * its own head; a halter or strapless one keeps its bare shoulders, and armlets carry the sleeves. armlets: which it was.
 */
export function readyForSleeves(cut) {
  const c = clone(isObj(cut) ? cut : {}), r = resolveCut('bodice', c);
  const armlets = ['halter', 'strapless'].includes(r.neck.style) || (r.asym.side !== 'none' && r.asym.strapless);
  setPath(c, armlets ? 'shoulder.armlets' : 'shoulder.style', armlets ? true : DEFAULT_SHOULDER);
  return { cut: c, armlets };
}

// The brief or note says one bare shoulder, but the bodice covers both shoulders.
const ONE_SHOULDER_RE = /\b(one|single)[- ]shoulder(ed)?\b|\bbare (left |right )?shoulder\b|\bone bare shoulder\b/i;
function shoulderWarning(d, pieces, warnings, at = 'design') {
  const text = [d && d.note, ...(d && isObj(d.brief) ? Object.values(d.brief).filter((v) => typeof v === 'string') : [])].join(' ');
  if (!ONE_SHOULDER_RE.test(text)) return;
  const b = (pieces || []).find((p) => p.kind === 'bodice');
  if (!b) return;
  const r = resolveCut('bodice', b.cut);
  if ((r.asym.side !== 'none' && r.asym.strapless) || r.shoulder.style === 'none' || ['halter', 'strapless'].includes(r.neck.style)) return;
  warnings.push(`${at}: the brief or note says one bare shoulder, but the bodice covers both shoulders; SZUGAR designs are symmetric by default, so bare both shoulders (neck.style strapless), reword the note, or set design.asymmetric true if one shoulder was asked for.`);
}

// The brief or note names something the Studio cannot draw: it stays text only (one warning per thing).
const UNSUPPORTED = [
  [/\bsheer (layer|overlay|panel)s?\b|\b(organza|chiffon|tulle) (layer|overlay)s?\b/i, 'sheer layers'],
  [/\bruch(ed|ing)\b/i, 'ruching'],
  [/\bcowl\b/i, 'a cowl'],
  [/\bsmock(ed|ing)\b/i, 'smocking'],
];
function unsupportedWarning(d, pieces, warnings, at = 'design') {
  const text = [d && d.note, ...(d && isObj(d.brief) ? Object.values(d.brief).filter((v) => typeof v === 'string') : [])].join(' ');
  if (!text) return;
  for (const [re, what] of UNSUPPORTED) if (re.test(text)) warnings.push(`${at}: Shown as text only: the Studio can't draw ${what} yet.`);
}

// Every required field missing from a value, as paths (so one refusal names them all).
function missingRequired(schema, value, path) {
  if (!schema || !isObj(value)) return [];
  const out = [];
  for (const k of schema.required || []) if (value[k] === undefined) out.push(`${path}.${k}`);
  for (const [k, sub] of Object.entries(schema.properties || {})) {
    if (sub && sub.type === 'object' && isObj(value[k])) out.push(...missingRequired(sub, value[k], `${path}.${k}`));
  }
  return out;
}

/**
 * Check one look's pieces [{kind, cut, faces, drape}] against rules 1-11.
 * ctx: {path ('design.pieces'), measurements, band}. Returns {ok, pieces, warnings, clamps}
 * with the pieces normalised (bases added, armlets, slits ...), or {ok:false, field, reason}.
 */
export function validateLook(pieces, ctx = {}) {
  const path = ctx.path || 'design.pieces';
  const warnings = [], clamps = [];
  if (!Array.isArray(pieces) || !pieces.length) return refuse(path, 'A look needs at least one piece.');
  let list = clone(pieces).map((p) => (isObj(p) ? p : {}));
  // rule 6: one module per kind, at most 6
  const seen = {};
  for (let i = 0; i < list.length; i++) {
    const k = list[i].kind;
    if (!DESIGN_KINDS.includes(k)) return refuse(`${path}[${i}].kind`, `${path}[${i}].kind must be one of: ${DESIGN_KINDS.join(', ')}.`);
    if (Object.hasOwn(seen, k)) {
      const why = k === 'sleeve' ? ' One sleeve module drafts the pair; use sleeve.sides left or right for a single sleeve.' : k === 'trouser-leg' ? ' One trouser-leg module draws both legs.' : '';
      return refuse(`${path}[${i}].kind`, `A look has at most one ${KIND_LABEL[k]} (pieces ${seen[k]} and ${i}).${why}`);
    }
    seen[k] = i;
  }
  const palette = paletteIds();
  for (let i = 0; i < list.length; i++) {
    const p = list[i], kind = p.kind, at = `${path}[${i}]`;
    const cut = isObj(p.cut) ? p.cut : (p.options ? cutFromOptions(kind, p.options) : {});
    delete p.options;
    // rule 10: sub-objects that apply to the kind
    for (const key of Object.keys(cut)) {
      if (!CUT_FIELDS[kind].includes(key)) {
        return refuse(`${at}.cut.${key}`, notItsCut(kind, key));
      }
    }
    // rule 9: colours from the studio palette
    if (isObj(p.faces)) {
      for (const [side, f] of Object.entries(p.faces)) {
        if (isObj(f) && f.colour !== undefined && !palette.includes(f.colour)) return refuse(`${at}.faces.${side}.colour`, `${at}.faces.${side}.colour must be one of: ${palette.join(', ')}.`);
      }
      if (isObj(p.faces.side2) && p.faces.side2.print !== undefined) { delete p.faces.side2.print; warnings.push(`${at}.faces.side2 is always a matte plain; its print was ignored.`); }
      // side 2 is a plain colour: matte, satin or crepe
      if (isObj(p.faces.side2) && p.faces.side2.finish !== undefined && !SIDE2_FINISHES.includes(p.faces.side2.finish)) {
        clamps.push(`${at}.faces.side2.finish set to matte: side 2 is a plain colour in ${SIDE2_FINISHES.join(', ')}.`);
        p.faces.side2.finish = 'matte';
      }
    }
    // embroidery, beads and trims: checked, and kept where this kind of piece has the place for them
    if (isObj(p.faces) && p.faces.decor !== undefined) {
      const d = checkDecor(p.faces.decor);
      if (!d.ok) return refuse(`${at}.faces.${d.path}`, `${at}.faces.${d.path}: ${d.reason}`);
      const kept = d.decor.filter((x) => decorFor(kind, [x]).length);
      if (kept.length < d.decor.length) warnings.push(`${at}.faces.decor: ${A_KIND[kind]} takes work at ${placesFor(kind).join(', ')}; ${d.decor.filter((x) => !kept.includes(x)).map(decorWords).join('; ')} was left out.`);
      if (kept.length) p.faces.decor = kept; else delete p.faces.decor;
    }
    // tidy combinations
    if (kind === 'sleeve' && isObj(cut.sleeve) && isObj(cut.sleeve.shape)) {
      if (cut.sleeve.profile === undefined) { cut.sleeve.profile = 'custom'; clamps.push(`${at}.cut.sleeve.profile set to custom, because sleeve.shape is given.`); }
      else if (cut.sleeve.profile !== 'custom') { delete cut.sleeve.shape; warnings.push(`${at}.cut.sleeve.shape is used only with profile custom and was ignored.`); }
    }
    if (kind === 'bodice' && isObj(cut.wrap)) {
      const cl = isObj(cut.body) ? cut.body.closure : undefined;
      if (cl === undefined) { cut.body = { ...(cut.body || {}), closure: 'wrap' }; clamps.push(`${at}.cut.body.closure set to wrap, because a wrap is given.`); }
      else if (cl !== 'wrap') { delete cut.wrap; warnings.push(`${at}.cut.wrap was ignored, because body.closure is ${cl}.`); }
    }
    if (kind === 'skirt-length' && isObj(cut.asym) && (cut.asym.strapless !== undefined || cut.asym.neckDropCm !== undefined)) {
      delete cut.asym.strapless; delete cut.asym.neckDropCm;
      warnings.push(`${at}.cut.asym.strapless and neckDropCm apply to a bodice only and were ignored.`);
    }
    if (kind === 'skirt-base' && Array.isArray(cut.slits)) {
      cut.slits.forEach((s, j) => { if (isObj(s) && s.heightCm > 25) { s.heightCm = 25; clamps.push(`${at}.cut.slits[${j}].heightCm limited to 25 cm on the skirt base.`); } });
    }
    if (kind === 'bodice' && isObj(cut.body) && cut.body.waistLap === true && (cut.body.length || 'waist') !== 'waist') {
      cut.body.waistLap = false; warnings.push(`${at}.cut.body.waistLap applies to a waist-length bodice only and was ignored.`);
    }
    if (kind === 'bodice' && isObj(cut.neck) && cut.neck.backDepthCm > 16 && isObj(cut.body) && cut.body.closure === 'back-zip') {
      cut.body.closure = 'cf-zip'; clamps.push(`${at}.cut.body.closure set to cf-zip: a back neck deeper than 16 cm leaves no room for a back zip.`);
    }
    p.cut = cut;
  }
  // rule 5: an extension without its base gets the base, in the same faces (unless the visitor keeps
  // one on: "keep my shorts, design the legs" designs the legs for the shorts that are worn)
  const keptKinds = Array.isArray(ctx.keptKinds) ? ctx.keptKinds : [];
  for (const [ext, baseKind] of [['skirt-length', 'skirt-base'], ['trouser-leg', 'shorts-base']]) {
    const i = list.findIndex((p) => p.kind === ext);
    if (i >= 0 && !list.some((p) => p.kind === baseKind) && !keptKinds.includes(baseKind)) {
      const added = { kind: baseKind, cut: { hemLip: true }, /* the base is a garment of its own: its hem laps over the piece zipped on inside it */ ...(list[i].faces ? { faces: clone(list[i].faces) } : {}), ...(list[i].drape ? { drape: list[i].drape } : {}) };
      list.splice(i, 0, added);
      warnings.push(`A ${KIND_LABEL[baseKind]} was added, because ${A_KIND[ext]} zips onto it.`);
    }
  }
  // a new base with a length or legs on it is a garment of its own too: its hem laps over the zip, unless the design says no (a saved look, read back with level false, stays as it was)
  if (ctx.lapHem) for (const [ext, baseKind] of [['skirt-length', 'skirt-base'], ['trouser-leg', 'shorts-base']]) {
    const b = list.find((p) => p.kind === baseKind);
    if (b && list.some((p) => p.kind === ext) && (!isObj(b.cut) || b.cut.hemLip === undefined)) b.cut = { ...(isObj(b.cut) ? b.cut : {}), hemLip: true };
  }
  // a create or options look with a bodice and nothing below it is designed over a shorts
  // base, so the figure never shows a top over bare legs (unless a lower piece is kept)
  const LOWER = LOWER_KINDS;
  // a sleeve zips onto a bodice: a create or options look with a sleeve and no bodice (and none kept)
  // gets a plain bodice in the sleeve's faces, the way rule 5 adds a base
  if (ctx.addLower && list.some((p) => p.kind === 'sleeve') && !list.some((p) => p.kind === 'bodice') && !keptKinds.includes('bodice')) {
    const sl = list.find((p) => p.kind === 'sleeve');
    list.unshift({ kind: 'bodice', cut: {}, ...(sl.faces ? { faces: clone(sl.faces) } : {}) });
    warnings.push('A plain bodice was added, because a sleeve zips onto a bodice; design the bodice too if you want something else.');
  }
  // A mini-length bodice is a dress: it needs nothing under it (a base under it would show through).
  const isMini = (p) => p.kind === 'bodice' && isObj(p.cut) && isObj(p.cut.body) && p.cut.body.length === 'mini';
  if (ctx.addLower && list.some((p) => p.kind === 'bodice') && !list.some(isMini) && !list.some((p) => LOWER.includes(p.kind)) && !keptKinds.some((k) => LOWER.includes(k))) {
    const b = list.find((p) => p.kind === 'bodice');
    const col = isObj(b.faces) && isObj(b.faces.side2) && palette.includes(b.faces.side2.colour) ? b.faces.side2.colour : 'black';
    list.push({ kind: 'shorts-base', cut: {}, faces: { side1: { print: 'plain', colour: col }, side2: { colour: col } } });
    warnings.push(`A ${KIND_LABEL['shorts-base']} in plain ${col} was added, because a look always includes its lower pieces; design a skirt or trousers if you want something else below.`);
  }
  if (list.length > 6) return refuse(path, 'A look has at most 6 modules: one bodice, one sleeve module, one skirt base, one skirt length, one shorts base and one trouser-leg module.');
  const idx = (k) => list.findIndex((p) => p.kind === k);
  const pathOf = (k) => `${path}[${idx(k)}]`;
  const bodice = list[idx('bodice')], sleeve = list[idx('sleeve')];
  if (bodice) {
    let c = bodice.cut; const r = resolveCut('bodice', c);
    const oneShoulder = r.asym.side !== 'none' && r.asym.strapless;
    const allBare = r.shoulder.style === 'none' || ['halter', 'strapless'].includes(r.neck.style);
    if (sleeve) {
      const sides = resolveCut('sleeve', sleeve.cut).sleeve.sides;
      if (oneShoulder && !r.shoulder.armlets && !allBare) {
        // rule 2: one shoulder keeps the sleeve on the covered side unless armlets are on
        const bare = r.asym.side, covered = bare === 'left' ? 'right' : 'left';
        if (sides === 'both') {
          sleeve.cut.sleeve = { ...(sleeve.cut.sleeve || {}), sides: covered };
          clamps.push(`${pathOf('sleeve')}.cut.sleeve.sides set to ${covered}: the ${bare} shoulder is bare, so the sleeve sits on the covered side. Ask for armlets to add a sleeve on the bare side.`);
        } else if (sides === bare) {
          setPath(c, 'shoulder.armlets', true);
          clamps.push(`${pathOf('bodice')}.cut.shoulder.armlets set to true, so the ${bare} sleeve can zip on at the bare shoulder.`);
        }
      } else if (allBare && !r.shoulder.armlets) {
        // rule 1: a sleeveless top with sleeves gets a shoulder they zip to; a halter or strapless one gets armlets
        const ready = readyForSleeves(c);
        c = bodice.cut = ready.cut;
        clamps.push(ready.armlets ? `${pathOf('bodice')}.cut.shoulder.armlets set to true: the shoulders are bare, so armlets carry the sleeve join.`
          : `${pathOf('bodice')}.cut.shoulder.style set to ${DEFAULT_SHOULDER}: a sleeve zips in at the armhole, so the top needs a shoulder; without the sleeves it is sleeveless. For bare shoulders with sleeves, say shoulder.armlets true.`);
      }
    }
    // rule 4: the front hem stays below underbust - 2; the side lacing keeps 6 cm
    const nb = bodyNumbers(ctx.measurements);
    const L = bodiceLengthCm(r.body, nb);
    const frontLimit = -0.28 * nb.backLength - 2;
    const sideLimit = -0.48 * nb.backLength + 6;
    const fix = () => {
      const rr = resolveCut('bodice', c);
      const yF = L + hemOffsetCm(0, rr.hem, rr.asym);
      const yS = Math.min(L + hemOffsetCm(90, rr.hem, rr.asym), L + hemOffsetCm(270, rr.hem, rr.asym));
      return { rr, needF: frontLimit - yF, needS: sideLimit - yS };
    };
    let { rr, needF, needS } = fix();
    if (needF > 1e-6 || needS > 1e-6) {
      if (['high-low', 'curve'].includes(rr.hem.shape) && needF > 1e-6) { setPath(c, 'hem.frontCm', r1(clampN(rr.hem.frontCm + needF, -15, 15))); ({ rr, needF, needS } = fix()); }
      if ((needF > 1e-6 || needS > 1e-6) && rr.asym.side !== 'none' && rr.asym.hemCm < 0) {
        const need = Math.max(needF * 2, needS);
        setPath(c, 'asym.hemCm', r1(Math.min(0, rr.asym.hemCm + need)));
        ({ rr, needF, needS } = fix());
      }
      if ((needF > 1e-6 || needS > 1e-6) && rr.hem.shape === 'curve') { setPath(c, 'hem.frontCm', r1(clampN(rr.hem.frontCm + Math.max(needF, needS), -15, 15))); ({ rr, needF, needS } = fix()); }
      clamps.push(`${pathOf('bodice')}.cut.hem raised no higher than 2 cm above the underbust at the front, and the side lacing keeps at least 6 cm.`);
    }
  }
  if (sleeve) {
    // rule 7: the hand passes through a ring of 23 cm or more, or a split is added
    const sr = resolveCut('sleeve', sleeve.cut).sleeve;
    const J = defaultJ('sleeve', ctx.band);
    if (sr.length !== 'elbow' && sr.shape.hem * J < 23) clamps.push(`${pathOf('sleeve')}: the sleeve hem is ${r1(sr.shape.hem * J)} cm round, so a 10 cm wrist split with snaps is added for the hand.`);
  }
  const skirt = list[idx('skirt-length')];
  if (skirt) {
    const c = skirt.cut, r = resolveCut('skirt-length', c);
    // rule 3: a pencil needs a slit or vent
    if (r.skirt.silhouette === 'pencil' && !r.slits.length) {
      c.slits = [{ at: 'cb', heightCm: 18 }];
      clamps.push(`${pathOf('skirt-length')}.cut.slits: an 18 cm centre-back slit was added so the pencil skirt can be walked in.`);
    }
    // rule 11: the diagonal falls towards the open edge, opposite the side that laps on top
    if (r.wrap && r.asym.side !== 'none' && r.asym.side === r.wrap.side) {
      const open = r.wrap.side === 'left' ? 'right' : 'left';
      setPath(c, 'asym.side', open);
      warnings.push(`${pathOf('skirt-length')}.cut.asym.side set to ${open}: the wrap laps ${r.wrap.side} over, so its open edge and the long side of the diagonal are on the ${open}.`);
    }
  }
  const leg = list[idx('trouser-leg')];
  if (leg) {
    const lr = resolveCut('trouser-leg', leg.cut).leg;
    const J = defaultJ('trouser-leg', ctx.band);
    if (lr.shape.hem * J < 36) clamps.push(`${pathOf('trouser-leg')}: the leg hem is ${r1(lr.shape.hem * J)} cm round, so it gets an ankle zip.`);
  }
  return { ok: true, pieces: list, warnings, clamps };
}

// ---------------------------------------------------------------------------
// Visible differences (review: options and "new" designs must differ in outline, not in a 0.5 cm
// nudge or a field the chosen style never draws). Two looks differ visibly, shown in one colour on the
// same model in the same pose, when one of these holds: a different set of pieces; crisp against fluid
// cloth; a length class (bodice, sleeve, skirt or leg length) or 6 cm or more of hem, length or drop
// at any point round the body; a volume ratio (flare, a sleeve, skirt or leg ring) 0.2 or more apart
// (0.1 for a pencil taper); a neckline that changes the outline (funnel, stand, halter, strapless) or a
// neckline 10 cm deeper; a collar or standing shoulder 4 cm taller; a shoulder line (sharp, standing,
// pleated, bare) or armlets; one sleeve against two; a body ease 9 cm apart at the waist; a wrap, wrap
// overlap 6 cm apart, cut-outs, tiers, godets or pleats on one look only. Slits, folds, creases, cuff
// bands and seam lines are details: they do not show in a still outline. Fields the style does not draw
// are not compared (they are read through design3d, which draws).
// ---------------------------------------------------------------------------

const LENGTH_ORDER = { body: ['crop', 'underbust', 'waist', 'hip', 'tunic', 'mini'], sleeve: ['mini', 'elbow', 'three-quarter', 'wrist', 'hand'], skirt: ['knee', 'midi', 'maxi', 'floor'], leg: ['knee', 'cropped', 'ankle', 'floor'] };
const OUTLINE_NECKS = new Set(['funnel', 'stand', 'halter', 'strapless']);
const QUIET_SHOULDERS = new Set(['set', 'cap', 'flat']);
const HEM_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const VISIBLE = { cm: 6, ratio: 0.2, taper: 0.1, neckDepth: 10, height: 4, ease: 9 };

function ringGap(a, b) {
  const ra = Array.isArray(a) ? a : [], rb = Array.isArray(b) ? b : [];
  const at = new Set([...ra.map((r) => r.at), ...rb.map((r) => r.at)]);
  let gap = 0;
  for (const k of at) {
    const x = ra.find((r) => r.at === k), y = rb.find((r) => r.at === k);
    gap = Math.max(gap, Math.abs((x ? x.ratio : 1) - (y ? y.ratio : 1)));
  }
  return gap;
}
function hemGap(ha, aa, hb, ab) {
  return Math.max(...HEM_ANGLES.map((t) => Math.abs(hemOffsetCm(t, ha, aa) - hemOffsetCm(t, hb, ab))));
}

/** The visible differences of one kind's two pieces: [reason]. */
function pieceVisible(kind, x, y) {
  const out = [];
  const ca = resolveCut(kind, pieceCut(x)), cb = resolveCut(kind, pieceCut(y));
  const da = design3d(kind, ca, {}, x.drape), db = design3d(kind, cb, {}, y.drape);
  const lab = KIND_LABEL[kind];
  const dra = DRAPES.includes(x.drape) ? x.drape : 'medium', drb = DRAPES.includes(y.drape) ? y.drape : 'medium';
  if ((dra === 'crisp' && drb === 'fluid') || (dra === 'fluid' && drb === 'crisp')) out.push(`${lab} fabric crisp against fluid`);
  if (kind === 'bodice') {
    if (Math.abs(da.lengthCm - db.lengthCm) >= VISIBLE.cm) out.push(`${lab} length`);
    if (Math.abs(da.ease.waistCm - db.ease.waistCm) >= VISIBLE.ease) out.push(`${lab} fit`);
    if (Math.abs(da.flare - db.flare) >= VISIBLE.ratio) out.push(`${lab} flare`);
    if (hemGap(ca.hem, ca.asym, cb.hem, cb.asym) >= VISIBLE.cm) out.push(`${lab} hem line`);
    const na = da.neck, nb = db.neck;
    if (na.style !== nb.style && (OUTLINE_NECKS.has(na.style) || OUTLINE_NECKS.has(nb.style))) out.push(`${lab} neckline outline`);
    if (Math.abs(na.frontDepthCm - nb.frontDepthCm) >= VISIBLE.neckDepth || Math.abs(na.backDepthCm - nb.backDepthCm) >= VISIBLE.neckDepth) out.push(`${lab} neckline depth`);
    if (Math.abs(na.heightCm - nb.heightCm) >= VISIBLE.height) out.push(`${lab} collar height`);
    if (na.bareSide !== nb.bareSide) out.push(`${lab} bare shoulder`);
    if (na.dropSide !== nb.dropSide || Math.abs(ca.asym.neckDropCm - cb.asym.neckDropCm) >= VISIBLE.cm) { if (na.dropSide || nb.dropSide) out.push(`${lab} neck drop`); }
    const sa = da.shoulder.style, sb = db.shoulder.style;
    if (sa !== sb && !(QUIET_SHOULDERS.has(sa) && QUIET_SHOULDERS.has(sb))) out.push(`${lab} shoulder line`);
    if (Math.abs(da.shoulder.standCm - db.shoulder.standCm) >= VISIBLE.height) out.push(`${lab} standing shoulder height`);
    if (da.armlets !== db.armlets) out.push(`${lab} armlets`);
    if (!!da.wrap !== !!db.wrap || (da.wrap && db.wrap && Math.abs(da.wrap.overlapCm - db.wrap.overlapCm) >= VISIBLE.cm)) out.push(`${lab} wrap`);
    if (canon(da.cutouts.map((c) => c.at).sort()) !== canon(db.cutouts.map((c) => c.at).sort())) out.push(`${lab} cut-outs`);
  } else if (kind === 'sleeve') {
    if (ca.sleeve.length !== cb.sleeve.length) out.push(`${lab} length`);
    if (ringGap(da.rings, db.rings) >= VISIBLE.ratio) out.push(`${lab} volume`);
    if (da.side !== db.side) out.push('one sleeve against two');
    const fa = ca.sleeve.cuff, fb = cb.sleeve.cuff;
    if ((fa.type === 'flare') !== (fb.type === 'flare') || (fa.type === 'flare' && fb.type === 'flare' && Math.abs(fa.flare - fb.flare) >= VISIBLE.ratio)) out.push(`${lab} cuff flare`);
  } else if (kind === 'skirt-length') {
    if (ca.skirt.length !== cb.skirt.length || Math.abs(da.extraCm - db.extraCm) >= VISIBLE.cm) out.push(`${lab} length`);
    const taper = ca.skirt.silhouette === 'pencil' && cb.skirt.silhouette === 'pencil';
    if (ringGap(da.rings, db.rings) >= (taper ? VISIBLE.taper : VISIBLE.ratio)) out.push(`${lab} volume`);
    if (hemGap(ca.hem, ca.asym, cb.hem, cb.asym) >= VISIBLE.cm) out.push(`${lab} hem line`);
    if (!!da.wrap !== !!db.wrap || (da.wrap && db.wrap && Math.abs(da.wrap.overlapCm - db.wrap.overlapCm) >= VISIBLE.cm)) out.push(`${lab} wrap`);
    if (!!da.tiers !== !!db.tiers || (da.tiers && db.tiers && da.tiers.count !== db.tiers.count)) out.push(`${lab} tiers`);
    if (!!da.godets !== !!db.godets || (da.godets && db.godets && Math.abs(da.godets.count - db.godets.count) >= 3)) out.push(`${lab} godets`);
  } else if (kind === 'trouser-leg') {
    if (ca.leg.length !== cb.leg.length) out.push(`${lab} length`);
    if (ringGap(da.rings, db.rings) >= VISIBLE.ratio) out.push(`${lab} shape`);
  } else if (kind === 'skirt-base') {
    if ((ca.pleats.style === 'none') !== (cb.pleats.style === 'none')) out.push(`${lab} pleats`);
  }
  return out;
}

/**
 * How two looks differ visibly in one colour, on the same model in the same pose: [reason], empty when
 * they would read as the same outline. Faces never count.
 */
export function visibleDifferences(a, b) {
  const { pa, pb } = pairPieces(a, b);
  const ka = pa.map((p) => p.kind).sort().join(','), kb = pb.map((p) => p.kind).sort().join(',');
  const out = [];
  if (ka !== kb) out.push('a different set of pieces');
  for (const kind of DESIGN_KINDS) {
    const x = pa.find((p) => p.kind === kind), y = pb.find((p) => p.kind === kind);
    if (x && y) out.push(...pieceVisible(kind, x, y));
  }
  return out;
}

export const VISIBLE_RULE = 'a different set of pieces, silhouette, length class, neckline outline, shoulder line or sleeve count; 6 cm or more of hem or length; 0.2 or more of flare or ring volume; or crisp against fluid fabric';

// ---------------------------------------------------------------------------
// validateOptions (3.6): alternatives must differ in cut, volume, proportion or drape.
// ---------------------------------------------------------------------------

export function validateOptions(looks, ctx = {}) {
  const path = ctx.path || 'design.looks';
  if (!Array.isArray(looks) || looks.length < 2 || looks.length > 3) return refuse(path, 'Options mode needs 2 or 3 looks.');
  const out = [], warnings = [], clamps = [];
  for (let i = 0; i < looks.length; i++) {
    const L = looks[i];
    const v = validateLook(isObj(L) ? L.pieces : null, { ...ctx, path: `${path}[${i}].pieces` });
    if (!v.ok) return v;
    warnings.push(...v.warnings); clamps.push(...v.clamps);
    out.push({ ...clone(L), pieces: v.pieces });
  }
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      if (!visibleDifferences(out[i], out[j]).length) {
        const d = differsBy(out[i], out[j]);
        const fields = d.length ? d.map((x) => x.field).join(', ') : 'nothing but faces';
        return refuse(`${path}[${j}]`, `options must differ visibly in one colour (cut, volume, proportion or fabric behaviour: ${VISIBLE_RULE}); looks ${i + 1} and ${j + 1} differ only in: ${fields}, which would look the same.`);
      }
    }
  }
  return { ok: true, looks: out, warnings, clamps };
}

// ---------------------------------------------------------------------------
// validateDesign (3.1): parse, strip, runtime check, rules, scope.
// ---------------------------------------------------------------------------

function checkBorrowed(brief, refsCount, at, warnings) {
  if (!isObj(brief) || !Array.isArray(brief.borrowed) || typeof refsCount !== 'number') return;
  brief.borrowed = brief.borrowed.filter((b, i) => {
    const n = /^photo(\d)$/.exec(b.from);
    if (n && Number(n[1]) > refsCount) { warnings.push(`${at}.borrowed[${i}] names ${b.from}, but ${refsCount === 0 ? 'no photos were added' : `only ${refsCount} photo${refsCount === 1 ? ' was' : 's were'} added`}; it was dropped.`); return false; }
    return true;
  });
}

// The `${kind}.${path}` prefixes an edit's patches name explicitly (null for whole pieces).
function explicitPaths(d, beforePieces) {
  if (!Array.isArray(d.patches) || (Array.isArray(d.pieces) && d.pieces.length)) return null;
  const out = [];
  const walk = (kind, o, prefix) => {
    for (const [k, v] of Object.entries(o)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (isObj(v) && !WHOLE.has(p)) walk(kind, v, p); else out.push(`${kind}.${p}`);
    }
  };
  for (const p of d.patches) {
    const piece = beforePieces[p.index];
    if (!piece) continue;
    if (isObj(p.cut)) walk(piece.kind, p.cut, '');
    if (isObj(p.faces)) out.push(`${piece.kind}.faces`);
    if (p.drape !== undefined) out.push(`${piece.kind}.drape`);
    for (const u of p.unset || []) out.push(`${piece.kind}.${u.startsWith('faces') ? 'faces' : u}`);
  }
  return out;
}

function scopeViolations(before, after, scope) {
  const max = LEVEL_RANK[SCOPE_LEVEL[scope]];
  return diffLooks(before, after, { faces: true }).filter((d) => LEVEL_RANK[d.level] > max);
}

// In options mode each look carries its own brief and note; the set-level name, brief and note
// are only a summary. When the model leaves them out, they are written from the looks, so a
// complete set is not refused for a missing summary (founder check, options run).
function fillOptionsSummary(raw) {
  if (!Array.isArray(raw.looks) || !raw.looks.length) return raw;
  const looks = raw.looks.filter(isObj);
  const line = (L) => {
    const b = isObj(L.brief) ? L.brief : {};
    return String(L.direction || b.silhouette || b.concept || '').trim();
  };
  const out = { ...raw };
  if (typeof out.name !== 'string' || !out.name.trim()) out.name = 'Options';
  const brief = isObj(out.brief) ? { ...out.brief } : {};
  if (typeof brief.concept !== 'string' || !brief.concept.trim()) {
    brief.concept = looks.map((L) => String(L.name || '').trim()).filter(Boolean).join(' / ').slice(0, 140) || 'Options';
  }
  if (typeof brief.silhouette !== 'string' || !brief.silhouette.trim()) {
    brief.silhouette = looks.map((L) => `${String(L.name || '').trim()}: ${line(L)}`).join(' / ').slice(0, 220);
  }
  out.brief = brief;
  if (typeof out.note !== 'string' || !out.note.trim()) {
    out.note = looks.map((L) => `${String(L.name || '').trim()}: ${line(L)}`).join(' ').slice(0, 420);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Symmetry (SZUGAR practice at this stage): a design mirrors left and right. validateDesign levels every
// new or edited piece through symmetricCut and says so in a "levelled:" warning. validateLook does not,
// so saved looks, presets and the designers' own records keep their cuts (ctx.level false skips it too).
// ---------------------------------------------------------------------------

export const SYMMETRY_RULE = 'SZUGAR designs are symmetric by default: left and right mirror each other (volume, gathers, pleats, prints and sculptural shapes are free). A one-sided cut the visitor asked for by name is kept with design.asymmetric true; say which in the note.';
/** A curved hem may fall this much lower at the back than at the front (a shirt tail); deeper is a high-low hem. */
export const CURVE_TAIL_CM = HEM_DEFAULTS.curve.backCm;
/**
 * The groups of cut fields that can be one-sided (symmetricCut's opts.keep names them): the asym block's
 * side and its three effects (shoulder = asym.strapless, diagonal = asym.hemCm, neckdrop = asym.neckDropCm),
 * the hem shape, sleeve.sides, wrap and the slits.
 */
export const SYMMETRY_GROUPS = Object.freeze(['side', 'shoulder', 'diagonal', 'neckdrop', 'hem', 'sleeve', 'wrap', 'slits']);
const offCentre = (deg) => { const a = ((((Number(deg) || 0) % 360) + 360) % 360); return a !== 0 && a !== 180; };
const num0 = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
const curveTail = (h) => num0(h.backCm == null ? CURVE_TAIL_CM : h.backCm) - num0(h.frontCm);

/** How each group of a cut reads for symmetry (the kind of one-sidedness, not its size), to compare an edit with its base. */
function symmetryFacts(kind, cut) {
  const c = isObj(cut) ? cut : {};
  const a = isObj(c.asym) ? c.asym : {}, h = isObj(c.hem) ? c.hem : {}, s = isObj(c.sleeve) ? c.sleeve : {}, b = isObj(c.body) ? c.body : {};
  const side = a.side === 'left' || a.side === 'right' ? a.side : '';
  const hem = h.shape === 'high-low' ? 'high-low' : h.shape === 'point' && offCentre(h.pointDeg) ? 'off-centre point' : h.shape === 'curve' && curveTail(h) > CURVE_TAIL_CM ? 'deep curve' : '';
  return {
    side,
    shoulder: side && kind === 'bodice' && a.strapless ? side : '',
    diagonal: side && num0(a.hemCm) ? side : '',
    neckdrop: side && kind === 'bodice' && num0(a.neckDropCm) ? side : '',
    hem,
    sleeve: kind === 'sleeve' && (s.sides === 'left' || s.sides === 'right') ? s.sides : '',
    wrap: isObj(c.wrap) || b.closure === 'wrap' ? 'wrap' : '',
    slits: Array.isArray(c.slits) ? c.slits.filter(isObj).map((x) => String(x.at)).filter((at) => /left|right/.test(at)).sort().join(',') : '',
  };
}

/**
 * The same cut, levelled: every one-sided field becomes its balanced alternative. One bare shoulder → a
 * strapless neck (both shoulders bare); a diagonal or high-low hem → level, a deep curved tail → a shirt-tail
 * curve, an off-centre point → centre front; one sleeve → both; a wrap or surplice → a centre closure; a slit
 * on one side → a pair (left and right, the same height) or centre front. Fullness, folds, pleats, prints and
 * sculptural shapes are not touched; an asym.side with no effect is left alone. opts.keep: groups
 * (SYMMETRY_GROUPS) left as they are. Returns {cut, levelled: [one line per change], groups: [the groups that changed]}.
 */
export function symmetricCut(kind, cut, { keep = [] } = {}) {
  const c = isObj(cut) ? clone(cut) : {};
  const subs = CUT_FIELDS[kind] || [];
  const skip = new Set(Array.isArray(keep) ? keep : []);
  const levelled = [], groups = new Set();
  const say = (group, text) => { levelled.push(text); groups.add(group); };
  // the left-and-right block: one bare shoulder, a diagonal hem, a lower neck on one side, each its own group
  if (subs.includes('asym') && isObj(c.asym) && (c.asym.side === 'left' || c.asym.side === 'right')) {
    const a = c.asym;
    if (kind === 'bodice' && a.strapless && !skip.has('shoulder')) {
      const curve = isObj(c.neck) && typeof c.neck.curve === 'number' ? { curve: c.neck.curve } : {};
      c.neck = { style: 'strapless', ...curve };
      delete a.strapless;
      say('shoulder', `one bare ${a.side} shoulder → neck.style strapless (both shoulders bare)`);
    }
    if (num0(a.hemCm) && !skip.has('diagonal')) { say('diagonal', `asym.hemCm ${a.hemCm} (a diagonal hem) → a level hem`); delete a.hemCm; }
    if (kind === 'bodice' && num0(a.neckDropCm) && !skip.has('neckdrop')) { say('neckdrop', `asym.neckDropCm ${a.neckDropCm} → the same neck depth on both sides`); delete a.neckDropCm; }
    // the block goes when it was levelled and nothing one-sided is left in it (an edit keeps its base's side)
    const left = (kind === 'bodice' && (a.strapless || num0(a.neckDropCm))) || num0(a.hemCm);
    if (groups.size && !skip.has('side') && !left) delete c.asym;
  }
  // the hem: high-low → level; a deep curved tail → a shirt-tail curve; an off-centre point → centre front
  if (subs.includes('hem') && !skip.has('hem') && isObj(c.hem)) {
    const h = c.hem;
    if (h.shape === 'high-low') {
      const was = [num0(h.frontCm) ? `front ${h.frontCm}` : '', h.backCm != null ? `back ${h.backCm}` : ''].filter(Boolean).join(', ');
      c.hem = { shape: 'level' };
      say('hem', `hem.shape high-low${was ? ` (${was} cm)` : ''} → level`);
    } else if (h.shape === 'point' && offCentre(h.pointDeg)) {
      say('hem', `hem.pointDeg ${h.pointDeg} (an off-centre point) → 0, centre front`);
      h.pointDeg = 0;
    } else if (h.shape === 'curve' && curveTail(h) > CURVE_TAIL_CM) {
      const back = num0(h.frontCm) + CURVE_TAIL_CM;
      say('hem', `hem.backCm ${h.backCm} on a curve (a tail) → ${back} (a shirt-tail curve; deeper is a high-low hem)`);
      h.backCm = back;
    }
  }
  // one sleeve → both
  if (kind === 'sleeve' && !skip.has('sleeve') && isObj(c.sleeve) && (c.sleeve.sides === 'left' || c.sleeve.sides === 'right')) {
    say('sleeve', `sleeve.sides ${c.sleeve.sides} (one sleeve) → both`);
    c.sleeve.sides = 'both';
  }
  // a wrap or a surplice front → a centre closure
  if (subs.includes('wrap') && !skip.has('wrap')) {
    const surplice = kind === 'bodice' && isObj(c.body) && c.body.closure === 'wrap';
    if (isObj(c.wrap) || surplice) {
      delete c.wrap;
      if (surplice) c.body.closure = 'cf-zip';
      say('wrap', kind === 'bodice' ? 'wrap (a surplice front) → body.closure cf-zip' : 'wrap (a wrap length) → a closed length');
    }
  }
  // slits on one side → a mirrored pair (left and right, the same height) or centre front
  if (subs.includes('slits') && !skip.has('slits') && Array.isArray(c.slits) && c.slits.some(isObj)) {
    const list = c.slits.filter(isObj), max = VOCAB.slits.max || 2;
    const has = (at) => list.some((s) => s.at === at);
    const mirror = { left: 'right', right: 'left', 'left-front': 'right-front', 'right-front': 'left-front' };
    const out = [];
    for (const s of list) {
      const other = mirror[s.at];
      if (!other || has(other)) { out.push(s); continue; } // centred, or one half of a mirrored pair
      const at = String(s.at).replace('-', ' ');
      if (/-front$/.test(s.at) || list.length >= max) {
        if (has('cf') || out.some((o) => o.at === 'cf')) say('slits', `a ${at} slit → dropped (the centre-front slit stays)`);
        else { out.push({ ...s, at: 'cf' }); say('slits', `a ${at} slit → centre front`); }
      } else { out.push(s, { ...s, at: other }); say('slits', `a ${at} slit → a pair, left and right`); }
    }
    for (const [a, b] of [['left', 'right'], ['left-front', 'right-front']]) {
      const A = out.find((s) => s.at === a), B = out.find((s) => s.at === b);
      if (!A || !B) continue;
      const hs = [A.heightCm, B.heightCm].filter((v) => typeof v === 'number');
      if (hs.length && A.heightCm !== B.heightCm) { const h = Math.max(...hs); A.heightCm = h; B.heightCm = h; say('slits', `the ${a} and ${b} slits → the same height, ${h} cm`); }
    }
    if (groups.has('slits')) c.slits = out;
  }
  return { cut: c, levelled, groups: [...groups] };
}

/**
 * Every piece of a look through symmetricCut, with one "levelled:" warning per changed piece. `before` (an
 * edit's base) keeps the one-sided groups the edit did not introduce, and one warning says which stayed.
 */
function levelPieces(pieces, path, warnings, before = null) {
  if (!Array.isArray(pieces)) return pieces;
  const kept = [];
  const out = pieces.map((p, i) => {
    if (!isObj(p) || !KINDS.includes(p.kind)) return p;
    let keep = [];
    if (Array.isArray(before)) {
      const b = before.find((q) => isObj(q) && q.kind === p.kind);
      if (b) {
        const fa = symmetryFacts(p.kind, p.cut), fb = symmetryFacts(b.kind, b.cut);
        keep = SYMMETRY_GROUPS.filter((g) => fa[g] === fb[g]);
        const still = symmetricCut(p.kind, p.cut).groups.filter((g) => keep.includes(g));
        if (still.length) kept.push(`${KIND_LABEL[p.kind]} ${still.join(', ')}`);
      }
    }
    const r = symmetricCut(p.kind, p.cut, { keep });
    if (!r.levelled.length) return p;
    warnings.push(`levelled: ${path}[${i}] (${KIND_LABEL[p.kind]}): ${r.levelled.join('; ')}. ${SYMMETRY_RULE}`);
    return { ...p, cut: r.cut };
  });
  if (kept.length) warnings.push(`symmetry: the look keeps the one-sided ${joinWords(kept)} of the look it edits, because this edit did not introduce them; a new design (mode create) would level them.`);
  return out;
}

/**
 * validateDesign(mode, scope, designString, ctx)
 * ctx: {current: {pieces, ...} (edit), currentModules: [{index, kind}] (create with keep),
 *       options: {looks} (last options set, for edit option n), refsCount, measurements, band,
 *       previousSignature, presetSignatures: [string], level: false (keep one-sided cuts: saved looks)}
 * Success: {ok:true, mode, scope, design, look | looks, keep, warnings, clamps, sameOutline}
 * Failure: {ok:false, field, reason}
 */
export function validateDesign(mode, scope, designString, ctx = {}) {
  const c = isObj(ctx) ? ctx : {};
  if (!MODES.includes(mode)) return refuse('mode', `mode must be one of: ${MODES.join(', ')}.`);
  const warnings = [];
  let sc = scope;
  if (mode === 'edit') {
    if (!['silhouette', 'proportion', 'detail', 'colour'].includes(sc)) return refuse('scope', 'An edit must name its scope: silhouette, proportion, detail or colour. Use mode create to start over.');
  } else {
    if (sc !== undefined && sc !== 'new' && sc !== null) warnings.push(`scope ${sc} applies to edits; ${mode} uses new.`);
    sc = 'new';
  }
  if (typeof designString !== 'string') return refuse('design', 'design must be a JSON string.');
  if (designString.length > DESIGN_MAX_CHARS) return refuse('design', `design is ${designString.length} characters; the limit is ${DESIGN_MAX_CHARS}. Write fewer pieces or shorter text.`);
  let raw;
  try { raw = JSON.parse(designString); } catch (err) { return refuse('design', `design is not valid JSON: ${err && err.message ? err.message : 'parse error'}`); }
  if (!isObj(raw)) return refuse('design', 'design must be a JSON object.');
  if (mode === 'options') raw = fillOptionsSummary(raw);
  if (mode === 'edit') {
    const from = Number.isInteger(raw.option) && isObj(c.options) && Array.isArray(c.options.looks) ? c.options.looks[raw.option - 1] : c.current;
    const more = addToLook(raw, piecesOfLook(from), sc);
    if (more) {
      ({ raw, scope: sc } = more);
      if (more.kept.length) warnings.push(`The look's ${joinWords(more.kept.map((k) => KIND_LABEL[k]))} ${more.kept.length > 1 ? 'were' : 'was'} kept: the design named only what changes.`);
    }
  }
  const schema = mode === 'edit' ? EDIT_DESIGN_SCHEMA : DESIGN_SCHEMA;
  const stripped = stripUnknown(schema, raw, 'design', warnings).value;
  const others = [];
  if (stripped.pieces) stripped.pieces = othersCut(stripped.pieces, 'design.pieces', warnings, others);
  if (Array.isArray(stripped.looks)) stripped.looks = stripped.looks.map((L, i) => (isObj(L) && L.pieces ? { ...L, pieces: othersCut(L.pieces, `design.looks[${i}].pieces`, warnings, others) } : L));
  const missing = missingRequired(schema, stripped, 'design');
  const noPieces = mode === 'create' && (stripped.pieces === undefined || (Array.isArray(stripped.pieces) && !stripped.pieces.length));
  const problems = [
    ...(missing.length ? [{ field: missing[0], reason: `${missing.length > 1 ? 'These required fields are missing' : 'This required field is missing'}: ${missing.join(', ')}.` }] : []),
    ...(noPieces ? [{ field: 'design.pieces', reason: NO_PIECES }] : []),
    ...schemaProblems(schema, stripped, 'design', schema, stripped),
    ...others,
  ];
  if (problems.length) return refuseAll(problems);
  // the runtime's own check has the last word
  try { validateData(schema, stripped, 'design'); } catch (err) {
    const e = explainSchemaError(schema, stripped, err && err.message);
    return refuse(e.field, e.reason);
  }
  const d = stripped;
  checkBorrowed(d.brief, c.refsCount, 'design.brief', warnings);
  const meta = { name: d.name, brief: d.brief, note: d.note, lookbook: d.lookbook || { detail: 'auto', movement: 'auto' } };
  const lookCtx = { measurements: c.measurements, band: c.band };

  if (mode === 'options') {
    if (d.pieces) warnings.push('design.pieces is not used in options mode; each look carries its own pieces.');
    if (d.patches) warnings.push('design.patches is not used in options mode.');
    if (!Array.isArray(d.looks)) return refuse('design.looks', 'Options mode needs design.looks with 2 or 3 looks.');
    d.looks.forEach((L, i) => checkBorrowed(L.brief, c.refsCount, `design.looks[${i}].brief`, warnings));
    const looks0 = c.level === false || d.asymmetric === true ? d.looks : d.looks.map((L, i) => (isObj(L) && Array.isArray(L.pieces) && L.asymmetric !== true ? { ...L, pieces: levelPieces(L.pieces, `design.looks[${i}].pieces`, warnings) } : L));
    const v = validateOptions(looks0, { ...lookCtx, addLower: true, lapHem: c.level !== false, path: 'design.looks' });
    if (!v.ok) return warnings.some((w) => w.startsWith('levelled:')) ? { ...v, reason: `${v.reason} (The looks were levelled first. ${SYMMETRY_RULE})` } : v;
    v.looks.forEach((L, i) => { photoWarnings(L.brief, c, `design.looks[${i}].brief`, warnings); shoulderWarning(L, L.pieces, warnings, `design.looks[${i}]`); unsupportedWarning(L, L.pieces, warnings, `design.looks[${i}]`); });
    const looks = v.looks.map((L) => ({ ...L, signature: signature(L.pieces), terms: fashionpediaTerms(L), describe: L.pieces.map((p) => describeCut(p.kind, p.cut)) }));
    return { ok: true, mode, scope: sc, design: meta, looks, warnings: [...warnings, ...v.warnings], clamps: v.clamps };
  }

  if (mode === 'create') {
    if (d.patches) warnings.push('design.patches is not used when creating; write the pieces in full.');
    if (d.looks) warnings.push('design.looks is used only in options mode.');
    if (d.option !== undefined) warnings.push('design.option is used only when editing.');
    if (!Array.isArray(d.pieces) || !d.pieces.length) return refuse('design.pieces', NO_PIECES);
    let keep = [];
    if (Array.isArray(d.keep)) {
      const mods = Array.isArray(c.currentModules) ? c.currentModules : null;
      for (const k of d.keep) {
        const m = mods ? mods.find((x) => x.index === k) : null;
        if (mods && !m) { warnings.push(`design.keep ${k} is not a current piece and was ignored.`); continue; }
        if (m && d.pieces.some((p) => p.kind === m.kind)) return refuse('design.keep', `The kept piece ${k} is ${A_KIND[m.kind] || m.kind}, and the new design has one too. Keep it or design a new one, not both.`);
        keep.push(k);
      }
      keep = [...new Set(keep)];
    }
    const keptKinds = Array.isArray(c.currentModules) ? keep.map((k) => (c.currentModules.find((x) => x.index === k) || {}).kind).filter(Boolean) : [];
    const pieces0 = c.level === false || d.asymmetric === true ? d.pieces : levelPieces(d.pieces, 'design.pieces', warnings);
    const v = validateLook(pieces0, { ...lookCtx, addLower: true, lapHem: c.level !== false, keptKinds, path: 'design.pieces' });
    if (!v.ok) return v;
    const sig = signature(v.pieces);
    const prev = [c.previousSignature, c.current ? signature(c.current) : null, ...(Array.isArray(c.presetSignatures) ? c.presetSignatures : [])].filter(Boolean);
    // the same outline: the same signature, or no visible difference from the look on the stage or an
    // example look (a 0.5 cm nudge is not a new design)
    const near = [c.current, ...(Array.isArray(c.presetLooks) ? c.presetLooks : [])].filter((L) => piecesOfLook(L).length);
    const sameOutline = prev.includes(sig) || near.some((L) => !visibleDifferences(L, v.pieces).length);
    if (sameOutline) warnings.push(`sameOutline: this outline looks the same as the previous look or an example look in one colour; change the silhouette or proportion (${VISIBLE_RULE}) if a new design was asked for.`);
    photoWarnings(d.brief, c, 'design.brief', warnings);
    shoulderWarning(d, v.pieces, warnings);
    unsupportedWarning(d, v.pieces, warnings);
    return { ok: true, mode, scope: sc, design: meta, keep, look: { ...meta, pieces: v.pieces, signature: sig, terms: fashionpediaTerms(v.pieces), describe: v.pieces.map((p) => describeCut(p.kind, p.cut)) }, warnings: [...warnings, ...v.warnings], clamps: v.clamps, ...(sameOutline ? { sameOutline } : {}) };
  }

  // edit
  if (d.looks) warnings.push('design.looks is used only in options mode.');
  if (d.keep) warnings.push('design.keep is used only when creating.');
  let base = c.current;
  if (d.option !== undefined) {
    const set = isObj(c.options) && Array.isArray(c.options.looks) ? c.options.looks : null;
    if (!set || !set[d.option - 1]) return refuse('design.option', `There is no option ${d.option} to develop${set ? `; the last set has ${set.length}` : ''}.`);
    base = set[d.option - 1];
  }
  if (!isObj(base) || !Array.isArray(base.pieces) || !base.pieces.length) return refuse('design', 'There is no look to edit yet. Use mode create.');
  const before = validateLook(base.pieces, { ...lookCtx, path: 'current.pieces' });
  const beforePieces = before.ok ? before.pieces : clone(base.pieces);
  let afterPieces;
  let violationPath;
  if (Array.isArray(d.pieces) && d.pieces.length) {
    if (d.patches) warnings.push('design.patches was ignored, because design.pieces gives the whole look.');
    afterPieces = d.pieces;
    // a look always includes its lower pieces: whole pieces with a bodice and nothing below it keep the
    // lower pieces the look had (a mini-length bodice is a dress and needs none)
    const lowerBefore = beforePieces.filter((p) => LOWER_KINDS.includes(p.kind));
    const isMini = (p) => p.kind === 'bodice' && isObj(p.cut) && isObj(p.cut.body) && p.cut.body.length === 'mini';
    if (lowerBefore.length && afterPieces.some((p) => isObj(p) && p.kind === 'bodice') && !afterPieces.some((p) => isObj(p) && (LOWER_KINDS.includes(p.kind) || isMini(p)))) {
      afterPieces = [...afterPieces, ...clone(lowerBefore)];
      warnings.push(`The look's ${joinWords(lowerBefore.map((p) => KIND_LABEL[p.kind]))} ${lowerBefore.length > 1 ? 'were' : 'was'} kept, because a look always includes its lower pieces; design a skirt or trousers to change them.`);
    }
    violationPath = (v) => { const i = afterPieces.findIndex((p) => p.kind === v.kind); return v.path === 'faces' || v.path === 'drape' ? `design.pieces[${i}].${v.path}` : `design.pieces[${i}].cut.${v.path || ''}`.replace(/\.$/, ''); };
  } else if (Array.isArray(d.patches) && d.patches.length) {
    const m = mergeEdit({ pieces: beforePieces }, d.patches);
    if (!m.ok) return m;
    warnings.push(...m.warnings);
    afterPieces = m.look.pieces;
    violationPath = (v) => {
      const pi = beforePieces.findIndex((p) => p.kind === v.kind);
      const i = d.patches.findIndex((p) => p.index === pi);
      const where = v.path === 'faces' || v.path === 'drape' ? v.path : `cut.${v.path}`;
      return `design.patches[${i < 0 ? 0 : i}].${where}`;
    };
  } else if (d.option !== undefined) {
    afterPieces = beforePieces;
    violationPath = () => 'design';
  } else return refuse('design.patches', 'An edit needs design.patches (or design.pieces with scope silhouette).');
  // one-sided fields the edit introduces are levelled; those the base look already had stay (and are said)
  const levelled = c.level === false || d.asymmetric === true ? afterPieces : levelPieces(afterPieces, 'look.pieces', warnings, beforePieces);
  const v = validateLook(levelled, { ...lookCtx, path: Array.isArray(d.pieces) && d.pieces.length ? 'design.pieces' : 'design.patches' });
  if (!v.ok) return v;
  const over = scopeViolations(beforePieces, v.pieces, sc);
  if (over.length) {
    const explicit = explicitPaths(d, beforePieces);
    const named = explicit ? over.filter((x) => x.field === 'kinds' || explicit.some((e) => `${x.kind}.${x.path}`.startsWith(e) || e.startsWith(`${x.kind}.${x.path}`))) : over;
    const shown = named.length ? named : over;
    const field = shown.some((x) => x.field === 'kinds') ? 'design.pieces' : violationPath(shown[0]);
    const names = shown.map((x) => (x.kind ? `${x.kind} ${x.path}` : 'the pieces in the look'));
    const keeps = sc === 'colour' ? 'keeps the cut' : `changes ${sc}-level fields only`;
    return refuse(field, `scope ${sc} ${keeps}; these fields changed: ${names.join(', ')}; use a wider scope or create.`);
  }
  shoulderWarning(d, v.pieces, warnings);
  unsupportedWarning(d, v.pieces, warnings);
  const sig = signature(v.pieces);
  return { ok: true, mode, scope: sc, design: meta, ...(d.option !== undefined ? { option: d.option } : {}), look: { ...meta, pieces: v.pieces, signature: sig, terms: fashionpediaTerms(v.pieces), describe: v.pieces.map((p) => describeCut(p.kind, p.cut)) }, level: cutLevel(beforePieces, v.pieces), warnings: [...warnings, ...v.warnings], clamps: v.clamps };
}

/** Check a cut on its own (a saved module, draftModule): {ok, cut, warnings} or {ok:false, field, reason}. */
export function validateCut(kind, cut, path = 'cut') {
  if (!DESIGN_KINDS.includes(kind)) return refuse('kind', `kind must be one of: ${DESIGN_KINDS.join(', ')}.`);
  if (!isObj(cut)) return refuse(path, `${path} must be an object.`);
  const warnings = [];
  const s = stripUnknown(CUT_SCHEMA, cut, path, warnings).value;
  try { validateData(CUT_SCHEMA, s, path); } catch (err) {
    const e = explainSchemaError(CUT_SCHEMA, s, err && err.message);
    return refuse(e.field, e.reason);
  }
  for (const key of Object.keys(s)) if (!CUT_FIELDS[kind].includes(key)) return refuse(`${path}.${key}`, `${A_KIND[kind][0].toUpperCase()}${A_KIND[kind].slice(1)} has no "${key}" settings; it takes: ${CUT_FIELDS[kind].join(', ') || 'nothing (leave cut empty)'}.`);
  return { ok: true, cut: s, warnings };
}

/** Check a preset against PRESET_SCHEMA and the look rules (WP-8's presets.test uses it). */
export function validatePreset(preset) {
  const warnings = [];
  if (!isObj(preset)) return refuse('preset', 'A preset must be an object.');
  try { validateData(PRESET_SCHEMA, preset, 'preset'); } catch (err) {
    const e = explainSchemaError(PRESET_SCHEMA, preset, err && err.message);
    return refuse(e.field, e.reason);
  }
  if (!preset.legacy) for (const k of ['name', 'note', 'brief']) if (preset[k] === undefined) return refuse(`preset.${k}`, `preset.${k} is required (only legacy presets may leave it out).`);
  const v = validateLook(preset.modules.map((m) => ({ kind: m.kind, cut: isObj(m.cut) ? m.cut : cutFromOptions(m.kind, m.options), ...(m.faces ? { faces: m.faces } : {}), ...(m.drape ? { drape: m.drape } : {}) })), { path: 'preset.modules' });
  if (!v.ok) return v;
  return { ok: true, pieces: v.pieces, warnings: [...warnings, ...v.warnings], clamps: v.clamps, signature: signature(v.pieces) };
}

// ---------------------------------------------------------------------------
// Texts for the agent (generated from READY; checked sizes in design-spec.test).
// ---------------------------------------------------------------------------

const rangeText = (name, fd) => (fd.min === 0 ? `${name}<=${fd.max}` : `${name} ${fd.min}..${fd.max}`);
function enumText(kind, field, fd) {
  return fd.values.map((v) => (v === fd.def && v !== 'none' ? `[${v}]` : v) + statusMark(kind, field, v)).join('|');
}
function vocabLine(kind) {
  const parts = [];
  for (const sub of CUT_FIELDS[kind]) {
    if (['hem', 'asym', 'wrap', 'slits'].includes(sub)) { parts.push(sub === 'slits' && kind === 'skirt-base' ? 'slits(heightCm<=25)' : sub); continue; }
    const def = VOCAB[sub];
    if (isScalar(sub)) { parts.push(def.t === 'enum' ? `${sub} ${enumText(kind, sub, def)}` : `${sub} bool${statusMark(kind, sub, true)}`); continue; }
    if (def.t === 'list') {
      const st = statusMark(kind, `${sub}.${Object.keys(def.fields)[0]}`, Object.values(def.fields)[0].values[0]);
      parts.push(`${sub}${st}[{${Object.entries(def.fields).map(([k, f]) => (f.t === 'enum' ? `${k} ${f.values.join('|')}` : rangeText(k, f))).join(' ')}}]<=${def.max}`);
      continue;
    }
    const fs = [];
    for (const [f, fd] of Object.entries(def)) {
      const field = `${sub}.${f}`;
      if (f === 'folds' && sub === 'skirt') continue; // same values as sleeve.folds; valid, left out for length
      if (fd.t === 'enum') fs.push(`${f} ${enumText(kind, field, fd)}`);
      else if (fd.t === 'bool') fs.push(`${f} bool${statusMark(kind, field, true)}`);
      else if (fd.t === 'obj') fs.push(`${f}${f === 'shape' && sub === 'sleeve' ? '' : statusMark(kind, field, {})}{${Object.entries(fd.fields).map(([g, gd]) => (gd.t === 'enum' ? `${g} ${enumText(kind, `${field}.${g}`, gd)}` : rangeText(g, gd))).join(' ')}}`);
      else fs.push(rangeText(f, fd));
    }
    parts.push(`${sub}{${fs.join(' ')}}`);
  }
  return `${kind}: ${parts.join(' ') || 'no cut'}`;
}
function statusMark(kind, field, value) {
  const row = READY[kind] && READY[kind][field];
  if (!row) return '';
  const hit = row[typeof value === 'boolean' ? String(value) : isObj(value) || typeof value === 'number' ? '*' : value] || row['*'];
  return hit && hit.status !== 'D' ? `*${hit.status}` : '';
}
function sharedLine() {
  const h = VOCAB.hem, a = VOCAB.asym;
  return [
    `hem{shape ${enumText('bodice', 'hem.shape', h.shape)} frontCm -15..15 backCm -10..65(bodice past hip *C) dropCm<=50 pointDeg<=359}`,
    `asym{side ${a.side.values.join('|')} strapless bool hemCm -20..40 neckDropCm<=20}(side lower/bare)`,
    'wrap{overlapCm 10..25 side left|right(on top) fasten snaps|tie showReverse bool}',
    'slits[{at cf|cb|left|right|left-front|right-front heightCm 8..60}]<=2',
  ].join(' ');
}

/** The vocabulary for some kinds only (start_design's size cap: an edit needs only its look's kinds). */
export function vocabText(kinds = DESIGN_KINDS) {
  const head = 'Cut (cm; [default]; *C 3D concept; *E pattern engine, needs measurements).';
  const lines = DESIGN_KINDS.filter((k) => k !== 'shorts-base' && kinds.includes(k)).map(vocabLine);
  const tail = [
    sharedLine(),
    `drape crisp|[medium]|fluid. faces{side1{print ${PRINTS.join('|')} colour finish} side2{colour finish(matte|satin|crepe)} edges clean|[contrast]} finish ${FINISH_IDS.join('|')} colour ${COLOUR_IDS.join('|')}; piece reversible bool`,
    'Terms: straight across=neck strapless; peaked strapless=strapless curve .6..1; mandarin=neck stand; turtle=neck funnel; peplum, cowl: brief.construction. Symmetric by default: asym, sides left|right, wrap, hem high-low, an off-centre point, curve back >12 are levelled (one shoulder → strapless; high-low → level; one sleeve → both; wrap → cf closure; side slit → pair or cf); design.asymmetric true keeps a one-sided cut asked for by name',
    'Parameters adapted from GarmentCode (MIT)',
  ];
  return [head, ...lines, ...tail].join('\n');
}

export const VOCAB_TEXT = vocabText();

export const JOIN_RULES_TEXT = 'Join rules: one module per kind (one sleeve module, both sides: SZUGAR designs are symmetric at this stage, so one sleeve, one shoulder, wraps and high-low or diagonal hems are levelled unless design.asymmetric is true). A skirt length needs a skirt base, trouser legs a shorts base (added if missing). Bare shoulders with sleeves get armlets. A pencil gets a CB slit. Front hem no higher than underbust+2. Hand openings under 23 cm get a split. Side 2 is plain (matte, satin or crepe). A shorts base has no cut.';
