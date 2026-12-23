// sample-walkthrough.js — the prepared example's own conversation, with no AI provider (BUILD C7;
// BUILD-CAPSULE §1.8). In sample mode the brief box sends what the visitor types here instead of to
// a model.
//
// A small intent matcher (studio/samples/capsule-walkthrough.json) maps a typed sentence to prepared
// steps, and runs them through the site's own actions (site-actions.js, SiteActions.tools) exactly as
// the model would call them: get_studio_state before a change of lower or legs, change_outfit for
// wearing changes (attach, remove, swap, reverse, undo, save, open), a make_design edit for a colour
// change. The runtime's mock model is not used. Anything else gets the help text (copy.js SAMPLE.help).
//
// The §1.8 sentences and their calls (the demo-route test runs them in order):
//   "add the long sleeves"          change_outfit attach n-sleeves                         (sleeveStyle)
//   "make it a midi"                change_outfit attach n-midi                            (lengthStyle)
//   "reverse the top"               change_outfit reverse n-tee, reverse n-sleeves         (matchFaces)
//   "swap the skirt for trousers"   get_studio_state, remove n-mini, attach n-shorts,
//                                   attach n-trouser                                       (skirtToTrousers)
//   "make these wide-leg trousers"  get_studio_state, remove n-trouser, attach n-wide      (legStyle)
//   "save it as Weekend" / "open Weekend" / "undo"   change_outfit save / open / undo
//   "put the sleeves on the waistcoat" (waistcoat on)  attach n-sleeves, refused: missing-join
// A new shape is always remove, then attach (two calls, so the change shows on the stage).
//
// An intent is {id, kind, match:[regex], if?, handler?, calls?, reply?}: the first intent whose
// `match` hits the lower-cased sentence and whose `if` guards all hold is run by handlers[handler ||
// id]. Guards read the figure: "worn:<uid>" (that capsule piece is on), "face:<uid>=side1|side2"
// (it is on with that face out), either negated with a leading "!". The generic handlers name a
// piece from the sentence (pieceNamed): attachNamed zips a piece from Can attach on (a swap when
// one of its kind is already on), removeNamed takes a worn piece off (a base takes what is zipped
// onto it), reverseNamed turns a worn piece to its other face.
//
//   createSample(page, actions?, data?) -> { say(text) -> {handled, reply, steps, kind?, intent?, label, look?} }
//     page     the StudioPage on the stage (App.page in the browser)
//     actions  the actions to call, {name: {execute(args)}}; default SiteActions.tools(page)
//     data     the walkthrough data; default the JSON file (WALKTHROUGH)
//     handled  true when a sentence was recognised and its steps ran (a refusal is still handled)
//     reply    the assistant's line under the brief box, starting "Without an AI key: " (copy.js SAMPLE.replyLabel)
//     steps    [{do, tool, piece?, ok, message}] for the dock to list
//     kind     "styling" or "design": which kind of change this was (PLAN §6.2)
//     look     the garment's name after the turn (page.garmentLabel, BUILD-CAPSULE §1.5), when it has one
//   sampleFor(page) -> the one walkthrough for that page (created once with the site's actions), so the
//     brief box and the Ask chat (ask-panel.js, with no AI key) share its history: "undo" takes back the
//     last request wherever it was typed
import { MINI_SLEEVE_ID, miniSleeves } from "./fitting-set.js";
import { requestedPalette } from "./stylist.js";
import { SAMPLE } from "./copy.js";
import { COLOUR_IDS } from "./design-spec.js";
import { SiteActions } from "../site-actions.js";
import { pieceByUid } from "./capsule.js";

export const DATA_URL = new URL("../samples/capsule-walkthrough.json", import.meta.url);

/** Load the walkthrough data once: node:fs under Node (guarded dynamic import), fetch in the browser. */
async function loadData() {
  const isNode = typeof process !== "undefined" && !!(process.versions && process.versions.node);
  if (DATA_URL.protocol === "file:" && isNode) {
    const fs = await import("node:fs/promises"); // Node only: never reached in the browser
    return JSON.parse(await fs.readFile(DATA_URL, "utf8"));
  }
  const res = await fetch(DATA_URL.href);
  if (!res.ok) throw new Error(`sample walkthrough: ${DATA_URL.pathname} answered ${res.status}`);
  return res.json();
}

