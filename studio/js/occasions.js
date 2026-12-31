// occasions.js: whole outfits for an occasion or a style, put together by hand and looked at on the mannequin (31 Dec 2026).
// Pure data and one chooser, no DOM. The no-key script reads it for "something for a party", "a gothic look", "Surprise me".
//
// Before this, a top, a skirt and sleeves were each found by their tags, and a party got black shorts with garnet velvet
// legs. A theme that is not here still starts from the design whose tags fit it best, finished by js/goes-with.js.
import { pieces } from "./collective-data.js";
import { suitsFigure } from "./body-types.js";
import { SYNONYMS } from "./themes.js";

const OWN = "own", BLACK = "silk-crepe-de-chine/black", IVORY = "silk-crepe-de-chine/ivory", CHAMPAGNE = "silk-crepe-de-chine/champagne", ROSE = "silk-crepe-de-chine/dusty-rose",
  EMERALD = "cotton-velvet/emerald", WHITE = "cotton-poplin/white", SAGE = "cotton-poplin/sage", TEAL = "viscose-challis/teal", INK = "wool-crepe/ink", NAVY = "cotton-drill/navy";

/**
 * Each look is [skirt or trousers, top, sleeves, base]. A piece is [design id, fabric]: OWN is the designer's fabric, "=" the
 * fabric of the skirt or trousers. The base is the mini or the shorts that a design of one panel or two legs zips to.
 */
export const LOOKS = {
  // one gown in one fabric
  garnetGown: [["opera", OWN], ["locket", "="], ["sarabande", "="]],
  emeraldGown: [["absinthe", OWN], ["vow", "="], ["sonnet", "="]],
  midnightGown: [["eclipse", OWN], ["vow", "="], ["sonnet", "="]],
  blackGoldGown: [["absinthe", BLACK], ["vow", "="], ["sonnet", "="]],
  midnightHigh: [["eclipse", OWN], ["locket", "="], ["sonnet", "="]],
  longBlack: [["dusk", BLACK], ["noir", "="], ["sonnet", "="], ["plinth", "="]],
  blackTrousers: [["tide", BLACK], ["noir", "="], ["sonnet", "="], ["atlas", "="]],
  champagneGown: [["eclipse", CHAMPAGNE], ["pas-de-deux", "="], ["souffle", "="]],
  roseGown: [["opera", ROSE], ["pas-de-deux", "="], ["rose", "="]],
  roseTea: [["wake", ROSE], ["pas-de-deux", "="], ["souffle", "="]],
  tealTea: [["wake", TEAL], ["noir", "="], ["lagoon", "="]],
  sageGarden: [["wake", SAGE], ["clover", "="], ["rose", "="]],
  bride: [["wake", OWN], ["aisle", "="], ["heirloom", "="]],
  brideBells: [["wake", OWN], ["aisle", "="], ["aria", "="]],
  brideTrousers: [["tide", IVORY], ["aisle", "="], ["aria", "="], ["atlas", "="]],
  // short
  emeraldMini: [["plinth", EMERALD], ["vow", "="], ["sonnet", "="]],
  blackMini: [["plinth", BLACK], ["noir", "="], ["sonnet", "="]],
  tartan: [["riot", OWN], ["noir", BLACK], ["sarabande", BLACK]],
  sailor: [["match", OWN], ["ferry", OWN], ["buoy", OWN]],
  racer: [["match", OWN], ["apex", OWN], ["cherry", OWN]],
  opArt: [["plinth", OWN], ["ripple", OWN], ["vault", "wool-crepe/pearl"]],
  checks: [["checkmate", OWN], ["axis", "ponte-roma/black"], ["quill", "ponte-roma/black"]],
  // evening, two fabrics
  garnetBlack: [["opera", OWN], ["noir", BLACK], ["sonnet", BLACK]],
  gothicBells: [["opera", OWN], ["noir", BLACK], ["sarabande", BLACK]],
  gothicBlack: [["opera", BLACK], ["noir", "="], ["sarabande", "="]],
  midnightChampagne: [["eclipse", OWN], ["noir", CHAMPAGNE], ["souffle", CHAMPAGNE]],
  plumFlares: [["encore", OWN], ["vow", "="], ["vesper", OWN]],
  courtGold: [["opera", OWN], ["vow", "caramel-cotton/caramel"], ["gilt", OWN]],
  hussar: [["meridian", INK], ["overture", OWN], ["quill", INK], ["atlas", INK]],
  // for work
  waistcoat: [["ledger", OWN], ["margin", OWN], ["quill", NAVY]],
  camel: [["tram", OWN], ["noir", IVORY], ["souffle", IVORY]],
  pencil: [["pillar", INK], ["noir", IVORY], ["souffle", IVORY], ["plinth", INK]],
  cigarette: [["meridian", INK], ["noir", IVORY], ["quill", IVORY], ["atlas", INK]],
  wideLegs: [["tide", INK], ["noir", IVORY], ["quill", IVORY], ["atlas", INK]],
  crane: [["tram", OWN], ["fold", OWN], ["vault", "wool-crepe/pearl"]],
  foldedWhite: [["pillar", INK], ["icebreak", OWN], ["quill", "wool-crepe/pearl"], ["plinth", INK]],
  allBlack: [["pillar", INK], ["noir", BLACK], ["quill", BLACK], ["plinth", INK]],
  // day and holiday
  picnic: [["amarena", OWN], ["noir", WHITE], ["rose", WHITE]],
  folk: [["sunspoke", OWN], ["noir", WHITE], ["meadow", OWN]],
  poppies: [["wake", "ponte-roma/cherry"], ["noir", WHITE], ["meadow", OWN]],
  ribbons: [["curtain", OWN], ["pas-de-deux", "="], ["rose", "="]],
  hibiscus: [["sirocco", OWN], ["hibiscus", OWN], ["aria", "="]],
  palazzo: [["ray", OWN], ["noir", "="], ["lagoon", OWN]],
  sky: [["wake", "cotton-chambray/sky"], ["ferry", OWN], ["rose", "="]],
  orchard: [["orchard", OWN], ["noir", WHITE], ["citron", WHITE]],
  breton: [["folio", OWN], ["leaf", WHITE], ["buoy", OWN]],
  culottes: [["folio", OWN], ["leaf", OWN], ["vault", SAGE]],
  denim: [["ink-line", OWN], ["noir", WHITE], ["rose", WHITE]],
  // seventies, denim and street
  flares: [["jukebox", OWN], ["noir", IVORY], ["aria", OWN]],
  daisies: [["jukebox", OWN], ["daisy", OWN], null],
  fringe: [["jukebox", OWN], ["noir", "viscose-challis/rust"], ["rodeo", OWN]],
  patchwork: [["boro", OWN], ["remnant", OWN], ["rose", "rigid-denim/indigo"]],
  moto: [["gantry", OWN], ["slipstream", OWN], ["quill", "ponte-roma/black"]],
  cargo: [["yard", OWN], ["axis", OWN], ["flarepath", "nylon-ripstop/graphite"]],
  funnel: [["yard", OWN], ["beacon", OWN], ["quill", "cotton-poplin/mustard"]],
  ice: [["halo", OWN], ["axis", OWN], ["glacier", OWN]],
};

