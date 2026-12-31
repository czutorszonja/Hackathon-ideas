// views.js — the Studio's one document, six views (UX-PLAN §1 decisions 1-2, BUILD §4 and 2C).
// A small hash router: #home (or no hash), #create (the workspace) #market (the collective), #seamstresses (who can sew it), #how (How it works) and #chat (full-page Ask); inside
// Create three panels with their own hash, so Back closes them: #history, #fit (Size), #make (Sewing patterns).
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
//
// Home's two moving parts live here too, so Home needs nothing else (BUILD-CAPSULE §4 C3A):
//   the hero loop   nine stills, then the headline; the first frame is in the markup, each next one is
//                   fetched (data-src -> src) only after the page has loaded, one frame ahead. It pauses
//                   when the tab is hidden or the loop is out of view, starts paused under
//                   prefers-reduced-motion, and has a Pause / Play button.
//   the 47 grid     a tap on a garment shows its name and pieces (the cell's data-name and data-pieces,
//                   written by scripts/build-collection.mjs) in the panel beside or under the grid.

import "./panels.js";
import { installFitting } from "./fitting.js";

/** The views and the panels each belongs to. */
export const VIEWS = Object.freeze(["home", "create", "how", "chat", "market", "seamstresses"]);
export const PANELS = Object.freeze({ history: "create", fit: "create", make: "create" });

/** Old section ids and names: where each goes now. */
export const ALIASES = Object.freeze({
  studio: "create",
  preview: "create",
  outfit: "create",
  measure: "fit",
  pattern: "make",
  fabric: "make",
  assistant: "ask",
  "by-hand": "create",
  compatible: "create",
});

