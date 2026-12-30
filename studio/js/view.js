// SZUGAR Studio page view: renders App.page's state into the DOM and turns the page's own
// controls into the page object's operations. Browser only (js/app.js loads it when the
// page is a real document; js/views.js imports app.js when the visitor enters Create).
// The Create workspace has its own modules: stage-pick.js (a tapped piece), look-card.js (the name,
// status and How it was designed, in Sewing patterns), history.js (earlier chats and their designs),
// options-strip.js and lookbook-view.js; this file starts them, keeps them in step with the page,
// and runs the figure's toolbar (angles and the View menu: movement, Show joins, Pieces apart, Grows
// with you) and the live garment name above the figure (BUILD-CAPSULE §1.5).
// The camera never moves on an assembly action: only the visitor's own shot buttons move it. Never moves focus on its own; a refused form puts focus on
// the field to fix, a list it rebuilds keeps focus on the control that had it, and a
// control the visitor pressed that goes away (a removed card)
// hands focus to the nearest sensible place.
import { MODULES } from "./garments/index.js";
import { isFittingTop } from "./fitting-set.js";
import { paperWear } from "./fitting.js";
import * as S from "./standard.js";
import { faceSpec, clothOf, _internals } from "./app.js";
import { SAMPLE_NOTES, COUNTER, APART, KIND_WORDS, shownColour } from "./copy.js";
import { pieceByUid, faceColour } from "./capsule.js";
import { FABRIC_OPTIONS } from "./fabric-options.js";
import * as keep from "./keep.js";
import { linkFittingColours } from "./colour-picker.js";
import { ChatTools } from "./chat-tools.js";
import { HistoryPanel } from "./history.js";
import { StagePick } from "./stage-pick.js";
import { SmallMakes } from "./small-makes.js";
import { keepWords } from "./dom.js";
import { LookCard } from "./look-card.js";
import { BodyForm } from "./body-form.js";
import { OptionsStrip } from "./options-strip.js";
import { LookbookView } from "./lookbook-view.js";
import {
  SITE, FACE_COLOURS, SIDE1_PRINTS, PRINT_NAMES, STARTER_MEASUREMENTS,
} from "./config.js";

const { MEASUREMENT_LABELS } = _internals;
const LOADED = Date.now().toString(36);
const FORM_KEYS = ["bust", "waist", "hip", "hipDepth", "height", "upperArm", "thigh", "backLength", "armLength"];
const SCAN_FIGURES = ["height", "bust", "waist", "hip", "hipDepth", "upperArm", "thigh", "shoulder", "backLength", "armLength", "bodyRise"];
const IN = 2.54;
const round1 = (n) => Math.round(n * 10) / 10;
/** Pound amounts: whole pounds as they are, else two decimals ("28", "8.50"). */
const money = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const fmt = (n) => `${round1(n)} cm`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const STATUS_WORDS = { fits: "Fits", loose: "Loose", tight: "Tight", wontfit: "Won’t fit" };
/** The fit summary's words for a piece that doesn't fit: "Crew top may be loose." */
const MAY_BE = { loose: "may be loose", tight: "may be tight", wontfit: "won’t fit" };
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
// the studio cloth the page offers (BUILD-CAPSULE §1.2): the capsule palette, plain matte crepe
const CLOTH_COLOURS = ["black", "pearl", "caramel", "oxblood"];
const CLOTH_PRINTS = ["plain"];
const MATTE_REVERSE = "Colour view: Clay shows every piece in one grey, so the second face would not show.";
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
  return el("span", { class: "face-dots", role: "img", "aria-label": shownColour(label || `${faces.side1.name} and ${faces.side2.name}`) }, dot(faces.side1), dot(faces.side2));
}

export class PageView {
  constructor(page) {
    this.page = page;
    this.units = "cm";
    this.previewLoading = null;
    this.scanModule = null;
    this.patternIndex = null;
    this.layoutIndex = 0;
    this.clothTarget = "all"; // the Cloth control's piece: "all", or a piece's uid
    this.clothSelSeen = undefined; // the page's selected piece as the Cloth control last followed it
    this.keys = {};
    this.marked = new Map();
  }

  init() {
    // each request to the assistant is one "run" in the runtime's trace: what it changes on the
    // figure is marked with it, so one "undo" in the chat takes the whole request back
    const watched = new WeakSet();
    const follow = (e) => {
      const trace = (e && e.detail && e.detail.engine && e.detail.engine.trace) || (window.__nsweb && window.__nsweb.trace);
      if (!trace || typeof trace.addEventListener !== "function" || watched.has(trace)) return;
      watched.add(trace);
      trace.addEventListener("event", ({ detail: ev }) => {
        if (ev && ev.kind === "run" && ev.phase !== "update") this.page.request = ev.phase === "start" ? `${ev.id}-${LOADED}` : null; // (the runtime counts its runs from the start on every load)
      });
    };
    window.addEventListener("szugar:ask-ready", follow);
    follow(); // opened from Home, the assistant is often ready before this page
    const rebuild = (c, k, b) => this.rebuild(c, k, b);
    this.pick = new StagePick(this.page);
    this.makes = new SmallMakes(this.page, $("#small-makes"), { ctl: () => this.page.previewController || null, onResult: (r) => { this.setMsg($("#outfit-msg"), r.ok ? r.message : r.reason, r.ok ? "ok" : "error"); if (r.ok) this.renderTools(); } });
    this.material = "finished";
    this.card = new LookCard(this.page, { rebuild, stageKey: () => this.stageKey(), onSay: (t, k) => this.setMsg($("#outfit-msg"), t, k) });
    this.options = new OptionsStrip(this.page, { rebuild });
    this.lookbook = new LookbookView(this.page, { onClosed: () => { if (this.page.preview.lookbook) this.page.setPreview({ lookbook: false }); } });
    this.bindTabs();
    this.bindMeasure();
    this.bindFit();
    this.bindScan();
    this.bindOutfit();
    this.bindPreview();
    this.card.bind();
    this.options.bind();
    this.bindPattern();
    this.bindEngine();
    this.bindFabric();
    this.renderStatic();
    const restored = this.restoreWork();
    const asked = this.lookFromUrl();
    const sampled = this.sampleFromUrl();
    // Create with no look in this tab (nothing kept, nothing asked for in the address, nothing done
    // in the workspace yet) opens on the mannequin with nothing on it: an empty canvas, with the
    // capsule's pieces ready to attach. ?sample=capsule still opens a dressed one.
    this.fresh = !restored && !asked && !sampled;
    this.bindNavSample();
    this.page.onChange(() => { this.render(); this.saveSoon(); });
    this.render();
    this.lazyPreview();
    linkFittingColours(this.page); // Change colour, over the mannequin
    // the chats kept in this browser, and pictures and voice in the chat
    const ask = window.SZUGAR_ASK || null;
    if (ask) {
      ask._panel.tools = new ChatTools(this.page);
      ask._panel.tools.install(document.getElementById("agent-app"));
    }
    this.history = new HistoryPanel(this.page, { ask, ctl: () => this.page.previewController || null });
    this.history.install();
  }