/**
 * What each theme wears, the best first. The row that names most of the visitor's words counts, then the higher one: a gothic
 * wedding is gothic. "a+b" needs both words. A word stands for its synonyms too (js/themes.js), after a row that names it itself.
 */
const THEMES = [
  ["summer+weddingguest", "roseTea tealTea sageGarden palazzo roseGown"], ["winter+weddingguest", "midnightChampagne garnetBlack emeraldGown roseGown"], ["garden+weddingguest", "sageGarden roseTea sky tealTea"],
  // styles
  ["gothic witch halloween vampire", "gothicBells gothicBlack garnetGown blackGoldGown tartan blackTrousers"], ["punk grunge rock edgy tartan", "tartan checks moto"], ["artdeco gatsby twenties flapper 1920s", "blackGoldGown plumFlares longBlack"],
  ["seventies disco", "plumFlares flares daisies fringe"], ["fifties", "picnic sky tealTea"], ["retro sixties", "opArt daisies checks"], ["western", "fringe patchwork flares"],
  ["hippie festival", "fringe hibiscus folk flares"], ["folk hungarian", "folk poppies sageGarden"], ["cottagecore", "sageGarden picnic folk ribbons"], ["flower", "folk sageGarden hibiscus daisies"],
  ["nautical", "sailor breton sky"], ["preppy", "sailor tartan waistcoat breton"], ["sport racing", "racer moto cargo"], ["scifi metallic", "ice moto cargo"], ["streetwear utility techwear cargo", "moto patchwork cargo funnel"],
  ["nineties y2k", "racer patchwork checks"], ["sculptural", "crane foldedWhite opArt"], ["sleek modern contemporary", "foldedWhite pencil culottes cigarette"], ["regency", "roseGown ribbons champagneGown"], ["baroque victorian", "courtGold garnetGown roseGown hussar"],
  ["vintage", "picnic sailor daisies roseTea"], ["ballet cute", "ribbons roseTea sageGarden"], ["princess fairytale", "roseGown champagneGown midnightGown sageGarden"], ["soft romantic", "roseGown garnetBlack ribbons sageGarden"],
  ["sexy", "blackGoldGown emeraldMini blackMini garnetBlack"], ["colourful", "folk palazzo hibiscus plumFlares"], ["stage theatrical", "hussar plumFlares courtGold"],
  ["pirate steampunk", "hussar courtGold gothicBells"], ["knight superhero", "ice racer moto"], ["elf", "sageGarden emeraldGown folk"], ["mermaid", "tealTea palazzo midnightGown"], ["goddess", "champagneGown brideBells brideTrousers"],
  ["circus", "checks hussar tartan"], ["eighties", "tealTea emeraldMini racer"], ["modest ramadan", "foldedWhite garnetGown midnightHigh breton"], ["dance", "tealTea picnic midnightGown plumFlares"],
  // occasions
  ["wedding", "brideBells bride brideTrousers"], ["weddingguest bridesmaid christening baptism communion church eid", "roseGown tealTea midnightChampagne roseTea palazzo"],
  ["office tailored workwear", "waistcoat camel pencil wideLegs cigarette crane"], ["graduation", "camel pencil wideLegs roseTea waistcoat"], ["funeral", "allBlack longBlack"], ["christmas xmas", "emeraldGown garnetGown emeraldMini midnightGown plumFlares"],
  ["party", "emeraldMini plumFlares blackGoldGown garnetBlack blackMini blackTrousers"], ["gala", "garnetGown midnightGown emeraldGown blackGoldGown roseGown blackTrousers emeraldMini plumFlares blackMini"], ["date", "garnetBlack blackMini longBlack roseTea blackTrousers palazzo"],
  ["elegant", "garnetGown blackGoldGown midnightGown emeraldGown longBlack champagneGown blackTrousers palazzo blackMini emeraldMini"], ["beach", "hibiscus palazzo orchard breton"], ["garden", "sageGarden picnic sky orchard"], ["travel", "breton culottes camel"],
  ["casual", "denim breton culottes patchwork"], ["summer", "picnic sky hibiscus orchard palazzo"], ["winter", "camel garnetGown waistcoat"], ["autumn", "camel tartan funnel"], ["spring", "sageGarden ribbons culottes sky"],
].map(([words, looks]) => ({ words: words.split(/[ +]/), all: words.includes("+"), looks: looks.split(" ") }));

