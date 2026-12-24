// The stylist: how the Studio chooses cloth when it dresses the figure itself, and how it keeps
// what the visitor chose. Shared by the marketplace, the fitting colour picker, the agents' tools
// and the no-key model (no DOM here).
//
// The rules (docs/brand.md, "Styling"):
// - Browsing shows each design as its maker presented it (item.fabric). Nothing here changes a listing.
// - When the Studio puts a piece on by itself, or assembles a look, it coordinates: the pieces of
//   one garment read as one (shorts and legs, a mini and its length, a top and its sleeves), and the
//   garments together make one look: monochrome, tonal, a curated palette, or a deliberate colour
//   block. A quiet neutral may keep a maker's rich colour as the one accent.
// - What the visitor chose is never overridden: a colour or fabric they named, a palette they asked
//   for, or "the original". Each piece carries who chose its cloth (module.chosen): "visitor",
//   "palette:<id>", "stylist" or "maker". A swap while a palette is worn keeps the palette; a change
//   to one piece leaves the others as they are.
// - Fabrics are The Remnant Room's own (fabric-options.js). A colour the shop has not got is said
//   to be the closest, never invented; a colour with no metres left is "on request".
import { fabrics, cloth, wornCloth, asFace, recolour, aliases, clothsIn } from "./swatches.js";
import { isMini, MINI_SLEEVE_ID } from "./fitting-set.js";
import { pieces, zipPart } from "./collective-data.js";
import { baseOf } from "./assembly.js";
import { clothOf as hangOf, weightBand } from "./cloth.js";

// ---------------------------------------------------------------- colour maths (CIE Lab, scaled to 0..1)
const srgb = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => srgb(parseInt(hex.slice(i, i + 2), 16)));
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [(116 * f(y) - 16) / 100, 5 * (f(x) - f(y)), 2 * (f(y) - f(z))];
}
export const gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const chroma = (hex) => { const [, a, b] = lab(hex); return Math.hypot(a, b); };
const hue = (hex) => { const [, a, b] = lab(hex); return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360; };
const turn = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
const lightness = (hex) => lab(hex)[0];

/** The cloth the stage can show on the outside: everything but the linings. */
export const outer = () => fabrics.filter((f) => f.fabric !== "cupro-lining");
/** A quiet cloth: the neutrals, blacks, greys, browns and the darkest blues, which go with anything. */
export function quiet(f) {
  if (!f) return false;
  if (["neutral", "black", "grey", "brown"].includes(f.family)) return true;
  return f.family === "blue" && lightness(f.hex) < 0.28;
}
/** Two cloths of one colour family and hue, apart in depth: shades of one colour. */
export function tonal(a, b) {
  const A = cloth(a), B = cloth(b);
  if (!A || !B) return false;
  if (quiet(A) && quiet(B)) return Math.abs(lightness(A.hex) - lightness(B.hex)) > 0.08 || A.family === B.family;
  if (quiet(A) !== quiet(B)) return false;
  return turn(hue(A.hex), hue(B.hex)) < 32;
}

// ---------------------------------------------------------------- the curated palettes
// top | bottom | accent are what each role wears; members are the colours (ids) a palette owns, so
// that a pair of cloths from one palette reads as meant. asks: the colour words that name it.
export const PALETTES = [
  { id: "sunset", name: "Sunset", kind: "colour block", top: "ponte-roma/hot-pink", bottom: "ponte-roma/tangerine", accent: "ponte-roma/lemon",
    asks: [["pink", "orange", "yellow"]], hot: true, members: ["hot-pink", "tangerine", "lemon", "coral", "ember"] },
  { id: "espresso", name: "Espresso", kind: "complementary neutrals", top: "ponte-roma/vanilla", bottom: "ponte-roma/espresso", accent: "silk-crepe-de-chine/champagne",
    asks: [["white", "beige", "brown"], ["white", "brown"], ["cream", "brown"], ["white", "sand", "brown"]], members: ["vanilla", "espresso", "champagne", "white", "stone", "ivory", "pearl", "ecru", "nude"] },
  { id: "cherry", name: "Cherry", kind: "monochrome", top: "ponte-roma/cherry", bottom: "ponte-roma/cherry", accent: "ponte-roma/cherry",
    asks: [], members: ["cherry", "garnet", "oxblood", "signal"] },
  { id: "caramel", name: "Caramel", kind: "tonal neutrals", top: "silk-crepe-de-chine/ivory", bottom: "wool-crepe/camel", accent: "caramel-cotton/caramel",
    asks: [["cream", "beige", "caramel", "brown"], ["cream", "caramel", "brown"], ["cream", "beige", "caramel"], ["beige", "caramel", "brown"], ["cream", "caramel"], ["beige", "caramel"], ["cream", "beige"], ["caramel", "brown"], ["beige", "brown"]],
    members: ["ivory", "champagne", "vanilla", "ecru", "stone", "caramel", "camel", "espresso", "nude", "pearl", "white"] },
  { id: "sorbet", name: "Sorbet", kind: "soft complementary", top: "viscose-challis/blush", bottom: "cotton-chambray/sky", accent: "silk-crepe-de-chine/dusty-rose",
    asks: [["peach", "pink", "blue"], ["pink", "blue"], ["peach", "pink"], ["peach", "blue"]], light: true, members: ["blush", "sky", "dusty-rose", "ice", "ivory", "vanilla"] },
  { id: "butter", name: "Butter", kind: "soft complementary", top: "ponte-roma/vanilla", bottom: "ponte-roma/lemon", accent: "viscose-challis/blush",
    asks: [["yellow", "pink", "cream"], ["yellow", "pink"], ["yellow", "cream"]], light: true, members: ["lemon", "vanilla", "blush", "ivory", "dusty-rose", "white"] },
  { id: "rosewood", name: "Rosewood", kind: "complementary", top: "viscose-challis/blush", bottom: "ponte-roma/cherry", accent: "silk-crepe-de-chine/dusty-rose",
    asks: [["red", "pink"]], members: ["cherry", "blush", "dusty-rose", "garnet", "oxblood", "coral"] },
];
export const paletteById = (id) => PALETTES.find((p) => p.id === id) || null;

