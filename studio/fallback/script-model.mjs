// The Studio's no-key model: a small script, not an AI, behind the manifest's default router
// (llm_router.base_url "/fallback/v1", publisher_funded). The office hour of 17 Dec 2026 asked
// that a no-key mode still run the agent network: so the runtime sends this script the real
// network (each agent's instructions and tools, as it would send a model), and the script
// answers as a model would, one step at a time: a tool call, or the reply. The tools then run
// for real in the visitor's browser: the outfit changes on the page, the cutting room works out
// the cloth, and The Remnant Room (another website) is asked only after the visitor allows it.
//
// It reads only the request it is given and keeps nothing. With a visitor's own key the runtime
// never calls it (the key goes to the provider at llm_router.byok_router).

import { pieces } from "../js/collective-data.js";
import { matchBrief, zipOn } from "../js/collective.js";
import { asFace, cloth, clothsIn, everyFabric, fabrics, patterned } from "../js/swatches.js";
import { FABRIC_OPTIONS } from "../js/fabric-options.js";
import { FABRIC } from "../js/copy.js";
import { OFFCUT_MAKES } from "../js/makes.js";
import { SITE } from "../js/config.js";
import { sizeElsewhere, suitsFigure, tipsFor } from "../js/body-types.js";
import { harmonious, paletteById, roleOf as paletteRole } from "../js/stylist.js";
import { goesWith } from "../js/goes-with.js";
import { looksFor } from "../js/occasions.js";
import { SEAMSTRESSES, fittings, wantsIn, wordFor } from "../js/seamstresses.js";
import { personIn, seamstressAsk } from "../js/seamstress-words.js";
import { coloursIn, fabricIn, farFrom, inPlaceOf, kindsIn, makerIn, pickCloth, ruledOut, shade, shapeQuery, talkSoFar, TONED, noSleeves, themeWords as talkThemes, tidy, understand } from "../js/understand.js";
import { draft, own as wordsFor, recut } from "../js/designer.js";
import { DECOR_OF_KIND, decorAsk, decorNext } from "../js/decor-words.js";
import { MAX_DECOR, SURFACE_WORKS, checkDecor, decorFor, decorWords, placesFor, shareDecor } from "../js/decoration.js";
import { titleOf } from "../js/design-names.js";
import { HOUSE_LICENCE, madeToOrder, outfitMade } from "../js/prices.js";
import { hasPictureNote, PICTURE_BY_WORDS, PICTURE_NO_KEY, PICTURE_ONLY, PICTURE_TELL_ME, withoutPictureNote } from "../js/picture-note.js";
import { ANSWERS, CARE, MEANS, NEEDS, NOT_MADE, OWN_CLOTH, PRICES, PRICES_ALL, RANGE, WEIGHT } from "./answers.mjs";

export const MODEL = "szugar-no-key-script";

export const NOTE = "(No AI key, so a small script on this site chose these steps.)";
/** A long answer reads in short paragraphs: what was done, what to know about it, what to do next. */
const airy = (text) => (text.length < 220 ? text : text.split("\n\n").map((p) => (/^- /m.test(p) ? p : p.replace(/(?<=[.”?]) (?=(?:The pattern is drafted|To change (?:it|them), try|Change any part|Now ask for|Drawn on the figure only|I redrew the patterns so|Any piece can change)\b)/g, "\n\n"))).join("\n\n"));

const HELP = "Without an AI key I can follow simple requests, such as “make the top emerald”, “I’d like trousers”, “something for a wedding”, “I’m a size 14” or “how much fabric do I need?”. Say “help” for more.";

const wordsOf = (m) => (typeof m.content === "string" ? m.content : Array.isArray(m.content) ? m.content.map((p) => p.text || "").join(" ") : "");
/** A button or form in the chat sends its label and "CRUSE interaction: {json}"; the json says what was picked. */
function spoken(raw) {
  const [all, json] = String(raw).split(/\n*CRUSE interaction:\s*/), words = withoutPictureNote(all);
  if (!json) return hasPictureNote(all) ? { text: wordsAbout(words), pick: null, pictured: true } : { text: words, pick: null };
  let sent = null;
  try { sent = JSON.parse(json); } catch { sent = null; }
  const value = sent && (sent.value !== undefined ? sent.value : sent.values);
  if (value && typeof value === "object") {
    const text = Object.entries(value).filter(([, v]) => Number.isFinite(Number(v)) && v !== "").map(([k, v]) => `${k} ${Number(v)} cm`).join(", ");
    return { text: text || words, pick: null };
  }
  return { text: words.trim() || String(value || ""), pick: typeof value === "string" ? value : null };
}
const plainReply = (raw) => String(raw).replace(/```cruse-ui[\s\S]*?```/g, "").replace(/^CRUSE presentation turn:.*$/gm, "").trim();

/**
 * The visitor's (or the calling agent's) words for this turn, the tool results since, and the
 * turns before it.
 */
export function turnOf(messages = []) {
  let i = messages.length - 1;
  while (i >= 0 && messages[i].role !== "user") i--;
  // "yes please" typed while an earlier question is still waiting (a permission card, say) is about that question
  if (i > 0 && !wordsOf(messages[i]).toLowerCase().replace(/\b(?:yes|yeah|yep|ok|okay|sure|please|allow|go ahead|do it|it|that|this|fine)\b/g, "").replace(/[\s.,!]/g, "")) {
    let j = i - 1;
    while (j >= 0 && messages[j].role !== "user" && !(messages[j].role === "assistant" && !(messages[j].tool_calls || []).length && wordsOf(messages[j]).trim())) j--;
    if (j >= 0 && messages[j].role === "user") i = j;
  }
  const user = i >= 0 ? messages[i] : null;
  const { text, pick, pictured = false } = spoken(user ? wordsOf(user) : "");
  const before = messages.slice(0, Math.max(0, i)).filter((m) => (m.role === "user" || m.role === "assistant") && wordsOf(m).trim())
    .map((m) => ({ role: m.role, text: m.role === "user" ? spoken(wordsOf(m)).text : plainReply(wordsOf(m)) }));
  const results = [];
  const calls = new Map();
  for (const m of messages.slice(i + 1)) {
    if (m.role === "assistant") for (const c of m.tool_calls || []) calls.set(c.id, c.function && c.function.name);
    if (m.role === "tool") {
      let data = null;
      try { data = JSON.parse(m.content); } catch { data = null; }
      // a site action's receipt wraps its result: {action, status, result} (or error)
      let status = "";
      if (data && typeof data === "object" && typeof data.status === "string" && "action" in data) {
        status = data.status;
        data = data.result !== undefined ? data.result : { ok: false, error: data.error && (data.error.message || data.error) || data.message || "That step did not work." };
      }
      results.push({ name: m.name || calls.get(m.tool_call_id) || "", text: String(m.content || ""), data, status });
    }
  }
  return { text, pick, results, before, pictured };
}

/** Which agent the request is for: "front", "fitter", "cutter" or "shop", by the tools it has. */
export function agentOf(tools = [], system = "") {
  const names = new Set(tools.map((t) => t.function && t.function.name));
  if (names.has("szugar_cutting_room")) return "front";
  if (names.has("website_find_seamstress")) return "fitter";
  // before the shop: the cutting room's own instructions name The Remnant Room
  if (names.has("website_draft_pattern") && !names.has("website_change_outfit") || /^\s*you are the cutting room/i.test(system)) return "cutter";
  if (names.has("website_search_fabrics") || names.has("website_suggest_offcut_makes") || /remnant room/i.test(system) && !names.has("website_change_outfit")) return "shop";
  if (/cutting room/i.test(system)) return "cutter";
  return "front";
}

