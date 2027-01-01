// The short design form: a way out for a small AI model that cannot fill in the whole one.
// Every model starts with the whole form (design-spec.js). After SHORT_AFTER refused tries at one new
// design, the refusal also offers this form: a kind, a shape, a length and a colour word per piece. The page
// turns it into a whole design, which goes through the same checks as any other.
import { COLOUR_IDS, CUT_FIELDS, DESIGN_KINDS, VOCAB } from "./design-spec.js";
import { clothIn, coloursOf } from "./stylist.js";

/** Refused tries at one new design before the short form is offered. */
export const SHORT_AFTER = 2;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const word = (v) => (typeof v === "string" ? v.trim().toLowerCase().replace(/[\s_]+/g, "-") : "");
const say = (v, max) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max).trim() : "");
// the cut setting each kind's shape and length words belong to (a base has neither)
const SHAPE = { bodice: ["neck", "style"], sleeve: ["sleeve", "profile"], "skirt-length": ["skirt", "silhouette"], "trouser-leg": ["leg", "silhouette"] };
const LENGTH = { bodice: ["body", "length"], sleeve: ["sleeve", "length"], "skirt-length": ["skirt", "length"], "trouser-leg": ["leg", "length"] };
// a custom sleeve is nothing without its numbers
const wordsOf = (at) => (at ? VOCAB[at[0]][at[1]].values.filter((w) => w !== "custom") : []);

/** The short form in words, for the refusal that offers it. */
export const SHORT_FORM = `{"pieces":[{"kind":"trouser-leg","shape":"straight","length":"ankle","colour":"white"}]}. ${Object.keys(SHAPE).map((k) => `${k}: shape ${wordsOf(SHAPE[k]).join("|")}, length ${wordsOf(LENGTH[k]).join("|")}`).join("; ")}. colour: any colour word.`;

/** Is this design (a JSON string) in the short form? Any piece with a cut or faces means the whole form. */
export function isShortDesign(design) {
  let d; try { d = JSON.parse(design); } catch { return false; }
  return isObj(d) && Array.isArray(d.pieces) && d.pieces.length > 0
    && d.pieces.every((p) => isObj(p) && p.cut === undefined && p.faces === undefined)
    && d.pieces.some((p) => ["shape", "length", "colour"].some((k) => p[k] !== undefined));
}

// A colour word -> a face: a studio colour by its id, or else the shop's cloth in or nearest that colour.
function faceIn(text, piece) {
  const id = word(text);
  if (COLOUR_IDS.includes(id)) return { print: "plain", colour: id };
  const colour = coloursOf(text)[0];
  const got = colour && clothIn(colour, { fabric: "wool-crepe/pearl", parts: [piece] });
  if (!got) return null;
  const [fabric, shade] = got.key.split("/");
  return { face: { fabric, colour: shade }, note: got.note };
}

/**
 * The whole design for a short one: {design (a JSON string), warnings}. request: the visitor's words, for the
 * brief and for a colour the form leaves out. A word the page does not know is left out with a warning; a wrong
 * kind is left as it is, for the page's own check to refuse.
 */
export function wholeDesign(design, { request = "", note = "" } = {}) {
  const d = JSON.parse(design), warnings = [];
  const pieces = d.pieces.map((p, i) => {
    const kind = word(p.kind) || p.kind, cut = {};
    if (!DESIGN_KINDS.includes(kind)) return { kind: p.kind };
    for (const [key, map] of [["shape", SHAPE], ["length", LENGTH]]) {
      const at = map[kind], said = word(p[key]);
      if (!said) continue;
      if (at && CUT_FIELDS[kind].includes(at[0]) && wordsOf(at).includes(said)) cut[at[0]] = { ...cut[at[0]], [at[1]]: said };
      else warnings.push(`design.pieces[${i}].${key}: "${said.slice(0, 40)}" is not one of its words; the plain default was used.`);
    }
    const asked = say(p.colour, 60);
    const got = (asked && faceIn(asked, { kind, cut })) || faceIn(request, { kind, cut }) || { print: "plain", colour: "pearl" };
    if (got.note) warnings.push(got.note);
    return { kind, cut, faces: { side1: got.face || got } };
  });
  const name = say(d.name, 24) || "Simple design";
  return {
    design: JSON.stringify({
      name, brief: { concept: say(request, 140) || name, silhouette: pieces.map((p) => [p.cut && Object.values(p.cut).map((c) => Object.values(c).join(" ")).join(" "), p.kind].filter(Boolean).join(" ")).join(", ").slice(0, 220) },
      note: say(d.note, 420) || note, ...(Array.isArray(d.keep) ? { keep: d.keep } : {}), pieces,
    }),
    warnings,
  };
}