/** The role a piece plays in a palette: the small caps are the accent, a top and its sleeves the top, the rest the bottom. */
export const roleOf = (m) => (isMini(m) ? "accent" : m.kind === "bodice" || m.kind === "sleeve" ? "top" : "bottom");
export const shadeFor = (m, way) => way[roleOf(m)];
/** The garment a piece belongs to: a top with its sleeves, or the lower garment with its zip-on part. */
export const garmentOf = (m) => (m.kind === "bodice" || m.kind === "sleeve" ? "top" : "lower");
/** The piece on the figure that this piece makes one garment with (its base, its extension, its top or its sleeves). */
export function partnerOf(m, modules) {
  const base = baseOf(m.kind);
  if (base) return modules.find((x) => x.kind === base) || null;
  return modules.find((x) => x !== m && baseOf(x.kind) === m.kind) || null;
}

// The colour words a request may use for a palette, as the palettes' asks spell them.
const TOKENS = [
  [/\b(?:off[- ]?white|cream|creamy|ivory|vanilla|ecru|eggshell|oyster)\b/, "cream"],
  [/\bwhites?\b/, "white"],
  [/\b(?:beige|sand|sandy|stone|oat|oatmeal|taupe|nude|champagne|biscuit)\b/, "beige"],
  [/\b(?:caramel|camel|tan|toffee|honey|cognac|butterscotch)\b/, "caramel"],
  [/\b(?:chocolate|brown|espresso|coffee|mocha|cocoa|chestnut)\b/, "brown"],
  [/\b(?:peach|apricot)\b/, "peach"],
  [/\b(?:pinks?|rose|blush|fuchsia|magenta|raspberry)\b/, "pink"],
  [/\b(?:blues?|sky)\b/, "blue"],
  [/\b(?:yellows?|butter|lemon|mustard)\b/, "yellow"],
  [/\b(?:oranges?|tangerine|coral|ember)\b/, "orange"],
  [/\b(?:reds?|cherry|garnet|oxblood|wine|burgundy|crimson|scarlet)\b/, "red"],
];
const HOT = /\b(?:hot|bright|neon|vivid|electric|bold|loud)\b/, LIGHT = /\b(?:light|soft|pale|baby|pastel|pastels|powder|dusty|muted|blush)\b/;
/** The curated palette a list of colour words asks for ("peach, light pink and light blue" is Sorbet), or null. */
export function paletteFor(words) {
  const text = ` ${String(Array.isArray(words) ? words.join(" ") : words).toLowerCase()} `;
  const asked = new Set(TOKENS.filter(([re]) => re.test(text)).map(([, t]) => t));
  if (asked.size < 2) return null;
  const hot = HOT.test(text), light = LIGHT.test(text);
  const same = (a, b) => a.length === b.size && a.every((t) => b.has(t));
  const fits = PALETTES.filter((p) => !(hot && p.light) && !(light && p.hot));
  return fits.find((p) => p.asks.some((a) => same(a, asked))) ||
    fits.map((p) => [p, p.asks.reduce((n, a) => Math.max(n, a.every((t) => asked.has(t)) ? a.length : 0), 0)]).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
}

/**
 * A whole request for a palette by name or by its colours ("try the sunset look", "style me in
 * cream, caramel and chocolate", "the espresso palette"), or for one colour or shades of one
 * ("all one colour", "tonal", "shades of blue"): a palette id, "mono", "tonal", or undefined.
 * Whole requests only, so “a cherry skirt” can still be a search or a single-piece edit.
 */
export function requestedPalette(text) {
  const t = String(text).trim().toLowerCase();
  if (/^(?:(?:please|can you|could you) )*(?:make (?:it|everything|the (?:look|outfit)) |(?:go |all |wear )?)(?:monochrome|monochromatic|(?:all )?(?:in )?one colour|a single colour|head to toe)(?: please)?[.!?]*$/.test(t)) return "mono";
  if (/^(?:(?:please|can you|could you) )*(?:make (?:it|everything|the (?:look|outfit)) |(?:go |all |wear )?)(?:tonal|shades of (?:one|the same) colour|tone on tone)(?: please)?[.!?]*$/.test(t)) return "tonal";
  const match = /^(?:(?:please|can you|could you) )*(?:try|wear|apply|use|switch to|give me|style (?:me|it|this|the look|the outfit) in|dress (?:me|it) in|change (?:my |the )?(?:whole )?(?:look|outfit) to) (?:a |the )?(.+?)(?: look| palette| outfit| colours| tones| shades)?(?: please)?[.!?]*$/.exec(t);
  if (!match) return;
  const name = match[1];
  if (name === "neutral" || name === "neutrals") return "espresso";
  if (name === "monochrome" || name === "one colour") return "mono";
  const way = PALETTES.find((p) => p.id === name || p.name.toLowerCase() === name);
  if (way) return way.id;
  const tones = name.split(/(?:,\s*(?:and )?| and | & )/).sort().join(" ");
  if (tones === "orange pink yellow") return "sunset";
  if (tones === "beige brown white") return "espresso";
  return paletteFor(name)?.id;
}


