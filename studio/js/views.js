// views.js — the Studio's one document, three views (UX-PLAN §1 decisions 1-2, BUILD §4 and 2C).
// A small hash router: #home (or no hash), #create (the workspace) and #how (How it works); inside
// Create three context panels with their own hash, so Back closes them: #fit, #make, #compatible.
// Old addresses redirect with replaceState: #studio, #preview, #outfit -> #create; #measure -> #fit;
// #pattern, #fabric -> #make; #assistant -> the current view with Ask open.
//
// It also boots the Studio lazily (BUILD §1 #20): the home view paints from the markup, the
// stylesheets and this file alone; js/app.js (the page state, the garments, the 3D) is imported only when the
// visitor enters Create or How it works, when the address asks for a look (?look=, ?sample=), or
// once the page has loaded and the browser is idle.
//
// Presentation only: it never changes the page state. Each change is announced as a
// `szugar:view` event on window, detail {view, panel, previous}; panels.js listens to it.

import "./panels.js";

/** The views and the panels each belongs to. */
export const VIEWS = Object.freeze(["home", "create", "how"]);
export const PANELS = Object.freeze({ fit: "create", make: "create", compatible: "create" });

/** Old section ids and names: where each goes now. */
export const ALIASES = Object.freeze({
  studio: "create",
  preview: "create",
  outfit: "create",
  measure: "fit",
  pattern: "make",
  fabric: "make",
  assistant: "ask",
});

/** document.title per view or panel. */
export const TITLES = Object.freeze({
  home: "SZUGAR Studio · Design a look, change how it's worn",
  create: "Create a look · SZUGAR Studio",
  how: "How it works · SZUGAR Studio",
  fit: "Fit to me · SZUGAR Studio",
  make: "Make this look · SZUGAR Studio",
  compatible: "Find compatible pieces · SZUGAR Studio",
});

/**
 * Where a hash leads: {view, panel, alias, ask, target}.
 *   alias: the hash to put in the address instead (replaceState), or null
 *   ask: true when the address asked for the assistant
 *   target: the id of an element inside a view to show (a plain in-page link), or null
 * findView(id) -> {view, panel} for an element id that is inside a view (or null); it lets a link
 * such as #fit-statuses show the panel that holds it.
 */
