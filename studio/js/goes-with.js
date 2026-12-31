// goes-with.js: what goes with what, paired by hand and looked at on the mannequin (31 Dec 2026).
// Pure data and one chooser, no DOM. The no-key script reads it for "Find me the best matching pieces".
//
// Before this, the matches were found by their tags alone, and a gold art deco evening skirt got a plain white top
// with black padded sleeves. Tags say what a piece is like, not what it looks good with, so the pairs here were chosen by eye:
// - an evening skirt (velvet, silk) is finished as one gown: the top and the sleeves in its own fabric;
// - a day skirt gets one light, quiet blouse, its sleeves in the fabric of the top;
// - one pattern or ornament is enough: beside it the rest is plain, or repeats its colour (gold with gold).
//
// A piece is [design id, fabric]. "=" is the fabric of the piece it goes with, OWN the designer's own.
import { pieces } from "./collective-data.js";
import { suitsFigure } from "./body-types.js";

const OWN = "own", BLACK = "silk-crepe-de-chine/black", IVORY = "silk-crepe-de-chine/ivory", CHAMPAGNE = "silk-crepe-de-chine/champagne",
  WHITE = "cotton-poplin/white", SAGE = "cotton-poplin/sage", JERSEY = "ponte-roma/black", GRAPHITE = "nylon-ripstop/graphite", NAVY = "cotton-drill/navy";

/** For each skirt or pair of trousers of the marketplace, in its designer's fabric: [top, sleeves]. */
const WITH_LOWER = {
  opera: [["locket", "="], ["sarabande", "="]], eclipse: [["vow", "="], ["sonnet", "="]], absinthe: [["vow", "="], ["sonnet", "="]],
  dusk: [["noir", BLACK], ["sarabande", BLACK]], wake: [["aisle", OWN], ["heirloom", OWN]], tide: [["aisle", "="], ["aria", "="]], orb: [["locket", "="], ["sonnet", "="]],
  plinth: [["noir", BLACK], ["sonnet", BLACK]], pillar: [["noir", BLACK], ["quill", BLACK]], meridian: [["noir", BLACK], ["quill", BLACK]], atlas: [["noir", CHAMPAGNE], ["souffle", OWN]],
  ledger: [["margin", OWN], ["quill", NAVY]], tram: [["noir", IVORY], ["souffle", IVORY]], folio: [["leaf", OWN], ["vault", SAGE]], "ink-line": [["noir", WHITE], ["rose", WHITE]],
  sirocco: [["hibiscus", OWN], ["aria", "="]], curtain: [["pas-de-deux", "="], ["rose", OWN]], ray: [["noir", "="], ["lagoon", OWN]],
  sunspoke: [["noir", WHITE], ["meadow", OWN]], orchard: [["noir", WHITE], ["citron", WHITE]], amarena: [["noir", WHITE], ["rose", WHITE]],
  match: [["ferry", OWN], ["buoy", OWN]], jukebox: [["noir", IVORY], ["aria", OWN]], encore: [["vow", "="], ["vesper", OWN]],
  riot: [["noir", BLACK], ["sarabande", BLACK]], checkmate: [["axis", JERSEY], ["quill", JERSEY]], halo: [["axis", OWN], ["glacier", OWN]],
  yard: [["axis", OWN], ["flarepath", GRAPHITE]], gantry: [["slipstream", OWN], ["quill", JERSEY]], boro: [["remnant", OWN], ["rose", "rigid-denim/indigo"]],
};
/** For each top, in its designer's fabric: [skirt or trousers, sleeves]. */
const WITH_TOP = {
  axis: [["halo", OWN], ["glacier", OWN]], noir: [["opera", OWN], ["sonnet", "="]], leaf: [["folio", OWN], ["vault", "="]], vow: [["absinthe", OWN], ["sonnet", "="]],
  fold: [["tram", OWN], ["vault", "="]], icebreak: [["pillar", OWN], ["quill", "="]], locket: [["opera", OWN], ["sarabande", "="]], apex: [["match", OWN], ["cherry", OWN]],
  remnant: [["boro", OWN], ["rose", "="]], beacon: [["yard", OWN], ["quill", "="]], clover: [["wake", WHITE], ["rose", "="]], aisle: [["wake", OWN], ["heirloom", OWN]],
  overture: [["meridian", OWN], ["quill", "="]], ferry: [["match", OWN], ["buoy", OWN]], "pas-de-deux": [["curtain", OWN], ["rose", "="]], daisy: [["jukebox", OWN], null],
  margin: [["ledger", OWN], ["quill", "="]], hibiscus: [["sirocco", OWN], ["aria", "="]], slipstream: [["gantry", OWN], ["quill", "="]], ripple: [["plinth", OWN], ["vault", "="]],
};
/** For each pair of sleeves, in its designer's fabric: [skirt or trousers, top]. */
const WITH_SLEEVES = {
  vesper: [["encore", OWN], ["vow", "="]], aria: [["wake", OWN], ["aisle", "="]], rose: [["curtain", OWN], ["pas-de-deux", "="]], quill: [["pillar", OWN], ["margin", "="]],
  sonnet: [["opera", OWN], ["noir", "="]], vault: [["amarena", OWN], ["leaf", "="]], souffle: [["eclipse", OWN], ["noir", "="]], sarabande: [["riot", OWN], ["noir", "="]],
  glacier: [["halo", OWN], ["axis", OWN]], flarepath: [["gantry", OWN], ["beacon", "="]], meadow: [["wake", "ponte-roma/cherry"], ["noir", "="]], gilt: [["opera", OWN], ["vow", "="]],
  heirloom: [["wake", OWN], ["aisle", OWN]], lagoon: [["ray", OWN], ["noir", "="]], rodeo: [["jukebox", OWN], ["noir", "="]], buoy: [["match", OWN], ["leaf", WHITE]],
  shell: [["pillar", OWN], ["icebreak", "="]], citron: [["folio", OWN], ["noir", "="]], cherry: [["match", OWN], ["apex", OWN]],
};

