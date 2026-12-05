// ask-panel.js — the Studio's one Ask (BRIEF-UX §3; BUILD 2D, contract C10).
//
// The page's #assistant section (data-ux-sheet) is the Ask sheet: js/ux.js opens and closes it,
// moves focus in and back, and closes it on Esc. This file decides when the assistant itself
// loads and how its panel is arranged:
//
//   - The runtime (runtime/index.js, which brings runtime/ui.js) is imported only when the
//     visitor first opens Ask, sends a live brief, comes back from a provider sign-in, or (on a
//     page without the sheet) scrolls the assistant section into reach. Home never loads it.
//   - The provider settings stay closed until someone sends without a provider (ux.js shows
//     CONNECT_LINE above them then); the first Ask shows the chat.
//   - The agent cards, the "website actions connected" line, the runtime's header (its badge,
//     address and the Developer switch) move into a closed "Connected sites" disclosure at the
//     end of the provider settings.
//
// Other Studio code talks to the assistant through window.SZUGAR_ASK (installed by site.js):
//   open()                  open the Ask sheet
//   close()                 close it (focus goes back to the opener)
//   ready() -> Promise      load the assistant once; resolves to the runtime engine, or null
//   hasProvider() -> Promise<boolean>   an AI provider is set up (reads the saved setup without
//                           loading the chat when the assistant has not loaded yet)
//   send(text, {open}) -> Promise<{ok, reason?, done?}>
//                           a live send: loads the assistant, puts text in its chat and sends it.
//                           reason: "empty" | "needs-key" | "busy" | "failed". With ok, done is a
//                           Promise<{text, error}> for the assistant's reply to that turn.
//   connect()               open Ask at its provider settings with CONNECT_LINE
// and these events on window: "szugar:ask-ready" {engine, needsKey}, "szugar:ask-reply"
// {text, error}. Presentation and plumbing only: no page state is changed here.

/** The line above the provider settings when someone sends without a provider (4B owns the words). */
export const CONNECT_LINE = "Connect an AI provider to send this. The sample works without one.";
/** The disclosure that holds the agent cards and the developer items. */
export const CONNECTED_SITES = "Connected sites";
/**
 * Three things to try, shown above the message box: each puts its sentence in the box (it never
 * sends), so a visitor sees what the assistant does with the puzzle before typing.
 */
export const TRY_LINES = Object.freeze(["Add the long sleeves", "Make it a midi", "Make these wide-leg trousers"]);
/** sessionStorage items the runtime leaves while a provider sign-in is under way. */
export const SIGN_IN_ITEMS = Object.freeze(["nsweb-openrouter-pending", "nsweb-otari-pending"]);

/**
 * True when the runtime engine cannot answer yet: no key (or the "demo" key), and no mock or
 * publisher-funded model. The same test as the runtime's "API key required" badge.
 *
 * :param engine: The runtime engine, or a stand-in with mockLLM, publisherFundedLLM, byokKey.
 * :return: True without a usable provider.
 */
export function needsKey(engine) {
  if (!engine) return true;
  return !engine.mockLLM && !engine.publisherFundedLLM && (!engine.byokKey || engine.byokKey === "demo");
}

/**
 * True when a provider sign-in is waiting to finish in this tab, so the assistant should load
 * at once and show its result.
 *
 * :param storage: A Storage-like object (sessionStorage), or null.
 * :return: True when one of SIGN_IN_ITEMS is set.
 */
export function signInWaiting(storage) {
  if (!storage) return false;
  try {
    return SIGN_IN_ITEMS.some((k) => Boolean(storage.getItem(k)));
  } catch {
    return false;
  }
}

/**
 * True when a saved or tab setup carries a usable key (not empty, not "demo").
 *
 * :param setup: {key} from the runtime's loadTabByokSetup(), or null.
 */
export function setupHasKey(setup) {
  const key = setup && typeof setup.key === "string" ? setup.key.trim() : "";
  return Boolean(key) && key !== "demo";
}

export class AskPanel {
  /**
   * :param opts.start: async () -> engine | null. Boots the runtime (AssistantMount.start).
   * :param opts.win: the window (tests pass a stand-in).
   * :param opts.doc: the document.
   * :param opts.readSetup: async () -> {key} | null. Reads the provider setup without the chat
   *   (defaults to runtime/byok.js).
   */
  constructor({ start, win = globalThis.window, doc = globalThis.document, readSetup = null } = {}) {
    this.startRuntime = start;
    this.win = win;
    this.doc = doc;
    this.readSetup = readSetup || AskPanel.readSavedSetup;
    this.booting = null;
    this.engine = null;
  }

