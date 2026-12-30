// The seamstress network: who can sew an outfit. Two answers, because they are often two people: the closest, who
// can measure you in person, and the best match, who has sewn this style and this fabric before and may be further
// away in the same country. The people, their work and their ratings are made up for this demo, like the designers.
// Plain data and sums, no DOM: the page (seamstress-page.js), the agents' tools (site-actions.js) and the
// no-key chat all read this file.
//
//   suggest(place, wants)     {closest, match, list}: list is everyone, the closest first
//   lookNear(text, wants)     the same for a town or postcode, and the page shows it too
//   outfitOf(page)            the outfit on the mannequin and what it asks for: evening wear, velvet, a skirt...
//   wantsIn(text)             the same from words: "a latex corset", "for my wedding"
//   fittings(person, now)     their next three free times
//   sewing(person, pieces)    the hours and the price of sewing the outfit
import { HOURS } from "./prices.js";
import { miles, place } from "./places.js";
import { pieces } from "./collective-data.js";

/** As far as a person goes for a fitting. Beyond it a seamstress works by post. */
export const NEAR_MILES = 40;

/** What someone is experienced in: the marketplace's styles, and a few crafts of their own. */
export const STYLES = Object.freeze({
  bridal: "bridal wear", evening: "evening wear", tailoring: "tailoring", streetwear: "streetwear", historical: "period costume", romantic: "romantic styles", sculptural: "sculptural shapes",
  resort: "summer wear", sport: "sportswear", retro: "retro styles", folk: "folk styles", punk: "punk styles", corsetry: "corsets", dance: "dancewear",
});
/** Fabrics and handwork not everyone takes on. Plain wovens (crepe, poplin, viscose, cotton) everyone sews. */
export const FABRICS = Object.freeze({
  velvet: "velvet", silk: "silk", denim: "denim", stretch: "stretch fabrics", technical: "technical fabrics", latex: "latex", embroidery: "embroidery", beading: "beadwork",
});
export const wordFor = (id) => STYLES[id] || FABRICS[id] || id;

