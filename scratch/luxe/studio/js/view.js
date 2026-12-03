// SZUGAR Studio page view: renders App.page's state into the DOM and turns the page's own
// controls into the page object's operations. Browser only (js/app.js loads it when the
// page is a real document). The design workspace has its own modules: design-dock.js (the
// reference tray and the New look / Edit / Options control), look-card.js, options-strip.js
// and lookbook-view.js; this file starts them and keeps them in step with the page. Never moves focus on its own; a refused form puts focus on
// the field to fix, a list it rebuilds keeps focus on the control that had it, and a
// control the visitor pressed that goes away (a removed card, the collective's button)
// hands focus to the nearest sensible place.
import { MODULES, KINDS } from "./garments/index.js";
import * as S from "./standard.js";
import { moduleName, optionsText, optionLabel, faceSpec, presetState, isDesignedPreset, _internals } from "./app.js";
import * as keep from "./keep.js";
import { StepsBar } from "./steps-bar.js";
import { DesignDock } from "./design-dock.js";
import { LookCard } from "./look-card.js";
import { OptionsStrip } from "./options-strip.js";
import { LookbookView } from "./lookbook-view.js";
import {
  SITE, COLLECTIVE, FACE_COLOURS, SIDE1_PRINTS, PRINT_NAMES, STARTER_MEASUREMENTS,
} from "./config.js";

const { MEASUREMENT_LABELS } = _internals;
const FORM_KEYS = ["bust", "waist", "hip", "hipDepth", "height", "upperArm", "thigh", "backLength", "armLength"];
const SCAN_FIGURES = ["height", "bust", "waist", "hip", "hipDepth", "upperArm", "thigh", "shoulder", "backLength", "armLength", "bodyRise"];
const IN = 2.54;
const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => `${round1(n)} cm`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const STATUS_WORDS = { fits: "Fits", loose: "Loose", tight: "Tight", wontfit: "Won’t fit" };
const NEW_TAB = "(opens in a new tab)";

/** A link to another site: opens in a new tab, so the studio keeps the visitor's work in this one. */
function outLink(href, text, attrs = {}) {
  return el("a", { href, target: "_blank", rel: "noopener", ...attrs }, text, el("span", { class: "sr-only", text: ` ${NEW_TAB}` }));
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "dataset") Object.assign(e.dataset, v);
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k in e && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children.flat()) if (c != null && c !== false) e.append(c);
  return e;
}

/** Open the disclosures around an element (ux-kit when loaded), and focus it if asked. */
function reveal(node, opts = {}) {
  if (!node) return null;
  if (window.UX) return window.UX.reveal(node, opts);
  for (let n = node; n; n = n.parentElement) if (n.tagName === "DETAILS") n.open = true;
  if (opts.focus) node.focus({ preventScroll: true });
  return node;
}
const OPTIONAL_KEYS = ["upperArm", "thigh", "backLength", "armLength"];
// pieces shown per designer before "More from …"
const COLLECTIVE_FIRST = 3;
// the ready-made outfits' button words (config.js keeps the full labels the assistant reads)
const PRESET_SHORT = { "cargo-set": "Cargo set", "column": "Chrome column", "wide-legs": "Wide legs" };
/**
 * The ready-made looks shown as chips: every preset not marked legacy (legacy ones stay accepted by
 * usePreset and the assistant, critique 14). With none marked yet, every preset is shown.
 */
export function chipPresets(presets) {
  const shown = presets.filter((p) => !p.legacy);
  return shown.length ? shown : presets.slice();
}
const presetCache = new Map();
/** The modules a designed preset puts on the page (checked once by the design rules), or null. */
function presetModules(p) {
  if (!presetCache.has(p)) {
    let mods = null;
    try { const st = presetState(p); mods = st.ok ? st.modules : null; } catch { mods = null; }
    presetCache.set(p, mods);
  }
  return presetCache.get(p);
}
/**
 * The ready-made look the outfit is now, piece for piece, or null. A designed preset compares the
 * cut and the fabric behaviour of every piece (so an edited look no longer shows it pressed); a
 * legacy one compares the Standard options of pieces that carry no cut.
 */
export function presetInUse(modules, presets) {
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
  const p = presets.find((x) => {
    if (isDesignedPreset(x)) {
      const exp = presetModules(x);
      return !!exp && exp.length === modules.length && exp.every((e, i) => {
        const mod = modules[i];
        return !mod.source && mod.kind === e.kind && JSON.stringify(mod.cut || null) === JSON.stringify(e.cut || null) && (mod.drape || "medium") === (e.drape || "medium");
      });
    }
    return x.modules.length === modules.length && x.modules.every((m, i) => {
      const mod = modules[i];
      return !mod.source && !mod.cut && mod.kind === m.kind && same(mod.options || {}, { ...MODULES[m.kind].defaults, ...m.options });
    });
  });
  return p ? p.id : null;
}
/** A chip's words: a designed look's name ("ORBIT"), or a legacy outfit's short label. */
function chipText(p) {
  const short = p.name || PRESET_SHORT[p.id];
  const full = String(p.label || "");
  return { text: short || full, label: short && full && full.toLowerCase() !== short.toLowerCase() ? `${short}: ${full.toLowerCase()}` : null };
}

/**
 * Liquid thorn in miniature: one poured tendril with two hooked spikes and an open oval
 * cell, in the line colour with a dark rim, on the ground colour (an inline SVG).
 */
function thornDot(c0, c1, c3) {
  const enc = (h) => encodeURIComponent(h);
  // the tendril is a tapered fill (poured, thick in the middle, pointed at the ends)
  const shapes = "<path d='M2 32C7 26 5.4 19 10.6 14.2S20.6 6.6 25.5-2C22.6 6.4 16.4 10 12.8 15.6S10.4 26.4 2 32Z'/>"
    + "<path d='M8.4 21.4Q13.6 21.6 17.2 16.4Q13.8 19.4 9.2 23.6Z'/>"
    + "<path d='M16.6 9.4Q12.8 10.2 10.8 7Q13.2 9 14.4 11.8Z'/>"
    + "<path fill-rule='evenodd' d='M19.6 18.4a3.4 4.8 -28 1 0 .01 0Zm1.3 1.6a1.7 3 -28 1 1-.01 0Z'/>";
  const svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'>"
    + `<g fill='${enc(c3)}' opacity='.4' transform='translate(.8 1)'>${shapes}</g>`
    + `<g fill='${enc(c1)}'>${shapes}</g>`
    + "<path d='M8.4 18.6C9.6 16 11.4 14.4 13.4 13' fill='none' stroke='%23fff' stroke-width='.9' stroke-linecap='round' opacity='.9'/>"
    + "</svg>";
  return `url("data:image/svg+xml,${svg}") center / cover no-repeat, ${c0}`;
}

/** A small two-face swatch: side 1 over side 2, as the cloth looks folded back. */
function faceDots(faces, label) {
  const dot = (f) => {
    const cs = f.colors && f.colors.length ? f.colors : ["#ccc"];
    const c0 = cs[0]; const c1 = cs[1] || "#EEF1F4"; const c3 = cs[3] || "#2A2F37";
    const bg = f.print === "plain" || cs.length === 1 ? c0
      : f.print === "chrome" ? `linear-gradient(160deg, #fff 0%, ${c0} 30%, #6B727C 50%, #F1F3F5 62%, ${c0} 100%)`
        // mercury: liquid-metal contour ripples (never straight stripes)
        : f.print === "flow" ? `linear-gradient(160deg, rgba(255, 255, 255, .35), transparent 55%), repeating-radial-gradient(ellipse 130% 90% at 0% 100%, ${c0} 0 4px, ${c1} 5px 6.5px, ${c0} 7.5px 11px)`
          : f.print === "holo" ? `linear-gradient(115deg, color-mix(in srgb, #CDBFEA 45%, ${c0}), color-mix(in srgb, #BFD8F2 45%, ${c0}), color-mix(in srgb, #B5E3DF 45%, ${c0}), color-mix(in srgb, #F1CBD3 45%, ${c0}))`
            : thornDot(c0, c1, c3);
    return el("span", { class: "dot", style: `background:${bg}` });
  };
  return el("span", { class: "face-dots", role: "img", "aria-label": label || `${faces.side1.name} and ${faces.side2.name}` }, dot(faces.side1), dot(faces.side2));
}

export class PageView {
  constructor(page) {
    this.page = page;
    this.units = "cm";
    this.previewLoading = null;
    this.scanModule = null;
    this.patternIndex = null;
    this.layoutIndex = 0;
    this.collectiveKind = "all";
    this.collectiveOpen = new Set(); // designers whose "More from …" the visitor opened
    this.keys = {};
    this.marked = new Map();
  }

  init() {
    const rebuild = (c, k, b) => this.rebuild(c, k, b);
    this.dock = new DesignDock(this.page, { setMsg: (n, t, k) => this.setMsg(n, t, k), rebuild });
    this.card = new LookCard(this.page, { rebuild, stageKey: () => this.stageKey(), onSay: (t) => this.setMsg($("#refs-msg"), t) });
    this.options = new OptionsStrip(this.page, { rebuild });
    this.lookbook = new LookbookView(this.page, { onClosed: () => { if (this.page.preview.lookbook) this.page.setPreview({ lookbook: false }); } });
    this.bindTabs();
    this.bindMeasure();
    this.bindFit();
    this.bindScan();
    this.bindOutfit();
    this.bindPreview();
    this.dock.bind();
    this.card.bind();
    this.options.bind();
    this.bindPattern();
    this.bindEngine();
    this.bindFabric();
    this.renderStatic();
    this.restoreWork();
    const asked = this.lookFromUrl();
    this.page.onChange(() => { this.render(); this.saveSoon(); });
    this.render();
    this.lazyPreview();
    this.bindCollectiveStart();
    void asked;
    this.keepDeepLink();
    this.steps = new StepsBar(this.page);
    this.steps.start();
  }

