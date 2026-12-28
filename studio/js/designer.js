// designer.js: a new piece from plain words, without an AI key.
//
// The free script (fallback/script-model.mjs) has no model to draw with. It reads what a visitor asks for (the garment, its
// shape, length, neck, an occasion, their own figure) and writes the same cut the AI designers write, in the words of
// design-spec.js, from the shapes the studio can draft. website_make_design then checks it, drafts the pattern and puts it on
// the mannequin like any other design. Pure: no DOM, no state.
import { LEG_SHAPES, SLEEVE_SHAPES } from "./design-spec.js";
import { kindsIn, notHere } from "./understand.js";

const clamp = (x, a, b) => Math.min(b, Math.max(a, Math.round(x * 100) / 100));

// ---------------------------------------------------------------- the words

const NECK = [
  ["keyhole", /\bkey ?hole\b/, "a keyhole neck"], ["sweetheart", /\bsweet ?heart\b|\bheart[- ]shaped\b|\bstrapless\b/, "a sweetheart neck"],
  ["plunge", /\bplung(?:e|ing)\b|\blow[- ]cut\b|\bdeep (?:v\b|neck)/, "a plunging neck"], ["v", /\bv[- ]?(?:neck(?:line)?|shaped?)\b|\ba v\b/, "a V neck"],
  ["square", /\bsquare\b/, "a square neck"], ["boat", /\bboat\b|\bbateau\b|\bslash neck\b|\boff[- ](?:the[- ])?shoulders?\b/, "a boat neck"],
  ["funnel", /\bfunnel\b|\b(?:turtle|polo|roll) ?necks?\b/, "a funnel neck"], ["stand", /\b(?:stand(?:ing)?|mandarin|nehru|grandad) ?(?:collar|neck)\b/, "a stand collar"],
  ["high", /\bhigh[- ](?:neck(?:ed|line)?|collar)\b|\bhalter ?(?:neck)?\b/, "a high neck"], ["crew", /\bcrew\b|\bround neck\b|\bscoop\b/, "a round neck"],
];
const SLEEVE = [
  ["lantern", /\blanterns?\b|\bballoon\b|\bvoluminous\b|\b(?:big|huge|dramatic|statement|puffy)\b/], ["bishop", /\bbishop\b|\bgathered\b|\bbillow(?:y|ing)\b/],
  ["trumpet", /\btrumpets?\b|\bruffl(?:e|ed|es)\b|\bfrill(?:y|ed)?\b/], ["bell", /\bbells?\b|\bflar(?:e|ed|es|y)\b|\bflow(?:y|ing)\b|\bwide\b/],
  ["puff", /\bpuff(?:s|ed)?\b|\bjuliet\b/], ["gauntlet", /\bgauntlets?\b|\bmedieval\b/], ["straight", /\bstraight\b|\bslim\b|\bfitted\b|\btight\b|\bnarrow\b|\bplain\b|\bsimple\b/],
];
const SKIRT = [
  ["pencil", /\bpencil\b|\btight\b|\bbodycon\b|\bfitted\b|\bslim\b|\bnarrow\b/], ["godet", /\bgodets?\b|\bmermaid\b|\bfishtail\b|\btrumpet\b|\bflounc\w*\b|\bruffl\w*\b|\bfrill\w*\b/],
  ["circle", /\bcircle\b|\bcircular\b|\btwirl\w*\b|\bfull\b|\bswing(?:y|ing)?\b/], ["flared", /\bflar(?:e|ed|es|y)\b|\bflow(?:y|ing)\b|\bswish\w*\b|\bfloat(?:y|ing)\b|\bgathered\b|\bwide\b|\bpleat(?:s|ed)?\b/],
  ["a-line", /\ba[- ]?line\b/], ["straight", /\bstraight\b|\bcolumn\b|\bsimple\b|\bplain\b/],
];
const LEGS = [
  ["flared", /\bflar(?:e|ed|es)\b|\bbell[- ]?bottoms?\b|\bboot ?cuts?\b|\b(?:19)?70'?s\b/], ["balloon", /\bballoon\b|\bharem\b|\bbarrel\b|\bpuff(?:y|ed)?\b|\bcuffed\b/],
  ["tapered", /\btaper(?:ed|ing)?\b|\bslim\b|\bskinny\b|\bcigarette\b|\bnarrow\b|\btight\b|\bfitted\b/], ["wide", /\bwide\b|\bpalazzos?\b|\bloose\b|\bbaggy\b|\bflow(?:y|ing)\b|\brelaxed\b/], ["straight", /\bstraight\b|\bplain\b|\bsimple\b/],
];
const LENGTH = {
  sleeve: [["elbow", /\belbow\b|\bshort\b|\bhalf\b/], ["three-quarter", /\bthree[- ]quarters?\b|\b3\/4\b|\bbracelet\b/], ["hand", /\bextra long\b|\bover the hands?\b/], ["wrist", /\blong\b|\bwrists?\b|\bfull[- ]length\b/]],
  skirt: [["mini", /\bmini\b|\bshort\b|\babove the knee\b/], ["knee", /\bknee\b/], ["midi", /\bmidi\b|\bcalf\b|\btea[- ]length\b/], ["floor", /\bfloor\b|\bfull[- ]length\b|\bgown\b/], ["maxi", /\bmaxi\b|\blong\b|\bankle\b/]],
  legs: [["knee", /\bknee\b|\bbermudas?\b/], ["cropped", /\bcrop(?:ped)?\b|\bcalf\b|\bculottes?\b/], ["floor", /\bfloor\b|\blong\b|\bfull[- ]length\b|\bmaxi\b/], ["ankle", /\bankle\b/]],
};
const LADDER = { sleeve: ["elbow", "three-quarter", "wrist", "hand"], skirt: ["knee", "midi", "maxi", "floor"], legs: ["knee", "cropped", "ankle", "floor"] };
const VOLUME = ["pencil", "straight", "a-line", "flared", "circle"], FIT = ["bodycon", "fitted", "relaxed", "oversized"];
const find = (table, t) => (table.find(([, re]) => re.test(t)) || [null])[0];

/** What an occasion or a mood leans to: a shape for each garment, and cloths of The Remnant Room that suit it. */
const MOODS = [
  ["hippie", /\b(?:hipp(?:ie|y)s?|boho|bohemian|folk|festival|flower power|free[- ]spirited|(?:sun|earth)[- ]?godd?ess?|(?:19)?70'?s|seventies)\b/, { bodice: ["v", "square", "sweetheart"], sleeve: ["bell", "bishop", "trumpet"], skirt: ["flared", "circle", "a-line"], legs: ["flared", "wide"] }, ["viscose-challis/rust", "cotton-poplin/mustard", "viscose-challis/teal", "cotton-velvet/garnet"]],
  ["work", /\b(?:office|work|interview|meeting|business|smart|formal|tailored)\b/, { bodice: ["square", "boat", "v"], sleeve: ["straight", "gauntlet"], skirt: ["pencil", "a-line"], legs: ["tapered", "wide"] }, ["wool-crepe/ink", "cotton-poplin/navy", "wool-crepe/camel", "ponte-roma/plum"]],
  ["dark", /\b(?:goth(?:ic)?|vampires?|witch(?:y|es)?|dark|victorian|dramatic|baroque)\b/, { bodice: ["high", "sweetheart", "funnel"], sleeve: ["trumpet", "lantern", "bishop"], skirt: ["flared", "godet"], legs: ["flared", "wide"] }, ["silk-crepe-de-chine/black", "cotton-velvet/garnet", "cotton-velvet/midnight", "ponte-roma/plum"]],
  ["evening", /\b(?:party|parties|evening|night|date|club|cocktail|glam\w*|birthday|dinner|christmas|new year'?s?|prom|ball|festive)\b/, { bodice: ["plunge", "sweetheart", "boat"], sleeve: ["trumpet", "bishop", "lantern"], skirt: ["flared", "pencil", "circle", "godet"], legs: ["flared", "wide"] }, ["cotton-velvet/emerald", "cotton-velvet/garnet", "silk-crepe-de-chine/champagne", "silk-crepe-de-chine/black"]],
  ["light", /\b(?:wedding|guest|romantic|garden|summer|spring|holiday|beach|boho|picnic|weddingguest)\b/, { bodice: ["sweetheart", "square", "v"], sleeve: ["bishop", "bell", "puff"], skirt: ["flared", "circle", "a-line"], legs: ["wide", "flared"] }, ["silk-crepe-de-chine/dusty-rose", "cotton-poplin/sage", "viscose-challis/teal", "viscose-challis/blush"]],
  ["minimal", /\b(?:minimal\w*|simple|clean|modern|plain|understated|classic)\b/, { bodice: ["boat", "square", "v"], sleeve: ["straight", "bell"], skirt: ["straight", "a-line"], legs: ["wide", "straight"] }, ["wool-crepe/ink", "wool-crepe/camel", "cotton-drill/stone", "wool-crepe/pearl"]],
  ["casual", /\b(?:casual|everyday|weekend|comfy|comfortable|relaxed|day)\b/, { bodice: ["v", "square", "keyhole"], sleeve: ["puff", "bell"], skirt: ["a-line", "circle"], legs: ["wide", "tapered"] }, ["rigid-denim/indigo", "cotton-drill/khaki", "cotton-poplin/sage", "cotton-chambray/sky"]],
];
const ANY = { bodice: ["sweetheart", "square", "plunge", "keyhole", "funnel"], sleeve: ["lantern", "trumpet", "bishop", "bell", "puff"], skirt: ["flared", "a-line", "circle", "pencil", "godet"], legs: ["wide", "flared", "balloon", "tapered"] };

/** Outlines an AI designer starts from when the visitor leaves the shape open: one is dealt per design, so a studio's dresses never all end in the same hem. */
export const STARTS = Object.freeze({
  skirt: [["flared", "midi"], ["flared", "maxi"], ["circle", "midi"], ["circle", "knee"], ["a-line", "midi"], ["a-line", "maxi"], ["pencil", "midi"], ["straight", "maxi"], ["straight", "midi"], ["flared", "knee"]],
  legs: [["wide", "floor"], ["flared", "floor"], ["tapered", "ankle"], ["straight", "ankle"], ["wide", "cropped"]],
  neck: ["square", "boat", "v", "sweetheart", "plunge", "keyhole", "high", "funnel", "stand", "strapless"],
  sleeve: [null, null, ["bell", "wrist"], ["bishop", "wrist"], ["straight", "wrist"], ["trumpet", "three-quarter"], ["gauntlet", "hand"], ["lantern", "wrist"], ["straight", "elbow"]],
});
/** One of those outlines, away from what the last looks (their pieces) already had. `random`: 0 to 1, for tests. */
export function dealStart(request = "", looks = [], random = Math.random) {
  const seen = (kind, part, key) => new Set(looks.flatMap((l) => (l.pieces || []).filter((p) => p.kind === kind && p.cut && p.cut[part]).map((p) => p.cut[part][key]))), of = (v) => (Array.isArray(v) ? v[0] : v);
  const deal = (list, used) => { const free = list.filter((v) => !used.has(of(v))), from = free.length ? free : list; return from[Math.min(from.length - 1, Math.floor(random() * from.length))]; };
  const t = String(request).toLowerCase(), dress = /\b(?:dress(?:es)?|gowns?|skirts?)\b/.test(t), trousers = /\b(?:trousers|pants|jumpsuits?|legs)\b/.test(t);
  const legs = trousers && !dress ? true : dress ? false : random() < 0.35, bottom = legs ? deal(STARTS.legs, seen("trouser-leg", "leg", "silhouette")) : deal(STARTS.skirt, seen("skirt-length", "skirt", "silhouette"));
  const neck = deal(STARTS.neck, seen("bodice", "neck", "style")), sleeve = deal(STARTS.sleeve, seen("sleeve", "sleeve", "profile"));
  return { bottom: `${legs ? "leg" : "skirt"} silhouette ${bottom[0]}, length ${bottom[1]}`, neck: `neck style ${neck}`, sleeve: sleeve ? `sleeve profile ${sleeve[0]}, length ${sleeve[1]}` : "no sleeves" };
}
/** Words about the weather and the colours, on top of any mood. Warm words said of a colour are not about the weather. */
const WARM = /\b(?:winter|wintry|warm(?:er|th)?|cosy|cozy|cold|chilly|snow(?:y)?|autumn|layer(?:s|ed|ing)?)\b(?! (?:colou?rs?|tones?|shades?|palette))/;
const SUMMER = /\b(?:summer|summery|spring|hot weather|holiday)\b/;
const COLOURFUL = /\b(?:coll?ou?rfull?|multi-?colou?r(?:ed)?|rainbow|lots of colou?rs?|bright colou?rs?|vibrant)\b/;
/** Cloths from 230 g/m² up, for winter, and two colours that go together (top, then skirt or trousers). */
const WARM_CLOTHS = ["cotton-velvet/garnet", "wool-crepe/camel", "cotton-velvet/emerald", "ponte-roma/plum", "ponte-roma/espresso", "cotton-velvet/midnight"];
const WARM_PAIRS = [["ember-twill/ember", "cotton-velvet/garnet"], ["ponte-roma/plum", "ember-twill/ember"], ["ponte-roma/tangerine", "cotton-velvet/emerald"], ["ponte-roma/cherry", "ember-twill/ember"]];
const LIGHT_PAIRS = [["cotton-poplin/mustard", "viscose-challis/rust"], ["viscose-challis/rust", "viscose-challis/teal"], ["viscose-challis/teal", "cotton-poplin/mustard"], ["ponte-roma/hot-pink", "ponte-roma/tangerine"]];
const CLOTHS = ["wool-crepe/camel", "cotton-velvet/emerald", "viscose-challis/rust", "wool-crepe/ink", "cotton-poplin/navy", "silk-crepe-de-chine/dusty-rose"];

// ---------------------------------------------------------------- what is asked

const VERB = /(?:^|\b(?:you|please|to|and|let's|let me|help me|will|would|then|now|so|ok|okay|hi|hello|hey|just|yes)[ ,]+)(?:design|draw|invent|sketch|create|dream up|come up with|make up)\b(?: (?:me|us|up))*(?: (.+))?$/;
const NEW = /(?:^|\b(?:you|please|to|and|i want|i'd like|i would like|get me|give me)[ ,]+)(?:make|sew|cut|do)?(?: me| us)? ?(?:an? |some |my own )?(?:brand[- ]new|new|one[- ]off|custom|unique|original|bespoke|own) ((?:design|.*\b(?:tops?|bodices?|blouses?|sleeves|skirts?|trousers|dress(?:es)?|jumpsuits?)\b).*)$/;
const FRESH = /\b(?:make|create|sew|cut|invent|give|show)(?: me| us)? (?:something|anything)(?: \w+)? (?:new|unique|original|different|special|one[- ]off|of my own|nobody (?:else )?has|just for me)\b/; // "make me something new"
const WHOLE = /\b(?:outfit|look|set|ensemble)\b/, ONE = /\b(?:dress(?:es)?|gown|jumpsuit|playsuit)\b/;
const VAGUE = /^(?:(?:something|anything|one|it|a design|an? (?:new |nice |own )?(?:piece|garment|item|design)|clothes|some clothes)\b|$)/;

/** "Design me bell sleeves in teal", "create a dress for a party": {do: "create", text, kinds, one}, or null. */
export function designAsk(t) {
  if (/^(?:who|what|how|why|when|where|which|do|does|did|is|are|was|were|has|have)\b/.test(t) || /\b(?:patterns?|cut(?:ting)? list|account|labels?|marketplace|collective|makers?|designers?|photos?|logo|website)\b/.test(t)) return null;
  const m = VERB.exec(t) || (/\b(?:show|find|see|browse|search|any)\b/.test(t) ? null : NEW.exec(t));
  if (!m) return FRESH.test(t) && !kindsIn(t).some((k) => k !== "all") ? { do: "create", text: t, kinds: [], one: false } : null;
  const thing = (m[1] || "").replace(/\bfor me\b/g, " ").replace(/ +/g, " ").trim();
  if (notHere(thing)) return null;
  const kinds = kindsIn(thing).filter((k) => k !== "all");
  const one = ONE.exec(thing);
  if (one && !kinds.some((k) => ["skirt", "legs"].includes(k))) kinds.push(/^(?:jump|play)suit$/.test(one[0]) ? "legs" : "skirt");
  if (one && !kinds.includes("bodice")) kinds.unshift("bodice");
  if (!kinds.length && WHOLE.test(thing)) return { do: "create", text: thing, kinds: ["bodice", "lower"], one: false };
  if (!kinds.length) return VAGUE.test(thing) || MOODS.some(([, re]) => re.test(thing)) ? { do: "create", text: thing, kinds: [], one: false } : null;
  return { do: "create", text: thing, kinds: [...new Set(kinds)], one: Boolean(one), ...(one ? { as: one[0].replace(/es$/, "").replace("gown", "dress") } : {}) };
}

const TASTE = /\b(?:i (?:really |just |mostly |usually |also )*(?:like|love|want|need|prefer|wear|adore)|i'd (?:really )?(?:like|love)|i'm (?:after|into|looking for)|looking for|something|clothes|my style|makes? me (?:feel|look)|feel(?:ing)? like)\b/;
const ZIPS_OFF = /\b(?:detach\w*|unzip\w*|zip(?:s|ped)? off|take off|remov(?:e|able)) (?:the |its |my )?(?:length|sleeves?|skirt|legs|bottom|layers?)\b/;
/**
 * What somebody likes, in their own words: "I like colourful hippie clothes, but it is winter, so warm or layered". That is
 * a wish for a look, so the studio designs one: {do: "create", text, kinds, wish: true}, or null. `sized` is true where the
 * same message gives a size or a figure: then one word about style is enough.
 */
export function wishAsk(t, sized = false) {
  if (!TASTE.test(t) || /^(?:who|what|how|why|when|where|which|do|does|did|is|are|can|could|will|would|show|find|browse|search|add|put|make|change|remove)\b/.test(t) || /\b(?:show me|find me|marketplace|patterns?|how much|photos?|pictures?)\b/.test(t)) return null;
  const mood = MOODS.some(([, re]) => re.test(t)), colourful = COLOURFUL.test(t);
  const said = [mood, colourful, WARM.test(t) || SUMMER.test(t), /\b(?:makes? me (?:feel|look)|feel(?:ing)? like)\b/.test(t), ZIPS_OFF.test(t)].filter(Boolean).length;
  if (!(mood || colourful) || said < (sized ? 1 : 3)) return null;
  const words = t.replace(new RegExp(ZIPS_OFF.source, "g"), " "), kinds = kindsIn(words).filter((k) => k !== "all"), one = ONE.exec(words);
  if (notHere(words) && !kinds.length && !one) return null;
  if (one) return { do: "create", wish: true, text: t, kinds: [...new Set(["bodice", ...(WARM.test(t) || kinds.includes("sleeve") ? ["sleeve"] : []), /^(?:jump|play)suit$/.test(one[0]) ? "legs" : "skirt"])], one: true, as: one[0].replace(/es$/, "").replace("gown", "dress") };
  const lower = kinds.includes("legs") ? "legs" : "skirt";
  return { do: "create", wish: true, text: t, kinds: kinds.length ? [...new Set(kinds)] : ["bodice", "sleeve", lower], one: false };
}

/** "Another one", after a design. */
export const anotherAsk = (t) => /^(?:(?:ok|no|yes|please|and|now|show me|give me|make me|make|try|do|draw|design|i want|can i (?:see|have)),? )*(?:another(?: one| version| design| idea| go)?|a different(?: one| version| design)?|something (?:else|different)|one more|again|next|different)(?: please)?$/.test(t);

const CHANGE = /\b(?:longer|shorter|crop(?:ped)?|wider|fuller|bigger|puffier|looser|roomier|slimmer|narrower|tighter|smaller|closer|more (?:volume|flare|fullness|flared|fitted|dramatic|fitting)|less (?:volume|full|flare|flared|wide|dramatic|puffy)|(?:with|add|give (?:it|them)|and|without|no|remove|lose) (?:an? |the )?(?:slits?|cuffs?|crease))\b/;
/** A change to a piece designed here: "longer", "make the neck square", "bell sleeves instead". kinds: what has been designed. */
export function changeAsk(t, kinds) {
  if (!kinds.length || /^(?:who|what|how|why|when|where|which|do|does|did|is|are|show|find)\b/.test(t) || t.split(" ").length > 12) return null;
  const named = kindsIn(t).filter((k) => k !== "all"), on = named.filter((k) => kinds.includes(k));
  // "add bell sleeves": a sleeveless top designed here gets a shoulder that sleeves zip to
  if (kinds.includes("bodice") && named.length === 1 && named[0] === "sleeve" && !on.length && !/\b(?:no|not|without|remove|take|off|lose|sleeveless)\b/.test(t)) return { do: "create", change: t, kinds: ["bodice"], arms: true };
  if (named.length && !on.length) return null;
  const about = on.length ? on : kinds;
  const neck = kinds.includes("bodice") && (/\bneck(?:line)?\b/.test(t) || find(NECK, t)) && find(NECK, t);
  const reshaped = /\b(?:make|change|turn|instead|rather|more|but)\b/.test(t) && about.some((k) => find({ sleeve: SLEEVE, skirt: SKIRT, legs: LEGS }[k] || [], t) || find(LENGTH[k] || [], t));
  // said of a whole dress, "longer" is its skirt; a change of a named piece is that piece's
  const first = on.length ? about : ["skirt", "legs", "sleeve", "bodice"].filter((k) => about.includes(k));
  return neck || CHANGE.test(t) || reshaped ? { do: "create", change: t, kinds: neck && !on.length ? ["bodice"] : first, ...(on.length ? {} : { one: true }) } : null;
}

// ---------------------------------------------------------------- the cut

/** The words that belong to each garment of a sentence: up to its own noun, and what follows the last one. */
export function own(text, kind) {
  const NOUN = { sleeve: /\bsleeves?\b/, bodice: /\b(?:tops?|bodices?|blouses?|shirts?|waistcoats?|corsets?|camisoles?)\b/, skirt: /\b(?:skirts?|panels?)\b/, legs: /\b(?:trousers|legs?|shorts|jeans|culottes|flares)\b/ };
  // "a long dress with bell sleeves": the dress stands for its skirt, a jumpsuit for its legs
  if (!NOUN.skirt.test(text)) NOUN.skirt = /\bdress(?:es)?\b/;
  if (!NOUN.legs.test(text)) NOUN.legs = /\b(?:jump|play)suits?\b/;
  const at = Object.entries(NOUN).map(([k, re]) => { const m = re.exec(text); return m && { k, from: m.index, to: m.index + m[0].length }; }).filter(Boolean).sort((a, b) => a.from - b.from);
  const i = at.findIndex((x) => x.k === kind);
  if (i < 0) return at.length ? text.slice(at.at(-1).to) : text;
  return text.slice(i ? at[i - 1].to : 0, i === at.length - 1 ? undefined : at[i].to);
}
const SAYS = {
  lantern: "full round the elbow, gathered into a deep cuff", bishop: "slim at the top, full at the wrist, gathered into a cuff", trumpet: "close to the elbow, then a trumpet flare", bell: "narrow at the top, opening out to the hem",
  puff: "rounded and full, gathered into a band", gauntlet: "close to the arm, with a small flare over the hand", straight: "slim and straight",
};
const TO = { knee: "to the knee", midi: "to the calf", maxi: "to the ankle", floor: "to the floor", ankle: "to the ankle", cropped: "to the calf", mini: "to mid-thigh", elbow: "to the elbow", "three-quarter": "to just below the elbow", wrist: "to the wrist", hand: "over the hand" };
const SHAPE = {
  pencil: (l) => `close over the hip ${l}, with a slit at the back to walk in`, straight: (l) => `straight from the hip ${l}`, "a-line": (l) => `an even A-line from the waist ${l}`, flared: (l) => `smooth over the hip, then soft folds ${l}`, circle: (l) => `smooth over the hip, then a full swing of fabric ${l}`, godet: (l) => `close over the hip, then flared panels ${l}`,
  "legs-wide": (l) => `smooth at the hip and wide ${l}`, "legs-flared": (l) => `close to the knee, then flared ${l}`, "legs-balloon": (l) => `rounded through the leg, gathered into a cuff ${l}`, "legs-tapered": (l) => `narrowing ${l}, with a pressed crease`, "legs-straight": (l) => `straight ${l}`,
};
const base = (kind, cut = {}) => ({ kind, cut: { hemLip: true, ...cut } }); // the base is a garment of its own: its hem laps over the zip

function sleeveCut(profile, length) {
  const cuffed = { lantern: 6, bishop: 5, puff: 4 }[profile];
  return { sleeve: { profile, length, folds: cuffed ? "gathered" : profile === "bell" ? "flared" : "smooth", ...(cuffed ? { cuff: { type: "band", lenCm: length === "elbow" ? 4 : cuffed } } : {}) } };
}
function skirtCut(silhouette, length, slit) {
  const cut = { skirt: { length, silhouette, ...(silhouette === "godet" ? { godets: { count: 6, widthCm: 26, depthCm: length === "knee" ? 18 : 30 } } : {}) } };
  if (slit && silhouette !== "pencil") cut.slits = [{ at: "cf", heightCm: { knee: 14, midi: 30, maxi: 45, floor: 48 }[length] }];
  return cut;
}
const legCut = (silhouette, length, crease) => ({ leg: { length, silhouette, ...(crease ? { crease: true } : {}), ...(silhouette === "balloon" ? { cuff: "band" } : {}) } });
const topCut = (neck, { fit = "fitted", length = "waist", bare = false, cap = false } = {}) => ({ neck: { style: neck }, shoulder: { style: cap ? "cap" : bare ? "none" : "set" }, body: { fit, length, ...(length === "waist" ? { waistLap: true } : {}) } });

const other = (said, turn, list) => (said ? list[(turn - 1) % list.length] : null);

/** Which way a figure leans, by the traits it was described with (body-types.js). */
const lean = (kind, list, traits) => {
  const hips = traits.some((x) => /hip|pear|thigh/.test(x)), bust = traits.includes("full-bust"), middle = traits.some((x) => /tummy|middle|apple|waist/.test(x));
  const no = kind === "skirt" && (hips || middle) ? ["pencil", "straight", "godet"] : kind === "legs" && hips ? ["tapered", "balloon", "straight"] : kind === "bodice" && bust ? ["funnel", "high", "keyhole", "sweetheart"] : [];
  const left = list.filter((x) => !no.includes(x));
  return left.length ? { list: left, led: left.length < list.length && (kind === "bodice" ? "" : "falls clear of the hips") } : { list, led: "" };
};

/**
 * The design for some words: {pieces, says: [{kind, name, line, plural}], cloths, mood}. `turn` gives another one for the
 * same words, `traits` is the visitor's figure, `with` the kinds that stay on.
 */
export function draft(text, { kinds, turn = 0, traits = [], stay = [] } = {}) {
  const t = String(text || ""), mood = MOODS.find(([, re]) => re.test(t)), likes = mood ? mood[2] : ANY, pieces = [], says = [], warm = WARM.test(t);
  const pick = (kind, said, k = 0) => { const got = lean(kind, likes[kind], traits); return said ? { v: said, led: "" } : { v: got.list[(turn + k) % got.list.length], led: got.led }; };
  let want = kinds.length ? kinds : [["skirt"], ["sleeve"], ["legs"], ["bodice"]][turn % 4];
  if (want.includes("lower")) want = want.map((k) => (k === "lower" ? (turn % 2 ? "legs" : "skirt") : k));
  const armed = want.includes("sleeve") || stay.includes("sleeve");
  for (const kind of ["bodice", "sleeve", "skirt", "legs"].filter((k) => want.includes(k))) {
    const w = want.length > 1 ? own(t, kind) : t;
    if (kind === "bodice") {
      const neck = pick(kind, find(NECK, t)), fit = /\bover ?sized\b/.test(w) ? "oversized" : /\b(?:loose|relaxed|baggy|comfy|comfortable)\b/.test(w) || traits.includes("full-middle") ? "relaxed" : /\b(?:tight|bodycon|figure[- ]hugging)\b/.test(w) ? "bodycon" : "fitted";
      const length = /\bcrop(?:ped)?\b/.test(w) ? "crop" : "waist", cap = !armed && /\bcap sleeves?\b/.test(t), bare = !armed && (/\b(?:sleeveless|strappy|straps?|no sleeves|without sleeves|strapless|halter)\b/.test(t) || ["sweetheart", "plunge"].includes(neck.v));
      pieces.push({ kind: "bodice", cut: topCut(neck.v, { fit, length, bare, cap }) });
      says.push({ kind, name: "top", line: `${NECK.find(([id]) => id === neck.v)[2]}, ${fit === "fitted" ? "fitted to the waist" : fit === "bodycon" ? "close to the body" : "cut loose"}${length === "crop" ? " and cropped" : ""}` });
    } else if (kind === "sleeve") {
      if (!want.includes("bodice") && !stay.includes("bodice")) pieces.push({ kind: "bodice", cut: topCut("crew") });
      const p = pick(kind, find(SLEEVE, w)), length = find(LENGTH.sleeve, w) || (warm && !turn && "wrist") || other(turn && find(SLEEVE, w), turn, ["elbow", "wrist", "three-quarter"]) || { trumpet: "three-quarter", puff: "elbow" }[p.v] || "wrist";
      pieces.push({ kind: "sleeve", cut: sleeveCut(p.v, length), drape: p.v === "puff" ? "crisp" : "fluid" });
      says.push({ kind, name: `${p.v} sleeves`, line: `${SAYS[p.v]}, ${TO[length]}`, plural: true });
    } else if (kind === "skirt") {
      const p = pick(kind, find(SKIRT, w)), length = find(LENGTH.skirt, w) || other(turn && find(SKIRT, w), turn, ["maxi", "knee", "midi"]) || (warm && "maxi") || (["work", "casual"].includes(mood && mood[0]) ? "knee" : "midi"), slit = /\bslits?\b|\bsplit\b/.test(t);
      pieces.push(base("skirt-base"));
      if (length !== "mini") pieces.push({ kind: "skirt-length", cut: skirtCut(p.v, length, slit), drape: ["pencil", "straight", "a-line"].includes(p.v) ? "medium" : "fluid" });
      says.push({ kind, name: length === "mini" ? "mini skirt" : `${p.v === "godet" ? "panelled" : p.v === "a-line" ? "A-line" : p.v} skirt`, line: length === "mini" ? "close over the hip, to mid-thigh" : `${SHAPE[p.v](TO[length])}${slit && p.v !== "pencil" ? ", with a slit at the front" : ""}`, led: p.led });
    } else {
      const short = /\b(?:shorts|playsuit)\b/.test(w) && !/\btrousers\b|\blegs?\b/.test(w), p = pick(kind, find(LEGS, w)), length = find(LENGTH.legs, w) || other(turn && find(LEGS, w), turn, ["cropped", "knee", "ankle"]) || (["tapered", "balloon", "straight"].includes(p.v) ? "ankle" : "floor");
      pieces.push(base("shorts-base"));
      if (!short) pieces.push({ kind: "trouser-leg", cut: legCut(p.v, length, p.v === "tapered" || (mood && mood[0] === "work") || /\bcreases?d?\b|\btailored\b/.test(t)), drape: p.v === "tapered" ? "medium" : p.v === "balloon" ? "crisp" : "fluid" });
      says.push({ kind, name: short ? "shorts" : `${p.v} trousers`, line: short ? "a high waist, to mid-thigh" : SHAPE[`legs-${p.v}`](TO[length]), led: short ? "" : p.led, plural: true });
    }
  }
  const usual = mood ? mood[3] : CLOTHS, cloths = warm ? [...new Set([...usual.filter((k) => WARM_CLOTHS.includes(k)), ...WARM_CLOTHS])] : usual, from = turn % cloths.length;
  const pairs = warm ? WARM_PAIRS : LIGHT_PAIRS;
  const notes = NEAREST.filter(([re, line]) => re.test(t) && (/pockets/.test(line) || want.includes(/folds/.test(line) ? "skirt" : "bodice"))).map(([, line]) => line);
  return { pieces, says, want, notes, mood: mood ? mood[0] : null, warm, summer: warm && (SUMMER.test(t) || ZIPS_OFF.test(t)), pair: COLOURFUL.test(t) ? pairs[turn % pairs.length] : null, cloths: [...cloths.slice(from), ...cloths.slice(0, from)] };
}

/** Said where the words ask for a cut the studio has no pattern for: the nearest one is drawn. */
const NEAREST = [
  [/\bstrapless\b/, "I have no strapless pattern, so this sweetheart neck is sleeveless with shoulders."], [/\boff[- ](?:the[- ])?shoulders?\b/, "I have no off-the-shoulder pattern, so this is a wide boat neck."],
  [/\bhalter ?(?:neck)?\b/, "I have no halter pattern, so this is a high neck with bare arms."], [/\bpleat(?:s|ed)?\b/, "The studio has no pattern for a pleated length yet, so the fullness here is in soft folds."],
  [/\bpockets?\b/, "The studio’s patterns have no pockets yet."],
];

/** The same piece with a change: the new cut and what it did, or null when the words change nothing here. */
export function recut(text, kind, cut = {}) {
  const t = String(text), longer = /\blonger\b/.test(t), shorter = /\bshorter\b/.test(t), way = /\b(?:wider|fuller|bigger|puffier|looser|roomier|more (?:volume|flare|fullness|flared|dramatic))\b/.test(t) ? 1 : /\b(?:slimmer|narrower|tighter|smaller|closer|more fitt(?:ed|ing)|less (?:volume|full|flare|flared|wide|dramatic|puffy))\b/.test(t) ? -1 : 0;
  const no = /\b(?:without|no|remove|lose)\b/.test(t), c = JSON.parse(JSON.stringify(cut)), did = [];
  const climb = (list, now) => { const i = list.indexOf(now), to = list[i + (longer ? 1 : -1)]; return to || null; };
  if (kind === "bodice") {
    const neck = find(NECK, t);
    if (neck && neck !== (c.neck || {}).style) { c.neck = { style: neck }; did.push(NECK.find(([id]) => id === neck)[2]); }
    const body = c.body || {}, i = FIT.indexOf(body.fit || "fitted");
    if (way && FIT[i + way]) { c.body = { ...body, fit: FIT[i + way] }; did.push(way > 0 ? "a looser fit" : "a closer fit"); }
    if ((shorter || /\bcrop(?:ped)?\b/.test(t)) && body.length !== "crop") { c.body = { ...c.body, length: "crop" }; delete c.body.waistLap; did.push("a cropped hem"); }
    if (longer && body.length === "crop") { c.body = { ...c.body, length: "waist", waistLap: true }; did.push("a hem at the waist"); }
  } else if (kind === "sleeve") {
    const s = c.sleeve || {}, profile = find(SLEEVE, t.replace(/\bbig(?:ger)?\b/g, " ")), length = longer || shorter ? climb(LADDER.sleeve, s.length || "wrist") : find(LENGTH.sleeve, t);
    if (profile && profile !== s.profile) { c.sleeve = sleeveCut(profile, s.length || "wrist").sleeve; did.push(SAYS[profile]); }
    if (length && length !== s.length) { c.sleeve = { ...c.sleeve, length, ...(c.sleeve.cuff && c.sleeve.cuff.type === "band" ? { cuff: { type: "band", lenCm: length === "elbow" ? 4 : 5 } } : {}) }; did.push(TO[length]); }
    if (way) {
      const now = { ...(SLEEVE_SHAPES[s.profile] || SLEEVE_SHAPES.straight), ...(s.shape || {}) }, k = way > 0 ? 1.22 : 0.84, held = c.sleeve.cuff && c.sleeve.cuff.type === "band";
      c.sleeve = { ...c.sleeve, shape: { elbow: clamp(now.elbow * k, 0.62, 2.1), wrist: clamp(now.wrist * k, 0.6, 2.1), hem: held ? now.hem : clamp(now.hem * k, 0.6, 2.3) } }; did.push(way > 0 ? "more volume" : "less volume");
    }
    if (/\bcuffs?\b/.test(t)) { c.sleeve = { ...c.sleeve, cuff: no ? { type: "none" } : { type: "band", lenCm: 5 } }; did.push(no ? "no cuff" : "a 5 cm cuff"); }
  } else if (kind === "skirt") {
    const s = c.skirt || {}, silhouette = way ? VOLUME[Math.max(0, VOLUME.indexOf(s.silhouette || "a-line")) + way] : find(SKIRT, t), length = longer || shorter ? climb(LADDER.skirt, s.length || "midi") : find(LENGTH.skirt, t);
    const next = { silhouette: silhouette || s.silhouette || "a-line", length: length && length !== "mini" ? length : s.length || "midi" };
    if (next.silhouette !== s.silhouette || next.length !== s.length) {
      const slits = c.slits; Object.assign(c, skirtCut(next.silhouette, next.length, false)); if (!slits || next.silhouette === "pencil") delete c.slits; else c.slits = slits;
      if (next.silhouette !== "godet") delete c.skirt.godets;
      did.push(SHAPE[next.silhouette](TO[next.length]));
    }
    if (/\bslits?\b|\bsplit\b/.test(t)) { if (no) delete c.slits; else c.slits = [{ at: "cf", heightCm: { knee: 14, midi: 30, maxi: 45, floor: 48 }[next.length] }]; did.push(no ? "no slit" : "a slit at the front"); }
  } else if (kind === "legs") {
    const s = c.leg || {}, silhouette = find(LEGS, t), length = longer || shorter ? climb(LADDER.legs, s.length || "ankle") : find(LENGTH.legs, t);
    if (silhouette && silhouette !== s.silhouette) { c.leg = legCut(silhouette, s.length || "ankle", s.crease).leg; did.push(SHAPE[`legs-${silhouette}`](TO[c.leg.length])); }
    if (length && length !== s.length) { c.leg = { ...c.leg, length }; did.push(TO[length]); }
    if (way) { const now = { ...(LEG_SHAPES[s.silhouette] || LEG_SHAPES.straight), ...(s.shape || {}) }, k = way > 0 ? 1.18 : 0.86; c.leg = { ...c.leg, shape: { knee: clamp(now.knee * k, 0.55, 1.9), hem: clamp(now.hem * k, 0.55, 2.2) } }; did.push(way > 0 ? "a wider leg" : "a slimmer leg"); }
    if (/\bcreases?\b/.test(t)) { c.leg = { ...c.leg, crease: !no }; did.push(no ? "no crease" : "a pressed crease"); }
  }
  return did.length ? { cut: c, did } : null;
}
