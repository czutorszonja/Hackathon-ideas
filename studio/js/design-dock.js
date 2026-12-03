// The design dock (final plan sections 6 to 8): the reference tray (three numbered photos with
// captions, Remove, Forget photos, drag and drop, where the photos go, what the AI model could
// see) and the New look / Edit this look / Options control. Presentation only: the photos are
// shrunk and kept by App.page (references.js); this module never sends anything. The control and
// "Design from my photos" put a starting sentence in the assistant's message box (#ns-input) and
// focus it; the visitor finishes it and sends it, nothing is sent automatically.
// Browser only (view.js starts it).

import { MODULES } from "./garments/index.js";

export const MAX_PHOTOS = 3;

/** Starting sentences for the assistant's message box, by intent. */
export const PREFILL = Object.freeze({
  create: "Create a new garment: ",
  edit: "Edit this look: ",
  options: "Show me 3 different directions for: ",
  photos: "Design an original garment from my reference photos. From each photo, take: ",
});

/** A DOM element: el("p", {class, text, dataset, onclick, ...attrs}, ...children). */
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
  if (!input) return false;
  if (window.UX) window.UX.reveal(input, { block: "end" });
  input.value = text;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.focus({ preventScroll: !!window.UX });
  try { input.setSelectionRange(text.length, text.length); } catch { /* not a text input */ }
  return true;
}

/** The sentence for an intent: "Edit the <piece>: " when a piece is selected. */
export function prefillFor(intent, st) {
  const sel = st && st.selection;
  if (intent === "edit" && sel && (sel.kind || sel.name)) return `Edit the ${String(MODULES[sel.kind] ? MODULES[sel.kind].label : sel.name).toLowerCase()}: `;
  return PREFILL[intent] || PREFILL.create;
}

const NOT_MOUNTED = "The assistant is not connected yet. Choose an AI provider in its Settings (Ask the SZUGAR studio, below), then tell it what to design.";

export class DesignDock {
  constructor(page, { setMsg, rebuild } = {}) {
    this.page = page;
    this.setMsg = setMsg || ((node, text, kind = "") => { node.textContent = text || ""; node.className = `form-msg${kind ? ` ${kind}` : ""}`; });
    this.rebuild = rebuild;
    this.busy = 0;
  }

  bind() {
    const $ = (id) => document.getElementById(id);
    this.msg = $("refs-msg");
    this.file = $("refs-file");
    this.tray = $("refs-tray");
    this.slots = $("tray-slots");
    // New look / Edit this look / Options: sets the page's intent and starts the sentence
    document.querySelector("#design-dock .intent").addEventListener("click", (e) => {
      const b = e.target.closest("[data-intent]");
      if (b) this.startIntent(b.dataset.intent);
    });
    $("refs-add").addEventListener("click", () => this.pick());
    $("refs-design").addEventListener("click", () => {
      this.page.setDesignIntent("create");
      if (!prefillChat(PREFILL.photos)) { this.say(NOT_MOUNTED); this.reachAssistant(); return; }
      this.say(this.page.references.count ? "" : "Add up to 3 photos first, or describe what you like in words.");
    });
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
    // drag and drop anywhere on the tray
    for (const t of ["dragenter", "dragover"]) this.tray.addEventListener(t, (e) => { e.preventDefault(); this.tray.classList.add("over"); });
    for (const t of ["dragleave", "drop"]) this.tray.addEventListener(t, () => this.tray.classList.remove("over"));
    this.tray.addEventListener("drop", (e) => {
      e.preventDefault();
      const files = [...((e.dataTransfer && e.dataTransfer.files) || [])];
      if (files.length) this.addFiles(files);
    });
    this.slots.addEventListener("click", (e) => {
      const rm = e.target.closest("[data-remove-ref]");
      if (rm) {
        const n = Number(rm.dataset.removeRef);
        const r = this.page.removeReference(n);
        this.say(r.ok ? `Photo ${n} removed.${this.page.references.count ? " The photos after it moved up one number." : ""}` : r.reason, r.ok ? "ok" : "bad");
        const left = this.page.references.count;
        const next = left ? this.slots.querySelector(`[data-fk="rmref-${Math.min(n, left)}"]`) : document.getElementById("refs-add");
        if (next) next.focus();
        return;
      }
      if (e.target.closest("[data-add-ref]")) this.pick();
    });
    this.slots.addEventListener("change", (e) => {
      const cap = e.target.closest("[data-caption]");
      if (!cap) return;
      const r = this.page.setReferenceCaption(Number(cap.dataset.caption), cap.value);
      if (!r.ok) this.say(r.reason, "bad");
    });
  }