  /**
   * ?look=<id> (the collection pages link with it): that ready-made look goes on the figure and the
   * page goes to the workspace. The address loses the parameter afterwards, so a reload keeps the
   * visitor's own work. Returns true when a look was asked for.
   */
  lookFromUrl() {
    let id = null;
    try { id = new URL(location.href).searchParams.get("look"); } catch { id = null; }
    if (!id) return false;
    const r = this.page.usePreset(id);
    if (!r.ok) this.outfitMsg($("#outfit-msg"), `There is no ready-made look called ${id}. ${r.reason}`, "bad");
    try {
      const u = new URL(location.href);
      u.searchParams.delete("look");
      if (r.ok && !u.hash) u.hash = "preview";
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch { /* the address stays as it was */ }
    return r.ok;
  }

  // ----- the visitor's work, kept in this tab (Back or a reload finds it as it was) -----
  restoreWork() {
    const snap = keep.loadState();
    keep.tidyUp();
    if (!snap) return;
    const r = this.page.restore(snap);
    if (!r.ok) return;
    if (r.wantsScanBody) this.restoreScan();
  }

  /** Measure the kept scan file again (it stays on the device) and show it in the preview, as before. */
  async restoreScan() {
    const rec = await keep.loadScan();
    if (!rec) {
      this.setMsg($("#measure-msg"), "Your scan's measurements are kept, but its shape could not be kept in this browser: choose the scan file again to see it in 3D.");
      return;
    }
    try {
      const mod = await this.loadScanModule();
      const result = await mod.measureScanFile({ name: rec.name, arrayBuffer: async () => rec.bytes }, { heightCm: rec.heightCm ?? undefined });
      if (this.page.restoreScanBody(result)) $("#scan-result").hidden = false;
    } catch (err) { console.error(err); }
  }

  saveSoon() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => keep.saveState(this.page.snapshot()), 250);
  }

  /**
   * A link to a section (such as #preview) lands on it even though the outfit, the
   * collective and the fonts fill in above it after the browser's own jump. Stops as soon
   * as the visitor scrolls, types or clicks, or after a few seconds.
   */
  keepDeepLink() {
    const id = decodeURIComponent(location.hash.slice(1));
    const target = id && /^[\w-]+$/.test(id) ? document.getElementById(id) : null;
    if (!target) return;
    if (id === "preview" || target.contains($("#stage"))) this.startPreview();
    let stopped = false;
    const stop = () => { stopped = true; for (const t of ["wheel", "touchstart", "keydown", "pointerdown"]) window.removeEventListener(t, stop, true); };
    for (const t of ["wheel", "touchstart", "keydown", "pointerdown"]) window.addEventListener(t, stop, { capture: true, passive: true });
    const align = () => { if (!stopped) target.scrollIntoView({ block: "start" }); };
    requestAnimationFrame(align);
    for (const ms of [300, 900, 1800, 3000]) setTimeout(align, ms);
    setTimeout(stop, 3200);
    window.addEventListener("load", align, { once: true });
  }

  // ----- helpers -----
  setMsg(node, text, kind = "") {
    node.textContent = text || "";
    node.className = `form-msg${kind ? " " + kind : ""}`;
  }

  /** A message about the outfit; it clears itself once the outfit changes again. */
  outfitMsg(node, text, kind = "") {
    this.setMsg(node, text, kind);
    this.msgOutfit = this.msgOutfit || {};
    this.msgOutfit[node.id] = JSON.stringify(this.page.modules);
  }

  clearStaleOutfitMsgs() {
    const now = JSON.stringify(this.page.modules);
    for (const [id, sig] of Object.entries(this.msgOutfit || {})) {
      if (sig !== now) { this.setMsg($(`#${id}`), ""); delete this.msgOutfit[id]; }
    }
  }

  /** Mark the field a refusal names (aria-invalid, described by the form's message). */
  markField(form, field, reason, msg = null) {
    for (const input of form.querySelectorAll("[aria-invalid]")) this.unmark(input);
    this.marked.delete(form);
    if (!field) return null;
    const input = form.querySelector(`[name="${CSS.escape(field)}"]`);
    if (input) {
      reveal(input, { scroll: false });
      input.setAttribute("aria-invalid", "true");
      input.setCustomValidity(reason || "");
      if (msg && msg.id) {
        input.dataset.describedBefore = input.getAttribute("aria-describedby") || "";
        input.setAttribute("aria-describedby", `${input.dataset.describedBefore} ${msg.id}`.trim());
      }
      this.marked.set(form, input);
    }
    return input;
  }

  unmark(input) {
    input.removeAttribute("aria-invalid");
    input.setCustomValidity("");
    if ("describedBefore" in input.dataset) {
      const before = input.dataset.describedBefore;
      if (before) input.setAttribute("aria-describedby", before); else input.removeAttribute("aria-describedby");
      delete input.dataset.describedBefore;
    }
  }

  /** Clear a form's last refusal once the state changes (such as a change the assistant made). */
  clearRefusal(form, msg) {
    if (String(msg.className).includes("bad")) this.setMsg(msg, "");
    const input = this.marked.get(form);
    if (input) { this.unmark(input); this.marked.delete(form); }
  }

  setValue(input, value) {
    if (!input || document.activeElement === input) return; // never overwrite what the visitor is typing
    const v = value == null ? "" : String(value);
    if (input.value !== v) input.value = v;
  }

  /** Rebuild a container only when its key changes; keep focus on the same control. */
  rebuild(container, key, build) {
    if (this.keys[container.id] === key) return false;
    this.keys[container.id] = key;
    const active = document.activeElement;
    const fk = active && container.contains(active) ? active.dataset.fk : null;
    container.replaceChildren(...[].concat(build()).filter(Boolean));
    if (fk) {
      const again = container.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
      if (again) again.focus({ preventScroll: true });
    }
    return true;
  }

  toDisplay(cm) { return cm == null ? "" : this.units === "in" ? round1(cm / IN) : cm; }

  // ----- tabs -----
  bindTabs() {
    const tabs = [$("#tab-manual"), $("#tab-scan")];
    const select = (tab) => {
      for (const t of tabs) {
        const on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        $(`#${t.getAttribute("aria-controls")}`).hidden = !on;
      }
    };
    for (const t of tabs) {
      t.addEventListener("click", () => select(t));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const next = tabs[(tabs.indexOf(t) + 1) % tabs.length];
          select(next); next.focus();
        }
      });
    }
    this.selectTab = (id) => select($(id));
  }

  // ----- measure -----
  bindMeasure() {
    const form = $("#measure-form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const data = {};
      for (const key of FORM_KEYS) {
        const raw = form.elements[key].value.trim();
        if (raw === "") { data[key] = null; continue; }
        const cm = this.boxCm(form.elements[key]);
        data[key] = cm === undefined ? raw : cm;
      }
      const result = this.page.setMeasurements(data, { source: "manual" });
      const msg = $("#measure-msg");
      if (!result.ok) {
        const input = this.markField(form, result.field, result.reason, msg);
        this.setMsg(msg, result.reason, "bad");
        if (input) input.focus();
        return;
      }
      this.markField(form, null);
      // every box now shows what is saved, the one the visitor is in too (93.37 saves as 93.4)
      for (const key of FORM_KEYS) this.showBox(form.elements[key], this.page.measurements[key]);
      // with every piece taken out there is no fit to name: the note says why
      if (result.note) this.setMsg(msg, `${result.setAside ? "" : "Saved. "}${result.note}${result.outfit.empty ? "" : ` ${this.fitHeadline(result.fit, result.outfit)}`}`, result.setAside ? "bad" : "ok");
      else this.setMsg(msg, result.outfit.empty ? "Saved." : `Saved. ${this.fitHeadline(result.fit, result.outfit)} Your outfit below is redrafted.`, "ok");
      // the answer is the fit card: bring its headline into view, under its "Your fit" heading,
      // clear of the sticky masthead (focus stays; the message says it)
      const head = $("#fit-headline");
      if (window.UX && !window.UX.inView(head)) $("#fit-h").scrollIntoView({ block: "start", behavior: window.UX.reducedMotion() ? "auto" : "smooth" });
    });
    // a starter figure is selected when its box is entered, so typing replaces it at once
    form.addEventListener("focusin", (e) => {
      const t = e.target;
      if (t.type === "number" && t.value !== "") requestAnimationFrame(() => { if (document.activeElement === t) t.select(); });
    });
    // Start again clears the work at once, and Undo (next to it) brings it back until the
    // visitor changes something else.
    $("#forget-work").addEventListener("click", async () => {
      const undo = { snap: this.page.snapshot(), scanRec: await keep.loadScan(), held: this.heldScanFile };
      clearTimeout(this.saveTimer);
      await keep.forgetAll();
      this.heldScanFile = null;
      this.quietFitSummary();
      this.page.reset();
      for (const key of FORM_KEYS) this.showBox(form.elements[key], this.page.measurements[key]);
      this.markField(form, null);
      this.undo = { ...undo, version: this.page.version };
      $("#undo-forget").hidden = false;
      this.setMsg($("#scan-msg"), "");
      this.setMsg($("#measure-msg"), "Started again: starter measurements and the first ready-made outfit, and no scan. Undo brings your work back.", "ok");
    });
    $("#undo-forget").addEventListener("click", async () => {
      const u = this.undo;
      this.dropUndo();
      if (!u) return;
      $("#forget-work").focus();
      if (u.scanRec) await keep.saveScan(u.scanRec);
      this.heldScanFile = u.held;
      this.quietFitSummary();
      const r = this.page.restore(u.snap);
      if (r.ok && r.wantsScanBody) this.restoreScan();
      this.setMsg($("#measure-msg"), r.ok ? "Your work is back." : "Your work could not be brought back.", r.ok ? "ok" : "bad");
    });
    // a typed figure no longer stands for the exact centimetres behind it
    form.addEventListener("input", (e) => { if (e.target.dataset && e.target.name !== "units") e.target.dataset.cm = ""; });
    form.addEventListener("change", (e) => {
      if (e.target.name !== "units" || e.target.value === this.units) return;
      // what is in each box now, typed or not, in cm (exact where the box still shows a figure as it was)
      const cms = FORM_KEYS.map((key) => this.boxCm(form.elements[key]));
      const typed = FORM_KEYS.map((key) => this.boxTyped(form.elements[key]));
      this.units = e.target.value;
      for (const u of $$(".unit", form)) u.textContent = this.units;
      FORM_KEYS.forEach((key, i) => {
        const input = form.elements[key];
        input.step = this.units === "in" ? "0.25" : "0.5";
        const cm = cms[i];
        const saved = this.page.measurements[key];
        if (cm === undefined) { input.dataset.shown = saved == null ? "" : String(this.toDisplay(saved)); return; } // not a number: left as typed, for the visitor to fix
        input.value = cm === null ? "" : String(this.toDisplay(cm));
        input.dataset.cm = cm === null ? "" : String(cm);
        // still typed-but-unsaved (or not) in the new units
        input.dataset.shown = typed[i] ? (saved == null ? "" : String(this.toDisplay(saved))) : input.value;
      });
    });
  }

  /**
   * The centimetres a measurement box stands for: null when blank, undefined when it isn't a
   * number. A figure left as shown keeps the exact centimetres behind it (no rounding drift
   * from switching units), else the typed figure is read in the units shown.
   */
  boxCm(input) {
    const raw = input.value.trim();
    if (raw === "") return null;
    const n = Number(raw);
    if (!Number.isFinite(n)) return undefined;
    for (const exact of [input.dataset.cm, this.page.measurements[input.name]]) {
      if (exact != null && exact !== "" && Number(this.toDisplay(Number(exact))) === n) return Number(exact);
    }
    return this.units === "in" ? round1(n * IN) : n;
  }

  /** Show a saved figure (cm) in a measurement box, in the units shown. */
  showBox(input, cm) {
    const v = cm == null ? "" : String(this.toDisplay(cm));
    if (input.value !== v) input.value = v;
    input.dataset.shown = v;
    input.dataset.cm = "";
  }

  /** True when a box holds a figure the visitor typed and has not saved (it differs from what was last shown). */
  boxTyped(input) {
    return "shown" in input.dataset && input.value !== input.dataset.shown;
  }

  /** The next change of the body-change slider's value (Start again, Undo) is not said aloud. */
  quietFitSummary() {
    this.lastFitChange = undefined;
    clearTimeout(this.fitSummaryTimer);
  }

  dropUndo() {
    this.undo = null;
    $("#undo-forget").hidden = true;
  }

  /** The fit in one sentence, or nothing when the outfit is empty (there is nothing drafted to name). */
  fitHeadline(fit, outfit) {
    if (outfit && outfit.empty) return "";
    if (fit.mode === "measure") return "Your pieces are drafted made to measure.";
    const parts = String(fit.band || "").split(" and ").filter(Boolean);
    const bands = parts.filter((b) => /^[A-F]$/.test(b));
    if (!parts.length) return "";
    if (bands.length === parts.length) return bands.length === 1 ? `Your fit band is ${bands[0]}.` : `Your fit bands are ${bands.join(" and ")}.`;
    if (!bands.length) return "No band fits, so your pieces are drafted made to measure.";
    return `Your fit band is ${bands.join(" and ")}, and made to measure where no band fits.`;
  }

  bindFit() {
    const form = $("#fit-form");
    form.addEventListener("change", () => {
      const mode = form.querySelector('input[name="fitMode"]:checked').value;
      const band = $("#fit-band").value;
      const r = this.page.setFitMode(mode === "measure" ? { mode } : { mode, band: band === "auto" ? null : band });
      // pieces it set aside make the message a warning, as when measurements are saved
      if (r.ok) { this.setMsg($("#fit-msg"), [r.note, this.fitHeadline(r.fit, r.outfit)].filter(Boolean).join(" "), r.setAside ? "bad" : r.note ? "ok" : ""); return; }
      // refused: nothing changed, so the controls go back to the fit in force, and say why
      const st = this.page.getState();
      this.renderFitControls(st.fit, true);
      const now = this.fitHeadline(st.fit, st.outfit);
      this.setMsg($("#fit-msg"), `${r.reason} Nothing changed${now ? `: ${now.replace(/^Y/, "y")}` : "."}`, "bad");
      this.fitMsgFor = this.fitMsgKey(st);
    });
    form.addEventListener("submit", (e) => e.preventDefault());
  }

  // ----- scan -----
  async loadScanModule() {
    if (!this.scanModule) this.scanModule = await import("./measure-scan.js");
    return this.scanModule;
  }

  bindScan() {
    const form = $("#scan-form");
    const msg = $("#scan-msg");
    const drop = $("#scan-drop");
    const fileInput = $("#scan-file");
    const tipsEl = $("#scan-tips");
    $("#tab-scan").addEventListener("click", async () => {
      if (tipsEl.childElementCount) return;
      try {
        const mod = await this.loadScanModule();
        for (const tip of mod.SCAN_TIPS) tipsEl.append(el("li", { text: tip }));
      } catch (err) { console.error(err); }
    });
    fileInput.addEventListener("change", () => {
      const f = fileInput.files[0];
      $(".drop-title", drop).textContent = f ? f.name : "Choose your scan file";
    });
    /** Empty the drop zone (a refused or forgotten file must not look chosen). */
    const clearFile = () => {
      fileInput.value = "";
      $(".drop-title", drop).textContent = "Choose your scan file";
    };
    for (const type of ["dragenter", "dragover"]) drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.add("over"); });
    for (const type of ["dragleave", "drop"]) drop.addEventListener(type, () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      if (e.dataTransfer.files.length) { fileInput.files = e.dataTransfer.files; fileInput.dispatchEvent(new Event("change")); }
    });
    /** The height typed for the scan (cm), undefined when blank, or null after reporting a bad one. */
    const readHeight = () => {
      const heightRaw = $("#scan-height").value.trim();
      const heightCm = heightRaw ? Number(heightRaw) : undefined;
      if (heightRaw && (!Number.isFinite(heightCm) || heightCm < 130 || heightCm > 210)) {
        this.setMsg(msg, "Height should be between 130 and 210 cm.", "bad");
        $("#scan-height").focus();
        return null;
      }
      return heightCm;
    };
    const run = async (fileLike, fromInput = false) => {
      const heightCm = readHeight();
      if (heightCm === null) return;
      this.setMsg(msg, "Measuring your scan… this stays on your device.");
      form.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      try {
        const mod = await this.loadScanModule();
        const result = await mod.measureScanFile(fileLike, { heightCm });
        this.page.holdScanResult(result);
        if (result.ok) {
          // kept in memory until the visitor uses this scan; then kept for this tab (keep.js)
          try { this.heldScanFile = { name: fileLike.name, bytes: await fileLike.arrayBuffer(), heightCm }; } catch { this.heldScanFile = null; }
        }
        if (result.ok) {
          this.setMsg(msg, this.page.scanBody ? "Done. Check the figures below: the 3D preview keeps your earlier scan until you use this one." : "Done. Check the figures below.", "ok");
        } else {
          // the refused file goes from the drop zone; a scan measured before stays below, as it was
          if (fromInput) clearFile();
          const earlier = this.page.scan.status === "measured" ? " Your earlier scan is still below, as it was." : "";
          this.setMsg(msg, `${fileLike.name ? `${fileLike.name}: ` : ""}${result.reason}${earlier}`, "bad");
        }
      } catch (err) {
        console.error(err);
        if (fromInput) clearFile();
        this.setMsg(msg, "Something went wrong reading that file. Try exporting it again as GLB or OBJ.", "bad");
      } finally {
        form.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      }
    };
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = fileInput.files[0];
      if (readHeight() === null) return;
      if (!f) { this.setMsg(msg, "Choose a scan file first, or try the sample scan.", "bad"); fileInput.focus(); return; }
      run(f, true);
    });
    $("#scan-sample").addEventListener("click", async () => {
      try {
        const res = await fetch(new URL("../samples/sample-body.obj", import.meta.url));
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = await res.arrayBuffer();
        run({ name: "sample-body.obj", arrayBuffer: async () => buf });
      } catch (err) {
        console.error(err);
        this.setMsg(msg, "The sample scan could not be loaded.", "bad");
      }
    });
    $("#scan-use").addEventListener("click", () => {
      const result = this.page.useScanMeasurements();
      if (!result.ok) { this.setMsg($("#scan-use-msg"), result.reason, "bad"); return; }
      if (this.heldScanFile) keep.saveScan(this.heldScanFile);
      this.setMsg($("#scan-use-msg"), `Measurements copied in.${this.fitHeadline(result.fit, result.outfit) ? ` ${this.fitHeadline(result.fit, result.outfit)}` : ""} The 3D preview now shows your scan.${result.note ? ` ${result.note}` : ""}`, result.setAside || result.leftOut ? "bad" : "ok");
    });
    $("#scan-forget").addEventListener("click", async () => {
      await keep.forgetScan();
      this.heldScanFile = null;
      this.page.forgetScan();
      clearFile();
      this.setMsg($("#scan-use-msg"), "");
      this.setMsg(msg, "Your scan is forgotten: its file and figures are deleted from this browser. Your measurements stay as they are.", "ok");
      fileInput.focus();
    });
    $("#scan-to-manual").addEventListener("click", () => { this.selectTab("#tab-manual"); $("#m-bust").focus(); });
  }

  // ----- outfit -----
  bindOutfit() {
    const presets = $("#presets");
    for (const p of chipPresets(this.page.presets)) {
      // a short label that fits a phone (a look's name); the full one is said too, after it
      const t = chipText(p);
      presets.append(el("button", { type: "button", class: `btn ghost small${isDesignedPreset(p) ? " chip-look" : ""}`, dataset: { preset: p.id }, "aria-pressed": "false", "aria-label": t.label, text: t.text }));
    }
    presets.addEventListener("click", (e) => {
      const b = e.target.closest("[data-preset]");
      if (!b) return;
      this.editOpen = null;
      const r = this.page.usePreset(b.dataset.preset);
      const p = this.page.presets.find((x) => x.id === b.dataset.preset);
      const words = p.name ? `${p.name}, ${String(p.label || "").toLowerCase()}` : String(p.label).toLowerCase();
      this.outfitMsg($("#outfit-msg"), r.ok ? `Outfit changed to: ${words.replace(/^(.+?), \1$/i, "$1")}.` : r.reason, r.ok ? "ok" : "bad");
    });

    // add a studio piece
    const kindSel = $("#add-kind");
    for (const k of KINDS) kindSel.append(el("option", { value: k, text: `${MODULES[k].label}${MODULES[k].role === "extension" ? " (zips on)" : ""}` }));
    const optsBox = $("#add-options");
    const buildOpts = () => {
      const spec = MODULES[kindSel.value];
      optsBox.replaceChildren(...Object.entries(spec.options).map(([name, values]) => el("label", {}, cap(name),
        el("select", { name: `add-${name}`, dataset: { option: name } }, values.map((v) => el("option", { value: v, text: optionLabel(v), selected: v === spec.defaults[name] }))))));
      if (!Object.keys(spec.options).length) optsBox.append(el("p", { class: "hint", text: spec.role === "base" ? "A base fits the body; its adjusters take it in and let it out." : "" }));
    };
    kindSel.addEventListener("change", buildOpts);
    buildOpts();
    $("#add-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const options = {};
      for (const s of $$("select[data-option]", optsBox)) options[s.dataset.option] = s.value;
      const r = this.page.addModule({ kind: kindSel.value, options });
      this.outfitMsg($("#add-msg"), r.ok ? `Added: ${moduleName(kindSel.value, options).toLowerCase()}.` : r.reason, r.ok ? "ok" : "bad");
    });

    // studio cloth
    const clothForm = $("#cloth-form");
    const printSel = $("#cloth-print");
    for (const p of SIDE1_PRINTS) printSel.append(el("option", { value: p, text: PRINT_NAMES[p] ?? "Plain" }));
    for (const side of ["side1", "side2"]) {
      const box = $(`#swatches-${side}`);
      for (const c of FACE_COLOURS) {
        box.append(el("button", { type: "button", class: "swatch", style: `background:${c.hex}`, title: c.name, "aria-label": `${side === "side1" ? "Side 1" : "Side 2"}: ${c.name}`, dataset: { colour: c.id, side } }));
      }
    }
    clothForm.addEventListener("click", (e) => {
      const b = e.target.closest(".swatch");
      if (!b) return;
      this.page.setFaces(null, { [b.dataset.side]: { colour: b.dataset.colour } });
    });
    printSel.addEventListener("change", () => this.page.setFaces(null, { side1: { print: printSel.value } }));
    clothForm.addEventListener("submit", (e) => e.preventDefault());

    // module cards: options, own cloth, remove
    const list = $("#outfit-list");
    list.addEventListener("change", (e) => {
      const card = e.target.closest("[data-index]");
      if (!card) return;
      const index = Number(card.dataset.index);
      let r;
      if (e.target.dataset.option) r = this.page.updateModule(index, { [e.target.dataset.option]: e.target.value });
      else if (e.target.dataset.cloth) {
        const [side, what] = e.target.dataset.cloth.split(".");
        r = e.target.value === "outfit" ? this.page.setFaces(index, null) : this.page.setFaces(index, { [side]: { [what]: e.target.value } });
      }
      if (r) this.outfitMsg($("#outfit-msg"), r.ok ? "" : r.reason, r.ok ? "" : "bad");
    });
    list.addEventListener("click", (e) => {
      // the piece's name picks it for "Edit this look" (aria-pressed; a glow on it in 3D)
      const pick = e.target.closest("[data-pick]");
      if (pick) {
        const i = Number(pick.dataset.pick);
        const sel = this.page.selection;
        this.page.select(sel && sel.pieceIndex === i ? null : { pieceIndex: i });
        return;
      }
      // Edit opens the row's options, fit sentence and cloth in place (kept open across redraws)
      const edit = e.target.closest("[data-edit]");
      if (edit) {
        const index = Number(edit.dataset.edit);
        const open = edit.getAttribute("aria-expanded") !== "true";
        for (const other of $$("[data-edit]", list)) {
          const on = other === edit && open;
          other.setAttribute("aria-expanded", String(on));
          $(`#${other.getAttribute("aria-controls")}`).hidden = !on;
        }
        // the open row follows its piece (by object, as flashModule does), not its index
        this.editOpen = open ? this.page.modules[index] : null;
        this.editIndex = open ? index : -1;
        return;
      }
      const b = e.target.closest("[data-remove]");
      if (!b) return;
      const index = Number(b.dataset.remove);
      const name = this.page.getState().outfit.modules[index].name;
      if (this.editOpen === this.page.modules[index]) this.editOpen = null;
      const r = this.page.removeModule(index);
      const left = this.page.modules.length;
      this.outfitMsg($("#outfit-msg"), r.ok ? `Removed: ${name.toLowerCase()}.${left ? "" : " Your outfit is empty: add a piece, or pick a ready-made outfit."}` : r.reason, r.ok ? "ok" : "bad");
      if (!r.ok) return;
      // the card that had focus is gone: the next card's Remove (or the last one), else the add-piece control
      const next = left ? $(`[data-fk="rm-${Math.min(index, left - 1)}"]`, list) : $("#add-kind");
      if (next) reveal(next, { focus: true });
    });

    // collective
    const filter = $("#collective-kind");
    filter.append(el("option", { value: "all", text: "Every kind" }), ...KINDS.map((k) => el("option", { value: k, text: MODULES[k].label })));
    filter.addEventListener("change", () => { this.collectiveKind = filter.value; this.keys["collective-grid"] = null; this.render(); });
    $("#collective-grid").addEventListener("click", (e) => {
      const add = e.target.closest("[data-add-piece]");
      if (add) {
        const r = this.page.addModule({ source: { designer: add.dataset.designer, pieceId: add.dataset.addPiece } });
        this.outfitMsg($("#collective-msg"), r.ok ? `Added ${add.dataset.name} to your outfit. It is drafted with the designer's cloth; see it on you below.` : r.reason, r.ok ? "ok" : "bad");
        return;
      }
      const retry = e.target.closest("[data-retry]");
      if (retry) this.loadCollective([COLLECTIVE.find((d) => d.id === retry.dataset.retry)]);
    });
    // "More from …" stays open across redraws (a new fit, a filter change)
    $("#collective-grid").addEventListener("toggle", (e) => {
      const d = e.target;
      if (!d.matches || !d.matches("details.piece-more")) return;
      if (d.open) this.collectiveOpen.add(d.dataset.designer); else this.collectiveOpen.delete(d.dataset.designer);
    }, true);
  }

  // ----- the collective's catalogues -----
  /**
   * The page contacts the designers' sites only when the visitor asks to see their pieces
   * (no request reaches a partner site on page load, so nothing happens behind the
   * visitor's back and the agent consent cards stay the only other way in).
   */
  bindCollectiveStart() {
    $("#collective-grid").addEventListener("click", (e) => {
      if (!e.target.closest("[data-load-collective]")) return;
      this.loadCollective();
    });
  }

  /**
   * Ask designers for their catalogues. The button the visitor pressed gives way to the
   * designers' panels, so focus goes to the section's heading; once every designer has
   * answered (or not), one polite message says what came back.
   */
  async loadCollective(designers = COLLECTIVE) {
    this.setMsg($("#collective-msg"), "");
    const asked = designers.map((d) => this.loadDesigner(d));
    const heading = $("#collective-h");
    heading.tabIndex = -1;
    heading.focus();
    await Promise.allSettled(asked);
    const st = this.page.getState();
    // the message is the collective's: after trying one designer again it still names every
    // designer, so one designer's answer never hides the others'
    const said = COLLECTIVE.map((d) => {
      const c = st.collective.find((x) => x.id === d.id);
      if (c && c.status === "loading") return `${d.name} is still being asked.`;
      if (!c || c.status !== "ready") return `${d.name} didn't answer just now.`;
      const n = c.piecesInYourFit.length;
      return `${d.name}: ${n ? `${n} piece${n > 1 ? "s" : ""}` : "nothing"} in your fit.`;
    });
    this.setMsg($("#collective-msg"), said.join(" "));
    this.collectiveSaidFor = this.keys["collective-grid"];
  }

  /**
   * Read a designer's public catalogue: through its action bridge (search_pieces, shared
   * with every site), the way agents read it, or else its catalogue.json. Offline is fine:
   * the panel says so and the rest of the studio works.
   */
  async loadDesigner(d) {
    this.page.collectiveLoading(d.id);
    // One quiet request first: the designer's icon loads only from a site that is up. A
    // refused connection or an error page (from a proxy or host) fails it at once, so
    // the panel says "offline" without waiting 10 s for the bridge's handshake.
    const reachable = await new Promise((resolve) => {
      const img = new Image();
      const done = (ok) => { clearTimeout(timer); img.onload = img.onerror = null; resolve(ok); };
      const timer = setTimeout(() => done(false), 6000);
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = new URL(`brand/favicon.png?probe=${Date.now()}`, d.url).href;
    });
    if (!reachable) { this.page.collectiveFailed(d.id, "it may be offline"); return; }
    const first = await this.viaBridge(d).then((data) => ({ data }), () => ({ failed: true }));
    if (first.data) { this.page.receiveCatalogue(d.id, first.data, "bridge"); return; }
    try {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), 8000);
      const res = await fetch(new URL("catalogue.json", d.url), { signal: ctl.signal, cache: "no-store" });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      this.page.receiveCatalogue(d.id, await res.json(), "catalogue.json");
    } catch {
      this.page.collectiveFailed(d.id, "it may be offline");
    }
  }

  async viaBridge(d) {
    const { ActionBridgeClient } = await import("../runtime/action-transport.js");
    const client = new ActionBridgeClient(new URL("bridge/action-bridge.html", d.url).href, d.name);
    try {
      await client.connect(false);
      const catalog = await client.request("catalog");
      if (!Array.isArray(catalog) || !catalog.some((a) => a.name === "search_pieces")) throw new Error("no search_pieces");
      const result = await client.request("execute", { name: "search_pieces", args: {}, requestId: `szugar-studio-${d.id}-${Date.now()}` });
      if (!result || !Array.isArray(result.pieces)) throw new Error("bad result");
      return result;
    } finally {
      client.dispose();
    }
  }

  // ----- preview -----
  bindPreview() {
    const form = $("#preview-form");
    form.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "motion") this.page.setPreview({ motion: t.value });
      if (t.name === "face") this.page.setPreview({ face: t.value });
      if (t.id === "p-rotate") this.page.setPreview({ autoRotate: t.checked });
      if (t.id === "p-change") { this.page.setPreview({ bodyChangeCm: Number(t.value) }); this.page.previewController?.flush?.(); }
    });
    $("#p-change").addEventListener("input", (e) => this.page.setPreview({ bodyChangeCm: Number(e.target.value) }));
    form.addEventListener("click", (e) => {
      const v = e.target.closest("[data-view]");
      if (v && this.page.previewController) {
        this.page.previewController.setView(v.dataset.view);
        for (const b of $$("[data-view]", form)) b.setAttribute("aria-pressed", String(b === v));
      }
      if (e.target.id === "p-change-reset") this.page.setPreview({ bodyChangeCm: 0 });
    });
    form.addEventListener("submit", (e) => e.preventDefault());
    // the buttons on the stage set the same controls (the assistant's set_preview moves them too)
    $("#sc-side1").addEventListener("click", () => this.page.setPreview({ face: "side1" }));
    $("#sc-side2").addEventListener("click", () => this.page.setPreview({ face: "side2" }));
    $("#sc-motion").addEventListener("click", () => {
      const still = this.page.preview.motion === "still";
      this.page.setPreview({ motion: still ? this.lastMotion || "sway" : "still" });
    });
  }

  /** Load the 3D preview now (it says so in the stage while it loads). */
  startPreview() {
    const stage = $("#stage");
    if (this.previewLoading) return;
    const loading = el("p", { class: "stage-msg", text: "Loading the 3D preview…" });
    stage.append(loading);
    this.previewLoading = import("./preview3d.js").then((mod) => {
      loading.remove();
      const ctl = mod.createPreview(stage, { label: "3D preview of your SZUGAR outfit. Drag to turn, pinch or scroll to zoom." });
      this.page.previewController = ctl;
      this.lastBodyKey = null;
      this.renderPreview();
    }).catch((err) => {
      console.error(err);
      stage.replaceChildren(el("p", { class: "stage-msg", text: "The 3D preview could not start on this device. The patterns and fabric still work." }));
    });
  }

  lazyPreview() {
    const stage = $("#stage");
    const start = () => this.startPreview();
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: "400px" });
      io.observe(stage);
    } else start();
  }

  renderPreview() {
    const ctl = this.page.previewController;
    const page = this.page;
    if (!ctl) return;
    const m = page.measurements;
    // The body is the scan the visitor chose to use (keyed by which scan, not its waist
    // height: two scans of one person often share it), else the mannequin.
    const scan = page.useScanBody && page.scanBody;
    const bodyKey = scan ? `scan:${scan.id}` : JSON.stringify(m);
    if (bodyKey !== this.lastBodyKey) {
      if (scan) {
        ctl.setBodyFromMesh(scan.mesh, { waistY: scan.waistY, hipY: scan.hipY, measurements: scan.measured });
      } else {
        ctl.setBodyFromMeasurements({
          heightCm: m.height || STARTER_MEASUREMENTS.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth,
          upperArm: m.upperArm, thigh: m.thigh, armLength: m.armLength, elbow: m.elbow, wrist: m.wrist,
        });
      }
      this.lastBodyKey = bodyKey;
      this.lastOutfitKey = null;
    }
    const drafts = page.previewDrafts();
    const oKey = JSON.stringify(drafts.map((d) => [d.kind, d.band, d.fitMode, d.shape3d, d.faces]));
    if (oKey !== this.lastOutfitKey) {
      ctl.setFace(page.preview.face);
      ctl.setBodyChange(page.preview.bodyChangeCm);
      ctl.setOutfit(drafts);
      this.lastOutfitKey = oKey;
      this.lastFace = page.preview.face;
      this.lastChange = page.preview.bodyChangeCm;
    }
    if (this.lastFace !== page.preview.face) { ctl.setFace(page.preview.face); this.lastFace = page.preview.face; }
    if (this.lastChange !== page.preview.bodyChangeCm) { ctl.setBodyChange(page.preview.bodyChangeCm); this.lastChange = page.preview.bodyChangeCm; }
    ctl.setMotion(page.preview.motion);
    ctl.setAutoRotate(page.preview.autoRotate);
    if (typeof ctl.setOutline === "function" && !!ctl.outline !== !!page.preview.outline) ctl.setOutline(!!page.preview.outline);
    this.highlightPiece(ctl, drafts);
  }

  /** A string that changes whenever the garments on the stage, the side out or the outline do. */
  stageKey() {
    if (!this.page.previewController || !this.lastOutfitKey) return "";
    return `${this.lastOutfitKey}|${this.page.preview.face}|${this.page.preview.outline ? 1 : 0}|${this.lastBodyKey}`;
  }

  /**
   * The picked piece glows softly in 3D (an emissive rim on its cloth), so the visitor sees what
   * "Edit this look" will change. Uses preview3d's setHighlight when it has one.
   */
  highlightPiece(ctl, drafts) {
    const sel = this.page.selection;
    const idx = sel && Number.isInteger(sel.pieceIndex) ? drafts.findIndex((d) => d.index === sel.pieceIndex) : -1;
    const key = `${this.lastOutfitKey}|${idx}|${this.page.preview.outline ? 1 : 0}`;
    if (key === this.lastHighlight) return;
    this.lastHighlight = key;
    if (typeof ctl.setHighlight === "function") { ctl.setHighlight(idx); return; }
    const group = ctl._three && ctl._three.outfitGroup;
    if (!group) return;
    const cloth = group.children.filter((m) => /:cloth$/.test(m.name || ""));
    cloth.forEach((m, i) => {
      const mat = m.userData && m.userData.faceMat;
      if (!mat || !mat.emissive) return;
      const on = i === idx && !this.page.preview.outline;
      mat.emissive.setRGB(on ? 0.05 : 0, on ? 0.33 : 0, on ? 0.4 : 0);
      mat.emissiveIntensity = on ? 1 : 0;
    });
    ctl.setFace(this.page.preview.face); // redraws
  }

  // ----- patterns -----
  bindPattern() {
    $("#pattern-pick").addEventListener("change", (e) => {
      this.patternIndex = e.target.value === "all" ? null : Number(e.target.value);
      this.patternModule = this.patternIndex == null ? null : this.page.modules[this.patternIndex];
      this.keys["pattern-view"] = null;
      this.render();
    });
    $("#dl-svg").addEventListener("click", () => {
      const svg = this.page.patternSVG(this.patternIndex);
      if (!svg) return;
      this.download(svg, `${this.patternFileStem()}.svg`, "image/svg+xml");
      this.setMsg($("#pattern-msg"), `Downloaded ${this.patternFileStem()}.svg (real size: 1 unit = 1 cm).`, "ok");
    });
    $("#print-tiles").addEventListener("click", () => this.printAtHome($("#paper").value));
    // the page count and the kit list follow the paper size at once
    $("#paper").addEventListener("change", () => this.renderPatterns(this.page.getState()));
  }

  patternFileStem() {
    const st = this.page.getState();
    const mods = st.outfit.modules;
    const which = this.patternIndex == null ? "outfit" : mods[this.patternIndex].kind;
    // the bands of the pieces in this file (a top and a bottom half may differ; a group with
    // no band that fits is made to measure)
    const idx = this.patternIndex == null ? (this.page.derived && this.page.derived.makeIdx) || [] : [this.patternIndex];
    const parts = [...new Set(idx.map((i) => mods[i]).filter(Boolean).map((m) => (m.fitMode === "measure" ? "made-to-measure" : `band-${m.band}`)))];
    return `szugar-${which}-${parts.length ? parts.join("-") : "pattern"}`;
  }

  download(text, filename, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = el("a", { href: url, download: filename });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  printAtHome(paper) {
    const tiles = this.page.printTiles(paper, this.patternIndex);
    if (!tiles.pages || !tiles.pages.length) return;
    let sheet = $(".print-sheet");
    if (!sheet) { sheet = el("div", { class: "print-sheet" }); document.body.append(sheet); }
    sheet.replaceChildren();
    for (const pg of tiles.pages) {
      const div = el("div", { class: "page" });
      div.innerHTML = pg.svg; // generated by garments/common.js from numbers and escaped labels
      sheet.append(div);
    }
    let sizeStyle = $("#print-page-size");
    if (!sizeStyle) { sizeStyle = el("style", { id: "print-page-size" }); document.head.append(sizeStyle); }
    sizeStyle.textContent = `@page { size: ${paper === "Letter" ? "letter" : "A4"} portrait; margin: 0; }`;
    document.body.classList.add("printing");
    const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    this.setMsg($("#pattern-msg"), `${tiles.pages.length} pages (${tiles.rows} rows × ${tiles.cols} columns) sent to your printer.`, "ok");
    window.print();
    setTimeout(done, 1000);
  }

  // ----- the Pattern Making engine (made to measure, in this browser) -----
  bindEngine() {
    const msg = $("#engine-msg");
    const bar = $("#engine-progress");
    // the page asks before the one-time download; the visitor answers in a small dialog
    this.page.engineConfirm = (info) => this.confirmEngine(info);
    this.page.engineProgress = (p) => {
      bar.hidden = false;
      if (Number.isFinite(p && p.fraction)) bar.value = Math.max(0, Math.min(1, p.fraction)); else bar.removeAttribute("value");
      const words = { download: "Downloading the pattern engine", ready: "Starting the pattern engine", drafting: "Drafting your pattern", done: "Done" }[p && p.stage] || "Working";
      this.setMsg(msg, `${words}…${Number.isFinite(p && p.fraction) ? ` ${Math.round(p.fraction * 100)}%` : ""}`);
    };
    $("#engine-draft").addEventListener("click", async () => {
      const btn = $("#engine-draft");
      btn.disabled = true;
      this.setMsg(msg, "Asking the pattern engine…");
      try {
        const r = await this.page.draftPatternWithEngine({ format: $("#engine-format").value });
        if (!r.ok) this.setMsg(msg, r.reason, "bad");
        else {
          const ok = r.pieces.filter((p) => p.ok).length;
          this.setMsg(msg, `${ok} of ${r.pieces.length} piece${r.pieces.length > 1 ? "s" : ""} drafted by the engine. ${r.label || ""} ${r.advice || ""}`.replace(/\s+/g, " ").trim(), ok ? "ok" : "bad");
        }
      } catch (err) {
        console.error(err);
        this.setMsg(msg, "The pattern engine could not run in this browser. The studio's own patterns above still work.", "bad");
      } finally {
        btn.disabled = false;
        bar.hidden = true;
      }
    });
    $("#engine-files").addEventListener("click", (e) => {
      const b = e.target.closest("[data-engine-file]");
      if (!b) return;
      const piece = this.page.enginePattern && this.page.enginePattern.pieces[Number(b.dataset.piece)];
      const text = piece && piece.files && piece.files[b.dataset.engineFile];
      if (text == null) return;
      const name = b.dataset.engineFile;
      this.download(text, name, /\.svg$/i.test(name) ? "image/svg+xml" : /\.dxf$/i.test(name) ? "application/dxf" : "text/plain");
      this.setMsg(msg, `Downloaded ${name}.`, "ok");
    });
  }

  /** Consent for the one-time engine download: a small dialog with the page's own words. */
  confirmEngine({ megabytes, saveData, text } = {}) {
    return new Promise((resolve) => {
      let d = $("#engine-confirm");
      if (!d) {
        d = el("dialog", { class: "confirm-dialog", id: "engine-confirm", "aria-labelledby": "engine-confirm-h" });
        document.body.append(d);
      }
      const done = (yes) => { if (d.open) d.close(); resolve(yes); };
      d.replaceChildren(
        el("h2", { id: "engine-confirm-h", text: "Download the pattern engine?" }),
        el("p", { text: text || `The Pattern Making engine is about ${megabytes || 6} MB, downloaded once into this browser.` }),
        saveData ? el("p", { class: "hint", text: "Your browser asks to save data. The studio's own patterns need no download." }) : null,
        el("div", { class: "form-actions" },
          el("button", { type: "button", class: "btn primary", onclick: () => done(true), text: "Download and draft" }),
          el("button", { type: "button", class: "btn ghost", onclick: () => done(false), text: "Not now" })));
      d.addEventListener("cancel", () => resolve(false), { once: true });
      try { d.showModal(); } catch { resolve(false); }
    });
  }

  renderEngine() {
    const ep = this.page.enginePattern;
    const box = $("#engine-files");
    this.rebuild(box, ep ? String(ep.at) : "none", () => {
      if (!ep) return [];
      const mods = this.page.getState().outfit.modules;
      return ep.pieces.flatMap((p, k) => Object.keys(p.files || {}).map((name) => el("li", {},
        el("button", { type: "button", class: "btn ghost small", dataset: { engineFile: name, piece: k, fk: `ef-${k}-${name}` } }, `Download ${name}`),
        el("span", { class: "hint", text: ` ${mods[p.index] ? mods[p.index].name : p.kind}${p.method ? `, ${p.method}` : ""}` }))));
    });
  }

  // ----- fabric -----
  bindFabric() {
    $("#fabric-form").addEventListener("change", (e) => {
      if (e.target.id === "layout-pick") { this.layoutIndex = Number(e.target.value); this.keys["layout-view"] = null; this.render(); return; }
      const r = this.page.setFabric({ widthCm: Number($("#f-width").value), directional: $("#f-directional").checked });
      const f = r.ok && r.fabric;
      this.setMsg($("#fabric-msg"), !r.ok ? r.reason : f.perFace && f.perFace.length ? `${f.side1Metres.toFixed(1)} m of side 1 and ${f.side2Metres.toFixed(1)} m of side 2, ${f.widthCm} cm wide.` : "", r.ok ? "" : "bad");
    });
    $("#fabric-form").addEventListener("submit", (e) => e.preventDefault());
  }

  renderStatic() {
    const etsy = $("#etsy-line");
    if (SITE.patternShopUrl) etsy.append("Prefer a ready-printed pattern? ", outLink(SITE.patternShopUrl, SITE.patternShopLabel));
    const links = $("#collective-links");
    links.append(...COLLECTIVE.flatMap((d, i) => [i ? ", " : "", outLink(d.url, d.name)]), " and ",
      outLink(SITE.fabricShopUrl, SITE.fabricShopName));
    // band strip in the fit card
    $("#band-strip").append(...S.FIT_BANDS.map((b) => el("li", { dataset: { band: b.id } }, el("b", { text: b.id }), el("span", { text: b.uk }))));
    const bandSel = $("#fit-band");
    for (const b of S.FIT_BANDS) bandSel.append(el("option", { value: b.id, text: `Band ${b.id} (UK ${b.uk})` }));
  }

  // ======================================================================
  // render everything from state
  // ======================================================================
  render() {
    const st = this.page.getState();
    // Undo (after Start again) lasts until the visitor, or the assistant, changes something else
    if (this.undo && st.version !== this.undo.version) this.dropUndo();
    this.renderMeasure(st);
    this.renderFit(st);
    this.renderScan(st);
    this.renderOutfit(st);
    this.renderCollective(st);
    this.renderPreviewPanel(st);
    this.renderPreview();
    this.renderPatterns(st);
    this.renderFabric(st);
    this.renderDesign(st);
  }

  /** The design workspace: tray, look card, options and the Lookbook, and a new look's arrival. */
  renderDesign(st) {
    this.dock.render(st);
    this.card.render(st);
    this.options.render(st);
    this.renderEngine();
    // a new design (make_design, Develop this, a look from the history): the card glows, and the
    // stage comes into view when the visitor is not in the chat (the copy above the chat shows it there)
    const id = st.look ? st.look.id : null;
    if (this.seenLook !== undefined && id && id !== this.seenLook) {
      const look = this.page.looks.find((l) => l.id === id);
      if (look && look.mode !== "preset") {
        this.card.pulse();
        const stage = $("#stage");
        const chatting = window.UX && window.UX.inView && window.UX.inView($("#assistant"));
        if (!chatting && window.UX && !window.UX.inView(stage)) stage.scrollIntoView({ block: "center", behavior: window.UX.reducedMotion() ? "auto" : "smooth" });
      }
    }
    this.seenLook = id;
    // the Lookbook follows the page's preview.lookbook (the card's button or the assistant's set_preview)
    if (st.preview.lookbook && !this.lookbook.isOpen) {
      if (!this.page.previewController) { this.startPreview(); this.previewLoading.then(() => { if (this.page.preview.lookbook && !this.lookbook.isOpen) this.lookbook.open(); }); }
      else this.lookbook.open();
    } else if (!st.preview.lookbook && this.lookbook.isOpen) this.lookbook.close({ fromPage: true });
  }

  renderMeasure(st) {
    const form = $("#measure-form");
    this.clearRefusal(form, $("#measure-msg"));
    // the boxes follow the measurements only when those change (a save, a scan, the
    // assistant): any other change leaves figures the visitor has typed but not saved
    const shown = JSON.stringify(st.measurements);
    if (shown !== this.shownMeasurements) {
      const before = this.shownMeasurements ? JSON.parse(this.shownMeasurements) : null;
      this.shownMeasurements = shown;
      if (before && OPTIONAL_KEYS.some((k) => before[k] !== st.measurements[k])) form.querySelector(".more-measures").open = true;
      for (const key of FORM_KEYS) {
        const input = form.elements[key];
        if (this.boxTyped(input)) {
          // a figure the visitor typed and has not saved stays, in any box, unless that same
          // measurement changed (the assistant set it); the box they are typing in always stays
          if (document.activeElement === input) continue;
          if (before && before[key] === st.measurements[key]) continue;
        }
        this.showBox(input, st.measurements[key]);
      }
    }
    $("#measure-source").textContent = {
      starter: "Starter figures for a typical UK 10. Type yours over them.",
      manual: "Using the measurements you typed.",
      scan: "Using your scan's measurements. You can correct any of them here.",
    }[st.measurementSource] || "";
  }

  /** The fit controls show the fit in force; force: even the control the visitor is on. */
  renderFitControls(f, force = false) {
    for (const r of $$('input[name="fitMode"]')) r.checked = r.value === f.mode;
    const sel = $("#fit-band");
    sel.disabled = f.mode === "measure";
    if (force) sel.value = f.chosenBand || "auto"; else this.setValue(sel, f.chosenBand || "auto");
  }

  fitMsgKey(st) {
    return JSON.stringify([st.fit.mode, st.fit.chosenBand, st.measurements, this.page.modules]);
  }

  renderFit(st) {
    const f = st.fit;
    this.renderFitControls(f);
    // a refusal or confirmation in the fit card goes once the fit, the measurements or the
    // outfit change another way (its figures and pieces would no longer be true)
    const fitKey = this.fitMsgKey(st);
    if (this.fitMsgFor !== undefined && this.fitMsgFor !== fitKey) this.setMsg($("#fit-msg"), "");
    this.fitMsgFor = fitKey;
    const sel = $("#fit-band");
    const auto = sel.querySelector('option[value="auto"]');
    // a group whose pieces were set aside is still shown, so its note can say why
    const used = new Set([...st.outfit.modules, ...st.outfit.setAside].map((m) => (["bodice", "sleeve"].includes(m.kind) ? "top" : "bottom")));
    const groups = Object.entries(f.groups).filter(([g]) => used.has(g) || !used.size);
    const suggested = [...new Set(Object.values(f.groups).map((g) => g.suggestedBand).filter(Boolean))];
    auto.textContent = `Suggested for you${suggested.length ? ` (${suggested.join(" and ")})` : ""}`;

    // headline + band strip, rebuilt only when its words change. Not a live region: the
    // message of the form the visitor used says the new fit once.
    const head = $("#fit-headline");
    const half = { top: "Top", bottom: "Bottom" };
    const labels = [...new Set(groups.map(([, g]) => (g.mode === "band" ? g.band : "made to measure")))];
    // every group shown drafts nothing (its pieces were all set aside): never say how they are drafted
    const nothing = groups.length > 0 && groups.every(([, g]) => g.draftsNothing);
    const starter = st.measurementSource === "starter";
    this.rebuild(head, JSON.stringify([f.mode, f.followsMeasurements, groups.map(([id, g]) => [id, g.mode, g.band]), nothing, starter]), () => {
      if (nothing) {
        return [el("span", { class: "fit-big", text: f.mode === "measure" || labels.every((x) => x === "made to measure") ? "Made to measure" : `Band ${labels.join(" and ")}` }),
          el("span", { class: "fit-sub", text: "nothing in your outfit can be drafted for these measurements yet: the pieces are set aside (see the notes below)" })];
      }
      if (f.mode === "measure") {
        return [el("span", { class: "fit-big", text: "Made to measure" }), el("span", { class: "fit-sub", text: `drafted at your measurements + ${f.adjustRangeCm / 2} cm, worn at the middle setting: ±${f.adjustRangeCm / 2} cm of room` })];
      }
      // a group with no band that fits falls back to made to measure: name it, never hide it
      if (labels.length === 1 && labels[0] !== "made to measure") {
        return [el("span", { class: "fit-big" }, "Band ", el("b", { text: labels[0] })),
          el("span", { class: "fit-sub", text: `UK ${S.FIT_BANDS.find((b) => b.id === labels[0]).uk}${f.followsMeasurements ? (starter ? ", from starter figures" : ", from your measurements") : ", your choice"}` })];
      }
      if (labels.length === 1) {
        return [el("span", { class: "fit-big", text: "Made to measure" }),
          el("span", { class: "fit-sub", text: "no band A–F fits these measurements, so your pieces are drafted at your measurements + 5 cm" })];
      }
      const parts = groups.flatMap(([id, g], i) => [i ? " · " : "", `${half[id] || g.label} `, el("b", { text: g.mode === "band" ? g.band : "made to measure" })]);
      return [el("span", { class: "fit-big" }, ...parts),
        el("span", { class: "fit-sub", text: labels.includes("made to measure") ? "each half from the girths it touches; made to measure where no band fits" : "a different band for your top and your bottom half, each from the girths it touches" })];
    });
    const active = new Set(f.mode === "band" ? groups.map(([, g]) => g.band).filter(Boolean) : []);
    for (const li of $$("#band-strip li")) li.classList.toggle("on", active.has(li.dataset.band));

    const box = $("#fit-groups");
    const key = JSON.stringify([f, [...used]]);
    this.rebuild(box, key, () => groups.map(([, g]) => {
      const rows = g.girths.map((k) => {
        if (g.mode === "measure") return el("li", {}, el("b", { text: `${cap(k)} ${fmt(st.measurements[k])}` }), g.draftsNothing ? ` would be drafted at ${fmt(g.draftedAtCm[k])}` : ` drafted at ${fmt(g.draftedAtCm[k])}: lets out or takes in ${g.roomEachWayCm} cm`);
        const t = g.takeInCm[k];
        if (t < 0) return el("li", { class: "warn" }, el("b", { text: `${cap(k)} ${fmt(st.measurements[k])}` }), ` is ${fmt(-t)} over the top of band ${g.band}: too tight`);
        // the adjusters take in at most the adjust range: never say a piece is taken in more
        if (t > f.adjustRangeCm) return el("li", { class: "warn" }, el("b", { text: `${cap(k)} ${fmt(st.measurements[k])}` }), ` band top ${fmt(g.draftedAtCm[k])}: fully taken in (${fmt(f.adjustRangeCm)}), still ${fmt(t - f.adjustRangeCm)} loose`);
        return el("li", {}, el("b", { text: `${cap(k)} ${fmt(st.measurements[k])}` }), ` band top ${fmt(g.draftedAtCm[k])}: taken in ${fmt(t)} today, room to grow ${fmt(g.roomToGrowCm[k])}, to shrink ${fmt(g.roomToShrinkCm[k])}`);
      });
      return el("div", { class: "fit-group" },
        el("h4", {}, g.label, el("span", { class: "fit-group-band", text: g.mode === "band" ? `Band ${g.band}` : "Made to measure" })),
        el("ul", { class: "girths" }, rows),
        g.note ? el("p", { class: "note warn", text: g.note }) : null);
    }));
  }

  renderScan(st) {
    const sc = st.scan;
    $("#scan-result").hidden = sc.status !== "measured";
    if (sc.status !== "measured") return;
    const conf = $("#scan-confidence");
    // "Looks good." only when no figure is marked: the main figures can be good while a limb
    // figure (such as the thigh or the body rise) needs checking
    const toCheck = sc.figuresToCheck || [];
    const level = sc.confidence === "good" && toCheck.length ? "check" : sc.confidence;
    const label = sc.confidence === "good" && toCheck.length
      ? `The main figures look good. Check the ${toCheck.length > 1 ? "ones" : "one"} marked “check”: ${listAnd(toCheck.map((k) => MEASUREMENT_LABELS[k].toLowerCase()))}.`
      : { good: "Looks good.", check: "Mostly fine, but check the notes.", poor: "Some figures may be off. Check the notes." }[sc.confidence] || "";
    conf.textContent = label; conf.className = `confidence ${level}`;
    const figs = $("#scan-figures");
    const fc = this.page.scan.figureConfidence || {};
    figs.replaceChildren(...SCAN_FIGURES.filter((k) => sc.measured[k] != null).map((k) => el("div", { class: fc[k] && fc[k] !== "good" ? `fig-${fc[k]}` : "" },
      el("dt", { text: MEASUREMENT_LABELS[k] }), el("dd", { text: fmt(sc.measured[k]) }), fc[k] && fc[k] !== "good" ? el("span", { class: "fig-flag", text: "check" }) : null)));
    $("#scan-notes").replaceChildren(...[...sc.notes, ...this.page.scan.warnings].map((n) => el("li", { text: n })));
  }

  renderOutfit(st) {
    this.clearStaleOutfitMsgs();
    const o = st.outfit;
    const list = $("#outfit-list");
    const mods = this.page.modules;
    const prev = this.prevModules;
    this.prevModules = mods;
    if (prev && mods.length === prev.length + 1 && prev.every((m) => mods.includes(m))) {
      // a piece added (by the visitor or the assistant): outline its row for 2 s
      this.flashModule = mods.find((m) => !prev.includes(m));
      clearTimeout(this.flashTimer);
      this.flashTimer = setTimeout(() => {
        this.flashModule = null;
        for (const li of $$("#outfit-list .is-new")) li.classList.toggle("is-new", false);
      }, 2000);
    }
    this.newIndex = this.flashModule ? mods.indexOf(this.flashModule) : -1;
    // the open Edit row follows its piece when rows above it go (the visitor's ✕ or the
    // assistant's remove); a piece redrawn in place (an option or its cloth changed) keeps it open
    if (this.editOpen) {
      const at = mods.indexOf(this.editOpen);
      const slot = mods[this.editIndex];
      if (at !== -1) this.editIndex = at;
      else if (prev && prev !== mods && mods.length === prev.length && slot && !prev.includes(slot) && slot.kind === this.editOpen.kind) this.editOpen = slot;
      else { this.editOpen = null; this.editIndex = -1; }
    }
    // Rebuilt whenever anything a card shows changes, including the fit sentence and warnings.
    const picked = st.selection && Number.isInteger(st.selection.pieceIndex) ? st.selection.pieceIndex : -1;
    this.rebuild(list, JSON.stringify([o.modules.map((m) => [m.kind, m.name, m.options, m.madeBy, m.faces, m.band, m.fitMode, m.fitNow, m.warnings, m.shownIn3D, m.notShownBecause]), st.version > 0 && st.faces, picked]), () => {
      if (!o.modules.length) return el("li", { class: "empty" }, "Your outfit is empty. Pick a ready-made outfit above, or add a piece.");
      return o.modules.map((m, i) => {
        const spec = MODULES[m.kind];
        const faces = this.page.facesOf(this.page.modules, this.page.faces, i);
        const fromDesigner = typeof m.madeBy === "object";
        const opts = Object.entries(spec.options).map(([name, values]) => fromDesigner
          ? null
          : el("label", { class: "inline" }, cap(name), el("select", { dataset: { option: name, fk: `opt-${i}-${name}` }, "aria-label": `${spec.label}: ${name}` },
            values.map((v) => el("option", { value: v, text: optionLabel(v), selected: v === m.options[name] })))));
        const fit = m.fitNow;
        const cloth = fromDesigner ? null : el("details", { class: "more cloth" },
          el("summary", { class: "more__sum" }, el("span", { class: "more__line", text: m.faces.ownCloth ? "Its own cloth" : "Cloth: same as the outfit" }), el("span", { class: "more__hint", "aria-hidden": "true", text: "More" })),
          el("div", { class: "cloth-row" },
            el("label", { class: "inline" }, "Side 1", el("select", { dataset: { cloth: "side1.print", fk: `c1p-${i}` } },
              el("option", { value: "outfit", text: "outfit cloth" }), SIDE1_PRINTS.map((p) => el("option", { value: p, text: PRINT_NAMES[p] ?? "Plain", selected: m.faces.ownCloth && this.page.modules[i].faces.side1.print === p })))),
            el("select", { dataset: { cloth: "side1.colour", fk: `c1c-${i}` }, "aria-label": "Side 1 colour" },
              el("option", { value: "outfit", text: "outfit colour" }), FACE_COLOURS.map((c) => el("option", { value: c.id, text: c.name, selected: m.faces.ownCloth && this.page.modules[i].faces.side1.colour === c.id }))),
            el("label", { class: "inline" }, "Side 2", el("select", { dataset: { cloth: "side2.colour", fk: `c2c-${i}` } },
              el("option", { value: "outfit", text: "outfit plain" }), FACE_COLOURS.map((c) => el("option", { value: c.id, text: c.name, selected: m.faces.ownCloth && this.page.modules[i].faces.side2.colour === c.id }))))));
        // a compact row (swatch, name, band, fit, cloth) with its options, fit sentence and
        // cloth behind Edit; warnings stay in view
        const open = Boolean(this.editOpen) && this.editIndex === i;
        const note = (text, warn) => el("p", { class: `note${warn ? " warn" : ""}`, text });
        return el("li", { class: `module-card ${spec.role}${m.shownIn3D ? "" : " not-worn"}${this.newIndex === i ? " is-new" : ""}`, dataset: { index: i, uxEdit: "" } },
          el("div", { class: "module-row" },
            faceDots(faces),
            el("h4", { class: "module-name" }, fromDesigner ? m.name : el("button", { type: "button", class: "module-pick", dataset: { pick: i, fk: `pick-row-${i}` }, "aria-pressed": String(picked === i), "aria-label": `Pick ${m.name} for editing`, text: m.name })),
            el("p", { class: "module-meta" },
              el("span", { class: "tag-band", text: m.fitMode === "measure" ? `made to measure · joins band ${m.band}` : `band ${m.band}` }),
              fit ? el("span", { class: `status ${fit.status}`, text: STATUS_WORDS[fit.status] || fit.status }) : null,
              m.shownIn3D ? null : el("span", { class: "tag-kept", text: m.notShownBecause === "needs-base" ? `not worn: needs a ${MODULES[{ "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice" }[m.kind]].label.toLowerCase()}` : "kept to swap in" }),
              el("span", { class: "module-cloth", text: fromDesigner ? `by ${m.madeBy.designerName}` : `${faces.side1.name} / ${faces.side2.name}` })),
            el("div", { class: "module-btns" },
              el("button", { type: "button", class: "icon-btn", dataset: { edit: i, fk: `edit-${i}`, uxToggle: "" }, "aria-expanded": String(open), "aria-controls": `module-edit-${i}`, "aria-label": `${fromDesigner ? "Details" : "Edit"}: ${m.name}`, text: fromDesigner ? "Details" : "Edit" }),
              el("button", { type: "button", class: "icon-btn rm", dataset: { remove: i, fk: `rm-${i}` }, "aria-label": `Remove ${m.name}`, title: "Remove", text: "✕" }))),
          ...(m.warnings || []).map((w) => note(w, true)),
          el("div", { class: "module-edit", id: `module-edit-${i}`, hidden: !open },
            opts.some(Boolean) ? el("div", { class: "module-opts" }, opts) : null,
            fit ? el("p", { class: `fit-line ${fit.status}` }, el("span", { class: `status ${fit.status}`, text: STATUS_WORDS[fit.status] || fit.status }), ` ${sentence(fit.says)}`) : null,
            fromDesigner ? el("p", { class: "note" }, `${m.madeBy.pieceName}, made by ${m.madeBy.designerName} in its own cloth. `, outLink(m.madeBy.url, `See it at ${m.madeBy.designerName} ↗`), ".") : null,
            fromDesigner && m.madeBy.offer ? note(m.madeBy.offer.says, m.madeBy.offer.inStock === false) : null,
            cloth));
      });
    });
    const joins = $("#join-list");
    const kept = o.notShownIn3D.filter((i) => o.modules[i].notShownBecause === "kept");
    this.rebuild(joins, JSON.stringify([o.joinChecks, o.missing, o.notes, o.notShownIn3D, o.setAside]), () => [
      ...[...new Map(o.joinChecks.map((j) => [this.joinSentence(j, st), j])).entries()].map(([text, j]) => el("li", { class: j.ok ? "ok" : "bad" }, el("span", { class: "mark", "aria-hidden": "true", text: j.ok ? "✓" : "✕" }), text)),
      ...o.missing.map((m) => el("li", { class: "bad" }, el("span", { class: "mark", "aria-hidden": "true", text: "!" }), m)),
      ...o.notes.map((n) => el("li", {}, el("span", { class: "mark", "aria-hidden": "true", text: "·" }), n)),
      kept.length ? el("li", {}, el("span", { class: "mark", "aria-hidden": "true", text: "·" }),
        `Kept to swap in, not shown on the 3D body: ${kept.map((i) => keptName(o.modules[i])).join(", ")}. You wear one base and one length at a time.`) : null,
      ...o.setAside.map((x) => el("li", { class: "bad" }, el("span", { class: "mark", "aria-hidden": "true", text: "!" }), `Set aside: ${x.name}. It can't be drafted for you yet, and goes back in by itself once it can.`)),
    ]);
    const problems = o.joinChecks.filter((j) => !j.ok).length + o.missing.length + o.setAside.length;
    $("#join-sum").textContent = !o.modules.length ? "How the pieces join"
      : problems ? `How the pieces join: ${problems} thing${problems > 1 ? "s" : ""} to check`
        : o.modules.length === 1 ? "One piece: nothing to join yet" : `All ${o.modules.length} pieces join`;
    this.clearRefusal($("#add-form"), $("#add-msg"));
    const inUse = presetInUse(mods, this.page.presets);
    for (const b of $$("#presets [data-preset]")) b.setAttribute("aria-pressed", String(b.dataset.preset === inUse));
    // studio cloth
    const ch = st.faces.studioCloth.choice;
    this.setValue($("#cloth-print"), ch.side1.print);
    for (const b of $$("#cloth-form .swatch")) b.setAttribute("aria-pressed", String(ch[b.dataset.side].colour === b.dataset.colour));
    $("#cloth-names").textContent = `Side 1: ${st.faces.studioCloth.side1}. Side 2: ${st.faces.studioCloth.side2}.`;
    $("#cloth-preview").replaceChildren(faceDots({ side1: faceSpec(ch.side1, "side1"), side2: faceSpec(ch.side2, "side2") }));
  }

  joinSentence(j, st) {
    const words = { sleeve: "Sleeves zip on at the cap", "skirt-length": "The skirt length zips on 30 cm below the waist", "trouser-leg": "The trouser legs zip on 6 cm below the crotch" }[j.join] || j.join;
    const mods = st.outfit.modules;
    const ext = mods.find((m) => m.kind === j.pieces[1]);
    const c = ext && ext.joins.find((x) => x.join === j.join);
    if (!j.ok) return j.says;
    return `${words}: ${c ? Math.round(c.circumferenceCm) : "?"} cm, band ${ext ? ext.band : "?"} ✓`.replace(" ✓", "");
  }

  renderCollective(st) {
    const grid = $("#collective-grid");
    const groups = st.fit.groups;
    const key = JSON.stringify([st.collective, st.fit.mode, Object.values(groups).map((g) => g.band), this.collectiveKind]);
    // the count said once the catalogues came back goes stale when the fit changes
    if (this.collectiveSaidFor && this.collectiveSaidFor !== key) { this.collectiveSaidFor = null; if (!this.msgOutfit || !this.msgOutfit["collective-msg"]) this.setMsg($("#collective-msg"), ""); }
    $("#collective-kind").closest("label").hidden = st.collective.every((d) => d.status === "idle");
    if (st.collective.every((d) => d.status === "idle")) {
      this.rebuild(grid, key, () => el("div", { class: "collective-start" },
        el("button", { type: "button", class: "btn ghost", dataset: { loadCollective: "1", fk: "load-collective" }, text: "Show pieces from the collective" }),
        el("p", { class: "hint" }, "Reads the public catalogues of ", ...COLLECTIVE.flatMap((d, i) => [i ? " and " : "", d.name]), ". Nothing about you is sent.")));
      return;
    }
    this.rebuild(grid, key, () => st.collective.map((d) => {
      const c = this.page.collective[d.id];
      const head = el("header", { class: "designer-head" },
        el("h3", {}, outLink(d.url, d.name)),
        el("p", { class: "hint", text: `${d.look}. A fictional designer for this demo.` }));
      let body;
      if (d.status === "loading" || d.status === "idle") body = el("p", { class: "form-msg", text: `Asking ${d.name} for its catalogue…` });
      else if (d.status === "failed") {
        body = el("div", { class: "offline" }, el("p", { text: `${d.name} didn't answer just now (${d.reason}). The rest of the studio works without it.` }),
          el("button", { type: "button", class: "btn ghost small", dataset: { retry: d.id, fk: `retry-${d.id}` }, text: "Try again" }));
      } else {
        const pieces = d.piecesInYourFit.filter((p) => this.collectiveKind === "all" || p.kind === this.collectiveKind);
        const hidden = c.pieces.filter((p) => this.collectiveKind === "all" || p.kind === this.collectiveKind).length - pieces.length;
        const short = d.name.replace("SZUGAR × ", "");
        const card = (p) => {
          const full = c.pieces.find((x) => x.id === p.pieceId);
          const offer = p.yourBand && p.yourBand.stock > 0
            ? `Band ${p.yourBand.band} · £${p.yourBand.priceGBP} · ${p.yourBand.stock} in stock`
            : `Made to measure · £${p.madeToMeasure.priceGBP}${p.madeToMeasure.weeks ? ` · about ${p.madeToMeasure.weeks} weeks` : ""}`;
          const size = p.yourBand && p.yourBand.stock > 0 ? p.yourBand.band : "MTM";
          return el("li", { class: "piece" },
            faceDots(full.faces),
            el("div", { class: "piece-text" },
              el("h4", { text: p.name }),
              el("p", { class: "piece-kind", text: `${MODULES[p.kind].label}${optionsText(p.kind, p.options) ? ` · ${optionsText(p.kind, p.options)}` : ""}` }),
              el("p", { class: "piece-faces", text: `${p.faces.side1} / ${p.faces.side2}` }),
              el("p", { class: "piece-offer", text: offer })),
            el("div", { class: "piece-actions" },
              el("button", { type: "button", class: "btn small ghost", dataset: { addPiece: p.pieceId, designer: d.id, name: p.name, fk: `add-${p.pieceId}` }, text: "Try it on" }),
              outLink(`${d.url}#bag=${encodeURIComponent(p.pieceId)}:${size}:1`, `Put in my ${short} bag ↗`, { class: "small-link" })));
        };
        // the first few in view; the rest one tap away, so a phone screen is not all buttons
        const first = pieces.slice(0, COLLECTIVE_FIRST);
        const rest = pieces.slice(COLLECTIVE_FIRST);
        const more = rest.length ? el("details", { class: "more piece-more", open: this.collectiveOpen.has(d.id), dataset: { designer: d.id } },
          el("summary", { class: "more__sum" }, el("span", { class: "more__line", text: `More from ${short} (${rest.length})` }), el("span", { class: "more__hint", "aria-hidden": "true", text: "More" })),
          el("ul", { class: "piece-list" }, rest.map(card))) : null;
        body = el("div", {},
          pieces.length ? el("ul", { class: "piece-list" }, first.map(card)) : el("p", { text: `Nothing of this kind from ${d.name} in your fit right now.` }),
          more,
          hidden > 0 ? el("p", { class: "hint", text: `${hidden} other piece${hidden > 1 ? "s are" : " is"} not in stock in your band; every piece can also be made to measure at ${d.name}.` }) : null);
      }
      return el("section", { class: "designer", "aria-label": d.name }, head, body);
    }));
  }

  renderPreviewPanel(st) {
    const p = st.preview;
    for (const r of $$('input[name="motion"]')) r.checked = r.value === p.motion;
    for (const r of $$('input[name="face"]')) r.checked = r.value === p.face;
    $("#p-rotate").checked = p.autoRotate;
    $("#sc-side1").setAttribute("aria-pressed", String(p.face === "side1"));
    $("#sc-side2").setAttribute("aria-pressed", String(p.face === "side2"));
    if (p.motion !== "still") this.lastMotion = p.motion;
    $("#sc-motion").textContent = p.motion === "still" ? "Play" : "Pause";
    $("#sc-motion").setAttribute("aria-label", p.motion === "still" ? "Play the movement" : "Pause the movement");
    this.setValue($("#p-change"), p.bodyChangeCm);
    const changeText = p.bodyChangeCm === 0 ? "as you are today" : `${p.bodyChangeCm > 0 ? "+" : "−"}${Math.abs(p.bodyChangeCm)} cm on bust, waist and hip`;
    $("#p-change-out").textContent = changeText;
    $("#p-change").setAttribute("aria-valuetext", changeText.replace("−", "minus "));
    $("#body-source").textContent = p.bodySource === "your scan" ? "Showing your scanned body." : "Showing a mannequin built from your measurements.";
    const report = this.page.derived ? this.page.derived.fitReport : [];
    const worn = st.outfit.shownIn3D;
    const box = $("#fit-statuses");
    const keptIdx = st.outfit.notShownIn3D.filter((i) => st.outfit.modules[i].notShownBecause === "kept");
    const loneIdx = st.outfit.notShownIn3D.filter((i) => st.outfit.modules[i].notShownBecause === "needs-base");
    const loneText = loneIdx.length ? `Not worn: ${loneIdx.map((i) => `${st.outfit.modules[i].name.toLowerCase()}, which needs a ${MODULES[{ "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice" }[st.outfit.modules[i].kind]].label.toLowerCase()}`).join("; ")}.` : "";
    this.rebuild(box, JSON.stringify([report, worn, keptIdx, loneIdx]), () => [...worn.map((i) => {
      const r = report[i];
      const m = st.outfit.modules[i];
      if (!r) return null;
      return el("li", { class: r.status }, el("span", { class: `status ${r.status}`, text: STATUS_WORDS[r.status] || r.status }), el("b", { text: ` ${m.name}: ` }), sentence(r.message));
    }), keptIdx.length ? el("li", { class: "kept" }, el("b", { text: "Not shown: " }),
      `${listAnd(keptIdx.map((i) => { const m = st.outfit.modules[i]; return m.madeBy && typeof m.madeBy === "object" ? keptName(m) : m.name.toLowerCase(); }))}, kept to swap in. You wear one base and one length at a time, so the body shows the ${listAnd(worn.map((i) => st.outfit.modules[i].name.toLowerCase()))}.`) : null,
    loneText ? el("li", { class: "kept" }, loneText) : null]);
    this.announceFit(report, worn, st);
    const off = worn.filter((i) => report[i] && report[i].status !== "fits");
    $("#fit-sits-sum").textContent = !worn.length ? "How each piece sits"
      : off.length ? `${worn.length - off.length} of ${worn.length} pieces fit: ${listAnd(off.map((i) => `${st.outfit.modules[i].name.toLowerCase()} ${(STATUS_WORDS[report[i].status] || report[i].status).toLowerCase()}`))}`
        : `${worn.length === 1 ? "The piece fits" : `All ${worn.length} pieces fit`}`;
    const names = worn.map((i) => st.outfit.modules[i].name.toLowerCase());
    $("#stage").setAttribute("aria-label", names.length
      ? `3D preview: ${names.join(", ")}, ${p.face === "side1" ? "side 1 (statement) out" : "side 2 (matte) out"}, on ${p.bodySource}.${keptIdx.length ? ` Not shown: ${listAnd(keptIdx.map((i) => st.outfit.modules[i].name.toLowerCase()))}, kept to swap in.` : ""}${loneText ? ` ${loneText}` : ""}`
      : "3D preview: the outfit is empty.");
  }

  /**
   * One short spoken summary of the fit (which pieces stopped fitting), once the body-change
   * slider rests, instead of reading every card on every step. Only for the slider: other
   * changes are said by the message of the form the visitor used.
   */
  announceFit(report, worn, st) {
    const change = st.preview.bodyChangeCm;
    if (this.lastFitChange === undefined) this.lastFitChange = change;
    if (change === this.lastFitChange) return;
    this.lastFitChange = change;
    const off = worn.filter((i) => report[i] && report[i].status !== "fits")
      .map((i) => `${st.outfit.modules[i].name}: ${STATUS_WORDS[report[i].status] || report[i].status}`.toLowerCase());
    const text = !worn.length ? "" : `${change === 0 ? "As you are today" : `At ${change > 0 ? "plus" : "minus"} ${Math.abs(change)} cm`}: ${off.length ? off.join("; ") : `every piece fits`}.`;
    if (text === this.lastFitSummary) return;
    this.lastFitSummary = text;
    clearTimeout(this.fitSummaryTimer);
    this.fitSummaryTimer = setTimeout(() => { $("#fit-summary-live").textContent = text; }, 700);
  }

  /** A number that changes only when the drafts do (not when the body slider moves). */
  draftsKey() {
    const drafts = this.page.derived ? this.page.derived.drafts : null;
    if (drafts !== this.lastDrafts) { this.lastDrafts = drafts; this.draftsSeq = (this.draftsSeq || 0) + 1; }
    return this.draftsSeq || 0;
  }

  /** Print tiles for the page count, worked out again only when the drafts, the paper or the piece change. */
  tilesFor(paper, dk) {
    const key = `${dk}:${paper}:${this.patternIndex}`;
    if (this.tilesKey !== key) { this.tilesKey = key; this.tilesCache = this.page.printTiles(paper, this.patternIndex); }
    return this.tilesCache;
  }

  /**
   * Keep the pattern picker on the piece it was set to when the outfit changes: a removal
   * shifts the indexes after it; an edit replaces the piece in its place. A piece that
   * has gone takes the picker back to every piece.
   */
  followPatternPick() {
    const mods = this.page.modules;
    const was = this.patternModule;
    if (this.patternIndex != null && was && mods[this.patternIndex] !== was) {
      const j = mods.indexOf(was);
      const sameSlot = this.patternModules && this.patternModules.length === mods.length && mods[this.patternIndex] && mods[this.patternIndex].kind === was.kind;
      this.patternIndex = j >= 0 ? j : sameSlot ? this.patternIndex : null;
    }
    this.patternModule = this.patternIndex == null ? null : mods[this.patternIndex];
    this.patternModules = mods;
  }

  renderPatterns(st) {
    const make = (this.page.derived && this.page.derived.makeIdx) || [];
    const pick = $("#pattern-pick");
    this.followPatternPick();
    if (this.patternIndex != null && !make.includes(this.patternIndex)) { this.patternIndex = null; this.patternModule = null; }
    this.rebuild(pick, JSON.stringify(make.map((i) => st.outfit.modules[i].name)), () => [
      el("option", { value: "all", text: "Every piece you make" }),
      ...make.map((i) => el("option", { value: String(i), text: st.outfit.modules[i].name })),
    ]);
    this.setValue(pick, this.patternIndex == null ? "all" : String(this.patternIndex));
    const has = make.length > 0;
    for (const b of [$("#dl-svg"), $("#print-tiles")]) b.disabled = !has;
    $("#pattern-empty").hidden = has;
    $("#pattern-empty").textContent = st.outfit.empty
      ? "Your outfit is empty, so there is no pattern yet. Add a piece, or pick a ready-made outfit."
      : "Every piece in this outfit comes from the collective, so there is no pattern to print. Add a studio piece to make your own.";
    const view = $("#pattern-view");
    const dk = this.draftsKey();
    this.rebuild(view, `${dk}:${this.patternIndex}`, () => {
      const svg = this.page.patternSVG(this.patternIndex, { showSeamAllowance: true });
      if (!svg) return null;
      const t = document.createElement("template");
      t.innerHTML = svg; // our own generated SVG
      return t.content.firstElementChild;
    });
    const summary = $("#pattern-summary");
    const sel = this.patternIndex == null ? make : [this.patternIndex];
    this.rebuild(summary, `${dk}:${this.patternIndex}`, () => sel.map((i) => {
      const m = st.outfit.modules[i];
      const f = m.finished || {};
      const bits = [f.bustCm && `bust ${fmt(f.bustCm)}`, f.waistCm && `waist ${fmt(f.waistCm)}`, f.hipCm && `hip ${fmt(f.hipCm)}`,
        f.lengthCm && `length ${fmt(f.lengthCm)}`, m.joins[0] && `zip ${fmt(m.joins[0].circumferenceCm)}`].filter(Boolean);
      return el("span", { class: "chip" }, `${m.name}: `, el("b", { text: bits.slice(0, 3).join(", ") }));
    }));
    const tiles = has ? this.tilesFor($("#paper").value, dk) : { pages: [] };
    $("#tile-count").textContent = has ? `${tiles.pages.length} ${$("#paper").value === "Letter" ? "US Letter" : "A4"} pages` : "";
    const kit = $("#kit-list");
    this.rebuild(kit, JSON.stringify([st.diyKit, st.fabric.side1Metres, st.fabric.side2Metres, tiles.pages.length, st.outfit.empty]), () => has ? [
      el("li", {}, el("b", { text: "The pattern" }), ` — this download, or ${tiles.pages.length} pages to print at home and tape together`),
      st.fabric.problem
        ? el("li", { class: "warn" }, el("b", { text: "Cloth" }), ` — ${st.fabric.problem}`)
        : el("li", {}, el("b", { text: `${st.fabric.side1Metres} m side 1 + ${st.fabric.side2Metres} m side 2` }), ` — ${st.fabric.widthCm} cm wide (see Fabric)`),
      ...st.diyKit.map((k) => el("li", {}, el("b", { text: k.item }), ` — ${k.why}`)),
    ] : el("li", { text: st.outfit.empty ? "Nothing to make yet: your outfit is empty." : "Nothing to make: every piece in this outfit comes from the collective." }));
  }

  renderFabric(st) {
    const f = st.fabric;
    const width = $("#f-width");
    if (![...width.options].some((o) => o.value === String(f.widthCm))) width.append(el("option", { value: String(f.widthCm), text: `${f.widthCm} cm` }));
    this.setValue(width, String(f.widthCm));
    $("#f-directional").checked = f.directional;
    const fab = this.page.derived && this.page.derived.fabric;
    const faces = $("#fabric-faces");
    this.rebuild(faces, JSON.stringify([f.perFace, f.side1Metres, f.fromTheCollective, f.problem]), () => {
      if (!fab) return el("p", { text: "Add a piece to see how much cloth it needs." });
      if (fab.ok === false) return el("p", { class: "note warn", text: `${fab.problem} The metres and the cutting layout show once every piece fits the cloth.` });
      if (fab.none) return el("p", { text: fab.notes[0] });
      return [
        ...fab.faces.map((x) => el("div", { class: `face-card ${x.side}` },
          faceDots({ side1: x, side2: x }, x.name),
          el("div", {},
            el("p", { class: "face-side", text: x.side === "side1" ? "Side\u00a01\u00a0· statement" : "Side\u00a02\u00a0· matte plain" }),
            el("p", { class: "face-name", text: x.name }),
            fab.faces.filter((y) => y.side === x.side).length > 1 ? el("p", { class: "hint", text: x.pieces.join(", ") }) : null),
          el("span", { class: "big", text: `${x.metres.toFixed(1)} m` }))),
        el("p", { class: "fabric-total" }, el("b", { text: `${f.totalMetres.toFixed(1)} m in all` }), ` of ${f.widthCm} cm wide cloth${f.directional ? ", side 1 laid one way" : ""}.`),
        f.fromTheCollective.length ? el("p", { class: "hint", text: `Not counted: ${f.fromTheCollective.join("; ")} — made by the designer in their own cloth.` }) : null,
      ];
    });
    // the totals are said once, in the fabric form's message, when the visitor changes the
    // cloth there; it goes once the totals change another way
    const totals = JSON.stringify([f.side1Metres, f.side2Metres, f.widthCm, f.problem]);
    if (this.lastTotals !== undefined && this.lastTotals !== totals) this.setMsg($("#fabric-msg"), "");
    this.lastTotals = totals;
    // layout pick
    const layouts = fab && fab.layouts ? fab.layouts : [];
    if (this.layoutIndex >= layouts.length) this.layoutIndex = 0;
    const lp = $("#layout-pick");
    lp.closest("label").hidden = layouts.length < 2;
    this.rebuild(lp, JSON.stringify(layouts.map((l) => [l.idx, l.sides])), () => layouts.map((l, i) => {
      const names = fab.faces.filter((x) => x.layout === i).map((x) => x.name);
      return el("option", { value: String(i), text: names.join(" and ") });
    }));
    this.setValue(lp, String(this.layoutIndex));
    const lv = $("#layout-view");
    this.rebuild(lv, `${this.draftsKey()}:${JSON.stringify(st.fabric.widthCm)}:${st.fabric.directional}:${JSON.stringify(layouts.map((l) => l.idx))}:${this.layoutIndex}`, () => {
      const svg = this.page.layoutSVG(this.layoutIndex);
      if (!svg) return null;
      const t = document.createElement("template");
      t.innerHTML = svg;
      return t.content.firstElementChild;
    });
    const l = layouts[this.layoutIndex];
    $("#layout-caption").textContent = l
      ? `Cutting layout for ${fab.faces.filter((x) => x.layout === this.layoutIndex).map((x) => x.name.toLowerCase()).join(" and ")}: ${l.est.folded ? "folded selvedge to selvedge" : "laid flat"}, ${Math.round(l.est.lengthCm)} cm long.`
      : "";
    const lo = $("#leftovers");
    this.rebuild(lo, JSON.stringify(f.leftovers), () => f.leftovers ? [
      el("h3", { text: "The leftovers" }),
      el("p", {}, `Largest offcut about ${f.leftovers.largestRectCm[0]} × ${f.leftovers.largestRectCm[1]} cm. `, f.leftovers.charityIdea),
    ] : null);
    const shop = $("#shop-link");
    if (SITE.fabricShopUrl) {
      this.rebuild(shop, JSON.stringify([fab && fab.faces && fab.faces.map((x) => [x.name, x.metres]), f.widthCm, f.problem]), () => [
        `Short of cloth? ${SITE.fabricShopName} sells deadstock ends, including reversible pairs. `,
        fab && !fab.none && fab.ok !== false ? `Look for ${clothList(fab.faces)}, ${f.widthCm} cm wide.` : "",
        outLink(SITE.fabricShopUrl, `Find cloth at ${SITE.fabricShopName} ↗`, { class: "btn ghost small shop-btn" }),
      ]);
    }
    $("#fabric-notes").replaceChildren(...(fab && !fab.none ? [...fab.notes, ...(l ? l.est.notes : [])] : []).map((n) => el("li", { text: n })));
  }
}