let DATA = null;
try { DATA = await loadData(); } catch (err) { console.error(err); }
/** The walkthrough data (null when it could not be loaded: every sentence then gets the help text). */
export const WALKTHROUGH = DATA;

/** Colour words a visitor may use for a palette id (the site names black "Ink" and caramel "Camel"). */
const COLOUR_WORDS = { ink: "black", camel: "caramel", red: "signal" };
/** How a palette id is said in a reply: a colour is a name, capitalised as on every card ("Ink", "Camel"). */
const COLOUR_SAID = { black: "Ink", caramel: "Camel", signal: "Signal red" };
const sayColour = (id) => COLOUR_SAID[id] || (id ? String(id).charAt(0).toUpperCase() + String(id).slice(1) : id);
/** A face as a reply says it: "Black face" -> "Ink face", "oxblood face" -> "Oxblood face". */
const sayFace = (name) => String(name || "").toLowerCase().replace(/^(\w+)/, (w) => sayColour(w));
/** The capsule's sleeves, lengths and legs, short to long, and the words that pick each. */
const SLEEVES = ["n-elbow", "n-bell", "n-sleeves"];
const LENGTHS = [null, "n-knee", "n-midi"];
const SLEEVE_WORDS = [["n-sleeves", /\b(long|wrist)\b/], ["n-elbow", /\belbow\b/], ["n-bell", /\b(bell|three[- ]quarter)\b/]];
const LENGTH_WORDS = [["n-midi", /\b(midi|a-line)\b/], ["n-knee", /\b(knee[- ]length|pencil)\b/]];
const LEG_WORDS = [["n-wide", /\bwide\b/], ["n-bermuda", /\b(bermudas?|knee)\b/], ["n-trouser", /\b(slim|ankle|straight|pressed)\b/]];
/** Tools that only read: their answer is the page state, which has no ok field. */
const READ_TOOLS = new Set(["get_studio_state"]);
const picked = (table, t) => (table.find(([, re]) => re.test(t)) || [null])[0];
const uidName = (uid) => uid === MINI_SLEEVE_ID ? miniSleeves.name : (pieceByUid(uid) || {}).name || uid;
/** Words that name a piece by its kind when its name is not said ("the top", "the skirt", "the legs"). */
const KIND_HINTS = Object.freeze({
  bodice: ["top"], sleeve: ["sleeve"], "skirt-base": ["skirt", "mini"], "skirt-length": ["length"],
  "shorts-base": ["shorts", "short"], "trouser-leg": ["leg", "trouser"],
});
const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const listAnd = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || "");
const listOr = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} or ${xs[xs.length - 1]}` : xs[0] || "");

/** "{name}" -> the value itself (number, array...); "text {name}" -> text with the value filled in. */
export function fill(value, vars) {
  if (typeof value === "string") {
    const whole = /^\{(\w+)\}$/.exec(value);
    if (whole && Object.hasOwn(vars, whole[1])) return vars[whole[1]];
    return value.replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(vars, k) && vars[k] != null ? String(vars[k]) : m));
  }
  if (Array.isArray(value)) return value.map((v) => fill(v, vars));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v, vars)]));
  return value;
}

/** The words of a text, lower-cased and singular ("Long sleeves" -> ["long", "sleeve"]). */
export function nameWords(text) {
  return String(text || "").toLowerCase().replace(/[’‘]/g, "'").split(/[^a-z0-9-]+/)
    .filter(Boolean).flatMap((w) => w.split("-")).filter(Boolean)
    .map((w) => (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w));
}

/**
 * The row a sentence names among `rows` ({uid, name, kind}): each word of a row's name said counts
 * 2, a word for its kind ("top", "skirt", "legs") 1, its uid said outright wins. Returns {row} for
 * one best row, {tied:[rows]} when several score the same, or {} when none is named.
 */
export function pieceNamed(text, rows) {
  const said = new Set(nameWords(text));
  if (said.has("sleeve") && ["mini","short","cap"].some(w=>said.has(w))) {
    return {row:rows.find(r=>r.uid===MINI_SLEEVE_ID)};
  }
  const raw = String(text || "").toLowerCase();
  const byUid = rows.find((r) => r.uid && raw.includes(String(r.uid).toLowerCase()));
  if (byUid) return { row: byUid };
  let best = 0; let top = [];
  for (const r of rows) {
    if (r.uid===MINI_SLEEVE_ID && !said.has("sleeve")) continue;
    const own = new Set(nameWords(r.name));
    let score = 0;
    for (const w of own) if (said.has(w)) score += 2;
    if ((KIND_HINTS[r.kind] || []).some((w) => said.has(w) && !own.has(w))) score += 1;
    if (score > best) { best = score; top = [r]; } else if (score === best && score > 0) top.push(r);
  }
  if (!best) return {};
  return top.length === 1 ? { row: top[0] } : { tied: top };
}

/** Do the intent's `if` guards all hold on this page? ("worn:<uid>", "face:<uid>=side1", "!" negates.) */
export function guardsHold(page, intent) {
  const list = intent && intent.if == null ? [] : Array.isArray(intent.if) ? intent.if : [intent.if];
  const worn = (uid) => (page.modules || []).find((m) => m.uid === uid || m.pieceId === uid) || null;
  return list.every((g) => {
    const s = String(g).trim();
    const neg = s.startsWith("!");
    const body = neg ? s.slice(1) : s;
    let ok;
    let m;
    if ((m = /^worn:([\w-]+)$/.exec(body))) ok = !!worn(m[1]);
    else if ((m = /^face:([\w-]+)=(side1|side2)$/.exec(body))) { const w = worn(m[1]); ok = !!w && (w.faceOut === "side2" ? "side2" : "side1") === m[2]; }
    else return false; // an unknown guard never holds
    return neg ? !ok : ok;
  });
}

/** The prepared example's assistant for `page` (a StudioPage). */
const SHARED = new WeakMap();
/** The one walkthrough for this page, with the site's own actions (the brief box and Ask share it). */
export function sampleFor(page) {
  let s = SHARED.get(page);
  if (!s) { s = createSample(page, {}); SHARED.set(page, s); }
  return s;
}

export function createSample(page, actions = null, data = DATA) {
  const tools = actions && Object.keys(actions).length ? actions : SiteActions.tools(page);
  // the design changes made here, so "undo" can put the colour back (the assembly undo never undoes a
  // design). An entry holds while the look it made is still on the stage and no wearing change came
  // after it (a design edit empties the assembly undo stack; any attach, remove, swap or reverse refills it).
  const history = [];
  const remember = (what, inverse) => history.push({ lookId: page.lookId, what, inverse });
  // the wearing changes each typed turn made ({count, depth}: undo entries pushed, the stack's depth
  // after), so "undo" takes back the whole last request (both calls of a new shape); stale once a
  // button changes the stack
  const turns = [];
  const fresh = (top) => !!top && top.lookId === page.lookId && page.assemblyUndo.length === 0;

  const call = (tool, args) => {
    const a = tools[tool];
    if (!a || typeof a.execute !== "function") return { ok: false, reason: `No ${tool} here.` };
    try { return a.execute(args) || { ok: false, reason: `${tool} gave no answer.` }; } catch (err) { return { ok: false, reason: String(err && err.message ? err.message : err) }; }
  };
  const pieces = () => page.piecesInLook();
  const shelf = () => page.availableRows();
  const lookIndex = (uid) => {
    const cur = page.currentLook();
    const i = page.modules.findIndex((m) => m.uid === uid);
    return cur && i >= 0 ? cur.outfitIndex.indexOf(i) : -1;
  };

  const words = (data && data.words) || {};
  const label = (data && data.label) || "Prepared example";
  // what a visitor reads before each reply: the sample works without an AI key (copy.js)
  const labelled = (text) => `${SAMPLE.replyLabel || label}: ${text}`;
  const help = () => ({ handled: false, reply: SAMPLE.help, steps: [] });
  const done = (intent, steps, reply) => ({ handled: true, intent: intent.id, kind: intent.kind, reply: labelled(reply), steps, label });
  // one line per tool call for the dock: the page's own message, a design edit's note, or the refusal
  const step = (c, args, r, note = "") => ({
    do: args.do || (c.tool === "make_design" ? `edit (${args.scope})` : c.tool), tool: c.tool,
    ...(args.piece != null ? { piece: String(args.piece) } : {}),
    ok: !!(r && r.ok),
    message: named(args, (r && (r.ok ? r.message || note : r.reason)) || "", r),
  });
  // a reverse's line names its piece when the page's words do not ("Long sleeves: same piece, second face."),
  // so two reverses in one turn read as two different steps
  const named = (args, text, r) => {
    const p = args.do === "reverse" && r && r.ok && pieceByUid(String(args.piece));
    return p && text && !text.includes(p.name) ? `${p.name}: ${text[0].toLowerCase()}${text.slice(1)}` : text;
  };

  /** The {names} a call's args need. */
  const needs = (args) => [...JSON.stringify(args).matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  /**
   * Run an intent's prepared calls with these values; stops at the first refusal. A call marked
   * optional is left out when a value it needs is empty; a call with `each` runs once per value of
   * that list, as {piece}.
   */
  const run = (intent, vars, pre = []) => {
    const steps = [...pre];
    let last = null;
    for (const c of intent.calls || []) {
      for (const item of c.each ? vars[c.each] || [] : [undefined]) {
        const v = c.each ? { ...vars, piece: item } : vars;
        if (c.optional && needs(c.args).some((k) => v[k] == null || v[k] === "")) continue;
        const args = fill(c.args, v);
        let note = READ_TOOLS.has(c.tool) ? words.readState || "" : "";
        if (c.tool === "make_design" && args.design && typeof args.design === "object") {
          note = typeof args.design.note === "string" ? args.design.note : "";
          args.design = JSON.stringify(args.design);
        }
        if ("name" in args && (args.name == null || args.name === "{name}")) delete args.name;
        const r = call(c.tool, args);
        const ok = !!r && (r.ok === true || (READ_TOOLS.has(c.tool) && typeof r === "object" && r.ok !== false));
        steps.push(step(c, args, ok && r.ok !== true ? { ok: true } : r, note));
        if (!ok) return { steps, last: r, ok: false };
        if (!READ_TOOLS.has(c.tool)) last = r;
      }
    }
    return { steps, last, ok: true };
  };
  /** One change_outfit call outside an intent's own calls (a swap in place of an attach). */
  const runOne = (args) => run({ calls: [{ tool: "change_outfit", args }] }, {});

  /** The capsule uid of the worn piece of a kind, or null. */
  const wornOf = (kind) => { const m = (page.modules || []).find((x) => x.kind === kind); return m ? m.pieceId || m.uid : null; };
  const row = (uid) => ({ uid, name: uidName(uid) });
  const refusal = (intent, res) => done(intent, res.steps, (res.last && res.last.reason) || words.notWorn);
  const which = (rows) => fill(words.which, { names: listOr(rows.map((r) => r.name)) });

  const handlers = {
    undo(intent) {
      const top = history[history.length - 1];
      if (fresh(top)) {
        history.pop();
        const res = run({ calls: [{ tool: "make_design", args: top.inverse }] }, {});
        return res.ok ? done({ ...intent, kind: "design" }, res.steps, fill(words.undoDesign, { what: top.what })) : refusal(intent, res);
      }
      const turn = turns[turns.length - 1];
      const count = turn && turn.depth === page.assemblyUndo.length ? turn.count : 1;
      if (turn && turn.depth === page.assemblyUndo.length) turns.pop(); else turns.length = 0;
      const res = run({ calls: Array.from({ length: count }, () => ({ tool: "change_outfit", args: { do: "undo" } })) }, {});
      if (!res.ok) return refusal(intent, res);
      return done(intent, res.steps, count > 1 ? fill(words.undoTurn, { count }) : fill(words.undoStyling, { message: res.last.message }));
    },
    save(intent, t, raw) {
      const m = /\bsave\b(?:\s+(?:this|it|the look|this look))?(?:\s+(?:as|under|called|named))?\s*(.*)$/i.exec(raw);
      const name = m && m[1] ? m[1].replace(/^["'“‘]+|["'”’.!?]+$/g, "").trim() : "";
      const res = run(intent, { name: name || null });
      return res.ok ? done(intent, res.steps, fill(intent.reply, { saved: res.last.saved ? res.last.saved.name : name })) : refusal(intent, res);
    },
    open(intent, t, raw) {
      const m = /^\s*(?:please\s+)?(?:re)?open\s+(?:my\s+|the\s+look\s+|the\s+saved\s+look\s+)?(.*)$/i.exec(raw);
      const name = m && m[1] ? m[1].replace(/^["'“‘]+|["'”’.!?]+$/g, "").trim() : "";
      const res = run(intent, { name: name || null });
      return res.ok ? done(intent, res.steps, fill(intent.reply, { opened: res.last.opened ? res.last.opened.name : name })) : refusal(intent, res);
    },
    /** What the offcuts of this look could become: read from the studio state's cloth estimate. */
    leftovers(intent) {
      if (!pieces().length) return done(intent, [], words.noLeftovers || words.notWorn);
      const c = intent.calls[0];
      let r = call(c.tool, {});
      if (typeof r === "string") { try { r = JSON.parse(r); } catch { r = null; } }
      const ok = !!r && typeof r === "object" && r.ok !== false;
      const steps = [step(c, {}, ok ? { ok: true } : r, words.readState || "")];
      const lo = ok && r.fabric ? r.fabric.leftovers : null;
      const idea = lo && (typeof lo === "string" ? lo : lo.charityIdea);
      if (!idea) return done(intent, steps, (r && (r.reason || (r.fabric && r.fabric.problem))) || words.noLeftovers);
      return done(intent, steps, fill(intent.reply, { idea }));
    },
    /** Zip a piece from Can attach on; a swap when one of its kind is already zipped on. */
    attachNamed(intent, t) {
      const rows = shelf();
      const worn = pieces();
      // a piece named better by what is on than by what waits ("add the crew top" while it is on)
      const either = pieceNamed(t, [...worn, ...rows]);
      if (either.row && worn.includes(either.row)) return done(intent, [], fill(words.alreadyOn, { name: either.row.name }));
      const named = pieceNamed(t, rows);
      let target = named.row || null;
      if (named.tied) {
        // several fit the words: when none can go on for want of a join, the page says why (the
        // first one's refusal); otherwise the visitor says which
        if (named.tied.some((r) => r.ok || r.code === "occupied")) return done(intent, [], which(named.tied));
        target = named.tied[0];
      }
      if (!target) {
        const on = pieceNamed(t, worn);
        if (on.row) return done(intent, [], fill(words.alreadyOn, { name: on.row.name }));
        return done(intent, [], rows.length ? fill(words.whichToAttach, { names: listOr(rows.filter((r) => r.ok).map((r) => r.name)) || listOr(rows.map((r) => r.name)) }) : words.noneToAttach);
      }
      const occupant = target.code === "occupied" ? worn.find((p) => p.kind === target.kind) : null;
      if (occupant && occupant.actions && occupant.actions.includes("swap")) {
        const res = runOne({ do: "swap", piece: occupant.name, with: target.name });
        if (!res.ok) return refusal(intent, res);
        // a top or a lower is worn in place of the other (no zip); sleeves, lengths and legs go on at
        // the same zip. The page's own line says what came off with a top that has no sleeve zip.
        const zipped = ["sleeve", "skirt-length", "trouser-leg"].includes(target.kind);
        const said = zipped ? fill(words.swapped, { target: target.name, worn: `the ${occupant.name.toLowerCase()}` })
          : `${(res.last && res.last.message) || `${target.name} on in place of the ${occupant.name.toLowerCase()}.`} That's styling: nothing was recut.`;
        return done(intent, res.steps, said);
      }
      const res = run(intent, { target: target.name });
      return res.ok ? done(intent, res.steps, fill(intent.reply, { target: target.name })) : refusal(intent, res);
    },
    /** Take a worn piece off; a base takes what is zipped onto it to Can attach too. */
    removeNamed(intent, t) {
      const rows = pieces();
      const bare = /\bsleeveless\b|\bwithout (?:the |my )?sleeves?\b/.test(t);
      const named = bare ? {row:rows.find(p=>p.kind==="sleeve")} : pieceNamed(t, rows);
      if (bare && !named.row) return done(intent, [], "There are no detachable sleeves on the bodice.");
      if (named.tied) return done(intent, [], which(named.tied));
      const p = named.row;
      if (!p) return done(intent, [], rows.length ? fill(words.whichPiece, { names: listOr(rows.map((r) => r.name)) }) : words.notWorn);
      const res = run(intent, { piece: p.name });
      if (!res.ok) return refusal(intent, res);
      const also = (res.last.changed || []).filter((u) => u !== p.uid).map((u) => (rows.find((r) => r.uid === u) || {}).name).filter(Boolean).map((n) => n.toLowerCase());
      return done(intent, res.steps, fill(intent.reply, { pieceName: p.name, alsoOff: also.length ? fill(words.alsoOff, { names: listAnd(also) }) : "" }));
    },
    /** Turn a worn piece to its other face. */
    reverseNamed(intent, t) {
      const rows = pieces();
      const named = pieceNamed(t, rows);
      if (named.tied) return done(intent, [], which(named.tied));
      const p = named.row;
      if (!p) return done(intent, [], rows.length ? fill(words.whichPiece, { names: listOr(rows.map((r) => r.name)) }) : words.notWorn);
      const res = run(intent, { piece: p.name });
      if (!res.ok) return refusal(intent, res);
      const after = pieces();
      const now = after.find((x) => x.uid === p.uid);
      const rest = after.filter((x) => x.uid !== p.uid && x.faceOutName);
      const faceNames = [...new Set(rest.map((x) => x.faceOutName.replace(/ face$/, "").toLowerCase()))];
      return done(intent, res.steps, fill(intent.reply, {
        pieceName: p.name,
        faceOut: sayFace(now ? now.faceOutName : ""),
        others: rest.length ? fill(words.othersKept, { othersFace: faceNames.map(sayFace).join(", ") }) : "",
      }));
    },
    /**
     * A sleeve style ("add the long sleeves", "make the sleeves elbow length", "longer sleeves"): the
     * sleeves on come off, then the new pair zips on. On the waistcoat (no sleeve zip) the page refuses.
     */
    sleeveStyle(intent, t) {
      const old = wornOf("sleeve");
      const hasMini = old===MINI_SLEEVE_ID || page.available.some(p=>p.uid===MINI_SLEEVE_ID);
      const sleeves = hasMini ? [MINI_SLEEVE_ID,...SLEEVES] : SLEEVES;
      const mini = /\b(mini|short|cap) sleeves?\b/.test(t);
      if (mini && !hasMini) return done(intent, [], which(sleeves.map(row)));
      let target = mini ? MINI_SLEEVE_ID : picked(SLEEVE_WORDS, t);
      if (!target && /\b(longer|shorter)\b/.test(t)) {
        if (!old) return done(intent, [], which(sleeves.map(row)));
        const i = sleeves.indexOf(old) + (/\blonger\b/.test(t) ? 1 : -1);
        if (i < 0 || i >= sleeves.length) return done(intent, [], fill(/\blonger\b/.test(t) ? words.noLonger : words.noShorter, { name: uidName(old).toLowerCase() }));
        target = sleeves[i];
      }
      if (!target) target = intent.if ? "n-sleeves" : null; // the waistcoat refusal: "the sleeves"
      if (!target) return done(intent, [], which(sleeves.map(row)));
      if (old === target) return done(intent, [], fill(words.alreadyOnPlural, { name: uidName(old) }));
      const vars = { old, target, oldName: old ? uidName(old).toLowerCase() : "", targetName: uidName(target) };
      const res = run(intent, vars);
      if (!res.ok) return refusal(intent, res);
      return done(intent, res.steps, fill(old ? intent.reply : intent.replyFirst || intent.reply, { ...vars, targetName: old ? vars.targetName.toLowerCase() : vars.targetName }));
    },
    /** A skirt length ("make it a midi", "knee length", "longer", "back to the mini"): off, then on. */
    lengthStyle(intent, t) {
      const mini = wornOf("skirt-base");
      const shorts = wornOf("shorts-base");
      const old = wornOf("skirt-length");
      const backToMini = /\b(make (it|this) a|back to the|just the) mini\b/.test(t) || /\b(shorter|shorten)\b/.test(t) && !old && !!mini;
      let target = picked(LENGTH_WORDS, t);
      const relative = !target && !backToMini && /\b(longer|lengthen|shorter|shorten)\b/.test(t);
      if (relative) {
        if (!mini) return done(intent, [], fill(words.whichToAttach, { names: listOr(LENGTHS.filter(Boolean).map(uidName)) }));
        const i = LENGTHS.indexOf(old) + (/\b(longer|lengthen)\b/.test(t) ? 1 : -1);
        if (i >= LENGTHS.length) return done(intent, [], fill(words.longest, { name: uidName(old).toLowerCase() }));
        if (i < 0) return done(intent, [], words.alreadyMini);
        target = LENGTHS[i];
      }
      if (!target && !backToMini && !relative) return help();
      const legs = wornOf("trouser-leg");
      const vars = {
        lowerOff: !mini && shorts ? shorts : null, lowerOn: mini ? null : "n-mini",
        old: mini && old !== target ? old : null, target,
        oldName: old ? uidName(old).toLowerCase() : "", targetName: target ? uidName(target) : "",
        legsOff: legs ? ` and the ${uidName(legs).toLowerCase()}` : "",
        targetOn: target ? ` and the ${uidName(target).toLowerCase()}` : "",
      };
      if (mini && old === target) return done(intent, [], target ? fill(words.alreadyOn, { name: uidName(target) }) : words.alreadyMini);
      const res = run(intent, vars);
      if (!res.ok) return refusal(intent, res);
      let reply;
      if (!mini) reply = shorts ? intent.replyFromShorts : intent.replyNoLower;
      else if (!target) reply = intent.replyMini;
      else if (!old) reply = intent.replyFirst;
      else reply = intent.reply;
      return done(intent, res.steps, fill(reply, { ...vars, targetName: old ? vars.targetName.toLowerCase() : vars.targetName }));
    },
    /** "Swap the skirt for trousers": read the pieces, the mini off (its length goes with it), the shorts and legs on. */
    skirtToTrousers(intent, t) {
      const length = wornOf("skirt-length");
      const onlyShorts = /\b(shorts|playsuit)\b/.test(t) && !/\b(trousers|pants|jumpsuit|legs?)\b/.test(t);
      const legs = onlyShorts ? null : picked(LEG_WORDS, t) || "n-trouser";
      const res = run(intent, { legs });
      if (!res.ok) return refusal(intent, res);
      return done(intent, res.steps, fill(intent.reply, {
        lengthOff: length ? ` and its ${uidName(length).toLowerCase()}` : "",
        legsOn: legs ? ` and the ${uidName(legs).toLowerCase()}` : "",
      }));
    },
    /** "Make these wide-leg trousers": read the pieces, the legs on come off, the new pair zips on. */
    legStyle(intent, t) {
      const old = wornOf("trouser-leg");
      const target = picked(LEG_WORDS, t) || (/\b(trousers|pants)\b/.test(t) ? old || "n-trouser" : null);
      if (!target) return done(intent, [], fill(words.whichLegs, { names: listOr(["n-bermuda", "n-trouser", "n-wide"].map(uidName)) }));
      if (old === target) return done(intent, [], fill(words.alreadyOnPlural, { name: uidName(old) }));
      const vars = { old, target, oldName: old ? uidName(old).toLowerCase() : "", targetName: uidName(target).toLowerCase() };
      const res = run(intent, vars);
      if (!res.ok) return refusal(intent, res);
      return done(intent, res.steps, fill(old ? intent.reply : intent.replyFirst || intent.reply, vars));
    },
    /**
     * Turn pieces so their worn faces match. scope "top": the crew top and the sleeves that show its
     * face ("reverse the top" turns both, so they stay one colour); scope "all": every piece that does
     * not show the lower's face, when its other face does (the dress, playsuit or jumpsuit cell).
     */
    matchFaces(intent) {
      const mods = (page.modules || []).filter((m) => m.faces);
      const faceOf = (m, other = false) => { const side = (m.faceOut === "side2") !== other ? "side2" : "side1"; return m.faces[side] && m.faces[side].colour; };
      let turn = [];
      if (intent.scope === "top") {
        const top = mods.find((m) => m.uid === "n-tee" || m.kind === "bodice");
        if (!top) return done(intent, [], words.notWorn);
        turn = [top, ...mods.filter((m) => m.kind === "sleeve" && faceOf(m) === faceOf(top))];
      } else {
        if (!mods.length) return done(intent, [], words.notWorn);
        // the colour every worn piece has on one of its faces: the lower's face first, then the top's
        // (crew rows match on Ink, the waistcoat row on Camel)
        const lower = mods.find((m) => m.kind === "skirt-base" || m.kind === "shorts-base");
        const top = mods.find((m) => m.kind === "bodice");
        const order = [lower, top, ...mods].filter(Boolean).flatMap((m) => [faceOf(m), faceOf(m, true)]);
        const want = order.find((c) => c && mods.every((m) => faceOf(m) === c || faceOf(m, true) === c));
        if (!want) return done(intent, [], fill(words.facesCannotMatch, { names: listAnd(mods.map((m, i) => { const n = m.name || uidName(m.uid); return i ? n.toLowerCase() : n; })) }));
        turn = mods.filter((m) => faceOf(m) !== want);
        if (!turn.length) return done(intent, [], fill(words.facesMatch, { colourOut: sayColour(want) }));
      }
      const res = run(intent, { pieces: turn.map((m) => m.uid) });
      if (!res.ok) return refusal(intent, res);
      const first = pieces().find((p) => p.uid === turn[0].uid);
      const faceOut = sayFace(first ? first.faceOutName : "");
      return done(intent, res.steps, fill(intent.reply, { names: capital(listAnd(turn.map((m, i) => { const n = m.name || uidName(m.uid); return i ? n.toLowerCase() : n; }))), faceOut, colourOut: faceOut.replace(/ face$/, "") }));
    },
    /** A colour change is a design edit: the cut stays, the face that is out takes the colour. */
    colour(intent, t) {
      const said = nameWords(t);
      const word = COLOUR_IDS.find((c) => said.includes(c)) || Object.keys(COLOUR_WORDS).find((w) => said.includes(w));
      const colour = COLOUR_WORDS[word] || word;
      if (!COLOUR_IDS.includes(colour)) return help();
      const rows = pieces().filter((p) => lookIndex(p.uid) >= 0);
      const named = pieceNamed(t.replace(new RegExp(`\\b${word}\\b`, "g"), ""), rows);
      const chosen = named.row ? [named.row] : rows;
      if (!chosen.length) return done(intent, [], words.notWorn);
      const cur = page.currentLook();
      // the face that is out is the one the visitor sees: a reversed piece takes the colour on its side 2
      const before = chosen.map((p) => {
        const side = p.faceOut === "side2" ? "side2" : "side1";
        const faces = cur.look.pieces[lookIndex(p.uid)].faces || {};
        return { index: lookIndex(p.uid), side, colour: faces[side] && faces[side].colour };
      });
      const colourName = sayColour(colour);
      const names = listAnd(chosen.map((p) => p.name.toLowerCase()));
      const targets = `${capital(names)} ${chosen.length > 1 ? "are" : "is"}`;
      if (before.every((b) => b.colour === colour)) return done(intent, [], fill(chosen.length > 1 ? words.sameColour : words.sameColourOne, { targets: names, colourName }));
      const colourPatches = before.map((b) => ({ index: b.index, faces: { [b.side]: { colour } } }));
      const res = run(intent, { colourPatches, colourName });
      if (!res.ok) return refusal(intent, res);
      remember("colour", { mode: "edit", scope: "colour", design: { note: "Back as it was.", patches: before.map((b) => ({ index: b.index, faces: { [b.side]: { colour: b.colour } } })) } });
      return done(intent, res.steps, fill(intent.reply, { targets, colourName }));
    },
  };

  return {
    page,
    actions: tools,
    /** True when some intent's words match the sentence, whatever is worn (its guards are not read). */
    knows(text) {
      const raw = String(text == null ? "" : text).trim();
      if (!raw || !data || !Array.isArray(data.intents)) return false;
      const t = raw.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
      return !!requestedPalette(t) || data.intents.some((i) => (i.match || []).some((re) => new RegExp(re).test(t)));
    },
    /** Answer one sentence typed in sample mode. */
    say(text) {
      const raw = String(text == null ? "" : text).trim();
      if (!raw || !data || !Array.isArray(data.intents)) return help();
      const t = raw.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
      const palette=requestedPalette(t);
      if (palette) {
        const intent={id:"palette", kind:"styling", calls:[{tool:"set_cloth",args:{palette}}]};
        const res=run(intent,{});
        return res.ok ? done(intent,res.steps,res.last.message) : refusal(intent,res);
      }
      const intent = data.intents.find((i) => (i.match || []).some((re) => new RegExp(re).test(t)) && guardsHold(page, i));
      const handler = intent && handlers[intent.handler || intent.id];
      if (!handler) return help();
      const depth = page.assemblyUndo.length;
      const out = handler(intent, t, raw);
      const pushed = page.assemblyUndo.length - depth;
      if (intent.id !== "undo" && pushed > 0) turns.push({ count: pushed, depth: page.assemblyUndo.length });
      const look = typeof page.garmentLabel === "function" ? page.garmentLabel().label : null;
      return out.handled && look ? { ...out, look } : out;
    },
  };
}