  /** The control's buttons: the page's intent, then the starting sentence in the message box. */
  startIntent(intent) {
    const r = this.page.setDesignIntent(intent);
    if (!r.ok) { this.say(r.reason, "bad"); return; }
    if (!prefillChat(prefillFor(intent, this.page.getState()))) { this.say(NOT_MOUNTED); this.reachAssistant(); }
    else this.say("");
  }

  /** With no message box yet, the assistant's own status line says what to do. */
  reachAssistant() {
    const s = document.getElementById("assistant-status");
    if (s && window.UX) window.UX.reveal(s, { block: "start" });
  }

  pick() {
    if (this.page.references.count >= MAX_PHOTOS) { this.say(`At most ${MAX_PHOTOS} reference photos. Remove one first.`, "bad"); return; }
    this.file.click();
  }

  say(text, kind = "") { this.setMsg(this.msg, text, kind); }

  /** Add photos in order until the tray holds three; the rest are refused with a message. */
  async addFiles(files) {
    const images = files.filter((f) => !f.type || f.type.startsWith("image/"));
    const notImages = files.length - images.length;
    let added = 0;
    let refused = "";
    this.busy += 1;
    this.say("Adding your photos… they stay in this tab.");
    try {
      for (const f of images) {
        if (this.page.references.count >= MAX_PHOTOS) { refused = `At most ${MAX_PHOTOS} reference photos. Remove one first.`; break; }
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
    const thumbs = this.page.referenceThumbnails();
    const r = st.references || { count: 0 };
    for (const b of document.querySelectorAll("#design-dock [data-intent]")) b.setAttribute("aria-pressed", String(b.dataset.intent === st.designIntent));
    const key = JSON.stringify(thumbs.map((t) => [t.n, t.dataUrl.length, t.dataUrl.slice(-24), t.caption]));
    const build = () => Array.from({ length: MAX_PHOTOS }, (_, i) => {
      const n = i + 1;
      const t = thumbs.find((x) => x.n === n);
      if (!t) {
        return el("li", { class: "slot is-empty", id: `ref-slot-${n}`, dataset: { n } },
          el("button", { type: "button", class: "slot-add", dataset: { addRef: n, fk: `addref-${n}` }, "aria-label": `Add a reference photo (slot ${n} of ${MAX_PHOTOS})` },
            el("span", { class: "slot-n", "aria-hidden": "true", text: String(n) }),
            el("span", { class: "slot-add-text", text: n === thumbs.length + 1 ? "Add a photo" : "Empty" })));
      }
      return el("li", { class: "slot", id: `ref-slot-${n}`, dataset: { n } },
        el("figure", { class: "slot-fig" },
          el("img", { class: "slot-img", src: t.dataUrl, alt: `Reference photo ${n}`, width: t.w || 72, height: t.h || 72, decoding: "async" }),
          el("span", { class: "slot-n", "aria-hidden": "true", text: String(n) })),
        el("label", { class: "slot-cap" },
          el("span", { class: "sr-only", text: `What do you like in photo ${n}?` }),
          el("input", { type: "text", maxlength: "120", placeholder: "What do you like here?", value: t.caption || "", dataset: { caption: n, fk: `cap-${n}` } })),
        el("button", { type: "button", class: "slot-rm linklike", dataset: { removeRef: n, fk: `rmref-${n}` }, "aria-label": `Remove photo ${n}`, text: "Remove" }));
    });
    if (this.rebuild) this.rebuild(this.slots, key, build);
    else this.slots.replaceChildren(...build());
    document.getElementById("refs-forget").hidden = !thumbs.length;
    document.getElementById("refs-add").disabled = thumbs.length >= MAX_PHOTOS;
    document.getElementById("refs-add").textContent = thumbs.length ? "Add another" : "Add photos";
    // what the AI model could do with them
    const vision = document.getElementById("refs-vision");
    let text = "";
    let cls = "tray-vision";
    if (r.vision === "unsupported") { text = r.message || "Your AI model can't see images; describe what you like in each photo, or add a caption."; cls += " warn"; }
    else if (r.vision === "error") { text = "The photos could not be read just now. Describe what you like in each photo, or try again."; cls += " warn"; }
    else if (r.count && r.analysed) text = `Read by your AI model: what is distinctive in ${r.count === 1 ? "the photo" : `each of the ${r.count} photos`} is ready for the next design.`;
    else if (r.count) text = "Your photos are read when you ask the assistant for a design from them. Captions tell it what you like in each one.";
    else text = "Add up to 3 photos of garments you like, or just describe what you want to the assistant.";
    vision.textContent = text;
    vision.className = cls;
  }
}