/**
 * The cloths to look for: "2.1 m of a statement cloth and 2.1 m of a matte plain" when each side
 * is one cloth, else each cloth by name, so two different finishes are never added together.
 */
function clothList(faces) {
  const side1 = faces.filter((x) => x.side === "side1");
  const side2 = faces.filter((x) => x.side === "side2");
  const m = (x) => `${x.metres.toFixed(1)} m`;
  if (side1.length <= 1 && side2.length <= 1) {
    return [side1[0] && `${m(side1[0])} of a statement cloth`, side2[0] && `${m(side2[0])} of a matte plain`].filter(Boolean).join(" and ");
  }
  const items = [...side1.map((x) => `${m(x)} of ${x.name} (side 1)`), ...side2.map((x) => `${m(x)} of ${x.name} (side 2)`)];
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items[0];
}

/** A piece's name for a list, with who makes it, so two pieces of one kind can be told apart. */
function keptName(m) {
  const by = m.madeBy && typeof m.madeBy === "object" ? `${m.madeBy.pieceName || m.name} by ${m.madeBy.designerName}` : `${m.name.toLowerCase()} (studio pattern)`;
  return by;
}

/** A fit message without its "Piece name:" prefix, as a sentence. */
function sentence(msg) { return cap(String(msg).replace(/^[^:]+:\s*/, "")); }

function cap(s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); }
/** "a, b and c". */
function listAnd(xs) { return xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || ""; }