// ---------------------------------------------------------------- the colours people name
// Each is the colour most people mean by the word; the nearest listed cloth is worked out from it
// (understand.js reads the same table). A name the shop has as a label or an alias is left to
// the shop's own cloths.
export const NAMED_COLOURS = {
  // each colour is the one most people mean by the word; the nearest listed cloth is worked out
  "baby blue": "#a9c8e2", "sky blue": "#8fc1e3", "light blue": "#9dbfdc", "pale blue": "#b8d0e2", "ice blue": "#bfd6df", "royal blue": "#2a4b9b", "electric blue": "#2f5fd0", "cobalt": "#1f4aa0", "dark blue": "#1c2747", "denim blue": "#3d5a86", "powder blue": "#b4c9da",
  "bottle green": "#145c43", "forest green": "#1f4d38", "dark green": "#145c43", "light green": "#a9bf9c", "mint green": "#a5c9b2", "olive green": "#7d7550", "lime green": "#b5cf3a", "army green": "#6d6a45", "hunter green": "#1f4a38", "racing green": "#134a36", "sea green": "#2b7f7a", "pea green": "#9aae5e",
  "baby pink": "#edc4c4", "light pink": "#e7b8b0", "pale pink": "#ecc9c3", "bright pink": "#ef227d", "neon pink": "#ff2d8a", "dark pink": "#b8456f", "rose gold": "#cf9a88", "dusty pink": "#c48e8e",
  "off white": "#f1ead8", "burnt orange": "#a2491f", "dark red": "#6e1a2a", "blood red": "#7a1420", "wine red": "#5f1a28", "cherry red": "#bd0c36", "brick red": "#9c3f2a", "bright red": "#b3122b", "dark grey": "#2e333b", "light grey": "#c0c2c4", "dark brown": "#492418", "light brown": "#a47b52", "dark purple": "#4a2340", "light purple": "#b9a4c9", "bright yellow": "#ffe065", "pale yellow": "#fff0b0",
  lilac: "#c0aad0", lavender: "#b7a6d6", mauve: "#a37c9c", violet: "#6b3b86", aubergine: "#3f1d36", grape: "#5a2a5a", magenta: "#d01d78", fuchsia: "#e0257f", raspberry: "#b01648", salmon: "#e88a76", peach: "#f2b092", apricot: "#eeb079", terracotta: "#b0553a", copper: "#a9592f", bronze: "#8f6a3a", gold: "#c9952b", golden: "#c9952b", silver: "#bfc6cc", turquoise: "#2b9a9a", aqua: "#4fb0b5", aquamarine: "#6cc0b0", cyan: "#3bb0c9", petrol: "#1f4f5c", jade: "#2f8a68", mint: "#b2d3bf", lime: "#b5cf3a", olive: "#7d7550", moss: "#6d7046",
  maroon: "#581213", wine: "#5f1a28", bordeaux: "#5a1524", claret: "#6a1526", crimson: "#a3122e", scarlet: "#c2182b", ruby: "#8f1230", brick: "#9c3f2a", beige: "#d3c3a5", tan: "#b48a60", sand: "#cdbd9c", taupe: "#978a7c", nude: "#d9b79c", chocolate: "#492418", coffee: "#5a3826", mocha: "#6b4a38", cognac: "#8f4f28", chestnut: "#6a3422", charcoal: "#2e333b", slate: "#59626c", anthracite: "#2b2e33", platinum: "#dcdcd8", snow: "#f7f5ef", eggshell: "#f1ead8", bone: "#e8dfcb", buttermilk: "#fff5db", banana: "#ffe065", canary: "#ffe065", amber: "#e8962e", honey: "#d49a3a", ochre: "#c9952b", saffron: "#e39a2a", pumpkin: "#d9661f", coral: "#e0705a", bubblegum: "#f08ab8", neon: "#fa540f",
  "soft pink": "#e7b8b0", "pale yellow": "#f3e6a8", "butter yellow": "#f2dc8c", "soft yellow": "#f2dc8c", "soft blue": "#a9c8e2", "cornflower": "#7a9bd6", "duck egg": "#bcd3cf", "soft green": "#b7c9a8", "cream white": "#f1ead8", "warm white": "#f4ede0", "chocolate brown": "#492418", "caramel brown": "#b57a3f", "milk chocolate": "#6b4226",
};
const NAMES = [...new Set([...Object.keys(NAMED_COLOURS), ...Object.keys(aliases), ...fabrics.flatMap((f) => [f.label.toLowerCase(), f.colour.replaceAll("-", " ")])])].sort((a, b) => b.length - a.length);
/**
 * Every colour a request names, in order: [{name, hex}] ("peach, light pink and light blue" is
 * three; "light pink" is not "pink"). hex comes from the table above, or the shop's first cloth
 * of that name.
 */
