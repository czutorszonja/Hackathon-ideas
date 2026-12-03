// The look card (final plan section 8): what is on the figure, visual first. Name, how it was
// made (New, Edit and its scope, an option, a ready-made look), three snapshots that turn the
// stage, the designer's note, the Fashionpedia terms, what was borrowed from which photo, the
// pieces to pick for an edit, the pattern status, Outline, the next actions, "How it was
// designed" (the brief, beside the references on a wide screen) and the history of looks.
// A compact copy sits above the assistant's chat, so the result is next to the conversation.
// Without WebGL there are no snapshots: the note describes the look.
// Presentation only: it reads App.page and calls its operations. Browser only (view.js starts it).
import { el, prefillChat, prefillFor, reducedMotion } from "./design-dock.js";
import { DESIGN_CREDITS } from "./app.js";
import { MODULES } from "./garments/index.js";

const BRIEF_FIELDS = [["concept", "Concept"], ["silhouette", "Silhouette"], ["front", "Front"], ["back", "Back"], ["construction", "Construction"], ["fabric", "Fabric behaviour"], ["not", "Not"]];
const VIEWS = [["front", "Front", 0], ["side", "Side", 90], ["back", "Back", 180]];
const NOT_MOUNTED = "The assistant is not connected yet. Choose an AI provider in its Settings (Ask the SZUGAR studio, below), then tell it what to design.";

/** "New", "Edit · colour", "Option 2", "Ready-made". */
export function modeWords(look) {
  if (!look) return [];
  if (look.mode === "preset") return ["Ready-made"];
  if (look.option) return [`Option ${look.option}`, "developed"];
  if (look.mode === "edit") return ["Edit", look.scope && look.scope !== "new" ? look.scope : null].filter(Boolean);
  return ["New"];
}

/** A borrowed feature as the card shows it: {n (photo number or null), text, label}. */
export function borrowedChip(b) {
  const m = /\d/.exec(String(b.from || ""));
  const n = m ? Number(m[0]) : null;
  const into = b.into ? ` → ${b.into}` : "";
  const label = `${n ? `From photo ${n}` : "From your words"}: ${b.take || "a feature"}${b.into ? `, into the ${b.into}` : ""}`;
  return { n, text: `${b.take || "a feature"}${into}`, label };
}

/** {done, of} from "Pattern: 3 of 4 pieces drafted…", or null. */
export function patternCount(text) {
  const m = /(\d+) of (\d+)/.exec(String(text || ""));
  return m ? { done: Number(m[1]), of: Number(m[2]) } : null;
}

export class LookCard {
  /**
   * opts.rebuild(container, key, build) keeps focus across rebuilds (view.js); opts.stageKey() is a
   * string that changes whenever the garments on the stage do (their snapshots are taken again).
   */
  constructor(page, { rebuild, stageKey, onSay } = {}) {
    this.page = page;
    this.rebuild = rebuild;
    this.stageKey = stageKey || (() => "");
    this.onSay = onSay || (() => {});
    this.shots = new Map(); // stage key -> {front, side, back} data URLs
    this.thumbs = new Map(); // look id -> its front snapshot
    this.timer = 0;
    this.briefOpen = null; // the visitor's own choice, once they toggle it
  }

  bind() {
    this.card = document.getElementById("look-card");
    this.mini = document.getElementById("look-mini");
    this.card.addEventListener("click", (e) => this.onClick(e));
    this.mini.addEventListener("click", (e) => this.onClick(e));
    this.card.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.lc-brief")) this.briefOpen = e.target.open; }, true);
  }

  ctl() { return this.page.previewController; }
  webgl() { const c = this.ctl(); return !c || c.isWebGLAvailable !== false; }

