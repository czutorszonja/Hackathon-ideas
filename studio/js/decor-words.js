// "Can you add some gold embroidery all over?" read without an AI: the decoration a message asks for
// (decoration.js), which part it is for, and the rest of the message for understand.js. Pure, no DOM.
import { MAX_DECOR, SURFACE_WORKS } from "./decoration.js";

const COLOURS = [
  ["antique-gold", "antique gold|old gold|dull gold|bronze"], ["rose-gold", "rose gold"], ["gold", "gold(?:en)?|metallic gold"], ["silver", "silver(?:y)?|metallic"], ["copper", "copper"], ["gunmetal", "gunmetal|dark silver|pewter"],
  ["ivory", "ivory|cream|off[- ]white"], ["white", "white"], ["black", "black"], ["oxblood", "oxblood|burgundy|wine|dark red"], ["red", "red|scarlet"], ["coral", "coral"], ["orange", "orange"], ["yellow", "yellow"],
  ["blush", "blush|pale pink|light pink"], ["pink", "(?:hot |bright )?pink"], ["lilac", "lilac|lavender"], ["purple", "purple|violet"], ["navy", "navy(?: blue)?|dark blue"], ["sky", "sky(?: blue)?|light blue|pale blue|baby blue"], ["blue", "blue"],
  ["teal", "teal|turquoise"], ["sage", "sage(?: green)?|light green|pale green"], ["green", "(?:dark |emerald )?green|emerald"], ["brown", "brown|chocolate"], ["tonal", "tonal|matching|the same colou?r|same[- ]colou?r(?:ed)?|self[- ]colou?r(?:ed)?"],
];
const COLOUR = COLOURS.map(([, re]) => re).join("|");
const threadIn = (t) => { for (const [id, re] of COLOURS) if (new RegExp(`\\b(?:${re})\\b`).test(t)) return id; return null; };

const MOTIF_WORDS = [
  ["vine", "vines?|ivy|branches|foliage|botanicals?"], ["leaf", "leaf|leaves"], ["rose", "roses?"], ["blossom", "flowers?|florals?|blossoms?|daisies|petals|bouquets?"], ["scroll", "scrolls?|scrollwork|swirls?|baroque|rococo|filigree"],
  ["star", "stars?|starry|constellations?|celestial"], ["moon", "moons?|crescents?"], ["sun", "suns?|sunbursts?|sunrays?"], ["butterfly", "butterfl(?:y|ies)"], ["heart", "hearts?"], ["dot", "dots?|spots?|polka dots?"],
  ["fan", "fans?|art deco|deco|scallops?|gatsby"], ["lattice", "lattice|trellis|diamonds|diamond pattern|geometric|quilting"],
];
const MOTIF = MOTIF_WORDS.map(([, re]) => re).join("|");
const motifIn = (t) => { for (const [id, re] of MOTIF_WORDS) if (new RegExp(`\\b(?:${re})\\b`).test(t)) return id; return null; };