export function coloursOf(text) {
  let t = ` ${String(text).toLowerCase().replace(/[^a-z0-9#]+/g, " ").trim()} `;
  // "light wash" is a denim finish, "rose" and "poppy" are designs, "stone" a measure
  t = t.replace(/ light wash /g, " light-wash ").replace(/ (\d{1,2}) stone /g, " $1 ");
  const found = [];
  for (const name of NAMES) {
    if (name === "neon" || name.length < 3) continue;
    let at;
    while ((at = t.indexOf(` ${name} `)) >= 0) {
      const hex = NAMED_COLOURS[name] || (clothsIn(name)[0] || {}).hex;
      if (hex) found.push({ name, hex, at });
      t = `${t.slice(0, at + 1)}${"_".repeat(name.length)}${t.slice(at + 1 + name.length)}`;
    }
  }
  return found.sort((a, b) => a.at - b.at).map(({ name, hex }) => ({ name, hex }));
}
/** The listed cloths in exactly this colour (a label or alias of the shop's), any stock, in the shop's order. */
export const exactly = (name) => clothsIn(name).filter((f) => f.fabric !== "cupro-lining");

/**
 * The Remnant Room cloth for a named colour on a design: an exact match when the shop has the
 * colour (in stock, else on request), otherwise the nearest listed cloth, said to be the
 * closest. Prefers the design's own fabric, then a fabric that suits the part.
 * :return: {key, exact, onRequest, note}
 */
export function clothIn(colour, item, { fabric = null } = {}) {
  const part = item.parts[0];
  const own = cloth(item.fabric)?.fabric;
  const suits = (f) => (fabric ? f.fabric === fabric : suitability(f, part) >= 1);
  const order = (list) => [...list].sort((a, b) => Number(b.fabric === own) - Number(a.fabric === own) || Number(suits(b)) - Number(suits(a)) || Number(b.stock > 0) - Number(a.stock > 0));
  const exact = order(exactly(colour.name).filter((f) => !fabric || f.fabric === fabric));
  const stocked = exact.filter((f) => f.stock > 0 && suits(f));
  if (stocked.length) return { key: stocked[0].key, exact: true, onRequest: false, note: "" };
  if (exact.length && exact.some((f) => f.stock > 0)) return { key: exact.find((f) => f.stock > 0).key, exact: true, onRequest: false, note: "" };
  const near = (list) => nearest(colour.hex, list);
  if (exact.length) {
    const alt = near(outer().filter((f) => f.stock > 0 && suits(f)));
    return { key: exact[0].key, exact: true, onRequest: true, note: `${cloth(exact[0].key).name} is on request at The Remnant Room (none listed)${alt ? `; ${lower(alt.f.name)} is the nearest in stock` : ""}.` };
  }
  const pool = outer().filter((f) => f.stock > 0 && suits(f));
  const best = near(pool.length ? pool : outer().filter((f) => f.stock > 0));
  if (!best) return { key: item.fabric, exact: false, onRequest: false, note: "" };
  // the shop's own name for the colour ("light pink" is its blush, "sand" its stone): the colour itself
  if (best.d < SAME) return { key: best.f.key, exact: true, onRequest: false, note: "" };
  return { key: best.f.key, exact: false, onRequest: false, note: `No exact ${colour.name} at The Remnant Room; ${lower(best.f.name)} is the closest.` };
}
/** How far apart two colours may be and still be the same colour by another name (CIE Lab, scaled). */
export const SAME = 0.07;
/** The colours of a request the shop has not got at all (no listed cloth within SAME of them). */
export const unstocked = (colours) => colours.filter((c) => { const n = nearest(c.hex, outer().filter((f) => f.stock > 0)); return !n || n.d >= SAME; });

/**
 * The cloth a design should be shown in for the colours a request names, and why. One colour: that
 * colour. Several: the curated palette they ask for (Sorbet for peach, light pink and light blue),
 * each design taking its role's shade in its own fabric; or, with no such palette, the first colour on
 * tops, the second on lower garments, the third on small sleeves. Honest about what the shop has.
 * :return: {key, by:"visitor", why, colour, note?, onRequest?}
 */
export function recommend(item, colours, { fabric = null, accent = null } = {}) {
  if (!colours || !colours.length) return null;
  const part = item.parts[0];
  const role = roleOf({ kind: part.kind, cut: part.cut });
  const way = colours.length > 1 && !accent ? paletteFor(colours.map((c) => c.name)) : null;
  const sayAsked = `the ${colours.map((c) => c.name).join(", ").replace(/, ([^,]+)$/, " and $1")} you asked for`;
  if (way && !fabric) {
    let shade = asOneWith(item, way[role]);
    let f = cloth(shade);
    const nearAsked = colours.map((c) => ({ c, d: gap(lab(c.hex), lab(f.hex)) })).sort((a, b) => a.d - b.d)[0];
    // the asked colour this role stands for, when the shop has it: "ivory" stays ivory, not the palette's vanilla
    if (nearAsked && nearAsked.d < 0.25 && nearAsked.d >= SAME) {
      const got = clothIn(nearAsked.c, item);
      if (got.exact && !got.onRequest) { shade = got.key; f = cloth(shade); }
    }
    // a palette's shades are chosen on purpose; what is said is only what the shop has not got at all
    const missing = unstocked(colours);
    const uses = [...new Set(["top", "bottom", "accent"].map((r) => cloth(way[r])).filter(Boolean).map((x) => lower(x.label)))];
    const note = missing.length ? `No exact ${missing.map((c) => c.name).join(" or ")} at The Remnant Room; the ${way.name} palette uses ${uses.join(", ").replace(/, ([^,]+)$/, " and $1")}.` : "";
    return { key: shade, by: "visitor", why: `the ${way.name} palette’s ${role}, for ${sayAsked}`, colour: (nearAsked && nearAsked.c ? nearAsked.c : colours[0]).name, note, onRequest: !(f && f.stock > 0) };
  }
  // "predominantly cream with pink accents": the accent on the small pieces, the rest in the main colour
  const main = accent ? colours.filter((c) => c !== accent) : colours;
  const pick = accent && role === "accent" ? accent : main.length === 1 ? main[0] : main[{ top: 0, bottom: 1, accent: 2 }[role]] || main[0];
  const got = clothIn(pick, item, { fabric });
  const f = cloth(got.key);
  return { key: got.key, by: "visitor", why: colours.length > 1 ? `${pick.name}, of ${sayAsked}` : got.exact ? `the ${pick.name} you asked for` : `the closest here to the ${pick.name} you asked for`, colour: pick.name, note: got.note, onRequest: got.onRequest || !(f && f.stock > 0) };
}

