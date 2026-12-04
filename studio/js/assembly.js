// assembly.js — how Puzzleware pieces go on and come off (BUILD C6, PLAN §5.1). Pure rules and
// storage helpers, no DOM: app.js's page.assemble is the one entry point the page's buttons and
// the assistant both call, and it asks this module whether a piece may attach.
//
//   canAttach(piece, modules, ctx)   the first failing check, in order: slot -> missing-join ->
//                                    side -> band -> occupied -> renderer -> place
//   joinOf(kind), baseOf(kind)       where an extension zips on, and onto what
//   savedModule(m)                   a module as a saved look keeps it (never a photo)
//   readSaved / writeSaved           the saved looks, localStorage "szugar.saved.v1" (at most 12),
//                                    falling back to sessionStorage; every access in try/catch
//   pushUndo(stack, entry)           the assembly undo stack (at most 30), apart from the design
//                                    history (looks.js), which an assembly undo never touches
//
// A module is the page's record of one piece: {uid, kind, options, cut?, drape?, faces, faceOut,
// reversible, name?, pieceId?, look?, piece?, origin?, band?, source?}. `band` is set only on a
// physical piece cut for one band (a piece the page drafts follows the figure's band).
import * as S from "./standard.js";
import { REFUSE } from "./copy.js";

export const SAVED_KEY = "szugar.saved.v1";
export const MAX_SAVED = 12;
export const MAX_UNDO = 30;
export const VERBS = Object.freeze(["attach", "remove", "swap", "reverse", "undo", "save", "open"]);
/** The fields each verb takes besides `do` (BUILD §1 #14). */
export const VERB_FIELDS = Object.freeze({
  attach: ["piece"], swap: ["piece", "with"], reverse: ["piece"], remove: ["piece"], save: ["name"], open: ["name"], undo: [],
});
/** The seven refusal codes, in the order canAttach checks them. */
export const CODES = Object.freeze(["slot", "missing-join", "side", "band", "occupied", "renderer", "place"]);

const BASE_OF = Object.freeze({ "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice", "wrap-extension": "skirt-base" });
const JOIN_OF = Object.freeze({ "skirt-length": "skirt-length", "trouser-leg": "trouser-leg", sleeve: "sleeve", "wrap-extension": "wrap-zip" });
const SLOT_OF = Object.freeze({ bodice: "top", "skirt-base": "lower", "shorts-base": "lower" });

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

/** The base an extension zips onto (null for a base). */
export const baseOf = (kind) => BASE_OF[kind] || null;
/** The join an extension zips on at (null for a base). */
export const joinOf = (kind) => JOIN_OF[kind] || null;
/** The slot a base fills ("top" or "lower"); null for an extension. */
export const slotOf = (kind) => SLOT_OF[kind] || null;

/** The hip a wrap gathers to: its cut's gather.side ('left' unless 'right'). */
export function wrapSide(m) {
  const g = m && isObj(m.cut) && isObj(m.cut.gather) ? m.cut.gather : {};
  return g.side === "right" ? "right" : "left";
}

/** The hip a skirt base's wrap zip runs to, or null when it has none. */
export function zipSide(m) {
  const z = m && isObj(m.cut) ? m.cut.wrapZip : null;
  return z === "left" || z === "right" ? z : null;
}

const no = (code, reason) => ({ ok: false, code, reason });

/**
 * May `piece` go on with `modules` worn? Returns {ok:true} or the first failing check
 * {ok:false, code, reason} in the order of CODES. ctx.replacing: the uid of a worn piece the new
 * one takes the place of (a swap), left out of the checks; ctx.bandOf(module): the band a worn
 * piece is drafted at (for the band check against a piece cut for one band).
 */
export function canAttach(piece, modules, ctx = {}) {
  const { replacing = null, bandOf = () => null } = ctx;
  const others = (Array.isArray(modules) ? modules : []).filter((m) => m && (replacing == null || m.uid !== replacing));
  const kind = piece && piece.kind;
  const baseKind = baseOf(kind);
  if (!baseKind) {
    // a base: one per slot
    const slot = slotOf(kind);
    if (slot && others.some((m) => slotOf(m.kind) === slot)) return no("occupied", REFUSE.occupied(kind));
    return { ok: true };
  }
  const base = others.findLast((m) => m.kind === baseKind);
  if (!base) {
    // nothing to zip onto: a different base in the same place is the wrong place, unless the
    // piece is a wrap (it names the skirt base it needs)
    const lower = others.find((m) => slotOf(m.kind) === slotOf(baseKind));
    if (kind === "wrap-extension" || !lower) return no("slot", REFUSE.slot(kind));
    return no("place", REFUSE.place(kind, lower.kind));
  }
  if (kind === "wrap-extension") {
    const zs = zipSide(base);
    if (!zs) return no("missing-join", REFUSE["missing-join"]);
    const ws = wrapSide(piece);
    if (ws !== zs) return no("side", REFUSE.side(ws, zs));
  }
  const join = joinOf(kind);
  const baseBand = bandOf(base);
  if (piece.band && baseBand && piece.band !== baseBand) {
    return no("band", REFUSE.band({
      joinName: (S.JOINS[join] && S.JOINS[join].name.toLowerCase()) || "zip", pieceKind: kind,
      pieceBand: piece.band, pieceCm: S.joinCircumference(join, piece.band),
      baseBand, baseCm: S.joinCircumference(join, baseBand), baseName: base.kind === "skirt-base" ? "mini" : (base.kind === "bodice" ? "bodice" : "shorts"),
    }));
  }
  if (others.some((m) => m.kind === kind)) return no("occupied", REFUSE.occupied(kind));
  if ((kind === "wrap-extension" && others.some((m) => m.kind === "skirt-length")) || (kind === "skirt-length" && others.some((m) => m.kind === "wrap-extension"))) {
    return no("renderer", REFUSE.renderer);
  }
  return { ok: true };
}

