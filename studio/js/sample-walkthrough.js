// sample-walkthrough.js — the prepared example's own conversation, with no AI provider (BUILD C7, 3B).
// In sample mode the brief box sends what the visitor types here instead of to a model.
//
// A small intent matcher (studio/samples/hero-walkthrough.json) maps a typed sentence to prepared
// steps, and runs them through the site's own actions (site-actions.js, SiteActions.tools) exactly as
// the model would call them: change_outfit for wearing changes (attach, remove, swap, reverse, undo,
// save, open), make_design edits for design changes (move the gather, deepen the folds, a colour).
// The runtime's mock model is not used. Anything else gets the help text (copy.js SAMPLE.help).
//
//   createSample(page, actions) -> { say(text) -> {handled, reply, steps, kind?, intent?, label} }
//     page     the StudioPage on the stage (App.page in the browser)
//     actions  the actions to call, {name: {execute(args)}}; default SiteActions.tools(page)
//     handled  true when a sentence was recognised and its steps ran (a refusal is still handled)
//     reply    the assistant's line under the brief box, starting "Prepared example: "
//     steps    [{do, tool, piece?, ok, message}] for the dock to list
//     kind     "styling" or "design": which kind of change this was (PLAN §6.2)
import { SAMPLE } from "./copy.js";
import { COLOUR_IDS } from "./design-spec.js";
import { SiteActions } from "../site-actions.js";

export const DATA_URL = new URL("../samples/hero-walkthrough.json", import.meta.url);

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

const COLOUR_WORDS = { red: "signal" };
const SIDES = ["left", "right"];
const other = (side) => (side === "right" ? "left" : "right");
const capital = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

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

