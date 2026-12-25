// The model button in the message box (ask-panel.js puts it there): which model answers, how much
// it thinks, and the visitor's other setups, changed in the middle of a conversation.
//
// Another model of the same provider answers from the next message on: the engine reads its model
// at the start of every turn, so nothing reloads and the conversation goes on. The choice is kept
// with the saved setup (runtime/byok.js), as Your AI setups (ai.html) keeps it. Another setup has
// another key and address, so the page loads again with it; the chat and the design come back
// (history.js).
//
// The list of models comes from the visitor's own provider, asked from this browser with the
// visitor's own key when the menu is first opened (ai-models.js), and from nowhere else.
import { el } from "./dom.js";
import { EFFORTS, askModels, effortsFor, groupModels, knownModels, prettyModel } from "./ai-models.js";
import { effortOf, saveEffort, useEffort } from "./provider-bridge.js";

const bare = (s) => String(s || "").replace(/\/+$/, "");
/** How many models stand in the menu itself; the rest are in its "More models" list. */
export const FIRST_FEW = 4;

/** A model's short name for the button: "Claude Opus 5.6", and a router's "maker/model" without the maker. */
export const shortName = (id) => prettyModel(String(id || "").split("/").pop().replace(/:free$/, ""));

/**
 * The menu's rows: {first, more}. First: the provider's usual models and the ones used in this
 * chat, so going back is one press; more: all the others.
 */
export function menuModels(models, usual, used = []) {
  const byId = new Map(models.map((m) => [m.id, m]));
  const keep = usual.filter((m) => byId.has(m.id)).slice(0, FIRST_FEW).map((m) => byId.get(m.id));
  for (const id of used) {
    if (id && !keep.some((m) => m.id === id)) keep.push(byId.get(id) || { id, name: shortName(id), efforts: effortsFor(id), sees: null });
  }
  return { first: keep, more: models.filter((m) => !keep.some((f) => f.id === m.id)) };
}

/** The words for a level on the button: "extra high". */
export const effortName = (id) => { const e = id && EFFORTS.find((x) => x.id === id); return e ? e.name.split(":")[0].toLowerCase() : ""; };

export class AiSwitch {
  /**
   * :param opts.engine: the runtime engine of this chat (its byokKey, modelOverride and router).
   * :param opts.byok: runtime/byok.js (the saved setups and the one this tab uses).
   * :param opts.useSetup: (id) -> void. Applies another saved setup (the page loads again with it).
   * :param opts.say: (text) -> void. The status line of the message box.
   */
  constructor({ engine, byok, useSetup, say = () => {}, win = globalThis.window, askFor = askModels }) {
    Object.assign(this, { engine, byok, applySetup: useSetup, say, win, askFor });
    this.doc = win.document;
    this.lists = new Map(); // router address -> the provider's own list
    this.used = [this.model()]; // the models of this chat, the latest last
  }

  key() { const k = this.engine.byokKey; return k && k !== "demo" && !this.engine.publisherFundedLLM ? k : ""; }
  router() { return bare(this.engine.top?.llm?.baseUrl || this.engine.routerOverride); }
  model() { return this.engine.modelOverride || ""; }
  /** The saved setup this chat uses, or null (a key typed in this tab only). */
  profile() {
    const { profiles, selectedId } = this.byok.loadByokStore();
    const mine = profiles.filter((p) => p.key === this.engine.byokKey);
    return mine.find((p) => p.id === selectedId) || mine[0] || null;
  }

  /** Put the button and its menu in the message box, once. */
  install(bar) {
    if (this.root || !bar) return;
    this.bar = bar;
    this.name = el("span", { class: "ask-ai__name" });
    this.button = el("button", { type: "button", id: "ask-ai-open", class: "ask-ai__open", "aria-haspopup": "dialog", "aria-expanded": "false", "aria-controls": "ask-models" }, this.name);
    this.link = el("a", { class: "ask-ai__set", href: "ai.html", text: "Set up your AI" });
    this.menu = el("div", { id: "ask-models", class: "ask-models", role: "dialog", "aria-label": "Which AI answers", hidden: true });
    this.root = el("div", { class: "ask-ai" }, this.button, this.link);
    bar.insertBefore(this.root, this.doc.getElementById("ns-send"));
    bar.append(this.menu);
    this.button.addEventListener("click", () => (this.menu.hidden ? this.open() : this.close()));
    this.doc.addEventListener("pointerdown", (e) => { if (!this.menu.hidden && !this.menu.contains(e.target) && !this.button.contains(e.target)) this.close(false); });
    // Esc closes the menu, not the chat behind it (js/ux.js closes that): on the window, so it is asked first
    this.win.addEventListener("keydown", (e) => { if (e.key === "Escape" && !this.menu.hidden) { e.preventDefault(); e.stopPropagation(); this.close(); } }, true);
    this.doc.addEventListener("ask:turn", (e) => {
      this.button.disabled = e.detail.active;
      if (e.detail.active) { this.close(false); this.say(""); }
    });
    this.show();
  }

  /** The button says which model answers; without any setup there is a link to make one. */
  show() {
    const setups = this.byok.loadByokStore().profiles.length;
    const none = !this.key() && !setups;
    this.button.hidden = none;
    this.link.hidden = !none;
    if (none) return;
    const model = this.key() ? shortName(this.model()) || "Your AI" : "Choose your AI";
    const effort = this.key() ? effortName(this.effort()) : "";
    this.name.textContent = effort ? `${model}, ${effort}` : model;
    this.button.setAttribute("aria-label", `AI: ${this.name.textContent}. Change it`);
  }

  effort() { const p = this.profile(); return p ? effortOf(p.id) : ""; }

