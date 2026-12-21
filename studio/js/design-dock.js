// The brief block (UX-PLAN §2.2, BUILD 2C step 4): the textarea "Describe your look", the chip "Try a
// sample brief", "Add photos" (each photo with a "Use for…" field and "Remove"), the privacy line by
// the control, and the inline primary button directly under the textarea: "Create look", or "Edit this
// look" once there is a result. No intent switch, no empty slots, no bottom bar.
//
// What "Create look" does:
//   prepared example (the sample brief, no AI key): "Loading the sample look…" for as long as
//     page.loadSample("capsule") really takes, then Tee + mini on the figure (the capsule, capsule.js);
//     sentences typed afterwards go to the sample
//     walkthrough (sample-walkthrough.js say()), whose steps and reply show under the brief. A sample
//     brief edited materially says so, and the edit is kept (§1 #8).
//   live (a provider is connected): the brief goes to the assistant through window.SZUGAR_ASK.send and is
//     sent; a failure keeps the brief and photos ("The provider didn't answer…").
//   no provider: "Live design needs an AI provider…" with Connect (opens Ask's settings).
// Presentation only: photos are shrunk and kept by App.page (references.js); nothing is sent from
// here except through the assistant the visitor connected. Browser only (view.js starts it).

import { SAMPLE_BRIEF } from "./capsule.js";

export const MAX_PHOTOS = 3;

/** Starting sentences for the assistant, by intent (also read by look-card.js). */
export const PREFILL = Object.freeze({
  create: "Create a new garment: ",
  edit: "Edit this look: ",
  options: "Show me 3 different directions for: ",
  photos: "Design an original garment from my reference photos. From each photo, take: ",
});

export const WORDS = Object.freeze({
  create: "Create look",
  edit: "Edit this look",
  placeholder: "For example: zip on the long sleeves",
  placeholderEdit: "For example: zip on the long sleeves",
  label: "Describe your look",
  labelEdit: "Describe a change",
  sampleLabel: "Sample look · no AI key needed",
  loading: "Loading the sample look…",
  edited: "The sample look uses the sample brief. To design from your words, connect a provider.",
  noProvider: "Live design needs an AI provider. Your brief and photos are kept. Try the sample, or connect a provider.",
  failed: "The provider didn't answer. Your brief is still here. Try again.",
  sending: "Sent to your AI provider. The look appears on the figure when it is ready.",
  empty: "Describe your look first, or try the sample brief.",
  started: "Your look is saved under Your looks. Describe your own, or add photos.",
  /** A step that only read the page (get_studio_state) as the visitor reads it in the step list. */
  readStep: "Checked what you are wearing.",
});

/** Tools that only read the page: their step reads WORDS.readStep in the list. */
const READ_STEP_TOOLS = new Set(["website_get_studio_state", "get_studio_state"]);

/** A DOM element: el("p", {class, text, dataset, onclick, ...attrs}, ...children). */
/**
 * A garment name with each hyphenated word kept on one line ("Long-sleeve wide-leg jumpsuit" never
 * breaks as "wide- / leg"): the hyphenated words in span.nw, the text itself unchanged.
 */
export function keepWords(text) {
  return String(text ?? "").split(/(\S+-\S+)/).filter(Boolean).map((t) => (/-/.test(t) && !/\s/.test(t) ? el("span", { class: "nw", text: t }) : t));
}

export function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

/** True when the visitor asked the system for less movement. */
export function reducedMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Put a starting sentence in the assistant's message box and focus it, the caret at the end.
 * Never sends. Returns false when the assistant has not mounted (no message box yet).
 */
export function prefillChat(text) {
  const input = document.getElementById("ns-input");
  if (!input) {
    // the assistant loads on demand: load it, then fill the box once it is there
    if (window.SZUGAR_ASK) window.SZUGAR_ASK.ready().then(() => { if (document.getElementById("ns-input")) prefillChat(text); }, () => {});
    return false;
  }
  if (window.UX && window.UX.ask) window.UX.ask.go();
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus({ preventScroll: true });
  try { input.setSelectionRange(text.length, text.length); } catch { /* not a text input */ }
  return true;
}

/** The sentence for an intent: "Edit the <piece>: " when a piece is selected. */
export function prefillFor(intent, st) {
  const sel = st && st.selection;
  if (intent === "edit" && sel && (sel.name || sel.kind)) return `Edit the ${String(sel.name || sel.kind).toLowerCase()}: `;
  return PREFILL[intent] || PREFILL.create;
}

