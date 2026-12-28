// History: every chat is kept in this browser with the design it made, so a visitor can leave, come
// back, carry on, download the patterns again, or delete it. One entry is one chat: what was said
// (with the cards the assistant showed) and the page's own snapshot of the work (app.js snapshot():
// size, pieces, cloth). Nothing here is sent anywhere, and no picture and no AI key is kept.
//
//   HistoryStore   the entries in localStorage, one key each, the newest MAX_CHATS of them
//   HistoryPanel   keeps the open chat's entry up to date, brings it back after a reload, and draws
//                  the History tab (#history)
//
// The runtime keeps a chat only in memory (engine.history). Its turns are read after each answer and
// put back when a chat is opened again, so the agents remember what was said.
import { el } from "./dom.js";
import { lookName } from "./look-card.js";
import { withoutPictureNote } from "./picture-note.js";

const PREFIX = "szugar-chat-v1:";
const NOW_KEY = "szugar-chat-now"; // sessionStorage: the chat this tab is in
export const MAX_CHATS = 30;
/** How many turns the runtime itself remembers (engine.js). */
const ENGINE_TURNS = 24;
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** What a turn shows: {who, text, card} from the runtime's {role, content}, or null for a turn no one sees. */
export function readTurn(turn) {
  let text = String((turn && turn.content) || "");
  if (/^Browser action receipts \(/.test(text)) return null;
  let card = null;
  text = text.replace(/\n*CRUSE presentation turn: \S+\n```cruse-ui\n([\s\S]*?)\n```\s*$/, (_, json) => {
    try { card = JSON.parse(json); } catch { card = null; }
    return "";
  }).replace(/\n*CRUSE interaction: \{[\s\S]*\}\s*$/, "");
  const user = turn.role === "user";
  text = (user ? withoutPictureNote(text) : text).trim();
  return text || card ? { who: user ? "user" : "bot", text, card } : null;
}

/** An entry's name: the visitor's first words, else what is worn. */
export function titleOf(turns, look = "") {
  const first = (turns || []).map(readTurn).find((t) => t && t.who === "user" && t.text);
  if (!first) return look || "New chat";
  const t = first.text.replace(/\s+/g, " ");
  if (t.length <= 70) return t;
  return `${t.slice(0, 70).replace(/\s+\S*$/, "")}…`;
}

/** "Today, 14:20", "Yesterday, 09:05", "23 Dec, 18:00". */
export function whenOf(at, now = Date.now()) {
  const d = new Date(at), day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((day(new Date(now)) - day(d)) / 864e5);
  const time = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  const date = days === 0 ? "Today" : days === 1 ? "Yesterday" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(d.getFullYear() === new Date(now).getFullYear() ? {} : { year: "numeric" }) });
  return `${date}, ${time}`;
}

export class HistoryStore {
  /** :param storage: localStorage, or null where the browser keeps nothing. */
  constructor(storage) { this.storage = storage; }

  /** The entries, newest first. */
  all() {
    const s = this.storage, out = [];
    if (!s) return out;
    for (let i = 0; i < s.length; i += 1) {
      const k = s.key(i);
      if (k && k.startsWith(PREFIX)) { const r = this.get(k.slice(PREFIX.length)); if (r) out.push(r); }
    }
    return out.sort((a, b) => b.at - a.at);
  }

  get(id) {
    try {
      const r = JSON.parse(this.storage.getItem(PREFIX + id));
      return r && r.id === id && Array.isArray(r.turns) && Number.isFinite(r.at) ? r : null;
    } catch { return null; }
  }

  /** Keep an entry. When the browser is out of room the oldest entries make way. False when it cannot be kept. */
  save(entry) {
    const s = this.storage;
    if (!s) return false;
    const text = JSON.stringify(entry);
    const others = this.all().filter((x) => x.id !== entry.id);
    for (const old of others.slice(MAX_CHATS - 1)) this.remove(old.id);
    const rest = others.slice(0, MAX_CHATS - 1);
    for (;;) {
      try { s.setItem(PREFIX + entry.id, text); return true; } catch { /* full */ }
      const oldest = rest.pop();
      if (!oldest) return false;
      this.remove(oldest.id);
    }
  }

