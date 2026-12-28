// What a design may be decorated with: the words the agents, the chat without a key, the checks and the
// stage share. Pure data and checks, no DOM; needlework.js draws it.
//
// A piece's faces carry `decor`, a list of up to MAX_DECOR items {work, motif?, place?, colour, accent?,
// size?, draw?}. It is dressing on side 1 of the finished piece: the cut, the seams and the zips stay as
// they are, and a piece turned to its other side is plain. Nothing runs across a zip: every piece
// is decorated by itself, and a base with something zipped on keeps its lower edge plain.

const T = (id, name, main, deep, light, metal = 0) => Object.freeze({ id, name, main, deep, light, metal });
/** The threads, beads and trimmings: metal 1 is metallic thread, which takes the light like metal. */
export const THREADS = Object.freeze([
  T("gold", "gold", "#e0ac4a", "#8f5c14", "#ffe7a8", 1), T("antique-gold", "antique gold", "#b98a3e", "#5e3d12", "#e6c27c", 1),
  T("rose-gold", "rose gold", "#e2a48c", "#8f4e3c", "#ffd9c8", 1), T("copper", "copper", "#c9723f", "#6b2f12", "#f3ae82", 1),
  T("silver", "silver", "#d5dae0", "#747d88", "#ffffff", 1), T("gunmetal", "gunmetal", "#737b86", "#2d323a", "#b9c2cd", 1),
  T("ivory", "ivory", "#f3ead6", "#b8a88a", "#fffaf0"), T("white", "white", "#f8f8f6", "#b9bcc0", "#ffffff"), T("black", "black", "#1b1a1d", "#060607", "#4a4950"),
  T("red", "red", "#c01f2e", "#650b15", "#ef5a5a"), T("oxblood", "oxblood", "#6d1620", "#33070c", "#a8434b"), T("coral", "coral", "#f0785a", "#9c3c26", "#ffb39c"),
  T("orange", "orange", "#e8842b", "#8f470c", "#ffbb75"), T("yellow", "yellow", "#f2c83f", "#a07712", "#ffeb9a"), T("blush", "blush pink", "#eab8b4", "#a8706e", "#ffe2de"),
  T("pink", "hot pink", "#e2357f", "#841343", "#ff85b5"), T("lilac", "lilac", "#b9a0d6", "#6b5191", "#e2d3f3"), T("purple", "purple", "#6a3a8c", "#331548", "#a678c6"),
  T("sky", "sky blue", "#8dbbe0", "#416c93", "#cfe5f7"), T("blue", "blue", "#2f57ad", "#132a5e", "#7c9fe2"), T("navy", "navy", "#1f2a52", "#0a1029", "#55649a"),
  T("teal", "teal", "#1d8583", "#0a4342", "#69c2be"), T("green", "green", "#2f7d4c", "#123d22", "#7cbd8f"), T("sage", "sage", "#93a583", "#55644a", "#c9d6bd"),
  T("brown", "brown", "#7a4d2c", "#3a2110", "#b98a62"), T("tonal", "the fabric's own colour", null, null, null),
]);
export const THREAD_IDS = Object.freeze(THREADS.map((t) => t.id));
export const threadOf = (id) => THREADS.find((t) => t.id === id) || null;

/** Worked on the fabric itself: sewn, or printed in flat colour (no thread, no shine). */
export const SURFACE_WORKS = Object.freeze(["embroidery", "sequins", "beads", "print"]);
/** Sewn on along an edge or as one thing at one place. */
export const TRIM_WORKS = Object.freeze(["piping", "braid", "pearls", "lace", "fringe", "ruffle", "buttons", "bow"]);
export const WORKS = Object.freeze([...SURFACE_WORKS, ...TRIM_WORKS]);
export const MOTIFS = Object.freeze(["vine", "blossom", "rose", "leaf", "scroll", "star", "moon", "sun", "butterfly", "heart", "dot", "fan", "lattice", "own"]);
/**
 * all-over: evenly over the piece; rising: thick at the lower edge, thinning upwards; falling: from the upper
 * edge down; neckline, waist, hem, cuff: a border along that edge; front, back: one large motif.
 */
export const PLACES = Object.freeze(["all-over", "rising", "falling", "neckline", "waist", "hem", "cuff", "front", "back"]);
export const SIZES = Object.freeze(["small", "medium", "large"]);
export const MAX_DECOR = 4;
/** A drawing of one's own (motif own): one line of text, shapes parted by "|", each "colour path" or "colour line 2 path". */
export const MAX_SHAPES = 16;
export const DRAW_CHARS = 3200;

