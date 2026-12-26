// body-types.js: a figure from a visitor's own words. Pure functions, no DOM.
//
//   sizeIn, measuresIn     UK, US, EU and letter sizes; figures in cm or inches
//   bodyIn(text)           "UK 14, pear, small bust but a big bottom, 160 cm": what those words say
//   figureFor(body)        the body that goes with them: measurements (cm), and the shape of the figure
//                          itself (rib cage, seat, tummy, shoulders) for the mannequin
//   sayBody, tipsFor       the same in a few words, and what tends to work on each shape
//
// A dress size says roughly how big, a shape says where. All of it is an estimate from the size chart
// (standard.js UK_SIZES) and is said to be one: a figure the visitor measured always wins. Nothing here
// judges a body or says what to hide: the tips are options.
import { UK_SIZES, DERIVED } from "./standard.js";

// ---------------------------------------------------------------- sizes and figures

const LETTER = { xxs: 4, xs: 6, s: 10, small: 10, m: 14, medium: 14, l: 18, large: 18, xl: 22, "x-large": 22, "extra large": 22, "extra small": 6, xxl: 26, "2xl": 26, "1x": 18, "2x": 22, "3x": 26, xxxl: 30, "3xl": 30, "4xl": 34 };
const WORDS = { four: 4, six: 6, eight: 8, ten: 10, twelve: 12, fourteen: 14, sixteen: 16, eighteen: 18, twenty: 20, "twenty two": 22, "twenty four": 24, "twenty six": 26, "twenty eight": 28, thirty: 30, "thirty two": 32 };
const WORD = Object.keys(WORDS).sort((a, b) => b.length - a.length).join("|").replace(/ /g, "[- ]");
/** "size fourteen", "between a twelve and a fourteen" with the sizes as figures. */
const figures = (text) => String(text).replace(new RegExp(`\\b((?:size|uk|us|eu|(?:i'm|i am|i wear|i take|now|between|and|or) an?|between)(?: a)? )(${WORD})\\b(?![- ](?:pieces?|panels?|years?|months?|weeks?|days?|stone|cm|inch))`, "g"), (_, a, n) => a + WORDS[n.replace("-", " ")]);
/**
 * The size systems people say, each as the difference from UK (what is taken off the number to get the UK size).
 * The usual conversion charts: UK 12 = US 8 = EU 40 = French 40 = Italian 44 = German 38 = Australian 12 = Japanese 11.
 */
export const SIZE_SYSTEMS = Object.freeze([
  { id: "uk", label: "UK", less: 0, words: "uk|gb|british|irish" }, { id: "us", label: "US", less: -4, words: "us|usa|american|canadian" }, { id: "eu", label: "EU", less: 28, words: "eu|eur|euro|european" },
  { id: "fr", label: "French", less: 28, words: "french|fr|spanish|belgian|portuguese" }, { id: "it", label: "Italian", less: 32, words: "italian" },
  { id: "de", label: "German", less: 26, words: "german|austrian|dutch|swiss|danish|swedish|norwegian|finnish|scandinavian|nordic" },
  { id: "au", label: "Australian", less: 0, words: "australian|aussie|aus|au|new zealand|nz|kiwi|south african" }, { id: "jp", label: "Japanese", less: -1, words: "japanese|jp|jpn" }, { id: "ru", label: "Russian", less: 34, words: "russian" },
]);
const PLACES = { "britain|england|the uk": "uk", "ireland": "uk", "the us|the usa|america|the states|canada": "us", "europe": "eu", "france": "french", "spain": "spanish", "belgium": "belgian", "portugal": "portuguese", "italy": "italian", "germany": "german", "austria": "austrian", "holland|the netherlands": "dutch", "denmark": "danish", "sweden": "swedish", "norway": "norwegian", "finland": "finnish", "australia": "australian", "new zealand": "new zealand", "south africa": "south african", "japan": "japanese", "russia": "russian" };
const SYSTEM = SIZE_SYSTEMS.map((x) => x.words).join("|"), PLACE = Object.keys(PLACES).join("|");
const systemOf = (word) => SIZE_SYSTEMS.find((x) => x.words.split("|").includes(word));
const inSystem = (word, n) => { const w = /^usa?$/.test(word) ? "US" : /^eur?o?$/.test(word) ? "EU" : word.length < 4 ? word.toUpperCase() : word.replace(/\b[a-z]/g, (c) => c.toUpperCase()); return { uk: n - systemOf(word).less, said: `${w} ${n}` }; };
/** A UK size in the other systems: "US 8, EU 40, French 40, Italian 44, German 38, Australian 12, Japanese 11". */
export const sizeElsewhere = (uk, ids = ["us", "eu", "fr", "it", "de", "au", "jp"]) => ids.map((id) => { const x = SIZE_SYSTEMS.find((y) => y.id === id); return `${x.label} ${uk + x.less}`; }).join(", ");
const NOT_A_SIZE = "(?! ?(?:cm|in\\b|inch|\"|'|%|kg|kilos?|stones?|st\\b|lbs?|pounds?|quid|euros?|ft\\b|feet|foot|metres?|m\\b|years?|yrs?|y\\/?o\\b|months?|weeks?|pieces?|-|\\/|\\d))";
/** "I used to be a size 12", "not a 14": a size that is not theirs now. */
const PAST = new RegExp(`\\b(?:i )?(?:used to (?:be|wear|take)|was|were|had been|previously|formerly|no longer|not)(?: (?:an?|about|around|usually|${SYSTEM}|size))* \\d{1,2}\\b${NOT_A_SIZE}`, "g");
/** "between a 12 and a 14", "size 12-14", "a 12 or a 14". */
const BETWEEN = [new RegExp(`\\bbetween (?:(?:an?|${SYSTEM}|size) )*(\\d{1,2}) (?:and|or|&) (?:(?:an?|${SYSTEM}|size) )*(\\d{1,2})\\b${NOT_A_SIZE}`), new RegExp(`(?<!from )\\b(?:size|${SYSTEM}|(?:i'm|i am|i wear|i take) an?)(?: (?:${SYSTEM}|size))* (\\d{1,2}) ?(?:-|\u2013|\\/|or) ?(?:(?:an?|${SYSTEM}|size) )*(\\d{1,2})\\b${NOT_A_SIZE}`)];
/**
 * The UK size a text names: {uk, said, between?} or null. Other systems are turned into UK. A size they
 * used to be is not theirs; of two sizes next to each other the larger is taken (between: the two).
 */
