// "Who can sew this near Leeds?", "someone who knows latex", "book Ruth on Wednesday": what a visitor without an AI key
// says about the seamstresses, as steps for the no-key script (fallback/script-model.mjs).
//
//   seamstressAsk(text, talk)   {do: "seamstress", near, style, join} or {do: "fitting", who, when}, or null
//   talk.last, talk.people, talk.where: what the talk is about, who was named last, and whether a place was asked for
import { SEAMSTRESSES, noWants, wantsIn, wordFor } from "./seamstresses.js";

const plain = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();
const MAKER = "(?:seamstress(?:es)?|seamster|dress ?makers?|sewists?|tailoress(?:es)?|couturiers?|(?:local|good|nearest|closest|an?|the|my|any|some|find) (?:good |local |nearby |real )?tailors?)";
const SEW = "(?:sew|make|stitch|do) (?:it|this|these|that|them|(?:my|the|this|these) (?:[\\w-]+ )?(?:outfit|look|dress|pieces?|clothes|skirt|top|trousers|corset|design))";
const WHO = new RegExp(`\\b${MAKER}\\b|\\bwho (?:can|could|will|would|might) ${SEW}\\b|\\b(?:can|could|will|would|is there) (?:someone|somebody|anyone|anybody)(?: \\w+){0,3}? ${SEW}\\b|\\b(?:someone|somebody|anyone|anybody|person|people)(?: \\w+){0,2}? (?:to|who can|that can|who could) ${SEW}\\b|\\b(?:someone|somebody|anyone) who (?:can sew|sews)\\b|\\b(?:get|have|want|need) (?:it|this|these|that|them) (?:made|sewn|sewed|stitched)\\b`, "i");
/** Asked of us, not of a seamstress: "can you sew this for me?", "can you sew this outfit and post it to me?". */
const US = new RegExp(`\\b(?:can|could|will|would|do) (?:you|szugar|you guys) (?:please )?(?:(?:sew|stitch) (?:it|this|these|that|them|(?:my|the|this|these) (?:[\\w-]+ )?(?:outfit|look|dress|pieces?|clothes|skirt|top|trousers))\\b|make (?:it|this|one|them) for me)`, "i");
/** They sew themselves and want to be on the page. */
const JOINING = new RegExp(`\\b(?:i'm|i am|we're|we are) (?:also )?(?:an? )?(?:\\w+ )?(?:${MAKER}|tailors?)\\b|\\b(?:join|register|sign up|apply)\\b.*\\b${MAKER}|\\b(?:become|be) (?:an? |one of your )${MAKER}`, "i");
const FITTING = /\b(?:book|arrange|schedule|set up|organi[sz]e|make|get|have|i(?:'d| would) like|i want)\b(?: me| us)?(?: in)?(?: for)?(?: an?| the| my)? ?(?:first |free |real )?(?:fittings?|appointments?|video calls?|meeting)\b/i;
const BOOK = /\bbook\b/i;
const NOT_PLACE = /^(?:me|my (?:area|place|town|city)|here|us|person|time|the (?:area|uk|studio|marketplace)|this|that|it|them|general|total|real life|a hurry|black|white)$/i;
const POSTCODE = /\b([a-z]{1,2}\d[a-z\d]?(?:\s*\d[a-z]{2})?)\b/i;
const END = "(?=$|[.?!;]|,? (?:who|that|for|to|with|please|and|but|or|experienced|specialis\\w+|if|then|now|thanks)\\b)";
const NEAR = new RegExp(`\\b(?:near(?:est)?(?: to)?|around|close(?:st)? to|(?:closest|nearest) \\w+ to|not far from|from|based in|live in|i'm in|i am in|in|at)\\s+(?!me\\b)([a-z][\\w' -]*?(?:, ?[a-z][\\w' -]*?)?)${END}`, "gi");

const NAMES = SEAMSTRESSES.map((p) => ({ name: p.name, first: plain(p.name).split(" ")[0].toLowerCase(), all: plain(p.name).toLowerCase() }));
/** A person of the network named in the words, by their whole name or their first name. */
export function personIn(text) {
  const t = plain(text).toLowerCase();
  return (NAMES.find((n) => t.includes(n.all)) || NAMES.find((n) => new RegExp(`\\b${n.first}\\b`).test(t)) || { name: null }).name;
}
/** The place named in the words, or "". "in velvet" and "near me" name none. */
export function placeSaid(text) {
  const t = plain(text);
  for (const m of t.matchAll(NEAR)) {
    const at = m[1].replace(/^the /i, "").replace(/ (?:area|please)$/i, "").trim();
    if (at && !NOT_PLACE.test(at) && noWants(wantsIn(at)) && !/\b(?:fabric|colou?r|style|outfit|dress|skirt|top)\b/i.test(at)) return at;
  }
  const code = POSTCODE.exec(t);
  return code && /\d/.test(code[1]) && !/^a4$/i.test(code[1]) ? code[1].toUpperCase() : "";
}
/** The style and fabric asked for, in the words of the profiles: "corsets, latex". wantsIn reads them back the same. */
const styleSaid = (text, near) => { const w = wantsIn((near ? plain(text).replace(near, " ") : plain(text)).replace(/\btailors?\b/gi, " ")); return [...w.styles, ...w.fabrics].map(wordFor).join(", "); };
const WHEN = /\b((?:on |this |next )?(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\b[^.?!]*|\d{1,2}(?:st|nd|rd|th)?(?: of)? (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[^.?!]*|(?:at )?\d{1,2}:\d{2}|(?:the )?(?:second|third|last) (?:time|slot|date|one))/i;
const whenSaid = (text) => (WHEN.exec(plain(text)) || ["", ""])[1].replace(/^on /i, "").replace(/ (?:please|thanks|thank you)$/i, "").trim();
const START = "(?:(?:ok(?:ay)?|yes|great|perfect|good|please|and|then|now|so|let's|i'll|i'd|i would|i want|like|go|to|with|for|take|choose|pick|have|the|can you|could you)[ ,]+)*";
const FIRST = new RegExp(`^${START}(?:closest|nearest|local|first|near)(?: (?:one|person|seamstress))?(?: please)?$`, "i"), OTHER = new RegExp(`^${START}(?:best match|best(?: one)?|second|other|better match|match)(?: (?:one|person|seamstress))?(?: please)?$`, "i");

export function seamstressAsk(text, talk = {}) {
  const t = plain(text).replace(/[.!]+$/, "");
  if (!t || t.length > 400) return null;
  if (JOINING.test(t)) return { do: "seamstress", join: true };
  const about = ["seamstress", "fitting"].includes(talk.last);
  if (about && /^(?:please |can i |i want to |how do i )*(?:cancel|unbook)\b/i.test(t)) return { do: "seamstress", cancel: true };
  if (about && /\b(?:who|anyone|someone|somebody) else\b|^(?:show me )?(?:more|others|the others|all of them|everyone)$/i.test(t)) return { do: "seamstress", more: true };
  const told = /\b(?:tell me (?:more )?about|who is|who's|about|show me|see|profile|portfolio|work)\b/i.test(t) && !BOOK.test(t) && personIn(t);
  if (told && about) return { do: "seamstress", who: told };
  const people = talk.people || [], who = personIn(t), asks = WHO.test(t);
  // booking: a name, "the closest", or whoever was named first
  if ((BOOK.test(t) && (who || about)) || FITTING.test(t) || (about && who && t.split(" ").length < 9 && !/\?$/.test(t)) || (about && people.length && (FIRST.test(t) || OTHER.test(t) || whenSaid(t) && t.split(" ").length < 7))) {
    const chosen = who || (/\b(?:best match|second|other)\b/i.test(t) && !/\b(?:second|other) (?:time|slot|date)\b/i.test(t) ? people[1] : talk.last === "fitting" && talk.step && talk.step.who) || people[0];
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