const said = (r) => {
  const d = r && r.data;
  if (d && typeof d === "object") {
    for (const k of ["message", "text", "summary", "says", "reply", "error", "reason"]) if (typeof d[k] === "string" && d[k].trim()) return d[k].trim();
    return ""; // an agent's empty answer comes in an envelope ({"cruse":1,"text":""}): never the envelope itself
  }
  return String((r && r.text) || "").replace(/[ \t]+/g, " ").trim().slice(0, 900);
};
const failed = (r) => Boolean(r && ((r.status && r.status !== "succeeded") || (r.data && typeof r.data === "object" && (r.data.ok === false || r.data.error))));
const call = (name, args = {}) => ({ toolCalls: [{ id: `call_${name}_${Math.random().toString(36).slice(2, 8)}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] });
const reply = (content) => ({ content: String(content).replace(/ · (?:base|extension)\b/g, "") }); // the page's own part names, not the visitor's

/** The newest studio state or assembly the tools returned this turn. */
function latest(results) {
  let state = null;
  let assembly = null;
  for (const r of results) {
    const d = r.data;
    if (!d || typeof d !== "object") continue;
    if (d.assembly) assembly = d.assembly;
    if (d.outfit && d.fabric) state = d;
    if (d.state && d.state.assembly) assembly = d.state.assembly;
  }
  return { state, assembly: assembly || (state && state.assembly) || null };
}

const UK_OF = { A: "4 to 6", B: "8 to 10", C: "12 to 14", D: "16 to 18", E: "20 to 22", F: "24 to 26" };
const STOP = new Set(["length", "the", "a", "legs", "sleeves", "top", "base"]);
const words = (s) => String(s || "").toLowerCase().replace(/[^a-z\s-]/g, " ").split(/[\s-]+/).filter(Boolean);

/** The piece the words name: the one whose own words all appear (best match first). */
export function pieceNamed(text, pieces) {
  const t = new Set(words(text).map((w) => w.replace(/s$/, "")));
  if (t.has("sleeve") && (t.has("mini") || t.has("cap") || t.has("short"))) {
    return pieces?.find(p=>p.uid==="fit-mini-sleeves") || null;
  }
  let best = null;
  let bestScore = 0;
  for (const p of pieces || []) {
    if (p.uid==="fit-mini-sleeves") continue;
    const own = words(p.name).filter((w) => !STOP.has(w)).map((w) => w.replace(/s$/, ""));
    const kind = words(p.name).filter((w) => STOP.has(w) && w !== "the" && w !== "a").map((w) => w.replace(/s$/, ""));
    if (!own.length || !own.every((w) => t.has(w) || (w === "ankle" && t.has("trouser")))) continue;
    const score = own.length * 2 + kind.filter((w) => t.has(w)).length;
    if (score > bestScore) { best = p; bestScore = score; }
  }
  return best;
}

/** The next step toward wearing `target` (a piece of assembly.available), or null when worn. */
export function stepToward(target, assembly) {
  const worn = (assembly.pieces || []);
  if (worn.some((p) => p.uid === target.uid)) return null;
  const now = (assembly.available || []).find((a) => a.uid === target.uid) || target;
  if (now.ok) return { do: "attach", piece: now.uid };
  if (now.swap && now.swap.uid) return { do: "swap", piece: now.swap.uid, with: now.uid };
  if (now.kind === "trouser-leg" || now.kind === "skirt-length") {
    // legs zip onto a shorts base, a skirt length onto a mini: take off the other kind, then swap the base
    const legs = now.kind === "trouser-leg";
    const length = worn.find((p) => p.kind === (legs ? "skirt-length" : "trouser-leg"));
    if (length) return { do: "remove", piece: length.uid };
    const shorts = !worn.some((p) => p.kind === (legs ? "shorts-base" : "skirt-base")) && (assembly.available || []).find((a) => a.kind === (legs ? "shorts-base" : "skirt-base"));
    if (shorts && shorts.ok) return { do: "attach", piece: shorts.uid };
    if (shorts && shorts.swap) return { do: "swap", piece: shorts.swap.uid, with: shorts.uid };
  }
  if (now.code === "occupied") {
    // the same place holds another piece of its kind: take that one off first
    const other = worn.find((p) => p.kind === now.kind);
    if (other) return { do: "remove", piece: other.uid };
  }
  return { stuck: now.reason || `${now.name} can't go on this outfit.` };
}

/** What each measurement may be, in cm (garments/common.js BODY_LIMITS; tests/no-key-talks.test.mjs compares them). */
export const LIMITS = { bust: [60, 180], waist: [45, 165], hip: [65, 180], height: [130, 210], upperArm: [18, 60], thigh: [35, 110], armLength: [40, 80], backLength: [32, 55] };
const PARTS = { bust: "bust", waist: "waist", hip: "hips", height: "height", upperArm: "upper arm", thigh: "thigh", armLength: "arm length", backLength: "back length" };
/** "The bust can be 60 to 180 cm, not 200." for each figure out of its range, or "". */
const outside = (values = {}) => {
  const bad = Object.entries(values).filter(([k, v]) => LIMITS[k] && (v < LIMITS[k][0] || v > LIMITS[k][1]));
  return bad.length ? `${bad.map(([k, v]) => `The ${PARTS[k]} can be ${LIMITS[k][0]} to ${LIMITS[k][1]} cm, not ${v}.`).join(" ")} Check the number and tell me again.` : "";
};

/** "UK 14, pear shape, small bust": is or has, as it is said. "is now UK 14, pear shape", "now has a pear shape and a small bust". */
const figureNow = (words) => {
  const parts = String(words).split(", ");
  if (/^(?:[A-Z][A-Za-z ]* \d|[X\d]*[SML]\b|extra|small \(|medium \(|large \()/.test(words)) return `is now ${words}`;
  const height = parts.filter((x) => /^(?:very |slightly )?(?:petite|tall)$/.test(x));
  const has = parts.filter((x) => !height.includes(x)).map((x) => (/(?:hips|shoulders|arms|legs|thighs)$/.test(x) ? x : `${/^(?:hour|apple|inv)/.test(x) ? "an" : "a"} ${x}`));
  return [height.length ? `is now ${height.join(", ")}` : "", has.length ? `${height.length ? "" : "now "}has ${list(has)}` : ""].filter(Boolean).join(" and ");
};

/** The studio's own pieces as the chat names them, and what puts each one on. */
const OWN = {
  "n-tee": { name: "crew top", kind: "bodice" }, "n-waistcoat": { name: "waistcoat", kind: "bodice" }, "n-mini": { name: "mini", kind: "skirt-base" }, "n-shorts": { name: "shorts", kind: "shorts-base" },
  "n-knee": { name: "knee length panel", kind: "skirt-length", needs: "mini" }, "n-midi": { name: "midi panel", kind: "skirt-length", needs: "mini" },
  "n-bermuda": { name: "knee legs", kind: "trouser-leg", needs: "shorts" }, "n-trouser": { name: "slim ankle legs", kind: "trouser-leg", needs: "shorts" }, "n-wide": { name: "wide legs", kind: "trouser-leg", needs: "shorts" },
  "n-sleeves": { name: "long sleeves", kind: "sleeve", needs: "crew top" }, "n-elbow": { name: "elbow sleeves", kind: "sleeve", needs: "crew top" }, "n-bell": { name: "bell sleeves", kind: "sleeve", needs: "crew top" }, "fit-mini-sleeves": { name: "mini sleeves", kind: "sleeve", needs: "crew top" },
};
const OWN_SAY = { "n-sleeves": "add the long sleeves", "n-elbow": "add the elbow sleeves", "n-bell": "add the bell sleeves", "fit-mini-sleeves": "add the mini sleeves", "n-midi": "make it a midi", "n-knee": "make it knee length", "n-mini": "make it a mini", "n-shorts": "give me shorts", "n-bermuda": "add the knee legs", "n-trouser": "I’d like trousers", "n-wide": "make these wide-leg trousers", "n-waistcoat": "wear the waistcoat", "n-tee": "wear the crew top" };
const NO_SUM = "The cutting room gave no answer. Ask again, or open Sewing patterns on the Create page for the metres and the price.";

// a question to a partner site: the runtime's permission card shows 140 characters, so it fits in them
const CARD = 140;
/** The question with as many of the parts as fit the card, largest or first first. {request, asked} */
const fitting = (parts, say) => {
  let asked = parts.length;
  while (asked > 1 && say(parts.slice(0, asked).join(", ")).length > CARD) asked--;
  return { request: say(parts.slice(0, asked).join(", ")), asked };
};
/** Offcut sizes, equal ones once: "78 × 15, 2 of 143 × 7". */
const sizesOf = (pairs) => {
  const by = new Map();
  for (const [w, l] of pairs) by.set(`${w} × ${l}`, (by.get(`${w} × ${l}`) || 0) + 1);
  return [...by].map(([size, n]) => (n > 1 ? `${n} of ${size}` : size));
};

/** The metres to buy, one line per cloth: "1.4 m ink wool crepe, £39.20 (crew top and mini)". */
function clothLines(fabric, short = (x) => x) {
  if (!fabric || !Array.isArray(fabric.perFace)) return "";
  const by = new Map();
  for (const f of fabric.perFace) {
    const key = `${f.fabric}/${f.colour}`;
    const row = by.get(key) || { metres: 0, price: 0, pieces: [], width: f.widthCm, name: cloth(key) ? cloth(key).name : `${f.cloth || f.colour} ${String(f.fabric).replace(/-/g, " ")}` };
    row.metres += f.metres;
    row.price += f.priceGBP || 0;
    for (const piece of f.pieces || []) if (!row.pieces.includes(short(piece))) row.pieces.push(short(piece));
    by.set(key, row);
  }
  const made = fabric.madeToOrder;
  const widths = [...new Set([...by.values()].map((r) => r.width || fabric.widthCm))];
  const rows = [...by.values()].map((r) => `- ${Math.round(r.metres * 10) / 10} m ${lower(r.name)}${widths.length > 1 && r.width ? ` (${r.width} cm wide)` : ""}${r.price ? `, £${r.price.toFixed(2)}` : ""}${r.pieces.length ? ` (${list(r.pieces.map(lower))})` : ""}`);
  return `${rows.join("\n")}\n\nThat is ${fabric.totalMetres} m in all, ${widths.length > 1 ? "" : `${widths[0]} cm wide, `}about £${Number(fabric.totalPriceGBP).toFixed(2)}, with both sides of every piece counted.${made ? ` Made to order it comes to about £${made.totalGBP}, with the patterns (£${made.patternsGBP}) and about ${made.makingHours} hours of making.` : ""}`;
}

const KINDS = {
  base: ["skirt-base", "skirt-length", "shorts-base", "trouser-leg"], upper: ["bodice", "sleeve"],
  sleeve: ["sleeve"], bodice: ["bodice"], skirt: ["skirt-base", "skirt-length"], legs: ["shorts-base", "trouser-leg"],
};
const isBase = (kind) => kind === "skirt-base" || kind === "shorts-base";
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] || "");
const lower = (s) => (/^A-line/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const outward = (m) => (m.faceOut === "side2" ? "side2" : "side1");
const keyOf = (m) => { const c = m && m.cloth && m.cloth[outward(m)]; return c ? `${c.fabric}/${c.colour}` : null; };
const shortName = (m) => String(m.name || m.kind).replace(/ · (?:base|extension|panel|legs?|length)$/i, "").replace(/^(\w[\w -]*) \(.+\)$/, (all, own) => (/^pc-/.test(m.uid || "") ? own : all));
/** "The crew top and mini are", "The long sleeves are". */
const dressed = (names) => {
  const own = [...new Set(names)].map((n) => (pieces.some((p) => p.name === n) ? n : lower(n)));
  const one = own.length === 1 && !/s$/.test(own[0]);
  const text = list(own);
  return `${/^[A-Z]/.test(text) ? text : `The ${text}`} ${one ? "is" : "are"}`;
};
/** "ink wool crepe (the shop’s black)": the listed name, tied to the colour that was asked for. */
const clothName = (key, asked = "") => { const name = lower(cloth(key).name); return asked && clothsIn(asked).some((f) => f.key === key) && !name.includes(asked.split(" ").at(-1).replace("grey", "gr")) ? `${name} (the shop’s ${asked})` : name; };
/**
 * Why a piece in `now` did not get exactly what was asked for ({colours, fabric}), or "": "Cotton velvet doesn’t
 * come in sage here.", "Wool crepe doesn’t come in red here; cherry is the shop’s red.". `key` is the cloth it got.
 */
function otherCloth(now, key, { colours: [colour], fabric }) {
  const own = cloth(now), got = cloth(key);
  if (!colour || !own || !got) return "";
  const has = fabrics.filter((f) => f.fabric === own.fabric && (colour.hex ? farFrom(colour, f.key) < 0.07 : clothsIn(colour.name).includes(f)));
  const moved = !fabric && own.fabric !== got.fabric && !has.some((f) => f.stock);
  const label = lower(got.label), same = lower(got.name).includes(colour.name) || colour.name.includes(label);
  const parts = [
    !moved ? "" : has.length ? `There is no ${lower(has[0].name)} left` : `${FABRIC_OPTIONS.find((f) => f.id === own.fabric).name.split(",")[0]} doesn’t come in ${colour.name} here`,
    same || (colour.hex && !moved) ? "" : colour.hex ? `${label} is the closest` : `${label} is the shop’s ${colour.name}`,
  ].filter(Boolean).join("; ");
  return parts && `${parts[0].toUpperCase()}${parts.slice(1)}.`;
}
/** The makes these ids name, in the order given. */
const makesNamed = (ids) => (Array.isArray(ids) ? ids : []).map((id) => OFFCUT_MAKES.find((m) => m.id === id)).filter(Boolean);
const plural = (w) => (/(s|wear|swear|ware|jewell?e?ry|make ?up|perfume|bedding|furniture|lingerie)$/.test(w) ? w : /f$/.test(w) ? `${w.slice(0, -1)}ves` : /(ch|sh|x)$/.test(w) ? `${w}es` : `${w}s`);

/** The pieces on the figure that a kind and the words around it mean ("the panel", "the mini"). */
function targets(modules, kind, text = "") {
  if (kind === "all") return modules;
  if (!KINDS[kind]) return [];
  let kinds = KINDS[kind];
  if (kind === "skirt" && /\b(panel|extension|length)\b/.test(text)) kinds = ["skirt-length"];
  else if (kind === "skirt" && /\b(mini|base)\b/.test(text)) kinds = ["skirt-base"];
  else if (kind === "legs" && /\blegs\b/.test(text)) kinds = ["trouser-leg"];
  else if (kind === "legs" && /\bshorts\b/.test(text)) kinds = ["shorts-base"];
  return modules.filter((m) => kinds.includes(m.kind));
}

// what the runtime says when a second question reaches the shop inside one turn, or its window is called off
const TWICE = /^Skipped\b.*\balready consulted\b/i;
const STOPPED = /\bAction window (?:was )?cancell?ed\b/i;

/** Two cloths a person would wear together: one colour, one quiet, one curated palette or one hue (js/stylist.js). */
const harmony = (a, b) => harmonious(a, b);

/** Garments an outfit is asked to do without: "a party look, no sleeves", "a gothic look with trousers". */
function leftOut(text) {
  const t = tidy(text);
  const out = [];
  if (/\bsleeveless\b|\b(?:no|not|without)(?: any)? sleeves\b/.test(t)) out.push("sleeve");
  if (/\b(?:no|not|without)(?: an?| any)? skirts?\b|(?:with|and|in|,) (?:(?!no |not |without )[\w-]+ )?(?:trousers|pants|shorts)\b/.test(t)) out.push("skirt");
  else if (/\b(?:no|not|without)(?: any)? (?:trousers|pants|shorts)\b|(?:with|and|in) (?:an? )?(?:[\w-]+ )?skirt\b/.test(t)) out.push("legs");
  return out;
}
/** Work, an office or an interview: nothing above the knee, on a skirt or on shorts. */
const forWork = (theme) => /\b(?:office|work|job|interview|business|meeting|conference)\b/.test(theme);
const bareKnee = (p) => p.parts.every((x) => !(x.cut && x.cut.skirt) || x.cut.skirt.length === "mini") && !p.parts.some((x) => x.kind === "trouser-leg") || /\b(?:bermudas?|culottes)\b/i.test(p.name);
const isLong = (p) => p.parts.some((x) => x.cut && x.cut.skirt && !["mini", "knee"].includes(x.cut.skirt.length));
/** How long the skirt of a look is asked to be: "short", "long" or null. */
const lengthOf = (text) => { const t = tidy(text).replace(/\b(?:long|short) sleeves\b/g, " "); return /\bnot (?:too |very )?long\b|\b(?:short|mini)\b(?<!(?:not|nothing) (?:too |very )?short)/.test(t) ? "short" : /\b(?:not|nothing) (?:too |very )?short\b|\blong\b/.test(t) ? "long" : null; };
/**
 * A whole look for a theme: {lower, top, sleeves, base}, each {item, key} or null, and near, when no design is tagged with it.
 * An occasion or a style has its own looks (js/occasions.js). For any other theme the design whose tags fit it best starts
 * the look, and js/goes-with.js finishes it. on: the ids on the figure, for the look after the one that is worn.
 */
export function compose(theme, as, { turn = 0, never = [], length = null, on = null, figure = [], oneFabric = false, asked = null, out = null } = {}) {
  if (forWork(theme)) theme = theme.replace(/\b(?:statement|bold|dramatic|party|sporty?)\b/g, " ").replace(/ +/g, " ").trim(); // "smart but not boring" is still for work
  const suit = ["suit", "jumpsuit", "playsuit"].includes(as); // legs, never a skirt
  const all = (l) => [l.base, l.lower, l.top, l.sleeves].filter(Boolean), worn = (l) => all(l).filter((x) => on.has(x.item.id)).length;
  // the one after the look that is on, or that most of what is on comes from
  const pick = (looks) => { const at = on ? looks.reduce((best, l, i) => (worn(l) > (best < 0 ? 0 : worn(looks[best])) ? i : best), -1) : turn - 1; return looks[(at + 1) % looks.length]; };
  const looks = as === "suit" || as === "playsuit" ? [] : looksFor(theme, { whole: as, never, length, figure, oneFabric, asked, ruledOut: out });
  if (looks.length) return pick(looks);
  const find = (type) => {
    const found = matchBrief(`${theme} ${type}`, pieces), { near } = found, fits = type === "skirt" && length ? found.ranked.filter((r) => isLong(r.item) === (length === "long")) : [];
    // whole skirts and trousers: a panel or legs alone would sit on the last look's base
    const ranked = (fits.some((r) => !theme || r.score > 0) ? fits : found.ranked).filter((r) => (!theme || r.score > 0) && (/^(?:top|sleeves)$/.test(type) || r.item.parts.length > 1 || isBase(r.item.parts[0].kind)) && !(forWork(theme) && type !== "top" && type !== "sleeves" && bareKnee(r.item)));
    // on a described figure, of the pieces for that theme the ones that sit best on it
    const sits = new Map(ranked.map((r) => [r, figure.length ? suitsFigure(r.item.parts, figure) : 0]));
    return ranked.filter((r) => r.score >= ranked[0].score - 0.01).sort((a, b) => sits.get(b) - sits.get(a)).concat(ranked.filter((r) => r.score < ranked[0].score - 0.01)).map((r) => ({ item: r.item, score: r.score, near: near.length > 0 }));
  };
  const own = (r) => (r ? { item: r.item, key: r.item.fabric } : null);
  const lowers = [...(suit || (as !== "dress" && never.includes("skirt")) ? [] : find("skirt")), ...(as === "dress" || (!suit && never.includes("legs")) ? [] : as === "suit" ? [{ item: pieces.find((p) => p.id === "tram"), score: 1 }] : find(as === "playsuit" ? "shorts" : "trousers"))].sort((a, b) => b.score - a.score);
  if (suit) {
    // one fabric from the shoulder down, so the parts only have to fit the theme
    const paired = as === "playsuit" ? looksFor(theme, { never, figure })[0] : null, found = (x) => (x ? { item: x.item, near: false } : null);
    const top = paired ? found(paired.top) : find("top")[0], low = lowers[0], arms = as === "suit" || never.includes("sleeve") ? null : paired ? found(paired.sleeves) : find("sleeves")[0];
    if (theme && !top && !low && !arms) return null;
    return { lower: own(low) || own({ item: pieces.find((p) => p.id === (as === "playsuit" ? "atlas" : "tram")) }), top: own(top) || own({ item: pieces.find((p) => p.id === "noir") }), sleeves: theme || turn % 2 === 0 ? own(arms) : null, base: null, near: [top, low, arms].filter(Boolean).every((x) => x.near) };
  }
  const tops = as === "dress" || length ? [] : find("top"), arms = as === "dress" || length || never.includes("sleeve") ? [] : find("sleeves");
  const starts = [...lowers.map((r) => ({ ...r, place: "lower" })), ...tops.map((r) => ({ ...r, place: "top" })), ...arms.map((r) => ({ ...r, place: "sleeves" }))].sort((a, b) => b.score - a.score).slice(0, 4);
  if (!starts.length) return null;
  const finished = starts.map((r) => {
    const legs = r.item.parts.some((x) => /^(?:shorts-base|trouser-leg)$/.test(x.kind)), mine = { id: r.item.id, key: r.item.fabric, legs, decor: [] };
    const rest = goesWith({ lower: null, top: null, sleeves: null, [r.place]: mine }, { figure, never })[0] || {};
    return { lower: null, top: null, sleeves: null, base: null, ...rest, [r.place]: own(r), near: r.near };
  });
  return pick(finished);
}

const FAMILIES = [
  ["Black and grey", ["Ink", "Black", "Graphite", "Grey", "Grey marl"]], ["White and cream", ["White", "Pearl", "Ivory", "Vanilla", "Ecru", "Champagne"]],
  ["Beige and brown", ["Stone", "Camel", "Caramel", "Khaki", "Espresso"]], ["Red and pink", ["Signal red", "Cherry", "Garnet", "Oxblood", "Hot pink", "Blush", "Dusty rose"]],
  ["Orange and yellow", ["Rust", "Tangerine", "Ember", "Mustard", "Lemon"]], ["Green and teal", ["Emerald", "Sage", "Teal"]], ["Blue and purple", ["Navy", "Midnight", "Indigo", "Mid blue", "Light wash", "Sky", "Ice", "Plum"]],
];
const outer = fabrics.filter((f) => f.fabric !== "cupro-lining");

/**
 * The front agent, as a generator: it yields [tool, args] and is given that tool's result. The
 * endpoint keeps nothing, so each request runs it again from the start over the results so far
 * (drive, below) and sends the first step that has no result yet.
 */
function* front(steps, talk, text, buttons = false) {
  const w = { state: null, assembly: null, buttons };
  // everything ruled out so far in this chat, this message included
  const ban = { colours: [], fabrics: [], tones: [] };
  const never = [...new Set([...talk.avoid.kinds, ...steps.map((s) => s.never).filter(Boolean), ...steps.flatMap((s) => (s.do === "outfit" ? [...leftOut(text), ...leftOut(s.brief || "")] : []))])];
  for (const k of Object.keys(ban)) ban[k] = [...talk.avoid[k], ...steps.flatMap((s) => (s.do === "avoid" ? s[k] : []))];
  const take = (r) => {
    const d = r && r.data;
    if (d && typeof d === "object" && !failed(r)) {
      if (d.assembly) w.assembly = d.assembly;
      if (d.outfit && d.fabric) w.state = d;
      else if (d.outfit && w.state) w.state = { ...w.state, outfit: d.outfit, fabric: null };
      else if (r.name !== "website_get_studio_state") w.state = null;
    }
    return r;
  };
  const UNREAD = {};
  const read = function* (cloths = false) {
    if (w.state && w.assembly && (!cloths || w.state.fabric)) return;
    take(yield ["website_get_studio_state", {}]);
    if (!w.state) throw UNREAD;
    if (!w.assembly) w.assembly = w.state.assembly || { pieces: [], available: [] };
  };
  const change = function* (args) { return take(yield ["website_change_outfit", args]); };
  /** The mannequin as the visitor described themselves: {ok, said, m, figure, estimated, band, tips}. */
  const figure = function* (b) {
    const wrong = outside(b.values);
    if (wrong) return { ok: false, said: wrong };
    const r = take(yield ["website_set_measurements", { body: b.say, ...(b.values || {}) }]);
    if (failed(r)) return { ok: false, said: said(r) };
    const d = r.data; const f = d.fit && d.fit.groups;
    const bands = f ? [...new Set([f.top && f.top.suggestedBand, f.bottom && f.bottom.suggestedBand].filter(Boolean))] : [];
    const band = !bands.length ? "" : bands.length === 1 ? ` (about fit band ${bands[0]})` : ` (about fit band ${bands[0]} on top and ${bands[1]} below)`;
    return { ok: true, said: "", m: d.measurements || {}, figure: (d.figure && d.figure.said) || b.say, estimated: !d.figure || d.figure.estimated, band, tips: d.tips || [], worn: ((d.outfit && d.outfit.modules) || []).length > 0 };
  };
  /** What the figure leaves open: a number that may be an age, a part it can't draw, a weight. */
  const besides = (s) => [
    s.between ? `Between UK ${s.between[0]} and UK ${s.between[1]} I took the larger.` : "",
    s.ask ? (s.ask <= 26 || (s.ask % 2 === 0 && s.ask >= 32 && s.ask <= 54) ? `Is ${s.ask} your dress size? If so, say “I’m a size ${s.ask}”; if not, tell me yours, such as “UK 14”.` : "What is your dress size? Tell me, such as “UK 14”, and the figure gets closer.") : "",
    (s.notDrawn || []).length ? `It has no setting for ${list(s.notDrawn)}: lengths follow your height, so tell me that, such as “160 cm”.` : "",
    s.weight ? "Your weight doesn’t change it: a size or a tape measure does." : "",
    s.bump ? NOT_MADE.maternity.replace(/^Sorry, there/, "There") : "",
  ].filter(Boolean).join(" ");
  const worn = () => (w.assembly && w.assembly.pieces) || [];
  const modules = () => (w.state && w.state.outfit && w.state.outfit.modules) || [];
  /** The patterns were drawn to meet: said with the zip the top and the sleeves share, where both are on and measure up. */
  const redrawn = () => {
    const arm = worn().find((p) => p.kind === "sleeve");
    const zip = arm && arm.pairing && arm.pairing.ok && (arm.construction || []).find((c) => c.at === "armhole");
    return `I redrew the patterns so the pieces fit each other, and you${zip && zip.zipLengthCm ? `: one ${zip.zipLengthCm} cm zip joins each sleeve to the top` : ""}.`;
  };
  let last = null; // the kind the latest step was about
  let stepAt = 0; // the step being taken
  const told = new Set(); // what the shop has not got is said once in an answer
  const once = (words) => (!words || told.has(words) ? "" : (told.add(words), ` ${words}`));

  const choices = function* (id, title, options, choosePrefix) {
    yield ["render_cruse", { presentation: { version: 1, components: [{ id, kind: "choice", title, choosePrefix, options }] } }];
  };

  /** Zip a capsule piece on, by way of the base it needs. It takes the cloth of what it replaces. */
  const wear = function* (uid, match = true) {
    yield* read();
    const keyFor = (...kinds) => { const m = modules().find((x) => kinds.includes(x.kind)); return m ? keyOf(m) : null; };
    const was = { base: keyFor("skirt-base", "shorts-base"), ext: keyFor("skirt-length", "trouser-leg"), top: keyFor("bodice"), sleeve: keyFor("sleeve") };
    if (!(w.assembly.available || []).length && !worn().some((p) => p.uid === uid)) {
      // from Home the figure wears the visitor's own design, not the set: the set goes on first
      const r = yield* change({ do: "preset", preset: "tee-mini" });
      if (failed(r)) return { ok: false, said: said(r) };
      w.state = null;
      yield* read();
    }
    const find = (id) => [...(w.assembly.available || []), ...worn()].find((p) => p.uid === id);
    const target = find(uid) || (uid === "fit-mini-sleeves" ? find("n-elbow") : null);
    if (!target) return { ok: false, said: "That piece isn’t in this set." };
    const lines = [];
    const wasOn = worn().map((p) => p.uid);
    for (let i = 0; i < 6; i++) {
      const step = stepToward(target, w.assembly);
      if (!step) break;
      if (step.stuck) return { ok: false, said: [...lines, step.stuck].join(" ") };
      const r = yield* change(step);
      if (failed(r)) return { ok: false, said: [...lines, said(r)].join(" ") };
      lines.push(said(r));
    }
    // "give me shorts" over trousers: the legs come off
    if (/^n-(shorts|mini)$/.test(uid)) {
      const ext = worn().find((p) => p.kind === (uid === "n-shorts" ? "trouser-leg" : "skirt-length"));
      if (ext) lines.push(said(yield* change({ do: "remove", piece: ext.uid })));
    }
    if (match && lines.length && !(target.kind === "sleeve" && (was.top || "wool-crepe/pearl") === "wool-crepe/pearl")) {
      yield* read();
      const now = modules().find((m) => m.uid === uid);
      const base = modules().find((m) => isBase(m.kind));
      // the first of these the set does not already give: legs like the last ones, or like their base
      const wants = [];
      if (base && was.base && keyOf(base) !== was.base) wants.push([base, was.base]);
      if (now && /^(skirt-length|trouser-leg)$/.test(now.kind)) wants.push([now, was.ext && was.ext !== was.base ? was.ext : was.base || keyOf(base)]);
      if (now && now.kind === "sleeve" && uid !== "fit-mini-sleeves" && was.top && was.top !== "wool-crepe/pearl") wants.push([now, was.sleeve || was.top]);
      const recoloured = steps.slice(stepAt + 1).some((x) => x.do === "colour" && (x.kinds || []).some((k) => k === "all" || k === "last" || (target.kind === "sleeve" ? k === "sleeve" : k === "skirt" || k === "legs" || k === "base")));
      const off = recoloured ? [] : wants.filter(([m, key]) => key && cloth(key) && keyOf(m) !== key);
      for (const [m, key] of off) if (!(yield* recolour([m], () => ({ key }))).ok) return { ok: true, said: lines.join(" ") };
      if (off.length) lines.push(`Kept in ${clothName(off.at(-1)[1])} to match.`);
    }
    if (lines.length && (ban.colours.length || ban.fabrics.length || ban.tones.length)) {
      yield* read();
      const bad = modules().filter((m) => !wasOn.includes(m.uid) && ruledOut(keyOf(m), ban));
      if (bad.length) lines.push((yield* recolour(bad, (now, b, kind) => ({ key: inPlaceOf(now, ban, kind) }))).said);
    }
    return { ok: true, said: lines.join(" ") || `${target.name} ${/s$/.test(target.name) ? "are" : "is"} already on.` };
  };

  const outsideOnly = /\b(?:outside|outer side|front side)\b/i.test(text || "");
  /** Recolour pieces already on the figure. */
  const recolour = function* (list_, pick, second = null, c = null) {
    const lines = [], why = new Set(), asked = c ? askedOf(c) : "";
    const byCloth = new Map();
    // one marketplace piece in another cloth: the reason is said (over a whole look it would be said of each)
    const alone = c && !c.look && new Set(list_.map((m) => (/^mk-(.+)-\d$/.exec(m.uid || "") || [])[1])).size === 1 && /^mk-/.test(list_[0].uid || "");
    // pieces in one cloth, such as a dress, stay in one cloth
    const one = new Set(list_.map(keyOf)).size === 1 && list_.find((m) => /^(?:skirt|shorts)-base$/.test(m.kind));
    for (const m of list_) {
      const now = keyOf(m), kind = (one || m).kind;
      const base = modules().find((x) => x.kind === (kind === "sleeve" ? "bodice" : kind === "trouser-leg" ? "shorts-base" : "skirt-base"));
      const got = pick(now, keyOf(base), kind);
      if (!got || !cloth(got.key)) return { ok: false, said: "I couldn’t match that to a fabric here. Ask “what colours do you have?”." };
      if (got.note && !lines.includes(got.note)) lines.push(got.note);
      if (alone && !got.note) why.add(otherCloth(now, got.key, c).replace(/^[^;]* is the shop’s .*|; .*(?=\.$)/, ""));
      if (got.key !== now) {
        // a piece designed here in one fabric changes on both sides, unless its outside was asked for
        const { side1, side2 } = m.cloth || {}, through = m.design && !/^(?:mk|n)-/.test(m.uid || "") && !second && !outsideOnly && side1 && side2 && side1.fabric === side2.fabric && side1.colour === side2.colour;
        const r = take(yield ["website_restyle", { index: m.index, [outward(m)]: asFace(cloth(got.key)), ...(through ? { [outward(m) === "side1" ? "side2" : "side1"]: asFace(cloth(got.key)) } : {}) }]);
        if (failed(r)) return { ok: false, said: [...lines, said(r)].join(" ") };
        if (r.data && r.data.onRequest) lines.push(typeof r.data.onRequest === "string" ? r.data.onRequest : "That fabric is available on request.");
      }
      if (second) {
        const other = outward(m) === "side1" ? "side2" : "side1";
        const r = take(yield ["website_restyle", { index: m.index, [other]: asFace(cloth(second.key)) }]);
        if (failed(r)) return { ok: false, said: [...lines, said(r)].join(" ") };
      }
      byCloth.set(got.key, [...(byCloth.get(got.key) || []), shortName(m)]);
    }
    for (const [key, names] of byCloth) lines.push(`${dressed(names)} now in ${clothName(key, asked)}${second ? `, with ${clothName(second.key)} on the other side` : ""}.`);
    return { ok: true, said: [...lines, ...why].filter(Boolean).join(" ") };
  };
  const askedOf = (c) => (c.colours[0] && !c.colours[0].hex ? c.colours[0].name : "");
  // what is ruled out stays out of a cloth picked here, unless this very message asks for it
  const allowed = (got, c, kind) => {
    const no = { colours: c.colours.length ? [] : ban.colours, tones: c.colours.length ? [] : ban.tones, fabrics: c.fabric ? [] : ban.fabrics };
    return got && ruledOut(got.key, no) ? { ...got, key: inPlaceOf(got.key, no, kind) } : got;
  };
  const inCloth = (c) => (now, base, kind) => allowed(pickCloth(c.colours[0], c.fabric, now, base, kind), c, kind);
  // "the gold" is the mustard we offered as our gold, "the white" can be the ivory
  const inColour = (was) => { const own = modules().filter((m) => clothsIn(was.name).some((f) => f.key === keyOf(m))); return own.length ? own : modules().filter((m) => (pickCloth(was, null, keyOf(m)) || {}).key === keyOf(m) || farFrom(was, keyOf(m)) < 0.09); };
  const secondOf = (c, m) => (c.colours[1] ? pickCloth(c.colours[1], c.fabric, keyOf(m)) : null);
  const colour = function* (kinds, c, words) {
    yield* read();
    let chosen = [];
    for (const kind of kinds) {
      // "in white" after a whole outfit is all of it; after a two-part design, both parts
      const mine = (m) => { const id = m && /^(mk-.+)-\d$/.exec(m.uid || ""); return id && !/\b(panel|legs|base|length)\b/.test(words) ? modules().filter((x) => (x.uid || "").startsWith(`${id[1]}-`)) : [m]; };
      let found = kind === "worn" ? inColour(c.was) : kind === "last" && !last && ["outfit", "dress", "palette"].includes(talk.last) ? modules() : kind === "last" ? mine([modules().find((m) => words.includes(String(m.name).toLowerCase())) || modules().filter((m) => m.uid && m.uid.startsWith("mk-")).at(-1) || modules().at(-1)][0]).filter(Boolean) : targets(modules(), kind, words);
      if (!found.length && KINDS[kind] && !c.loose) {
        // "red sleeves" on bare arms: put a pair on, then colour it
        const r = yield* wear({ sleeve: "n-sleeves", skirt: /\b(panel|length)\b/.test(words) ? "n-midi" : "n-mini", legs: /\bshorts\b/.test(words) ? "n-shorts" : "n-trouser", bodice: "n-tee" }[kind], false);
        if (!r.ok) return r.said;
        found = targets(modules(), kind, words);
      }
      chosen = [...chosen, ...found.filter((m) => !chosen.some((x) => x.index === m.index))];
    }
    if (!chosen.length && !modules().length && !c.was) return yield* search({ query: `something in ${[...(c.colours || []).slice(0, 1).map((x) => x.name), c.fabric && !c.fabric.missing ? c.fabric.word : ""].filter(Boolean).join(" ")}`, page: 1, garment: true });
    if (!chosen.length) return c.was ? `Nothing on the figure is ${c.was.name}. Name a piece, such as “make the skirt ${c.colours[0].name}”.` : "I can’t see that piece on the figure. Try it on first.";
    last = kinds[0];
    return (yield* recolour(chosen, inCloth(c), secondOf(c, chosen[0]), c)).said;
  };

  const LADDER = { sleeve: ["fit-mini-sleeves", "n-elbow", "n-bell", "n-sleeves"], skirt: ["n-knee", "n-midi"], legs: ["n-bermuda", "n-trouser"] };
  // the words collective.js requestedZip reads for each kind that zips onto a kept piece
  const KEEP_WORDS = { "trouser-leg": "trouser legs", "skirt-length": "skirt panels", sleeve: "sleeves for my top" };
  // the cloth a match is shown in, and the maker's own when the stylist or the visitor's colours changed it
  const shown = (m) => {
    const now = m.swatch && cloth(m.swatch);
    if (!now || !m.original || now.name === m.original) return m.cloth;
    // a cloth the visitor ruled out is not brought up again, even as the maker's
    const made = m.originalKey && !ruledOut(m.originalKey, ban) ? `; the designer made it in ${lower(m.original)}` : "";
    return `${m.cloth}${m.by === "visitor" ? ", in your colours" : ", styled to your look"}${made}`;
  };
  const search = function* (s) {
    // a garment ruled out earlier stays out of a search that names none
    const out = kindsIn(s.query).some((k) => k !== "all") ? "" : never.map((k) => ` no ${k === "legs" ? "trousers" : "skirts"}`).join("");
    // a transformation keeps a piece (understand.js: keep): the search stays with what zips onto it,
    // even where the query has lost the words that name it (a long request is cut short below)
    const query = s.keep && KEEP_WORDS[s.keep] ? s.query.slice(0, 440) : s.query;
    const kept = s.keep && KEEP_WORDS[s.keep] && matchBrief(query, pieces).zip !== s.keep ? ` · ${KEEP_WORDS[s.keep]}` : "";
    const r = yield ["website_get_studio_state", { browse: `${query}${kept}${out}${s.page > 1 ? ` (page ${s.page})` : ""}`.slice(0, 500) }];
    const d = r && r.data;
    if (!d || !Array.isArray(d.matches)) return failed(r) ? said(r) : "I couldn’t search the marketplace just now.";
    const { note, plan } = d;
    // "a hen do in Brighton": a place says nothing about a garment
    const missed = (d.missed || []).filter((word) => !new RegExp(`\\b(?:in|at|to|near|from|visiting) (?:the )?(?:\\w+ )?${word}\\b`, "i").test(s.query) || !d.matches.length);
    // a design is shown in another cloth when its own is ruled out
    const matches = d.matches.filter((m) => !s.skip || !s.skip.test((pieces.find((p) => p.id === m0(m.id)) || {}).tags || "")).map((m) => {
      if (s.key) return { ...m, swatch: s.key, cloth: cloth(s.key).name };
      if (!m.swatch || !ruledOut(m.swatch, ban)) return m;
      const swatch = inPlaceOf(m.swatch, ban, ((pieces.find((p) => p.id === m.id) || {}).parts || [{}])[0].kind);
      return { ...m, swatch, cloth: cloth(swatch).name };
    });
    if (!matches.length) {
      // past the end: the list starts again, so that a number still picks from what is shown
      if (s.page > 1 && !s.round) return yield* search({ ...s, page: d.total ? ((s.page - 1) % Math.ceil(d.total / 3)) + 1 : 1, round: true, lead: "That’s all of them, so here is the list from the start." });
      const max = /\b(?:under|below|less than|up to|max(?:imum)?|(?:between|from)\s*£?\s*\d{1,3}\s*(?:and|to|-))\s*£?\s*(\d{1,3})\b/.exec(s.query);
      if (max) {
        const least = matchBrief(`${s.query.replace(max[0], " ")} cheapest`, pieces).ranked[0];
        if (least) return `Nothing here is under £${max[1]} for that. The cheapest is ${least.item.name} by ${least.item.maker}, at £${least.item.price} for the pattern. Say “try the ${least.item.name}”.`;
      }
      const thing = thingIn(s.query);
      return `Sorry, I couldn’t find ${thing ? `“${thing}”` : "a match"} here. ${RANGE} Try a style, such as “gothic” or “fairy tale”, or an occasion, such as “something for a wedding”.`;
    }
    // a word is said back only where it names the thing: "a unicorn skirt", not "I had an operation"
    const said1 = missed.filter((x) => !/^\d+$/.test(x)).map((x) => (new RegExp(`\\b${x}\\w*`, "i").exec(s.query) || [x])[0].toLowerCase());
    const quoted = !themed(s.query) && !/closest/.test(s.lead || "") && said1.find((x) => new RegExp(`(?:^|\\b(?:an?|any|some|me|for|with|want|need|have|like)\\s+)(?:[\\w-]+\\s+)?${x} (?:tops?|shirts?|skirts?|sleeves?|trousers|pants|shorts|jeans|dress(?:es)?|gowns?|blouses?|bodices?|outfits?|looks?|coats?|jackets?)\\b|\\b${x} on (?:the|a|my) |\\b(?:tops?|skirts?|sleeves|trousers|shorts|dress(?:es)?) (?:with|in|like|made of) (?:an? )?${x}\\b`, "i").test(s.query));
    const blocked = plan && matches.every((m) => !m.fits && m.reason === matches[0].reason);
    const own = s.piece && OWN_SAY[s.piece];
    const head = [
      s.lead || (own ? `The studio’s own pieces include that: say “${own}”. The marketplace has more.` : null),
      quoted ? `Nothing here is listed as “${quoted}”. ${note || matches.length < d.total ? "Here are some others." : "These are the closest."}` : missed.length && themed(s.query) && !note && !s.lead ? "These are the closest." : null,
      plan, note, d.total > 3 && !blocked && !s.lead && !quoted && !(missed.length && themed(s.query)) ? `Here ${s.page > 1 && matches.length === 1 ? "is" : "are"} ${s.page > 1 ? `${["one", "two"][matches.length - 1] || "three"} more` : "three"} of ${d.total}.` : null,
    ].filter(Boolean);
    if (!blocked && w.buttons) {
      yield* choices("matches", "From the marketplace", matches.map((m) => ({ title: m.name, value: `fit:${m.id}:${m.swatch || ""}`, subtitle: `By ${m.maker}. ${shown(m)}${m.fits ? "" : `. ${m.reason}`}`, meta: `Pattern £${m.patternGBP}${m.madeGBP ? `, made £${m.madeGBP}` : ""} · demo` })), "Try");
      return [...head, `Pick one to try it on${d.total > s.page * 3 ? ", or say “show me more”" : matches.length === 1 ? `, or say “try the ${matches[0].name}”` : ""}.`].join(" ");
    }
    // none of them can go on, for one reason: it is said once, with the way round it where there is one
    const why = blocked && matches[0].reason && !head.some((h) => h.includes(matches[0].reason)) ? matches[0].reason : null;
    const first = blocked && /crew top does/i.test(matches[0].reason || "") ? "Say “wear the crew top” first." : "";
    return [[...head, why].filter(Boolean).join(" ") || null, "From the collective", ...matches.map((m, i) => `${i + 1} · ${m.name} by ${m.maker}. ${shown(m)}.${m.fits || blocked ? "" : ` ${m.reason}`}`),
      blocked ? first : "Pick a piece or say “try the first one”. Fabric from The Remnant Room.", "Demo search · no AI key used."].filter(Boolean).join("\n\n");
  };

  const fit = function* (ref, key, short = false) {
    const args = { do: "try", piece: ref, ...(key ? { with: key } : {}) };
    let r = yield* change(args);
    let extra = "";
    if (failed(r) && /no sleeve zip/i.test(said(r))) {
      yield* read();
      const arms = worn().find((p) => p.kind === "sleeve");
      if (arms && !failed(yield* change({ do: "remove", piece: arms.uid }))) { extra = " I took the sleeves off first: this top has no sleeve zip."; r = yield* change(args); }
    } else if (failed(r) && /skirt base|shorts base|fit (?:a )?(?:mini|shorts) first/i.test(said(r))) {
      const base = yield* wear(/shorts/i.test(said(r)) ? "n-shorts" : "n-mini");
      if (base.ok) { extra = ` ${base.said}`; r = yield* change(args); }
    }
    // a design of one part, a mini or shorts, does not keep the lower part of the last one
    const one = !failed(r) && pieces.find((p) => said(r).startsWith(`I fitted ${p.name} by `));
    if (one && (short || one.parts.length === 1) && isBase(one.parts[0].kind)) {
      yield* read();
      const ext = worn().find((p) => /^mk-/.test(p.uid) && p.kind === (one.parts[0].kind === "skirt-base" ? "skirt-length" : "trouser-leg"));
      if (ext && !failed(yield* change({ do: "remove", piece: ext.uid })) && one.parts.length > 1) extra += ` I left its zip-on length off, so the ${one.name} is a mini.`;
    }
    return { ok: !failed(r), said: `${said(r)}${failed(r) ? "" : extra}`, item: one || null };
  };

  // a print or a trim is drawn on the figure; the pattern and the plain cloths have none
  const drawnOnly = (items) => { const own = [...new Set(items.map((p) => p && p.finishing).filter(Boolean))]; return own.length ? ` Drawn on the figure only, not in the pattern or the fabric: ${own.length > 1 ? own.join("; ") : own[0]}.` : ""; };
  /** The cloths to buy, each once, with the pieces it is for: "the top, inside". */
  const cutsOf = (per) => {
    const labels = (w.state.fabric && w.state.fabric.madeByYou) || [];
    const named = labels.length === modules().length;
    const by = new Map();
    for (const f of per) {
      const key = `${f.fabric}/${f.colour}`;
      const row = by.get(key) || { fabric: f.fabric, colour: f.colour, metres: 0, uses: new Map() };
      row.metres = Math.round((row.metres + f.metres) * 10) / 10;
      for (const label of f.pieces || []) {
        const m = named && modules()[labels.indexOf(label)];
        const name = lower(m ? shortName(m) : label), inside = m ? f.side !== outward(m) : f.side === "side2";
        const seen = row.uses.get(name) || new Set();
        row.uses.set(name, seen.add(inside ? "inside" : "outside"));
      }
      by.set(key, row);
    }
    return [...by.values()].map((r) => ({ ...r, use: (() => {
      const names = (sides) => [...r.uses].filter(([, v]) => [...v].join() === sides || (sides === "both" && v.size > 1)).map(([k]) => k);
      return [["both", "both sides"], ["outside", "outside"], ["inside", "inside"]].map(([k, word]) => (names(k).length ? `${list(names(k))}, ${word}` : "")).filter(Boolean).join("; ");
    })() }));
  };
  const wornDesigns = () => pieces.filter((p) => modules().some((m) => String(m.uid || "").startsWith(`mk-${p.id}-`)));
  const remnant = (r) => (!said(r) ? "The Remnant Room gave no answer. Please ask again." : /^the user declined\b/i.test(said(r)) ? "I did not contact The Remnant Room, as you asked. Ask again and choose Allow for its answer." : TWICE.test(said(r)) ? "I can ask The Remnant Room one thing at a time, and it was still busy with your last question. Please ask this again." : STOPPED.test(said(r)) ? "You cancelled, so nothing was added to your bag." : `The Remnant Room says:${/^- /.test(said(r)) ? "\n\n" : " "}${said(r)}`);
  const DO = {
    /** "No pink": what is ruled out comes off the figure, and stays out of the looks put together here. */
    * avoid(s) {
      if (s.quiet) return null;
      yield* read();
      const no = list(s.words).replace(/ and ([^ ]+(?: colours)?)$/, " or $1");
      // said about a list: the same designs, in other cloths
      if (s.again) return yield* search({ query: s.again, page: s.page || 1, garment: true, lead: `OK, no ${no}.` });
      const wrong = (s.kind ? targets(modules(), s.kind) : modules()).filter((m) => ruledOut(keyOf(m), s));
      if (!wrong.length) return `OK, no ${no}. Nothing on the figure is, and I’ll leave ${s.words.length > 1 || /colours$/.test(no) ? "them" : "it"} out of the looks I put together.`;
      return `OK, no ${no}. ${(yield* recolour(wrong, (now, base, kind) => ({ key: inPlaceOf(now, ban, kind) }))).said}`;
    },
    * fit(s) {
      // "the denim one": the design shown in that cloth, when the list has one
      if (s.byCloth && talk.browse) {
        const r = yield ["website_get_studio_state", { browse: `${talk.browse}${talk.page > 1 ? ` (page ${talk.page})` : ""}`.slice(0, 500) }];
        const shown = ((r && r.data && r.data.matches) || []).map((m) => (pieces.find((p) => p.id === m0(m.id)) || {}).fabric);
        const { colours, fabric } = s.cloths, at = shown.findIndex((k) => k && (!colours.length || ruledOut(k, { colours, fabrics: [], tones: [] })) && (!fabric || (fabric.ids || []).includes(cloth(k).fabric)));
        if (at >= 0) return yield* DO.fit({ do: "fit", ref: String(at + 1) });
      }
      const item = pieces.find((p) => p.id === String(s.ref).replace(/-zip$/, ""));
      // "make the Opera skirt black", with the Opera on: it stays as it is, in the new colour
      if (s.dye && item) {
        yield* read();
        const mine = modules().filter((m) => String(m.uid || "").startsWith(`mk-${item.id}-`) && (!/-zip$/.test(s.ref) || !isBase(m.kind)));
        if (mine.length) { last = s.kind || last; return (yield* recolour(mine, inCloth(s.cloths), null, s.cloths)).said; }
      }
      const c = s.cloths ? pickCloth(s.cloths.colours[0], s.cloths.fabric, item && item.fabric, null, item && item.parts[0].kind) : !s.with && item && ruledOut(item.fabric, ban) ? { key: inPlaceOf(item.fabric, ban, item.parts[0].kind) } : null;
      let like = null;
      if (talk.list && talk.step && talk.step.same && !item && !s.with && !c) { yield* read(); const base = modules().find((m) => (KINDS[talk.step.ref] || []).includes(m.kind)) || modules().find((m) => isBase(m.kind)) || modules()[0]; like = base && keyOf(base); }
      const r = yield* fit(s.ref, s.with || (c && c.key) || like);
      if (!r.ok && /^Find a piece in the collective/.test(r.said)) {
        // "the last one" of a list of two
        if (s.last && Number(s.ref) > 1) return yield* DO.fit({ ...s, ref: String(Number(s.ref) - 1) });
        return talk.list ? "That list is shorter. Say “the first one”, or “show me more”." : DO.nolist().next().value;
      }
      last = s.kind || (item && { sleeve: "sleeve", bodice: "bodice", "skirt-base": "skirt", "shorts-base": "legs" }[item.parts[0].kind]);
      // "the first one" is fitted in the cloth the search gave it, which may be one ruled out
      if (r.ok && !item && !s.with && !c && Object.values(ban).some((x) => x.length)) {
        const got = pieces.find((p) => r.said.includes(p.name));
        yield* read();
        const wrong = got ? modules().filter((m) => String(m.uid || "").startsWith(`mk-${got.id}-`) && ruledOut(keyOf(m), ban)) : [];
        if (wrong.length) { const key = inPlaceOf(keyOf(wrong[0]), ban, wrong[0].kind); const re = yield* recolour(wrong, () => ({ key })); if (re.ok) return `I fitted ${got.name} by ${got.maker} in ${lower(cloth(key).name)}.`; }
      }
      const made = r.item || item, got = r.ok && s.cloths && c && cloth(c.key);
      const why = !got ? "" : `${made && !c.note ? once(otherCloth(made.fabric, c.key, s.cloths)) : ""}${got.stock ? "" : once(FABRIC.onRequest([got.name], SITE.fabricShopName))}`;
      // "in black and white": the second colour is the other side, as on a piece already worn
      let other = "";
      if (got && made && s.cloths.colours[1]) {
        yield* read();
        const mine = modules().filter((m) => String(m.uid || "").startsWith(`mk-${made.id}-`));
        if (mine.length) other = ` ${(yield* recolour(mine, () => ({ key: c.key }), secondOf(s.cloths, mine[0]))).said}`;
      }
      return `${s.chose && r.ok ? "I can’t judge which is prettiest, so I tried the first. " : ""}${c && c.note && r.ok ? `${c.note} ` : ""}${r.said}${why}${other}${r.ok ? drawnOnly([r.item]) : ""}`;
    },
    * wear(s) {
      // "make the shorts camel" over the Atlas shorts: a marketplace piece in that place keeps its place and takes the colour
      const place = s.cloths && { "n-shorts": ["shorts-base"], "n-trouser": ["shorts-base", "trouser-leg"], "n-wide": ["shorts-base", "trouser-leg"], "n-mini": ["skirt-base"], "n-midi": ["skirt-base", "skirt-length"], "n-knee": ["skirt-base", "skirt-length"] }[s.piece];
      if (place) {
        yield* read();
        const there = modules().filter((m) => place.includes(m.kind));
        const legs = there.find((m) => m.kind === "trouser-leg");
        if (there.some((m) => m.kind === place[0] && /^mk-/.test(m.uid)) || (s.any && legs && (s.any === "these" || legs.uid !== "n-bermuda"))) return (yield* recolour(there, inCloth(s.cloths), null, s.cloths)).said;
      }
      const r = yield* wear(s.piece, !s.cloths);
      if (r.ok && s.quiet && / already on\.$/.test(r.said)) return null;
      if (r.ok && s.lead) return / already on\.$/.test(r.said) ? (s.none ? `The figure has no ${s.none} on.` : "The figure has trousers on already.") : `${s.lead} ${r.said}`;
      if (!r.ok || !s.cloths) return r.said;
      const m = modules().filter((x) => x.uid === s.piece || (s.kind && targets([x], s.kind).length));
      yield* read();
      const on = / already on\.$/.test(r.said) ? "" : `${r.said} `;
      return `${on}${(yield* recolour(targets(modules(), s.kind).length ? targets(modules(), s.kind) : m, inCloth(s.cloths), null, s.cloths)).said}`;
    },
    /** A garment with no style named: the set's own, with the marketplace as the next step. */
    * plain(s) {
      yield* read();
      const kinds = { sleeve: ["sleeve"], bodice: ["bodice"], skirt: ["skirt-base"], legs: ["trouser-leg"] }[s.kind];
      last = s.kind;
      if (worn().some((p) => kinds.includes(p.kind))) return yield* search({ query: { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind], page: 1, lead: `The figure has ${{ sleeve: "sleeves", bodice: "a top", skirt: "a skirt", legs: "trousers" }[s.kind]} on. Here are others.` });
      const r = yield* wear({ sleeve: "n-sleeves", bodice: "n-tee", skirt: "n-mini", legs: "n-trouser" }[s.kind]);
      return r.ok ? `${r.said} For other styles, say “show me ${{ sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind]}”.` : r.said;
    },
    * exchange() {
      yield* read();
      const top = modules().filter((m) => m.kind === "bodice" || m.kind === "sleeve"), low = modules().filter((m) => m.kind !== "bodice" && m.kind !== "sleeve");
      if (!top.length || !low.length) return "That needs a top and a skirt or trousers on the figure.";
      const [a, b] = [keyOf(top[0]), keyOf(low[0])];
      if (a === b) return "The top and the bottom are in the same fabric already.";
      const one = yield* recolour(top, () => ({ key: b }));
      return one.ok ? `${one.said} ${(yield* recolour(low, () => ({ key: a }))).said}` : one.said;
    },
    /** "Warm colours", "pastels": two cloths that go together, one above the waist and one below. */
    * mood(s) {
      yield* read();
      const [top, low] = TONED[s.id];
      const one = yield* recolour(targets(modules(), "upper"), (now, base, kind) => ({ key: inPlaceOf(top, ban, kind) }));
      if (!one.ok) return one.said;
      const two = yield* recolour(targets(modules(), "base"), (now, base, kind) => ({ key: inPlaceOf(low, ban, kind) }));
      return `${one.said} ${two.said} Say “show me the colours” for the rest.`;
    },
    * colour(s) { return yield* colour(s.kinds, s, s.words || text); },
    * have(s) {
      if (s.fabric && s.fabric.ids.some((id) => patterned.some((f) => f.fabric === id))) {
        const of = patterned.filter((f) => s.fabric.ids.includes(f.fabric));
        if (/fabric|cloth|material/.test(s.fabric.word) || !of.length) return ANSWERS.patterned;
        const f = of[0]; return `Yes: ${lower(f.name).replace(/^\S+ /, "")} in ${list(of.map((x) => x.label.toLowerCase()))}. Say “make the skirt ${s.fabric.word}”.`;
      }
      const pick = pickCloth(s.colours[0], s.fabric, null);
      const name = s.colours[0] && s.colours[0].name;
      const all = s.colours[0] && !s.colours[0].hex ? clothsIn(name).filter((f) => outer.includes(f) && (!s.fabric || s.fabric.ids.includes(f.fabric))) : [];
      if (all.length) return `Yes: ${list(all.slice(0, 6).map((f) => `${lower(f.name)}${f.stock ? "" : " (on request)"}`))}. Say “make ${s.kind ? `the ${{ sleeve: "sleeves", bodice: "top", skirt: "skirt", legs: "trousers" }[s.kind]}` : "it"} ${name}”.`;
      if (s.fabric && s.fabric.ids && s.fabric.ids[0] === "cupro-lining") return `Yes, for the inside: ${list(fabrics.filter((f) => f.fabric === "cupro-lining").map((f) => lower(f.name)))}. Say “make the inside of the skirt navy cupro”.`;
      if (!s.colours.length && s.fabric && !s.fabric.missing) return `Yes: ${list(outer.filter((f) => s.fabric.ids.includes(f.fabric)).slice(0, 8).map((f) => lower(f.name)))}. Say “make the skirt ${s.fabric.word}”.`;
      return pick ? `${pick.note} Say “make the top ${cloth(pick.key).label.toLowerCase()}” to see it.` : null;
    },
    * cover() {
      const lines = [];
      yield* read();
      if (!worn().some((p) => p.kind === "sleeve")) { const r = yield* wear("n-sleeves"); lines.push(r.said); }
      if (!worn().some((p) => p.kind === "skirt-length" || p.kind === "trouser-leg")) { const r = yield* wear(worn().some((p) => p.kind === "shorts-base") ? "n-trouser" : "n-midi"); lines.push(r.said); }
      return lines.length ? lines.join(" ") : "The arms and legs are covered already. Say “show me high neck tops” to cover the neckline too.";
    },
    * recolour() {
      yield* read();
      const on = modules().map((m) => `${lower(shortName(m))} in ${clothName(keyOf(m))}`);
      return `The figure is wearing ${list([...new Set(on)])}. Name a piece and a colour, such as “make the top emerald”, or say “brighter”, “neutral” or “darker” for all of it. “What colours do you have?” lists them.`;
    },
    * match(s) {
      yield* read();
      const [from, to = ""] = (s.words || "").split(/\b(?:to match|match my|same colour as|to go with|to (?:the|my))\b/);
      const refKind = /\b(top|bodice|blouse|waistcoat|shirt)\b/.test(to) ? "bodice" : /\bsleeves\b/.test(to) ? "sleeve" : to ? "base" : s.to || (["skirt", "legs", "base"].includes(s.kind) ? "bodice" : "base");
      const ref = refKind === "base" || refKind === "skirt" || refKind === "legs" ? modules().find((m) => isBase(m.kind)) : modules().find((m) => m.kind === refKind);
      let chosen = targets(modules(), s.kind || "all", from).filter((m) => m !== ref);
      let put = null;
      if (ref && !chosen.length && KINDS[s.kind] && s.kind !== "bodice") {
        const r = yield* wear({ sleeve: "n-sleeves", skirt: "n-mini", legs: "n-trouser" }[s.kind]);
        if (!r.ok) return r.said;
        put = r.said;
        yield* read();
        chosen = targets(modules(), s.kind, from);
      }
      if (!ref || !chosen.length) return "Tell me both pieces, such as “match the sleeves to the skirt”.";
      if (chosen.every((m) => keyOf(m) === keyOf(ref))) return put || `${dressed(chosen.map(shortName))} already in the same fabric, ${clothName(keyOf(ref))}.`;
      return (yield* recolour(chosen, () => ({ key: keyOf(ref) }))).said;
    },
    * shade(s) {
      yield* read();
      // "too dark", said of the design just tried on
      const own = s.fitted && s.kind === "all" ? modules().filter((m) => String(m.uid || "").startsWith("mk-")) : [];
      const chosen = own.length ? own : targets(modules(), s.kind);
      if (!chosen.length) return "That piece isn’t on the figure.";
      const can = chosen.filter((m) => shade(keyOf(m), s.dir));
      if (!can.length) return `That is already the ${s.dir === "darker" ? "darkest" : "lightest"} fabric of its colour here.`;
      return (yield* recolour(can, (now) => ({ key: shade(now, s.dir) }))).said;
    },
    * palette(s) {
      if (s.id && s.id !== "custom") return said(take(yield ["website_restyle", { palette: s.id }]));
      // "style me in peach, light pink and light blue" with no curated palette for it: the colours by role,
      // the first on the top, the second on the lower garment, the third on the small sleeves
      yield* read();
      const colours = (s.colours || []).slice(0, 3);
      if (!colours.length || !modules().length) return "Name two or three colours for the look, such as “style me in cream, caramel and chocolate”.";
      const lines = [];
      const roles = ["top", "bottom", "accent"];
      for (const [i, c] of colours.entries()) {
        const mine = modules().filter((m) => paletteRole({ kind: m.kind, cut: m.cut }) === roles[i] || (colours.length < 3 && roles[i] === "top" && paletteRole({ kind: m.kind, cut: m.cut }) === "accent"));
        if (!mine.length) continue;
        const r = yield* recolour(mine, (now, base, kind) => allowed(pickCloth(c, null, now, base, kind), { colours: [c], fabric: null }, kind), null, { colours: [c], fabric: null, look: true });
        if (!r.ok) return r.said;
        lines.push(r.said);
      }
      return `${lines.join(" ")} Say “show the original colours” for the designers’ own.`;
    },
    /** "Show the original designer version": the maker's own cloth back on the marketplace pieces (or one kind of them). */
    * original(s) {
      yield* read();
      const mine = (s.kind ? targets(modules(), s.kind, text) : modules()).filter((m) => /^mk-/.test(m.uid || ""));
      if (!mine.length) return "Nothing from the marketplace is on the figure, and the studio’s own sample has no designer’s version. Try a design first.";
      const lines = [], designs = new Set();
      for (const m of mine) {
        const r = take(yield ["website_restyle", { index: m.index, original: true }]);
        if (failed(r)) return said(r);
        const design = String(m.uid).replace(/^mk-/, "").replace(/-\d+$/, ""); // a base and its extension are one design
        if (!designs.has(design)) { designs.add(design); lines.push(said(r)); }
      }
      return lines.join(" ");
    },

    * off(s) {
      yield* read();
      const on = worn();
      if (s.quiet && !on.some((p) => p.kind === "sleeve")) return null;
      if (s.all) {
        const extra = on.filter((p) => !isBase(p.kind) && p.kind !== "bodice");
        if (!extra.length) return "The figure is down to a top and a base, so there is nothing left to take off.";
        const lines = [];
        for (const p of extra) lines.push(said(yield* change({ do: "remove", piece: p.uid })));
        return lines.join(" ");
      }
      const ext = { skirt: "skirt-length", legs: "trouser-leg", sleeve: "sleeve" }[s.kind];
      const piece = (s.kind === "sleeve" ? null : pieceNamed(s.words, on.filter((p) => !isBase(p.kind) && p.kind !== "bodice"))) || on.find((p) => p.uid === s.piece) || (ext && on.find((p) => p.kind === ext)) || (!s.kind && on.filter((p) => !isBase(p.kind) && p.kind !== "bodice").at(-1));
      last = s.kind || last;
      if (piece) {
        const out = said(yield* change({ do: "remove", piece: piece.uid })).replace(/^(.+?) · (?:extension|panel|legs?|length) (is|are) off/, "The lower part of the $1 is off");
        return s.cloths ? `${out} ${yield* colour(["bodice"], s.cloths, "top")}` : out;
      }
      // "a sleeveless top", with no top on
      if (s.kind === "sleeve" && !on.some((p) => p.kind === "bodice")) {
        const r = yield* wear("n-tee");
        return r.ok ? `${r.said}${s.cloths ? ` ${yield* colour(["bodice"], s.cloths, "top")}` : ""} It is sleeveless until you zip sleeves on.` : r.said;
      }
      if (s.kind === "sleeve") return s.cloths ? yield* colour(["bodice"], s.cloths, "top") : "The top is already sleeveless.";
      if (s.kind === "skirt" && on.some((p) => p.kind === "skirt-base")) return "The mini is the base of this outfit. To change it, say “I’d like trousers” or “give me shorts”.";
      if (s.kind === "bodice") return "The figure keeps a top on. To change it, say “wear the waistcoat” or “show me tops”.";
      return `That isn’t on the figure. It is wearing ${list(on.map((p) => lower(p.name)))}.`;
    },
    * reverse(s) {
      yield* read();
      const on = worn();
      if (!on.length) return "Nothing is on the figure to reverse.";
      const kind = s.kind || talk.kind;
      const named = pieceNamed(s.words, on);
      const chosen = s.all || (!kind && !named && talk.whole) ? on : named ? [named] : kind ? on.filter((p) => (KINDS[kind] || []).includes(p.kind)) : [];
      const lines = [];
      const turned = [];
      for (const p of chosen.length ? chosen : [on[0]]) {
        const r = yield* change({ do: "reverse", piece: p.uid });
        if (failed(r)) { lines.push(said(r)); break; }
        turned.push(p.uid);
        if (chosen.length < 2) lines.push(said(r));
      }
      yield* read();
      const now = modules().filter((m) => turned.includes(m.uid));
      if (now.length > 1) lines.push(`Turned inside out: ${list([...new Set(now.map((m) => `${lower(shortName(m))} in ${clothName(keyOf(m))}`))])}.`);
      return lines.join(" ");
    },
    /** The other face of a reversible piece: "make the inside red". */
    * inner(s) {
      yield* read();
      const chosen = s.kind ? targets(modules(), s.kind, s.words) : [modules().find((m) => isBase(m.kind)) || modules().at(-1)].filter(Boolean);
      if (!chosen.length) return "That piece isn’t on the figure. Put it on first, then ask again.";
      last = s.kind || last;
      const lines = [];
      for (const m of chosen) {
        const side = outward(m) === "side1" ? "side2" : "side1";
        const now = m.cloth && m.cloth[side] ? `${m.cloth[side].fabric}/${m.cloth[side].colour}` : keyOf(m);
        const got = pickCloth(s.cloths.colours[0], s.cloths.fabric, now, null, m.kind);
        if (!got) return "I couldn’t match that to a fabric here. Ask “what colours do you have?”.";
        const r2 = take(yield ["website_restyle", { index: m.index, [side]: asFace(cloth(got.key)) }]);
        if (failed(r2)) return said(r2);
        if (got.note && !lines.includes(got.note)) lines.push(got.note);
        lines.push(`The inside of the ${lower(shortName(m))} is now ${clothName(got.key, askedOf(s.cloths))}.`);
      }
      return `${lines.join(" ")} Say “reverse it” to wear that side out.`;
    },
    /** "Add gold embroidery": sewn on what is on the figure (decor-words.js reads it, website_restyle sews it). */
    * sew(s) {
      yield* read();
      const own = modules().filter((m) => !/^mk-/.test(m.uid || ""));
      if (!modules().length) return "The mannequin has nothing on yet, so there is nothing to sew on. Say “design me an evening dress”, then ask for the embroidery.";
      if (!own.length) return "These are finished pieces by their designers, so their decoration stays as they made it. Say “design me a dress” for one I can embroider.";
      const kinds = s.kind && DECOR_OF_KIND[s.kind], on = own.filter((m) => !kinds || kinds.includes(m.kind));
      if (!on.length) return `The figure has no ${{ sleeve: "sleeves", skirt: "skirt", legs: "trousers", bodice: "top" }[s.kind]} I can sew on. It is wearing ${list([...new Set(own.map((m) => lower(shortName(m))))])}.`;
      const has = (m) => m.decor || [], worked = on.filter((m) => has(m).length);
      const same = (d) => s.works.includes(d.work) || s.works.includes("any");
      if (s.off) {
        if (!worked.some((m) => has(m).some(same))) return "There is no such work on these pieces, so nothing came off.";
        for (const m of worked) { const left = has(m).filter((d) => !same(d)); if (left.length < has(m).length) { const r = take(yield ["website_restyle", { index: m.index, decor: JSON.stringify(left) }]); if (failed(r)) return said(r); } }
        return `I took the ${s.works.includes("any") ? "decoration" : list(s.works)} off. Say “undo” to have it back.`;
      }
      // "make the embroidery silver": the same work in another thread
      if (s.recolour && worked.some((m) => has(m).some(same))) {
        for (const m of worked) { const r = take(yield ["website_restyle", { index: m.index, decor: JSON.stringify(has(m).map((d) => (same(d) ? { ...d, colour: s.recolour } : d))) }]); if (failed(r)) return said(r); }
        return `The ${s.works.includes("any") ? "decoration" : list(s.works)} is now in ${s.recolour.replace("-", " ")}.`;
      }
      // "only on the hem", "bigger flowers": the work that is there, moved or in another size
      if (s.next) {
        const all = own.filter((m) => has(m).some(same)); if (!all.length) return "There is no embroidery on the figure now. Say “add gold embroidery all over”.";
        const once = (list, key) => list.filter((d, i, l) => l.findIndex((x) => key(x) === key(d)) === i), there = all.flatMap((m) => has(m).filter(same));
        let size = s.resize, moved = once(there.map((d) => (s.move ? { ...d, place: s.move } : d)), (d) => `${d.work} ${d.motif} ${s.move || d.place}`);
        // "more": first over everything, then larger
        if (s.move === "all-over" && own.every((m) => has(m).some((d) => same(d) && d.place === "all-over"))) { if (there.every((d) => d.size === "large")) return "It is over every piece already, at its largest. Try another motif, such as “add silver stars”."; size = "large"; }
        let share = shareDecor(on.map((m) => m.kind), moved);
        // (one large motif has no place on a sleeve: there it spreads over the piece)
        if (!size && !share.some((l) => l.length)) { moved = once(there.map((d) => ({ ...d, place: "all-over" })), (d) => `${d.work} ${d.motif}`); share = shareDecor(on.map((m) => m.kind), moved); }
        for (const m of own) { const next = size ? has(m).map((d) => (same(d) ? { ...d, size } : d)) : [...has(m).filter((d) => !same(d)), ...(share[on.indexOf(m)] || [])]; if (JSON.stringify(next) === JSON.stringify(has(m))) continue; const r = take(yield ["website_restyle", { index: m.index, decor: JSON.stringify(next.slice(-MAX_DECOR)) }]); if (failed(r)) return said(r); }
        return size ? `The ${s.works.includes("any") ? "decoration" : list(s.works)} is ${size === "large" ? "larger" : "finer"} now. Say “undo” to have it back.` : `Now it is ${list(moved.map((d) => decorWords(d)))}${s.kind && !s.move ? `, on the ${{ sleeve: "sleeves", skirt: "skirt", legs: "trousers", bodice: "top" }[s.kind]} only` : ""}. Say “undo” to have it back.`;
      }
      // a print with no colour named: light on a dark fabric, dark on a light one
      const pale = (m) => { const f = cloth(keyOf(m)); if (!f) return false; const [r, g, b] = [1, 3, 5].map((i) => parseInt(f.hex.slice(i, i + 2), 16)); return 0.3 * r + 0.59 * g + 0.11 * b > 150; };
      const wanted = checkDecor(s.decor.map(({ pick, ...d }) => (pick && pale(on[0]) ? { ...d, colour: "black" } : d))).decor || [];
      const fits = wanted.filter((d) => on.some((m) => decorFor(m.kind, [d]).length));
      if (!fits.length) return `That has no place on ${list(on.map((m) => lower(shortName(m))))}. Try ${placesFor(on[0].kind).slice(0, 4).join(", ").replace(/, ([^,]+)$/, " or $1")}.`;
      if (!worked.length && on.length === own.length) { const r = take(yield ["website_restyle", { decor: JSON.stringify(fits) }]); if (failed(r)) return said(r); }
      else {
        const one = (d) => d.place === "front" || d.place === "back" || d.work === "bow" || d.work === "buttons";
        const first = (d) => on.find((m) => decorFor(m.kind, [d]).length);
        for (const m of on) {
          const add = fits.filter((d) => decorFor(m.kind, [d]).length && (!one(d) || first(d) === m));
          if (!add.length) continue;
          const kept = has(m).filter((d) => !add.some((x) => x.work === d.work && (x.place === d.place || !x.place || x.place === "all-over" || d.place === "all-over")));
          const r = take(yield ["website_restyle", { index: m.index, decor: JSON.stringify([...kept, ...add].slice(-MAX_DECOR)) }]);
          if (failed(r)) return said(r);
        }
      }
      const where = kinds ? ` on the ${{ sleeve: "sleeves", skirt: "skirt", legs: "trousers", bodice: "top" }[s.kind]}` : "";
      const name = s.works[0] === "any" ? "decoration" : s.works[0];
      const what = list(fits.map((d) => decorWords({ size: "medium", ...d })).map((w) => (/^\S+(?: \S+)? print,/.test(w) ? `${/^[aeio]/.test(w) ? "an" : "a"} ${w}` : w)));
      return `${s.wish ? `Without an AI key I can’t draw ${/s$/.test(s.wish) ? s.wish : `a ${s.wish}`}, so I used one of my own motifs. With your own AI connected, the designer draws it for you. ` : ""}I added ${what}${where}. ${worked.length ? "" : fits.some((d) => SURFACE_WORKS.includes(d.work)) ? "For someone to stitch or print it, open “Sewing patterns”: the artwork is there at real size. " : "It shows on the mannequin, not in the sewing pattern. "}${fits.length && !kinds && own.length < modules().length ? `${list(modules().filter((m) => /^mk-/.test(m.uid || "")).map((m) => shortName(m)).filter((n, i, all) => all.indexOf(n) === i))} ${modules().length - own.length > 1 ? "keep their designers’" : "keeps its designer’s"} own work. ` : ""}Say “make the ${name} ${fits[0].colour === "silver" ? "gold" : "silver"}”, “${fits.some((d) => d.work === "pearls") ? "add gold embroidery all over" : "add pearls on the neckline"}” or “take the ${name} off”.`;
    },
    /** Back or forward several steps at once ("undo the last three changes"), as far as there are any. */
    * steps(way, times) {
      let r = null, n = 0; yield* read();
      for (; n < Math.min(times, 8); n += 1) { const q = yield* change({ do: way }); if (failed(q)) { r = r || q; break; } r = q; }
      return !n ? said(r) : `${n === 1 ? "One change" : `${["", "One", "Two", "Three", "Four", "Five", "Six"][n] || n} changes`} ${way === "undo" ? "back" : "forward"}${n < times && times <= 8 ? `: that is as far as it goes` : ""}. Say “${way === "undo" ? "redo” to go forward" : "undo” to go back"} again.`;
    },
    * redo(s) { if (s.times > 1) return yield* DO.steps("redo", s.times); yield* read(); return said(yield* change({ do: "redo" })); },
    * undo(s) { if (s.times > 1) return yield* DO.steps("undo", s.times); yield* read(); const r = yield* change({ do: "undo" }); return s.quiet ? "" : failed(r) && !modules().length ? "There is nothing to undo: the mannequin has nothing on yet. Say “surprise me” for a look to start from, or “show me skirts”." : `${said(r)}${s.back && !failed(r) ? " Say “undo” again to go further back, or “redo” to go forward." : ""}`; },
    * nolist() { return ["outfit", "dress"].includes(talk.last) ? "Which one? That was one look, not a list. Say “another one” for a different look, or “show me party tops” for a list to pick from." : "Which one? Ask for something first, such as “show me party tops”, then say “try the first one”."; },
    /** "I don't know", "not sure": a look to start from, where there is nothing on yet. */
    * unsure() {
      yield* read();
      return modules().length || talk.list ? ANSWERS.nudge : yield* DO.outfit({ do: "outfit", theme: "", surprise: true });
    },
    * ison() { return "It is on the figure now. Say “show me the back”, or change a part, such as “make the top emerald”."; },
    /** "More by them": the maker of the design on the figure, or the one just asked for. */
    * sameby(s) {
      yield* read();
      const id = (/^mk-(.+)-\d+$/.exec((modules().find((m) => String(m.uid || "").startsWith("mk-")) || {}).uid || "") || [])[1];
      const by = (id && (pieces.find((p) => p.id === id) || {}).maker) || makerIn((talk.step && (talk.step.query || (talk.step.name && `by ${talk.step.name}`))) || "");
      if (by && s.kind) {
        const thing = { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind];
        return yield* search(matchBrief(`${thing} by ${by}`, pieces).ranked.length ? { query: `${thing} by ${by}`, page: 1, lead: `${thing[0].toUpperCase()}${thing.slice(1)} by ${by}.` } : { query: `by ${by}`, page: 1, lead: `${by} has no ${thing} here. These are their designs.` });
      }
      return by ? yield* search({ query: `by ${by}`, page: 1, lead: `More by ${by}.` }) : "Whose? Try a design on first, or name a designer, such as “show me designs by Orlaine”.";
    },
    /** "Too expensive": others of the same kind for less than the design just tried on. */
    * cheaper(s) {
      yield* read();
      const WORD = { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" };
      const familyOf = (p) => Object.keys(WORD).find((k) => KINDS[k].includes(((p.parts || [])[0] || {}).kind));
      const ids = [...new Set(modules().map((m) => (/^mk-(.+)-\d+$/.exec(m.uid || "") || [])[1]).filter(Boolean))];
      const on = ids.map((id) => pieces.find((p) => p.id === id)).filter((p) => p && (!s.kind || familyOf(p) === s.kind));
      const piece = on.find((p) => p.name === talk.tried) || on.sort((a, b) => b.price - a.price)[0];
      const base = modules().find((m) => isBase(m.kind));
      if (!piece) return yield* search({ query: `${WORD[s.kind || talk.kind] || (base && base.kind === "shorts-base" ? "trousers" : "skirts")} cheapest`, page: 1 });
      const word = WORD[familyOf(piece)];
      const query = `${word} under £${piece.price} cheapest`;
      const less = matchBrief(query, pieces).ranked;
      if (!less.length) return `${piece.name} is already the lowest-priced here among ${word}, at £${piece.price} for the pattern. The fabric costs more than the pattern: ask “which is the cheapest fabric?”.`;
      const style = talkThemes(talk.browse || "").join(" ");
      const same = style && matchBrief(`${style} ${query}`, pieces);
      const kept = Boolean(same && same.ranked.length && !same.note && !(same.missed || []).length);
      const one = (kept ? same.ranked : less).length === 1;
      return yield* search({ query: kept ? `${style} ${query}` : query, page: 1, lead: `${one ? "One of the" : "These"} ${word} ${kept ? "in the same style " : ""}cost${one ? "s" : ""} less than ${piece.name} (£${piece.price}).` });
    },
    * sizenow(s = {}) {
      yield* read();
      const m = w.state.measurements || {};
      const own = w.state.measurementSource !== "starter";
      const as = w.state.figure && w.state.figure.estimated ? w.state.figure.said : "";
      const f = own && w.state.fit && w.state.fit.groups, band = f && f.top && f.bottom && f.top.suggestedBand && f.bottom.suggestedBand ? [...new Set([f.top.suggestedBand, f.bottom.suggestedBand])] : [];
      const now = w.state.figure && w.state.figure.uk;
      if (s.elsewhere && own && now) return `You are UK ${now} here. That is about ${sizeElsewhere(now)}.`;
      return `The outfit is drafted to ${as ? `the figure you described (${as})` : own ? "your figures" : "example figures"}: bust ${Math.round(m.bust)}, waist ${Math.round(m.waist)}, hips ${Math.round(m.hip)} cm. ${band.length ? `That is about UK ${UK_OF[band[0]]}${band[1] ? ` on top and UK ${UK_OF[band[1]]} below` : ""}. ` : ""}${own ? "Say “I’m a size 14” or give new figures to change it." : "Tell me yours, such as “I’m a size 14” or “bust 96, waist 78, hips 104”."}`;
    },
    * wrong() { return "All right. Say “undo” to take back the last change, or name the piece and what you want, such as “make the skirt green”."; },
    * number(s) { return s.n >= 4 && s.n <= 26 ? `Is ${s.n} your size? Say “I’m a size ${s.n}”.` : `What is ${s.n}? For your size, say “I’m a size 14” or “bust 96, waist 78, hips 104”.`; },
    * pair(s) {
      yield* read();
      const on = modules().find((m) => (KINDS[s.ref] || []).includes(m.kind)) || modules().find((m) => isBase(m.kind)) || modules()[0];
      const key = s.cloths ? pickCloth(s.cloths.colours[0], s.cloths.fabric).key : on && keyOf(on);
      // "matching sleeves": the same cloth as what is on
      if (s.same && key && !s.cloths) return yield* search({ query: { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind] || "", page: 1, key, lead: `To match, each of these is in your ${lower(cloth(key).name)}.` });
      const goes = key ? [...new Map(outer.filter((f) => f.stock && f.key !== key && f.label !== cloth(key).label && harmony(f.key, key)).map((f) => [f.label, f])).values()] : [];
      const some = goes.filter((_, i) => i % Math.max(1, Math.floor(goes.length / 4)) === 0).slice(0, 4).map((f) => f.label.toLowerCase());
      const lead = `Every piece here uses the same zips and snaps, and the patterns are redrawn to fit each other.${some.length ? ` With ${cloth(key).label.toLowerCase()}, try ${list(some).replace(/ and ([^ ]+(?: [^ ]+)?)$/, " or $1")}.` : ""}`;
      return yield* search({ query: { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.kind] || "", page: 1, lead });
    },
    /**
     * "Find me the best matching pieces", "complete the look": the pieces the visitor chose stay, the rest is found for them (js/goes-with.js).
     * Asked again, or "another one": what was found the last time makes room for the next look.
     */
    * complete(s = {}) {
      yield* read();
      const slot = (kind) => (kind === "bodice" ? "top" : kind === "sleeve" ? "sleeves" : "lower"), designOf = (m) => pieces.find((p) => String(m.uid || "").startsWith(`mk-${p.id}-`)) || null;
      const found = (m) => { const p = designOf(m); return Boolean(p) && talk.matched.includes(p.name); };
      // the plain shorts under a top designed here, and the plain top under sleeves, only hold it up: nobody asked for them
      const filler = (m) => /^pc-/.test(m.uid || "") && talk.created.length > 0 && !talk.created.includes({ bodice: "bodice", sleeve: "sleeve", "skirt-base": "skirt", "skirt-length": "skirt" }[m.kind] || "legs");
      const chosen = modules().filter((m) => /^(?:mk|pc)-/.test(m.uid || "")), picked = chosen.filter((m) => !found(m) && !filler(m)), mine = picked.length ? picked : chosen.length ? chosen : modules();
      if (!mine.length) return yield* DO.shape({ do: "shape", want: "any", kind: null });
      const on = { lower: null, top: null, sleeves: null };
      for (const m of mine) on[slot(m.kind)] = { id: (designOf(m) || {}).id || null, key: keyOf(m), legs: /^(?:shorts-base|trouser-leg)$/.test(m.kind), decor: [...((on[slot(m.kind)] || {}).decor || []), ...(m.decor || [])] };
      const bare = Boolean(on.top) && !on.sleeves && !zipsSleeves(mine.find((m) => m.kind === "bodice"));
      if (on.lower && on.top && (on.sleeves || bare)) {
        const goes = [...new Map(outer.filter((f) => f.stock && f.label !== cloth(on.lower.key).label && harmony(f.key, on.lower.key)).map((f) => [f.label, f])).values()].map((f) => f.label.toLowerCase());
        return `This is a whole look already: ${bare ? "a top without a sleeve zip, and" : "a top, sleeves and"} a lower part. ${goes.length ? `For another colour beside the ${cloth(on.lower.key).label.toLowerCase()}, try ${goes.slice(0, 3).join(", ").replace(/, ([^,]+)$/, " or $1")}. ` : ""}To change a part, say “show me other ${bare ? "tops" : "sleeves"}”.`;
      }
      const looks = goesWith(on, { figure: traitsNow(), never });
      // the look that is on already, if it came from here: the one after it
      const wears = (x) => !x || modules().some((m) => String(m.uid || "").startsWith(`mk-${x.item.id}-`)), at = talk.matched.length ? looks.findIndex((l) => [l.lower, l.top, l.sleeves].every(wears)) : -1;
      const look = looks[(at + 1) % looks.length];
      const fitted = [], names = list([...new Set(mine.map((m) => lowerOwn(shortName(m))))]);
      for (const place of ["lower", "top", "sleeves"]) {
        const x = look[place];
        if (on[place] || !x) continue;
        const r = yield* fit(x.item.id, ruledOut(x.key, ban) ? inPlaceOf(x.key, ban, x.item.parts[0].kind) : x.key);
        if (r.ok) fitted.push(x.item);
      }
      if (!fitted.length) return yield* DO.pair({ do: "pair", kind: null, ref: null });
      yield* read();
      const extra = !look.sleeves && !on.sleeves && worn().find((p) => p.kind === "sleeve");
      if (extra) { yield* change({ do: "remove", piece: extra.uid }); yield* read(); }
      const cloths = [...new Set(modules().filter((m) => fitted.some((p) => String(m.uid || "").startsWith(`mk-${p.id}-`))).map(keyOf).filter(Boolean))].map((k) => lower(cloth(k).name));
      last = "bodice";
      const one = !on.lower || !on.lower.legs ? new Set(modules().map(keyOf)).size === 1 : false;
      return `To go with your ${names}: ${list(fitted.map((p) => `${p.name} by ${p.maker}`))}, in ${list(cloths)}. ${one ? "All of it is in one fabric, so it reads as one dress. " : ""}${redrawn()} Any piece can change: try “another one” for a different match, “show me other ${fitted.some((p) => p.parts[0].kind === "sleeve") ? "sleeves" : "tops"}”, or a colour.`;
    },
    * shape(s) {
      if (s.want === "any" && !s.kind) return yield* suited(s);
      const sized = s.body && s.body.say ? yield* figure(s.body) : null; // (on their own figure)
      if (sized && !sized.ok) return sized.said;
      const also = s.body ? besides(s.body) : "";
      const lead = (sized ? `The mannequin ${figureNow(s.body.say)}. ` : "") + (also ? `${also.replace("It has", sized ? "It has" : "The mannequin has")} ` : "") + {
        middle: "These tops hang loose over the middle.", tall: "A long, unbroken line does that: full length, in one colour from top to hem.",
        skim: "These fall from the waist and skim over the hips.", bust: stepAt && steps[stepAt - 1].do === "body" ? "These tops have an open neckline." : "An open neckline sits well on any bust, and each top is drafted to your own.",
        slim: "These have clean, straight lines. Each piece is drafted to your own figures, so nothing pulls.",
        any: "Each piece is drafted to your own figures, so it starts from your shape. Tell me yours, such as “bust 96, waist 78, hips 104”.",
      }[s.want];
      return yield* search({ query: shapeQuery(s), page: 1, lead, ...(s.want === "middle" ? { skip: /\bcrop/ } : {}) });
    },
    * restart() {
      const r = yield* change({ do: "preset", preset: "tee-mini" });
      return failed(r) ? said(r) : "Back to a plain start: a pearl crew top and an ink mini.";
    },
    * save(s) { return said(yield* change({ do: "save", ...(s.name ? { name: s.name } : {}) })); },
    * saved() {
      yield* read();
      const names = (w.assembly.saved || []).map((x) => x.name);
      return names.length ? `Saved in this browser: ${list(names)}. Say “open ${names.at(-1)}”.` : "There are no saved looks yet. Say “save this look as Party” to keep this one.";
    },
    * open(s) { return said(yield* change({ do: "open", name: s.name })); },

    * longer(s) { return yield* step(s, 1); },
    * shorter(s) { return yield* step(s, -1); },

    * dress(s) {
      yield* read();
      const legs = s.as !== "dress";
      const lines = [];
      const need = legs ? (s.as === "playsuit" ? "n-shorts" : ["n-wide", "n-bermuda", "n-trouser"].includes(s.piece) ? s.piece : "n-trouser") : ["n-midi", "n-knee", "n-mini"].includes(s.piece) ? s.piece : "n-mini";
      const has = legs ? worn().some((p) => p.kind === (s.as === "playsuit" ? "shorts-base" : "trouser-leg")) && !s.piece : worn().some((p) => p.kind === "skirt-base") && !["n-midi", "n-knee"].includes(s.piece);
      if (!has) { const r = yield* wear(need); if (!r.ok) return r.said; lines.push(r.said); }
      // on an empty mannequin the top goes on too
      if (!worn().some((p) => p.kind === "bodice")) { const r = yield* wear("n-tee"); if (!r.ok) return [...lines, r.said].join(" "); lines.push(r.said); }
      if (s.arms) { const r = yield* wear(s.arms); if (r.ok) lines.push(r.said); }
      const arms = s.bare && worn().find((p) => p.kind === "sleeve");
      if (arms) lines.push(said(yield* change({ do: "remove", piece: arms.uid })));
      yield* read();
      const top = modules().find((m) => m.kind === "bodice");
      const c = s.cloths ? allowed(pickCloth(s.cloths.colours[0], s.cloths.fabric, keyOf(top)), s.cloths) : { key: keyOf(top), note: "" };
      const off = modules().filter((m) => keyOf(m) !== c.key && !(s.own && m.kind === "sleeve"));
      if (off.length) { const r = yield* recolour(off, () => ({ key: c.key })); if (!r.ok) return r.said; }
      if (s.own) lines.push((yield* recolour(targets(modules(), "sleeve"), inCloth(s.own))).said);
      if (c.note) lines.push(c.note);
      if ((s.missed || []).length) lines.unshift(`Nothing here is listed as “${s.missed.slice(0, 2).join(" ")}”, so I made a plain one.`);
      return `${lines.join(" ")} The top and ${legs ? (s.as === "playsuit" ? "shorts" : "trousers") : "skirt"} now share one fabric, ${lower(cloth(c.key).name)}, so together they are a ${s.as}.`.trim();
    },

    * outfit(s) {
      if (s.as === "suit" && !s.cloths) s = { ...s, cloths: { colours: [{ name: "black" }], fabric: { ids: ["wool-crepe"], word: "wool" } } };
      // a wedding dress is ivory unless a colour is asked for; a guest's is not
      const bride = /\bwedding\b/.test(s.theme || "") && s.as === "dress";
      if (bride && !s.cloths) s = { ...s, cloths: { colours: [{ name: "ivory" }], fabric: { ids: ["silk-crepe-de-chine"], word: "silk" } } };
      const long_ = lengthOf(text) || s.length || lengthOf(s.brief || "") || null;
      if (s.same) {
        // "something in sage, nothing too short", with a look on: the same look in that colour, long if it was not
        yield* read();
        if (modules().length) {
          const lowers = modules().filter((m) => m.kind === "skirt-length" || m.kind === "trouser-leg");
          const out = lowers.length || !modules().some((m) => isBase(m.kind)) ? "" : `${(yield* wear(modules().some((m) => m.kind === "shorts-base") ? "n-trouser" : "n-midi")).said} `;
          yield* read();
          return `${out}${(yield* recolour(modules(), inCloth(s.cloths), null, s.cloths)).said}`;
        }
      }
      const idea = !s.theme && s.surprise ? ["evening", "office", "romantic", "summer", "party", "minimal"][talk.turns % 6] : null;
      yield* read();
      const on = new Set(modules().map((m) => (/^mk-(.+)-\d+$/.exec(m.uid || "") || [])[1]));
      // black for a velvet evening look is black silk, not the wool of a suit
      const dye = (key) => allowed(pickCloth(s.cloths.colours[0], s.cloths.fabric, key, /velvet/.test(key) ? "silk-crepe-de-chine/black" : null), s.cloths).key;
      const look = compose(s.theme || idea || "", s.as, { turn: idea ? Math.floor(talk.turns / 6) : 0, never: s.bare ? [...never, "sleeve"] : never, length: long_, on: s.again && s.theme ? on : null, figure: traitsNow(), oneFabric: Boolean(s.cloths), asked: s.cloths ? (key) => dye(key) === key : null, out: s.cloths ? null : (key) => ruledOut(key, ban) });
      if (!look) return yield* search({ query: s.theme, page: 1 });
      if (s.again && s.theme && [look.lower, look.top, look.sleeves].every((x) => !x || on.has(x.item.id))) return "That is the only look I can put together for that. Change a part instead, such as “show me other sleeves”, or name another theme or occasion.";
      const low = s.cloths ? dye(look.lower.key) : inPlaceOf(look.lower.key, ban);
      // one garment (a dress, a suit) or asked colours: all of it in one cloth; otherwise each piece in the cloth it was paired in
      const one = ["dress", "suit", "jumpsuit", "playsuit"].includes(s.as) || s.cloths;
      const keyFor = (x) => (one || x.key === look.lower.key ? low : ruledOut(x.key, ban) ? inPlaceOf(x.key, ban, x.item.parts[0].kind) : x.key);
      const arms = worn().find((p) => p.kind === "sleeve");
      if (arms && !look.sleeves) yield* change({ do: "remove", piece: arms.uid });
      const fitted = [];
      let without = "";
      for (const x of [look.base, look.lower, look.top, look.sleeves]) {
        if (!x) continue;
        const { item } = x, short = x === look.lower && long_ === "short" && isLong(item);
        const r = yield* fit(item.id, keyFor(x), short);
        if (short) without = r.said.replace(/^.*? (?=I left )|^.*$/, "");
        if (r.ok) fitted.push(`${item.name} by ${item.maker}`); else if (x !== look.sleeves) return r.said;
      }
      // a piece may be in another cloth than the maker's: say what is on
      yield* read();
      const onNow = [...new Set(modules().filter((m) => /^mk-/.test(m.uid || "")).map((m) => keyOf(m)).filter(Boolean))];
      const wornKeys = onNow.length ? onNow : [low];
      const topNow = wornKeys.find((k) => k !== low) || low;
      last = "bodice";
      const lead = /\b(design|create|invent|draw|sketch)\b/.test(text) ? "I put this one together from the marketplace. " : "";
      const who = `${list(fitted)}, in ${wornKeys.length === 1 ? lower(cloth(wornKeys[0]).name) : list(wornKeys.map((k) => lower(cloth(k).name)))}.`;
      const why = s.figure ? s.figure : s.more ? `More ${s.more}: ` : s.again && s.theme ? "Another one for that: " : idea ? { evening: "For an evening out: ", office: "For the office: ", romantic: "Something romantic: ", summer: "For summer: ", party: "For a party: ", minimal: "Something minimal: " }[idea] : look.near ? "No design here is tagged exactly that, so this is the closest I can put together: " : "Here is a look for that: ";
      const cost = [look.base, look.lower, look.top, look.sleeves].reduce((n, x) => n + (x ? x.item.price : 0), 0);
      const money = /\b(?:under|below|less than|max(?:imum)?|up to|budget)\b\D{0,12}\d/i.test(text) ? `I can’t hold a whole look to a budget: these patterns come to £${cost} (demo), and the fabric and the making are extra. ` : "";
      const train = /\btrains?\b/i.test(text) ? "No design here has a train. " : "";
      const two = bride ? "A dress here is a top and a skirt in one fabric that join at the waist. " : "";
      const drawn = drawnOnly([look.base, look.lower, look.top, look.sleeves].filter((x) => x && fitted.some((f) => f.startsWith(x.item.name))).map((x) => x.item)).trim();
      return `${lead}${why}${who} ${train}${two}${without ? `${without} ` : ""}${money}${drawn ? `${drawn} ` : ""}${fitted.length > 1 ? "I redrew their patterns to fit each other, and you. " : ""}Change any part, such as “make it ${(topNow === low && /^(Black|Ink)$/.test(cloth(low).label)) || ruledOut("wool-crepe/ink", ban) ? "emerald" : "black"}”, or say “start again”.`;
    },

    /** "Do the Soufflé sleeves fit the waistcoat?", "which sleeves fit this top?": said, never put on. */
    * takes(s) {
      yield* read();
      const on = (x) => (x && x.here ? modules().find((m) => (KINDS[x.kind] || []).includes(m.kind)) : null);
      const real = (x) => {
        const m = on(x);
        if (!m) return x;
        const id = (/^mk-(.+)-\d+$/.exec(m.uid || "") || [])[1];
        return id ? { design: id } : m.uid ? { piece: m.uid } : x;
      };
      const [a, b] = [s.a && real(s.a), real(s.b)];
      const design = (x) => x && x.design && pieces.find((p) => p.id === x.design);
      // where it goes: the first part of a design, or what the words say
      const part = (x) => (design(x) ? design(x).parts[0].kind : x.panel ? "skirt-length" : x.piece ? { sleeve: "sleeve", bodice: "bodice" }[/sleeve|elbow|bell/.test(x.piece) ? "sleeve" : /tee|waistcoat/.test(x.piece) ? "bodice" : ""] || { "n-mini": "skirt-base", "n-knee": "skirt-length", "n-midi": "skirt-length", "n-shorts": "shorts-base" }[x.piece] || "trouser-leg" : { sleeve: "sleeve", bodice: "bodice", skirt: "skirt-base", legs: "trouser-leg" }[x.kind]);
      const NAMES = { "n-tee": "crew top", "n-waistcoat": "waistcoat", "n-sleeves": "long sleeves", "n-elbow": "elbow sleeves", "n-bell": "bell sleeves", "fit-mini-sleeves": "mini sleeves", "n-mini": "mini", "n-knee": "knee panel", "n-midi": "midi panel", "n-shorts": "shorts", "n-bermuda": "knee legs", "n-trouser": "slim ankle legs", "n-wide": "wide legs" };
      const name = (x) => (design(x) ? design(x).name : NAMES[x.piece] || { sleeve: "sleeves", bodice: "top", skirt: x.panel ? "skirt panels" : "skirt", legs: "trousers" }[x.kind]);
      const none = part(b) === "bodice" && noSleeves(b);
      const NO_ZIP = `The ${name(b)} has no sleeve zip, so no sleeves go on it.`;
      const crew = "The crew top takes sleeves: say “wear the crew top”.";
      if (s.which) {
        const word = { sleeve: "sleeves", bodice: "tops", skirt: "skirts", legs: "trousers" }[s.which];
        if (s.which === "sleeve" && none) return `None. ${NO_ZIP} ${crew}`;
        const lead = s.which === "sleeve" && part(b) === "bodice" ? `All of them: every pair zips onto the ${name(b)}, at the armhole.` : s.which === "bodice" && part(b) === "sleeve" ? "Any top with a sleeve zip: that is every one but the waistcoat." : (s.which === "bodice") !== (part(b) === "bodice") ? "All of them: every top snaps to every skirt, shorts or trousers at the waist." : null;
        return yield* search({ query: word, page: 1, lead });
      }
      const [pa, pb] = [part(a), part(b)];
      const pair = (x, y) => (pa === x && pb === y) || (pa === y && pb === x);
      const [A, B] = [name(a), name(b)];
      const low = (k) => /^(?:skirt|shorts|trouser)-/.test(k);
      const them = /s$/.test(A) ? "them" : "it";
      if (pair("sleeve", "bodice")) {
        const [arm, top] = pa === "sleeve" ? [a, b] : [b, a];
        if (noSleeves(top)) return `No. The ${name(top)} has no sleeve zip, so no sleeves go on it. ${crew}`;
        return `Yes. The ${name(arm)} zip onto the ${name(top)} at the armhole, and I redraw the patterns so they fit each other. Say “put them on” to see it.`;
      }
      if ((pa === "bodice" && low(pb)) || (pb === "bodice" && low(pa))) return `Yes. Every top here snaps to every skirt, shorts or trousers at the waist. Say “put ${them} on” to see it.`;
      if (pair("skirt-length", "skirt-base") && (design(a) || a.panel || a.piece || design(b) || b.panel || b.piece)) return `Yes. Any skirt panel zips onto any mini, about 36 cm below the waist. Say “put ${them} on” to see it.`;
      if (pair("trouser-leg", "shorts-base")) return `Yes. Any trouser legs zip onto any shorts, just below the crotch. Say “put ${them} on” to see it.`;
      if (pa === "sleeve" || pb === "sleeve") return "No. Sleeves only zip onto a top, at the armhole.";
      if (pa === "skirt-length" || pb === "skirt-length") return "No. A skirt panel only zips onto a mini. Trouser legs zip onto shorts.";
      return `No. The ${A} and the ${B} go in the same place, so the figure wears one or the other.`;
    },
    /** "What else can this mini turn into?": what zips onto it, with nothing changed. */
    * turns(s) {
      yield* read();
      const x = s.of || {};
      const m = x.here && modules().find((y) => (KINDS[x.kind] || []).includes(y.kind));
      const id = x.design || (m && (/^mk-(.+)-\d+$/.exec(m.uid || "") || [])[1]);
      const p = id && pieces.find((y) => y.id === id);
      const kind = s.kind;
      const count = (k) => pieces.filter((y) => y.parts.some((z) => z.kind === k)).length;
      const inside = " It is also reversible: turned inside out it shows its other colour.";
      if (kind === "sleeve") return `Nothing zips onto sleeves, so they stay sleeves. Turn them inside out for their other colour, or swap them: the set has mini, elbow, bell and long ones, and the marketplace has ${count("sleeve")} more pairs. Say “show me sleeves”.`;
      if (kind === "bodice") {
        const top = p ? { design: p.id } : m ? { piece: m.uid } : x;
        if (noSleeves(top)) return `The ${p ? p.name : "waistcoat"} stays sleeveless: it has no sleeve zip. It snaps to a skirt, shorts or trousers.${inside} The crew top takes sleeves: say “wear the crew top”.`;
        return `The ${p ? p.name : "top"} has a zip at each armhole, so it can be:\n\n- short-sleeved: “add the mini sleeves” or “add the elbow sleeves”\n- long-sleeved: “add the long sleeves” or “add the bell sleeves”\n- something else again: ${count("sleeve")} pairs in the marketplace, “show me sleeves”\n\nIt is also reversible: turned inside out it shows its other colour.`;
      }
      if (kind === "skirt") return `The mini is a base: a panel zips on 36 cm below the waist. So it can be:\n\n- knee length: “make it knee length”\n- a midi: “make it a midi”\n- a long skirt or another shape: ${count("skirt-length")} panels in the marketplace, “show me skirt panels”\n\nIt is also reversible: turned inside out it shows its other colour.`;
      if (kind === "legs") return `The shorts are a base: legs zip on just below the crotch. So they can be:\n\n- knee length: “add the knee legs”\n- slim ankle trousers: “I’d like trousers”\n- wide trousers: “wide leg trousers”\n- another shape: ${count("trouser-leg")} pairs of legs in the marketplace, “show me trouser legs”\n\nThey are also reversible: turned inside out they show their other colour.`;
      return ANSWERS.how;
    },
    /** "I only have £100 for the whole thing made": what that buys, from the page's own sums. */
    * purse(s) {
      const cost = (p) => ({ p, own: p.price + Math.round(madeToOrder(p, cloth(p.fabric)).cloth), ...madeToOrder(p, cloth(p.fabric)) });
      const least = (kind) => pieces.filter((p) => p.parts[0].kind === kind).map(cost).sort((a, b) => a.total - b.total)[0];
      const top = least("bodice"), low = (s.as === "dress" ? [least("skirt-base")] : [least("skirt-base"), least("shorts-base")]).sort((a, b) => a.total - b.total)[0];
      const made = top.total + low.total, own = top.own + low.own;
      const inside = s.strict ? made < s.max : made <= s.max;
      // "a dress for under £400": single pieces are listed, so the price of a whole one comes first
      if (s.query && inside) return yield* search({ query: s.query, page: 1, price: true, lead: `${s.as === "dress" ? "A dress here is a top and a skirt that snap together. The" : "The"} cheapest pair comes to about £${made} made for you. The prices below are for one piece each.` });
      if (s.as === "dress") return `No dress here is ${s.strict ? "under" : "within"} £${s.max}. A dress is a top and a skirt that snap together, and the cheapest is the ${top.p.name} with the ${low.p.name}: about £${made} made for you, with the patterns, the fabric and the sewing. Sewn yourself, the same two are about £${own}: £${top.p.price + low.p.price} for the patterns and the rest for the fabric. All prices are demo ones. Say “show me the cheapest tops” or “show me the cheapest skirts”.`;
      const line = `The cheapest top and ${low.p.parts[0].kind === "skirt-base" ? "skirt" : "shorts"} here are the ${top.p.name} and the ${low.p.name}. Made for you they come to about £${made}: patterns, fabric and sewing.`;
      const sewn = `Sewn yourself, the same two are about £${own}: £${top.p.price + low.p.price} for the patterns and the rest for the fabric.`;
      return `${line} ${inside ? `That is inside your £${s.max}.` : `That is over your £${s.max}. ${sewn}${s.max >= low.total ? ` Or have one piece made: the ${low.p.name} is about £${low.total}.` : ""}`} All prices are demo ones. Say “show me the cheapest skirts” or “show me the cheapest tops”.`;
    },
    /** "No, the other blue": the next cloth of that colour, and which others there are. */
    * othershade(s) {
      yield* read();
      const mine = s.kind && targets(modules(), s.kind).length ? targets(modules(), s.kind) : modules();
      if (!mine.length) return yield* search({ query: `something in ${s.colour.name}`, page: 1, garment: true });
      const all = [...new Map((s.colour.hex ? [] : clothsIn(s.colour.name)).filter((f) => f.stock && outer.includes(f) && !ruledOut(f.key, ban)).map((f) => [f.label, f])).values()];
      const now = cloth(keyOf(mine[0]));
      const others = all.filter((f) => !now || f.label !== now.label);
      if (!others.length) return `There is no other ${s.colour.name} here. Say “what colours do you have?” for the list.`;
      const next = others[(all.findIndex((f) => now && f.label === now.label) + 1) % others.length] || others[0];
      const r = yield* recolour(mine, () => ({ key: next.key }));
      const rest = others.filter((f) => f !== next).map((f) => f.label.toLowerCase());
      return `${r.said}${r.ok && rest.length ? ` The other ${s.colour.name}s are ${list(rest)}.` : ""}`;
    },

    * browse(s) {
      last = null;
      const lead = s.instead ? "Here are some to change to." : s.lead || null;
      return yield* search({ ...s, lead });
    },
    * about(s) {
      const p = pieces.find((x) => x.id === s.design);
      if (w.buttons) yield* choices("matches", p.maker, [{ title: p.name, value: `fit:${p.id}:${p.fabric}`, subtitle: cloth(p.fabric).name, meta: `Pattern £${p.price}, made £${madeToOrder(p, cloth(p.fabric)).total} · demo` }], "Try");
      const cut = /\b(?:long|length|reach|cover|knees?|below|above)\b/i.test(text) && p.parts.map((x) => x.cut && x.cut.skirt && x.cut.skirt.length).find(Boolean);
      const length = cut ? ` It is ${{ mini: "a mini, above the knee", knee: "knee length", midi: "a midi, to mid-calf", maxi: "a maxi, to the ankle" }[cut]}.` : "";
      return `${p.name} by ${p.maker}, £${p.price} for the pattern, about £${madeToOrder(p, cloth(p.fabric)).total} made to order (demo). ${p.description}${length} Say “try the ${p.name}” to see it on the figure.`;
    },
    * who(s) {
      if (s.design) { const p = pieces.find((x) => x.id === s.design); return `${p.name} is by ${p.maker}, a fictional designer in this demo.`; }
      yield* read();
      const lines = modules().map((m) => { const p = pieces.find((x) => (m.uid || "").startsWith(`mk-${x.id}-`)); return p ? `${p.name} is by ${p.maker}` : null; }).filter(Boolean);
      const rest = modules().filter((m) => !(m.uid || "").startsWith("mk-")).length;
      return lines.length ? `${list([...new Set(lines)])}.${rest ? " The rest is SZUGAR’s own set." : ""} The designers are fictional, for this demo.` : "Everything on the figure is SZUGAR’s own set. Say “show me designs by Orlaine” to try another designer.";
    },
    * listed(s) {
      const r = yield ["website_get_studio_state", { browse: `${talk.browse}${talk.page > 1 ? ` (page ${talk.page})` : ""}`.slice(0, 500) }];
      const all = (r && r.data && Array.isArray(r.data.matches) && r.data.matches) || [];
      const some = s.ref ? all.slice(Math.min(s.ref, all.length) - 1, Math.min(s.ref, all.length)) : all;
      if (!some.length) return "I can’t see that list any more. Say “show me gothic pieces” for a new one.";
      const row = (m) => `${m.name} by ${m.maker}, £${m.patternGBP} for the pattern${m.madeGBP ? `, about £${m.madeGBP} made` : ""} (demo), shown in ${lower(m.cloth.replace(/ \(.*$/, ""))}`;
      const own = some.length === 1 && pieces.find((p) => p.id === m0(some[0].id));
      return some.length === 1 ? `${row(some[0])}. ${own ? `${own.description} ` : ""}Say “try the ${some[0].name}”.` : `${some.map((m, i) => `${i + 1}. ${row(m)}`).join("\n")}\n\nThe designers are fictional, for this demo.`;
    },
    * maker(s) {
      const own = pieces.filter((p) => p.maker === s.name);
      return yield* search({ query: `designs by ${s.name}`, page: 1, lead: s.name === "SZUGAR" ? "SZUGAR is this studio." : `${s.name} is a fictional ${own[0].group === "Independent" ? "independent designer" : "partner designer"} in this demo, with ${own.length} design${own.length > 1 ? "s" : ""}.` });
    },
    * makers() {
      const by = (g) => [...new Set(pieces.filter((p) => p.group === g).map((p) => p.maker))];
      return `The marketplace has ${new Set(pieces.map((p) => p.maker)).size} designers, all fictional for this demo.\n\n- Partner designers: ${list(by("Partner designer"))}\n- Independent designers: ${list(by("Independent"))}\n\nSay “show me designs by ${by("Partner designer")[2]}”.`;
    },
    * price(s) {
      let id = s.design;
      if (s.kind) {
        yield* read();
        id = (/^mk-(.+)-\d+$/.exec((modules().find((m) => KINDS[s.kind].includes(m.kind) && /^mk-/.test(m.uid || "")) || {}).uid || "") || [])[1];
        s = { ...s, on: true };
      }
      const p = pieces.find((x) => x.id === id);
      // one of the studio's own pieces, by name or on the figure: £20, and its made-to-order total
      const uid = !p && (s.piece || (s.on && (modules().find((m) => KINDS[s.kind].includes(m.kind) && OWN_CLOTH[m.uid]) || {}).uid));
      if (uid && OWN_CLOTH[uid]) {
        const { name, kind, needs } = OWN[uid], sum = outfitMade([{ kind }], OWN_CLOTH[uid]);
        return `The ${name} ${/s$/.test(name) ? "are" : "is"} the studio’s own. The pattern costs £${HOUSE_LICENCE} (a demo licence, no real payment). Made to order, it comes to about £${sum.totalGBP}: the pattern, £${Math.round(sum.clothGBP)} of fabric and ${sum.makingHours} hours of making.${needs ? ` You also need the ${needs}, which ${/s$/.test(name) ? "they zip" : "it zips"} onto.` : ""} Say ${modules().some((m) => m.uid === uid) ? "“how much is the whole outfit?” for everything on the figure" : `“${OWN_SAY[uid]}” to see ${/s$/.test(name) ? "them" : "it"} on`}.`;
      }
      const made = p && madeToOrder(p, cloth(p.fabric));
      return p ? `The ${p.name} pattern costs £${p.price} (a demo licence, no real payment). Made to order in ${lower(cloth(p.fabric).name)} it comes to about £${made.total}: the pattern, £${Math.round(made.cloth)} of fabric and ${made.hours} hours of making. Say ${s.on ? "“how much is the whole outfit?” for everything on the figure" : `“try the ${p.name}” to see it on`}.` : PRICES;
    },
    * wearing(s) {
      yield* read();
      const inside = (m) => { const c = m.cloth && m.cloth[outward(m) === "side1" ? "side2" : "side1"]; return c ? `${c.fabric}/${c.colour}` : keyOf(m); };
      const on = modules().map((m) => { const key = s.inside ? inside(m) : keyOf(m); return `${shortName(m)}${key && cloth(key) ? ` in ${lower(cloth(key).name)}` : ""}`; });
      return on.length ? `${s.inside ? "On the other side" : "On the figure"}: ${list([...new Set(on)])}.${s.length || s.inside ? "" : drawnOnly(wornDesigns())}${s.length ? " A mini ends above the knee, a midi around mid-calf and the long trousers at the ankle. Lengths follow your height." : ""}` : "Nothing is on the figure yet.";
    },
    * colours(s) {
      const shown = s.fabric ? outer.filter((f) => s.fabric.includes(f.fabric)) : outer;
      if (s.fabric) return `${list(shown.map((f) => f.name))}. Say “make the top ${shown[0].label.toLowerCase()} ${shown[0].name.toLowerCase().includes("velvet") ? "velvet" : ""}”.`.replace(/ ”/, "”");
      const have = new Set(outer.map((f) => f.label));
      return `${s.person ? "I can’t judge what suits your colouring. " : ""}Any piece can be made in these, on either side:\n\n${FAMILIES.map(([n, xs]) => `- ${n}: ${list(xs.filter((x) => have.has(x)).map((x) => x.toLowerCase()))}`).join("\n")}\n\nName any other colour and I’ll find the closest. Try “make the top emerald”.`;
    },
    * fabrics(s) {
      if (s.want) {
        const ids = [...new Set(outer.map((f) => f.fabric))];
        const say = (id, extra) => { const fs = outer.filter((f) => f.fabric === id); const name = fs.length > 1 ? fs[0].name.replace(/^\S+ /, "") : fs[0].name; return `- ${name.replace(new RegExp(`^${fs[0].label.split(" ").slice(1).join(" ")} `, "i"), "").replace(/^./, (c) => c.toUpperCase())}${extra(id, fs[0])}`; };
        const gsm = (id, f) => `, ${WEIGHT[id]} g/m², £${f.price}/m`;
        const price = (id) => outer.find((f) => f.fabric === id).price;
        const [lead, rows] = {
          cheap: ["The cheapest fabrics by the metre:", ids.sort((a, b) => price(a) - price(b)).slice(0, 4).map((id) => say(id, gsm))],
          light: ["The lightest fabrics:", ids.sort((a, b) => WEIGHT[a] - WEIGHT[b]).slice(0, 5).map((id) => say(id, gsm))],
          warm: ["For cold days, wool crepe and cotton velvet are the warm ones. The heaviest fabrics:", ids.sort((a, b) => WEIGHT[b] - WEIGHT[a]).slice(0, 5).map((id) => say(id, gsm))],
          wash: ["These can go in the machine:", ids.filter((id) => /^Machine wash|^Wash inside/.test(CARE[id])).map((id) => say(id, () => `: ${CARE[id].replace(/^./, (c) => c.toLowerCase())}`))],
          stretch: ["Two fabrics stretch:", ["ponte-roma", "stretch-denim"].filter((id) => ids.includes(id)).map((id) => say(id, gsm))],
          fluid: ["These drape and flow best:", ["silk-crepe-de-chine", "viscose-challis"].map((id) => say(id, gsm))],
          low: ["These suit skirts and trousers best:", ["wool-crepe", "ponte-roma", "cotton-drill", "ember-twill"].map((id) => say(id, gsm))],
          top: ["These suit tops and sleeves best:", ["cotton-poplin", "silk-crepe-de-chine", "viscose-challis", "ponte-roma"].map((id) => say(id, gsm))],
          crisp: ["These hold a shape best:", ["rigid-denim", "cotton-drill", "ember-twill", "cotton-poplin"].map((id) => say(id, gsm))],
        }[s.want];
        return `${lead}\n\n${rows.join("\n")}\n\nTry one with “make the ${s.want === "top" ? "top" : "skirt"} ${{ low: "wool", top: "silk", cheap: "poplin", light: "viscose", warm: "velvet", wash: "ponte", stretch: "ponte", fluid: "silk", crisp: "denim" }[s.want]}”.`;
      }
      const every = [...outer, ...patterned];
      const rows = [...new Set(every.map((f) => f.fabric))].filter((id) => !s.of || s.of.includes(id)).map((id) => every.filter((f) => f.fabric === id)).map((fs) => `- ${fs.length > 1 ? fs[0].name.replace(new RegExp(`^${fs[0].label} `, "i"), "").replace(/^./, (c) => c.toUpperCase()) : fs[0].name}, £${fs[0].price}/m: ${fs.map((f) => f.label.toLowerCase()).join(", ")}`);
      return `Fabric from The Remnant Room:\n\n${rows.join("\n")}\n\nTry “make the skirt ${s.of ? { "wool-crepe": "wool", "cotton-velvet": "velvet", "rigid-denim": "denim", "silk-crepe-de-chine": "silk", "viscose-challis": "viscose", "ponte-roma": "ponte", "nylon-ripstop": "ripstop", "cotton-drill": "drill", "embroidered-crepe": "embroidered crepe", "embroidered-silk": "embroidered silk", "printed-viscose": "printed viscose" }[s.of[0]] || "poplin" : "velvet"}”.`;
    },

    * sizes(s) {
      if (s.units) return "Yes, both work: “bust 38 inches, waist 31, hips 42” or “bust 96, waist 78, hips 104” in cm. Height too: “5 ft 6” or “168 cm”.";
      yield* read();
      const bands = (w.state.options && w.state.options.bands) || [];
      const ok = s.asked ? (s.asked >= 4 && s.asked <= 26 ? `Yes, UK ${s.asked} is in the range. It is ${sizeElsewhere(s.asked)}.\n\n` : `UK ${s.asked} is outside the ready bands, but made to measure drafts tops for a bust of 60 to 180 cm. Skirts, shorts and trousers stop at a 144 cm hip.\n\n`) : /plus|curvy/.test(s.group || "") ? "Yes. " : "";
      const tall = /petite|tall|short/.test(s.group || "") ? " Lengths follow your height, from 130 to 210 cm: say “I’m 160 cm tall”." : "";
      const span = (uk, by) => String(uk).split("–").map((n) => Number(n) + by).join("–");
      return `${ok}Six fit bands, UK 4 to 26 (US 0 to 22, EU 32 to 54), and each piece adjusts over about 10 cm:\n\n${bands.map((b) => `- UK ${b.uk} (US ${span(b.uk, -4)}, EU ${span(b.uk, 28)}): bust ${b.bust.join("–")}, waist ${b.waist.join("–")}, hips ${b.hip.join("–")} cm`).join("\n")}\n\nOr made to measure for any figure in between.${tall} Tell me your size as you know it: UK, US, EU, French, Italian, German, Spanish, Australian or Japanese, S to XL, or your figures in cm or inches.`;
    },
    * size(s) {
      if (s.uk < 4 || s.uk > 26) return `${s.said} is outside the ready bands (UK 4 to 26). ${s.uk < 4 ? "Made to measure may still work: tell me your bust, waist and hips in cm." : "Made to measure can still draft tops, from your own bust, waist and hips in cm, but skirts, shorts and trousers stop at a 144 cm hip."}`;
      const r = yield* figure({ say: `UK ${s.uk}` });
      if (!r.ok) return r.said;
      const same = s.said === `UK ${s.uk}` ? "" : ` (about UK ${s.uk})`;
      const m = r.m;
      if (s.alone === false && !s.between) return `The mannequin is now ${s.said}${same}: bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm.`;
      const meant = s.plain && s.uk <= 22 ? ` I took that as a UK size: if you meant US ${s.uk}, say “US ${s.uk}”.` : "";
      // the shape said before still holds
      if (r.estimated && r.figure.includes(", ")) return `The mannequin ${figureNow(r.figure)}: bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm, an estimate you can correct with a tape${r.band}${r.worn ? ", and the outfit is redrafted to it" : ""}.${meant}`;
      return `${s.said}${same}: the mannequin is now bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm, from the size chart${r.band}${r.worn ? ", and the outfit is redrafted to it" : ""}.${s.between ? ` ${besides(s)}` : ""}${meant} Tell me your shape too, such as “pear shaped, small bust”, or your own figures, such as “bust ${m.bust + 2}, waist ${m.waist - 1}, hips ${m.hip + 3}”.`;
    },
    * sample() {
      const r = yield* figure({ say: "sample figure" });
      return r.ok ? `Back to the sample figure${r.worn ? ", and the outfit is redrafted to it" : ""}. Your size and shape are forgotten.` : r.said;
    },
    // "I'm a UK 14, apple shaped, small bust but a big bottom": the mannequin takes that figure
    * body(s) {
      // "I have short legs" and nothing the figure can show
      if (!s.say) return besides(s).replace("It has", "The mannequin has");
      if (s.only) {
        // "I don't have a big bust": it comes off the figure if it was there, and is never put on
        yield* read();
        const has = ((w.state.figure && w.state.figure.said) || "").split(", ").map((x) => x.replace(/^(?:very|slightly) /, ""));
        if (!s.drop.some((x) => has.includes(x))) return `All right, no ${list(s.drop).replace(/ and ([^ ]+ [^ ]+)$/, " or $1")}: the mannequin stays as it is. Tell me your size and shape, such as “UK 14, pear shape”.`;
      }
      const r = yield* figure(s);
      if (!r.ok) return r.said;
      const m = r.m;
      const tip = r.tips.length ? ` ${r.tips[0]}` : "";
      const none = besides(s) ? ` ${besides(s)}` : "";
      if (s.only) return `The mannequin has no ${list(s.drop)} now: bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm.`;
      return `The mannequin ${figureNow(r.figure)}: bust ${m.bust}, waist ${m.waist}, hips ${m.hip} cm${r.estimated ? ", an estimate you can correct with a tape" : ""}${r.band}${s.values && s.values.height ? `, ${m.height} cm tall` : ""}.${none}${tip}${s.alone && !s.ask ? " Now ask for something, such as “show me skirts” or “a look for a wedding”, and it goes on this figure." : ""}`;
    },
    * measure(s) {
      const wrong = outside(s.values);
      if (wrong) return `${wrong}${s.values.height && s.values.height < 130 ? ` ${NOT_MADE.children}` : ""}`;
      yield* read();
      const starter = w.state.measurementSource === "starter";
      const r = take(yield ["website_set_measurements", s.values]);
      if (failed(r) && s.values.waist && !s.values.hip && /hip/i.test(said(r))) return `I need your hips with that waist. Tell me both, such as “waist ${Math.round(s.values.waist)}, hips ${Math.round(s.values.waist) + 12}”.`;
      if (failed(r)) return `${said(r)}${s.values.height && s.values.height < 130 ? ` ${NOT_MADE.children}` : ""}`;
      const f = (s.values.bust || s.values.waist || s.values.hip) && r.data.fit && r.data.fit.groups;
      const bands = f ? [f.top && f.top.suggestedBand, f.bottom && f.bottom.suggestedBand].filter(Boolean) : [];
      const band = !bands.length ? "" : new Set(bands).size === 1 ? ` That is closest to fit band ${bands[0]} (UK ${UK_OF[bands[0]]}).` : ` That is closest to fit band ${bands[0]} (UK ${UK_OF[bands[0]]}) on top and ${bands[1]} (UK ${UK_OF[bands[1]]}) below.`;
      // two of the three: the third is still the sample's
      const left = ["bust", "waist", "hip"].filter((k) => !(k in s.values));
      const missing = starter && left.length === 1 ? ` You did not give your ${PARTS[left[0]]}, so ${left[0] === "hip" ? "they are" : "it is"} still ${r.data.measurements[left[0]]} cm: tell me ${left[0] === "hip" ? "them" : "it"} too.` : "";
      return `Set: ${list(Object.entries(s.values).map(([k, v]) => `${PARTS[k]} ${v} cm`))}${s.converted ? " (turned into cm)" : ""}. The figure ${((r.data.outfit && r.data.outfit.modules) || []).length ? "and the outfit are" : "is"} redrafted to it.${band}${missing}${typeof r.data.note === "string" ? ` ${r.data.note}` : ""}`;
    },
    * mysize() {
      yield* read();
      const f = w.state.fit && w.state.fit.groups;
      if (w.state.measurementSource === "starter" || !f) {
        if (w.buttons) {
          const cm = (title, minimum, maximum) => ({ type: "number", title: `${title} (cm)`, minimum, maximum });
          yield ["render_cruse", { presentation: { version: 1, components: [{ id: "measures", kind: "form", title: "Your measurements", submitLabel: "Set my size", schema: { type: "object", required: ["bust", "waist", "hip"], properties: { bust: cm("Bust", 60, 180), waist: cm("Waist", 45, 165), hip: cm("Hips", 65, 180), height: cm("Height", 130, 210) } } }] } }];
          return "Measure around the fullest part of your bust and hips, and your natural waist. The numbers go to this site’s small script, which keeps nothing.";
        }
        return "Tell me your bust, waist and hips and I’ll work it out, such as “bust 96, waist 78, hips 104”. Or say “I’m a size 14”.";
      }
      const m = w.state.measurements;
      if (!f.top.suggestedBand || !f.bottom.suggestedBand) return `With bust ${m.bust}, waist ${m.waist} and hips ${m.hip} cm you are outside the ready bands, UK 4 to 26. Made to measure drafts tops for a bust of 60 to 180 cm; skirts, shorts and trousers stop at a 144 cm hip.`;
      return `With bust ${m.bust}, waist ${m.waist} and hips ${m.hip} cm you are closest to band ${f.top.suggestedBand} (UK ${UK_OF[f.top.suggestedBand]}) on top and ${f.bottom.suggestedBand} (UK ${UK_OF[f.bottom.suggestedBand]}) below. Made to measure fits closest: say “make it made to measure”.`;
    },
    * made() { const r = take(yield ["website_set_fit", { mode: "measure" }]); if (failed(r)) return said(r); yield* read(true); return `The outfit is now made to measure, ${w.state.measurementSource === "starter" ? "but still to example figures. Tell me yours, such as “bust 96, waist 78, hips 104”." : "drafted from your own figures."} It lets out or takes in 5 cm.`; },
    * band(s) { const r = take(yield ["website_set_fit", { mode: "band", band: s.band }]); return failed(r) ? said(r) : `The outfit is cut in band ${s.band}, UK ${UK_OF[s.band]}.`; },
    * gain(s) {
      if (!/^(cm|in)$/.test(s.unit)) return "I can’t turn weight or dress sizes into a fit. Tell me in cm, such as “what if I gain 5 cm?”.";
      let from = 0;
      if (s.more) { yield* read(); from = (w.state.preview && w.state.preview.bodyChangeCm) || 0; } // "bigger", said twice
      const by = Math.max(-15, Math.min(15, from + Math.round(s.by * (s.unit === "in" ? 2.54 : 1))));
      const r = take(yield ["website_set_preview", { bodyChangeCm: by }]);
      if (failed(r)) return said(r);
      if (!by) return "The figure is back to your own size.";
      const says = ((r.data.outfit && r.data.outfit.modules) || []).filter((m) => m.fitNow);
      const bad = says.filter((m) => m.fitNow.status !== "fits");
      if (!says.length) return `The figure shows ${Math.abs(by)} cm ${by > 0 ? "more" : "less"} on bust, waist and hips. Say “back to my size” to undo it, or tell me a size, such as “UK 18”.`;
      return `With ${Math.abs(by)} cm ${by > 0 ? "more" : "less"} on bust, waist and hips, ${bad.length ? `this needs a change: ${bad.map((m) => m.fitNow.says).join(" ")}` : `everything still fits. ${says.length ? says[0].fitNow.says : ""}`} The figure shows it now; say “back to my size” to undo it.`;
    },
    * recut() { return "That needs a change to the cut. Without a key I can swap pieces and redraft for your size, but not redraw a shape. Give me your figures, such as “bust 96, waist 78, hips 104”, or say “show me relaxed tops”."; },

    // one of the website's own pages, with the chat still open over it
    * page(s) { const r = take(yield ["website_set_preview", { page: s.page }]); return failed(r) ? said(r) : s.quiet ? null : ANSWERS[`page-${s.page}`]; },
    // "I'm looking for a hippie skirt": one to design, or one that is there already?
    * which() {
      if (!w.buttons) return "Do you want to create your own, or see what is available in the marketplace? Say “create my own” or “the marketplace”.";
      yield* choices("which", "Pick one", [
        { title: "Create my own", value: "which:create", subtitle: "I design it in the studio while you watch" },
        { title: "See the marketplace", value: "which:marketplace", subtitle: "Pieces by other designers, ready to try on" },
      ]);
      return "Do you want to create your own, or see what is available in the marketplace?";
    },
    // the marketplace page, with the chat still open over it and the same matches in both
    * market(s) {
      const r = take(yield ["website_set_preview", { page: "marketplace" }]);
      if (failed(r)) return said(r);
      return yield* search({ query: s.query || "designs", page: 1, garment: true, lead: s.query ? `This is the marketplace, with the closest matches first.${/\b(?:dress(?:es)?|gowns?)\b/.test(s.query) ? " A dress here is a top and a skirt that zip together." : ""}` : `This is the marketplace: ${pieces.length} designs to zip onto what you wear. Here are three to start with.` });
    },

    * view(s) {
      if (s.args.shot) yield* read();
      const bare = s.args.shot && !modules().length;
      const r = take(yield ["website_set_preview", bare ? { page: "studio", ...s.args } : s.args]);
      return failed(r) ? said(r) : bare ? `${s.say} Nothing is on the mannequin yet: try “a white top and a black mini”.` : s.say;
    },

    // the seamstress network: the fitting room looks and books, this passes on what it says
    * seamstress(s) {
      if (s.join) return "Yes, please join our network. Open the Seamstresses page and choose Join as a seamstress. Send your portfolio, your past work, and references if you have any. A quality check comes before your profile appears. This is a demo: nobody reviews it, and it stays in your own browser.";
      if (s.real) return "No. The seamstresses, their work and their ratings are made up for this demo. The towns and the distances are real. Nobody is contacted.";
      if (s.page) {
        yield ["website_set_preview", { page: "seamstresses" }];
        return "The Seamstresses page is open now. Where are you? A town, or the first half of your postcode, is enough.";
      }
      if (s.no) return "All right, I won’t book anything. Say “who else” to see others, or name another town.";
      if (s.how) return "Say “book the closest one”, or a name and a day. A window shows what they get, and nothing is booked without your yes. In this demo booking is free, nobody is contacted, and you can cancel it on the Seamstresses page.";
      if (s.unknown) return `Nobody called ${s.unknown} is in the collective. Say “who else” to see everyone.`;
      if (s.each) return "One person at a time: say “book”, then their name.";
      const about = s.who && SEAMSTRESSES.find((p) => p.name === s.who), known = about && about.name.split(" ")[0];
      if (about && s.fact === "contact") return `I don’t have that. You see a town, never an address, a phone number or an email. ${known} is made up for this demo. To meet, say “book ${known}”.`;
      if (about && s.fact === "price") return `${about.name} asks £${about.rate} an hour. With an outfit on the mannequin, the Seamstresses page shows the price for all of it. The prices are made up for this demo.`;
      if (about && s.fact === "times") return `${about.name} is free on ${fittings(about).map((f) => f.said).join("; ")}. Say “book ${known}” and the time you want.`;
      if (about && s.fact === "where") return `${about.name} works in ${about.town}. The Seamstresses page shows how far that is from you.`;
      if (about && s.fact === "sews") {
        const w = wantsIn(s.style), yes = [...w.styles.filter((x) => about.knows.includes(x)), ...w.fabrics.filter((x) => about.sews.includes(x))], no = [...w.styles, ...w.fabrics].filter((x) => !yes.includes(x));
        return `${yes.length ? `Yes, ${known} does ${list(yes.map(wordFor))}.` : ""}${no.length ? ` ${yes.length ? "But not" : `${known} doesn’t list`} ${list(no.map(wordFor))}. Say “who else does ${wordFor(no[0])}?”` : ""}`.trim();
      }
      if (s.cancel || s.more || s.who) {
        yield ["website_set_preview", { page: "seamstresses" }];
        if (s.cancel) return "The Seamstresses page is open. If you have a booking, it is at the top, with a button to cancel it.";
        return s.who ? `${s.who}’s profile is on the Seamstresses page, which is open now: their work, what people say, prices and free times. To book, say “book ${s.who.split(" ")[0]}”.` : "The Seamstresses page is open now. Everyone is there, with the closest first.";
      }
      const got = said(yield ["szugar_fitting_room", { request: `Who can sew the outfit on the figure${s.near ? ` near ${s.near}` : ""}?${s.style ? ` They asked for: ${s.style}` : ""}` }]);
      const lead = s.us ? "SZUGAR doesn’t sew, sell or post finished clothes. In this demo you can see how a seamstress near you would do it.\n\n" : "";
      if (!got) return "The fitting room gave no answer. The Seamstresses page can look for you: type your town there.";
      const people = [...got.matchAll(/\*\*[^*:]+: ([^*]+)\*\*[\s\S]*?First free (fitting|video call): ([^.\n]+)/g)].map(([, name, kind, when]) => ({ name, kind, when })).filter((p) => personIn(p.name) === p.name);
      if (!people.length) return `${lead}${got}`;
      if (w.buttons) yield* choices("seamstress", "Book a time", people.map((p) => ({ title: `${p.name.split(" ")[0]}, ${p.when}`, value: `sew:${p.name}|${p.when}`, subtitle: p.kind === "fitting" ? "A fitting in person" : "A video call first", meta: "You confirm it first · demo" })), "Book");
      // someone who leaves this fabric to others is not the one to suggest
      const able = people.find((p) => !new RegExp(`${p.name}[^]*?Doesn’t sew`).test(got.split("\n\n").find((x) => x.includes(p.name)))) || people[0];
      return `${lead}${got}\n\nTheir work is on the Seamstresses page. To book, say “book ${able.name.split(" ")[0]}”. You see what is sent, and nothing is booked without your yes.`;
    },
    * fitting(s) {
      return said(yield ["szugar_fitting_room", { request: `Book ${s.who}${s.when ? `, ${s.when}` : ""}.` }]) || "The fitting room gave no answer, so nothing is booked.";
    },
    * cloth(s) {
      yield* read();
      // with nothing on there is nothing to add up: the general figures instead
      if (!modules().length && !worn().length) {
        const cap = s.budget && /(\d{2,4})/.exec(text);
        if (cap) return yield* DO.purse({ max: Number(cap[1]), strict: /under|below|less than/i.test(text) });
        return `Nothing is on the figure yet, so there is no outfit to add up. ${/\b(?:cloth|fabric|material|met(?:re|er)|yard)s?\b/i.test(text) ? NEEDS : PRICES_ALL} Put something on first, such as “a white top and a black mini”, then ask again.`;
      }
      const sum = said(yield ["szugar_cutting_room", { request: `${s.budget ? "How much fabric does this need and what does it cost?" : text} (the outfit on the figure now)` }]);
      if (!sum) return NO_SUM;
      return `For the ${list([...new Set(modules().map((m) => lower(shortName(m))))])} on the figure, the cutting room says you need:\n\n${sum}${s.budget ? "\n\nCheaper fabric brings that down: ask “which fabrics are the cheapest?”, then say “make it all poplin”." : ""}`;
    },
    * pattern() {
      yield* read();
      if (!modules().length && !worn().length) return "Nothing is on the figure yet, so there is no pattern to print. Put something on first, such as “a white top and a black mini”, then ask again.";
      const own = w.state.measurementSource !== "starter";
      const cut = said(yield ["szugar_cutting_room", { request: "How much fabric does the pattern for the outfit on the figure now need?" }]);
      const as = w.state.figure && w.state.figure.estimated ? w.state.figure.said : "";
      return `${as ? `The pattern is drafted to an estimate of your figure (${as}). Measure your bust, waist and hips before you cut.` : own ? "The pattern is drafted to your figures." : "The pattern is drafted, but to example figures. For your own fit, tell me yours first, such as “bust 96, waist 78, hips 104”, or say “I’m a size 14”."} To get it, open Make this look on the Create page and choose Download PDF, Save as SVG or Print at home. Sew a test version in cheap fabric first.\n\n${cut ? `The cutting room says you need:\n\n${cut}` : NO_SUM}`;
    },
    * leftovers() {
      yield* read(true);
      const lo = w.state.fabric && w.state.fabric.leftovers;
      const cuts = lo && Array.isArray(lo.offcutsCm) ? lo.offcutsCm : [];
      if (!cuts.length && !worn().length) return "Nothing is on the mannequin yet, so there are no leftovers. Try “a white top and a black mini”, then ask again.";
      if (!cuts.length) return lo && lo.charityIdea ? lo.charityIdea : "This outfit leaves no offcuts big enough to use.";
      const r = yield ["remnant_room", { request: fitting(sizesOf(cuts), (x) => `Offcuts in cm: ${x}. Which small makes fit them? Do charity groups take scraps?`).request }];
      const can = makesNamed(lo.canMake), done = lo.made || [];
      if (!can.length) return done.length ? `Already made from this outfit’s offcuts: ${list(done.map((m) => lower(m.name)))}. What is left is too small for anything more.` : remnant(r);
      const first = can.find((m) => m.worn) || can[0];
      if (w.buttons) yield* choices("makes", "From your offcuts", can.slice(0, 6).map((m) => ({ title: m.short, value: `make:${m.id}`, subtitle: m.finished.replace(/^./, (c) => c.toUpperCase()), meta: m.worn ? "Goes on the mannequin" : m.id === "pocket-square" ? "For a top pocket" : "A bag to carry" })), "Make");
      return `${done.length ? `You already have the ${list(done.map((m) => lower(m.name)))}. ` : ""}${/^The Remnant Room says/.test(remnant(r)) ? "I asked The Remnant Room. " : ""}What is left of your fabric after cutting has room for ${list(can.map((m) => `a ${lower(m.short)}`))}${can.length > 1 ? ", side by side" : ""}. Say “make the ${lower(first.short)}” and I’ll make it${first.worn ? " and put it on" : ""}.`;
    },
    /** "Make the scarf": sewn from what this look's own cloth leaves over, and worn if it can be. */
    * make(s) {
      yield* read(true);
      const m = OFFCUT_MAKES.find((x) => x.id === s.make), lo = (w.state.fabric && w.state.fabric.leftovers) || {}, have = (lo.made || []).some((x) => x.id === s.make);
      if (s.how) return `${m.short}, ${m.finished}. Cut ${list(m.ways[0].map(([n, cw, cl, k]) => `${k > 1 ? `${k} × ` : ""}${n} ${cw} × ${cl} cm`))}${m.notions === "none" ? "" : `; you also need ${m.notions}`}. ${m.how}${have || ![...(lo.canMake || []), ...(lo.orInstead || [])].includes(m.id) ? "" : ` Say “make the ${lower(m.short)}” to make it from this outfit’s offcuts.`}`;
      if (s.off && !have) return `There is no ${lower(m.short)} on this outfit.`;
      const r = yield* change({ do: s.off ? "remove" : "attach", piece: s.make });
      if (failed(r) || s.off) return said(r);
      const it = (r.data && r.data.make) || {};
      return `${said(r)}${it.notions && it.notions !== "none" ? ` You also need ${it.notions}.` : ""} It is with the leftovers on the Create page, with its cutting list.`;
    },
    * stock(s) {
      yield* read(true);
      const c = s.cloths && pickCloth(s.cloths.colours[0], s.cloths.fabric);
      const per = (w.state.fabric && w.state.fabric.perFace) || [];
      const cuts = c ? [] : cutsOf(per);
      const want = c ? [`${cloth(c.key).fabric} ${cloth(c.key).colour}`] : cuts.map((f) => `${f.metres} m ${f.fabric} ${f.colour}`);
      const ask = fitting(want.slice(0, 5), (x) => `In stock? Deadstock fabric: ${x}`);
      const r = yield ["remnant_room", { request: want.length && !s.open ? ask.request : text }];
      // the shop answers cloth by cloth, in the order asked: say which piece each is for
      let n = 0;
      const known = !s.open && (said(r).match(/^- /gm) || []).length === ask.asked;
      const rest = s.open || !/^The Remnant Room says/.test(remnant(r)) ? [] : cuts.slice(ask.asked);
      const later = rest.length ? ` I asked about the first ${ask.asked}. Not asked yet: ${list(rest.map((f) => `${f.colour.replace(/-/g, " ")} ${f.fabric.replace(/-/g, " ")} (${f.use})`))}. Say “does The Remnant Room have ${rest[0].colour.replace(/-/g, " ")} ${rest[0].fabric.replace(/-/g, " ")}?”` : "";
      const answer = known ? remnant(r).replace(/^- (.*)$/gm, (m0_, line) => `- ${line} (${cuts[n++].use})`) : remnant(r);
      return `${c && c.note ? `${c.note} ` : ""}${answer.replace(/To buy it, open The Remnant Room and add it to your bag there\./, "To buy it, say “add it to my bag”: the shop opens its own window, and you confirm there.")}${later}`;
    },
    /** The cloth goes in the shop's bag, in the shop's own window, where the visitor confirms each cut. */
    * bag(s) {
      yield* read(true);
      const per = (w.state.fabric && w.state.fabric.perFace) || [];
      const c = s.cloths && pickCloth(s.cloths.colours[0], s.cloths.fabric);
      const its = c && cloth(c.key);
      const metres = its && (s.metres || (per.find((f) => f.fabric === its.fabric && f.colour === its.colour) || {}).metres);
      if (its && !metres) return `How many metres of ${lower(its.label)}? Say for example “add 2 m to my bag”.`;
      const want = its ? `${metres} m ${its.fabric} ${its.colour}` : cutsOf(per).map((f) => `${f.metres} m ${f.fabric} ${f.colour}`).join(", ");
      if (!want) return "There is no fabric to buy yet. Put a piece on the figure first.";
      return `${c && c.note ? `${c.note} ` : ""}${remnant(yield ["remnant_room", { request: `Please add this deadstock fabric to my bag: ${want}` }])}`;
    },
    * shop() { return remnant(yield ["remnant_room", { request: "What are your opening hours, postage, collection and returns?" }]); },

    * care(s) {
      const say = (id) => `${everyFabric.find((f) => f.fabric === id).name.replace(/^\S+ /, "").replace(/^./, (c) => c.toUpperCase())}: ${CARE[id]}`;
      if (s.fabric) return `${s.fabric.missing ? `There is no ${s.fabric.missing} here; the closest is below.\n\n` : ""}${s.fabric.ids.slice(0, 2).map(say).join("\n\n")}`;
      yield* read();
      const ids = [...new Set(modules().flatMap((m) => ["side1", "side2"].map((k) => m.cloth && m.cloth[k] && m.cloth[k].fabric)).filter((id) => CARE[id]))];
      return ids.length ? `For the outfit on the figure:\n\n${ids.map((id) => `- ${say(id)}`).join("\n")}${ids.length > 1 ? "\n\nWhere two fabrics are sewn together, follow the gentler one." : ""}` : "Care depends on the fabric. Put a piece on the figure and ask again.";
    },
    * answer(s) { return ANSWERS[s.about]; },
    * advice(s) { return `I can’t judge that without an AI key, but you can: say “make the top ${s.colour}” to see it on the figure.`; },
    * compare(s) {
      return s.of.slice(0, 3).map((id) => pieces.find((p) => p.id === id)).map((p) => `- ${p.name} by ${p.maker}, £${p.price} for the pattern, about £${madeToOrder(p, cloth(p.fabric)).total} made (demo): ${p.description}`).join("\n");
    },
    * define(s) { return MEANS[s.word]; },
    * worncloth() {
      yield* read();
      const on = modules().filter((m) => WEIGHT[(keyOf(m) || "").split("/")[0]]);
      const ids = [...new Set(on.map((m) => keyOf(m).split("/")[0]))];
      if (!ids.length) return "Nothing is on the figure yet. Say “which fabrics do you have?”.";
      return `${ids.map((id) => {
        const its = on.filter((m) => keyOf(m).startsWith(`${id}/`));
        const names = its.map((m) => `${lower(shortName(m))} in ${lower(cloth(keyOf(m)).label)}`);
        const f = everyFabric.find((x) => x.fabric === id);
        return `- ${f.name.replace(/^\S+ /, "").replace(/^./, (c) => c.toUpperCase())} (${list(names)}): £${f.price} a metre, ${WEIGHT[id]} g/m². ${CARE[id]}`;
      }).join("\n")}\n\nSay “make it velvet” for another fabric, or “which fabrics do you have?”.`;
    },
    * feel(s) {
      yield* read();
      const ids = (s.of && s.of.filter((id) => id !== "oxblood-crepe" || s.of.length === 1) || [...new Set(modules().map((m) => (keyOf(m) || "").split("/")[0]))]).filter((id) => WEIGHT[id]);
      if (!ids.length) return "That depends on the fabric. Put a piece on the figure and ask again.";
      const say = (id) => `${lower(everyFabric.find((f) => f.fabric === id).name.replace(/^\S+ /, ""))} at ${WEIGHT[id]} g/m², ${WEIGHT[id] < 120 ? "a light fabric" : WEIGHT[id] < 200 ? "a light to medium fabric" : WEIGHT[id] < 270 ? "a medium fabric" : "a heavier fabric"}${/ponte|stretch/.test(id) ? " with stretch" : ""}`;
      return `${s.of ? ids.map(say).join("; ").replace(/^./, (c) => c.toUpperCase()).replace(/ at (?=\d)/g, " is ") : `The outfit is in ${list(ids.map(say))}`}. ${s.water ? (ids.every((id) => id === "nylon-ripstop") ? "Ripstop nylon is the one for rain, though no fabric here is listed as fully waterproof." : "It isn’t made for rain. Ripstop nylon is the best here for that: say “make it ripstop”.") : s.stretch && !ids.some((id) => /ponte|stretch/.test(id)) ? "It has no stretch. Ask “which fabrics stretch?” for the ones that do." : "Every piece is two layers. For something else, ask “which fabrics are light?”."}`;
    },
    * none(s) {
      const many = plural(s.word);
      return NOT_MADE[s.what].replace(/there (?:is|are) no \{word\}/, `there ${/s$/.test(many) ? "are" : "is"} no ${many}`);
    },
    * ok() { return "All right, I’ve left it as it is."; },
    * lost(s) { return `I didn’t understand “${list(s.words)}”.`; },
    * design() { return "I can design a new top, sleeves, a skirt, trousers or a whole dress, and draft its pattern to your measurements. Try “design me a flared skirt” or “create a dress for a party”."; },
    /** A new piece, drawn from plain words (js/designer.js) and drafted by the studio like any other design. */
    * create(s) {
      yield* read();
      const on = modules(), figureOf = w.state.figure || {}, theirs = (w.state.measurementSource || "starter") !== "starter", traits = [figureOf.shape, ...(figureOf.traits || [])].filter(Boolean);
      if (s.change) return yield* redraw(s, on);
      const whole = s.kinds.includes("bodice") && s.kinds.some((k) => ["lower", "skirt", "legs"].includes(k));
      const bare = /\b(?:sleeveless|strapless|strappy|off[- ]the[- ]shoulder|(?:no|without) sleeves)\b/.test(s.text);
      const d = draft(s.text, { kinds: s.kinds.length ? s.kinds : [], turn: s.turn || 0, traits, stay: whole ? [] : stays(on, [], bare).map((m) => m.kind) });
      const keep = whole ? [] : stays(on, d.want, bare), name = nameOf(s, d), shouldered = d.want.includes("sleeve") ? keep.find(bareOwn) : null;
      const r = yield* drawn(name, d, keep);
      if (!r.ok) return r.said;
      // the cloth: what was asked, or one that goes with what stays on
      const near = keep.filter((m) => !isBase(m.kind) || !keep.some((x) => x.kind === (m.kind === "skirt-base" ? "skirt-length" : "trouser-leg")));
      const top = near.find((m) => m.kind === "bodice"), free = d.cloths.filter((k) => !ruledOut(k, ban));
      const goes = (k, ...others) => others.every((o) => !o || harmony(k, o));
      const main = d.want.length === 1 && d.want[0] === "sleeve" && top ? keyOf(top) : free.find((k) => goes(k, ...near.map(keyOf)) && !near.some((m) => keyOf(m) === k)) || free.find((k) => goes(k, ...near.map(keyOf))) || free[0] || d.cloths[0];
      const pair = whole && !s.cloths && d.pair && d.pair.every((k) => !ruledOut(k, ban)) ? d.pair : null; // two colours that go together
      const second = pair ? pair[0] : !whole && d.want.includes("bodice") && d.want.includes("sleeve") ? main : whole && !s.one ? free.find((k) => k !== main && cloth(k).label !== cloth(main).label && goes(k, main)) || main : main;
      // "a white top and a navy skirt": each garment in the colour said beside it
      const clothsOf = (kind) => {
        const part = { "skirt-base": "skirt", "skirt-length": "skirt", "shorts-base": "legs", "trouser-leg": "legs" }[kind] || kind, words = s.kinds.length > 1 && s.cloths && s.cloths.colours.length > 1 ? wordsFor(s.text, part) : "";
        return coloursIn(words).length ? { colours: coloursIn(words), fabric: fabricIn(words) } : s.cloths;
      };
      // "in peach, light pink and light blue", with no garment beside a colour: the top in the first, and the skirt or trousers in
      // the next that is another colour here (peach and light pink are both the shop's blush)
      const spread = (c1, upper, base) => {
        const each = whole && !s.one && c1.colours.length > 1 ? c1.colours.map((c) => ({ ...c1, colours: [c] })) : null;
        if (!each) return inCloth(c1)(null, null, base);
        const first = inCloth(each[0])(null, null, "bodice"), label = first && cloth(first.key) && cloth(first.key).label;
        return upper ? first : each.map((c) => inCloth(c)(null, null, base)).find((x) => x && cloth(x.key) && cloth(x.key).label !== label) || inCloth(each[0])(null, null, base);
      };
      const extra = r.pieces.some((p) => isBase(p.kind)) && !d.want.some((k) => k === "skirt" || k === "legs"); // the plain shorts under a top on a bare figure
      const notes = [], used = new Map();
      for (const p of r.pieces) {
        const upper = KINDS.upper.includes(p.kind), base = upper ? "bodice" : /^skirt/.test(p.kind) ? "skirt-base" : "shorts-base";
        const c1 = clothsOf(p.kind), got = c1 ? spread(c1, upper, base) : { key: upper ? second : pair ? pair[1] : extra && !whole ? free.find((k) => k !== main && goes(k, main)) || main : main };
        if (!got || !cloth(got.key)) return "I couldn’t match that to a fabric here. Ask “what colours do you have?”.";
        if (got.note && !notes.includes(got.note)) notes.push(got.note);
        const c = take(yield ["website_restyle", { index: p.outfitIndex, side1: asFace(cloth(got.key)), side2: asFace(cloth(got.key)) }]);
        if (failed(c)) return said(c);
        if (upper || !extra) used.set(got.key, [...(used.get(got.key) || []), upper ? "top" : d.want.includes("legs") ? "trousers" : "skirt"]);
      }
      last = d.want.includes("bodice") ? "bodice" : d.want[0];
      const says = d.says, many = says.length > 1 || says[0].plural, asked = s.cloths ? askedOf(s.cloths) : "", kin = near.filter((m) => /^mk-|^n-|^pc-/.test(m.uid || ""));
      const topped = says.length === 2 && !whole; // a top with its own sleeves
      const lines = topped ? [`${says[0].line}, with sleeves ${says[1].line}`] : says.map((x) => (says.length > 1 ? `${/^[aeiou]/i.test(x.name) ? "an" : "a"} ${x.name}`.replace(/^an? (?=.*(?:sleeves|trousers|shorts)$)/, "") + ` (${x.line})` : x.line));
      const own = says.length === 1 ? says[0].name : s.as || (whole ? "outfit" : `top with ${says[1].name}`), them = many && says.length === 1;
      const colours = used.size === 1 ? clothName([...used.keys()][0], asked) : list([...used].map(([k, v]) => `${clothName(k, asked)} for the ${v[0]}`));
      const zips = extra ? "I put plain shorts under it." : d.want.length > 1 ? "" : d.want[0] === "sleeve" ? `They zip onto your ${top ? lowerOwn(shortName(top)) : "crew top"}${shouldered ? ", which has a shoulder for them now" : ""}.` : r.pieces.length > 1 ? (d.want[0] === "legs" ? "Unzip the legs and the shorts are a garment of their own." : "Unzip the length and it is a mini.") : "";
      const led = d.says.find((x) => x.led);
      // "warm for winter, and I can wear it in summer if I detach the length": which pieces do that
      const long = r.pieces.some((p) => p.kind === "skirt-length"), legs = r.pieces.some((p) => p.kind === "trouser-leg"), arms = r.pieces.some((p) => p.kind === "sleeve");
      const heavy = [...new Set([...used.keys()].map((k) => k.split("/")[0]))].filter((id) => WEIGHT[id] >= 230).map((id) => everyFabric.find((f) => f.fabric === id).name.replace(/^\S+ /, "").replace(/, .*$/, "").toLowerCase());
      const winter = d.warm && heavy.length ? `For the cold: ${list(heavy)}${arms ? ", with long sleeves" : ""}.` : "";
      const off = [arms ? "the sleeves" : "", long ? "the skirt’s length" : "", legs ? "the legs" : ""].filter(Boolean);
      const summer = d.summer && off.length ? `For summer, unzip ${list(off)}: ${whole ? `a sleeveless top and ${legs ? "shorts" : "a mini"} are left` : legs ? "the shorts are left" : long ? "the mini is left" : "the top is left"}. Say “take the ${long ? "length" : legs ? "legs" : "sleeves"} off” to see it.` : "";
      const more = s.wish && d.mood ? `For other designers’ pieces, say “show me ${{ hippie: "hippie", dark: "gothic", evening: "party", work: "office", light: "romantic", minimal: "minimal", casual: "casual" }[d.mood]} pieces”.` : "";
      yield* read(true);
      const lo = makesNamed(((w.state.fabric || {}).leftovers || {}).canMake).map((m) => `a ${lower(m.short)}`), left = lo.length ? `What is left of its fabric makes ${list(lo)}: ask “what can I make from the leftovers?”.` : "";
      const told = [`Here ${them ? "are" : "is"} ${s.turn ? "another" : "your"} ${own}`.replace(/another ((?!top).*(?:sleeves|trousers|shorts))$/, "another pair of $1").replace(/^Here are another/, "Here is another") + `: ${list(lines)}, in ${colours}.`,
        ...d.notes, led ? `The shape ${led.led}.` : "", winter, summer || zips, ...notes, theirs ? "The pattern is drafted to your figure." : "The pattern is drafted to the sample figure: tell me your size, such as “UK 14”, for your own.", more ? "" : left, more, `To change ${them ? "them" : "it"}, try ${tries(d)}.`];
      // an answer to a longer wish reads in short paragraphs: the look, then the seasons, then what to do next
      if (s.wish) return ["", ...[[0, d.notes.length + 2], [d.notes.length + 2, d.notes.length + 4], [d.notes.length + 4]].map(([a, b]) => told.slice(a, b).filter(Boolean).join(" ")).filter(Boolean)].join("\n\n").trim();
      return told.filter(Boolean).join(" ");
    },
    * unknown(s) {
      const thing = thingIn(s.text);
      const short = thing && thing.split(" ").length <= 4 && !/^(?:what|why|who|how|when|where|is|are|can|do|does|did|will)\b/.test(s.text);
      // a remark, not a request for a thing: "it is what it is"
      const remark = !themed(s.text) && /\b(?:is|are|was|am|do|does|did|didn't|doesn't|can't|won't|you|that|it|explain|why|how|because|think|know|said)\b/.test(s.text.replace(/^(?:do you|can i|can you|i'd|i would) (?:have|get|sell|find|see|like|want)\b/, ""));
      if ((s.asked || short) && thing && !remark) return yield* search({ query: s.text, page: 1 });
      return `Sorry, I didn’t understand${s.text ? ` “${s.text.slice(0, 80)}”` : ""}. ${HELP}`;
    },
  };
  function* step(s, way) {
    yield* read();
    const on = worn();
    const kind = LADDER[s.kind] ? s.kind : s.kind === "bodice" ? "bodice" : on.some((p) => p.kind === "shorts-base") ? "legs" : "skirt";
    last = kind;
    if (kind === "bodice") return way < 0 ? yield* search({ query: "cropped top", page: 1, lead: "Here are shorter tops." }) : "The tops here end at the waist, where they snap to the skirt or trousers. For more length, say “make the skirt longer” or “show me trousers”.";
    if (kind === "legs" && on.some((p) => p.kind === "skirt-base")) return (yield* wear(way > 0 ? "n-trouser" : "n-shorts")).said;
    if (kind === "skirt" && on.some((p) => p.kind === "shorts-base")) return (yield* wear(way > 0 ? "n-midi" : "n-mini")).said;
    const ladder = LADDER[kind].filter((uid) => uid !== "n-bell" && [...on, ...(w.assembly.available || [])].some((p) => p.uid === uid));
    const ext = { skirt: "skirt-length", legs: "trouser-leg", sleeve: "sleeve" }[kind];
    const now = on.find((p) => p.kind === ext);
    const own = now && /^mk-/.test(now.uid) && ((((pieces.find((p) => now.uid.startsWith(`mk-${p.id}-`)) || {}).parts || []).map((p) => p.cut && p.cut.skirt && p.cut.skirt.length)).filter((l) => l && l !== "mini")[0]);
    const at = !now ? -1 : ladder.includes(now.uid) ? ladder.indexOf(now.uid) : now.uid === "n-bell" ? ladder.indexOf("n-elbow") + 0.5 : kind === "skirt" && own ? { knee: 0, midi: 1 }[own] ?? 1.5 : ladder.length - (kind === "sleeve" ? 0 : 0.5);
    let to = way > 0 ? ladder.findIndex((_, i) => i > at) : Math.ceil(at) - 1;
    if (kind === "sleeve" && way > 0 && !now) to = ladder.length - 1;
    if (way < 0 && !now) return { skirt: "The mini is the shortest skirt here.", legs: "These are already shorts.", sleeve: "The arms are already bare." }[kind];
    if (way > 0 && (to < 0 || to >= ladder.length)) {
      if (kind === "skirt") return yield* search({ query: "maxi skirt panels", page: 1, lead: "Midi is the longest in your set. These go to the ankle." });
      return kind === "legs" ? "These are full length already. Say “show me maxi trousers” for ones that reach the floor." : "These are the longest sleeves in your set. Say “show me long sleeves” for other designers’.";
    }
    let out;
    if (to < 0) out = said(yield* change({ do: "remove", piece: now.uid }));
    else {
      const r = yield* wear(ladder[to]);
      out = r.said;
      if (r.ok && s.cloths) { yield* read(); out += ` ${(yield* recolour(targets(modules(), kind), inCloth(s.cloths))).said}`; }
    }
    return out;
  }

  /** The figure the visitor described: its shape and traits, or [] on the sample figure. */
  function traitsNow() { const f = (w.state && w.state.figure) || {}; return [f.shape, ...(f.traits || [])].filter(Boolean); }
  /** "What suits me?", "…for a summer wedding?": a whole look for the figure they described, or the question what it is. */
  const suited = function* (s) {
    const sized = s.body && s.body.say ? yield* figure(s.body) : null;
    if (sized && !sized.ok) return sized.said;
    yield* read();
    const figureOf = w.state.figure || {}, traits = traitsNow(), own = (w.state.measurementSource || "starter") !== "starter", ask = "Tell me your size and shape, such as “UK 16, full hips, small bust”: the mannequin takes it, and I choose for that.";
    if (!own && !s.theme) return s.body && besides(s.body) ? besides(s.body).replace("It has", "The mannequin has") : `${ask} Or add a reference photo or a 3D scan on the Create page.`;
    const before = sized ? `The mannequin ${figureNow(s.body.say)}. ` : "", also = s.body ? besides(s.body) : "";
    const tip = traits.length ? tipsFor({ shape: figureOf.shape, traits: (figureOf.traits || []).map((id) => ({ id })) })[0] : "";
    const look = yield* DO.outfit({ do: "outfit", theme: s.theme || "", cloths: null, figure: traits.length ? `For your figure (${figureOf.said}): ` : own ? "For your measurements: " : "For a figure like the sample: " });
    return `${before}${also ? `${also} ` : ""}${look}${tip ? ` ${tip}` : ""}${own && traits.length ? "" : own ? " Tell me your shape too, such as “full hips, small bust”, and I choose for that." : ` ${ask}`}`;
  };
  const lowerOwn = (name) => (pieces.some((p) => p.name === name) ? name : lower(name));
  const zipsSleeves = (m) => ((worn().find((p) => p.uid === m.uid) || {}).joins || []).some((j) => j.id === "sleeve");
  /** The visitor's own top with bare shoulders: the studio gives it a shoulder when sleeves are drawn for it (app.js recutForSleeves). */
  const bareOwn = (m) => m.kind === "bodice" && /^pc-/.test(m.uid || "") && !!(m.design && m.design.cut) && !zipsSleeves(m);
  /** What stays on when `want` is replaced: everything in another place, and a top only where sleeves can zip to it. */
  function stays(on, want, bare) {
    const lowers = KINDS.base, gone = new Set(want.flatMap((k) => (k === "sleeve" ? ["sleeve"] : k === "bodice" ? ["bodice", ...(bare ? ["sleeve"] : [])] : lowers)));
    return on.filter((m) => !gone.has(m.kind) && !(want.includes("sleeve") && m.kind === "bodice" && !zipsSleeves(m) && !bareOwn(m)) && !(bare && !want.length && m.kind === "sleeve"));
  }
  const capital = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const nameOf = (s, d) => capital(d.says.length === 1 ? d.says[0].name : `${/\bsun[- ]?god/.test(s.text || "") ? "sun goddess" : d.mood ? { hippie: "hippie", work: "office", dark: "gothic", evening: "evening", light: "summer", minimal: "minimal", casual: "weekend" }[d.mood] : "new"} ${s.as || "outfit"}`).slice(0, 24);
  /** Two changes this design can take, as the visitor would say them. */
  const tries = (d) => { const k = d.want[0]; return `${{ bodice: "“a square neck”", sleeve: "“shorter”", skirt: "“longer”", legs: "“wider”" }[d.says.length > 1 ? "skirt" : k] || "“longer”"}, a colour, or “another one”`; };
  /** One design on the figure: the kept pieces stay, the new ones are drafted. {ok, said, pieces} */
  const drawn = function* (name, d, keep) {
    const design = { name, brief: { concept: `${d.mood || "everyday"} ${name}`.toLowerCase(), silhouette: d.says.map((x) => x.line).join("; ").slice(0, 220) }, note: `${name}: ${d.says.map((x) => x.line).join("; ")}.`.slice(0, 420), keep: keep.map((m) => m.index), pieces: d.pieces };
    const r = take(yield ["website_make_design", { mode: "create", scope: "new", design: JSON.stringify(design) }]);
    if (failed(r) || !r.data || !Array.isArray(r.data.pieces)) return { ok: false, said: "I couldn’t draft that shape. Name a garment and a style, such as “a flared skirt” or “bell sleeves”." };
    return { ok: true, pieces: r.data.pieces };
  };
  const sewn = (m) => (m && m.decor && m.decor.length ? { decor: JSON.stringify(m.decor) } : {}); // a piece cut again keeps its embroidery
  /** "Longer", "a square neck": the piece designed here, cut again. The rest of the outfit and its cloth stay. */
  const redraw = function* (s, on) {
    const PART = { bodice: "bodice", sleeve: "sleeve", skirt: "skirt-length", legs: "trouser-leg" }, out = [];
    if (s.arms) {
      const m = on.find((x) => x.kind === "bodice"), cut = m && m.design && m.design.cut;
      if (m && /^pc-/.test(m.uid || "") && cut && ["none", "cap"].includes((cut.shoulder || {}).style)) {
        const next = { ...cut, shoulder: { style: "set" } };
        const r = yield* drawn(titleOf("bodice", next), { mood: null, says: [{ line: "a shoulder that sleeves zip to" }], pieces: [{ kind: "bodice", cut: next, drape: m.design.drape || "medium" }] }, on.filter((x) => x !== m));
        if (r.ok && !failed(take(yield ["website_restyle", { index: r.pieces[0].outfitIndex, ...(m.cloth || {}), ...sewn(m) }]))) out.push(`I redrew your ${lowerOwn(shortName(m))} with a shoulder that sleeves zip to.`);
      }
      s = { ...s, kinds: [], pre: out.splice(0) };
    }
    for (const kind of s.kinds) {
      yield* read();
      const now = modules(), base = now.find((m) => m.kind === { skirt: "skirt-base", legs: "shorts-base" }[kind]), m = now.find((x) => x.kind === PART[kind]) || base;
      if (!m || !/^pc-/.test(m.uid || "")) continue;
      const short = m === base, cut = short ? (kind === "skirt" ? { skirt: { silhouette: "a-line", length: "mini" } } : { leg: { silhouette: "wide", length: "shorts" } }) : (m.design && m.design.cut) || {};
      const got = recut(s.change, kind, cut), name = lowerOwn(shortName(m));
      if (!got) {
        // shorter than the knee: the length zips off, and the base is the garment
        if (!short && /\bshorter\b|\bmini\b/.test(s.change) && base) { const r = yield* change({ do: "remove", piece: m.uid }); if (!failed(r)) out.push(`I unzipped the ${kind === "skirt" ? "length" : "legs"}, so ${kind === "skirt" ? "it is a mini" : "they are shorts"}. ${kind === "skirt" ? "It zips" : "They zip"} back on when you like.`); }
        else if (/\blonger\b/.test(s.change) && kind !== "bodice" && !(s.one && out.length)) out.push(`Your ${name} ${/s$/.test(name) ? "are" : "is"} as long as I can cut ${/s$/.test(name) ? "them" : "it"}.`);
        continue;
      }
      if (s.one && out.length) break;
      const shape = kind === "skirt" ? { drape: ["pencil", "straight", "a-line"].includes(got.cut.skirt.silhouette) ? "medium" : "fluid" } : { drape: (m.design && m.design.drape) || "medium" };
      // the two pieces of a skirt or trousers are one design: the base goes back on as it was
      const both = base && /^pc-/.test(base.uid || "") ? base : null, keep = now.filter((x) => x !== m && x !== both);
      const fresh = { mood: null, want: [kind], says: [{ line: got.did.join(", ") }], pieces: [...(both ? [{ kind: both.kind, cut: { ...((both.design && both.design.cut) || {}), hemLip: true } }] : []), { kind: PART[kind], cut: got.cut, ...shape }] };
      const r = yield* drawn(titleOf(PART[kind], got.cut), fresh, keep);
      if (!r.ok) { out.push("That change doesn’t work on this cut, so I left it as it was."); continue; }
      const old = (m.cloth || {}), key = s.cloths ? (inCloth(s.cloths)(keyOf(m), null, m.kind) || {}).key : null;
      for (const p of r.pieces) {
        const from = p.kind === (both && both.kind) ? both : m, was = from === m ? old : both.cloth || {};
        const c = take(yield ["website_restyle", { index: p.outfitIndex, ...(was.side1 ? { side1: was.side1 } : {}), ...(was.side2 ? { side2: was.side2 } : {}), ...(key && cloth(key) ? { side1: asFace(cloth(key)) } : {}), ...sewn(from) }]);
        if (failed(c)) return said(c);
      }
      last = kind;
      out.push(`I redrew your ${name}: ${got.did.join(", ")}${key ? `, in ${clothName(key, askedOf(s.cloths))}` : ""}.`);
    }
    if (out.length) return out.join(" ");
    const other = [];
    for (const o of s.other || []) if (DO[o.do]) { const line = yield* DO[o.do](o); if (line) other.push(line); }
    return [...(s.pre || []), ...other].join(" ") || null;
  };

  const lines = [];
  try {
    for (const [i, s] of steps.entries()) {
      stepAt = i;
      const line = DO[s.do] ? yield* DO[s.do](s) : null;
      if (line) lines.push(line.replace(/\s+([.,])/g, "$1").trim());
    }
  } catch (e) {
    if (e !== UNREAD) throw e;
    return `I could not read the studio just now. ${HELP}`;
  }
  const out = lines.join(lines.some((l) => l.includes("\n")) || steps.some((s) => s.do === "sew") ? "\n\n" : " ").replace(/ · base\b/g, "").replace(/ · extension\b/g, " zip-on part");
  const quiet = steps.every((s) => ["answer", "ok", "which"].includes(s.do)) || talk.noted || /no AI key used\.$/.test(out);
  if (!out.trim()) return "That step gave no answer. Please ask again.";
  return quiet ? airy(out) : `${airy(out)}\n\n${NOTE}`;
}

const m0 = (id) => String(id).replace(/-zip$/, "");
const themed = (query) => talkThemes(query).length > 0;

/** The thing a sentence asks for, without its opening words: "unicorn onesie". */
function thingIn(text) {
  const t = String(text).toLowerCase().replace(/^(?:(?:please|hi|hello|try|wear|put|on|add|make|fit|swap|change|can|could|do|does|you|i|i'd|i'm|we|there|is|are|have|has|got|get|want|need|like|love|to|would|for|looking|look|searching|show|find|give|see|sell|stock|make|me|us|any|some|a|an|the|my|buy|something|anything|with|of|in)\b[ ,]*)+/, "").replace(/\b(?:please|here|today|now|available|for sale|in stock)\b/g, "").replace(/[^\p{L}\p{N}' -]/gu, " ").replace(/\s+/g, " ").trim();
  return t.slice(0, 60);
}

/** Run the front agent over the results so far; the next [tool, args], or the reply. */
function drive(gen, results, has) {
  let at = 0;
  let step = gen.next();
  while (!step.done) {
    const [name, args] = step.value;
    // the partner's tool is named after its address: http_..._remnant_room
    const real = name === "remnant_room" ? [...has].find((n) => /(^|_)remnant_room$/.test(n)) : name;
    if (!real || !has.has(real)) { step = gen.next({ name, data: null, text: "", status: "missing" }); continue; }
    if (at >= results.length) return call(real, args);
    step = gen.next(results[at++]);
  }
  return reply(step.value);
}

function cutter(text, results) {
  const { state } = latest(results);
  if (!state && !results.some((r) => r.name === "website_get_studio_state")) return call("website_get_studio_state");
  if (!state || !state.fabric) return reply("I could not read the outfit's fabric just now.");
  if (!((state.outfit && state.outfit.modules) || []).length) return reply("Nothing is on the figure yet, so no fabric is needed.");
  const lo = state.fabric.leftovers;
  const left = lo && Array.isArray(lo.offcutsCm) && lo.offcutsCm.length ? ` About ${lo.offcutsCm.length} useful offcuts are left, the largest ${lo.offcutsCm[0].join(" × ")} cm.` : "";
  // a drafted piece is known by its long name ("Crew neck fitted bodice..."); say the figure's name for it
  const drafted = state.fabric.madeByYou || [];
  const modules = (state.outfit && state.outfit.modules) || [];
  const short = (label) => { const i = drafted.indexOf(label); return i >= 0 && drafted.length === modules.length && modules[i].name ? shortName(modules[i]) : label; };
  return reply(`${clothLines(state.fabric, short)}${left}`);
}

/** The fitting room: looks for a seamstress, or books the one the visitor chose. */
function fitter(text, results) {
  const last = results.at(-1), why = last && (said(last) || last.text).replace(/^Error from tool:?\s*(?:'[\w-]+':\s*)?/i, "");
  const booking = /^Book ([^,.]+)(?:, (.+?))?\.?$/.exec(text.trim());
  if (booking) {
    if (!last) return call("website_book_fitting", { seamstress: booking[1], time: booking[2] || "" });
    if (last.status === "cancelled" || /declin|cancel/i.test(last.status)) return reply("Not booked, and nothing was sent.");
    const d = last.data;
    if (!d || !d.ok) return reply(`Nothing is booked. ${why}`.trim());
    return reply(`Booked: ${d.booked[0].toLowerCase()}${d.booked.slice(1)}, ${d.when}${d.insteadOf ? `, instead of ${d.insteadOf}` : ""}. They get ${d.theyGet}. Your chat and your address are not sent. This is a demo, so nobody was contacted. It is on the Seamstresses page, where you can cancel it.`);
  }
  if (!last) {
    const near = / near ([^?]+)\?/.exec(text), style = /They asked for: (.+)$/.exec(text);
    return call("website_find_seamstress", { ...(near ? { near: near[1].trim().slice(0, 80) } : {}), ...(style ? { style: style[1].slice(0, 200) } : {}) });
  }
  const d = last.data;
  if (!d || !d.ok) return reply(d && d.field === "near" ? `${/^I don't know|too big/.test(d.reason || "") ? `${d.reason.split(". ")[0].replace(/'/g, "’").replace(/"([^"]*)"/, "“$1”")}. ` : ""}${/too big/.test(d.reason || "") ? "Which town are you in, or near?" : "Where are you?"} A town, or the first half of your postcode, is enough. No map service gets it.` : why || "I could not look just now.");
  const both = d.bestMatch === "the same person", kind = (p) => (p.inPerson ? "fitting" : "video call");
  const person = (title, p) => {
    const like = p.similarCount || 0;
    const suits = [p.knowsWhatYouNeed && `Good at ${p.knowsWhatYouNeed}`, like && `${like === 1 ? "one piece" : `${like} pieces`} like ${d.outfit === "nothing on the mannequin" || /They asked for: /.test(text) ? "that" : "yours"} already sewn`].filter(Boolean).join(", with ");
    return `**${title}: ${p.name}**, ${p.town}, ${p.distance} away${p.inPerson ? "" : ", so by post"}\n${suits ? `${suits}. ` : ""}${p.yearsSewing ? `Rated ${p.rating}, ${p.yearsSewing} years sewing` : "New here, no ratings yet"}. ${p.price}.${p.doesNotSew ? ` Doesn’t sew ${list(p.doesNotSew)}.` : ""} First free ${kind(p)}: ${p.freeTimes[0]}.`;
  };
  const out = [person(both ? "Closest, and the best match" : d.closest.inPerson ? "Closest to you" : "Closest, by post", d.closest)];
  if (d.bestMatch && !both) out.push(person("Best match for the style", d.bestMatch));
  // which place this is, always: a town's name can be in two countries, and a slip of the pen is read as the nearest name
  const which = [d.guessed && `I read ${d.guessed.replace(/^"([^"]*)".*$/, "“$1”")} as ${d.near}. Not right? Try a postcode.`, d.sameNameElsewhere && `Another ${d.near.split(",")[0]}? Say “${d.sameNameElsewhere[0]}”.`, d.nobodyDoes && `${d.nobodyDoes}, so this is the closest.`].filter(Boolean);
  out.unshift([`Near ${d.near}${d.lookingFor ? `, for ${d.lookingFor}` : ""}:`, ...which].join(" "));
  if (d.outfit === "nothing on the mannequin") out.push("Put an outfit on the mannequin, and the price and the match follow it.");
  out.push("The seamstresses are made up for this demo.");
  return reply(out.join("\n\n"));
}

function parseOffcuts(text) {
  const out = [];
  // "78 × 15" or "2 of 143 × 7"
  for (const m of String(text).matchAll(/(?:\b([1-9]) of )?(\d+(?:\.\d+)?)\s*[×x*]\s*(\d+(?:\.\d+)?)/g)) for (let n = Number(m[1] || 1); n > 0; n--) out.push({ widthCm: Number(m[2]), lengthCm: Number(m[3]) });
  return out;
}

function shop(text, results, tools) {
  const names = new Set(tools.map((t) => t.function && t.function.name));
  // the studio asks for "rigid-denim indigo", or for each cloth of an outfit: "0.8 m wool-crepe pearl, 1.4 m wool-crepe ink"
  const cuts = (re) => ((re.exec(text) || [])[1] || "").split(",").map((x) => /^(?:(\d+(?:\.\d+)?) m )?([a-z-]+) ([a-z-]+)$/i.exec(x.trim())).filter(Boolean);
  // "Please add this deadstock fabric to my bag: 0.7 m wool-crepe ink, ...": one cut at a time, until the visitor says no
  const bag = cuts(/deadstock (?:fabric|cloth) to my bag: ([^?]+)/i).slice(0, 6);
  if (bag.length && names.has("website_add_to_basket")) {
    const refused = (r) => !r.data || typeof r.data !== "object" || r.data.ok === false;
    const last = results[results.length - 1];
    const no = last && refused(last) && /cancel|closed|declined|in time/i.test(`${(last.data && (last.data.reason || last.data.error)) || last.text}`);
    if (results.length < bag.length && !no) {
      const [, metres, fabric, colour] = bag[results.length];
      return call("website_add_to_basket", { fabricId: fabric, colourId: colour, metres: Number(metres || 1) });
    }
    const words = (id) => id.replace(/-/g, " ");
    const lines = results.slice(0, bag.length).map((r, i) => {
      const a = !refused(r) && r.data.added;
      const what = a ? `${a.metres} m of ${a.fabricName} in ${a.colourName}, ${a.price}` : `${bag[i][1] || 1} m of ${words(bag[i][2])} in ${words(bag[i][3])}`;
      const reason = refused(r) ? String((r.data && (r.data.reason || (r.data.error && r.data.error.message) || r.data.error)) || r.text || "") : "";
      return `- ${what}: ${refused(r) ? (/cancel/i.test(reason) ? "not added, because you cancelled" : reason || "not added") : r.data.addedToBasket === false ? "open the shop’s link to add it" : "in your bag"}`;
    });
    const good = results.filter((r) => !refused(r));
    const total = good.length && good[good.length - 1].data.basket;
    const left = bag.length - results.length;
    const shopPage = good.length ? String(good[0].data.shopUrl || "").split("#")[0] : "";
    return reply(`${lines.join("\n")}${left > 0 ? `\n\nI stopped there, so the other ${left === 1 ? "fabric was" : `${left} fabrics were`} not added.` : ""}${good.length ? `\n\n${total && total.subtotal ? `Your bag comes to ${total.subtotal}. ` : ""}Nothing is ordered or paid: review it and check out ${shopPage ? `in [our shop](${shopPage})` : "in our shop"}.` : ""}`);
  }
  const asked = cuts(/deadstock (?:fabric|cloth): ([^?]+)/i).slice(0, 5);
  if (asked.length > results.length && names.has("website_search_fabrics")) {
    const [, metres, fabric, colour] = asked[results.length];
    return call("website_search_fabrics", { query: fabric.replace(/-/g, " "), colour, ...(metres ? { minMetres: Number(metres) } : {}) });
  }
  if (asked.length > 1) {
    const lines = asked.map(([, metres, fabric, colour], i) => {
      const f = ((results[i].data || {}).fabrics || [])[0];
      const c = f && (f.colours || [])[0];
      return `${metres ? `${metres} m of ` : ""}${c ? `${f.name} in ${c.name}: yes, ${c.stockMetres} m in stock, ${f.price || `£${f.pricePerMetre}/m`}` : `${fabric} in ${colour}`.replace(/-/g, " ").concat(": not enough in stock just now")}`;
    });
    return reply(`${lines.map((x) => `- ${x}`).join("\n")}\nTo buy it, open The Remnant Room and add it to your bag there.`);
  }
  const last = results[results.length - 1];
  if (last) {
    const d = last.data;
    if (last.name === "website_suggest_offcut_makes" && d && Array.isArray(d.makes)) {
      const cutList = (cut) => (Array.isArray(cut) ? cut : []).map((c) => `${c.count || 1} × ${c.piece || "piece"} ${c.widthCm} × ${c.lengthCm} cm`).join(" and ");
      const makes = d.makes.slice(0, 4).map((m) => `${m.name}${m.finished ? ` (${m.finished})` : ""}${m.cut ? `: cut ${cutList(m.cut)}${m.joined ? ", joined end to end" : ""}` : ""}`);
      const trims = typeof d.charityTrims === "string" && d.charityTrims ? ` ${d.charityTrims}` : "";
      return reply(makes.length ? `These fit your offcuts: ${makes.join("; ")}.${trims}` : `${d.note || "None of our small makes fit those offcuts."}${trims}`);
    }
    if (last.name === "website_search_fabrics" && d && typeof d === "object") {
      const list = d.fabrics || d.results || [];
      if (Array.isArray(list) && list.length) {
        const lines = list.slice(0, 3).map((f) => {
          const cols = (f.colours || []).slice(0, 3).map((c) => `${c.name}${c.stockMetres != null ? ` (${c.stockMetres} m in stock)` : ""}`).join(", ");
          return `${f.name || f.id}${cols ? ` in ${cols}` : ""}, ${f.price || `£${f.pricePerMetre}/m`}, ${f.widthCm} cm wide${f.origin ? `. ${String(f.origin).replace(/\.$/, "")}` : ""}`;
        });
        return reply(`Yes, from our deadstock: ${lines.join("; ")}. To buy it, open The Remnant Room and add it to your bag there.`);
      }
      if (d.ok !== false) return reply("We have nothing that matches in stock just now. Ask for another fabric or colour.");
    }
    return reply(said(last));
  }
  if (/\b(?:opening hours|postage|returns)\b/i.test(text)) return reply("Our opening hours, postage, collection and returns are on The Remnant Room’s own page.");
  const offcuts = parseOffcuts(text);
  if (names.has("website_suggest_offcut_makes") && (offcuts.length || /off ?cuts?|left ?overs?|scraps?/i.test(text))) {
    return call("website_suggest_offcut_makes", { offcuts: offcuts.length ? offcuts : [{ widthCm: 20, lengthCm: 30 }] });
  }
  if (names.has("website_search_fabrics")) {
    // a cloth named in other words: "0.8 m velvet emerald", "do you have emerald velvet", or "what is in stock"
    const stocked = new Set(fabrics.flatMap((f) => f.name.toLowerCase().split(/[^a-z]+/)));
    const named = String(text).toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && stocked.has(w)).join(" ").slice(0, 120);
    const m = String(text).match(/(\d+(?:\.\d+)?)\s*m\s+([a-z]+(?:-[a-z]+)*)(?:\s+([a-z]+))?/i);
    const args = m ? { query: m[2].replace(/-/g, " "), ...(m[3] ? { colour: m[3] } : {}), minMetres: Number(m[1]) } : { query: named || (/^(?:what|which|show|list|tell)\b/i.test(text) ? "" : String(text).replace(/[^\w\s-]/g, " ").trim().slice(0, 120)) };
    return call("website_search_fabrics", args);
  }
  return reply("Hello from The Remnant Room. Ask us for deadstock by fabric and colour, or send offcut sizes for small makes.");
}

function frontStep(text, pick, results, before, has, pictured = false) {
  // what was asked about embroidery and trims so far is read apart from the rest of the talk
  let sewn = null;
  const talk = talkSoFar(before.map((m) => { if (m.role !== "user") return m; sewn = decorAsk(m.text) || decorNext(m.text, sewn); return sewn ? { ...m, text: sewn.rest || "ok" } : m; }));
  // a marketplace button sends its design and cloth: fit:<id>:<fabric/colour>
  const chosen = /^fit:([\w-]{1,60}):([a-z0-9-]+\/[a-z0-9-]+)?$/.exec(pick || "");
  const small = /^make:([a-z-]{2,20})$/.exec(pick || "");
  const sewer = /^sew:([^|]{2,60})\|([^|]{2,40})$/.exec(pick || "");
  // embroidery, beads and trims are read first; the rest of the message is a request of its own
  // "a skirt with gold embroidery and find me a seamstress near York": the seamstress is a wish of its own, after the skirt
  const both = pick ? null : /^(.{6,}?)[,.;]? (?:and then|and|then) ((?:find|get|book|who)\b.*)$/i.exec(text), after = both && decorAsk(both[1]) && !decorAsk(both[2]) ? seamstressAsk(both[2], talk) : null;
  if (after) text = both[1];
  const sew = chosen || small || pick ? null : decorAsk(text) || decorNext(text, sewn), rest = sew ? sew.rest : text;
  const other = sew && !rest ? [] : null;
  const steps = other || (sewer ? [{ do: "fitting", who: sewer[1], when: sewer[2] }] : chosen ? [{ do: "fit", ref: chosen[1], with: chosen[2] }] : small && OFFCUT_MAKES.some((m) => m.id === small[1]) ? [{ do: "make", make: small[1] }] : understand(rest, talk).filter((s) => !sew || !["unknown", "lost", "ok"].includes(s.do)));
  if (sew) steps.push({ do: "sew", ...sew });
  if (after) steps.push(after);
  if (pictured && !text) return reply(`${PICTURE_NO_KEY}\n\n${PICTURE_TELL_ME}`);
  if (pictured && steps.every((s) => ["unknown", "lost", "ok"].includes(s.do))) return reply(`${PICTURE_NO_KEY}\n\n${PICTURE_TELL_ME}`);
  // the same search again ("show me more") keeps to the kind its transformation kept to
  for (const s of steps) if (s.do === "browse" && !s.keep && talk.keeps && s.query === talk.keeps.query) s.keep = talk.keeps.kind;
  const out = drive(front(steps, talk, rest, has.has("render_cruse")), results, has);
  return pictured && out.content ? { ...out, content: `${PICTURE_BY_WORDS}\n\n${out.content}` } : out;
}

/**
 * What a message about a picture says without the picture: "I want a skirt similar to this, but dark green" is
 * "design me a skirt, but dark green". A garment named in it is a new design.
 */
function wordsAbout(said) {
  if (said.trim() === PICTURE_ONLY) return "";
  const t = said.replace(/[,;]?\s*\b(?:very |a bit |quite |just )?(?:similar to|like|inspired by|based on|as|from|in)\s+(?:this|these|that|those|it|the|my)(?:\s+(?:one|ones|pictures?|photos?|images?|references?))?(?:\s+\d)?\b(?!\s+(?:top|skirt|dress|sleeves?|trousers))/gi, " ").replace(/\s+([,.])/g, "$1").replace(/\s+/g, " ").trim();
  return kindsIn(tidy(t)).length && !/\b(?:design|create|make|add|change|wear|try)\b/i.test(t) ? `design me ${t.replace(/^(?:hi|hello|hey)?[,. ]*(?:i(?:'d| would)? (?:want|like|love|need)|can i (?:have|get)|please)?\s*/i, "")}` : t;
}

/**
 * One model step for an OpenAI chat-completions request: {content} or {toolCalls}.
 *
 * :param body: The request body ({model, messages, tools}).
 */
export function scriptedStep(body = {}) {
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const tools = Array.isArray(body.tools) ? body.tools : [];
  const system = messages.filter((m) => m.role === "system").map((m) => String(m.content || "")).join("\n");
  const { text, pick, results, before, pictured } = turnOf(messages);
  const who = agentOf(tools, system);
  const has = new Set(tools.map((t) => t.function && t.function.name));
  let out = who === "shop" ? shop(text, results, tools) : who === "cutter" ? cutter(text, results) : who === "fitter" ? fitter(text, results) : frontStep(text, pick, results, before, has, pictured);
  // never call a tool the agent was not given
  if (out.toolCalls && !out.toolCalls.every((c) => has.has(c.function.name))) out = reply(HELP);
  if (results.length >= 11 && out.toolCalls) out = reply(`I stopped after ${results.length} steps. ${NOTE}`);
  return out;
}

/** The step as an OpenAI server-sent event stream (what the runtime reads). */
export function asEventStream(step, model = MODEL) {
  const id = `chatcmpl-${Math.random().toString(36).slice(2, 10)}`;
  const chunk = (delta, finish = null) => `data: ${JSON.stringify({ id, object: "chat.completion.chunk", model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
  let s = chunk({ role: "assistant" });
  if (step.toolCalls) {
    s += chunk({ tool_calls: step.toolCalls.map((c, index) => ({ index, ...c })) });
    s += chunk({}, "tool_calls");
  } else {
    s += chunk({ content: step.content || "" });
    s += chunk({}, "stop");
  }
  return `${s}data: [DONE]\n\n`;
}