// id, name, town, country, lat, lon, experienced in, sews, pounds an hour, fit, finish, on time, pieces sewn, by post, their words, portfolio (designs in the marketplace)
const rows = [
  ["hana", "Hana Okafor", "Hackney, London", "GB", 51.55, -0.06, "evening corsetry", "velvet silk beading", 18, 4.9, 4.9, 4.8, 126, 1, "I fit on the body, not on paper. Bring the shoes you will wear.", "opera locket eclipse noir vow"],
  ["marta", "Marta Lindqvist", "Peckham, London", "GB", 51.47, -0.07, "streetwear sport", "denim stretch technical", 17, 4.8, 4.7, 4.9, 88, 1, "Zips are my favourite part, so this suits me.", "gantry boro halo slipstream cherry"],
  ["ada", "Ada Moreau", "Walthamstow, London", "GB", 51.59, -0.02, "bridal romantic", "silk embroidery beading", 18, 4.8, 5.0, 4.6, 64, 1, "Hand embroidery, and very small stitches.", "aisle heirloom wake aria pas-de-deux"],
  ["vex", "Vex Marlowe", "Camden, London", "GB", 51.54, -0.14, "punk corsetry", "latex stretch denim technical", 19, 4.8, 4.9, 4.7, 103, 1, "Latex, vinyl, boning. I glue seams as well as I sew them.", "riot checkmate axis slipstream remnant"],
  ["joan", "Joan Tembo", "Tooting, London", "GB", 51.43, -0.17, "tailoring", "stretch denim", 16, 4.7, 4.7, 4.9, 152, 0, "Thirty years of alterations. I know where a waistband goes wrong.", "atlas tram ledger leaf ink-line"],
  ["priya", "Priya Raman", "Leicester", "GB", 52.64, -1.13, "romantic evening", "silk stretch embroidery velvet beading", 15, 4.9, 4.8, 4.9, 214, 1, "I grew up in a sewing workshop. Silk does what I tell it.", "souffle lagoon sonnet dusk curtain"],
  ["ruth", "Ruth Calder", "Leeds", "GB", 53.80, -1.55, "tailoring", "velvet silk denim", 16, 4.9, 4.8, 4.8, 97, 1, "I trained in tailoring, so expect a proper pressing.", "meridian plinth margin quill tram"],
  ["imogen", "Imogen Vale", "York", "GB", 53.96, -1.08, "historical corsetry", "silk velvet embroidery stretch", 17, 4.8, 4.9, 4.7, 58, 1, "Period costume first, everyday clothes second.", "gilt vesper overture sarabande heirloom"],
  ["dele", "Dele Adeyemi", "Manchester", "GB", 53.48, -2.24, "streetwear", "denim technical stretch", 16, 4.8, 4.8, 4.9, 141, 1, "Streetwear, cargos, anything with a pocket.", "yard halo glacier axis beacon"],
  ["wen", "Wen Li Harker", "Liverpool", "GB", 53.41, -2.98, "tailoring sculptural", "silk stretch", 16, 4.7, 4.8, 4.8, 73, 0, "Two fittings, always. The second one is where it gets good.", "fold shell quill leaf pillar"],
  ["sana", "Sana Mirza", "Birmingham", "GB", 52.48, -1.90, "bridal evening", "beading embroidery silk velvet", 16, 4.9, 4.9, 4.7, 178, 1, "Wedding season taught me to finish on time.", "wake aisle vow absinthe locket"],
  ["tom", "Tomasz Wilk", "Nottingham", "GB", 52.95, -1.15, "sport streetwear", "technical denim", 16, 4.7, 4.9, 4.8, 69, 1, "I used to make sails. Strong seams, no drama.", "apex glacier cherry flarepath yard"],
  ["bea", "Bea Santoro", "Sheffield", "GB", 53.38, -1.47, "retro streetwear", "denim stretch velvet", 15, 4.7, 4.6, 4.9, 82, 1, "Jeans, jeans, jeans, and one velvet skirt a month.", "jukebox boro remnant encore orb"],
  ["nell", "Nell Ashworth", "Bristol", "GB", 51.45, -2.58, "resort folk", "silk denim embroidery", 17, 4.9, 4.8, 4.8, 109, 1, "I mend as much as I make.", "sirocco ferry sunspoke orchard rodeo"],
  ["cerys", "Cerys Pugh", "Cardiff", "GB", 51.48, -3.18, "dance romantic", "stretch silk velvet beading", 16, 4.8, 4.7, 4.8, 61, 1, "Dancewear and stage. I like things that move.", "pas-de-deux curtain rose slipstream orb"],
  ["ivo", "Ivo Marchetti", "Brighton", "GB", 50.83, -0.14, "tailoring evening", "silk denim technical stretch", 17, 4.8, 4.9, 4.6, 77, 1, "Sharp trousers. I will ask how you sit.", "tide folio tram noir overture"],
  ["freya", "Freya Lund", "Norwich", "GB", 52.63, 1.30, "folk romantic", "embroidery silk", 15, 4.8, 4.9, 4.8, 45, 1, "Small studio, one garment on the table at a time.", "meadow sunspoke clover rose gilt"],
  ["oscar", "Oscar Penrose", "Exeter", "GB", 50.72, -3.53, "resort sport", "denim technical", 15, 4.6, 4.7, 4.9, 38, 1, "I work fast and I post on Fridays.", "buoy match orchard citron ferry"],
  ["leah", "Leah Osei", "Newcastle upon Tyne", "GB", 54.97, -1.61, "evening dance", "stretch velvet silk beading", 15, 4.9, 4.7, 4.8, 93, 1, "Every size, every shape. That is the point of a fitting.", "opera orb eclipse encore ledger"],
  ["isla", "Isla Drummond", "Glasgow", "GB", 55.87, -4.26, "tailoring streetwear", "denim velvet stretch", 16, 4.8, 4.8, 4.9, 118, 1, "Come in, stand straight, breathe out. Then I measure.", "ink-line gantry margin plinth remnant"],
  ["kit", "Kit Farquhar", "Edinburgh", "GB", 55.95, -3.19, "sculptural historical", "silk embroidery", 17, 4.9, 5.0, 4.6, 52, 1, "Slow work. You will have it for twenty years.", "icebreak shell flarepath fold sarabande"],
  ["orla", "Orla Devlin", "Belfast", "GB", 54.60, -5.93, "bridal retro", "silk embroidery stretch", 15, 4.8, 4.8, 4.8, 66, 1, "Linen country, but I will sew anything.", "aria heirloom daisy amarena ripple"],
  ["sinead", "Sinéad Byrne", "Dublin", "IE", 53.35, -6.26, "evening tailoring", "silk velvet denim", 17, 4.8, 4.8, 4.7, 84, 1, "One fitting to measure, one to swear at the hem.", "absinthe tide meridian ripple locket"],
  ["clem", "Clémence Aubry", "Paris", "FR", 48.86, 2.35, "evening sculptural bridal", "silk beading embroidery velvet", 20, 4.9, 5.0, 4.6, 131, 1, "I pin on the body and draw afterwards.", "noir fold souffle dusk wake"],
  ["jonas", "Jonas Riedel", "Berlin", "DE", 52.52, 13.41, "streetwear punk", "denim technical stretch latex", 18, 4.7, 4.8, 4.9, 74, 1, "Function first. Then we make it black.", "gantry glacier apex riot axis"],
  ["dora", "Dóra Kelemen", "Budapest", "HU", 47.50, 19.04, "folk evening tailoring", "silk velvet embroidery beading", 13, 4.9, 4.9, 4.8, 167, 1, "My table is by the window. Come in the morning, the light is better.", "meadow opera quill vow rodeo"],
  ["giulia", "Giulia Ferrante", "Milan", "IT", 45.46, 9.19, "tailoring evening", "silk velvet", 19, 4.9, 4.9, 4.7, 122, 1, "Good fabric deserves a good seam.", "dusk meridian locket tide pillar"],
  ["renee", "Renée Baptiste", "Brooklyn, New York", "US", 40.68, -73.95, "retro evening", "denim stretch velvet beading", 24, 4.8, 4.8, 4.8, 143, 1, "Brooklyn hours: I am up late.", "jukebox opera margin encore eclipse"],
  ["maya", "Maya Castellanos", "Los Angeles", "US", 34.05, -118.24, "bridal dance resort", "stretch denim silk beading technical", 23, 4.8, 4.7, 4.8, 96, 1, "Costume work by day, your trousers by night.", "ray hibiscus wake halo aria"],
  ["theo", "Theo Blackwood", "Toronto", "CA", 43.70, -79.42, "tailoring streetwear", "denim technical velvet", 20, 4.7, 4.8, 4.9, 71, 1, "I line everything, even when nobody asks.", "tram overture yard atlas gantry"],
  ["lakshmi", "Lakshmi Iyer", "Bengaluru", "IN", 12.97, 77.59, "bridal romantic", "silk embroidery beading stretch", 9, 4.9, 4.9, 4.8, 231, 1, "Silk and hand embroidery. My mother taught me both.", "lagoon wake aisle sonnet souffle"],
  ["farhan", "Farhan Sheikh", "Mumbai", "IN", 19.07, 72.88, "evening tailoring", "beading embroidery silk velvet stretch", 9, 4.8, 4.8, 4.7, 189, 1, "Tell me the occasion and I will tell you the lining.", "vow overture absinthe encore dusk"],
  ["zola", "Zola Mbeki", "Johannesburg", "ZA", -26.20, 28.04, "retro streetwear", "stretch beading denim", 11, 4.8, 4.7, 4.8, 90, 1, "Colour does not scare me.", "beacon amarena boro jukebox daisy"],
  ["mei", "Mei Tan", "Singapore", "SG", 1.29, 103.85, "sport tailoring", "silk stretch technical", 18, 4.8, 4.9, 4.9, 104, 1, "Light fabrics, clean insides.", "slipstream vault apex curtain tide"],
  ["harriet", "Harriet Quill", "Sydney", "AU", -33.87, 151.21, "resort sport", "silk denim stretch technical", 20, 4.7, 4.8, 4.8, 67, 1, "Swim, linen, summer. I sew with the door open.", "buoy citron ray hibiscus match"],
];
/** How long each of them has been sewing. */
const YEARS = { hana: 14, marta: 9, ada: 17, vex: 11, joan: 31, priya: 26, ruth: 19, imogen: 22, dele: 10, wen: 18, sana: 15, tom: 16, bea: 12, nell: 24, cerys: 13, ivo: 21, freya: 8, oscar: 7, leah: 16, isla: 20, kit: 12, orla: 28, sinead: 18, clem: 23, jonas: 9, dora: 34, giulia: 25, renee: 19, maya: 15, theo: 11, lakshmi: 27, farhan: 22, zola: 10, mei: 13, harriet: 12 };
export const SEAMSTRESSES = Object.freeze(rows.map(([id, name, town, country, lat, lon, knows, sews, rate, fit, finish, onTime, sewn, byPost, says, work]) => Object.freeze({
  id, name, town, country, lat, lon, years: YEARS[id], knows: Object.freeze(knows.split(" ")), sews: Object.freeze(sews.split(" ")), rate, says, sewn, byPost: Boolean(byPost), work: Object.freeze(work.split(" ")),
  ratings: Object.freeze({ fit, finish, onTime }), rating: Math.round(((fit + finish + onTime) / 3) * 10) / 10,
})));