/** Normalised words of a brief, to tell an edited sample brief from the sample (when the page has no isEdited). */
function words(t) { return String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); }

/**
 * What "Create look" does for this brief: "sample" (create the prepared example), "walkthrough" (a
 * sentence for the prepared example already on the figure), "edited" (a sample brief changed, no
 * provider), "live", "noProvider" or "empty".
 */
export function briefRoute({ text, sampleMode = false, sampleActive = false, isEdited = null, sampleBrief = "", provider = false } = {}) {
  const t = String(text || "").trim();
  if (sampleActive && t) return provider && !sampleMode ? "live" : "walkthrough";
  if (sampleMode) {
    if (!t) return "sample";
    const edited = typeof isEdited === "function" ? isEdited(t) : words(t) !== words(sampleBrief);
    if (!edited) return "sample";
    return provider ? "live" : "edited";
  }
  if (!t) return "empty";
  return provider ? "live" : "noProvider";
}

export class DesignDock {
  /**
   * opts.setMsg(node, text, kind), opts.rebuild(container, key, build) (view.js);
   * opts.onCreated(how): the prepared example or a design arrived (Matte first, Compare);
   * opts.transport: {available() -> Promise<boolean>, send(text) -> Promise}, the live path
   * (default: the assistant runtime's message box).
   */
  constructor(page, { setMsg, outfitMsg, rebuild, onCreated, onSample, transport } = {}) {
    this.page = page;
    this.setMsg = setMsg || ((node, text, kind = "") => { node.textContent = text || ""; node.className = `form-msg${kind ? ` ${kind}` : ""}`; });
    // a line about what is on the figure ("Tee + mini: …"): it clears itself once the outfit changes
    this.outfitMsg = outfitMsg || this.setMsg;
    this.rebuild = rebuild;
    this.onCreated = onCreated || (() => {});
    this.onSample = onSample || (() => {});
    this.transport = transport || defaultTransport(page);
    this.busy = 0;
    this.sampleMode = false;
    this.working = false;
    this.sampleBrief = SAMPLE_BRIEF;
    this.walk = null;
  }