// what each word means; "decoration" and "detail" leave the choice to the script
const WORK_WORDS = [
  ["embroidery", "embroider(?:y|ed|ies|ing)?|stitch(?:ing|ed|es)?|thread(?:work)?|needlework|appliqu[eé]s?"], ["sequins", "sequins?|sequin(?:n)?ed|paillettes|glitter(?:y)?|sparkl(?:es?|y)|rhinestones?|crystals?"], ["beads", "beads?|beaded|beading|beadwork"], ["print", "prints?|printed|printing"],
  ["piping", "piping|piped|edging"], ["braid", "braid(?:ing|ed)?|ribbon trim|gold trim|trim(?:mings?|s|med)?|borders?"], ["pearls", "pearls"], ["lace", "lace(?: trim| edging| edges?)?"], ["fringe", "fring(?:e|es|ing|ed)|tassels?"],
  ["ruffle", "ruffles?|ruffled|frills?|frilly|flounces?"], ["buttons", "buttons?"], ["bow", "bows?"], ["any", "decorations?|decorated|decorate|decorative|details?|detailing|embellish(?:ments?|ed)?|ornaments?|ornamentation|ornate|accents?"],
];
const WORK = WORK_WORDS.map(([, re]) => re).join("|");
const GARMENT = "dress|gown|top|tops|bodice|blouse|shirt|tee|t-shirt|waistcoat|corset|sleeves?|skirts?|mini|midi|maxi|trousers|pants|shorts|legs|jumpsuit|playsuit|outfit|look|pieces?|designs?|ones?|styles?|jeans|jacket|coat|panel";
const PARTS = [["sleeve", "sleeves?"], ["skirt", "skirts?|mini|midi|maxi"], ["legs", "trousers|pants|shorts|legs|jeans"], ["bodice", "bodice|top|blouse|shirt|waistcoat|corset|tee"]];
const PLACE_WORDS = [
  ["all-over", "all over|everywhere|allover|all[- ]over|cover(?:ed|ing)?|every ?where|throughout|head to toe"], ["neckline", "neck ?lines?|necks?|collars?|v[- ]neck"], ["cuff", "cuffs?|wrists?|ends? of (?:the|my) sleeves?"],
  ["rising", "rising|growing up|up from the hem|from the hem up(?:wards)?|climbing"], ["falling", "falling|cascading|from the (?:shoulders?|neck|waist) down(?:wards)?|raining"], ["hem", "hems?|hemline|bottom edges?|bottom"], ["waist", "waist(?:line|band)?|belt"],
  ["front", "(?:at |on |across |down )?(?:the )?(?:front|chest|centre front|middle)|a (?:big|large|single)"], ["back", "(?:on |across |down )?(?:the |my )?back"],
];
const SEE = /^(?:please |and |ok |so )?(?:show|find|browse|search|suggest|list|recommend|what|which|who|how (?:much|many|do|does|is|long)|do you|is|are|does|why|tell|have you|where|i want to see|got any)\b|\bmarketplace\b|\bfrom the (?:collective|shop)\b|\bby [a-z]+ (?:song|varga)\b/;
const NEW = /\b(?:design|create|draw|draft|invent) (?:me|us|an?|some|my|something|new)\b/;
const OFF = new RegExp(`\\b(?:remove|take off|take away|without|lose|no more|get rid of|undecorate|unpick)\\b[^.]*?\\b(?:${WORK})\\b|\\btake (?:the |all (?:the |of the )?|that )?(?:\\w+ ){0,2}(?:${WORK})\\b[^.]*\\boff\\b|^no (?:${COLOUR} )?(?:${WORK})\\b`);

/** "ADJ embroidered swans": what a drawing would need an AI for. */
const wishOf = (t) => { const m = new RegExp(`\\bembroider(?:ed)? (?:an?|some|the|two|three|little|big|small)? ?(?:${COLOUR})? ?((?!${WORK}|${MOTIF}|${GARMENT}|${COLOUR}|all\\b|on\\b|over\\b|in\\b|it\\b|this\\b|that\\b|the\\b|my\\b|design|pattern|everything)[a-z]{3,}s?)\\b`).exec(t) || new RegExp(`\\bembroidery (?:of|with) (?:an?|some|the|little|big|small)? ?((?!${WORK}|${MOTIF}|${COLOUR}|flowers)[a-z]{3,})`).exec(t); return m ? m[1] : null; };