  onClick(e) {
    const t = e.target;
    const view = t.closest("[data-turn]");
    if (view) {
      const ctl = this.ctl();
      if (ctl && ctl.setView) ctl.setView(view.dataset.turn);
      for (const b of document.querySelectorAll("#preview-form [data-view]")) b.setAttribute("aria-pressed", String(b.dataset.view === view.dataset.turn));
      return;
    }
    const intent = t.closest("[data-card-intent]");
    if (intent) {
      const r = this.page.setDesignIntent(intent.dataset.cardIntent);
      if (r.ok && !prefillChat(prefillFor(intent.dataset.cardIntent, this.page.getState()))) this.onSay(NOT_MOUNTED);
      return;
    }
    if (t.closest("[data-outline]")) { this.page.setPreview({ outline: !this.page.preview.outline }); return; }
    if (t.closest("[data-lookbook]")) {
      const r = this.page.setPreview({ lookbook: true });
      if (!r.ok) this.onSay(r.reason);
      return;
    }
    const look = t.closest("[data-look]");
    if (look) {
      const r = this.page.select({ lookId: look.dataset.look });
      if (!r.ok) this.onSay(r.reason);
      return;
    }
    const piece = t.closest("[data-pick-piece]");
    if (piece) {
      const i = Number(piece.dataset.pickPiece);
      const sel = this.page.selection;
      this.page.select(sel && sel.pieceIndex === i ? null : { pieceIndex: i });
      return;
    }
    const ref = t.closest("[data-ref]");
    if (ref) {
      const slot = document.getElementById(`ref-slot-${ref.dataset.ref}`);
      if (!slot) return;
      if (window.UX) window.UX.reveal(slot, { block: "center" }); else slot.scrollIntoView({ block: "center" });
      slot.classList.remove("is-flash");
      void slot.offsetWidth;
      slot.classList.add("is-flash");
      setTimeout(() => slot.classList.remove("is-flash"), 1600);
    }
  }

  /** Make the card glow briefly (a new design); still under reduced motion. */
  pulse() {
    if (reducedMotion()) return;
    for (const n of [this.card, this.mini]) {
      if (!n) continue;
      n.classList.remove("is-pulse");
      void n.offsetWidth;
      n.classList.add("is-pulse");
    }
    clearTimeout(this.pulseTimer);
    this.pulseTimer = setTimeout(() => { for (const n of [this.card, this.mini]) if (n) n.classList.remove("is-pulse"); }, 1300);
  }

