// "Who can sew this near Leeds?", "someone who knows latex", "book Ruth on Wednesday": what a visitor without an AI key
// says about the seamstresses, as steps for the no-key script (fallback/script-model.mjs).
//
//   seamstressAsk(text, talk)   {do: "seamstress", near, style} to look, or with one of these to answer: join, cancel, more,
//                               no, how, real, unknown, each, or who with a fact about them (contact, times, price, where,
//                               sews); or {do: "fitting", who, when} to book; or null
//   mentionsMaker(text)         whether the words name a seamstress at all
//   talk.last, talk.people, talk.where: what the talk is about, who was named last, and whether a place was asked for
import { SEAMSTRESSES, noWants, wantsIn, wordFor } from "./seamstresses.js";
import { coloursIn, fabricIn } from "./understand.js";

const plain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim()
  .replace(/\bse(?:a|e|ea)?m+(?:st|t|s)?res+(?=(?:es)?\b)/gi, "seamstress"); // "seemstress", "seamtress"
const MAKER = "(?:seamstress(?:es)?|seamster|dress ?makers?|sewists?|tailoress(?:es)?|couturiers?|(?:local|good|nearest|closest|an?|the|my|any|some|find) (?:good |local |nearby |real )?tailors?(?!-| made)|tailors? (?:in|near|around|close to))";
const CLOTHES = "(?:outfits?|looks?|dress(?:es)?|gowns?|pieces?|clothes|costumes?|suits?|skirts?|tops?|blouses?|bodices?|sleeves|jackets?|trousers|shorts|corsets?|designs?)";
const SEW = `(?:sew|make|stitch|do) (?:it|this|these|that|them|(?:(?:a|an|my|the|this|these|some) )?(?:[\\w-]+ ){0,2}?${CLOTHES})`;
const WHO = new RegExp(`\\b${MAKER}\\b|\\bwho (?:can|could|will|would|might) ${SEW}\\b|\\b(?:can|could|will|would|is there) (?:someone|somebody|anyone|anybody)(?: \\w+){0,3}? ${SEW}\\b|\\b(?:someone|somebody|anyone|anybody|person|people)(?: \\w+){0,2}? (?:to|who can|that can|who could) ${SEW}\\b|\\bwho (?:can|could) sew\\b|\\bwho sews (?!(?:it|this|that|these|them|the clothes|the pieces|your|my)\\b)|\\b(?:someone|somebody|anyone|anybody) (?:who |that )?(?:can sew|sews)\\b|\\b(?:get|have|want|need) (?:it|this|these|that|them) (?:made|sewn|sewed|stitched)\\b`, "i");
/** Asked of us, not of a seamstress: "can you sew this for me?", "can you sew this outfit and post it to me?". */
const US = new RegExp(`\\b(?:can|could|will|would|do) (?:you|szugar|you guys) (?:please )?(?:(?:sew|stitch) (?:it|this|these|that|them|(?:my|the|this|these) (?:[\\w-]+ )?(?:outfit|look|dress|pieces?|clothes|skirt|top|trousers))\\b|make (?:it|this|one|them) for me)`, "i");
/** "I want it made in red", "make this for me in blue", "I need it made longer": a change to the clothes, not a seamstress. */
const CHANGE = /\b(?:get|have|want|need) (?:it|this|these|that|them) (?:made|sewn|sewed|stitched)\b(.*)$|\bmake (?:it|this|one|them) for me\b(.*)$/i;
const change = (t) => { const m = CHANGE.exec(t), rest = m && (m[1] || m[2] || "").trim(); return Boolean(rest && !MAKERS.test(t) && !/\b(?:by|near)\b/i.test(rest) && (coloursIn(rest).length || fabricIn(rest) || wantsIn(rest).fabrics.length || /\b(?:longer|shorter|bigger|smaller|wider|slimmer|tighter|looser|fuller|size|sleeves?|with|without|like)\b/i.test(rest))); };
/** They sew themselves and want to be on the page. */
const JOINING = new RegExp(`\\b(?:i'm|i am|we're|we are) (?:also )?(?:an? )?(?:\\w+ )?(?:${MAKER}|tailors?)\\b|\\b(?:join|register|sign up|apply)\\b.*\\b${MAKER}|\\b(?:become|be) (?:an? |one of your )${MAKER}`, "i");
const FITTING = /\b(?:book|arrange|schedule|set up|organi[sz]e|make|get|(?:can|could) (?:i|we) have|i(?:'d| would) like|i want)\b(?: me| us)?(?: in)?(?: for)?(?: an?| the| my)? ?(?:first |free |real )?(?:fittings?|appointments?|video calls?)\b/i;
const BOOK = /\bbook(?:ing)?\b/i, MEET = /\b(?:book(?:ing|ed)?|fittings?|appointments?)\b/i;
/** "I don't want to book Ruth", "Ruth is too expensive": the opposite of a booking. */
const NOT = /\b(?:don'?t|do not|doesn'?t|not|no|never|nobody|none|later|too (?:expensive|dear|far|much|pricey))\b/i;
/** "How do I book?", "do I have to book?", "is it free to book?" */
const HOW = /^(?:(?:ok(?:ay)?|so|and|but|wait)[, ]+)*(?:how (?:do|does|can|would|could|to|much|long)|do i (?:have|need)|must i|should i|why (?:do|should|would)|is it (?:free|safe|possible)|is (?:the )?(?:booking|a fitting)|does (?:the |a )?(?:booking|fitting)|what happens|what does (?:the |a )?(?:booking|fitting)|what is a fitting|is there an? (?:fee|charge|cost|deposit))\b/i;
/** "Are they real?", "is Ruth made up?", "can I trust these reviews?" */
const REAL = /\b(?:real(?: people| person| humans?)?|really exist|exist|fake|made[- ]?up|invented|fictional|fictitious|genuine|vetted|verified|insured|qualified|trust(?:ed|worthy)?|legit|ai[- ]generated)\b/i;
const THEM = /\b(?:she|her|hers|he|him|his|they|them|their|theirs|that person|this person)\b/i;
/** What is asked about somebody the talk has named, and the word the script answers it by. */
const FACTS = [["contact", /\b(?:address|phone|telephone|number|e-?mail|contact|get in touch|reach|message|website|instagram|whatsapp)\b/i], ["price", /\b(?:charges?|costs?|prices?|rates?|how much|fee|expensive|cheap(?:er)?)\b/i],
  ["times", /\b(?:free|available|availability|slots?|times|when (?:is|are|can|does|do)|what days?|which days?)\b/i], ["where", /\b(?:where|how far|how close|far away|based|located|live)\b/i], ["", /\b(?:tell me (?:more )?about|who is|who's|about|show me|see|profile|portfolio|work|pictures|photos|reviews?|ratings?|rated|experience|experienced|years|any good|sewn|made)\b/i]];
const NOT_PLACE = /^(?:me|my (?:area|place|town|city)|here|us|person|time|the (?:area|uk|studio|marketplace)|this|that|it|them|general|total|real life|a hurry|black|white)$/i;
const POSTCODE = /\b([a-z]{1,2}\d[a-z\d]?(?:\s*\d[a-z]{2})?)\b/i;
const END = "(?=$|[.?!;]|,? (?:who|that|for|to|with|please|and|but|or|experienced|specialis\\w+|if|then|now|thanks)\\b)";
const NEAR = new RegExp(`\\b(?:near(?:est)?(?: to)?|around|close(?:st)? to|(?:closest|nearest) \\w+ to|not far from|from|based in|live in|i'm in|i am in|in|at)\\s+(?!me\\b)([a-z][\\w' -]*?(?:, ?[a-z][\\w' -]*?)?)${END}`, "gi");

const NAMES = SEAMSTRESSES.map((p) => ({ name: p.name, first: plain(p.name).split(" ")[0].toLowerCase(), all: plain(p.name).toLowerCase() }));
/** A person of the network named in the words, by their whole name or their first name. */
export function personIn(text) {
  const t = plain(text).toLowerCase();
  return (NAMES.find((n) => t.includes(n.all)) || NAMES.find((n) => new RegExp(`(?<!\\b(?:the|an?|my|diy|sewing) )\\b${n.first}\\b`).test(t)) || { name: null }).name;
}
/** The place named in the words, or "". "in velvet" and "near me" name none. */
export function placeSaid(text) {
  const t = plain(text);
  for (const m of t.matchAll(NEAR)) {
    const at = m[1].replace(/^the /i, "").replace(/ (?:area|please)$/i, "").trim().split(/ (?:near|around|close to|in|at|from) /i).at(-1);
    if (at && !NOT_PLACE.test(at) && noWants(wantsIn(at)) && !coloursIn(at).length && !/\b(?:fabric|colou?r|style|outfit|dress|skirt|top)\b/i.test(at)) return at;
  }
  const code = POSTCODE.exec(t);
  return code && /\d/.test(code[1]) && !/^a4$/i.test(code[1]) ? code[1].toUpperCase() : "";
}
/** The style and fabric asked for, in the words of the profiles: "corsets, latex". wantsIn reads them back the same. */
const styleSaid = (text, near) => { const w = wantsIn((near ? plain(text).replace(near, " ") : plain(text)).replace(/\btailors?\b/gi, " ")); return [...w.styles, ...w.fabrics].map(wordFor).join(", "); };
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b";
const WHEN = new RegExp(`\\b(${[
  "(?:(?:the )?first |on |this |next )?(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\\b[^.?!]*",
  `(?:the )?(?:\\d{1,2}(?:st|nd|rd|th)?|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth)(?: of)? ${MONTH}[^.?!]*`, `${MONTH} (?:the )?\\d{1,2}(?:st|nd|rd|th)?\\b[^.?!]*`, "(?:the )?\\d{1,2}(?:st|nd|rd|th)\\b[^.?!]*",
  "(?:today|tonight|tomorrow|next week|(?:this |next |the |at the )?weekend)\\b[^.?!]*", "(?:in the |this )?(?:morning|afternoon|evening)\\b", "(?:at )?\\d{1,2}(?::\\d{2}|(?::\\d{2})? ?[ap]m)\\b[^.?!]*", "(?:the )?(?:second|third|last) (?:time|slot|date|one)\\b",
].join("|")})`, "i");
const whenSaid = (text) => (WHEN.exec(plain(text)) || ["", ""])[1].replace(/^on /i, "").replace(/ (?:please|thanks|thank you)$/i, "").trim();
const START = "(?:(?:ok(?:ay)?|yes|great|perfect|good|please|and|then|now|so|let's|i'll|i'd|i would|i want|like|go|to|with|for|take|choose|pick|have|the|can you|could you)[ ,]+)*";
const FIRST = new RegExp(`^${START}(?:closest|nearest|local|first|near)(?: (?:one|person|seamstress))?(?: please)?$`, "i"), OTHER = new RegExp(`^${START}(?:best match|best(?: one)?|second|other|better match|match)(?: (?:one|person|seamstress))?(?: please)?$`, "i");

const MAKERS = new RegExp(`\\b${MAKER}`, "i");
export const mentionsMaker = (text) => MAKERS.test(plain(text));
/** Words after "book" that are not a name. */
const NOT_NAME = new RegExp(`^(?:an?|the|my|me|us|it|her|him|them|they|she|he|one|this|that|these|those|now|then|for|on|at|in|with|to|and|or|if|please|asap|first|second|third|last|next|closest|nearest|best|other|same|any(?:one|body|time)?|some(?:one|body)?|fittings?|appointments?|video|call|meeting|time|slot|free|your|today|tonight|tomorrow|online|instead|again|early|later|soon|mon|tue|wed|thu|fri|sat|sun|(?:mon|tues|wednes|thurs|fri|satur|sun)day|${MONTH}|seamstress(?:es)?|tailors?|dressmakers?|match|\\d.*)$`, "i");

export function seamstressAsk(text, talk = {}) {
  let t = plain(text).replace(/[.!]+$/, "");
  if (!t || t.length > 400) return null;
  if (JOINING.test(t)) return { do: "seamstress", join: true };
  const about = ["seamstress", "fitting"].includes(talk.last), names = talk.people || [];
  if (REAL.test(t) && !placeSaid(t) && !/^(?:please )?(?:find|get|book|i (?:need|want)|i'd like)\b/i.test(t) && (MAKERS.test(t) || personIn(t) || (about && (THEM.test(t) || /\b(?:people|persons?|reviews?|ratings?|profiles?|these|those|this|it|network)\b/i.test(t))))) return { do: "seamstress", real: true };
  if ((/\b(?:cancel|unbook|call off)\b/i.test(t) && (about || MEET.test(t) || personIn(t))) || (talk.booked && /^(?:(?:no|actually|wait|sorry|oh),? )*(?:undo(?: (?:it|that))?|i(?:'ve)? changed my mind)$/i.test(t))) return { do: "seamstress", cancel: true };
  if (HOW.test(t) && MEET.test(t) && !/\b(?:cost|price)\b.*\b(?:outfit|dress|this|fabric)\b/i.test(t)) return { do: "seamstress", how: true };
  // "no, book Nell": what comes after the no counts; "I don't want to book Ruth" books nobody
  if (NOT.test(t)) {
    const last = t.split(/[,.;] ?| but /i).at(-1).trim();
    if (last !== t && BOOK.test(last) && !NOT.test(last)) t = last;
    else if (!/\?$/.test(t) && !placeSaid(t) && ((about && (MEET.test(t) || personIn(t))) || (BOOK.test(t) && (personIn(t) || MAKERS.test(t) || /\bfitting/i.test(t))) || (about && /\btoo (?:expensive|dear|far|much|pricey)\b/i.test(t)))) return { do: "seamstress", no: true };
  }
  if (about && /\b(?:who|anyone|someone|somebody) else\b|^(?:show me )?(?:more|others|the others|all of them|everyone)$/i.test(t)) return { do: "seamstress", more: true };
  // "open the seamstresses page", "show me Ruth Calder's profile"
  if (/\b(?:open|show|see|view|visit|go to|take me to|browse|look at)\b.*\bseamstresses\b(?:'? (?:page|list|network|profiles?))?$/i.test(t) && !placeSaid(t)) return { do: "seamstress", page: true };
  if (!about && !BOOK.test(t) && personIn(t) && (/\b(?:profile|portfolio)\b/i.test(t) || t.toLowerCase().includes(plain(personIn(t)).toLowerCase()))) return { do: "seamstress", who: personIn(t) };
  if (change(t)) return null;
  const people = names, who = personIn(t), asks = WHO.test(t);
  // "what does she charge?", "is Ruth free on Friday?", "show me her work": about the one the talk has named
  const one = about && !BOOK.test(t) && !asks && (who || (THEM.test(t) && ((talk.step && talk.step.who) || people[0])));
  const fact = one && FACTS.find(([, re]) => re.test(t));
  if (fact) return { do: "seamstress", who: one, ...(fact[0] ? { fact: fact[0] } : {}) };
  const can = one && /\b(?:can|does|do|could|is|are|has|have|good)\b/i.test(t) && wantsIn(t);
  if (can && !noWants(can)) return { do: "seamstress", who: one, fact: "sews", style: styleSaid(t, "") };
  const named = !who && about && /\bbook (?:in )?(?:with )?([a-z][a-z'-]+)/i.exec(t);
  if (named && /^(?:everyone|everybody|all|both)$/i.test(named[1])) return { do: "seamstress", each: true };
  if (named && !NOT_NAME.test(named[1])) return { do: "seamstress", unknown: named[1].replace(/^./, (c) => c.toUpperCase()) };
  // booking: a name, "the closest", or whoever was named first
  if ((BOOK.test(t) && (who || about)) || FITTING.test(t) || (about && who && t.split(" ").length < 9 && !/\?$/.test(t)) || (about && people.length && (FIRST.test(t) || OTHER.test(t) || whenSaid(t) && t.split(" ").length < 7))) {
    const chosen = who || (/\b(?:best match|second|other)\b/i.test(t) && !/\b(?:second|other) (?:time|slot|date|of|[a-z]*(?:uary|ch|ril|may|june?|july?|ust|ber))\b/i.test(t) ? people[1] : talk.last === "fitting" && talk.step && talk.step.who) || people[0];
    if (chosen) return { do: "fitting", who: chosen, when: whenSaid(t) };
    return { do: "seamstress", near: placeSaid(t), style: styleSaid(t, placeSaid(t)) };
  }
  if (US.test(t)) return { do: "seamstress", near: placeSaid(t), style: "", us: true };
  if (asks) { const near = placeSaid(t); return { do: "seamstress", near, style: styleSaid(t, near) }; }
  if (!about) return null;
  const busy = /\b(?:make|show|add|remove|change|design|create|wear|try|swap|undo|redo|fabric|how|why|what does|cost|price|colou?r|help)\b/i.test(t.replace(/^what about\b/i, ""));
  // the answer to "Where are you?"
  if (talk.where && !busy && t.split(" ").length < 8 && !/^(?:no|nope|yes|yeah|ok|okay|never ?mind|forget it|thanks?|thank you|not now)\b/i.test(t)) return { do: "seamstress", near: placeSaid(t) || t.replace(/^(?:i'm |i am |i live |we're |it's )?(?:in |near |from |at )?/i, "").replace(/,? (?:please|thanks)$/i, ""), style: (talk.step && talk.step.style) || "" };
  // "and in Bristol?", "someone who knows latex", "who is best for a wedding dress"
  const near = placeSaid(t), style = styleSaid(t, near);
  if (!busy && t.split(" ").length < 12 && (near || (style && /\b(?:someone|anyone|who|what about|experienced|knows|good (?:at|with)|specialis\w+)\b/i.test(t)))) return { do: "seamstress", near, style: style || (near && talk.step && talk.step.style) || "" };
  return null;
}
/** The people an answer of the fitting room names, in its order. */
export const peopleIn = (answer) => [...String(answer).matchAll(/\*\*[^*:]+: ([^*]+)\*\*/g)].map((m) => m[1]).filter((n) => NAMES.some((x) => x.name === n));