/**
 * For everything else, a piece designed here or a design in another fabric than its maker's, the fabric decides.
 * on: the looks for a skirt or trousers in that fabric, each [top, sleeves], the best first; legs: for trousers, where they differ;
 * under: the skirt and the trousers for a top or sleeves in that fabric.
 */
const GOWN = [["vow", "="], ["sonnet", "="]], PLAIN_GOWN = [["noir", "="], ["sonnet", "="]], BLACK_SILK = [["noir", BLACK], ["sonnet", BLACK]], SLIM_BLACK = [["noir", BLACK], ["quill", BLACK]],
  PEARL_BUTTONS = [["noir", IVORY], ["souffle", IVORY]], CANDLELIT = [["noir", CHAMPAGNE], ["souffle", OWN]], BELLS = [["noir", IVORY], ["aria", OWN]],
  PUFFS = [["noir", WHITE], ["rose", WHITE]], EYELET = [["noir", WHITE], ["citron", WHITE]],
  BRETON = [["leaf", WHITE], ["buoy", OWN]], SAILOR = [["ferry", OWN], ["buoy", OWN]], DAISIES = [["daisy", OWN], null], WAISTCOAT = [["margin", OWN], ["quill", NAVY]], TECH = [["axis", OWN], ["glacier", GRAPHITE]], SLEEK = [["axis", JERSEY], ["quill", JERSEY]];