/** Where each kind of piece can carry work. "waist" is the upper edge of a skirt, shorts or legs. */
const TAKES = Object.freeze({
  bodice: ["all-over", "rising", "falling", "neckline", "hem", "front", "back"],
  sleeve: ["all-over", "rising", "falling", "cuff"],
  "skirt-base": ["all-over", "rising", "falling", "waist", "hem", "front", "back"],
  "skirt-length": ["all-over", "rising", "falling", "hem", "front", "back"],
  "shorts-base": ["all-over", "rising", "falling", "waist", "hem"],
  "trouser-leg": ["all-over", "rising", "falling", "hem"],
});
export const placesFor = (kind) => TAKES[kind] || [];
/** The edge a trim sits on when none is named. */
const EDGE = Object.freeze({ bodice: "neckline", sleeve: "cuff", "skirt-base": "hem", "skirt-length": "hem", "shorts-base": "hem", "trouser-leg": "hem" });

/** The words above in one line, for the design agent (App.startDesign guide.decor, and what a refused decor answers). */
export const DECOR_TEXT = `faces.decor[{work ${WORKS.join("|")} motif ${MOTIFS.join("|")} place ${PLACES.join("|")} colour/accent ${THREAD_IDS.join("|")} size small|[medium]|large}]<=${MAX_DECOR}: embroidery, beads, a print or trims on any fabric, velvet too. motif own + draw "ivory M20 70 C.. Z | gold line 2 M8 90 L..": your own drawing, a thread colour and an SVG path in a 0-100 box per shape, filled or line wide`;

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
/**
 * A drawing's shapes [{d, colour?, line?}], or null when it is not one: "ivory M20 70 C22 88 74 84 90 78 Z | gold line 2 M8 90
 * L96 92". d is SVG path data and nothing else (numbers and the path letters), in a box from 0 to 100.
 */
export function shapesOf(draw) {
  if (typeof draw !== "string" || !draw.trim() || draw.length > DRAW_CHARS) return null;
  const out = [];
  for (const part of draw.split("|").map((x) => x.trim()).filter(Boolean)) {
    const m = /^(?:([a-z][a-z-]*)\s+)?(?:line\s*:?\s*([\d.]+)\s+)?([Mm]\s*[\d.+-][\s\d.,+\-eEMmZzLlHhVvCcSsQqTtAa]*)$/.exec(part);
    if (!m || (m[1] && !THREAD_IDS.includes(m[1]))) return null;
    const line = Number(m[2]) || 0;
    out.push({ d: m[3].trim(), ...(m[1] ? { colour: m[1] } : {}), ...(line > 0 ? { line: Math.min(12, Math.max(0.5, line)) } : {}) });
  }
  return out.length && out.length <= MAX_SHAPES ? out : null;
}

/**
 * Check a list of decorations: {ok, decor} with the defaults filled in, or {ok: false, path, reason}. null and []
 * take everything off.
 */
export function checkDecor(list) {
  if (list === null) return { ok: true, decor: [] };
  const no = (path, reason) => ({ ok: false, path, reason });
  if (!Array.isArray(list)) return no("decor", "decor is a list of decorations; [] takes them off.");
  if (list.length > MAX_DECOR) return no("decor", `A piece takes at most ${MAX_DECOR} decorations.`);
  const out = [];
  for (const [i, given] of list.entries()) {
    const at = `decor[${i}]`;
    if (!isObj(given)) return no(at, "A decoration is an object {work, motif, place, colour}.");
    // "All over", "rose gold", "color": the same words, written another way
    const x = Object.fromEntries(Object.entries(given).map(([k, v]) => [k === "color" ? "colour" : k, k === "draw" || typeof v !== "string" ? v : v.trim().toLowerCase().replace(/[\s_]+/g, "-")]));
    for (const k of Object.keys(x)) if (!["work", "motif", "place", "colour", "accent", "size", "draw"].includes(k)) return no(`${at}.${k}`, `A decoration has no "${k}": use work, motif, place, colour, accent, size, draw.`);
    const pick = (k, list2, def) => (x[k] === undefined ? def : list2.includes(x[k]) ? x[k] : undefined);
    const work = pick("work", WORKS, x.motif || x.draw ? "embroidery" : undefined);
    if (!work) return no(`${at}.work`, `work is one of: ${WORKS.join(", ")}.`);
    const surface = SURFACE_WORKS.includes(work), d = { work };
    if (surface) {
      d.motif = pick("motif", MOTIFS, x.draw ? "own" : "vine");
      if (!d.motif) return no(`${at}.motif`, `motif is one of: ${MOTIFS.join(", ")}. For anything else use own, with draw.`);
    } else if (x.motif !== undefined && !MOTIFS.includes(x.motif)) return no(`${at}.motif`, `motif is one of: ${MOTIFS.join(", ")}.`);
    d.place = !surface && x.place === "edge" ? "edge" : pick("place", PLACES, surface ? (d.motif === "own" ? "front" : "all-over") : "edge");
    if (!d.place) return no(`${at}.place`, `place is one of: ${PLACES.join(", ")}.`);
    d.colour = pick("colour", THREAD_IDS, "gold");
    if (!d.colour) return no(`${at}.colour`, `colour is one of: ${THREAD_IDS.join(", ")}.`);
    const accent = pick("accent", THREAD_IDS, null);
    if (accent === undefined) return no(`${at}.accent`, `accent is one of: ${THREAD_IDS.join(", ")}.`);
    if (accent) d.accent = accent;
    d.size = pick("size", SIZES, "medium");
    if (!d.size) return no(`${at}.size`, `size is one of: ${SIZES.join(", ")}.`);
    if (d.motif === "own") {
      if (!shapesOf(x.draw)) return no(`${at}.draw`, `motif own needs draw, your drawing: shapes parted by |, each a thread colour and an SVG path in a box from 0 to 100 ("ivory M20 70 C22 88 74 84 90 78 Z | gold line 2 M8 90 L96 92"), at most ${MAX_SHAPES} shapes and ${DRAW_CHARS} characters.`);
      d.draw = x.draw.trim();
    }
    out.push(d);
  }
  return { ok: true, decor: out };
}