/** The worn extensions that zip onto base module `m` (they come off with it). */
export function attachedTo(m, modules) {
  if (!m || baseOf(m.kind)) return [];
  const sameKind = modules.filter((x) => x.kind === m.kind && x.uid !== m.uid);
  if (sameKind.length) return []; // another base of this kind stays on: its extensions stay too
  return modules.filter((x) => baseOf(x.kind) === m.kind);
}

/** Push an undo entry, keeping at most MAX_UNDO (the oldest go first). */
export function pushUndo(stack, entry, max = MAX_UNDO) {
  const out = [...(Array.isArray(stack) ? stack : []), entry];
  while (out.length > max) out.shift();
  return out;
}

// ---------- saved looks ----------

const MODULE_FIELDS = ["uid", "kind", "options", "cut", "drape", "faces", "faceOut", "reversible", "name", "pieceId", "look", "piece", "origin", "band", "source"];

/** A string with a data: URL in it is never kept (photos never reach a saved look). */
function withoutData(v) {
  if (typeof v === "string") return /data:[a-z]+\/[\w.+-]+;base64,/i.test(v) ? undefined : v;
  if (Array.isArray(v)) return v.map(withoutData).filter((x) => x !== undefined);
  if (isObj(v)) {
    const out = {};
    for (const [k, x] of Object.entries(v)) { const w = withoutData(x); if (w !== undefined) out[k] = w; }
    return out;
  }
  return v;
}

/** A module as a saved look or the tab snapshot keeps it: only the piece's own fields, no image data. */
export function savedModule(m) {
  if (!isObj(m)) return null;
  const out = {};
  for (const k of MODULE_FIELDS) if (m[k] !== undefined && m[k] !== null) out[k] = clone(m[k]);
  if (m.faces === null) out.faces = null;
  return withoutData(out);
}

/** Every storage a saved look may use, in order: this browser's localStorage, then this tab's sessionStorage. */
export function savedStores() {
  const out = [];
  for (const name of ["localStorage", "sessionStorage"]) {
    try { const s = globalThis[name]; if (s && typeof s.getItem === "function") out.push(s); } catch { /* blocked */ }
  }
  return out;
}

/** The saved looks in the first storage that holds a list; [] when none can be read. */
export function readSaved(stores = savedStores()) {
  for (const s of stores) {
    try {
      const raw = s.getItem(SAVED_KEY);
      if (raw == null) continue;
      const list = JSON.parse(raw);
      if (Array.isArray(list)) return list.filter(isObj).slice(-MAX_SAVED);
    } catch { /* blocked or broken: try the next */ }
  }
  return [];
}

/** Write the saved looks to the first storage that takes them (at most MAX_SAVED, no image data). Returns true when kept. */
export function writeSaved(list, stores = savedStores()) {
  const text = JSON.stringify(withoutData((Array.isArray(list) ? list : []).slice(-MAX_SAVED)));
  for (const s of stores) {
    try { s.setItem(SAVED_KEY, text); return true; } catch { /* full or blocked: try the next */ }
  }
  return false;
}

/** Normalised words of a text, for the sample brief check. */
function tokens(text) {
  return new Set(String(text || "").toLowerCase().normalize("NFKD").replace(/[^a-z0-9\s]+/g, " ").split(/\s+/).filter(Boolean));
}

/**
 * True when `text` differs materially from `brief`: the share of words they have in common (of
 * all the words either uses) is under 0.9 (BUILD C6, §1 #8).
 */
export function briefEdited(text, brief) {
  const a = tokens(text), b = tokens(brief);
  if (!a.size || !b.size) return true;
  let shared = 0;
  for (const w of a) if (b.has(w)) shared += 1;
  return shared / (a.size + b.size - shared) < 0.9;
}