const KEPT = "szugar.seamstress.v1"; // the visitor's own profile
const PLACE = "szugar.place.v1"; // where they looked last
const BOOKED = "szugar.fittings.v1"; // the fittings they arranged
const read = (key) => { try { const x = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(x) ? x : []; } catch { return []; } };
const write = (key, rows) => { try { localStorage.setItem(key, JSON.stringify(rows)); return true; } catch { return false; } };

/** Everyone who applied on this browser with "Join as a seamstress". */
const applications = () => read(KEPT).filter((p) => p && typeof p.id === "string" && typeof p.name === "string" && Array.isArray(p.sews) && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Number.isFinite(p.rate))
  .map((p) => ({ ...p, sews: p.sews.filter((s) => Object.hasOwn(FABRICS, s)), knows: (Array.isArray(p.knows) ? p.knows : []).filter((s) => Object.hasOwn(STYLES, s)), work: [], photos: (Array.isArray(p.photos) ? p.photos : [p.photo]).filter((x) => typeof x === "string" && x.startsWith("data:image/")), ratings: null, rating: null, sewn: 0, own: true }));
/** Those whose quality check is still to come (founder, 29 Dec 2026): on nobody's list until the yes. */
export const applied = () => applications().filter((p) => p.review === "waiting");
/** Those with a profile. One saved before there was a check has no review, and stays. */
export const joined = () => applications().filter((p) => p.review !== "waiting");
/** The yes: the references have done their work, and are not kept with the profile. */
export const accept = (id) => write(KEPT, read(KEPT).map((p) => (p.id === id ? { ...p, review: undefined, refs: undefined } : p)));
export const join = (person) => write(KEPT, [person, ...read(KEPT).filter((p) => p.id !== person.id)].slice(0, 5));
export const leave = (id) => write(KEPT, read(KEPT).filter((p) => p.id !== id));
export const everyone = () => [...joined(), ...SEAMSTRESSES];
export const seamstress = (id) => everyone().find((p) => p.id === id) || null;
/** By id, or by name as a person would say it: "Ruth", "Ruth Calder". */
export function named(text) {
  const t = String(text || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (!t) return null;
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return everyone().find((p) => p.id === t || plain(p.name) === t) || everyone().find((p) => plain(p.name).split(" ")[0] === t.split(" ")[0]) || null;
}

const FABRIC_NEEDS = [[/velvet/, "velvet"], [/silk/, "silk"], [/denim/, "denim"], [/ponte|stretch/, "stretch"], [/ripstop/, "technical"], [/embroidered/, "embroidery"]];
const WORK_NEEDS = { embroidery: "embroidery", sequins: "beading", beads: "beading", pearls: "beading" };
const STYLE_OF = { Bridal: "bridal", Evening: "evening", Tailoring: "tailoring", Streetwear: "streetwear", Historical: "historical", Romantic: "romantic", Sculptural: "sculptural", Resort: "resort", Sport: "sport", Retro: "retro", "Folk & western": "folk", Punk: "punk" };
/** The kinds that are one garment to a seamstress: a mini and its panel are both a skirt. */
const GARMENT = { bodice: "top", sleeve: "sleeves", "skirt-base": "skirt", "skirt-length": "skirt", "shorts-base": "trousers", "trouser-leg": "trousers" };
const uniq = (list) => [...new Set(list)];

/** The fabrics and handwork pieces ask for, from both sides and the decoration: [{faces: {side1, side2, decor}}]. */
export function fabricsOf(worn = []) {
  const out = [];
  for (const { faces = {} } of worn) {
    for (const f of [faces.side1, faces.side2]) for (const [re, need] of FABRIC_NEEDS) if (f && re.test(f.fabric || "")) out.push(need);
    for (const d of faces.decor || []) if (WORK_NEEDS[d.work]) out.push(WORK_NEEDS[d.work]);
  }
  return uniq(out);
}
const SAID = [
  ["bridal", /\b(?:bridal|brides?|wedding (?:dress|gown)|my (?:own )?wedding)\b/], ["evening", /\b(?:evening|cocktail|black tie|gowns?|ball|prom|red carpet|glam(?:orous)?|part(?:y|ies)|opera)\b/],
  ["corsetry", /\b(?:corsets?|corsetry|boned|boning|bustiers?)\b/], ["historical", /\b(?:baroque|rococo|victorian|regency|medieval|renaissance|edwardian|tudor|period (?:costume|drama)|costumes?|historical)\b/],
  ["punk", /\b(?:punk|goth(?:ic)?|fetish|alt)\b/], ["dance", /\b(?:danc(?:e|ing|ewear|er)|ballet|stage|theatre|drag)\b/], ["sculptural", /\b(?:sculptural|architectural|avant[- ]?garde|origami)\b/],
  ["romantic", /\b(?:romantic|fairy(?: tale)?|princess|goddess|floaty|ruffles?|puff(?:y)?)\b/], ["tailoring", /\b(?:tailor(?:ed|ing)?|suits?|office|blazers?|waistcoats?)\b/], ["streetwear", /\b(?:streetwear|cargos?|techwear|urban|grunge)\b/],
  ["sport", /\b(?:sport(?:y|s|swear)?|racing|activewear|gym)\b/], ["resort", /\b(?:resort|beach|holiday|summer(?!\s+wedding))\b/], ["retro", /\b(?:retro|vintage|[2-9]0s|disco|seventies|sixties)\b/], ["folk", /\b(?:folk|western|cowboy|bohemian|boho)\b/],
];
const SAID_FABRIC = [["latex", /\b(?:latex|vinyl|pvc|rubber)\b/], ["velvet", /\bvelvet\b/], ["silk", /\b(?:silk|satin|chiffon)\b/], ["denim", /\b(?:denim|jeans)\b/], ["stretch", /\b(?:stretch|jersey|ponte|lycra|spandex)\b/],
  ["technical", /\b(?:ripstop|technical|nylon|waterproof)\b/], ["embroidery", /\bembroider(?:y|ed)\b/], ["beading", /\b(?:bead(?:s|ed|ing|work)?|sequins?|sequinned|pearls)\b/]];
/** What words ask for: "a latex corset for a party" → {styles: ["evening", "corsetry"], fabrics: ["latex"]}. */
export function wantsIn(text) {
  const t = String(text || "").toLowerCase(), hits = (list) => list.filter(([, re]) => re.test(t)).map(([id]) => id);
  return { styles: hits(SAID), fabrics: hits(SAID_FABRIC), garments: [] };
}
export const noWants = (w) => !w || !(w.styles.length || w.fabrics.length);

/** The outfit on the mannequin as a seamstress needs to know it: {name, pieces, wants, made}, or null when it is bare. */
export function outfitOf(page) {
  if (!page || !page.modules.length) return null;
  const worn = page.modules.map((m) => ({ kind: m.kind, faces: m.faces || page.faces })), state = page.getState(), name = page.outfitName();
  // a marketplace design has its style on it; one designed here has the words it was asked for in its name and its brief
  const listed = page.modules.map((m) => pieces.find((p) => m.uid && m.uid.replace(/^mk-/, "").replace(/-\d+$/, "") === p.id && /^mk-/.test(m.uid))).filter(Boolean);
  const said = wantsIn([name, ...page.modules.map((m) => m.name), state.look && state.look.name, state.designIntent && JSON.stringify(state.designIntent)].filter(Boolean).join(" "));
  const fabrics = fabricsOf(worn);
  let styles = uniq([...listed.map((p) => STYLE_OF[p.style]).filter(Boolean), ...said.styles]);
  if (!styles.length && page.modules.some((m) => m.designed || m.look)) styles = fabrics.some((f) => ["velvet", "beading"].includes(f)) ? ["evening"] : fabrics.includes("technical") ? ["streetwear"] : [];
  return { name, pieces: worn, wants: { styles, fabrics, garments: uniq(worn.map((m) => GARMENT[m.kind])) }, made: (state.fabric || {}).madeToOrder || null };
}

/** How well someone's experience and portfolio suit what is wanted: {score, similar, knows, missing}. */
export function matchOf(person, wants) {
  const { styles = [], fabrics = [], garments = [] } = wants || {};
  const knows = [...styles.filter((s) => person.knows.includes(s)), ...fabrics.filter((f) => person.sews.includes(f))], missing = fabrics.filter((f) => !person.sews.includes(f));
  const like = person.work.map((id) => {
    const p = pieces.find((q) => q.id === id), style = styles.includes(STYLE_OF[p.style]), fabric = fabrics.includes(fabricsOf([{ faces: { side1: { fabric: p.fabric } } }])[0]);
    return { id, style, fabric, points: (style ? 2 : 0) + (fabric ? 2 : 0) + ((style || fabric) && garments.includes(GARMENT[p.parts[0].kind]) ? 1 : 0) };
  }).filter((w) => w.points).sort((a, b) => b.points - a.points);
  const score = 3 * styles.filter((s) => person.knows.includes(s)).length + 2 * (fabrics.length - missing.length) - 4 * missing.length + like.reduce((t, w) => t + w.points, 0) / 2 + (person.rating || 0) / 10;
  return { score, similar: like.map((w) => w.id), knows, missing };
}

/**
 * Who to ask. closest: the nearest person who can measure you (or, with nobody near, who sews by post).
 * match: the one whose experience and portfolio suit the wants best, in the visitor's own country when anyone
 * there does, else by post from another; null when nothing special is wanted or nobody does it. A profile the visitor
 * added is on the list, never one of the two. They can be the same person. list: everyone, the closest first.
 */
export function suggest(place, wants = null, people = everyone()) {
  const list = people.map((person) => {
    const away = place ? miles(place, person) : null;
    const m = matchOf(person, wants);
    // between two who suit it as well, the closer one: 200 miles weigh as much as half a design in a portfolio
    return { person, miles: away, inPerson: away != null && away <= NEAR_MILES, ...m, score: m.score - Math.min(1.5, (away || 0) / 200) };
  }).filter((x) => !place || x.inPerson || x.person.byPost)
    .sort((a, b) => (place ? a.miles - b.miles : (b.person.rating || 0) - (a.person.rating || 0) || b.person.sewn - a.person.sewn));
  let match = null;
  if (!noWants(wants)) {
    // in the visitor's country, else whoever does it and sews by post; when nobody does it, nobody is a match
    const able = list.filter((x) => x.knows.length && !x.person.own), home = place ? able.filter((x) => x.person.country === place.country) : able;
    match = [...(home.length ? home : able)].sort((a, b) => b.score - a.score || (a.miles || 0) - (b.miles || 0))[0] || null;
  }
  return { closest: place ? list.find((x) => !x.person.own) || null : null, match, list };
}
/** The list with the best match first, the closer first among equals. */
export const byMatch = (list) => [...list].sort((a, b) => b.score - a.score || (a.miles || 0) - (b.miles || 0));

/** Where the visitor looked last, kept in this browser. */
export function lastPlace() {
  try { const p = JSON.parse(localStorage.getItem(PLACE) || "null"); return p && typeof p.name === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lon) ? { ...p, others: Array.isArray(p.others) ? p.others : [] } : null; } catch { return null; }
}
/** The style the agents searched for last, for a page that opens after the search. */
export const searched = { wants: null };
/** Look near a town or postcode and keep it for next time: {place, closest, match, list}, or null when nobody knows the place. */
export async function lookNear(text, wants = null, { asked = null, agent = false } = {}) {
  const at = text ? await place(text) : lastPlace();
  if (!at) return null;
  searched.wants = asked;
  try { localStorage.setItem(PLACE, JSON.stringify(at)); } catch { /* it holds for this answer */ }
  if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new CustomEvent("szugar:seamstresses", { detail: { place: at, typed: text, asked, agent } }));
  return { place: at, ...suggest(at, wants) };
}

