// pieces-panel.js — "Pieces in this look" (UX-PLAN §2.3, BUILD 2C step 5): one row per piece on
// the figure ("Long sleeves · Pearl face"; a one-faced piece shows no face), the pieces under
// "Can attach" in grouped rows (Tops, Sleeves, Skirt lengths, Shorts and legs: capsule.js
// SHELF_GROUPS) with each piece's chip and its one action (Attach; Swap when one of its kind is
// worn; folded under "Needs the crew top" when nothing it zips onto is worn), and for the selected
// piece only its own actions (Attach, Swap, Reverse, Remove:
// absent, not disabled) and any design edits the page offers for it (no capsule piece has one: its
// shape changes by zipping pieces on and off). Choosers list every candidate, a refused one with
// its reason. Footer: Undo · Save look · Compare. One aria-live status line says what each action
// did, in the page's words.
//
// The rows come from the page (page.piecesInLook() and page.availableRows(), BUILD C6) and every
// action goes through page.assemble({do, piece, with, name}) by uid, the agent's own rule path.
// A page without the assembly API (an older app.js) still gets a list: rows read from
// getState().outfit, Remove only (removeModule), no shelf, no Undo.
//
// The model (panelModel) is pure, so node tests read it without a DOM; PiecesPanel draws it and
// wires the clicks. Presentation only: it never moves the camera (the stage keeps its view on
// every assembly action) and never moves focus except to keep it on the control that had it.

import { SHELF_GROUPS, CAPSULE_PIECES } from "./capsule.js";
import { shownColour } from "./copy.js";

/** A piece row's words: "Long sleeves · Ink face" (the page's colour names); a one-faced piece is its name alone. */
export function rowText(row) {
  const name = String((row && row.name) || "");
  if (!row || row.reversible === false || !row.faceOutName) return name;
  return `${name} · ${shownColour(row.faceOutName)}`;
}

const up = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
const low = (s) => s ? s.charAt(0).toLowerCase() + s.slice(1) : "";

/**
 * How a piece is made, in a few short lines for the fold under a selected piece: how its cloth hangs
 * (the cloth model the stage draws with, js/cloth.js) and what its join's pattern has earned
 * (js/join-facts.js). The page says here what the agents are told: a measured pattern, a 3D concept,
 * seams that meet or do not, and that none of it has been sewn.
 */
export function madeLines(row) {
  const out = [];
  const c = row && row.cloth;
  if (c && c.hand) {
    // the capsule crepe as designed: its weight and class; any other cloth: how it hangs on this piece
    const hand = c.modelled ? c.hand : c.hand.split(":")[0];
    const suits = c.fabric && c.suits && c.suits.why ? ` ${up(c.suits.why)}.` : "";
    out.push(`Cloth: ${low(c.name)}, ${hand}.${suits}`);
  }
  let earned = false;
  for (const j of (row && row.construction) || []) {
    if (j.claim === "simulated") { out.push("Join: a 3D concept, shown joined in the preview only."); continue; }
    earned = true;
    const where = j.at === "armhole" ? `zips at the armhole, ${j.zipLengthCm} cm`
      : `${j.zipLengthCm} cm zip from the ${j.start}${j.lapCm ? `, under a ${j.lapCm} cm lip` : ""}`;
    out.push(`Join: ${j.claimWords}, ${where}.`);
  }
  const p = row && row.pairing;
  if (p && p.ok === false && p.says) out.push(String(p.says).split(". ")[0].replace(/\.$/, "") + ".");
  else if (p && p.seamsMeet === true) out.push("Its seams meet the base’s.");
  else if (p && p.seamsMeet === false) out.push(`It zips on, but its seams sit ${p.seamGapCm < 0 ? -p.seamGapCm : p.seamGapCm} cm off the base’s.`);
  if (earned) out.push("Measured on the pattern, not sewn: a maker’s toile does that.");
  return out;
}

/** A shelf row's words: its name ("Midi length"); the list's heading, "Can attach", says where it is. */
export function shelfText(row) {
  return String((row && row.name) || "");
}