  /**
   * ?sample=capsule (?sample=hero, ?sample=1 and ?sample= are aliases; Home's "Try the sample" and
   * How it works link with it): the live sample goes on the figure, sleeveless top + mini, in
   * prepared-example mode (sentences typed next go to the walkthrough). The address loses the
   * parameter afterwards, so a reload keeps the visitor's own work.
   */
  sampleFromUrl() {
    let id = null;
    try { id = new URL(location.href).searchParams.get("sample"); } catch { id = null; }
    if (id == null) return false;
    try {
      const u = new URL(location.href);
      u.searchParams.delete("sample");
      if (!u.hash || u.hash === "#") u.hash = "create";
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch { /* the address stays as it was */ }
    if (!["capsule", "hero", "1", ""].includes(id)) return false;
    return this.showSample();
  }

  /** The prepared example on the figure (?sample=capsule, and the no-key walkthrough's first step). */
  showSample() {
    const r = this.page.loadSample("capsule", { fitting: true });
    if (r && r.ok) { this.setMaterial("finished"); this.render(); }
    return !!(r && r.ok);
  }

  /**
   * ?look=<id> (the collection pages link with it): that ready-made look goes on the figure and the
   * page goes to the workspace. The address loses the parameter afterwards, so a reload keeps the
   * visitor's own work. Returns true when a look was asked for (even one that does not exist: the
   * message saying so stays, the sample does not cover it).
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
      if (r.ok && (!u.hash || u.hash === "#" || u.hash === "#preview")) u.hash = "create";
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch { /* the address stays as it was */ }
    return true;
  }

  /**
   * Create opens on the bare mannequin while the visitor has no look of their own yet: at boot when the
   * Studio starts on Create (a bare #create address, or the nav's Create link, which views.js marks
   * with html[data-open-sample]) and whenever Create is shown later (szugar:view). A press or key
   * inside the workspace, or any change to the look, ends that; presses on Home do not.
   */
  bindNavSample() {
    const html = document.documentElement;
    const take = () => {
      delete html.dataset.openSample;
      this.openFirst();
    };
    // a panel opened by its address (#fit, #pattern…) is about the look already on the figure
    if (html.dataset.openSample === "1" || (html.dataset.currentView === "create" && !html.dataset.currentPanel)) take();
    const ws = document.getElementById("create");
    if (ws) for (const type of ["pointerdown", "keydown"]) ws.addEventListener(type, () => { this.fresh = false; }, { capture: true, passive: true });
    this.page.onChange(() => { this.fresh = false; });
    window.addEventListener("szugar:view", (e) => { if (e.detail && e.detail.view === "create" && !e.detail.panel) take(); this.frameForFit(); });
    document.addEventListener("click", (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[data-nav="create"]') : null;
      if (a) take();
    });
  }

  /**
   * A visitor's first look, once: nothing on the mannequin, or the outfit they put on the paper doll
   * on Home. Create, the pop-up chat and the marketplace all start here.
   */
  openFirst() {
    if (!this.fresh) return false;
    this.fresh = false;
    const wear = paperWear(document.getElementById("hero-loop")?.dataset.paperLook);
    return (wear ? this.page.loadSample("capsule", { wear }) : this.page.startBare()).ok;
  }

  // ----- the visitor's work, kept in this tab (Back or a reload finds it as it was) -----
  /** Put back what this tab kept; true when there was work to put back. */
  restoreWork() {
    const snap = keep.loadState();
    keep.tidyUp();
    if (!snap) return false;
    const r = this.page.restore(snap);
    if (!r.ok) return false;
    if (r.wantsScanBody) this.restoreScan();
    return true;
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
    this.bodyForm = new BodyForm($("#body-form"), this.page);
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
      this.page.startBare(); // as the studio opens: nothing on the mannequin
      for (const key of FORM_KEYS) this.showBox(form.elements[key], this.page.measurements[key]);
      this.markField(form, null);
      this.undo = { ...undo, version: this.page.version };
      $("#undo-forget").hidden = false;
      this.setMsg($("#scan-msg"), "");
      this.setMsg($("#measure-msg"), "Started again: starter measurements, an empty mannequin and no scan. Undo brings your work back.", "ok");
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
    // Undo and Redo: back and forward through every change, one thing asked for at a time, until there is nothing left
    const step = (way) => {
      const r = way === "undo" ? this.page.undoRequest() : this.page.redoRequest();
      this.outfitMsg($("#outfit-msg"), r.ok ? r.message : r.reason, r.ok ? "ok" : "bad");
      // (a button that has just gone grey gives the keyboard to the other one)
      const b = $(`#stage-${way}`), other = $(`#stage-${way === "undo" ? "redo" : "undo"}`);
      if (b.disabled && !other.disabled && [b, document.body].includes(document.activeElement) && this.steppedByButton) other.focus({ preventScroll: true });
    };
    for (const way of ["undo", "redo"]) $(`#stage-${way}`).addEventListener("click", () => { this.steppedByButton = true; step(way); this.steppedByButton = false; });
    const emptied = new WeakMap(); // the fields whose words the visitor has just deleted: there Ctrl+Z brings the words back
    document.addEventListener("input", (e) => { if (e.target && "value" in e.target) emptied.set(e.target, !e.target.value); }, true);
    document.addEventListener("keydown", (e) => {
      if (e.defaultPrevented || e.altKey || !(e.ctrlKey || e.metaKey) || document.documentElement.dataset.currentView !== "create") return;
      const key = String(e.key).toLowerCase(), way = key === "z" ? (e.shiftKey ? "redo" : "undo") : key === "y" && !e.shiftKey ? "redo" : null;
      // (while words are being typed, the browser's own undo is the one meant)
      const field = e.target && e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
      if (!way || (field && !(field.matches("textarea, input[type=text], input:not([type])") && !field.value && !emptied.get(field)))) return;
      const { canUndo, canRedo } = this.page.getState().assembly;
      if (!(way === "undo" ? canUndo : canRedo)) return;
      e.preventDefault(); step(way);
    });
    // Cloth, for every piece or the one chosen under For (it follows the piece selected in Pieces):
    // the capsule's matte crepe colours as swatches (Ink, Pearl, Camel, Oxblood), and Other fabrics,
    // any fabric The Remnant Room stocks, fabric then colour (one grouped list per side; a colour
    // with none left says "on request" and can still be chosen). The assistant and saved looks may
    // still name any palette id or print.
    const clothForm = $("#cloth-form");
    const printSel = $("#cloth-print");
    for (const p of SIDE1_PRINTS.filter((x) => CLOTH_PRINTS.includes(x))) printSel.append(el("option", { value: p, text: PRINT_NAMES[p] ?? "Plain" }));
    printSel.closest("label").hidden = printSel.options.length < 2;
    for (const side of ["side1", "side2"]) {
      const box = $(`#swatches-${side}`);
      for (const c of FACE_COLOURS.filter((x) => CLOTH_COLOURS.includes(x.id))) {
        const name = shownColour(c.name);
        box.append(el("button", { type: "button", class: "swatch", style: `background:${c.hex}`, title: name, "aria-label": `${side === "side1" ? "Side 1" : "Side 2"}: ${name}`, dataset: { colour: c.id, side } }));
      }
    }
    for (const side of ["side1", "side2"]) {
      const sel = $(`#cloth-fabric-${side}`);
      sel.append(el("option", { value: "", text: "Choose a fabric" }));
      for (const f of FABRIC_OPTIONS) {
        sel.append(el("optgroup", { label: `${f.name} · £${money(f.pricePerMetre)}/m` },
          f.colours.map((c) => el("option", { value: `${f.id}:${c.id}`, text: c.inStock ? `${c.name} ${f.name.toLowerCase()}` : `${c.name} ${f.name.toLowerCase()} (on request)` }))));
      }
    }
    clothForm.addEventListener("click", (e) => {
      const b = e.target.closest(".swatch");
      if (!b) return;
      this.setCloth({ [b.dataset.side]: { colour: b.dataset.colour } });
    });
    clothForm.addEventListener("change", (e) => {
      const t = e.target;
      if (t.id === "cloth-piece") { this.clothTarget = t.value; this.setMsg($("#cloth-msg"), ""); this.render(); return; }
      if (!t.dataset || !t.dataset.side || !t.value) return;
      const [fabric, colour] = t.value.split(":");
      this.setCloth({ [t.dataset.side]: { fabric, colour } });
    });
    printSel.addEventListener("change", () => this.setCloth({ side1: { print: printSel.value } }));
    clothForm.addEventListener("submit", (e) => e.preventDefault());
  }

  // ----- cloth -----
  /** The outfit index the Cloth control is for, or null for every piece. */
  clothIndex() {
    if (this.clothTarget === "all") return null;
    const i = this.page.modules.findIndex((m) => m.uid === this.clothTarget);
    return i >= 0 ? i : null;
  }

  /** Change the cloth of the Cloth control's piece (or every piece); the status line says a refusal or an "on request". */
  setCloth(faces) {
    const page = this.page;
    const r = typeof page.setCloth === "function" ? page.setCloth(this.clothIndex(), faces) : page.setFaces(this.clothIndex(), faces);
    this.setMsg($("#cloth-msg"), !r || !r.ok ? (r && r.reason) || "That didn't work." : r.onRequest || "", r && r.ok ? "ok" : "bad");
    if (!r || !r.ok) this.render();
    return r;
  }

  renderCloth(st) {
    // the control follows the piece selected in Pieces; a piece that left the outfit leaves it on every piece
    const mods = st.outfit.modules;
    const selIdx = st.selection && Number.isInteger(st.selection.pieceIndex) ? st.selection.pieceIndex : null;
    const selUid = selIdx != null && mods[selIdx] ? mods[selIdx].uid : null;
    if (selUid !== this.clothSelSeen) { this.clothSelSeen = selUid; if (selUid) this.clothTarget = selUid; }
    if (this.clothTarget !== "all" && !mods.some((m) => m.uid === this.clothTarget)) this.clothTarget = "all";
    const pieceSel = $("#cloth-piece");
    this.rebuild(pieceSel, JSON.stringify(mods.map((m) => [m.uid, m.name])), () => [
      el("option", { value: "all", text: "Every piece" }),
      ...mods.map((m) => el("option", { value: m.uid, text: m.name })),
    ]);
    this.setValue(pieceSel, this.clothTarget);
    const i = this.clothIndex();
    const ch = i == null ? st.faces.studioCloth.choice : (this.page.modules[i].faces || st.faces.studioCloth.choice);
    this.setValue($("#cloth-print"), ch.side1.print || "plain");
    for (const b of $$("#cloth-form .swatch")) b.setAttribute("aria-pressed", String(typeof ch[b.dataset.side].fabric !== "string" && ch[b.dataset.side].colour === b.dataset.colour));
    const spec = { side1: faceSpec(ch.side1, "side1"), side2: faceSpec(ch.side2, "side2") };
    for (const side of ["side1", "side2"]) {
      const c = clothOf(ch[side], side);
      this.setValue($(`#cloth-fabric-${side}`), c ? `${c.fabric}:${c.colour}` : "");
    }
    const named = (side) => `${shownColour(spec[side].name)}${spec[side].onRequest ? " (on request)" : ""}`;
    $("#cloth-names").textContent = `${i == null ? "Every piece" : mods[i].name}. Side 1: ${named("side1")}. Side 2: ${named("side2")}.`;
    $("#cloth-preview").replaceChildren(faceDots(spec));
  }

  // ----- preview -----
  /**
   * The figure's toolbar (UX-PLAN §2.2, BUILD 2C step 6): Front · Side · Back (the visitor's own
   * shots: the only thing that moves the camera), Matte or Finished, Show joins (the zips of the
   * selected piece, else of the worn piece with the most zips), Pause motion, and the View menu
   * (movement, Turn slowly, Outline view). The body-change slider is in Fit to me (#preview-form).
   */
  bindPreview() {
    const form = $("#preview-form");
    form.addEventListener("change", (e) => {
      const t = e.target;
      if (t.id === "p-change") { this.page.setPreview({ bodyChangeCm: Number(t.value) }); this.page.previewController?.flush?.(); }
    });
    $("#p-change").addEventListener("input", (e) => this.page.setPreview({ bodyChangeCm: Number(e.target.value) }));
    form.addEventListener("click", (e) => { if (e.target.id === "p-change-reset") this.page.setPreview({ bodyChangeCm: 0 }); });
    form.addEventListener("submit", (e) => e.preventDefault());
    const menu = $("#view-menu");
    menu.addEventListener("change", (e) => {
      const t = e.target;
      if (t.name === "motion") this.page.setPreview({ motion: t.value });
      if (t.id === "p-rotate") this.page.setPreview({ autoRotate: t.checked });
      if (t.id === "p-outline") this.page.setPreview({ outline: t.checked });
    });
    // the View menu closes on Esc and on a click outside it
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); e.preventDefault(); } });
    document.addEventListener("pointerdown", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    const tools = $("#stage-tools");
    tools.addEventListener("click", (e) => {
      const shot = e.target.closest("[data-shot]");
      if (shot) { this.setShot(shot.dataset.shot); return; }
      const mat = e.target.closest("[data-material]");
      if (mat) { this.setMaterial(mat.dataset.material); return; }
    });
    // less movement asked for in the middle of a visit: the figure stands still from then on (the button brings the movement back)
    if (typeof matchMedia === "function") matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", (e) => { if (e.matches) this.page.setPreview({ motion: "still" }); });
    $("#sc-motion").addEventListener("click", () => {
      const still = this.page.preview.motion === "still";
      this.page.setPreview({ motion: still ? this.lastMotion || "sway" : "still" });
    });
    $("#show-joins").addEventListener("click", () => {
      const ctl = this.page.previewController;
      const on = $("#show-joins").getAttribute("aria-pressed") !== "true";
      const row = this.joinsRow();
      if (ctl && typeof ctl.showJoins === "function") ctl.showJoins(on && row ? row.uid : null);
      $("#show-joins").setAttribute("aria-pressed", String(on && !!row));
      const joins = this.page.modules.some(isFittingTop)
        ? "Sleeves attach at the armholes, skirt panels at the mini’s hem and legs at the shorts."
        : SAMPLE_NOTES.joins;
      this.caption(on && row ? joins : "");
      if (!on) this.pick.restage();
    });
    $("#pieces-apart").addEventListener("click", () => this.setApart($("#pieces-apart").getAttribute("aria-pressed") !== "true"));
    $("#figure-toggle").addEventListener("click", () => this.setFigure(!!this.figureOff));
    $("#stage-labels").addEventListener("click", (e) => { const tag = e.target.closest(".apart-tag"); if (tag) this.openPatternOf(tag.dataset.uid); });
    $("#grows").addEventListener("click", () => this.setGrows($("#grows").getAttribute("aria-pressed") !== "true"));
    $("#grows-panel").addEventListener("click", (e) => {
      const b = e.target.closest("[data-grows]");
      if (b) this.setGrowsSetting(b.dataset.grows);
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && this.grows) { this.setGrows(false); $("#grows").focus(); } });
  }

  /**
   * Grows with you (BUILD-CAPSULE §1.6 4-5): the camera goes close on the adjusters (the waist tabs,
   * the side of the top), the figure is shown taken in or let out by 5 cm a side, and a close-up of
   * the side lacing (drawn only here; the full shots conceal it) sits in the panel. Tap again, or
   * Esc, to go back to the angle and the figure as they were.
   */
  setGrows(on) {
    const ctl = this.page.previewController;
    const can = !!ctl && typeof ctl.setView === "function";
    const open = !!on && can;
    const was = !!this.grows;
    this.grows = open;
    $("#grows").setAttribute("aria-pressed", String(open));
    $("#grows-panel").hidden = !open;
    if (open && !was) {
      if (this.apart) this.setApart(false, { quiet: true });
      this.caption("");
      this.growsBefore = { shot: this.shot || "front", change: this.page.preview.bodyChangeCm || 0 };
      try { ctl.setView("adjusters"); } catch (err) { console.error(err); }
      this.setGrowsSetting("in");
    } else if (!open && was) {
      clearTimeout(this.growsTimer);
      const before = this.growsBefore || { shot: "front", change: 0 };
      this.growsBefore = null;
      try { this.page.setPreview({ bodyChangeCm: before.change }); } catch { /* the figure stays as it is */ }
      this.setShot(before.shot);
    }
    this.renderTools();
  }

  /** Taken in ("in") or let out ("out"): the figure 5 cm smaller or larger a side, the adjusters following. */
  setGrowsSetting(which) {
    if (!this.grows) return;
    const out = which === "out";
    for (const b of $$("#grows-panel [data-grows]")) b.setAttribute("aria-pressed", String((b.dataset.grows === "out") === out));
    this.growsSetting = out ? "out" : "in";
    try { this.page.setPreview({ bodyChangeCm: out ? 5 : -5 }); } catch (err) { console.error(err); }
    // the close-up of the lacing, drawn after the figure has its new size (only with a top on)
    clearTimeout(this.growsTimer);
    const fig = $("#grows-closeup");
    const ctl = this.page.previewController;
    const top = this.page.modules.some((m) => m.kind === "bodice");
    if (!top || !ctl || typeof ctl.renderShot !== "function" || ctl.isWebGLAvailable === false) { fig.hidden = true; return; }
    const token = (this.growsToken = (this.growsToken || 0) + 1);
    this.growsTimer = setTimeout(() => {
      if (token !== this.growsToken || !this.grows) return;
      let url = null;
      try { ctl.flush?.(); // from a little in front of the side, the arm lifted clear, so the cord and eyelets read
        url = ctl.renderShot({ yawDeg: 65 }, { lacing: true, closeup: "side-lacing", pose: { armAngleDeg: 45 }, w: 480, h: 480, type: "image/jpeg", quality: 0.8 }); } catch (err) { console.error(err); url = null; }
      if (!url || typeof url !== "string") { fig.hidden = true; return; }
      $("#grows-img").src = url;
      $("#grows-img").alt = `The side lacing, ${out ? "let out" : "taken in"}`;
      $("#grows-cap").textContent = `Side lacing, ${out ? "let out" : "taken in"}`;
      fig.hidden = false;
    }, 120);
  }

  /**
   * Pieces apart (BUILD-CAPSULE §1.6, K8): every piece slides off its zip (the stage's explodeLook),
   * each with its tag ("Wide legs · Ink"); the label above the figure says how many pieces. Tap
   * again to zip them back: the stage restores every piece exactly. A stage without explodeLook
   * never shows the button. With the mannequin there, what zips on comes off it; without, every piece moves.
   */
  setApart(on, { quiet = false } = {}) {
    const ctl = this.page.previewController;
    const btn = $("#pieces-apart");
    const can = !!ctl && typeof ctl.explodeLook === "function";
    const open = !!on && can;
    const was = !!this.apart;
    this.apart = open;
    if (open && this.grows) this.setGrows(false);
    btn.setAttribute("aria-pressed", String(open));
    document.documentElement.toggleAttribute("data-apart", open);
    clearTimeout(this.apartTimer);
    if (!open) $("#stage-labels").replaceChildren();
    // the join cords belong to the worn outfit: while the pieces are apart they would float in the air
    if (open && typeof ctl.showJoins === "function") {
      ctl.showJoins(null);
      if ($("#show-joins").getAttribute("aria-pressed") === "true") $("#show-joins").setAttribute("aria-pressed", "false");
    }
    // the label above the figure says "4 pieces"; the caption line is cleared (it would cover a tag)
    if (!quiet) this.caption("");
    this.renderStageLabel(this.page.getState());
    if (!can || (!open && !was)) return Promise.resolve([]);
    const token = (this.apartToken = (this.apartToken || 0) + 1);
    let p;
    try { p = ctl.explodeLook(open, { labels: this.apartTags(), figure: !this.figureOff }); } catch (err) { console.error(err); p = null; }
    return Promise.resolve(p).then((anchors) => {
      if (token !== this.apartToken || !this.apart) return [];
      this.placeApartTags(anchors);
      // the tags follow the figure while it sways or turns (the stage answers with fresh anchors)
      const follow = () => {
        if (token !== this.apartToken || !this.apart) return;
        Promise.resolve(ctl.explodeLook(true, { labels: this.apartTags(), figure: !this.figureOff })).then((a) => { if (token === this.apartToken && this.apart) this.placeApartTags(a); }).catch(() => {});
        this.apartTimer = setTimeout(follow, 200);
      };
      this.apartTimer = setTimeout(follow, 200);
      return anchors || [];
    }).catch((err) => { console.error(err); return []; });
  }

  /** The mannequin is there or not, with the pieces worn together or apart: the visitor's own choice, kept while the page is open. */
  setFigure(show) {
    const ctl = this.page.previewController;
    if (!ctl || typeof ctl.showFigure !== "function") return;
    this.figureOff = !show;
    ctl.showFigure(show);
    this.renderTools();
    if (this.apart) this.setApart(true, { quiet: true });
  }

  /** A piece's tag, pressed: its own sewing pattern opens beside it. */
  openPatternOf(uid) {
    const i = this.page.modules.findIndex((m) => m.uid === uid);
    const make = (this.page.derived && this.page.derived.makeIdx) || [];
    if (i < 0) return;
    this.patternIndex = make.includes(i) ? i : null;
    this.patternModule = this.patternIndex == null ? null : this.page.modules[i];
    this.renderPatterns(this.page.getState());
    if (location.hash === "#make") document.dispatchEvent(new CustomEvent("szugar:pattern")); else location.hash = "#make";
    $("#pattern-h").scrollIntoView({ block: "start", behavior: "auto" });
  }

  /** Each worn capsule piece's tag while apart: its name and the colour it shows ("Wide legs · Ink"). */
  apartTags() {
    const WORDS = { black: "Ink", pearl: "Pearl", caramel: "Camel", oxblood: "Oxblood" };
    const out = {};
    for (const m of this.page.modules) {
      const cap = pieceByUid(m.pieceId || m.uid);
      const full = m.name || (cap && cap.name) || ""; const word = KIND_WORDS[m.kind] || "";
      const name = (!full || full.length > 24) && word ? word[0].toUpperCase() + word.slice(1) : full; // (the name the list beside it uses, unless it is a whole description)
      const colour = cap ? WORDS[faceColour(cap.uid, m.faceOut || "side1")] || "" : "";
      if (name) out[m.uid] = APART.tag(name, colour);
    }
    return out;
  }

  /** How low a tag's middle may stand on each side ({true: right, false: left}): over the buttons that are there, wherever the layout has put them. */
  tagFloor(box) {
    const b = box.getBoundingClientRect(), out = { true: b.height - 90, false: b.height - 90 };
    for (const n of document.querySelectorAll(".stage-tools > *")) {
      const r = n.getBoundingClientRect(); if (!r.width || !r.height || r.bottom <= b.top) continue;
      const y = r.top - b.top - (box.classList.contains("is-short") ? 17 : 24), mid = b.left + b.width / 2;
      if (r.left < mid - 60) out.false = Math.min(out.false, y); if (r.right > mid + 60) out.true = Math.min(out.true, y);
    }
    return out;
  }

  /** The tags stand beside the clothes, not on them: sleeves and the base on the right, the rest on the left, each with a line to its piece. */
  placeApartTags(anchors) {
    const box = $("#stage-labels");
    const w = box.clientWidth || 0; const h = box.clientHeight || 0; const narrow = w < 480;
    box.classList.toggle("is-narrow", narrow); const short = narrow && h < 200; box.classList.toggle("is-short", short);
    const list = (Array.isArray(anchors) ? anchors : []).filter((a) => a && Number.isFinite(a.x) && Number.isFinite(a.y) && a.label)
      .map((a) => ({ ...a, right: /^(sleeve|skirt-base|shorts-base)$/.test((this.page.modules.find((m) => m.uid === a.uid) || {}).kind) })).sort((a, b) => a.y - b.y);
    const have = new Map([...box.querySelectorAll(".apart-tag")].map((n) => [n.dataset.uid, n]));
    const keep = new Set(); const lines = [];
    const edge = Math.min(w / 2 - (narrow ? 6 : 16), 390), gap = short ? 30 : narrow ? 36 : 40;
    // inside the stage and clear of the buttons at its foot (on a phone two of them stand one over the other at the left), and
    // never on the tag above it: from the top down, then what is too low moves up
    const foot = this.tagFloor(box);
    for (const right of [true, false]) {
      const side = list.filter((a) => a.right === right); side.forEach((a, i) => { a.at = Math.max(i ? side[i - 1].at + gap : 0, a.y); });
      for (let i = side.length - 1; i >= 0; i--) side[i].at = Math.min(side[i].at, i === side.length - 1 ? foot[right] : side[i + 1].at - gap);
    }
    for (const a of list) {
      let n = have.get(a.uid);
      if (!n) { n = el("button", { type: "button", class: "apart-tag", dataset: { uid: a.uid } }, el("span"), el("span", { class: "apart-tag__do", text: APART.pattern })); box.append(n); }
      if (n.firstChild.textContent !== a.label) { n.firstChild.textContent = a.label; n.setAttribute("aria-label", APART.open(a.label)); }
      n.toggleAttribute("aria-current", !!this.patternModule && this.patternModule.uid === a.uid && document.documentElement.dataset.currentPanel === "make");
      const y = Math.max(short ? 15 : 18, a.at);
      const x = w / 2 + (a.right ? edge : -edge); const wide = n.offsetWidth || 0;
      n.style.left = `${Math.round(a.right ? x - wide : x)}px`;
      n.style.top = `${Math.round(y)}px`;
      const from = a.right ? x - wide : x + wide;
      if (a.right ? from > a.x : from < a.x) lines.push([from, y, a.x, a.y]);
      keep.add(a.uid);
    }
    for (const [uid, n] of have) if (!keep.has(uid)) n.remove();
    let svg = box.querySelector("svg");
    if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.setAttribute("aria-hidden", "true"); svg.append(...Array.from({ length: 8 }, () => document.createElementNS("http://www.w3.org/2000/svg", "path"))); box.prepend(svg); }
    [...svg.children].forEach((path, i) => { const q = lines[i]; path.setAttribute("d", q ? `M${q[0].toFixed(1)} ${q[1].toFixed(1)}L${q[2].toFixed(1)} ${q[3].toFixed(1)}m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0` : ""); });
  }

  /**
   * The live garment name and the counter above the figure: "Long-sleeve midi dress",
   * "4 of 12 pieces worn · 3 of 47 found" (page.garmentLabel, page.counter). While Pieces apart is
   * open the name says how many pieces. Shown for a capsule outfit only (a visitor's own design is
   * named on its look card).
   */
  renderStageLabel(st) {
    const box = $("#stage-label");
    if (!box) return;
    const asm = st.assembly || {};
    const g = asm.garment || { label: null };
    const c = asm.counter || null;
    const show = !!this.dressed && typeof g.label === "string" && g.label !== "" && !!c && !st.preview.outline;
    box.hidden = !show;
    if (!show) return;
    const name = this.apart ? APART.label(this.page.modules.length) : g.label;
    const line = COUNTER.line(c);
    if ($("#stage-garment").textContent !== name) $("#stage-garment").replaceChildren(...keepWords(name));
    if ($("#stage-counter").textContent !== line) $("#stage-counter").textContent = line;
    box.classList.toggle("is-matched", !!g.matched);
  }

  /** The visitor's angle: the page keeps it when it can (the assistant reads it); the stage frames it. */
  setShot(shot) {
    const ctl = this.page.previewController;
    if (this.grows && this.growsBefore) {
      // a new angle closes Grows with you; the figure goes back to its size
      const before = this.growsBefore;
      this.growsBefore = null;
      this.grows = false;
      $("#grows").setAttribute("aria-pressed", "false");
      $("#grows-panel").hidden = true;
      try { this.page.setPreview({ bodyChangeCm: before.change }); } catch { /* as it is */ }
    }
    this.shot = shot;
    this.closeup = shot === "closeup";
    let r = null;
    try { r = this.page.setPreview({ shot }); } catch { r = null; }
    this.lastShot = this.page.preview.shot;
    if (ctl && typeof ctl.setPreview === "function") ctl.setPreview({ shot });
    else if (ctl && typeof ctl.setView === "function" && shot !== "closeup") ctl.setView(shot);
    void r;
    this.renderTools();
  }

  /** Matte or Finished (the stage's material); view state, kept until the visitor clicks the other. */
  setMaterial(material) {
    this.material = material === "matte" ? "matte" : "finished";
    const ctl = this.page.previewController;
    if (ctl && typeof ctl.setPreview === "function") ctl.setPreview({ material: this.material });
    this.renderTools();
  }

  /** A line under the figure (where the zips are), or none. */
  caption(text) {
    const c = $("#stage-caption");
    c.textContent = text || "";
    c.hidden = !text;
  }

  /**
   * The worn piece whose zips Show joins draws (Pieces in this look): the selected one when it has
   * a join, else the worn piece with the most joins (the crew top with its sleeves first), or null.
   */
  joinsRow() {
    const worn = this.page.getState().assembly.pieces.filter((p) => p.shownIn3D !== false && Array.isArray(p.joins) && p.joins.length);
    const sel = worn.find((p) => p.uid === this.pick.uid);
    if (sel) return sel;
    return worn.slice().sort((a, b) => b.joins.length - a.joins.length || a.index - b.index)[0] || null;
  }

  /** The toolbar's pressed states and the chips that come and go (Show joins, Matte or Finished). */
  renderTools() {
    // while Grows with you is open the camera is on the adjusters, not on one of the three angles
    const shot = this.grows ? null : this.shot || "front";
    for (const b of $$("#stage-tools [data-shot]")) b.setAttribute("aria-pressed", String(b.dataset.shot === shot));
    for (const b of $$("#stage-tools [data-material]")) b.setAttribute("aria-pressed", String(b.dataset.material === this.material));
    const ctl = this.page.previewController;
    const can = !!ctl && typeof ctl.setPreview === "function";
    $("#finish-seg").hidden = !can || !this.dressed;
    const joins = can && !!this.dressed && typeof ctl.showJoins === "function" && !!this.joinsRow();
    const sj = $("#show-joins");
    sj.hidden = !joins;
    if (!joins && sj.getAttribute("aria-pressed") === "true") { sj.setAttribute("aria-pressed", "false"); this.caption(""); }
    // Pieces apart: only on a stage that can take the pieces apart, with pieces on the figure
    const apartOk = !!ctl && typeof ctl.explodeLook === "function" && !!this.dressed && this.page.modules.length > 0 && !this.page.preview.outline;
    const pa = $("#pieces-apart");
    pa.hidden = !apartOk;
    if (!apartOk && this.apart) this.setApart(false, { quiet: true });
    // the mannequin can step out whenever something is worn; an empty stage always has it
    const ft = $("#figure-toggle");
    ft.hidden = !apartOk || typeof ctl.showFigure !== "function";
    ft.textContent = this.figureOff ? APART.show : APART.hide;
    if (ctl && typeof ctl.showFigure === "function" && ctl.figureShown !== (ft.hidden || !this.figureOff)) ctl.showFigure(ft.hidden || !this.figureOff);
    // Grows with you: a capsule outfit with an adjuster (a top's side lacing, a base's waist tabs)
    const mods = this.page.modules;
    const growsOk = !!ctl && typeof ctl.setView === "function" && !!this.dressed && !this.page.preview.outline
      && typeof this.page.isCapsuleOutfit === "function" && this.page.isCapsuleOutfit()
      && mods.some((m) => ["bodice", "skirt-base", "shorts-base"].includes(m.kind));
    $("#grows").hidden = !growsOk;
    if (!growsOk && this.grows) this.setGrows(false);
  }

  /** While Fit to me is open the whole figure is in view: the visitor sees every change of shape. */
  frameForFit() {
    const ctl = this.page.previewController;
    if (ctl && ctl.showWhole) ctl.showWhole(document.documentElement.dataset.currentPanel === "fit");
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
      // the stage tells the page how it draws each piece (prepared, simplified), for the status words
      if ("renderingOf" in this.page || typeof this.page.assemble === "function") {
        this.page.renderingOf = (uid) => {
          const mods = ctl._three && ctl._three.outfit && ctl._three.outfit.modules;
          const m = Array.isArray(mods) ? mods.find((x) => x && x.uid === uid) : null;
          return m && typeof m.rendering === "string" ? m.rendering : null;
        };
      }
      if (typeof ctl.onPick === "function") ctl.onPick((uid) => { if (uid != null) this.pick.pick(uid); });
      if (this.material !== "finished" && typeof ctl.setPreview === "function") ctl.setPreview({ material: this.material });
      this.lastBodyKey = null;
      this.lastShot = undefined;
      this.renderPreview();
      this.renderTools();
      this.frameForFit();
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
    const bodyKey = scan ? `scan:${scan.id}` : JSON.stringify([m, page.figure]);
    if (bodyKey !== this.lastBodyKey) {
      if (scan) {
        ctl.setBodyFromMesh(scan.mesh, { waistY: scan.waistY, hipY: scan.hipY, measurements: scan.measured });
      } else {
        ctl.setBodyFromMeasurements({
          heightCm: m.height || STARTER_MEASUREMENTS.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth,
          upperArm: m.upperArm, thigh: m.thigh, armLength: m.armLength, elbow: m.elbow, wrist: m.wrist,
          ...page.figure,
        });
      }
      this.lastBodyKey = bodyKey;
      this.lastOutfitKey = null;
    }
    const drafts = page.previewDrafts();
    // the garments by uid (the stage diffs by it and keeps its camera); a piece only turned
    // inside out changes its face on the stage, nothing else is rebuilt
    const geoKey = JSON.stringify(drafts.map((d) => [d.uid ?? d.index, d.kind, d.band, d.fitMode, d.shape3d, d.faces, d.decor]));
    const faces = drafts.map((d) => [d.uid ?? d.index, d.faceOut || "side1"]);
    const oKey = `${geoKey}|${JSON.stringify(faces)}`;
    if (oKey !== this.lastOutfitKey) {
      if (geoKey === this.lastGeoKey && typeof ctl.setModuleFace === "function" && faces.every(([u]) => u != null)) {
        for (const [uid, side] of faces) ctl.setModuleFace(uid, side);
      } else {
        // a new or a recut piece closes Pieces apart (the stage zips everything back first, so it is seen going on);
        // a new colour leaves the pieces as they lie
        const shape = JSON.stringify(drafts.map((d) => [d.uid ?? d.index, d.kind, d.band, d.fitMode, d.shape3d])), recoloured = this.apart && shape === this.lastShape;
        if (this.apart && !recoloured) this.setApart(false, { quiet: true });
        this.lastShape = shape;
        ctl.setFace(page.preview.face);
        ctl.setBodyChange(page.preview.bodyChangeCm);
        // an attach, remove or swap slides along its zip (K8); anything else changes as before
        const mo = page.assemblyMotion;
        const animate = mo && mo.version === page.version && mo !== this.lastMotion ? { attach: [...mo.attach], remove: [...mo.remove], fade: mo.fade === true } : null;
        if (mo) this.lastMotion = mo;
        if (animate) ctl.setOutfit(drafts, { animate });
        else ctl.setOutfit(drafts);
        if (recoloured) this.setApart(true, { quiet: true });
        this.lastFace = page.preview.face;
        this.lastChange = page.preview.bodyChangeCm;
      }
      this.lastGeoKey = geoKey;
      this.lastOutfitKey = oKey;
      this.pick.restage();
    }
    // the small things made from the offcuts that are worn: the scarf at the neck, the belt at the waist
    if (typeof ctl.setAccessories === "function") {
      const worn = page.wornMakes(), aKey = worn.length ? `${bodyKey}|${this.lastOutfitKey}|${JSON.stringify(worn)}` : "";
      if (aKey !== (this.lastAccessories || "")) { ctl.setAccessories(worn); this.lastAccessories = aKey; }
    }
    if (this.lastFace !== page.preview.face) { ctl.setFace(page.preview.face); this.lastFace = page.preview.face; }
    if (this.lastChange !== page.preview.bodyChangeCm) { ctl.setBodyChange(page.preview.bodyChangeCm); this.lastChange = page.preview.bodyChangeCm; }
    ctl.setMotion(page.preview.motion);
    ctl.setAutoRotate(page.preview.autoRotate);
    if (typeof ctl.setOutline === "function" && !!ctl.outline !== !!page.preview.outline) ctl.setOutline(!!page.preview.outline);
    // a shot the assistant asked for (set_preview); the toolbar's own clicks set it directly
    const shot = page.preview.shot;
    if (shot && shot !== this.lastShot) {
      if (this.lastShot !== undefined || shot !== "front") {
        if (typeof ctl.setPreview === "function") ctl.setPreview({ shot });
        this.shot = shot;
        this.closeup = shot === "closeup";
      }
      this.lastShot = shot;
    }
    this.pick.render();
  }

  /** A string that changes whenever the garments on the stage, the side out or the outline do. */
  stageKey() {
    if (!this.page.previewController || !this.lastOutfitKey) return "";
    return `${this.lastOutfitKey}|${this.page.preview.face}|${this.page.preview.outline ? 1 : 0}|${this.lastBodyKey}`;
  }

  /**
   * Matte draws every piece in one grey, so a reversed piece would look unchanged: when a piece
   * turns to its other face while Matte is on (from Pieces or from the assistant), the stage goes
   * to Finished and says why, so the second colour shows.
   */
  matteShowsReverse() {
    const faces = new Map(this.page.modules.map((m) => [m.uid, m.faceOut || "side1"]));
    const before = this.lastFaces;
    this.lastFaces = faces;
    if (!before || this.material !== "matte") return;
    const turned = [...faces].some(([uid, f]) => before.has(uid) && before.get(uid) !== f);
    if (!turned) return;
    this.setMaterial("finished");
    this.caption(MATTE_REVERSE);
    clearTimeout(this.matteNoteTimer);
    this.matteNoteTimer = setTimeout(() => { if ($("#stage-caption").textContent === MATTE_REVERSE) this.caption(""); }, 5000);
  }

  // ----- patterns -----
  bindPattern() {
    $("#pattern-pick").addEventListener("change", (e) => {
      this.patternIndex = e.target.value === "all" ? null : Number(e.target.value);
      this.patternModule = this.patternIndex == null ? null : this.page.modules[this.patternIndex];
      this.keys["pattern-view"] = null;
      this.render();
    });
    $("#dl-pdf").addEventListener("click", async () => {
      const button = $("#dl-pdf");
      const msg = $("#pattern-msg");
      button.disabled = true;
      try {
        const tiles = this.page.printTiles($("#paper").value, this.patternIndex);
        if (!tiles.pages.length) return;
        const filename = this.patternFileStem() + "-" + tiles.paper + ".pdf";
        this.setMsg(msg, "Preparing your pattern…");
        const { patternPDF } = await import("./pattern-pdf.js");
        this.download(patternPDF(tiles), filename, "application/pdf");
        this.setMsg(msg, tiles.pages.length + " pages ready. Print at 100% and check the 5 cm square.", "ok");
      } catch (err) {
        console.error(err);
        this.setMsg(msg, "The PDF could not be created. Use Print at home or download the SVG.", "bad");
      } finally {
        button.disabled = !this.page.makeDrafts(this.patternIndex).length;
      }
    });
    $("#dl-svg").addEventListener("click", () => {
      const svg = this.page.patternSVG(this.patternIndex);
      if (!svg) return;
      this.download(svg, `${this.patternFileStem()}.svg`, "image/svg+xml");
      this.setMsg($("#pattern-msg"), `Downloaded ${this.patternFileStem()}.svg (real size: 1 unit = 1 cm).`, "ok");
    });
    $("#print-tiles").addEventListener("click", () => this.printAtHome($("#paper").value));
    // the tech pack covers the whole outfit, whichever piece the pattern is shown for
    $("#dl-tech").addEventListener("click", async () => {
      const button = $("#dl-tech"), msg = $("#pattern-msg");
      button.disabled = true;
      try {
        this.setMsg(msg, "Drawing the tech pack…");
        const { techPack, techPackName } = await import("./tech-pack.js");
        await new Promise((r) => setTimeout(r, 30)); // the line above shows before the drawing takes its second
        const bytes = techPack(this.page);
        if (!bytes) { this.setMsg(msg, ""); return; }
        this.download(bytes, techPackName(this.page), "application/pdf");
        this.setMsg(msg, "Your tech pack is downloaded.", "ok");
      } catch (err) {
        console.error(err);
        this.setMsg(msg, "The tech pack could not be created. The pattern PDF still works.", "bad");
      } finally {
        button.disabled = !this.page.makeDrafts().length;
      }
    });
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
      this.setMsg($("#fabric-msg"), !r.ok ? r.reason : f.perFace && f.perFace.length ? `${f.side1Metres.toFixed(1)} m of side 1 and ${f.side2Metres.toFixed(1)} m of side 2, ${widthsText(f.perFace, f.widthCm)} wide.` : "", r.ok ? "" : "bad");
    });
    $("#fabric-form").addEventListener("submit", (e) => e.preventDefault());
  }

  renderStatic() {
    const etsy = $("#etsy-line");
    if (SITE.patternShopUrl) etsy.append("Prefer a ready-printed pattern? ", outLink(SITE.patternShopUrl, SITE.patternShopLabel));
    // the cloth for the pieces you make: The Remnant Room, the Studio's one partner site
    if (SITE.fabricShopUrl) $("#cloth-links").append(outLink(SITE.fabricShopUrl, SITE.fabricShopName));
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
    this.matteShowsReverse();
    // Undo (after Start again) lasts until the visitor, or the assistant, changes something else
    if (this.undo && st.version !== this.undo.version) this.dropUndo();
    this.renderMeasure(st);
    this.renderFit(st);
    this.renderScan(st);
    this.renderOutfit(st);
    this.renderPreviewPanel(st);
    this.renderPreview();
    this.renderPatterns(st);
    this.renderArtwork();
    this.renderFabric(st);
    this.renderDesign(st);
  }

  /** The design workspace: tray, look card, options and the Lookbook, and a new look's arrival. */
  renderDesign(st) {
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
    this.bodyForm.render(st);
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
      starter: "The sample figure’s measurements. Type yours over them.",
      manual: "Using the measurements you typed.",
      described: st.figure ? `Estimated from ${st.figure.said}. A tape measure is closer: type yours over any of them.` : "",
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
    this.rebuild(head, JSON.stringify([f.mode, f.followsMeasurements, groups.map(([id, g]) => [id, g.mode, g.band]), nothing, st.measurementSource]), () => {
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
          el("span", { class: "fit-sub", text: `UK ${S.FIT_BANDS.find((b) => b.id === labels[0]).uk}${f.followsMeasurements ? (starter ? ", from starter figures" : st.measurementSource === "described" ? ", from the figure you described" : ", from your measurements") : ", your choice"}` })];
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
    const mods = this.page.modules;
    this.dressed = !o.empty;
    $("#look-how").hidden = !this.dressed;
    $("#to-patterns").hidden = o.empty;
    // (both stay while either can be used, so the buttons never jump under the pointer)
    const { canUndo, canRedo } = st.assembly;
    $("#stage-steps").hidden = !canUndo && !canRedo;
    $("#stage-undo").disabled = !canUndo;
    $("#stage-redo").disabled = !canRedo;
    this.makes.render(this.dressed);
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
    this.renderTools();
    this.renderStageLabel(st);
    this.renderCloth(st);
  }

  joinSentence(j, st) {
    if (j.ok && j.join==="sleeve" && this.page.modules.some(isFittingTop)) {
      return "The sleeves zip in at the armholes, each with its own head. Test the fastening on a toile.";
    }
    const words = { sleeve: "Sleeves zip on at the cap", "skirt-length": "The skirt length zips on 36 cm below the waist", "trouser-leg": "The trouser legs zip on 6 cm below the crotch" }[j.join] || j.join;
    const mods = st.outfit.modules;
    const ext = mods.find((m) => m.kind === j.pieces[1]);
    const c = ext && ext.joins.find((x) => x.join === j.join);
    if (!j.ok) return j.says;
    return `${words}: ${c ? Math.round(c.circumferenceCm) : "?"} cm, band ${ext ? ext.band : "?"} ✓`.replace(" ✓", "");
  }

  renderPreviewPanel(st) {
    const p = st.preview;
    for (const r of $$('input[name="motion"]')) r.checked = r.value === p.motion;
    $("#p-rotate").checked = p.autoRotate;
    $("#p-outline").checked = !!p.outline;
    if (p.motion !== "still") this.lastMotion = p.motion;
    $("#sc-motion").textContent = p.motion === "still" ? "Play motion" : "Pause motion";
    $("#sc-motion").setAttribute("aria-pressed", String(p.motion === "still"));
    this.setValue($("#p-change"), p.bodyChangeCm);
    const changeText = p.bodyChangeCm === 0 ? "as you are today" : `${p.bodyChangeCm > 0 ? "+" : "−"}${Math.abs(p.bodyChangeCm)} cm on bust, waist and hip`;
    $("#p-change-out").textContent = changeText;
    $("#p-change").setAttribute("aria-valuetext", changeText.replace("−", "minus "));
    $("#body-source").textContent = p.bodySource === "your scan" ? "Fitted to your scan." : st.measurementSource === "starter" ? "Sample figure." : st.measurementSource === "described" && st.figure ? `Your figure: ${st.figure.said}.` : "Fitted to your measurements.";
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
      : off.length ? `${off.map((i, n) => { const name = st.outfit.modules[i].name; return `${n ? name.toLowerCase() : name} ${MAY_BE[report[i].status] || `: ${String(STATUS_WORDS[report[i].status] || report[i].status).toLowerCase()}`}`; }).join("; ")}.`
        : `${worn.length === 1 ? "The piece fits" : `All ${worn.length} pieces fit`}`;
    const names = worn.map((i) => st.outfit.modules[i].name.toLowerCase());
    $("#stage").setAttribute("aria-label", names.length
      ? `3D preview: ${names.join(", ")}, ${p.face === "side1" ? "first face out" : "second face out"}, on ${p.bodySource}.${keptIdx.length ? ` Not shown: ${listAnd(keptIdx.map((i) => st.outfit.modules[i].name.toLowerCase()))}, kept to swap in.` : ""}${loneText ? ` ${loneText}` : ""}`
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
    for (const b of [$("#dl-pdf"), $("#dl-svg"), $("#print-tiles"), $("#dl-tech")]) b.disabled = !has;
    $("#pattern-empty").hidden = has;
    $("#pattern-empty").textContent = "No pieces yet, so there is no pattern. Ask for a look in the chat first.";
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
        f.lengthCm && `length ${fmt(f.lengthCm)}`, m.joins[0] && `zip ${fmt(m.joins[0].zipLengthCm ?? m.joins[0].circumferenceCm)}`].filter(Boolean);
      return el("span", { class: "chip" }, `${m.name}: `, el("b", { text: bits.slice(0, 3).join(", ") }));
    }));
    const tiles = has ? this.tilesFor($("#paper").value, dk) : { pages: [] };
    $("#tile-count").textContent = has ? `${tiles.pages.length} ${$("#paper").value === "Letter" ? "US Letter" : "A4"} pages` : "";
    const kit = $("#kit-list");
    this.rebuild(kit, JSON.stringify([st.diyKit, st.fabric.side1Metres, st.fabric.side2Metres, widthsText(st.fabric.perFace, st.fabric.widthCm), tiles.pages.length, st.outfit.empty]), () => has ? [
      el("li", {}, el("b", { text: "The pattern" }), ` — this download, or ${tiles.pages.length} pages to print at home and tape together`),
      st.fabric.problem
        ? el("li", { class: "warn" }, el("b", { text: "Fabric" }), ` — ${st.fabric.problem}`)
        : el("li", {}, el("b", { text: `${st.fabric.side1Metres} m side 1 + ${st.fabric.side2Metres} m side 2` }), ` — ${widthsText(st.fabric.perFace, st.fabric.widthCm)} wide (see Fabric)`),
      ...st.diyKit.map((k) => el("li", {}, el("b", { text: k.item }), ` — ${k.why}`)),
    ] : el("li", { text: "Nothing to make yet: your outfit is empty." }));
  }

  /** The embroidery and prints on the flat pattern (artwork-panel.js): its code loads with the first decorated piece. */
  renderArtwork() {
    const root = $("#artwork"); if (!root) return;
    const worn = this.page.previewDrafts().some((d) => d.decor);
    if (!worn && !this.artwork) return;
    if (!this.artwork) { this.artwork = "loading"; import("./artwork-panel.js").then(({ ArtworkPanel }) => { this.artwork = new ArtworkPanel(root, { page: this.page, save: (file, name, type) => this.download(file, name, type), message: (text, kind) => this.setMsg($("#artwork-msg"), text, kind) }); this.renderArtwork(); }).catch((e) => { console.error(e); this.artwork = null; }); return; }
    if (this.artwork !== "loading") this.artwork.update(this.patternIndex, this.draftsKey(), this.patternFileStem());
  }

  renderFabric(st) {
    const f = st.fabric;
    const width = $("#f-width");
    if (![...width.options].some((o) => o.value === String(f.widthCm))) width.append(el("option", { value: String(f.widthCm), text: `${f.widthCm} cm` }));
    this.setValue(width, String(f.widthCm));
    $("#f-directional").checked = f.directional;
    const fab = this.page.derived && this.page.derived.fabric;
    const faces = $("#fabric-faces");
    this.rebuild(faces, JSON.stringify([f.perFace, f.side1Metres, f.problem, this.page.modules.some((m) => ((m.faces || this.page.faces).decor || []).length)]), () => {
      if (!fab) return el("p", { text: "Add a piece to see how much fabric it needs." });
      if (fab.ok === false) return el("p", { class: "note warn", text: `${fab.problem} The metres and the cutting layout show once every piece fits the fabric.` });
      if (fab.none) return el("p", { text: fab.notes[0] });
      return [
        ...fab.faces.map((x) => el("div", { class: `face-card ${x.side}` },
          faceDots({ side1: x, side2: x }, x.name),
          el("div", {},
            el("p", { class: "face-side", text: x.side === "side1" ? "Side\u00a01" : "Side\u00a02" }),
            el("p", { class: "face-name", text: `${shownColour(x.name)}${x.fabric && x.fabric.onRequest ? " (on request)" : ""}` }),
            fab.faces.filter((y) => y.side === x.side).length > 1 ? el("p", { class: "hint", text: x.pieces.join(", ") }) : null),
          el("span", { class: "big", text: `${x.metres.toFixed(1)} m` }))),
        el("p", { class: "fabric-total" }, el("b", { text: `${f.totalMetres.toFixed(1)} m in all` }), ` of ${widthsText(f.perFace, f.widthCm)} wide fabric${f.directional ? ", side 1 laid one way" : ""}.`),
        f.totalPriceGBP != null ? el("p", { class: "hint fabric-price", text: `About £${f.totalPriceGBP.toFixed(2)} at ${SITE.fabricShopName}'s prices${f.perFace.some((x) => x.onRequest) ? "; a colour marked on request is out of stock there, so ask first" : ""}.` }) : null,
        f.madeToOrder ? el("p", { class: "fabric-made" }, el("b", { text: `Made to order: about £${f.madeToOrder.totalGBP}` }), ` with £${f.madeToOrder.patternsGBP} for the patterns and £${f.madeToOrder.makingGBP} for about ${f.madeToOrder.makingHours} hours of making. ${this.page.modules.some((m) => ((m.faces || this.page.faces).decor || []).length) ? "Embroidery, prints and trims are extra. " : ""}Demo prices; nothing is bought.`) : null,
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
      const names = fab.faces.filter((x) => x.layout === i).map((x) => shownColour(x.name));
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
      ? `Cutting layout for ${fab.faces.filter((x) => x.layout === this.layoutIndex).map((x) => shownColour(x.name).toLowerCase()).join(" and ")}: ${l.est.folded ? "folded selvedge to selvedge" : "laid flat"}, ${Math.round(l.est.lengthCm)} cm long.`
      : "";
    const lo = $("#leftovers");
    this.rebuild(lo, JSON.stringify(f.leftovers), () => f.leftovers ? [
      el("p", { class: "hint", text: `The largest offcut is about ${f.leftovers.largestRectCm[0]} × ${f.leftovers.largestRectCm[1]} cm. What you can make from the offcuts is with your pieces.` }),
    ] : null);
    const shop = $("#shop-link");
    if (SITE.fabricShopUrl) {
      this.rebuild(shop, JSON.stringify([fab && fab.faces && fab.faces.map((x) => [x.name, x.metres, x.widthCm]), f.widthCm, f.problem]), () => [
        `Short of fabric? ${SITE.fabricShopName} sells deadstock ends, including the capsule's wool crepe. `,
        fab && !fab.none && fab.ok !== false ? `Look for ${clothList(fab.faces, f.widthCm)}.` : "",
        outLink(SITE.fabricShopUrl, `Find fabric at ${SITE.fabricShopName} ↗`, { class: "btn ghost small shop-btn" }),
      ]);
    }
    $("#fabric-notes").replaceChildren(...(fab && !fab.none ? [...fab.notes, ...(l ? l.est.notes : [])] : []).map((n) => el("li", { text: n })));
  }
}

/**
 * The widths the faces are laid at, for a line of text: "150 cm", or "140 and 150 cm" when a chosen
 * Remnant Room fabric comes in another width (each face is laid at its own cloth's width).
 */
function widthsText(perFace, pageWidth) {
  const ws = [...new Set((perFace || []).map((x) => x.widthCm).filter((w) => Number.isFinite(w)))].sort((a, b) => a - b);
  if (!ws.length) ws.push(pageWidth);
  return `${ws.length > 1 ? `${ws.slice(0, -1).join(", ")} and ${ws[ws.length - 1]}` : ws[0]} cm`;
}

/**
 * The cloths to look for, each by its colour, and their width: "0.8 m of Pearl (side 1) and 0.8 m of
 * Ink (side 2), 150 cm wide", so two different cloths are never added together. A chosen Remnant
 * Room fabric is laid at its own width, so a face in another width says its own: "0.6 m of Rust
 * viscose challis (side 1, 140 cm wide) and 0.8 m of Ink (side 2); the others 150 cm wide".
 */
function clothList(faces, pageWidth) {
  const side1 = faces.filter((x) => x.side === "side1");
  const side2 = faces.filter((x) => x.side === "side2");
  const widthOf = (x) => (Number.isFinite(x.widthCm) ? x.widthCm : pageWidth);
  const widths = new Set(faces.map(widthOf));
  const one = widths.size <= 1;
  const rest = faces.some((x) => widthOf(x) === pageWidth);
  const m = (x) => `${x.metres.toFixed(1)} m`;
  const own = (x) => !one && (widthOf(x) !== pageWidth || !rest);
  const of = (x, side) => `${m(x)} of ${shownColour(x.name)} (side ${side}${x.fabric && x.fabric.onRequest ? ", on request" : ""}${own(x) ? `, ${widthOf(x)} cm wide` : ""})`;
  const items = [...side1.map((x) => of(x, 1)), ...side2.map((x) => of(x, 2))];
  const list = items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items[0];
  if (!faces.length) return list;
  if (one) return `${list}, ${widthOf(faces[0])} cm wide`;
  return rest ? `${list}; the others ${pageWidth} cm wide` : list;
}

/** A piece's name for a list: "midi length (studio pattern)". */
function keptName(m) {
  return `${m.name.toLowerCase()} (studio pattern)`;
}

/** A fit message without its "Piece name:" prefix, as a sentence. */
function sentence(msg) { return cap(String(msg).replace(/^[^:]+:\s*/, "")); }

function cap(s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); }
/** "a, b and c". */
function listAnd(xs) { return xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || ""; }