// a fabric that comes embroidered or printed is a fabric to wear (understand.js FABRIC_WORDS), not work to add
const READY = /\b(?:embroidered|printed|patterned) (?:\w+ )?(?:silk|satin|wool|crepe|viscose|cottons?|fabrics?|cloths?|materials?)\b|\b(?:fabrics?|silk|crepe|viscose|materials?) (?:\w+ )?(?:that (?:is|are|comes?) |already )+(?:embroidered|printed|patterned)\b/;
// "print the pattern", "print it at home": paper, not fabric
const PAPER = /\bprint(?:ed|ing)?\b(?:(?! (?:on|onto) )[^,.])*\b(?:patterns?|pdf|at home|paper|instructions|page|svg|file)\b|\b(?:patterns?|pdf)\b[^,.]*\bprint(?:ed|able|ing)?\b(?! on)|\bprint (?:it|this|that|them)(?: out)?$/;
/** "Can someone really stitch this?", "how much would the embroidery cost?", "where do I get it printed?" */
export function artworkAsk(text) {
  const t = String(text || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[!?.]+/g, " ").replace(/\s+/g, " ").trim(), work = "(?:embroider(?:y|ed|er|ers|ing)?|stitch(?:ed|es|ing)?|sequins?|beads?|beading|needlework)";
  if (READY.test(t)) return false;
  if (/\bprint(?:ed|ing)?\b.*\b(?:my|our) own\b.*\b(?:fabric|material)\b/.test(t)) return true;
  if (new RegExp(`\\b(?:cost|price|how much|expensive|estimate|quote|afford)\\b.*\\b(?:${work}|print(?:ed|ing)?)\\b|\\b(?:${work}|printing|get (?:it|this) printed)\\b.*\\b(?:cost|price|expensive|estimate|quote)\\b`).test(t) && !PAPER.test(t)) return true;
  if (/\bembroiderer\b|\bfabric print(?:er|ers|ing)\b|\bprint(?:er|ers|ing (?:shop|company|service)) for (?:the |my )?fabric\b/.test(t)) return true;
  if (new RegExp(`\\b(?:someone|somebody|anyone|anybody|who|where|really|actually|for real|in real life|in reality)\\b.*\\b${work}\\b|\\b(?:get|have) (?:the |this |my |it |that )+(?:\\w+ )?${work}(?: (?:done|made))?$|\\b${work}\\b.*\\b(?:be (?:made|done|sewn)|real(?:ly)?|in real life|possible|file|artwork)\\b`).test(t)) return true;
  return /\b(?:someone|somebody|anyone|who|where)\b.*\bprint(?:ed)?\b.*\b(?:fabric|on it|design|motifs?|this|it)\b|\bget (?:it|this|the (?:fabric|design|motifs?|print)) printed\b/.test(t) && !PAPER.test(t);
}

/**
 * The decoration a message asks for, or null when it asks for none.
 *
 * :param text: The visitor's message.
 * :return: {decor: [...], kind: "sleeve"|"skirt"|"legs"|"bodice"|null, rest: the message without it, off: true to
 *   take work off, works: which works were named, recolour: only a new colour for what is there, wish: a drawing no motif has}.
 */
