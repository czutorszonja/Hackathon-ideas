// copy.js — the Studio page's visible words: every sentence app.js and the assembly code
// (assembly.js) show the visitor or hand the assistant. Pure data and small text functions, no
// DOM, no logic beyond filling in names and numbers. One file, so a copy pass changes the words
// without touching the rules (BUILD C6; owned by the copy sweep, 4B, in wave 4).
//
// Words follow the capsule build (scratch/hero/capsule/BUILD-CAPSULE.md §1): sides are always
// "the wearer's left/right"; faces are named by what is seen ("Pearl face"). The prepared example is
// the capsule (capsule.js): Tee + mini on the sample figure.

import { SAMPLE_BRIEF, CAPSULE_PIECES, garmentName, HEADLINE } from "./capsule.js";
import { FABRIC_OPTIONS } from "./fabric-options.js";

/** Status lines of the prepared example (the capsule sample; K2: they live here, not in a data file). */
export const SAMPLE_NOTES = Object.freeze({
  afterCreate: "Tee + mini: a Pearl crew top over an Ink mini. Sleeves zip on at the shoulder; a length zips on under the mini's hem.",
  firstReverse: "Same piece, second face.",
  oneFace: "This piece has one face.",
  remove: "Say “put it back” and it zips on again.",
  save: "Saved. Open it again from History.",
  joins: "Every join is a zip: sleeves at the shoulder, lengths under the mini's hem, legs under the shorts'.",
  waistTabs: "Grows with you: each side takes in or lets out 5 cm.",
  lacing: "Laced at each side: each side takes in or lets out 5 cm.",
});

const listAnd = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || "");
const cap = (s) => String(s).charAt(0).toUpperCase() + String(s).slice(1);
// a capsule piece is named in a sentence in lower case ("the long sleeves"); any other piece keeps its own name
const CAPSULE_NAMES = new Set(CAPSULE_PIECES.map((p) => p.name));
const inLine = (name) => (CAPSULE_NAMES.has(name) ? String(name).toLowerCase() : String(name));
const pluralName = (name) => /s$/i.test(String(name || "")) && !/ss$/i.test(String(name || ""));

// ---------- assembly (page.assemble; BUILD C6) ----------

/** What a piece of each kind is called in a sentence ("a skirt length", "the sleeves"). */
export const KIND_WORDS = Object.freeze({
  bodice: "bodice", sleeve: "sleeves", "skirt-base": "skirt base", "skirt-length": "skirt length",
  "shorts-base": "shorts base", "trouser-leg": "trouser legs",
});

/** The joins as the Pieces list names them, and where each one is. */
export const JOIN_LABELS = Object.freeze({
  "skirt-length": "Skirt length zip", "trouser-leg": "Leg zips", sleeve: "Sleeve zips",
});
export function joinWhere(id) {
  return { "skirt-length": "Round the hem of the skirt base", "trouser-leg": "Round each leg of the shorts base", sleeve: "Round each armhole" }[id] || "";
}

/** The seven refusal codes (BUILD C6, §1 #25), in plain words. */
export const REFUSE = Object.freeze({
  slot: (kind) => ({
    "skirt-length": "A skirt length zips onto a skirt base. Add a skirt base first.",
    "trouser-leg": "Trouser legs zip onto a shorts base. Add a shorts base first.",
    sleeve: "Sleeves zip onto a bodice. Add a bodice first.",
  }[kind] || "This piece has nothing to zip onto here."),
  "missing-join": "The waistcoat has no sleeve zip. The crew top does.",
  /** missing-join for a top that is not the waistcoat (a visitor's sleeveless design). */
  noSleeveZip: (name) => `${name ? `The ${inLine(name)}` : "This top"} has no sleeve zip. The crew top does.`,
  band: ({ joinName = "zip", pieceKind = "piece", pieceBand, pieceCm, baseBand, baseCm, baseName = "base" }) =>
    `This ${KIND_WORDS[pieceKind] || "piece"} fits a different ${joinName}: cut for band ${pieceBand} (${pieceCm} cm); your ${baseName}'s is band ${baseBand} (${baseCm} cm).`,
  /**
   * One sleeve pair, length or pair of legs at a time, one top and one lower: "The crew top already
   * has the long sleeves zipped on. Swap them instead." on: the worn piece in the way; base: the piece
   * it zips onto (an extension). Without names, the kind's words.
   */
  occupied: (kind, { base = "", on = "" } = {}) => {
    const many = kind === "sleeve" || kind === "trouser-leg";
    if (on && base) return `The ${inLine(base)} already ${pluralName(base) ? "have" : "has"} the ${inLine(on)} zipped on. Swap ${many || pluralName(on) ? "them" : "it"} instead.`;
    if (on) return `The ${inLine(on)} ${pluralName(on) ? "are" : "is"} already on. Swap ${pluralName(on) ? "them" : "it"} instead.`;
    const word = KIND_WORDS[kind] || "piece";
    return `${many ? cap(word) : `A ${word}`} ${many ? "are" : "is"} already on. Swap ${many ? "them" : "it"} instead.`;
  },
  place: (kind, baseKind) => ({
    "trouser-leg": "Trouser legs zip onto a shorts base, not a skirt base.",
    "skirt-length": "A skirt length zips onto a skirt base, not a shorts base.",
  }[kind] || `This ${KIND_WORDS[kind] || "piece"} doesn't zip onto a ${KIND_WORDS[baseKind] || "piece like this"}.`),
  oneFace: SAMPLE_NOTES.oneFace,
});

