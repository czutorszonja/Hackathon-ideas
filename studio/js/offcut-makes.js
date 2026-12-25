// Small things made from what is left of a look's own cloth: which of The Remnant Room's makes (makes.js) fit the offcuts of
// the page's lay, cloth by cloth, and the ones the visitor said yes to. Pure: app.js keeps the list, view.js shows it.
import { OFFCUT_MAKES, piecesFit } from "./makes.js";

const words = (s) => String(s).toLowerCase().replace(/[^a-z]+/g, " ").trim();
/** The make a visitor or an agent names: its id, its name, or the plain word for it ("the scarf", "tote", "belt"). */
export function findMake(ref) {
  if (typeof ref !== "string" || !ref.trim()) return null;
  const t = words(ref).replace(/^(?:a|an|the|my|that|this|one) /, "").replace(/s$/, "");
  const at = (m) => [words(m.id), words(m.name), words(m.short), ...(ALSO[m.id] || [])];
  return OFFCUT_MAKES.find((m) => at(m).includes(t)) || null;
}
const ALSO = { tote: ["tote", "bag", "shopper"], "fruit-bag": ["fruit bag", "veg bag", "drawstring bag", "produce bag"], sash: ["belt", "sash", "tie belt"], scarf: ["scarf", "neck scarf", "neckerchief"],
  "pocket-square": ["pocket square", "handkerchief", "hanky"], headband: ["headband", "hairband", "head band"], purse: ["purse", "pouch", "zip pouch"], bow: ["bow", "hair bow"], scrunchie: ["scrunchie", "hair tie"] };

const spread = (way) => way.map((p) => p.slice());
const cutText = (way) => way.map(([name, w, l, n]) => `${n > 1 ? `${n} × ` : ""}${name} ${w} × ${l} cm`).join(", ");
/** What a make is, for the page and the agents. */
export function makeFacts(m, way = 0) {
  return { id: m.id, name: m.short, finished: m.finished, cut: cutText(m.ways[way] || m.ways[0]), notions: m.notions, how: m.how, worn: m.worn, joined: way > 0 };
}

/**
 * What the offcuts give. cloths: [{key, name, offcutsCm: [[w, l]], uids}], one per cloth the look is cut from (app.js
 * fabricFor); made: [{id, key, uid}], what the visitor has said yes to. Each made thing takes its pieces from its own cloth
 * first, in turn (when the piece that cloth was for changes colour, it changes with it); what still fits beside them can be
 * made too, from the cloth with the most left.
 * Gives {made: [{...facts, key, cloth, fits}], canMake: [{...facts, key, cloth}]}.
 */
export function makesFrom(cloths, made = []) {
  const used = new Map();
  const wayFor = (m, c) => m.ways.findIndex((way) => piecesFit(c.offcutsCm, [...(used.get(c.key) || []), ...spread(way)]));
  const out = { made: [], canMake: [] };
  for (const x of made) {
    const m = OFFCUT_MAKES.find((q) => q.id === x.id); if (!m) continue;
    const c = cloths.find((q) => q.key === x.key) || cloths.find((q) => x.uid && (q.uids || []).includes(x.uid)); const way = c ? wayFor(m, c) : -1;
    if (way >= 0) used.set(c.key, [...(used.get(c.key) || []), ...m.ways[way]]);
    out.made.push({ ...makeFacts(m, Math.max(0, way)), key: c ? c.key : x.key, cloth: c ? c.name : x.cloth || "", fits: way >= 0 });
  }
  const area = (c) => c.offcutsCm.reduce((s, [w, l]) => s + w * l, 0);
  for (const m of OFFCUT_MAKES) {
    if (made.some((x) => x.id === m.id)) continue;
    const c = cloths.filter((q) => wayFor(m, q) >= 0).sort((a, b) => area(b) - area(a))[0];
    if (c) out.canMake.push({ ...makeFacts(m, wayFor(m, c)), key: c.key, cloth: c.name, uid: (c.uids || [])[0] || "" });
  }
  return out;
}
