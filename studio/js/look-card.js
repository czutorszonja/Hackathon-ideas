// The look's name and status (UX-PLAN §2.2 item 1, BUILD 2C): "Tee + mini" (the capsule names, BUILD-CAPSULE §1.5), sentence case, with one status
// line ("Sample look · no AI key needed", "Your design · Fitted to your measurements") and, by the
// name, "Your looks": a small menu of the looks saved in this browser and the looks made in this tab,
// for reopening one. "How it was designed" (closed) sits at the end of the column (#look-how): the
// look note, what was borrowed from which photo, the Fashionpedia terms, the pattern line (a link to
// Make this look), "See lookbook" and the brief with the credits.
// A compact copy (#look-mini) is kept in the Ask section; the open Ask sheet shows only the chat (ask.css).
// Presentation only: it reads App.page and calls its operations. Browser only (view.js starts it).
import { el, keepWords, reducedMotion } from "./design-dock.js";
import { DESIGN_CREDITS } from "./app.js";
import { STATUS, patternLine } from "./copy.js";

const BRIEF_FIELDS = [["concept", "Concept"], ["silhouette", "Silhouette"], ["front", "Front"], ["back", "Back"], ["construction", "Construction"], ["fabric", "Fabric behaviour"], ["not", "Not"]];

/** "New", "Edit · colour", "Option 2", "Ready-made". */
export function modeWords(look) {
  if (!look) return [];
  if (look.mode === "preset") return ["Ready-made"];
  if (look.option) return [`Option ${look.option}`, "developed"];
  if (look.mode === "edit") return ["Edit", look.scope && look.scope !== "new" ? look.scope : null].filter(Boolean);
  return ["New"];
}

