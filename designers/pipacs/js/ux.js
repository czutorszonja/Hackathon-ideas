// ux-kit: the small presentation helpers shared by the SZUGAR sites (studio, designers and
// The Remnant Room). Keep this file byte-identical on every site. It changes no agent action,
// no page state and no runtime code: it only opens disclosures, scrolls, moves focus and shows
// or hides the bottom action bar. Load it as a classic script: <script src="js/ux.js" defer>.
// It sets window.UX. Page scripts call it with optional chaining (window.UX?.reveal(el)), so
// node tests that have no window, or no UX, are unaffected.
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
  window.addEventListener("hashchange", () => { const el = idFromHash(location.hash); if (el) openAround(el); });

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
      const hide = !on || hiders.length > 0 || (this.inAssistant && !back);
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
          if (en.target.id === "assistant") { bar.inAssistant = en.isIntersecting; bar.update(); } else bar.hideFor(en.target, en.isIntersecting);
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
      if (quietFocus || !t || !t.getBoundingClientRect || el.contains(t) || (t.closest && t.closest(".masthead"))) return;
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
  const ask = {
    from: null,
    /** Optional: a function that returns the back button's words, such as "Back to Outfit". */
    labelFor: null,
    go(ev) {
      if (ev) ev.preventDefault();
      const section = document.getElementById("assistant");
      if (!section) return;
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
      const input = document.getElementById("ns-input");
      const status = document.getElementById("assistant-status");
      const target = input && input.offsetParent !== null ? input : status && status.offsetParent !== null ? status : section.querySelector("h2") || section;
      if (!target.matches(FOCUSABLE)) target.setAttribute("tabindex", "-1");
      focusQuietly(target);
      for (const b of document.querySelectorAll(".ux-back")) {
        b.textContent = label || "Back to where you were";
        b.hidden = false;
      }
      bar.update();
    },
    back() {
      const from = this.from;
      if (!from) return;
      window.scrollTo({ top: from.y, behavior: "instant" });
      if (from.el && from.el.isConnected) focusQuietly(from.el);
      this.from = null;
      for (const b of document.querySelectorAll(".ux-back")) b.hidden = true;
      bar.update();
    },
  };
  document.addEventListener("click", (e) => {
    const t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    if (t.closest("[data-ux-ask]")) { ask.go(e); return; }
    if (t.closest(".ux-back")) { e.preventDefault(); ask.back(); }
  });

  // ---------- the assistant's runtime panel, tidied after it mounts ----------
  const tidy = { closedSettings: false };
  /**
   * Idempotent: mark the assistant as mounted (CSS then hides the page's own status line),
   * close the runtime's settings once a provider is saved, and hide the runtime's repeated
   * "To start…" hint. Never hides a consent card, a dialog or the #agent-app mount itself.
   */
  function tidyAssistant() {
    const section = document.getElementById("assistant");
    const app = document.getElementById("agent-app");
    if (!section || !app) return;
    const badge = app.querySelector(".ns-llmbadge");
    if (!badge) return;
    section.classList.add("is-mounted");
    const needsKey = badge.classList.contains("error");
    section.classList.toggle("needs-key", needsKey);
    const settings = app.querySelector("details.ns-settings");
    if (settings && !needsKey && !tidy.closedSettings) {
      settings.open = false;
      tidy.closedSettings = true;
    }
    // the chat scrolls inside its box: keyboard users can reach and scroll it
    const msgs = app.querySelector("#ns-msgs");
    if (msgs && !msgs.hasAttribute("tabindex")) {
      msgs.tabIndex = 0;
      msgs.setAttribute("role", "region");
      msgs.setAttribute("aria-label", "Chat messages");
    }
    for (const hint of app.querySelectorAll("#ns-profile-hint")) {
      if (/^\s*To start/.test(hint.textContent || "")) hint.classList.add("ux-hide");
      else hint.classList.remove("ux-hide");
    }
  }
  function watchAssistant() {
    const app = document.getElementById("agent-app");
    if (!app) return;
    tidyAssistant();
    if (typeof MutationObserver === "undefined") return;
    const mo = new MutationObserver(() => tidyAssistant());
    mo.observe(app, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 10000);
  }

  function start() {
    openDesktop();
    watchBar();
    watchAssistant();
    const el = idFromHash(location.hash);
    if (el) openAround(el);
  }

  window.UX = { reveal, openAround, openDesktop, bar, ask, tidyAssistant, inView, reducedMotion: () => reducedMotion.matches };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