const TIMES = [[10, 0], [11, 30], [14, 0], [16, 30], [18, 0]];
const two = (n) => String(n).padStart(2, "0");
/** Their next three free times after `now`, the same all day for the same person: [{id: "2027-01-08T10:00", said: "Fri 8 Jan, 10:00"}]. */
export function fittings(person, now = new Date()) {
  const own = [...person.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  const out = [];
  for (let day = 1; out.length < 3 && day < 30; day++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + day);
    // a day is free or full whatever day it is today, so a time that was offered yesterday is still there
    const seed = ((own + d.getMonth() * 31 + d.getDate()) * 7919 + own * d.getDate()) % 9973;
    const off = [`${d.getMonth()}/${d.getDate()}`].some((x) => ["0/1", "11/25", "11/26"].includes(x));
    if (d.getDay() === 0 || off || seed % 3 === 0) continue; // Sundays, holidays, and days that are full
    const [h, m] = TIMES[seed % (d.getDay() === 6 ? 3 : TIMES.length)];
    d.setHours(h, m);
    out.push({ id: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(h)}:${two(m)}`, said: whenSaid(d) });
  }
  return out;
}
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const whenSaid = (d) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}, ${two(d.getHours())}:${two(d.getMinutes())}`;

/** The hours these pieces take to cut and sew (js/prices.js) and what this person asks for them, or null with nothing to sew. */
export function sewing(person, pieces = []) {
  const hours = pieces.reduce((t, m) => t + (HOURS[m.kind] || 0), 0);
  return hours ? { hours, pounds: Math.round(hours * person.rate) } : null;
}

/** The fittings still to come, the newest first. */
export const booked = () => read(BOOKED).filter((b) => b && typeof b.who === "string" && typeof b.at === "string" && !(new Date(b.at) < new Date()));
/** Keep a fitting on this browser: one per seamstress, the newest first. */
export const book = (b) => write(BOOKED, [b, ...read(BOOKED).filter((x) => x.who !== b.who)].slice(0, 10));
export const unbook = (who) => write(BOOKED, read(BOOKED).filter((x) => x.who !== who));
