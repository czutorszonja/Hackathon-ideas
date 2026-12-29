// ux-kit: the small presentation helpers shared by the SZUGAR sites (the Studio and The
// Remnant Room). Keep this file byte-identical on every site. It changes no agent action,
// no page state and no runtime code: it only opens disclosures and the Ask sheet, scrolls,
// moves focus and shows or hides the bottom action bar. Load it as a classic script:
// <script src="js/ux.js" defer>. It sets window.UX. Page scripts call it with optional
// chaining (window.UX?.reveal(el)), so node tests that have no window, or no UX, are unaffected.
//
// Ask: a page whose #assistant carries data-ux-sheet gets it as a sheet (a side panel on wide
// screens, a bottom sheet on phones; the CSS is in the ux-kit block). ask.go() opens it, focuses
// the chat input, and Esc, Close or the Ask button again closes it and puts focus back where it
// was. Pages without data-ux-sheet keep the older behaviour: Ask scrolls to the section. Either
// way the kit tells the page with a "ux:ask" event on document, detail {open: true|false}, so a
// page can load its assistant only when it is first asked for.
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined" || window.UX) return;

  const mq = (q) => (typeof window.matchMedia === "function" ? window.matchMedia(q) : { matches: false, addEventListener() {} });
  const reducedMotion = mq("(prefers-reduced-motion: reduce)");
  const behaviour = () => (reducedMotion.matches ? "auto" : "smooth");
  const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]";
  const TEXT_ENTRY = "textarea, input:not([type]), input[type=text], input[type=number], input[type=email], input[type=search], input[type=tel], input[type=password], input[type=url]";

  // focus moved by the kit itself (it scrolls on its own): the focus guard below leaves it alone
  let quietFocus = false;
  function focusQuietly(el) {
    quietFocus = true;
    try { el.focus({ preventScroll: true }); } finally { quietFocus = false; }
  }

  /** Drawn on screen (fixed and sticky elements included, unlike offsetParent). */
  function drawn(el) { return Boolean(el && el.getClientRects && el.getClientRects().length); }

  function cssPx(name) {
    const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
    return Number.isFinite(v) ? v : 0;
  }

  function byTarget(target) {
    if (typeof target === "string") {
      try { return document.querySelector(target); } catch { return null; }
    }
    return target || null;
  }

  /** Open every closed <details> around el (and el itself), and every [data-ux-edit] row. */
  function openAround(el) {
    if (!el || !el.closest) return;
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (n.tagName === "DETAILS" && !n.open) n.open = true;
      if (n.hasAttribute && n.hasAttribute("data-ux-edit")) {
        const toggle = n.querySelector("[data-ux-toggle][aria-expanded='false']");
        if (toggle) toggle.click();
      }
    }
  }

  /** True when el is drawn and inside the space between the sticky header and the action bar. */
  function inView(el) {
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return false;
    const top = cssPx("--head-h");
    const bar = document.getElementById("action-bar");
    const bottom = window.innerHeight - (bar && !bar.hidden ? bar.offsetHeight : 0);
    return r.top >= top && r.top < bottom - 24;
  }

  /**
   * Show target: open the disclosures around it, scroll it into view only when it is off
   * screen, and focus it only when asked.
   *
   * :param target: An element or a selector.
   * :param opts: {focus: bool, block: "nearest" | "start", scroll: bool}.
   * :return: The element, or null.
   */
  function reveal(target, opts) {
    const o = opts || {};
    const el = byTarget(target);
    if (!el || !el.closest) return null;
    openAround(el);
    if (o.scroll !== false && !inView(el)) {
      el.scrollIntoView({ block: o.block || "nearest", behavior: behaviour() });
    }
    if (o.focus) {
      if (!el.matches(FOCUSABLE)) el.setAttribute("tabindex", "-1");
      focusQuietly(el);
    }
    return el;
  }

  /** Same-page links and hashes: open the disclosure around the target before the jump. */
  function idFromHash(hash) {
    let id = "";
    try { id = decodeURIComponent(String(hash || "").slice(1)); } catch { return null; }
    return /^[\w-]+$/.test(id) ? document.getElementById(id) : null;
  }
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[href^='#']") : null;
    if (!a || a.hasAttribute("data-ux-ask") || e.defaultPrevented) return;
    const el = idFromHash(a.getAttribute("href"));
    if (el) openAround(el);
  });
  window.addEventListener("hashchange", () => {
    const el = idFromHash(location.hash);
    if (el && isSheet(el) && el.id === "assistant") ask.go(); else if (el) openAround(el);
  });

  /** [data-open-desktop] disclosures open on wide screens (the value is the breakpoint, default 1080 px). */
  function openDesktop(root) {
    for (const d of (root || document).querySelectorAll("details[data-open-desktop]")) {
      if (d.dataset.uxDesktopDone) continue;
      d.dataset.uxDesktopDone = "1";
      const px = Number(d.getAttribute("data-open-desktop")) || 1080;
      const q = mq(`(min-width: ${px}px)`);
      if (q.matches) d.open = true;
      q.addEventListener("change", (ev) => { if (ev.matches) d.open = true; });
    }
  }

  // ---------- bottom action bar ----------
  const bar = {
    el: null,
    state: { show: true, status: "", mainLabel: "", mainHref: "", mainAction: null, hideAsk: false },
    height: 0,
    hiders: new Set(),
    inAssistant: false,
    /**
     * Set what the bar shows. Fields left out keep their value.
     * :param s: {status, mainLabel, mainHref, mainAction, hideAsk, show}. status is plain text (not a
     *   live region: each site's own messages do the announcing).
     */
    set(s) {
      Object.assign(this.state, s || {});
      this.paint();
    },
    paint() {
      const el = this.el;
      if (!el) return;
      const st = this.state;
      const status = el.querySelector(".action-bar__status");
      if (status) {
        status.textContent = st.status || "";
        status.hidden = !st.status;
      }
      const main = el.querySelector(".action-bar__main");
      if (main) {
        main.hidden = !st.mainLabel;
        main.textContent = st.mainLabel || "";
        if (st.mainHref) main.setAttribute("href", st.mainHref);
        main.onclick = st.mainAction ? (ev) => { ev.preventDefault(); st.mainAction(ev); } : null;
      }
      const askBtn = el.querySelector(".action-bar__ask");
      if (askBtn) askBtn.hidden = Boolean(st.hideAsk && st.mainLabel);
      el.classList.toggle("action-bar--ask-only", !st.mainLabel);
      this.update();
    },
    /** Hide the bar while reason is true (several reasons can hold at once). */
    hideFor(reason, on) {
      if (on) this.hiders.add(reason); else this.hiders.delete(reason);
      this.update();
    },
    enabled() {
      if (!this.el || !this.state.show) return false;
      const max = Number(this.el.getAttribute("data-ux-bar")) || 1079;
      return mq(`(max-width: ${max}px)`).matches;
    },
    update() {
      const el = this.el;
      if (!el) return;
      const on = this.enabled();
      document.body.classList.toggle("has-ux-bar", on);
      // in the assistant the bar holds only "Back to …" (after Ask), or nothing
      const back = this.inAssistant && Boolean(ask.from);
      el.classList.toggle("action-bar--back", back);
      const hiders = [...this.hiders].filter((r) => !(back && r === "typing"));
      const hide = !on || hiders.length > 0 || (this.inAssistant && !back) || ask.isOpen();
      if (el.hidden !== hide) el.hidden = hide;
      if (!hide) this.height = el.offsetHeight;
      document.documentElement.style.setProperty("--bar-h", on ? `${this.height || 64}px` : "0px");
    },
  };

  function watchBar() {
    const el = document.getElementById("action-bar");
    if (!el) return;
    bar.el = el;
    const max = Number(el.getAttribute("data-ux-bar")) || 1079;
    mq(`(max-width: ${max}px)`).addEventListener("change", () => bar.update());
    // out of the way of the assistant and of a checkout, and of the on-screen keyboard
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        for (const en of entries) {
          // a sheet assistant hides the bar while it is open (ask.isOpen), not by being in view
          if (en.target.id === "assistant") { bar.inAssistant = en.isIntersecting && !isSheet(en.target); bar.update(); } else bar.hideFor(en.target, en.isIntersecting);
        }
      }, { rootMargin: "0px 0px -45% 0px" });
      for (const t of document.querySelectorAll("#assistant, [data-ux-bar-hide]")) io.observe(t);
    }
    document.addEventListener("focusin", (e) => {
      const t = e.target;
      bar.hideFor("typing", Boolean(t && t.matches && t.matches(TEXT_ENTRY) && !el.contains(t)));
    });
    // keyboard focus never lands under the bar or the sticky header
    document.addEventListener("focusin", (e) => {
      const t = e.target;
      if (quietFocus || !t || !t.getBoundingClientRect || el.contains(t) || (t.closest && t.closest(".masthead, .ux-sheet[data-open]"))) return;
      requestAnimationFrame(() => {
        if (document.activeElement !== t) return;
        const r = t.getBoundingClientRect();
        if (!r.height) return;
        const bottom = el.hidden ? window.innerHeight : el.getBoundingClientRect().top;
        const top = cssPx("--head-h");
        if (r.bottom > bottom - 8) window.scrollBy({ top: Math.min(r.bottom - bottom + 16, r.top - top - 8), behavior: "instant" });
        else if (r.top < top) window.scrollBy({ top: r.top - top - 8, behavior: "instant" });
      });
    });
    document.addEventListener("focusout", () => setTimeout(() => {
      const t = document.activeElement;
      if (!(t && t.matches && t.matches(TEXT_ENTRY))) bar.hideFor("typing", false);
    }, 0));
    const vv = window.visualViewport;
    if (vv) {
      const base = { h: vv.height };
      vv.addEventListener("resize", () => {
        if (vv.height > base.h) base.h = vv.height;
        bar.hideFor("keyboard", base.h - vv.height > 150);
      });
    }
    bar.paint();
  }

  // ---------- Ask: one tap to the chat, and back ----------
  function askSection() { return document.getElementById("assistant"); }
  function isSheet(section) { return Boolean(section && section.hasAttribute("data-ux-sheet")); }
  function tell(open) {
    try { document.dispatchEvent(new CustomEvent("ux:ask", { detail: { open } })); } catch { /* old browsers: the page still works */ }
  }
  /** Where focus goes in the assistant: the chat input once it is drawn, else its status or heading. */
  function askTarget(section) {
    const input = document.getElementById("ns-input");
    if (input && section.contains(input) && drawn(input) && !input.disabled) return input;
    const status = document.getElementById("assistant-status");
    if (status && section.contains(status) && drawn(status)) return status;
    return section.querySelector("h2") || section;
  }
  /** The sheet's own Close button, made once (its words are the kit's, like "Back to where you were"). */
  function sheetClose(section) {
    let btn = section.querySelector(":scope > .ux-sheet-close");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ux-sheet-close";
      btn.setAttribute("data-ux-close", "");
      btn.textContent = "Close";
      section.prepend(btn);
    }
    return btn;
  }
  function setExpanded(open) {
    for (const b of document.querySelectorAll("[data-ux-ask][aria-controls='assistant']")) b.setAttribute("aria-expanded", String(open));
  }
  const ask = {
    from: null,
    /** Optional: a function that returns the back button's words, such as "Back to Outfit". */
    labelFor: null,
    /** The line shown above the provider settings when someone sends without a provider. */
    connectLine: "Connect an AI provider to send this.",
    /** True while the assistant is open as a sheet. */
    isOpen() {
      const section = askSection();
      return Boolean(isSheet(section) && section.hasAttribute("data-open"));
    },
    /** Open Ask. {focus: false} leaves the focus where it is (a phone's keyboard would cover the page). */
    go(ev, { focus = true } = {}) {
      if (ev) ev.preventDefault();
      const section = askSection();
      if (!section) return;
      if (isSheet(section)) {
        // the Ask button again closes the sheet
        if (this.isOpen()) {
          if (ev && ev.target && ev.target.closest && ev.target.closest("[data-ux-ask]") && !section.contains(ev.target)) this.back();
          else focusQuietly(askTarget(section));
          return;
        }
        const active = document.activeElement;
        this.from = { y: window.scrollY, el: active && active !== document.body && !section.contains(active) ? active : null, sheet: true };
        sheetClose(section);
        section.classList.add("ux-sheet");
        section.setAttribute("data-open", "");
        section.hidden = false;
        setExpanded(true);
        for (const b of section.querySelectorAll(".ux-back")) b.hidden = true;
        bar.update();
        tell(true);
        if (!focus) return;
        const target = askTarget(section);
        if (!target.matches(FOCUSABLE)) target.setAttribute("tabindex", "-1");
        focusQuietly(target);
        return;
      }
      const active = document.activeElement;
      const label = typeof this.labelFor === "function" ? this.labelFor() : "";
      this.from = { y: window.scrollY, el: active && active !== document.body ? active : null };
      openAround(section);
      // the section's heading at the top when the chat input still shows below it; else the
      // chat's input just above the bar
      const top = window.scrollY + section.getBoundingClientRect().top - cssPx("--head-h") - 8;
      const chat = section.querySelector("[data-ns-slot='chat']");
      let y = top;
      if (chat && chat.offsetHeight) {
        const room = window.innerHeight - (bar.enabled() ? bar.height || 64 : 0) - 8;
        y = Math.max(top, window.scrollY + chat.getBoundingClientRect().bottom - room);
      }
      window.scrollTo({ top: y, behavior: behaviour() });
      const target = askTarget(section);
      if (!target.matches(FOCUSABLE)) target.setAttribute("tabindex", "-1");
      focusQuietly(target);
      for (const b of document.querySelectorAll(".ux-back")) {
        b.textContent = label || "Back to where you were";
        b.hidden = false;
      }
      bar.update();
      tell(true);
    },
    back() {
      const from = this.from;
      const section = askSection();
      if (from && from.sheet || this.isOpen()) {
        if (section) section.removeAttribute("data-open");
        setExpanded(false);
        this.from = null;
        // the chat input had focus: the bar (where a page has one) comes back with its Ask
        bar.hideFor("typing", false);
        tell(false);
        // focus goes back to what opened Ask, or to the Ask button
        const opener = from && from.el && from.el.isConnected && drawn(from.el) ? from.el : document.querySelector("[data-ux-ask][aria-controls='assistant']") || document.querySelector("[data-ux-ask]");
        if (opener) focusQuietly(opener);
        return;
      }
      if (!from) return;
      window.scrollTo({ top: from.y, behavior: "instant" });
      if (from.el && from.el.isConnected) focusQuietly(from.el);
      this.from = null;
      for (const b of document.querySelectorAll(".ux-back")) b.hidden = true;
      bar.update();
      tell(false);
    },
  };
  document.addEventListener("click", (e) => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest("[data-ux-ask]")) { ask.go(e); return; }
    if (t.closest(".ux-back, [data-ux-close]")) { e.preventDefault(); ask.back(); }
  });
  // Esc closes the open sheet first (before a panel under it), unless a dialog is waiting
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || e.isComposing || !ask.isOpen()) return;
    if (document.querySelector("dialog[open]")) return;
    const modal = document.getElementById("ns-modal");
    if (modal && !modal.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    ask.back();
  }, true);

  // ---------- the assistant's runtime panel, tidied after it mounts ----------
  const tidy = { closedSettings: false, sendWatch: false };
  /** The runtime's settings hint carries a message of its own (not the "To start…" setup text). */
  function hintSpeaks(app) {
    const hint = app.querySelector("#ns-profile-hint");
    const text = hint ? (hint.textContent || "").trim() : "";
    return Boolean(text) && !/^To start/.test(text);
  }
  /** Show ask.connectLine at the top of the provider settings, and open them. */
  function showConnect(app) {
    const settings = app.querySelector("details.ns-settings");
    if (!settings) return;
    const body = settings.querySelector(".ns-settings-body") || settings;
    let line = body.querySelector(":scope > .ux-connect");
    if (!line) {
      line = document.createElement("p");
      line.className = "ux-connect";
      line.setAttribute("role", "status");
      body.prepend(line);
    }
    line.textContent = ask.connectLine;
    settings.open = true;
    requestAnimationFrame(() => reveal(line, { block: "nearest" }));
  }
  /**
   * Keep the visitor's key out of the settings' password box. A filled password box makes the
   * browser offer to save it as a password after every message, over the page. The runtime still
   * reads and sets the box's value as before; only the box itself stays empty.
   */
  function holdKey(box) {
    const own = typeof HTMLInputElement === "function" && Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (!box || !own || box.dataset.held !== undefined) return;
    const empty = box.placeholder;
    let held = "";
    const keep = (value) => {
      held = String(value ?? "");
      own.set.call(box, "");
      box.placeholder = held ? "Your key is in use. Paste another to change it" : empty;
    };
    box.dataset.held = "";
    keep(own.get.call(box));
    Object.defineProperty(box, "value", { configurable: true, get: () => own.get.call(box) || held, set: keep });
    // what someone types or clears takes its place
    box.addEventListener("input", (e) => { if (e.isTrusted || own.get.call(box)) held = ""; }, true);
  }
  /**
   * Idempotent: mark the assistant as mounted (CSS then hides the page's own status line),
   * close the runtime's provider settings once on mount (with or without a provider: they open
   * when someone sends without one, with ask.connectLine), and hide the runtime's repeated
   * "To start…" hint. Never hides a consent card, a dialog or the #agent-app mount itself.
   */
  function tidyAssistant() {
    const section = document.getElementById("assistant");
    const app = document.getElementById("agent-app");
    if (!section || !app) return;
    const badge = app.querySelector(".ns-llmbadge");
    if (!badge) return;
    section.classList.add("is-mounted");
    holdKey(app.querySelector("#ns-key"));
    const needsKey = badge.classList.contains("error");
    section.classList.toggle("needs-key", needsKey);
    const settings = app.querySelector("details.ns-settings");
    // a sign-in that just failed keeps its message in view; otherwise the chat comes first
    if (settings && !tidy.closedSettings) {
      if (!hintSpeaks(app)) settings.open = false;
      tidy.closedSettings = true;
    }
    if (!needsKey) for (const line of app.querySelectorAll(".ux-connect")) line.remove();
    // connect at send: a send without a provider opens the settings with one plain line
    const input = app.querySelector("#ns-input");
    const send = app.querySelector("#ns-send");
    if (input && send && !tidy.sendWatch) {
      tidy.sendWatch = true;
      // only a missing provider ("API key required"), not a provider that answered with an error
      const check = () => {
        const b = app.querySelector(".ns-llmbadge");
        if (b && b.classList.contains("error") && /key/i.test(b.textContent || "") && (input.value || "").trim()) showConnect(app);
      };
      send.addEventListener("click", check, true);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) check(); }, true);
    }
    // the chat scrolls inside its box: keyboard users can reach and scroll it
    const msgs = app.querySelector("#ns-msgs");
    if (msgs && !msgs.hasAttribute("tabindex")) {
      msgs.tabIndex = 0;
      msgs.setAttribute("role", "region");
      msgs.setAttribute("aria-label", "Chat messages");
      drawLinks(msgs);
      if (typeof MutationObserver !== "undefined") new MutationObserver(() => drawLinks(msgs)).observe(msgs, { childList: true, subtree: true });
    }
    for (const hint of app.querySelectorAll("#ns-profile-hint")) {
      if (/^\s*To start/.test(hint.textContent || "")) hint.classList.add("ux-hide");
      else hint.classList.remove("ux-hide");
    }
    // the sheet was opened before the chat was drawn: focus moves on to the chat input
    if (ask.isOpen() && input && drawn(input)) {
      const active = document.activeElement;
      if (active && section.contains(active) && !app.contains(active) && active !== input) focusQuietly(input);
    }
  }
  // The runtime draws bold and italic words as they are, so a link inside them showed as [words](address), and a link
  // whose words are bold showed its stars. Both are drawn here, from the text alone, with the runtime's own link rules.
  const WRITTEN_LINK = /\[([^\]\n]+)\]\(([^\s)]+)\)/g;
  function linkTo(address, words) {
    let url = null;
    try { url = new URL(address); } catch { /* no whole address: the words stay plain text */ }
    const el = document.createElement(url && /^(https?|mailto):$/.test(url.protocol) ? "a" : "span");
    if (el.tagName === "A") { el.href = url.href; el.target = "_blank"; el.rel = "noopener noreferrer"; }
    el.textContent = words;
    return el;
  }
  function drawLinks(msgs) {
    for (const el of msgs.querySelectorAll(".ns-rich strong, .ns-rich em")) {
      if (el.childElementCount || !el.textContent.includes("](")) continue;
      const text = el.textContent, parts = [];
      let end = 0;
      for (const m of text.matchAll(WRITTEN_LINK)) {
        parts.push(text.slice(end, m.index), linkTo(m[2], m[1]));
        end = m.index + m[0].length;
      }
      if (parts.length) el.replaceChildren(...parts, text.slice(end));
    }
    for (const a of msgs.querySelectorAll(".ns-rich a")) {
      const bold = !a.childElementCount && a.textContent.match(/^\*\*([^*]+)\*\*$/);
      if (!bold) continue;
      const strong = document.createElement("strong");
      strong.textContent = bold[1];
      a.replaceChildren(strong);
    }
  }
  function watchAssistant() {
    const app = document.getElementById("agent-app");
    if (!app) return;
    tidyAssistant();
    if (typeof MutationObserver === "undefined") return;
    // the page may mount its assistant late (on the first Ask), so watch until it has mounted
    let after = null;
    const mo = new MutationObserver(() => {
      tidyAssistant();
      if (!after && app.querySelector(".ns-llmbadge")) after = setTimeout(() => mo.disconnect(), 10000);
    });
    mo.observe(app, { childList: true, subtree: true });
  }

  /** A sheet page: the sheet starts closed, with its Close button; an address #assistant opens it. */
  function prepareSheet() {
    const section = askSection();
    if (!isSheet(section)) return;
    section.classList.add("ux-sheet");
    sheetClose(section);
    setExpanded(false);
  }

  function start() {
    openDesktop();
    prepareSheet();
    watchBar();
    watchAssistant();
    const el = idFromHash(location.hash);
    if (el && isSheet(el) && el.id === "assistant") ask.go(); else if (el) openAround(el);
  }

  window.UX = { reveal, openAround, openDesktop, bar, ask, tidyAssistant, inView, reducedMotion: () => reducedMotion.matches };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