  /** The provider setup this tab would use, read from runtime/byok.js (no chat, no ui.js). */
  static async readSavedSetup() {
    try {
      const byok = await import("../runtime/byok.js");
      return byok.loadTabByokSetup(byok.getSelectedByokProfile());
    } catch {
      return null;
    }
  }

  /**
   * Wire the triggers. Loads nothing yet unless a provider sign-in is waiting.
   *
   * :return: this.
   */
  install() {
    const { win, doc } = this;
    // ux.js loads after this module (both deferred, in document order)
    this.whenUX(() => { if (win.UX.ask) win.UX.ask.connectLine = CONNECT_LINE; });
    // the first Ask loads the assistant
    doc.addEventListener("ux:ask", (e) => { if (e.detail && e.detail.open) this.ready(); });
    // a visitor about to send a live brief with a provider already set up: load it now
    doc.addEventListener("focusin", (e) => {
      const t = e.target;
      if (!t || t.id !== "brief" || this.booting) return;
      this.readSetup().then((setup) => { if (setupHasKey(setup)) this.ready(); }, () => {});
    });
    // a page without the sheet (the long page): load when the section comes within reach
    const section = doc.getElementById("assistant");
    if (section && !section.hasAttribute("data-ux-sheet") && typeof win.IntersectionObserver === "function") {
      const io = new win.IntersectionObserver((entries) => {
        if (entries.some((en) => en.isIntersecting)) { io.disconnect(); this.ready(); }
      }, { rootMargin: "600px 0px" });
      io.observe(section);
    }
    // back from a provider sign-in: finish it and show the result in Ask
    let storage = null;
    try { storage = win.sessionStorage; } catch { storage = null; }
    if (signInWaiting(storage)) {
      this.ready();
      this.whenUX(() => this.open());
    }
    return this;
  }

  /** Run fn once window.UX is there (ux.js runs after this module, before DOMContentLoaded). */
  whenUX(fn) {
    const { win, doc } = this;
    let done = false;
    const attempt = () => {
      if (done || !win.UX) return;
      done = true;
      fn();
    };
    attempt();
    if (done) return;
    doc.addEventListener("DOMContentLoaded", () => setTimeout(attempt, 0), { once: true });
    win.addEventListener("load", attempt, { once: true });
  }

  /**
   * Load the assistant once.
   *
   * :return: Promise of the runtime engine, or null when it could not load.
   */
  ready() {
    if (!this.booting) {
      this.booting = Promise.resolve()
        .then(() => this.startRuntime())
        .then((engine) => {
          this.engine = engine || null;
          if (engine) {
            this.arrange();
            this.emit("szugar:ask-ready", { engine, needsKey: needsKey(engine) });
          }
          return this.engine;
        }, (error) => {
          console.error("The assistant could not load", error);
          return null;
        });
    }
    return this.booting;
  }

  /** Open the Ask sheet (through ux.js, which owns focus and Esc). */
  open() {
    const ux = this.win.UX;
    if (ux && ux.ask) {
      if (!ux.ask.isOpen || !ux.ask.isOpen()) ux.ask.go();
    } else this.ready();
  }

  /** Close the Ask sheet. */
  close() {
    const ux = this.win.UX;
    if (ux && ux.ask && ux.ask.isOpen && ux.ask.isOpen()) ux.ask.back();
  }

  /** True when an AI provider is set up. */
  async hasProvider() {
    if (this.engine) return !needsKey(this.engine);
    return setupHasKey(await this.readSetup());
  }

  /**
   * Open Ask at its provider settings, with CONNECT_LINE above them.
   *
   * :return: Promise that settles once the settings are shown (or the assistant failed to load).
   */
  async connect() {
    this.open();
    const engine = await this.ready();
    if (!engine) return;
    const settings = this.doc.querySelector("#agent-app details.ns-settings");
    if (!settings) return;
    const body = settings.querySelector(".ns-settings-body") || settings;
    let line = body.querySelector(".ux-connect");
    if (!line) {
      line = this.doc.createElement("p");
      line.className = "ux-connect";
      line.setAttribute("role", "status");
      body.prepend(line);
    }
    line.textContent = CONNECT_LINE;
    settings.open = true;
    const first = this.doc.querySelector("#ns-connect-otari, #ns-connect-openrouter, #ns-key");
    if (first && typeof first.focus === "function") first.focus();
  }