/** The wearer's side a sentence names, and whether it was said as seen from the front (converted). */
export function sideFrom(text, current) {
  const t = text.toLowerCase();
  if (/\b(other|opposite)\b/.test(t)) return { side: other(current), converted: false };
  const viewer = /\b(as (i|you) (look at|see|face) (it|her|the figure)|from (the )?front|viewer'?s|on screen)\b/.test(t);
  const m = /\b(left|right)\b/.exec(t);
  if (!m) return { side: other(current), converted: false };
  return viewer ? { side: other(m[1]), converted: true } : { side: m[1], converted: false };
}

/** The prepared example's assistant for `page` (a StudioPage). */
export function createSample(page, actions = null) {
  const tools = actions && Object.keys(actions).length ? actions : SiteActions.tools(page);
  // the design changes made here, so "undo" can put the cut back (the assembly undo never undoes a design).
  // An entry holds while the look it made is still on the stage and no wearing change came after it
  // (a design edit empties the assembly undo stack; any attach, remove, swap or reverse refills it).
  const history = [];
  const remember = (what, inverse) => history.push({ lookId: page.lookId, what, inverse });
  const fresh = (top) => !!top && top.lookId === page.lookId && page.assemblyUndo.length === 0;

  const call = (tool, args) => {
    const a = tools[tool];
    if (!a || typeof a.execute !== "function") return { ok: false, reason: `No ${tool} here.` };
    try { return a.execute(args) || { ok: false, reason: `${tool} gave no answer.` }; } catch (err) { return { ok: false, reason: String(err && err.message ? err.message : err) }; }
  };
  const pieces = () => page.piecesInLook();
  const wornWrap = () => pieces().find((p) => p.kind === "wrap-extension") || null;
  const shelf = () => page.availableRows();
  const lookIndex = (uid) => {
    const cur = page.currentLook();
    const i = page.modules.findIndex((m) => m.uid === uid);
    return cur && i >= 0 ? cur.outfitIndex.indexOf(i) : -1;
  };
  const wrapSide = (row) => {
    const g = row && row.edits ? row.edits.find((e) => e.id === "gather") : null;
    return g && SIDES.includes(g.value) ? g.value : "left";
  };
  const wrapFullness = (row) => {
    const f = row && row.edits ? row.edits.find((e) => e.id === "fullness") : null;
    return f ? f.value : "shallow";
  };
  const shelfWrap = (t) => {
    const wraps = shelf().filter((q) => q.kind === "wrap-extension");
    if (/\bright hip\b/.test(t)) return wraps.find((q) => /right hip/i.test(q.name)) || null;
    if (/\bdeep(er)?\b/.test(t)) return wraps.find((q) => /\bdeep\b/i.test(q.name)) || null;
    if (/\b(shallow|plain|first|original)\b/.test(t)) return wraps.find((q) => !/\b(deep|right hip)\b/i.test(q.name)) || null;
    const ok = wraps.filter((q) => q.ok);
    return ok.find((q) => q.name === "Lode wrap") || ok[ok.length - 1] || wraps[0] || null;
  };
  // which worn piece a sentence names: the wrap unless it names the bodice or the mini
  const namedPiece = (t) => {
    const rows = pieces();
    if (/\bbodice\b|\btop\b/.test(t)) return rows.find((p) => p.kind === "bodice") || null;
    if (/\b(mini|base|skirt)\b/.test(t) && !/\bwrap\b/.test(t)) return rows.find((p) => p.kind === "skirt-base") || null;
    if (/\b(whole|everything|all of it|the outfit|the look)\b/.test(t) && !/\bwrap\b/.test(t)) return rows.find((p) => p.reversible === false) || null;
    return wornWrap();
  };

  const words = (DATA && DATA.words) || {};
  const label = (DATA && DATA.label) || "Prepared example";
  const labelled = (text) => `${label}: ${text}`;
  const help = () => ({ handled: false, reply: SAMPLE.help, steps: [] });
  const done = (intent, steps, reply) => ({ handled: true, intent: intent.id, kind: intent.kind, reply: labelled(reply), steps, label });
  // one line per tool call for the dock: the page's own message, a design edit's note, or the refusal
  const step = (c, args, r, note = "") => ({
    do: args.do || (c.tool === "make_design" ? `edit (${args.scope})` : c.tool), tool: c.tool,
    ...(args.piece != null ? { piece: String(args.piece) } : {}),
    ok: !!(r && r.ok),
    message: (r && (r.ok ? r.message || note : r.reason)) || "",
  });

  /** Run an intent's prepared calls with these values; stops at the first refusal. */
  const run = (intent, vars, pre = []) => {
    const steps = [...pre];
    let last = null;
    for (const c of intent.calls || []) {
      const args = fill(c.args, vars);
      let note = "";
      if (c.tool === "make_design" && args.design && typeof args.design === "object") {
        note = typeof args.design.note === "string" ? args.design.note : "";
        args.design = JSON.stringify(args.design);
      }
      if ("name" in args && (args.name == null || args.name === "{name}")) delete args.name;
      last = call(c.tool, args);
      steps.push(step(c, args, last, note));
      if (!last || !last.ok) return { steps, last, ok: false };
    }
    return { steps, last, ok: true };
  };

  /** Zip the wrap on first when a design change needs it (a step of its own, as the model would). */
  const ensureWrap = (t, intent) => {
    if (wornWrap()) return { ok: true, pre: [] };
    if (!intent.needsWrap) return { ok: false, reply: words.notWorn };
    const q = shelfWrap(t.replace(/\bright hip\b/g, ""));
    if (!q) return { ok: false, reply: words.noneToAttach };
    const args = { do: "attach", piece: q.name };
    const r = call("change_outfit", args);
    const s = step({ tool: "change_outfit" }, args, r);
    return r.ok ? { ok: true, pre: [s] } : { ok: false, pre: [s], reply: r.reason };
  };

  const refusal = (intent, res) => done(intent, res.steps, (res.last && res.last.reason) || words.notWorn);

  const handlers = {
    undo(intent) {
      const top = history[history.length - 1];
      if (fresh(top)) {
        history.pop();
        const res = run({ calls: [{ tool: "make_design", args: top.inverse }] }, {});
        return res.ok ? done({ ...intent, kind: "design" }, res.steps, fill(words.undoDesign, { what: top.what })) : refusal(intent, res);
      }
      const res = run({ calls: [{ tool: "change_outfit", args: { do: "undo" } }] }, {});
      return res.ok ? done(intent, res.steps, fill(words.undoStyling, { message: res.last.message })) : refusal(intent, res);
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
    gather(intent, t, raw, deepen) {
      const ready = ensureWrap(t, intent);
      if (!ready.ok) return done(intent, ready.pre || [], ready.reply);
      const wrap = wornWrap();
      const before = { side: wrapSide(wrap), fullness: wrapFullness(wrap) };
      const { side, converted } = sideFrom(t, before.side);
      if (side === before.side && (!deepen || before.fullness === "deep")) return done(intent, ready.pre, fill(words.alreadySide, { side }));
      const base = pieces().find((p) => p.kind === "skirt-base");
      const vars = { side, wrapIndex: lookIndex(wrap.uid), baseIndex: base ? lookIndex(base.uid) : -1, conversion: converted ? words.conversion : "" };
      const res = run(intent, vars, ready.pre);
      if (!res.ok) return refusal(intent, res);
      const back = { gather: { side: before.side, ...(deepen ? { fullness: before.fullness } : {}) } };
      remember(deepen ? "gather side and fullness" : "gather side", { mode: "edit", scope: "silhouette", design: { note: "Back as it was.", patches: [{ index: vars.wrapIndex, cut: back }, ...(vars.baseIndex >= 0 ? [{ index: vars.baseIndex, cut: { wrapZip: before.side } }] : [])] } });
      return done(intent, res.steps, fill(intent.reply, vars));
    },
    "move-and-deepen"(intent, t, raw) { return handlers.gather(intent, t, raw, true); },
    "move-gather"(intent, t, raw) { return handlers.gather(intent, t, raw, false); },
    deepen(intent, t) {
      const ready = ensureWrap(t, intent);
      if (!ready.ok) return done(intent, ready.pre || [], ready.reply);
      const wrap = wornWrap();
      if (wrapFullness(wrap) === "deep") return done(intent, ready.pre, words.deepest);
      const vars = { wrapIndex: lookIndex(wrap.uid) };
      const res = run(intent, vars, ready.pre);
      if (!res.ok) return refusal(intent, res);
      remember("fullness", { mode: "edit", scope: "proportion", design: { note: "Back as it was.", patches: [{ index: vars.wrapIndex, cut: { gather: { fullness: "shallow" } } }] } });
      return done(intent, res.steps, intent.reply);
    },
    swap(intent, t) {
      const wrap = wornWrap();
      const target = shelfWrap(t.replace(/\bswap\b/g, ""));
      if (!target) return done(intent, [], words.noneToAttach);
      if (!wrap) return handlers.attach({ ...DATA.intents.find((i) => i.id === "attach") }, t, t, target);
      const res = run(intent, { wrap: wrap.name, target: target.name });
      return res.ok ? done(intent, res.steps, fill(intent.reply, { target: target.name })) : refusal(intent, res);
    },
    reverse(intent, t) {
      const p = namedPiece(t);
      if (!p) return done(intent, [], words.notWorn);
      const res = run(intent, { piece: p.name });
      if (!res.ok) return refusal(intent, res);
      const rows = pieces();
      const now = rows.find((x) => x.uid === p.uid);
      const rest = rows.filter((x) => x.uid !== p.uid);
      const faceNames = [...new Set(rest.map((x) => x.faceOutName.replace(/ face$/, "").toLowerCase()))];
      const onlyLode = rest.length && rest.every((x) => x.kind === "bodice" || x.kind === "skirt-base");
      return done(intent, res.steps, fill(intent.reply, {
        pieceName: capital(p.kind === "wrap-extension" ? "wrap" : p.name),
        faceOut: (now ? now.faceOutName : "").toLowerCase(),
        others: onlyLode ? words.bodiceAndMini : words.theOthers,
        othersFace: faceNames.join(", "),
      }));
    },
    remove(intent, t) {
      const p = namedPiece(t);
      if (!p) return done(intent, [], words.notWorn);
      const res = run(intent, { piece: p.name });
      return res.ok ? done(intent, res.steps, fill(intent.reply, { pieceName: capital(p.kind === "wrap-extension" ? "the wrap" : p.name) })) : refusal(intent, res);
    },
    attach(intent, t, raw, chosen = null) {
      const target = chosen || shelfWrap(t);
      if (!target) return done(intent, [], wornWrap() ? `${wornWrap().name} is already on.` : words.noneToAttach);
      const res = run(intent, { target: target.name });
      if (!res.ok) return refusal(intent, res);
      return done(intent, res.steps, fill(intent.reply, { target: target.name, side: wrapSide(wornWrap()) }));
    },
    colour(intent, t) {
      const word = COLOUR_IDS.find((c) => new RegExp(`\\b${c}\\b`).test(t)) || Object.keys(COLOUR_WORDS).find((w) => new RegExp(`\\b${w}\\b`).test(t));
      const colour = COLOUR_WORDS[word] || word;
      if (!COLOUR_IDS.includes(colour)) return help();
      const rows = pieces();
      const wrapOnly = /\bwrap\b/.test(t);
      const chosen = (wrapOnly ? rows.filter((p) => p.kind === "wrap-extension") : rows).filter((p) => lookIndex(p.uid) >= 0);
      if (!chosen.length) return done(intent, [], words.notWorn);
      const cur = page.currentLook();
      // the face that is out is the one the visitor sees: a reversed wrap turns black on its graphite face
      const before = chosen.map((p) => {
        const side = p.faceOut === "side2" ? "side2" : "side1";
        const faces = cur.look.pieces[lookIndex(p.uid)].faces || {};
        return { index: lookIndex(p.uid), side, colour: faces[side] && faces[side].colour };
      });
      const colourName = capital(colour === "signal" ? "signal red" : colour);
      const targets = wrapOnly ? words.theWrap : rows.some((p) => p.kind === "wrap-extension") ? words.everything : words.theLook;
      if (before.every((b) => b.colour === colour)) return done(intent, [], fill(words.sameColour, { targets: targets.replace(/ (is|are)$/, "").toLowerCase(), colourName: colourName.toLowerCase() }));
      const colourPatches = before.map((b) => ({ index: b.index, faces: { [b.side]: { colour } } }));
      const res = run(intent, { colourPatches, colourName });
      if (!res.ok) return refusal(intent, res);
      remember("colour", { mode: "edit", scope: "colour", design: { note: "Back as it was.", patches: before.map((b) => ({ index: b.index, faces: { [b.side]: { colour: b.colour } } })) } });
      return done(intent, res.steps, fill(intent.reply, { targets, colourName: colourName.toLowerCase() }));
    },
  };

  return {
    page,
    actions: tools,
    /** Answer one sentence typed in sample mode. */
    say(text) {
      const raw = String(text == null ? "" : text).trim();
      if (!raw || !DATA || !Array.isArray(DATA.intents)) return help();
      const t = raw.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
      const intent = DATA.intents.find((i) => (i.match || []).some((re) => new RegExp(re).test(t)));
      if (!intent || !handlers[intent.id]) return help();
      return handlers[intent.id](intent, t, raw);
    },
  };
}
