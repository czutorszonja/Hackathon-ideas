// Pictures and voice in the chat: two small buttons in the message box.
//
// Pictures: up to three, added with the picture button, dropped anywhere on the page or pasted. They
// are the page's reference photos (references.js): shrunk here, kept in this tab, and read by the
// visitor's own AI when it designs (website_start_design). The message itself carries only a short
// note that they are there, so the site's no-key script never receives a picture.
//
// Voice: the browser's own speech recognition writes into the message box. Nothing is sent until
// the visitor presses Send, and this site never receives the sound.
import { el } from "./dom.js";
import { MAX_REFS } from "./references.js";
import { PICTURE_ONLY, hasPictureNote, pictureNote, withoutPictureNote } from "./picture-note.js";

/** The words of a recognition event's results: {done, now}, what is settled and what may still change. */
export function heard(results) {
  let done = "", now = "";
  for (const r of results) { if (r.isFinal) done += r[0].transcript; else now += r[0].transcript; }
  return { done: done.trim(), now: now.trim() };
}
/** The visitor's own English when they have one (the assistant's words are English), else their language. */
export const speechLanguage = (nav) => [...((nav && nav.languages) || [])].find((l) => /^en\b/i.test(l)) || (nav && nav.language) || "en-GB";

const VOICE_WHY = {
  "not-allowed": "The microphone is blocked. Allow it for this site in your browser's address bar, then press the microphone again.",
  "service-not-allowed": "This browser does not allow voice typing here. Your keyboard's own microphone key works too.",
  "audio-capture": "No microphone was found.",
  network: "Voice typing needs the internet. Try again in a moment.",
  "language-not-supported": "This browser cannot type your language by voice.",
};
const NO_VOICE = "This browser has no voice typing. It works in Chrome, Edge and Safari.";
const SENT_KEY = "szugar-refs-sent";

export class ChatTools {
  constructor(page, { win = globalThis.window } = {}) {
    this.page = page;
    this.win = win;
    this.doc = win.document;
    this.sent = new Set(); // the pictures an earlier message carried (their hashes)
    try { this.sent = new Set(JSON.parse(win.sessionStorage.getItem(SENT_KEY) || "[]")); } catch { /* a fresh tab */ }
    this.speech = null;
  }

  refs() { return this.page.references.refs; }
  waiting() { return this.refs().filter((r) => !this.sent.has(r.hash)); }

  /** Put the tools in the message box, once: what waits to be sent on top, the buttons below. */
  install(app) {
    const { doc } = this;
    const bar = app.querySelector(".ns-inputbar"), box = doc.getElementById("ns-input"), log = doc.getElementById("ns-msgs");
    if (!bar || !box || doc.getElementById("ask-tools")) return;
    this.box = box;
    this.file = el("input", { type: "file", accept: "image/*", multiple: true, hidden: true, id: "ask-picture-file", "aria-label": "Reference pictures" });
    this.add = el("button", { type: "button", id: "ask-picture", class: "ask-tool", title: "Add a picture" }, icon("picture"), el("span", { text: "Add a picture" }));
    this.speak = el("button", { type: "button", id: "ask-voice", class: "ask-tool", title: "Speak", "aria-pressed": "false" }, icon("voice"), el("span", { text: "Speak" }));
    this.tray = el("ul", { class: "ask-tray", id: "ask-tray", "aria-label": "Pictures for your next message", hidden: true });
    this.live = el("p", { class: "ask-live", id: "ask-live", hidden: true });
    this.note = el("p", { class: "ask-note", id: "ask-note", role: "status" });
    bar.prepend(this.tray, this.live, this.note);
    bar.insertBefore(el("span", { class: "ask-tools", id: "ask-tools" }, this.add, this.speak, this.file), bar.querySelector(".ask-ai") || doc.getElementById("ns-send"));
    this.add.addEventListener("click", () => this.file.click());
    this.file.addEventListener("change", () => { this.addFiles([...this.file.files]); this.file.value = ""; });
    this.speak.addEventListener("click", () => (this.speech ? this.stop() : this.listen()));
    this.tray.addEventListener("click", (e) => {
      const b = e.target.closest("[data-drop-picture]");
      if (!b) return;
      this.page.removeReference(Number(b.dataset.dropPicture));
      this.say("");
      this.render();
      box.focus();
    });
    box.addEventListener("paste", (e) => {
      const files = pictures(e.clipboardData);
      if (files.length) { e.preventDefault(); this.addFiles(files); }
    });
    this.watchDrops();
    if (log && this.win.MutationObserver) {
      new this.win.MutationObserver((changes) => {
        for (const n of changes.flatMap((c) => [...c.addedNodes])) if (n.matches && n.matches(".ns-msg.user")) this.dress(n);
      }).observe(log, { childList: true });
    }
    this.page.onChange(() => this.sayVision());
    this.render();
  }