  remove(id) { try { this.storage.removeItem(PREFIX + id); } catch { /* nothing kept */ } }
}

export class HistoryPanel {
  /**
   * :param page: App.page.
   * :param opts.ask: window.SZUGAR_ASK.
   * :param opts.ctl: () -> the stage controller, for an entry's small picture.
   */
  constructor(page, { ask = null, ctl = () => null, store = null, win = globalThis.window } = {}) {
    this.page = page;
    this.ask = ask;
    this.ctl = ctl;
    this.win = win;
    this.doc = win.document;
    let local = null;
    try { local = win.localStorage; } catch { local = null; }
    this.store = store || new HistoryStore(local);
    this.engine = null;
    this.kept = new WeakSet(); // the runtime's turns that are in the entry already
    this.entry = null; // the chat this tab is in
    this.gone = null; // the last one deleted, for Undo
  }

  $(id) { return this.doc.getElementById(id); }
  now(id) {
    try {
      const s = this.win.sessionStorage;
      if (id === undefined) return s.getItem(NOW_KEY);
      if (id) s.setItem(NOW_KEY, id); else s.removeItem(NOW_KEY);
    } catch { /* this tab keeps nothing */ }
    return id;
  }

  install() {
    const { win, doc } = this;
    this.entry = this.store.get(this.now() || "");
    const ready = (engine) => { if (engine && !this.engine) { this.engine = engine; this.resume(); } };
    win.addEventListener("szugar:ask-ready", (e) => ready(e.detail && e.detail.engine));
    if (this.ask && this.ask._panel) ready(this.ask._panel.engine);
    doc.addEventListener("ask:turn", (e) => { if (!e.detail.active) this.collect(); });
    this.page.onChange(() => this.keepSoon());
    // New chat, in the chat or here: the chat that was open stays in History
    doc.addEventListener("click", (e) => {
      if (e.target.closest && e.target.closest("#ns-newchat") && !this.quiet) this.fresh();
    }, true);
    const box = this.$("history");
    if (box) {
      this.$("history-new").addEventListener("click", () => { this.newChat(); win.location.hash = "#create"; });
      box.addEventListener("click", (e) => this.onClick(e));
    }
    win.addEventListener("szugar:view", (e) => { if (e.detail.panel === "history") { this.keep(); this.render(); } });
    win.addEventListener("pagehide", () => this.keep());
    win.addEventListener("storage", (e) => { if (e.key && e.key.startsWith(PREFIX)) this.render(); });
    if (win.location.hash === "#history") this.render();
  }

  /** True while an answer is being written: the chat cannot be changed under it. */
  busy() {
    const bar = this.doc.querySelector("#agent-app .ns-inputbar");
    return Boolean(bar && bar.dataset.turnActive === "true");
  }

  /** The new turns of the runtime's memory go into this chat's entry. */
  collect() {
    const turns = this.engine ? this.engine.history.filter((t) => !this.kept.has(t)) : [];
    if (!turns.length) return;
    for (const t of turns) this.kept.add(t);
    if (!this.entry) this.start();
    this.entry.turns.push(...turns.map((t) => ({ role: t.role, content: String(t.content || "") })));
    this.entry.at = Date.now();
    this.keep();
  }

  start() {
    this.entry = { id: newId(), at: Date.now(), turns: [], look: "", work: null, thumb: "" };
    this.now(this.entry.id);
  }