  bind() {
    const $ = (id) => document.getElementById(id);
    this.form = $("brief-form");
    this.brief = $("brief");
    this.go = $("brief-go");
    this.msg = $("refs-msg");
    this.file = $("refs-file");
    this.tray = $("refs-tray");
    this.slots = $("tray-slots");
    this.mode = $("brief-mode");
    this.connectRow = $("brief-connect-row");
    this.form.addEventListener("submit", (e) => { e.preventDefault(); this.submit(); });
    // Enter sends, Shift+Enter starts a new line (as in a chat box)
    this.brief.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.submit(); }
    });
    this.brief.addEventListener("input", () => this.renderMode());
    $("brief-sample").addEventListener("click", () => this.fillSample({ focus: true }));
    $("brief-connect").addEventListener("click", () => this.connect());
    $("refs-add").addEventListener("click", () => this.pick());
    $("refs-forget").addEventListener("click", () => {
      const had = this.page.references.count;
      this.page.forgetReferences();
      this.say(had ? "Your photos are forgotten: they are deleted from this tab, with what was read from them." : "There are no photos to forget.", had ? "ok" : "");
      $("refs-add").focus();
    });
    this.file.addEventListener("change", () => {
      const files = [...(this.file.files || [])];
      this.file.value = "";
      if (files.length) this.addFiles(files);
    });
    for (const t of ["dragenter", "dragover"]) this.tray.addEventListener(t, (e) => { e.preventDefault(); this.tray.classList.add("over"); });
    for (const t of ["dragleave", "drop"]) this.tray.addEventListener(t, () => this.tray.classList.remove("over"));
    this.tray.addEventListener("drop", (e) => {
      e.preventDefault();
      const files = [...((e.dataTransfer && e.dataTransfer.files) || [])];
      if (files.length) this.addFiles(files);
    });
    this.slots.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-remove-ref]");
      if (!rm) return;
      const n = Number(rm.dataset.removeRef);
      const r = this.page.removeReference(n);
      this.say(r.ok ? `Photo ${n} removed.${this.page.references.count ? " The photos after it moved up one number." : ""}` : r.reason, r.ok ? "ok" : "bad");
      const left = this.page.references.count;
      const next = left ? this.slots.querySelector(`[data-fk="rmref-${Math.min(n, left)}"]`) : $("refs-add");
      if (next) next.focus();
    });
    this.slots.addEventListener("change", (e) => {
      const use = e.target.closest("[data-use]");
      if (!use) return;
      const n = Number(use.dataset.use);
      const r = typeof this.page.setReferenceRole === "function" ? this.page.setReferenceRole(n, use.value) : this.page.setReferenceCaption(n, use.value);
      if (!r.ok) this.say(r.reason, "bad");
    });
  }

  say(text, kind = "") { this.setMsg(this.msg, text, kind); }

  /** The sample brief in the box, in prepared-example mode (the chip, ?sample=capsule). */
  fillSample({ focus = false } = {}) {
    const put = (text) => {
      this.sampleMode = true;
      this.brief.value = text;
      this.brief.dispatchEvent(new Event("input", { bubbles: true }));
      this.say("");
      this.connectRow.hidden = true;
      this.renderMode();
      this.onSample();
      if (focus) this.go.focus({ preventScroll: true });
    };
    put((this.page.sample && this.page.sample.brief) || this.sampleBrief);
    return Promise.resolve();
  }

  /** "Start your own" (Compare): the brief empties for the visitor's words, Add photos is pointed out. */
  startOwn() {
    this.sampleMode = false;
    this.brief.value = "";
    this.steps([]);
    this.reply("");
    this.say(WORDS.started, "ok");
    this.renderMode();
    const add = document.getElementById("refs-add");
    add.classList.remove("is-flash");
    void add.offsetWidth;
    add.classList.add("is-flash");
    setTimeout(() => add.classList.remove("is-flash"), 1800);
    this.brief.focus();
  }

  /** Ask opens with its settings, where the visitor connects a provider. */
  connect() {
    if (window.SZUGAR_ASK) { window.SZUGAR_ASK.connect(); return; }
    if (window.UX && window.UX.ask) window.UX.ask.go();
    const settings = document.querySelector("#agent-app details.ns-settings, #assistant details.ns-settings");
    if (settings) settings.open = true;
  }

  async submit() {
    if (this.working) return;
    const text = this.brief.value.trim();
    const sample = this.page.sample || null;
    let provider = false;
    try { provider = await this.transport.available(); } catch { provider = false; }
    const route = briefRoute({
      text,
      sampleMode: this.sampleMode,
      sampleActive: !!(sample && sample.active),
      isEdited: sample && typeof sample.isEdited === "function" ? (t) => sample.isEdited(t) : null,
      sampleBrief: (sample && sample.brief) || this.sampleBrief,
      provider,
    });
    this.connectRow.hidden = true;
    if (route === "empty") { this.say(WORDS.empty, "bad"); this.brief.focus(); return; }
    if (route === "sample") return this.createSample();
    if (route === "walkthrough") return this.walkthrough(text);
    if (route === "edited") { this.say(WORDS.edited, "bad"); this.connectRow.hidden = false; return; }
    if (route === "noProvider") { this.say(WORDS.noProvider, "bad"); this.connectRow.hidden = false; return; }
    return this.live(text);
  }

  /** The prepared example: the message stays only as long as the build really takes. */
  async createSample({fitting=false}={}) {
    if (typeof this.page.loadSample !== "function") {
      // a page without the prepared example (older app.js): the ready-made look stands in
      this.say(WORDS.noProvider, "bad");
      this.connectRow.hidden = false;
      return;
    }
    this.working = true;
    this.go.setAttribute("aria-busy", "true");
    this.say(WORDS.loading);
    // On first entry draw the fitting immediately, before the film preset can
    // flash on the mannequin. An explicitly requested rebuild shows progress.
    if (!fitting) await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    let r;
    try { r = this.page.loadSample("capsule",{fitting}); } catch (err) { console.error(err); r = { ok: false, reason: WORDS.failed }; }
    this.working = false;
    this.go.removeAttribute("aria-busy");
    if (!r || !r.ok) { this.say((r && r.reason) || WORDS.failed, "bad"); return; }
    this.sampleMode = true;
    this.brief.value = "";
    this.outfitMsg(this.msg, r.message || "", "ok");
    this.steps([]);
    this.reply("");
    this.renderMode();
    this.onCreated("sample");
  }

  /** A sentence for the prepared example on the figure (sample-walkthrough.js). */
  async walkthrough(text) {
    if (!this.walk) {
      try {
        const mod = await import("./sample-walkthrough.js");
        this.walk = mod.sampleFor ? mod.sampleFor(this.page) : mod.createSample(this.page, {});
      } catch { this.walk = { say: () => ({ handled: false, reply: WORDS.edited, steps: [] }) }; }
    }
    let r;
    try { r = this.walk.say(text) || {}; } catch (err) { console.error(err); r = { handled: false, reply: WORDS.failed, steps: [] }; }
    this.steps(Array.isArray(r.steps) ? r.steps : []);
    this.reply(r.reply || "");
    if (r.handled) { this.brief.value = ""; this.say(""); this.renderMode(); this.onCreated("walkthrough"); }
    else this.say("");
  }

  /** The live path: the brief goes to the visitor's AI provider through the assistant. */
  async live(text) {
    const intent = this.hasResult() ? "edit" : "create";
    if (typeof this.page.setDesignIntent === "function") this.page.setDesignIntent(intent);
    this.working = true;
    this.go.setAttribute("aria-busy", "true");
    this.say(WORDS.sending);
    try {
      const out = await this.transport.send(`${PREFILL[intent]}${text}`);
      this.sampleMode = false;
      if (out && out.look) { this.brief.value = ""; this.say(""); this.onCreated("live"); }
      else this.say("");
    } catch (err) {
      if (err) console.warn(err);
      this.say(WORDS.failed, "bad");
    } finally {
      this.working = false;
      this.go.removeAttribute("aria-busy");
      this.renderMode();
    }
  }

  steps(list) {
    const box = document.getElementById("brief-steps");
    const words = (s) => (READ_STEP_TOOLS.has(s.tool) && s.ok !== false ? WORDS.readStep : s.message || s.do || "");
    box.replaceChildren(...list.map((s) => el("li", { class: s.ok === false ? "bad" : "ok", text: words(s) })));
    box.hidden = !list.length;
  }

  reply(text) {
    document.getElementById("brief-reply-text").textContent = text || "";
    document.getElementById("brief-reply").hidden = !text;
  }

  /** A designed look or the prepared example is on the figure. */
  hasResult() {
    if (this.page.sample && this.page.sample.active) return true;
    const cur = typeof this.page.currentLook === "function" ? this.page.currentLook() : null;
    const look = cur && cur.look && cur.look.id ? this.page.looks.find((l) => l.id === cur.look.id) : null;
    return !!(look && look.mode !== "preset");
  }

  renderMode() {
    if (!this.brief) return;
    const active = !!(this.page.sample && this.page.sample.active);
    const result = this.hasResult();
    // before Create the label says no key is needed; after it the status line says "Sample look"
    this.mode.hidden = !this.sampleMode || active;
    document.getElementById("brief-sample").hidden = active;
    // a look reopened from Your looks says so here too, as the look card does (judge R3)
    let saved = null;
    if (typeof this.page.status === "function") { try { const s = this.page.status(); if (s && s.saved && s.text) saved = s.text; } catch { /* the sample words */ } }
    const modeText = saved || WORDS.sampleLabel;
    if (this.mode.textContent !== modeText) this.mode.textContent = modeText;
    const label = result ? WORDS.edit : WORDS.create;
    if (this.go.textContent !== label) this.go.textContent = label;
    const ph = result ? WORDS.placeholderEdit : WORDS.placeholder;
    if (this.brief.placeholder !== ph) this.brief.placeholder = ph;
    const head = document.getElementById("dock-h");
    const words = result ? WORDS.labelEdit : WORDS.label;
    if (head && head.textContent !== words) head.textContent = words;
  }

  pick() {
    if (this.page.references.count >= MAX_PHOTOS) { this.say(`At most ${MAX_PHOTOS} photos. Remove one first.`, "bad"); return; }
    this.file.click();
  }

  /** Add photos in order until there are three; the rest are refused with a message. */
  async addFiles(files) {
    const images = files.filter((f) => !f.type || f.type.startsWith("image/"));
    const notImages = files.length - images.length;
    let added = 0;
    let refused = "";
    this.busy += 1;
    this.say("Adding your photos… they stay in this tab.");
    try {
      for (const f of images) {
        if (this.page.references.count >= MAX_PHOTOS) { refused = `At most ${MAX_PHOTOS} photos. Remove one first.`; break; }
        const r = await this.page.addReference(f);
        if (r.ok) added += 1; else { refused = r.reason; if (r.field === "photo" && /At most/.test(r.reason)) break; }
      }
    } catch (err) {
      console.error(err);
      refused = "That photo could not be read. Try a JPEG or PNG.";
    } finally { this.busy -= 1; }
    const parts = [];
    if (added) parts.push(`${added === 1 ? "Photo" : `${added} photos`} added.`);
    if (refused) parts.push(refused);
    if (notImages) parts.push(`${notImages === 1 ? "One file is" : `${notImages} files are`} not a photo.`);
    this.say(parts.join(" ") || "Nothing was added.", refused || notImages ? "bad" : "ok");
  }

  render(st) {
    if (!this.slots) return;
    const thumbs = this.page.referenceThumbnails();
    const r = st.references || { count: 0 };
    const items = (r.items || []);
    const roleOf = (n, t) => {
      const it = items.find((x) => x.n === n);
      return (it && typeof it.role === "string" ? it.role : null) ?? t.role ?? t.caption ?? "";
    };
    const key = JSON.stringify(thumbs.map((t) => [t.n, t.dataUrl.length, t.dataUrl.slice(-24), roleOf(t.n, t)]));
    const build = () => thumbs.map((t) => el("li", { class: "ref-item", id: `ref-slot-${t.n}`, dataset: { n: t.n } },
      el("img", { class: "ref-thumb", src: t.dataUrl, alt: `Photo ${t.n}`, width: 56, height: 56, decoding: "async" }),
      el("label", { class: "ref-role" },
        el("span", { class: "sr-only", text: `Use photo ${t.n} for` }),
        el("input", { type: "text", maxlength: "80", placeholder: "Use for…", value: roleOf(t.n, t), dataset: { use: t.n, fk: `use-${t.n}` } })),
      el("button", { type: "button", class: "ref-rm linklike", dataset: { removeRef: t.n, fk: `rmref-${t.n}` }, "aria-label": `Remove photo ${t.n}`, text: "Remove" })));
    if (this.rebuild) this.rebuild(this.slots, key, build);
    else this.slots.replaceChildren(...build());
    this.slots.hidden = !thumbs.length;
    document.getElementById("refs-forget").hidden = !thumbs.length;
    const add = document.getElementById("refs-add");
    add.disabled = thumbs.length >= MAX_PHOTOS;
    add.textContent = thumbs.length ? "Add another" : "Add photos";
    // what the AI model could do with them: said only when it matters
    const vision = document.getElementById("refs-vision");
    let text = "";
    if (r.vision === "unsupported") text = r.message || "Your AI model can't see images; say what you like in each photo.";
    else if (r.vision === "error") text = "The photos could not be read just now. Say what you like in each photo, or try again.";
    vision.textContent = text;
    vision.hidden = !text;
    this.renderMode();
  }
}