const FABRIC = {
  "cotton-velvet/emerald": { on: [GOWN, BLACK_SILK], under: ["absinthe", "tide"] },
  "cotton-velvet/garnet": { on: [[["locket", "="], ["sarabande", "="]], BLACK_SILK], under: ["opera", "orb"] },
  "cotton-velvet/midnight": { on: [GOWN, [["noir", "="], ["aria", "="]]], under: ["eclipse", "tide"] },
  "silk-crepe-de-chine/black": { on: [PLAIN_GOWN, [["noir", "="], ["sarabande", "="]]], under: ["opera", "meridian"] },
  "silk-crepe-de-chine/ivory": { on: [[["aisle", "="], ["aria", "="]], [["noir", "="], ["souffle", "="]]], under: ["wake", "tide"] },
  "silk-crepe-de-chine/champagne": { on: [[["noir", "="], ["souffle", "="]], [["aisle", "="], ["aria", "="]]], under: ["eclipse", "tram"] },
  "silk-crepe-de-chine/dusty-rose": { on: [[["pas-de-deux", "="], ["rose", "="]], PEARL_BUTTONS], under: ["curtain", "tide"] },
  "viscose-challis/black": { on: [PLAIN_GOWN, [["noir", "="], ["aria", "="]]], under: ["opera", "meridian"] },
  "viscose-challis/rust": { on: [[["hibiscus", OWN], ["aria", "="]], BELLS], under: ["sirocco", "jukebox"] },
  "viscose-challis/teal": { on: [[["noir", "="], ["lagoon", OWN]], PEARL_BUTTONS], under: ["wake", "ray"] },
  "viscose-challis/blush": { on: [[["pas-de-deux", "="], ["rose", "="]], PEARL_BUTTONS], under: ["curtain", "folio"] },
  "wool-crepe/ink": { on: [BLACK_SILK, PEARL_BUTTONS], legs: [PEARL_BUTTONS, SLIM_BLACK], under: ["pillar", "meridian"] },
  "wool-crepe/pearl": { on: [[["fold", "="], ["vault", "="]], CANDLELIT], under: ["pillar", "tram"] },
  "wool-crepe/camel": { on: [PEARL_BUTTONS, SLIM_BLACK], under: ["ledger", "tram"] },
  "oxblood-crepe/oxblood": { on: [BLACK_SILK, PEARL_BUTTONS], under: ["ledger", "meridian"] },
  "nylon-ripstop/pearl": { on: [[["axis", "="], ["glacier", "="]], TECH], under: ["checkmate", "halo"] },
  "nylon-ripstop/signal": { on: [[["apex", OWN], ["cherry", OWN]], TECH], under: ["match", "gantry"] },
  "nylon-ripstop/graphite": { on: [TECH, SLEEK], under: ["checkmate", "halo"] },
  "nylon-ripstop/ice": { on: [[["axis", OWN], ["glacier", OWN]], TECH], under: ["checkmate", "halo"] },
  "cotton-poplin/white": { on: [EYELET, [["leaf", OWN], ["vault", SAGE]]], under: ["ink-line", "jukebox"] },
  "cotton-poplin/navy": { on: [BRETON, SAILOR], under: ["match", "folio"] },
  "cotton-poplin/mustard": { on: [PUFFS, BRETON], under: ["ink-line", "folio"] },
  "cotton-poplin/sage": { on: [[["clover", OWN], ["rose", "="]], EYELET], under: ["wake", "folio"] },
  "cotton-poplin/coral": { on: [PUFFS, EYELET], under: ["ink-line", "folio"] },
  "cotton-drill/stone": { on: [BRETON, PUFFS], under: ["ledger", "tram"] },
  "cotton-drill/khaki": { on: [PEARL_BUTTONS, BRETON], legs: [TECH, PEARL_BUTTONS], under: ["ink-line", "yard"] },
  "cotton-drill/navy": { on: [BRETON, WAISTCOAT], under: ["ledger", "folio"] },
  "rigid-denim/indigo": { on: [PUFFS, BRETON], under: ["ink-line", "boro"] },
  "rigid-denim/light-wash": { on: [PUFFS, [["remnant", OWN], ["rose", "rigid-denim/indigo"]]], under: ["ink-line", "boro"] },
  "rigid-denim/black": { on: [SLEEK, BLACK_SILK], under: ["checkmate", "gantry"] },
  "stretch-denim/mid-blue": { on: [BELLS, PUFFS], under: ["ink-line", "jukebox"] },
  "stretch-denim/ecru": { on: [[["leaf", OWN], ["vault", SAGE]], WAISTCOAT], under: ["ink-line", "folio"] },
  "cotton-chambray/sky": { on: [PUFFS, BRETON], under: ["match", "folio"] },
  "cotton-chambray/indigo": { on: [PUFFS, BRETON], under: ["match", "folio"] },
  "cotton-chambray/grey": { on: [WAISTCOAT, PEARL_BUTTONS], under: ["ledger", "meridian"] },
  "ponte-roma/black": { on: [BLACK_SILK, SLEEK], under: ["pillar", "gantry"] },
  "ponte-roma/navy": { on: [BRETON, SAILOR], under: ["ledger", "folio"] },
  "ponte-roma/plum": { on: [[["vow", "="], ["vesper", OWN]], BLACK_SILK], under: ["dusk", "encore"] },
  "ponte-roma/grey-marl": { on: [WAISTCOAT, PEARL_BUTTONS], under: ["ledger", "meridian"] },
  "ponte-roma/hot-pink": { on: [PUFFS, DAISIES], under: ["ink-line", "jukebox"] },
  "ponte-roma/tangerine": { on: [DAISIES, PUFFS], under: ["ink-line", "jukebox"] },
  "ponte-roma/lemon": { on: [PUFFS, BRETON], under: ["ink-line", "jukebox"] },
  "ponte-roma/vanilla": { on: [CANDLELIT, WAISTCOAT], under: ["ledger", "tram"] },
  "ponte-roma/espresso": { on: [CANDLELIT, PEARL_BUTTONS], under: ["ledger", "tram"] },
  "ponte-roma/cherry": { on: [BLACK_SILK, PUFFS], under: ["ink-line", "jukebox"] },
  "ember-twill/ember": { on: [SLEEK, TECH], under: ["checkmate", "gantry"] },
  "caramel-cotton/caramel": { on: [PEARL_BUTTONS, BLACK_SILK], under: ["opera", "tram"] },
};
const ANY = { on: [BLACK_SILK, PEARL_BUTTONS], under: ["pillar", "meridian"] };

const design = (id) => pieces.find((p) => p.id === id) || null;
const isLegs = (p) => p.parts.some((x) => x.kind === "shorts-base" || x.kind === "trouser-leg");
/** Embroidery and beads in gold ask for gold beside them, silver and pearls for none. */
const metal = (decor) => { const c = (decor || []).map((d) => `${d.colour || ""} ${d.work || ""}`).join(" "); return /gold/.test(c) ? "gold" : c.trim() ? "other" : ""; };

