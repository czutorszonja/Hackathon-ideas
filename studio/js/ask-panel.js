// ask-panel.js — the Studio's one Ask (BRIEF-UX §3; BUILD 2D, contract C10).
//
// The page's #assistant section (data-ux-sheet) is the Ask sheet: js/ux.js opens and closes it,
// moves focus in and back, and closes it on Esc. This file decides when the assistant itself
// loads and how its panel is arranged:
//
//   - The runtime (runtime/index.js, which brings runtime/ui.js) mounts once the page has
//     loaded, into the closed sheet, so nothing shows until the visitor opens Ask. It loads
//     sooner when the visitor opens Ask, sends a live brief or comes back from a provider
//     sign-in before that. With the chat already in the page, the first Ask, and the chat again
//     after "Save and start" reloads the page, are there at once (a visitor, or the Stage 1
//     check, never finds a sheet still loading).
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
//                           reason: "empty" | "key" | "needs-key" | "busy" | "failed". With ok, done is a
//                           Promise<{text, error}> for the assistant's reply to that turn.
//   connect()               open Ask at its provider settings with CONNECT_LINE
// and these events on window: "szugar:ask-ready" {engine, needsKey}, "szugar:ask-reply"
// {text, error}.
//
// The Stage 1 check (the hackathon's conformance/check_site.mjs) finds the chat by its
// data-agent-check marks: arrange() puts key, key-save, input and send on the runtime's API key
// field, its Save and start, the message box and Send (MARKS).
//
// Without an AI key the chat still answers what the sample walkthrough knows (the same matcher
// the brief box uses, sample-walkthrough.js): a sentence sent from the chat, or a TRY_LINES chip,
// runs those steps on the figure through the site's own actions, the step lines appearing one by
// one as the stage zips each piece off and on, then the walkthrough's reply and NOKEY_NOTE. Any
// other sentence gets NOKEY_UNKNOWN and the provider settings open below the chat. Nothing is sent
// anywhere and no key is stored here: the runtime never sees these sends. Whether there is a key is
// decided at each send, from the setup saved in this tab, so a saved key always reaches the model.
//
// A message with a key or a password in it is kept back before any send (keepKeyBack).
import { KEY_REPLY, typedKey, withoutKeys } from "./key-shape.js";
import { EFFORTS } from "./ai-models.js";
import { EFFORT_REFUSED, activeEffort, effortOf, installEffort, useEffort } from "./provider-bridge.js";

/** The line above the provider settings when someone sends without a provider (4B owns the words). */
export const CONNECT_LINE = "Connect an AI provider to send this. The sample works without one.";
/**
 * The "In use" line while no key is set: the runtime's own words ("paid for by this site") fit a
 * site that pays for a real model, but with no key this site answers with a small script
 * (fallback/script-model.mjs) that runs the same agents and tools.
 */
export const NOKEY_IN_USE = "In use: this site's no-key script (not an AI model) \u00b7 add your own key for a real model";
/** The disclosure that holds the agent cards and the developer items. */
export const CONNECTED_SITES = "Connected sites";
/**
 * Three things to try, shown above the message box: each puts its sentence in the box (it never
 * sends), so a visitor sees what the assistant does with the puzzle before typing.
 */