const ACTION_LABELS = Object.freeze({ attach: "Attach", swap: "Swap", reverse: "Reverse", remove: "Remove" });

/** The shelf's rows, in order (capsule.js SHELF_GROUPS): Tops, Sleeves, Skirt lengths, Shorts and legs. */
export const SHELF_ROWS = SHELF_GROUPS;
const rowOfKind = (kind) => (SHELF_ROWS.find((g) => g.kinds.includes(kind)) || SHELF_ROWS[0]).id;
export const LABELS = Object.freeze({
  heading: "Pieces in this look",
  made: "Cloth and join",
  shelf: "Can attach",
  wear: "Change how it's worn",
  design: "Change the design",
  undo: "Undo",
  save: "Save look",
  compare: "Compare",
  compatible: "Sleeves, lengths and legs",
  empty: "No pieces yet. Describe a look or try a sample brief.",
  choose: { attach: "Attach which piece?", swap: "Swap in which piece?" },
  none: "No piece is selected.",
});

/** The rows a page without the assembly API stands for (Remove only). */
export function fallbackRows(st) {
  const mods = (st && st.outfit && st.outfit.modules) || [];
  const worn = (st && st.outfit && st.outfit.shownIn3D) || [];
  // without the page's own uids, a piece is named by what it is (its kind and options, then its
  // place among identical pieces), so a picked piece stays picked when a row above it goes
  const seen = new Map();
  const uidOf = (m) => {
    const sig = `${m.kind}|${JSON.stringify(m.options || {})}`;
    const n = (seen.get(sig) || 0) + 1;
    seen.set(sig, n);
    return n > 1 ? `${m.kind}-${n}` : m.kind;
  };
  return mods.map((m, i) => ({
    uid: m.uid || uidOf(m),
    index: i,
    name: m.name,
    kind: m.kind,
    faceOut: "side1",
    faceOutName: "",
    reversible: false,
    joins: [],
    canAttachHere: [],
    canSwapWith: [],
    actions: ["remove"],
    edits: [],
    rendering: "full",
    shownIn3D: worn.includes(i),
  }));
}

/** The assembly rows of a state: {pieces, available, canUndo, saved, fallback}. */
export function assemblyOf(st) {
  if (st && st.assembly && Array.isArray(st.assembly.pieces)) {
    const a = st.assembly;
    return { pieces: a.pieces, available: a.available || [], canUndo: !!a.canUndo, saved: a.saved || [], fallback: false };
  }
  return { pieces: fallbackRows(st), available: [], canUndo: false, saved: [], fallback: true };
}

/**
 * The panel as data. sel: {where: "look"|"shelf", uid} or null; chooser: "attach" | "swap" | null;
 * compareCount: how many Compare states exist. Returns
 * {empty, rows:[{uid, index, text, selected, notWorn, simplified, detail, hardware, actions, edits,
 *  chooser:{verb, title, options:[{uid, text, ok, reason}]}|null}], shelf:[{uid, text, chip, selected,
 *  ok, reason, action: "attach"|"swap"|null, swapWith, swapName, needs}], groups:[{id, label,
 *  items:[shelf row], folded:[shelf row], needs}], foot:{undo, save, compare}}. A waiting piece
 *  offers Attach when it can go on, Swap when one of its kind is worn (a second sleeve pair,
 *  length, pair of legs, top or lower), and is folded under its row's "Needs …" when nothing it
 *  zips onto is worn.
 */