/** Why a cloth suits a part, in a phrase: its hand, and what changes from the maker's cloth. */
export function fabricWhy(item, key) {
  const f = cloth(key);
  if (!f) return "";
  const part = item.parts.find((p) => p.kind === "skirt-length" || p.kind === "trouser-leg") || item.parts[0]; // the part that hangs
  const fit = suitability(f, part), ownFit = suitability(cloth(item.fabric), part); // measured against the maker's choice
  const hand = character(key);
  const own = key === item.fabric;
  const suits = own ? "the maker’s own choice for this cut" : fit >= ownFit ? "made for this cut" : fit >= ownFit - 1 ? "suits this cut" : "a different hang from the maker’s cloth";
  const change = own ? "" : hangNote(item.fabric, key, part.drape || null);
  return [hand ? `${hand[0].toUpperCase()}${hand.slice(1)}, ${suits}.` : "", change].filter(Boolean).join(" ");
}

// ---------------------------------------------------------------- what a design is made for
const SILHOUETTE_USE = { straight: "straight-skirt", pencil: "straight-skirt", column: "straight-skirt", "a-line": "a-line", flared: "flared", circle: "flared", godet: "flared", trumpet: "flared", gathered: "gathered", tiered: "gathered", pleated: "pleated", balloon: "gathered", tapered: "trousers", wide: "trousers" };
/** The shop's goodFor words a part asks of its cloth. */
export function usesOf(part) {
  const c = (part && part.cut) || {};
  if (part.kind === "bodice" || part.kind === "sleeve") return ["tops"];
  if (part.kind === "shorts-base" || part.kind === "trouser-leg") return ["trousers"];
  const s = (c.skirt && c.skirt.silhouette) || (c.leg && c.leg.silhouette);
  const uses = [SILHOUETTE_USE[s] || "straight-skirt"];
  const folds = (c.skirt && c.skirt.folds) || (c.shape && c.shape.folds);
  if (folds === "gathered" && !uses.includes("gathered")) uses.push("gathered"); // gathers want a cloth that gathers
  return uses;
}
/** How well a fabric suits a design's part: its drape, then what the shop says it is good for. */
export function suitability(f, part) {
  if (!f || f.fabric === "cupro-lining") return -1;
  const drape = (part && part.drape) || "medium";
  let n = f.drape === drape ? 2 : f.drape === "medium" || drape === "medium" ? 1 : 0;
  if (usesOf(part).some((u) => (f.goodFor || []).includes(u))) n += 1;
  if (part && part.cut && part.cut.body && part.cut.body.fit === "bodycon" && f.stretch) n += 1;
  return n;
}
/** A fabric's character, in a phrase a stylist would say. */
export function character(key) {
  const f = cloth(key);
  if (!f) return "";
  const drape = { fluid: "fluid", crisp: "crisp", medium: "soft but stable" }[f.drape] || "";
  const weight = f.weightGsm ? weightBand(f.weightGsm) : ""; // the cloth model's bands: one set of words for a weight
  const finish = { sheen: "with a soft sheen", velvet: "with the depth of a pile", denim: "with a twill surface", matte: "matte" }[f.finish] || "";
  return [weight, drape, (f.fibre || "").toLowerCase(), finish].filter(Boolean).join(" ").replace(/\s+/g, " ") +
    (f.stretch ? ", with stretch" : "");
}
/**
 * How a change of fabric would change the hang of a design made in `from`: the cloth model's own
 * words (js/cloth.js: weight, drape class, folds, gathers, movement, crease), or "" when the two
 * cloths hang alike. designDrape is the design's drape word in the maker's cloth.
 */
export function hangNote(from, to, designDrape = null) {
  const a = cloth(from), b = cloth(to);
  if (!a || !b || a.fabric === b.fabric) return "";
  const design = designDrape || "medium"; // a design without a drape word is drawn at medium: the words follow the stage
  const h = hangOf(b.fabric, design, a.fabric);
  const k = h.k || {};
  const changed = h.drape !== design || Object.values(k).some((v) => Math.abs(v - 1) >= 0.2) || weightBand(h.gsm) !== weightBand(Number(a.weightGsm) || h.gsm);
  if (!changed || !h.hand) return "";
  // the hand reads "<weight> and <class>: <how it falls>, …": the weight and class are said by
  // character() beside this note, so the note says how the hang changes
  return `Made in ${lower(b.name)} rather than the maker’s ${lower(a.name)}, it would hang differently: ${h.hand.slice(h.hand.indexOf(": ") + 2)}.`;
}
const lower = (s) => (s ? s[0].toLowerCase() + s.slice(1) : s);
/** A piece's name as the stylist says it: the design's, without " · base" or " · extension". */
const nameOf = (page, m) => page.nameOf(m).replace(/ · (?:base|extension)$/, "").toLowerCase();

