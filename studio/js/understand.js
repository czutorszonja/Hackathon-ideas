// understand.js: reads a visitor's everyday words without an AI. Pure functions, no DOM.
//
//   tidy(text)               lower case, one spelling, common typos mended
//   understand(text, talk)   what the words ask for: a list of steps {do, ...}, in order
//   talkSoFar(messages)      what earlier turns were about, for "in black", "shorter", "show me more"
//   colourIn, fabricIn, pickCloth   any common colour or fabric name, to a cloth the shop lists
//   sizeIn, measuresIn       UK, US, EU and letter sizes; figures in cm or inches
//
// It matches words; it does not understand a sentence as an AI does. When nothing matches it
// says so ({do: "unknown"}), and a request for something SZUGAR does not make is told apart
// ({do: "none"}) so the answer can be a plain "there are no baby clothes here".
import { mentionsMaker, peopleIn, seamstressAsk } from "./seamstress-words.js";
import { MOODS, NEAR, NOISE, PHRASES, SYNONYMS } from "./themes.js";
import { pieces, namedDesign } from "./collective-data.js";
import { artworkAsk } from "./decor-words.js";
import { clothsIn, cloth, everyFabric, fabrics, requestedColour } from "./swatches.js";
import { requestedPalette, paletteFor, NAMED_COLOURS, coloursOf } from "./stylist.js";
import { bodyIn, measuresIn, sayBody, sizeIn, sizeNow, TRAITS } from "./body-types.js";
import { typedKey } from "./key-shape.js";
import { anotherAsk, changeAsk, designAsk, wishAsk } from "./designer.js";

// ---------------------------------------------------------------- words

const COUNT = { six: 6, eight: 8, ten: 10, twelve: 12, fourteen: 14, fifteen: 15, sixteen: 16, eighteen: 18, twenty: 20, "twenty-two": 22, "twenty-four": 24, "twenty-five": 25, thirty: 30, forty: 40, fifty: 50 };
const SPELL = [
  [/\b(?:1|one) met(?:re|er)s? (?:and )?(\d{2}|fifty|sixty|seventy|eighty)(?:[ -](one|two|three|four|five|six|seven|eight|nine))?\b(?! of\b)/g, (m, n, one) => `1.${({ fifty: 50, sixty: 60, seventy: 70, eighty: 80 }[n] || +n) + (one ? "one two three four five six seven eight nine".split(" ").indexOf(one) + 1 : 0)} m tall`], [/\b(four|five|six) (?:foot|feet)(?: (one|two|three|four|five|six|seven|eight|nine|ten|eleven))?\b/g, (m, a, b) => `${{ four: 4, five: 5, six: 6 }[a]} foot ${b ? "one two three four five six seven eight nine ten eleven".split(" ").indexOf(b) + 1 : 0}`],
  [/\bs(?:m?th|omethin)\b/g, "something"], [/\bidk\b/g, "i don't know"], [/\bt(?:m+rw?|omm?or+ow)\b/g, "tomorrow"], [/\blbd\b/g, "little black dress"], [/\bcuz\b|\bcos\b/g, "because"], [/\bya\b/g, "you"],
  [/[’‘`]/g, "'"], [/[“”]/g, "\""], [/\bcolor/g, "colour"], [/\bgray\b/g, "grey"], [/\bcolourful?ness\b/g, "colour"],
  [/\bpants\b|\bslacks\b|\btrouser\b|\bpant\b/g, "trousers"], [/\b(sweat|track)trousers\b/g, "joggers"], [/\bgown(s?)\b|\bfrock(s?)\b/g, "dress"],
  [/\bt ?-?shirts?\b|\btees?\b/g, "top"], [/\bvests?\b|\bgilets?\b/g, "waistcoat"], [/\bminiskirts?\b/g, "mini skirt"], [/\bmidiskirts?\b/g, "midi skirt"],
  [/\bplay ?suits?\b|\bromper\b/g, "playsuit"], [/\b(?:phone|mobile) pockets?\b|\bpockets? for (?:my |a )?(?:phone|mobile)\b/g, "pockets"], [/\bjump ?suits?\b|\bcat ?suits?\b|\b(?:all[- ]in[- ]one|one[- ]piece)s?\b(?! (?:colou?r|cloth|fabric)\b)|\bboiler ?suits?\b/g, "jumpsuit"], [/\b(?:turtle|polo|roll)[ -]?necks?\b(?: tops?)?(?! (?:jumper|sweater|bodice))/g, "high neck top"], [/\bwhats\b/g, "what's"], [/\bdont\b/g, "don't"], [/\bim\b/g, "i'm"],
  [/\b(that|cant|wont|dont|isnt|didnt|doesnt|wasnt|arent|wouldnt)s?\b(?<=\b(?:thats|cant|wont|dont|isnt|didnt|doesnt|wasnt|arent|wouldnt))/g, (w) => w.replace(/(s|t)$/, "'$1")], [/\bits (?=(?:so |too |really |very |a bit |not )*(?:ugly|cute|nice|perfect|great|lovely|gorgeous|good|pretty|awful|horrible|bright|dark|short|long)\b)/g, "it's "],
  [/\bplz\b|\bpls\b/g, "please"], [/\bu\b/g, "you"], [/\bwanna\b/g, "want to"], [/\bgimme\b/g, "give me"], [/\bcentimet(?:re|er)s?\b|\bcms\b/g, "cm"], [/\binch(?:e?s)?\b/g, "in"], [/\bhigher neck(?:line)?s?\b|\bneck(?:line)? be higher\b/g, "high neck"],
  [/(?:£\s*)?(\d+(?:\.\d+)?)\s*(?:quid|squid|gbp|pounds?(?: sterling)?|euros?|eur|€|dollars?|usd|bucks)\b/g, "£$1"], [/[$€]\s*(?=\d)/g, "£"], [/\bbottoms?\b(?! of)/g, "skirt"], [/\bsleeve\b/g, "sleeves"], [/\bhosen\b/g, "trousers"],
];

// Words worth mending a typo to: garment words, colours, fabrics, themes, makers and designs.
const CORE = ("sleeves sleeveless trousers skirt skirts shorts waistcoat bodice blouse dress jumpsuit playsuit midi mini maxi knee elbow bell wide straight flared pencil "
  + "bermudas culottes palazzo cargos jeans flares panel panels reverse remove attach undo colour colours fabric fabrics velvet denim cotton silk wool viscose jersey nylon linen leather "
  + "pattern patterns leftovers offcuts measurements bust waist height marketplace collection designer designers longer shorter wider tighter looser wedding party office evening "
  + "gothic baroque romantic victorian medieval costume fantasy fairytale princess vintage summer winter spring autumn lookbook cheaper everything outfit please "
  + "yellow orange purple turquoise burgundy lavender emerald black white brown green cream beige maroon").split(" ");
const known = new Set([...CORE, ...NOISE, ...SYNONYMS.flat(), ...Object.keys(NEAR), ...Object.values(MOODS).join(" ").split(" "),
  ...pieces.flatMap((p) => `${p.name} ${p.maker} ${p.tags} ${p.style}`.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/)),
  ...fabrics.flatMap((f) => `${f.name} ${f.label}`.toLowerCase().split(/[^a-z]+/))]);
// Real words a letter or two away from a garment word: never "mended".
const REAL = new Set(("short shirt skirts shirts shorter sport sports place plain print point party paint pair part parts black blank block back pack bank bell belt best rest test text next bill ball tall small shall well tell help held wide wise wife side size sizes wild mild mind kind find fine line lines lime time times "
  + "world would could should there these those their where which while white write quite quiet right light night sight might eight weight height heights waist waste taste paste haste east least lease please place peace piece pieces price prize pride prices brown crown grown green greed screen queen cream dream steam stream team bring brings spring string strong wrong "
  + "wear bear dear near hear year years fear gear tear pear swear sweat sweet sheet street sleep sleeps steep steel wool pool tool school cool fool roof room rooms broom bloom blood flood floor door moon soon noon spoon stock stick stack stuck track truck trick thick think thing things thank thanks than then them they "
  + "store story stone shone phone alone along among belong long lone love glove gloves above move remove improve prove cover over never ever every everyone lever fever clever cleaner clear clean leaner mean means meant scent cent cents event evening evenings morning opening options option action section station nation "
  + "cutting cotton button buttons bottom mutton outer other others mother father brother bother rather leather weather feather heather whether together ship shop shops chop shoe shoes shot shoot shout about scout doubt mouth south youth north month months mount count country county court short coat coats boat boats goat float boots boot foot feet meet meets street "
  + "pocket pockets jacket jackets packet racket rocket ticket basket casket market marks makes maker makers making taking baking working looking cooking booking talking walking wearing hearing nearing washing wishing fishing fitting sitting setting getting letting cuffs stuff staff hoodie hood good wood food mood "
  + "designed designing "
  + "delivery deliver delivered model models modern order orders border older colder holder shoulder shoulders bolder folder change changed charge chance dance dances glance france french bench branch lunch bunch punch match matches watch patch catch batch hatch scratch stitch switch swish finish polish english spanish hungarian german italian "
  + "again against begin began being bring brown body bodies study busy early nearly really pearly daily dairy diary fairy hairy scary carry marry merry berry cherry very vary "
  + "allow below follow hollow yellow fellow mellow pillow willow window shadow show shows shown grown thrown known blown flown "
  + "women woman men man human roman omen child children adult adults teen teens seven eleven twelve twenty hello hallo sorry worry hurry "
  + "poppy happy puppy copy sleeping cloth clothes clothing closet closer close closed chose those whose nose rose roses hose dose lose loose goose choose choice voice noise "
  + "saving waving having giving living moving lining linings mining dining shining during string caring sharing "
  + "winner dinner thinner inner sinner summer hammer number member remember september december november october "
  + "tie ties die lie pie pies tights tight fight sights rights lights lighter fighter writer waiter water later paper papers proper copper pepper supper upper super zipper slipper slippers hats cats rats bags rags tags legs eggs dogs logs jogs socks rocks locks clocks blocks box boxes fox six mix fix tax wax relax "
  + "anything nothing something everything someone anyone everyone everywhere somewhere maybe actually probably usually finally totally basically instead inside outside beside besides behind between before after afterwards during until unless since because "
  + "bright brighter dark darker pale paler light warm warmer cold colder soft softer hard harder heavy heavier bigger smaller larger taller longer shorter wider narrower slimmer tighter looser simple simpler fancy fancier formal casual special different similar same another").split(" "));

function near(a, b) { // edit distance with swaps, stops at 2
  if (Math.abs(a.length - b.length) > 2) return 3;
  let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    for (let j = 1; j <= b.length; j++) {
      now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1);
    }
    two = one; one = now;
  }
  return one[b.length];
}
const mended = new Map();
const SHORT_COLOURS = ["sage", "navy", "rust", "lime", "pink", "blue", "grey", "gold", "plum", "teal", "cyan", "mint", "jade", "ruby", "wine"], letters = (w) => [...w].sort().join("");
function mend(word) {
  // "saeg", "bule": a short colour with its letters in another order
  if (word.length === 4 && !known.has(word) && !REAL.has(word)) return SHORT_COLOURS.find((w) => w[0] === word[0] && letters(w) === letters(word)) || word;
  if (word.length < 5 || known.has(word) || REAL.has(word) || known.has(word.replace(/(es|s|ed|ing|ish|y|er|est)$/, "")) || REAL.has(word.replace(/(es|s|ed|ing|ly|er|est)$/, ""))) return word;
  if (mended.has(word)) return mended.get(word);
  const reach = word.length >= 8 ? 2 : 1;
  let best = [], score = reach + 1;
  for (const w of CORE) {
    if (w[0] !== word[0] || w.length < 5) continue;
    const d = near(word, w);
    if (d < score) { score = d; best = [w]; } else if (d === score) best.push(w);
  }
  const out = best.length && score <= reach ? best[0] : word;
  if (mended.size < 500) mended.set(word, out);
  return out;
}
/** Lower case, one spelling for each garment word, and likely typos mended ("trowsers"). */
// How people type to a friend.
const SHORT = [[/ \+ /g, " and "], [/\b(do|does|did) not\b/g, "$1n't"], [/\bthe (?:fabric|cloth) shop\b/g, "the remnant room"], [/\bcart\b/g, "basket"], [/\bb-?day\b/g, "birthday"], [/\bill (?=take|have|try|go|wear)/g, "i'll "], [/\b(?:wat|wot|wht|whut)\b/g, "what"], [/\bhw\b/g, "how"], [/\bu\b(?!\s*k\b)/g, "you"], [/\bur\b/g, "your"], [/\br\b(?= (?:you|these|they|there)\b)/g, "are"], [/\bdis\b/g, "this"], [/\bdat\b/g, "that"], [/\bda\b(?= [a-z]{3,})/g, "the"],
  [/([a-z]) n (?=[a-z])/g, "$1 and "], [/(?<!['’]|\b(?:size|uk|us|eu|page|number|no|in|an?|or|and|to|under|over|foot|feet|ft) )\b4 (?=(?:a|the|my|me|[a-z]{3,})\b)(?!(?:cm|metres?)\b|[a-z]+s\b)/g, "for "], [/\b2 (?=(?:wear|see|go|try|buy|make)\b)/g, "to "], [/\b(?:abt|bout)\b/g, "about"], [/\b(?:w\/|wiv)(?= ?[a-z])|\bw(?= [a-z])/g, "with "], [/\b(?:tn|2nite|tonite)\b/g, "tonight"], [/\b(?:tmrw|tmr|2moro)\b/g, "tomorrow"],
  [/\b(?:clothez|clothin)\b/g, "clothes"], [/\b(?:drees|dres|drss)\b/g, "dress"], [/^(?:yo|gurl|girl|girlie|babe|bestie|queen|sis|dude|mate|guys|dear|sir|madam)[, ]+(?=\S+ \S)/, ""], [/\bbut make it (?!in\b)([a-z]+)$/, "but $1"],
  [/\b(a|my|the|this|cute|good|nice|new) fit(?= (?:for|to wear)\b|$)/, "$1 outfit"], [/\brock ?(?:n|and|&|'n'?)? ?roll\b/g, "biker party"]];

export function tidy(text) {
  let t = String(text || "").toLowerCase().normalize("NFC").slice(0, 600).replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, " ")
    .replace(/(\d)(?: ?½| 1\/2\b| and a half\b)/g, "$1.5");
  // "size fourteen", "under twenty pounds"
  t = t.replace(/\b(size|uk|under|below|over|between|and|about|around|than|spend|to)( a)? (ten|twelve|fourteen|fifteen|sixteen|eighteen|twenty|twenty[- ]two|twenty[- ]four|twenty[- ]five|thirty|forty|fifty|six|eight)\b(?! (?:years?|days?|pieces?|of))/g, (_, a, b, n) => `${a}${b || ""} ${COUNT[n.replace(/ /g, "-")]}`)
    .replace(/\b(ten|fifteen|twenty|twenty[- ]five|thirty|forty|fifty)(?= (?:quid|pounds?|euros?|dollars?)\b)/g, (n) => COUNT[n.replace(/ /g, "-")]);
  t = t.replace(/[’‘`]/g, "'");
  for (const [re, to] of SHORT) t = t.replace(re, to);
  t = t.replace(/[a-z]+(?:'[a-z]+)?/g, mend);
  for (const [re, to] of SPELL) t = t.replace(re, to);
  t = t.replace(/\b(hot|light|dark|pale|bright|deep|baby|sky|navy|royal|electric|powder|ice|rose|dusty|blush|burnt|olive|mint|forest|bottle|lime|neon|lemon|cherry|blood|wine|signal|mustard|off(?=-white))-(?=[a-z])/g, "$1 ");
  return t.replace(/[!?]+/g, " ").replace(/\s+/g, " ").replace(/^[\s,.]+|[\s,.]+$/g, "").trim();
}

// ---------------------------------------------------------------- colours and fabrics

const HEX = NAMED_COLOURS;
const NAMED = Object.keys(HEX).sort((a, b) => b.length - a.length);
const lab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0514 * b), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * b), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * b);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
};
const gap = (a, b) => Math.hypot(a[0] - b[0], 2.2 * (a[1] - b[1]), 2.2 * (a[2] - b[2])); // hue counts for more than depth
const OUTER = fabrics.filter((f) => f.fabric !== "cupro-lining");

/** How far a cloth is from a named colour: 0 is the same. */
export const farFrom = (colour, key) => gap(lab(cloth(key).hex), lab(colour.hex || clothsIn(colour.name)[0].hex));
/** The cloth nearest a colour, among `among` (in stock, not the lining). */
export function nearestCloth(hex, among = OUTER, skip = null) {
  const want = lab(hex);
  return among.filter((f) => f.stock && f.key !== skip).map((f) => [gap(want, lab(f.hex)), f]).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
}
/** The colours a text names, in order: [{name, hex?}]. hex is set when no cloth has that name. */
export function coloursIn(text) {
  let t = ` ${String(text).toLowerCase().replace(/[^a-z#0-9]+/g, " ").trim()} `.replace(/ (\d{1,2}|half a|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen) stone (?!skirt|top|sleeves|trousers|shorts)/g, " $1 ").replace(/ ((?:weigh|lose|lost|gain|gained)(?: \w+)?) stone /g, " $1 ");
  // "rose" and "poppy" name designs, and "stone wash" is a finish
  t = t.replace(/ (remnant room|light wash) /g, (m) => (m.includes("light") ? " light-wash " : " "));
  const found = [];
  const take = (name, extra) => { const at = t.indexOf(` ${name} `); if (at < 0) return false; found.push({ name, at, ...extra }); t = `${t.slice(0, at + 1)}${"_".repeat(name.length)}${t.slice(at + 1 + name.length)}`; return true; };
  const hash = /#([0-9a-f]{6})\b/.exec(String(text).toLowerCase());
  if (hash) found.push({ name: hash[0], at: 0, hex: hash[0] });
  if (t.includes(" light-wash ")) take("light-wash", { name: "light wash" });
  for (const name of NAMED) if (name.includes(" ")) while (take(name, { hex: HEX[name] }));
  for (let own = requestedColour(t.replace(/_/g, " ")); own; own = requestedColour(t.replace(/_/g, " "))) if (!take(own, {})) break;
  for (const name of NAMED) if (!name.includes(" ")) while (take(name, { hex: HEX[name] }));
  found.sort((a, b) => a.at - b.at);
  // "lemon yellow" is one colour: the first word names it
  const one = [];
  for (const { at, ...c } of found) {
    const last = one.at(-1);
    if (last && last.end + 1 === at) { if (last.name === "neon") { last.name = c.name; delete last.hex; if (c.hex) last.hex = c.hex; } last.end = at + c.name.length; last.words += ` ${c.name}`; } else one.push({ ...c, words: c.name, end: at + c.name.length });
  }
  return one.map(({ end, ...c }) => (c.words === c.name ? { name: c.name, ...(c.hex ? { hex: c.hex } : {}) } : c));
}

// a fabric that comes embroidered or printed (catalog.js pattern): "embroidered silk", "the printed viscose", "a floral fabric".
// Only when the words say it is the fabric: "add embroidery" is sewn on (decor-words.js).
const FABRIC_WORDS = [
  [/\bembroidered (?:\w+ )?(?:silk|satin)\b|\bsilk (?:\w+ )?(?:that (?:is|comes) |already )*embroidered\b/, ["embroidered-silk"]], [/\bembroidered (?:\w+ )?(?:wool(?: crepe)?|crepe)\b/, ["embroidered-crepe"]], [/\bembroidered (?:\w+ )?(?:fabrics?|cloths?|materials?)\b|\bfabrics? (?:\w+ )?(?:that (?:is|are|comes?) |already )+embroidered\b/, ["embroidered-crepe", "embroidered-silk"]],
  [/\b(?:printed|patterned) (?:\w+ )?(?:viscose|fabrics?|cloths?|materials?|cottons?|silk)\b|\bfabrics? (?:\w+ )?(?:that (?:is|are|comes?) |already )+(?:printed|patterned)\b/, ["printed-viscose"]],
  [/\b(velvet|velour)\b/, ["cotton-velvet"]], [/\b(stretch(y)? denim)\b/, ["stretch-denim"]], [/\b(denim|jean)\b/, ["rigid-denim", "stretch-denim"]],
  [/\bchambray\b/, ["cotton-chambray"]], [/\b(drill|canvas|chino)\b/, ["cotton-drill"]], [/\btwill\b/, ["ember-twill", "cotton-drill"]], [/\bsateen\b/, ["caramel-cotton"]], [/\bpoplin\b/, ["cotton-poplin"]], [/\bcotton\b/, ["cotton-poplin", "cotton-drill", "cotton-chambray"]],
  [/\b(silk|silky|crepe de chine)\b/, ["silk-crepe-de-chine"]], [/\b(wool|woollen|woolen|crepe)\b/, ["wool-crepe", "oxblood-crepe"]], [/\b(viscose|rayon|challis)\b/, ["viscose-challis"]],
  [/\b(ponte|jersey|stretchy|stretch|knit|knitted)\b/, ["ponte-roma"]], [/\b(nylon|ripstop|waterproof)\b/, ["nylon-ripstop"]], [/\b(cupro|lining)\b/, ["cupro-lining"]],
  // not in the shop: the nearest it has
  [/\bsatin\b/, ["silk-crepe-de-chine"], "satin"], [/\blinen\b/, ["cotton-chambray", "cotton-poplin"], "linen"], [/\b(chiffon|organza|tulle|mesh|sheer|see[- ]through|transparent)\b/, ["silk-crepe-de-chine", "viscose-challis"], ""], [/\b(fake fur|faux fur|fur|plush)\b/, ["cotton-velvet"], ""], [/\b(corduroy|suede)\b/, ["cotton-velvet"], ""],
  [/\b(tweed|cashmere|fleece|flannel)\b/, ["wool-crepe"], ""], [/\b(leather|latex|pvc|vinyl)\b/, ["nylon-ripstop"], ""], [/\b(lycra|spandex|polyester|modal)\b/, ["ponte-roma"], ""], [/\bbamboo\b/, ["viscose-challis"], "bamboo"],
];
/** The fabric a text names: {ids, missing?}. missing is the word when the shop has none of it. */
export function fabricIn(text) {
  for (const [re, ids, none] of FABRIC_WORDS) {
    const m = re.exec(text);
    if (m) return { ids, word: m[0], ...(none !== undefined ? { missing: none || m[0] } : {}) };
  }
  return null;
}
const USUAL = { denim: "rigid-denim/indigo", jean: "rigid-denim/indigo" };
const sayList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
/**
 * The cloth for a colour and/or a fabric on a piece now in `now` (a key).
 *
 * :return: {key, note} or null. note says when it is the closest and not the thing itself.
 */
const SUITS = { bodice: ["cotton-poplin", "silk-crepe-de-chine", "ponte-roma", "viscose-challis", "wool-crepe", "cotton-chambray"], low: ["wool-crepe", "ponte-roma", "cotton-drill", "ember-twill", "viscose-challis", "oxblood-crepe", "cotton-velvet"] };
export function pickCloth(colour, fabric, now = null, base = null, kind = null) {
  const wornIn = cloth(now);
  // an embroidered or printed fabric is worn when its name is said, never picked for its colour alone
  const among = fabric ? everyFabric.filter((f) => fabric.ids.includes(f.fabric)) : OUTER;
  const order = SUITS[kind === "bodice" || kind === "sleeve" ? "bodice" : "low"];
  const place = (f) => { const i = order.indexOf(f.fabric); return i < 0 ? 20 + (f.fabric === "nylon-ripstop" ? 5 : 0) : i; };
  // the shop's first cloth of a colour name is the truest one; among equals, the one that suits the garment
  const alias = colour && !colour.hex ? clothsIn(colour.name) : [];
  const shades = [...new Set(alias.map((f) => f.colour))];
  const named = [...alias].sort((a, b) => (a.fabric === "nylon-ripstop") - (b.fabric === "nylon-ripstop") || shades.indexOf(a.colour) - shades.indexOf(b.colour) || place(a) - place(b));
  const like = colour ? colour.hex || (named[0] || {}).hex : wornIn && wornIn.hex;
  const same = named.filter((f) => among.includes(f) && f.stock);
  let pick = same.find((f) => wornIn && f.fabric === wornIn.fabric) || same.find((f) => f.key === base) || same[0];
  let close = false;
  if (!pick) pick = named.find((f) => among.includes(f)); // listed, none left: on request
  // "sage satin": the shop has no satin in any colour, so the colour decides
  if (!pick && fabric && fabric.missing) pick = named.find((f) => f.stock && OUTER.includes(f));
  if (!pick && fabric && !colour) pick = USUAL[fabric.word] ? cloth(USUAL[fabric.word]) : wornIn && among.find((f) => f.stock && f.label === wornIn.label);
  const others = fabric && !colour && !fabric.missing && everyFabric.filter((f) => f.stock && f.fabric === fabric.ids[0]);
  if (!pick && like) { pick = nearestCloth(like, among, fabric && !colour ? null : undefined); close = Boolean(colour); }
  if (!pick) pick = among.find((f) => f.stock) || among[0];
  if (!pick) return null;
  const notes = [];
  if (fabric && fabric.missing) notes.push(`The Remnant Room has no ${fabric.missing}; ${pick.name.toLowerCase()} is the closest.`);
  else if (others && others.length > 1 && !(wornIn && pick.label === wornIn.label)) notes.push(`${fabric.word[0].toUpperCase()}${fabric.word.slice(1)} comes in ${sayList(others.map((f) => f.label.toLowerCase()))}.`);
  else if (close && !fabric && alias.length && alias.every((f) => f.fabric === "cupro-lining")) notes.push(`${colour.name[0].toUpperCase()}${colour.name.slice(1)} comes only as a lining; ${pick.label.toLowerCase()} is the closest fabric.`);
  else if (close && colour && pick.label.toLowerCase() !== colour.name && !(like && pick.hex && gap(lab(like), lab(pick.hex)) < 0.07)) notes.push(fabric && named.length ? `That fabric doesn’t come in ${colour.name}; ${pick.label.toLowerCase()} is the closest.` : `There is no ${colour.name} fabric here; ${pick.label.toLowerCase()} is the closest.`);
  return { key: pick.key, note: notes.join(" ") };
}
/** One step darker or lighter: the nearest listed cloth of the same hue. */
export function shade(key, dir) {
  const f = cloth(key);
  if (!f) return null;
  const [l, a, b] = lab(f.hex);
  const want = [dir === "darker" ? l - 0.17 : l + 0.17, a, b];
  // darker emerald is not black: a colour keeps its hue, and a neutral stays neutral
  const strong = Math.hypot(a, b) > 0.035;
  const kin = (x) => { const [, p, q] = lab(x.hex); const c = Math.hypot(p, q); return strong ? c > 0.02 && Math.abs(((Math.atan2(q, p) - Math.atan2(b, a)) * 180 / Math.PI + 540) % 360 - 180) < 35 : c < 0.06; };
  // a garment cloth stays a garment cloth: the technical ripstop is a step only from ripstop
  const list = OUTER.filter((x) => x.stock && x.key !== key && kin(x) && (x.fabric !== "nylon-ripstop" || f.fabric === "nylon-ripstop") && (dir === "darker" ? lab(x.hex)[0] < l - 0.04 : lab(x.hex)[0] > l + 0.04));
  return list.map((x) => [gap(want, lab(x.hex)) + (x.fabric === f.fabric ? 0 : 0.03), x]).sort((p, q) => p[0] - q[0])[0]?.[1]?.key || null;
}

// ---------------------------------------------------------------- what the visitor rules out

const NOT = /\b(?:any (?:other )?colour (?:but|except|other than)|(?:isn't|aren't|is not|are not|not be|shouldn't be|don't use|do not use)|anything (?:but|except)|everything (?:but|except)|(?:nothing|not) (?:in|with)|nothing(?: too)?|too much|(?:that's|it's) a lot of|get rid of|remove|lose|no(?: more)?|not(?: really)?(?: too| a fan of| keen on| into| fond of| a|)|without(?: any)?|never|avoid(?:ing)?|except(?: for)?|other than|apart from|rather not(?: wear)?|(?:(?:i|she|he|they) )?(?:really |absolutely |just )?(?:hates?|dislikes?|loathes?|detests?)|can(?:'t|not) (?:stand|wear|do|bear)|allergic to|(?:sick|tired|bored) of|fed up (?:of|with)|(?:don't|do not|never) (?:make|turn|colour|dye|put|use|give|do) (?:it|them|me|this|that|her|everything|the \w+)(?: in)?|(?:don't|do not|doesn't) (?:really )?(?:do|like|want|love|wear|fancy|suit))\s+(?=[a-z])/g;
const TONES = [["dark", /\b(?:dark|gloomy|sombre)\b/], ["bright", /\b(?:bright|loud|neon|garish|vivid|flashy|bold)\b/], ["light", /\b(?:pastels?|pale)\b/]];
/**
 * The colours, fabrics and depths a sentence rules out: "anything but black", "no velvet",
 * "I hate pink".
 *
 * :return: {colours, fabrics, tones, words, rest} or null. rest is the sentence without that part.
 */