export function resolveHash(hash, findView = () => null) {
  let id = "";
  try { id = decodeURIComponent(String(hash || "").replace(/^#/, "")); } catch { id = ""; }
  if (!id || id === "home" || id === "top") return { view: "home", panel: null, alias: id === "top" ? "#home" : null, ask: false, target: null };
  if (VIEWS.includes(id)) return { view: id, panel: null, alias: null, ask: false, target: null };
  if (PANELS[id]) return { view: PANELS[id], panel: id, alias: null, ask: false, target: null };
  const to = ALIASES[id];
  if (to === "ask") return { view: null, panel: null, alias: null, ask: true, target: null };
  if (to) return { ...resolveHash(`#${to}`), alias: `#${to}` };
  if (/^[\w-]+$/.test(id)) {
    const found = findView(id);
    if (found && found.view) return { view: found.view, panel: found.panel || null, alias: null, ask: false, target: id };
  }
  return { view: "home", panel: null, alias: null, ask: false, target: null };
}

/** True when the address asks for a look or the sample, so the Studio starts on Create. */
export function wantsCreate(search) {
  let q;
  try { q = new URLSearchParams(search || ""); } catch { return false; }
  return q.has("look") || q.has("sample");
}

// ---------------------------------------------------------------------------
// browser only
// ---------------------------------------------------------------------------
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const state = { view: null, panel: null, first: true, toBrief: false, booting: null, depth: 0 };

  /** The Studio's page state and view, imported once (app.js starts view.js itself). */
  const bootApp = () => {
    if (!state.booting) {
      state.booting = import("./app.js").then((m) => m, (err) => { console.error("The studio could not start", err); return null; });
    }
    return state.booting;
  };
  window.SZUGAR_VIEWS = { boot: bootApp, get current() { return { view: state.view, panel: state.panel }; } };

  const findView = (id) => {
    const el = document.getElementById(id);
    if (!el) return null;
    const v = el.closest("[data-view]");
    const p = el.closest(".ws-panel");
    return v ? { view: v.dataset.view, panel: p ? p.id : null } : null;
  };

  const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function focusHeading(root) {
    const h = root && (root.querySelector("[data-view-heading]") || root.querySelector("h1, h2"));
    if (!h) return;
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
  }

  function show(route, { replace = false } = {}) {
    const previous = { view: state.view, panel: state.panel };
    if (route.alias) {
      try { history.replaceState(history.state, "", `${location.pathname}${location.search}${route.alias}`); } catch { /* the address stays */ }
    }
    let view = route.view;
    let panel = route.panel;
    if (route.ask) { view = state.view || (wantsCreate(location.search) ? "create" : "home"); panel = state.panel; }
    if (!view) view = "home";
    state.view = view;
    state.panel = panel;
    for (const v of document.querySelectorAll("main [data-view]")) {
      const on = v.dataset.view === view;
      if (v.hidden === on) v.hidden = !on;
    }
    for (const p of document.querySelectorAll(".ws-panel")) {
      const on = p.id === panel;
      if (p.hidden === on) p.hidden = !on;
    }
    document.documentElement.dataset.currentView = view;
    if (panel) document.documentElement.dataset.currentPanel = panel; else delete document.documentElement.dataset.currentPanel;
    for (const a of document.querySelectorAll("[data-nav]")) {
      if (a.dataset.nav === view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
    document.title = TITLES[panel || view] || TITLES.home;
    if (view !== "home") bootApp();

    const viewChanged = previous.view !== view;
    const panelChanged = previous.panel !== panel;
    if (!state.first && (viewChanged || panelChanged)) {
      if (viewChanged) window.scrollTo({ top: 0, behavior: "instant" });
      if (route.target) {
        const t = document.getElementById(route.target);
        if (t) requestAnimationFrame(() => { if (window.UX) window.UX.reveal(t, { block: "start" }); else t.scrollIntoView({ block: "start" }); });
      } else if (panel && panelChanged) {
        // panels.js moves focus to the panel's heading (and back to the opener when it closes)
      } else if (viewChanged) {
        const root = document.querySelector(`[data-view="${view}"]`);
        const brief = document.getElementById("brief");
        if (view === "create" && state.toBrief && brief) brief.focus({ preventScroll: false });
        else focusHeading(root);
      }
    } else if (state.first && route.target) {
      const t = document.getElementById(route.target);
      if (t) requestAnimationFrame(() => t.scrollIntoView({ block: "start" }));
    }
    state.toBrief = false;
    state.first = false;
    if (!replace) state.depth += viewChanged || panelChanged ? 1 : 0;
    window.dispatchEvent(new CustomEvent("szugar:view", { detail: { view, panel, previous } }));
    if (route.ask) {
      const open = () => { if (window.UX && window.UX.ask) window.UX.ask.go(); };
      if (window.UX) open(); else document.addEventListener("DOMContentLoaded", () => setTimeout(open, 0), { once: true });
    }
  }

  function route() {
    const hash = location.hash;
    let r = resolveHash(hash, findView);
    // ?look= and ?sample= open Create when the address names no view
    if ((!hash || hash === "#") && wantsCreate(location.search)) r = { view: "create", panel: null, alias: "#create", ask: false, target: null };
    show(r);
  }

  // "Create a look" links focus the brief when they arrive
  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    if (a.hasAttribute("data-to-brief")) state.toBrief = true;
    // a link to the view already shown (such as Create while in Create) still lands on its heading
    const href = a.getAttribute("href");
    if (href && href.startsWith("#") && href === location.hash && !a.hasAttribute("data-ux-ask")) {
      e.preventDefault();
      const r = resolveHash(href, findView);
      if (r.view === "create" && state.toBrief) { const b = document.getElementById("brief"); if (b) b.focus(); state.toBrief = false; }
      else if (!r.panel) { window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" }); focusHeading(document.querySelector(`[data-view="${r.view}"]`)); }
    }
  }, true);

  window.addEventListener("hashchange", route);
  window.addEventListener("popstate", () => { if (location.hash === "" || location.hash === "#") route(); });

  // the phone menu: the three links fold into "Menu" below 820 px
  function bindMenu() {
    const btn = document.getElementById("nav-menu");
    const nav = document.getElementById("site-nav");
    if (!btn || !nav) return;
    const set = (open, { focus = false } = {}) => {
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
      if (!open && focus) btn.focus();
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") set(false, { focus: true }); });
    document.addEventListener("pointerdown", (e) => { if (btn.getAttribute("aria-expanded") === "true" && !nav.contains(e.target) && !btn.contains(e.target)) set(false); });
  }

  const start = () => {
    bindMenu();
    route();
    if (wantsCreate(location.search)) bootApp();
    // otherwise the Studio loads once the page has painted and loaded, when the browser is idle
    const idle = () => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => bootApp(), { timeout: 2500 }) : setTimeout(bootApp, 600));
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}