/** document.title per view or panel. */
export const TITLES = Object.freeze({
  home: "SZUGAR Studio · A few pieces. Endless outfits.",
  create: "Create a look · SZUGAR Studio",
  how: "How it works · SZUGAR Studio",
  chat: "Ask the studio · SZUGAR Studio",
  market: "Marketplace · SZUGAR Studio",
  seamstresses: "Find a seamstress · SZUGAR Studio",
  history: "Your chats · SZUGAR Studio",
  fit: "Your size · SZUGAR Studio",
  make: "Sewing patterns · SZUGAR Studio",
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

/** True when the address asks for a look or the sample (or carries the old ?brief), so the Studio starts on Create. */
export function wantsCreate(search) {
  let q;
  try { q = new URLSearchParams(search || ""); } catch { return false; }
  return q.has("look") || q.has("sample") || q.has("brief");
}

/** The hero loop's timing: each still, then the headline card (ms). */
export const LOOP = Object.freeze({ frameMs: 2400, endMs: 3000 });

/** The step after `at` in a loop of `frames` stills and one end card (index `frames`), wrapping to 0. */
export function nextStep(at, frames) {
  const n = Math.max(1, frames | 0);
  return at >= n ? 0 : at + 1;
}

/** A grid cell's data-pieces ("Crew top · Pearl|Mini · Ink") as [{name, colour}]. */
export function parsePieces(text) {
  return String(text || "").split("|").map((s) => s.trim()).filter(Boolean).map((s) => {
    const i = s.lastIndexOf(" · ");
    return i < 0 ? { name: s, colour: "" } : { name: s.slice(0, i), colour: s.slice(i + 3) };
  });
}

// ---------------------------------------------------------------------------
// browser only
// ---------------------------------------------------------------------------
if (typeof window !== "undefined" && typeof document !== "undefined") {
  const state = { view: null, panel: null, first: true, booting: null, depth: 0 };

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
    if (route.ask) {
      const current = state.view === "chat" ? state.beforeChat : previous;
      view = current?.view || (wantsCreate(location.search) ? "create" : "home");
      panel = current?.panel || null;
    }
    if (view === "chat" && previous.view !== "chat") state.beforeChat = previous;
    if (!view) view = "home";
    // Create is one room: the mannequin, and beside it the chat, or the panel that is open in its place
    // (History, Size, Sewing patterns).
    const sideChanged = view === "create" && state.view === "create" && state.panel !== panel;
    state.view = view;
    state.panel = panel;
    if (view === "create") document.documentElement.dataset.studio = panel ? "side" : "chat"; else delete document.documentElement.dataset.studio;
    for (const a of document.querySelectorAll("[data-studio-tab]")) {
      if (a.dataset.studioTab === (panel || "chat")) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    }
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
    if (view === "seamstresses") import("./seamstress-page.js");

    const viewChanged = previous.view !== view;
    const panelChanged = previous.panel !== panel;
    if (!state.first && (viewChanged || panelChanged)) {
      if (viewChanged) window.scrollTo({ top: 0, behavior: "instant" });
      if (route.target) {
        const t = document.getElementById(route.target);
        // (a section whose first line only just shows at the foot of the new view still comes to the top)
        if (t) requestAnimationFrame(() => { if (window.UX) window.UX.reveal(t, { block: "start", scroll: view === "create" }); if (!window.UX || view !== "create") t.scrollIntoView({ block: "start" }); });
      } else if (panel && panelChanged) {
        // panels.js moves focus to the panel's heading (and back to the opener when it closes)
      } else if (viewChanged) {
        const root = document.querySelector(`[data-view="${view}"]`);
        focusHeading(root);
      }
    } else if (state.first && route.target) {
      const t = document.getElementById(route.target);
      if (t) requestAnimationFrame(() => t.scrollIntoView({ block: "start" }));
    }
    // (the panel's link may be far down the column: the page goes back to its top, so the figure is whole beside the panel)
    if ((!state.first && sideChanged) || (panel && panelChanged)) window.scrollTo({ top: 0, behavior: "instant" });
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

  document.addEventListener("click", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!a) return;
    // the nav's Create link: view.js opens the capsule sample if the visitor has done nothing yet
    if (a.dataset.nav === "create") document.documentElement.dataset.openSample = "1";
    // a link to the view already shown (such as Create while in Create) still lands on its heading
    const href = a.getAttribute("href");
    if (href && href.startsWith("#") && href === location.hash && !a.hasAttribute("data-ux-ask")) {
      e.preventDefault();
      const r = resolveHash(href, findView);
      if (!r.panel) { window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" }); focusHeading(document.querySelector(`[data-view="${r.view}"]`)); }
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

  // ---- Home: the hero loop ----
  function bindLoop() {
    const fig = document.getElementById("hero-loop");
    if (!fig) return;
    const frames = [...fig.querySelectorAll(".loop-frame")];
    const label = fig.querySelector(".loop-label");
    const count = fig.querySelector(".loop-count");
    const btn = fig.querySelector(".loop-toggle");
    if (frames.length < 2 || !btn) return;
    const hydrate = (pic) => {
      if (!pic || pic.dataset.ready) return;
      pic.dataset.ready = "1";
      for (const el of pic.querySelectorAll("[data-srcset]")) { el.setAttribute("srcset", el.dataset.srcset); el.removeAttribute("data-srcset"); }
      const img = pic.querySelector("img[data-src]");
      if (img) { img.setAttribute("src", img.dataset.src); img.removeAttribute("data-src"); }
    };
    frames[0].dataset.ready = "1";
    const st = { at: 0, timer: 0, user: reducedMotion() ? "paused" : "playing", visible: true, loaded: document.readyState === "complete" };
    let showLook;
    const paint = () => {
      const end = st.at >= frames.length;
      frames.forEach((f, i) => {
        const on = i === Math.min(st.at, frames.length - 1);
        f.classList.toggle("is-on", on);
        if (on) f.removeAttribute("aria-hidden"); else f.setAttribute("aria-hidden", "true");
      });
      fig.classList.toggle("is-end", end);
      showLook?.(st.at);
      if (label) label.textContent = end ? "A few pieces. Endless outfits." : (frames[st.at].dataset.label || "");
      if (count) count.textContent = end ? "" : `${st.at + 1} / ${frames.length}`;
    };
    // a still can be shown once it and the cut-out it is trimmed to (paper-doll.css) have arrived
    const drawn = async (img) => {
      const cut = /url\("?([^")]+)/.exec(getComputedStyle(img).maskImage || "");
      const mask = cut && Object.assign(new Image(), { src: cut[1] });
      await Promise.all([img, mask].filter(Boolean).map((x) => x.decode().catch(() => {})));
    };
    const running = () => st.user === "playing" && st.visible && st.loaded && !document.hidden;
    const schedule = () => {
      clearTimeout(st.timer);
      if (!running()) return;
      hydrate(frames[st.at + 1]);
      st.timer = setTimeout(() => {
        const next = nextStep(st.at, frames.length);
        const pic = frames[Math.min(next, frames.length - 1)];
        const img = pic.querySelector("img");
        const go = () => { if (!running()) return; st.at = next; paint(); schedule(); };
        hydrate(pic);
        // wait for the next still to arrive, so a slow connection never shows an empty field
        const asked = st.timer;
        if (img) drawn(img).then(() => { if (st.timer === asked) go(); }); else go();
      }, st.at >= frames.length ? LOOP.endMs : LOOP.frameMs);
    };
    const setUser = (mode) => {
      st.user = mode;
      btn.textContent = mode === "playing" ? "Pause film" : "Play film";
      btn.setAttribute("aria-label", btn.textContent);
      schedule();
    };
    btn.hidden = false;
    btn.addEventListener("click", () => setUser(st.user === "playing" ? "paused" : "playing"));
    setUser(st.user);
    // Keep one source of truth for the film, including pause, lazy loading and motion preferences.
    if (fig.querySelector("#doll")) import("./paper-doll.js").then(({ bindPaperDoll }) => {
      showLook = bindPaperDoll(fig, () => setUser("paused"));
      showLook(st.at);
    });
    document.addEventListener("visibilitychange", schedule);
    document.addEventListener("ux:ask", schedule);
    window.addEventListener("szugar:view", (e) => { st.visible = e.detail.view === "home"; schedule(); });
    if (typeof IntersectionObserver === "function") {
      new IntersectionObserver((es) => { for (const en of es) st.visible = en.isIntersecting && state.view === "home"; schedule(); }, { threshold: 0.25 }).observe(fig);
    }
    if (!st.loaded) window.addEventListener("load", () => { st.loaded = true; schedule(); }, { once: true });
  }

  // ---- Home: tap a garment of the 47 to see its pieces ----
  function bindGrid() {
    const panel = document.getElementById("g47-panel");
    const grid = document.querySelector("#garments .g47");
    if (!panel || !grid) return;
    const name = document.getElementById("g47-panel-name");
    const list = document.getElementById("g47-panel-pieces");
    // each hyphenated word on one line ("Bell-sleeve wide-leg jumpsuit", not "wide- / leg"); the
    // nowrap applies from 820 px (home.css), where the cells are wide enough
    for (const n of grid.querySelectorAll(".g47-name")) {
      if (n.querySelector(".nw")) continue;
      n.replaceChildren(...n.textContent.split(/(\S+-\S+)/).filter(Boolean).map((t) => {
        if (!/-/.test(t) || /\s/.test(t)) return t;
        const w = document.createElement("span"); w.className = "nw"; w.textContent = t; return w;
      }));
    }
    const close = document.getElementById("g47-panel-close");
    let current = null;
    const shut = () => {
      if (current) current.setAttribute("aria-pressed", "false");
      const was = current;
      current = null;
      panel.hidden = true;
      if (was) was.focus();
    };
    for (const b of grid.querySelectorAll(".g47-cell")) b.setAttribute("aria-pressed", "false");
    grid.addEventListener("click", (e) => {
      const b = e.target.closest(".g47-cell");
      if (!b) return;
      if (current === b) { shut(); return; }
      if (current) current.setAttribute("aria-pressed", "false");
      current = b;
      b.setAttribute("aria-pressed", "true");
      const pieces = parsePieces(b.dataset.pieces);
      name.textContent = b.dataset.name || "";
      list.replaceChildren(...pieces.map((p) => {
        const li = document.createElement("li");
        const dot = document.createElement("span");
        dot.className = `dot dot--${p.colour.toLowerCase()}`;
        dot.setAttribute("aria-hidden", "true");
        li.append(dot, `${p.name} · ${p.colour}`);
        return li;
      }));
      panel.hidden = false;
    });
    if (close) close.addEventListener("click", shut);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && current && panel.contains(document.activeElement)) shut(); });
  }

  const start = () => {
    installFitting(bootApp);
    // the marketplace brings the Studio's code with it, so the home paints and loads without either
    const market = () => { if (document.getElementById("mk-grid")) import("./market.js"); };
    if (document.readyState === "complete" || resolveHash(location.hash, findView).view !== "home") market(); else window.addEventListener("load", market, { once: true });
    bindMenu();
    bindLoop();
    bindGrid();
    route();
    if (wantsCreate(location.search)) bootApp();
    // otherwise the Studio loads once the page has painted and loaded, when the browser is idle
    const idle = () => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => bootApp(), { timeout: 2500 }) : setTimeout(bootApp, 600));
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
}

// The Remnant Room links on the home and in the footer (a[data-shop-link]) take the shop's address
// from config.js, which scripts/set-origins.mjs rewrites; it loads after the page, so the first view
// stays light. The markup names no address, so set-origins stays reversible.
function fillShopLinks() {
  const links = document.querySelectorAll("a[data-shop-link]");
  if (!links.length) return;
  import("./config.js").then(({ SITE }) => {
    for (const a of links) { if (SITE.fabricShopUrl) a.href = SITE.fabricShopUrl; else a.hidden = true; }
  }).catch(() => { /* the fallback address stays */ });
}
if (typeof window !== "undefined" && typeof document !== "undefined" && typeof window.addEventListener === "function") {
  // Home: the mix and match pictures wait for the first screen (a phone's browser fetches 1,250 px ahead, before the page has loaded)
  const fillMix = () => { for (const img of document.querySelectorAll("#mix img[data-src]")) { img.src = img.dataset.src; img.removeAttribute("data-src"); } };
  if (document.readyState === "complete") fillMix(); else window.addEventListener("load", fillMix, { once: true });
  if (document.readyState === "complete") fillShopLinks(); else window.addEventListener("load", fillShopLinks, { once: true });
}