/** One thing at one place: on a whole outfit it goes on one piece only. */
const single = (d) => d.place === "front" || d.place === "back" || d.work === "bow" || d.work === "buttons";
const FIRST = ["bodice", "skirt-base", "skirt-length", "shorts-base", "sleeve", "trouser-leg"];
/**
 * One list for a whole outfit, shared out: what repeats goes on every piece that has the place, one large motif
 * or a bow on one piece (the bodice, or the first that takes it). kinds: the pieces' kinds; returns a list for each.
 */
export function shareDecor(kinds, decor) {
  const out = kinds.map(() => []);
  for (const d of decor) {
    const can = kinds.map((k, i) => (decorFor(k, [d]).length ? i : -1)).filter((i) => i >= 0);
    if (!single(d)) { for (const i of can) out[i].push(d); continue; }
    const best = can.sort((a, b) => FIRST.indexOf(kinds[a]) - FIRST.indexOf(kinds[b]))[0]; if (best !== undefined) out[best].push(d);
  }
  return out;
}

/** The decorations a piece of this kind can carry, each at a place it has: a neckline border on sleeves is left out. below: something is worn or zipped on under its lower edge. */
export function decorFor(kind, decor, { below = false } = {}) {
  if (!Array.isArray(decor)) return [];
  return decor.map((d) => {
    const place = d.place !== "edge" ? d.place : d.work === "fringe" && kind === "bodice" ? "hem" : EDGE[kind];
    if (!place) return null;
    if (d.work === "buttons") return kind === "bodice" || kind === "sleeve" ? { ...d, place } : null;
    if (!placesFor(kind).includes(place)) return null;
    // (the lower edge of a base is where the next piece goes on: it stays plain, and a border goes on the lower piece)
    if (below && kind === "bodice" ? place === "hem" && TRIM_WORKS.includes(d.work) : below && (place === "hem" || place === "rising")) return null;
    return { ...d, place };
  }).filter(Boolean);
}

const PLACE_WORDS = { "all-over": "all over", rising: "rising from the lower edge", falling: "falling from the top edge", neckline: "at the neckline", waist: "at the waist", hem: "at the hem", cuff: "at the cuffs", front: "on the front", back: "on the back", edge: "along the edges" };
const MOTIF_WORDS = { vine: "vines", blossom: "blossom", rose: "roses", leaf: "leaves", scroll: "scrolls", star: "stars", moon: "moons and stars", sun: "suns", butterfly: "butterflies", heart: "hearts", dot: "dots", fan: "fans", lattice: "a lattice", own: "its own motif" };
/** One decoration in a few words: "gold embroidery, vines all over". */
export function decorWords(d) {
  const c = threadOf(d.colour), colour = d.colour === "tonal" ? "tone-on-tone" : c ? c.name : "";
  const two = d.accent && threadOf(d.accent) ? ` and ${d.accent === "tonal" ? "tone-on-tone" : threadOf(d.accent).name}` : "";
  const noun = { beads: "beading" }[d.work] || d.work;
  return `${colour}${two} ${noun}, ${SURFACE_WORKS.includes(d.work) ? `${MOTIF_WORDS[d.motif]} ` : ""}${PLACE_WORDS[d.place]}`.trim();
}