/**
 * The live path through the assistant (window.SZUGAR_ASK, installed by site.js / ask-panel.js; the
 * runtime itself loads only when needed): available() is true when a provider is set up; send(text)
 * hands the brief to the assistant, then resolves when a new look reaches the figure or the turn
 * ends, and rejects on the assistant's refusal or error, or after 3 min.
 */
export function defaultTransport(page) {
  const ask = () => (typeof window !== "undefined" && window.SZUGAR_ASK) || null;
  return {
    async available() {
      const a = ask();
      if (!a) return false;
      try { return !!(await a.hasProvider()); } catch { return false; }
    },
    async send(text) {
      const a = ask();
      if (!a) throw new Error("no assistant");
      const before = page.lookId || null;
      const r = await a.send(text);
      if (!r || !r.ok) throw new Error((r && r.reason) || "failed");
      return new Promise((resolve, reject) => {
        let done = false;
        const finish = (fn, v) => { if (done) return; done = true; off(); clearTimeout(timer); fn(v); };
        const off = page.onChange(() => { if (page.lookId && page.lookId !== before) finish(resolve, { look: page.lookId }); });
        const timer = setTimeout(() => finish(reject, new Error("timeout")), 180000);
        Promise.resolve(r.done).then((reply) => {
          if (page.lookId && page.lookId !== before) finish(resolve, { look: page.lookId });
          else if (reply && reply.error) finish(reject, new Error("provider error"));
          else finish(resolve, { reply: reply ? reply.text : "" });
        }, (err) => finish(reject, err));
      });
    },
  };
}
