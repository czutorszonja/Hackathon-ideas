// The studio's step guide: on phones, the bottom action bar ("Step 2 of 5 · Outfit" and the
// next step as one button) and the Steps sheet; on wide screens, aria-current on the top nav.
// Presentation only: it reads App.page and never changes it, except that "Find my fit" submits
// the page's own measurement form, as the form's button does. Browser only (view.js starts it).

const STEPS = [
  { id: "measure", name: "Measure", next: "Next: Build your outfit", href: "#outfit" },
  { id: "outfit", name: "Outfit", next: "Next: Design and see it", href: "#preview" },
  { id: "preview", name: "Design", next: "Next: Get the pattern", href: "#pattern" },
  { id: "pattern", name: "Patterns", next: "Next: Work out the cloth", href: "#fabric" },
  { id: "fabric", name: "Fabric", next: "Ask the assistant", href: "#assistant", ask: true },
];

// What a change touched, where it shows, and the bar's words for it.
const WATCH = [
  ["look", "#stage", "New look"],
  ["options", "#options-strip", "Options shown"],
  ["measurements", "#measure-form", "Measurements changed"],
  ["fit", "#fit-headline", "Fit changed"],
  ["modules", "#outfit-list", "Outfit changed"],
  ["faces", "#outfit-list", "Cloth changed"],
  ["fabric", "#fabric-faces", "Fabric changed"],
  ["view", "#stage", "3D view changed"],
];

/** The cut of the look on the figure (colour excluded), so a colour change is not a new look. */
function lookSignature(p) {
  try { const cur = typeof p.currentLook === "function" ? p.currentLook() : null; return cur && cur.look.id ? cur.look.signature : null; } catch { return null; }
}

export class StepsBar {
  constructor(page) {
    this.page = page;
    this.current = null;
    this.change = null;
    this.lastUser = 0;
    this.seen = null;
  }

  start() {
    const go = () => { if (window.UX && document.getElementById("action-bar")) this.init(); };
    if (window.UX) go();
    else document.addEventListener("DOMContentLoaded", go, { once: true });
  }

  init() {
    const UX = window.UX;
    this.UX = UX;
    this.sections = STEPS.map((s) => document.getElementById(s.id)).concat(document.getElementById("assistant"));
    this.links = [...document.querySelectorAll(".steps-nav a")];
    // the visitor's own input: a change within a moment of it is theirs, not the assistant's
    const mark = (e) => { if (!(e.target.closest && e.target.closest("#agent-app"))) this.lastUser = Date.now(); };
    for (const t of ["pointerdown", "keydown", "input", "change"]) document.addEventListener(t, mark, true);
    this.seen = this.signature();
    this.startedAt = Date.now();
    this.page.onChange(() => this.noteChange());
    this.watchSteps();
    this.watchSubmit();
    this.bindSheet();
    UX.ask.labelFor = () => (this.current != null ? `Back to ${STEPS[this.current].name}` : "Back to where you were");
    // with no AI provider yet the first step is in the settings: Ask lands there, not on the
    // chat box (which would open a phone's keyboard over the settings)
    const go = UX.ask.go;
    UX.ask.go = function (ev) {
      go.call(this, ev);
      const section = document.getElementById("assistant");
      const settings = section && section.classList.contains("needs-key") ? section.querySelector("details.ns-settings > summary") : null;
      if (settings && settings.offsetParent) UX.reveal(settings, { focus: true, block: "start" });
    };
    this.paint();
  }

  signature() {
    const p = this.page;
    // a piece's own cloth lives on its module: it counts as a cloth change, not an outfit change
    return {
      measurements: JSON.stringify(p.measurements), fit: JSON.stringify(p.fit), modules: JSON.stringify(p.modules.map(({ faces, look, piece, ...m }) => m)),
      faces: JSON.stringify([p.faces, p.modules.map((m) => m.faces)]), fabric: JSON.stringify(p.fabric),
      view: JSON.stringify([p.preview.face, p.preview.bodyChangeCm, p.preview.motion, p.preview.autoRotate, p.preview.outline]),
      // a new look on the figure (a design, an option developed): named before "Outfit changed"
      look: JSON.stringify(lookSignature(p)),
      options: JSON.stringify(p.optionsSet ? p.optionsSet.setId : null),
      motion: JSON.stringify([p.preview.motion, p.preview.autoRotate]),
    };
  }