export function sizeIn(text) {
  const t = figures(text);
  const now = t.replace(PAST, " ");
  if (now !== t) {
    const m = /\b(?:now|to|but|i'm|i am)(?: (?:i'm|i am|an?|about|around|size|uk))* (\d{1,2})\b(?! ?(?:cm|in\b|kg|st\b|stone|years?|months?|feet|foot|ft|'|%))/.exec(now);
    return oneSize(now) || (m && +m[1] >= 4 && +m[1] <= 30 ? { uk: +m[1], said: `UK ${m[1]}` } : null);
  }
  for (const re of BETWEEN) {
    const m = re.exec(t), a = m && Math.min(+m[1], +m[2]), b = m && Math.max(+m[1], +m[2]);
    if (!m || a === b || b - a > (b >= 32 ? 4 : 2)) continue;
    const one = oneSize(`${(new RegExp(`\\b(?:${SYSTEM})\\b`).exec(m[0]) || ["size"])[0]} ${b}`);
    if (one) return { ...one, between: [a, b] };
  }
  return oneSize(t);
}
/** A text without the size they used to be: "I was a 10 but I'm a 12 now" is "I'm a size 12". */
export function sizeNow(text) {
  const t = figures(String(text).toLowerCase().replace(/[\u2019\u2018`]/g, "'")), rest = t.replace(PAST, " "), size = rest === t ? null : sizeIn(t);
  if (!size) return text;
  const out = rest.replace(new RegExp(`(?:[ ,]*\\b(?:and|but|so|now|to|i'm|i am|an?|size|uk|about|around)\\b)*[ ,]*${size.said.replace("UK ", "")}\\b(?: now)?`), ` ${size.said}`);
  return out.includes(size.said) ? out.replace(/\s+/g, " ").trim() : text;
}
// "UK 14", "an American size 8", "US dress size 10", "14W"; "size US 10"; "a 10 US", "an 8 in American sizes"; "an 8 in the US"; "in Japan I'm an 11"
const SYSTEM_FIRST = new RegExp(`\\b(?<!\\b(?:make|give|show|get|find|send|tell|offer|bring|design|let|of|for|with|to) )(${SYSTEM})(?: (?:women's|womens|ladies|dress|clothes|clothing))?\\s*(?:sizes?\\s*)?(?:is )?(\\d{1,2})[wp]?\\b(?!%| ?(?:seams?|pieces?|metres?|designs?|makers?|designers?|labels?|years?)\\b)`), SIZE_SYSTEM = new RegExp(`\\bsize\\s*(${SYSTEM})\\s*(\\d{1,2})[wp]?\\b`);
const NUMBER_FIRST = new RegExp(`\\b(\\d{1,2})[wp]? (?:(?:in |by |on )?(?:the )?(${SYSTEM})(?:'s)? (?:dress )?siz(?:es?|ing)\\b|(uk|us|eu|usa)\\b(?! (?:to|a|about|the|some|what|how)\\b))`), IN_PLACE = new RegExp(`\\b(\\d{1,2})[wp]? in (${PLACE})\\b`);
const PLACE_FIRST = new RegExp(`\\bin (${PLACE}),? (?:i'm|i am|i wear|i take|it's|my size is)(?: usually| an?| about| around| size)* (\\d{1,2})[wp]?\\b`);
function oneSize(text) {
  const t = ` ${text} `;
  let m;
  if ((m = SYSTEM_FIRST.exec(t)) || (m = SIZE_SYSTEM.exec(t))) return inSystem(m[1], Number(m[2]));
  if ((m = NUMBER_FIRST.exec(t))) return inSystem(m[2] || m[3], Number(m[1]));
  if ((m = IN_PLACE.exec(t)) || (m = PLACE_FIRST.exec(t))) { const [n, place] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]]; return inSystem(PLACES[Object.keys(PLACES).find((k) => k.split("|").includes(place))], Number(n)); }
  // "I'm a 14", "do you have it in a 12" (but "I'm 14" is an age)
  if ((m = /\bsize \d{1,2} to (?:a )?(?:size )?(\d{1,2})\b/.exec(text))) return { uk: +m[1], said: `UK ${m[1]}` };
  if ((m = /(?:^|[,.] ?|\b(?:and|so|but|ok) )(?:i'm|i am|i wear|i take|i need|make it|(?:do you have |have you got |can i (?:have|get|see) |is )?(?:it|this|that|one|them)(?: come)? in) an? (\d{1,2})(?: now| please)*$/.exec(text)) && (Number(m[1]) <= 30 || Number(m[1]) >= 32)) {
    const n = Number(m[1]);
    return n >= 32 && n <= 60 ? { uk: n - 28, said: `EU ${n}` } : { uk: n, said: `UK ${n}`, plain: true };
  }
  if ((m = /\b(?:size(?:\s*(?:is|are|was|=|:|about|around|usually|probably|normally|roughly))*|a|an)\s*(\d{1,2})\b(?!\s*(?:cm|in\b|kg|%|piece|metre|year|day|week|month|of|minute|hours?\b|st\b|stone|kilo|lbs?\b|foot|feet|ft\b))/.exec(t)) && (/\bsize\b/.test(t))) {
    const n = Number(m[1]);
    // UK sizes start at 4: a size 0 or 2 is a US one
    if (n === 0 || n === 2) return { uk: n + 4, said: `US ${n}` };
    return n >= 32 && n <= 60 ? { uk: n - 28, said: `EU ${n}` } : { uk: n, said: `UK ${n}`, plain: true };
  }
  if ((m = /\b(xxs|xs|xxxl|xxl|xl|[1-4]xl|[1-3]x|extra small|extra large|x-large)\b/.exec(t)) || (/\bsize\b|\bi'm an?\b|\bi am an?\b/.test(t) && (m = /\b(small|medium|large|s|m|l)\b/.exec(t.replace(/'[sm]\b/g, " "))))) return { uk: LETTER[m[1]], said: m[1].length < 4 ? m[1].toUpperCase() : m[1] };
  return null;
}
const inches = (n, girth) => n * 2.54 && girth && n < 58;
/** Body figures in a text, in cm: {values, converted} or null. */
export function measuresIn(text) {
  const v = {};
  let converted = false;
  const set = (key, n, unit, girth) => {
    if (!Number.isFinite(n)) return;
    const cm = unit === "in" || unit === "\"" || (!unit && inches(n, girth)) ? (converted = true, Math.round(n * 25.4) / 10) : unit === "m" ? n * 100 : n;
    v[key] = Math.round(cm * 10) / 10;
  };
  const three = /\b(\d{2,3})\s*[-/x, ]\s*(\d{2,3})\s*[-/x, ]\s*(\d{2,3})\b/.exec(text);
  if (three && !/\d\s*(metres|m)\b/.test(text)) { set("bust", +three[1], "", true); set("waist", +three[2], "", true); set("hip", +three[3], "", true); }
  const NAMES = [["bust", "bust|chest|boobs"], ["waist", "waist"], ["hip", "hips?|bum"], ["upperArm", "upper arms?|biceps?|arms? width"], ["thigh", "thighs?"], ["armLength", "arm length|arms? are"], ["backLength", "back length"], ["height", "height|tall"]];
  for (const [key, names] of NAMES) {
    if (three && Object.keys(v).length && key !== "height") continue; // "36-28-40, 5'4": the height is still to come
    const girth = ["bust", "waist", "hip"].includes(key);
    const m = new RegExp(`\\b(?:${names})\\b(?:\\s*(?:is|are|was|of|at|to|to be|only|just|now|:|=|-|about|around|measures?|size))*\\s*(\\d{2,3}(?:\\.\\d+)?)\\s*(cm|in\\b|"|m\\b)?`).exec(text)
      || new RegExp(`(\\d{2,3}(?:\\.\\d+)?)\\s*(cm|in\\b|"|m\\b)?\\s*(?:(?:for|around|round|at) (?:my |the )?)?(?:${names})\\b`).exec(text);
    if (m && !(key === "height" && +m[1] < 100 && !m[2])) set(key, +m[1], m[2], girth);
  }
  const feet = /\b([4-6])\s*(?:'|ft|feet|foot)\s*(\d{1,2})?/.exec(text);
  if (feet) { v.height = Math.round((+feet[1] * 12 + +(feet[2] || 0)) * 2.54); converted = true; }
  const cloth = /\b(?:cloth|fabric|material|metres?|roll)\b/.test(text);
  const short = !v.height && !cloth && /\b1 ?m ?([3-9]\d)\b/.exec(text); // "1m60"
  if (short) v.height = 100 + +short[1];
  const metres = !/\b(?:cloth|fabric|material|enough|of|got|have|need|buy|velvet|denim|cotton|silk|wool)\b/.test(text) && /\b(1\.\d{1,2})\s*m\b/.exec(text) || (/\b(tall|height)\b/.test(text) && /\b(1\.\d{1,2})\b/.exec(text));
  if (metres) v.height = Math.round(+metres[1] * 100);
  // "UK 14, pear, 160 cm": a length on its own is their height, beside another fact about a body
  if (!v.height && !cloth && (Object.keys(v).length || /\b(?:short|tall|petite|height|high)\b/.test(text) || ONLY_BODY.test(text) || sizeIn(text) || Object.values(SHAPES).some((s) => s.words.test(text)))) {
    for (const m of text.matchAll(/\b(1[3-9]\d|20\d|210) ?cms?\b(?! ?(?:wide|width|long|deep|of\b|x\b|×|by\b|round|around|bust|waist|hips?|chest))/g)) {
      if (Object.values(v).includes(+m[1]) || /(?:\bx|×|\bby|\bwide|\bwidth|\blength|\blong)(?: (?:is|of))? ?$/.test(text.slice(0, m.index))) continue;
      v.height = +m[1]; break;
    }
  }
  const tall = /\bi(?:'m| am)\s+(1[3-9]\d|20\d|210)\s*(?:cm)?\b/.exec(text);
  if (tall && !v.height) v.height = +tall[1];
  return Object.keys(v).length ? { values: v, converted } : null;
}

// ---------------------------------------------------------------- shapes and traits

/** Body shapes: how each differs from the size chart's own row (a share of each girth), and the figure's shape. */
export const SHAPES = Object.freeze({
  hourglass: { label: "hourglass", bust: 1.03, waist: 0.94, hip: 0.98, words: /\bhour ?-?glass\b|\bfigure[- ](?:of[- ])?(?:8|eight)\b|\bcoke[- ]bottle\b|\bx[- ]shaped?\b/ },
  pear: { label: "pear", bust: 0.97, waist: 0.98, hip: 1.04, seat: 0.3, shoulders: -0.6, words: /\bpear\b|\bspoon[- ]shaped?\b|\ba[- ]shape(?:d body)?\b|\bbottom[- ]heavy\b|(?<!inverted |upside[- ]down )\btriangle\b|(?<!inverted |upside[- ]down )\btriangular\b/ },
  apple: { label: "apple", bust: 1.03, waist: 1.13, hip: 0.98, tummy: 0.8, seat: -0.4, thigh: 0.96, words: /\bapple\b|\b(?:round|oval|o|diamond)[- ]?(?:shape[d]?|body|figure)\b/ },
  rectangle: { label: "rectangle", bust: 1, waist: 1.06, hip: 0.95, seat: -0.4, words: /\brectang(?:le|ular)\b|\bruler\b|\bbanana\b|\bboyish\b|\bathletic\b|\bstraight up and down\b|\b(?:straight|column|h)[- ]?(?:shape[d]?|body|figure|build)\b/ },
  "inverted-triangle": { label: "inverted triangle", bust: 1.04, waist: 1.01, hip: 0.93, seat: -0.3, shoulders: 1, words: /\b(?:inverted|upside[- ]down)[- ]triang(?:le|ular)\b|\bstrawberry\b|\bwedge[- ]shaped?\b|\bv[- ]shaped? (?:body|figure|torso)\b|\btop[- ]heavy\b|\bswimmer(?:'s|s)? (?:body|build|shoulders)\b/ },
});
export const SHAPE_IDS = Object.freeze(Object.keys(SHAPES));

/** Traits: "small bust", "big bottom". Shares of a girth, or the figure's own shape (seat, tummy, shoulders). */
export const TRAITS = Object.freeze({
  "small-bust": { label: "small bust", bust: 0.95 },
  "full-bust": { label: "full bust", bust: 1.06 },
  "small-waist": { label: "small waist", waist: 0.94 },
  "full-waist": { label: "fuller waist", waist: 1.06, tummy: 0.2 },
  "flat-tummy": { label: "flat tummy", waist: 0.98, tummy: -0.4 },
  "round-tummy": { label: "round tummy", waist: 1.05, tummy: 1 },
  "narrow-hips": { label: "narrow hips", hip: 0.95 },
  "full-hips": { label: "full hips", hip: 1.06 },
  "small-bottom": { label: "small bottom", hip: 0.96, seat: -0.9 },
  "full-bottom": { label: "full bottom", hip: 1.05, seat: 1 },
  "slim-legs": { label: "slim legs", thigh: 0.93 },
  "full-thighs": { label: "full thighs", thigh: 1.08, hip: 1.01 },
  "slim-arms": { label: "slim arms", upperArm: 0.92 },
  "full-arms": { label: "full arms", upperArm: 1.1 },
  "narrow-shoulders": { label: "narrow shoulders", shoulders: -1 },
  "broad-shoulders": { label: "broad shoulders", shoulders: 1 },
  petite: { label: "petite", height: 157 },
  tall: { label: "tall", height: 178 },
});
export const TRAIT_IDS = Object.freeze(Object.keys(TRAITS));

const PARTS = [ // the part's words, then its trait when it is small and when it is big
  ["bust", "busts?|chest(?:ed)?|boobs?|breasts?|breasted|cup(?: size)?|cleavage", "small-bust", "full-bust"],
  ["waist", "waist(?:ed|line)?", "small-waist", "full-waist"],
  ["tummy", "tummy|belly|stomach|tum|midriff|middle|midsection", "flat-tummy", "round-tummy"],
  ["hips", "hips?|hipped", "narrow-hips", "full-hips"],
  ["bottom", "bottoms?|bums?|butts?|booty|backside|behind|rear|seat|derriere|bootylicious", "small-bottom", "full-bottom"],
  ["legs", "legs?|thighs?|legged", "slim-legs", "full-thighs"],
  ["arms", "arms?|upper arms?", "slim-arms", "full-arms"],
  ["shoulders", "shoulders?|shouldered", "narrow-shoulders", "broad-shoulders"],
];
const SMALL = "small(?:er|ish)?|slim(?:mer)?|narrow(?:er)?|flat(?:ter)?|little|tiny|thin(?:ner)?|skinny|slender|slight|petite|toned|minimal|defined|no|not much(?: of an?)?|hardly any|barely any|a[ab]?-cup";
const BIG = "big(?:ger|gish)?|large[r]?|full(?:er)?|wide[r]?|broad(?:er)?|generous|ample|heavy|heavier|thick(?:er)?|chunky|chubby|round(?:er|ed)?|prominent|strong|muscular|curvy|curvier|voluptuous|huge|massive|soft|solid";
const ADJ = new RegExp(`\\b(?:(${SMALL})|(${BIG}))\\b`, "g");
const PART = new RegExp(PARTS.map(([, w]) => `\\b(${w})\\b`).join("|"), "g");
/** Parts of a body that are parts of a garment too: read as the visitor's only where the words are about them. */
const SHARED = new Set(["waist", "legs", "arms", "shoulders", "bottom"]);
const GARMENT = /\b(?:tops?|skirts?|trousers?|pants?|dress(?:es)?|sleeves?|shorts|jeans?|blouses?|shirts?|bodices?|waistcoats?|jumpsuits?|leggings|hems?|necklines?|panels?|cuffs?|something|anything|looks?|outfits?|styles?|designs?|pieces?|cut)\b/;
const ABOUT_ME = /\b(?:i'm|im|i am|i have|i've|ive|i got|i was|my|me|myself|body|bodied|figure|shaped?|build|built|physique|type)\b/;
/** ... said of themselves outright ("tell me about the Halo wide legs" is not). */
const MINE = /\b(?:i'm|im|i am|i have|i've|ive|i got|my|myself|body|bodied|figure|build|built|physique)\b/;
/** Words for a body that no garment part shares: "big bum, small waist, show me trousers", "a top for a small bust". */
const ONLY_BODY = /\b(?:bust(?:y|ed)?|boobs?|breasts?|chest(?:ed)?|hips?|hipp(?:y|ed)|bums?|butts?|booty|backside|tummy|belly|stomach|thighs)\b/;
const VERY = /\b(?:very|really|super|extremely|so|massive|huge|tiny|enormous|proper)\s*$/;
const BITS = /\b(?:slightly|a bit(?: of)?|a little(?: bit)?|kind of|quite|fairly|rather|somewhat|sort of)\s*$/;

/** The same words the way the rules below read them (understand.js tidies "bottom" into "skirt": read the visitor's own). */
const plain = (text) => figures(String(text || "").toLowerCase().replace(/[\u2019\u2018`]/g, "'").replace(/\bbreast(?=\b)/g, "breasts").replace(/\s+/g, " ").trim());
/** "I do not have a", "I'm not", "without the": the words after it are not theirs. */
const NOT = /(?:\b(?:i|i'm|im|i am) )?(?:\b(?:do|does|have|has|am|is|are|did) ?)?(?:\b(?:not|never|no|nor|neither|without|dont|isnt|arent|havent|hasnt)|n't)(?: (?:have|has|got|having|had|been|really|very|that|much|of|an?|any|the|particularly|especially|at all|exactly|such|so|too))*\s*$/;
/** Their weight: no figure can be drawn from it, and "10 stone" is no colour. */
const WEIGHT = /\b(?:i weigh |weigh |i'm |i am |about |around )*\d{1,3}(?:[.,]\d)?(?: and a half)? ?(?:stones?|st|kgs?|kilos?)\b(?: \d{1,2}\b(?: ?(?:lbs?|pounds)\b)?)?|\b(?:i weigh |i'm |i am )(?:about |around )?\d{2,3} ?(?:lbs?|pounds)\b/g;

// "a 12 on top and a 16 on the bottom": the size above the waist, then the one below it
const OF = `(?:(?:an? |about |around |usually |dress |size |uk |us |eu )*)(\\d{1,2})\\b${NOT_A_SIZE}`;
const UP = "(?:top half|upper half|upper body|top part|up top|tops?|bust|dress(?:es)?|dress size)", LOW = "(?:bottom half|lower half|lower body|bottom part|down below|below|bottoms?|hips|trousers|skirts|jeans)";
const AT = "(?: (?:in|for|on|at|is|are|the|my))*", IS = "(?:'s| is| are| =|:| in| about| around| usually)*";
const HALVES = [
  [`${OF}${AT} ${UP}\\b[^.;]{0,24}?\\b${OF}${AT} ${LOW}\\b`, 1, 2], [`\\b${UP}${IS} ${OF}[^.;]{0,30}?\\b${LOW}${IS} ${OF}`, 1, 2],
  [`${OF}${AT} ${LOW}\\b[^.;]{0,24}?\\b${OF}${AT} ${UP}\\b`, 2, 1], [`\\b${LOW}${IS} ${OF}[^.;]{0,30}?\\b${UP}${IS} ${OF}`, 2, 1],
].map(([re, up, low]) => [new RegExp(re), up, low]);
/** Two sizes, one above the waist and one below: {uk, low, at} in UK sizes, or null. */
function halvesIn(t) {
  if (!/\b(?:size|uk|us|eu|i'm|i am|i wear|i take|my|half)\b/.test(t)) return null;
  for (const [re, up, low] of HALVES) {
    const m = re.exec(t);
    if (!m || (/\b(?:bust|hips)\b/.test(m[0]) && !/\b(?:size|uk|us|eu)\b/.test(m[0]))) continue;
    const system = (/\b(?:uk|us|eu)\b/.exec(m[0]) || ["size"])[0];
    const [a, b] = [m[up], m[low]].map((n) => (oneSize(`${system} ${n}`) || {}).uk);
    if ([a, b].every((n) => n >= 4 && n <= 26) && a !== b) return { uk: a, low: b, at: [m.index, m.index + m[0].length] };
  }
  return null;
}

/**
 * What a text says about a body: {uk, low, said, shape, traits: [{id, by}], values, converted, rest} or null.
 * `low` is a second UK size, from the waist down. `drop` lists traits it says are not theirs, `ask` is a
 * number that may be an age or a size, `between` the two sizes of which the larger was taken, `weight`
 * and `bump` that these were named. `rest` is the text without all of it. chat: the text is a whole message, so words that could be about a garment
 * ("wide legs", "a small waist") count only where the visitor is speaking of themselves.
 */
export function bodyIn(text, { chat = false } = {}) {
  const t = plain(text);
  if (!t) return null;
  const spans = [];
  const HEIGHT = /\b(?:1\.\d{1,2} ?m?|1 ?m ?[3-9]\d|1[3-9]\d ?(?:cm)?|[4-6] ?(?:'|ft|feet|foot) ?\d{0,2}"?)(?: tall| high)?(?=$|[\s,.;!?])/g;
  const halves = halvesIn(t);
  let size = halves ? { uk: halves.uk, said: `UK ${halves.uk}` } : sizeIn(t.replace(WEIGHT, " ").replace(HEIGHT, " ")); // ("a 5'2 size 10": the 5 is a height)
  if (halves) spans.push(halves.at);
  let measures = measuresIn(t);
  if (halves && measures) { // ("a size 12 bust" is no 12 inches)
    const { bust, waist, hip, ...values } = measures.values;
    measures = Object.keys(values).length ? { ...measures, values } : null;
  }
  const drop = [];
  const about = !chat || !!size || !!measures || ABOUT_ME.test(t) || ONLY_BODY.test(t);
  let shape = null;
  if (about) {
    let first = Infinity;
    for (const [id, s] of Object.entries(SHAPES)) {
      const m = s.words.exec(t);
      if (!m || m.index >= first) continue;
      if (/\b(?:not|isn't|not really|no longer|never)(?: an?| the)?\s*$/.test(t.slice(0, m.index))) continue;
      // "a pear green top", "an apple print": a colour or a print, not a figure
      if (chat && /^ (?:green|red|print\w*|pattern\w*|colou?r\w*)\b/.test(t.slice(m.index + m[0].length))) continue;
      first = m.index; shape = id;
    }
    if (shape) spans.push([first, first + SHAPES[shape].words.exec(t.slice(first))[0].length]);
  }
  const traits = about || SHOULDERS.test(t) ? traitsIn(t, { chat, known: !!(shape || size), spans, drop }) : [];
  if (about && !(measures && measures.values.height)) {
    let m = null;
    for (const x of t.matchAll(/\b(petite)\b(?! (?:bust|chest|waist|breasts))|\b(?:i'm|im|i am|quite|very|really|and|not|,|short and|figure:?) ?(?:a )?(tall|short)\b(?! (?:sleeves?|skirt|dress|legs?|arms?|trousers|top|torso|body|neck|waist))/g)) {
      const no = NOT.exec(t.slice(0, x.index)) || (/^not\b/.test(x[0]) && { index: x.index });
      if (no) { drop.push((x[1] || x[2]) === "tall" ? "tall" : "petite"); spans.push([no.index, x.index + x[0].length]); } else if (!m) m = x;
    }
    if (m || (!chat && !(drop.includes("tall") || (drop.includes("petite") && !/\btall\b/.test(t))) && /\btall\b|\bshort\b(?! (?:legs?|arms?))/.test(t))) traits.push({ id: (m ? m[1] || m[2] : /\btall\b/.test(t) ? "tall" : "short") === "tall" ? "tall" : "petite", by: 1 });
    if (m) spans.push([m.index, m.index + m[0].length]);
  }
  // "I'm a 14 with wide hips", "14, pear": a bare number is a size once the words are about a body.
  // "I'm 46 and apple shaped" may be an age: it is asked, not guessed
  let ask = null;
  if (!size && (shape || traits.length || drop.length)) {
    const own = new RegExp(`\\b(?:(?:i'm|im|i am)(?: about| around| usually| normally)* an?|i wear|i take|usually|normally)(?: an?| about| around| usually| normally)* (\\d{1,2})\\b${NOT_A_SIZE}`).exec(t);
    const age = !own && new RegExp(`\\b(?:i'm|im|i am|aged?)(?: about| around| nearly| almost| only| just)* (\\d{1,2})\\b${NOT_A_SIZE}`).exec(t);
    const m = own || (!chat && !age && new RegExp(`(?:^|[\\s,])(\\d{1,2})\\b${NOT_A_SIZE}`).exec(t));
    const n = m ? Number(m[1]) : 0;
    if (n >= 4 && n <= 30) size = { uk: n, said: `UK ${n}` };
    else if (n >= 32 && n <= 60 && n % 2 === 0) size = { uk: n - 28, said: `EU ${n}` };
    else if (age) ask = Number(age[1]);
  }
  const weight = [...t.matchAll(WEIGHT)].map((m) => [m.index, m.index + m[0].length]);
  // figure words this mannequin has no setting for
  const notDrawn = [];
  const some = !!(shape || traits.length || size || drop.length);
  if (some || chat) {
    for (const m of t.matchAll(/\b(long(?:er)?|short(?:er)?) (legs|torso|body|arms|neck|waist)\b(?! (?:trousers|sleeves?))/g)) {
      const seg = t.slice(Math.max(t.lastIndexOf(",", m.index), t.lastIndexOf(".", m.index)) + 1, m.index);
      // on its own it has to be said of themselves: "I have short legs"
      if (!some && !(/^(?:long|short) /.test(m[0]) && /\b(?:i have|i've|ive|i got|my|with my)\b(?:(?!\b(?:make|want|need|show|look)\b).)*$/.test(seg))) continue;
      if ((!chat || !GARMENT.test(seg)) && !NOT.test(t.slice(0, m.index))) { notDrawn.push(m[0]); spans.push([m.index, m.index + m[0].length]); }
    }
  }
  if (!some && !measures && !notDrawn.length) return null;
  // only what they are not: words for the chat, or for a figure described before ("not full bust")
  if (!chat && !shape && !traits.length && !size && !measures && !/^not /.test(t)) return null;
  if (some || notDrawn.length) {
    for (const x of weight) spans.push(x);
    // "I used to be a 12, now I'm a 16"
    for (const m of t.matchAll(new RegExp(`${PAST.source}(?:[, ]+(?:and |but )?now\\b)?`, "g"))) spans.push([m.index, m.index + m[0].length]);
    for (const re of BETWEEN) { const m = re.exec(t); if (m && size && size.between) spans.push([m.index, m.index + m[0].length]); }
    // the size and the figures themselves are part of the description
    for (const re of [/\b(?:(?:uk|us|usa|eu|eur|dress|clothes?) )?size (?:is )?(?:an? )?(?:(?:uk|us|eu) )?(?:\d{1,2}|xx?s|s|m|l|x{1,3}l|small|medium|large)\b|\b(?:uk|us|eu)(?: size)? ?\d{1,2}\b|\b(?:i'm|im|i am|i wear|i take)(?: usually| normally| about| around)* (?:an? )?\d{1,2}\b(?! ?(?:cm|years?|'|st\b|stone|kg|kilo))/g,
      HEIGHT, /\b\d{1,2} (?:uk|us|eu)\b|\bpetite\b/g]) for (const m of t.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
  }
  return {
    uk: size ? size.uk : null, said: size ? size.said : null, shape, traits, values: measures ? measures.values : {}, converted: !!(measures && measures.converted), notDrawn,
    rest: shape || traits.length || drop.length || halves || notDrawn.length || (size && size.between) ? without(t, spans) : t,
    ...(halves ? { low: halves.low } : {}), ...(drop.length ? { drop: [...new Set(drop)].filter((id) => !traits.some((x) => x.id === id)) } : {}), ...(ask != null ? { ask } : {}),
    ...(size && size.between ? { between: size.between } : {}), ...(weight.length ? { weight: true } : {}), ...(BUMP.test(t) ? { bump: true } : {}),
  };
}
const BUMP = /\b(?:baby|pregnancy|my|a|the) bump\b/;
/** "Broad shoulders like a swimmer": said of a body, with no garment in the sentence. */
const SHOULDERS = /^(?:(?:with|very|quite|really|and) )*(?:broad|narrow) shoulders?\b/;

function traitsIn(t, { chat, known, spans, drop }) {
  const out = [];
  let at = 0;
  for (const seg of t.split(/(?<=[,.;:!?()]|\bthough\b|\balthough\b)/)) {
    const adjs = [...seg.matchAll(ADJ)].map((m) => ({ i: m.index, end: m.index + m[0].length, big: !!m[2], word: m[0] }));
    let last = null; let lastEnd = -1;
    const parts = [...seg.matchAll(PART)].map((m) => ({ i: m.index, end: m.index + m[0].length, k: m.slice(1).findIndex((x) => x !== undefined) }));
    for (const [n, p] of parts.entries()) {
      const [name, , small, big] = PARTS[p.k];
      const next = parts[n + 1];
      const before = adjs.filter((a) => a.end <= p.i && a.i >= lastEnd && p.i - a.end < 24).at(-1);
      const gap = before ? seg.slice(before.end, p.i) : "";
      // "big bum and thighs": the second part takes the first one's word; "my hips are wide", "small on top"
      let a = before && /^[\s-]*(?:(?!(?:my|is|are|than|for|top|skirt|and|with|but|the|a)\b)[a-z]+[\s-]+)?$/.test(gap) ? before : null;
      if (!a && last && /^\s*(?:and|&|,|or)\s*(?:my |a )?\s*$/.test(seg.slice(lastEnd, p.i))) a = last;
      if (!a) {
        const after = adjs.find((x) => x.i >= p.end && (!next || x.end <= next.i) && /^\s*(?:is|are|'s|looks?|feels?|being)?\s*(?:very|really|quite|a bit|rather|on the|too|so|pretty|slightly)?\s*(?:side)?\s*$/.test(seg.slice(p.end, x.i)));
        if (after) a = after;
      }
      if (!a) { lastEnd = p.end; last = null; continue; }
      const from = Math.min(a.i, p.i); const to = Math.max(a.end, p.end);
      if (chat && SHARED.has(name) && !/^(?:bum|butt|booty|backside|derriere)/.test(seg.slice(p.i, p.end)) && !(SHOULDERS.test(t) && !GARMENT.test(t))) {
        const own = seg.slice(0, from);
        // "I'm looking for a wide leg": what they want, not what they have
        if (/\b(?:looking for|after|want|need|like|love|show|find|see|try|get|give|wear(?:ing)?|make|put)\b/.test(own) && !/\bmy (?:(?:very|really|quite) )?$/.test(own)) { lastEnd = p.end; last = null; continue; }
        if (!(MINE.test(own) || ((known || out.length) && !GARMENT.test(own))) || GARMENT.test(own.slice(Math.max(0, own.search(/\b(?:my|i'm|i am|i have|i've)\b/))))) { lastEnd = p.end; last = null; continue; }
        if (/^\s*(?:trousers?|jeans?|tops?|skirts?|sleeves?|pants?|shorts|dress(?:es)?)\b/.test(seg.slice(to))) { lastEnd = p.end; last = null; continue; }
      }
      const lead = seg.slice(0, a.i);
      const none = /^(?:no|not much|hardly|barely)/.test(a.word);
      // "no waist" is a straight one, "no bum" a flat one
      const bit = name === "tummy" && /^(?:little|slight)/.test(a.word); // "a little belly" is a small round one
      const id = none && name === "waist" ? "full-waist" : none && name === "tummy" ? "flat-tummy" : a.big || bit ? big : small;
      // "I don't have a big bust": not theirs
      const no = a.no || NOT.exec(lead);
      if (no) { drop.push(id); a.no = no; spans.push([at + Math.min(no.index, from), at + to]); last = a; lastEnd = p.end; continue; }
      if (!out.some((x) => x.id === id)) out.push({ id, by: VERY.test(lead) || /^(?:huge|massive|tiny)/.test(a.word) ? 1.5 : bit || BITS.test(lead) ? 0.6 : 1 });
      spans.push([at + from, at + to]);
      last = a; lastEnd = p.end;
    }
    at += seg.length;
  }
  const extra = [[/\bbusty\b/, "full-bust"], [/\bflat[- ]chested\b/, "small-bust"], [/\b(?:small(?:er)?|slim(?:mer)?) (?:on top|up top)\b/, "small-bust"], [/\b(?:big(?:ger)?|larger?) (?:on top|up top)\b/, "full-bust"],
    [/\b(?:big(?:ger)?|larger?|wider?|heavier) (?:on the bottom|below|down below|at the bottom)\b/, "full-hips"], [/\bcarry (?:my |the |all my )?(?:weight|it) (?:around|round|on|in) (?:my |the )?(?:middle|tummy|belly|waist|stomach)\b|\bmum[- ]tum\b/, "round-tummy"],
    // "a baby bump", "postpartum belly", "I have a belly": no other word needed
    [BUMP, "round-tummy"], [/\b(?:post[- ]?(?:partum|natal|baby|pregnancy)|after[- ]baby|mummy|mommy|beer|pot)[- ](?:belly|tummy|tum|stomach|pouch)\b/, "round-tummy"],
    [/\b(?:i have|i've got|i've|ive got|i got|i do have|with|got)(?: (?:a|some|an))?(?: (?:bit of a|little bit of a|little|slight))? (?:belly|tummy|tum|paunch|pouch)\b(?! (?:button|hidden|covered|control))/, "round-tummy"]];
  for (const [re, id] of extra) {
    const m = re.exec(t);
    if (!m || out.some((x) => x.id === id) || drop.includes(id)) continue;
    const no = NOT.exec(t.slice(0, m.index));
    if (no) drop.push(id); else out.push({ id, by: /\b(?:bit|little|slight)\b/.test(m[0]) ? 0.6 : 1 });
    spans.push([no ? no.index : m.index, m.index + m[0].length]);
  }
  return out;
}

const LEAD = /(?:\b(?:and|but|with|i'm|im|i am|i have|i've got|i've|ive|i got|have|got|having|my|an?|the|is|are|very|really|quite|rather|slightly|pretty|so|super|bit|little|of|more|kind|sort|body|figure|type|which|it's|like|in|size|also)\b[\s,:]*|[\s,:-]+)$/;
const TRAIL = /^(?:[\s-]*\b(?:shaped?|figure|body|build|type|frame|kind of|though|too|as well|side)\b)+/;
/** The text with the phrases at `spans` and the small words around them taken out. */
function without(t, spans) {
  const list = spans.filter(Boolean).map(([a, b]) => {
    let s = a; for (;;) { const m = LEAD.exec(t.slice(0, s)); if (!m || !m[0]) break; s -= m[0].length; }
    const m = TRAIL.exec(t.slice(b));
    return [s, b + (m ? m[0].length : 0)];
  }).sort((p, q) => p[0] - q[0]);
  let out = ""; let at = 0;
  for (const [a, b] of list) { if (a > at) out += `${t.slice(at, a)}, `; at = Math.max(at, b); }
  out += t.slice(at);
  out = out.replace(/\s+([,.!?])/g, "$1").replace(/(?:,\s*){2,}/g, ", ").replace(/,\s*([.!?])/g, "$1").replace(/^[\s,.;:!?]+(?:(?:and|so|but|or|with)\b[\s,]*)*|[\s,;:]+$/g, "").trim();
  return /^(?:(?:i|i'm|am|a|an|my|and|the|is|are|hi|hello|hey|please|body|size|shape|figure|got|have|with|but|so|tall|short)\b[\s,.!]*)*$/.test(out) ? "" : out;
}

// ---------------------------------------------------------------- the figure

export const UK_RANGE = Object.freeze([UK_SIZES[0].uk, UK_SIZES.at(-1).uk]);
const r1 = (v) => Math.round(v * 2) / 2; // an estimate: to the half centimetre
/** The size chart's row for a UK size, odd sizes between two. */
export function rowFor(uk) {
  const n = Math.max(UK_RANGE[0], Math.min(UK_RANGE[1], Number(uk)));
  const i = (n - UK_SIZES[0].uk) / 2; const a = UK_SIZES[Math.floor(i)]; const b = UK_SIZES[Math.ceil(i)]; const u = i - Math.floor(i);
  return { bust: a.bust + (b.bust - a.bust) * u, waist: a.waist + (b.waist - a.waist) * u, hip: a.hip + (b.hip - a.hip) * u };
}
export const CHART_HEIGHT_CM = 168; // the height a size chart is drawn for
const MOST = { bust: 136, waist: 122, hip: 144 }; // the chart's last band: an estimate never goes past what the studio drafts skirts and trousers for
const RIBS = 0.86; // the rib cage under the bust, as a part of an even bust (mannequin.js UNDERBUST_OF_BUST)

/**
 * The figure for {uk, low, shape, traits}: {measurements, figure}. low: another size from the waist down. base: the girths to start from when no size
 * is given ({bust, waist, hip, height}). measured: the visitor's own figures, which stay as they are.
 */
export function figureFor({ uk = null, low = null, shape = null, traits = [], base = null, measured = {} } = {}) {
  const row = uk == null ? base || rowFor(10) : low == null ? rowFor(uk) : { ...rowFor(uk), hip: rowFor(low).hip };
  const list = [SHAPES[shape], ...traits.map(({ id, by = 1 }) => TRAITS[id] && { ...scaled(TRAITS[id], by) })].filter(Boolean);
  const share = (key, from = list) => from.reduce((k, x) => k * (x[key] || 1), 1);
  const m = { ...measured };
  for (const k of ["bust", "waist", "hip"]) if (!Number.isFinite(m[k])) m[k] = Math.min(r1(row[k] * share(k)), MOST[k]);
  const tall = list.find((x) => x.height);
  if (!Number.isFinite(m.height)) m.height = tall ? tall.height : (base && base.height) || CHART_HEIGHT_CM;
  for (const k of ["upperArm", "thigh"]) if (!Number.isFinite(m[k]) && Math.abs(share(k) - 1) > 1e-9) m[k] = r1(DERIVED[k]({ ...m, bust: row.bust }) * share(k));
  const sum = (key) => Math.max(-1.5, Math.min(1.5, list.reduce((n, x) => n + (x[key] || 0), 0)));
  const figure = {};
  // a small or full bust is the same rib cage with a different bust on it, not a smaller or bigger person
  const bustTrait = traits.map(({ id, by = 1 }) => TRAITS[id] && scaled(TRAITS[id], by)).filter((x) => x && x.bust);
  if (bustTrait.length) figure.underbust = r1(Math.min(0.95, RIBS / share("bust", bustTrait)) * m.bust);
  for (const k of ["seat", "tummy", "shoulders"]) { const v = Math.round(sum(k) * 100) / 100; if (v) figure[k] = v; }
  return { measurements: m, figure };
}
function scaled(x, by) {
  if (by === 1) return x;
  const out = { ...x };
  for (const k of ["bust", "waist", "hip", "thigh", "upperArm"]) if (x[k]) out[k] = 1 + (x[k] - 1) * by;
  for (const k of ["seat", "tummy", "shoulders"]) if (x[k]) out[k] = x[k] * by;
  return out;
}

/** What two descriptions say together: the newer words win, and a trait replaces its opposite. */
export function mergeBody(old, now) {
  const halves = (x) => (x && x.uk != null && x.low != null ? { low: x.low } : {});
  if (!old) return { uk: now.uk ?? null, said: now.said ?? null, shape: now.shape ?? null, traits: now.traits || [], ...halves(now) };
  const side = (id) => ({ petite: "height", tall: "height" })[id] || (PARTS.find(([, , a, b]) => a === id || b === id) || [id])[0];
  const fresh = new Set((now.traits || []).map((x) => side(x.id)));
  return {
    uk: now.uk ?? old.uk ?? null, said: now.uk != null ? now.said : old.said ?? null, shape: now.shape || old.shape || null,
    traits: [...(old.traits || []).filter((x) => !fresh.has(side(x.id)) && !(now.drop || []).includes(x.id)), ...(now.traits || [])],
    ...halves(now.uk != null ? now : old),
  };
}

/** A checked copy of {uk, shape, traits} from outside (a saved page, a form), or null when it says nothing. */
export function cleanBody(x) {
  if (!x || typeof x !== "object") return null;
  const size = (n) => (Number.isFinite(n) && n >= UK_RANGE[0] && n <= UK_RANGE[1] ? n : null);
  const uk = size(x.uk), low = uk == null ? null : size(x.low);
  const shape = Object.hasOwn(SHAPES, x.shape) ? x.shape : null;
  const traits = (Array.isArray(x.traits) ? x.traits : []).filter((q) => q && Object.hasOwn(TRAITS, q.id)).slice(0, 8)
    .map((q) => ({ id: q.id, by: [0.6, 1, 1.5].includes(q.by) ? q.by : 1 }));
  return uk == null && !shape && !traits.length ? null : { uk, said: uk == null ? null : typeof x.said === "string" ? x.said.slice(0, 24) : `UK ${uk}`, shape, traits, ...(low == null ? {} : { low }) };
}

/** "UK 14, pear shape, small bust": the description in a few words. */
export function sayBody(body) {
  if (!body) return "";
  return [body.uk != null && body.low != null ? `UK ${body.uk} on top, UK ${body.low} below` : body.uk != null ? body.said && body.said !== `UK ${body.uk}` ? `${body.said} (about UK ${body.uk})` : `UK ${body.uk}` : "", body.shape ? `${SHAPES[body.shape].label} shape` : "", ...(body.traits || []).map((x) => `${x.by > 1 ? "very " : x.by < 1 ? "slightly " : ""}${TRAITS[x.id].label}`)].filter(Boolean).join(", ");
}

const TIPS = {
  hourglass: "Pieces that follow the waist: a fitted top with a pencil or flared length, or one colour from top to hem.",
  pear: "Interest on top and ease below: a sleeve with volume or a wide neckline, over an A-line or wide leg that falls from the hip.",
  apple: "A V or scoop neck, a top that hangs clear of the waist, and a straight leg or skirt in the same colour for one long line.",
  rectangle: "Pieces that bring their own shape: a full sleeve, a flared or gathered length, or two colours that meet at the waist.",
  "inverted-triangle": "Volume below and a plain sleeve above: a flared length or wide legs, with a V or scoop neck.",
  "small-bust": "High, wide and gathered necklines all sit well on a small bust.",
  "full-bust": "A V, scoop or square neck in a smooth fabric sits well on a full bust.",
  "full-bottom": "A flared or A-line length, or a wide leg, hangs straight from a full seat.",
  "full-hips": "An A-line, a flared length or a wide leg falls clear of the hips; a pencil follows them.",
  "round-tummy": "A top that hangs from the bust, or an empire line, clears the middle.",
  petite: "Short lengths, or one colour from top to hem, keep a petite figure in proportion.",
  tall: "Full lengths and wide legs have room on a tall figure.",
};
/**
 * How well a design's cut sits with what tends to work on a figure (the TIPS above, read against the cut): higher is
 * better, below 0 is what the tips steer away from. parts: a design's parts; ids: a shape and traits.
 */
export function suitsFigure(parts = [], ids = []) {
  const has = (...xs) => xs.some((x) => ids.includes(x)), cut = Object.assign({}, ...parts.map((p) => p.cut || {}));
  const neck = (cut.neck || {}).style, fit = (cut.body || {}).fit, skirt = (cut.skirt || {}).silhouette, leg = (cut.leg || {}).silhouette, sleeve = (cut.sleeve || {}).profile, long = (cut.skirt || cut.leg || {}).length;
  const full = ["a-line", "flared", "circle"].includes(skirt) || ["wide", "flared"].includes(leg), narrow = ["pencil", "straight"].includes(skirt) || ["tapered", "straight"].includes(leg), volume = sleeve && !["straight", "gauntlet"].includes(sleeve);
  const open = ["v", "square", "plunge", "sweetheart"].includes(neck);
  let n = 0;
  if (has("pear", "full-hips", "full-bottom", "full-thighs")) n += full ? 2 : narrow ? -2 : volume || neck === "boat" || neck === "square" ? 1 : 0;
  if (has("full-bust")) n += open ? 2 : neck ? -1 : 0;
  if (has("small-bust")) n += ["boat", "stand", "funnel", "keyhole"].includes(neck) ? 1 : 0;
  if (has("apple", "round-tummy", "full-waist")) n += fit === "relaxed" ? 2 : fit === "bodycon" ? -2 : skirt === "straight" || leg === "straight" ? 1 : 0;
  if (has("rectangle")) n += full || volume ? 1 : 0;
  if (has("inverted-triangle")) n += full || neck === "v" ? 1 : volume ? -1 : 0;
  if (has("hourglass")) n += fit === "fitted" || skirt === "pencil" || skirt === "flared" ? 1 : 0;
  if (has("petite")) n += ["mini", "knee"].includes(long) ? 1 : ["maxi", "floor"].includes(long) ? -1 : 0;
  if (has("tall")) n += ["maxi", "floor"].includes(long) ? 1 : 0;
  return n;
}
/** What tends to work on this figure: options, at most three. */
export function tipsFor(body) {
  if (!body) return [];
  return [body.shape, ...(body.traits || []).map((x) => x.id)].map((id) => TIPS[id]).filter(Boolean).slice(0, 3);
}