// ---------------------------------------------------------------- finding a cloth
/** The listed cloths of a colour label (ignoring fabric), stocked first. */
const inLabel = (label) => outer().filter((f) => f.label === label).sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
/** The nearest listed cloth to a colour, among `among` (stocked), with its distance. */
export function nearest(hex, among = outer().filter((f) => f.stock)) {
  const want = lab(hex);
  return among.map((f) => ({ f, d: gap(want, lab(f.hex)) })).sort((a, b) => a.d - b.d)[0] || null;
}
/** The same colour in a piece's own fabric (exact label), else the nearest in that fabric if close, else null. */
function sameColourIn(fabric, key) {
  const want = cloth(key);
  if (!want) return null;
  const own = outer().filter((f) => f.fabric === fabric && f.stock);
  return own.find((f) => f.label === want.label) || (nearest(want.hex, own) || {}).d < 0.06 && nearest(want.hex, own).f || null;
}
/** The colours a design may take so that it reads as one garment with `key`: the same colour in its fabric, or the very cloth. */
export function asOneWith(item, key) {
  const same = sameColourIn(cloth(item.fabric)?.fabric, key);
  return same ? same.key : key;
}

/** The catalogue item a module came from (uid "mk-<id>-<n>"), with the whole design of a zip-on part, or null. */
export function itemOf(uid) {
  const m = /^mk-(.+)-(\d+)$/.exec(String(uid || ""));
  if (!m) return null;
  const id = m[1];
  const whole = pieces.find((p) => p.id === id);
  if (!whole) return null;
  return Number(m[2]) === 1 && whole.parts.length > 1 ? zipPart(whole) : whole;
}
/** The cloth a module's maker listed it in (a capsule piece: its own faces), or null. */
export function originalCloth(m) {
  const item = itemOf(m && m.uid);
  return item ? item.fabric : null;
}

// ---------------------------------------------------------------- who chose a cloth
export const CHOSEN = /^(?:visitor|stylist|maker|sample|palette:[a-z-]{1,24})$/;
export const chosenOf = (m) => (m && CHOSEN.test(m.chosen || "") ? m.chosen : "sample");
export const byVisitor = (m) => /^(?:visitor|palette:)/.test(chosenOf(m));
/** The palette the figure wears, when the visitor asked for one and it still shows. */
export function wornPalette(page) {
  const ids = page.modules.map((m) => chosenOf(m)).filter((c) => c.startsWith("palette:")).map((c) => c.slice(8));
  return ids.length ? paletteById(ids.sort((a, b) => ids.filter((x) => x === b).length - ids.filter((x) => x === a).length)[0]) : null;
}

// ---------------------------------------------------------------- the decisions
/**
 * The cloth a marketplace design should be shown or fitted in, given what the figure wears.
 * `request` is the visitor's brief (a colour or fabric in it wins); `replacing` the uids of pieces
 * the design would take the place of. Browsing with nothing on the figure keeps the maker's cloth.
 * :return: {key, by, why}
 */
