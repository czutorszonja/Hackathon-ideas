// panels.js — the three context panels of Create (UX-PLAN §2.2, BUILD 2C step 7): Fit to me
// (#fit), Make this look (#make) and Sleeves, lengths and legs (#compatible). views.js shows and hides
// them from the address (each has its own hash, so Back closes it); this file does what a panel
// does around that: focus moves to the panel's heading when it opens and back to the control that
// opened it when it closes, "Back to the look" goes back in history (or to #create when the panel
// was the first page), and Esc closes the open panel. One panel is open at a time; the figure stays
// in view. Non-modal: the rest of the page stays usable.
//
// Browser only; no exports used by node except the pure helper below.

/** Where "Back to the look" goes: history back when the visitor came from Create, else #create. */
export function backTarget(cameFromCreate) {
  return cameFromCreate ? "back" : "#create";
}

if (typeof window !== "undefined" && typeof document !== "undefined") {
  const state = { open: null, opener: null, cameFromCreate: false, lastFocus: null };

  // the control that opens a panel is the last thing focused or clicked before the view changes
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (t && t.closest && !t.closest(".ws-panel")) state.lastFocus = t;
  }, true);
  document.addEventListener("pointerdown", (e) => {
    const a = e.target && e.target.closest ? e.target.closest("a, button") : null;
    if (a && !a.closest(".ws-panel")) state.lastFocus = a;
  }, true);

  const panelOf = (id) => (id ? document.getElementById(id) : null);

  function focusHeading(panel) {
    const h = panel.querySelector("[data-panel-heading]") || panel.querySelector("h2, h3");
    if (!h) return;
    if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1");
    h.focus({ preventScroll: true });
    // the panel scrolls on its own: start it at the top
    panel.scrollTop = 0;
  }

  window.addEventListener("szugar:view", (e) => {
    const { view, panel, previous } = e.detail || {};
    const was = state.open;
    if (panel && panel !== was) {
      state.opener = state.lastFocus && document.contains(state.lastFocus) ? state.lastFocus : null;
      state.cameFromCreate = !!previous && previous.view === "create";
      state.open = panel;
      const p = panelOf(panel);
      if (p) requestAnimationFrame(() => focusHeading(p));
    } else if (!panel && was) {
      state.open = null;
      const opener = state.opener;
      state.opener = null;
      if (view === "create" && opener && document.contains(opener) && opener.offsetParent !== null) {
        requestAnimationFrame(() => opener.focus({ preventScroll: false }));
      } else if (view === "create") {
        const h = document.querySelector('[data-view="create"] [data-view-heading]');
        if (h) { if (!h.hasAttribute("tabindex")) h.setAttribute("tabindex", "-1"); requestAnimationFrame(() => h.focus({ preventScroll: true })); }
      }
    }
  });

  function close() {
    if (!state.open) return;
    if (backTarget(state.cameFromCreate) === "back") history.back();
    else location.hash = "#create";
  }

  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest ? e.target.closest("[data-panel-back]") : null;
    if (!b) return;
    e.preventDefault();
    close();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !state.open || e.defaultPrevented) return;
    // Esc inside an open menu, dialog or the Ask sheet is theirs
    const t = e.target;
    if (t && t.closest && (t.closest("dialog, [role=dialog], [data-ux-sheet], details[open] > :not(summary)") || t.closest(".view-menu[open]"))) return;
    e.preventDefault();
    close();
  });

  window.SZUGAR_PANELS = { close, get open() { return state.open; } };
}