/** The same row while the mannequin is empty (fitting.js sets html[data-bare]): a whole look to start from. */
export const START_LINES = Object.freeze(["Something for a summer wedding", "Design me a party dress", "I’m a UK 16 with bigger hips", "Surprise me"]);
/** The row in the pop-up chat of the other pages: the first questions a visitor has. */
export const HELP_LINES = Object.freeze(["What is this website for?", "Help me get started", "Show me the marketplace", "Surprise me with an outfit"]);
export const TRY_LINES = Object.freeze(["Make it longer", "Add long sleeves", "Make these wide-leg trousers", "What can I make from the leftovers?"]);
/** Under a change the walkthrough made with no AI key (the reply says what changed). */
export const NOKEY_NOTE = "Done without an AI key, from the sample's own steps. For anything else,";
/** The link that ends NOKEY_NOTE and opens the provider settings. */
export const NOKEY_CONNECT = "connect an AI provider";
/** The one line for a sentence the walkthrough does not know, with no AI key. */
export const NOKEY_UNKNOWN = "That needs an AI provider: connect one below. Without one I can change this look's pieces, such as \u201cadd the long sleeves\u201d or \u201cmake it a midi\u201d.";
/** The prefix the walkthrough puts before each reply (copy.js SAMPLE.replyLabel), dropped in the chat. */
const REPLY_LABEL = /^Without an AI key:\s*/;
/** The pause between two step lines, about the stage's slide out or in (preview3d.js playMoves). */
export const STEP_MS = 450;
/** The sheet's sticky top band (ask.css) and a little air: where showSettings() puts its anchor. */
const TOP_BAND_PX = 92;

/**
 * The Stage 1 check's data-agent-check marks, by the runtime element they go on: its one API
 * key field (any provider's key, Otari's first), Save and start, the message box and Send.
 */
