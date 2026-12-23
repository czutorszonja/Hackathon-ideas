// The studio's designed looks: the history the look card shows (at most 8), the last options set,
// and the small texts the assistant and the page read about a look. Pure ES module, no DOM.
//
// A look is {id, name, mode, scope, parent, option, presetId, brief, borrowed, note, signature,
// pieces, lookbook, terms, describe, at, cloth?}. Its pieces are design-spec pieces {kind, cut, faces?,
// drape?}, whose faces keep the design spec's palette colours only; cloth, beside them, keeps each
// piece's Remnant Room fabric faces (cleanCloth), so a fabric the visitor chose survives the look
// being put back on the stage, saved and restored (app.js withShopCloth). The look on the stage is always read back from the outfit's modules (app.js), so
// a look and the 3D can never disagree; the history keeps each look as it was made.
//
// Saved looks (keep.js, this tab only) are checked again on restore through the design spec's
// own validateDesign, so a changed or hand-edited snapshot can never put an unchecked cut on
// the page.
import { validateDesign, signature, fashionpediaTerms, describeCut, DESIGN_KINDS } from "./design-spec.js";

export const MAX_LOOKS = 8;
export const SUMMARY_MAX = 300;
export const LOOK_MODES = Object.freeze(["create", "edit", "options", "preset"]);
export const INTENTS = Object.freeze(["create", "edit", "options"]);

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const str = (v, n) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n) : "");

let counter = 0;
/** A short id that is unique on this page: "lk-<time>-<n>". */
export function newLookId(prefix = "lk") {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}

/**
 * Only the design fields of a piece: {kind, cut, faces?, drape?, reversible?}. Any design kind
 * (DESIGN_KINDS: the six Standard kinds); `reversible` is kept only
 * when false (a one-faced piece; every capsule piece is reversible).
 */
export function cleanPiece(p) {
  if (!isObj(p) || !DESIGN_KINDS.includes(p.kind)) return null;
  const out = { kind: p.kind, cut: isObj(p.cut) ? clone(p.cut) : {} };
  if (isObj(p.faces)) out.faces = clone(p.faces);
  if (typeof p.drape === "string") out.drape = p.drape;
  if (p.reversible === false) out.reversible = false;
  return out;
}

/**
 * A look's Remnant Room cloth: one entry per piece (n), each null or {side1?, side2?} with the shop
 * fabric face {fabric, colour, print?, finish?} (ids only, checked again by the page when it is put
 * on a piece). null when no piece has one, so a palette-only look carries no cloth at all.
 */
export function cleanCloth(x, n) {
  if (!Array.isArray(x) || x.length !== n) return null;
  const id = (v) => typeof v === "string" && /^[a-z0-9-]{1,40}$/.test(v);
  const out = x.map((c) => {
    if (!isObj(c)) return null;
    const piece = {};
    for (const side of ["side1", "side2"]) {
      const f = c[side];
      if (!isObj(f) || !id(f.fabric) || !id(f.colour)) continue;
      piece[side] = { fabric: f.fabric, colour: f.colour };
      for (const k of ["print", "finish"]) if (id(f[k])) piece[side][k] = f[k];
    }
    return Object.keys(piece).length ? piece : null;
  });
  return out.some(Boolean) ? out : null;
}

/** A brief with every text clipped to its schema length and only the known fields. */
export function cleanBrief(b) {
  if (!isObj(b)) return { concept: "", silhouette: "" };
  const out = {};
  for (const [k, n] of [["concept", 140], ["silhouette", 220], ["front", 160], ["back", 160], ["construction", 220], ["fabric", 160], ["not", 140]]) {
    const v = str(b[k], n);
    if (v || k === "concept" || k === "silhouette") out[k] = v;
  }
  if (Array.isArray(b.borrowed)) {
    out.borrowed = b.borrowed.filter(isObj).slice(0, 6).map((x) => ({ from: str(x.from, 8), take: str(x.take, 100), into: str(x.into, 12) }));
  }
  return out;
}

/**
 * An edit's brief: the new brief's fields win where they are given, the old ones stay where
 * the edit says nothing, and the borrowed list stays unless the edit gives a new one.
 */
export function mergeBrief(before, next) {
  const a = cleanBrief(before), b = cleanBrief(next);
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (k === "borrowed") { if (v.length) out.borrowed = v; continue; }
    if (v) out[k] = v;
  }
  return out;
}