  /** The visitor's own AI could not read the pictures: said here, whatever it writes in its answer. */
  sayVision() {
    const { vision, refusedKey } = this.page.references;
    if (vision === this.seen) return;
    this.seen = vision;
    if (vision === "unsupported" && refusedKey) this.say("The AI model you chose cannot read pictures. Pick another one under the message box, or say what you like in them.", true);
    if (vision === "error") this.say("Your AI could not read the pictures just now. Try again, or say what you like in them.", true);
  }

  say(text, bad = false) {
    if (!this.note) return;
    this.note.textContent = text;
    this.note.classList.toggle("bad", bad);
  }

  // ---------- pictures ----------
  /** A picture let go anywhere on the page goes to the chat (and never opens in the tab instead of the site). */
  watchDrops() {
    const { doc, win } = this;
    const sheet = doc.getElementById("assistant");
    const over = el("p", { class: "ask-drop", hidden: true, "aria-hidden": "true", text: "Drop your picture here" });
    sheet.append(over);
    const files = (e) => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
    let timer = 0;
    doc.addEventListener("dragover", (e) => {
      if (!files(e)) return;
      e.preventDefault();
      over.hidden = false;
      clearTimeout(timer);
      timer = win.setTimeout(() => { over.hidden = true; }, 300); // dragged out again
    });
    doc.addEventListener("drop", (e) => {
      if (!files(e)) return;
      e.preventDefault();
      over.hidden = true;
      clearTimeout(timer);
      const found = pictures(e.dataTransfer);
      if (!sheet.hasAttribute("data-open")) win.SZUGAR_ASK?.open();
      if (found.length) this.addFiles(found); else this.say("That is not a picture. A JPEG, PNG or WebP works.", true);
    });
  }

  async addFiles(files) {
    this.say("");
    for (const f of files.slice(0, MAX_REFS)) {
      // a new picture takes the place of the oldest one that has been sent
      if (this.refs().length >= MAX_REFS) {
        const old = this.refs().find((r) => this.sent.has(r.hash));
        if (!old) { this.say(`${MAX_REFS} pictures fit in one message. Remove one to add another.`, true); break; }
        this.page.removeReference(old.n);
      }
      const r = await this.page.addReference(f);
      if (!r.ok) this.say(/already/.test(r.reason) ? "That picture is here already." : r.reason, true);
    }
    if (files.length > MAX_REFS) this.say(`Only the first ${MAX_REFS} were added.`, true);
    this.render();
    if (this.waiting().length) this.box.focus();
  }

  render() {
    if (!this.tray) return;
    const rows = this.waiting();
    this.tray.hidden = !rows.length;
    this.tray.replaceChildren(...rows.map((r) => el("li", {},
      el("img", { src: r.dataUrl, alt: `Reference picture ${r.n}`, width: 56, height: 56 }),
      el("button", { type: "button", dataset: { dropPicture: r.n }, "aria-label": `Remove picture ${r.n}`, text: "×" }))));
    if (rows.length && !this.note.textContent) this.say("Say what you like about it: “this neckline, but shorter and in green”.");
    if (!rows.length && /^Say what you like/.test(this.note.textContent)) this.say("");
  }