  /**
   * A live send: load the assistant, put text in its chat input and send it, as the visitor
   * would. Without a provider it opens the settings instead (connect()).
   *
   * :param text: The message.
   * :param opts.open: Also open the Ask sheet.
   * :return: {ok: true, done} or {ok: false, reason}.
   */
  async send(text, { open = false } = {}) {
    const message = String(text == null ? "" : text).trim();
    if (!message) return { ok: false, reason: "empty" };
    if (open) this.open();
    const engine = await this.ready();
    if (!engine) return { ok: false, reason: "failed" };
    if (needsKey(engine)) {
      await this.connect();
      return { ok: false, reason: "needs-key" };
    }
    const { doc } = this;
    const input = doc.getElementById("ns-input");
    const button = doc.getElementById("ns-send");
    if (!input || !button) return { ok: false, reason: "failed" };
    const bar = input.closest ? input.closest(".ns-inputbar") : null;
    if (input.disabled || button.disabled || (bar && bar.dataset && bar.dataset.turnActive === "true")) return { ok: false, reason: "busy" };
    const done = this.nextReply(bar);
    input.value = message;
    button.click();
    return { ok: true, done };
  }

  /**
   * Resolve with the assistant's reply once the turn that is about to start has ended.
   *
   * :param bar: The runtime's .ns-inputbar (its data-turn-active goes "true", then "false").
   * :return: Promise<{text, error}>.
   */
  nextReply(bar) {
    const { doc, win } = this;
    return new Promise((resolve) => {
      const finish = () => {
        const bots = doc.querySelectorAll("#ns-msgs .ns-msg.bot:not(.ns-turn-status)");
        const last = bots.length ? bots[bots.length - 1] : null;
        const text = last ? String(last.textContent || "").trim() : "";
        resolve({ text, error: /^⚠/.test(text) });
      };
      if (!bar || typeof win.MutationObserver !== "function") { setTimeout(finish, 0); return; }
      let started = false;
      const mo = new win.MutationObserver(() => {
        const active = bar.dataset.turnActive === "true";
        if (active) started = true;
        else if (started) { mo.disconnect(); finish(); }
      });
      mo.observe(bar, { attributes: true, attributeFilter: ["data-turn-active"] });
      // a send the runtime refused before any turn began (a missing model, say)
      setTimeout(() => { if (!started) { mo.disconnect(); finish(); } }, 1500);
    });
  }

  /**
   * Arrange the mounted panel: the agent cards, the actions line and the runtime header go
   * into a closed "Connected sites" disclosure at the end of the provider settings. Idempotent.
   */
  arrange() {
    const { doc } = this;
    const app = doc.getElementById("agent-app");
    if (!app) return;
    const settings = app.querySelector("details.ns-settings");
    if (!settings) return;
    const body = settings.querySelector(".ns-settings-body") || settings;
    let box = app.querySelector("details.ask-connected");
    if (!box) {
      box = doc.createElement("details");
      box.className = "ask-connected";
      const summary = doc.createElement("summary");
      summary.textContent = CONNECTED_SITES;
      const inner = doc.createElement("div");
      inner.className = "ask-connected__body";
      box.append(summary, inner);
      body.append(box);
    }
    const inner = box.querySelector(".ask-connected__body") || box;
    for (const sel of ['[data-ns-slot="header"]', ".ns-action-status", '[data-ns-slot="agents"]']) {
      const node = app.querySelector(sel);
      if (node && !box.contains(node)) inner.append(node);
    }
    // the page's own "Who it can ask" disclosure is empty now
    const old = app.querySelector(".agents-more");
    if (old && !old.querySelector("[data-ns-slot]")) old.hidden = true;
    this.addTryLines(app);
  }

  /** TRY_LINES as chips above the message box (once); a chip fills the box and focuses it. */
  addTryLines(app) {
    const { doc } = this;
    const bar = app.querySelector(".ns-inputbar");
    if (!bar || !bar.parentNode || app.querySelector(".ask-try")) return;
    const box = doc.createElement("div");
    box.className = "ask-try";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Try");
    for (const line of TRY_LINES) {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "ask-try__chip";
      b.textContent = line;
      b.addEventListener("click", () => {
        const input = doc.getElementById("ns-input");
        if (!input) return;
        input.value = line;
        input.dispatchEvent(new this.win.Event("input", { bubbles: true }));
        input.focus();
      });
      box.append(b);
    }
    bar.parentNode.insertBefore(box, bar);
  }

  emit(name, detail) {
    try { this.win.dispatchEvent(new this.win.CustomEvent(name, { detail })); } catch { /* no events: nothing listens */ }
  }

  /** The API other Studio code uses (window.SZUGAR_ASK). */
  api() {
    return {
      open: () => this.open(),
      close: () => this.close(),
      ready: () => this.ready(),
      hasProvider: () => this.hasProvider(),
      send: (text, opts) => this.send(text, opts),
      connect: () => this.connect(),
      get loaded() { return Boolean(this._panel.engine); },
      _panel: this,
    };
  }
}