/** A complete look record. Pieces are copied; terms, describe and signature come from the spec. */
export function makeLook(input) {
  const pieces = (Array.isArray(input.pieces) ? input.pieces : []).map(cleanPiece).filter(Boolean);
  const brief = cleanBrief(input.brief);
  const cloth = cleanCloth(input.cloth, pieces.length);
  return {
    id: input.id || newLookId(),
    name: str(input.name, 24) || "Untitled",
    mode: LOOK_MODES.includes(input.mode) ? input.mode : "create",
    scope: str(input.scope, 12) || "new",
    parent: typeof input.parent === "string" ? input.parent.slice(0, 40) : null,
    option: Number.isInteger(input.option) ? input.option : null,
    presetId: typeof input.presetId === "string" ? input.presetId.slice(0, 32) : null,
    brief,
    borrowed: brief.borrowed || [],
    note: str(input.note, 420),
    signature: signature(pieces),
    pieces,
    lookbook: isObj(input.lookbook) ? { detail: str(input.lookbook.detail, 12) || "auto", movement: str(input.lookbook.movement, 8) || "auto" } : { detail: "auto", movement: "auto" },
    terms: fashionpediaTerms(pieces),
    describe: pieces.map((p) => describeCut(p.kind, p.cut)),
    at: Number.isFinite(input.at) ? input.at : Date.now(),
    ...(cloth ? { cloth } : {}),
  };
}

/**
 * Add a look to the history (newest last), keeping at most MAX_LOOKS. The oldest looks go
 * first, never the one named in keepId (the look on the stage).
 */
export function pushLook(list, look, keepId = look.id) {
  const out = [...(Array.isArray(list) ? list : []).filter((l) => l.id !== look.id), look];
  while (out.length > MAX_LOOKS) {
    const i = out.findIndex((l) => l.id !== keepId && l.id !== look.id);
    out.splice(i < 0 ? 0 : i, 1);
  }
  return out;
}

const clip = (s, n) => (s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s);

/**
 * The look in 300 characters or less: its name, concept and silhouette, then its
 * Fashionpedia terms. What getState shows the assistant; the full brief goes to start_design.
 */
export function lookSummary(look) {
  if (!isObj(look)) return "";
  const terms = (look.terms || fashionpediaTerms(look.pieces || [])).join(" · ");
  const b = look.brief || {};
  const head = [b.concept, b.silhouette].filter(Boolean).join(" ");
  const tail = terms ? ` Terms: ${terms}.` : "";
  const room = SUMMARY_MAX - tail.length - look.name.length - 2;
  const body = head ? `${look.name}: ${clip(head, Math.max(40, room))}` : look.name;
  return clip(`${body}${tail}`, SUMMARY_MAX);
}

/** The look as start_design's `selected` shows it: the full spec, the brief and the note. */
export function selectedSpec(look) {
  if (!isObj(look)) return null;
  return {
    id: look.id, name: look.name, mode: look.mode, scope: look.scope,
    brief: look.brief, note: look.note, signature: look.signature, lookbook: look.lookbook,
    pieces: look.pieces.map((p, index) => ({ index, ...p, describe: describeCut(p.kind, p.cut) })),
  };
}

/**
 * A look's pattern status from its drafts (draftModule's patternStatus and conceptFeatures), so the
 * look card never calls a piece drafted that the drafter reports as a 3D concept. E counts as not
 * drafted unless the visitor entered measurements.
 */
export function lookPattern(drafts, { measured = false } = {}) {
  const per = drafts.map((d, i) => {
    const feats = Array.isArray(d.conceptFeatures) ? d.conceptFeatures : [];
    const concept = feats.filter((f) => f.status === "C").map((f) => f.label);
    const engine = feats.filter((f) => f.status === "E").map((f) => f.label);
    const status = d.patternStatus || "drafted";
    const drafted = !concept.length && (!engine.length || measured);
    return { index: i, kind: d.kind, status, drafted, concept, engine };
  });
  const n = per.filter((p) => p.drafted).length;
  const concepts = [...new Set(per.flatMap((p) => p.concept))];
  const engines = [...new Set(per.flatMap((p) => p.engine))];
  const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || "");
  const parts = [`Pattern: ${n} of ${per.length} ${per.length === 1 ? "piece" : "pieces"} drafted`];
  if (concepts.length) parts.push(`3D concept for now, with the nearest base pattern drafted: ${and(concepts.map((l) => `the ${l}`))}`);
  if (engines.length) parts.push(`${measured ? "drafted by the pattern engine from your measurements" : "drafted by the pattern engine once you enter your measurements"}: ${and(engines.map((l) => `the ${l}`))}`);
  return { drafted: n, total: per.length, pieces: per, text: `${parts.join("; ")}.` };
}