  /** At Send: the pictures that wait go with this message. */
  beforeSend() {
    this.stop();
    const rows = this.waiting();
    if (!rows.length || !this.box) return;
    const text = this.box.value.trim() || PICTURE_ONLY;
    this.box.value = `${text} ${pictureNote(rows.map((r) => r.n))}`;
    this.going = rows.map((r) => r.dataUrl);
    for (const r of rows) this.sent.add(r.hash);
    try { this.win.sessionStorage.setItem(SENT_KEY, JSON.stringify([...this.sent].slice(-12))); } catch { /* this tab keeps nothing */ }
    this.say("");
    this.render();
  }

  /** A visitor's bubble shows the pictures themselves, not the note about them. */
  dress(bubble) {
    if (!hasPictureNote(bubble.textContent)) return;
    bubble.textContent = withoutPictureNote(bubble.textContent);
    if (!this.going) return;
    bubble.prepend(el("span", { class: "ask-sent" }, ...this.going.map((src, i) => el("img", { src, alt: `Your picture ${i + 1}`, width: 72, height: 72 }))));
    this.going = null;
  }

  // ---------- voice ----------
  listen() {
    const { win, box } = this;
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) { this.say(NO_VOICE, true); return; }
    const rec = new Rec();
    rec.lang = speechLanguage(win.navigator);
    rec.continuous = true;
    rec.interimResults = true;
    const before = box.value.trim();
    rec.onresult = (e) => {
      const { done, now } = heard(e.results);
      const words = [before, done, now].filter(Boolean).join(" ");
      box.value = words;
      box.dispatchEvent(new win.Event("input", { bubbles: true }));
      this.live.textContent = words;
      box.scrollLeft = box.scrollWidth;
    };
    rec.onerror = (e) => { if (e.error !== "no-speech" && e.error !== "aborted") this.say(VOICE_WHY[e.error] || "Voice typing stopped. Press the microphone to try again.", true); };
    rec.onend = () => { if (this.speech === rec) this.stop(); };
    try { rec.start(); } catch { this.say("Voice typing could not start. Press the microphone to try again.", true); return; }
    this.speech = rec;
    this.say("Listening. Your browser turns your voice into words; this site never gets the sound.");
    this.live.textContent = before || "Say what you would like to wear…";
    this.live.hidden = false;
    this.speak.setAttribute("aria-pressed", "true");
    this.speak.lastChild.textContent = "Stop";
  }

  stop() {
    const rec = this.speech;
    if (!rec) return;
    this.speech = null;
    try { rec.stop(); } catch { /* ended already */ }
    // words that arrive after Send belong to the message that went
    rec.onresult = null;
    this.live.hidden = true;
    this.speak.setAttribute("aria-pressed", "false");
    this.speak.lastChild.textContent = "Speak";
    if (/^Listening/.test(this.note.textContent)) this.say("");
    this.box.focus();
  }
}

/** The picture files of a drop or a paste. */
function pictures(transfer) {
  return [...((transfer && transfer.files) || [])].filter((f) => /^image\//.test(f.type) || (!f.type && /\.(jpe?g|png|webp|heic|avif)$/i.test(f.name)));
}

function icon(kind) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [k, v] of Object.entries({ viewBox: "0 0 20 20", width: 18, height: 18, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "aria-hidden": "true" })) s.setAttribute(k, v);
  const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
  p.setAttribute("d", kind === "voice"
    ? "M10 2.5a2.5 2.5 0 0 0-2.5 2.5v4.5a2.5 2.5 0 0 0 5 0V5A2.5 2.5 0 0 0 10 2.5zM4.8 9.3a5.2 5.2 0 0 0 10.4 0M10 14.5v3M7.5 17.5h5"
    : "M2.8 4h14.4v12H2.8zM2.8 13.2l4.2-4 3.6 3.4 2.4-2.2 4.2 3.8M12.9 7.4h.01");
  s.append(p);
  return s;
}