export function clothFor(item, page, { requested = null, replacing = [], tone = null } = {}) {
  const maker = { key: item.fabric, by: "maker", why: `${item.maker}’s own ${lower(cloth(item.fabric)?.name || "cloth")}` };
  if (requested) return { key: requested, by: "visitor", why: "as you asked" };
  if (!page) return maker;
  const part = item.parts[0];
  const worn = page.modules.filter((m) => !replacing.includes(m.uid));
  if (!worn.length) return maker;
  const way = tone ? null : wornPalette(page);
  const fake = { kind: part.kind, cut: part.cut };
  if (way) return { key: asOneWith(item, shadeFor(fake, way)), by: `palette:${way.id}`, why: `the ${way.name} palette’s ${roleOf(fake)}` };
  // "shades of one colour", "all one colour": with what is worn, in the design's own fabric where it comes in it
  if (tone) {
    const anchor = [...worn].sort((a, b) => Number(byVisitor(b)) - Number(byVisitor(a)) || Number(garmentOf(b) === "lower") - Number(garmentOf(a) === "lower"))[0];
    const ak = wornCloth(page, anchor)?.key;
    if (!ak) return maker;
    const A = cloth(ak);
    if (tone === "tonal") {
      const kin = outer().filter((f) => f.stock && f.key !== ak && f.label !== A.label && tonal(f.key, ak) && suitability(f, fake) >= 1).sort((a, b) => Math.abs(lightness(a.hex) - lightness(A.hex)) - Math.abs(lightness(b.hex) - lightness(A.hex)));
      if (kin[0]) return { key: kin[0].key, by: "visitor", why: `a shade of the ${lower(A.label)} you wear, as you asked` };
    }
    const same = sameColourIn(cloth(item.fabric)?.fabric, ak);
    return { key: same ? same.key : ak, by: "visitor", why: `one colour with the ${nameOf(page, anchor)}, as you asked` };
  }
  const partner = partnerOf(fake, worn);
  if (partner) {
    const pk = wornCloth(page, partner)?.key;
    if (pk) {
      // one garment: the very cloth of the piece it joins (a panel continues the mini, a leg the shorts,
      // sleeves the bodice). The piece already worn is never changed under it: "keep my mini" means the
      // mini. The maker's own cloth is a tap away (Original design), and fabricWhy says what the change
      // does to the hang.
      return { key: pk, by: "stylist", why: `one garment with the ${nameOf(page, partner)}` };
    }
  }
  // another garment: the look as a whole
  const anchor = [...worn].sort((a, b) => Number(byVisitor(b)) - Number(byVisitor(a)) || Number(garmentOf(b) === "lower") - Number(garmentOf(a) === "lower"))[0];
  const ak = wornCloth(page, anchor)?.key;
  if (!ak) return maker;
  const A = cloth(ak), own = cloth(item.fabric);
  if (own && own.label === A.label) return { key: item.fabric, by: "stylist", why: `one colour with the ${nameOf(page, anchor)}` };
  // two quiet cloths go together as they are (ink with pearl, camel with ivory)
  if (own && own.stock && quiet(A) && quiet(own)) return { key: item.fabric, by: "stylist", why: `${own.label.toLowerCase()} with the ${A.label.toLowerCase()} ${nameOf(page, anchor)}` };
  // a quiet anchor lets a maker's rich colour be the one accent; a quiet design goes with anything
  if (own && own.stock && quiet(A) !== quiet(own)) return { key: item.fabric, by: "stylist", why: quiet(A) ? `${own.label.toLowerCase()} as the one accent on ${A.label.toLowerCase()}` : `a quiet ${own.label.toLowerCase()} with the ${A.label.toLowerCase()}` };
  const pal = PALETTES.filter((p) => p.members.includes(A.colour));
  if (own && pal.some((p) => p.members.includes(own.colour))) return { key: item.fabric, by: "stylist", why: `${own.label.toLowerCase()} and ${A.label.toLowerCase()} sit in one palette` };
  if (own && tonal(item.fabric, ak)) return { key: item.fabric, by: "stylist", why: `a shade of the ${A.label.toLowerCase()}` };
  // the design's fabric in the anchor's colour (monochrome), else a palette shade, else the anchor's cloth
  const same = sameColourIn(own?.fabric, ak);
  if (same) return { key: same.key, by: "stylist", why: `one colour with the ${nameOf(page, anchor)}` };
  const role = roleOf(fake);
  for (const p of pal) {
    const k = p[role];
    if (k && k !== ak && cloth(k)?.stock) return { key: k, by: "stylist", why: `the ${p.name} palette, with your ${A.label.toLowerCase()}` };
  }
  return { key: ak, by: "stylist", why: `one colour with the ${nameOf(page, anchor)}` };
}

/**
 * A plan for the whole figure: the cloth each piece should wear for a direction, as
 * [{uid, key, why}] for the pieces that change. The visitor's own choices are kept unless `all`
 * (the visitor asked for the whole look). direction: {palette} | {mono} | {tonal} | {custom:[keys]}.
 */
export function plan(page, direction, { all = false, modules = page.modules } = {}) {
  const keep = (m) => !all && byVisitor(m);
  const out = [];
  const put = (m, key, why) => { if (key && wornCloth(page, m)?.key !== key) out.push({ uid: m.uid, key, why }); };
  if (direction.palette) {
    const way = typeof direction.palette === "string" ? paletteById(direction.palette) : direction.palette;
    if (!way) return out;
    for (const m of modules) if (!keep(m)) put(m, shadeFor(m, way), `the ${way.name} palette’s ${roleOf(m)}`);
    return out;
  }
  if (direction.custom) {
    // colours named for the look, in order: the top first, then the lower garment, then the sleeves' accent
    const keys = direction.custom.filter(Boolean);
    const byRole = { top: keys[0], bottom: keys[1] || keys[0], accent: keys[2] || keys[0] };
    for (const m of modules) if (!keep(m)) put(m, asOneWith({ fabric: wornCloth(page, m)?.key || byRole[roleOf(m)] }, byRole[roleOf(m)]), "the colours you asked for");
    return out;
  }
  const free = modules.filter((m) => !keep(m));
  const anchor = direction.anchor ? modules.find((m) => m.uid === direction.anchor) : [...modules].sort((a, b) => Number(byVisitor(b)) - Number(byVisitor(a)) || Number(garmentOf(b) === "lower") - Number(garmentOf(a) === "lower"))[0];
  const ak = anchor && wornCloth(page, anchor)?.key;
  if (!ak) return out;
  if (direction.tonal) {
    const A = cloth(ak), kin = outer().filter((f) => f.stock && f.key !== ak && tonal(f.key, ak)).sort((a, b) => lightness(a.hex) - lightness(b.hex));
    const lighter = kin.filter((f) => lightness(f.hex) > lightness(A.hex) + 0.06), darker = kin.filter((f) => lightness(f.hex) < lightness(A.hex) - 0.06);
    const pick = (m) => {
      if (garmentOf(m) === garmentOf(anchor)) return ak;
      const list = roleOf(anchor) === "top" ? (darker.length ? darker : lighter) : (lighter.length ? lighter : darker);
      const f = list.find((x) => x.fabric === wornCloth(page, m)?.fabric) || list.at(roleOf(anchor) === "top" ? 0 : -1);
      return f ? f.key : ak;
    };
    for (const m of free) if (m !== anchor) put(m, pick(m), `a shade of the ${cloth(ak).label.toLowerCase()}`);
    return out;
  }
  // monochrome: every piece in the anchor's colour, in its own fabric where the shop has it
  for (const m of free) if (m !== anchor) put(m, asOneWith({ fabric: wornCloth(page, m)?.key || ak }, ak), `one colour with the ${nameOf(page, anchor)}`);
  return out;
}