export function decorAsk(text) {
  let t = ` ${String(text || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[!?]+/g, " ").replace(/\s+/g, " ").trim()} `;
  // "I'd like a black skirt with silver stars" names a garment nobody has made yet: it is designed
  t = t.replace(new RegExp(`\\b(?:i want|i need|i'd like|i would like|i'd love|can i (?:have|get)|could i (?:have|get)|give me|make me) (?=(?:an?|some) (?:[\\w-]+ ){0,4}(?:${GARMENT})\\b.*\\b(?:with|in|covered)\\b.*(?:\\b(?:embroider|sequin|bead|pearl)|\\b(?:${COLOUR}) (?:(?:little|small|big|tiny) )?(?:${MOTIF})\\b))`), "design me ");
  // "put a pattern on it", "add a floral pattern": a print, said another way
  t = t.replace(/\b(add|put|have|want|like|with) (an?|some) ((?:[\w-]+ ){0,2})patterns?\b(?! (?:piece|paper|cutter|maker))/g, "$1 $2 $3print").replace(/\bpatterned with\b/g, "printed with");
  // "make the hair bow": sewn from what is left of the fabric and worn in the hair (understand.js SMALL_MAKES), not on the clothes
  if (/\bhair ?bows?\b/.test(t)) return null;
  const named = WORK_WORDS.filter(([, re]) => new RegExp(`\\b(?:${re})\\b`).test(t)).map(([id]) => id);
  if (READY.test(t) || artworkAsk(t)) return null;
  if (named.includes("print") && PAPER.test(t.trim())) named.splice(named.indexOf("print"), 1);
  const fresh = NEW.test(t);
  // "add gold stars", "cover it in little flowers": a motif is enough where something is added
  const motifOnly = !named.length && new RegExp(`\\b(?:add|sew|embroider|decorate|cover(?:ed)?|scatter|put|with)\\b[^.]*?\\b(?:${COLOUR}|some|little|small|big|tiny|lots of|a few|in|with) (?:${COLOUR} )?(?:little |small |big |tiny )?(?:${MOTIF})\\b(?! (?:puff |bell |bodice|${GARMENT}))`).test(t);
  const bare = !named.length && new RegExp(`^(?:some |more |little |small |big |tiny )*(?:${COLOUR}) (?:little |small |big |tiny )?(?:${MOTIF})(?: please| all over| everywhere| on (?:it|the|my) ?\\w*| too)*$`).test(t.trim()); // "gold stars please"
  if (!named.length && !motifOnly && !bare) return null;
  // "sequins" on its own is a search, as every single word is
  if (SEE.test(t.trim()) || new RegExp(`^(?:${WORK})$`).test(t.trim())) return null;
  if (!fresh && /\b(?:something|anything|an outfit|a look) (?:\w+ ){0,2}(?:with|in)\b/.test(t)) return null;
  if (OFF.test(t)) return { decor: [], kind: partOf(t.split(/,|\band (?=make|change|put|add)/)[0]), works: named, off: true, rest: rid(t, OFF) };
  // "the lace sleeves", "a sequin top": a garment to look for, not work to sew, unless a new one is designed
  const ofGarment = new RegExp(`\\b(?:${WORK})(?: \\w+)? (?:${GARMENT.replace("|designs?", "")})\\b`).test(t);
  const does = new RegExp(`\\b(?:add|sew|stitch|embroider|decorate|embellish|cover|trim|edge|finish|scatter|give|need|needs|want|like|love|have|make|put|change|do|can you|could you|how about|what about|more|with|in)\\b`).test(t) || bare || new RegExp(`^ ?(?:(?:some|${COLOUR}) )*(?:${WORK})\\b`).test(t.trim());
  if (!fresh && ((ofGarment && !/\b(?:add|sew|stitch|embroider|decorate|embellish)\b/.test(t)) || !does)) return null;
  // trims that are also a shape or a style ("a dress with ruffles") are looked for, unless they are sewn on to something
  const sews = /\b(?:add|sew|stitch|embroider|decorate|embellish|cover|trim|edge|scatter|print|give (?:it|this|the|my)|put|can you|could you|how about|i (?:want|need|would like|'d like) (?:some )?)\b/.test(t) || new RegExp(`\\bmake (?:it|this|the [a-z]+) (?:more )?(?:${WORK})\\b`).test(t) || new RegExp(`\\b(?:make|change|turn) (?:the |my )?(?:${WORK})\\b`).test(t) || new RegExp(`\\b(?:make|turn) (?:it|this|the \\w+)\\b.* with\\b.*\\b(?:${WORK}|${MOTIF})\\b`).test(t)
    || new RegExp(`^ ?(?:(?:some|and|a|now|with|${COLOUR}) )*(?:${WORK}) (?:on|at|around|round|along|down|over|to)\\b`).test(t);
  if (!fresh && !sews && !bare && !/\bembroider|\bsequin|\bbead|\bprinted\b/.test(t)) return null;
  if (!fresh && !sews && new RegExp(`\\b(?:an?|some) (?:\\w+ ){0,3}(?:${GARMENT})\\b`).test(t)) return null;

  const phrase = phraseOf(t), said = phrase.words;
  const recolour = named.length > 0 && new RegExp(`\\b(?:make|change|turn) (?:the |my )?(?:${COLOUR} )?(?:${WORK})\\b`).test(t);
  const works = [...new Set(named.length ? named : ["embroidery"])], decor = [];
  const colour = recolour ? threadIn(t.replace(new RegExp(`^.*?\\b(?:${WORK})\\b`), "")) || threadIn(said) : null;
  let placed = false, last = colour;
  // "silver stars and pearls on the neckline": each thing has its own thread and its own place; a bare "and hem" is a place more
  const things = [];
  for (const chunk of said.split(/\s*,\s*|\s+(?:and|plus|with)\s+/)) {
    const work = WORK_WORDS.filter(([, re]) => new RegExp(`\\b(?:${re})\\b`).test(chunk)).map(([id]) => id), motif = motifIn(chunk);
    if (things.length && !work.length && !motif) things.at(-1).text += ` ${chunk}`;
    // "gold embroidery with pink roses" is one idea in two threads: the flowers take the second
    else if (things.length && !work.length && threadIn(chunk) && !things.at(-1).motif && things.at(-1).work.includes("embroidery")) { const one = things.at(-1); if (threadIn(one.text)) { one.accent = threadIn(chunk); one.text += ` ${chunk.replace(new RegExp(`\\b(?:${COLOUR})\\b`, "g"), " ")}`; } else one.text += ` ${chunk}`; one.motif = motif; }
    // "gold vines and leaves" is one idea too
    else if (things.length && !work.length && !threadIn(chunk)) { if (!things.at(-1).motif) things.at(-1).motif = motif; things.at(-1).text += ` ${chunk.replace(new RegExp(`\\b(?:${MOTIF})\\b`, "g"), " ")}`; }
    else things.push({ text: chunk, work, motif });
  }
  for (const { text: one, work: names, motif, accent } of things) {
    if (!names.length && !motif) continue;
    const some = /\b(?:some|a (?:little|bit|touch|hint)|a few|subtle|just|delicate|small)\b/.test(one), own = recolour ? colour : threadIn(one);
    let places = PLACE_WORDS.filter(([, re]) => new RegExp(`\\b(?:${re})\\b`).test(one)).map(([id]) => id);
    if (places.includes("back") && !/\bfront\b/.test(one)) places = places.filter((q) => q !== "front"); // "a big sun on the back"
    placed ||= places.length > 0;
    const size = /\b(?:tiny|small|little|fine|delicate)\b/.test(one) ? "small" : /\b(?:big|large|bold|huge|oversized)\b/.test(one) ? "large" : "medium";
    const surface = (work) => {
      const at = places.length ? places : work === "embroidery" && some ? ["rising"] : ["all-over"];
      const m = motif || { sequins: "star", beads: "dot", print: "blossom" }[work] || (at.some((q) => ["neckline", "hem", "cuff", "waist"].includes(q)) ? "scroll" : "vine");
      return at.map((place) => ({ work, motif: m, place, colour: own || last || { embroidery: "gold", print: "ivory" }[work] || "silver", ...(work === "print" && !own && !last ? { pick: true } : {}), size, ...(accent ? { accent } : {}) }));
    };
    const trim = (work) => {
      const c = own || { pearls: "ivory", lace: "ivory", ruffle: "tonal", bow: "tonal" }[work] || last || "gold";
      // with no place named each trim goes where a dressmaker puts it; piping and braid run along every edge
      const usual = partOf(one) === "sleeve" ? { pearls: "cuff", lace: "cuff", ruffle: "cuff", fringe: "cuff" }[work] : { pearls: "neckline", lace: "hem", ruffle: "hem", fringe: "hem" }[work];
      let at = places.filter((q) => ["neckline", "waist", "hem", "cuff"].includes(q)); if (!at.length && usual) at = [usual];
      return at.length ? at.map((place) => ({ work, place, colour: c, size })) : [{ work, colour: c, size }];
    };
    for (const work of names.length ? names : ["embroidery"]) {
      // "some gold decoration": one main idea and one quiet partner in the same thread
      if (work === "any") { if (works.length === 1) decor.push(...surface("embroidery").map((d) => ({ ...d, ...(motif || places.length ? {} : { motif: "scroll" }) })), ...(places.length ? [] : [{ work: "piping", colour: own || last || "gold", size: "medium" }])); }
      else if (SURFACE_WORKS.includes(work)) decor.push(...surface(work));
      else if (!(work === "braid" && names.length > 1 && /\btrim/.test(one))) decor.push(...trim(work));
    }
    last = own || last;
  }
  const motif = motifIn(said);
  return { decor: decor.slice(0, MAX_DECOR), kind: fresh ? null : partOf(phrase.where), works, off: false, recolour: recolour && !motif && !placed ? colour : null, fresh, wish: motif ? null : wishOf(t), rest: phrase.rest };
}

function partOf(t) { const hit = PARTS.filter(([, re]) => new RegExp(`\\b(?:${re})\\b`).test(t)).map(([id]) => id); return hit.length === 1 ? hit[0] : null; }
const tidyRest = (t) => t.replace(/\b(?:can|could|would) you(?: please)?\s*(?=$|,|and\b)/g, " ").replace(/^\s*(?:please|also|and|then|now|but|or|,|\.|with|add|put|i want|i'd like|i would like|give it|give me|it)\b\s*/g, " ").replace(/(?:\s|,|\band\b|\bwith\b|\bbut\b|\bplease\b|\balso\b|\badd\b|\btoo\b)+$/g, " ").replace(/^[\s,.;]+|[\s,;]+$/g, "").replace(/\s+,/g, ",").replace(/\s+/g, " ").trim();
const rid = (t, re) => { const x = tidyRest(t.replace(re, " ")); return /[a-z]{3}/.test(x) ? x : ""; };

/** The part of the sentence that is about the work, where it goes, and what is left: "…, and make the skirt shorter". */
function phraseOf(t) {
  // one clause at a time: a clause with no work in it is another request
  const parts = t.split(/(\s*[,;.]\s*(?:and |then |also |but )?|\s+(?:and then|then|and also|but also)\s+|\s+and (?=(?:make|change|put|take|remove|turn|shorten|lengthen|can|could|i|give|zip|swap|wear)\b))/);
  const mine = [], rest = []; let on = ""; // on: "make the skirt blue with silver stars" is about the skirt
  const re = new RegExp(`\\b(?:${WORK})\\b`), add = new RegExp(`\\b(?:add|sew|embroider|decorate|cover(?:ed)?|scatter|put|with)\\b.*\\b(?:${MOTIF})\\b`);
  for (let i = 0; i < parts.length; i += 2) {
    let c = parts[i];
    // "a skirt with a slit, in black silk with gold vines", "a skirt with gold vines in black silk": the fabric is the garment's
    if (NEW.test(t)) {
      const own = new RegExp(`^\\s*(in (?:(?!\\b(?:${WORK}|${MOTIF})\\b).)+?)\\s+(?:with|covered in|decorated with)\\s+(?=.*\\b(?:${WORK}|${MOTIF})\\b)`).exec(c);
      if (own) { rest.push(own[1]); c = c.slice(own[0].length); }
      const after = new RegExp(`^(.*\\b(?:${WORK})\\b.*?)\\s+(?:and (an? (?:[\\w-]+ )?(?:slit|split|train|peplum))\\s+)?(in (?:[\\w-]+ ){0,2}(?:silk|satin|velvet|wool|crepe|cotton|denim|linen|viscose|nylon|ripstop|twill|poplin|drill|ponte|chambray))\\s*$`).exec(c);
      if (after) { rest.push(`${after[2] ? `with ${after[2]} ` : ""}${after[3]}`); c = after[1]; }
    }
    if (re.test(c) || add.test(c)) {
      // "design me a green velvet dress with gold vines": the garment goes one way, the work the other
      const m = new RegExp(`^(.*?\\b(?:${GARMENT}|(?<=make |turn )(?:it|this))\\b.*?)\\s+(?:with|and|in|that has|covered in|decorated with)\\s+((?:(?!\\b(?:${GARMENT})\\b).)*?\\b(?:${WORK}|${MOTIF})\\b.*)$`).exec(c);
      // "a skirt in emerald velvet with gold vines": the fabric goes with the garment ("covered in gold with pearls" is work)
      // ("a skirt with a slit in black silk with gold vines": so does the way it is cut)
      const by = m && /^\s+(in|with|and|that has)\s/.exec(c.slice(m[1].length))?.[1], cut = m && /^(?:an? |some )?(?:[\w-]+ ){0,2}(?:slits?|splits?|pleats?|pockets?|necks?|necklines?|collars?|trains?|peplums?|waists?|waistbands?|hems?|backs?|gathers|darts|folds|drapes?)\b/.test(m[2]);
      const wears = m && !/\b(?:covered|decorated)$/.test(m[1]) && (by === "in" || (by && cut)) && new RegExp(`^((?:(?!\\b(?:${WORK}|${MOTIF})\\b).)+?)\\s+(?:with|covered in|decorated with|that has)\\s+(.+)$`).exec(m[2]);
      if (wears) { m[1] += ` ${by} ${wears[1]}`; m[2] = wears[2]; }
      if (m && !new RegExp(`\\b(?:${WORK})\\b`).test(m[1])) { mine.push(m[2]); if (NEW.test(c) || /\b(?:make|change|turn|wear|try|put on)\b/.test(m[1])) { rest.push(m[1]); on = m[1]; } else mine.push(m[1]); continue; }
      if (NEW.test(c)) { mine.push(c); rest.push(c.replace(new RegExp(`(?:\\b(?:${COLOUR}) )?\\b(?:${WORK})(?:[- ](?:embroidered|beaded))?\\b`, "g"), " ")); continue; }
      mine.push(c);
    } else if (new RegExp(`^\\s*(?:(?:some|more|little|small|big|tiny) )*(?:${COLOUR}) (?:\\w+ )?(?:${MOTIF})\\b`).test(c)) mine.push(c);
    else if (!/^\s*(?:but )?i (?:can|could)(?:n't|not| not) see\b|\bthere(?:'s| is) no\b/.test(c)) rest.push(c); // "I couldn't see any gold" is why, not a request
  }
  const words = mine.join(" ");
  return { words, where: `${words} ${on}`, rest: tidyRest(rest.join(" , ")) };
}

/**
 * A short follow-up to decoration already asked for: "only on the hem", "bigger flowers", "more". `before` is what the
 * visitor's message before this one asked for; null when that was something else, or when this is a request of its own.
 */
export function decorNext(text, before) {
  const t = String(text || "").toLowerCase().replace(/[’‘`]/g, "'").replace(/[!?.,]+/g, " ").replace(/\s+/g, " ").trim(); if (!before || before.off) return null;
  const same = { works: before.works, kind: null, off: false, recolour: null, fresh: false, wish: null, rest: "", next: true };
  const only = /^(?:(?:no|actually|but|please|can you|make it|put it|have it|i want it) )*(?:just|only) (?:on|at|around|along) (?:the |my )?(.+?)(?: please)?$/.exec(t);
  if (only) { const place = PLACE_WORDS.filter(([id, re]) => id !== "all-over" && new RegExp(`\\b(?:${re})\\b`).test(only[1])).map(([id]) => id)[0], kind = partOf(only[1]); return place || kind ? { ...same, move: place || null, kind } : null; }
  const size = new RegExp(`^(?:(?:make|can you make|please|with|a bit|much|even|the|them|it|${MOTIF}) )*(bigger|larger|bolder|smaller|finer|tinier)(?: (?:please|${MOTIF}|${WORK}|ones))*$`).exec(t);
  if (size && !new RegExp(`\\b(?:${GARMENT})\\b`).test(t)) return { ...same, resize: /big|larg|bold/.test(size[1]) ? "large" : "small" };
  return /^(?:(?:a (?:lot|bit|little)|even|some|much|add|please) )*more(?: (?:of it|please|gold|silver|everywhere|all over))*$/.test(t) ? { ...same, move: "all-over" } : null;
}
/** The kinds of piece each word means. */
export const DECOR_OF_KIND = { sleeve: ["sleeve"], skirt: ["skirt-base", "skirt-length"], legs: ["shorts-base", "trouser-leg"], bodice: ["bodice"] };