  /** A change the visitor did not make here (the assistant's) is named in the bar, with "See it". */
  noteChange() {
    const now = this.signature();
    const was = this.seen;
    this.seen = now;
    if (!was || Date.now() - this.lastUser < 1500 || Date.now() - this.startedAt < 2500) return;
    const hit = WATCH.find(([k]) => was[k] !== now[k]);
    if (!hit) return;
    // the fit headline follows the measurements; name the cause
    this.change = { text: hit[2], target: hit[1] };
    // a change to an optional measurement opens "More measurements" (view.js); one to the
    // movement or "Turn slowly" opens "More views and movement", where those controls are
    if (was.motion !== now.motion) { const more = document.querySelector(".preview-more"); if (more) more.open = true; }
    this.paint();
  }

  watchSteps() {
    if (!("IntersectionObserver" in window)) return;
    const on = new Set();
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) { if (en.isIntersecting) on.add(en.target); else on.delete(en.target); }
      const idx = this.sections.findIndex((s) => on.has(s));
      const cur = idx === -1 ? null : idx;
      if (cur !== this.current) {
        this.current = cur;
        if (this.change && cur != null && this.sections[cur].contains(document.querySelector(this.change.target))) this.change = null;
        this.markNav();
        this.paint();
      }
    }, { rootMargin: "-40% 0px -55% 0px" });
    for (const s of this.sections) if (s) io.observe(s);
  }

  /**
   * One filled button per screen: while one of the page's own primary buttons (such as the
   * form's "Find my fit") is on screen, the bar does not show its own.
   */
  watchSubmit() {
    let queued = false;
    const check = () => {
      queued = false;
      const top = 64;
      const bottom = window.innerHeight - 90;
      const seen = [...document.querySelectorAll("main .btn.primary")].some((b) => {
        if (!b.offsetParent) return false;
        const r = b.getBoundingClientRect();
        return r.bottom > top && r.top < bottom;
      });
      if (seen !== this.submitInView) { this.submitInView = seen; this.paint(); }
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(check); } };
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    document.addEventListener("toggle", queue, true);
    this.page.onChange(queue);
    check();
  }

  markNav() {
    const id = this.current != null ? this.sections[this.current].id : null;
    for (const a of this.links) {
      if (id && a.getAttribute("href") === `#${id}`) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    }
  }

  paint() {
    const UX = this.UX;
    if (!UX) return;
    const i = this.current;
    if (this.change) {
      const target = this.change.target;
      UX.bar.set({ status: `${this.change.text} by the assistant`, mainLabel: "See it", mainHref: target, hideAsk: false, mainAction: () => {
        UX.reveal(target, { block: "start" });
        this.change = null;
        this.paint();
      } });
      return;
    }
    if (i == null || i >= STEPS.length) {
      UX.bar.set({ status: "", mainLabel: "", mainHref: "", mainAction: null, hideAsk: false });
      return;
    }
    const s = STEPS[i];
    const status = `Step ${i + 1} of ${STEPS.length} · ${s.name}`;
    if (s.id === "measure" && this.page.measurementSource === "starter") {
      UX.bar.set({ status, mainLabel: this.submitInView ? "" : "Find my fit", mainHref: "#measure-form", mainAction: () => document.getElementById("measure-form").requestSubmit(), hideAsk: false });
    } else if (s.ask) {
      UX.bar.set({ status, mainLabel: this.submitInView ? "" : s.next, mainHref: s.href, mainAction: (ev) => UX.ask.go(ev), hideAsk: !this.submitInView });
    } else {
      UX.bar.set({ status, mainLabel: this.submitInView ? "" : s.next, mainHref: s.href, mainAction: null, hideAsk: false });
    }
  }

  /** "Steps" opens the six step links as a sheet above the bar (phones only). */
  bindSheet() {
    const btn = document.getElementById("bar-steps");
    const sheet = document.getElementById("steps-sheet");
    if (!btn || !sheet) return;
    const root = document.documentElement;
    const set = (open, returnFocus) => {
      root.classList.toggle("steps-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (open) (sheet.querySelector("[aria-current]") || sheet.querySelector("a")).focus();
      else if (returnFocus) btn.focus();
    };
    btn.addEventListener("click", () => set(!root.classList.contains("steps-open"), false));
    sheet.addEventListener("click", (e) => { if (e.target.closest("a") && root.classList.contains("steps-open")) set(false, false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("steps-open")) set(false, true); });
    document.addEventListener("click", (e) => {
      if (root.classList.contains("steps-open") && !sheet.contains(e.target) && !btn.contains(e.target)) set(false, false);
    });
    window.matchMedia("(min-width: 820px)").addEventListener("change", (e) => { if (e.matches) set(false, false); });
  }
}