/** What a look's fabric does, per piece kind ("crisp" or "crisp (bodice), fluid (skirt length)"). */
export function drapeText(pieces) {
  const list = (pieces || []).filter((p) => p && p.kind && p.kind !== "shorts-base" && p.kind !== "skirt-base");
  const all = list.length ? list : (pieces || []);
  const d = all.map((p) => ({ kind: p.kind, drape: p.drape || "medium" }));
  const set = [...new Set(d.map((x) => x.drape))];
  if (set.length <= 1) return set[0] || "medium";
  return d.map((x) => `${x.drape} (${x.kind.replace("-", " ")})`).join(", ");
}

// ---------- saved looks (keep.js) ----------

/** A saved look, checked again through validateDesign; null when it no longer passes. */
export function checkSavedLook(x) {
  if (!isObj(x) || !Array.isArray(x.pieces) || !x.pieces.length) return null;
  const brief = cleanBrief(x.brief);
  const design = { name: str(x.name, 24) || "Untitled", brief: { ...brief, concept: brief.concept || "", silhouette: brief.silhouette || "" }, note: str(x.note, 420), pieces: x.pieces.map(cleanPiece).filter(Boolean) };
  if (isObj(x.lookbook)) design.lookbook = x.lookbook;
  let v;
  // level false: a saved look keeps its cut as it was made, one-sided or not (symmetry applies to new designs)
  try { v = validateDesign("create", "new", JSON.stringify(design), { level: false }); } catch { return null; }
  if (!v.ok) return null;
  return makeLook({
    id: typeof x.id === "string" && /^[\w-]{1,40}$/.test(x.id) ? x.id : undefined,
    name: v.look.name, mode: x.mode, scope: x.scope, parent: x.parent, option: x.option, presetId: x.presetId,
    brief: v.look.brief, note: v.look.note, pieces: v.look.pieces, lookbook: v.look.lookbook, at: x.at, cloth: x.cloth,
  });
}

/** The saved options set {setId, looks}, checked again; null when it no longer passes. */
export function checkSavedOptions(x) {
  if (!isObj(x) || !Array.isArray(x.looks) || x.looks.length < 2) return null;
  const looks = x.looks.slice(0, 3).map((L) => ({
    name: str(L && L.name, 24) || "Option", direction: str(L && L.direction, 120),
    brief: { ...cleanBrief(L && L.brief) }, note: str(L && L.note, 420),
    pieces: (L && Array.isArray(L.pieces) ? L.pieces : []).map(cleanPiece).filter(Boolean),
  }));
  for (const L of looks) { if (!L.brief.concept) delete L.brief; if (!L.direction) delete L.direction; if (!L.note) delete L.note; }
  let v;
  try { v = validateDesign("options", "new", JSON.stringify({ name: "Options", brief: { concept: "", silhouette: "" }, note: "", looks }), { level: false }); } catch { return null; }
  if (!v.ok) return null;
  return makeOptionsSet(v.looks, typeof x.setId === "string" && /^[\w-]{1,40}$/.test(x.setId) ? x.setId : undefined);
}

/** An options set {setId, looks:[{n, name, direction, brief, note, pieces, signature, terms, describe}]}. */
export function makeOptionsSet(looks, setId = newLookId("set")) {
  return {
    setId,
    looks: looks.map((L, i) => {
      const pieces = (L.pieces || []).map(cleanPiece).filter(Boolean);
      return {
        n: i + 1, name: str(L.name, 24) || `Option ${i + 1}`, direction: str(L.direction, 120),
        brief: cleanBrief(L.brief), note: str(L.note, 420), pieces,
        signature: signature(pieces), terms: fashionpediaTerms(pieces), describe: pieces.map((p) => describeCut(p.kind, p.cut)),
      };
    }),
  };
}

/** The look a preset stands for (presets with a cut). */
export function lookFromPreset(preset, pieces) {
  return makeLook({
    id: `preset-${preset.id}`, name: preset.name || preset.label, mode: "preset", scope: "new", presetId: preset.id,
    brief: preset.brief, note: preset.note, pieces, lookbook: preset.lookbook,
  });
}