/** Words for the other refusals of page.assemble (bad input, nothing to do). */
export const ASSEMBLE_INPUT = Object.freeze({
  notObject: "Give do (attach, remove, swap, reverse, undo, redo, save or open) and the piece.",
  badDo: "do must be one of: attach, remove, swap, reverse, undo, redo, save, open.",
  field: (k, verb, allowed) => `"${k}" is not part of ${verb}.${allowed.length ? ` It takes ${listAnd(allowed)}.` : " It takes nothing else."}`,
  needPiece: (verb) => `Say which piece to ${verb}: its uid, its name, or its number in the outfit.`,
  noPiece: (p) => `There is no piece "${p}" in this look.`,
  noShelfPiece: (p) => `There is no piece "${p}" waiting to attach. Ask what fits, such as “add long sleeves”.`,
  noneWaiting: "There is nothing waiting to attach.",
  alreadyOn: (name) => `${name} is already on.`,
  needWith: "Say which piece to swap in: with, a piece that fits, such as “long sleeves”.",
  swapKinds: (a, b) => `${a} and ${b} don't go in the same place, so they can't be swapped.`,
  nothingToUndo: "There is nothing more to undo.",
  nothingToRedo: "There is nothing to redo: you are at your latest change.",
  needName: "Give the look a name.",
  noSaved: (name) => `There is no saved look "${name}". The ones you saved are in History.`,
  noSavedAtAll: "There are no saved looks yet.",
  savedFull: (n) => `This browser keeps ${n} saved looks; the oldest one was replaced.`,
  saveFailed: "This browser wouldn't keep the look (storage is full or blocked). It is still on the stage.",
  aPiece: "a piece",
  tooMany: (n) => `An outfit holds at most ${n} pieces here. Remove one first.`,
  piecesLeftOut: (names) => `${listAnd(names)} could not be put back, so ${names.length > 1 ? "they were" : "it was"} left out.`,
});

/** The small things made from a look's offcuts (offcut-makes.js). */
export const MAKES = Object.freeze({
  on: (m) => `${m.name} made from the ${shownColour(m.cloth).replace(/^./, (c) => c.toLowerCase())} offcuts${m.worn ? ", and it's on the mannequin" : ""}. Cut ${m.cut}.`,
  off: (name, worn) => (worn ? `${name} is off. Its fabric is back with the offcuts.` : `${name} is unmade. Its fabric is back with the offcuts.`),
  already: (name) => `${name} is already made.`,
  tooSmall: (name, others) => `The offcuts are too small for a ${name.toLowerCase()}.${others.length ? ` They are big enough for: ${listAnd(others.map((x) => x.toLowerCase()))}.` : ""}`,
  toMake: "you can make these on the page: when the visitor picks one, change_outfit attach with its id",
  nothingCut: "Nothing is cut yet, so there are no offcuts. Put a piece on the mannequin first.",
  short: "the offcuts no longer hold it: it needs a little fabric of its own",
});

/** The line for a new shape at the same zip (BUILD-CAPSULE §1.6, C2C). */
const NEW_SHAPE = Object.freeze({ "trouser-leg": "Same shorts, new legs.", "skirt-length": "Same mini, new length.", sleeve: "Same top, new sleeves." });

/** Status lines after each assembly action (BUILD §2.6). */
export const ASSEMBLY = Object.freeze({
  // sleeves went on over the visitor's own sleeveless top, so it was cut again
  topReady: (armlets) => (armlets ? "Your top now has a band round each arm that they zip to." : "Your top was sleeveless, so I gave it a shoulder they zip in to. Take them off and it is sleeveless again."),
  attach: (name, opts = {}) => { void opts; return `${name} zipped on.`; },
  matched: (kind, cloth) => `Cut in the ${cloth.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())} of your ${{ bodice: "top", "skirt-base": "skirt", "shorts-base": "shorts" }[kind]}, to match.`,
  /** Sleeves, a length or legs on an empty mannequin: the base they zip to goes on first. */
  attachWithBase: (name, base, kind) => `${base} on first, so the ${{ sleeve: "sleeves have", "skirt-length": "length has", "trouser-leg": "legs have" }[kind] || "piece has"} something to zip to. ${name} zipped on.`,
  remove: (name, kind, withNames = []) => {
    void kind;
    if (!withNames.length) return pluralName(name) ? `${name} are off. Say “put them back” and they zip on again.` : `${name} is off. ${SAMPLE_NOTES.remove}`;
    return `${name} ${pluralName(name) ? "are" : "is"} off, and the ${listAnd(withNames.map(inLine))} with ${pluralName(name) ? "them" : "it"}. Say “put them back” and they zip on again.`;
  },
  /**
   * A like-for-like swap. Sleeves, lengths and legs go on at the same zip ("Same mini, new length.
   * Knee length in place of the midi length, at the same zip."); a top or a lower is simply worn in
   * place of the other ("Waistcoat on in place of the crew top.").
   */
  swap: (outName, inName, kind) => (NEW_SHAPE[kind]
    ? `${NEW_SHAPE[kind]} ${inName} in place of the ${inLine(outName)}, at the same zip.`
    : `${inName} on in place of the ${inLine(outName)}.`),
  /** An extension zipped on where one of its kind just came off (the assistant's remove + attach). */
  attachNew: (name, kind) => `${NEW_SHAPE[kind] ? `${NEW_SHAPE[kind]} ` : ""}${name} zipped on.`,
  newShape: (kind) => NEW_SHAPE[kind] || "",
  /**
   * Pieces that came off in a swap because the new base has no zip for them: "Bell sleeves came off
   * and wait under Can attach: the waistcoat has no sleeve zip." kind: the kind of what came off.
   */
  swapOff: (inName, offNames, kind) => {
    const many = offNames.length > 1 || pluralName(offNames[0]);
    const has = pluralName(inName) ? "have" : "has";
    const why = kind === "sleeve" ? `${has} no sleeve zip` : `${has} no zip for ${many ? "them" : "it"}`;
    return `${listAnd(offNames)} came off: the ${inLine(inName)} ${why}.`;
  },
  firstReverse: (kind) => { void kind; return SAMPLE_NOTES.firstReverse; },
  reverse: (faceName) => `${faceName} out.`,
  undo: (what) => (what ? `Undone: ${what}.` : "Undone."),
  undoWhat: { attach: "the piece you added is off again", remove: "the piece you took off is back on", swap: "the last swap", reverse: "the last turn inside out", open: "opening the look", colour: "the colour change", decor: "the decoration", design: "the new design", edit: "the last change to the design", size: "the change of size" },
  undoRequest: (n) => `Undone: your last request, ${n} changes.`,
  redo: (what) => (what ? `Done again: ${what}.` : "Done again."),
  redoWhat: { attach: "the piece is back on", remove: "the piece is off", swap: "the swap", reverse: "the turn inside out", open: "opening the look", colour: "the colour change", decor: "the decoration", design: "the design", edit: "the change to the design", size: "the change of size" },
  redoRequest: (n) => `Done again: your request, ${n} changes.`,
  save: SAMPLE_NOTES.save,
  open: (name) => `Opened ${name}.`,
  openSkipped: (names) => `Opened, without ${listAnd(names)}: ${names.length > 1 ? "they" : "it"} no longer passed the rules.`,
});

