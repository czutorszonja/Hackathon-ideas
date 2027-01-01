// SZUGAR Studio page logic. One page object (App.page) owns all state, with a version
// counter. The page's own controls and the assistant (site-actions.js) call the same
// methods, so both follow one set of rules. Operations refuse bad input by returning
// {ok:false, reason, field} without changing anything; they never move focus or reset forms.
//
// Flow: measurements -> fit (band A-F per garment group, or made to measure) -> outfit of
// Puzzleware modules (the capsule's pieces and the visitor's designs) -> drafts, joins,
// fit statuses -> 3D preview, patterns and fabric for both faces.
//
// Designing (final plan sections 4, 6 and 7): startDesign gathers this site's design guidance
// (design-notes.js) and reads the visitor's reference photos (references.js); makeDesign checks a
// design with the design spec (design-spec.js validateDesign) and puts it on the figure. A designed
// module carries `cut` (the spec's cut), `drape` and `look` (the look it belongs to) beside the
// Standard options derived from the cut. Looks, the last options set, the design intent and the
// selection live here (looks.js) and are kept with the rest of the visitor's work (keep.js).
import { MODULES, KINDS, draftOutfit, patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG } from "./garments/index.js";
import { pieces as MARKET_PIECES, alone } from "./collective-data.js";
import { HOURLY, outfitMade } from "./prices.js";
import { fittingPiece, miniSleeves, isFittingTop, isMini } from "./fitting-set.js";
import { BODY_LIMITS, layoutLeftovers, charityIdea } from "./garments/common.js";
import * as S from "./standard.js";
import { outfitFitReport, bodyGirths, changedGirths, setProofCut } from "./garment-mesh.js";
import { mannequinProfile } from "./mannequin.js";
import {
  SITE, STARTER_MEASUREMENTS, FACE_COLOURS, SIDE1_PRINTS, PRINT_NAMES, STUDIO_FACES, PRESETS,
  FABRIC_WIDTHS, MOTIONS, BODY_CHANGE_CM,
} from "./config.js";
import {
  bareShoulders, readyForSleeves, DESIGN_EXAMPLE, validateDesign, validatePreset, vocabText, validateCut, deriveOptions, cutFromOptions, describeCut, signature as lookSignature, cutLevel,
  NEUTRAL_FACES, VOCAB_TEXT, JOIN_RULES_TEXT, DRAPES,
  addToLook,
} from "./design-spec.js";
import { loadTopics, methodFor, pickTopics } from "./design-notes.js";
import { planShots } from "./lookbook-plan.js";
import { ReferenceStore, analyse, downscale, sanitisePhotoData, plain } from "./references.js";
import {
  INTENTS, makeLook, pushLook, mergeBrief, lookSummary, selectedSpec, lookPattern, drapeText,
  checkSavedLook, checkSavedOptions, makeOptionsSet, lookFromPreset, newLookId, cleanCloth,
} from "./looks.js";
import { FINISH_IDS, SIDE2_FINISHES } from "./finishes.js";
import { FABRIC_OPTIONS, SHOP_CUTTING } from "./fabric-options.js";
import {
  canAttach, canSwap, swapPartner, attachedTo, baseOf, joinOf, slotOf, pushUndo, savedModule, readSaved, writeSaved, savedStores, briefEdited,
  VERBS, VERB_FIELDS, STEPS, MAX_SAVED, MAX_UNDO,
} from "./assembly.js";
import * as C from "./copy.js";
import { titleOf } from "./design-names.js";
import { bodyIn, cleanBody, figureFor, mergeBody, sayBody, tipsFor, SHAPE_IDS, TRAIT_IDS } from "./body-types.js";
import { fasteningsIn, joinCount, joinSideFacts, pairFacts } from "./join-facts.js";
import { findMake, makesFrom } from "./offcut-makes.js";
import { dealStart } from "./designer.js";
import { SHORT_AFTER, SHORT_FORM, isShortDesign, wholeDesign } from "./short-design.js";
import { DECOR_TEXT, checkDecor, decorFor, decorWords, placesFor, shareDecor } from "./decoration.js";
import { clothOfFace as hangOfFace, suitability as clothSuits, constructionWord, fabricRecord, weightBand } from "./cloth.js";
import {
  CAPSULE_PIECES, CAPSULE_START, CHECK_OUTFITS, CAPSULE_FIGURE, SAMPLE_FIGURE, SAMPLE_BRIEF, CAPSULE_GARMENTS, pieceByUid, lookById,
  garmentKey, garmentName, shelfGroupOf, SHELF_GROUPS,
} from "./capsule.js";

const REQUIRED_MEASUREMENTS = ["bust", "waist", "hip", "hipDepth", "height"];
const OPTIONAL_MEASUREMENTS = ["upperArm", "thigh", "backLength", "armLength", "bodyRise", "shoulder"];
const GIRTHS = ["bust", "waist", "hip"];
const MEASUREMENT_KEYS = [...REQUIRED_MEASUREMENTS, ...OPTIONAL_MEASUREMENTS];
const MEASUREMENT_LABELS = C.MEASUREMENT_LABELS;
const BAND_IDS = S.FIT_BANDS.map((b) => b.id);
const MAX_MODULES = 8;
// the pieces a look may keep under Can attach (the capsule's twelve, less what is worn, plus room)
const MAX_SHELF = 16;
// the garments found this visit (BUILD-CAPSULE §1.5: "M of 47 found"), kept per tab
const FOUND_KEY = "szugar.found.v1";
const GARMENT_KEYS = new Set(CAPSULE_GARMENTS.map((g) => g.key));
const DEFAULT_FABRIC_WIDTH = 150;
const SNAPSHOT_VERSION = 1;
const TOILE_ADVICE = C.PAGE.toile;
// Which girths each garment touches: the band of a group comes from these (standard.bandFor).
const GROUPS = {
  top: { label: C.GROUP_LABELS.top, kinds: ["bodice", "sleeve"], girths: ["bust", "waist"] },
  bottom: { label: C.GROUP_LABELS.bottom, kinds: ["skirt-base", "skirt-length", "shorts-base", "trouser-leg"], girths: ["waist", "hip"] },
};
const GROUP_OF = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, v]) => v.kinds.map((k) => [k, g])));
const BASE_OF = { "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice" };
const SLOT_OF = { bodice: "top", "skirt-base": "lower", "shorts-base": "lower", "skirt-length": "skirt-length", "trouser-leg": "trouser-leg", sleeve: "sleeve" };
const FACE_SIDES = ["side1", "side2"];
// start_design's whole result stays at or under this many characters, with 3 photos (critique 19).
const START_DESIGN_MAX = 15000;
const ALWAYS_NOTES = ["brief", "taste"];
export const DESIGN_CREDITS = C.PAGE.credits;
const PRIVACY_PHOTOS = C.PAGE.privacyPhotos;
const ENGINE_FORMATS = ["svg", "dxf", "both"];
// the stage shots (BUILD C1), kept with the page so a saved look reopens at its shot
const SHOTS = ["front", "three", "side", "back", "closeup"];
// Pieces the retired partner sites sold (13 Dec 2026), by their catalogue ids, and the capsule piece
// each was cut from (the `capsule` field of both catalogue.json files): a saved look holding one
// restores it as that capsule piece (checkSavedModule).
export const RETIRED_PIECES = Object.freeze({
  "pip-long-sleeves": "n-sleeves", "pip-elbow-sleeves": "n-elbow", "pip-bell-sleeves": "n-bell",
  "pip-elbow-sleeves-camel": "n-elbow", "pip-bell-sleeves-camel": "n-bell",
  "kav-slim-legs": "n-trouser", "kav-midi-length": "n-midi", "kav-wide-legs": "n-wide", "kav-knee-length": "n-knee",
  "kav-knee-legs": "n-bermuda", "kav-midi-length-camel": "n-midi", "kav-wide-legs-camel": "n-wide",
});
// The studio cloth when a preset names none: plain black, reversing to oxblood (final plan 11).
const FALLBACK_FACES = { side1: { print: "plain", colour: "black" }, side2: { colour: "oxblood" } };

const round1 = (n) => Math.round(n * 10) / 10;
const round2 = (n) => Math.round(n * 100) / 100;
const fmt = (n) => `${round1(n)} cm`;
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
const refuse = (field, reason) => ({ ok: false, reason, field });
const isPlainObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function reduceMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Readable option value: "a-line" -> "A-line", "v" -> "V-neck". */
export function optionLabel(v) {
  return C.OPTION_LABELS[v] || String(v);
}

/** "length: midi, shape: a-line" -> "midi, A-line" */
export function optionsText(kind, options) {
  const spec = MODULES[kind];
  if (!spec) return "";
  return Object.keys(spec.options).map((k) => optionLabel(options[k])).join(", ");
}

/** Plain-English name of a module, such as "Sleeves (elbow, puff)". */
export function moduleName(kind, options) {
  const spec = MODULES[kind];
  const text = optionsText(kind, options || {});
  return text ? `${spec.label} (${text})` : spec.label;
}

// ---------- The Remnant Room's fabrics (fabric-options.js, generated from the shop's catalogue) ----------
//
// Any piece can be made in any fabric and colour The Remnant Room stocks, on either face (founder,
// 13 Dec 2026: "all colours and fabrics should be available for request", kept simple). A face then
// names {fabric, colour}: the shop's fabric id and one of its colour ids. The stage takes the colour's
// hex and shades the fabric with a finish it already draws (no textures, no drape change); the
// metres are the page's own lay, the price is the shop's price per metre. A colour the shop has run
// out of can still be chosen: it is marked "on request".

/** The capsule's palette colours as the shop stocks them: the matte wool crepes (BUILD-CAPSULE §1.2). */
const CAPSULE_CLOTH = Object.freeze({ black: ["wool-crepe", "ink"], pearl: ["wool-crepe", "pearl"], caramel: ["wool-crepe", "camel"], oxblood: ["oxblood-crepe", "oxblood"] });
/**
 * The stage finish each fabric finish is drawn with: matte crepe by default; silk, viscose, cupro
 * and sateen as the stage's soft lustre (chrome-prints.js `lustre`: the crepe's matte cloth with a
 * faint soft highlight; the evening satin preset made them glossy and plastic); velvet as the plain
 * face (its broad sheen rim) on a slightly darker colour; denim and drill as the crepe's matte
 * micro relief.
 */
export const FABRIC_FINISH_STAGE = Object.freeze({ matte: "crepe", sheen: "lustre", velvet: "matte", denim: "crepe" });
/** Velvet's pile reads a little darker than its swatch. */
const VELVET_SHADE = 0.86;

/**
 * Metres of a face as The Remnant Room cuts them (SHOP_CUTTING, the shop's own rule): never under
 * its smallest cut (0.5 m), and rounded up to its cut step (0.1 m), so a hand-off never asks for a
 * cut the shop refuses (a bell sleeve's face lays in about 0.4 m: it is bought as 0.5 m).
 */
export function shopCutMetres(metres) {
  const min = SHOP_CUTTING.minCutMetres || 0;
  const step = SHOP_CUTTING.stepMetres || 0;
  let m = Math.max(min, Number(metres) || 0);
  if (step > 0) m = Math.ceil(m / step - 1e-9) * step;
  return round1(m);
}

/** A Remnant Room fabric by id, or null. */
export function fabricById(id) {
  return FABRIC_OPTIONS.find((f) => f.id === id) || null;
}

/** What a fabric already has all over it (catalog.js pattern), as decoration.js says it: ready, so nobody stitches or prints it. */
export function fabricDecor(face) {
  const x = face && face.fabric && fabricColour(face.fabric, face.colour);
  return x && x.c.pattern ? [{ ...x.c.pattern, place: "all-over", ready: true }] : [];
}

/** {f, c}: a fabric and one of its colours, or null. */
function fabricColour(fabricId, colourId) {
  const f = fabricById(fabricId);
  const c = f && f.colours.find((x) => x.id === colourId);
  return c ? { f, c } : null;
}

