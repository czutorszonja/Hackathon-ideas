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
/** The UK size a text names: {uk, said} or null. Other systems are turned into UK. */
export function sizeIn(text) {
  const t = ` ${text} `;
  let m;
  if ((m = /\b(uk|us|usa|american|eu|eur|european|german|french|fr|italian)\s*(?:size\s*)?(\d{1,2})\b/.exec(t)) || (m = /\bsize\s*(uk|us|eu|eur|european|french|italian)\s*(\d{1,2})\b/.exec(t))) {
    const n = Number(m[2]), s = m[1];
    const uk = /^u(k)$/.test(s) ? n : /^us|^amer/.test(s) ? n + 4 : /^fr/.test(s) ? n - 28 : /^it/.test(s) ? n - 32 : /^ger/.test(s) ? n - 26 : n - 28;
    return { uk, said: `${s.toUpperCase()} ${n}` };
  }
  if ((m = /\b(\d{1,2}) (uk|us|eu)\b/.exec(t))) { const n = Number(m[1]); return { uk: m[2] === "uk" ? n : m[2] === "us" ? n + 4 : n - 28, said: `${m[2].toUpperCase()} ${n}` }; }
  // "I'm a 14", "do you have it in a 12" (but "I'm 14" is an age)
  if ((m = /\bsize \d{1,2} to (?:a )?(?:size )?(\d{1,2})\b/.exec(text))) return { uk: +m[1], said: `UK ${m[1]}` };
  if ((m = /(?:^|[,.] ?|\b(?:and|so|but|ok) )(?:i'm|i am|i wear|i take|i need|make it|(?:do you have |have you got |can i (?:have|get|see) |is )?(?:it|this|that|one|them)(?: come)? in) an? (\d{1,2})(?: now| please)*$/.exec(text)) && (Number(m[1]) <= 30 || Number(m[1]) >= 32)) {
    const n = Number(m[1]);
    return n >= 32 && n <= 60 ? { uk: n - 28, said: `EU ${n}` } : { uk: n, said: `UK ${n}` };
  }
  if ((m = /\b(?:size|a|an)\s*(\d{1,2})\b(?!\s*(?:cm|in\b|kg|%|piece|metre|year|day|week|month|of|minute|hours?\b))/.exec(t)) && (/\bsize\b/.test(t))) {
    const n = Number(m[1]);
    return n >= 32 && n <= 60 ? { uk: n - 28, said: `EU ${n}` } : { uk: n, said: `UK ${n}` };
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
  if (three && !/\d\s*(metres|m)\b/.test(text)) { set("bust", +three[1], "", true); set("waist", +three[2], "", true); set("hip", +three[3], "", true); return { values: v, converted }; }
  const NAMES = [["bust", "bust|chest|boobs"], ["waist", "waist"], ["hip", "hips?|bum"], ["upperArm", "upper arms?|biceps?|arms? width"], ["thigh", "thighs?"], ["armLength", "arm length|arms? are"], ["backLength", "back length"], ["height", "height|tall"]];
  for (const [key, names] of NAMES) {
    const girth = ["bust", "waist", "hip"].includes(key);
    const m = new RegExp(`\\b(?:${names})\\b(?:\\s*(?:is|are|was|of|at|to|to be|only|just|now|:|=|-|about|around|measures?|size))*\\s*(\\d{2,3}(?:\\.\\d+)?)\\s*(cm|in\\b|"|m\\b)?`).exec(text)
      || new RegExp(`(\\d{2,3}(?:\\.\\d+)?)\\s*(cm|in\\b|"|m\\b)?\\s*(?:(?:for|around|round|at) (?:my |the )?)?(?:${names})\\b`).exec(text);
    if (m && !(key === "height" && +m[1] < 100 && !m[2])) set(key, +m[1], m[2], girth);
  }
  const feet = /\b([4-6])\s*(?:'|ft|feet|foot)\s*(\d{1,2})?/.exec(text);
  if (feet) { v.height = Math.round((+feet[1] * 12 + +(feet[2] || 0)) * 2.54); converted = true; }
  const metres = !/\b(?:cloth|fabric|material|enough|of|got|have|need|buy|velvet|denim|cotton|silk|wool)\b/.test(text) && /\b(1\.\d{1,2})\s*m\b/.exec(text) || (/\b(tall|height)\b/.test(text) && /\b(1\.\d{1,2})\b/.exec(text));
  if (metres) v.height = Math.round(+metres[1] * 100);
  const small = !v.height && /\b(?:short|tall|petite|height|high)\b/.test(text) && /\b(1[3-9]\d|20\d) ?cm\b/.exec(text);
  if (small && !Object.keys(v).length) v.height = +small[1];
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
const GARMENT = /\b(?:tops?|skirts?|trousers|pants|dress(?:es)?|sleeves?|shorts|jeans|blouses?|shirts?|bodices?|waistcoats?|jumpsuits?|leggings|hems?|necklines?|panels?|cuffs?|something|anything|looks?|outfits?|styles?|designs?|pieces?|cut)\b/;
const ABOUT_ME = /\b(?:i'm|im|i am|i have|i've|ive|i got|i was|my|me|myself|body|bodied|figure|shaped?|build|built|physique|type)\b/;
/** ... said of themselves outright ("tell me about the Halo wide legs" is not). */
const MINE = /\b(?:i'm|im|i am|i have|i've|ive|i got|my|myself|body|bodied|figure|build|built|physique)\b/;
/** Words for a body that no garment part shares: "big bum, small waist, show me trousers", "a top for a small bust". */
const ONLY_BODY = /\b(?:bust(?:y|ed)?|boobs?|breasts?|chest(?:ed)?|hips?|hipp(?:y|ed)|bums?|butts?|booty|backside|tummy|belly|stomach|thighs)\b/;
const VERY = /\b(?:very|really|super|extremely|so|massive|huge|tiny|enormous|proper)\s*$/;
const BITS = /\b(?:slightly|a bit(?: of)?|a little(?: bit)?|kind of|quite|fairly|rather|somewhat|sort of)\s*$/;

/** The same words the way the rules below read them (understand.js tidies "bottom" into "skirt": read the visitor's own). */
const plain = (text) => String(text || "").toLowerCase().replace(/[\u2019\u2018`]/g, "'").replace(/\bbreast(?=\b)/g, "breasts").replace(/\s+/g, " ").trim();

/**
 * What a text says about a body: {uk, said, shape, traits: [{id, by}], values, converted, rest} or null.
 * `rest` is the text without it. chat: the text is a whole message, so words that could be about a garment
 * ("wide legs", "a small waist") count only where the visitor is speaking of themselves.
 */
export function bodyIn(text, { chat = false } = {}) {
  const t = plain(text);
  if (!t) return null;
  const spans = [];
  const HEIGHT = /\b(?:1\.\d{1,2} ?m?|1[3-9]\d ?(?:cm)?|[4-6] ?(?:'|ft|feet|foot) ?\d{0,2}"?)(?: tall| high)?(?=$|[\s,.;!?])/g;
  let size = sizeIn(t.replace(HEIGHT, " ")); // ("a 5'2 size 10": the 5 is a height)
  const measures = measuresIn(t);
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
      spans[0] = [m.index, m.index + m[0].length];
    }
  }
  const traits = about ? traitsIn(t, { chat, known: !!(shape || size), spans }) : [];
  if (about && !(measures && measures.values.height)) {
    const m = /\b(petite)\b(?! (?:bust|chest|waist|breasts))|\b(?:i'm|im|i am|quite|very|really|and|,|short and|figure:?) ?(?:a )?(tall|short)\b(?! (?:sleeves?|skirt|dress|legs?|arms?|trousers|top))/.exec(t);
    if (m || (!chat && /\btall\b|\bshort\b(?! (?:legs?|arms?))/.test(t))) traits.push({ id: (m ? m[1] || m[2] : /\btall\b/.test(t) ? "tall" : "short") === "tall" ? "tall" : "petite", by: 1 });
    if (m) spans.push([m.index, m.index + m[0].length]);
  }
  // "I'm a 14 with wide hips", "a 14, pear": a bare number is a size once the words are about a body
  if (!size && (shape || traits.length)) {
    const m = (chat ? /\b(?:i'm|im|i am|i wear|i take|usually|normally|about|around)(?: an?| about| around| usually| normally)* (\d{1,2})\b(?! ?(?:cm|years?|yrs?|%|kg|st\b|stone|'|ft|feet))/ : /(?:^|[\s,])(\d{1,2})\b(?! ?(?:cm|years?|yrs?|%|kg|st\b|stone|'|ft|feet|in\b|"))/).exec(t);
    const n = m ? Number(m[1]) : 0;
    if (n >= 4 && n <= 30) size = { uk: n, said: `UK ${n}` };
    else if (n >= 32 && n <= 60 && n % 2 === 0) size = { uk: n - 28, said: `EU ${n}` };
  }
  if (!shape && !traits.length && !size && !measures) return null;
  // figure words this mannequin has no setting for
  const notDrawn = [];
  if (shape || traits.length || size) {
    for (const m of t.matchAll(/\b(long(?:er)?|short(?:er)?) (legs|torso|body|arms|neck|waist)\b(?! (?:trousers|sleeves?))/g)) {
      const seg = t.slice(Math.max(t.lastIndexOf(",", m.index), t.lastIndexOf(".", m.index)) + 1, m.index);
      if (!chat || !GARMENT.test(seg)) { notDrawn.push(m[0]); spans.push([m.index, m.index + m[0].length]); }
    }
    // the size and the figures themselves are part of the description
    for (const re of [/\b(?:(?:uk|us|usa|eu|eur|dress|clothes?) )?size (?:is )?(?:an? )?(?:(?:uk|us|eu) )?(?:\d{1,2}|xx?s|s|m|l|x{1,3}l|small|medium|large)\b|\b(?:uk|us|eu)(?: size)? ?\d{1,2}\b|\b(?:i'm|im|i am|i wear|i take)(?: usually| normally| about| around)* (?:an? )?\d{1,2}\b(?! ?(?:cm|years?|'))/g,
      HEIGHT, /\b\d{1,2} (?:uk|us|eu)\b|\bpetite\b/g]) for (const m of t.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
  }
  return { uk: size ? size.uk : null, said: size ? size.said : null, shape, traits, values: measures ? measures.values : {}, converted: !!(measures && measures.converted), notDrawn, rest: shape || traits.length ? without(t, spans) : t };
}

function traitsIn(t, { chat, known, spans }) {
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
      if (chat && SHARED.has(name) && !/^(?:bum|butt|booty|backside|derriere)/.test(seg.slice(p.i, p.end))) {
        const own = seg.slice(0, from);
        if (!(MINE.test(own) || ((known || out.length) && !GARMENT.test(own))) || GARMENT.test(own.slice(Math.max(0, own.search(/\b(?:my|i'm|i am|i have|i've)\b/))))) { lastEnd = p.end; last = null; continue; }
        if (/^\s*(?:trousers|jeans|top|skirt|sleeves?|pants|shorts|dress)\b/.test(seg.slice(to))) { lastEnd = p.end; last = null; continue; }
      }
      const lead = seg.slice(0, a.i);
      const none = /^(?:no|not much|hardly|barely)/.test(a.word);
      // "no waist" is a straight one, "no bum" a flat one
      const id = none && name === "waist" ? "full-waist" : none && name === "tummy" ? "flat-tummy" : a.big ? big : small;
      if (!out.some((x) => x.id === id)) out.push({ id, by: VERY.test(lead) || /^(?:huge|massive|tiny)/.test(a.word) ? 1.5 : BITS.test(lead) ? 0.6 : 1 });
      spans.push([at + from, at + to]);
      last = a; lastEnd = p.end;
    }
    at += seg.length;
  }
  const extra = [[/\bbusty\b/, "full-bust"], [/\bflat[- ]chested\b/, "small-bust"], [/\b(?:small(?:er)?|slim(?:mer)?) (?:on top|up top)\b/, "small-bust"], [/\b(?:big(?:ger)?|larger?) (?:on top|up top)\b/, "full-bust"],
    [/\b(?:big(?:ger)?|larger?|wider?|heavier) (?:on the bottom|below|down below|at the bottom)\b/, "full-hips"], [/\bcarry (?:my |the |all my )?(?:weight|it) (?:around|round|on|in) (?:my |the )?(?:middle|tummy|belly|waist|stomach)\b|\bmum[- ]tum\b/, "round-tummy"]];
  for (const [re, id] of extra) { const m = re.exec(t); if (m && !out.some((x) => x.id === id)) { out.push({ id, by: 1 }); spans.push([m.index, m.index + m[0].length]); } }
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
 * The figure for {uk, shape, traits}: {measurements, figure}. base: the girths to start from when no size
 * is given ({bust, waist, hip, height}). measured: the visitor's own figures, which stay as they are.
 */
export function figureFor({ uk = null, shape = null, traits = [], base = null, measured = {} } = {}) {
  const row = uk != null ? rowFor(uk) : base || rowFor(10);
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
  if (!old) return { uk: now.uk ?? null, said: now.said ?? null, shape: now.shape ?? null, traits: now.traits || [] };
  const side = (id) => ({ petite: "height", tall: "height" })[id] || (PARTS.find(([, , a, b]) => a === id || b === id) || [id])[0];
  const fresh = new Set((now.traits || []).map((x) => side(x.id)));
  return {
    uk: now.uk ?? old.uk ?? null, said: now.uk != null ? now.said : old.said ?? null, shape: now.shape || old.shape || null,
    traits: [...(old.traits || []).filter((x) => !fresh.has(side(x.id))), ...(now.traits || [])],
  };
}

/** A checked copy of {uk, shape, traits} from outside (a saved page, a form), or null when it says nothing. */
export function cleanBody(x) {
  if (!x || typeof x !== "object") return null;
  const uk = Number.isFinite(x.uk) && x.uk >= UK_RANGE[0] && x.uk <= UK_RANGE[1] ? x.uk : null;
  const shape = Object.hasOwn(SHAPES, x.shape) ? x.shape : null;
  const traits = (Array.isArray(x.traits) ? x.traits : []).filter((q) => q && Object.hasOwn(TRAITS, q.id)).slice(0, 8)
    .map((q) => ({ id: q.id, by: [0.6, 1, 1.5].includes(q.by) ? q.by : 1 }));
  return uk == null && !shape && !traits.length ? null : { uk, said: uk == null ? null : typeof x.said === "string" ? x.said.slice(0, 24) : `UK ${uk}`, shape, traits };
}

/** "UK 14, pear shape, small bust": the description in a few words. */
export function sayBody(body) {
  if (!body) return "";
  return [body.uk != null ? body.said && body.said !== `UK ${body.uk}` ? `${body.said} (about UK ${body.uk})` : `UK ${body.uk}` : "", body.shape ? `${SHAPES[body.shape].label} shape` : "", ...(body.traits || []).map((x) => `${x.by > 1 ? "very " : x.by < 1 ? "slightly " : ""}${TRAITS[x.id].label}`)].filter(Boolean).join(", ");
}

const TIPS = {
  hourglass: "Pieces that follow the waist: a fitted top with a pencil or flared length, or one colour from top to hem.",
  pear: "Interest on top and ease below: a sleeve with volume or a wide neckline, over an A-line or wide leg that falls from the hip.",
  apple: "A V or scoop neck, a top that hangs clear of the waist, and a straight leg or skirt in the same colour for one long line.",
  rectangle: "Pieces that bring their own shape: a full sleeve, a flared or gathered length, or two colours that meet at the waist.",
  "inverted-triangle": "Volume below and a plain sleeve above: a flared length or wide legs, with a V or scoop neck.",
  "small-bust": "High, wide and gathered necklines all sit well on a small bust.",
  "full-bust": "A V, scoop or square neck in a smooth cloth sits well on a full bust.",
  "full-bottom": "A flared or A-line length, or a wide leg, hangs straight from a full seat.",
  "full-hips": "An A-line, a flared length or a wide leg falls clear of the hips; a pencil follows them.",
  "round-tummy": "A top that hangs from the bust, or an empire line, clears the middle.",
  petite: "Short lengths, or one colour from top to hem, keep a petite figure in proportion.",
  tall: "Full lengths and wide legs have room on a tall figure.",
};
/** What tends to work on this figure: options, at most three. */
export function tipsFor(body) {
  if (!body) return [];
  return [body.shape, ...(body.traits || []).map((x) => x.id)].map((id) => TIPS[id]).filter(Boolean).slice(0, 3);
}