export function panelModel(asm, { sel = null, chooser = null, compareCount = 0 } = {}) {
  const pieces = asm.pieces || [];
  const avail = asm.available || [];
  const selRow = sel && sel.where === "look" ? pieces.find((p) => p.uid === sel.uid) : null;
  const selShelf = sel && sel.where === "shelf" ? avail.find((p) => p.uid === sel.uid) : null;
  const rows = pieces.map((p) => {
    const selected = !!selRow && selRow.uid === p.uid;
    const actions = selected ? (p.actions || []).filter((a) => ACTION_LABELS[a]).map((a) => ({ id: a, label: ACTION_LABELS[a] })) : [];
    let ch = null;
    if (selected && (chooser === "attach" || chooser === "swap") && actions.some((a) => a.id === chooser)) {
      const list = chooser === "attach" ? p.canAttachHere || [] : p.canSwapWith || [];
      ch = { verb: chooser, title: LABELS.choose[chooser], options: list.map((c) => ({ uid: c.uid, text: c.name, ok: c.ok !== false, reason: c.ok === false ? c.reason || "" : "" })) };
    }
    return {
      uid: p.uid,
      index: p.index,
      text: rowText(p),
      name: p.name,
      face: p.reversible === false ? "" : shownColour(p.faceOutName || ""),
      selected,
      notWorn: p.shownIn3D === false,
      simplified: p.rendering === "simplified" || p.rendering === "concept",
      detail: selected ? p.detail || "" : "",
      hardware: selected ? p.hardware || [] : [],
      made: selected ? madeLines(p) : [],
      actions,
      edits: selected ? (p.edits || []).map((e) => ({ id: e.id, label: e.label, group: e.group || "design", value: e.value, options: (e.options || []).map((o) => ({ value: o.value, label: o.label, on: o.value === e.value })) })) : [],
      chooser: ch,
    };
  });
  const shelf = avail.map((q) => {
    const ok = q.ok !== false;
    const swap = !ok && q.swap && q.swap.ok !== false && q.swap.uid ? q.swap : null;
    const folded = !ok && !swap && ["slot", "place", "missing-join"].includes(q.code);
    const group = q.group || rowOfKind(q.kind);
    return {
      uid: q.uid,
      text: shelfText(q),
      name: q.name,
      chip: q.chip || "",
      group,
      selected: !!selShelf && selShelf.uid === q.uid,
      ok,
      reason: ok ? "" : q.reason || "",
      action: ok ? "attach" : swap ? "swap" : null,
      swapWith: swap ? swap.uid : null,
      swapName: swap ? swap.name || "" : "",
      folded,
      needs: folded ? q.needs || (SHELF_ROWS.find((g) => g.id === group) || {}).needs || "" : "",
    };
  });
  // each row keeps one fixed order (the capsule's: long, elbow, bell; knee, midi; ...), however the
  // pieces came off, so a piece never jumps to the end of its row after a remove
  const rank = (q) => { const i = CAPSULE_PIECES.findIndex((p) => p.uid === q.uid); return i < 0 ? CAPSULE_PIECES.length : i; };
  const groups = SHELF_ROWS.map((g) => {
    const mine = shelf.filter((q) => q.group === g.id).map((q, i) => [q, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([q]) => q);
    const folded = mine.filter((q) => q.folded);
    return { id: g.id, label: g.label, items: mine.filter((q) => !q.folded), folded, needs: folded.length ? folded[0].needs || g.needs : "" };
  }).filter((g) => g.items.length || g.folded.length);
  return {
    empty: !pieces.length,
    rows,
    shelf,
    groups,
    foot: { undo: !!asm.canUndo, save: !asm.fallback && pieces.length > 0, compare: compareCount >= 2 },
  };
}

/** The input page.assemble takes for a panel action, or null. */
export function assembleInput(verb, uid, withUid) {
  if (verb === "attach") return { do: "attach", piece: uid };
  if (verb === "swap") return { do: "swap", piece: uid, with: withUid };
  if (verb === "reverse") return { do: "reverse", piece: uid };
  if (verb === "remove") return { do: "remove", piece: uid };
  if (verb === "undo") return { do: "undo" };
  if (verb === "save") return { do: "save" };
  return null;
}

// ---------------------------------------------------------------------------
// the DOM (browser only)
// ---------------------------------------------------------------------------
function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

/** How long a selected capsule piece stays lifted on the figure (ms): a cue, not a state. */
export const HIGHLIGHT_CUE_MS = 600;

/** The brief, with its box opened: a field in a closed box takes no focus. */
function briefField() {
  const field = document.getElementById("brief");
  const box = field?.closest("details");
  if (box) box.open = true;
  return field;
}

export class PiecesPanel {
  /**
   * opts.rebuild(container, key, build): view.js's focus-keeping rebuild; opts.ctl(): the stage
   * controller or null; opts.onResult(verb, result): after each action (Compare snapshots, the
   * matte finish); opts.compare: {count(), open()} from view.js.
   */
  constructor(page, { rebuild, ctl, onResult, compare } = {}) {
    this.page = page;
    this.rebuild = rebuild || ((c, k, b) => { c.replaceChildren(...[].concat(b()).filter(Boolean)); return true; });
    this.ctl = ctl || (() => page.previewController || null);
    this.onResult = onResult || (() => {});
    this.compare = compare || { count: () => 0, open: () => {} };
    this.sel = null;
    this.chooser = null;
    this.psSeen = null; // the page's selected position as last seen
    this.lastHighlight = undefined;
  }

  bind() {
    this.list = document.getElementById("outfit-list");
    this.shelfBox = document.getElementById("pieces-shelf");
    this.foot = document.getElementById("pieces-foot");
    this.msg = document.getElementById("outfit-msg");
    const onClick = (e) => this.onClick(e);
    for (const n of [this.list, this.shelfBox, this.foot]) if (n) n.addEventListener("click", onClick);
  }

  /** Say one line in the status (the page's own words). */
  say(text, kind = "") {
    if (!this.msg) return;
    this.msg.textContent = text || "";
    this.msg.className = `form-msg pieces-msg${kind ? ` ${kind}` : ""}`;
    // the line belongs to the outfit it was said about: another change (a saved look opened, the
    // assistant's change) clears it (render)
    this.saidFor = text ? this.outfitSig() : null;
  }

  /** The pieces on the figure and the face each shows, as one string. */
  outfitSig() {
    const mods = Array.isArray(this.page.modules) ? this.page.modules : [];
    return JSON.stringify(mods.map((m) => [m.uid, m.faceOut || "side1"]));
  }

  /** Select a piece on the figure by uid (a pick on the stage); null clears. */
  selectUid(uid, { toggle = false } = {}) {
    const asm = assemblyOf(this.page.getState());
    if (uid == null) { this.select(null); return; }
    const row = asm.pieces.find((p) => p.uid === uid);
    if (!row) return;
    if (toggle && this.sel && this.sel.where === "look" && this.sel.uid === uid) this.select(null);
    else this.select({ where: "look", uid });
  }

  select(sel) {
    this.sel = sel;
    this.chooser = null;
    const asm = assemblyOf(this.page.getState());
    const row = sel && sel.where === "look" ? asm.pieces.find((p) => p.uid === sel.uid) : null;
    // the page's selection follows (Edit this look and the assistant read it)
    const cur = this.page.selection;
    if (row && !(cur && cur.pieceIndex === row.index)) this.page.select({ pieceIndex: row.index });
    else if (!row && cur && Number.isInteger(cur.pieceIndex)) this.page.select(null);
    this.render(this.page.getState(), { force: true });
  }

  /** Run one assembly action through the page; the status line says what happened. */
  run(verb, uid, withUid) {
    const page = this.page;
    let r;
    if (typeof page.assemble === "function") {
      const input = assembleInput(verb, uid, withUid);
      if (!input) return null;
      r = page.assemble(input);
    } else if (verb === "remove") {
      const st = page.getState();
      const row = fallbackRows(st).find((p) => p.uid === uid);
      const name = row ? row.name : "";
      r = row ? page.removeModule(row.index) : { ok: false, reason: "That piece is not in this look." };
      if (r.ok) r = { ...r, message: `Removed: ${name.toLowerCase()}.${page.modules.length ? "" : " No pieces yet. Describe a look or try a sample brief."}` };
    } else return null;
    if (r && r.ok) {
      const asm = assemblyOf(page.getState());
      // the last piece off: say what to do next, whichever way the piece was removed
      const EMPTY = "No pieces yet. Describe a look or try a sample brief.";
      // a reverse names the face it turned to: in the page's colour names ("Ink face out.")
      const msg = verb === "reverse" ? shownColour(r.message || "") : r.message || "";
      this.say(verb === "remove" && !asm.pieces.length && !msg.includes(EMPTY) ? `${msg} ${EMPTY}`.trim() : msg, "ok");
      // a removed or swapped-out piece is no longer selectable; an attached one becomes the selection
      if (verb === "attach" && asm.pieces.some((p) => p.uid === uid)) this.sel = { where: "look", uid };
      else if (verb === "swap" && asm.pieces.some((p) => p.uid === withUid)) this.sel = { where: "look", uid: withUid };
      else if (this.sel && !asm.pieces.some((p) => p.uid === this.sel.uid) && !asm.available.some((p) => p.uid === this.sel.uid)) this.sel = null;
      this.chooser = null;
      const row = this.sel && this.sel.where === "look" ? asm.pieces.find((p) => p.uid === this.sel.uid) : null;
      if (row) page.select({ pieceIndex: row.index });
    } else if (r) {
      this.say(r.reason || "That didn't work.", "bad");
    }
    this.render(page.getState(), { force: true });
    this.onResult(verb, r || { ok: false });
    return r;
  }

  onClick(e) {
    const t = e.target;
    const pick = t.closest("[data-pick]");
    if (pick) {
      const uid = pick.dataset.uid;
      this.selectUid(uid, { toggle: true });
      return;
    }
    const shelf = t.closest("[data-shelf]");
    if (shelf) {
      const uid = shelf.dataset.shelf;
      this.select(this.sel && this.sel.where === "shelf" && this.sel.uid === uid ? null : { where: "shelf", uid });
      return;
    }
    const attachShelf = t.closest("[data-attach]");
    if (attachShelf) { this.run("attach", attachShelf.dataset.attach); this.focusAfter(attachShelf.dataset.attach); return; }
    const swapShelf = t.closest("[data-swap]");
    if (swapShelf) {
      const r = this.run("swap", swapShelf.dataset.with, swapShelf.dataset.swap);
      if (r && r.ok) this.focusAfter(swapShelf.dataset.swap);
      return;
    }
    const act = t.closest("[data-act]");
    if (act) {
      const verb = act.dataset.act;
      const uid = act.dataset.uid;
      if (verb === "attach" || verb === "swap") {
        this.chooser = this.chooser === verb ? null : verb;
        this.render(this.page.getState(), { force: true });
        const first = this.list.querySelector(".pc-choose button:not([disabled])");
        if (first && this.chooser) first.focus();
        return;
      }
      this.run(verb, uid);
      this.focusAfter(uid);
      return;
    }
    const rm = t.closest("[data-remove]");
    if (rm) {
      const index = Number(rm.dataset.remove);
      const r = this.run("remove", rm.dataset.uid);
      if (r && r.ok) {
        const picks = [...this.list.querySelectorAll("[data-pick]")];
        const next = picks[Math.min(index, picks.length - 1)] || briefField();
        if (next) next.focus({ preventScroll: true });
      }
      return;
    }
    const choose = t.closest("[data-choose]");
    if (choose) {
      const verb = choose.dataset.verb;
      const base = choose.dataset.base;
      const r = verb === "swap" ? this.run("swap", base, choose.dataset.choose) : this.run("attach", choose.dataset.choose);
      if (r && r.ok) this.focusAfter(verb === "swap" ? choose.dataset.choose : choose.dataset.choose);
      return;
    }
    const edit = t.closest("[data-edit-id]");
    if (edit) {
      if (edit.getAttribute("aria-pressed") === "true") return;
      const fn = this.page.editPiece;
      if (typeof fn !== "function") return;
      const r = fn.call(this.page, edit.dataset.uid, edit.dataset.editId, edit.dataset.value);
      if (r && r.ok) {
        // a design edit makes a new version of the look: the piece keeps its uid, so it stays selected
        const asm = assemblyOf(this.page.getState());
        const same = asm.pieces.find((p) => p.uid === edit.dataset.uid) || null;
        if (same) this.sel = { where: "look", uid: same.uid };
        this.say(r.message || "", "ok");
      } else if (r) this.say(r.reason || "", "bad");
      this.render(this.page.getState(), { force: true });
      this.onResult("edit", r || { ok: false });
      const again = this.list.querySelector(`[data-edit-id="${CSS.escape(edit.dataset.editId)}"][data-value="${CSS.escape(edit.dataset.value)}"]`);
      if (again) again.focus({ preventScroll: true });
      return;
    }
    const foot = t.closest("[data-foot]");
    if (foot) {
      const what = foot.dataset.foot;
      if (what === "compare") { this.compare.open(); return; }
      this.run(what);
      const again = this.foot.querySelector(`[data-foot="${what}"]`) || this.list.querySelector("[data-pick]");
      if (again) again.focus({ preventScroll: true });
    }
  }

  /** After an action, focus stays on the piece it was about (or the list), never lost to the page. */
  focusAfter(uid) {
    const at = document.activeElement;
    if (at && at !== document.body && document.contains(at)) return;
    const target = (uid && (this.list.querySelector(`[data-pick][data-uid="${CSS.escape(uid)}"]`) || this.shelfBox.querySelector(`[data-shelf="${CSS.escape(uid)}"]`)))
      || this.list.querySelector("[data-pick]") || this.shelfBox.querySelector("[data-shelf]") || briefField();
    if (target) target.focus({ preventScroll: true });
  }

  render(st, { force = false } = {}) {
    if (!this.list) return;
    if (this.saidFor && this.saidFor !== this.outfitSig()) this.say("");
    const asm = assemblyOf(st);
    // a selection whose piece went (the assistant removed it, a new look) is dropped
    if (this.sel) {
      const live = this.sel.where === "look" ? asm.pieces.some((p) => p.uid === this.sel.uid) : asm.available.some((p) => p.uid === this.sel.uid);
      if (!live) { this.sel = null; this.chooser = null; }
    }
    // the page's selection (a pick from the look card or the assistant) selects the row
    const ps = st.selection;
    const psIndex = ps && Number.isInteger(ps.pieceIndex) ? ps.pieceIndex : null;
    const pageMoved = psIndex !== this.psSeen;
    this.psSeen = psIndex;
    const mine = this.sel && this.sel.where === "look" ? asm.pieces.find((p) => p.uid === this.sel.uid) : null;
    if (mine && !pageMoved && psIndex !== null) {
      // the page keeps a selection by position: a row above the picked piece went, so the piece
      // stays picked and the page's position follows it
      if (mine.index !== psIndex) {
        this.psSeen = mine.index;
        queueMicrotask(() => { try { this.page.select({ pieceIndex: mine.index }); } catch { /* the outfit changed again */ } });
      }
    } else if (ps && Number.isInteger(ps.pieceIndex) && !(this.sel && this.sel.where === "shelf")) {
      const row = asm.pieces.find((p) => p.index === ps.pieceIndex);
      if (row && !(this.sel && this.sel.uid === row.uid)) { this.sel = { where: "look", uid: row.uid }; this.chooser = null; }
    } else if (!ps && this.sel && this.sel.where === "look") { this.sel = null; this.chooser = null; }
    const model = panelModel(asm, { sel: this.sel, chooser: this.chooser, compareCount: this.compare.count() });
    const key = JSON.stringify(model);
    void force;
    this.rebuild(this.list, `pc:${key}`, () => this.buildRows(model));
    this.rebuild(this.shelfBox, `sh:${JSON.stringify(model.groups)}`, () => this.buildShelf(model));
    this.rebuild(this.foot, `ft:${JSON.stringify(model.foot)}`, () => this.buildFoot(model));
    this.applyHighlight();
  }

  /**
   * The selected piece is lifted on the figure and its joins drawn; the camera stays. A capsule piece
   * already shows its joins as tonal zip tapes, so selecting it draws no extra join cord (a dark cord
   * read as a black ring on Pearl and floated off the cloth), and its lift is a short cue that fades
   * after 0.6 s (a lift kept on read an Ink piece as grey beside the piece it zips onto).
   */
  applyHighlight() {
    const ctl = this.ctl();
    if (!ctl) return;
    const uid = this.sel && this.sel.where === "look" ? this.sel.uid : null;
    const key = String(uid);
    if (key === this.lastHighlight) return;
    this.lastHighlight = key;
    clearTimeout(this.highlightTimer);
    const mods = Array.isArray(this.page.modules) ? this.page.modules : [];
    const m = uid == null ? null : mods.find((x) => x.uid === uid);
    const capsule = !!(m && m.origin === "capsule");
    if (typeof ctl.highlight === "function") ctl.highlight(uid);
    if (typeof ctl.showJoins === "function") ctl.showJoins(capsule ? null : uid);
    if (capsule && typeof ctl.highlight === "function" && typeof setTimeout === "function") {
      this.highlightTimer = setTimeout(() => { if (this.lastHighlight === key) ctl.highlight(null); }, HIGHLIGHT_CUE_MS);
    }
  }

  /** The stage was rebuilt (a new controller, new garments): draw the selection again. */
  restage() { this.lastHighlight = undefined; }

  buildRows(model) {
    if (model.empty) return el("li", { class: "empty" }, LABELS.empty);
    return model.rows.map((r) => {
      const toolsId = `module-edit-${r.index}`;
      const pick = el("button", {
        type: "button", class: "pc-pick module-name",
        dataset: { pick: String(r.index), edit: String(r.index), uid: r.uid, fk: `pick-${r.uid}`, uxToggle: "" },
        "aria-pressed": String(r.selected), "aria-expanded": String(r.selected), "aria-controls": toolsId,
      },
      el("span", { class: "pc-name", text: r.name }),
      r.face ? el("span", { class: "pc-face" }, el("span", { class: "pc-sep", "aria-hidden": "true", text: " · " }), r.face) : null,
      r.notWorn ? el("span", { class: "pc-tag", text: "not worn" }) : null);
      const tools = el("div", { class: "pc-tools module-edit", id: toolsId, hidden: !r.selected });
      if (r.selected) {
        if (r.detail) tools.append(el("p", { class: "pc-detail", text: r.detail }));
        if (r.hardware.length) tools.append(el("ul", { class: "pc-hardware", "aria-label": "Hardware" }, r.hardware.map((h) => el("li", {}, el("b", { text: h.name }), h.detail ? ` ${h.detail}` : ""))));
        if (r.made && r.made.length) {
          // closed until asked for, and it stays as the visitor left it while the look changes
          const made = el("details", { class: "pc-made", dataset: { fk: `made-${r.uid}` } }, el("summary", { text: LABELS.made }), r.made.map((t) => el("p", { text: t })));
          made.open = !!this.madeOpen;
          made.addEventListener("toggle", () => { this.madeOpen = made.open; });
          tools.append(made);
        }
        if (r.actions.length) {
          tools.append(el("div", { class: "pc-actions", role: "group", "aria-label": `${LABELS.wear}: ${r.name}` },
            r.actions.map((a) => (a.id === "remove"
              ? el("button", { type: "button", class: "btn ghost small", dataset: { remove: String(r.index), uid: r.uid, fk: `rm-${r.index}` }, "aria-label": `Remove ${r.name}`, text: a.label })
              : el("button", { type: "button", class: "btn ghost small", dataset: { act: a.id, uid: r.uid, fk: `${a.id}-${r.uid}` }, ...(a.id === "attach" || a.id === "swap" ? { "aria-expanded": String(!!r.chooser && r.chooser.verb === a.id) } : {}), text: a.label })))));
        }
        if (r.chooser) {
          tools.append(el("div", { class: "pc-choose", role: "group", "aria-label": r.chooser.title },
            el("p", { class: "pc-choose-h", text: r.chooser.title }),
            el("ul", {}, r.chooser.options.map((o) => el("li", {},
              el("button", { type: "button", class: "btn ghost small", dataset: { choose: o.uid, verb: r.chooser.verb, base: r.uid, fk: `ch-${o.uid}` }, disabled: !o.ok, "aria-describedby": o.ok ? null : `why-${o.uid}`, text: o.text }),
              o.ok ? null : el("span", { class: "pc-why", id: `why-${o.uid}`, text: o.reason }))))));
        }
        const design = r.edits.filter((x) => x.group === "design");
        const wear = r.edits.filter((x) => x.group !== "design");
        for (const [group, edits] of [[LABELS.wear, wear], [LABELS.design, design]]) {
          if (!edits.length) continue;
          tools.append(el("div", { class: "pc-group", role: "group", "aria-label": `${group}: ${r.name}` },
            el("p", { class: "pc-group-h", text: group }),
            edits.map((x) => el("div", { class: "pc-seg", role: "group", "aria-label": x.label },
              el("span", { class: "pc-seg-label", text: `${x.label}:` }),
              x.options.map((o) => el("button", { type: "button", class: "tool-btn", dataset: { editId: x.id, value: o.value, uid: r.uid, fk: `ed-${x.id}-${o.value}` }, "aria-pressed": String(o.on), text: o.label }))))));
        }
        tools.append(el("p", { class: "pc-more" }, el("a", { href: "#compatible", text: LABELS.compatible })));
      }
      return el("li", { class: `pc-row${r.selected ? " is-selected" : ""}${r.notWorn ? " not-worn" : ""}`, dataset: { index: String(r.index), uid: r.uid, uxEdit: "" } }, pick, tools);
    });
  }

  buildShelf(model) {
    if (!model.shelf.length) return null;
    const row = (q) => el("li", { class: `shelf-row${q.selected ? " is-selected" : ""}${q.action ? "" : " no-action"}` },
      el("button", { type: "button", class: "shelf-pick", dataset: { shelf: q.uid, fk: `shelf-${q.uid}` }, "aria-pressed": String(q.selected), "aria-describedby": !q.action && q.reason && q.selected ? `shelf-why-${q.uid}` : null },
        el("span", { class: "pc-name", text: q.name }),
        q.chip ? el("span", { class: "shelf-chip", text: q.chip }) : null),
      q.action === "attach" ? el("button", { type: "button", class: "btn primary small shelf-act", dataset: { attach: q.uid, fk: `attach-${q.uid}` }, "aria-label": `Attach ${q.name}`, text: "Attach" })
        : q.action === "swap" ? el("button", { type: "button", class: "btn ghost small shelf-act", dataset: { swap: q.uid, with: q.swapWith, fk: `swap-${q.uid}` }, "aria-label": `Swap ${q.swapName ? `the ${q.swapName.toLowerCase()}` : "it"} for the ${q.name.toLowerCase()}`, text: "Swap" })
          : null,
      !q.action && q.reason && q.selected ? el("p", { class: "pc-why", id: `shelf-why-${q.uid}`, text: q.reason }) : null);
    return [
      el("h4", { class: "pc-shelf-h", id: "pieces-shelf-h", text: LABELS.shelf }),
      ...model.groups.map((g) => el("section", { class: "shelf-group", dataset: { group: g.id }, "aria-labelledby": `shelf-g-${g.id}` },
        el("h5", { class: "shelf-group-h", id: `shelf-g-${g.id}`, text: g.label }),
        g.items.length ? el("ul", { class: "shelf-list", "aria-labelledby": `shelf-g-${g.id}` }, g.items.map(row)) : null,
        g.folded.length ? el("details", { class: "shelf-fold", dataset: { fk: `fold-${g.id}` } },
          el("summary", {}, el("span", { text: g.needs }), el("span", { class: "shelf-fold-n", text: ` · ${g.folded.length}` })),
          el("ul", { class: "shelf-list" }, g.folded.map(row))) : null)),
    ];
  }

  buildFoot(model) {
    const f = model.foot;
    return [
      f.undo ? el("button", { type: "button", class: "linklike", dataset: { foot: "undo", fk: "f-undo" }, text: LABELS.undo }) : null,
      f.save ? el("button", { type: "button", class: "linklike", dataset: { foot: "save", fk: "f-save" }, text: LABELS.save }) : null,
      f.compare ? el("button", { type: "button", class: "linklike", dataset: { foot: "compare", fk: "f-compare" }, text: LABELS.compare }) : null,
    ].filter(Boolean);
  }
}