  /** Snapshots of the garments on the stage (front, side, back), taken shortly after they change. */
  wantShots(lookId) {
    const ctl = this.ctl();
    if (!ctl || ctl.isWebGLAvailable === false || typeof ctl.snapshot !== "function") return null;
    const key = this.stageKey();
    if (!key) return null;
    if (this.shots.has(key)) {
      const s = this.shots.get(key);
      if (lookId && s && s.front) this.thumbs.set(lookId, s.front);
      return s;
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (this.stageKey() !== key) return; // changed again: a later render asks
      let urls = null;
      try { urls = ctl.snapshot({ yaws: [0, 90, 180], w: 180, h: 270, type: "image/webp" }); } catch (err) { console.error(err); }
      if (!Array.isArray(urls) || !urls[0]) { this.shots.set(key, null); return; }
      this.shots.set(key, { front: urls[0], side: urls[1], back: urls[2] });
      if (this.shots.size > 24) this.shots.delete(this.shots.keys().next().value);
      this.render(this.page.getState());
    }, 350);
    return null;
  }

  render(st) {
    if (!this.card) return;
    const cur = this.page.currentLook();
    const look = cur ? cur.look : null;
    const designed = !!(st.look && look && look.id);
    const webgl = this.webgl();
    const worn = st.outfit.shownIn3D.length > 0;
    const shots = worn ? this.wantShots(designed ? look.id : null) : null;
    const history = this.page.looks.map((l) => ({ id: l.id, name: l.name, thumb: this.thumbs.has(l.id) }));
    const sel = st.selection;
    // the pieces by kind ("Bodice", "Sleeves"), numbered when a kind appears twice
    const pieces = cur ? cur.outfitIndex.map((i) => {
      const m = st.outfit.modules[i];
      return { i, kind: m ? m.kind : "", name: m ? (MODULES[m.kind] ? MODULES[m.kind].label : m.name) : "", full: m ? m.name : "" };
    }) : [];
    for (const p of pieces) if (pieces.filter((q) => q.name === p.name).length > 1) p.name = `${p.name} ${pieces.filter((q) => q.kind === p.kind).indexOf(p) + 1}`;
    const key = JSON.stringify([designed && look.id, look && [look.name, look.note, look.terms, look.borrowed, look.brief, look.mode, look.scope, look.option],
      st.look && st.look.pattern, !!shots, webgl, worn, st.preview.outline, history, sel && sel.pieceIndex, pieces, st.outfit.empty]);
    const build = () => this.build(st, look, designed, shots, webgl, worn, pieces, history);
    if (this.rebuild) this.rebuild(this.card, key, build); else this.card.replaceChildren(...build());
    this.renderMini(st, look, designed, shots);
  }

  build(st, look, designed, shots, webgl, worn, pieces, history) {
    if (st.outfit.empty || !look) {
      return [
        el("h3", { class: "lc-name", id: "look-card-h", text: "Nothing on the figure" }),
        el("p", { class: "lc-note", text: "Ask the assistant to design a garment, or choose one of the looks under Build your outfit." }),
        this.actions(false, webgl, false),
        this.historyStrip(history, null),
      ];
    }
    const chips = modeWords(designed ? look : null);
    const sel = st.selection;
    const out = [
      el("header", { class: "lc-head" },
        el("p", { class: "lc-kicker", text: designed ? "On the figure" : "On the figure: Standard pieces" }),
        el("h3", { class: "lc-name", id: "look-card-h", text: designed ? look.name : "This outfit" }),
        chips.length ? el("p", { class: "lc-chips" }, chips.map((c) => el("span", { class: "lc-chip", text: c }))) : null),
    ];
    if (webgl && worn) {
      out.push(el("div", { class: `lc-shots${shots ? "" : " is-loading"}`, role: "group", "aria-label": "Turn the figure to a view" },
        VIEWS.map(([id, label]) => el("button", { type: "button", class: "lc-shot", dataset: { turn: id, fk: `turn-${id}` }, "aria-label": `Turn the figure to the ${label.toLowerCase()}` },
          shots && shots[id] ? el("img", { src: shots[id], alt: "", width: 180, height: 270, decoding: "async" }) : el("span", { class: "lc-shot-wait", "aria-hidden": "true" }),
          el("span", { class: "lc-shot-label", text: label })))));
    }
    const note = designed ? look.note : "A ready-made outfit from Standard pieces. Ask the assistant to design something of your own: from your photos, your words, or both.";
    out.push(el("p", { class: "lc-note", text: note || "No note was written for this look." }));
    if (!webgl) out.push(el("p", { class: "lc-hint", text: "This device can't show 3D, so the note describes the look." }));
    if (designed && look.terms && look.terms.length) {
      out.push(el("ul", { class: "lc-terms", "aria-label": "Fashion terms (Fashionpedia)" }, look.terms.map((t) => el("li", { text: t }))));
    }
    const borrowed = designed ? (look.borrowed || []) : [];
    if (borrowed.length) {
      out.push(el("div", { class: "lc-borrowed" },
        el("p", { class: "lc-label", text: "Borrowed" }),
        el("ul", { "aria-label": "What was borrowed, and from which photo" }, borrowed.map((b) => {
          const c = borrowedChip(b);
          return el("li", {}, el("button", { type: "button", class: "lc-borrow", dataset: c.n ? { ref: c.n } : {}, "aria-label": c.label, disabled: !c.n },
            el("span", { class: "ref-n", "aria-hidden": "true", text: c.n ? String(c.n) : "W" }), el("span", { text: c.text })));
        }))));
    }
    if (pieces.length > 1) {
      out.push(el("div", { class: "lc-pieces", role: "group", "aria-label": "Choose a piece to edit" },
        pieces.map((p) => el("button", { type: "button", class: "lc-piece", dataset: { pickPiece: p.i, fk: `pick-${p.i}` }, "aria-pressed": String(!!sel && sel.pieceIndex === p.i), title: p.full, text: p.name }))));
    }
    const tools = [];
    if (st.look && st.look.pattern) {
      const c = patternCount(st.look.pattern);
      const ok = c ? c.done === c.of : /ready/i.test(st.look.pattern);
      tools.push(el("a", { class: `lc-pattern ${ok ? "ok" : "partial"}`, href: "#pattern" }, el("span", { class: "lc-dot", "aria-hidden": "true" }), st.look.pattern));
    }
    if (webgl && worn) tools.push(el("button", { type: "button", class: "lc-tool", dataset: { outline: "1", fk: "outline" }, "aria-pressed": String(!!st.preview.outline), "aria-label": "Outline: show the figure in black and white", text: "Outline" }));
    if (tools.length) out.push(el("div", { class: "lc-tools" }, tools));
    out.push(this.actions(true, webgl, worn));
    if (designed) out.push(this.briefBlock(look));
    out.push(this.historyStrip(history, designed ? look.id : null));
    return out;
  }

  actions(hasLook, webgl, worn) {
    return el("div", { class: "lc-actions" },
      hasLook ? el("button", { type: "button", class: "btn ghost small", dataset: { cardIntent: "edit", fk: "c-edit" }, text: "Edit this look" }) : null,
      el("button", { type: "button", class: "btn ghost small", dataset: { cardIntent: "create", fk: "c-new" }, text: "New look" }),
      el("button", { type: "button", class: "btn ghost small", dataset: { cardIntent: "options", fk: "c-options" }, text: "Options" }),
      hasLook && webgl && worn ? el("button", { type: "button", class: "btn primary small", dataset: { lookbook: "1", fk: "c-lookbook" }, text: "Make the lookbook" }) : null);
  }

  briefBlock(look) {
    const b = look.brief || {};
    const rows = BRIEF_FIELDS.filter(([k]) => b[k]).flatMap(([k, label]) => [el("dt", { text: label }), el("dd", { text: b[k] })]);
    const wide = typeof matchMedia === "function" && matchMedia("(min-width: 900px)").matches;
    return el("details", { class: "more lc-brief", open: this.briefOpen === null ? wide : this.briefOpen },
      el("summary", { class: "more__sum" }, el("span", { class: "more__line", text: "How it was designed" }), el("span", { class: "more__hint", "aria-hidden": "true", text: "More" })),
      rows.length ? el("dl", { class: "lc-brief-list" }, rows) : el("p", { class: "hint", text: "No brief was kept for this look." }),
      el("p", { class: "lc-credit" }, DESIGN_CREDITS.replace(/\s*Licences: skills\/ATTRIBUTION\.md$/, " "), el("a", { href: "skills/ATTRIBUTION.md", text: "Credits and licences" })));
  }

  historyStrip(history, currentId) {
    if (history.length < 2) return null;
    return el("div", { class: "lc-history" },
      el("p", { class: "lc-label", id: "lc-history-h", text: "Your looks" }),
      el("ol", { class: "lc-history-list", "aria-labelledby": "lc-history-h" }, history.map((h) => el("li", {},
        el("button", { type: "button", class: "lc-hist", dataset: { look: h.id, fk: `look-${h.id}` }, "aria-pressed": String(h.id === currentId), "aria-label": `${h.name}${h.id === currentId ? ", on the figure" : ": put it on the figure"}` },
          h.thumb ? el("img", { src: this.thumbs.get(h.id), alt: "", width: 48, height: 72, decoding: "async" }) : el("span", { class: "lc-hist-wait", "aria-hidden": "true" }),
          el("span", { class: "lc-hist-name", text: h.name }))))));
  }

  /** The compact copy above the chat: thumbnail, name, how it was made and the note. */
  renderMini(st, look, designed, shots) {
    if (!this.mini) return;
    this.mini.hidden = !designed;
    if (!designed) { this.mini.replaceChildren(); this.miniKey = null; return; }
    const key = JSON.stringify([look.id, look.name, look.note, !!shots, st.look && st.look.pattern]);
    if (key === this.miniKey) return;
    this.miniKey = key;
    this.mini.replaceChildren(
      shots && shots.front ? el("img", { class: "lm-img", src: shots.front, alt: "", width: 60, height: 90, decoding: "async" }) : el("span", { class: "lm-img lm-wait", "aria-hidden": "true" }),
      el("div", { class: "lm-text" },
        el("p", { class: "lm-head" }, el("b", { class: "lm-name", text: look.name }), ...modeWords(look).map((c) => el("span", { class: "lc-chip", text: c }))),
        el("p", { class: "lm-note", text: look.note || "" }),
        el("p", { class: "lm-links" }, el("a", { href: "#preview", text: "See it on the figure" }), " · ", el("button", { type: "button", class: "linklike", dataset: { lookbook: "1" }, text: "Make the lookbook" }))));
  }
}