  open() {
    this.menu.hidden = false;
    this.button.setAttribute("aria-expanded", "true");
    this.draw();
    // the menu opens upwards and never higher than the chat it lies over
    const sheet = this.doc.getElementById("assistant");
    const room = this.bar.getBoundingClientRect().top - Math.max(sheet ? sheet.getBoundingClientRect().top : 0, 0) - 16;
    this.menu.style.maxHeight = `${Math.max(180, Math.round(room))}px`;
    (this.menu.querySelector('[aria-pressed="true"]') || this.menu.querySelector("button, a"))?.focus({ preventScroll: true });
    this.ask();
  }

  close(back = true) {
    if (this.menu.hidden) return;
    this.menu.hidden = true;
    this.button.setAttribute("aria-expanded", "false");
    if (back) this.button.focus({ preventScroll: true });
  }

  /** The provider's own list, once for each provider while the page is open. */
  async ask() {
    const router = this.router(), key = this.key();
    if (!key || this.lists.has(router)) return;
    this.lists.set(router, null); // on its way
    const got = await this.askFor(router, key);
    if (!got.ok) { this.lists.delete(router); return; }
    this.lists.set(router, got.models);
    if (!this.menu.hidden) this.draw();
  }

  draw() {
    const { menu } = this;
    const focus = menu.contains(this.doc.activeElement) ? this.doc.activeElement.dataset.keep : "";
    const parts = [];
    const now = this.model(), mine = this.profile();
    if (this.key()) {
      const usual = knownModels(this.router(), now), live = this.lists.get(this.router());
      const all = live || usual;
      const { first, more } = menuModels(all, usual, this.used.slice(-3));
      parts.push(el("p", { class: "ask-models__h", text: "Model" }), el("div", { class: "ask-models__list", role: "group", "aria-label": "Model" }, ...first.map((m) => {
        const b = el("button", { type: "button", class: "ask-models__one", "aria-pressed": String(m.id === now), dataset: { keep: `m:${m.id}` } }, el("b", { text: m.name.split("/").pop() }));
        b.addEventListener("click", () => { this.use(m); this.close(false); this.write(); });
        return b;
      })));
      if (more.length) {
        const pick = el("select", { "aria-label": "More models", dataset: { keep: "more" } }, el("option", { value: "", text: `More models (${more.length})` }));
        for (const g of groupModels(more)) {
          const rows = g.models.map((m) => el("option", { value: m.id, text: m.name }));
          pick.append(...(g.label ? [el("optgroup", { label: g.label }, ...rows)] : rows));
        }
        pick.addEventListener("change", () => { const m = more.find((x) => x.id === pick.value); if (m) { this.use(m); this.close(false); this.write(); } });
        parts.push(pick);
      }
      const levels = (all.find((m) => m.id === now) || { efforts: effortsFor(now) }).efforts;
      if (mine && levels.length) {
        const pick = el("select", { id: "ask-effort", dataset: { keep: "effort" } }, ...EFFORTS.filter((e) => !e.id || levels.includes(e.id)).map((e) => el("option", { value: e.id, text: e.name })));
        pick.value = levels.includes(this.effort()) ? this.effort() : "";
        pick.addEventListener("change", () => { saveEffort(mine.id, pick.value); useEffort(pick.value); this.show(); });
        parts.push(el("label", { class: "ask-models__h", for: "ask-effort", text: "Effort" }), pick);
      }
    }
    const others = this.byok.loadByokStore().profiles.filter((p) => !this.key() || !mine || p.id !== mine.id);
    if (others.length) {
      parts.push(el("p", { class: "ask-models__h", text: this.key() ? "Your other setups" : "Your setups" }), el("div", { class: "ask-models__list", role: "group", "aria-label": "Setups" }, ...others.map((p) => {
        const b = el("button", { type: "button", class: "ask-models__one", dataset: { setup: p.id, keep: `s:${p.id}` } }, el("b", { text: p.name || this.byok.guessByokProfileName(p) }), p.model ? el("small", { text: shortName(p.model) }) : null);
        b.addEventListener("click", () => { this.close(); this.applySetup(p.id); });
        return b;
      })));
    }
    parts.push(el("a", { class: "ask-models__set", href: "ai.html", text: "Keys and providers", dataset: { keep: "set" } }));
    menu.replaceChildren(...parts);
    if (focus) [...menu.querySelectorAll("[data-keep]")].find((n) => n.dataset.keep === focus)?.focus({ preventScroll: true });
  }

  /** Back to the message box, where the visitor was (not on a phone: its keyboard would open). */
  write() {
    const box = this.doc.getElementById("ns-input");
    (this.win.matchMedia?.("(pointer: fine)").matches && box && !box.disabled ? box : this.button).focus({ preventScroll: true });
  }

  /** Another model of this provider, from the next message on. */
  use(m) {
    const was = this.model();
    if (!m || m.id === was) return;
    const mine = this.profile();
    const effort = (m.efforts || []).includes(this.effort()) ? this.effort() : ""; // a level this model does not take is let go
    if (mine) {
      this.byok.upsertByokProfile({ ...mine, model: m.id }, { select: true });
      saveEffort(mine.id, effort);
    }
    this.byok.saveTabByokSetup({ key: this.engine.byokKey, router: this.engine.routerOverride || this.router(), model: m.id });
    useEffort(effort);
    this.engine.modelOverride = m.id;
    this.used = [...this.used.filter((id) => id !== m.id), m.id];
    // the runtime's own settings form names the same model
    const field = this.doc.getElementById("ns-model"), line = this.doc.getElementById("ns-in-use");
    if (field) field.value = m.id;
    if (line && was) line.textContent = line.textContent.replace(was, m.id);
    this.show();
    this.say(`${this.name.textContent.split(",")[0]} answers from your next message on.`);
  }
}