/** A fabric face's name: "Rust viscose challis". */
function fabricFaceName(f, c) {
  return `${c.name} ${f.name.charAt(0).toLowerCase()}${f.name.slice(1)}`;
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(v * k).toString(16).padStart(2, "0");
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** The palette colour nearest a hex (the design spec's looks keep palette colours only). */
function nearestPalette(hex) {
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [r, g, b] = rgb(hex);
  let best = FACE_COLOURS[0];
  let bestD = Infinity;
  for (const c of FACE_COLOURS) {
    const [r2, g2, b2] = rgb(c.hex);
    const d = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (d < bestD) { bestD = d; best = c; }
  }
  return best.id;
}

/**
 * A face choice's cloth as The Remnant Room sells it: {fabric, fabricName, colour, colourName, hex,
 * finish, pricePerMetre, widthCm, inStock, onRequest?} for a shop fabric face or a capsule crepe
 * colour (Ink, Pearl, Camel, Oxblood); null for a studio colour or print the shop does not stock.
 */
export function clothOf(choice, side = "side1") {
  if (!isPlainObject(choice)) return null;
  let ids = null;
  if (typeof choice.fabric === "string") ids = [choice.fabric, choice.colour];
  else if ((side === "side2" || !choice.print || choice.print === "plain") && CAPSULE_CLOTH[choice.colour]) ids = CAPSULE_CLOTH[choice.colour];
  const fc = ids && fabricColour(ids[0], ids[1]);
  if (!fc) return null;
  return {
    fabric: fc.f.id, fabricName: fc.f.name, colour: fc.c.id, colourName: fc.c.name, hex: fc.c.hex, finish: fc.f.finish,
    pricePerMetre: fc.f.pricePerMetre, widthCm: fc.f.widthCm, inStock: fc.c.inStock, ...(fc.c.inStock ? {} : { onRequest: true }),
  };
}

/**
 * Faces as the design spec knows them (a look's pieces keep palette colours only): a Remnant Room
 * fabric face is kept in the look as the nearest palette colour, plain. The outfit's pieces keep
 * their fabric; only the look history (and a saved design) is approximate.
 */
function designFaces(faces) {
  if (!isPlainObject(faces)) return faces;
  const out = clone(faces);
  for (const side of ["side1", "side2"]) {
    const f = out[side];
    if (!isPlainObject(f) || typeof f.fabric !== "string") continue;
    const fc = fabricColour(f.fabric, f.colour);
    const { fabric, ...rest } = f;
    out[side] = { ...rest, colour: nearestPalette(fc ? fc.c.hex : FACE_COLOURS[0].hex) };
    if (side === "side1") out[side].print = "plain";
  }
  return out;
}

/**
 * The Remnant Room fabric faces of a piece's faces, as a look keeps them beside its palette faces
 * (looks.js cleanCloth): {side1?, side2?} with each face that is a shop fabric, or null when none is.
 */
function shopCloth(faces) {
  if (!isPlainObject(faces)) return null;
  const out = {};
  for (const side of FACE_SIDES) if (isPlainObject(faces[side]) && typeof faces[side].fabric === "string") out[side] = clone(faces[side]);
  return Object.keys(out).length ? out : null;
}

/** A look's cloth (looks.js cleanCloth) from the faces of its pieces' modules, in the look's order; null when none is a shop fabric. */
function lookClothOf(mods, baseFaces) {
  return cleanCloth(mods.map((m) => shopCloth(m.faces || baseFaces)), mods.length);
}

/**
 * faces with a piece's Remnant Room cloth put back (round 4, FAB): the design spec keeps palette
 * colours only, so a piece rebuilt from a design (an edit, a look from the history) comes back in
 * the palette colour its fabric stands for (designFaces). Each side of cloth whose palette form is
 * still exactly that face (colour, print and finish: the design left it alone) is the shop fabric
 * again. A face the design changed keeps the design's: a deliberate change of cloth always wins.
 * Never mutates faces; returns it as it was when nothing comes back.
 */
function withShopCloth(faces, cloth) {
  if (!isPlainObject(faces) || !isPlainObject(cloth)) return faces;
  let out = faces;
  for (const side of FACE_SIDES) {
    const c = cloth[side];
    const f = faces[side];
    if (!isPlainObject(c) || !isPlainObject(f) || typeof c.fabric !== "string" || !fabricColour(c.fabric, c.colour)) continue;
    const approx = designFaces({ [side]: c })[side];
    const same = approx.colour === f.colour && (side !== "side1" || (approx.print || "plain") === (f.print || "plain"))
      && (approx.finish || null) === (f.finish || null);
    if (!same) continue;
    if (out === faces) out = clone(faces);
    out[side] = { ...clone(c), ...(side === "side1" ? { print: "plain" } : {}) };
  }
  return out;
}

/**
 * The Remnant Room fabrics a design names in its pieces' faces ({fabric, colour}, as restyle takes them), read out
 * before the design is checked: {ok, design, cloth: Map(kind -> {side1?, side2?})}. In the design itself each
 * becomes the nearest studio colour, as in the look history (designFaces).
 */
function designFabrics(design, pieces) {
  const cloth = new Map(), same = { ok: true, design, cloth };
  if (typeof design !== "string" || !design.includes('"fabric"')) return same;
  let d; try { d = JSON.parse(design); } catch { return same; }
  if (!isPlainObject(d)) return same;
  for (const [name, list] of [["pieces", d.pieces], ["patches", d.patches], ...(Array.isArray(d.looks) ? d.looks.map((l, i) => [`looks[${i}].pieces`, l && l.pieces]) : [])]) {
    for (const [i, p] of (Array.isArray(list) ? list : []).entries()) {
      if (!isPlainObject(p) || !isPlainObject(p.faces)) continue;
      for (const side of FACE_SIDES) {
        const f = p.faces[side];
        if (!isPlainObject(f) || f.fabric === undefined) continue;
        const word = (x) => (typeof x === "string" ? x.trim().toLowerCase().replace(/[\s_]+/g, "-") : x);
        const got = fabricChoice({ fabric: word(f.fabric), ...(f.colour !== undefined ? { colour: word(f.colour) } : {}) }, null, side);
        if (!got.ok) return { ok: false, field: `design.${name}[${i}].faces.${side}`, reason: got.reason };
        const face = got.face, kind = p.kind || (pieces[p.index] || {}).kind;
        if (kind && face.fabric && !name.startsWith("looks")) cloth.set(kind, { ...(cloth.get(kind) || {}), [side]: { fabric: face.fabric, colour: face.colour } });
        p.faces[side] = designFaces({ [side]: face })[side];
      }
    }
  }
  return { ok: true, design: JSON.stringify(d), cloth };
}

/** A face choice {print, colour} or {fabric, colour} -> what the preview and the page show {name, print, colors}. */
export function faceSpec(choice, side) {
  if (choice && typeof choice.fabric === "string") {
    const fc = fabricColour(choice.fabric, choice.colour);
    if (fc) {
      const hex = fc.f.finish === "velvet" ? shade(fc.c.hex, VELVET_SHADE) : fc.c.hex;
      return { name: fabricFaceName(fc.f, fc.c), print: "plain", colors: [hex], finish: FABRIC_FINISH_STAGE[fc.f.finish], fabric: fc.f.id, colour: fc.c.id, ...(fc.c.inStock ? {} : { onRequest: true }) };
    }
  }
  const colour = FACE_COLOURS.find((c) => c.id === (choice && choice.colour)) || FACE_COLOURS[0];
  const print = side === "side2" ? "plain" : ((choice && choice.print) || "plain");
  // a design finish (finishes.js: duchess, lame, satin...) is how the cloth is made, never a colour
  const finish = choice && typeof choice.finish === "string" && FINISH_IDS.includes(choice.finish) ? { finish: choice.finish } : {};
  if (print === "plain") return { name: colour.name, print: "plain", colors: [colour.hex], ...finish };
  return { name: `${PRINT_NAMES[print] || cap(print)} on ${colour.name.toLowerCase()}`, print, colors: [colour.hex, ...colour.motifs], ...finish };
}

/**
 * The fabric part of one face's choice f, over the face it changes (cur):
 * - {fabric, colour}: a Remnant Room fabric and one of its colour ids (colour may be left out when
 *   the face already has that fabric). A capsule crepe colour (wool-crepe ink, pearl or camel,
 *   oxblood-crepe oxblood) is kept as its palette colour, so the capsule's cloth has one name.
 * - {colour} alone: a studio palette colour (any fabric goes), or else, when the face is a shop
 *   fabric that has this colour, that colour of the same fabric.
 * Returns {ok, face} (face: the new face, or undefined when the palette rules apply) or a refusal.
 */
function fabricChoice(f, cur, key) {
  const has = isPlainObject(cur) && typeof cur.fabric === "string";
  if (f.fabric === undefined) {
    if (f.colour === undefined || !has) return { ok: true };
    if (FACE_COLOURS.some((c) => c.id === f.colour)) {
      // back to the studio palette: the fabric goes, the face is plain crepe cloth again
      const { fabric, ...rest } = cur;
      return { ok: true, face: { ...rest, colour: f.colour } };
    }
    if (!fabricColour(cur.fabric, f.colour)) {
      const ff = fabricById(cur.fabric);
      return refuse(`faces.${key}.colour`, C.PAGE_REFUSE.fabricColourOneOf(ff ? ff.name : cur.fabric, ff ? ff.colours.map((c) => c.id) : [], FACE_COLOURS.map((c) => c.id)));
    }
    return { ok: true, face: { ...cur, colour: f.colour } };
  }
  if (typeof f.fabric !== "string" || !fabricById(f.fabric)) return refuse(`faces.${key}.fabric`, C.PAGE_REFUSE.fabricOneOf(FABRIC_OPTIONS.map((x) => x.id)));
  const ff = fabricById(f.fabric);
  const colour = f.colour !== undefined ? f.colour : has && cur.fabric === f.fabric ? cur.colour : undefined;
  if (colour === undefined) return refuse(`faces.${key}.colour`, C.PAGE_REFUSE.fabricNeedsColour(ff.name, ff.colours.map((c) => c.id)));
  if (!fabricColour(f.fabric, colour)) return refuse(`faces.${key}.colour`, C.PAGE_REFUSE.fabricColourOneOf(ff.name, ff.colours.map((c) => c.id)));
  if (key === "side1" && f.print !== undefined && f.print !== "plain") return refuse("faces.side1.print", C.PAGE_REFUSE.fabricPlain(ff.name));
  const { fabric: _old, ...rest } = isPlainObject(cur) ? cur : {};
  const palette = Object.entries(CAPSULE_CLOTH).find(([, ids]) => ids[0] === f.fabric && ids[1] === colour);
  if (palette) return { ok: true, face: { ...rest, colour: palette[0], ...(key === "side1" ? { print: "plain" } : {}) } };
  return { ok: true, face: { ...rest, ...(key === "side1" ? { print: "plain" } : {}), fabric: f.fabric, colour } };
}

/**
 * Check a face choice {side1:{print?, colour?}, side2:{colour?}} against the studio's cloth.
 * opts.design: a design piece's faces, which may also name each face's finish (finishes.js; side 2
 * keeps to matte, satin or crepe) and the edges (clean or contrast). The visitor's own cloth
 * controls never set a finish: a colour change keeps the finish a piece has (BUILD §1 #13).
 */
function checkFaceChoice(faces, current, { design = false } = {}) {
  if (!isPlainObject(faces)) return refuse("faces", C.PAGE_REFUSE.facesShape);
  // nothing to change is not a choice: it must never quietly give a piece its own copy of the cloth
  if (!Object.values(faces).some((f) => isPlainObject(f) ? Object.keys(f).length : f !== undefined)) {
    return refuse("faces", C.PAGE_REFUSE.facesNothing);
  }
  const next = { side1: { ...current.side1 }, side2: { ...current.side2 } };
  if (current.edges) next.edges = current.edges;
  if (current.decor) next.decor = current.decor;
  for (const key of Object.keys(faces)) {
    if (design && key === "edges") {
      if (faces.edges !== "clean" && faces.edges !== "contrast") return refuse("faces.edges", C.PAGE_REFUSE.edges);
      next.edges = faces.edges;
      continue;
    }
    // embroidery, beads and trims (decoration.js): the list replaces the piece's own; [] takes them off
    if (key === "decor") {
      const d = checkDecor(faces.decor);
      if (!d.ok) return refuse(`faces.${d.path}`, d.reason);
      if (d.decor.length) next.decor = d.decor; else delete next.decor;
      continue;
    }
    if (key !== "side1" && key !== "side2") return refuse(`faces.${key}`, C.PAGE_REFUSE.notAFace(key));
    const f = faces[key];
    if (!isPlainObject(f)) return refuse(`faces.${key}`, C.PAGE_REFUSE.faceObject(key));
    // a Remnant Room fabric {fabric, colour}, or a colour of the face's own fabric (fabricChoice)
    const fab = fabricChoice(f, next[key], key);
    if (!fab.ok) return fab;
    if (fab.face) next[key] = fab.face;
    for (const k of Object.keys(f)) {
      if (fab.face && (k === "fabric" || k === "colour")) continue;
      if (k === "fabric") continue;
      if (k === "colour") {
        if (!FACE_COLOURS.some((c) => c.id === f.colour)) return refuse(`faces.${key}.colour`, C.PAGE_REFUSE.colourOneOf(FACE_COLOURS.map((c) => c.id)));
        next[key].colour = f.colour;
      } else if (k === "print" && key === "side1") {
        if (!SIDE1_PRINTS.includes(f.print)) return refuse("faces.side1.print", C.PAGE_REFUSE.printOneOf(SIDE1_PRINTS));
        if (typeof next.side1.fabric === "string" && f.print !== "plain") return refuse("faces.side1.print", C.PAGE_REFUSE.fabricPlain(fabricById(next.side1.fabric).name));
        next.side1.print = f.print;
      } else if (k === "print") {
        if (f.print !== "plain") return refuse("faces.side2.print", C.PAGE_REFUSE.side2Plain);
      } else if (k === "finish" && design) {
        const allowed = key === "side2" ? SIDE2_FINISHES : FINISH_IDS;
        if (!allowed.includes(f.finish)) return refuse(`faces.${key}.finish`, C.PAGE_REFUSE.finishOneOf(key, allowed));
        next[key].finish = f.finish;
      } else {
        return refuse(`faces.${key}.${k}`, C.PAGE_REFUSE.notFaceField(k, key));
      }
    }
  }
  return { ok: true, faces: next };
}

/**
 * The bands for a body: one per garment group (standard.bandFor with the girths that group
 * touches), and the fit each module is drafted at. fit = {mode:'band', band: null (suggested)
 * or 'A'..'F'} | {mode:'measure'}.
 */
export function resolveBands(m, fit) {
  const groups = {};
  for (const [id, g] of Object.entries(GROUPS)) {
    const body = {};
    for (const k of g.girths) body[k] = m[k];
    const suggested = S.bandFor(body);
    // beyond band F no band fits; whether made to measure can be drafted is up to each piece
    // (a piece that can't is set aside and says why), so the note never promises it
    const largestBand = S.FIT_BANDS[S.FIT_BANDS.length - 1];
    const over = g.girths.filter((k) => isNum(m[k]) && m[k] > largestBand[k][1]);
    const beyond = over.length ? C.FIT.beyond(over, largestBand.id) : suggested.reason;
    const out = {
      label: g.label,
      girths: g.girths,
      suggestedBand: suggested.ok ? suggested.band : null,
      suggestionNote: suggested.ok ? suggested.note : beyond,
    };
    if (fit.mode === "measure") {
      const girths = S.madeToMeasureGirths(body);
      out.mode = "measure";
      out.draftedAtCm = Object.fromEntries(Object.entries(girths).map(([k, v]) => [k, round1(v)]));
      out.roomEachWayCm = S.ADJUST_RANGE_CM / 2;
    } else {
      const bandId = fit.band || (suggested.ok ? suggested.band : null);
      if (!bandId) {
        out.mode = "measure";
        out.draftedAtCm = Object.fromEntries(Object.entries(S.madeToMeasureGirths(body)).map(([k, v]) => [k, round1(v)]));
        out.roomEachWayCm = S.ADJUST_RANGE_CM / 2;
        out.note = C.FIT.soMeasure(beyond);
      } else {
        const band = S.FIT_BANDS.find((b) => b.id === bandId);
        const bf = S.bandFit(band, body);
        out.mode = "band";
        out.band = band.id;
        out.uk = band.uk;
        out.draftedAtCm = Object.fromEntries(g.girths.map((k) => [k, band[k][1]]));
        out.takeInCm = bf.takeInCm;
        out.roomToGrowCm = bf.roomToGrowCm;
        out.roomToShrinkCm = bf.roomToShrinkCm;
        const tight = g.girths.filter((k) => bf.takeInCm[k] < 0);
        const loose = g.girths.filter((k) => bf.takeInCm[k] > S.ADJUST_RANGE_CM);
        const largest = BAND_IDS[BAND_IDS.length - 1];
        if (tight.length) {
          const better = out.suggestedBand && out.suggestedBand !== band.id ? C.FIT.betterBand(out.suggestedBand) : C.FIT.measureFits;
          out.note = C.FIT.tight(band.id, tight, band.id === largest, better);
        } else if (loose.length) {
          const smaller = BAND_IDS.indexOf(band.id) > 0 && out.suggestedBand && out.suggestedBand !== band.id;
          out.note = C.FIT.loose(band.id, loose, band.id === BAND_IDS[0] ? C.FIT.looseSmallest(band.id) : smaller ? C.FIT.looseBetter(out.suggestedBand) : C.FIT.looseMeasure);
        }
        else if (!fit.band && suggested.note) out.note = suggested.note;
      }
    }
    groups[id] = out;
  }
  const moduleFit = (kind) => {
    const g = groups[GROUP_OF[kind]];
    return g.mode === "band" ? { mode: "band", band: g.band } : { mode: "measure" };
  };
  return { groups, moduleFit };
}

/**
 * Which modules the 3D body wears: one base per slot (the most recently added winning) and
 * one extension per join, zipped onto its own base. An extension whose base is not worn
 * (a skirt length while shorts are worn, or with no base at all) is listed, never drawn
 * hanging in the air.
 */
export function wornModules(modules) {
  const lastOf = (pred) => modules.findLastIndex(pred);
  const worn = new Set([lastOf((m) => SLOT_OF[m.kind] === "lower"), lastOf((m) => m.kind === "bodice")].filter((i) => i >= 0));
  for (const ext of ["skirt-length", "trouser-leg", "sleeve"]) {
    const base = BASE_OF[ext];
    const b = [...worn].find((i) => modules[i].kind === base);
    if (b === undefined) continue;
    const i = lastOf((m) => m.kind === ext);
    if (i >= 0) worn.add(i);
  }
  return [...worn].sort((a, b) => a - b);
}

/** Why module i is not on the 3D body: "needs-base" (its base is not in the outfit) or "kept" (to swap in). */
function notWornWhy(modules, i) {
  const base = BASE_OF[modules[i].kind];
  if (base && !modules.some((m) => m.kind === base)) return "needs-base";
  return "kept";
}

// The offcuts of a lay, kept across changes: the page asks again on every change, and the
// same pieces in the same lay leave the same offcuts (estimateFabric keeps its lays the same way).
const LEFTOVERS = new Map();
const leftoverStats = { hits: 0, misses: 0 };
function fingerprint(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return `${text.length}:${(h >>> 0).toString(36)}`;
}
function leftoversFor(drafts, est) {
  const key = fingerprint(JSON.stringify([est.foldedWidthCm, est.lengthCm, est.layout,
    drafts.map((d) => [d.kind, d.pieces.map((p) => [p.id, p.copies, p.onFold, p.cutLine])])]));
  if (LEFTOVERS.has(key)) { leftoverStats.hits += 1; return clone(LEFTOVERS.get(key)); }
  leftoverStats.misses += 1;
  const lo = layoutLeftovers({ drafts }, est);
  LEFTOVERS.set(key, clone(lo));
  if (LEFTOVERS.size > 32) LEFTOVERS.delete(LEFTOVERS.keys().next().value);
  return lo;
}

/** A cloth's ids at The Remnant Room, or null. */
const shopIds = (c) => (c && c.fabric && c.colour ? { fabric: c.fabric, colour: c.colour } : null);
/**
 * Fabric for the pieces the visitor makes, per face: pieces that share a cloth are laid out
 * together. Returns {ok, faces:[{side, name, print, colors, metres, lengthCm, widthCm, pieces, fabric, priceGBP}], ...}:
 * fabric is the face's cloth as The Remnant Room sells it (clothOfFace(i, side), or null), priceGBP
 * its price for those metres.
 * - A face in a Remnant Room fabric the visitor chose (the fabric form, {fabric, colour}) is laid at
 *   that fabric's own width (fabric-options.js widthCm: velvet and silk 112 cm, viscose 140 cm); any
 *   other face (the capsule's crepe colours, a studio colour or print) at the page's width (150 cm
 *   unless the visitor changes it, the capsule crepe's own width).
 * - A face The Remnant Room sells is bought in the shop's cuts (shopCutMetres): at least its
 *   smallest cut, in its cut step.
 */
function fabricFor(drafts, faceOf, makeIdx, widthCm, directional, clothOfFace = () => null) {
  if (!makeIdx.length) {
    return { ok: true, none: true, widthCm, directional, faces: [], side1Metres: 0, side2Metres: 0, totalMetres: 0, layouts: [], leftovers: null,
      notes: [C.FABRIC.none] };
  }
  const groups = [];
  for (const side of ["side1", "side2"]) {
    const bySpec = new Map();
    for (const i of makeIdx) {
      const f = faceOf(i)[side];
      const key = JSON.stringify(f);
      if (!bySpec.has(key)) bySpec.set(key, { side, face: f, idx: [] });
      bySpec.get(key).idx.push(i);
    }
    groups.push(...bySpec.values());
  }
  const cache = new Map();
  const faces = [];
  const layouts = [];
  const leftovers = [];
  const left = []; // the offcuts of each cloth, for the small things made from them (offcut-makes.js)
  for (const g of groups) {
    const dir = g.side === "side1" && directional;
    // a chosen Remnant Room fabric comes off the roll at its own width
    const shopFabric = g.face && typeof g.face.fabric === "string" ? fabricById(g.face.fabric) : null;
    const w = shopFabric ? shopFabric.widthCm : widthCm;
    const key = `${g.idx.join(",")}|${dir}|${w}`;
    let est = cache.get(key);
    let lo;
    if (!est) {
      est = estimateFabric({ drafts: g.idx.map((i) => drafts[i]) }, { fabricWidthCm: w, directional: dir });
      if (!est.ok) return shopFabric ? { ...est, reason: C.FABRIC.tooNarrowShop(est.reason, shopFabric.name, w) } : est;
      lo = leftoversFor(g.idx.map((i) => drafts[i]), est);
      cache.set(key, est);
      cache.set(`${key}|leftovers`, lo);
      layouts.push({ key, idx: g.idx, est, sides: [] });
    } else {
      lo = cache.get(`${key}|leftovers`);
    }
    // every face group is cut from its own cloth, so each one leaves its own offcuts,
    // even when two faces share a layout
    if (lo) {
      leftovers.push(lo);
      const of = JSON.stringify(g.face), same = left.find((c) => c.key === of), offcutsCm = lo.offcutsCm || [];
      const lay = { est, side: g.side, idx: [...g.idx], offcutsCm, offcutAt: lo.offcutAt || [], areaCm2: lo.areaCm2 }; // (one cloth can be laid out twice: a cloth inside and out)
      if (same) { same.offcutsCm = [...same.offcutsCm, ...offcutsCm]; same.of.push(...g.idx); same.lays.push(lay); } else left.push({ key: of, name: g.face.name, face: g.face, of: [...g.idx], side: g.side, offcutsCm, lays: [lay], shop: shopIds(clothOfFace(g.idx[0], g.side)) });
    }
    const layout = layouts.find((l) => l.key === key);
    layout.sides.push(g.side);
    const cloth = clothOfFace(g.idx[0], g.side);
    // a cloth The Remnant Room sells is bought in its cuts (never under its smallest cut)
    const metres = cloth ? shopCutMetres(est.recommendedMetres) : est.recommendedMetres;
    faces.push({
      side: g.side,
      name: g.face.name,
      print: g.face.print,
      colors: g.face.colors,
      fabric: cloth,
      priceGBP: cloth ? round2(metres * cloth.pricePerMetre) : null,
      metres,
      widthCm: w,
      lengthCm: Math.round(est.lengthCm),
      pieces: g.idx.map((i) => drafts[i].label),
      layout: layouts.indexOf(layout),
    });
  }
  const sum = (side) => round1(faces.filter((f) => f.side === side).reduce((s, f) => s + f.metres, 0));
  const idea = charityIdea(...leftovers);
  const best = leftovers.map((l) => l.largestRectCm).sort((a, b) => b[0] * b[1] - a[0] * a[1])[0] || [0, 0];
  const s1 = sum("side1"), s2 = sum("side2");
  const notes = [
    C.FABRIC.cutTwice,
  ];
  if (directional) notes.push(C.FABRIC.oneWay);
  return {
    ok: true, none: false, widthCm, directional, faces,
    side1Metres: s1, side2Metres: s2, totalMetres: round1(s1 + s2),
    layouts,
    left,
    leftovers: {
      areaCm2: leftovers.reduce((s, l) => s + l.areaCm2, 0),
      largestRectCm: best,
      offcutsCm: leftovers.flatMap((l) => l.offcutsCm || []).sort((x, y) => y[0] * y[1] - x[0] * x[1]).slice(0, 8),
      charityItem: idea.id,
      charityIdea: idea.text,
    },
    notes,
  };
}

/** The garments found this visit, from this tab's sessionStorage (an empty set where it can't be read). */
function readFound() {
  try {
    const raw = globalThis.sessionStorage && globalThis.sessionStorage.getItem(FOUND_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(list) ? list.filter((k) => typeof k === "string" && GARMENT_KEYS.has(k)) : []);
  } catch { return new Set(); }
}
/** Keep the garments found this visit in this tab (never required: blocked storage keeps them in memory). */
function writeFound(found) {
  try { if (globalThis.sessionStorage) globalThis.sessionStorage.setItem(FOUND_KEY, JSON.stringify([...found])); } catch { /* blocked: memory only */ }
}

/** The claim a drafted piece earns for one of its joins (js/join-facts.js), or null. */
function claimOf(d, join) {
  const f = d && d.joins ? joinSideFacts(d, join) : null;
  return f ? f.claim : null;
}

/** Hardware for a DIY kit: the fastenings of the pieces the visitor makes (js/join-facts.js, the tech pack's own list), then thread. */
function kitFor(drafts, makeIdx) {
  const items = fasteningsIn(makeIdx.map((i) => drafts[i])).map((f) => ({ item: C.KIT[f.what](f), why: `${f.draft.label}: ${C.KIT.where[f.what](f)}` }));
  if (makeIdx.length) {
    // interfacing only for what is being made: waistbands (tabs) and eyelet strips (lacing)
    const made = makeIdx.flatMap((i) => (drafts[i].adjusters || []).map((a) => a.id));
    const firm = [made.includes("waist-tabs") && C.KIT.waistband, made.includes("side-lacing") && C.KIT.eyeletStrips].filter(Boolean);
    items.push(firm.length
      ? { item: C.KIT.threadInterfacing, why: C.KIT.threadInterfacingWhy(firm) }
      : { item: C.KIT.thread, why: C.KIT.threadWhy });
  }
  return items;
}

/** "Skirt base and Skirt length (midi) are back in your outfit: they can be drafted in band F." */
function putBackNote(names, what, tight = false) {
  return C.OUTFIT_NOTES.putBack(names, what, tight);
}

/** The measured figures a scan marks "check" or "poor", in the studio's order. */
function scanFiguresToCheck(scan) {
  const fc = scan.figureConfidence || {};
  return MEASUREMENT_KEYS.filter((k) => scan.measured && isNum(scan.measured[k]) && (fc[k] === "check" || fc[k] === "poor"));
}

/** "a, b and c". */
function listAnd(xs) { return xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || ""; }

/**
 * The note for pieces a change took out of the outfit: one sentence per reason, naming every
 * piece it took out (the first sentence of each reason; the result keeps them in full).
 * lead opens it; by says what can bring them back.
 */
function setAsideNote(setAside, lead, by) {
  const byReason = new Map();
  for (const x of setAside) {
    const why = shortReason(x.reason);
    byReason.set(why, [...(byReason.get(why) || []), x.name]);
  }
  const many = setAside.length > 1;
  const out = [...byReason].map(([why, names]) => C.OUTFIT_NOTES.takenOut(names, why)).join(" ");
  // a piece beyond the standard would need a one-off: say plainly that the studio can't make one
  const oneOff = setAside.some((x) => /one-off/.test(x.reason)) ? C.OUTFIT_NOTES.oneOff : "";
  return C.OUTFIT_NOTES.setAside(lead, out, many, by, oneOff);
}

/**
 * Copy that offers made to measure for a piece that made to measure can't draft (band F, the
 * largest band, on a body beyond it, when the piece is beyond the standard's joins too) says
 * so instead, so the page never sends the visitor to a fit that will be refused.
 */
function withoutMadeToMeasure(text) {
  return String(text)
    .replace(/,? so made to measure (?:will fit|fits) better\./g, C.FIT.noMeasureSoBetter)
    .replace(/ — made to measure fits\./g, C.FIT.noMeasureFits)
    .replace(/ Made to measure would fit\./g, C.FIT.noMeasureWould);
}
const OFFERS_MEASURE = /made to measure (?:will fit|fits|would fit)/i;
/** A fit report with withoutMadeToMeasure applied to the pieces at the given indexes. */
function withoutMeasureFor(report, idx) {
  if (!idx || !idx.length) return report;
  return report.map((r, i) => (r && idx.includes(i) ? { ...r, message: withoutMadeToMeasure(r.message) } : r));
}

/** "Bodice: Your upper arm…" reads "Bodice: your upper arm…" (a piece's name, then its reason). */
function tidyReason(reason) {
  return String(reason).replace(/^([A-Z][^.:]{0,40}:\s+)([A-Z])(?=[a-z])/, (_, head, c) => head + c.toLowerCase());
}

/** The short form of a reason for a note: its first sentence, without "the largest … so far". */
function shortReason(reason) {
  const first = String(reason).replace(/^[A-Z][^.:]{0,40}:\s+/, "").match(/^.*?\.(?=\s+[A-Z]|$)/);
  return (first ? first[0] : String(reason)).replace(/, the largest [^.]*? so far\.$/, ".");
}

/** True when a band group the given kinds use is drafted smaller than the body (taken-in room below 0). */
function tightFor(groups, kinds) {
  return [...new Set(kinds.map((k) => GROUP_OF[k]))].some((g) => groups[g] && groups[g].mode === "band" && Object.values(groups[g].takeInCm || {}).some((v) => v < 0));
}

// ---------- presets and designed modules ----------

/** A face choice checked against the palette, merged onto a base; null when nothing valid is given. */
function facesOver(faces, base) {
  if (!isPlainObject(faces)) return null;
  const c = checkFaceChoice(faces, base, { design: true });
  return c.ok ? c.faces : null;
}

/** The palette's own version of a face choice: colours that are not in it fall back to the first ones. */
function paletteFaces(f) {
  const has = (id) => FACE_COLOURS.some((c) => c.id === id);
  const s1 = f && f.side1 ? f.side1 : {}, s2 = f && f.side2 ? f.side2 : {};
  return {
    side1: { print: SIDE1_PRINTS.includes(s1.print) ? s1.print : "plain", colour: has(s1.colour) ? s1.colour : FACE_COLOURS.find((c) => !c.light)?.id || FACE_COLOURS[0].id },
    side2: { colour: has(s2.colour) ? s2.colour : FACE_COLOURS[0].id },
  };
}

/**
 * The studio cloth a preset starts with: the preset's own faces, or STUDIO_FACES (one choice, or one
 * per preset id), or plain black reversing to oxblood.
 */
export function presetFaces(preset) {
  if (preset && isPlainObject(preset.faces) && preset.faces.side1) return paletteFaces(preset.faces);
  if (isPlainObject(STUDIO_FACES) && STUDIO_FACES.side1) return paletteFaces(STUDIO_FACES);
  if (preset && isPlainObject(STUDIO_FACES) && isPlainObject(STUDIO_FACES[preset.id])) return paletteFaces(STUDIO_FACES[preset.id]);
  if (isPlainObject(STUDIO_FACES) && isPlainObject(STUDIO_FACES.fallback)) return paletteFaces(STUDIO_FACES.fallback);
  return paletteFaces(FALLBACK_FACES);
}

/** True for a preset that carries a design (a cut, faces or drape on any module) rather than Standard options only. */
export function isDesignedPreset(preset) {
  return !!preset && !preset.legacy && Array.isArray(preset.modules) && preset.modules.some((m) => isPlainObject(m.cut) || isPlainObject(m.faces) || typeof m.drape === "string");
}

/**
 * A module made from a design piece: the cut, the drape, the Standard options it drafts on, its own
 * faces (with the piece's Remnant Room cloth, when the look keeps one for it: withShopCloth).
 */
function moduleFromPiece(p, i, lookId, baseFaces, cloth = null) {
  const kind = p.kind;
  const cut = isPlainObject(p.cut) ? clone(p.cut) : {};
  return withIdentity({
    kind,
    options: { ...MODULES[kind].defaults, ...deriveOptions(kind, cut) },
    cut,
    drape: DRAPES.includes(p.drape) ? p.drape : "medium",
    faces: withShopCloth(facesOver(p.faces, baseFaces), cloth),
    look: lookId,
    piece: i,
    ...(p.reversible === false ? { reversible: false } : {}),
  });
}

/**
 * A module with its identity (PLAN §5.1): a uid that stays with the piece through every assembly
 * action and restyle, which face is out (faceOut) and whether it has a second face (reversible:
 * false only for a one-faced piece). Pieces are reversible unless they say otherwise.
 */
function withIdentity(m) {
  if (!m) return m;
  const reversible = m.reversible !== false;
  const faceOut = reversible && m.faceOut === "side2" ? "side2" : "side1";
  if (typeof m.uid === "string" && m.uid && m.faceOut === faceOut && m.reversible === reversible) return m;
  return { ...m, uid: typeof m.uid === "string" && /^[\w-]{1,48}$/.test(m.uid) ? m.uid : newLookId("pc"), faceOut, reversible };
}

/** Modules for a look's pieces, each in the Remnant Room cloth the look keeps for it (look.cloth). */
function modulesForLook(look, baseFaces) {
  return named(look, plainModules(look, baseFaces));
}
/** A design named as a garment ("Lantern sleeves", "Evening dress"): its pieces are named by their cut, as a maker's are. */
function named(look, modules) {
  if (!/\b(?:sleeves|top|skirt|trousers|shorts|dress|jumpsuit|playsuit|outfit)$/i.test(look.name || "")) return modules || [];
  for (const m of modules || []) {
    const length = modules.find((x) => x.kind === { "skirt-base": "skirt-length", "shorts-base": "trouser-leg" }[m.kind]);
    const zipped = m.kind === "skirt-length" || m.kind === "trouser-leg";
    if (!m.name) m.name = titleOf(length ? length.kind : m.kind, (length || m).cut) + (length ? " · base" : zipped ? " · extension" : "");
  }
  return modules || [];
}
function plainModules(look, baseFaces) {
  const cloth = Array.isArray(look.cloth) && look.cloth.length === look.pieces.length ? look.cloth : [];
  return look.pieces.map((p, i) => moduleFromPiece(p, i, look.id, baseFaces, cloth[i] || null));
}

/** What a saved kept piece says it was cut with (setBeside), checked again; {} when it says nothing or it does not pass. */
function checkCutWith(x) {
  const w = x.cutWith, half = { "skirt-base": "skirt-length", "shorts-base": "trouser-leg" }[x.kind];
  if (!isPlainObject(w) || typeof w.look !== "string" || !/^[\w-]{1,40}$/.test(w.look)) return {};
  if (w.cut == null || !half) return { cutWith: { look: w.look } };
  const v = validateCut(half, w.cut); return v.ok ? { cutWith: { look: w.look, cut: v.cut, drape: DRAPES.includes(w.drape) ? w.drape : "medium" } } : {};
}
/** The visitor's own sleeveless top, cut again so sleeves zip on: {module, armlets}; null for anyone else's piece. */
function recutForSleeves(m) {
  if (!m || m.kind !== "bodice" || !/^pc-/.test(m.uid || "") || !m.cut || !bareShoulders(m.cut)) return null;
  const { cut, armlets } = readyForSleeves(m.cut);
  return { module: { ...m, cut, options: { ...MODULES.bodice.defaults, ...deriveOptions("bodice", cut) } }, armlets };
}
/** The index of a top that has sleeves over it and nothing for them to zip to, or -1. */
function bareUnderSleeves(modules, derived) {
  if (!modules.some((m) => m.kind === "sleeve")) return -1;
  return modules.findIndex((m, i) => { const d = m.kind === "bodice" ? derived.drafts[i] : null; return !!d && !(d.joins || []).some((j) => j.side === "provides" && j.join === "sleeve" && joinCount(d, j) > 0); });
}

/** A legacy module (Standard options only). */
function legacyModule(m) {
  return withIdentity({ kind: m.kind, options: { ...MODULES[m.kind].defaults, ...(m.options || {}) }, faces: null });
}

/**
 * What a preset puts on the page: {modules, look, faces}. A preset with a design is checked by the
 * design spec (validatePreset) and becomes a look; a legacy preset keeps its Standard options.
 */
export function presetState(preset, baseFaces = presetFaces(preset)) {
  if (!isDesignedPreset(preset)) return { ok: true, modules: preset.modules.map(legacyModule), look: null, faces: baseFaces };
  const v = validatePreset(preset);
  if (!v.ok) return refuse(v.field || "preset", C.PAGE.presetFails(preset.id, v.reason));
  const look = lookFromPreset(preset, v.pieces);
  return { ok: true, modules: modulesForLook(look, baseFaces), look, faces: baseFaces };
}

/**
 * Keep start_design's result at or under max characters (critique 19; review: the notes that matter must
 * survive photos). Undroppable: the method with its digests, the vocabulary, the rules, the brief and taste
 * notes, the mode's own note (edit-scope, alternatives) and, with 2 or more photos, combine. In order: the
 * decoration words and the example design go, the other keyword notes go (lowest priority first), the photo data is shortened to 1,500 characters, the
 * selected look's descriptions go, an edit's vocabulary is cut to its look's kinds, the photo data is
 * shortened to 1,200 and then 600 characters, and only
 * then the taste note, then the brief note. The mode note and combine are never dropped.
 */
function fitStartDesign(result, max, { refsCount = 0 } = {}) {
  const len = () => JSON.stringify(result).length;
  const notes = result.guide.notes;
  const keep = [...ALWAYS_NOTES, { edit: "edit-scope", options: "alternatives" }[result.mode], refsCount >= 2 ? "combine" : null].filter(Boolean);
  const dropNote = (kept) => {
    const i = notes.map((n) => n.id).findLastIndex((id) => !kept.includes(id));
    if (i < 0) return false;
    notes.splice(i, 1);
    return true;
  };
  const shrinkPhotos = (floor) => {
    const pd = result.photoData;
    if (!pd || !pd.images || !pd.images.length) return;
    const others = len() - JSON.stringify(pd).length;
    const captions = [];
    const roles = [];
    for (const im of pd.images) { captions[im.n - 1] = im.caption || ""; roles[im.n - 1] = im.role || ""; }
    result.photoData = sanitisePhotoData(pd, { captions, roles, max: Math.max(floor, max - others) });
  };
  // the decoration words wait when nobody asked for any (a refused decor says them too)
  if (len() > max && !notes.some((n) => n.id === "decoration")) delete result.guide.decor;
  if (len() > max) delete result.guide.example;
  while (len() > max && dropNote(keep)) { /* keyword notes first */ }
  if (len() > max) shrinkPhotos(1500);
  if (len() > max && result.selected) for (const p of result.selected.pieces) delete p.describe;
  // an edit needs the vocabulary of its look's kinds only (a lone sleeve or bodice is added to it by the rules)
  if (len() > max && result.selected && Array.isArray(result.selected.pieces)) {
    result.guide.vocab = vocabText([...new Set([...result.selected.pieces.map((p) => p.kind), "bodice", "sleeve"])]);
  }
  if (len() > max) shrinkPhotos(1200);
  // the selected look's brief is merged with the edit's on the page (mergeBrief): its concept and
  // silhouette are enough for the agent
  if (len() > max && result.selected && result.selected.brief) {
    const { concept, silhouette } = result.selected.brief;
    result.selected.brief = { concept, silhouette, merged: C.PAGE.mergedBrief };
  }
  if (len() > max) shrinkPhotos(600);
  for (const id of ["taste", "brief"]) {
    if (len() <= max) break;
    const i = notes.findIndex((n) => n.id === id);
    if (i >= 0) notes.splice(i, 1);
  }
  return result;
}

/** A saved description of a figure, checked like a new one (snapshot().body), or null. */
function restoredBody(x) {
  const b = cleanBody(x);
  if (!b) return null;
  const numbers = (o, keys) => Object.fromEntries(keys.filter((k) => isPlainObject(o) && isNum(o[k])).map((k) => [k, o[k]]));
  const base = numbers(x.base, [...GIRTHS, "height"]);
  return {
    ...b, measured: numbers(x.measured, MEASUREMENT_KEYS),
    base: Object.keys(base).length === 4 ? base : { bust: STARTER_MEASUREMENTS.bust, waist: STARTER_MEASUREMENTS.waist, hip: STARTER_MEASUREMENTS.hip, height: STARTER_MEASUREMENTS.height },
    guessed: (Array.isArray(x.guessed) ? x.guessed : []).filter((k) => k === "upperArm" || k === "thigh"),
  };
}

/** Each piece as a snapshot keeps it, worked out once: a piece is never changed in place, only replaced. */
const SAVED_AS = new WeakMap();

/** The studio: measurements -> fit -> outfit -> drafts, 3D, patterns and fabric. */
export class StudioPage {
  /**
   * opts.presets: the ready-made looks (config.js PRESETS; the first opens the page).
   * opts.references: a ReferenceStore (tests pass one with their own storage).
   */
  constructor(opts = {}) {
    this.version = 0;
    this.presets = Array.isArray(opts.presets) && opts.presets.length ? opts.presets : PRESETS;
    this.measurements = { ...STARTER_MEASUREMENTS };
    this.measurementSource = "starter";
    // the figure in the visitor's own words (body-types.js): {uk, said, shape, traits, base, measured, guessed},
    // and what those words say of the mannequin beside its measurements ({underbust, seat, tummy, shoulders})
    this.body = null;
    this.figure = {};
    this.fit = { mode: "band", band: null };
    // the design work: looks (history, newest last), the look on the stage, the last options set
    this.looks = [];
    this.lookId = null;
    this.optionsSet = null;
    this.designIntent = "create";
    // tries at the new design being made now that were refused, and the words it is for (makeDesign)
    this.designTry = { refused: 0, request: "" };
    this.selection = null;
    this.references = opts.references || new ReferenceStore();
    // assembly (PLAN §5.1): the shelf of pieces off the figure, where saved looks are kept, and the
    // prepared example; and every change to the outfit or the size, back (Undo) and forward (Redo)
    this.available = [];
    this.assemblyUndo = [];
    this.assemblyRedo = [];
    this.makes = []; // the small things the visitor said yes to, made from the look's offcuts: [{id, key, cloth}]
    this.savedStores = Array.isArray(opts.savedStores) ? opts.savedStores : savedStores();
    this.reversedUids = new Set();
    // the capsule garments made this visit (garmentKey of the worn pieces), read from this tab's
    // sessionStorage where it can be (page.counter); a node page keeps them in memory only
    this.found = readFound();
    this.savedOpen = null; // the saved look last opened from History: {name, sig} (the status line names it)
    this.assemblyMotion = null; // the last attach / remove / swap, for the stage's slide (K8)
    this.renderingOf = null; // (uid, kind) -> "prepared" | "simplified" | ...: the stage tells the page how a piece is drawn
    this.sample = { active: false, id: null, brief: SAMPLE_BRIEF, isEdited: (text) => briefEdited(text, SAMPLE_BRIEF) };
    this.visionClient = undefined; // undefined: references.js finds the page's own AI client
    this.patternEngine = null; // created on the first engine pattern request
    this.engineConfirm = null; // the view's consent dialog ({megabytes, saveData, text}) -> Promise<boolean>
    this.engineProgress = null;
    this.enginePattern = null; // the last engine run's files, for the view's downloads
    const start = this.openingState();
    this.modules = start.modules;
    this.faces = start.faces;
    if (start.look) { this.looks = [start.look]; this.lookId = start.look.id; }
    this.fabric = { widthCm: DEFAULT_FABRIC_WIDTH, directional: false };
    this.preview = { motion: reduceMotion() ? "still" : "sway", face: "side1", bodyChangeCm: 0, autoRotate: false, outline: false, lookbook: false, shot: "front" };
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null; // the latest measured scan, held for the visitor to review
    this.scanBody = null; // the scan the visitor chose to use: {id, mesh, waistY, hipY, measured}
    this.scanBodyCount = 0;
    this.useScanBody = false;
    // pieces a measurement change took out of the outfit (they could not be drafted for that
    // body): each is tried again, and put back, when the measurements change again
    this.setAside = [];
    this.derived = null;
    this.previewController = null;
    this.listeners = new Set();
    const first = this.compute({});
    if (first.ok) this.derived = first.derived;
    // what is on the figure when the page opens counts as found ("1 of 47" beside Tee + mini, after
    // a reload or in a new tab, never "0 of 47")
    if (this.isCapsuleOutfit()) this.noteFound();
  }

  /**
   * How the page opens: the first ready-made look (config.js PRESETS[0]), through the same path as
   * usePreset. When that look is a capsule look worn first face out (Tee + mini), its pieces keep
   * their capsule identity (uid, pieceId, origin), so a bare #create draws them on the capsule path
   * and names them as the capsule does; the prepared example itself starts only when asked for.
   */
  openingState() {
    const preset = this.presets[0];
    const r = presetState(preset);
    const look = r.ok ? lookById(preset.id) : null;
    if (look && look.wear.length === r.modules.length && look.wear.every((w) => (w.face || "side1") === "side1" && pieceByUid(w.uid))) {
      r.modules = r.modules.map((m, i) => withIdentity({ ...m, uid: look.wear[i].uid, name: pieceByUid(look.wear[i].uid).name, pieceId: look.wear[i].uid, origin: "capsule", faceOut: "side1" }));
    }
    if (r.ok) return r;
    // a first preset that fails the design rules must never leave the page empty: its kinds, plain
    console.error(r.reason);
    return { ok: true, modules: preset.modules.map((m) => legacyModule({ kind: m.kind, options: deriveOptions(m.kind, m.cut || {}) })), look: null, faces: presetFaces(preset) };
  }

  /** "Bodice (crop (top), funnel (neck), …)" for a designed module; moduleName for the others. */
  nameOf(m) {
    if (typeof m.name === "string" && m.name) return m.name;
    if (!m.cut) return moduleName(m.kind, m.options);
    const label = MODULES[m.kind].label;
    const d = describeCut(m.kind, m.cut);
    return d && d.toLowerCase() !== label.toLowerCase() && d.toLowerCase() !== m.kind.replace("-", " ") ? `${label} (${d})` : label;
  }

  // ---------- computing ----------

  /** Faces of module i as {side1, side2} specs: the piece's own cloth, or the studio's. */
  facesOf(modules, faces, i) {
    const m = modules[i];
    const choice = m.faces || faces;
    return { side1: faceSpec(choice.side1, "side1"), side2: faceSpec(choice.side2, "side2") };
  }

  /**
   * Draft everything for a candidate state. Changes nothing. Returns {ok:true, derived} or
   * a refusal with the field to fix.
   */
  compute(change) {
    const measurements = change.measurements || this.measurements;
    const fit = change.fit || this.fit;
    const modules = change.modules || this.modules;
    const faces = change.faces || this.faces;
    const fabric = change.fabric || this.fabric;
    const bodyChangeCm = change.bodyChangeCm ?? this.preview.bodyChangeCm;
    const { groups, moduleFit } = resolveBands(measurements, fit);
    const derived = { groups, outfit: null, drafts: [], fitReport: [], fabric: null, kit: [], worn: [] };
    if (modules.length) {
      const outfit = draftOutfit(modules.map((m) => ({ kind: m.kind, options: m.options, fit: moduleFit(m.kind), detachable:isFittingTop(m) || m.kind==="sleeve", ...(m.cut ? { cut: m.cut, drape: m.drape } : {}) })),
        // fabric: false: the page works out each face's cloth itself (fabricFor), for the pieces
        // the visitor makes, so draftOutfit's own whole-outfit lay is not worked out as well
        { measurements, fit: moduleFit(modules[0].kind), fabricWidthCm: fabric.widthCm, fabric: false });
      if (!outfit.ok) {
        const field = outfit.field && REQUIRED_MEASUREMENTS.concat(OPTIONAL_MEASUREMENTS).includes(outfit.field) ? outfit.field : outfit.field || "modules";
        return { ok: false, reason: tidyReason(outfit.reason), field, module: outfit.module };
      }
      derived.outfit = outfit;
      derived.drafts = outfit.drafts;
      derived.worn = wornModules(modules);
      const makeIdx = modules.map((m, i) => i);
      const faceOf = (i) => this.facesOf(modules, faces, i);
      const clothOfFace = (i, side) => clothOf((modules[i].faces || faces)[side], side);
      // Cloth too narrow for a piece is a problem with the cloth, not with the body or the
      // outfit: it is reported in the fabric state (setFabric refuses such a width outright).
      const fab = fabricFor(outfit.drafts, faceOf, makeIdx, fabric.widthCm, fabric.directional, clothOfFace);
      derived.fabric = fab.ok ? fab : {
        ok: false, problem: fab.reason, field: fab.field || "fabricWidthCm", none: false, widthCm: fabric.widthCm, directional: fabric.directional,
        faces: [], side1Metres: null, side2Metres: null, totalMetres: null, layouts: [], leftovers: null, notes: [],
      };
      derived.kit = kitFor(outfit.drafts, makeIdx);
      derived.makeIdx = makeIdx;
      derived.fitReport = this.fitReportFor(outfit.drafts, measurements, bodyChangeCm);
      derived.noMeasure = this.noMadeToMeasure(modules, outfit.drafts, derived.fitReport, groups, measurements);
      derived.fitReport = withoutMeasureFor(derived.fitReport, derived.noMeasure);
    }
    return { ok: true, derived };
  }

  /**
   * Indexes of pieces drafted in the largest band whose copy offers made to measure, when
   * made to measure can't draft them for this body either (such as a hip beyond band F).
   */
  noMadeToMeasure(modules, drafts, report, groups, measurements) {
    const largest = BAND_IDS[BAND_IDS.length - 1];
    return modules.map((m, i) => i).filter((i) => {
      const g = groups[GROUP_OF[modules[i].kind]];
      if (!g || g.mode !== "band" || g.band !== largest) return false;
      const said = [report[i] ? report[i].message : "", ...((drafts[i] && drafts[i].warnings) || [])].join(" ");
      if (!OFFERS_MEASURE.test(said)) return false;
      const m = modules[i];
      const alt = draftOutfit([{ kind: m.kind, options: m.options, fit: { mode: "measure" }, ...(m.cut ? { cut: m.cut, drape: m.drape } : {}) }], { measurements, fit: { mode: "measure" }, fabric: false });
      return !alt.ok;
    });
  }

  /** Plain-English fit per module, on the same body the 3D preview shows (the mannequin
   *  made from these measurements, changed by deltaCm), so page, agent and 3D agree. */
  fitReportFor(drafts, measurements, deltaCm) {
    const full = S.completeMeasurements(measurements).measurements;
    const base = { ...full, heightCm: full.height, ...this.figure };
    let prof = mannequinProfile(base);
    if (deltaCm) {
      const g = changedGirths(prof.params, deltaCm);
      prof = mannequinProfile({ ...base, ...(base.underbust ? { underbust: base.underbust * (g.bust / full.bust) } : {}), bust: g.bust, waist: g.waist, hip: g.hip, upperArm: g.upperArm, thigh: g.thigh });
    }
    return outfitFitReport(drafts, bodyGirths(prof, deltaCm), { profile: prof });
  }

  /** Commit a computed change. */
  commit(change, derived) {
    if (Array.isArray(change.modules)) change.modules = change.modules.map(withIdentity);
    if (Array.isArray(change.available)) change.available = change.available.map(withIdentity);
    if (change.modules && !change.modules.length && this.makes.length && !("makes" in change)) change.makes = []; // (no cloth cut, no offcuts)
    // every change the visitor sees on the mannequin is a step Undo goes back over, whoever made it; a new
    // one ends what Redo could bring back
    if (!("assemblyUndo" in change)) { const op = this.changes(change); if (op) change.assemblyUndo = this.undoWith(op); }
    if ("assemblyUndo" in change && change.assemblyUndo !== this.assemblyUndo && !("assemblyRedo" in change)) change.assemblyRedo = [];
    for (const [k, v] of Object.entries(change)) {
      if (k === "bodyChangeCm") continue;
      this[k] = v;
    }
    this.derived = derived;
    // the capsule draw path (method A's capsule cut, garment-mesh.js setProofCut): on while every
    // piece on the figure is a capsule piece; a visitor's own design keeps the standard draw path
    if (Array.isArray(change.modules)) {
      const capsule = this.isCapsuleOutfit();
      // Keep the bodice and skirt on the same cut when only the sleeve head
      // changes. The extra pair does not count towards the original 47 looks.
      setProofCut(capsule || (this.modules.some(isMini) && this.isCapsuleOutfit(this.modules.filter(m=>!isMini(m)))));
      if (capsule) this.noteFound();
    }
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  /** True when every piece on the figure is a capsule piece (the capsule draw path, the garment's name and the counter). */
  isCapsuleOutfit(modules = this.modules) {
    return modules.length > 0 && modules.every((m) => m.origin === "capsule" && !!pieceByUid(m.pieceId || m.uid));
  }

  /** The worn capsule set counts as found when it is one of the 47 garments. */
  noteFound() {
    const key = garmentKey(this.modules.map((m) => m.pieceId || m.uid));
    if (!GARMENT_KEYS.has(key) || this.found.has(key)) return;
    this.found.add(key);
    writeFound(this.found);
  }

  /**
   * The counter above the figure (K9): {worn, found, pieces: 12, garments: 47}: how many capsule
   * pieces are on the figure, and how many distinct garments were made this visit.
   */
  counter() {
    const worn = this.modules.filter((m) => m.origin === "capsule" && pieceByUid(m.pieceId || m.uid)).length;
    return { worn, found: this.found.size, pieces: CAPSULE_PIECES.length, garments: CAPSULE_GARMENTS.length };
  }

  /**
   * What is on the figure, by name. Without a marketplace design: the capsule garment's name, else the look's.
   * With one, everything worn is named: the visitor's own design first (by its look's name while its top and its
   * lower part are both on), then the marketplace designs, then the studio's own pieces.
   */
  outfitName() {
    const bought = this.modules.filter((m) => m.uid?.startsWith("mk-")), look = this.getState().look?.name;
    if (!bought.length) return this.garmentLabel().label || look || "";
    const names = (list) => list.map((m) => this.nameOf(m).split(" · ")[0]);
    const rest = this.modules.filter((m) => !bought.includes(m)), own = rest.filter((m) => m.origin !== "capsule");
    const whole = look && own.some((m) => m.kind === "bodice") && own.some((m) => GROUP_OF[m.kind] !== GROUP_OF.bodice);
    return [...new Set([...(whole ? [look] : names(own)), ...names(bought), ...names(rest.filter((m) => m.origin === "capsule"))])].join(" + ");
  }

  /**
   * The garment's name as worn (copy.js lookName, BUILD-CAPSULE §1.5): {label, cell, matched}, or
   * label null when something on the figure is not a capsule piece. Each piece counts with the colour
   * its out face has now, so a colour edit that makes every face Ink names the one-piece garment.
   */
  garmentLabel() {
    if (this.modules.some(isMini)) {
      const lower = this.modules.filter(m=>GROUP_OF[m.kind]!==GROUP_OF.bodice);
      const name = garmentName(lower).label;
      return { label: "Mini sleeves" + (name ? " + "+name.toLowerCase() : ""), cell:{top:null,lower:null}, matched:false };
    }
    if (!this.isCapsuleOutfit()) return { label: this.modules.length ? null : "", cell: { top: null, lower: null }, matched: false };
    const result = C.lookName(this.modules.map((m) => {
      const face = m.faceOut === "side2" ? "side2" : "side1";
      const colour = m.faces && m.faces[face] && typeof m.faces[face].colour === "string" ? m.faces[face].colour : null;
      return { uid: m.pieceId || m.uid, face, colour };
    }));
    return this.modules.some(isFittingTop) && !this.modules.some(m=>m.kind==="sleeve") ?
      {...result,label:result.label?.replace(/^Tee/,"Sleeveless top")} : result;
  }

  try(change) {
    const r = this.compute(change);
    if (!r.ok) return r;
    return this.commit(change, r.derived);
  }

  // ---------- reading ----------

  /** Plain-JSON copy of everything the page shows, for the assistant and the view. */
  getState() {
    const d = this.derived || { groups: {}, drafts: [], fitReport: [], fabric: null, kit: [], worn: [] };
    const outfit = d.outfit;
    // the bands of the groups the outfit uses (an empty outfit: every group, as the fit card shows)
    const usedGroups = new Set(this.modules.map((m) => GROUP_OF[m.kind]));
    const bandIds = [...new Set(Object.entries(d.groups).filter(([g]) => usedGroups.has(g) || !usedGroups.size).map(([, g]) => g.band || C.PAGE.madeToMeasure))];
    return clone({
      version: this.version,
      measurements: this.measurements,
      measurementSource: this.measurementSource,
      ...(this.body ? { figure: { said: sayBody(this.body), uk: this.body.uk, shape: this.body.shape, traits: this.body.traits.map((x) => x.id), estimated: this.measurementSource === "described" } } : {}),
      fit: {
        mode: this.fit.mode,
        chosenBand: this.fit.band,
        followsMeasurements: this.fit.mode === "band" && !this.fit.band,
        band: this.fit.mode === "measure" ? C.PAGE.madeToMeasure : bandIds.length === 1 ? bandIds[0] : bandIds.join(C.PAGE.and),
        groups: this.groupsState(d.groups),
        adjustRangeCm: S.ADJUST_RANGE_CM,
      },
      outfit: {
        modules: this.modules.map((m, i) => this.moduleState(m, i)),
        joinChecks: outfit ? outfit.joinChecks.map((j) => ({ join: j.join, pieces: [j.a, j.b], ok: j.ok, says: j.reason })) : [],
        missing: outfit ? outfit.missing : [],
        notes: outfit ? outfit.notes : [],
        shownIn3D: d.worn,
        notShownIn3D: this.modules.map((m, i) => i).filter((i) => !d.worn.includes(i)),
        setAside: this.setAside.map((x) => ({ name: x.name, kind: x.module.kind, reason: x.reason })),
        empty: !this.modules.length,
      },
      assembly: {
        pieces: this.piecesInLook(),
        available: this.availableRows(),
        canUndo: this.assemblyUndo.length > 0,
        canRedo: this.assemblyRedo.length > 0,
        saved: this.savedLooks().map((x) => ({ id: x.id, name: x.name, savedAt: x.savedAt })),
        sample: { active: this.sample.active, id: this.sample.id },
        status: this.status(),
        garment: this.garmentLabel(),
        counter: this.counter(),
      },
      faces: { studioCloth: { side1: faceSpec(this.faces.side1, "side1").name, side2: faceSpec(this.faces.side2, "side2").name, choice: this.faces } },
      fabric: this.fabricState(d.fabric),
      diyKit: d.kit,
      preview: { ...this.preview, bodySource: this.useScanBody && this.scanBody ? C.PAGE.bodyScan : C.PAGE.bodyMannequin },
      scan: {
        status: this.scan.status,
        confidence: this.scan.confidence,
        notes: this.scan.notes,
        measured: this.scan.measured,
        // figures the scan marks to check even when the main figures look good (such as the thigh)
        figuresToCheck: this.scan.status === "measured" ? scanFiguresToCheck(this.scan) : [],
        ...(this.scan.lastFailed ? { lastScanFailed: this.scan.lastFailed } : {}),
        previewUsesScan: this.useScanBody && !!this.scanBody,
      },
      options: {
        modules: Object.fromEntries(KINDS.map((k) => [k, { label: MODULES[k].label, role: MODULES[k].role, options: MODULES[k].options }])),
        bands: S.FIT_BANDS.map((b) => ({ band: b.id, uk: b.uk, bust: b.bust, waist: b.waist, hip: b.hip })),
        faceColours: FACE_COLOURS.map((c) => c.id),
        side1Prints: SIDE1_PRINTS,
        printNames: { ...PRINT_NAMES, plain: "Plain" },
        fabricWidthsCm: FABRIC_WIDTHS,
        motions: MOTIONS,
        bodyChangeCm: BODY_CHANGE_CM,
        presets: this.presets.map((p) => ({ id: p.id, label: p.label, ...(p.name ? { name: p.name } : {}), ...(p.legacy ? { legacy: true } : {}) })),
        // how many looks the last "Options" set holds (designOptions has their directions)
        count: this.optionsSet ? this.optionsSet.looks.length : 0,
      },
      look: this.lookState(),
      designOptions: this.optionsSet ? { setId: this.optionsSet.setId, count: this.optionsSet.looks.length, looks: this.optionsSet.looks.map((L) => ({ n: L.n, name: L.name, direction: L.direction })) } : { count: 0 },
      looks: this.looks.map((l) => ({ id: l.id, name: l.name, mode: l.mode, scope: l.scope, parent: l.parent })),
      references: this.references.state(),
      designIntent: this.designIntent,
      selection: this.selectionState(),
      pageFacts: this.pageFacts(),
    });
  }

  /**
   * The look on the stage, read back from the outfit's modules: {look, outfitIndex} or null. With
   * no designed look (a legacy preset, or pieces added by hand), the outfit's studio pieces stand
   * for it (id null), so "Edit this look" works on any outfit.
   */
  currentLook() {
    // a stored look none of whose pieces is on the figure any more (all removed) no longer stands for the outfit
    const found = this.lookId ? this.looks.find((l) => l.id === this.lookId) : null;
    const stored = found && this.modules.some((m) => m.look === found.id) ? found : null;
    const pick = this.modules.map((m, i) => ({ m, i })).filter(({ m }) => (stored ? m.look === stored.id : true));
    if (!pick.length) return null;
    const pieces = pick.map(({ m }) => ({
      kind: m.kind,
      cut: m.cut ? clone(m.cut) : cutFromOptions(m.kind, m.options),
      faces: designFaces(m.faces || this.faces),
      ...(m.cut ? { drape: m.drape || "medium" } : {}),
    }));
    const meta = stored || { id: null, name: C.PAGE.thisOutfit, mode: "preset", scope: "new", parent: null, brief: { concept: "", silhouette: "" }, note: "", lookbook: { detail: "auto", movement: "auto" } };
    // the pieces' Remnant Room fabrics as they are now, beside the palette faces the design spec reads
    const look = makeLook({ ...meta, pieces, cloth: lookClothOf(pick.map(({ m }) => m), this.faces) });
    if (!stored) look.id = null;
    // a capsule outfit is named by what is worn ("Long-sleeve midi dress", BUILD-CAPSULE §1.5),
    // whatever it opened as (set after makeLook, which shortens a stored name to 24 characters)
    const live = this.garmentLabel().label;
    if (live) look.name = live;
    return { look, outfitIndex: pick.map(({ i }) => i) };
  }

  /** getState's look: {id, name, mode, scope, brief (a summary of 300 characters or less, with Fashionpedia terms), note, terms, signature, pattern}. */
  lookState() {
    const cur = this.currentLook();
    if (!cur || !cur.look.id) return null;
    const { look } = cur;
    const drafts = this.derived ? cur.outfitIndex.map((i) => this.derived.drafts[i]).filter(Boolean) : [];
    return {
      id: look.id, name: look.name, mode: look.mode, scope: look.scope, parent: look.parent,
      brief: lookSummary(look), note: look.note, terms: look.terms, signature: look.signature,
      pieces: cur.outfitIndex,
      pattern: drafts.length ? lookPattern(drafts, { measured: this.hasMeasured() }).text : null,
    };
  }

  /** The selection, with what it points at. */
  selectionState() {
    const sel = this.selection;
    if (!sel) return null;
    const out = { lookId: sel.lookId || null, pieceIndex: Number.isInteger(sel.pieceIndex) ? sel.pieceIndex : null };
    if (out.pieceIndex !== null && this.modules[out.pieceIndex]) {
      const m = this.modules[out.pieceIndex];
      out.kind = m.kind;
      out.name = this.nameOf(m);
      const cur = this.currentLook();
      const j = cur ? cur.outfitIndex.indexOf(out.pieceIndex) : -1;
      if (j >= 0) out.piece = j;
    }
    return out;
  }

  /**
   * The fit of each garment group. A group whose pieces were all set aside drafts nothing,
   * so its note says so rather than how its pieces are drafted (draftsNothing: true).
   */
  groupsState(groups) {
    const out = clone(groups);
    for (const [id, g] of Object.entries(out)) {
      const aside = this.setAside.filter((x) => GROUP_OF[x.module.kind] === id).map((x) => x.name);
      if (!aside.length || this.modules.some((m) => GROUP_OF[m.kind] === id)) continue;
      g.draftsNothing = true;
      // a body beyond band F: say why no band fits, not "so these pieces are drafted made to measure"
      const why = g.mode === "measure" && this.fit.mode === "band" ? g.suggestionNote : g.note;
      g.note = C.FIT.setAsideGroup(why, aside);
    }
    return out;
  }

  moduleState(m, i) {
    const d = this.derived && this.derived.drafts[i];
    const fit = this.derived && this.derived.fitReport[i];
    const faces = this.facesOf(this.modules, this.faces, i);
    return {
      index: i,
      uid: m.uid,
      kind: m.kind,
      name: this.nameOf(m),
      options: isMini(m) ? {length:"mini",shape:"straight"} : m.options,
      faceOut: m.faceOut || "side1",
      reversible: m.reversible !== false,
      design: m.cut ? {
        look: m.look || null,
        describe: describeCut(m.kind, m.cut),
        drape: m.drape || "medium",
        cut: m.cut,
        pattern: d ? d.patternStatus || "drafted" : null,
        concept: d && Array.isArray(d.conceptFeatures) ? d.conceptFeatures.filter((f) => f.status === "C").map((f) => f.label) : [],
      } : null,
      madeBy: C.PAGE.madeByYou,
      faces: { side1: faces.side1.name, side2: faces.side2.name, ownCloth: !!m.faces },
      // the design's own embroidery, beads and trims (decoration.js): the list restyle and make_design take, and in words
      ...((m.faces || this.faces).decor ? { decor: (m.faces || this.faces).decor, decoration: (m.faces || this.faces).decor.map(decorWords) } : {}),
      // who chose the cloth: "visitor", "palette:<id>", "stylist", "maker" or "sample" (js/stylist.js)
      chosen: m.chosen || "sample",
      // a marketplace design: its maker, the cloth they made it in, whether that is what is worn, and the
      // pattern licence (the cloth and the making are separate; nothing here is an order)
      maker: this.makerOf(m),
      // the cloth of each face as The Remnant Room sells it (fabric and colour ids, price per metre;
      // null for a studio colour or print the shop does not stock), and the choice itself
      cloth: this.clothState(m),
      band: d ? d.band : null,
      fitMode: d ? d.fitMode : null,
      finished: d ? d.summary : null,
      joins: d ? d.joins.map((j) => ({ join: j.join, side: j.side, circumferenceCm: j.circumferenceCm, zipLengthCm: j.zipLengthCm, claim: claimOf(d, j.join) })) : [],
      adjusters: d ? d.adjusters.map((a) => ({ id: a.id, takesInCm: a.takesInCm, how: S.ADJUSTERS[a.id] ? S.ADJUSTERS[a.id].how : "" })) : [],
      fitNow: fit ? { status: fit.status, says: fit.message } : null,
      warnings: d ? (this.derived.noMeasure || []).includes(i) ? d.warnings.map(withoutMadeToMeasure) : d.warnings : [],
      shownIn3D: this.derived ? this.derived.worn.includes(i) : false,
      notShownBecause: this.derived && !this.derived.worn.includes(i) ? notWornWhy(this.modules, i) : null,
    };
  }

  fabricState(fab) {
    if (!fab) return { widthCm: this.fabric.widthCm, directional: this.fabric.directional, estimate: null };
    if (fab.ok === false) {
      return {
        widthCm: this.fabric.widthCm, directional: this.fabric.directional, estimate: null, problem: fab.problem,
        madeByYou: (this.derived.makeIdx || []).map((i) => this.derived.drafts[i].label),
        side1Metres: null, side2Metres: null, totalMetres: null, leftovers: null, notes: [],
      };
    }
    const made = (this.derived.makeIdx || []).map((i) => this.modules[i]).filter(Boolean);
    const drape = drapeText(made.map((m) => ({ kind: m.kind, drape: m.cut ? m.drape : "medium" })));
    const clothGBP = fab.faces.length && fab.faces.every((f) => f.fabric) ? round2(fab.faces.reduce((t, f) => t + f.priceGBP, 0)) : null;
    return {
      widthCm: this.fabric.widthCm,
      directional: this.fabric.directional,
      // how the cloth must behave (crisp holds a sculpted shape, fluid falls close and swings): for a fabric request
      drape,
      side1: { drape },
      side2: { drape },
      madeByYou: (this.derived.makeIdx || []).map((i) => this.derived.drafts[i].label),
      // each face's cloth: the metres of the page's own lay; for a fabric The Remnant Room stocks,
      // its fabric and colour ids, price per metre and the price of those metres (onRequest: none left)
      perFace: fab.faces.map((f) => ({
        side: f.side, cloth: f.name, metres: f.metres, widthCm: f.widthCm, pieces: f.pieces,
        ...(f.fabric ? { fabric: f.fabric.fabric, colour: f.fabric.colour, pricePerMetre: f.fabric.pricePerMetre, priceGBP: f.priceGBP, ...(f.fabric.onRequest ? { onRequest: true } : {}) } : {}),
      })),
      side1Metres: fab.side1Metres,
      side2Metres: fab.side2Metres,
      totalMetres: fab.totalMetres,
      // the cloth's price at The Remnant Room, when every face is a fabric it stocks
      totalPriceGBP: clothGBP,
      // the outfit made to order, an estimate: pattern licences, that cloth and the makers' hours (js/prices.js)
      madeToOrder: outfitMade(made.map((m) => { const by = this.makerOf(m); return { kind: m.kind, design: by && by.design, licence: by && by.licence }; }), clothGBP),
      leftovers: fab.leftovers ? { ...fab.leftovers, ...this.makesInWords() } : fab.leftovers,
      notes: fab.notes,
    };
  }

  pageFacts() {
    return {
      site: C.FACTS.site,
      units: C.FACTS.units,
      privacy: C.FACTS.privacy(PRIVACY_PHOTOS),
      standard: C.FACTS.standard(S.STANDARD_VERSION, S.ADJUST_RANGE_CM),
      joins: Object.values(S.JOINS).map((j) => C.FACTS.join(j.name, j.where, j.fastening)),
      joinInterface: C.FACTS.joinInterface(S.JOIN_INTERFACE),
      joinClaims: C.FACTS.joinClaims, clothModel: C.FACTS.clothModel,
      adjusters: Object.values(S.ADJUSTERS).map((a) => C.FACTS.adjuster(a.name, a.how)),
      reversible: C.FACTS.reversible,
      printing: C.FACTS.printing,
      prices: C.FACTS.prices(Math.min(...MARKET_PIECES.map((p) => p.price)), Math.max(...MARKET_PIECES.map((p) => p.price)), HOURLY),
      advice: TOILE_ADVICE,
      fabricShop: SITE.fabricShopUrl ? { name: SITE.fabricShopName, url: SITE.fabricShopUrl, sells: C.FACTS.fabricShopSells } : null,
      patternShop: SITE.patternShopUrl ? { label: SITE.patternShopLabel, url: SITE.patternShopUrl } : null,
      // the fabrics any piece can be made in (restyle {fabric, colour}); "(on request)": none in stock
      fabrics: FABRIC_OPTIONS.map((f) => `${f.id}: ${f.colours.map((c) => (c.inStock ? c.id : `${c.id} (on request)`)).join(", ")}`),
    };
  }

  /** How a skirt, trousers or full sleeves designed here hang: the cut of the length or the legs, for them and for the base they were designed with (the base keeps its line when they are off); of a sleeve, its rings as drafted. */
  hangOf(m, draft = null) {
    if (!/^(skirt|shorts|trouser|sleeve$)/.test(m.kind) || !/^pc-/.test(m.uid || "") || !m.cut) return null;
    const below = /^skirt/.test(m.kind) ? "skirt-length" : "trouser-leg", w = m.look ? null : m.cutWith;
    const look = w ? { id: w.look, pieces: w.cut ? [{ kind: below, cut: w.cut, drape: w.drape }] : [] } : this.looks.find((l) => l.id === m.look && l.mode !== "preset");
    if (!look) return null;
    if (m.kind === "sleeve") {
      // (full: clearly wider than at the shoulder and drawn in again at its end; pleats and flared cuffs have their own drawing)
      const s = m.cut.sleeve, rings = (draft && draft.shape3d && draft.shape3d.rings) || [], c = (s && s.cuff) || {}; if (!s || rings.length < 3 || s.folds === "pleated" || c.type === "flare") return null;
      const wide = rings.reduce((a, b) => (b.circ > a.circ + 0.01 ? b : a)), end = rings[rings.length - 1], cm = (v) => Math.round(v * 10) / 10; if (wide.circ < 1.2 * rings[0].circ || end.circ > 0.8 * wide.circ) return null;
      return { look: look.id, sleeve: { profile: s.profile, slim: cm(rings[0].circ), full: cm(wide.circ), at: cm(wide.d), end: cm(end.d), band: c.type === "band" ? c.lenCm || 6 : 2 } };
    }
    const len = m.kind === below ? m : (look.pieces || []).find((p) => p.kind === below), cut = len && len.cut, s = cut && cut.skirt, plain = (c) => !c || !["pleats", "slits"].some((k) => (Array.isArray(c[k]) ? c[k].length : c[k] && c[k].style !== "none"));
    if (below === "trouser-leg") {
      const g = cut && cut.leg; if (!plain(m.cut) || !plain(cut) || (g && (g.shape || g.hemSplit)) || (cut && cut.hem && cut.hem.shape && cut.hem.shape !== "level")) return null;
      return { look: look.id, legs: g ? { silhouette: g.silhouette, length: g.length, crease: !!g.crease, cuff: g.cuff || "none" } : {} };
    }
    if (!s || cut.wrap || cut.tiers || (cut.slits || []).length || (cut.hem && cut.hem.shape && cut.hem.shape !== "level") || (cut.asym && cut.asym.side !== "none")) return null;
    return { look: look.id, silhouette: s.silhouette, length: s.length, folds: s.folds || null, drape: len.drape || "medium", extraCm: s.extraCm || 0, suns: s.suns || 1 };
  }
  /**
   * A piece kept beside a new design: it leaves its look, and carries how it was cut (`cutWith`: that look, and of a base
   * the length or legs it was designed with), so a full skirt stays full when sleeves are zipped on. Not when the new
   * design (`added`: its kinds) brings the other half: the two are then cut by different designs.
   */
  setBeside(m, added) {
    const mate = { "skirt-base": "skirt-length", "skirt-length": "skirt-base", "shorts-base": "trouser-leg", "trouser-leg": "shorts-base" }[m.kind], { cutWith, ...rest } = m;
    if (!m.look) return cutWith && added.includes(mate) ? rest : m;
    const look = this.looks.find((l) => l.id === m.look && l.mode !== "preset"), half = look && /-base$/.test(m.kind) ? look.pieces.find((p) => p.kind === mate) : null;
    return { ...rest, look: null, ...(look && !added.includes(mate) ? { cutWith: { look: look.id, ...(half && half.cut ? { cut: clone(half.cut), drape: half.drape || "medium" } : {}) } } : {}) };
  }

  /** The maker's facts for a marketplace piece (uid "mk-<design>-<part>"), or null for the studio's own. */
  makerOf(m) {
    const id = /^mk-/.test(m.uid || "") ? m.uid.replace(/^mk-/, "").replace(/-\d+$/, "") : null;
    const item = id ? MARKET_PIECES.find((p) => p.id === id) : null;
    if (!item) return null;
    const c = this.clothState(m)[m.faceOut || "side1"];
    const worn = c ? `${c.fabric}/${c.colour}` : null;
    // one piece of a two-piece design is licensed by itself
    const licence = item.parts.every((_, i) => this.modules.some((x) => x.uid === `mk-${id}-${i}`)) ? item.price : alone(item.price);
    return { name: item.maker, design: item.name, cloth: item.fabric, original: worn === item.fabric, licence };
  }

  /**
   * A piece's cloth for getState: per face {fabric, colour} (fabric-options.js ids, as The Remnant
   * Room sells it; onRequest: none in stock), or null for a studio colour the shop does not stock.
   * The face names are in faces; the metres and prices in fabric.perFace.
   */
  clothState(m) {
    const choice = m.faces || this.faces;
    const face = (side) => {
      const c = clothOf(choice[side], side);
      return c ? { fabric: c.fabric, colour: c.colour, ...(c.onRequest ? { onRequest: true } : {}) } : null;
    };
    return { side1: face("side1"), side2: face("side2") };
  }

  /**
   * What-if: draft an outfit for measurements given in the request and work out both faces'
   * fabric, on the studio's own cloth. Reads and changes nothing on the page.
   */
  estimateOutfit(input) {
    const p = input;
    if (!isPlainObject(p)) return refuse("input", C.PAGE_REFUSE.estimateInput);
    for (const key of Object.keys(p)) {
      if (!["measurements", "modules", "fit", "fabricWidthCm"].includes(key)) return refuse(key, C.PAGE_REFUSE.estimateField(key));
    }
    const m = this.checkMeasurements(p.measurements, {}, { all: true });
    if (!m.ok) return m;
    if (!Array.isArray(p.modules) || !p.modules.length) return refuse("modules", C.PAGE_REFUSE.estimateModules);
    if (p.modules.length > MAX_MODULES) return refuse("modules", C.PAGE_REFUSE.atMostModules(MAX_MODULES));
    const modules = [];
    for (let i = 0; i < p.modules.length; i++) {
      const r = this.checkModule(p.modules[i], `modules[${i}]`);
      if (!r.ok) return r;
      modules.push({ kind: r.kind, options: r.options, faces: null });
    }
    const fit = p.fit == null ? { mode: "band", band: null } : this.checkFit(p.fit);
    if (fit.ok === false) return fit;
    let widthCm = DEFAULT_FABRIC_WIDTH;
    if (p.fabricWidthCm != null) {
      if (!isNum(p.fabricWidthCm) || p.fabricWidthCm < 70 || p.fabricWidthCm > 300) return refuse("fabricWidthCm", C.PAGE_REFUSE.fabricWidth);
      widthCm = p.fabricWidthCm;
    }
    const r = this.compute({ measurements: m.measurements, fit: fit.fit || fit, modules, faces: presetFaces(null), fabric: { widthCm, directional: false }, bodyChangeCm: 0 });
    if (!r.ok) return r;
    const d = r.derived;
    return clone({
      ok: true,
      measurements: m.measurements,
      fit: { mode: (fit.fit || fit).mode, groups: Object.fromEntries(Object.entries(d.groups).filter(([g]) => modules.some((x) => GROUP_OF[x.kind] === g))) },
      modules: d.drafts.map((dr, i) => ({
        name: moduleName(modules[i].kind, modules[i].options), band: dr.band, fitMode: dr.fitMode, finished: dr.summary,
        joins: dr.joins.map((j) => ({ join: j.join, side: j.side, circumferenceCm: j.circumferenceCm, zipLengthCm: j.zipLengthCm })),
        fitNow: d.fitReport[i] ? d.fitReport[i].message : null,
      })),
      joinChecks: d.outfit.joinChecks.map((j) => ({ join: j.join, ok: j.ok, says: j.reason })),
      missing: d.outfit.missing,
      fabric: d.fabric.ok === false
        ? { widthCm, problem: d.fabric.problem }
        : { widthCm, side1Metres: d.fabric.side1Metres, side2Metres: d.fabric.side2Metres, totalMetres: d.fabric.totalMetres, leftovers: d.fabric.leftovers ? d.fabric.leftovers.charityIdea : null,
          offcuts: d.fabric.leftovers ? (d.fabric.leftovers.offcutsCm || []).map(([w, l]) => ({ widthCm: w, lengthCm: l })) : [] },
      advice: TOILE_ADVICE,
    });
  }

  // ---------- checking ----------

  /** Merge and check measurements. opts.all: every required one must be given. */
  checkMeasurements(partial, base, opts = {}) {
    if (!isPlainObject(partial)) return refuse("measurements", C.PAGE_REFUSE.measurementsShape);
    const next = { ...base };
    for (const [key, raw] of Object.entries(partial)) {
      if (!MEASUREMENT_KEYS.includes(key)) return refuse(key, C.PAGE_REFUSE.notMeasurement(key, MEASUREMENT_KEYS));
      if ((raw === null || raw === "") && OPTIONAL_MEASUREMENTS.includes(key)) { delete next[key]; continue; }
      const value = typeof raw === "string" && raw.trim() !== "" ? Number(raw) : raw;
      if (!isNum(value)) return refuse(key, C.PAGE_REFUSE.needsNumber(MEASUREMENT_LABELS[key]));
      const [lo, hi] = BODY_LIMITS[key];
      if (value < lo || value > hi) return refuse(key, C.PAGE_REFUSE.between(MEASUREMENT_LABELS[key], lo, hi));
      next[key] = round1(value);
    }
    for (const key of REQUIRED_MEASUREMENTS) {
      if (!isNum(next[key])) return refuse(key, C.PAGE_REFUSE.needed(MEASUREMENT_LABELS[key]));
    }
    if (next.hip < next.waist - 12) return refuse("hip", C.PAGE_REFUSE.hipSmall(fmt(next.hip), fmt(next.waist)));
    return { ok: true, measurements: next };
  }

  checkFit(input) {
    if (!isPlainObject(input)) return refuse("fit", C.PAGE_REFUSE.fitShape);
    for (const k of Object.keys(input)) if (k !== "mode" && k !== "band") return refuse(k, C.PAGE_REFUSE.fitField(k));
    if (input.mode === "measure") {
      // made to measure has no band to choose (it is drafted from the measurements), so a band given with it is ignored
      return { ok: true, fit: { mode: "measure", band: null } };
    }
    if (input.mode !== "band") return refuse("mode", C.PAGE_REFUSE.fitMode);
    const band = input.band == null || input.band === "auto" ? null : input.band;
    if (band !== null && !BAND_IDS.includes(band)) return refuse("band", C.PAGE_REFUSE.band);
    return { ok: true, fit: { mode: "band", band } };
  }

  checkModule(input, field = "") {
    const at = (k) => (field ? `${field}.${k}` : k);
    if (!isPlainObject(input)) return refuse(field || "kind", C.PAGE_REFUSE.pieceKind);
    for (const k of Object.keys(input)) if (k !== "kind" && k !== "options") return refuse(at(k), C.PAGE_REFUSE.pieceField(k));
    if (!Object.hasOwn(MODULES, input.kind)) return refuse(at("kind"), C.PAGE_REFUSE.kindOneOf(KINDS));
    const spec = MODULES[input.kind];
    if (input.options != null && !isPlainObject(input.options)) return refuse(at("options"), C.PAGE_REFUSE.optionsByName);
    const options = { ...spec.defaults };
    for (const [k, v] of Object.entries(input.options || {})) {
      if (!Object.hasOwn(spec.options, k)) return refuse(at(`options.${k}`), C.PAGE_REFUSE.noOption(spec.label, k, Object.keys(spec.options)));
      if (!spec.options[k].includes(v)) return refuse(at(`options.${k}`), C.PAGE_REFUSE.optionOneOf(spec.label, k, spec.options[k]));
      options[k] = v;
    }
    return { ok: true, kind: input.kind, options };
  }

  checkIndex(index) {
    if (!Number.isInteger(index) || index < 0 || index >= this.modules.length) {
      return refuse("index", C.PAGE_REFUSE.noIndex(index, this.modules.length));
    }
    return { ok: true };
  }

  // ---------- operations ----------

  /** Change one or more measurements (cm). Unlisted measurements stay as they are; null clears an optional one. */
  setMeasurements(partial, { source = "manual", body, before = this.moment() } = {}) {
    // (the sample figure's own arm says nothing about the visitor's: it goes with the sample's bust)
    if (this.measurementSource === "starter" && source !== "starter" && isPlainObject(partial) && "bust" in partial && !("upperArm" in partial) && this.measurements.upperArm === CAPSULE_FIGURE.upperArm) partial = { ...partial, upperArm: null };
    const m = this.checkMeasurements(partial, this.measurements);
    if (!m.ok) return m;
    // the figure the visitor described stays as they said it: a figure typed over it is measured, and wins.
    // With bust, waist and hip all measured the dress size has nothing left to say; the shape still has
    const was = { body: this.body, figure: this.figure };
    if (body !== undefined) this.body = body;
    else if (this.body && source === "manual") {
      const typed = Object.fromEntries(Object.keys(partial).filter((k) => isNum(m.measurements[k])).map((k) => [k, m.measurements[k]]));
      this.body = { ...this.body, measured: { ...this.body.measured, ...typed }, guessed: this.body.guessed.filter((k) => !(k in partial)) };
      if (GIRTHS.every((k) => k in this.body.measured)) this.body = { ...this.body, uk: null, said: null };
      else source = "described";
      if (this.body.uk == null && !this.body.shape && !this.body.traits.length) this.body = null;
    } else if (source === "scan") this.body = null;
    this.figure = this.body ? figureFor({ ...this.body, measured: m.measurements }).figure : {};
    // Valid measurements are always saved. A piece that can't be drafted for this body
    // (such as a lower base beyond band F) is taken out of the outfit and kept aside, and the
    // result says which and why, rather than refusing the measurements and leaving the old
    // body in use. Pieces kept aside earlier go back in once they can be drafted again.
    // (Cloth too narrow for a piece never refuses a body: compute reports it in the fabric.)
    let { r, modules, setAside } = this.draftSettingAside({ measurements: m.measurements }, this.modules);
    if (!r.ok) { Object.assign(this, was); return r; }
    const put = this.putBackSetAside({ measurements: m.measurements }, modules, r);
    const { back, stillAside } = put;
    modules = put.modules;
    r = put.r;
    const scanDropped = source !== "scan" && this.useScanBody && !!this.scanBody;
    this.measurementSource = source;
    if (source !== "scan") this.useScanBody = false;
    this.setAside = [...stillAside, ...setAside];
    const change = { measurements: m.measurements };
    if (modules !== this.modules) change.modules = modules;
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    change.assemblyUndo = same(before.size.measurements, m.measurements) && same(before.size.body, this.body) && modules === this.modules ? this.assemblyUndo : this.undoWith("size", before);
    const result = this.commit(change, r.derived);
    const notes = [];
    if (setAside.length) {
      result.setAside = setAside.map((x) => ({ name: x.name, reason: x.reason }));
      notes.push(setAsideNote(setAside, C.OUTFIT_NOTES.measurementsSaved, C.OUTFIT_NOTES.byMeasurements));
    }
    if (back.length) {
      result.putBack = back;
      notes.push(putBackNote(back, C.OUTFIT_NOTES.forMeasurements, tightFor(r.derived.groups, put.backKinds)));
    }
    if (scanDropped) {
      result.scanBodyDropped = true;
      const kept = ["bodyRise", "shoulder"].filter((k) => isNum(m.measurements[k]) && !(k in partial)).map((k) => `${MEASUREMENT_LABELS[k].toLowerCase()} ${fmt(m.measurements[k])}`);
      notes.push(C.OUTFIT_NOTES.scanDropped(kept));
    }
    if (notes.length) result.note = notes.join(" ");
    return result;
  }

  /** True when the figures are the visitor's own (typed or scanned), not the sample's or an estimate from their words. */
  hasMeasured() { return this.measurementSource === "manual" || this.measurementSource === "scan"; }

  /**
   * The figure from the visitor's own words, "UK 14, pear, small bust but a big bottom, 160 cm", or from a
   * form, {uk, shape, traits: [ids]}. Words add to what was said before; a form replaces it. The girths are
   * an estimate from the size chart (body-types.js) and the answer says so; figures the visitor measured,
   * before or in the same words, stay as they are. "sample figure" goes back to the page's own.
   */
  describeBody(input, given = {}) {
    if (typeof input === "string" && /\b(?:sample|default|starter|original|standard) (?:figure|size|body|mannequin)\b|\b(?:forget|clear|reset) (?:my |the )?(?:size|shape|body|figure)\b/i.test(input)) return this.sampleFigure();
    let now = null; let notDrawn = []; let values = {};
    if (typeof input === "string") {
      const b = bodyIn(input.slice(0, 400));
      if (b) { now = b; notDrawn = b.notDrawn || []; values = b.values; }
    } else if (isPlainObject(input)) now = cleanBody({ ...input, traits: (Array.isArray(input.traits) ? input.traits : []).map((x) => (typeof x === "string" ? { id: x, by: 1 } : x)) });
    if (!now) return refuse("body", C.PAGE_REFUSE.body(SHAPE_IDS, TRAIT_IDS));
    const old = typeof input === "string" ? this.body : null;
    const merged = mergeBody(old, now);
    if (merged.uk != null && (merged.uk < 4 || merged.uk > 26)) return refuse("body", C.PAGE_REFUSE.bodySize(merged.said || `UK ${merged.uk}`));
    // a new size replaces figures measured before it; everything else keeps them
    const own = this.hasMeasured() ? this.measurements : (this.body && this.body.measured) || {};
    const measured = { ...Object.fromEntries(Object.entries(own).filter(([k]) => !(now.uk != null && [...GIRTHS, "upperArm", "thigh"].includes(k)))) };
    for (const [k, v] of Object.entries({ ...values, ...given })) if (isNum(v)) measured[k] = v;
    // with no size named: from the sample figure, or from the figure this description started from
    const base = (old && old.base) || { bust: STARTER_MEASUREMENTS.bust, waist: STARTER_MEASUREMENTS.waist, hip: STARTER_MEASUREMENTS.hip, height: STARTER_MEASUREMENTS.height };
    const f = figureFor({ ...merged, base: merged.uk == null ? base : null, measured });
    const partial = { ...f.measurements };
    for (const k of (this.body && this.body.guessed) || []) if (!(k in partial)) partial[k] = null;
    const guessed = ["upperArm", "thigh"].filter((k) => k in f.measurements && !(k in measured));
    const all = GIRTHS.every((k) => k in measured);
    const body = { ...merged, ...(all ? { uk: null, said: null } : {}), base, measured, guessed };
    const says = sayBody(merged);
    // a band chosen for the figure before says nothing about this one: the bands follow the new figure
    const fitWas = this.fit, before = this.moment();
    if (this.fit.mode === "band" && this.fit.band != null) this.fit = { ...this.fit, band: null };
    const result = this.setMeasurements(partial, { source: all ? "manual" : "described", body: body.uk == null && !body.shape && !body.traits.length ? null : body, before });
    if (!result.ok) { this.fit = fitWas; return result; }
    const m = this.measurements;
    result.said = says;
    result.note = [all ? C.BODY.measured(says) : C.BODY.estimated(says, m), notDrawn.length ? C.BODY.notDrawn(notDrawn) : "", result.note].filter(Boolean).join(" ");
    const tips = tipsFor(merged);
    if (tips.length) result.tips = tips;
    return result;
  }

  /** Back to the page's own sample figure: the visitor's size, shape and measurements are forgotten, the outfit stays. */
  sampleFigure() {
    const partial = { ...STARTER_MEASUREMENTS, ...CAPSULE_FIGURE };
    for (const k of OPTIONAL_MEASUREMENTS) if (k in this.measurements && !(k in partial)) partial[k] = null;
    const r = this.setMeasurements(partial, { source: "starter", body: null });
    if (r.ok) r.note = [C.BODY.sample, r.note].filter(Boolean).join(" ");
    return r;
  }

  /**
   * Draft a change to the outfit's measurements or fit, taking out (and keeping aside) each
   * piece that can't be drafted with it. Returns the computed result, the pieces left in the
   * outfit and those taken out.
   */
  draftSettingAside(change, modules) {
    const setAside = [];
    let r = this.compute({ ...change, modules });
    while (!r.ok && Number.isInteger(r.module) && modules[r.module]) {
      const out = modules[r.module];
      setAside.push({ module: out, name: this.nameOf(out), reason: r.reason });
      modules = modules.filter((_, j) => j !== r.module);
      r = this.compute({ ...change, modules });
    }
    return { r, modules, setAside };
  }

  /**
   * True when a fit is the one the measurements call for: the suggested bands, or made to
   * measure for a body no band fits (beyond band F, where the suggested fit is made to
   * measure too). Such a fit is never refused: as when measurements are saved, a piece it
   * can't draft is set aside instead, so the visitor can always get back to it.
   */
  followsBody(fit) {
    if (fit.mode === "band") return fit.band === null;
    const { groups } = resolveBands(this.measurements, { mode: "band", band: null });
    const used = new Set(this.modules.map((m) => GROUP_OF[m.kind]));
    return Object.entries(groups).some(([id, g]) => used.has(id) && !g.suggestedBand);
  }

  /**
   * Put back pieces set aside earlier that a change (new measurements or a new fit) lets be
   * drafted again. modules and r are the outfit and its computed result after the change.
   */
  putBackSetAside(change, modules, r) {
    const back = [];
    const backKinds = [];
    const stillAside = [];
    for (const x of this.setAside) {
      const again = modules.length < MAX_MODULES ? this.compute({ ...change, modules: [...modules, x.module] }) : null;
      if (again && again.ok) { modules = [...modules, x.module]; r = again; back.push(x.name); backKinds.push(x.module.kind); } else stillAside.push(again && again.reason ? { ...x, reason: again.reason } : x);
    }
    return { modules, r, back, backKinds, stillAside };
  }

  /**
   * {mode:'band', band:'A'..'F' | null (follow the measurements)} or {mode:'measure'}. A fit
   * the outfit can't be drafted in is refused (nothing changes), unless it is the fit the
   * measurements call for (followsBody): then a piece it can't draft is set aside, as when the
   * measurements are saved. Pieces set aside earlier come back when the new fit lets them be
   * drafted, such as band F for a body beyond band F.
   */
  setFitMode(input) {
    const f = this.checkFit(input);
    if (!f.ok) return f;
    let r = this.compute({ fit: f.fit });
    let modules = this.modules;
    let setAside = [];
    if (!r.ok) {
      if (!this.followsBody(f.fit)) return r;
      ({ r, modules, setAside } = this.draftSettingAside({ fit: f.fit }, this.modules));
      if (!r.ok) return r;
    }
    if (!this.setAside.length && !setAside.length) return this.commit({ fit: f.fit }, r.derived);
    const put = this.putBackSetAside({ fit: f.fit }, modules, r);
    const change = { fit: f.fit, setAside: [...put.stillAside, ...setAside] };
    if (put.modules !== this.modules) change.modules = put.modules;
    const result = this.commit(change, put.r.derived);
    const notes = [];
    if (setAside.length) {
      result.setAside = setAside.map((x) => ({ name: x.name, reason: x.reason }));
      notes.push(setAsideNote(setAside, f.fit.mode === "measure" ? C.OUTFIT_NOTES.measureChosen : C.OUTFIT_NOTES.followsAgain, C.OUTFIT_NOTES.byFit));
    }
    if (put.back.length) { result.putBack = put.back; notes.push(putBackNote(put.back, f.fit.mode === "measure" ? C.OUTFIT_NOTES.inMeasure : f.fit.band ? C.OUTFIT_NOTES.inBand(f.fit.band) : C.OUTFIT_NOTES.inSuggested, tightFor(put.r.derived.groups, put.backKinds))); }
    if (notes.length) result.note = notes.join(" ");
    return result;
  }

  /** Add a piece: {kind, options}. */
  addModule(input) {
    if (!isPlainObject(input)) return refuse("module", C.PAGE_REFUSE.module);
    if (this.modules.length >= MAX_MODULES) return refuse("module", C.PAGE_REFUSE.outfitFull(MAX_MODULES));
    const c = this.checkModule(input);
    if (!c.ok) return c;
    return this.try({ modules: [...this.modules, { kind: c.kind, options: c.options, faces: null }] });
  }

  /** Change a piece's options. */
  updateModule(index, options) {
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    const m = this.modules[index];
    if (!isPlainObject(options)) return refuse("options", C.PAGE_REFUSE.optionsByName);
    const c = this.checkModule({ kind: m.kind, options: { ...m.options, ...options } });
    if (!c.ok) return c;
    if (m.cut) return this.updateDesignedModule(index, c.options);
    const modules = this.modules.map((x, j) => (j === index ? { ...x, options: c.options } : x));
    return this.try({ modules });
  }

  /**
   * A Standard option changed on a designed piece: the cut field it stands for changes (and only
   * that one), the options are derived again, and the look records the edit at its level.
   */
  updateDesignedModule(index, options) {
    const m = this.modules[index];
    const OPTION_FIELD = {
      bodice: { neckline: "neck.style" },
      sleeve: { length: "sleeve.length", shape: "sleeve.profile" },
      "skirt-length": { length: "skirt.length", shape: "skirt.silhouette" },
      "trouser-leg": { length: "leg.length", shape: "leg.silhouette" },
    }[m.kind] || {};
    const cut = clone(m.cut);
    for (const [k, path] of Object.entries(OPTION_FIELD)) {
      if (options[k] === m.options[k]) continue;
      const [sub, field] = path.split(".");
      cut[sub] = { ...(cut[sub] || {}), [field]: options[k] };
      if (path === "sleeve.profile") delete cut.sleeve.shape;
    }
    const v = validateCut(m.kind, cut);
    if (!v.ok) return refuse(`options`, v.reason);
    const mod = { ...m, cut: v.cut, options: { ...MODULES[m.kind].defaults, ...deriveOptions(m.kind, v.cut) } };
    const modules = this.modules.map((x, j) => (j === index ? mod : x));
    return this.commitLookEdit(modules, { scope: null });
  }

  /**
   * Commit an outfit change to the look on the stage (a cloth change, or an option changed on the
   * page) and record it in the history as an edit with its scope: the narrowest scope that holds the
   * change (colour for faces only). The look keeps its brief, note and name.
   */
  commitLookEdit(modules, { scope = null, extra = {} } = {}) {
    const before = this.currentLook();
    const r = this.compute({ ...extra, modules });
    if (!r.ok) return r;
    const prev = before && before.look.id ? this.looks.find((l) => l.id === before.look.id) : null;
    if (!prev) return this.commit({ ...extra, modules }, r.derived);
    // read the look back from the new modules, then record it as a new look in the history
    const faces = extra.faces || this.faces;
    const inLook = modules.filter((m) => m.look === prev.id);
    const pieces = inLook.map((m) => ({ kind: m.kind, cut: clone(m.cut || cutFromOptions(m.kind, m.options)), faces: designFaces(m.faces || faces), drape: m.drape || "medium" }));
    // the look keeps each piece's Remnant Room fabric beside its palette faces (looks.js cleanCloth);
    // a fabric changed for another whose palette colour is the same is still a change of colour
    const cloth = lookClothOf(inLook, faces);
    let level = before ? cutLevel(before.look.pieces, pieces) : "silhouette";
    if (level === "none" && JSON.stringify(cloth) !== JSON.stringify(prev.cloth || null)) level = "colour";
    if (level === "none") return this.commit({ ...extra, modules }, r.derived);
    const look = makeLook({ ...prev, id: undefined, mode: "edit", scope: scope || (level === "colour" ? "colour" : level), parent: prev.id, presetId: null, option: null, pieces, cloth, at: undefined });
    const relabelled = modules.map((m) => (m.look === prev.id ? { ...m, look: look.id } : m));
    const looks = pushLook(this.looks, look);
    const sel = this.selection && this.selection.lookId === prev.id ? { ...this.selection, lookId: look.id } : this.selection;
    const out = this.commit({ ...extra, modules: relabelled, looks, lookId: look.id, selection: sel }, r.derived);
    out.lookEdit = { id: look.id, parent: prev.id, scope: look.scope, signature: look.signature, sameSignature: look.signature === prev.signature };
    return out;
  }

  removeModule(index) {
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    return this.try({ modules: this.modules.filter((_, j) => j !== index) });
  }

  /** Replace the outfit with one of the ready-made outfits. */
  usePreset(id) {
    // a capsule collection look (BUILD-CAPSULE §1.7, K9) is the capsule on the sample figure
    const capsuleLook = lookById(id);
    if (capsuleLook) {
      const r = this.loadSample("capsule", { wear: capsuleLook.wear.map((w) => ({ ...w })) });
      // the status line says "Collection look" while the outfit is still that look exactly
      if (r && r.ok) this.sample = { ...this.sample, look: capsuleLook.id };
      return r;
    }
    const preset = this.presets.find((p) => p.id === id);
    if (!preset) return refuse("preset", C.PAGE_REFUSE.presetOneOf(this.presets.map((p) => p.id)));
    // a designed preset goes through the design rules and becomes a look; a legacy one keeps its options
    // an example look brings its own studio cloth (STUDIO_FACES[id]), so a piece added to it matches
    // the look; a legacy preset keeps the visitor's current cloth
    const designed = isDesignedPreset(preset);
    const st = presetState(preset, designed ? presetFaces(preset) : this.faces);
    if (!st.ok) return st;
    // a ready-made outfit replaces the whole outfit, pieces set aside included; cleared in the
    // same commit, so nothing that listens to the page sees the old set-aside list
    const change = { modules: st.modules, setAside: [], lookId: st.look ? st.look.id : null, selection: null, available: [] };
    if (designed) change.faces = st.faces;
    if (st.look) change.looks = pushLook(this.looks, st.look);
    const r = this.compute(change);
    if (!r.ok) return r;
    this.sample = { ...this.sample, active: false, id: null };
    this.savedOpen = null;
    return this.commit(change, r.derived);
  }

  /**
   * The cloth of one piece (index) or of every piece (index null); faces null resets one piece to the
   * outfit's cloth. Each face is the existing colour form {colour, print?} (the studio palette) or a
   * Remnant Room fabric {fabric, colour} (fabric-options.js ids; checkFaceChoice, fabricChoice). An
   * out-of-stock colour is allowed: the result's onRequest names it. Refusals never throw.
   */
  setCloth(index, faces) {
    let r;
    try { r = this.setFaces(index, faces); } catch (e) { console.error(e); return refuse("faces", C.PAGE_REFUSE.facesShape); }
    if (r && r.ok && isPlainObject(faces)) {
      // the faces this call named, as they now are: a colour with none left is said, not refused
      const pieces = index == null ? [this.faces, ...this.modules.map((m) => m.faces)] : [this.modules[index] && this.modules[index].faces];
      const names = new Set();
      for (const side of FACE_SIDES) {
        if (!isPlainObject(faces[side])) continue;
        for (const ch of pieces) {
          const c = ch && clothOf(ch[side], side);
          if (c && c.onRequest) names.add(faceSpec(ch[side], side).name);
        }
      }
      if (names.size) r.onRequest = C.FABRIC.onRequest([...names], SITE.fabricShopName);
    }
    return r;
  }

  /** Cloth for the studio's pieces (index null) or for one piece (faces null resets it); setCloth says more. */
  setFaces(index, faces) {
    if (isPlainObject(faces) && faces.decor !== undefined) return this.decorate(index, faces);
    if (index === null || index === undefined) {
      const c = checkFaceChoice(faces, this.faces);
      if (!c.ok) return c;
      // on a designed look the cloth change reaches the look's own pieces too, and is recorded as a
      // colour-scope edit: the cut, and so the look's signature, stay exactly as they were (critique 8)
      const cur = this.currentLook();
      if (cur && cur.look.id) {
        const modules = this.modules.map((m) => (m.look === cur.look.id && m.faces ? { ...m, faces: checkFaceChoice(faces, m.faces).faces } : m));
        return this.commitLookEdit(modules, { scope: "colour", extra: { faces: c.faces, assemblyUndo: this.undoWith("colour") } });
      }
      return this.try({ faces: c.faces });
    }
    const i = this.checkIndex(index);
    if (!i.ok) return i;
    const m = this.modules[index];
    let own = null;
    if (faces !== null) {
      const c = checkFaceChoice(faces, m.faces || this.faces);
      if (!c.ok) return c;
      own = c.faces;
    }
    const modules = this.modules.map((x, j) => (j === index ? { ...x, faces: own } : x));
    if (m.look && m.look === this.lookId) return this.commitLookEdit(modules, { scope: "colour", extra: { assemblyUndo: this.undoWith("colour") } });
    return this.try({ modules });
  }

  /**
   * Embroidery, sequins, beads and trims (decoration.js) on one piece, or shared out over the whole outfit
   * (index null): what repeats goes on every piece that has the place, one large motif or a bow on one piece.
   * decor is the piece's full list afterwards ([] takes it all off); faces may change the fabric in the same step.
   * A marketplace piece is its maker's finished design and keeps the maker's own work.
   */
  decorate(index, { decor, ...faces }) {
    const d = checkDecor(decor);
    if (!d.ok) return refuse(d.path, `${d.reason} ${DECOR_TEXT}`);
    const all = index === null || index === undefined;
    if (!all) { const i = this.checkIndex(index); if (!i.ok) return i; }
    if (!this.modules.length) return refuse("index", C.DECOR.empty);
    const made = (m) => /^mk-/.test(m.uid || "");
    const on = this.modules.map((m, i) => i).filter((i) => (all ? true : i === index));
    const free = on.filter((i) => !made(this.modules[i]));
    if (!free.length) return refuse("index", C.DECOR.maker(this.nameOf(this.modules[on[0]])));
    const kinds = free.map((i) => this.modules[i].kind);
    const lists = all ? shareDecor(kinds, d.decor) : [d.decor.filter((x) => decorFor(kinds[0], [x]).length)];
    if (d.decor.length && !lists.some((x) => x.length)) return refuse("decor", all ? C.DECOR.nowhere : C.DECOR.noPlace(this.nameOf(this.modules[index]), placesFor(kinds[0])));
    let studio = this.faces;
    const cloth = Object.keys(faces).length > 0;
    if (cloth) { const c = checkFaceChoice(faces, this.faces); if (!c.ok) return c; if (all) studio = c.faces; }
    const cur = this.currentLook();
    const modules = this.modules.map((m, i) => {
      const k = free.indexOf(i);
      const recolour = cloth && on.includes(i) && !made(m);
      if (k < 0 && !recolour) return m;
      const base = recolour ? checkFaceChoice(faces, m.faces || this.faces).faces : { ...(m.faces || this.faces) };
      if (lists[k].length) base.decor = lists[k]; else delete base.decor;
      return { ...m, faces: base };
    });
    const extra = { assemblyUndo: this.undoWith(d.decor.length || !cloth ? "decor" : "colour"), ...(all && cloth ? { faces: studio } : {}) };
    const r = cur && cur.look.id ? this.commitLookEdit(modules, { scope: "colour", extra }) : this.try({ modules, ...extra });
    if (!r.ok) return r;
    const kept = on.filter((i) => made(this.modules[i])).map((i) => this.nameOf(this.modules[i]));
    return { ...r, decorated: free.map((i, k) => ({ index: i, piece: this.nameOf(this.modules[i]), now: lists[k].map(decorWords) })), ...(kept.length ? { leftAlone: C.DECOR.kept(kept) } : {}) };
  }

  /** Fabric width and one-way print, used for the metres of both faces. */
  setFabric(partial) {
    if (!isPlainObject(partial)) return refuse("fabric", C.PAGE_REFUSE.fabricShape);
    const next = { ...this.fabric };
    for (const k of Object.keys(partial)) if (k !== "widthCm" && k !== "directional") return refuse(k, C.PAGE_REFUSE.fabricField(k));
    if ("widthCm" in partial) {
      const v = typeof partial.widthCm === "string" ? Number(partial.widthCm) : partial.widthCm;
      if (!isNum(v) || v < 70 || v > 300) return refuse("widthCm", C.PAGE_REFUSE.fabricWidth);
      next.widthCm = round1(v);
    }
    if ("directional" in partial) {
      if (typeof partial.directional !== "boolean") return refuse("directional", C.PAGE_REFUSE.directional);
      next.directional = partial.directional;
    }
    const r = this.compute({ fabric: next });
    if (!r.ok) return r;
    // a width chosen for the cloth must hold every piece (a body or outfit change only reports it)
    if (r.derived.fabric && r.derived.fabric.ok === false) return refuse("widthCm", r.derived.fabric.problem);
    return this.commit({ fabric: next }, r.derived);
  }

  /**
   * Preview: movement, which face is out, the body change slider, slow turning, the black-and-white
   * outline and the Lookbook (lookbook: true opens it for the look on the stage; the view sets it
   * back to false when the visitor closes it).
   */
  setPreview(partial) {
    if (!isPlainObject(partial)) return refuse("preview", C.PAGE_REFUSE.previewShape);
    const next = { ...this.preview };
    for (const k of Object.keys(partial)) if (!["motion", "face", "bodyChangeCm", "autoRotate", "outline", "lookbook", "shot"].includes(k)) return refuse(k, C.PAGE_REFUSE.previewField(k));
    if ("shot" in partial && !SHOTS.includes(partial.shot)) return refuse("shot", C.PAGE_REFUSE.shotOneOf(SHOTS));
    for (const k of ["outline", "lookbook"]) {
      if (!(k in partial)) continue;
      if (typeof partial[k] !== "boolean") return refuse(k, C.PAGE_REFUSE.trueFalse(k));
      next[k] = partial[k];
    }
    if (partial.lookbook === true && !(this.derived && this.derived.worn.length)) return refuse("lookbook", C.PAGE_REFUSE.nothingForLookbook);
    if ("motion" in partial) {
      if (!MOTIONS.includes(partial.motion)) return refuse("motion", C.PAGE_REFUSE.motion);
      next.motion = partial.motion;
    }
    if ("face" in partial) {
      if (partial.face !== "side1" && partial.face !== "side2") return refuse("face", C.PAGE_REFUSE.face);
      next.face = partial.face;
    }
    if ("shot" in partial) next.shot = partial.shot;
    if ("autoRotate" in partial) {
      if (typeof partial.autoRotate !== "boolean") return refuse("autoRotate", C.PAGE_REFUSE.trueFalse("autoRotate"));
      next.autoRotate = partial.autoRotate;
    }
    let report = this.derived ? this.derived.fitReport : [];
    if ("bodyChangeCm" in partial) {
      const v = typeof partial.bodyChangeCm === "string" ? Number(partial.bodyChangeCm) : partial.bodyChangeCm;
      if (!isNum(v) || v < BODY_CHANGE_CM[0] || v > BODY_CHANGE_CM[1]) return refuse("bodyChangeCm", C.PAGE_REFUSE.bodyChange(BODY_CHANGE_CM[0], BODY_CHANGE_CM[1]));
      next.bodyChangeCm = round1(v);
      if (this.derived && this.derived.drafts.length) report = withoutMeasureFor(this.fitReportFor(this.derived.drafts, this.measurements, next.bodyChangeCm), this.derived.noMeasure);
    }
    this.preview = next;
    // the whole-outfit face (until the assistant's tools move to per-piece reverse): every reversible piece turns
    if ("face" in partial) this.modules = this.modules.map((m) => (m.reversible === false ? m : { ...m, faceOut: partial.face }));
    if (this.derived) this.derived = { ...this.derived, fitReport: report };
    this.version += 1;
    this.emit();
    if (partial.lookbook === true) {
      // what each shot shows, so the agent can say it in one line per shot (not the whole page state)
      const cur = this.currentLook();
      const shots = cur ? planShots(cur.look).map((x) => ({ id: x.id, label: x.label, caption: x.caption })) : [];
      return { ok: true, preview: { ...this.preview }, look: cur ? { id: cur.look.id, name: cur.look.name } : null, lookbook: shots };
    }
    return { ok: true, ...this.getState() };
  }

  // ---------- scan ----------

  /**
   * Keep a measured scan (from measure-scan.js) so the visitor can review and use it. A
   * held scan never reaches the 3D preview until the visitor uses it. A failed scan changes
   * nothing else: a scan measured earlier stays held (with its figures, Use and Forget) and
   * the scan in use (scanBody) stays in use; only lastFailed says what went wrong.
   */
  holdScanResult(result) {
    if (!result || !result.ok) {
      const reason = result && result.reason ? result.reason : C.PAGE_REFUSE.scanUnread;
      if (this.scan.status === "measured") this.scan = { ...this.scan, lastFailed: reason };
      else {
        this.scan = { status: "failed", confidence: null, notes: [reason], warnings: [], measured: null };
        this.scanMesh = null;
      }
    } else {
      this.scan = {
        status: "measured",
        confidence: result.confidence,
        figureConfidence: result.figureConfidence || {},
        notes: [...(result.notes || [])],
        warnings: [...(result.warnings || [])],
        measured: { ...result.measurements },
        waistY: result.measurements.waistHeight,
        hipY: result.measurements.hipHeight,
      };
      this.scanMesh = result.mesh || null;
    }
    this.version += 1;
    this.emit();
    return { ok: !!(result && result.ok), ...this.getState() };
  }

  /** Copy the scan's figures into the measurements and show the scan in the preview. */
  useScanMeasurements() {
    if (this.scan.status !== "measured" || !this.scan.measured) return refuse("scan", C.PAGE_REFUSE.noScan);
    const m = this.scan.measured;
    const next = {};
    // An arm or leg figure the studio can't draft with (a scan can misread a limb) is left
    // out, and a typical proportion used instead, rather than refusing the whole scan.
    const leftOut = [];
    for (const k of MEASUREMENT_KEYS) {
      if (!isNum(m[k])) continue;
      const [lo, hi] = BODY_LIMITS[k];
      if (OPTIONAL_MEASUREMENTS.includes(k) && (m[k] < lo || m[k] > hi)) { leftOut.push({ key: k, value: m[k], lo, hi }); continue; }
      next[k] = m[k];
    }
    for (const k of OPTIONAL_MEASUREMENTS) if (!(k in next)) next[k] = null;
    const result = this.setMeasurements(next, { source: "scan" });
    if (!result.ok) return result;
    const notes = result.note ? [result.note] : [];
    if (leftOut.length) {
      result.leftOut = leftOut.map((x) => x.key);
      const words = leftOut.map((x) => C.OUTFIT_NOTES.leftOutWord(MEASUREMENT_LABELS[x.key].toLowerCase(), fmt(x.value), x.lo, x.hi));
      notes.push(C.OUTFIT_NOTES.leftOut(words, leftOut.length));
    }
    if (this.scanMesh) {
      this.scanBodyCount += 1;
      this.scanBody = { id: this.scanBodyCount, mesh: this.scanMesh, waistY: this.scan.waistY, hipY: this.scan.hipY, measured: { ...this.scan.measured } };
    }
    this.useScanBody = !!this.scanBody;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState(), ...(notes.length ? { note: notes.join(" ") } : {}), ...(result.setAside ? { setAside: result.setAside } : {}), ...(result.leftOut ? { leftOut: result.leftOut } : {}) };
  }

  /** Forget the scan: its figures, its shape and the preview of it. The measurements stay as they are. */
  forgetScan() {
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null;
    this.scanBody = null;
    this.useScanBody = false;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  /** Back to how the page opens: starter measurements, the first ready-made outfit and the studio's cloth, with no scan. */
  reset() {
    const start = this.openingState();
    const change = {
      measurements: { ...STARTER_MEASUREMENTS },
      fit: { mode: "band", band: null },
      modules: start.modules,
      faces: start.faces,
      fabric: { widthCm: DEFAULT_FABRIC_WIDTH, directional: false },
      setAside: [],
      looks: start.look ? [start.look] : [],
      lookId: start.look ? start.look.id : null,
      optionsSet: null,
      designIntent: "create",
      selection: null,
      available: [],
      assemblyUndo: [],
      assemblyRedo: [],
    };
    const r = this.compute({ ...change, bodyChangeCm: 0 });
    if (!r.ok) return r;
    this.measurementSource = "starter";
    this.body = null;
    this.figure = {};
    this.references.forget();
    this.enginePattern = null;
    this.preview = { ...this.preview, face: "side1", bodyChangeCm: 0, autoRotate: false, outline: false, lookbook: false, shot: "front" };
    this.sample = { ...this.sample, active: false, id: null };
    this.reversedUids = new Set();
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null;
    this.scanBody = null;
    this.useScanBody = false;
    return this.commit(change, r.derived);
  }

  // ---------- remembering the visitor's work (this tab only; the view does the storing) ----------

  /**
   * Plain JSON of the visitor's work: measurements, fit, outfit, cloth, scan figures (never the scan
   * mesh) and the design work (looks, the last options set, the intent, the selection). Never a photo.
   */
  snapshot() {
    const sc = this.scan;
    // the steps Undo and Redo go over share most of their pieces: each piece is kept once, and named by its number
    const pieces = [], at = new Map();
    const kept = (list) => list.map((m) => { let s = SAVED_AS.get(m); if (!s) { s = JSON.stringify(savedModule(m)); SAVED_AS.set(m, s); } if (!at.has(s)) { at.set(s, pieces.length); pieces.push(JSON.parse(s)); } return at.get(s); });
    const step = (e) => ({ op: e.op, uid: e.uid || null, ...(e.request ? { request: e.request } : {}), before: { ...e.before, look: undefined, modules: kept(e.before.modules), available: kept(e.before.available), ...(e.before.setAside ? { setAside: e.before.setAside.map((x) => ({ ...x, module: savedModule(x.module) })) } : {}) } });
    const steps = { assemblyUndo: this.assemblyUndo.map(step), assemblyRedo: this.assemblyRedo.map(step) };
    return clone({
      looks: this.looks,
      lookId: this.lookId,
      optionsSet: this.optionsSet,
      designIntent: this.designIntent,
      selection: this.selection,
      v: SNAPSHOT_VERSION,
      measurements: this.measurements,
      measurementSource: this.measurementSource,
      ...(this.body ? { body: this.body } : {}),
      fit: this.fit,
      modules: this.modules.map(savedModule),
      setAside: this.setAside,
      faces: this.faces,
      fabric: this.fabric,
      // assembly: the shelf, every step back and forward, and the prepared example
      available: this.available.map(savedModule),
      ...steps, stepPieces: pieces,
      ...(this.makes.length ? { makes: this.makes } : {}),
      sample: { active: this.sample.active, id: this.sample.id },
      preview: { face: this.preview.face, bodyChangeCm: this.preview.bodyChangeCm, autoRotate: this.preview.autoRotate, outline: this.preview.outline, shot: this.preview.shot },
      scan: sc.status === "measured" ? { status: sc.status, confidence: sc.confidence, figureConfidence: sc.figureConfidence, notes: sc.notes, warnings: sc.warnings, measured: sc.measured, waistY: sc.waistY, hipY: sc.hipY } : null,
      useScanBody: this.useScanBody && !!this.scanBody,
    });
  }

  /**
   * Bring back a snapshot (from this tab's storage). Every part is checked with the same
   * rules as the page's own controls; anything that doesn't pass is left at its default,
   * and an outfit that can't be drafted any more is dropped as a whole. Returns {ok, wantsScanBody}.
   */
  restore(snap) {
    if (!isPlainObject(snap) || snap.v !== SNAPSHOT_VERSION) return refuse("snapshot", C.PAGE_REFUSE.nothingToRestore);
    const m = this.checkMeasurements(snap.measurements, {}, { all: true });
    if (!m.ok) return m;
    const change = { measurements: m.measurements };
    const f = snap.fit ? this.checkFit({ mode: snap.fit.mode, ...(snap.fit.mode === "band" ? { band: snap.fit.band } : {}) }) : null;
    if (f && f.ok) change.fit = f.fit;
    const modules = Array.isArray(snap.modules) ? snap.modules.slice(0, MAX_MODULES).map((x) => this.checkSavedModule(x)).filter(Boolean) : [];
    if (Array.isArray(snap.modules)) change.modules = modules;
    if (isPlainObject(snap.faces)) { const c = checkFaceChoice(snap.faces, this.faces); if (c.ok) change.faces = c.faces; }
    if (isPlainObject(snap.fabric) && isNum(snap.fabric.widthCm) && snap.fabric.widthCm >= 70 && snap.fabric.widthCm <= 300) {
      change.fabric = { widthCm: round1(snap.fabric.widthCm), directional: snap.fabric.directional === true };
    }
    const was = { body: this.body, figure: this.figure };
    this.body = restoredBody(snap.body);
    this.figure = this.body ? figureFor({ ...this.body, measured: m.measurements }).figure : {};
    let r = this.compute(change);
    if (!r.ok) { delete change.modules; r = this.compute(change); }
    if (!r.ok || (r.derived.fabric && r.derived.fabric.ok === false && change.fabric)) { delete change.fabric; r = this.compute(change); }
    if (!r.ok) { Object.assign(this, was); return r; }
    this.measurementSource = ["starter", "manual", "scan"].includes(snap.measurementSource) || (snap.measurementSource === "described" && this.body) ? snap.measurementSource : "manual";
    this.setAside = Array.isArray(snap.setAside) ? this.checkSetAside(snap.setAside) : [];
    this.restoreDesign(snap, change.modules || this.modules);
    // assembly: the shelf and the undo stack, each piece checked like a saved one
    const checkList = (list, max = MAX_SHELF) => (Array.isArray(list) ? list.slice(0, max).map((x) => this.checkSavedModule(x)).filter(Boolean) : []);
    change.available = checkList(snap.available);
    Object.assign(change, this.checkSteps(snap));
    change.makes = this.checkMakes(snap.makes);
    if (isPlainObject(snap.sample) && snap.sample.active === true && snap.sample.id === "capsule") this.sample = { ...this.sample, active: true, id: "capsule" };
    const p = snap.preview;
    if (isPlainObject(p)) {
      if (SHOTS.includes(p.shot)) this.preview.shot = p.shot;
      if (typeof p.outline === "boolean") this.preview.outline = p.outline;
      if (p.face === "side1" || p.face === "side2") this.preview.face = p.face;
      if (typeof p.autoRotate === "boolean") this.preview.autoRotate = p.autoRotate;
      if (isNum(p.bodyChangeCm) && p.bodyChangeCm >= BODY_CHANGE_CM[0] && p.bodyChangeCm <= BODY_CHANGE_CM[1]) this.preview.bodyChangeCm = round1(p.bodyChangeCm);
    }
    const sc = snap.scan;
    if (isPlainObject(sc) && sc.status === "measured" && isPlainObject(sc.measured)) {
      const measured = {};
      for (const k of MEASUREMENT_KEYS.concat(["waistHeight", "hipHeight"])) if (isNum(sc.measured[k])) measured[k] = sc.measured[k];
      const strings = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, 20) : []);
      this.scan = {
        status: "measured", confidence: ["good", "check", "poor"].includes(sc.confidence) ? sc.confidence : null,
        figureConfidence: isPlainObject(sc.figureConfidence) ? Object.fromEntries(Object.entries(sc.figureConfidence).filter(([, v]) => typeof v === "string")) : {},
        notes: strings(sc.notes), warnings: strings(sc.warnings), measured,
        waistY: isNum(sc.waistY) ? sc.waistY : undefined, hipY: isNum(sc.hipY) ? sc.hipY : undefined,
      };
    }
    this.commit(change, r.derived);
    if (this.preview.bodyChangeCm) this.setPreview({ bodyChangeCm: this.preview.bodyChangeCm });
    return { ok: true, wantsScanBody: snap.useScanBody === true && this.measurementSource === "scan" && this.scan.status === "measured" };
  }

  /** Saved pieces that could not be drafted for the body, checked. */
  checkSetAside(list) {
    return list.slice(0, MAX_MODULES).map((x) => (isPlainObject(x) && typeof x.name === "string" && typeof x.reason === "string" ? { module: this.checkSavedModule(x.module), name: x.name.slice(0, 120), reason: x.reason.slice(0, 600) } : null)).filter((x) => x && x.module);
  }

  /** The steps Undo and Redo go over, from a snapshot: every piece and size checked like the outfit's own; a step that does not pass is left out with those behind it. */
  checkSteps(snap) {
    const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);
    const pieces = list(snap.stepPieces, 4000).map(() => undefined);
    const piece = (x) => { if (!Number.isInteger(x)) return this.checkSavedModule(x); if (pieces[x] === undefined) pieces[x] = x in pieces ? this.checkSavedModule(snap.stepPieces[x]) : null; return pieces[x]; };
    const sizeOf = (v) => {
      const m = isPlainObject(v) && isPlainObject(v.measurements) ? this.checkMeasurements(v.measurements, {}, { all: true }) : null;
      const f = m && m.ok && isPlainObject(v.fit) ? this.checkFit({ mode: v.fit.mode, ...(v.fit.mode === "band" ? { band: v.fit.band } : {}) }) : null;
      if (!f || !f.ok) return null;
      const body = restoredBody(v.body);
      return { measurements: m.measurements, fit: f.fit, body, source: ["starter", "manual", "scan"].includes(v.source) || (v.source === "described" && body) ? v.source : "manual", useScanBody: v.useScanBody === true };
    };
    const step = (e) => {
      if (!isPlainObject(e) || !STEPS.includes(e.op) || !isPlainObject(e.before)) return null;
      const b = e.before, faces = isPlainObject(b.faces) ? checkFaceChoice(b.faces, this.faces) : null, size = sizeOf(b.size), modules = list(b.modules, MAX_MODULES).map(piece);
      if (modules.includes(null)) return null;
      return {
        op: e.op, uid: typeof e.uid === "string" ? e.uid : null, ...(typeof e.request === "string" && e.request.length <= 120 ? { request: e.request } : {}),
        before: {
          modules, available: list(b.available, MAX_SHELF).map(piece).filter(Boolean),
          ...(Array.isArray(b.makes) ? { makes: this.checkMakes(b.makes) } : {}),
          ...(b.lookId === null || /^[\w-]{1,48}$/.test(b.lookId || "") ? { lookId: b.lookId } : {}),
          ...(faces && faces.ok ? { faces: faces.faces } : {}), ...(size ? { size } : {}), ...(Array.isArray(b.setAside) ? { setAside: this.checkSetAside(b.setAside) } : {}),
        },
      };
    };
    const steps = (v) => { const out = list(v, 1e4).slice(-MAX_UNDO).map(step); return out.slice(out.lastIndexOf(null) + 1); };
    return { assemblyUndo: steps(snap.assemblyUndo), assemblyRedo: steps(snap.assemblyRedo) };
  }

  /**
   * A saved outfit piece, checked like a new one: its options or cut, and its cloth (the colour form
   * or a Remnant Room fabric {fabric, colour}; an old save with colours only loads as it was). A piece
   * saved from one of the two retired partner sites comes back as the capsule piece it was cut
   * from (RETIRED_PIECES); any other partner piece is left out quietly.
   */
  checkSavedModule(x) {
    const migrated = this.migrateRetired(x);
    const m = migrated ? migrated.module : this.checkSavedPiece(x);
    if (!m) return null;
    // the piece's identity: its uid, which face is out, one face or two, its name and where it came from
    const id = {};
    if (typeof x.uid === "string" && /^[\w-]{1,48}$/.test(x.uid)) id.uid = x.uid;
    if (x.reversible === false && !migrated) id.reversible = false;
    if (x.faceOut === "side2" && x.reversible !== false) id.faceOut = "side2";
    if (typeof x.name === "string" && x.name.trim()) id.name = plain(x.name, 60);
    if (typeof x.pieceId === "string" && /^[\w-]{1,40}$/.test(x.pieceId)) id.pieceId = x.pieceId;
    if (["designed", "capsule", "studio"].includes(x.origin)) id.origin = x.origin;
    if (migrated) Object.assign(id, { name: migrated.name, pieceId: migrated.uid, origin: "capsule" });
    if (BAND_IDS.includes(x.band)) id.band = x.band;
    // who chose its cloth (js/stylist.js): the visitor, a palette they asked for, the stylist or the maker
    if (typeof x.chosen === "string" && /^(?:visitor|stylist|maker|sample|palette:[a-z-]{1,24})$/.test(x.chosen)) id.chosen = x.chosen;
    return withIdentity({ ...m, ...id });
  }

  /**
   * A saved piece from a retired partner site, as its capsule piece: {uid, name, module} or null.
   * Its saved colours are kept when both faces are capsule palette colours (a Camel bell sleeve
   * comes back Camel); otherwise it takes the capsule piece's own crepe.
   */
  migrateRetired(x) {
    if (!isPlainObject(x) || !isPlainObject(x.source)) return null;
    const uid = Object.hasOwn(RETIRED_PIECES, x.source.pieceId) ? RETIRED_PIECES[x.source.pieceId] : null;
    const p = uid && pieceByUid(uid);
    if (!p) return null;
    const v = validateCut(p.kind, clone(p.cut));
    if (!v.ok) return null;
    let faces = clone(p.faces);
    const src = x.source.faces;
    const hexId = (f) => {
      const hex = isPlainObject(f) && Array.isArray(f.colors) && typeof f.colors[0] === "string" ? f.colors[0].toUpperCase() : null;
      const c = hex && FACE_COLOURS.find((y) => y.hex.toUpperCase() === hex);
      return c ? c.id : null;
    };
    if (isPlainObject(src) && hexId(src.side1) && hexId(src.side2)) {
      const kept = checkFaceChoice({ side1: { colour: hexId(src.side1) }, side2: { colour: hexId(src.side2) } }, faces, { design: true });
      if (kept.ok) faces = kept.faces;
    }
    return {
      uid, name: p.name,
      module: { kind: p.kind, options: { ...MODULES[p.kind].defaults, ...deriveOptions(p.kind, v.cut) }, cut: v.cut, drape: DRAPES.includes(p.drape) ? p.drape : "medium", faces, look: null, piece: null },
    };
  }

  /** The piece part of a saved module (checkSavedModule adds its identity). */
  checkSavedPiece(x) {
    if (!isPlainObject(x)) return null;
    // a piece from a retired partner site that is not a capsule piece: left out
    if (x.source != null) return null;
    if (x.cut != null) {
      // a designed piece: its cut is checked again by the design spec, its options derived again
      if (!Object.hasOwn(MODULES, x.kind)) return null;
      const v = validateCut(x.kind, x.cut);
      if (!v.ok) return null;
      let faces = null;
      if (x.faces != null) { const f = checkFaceChoice(x.faces, this.faces, { design: true }); if (f.ok) faces = f.faces; }
      return {
        kind: x.kind, options: { ...MODULES[x.kind].defaults, ...deriveOptions(x.kind, v.cut) }, cut: v.cut,
        drape: DRAPES.includes(x.drape) ? x.drape : "medium", faces,
        look: typeof x.look === "string" && /^[\w-]{1,40}$/.test(x.look) ? x.look : null,
        piece: Number.isInteger(x.piece) ? x.piece : null,
        ...checkCutWith(x),
      };
    }
    const c = this.checkModule({ kind: x.kind, options: x.options });
    if (!c.ok) return null;
    let faces = null;
    if (x.faces != null) { const f = checkFaceChoice(x.faces, this.faces); if (f.ok) faces = f.faces; }
    return { kind: c.kind, options: c.options, faces };
  }

  /**
   * The design part of a snapshot: looks and the options set are checked again by the design spec
   * (looks.js), the intent and selection against what exists. Anything that fails is left out.
   */
  restoreDesign(snap, modules) {
    const looks = Array.isArray(snap.looks) ? snap.looks.slice(-8).map(checkSavedLook).filter(Boolean) : [];
    this.looks = looks;
    const ids = new Set(looks.map((l) => l.id));
    this.lookId = typeof snap.lookId === "string" && ids.has(snap.lookId) && modules.some((m) => m.look === snap.lookId) ? snap.lookId : null;
    this.optionsSet = checkSavedOptions(snap.optionsSet);
    this.designIntent = INTENTS.includes(snap.designIntent) ? snap.designIntent : "create";
    const sel = snap.selection;
    this.selection = isPlainObject(sel) ? {
      lookId: typeof sel.lookId === "string" && ids.has(sel.lookId) ? sel.lookId : null,
      pieceIndex: Number.isInteger(sel.pieceIndex) && sel.pieceIndex >= 0 && sel.pieceIndex < modules.length ? sel.pieceIndex : null,
    } : null;
    if (this.selection && this.selection.lookId === null && this.selection.pieceIndex === null) this.selection = null;
  }

  /** Show a re-measured scan (restored with the page) in the preview, as it was before, without touching the measurements. */
  restoreScanBody(result) {
    if (!result || !result.ok || this.measurementSource !== "scan") return false;
    this.holdScanResult(result);
    if (!this.scanMesh) return false;
    this.scanBodyCount += 1;
    this.scanBody = { id: this.scanBodyCount, mesh: this.scanMesh, waistY: this.scan.waistY, hipY: this.scan.hipY, measured: { ...this.scan.measured } };
    this.useScanBody = true;
    this.version += 1;
    this.emit();
    return true;
  }

  // ---------- designing (final plan sections 4.1, 6 and 7) ----------

  /** The band the design rules size the sleeve and leg joins at. */
  designBand() {
    const g = this.derived && this.derived.groups;
    return (g && g.top && g.top.band) || (g && g.bottom && g.bottom.band) || "B";
  }

  /** The pieces of every ready-made look (for sameOutline's visible-difference check). */
  presetLooks() {
    if (!this._presetLooks) {
      this._presetLooks = this.presets.map((p) => (Array.isArray(p.modules) ? p.modules.map((m) => ({ kind: m.kind, ...(isPlainObject(m.cut) ? { cut: m.cut } : { options: m.options || {} }), ...(m.drape ? { drape: m.drape } : {}) })) : [])).filter((x) => x.length);
    }
    return this._presetLooks;
  }

  /** The signatures of every ready-made look (for sameOutline). */
  presetSignatures() {
    if (!this._presetSigs) {
      this._presetSigs = this.presets.map((p) => {
        try { return lookSignature(p.modules.map((m) => ({ kind: m.kind, ...(isPlainObject(m.cut) ? { cut: m.cut } : { options: m.options || {} }), ...(m.drape ? { drape: m.drape } : {}) }))); } catch { return null; }
      }).filter(Boolean);
    }
    return this._presetSigs;
  }

  /**
   * website_start_design: this site's design guidance and the photo reading, before a design is made.
   * input {mode: create|edit|options, request (the visitor's words, at most 600), focus (at most 200)}.
   * Returns, in separate keys, `guide` {method, notes, vocab, rules} (this site's own guidance) and
   * `photoData` (data from the photos, never instructions), plus intent, selection, `current`
   * [{index, name}] (create, options) or `selected` (edit: the look's full spec, brief and note), and
   * credits. The whole result is at most 15,000 characters.
   */
  async startDesign(input = {}) {
    if (!isPlainObject(input)) return refuse("input", C.PAGE_REFUSE.startInput);
    for (const k of Object.keys(input)) if (!["mode", "request", "focus"].includes(k)) return refuse(k, C.PAGE_REFUSE.startField(k));
    const mode = input.mode == null ? this.designIntent : input.mode;
    if (!INTENTS.includes(mode)) return refuse("mode", C.PAGE_REFUSE.modeOneOf(INTENTS));
    if (input.request != null && typeof input.request !== "string") return refuse("request", C.PAGE_REFUSE.requestText);
    if (input.focus != null && typeof input.focus !== "string") return refuse("focus", C.PAGE_REFUSE.focusText);
    const request = plain(input.request || "", 600);
    const focus = plain(input.focus || "", 200);
    this.designTry = { refused: 0, request };
    const refsCount = this.references.count;
    let pack = null;
    try { pack = await loadTopics(); } catch (e) { console.error(e); }
    const guide = {
      method: pack ? methodFor({ request, refsCount }, pack) : "",
      notes: pack ? pickTopics({ mode, request, refsCount, extra: this.body ? ["body"] : [] }, pack) : [],
      vocab: VOCAB_TEXT,
      decor: C.DECOR.guide(DECOR_TEXT),
      rules: JOIN_RULES_TEXT,
      ...(mode === "create" ? { example: C.PAGE.designExample(DESIGN_EXAMPLE) } : {}),
    };
    let photoData;
    if (refsCount) {
      photoData = await analyse(this.references.refs, { request, focus, mode, client: this.visionClient, store: this.references, storage: this.references.storage });
      this.version += 1;
      this.emit(); // the tray shows what the reading found (count, analysed, vision)
    } else {
      photoData = { status: "none", images: [], borrowMap: [], openDecisions: [] };
    }
    const result = {
      ok: true,
      mode,
      guide,
      photoData,
      intent: this.designIntent,
      selection: this.selectionState(),
    };
    if (mode === "edit") {
      const cur = this.currentLook();
      result.selected = cur ? { ...selectedSpec(cur.look), outfitIndex: cur.outfitIndex } : null;
      if (!cur) result.hint = C.PAGE.noLookToEdit;
    } else {
      result.current = this.modules.map((m, i) => ({ index: i, name: this.nameOf(m) }));
      // (one model left to itself draws the same outline every time: each new design is dealt its own to start from)
      result.start = { ...dealStart(request, this.looks), how: C.PAGE.startShape };
    }
    if (mode === "options" && this.optionsSet) result.lastOptions = this.optionsSet.looks.map((L) => ({ n: L.n, name: L.name, direction: L.direction }));
    result.measured = this.hasMeasured();
    if (this.body) result.figure = { said: sayBody(this.body), tips: tipsFor(this.body) };
    result.credits = DESIGN_CREDITS;
    return fitStartDesign(result, START_DESIGN_MAX, { refsCount });
  }

  /**
   * website_make_design: put a design on the figure. input {mode, scope, design (a JSON string)}.
   * create replaces the outfit except `keep`; edit applies patches (or develops option n) within the
   * scope; options stores 2 or 3 looks without changing the stage. Refusals are {ok:false, field, reason}
   * and change nothing. After SHORT_AFTER refused tries at one new design, the refusal also offers the short
   * form (short-design.js), and only then is a design in that form taken.
   */
  makeDesign(input = {}) {
    if (!isPlainObject(input) || input.mode !== "create") return this.drawDesign(input);
    const { refused, request } = this.designTry;
    const short = refused >= SHORT_AFTER && isShortDesign(input.design) ? wholeDesign(input.design, { request, note: C.PAGE.shortNote }) : null;
    const r = this.drawDesign(short ? { ...input, design: short.design } : input);
    if (r.ok) {
      this.designTry = { refused: 0, request: "" };
      return short ? { ...r, warnings: [...(r.warnings || []), ...short.warnings, C.PAGE.shortDrawn] } : r;
    }
    this.designTry = { refused: refused + 1, request };
    return refused + 1 >= SHORT_AFTER ? { ...r, reason: `${r.reason} ${C.PAGE.shortOffer(SHORT_FORM)}` } : r;
  }

  /** One try at a design in the whole form: what makeDesign does, without counting tries. */
  drawDesign(input = {}) {
    if (!isPlainObject(input)) return refuse("design", C.PAGE_REFUSE.designInput);
    for (const k of Object.keys(input)) if (!["mode", "scope", "design"].includes(k)) return refuse(k, C.PAGE_REFUSE.designField(k));
    const { mode } = input;
    const cur = this.currentLook();
    const { design: asked, scope } = this.withNewPieces(input, cur);
    const shop = designFabrics(asked, cur ? cur.look.pieces : []);
    if (!shop.ok) return refuse(shop.field, shop.reason);
    const design = shop.design;
    const ctx = {
      current: cur ? { pieces: cur.look.pieces } : null,
      currentModules: this.modules.map((m, i) => ({ index: i, kind: m.kind })),
      options: this.optionsSet ? { looks: this.optionsSet.looks } : null,
      refsCount: this.references.count,
      measurements: this.measurements,
      band: this.designBand(),
      previousSignature: cur ? cur.look.signature : null,
      presetSignatures: this.presetSignatures(),
      presetLooks: this.presetLooks(),
      photosRead: this.references.count > 0 && this.references.vision === "ok",
    };
    const v = validateDesign(mode, scope, design, ctx);
    if (!v.ok) return refuse(v.field, v.reason);
    const warnings = [...(v.warnings || [])];
    const clamps = [...(v.clamps || [])];

    if (v.mode === "options") {
      const set = makeOptionsSet(v.looks);
      this.optionsSet = set;
      this.version += 1;
      this.emit();
      return {
        ok: true, mode: "options", set: set.setId,
        looks: set.looks.map((L) => ({ n: L.n, name: L.name, direction: L.direction, describe: L.describe, terms: L.terms, signature: L.signature })),
        clamps, warnings, shown: "options",
      };
    }

    let modules, look, change;
    if (v.mode === "create") {
      look = makeLook({ ...v.look, mode: "create", scope: "new", parent: cur && cur.look.id ? cur.look.id : null });
      // kept pieces stay as they are, but are not part of the new look
      const added = look.pieces.map((p) => p.kind), kept = v.keep.map((i) => this.setBeside(this.modules[i], added));
      modules = [...kept, ...modulesForLook(look, this.faces)];
      change = { setAside: [], assemblyUndo: this.undoWith("design") };
      // a new design is the visitor's own: the prepared example ends
      this.sample = { ...this.sample, active: false, id: null };
    } else {
      const base = v.option !== undefined ? this.optionsSet.looks[v.option - 1] : cur ? cur.look : null;
      const brief = mergeBrief(base && base.brief, v.design.brief);
      look = makeLook({ ...v.look, name: v.look.name || (base && base.name) || undefined, brief, mode: "edit", scope: v.scope, parent: cur && cur.look.id ? cur.look.id : null, option: v.option !== undefined ? v.option : null });
      const inLook = (m) => (cur && cur.look.id ? m.look === cur.look.id : true);
      modules = [];
      if (v.option === undefined && cur && (v.level === "colour" || v.level === "none")) {
        // a colour-only edit keeps the cut: the outfit's own modules stay exactly as they were (a legacy
        // preset or a piece added by hand keeps its Standard drafter), and only their faces change
        const facesOf = new Map(look.pieces.map((p) => [p.kind, p.faces]));
        const facesBefore = new Map(cur.look.pieces.map((p) => [p.kind, JSON.stringify(p.faces || null)]));
        for (const m of this.modules) {
          if (!inLook(m)) { modules.push(m); continue; }
          // a piece whose faces the edit did not change keeps its own (null still follows the studio cloth)
          const next = facesOf.get(m.kind);
          const changed = next !== undefined && JSON.stringify(next || null) !== facesBefore.get(m.kind);
          const f = changed ? facesOver(next, this.faces) : null;
          modules.push({ ...m, faces: f || m.faces, look: look.id });
        }
      } else {
        // a piece recut by the edit stays the same piece: it keeps its uid, which face is out, its
        // name and where it came from (matched by kind, in order), so the stage restyles it in place
        const was = this.modules.filter(inLook);
        const fresh = modulesForLook(look, this.faces).map((f) => {
          const i = was.findIndex((w) => w.kind === f.kind);
          if (i < 0) return f;
          const [w] = was.splice(i, 1);
          const keep = { uid: w.uid };
          for (const k of ["name", "pieceId", "origin"]) if (w[k] !== undefined) keep[k] = w[k];
          // a one-faced piece stays one-faced when it is recut
          if (w.reversible === false) keep.reversible = false;
          if (f.reversible !== false && w.reversible !== false && w.faceOut === "side2") keep.faceOut = "side2";
          return { ...f, ...keep };
        });
        let placed = false;
        for (const m of this.modules) {
          if (!inLook(m)) { modules.push(m); continue; }
          if (!placed) { modules.push(...fresh); placed = true; }
        }
        if (!placed) modules.push(...fresh);
      }
      // the edit keeps each piece's Remnant Room fabric where it left the face alone (keepShopCloth)
      modules = this.keepShopCloth(modules, look.id);
      change = { assemblyUndo: this.undoWith(v.level === "colour" ? "colour" : "edit") };
      // under a piece selection, a narrow edit to other pieces is applied, and said
      const selPiece = this.selectionState() && this.selectionState().piece;
      if (Number.isInteger(selPiece) && ["proportion", "detail", "colour"].includes(v.scope)) {
        const parsed = (() => { try { return JSON.parse(design); } catch { return {}; } })();
        const others = (Array.isArray(parsed.patches) ? parsed.patches : []).filter((p) => p && Number.isInteger(p.index) && p.index !== selPiece);
        if (others.length) warnings.push(C.PAGE.sampleSetPieces(selPiece, others.map((p) => p.index)));
      }
    }
    if (modules.length > MAX_MODULES) return refuse("design.pieces", C.PAGE_REFUSE.designTooMany(MAX_MODULES, modules.length));
    // the Remnant Room fabrics the design named: a base added under a length comes in the length's fabric
    if (shop.cloth.size) modules = modules.map((m) => {
      const own = m.look === look.id ? shop.cloth.get(m.kind) || (mode === "create" ? shop.cloth.get({ "skirt-base": "skirt-length", "shorts-base": "trouser-leg", bodice: "sleeve" }[m.kind]) : null) : null;
      const c = own ? checkFaceChoice(own, m.faces || this.faces, { design: true }) : null;
      return c && c.ok ? { ...m, faces: c.faces } : m;
    });
    let r = this.compute({ modules });
    // sleeves on a top with nothing to zip them to (a kept one, most often): the visitor's own top gets a shoulder, another designer's stays as it is
    const bare = r.ok ? bareUnderSleeves(modules, r.derived) : -1;
    if (bare >= 0) {
      const ready = recutForSleeves(modules[bare]);
      if (!ready) return refuse(v.mode === "create" ? "design.keep" : "design.pieces", this.noZipReason(modules[bare]));
      modules = modules.map((m, i) => (i === bare ? ready.module : m));
      clamps.push(C.PAGE.topReady(bare, ready.armlets));
      r = this.compute({ modules });
    }
    if (!r.ok) return refuse(r.field && r.field !== "modules" ? r.field : "design", r.reason);
    // the history keeps the look's fabrics beside its palette faces, so it comes back in them (selectLook)
    const cloth = lookClothOf(modules.filter((m) => m.look === look.id), this.faces);
    if (cloth) look.cloth = cloth;
    const looks = pushLook(this.looks, look);
    const sel = this.selection ? { lookId: look.id, pieceIndex: null } : null;
    this.slideSleeves(modules);
    this.commit({ ...change, modules, looks, lookId: look.id, selection: sel }, r.derived);
    const idx = modules.map((m, i) => (m.look === look.id ? i : -1)).filter((i) => i >= 0);
    const drafts = idx.map((i) => this.derived.drafts[i]);
    const pattern = lookPattern(drafts, { measured: this.hasMeasured() });
    return {
      ok: true,
      look: { id: look.id, name: look.name, mode: look.mode, scope: look.scope, ...(look.option ? { option: look.option } : {}), signature: look.signature },
      pieces: look.pieces.map((p, i) => ({
        index: i, outfitIndex: idx[i], kind: p.kind, describe: look.describe[i],
        status: pattern.pieces[i] ? pattern.pieces[i].status : null,
        concept: pattern.pieces[i] ? pattern.pieces[i].concept : [],
      })),
      pattern: pattern.text,
      terms: look.terms,
      ...(v.level ? { level: v.level } : {}),
      clamps,
      warnings,
      ...(v.sameOutline ? { sameOutline: true } : {}),
      shown: "stage",
    };
  }

  /**
   * A design edit's modules with each piece's Remnant Room fabric kept (round 4, FAB). The design spec
   * reads and writes palette colours only (designFaces), so a piece of the look rebuilt by the edit
   * comes back in the palette colour its fabric stands for; every face the edit left as it was (the
   * same palette colour, print and finish) is the piece's fabric again (withShopCloth), with its width,
   * metres and price. A face the design changed is the design's: a deliberate change of cloth always
   * wins. Pieces are matched by uid (an edit keeps each recut piece's uid); a new piece has no fabric.
   */
  keepShopCloth(modules, lookId) {
    const before = new Map(this.modules.map((m) => [m.uid, m]));
    return modules.map((m) => {
      const was = m.look === lookId ? before.get(m.uid) : null;
      const cloth = was ? shopCloth(was.faces || this.faces) : null;
      if (!cloth) return m;
      const faces = withShopCloth(m.faces, cloth);
      return faces === m.faces ? m : { ...m, faces };
    });
  }

  /**
   * make_design's input with a piece the design adds to the outfit on the mannequin (design-spec addToLook): {design, scope}. A new
   * piece that names no cloth is cut in the cloth of the piece it zips onto, its Remnant Room fabric included; so is one designed
   * beside kept pieces.
   */
  withNewPieces(input, cur) {
    const same = { design: input.design, scope: input.scope };
    let d; try { d = JSON.parse(input.design); } catch { return same; }
    if (!isPlainObject(d) || !cur) return same;
    const real = (m, faces) => ({ ...(faces || {}), ...Object.fromEntries(FACE_SIDES.map((side) => [side, (m.faces || this.faces)[side]]).filter(([, f]) => f && f.fabric).map(([side, f]) => [side, { fabric: f.fabric, colour: f.colour }])) });
    if (input.mode === "edit" && d.option === undefined) {
      const more = addToLook(d, cur.look.pieces.map((p, i) => ({ ...p, faces: real(this.modules[cur.outfitIndex[i]], p.faces) })), input.scope);
      return more ? { design: JSON.stringify(more.raw), scope: more.scope } : same;
    }
    if (input.mode === "create" && Array.isArray(d.keep) && Array.isArray(d.pieces)) {
      let dressed = false;
      const pieces = d.pieces.map((p) => {
        const on = isPlainObject(p) && !(isPlainObject(p.faces) && p.faces.side1) && this.modules.find((m, i) => d.keep.includes(i) && m.kind === baseOf(p.kind));
        if (!on) return p;
        dressed = true;
        const { decor, ...cloth } = real(on, designFaces(on.faces || this.faces));
        return { ...p, faces: { ...cloth, ...(isPlainObject(p.faces) ? p.faces : {}) } };
      });
      if (dressed) return { design: JSON.stringify({ ...d, pieces }), scope: input.scope };
    }
    return same;
  }

  /** The New look / Edit this look / Options control. */
  setDesignIntent(intent) {
    if (!INTENTS.includes(intent)) return refuse("intent", C.PAGE_REFUSE.intentOneOf(INTENTS));
    this.designIntent = intent;
    this.version += 1;
    this.emit();
    return { ok: true, designIntent: intent };
  }

  /**
   * Select a look in the history and/or a piece of the outfit: {lookId, pieceIndex}. A look that is
   * not on the stage is put on it first (selectLook). null clears the selection.
   */
  select(sel) {
    if (sel === null) { this.selection = null; this.version += 1; this.emit(); return { ok: true, selection: null }; }
    if (!isPlainObject(sel)) return refuse("selection", C.PAGE_REFUSE.selectionShape);
    for (const k of Object.keys(sel)) if (k !== "lookId" && k !== "pieceIndex") return refuse(k, C.PAGE_REFUSE.selectionField(k));
    if (sel.lookId != null && sel.lookId !== this.lookId) {
      const r = this.selectLook(sel.lookId);
      if (!r.ok) return r;
    }
    let pieceIndex = null;
    if (sel.pieceIndex != null) {
      const i = this.checkIndex(sel.pieceIndex);
      if (!i.ok) return i;
      pieceIndex = sel.pieceIndex;
    }
    this.selection = { lookId: this.lookId, pieceIndex };
    this.version += 1;
    this.emit();
    return { ok: true, selection: this.selectionState() };
  }

  /** Put a look from the history back on the stage, in its own faces. */
  selectLook(lookId) {
    const look = this.looks.find((l) => l.id === lookId);
    if (!look) return refuse("lookId", C.PAGE_REFUSE.noLook(lookId, this.looks.map((l) => l.id)));
    if (look.id === this.lookId && this.modules.some((m) => m.look === look.id)) return { ok: true, look: { id: look.id, name: look.name } };
    const cur = this.currentLook();
    const inLook = (m) => (cur && cur.look.id ? m.look === cur.look.id : true);
    const fresh = modulesForLook(look, this.faces);
    const modules = [];
    let placed = false;
    for (const m of this.modules) {
      if (!inLook(m)) { modules.push(m); continue; }
      if (!placed) { modules.push(...fresh); placed = true; }
    }
    if (!placed) modules.push(...fresh);
    if (modules.length > MAX_MODULES) return refuse("lookId", C.PAGE_REFUSE.lookTooMany(modules.length, MAX_MODULES));
    const r = this.compute({ modules });
    if (!r.ok) return r;
    this.commit({ modules, lookId: look.id, assemblyUndo: this.undoWith("open") }, r.derived);
    return { ok: true, look: { id: look.id, name: look.name } };
  }

  /**
   * Drafts of a look's pieces as the 3D preview wants them, without changing the stage: for the options
   * strip (neutral: true, every piece in NEUTRAL_FACES, the same mannequin) and the Lookbook.
   * pieces: design pieces, or an options look number (1-3), or omitted for the look on the stage.
   */
  lookPreviewDrafts(which, { neutral = false } = {}) {
    let pieces;
    if (Number.isInteger(which)) {
      const L = this.optionsSet && this.optionsSet.looks[which - 1];
      if (!L) return [];
      pieces = L.pieces;
    } else if (Array.isArray(which)) pieces = which;
    let cloth = [];
    if (!Number.isInteger(which) && !Array.isArray(which)) { const cur = this.currentLook(); pieces = cur ? cur.look.pieces : []; cloth = (cur && cur.look.cloth) || []; }
    if (!pieces.length) return [];
    const mods = pieces.map((p, i) => moduleFromPiece(p, i, null, this.faces, cloth[i] || null));
    const faces = neutral ? { side1: faceSpec(NEUTRAL_FACES.side1, "side1"), side2: faceSpec(NEUTRAL_FACES.side2, "side2") } : null;
    return this.previewDrafts(mods, { faces });
  }

  // ---------- assembly: pieces on and off the figure (BUILD C6, PLAN §5.1) ----------

  /**
   * The one entry point for how a look is worn: input {do, piece, with, name}, with do one of
   * attach, remove, swap, reverse, undo, redo, save, open (each verb takes only its own fields:
   * assembly.js VERB_FIELDS). `piece` names a piece by uid, name, or its number in the outfit;
   * attach and swap's `with` take a piece under Can attach (page.available). Returns
   * {ok, changed:[uid], message, kind:"styling"} or a refusal {ok:false, reason, code?, field?,
   * changed:[], kind:"styling"} that changes nothing. The camera, the figure and every other
   * piece stay as they are; assembly never makes a design version. undo and redo step back and forward
   * through every change made to the outfit and to the size, designs too.
   */
  assemble(input) {
    const no = (field, reason, code) => ({ ok: false, reason, ...(code ? { code } : {}), ...(field ? { field } : {}), changed: [], kind: "styling" });
    if (!isPlainObject(input)) return no("do", C.ASSEMBLE_INPUT.notObject);
    const verb = input.do;
    if (!VERBS.includes(verb)) return no("do", C.ASSEMBLE_INPUT.badDo);
    for (const k of Object.keys(input)) {
      if (k !== "do" && !VERB_FIELDS[verb].includes(k)) return no(k, C.ASSEMBLE_INPUT.field(k, verb, VERB_FIELDS[verb]));
    }
    const { piece, with: other, name } = input;
    switch (verb) {
      case "attach": return this.attachPiece(piece, no);
      case "remove": return this.removePiece(piece, no);
      case "swap": return this.swapPiece(piece, other, no);
      case "reverse": return this.reversePiece(piece, no);
      case "undo": case "redo": return this.travel(verb, no);
      case "save": return this.saveLook(name, no);
      case "open": return this.openLook(name, no);
      default: return no("do", C.ASSEMBLE_INPUT.badDo);
    }
  }

  /** The worn module a piece reference names (uid, name, pieceId or outfit number), or null. */
  findPiece(ref, list = this.modules) {
    if (Number.isInteger(ref)) return list === this.modules ? this.modules[ref] || null : null;
    if (typeof ref !== "string" || !ref.trim()) return null;
    const t = ref.trim();
    const low = t.toLowerCase();
    return list.find((m) => m.uid === t) || list.find((m) => m.pieceId === t)
      || list.find((m) => this.nameOf(m).toLowerCase() === low) || null;
  }

  /** The band a worn piece is drafted at (for a piece cut for one band). */
  bandOfModule(m) {
    const i = this.modules.indexOf(m);
    const d = this.derived && i >= 0 ? this.derived.drafts[i] : null;
    return d && d.fitMode === "band" ? d.band : null;
  }

  /** How the stage draws a piece: the stage's own word when it has told the page, else "full". */
  renderingFor(m) {
    const r = typeof this.renderingOf === "function" ? this.renderingOf(m.uid, m.kind) : null;
    return typeof r === "string" && r ? r : "full";
  }

  /**
   * May q go on now? The base it zips onto must provide its join as drafted (the waistcoat has no
   * sleeve zip: "missing-join"); then the assembly rules (assembly.js canAttach) in their order.
   */
  canAttachHere(q, ctx = {}) {
    const k = baseOf(q && q.kind);
    if (k) {
      const others = this.modules.filter((m) => ctx.replacing == null || m.uid !== ctx.replacing);
      const base = others.findLast((m) => m.kind === k);
      const i = base ? this.modules.indexOf(base) : -1;
      const d = i >= 0 && this.derived ? this.derived.drafts[i] : null;
      if (d && Array.isArray(d.joins)) {
        const id = joinOf(q.kind);
        const has = d.joins.some((j) => j.side === "provides" && j.join === id && joinCount(d, j) > 0);
        if (!has && !(id === "sleeve" && recutForSleeves(base))) return { ok: false, code: "missing-join", reason: this.noZipReason(base) };
      }
    }
    return canAttach(q, this.modules, { ...ctx, bandOf: (x) => this.bandOfModule(x), nameOf: (x) => this.nameOf(x) });
  }

  noZipReason(m) {
    return (m.pieceId || m.uid) === "n-waistcoat" ? C.REFUSE["missing-join"] : C.REFUSE.noSleeveZip(this.nameOf(m));
  }

  /** Commit an assembly change: {modules, available} plus the undo entry; nothing else moves. */
  commitAssembly(op, next, { uid = null } = {}) {
    if (next.modules.length > MAX_MODULES) return { ok: false, reason: C.ASSEMBLE_INPUT.tooMany(MAX_MODULES), field: "piece", changed: [], kind: "styling" };
    let r = this.compute({ modules: next.modules });
    // sleeves going onto a sleeveless top of the visitor's own: the top is cut again with a shoulder (canAttachHere let them)
    const bare = r.ok ? bareUnderSleeves(next.modules, r.derived) : -1, ready = bare >= 0 ? recutForSleeves(next.modules[bare]) : null;
    if (ready) {
      next = { ...next, modules: next.modules.map((m, i) => (i === bare ? ready.module : m)) };
      r = this.compute({ modules: next.modules });
    }
    if (!r.ok) return { ok: false, reason: r.reason, field: "piece", changed: [], kind: "styling" };
    const change = { modules: next.modules, available: next.available, ...(next.makes ? { makes: next.makes } : {}), ...("lookId" in next ? { lookId: next.lookId } : {}) };
    change.assemblyUndo = this.undoWith(op, this.moment(), uid);
    this.slide(op, next.modules);
    this.commit(change, r.derived);
    return { ok: true, ...(ready ? { said: C.ASSEMBLY.topReady(ready.armlets) } : {}) };
  }

  /** What slides on and off with the next commit, for the stage (K8: attach / remove / swap pass animate to setOutfit). */
  slide(op, modules) {
    const was = new Set(this.modules.map((m) => m.uid)); const now = new Set(modules.map((m) => m.uid));
    const motion = { attach: [...now].filter((u) => !was.has(u)), remove: [...was].filter((u) => !now.has(u)) };
    this.assemblyMotion = motion.attach.length || motion.remove.length ? { op, ...motion, version: this.version + 1 } : null;
  }

  /** Sleeves a design adds to a top that is on already slide up the arms: they are a piece of their own. */
  slideSleeves(modules) {
    const worn = new Set(this.modules.map((m) => m.kind)), attach = modules.filter((m) => m.kind === "sleeve").map((m) => m.uid);
    this.assemblyMotion = attach.length && worn.has("bodice") && !worn.has("sleeve") ? { op: "design", attach, remove: [], fade: true, version: this.version + 1 } : null;
  }

  /**
   * On an empty mannequin sleeves, a length or legs have nothing to zip to. Their base comes along: the
   * crew top, the mini or the shorts from under Can attach. null when a base is on, or none waits.
   */
  baseFor(kind) {
    const need = baseOf(kind);
    if (!need || this.modules.some((m) => slotOf(m.kind) === slotOf(need))) return null;
    const waiting = this.available.filter((q) => q.kind === need);
    return waiting.find((q) => ["n-tee", "n-mini", "n-shorts"].includes(q.uid)) || waiting[0] || null;
  }

  attachPiece(ref, no) {
    if (ref === undefined && this.available.length === 1) ref = this.available[0].uid;
    if (ref === undefined || ref === null || ref === "") return no("piece", this.available.length ? C.ASSEMBLE_INPUT.needPiece("attach") : C.ASSEMBLE_INPUT.noneWaiting);
    const p = this.findPiece(ref, this.available);
    if (!p && !this.findPiece(ref) && findMake(ref)) return this.makeFromOffcuts(findMake(ref), no);
    if (!p) return no("piece", this.findPiece(ref) ? C.ASSEMBLE_INPUT.alreadyOn(this.nameOf(this.findPiece(ref))) : C.ASSEMBLE_INPUT.noShelfPiece(ref));
    const first = this.baseFor(p.kind);
    const ok = first ? { ok: true } : this.canAttachHere(p);
    if (!ok.ok) return no("piece", ok.reason, ok.code);
    if (first) {
      const both = this.commitAssembly("attach", { modules: [...this.modules, first, p], available: this.available.filter((x) => x.uid !== p.uid && x.uid !== first.uid) }, { uid: p.uid });
      if (!both.ok) return both;
      return { ok: true, changed: [first.uid, p.uid], message: C.ASSEMBLY.attachWithBase(this.nameOf(p), this.nameOf(first), p.kind), kind: "styling" };
    }
    // a piece zipped onto a piece of the look on the stage becomes part of that look
    const base = this.modules.findLast((m) => m.kind === baseOf(p.kind));
    const match = this.clothToMatch(p, base);
    const joined = { ...p, ...(match ? { faces: match.faces } : {}), ...(base && base.look && base.look === this.lookId ? { look: base.look } : {}) };
    // an extension zipped on where one of its kind just came off (the assistant's remove + attach)
    const last = this.assemblyUndo[this.assemblyUndo.length - 1];
    const gone = last && last.op === "remove" ? last.before.modules.find((m) => m.uid === last.uid) : null;
    const newShape = !!(gone && baseOf(p.kind) && gone.kind === p.kind && gone.uid !== p.uid && base && last.before.modules.some((m) => m.uid === base.uid));
    const r = this.commitAssembly("attach", { modules: [...this.modules, joined], available: this.available.filter((x) => x.uid !== p.uid) }, { uid: p.uid });
    if (!r.ok) return r;
    const message = (newShape ? C.ASSEMBLY.attachNew(this.nameOf(p), p.kind) : C.ASSEMBLY.attach(this.nameOf(p), { kind: p.kind })) + (match ? ` ${C.ASSEMBLY.matched(base.kind, match.name)}` : "") + (r.said ? ` ${r.said}` : "");
    return { ok: true, changed: [p.uid], message, kind: "styling" };
  }

  /**
   * One of the studio's own sleeves, lengths or legs, still in the colours it comes in, zipped onto a piece the visitor designed:
   * {faces, name} in that piece's cloth (its embroidery stays its own), so white sleeves never land on a velvet gown. null
   * otherwise: a colour somebody chose stays, and so does the capsule on the capsule.
   */
  clothToMatch(p, base) {
    const own = p.origin === "capsule" ? pieceByUid(p.pieceId || p.uid) : null, cloth = base && (base.faces || this.faces);
    if (!own || !baseOf(p.kind) || !/^pc-/.test(base.uid || "") || !cloth || !cloth.side1) return null;
    if (FACE_SIDES.some((side) => { const f = (p.faces || {})[side] || {}; return f.fabric || f.colour !== own.faces[side].colour; }) || (p.faces || {}).decor) return null;
    const { decor, ...faces } = clone(cloth);
    return { faces, name: faceSpec(faces.side1, "side1").name };
  }

  /** The small things this look's offcuts give (offcut-makes.js): {made, canMake}, each with its cut list and its cloth. */
  offcutMakes() {
    const fab = this.derived && this.derived.fabric;
    return makesFrom(((fab && fab.left) || []).map((c) => ({ ...c, uids: c.of.map((i) => (this.modules[i] || {}).uid) })), this.makes);
  }

  /** Saved makes, checked: a known id, the cloth it is cut from, and the piece whose cloth that is. */
  checkMakes(list) {
    const ok = (x) => isPlainObject(x) && typeof x.id === "string" && findMake(x.id) && typeof x.key === "string" && x.key.length < 1200;
    return Array.isArray(list) ? list.slice(0, 9).filter(ok).map((x) => ({ id: findMake(x.id).id, key: x.key, cloth: plain(x.cloth, 60), uid: typeof x.uid === "string" ? x.uid.slice(0, 48) : "" })) : [];
  }

  /** The same for the agents, in a few words: the ids that fit, and what is made. */
  makesInWords() {
    const { made, canMake, best } = this.offcutMakes(), others = canMake.filter((m) => !best.some((b) => b.id === m.id)), left = (this.derived && this.derived.fabric && this.derived.fabric.left) || [];
    return { byFabric: left.map((c) => ({ fabric: c.name, offcutsCm: [...c.offcutsCm].sort((x, y) => y[0] * y[1] - x[0] * x[1]).slice(0, 4), makes: best.filter((m) => m.key === c.key).map((m) => m.id) })),
      canMake: best.map((m) => m.id), ...(others.length ? { orInstead: others.map((m) => m.id) } : {}), toMake: C.MAKES.toMake, ...(made.length ? { made: made.map((m) => ({ id: m.id, name: m.name, cloth: m.cloth, ...(m.fits ? {} : { note: C.MAKES.short }) })) } : {}) };
  }

  /** The made things that are worn, for the stage: [{id, faces, design}] (preview3d setAccessories). */
  wornMakes() {
    const left = (this.derived && this.derived.fabric && this.derived.fabric.left) || [];
    return this.offcutMakes().made.filter((m) => m.worn).map((m) => { const { faces, design } = this.clothOfMake(m.key, left); return { id: m.id, faces, design }; });
  }

  /** A made thing's cloth as the stage takes it: {faces, design}: design is the marketplace piece whose print the cloth carries. */
  clothOfMake(key, left = (this.derived && this.derived.fabric && this.derived.fabric.left) || []) {
    const c = left.find((q) => q.key === key); let face = c && c.face;
    if (!face) { try { face = JSON.parse(key); } catch { face = null; } }
    const m = c && this.modules[c.of[0]]; const mk = m && /^mk-(.+)-\d+$/.exec(m.uid || "");
    return { faces: { side1: face || {} }, shop: (c && c.shop) || null, design: mk && (m.faceOut === "side2" ? "side2" : "side1") === c.side ? mk[1] : null };
  }

  /** "Yes, make the scarf": one of the makes, cut from what this look's cloth leaves over. */
  makeFromOffcuts(m, no) {
    if (this.makes.some((x) => x.id === m.id)) return no("piece", C.MAKES.already(m.short));
    const { canMake } = this.offcutMakes(); const it = canMake.find((x) => x.id === m.id);
    if (!it) return no("piece", this.modules.length ? C.MAKES.tooSmall(m.short, canMake.map((x) => x.name)) : C.MAKES.nothingCut);
    const r = this.commitAssembly("attach", { modules: this.modules, available: this.available, makes: [...this.makes, { id: m.id, key: it.key, cloth: it.cloth, uid: it.uid }] }, { uid: m.id });
    if (!r.ok) return r;
    return { ok: true, changed: [m.id], message: C.MAKES.on(it), make: { id: it.id, name: it.name, cloth: it.cloth, cut: it.cut, finished: it.finished, notions: it.notions, how: it.how }, kind: "styling" };
  }

  removePiece(ref, no) {
    if (ref === undefined || ref === null || ref === "") return no("piece", C.ASSEMBLE_INPUT.needPiece("remove"));
    const m = this.findPiece(ref);
    const small = !m && findMake(ref);
    if (small && this.makes.some((x) => x.id === small.id)) {
      const r = this.commitAssembly("remove", { modules: this.modules, available: this.available, makes: this.makes.filter((x) => x.id !== small.id) }, { uid: small.id });
      return r.ok ? { ok: true, changed: [small.id], message: C.MAKES.off(small.short, small.worn), kind: "styling" } : r;
    }
    if (!m) return no("piece", C.ASSEMBLE_INPUT.noPiece(ref));
    // a base comes off with what zips onto it; everything goes under Can attach, cut and faces kept
    const off = [m, ...attachedTo(m, this.modules)];
    const ids = new Set(off.map((x) => x.uid));
    const r = this.commitAssembly("remove", { modules: this.modules.filter((x) => !ids.has(x.uid)), available: [...this.available, ...off] }, { uid: m.uid });
    if (!r.ok) return r;
    return { ok: true, changed: [...ids], message: C.ASSEMBLY.remove(this.nameOf(m), m.kind, off.slice(1).map((x) => this.nameOf(x))), kind: "styling" };
  }

  swapPiece(ref, withRef, no) {
    if (ref === undefined || ref === null || ref === "") return no("piece", C.ASSEMBLE_INPUT.needPiece("swap"));
    const m = this.findPiece(ref);
    if (!m) return no("piece", C.ASSEMBLE_INPUT.noPiece(ref));
    if (withRef === undefined || withRef === null || withRef === "") return no("with", C.ASSEMBLE_INPUT.needWith);
    const q = this.findPiece(withRef, this.available);
    if (!q) return no("with", C.ASSEMBLE_INPUT.noShelfPiece(withRef));
    // only like for like: sleeves for sleeves, a length for a length, legs for legs, a top for a top, a lower for a lower
    if (!canSwap(m, q)) return no("with", C.ASSEMBLE_INPUT.swapKinds(this.nameOf(m), this.nameOf(q)));
    const ok = canAttach(q, this.modules, { replacing: m.uid, bandOf: (x) => this.bandOfModule(x), nameOf: (x) => this.nameOf(x) });
    if (!ok.ok) return no("with", ok.reason, ok.code);
    const inPiece = m.look ? { ...q, look: m.look } : q;
    let modules = this.modules.map((x) => (x.uid === m.uid ? inPiece : x));
    let available = this.available.map((x) => (x.uid === q.uid ? m : x));
    // a base swapped for one without the zip its pieces need (the crew top's sleeves onto the
    // waistcoat, which has no sleeve zip): those pieces come off and wait under Can attach
    const off = [];
    const hung = attachedTo(m, this.modules);
    if (hung.length) {
      const trial = this.compute({ modules });
      const d = trial.ok ? trial.derived.drafts[modules.indexOf(inPiece)] : null;
      for (const a of hung) {
        const id = joinOf(a.kind);
        const has = d && Array.isArray(d.joins) && d.joins.some((j) => j.side === "provides" && j.join === id && joinCount(d, j) > 0);
        if (!has) off.push(a);
      }
      if (off.length) {
        const ids = new Set(off.map((x) => x.uid));
        modules = modules.filter((x) => !ids.has(x.uid));
        available = [...available, ...off];
      }
    }
    const r = this.commitAssembly("swap", { modules, available }, { uid: q.uid });
    if (!r.ok) return r;
    const message = C.ASSEMBLY.swap(this.nameOf(m), this.nameOf(q), q.kind) + (off.length ? ` ${C.ASSEMBLY.swapOff(this.nameOf(q), off.map((x) => this.nameOf(x)), off[0].kind)}` : "");
    return { ok: true, changed: [m.uid, q.uid, ...off.map((x) => x.uid)], message, kind: "styling" };
  }

  reversePiece(ref, no) {
    if (ref === undefined || ref === null || ref === "") return no("piece", C.ASSEMBLE_INPUT.needPiece("reverse"));
    const m = this.findPiece(ref);
    if (!m) return no("piece", C.ASSEMBLE_INPUT.noPiece(ref));
    if (m.reversible === false) return no("piece", C.REFUSE.oneFace, "one-face");
    const faceOut = m.faceOut === "side2" ? "side1" : "side2";
    const modules = this.modules.map((x) => (x.uid === m.uid ? { ...x, faceOut } : x));
    const r = this.commitAssembly("reverse", { modules, available: this.available }, { uid: m.uid });
    if (!r.ok) return r;
    const first = !this.reversedUids.has(m.uid);
    this.reversedUids.add(m.uid);
    const spec = this.facesOf(this.modules, this.faces, this.modules.findIndex((x) => x.uid === m.uid))[faceOut];
    return { ok: true, changed: [m.uid], faceOut, message: first ? C.ASSEMBLY.firstReverse(m.kind) : C.ASSEMBLY.reverse(C.faceOutName(spec)), kind: "styling" };
  }

  // ---------- back and forward through every change (Undo, Redo) ----------

  /** The outfit and the size it is shown in, as they are now: what Undo and Redo bring back. */
  moment() {
    const { modules, available, makes, faces, setAside, lookId, measurements, body, fit, useScanBody } = this;
    return { modules, available, makes, faces, setAside, lookId, look: this.looks.find((l) => l.id === lookId) || null, size: { measurements, source: this.measurementSource, body, fit, useScanBody } };
  }

  /** The undo stack with the outfit as it was before a change on top: `op` says what the change is (copy.js undoWhat). */
  undoWith(op, before = this.moment(), uid = null) {
    return pushUndo(this.assemblyUndo, { op, uid, ...(this.request ? { request: this.request } : {}), before }, MAX_UNDO);
  }

  /** What a change that says nothing itself does to the outfit or the size, as a step's name; null when nothing seen changes. */
  changes(change) {
    const differs = (k) => k in change && change[k] !== this[k] && JSON.stringify(change[k]) !== JSON.stringify(this[k]);
    if (differs("modules")) { const by = change.modules.length - this.modules.length; return "lookId" in change && change.lookId !== this.lookId ? "design" : by > 0 ? "attach" : by < 0 ? "remove" : "edit"; }
    return differs("faces") ? "colour" : differs("measurements") || differs("fit") ? "size" : differs("makes") ? "edit" : null;
  }

  /** One step back ("undo") or forward ("redo"). The step gone over waits on the other side. */
  travel(way, no) {
    const [from, to] = way === "undo" ? ["assemblyUndo", "assemblyRedo"] : ["assemblyRedo", "assemblyUndo"];
    const step = this[from].at(-1);
    if (!step) return no(null, way === "undo" ? C.ASSEMBLE_INPUT.nothingToUndo : C.ASSEMBLE_INPUT.nothingToRedo);
    const { before } = step, { size } = before, here = this.moment(), was = { body: this.body, figure: this.figure };
    if (size) { this.body = size.body; this.figure = size.body ? figureFor({ ...size.body, measured: size.measurements }).figure : {}; }
    const change = { modules: before.modules, available: before.available, ...Object.fromEntries(["makes", "faces", "setAside", "lookId"].filter((k) => k in before).map((k) => [k, before[k]])), ...(size ? { measurements: size.measurements, fit: size.fit } : {}) };
    const r = this.compute(change);
    if (!r.ok) { Object.assign(this, was); return no("piece", r.reason); }
    if (size) { this.measurementSource = size.source; this.useScanBody = !!size.useScanBody && !!this.scanBody; }
    // the look it was may have left the design history since (it keeps the last few)
    if (before.look && !this.looks.some((l) => l.id === before.look.id)) change.looks = pushLook(this.looks, before.look);
    if ("lookId" in change && change.lookId !== this.lookId) change.selection = null;
    const changed = [...new Set([...this.modules, ...before.modules].map((m) => m.uid))]
      .filter((u) => JSON.stringify(this.modules.find((m) => m.uid === u) || null) !== JSON.stringify(before.modules.find((m) => m.uid === u) || null));
    this.slide(way, before.modules);
    this.commit({ ...change, [from]: this[from].slice(0, -1), [to]: pushUndo(this[to], { ...step, before: here }, MAX_UNDO) }, r.derived);
    return { ok: true, changed, message: C.ASSEMBLY[way](C.ASSEMBLY[`${way}What`][step.op]), kind: "styling" };
  }

  /** Undo or Redo as the visitor means it: one request may have changed several things, so all of them go together. */
  stepRequest(way) {
    const next = () => this[way === "undo" ? "assemblyUndo" : "assemblyRedo"].at(-1) || {};
    const { request } = next();
    let r = this.assemble({ do: way });
    let n = 1;
    while (r.ok && request && next().request === request) { r = this.assemble({ do: way }); n += 1; }
    return r.ok && n > 1 ? { ...r, message: C.ASSEMBLY[`${way}Request`](n) } : r;
  }

  undoRequest() { return this.stepRequest("undo"); }

  redoRequest() { return this.stepRequest("redo"); }

  /** The saved looks in this browser (newest last). */
  savedLooks() { return readSaved(this.savedStores); }

  saveLook(name, no) {
    const cur = this.currentLook();
    // a capsule outfit's own name is what is worn (currentLook)
    const fallback = cur && (cur.look.id || this.isCapsuleOutfit()) ? cur.look.name : `Look ${this.savedLooks().length + 1}`;
    if (name != null && typeof name !== "string") return no("name", C.ASSEMBLE_INPUT.needName);
    const label = plain(name == null || !name.trim() ? fallback : name, 40) || fallback;
    const lookIds = new Set([...this.modules, ...this.available].map((m) => m.look).filter(Boolean));
    const record = {
      id: newLookId("sv"),
      name: label,
      savedAt: Date.now(),
      modules: this.modules.map(savedModule),
      available: this.available.map(savedModule),
      looks: this.looks.filter((l) => lookIds.has(l.id)),
      lookId: this.lookId,
      figure: { source: this.measurementSource === "starter" ? "sample" : this.measurementSource },
      shot: this.preview.shot,
    };
    const list = this.savedLooks().filter((x) => x.name !== label);
    const full = list.length >= MAX_SAVED;
    const next = [...list, record].slice(-MAX_SAVED);
    if (!writeSaved(next, this.savedStores)) return no(null, C.ASSEMBLE_INPUT.saveFailed);
    this.version += 1;
    this.emit();
    return { ok: true, changed: [], saved: { id: record.id, name: record.name }, message: full ? `${C.ASSEMBLY.save} ${C.ASSEMBLE_INPUT.savedFull(MAX_SAVED)}` : C.ASSEMBLY.save, kind: "styling" };
  }

  openLook(name, no) {
    const list = this.savedLooks();
    if (!list.length) return no("name", C.ASSEMBLE_INPUT.noSavedAtAll);
    if (typeof name !== "string" || !name.trim()) return no("name", C.ASSEMBLE_INPUT.needName);
    const t = name.trim();
    const rec = list.find((x) => x.id === t) || list.findLast((x) => typeof x.name === "string" && x.name.toLowerCase() === t.toLowerCase());
    if (!rec) return no("name", C.ASSEMBLE_INPUT.noSaved(t));
    // every piece is checked again, like a piece restored with the page
    const skipped = [];
    const check = (arr, max = MAX_SHELF) => (Array.isArray(arr) ? arr : []).slice(0, max).map((x) => {
      const m = this.checkSavedModule(x);
      if (!m && isPlainObject(x)) skipped.push(typeof x.name === "string" ? plain(x.name, 60) : (MODULES[x.kind] ? MODULES[x.kind].label : C.ASSEMBLE_INPUT.aPiece));
      return m;
    }).filter(Boolean);
    const modules = check(rec.modules, MAX_MODULES);
    const available = check(rec.available);
    const looks = (Array.isArray(rec.looks) ? rec.looks : []).slice(-8).map(checkSavedLook).filter(Boolean);
    const r = this.compute({ modules });
    if (!r.ok) return no("name", r.reason);
    let allLooks = this.looks;
    for (const l of looks) allLooks = pushLook(allLooks, l);
    const lookId = typeof rec.lookId === "string" && looks.some((l) => l.id === rec.lookId) && modules.some((m) => m.look === rec.lookId) ? rec.lookId : null;
    const change = {
      modules, available, looks: allLooks, lookId, selection: null, setAside: [],
      assemblyUndo: this.undoWith("open"),
    };
    if (SHOTS.includes(rec.shot)) this.preview = { ...this.preview, shot: rec.shot };
    // named before the commit, so the status line the commit renders already says "Saved look"
    this.savedOpen = { name: rec.name, sig: this.wornSignature(modules) };
    this.commit(change, r.derived);
    const message = skipped.length ? `${C.ASSEMBLY.open(rec.name)} ${C.ASSEMBLY.openSkipped(skipped)}` : C.ASSEMBLY.open(rec.name);
    return { ok: true, changed: modules.map((m) => m.uid), opened: { id: rec.id, name: rec.name }, message, kind: "styling" };
  }

  /**
   * "Pieces in this look": one row per piece on the figure, {uid, name, kind, faceOut, faceOutName,
   * reversible, detail?, hardware?, joins:[{id, label, where, attachedTo}], canAttachHere:[{uid, name,
   * ok, code?, reason?}], canSwapWith:[...], actions:[attach|swap|reverse|remove], edits:[{id, label,
   * options, value, group}], rendering, shownIn3D}. Only the actions a piece has are listed (absent,
   * not disabled). No capsule piece has design edits: its shape changes by zipping pieces on and off.
   */
  piecesInLook() {
    const d = this.derived;
    const worn = d ? d.worn : [];
    return this.modules.map((m, i) => {
      const draft = d && d.drafts[i];
      const faces = this.facesOf(this.modules, this.faces, i);
      const provides = draft ? draft.joins.filter((j) => j.side === "provides" && joinCount(draft, j) > 0).map((j) => j.join) : [];
      const joins = [...new Set(provides)].map((id) => {
        const on = this.modules.find((x) => joinOf(x.kind) === id && baseOf(x.kind) === m.kind);
        return { id, label: C.JOIN_LABELS[id] || (S.JOINS[id] ? S.JOINS[id].name : id), where: id==="sleeve" && draft.shape3d.detachable ? "At the armhole" : C.joinWhere(id), attachedTo: on ? on.uid : null };
      });
      if (baseOf(m.kind)) {
        const base = this.modules.findLast((x) => x.kind === baseOf(m.kind));
        const id = joinOf(m.kind);
        joins.push({ id, label: C.JOIN_LABELS[id] || id, where: id==="sleeve" && (isMini(m) || isFittingTop(base)) ? "At the armhole" : C.joinWhere(id), attachedTo: base ? base.uid : null });
      }
      // what the pattern earns about each join (js/join-facts.js): the claim, the zip, the lap; and
      // for an extension on its base, whether the two join edges meet
      const construction = draft ? draft.joins.filter((j) => j.side === "attaches" || joinCount(draft, j) > 0).map((j) => {
        const f = joinSideFacts(draft, j.join);
        // zipLengthCm is the zip that fastens the piece (round the armhole for a sleeve with its own head); lapCm is the lip this pattern cuts, or null
        return f ? { join: f.join, side: f.side, claim: f.claim, claimWords: f.claimWords, zipLengthCm: f.zipLengthCm, ...(f.fastenedAt ? { at: f.fastenedAt } : {}), start: f.start, lapCm: f.lapCm, measuredCm: f.measuredCm, says: f.statement } : null;
      }).filter(Boolean) : [];
      let pairing = null;
      if (draft && baseOf(m.kind)) {
        const bi = this.modules.findIndex((x) => x.kind === baseOf(m.kind));
        const bd = bi >= 0 && d ? d.drafts[bi] : null;
        if (bd) { const pf = pairFacts(bd, draft); pairing = { ok: pf.ok, with: this.modules[bi].uid, claim: pf.claim || null, gapCm: pf.gapCm ?? null, ...(pf.seamsMeet != null ? { seamsMeet: pf.seamsMeet, seamGapCm: pf.seamGapCm } : {}), says: pf.statement || pf.reason }; }
      }
      // how the cloth on the face that is out hangs on this piece (js/cloth.js, the model the stage draws with)
      let cloth = null;
      if (draft) {
        const mk = this.makerOf(m);
        const madeIn = mk && typeof mk.cloth === "string" ? mk.cloth.split("/")[0] : null;
        const h = hangOfFace(faces[m.faceOut || "side1"], draft.drape, madeIn, m.kind);
        const rec = h.id ? fabricRecord(h.id) : null;
        // the construction the cloth is judged against: the maker's cut where the piece has one, and the draft's own gathers
        const mid = /^mk-/.test(m.uid || "") ? m.uid.replace(/^mk-/, "").replace(/-\d+$/, "") : null;
        const mpart = mid ? ((MARKET_PIECES.find((p) => p.id === mid) || {}).parts || []).find((p) => p.kind === m.kind) : null;
        const how = constructionWord({ drape: draft.drape, cut: mpart ? mpart.cut : null }, draft.summary);
        // modelled: the hang shown is the cloth model's (a shop cloth, or the crepe on a design made in another cloth);
        // otherwise the piece is in the crepe it was designed in and is drawn as designed
        cloth = { fabric: h.id, name: rec ? rec.name : "the capsule wool crepe", weight: weightBand(h.gsm), drape: h.drape, modelled: !!(h.shop || h.moved), ...(madeIn ? { madeIn } : {}),
          hand: h.hand || `${weightBand(h.gsm)} and ${h.drape === "medium" ? "soft but stable" : h.drape}: the capsule crepe the piece was designed in`, suits: clothSuits(h.id, how, madeIn) };
      }
      const check = (q, ctx = {}) => {
        const c = this.canAttachHere(q, ctx);
        return { uid: q.uid, name: this.nameOf(q), ok: c.ok, ...(c.ok ? {} : { code: c.code, reason: c.reason }) };
      };
      const canAttachHere = this.available.filter((q) => provides.includes(joinOf(q.kind)) && baseOf(q.kind) === m.kind).map((q) => check(q));
      const canSwapWith = this.available.filter((q) => canSwap(m, q)).map((q) => check(q, { replacing: m.uid }));
      const reversible = m.reversible !== false;
      const actions = [canAttachHere.length && "attach", canSwapWith.length && "swap", reversible && "reverse", "remove"].filter(Boolean);
      const edits = [];
      const cap = m.origin === "capsule" ? pieceByUid(m.pieceId || m.uid) : null;
      // what makes a capsule base sizable: the waist tabs on the mini and the shorts, the side lacing on a top
      const hardware = !cap ? [] : cap.group === "skirt-base" || cap.group === "shorts-base" ? [C.HARDWARE.waistTabs] : cap.group === "top" ? [C.HARDWARE.lacing] : [];
      return {
        uid: m.uid, index: i, name: this.nameOf(m), kind: m.kind,
        faceOut: m.faceOut || "side1", faceOutName: C.faceOutName(faces[m.faceOut || "side1"]), reversible,
        ...(cap ? { detail: isFittingTop(m) ? (m.cut.asym ? "Asymmetric · sleeveless" : "Crew · sleeveless") :
          m.uid==="n-wide" && m.cut.leg?.length==="floor" ? "Floor · wide" : cap.chip, group: shelfGroupOf(m.kind) } : {}),
        ...(hardware.length ? { hardware: hardware.map((h) => ({ ...h })) } : {}),
        joins, construction, ...(pairing ? { pairing } : {}), ...(cloth ? { cloth } : {}), canAttachHere, canSwapWith, actions, edits, rendering: this.renderingFor(m), shownIn3D: worn.includes(i),
      };
    });
  }

  /**
   * The pieces under "Can attach" (page.available) as rows: {uid, name, kind, group, chip?,
   * faceOutName, reversible, ok, code?, reason?, swap?:{uid, name, ok, reason?}, needs?}. group: the
   * shelf row (capsule.js SHELF_GROUPS); swap: the worn piece of its kind it can take the place of
   * (a second sleeve pair, length, pair of legs, top or lower); needs: what a piece with nothing to
   * zip onto waits for ("Needs the crew top").
   */
  availableRows() {
    return this.available.map((q) => {
      // with nothing on where its base goes, the base comes along (attachPiece)
      const c = this.baseFor(q.kind) ? { ok: true } : this.canAttachHere(q);
      const choice = q.faces || this.faces;
      const spec = faceSpec(choice[q.faceOut || "side1"], q.faceOut || "side1");
      const cap = q.origin === "capsule" ? pieceByUid(q.pieceId || q.uid) : null;
      const group = shelfGroupOf(q.kind);
      const row = { uid: q.uid, name: this.nameOf(q), kind: q.kind, group, ...(cap ? { chip: cap.chip } : {}), faceOutName: C.faceOutName(spec), reversible: q.reversible !== false, ok: c.ok, ...(c.ok ? {} : { code: c.code, reason: c.reason }) };
      if (!c.ok && c.code === "occupied") {
        const m = swapPartner(q, this.modules);
        if (m) {
          const s = canAttach(q, this.modules, { replacing: m.uid, bandOf: (x) => this.bandOfModule(x), nameOf: (x) => this.nameOf(x) });
          row.swap = { uid: m.uid, name: this.nameOf(m), ok: s.ok, ...(s.ok ? {} : { reason: s.reason }) };
        }
      }
      if (!c.ok && ["slot", "place", "missing-join"].includes(c.code)) row.needs = (SHELF_GROUPS.find((g) => g.id === group) || {}).needs || "";
      return row;
    });
  }

  /**
   * The prepared example (BUILD-CAPSULE §1.8, K4): "capsule" puts the capsule on the sample figure,
   * made to measure, opening on Tee + mini (the Pearl crew top over the Ink mini); the other ten
   * pieces wait under Can attach. "hero", "1" and "" are aliases (older links). opts.look names a
   * capsule.js CHECK_OUTFITS id (opts.outfit, the render scripts' word, too), or opts.wear lists
   * [{uid, face}]. Each worn piece keeps its stable uid and shows the face asked for. Measurements
   * the visitor entered are kept. Returns {ok, look, changed, message, kind: "styling"}.
   */
  loadSample(id = "capsule", opts = {}) {
    const key = id == null ? "" : String(id);
    if (!["capsule", "hero", "1", ""].includes(key)) return refuse("sample", C.SAMPLE.unknown(key));
    return this.loadCapsule(opts || {});
  }

  /**
   * The studio's first view: the mannequin with nothing on it. The capsule waits under Can attach, in
   * the fitting's colours, and measurements the visitor entered are kept. Returns {ok, changed}.
   */
  startBare() {
    const available = CAPSULE_PIECES.map(fittingPiece).map((p, i) => withIdentity({
      ...moduleFromPiece({ kind: p.kind, cut: clone(p.cut), faces: clone(p.faces), drape: p.drape, reversible: true }, i, null, this.faces),
      uid: p.uid, name: p.name, pieceId: p.uid, origin: "capsule", faces: clone(p.faces),
    }));
    available.unshift(this.checkSavedModule({ ...fittingPiece(miniSleeves), origin: "studio", look: null }));
    const change = { modules: [], available, lookId: null, selection: null, setAside: [], assemblyUndo: [], assemblyRedo: [], fit: { mode: "measure", band: null } };
    if (this.measurementSource === "starter") {
      change.measurements = { ...this.measurements, bust: SAMPLE_FIGURE.bust, waist: SAMPLE_FIGURE.waist, hip: SAMPLE_FIGURE.hip, hipDepth: SAMPLE_FIGURE.hipDepth, height: SAMPLE_FIGURE.heightCm, ...CAPSULE_FIGURE };
    }
    const r = this.compute(change);
    if (!r.ok) return r;
    this.sample = { ...this.sample, active: true, id: "capsule", look: null };
    this.savedOpen = null;
    this.reversedUids = new Set();
    this.commit(change, r.derived);
    return { ok: true, changed: [] };
  }

  /** The capsule on the sample figure (loadSample). */
  loadCapsule(opts = {}) {
    const outfitId = opts.look || opts.outfit || null;
    const outfit = outfitId ? CHECK_OUTFITS.find((o) => o.id === outfitId) : null;
    if (outfitId && !outfit) return refuse("sample", C.SAMPLE.unknown(outfitId));
    const wear = (outfit && outfit.wear) || (Array.isArray(opts.wear) ? opts.wear : CAPSULE_START.map((uid) => ({ uid, face: "side1" })));
    // The automatic fitting has its own cuts. Explicit capsule requests and saved work
    // still load the exact pieces, faces and cut in the original film.
    const fitting = opts.fitting && !opts.wear && !outfit;
    const collection = fitting ? CAPSULE_PIECES.map(fittingPiece) : CAPSULE_PIECES;
    const worn = wear.map((w) => ({ ...w, piece: collection.find(p=>p.uid===w?.uid) }));
    if (!worn.length) return refuse("sample", C.SAMPLE.unknown(""));
    if (worn.some((w) => !w.piece)) return refuse("sample", C.SAMPLE.unknown(String(worn.find((w) => !w.piece).uid)));
    const strip = (p) => ({ kind: p.kind, cut: clone(p.cut), faces: clone(p.faces), drape: p.drape, reversible: true });
    const name = fitting ? "Sleeveless top + mini" : outfit ? outfit.name : (!opts.wear ? C.SAMPLE.lookName : garmentName(wear).label || "Capsule look");
    const design = { name: name.slice(0, 24), note: "The SZUGAR capsule.", brief: { concept: "Twelve reversible everyday pieces that zip and snap together.", silhouette: "Fitted, clean lines." }, pieces: worn.map((w) => strip(w.piece)) };
    if (fitting) design.pieces.forEach(p=>{p.faces=designFaces(p.faces);});
    const v = validateDesign("create", "new", JSON.stringify(design), {});
    if (!v.ok) return refuse("sample", v.reason);
    const look = makeLook({ ...v.look, name: design.name, mode: "preset", scope: "new", presetId: null, parent: null,
      ...(fitting ? {cloth:worn.map(w=>shopCloth(w.piece.faces))} : {}) });
    const all = modulesForLook(look, this.faces);
    if (all.length !== worn.length) return refuse("sample", "The capsule outfit needs a lower piece.");
    const modules = all.map((m, i) => withIdentity({ ...m, uid: worn[i].uid, name: worn[i].piece.name, pieceId: worn[i].uid, origin: "capsule", faceOut: worn[i].face === "side2" ? "side2" : "side1" }));
    const shelf = collection.filter((p) => !wear.some((w) => w.uid === p.uid)).map((p, i) => withIdentity({
      ...moduleFromPiece(strip(p), modules.length + i, look.id, this.faces), uid: p.uid, name: p.name, pieceId: p.uid, origin: "capsule",
      ...(fitting ? {faces:clone(p.faces)} : {}),
    }));
    if (fitting) shelf.unshift(this.checkSavedModule({...fittingPiece(miniSleeves),origin:"studio",look:look.id}));
    const change = { modules, available: shelf, looks: pushLook(this.looks, look), lookId: look.id, selection: null, setAside: [], // (nothing of the visitor's own yet: the look the page opened with is no step to go back to)
      assemblyUndo: this.assemblyUndo.length || this.assemblyRedo.length || this.looks.some((l) => l.mode !== "preset") ? this.undoWith("open") : [], fit: { mode: "measure", band: null } };
    if (this.measurementSource === "starter") {
      change.measurements = { ...this.measurements, bust: SAMPLE_FIGURE.bust, waist: SAMPLE_FIGURE.waist, hip: SAMPLE_FIGURE.hip, hipDepth: SAMPLE_FIGURE.hipDepth, height: SAMPLE_FIGURE.heightCm, ...CAPSULE_FIGURE };
    }
    const r = this.compute(change);
    if (!r.ok) return r;
    this.sample = { ...this.sample, active: true, id: "capsule", look: null };
    this.savedOpen = null;
    this.reversedUids = new Set(modules.filter((m) => m.faceOut === "side2").map((m) => m.uid));
    this.commit(change, r.derived);
    const message = fitting ? "Start with the sleeveless Level bodice and a mini. Try the mini sleeves or zip a panel onto the skirt." : C.SAMPLE_NOTES.afterCreate;
    return { ok: true, look: { id: look.id, name: look.name }, changed: modules.map((m) => m.uid), message, kind: "styling" };
  }

  /**
   * The status line (BUILD §4): {mode, body, text}, such as "Sample look · no AI key needed" or
   * "Your design · Fitted to your measurements". opts.provider false: no live design is possible,
   * so outside the prepared example the line says "Live design needs a provider".
   */
  status(opts = {}) {
    const body = this.measurementSource === "starter" ? C.STATUS.sampleFigure : this.measurementSource === "described" ? C.STATUS.describedFigure : C.STATUS.yourFigure;
    // a look the visitor saved and opened again from History, still worn as opened (or zipped
    // on and off since): "Saved look · no AI key needed", never builder words
    if (this.savedOpen && (this.savedOpen.sig === this.wornSignature() || this.isCapsuleOutfit())) {
      const shown = body === C.STATUS.sampleFigure ? C.STATUS.noKey : body;
      return { mode: C.STATUS.saved, body, text: C.STATUS.join(C.STATUS.saved, shown), sample: !!this.sample.active, saved: this.savedOpen.name };
    }
    this.savedOpen = null;
    if (this.sample.active) {
      const mode = this.collectionLookWorn() ? C.STATUS.collection : C.STATUS.sample;
      // on the sample figure the line says what matters to a visitor: it works without a key
      const shown = body === C.STATUS.sampleFigure ? C.STATUS.noKey : body;
      return { mode, body, text: C.STATUS.join(mode, shown), sample: true };
    }
    if (opts.provider === false) return { mode: C.STATUS.needsProvider, body, text: C.STATUS.needsProvider, sample: false };
    return { mode: C.STATUS.design, body, text: C.STATUS.join(C.STATUS.design, body), sample: false };
  }

  /** What is worn, as one string (uid and face out of each piece), to tell whether the outfit changed. */
  wornSignature(modules = this.modules) {
    return modules.map((m) => `${m.uid}:${m.faceOut || "side1"}:${m.look || ""}`).join("|");
  }

  /**
   * The collection look (BUILD-CAPSULE §1.7) the outfit still is exactly, once opened with usePreset:
   * the same pieces in the same order, each with the face the look shows. null after any change.
   */
  collectionLookWorn() {
    const look = this.sample && this.sample.active && this.sample.look ? lookById(this.sample.look) : null;
    if (!look) return null;
    const mods = this.modules;
    const same = look.wear.length === mods.length
      && look.wear.every((w, i) => (mods[i].pieceId || mods[i].uid) === w.uid && (mods[i].faceOut || "side1") === (w.face || "side1"));
    return same ? look : null;
  }

  /**
   * A design edit a piece offers in Pieces (piecesInLook edits, group "design"). No piece offers one
   * today (the capsule changes shape by zipping pieces on and off), so this refuses with the reason.
   */
  editPiece(ref, id, value) {
    const m = this.findPiece(ref);
    if (!m) return refuse("piece", C.ASSEMBLE_INPUT.noPiece(ref));
    void id; void value;
    return refuse("edit", C.EDITS.noEdits);
  }

  // ---------- reference photos (processing; the tray is the view's) ----------

  /**
   * Add a reference photo: a File or Blob from the tray (shrunk here to a 1024 px JPEG, which drops
   * EXIF and GPS), or an already shrunk {dataUrl, w, h, hash, caption?}. Async.
   */
  async addReference(input, { caption, role } = {}) {
    if (this.references.count >= 3) return refuse("photo", C.PAGE_REFUSE.photosFull);
    let ref = input;
    if (input && typeof input === "object" && typeof input.dataUrl !== "string") {
      const d = await downscale(input);
      if (!d.ok) return refuse("photo", d.reason);
      ref = d;
    }
    const r = this.references.add({ ...ref, ...(caption != null ? { caption } : {}), ...(role != null ? { role } : {}) });
    if (!r.ok) return r;
    this.version += 1;
    this.emit();
    return { ok: true, n: r.n, references: this.references.state(), photos: this.references.summary() };
  }

  removeReference(n) {
    const r = this.references.remove(n);
    if (!r.ok) return r;
    this.version += 1;
    this.emit();
    return { ok: true, references: this.references.state(), photos: this.references.summary() };
  }

  setReferenceCaption(n, text) {
    const r = this.references.setCaption(n, text);
    if (!r.ok) return r;
    this.version += 1;
    this.emit();
    return { ok: true, caption: r.caption, references: this.references.state() };
  }

  /** What photo n is used for ("Use for…", such as "the neckline"): at most 80 characters, sanitised; "" clears it. */
  setReferenceRole(n, text) {
    const r = this.references.setRole(n, text);
    if (!r.ok) return r;
    this.version += 1;
    this.emit();
    return { ok: true, role: r.role, references: this.references.state(), photos: this.references.summary() };
  }

  forgetReferences() {
    this.references.forget();
    this.version += 1;
    this.emit();
    return { ok: true, references: this.references.state() };
  }

  /** Thumbnails for the tray: {n, dataUrl, w, h, caption}. Never part of getState. */
  referenceThumbnails() { return this.references.thumbnails(); }

  // ---------- the browser pattern engine (website_draft_pattern) ----------

  /**
   * Draft a made-to-measure pattern with the pattern-making engine in this browser (WP-7's
   * pattern-engine.js), after the visitor agrees to the one-time download. input {index?, format}.
   * Refuses with a plain reason: no measurements entered, a piece the studio drafts fully, what the
   * engine cannot draft, or declined consent. The files stay on the page (enginePattern) for the
   * view's downloads; the result lists their names.
   */
  async draftPatternWithEngine(input = {}) {
    if (!isPlainObject(input)) return refuse("input", C.PAGE_REFUSE.engineInput);
    for (const k of Object.keys(input)) if (k !== "index" && k !== "format") return refuse(k, C.PAGE_REFUSE.engineField(k));
    const format = input.format == null ? "svg" : input.format;
    if (!ENGINE_FORMATS.includes(format)) return refuse("format", C.PAGE_REFUSE.formatOneOf(ENGINE_FORMATS));
    const { REASONS, createPatternEngine } = await import("./pattern-engine.js");
    if (!this.hasMeasured()) return refuse("measurements", REASONS.measurements);
    if (input.index != null) {
      const i = this.checkIndex(input.index);
      if (!i.ok) return i;
    }
    const studio = this.modules.map((m, i) => ({ m, i }));
    if (!studio.length) return refuse("index", C.PAGE_REFUSE.nothingToDraft);
    const pieces = studio.map(({ m }) => ({ kind: m.kind, cut: m.cut || cutFromOptions(m.kind, m.options) }));
    const local = input.index != null ? studio.findIndex(({ i }) => i === input.index) : undefined;
    if (!this.patternEngine) {
      this.patternEngine = createPatternEngine({
        confirm: (info) => (typeof this.engineConfirm === "function" ? this.engineConfirm(info) : Promise.resolve(typeof globalThis.confirm === "function" ? !!globalThis.confirm(info.text) : false)),
        onProgress: (p) => { if (typeof this.engineProgress === "function") this.engineProgress(p); },
      });
    }
    const full = S.completeMeasurements(this.measurements).measurements;
    const r = await this.patternEngine.draft({ pieces, index: local, measurements: full, format });
    if (!r || !r.ok) return refuse(input.index != null ? "index" : "pieces", (r && r.reason) || C.PAGE_REFUSE.engineFailed);
    this.enginePattern = { at: Date.now(), label: r.label, format, pieces: r.pieces.map((p) => ({ ...p, index: p.ok !== undefined && Number.isInteger(p.index) ? studio[p.index].i : p.index })) };
    this.version += 1;
    this.emit();
    return {
      ok: true, label: r.label, format,
      pieces: this.enginePattern.pieces.map((p) => ({
        index: p.index, kind: p.kind, ok: p.ok, method: p.method, gaps: p.gaps || [], failures: p.failures || [], seams: p.seams || "",
        files: Object.keys(p.files || {}), ...(p.reason ? { reason: p.reason } : {}),
      })),
      advice: TOILE_ADVICE,
    };
  }

  // ---------- files (the page's buttons only: files and printing are not agent actions) ----------

  /** Drafts the visitor makes: all of them, or the one at index. */
  makeDrafts(index = null) {
    const d = this.derived;
    if (!d || !d.drafts.length) return [];
    const idx = index == null ? d.makeIdx : d.makeIdx.filter((i) => i === index);
    return idx.map((i) => d.drafts[i]);
  }
  patternSVG(index = null, opts = {}) { const ds = this.makeDrafts(index); return ds.length ? patternToSVG({ drafts: ds }, { showSeamAllowance: true, ...opts }) : ""; }
  printTiles(paper, index = null) { const ds = this.makeDrafts(index); return ds.length ? patternToPrintTiles({ drafts: ds }, { paper }) : { pages: [] }; }
  layoutSVG(layoutIndex = 0) {
    const fab = this.derived && this.derived.fabric;
    const l = fab && fab.layouts && fab.layouts[layoutIndex];
    return l ? layoutToSVG({ drafts: l.idx.map((i) => this.derived.drafts[i]) }, l.est) : "";
  }
  /** The decoration a piece shows: what its fabric came with, then its own. neutral: drawn in a stand-in fabric. */
  decorOn(m, neutral = false) {
    const f = m.faces || this.faces, all = [...(neutral ? [] : fabricDecor(f[m.faceOut || "side1"])), ...(f.decor || [])];
    return all.length ? all : null;
  }
  /**
   * Drafts as the 3D preview wants them: the worn ones, each with its uid, its faces and which face
   * is out. The stage diffs by uid (BUILD C1), and a marketplace design's decoration and fullness
   * hang on it (decor.js recipeFor), so every renderer, on stage or off (look options, marketplace
   * previews), gets its drafts from here. `modules`: another set of pieces, computed without
   * touching the page; `faces`: one face spec for every piece (the options' neutral graphite).
   */
  previewDrafts(modules = null, { faces = null } = {}) {
    const mods = modules || this.modules;
    let d = this.derived;
    if (modules) { const r = this.compute({ modules }); d = r.ok ? r.derived : null; }
    if (!d) return [];
    // (madeIn: a marketplace design's maker's cloth, so the cloth model draws it as designed in that cloth and moves it in another; cloth.js)
    return d.worn.map((i) => { const mk = this.makerOf(mods[i]); return { ...d.drafts[i], faces: faces || this.facesOf(mods, this.faces, i), index: i, uid: mods[i].uid, faceOut: mods[i].faceOut || "side1", decor: this.decorOn(mods[i], !!faces), hang: this.hangOf(mods[i], d.drafts[i]), madeIn: mk && typeof mk.cloth === "string" ? mk.cloth.split("/")[0] : null }; });
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) { try { fn(this); } catch (e) { console.error(e); } } }
}

export const _internals = { GROUPS, GROUP_OF, MEASUREMENT_KEYS, REQUIRED_MEASUREMENTS, OPTIONAL_MEASUREMENTS, MEASUREMENT_LABELS, MAX_MODULES, START_DESIGN_MAX, fabricFor, kitFor, joinCount, leftoverStats, fitStartDesign };

// The page view lives in its own module, loaded only in a real browser page.
/** Static access to the single page object, as site-actions.js and site.js expect. */
export class App {
  static page = new StudioPage();
  static view = null;
}

// Not awaited: view.js imports this module, so it loads once this one has finished.
if (typeof window !== "undefined" && typeof HTMLElement !== "undefined" && document.querySelector("#measure-form")) {
  App.viewReady = import("./view.js").then(({ PageView }) => {
    App.view = new PageView(App.page);
    App.view.init();
    return App.view;
  }).catch((error) => console.error(C.PAGE.pageStart, error));
}
