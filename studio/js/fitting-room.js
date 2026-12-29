// The fitting room's two jobs, as the agents' tools run them (site-actions.js): find who can sew the outfit, and book
// the fitting the visitor chose. Plain data in and out, no DOM: the Seamstresses page (seamstress-page.js) shows the
// same people in the same order, and hears of a booking by the event "szugar:fitting".
//
//   findSeamstress(page, {near, style})        who is closest, and who suits the style best
//   checkFitting(page, {seamstress, time})     what a booking would say, before the visitor is asked
//   bookFitting(page, {seamstress, time})      keeps it in this browser; nobody is contacted
import { NEAR_MILES, book, booked, byMatch, fittings, lastPlace, lookNear, named, noWants, outfitOf, sewing, wantsIn, wordFor } from "./seamstresses.js";
import { countryName, distanceWords, miles, placeWords, tooBig } from "./places.js";

const and = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const all = (w) => (noWants(w) ? null : and([...w.styles, ...w.fabrics].map(wordFor)));

/** What they should be good at: the visitor's own words first, else what the outfit on the mannequin asks for. */
export function wantsFor(page, style = "") {
  const outfit = outfitOf(page), said = wantsIn(style);
  if (noWants(said)) return { wants: outfit ? outfit.wants : null, asked: null, outfit };
  const asked = { ...said, garments: outfit ? outfit.wants.garments : [] };
  return { wants: asked, asked, outfit };
}

/** Whether they come to a fitting in person, or meet by video call: with a known place, by the distance. */
const kindOf = (inPerson) => (inPerson ? "fitting" : "video call");

/** One person as the agents read them. */
function told(x, page, country) {
  const p = x.person, outfit = outfitOf(page), s = outfit && sewing(p, outfit.pieces);
  return {
    name: p.name, town: p.country === country ? p.town : `${p.town}, ${countryName(p.country)}`, distance: distanceWords(x.miles, country), inPerson: x.inPerson,
    ...(p.rating ? { rating: p.rating, yearsSewing: p.years } : { rating: "none yet, a new profile" }),
    price: s ? `£${s.pounds} to sew the outfit, about ${s.hours} hours` : `£${p.rate} an hour`,
    ...(x.missing.length ? { doesNotSew: x.missing.map(wordFor) } : {}),
    ...(x.similar.length ? { similarPiecesSewn: x.similar.slice(0, 3), similarCount: x.similar.length } : {}),
    ...(x.knows.length ? { knowsWhatYouNeed: and(x.knows.map(wordFor)) } : {}), experiencedIn: p.knows.map(wordFor),
    freeTimes: fittings(p).map((f) => f.said),
  };
}

/**
 * Who can sew the outfit: the closest to `near` (a town or postcode; the last one looked at when left out), and
 * the best match for the style and fabric in the same country.
 *
 * :return: {ok, near, guessed, outfit, lookingFor, closest, bestMatch, also, sameNameElsewhere, page}, or {ok: false, field: "near", reason}.
 */
export async function findSeamstress(page, { near = "", style = "" } = {}) {
  const { wants, asked, outfit } = wantsFor(page, style), town = String(near || "").trim();
  const got = await lookNear(town, wants, { asked, agent: true });
  if (!got) {
    const big = town && (await tooBig(town));
    return { ok: false, field: "near", reason: big ? `"${big}" is too big to measure from. Ask which town, or for the first half of a UK postcode.` : town ? `I don't know "${town}". Ask for a bigger town close by, or the first half of a UK postcode.` : "Ask where the visitor is: a town, or the first half of their postcode, is enough. No map service gets it." };
  }
  const { place, closest, match, list } = got, tell = (x) => told(x, page, place.country), same = match && closest && match.person === closest.person;
  const more = (noWants(wants) ? list : byMatch(list)).filter((x) => x !== closest && x !== match && !x.person.own && x.person.country === place.country).slice(0, 3);
  return {
    ok: true,
    near: placeWords(place),
    ...(place.near ? { guessed: `"${town}" is not on the list, so this is ${place.name}: say so, and ask if it is right` } : {}),
    outfit: outfit ? outfit.name : "nothing on the mannequin",
    lookingFor: all(wants),
    ...(!noWants(wants) && !match ? { nobodyDoes: `Nobody in the network does ${all(wants)} yet` } : {}),
    closest: tell(closest),
    bestMatch: same ? "the same person" : match ? tell(match) : null,
    also: more.map((x) => `${x.person.name}, ${x.person.town}, ${distanceWords(x.miles, place.country)}`),
    ...((place.others || []).length && !place.sure ? { sameNameElsewhere: place.others.map((o) => `${o.name}, ${countryName(o.country)}`) } : {}),
    page: `Seamstresses, open now. Closer than ${NEAR_MILES} miles means a fitting in person. A demo: the people, their work and ratings are made up, the distances are real. Tell the visitor so.`,
  };
}