/** A look's name in sentence case: "Tee + mini" and "Long-sleeve midi dress" stay as they are; an all-caps name ("EVENING") becomes "Evening". */
export function lookName(name) {
  const t = String(name || "").trim();
  if (!t) return "";
  return t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * "Made in this tab" lists each look once: the same id or the same name (the prepared example made
 * twice is two "Tee + mini" looks) shows one button, the current look's when it is one of them,
 * otherwise the latest. The order of first appearance is kept.
 */
export function madeInTab(history, currentId = null) {
  const keep = new Map();
  for (const h of history) {
    const k = h.name.toLowerCase();
    const had = keep.get(k);
    if (!had || (had.id !== currentId && (h.id === currentId || h.id !== had.id))) keep.set(k, { ...h, at: had ? had.at : keep.size });
  }
  return [...keep.values()].sort((a, b) => a.at - b.at).map(({ id, name }) => ({ id, name }));
}

/** The status line when the page has no status(): "Your design · Sample figure" and the like. */
export function statusText({ sample = false, designed = false, starter = true, described = false } = {}) {
  const body = starter ? "Sample figure" : described ? "On the figure you described" : "Fitted to your measurements";
  return `${sample ? "Sample look" : designed ? "Your design" : "Ready-made look"} · ${sample && starter ? "no AI key needed" : body}`;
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
  /** opts.rebuild(container, key, build) keeps focus across rebuilds (view.js); opts.onSay(text): a line under the brief. */
  constructor(page, { rebuild, stageKey, onSay, provider } = {}) {
    this.page = page;
    this.rebuild = rebuild;
    this.stageKey = stageKey || (() => "");
    this.onSay = onSay || (() => {});
    this.provider = provider || (() => undefined);
    this.howOpen = false;
  }

  bind() {
    this.card = document.getElementById("look-card");
    this.how = document.getElementById("look-how");
    this.mini = document.getElementById("look-mini");
    for (const n of [this.card, this.how, this.mini]) if (n) n.addEventListener("click", (e) => this.onClick(e));
    if (this.how) this.how.addEventListener("toggle", (e) => { if (e.target.matches && e.target.matches("details.lc-brief")) this.howOpen = e.target.open; }, true);
  }

  ctl() { return this.page.previewController; }
  webgl() { const c = this.ctl(); return !c || c.isWebGLAvailable !== false; }

  onClick(e) {
    const t = e.target;
    if (t.closest("[data-lookbook]")) {
      const r = this.page.setPreview({ lookbook: true });
      if (!r.ok) this.onSay(r.reason);
      return;
    }
    const saved = t.closest("[data-open-saved]");
    if (saved) {
      const r = typeof this.page.assemble === "function" ? this.page.assemble({ do: "open", name: saved.dataset.openSaved }) : { ok: false, reason: "" };
      this.closeMenu();
      this.onSay(r.ok ? r.message || "" : r.reason || "", r.ok ? "ok" : "bad");
      return;
    }
    const look = t.closest("[data-look]");
    if (look) {
      const r = this.page.select({ lookId: look.dataset.look });
      this.closeMenu();
      if (!r.ok) this.onSay(r.reason, "bad");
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

  closeMenu() {
    const d = this.card && this.card.querySelector("details.lc-looks");
    if (d && d.open) { d.open = false; const s = d.querySelector("summary"); if (s) s.focus(); }
  }

  /** The name glows briefly (a new design); still under reduced motion. */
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

  status(st, designed, preset = false) {
    if (typeof this.page.status === "function") {
      try {
        const p = this.provider();
        const s = this.page.status(p === false ? { provider: false } : {});
        // a ready-made look from the collection is not the visitor's design (the page reads "Your design")
        if (s && s.text && preset && !s.sample && s.mode === STATUS.design) return STATUS.join(STATUS.readyMade, s.body);
        if (s && s.text) return s.text;
      } catch { /* the words below */ }
    }
    return statusText({ sample: !!(this.page.sample && this.page.sample.active), designed, starter: st.measurementSource === "starter", described: st.measurementSource === "described" });
  }

  render(st) {
    if (!this.card) return;
    const cur = typeof this.page.currentLook === "function" ? this.page.currentLook() : null;
    const look = cur ? cur.look : null;
    const designed = !!(st.look && look && look.id && look.mode !== "preset");
    const history = madeInTab(this.page.looks.map((l) => ({ id: l.id, name: lookName(l.name) })), look && look.id);
    const saved = (st.assembly && st.assembly.saved) || [];
    // a ready-made look is titled by what is on the figure now: a design tried on renames it
    const worn = look && look.mode === "preset" && typeof this.page.outfitName === "function" ? this.page.outfitName() : "";
    const name = st.outfit.empty ? "Nothing on yet" : worn || (look && look.name ? lookName(look.name) : "This outfit");
    const status = st.outfit.empty ? "Attach a piece below, or ask for one in Chat." : this.status(st, designed, !!(look && look.mode === "preset" && !st.outfit.empty));
    const key = JSON.stringify([name, status, look && look.id, history, saved]);
    const build = () => [
      el("div", { class: "lc-top" },
        el("h2", { class: "lc-name", id: "look-card-h" }, keepWords(name)),
        this.looksMenu(history, saved, look && look.id)),
      el("p", { class: "lc-status", id: "look-status", text: status }),
    ];
    if (this.rebuild) this.rebuild(this.card, key, build); else this.card.replaceChildren(...build());
    this.renderHow(st, look, designed);
    this.renderMini(st, look, designed);
  }

  /** "Your looks": saved looks first, then the looks made in this tab. Only once there are any. */
  looksMenu(history, saved, currentId) {
    if (!saved.length && history.length < 2) return null;
    return el("details", { class: "lc-looks" },
      el("summary", { dataset: { fk: "your-looks" }, text: "Your looks" }),
      el("div", { class: "lc-looks-body" },
        saved.length ? el("h4", { text: "Saved in this browser" }) : null,
        saved.slice().reverse().map((x) => el("button", { type: "button", dataset: { openSaved: x.id, fk: `sv-${x.id}` }, text: lookName(x.name) })),
        history.length > 1 ? el("h4", { text: "Made in this tab" }) : null,
        history.length > 1 ? history.map((h) => el("button", { type: "button", class: "lc-hist", dataset: { look: h.id, fk: `look-${h.id}` }, "aria-pressed": String(h.id === currentId), text: h.name })) : null));
  }

  /** "How it was designed" (closed) at the end of the column. */
  renderHow(st, look, designed) {
    if (!this.how) return;
    const webgl = this.webgl();
    const worn = st.outfit.shownIn3D.length > 0;
    const key = JSON.stringify([look && look.id, look && [look.name, look.note, look.terms, look.borrowed, look.brief], designed, st.look && st.look.pattern, webgl, worn]);
    this.rebuild(this.how, key, () => {
      if (!look || st.outfit.empty) return null;
      const b = look.brief || {};
      const rows = BRIEF_FIELDS.filter(([k]) => b[k]).flatMap(([k, label]) => [el("dt", { text: label }), el("dd", { text: b[k] })]);
      const borrowed = designed ? look.borrowed || [] : [];
      let pattern = null;
      if (st.look && st.look.pattern) {
        const c = patternCount(st.look.pattern);
        const ok = c ? c.done === c.of : /ready/i.test(st.look.pattern);
        pattern = el("p", {}, el("a", { class: `lc-pattern ${ok ? "ok" : "partial"}`, href: "#make" }, patternLine(st.look.pattern)));
      }
      return el("details", { class: "more lc-brief", open: this.howOpen },
        el("summary", { class: "more__sum" }, el("span", { class: "more__line", text: "How it was designed" }), el("span", { class: "more__hint", "aria-hidden": "true" })),
        el("p", { class: "lc-note", text: look.note || "A ready-made look from Standard pieces." }),
        borrowed.length ? el("ul", { class: "lc-borrowed", "aria-label": "What was borrowed, and from which photo" }, borrowed.map((x) => {
          const c = borrowedChip(x);
          return el("li", {}, el("button", { type: "button", class: "lc-borrow linklike", dataset: c.n ? { ref: c.n } : {}, "aria-label": c.label, disabled: !c.n }, c.text));
        })) : null,
        designed && look.terms && look.terms.length ? el("ul", { class: "lc-terms", "aria-label": "Fashion terms (Fashionpedia)" }, look.terms.map((x) => el("li", { text: x }))) : null,
        pattern,
        webgl && worn ? el("p", {}, el("button", { type: "button", class: "btn ghost small", dataset: { lookbook: "1", fk: "c-lookbook" }, text: "See lookbook" })) : null,
        rows.length ? el("dl", { class: "lc-brief-list" }, rows) : null,
        el("p", { class: "lc-credit" }, DESIGN_CREDITS.replace(/\s*Licences: skills\/ATTRIBUTION\.md$/, " "), el("a", { href: "skills/ATTRIBUTION.md", text: "Credits and licences" })));
    });
  }

  /** The compact copy in Ask: name, how it was made and the note. */
  renderMini(st, look, designed) {
    if (!this.mini) return;
    this.mini.hidden = !designed;
    if (!designed) { this.mini.replaceChildren(); this.miniKey = null; return; }
    const key = JSON.stringify([look.id, look.name, look.note, st.look && st.look.pattern]);
    if (key === this.miniKey) return;
    this.miniKey = key;
    this.mini.replaceChildren(
      el("div", { class: "lm-text" },
        el("p", { class: "lm-head" }, el("b", { class: "lm-name", text: lookName(look.name) }), ...modeWords(look).map((c) => el("span", { class: "lc-chip", text: c }))),
        el("p", { class: "lm-note", text: look.note || "" }),
        el("p", { class: "lm-links" }, el("a", { href: "#create", text: "See it on the figure" }), " · ", el("button", { type: "button", class: "linklike", dataset: { lookbook: "1" }, text: "See lookbook" }))));
  }
}