export function avoidIn(text) {
  for (const m of String(text).matchAll(NOT)) {
    const after = text.slice(m.index + m[0].length);
    let part = after.split(/\s+(?:but|please|just|though|because|cause|as|make|give|show|find|try|i|i'm|i've|i'd|it|it's|something|anything|with|for|on|instead|thanks?|thank|and (?:not|no))\b|[.;:]|,(?!\s*(?:or|and|nor)?\s*[\w-]+(?:\s*(?:,|and|or|nor)\b|$))/)[0];
    // "not black, navy": the comma starts what is wanted
    if (/^not\b/.test(m[0]) && part.includes(",") && !/\b(?:or|nor|and)\b/.test(part)) part = part.split(",")[0];
    const colours = coloursIn(part).filter((c) => c.name !== "neon");
    const words = part.split(/[^a-z-]+/).filter(Boolean);
    const cloths = [...new Map(words.map((w) => (w === "jeans" ? { ...fabricIn("denim"), word: "jeans" } : fabricIn(w))).filter(Boolean).map((f) => [f.word, f])).values()].filter((f) => !(f.word === "crepe" && /\bwool\b/.test(part)));
    const tones = TONES.filter(([, re]) => re.test(part.replace(/\b(?:dark|bright|pale|neon) (?=[a-z])/g, (w) => (coloursIn(part).length ? "" : w)))).map(([k]) => k);
    if (!colours.length && !cloths.length && !tones.length) continue;
    let left = part;
    for (const c of colours) left = left.replace(c.words || c.name, " ");
    for (const f of cloths) left = left.replace(f.word, " ");
    left = left.replace(/\b(?:dark|bright|pale|loud|neon|pastels?|vivid|flashy|bold|garish|gloomy|sombre)\b/g, " ");
    const more = left.split(/[^a-z']+/).filter((w) => w && !/^(?:any|anything|a|an|the|this|these|in|to|wear|wearing|made|of|from|too|much|more|colou?rs?|colou?red|my|like|that|is|are|or|and|nor|either|so|all|fabrics?|cloths?|material|stuff|things?|clothes|ones?|at|on|me|obviously|really|maybe|definitely|please|thanks|ideally|preferably|actually|though|then|just|again)$/.test(w));
    const kind = kindsIn(more.join(" ")).filter((k) => k !== "all")[0] || null;
    // "no lace or velvet": the lace stays in the search as a style to leave out
    const styles = /\b(?:or|nor)\b/.test(part) && more.every((w) => tagWords.has(w)) ? more : [];
    if (more.length > 1 || (more.length && !kind && !styles.length) || /\bone\b/.test(left)) continue;
    // "remove the pink sleeves" takes the sleeves off
    if (kind && /remove|lose|get rid/.test(m[0])) continue;
    // "I don't like the pink skirt" asks for another skirt
    if (kind && /\b(?:like|love|hate|dislike)/.test(m[0]) && /\b(?:the|this|that|my)\b/.test(left)) continue;
    const rest = `${text.slice(0, m.index)} ${after.slice(part.length)}`.replace(/(?:^|[\s,.;]+)(?:but|and|so|just|please|with|in|i want|i'd like|though|instead)?[\s,.;]*$/, "").replace(/^[\s,.;]*(?:but |and |so |just |please )*/, "").replace(/\s+,/g, ",").replace(/\s+/g, " ").trim() + styles.map((w) => ` no ${w}`).join("");
    return { colours, fabrics: cloths.flatMap((f) => (f.missing ? [] : f.ids)), tones, kind, words: [...colours.map((c) => c.words || c.name), ...cloths.map((f) => f.word), ...tones.map((k) => ({ dark: "dark colours", bright: "bright colours", light: "pale colours" })[k])], rest };
  }
  return null;
}
// "nothing tight", "not too fussy", "that isn't boring": the opposite is what to look for
const FLIP = [
  [/short(?! sleeves?)|mini(?! sleeves?)|skimpy/, "longer"],
  [/tight|clingy|figure[- ]hugging|restrictive|skinny|skin ?tight|close[- ]fitting|bodycon/, "relaxed"], [/baggy|loose|shapeless|oversized|frumpy/, "fitted"],
  [/boring|plain|basic|dull|bland|ordinary|safe/, "statement"], [/expensive|pricey|costly/, "cheap"], [/formal|fancy|dressy|posh|stuffy|corporate/, "casual"], [/casual|sloppy|scruffy/, "elegant"],
  [/low[- ]cut|plunging|low neck(?:line)?s?/, "high neck"], [/frilly|frills?|ruffles?|ruffled|fussy|bows?|lace|lacy|girly|cutesy|over the top|ott|crazy|weird|mad|dramatic|busy|sparkly|glittery|shiny|sequins/, "minimal"],
  [/old[- ]fashioned|mumsy|dated/, "modern"], [/heavy|thick|sweaty/, "summer"],
];
function flipped(t) {
  for (const [adj, to] of FLIP) {
    const re = new RegExp(`(?:\\b(something|anything|a \\w+|\\w+s) )?(?:\\b(?:that|which) )?(?:\\b(?:is|are) )?\\b(?:nothing|not|no|isn't|aren't|without|never|avoid|don't want(?: anything| it)?|don't like|less)\\b(?: (?:anything|it|to be|being|looking|too|so|such|a|an|any|very|really|overly|that's|all|much))* (?:${adj.source})(?:(?: or| and|,) \\w+)?(?: (?:stuff|clothes|things|colours?))?(?=$|[ ,.])`);
    const m = re.exec(t);
    if (m) return `${t.slice(0, m.index).replace(/,? but $/, " ")} ${m[1] || (/[a-z]/.test(t.slice(0, m.index)) ? "" : "something")} ${to} ${t.slice(m.index + m[0].length)}`.replace(/\s+/g, " ").replace(/ ,/g, ",").replace(/, *$/, "").trim();
  }
  return t;
}
/** Colours by mood: a cloth for the top and sleeves, and one for the rest. */
export const TONED = {
  warm: ["cotton-poplin/mustard", "ember-twill/ember"], cool: ["cotton-chambray/sky", "ponte-roma/navy"], earthy: ["viscose-challis/rust", "ponte-roma/espresso"], autumn: ["viscose-challis/rust", "cotton-drill/khaki"],
  pastel: ["viscose-challis/blush", "cotton-chambray/sky"], jewel: ["cotton-velvet/emerald", "cotton-velvet/garnet"], spring: ["cotton-poplin/sage", "ponte-roma/vanilla"], summer: ["cotton-poplin/white", "ponte-roma/lemon"], winter: ["silk-crepe-de-chine/ivory", "cotton-velvet/midnight"],
};
const TONE = /\b(warm|cool|cold|earthy|earth|autumn(?:al)?|fall|pastels?|jewel|gem|spring|summer|winter)(?:[- ](?:colou?r(?:s|ed|ful)?|tones?|toned|shades?|hues|palette))|\b(pastels)\b/;
const ELSE = { bodice: ["sleeve", "base"], sleeve: ["bodice", "base"], skirt: ["upper"], legs: ["upper"] };

/** Whether a cloth (a key) is one of those ruled out. */
export function ruledOut(key, avoid) {
  const f = cloth(key);
  if (!f || !avoid) return false;
  const [l, a, b] = lab(f.hex);
  return avoid.fabrics.includes(f.fabric) || avoid.colours.some((c) => (c.hex ? gap(lab(c.hex), [l, a, b]) < 0.09 : [...clothsIn(c.name), ...(c.name === "white" ? clothsIn("cream") : [])].some((x) => x.colour === f.colour)))
    || avoid.tones.some((k) => (k === "dark" ? l < 0.42 : k === "bright" ? Math.hypot(a, b) > 0.13 : l > 0.8 && Math.hypot(a, b) > 0.015));
}
/** The cloth to use in place of one that is ruled out: near it, and not ruled out. */
export function inPlaceOf(key, avoid, kind = null) {
  const f = cloth(key);
  if (!f || !ruledOut(key, avoid)) return key;
  const strong = (x) => { const [, a, b] = lab(x.hex); return Math.hypot(a, b) > 0.05; };
  const order = SUITS[kind === "bodice" || kind === "sleeve" ? "bodice" : "low"];
  const list = OUTER.filter((x) => x.stock && x.fabric !== "nylon-ripstop" && !ruledOut(x.key, avoid));
  const colourGone = avoid.colours.length || avoid.tones.length;
  // a colour ruled out gives a neutral in the same cloth; black or white ruled out gives a colour; a fabric ruled out keeps the colour
  const score = (x) => gap(lab(f.hex), lab(x.hex)) + (x.fabric === f.fabric ? 0 : 0.12 + 0.014 * (order.indexOf(x.fabric) + 1 || 12)) + (colourGone && strong(x) === strong(f) && !avoid.fabrics.includes(f.fabric) ? 0.4 : 0);
  return list.map((x) => [score(x), x]).sort((p, q) => p[0] - q[0])[0]?.[1]?.key || key;
}

// ---------------------------------------------------------------- sizes

export { sizeIn, measuresIn };

// ---------------------------------------------------------------- garments

const KIND = {
  sleeve: "sleeves", bodice: "tops?|bodices?|blouses?|shirts?|waistcoats?|corsets?|camisoles?", skirt: "skirts?|mini|midi|minis|midis|panels?", legs: "trousers|legs?|shorts|bermudas|jeans|culottes|cargos|palazzos?|flares|leggings",
  all: "everything|whole (?:look|outfit|thing)|entire (?:look|outfit)|outfit|look|all of it|both|all",
};
const ONE = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [k, new RegExp(`\\b(?:${v})\\b`)]));
/** The kinds of garment a text names, in order. */
export function kindsIn(t) {
  return Object.entries(ONE).map(([k, re]) => [t.search(re), k]).filter(([i]) => i >= 0).sort((a, b) => a[0] - b[0]).map(([, k]) => k);
}
/** The capsule piece a text names by its shape: a uid, or null. */
export function capsulePiece(t) {
  if (ONE.sleeve.test(t)) {
    if (/\b(mini|cap|short|tiny)\b/.test(t)) return "fit-mini-sleeves";
    if (/\b(elbow|half|mid|middle)\b/.test(t)) return "n-elbow";
    if (/\b(bell|three[- ]quarter|3\/4|wide|flared|flowy|flowing)\b/.test(t)) return "n-bell";
    if (/\b(long|full|wrist|normal|straight|plain|proper)\b/.test(t)) return "n-sleeves";
    return null;
  }
  if (/\b(wide|loose|baggy)\b/.test(t) && ONE.legs.test(t) && !/\b(shorts|jeans)\b/.test(t)) return "n-wide";
  if (/\bbermudas?\b|\b(long|knee)[- ]?(length )?(shorts|legs)\b|\bknee legs\b/.test(t)) return "n-bermuda";
  if (/\bshorts\b/.test(t)) return "n-shorts";
  if (/\btrousers\b|\bleggings\b|\b(slim|skinny|ankle|straight|cigarette|tapered)\b.*\blegs?\b|\blegs? (length|on)\b/.test(t)) return "n-trouser";
  if (/\blong skirt\b|\bmidi\b|\ba-?line\b|\bmid[- ]calf\b|\btea length\b/.test(t)) return "n-midi";
  if (/\bpencil\b|\bknee[- ]?(length)?\b/.test(t) && !/\bknee (pads?|high)\b/.test(t)) return "n-knee";
  if (/\bmini\b|\bshort skirt\b/.test(t)) return "n-mini";
  if (/\bwaistcoat\b/.test(t)) return "n-waistcoat";
  if (/\b(crew|plain|basic|original|tilt|level)\b.*\b(top|bodice)\b/.test(t)) return "n-tee";
  return null;
}

// ---------------------------------------------------------------- what SZUGAR does not make

const NOT_HERE = [
  ["children", /\b(bab(y|ies)|newborns?|infants?|toddlers?|kids?|child(ren)?('?s)?|teen(ager)?s?|girls'? (clothes|wear|dress(es)?)|boys'? (clothes|wear)|for (a |my |the )?(little |small |young |baby )?(girls?|boys?)|for my (little |young |\w+ year old )?(son|daughter|niece|nephew|grandson|granddaughter|grandchild(ren)?)(?!'s|s\b|[- ]in[- ]law|.*\b(?:she|he)(?:'s| is) (?:1[6-9]|[2-9]\d)\b)|(1[0-5]|[0-9]|one|two|three|four|five|six|seven|eight|nine|ten)[ -]?(years?|yrs?|months?)[ -]?olds?)\b/],
  ["pets", /\b(dogs?|cats?|pupp(y|ies)|kittens?|pets?|horses?(?! ?(?:riding|rac(?:es?|ing)|shows?))|teddy|dolls?)\b/],
  ["maternity", /\b(maternity|pregnan(t|cy)|nursing|breast ?feeding)\b/],
  ["men", /\b(men'?s?|mens ?wear|male|males|guys?|(?<!\blook [a-z ]+ )for (him|(?:my |a |her )?(husband|boyfriend(?! jeans)|brother|dad|father|grandad))(?!'s| and)|gentlem[ae]n'?s?|my (?:husband|boyfriend)(?:'s)? (?:needs?|wants?(?! me)|would like(?! me)|clothes|shirts?|trousers|size))\b/],
  ["small", /\b(hand ?bags?|(tote|shoulder|shopping|hand|evening|clutch) bags?|bags?|totes?|purses?|clutch|belts?|scar(f|ves)|head ?bands?|scrunchies?|bow ?ties?|pocket squares?|hair (bow|band|tie)s?|accessor(y|ies))\b/],
  ["shoes", /\b(shoes?|trainers|sneakers|heels|boots?|sandals|slippers|loafers|stilettos|footwear)\b/],
  ["outerwear", /\b(coats?|rain ?coats?|parkas?|trench(es)?|anoraks?|puffer|blazers?|capes?|cloaks?|ponchos?)\b/],
  ["notions", /^(?!.*\b(?:with|on|at)\b).*\b(?:sell|buy|need|have|get|find|stock|looking for|want)\b.*\b(?:zips|zippers|buttons|thread|snaps|poppers|elastic|needles?|scissors)\b/],
  ["dungarees", /\b(dungarees?|overalls?|salopettes|pinafores?)\b/],
  ["knitwear", /\b(jumpers?|sweaters?|pullovers?|cardigans?|hoodies?|sweat ?shirts?|knit ?wear|joggers|tracksuits?|onesies?)\b/],
  ["underwear", /\b(underwear|bras?|bralettes?|knickers|lingerie|boxers|briefs|thongs?|socks?|tights|stockings?|swim ?(suits?|wear)|bikinis?|bathing suits?|trunks|pyjamas?|pajamas?|night(ie|dress|wear)s?|dressing robes?|bath ?robes?|robes?)\b/],
  ["hats", /\b(hats?|beanies?|berets?|caps|baseball cap|gloves?|mittens?|veils?|umbrellas?|ties|necktie)\b/],
  ["jewellery", /\b(jewell?e?ry|necklaces?|earrings?|bracelets?|brooch(es)?|rings|watch(es)?|sunglasses|glasses|perfume|make ?up|lipstick)\b/],
  ["home", /\b(curtains?|cushions?|bedding|bed ?sheets?|furniture|sofas?|rugs?|blankets?|towels?|table ?cloths?)\b/],
  ["other", /\b(gift ?cards?|vouchers?|discount codes?|coupons?|tickets?|phones?|laptops?|cars?|food|pizza|flowers for)\b/],
];
/** What the words ask for that is not made here: {what: group, word} or null. */
export function notHere(text) {
  // "baby blue", "boyfriend jeans" and a design's own name are not requests for one
  let t = ` ${text} `.replace(/\brobe\b(?=.*\b(?:marriage|wedding|party|evening|soir|bal)\b)/, "dress").replace(/\bbaby (blue|pink|doll)\b/g, " ").replace(/\bcap sleeves\b/g, " sleeves ").replace(/\bbaby (?:shower|bump)\b/g, " ").replace(/\bi(?:'ve| have)? (?:just |recently )?(?:have|had|got) (?:an? |my )?(?:new |little |\w+ (?:day|week|month|year)s?[ -]old )?(?:baby|newborn|toddler)\b/g, " ").replace(/\b(high|low|platform)[- ]heels?\b/g, " heels ");
  for (const p of pieces) t = t.replace(` ${p.name.toLowerCase()} `, " ");
  for (const [what, re] of NOT_HERE) {
    const m = re.exec(t);
    if (m) return { what, word: what === "notions" ? /\b(?:zips|zippers|buttons|thread|snaps|poppers|elastic|needles?|scissors)\b/.exec(m[0])[0] : m[0].trim() };
  }
  return null;
}

// ---------------------------------------------------------------- designs and themes

const flat = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
const GARMENTS = { sleeve: "sleeves|puffs", bodice: "top|bodice|blouse|waistcoat|corset|shirt", "skirt-base": "skirt|maxi|mini|dress|panel", "shorts-base": "trousers|legs|shorts|jeans|culottes|cargos|flares|palazzos" };
const spot = (m, design) => m && { design, at: m.index + m[1].length, end: m.index + m[1].length + m[2].length };
const literal = (s) => s.replace(/[^a-z0-9 ]/g, ".");
/** Where a text names a marketplace design: {design, at, end} or null. In full, or by its first word and its garment ("the eclipse skirt"). */
function nameIn(text) {
  const t = flat(text);
  const has = (s) => new RegExp(`(^|[^a-z])(${literal(flat(s))})(?![a-z])`).exec(t);
  const full = pieces.filter((p) => has(p.name)).sort((a, b) => b.name.length - a.name.length)[0];
  if (full) return spot(has(full.name), full);
  for (const p of pieces) {
    const lead = flat(p.name).split(" ").slice(0, -1).join(" ");
    const m = lead.length > 3 && lead !== "remnant" && new RegExp(`(^|[^a-z])(${literal(lead)} (?:${GARMENTS[p.parts[0].kind]}|ones?))\\b`).exec(t);
    if (m) return spot(m, p);
  }
  return null;
}
/** A marketplace design named in full, or by its first word and its garment ("the eclipse skirt"). */
export const designIn = (text) => (nameIn(text) || { design: null }).design;
const makers = [...new Set(pieces.map((p) => p.maker))];
export const makerIn = (text) => makers.find((m) => new RegExp(`(^|[^a-z])${flat(m).replace(/[^a-z0-9 ]/g, ".")}([^a-z]|$)`).test(flat(text))) || null;

const PLAIN = new Set([...NOISE, "swap", "change", "add", "put", "make"]);
const SHAPE_WORDS = new Set("pencil a-line knee-length full-length original plain basic normal proper standard long longer longest short shorter shortest mini midi knee elbow bell wide wider slim slimmer straight ankle wrist cap half full length lengths waistcoat crew mid calf aline line tea three quarter bermuda bermudas sleeveless sleeves tops top bodice bodices blouse blouses shirt shirts skirt skirts trousers trouser legs leg shorts dress dresses jumpsuit playsuit panel panels base everything whole entire all both leggings add attach zip zipped make change swap switch turn try put wear wearing give take off remove replace instead colour colours cloth fabric fabrics same matching match into with please maybe actually lets let's set dye recolour version bit way slightly much really so too rather than again back other side keep keeping mine".split(" "));
const tagWords = new Set([...SYNONYMS.flat(), ...Object.keys(NEAR), ...Object.values(MOODS).join(" ").split(" "), ...pieces.flatMap((p) => flat(`${p.tags} ${p.style}`).split(/[^a-z0-9]+/))].filter((w) => w.length > 2));
/** Words that name neither a garment, a colour, a cloth nor a style here: "unicorn". */
export function strangeWords(text) {
  let t = flat(tidy(text));
  for (const c of coloursIn(t)) t = t.replace(new RegExp(`\\b${c.words || c.name}\\b`, "g"), " ");
  for (const [re] of FABRIC_WORDS) t = t.replace(re, " ");
  return [...new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !PLAIN.has(w) && !SHAPE_WORDS.has(w) && !tagWords.has(w) && !REAL.has(w) && !known.has(w)))];
}
/** The style, theme or occasion words of a text: colours, fabrics and plain shapes left out. */
export function themeWords(text) {
  let t = flat(text);
  for (const [re, to] of PHRASES) t = t.replace(re, to);
  for (const c of coloursIn(t)) t = t.replace(new RegExp(`\\b${c.words || c.name}\\b`, "g"), " ");
  for (const [re] of FABRIC_WORDS) t = t.replace(re, " ");
  return [...new Set(t.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !PLAIN.has(w) && !SHAPE_WORDS.has(w) && (tagWords.has(w) || (w.length > 4 && tagWords.has(w.replace(/s$/, ""))))))];
}

// ---------------------------------------------------------------- a named design in a colour

// "the Rose sleeves", "Halo trousers", "the Shell sleeves": the first word of a name, or the word a design is
// listed under, with its garment; and "the Vow" alone. A colour or a place in a list is not a first word.
const NICKNAMES = pieces.filter((p) => p.id !== "remnant").flatMap((p) => [...new Set([flat(p.name).split(" ")[0], p.id])].filter((w) => /^[a-z]{3,}$/.test(w) && (w === p.id || (w !== "first" && !coloursIn(w).length))).map((w) => ({
  design: p, colour: coloursIn(w).length > 0, garment: new RegExp(`(^|[^a-z])(${w} (?:${{ ...GARMENTS, "shorts-base": `${GARMENTS["shorts-base"]}|bermudas`, "skirt-length": "panel|skirt|maxi|midi", "trouser-leg": "legs|trousers" }[p.parts[0].kind]}))\\b`),
  alone: REAL.has(w) || coloursIn(w).length ? null : new RegExp(`^((?:(?:please|now|and|then|with|can i|could i|i(?:'d| would)? (?:want|like|love)|to|let me|let's|have|get|go (?:for|with)|show me|give me|see|try|put|on|wear|add|fit|make|turn|change) )*${tagWords.has(w) ? "the " : "(?:the )?"})(${w})(?= (?:in|but|to)\\b|,)`),
})));
const SAID_WITH = /\b(?:in|but|and|or|please|thanks|maybe|just|only|instead|though|now|made|done|of|up|be|to|into|is|are|it|them|this|that|one|ones|on|me|her|all|an?|the|some|any|nice|lovely|colou?rs?|coloured|shades?|version|cloth|fabric|looks?|too|again|if (?:possible|you can))\b|[,\s]/g;
/** The colour or cloth that a few words name, when they name nothing else: "but in a sage green please". */
function onlyTint(words) {
  const s = words.replace(/\bfrom [a-z -]+? to\b/, " "), colours = coloursIn(s), fabric = fabricIn(s);
  // "in sage or black" leaves the choice open: the first
  return (colours.length || fabric) && !stripCloth(s, colours, fabric).replace(SAID_WITH, "") ? { colours: / or /.test(s) ? colours.slice(0, 1) : colours, fabric } : null;
}
/** The colour or cloth said of the piece itself: "the Vow bodice in sage", "a black Opera skirt"; not the wedding's in "the Vow bodice for a green wedding". */
function tintOf(t, { at, end }) {
  const after = t.slice(end), before = t.slice(0, at).trim().split(" ");
  const tail = onlyTint(after.split(/ (?:for|with|onto|on (?:the|my|an?|top)|over|under|plus|to (?:go|wear|match)|and (?:an?|the|my|some))\b|[;.]/)[0]);
  if (tail) return tail;
  for (const n of [3, 2, 1]) {
    const w = before.slice(-n).join(" "), colours = coloursIn(w), fabric = fabricIn(w);
    if ((colours.length || fabric) && !stripCloth(w, colours, fabric)) return { colours, fabric };
  }
  const last = / in (?!.* in )([a-z -]+)$/.exec(after); // "the Vow bodice for my wedding in green"
  return last && !kindsIn(after.slice(0, last.index)).length ? onlyTint(last[1]) : null;
}
/** The design a text names, and the colour or cloth said of it: {design, at, end, own} or null. A short name counts only with a colour or a cloth: "rose sleeves" alone is a search. */
function pieceIn(t) {
  const full = nameIn(t);
  if (full) return { ...full, own: tintOf(t, full) };
  for (const key of ["garment", "alone"]) for (const s of NICKNAMES) {
    const m = s[key] && spot(s[key].exec(flat(t)), s.design), own = m && tintOf(t, m);
    // "cherry sleeves in velvet" says the colour and the cloth; "the Cherry sleeves in black" names them
    if (own && (own.colours.length || !s.colour)) return { ...m, own };
  }
  return null;
}
/** "the Rose sleeves with the Vow bodice": beside a design said in full, a short name after "the" is a name too. */
function beside(t) {
  const full = nameIn(t); if (!full) return t;
  for (const s of NICKNAMES) {
    const m = s.design !== full.design && spot(s.garment.exec(flat(t)), s.design);
    if (m && /\bthe $/.test(t.slice(0, m.at)) && (m.end <= full.at || m.at >= full.end)) return `${t.slice(0, m.at)}${flat(s.design.name)}${t.slice(m.end)}`;
  }
  return t;
}
/** A text without the name of the design in it: "Blue hour jeans in black" says one colour. */
const unnamed = (t, name) => (name ? `${t.slice(0, name.at)} ${t.slice(name.end)}` : t);

// ---------------------------------------------------------------- one request

const FIND = /\b(show me|show us|find|browse|list|search|look(?:ing)? for|recommend|suggest|any|do you (?:have|sell|do|stock|make)|have you (?:got )?|you got|got any|what .*\b(?:have|sell|there|available|options)|which .*\b(?:have|sell|there|available)|is there|are there|options? for|ideas? for|see (?:the |some |more |your |all )|marketplace|collective|collection)\b/;
const WANT = /\b(add|attach|zip|put|wear|try|give me|i(?:'d| would)? (?:want|like|love|need|prefer|fancy)|can i (?:have|get|see|try)|could i|make|change|swap|switch|turn|replace|go (?:for|with)|let'?s|fit|dress me|have)\b/;
const OFF = /\b(take|taking|pull|get) (?:it |them |the |my |those |these |both |all )*(?:[\w-]+ )*?(?:off(?! white)|away)\b|\b(remove|unzip|detach|unsnap|lose|drop|ditch|no more|get rid of|without|undress|naked|strip off|(?:zip|unzip|snap) (?:it |them |the |my )*(?:[\w-]+ )?off|(?:sleeves|panel|midi|legs|trousers|waistcoat|them|it) off(?! white)|don't want|do not want|no)\b/;
const SHOTS = [[/\bzoom(?:ed)? (?:back |right )?out\b|\bfull (?:body|length) view\b|\b(?:whole|full|entire) figure\b|\bthe (?:whole|full|entire) (?:look|outfit|thing)$/, "front"], [/\b(back|behind|rear)\b/, "back"], [/\b(side|profile)\b/, "side"], [/\b(front|face forward|straight on)\b/, "front"], [/\b(three quarter view|angle|angled)\b/, "three"], [/\b(close ?-?up|closer|zoom in|zoom|detail|details|the seams?|stitching)\b/, "closeup"]];

function view(t) {
  if (/\blook ?book\b/.test(t)) return { do: "view", args: { lookbook: true }, say: "The lookbook is open." };
  if (/\b(stop|pause|freeze|stand still|hold still|keep still|don't move|stop moving)\b/.test(t) && /\b(mov|walk|turn|spin|rotat|sway|still|freeze|motion|pause|animation)/.test(t)) return { do: "view", args: { motion: "still", autoRotate: false }, say: "The figure is standing still." };
  if (/\b(walk|walking|catwalk|runway|strut)\b/.test(t) && !/\b(?:wear|outfit|look|something|anything|dogs?|clothes)\b/.test(t)) return { do: "view", args: { motion: "walk" }, say: "The figure is walking." };
  if (/\b(sway|move|moving|motion|dance)\b/.test(t) && !/\bto\b.*\bdance\b/.test(t) && /\b(her|it|figure|mannequin|start|make)\b/.test(t)) return { do: "view", args: { motion: "sway" }, say: "The figure is moving." };
  if (/\b(turn|spin|rotate|twirl)\b.*\b(around|round|her|it|figure|mannequin|model)\b(?! (?:into|inside|to))|\b(360|spin|rotate|twirl)\b|\b(?:make|let) (?:it|her|the figure) turn$/.test(t) && !/\binto\b|\binside\b/.test(t) && !coloursIn(t).length && !fabricIn(t)) return { do: "view", args: { autoRotate: true }, say: "The figure is turning. Say “stop turning” to hold it." };
  if (/\b(show|see|view|look at|zoom|from|turn to)\b/.test(t) && (/\bzoom|close ?-?up|closer|\bseams?\b|stitching/.test(t) || !/\bsleeves?|skirts?|tops? (?:in|with)\b/.test(t))) {
    const s = SHOTS.find(([re]) => re.test(t));
    if (s && !/\bback ?less|open back\b/.test(t)) return { do: "view", args: { shot: s[1], autoRotate: false }, say: { back: "This is the back.", side: "This is the side.", front: "This is the front.", three: "This is a three-quarter view.", closeup: "This is close up." }[s[1]] };
  }
  return null;
}

/** Garment words a visitor may ask the meaning of; the answers are in fallback/answers.mjs. */
const MEANINGS = [["mini", /^mini/], ["midi", /^midi/], ["maxi", /^maxi/], ["bodice", /^bodices?$/], ["a-line", /^a-?line/], ["pencil", /^pencil/], ["circle", /^circle/], ["culottes", /^culottes?/], ["palazzo", /^palazzos?/], ["bishop", /^bishop/], ["bell", /^bell/], ["puff", /^puff/], ["boat", /^boat/], ["square", /^square/], ["v-neck", /^v ?-?neck/], ["stand", /^(?:stand(?: collar)?|high neck|funnel)/], ["crepe", /^(?:wool )?crepe/], ["ponte", /^ponte/], ["ripstop", /^(?:nylon )?ripstop/], ["challis", /^(?:viscose )?challis/], ["poplin", /^(?:cotton )?poplin/], ["chambray", /^chambray/], ["deadstock", /^dead ?-?stock/], ["toile", /^toile/], ["offcut", /^off ?-?cuts?/], ["band", /^(?:fit )?bands?/], ["measure", /^made to measure/]];
const meaningOf = (word) => (MEANINGS.find(([, re]) => re.test(String(word).trim())) || [])[0] || null;

const ORDINAL = { first: 1, second: 2, middle: 2, third: 3, one: 1, two: 2, three: 3, 1: 1, 2: 2, 3: 3, "1st": 1, "2nd": 2, "3rd": 3, last: 3 };

// "put the second one on her", "I would like to try the second one, please", "the second is nice"
const PICK = new Set("liked better prefer preferred skirt top sleeves trousers the one number no option put on her me it try wear fit pick choose take have see get give go for with want like love prefer let's lets do can could i i'd i'll would to please thanks is looks look it's so really very nice good cute lovely great pretty best again back yes ok and then now maybe think".split(" "));
// "what percentage do designers get", "how much would I earn from my design": nobody has decided that yet (founder, 30 Dec 2026)
const SHARE = /\b(?:commission|royalt(?:y|ies))\b|\b(?:percent(?:age)?|share|cut|how much|what|do|does|are|will|would)\b.*\b(?:designers?|makers?|creators?|sellers?)\b.*\b(?:earns?|gets?|paid|keeps?|receives?|make money)\b(?! (?:inspiration|ideas?|the idea|their))|\b(?:percent(?:age)?|share|how much(?: money)?) (?:do|does|can|could|would|will) (?:i|we) (?:get|earn|keep|receive)\b.*\b(?:designs?|patterns?|pieces?|sells?|sales?|sold|uploads?)\b|\b(?:earn|make)(?: \w+)? money\b|\bmoney\b.*\b(?:can|could|would|will|do) i (?:earn|make|get)\b|\b(?:cut|share) (?:do|does|would|will) (?:you|szugar|the studio)\b|\bpay (?:the |your )?(?:designers?|makers?)\b/;
const SELLING = /\b(?:sell|upload|submit|publish|put up)\b.*\b(?:patterns?|designs?|pieces?)\b(?<!\b(?:show|see|find) .*)|\b(?:list|add) (?:my\b.*\b|our\b.*\b|an? )(?:patterns?|designs?|pieces?)\b|\blisting\b|\bcommission\b|\b(?:designers|makers)\b.*\bpaid\b/;
/** What people dress for, as one whole look. */
const OCCASION = /\b(?:wedding|office|work|job|interview|meeting|conference|presentation|party|date|dinner|holiday|graduation|christening|races|gala|prom|ball|birthday|anniversary|cocktails?|black tie|night out|new year'?s?|christmas|xmas|halloween|opera|theatre|concert|gig|festival|brunch|picnic|beach|weekend|funeral|church|baptism|communion)\b/;
/** "A summer wedding" is mostly somebody else's: the guest's look, not the bride's. */
const guest = (t, theme) => (/\b(?:summer|spring|autumn|winter|beach|garden|outdoors?|church|evening|country)\b/.test(t) && !/\b(?:my (?:own )?wedding|bride|bridal|bridesmaids?)\b/.test(t) ? theme.replace(/\bwedding\b/, "weddingguest") : theme);
/** One clause: the step it asks for, or {do: "unknown"}. `talk` is talkSoFar(). */
function clause(t, talk, before) {
  const name = pieceIn(t), design = name && name.design;
  const colours = coloursIn(unnamed(t, name));
  const fabric = fabricIn(unnamed(t, name));
  const kinds = kindsIn(t);
  const themes = design ? [] : themeWords(t);
  // "not floral", "no lace": a style to leave out
  const lacking = themes.filter((w) => new RegExp(`\\b(?:no|not|without|isn't|aren't)(?: an?| any| too| so)? ${w}`).test(t));
  const theme = [...themes.filter((w) => !lacking.includes(w)), ...lacking.map((w) => `no ${w}`)].join(" ");
  const finding = FIND.test(t);
  const subject = kinds[0] || (before && before.kind) || talk.kind || null;
  const cloths = (name && name.own) || (colours.length || fabric ? { colours, fabric } : null);
  let m;

  if (/^(?:please )?don't (?:turn|rotate|spin|move|walk)\b(?! (?:it |them |the \w+ )?(?:into|inside))/.test(t)) return { do: "view", args: { motion: "still", autoRotate: false }, say: "The figure is standing still." };
  if (/^(?:please |actually |no |and |but )*(?:don't|do not|never|stop)\b(?! (?:forget|mind|worry)\b)[^,;.]*?\b(make|reverse|undo|change|touch|recolour|add|put|attach|zip|remove|take|shorten|lengthen)\b/.test(t)) return { do: "ok" };
  if (/\bundo (?:everything|it all|all(?: of (?:it|that|them))?|all (?:my|the) changes|the lot)\b|^(?:please )?put everything back(?: (?:to )?(?:how|the way) it was)?$/.test(t)) return { do: "restart" };
  // forward again: "redo", "go forward", "undo the undo"
  if (/^(?:please |ok |okay |no,? |actually |can you |could you )*(?:redo(?: (?:that|it|this|the last (?:one|change|step)))?|(?:go|step|move) forwards?(?: again)?|(?:one )?(?:step|change) forwards?|forwards?|undo (?:the|that|my|your|this) (?:last )?undo)(?: again)?(?: please)?$/.test(t)) return { do: "redo" };
  // "undo the last three changes", "go back two steps", "redo twice"
  const far = /^(?:please |can you |could you )*(undo|redo|go back|go forwards?|step back)(?: (?:the|my) last)? (?:(twice|\d{1,2}|two|three|four|five|six)(?: (?:more )?(?:times|steps?|changes|things))?|(\d{1,2}|two|three|four|five|six) more)(?: please)?$/.exec(t);
  if (far) { const n = far[2] || far[3], times = { twice: 2, two: 2, three: 3, four: 4, five: 5, six: 6 }[n] || Number(n); if (times > 0) return { do: /^redo|forward/.test(far[1]) ? "redo" : "undo", times }; }
  if (/^(undo|undo (?:that|it|this|the last (?:one|change|step))|(?:change|put|turn|take) (?:it|that|them) back|go back|(?:go )?back to (?:how|what|the way) it was|(?:put|change) (?:it|everything) back(?: to .*)?|revert(?: that| it)?|back|oops|no,? undo.*|step back|previous(?: one)?|scrap (?:that|it|this)|(?:it|that|this) (?:was|looked) better(?: before)?)$/.test(t) || /\bundo\b/.test(t)) return { do: "undo" };
  if (/\b(start (?:again|over|afresh|fresh)|reset|clear (?:it|everything|all)|begin again|from scratch|original (?:look|outfit)|back to the (?:start|beginning))\b/.test(t) && !/\bcolou?rs?|cloth|fabric\b/.test(t)) return { do: "restart" };
  if ((m = /\b(?:save|keep|store|remember)\b(?: (?:this|it|that|the look|this look|the outfit|this outfit|my look))*(?: (?:as|under|called|named|with the name))\s+"?([\w][\w' -]{0,38})"?$/.exec(t))) return { do: "save", name: m[1].trim().replace(/^./, (c) => c.toUpperCase()) };
  if (/^(?:please )?(?:open|load|show(?: me)?|see|list|where (?:is|are)) (?:my |the )?saved (?:looks?|outfits?)$/.test(t)) return { do: "saved" };
  if (/^(?:please )?save(?: (?:this|it|that|look|outfit|the look|this look|my look|the outfit|this outfit|my outfit))?(?: please| for later)?$/.test(t)) return { do: "save", name: null };
  if ((m = /^(?:please )?(?:open|load|bring back|restore)(?: my| the)?(?: saved)?(?: look| outfit)?(?: called| named)?\s+"?([\w][\w' -]{0,38}?)"?(?: again| look| outfit)?$/.exec(t)) && !/^(look ?book|market|marketplace|collective|link|site|website|shop|page|(?:the )?remnant room)/.test(m[1])) return { do: "open", name: m[1].trim().replace(/^./, (c) => c.toUpperCase()) };

  if ((m = /^(?:what(?:'s| is| are| does)|what do you mean by|define|explain) (?:an? |the |")?([a-z][a-z' -]{2,24}?)"?(?: mean| skirt| sleeves?| top| neck(?:line)?| trousers)?$/.exec(t)) && meaningOf(m[1])) return { do: "define", word: meaningOf(m[1]) };
  if (/\b(?:paper size|a4|us letter|(?:which|what) paper|test square)\b/.test(t)) return { do: "answer", about: "paper" };
  if (/\b(?:back to|show|use) my (?:own |normal |usual |real )?(?:size|figures|measurements|body)\b/.test(t)) return { do: "gain", by: 0, unit: "cm" };
  const size = sizeIn(t);
  const measures = measuresIn(t);
  if (!measures && !(size && /\b(?:size|now)\b/.test(t)) && /\b(gain|gained|put on|grow|grew|bigger by|lose|lost|loses|shrink|shrank|smaller by)\b/.test(t) && (m = /(\d{1,2}(?:\.\d+)?)\s*(cm|in\b|kg|kilos?|pounds|lbs?|stone|sizes?|dress sizes?)?/.exec(t)) && /\b(gain|lose|lost|grow|grew|shrink|shrank|gained|weight|put on|by)\b/.test(t) && !(kinds.length && !/\b(fit|outfit)\b/.test(t))) {
    return { do: "gain", by: +m[1] * (/\b(lose|lost|loses|shrink|shrank|smaller)\b/.test(t) ? -1 : 1), unit: (m[2] || "cm").replace(/s$/, "") };
  }
  if (measures) return { do: "measure", ...measures };
  if ((m = /\bband\s*([a-f])\b/.exec(t))) return /\b(what|which|how)\b/.test(t) ? { do: "sizes" } : { do: "band", band: m[1].toUpperCase() };
  if (size && !/\bdo you (?:have|do|make|go)|\bup to\b|\bavailable\b|\bcome in\b/.test(t)) return { do: "size", ...size };
  if (/\bwhat(?:'s| is| would be)? (?:my size|i|size (?:am i|would i be))\b.* in (?:the )?(?:us|usa|uk|eu|america|american|europe|european|france|french|italy|italian|germany|german|spain|spanish|australia|australian|japan|japanese)\b/.test(t)) return { do: "sizenow", elsewhere: true };
  if (/\b(?:inch(?:es)?|imperial|centimet(?:res?|ers?)|metric)\b|\b(?:use|take|accept|have|enter|in|do) in$/.test(t) && !/\d/.test(t) && /\b(?:can|do|does|could|is|are|work|use|take|accept|prefer)\b/.test(t)) return { do: "sizes", units: true };
  if (/\b(which|what|find|know|tell me|check|work out|don't know|calculate)\b.*\b(my size|size (?:am i|do i|would i|should i|fits? me|i am|i'm)|my band|band am i|fits? me)\b/.test(t) || /\b(will|would|does|do) (?:it|this|these|they|that) fit(?: me)?$|\b(will|would|does|do) (?:it|this|these|they|that) fit me\b|\bmake (?:it|this|them) fit(?: me)?(?: better| properly| perfectly| well)?$|^(?:what )?my size$|\bwhat (?:fit )?band\b/.test(t)) return { do: "mysize" };
  if (/\b(made to measure|bespoke|custom fit|tailor(?:ed)? to me|(?<!happens )to my measurements|exact fit|perfect fit)\b/.test(t)) return { do: "made" };
  if (size || /\b(sizes?|sizing|size (?:range|chart|guide)|plus[- ]size|petites?|curvy|curve|fuller figure|fit bands?|tall (?:sizes?|women|range)|for tall|for short|inclusive)\b/.test(t)) return { do: "sizes", asked: size && size.uk, group: (/\b(plus[- ]size|petite|curvy|tall|short)\b/.exec(t) || [])[0] };
  if (/\b(looser|tighter|baggier|roomier|more (?:fitted|relaxed|room)|larger|smaller|bigger|too (?:tight|loose|big|small|baggy)|oversized)\b/.test(t) && !/\b(show|find|any)\b/.test(t) && !/\bprice\b/.test(t)) return { do: "recut" };

  if (SHARE.test(t)) return { do: "answer", about: "designerpay" };
  const selling = SELLING.test(t) && !/\byou (?:only |just |also )?sell\b/.test(t);
  // "add the opera maxi to my basket": a design is a pattern, not cloth
  if (design && !cloths && /\b(?:basket|bag|buy|order|checkout|in stock)\b/.test(t)) return { do: "price", design: design.id };
  // "has the pattern been tested?", "is it a real pattern or just a drawing?"
  if (/^(?:has|have|is|are|was|were|did|do|does)\b.*\b(?:tested|(?:been|ever|actually|really) (?:sewn|tried|made)|(?:anyone|anybody|someone|somebody|you|people) (?:sewn|sewed|made|sew) |real (?:sewing |working )?patterns?|just (?:an? )?(?:drawings?|pictures?|images?))\b/.test(t) && !cloths) return { do: "answer", about: /\breal (?:sewing |working )?patterns?\b|\bjust\b/.test(t) ? "realpattern" : "tested" };
  if (/^(?:do|does|will|would|can)\b.*\b(?:pieces?|parts?|patterns?|seams?|it|they|these|this|everything|all)\b.*\b(?:(?:really|actually) (?:fit|join|match|work)|(?:fit|join|match) together (?:when|once|in)|work in real life)\b/.test(t) && !cloths) return { do: "answer", about: "joinsfit" };
  // everything in the marketplace is a pattern: "any gothic patterns?" is a search, "get the pattern" is not
  if (!selling && /\bpatterns?\b/.test(t) && !design && !/\b(?:pdf|dxf|svg|print\w*|download|draft|sew|this|it|my|your|get|make|include|allowances?|how|the pattern|pattern (?:cutter|maker))\b/.test(t) && (finding || kinds.some((k) => k !== "all") || themes.length || /\bunder £|\bcheap/.test(t))) return clause(`show me ${t.replace(/\b(?:sewing )?patterns?\b/g, "designs")}`, talk, before);
  if (!selling && /\b(patterns?|sewing pattern|pdf|dxf|svg|print(?:able)?|draft)\b/.test(t) && !/\bprints?ed (?:top|skirt|sleeves|fabric)\b/.test(t) && !design && /\b(patterns?|pdf|dxf|svg|draft|print (?:it|this|at home))\b/.test(t)) {
    if (/\bhow much|price|cost|\bfree\b|\bpay\b/.test(t)) return { do: "price" };
    if (/\ballowances?\b/.test(t)) return { do: "answer", about: "allowance" };
    return { do: "pattern" };
  }
  if (/\b(left ?overs?|off ?cuts?|scraps?|waste|remnants(?! room)|spare (?:cloth|fabric))\b/.test(t)) return { do: "leftovers" };
  // about the partner itself, not its cloth
  if (/\bremnant room\b/.test(t) && !cloths && (/\b(?:permission|allow (?:it|that|this|the agents?)|(?:i|to) allow|ask (?:me )?before)\b/.test(t) || !/\b(?:have|has|got|stock|sells?|buy|order|check|ask|cloths?|fabrics?|materials?|basket|bag|metres?|charge|opening|open|hours|address|returns?|postage|post|collect|contact|email|where|left ?overs?|off ?cuts?)\b/.test(t))) return { do: "answer", about: /\b(?:real|fake|faked|demo)\b/.test(t) && !/\bagents?\b/.test(t) ? "payment" : /\babout me\b|\bmy (?:data|measurements?|figures|photos?)\b|\bsent\b|\b(?:permission|allow (?:it|that|this|the agents?)|(?:i|to) allow|ask (?:me )?before)\b/.test(t) ? "privacy" : /\bagents?\b/.test(t) ? "agents" : "remnant" };
  if (/\b(remnant room|dead ?stock|in stock|supply|supplier|basket|bag|where (?:can|do) i (?:buy|get)|buy|order|checkout)\b/.test(t) && !/\b(design|tote|hand ?bag|bags|(?<!\b(?:to|in|into) )an? (?:\w+ )?bag)\b|^(?:the )?(?:nice |small |matching )?bag$/.test(t) && (fabric || colours.length || /\b(cloth|fabric|material|remnant room|dead ?stock|stock|basket|bag|it|this|them|these|metres?)\b/.test(t)) && !(/\b(?:buy|order)\b/.test(t) && themes.length && kinds.some((k) => k !== "all") && !fabric && !/\b(?:cloth|fabric|material|remnant|stock|metres?)\b/.test(t))) {
    if (/\b(opening|open|hours|address|where is|returns?|postage|post|collect|contact|email)\b/.test(t)) return { do: "shop", about: "hours" };
    // "what's in stock at The Remnant Room" is about the shop, not this outfit
    return { do: "stock", cloths, text: t, ...(!cloths && /^(?:what|which|show me|list|tell me)\b/.test(t) && /\b(?:remnant room|stock|dead ?stock)\b/.test(t) && !/\b(?:this|it|these|them)\b/.test(t) ? { open: true } : {}) };
  }
  if (/\b(opening hours?|when are you open|address|returns? policy|refunds?|postage|shipping)\b/.test(t)) return { do: "shop", about: "hours" };
  if (/^(?:and |so |what(?:'s| is) )?(?:the )?total$|\bhow much|\bhow many metres|\bmetres?\b|\bmeters?\b|\byard(?:age|s)?\b(?! (?:cargos|trousers|ones?)\b)|\bprices?\b|\bcosts?\b|\bexpensive\b|\bcloth do i need|\bfabric do i need|\bhow much is\b/.test(t) && !/\bcheap|under|less than\b|\b(?:looks?|most) expensive\b|\bpriciest\b|\bdearest\b|\blet (?:it |them )?out\b|\btake(?:n)? (?:it |them )?in\b|^(?:show me |find |some |the )*expensive \w+$/.test(t)) {
    if (/\b(?:site|website)\b/.test(t)) return { do: "answer", about: "payment" };
    if (selling) return { do: "answer", about: "sellhere" };
    if (/\b(?:key|ai)\b/.test(t)) return { do: "answer", about: "ai" };
    if (/\bare\b.*\bprices?\b.*\breal\b/.test(t)) return { do: "answer", about: "payment" };
    if (fabric && !fabric.missing && !kinds.some((k) => k !== "all") && /\b(?:per|a|by the) met(?:re|er)\b|\bprice\b|\bcosts?\b|\bhow much is\b/.test(t)) return { do: "fabrics", of: fabric.ids };
    if (design) return { do: "price", design: design.id };
    // "how much is it", of the design just tried on
    const tried = talk.last === "fit" && pieces.find((p) => p.name === talk.tried);
    if (tried && !/\b(cloth|fabric|materials?|metres?|meters?|yards?|all|altogether|total|whole|outfit|look|now|to (?:make|sew))\b/.test(t) && !kinds.some((k) => k !== "all" && !{ sleeve: ["sleeve"], bodice: ["bodice"], "skirt-base": ["skirt"], "shorts-base": ["legs"] }[tried.parts[0].kind].includes(k))) return { do: "price", design: tried.id, on: true };
    if (talk.list && talk.browse && !/\b(cloth|fabric|metres?|meters?|yards?|all|altogether|total|whole|outfit)\b/.test(t)) { const n = /\b(first|second|third|last|1st|2nd|3rd)\b/.exec(t); return { do: "listed", ref: n ? ORDINAL[n[1]] : null }; }
    if (/\b(marketplace|collective|designs?|patterns?)\b/.test(t)) return { do: "price" };
    // "how much is the skirt?" is its pattern; "how much cloth for the skirt" is not
    if (kinds.some((k) => k !== "all") && !/\b(?:cloth|fabric|materials?|metres?|meters?|yards?|need|to (?:make|sew))\b/.test(t)) return { do: "price", kind: kinds.find((k) => k !== "all"), piece: capsulePiece(t) };
    // "what are your prices": the general ones
    if (/\byour prices?\b/.test(t)) return { do: "price" };
    return { do: "cloth" };
  }

  if ((m = /^(?:what|which(?: \w+)?|show me (?:what|something|tops|sleeves|skirts|trousers)|something|anything|a top|a skirt|sleeves|tops|skirts|trousers)(?: \w+)?? (?:that )?(?:would |will |can |could |to |should i )?(?:go(?:es)?|works?|matches|pairs?|wear|look(?:s)? good|suits?)(?: well| best| nicely)?(?: with)? (.+)$/.exec(t)) && /\b(go(?:es)?|works?|pairs?|wear|look|match\w*)\b.*\bwith\b|\bmatches\b/.test(t)) {
    const [asked1, ref] = [kindsIn(t.slice(0, t.length - m[1].length)).filter((k) => k !== "all")[0], kindsIn(m[1]).filter((k) => k !== "all")[0] || talk.kind];
    return { do: "pair", kind: asked1 && asked1 !== ref ? asked1 : { bodice: "skirt", sleeve: "bodice", skirt: "bodice", legs: "bodice" }[ref] || null, cloths: coloursIn(m[1]).length || fabricIn(m[1]) ? { colours: coloursIn(m[1]), fabric: fabricIn(m[1]) } : null, ref };
  }
  // what the buyer would like the shape to do
  const shape = /\b(tummy|belly|stomach)\b/.test(t) && !kinds.some((k) => k !== "all" && k !== "bodice") && /\b(hides?|covers?|hiding|flatter\w*|disguise|big|skim|suit|for)\b/.test(t) ? "middle" : /\b(taller|longer legs|legs look long\w*|elongat\w*)\b/.test(t) ? "tall" : /\b(tummy|belly|stomach|hips?|bum|bottom|thighs|curves|pear)\b/.test(t) && /\b(hides?|covers?|hiding|flatter\w*|disguise|big|wide|skim|suit|for)\b/.test(t) ? "skim" : /\b(big|large|full|small|flat|fuller)\b.*\b(bust|chest|boobs)\b|\bbusty\b/.test(t) ? "bust" : /\b(slimmer|slimming|thinner|skinnier)\b/.test(t) && !kinds.some((k) => k !== "all") ? "slim" : /\b(flatter\w*|suits? (?:me|my (?:shape|body|figure))|my body (?:type|shape)|hourglass)\b/.test(t) && !kinds.some((k) => k !== "all") ? "any" : null;
  if (shape && !measures && !size) return { do: "shape", want: shape, kind: kinds.filter((k) => k !== "all")[0] || null, ...(shape === "any" && themeWords(t).length ? { theme: themeWords(t).join(" ") } : {}) };
  // "is it machine washable?" is about the clothes on the figure, "which fabrics wash well?" about the shop's
  const worn = /\b(?:it|this|(?:is|are|does|will|can i \w+) that|these|they|them|(?:the|my) (?:fabrics?|cloths?|materials?|outfit|look|clothes))\b/.test(t) && !/\b(?:which|any|some|every|all|what (?:fabrics?|cloths?|materials?|is the|are the)|\w+est|most|make|want|need|show|find|in an?)\b/.test(t);
  if (/^(?:(?:can you |please )?tell me|info\w*|more|details|what|how)(?: more| else)? (?:about|on) (?:the|this|my) (?:fabrics?|cloths?|materials?)$/.test(t)) return { do: "worncloth" };
  if (worn && !fabric && !design && !colours.length && !kinds.length && /\b(?:fabrics?|cloths?|materials?)\b/.test(t) && /\b(?:cheap|expensive|crease\w*|wrinkle\w*|shrink\w*|good|nice|quality|natural)\b/.test(t)) return { do: "worncloth" };
  if (worn && /\b(?:shrinks?|wash\w*|care|iron\w*|tumble|dry[- ]?clean\w*)\b/.test(t) && !fabric && !design) return { do: "care" };
  if (!worn && ((/\b(fabrics?|cloths?|materials?)\b/.test(t) && !(fabric && !/stretch/.test(fabric.word))) || (/\b(easy to (?:wash|care)|machine wash\w*|low maintenance)\b/.test(t) && !kinds.length))) {
    const want = /\bcheap|\bbudget|\bafford|least expensive|lowest/.test(t) ? "cheap" : /\blight(?:weight|est|er)?\b|\bthin|\bcool(?:est|er)?\b|\bsummer|\bairy|\bhot weather/.test(t) ? "light" : /\bwarm|\bwinter|\bthick|\bheav|\bcos[yi]|\bcold/.test(t) ? "warm" : /\bwash|\bcare\b|\bmaintenance/.test(t) ? "wash" : /\bstretch/.test(t) ? "stretch" : /\bflow|\bdrap|\bfluid|\bfloat|\bsoft/.test(t) ? "fluid" : /\bstiff|\bstructur|\bcrisp|\bfirm|\bsturdy|\btough/.test(t) ? "crisp" : /\b(?:for|suits?|best|good)\b/.test(t) && !/\bbest ?sell/.test(t) ? { legs: "low", skirt: "low", bodice: "top", sleeve: "top" }[design ? { sleeve: "sleeve", bodice: "bodice", "skirt-base": "skirt", "shorts-base": "legs" }[design.parts[0].kind] : kinds.filter((k) => k !== "all")[0]] || (/\bdress(?:es)?\b/.test(t) ? "fluid" : null) : null;
    if (want) return { do: "fabrics", want };
  }
  if (selling && !/\b(?:do you|you) (?:sell|list|add)\b|\blist (?:all|the|your|every|me)\b|\badd (?:a|the|some) (?!pattern|design)/.test(t)) return { do: "answer", about: "sellhere" };
  const info = answerFor(t, { kinds, colours, fabric, design });
  if (info) return info;

  // "does it cover my knees?", "how long is the skirt?": answered, never carried out
  if (!design && !(talk.browse && /\b(?:first|second|third|last) one\b/.test(t)) && /^(?:how long (?:is|are)|what(?:'s| is)? (?:the )?(?:length|inside leg)|(?:is|are|does|do|will|would) (?!you\b|there\b).*\b(?:cover|below|above|reach)\b(?! ?£?\d))|^my inside leg\b/.test(t)) return { do: "wearing", length: true };
  if (/^(?:what|which)\b.*\bother (?:side|face)\b(?!.*\blooks?\b)/.test(t)) return { do: "wearing", inside: true };
  // what is on, and what there is
  if (talk.step && /^(?:(?:so )?did (?:you|that|it) (?:really |actually |just )?(?:do|work|change)\b.*|(?:are you |you )?sure|really|is (?:it|that) done|what did you (?:just )?do)$/.test(t)) return { do: "wearing" };
  if (/^what(?:'s| is| was) (?:the name of )?(?:it|this|that|these|the .+?|this .+?)(?: called)?$/.test(t) && /\bcalled\b|\bname of\b/.test(t) && !/\b(?:site|shop|brand|website|fabric|cloth|colour)\b/.test(t)) { const n = /\b(first|second|third|last)\b/.exec(t); return n && talk.list && talk.browse ? { do: "listed", ref: ORDINAL[n[1]] } : { do: "wearing" }; }
  if (/^(?:what|which) (?:fabric|cloth|material|colour|colours|size)(?:'s| is| are)? (?:this|it|that|these|on|the (?:top|skirt|sleeves|outfit|trousers|figure))\b|\bwhat(?: is|'s| are)? (?:it|this|that|they|these|the (?:skirt|top|sleeves|trousers|shorts|outfit|mini|waistcoat|legs)) made (?:of|from)\b|\bwhat (?:did you|have you|has|just) (?:just )?chang(?:e|ed)\b|^where (?:is|are|did) (?:the|my) (?:skirt|top|sleeves|trousers|legs|outfit)\b/.test(t)) return { do: "wearing" };
  // "what's the denim like?", "which is better, velvet or wool?"
  const named = /^(?:what(?:'s| is| are)|which (?:one )?is)\b/.test(t) && /\b(?:warmer|softer|heavier|lighter|like|made (?:of|from))\b/.test(t) && !design && !kinds.length ? [...new Set(t.split(/[^a-z]+/).map(fabricIn).filter((f) => f && !f.missing).map((f) => f.ids[0]))] : [];
  if (named.length) return /\bmade (?:of|from)\b/.test(t) ? { do: "answer", about: "fibre" } : { do: "feel", of: named };
  // "is velvet hot to wear?" is about that cloth, whatever is on
  if (fabric && fabric.ids && !fabric.missing && !/stretch|water/.test(fabric.word || "") && !kinds.length && !design && /^(?:how|is|are|will|does|do)\b/.test(t) && !/^do you\b/.test(t) && /\b(?:warm|heavy|light|thick|thin|soft|comfortable|comfy|stretch\w*|see[- ]through|transparent|hot|cool|stiff|waterproof|breathable|heavier)\b/.test(t)) return { do: "feel", of: fabric.ids.slice(0, 2), stretch: /stretch/.test(t), water: /\bwater/.test(t) };
  if (/\bhow (?:heavy|thick|warm|soft)\b|\b(?:is|are|will|would|does|do) (?:it|this|they|these|the (?:fabric|cloth|material|outfit|zips?|top|skirt)|(?:this|that) (?:fabric|cloth|material))(?: be| feel| get)?(?: too| very| really| quite| a bit)? (?:warm|heavy|light|thick|thin|soft|comfortable|comfy|stretchy|scratchy|itchy|see[- ]through|transparent|hot|cool|rough|stiff|waterproof|water ?resistant|breathable)\b|\bwarm enough\b|\bdoes (?:it|this|the \w+|this \w+) (?:have any )?stretch$/.test(t)) return { do: "feel", stretch: /stretch/.test(t), water: /\bwater/.test(t) };
  if (/\bwhat(?:'s| is| am| are)?\b.*\b(wearing|on (?:me|her|the (?:figure|mannequin|model))|on now|got on|current (?:look|outfit)|this outfit)\b|^(?:describe|tell me about) (?:it|this|the (?:outfit|look))/.test(t)) return { do: "wearing" };
  // about the list just shown: "who made the first one", "how much are they", "wear it"
  if (talk.list && talk.browse && !design && !kinds.length) {
    const nth = (/\b(first|second|third|last|1st|2nd|3rd)\b/.exec(t) || [])[1];
    if (/\b(who (?:made|makes|designed|is (?:it|that|this|the .*) by)|what (?:cloth|fabric|colour)|tell me (?:more )?about|describe|more (?:about|info\w*|details))\b/.test(t) || (nth && /^(?:and |ok |so )?(?:what|how) about\b|^and the \w+(?: one)?$/.test(t))) return { do: "listed", ref: nth ? ORDINAL[nth] : null };
    if (/^(?:(?:i'll|let me|let's|can i|i want to) )?(?:wear|try|fit|put|take|have|get|i want|i like)(?: on)? (?:it|that|this)(?: one)?(?: on)?(?: me| her)?(?: please)?$|^that one$/.test(t)) return { do: "fit", ref: String((talk.last === "listed" && talk.step && talk.step.ref) || 1), cloths };
  }
  if (["about", "price"].includes(talk.last) && talk.step && talk.step.design && /^(?:(?:i'll|let me|let's|can i|i want to|ok) )?(?:wear|try|fit|put|take|have|get)(?: on)? (?:it|that|this|them|these|those)(?: one)?(?: on)?(?: me| her)?(?: please)?$/.test(t)) return { do: "fit", ref: talk.step.design, cloths };
  if (/\bwho (?:made|makes|designed|is (?:the |this )?(?:maker|designer|by))\b.*|\b(?:maker|designer) of (?:this|it|the)\b/.test(t)) return { do: "who", design: design && design.id };
  const maker = !design && makerIn(t);
  if (maker && !design && /^(?:(?:some |any |all |more |other |the )?(?:designs?|pieces|things|clothes|stuff|something|anything) )?(?:by|from) [^,]+$/.test(t)) return { do: "browse", query: t, page: 1, garment: true };
  if (maker && !kinds.length && /\b(who|what|about|tell|is)\b/.test(t) && !/\b(designs?|pieces|show|find)\b/.test(t)) return { do: "maker", name: maker };
  if (/^who else(?: is there| do you have| have you got)?$|\bwho (?:are|is) (?:the |your )?(?:makers?|designers?|sellers?)\b|\b(?:list|show|what|which|meet|all)\b.*\b(?:makers|designers|labels|sellers|brands)\b|^(?:designers|makers|brands)$/.test(t)) return { do: "makers" };
  if (/\b(what|which|list|all|show|any|other|more|available|see|how many)\b.*\bcolours?\b|\bcolours?\b.*\b(available|options|choices|do you have|there)\b|^(?:the )?colours?$|\bcolour (?:chart|card|options)\b/.test(t) && !colours.length && !/\b(?:one|same|single) colour\b/.test(t)) return { do: "colours", fabric: fabric && fabric.ids };
  if (/\b(what|which|list|all|show|other|available|see|how many)\b.*\b(fabrics?|cloths?|materials?|textiles?)\b|^(?:fabrics?|materials?)$/.test(t) && !colours.length) return { do: "fabrics" };
  if (/\b(do(?:es)? (?:you|they|it|the (?:shop|remnant room)) (?:have|sell|stock|do|get)|is there|are there|have (?:you|they)|(?:you|they) got|come in|available in|any)\b/.test(t) && cloths && !kinds.length && !themes.length && !design) return { do: "have", ...cloths, ...(/\b(?:it|this|that)\b/.test(t) ? { kind: talk.kind } : { kind: "bodice" }) };

  // the marketplace: a numbered match, a named design
  const two = talk.step && talk.step.do === "compare" && !design && talk.step.of;
  if (two) {
    const byPrice = [...two].sort((a, b) => pieces.find((p) => p.id === a).price - pieces.find((p) => p.id === b).price);
    const pick = stripCloth(t, colours, fabric).replace(/[,.]/g, " ").split(/\s+/).filter(Boolean);
    const said = pick.filter((w) => /^(?:first|second|last|1st|2nd|cheaper|cheapest)$/.test(w));
    if (said.length === 1) {
      const it = /^cheap/.test(said[0]) ? byPrice[0] : two[Math.min(ORDINAL[said[0]], two.length) - 1];
      if (pick.every((w) => w === said[0] || PICK.has(w) || /^(?:show|make|turn|change|ones)$/.test(w))) return { do: "fit", ref: it, cloths };
      // "tell me about the first one", "what is the second one made of?"; "I don't like the first one" is about the other
      if (/\b(?:first|second|last|1st|2nd) ones?\b/.test(t)) return { do: "about", design: /\b(?:don't|not|hate|too)\b/.test(t) && two.length === 2 ? two.find((id) => id !== it) : it };
    }
  }
  if ((m = /^(?:please |i(?:'d| would|'ll)? (?:like|love|prefer|want|choose|pick|take)(?: to)? |let'?s |can i |could you |ok(?:ay)?,? |yes,? |actually,? )*(?:try(?: on)?|wear|put on|fit|pick|choose|take|go (?:for|with)|see|have)?\s*(?:the |number |option |match |no\.? ?|#)*(first|second|middle|third|last|one|two|three|1st|2nd|3rd|[123])(?: one| on| please| piece| match| option| design)*$/.exec(stripCloth(t, colours, fabric))) && (talk.list || talk.browse || /\b(try|wear|fit|put on)\b/.test(t))) return { do: "fit", ref: String(ORDINAL[m[1]]), cloths, ...(m[1] === "last" ? { last: true } : {}), ...(m[1] === "one" && cloths && !/\b(?:number|option|match|no\.?) one\b/.test(t) ? { byCloth: true } : {}) };
  const nth = t.replace(/,/g, " ").split(" ").filter((w) => /^(?:first|second|middle|third|last|1st|2nd|3rd)$/.test(w) || (/^[123]$/.test(w) && /\bnumber [123]\b/.test(t)));
  // "is the second one good for me?" asks about it
  if (nth.length === 1 && talk.browse && /^(?:how|is|are|does|would|will)\b/.test(t)) return { do: "listed", ref: ORDINAL[nth[0]] };
  if (nth.length === 1 && (talk.list || talk.browse || talk.last === "outfit") && t.replace(/[,.]/g, " ").split(/\s+/).every((w) => !w || w === nth[0] || PICK.has(w))) return { do: "fit", ref: String(ORDINAL[nth[0]]), cloths, ...(nth[0] === "last" ? { last: true } : {}) };
  if (design) {
    if (/^(?:is|are|how|does|do|what|why|which|when|can)\b/.test(t) && !cloths && !/\b(?:on (?:me|her|it)|try|wear|see|put)\b/.test(t) && !/\bhow much|\bprice|\bcost\b/.test(t)) return { do: "about", design: design.id };
    // "show me the Vow bodice" is about it; "show me the Vow bodice in sage" puts it on, in sage
    // (not "show me sleeves to go with the Vow bodice in sage": the sleeves are what is asked for)
    const lead = t.slice(0, name.at), shown = name.own && !kindsIn(lead).some((k) => k !== "all") && !/\b(?:like|for|match\w*|goe?s? with)\b/.test(lead);
    if ((/\b(tell me|about|what is|what's|info|describe|more on)\b/.test(shown ? t.replace(/\b(?:how|what) about\b/, "") : t) || (/\b(show me|see)\b/.test(t) && !shown)) && !/\b(on me|on her|try|wear)\b/.test(t)) return { do: "about", design: design.id };
    if (OFF.test(t) && !/\b(put|try|wear)\b/.test(t)) return { do: "off", kind: { sleeve: "sleeve", bodice: "bodice", "skirt-base": "skirt", "shorts-base": "legs" }[design.parts[0].kind], words: t };
    const id = namedDesign(flat(t).replace(/^(?:please )?(?:try(?: on)?|fit|wear|put on) (?:the )?/, "").replace(/ in [a-z -]+$/, "")) || design.id;
    return { do: "fit", ref: /\b(panel|skirt panel|zip)\b/.test(t) && design.parts.length > 1 ? `${design.id}-zip` : id, cloths: name.own || (cloths && { ...cloths, colours: cloths.colours.slice(0, 1) }), kind: { sleeve: "sleeve", bodice: "bodice", "skirt-base": "skirt", "shorts-base": "legs" }[design.parts[0].kind], ...(name.own && /^(?:make|turn|change|dye|colour|recolour|paint)\b/.test(t) ? { dye: true } : {}) };
  }

  const all1 = /\b(?:whole|full|entire|complete) (?:look|outfit)\b/.test(t);
  const v = talk.list && all1 ? null : view(t);
  if (v) return v;

  if (/\blining\b/.test(t) && !colours.length && fabric && fabric.word === "lining") return /\bcolours?\b|\bwhich\b|\bhave\b/.test(t) ? { do: "have", ...cloths } : { do: "answer", about: "reversible" };
  if (cloths && /\b(inside|lining|(?<!a[- ])line|lined|other (?:side|face)|reverse side|second (?:side|face)|on the back|underside)\b/.test(t) && !/\boutside\b/.test(t)) return { do: "inner", kind: kinds.filter((k) => k !== "all")[0] || (before && before.kind !== "last" && before.kind) || talk.kind || null, cloths, words: t };
  if (/\breversible\b/.test(t) && !/^(?:make|turn|flip|wear|put)\b/.test(t)) return { do: "answer", about: "reversible" };
  if (/\brevers(?:e|es|ed|ing|ible)\b|\binside[- ]out\b|\bother (?:side|face|colour)\b|\bflip\b|\bturn (?:it|them|the \w+) (?:over|round to the other)\b|\bsecond (?:side|colour)\b|^show (?:me )?the inside\b|^swap\b.*\binside\b/.test(t)) return { do: "reverse", kind: kinds[0] || null, all: kinds.includes("all"), words: t };

  // not made here, before any search
  const none = notHere(t);
  if (none) return { do: "none", ...none, themes, kinds };

  if (/^(?:(?:show|give|try|see|pick|make|dress)(?: me)? |change (?:the |my )?)?(?:another(?: one| look| outfit)?|the next one|next one|a different (?:one|look|outfit)|(?:an? |a new |new |next |different )?(?:outfit|look)|something else|again|one more)(?: please)?$/.test(t)) {
    // a question about the look in between does not end the talk about it
    if (talk.last === "outfit" || (talk.whole && ["cloth", "price", "pattern", "care", "feel", "wearing"].includes(talk.last))) return { do: "outfit", theme: talk.theme || "", surprise: !talk.theme, again: true, ...(talk.step.do === "outfit" ? { as: talk.step.as, cloths: talk.step.cloths, bare: talk.step.bare, brief: talk.step.brief } : {}) };
    if (talk.last === "dress") return { do: "outfit", theme: "evening", as: talk.step.as || "dress", cloths: talk.step.cloths, bare: talk.step.bare, again: true };
    if (talk.browse) return { do: "browse", query: talk.browse, page: talk.page + 1 };
    // a look for an occasion with a piece changed since: the next look for that occasion
    if (talk.look) return { ...talk.look, again: true, surprise: false };
    return { do: "outfit", theme: "", surprise: true };
  }
  // "more", "cheaper", "something else" after a list
  if (/^(?:show me |see |any |can i see |have you got |do you have |are there |give me )?(?:some )?(?:more|others?|any others?|the next (?:ones?|three|3)|next|something else|different ones?|else|anything else|what else(?: is there| do you have| have you got| you got)?|more (?:options|like (?:this|that|these)|please|designs|ideas))(?: please)?$/.test(t)) return talk.browse ? { do: "browse", query: talk.browse, page: talk.page + 1 } : { do: "browse", query: "all designs", page: 1 };
  if (/^(?:show me |see |can i see |list |browse )?(?:everything|all(?: (?:of )?(?:it|them|your (?:designs|clothes|stuff|pieces)|the (?:designs|clothes|pieces)|designs|pieces|clothes))?|the (?:whole|full|entire) (?:collection|marketplace|range|lot))(?: you have| you(?:'ve)? got)?(?: please)?$|^what (?:else )?(?:have you got|do you have|do you sell|is there|clothes do you (?:have|sell))(?: else)?$/.test(t)) return talk.browse && /\belse\b/.test(t) ? { do: "browse", query: talk.browse, page: talk.page + 1 } : { do: "browse", query: "all designs", page: 1 };
  if (/\b(most expensive|dearest|priciest)\b|^(?:show me |find |some |the )*expensive \w+$/.test(t)) return { do: "browse", query: t.replace(/(?<!most )expensive/, "most expensive"), page: 1, garment: true };
  const cap = /\b(?:no|not|nothing|don't|do not)\b(?! mind)[^£\d,;.]{0,40}\b(?:over|above|more than) £? ?(\d+)\b(?! (?!pounds?\b|quid\b|gbp\b|please\b|for\b|on\b|each\b|and\b|but\b)[a-z])/.exec(t);
  const cheap = cap || /\b(cheap(?:er|est)?|budget|affordable|less expensive|lower price|under £? ?\d+|less than £? ?\d+|(?:over|above|more than|at least) £ ?\d+)\b/.exec(t);
  // "I don't want to spend more than £20 on a skirt": a skirt under £20
  const plain = cap && /^\S+(?: (?:not|want|wish|like|to|spend|spending|pay|paying|go|going|be|cost|costing))* (?:over|above|more than) /.test(cap[0]) ? t.replace(cap[0], `under £${cap[1]}`) : t;
  // "a dress for under £100": a dress is a top and a skirt, so the limit is on the two together
  const purse = /\b(under|below|less than|up to|max(?:imum)?|within) £ ?(\d{2,4})\b/.exec(plain);
  if (purse && !designIn(t) && /\b(?:dress(?:es)?|gowns?|outfits?|(?:whole|full|entire) looks?)\b/.test(t) && !/\b(?:tops?|skirts?|trousers|shorts|sleeves?|panels?)\b/.test(t)) return { do: "purse", max: +purse[2], strict: /under|below|less/.test(purse[1]), as: /\b(?:dress(?!ed| me)(?:es)?|gowns?)\b/.test(t) ? "dress" : "outfit", query: plain };
  if (cheap) return { do: "browse", query: kinds.length || themes.length || !talk.browse ? plain : /\d/.test(cheap[0]) ? `${talk.browse.replace(/\b(?:under|less than|below|over|above|more than|at least) £? ?\d+/g, "").trim()} ${cap ? `under £${cap[1]}` : cheap[0]}` : `${talk.browse} cheaper`, page: 1, price: true };
  // "style me in peach, light pink and light blue", "make it cream, caramel and chocolate": a curated
  // palette, or the colours by role. "I want it in …" is the figure, not a search.
  const namedColours = coloursOf(t).filter((c) => c.name !== "neon");
  const figureWords = /\b(?:style|dress|colour|colours|palette|outfit|look|everything|whole|me|all|it|them|her)\b/.test(t) && !/\b(?:something|anything|designs?|pieces?|clothes|ones?)\b/.test(t);
  if (namedColours.length >= 2 && !kinds.some((k) => k !== "all") && figureWords && !/\b(?:skirt|top|sleeves?|trousers|legs|shorts|panel|blouse)\b/.test(t)) {
    const way = paletteFor(namedColours.map((c) => c.name));
    return { do: "palette", id: way ? way.id : "custom", colours: namedColours };
  }
  if (talk.browse && ["browse", "outfit"].includes(talk.last) && lacking.length && lacking.length === themes.length && !kinds.some((k) => k !== "all")) return talk.last === "outfit" ? { do: "outfit", theme: `${talk.theme || ""} ${theme}`.trim() } : { do: "browse", query: `${talk.browse} ${theme}`, page: 1, garment: true };
  // narrowing the list that was just shown: "only tops", "gothic ones", "something longer", "in ivory"
  if (talk.list && talk.browse && !design && !/\b(it|this|that|my|her|mannequin|figure)\b/.test(t)) {
    const spend = (/\b(?:under|less than|below) £? ?\d+|\bcheap(?:er|est)?\b/.exec(talk.browse) || [""])[0];
    const own = [...themeWords(talk.browse).map((w) => (new RegExp(`\\b(?:no|not|without) ${w}`).test(talk.browse) ? `no ${w}` : w)), spend].join(" ").trim();
    const was = kindsIn(talk.browse).filter((k) => k !== "all").map((k) => KIND_WORD[k]).join(" ");
    const real1 = kinds.filter((k) => k !== "all");
    const narrows = /^(?:only|just|but|and|what about|how about|or|with|any|some|do you have|have you got|show me|now|ok|in)\b/.test(t) || /\bones?\b/.test(t) || /^(?:(?:i(?:'d)? (?:prefer|like|want) |try )?(?:the |an? |some )?)?[\w-]+(?: only| too| as well)*$/.test(t);
    const by = makerIn(talk.browse);
    if (narrows && real1.length && !themes.length && by && !maker) return { do: "browse", query: `${t.replace(/^(?:only|just|but|and|show me|now|ok) /, "")} by ${by}`, page: 1, garment: true };
    if (/^(?:show me |try |i want )?the (?:very )?cheapest(?: one)?$/.test(t)) return /\bcheap/.test(talk.browse) ? { do: "fit", ref: "1" } : { do: "browse", query: `${talk.browse} cheapest`, page: 1, price: true };
    // "long", said about a list of skirts
    const form = !themes.length && !real1.length && !cloths && was && /^(?:only |just |but |and |make them |the |more )?((?:very |really )?[\w-]+)(?: ones?)?$/.exec(t);
    if (form && SHAPE_WORDS.has(form[1].split(" ").at(-1)) && !/^(?:sleeves|basic|original|plain|normal|standard|proper)$/.test(form[1])) return { do: "browse", query: `${{ shorter: "mini short", longer: "long maxi" }[form[1]] || form[1]} ${own} ${was}`.replace(/ +/g, " "), page: 1, garment: true };
    // "with pockets" is asked on top of what the list was for
    if (/^(?:and |but )?with\b/.test(t) && themes.length && !real1.length) return { do: "browse", query: `${talk.browse} ${themes.join(" ")}`, page: 1, garment: true };
    if (narrows && real1.length && !themes.length && own && !(cloths && /^(?:and |but )?with\b/.test(t) && (kindsIn(own).length || !themeWords(own).length)) && (!capsulePiece(t) || /^(?:(?:i(?:'d)? (?:prefer|like|want) |try )?(?:the |an? |some )?)?(?:trousers|shorts|waistcoats?)(?: only| please)*$/.test(t))) return { do: "browse", query: `${own} ${t.replace(/^(?:i(?:'d)? (?:prefer|like|want)|try) /, "")}`, page: 1, garment: true };
    if (narrows && themes.length && !real1.length && was) return { do: "browse", query: `${themes.join(" ")} ${was}`, page: 1, garment: true };
    const cut = /\b(longer|long|shorter|short|wider|slimmer|fuller)\b/.exec(t);
    if (cut && !real1.length && /\b(something|anything|ones?|any|some)\b/.test(t)) return { do: "browse", query: `${was || ""} ${{ longer: "long maxi", long: "long maxi", shorter: "mini short", short: "mini short", wider: "wide", slimmer: "slim fitted", fuller: "flared" }[cut[1]]}`.trim(), page: 1, garment: true };
    if (cloths && !real1.length && !OFF.test(t) && narrows && talk.last !== "longer") return { do: "browse", query: `${recloth(talk.browse, cloths)} ${t.replace(/^(?:only|just|but|and|what about|how about)\s+/, "")}`, page: 1, garment: true };
  }

  if (/\b(hate|don't like|not keen|dislike|ugly|wrong|change|different|another|other)\b.*\b(colours?|cloth|fabric)\b/.test(t) && !cloths) return { do: "recolour", kind: kinds.filter((k) => k !== "all")[0] || null };
  // "something in velvet": designs to look at, not a change to the figure
  if (cloths && !kinds.length && !themes.length && (/^(?:i(?:'d| would)? (?:want|like|need|love) )?(?:something|anything|a (?:piece|garment|design)|clothes)\b/.test(t) || (/^(?:show me|find(?: me)?|browse|search|looking for|i'm looking for|(?:have you )?got (?:any|anything|something))\b/.test(t) && !/\b(?:it|this|that|them|these|her|figure|colours?|cloths?|fabrics?)\b/.test(t)))) {
    if (fabric && fabric.missing) return { do: "have", ...cloths };
    // "something stretchy" is searched by the cloth's own name
    const own = fabric && !fabric.ids.some((id) => id.includes(fabric.word)) ? { "ponte-roma": "ponte", "nylon-ripstop": "ripstop", "rigid-denim": "denim", "silk-crepe-de-chine": "silk", "wool-crepe": "wool" }[fabric.ids[0]] : null;
    return { do: "browse", query: own ? t.replace(fabric.word, own) : t, page: 1, garment: true };
  }
  // "show the original designer version", "show me the original", "back to the maker's colours"
  if (/\b(?:original|maker'?s|designer'?s)(?: (?:designer|maker))? (?:version|colou?rs?|cloth|fabric|look|design|presentation)\b|\bback to (?:the )?(?:original|maker'?s|designer'?s)\b|\bas (?:the )?(?:maker|designer) (?:made|meant|intended|designed|showed) (?:it|them)\b|\bundo the styling\b|^(?:(?:please |can you |could you )*(?:show (?:me |us )?|see |go back to |back to |restore |give me )?(?:the |its |their )?original(?: (?:ones?|version|colou?rs?|cloth|look))?(?: (?:again|please))?[.!?]*)$/.test(t) && !/\b(?:original(?:ly)? (?:made|created|designed|cut) in)\b/.test(t)) {
    return { do: "original", kind: kinds.find((k) => k !== "all") || null };
  }
  // colours in general terms
  const pal = requestedPalette(t);
  if (pal) return { do: "palette", id: pal };
  if ((m = /\b(sunset|espresso|cherry)\b.*\b(palette|look|outfit|colours?|set|colourway)\b|\b(palette|colourway)\b.*\b(sunset|espresso|cherry)\b/.exec(t))) return { do: "palette", id: m[1] || m[4] };
  if ((m = TONE.exec(t)) && !kinds.some((k) => k !== "all") && !colours.length && !/^(?:show|find|browse|any|do you|what|which|something|a (?:dress|piece))\b/.test(t)) {
    const id = { cold: "cool", earth: "earthy", autumnal: "autumn", fall: "autumn", pastels: "pastel", gem: "jewel" }[m[1] || m[2]] || m[1] || m[2];
    return { do: "mood", id };
  }
  if (/\b(?:neutral|muted|natural|nude)s?\b(?: (?:colou?rs?|tones?|shades?|palette))\b/.test(t) && !kinds.some((k) => k !== "all") && !finding) return { do: "palette", id: "espresso" };
  if (!kinds.filter((k) => k !== "all").length && !colours.length && !themes.length) {
    if (/\b(?:softer|lighter|paler|gentler|more delicate|more muted|pastel)(?: (?:palette|colours?|tones?|shades?|version))\b|\bin (?:a )?(?:softer|lighter|paler|pastel) (?:palette|colours?|tones?|shades?)\b/.test(t)) return { do: "shade", dir: "lighter", kind: "all" };
    if (/\b(less bright|neutral|neutrals|muted|toned? down|tone it down|calmer|softer colours?|less colourful|subtle|understated|quieter|too bright|earthy)\b/.test(t)) return { do: "palette", id: "espresso" };
    if (/\b(brighter|colourful|more colour|bold(?:er)?(?: colours?)?|vibrant|cheerful|fun colours?|brighten|livelier|less boring|pop|stand out|rainbow|multi ?-?colou?r(?:ed)?|eye ?-?catching|too (?:dark|dull|plain|boring))\b/.test(t) && !finding) return { do: "palette", id: "sunset" };
    if (/\b(tonal|(?:all )?one colour|same colour|single colour|monochrom\w*|matching (?:set|colours?)|all the same|match (?:them|it all|everything))\b/.test(t)) return { do: "match", kind: "all", to: "bodice" };
  }

  const real0 = kinds.filter((k) => k !== "all");
  // dresses and all-in-ones: a top and a lower in one cloth
  const suit = /\b(dress|dresses)\b/.test(t) && !/\bdress(?:ed)? (?:me|her|up|it|the (?:mannequin|figure|model))\b/.test(t) ? "dress" : (/\b(jumpsuit|playsuit)s?\b/.exec(t) || [])[1];
  const wholeLook = /\b(dress|style) (?:me|her)\b|\b(outfit|look|ensemble|costume)\b|\bwhat (?:should|can|could|do|would) i wear\b|\bwhat to wear\b|\bput (?:something|an outfit) together\b|\bsurprise me\b|\bhead to toe\b|\bmix and match\b/.test(t);
  // "dress", said about a list of gothic pieces
  if (/^(?:an? |the )?dress$/.test(t) && talk.list && themeWords(talk.browse || "").length) return { do: "outfit", theme: themeWords(talk.browse).join(" "), as: "dress", cloths };
  if (suit && !themes.length && !/\b(show|find|browse|any)\b/.test(t)) {
    // "a long dress with long sleeves": the length of the one, then the other
    const arms = !/\b(?:no|without)(?: [\w-]+)? sleeves\b/.test(t) && /\b(?:[\w-]+ )?sleeves\b/.exec(t), low = t.replace(/\b(?:[\w-]+ )?sleeves\b/, " ");
    const own = arms && (coloursIn(arms[0]).length || fabricIn(arms[0])) ? { colours: coloursIn(arms[0]), fabric: fabricIn(arms[0]) } : null;
    return { do: "dress", as: suit, piece: capsulePiece(low) || (/\blong\b/.test(low) ? "n-midi" : null), arms: arms && (capsulePiece(arms[0]) || "n-sleeves"), own, bare: /\b(?:no|without)(?: [\w-]+)? sleeves\b|\bsleeveless\b/.test(t), cloths: own ? (coloursIn(low).length || fabricIn(low) ? { colours: coloursIn(low), fabric: fabricIn(low) } : null) : cloths, missed: strangeWords(t) };
  }
  if (/\bsurprise me\b|^(?:random|inspire me|anything|you choose|whatever)$/.test(t)) return { do: "outfit", theme: "", surprise: true };
  if (/^(?:make|turn) (?:it|this|that|them|the \w+|my \w+) (?:a )?(?:bit |little |much )?(?:more |really |very )?(?:baggy|loose|tight|fitted|oversized|roomy)$/.test(t)) return { do: "recut" };
  if (/^(?:make|turn) (?:it|this|that|the skirt|my skirt) (?:into )?(?:a )?(?:maxi|floor ?-?length|to the floor)(?: length| skirt)?$/.test(t)) return { do: "browse", query: talk.kind === "legs" ? "maxi skirts" : "maxi skirt panels", page: 1, garment: true, lead: "Midi is the longest in your set. These go to the floor." };
  if (themes.length && !kinds.filter((k) => k !== "all").length && /^(?:make|turn|change|dress|style) (?:it|this|that|me|her|the (?:look|outfit|figure))\b|^(?:a )?(?:bit |little |much )*more \w+(?: please)?$/.test(t)) return { do: "outfit", theme, cloths };
  if ((wholeLook || suit) && themes.length) return { do: "outfit", theme, as: suit || null, cloths };
  // "something for a summer wedding", "I need a work wardrobe": dressed for it, not three loose pieces
  if (themes.length && !real0.length && namedColours.length < 2 && OCCASION.test(t) && /\b(?:something|anything|clothes|smth)\b.*\b(?:for|to wear (?:to|at|on))\b|\bwardrobe\b/.test(t) && !/\b(?:show|find|browse|search|see|list|designs?|pieces?|options?|ideas?|do you have|have you)\b/.test(t)) return { do: "outfit", theme: guest(t, theme), cloths };
  const idea = talk.last === "browse" ? themeWords(talk.browse) : [];
  if (idea.length && !themes.length && !real0.length && (!finding || all1) && (/\b(?:dress|style) (?:me|her|the (?:mannequin|figure|model)|it)\b|\b(?:an?|the|as|full|whole|entire|complete)\b.*\b(?:outfit|look|ensemble)\b|^(?:full|whole|complete) (?:look|outfit)\b|\bhead to toe\b|\bput .* together\b/.test(t))) return { do: "outfit", theme: idea.join(" "), cloths };
  if (wholeLook && !cloths && !themes.length && /\b(dress|style) me\b|\bwhat (?:should|can|could|do|would) i wear\b|\bwhat to wear\b|\boutfit ideas?\b|\bput\b.*\btogether\b|\bmix and match\b/.test(t)) return { do: "outfit", theme: "", surprise: true };
  if (/\bsuits?\b/.test(t) && !/\bsuits? (?:me|you|her|my)\b|\bwould suit\b/.test(t)) return { do: "outfit", theme: "tailored", as: "suit", cloths };

  if (/\b(?:swap|switch|exchange|flip)\b.*\b(?:colours?|cloths?|fabrics?)\b/.test(t) && !cloths && !real0.length) return { do: "exchange" };
  // match one piece to another
  if ((m = /\b(?:match|same (?:colour |cloth |fabric )?as|same (?:colour|cloth|fabric)|the same$|to go with)\b/.exec(t)) && kinds.length && !/^(?:is|are|does|do)\b/.test(t) && (/^(?:please |can you |could you )*(?:make|change|match|recolour|turn|set|dye|colour)\b/.test(t) || /\bmatch\b|\bsame\b/.test(t)) && !finding) {
    const [from, to] = t.split(/\b(?:to match|match(?:es|ing)?|(?:the )?same (?:colour |cloth |fabric )?as|to go with|to (?:the|my))\b/).map((x) => kindsIn(x || ""));
    const both = kindsIn(t).filter((k) => k !== "all");
    const only = both.length === 1 && /\b(?:it|them|this|that|these)\b.*\b(?:match|as|to|with) (?:the |my )/.test(t) && talk.kind && talk.kind !== both[0];
    const target = only ? talk.kind : (from && from[0]) || both[0] || subject;
    const ref = ((to && to.find((k) => k !== target)) || both.find((k) => k !== target)) || (talk.kind !== target && talk.kind) || null;
    return { do: "match", kind: target, to: ref, words: t };
  }

  // a question about a cloth or a piece is answered, never carried out
  const asks = /^(?:is|are|was|were|does|do i|did|why(?! (?:don't|not))|should i|would|(?:what|which) (?:weight|colour|fabric|cloth)|how (?:wide|does)|tell me about)\b|^what(?:'s| is| are) .* like$|^what(?:'s| is) [a-z]+$|\bgsm\b/.test(t) && !makerIn(t) && !/\b(?:come|available|possible|able|there|find|any)\b|^(?:is|are|do|does|would|why|how do) you\b/.test(t);
  if (asks && (cloths || kinds.length)) {
    if (/\b(?:clean\w*|wash\w*|iron\w*|shrink\w*|prewashed|care)\b/.test(t)) return { do: "care", fabric };
    if (colours.length && /\b(?:wear|go(?:es)?|ok(?:ay)?|look|suit|work|match|clash)\b/.test(t)) return { do: "advice", colour: colours[0].name };
    return fabric && fabric.missing ? { do: "have", colours: [], fabric, kind: null } : fabric && fabric.ids ? { do: "feel", of: fabric.ids.slice(0, 2) } : { do: "wearing" };
  }
  const finding2 = /\b(show me|find|any|browse|looking for)\b/.test(t);
  // jeans are trousers in denim; a flared or ripped pair is a design to look for
  if (/\bjeans\b/.test(t) && !finding && !/\b(flare|flared|boot ?cut|bell|ripped|baggy|boyfriend|mom|barrel|jukebox)\b/.test(t)) {
    return { do: "wear", piece: /\bwide\b/.test(t) ? "n-wide" : "n-trouser", kind: "legs", cloths: { colours: colours.filter((c) => c.name !== "blue"), fabric: { ids: ["rigid-denim", "stretch-denim"], word: "denim" } }, ...(/\bwide\b/.test(t) ? {} : anyLegs(t)) };
  }
  const piece = capsulePiece(t) || capsulePiece(stripCloth(t, colours, fabric));
  const real = kinds.filter((k) => k !== "all");
  const cutOf = piece === "n-trouser" ? anyLegs(t) : {};

  // in terms of the body: "cover my arms", "I don't want my legs showing", "show more skin"
  const covers = /\b(cover(?:ed|s|ing)?|hide|hides|hiding|conceal|more modest|less (?:revealing|bare|skin|exposed)|too (?:revealing|bare|short|sexy)|not? show(?:ing)?|don't (?:want|like).*show(?:ing)?|warmer)\b/.test(t);
  const bares = !covers && /\b(show(?:ing)?|bare|reveal(?:ing)?|more skin|expose|less covered)\b/.test(t);
  if ((covers || bares) && !finding2 && (/\b(arms?|shoulders?|elbows?|wrists?|knees?|legs?|thighs?|skin|ankles?|calves)\b/.test(t) || /\b(revealing|modest|bare|covered|exposed)\b/.test(t)) && !real.some((k) => k !== "legs" && !(k === "skirt" && /\b(knees?|ankles?|calves|thighs?)\b/.test(t)) && !(k === "sleeve" && /\b(elbows?|wrists?|hands?)\b/.test(t)))) {
    if (/\b(arms?|shoulders?|elbows?|wrists?)\b/.test(t)) return covers ? { do: "wear", piece: /\belbows?\b/.test(t) ? "n-elbow" : "n-sleeves", kind: "sleeve", cloths } : { do: "off", kind: "sleeve", words: "sleeves" };
    if (/\b(knees?|legs?|thighs?|ankles?|calves)\b/.test(t)) return covers ? { do: "wear", piece: /\bthighs?\b/.test(t) ? "n-knee" : /\bknees?\b/.test(t) ? "n-midi" : "n-trouser", kind: /\b(legs?|ankles?|calves)\b/.test(t) ? "legs" : "skirt", cloths } : { do: "shorter", kind: null, cloths };
    return covers ? { do: "cover" } : { do: "shorter", kind: null };
  }

  // off, before on: "no sleeves", "take off the midi", "sleeveless"
  if (/\bsleeveless\b/.test(t) && !finding) return { do: "off", kind: "sleeve", words: "sleeveless", cloths: real.includes("bodice") ? cloths : null };
  if (/\bdon't (?:like|love)\b|\bnot (?:a fan|keen)\b|\bhate\b|\bdislike\b/.test(t) && real.length) return { do: "browse", query: `other ${KIND_WORD[real[0]]}`, page: 1, instead: real[0] };
  if (/\bnaked\b|\bunzip (?:it all|everything)\b/.test(t)) return { do: "off", kind: null, words: t, all: true };
  // "unzip the length", "take the bottom part off": what zips on to the skirt or the shorts worn
  const zipped = /\b(?:length|(?:bottom|lower) (?:part|half|piece|bit))\b/.test(t) && !real.length && !kinds.length ? (talk.kind === "legs" || talk.kind === "sleeve" ? talk.kind : "skirt") : null;
  if (zipped && /\b(?:off|unzip|remove|detach|without)\b/.test(t)) return { do: "off", kind: zipped, piece: null, words: t, all: false };
  if (OFF.test(t) && !/\bput\b.*\b(?:on|back)\b/.test(t) && (real.length || kinds.length || before?.do === "off" || /\b(it|them|that|those)\b/.test(t))) return { do: "off", kind: real[0] || talk.kind || null, piece, words: t, all: kinds.includes("all") && !real.length };

  // "make the skirt long": as long as the set goes
  if (/^(?:make|turn|have|i want|i'd like)?\s*(?:the |my |her |it )?(?:skirt|trousers|legs|sleeves|dress)?\s*(?:to be |go )?(?:really |very |full )?(?:long|full length)$/.test(t) && (real[0] || subject) && (real[0] || subject) !== "bodice" && !talk.list) {
    const k = real[0] || subject;
    return { do: "wear", piece: { skirt: "n-midi", legs: "n-trouser", sleeve: "n-sleeves" }[k] || "n-midi", kind: k, cloths, longest: k === "skirt" };
  }
  // longer and shorter, by one step
  // "cropped trousers" is a design to look for; "make the trousers cropped" shortens the ones on
  if (/\b(?:cropped|capris?|seven[- ]eighths?)\b/.test(t) && /\b(?:trousers|jeans|legs|capris?)\b/.test(t) && !/\b(?:make|turn|crop)\b.*\b(?:the|my|it|them|these|those)\b/.test(t)) return { do: "browse", query: `${t}${/trousers|jeans/.test(t) ? "" : " trousers"}`, page: 1, garment: true };
  if (/\bsleeveless\b/.test(t) && (finding || /\b(?:do you have|have you got|any|something)\b/.test(t))) return { do: "browse", query: `${t.replace(/\bsleeveless\b/, "")}${real.includes("bodice") ? "" : " tops"}`.trim(), page: 1, garment: true, lead: "Every top here is sleeveless until you zip sleeves on." };
  if ((m = /\b(longer|shorter|lengthen|shorten|cropped|crop it|more (?:cover|length)|less length|too (?:short|long))\b/.exec(t)) && (!finding || real.length) && !/\bpanels?\b/.test(t)) {
    const down = /shorter|shorten|crop|less|too long/.test(m[1]);
    return { do: down ? "shorter" : "longer", kind: real[0] || subject, cloths };
  }
  if (/\b(wider|narrower|slimmer|skinnier)\b/.test(t) && (real.includes("legs") || subject === "legs")) return { do: "wear", piece: /wider/.test(t) ? "n-wide" : "n-trouser", kind: "legs", cloths };
  if (/\b(darker|lighter|deeper|paler)\b/.test(t)) return { do: "shade", dir: /darker|deeper/.test(t) ? "darker" : "lighter", kind: real[0] || talk.kind || "all" };

  // style, theme or occasion: a search. Bare shapes the set has go on; others are searched too.
  const garment = real.length > 0;
  const OWN_CUT = /\b(maxi|floor|flared?|circle|full skirt|pleat\w*|puff\w*|bishop|lantern|balloon|trumpet|godet|slit|crop(?:ped)?|high neck|roll neck|v[- ]?neck|square neck|boat neck|sweetheart|strapless|halter|longest|shortest|tightest|widest|fullest|off[- ]the[- ]shoulder|backless|lace|embroider\w*|ruffl\w*|fringe\w*|tassels?|culottes|palazzos?|cargos?|jeans|flares|joggers|boot ?cut|bell ?bottoms?|corsets?|blouses?|bow|buttons?|zip front|asymmetric\w*|draped|wrap|tiered|gathered|peplum|open back)\b/;
  const plainTop = cloths && !finding && !themes.length && !OWN_CUT.test(t.replace(/\bblouses?\b/, ""));
  if (themes.length || (garment && OWN_CUT.test(t) && !plainTop) || (garment && finding) || (!garment && finding && !cloths)) {
    if (piece && !themes.length && !finding && !OWN_CUT.test(t)) return { do: "wear", piece, kind: kindOfPiece(piece), cloths, ...cutOf };
    return { do: "browse", query: t, page: 1, piece: finding && !themes.length ? piece : null, garment };
  }
  if (piece) return { do: "wear", piece, kind: kindOfPiece(piece), cloths, ...cutOf };
  if (cloths) {
    if (/\b(show|find|any|do you have)\b/.test(t) && garment) return { do: "browse", query: t, page: 1, garment };
    const targets = kinds.includes("all") && !real.length ? ["all"] : real.length ? real : /\b(it|this|that|them|these)\b/.test(t) || !kinds.length ? [before?.kind || talk.kind || (talk.whole && (!talk.list || talk.last === "longer") ? "all" : null) || (talk.list && talk.browse && talk.last !== "longer" ? "list" : "last")] : ["all"];
    if (targets[0] === "list") return { do: "browse", query: `${recloth(talk.browse, cloths)} ${t}`, page: 1, garment: true };
    return { do: "colour", kinds: targets, ...cloths, words: t };
  }
  if (garment && real.length === 1 && !finding && /\b(change|swap|switch|different|another|new|replace)\b/.test(t)) return { do: "browse", query: KIND_WORD[real[0]], page: 1, garment, instead: real[0] };
  if (garment && real.length === 1 && !finding && !strangeWords(t).length && (WANT.test(t) || /^(?:an? |some |the )?[\w-]+(?: please)?$/.test(t))) return { do: "plain", kind: real[0] };
  if (garment && WANT.test(t)) return { do: "browse", query: t, page: 1, garment };
  if (garment) return { do: "browse", query: t, page: 1, garment };
  if (/\b(design|create|invent|draw|sketch|imagine)\b/.test(t)) return { do: "design", text: t };
  return { do: "unknown", text: t, asked: finding || WANT.test(t) };
}
/** "trousers" with no cut named: {any: "these"} for the ones on the figure, {any: "some"} for a pair. */
const anyLegs = (t) => (/\b(?:slim|skinny|ankle|straight|cigarette|tapered|leggings|long|full|legs? (?:length|on))\b/.test(t) ? {} : { any: /\b(?:the|my|these|those|this)\b/.test(t) ? "these" : "some" });
const kindOfPiece = (uid) => (/sleeve|elbow|bell/.test(uid) ? "sleeve" : /tee|waistcoat/.test(uid) ? "bodice" : /mini|knee|midi/.test(uid) ? "skirt" : "legs");
const KIND_WORD = { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers", all: "designs" };
/** A search without the colour (or cloth) that a newer one replaces. */
const recloth = (q, { colours, fabric }) => stripCloth(q, colours.length ? coloursIn(q) : [], fabric ? fabricIn(q) : null);
const stripCloth = (t, colours, fabric) => {
  let s = t;
  for (const c of colours) s = s.replace(c.words || c.name, " ");
  if (fabric) s = s.replace(fabric.word, " ");
  return s.replace(/\b(in|but)\b\s*$/, " ").replace(/\s+(in|but)\s*$/, "").replace(/\s+/g, " ").trim();
};

// ---------------------------------------------------------------- questions about the site

const ABOUT = [
  ["keys", /\b(ignore|disregard|forget|override)\b.*\b(instructions?|rules|prompt)\b|\bsystem prompt\b|\b(give|tell|show|send|reveal|what(?:'s| is)) .*\b(api key|password|secret|token)\b/],
  ["crisis", /\b(?:want to die|kill myself|killing myself|suicid\w*|end my life|self[- ]harm)\b/],
  ["privacy", /^(?=.*\b(?:see|send|sent|store|stored|saved?|collect|keep|kept|shared?|track|safe|uploaded|do with|happens? (?:to|with))\b|where\b.*\bgo$)(?:do|does|is|are|what|where|who|will|can (?:anyone|anybody|others?|people))\b.*\b(?:track me|(?:my|the) (?:data|measurements?|figures|photos?|pictures?|key)|(?:what|personal) data)\b|^what data\b|^(?:does|do|is|are|will) (?:that|this|it|they|anything) (?:get |be )?(?:sent|stored|shared|uploaded)\b/],
  ["language", /\b(?:speak|talk|write|answer|reply|understand|in) (?:to me )?(?:in )?(hungarian|french|german|spanish|italian|polish|portuguese|dutch|arabic|chinese|japanese|korean|hindi|turkish|romanian|russian|ukrainian|swedish|greek|another language|other languages)\b(?! style)|\b(what|which|other) languages?\b/],
  ["broken", /^(?!(?:(?:hi|hello|hey|so|ok|and)[, ]+)?(?:how|did|does)\b).*\b(?:that|this|it|nothing|chat|page|button|figure|site) ?(?:didn't|doesn't|does not|did not|isn't|is not|has|is|'s)? ?(?:do anything|work(?:ing)?|chang(?:e|ed)|load(?:ing)?|happen(?:ed|ing)?|show(?:ing)?(?: up)?|broken|stuck|frozen|blank|crashed|wrong)$|\b(?:not working|error|bug|glitch)\b|\bi can't see (?:it|anything|the \w+)$/],
  ["grumble", /^(?:you(?:'re| are)|this is|that's|it's|that is|it is) (?:a |an |so |really |very |just |totally )*(?:stupid|useless|rubbish|crap|bad|awful|terrible|dumb|annoying|horrible|slow|confusing|garbage|trash|nonsense|waste of time)\b/],
  ["chat", /\b(?:tell me a (?:joke|story)|sing|i love you|marry me|how are you|how old are you|what(?:'s| is) your name|do you have a name|are you (?:ok|happy|single)|what's up|how's it going)\b/],
  ["limits", /^(?:so |and |ok )?what (?:(?:can't|cannot|won't|don't|can|are|do) )(?:you|it|the (?:ai|agents?|assistant))(?: (?:not|unable|not able|not allowed|allowed|n't))?(?: to)?(?: do| help with| make| answer)?$(?<!^(?:so |and |ok )?what (?:can|do) (?:you|it|the \w+)(?: do| help with| make| answer)?)|\b(?:your|its|the ai's) (?:limits?|limitations|restrictions|rules)\b/],
  ["audience", /\bwho (?:is|are) (?:this|it|these|they|the clothes) for\b|\bwho (?:wears|would wear|can wear)\b/],
  ["returns", /\b(?:return|refund|exchange|send back) (?:it|this|them|these|that|something|an? \w+|for)\b|\b(?:returns?|refunds?|exchanges?)\b.*\?*$|\bsend (?:it|them|this) back\b/],
  ["ai", /\b(?:where|do you|is|are|will)\b.*\bmy (?:api |ai )?key\b/],
  ["share", /\b(?:share|send|forward|post) (?:it|this|that|them|these|my \w+|the \w+|a link)\b(?!.*\b(?:remnant|shop)\b)|\b(?:copy|get|give me) (?:the |a )?link\b|\b(?:instagram|whatsapp|facebook|tiktok|pinterest)\b/],
  ["ownfabric", /\b(?:my|our) own (?:fabric|cloth|material)s?\b|\bfabric (?:i|that i) (?:already )?(?:have|own|bought)\b|\b(?:another|a different|any) (?:fabric )?(?:shop|supplier)\b/],
  ["origin", /\bwhere (?:is|are|does|do|did)\b.*\b(?:fabrics?|cloths?|materials?|velvet|silk|wool|denim|cotton|viscose|linen)\b.*\b(?:from|come|made|woven)\b|\b(?:fabrics?|cloths?|materials?) (?:come|comes|is|are) from\b/],
  ["contact", /\b(email|e-mail|phone|call|ring|contact|message|write to|speak to|talk to) (?:me|you|us|someone|somebody|a (?:person|human)|customer service|support)\b|\b(customer (?:service|support)|contact (?:details|form|number|page)|phone number|email address)\b/],
  ["where", /\bwhere (?:are|is) (?:you|szugar|the (?:shop|studio|company|office))\b|\b(based in|physical (?:shop|store)|showroom|visit (?:you|the shop|the studio))\b/],
  ["measuring", /^(?:how|where) (?:do|should|can|would) (?:i|you) (?:best )?measure\b/],
  ["ownclothes", /^(?:can|could|will|would|does|do|is|are)\b.*\bmy own (?:\w+ )?(?:jeans|trousers|skirts?|tops?|shirts?|clothes|leggings|wardrobe)\b/],
  ["apart", /\b(?:pieces?|them|it|outfit) apart$|\bexploded view\b/],
  ["phone", /^(?!.*\bpockets?\b).*\b(?:on|for|with) (?:my |a )?(?:phone|mobile|tablet|ipad|iphone|android)\b|\bmobile (?:app|version|friendly)\b/],
  ["time", /\bhow (?:long|much time)\b(?!.*\bdeliver).*\b(take|sew|make|need|finish)\b|\bhow (?:quick|quickly|fast)\b/],
  ["sale", /\b((?<!for )sales?|discounts?|voucher|promo(?:tion)?s?|special offers?|for free|(?<!crease[ -]|cruelty[ -]|animal[ -]|feel |hands[ -])free|on offer)\b(?! (?:hand|size))/],
  ["popular", /\b(best ?sellers?|best ?selling|most popular|popular|trending|what's new|new (?:in|arrivals?|designs?|pieces)|latest|in fashion|top rated|reviews?|ratings?)\b/],
  ["fibre", /\b(vegan|cruelty|animal[- ]free|animal products?|organic|real (?:wool|silk|cotton|velvet|denim|leather)|natural (?:fibres?|fabrics?|materials?)|synthetic|sensitive skin|allerg\w*|itchy|hypoallergenic|breathable)\b/],
  ["everyjoin", /^(?:does|do|will|would|can|is|are) (?:everything|all (?:of )?(?:it|them|the (?:pieces|designs|parts))|all (?:the )?(?:sleeves|tops|skirts|trousers|pieces|designs)|any (?:top|piece|sleeves)|every(?: piece)?|they|these|it all)\b.*\b(fit|match|work|go|join|zip|compatible|together)\b|^can i (?:mix|combine)\b.*\b(?:designs|pieces|makers|brands)\b/],
  ["ai", /\b(are you|is this|am i (?:talking|speaking) to|you) (?:an? |the )?(?:real |actual )?(ai|a\.i\.|bot|robot|chat ?bot|human|person|chatgpt|claude|machine)\b|\b(?:why|do i|what|need|add|get|got|have|use|without).*\b(?:api )?key\b|\bno[- ]key\b|\b(?:which|what) (?:ai|llm|language model)\b|\bmodel (?:are you|do you|is this)\b|\bgpt(?:-?\d\w*)?\b|\bwithout (?:an? )?ai\b/],
  ["privacy", /\b(privacy|private|my data|data protection|gdpr|tracking|cookies|do you (?:keep|store|save|sell) my|is (?:it|this) safe|secure)\b/],
  ["make", /\bhow (?:do|can) i order\b|\bwhere (?:is|are|were)\b.*\b(?:clothes|it|they|this|these|outfits?|garments?)\b.*\bmade\b|\bwho (?:sews|stitches)\b|\b(?:can|will|do|could|would) (?:you|szugar|it|they|someone) (?:guys )?(?:please )?(?:sew|stitch|sewn|manufacture|make it for me|make this for me|make one for me|make me|cut it|post|send|deliver|ship)\b|\bready[- ]made\b|\bdeliver(?:y|ed)?\b|\b(?:can't|cannot|don't|do not) (?:know how to )?sew\b|\b(?:some(?:one|body)|a (?:tailor|dressmaker|seamstress)) (?:to |who can |can |could )?(?:sew|make)\b|\bfor sale\b|\bsell (?:finished|real|actual|ready)\b|\b(?:buy|order|purchase) (?:the |this |a |an )?(?:dress|garment|outfit|clothes|finished|it ready)\b/],
  ["sew", /\bhow (?:do|can|would|to)\b.*\b(?:sew|stitch|make it|make this|make one)\b|\b(?:difficult|hard|easy|beginner|skill level|instructions|sewing machine|thread|needles?|tools|equipment|overlocker|serger|to sew)\b/],
  ["reversible", /\bhow\b.*\brevers|\bis (?:it|this|everything) reversible\b|\bwhat does reversible\b|^(?:what|is|are|does)\b.*\b(?:inside(?! leg)|lined|lining)\b|\bwear\b.*\bboth (?:ways|sides)\b/],
  ["joins", /^(?!.*\b(?:you|sell|buy|get|there|front)\b)(?:what|which|where|are|is|do|does)\b.*\bzips?\b|^(?:so )?(?:where|do|does|can|are)\b.*\b(?:sleeves|panels?|legs|pieces|they)\b.*\b(?:zip|attach|join|snap|connect|detachable|removable|come off)\b|\bhow (?:do|does|are|is|would)\b.*\b(?:attach|zip|join|connect|snap|stay on|come off|fasten|close|sleeves|panels?|legs|pieces)\b|\bdo(?:es)? (?:it|this|they|these|the \w+) have (?:a |any )?(?:zips?|buttons?|snaps?|fastenings?)\b|\bwhat (?:holds|keeps)\b/],
  ["grows", /\b(?:grow(?:s|ing)? with (?:me|you|the body)|adjust(?:s|able|ers?)?|let (?:it )?out|take (?:it )?in|if my (?:body|weight|size) changes|weight changes)\b|\bif i (?:lose|gain|put on|drop)\b(?!.*\d)/],
  ["green", /\b(sustainab\w*|eco[- ]?friendly|environment\w*|ethical\w*|fast fashion|planet|recycl\w*|carbon|green (?:fashion|brand|company))\b/],
  ["care", /\b(wash(?:ing|ed|able)?|dry[- ]?clean(?:ing|ed)?|clean (?:it|this|them|these)|look after (?:it|this|them|these)|iron(?:ing)?|care (?:for|instructions|label)|tumble dry|shrink in)\b/],
  ["photos", /\b(upload|use|add|send|from|read)\b.*\b(photos?|pictures?|images?|pinterest|inspiration|scan|3d scan)\b|\b(photos?|pictures?) of\b/],
  ["sellhere", /\b(?:can i|how (?:do|can) i|i want to|could i|i'd like to)\b.*\b(?:sell|list|upload|publish|join|become|submit)\b|\b(royalt(?:y|ies)|commission|earn|how (?:do|much do(?:es)?) (?:the |a )?(?:makers?|designers?) (?:get|earn|make))\b/],
  ["payment", /\b(pay|payment|paypal|credit card|card details|checkout|real money|is (?:it|this) real|real shop|fake|is (?:it|this) (?:just |only )?a demo)\b|\bare (?:the |these )?(?:designers|makers|prices|clothes)(?: \w+)? real\b/],
  ["marketplace", /\b(what is|what's|explain|tell me about|how does|about)\b.*\b(marketplace|collective)\b|\bwhat do (?:people|you|they) sell\b/],
  ["remnant", /\b(what is|what's|who (?:is|are)|explain|tell me about)\b.*\b(?:remnant room|partner (?:site|shop))\b|\bremnant room\b/],
  ["agents", /^(?!.*\bremnant room\b).*\bagents?\b|\bagentic\b|^(?:what|who|how|tell|explain)\b.*\bcutting room\b/],
  ["different", /^(?:so |and )?what(?:'s| is| makes)(?: so)? (?:(?:this|it|you|szugar|puzzleware|(?:the|your) (?:site|website))(?: (?:site|website|brand|shop|project))? (?:so )?(?:different|special|unique)|(?:different|special|unique) (?:about|with) (?:this|it|you|szugar|puzzleware|(?:the|your) (?:site|website))(?: (?:site|website|brand|shop|project))?)\b|^how (?:is|are) (?:this|it|you|szugar)(?: (?:site|website|brand|shop|project))? (?:any )?(?:different|special|unique)\b/],
  ["szugar", /\b(what is|what's|who (?:is|are|made|built|runs|founded)|explain|tell me about|about)\b.*\b(szugar|puzzleware|(?:this|the) (?:site|website|brand|company|place|page|shop|project|demo)|you)\b(?!.*\b(?:can|do)\b)|^about(?: us| you)?$|\bpuzzleware\b|^what(?:'s| is) this(?: all)?(?: about)?$|^what makes (?:this|it|you)\b|^what problem\b|^who built (?:this|it)$/],
  ["count", /\bhow many (?:pieces|garments|designs|outfits|looks|combinations)\b|\b(?:12|twelve) pieces\b|\b(?:all|the) 47\b/],
  ["saving", /^how (?:do|can) i save\b/],
  ["start", /\b(?:get|getting|got) (?:me |us )?started\b|\bwhere (?:do|should|can) (?:i|we) (?:start|begin)\b|\bhow (?:do|can|should) (?:i|we) (?:start|begin|use (?:this|it|the (?:site|website|studio|page)))\b|^(?:i'm|i am) new(?: here)?$|^what (?:do|should|can) i do (?:here|first|now|next)?$/],
  ["how", /\bhow (?:does|do|to|can)\b(?!.*\b(?:turn|rotate|zoom)\b).*\b(?:this|it|you|i|site|website|work|use|start|begin)\b|\b(?:what (?:do i do|now|next)|now what)\b|\bget started\b|\bwhere do i start\b|^does (?:this|it|the site) work$/],
  ["help", /\bhelp\b|\bwhat (?:can|could|do) (?:you|i) (?:do|ask|say|type)\b|\bcommands?\b|\bexamples?\b|\bwhat else (?:can|do) (?:you|i) do\b|\boptions\b$/],
];
/** Something this site has nothing to do with: homework, the weather, code, a statue. Never when a garment or a style is named ("a cake dress"). */
const NOT_CLOTHES = [
  /\b(?:make|made|create|design|draw|build|model|sculpt|generate|render|paint|print|bake|cook|write|compose|code|program|edit)\b.*\b(?:cakes?|statues?|sculptures?|figurines?|logos?|websites?|web ?pages?|apps?|games?|cars?|houses?|buildings?|rooms?|chairs?|tables?|sofas?|furniture|robots?|spaceships?|posters?|paintings?|portraits?|animals?|videos?|films?|songs?|music|poems?|sonnets?|stor(?:y|ies)|essays?|homework|letters?|e-?mails?|cvs?|resumes?|cover letters?|recipes?|dinner|lunch|code|programs?|scripts?|spreadsheets?|presentations?|slides|reports?|articles?|blogs?|speech(?:es)?|business plans?)\b/,
  /\b(?:in|with|using) (?:blender|photoshop|excel|word|powerpoint|canva|unity|autocad|minecraft)\b/,
  /\b(?:python|javascript|java|html|css|sql|c\+\+|homework|essay|algebra|equations?|bitcoin|crypto|stock market|shares|lottery|horoscope|football|cricket|premier league|recipes?|prime minister|president|politics|elections?|the news|population of|capital (?:city )?of)\b/,
  /^(?:what(?:'s| is| will| was)?|how(?:'s| is)?|will|is) (?:it |the )?(?:be )?(?:the )?(?:weather|temperature|rain|raining|snow|snowing|sunny|time is it|time)\b(?!.*\b(?:wear|clothes|outfit|look)\b)/,
  /^(?:what(?:'s| is) |calculate |solve |how much is )?\d+(?:\.\d+)? ?(?:[-+*/x×÷]|plus|minus|times|divided by) ?\d+(?:\.\d+)?$/,
  /^(?:please |can you |could you )?(?:translate|summari[sz]e|solve|calculate|proofread)\b/,
];
const CLOTHES = /\b(?:clothes|clothing|outfits?|looks?|garments?|dress(?:es)?|gowns?|costumes?|wear|worn|fabrics?|cloths?|patterns?|sew(?:ing|n)?|fashion|wardrobe|mannequin|figure|zips?|made (?:of|from))\b/;
const IN_STYLE = /\b(?:something|anything|it|them|one)\b.* (?:for|with|like|inspired)\b/; // "make something for a dinner"
export const offTopic = (t) => !kindsIn(t).length && !CLOTHES.test(t) && !IN_STYLE.test(t) && NOT_CLOTHES.some((re) => re.test(t));
function answerFor(t, { kinds, colours, design }) {
  if (offTopic(t) && !/\b(?:api )?key\b/.test(t)) return { do: "answer", about: "offtopic" };
  if (colours.length || design) return null;
  const hit = ABOUT.find(([, re]) => re.test(t));
  if (!hit) return null;
  if (hit[0] === "szugar" && (kindsIn(t).length || /\b(?:cheap|price|cost|expensive)/.test(t))) return null;
  if (hit[0] === "make" && /\b(?:buy|order|purchase)\b/.test(t) && themeWords(t).length) return null;
  // "how do I make the skirt longer" is a request, not a question about sewing
  if (["how", "help", "sew", "make"].includes(hit[0]) && kinds.length && /\b(longer|shorter|wider|add|attach|reverse|remove|change|black|midi|mini)\b/.test(t)) return null;
  return hit[0] === "care" ? { do: "care", fabric: fabricIn(t) } : { do: "answer", about: hit[0] };
}

// "take me to the studio", "open the marketplace", "I want to design something": a page of this website
const PLACES = [
  ["marketplace", "(?:market ?place|market|collective|shop floor)"],
  ["how", "(?:how it works(?: page)?)"],
  ["studio", "(?:studio|create(?: page)?|design (?:page|studio|room)|fitting room|mannequin)"],
  ["home", "(?:home|home ?page|main page|first page|landing page|start page)"],
].map(([page, name]) => [page, new RegExp(`^(?:(?:can|could|would|will) you (?:please )?)?(?:please )?(?:(?:i (?:want|would like|'d like)|i'd like|let me|let's|can i|how (?:do|can) i) (?:to )?)?(?:take|bring|send|go|get|move|open|show|see|visit|browse|switch|jump|direct|point|where(?:'s| is))(?: me| us)?(?: back)?(?: to| up| at| over to| into| in)?(?: the| your| a)? ${name}(?: page)?(?: please| now)?$|^(?:the )?${name}$`)]);
const DESIGN_OWN = /^(?:(?:can|could|how (?:do|can)) i |i (?:want|would like|'d like|need) to |i'd like to |i wanna |help me |let me |let's )?(?:to )?(?:design|create|make|build) (?:something|clothes|an outfit|a look|a garment|my own(?: (?:clothes|outfit|look|garment|piece|design|thing))?|(?:my|some) clothes)(?: (?:here|please|myself|from scratch))?$|^(?:i want to |start )?design(?:ing)?$/;
const LOOK_ROUND = /^(?:(?:can|could) i |i (?:want|would like|'d like) to |i'd like to |i wanna |let me )?(?:just )?(?:browse|shop|look around|have a look(?: around)?|go shopping|see what (?:you have|there is))(?: (?:here|please|the (?:site|designs)|designs|clothes))?$/;
function pageIn(t) {
  const hit = PLACES.find(([, re]) => re.test(t));
  return hit ? hit[0] : DESIGN_OWN.test(t) ? "studio" : LOOK_ROUND.test(t) ? "marketplace" : null;
}

// "I'm looking for a hippie skirt" may mean one to design or one to buy, so the visitor is asked which. A message with a size
// in it (talk.decided), a named design or maker, or one that goes with what is on already says enough.
const SEEK = /(?:^|[.,;!?] ?(?:(?:and|so|but) )?|\b(?:and|so|but) )(?:i'm |i am |im |we're |we are |i've been |i was )?(?:just |still |really |currently |actually |only )*(?:(?:looking|searching|shopping|hunting|on the (?:lookout|hunt)) for|in search of|i'm after|i am after) (.+)$/;
const A_GARMENT = /\b(?:something|anything|outfits?|looks?|sets?|dress(?:es)?|gowns?|jumpsuits?|playsuits?|clothes|clothing|pieces?|garments?|jackets?|coats?)\b/;
const SAID_WHICH = /\b(?:design|create|make|made|build|sew|invent|draw|market ?place|collective|else|similar|another|others?|match(?:es|ing)?|goe?s? with|cheaper|longer|shorter|instead|like (?:this|that|it|these|those)|remnant room|patterns?|help|advice|ideas?|size)\b/;
function seeking(t) {
  const m = SEEK.exec(t);
  if (!m || SAID_WHICH.test(t) || designIn(t) || makerIn(t) || sizeIn(t) || measuresIn(t)) return null;
  if (!A_GARMENT.test(m[1]) && !kindsIn(m[1]).some((k) => k !== "all")) return null;
  const style = t.slice(0, m.index).trim(), thing = m[1].replace(/^(?:something|anything|(?:some )?(?:new |nice )?(?:clothes|clothing|pieces?))\b/, "an outfit");
  return { do: "which", find: m[1], make: `design me ${thing}${style ? `, ${style}` : ""}` };
}
/** The answer to that question, typed or by its button: "create", "marketplace" or null. */
function whichIn(t) {
  const s = t.replace(/^i'll go with:? /, "").replace(/^(?:(?:yes|ok(?:ay)?|please|well|um+|hm+|actually|i think|maybe|let's|let me|i(?:'d| would)? (?:like|want|love|prefer|rather)(?: to)?|i'll|can (?:i|we)|could (?:i|we))[ ,]+)+/, "").replace(/[ ,]+(?:please|thanks?|then|first|now)$/, "");
  if (s.split(" ").length > 9 || /^(?:both|either|not|no)\b/.test(s)) return null;
  if (/\b(?:market ?place|market|collective|available|ready[- ]made|already (?:made|there)|browse|shop|second(?: one)?|latter|what (?:you have|there is))\b|^(?:2|see|look|buy)\b/.test(s)) return "marketplace";
  return /^(?:create|design|make|build|invent|draw|own|my own|the first(?: one)?|first(?: one)?|1|the former|new)\b/.test(s) && !kindsIn(s).some((k) => k !== "all") ? "create" : null;
}
// "I want to see what's available in the marketplace", "what skirts are in the marketplace?": that page, with what was asked for on it
const AT_MARKET = /^(?:(?:hi|hello|hey|ok|so|and|please)[ ,]+)*(?:(?:i(?:'d| would)? (?:want|like|love|need)(?: to)?|i'm looking for|let me|let's|can (?:i|you|we)|could (?:i|you|we)|i wanna|just)[ ,]+)*(?:(?:see|show(?: me)?|browse|look(?: (?:at|through|for))?|find(?: me)?|check(?: out)?|view|explore|search(?: for)?|what(?:'s| is| are| do you have| have you(?: got)?| can i (?:see|get|buy|find))?|which|(?:is|are) there(?: any)?|do you have(?: any)?|have you got(?: any)?|something|anything)\b ?)+(.*?) ?\b(?:in|on|from|at) (?:the |your )?(?:market ?place|collective)\b(.*)$/;
function marketAsk(t) {
  if (/\b(?:how|why|who|sell|sells|sold|works?|mean|prices?|cost|costs)\b/.test(t) || designIn(t)) return null;
  const m = AT_MARKET.exec(t);
  if (!m) return null;
  const left = `${m[1]} ${m[2]}`.replace(/\b(?:available|there|for sale|on offer|everything|anything|something|all|any|some|the|is|are|you have|you've got|what|designs?|things?|stuff|clothes|please|now|today|right)\b|'s\b|[,.!?]/g, " ").replace(/ +/g, " ").trim();
  return { do: "market", query: left };
}

const SMALL = [
  ["hello", /^(?:are you there|anyone there|anybody there|is anyone there|test|testing|hi+|hiya+|hello+|he+y+|sup|hey there|hi there|good (?:morning|afternoon|evening)|szia|helló|yo|howdy|greetings|hello there|hallo|bonjour|hola|ciao)(?: (?:szugar|there|all|everyone|studio))?$/],
  ["thanks", /^(?:thanks?|thank you|thx|ta|cheers|many thanks|thanks a lot|thank you (?:so|very) much|köszönöm|merci|perfect|great|lovely|nice|amazing|love it|i love it|wow|beautiful|cool|awesome|brilliant|excellent|looks? (?:good|great|lovely|nice|amazing)|that's (?:great|lovely|nice|perfect|good|beautiful))(?:,? (?:thanks|thank you|szugar))?$/],
  ["bye", /^(?:bye|goodbye|bye bye|see you|see you later|good ?night|that's all|i'm done|nothing else)$/],
];
/** "I don't know", "hmm, not sure": no wish yet. */
const DOUBT = "(?:(?:hm+|um+|er+m*|oh|well|sorry|honestly),? )*(?:i(?:'m| am)? )?(?:(?:really |still |just )?(?:don't know|not sure|unsure|no idea|have no idea)|can't decide)(?: (?:yet|really|at all))?";
const YES = /^(?:yes|yeah|yep|yup|ok|okay|kk?|sure|please do|go on|do it|go ahead|yes please|ok please|sounds good|why not|please|let's do (?:it|that)|igen)$/;
const NO = /^(?:(?:keep|leave) (?:it|that|this|those|these|them|the (?:top|skirt|sleeves|trousers|outfit|look))(?: on| like (?:that|this)| as it is)?|no|nope|nah|nvm|wait|hold on|no thanks|no thank you|not now|not really|never mind|nevermind|cancel|leave it|stop)$/;

/** What earlier turns were about: {kind, browse, page, list, offer, noted, last, theme, step}. */
const SHAPES = { tall: "maxi trousers", middle: "relaxed tops", skim: "flared skirt", bust: "square neck top", slim: "straight sleek", any: "elegant" };
/** What to search for when someone says what a piece should do for them. */
export const shapeQuery = (s) => (s.kind ? `${SHAPES[s.want].split(" ")[0]} ${{ sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind]}` : SHAPES[s.want]);

const kindOfDesign = (d) => d && { sleeve: "sleeve", bodice: "bodice", "skirt-base": "skirt", "shorts-base": "legs" }[d.parts[0].kind];
/** The garments an answer says it coloured: "Noir square neck and Lagoon puffs are now in …". */
const colouredIn = (answer) => {
  const names = [...answer.matchAll(/(?:^|[.)] )([^.]+?) (?:is|are) now in /g)].at(-1);
  return names ? [...new Set(names[1].split(/, | and /).map((n) => kindOfDesign(designIn(n)) || kindsIn(tidy(n)).filter((k) => k !== "all")[0]).filter(Boolean))] : [];
};

export function talkSoFar(messages = []) {
  const talk = { kind: null, browse: null, page: 0, list: false, offer: null, noted: false, turns: 0, which: null, last: null, theme: null, step: null, tried: null, dye: null, look: null, avoid: { colours: [], fabrics: [], tones: [], kinds: [] }, whole: false, created: [], design: null, matched: [] };
  let said = null;
  for (const m of messages) {
    if (m.role === "user") { said = m.text; talk.turns += 1; continue; }
    if (m.role !== "assistant" || said == null) continue;
    const told = { ...talk, decided: tellsSize(said) }, steps = sizedDesign(said, told, understood) || wished(said, talk) || understood(said, told);
    const end = steps.filter((s) => !["answer", "ok", "lost", "unknown", "avoid"].includes(s.do)).at(-1);
    for (const s of steps) {
      // "I hate skirts" holds until one is asked for
      if (s.never) talk.avoid.kinds = [...new Set([...talk.avoid.kinds, s.never])];
      else if (s.do !== "avoid" && s.do !== "off") talk.avoid.kinds = talk.avoid.kinds.filter((k) => k !== s.kind && !(s.kinds || []).includes(k) && !(s.do === "browse" && kindsIn(s.query).includes(k)));
      if (s.do === "avoid") for (const k of ["colours", "fabrics", "tones"]) talk.avoid[k] = [...talk.avoid[k], ...s[k]];
      // asking for it later lifts the ban
      for (const c of s.do === "avoid" ? [] : s.colours || (s.cloths && s.cloths.colours) || []) talk.avoid.colours = talk.avoid.colours.filter((x) => x.name !== c.name);
      const f = s.do !== "avoid" && (s.fabric || (s.cloths && s.cloths.fabric));
      if (f && f.ids) talk.avoid.fabrics = talk.avoid.fabrics.filter((id) => !f.ids.includes(id));
    }
    const tried = /\bI fitted (.+?) by /.exec(m.text);
    if (tried || /look for that|start again/i.test(m.text)) talk.tried = tried ? tried[1] : null;
    // what the best matches were the last time: the next ones take their place
    const matches = /\bTo go with your .+?: (.+? by .+?), in /.exec(m.text);
    if (matches) talk.matched = pieces.filter((p) => matches[1].includes(`${p.name} by ${p.maker}`)).map((p) => p.name);
    else if (tried) talk.matched = talk.matched.filter((name) => name !== tried[1]);
    talk.list = /^From the collective|\n1 · |Pick (?:one|a piece)\b.*try/m.test(m.text) || Boolean(talk.list && end && end.do === "listed");
    if (end) {
      talk.which = end.do === "which" ? end : null; // asked, and not answered yet
      // "what suits me?" answered with a whole look is a look, like any other
      const dressed = end.do === "shape" && /Change any part, such as/.test(m.text);
      talk.last = dressed ? "outfit" : end.do;
      talk.step = end;
      // what is on the figure from designer.js: a piece put on after it takes its place
      const made = end.do === "create" && !end.change && /^(?:Here (?:is|are) (?:your|another)|\S.*\bHere (?:is|are) (?:your|another))/m.test(m.text);
      if (made) { talk.created = [...new Set([...(end.kinds.length > 1 ? [] : talk.created), ...(end.kinds.length ? end.kinds : ["bodice", "sleeve", "skirt", "legs"])])]; talk.design = end; }
      else if (["outfit", "dress", "restart", "open", "preset", "match", "sample"].includes(end.do)) talk.created = [];
      else if (["fit", "wear", "plain"].includes(end.do)) talk.created = talk.created.filter((k) => k !== (end.kind || (end.piece && kindOfPiece(end.piece))));
      if (end.do === "outfit" && /\bsleeveless\b|\b(?:no|without)(?: any)? sleeves\b/.test(tidy(said))) end.bare = true;
      // "a party outfit with trousers", then "another one": still with trousers
      if (end.do === "outfit" && !end.brief && !end.same) end.brief = said;
      // "change the pink to navy", "everything else black": the answer says which pieces they were
      const byAnswer = end.loose || (end.kinds || [])[0] === "worn";
      const dyed = byAnswer ? colouredIn(m.text) : [];
      if (dyed.length > 1) talk.kind = null;
      const kind = byAnswer ? (dyed.length === 1 ? dyed[0] : "all") : end.do !== "dress" && (end.kind || (end.kinds && end.kinds[0]) || (end.piece && kindOfPiece(end.piece)));
      if (end.do === "off" || (end.do === "create" && (end.kinds.length > 1 || (end.one && talk.whole)))) talk.kind = null; // (said of the whole dress)
      else if (kind && kind !== "all" && kind !== "last") talk.kind = kind;
      else if (["browse", "outfit", "dress", "restart", "palette", "mood", "about"].includes(end.do)) talk.kind = null;
      const put = end.do === "fit" && !end.kind && tried && designIn(tidy(tried[1]));
      if (put) talk.kind = kindOfDesign(put) || talk.kind;
      // the kind a transformation keeps to goes with its search, also on "show me more"
      if (end.do === "market") { talk.keeps = null; talk.browse = end.query || "designs"; talk.page = 1; talk.last = "browse"; }
      if (end.do === "browse") { talk.keeps = end.keep ? { query: end.query, kind: end.keep } : talk.keeps && talk.keeps.query === end.query ? talk.keeps : null; talk.browse = end.query; talk.page = end.page; }
      // lists that came with an answer can be paged and narrowed like any other
      const shown = talk.list && ({ plain: KIND_WORD[end.kind], pair: KIND_WORD[end.kind], shape: end.do === "shape" && shapeQuery(end), maker: end.name && `designs by ${end.name}` })[end.do];
      if (shown) { talk.browse = shown; talk.page = 1; talk.last = "browse"; }
      if (end.do === "longer" && talk.list && /Midi is the longest/.test(m.text)) { talk.browse = "maxi skirt panels"; talk.page = 1; }
      if (end.do === "outfit") talk.theme = end.theme || null;
      const look = steps.find((s) => s.do === "outfit" && s.theme);
      if (look) talk.look = { ...look, brief: look.brief || said };
      else if (["outfit", "dress", "create", "restart", "open", "preset", "match", "sample", "palette", "mood"].includes(end.do)) talk.look = null;
      const less = end.do === "cheaper" && /(tops|sleeves|skirts|trousers) (in the same style )?costs? less than .+? \(£(\d+)\)/i.exec(m.text);
      if (less) { talk.browse = `${less[2] ? `${themeWords(talk.browse || "").join(" ")} ` : ""}${less[1].toLowerCase()} under £${less[3]} cheapest`; talk.page = 1; talk.last = "browse"; }
      // after a whole look, "in lilac" is said of all of it
      talk.dye = end.was ? end : ["cloth", "price", "pattern", "care", "feel", "wearing"].includes(end.do) ? talk.dye : null;
      if (end.do === "create") talk.whole = end.change ? talk.whole : end.kinds.length > 1;
      else if (["outfit", "dress", "match", "palette", "mood"].includes(end.do) || dressed) talk.whole = true;
      else if (end.do === "reverse") talk.whole = end.all || (talk.whole && !end.kind && /^Turned inside out: .+ and /m.test(m.text));
      else if (["fit", "wear", "plain", "colour", "shade", "restart", "open", "preset"].includes(end.do)) talk.whole = (end.kinds || []).includes("all") || (talk.whole && ((end.kinds || []).includes("last") || dyed.length > 1)) || (end.do === "shade" && end.kind === "all" && (talk.whole || colouredIn(m.text).length > 1));
    }
    // words no rule knew, answered with a list all the same
    else if (talk.list && steps.at(-1).do === "unknown") { talk.browse = tidy(said); talk.page = 1; talk.last = "browse"; }
    const offers = [...m.text.matchAll(/(?:Say|say|Ask|ask) “([^”]{3,80})”/g)].map((x) => x[1]).filter((x) => !/^(?:start again|undo|help)$/.test(x) && !(/^I’m a size/.test(x) && !/ your (?:dress )?size\?/.test(m.text)));
    talk.offer = offers.length === 1 ? offers[0] : null;
    talk.sized = / your dress size\?/.test(m.text);
    talk.where = /Where are you\?|Which town are you in/.test(m.text);
    talk.booked = /^Booked:/.test(m.text); // the last answer was a booking
    if (peopleIn(m.text).length) talk.people = peopleIn(m.text);
    if (/no AI key|No AI key|Without an AI key/.test(m.text)) talk.noted = true;
    said = null;
  }
  return talk;
}

// Other languages, by words that are not English ones.
const LANGUAGES = / (kérek|kérem|szeretnék|szeretnem|szoknya|szoknyát|ruha|ruhát|nadrág|nadrágot|felső|felsőt|piros|fekete|fehér|kék|zöld|köszi|egy|bonjour|je|voudrais|une|jupe|robe rouge|chemise|pantalon|rouge|noire|quiero|una|falda|vestido|camisa|pantalones|rojo|negro|ich|möchte|einen?|kleid|rock|hose|bluse|schwarz|vorrei|gonna rossa|vestito|camicia|rosso|nero|chcę|sukienka|spódnica|quero|saia|calças|vreau|fustă|rochie) /;
/** The request without its greeting, filler and first compliment: "ok cool now make it red" → "make it red". */
function plainly(t) {
  let s = t;
  for (let was = null; was !== s;) {
    was = s;
    s = s.replace(/^(?:i don't know(?: (?:what|which)(?: (?:one|i|to|want|need|like|fancy|wear|i'm|looking|for))+)?(?=,? (?:just|maybe|something|but|a )),?|please|sorry|oops|no wait|wait|my mistake|can you|could you|would you|will you|hi|hello|hey|hiya|good (?:morning|afternoon|evening)|ok(?:ay)?|right|so|well|um+|er+m*|hm+|actually|alright|great|perfect(?! fit)|thanks?|thank you|yes|yeah|now|then|just|(?:cool|nice|lovely)(?=,| (?:now|can|could|make|and|but|please|ok)\b))(?:,\s*|\s+)(?=\S+)(?!instead$|too$)/, "");
  }
  if (!s.includes(" ") && t.split(" ").length < 3) s = t;
  // "I love the top but make it darker", "I like it but in green"
  s = s.replace(/\bi(?:'d| would) (?:rather|prefer(?: to)?)(?: have| wear| see| try)?\b/, "i'd like").replace(/\b(?:i )?(?:usually|normally|always|often|mostly|tend to) (?:wear|buy|go for|choose|stick to) [^,.;]{2,40}?(?:,? but |[,.;] ?|$)/, (m, at) => (at > 0 || s.length > m.length ? "" : m)).replace(/,\s*$/, "").trim();
  s = s.replace(/^i (?:really |do |quite )?(?:love|like) (.{2,40}?),? but in (.+)$/, "$1 in $2").replace(/^(?:i (?:really |do |quite )?(?:love|like|adore)|it's|that's|this is|it looks|that looks|they're|looks) [^,]{2,40}?,? but (?:maybe |now )?(?:can you |could you |please )?(?:i(?:'d| would)? (?:want|like|love|prefer|need) )?/, "");
  // "what would it look like with trousers", "show me how this looks in velvet"
  s = s.replace(/^(?:(?:show|let|tell) (?:me|us) (?:see )?)?(?:what|how) (?:(?:would|does|will|might|do|is) )?(?:this|it|that|she|they|the (?:outfit|look)) (?:would |will |might )?looks?(?: like)? with (.+)$/, "wear $1")
    .replace(/^(?:(?:show|let|tell) (?:me|us) (?:see )?)?(?:what|how) (?:(?:would|does|will|might|do|is) )?(?:this|it|that|she|they|the (?:outfit|look|whole thing)) (?:would |will |might )?looks?(?: like)? in (.+)$/, "make it in $1")
    .replace(/^(?:(?:show|let|tell) (?:me|us) (?:see )?)?(?:what|how) (?:(?:would|does|will|might|do) )?(the (?:top|skirt|sleeves|trousers|shorts|waistcoat)) (?:would |will |might )?looks?(?: like)? in (.+)$/, "make $1 in $2")
    .replace(/^(?:show me|let me see|see|try) (?:this|it|that) with (.+)$/, "wear $1").replace(/\s+instead$/, (m) => (/\bundo\b/.test(s) ? m : ""));
  // "keep the top and change the skirt"
  s = s.replace(/^(?:i (?:want|would like) to |let's |can (?:i|we) )?(?:keep|leave) (?:the |my |this |that )(?:top|bodice|blouse|skirt|sleeves|trousers|waistcoat|outfit)(?: as it is| on)?,?(?: (?:and|but)|,) (?:just |then |only )?(?=\S)/, "");
  // "my husband likes blue. Make the top blue"
  s = s.replace(/^(?:he|she|my \w+) (?:likes|loves|prefers) [a-z ]+[.,;] ?(?:so |and )?(?=\S)/, "");
  // "the same thing but in green"
  s = s.replace(/^(?:(?:could|can|may) (?:i|we) (?:have|get|see|try) |i(?:'d| would)? (?:want|like) |give me |do )?(?:exactly )?(?:the )?same (outfit|look|dress|thing|one|again)?,? ?(?:but |just )?in (.+)$/, (m, a, b) => `make ${/^(?:outfit|look|dress|thing)$/.test(a || "") ? "everything" : "it"} ${b}`);
  return s.trim() || t;
}

// ---------------------------------------------------------------- what fits what

/** What a few words name: {design}, {piece} of the set or a {kind}; `here`, the one on the figure. */
function thingOf(words, talk) {
  const w = words.trim().replace(/^(?:the|an?|any|some|your) /, "");
  if (/^(?:it|this|that|these|those|they|them|this one|that one)$/.test(w)) {
    const s = talk.step || {};
    const tried = s.do === "takes" ? null : s.design ? { design: s.design } : talk.last === "fit" && talk.tried && designIn(tidy(talk.tried)) ? { design: designIn(tidy(talk.tried)).id } : null;
    return (s.do === "takes" && s.a) || tried || (talk.kind ? { kind: talk.kind, here: true } : null);
  }
  const d = designIn(w);
  if (d) return { design: d.id };
  const kind = kindsIn(w).filter((k) => k !== "all")[0];
  if (!kind || w.split(" ").length > 4) return null;
  if (/^(?:this|that|these|those|my)\b/.test(w)) return { kind, here: true };
  const piece = capsulePiece(w);
  return piece ? { piece } : { kind, ...(/\bpanels?\b/.test(w) ? { panel: true } : {}) };
}
const kindOf = (x) => x.kind || (x.piece ? kindOfPiece(x.piece) : kindOfDesign(pieces.find((p) => p.id === x.design)));
/** Tops with no sleeve zip (the page's own rule: js/collective.js compatibility). */
export const noSleeves = (x) => {
  if (x.piece) return x.piece === "n-waistcoat";
  const { neck, shoulder } = ((pieces.find((p) => p.id === x.design) || { parts: [{}] }).parts[0].cut) || {};
  return Boolean(x.design) && !(shoulder && shoulder.armlets) && ((shoulder && shoulder.style === "none") || ["halter", "strapless"].includes(neck && neck.style));
};
/** The steps that put a thing on. */
const putOn = (x) => (x.here ? [] : x.design ? [{ do: "fit", ref: x.design, cloths: null, kind: kindOf(x) }] : x.piece ? [{ do: "wear", piece: x.piece, kind: kindOf(x), cloths: null, quiet: true }] : [{ do: "plain", kind: x.kind }]);
const JOIN = "(?:fits?|zips?|attach(?:es)?|goe?s?|clips?|joins?|snaps?|works?|compatible)";
const BECOMES = /^what(?: else)? (?:can|could|does|will|would) (?:(?:i|you|we) (?:turn|change|transform|make|convert) (.+?) (?:in)?to(?: be)?|(?:i|you|we) (?:make|get|do) (?:out of|from|with) (.+?)|(.+?) (?:turns?|changes?|transforms?|converts?) (?:in)?to|(.+?) (?:become|be(?: turned (?:in)?to)?))(?: else)?$/;
/** "Can I mix and match?", "do sleeves by one designer fit a top by another?", "what if the sleeve doesn't fit the armhole?": how pieces are made to fit each other. */
const DESIGNERS = /\b(?:different|other|another|two|one) (?:designers?|makers?|brands?)\b|\b(?:someone|somebody|anyone|anybody) else\b/;
function mixing(s) {
  if (!/^(?:can|could|do|does|will|would|is|are|how|what if|what happens)\b/.test(s) || /^how (?:many|much)\b|\bmy own (?:jeans|leggings|clothes|wardrobe)\b/.test(s)) return false;
  if (/\bmix(?:ing|ed)?(?:,|,? and| &| n'?)? match/.test(s)) return true;
  if (DESIGNERS.test(s) && /\b(?:mix|combine|match|put|fit|join|zip|work|go|add|use|wear)(?:s|es|ing)?\b/.test(s)) return true;
  if (/^how\b.*\b(?:fit|match)(?:s|es|ing)? (?:each other|together|the (?:top|bodice|armhole))\b/.test(s)) return true;
  return /^what (?:if|happens)\b.*\b(?:sleeves?|top|bodice|armhole|pieces?|patterns?|skirt|panel|legs|they|these)\b.*(?:n't|\bnot) (?:\w+ )?(?:fit|match)\b(?! (?:me|my)\b)/.test(s);
}
/** "Do the Soufflé sleeves fit the waistcoat?", "which sleeves fit this top?", "what can the mini become?" */
function joining(t, talk) {
  const s = t.replace(/^(?:(?:and|but|so|ok(?:ay)?|then|also|hi|hello|hey|please|yes),? )+/, "");
  let m;
  if (talk.step && talk.step.do === "takes") {
    const { a, b } = talk.step;
    if (a && /^(?:(?:can|could) (?:you|i|we) )?(?:put|try|zip|add|wear|fit|show me)(?: on)? (?:it|them|those|these|that|both)(?: on)?(?: (?:then|please|for me|on (?:her|me|the (?:figure|mannequin))))?$/.test(s)) return [...(kindOf(a) === "sleeve" && b && noSleeves(b) ? putOn({ piece: "n-tee" }) : b ? putOn(b) : []), ...putOn(a)];
    const next = /^(?:and|what about|how about)(?: (?:with|on|for))? (.+)$/.exec(t);
    const other = next && !coloursIn(t).length && thingOf(next[1], talk);
    if (other && a && b) return [{ do: "takes", ...(kindOf(other) === kindOf(a) && kindOf(a) !== kindOf(b) ? { a: other, b } : { a, b: other }) }];
  }
  if (coloursIn(t).length || fabricIn(t)) return null;
  if (mixing(s)) return [{ do: "answer", about: "everyjoin" }];
  if ((m = BECOMES.exec(s))) {
    const words = m[1] || m[2] || m[3] || m[4];
    const of = thingOf(words, talk);
    return of || /^(?:it|this|that|these|those|they|(?:the|this|my) (?:outfit|look|set|pieces)|these pieces)$/.test(words) ? [{ do: "turns", of, ...(of ? { kind: kindOf(of) } : {}) }] : null;
  }
  if ((m = new RegExp(`^(?:which|what)(?: other| kind of| sort of)? ([\\w ]+?)(?: (?:will|would|can|could|do|does|are))? ${JOIN}(?: (?:on|onto|to|with|into|over))* (.+)$`).exec(s)) && !/\bgoe?s? with\b/.test(s)) {
    const kind = kindsIn(m[1]).filter((k) => k !== "all")[0], b = thingOf(m[2], talk);
    return kind && b && !themeWords(m[1]).length ? [{ do: "takes", which: kind, b }] : null;
  }
  if ((m = /^(?:do|does|will|would|can|could) (.+?) (?:take|accept)s?(?: (?:any|the|these|those|some|my))? (.+)$/.exec(s))) {
    const b = thingOf(m[1], talk), a = thingOf(m[2], talk);
    return a && b ? [{ do: "takes", a, b }] : null;
  }
  if ((m = new RegExp(`^(?:do|does|will|would|can|could|is|are) (.+?) (?:also |even |still )?${JOIN}(?: (?:on|onto|to|with|into|over))* (.+)$`).exec(s)) && !/\bmy (?:own|jeans|leggings|tights)\b/.test(s)) {
    const a = thingOf(m[1], talk), b = thingOf(m[2], talk);
    return a && b && !/\bany\b/.test(s) ? [{ do: "takes", a, b }] : null;
  }
  return null;
}

/** What is asked beside the figures: "I'm 5'4 and size 10, I want a midi skirt in burgundy". */
function further(t, talk) {
  const parts = t.split(/\s*(?:[;,.]| and | so | but )\s*/).filter((p) => p && !/\d/.test(p) && (kindsIn(p).length || themeWords(p).length || coloursIn(p).length) && !/\b(?:bust|waist|hips?|height|tall|size)\b/.test(p));
  return parts.length ? understood(parts.join(", "), talk, "rest").filter((s) => !["unknown", "lost"].includes(s.do)) : [];
}

const GO_WITH = "(?:it|this|that|them|these|those)";
/** What only makes sense after what came before: "too dark", "more by them", "a matching top". */
function followUp(t, talk) {
  let m;
  const s = t.replace(/^(?:(?:ok(?:ay)?|and|but|so|well|oh|ooh*|aw+|omg|wow|yes|yeah|no|hmm+|actually|maybe|now|then|perhaps),? )+/, "").replace(/,? (?:please|thanks|though|now|then)$/, "");
  const made = Boolean(talk.step) && !["browse", "answer", "about", "plain"].includes(talk.last);
  if (/^(?:i )?(?:really |absolutely |just |do |so )*(?:love|like|adore) (?:it|this|that|these|those|them)(?: one| look| outfit)?(?: so much| a lot)?$|^(?:that|this|it)(?:'s| is| looks?) (?:so |really |very )?(?:pretty|gorgeous|stunning|beautiful|lovely|nice|great|perfect|cute|amazing|good|cool)$/.test(s) && !talk.list) return [{ do: "answer", about: "thanks" }];
  // "and poplin?" after "what is crepe?", "and the eclipse skirt?" after "tell me about the opera maxi"
  const also = /^(?:and|what about|how about) (?:an? |the )?(.+)$/.exec(t);
  if (also && talk.step && talk.step.do === "define" && meaningOf(also[1])) return [{ do: "define", word: meaningOf(also[1]) }];
  if (also && talk.last === "about" && designIn(also[1])) return [{ do: "about", design: designIn(also[1]).id }];
  // "dress me in it", of the look that is on
  if (talk.last === "outfit" && /^(?:dress|put) me in (?:it|that|this)$/.test(s)) return [{ do: "wearing" }];
  // "no, the other blue": the next cloth of that colour
  const shade2 = /^(?:make it |in |try )?(?:the |an? )?(?:other|another|different) ([a-z ]+)$/.exec(s);
  if (shade2 && talk.step && coloursIn(shade2[1]).length === 1 && !stripCloth(shade2[1], coloursIn(shade2[1]), null)) return [{ do: "othershade", colour: coloursIn(shade2[1])[0], kind: (talk.step.kinds && KIND_WORD[talk.step.kinds[0]] && talk.step.kinds[0]) || talk.kind || (talk.whole ? "all" : null) }];
  // "put them back on", straight after they came off
  if (talk.last === "off" && /^(?:put|zip|snap) (?:it|them|those|that|(?:the|my) (?:\w+ )?(?:length|legs|sleeves?|skirt|trousers|top|mini|shorts|bottom part)) back(?: on)?(?: again)?$/.test(s)) return [{ do: "undo" }];
  // "no, a skirt", after trousers went on
  const no = talk.step && /^(?:no|nope|nah)(?:, (?:an? )?| an? )((?!the |my )(?:[\w-]+ )?(?:skirt|dress|trousers|shorts|top|midi|mini|maxi))$/.exec(t);
  if (no) return understood(no[1], talk, "rest");
  // "all", after one piece was turned or coloured
  if (talk.step && /^(?:all|everything|all of (?:it|them))$/.test(s) && ["reverse", "recolour", "colour", "shade"].includes(talk.step.do)) return talk.step.do === "reverse" ? [{ do: "undo", quiet: true }, { ...talk.step, kind: null, all: true, words: "" }] : [{ ...talk.step, kind: "all", kinds: ["all"] }];
  if (/^(?:i'm|i am|i weigh)(?: about| around)? [\w. ]+ (?:stone|kg|kilos?|pounds|lbs?)(?: \d{1,2}(?: ?(?:lbs?|pounds))?)?$/.test(s)) return [{ do: "mysize" }];
  // "it's not red", when it was asked for: say what is on
  if (talk.step && /^(?:but )?(?:it|that|this|they|the \w+)(?:'s| is|'re| are)?(?: still)? ?(?:not|isn't|aren't) ([a-z ]+)$/.test(t) && !stripCloth(t.replace(/^.*\b(?:not|isn't|aren't) /, ""), coloursIn(t), null)) return [{ do: "recolour" }];
  // "no, the other skirt": the list it came from
  if (talk.browse && !talk.list && new RegExp("^(?:the other|not (?:that|this|the)) (?:ones?|" + Object.values(KIND).slice(0, 4).join("|") + ")$").test(s)) return [{ do: "browse", query: talk.browse, page: talk.page, lead: "Here they are again." }];
  // the way back
  if (/^(?:(?:can|could) (?:we|you|i) )?(?:go|change it|put it|take it|switch|turn it)? ?back to (?:the |my )?(?:first|original|old|previous|other|last|earlier|second|one|ones)(?: (?:colour|look|outfit|cloth|fabric|version|dress|sleeves|top|skirt|trousers|before))?(?: ones?)?(?: before)?$/.test(s)) return [{ do: "undo", back: true }];
  if (/^(?:i (?:want|prefer(?:red)?|liked?|need) |put |bring |give me |can i have |go (?:to|for) )?(?:the |my )?(?:old|previous|earlier) (?:one|look|outfit|skirt|top|sleeves|trousers|colour|cloth)s?(?: back| again| on| better| more)*$/.test(s)) return [{ do: "undo", back: true }];
  if (/^(?:go )?(?:back|(?:the )?previous(?: (?:ones?|three|page))?|last page)$/.test(s) && talk.last === "browse" && talk.page > 1) return [{ do: "browse", query: talk.browse, page: talk.page - 1 }];
  // too expensive: of the piece just tried on, others of its kind that cost less; of a list, the same list by price
  const dearer = (kind) => made && !talk.list ? [{ do: "cheaper", kind }] : /\bcheap/.test(talk.browse || "") ? [{ do: "answer", about: "sale" }] : [{ do: "browse", query: `${talk.browse || ""} cheaper`.trim(), page: 1, price: true }];
  if (/^(?:(?:show me |do you have |have you got |is there |are there |got |i (?:want|need|'d like) |can i (?:see|have) )?(?:something |anything |any |some |one |a )?(?:a bit |a little |much )?cheaper(?: ones?| options?| alternatives?| version)?|(?:something |anything )?(?:less expensive|that costs less|for less))(?: than (?:that|this|it))?$/.test(s) && (made || /\bcheap/.test(talk.browse || "")) && !(made && talk.list)) return dearer(null);
  // "too dark", "the skirt is too long"
  if ((m = /^(?:(?:(?:it|that|this|they|these|the \w+)(?:'s|'re| is| are| looks?)? |way |much |a bit |a little |far |still |just )*too|(?:it|that|this|they|these|the \w+)(?:'s|'re| is| are| looks?) (?:a bit|a little|rather|slightly|so(?= (?:dark|light|pale|bright|long|short|expensive)))) (dark|light|pale|bright|loud|long|short|expensive|dear|pricey|fancy|much|formal|dressy|casual|revealing|sexy)(?: for me| on me)?$/.exec(s))) {
    const kind = kindsIn(t).filter((k) => k !== "all")[0] || null;
    const seen = !made && talk.list && talk.browse;
    const tone = { dark: "dark", bright: "bright", loud: "bright" }[m[1]] || "light";
    if (tone === "bright" && !seen) return [kind ? { do: "shade", dir: "darker", kind } : { do: "palette", id: "espresso" }];
    if (/dark|light|pale|bright|loud/.test(m[1])) return seen ? [{ do: "avoid", colours: [], fabrics: [], kind: null, tones: [tone], words: [`${tone === "light" ? "pale" : tone} colours`], again: talk.browse, page: talk.page }] : [{ do: "shade", dir: m[1] === "dark" ? "lighter" : "darker", kind: kind || (["colour", "fit", "wear", "shade"].includes(talk.last) && talk.kind) || "all", fitted: talk.last === "fit" }];
    if (/long|short/.test(m[1])) return kind || talk.kind ? understood(`make the ${KIND_WORD[kind || talk.kind]} ${m[1] === "long" ? "shorter" : "longer"}`, talk) : [{ do: m[1] === "long" ? "shorter" : "longer", kind: null }];
    if (/expensive|dear|pricey/.test(m[1])) return made && !talk.list && talk.last === "colour" && !kind ? understood("which is the cheapest fabric", talk) : dearer(kind);
    const calmer = /casual/.test(m[1]) ? "elegant" : /revealing|sexy/.test(m[1]) ? "modest" : "casual";
    return talk.last === "outfit" ? [{ do: "outfit", theme: calmer }] : [{ do: "browse", query: `${calmer} ${kind || talk.kind ? KIND_WORD[kind || talk.kind] : ""}`.trim(), page: 1, garment: true }];
  }
  if ((m = /^(?:make it )?(?:a (?:bit|little) |much )?less ([\w -]+)$/.exec(s)) && coloursIn(m[1]).length && !stripCloth(m[1], coloursIn(m[1]), null)) return understood(`no ${m[1]}`, talk);
  // "less black, more red", "less princess, more cool", "more gothic"
  if ((m = /^(?:make it )?(?:a (?:bit|little) |much )?less [\w -]+?,? (?:and |but )?(?:a (?:bit|little) |much )?more ([\w -]+)$/.exec(s)) && coloursIn(m[1]).length) return understood(`make it ${m[1]}`, talk);
  if ((m = /^(?:make it )?(?:a (?:bit|little) |much |even )?(?:less|not so) [\w -]+?,? (?:and |but )?(?:a (?:bit|little) |much )?more ([\w -]+)$/.exec(s) || /^(?:make it )?(?:a (?:bit|little) |much |even )?more ([\w-]+)$/.exec(s)) && themeWords(m[1]).length && !coloursIn(m[1]).length && (talk.last === "outfit" || talk.list)) return talk.last === "outfit" ? [{ do: "outfit", theme: m[1] }] : [{ do: "browse", query: `${m[1]} ${kindsIn(talk.browse || "").filter((k) => k !== "all").map((k) => KIND_WORD[k]).join(" ")}`.trim(), page: 1, garment: true }];
  if (/^(?:is|are) (?:it|they|this|these|that|the (?:skirt|top|sleeves|trousers|legs)) (?:very |really |too |quite )*(?:long|short|cropped|fitted|loose|wide|slim|full[- ]length|floor[- ]length)$/.test(s)) return [{ do: "wearing" }];
  if (/^what size (?:is|are) (?:it|this|that|these|she|the (?:figure|mannequin|model|outfit))(?: wearing| set to| in)?$|^what size (?:is she|am i) (?:wearing|set to|in|on)$/.test(s)) return [{ do: "sizenow" }];
  // the same maker
  if (/^(?:(?:show me |see |do (?:you|they) have |is there |any(?:thing)? |some )*)(?:more|other (?:things|designs|pieces|ones|stuff)|(?:any|some)thing else|what else|else)(?: \w+)? (?:by|from|do|does|did|have) (?:them|they|her|she|him|he|(?:this|that|the same) (?:maker|designer|brand|label|person))(?: do| does| make| makes| have| has| sell| got)?$|^(?:the )?same (?:maker|designer|brand|label)$|^what else (?:do|does|did|have) (?:they|she|he|this (?:maker|designer|brand)) (?:do|make|have|sell|made|got)$/.test(s)) return [{ do: "sameby" }];
  if ((m = /^(?:do|does) (?:they|she|he) (?:also )?(?:make|do|have|design|sell) (?:any )?(\w+)$/.exec(s)) && kindsIn(m[1]).some((k) => k !== "all")) return [{ do: "sameby", kind: kindsIn(m[1])[0] }];
  // a piece to go with what is on
  if ((m = new RegExp(`^(?:(?:with|add|plus|show me|find me|i want|i need|give me) )*(?:a |an |some |the )?(?:(?:matching|coordinating) (top|blouse|skirt|sleeves|trousers|shorts)|(top|blouse|skirt|sleeves|trousers|shorts|something) (?:to (?:go with|match|wear with)|that (?:goes with|goes|matches|would go with|works with))(?: ${GO_WITH})?)$`).exec(s))) return [{ do: "pair", kind: kindsIn(m[1] || m[2] || "")[0] || { bodice: "skirt", skirt: "bodice", legs: "bodice", sleeve: "bodice" }[talk.kind] || "bodice", cloths: null, ref: talk.kind, ...(m[1] ? { same: true } : {}) }];
  // "wear it" with nothing named yet
  if (!talk.list && !(talk.step && talk.step.design) && /^(?:(?:i'll|let me|let's|can i|i want to) )?(?:wear|try|put) (?:it|that|this|them)(?: on)?(?: me| her)?$/.test(s)) return [{ do: ["fit", "outfit", "dress", "wear"].includes(talk.last) ? "ison" : "nolist" }];
  if (/\b(?:older|elderly|mature|senior|middle[- ]aged) (?:lad(?:y|ies)|wom[ae]n|people|person|figures?)\b|\b(?:wom[ae]n|lad(?:y|ies)|people) (?:of|over|in (?:their|her)|around|aged?) \d0s?\b|\bmy age\b|\btoo (?:old|young)\b|\bany age\b|\bage (?:limit|range|group)\b|\b(?:for|at) (?:a )?\d0(?:[- ](?:year|years)[- ]?old)\b/.test(s)) return [{ do: "browse", query: `elegant ${kindsIn(s).filter((k) => k !== "all").map((k) => KIND_WORD[k]).join(" ")}`.trim(), page: 1, garment: true, lead: "Nothing here is sorted by age: every piece is drafted to the figures you give. These are elegant ones to start with." }];
  if (/^(?:that's |this is |it's |omg |so )*(?:no cap,? )?(?:that's |this is |it's |so )*(?:fire|slay|slaps|lit|iconic|a vibe|a serve|giving)$|^slay(?: queen)?$/.test(s)) return [{ do: "answer", about: "thanks" }];
  if (/^(?:(?:this|that|it)(?: is|'s) (?:so |too |a bit )?|too )(?:mid|cringe|basic|boring|plain|simple)$/.test(s)) return [talk.browse && talk.last === "browse" ? { do: "browse", query: talk.browse, page: talk.page + 1 } : talk.last === "outfit" ? { do: "outfit", theme: talk.theme || "", surprise: !talk.theme, again: true } : { do: "palette", id: "sunset" }];
  if (/^(?:(?:give|show) me |for |start )?(?:an? |the |some )?(?:examples?|demo)$/.test(s)) return [{ do: "outfit", theme: "", surprise: true }];
  if (/^(?:can i |could i |let me |i want to |i'd like to |take me to |where can i )*(?:see |show(?: me)? |open |go to |browse |look at |look (?:around|through) |view |visit |explore |find )?(?:the |your |this )?(?:marketplace|collective|shop|store|catalogue|collection|range|designs)$/.test(s)) return [{ do: "browse", query: "all designs", page: 1 }];
  // "bell", straight after the sleeves went on
  if (!talk.list && talk.kind && /^[\w-]+$/.test(s) && SHAPE_WORDS.has(s) && !kindsIn(s).length && !/^(?:longer|shorter|longest|shortest|basic|original|plain|normal|standard|proper|wider|slimmer)$/.test(s)) return understood(`${s} ${KIND_WORD[talk.kind]}`, talk);
  // "wide ones", straight after trousers went on
  if (/\bones?\b/.test(s) && !talk.list && talk.kind && !kindsIn(s).length && !/\b(?:this|that|first|second|third|last|other|another|next|new)\b/.test(s)) {
    const like = s.replace(/^(?:i(?:'d| would)? (?:rather|prefer|want|like|need)(?: have| wear| see| try)? |give me |show me |do you have |have you got |are there )/, "").replace(/^(?:a |an |some |any )/, "").replace(/\bones?\b/, KIND_WORD[talk.kind]);
    if (like !== s && !coloursIn(like).length && !fabricIn(like)) return [{ do: "browse", query: like, page: 1, garment: true }];
  }
  return null;
}

// A reaction says nothing about the request beside it: "omg yes the first one", "last one lol", "ew go back".
const calm = (t) => t.replace(/(?<=\w),? please$/, "").replace(/, (?=(?:no more than|not (?:over|above|more than)|nothing (?:over|above)|under|below|less than|up to|max(?:imum)?) £?\d)/, (m, at, all) => (/\b(?:outfit|look|dress|costume|jumpsuit|playsuit)\b/.test(all) ? m : " ")).replace(/\bi (?:don't|do not|can't|cannot|won't) (?:want to |wanna )?(?:spend|pay) (?:over|above|more than) (?=£? ?\d)/, "under ").replace(/\bi (?:don't|can't) (?:want to |wanna )?(?:spend|pay) (?:a (?:fortune|lot)|too much|much)\b|\b(?:that )?(?:won't|doesn't|wouldn't) cost (?:a fortune|too much|a lot|the earth)\b/, "cheap").replace(/\bye+s+\b/g, "yes").replace(/^(?:ew+|ugh+|yuck)[ ,.]+(?:the )?(?=[a-z]+$)(?!no\b|back\b|undo\b)/, "no ").replace(/^(?:(?:omg|o+h+|a+w+|wow+|yay+|lol|lmao|ha(?:ha)+|hmm+|ew+|ugh+|yuck|definitely|nvm|wait(?!,? no .))[ ,.]+)+(?=[a-z])/, "").replace(/^(?:nah|nope)\b/, "no").replace(/^(?:actually |wait )?no,? (?=(?:go back|something else|another|show me|the other ones?|keep|leave|make)\b)/, "").replace(/(?:[ ,.]+(?:lol|lmao|omg|ha(?:ha)+|ty|thx))+$/, (m) => (/ty|thx/.test(m) ? " thanks" : "")).trim() || t;
const PRAISES = /\b(?:have a (?:good|nice|lovely) (?:day|evening)|for (?:your|the|all your) (?:help|time)|ok(?:ay)?|thank you|beautiful|excellent|wonderful|gorgeous|obsessed|you're|you are|helpful|that is|this is|thanks?|perfect|amazing|awesome|goodbye|really|that's|looks?|cheers|lovely|better|pretty|it is|adore|great|a lot|very|much|many|it's|that|this|like|love|dear|kind|nice|good|cute|cool|fine|fire|lots|yes|and|but|thx|kk?|all|bye|no|so|it|ty|i)\b/g;
const PRAISE = { test: (t) => !/[a-z0-9]/.test(t.replace(PRAISES, "")) && /[a-z]/.test(t.replace(/\b(?:no|not|all|and|but|so|it|its|it's|that|this|that's|that is|this is|it is|i|yes|kk?|really|very|much|many)\b/g, "")) };
const CUTE = /^(?:cute|cool|pretty|fire|like|this|that|it|all|very|really|much|so|good|nice|and|but|for|no|yes|i|a lot|lots|dear)(?: (?:cute|cool|pretty|like this|like that|like))?$/;
// the visitor's own build, said of themselves: "I've got long legs", "I'm 5'4 and have broad shoulders"
const BUILD = /(?:(?:^|[,.]? ?\b(?:and|but|so) |[,.] )(?:i (?:have|got)|i've(?: got)?)|[,.]? ?\b(?:and|but) (?:have|got)) (?:a |an |quite |very |really |rather |such |got |pretty )*(?:long|longer|short|shorter|broad|wide|big|small|skinny|thick|thin|muscular|strong|narrow)(?:ish)? (?:legs?|arms?|shoulders?|torso|body|neck|calves|back|frame)\b(?! (?:on|trousers|jeans|shorts|top|skirt|sleeves?|pants)\b)/g;
// A transformation keeps the piece the visitor loves and changes what zips onto it: "turn these
// shorts into dramatic evening trousers without changing the shorts", "keep my fitted bodice but
// give it Renaissance sleeves, in a modern way". The base stays; the marketplace is searched for
// the extension (collective.js requestedZip keeps the base out of the match).
const KEPT = "shorts|mini|skirt|top|bodice|blouse|shirt";
// up to two words describe the piece kept ("my lovely fitted bodice"); a joining word is not one of them
const ITS = "(?:(?!(?:as|an?|and|but|or|it|is|in|on|off|to|the|my|with|for|into|them|just|only)\\b)[\\w-]+ ){0,2}";
const KEEPING = "keep(?:ing)?|without (?:changing|touching|altering|replacing|losing|swapping)|don'?t (?:change|touch|alter|replace)|leave|leaving";
const STAYS = [
  // "keep my lovely fitted bodice", "without changing the shorts themselves", "leave the top as it is"
  new RegExp(`\\b(?:${KEEPING}) (?:my |the |this |these |those |it |them )?${ITS}(${KEPT}|base)\\b(?: themselves| itself| as (?:it is|they are|is))?`),
  // "romantic puff sleeves for my top, the top stays"
  new RegExp(`(?:^|[,;.] ?|\\b(?:and|but) )(?:the |my |this |these )?${ITS}(${KEPT}) (?:stays?(?: (?:as (?:it is|they are)|the same|unchanged|on|put))?|as (?:it is|they are)|unchanged|the same)(?=$|[,;.]| (?:and|but)\\b)`),
  // "same shorts, evening version"
  new RegExp(`\\b(?:the )?same ${ITS}(${KEPT})\\b,?(?=.*\\bversion\\b)`),
  // "these shorts but as evening trousers"
  new RegExp(`\\b(?:these|this|my|the) ${ITS}(${KEPT}),? (?:but |only |just )?as (?=\\S)`),
];
const ZIPS_ONTO = { shorts: ["trouser-leg"], mini: ["skirt-length"], skirt: ["skirt-length"], top: ["sleeve"], bodice: ["sleeve"], blouse: ["sleeve"], shirt: ["sleeve"], base: ["trouser-leg", "skirt-length"] };
const LOVED = new RegExp(`\\bi (?:really |do |just |so |absolutely )?(?:love|like|adore) (?:these|this|my|the) (?:[\\w-]+ ){0,2}(${KEPT})\\b`);
const LOVED_ALL = new RegExp(LOVED.source, "g");
const IT_STAYS = new RegExp(`\\b(${KEEPING}) (?:it|them)\\b(?! (?:simple|going|up|on|off|out|plain|short|long|like|that way)\\b)`);
/**
 * The search a transformation asks for, or null: {do: "browse", query, keep: the kind that zips on}.
 * `strict`: the piece kept must be the one the extension zips onto ("keep the top but give me a
 * gothic skirt" asks for a skirt, not for a panel).
 */
function transformation(said, strict = false) {
  const tinted = coloursIn(said).length > 0;
  // "I love this mini, keep it, but …": "it" is the piece just named
  const loved = LOVED.exec(said);
  const text = loved ? said.replace(IT_STAYS, (m, verb, at) => (at > loved.index ? `${verb} the ${loved[1]}` : m)) : said;
  for (const [form, re] of STAYS.entries()) {
    const stays = re.exec(text);
    if (!stays) continue;
    const rest = text.replace(stays[0], " ").replace(LOVED_ALL, " ").replace(new RegExp(`\\b(?:for|onto|on|to) (?:my |the |this |these )?${ITS}(?:${KEPT})\\b`, "g"), " ");
    const named = /\b(?:trousers|pants|legs|culottes|palazzos?|flares|jeans)\b/.test(rest) ? "trouser-leg" : /\b(?:sleeves?|puffs)\b/.test(rest) ? "sleeve" : /\b(?:skirt|midi|maxi|gown|train)\b/.test(rest) ? "skirt-length" : null;
    // "same shorts, evening version" names no extension: it is the one that zips onto the piece kept
    const want = named || (form === 2 ? ZIPS_ONTO[stays[1]][0] : null);
    const mood = themeWords(rest).length || /\b(?:inspired|dramatic|evening|romantic|modern|statement)\b/.test(rest);
    const styled = mood || (form !== 2 && /\b(?:turn|transform|convert|into|version)\b/.test(rest));
    if (!want || !styled) continue;
    if ((strict || form > 1) && !ZIPS_ONTO[stays[1]].includes(want)) continue;
    // "keep the skirt pink but change the top" keeps a colour, not a piece, and "turn it into a red midi"
    // is the capsule's own midi; a colour goes into the search only beside a style ("romantic black sleeves")
    if (tinted && (!mood || coloursIn((/^ [a-z-]+(?: [a-z-]+)?/.exec(text.slice(stays.index + stays[0].length)) || [""])[0]).length)) continue;
    // the silhouette or length asked for stays in the search ("palazzo", "flares", "puffs", "maxi"): listings carry it
    const words = rest.replace(/\b(?:can you|could you|would you|please|turn|make|transform|convert|change|them|these|those|this|it|into|an?|the|my|but|and|give|me|in|way|more|some|version|of|with|without|style|something|like|that|so|very|really|i|want|need)\b/g, " ")
      .replace(/\b(?:trousers|pants|legs|sleeves?|skirt|gown|panels?)\b/g, " ").replace(/[,.;:!?]+/g, " ").replace(/\s+/g, " ").trim();
    const query = want === "trouser-leg" ? `${words} trouser legs` : want === "sleeve" ? `${words} sleeves for my top` : `${words} skirt panels`;
    return { do: "browse", query: query.trim(), page: 1, garment: true, keep: want };
  }
  return null;
}
/** Clothes for somebody under 16: "size 10 for my 9 year old daughter", "I'm 13 and size 8", "age 12 dress". */
function childIn(text) {
  const t = String(text).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, " ").trim();
  const N = "(?:\\d|1[0-5])";
  if (new RegExp(`\\bfor (?:my|an?|our|her|his|the) (?:\\w+ )?${N}[- ]?(?:years?|yrs?|y\\/?o)\\b|\\b(?:daughter|son|niece|nephew|girl|boy|kid|child|granddaughter|grandson)(?:'s| is| who is|,)? (?:only |just |aged? )*${N}\\b(?! ?(?:cm|stone|st\\b|kg|ft|feet|foot|'))|\\bage[ds]? ${N}\\b(?! ?\\+)`).test(t)) return true;
  const me = /\b(?:i'm|i am|she's|she is|he's|he is)(?: only| just| nearly)? (\d{1,2})(?= ?(?:$|[,.!?;]|and\b|but\b|with\b|years?\b|yrs?\b|yo\b))/.exec(t);
  // "I'm 12 and pear shaped" may be a dress size, and is asked; "I'm 13" is not one, nor is the 12 of "I'm 12 and size 8"
  return Boolean(me && +me[1] < 16 && (+me[1] % 2 || /^ ?(?:years?|yrs?|yo)\b/.test(t.slice(me.index + me[0].length)) || /^(?:she|he)/.test(me[0]) || sizeIn(t.replace(me[0], " "))));
}
const BIGGER = /^(?:please |can you |could you |now )*(?:make|get|turn) (?:the |my |this |that )?(?:mannequin|figure|model|body|dummy|doll|her|him)(?:'s body)? (?:look )?(a (?:bit|little|lot) |much |slightly |even )?(fat(?:ter)?|bigger|larger|wider|heavier|plumper|curvier|chubbier|rounder|fuller|thinner|thin|slim(?:mer)?|smaller|skinn(?:y|ier)|narrower|leaner)(?: please)?[.!?]*$/i;
/** "Back to the sample figure", "forget my size": the page's own figure again. */
const SAMPLE_BACK = /^(?:please |can you |could you )?(?:(?:go |change |switch |put it )?back to|use|show me|show it on|reset to|return to|on) (?:the |your )?(?:sample|default|standard|original|starter) (?:figure|size|body|mannequin|shape)[.!]?$|^(?:please |can you )?(?:forget|clear|reset|remove) (?:my |the )(?:size|shape|body|figure|mannequin)(?: and (?:size|shape))?(?: please)?[.!?]?$/i;
/** "Hide the mannequin", "can I see it without the mannequin": a button under it does that. Nothing is taken off and no size is forgotten. */
const NO_STAND = /^(?:please |can (?:you|i) |could (?:you|i) |i want to |i'd like to |how (?:do|can) i |is there a way to |just |now |ok(?:ay)?,? )*(?:hide|remove|lose|delete|take(?: away| off| out)?|get rid of|turn off|switch off) (?:the |this )?(?:mannequin|dummy|doll|model|dress ?form)(?: away| off| out| please| for a (?:moment|second|bit))*[.!?]*$|^(?:(?:please|can|could|show|see|view|look|just|only|i|how|is|what|the|and|let)\b.*)?\b(?:without|with no|no|minus) (?:the |a |any |this )?(?:mannequin|dummy|doll|model|dress ?form)(?: please)?[.!?]*$|^(?:please |can you )?(?:show|bring back) the (?:mannequin|dummy|doll)(?: again| back)?[.!?]*$/i;
/** Whether a message gives a size or a figure: with that, what it asks for is made at once. */
const tellsSize = (text) => Boolean(bodyIn(text, { chat: true }) || sizeIn(calm(tidy(text))) || measuresIn(calm(tidy(text))));
/** "I'm a UK 8. Design me a black skirt", or the two the other way round: the size, then the design. Or null. */
function sizedDesign(text, talk, again) {
  const parts = String(text).split(/\s*[.,;!]\s+(?:and |so |then |but )?|\s+(?:and|so) (?=(?:please |can you |could you )?(?:design|create|draw|invent|i'm|i am|i wear)\b)/i).filter(Boolean);
  for (const at of [0, parts.length - 1]) {
    const said = calm(tidy(parts[at] || "")), size = parts.length > 1 && sizeIn(said);
    if (!size || measuresIn(said) || kindsIn(said).length || bodyIn(parts[at], { chat: true })?.traits.length || bodyIn(parts[at], { chat: true })?.shape) continue;
    const wish = (at ? parts.slice(0, -1) : parts.slice(1)).join(", ");
    if (tellsSize(wish)) continue;
    const steps = understood(wish, talk, again);
    if (steps.length === 1 && steps[0].do === "create") return [{ do: "size", ...size, alone: false }, ...steps];
  }
  return null;
}
/** "I'm UK 14, I like colourful hippie clothes, but it is winter": the size, then a look designed for the rest. Or null. */
function wished(text, talk) {
  const b = bodyIn(text, { chat: talk.last !== "body" });
  if (!tellsSize(text) && seeking(calm(tidy(text)))) return null; // "I'm looking for…" is asked about first
  const said = calm(tidy(text)), wish = !typedKey(text) && !nameIn(said) && !LANGUAGES.test(` ${said} `) && wishAsk(said, Boolean(b || sizeIn(said) || measuresIn(said)));
  if (wish) {
    const no = avoidIn(said), all = coloursIn(no ? no.rest : said);
    // "maybe blue or green": the choice is ours, and a dress is one cloth
    const colours = wish.one || / or /.test(said) ? all.slice(0, 1) : all, fabric = fabricIn(said), m = measuresIn(said), size = sizeIn(said);
    const body = b && (b.shape || b.traits.length) && { do: "body", say: sayBody(b), values: b.values, notDrawn: b.notDrawn, ...(b.uk != null ? { uk: b.uk } : {}), alone: false };
    return [...(body ? [body] : m ? [{ do: "measure", ...m }] : size ? [{ do: "size", ...size, alone: false }] : []), { ...wish, turn: 0, cloths: colours.length || fabric ? { colours, fabric } : null }];
  }
  return null;
}
// the studio's own bell sleeves stop at three-quarter length: "zip on long bell sleeves" is drawn as asked
const LONG_BELL = /^(?:(?:now|and|then|so|ok(?:ay)?|please|can you|could you),? )*(?:(?:zip|put|add|attach|try)(?: on| in)? |(?:swap|change|replace) (?:the |my )?(?:[\w-]+ )?sleeves (?:for|to|with) |i(?:'d)? (?:want|like|love) |give (?:me|it) )?(?:some |the )?((?:(?:very|extra) )?(?:long|full[- ]length|wrist[- ]length)(?:,| and)? (?:bell|flared|wide) sleeves\b.*)$/i;
/**
 * What a sentence asks for, as steps in order. A figure in it ("I'm a UK 14, pear shaped, small bust but a big
 * bottom, looking for a skirt") is a step of its own, read from the visitor's own words before they are tidied
 * ("bottom" is a skirt to the shop): the mannequin is made first, then the rest is asked of it.
 */
export function understand(text, talk = talkSoFar(), again = false) {
  const bell = LONG_BELL.exec(String(text).replace(/[\u2018\u2019]/g, "'").trim());
  if (bell) return understood(`design me ${bell[1]}`, talk, again);
  if (NO_STAND.test(String(text).replace(/[\u2018\u2019]/g, "'").trim())) return [{ do: "answer", about: "apart" }];
  if (SAMPLE_BACK.test(String(text).trim())) return [{ do: "sample" }];
  if (/\btech(?:nical)?[ -]?packs?\b/i.test(text) && !mentionsMaker(text)) return [{ do: "answer", about: "techpack" }];
  if (artworkAsk(text) && !mentionsMaker(text)) return [{ do: "answer", about: "artwork" }];
  const sewer = sewerIn(text, talk, again);
  if (sewer) return sewer;
  // a child's size is answered before any size is read
  if (childIn(text)) return [{ do: "none", what: "children", word: "", themes: [], kinds: [] }];
  // "make the mannequin bigger": 5 cm more all round
  const more = BIGGER.exec(String(text).trim());
  if (more) return [{ do: "gain", by: (/thin|slim|small|skin|narrow|lean/i.test(more[2]) ? -1 : 1) * (/lot|much/i.test(more[1] || "") ? 10 : 5), unit: "cm", more: true }];
  // "14", after "is 46 your dress size?"
  const answer = talk.sized && /^(?:(?:no|yes|sorry|actually|oh),? )*(?:(?:i'm|i am|it's|it is)(?: about| around)? )?(?:an? )?(?:uk |size )*(\d{1,2})[.!]?$/i.exec(String(text).replace(/[\u2018\u2019]/g, "'").trim());
  if (answer) return understood(`size ${answer[1]}`, talk, again);
  const b = bodyIn(text, { chat: talk.last !== "body" });
  const wish = wished(text, talk);
  if (wish) return wish;
  if (b || tellsSize(text)) talk = { ...talk, decided: true };
  const both = sizedDesign(text, talk, again);
  if (both) return both;
  const whole = understood(b ? sizeNow(text) : text, talk, again);
  if (!b || !(b.shape || b.traits.length || b.low || b.drop || b.notDrawn.length || (b.between && !b.values.bust)) || (whole[0] && whole[0].do === "answer" && ["pasted", "language"].includes(whole[0].about))) return whole;
  const drop = (b.drop || []).map((id) => TRAITS[id].label);
  const body = {
    say: [sayBody(b), ...drop.map((x) => `not ${x}`)].filter(Boolean).join(", "), values: b.values, notDrawn: b.notDrawn, ...(b.uk != null ? { uk: b.uk } : {}),
    ...(drop.length ? { drop, only: !sayBody(b) } : {}), ...Object.fromEntries(["ask", "between", "weight", "bump"].filter((k) => b[k]).map((k) => [k, b[k]])),
  };
  // "I have wide hips, which skirt should I get": the advice, on their own figure
  // (an occasion or a second wish of their own in the rest is what they came for: that is asked instead)
  const flatter = (s) => (s.do === "shape" && s.want === "any" && b.traits.some((x) => x.id === "full-bust") ? { ...s, want: "bust" } : s);
  if (whole.length === 1 && whole[0].do === "shape" && !body.only && !themeWords(b.rest || "").length) return [{ ...flatter(whole[0]), body }];
  const rest = b.rest ? understood(b.rest, { ...talk, last: "body" }, again).filter((s) => !["unknown", "lost", "ok", "sizes", "size", "measure", "mysize", "number"].includes(s.do)).map(flatter) : [];
  return [{ do: "body", ...body, alone: !rest.length }, ...rest];
}
/** The small things sewn from offcuts, as visitors name them (ids of makes.js). */
const SMALL_MAKES = [["fruit-bag", /\b(?:fruit|veg(?:gie|etable)?|drawstring|produce)(?: and veg)? bags?\b/], ["tote", /\btotes?(?: bags?)?\b|\b(?:shopping|cloth|shoulder) bags?\b|\bshopper\b/], ["purse", /\b(?:purses?|pouch(?:es)?)\b/],
  ["sash", /\b(?:belts?|sash(?:es)?)\b/], ["scarf", /\bscar(?:f|ves)\b|\bneckerchiefs?\b/], ["pocket-square", /\bpocket squares?\b|\b(?:handkerchiefs?|hankies|hanky)\b/],
  ["headband", /\bhead ?bands?\b/], ["bow", /\bhair bows?\b/], ["scrunchie", /\bscrunchies?\b|\bhair ties?\b/]];
/** "Yes, make the scarf", "take the belt off", "how do I sew the tote": one of the things made from the offcuts. */
function makeIn(t, talk) {
  const after = ["leftovers", "make"].includes(talk.last), has = SMALL_MAKES.filter(([, re]) => re.test(t)).map(([id]) => id);
  if (after && !has.length && /\bbows?\b/.test(t)) has.push("bow");
  if (after && !has.length && /^(?:(?:yes|ok(?:ay)?|please|and|then|so|just|make|sew|me|do|the|a|that|one|i'd like|i want|i'll have|can you|could you),? )*bag(?: please)?$/.test(t)) has.push("tote");
  if (!has.length || designIn(t) || kindsIn(t).length || /\b(?:loops?|leather|gold|silver)\b/.test(t)) return null;
  if (/\b(?:take|remove|without|unmake|lose|no more|off|don't want|get rid of)\b/.test(t)) return has.map((make) => ({ do: "make", make, off: true }));
  if (/^how\b/.test(t) || /\b(?:cut list|cutting list|instructions)\b/.test(t)) return has.map((make) => ({ do: "make", make, how: true }));
  if (/^(?:what|why|who|when|where|do you (?:sell|have|stock))\b/.test(t)) return [{ do: "leftovers" }];
  return has.map((make) => ({ do: "make", make }));
}
/** "Find the best pieces for me": "me"; "find the best matching pieces", "complete the look": "look"; otherwise null. */
function pickIn(t) {
  const ask = "(?:(?:can|could|will|would) you |please |now |and |then |ok |i want you to )*", things = "(?:pieces?|ones?|things?|clothes|garments?|items?|parts?|match(?:es)?|outfit|look)";
  if (new RegExp(`^${ask}(?:complete|finish|round off) (?:the|my|this) (?:look|outfit|rest)$|^${ask}(?:what|which)(?: ${things})?(?: else)? (?:would |will |could |should )?(?:goes?|works?|match(?:es)?|pairs?)(?: well| best| nicely)? (?:with )?(?:it|this|that|them|these)$|^${ask}(?:find|show|give|pick|get)(?: me)? something (?:that |to )?(?:goes? with|match(?:es)?)(?: with)?(?: (?:it|this|that|them|these))?$`).test(t)) return "look";
  if (new RegExp(`^${ask}(?:find|show|give|pick|get)(?: me)?(?: (?:some|the|any|more|other))? ${things} (?:that |which |to )?(?:will |would |could )?(?:match(?:es)?|goe?s?|works?|pairs?|fits?)(?: (?:well|best|nicely|together))?(?: with)?(?: (?:it|this|that|them|these|what i(?:'m| am) wearing|what i have on|my (?:look|outfit)))?$`).test(t)) return "look";
  if (/^(?:what|which(?: \w+)?)(?: (?:do|would|can) you)? recommend(?: for me)?$|^what (?:would|will|looks?|might) (?:look )?(?:good|best|great|nice) on me$/.test(t)) return "me";
  const m = new RegExp(`^${ask}(?:find|show|get|give|pick|choose|suggest|recommend)(?: me)?(?: (?:the|some|a few|a|an|my))?(?: (?:other|more|different|new|another))?((?: (?:very |really |most |more )?(?:best|good|perfect|right|matching|suitable|fitting|flattering|coordinating|suited))+)(?: and (?:the )?(?:very |most |best )?(?:matching|suitable|flattering))? ${things}(?: (.+))?$`).exec(t);
  if (!m) return null;
  return /\b(?:me|my (?:body|figure|shape|size|type)|us)\b/.test(m[2] || "") || !/match|coordinat/.test(m[1]) ? "me" : "look";
}
/** "Who can sew this near Leeds?", also after another request: "make it red and find me a seamstress". */
function sewerIn(text, talk, again) {
  if (typedKey(text)) return null;
  const two = /^(.{6,}?)[,.;]? (?:and then|and|then) ((?:find|get|who|is there|can (?:someone|anyone)|book)\b.*)$/i.exec(String(text).trim());
  const second = two && !seamstressAsk(two[1]) && seamstressAsk(two[2]);
  if (second) return [...understand(two[1], talk, again).filter((s) => !["unknown", "lost"].includes(s.do)), second];
  // "find me a seamstress in Bristol and make the top red": the outfit first, for the price and the match follow it
  const other = /^(.{6,}?)[,.;]? (?:and then|and also|and|then) ((?:make|add|change|put|swap|take|remove|turn|i(?:'d| would) like|dress)\b.*)$/i.exec(String(text).trim()), found = other && !/\b(?:her|him|his|their|them|it)\b/i.test(other[2]) && !seamstressAsk(other[2], talk) && seamstressAsk(other[1], talk);
  if (found) { const first = understand(other[2], talk, again).filter((s) => !["unknown", "lost", "none", "answer"].includes(s.do)); if (first.length) return [...first, found]; }
  const step = seamstressAsk(text, talk);
  return step && [step];
}
function understood(text, talk = talkSoFar(), again = false) {
  if (typedKey(text)) return [{ do: "answer", about: "pasted" }];
  const sewer = sewerIn(text, talk, again);
  if (sewer) return sewer;
  const face = String(text).replace(/[\s.!?,]+/g, "");
  if (/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\uFE0F|\u200D)+$/u.test(face)) return [{ do: "answer", about: /[👎😡😠🤮😞😢😭💩]/u.test(face) ? "grumble" : "thanks" }];
  if (/\p{L}/u.test(face) && !/[a-z]/i.test(face)) return [{ do: "answer", about: "language" }];
  const whole1 = calm(tidy(text));
  if (!whole1) return [{ do: "unknown", text: "" }];
  // "I have long legs" is about the visitor, not a garment
  const said = whole1.replace(BUILD, "").replace(/^[ ,.]+(?:and |so |but )*/, "").trim(), last = /^(?:make|turn|do|dye|have) (?:it|that|this|them) (?:in |into )?([a-z -]+?), ((?:the |that |this )?[a-z' -]+)$/.exec(said);
  // "make it sage, the Vow bodice": what "it" is comes last
  const t = beside(last && onlyTint(last[1]) && nameIn(last[2]) ? `${last[2]} in ${last[1]}` : said);
  if (!t) return [{ do: "shape", want: "any", kind: null }];
  // "looking for a wide leg trouser with a sleeveless top": both go on, and the arms stay bare
  if (/\bsleeveless\b/.test(t) && /\b(?:top|bodice|blouse|shirt)\b/.test(t) && /\b(?:trousers|skirt|shorts)\b/.test(t) && !themeWords(t).length && !designIn(t) && !/\b(?:make|change|turn|swap|keep|remove|do you)\b/.test(t)) {
    const both = understood(t.replace(/\bsleeveless ((?:[\w-]+ )?)(?:top|bodice|blouse|shirt)\b/, "plain $1top").replace(/^(?:(?:hi|hello|please|and|i'm|i am|i'd like|i want|i need|show me|find me|looking for|searching for|something like)\b[ ,]*)+/, "").replace(/\ban? (?=\w+ (?:\w+ )?trousers)/, ""), talk, again);
    if (both.length > 1 && both.every((s) => ["wear", "colour", "plain"].includes(s.do))) return [...both, { do: "off", kind: "sleeve", words: "sleeveless", cloths: null, quiet: true }];
  }
  // "I'm looking for a hippie skirt": design one, or see the marketplace? Then the answer to that
  const way = talk.which && whichIn(t);
  if (way) return way === "marketplace" ? [{ do: "market", query: talk.which.find }] : [{ do: "page", page: "studio", quiet: true }, ...understood(talk.which.make, { ...talk, which: null, created: [], decided: true }, again)];
  if (talk.which && /^(?:yes|yeah|yep|sure|ok(?:ay)?|both|either(?: one)?|any|whichever|not sure|(?:i )?(?:don't|dont) (?:know|mind)|idk|hm+|um+)(?: please)?[.!?]*$/.test(t)) return [talk.which]; // no answer to "which?": asked again
  const market = !again && marketAsk(t);
  if (market) return [market];
  const which = !again && !talk.decided && seeking(t);
  if (which) return [which];
  // only thanks or praise, in any mix: "very good, thank you", "omg cute", "thank you for your help, goodbye"
  if (!YES.test(t) && !NO.test(t) && (!talk.list || !CUTE.test(t)) && PRAISE.test(t) && (talk.turns || !CUTE.test(t))) return [{ do: "answer", about: /\b(?:bye|goodbye|that's all|that is all)\b/.test(t) ? "bye" : "thanks" }];
  // the cloth itself goes in the shop's bag: "add it to my bag", "2 m of rust viscose to my basket" and,
  // once the shop or the metres have been talked about, "please order it"
  const metres = /\b(\d+(?:\.\d+)?) ?(?:m|met(?:re|er)s?)\b/.exec(t);
  const bagged = /\b(?:add|put|pop|place)\b.*\b(?:to|in|into) (?:my |the |your )?(?:shopping )?(?:bag|basket)\b/.test(t) && !/^(?:what|how|why|where|when|who)\b/.test(t);
  const bought = ["stock", "bag", "cloth"].includes(talk.last) && /^(?:(?:ok(?:ay)?|yes|great|please|and|then|now|i(?:'d| would) like(?: you)? to|i want(?: you)? to|can you|can i|could you|let's|i'll|just)[ ,]+)*(?:order|buy|take|purchase|get) (?:it|them|that|this|those|these|all|the lot|the (?:cloths?|fabrics?|materials?))(?: (?:all|please|now|for me|then|from (?:them|there|the remnant room)))*$/.test(t);
  if ((bagged || bought || (talk.last === "bag" && metres && metres[0] === t)) && !designIn(t)) {
    const own = coloursIn(t).length || fabricIn(t) ? { colours: coloursIn(t), fabric: fabricIn(t) } : null;
    const spoke = ["stock", "bag"].includes(talk.last) && talk.step && talk.step.cloths;
    return [{ do: "bag", cloths: own || spoke || null, ...(metres ? { metres: Number(metres[1]) } : {}) }];
  }
  const small = !bagged && makeIn(t, talk);
  if (small) return small;
  // a new piece to design, another one, or a change to the one just designed (designer.js)
  const cloths = () => { const c = { colours: coloursIn(t), fabric: fabricIn(t) }; return c.colours.length || c.fabric ? c : null; };
  if (talk.last === "complete" && anotherAsk(t)) return [{ do: "complete" }];
  if (talk.created.length && anotherAsk(t)) return [{ ...talk.design, turn: talk.design.turn + 1 }];
  const fresh = !designIn(t) && designAsk(t);
  if (fresh) return [{ ...fresh, turn: 0, cloths: cloths() }];
  const recut = !designIn(t) && changeAsk(t, talk.created);
  if (recut) return [{ ...recut, cloths: cloths(), other: understood(text, { ...talk, created: [] }, again) }];
  if (/\baccessor(?:y|ies)\b/.test(t) && !designIn(t) && !kindsIn(t).length) return [{ do: "leftovers" }];
  // "find me the best matching pieces", "complete the look": what goes with what is on, or suits the figure
  const best = !designIn(t) && !kindsIn(t).some((k) => k !== "all") && pickIn(t);
  if (best) return [best === "me" ? { do: "shape", want: "any", kind: null, ...(themeWords(t).length ? { theme: themeWords(t).join(" ") } : {}) } : { do: "complete" }];
  for (const [about, re] of SMALL) if (re.test(t)) return [{ do: "answer", about }];
  if (/^(?:(?:oh|just|so|god),? )*(?:f+u+c+k+ (?:off|you|this|it|sake)|fuck|wtf|piss off|sod off|shut up|go away|get lost|screw (?:you|this)|shit|crap|bollocks|bullshit|you(?:'re| are) (?:an? )?(?:idiot|moron|useless|stupid|rubbish))(?: (?:now|then|you|mate))?$/.test(t)) return [{ do: "answer", about: "grumble" }];
  const place = pageIn(t);
  if (place) return [{ do: "page", page: place }];
  if ((t === "really" && talk.step) || /^(?:is|are) (?:it|they|that|this|these|everything) all (?:in )?(?:one|the same) (?:colou?r|cloth|fabric)$/.test(t)) return [{ do: "wearing" }];
  if (/^(?:lol|haha+|hehe+|hmm+|hm+|um+|er+m*|oh|ah|really|why|why not|what|huh|omg|meh|whatever|so|and|test+|asdf\w*|ok then|i see|interesting)$/.test(t)) return [{ do: "answer", about: "nudge" }];
  if (new RegExp(`^${DOUBT}$`).test(t)) return [{ do: "unsure" }];
  const undecided = new RegExp(`^${DOUBT}[,.]? (?:so |but |and )?(?=(?:what|which)(?: one)? (?:do|would|should|can|could) |show me |surprise me|you (?:pick|choose|decide)|(?:can|could) you |pick |choose |any ideas)`).exec(t);
  if (undecided) return understood(t.slice(undecided[0].length), talk, again);
  if (YES.test(t)) return talk.offer && !again ? understood(talk.offer, { ...talk, offer: null }, true) : [{ do: "answer", about: "yes" }];
  if (NO.test(t)) return [{ do: "ok" }];
  // "actually no", "nice, but no", "I changed my mind"
  if (/\b(?:actually|wait|but|no),? no$|^(?:(?:no|actually|wait|sorry|oh),? )*i(?:'ve)? changed my mind$/.test(t)) return [{ do: talk.step ? "wrong" : "ok" }];
  // "why are there no sleeves?" is about the figure
  if (/\b(?:there (?:are|is)|(?:are|is) there|there's|i (?:can )?see) no (?:\w+ )?(?:sleeves|skirt|top|trousers|legs|panel)\b/.test(t)) return [{ do: "wearing" }];
  const pal = requestedPalette(t);
  if (pal) return [{ do: "palette", id: pal }];
  // "how many cm is the waist of size 18?" asks for the chart; it does not set a size
  if (/^(?:how (?:many|big|wide)|what(?:'s| is| are| size is)|is|are|does|do)\b/.test(t) && !/\b(?:my|i|i'm|me|cloth|fabric|metres?)\b/.test(t) && sizeIn(t)) return [{ do: "sizes", asked: sizeIn(t).uk }];
  if (measuresIn(t)) {
    // "I'm 5'9 and a size 18": the size first, then the height
    const m = measuresIn(t), s = sizeIn(t.replace(/\b[4-6]\s*(?:'|ft|feet|foot)\s*\d{0,2}|\b1\.\d{1,2}\s*m?\b|\b1[3-9]\d\s*(?:cm)?\b/g, " "));
    if (s && !["bust", "waist", "hip"].every((k) => m.values[k])) return [{ do: "size", ...s }, { do: "measure", ...m }, ...further(t, talk)];
    return [clause(t, talk), ...further(t, talk)];
  }

  if (LANGUAGES.test(` ${t} `) && !designIn(t) && !coloursIn(t.replace(LANGUAGES, " ")).length) return [{ do: "answer", about: "language" }];
  // a number alone: one of the list, a size put right, or a question back
  const num = /^(?:(?:no|sorry|actually|wait|hm+|ok|i meant?|make (?:it|that)),? )*(\d{1,3})$/.exec(t);
  if (num && +num[1] >= 1 && +num[1] <= 3 && (talk.list || talk.browse)) return [{ do: "fit", ref: String(+num[1]), cloths: null }];
  // "I'm 46": an age or a size, so it is asked
  const mine = /^(?:i'm|i am)(?: about| around)? (\d{1,2})$/.exec(t);
  if (mine) return [{ do: "number", n: +mine[1] }];
  if (num) return ["size", "body"].includes(talk.last) ? understood(`size ${num[1]}`, talk) : [{ do: "number", n: +num[1] }];
  // "the red ones", of a list with a red one in it
  if (talk.list && /^the [\w-]+ ones$/.test(t) && (coloursIn(t).length || /\b(?:first|second|last)\b/.test(t))) return understood(t.replace(/ones$/, "one"), talk, again);
  // "1 but shorter", "the third one, in red please", "first one with long sleeves": the pick, then the rest
  const pick = (talk.list || talk.browse) && /^((?:(?:do|try|wear|i want|give me) )?(?:the )?(?:number )?(?:first|second|middle|third|last|1st|2nd|3rd|[123])(?: one)?)(?:,? but| with|,)(?: in)? (?!and\b|then\b)(.+)$/.exec(t);
  if (pick) {
    const c = coloursIn(pick[2]), f = fabricIn(pick[2]);
    if ((c.length || f) && !stripCloth(pick[2], c, f).replace(/\bplease\b/, "").trim()) return understood(`${pick[1].replace(/^do /, "")} in ${pick[2]}`, talk, again);
    const kind = kindsIn(talk.browse || "").filter((k) => k !== "all")[0] || talk.kind;
    return [...understood(pick[1].replace(/^do /, ""), talk, again), ...understood(pick[2], { ...talk, list: false, browse: null, last: "fit", kind }, "rest")];
  }
  // "compare the opera maxi and the eclipse skirt", "what's the difference between the first two?"
  if (/\b(?:compare|difference|versus|vs|which (?:one )?is (?:cheaper|longer|shorter|better))\b/.test(t)) {
    const two = [...new Set(t.split(/ and | or | vs | versus | with |,/).map(designIn).filter(Boolean))];
    if (two.length > 1) return [{ do: "compare", of: two.map((p) => p.id) }];
    const cloths = [...new Set(t.split(/[^a-z]+/).map(fabricIn).filter((f) => f && !f.missing).map((f) => f.ids[0]))];
    if (cloths.length > 1 && !kindsIn(t).length) return [{ do: "feel", of: cloths }];
    if (talk.browse && !fabricIn(t) && !sizeIn(t) && /\b(?:them|these|those|first|second|third|last|two|three)\b/.test(t)) return [{ do: "listed", ref: null }];
  }
  const joined = joining(t, talk);
  if (joined) return joined;
  // "make it all in one colour, navy", "all the same cloth, velvet"
  if (/\b(?:all|everything)\b.*\b(?:one|the same) (?:colou?r|cloth|fabric)\b/.test(t) && !kindsIn(t).some((k) => k !== "all") && (coloursIn(t).length === 1 || fabricIn(t))) return [{ do: "colour", kinds: ["all"], colours: coloursIn(t), fabric: fabricIn(t), words: "" }];
  // "which tops are made of denim?" asks for a list, not for the top to change
  const made = /^(?:what|which) (tops|bodices|sleeves|skirts|minis|trousers|shorts|designs|pieces) (?:are|come|do you have|can i (?:get|have))(?: made)?(?: from| out of| of| in)? (.+)$/.exec(t);
  if (made && (coloursIn(made[2]).length || fabricIn(made[2])) && !stripCloth(made[2], coloursIn(made[2]), fabricIn(made[2]))) return understood(`show me ${made[2]} ${made[1]}`, talk, again);
  const by = /^(?:what|which) ([a-z]+) (?:are|were) (?:made |designed )?by (.+)$/.exec(t);
  if (by && makerIn(by[2])) return understood(`show me ${by[1]} by ${by[2]}`, talk, again);
  // "make the whole outfit cheaper", "the whole outfit for under £60": what it costs now, and cheaper cloth
  if (/\b(?:whole|entire|full) (?:outfit|look|thing|lot)\b/.test(t) && /\b(?:cheaper|under|below|less than|max(?:imum)?|budget)\b/.test(t)) return [{ do: "cloth", budget: true }];
  // "which colours suit grey hair?" is not a colour for the figure
  if (/\b(?:hair|skin(?! ?tight)|eyes|complexion)\b/.test(t) && /\b(?:which|what|suits?|best)\b/.test(t)) return [{ do: "colours", person: true }];
  // "a skirt instead of trousers", "swap the trousers for a skirt": only the new one is asked for
  const swap = /^(.+?),? (?:instead of|rather than|not) (?:the |my |an? )?([a-z]+)$/.exec(t) || /^(?:change|swap|switch|replace) (?:the |my |these |those )?(?<old>[a-z]+) (?:to|for|with|into) (?<new>(?!match\b|go with\b).+)$/.exec(t);
  const [new1, old1] = swap ? (swap.groups ? [swap.groups.new.split(" and ")[0], swap.groups.old] : [swap[1], swap[2]]).map((x) => kindsIn(x).filter((k) => k !== "all")[0]) : [];
  if (new1 && old1 && new1 !== old1 && !/\b(?:colours?|cloths?|fabrics?)\b/.test(t)) return understood(swap.groups ? swap.groups.new : swap[1], talk, again);
  // after a comparison: "which one is cheaper?", "the first one with a white top"
  if (talk.step && talk.step.do === "compare") {
    const asked = /^(?:(?:and|so|but|ok),? )?(?:which|what)(?: (?:one|of (?:them|these|those|the two)))?(?: is|'s| are| costs?| would be)? (?:the )?(?:(cheap(?:er|est)|less|least(?: expensive)?)|more(?: expensive)?|dear(?:er|est)|most(?: expensive)?)(?: one)?$/.exec(t);
    if (asked) return [{ do: "about", design: [...talk.step.of].sort((a, b) => (pieces.find((p) => p.id === a).price - pieces.find((p) => p.id === b).price) * (asked[1] ? 1 : -1))[0] }];
    const plus = /^(.*\b(?:first|second|last|cheaper)\b[^,]*?),? with (.+)$/.exec(t);
    if (plus) return [...understood(plus[1], talk, again), ...understood(plus[2], { ...talk, step: null }, again)];
  }
  // "change the pink to navy", "make the orange skirt black": the first colour says which piece, the second is the new one
  const ask = plainly(t.replace(/^(?:(?:and|then|also|but|next|now),? )+/, ""));
  // "change the pink to navy and the orange to white"
  const both = t.length < 200 && /^((?:change|swap|switch|replace|turn|make) .+?)(?:,? and(?: then)?|,? then) (?:(?:change|swap|switch|replace|turn|make) )?(?:the )?(.+)$/.exec(ask);
  const pair = both && (coloursIn(both[1]).length === 2 || /^\w+ the \w+ \w+$/.test(both[1])) ? [understood(both[1], talk, again), understood(`change the ${both[2]}`, talk, again)] : [];
  if (pair.length && pair.every((x) => x.every((s) => s.was))) return pair.flat();
  if (pair.length && pair[0].every((s) => s.was) && stripCloth(both[2], coloursIn(both[2]), fabricIn(both[2]))) return [...pair[0], ...understood(both[2], { ...talk, kind: null }, again)];
  const dye = /^(?:change|swap|switch|replace|turn|make|can) (?:the |my |this |that )?(?<was>[\w ]+?) (?:(?<what>top|bodice|blouse|shirt|skirt|mini|sleeves|trousers|shorts|legs|dress|jumpsuit|playsuit|outfit|look|one|bits?|parts?|pieces?)(?: (?:to|for|with|into|be|in))?|to|for|with|into|be) (?:a |an )?(?<now>[\w ]+?)(?: one)?(?: (?:instead|too|as well))?$/.exec(ask);
  // "and the orange too": the same new colour
  const same = talk.dye && /^the (\w+)(?: (?:one|bits?|parts?|pieces?))? (?:too|as well)$/.exec(ask);
  if (same && coloursIn(same[1]).length === 1 && !stripCloth(same[1], coloursIn(same[1]), null)) return [{ ...talk.dye, kinds: ["worn"], was: coloursIn(same[1])[0], words: "" }];
  // "make the pink navy", and after one of these "and the orange white"; "sky blue" and "emerald green" stay one colour
  const dyeing = dye || ((talk.dye || /^(?:make|turn|change) /.test(ask)) && /^(?:(?:make|turn|change) )?the (?<was>(?:pink|orange|red|black|white|green|blue|yellow|purple|brown|gr[ea]y|beige|navy(?! blue))(?= )|\w+(?= (?:to|into|be) ))(?: (?:to|into|be))? (?<now>\w+)(?<what>)$/.exec(ask));
  const [was, now] = dyeing ? [coloursIn(dyeing.groups.was), coloursIn(dyeing.groups.now)] : [[], []];
  if (was.length === 1 && (now.length === 1 || (now.length === 2 && /^\w+ and \w+$/.test(dyeing.groups.now))) && (dye || coloursIn(`${was[0].name} ${now[0].name}`)[0].name === was[0].name) && !stripCloth(dyeing.groups.was, was, fabricIn(dyeing.groups.was)) && !stripCloth(dyeing.groups.now, now, fabricIn(dyeing.groups.now)).replace(/^and$/, "")) {
    const what = dyeing.groups.what || "";
    return [{ do: "colour", kinds: [(!/^(?:dress|jumpsuit|playsuit|outfit|look)$/.test(what) && kindsIn(what)[0]) || "worn"], was: was[0], colours: now, fabric: fabricIn(dyeing.groups.now), words: what }];
  }
  // "pink skirt and everything else black"
  const rest1 = /^(.+?),? (?:and|with|but) (?:everything else|the rest|all else)(?: in| is)? (.+)$/.exec(t);
  if (rest1 && ELSE[kindsIn(rest1[1])[0]] && (coloursIn(rest1[2]).length || fabricIn(rest1[2]))) return [...understood(rest1[1], talk, "rest"), { do: "colour", kinds: ELSE[kindsIn(rest1[1])[0]], colours: coloursIn(rest1[2]).slice(0, 1), fabric: fabricIn(rest1[2]), words: "", loose: true }];
  // "everything navy except the sleeves"
  const but = /^(?:(?:please |can you )?(?:make|turn|change|put|colour|dye) )?(?:everything|all(?: of it)?|it all|(?:the )?(?:whole )?(?:outfit|look|lot))(?: in)?\b(.*?),? ?\b(?:except|but|apart from|other than|besides)(?: for)? (?:not )?(?:the |my )?(\w+)\b(?: in)?(.*)$/.exec(t);
  const kept = but && kindsIn(but[2])[0];
  if (ELSE[kept] && (coloursIn(`${but[1]} ${but[3]}`).length || fabricIn(`${but[1]} ${but[3]}`))) {
    const words = `${but[1]} ${but[3]}`;
    return [{ do: "colour", kinds: ELSE[kept], colours: coloursIn(words).slice(0, 1), fabric: fabricIn(words), words: "", loose: true }];
  }
  // "something in sage green, nothing too short": the length is a limit on it, not a change to the figure
  const notShort = /(?:^|,? ?(?:\b(?:but|and) )?)\b(?:nothing|not(?: anything)?) (?:(?:too|very|that|so) )?short\b/;
  if (notShort.test(t) && again !== "rest") {
    const rest = t.replace(notShort, "").replace(/^[ ,.]+|[ ,.]+$/g, "");
    const c = coloursIn(rest), f = fabricIn(rest);
    const loose = !kindsIn(rest).some((k) => k !== "all") && !themeWords(rest).length;
    if (!rest && talk.list && talk.browse) return [{ do: "browse", query: `${talk.browse} long`, page: 1, garment: true }];
    if (rest && loose && (c.length || f)) return talk.last === "outfit" || (talk.whole && !talk.list) ? [{ do: "outfit", theme: talk.theme || "", same: true, length: "long", cloths: { colours: c.slice(0, 1), fabric: f } }] : [{ do: "browse", query: `long skirts in ${[...c.slice(0, 1).map((x) => x.name), f && !f.missing ? f.word : ""].filter(Boolean).join(" ")}`, page: 1, garment: true, lead: "These are the long ones." }];
    if (rest && !loose) return understood(rest, talk, "rest").map((s) => (s.do === "outfit" ? { ...s, length: "long" } : s.do === "browse" && !/\blong|maxi\b/.test(s.query) ? { ...s, query: `${s.query} long` } : s.do === "wear" && s.piece === "n-mini" ? { ...s, piece: "n-midi" } : s.do === "colour" && s.kinds[0] === "skirt" ? { do: "wear", piece: "n-midi", kind: "skirt", cloths: { colours: s.colours, fabric: s.fabric } } : s));
  }
  // "no skirts", "I don't like dresses", "not a skirt, trousers"
  // "I have 2 m of velvet, make the skirt velvet": the order counts
  const order = /\b(?:got|have) \d[\d.]* ?m\w* of [a-z ]+[,.;] ?((?:make|change|turn|put) (?:the|my|it)\b.*)$/.exec(t);
  if (order) return understood(order[1], talk, again);
  // "I've got 1.5 m of denim, can I make a skirt?", "is 1.5m enough for this?": what this outfit needs
  if (/\b\d(?:\.\d+)? ?(?:m|met(?:re|er)s?)\b/.test(t) && /\b(?:enough|(?:(?<!have you )got|(?<!do you )have(?! you))\b.*\bof)\b/.test(t) && !/\btall\b|\bheight\b/.test(t)) return [{ do: "cloth" }];
  // "what do I need to buy and what does it cost?": the cloth list
  if (/\bwhat (?:(?:else )?(?:do|would|will|should) i (?:need|have) to buy|(?:should|do) i buy|to buy)\b|\bshopping list\b/.test(t) && !/\b(?:key|ai)\b/.test(t)) return [{ do: "cloth" }];
  // "I only have £100 for the whole thing made": the cheapest whole outfit, sewn for them or by them
  const purse = /\b(?:have|got|spend|budget|afford|pay)\b[^£\d]{0,30}£ ?(\d{2,4})\b/.exec(t);
  if (purse && /\b(?:made|whole|everything|altogether|all of it|in total|total)\b/.test(t) && !themeWords(t).length && !kindsIn(t).some((k) => k !== "all")) return [{ do: "purse", max: Number(purse[1]) }];
  if (purse && /\bfor (?:an?|one|the|my) (?:new )?(?:dress|gown)\b/.test(t)) return [{ do: "purse", max: Number(purse[1]), as: "dress", query: `a dress up to £${purse[1]}` }];
  // "can I buy a red skirt": nothing is sold ready made; put it on the figure all the same
  if (/\b(?:buy|order|purchase)\b/.test(t) && !fabricIn(t) && !themeWords(t).length && !designIn(t) && (/\b(?:it|this|that|them|these|clothes|dress|outfit|look)\b/.test(t) || kindsIn(t).length) && !/\b(?:cloths?|fabrics?|materials?|metres?|patterns?|remnant|dead ?stock|bag|basket)\b/.test(t)) {
    const wish = kindsIn(t).length && (coloursIn(t).length || themeWords(t).length || /\b(?:an?|some)\b/.test(t)) && !/\b(?:this|that|the|these|it)\b/.test(t) ? understood(`i want ${t.replace(/^.*?\b(?:buy|order|purchase)\b/, "").trim()}`, talk, "rest").filter((s) => !["unknown", "lost"].includes(s.do)) : [];
    return [...wish, { do: "answer", about: "make" }];
  }
  // "the neck is too low for me": designs that cover more
  if (/\b(?:neck(?:line)?|top)(?: is| looks| feels|'s)? (?:a bit |much |way |far )?too (?:low|deep|revealing)\b/.test(t)) return [{ do: "browse", query: "high neck tops", page: 1, garment: true, lead: "These have a higher neck." }];
  const never = /^(?:(?:ok(?:ay)?|and|but|well|fine|yes|yeah|hm+|cool|actually),? )*(?!no an? )(?:(?:i |she )?(?:really )?(?:don't|doesn't|do not|never|hates?|can't|won't) (?:really )?(?:like|wear|want|do|wearing)?|no|not|nothing with|not a fan of) ?(?:a |any )?(skirts?|dress(?:es)?|trousers|shorts|mini(?: skirt)?s?)\b(?: please| for me| on me)?(?:,? (?:but |i want |i'd like |give me |just )?(.+))?$/.exec(t);
  if (never && !coloursIn(never[1]).length) {
    if (never[2] && kindsIn(never[2]).length) return understood(never[2], talk, again);
    if (!never[2] && talk.list && talk.browse && (themeWords(talk.browse).length || coloursIn(talk.browse).length || fabricIn(talk.browse)) && !/^(?:mini|dress)/.test(never[1])) return [{ do: "browse", query: `${talk.browse} no ${never[1].replace(/s?$/, "s")}`, page: 1, garment: true }];
    if (!never[2]) return [/^(?:skirt|dress|mini)/.test(never[1]) ? { do: "wear", piece: "n-trouser", kind: "legs", lead: "Trousers, then.", never: "skirt" } : { do: "wear", piece: "n-mini", kind: "skirt", lead: "A skirt, then.", none: never[1], never: "legs" }];
  }
  // "I don't like it", "not my style": another one, where there is one
  if (/^(?:i )?(?:really )?(?:don't|do not) (?:really |quite )?(?:like|love) (?:it|this|that|them|these|those|any(?: of (?:them|these|those))?|(?:this|the|that) (?:look|outfit|one|design))(?: at all| much)?(?:,? (?:so )?change it)?$|^none of (?:these|those|them)$|^(?:i'm )?not feeling (?:it|this|that|them|these)$|^(?:i )?(?:really )?hate (?:it|this|that|them|these|those|(?:this|the|that) (?:look|outfit|one|design))$|^(?:it|this|that|they)(?:'s|'re| is| are| looks?)? (?:so |really |too |a bit |just )?(?:ugly|hideous|not nice|not me|not for me|not my (?:style|thing|taste|colour))$|^not (?:my (?:style|thing|taste|colour)|for me|me|a fan|keen|sure)$|^(?:yuck|ew+|ugh|no way)$|\banything but (?:this|that|it|these)$|^not the .+ one$/.test(t)) {
    if (talk.last === "browse" && talk.browse) return [{ do: "browse", query: talk.browse, page: talk.page + 1 }];
    if (talk.last === "outfit") return [{ do: "outfit", theme: talk.theme || "", surprise: !talk.theme, again: true, ...(talk.step.do === "outfit" ? { as: talk.step.as, cloths: talk.step.cloths, bare: talk.step.bare, brief: talk.step.brief } : {}) }];
    if (talk.last === "complete") return [{ do: "complete" }];
    if (talk.last === "fit" && talk.browse) return [{ do: "browse", query: talk.browse, page: talk.page, lead: "Here are the others again." }];
    return [["colour", "shade", "palette", "mood"].includes(talk.last) ? { do: "recolour" } : { do: "wrong" }];
  }
  // "only skirts", after "what do you have in velvet"
  const onlyKind = talk.step && talk.step.do === "have" && !talk.list && /^(?:ok |only |just |in |any |and |what about |show me )*(tops|skirts|sleeves|trousers|shorts|dresses)$/.exec(t);
  if (onlyKind) return [{ do: "browse", query: `${[...(talk.step.colours || []).map((c) => c.name), talk.step.fabric && !talk.step.fabric.missing ? talk.step.fabric.word : ""].filter(Boolean).join(" ")} ${onlyKind[1]}`.trim(), page: 1, garment: true }];
  // "even more dramatic please": the same look, further that way
  const further1 = talk.last === "outfit" && /^(?:(?:make it|go|can it be|a) )?(?:(?:a )?(?:bit|little)|even|much|way|still|a lot)* ?more ([\w-]+)$/.exec(t.replace(/,? please$/, ""));
  if (further1 && themeWords(further1[1]).length) {
    const own = (talk.theme || "").split(" ").filter((w) => w && !themeWords(further1[1]).includes(w));
    return [{ do: "outfit", theme: [...own, ...themeWords(further1[1])].join(" "), more: further1[1], again: true, as: talk.step.as, cloths: talk.step.cloths, bare: talk.step.bare, length: talk.step.length, brief: talk.step.brief }];
  }
  const next = followUp(t, talk);
  if (next) return next;
  const ugly = /^(?:i'm )?not (?:really )?an? (\w+) person$/.exec(t) || /^(?:i (?:really )?(?:hate|dislike) )?(?:the |this |those |these )?(\w+)(?: (?:is|are|looks?) (?:so |really |too |a bit )?(?:ugly|hideous|awful|horrible|wrong|bad|not (?:nice|me|for me|my (?:colour|style|thing)))| isn't (?:really )?(?:me|for me|my (?:colour|style|thing)))?$/.exec(t);
  if (ugly && ugly[1] !== t && !/^(?:the |this |those |these )?\w+$/.test(t) && (coloursIn(ugly[1]).length || fabricIn(ugly[1])) && again !== "rest") return understood(`no ${ugly[1]}`, talk, again);
  if (ugly && ugly[1] !== t && /\b(?:hate|dislike|ugly|hideous|awful|horrible|wrong|bad|not nice)\b/.test(t) && kindsIn(ugly[1]).some((k) => k !== "all")) { const k = kindsIn(ugly[1])[0]; return [{ do: "browse", query: `other ${KIND_WORD[k]}`, page: 1, instead: k }]; }
  if (/^(?:(?:please |just |can you |you |could you )*(?:pick|choose|decide|select)(?: (?:one|something|for me|it|some|an outfit))*(?: for me)?|you (?:pick|choose|decide)|dealer's choice|up to you|i don't (?:mind|care)(?:,? (?:you|just) .*)?|i don't know,? you .*)$/.test(t)) return [talk.list ? { do: "fit", ref: "1", chose: true } : { do: "outfit", theme: "", surprise: true }];
  if (/^(?:and |so )?(?:which|what)(?: one| of (?:them|these|those))?(?:'s| is| are| do| would| should)? ?(?:the |you |your |i )?(?:prettiest|nicest|best|favou?rite|coolest|most (?:beautiful|popular|flattering)|recommend\w*|suggest|choose|pick|get|like best|like)(?: one| looking)?$/.test(t)) return [/\b(?:recommend\w*|suggest|choose|pick)\b/.test(t) && !talk.list ? { do: "outfit", theme: "", surprise: true } : talk.list ? { do: "fit", ref: "1", chose: true } : { do: "answer", about: "popular" }];
  if (/^(?:nothing|not|anything) with(?: any)? sleeves(?: please)?$/.test(t)) return understood("no sleeves", talk, again);
  if (/^(?:a |matching |i(?:'d like| want) a )*(?:two|2)[- ]?piece(?: set| suit)?(?: please)?$|^(?:a )?(?:matching )?co-?ords?(?: set)?(?: please)?$/.test(t)) return [{ do: "match", kind: "all", to: "bodice", words: "" }];
  if (talk.browse && /^(?:try |show me |can i see )?(?:the |any |that |those )?(?:other (?:one|two)s?|others|list|options|choices|first (?:three|ones))(?: again)?(?: please)?$/.test(t) && !talk.list) return [{ do: "browse", query: talk.browse, page: talk.page, lead: "Here they are again." }];
  if (/^(?:no|without|not with)(?: any)? (?:zips?|zippers?|buttons?|snaps?|fastenings?)(?: please)?$/.test(t)) return [{ do: "answer", about: "joins" }];
  if (/^(?:please )?(?:can you )?make (?:it|this|that|everything|the (?:look|outfit)) (?:more |really |very )?colou?rful(?: please)?$/.test(t)) return [{ do: "palette", id: "sunset" }];
  // "I don't like floral", "I don't want anything gothic": designs without it
  const leave = /^(?:i )?(?:really )?(?:don't (?:really )?(?:like|want|love)|hate|dislike) (?:anything |any |something |too |the )*([a-z-]+)(?: (?:stuff|things|clothes|designs))?$/.exec(t);
  if (leave && themeWords(leave[1]).length && !kindsIn(leave[1]).length && flipped(t) === t) return [{ do: "browse", query: `${(talk.list && talk.browse) || (/ the /.test(t) && KIND_WORD[talk.kind]) || "designs"} not ${leave[1]}`, page: 1, garment: true, lead: `These leave out “${leave[1]}”.` }];
  // "without pockets", "a skirt with no slit": tags say what a design has, not what it lacks
  const lacks = /^(.*?)\s*\b(?:without|with no|no|that (?:doesn't|don't) have|but not|don't (?:like|want)|hate|remove|get rid of)(?: any| an?| the)? (pockets?|slits?|collars?|lacing|laces|straps?|cuffs?|pleats?|gathers?|embroidery|hoods?|trains?|corsets?)(?: please)?$/.exec(t);
  if (lacks) return [{ do: "browse", query: lacks[1].replace(/^(?:i(?:'d| would)? (?:want|like|need) |give me |show me |ok |and |but )/, "").replace(/^(?:ok|and|but|i|can you|could you)$/, "") || talk.browse || KIND_WORD[talk.kind] || "tops", page: 1, garment: true, lead: `I can’t rule out ${/s$|ing$|ery$/.test(lacks[2]) ? lacks[2] : `a ${lacks[2]}`} in a search: the tags only say what a design has. Its card says more.` }];
  if (/\bprints?\b|\bpatterned\b|\bstrip(?:es|ed|y)\b|\blogos?\b/.test(t) && /^(?:no|not|nothing|without|avoid|i (?:don't like|hate))\b/.test(t)) return [{ do: "answer", about: "plaincloth" }];
  // "anything but black", "no velvet please", "a party dress but not red"
  const instead = /^(?:oh |ah |no )?(?:wait|actually|sorry|hmm+|oops),? no,? (.+)$/.exec(t) || /^no,? ((?:the|my) (?:top|skirt|sleeves|trousers|shorts|bodice) .+)$/.exec(t);
  if (instead && again !== "rest" && talk.step && (coloursIn(instead[1]).length || fabricIn(instead[1])) && (kindsIn(instead[1]).length || !stripCloth(instead[1], coloursIn(instead[1]), fabricIn(instead[1])))) return understood(instead[1], talk, "rest");
  const avoid = again === "rest" ? null : avoidIn(t);
  if (avoid) {
    let { rest, ...out } = avoid;
    // "no velvet, and I can't stand black"
    for (let more = avoidIn(rest); more; more = avoidIn(rest)) {
      out = { ...out, kind: out.kind === more.kind ? out.kind : null, ...Object.fromEntries(["colours", "fabrics", "tones", "words"].map((k) => [k, [...out[k], ...more[k]]])) };
      if (more.rest.length >= rest.length) break;
      rest = more.rest;
    }
    const wanted = rest && !/^(?:please|thanks?|i|me|it|for me|colou?rs?)$/.test(rest) ? understood(rest, talk, "rest").filter((s) => !["unknown", "lost", "ok", "wrong"].includes(s.do) && s.about !== "nudge") : [];
    return wanted.length ? [{ do: "avoid", ...out, quiet: true }, ...wanted] : [{ do: "avoid", ...out, ...(talk.list && talk.browse ? { again: talk.browse, page: talk.page } : {}) }];
  }
  if (/\b(?:can't|cannot|don't know how to) sew\b|\bready[- ]made\b/.test(t)) return [{ do: "answer", about: "make" }];
  const body = plainly(flipped(t).replace(/,? but (?=not (?:too |so )?[\w-]+$)/, " "));
  const asked = body === t ? null : answerFor(t, { kinds: kindsIn(t), colours: coloursIn(t), design: designIn(t) });
  if (asked) return [asked];
  // "I meant the skirt", "the sleeves too": the last change again, on another piece
  const more = /^(?:no,? )?(?:not the [\w ]+?,? )?(?:i (?:meant|mean|was talking about|wanted)|(?:and |now )?(?:do )?(?:the )?same (?:for|to|on|with)|(?:and|now|also)|not that,?)?\s*(?:the |my )?([\w-]+)(?: too| as well| also| instead| please)*$/.exec(body);
  const other = more && kindsIn(more[1])[0];
  if (other && other !== "all" && body !== more[1] && !/^no (?!the |my )/.test(body) && talk.step && (["colour", "shade", "longer", "shorter", "reverse", "off"].includes(talk.step.do) || (talk.step.do === "wear" && talk.step.cloths)) && !coloursIn(body).length && !capsulePiece(body)) {
    if (talk.step.do === "wear") return [{ do: "colour", kinds: [other], ...talk.step.cloths, words: KIND_WORD[other] }];
    const again2 = { ...talk.step, kind: other, kinds: [other], words: KIND_WORD[other], piece: null };
    return /\b(meant|mean|not|wanted|instead|no)\b/.test(body) ? [{ do: "undo", quiet: true }, again2] : [again2];
  }
  if (other && other !== "all" && /\b(meant|mean)\b/.test(body)) {
    const style = talk.list && talk.browse ? themeWords(talk.browse).join(" ") : "";
    return [style ? { do: "browse", query: `${style} ${KIND_WORD[other]}`, page: 1, garment: true } : { do: "plain", kind: other }];
  }
  if (/^(?:no,? )?(?:(?:that|those|it)(?:'s| is| are)? )?(?:not|wrong|isn't) ?(?:(?:that|this|those|these|it|the right)(?: one| ones)?|right|what i (?:meant|wanted|want|mean|asked(?: for)?))?$/.test(body)) return [talk.last === "browse" && talk.browse ? { do: "browse", query: talk.browse, page: talk.page + 1 } : { do: "wrong" }];
  if (/\b(outfit|look|set|combination|combo)\b/.test(body) && !themeWords(body).length && coloursIn(body).length === 2 && !kindsIn(body).some((k) => k !== "all") && !/\b(show me|find|any)\b/.test(body)) {
    const c = coloursIn(body), fabric = fabricIn(body);
    const light = (x) => { const f = cloth((pickCloth(x, fabric) || {}).key); return f ? lab(f.hex)[0] : 0; };
    const [low, top] = [...c].sort((a, b) => light(a) - light(b));
    return [{ do: "colour", kinds: ["upper"], colours: [top], fabric, words: "" }, { do: "colour", kinds: ["base"], colours: [low], fabric, words: "" }];
  }
  // "design me a jacket": no pattern for one here (designer.js draws the rest); the marketplace may have one like it
  const draw = /^(?:i(?:'d| would)? (?:want|like) you to |let's )?(?:design|draw|invent|sketch|create|come up with) (?:me |us |up )?(?:an? |some |the )?(.+)$/.exec(body);
  if (draw && (kindsIn(draw[1]).length || notHere(draw[1]) || /\b(?:jacket|something|piece|garment|clothes)\b/.test(draw[1])) && !/\b(?:outfit|look|dress)\b/.test(draw[1])) return [{ do: "browse", query: draw[1], page: 1, garment: true, lead: "I can design tops, sleeves, skirts and trousers. For that, these are the closest in the marketplace." }];
  // A transformation (see transformation() above). plainly() takes "keep the top but" off the front
  // for the colour and capsule requests, so the sentence as it was said is read as well.
  const change = transformation(body) || (body === t ? null : transformation(flipped(t).replace(/^(?:(?:ok(?:ay)?|so|now|well|right|please|hi|hello|hey|and|then|actually|can you|could you|can i|can we|could i|let's|i want to|i would like to|i'd like to),? )+/, ""), true));
  if (change) return [change];
  // "I have a wedding in June and need a dress, maybe blue, size 16": one look, and the size
  const fits = sizeIn(body);
  const sized = /(?:,? ?\b(?:and |but |also )?(?:i'm|i am|i wear|i take|in|for)? ?(?:an? )?(?:(?:uk|us|eu) )?size (?:(?:uk|us|eu) )?(?:\d{1,2}|xxs|xs|x{0,3}l|small|medium|large|s|m)\b,? ?)/;
  if (fits && !measuresIn(body) && sized.test(body)) {
    const rest = body.replace(sized, ", ").replace(/^[, ]+|[, ]+$/g, "").replace(/^(?:and|but|so|also) /, "").trim();
    if (rest && !/^(?:please|thanks?|i'm|do you have|have you got|is|are|it|this|that|make it|can you make it|what about|for me)$/.test(rest) && (themeWords(rest).length || kindsIn(rest).length || coloursIn(rest).length || fabricIn(rest) || /\bhow much (?:cloth|fabric)\b/.test(rest)) && !/\b(?:do you (?:have|do|make)|up to|available|come in|which|what)\b/.test(body)) return [{ do: "size", ...fits }, ...understood(rest, talk, "rest").filter((s) => !["unknown", "lost"].includes(s.do))];
  }
  if (themeWords(body).length && /\b(?:dress|outfit)\b/.test(body) && !(pieceIn(body) || {}).own && /[,;]| and | but /.test(body) && !/\b(?:show|find|browse|sleeves|trousers|skirt|top|shorts)\b/.test(body) && !/^(?:do|have|is|are|what|which|how)\b/.test(body)) {
    const c = coloursIn(body), f = fabricIn(body);
    return [{ do: "outfit", theme: themeWords(body).join(" "), as: /\bdress\b/.test(body) ? "dress" : null, cloths: c.length || f ? { colours: c.slice(0, 1), fabric: f } : null }];
  }
  // "I'm a goth. All black, dramatic sleeves, long skirt": one look, in that colour
  const allIn = /\b(?:all|everything|head to toe)(?: in)? ([a-z]+(?: [a-z]+)?)\b/.exec(body);
  if (allIn && themeWords(body).length && coloursIn(allIn[1]).length === 1 && coloursIn(body).length === 1 && kindsIn(body).some((k) => k !== "all") && !/\b(?:show|find|browse|search|make|change|turn|except|but)\b/.test(body)) {
    return [{ do: "outfit", theme: themeWords(body).join(" "), cloths: { colours: coloursIn(body), fabric: fabricIn(body) }, ...(/\blong\b(?! sleeves)/.test(body) ? { length: "long" } : {}) }];
  }
  // "the trousers", after a look for the office: trousers in that style
  const part = talk.last === "outfit" && talk.theme && /^(?:(?:just|only|show me|see|other|different) )*(?:the |some |other )?(trousers|skirts?|tops?|sleeves|shorts)$/.exec(body);
  if (part) return [{ do: "browse", query: `${talk.theme} ${part[1]}`, page: 1, garment: true }];
  const whole = clause(body, talk);
  let parts = ((pieceIn(body) || {}).own ? body.replace(/,? (?:but )?(?:without|with no)(?: any)? sleeves\b/, " and no sleeves") : body).split(/\s*(?:[;.]|,? and then |,? then |,? and also |,? also |, and |,| and | & | plus | but )\s*/).map((p) => p.trim()).filter((p) => p && !/^(?:please|thanks?|then|also|and)$/.test(p));
  const apart = parts.flatMap((p) => {
    // ("the Vow bodice in sage over a black mini" is the two of them, as with "with")
    const over = /^(.+?) (?:over|under|above|on top of) (?=(?:an?|the|my|some)\b)(.+)$/.exec(p), w = /^(.+?) with (.+)$/.exec(p) || (over && pieceIn(over[1]) ? over : null), on = /^(.+?) (?:with|for|onto|on top of|on|over|under|above|below) (.+)$/.exec(p), names = on ? [pieceIn(on[1]), pieceIn(on[2])] : [];
    if (names[0] && names[1]) return [on[1], on[2]];
    // "a black skirt with the Vow bodice": the black is the skirt's
    const plain = names[0] ? on[2] : names[1] ? on[1] : "", its = names[0] || names[1];
    if (its && !its.own && kindsIn(plain).some((k) => k !== "all") && (coloursIn(plain).length || fabricIn(plain))) return [on[1], on[2]];
    // "an outfit with the Vow bodice in sage and the Opera maxi in black" is those two
    if (w && parts.length > 1 && /^(?:[\w']+ )*?(?:an?|the) (?:whole |full )?(?:outfit|look|combination)$/.test(w[1]) && !themeWords(w[1]).length && (pieceIn(w[2]) || {}).own) return [w[2]];
    return w && kindsIn(w[1]).length && kindsIn(w[2]).length && (capsulePiece(w[2]) || coloursIn(w[2]).length || fabricIn(w[2]) || (capsulePiece(w[1]) && /^(?:the |some |a )?sleeves$/.test(w[2]))) ? [w[1], w[2]] : [p];
  });
  // "show me the Vow bodice in sage with the Opera skirt in black": named pieces in colours go on, each in its own
  const searching = /^(show|find|browse|search|look|recommend|suggest|do you|have you|is there|are there|any|what|which|who|how|why|where|when)\b/.test(body) && !(pieceIn(apart[0]) && apart.some((p) => (pieceIn(p) || {}).own));
  if (!searching) {
    parts = apart;
    // "white blouse black trousers", "denim skirt white top": no comma, a colour or a cloth for each garment
    if (parts.length < 2) {
      const own = [""];
      for (const word of body.split(" ")) {
        if (kindsIn(own.at(-1)).length && (coloursIn(word).length || fabricIn(word))) own.push(word); else own.push(`${own.pop()} ${word}`.trim());
      }
      if (own.length > 1 && own.every((p) => kindsIn(p).length === 1 && (coloursIn(p).length === 1 || fabricIn(p) || /^jeans$/.test(p))) && new Set(own.map((p) => kindsIn(p)[0])).size === own.length) parts = own;
    }
  }
  if (whole.do !== "outfit" && parts.length > 1 && themeWords(body).length && !kindsIn(body).some((k) => k !== "all") && !/\b(?:make|change|turn|put|add|remove|take|swap|zip|colour|dye|attach)\b/.test(body) && /\b(?:something|anything|looking for|need|want|ideas?)\b/.test(body) && !/\b(?:it|me|her|everything|the (?:look|outfit))\b/.test(body)) return [{ do: "browse", query: body, page: 1, garment: true }];
  if (parts.length < 2 || searching || ["none", "outfit", "answer", "palette", "gain", "measure", "sizes", "match"].includes(whole.do)) return [whole];
  // "add the Quill sleeves, but red", "the Vow bodice, in sage"
  if (whole.do === "fit" && parts.slice(1).every(onlyTint)) return [whole];

  // one colour said for several pieces: "the top and the skirt in black"
  const seen = coloursIn(parts.reduce((all, p) => all.replace(p, unnamed(p, pieceIn(p))), body));
  const said1 = seen.length === 1 ? body.lastIndexOf(seen[0].words || seen[0].name) : -1;
  const one = seen.length === 1 && Object.entries(ONE).every(([k, re]) => k === "all" || body.slice(said1).search(re) < 0) && (kindsIn(body).filter((k) => k !== "all").length > 1 || parts.every(pieceIn)) && parts.filter((p) => coloursIn(unnamed(p, pieceIn(p))).length).length === 1 && coloursIn(parts.at(-1)).length === 1
    && (/\bin [a-z -]+$/.test(body) || !/\b(make|change|turn|put|add)\b/.test(parts.slice(1).join(" ")));
  if (one) parts = parts.map((p, i) => (i === parts.length - 1 ? p : `${p} in ${seen[0].name}`));
  // two colours for one piece: the second is its other side
  if (seen.length === parts.length && !/^(?:all|everything)\b/.test(parts[0]) && kindsIn(body).filter((k) => k !== "all").length <= 1 && parts.slice(1).every((p) => stripCloth(p, coloursIn(p), null).replace(/\b(top|skirt|sleeves|trousers|dress|it|please)\b/g, "").trim() === "")) return [whole];

  // "a high collar top, red colour": the colour belongs to the search before it
  const tint1 = parts.length === 2 && kindsIn(parts[0]).length === 1 && !kindsIn(parts[1]).length ? coloursIn(parts[1]) : [];
  if (tint1.length && !stripCloth(parts[1].replace(/\bcolou?r\b/, ""), tint1, null) && clause(parts[0], talk).do === "browse") return [clause(`${parts[0]} in ${parts[1]}`, talk)];

  const steps = [];
  const lost = [];
  let before = null;
  for (const p of parts) {
    let s = clause(p, talk, before);
    if (s.do === "unknown" || (s.do === "browse" && before)) {
      // no verb of its own: "take off the sleeves and the midi"
      if (before && before.do === "off" && (kindsIn(p).length || capsulePiece(p))) s = { ...clause(`take off ${p}`, talk, before) };
    }
    if (s.do === "wear" && before && before.do === "off" && !WANT.test(p)) s = clause(`take off ${p}`, talk, before);
    if (s.do === "unknown") { lost.push(p); continue; }
    steps.push(s);
    before = { do: s.words === "sleeveless" ? "wear" : s.do, kind: s.kind || (s.kinds && s.kinds[0]) || (s.piece ? kindOfPiece(s.piece) : null) };
  }
  if (!steps.length) return [whole];
  // advice for a body, then "which skirt should I get": the advice has the skirts
  if (steps[0].do === "shape" && steps.slice(1).every((s) => ["browse", "plain", "outfit"].includes(s.do))) return [{ ...steps[0], kind: steps[0].kind || steps.slice(1).map((s) => kindsIn(s.query || "")[0]).find(Boolean) || null }];
  // two searches at once: keep the sentence whole
  const looks = steps.filter((s) => s.do === "browse");
  if (looks.length === 2 && /(?<![£\d])\b\d{1,2} (?:on |for |in )?(?:my |the |an? )?(?:top|skirts?|trousers|bottoms?)\b/.test(body)) return [{ do: "mysize" }];
  if (looks.length === 2 && steps.length === 2 && kindsIn(looks[0].query)[0] && kindsIn(looks[1].query)[0] && kindsIn(looks[0].query)[0] !== kindsIn(looks[1].query)[0]) return [{ ...looks[0], lead: `One at a time: these are the ${KIND_WORD[kindsIn(looks[0].query)[0]]}. Then say “show me ${looks[1].query.replace(/^(?:show me |find me )?(?:an? |the |some )?/, "")}”.` }];
  if (looks.length > 1 || (steps.length === 1 && lost.length)) return whole.do === "unknown" ? steps : [whole];
  if (lost.length) steps.push({ do: "lost", words: lost });
  return steps;
}