const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"], MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const COUNT = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10 };
/** The free time someone means: its id, "Fri 8 Jan, 10:00", "Friday", "January 2nd", "tomorrow at 2pm", "next week", "the second one", or nothing for the first. Null when they are not free then. */
export function slotFor(person, words = "", now = new Date()) {
  const free = fittings(person, now);
  let t = String(words || "").trim().toLowerCase().replace(/[.!]+$/, "").replace(/^(?:on|for|at|this) /, "");
  if (!t || /^(?:(?:the |their |her |his )?(?:very )?(?:first|next|earliest|soonest)(?: (?:free|available|possible|open))?(?: (?:one|time|slot|date|day|fitting|appointment|call|opening))?(?: (?:you|they|she|he) (?:have|has))?|any(?: ?time)?|whenever|as soon as possible|asap)$/.test(t)) return free[0];
  const exact = free.find((f) => f.id.toLowerCase() === t || f.said.toLowerCase() === t);
  if (exact) return exact;
  const nth = /^(?:the )?(second|2nd|third|3rd|last)(?: (?:one|time|slot|date|fitting|appointment))?$/.exec(t);
  if (nth && !/^(?:the )?\d..$/.test(t)) return free[{ second: 1, "2nd": 1 }[nth[1]] ?? 2];
  // "the second of January" is a date; "tomorrow", "next week" and "in the afternoon" are worked out from today
  t = t.replace(new RegExp(`\\b(${Object.keys(COUNT).join("|")}) (?:of )?(?=(?:${MONTHS.join("|")})[a-z]*\\b)`), (_, w) => `${COUNT[w]} `);
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (/\btomorrow\b/.test(t) ? 1 : 0)), week = /\bnext week\b/.test(t), end = /\bweekend\b/.test(t), part = /\b(morning|afternoon|evening|after work)\b/.exec(t);
  const single = /\b(?:today|tonight|tomorrow)\b/.test(t), monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((8 - now.getDay()) % 7 || 7)), later = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 7);
  const day = /\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*\b/.exec(t), clock = /\b(\d{1,2})(?::(\d{2})| ?(am|pm))\b/.exec(t), month = new RegExp(`\\b(${MONTHS.join("|")})[a-z]*\\b`).exec(t);
  const date = /\b(\d{1,2})(?:st|nd|rd|th)?\b(?!:| ?[ap]m)/.exec(t.replace(/\d{1,2}:\d{2}/, " "));
  if (!day && !clock && !month && !date && !week && !end && !part && !single) return null;
  return free.find((f) => {
    const [ymd, hm] = f.id.split("T"), [y, mo, d] = ymd.split("-").map(Number), [h, mi] = hm.split(":").map(Number), on = new Date(y, mo - 1, d), week_ = DAYS[on.getDay()];
    const hour = clock && (clock[3] === "pm" ? (Number(clock[1]) % 12) + 12 : Number(clock[1]));
    return (!day || day[1] === week_) && (!single || +on === +from) && (!week || (on >= monday && on < later)) && (!end || ["sat", "sun"].includes(week_)) && (!part || (part[1] === "morning" ? h < 12 : part[1] === "afternoon" ? h >= 12 && h < 17 : h >= 17)) && (!month || MONTHS[mo - 1] === month[1]) && (!date || Number(date[1]) === d) && (!clock || ((hour === h || hour + 12 === h) && Number(clock[2] || 0) === mi));
  }) || null;
}

/** Everything a booking says, or why it can't be: {ok, person, slot, kind, outfit, price, theyGet} or {ok: false, reason, field}. */
export function checkFitting(page, { seamstress = "", time = "" } = {}) {
  const person = named(seamstress);
  if (!person) return { ok: false, field: "seamstress", reason: `Nobody called "${String(seamstress).slice(0, 60)}" is in the network.` };
  const slot = slotFor(person, time);
  if (!slot) return { ok: false, field: "time", reason: `${person.name} is not free then. Free: ${fittings(person).map((f) => f.said).join("; ")}.` };
  const outfit = outfitOf(page), s = outfit && sewing(person, outfit.pieces);
  return {
    ok: true, person, slot, outfit, kind: kindOf(nearby(person)),
    price: s ? `£${s.pounds} to sew it, about ${s.hours} hours. Nothing is paid here.` : `£${person.rate} an hour. Nothing is paid here.`,
    theyGet: outfit ? "the sewing pattern and the tech pack, with the measurements they are drafted for, and the fabric list" : "the time, and nothing else about you",
  };
}
/** In person when they are close to the place looked at last; with no place, a fitting at theirs. */
function nearby(person) {
  const at = lastPlace();
  return !at || miles(at, person) <= NEAR_MILES;
}

/** Keep the fitting in this browser, one for each seamstress. Nobody is contacted: it is a demo. */
export function bookFitting(page, args = {}) {
  const c = checkFitting(page, args);
  if (!c.ok) return c;
  const { person, slot, kind, outfit } = c, before = booked().find((b) => b.who === person.id);
  if (!book({ who: person.id, at: slot.id, said: slot.said, byPost: kind !== "fitting", outfit: outfit ? outfit.name : null })) return { ok: false, field: "seamstress", reason: "This browser can't keep a booking: its storage is full or turned off." };
  if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new CustomEvent("szugar:fitting", { detail: { who: person.id } }));
  return {
    ok: true, booked: `A ${kind} with ${person.name}, ${person.town}`, when: slot.said, ...(before && before.at !== slot.id ? { insteadOf: before.said } : {}), theyGet: c.theyGet,
    note: "A demo: it is kept in this browser and nobody is contacted. The Seamstresses page shows it, with a button to cancel.",
  };
}