/** A plan applied in one fitting (one Undo), each changed piece marked with who chose it. */
export function apply(page, changes, by, { available = null } = {}) {
  if (!changes.length) return { ok: true, changed: [], kind: "styling", message: "" };
  const moved = changes.filter((c) => { const m = [...page.modules, ...(available || page.available)].find((x) => x.uid === c.uid); return m && wornCloth(page, m)?.key !== c.key; });
  const byUid = new Map(changes.map((c) => [c.uid, c]));
  const dress = (m) => {
    const c = byUid.get(m.uid);
    if (!c) return m;
    const f = cloth(c.key);
    if (!f) return m;
    const side = m.faceOut || "side1";
    const face = { ...asFace(f), ...(side === "side1" ? { print: "plain" } : {}) };
    return page.checkSavedModule({ ...m, faces: { ...(m.faces || page.faces), [side]: face }, chosen: c.by || by }) || m;
  };
  const modules = page.modules.map(dress);
  const shelf = (available || page.available).map(dress);
  const result = page.commitAssembly("colour", { modules, available: shelf });
  if (!result.ok) return result;
  const onRequest = moved.map((c) => cloth(c.key)).filter((f) => f && !f.stock).map((f) => f.name);
  return { ok: true, changed: moved.map((c) => c.uid), kind: "styling", message: "", ...(onRequest.length ? { onRequest: `${onRequest.join(", ")}: on request at The Remnant Room.` } : {}) };
}

/**
 * The whole figure styled one way, at the visitor's request: a palette by id, "mono", "tonal", or a
 * list of colours. The sample's own attachments on the shelf follow, so the next swap matches.
 */
export function styleOutfit(page, direction) {
  if (!page.modules.length) return { ok: false, field: "palette", reason: "Choose a palette and an outfit first." };
  const way = typeof direction === "string" && paletteById(direction);
  const d = way ? { palette: way } : direction === "mono" ? { mono: true } : direction === "tonal" ? { tonal: true } : typeof direction === "object" && direction ? direction : null;
  if (!d) return { ok: false, field: "palette", reason: "Choose a palette and an outfit first." };
  const by = way ? `palette:${way.id}` : "visitor";
  const fitting = [...page.modules, ...page.available].some((m) => m.uid === MINI_SLEEVE_ID);
  const changes = plan(page, d, { all: true });
  // one colour or tonal: the pieces that stay as they are become the visitor's choice too (the anchor of the look)
  if (!way) for (const m of page.modules) if (!changes.some((c) => c.uid === m.uid) && wornCloth(page, m)) changes.push({ uid: m.uid, key: wornCloth(page, m).key, why: "" });
  // the shelf: the sample's own pieces and the mini sleeves take the palette too (a palette only)
  const shelf = way ? page.available.map((m) => (fitting && (m.origin === "capsule" || m.uid === MINI_SLEEVE_ID) ? m : null)).filter(Boolean) : [];
  const extra = shelf.map((m) => ({ uid: m.uid, key: shadeFor(m, way), why: "" })).filter((c) => cloth(c.key) && wornCloth(page, page.available.find((m) => m.uid === c.uid))?.key !== c.key);
  const r = apply(page, [...changes, ...extra], by);
  if (!r.ok) return r;
  const colours = [...new Set(page.modules.map((m) => wornCloth(page, m)?.label.toLowerCase()).filter(Boolean))];
  const name = way ? way.name : d.mono ? "one colour" : d.tonal ? "tonal shades" : "your colours";
  return { ...r, message: `You’re wearing ${name} in ${colours.length > 1 ? `${colours.slice(0, -1).join(", ")} and ${colours.at(-1)}` : colours[0]}.` };
}

/** The maker's own cloth back on a marketplace piece, marked as the maker's ("show the original designer version"). */
export function restoreOriginal(page, uid) {
  const m = page.modules.find((x) => x.uid === uid);
  if (!m) return { ok: false, field: "piece", reason: "That piece is not on the figure." };
  const key = originalCloth(m);
  if (!key) return { ok: false, field: "piece", reason: `${page.nameOf(m)} is the studio’s own sample, so it has no maker’s version. Marketplace designs do.` };
  const item = itemOf(m.uid);
  const r = recolour(page, uid, key, null, "maker");
  if (!r.ok) return r;
  return { ...r, message: `${item.name} is back in ${item.maker}’s own ${lower(cloth(key).name)}.` };
}

/** Two cloths a person would wear together: one colour, one quiet, one curated palette, or one hue. */
export function harmonious(a, b) {
  const A = cloth(a), B = cloth(b);
  if (!A || !B) return true;
  if (A.label === B.label) return true;
  if (quiet(A) || quiet(B)) return true;
  if (PALETTES.some((p) => p.members.includes(A.colour) && p.members.includes(B.colour))) return true;
  return tonal(a, b);
}