/**
 * Colour names as the page shows them. The palette id black is the capsule's Ink (BUILD-CAPSULE
 * §1.2); config.js keeps the id's old name "Black" for the agent and the saved looks, and the page
 * says Ink wherever it shows a colour ("Ink face", "0.8 m of Ink").
 */
export const SHOWN_COLOUR = Object.freeze({ Black: "Ink", black: "ink" });
// A Remnant Room fabric's own black keeps its name ("Black viscose challis" is not the capsule's Ink).
const FABRIC_NAMES = FABRIC_OPTIONS.map((f) => `${f.name.charAt(0).toLowerCase()}${f.name.slice(1)}`.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const PALETTE_BLACK = new RegExp(`\\b(Black|black)\\b(?! (?:${FABRIC_NAMES.join("|")}))`, "g");
/** A colour or face name as the page shows it: "Black face" -> "Ink face"; other words unchanged. */
export function shownColour(text) {
  return String(text ?? "").replace(PALETTE_BLACK, (w) => SHOWN_COLOUR[w]);
}

/** A face as the Pieces list names it: "Pearl face"; a print keeps its own name. */
export function faceOutName(spec) {
  if (!spec || !spec.name) return "";
  return spec.print && spec.print !== "plain" ? spec.name : `${spec.name} face`;
}

/**
 * The design edits a piece offers (UX-PLAN H2: group "design" changes the cut). No capsule piece
 * offers one (the capsule changes shape by zipping pieces on and off).
 */
export const EDITS = Object.freeze({
  already: (label, value) => `${label} is already ${value}.`,
  badEdit: (id) => `"${id}" is not something this piece can change here.`,
  badValue: (label, values) => `${label} must be one of: ${listAnd(values)}.`,
  noEdits: "This piece has no design edits here.",
  changed: (label, value) => `${label}: ${value}.`,
});

/** What a capsule base carries that makes it sizable (Pieces in this look, the selected piece). */
export const HARDWARE = Object.freeze({
  waistTabs: { name: "Waist tabs", detail: SAMPLE_NOTES.waistTabs },
  lacing: { name: "Side lacing", detail: SAMPLE_NOTES.lacing },
});

// ---------- the garment's name and the counter (BUILD-CAPSULE §1.4, §1.5) ----------

/**
 * The name of what is worn (worn: [{uid, face}] or the page's modules {uid, faceOut}): {label,
 * cell:{top, lower}, matched}. A top with a lower is a dress, playsuit or jumpsuit only when every
 * worn piece shows the same colour, otherwise "Top + lower" ("Tee + mini"). label null: not a
 * capsule garment (a visitor's own design keeps its look's name); "" when nothing is worn.
 */
export function lookName(worn) {
  return garmentName(worn);
}

/** The counter above the figure: "2 of 12 pieces worn · 3 of 47 found". */
export const COUNTER = Object.freeze({
  line: ({ worn = 0, found = 0, pieces = 12, garments = 47 } = {}) => `${worn} of ${pieces} pieces worn · ${found} of ${garments} found`,
  headline: HEADLINE,
});

/** The label above the figure while Pieces apart is open ("4 pieces"), and each piece's tag ("Wide legs · Ink"). */
export const APART = Object.freeze({
  button: "Pieces apart",
  label: (n) => (n === 1 ? "1 piece" : `${n} pieces`),
  tag: (name, colour) => (colour ? `${name} · ${colour}` : String(name)),
  /** The tag is a button: it opens the sewing pattern of its piece. */
  pattern: "Pattern",
  open: (tag) => `${tag}: open its sewing pattern`,
  hide: "Hide mannequin",
  show: "Show mannequin",
});

// ---------- the pattern line (UX-PLAN §5 F: "Patterns ready for 3 of 4 pieces") ----------

/**
 * The pattern line as the visitor reads it, from the pattern summary the agent reads
 * ("Pattern: 3 of 4 pieces drafted; drafted by the pattern engine once you enter your
 * measurements: the princess seams.") -> "Patterns ready for 3 of 4 pieces. The princess seams
 * need your measurements." Text that is not a pattern summary comes back unchanged.
 */
export function patternLine(text) {
  const t = String(text || "");
  const m = /^Pattern: (\d+) of (\d+) pieces? drafted(?:; (.*?))?\.?$/.exec(t);
  if (!m) return t;
  const done = Number(m[1]); const of = Number(m[2]);
  const out = [done === of ? (of === 1 ? "Pattern ready." : of === 2 ? "Patterns ready for both pieces." : `Patterns ready for all ${of} pieces.`) : `Patterns ready for ${done} of ${of} pieces.`];
  const many = (list) => / and /.test(list) || /[^s]s$/.test(list);
  for (const part of m[3] ? m[3].split("; ") : []) {
    let x;
    if ((x = /^drafted by the pattern engine once you enter your measurements: (.+)$/.exec(part))) out.push(`${cap(x[1])} ${many(x[1]) ? "need" : "needs"} your measurements.`);
    else if ((x = /^drafted by the pattern engine from your measurements: (.+)$/.exec(part))) out.push(`${cap(x[1])} ${many(x[1]) ? "are" : "is"} drafted from your measurements.`);
    else if ((x = /^3D concept for now, with the nearest base pattern drafted: (.+)$/.exec(part))) out.push(`${cap(x[1])} ${many(x[1]) ? "are" : "is"} a 3D concept for now; the nearest base pattern is ready.`);
    else out.push(`${cap(part)}.`);
  }
  return out.join(" ");
}

// ---------- status line and the prepared example (BUILD §4, §1 #8, C7) ----------

export const STATUS = Object.freeze({
  sample: "Sample look",
  design: "Your design",
  readyMade: "Ready-made look",
  /** a collection look (one of the six, BUILD-CAPSULE §1.7) opened on the sample figure */
  collection: "Collection look",
  /** a look the visitor saved, opened again from History */
  saved: "Saved look",
  needsProvider: "Live design needs a provider",
  sampleFigure: "Sample figure",
  yourFigure: "Fitted to your measurements",
  describedFigure: "On the figure you described",
  /** what the status line says after the sample or a collection look on the sample figure */
  noKey: "no AI key needed",
  join: (mode, body) => `${mode} · ${body}`,
});

export const SAMPLE = Object.freeze({
  brief: SAMPLE_BRIEF,
  loading: "Loading the sample look…",
  help: "Without an AI key I can: zip on sleeves, a skirt length or trouser legs, take a piece off, swap the skirt for trousers, reverse a piece to its second face, save and open your looks. For example: \"add the long sleeves\". To design freely, connect a provider.",
  /** How the sample's replies under the brief begin ("Without an AI key: Long sleeves zipped on."). */
  replyLabel: "Without an AI key",
  unknown: (id) => `There is no prepared example "${id}". The prepared example is the capsule.`,
  lookName: "Tee + mini",
});

// ---------- the rest of the page (app.js) ----------
// Names, notes, facts and refusals of the measurement, fit, outfit, cloth, preview, scan,
// design, photo and pattern-engine operations. A refusal names the field to fix; ids in lists
// (colours, prints, kinds) come from config.js and are filled in, never written here.

const isAre = (n) => (n > 1 ? "are" : "is");

export const MEASUREMENT_LABELS = Object.freeze({
  bust: "Bust", waist: "Waist", hip: "Hip", hipDepth: "Waist to hip", height: "Height",
  upperArm: "Upper arm", thigh: "Thigh", backLength: "Back length", armLength: "Arm length",
  bodyRise: "Body rise", shoulder: "Shoulder",
});
export const GROUP_LABELS = Object.freeze({ top: "Bodice and sleeves", bottom: "Skirts and shorts" });
/** Readable Standard option values: "a-line" -> "A-line", "v" -> "V-neck". */
export const OPTION_LABELS = Object.freeze({ "a-line": "A-line", v: "V-neck", high: "high neck", square: "square neck", boat: "boat neck" });

export const PAGE = Object.freeze({
  toile: "Always make a toile (a test version in cheap fabric) before cutting the good one.",
  credits: "Design method and vocabulary adapted from Pattern Making Skill (MIT), Open Design (Apache-2.0), Fashion Skill (CC BY 4.0), GarmentCode (MIT), ChatGarment (Apache-2.0), Fashionpedia (CC BY 4.0) and Art Direct (MIT); changes made. Licences: skills/ATTRIBUTION.md",
  privacyPhotos: "Reference photos go only to your AI provider, when you ask for a design from them.",
  thisOutfit: "This outfit",
  madeToMeasure: "made to measure",
  and: " and ",
  bodyScan: "your scan",
  bodyMannequin: "mannequin from your measurements",
  madeByYou: "you, from the studio pattern",
  mergedBrief: "The other brief fields are kept unless the edit gives them.",
  noLookToEdit: "There is no look to edit: use mode create.",
  shortOffer: (form) => `If that is hard to correct, send design in this short form instead and the page fills in the rest: ${form}`,
  shortNote: "A simple version, drawn from your words. Ask for another shape, length or colour to change it.",
  shortDrawn: "Drawn from the short form: whatever it left out has the plain default. Say that the visitor can ask for changes.",
  designExample: (json) => `The form of website_make_design's design (a JSON string). Copy the form; choose every value yourself, and leave out what the design does not need: ${json}`,
  startShape: "Dealt at random, so no two designs end alike. Build on it wherever the visitor's words and photos leave the shape open; their words and photos always win.",
  presetFails: (id, reason) => `The ready-made look ${id} does not pass the design rules: ${reason}`,
  sampleSetPieces: (sel, others) => `The selected piece is ${sel}; the patches to piece${others.length > 1 ? "s" : ""} ${others.join(", ")} were applied too.`,
  topReady: (i, armlets) => (armlets ? `Piece ${i}, the top, got armlets, because its shoulders are bare and the sleeves need something to zip to.` : `Piece ${i}, the top, was sleeveless; it now has a set-in shoulder, so the sleeves zip in at the armhole. Take them off and it is sleeveless again.`),
  pageStart: "The studio page could not start",
});

/** The figure from the visitor's own words (page.describeBody). */
export const BODY = Object.freeze({
  estimated: (says, m) => `Estimated from ${says}: bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm, ${m.height} cm tall. A tape measure is closer: any of them can be changed.`,
  measured: (says) => `The mannequin has your own bust, waist and hips${says ? `, drawn as ${says}` : ""}.`,
  notDrawn: (list) => `The mannequin has no setting for ${list.join(" or ")}.`,
  sample: "Back to the sample figure.",
});

/** The page facts the assistant reads (getState().pageFacts). */
export const FACTS = Object.freeze({
  site: "SZUGAR is a demo website for Puzzleware: clothes in reversible pieces that zip together. Twelve basics make 47 garments between them, and the 69 designs in the marketplace join on with the same zips. Pieces by different designers, or the visitor's own design and a marketplace piece, are redrafted together so their patterns fit each other and the wearer: say so when you join them. Visitors dress a mannequin in the studio (Create) by asking the agents, browse the marketplace, and get the sewing pattern and the fabric to buy, or find a seamstress for it (made-up people, for this demo). To start: say what the outfit is for, or put on a top and a mini.",
  units: "All figures are centimetres.",
  privacy: (photos) => `The studio uploads nothing: scan files are measured in the visitor's browser. The assistant sends the chat, and the page figures it reads, to the AI provider the visitor chose, or with no key to the site's own no-key script (/fallback/v1), which keeps nothing. The visitor's figures and outfit are kept in this browser tab (sessionStorage), until the tab is closed or they press Start again. Each chat is also kept in History with its design and size, in this browser only (localStorage), until they delete it there. So are the last town they looked for a seamstress in, and their bookings. A scan file they use stays on this device (IndexedDB, never uploaded) so a reload can show it: Forget my scan or Start again deletes it, and so does the next visit after the tab is closed. A question to The Remnant Room goes to its assistant only after the visitor allows it on a card. ${photos} They stay in this browser tab (sessionStorage) until the tab is closed or the visitor removes them, starts a new chat or presses Start again, and they are never sent to SZUGAR or The Remnant Room.`,
  standard: (version, range) => `SZUGAR Fit Standard ${version}: bands A-F, each two UK sizes and 10 cm of bust, waist and hip. A band piece is drafted at the top of its band and its adjusters take it in by up to ${range} cm. Made to measure is drafted at your measurement + ${range / 2} cm and worn at the middle setting, so it lets out or takes in ${range / 2} cm.`,
  join: (name, where, fastening) => `${name}: ${where} Fastening: ${fastening}.`,
  // the join interface (Fit Standard JOIN_INTERFACE): how both sides of every join are cut and finished
  joinInterface: (I) => `Every join is cut to one interface, so a piece from one designer zips onto a base from another: both zip halves are the band's join circumference (a sleeve on a set or flat shoulder is the exception: it has its own head and zips in at the armhole, whose length follows the wearer's size; a join edge may be eased to the zip by at most ${I.common.toleranceCm} cm, flat), ${I.common.seamAllowanceCm} cm seam allowance, the zip starting at a seam with the point opposite marked by a seam, a fold or a notch (on a skirt and on a leg that point is a seam, and its place is measured on both pieces: pairing.seamsMeet; a sleeve is one piece, so nothing is measured there), the tape caught between the two layers of the reversible piece, never in a visible band. Not every pattern has more than that: a lip over the zip is cut on a mini or shorts made with a lap hem (${I["skirt-length"].lapCm} cm, as the studio's own are; the tops cut none), and keeping the first ${I.common.plainCm} cm below a join plain is a recommendation to designers (a gathered length gathers straight into the join). Each piece's construction row says what its own pattern has (lapCm is null where no lip is cut), and on a top whose sleeve head zips off with the sleeve the fastening is the armhole zip (at: 'armhole').`,
  // what a piece may claim of its join: earned from the pattern, never assumed
  clothModel: "Each piece in the look carries cloth (say fabric to visitors): {name, weight, drape, hand, suits: {fit, why}, modelled}: how the Remnant Room fabric on its outer face hangs on that piece, from the fabric model the stage draws with (weight, drape class, fold count, how gathers stand, movement, crease). modelled false is the capsule crepe, drawn as designed. Marketplace rows carry hang (how the shown fabric hangs against the maker's) and suits. Use hand and suits.why when asked how a fabric behaves or whether it suits a cut; 'fights' is a reason to offer another fabric, never a refusal.",
  joinClaims: "Each piece's join carries one of three claims (state: construction[].claim): 'pattern measured' (its pattern is drafted here and the join edge, measured back on the stitching line, is the standard length within tolerance), 'pattern drafted' (drafted here to the standard, not measured back) or '3D concept' (shown joined in the preview only; nothing about its join is validated). No claim says a join has been sewn and worn: that is the maker's toile. Say which claim a piece has when asked whether pieces fit together.",
  adjuster: (name, how) => `${name}: ${how}`,
  // every capsule piece is reversible; a one-faced piece (a visitor's design that says so) has a lining
  reversible: "Pieces marked reversible are two full layers, side 1 and side 2, sewn with the seams inside, so they can be worn either way out. Every capsule piece is reversible matte wool crepe, and either face can be made in any fabric and colour The Remnant Room stocks. A one-faced piece has a lining and is worn one way.",
  prices: (least, most, hourly) => `Demo prices, nothing is bought. A marketplace pattern licence is £${least} to £${most}, the studio's own are £${least} each. Made to order adds the fabric, for both sides, and the making at £${hourly} an hour: a top comes to about £150. For one design: madeGBP on its marketplace row. For the outfit: fabric.madeToOrder. What a designer earns is not decided: say so, never a figure.`,
  printing: "Print at 100% (actual size) and check the 5 cm test square before taping pages together. Paper: A4 or US Letter.",
  fabricShopSells: "deadstock fabric, including the capsule's matte wool crepe in Ink, Pearl and Camel, an Oxblood remnant, and reversible pairs of similar weight",
});

/** The fit of a garment group (resolveBands). */
export const FIT = Object.freeze({
  beyond: (over, largest) => `Your ${over.join(" and ")} ${isAre(over.length)} larger than band ${largest}, the largest band.`,
  soMeasure: (beyond) => `${beyond} So these pieces are drafted made to measure.`,
  betterBand: (band) => `Band ${band} or made to measure fits.`,
  measureFits: "Made to measure fits.",
  tight: (band, girths, largest, better) => `Band ${band} is smaller than your ${girths.join(" and ")}: it will be tight. ${largest ? `No band is larger than ${band}.` : better}`,
  loose: (band, girths, tail) => `Band ${band} stays loose on your ${girths.join(" and ")} even fully taken in. ${tail}`,
  looseSmallest: (band) => `Band ${band} is the smallest band, so made to measure fits better.`,
  looseBetter: (band) => `Band ${band} or made to measure fits better.`,
  looseMeasure: "Made to measure fits better.",
  setAsideGroup: (why, names) => `${why ? `${why} ` : ""}${listAnd(names)} can't be drafted for you yet, so ${names.length > 1 ? "they are" : "it is"} set aside.`,
  // the made-to-measure offer, where made to measure can't draft the piece either
  noMeasureSoBetter: ", and made to measure can't be drafted for you yet.",
  noMeasureFits: "; no band is larger, and made to measure can't be drafted for you yet.",
  noMeasureWould: " No band is larger, and made to measure can't be drafted for you yet.",
});

/** Fabric and the DIY kit (the pieces the visitor makes). */
export const FABRIC = Object.freeze({
  none: "No pieces yet, so there is no fabric to buy.",
  // a Remnant Room colour with none left: it can still be chosen and asked for
  onRequest: (names, shop) => `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} out of stock at ${shop}: on request, so ask the shop before you cut.`,
  cutTwice: "Every piece you make is cut twice: once in the side 1 fabric and once in the side 2 plain, then the two layers are sewn together with the seams inside.",
  oneWay: "Side 1 is a one-way print, so its pieces all point the same way; the plain side may be turned to save fabric.",
  // a piece wider than the Remnant Room fabric chosen for it (that fabric comes in one width only)
  tooNarrowShop: (problem, name, w) => String(problem).replace(/wider than your [\d.]+ cm fabric\. Choose a wider fabric/, `wider than ${name}, which comes ${w} cm wide. Choose another fabric`),
});
/** A length as the tech pack prints it: to the millimetre, no trailing nought. */
const toMm = (v) => String(Math.round(v * 10) / 10);
/** The shopping list. Each fastening (join-facts.js fasteningsIn) has an item, what to buy, and a place in `where`. */
export const KIT = Object.freeze({
  zip: ({ at, side, mate, count, cm }) => {
    const kind = at === "seat" || at === "ankle" ? "reversible zip" : "reversible separating zip";
    const half = (at === "join" && side === "attaches") || (at === "armhole" && !mate);
    return `${count > 1 ? `${count} × ` : ""}${kind}, ${toMm(cm)} cm${half ? " (one half of each used)" : ["join", "armhole"].includes(at) ? ", custom cut" : ""}`;
  },
  eyelets: ({ count, laces, laceCm }) => `${count} eyelets and ${laces} laces, about ${laceCm} cm each`,
  buttons: ({ count, mm }) => `${count} buttons, about ${mm} mm`,
  snaps: ({ at, count }) => (at === "lap" ? `${count} hidden snaps, no. 2` : `${count} snaps`),
  ring: ({ cm }) => `ring, ${cm} cm`,
  hook: () => "small hook and loop",
  boning: ({ cm }) => `boning, 6 mm wide, ${toMm(cm)} cm`,
  where: Object.freeze({
    zip: ({ at, side, join, name, mate, count }) => {
      const pair = count > 1 ? ` (one at each ${join === "trouser-leg" ? "leg" : "arm"})` : "";
      if (at === "opening") return `${side} opening`;
      if (at === "armhole" && side === "attaches") return `round the crown of the sleeve${pair}; the other half goes on the armhole it zips to`;
      if (at === "armhole") return mate ? `the armhole${pair}; the other half goes on the sleeves` : `the armhole${pair}, only if sleeves are to zip on`;
      if (at === "seat") return "centre back seam, below the waistband";
      if (at === "ankle") return "side seam above the hem, one in each leg";
      return side === "attaches" ? `zips onto its base${count > 1 ? ", one zip for each of the pair" : ""}` : `the ${name.toLowerCase()}${pair}; the other half goes on the piece that zips on`;
    },
    eyelets: ({ perEdge, underarm, spacingCm }) => `side lacing, ${perEdge ? `${2 * perEdge} eyelets each side, ` : ""}${spacingCm} cm apart${underarm ? `, and ${underarm} under the arms of the sleeves` : ""}`,
    buttons: ({ at }) => ({
      tabs: "a link button each side for the waist tabs, two buttons in each (the tabs are in the pattern)",
      waistband: "a link button where the back waistband closes, two buttons in it",
      band: "a link button on each ankle band, two buttons in each",
    })[at],
    snaps: ({ at }) => ({ wrap: "inside the flap of the wrap", hem: "where the hem opens", armlet: "one on each armlet tab", lap: "the hem of the top, onto the waistband" })[at],
    ring: () => "on the tab at the corner of the wrap",
    hook: () => "at the top of the keyhole",
    boning: () => "in the top edge",
  }),
  waistband: "the waistband",
  eyeletStrips: "the eyelet strips",
  threadInterfacing: "Thread and interfacing",
  threadInterfacingWhy: (parts) => `thread to sew both layers; interfacing for ${parts.join(" and ")}`,
  thread: "Thread",
  threadWhy: "to sew both layers (nothing in these pieces needs interfacing)",
});

/** Notes when a change takes pieces out of the outfit or puts them back. */
export const OUTFIT_NOTES = Object.freeze({
  putBack: (names, what, tight) => {
    const many = names.length > 1;
    return `${many ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]} are` : `${names[0]} is`} back in your outfit: ${many ? "they" : "it"} can be drafted ${what}${tight ? `, but ${many ? "they" : "it"} will be tight` : ""}.`;
  },
  takenOut: (names, why) => `${listAnd(names)} ${names.length > 1 ? "were" : "was"} taken out of your outfit: ${why}`,
  oneOff: " The studio can't draft a one-off piece yet.",
  setAside: (lead, out, many, by, oneOff) => `${lead} ${out} ${many ? "They go back in by themselves" : "It goes back in by itself"} once ${by} let ${many ? "them" : "it"} be drafted.${oneOff}`,
  measurementsSaved: "Your measurements are saved.",
  byMeasurements: "your measurements",
  forMeasurements: "for these measurements",
  measureChosen: "Made to measure is chosen.",
  followsAgain: "Your fit follows your measurements again.",
  byFit: "a fit or new measurements",
  inMeasure: "made to measure",
  inBand: (band) => `in band ${band}`,
  inSuggested: "in your suggested bands",
  scanDropped: (kept) => `These measurements now differ from your scan, so the 3D preview shows a mannequin built from them; "Use these measurements" under the scan brings your scan back.${kept.length ? ` Kept from your scan: ${kept.join(", ")}.` : ""}`,
  leftOutWord: (label, value, lo, hi) => `${label} (${value}; the studio drafts for ${lo} to ${hi} cm)`,
  leftOut: (words, n) => `Left out of your scan: ${words.join(" and ")}. ${n > 1 ? "Typical proportions are" : "A typical proportion is"} used instead; measure with a tape and type ${n > 1 ? "them" : "it"} in if you can.`,
});

/** Refusals of the page's operations (each names the field to fix). */
export const PAGE_REFUSE = Object.freeze({
  facesShape: "Faces must name side1 and/or side2.",
  facesNothing: "Say what to change: a side 1 print or colour, or a side 2 colour. Or reset the fabric.",
  edges: "Edges must be clean or contrast.",
  notAFace: (key) => `"${key}" is not a face. Use side1 (print) or side2 (plain).`,
  faceObject: (key) => `${key} must be an object with a colour${key === "side1" ? " and a print" : ""}.`,
  colourOneOf: (ids) => `Colour must be one of: ${ids.join(", ")}.`,
  printOneOf: (ids) => `Side 1 print must be one of: ${ids.join(", ")}.`,
  side2Plain: "Side 2 is always a plain: give it a colour only.",
  finishOneOf: (key, ids) => `${key} finish must be one of: ${ids.join(", ")}.`,
  fabricOneOf: (ids) => `fabric must be one of The Remnant Room's fabrics: ${ids.join(", ")}.`,
  fabricColourOneOf: (name, ids, palette) => `${name} comes in: ${ids.join(", ")}.${palette ? ` Or give a studio colour (${palette.join(", ")}) without a fabric.` : ""}`,
  fabricNeedsColour: (name, ids) => `Give a colour with the fabric: ${name} comes in ${ids.join(", ")}.`,
  fabricPlain: (name) => `${name} is a plain fabric: side 1 takes it with print plain.`,
  notFaceField: (k, key) => `"${k}" is not something a face has. Give a colour${key === "side1" ? " and a print" : ""}.`,
  estimateInput: "Give measurements and modules.",
  estimateField: (key) => `"${key}" is not something this estimate uses.`,
  estimateModules: "Give at least one module, such as {kind: \"skirt-base\"}.",
  atMostModules: (n) => `At most ${n} modules.`,
  fabricWidth: "Fabric width must be between 70 and 300 cm.",
  measurementsShape: "Measurements must be given by name, in centimetres.",
  body: (shapes, traits) => `Say a size or a shape, such as "UK 14, pear, small bust". Shapes: ${shapes.join(", ")}. Also: ${traits.join(", ")}.`,
  bodySize: (said) => `${said} is outside the size chart (UK 4 to 26). Bust, waist and hips in centimetres work for any figure.`,
  notMeasurement: (key, keys) => `"${key}" is not a measurement this studio uses. Use: ${keys.join(", ")}.`,
  needsNumber: (label) => `${label} needs a number in centimetres.`,
  between: (label, lo, hi) => `${label} should be between ${lo} and ${hi} cm. Please check it.`,
  needed: (label) => `${label} is needed, in centimetres.`,
  hipSmall: (hip, waist) => `Hip (${hip}) is much smaller than waist (${waist}). Measure the hip round the fullest part of the seat.`,
  fitShape: "Fit must be {mode: 'band', band} or {mode: 'measure'}.",
  fitField: (k) => `"${k}" is not part of a fit choice.`,
  fitMode: "Fit mode must be band or measure.",
  band: "Choose a band from A to F, or auto for the band your measurements suggest.",
  pieceKind: "A piece needs a kind, such as skirt-base.",
  pieceField: (k) => `"${k}" is not part of a piece. Give kind and options.`,
  kindOneOf: (kinds) => `Kind must be one of: ${kinds.join(", ")}.`,
  optionsByName: "Options must be given by name.",
  noOption: (label, k, has) => `A ${label.toLowerCase()} has no "${k}" option${has.length ? `; it has ${has.join(" and ")}` : ""}.`,
  optionOneOf: (label, k, values) => `${label}: ${k} must be one of ${values.join(", ")}.`,
  noIndex: (index, n) => (n ? `There is no piece ${index}. The outfit has pieces 0 to ${n - 1}.` : "The outfit is empty."),
  module: "A piece needs a kind.",
  outfitFull: (n) => `An outfit holds at most ${n} pieces here. Remove one first.`,
  presetOneOf: (ids) => `Preset must be one of: ${ids.join(", ")}.`,
  fabricShape: "Give widthCm and/or directional.",
  fabricField: (k) => `"${k}" is not a fabric setting. Use widthCm or directional.`,
  directional: "directional must be true or false.",
  previewShape: "Give motion, face, bodyChangeCm, autoRotate, outline and/or lookbook.",
  previewField: (k) => `"${k}" is not a preview setting.`,
  shotOneOf: (shots) => `shot must be one of: ${shots.join(", ")}.`,
  trueFalse: (k) => `${k} must be true or false.`,
  nothingForLookbook: "There is nothing on the figure to make a lookbook of yet. Design a look or choose one first.",
  motion: "Movement must be still, sway or walk.",
  face: "Face must be side1 (print out) or side2 (plain out).",
  bodyChange: (lo, hi) => `Body change must be between ${lo} and ${hi} cm.`,
  scanUnread: "The scan could not be read.",
  noScan: "There is no measured scan to use yet.",
  nothingToRestore: "Nothing to restore.",
  startInput: "Give mode, and the visitor's request.",
  startField: (k) => `"${k}" is not part of start_design. Give mode, request and focus.`,
  modeOneOf: (ids) => `mode must be one of: ${ids.join(", ")}.`,
  requestText: "request is the visitor's words, as text.",
  focusText: "focus is text.",
  designInput: "Give mode, scope and design (a JSON string).",
  designField: (k) => `"${k}" is not part of make_design. Give mode, scope and design.`,
  designTooMany: (max, n) => `An outfit holds at most ${max} pieces here; this design and the kept pieces make ${n}. Keep fewer pieces.`,
  intentOneOf: (ids) => `intent must be one of: ${ids.join(", ")}.`,
  selectionShape: "Give lookId and/or pieceIndex, or null.",
  selectionField: (k) => `"${k}" is not part of a selection.`,
  noLook: (id, ids) => (ids.length ? `There is no look ${id}. The looks are: ${ids.join(", ")}.` : "There are no looks yet."),
  lookTooMany: (n, max) => `That look and the other pieces make ${n} pieces; an outfit holds at most ${max}. Remove a piece first.`,
  photosFull: "At most 3 reference photos. Remove one first.",
  engineInput: "Give format, and optionally index.",
  engineField: (k) => `"${k}" is not part of a pattern request.`,
  formatOneOf: (ids) => `format must be one of: ${ids.join(", ")}.`,
  nothingToDraft: "The outfit is empty, so there is no pattern to draft.",
  engineFailed: "The pattern engine could not draft these pieces.",
});

/** Embroidery, beads and trims on the design (decoration.js, StudioPage.decorate). */
export const DECOR = {
  guide: (words) => `${words}. In a design it goes in each piece's faces; on the outfit already on the figure use website_restyle decor (no index = the whole outfit). A face may also be a shop fabric: {"fabric":"cotton-velvet","colour":"emerald"} from pageFacts.fabrics.`,
  json: "decor is a JSON list, such as [{\"work\":\"embroidery\",\"motif\":\"vine\",\"place\":\"all-over\",\"colour\":\"gold\"}].",
  empty: "There is nothing on the figure to decorate yet. Put a piece on first.",
  maker: (name) => `${name} is its designer's finished piece, so its decoration stays as they made it. Decorate a piece designed here instead.`,
  nowhere: "None of the pieces on the figure has that place.",
  noPlace: (name, places) => `${name} takes work at: ${places.join(", ")}.`,
  kept: (names) => `${names.join(" and ")} ${names.length > 1 ? "keep" : "keeps"} the designer's own decoration.`,
};