const design = (id) => pieces.find((p) => p.id === id);
const alike = (w) => (SYNONYMS.find((row) => row.includes(w)) || [w])[0];
const isSkirt = (p) => p.parts.some((x) => /^skirt-/.test(x.kind));
const reaches = (p) => (p.parts.some((x) => x.kind === "trouser-leg" || (x.cut && x.cut.skirt && !["mini", "knee"].includes(x.cut.skirt.length))) ? "long" : "short");

/** One look of the table, its designs and fabrics filled in: {lower, top, sleeves, base}, each {item, key} or null. */
export function lookOf(name) {
  const [lower, top, sleeves, base] = LOOKS[name], low = lower[1] === OWN ? design(lower[0]).fabric : lower[1];
  const piece = (x) => (x ? { item: design(x[0]), key: x[1] === OWN ? design(x[0]).fabric : x[1] === "=" ? low : x[1] } : null);
  return { lower: piece(lower), top: piece(top), sleeves: piece(sleeves), base: piece(base) };
}

/**
 * The outfits for a theme ("party", "summer weddingguest"), the best first, or [] when the table does not know it.
 * whole: "dress" for skirts only, "jumpsuit" for trousers only, those in one fabric first; never: the kinds ruled out ("skirt", "legs", "sleeve");
 * length: "long" or "short"; figure: the shape the visitor described; oneFabric: all of it will be in one fabric, and asked(key)
 * tells whether a fabric is the one asked for: a look made for that colour goes first. ruledOut(key): one the visitor doesn't want.
 */
export function looksFor(theme, { whole = null, never = [], length = null, figure = [], oneFabric = false, asked = null, ruledOut = null } = {}) {
  const said = String(theme || "").split(" ").filter(Boolean);
  const covers = (row, w) => (row.words.includes(w) ? 1.1 : row.words.some((x) => alike(x) === alike(w)) ? 1 : 0);
  if (!said.length || said.some((w) => !THEMES.some((row) => covers(row, w)))) return [];
  const score = (row) => (row.all && !row.words.every((x) => said.some((w) => alike(w) === alike(x))) ? 0 : said.reduce((n, w) => n + covers(row, w), 0));
  const row = THEMES.reduce((best, r) => (score(r) > score(best) ? r : best));
  const tonal = (l) => [l.top, l.sleeves].every((x) => !x || x.key === l.lower.key);
  const one = oneFabric || whole === "dress" || whole === "jumpsuit", unwanted = (l) => Boolean(ruledOut) && [l.lower, l.top, l.sleeves].some((x) => x && ruledOut(x.key));
  const against = (l) => [l.lower, l.top, l.sleeves].reduce((n, x) => n + (x ? Math.min(0, suitsFigure(x.item.parts, figure)) : 0), 0);
  const looks = row.looks.map(lookOf).filter((l) => !((whole === "dress" || never.includes("legs")) && !isSkirt(l.lower.item)) && !((whole === "jumpsuit" || never.includes("skirt")) && isSkirt(l.lower.item)) && !(length && reaches(l.lower.item) !== length));
  return looks.map((l) => ({ ...l, sleeves: never.includes("sleeve") ? null : l.sleeves }))
    .map((l) => [l, figure.length ? against(l) : 0, unwanted(l) ? 3 : one && !tonal(l) ? 2 : asked && !asked(l.lower.key) ? 1 : 0]).sort((a, b) => a[2] - b[2] || b[1] - a[1]).map(([l]) => l);
}

/** For the test: every look and every theme of the table. */
export const TABLE = THEMES;