export const MARKS = Object.freeze({ "ns-key": "key", "ns-apply": "key-save", "ns-input": "input", "ns-send": "send" });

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
   * :param opts.sample: async () -> {say(text) -> {handled, reply, steps}, readStep}. The sample
   *   walkthrough the chat runs with no AI key (defaults to the page's, shared with the brief box).
   * :param opts.setupNow: () -> {key} | null. Reads the setup saved in this tab at once, at each
   *   send (defaults to runtime/byok.js once the runtime has loaded).
   */
  constructor({ start, win = globalThis.window, doc = globalThis.document, readSetup = null, sample = null, setupNow = null } = {}) {
    this.startRuntime = start;
    this.win = win;
    this.doc = doc;
    this.readSetup = readSetup || AskPanel.readSavedSetup;
    this.setupNow = setupNow;
    this.loadSample = sample || AskPanel.pageSample;
    this.booting = null;
    this.engine = null;
    this.walking = null;
    this.held = []; // messages typed while a partner site was being asked
  }

  /**
   * The Studio page's sample walkthrough (the one the brief box uses) and the dock's step words.
   * knows(text): its words match a sentence. ready(): when the figure is not wearing the capsule
   * with its shelf (Home before Try the sample, a look of the visitor's own), the sample goes on
   * first, as Try the sample puts it there, and Create is shown so the change is seen; resolves
   * to the line for the step list, or "" when nothing had to change.
   */
  static async pageSample() {
    const [{ App }, walk, dock] = await Promise.all([import("./app.js"), import("./sample-walkthrough.js"), import("./design-dock.js")]);
    if (!App || !App.page) return null;
    const page = App.page;
    const s = walk.sampleFor ? walk.sampleFor(page) : walk.createSample(page, {});
    const capsuleOn = () => {
      if (page.sample && page.sample.active) return true;
      const mods = page.modules || [];
      return mods.length > 0 && mods.every((m) => m.origin === "capsule") && (page.available || []).some((m) => m.origin === "capsule");
    };
    const ready = async () => {
      if (capsuleOn() && page.modules.length) return ""; // the walkthrough's sentences start from a dressed figure
      const view = App.view || (App.viewReady ? await App.viewReady.then(() => App.view, () => null) : null);
      if (view && view.dock && typeof view.dock.createSample === "function") await view.dock.createSample({fitting:true});
      else page.loadSample("capsule",{fitting:true});
      if (!capsuleOn()) return "";
      if (!/^#create\b/.test(location.hash)) location.hash = "#create";
      const name = typeof page.garmentLabel === "function" ? page.garmentLabel().label : "";
      return `The sample look is on the figure${name ? `: ${name}` : ""}.`;
    };
    return { say: (text) => s.say(text), knows: (text) => (s.knows ? s.knows(text) : true), ready, readStep: dock.WORDS && dock.WORDS.readStep };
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
   * Wire the triggers. Mounts the assistant once the page has loaded (at once when a provider
   * sign-in is waiting); opens nothing.
   *
   * :return: this.
   */
  install() {
    const { win, doc } = this;
    // the chat mounts in the closed sheet once the page has loaded, after the page's own load work
    const mount = () => {
      if (typeof win.setTimeout === "function") win.setTimeout(() => this.ready(), 0);
      else this.ready();
    };
    if (doc.readyState === "complete") mount();
    else win.addEventListener("load", mount, { once: true });
    // ux.js loads after this module (both deferred, in document order)
    this.whenUX(() => { if (win.UX.ask) win.UX.ask.connectLine = CONNECT_LINE; });
    // the first Ask loads the assistant; a closed sheet opens again at its full height
    doc.addEventListener("ux:ask", (e) => {
      if (e.detail && e.detail.open) this.ready();
      else this.peek(false);
    });
    // a visitor about to send a live brief with a provider already set up: load it now
    doc.addEventListener("focusin", (e) => {
      const t = e.target;
      if (!t || t.id !== "brief" || this.booting) return;
      this.readSetup().then((setup) => { if (setupHasKey(setup)) this.ready(); }, () => {});
    });
    // a page without the sheet (the long page): load when the section comes within reach
    const section = doc.getElementById("assistant");
    // the sheet scrolled: ask.css draws a band behind its sticky Close, so text passes under it
    if (section && section.hasAttribute("data-ux-sheet") && typeof section.toggleAttribute === "function") {
      section.addEventListener("scroll", () => section.toggleAttribute("data-scrolled", section.scrollTop > 2), { passive: true });
    }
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
    } else if (/[?&]connect=ai(&|$)/.test(String((win.location && win.location.search) || ""))) {
      // from Your AI setups (ai.html): open Ask at its provider settings (Connect with Otari)
      this.whenUX(() => this.connect());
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
        .then(async (engine) => {
          this.engine = engine || null;
          if (engine) {
            await this.loadSetupReader();
            this.sendEffort();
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

  /**
   * Keep the "In use" line honest while no key is set (NOKEY_IN_USE): the runtime rewrites the
   * line whenever the setup changes, so this rewrites it back after each change.
   *
   * :param app: The #agent-app element.
   */
  watchInUse(app) {
    if (this.inUseWatched) return;
    const line = app.querySelector("#ns-in-use");
    if (!line || typeof this.win.MutationObserver !== "function") return;
    this.inUseWatched = true;
    const fix = () => {
      if (/paid for by this site/.test(line.textContent || "") && line.textContent !== NOKEY_IN_USE) {
        line.textContent = NOKEY_IN_USE;
      }
    };
    fix();
    new this.win.MutationObserver(fix).observe(line, { childList: true, characterData: true, subtree: true });
  }

  /** The default setupNow: runtime/byok.js's reading of this tab's setup (the one boot uses). */
  async loadSetupReader() {
    if (this.setupNow) return;
    try {
      const byok = await import("../runtime/byok.js");
      this.setupNow = () => byok.loadTabByokSetup(byok.getSelectedByokProfile());
      this.selectedId = () => (byok.getSelectedByokProfile() || {}).id || "";
    } catch {
      this.setupNow = () => null;
    }
  }

  /**
   * The effort chosen on Your AI setups goes with each request to the visitor's own provider
   * (provider-bridge.js). A model that will not take it answers at its own setting, and the chat
   * says so once.
   */
  sendEffort() {
    const { win, doc } = this;
    if (typeof win.fetch !== "function" || this.effortOn) return;
    this.effortOn = true;
    installEffort({ win, setup: () => (this.setupNow ? this.setupNow() : null), effort: () => activeEffort({ selectedId: this.selectedId ? this.selectedId() : "" }) });
    doc.addEventListener(EFFORT_REFUSED, () => this.bubble("bot ask-note", "This model did not take the effort you chose, so it answers at its own setting. You can change both in Your AI setups."));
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
    // the no-key script (publisher_funded) is no AI provider: live design needs a real model
    if (this.engine && this.engine.publisherFundedLLM) return false;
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
    if (typedKey(message)) {
      this.keepKeyBack(message);
      return { ok: false, reason: "key" };
    }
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
        const bots = doc.querySelectorAll("#ns-msgs .ns-msg.bot:not(.ns-turn-status):not(.ask-held)");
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
    this.watchInUse(app);
    const settings = app.querySelector("details.ns-settings");
    if (!settings) return;
    const body = settings.querySelector(".ns-settings-body") || settings;
    const more = doc.querySelector("#assistant .assistant-more"); // "What it can do and what it sends"
    let box = (more || app).querySelector("details.ask-connected");
    if (!box) {
      box = doc.createElement("details");
      box.className = "ask-connected";
      const summary = doc.createElement("summary");
      summary.textContent = CONNECTED_SITES;
      const inner = doc.createElement("div");
      inner.className = "ask-connected__body";
      box.append(summary, inner);
      (more || body).append(box);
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
    this.addModelPicker(app);
    this.markForCheck();
    this.watchSends(app);
    this.watchChat(app);
  }

  /**
   * The chat keeps what matters in view: the buttons of a permission card as it appears, and a
   * finished reply from its first line. From the first message on, #assistant carries
   * data-talking. Once.
   */
  watchChat(app) {
    const { doc, win } = this;
    const msgs = doc.getElementById("ns-msgs");
    const bar = app.querySelector(".ns-inputbar");
    const sheet = doc.getElementById("assistant");
    if (this.chatWatched || !msgs || !bar || typeof win.MutationObserver !== "function" || typeof win.requestAnimationFrame !== "function") return;
    this.chatWatched = true;
    const talking = () => sheet && sheet.toggleAttribute("data-talking", Boolean(msgs.querySelector(".ns-msg.user")));
    talking();
    new win.MutationObserver((changes) => {
      talking();
      const card = changes.flatMap((c) => [...c.addedNodes]).find((n) => n.querySelector && n.querySelector(".ns-consent-actions"));
      // a new chat opens at the greeting's first line
      if (!msgs.querySelector(".ns-msg.user")) win.requestAnimationFrame(() => { msgs.scrollTop = 0; });
      if (card) win.requestAnimationFrame(() => { msgs.scrollTop += card.getBoundingClientRect().bottom - msgs.getBoundingClientRect().bottom + 8; });
    }).observe(msgs, { childList: true });
    let active = bar.dataset.turnActive;
    new win.MutationObserver(() => {
      const was = active;
      active = bar.dataset.turnActive;
      if ((was === "true") !== (active === "true")) doc.dispatchEvent(new win.CustomEvent("ask:turn", { detail: { active: active === "true" } }));
      if (was === "true" && active !== "true") { win.requestAnimationFrame(() => this.scrollReply()); this.release(); }
    }).observe(bar, { attributes: true, attributeFilter: ["data-turn-active"] });
  }

  /**
   * The AI picker above the chat's input: the saved AI setups (ai.html keeps them), the one in
   * use chosen. Choosing another applies it as the runtime's own Saved setup and Save and start
   * do (the page reloads with it; the outfit stays in this tab). With none saved, a link to set
   * one up. Idempotent; refreshed at each arrange.
   */
  addModelPicker(app) {
    const { doc } = this;
    const bar = app.querySelector(".ns-inputbar");
    if (!bar || !bar.parentNode) return;
    let row = app.querySelector(".ask-ai");
    if (!row) {
      row = doc.createElement("div");
      row.className = "ask-ai";
      row.innerHTML = `<label class="ask-ai__l" for="ask-ai-pick">AI</label><select id="ask-ai-pick" class="ask-ai__pick"></select><a class="ask-ai__set" href="ai.html">Your AI setups</a>`;
      bar.parentNode.insertBefore(row, bar);
      row.querySelector("select").addEventListener("change", (e) => this.useProfile(e.target.value));
    }
    const pick = row.querySelector("select");
    const rt = doc.getElementById("ns-profile");
    const opts = rt ? [...rt.options].filter((o) => o.value) : [];
    pick.innerHTML = "";
    for (const o of opts) {
      const opt = doc.createElement("option");
      opt.value = o.value;
      const effort = EFFORTS.find((e) => e.id && e.id === effortOf(o.value));
      opt.textContent = effort ? o.textContent.replace(/\)$/, `, ${effort.name.split(":")[0].toLowerCase()} effort)`) : o.textContent;
      pick.append(opt);
    }
    const none = !opts.length;
    pick.hidden = none;
    row.querySelector(".ask-ai__l").hidden = none;
    row.querySelector(".ask-ai__set").textContent = none ? "Set up your AI" : "Your AI setups";
    if (!none) pick.value = rt.value && opts.some((o) => o.value === rt.value) ? rt.value : opts[0].value;
  }

  /** Use a saved AI setup: the runtime's Saved setup takes it, then its Save and start. */
  useProfile(id) {
    const rt = this.doc.getElementById("ns-profile");
    const apply = this.doc.getElementById("ns-apply");
    if (!rt || !apply || !id) return false;
    useEffort(effortOf(id));
    rt.value = id;
    rt.dispatchEvent(new this.win.Event("change", { bubbles: true }));
    apply.click();
    return true;
  }

  /** Put MARKS on the runtime's key field, Save and start, message box and Send. Idempotent. */
  markForCheck() {
    for (const [id, mark] of Object.entries(MARKS)) {
      const el = this.doc.getElementById(id);
      if (el && el.getAttribute("data-agent-check") !== mark) el.setAttribute("data-agent-check", mark);
    }
  }

  /**
   * True while the chat has no usable AI provider (the walkthrough answers then). Decided when
   * asked, at each send: the engine's key, else a key saved in this tab now (setupNow), never a
   * copy kept from when the chat loaded.
   */
  keyless() {
    if (!this.engine || !needsKey(this.engine)) return false;
    let setup = null;
    try { setup = this.setupNow ? this.setupNow() : null; } catch { setup = null; }
    return !setupHasKey(setup);
  }

  /**
   * With no AI key, a send from the chat (Send, or Enter in the box) goes to the walkthrough, not
   * to the runtime (which would only open its settings) nor to ux.js's connect line: the listeners
   * sit on #agent-app in the capture phase, so they run before both. Once.
   */
  watchSends(app) {
    if (app.dataset.askNokey === "on") return;
    app.dataset.askNokey = "on";
    const take = (e) => {
      const input = this.doc.getElementById("ns-input");
      const text = input ? String(input.value || "").trim() : "";
      if (text && typedKey(text)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        input.value = "";
        this.keepKeyBack(text);
        return;
      }
      if (text && this.askedPartner(app)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        input.value = "";
        this.hold(text, app);
        return;
      }
      if (!text || !this.keyless()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      e.stopPropagation();
      // one sentence at a time: a send while the last one still plays keeps its words in the box
      if (this.walking) return;
      input.value = "";
      this.answerWithoutKey(text);
    };
    app.addEventListener("click", (e) => {
      const t = e.target;
      if (t && t.closest && t.closest("#ns-send")) take(e);
    }, true);
    app.addEventListener("keydown", (e) => {
      const t = e.target;
      if (!t || t.id !== "ns-input" || e.key !== "Enter" || e.shiftKey || e.isComposing || e.keyCode === 229) return;
      take(e);
    }, true);
  }

  /**
   * A message with a key or a password in it: it is never sent, to the site's script or to any AI,
   * and the runtime never sees it, so no later message repeats it. The chat shows it without the
   * key, and says where a key goes.
   */
  keepKeyBack(text) {
    this.bubble("user", withoutKeys(text));
    this.bubble("bot", KEY_REPLY);
  }

  /**
   * The partner card of the turn that is running, if there is one. The runtime takes a message
   * typed now into that same turn, where a partner may be asked only once: a second question for
   * The Remnant Room would be skipped. So it waits for its own turn (hold).
   *
   * :return: The last card: a question to allow, or the partner's own window. Null without one.
   */
  askedPartner(app) {
    const bar = app.querySelector ? app.querySelector(".ns-inputbar") : null;
    if (!bar || bar.dataset.turnActive !== "true") return null;
    const said = [...this.doc.querySelectorAll("#ns-msgs .ns-msg.user:not(.ask-held), #ns-msgs .ns-consent")];
    const last = said[said.length - 1];
    return last && last.classList.contains("ns-consent") ? last : null;
  }

  /** Keep a message until the running turn ends, and say what the chat is waiting for. */
  hold(text, app) {
    const card = this.askedPartner(app);
    const open = card.querySelector(".ns-consent-actions");
    const here = open ? "Choose a button on the card above" : card.classList.contains("ns-action-window") ? "The shop’s window is still open. Finish there, or close it" : "I am still waiting for the other site’s answer";
    const answer = /^(?:yes|yep|yeah|ok|okay|sure|allow|open|no|nope|cancel|decline|stop)(?: please)?[.!]*$/i.test(text);
    for (const old of this.doc.querySelectorAll("#ns-msgs .ask-held-note")) old.remove();
    if (!answer) {
      this.held.push(text);
      this.bubble("user ask-held", text);
    }
    this.bubble("bot ask-held ask-held-note", answer && open ? `${here}: only a click there counts.` : answer ? `${here}.` : open || card.classList.contains("ns-action-window") ? `${here}. Then I answer this.` : `${here}. Then I answer yours.`);
  }

  /** The turn has ended: send the first message that waited, as its own turn. */
  release() {
    for (const el of this.doc.querySelectorAll("#ns-msgs .ask-held")) el.remove();
    const [text, ...rest] = this.held;
    if (!text) return;
    this.held = rest;
    const input = this.doc.getElementById("ns-input");
    const draft = input ? input.value : "";
    setTimeout(async () => {
      const sent = await this.send(text);
      if (!sent.ok) { if (input && !input.value) input.value = text; return; }
      // what the visitor was typing meanwhile goes back in the box
      if (draft) this.doc.addEventListener("ask:turn", () => { if (!input.value) input.value = draft; }, { once: true });
      for (const later of this.held) this.bubble("user ask-held", later);
    }, 0);
  }

  /** A chat bubble like the runtime's (.ns-msg user|bot), marked as answered here. */
  bubble(cls, text = "") {
    const msgs = this.doc.getElementById("ns-msgs");
    if (!msgs) return null;
    const el = this.doc.createElement("div");
    el.className = `ns-msg ${cls} ask-nokey`;
    if (text) el.textContent = text;
    msgs.append(el);
    this.scrollChat();
    return el;
  }

  /** The chat at its newest line; a reply taller than the chat shows from its top (its steps first). */
  scrollChat() {
    const msgs = this.doc.getElementById("ns-msgs");
    if (!msgs) return;
    const last = msgs.lastElementChild;
    let top = msgs.scrollHeight;
    if (last && typeof last.getBoundingClientRect === "function" && last.offsetHeight > msgs.clientHeight - 16) {
      top = last.getBoundingClientRect().top - msgs.getBoundingClientRect().top + msgs.scrollTop - 8;
    }
    msgs.scrollTop = top;
  }

  /** A finished turn: its reply from the first line when it is taller than the chat, else the newest line. */
  scrollReply() {
    const msgs = this.doc.getElementById("ns-msgs");
    // from the visitor's message, or from the last permission card once it is answered
    const asked = msgs && [...msgs.querySelectorAll(".ns-msg.user, .ns-consent")].at(-1);
    let first = asked && asked.nextElementSibling;
    while (first && !first.offsetHeight) first = first.nextElementSibling;
    if (!first) return;
    const top = first.getBoundingClientRect().top - msgs.getBoundingClientRect().top + msgs.scrollTop - 8;
    msgs.scrollTop = Math.min(top, msgs.scrollHeight);
  }

  /**
   * Open the provider settings below the chat and scroll the sheet so `anchor` (the chat line that
   * says why, or else the settings' own heading) sits just under the sheet's top band. No extra
   * line is added: the chat says why.
   */
  showSettings(anchor = null) {
    const { doc, win } = this;
    const settings = doc.querySelector("#agent-app details.ns-settings");
    if (!settings) return;
    settings.open = true;
    this.peek(false);
    const sheet = doc.getElementById("assistant");
    const target = anchor || settings.querySelector("summary") || settings;
    const go = () => {
      // the chat just took its fixed height: its newest line back in view before measuring
      this.scrollChat();
      if (!sheet || !sheet.hasAttribute("data-open") || typeof target.getBoundingClientRect !== "function") {
        if (typeof target.scrollIntoView === "function") target.scrollIntoView({ block: "nearest" });
        return;
      }
      const top = target.getBoundingClientRect().top - sheet.getBoundingClientRect().top - TOP_BAND_PX;
      if (typeof sheet.scrollBy === "function") sheet.scrollBy({ top, behavior: this.calm() ? "auto" : "smooth" });
      else sheet.scrollTop += top;
    };
    if (typeof win.requestAnimationFrame === "function") win.requestAnimationFrame(() => win.requestAnimationFrame(go)); else go();
  }

  /**
   * Phones: the bottom sheet covers most of the figure, so while the walkthrough changes the look
   * it drops to half height (ask.css [data-peek]), its message box at the bottom and the chat
   * above it, and the whole figure shows above the sheet. Off again when the settings open or the sheet closes.
   */
  peek(on) {
    const { doc, win } = this;
    const sheet = doc.getElementById("assistant");
    if (!sheet || typeof sheet.toggleAttribute !== "function") return;
    const phone = typeof win.matchMedia === "function" && win.matchMedia("(max-width: 1023px)").matches;
    const want = Boolean(on && phone && sheet.hasAttribute("data-open"));
    if (sheet.hasAttribute("data-peek") === want && !want) return;
    sheet.toggleAttribute("data-peek", want);
    if (!want) return;
    // the message box at the bottom of the half sheet, the chat filling the room above it
    const bar = doc.querySelector("#agent-app .ns-inputbar");
    if (bar) sheet.scrollTop += bar.getBoundingClientRect().bottom - sheet.getBoundingClientRect().bottom + 12;
    this.scrollChat();
  }

  /** True when the visitor asked for less movement. */
  calm() {
    try { return Boolean(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { return false; }
  }

  /**
   * Answer a sentence with no AI key: the walkthrough's steps run on the figure, their lines
   * appear one by one, then the reply and NOKEY_NOTE; an unknown sentence gets NOKEY_UNKNOWN with
   * the provider settings open. One sentence at a time.
   *
   * :param text: The visitor's sentence.
   * :return: Promise of {handled, reply, steps} (handled false when the walkthrough did not know it).
   */
  answerWithoutKey(text) {
    if (this.walking) return this.walking;
    this.walking = this.runWithoutKey(text).finally(() => { this.walking = null; });
    return this.walking;
  }

  async runWithoutKey(text) {
    const { doc } = this;
    this.bubble("user", text);
    let sample = null;
    try { sample = await this.loadSample(); } catch (err) { console.error(err); sample = null; }
    let r = null;
    let first = "";
    try {
      if (sample && (!sample.knows || sample.knows(text))) {
        if (sample.ready) first = await sample.ready();
        r = sample.say(text);
      }
    } catch (err) { console.error(err); r = null; }
    if (!r || !r.handled) {
      const line = this.bubble("bot ask-nokey--unknown", NOKEY_UNKNOWN);
      this.showSettings(line);
      return { handled: false, reply: NOKEY_UNKNOWN, steps: [] };
    }
    const box = this.bubble("bot ask-nokey--ran");
    if (!box) return r;
    this.peek(true);
    const steps = (Array.isArray(r.steps) ? r.steps : []).map((s) => ({
      ok: s.ok !== false,
      text: /get_studio_state$/.test(s.tool || "") && s.ok !== false && sample.readStep ? sample.readStep : s.message || s.do || "",
    })).filter((s) => s.text);
    // a refusal's own words come once, as the reply, not again as the last step
    const said = String(r.reply || "").replace(REPLY_LABEL, "");
    while (steps.length && said.startsWith(steps[steps.length - 1].text) && steps[steps.length - 1].ok === false) steps.pop();
    if (first) steps.unshift({ ok: true, text: first });
    // the workshop (js/workshop.js) acts the steps out while they are listed
    this.emit("szugar:ask-walk-start", { text, steps: r.steps || [] });
    const list = doc.createElement("ol");
    list.className = "ask-steps";
    list.setAttribute("aria-label", "What changed");
    // one step says no more than the reply does: the list shows only for two steps or more
    if (steps.length > 1) box.append(list);
    const pause = (ms) => new Promise((res) => setTimeout(res, ms));
    for (const [i, s] of steps.entries()) {
      if (i && !this.calm()) await pause(STEP_MS);
      const li = doc.createElement("li");
      li.className = s.ok ? "ok" : "bad";
      li.textContent = s.text;
      list.append(li);
      this.scrollChat();
    }
    if (steps.length > 1 && !this.calm()) await pause(STEP_MS);
    const reply = doc.createElement("p");
    reply.className = "ask-reply";
    reply.textContent = said;
    // the note once per conversation (New chat clears it with the rest)
    const msgs = doc.getElementById("ns-msgs");
    const noted = Boolean(msgs && msgs.querySelector(".ask-note"));
    const note = doc.createElement("p");
    note.className = "ask-note";
    const link = doc.createElement("button");
    link.type = "button";
    link.className = "ask-link";
    link.textContent = NOKEY_CONNECT;
    link.addEventListener("click", () => this.showSettings());
    note.append(`${NOKEY_NOTE} `, link, ".");
    box.append(reply);
    if (!noted) box.append(note);
    this.scrollChat();
    this.emit("szugar:ask-walkthrough", { text, handled: true, steps: r.steps || [], look: r.look || null });
    return r;
  }

  /**
   * TRY_LINES as chips above the message box (once). With an AI key a chip fills the box and
   * focuses it (it never sends); with no key it runs that sentence through the walkthrough at once.
   */
  addTryLines(app) {
    const { doc } = this;
    const bar = app.querySelector(".ns-inputbar");
    if (!bar || !bar.parentNode || app.querySelector(".ask-try")) return;
    const box = doc.createElement("div");
    box.className = "ask-try";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Try");
    for (const line of [...HELP_LINES, ...START_LINES, ...TRY_LINES]) {
      const b = doc.createElement("button");
      b.type = "button";
      b.className = "ask-try__chip" + (HELP_LINES.includes(line) ? " is-help" : START_LINES.includes(line) ? " is-start" : "");
      b.textContent = line;
      b.addEventListener("click", () => {
        if (this.keyless()) { this.answerWithoutKey(line); return; }
        const input = doc.getElementById("ns-input");
        if (!input) return;
        input.value = line;
        input.dispatchEvent(new this.win.Event("input", { bubbles: true }));
        input.focus();
        // with no key the site's no-key script answers (fallback/), so a chip sends at once
        if (this.engine && this.engine.publisherFundedLLM) doc.getElementById("ns-send")?.click();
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