/**
 * What goes with the pieces chosen: `on` is {lower, top, sleeves}, each null or {id, key, legs, decor}: id the design (null for
 * one made here), key its fabric. figure: the shape and traits the visitor described; never: the kinds they ruled out.
 * :return: looks, the best first, each {lower, top, sleeves} with {item, key} for the places that are free.
 */
export function goesWith(on, { figure = [], never = [] } = {}) {
  const { lower, top, sleeves } = on;
  const own = (x, table) => (x && x.id && Object.hasOwn(table, x.id) && design(x.id).fabric === x.key ? table[x.id] : null);
  const row = (x) => FABRIC[x.key] || ANY;
  const wear = (pair, by) => { const item = pair && design(pair[0]); return item ? { item, key: pair[1] === OWN ? item.fabric : pair[1] === "=" ? by.key : pair[1] } : null; };
  const under = (x) => row(x).under.map((id) => [id, OWN]);
  let looks = [];
  if (lower && !top) {
    const { on: skirts, legs } = row(lower), gold = metal(lower.decor);
    let pairs = (lower.legs && legs) || skirts;
    // gold embroidery on black silk or velvet: the bodice with the gold vine; any other ornament keeps to a plain top
    if (gold === "gold" && /velvet|silk-crepe-de-chine\/black/.test(lower.key)) pairs = [GOWN, PLAIN_GOWN];
    else if (gold && /velvet|silk/.test(lower.key)) pairs = [PLAIN_GOWN, [["noir", "="], ["aria", "="]]];
    looks = [own(lower, WITH_LOWER), ...pairs].filter(Boolean).map(([a, b]) => ({ top: wear(a, lower), sleeves: wear(b, lower) }));
    // sleeves already chosen: a top in their fabric, one garment with them
    if (sleeves) { const mate = own(sleeves, WITH_SLEEVES); looks = [mate && wear(mate[1], sleeves), ...looks.map((l) => l.top && { ...l.top, key: sleeves.key })].filter(Boolean).map((t) => ({ top: t })); }
  } else if (top) {
    const mate = own(top, WITH_TOP), arms = [mate && mate[1], ...row(top).on.map((l) => l[1])].map((p) => wear(p, top));
    // sleeves for a top are in its fabric; a designer's own fabric only where the two were paired so
    const inTop = arms.map((a, i) => a && (i === 0 && mate ? a : { ...a, key: top.key }));
    const lowers = [mate && mate[0], ...under(top)].filter(Boolean).map((p) => wear(p, top));
    const n = Math.max(lowers.length, inTop.length);
    looks = Array.from({ length: n }, (_, i) => ({ lower: lowers[i % lowers.length], sleeves: mate || i ? inTop[i % inTop.length] : inTop[1] }));
  } else if (sleeves) {
    const mate = own(sleeves, WITH_SLEEVES), tops = [mate && wear(mate[1], sleeves), ...row(sleeves).on.map((l) => wear(l[0], sleeves)).map((t) => t && { ...t, key: sleeves.key })].filter(Boolean);
    const lowers = [mate && mate[0], ...under(sleeves)].filter(Boolean).map((p) => wear(p, sleeves));
    looks = Array.from({ length: Math.max(tops.length, lowers.length) }, (_, i) => ({ lower: lowers[i % lowers.length], top: tops[i % tops.length] }));
  }
  const barred = (l) => l.lower && ((never.includes("skirt") && !isLegs(l.lower.item)) || (never.includes("legs") && isLegs(l.lower.item)));
  looks = looks.map((l) => ({ lower: lower ? null : l.lower || null, top: top ? null : l.top || null, sleeves: sleeves || never.includes("sleeve") ? null : l.sleeves || null }));
  if (looks.some((l) => !barred(l))) looks = looks.filter((l) => !barred(l));
  // on a described figure, a look its tips steer away from comes last
  const against = (l) => [l.lower, l.top, l.sleeves].reduce((n, x) => n + (x ? Math.min(0, suitsFigure(x.item.parts, figure)) : 0), 0);
  const seen = new Set(), name = (l) => [l.lower, l.top, l.sleeves].map((x) => (x ? `${x.item.id}=${x.key}` : "")).join("+");
  return looks.map((l) => [l, figure.length ? against(l) : 0]).sort((a, b) => b[1] - a[1]).map(([l]) => l).filter((l) => !seen.has(name(l)) && seen.add(name(l)));
}
/** The tables, for the test that every design and every fabric has its look. */
export const PAIRED = { WITH_LOWER, WITH_TOP, WITH_SLEEVES, FABRIC };