  keepSoon() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.keep({ changed: true }), 700);
  }

  /** The entry as it is now, kept: what was said, what is worn, a small picture of it. */
  keep({ changed = false } = {}) {
    clearTimeout(this.timer);
    const { page } = this;
    // an untouched mannequin, or the site's own sample, with nothing said is no chat yet
    if (!this.entry) { if (!changed || !page.modules.length || (page.sample && page.sample.active)) return; this.start(); }
    const e = this.entry;
    // (what a body scan measured stays with its scan, not in the chat's entry)
    const { assemblyUndo, assemblyRedo, stepPieces, scan, useScanBody, ...work } = page.snapshot();
    void [assemblyUndo, assemblyRedo, stepPieces, scan, useScanBody];
    const worn = JSON.stringify([work.modules, work.faces, work.measurements]);
    if (changed && e.worn && e.worn !== worn) e.at = Date.now();
    e.worn = worn;
    e.look = page.modules.length ? lookName(page.outfitName()) : "";
    e.work = work;
    e.title = titleOf(e.turns, e.look);
    this.write();
    if (worn !== this.pictured) this.picture(worn);
  }

  write() {
    const { worn, ...entry } = this.entry;
    void worn;
    const ok = this.store.save(entry);
    if (!ok) this.say("This browser has no room to keep this chat.", "bad");
    if (this.win.location.hash === "#history") this.render();
  }

  /** A small picture of what is worn, taken from the stage when it is there. */
  async picture(worn) {
    const e = this.entry, ctl = this.ctl();
    if (!e || !ctl || typeof ctl.snapshot !== "function" || ctl.isWebGLAvailable === false) return;
    this.pictured = worn;
    if (!this.page.modules.length) { e.thumb = ""; return; }
    try {
      const url = await ctl.snapshot("front");
      const img = new this.win.Image();
      img.src = url;
      await img.decode();
      const c = this.doc.createElement("canvas"), h = 168;
      c.height = h;
      c.width = Math.round(h * 2 / 3);
      const k = Math.max(c.width / img.width, h / img.height);
      c.getContext("2d").drawImage(img, (c.width - img.width * k) / 2, (h - img.height * k) / 2, img.width * k, img.height * k);
      if (this.entry !== e) return;
      e.thumb = c.toDataURL("image/webp", 0.72);
      this.write();
    } catch { /* no picture this time */ }
  }

  // ---------- back into a chat ----------
  /** After a reload the tab's own chat is there again, with its cards; the page brings back the look itself. */
  resume() {
    const e = this.entry;
    if (!e || !e.turns.length || this.engine.history.length) return;
    this.recall(e);
  }

  /** What was said, back in the chat and in the runtime's memory. */
  async recall(entry) {
    const turns = entry.turns.map((t) => ({ role: t.role, content: t.content }));
    this.engine.history = turns.slice(-ENGINE_TURNS);
    for (const t of this.engine.history) this.kept.add(t);
    const box = this.$("ns-msgs");
    if (!box) return;
    const [{ renderPresentation }, { renderMarkdown }] = await Promise.all([import("../runtime/ui.js"), import("../runtime/cruse-render.js")]);
    if (this.entry !== entry) return;
    for (const old of [...box.children].slice(1)) old.remove();
    for (const [i, turn] of turns.entries()) {
      const t = readTurn(turn);
      if (!t) continue;
      if (t.text) {
        const b = el("div", { class: `ns-msg ${t.who}` });
        if (t.who === "bot") renderMarkdown(b, t.text); else b.textContent = t.text;
        box.append(b);
      }
      // a card answers as it did, except one that asks to carry something out: that is asked anew
      if (t.card) renderPresentation(box, { ...t.card, components: (t.card.components || []).filter((c) => c.kind !== "action") }, async (text) => (await this.ask.send(text)).ok, `kept-${i}`);
    }
    box.scrollTop = box.scrollHeight;
  }

  /** Open an entry: its chat, its design and its size. */
  open(id) {
    const entry = this.store.get(id);
    if (!entry) { this.say("That chat is no longer in this browser.", "bad"); this.render(); return false; }
    if (this.entry && this.entry.id === id) return true;
    if (this.busy()) { this.say("Wait until the assistant has finished its answer, then open another chat.", "bad"); return false; }
    this.keep();
    this.clearChat();
    if (entry.work) {
      const r = this.page.restore(entry.work);
      if (!r.ok) { this.say(r.reason, "bad"); return false; }
    }
    clearTimeout(this.timer); // the restored look is this entry's own
    this.entry = entry;
    this.now(id);
    this.pictured = undefined;
    if (this.engine) this.recall(entry); else if (this.ask) this.ask.ready();
    return true;
  }

  /** The runtime's own New chat empties the chat; its press is not a visitor's here. */
  clearChat() {
    this.quiet = true;
    try { this.$("ns-newchat")?.click(); } finally { this.quiet = false; }
    this.page.forgetReferences();
  }

  newChat() {
    if (this.busy()) { this.say("Wait until the assistant has finished its answer, then start a new chat.", "bad"); return; }
    this.clearChat();
    this.fresh();
  }

  /** A new chat starts with a bare mannequin of the same size; the last one waits in History. */
  fresh() {
    this.keep();
    this.entry = null;
    this.now(null);
    this.page.forgetReferences();
    this.page.startBare();
    clearTimeout(this.timer);
    this.pictured = undefined;
  }

  remove(id) {
    if (this.entry && this.entry.id === id) {
      if (this.busy()) { this.say("Wait until the assistant has finished its answer, then delete this chat.", "bad"); return; }
      this.clearChat();
      this.fresh();
    }
    this.gone = this.store.get(id);
    this.store.remove(id);
    this.render();
    this.say("");
    const msg = this.$("history-msg");
    if (msg) msg.append("Chat deleted. ", el("button", { type: "button", class: "linklike", dataset: { undoDelete: "1" }, text: "Undo" }));
  }

  // ---------- the History tab ----------
  say(text, kind = "") {
    const m = this.$("history-msg");
    if (m) { m.textContent = text; m.className = `form-msg${kind ? ` ${kind}` : ""}`; }
  }

  onClick(e) {
    const at = (name) => e.target.closest(`[data-${name}]`);
    const chat = at("open-chat"), pattern = at("chat-patterns"), rm = at("delete-chat"), named = at("open-named");
    if (chat && this.open(chat.dataset.openChat)) this.win.location.hash = "#create";
    if (pattern && this.open(pattern.dataset.chatPatterns)) this.win.location.hash = "#make";
    if (rm) this.remove(rm.dataset.deleteChat);
    if (at("undo-delete") && this.gone) { this.store.save(this.gone); this.gone = null; this.say(""); this.render(); }
    if (named) {
      const r = this.page.assemble({ do: "open", name: named.dataset.openNamed });
      if (r.ok) this.win.location.hash = "#create"; else this.say(r.reason, "bad");
    }
  }

  render() {
    const list = this.$("history-list");
    if (!list) return;
    const now = this.entry && this.entry.id;
    const rows = this.store.all();
    list.replaceChildren(...rows.map((r) => el("li", { class: `hist${r.id === now ? " is-now" : ""}` },
      el("button", { type: "button", class: "hist-open", dataset: { openChat: r.id }, "aria-label": `Open: ${r.title}` },
        r.thumb && /^data:image\//.test(r.thumb) ? el("img", { src: r.thumb, alt: "", width: 56, height: 84, decoding: "async" }) : el("span", { class: "hist-none", "aria-hidden": "true" }),
        el("span", { class: "hist-words" },
          el("b", { text: r.title }),
          r.look && r.look !== r.title ? el("span", { text: r.look }) : null,
          el("span", { class: "hist-when", text: r.id === now ? "Open now" : whenOf(r.at) }))),
      el("span", { class: "hist-do" },
        r.look ? el("button", { type: "button", class: "linklike", dataset: { chatPatterns: r.id }, "aria-label": `Sewing patterns for: ${r.title}`, text: "Sewing patterns" }) : null,
        el("button", { type: "button", class: "linklike", dataset: { deleteChat: r.id }, "aria-label": `Delete: ${r.title}`, text: "Delete" })))));
    if (!rows.length) list.append(el("li", { class: "hist-empty", text: "No chats yet. Your first one appears here as soon as you ask for something." }));
    const saved = this.page.savedLooks();
    this.$("history-saved").hidden = !saved.length;
    this.$("history-names").replaceChildren(...saved.slice().reverse().map((x) => el("li", {}, el("button", { type: "button", class: "linklike", dataset: { openNamed: x.id }, text: x.name }))));
  }
}
