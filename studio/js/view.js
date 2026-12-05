// SZUGAR Studio page view: renders App.page's state into the DOM and turns the page's own
// controls into the page object's operations. Browser only (js/app.js loads it when the
// page is a real document; js/views.js imports app.js when the visitor enters Create).
// The Create workspace has its own modules: design-dock.js (the brief block), pieces-panel.js
// (Pieces in this look), look-card.js (name, status, Your looks, How it was designed),
// options-strip.js and lookbook-view.js; this file starts them, keeps them in step with the page,
// and runs the figure's toolbar (angles, View menu, Matte or Finished, Show joins, Pieces apart,
// Compare) and the live garment name and counter above the figure (BUILD-CAPSULE §1.5).
// The camera never moves on an assembly action: only the visitor's own shot buttons move it. Never moves focus on its own; a refused form puts focus on
// the field to fix, a list it rebuilds keeps focus on the control that had it, and a
// control the visitor pressed that goes away (a removed card, the collective's button)
// hands focus to the nearest sensible place.
import { MODULES, KINDS } from "./garments/index.js";
import * as S from "./standard.js";
import { moduleName, optionsText, optionLabel, faceSpec, presetState, isDesignedPreset, _internals } from "./app.js";
import { SAMPLE_NOTES, COUNTER, APART, shownColour } from "./copy.js";
import { pieceByUid, faceColour, lookById } from "./capsule.js";
import * as keep from "./keep.js";
import { PiecesPanel, assemblyOf } from "./pieces-panel.js";
import { DesignDock, keepWords } from "./design-dock.js";
import { LookCard } from "./look-card.js";
import { OptionsStrip } from "./options-strip.js";
import { LookbookView } from "./lookbook-view.js";
import {
  SITE, COLLECTIVE, FACE_COLOURS, SIDE1_PRINTS, PRINT_NAMES, STARTER_MEASUREMENTS, PRESETS,
} from "./config.js";

/**
 * A partner link (UX-PLAN §4.3, BUILD C8): `<partner>/?from=studio&band=<A-F|MTM>&kind=<kind>&back=<studio
 * URL>#pieces`, or `#bag=<piece>:<band>:1` for "Add to … bag". back is the Studio's own origin and path
 * plus "#create" (with ?look=<id> for a ready-made look).
 */
export function partnerLink(partnerUrl, { band, kind, back, bag = null } = {}) {
  const u = new URL(partnerUrl);
  u.search = "";
  u.searchParams.set("from", "studio");
  u.searchParams.set("band", /^[A-F]$/.test(String(band)) ? String(band) : "MTM");
  if (kind) u.searchParams.set("kind", kind);
  if (back) u.searchParams.set("back", back);
  u.hash = bag ? `bag=${encodeURIComponent(bag.piece)}:${/^[A-F]$/.test(String(band)) ? band : "MTM"}:1` : "pieces";
  return u.href;
}

/**
 * The ready-made look a partner link's way back names: presetInUse, but a capsule look only while
 * every piece still shows the face the look shows (a reversed piece is the visitor's own work, kept
 * in this tab, and coming back must not undo it). null when the outfit is not a look as it was.
 */
export function backLook(modules, presets) {
  const id = presetInUse(modules, presets);
  const look = id ? lookById(id) : null;
  if (!look) return id;
  const same = look.wear.length === modules.length
    && look.wear.every((w, i) => (modules[i].pieceId || modules[i].uid || w.uid) === w.uid && (modules[i].faceOut || "side1") === (w.face || "side1"));
  return same ? id : null;
}

/** The Studio's return address for partner links: origin + path + "#create" (plus ?look=<id>). */
export function studioBack(loc, lookId = null) {
  const q = lookId ? `?look=${encodeURIComponent(lookId)}` : "";
  return `${loc.origin}${loc.pathname}${q}#create`;
}

/**
 * True once the workspace has a result (BUILD 2C step 10): the prepared example, a designed look, or
 * an outfit that is no longer the opening ready-made look. Before it, Pieces, the context row and
 * How it was designed stay out of the way (the first-view budget).
 */
export function hasResult({ sampleActive = false, designed = false, presetId = null, openingId = null, empty = false, saved = 0 } = {}) {
  if (sampleActive || designed || saved > 0) return true;
  if (empty) return true;
  return presetId !== openingId;
}

const { MEASUREMENT_LABELS } = _internals;
const FORM_KEYS = ["bust", "waist", "hip", "hipDepth", "height", "upperArm", "thigh", "backLength", "armLength"];
const SCAN_FIGURES = ["height", "bust", "waist", "hip", "hipDepth", "upperArm", "thigh", "shoulder", "backLength", "armLength", "bodyRise"];
const IN = 2.54;
const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => `${round1(n)} cm`;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const STATUS_WORDS = { fits: "Fits", loose: "Loose", tight: "Tight", wontfit: "Won’t fit" };
/** A designer as the page names it: "Pipacs", not the network's "SZUGAR × Pipacs". */
const brandless = (name) => String(name || "").replace(/^SZUGAR × /, "");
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
// pieces shown per designer before "More from …"
const COLLECTIVE_FIRST = 3;
// the ready-made outfits' button words (config.js keeps the full labels the assistant reads)
const PRESET_SHORT = { "cargo-set": "Cargo set", "column": "Column maxi", "wide-legs": "Wide legs" };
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
/** A chip's words: a designed look's name in sentence case ("EVENING" -> "Evening"), or a legacy outfit's short label. */
function chipText(p) {
  const named = String(p.name || "");
  const short = named ? (named === named.toUpperCase() ? named.charAt(0) + named.slice(1).toLowerCase() : named) : PRESET_SHORT[p.id];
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
    this.collectiveKind = "all";
    this.collectiveOpen = new Set(); // designers whose "More from …" the visitor opened
    this.keys = {};
    this.marked = new Map();
  }

  init() {
    const rebuild = (c, k, b) => this.rebuild(c, k, b);
    this.dock = new DesignDock(this.page, {
      setMsg: (n, t, k) => this.setMsg(n, t, k),
      outfitMsg: (n, t, k) => this.outfitMsg(n, t, k),
      rebuild,
      onCreated: (how) => this.onCreated(how),
      onSample: () => this.render(),
    });
    this.pieces = new PiecesPanel(this.page, {
      rebuild,
      ctl: () => this.page.previewController || null,
      onResult: (verb, r) => this.afterAssembly(verb, r),
      compare: { count: () => this.compareShots.length, open: () => this.openCompare() },
    });
    this.material = "finished";
    this.compareShots = [];
    this.card = new LookCard(this.page, { rebuild, stageKey: () => this.stageKey(), onSay: (t, k) => this.setMsg($("#refs-msg"), t, k) });
    this.options = new OptionsStrip(this.page, { rebuild });
    this.lookbook = new LookbookView(this.page, { onClosed: () => { if (this.page.preview.lookbook) this.page.setPreview({ lookbook: false }); } });
    this.bindTabs();
    this.bindMeasure();
    this.bindFit();
    this.bindScan();
    this.bindOutfit();
    this.bindPreview();
    this.pieces.bind();
    this.bindStageExtras();
    this.bindTyping();
    this.dock.bind();
    this.card.bind();
    this.options.bind();
    this.bindPattern();
    this.bindEngine();
    this.bindFabric();
    this.renderStatic();
    const restored = this.restoreWork();
    const asked = this.lookFromUrl();
    const sampled = this.sampleFromUrl();
    const ownBrief = this.briefFromUrl();
    // Create with no look in this tab (nothing kept, nothing asked for in the address, nothing done
    // in the workspace yet) opens the capsule sample, as Try the sample does, so the puzzle (pieces,
    // Can attach, the counter, Pieces apart) is there at once: the nav's Create link, a bare #create
    // address and the collection's Create link alike. ?brief asks for the brief-first creator instead
    // (a look of the visitor's own, from words and photos).
    this.fresh = !restored && !asked && !sampled && !ownBrief;
    this.bindNavSample();
    this.page.onChange(() => { this.render(); this.saveSoon(); this.settleTitleSoon(); });
    this.render();
    this.lazyPreview();
    this.bindCollectiveStart();
    void asked;
  }

  /**
   * ?sample=capsule (?sample=hero, ?sample=1 and ?sample= are aliases; Home's "Try the sample" and
   * How it works link with it): the capsule's prepared example goes on the figure, Tee + mini, in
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
    if (this.dock && typeof this.dock.createSample === "function") { this.dock.createSample(); return true; }
    const r = this.page.loadSample("capsule");
    if (r && r.ok) this.onCreated("sample");
    return !!(r && r.ok);
  }

  /**
   * ?brief: the brief-first creator ("Describe your look", Try a sample brief, Create look), for a
   * look of the visitor's own; Create does not open the capsule sample. The address loses the
   * parameter afterwards. Returns true when it was asked for.
   */
  briefFromUrl() {
    let asked = false;
    try { asked = new URL(location.href).searchParams.has("brief"); } catch { asked = false; }
    if (!asked) return false;
    try {
      const u = new URL(location.href);
      u.searchParams.delete("brief");
      if (!u.hash || u.hash === "#") u.hash = "create";
      history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    } catch { /* the address stays as it was */ }
    return true;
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
   * Create opens the capsule sample while the visitor has no look of their own yet: at boot when the
   * Studio starts on Create (a bare #create address, or the nav's Create link, which views.js marks
   * with html[data-open-sample]) and whenever Create is shown later (szugar:view). A press or key
   * inside the workspace, or any change to the look, ends that; presses on Home do not.
   */
  bindNavSample() {
    const html = document.documentElement;
    const take = () => {
      delete html.dataset.openSample;
      if (!this.fresh) return;
      this.fresh = false;
      this.openSample();
    };
    // a panel opened by its address (#fit, #pattern…) is about the look already on the figure
    if (html.dataset.openSample === "1" || (html.dataset.currentView === "create" && !html.dataset.currentPanel)) take();
    const ws = document.getElementById("create");
    if (ws) for (const type of ["pointerdown", "keydown"]) ws.addEventListener(type, () => { this.fresh = false; }, { capture: true, passive: true });
    this.page.onChange(() => { this.fresh = false; });
    window.addEventListener("szugar:view", (e) => { if (e.detail && e.detail.view === "create" && !e.detail.panel) take(); });
    document.addEventListener("click", (e) => {
      const a = e.target && e.target.closest ? e.target.closest('a[data-nav="create"]') : null;
      if (a) take();
    });
  }

  /**
   * After a change (a piece picked, attached, reversed…) the look's title is either fully in view or
   * fully scrolled away, never cut in half by the sticky masthead (judge UX: "Long-sleeve midi dress"
   * cut through the middle at 1440): a title half under the masthead is brought down into view.
   */
  settleTitleSoon() {
    if (this.settleQueued || typeof requestAnimationFrame !== "function") return;
    this.settleQueued = true;
    requestAnimationFrame(() => requestAnimationFrame(() => { this.settleQueued = false; this.settleTitle(); }));
  }

  settleTitle() {
    const h = document.getElementById("look-card-h");
    const head = document.querySelector(".masthead");
    if (!h || !head || h.closest("[hidden]")) return;
    const top = h.getBoundingClientRect().top;
    const bottom = h.getBoundingClientRect().bottom;
    const edge = head.getBoundingClientRect().bottom;
    if (top < edge && bottom > edge) window.scrollBy({ top: top - edge - 8, behavior: "instant" });
  }

  /** The capsule sample on the figure, in sample mode (as Try the sample), unless it already is. */
  openSample() {
    if (this.page.sample && this.page.sample.active) return false;
    if (typeof this.page.loadSample !== "function") return false;
    if (this.dock && typeof this.dock.createSample === "function") { this.dock.createSample(); return true; }
    const r = this.page.loadSample("capsule");
    if (r && r.ok) this.onCreated("sample");
    return !!(r && r.ok);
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
      const words = p.name ? `${chipText(p).text}, ${String(p.label || "").toLowerCase()}` : String(p.label).toLowerCase();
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

    // studio cloth: the page offers the capsule's matte crepe colours (Ink, Pearl, Camel, Oxblood),
    // plain on both sides; the assistant and saved looks may still name any palette id or print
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
    clothForm.addEventListener("click", (e) => {
      const b = e.target.closest(".swatch");
      if (!b) return;
      this.page.setFaces(null, { [b.dataset.side]: { colour: b.dataset.colour } });
    });
    printSel.addEventListener("change", () => this.page.setFaces(null, { side1: { print: printSel.value } }));
    clothForm.addEventListener("submit", (e) => e.preventDefault());

    // Pieces in this look: pieces-panel.js (select, Attach, Swap, Reverse, Remove, edits, Undo, Save look)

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
      if (c && c.status === "loading") return `${brandless(d.name)} is still being asked.`;
      if (!c || c.status !== "ready") return `${brandless(d.name)} didn't answer just now.`;
      const n = c.piecesInYourFit.length;
      return `${brandless(d.name)}: ${n ? `${n} piece${n > 1 ? "s" : ""}` : "nothing"} in your fit.`;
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
      this.caption(on && row ? SAMPLE_NOTES.joins : "");
      if (!on) this.pieces.restage();
    });
    $("#pieces-apart").addEventListener("click", () => this.setApart($("#pieces-apart").getAttribute("aria-pressed") !== "true"));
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
    this.renderHotspot(this.page.getState());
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
   * never shows the button.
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
    this.renderHotspot(this.page.getState());
    if (!can || (!open && !was)) return Promise.resolve([]);
    const token = (this.apartToken = (this.apartToken || 0) + 1);
    let p;
    try { p = ctl.explodeLook(open, { labels: this.apartTags() }); } catch (err) { console.error(err); p = null; }
    return Promise.resolve(p).then((anchors) => {
      if (token !== this.apartToken || !this.apart) return [];
      this.placeApartTags(anchors);
      // the tags follow the figure while it sways or turns (the stage answers with fresh anchors)
      const follow = () => {
        if (token !== this.apartToken || !this.apart) return;
        Promise.resolve(ctl.explodeLook(true, { labels: this.apartTags() })).then((a) => { if (token === this.apartToken && this.apart) this.placeApartTags(a); }).catch(() => {});
        this.apartTimer = setTimeout(follow, 200);
      };
      this.apartTimer = setTimeout(follow, 200);
      return anchors || [];
    }).catch((err) => { console.error(err); return []; });
  }

  /** Each worn capsule piece's tag while apart: its name and the colour it shows ("Wide legs · Ink"). */
  apartTags() {
    const WORDS = { black: "Ink", pearl: "Pearl", caramel: "Camel", oxblood: "Oxblood" };
    const out = {};
    for (const m of this.page.modules) {
      const cap = pieceByUid(m.pieceId || m.uid);
      const name = (cap && cap.name) || m.name || "";
      const colour = cap ? WORDS[faceColour(cap.uid, m.faceOut || "side1")] || "" : "";
      if (name) out[m.uid] = APART.tag(name, colour);
    }
    return out;
  }

  placeApartTags(anchors) {
    const box = $("#stage-labels");
    const list = Array.isArray(anchors) ? anchors.filter((a) => a && Number.isFinite(a.x) && Number.isFinite(a.y) && a.label) : [];
    const w = box.clientWidth || 0; const h = box.clientHeight || 0;
    const have = new Map([...box.children].map((n) => [n.dataset.uid, n]));
    const keep = new Set();
    for (const a of list) {
      let n = have.get(a.uid);
      if (!n) { n = el("span", { class: "apart-tag", dataset: { uid: a.uid } }); box.append(n); }
      if (n.textContent !== a.label) n.textContent = a.label;
      // the tag stays inside the stage
      const half = (n.offsetWidth || 0) / 2;
      const x = w && half ? Math.max(half + 6, Math.min(a.x, w - half - 6)) : a.x;
      // inside the stage and clear of the toolbar at its foot
      const y = h ? Math.max(16, Math.min(a.y, h - 84)) : a.y;
      n.style.left = `${x}px`;
      n.style.top = `${y}px`;
      keep.add(a.uid);
    }
    for (const [uid, n] of have) if (!keep.has(uid)) n.remove();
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
    const show = !!this.resultNow && typeof g.label === "string" && g.label !== "" && !!c && !st.preview.outline;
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
    this.renderHotspot(this.page.getState());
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
    const asm = assemblyOf(this.page.getState());
    const worn = asm.pieces.filter((p) => p.shownIn3D !== false && Array.isArray(p.joins) && p.joins.length);
    const ps = this.pieces && this.pieces.sel;
    const sel = ps && ps.where === "look" ? worn.find((p) => p.uid === ps.uid) : null;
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
    $("#finish-seg").hidden = !can || !this.resultNow;
    const joins = can && !!this.resultNow && typeof ctl.showJoins === "function" && !!this.joinsRow();
    const sj = $("#show-joins");
    sj.hidden = !joins;
    if (!joins && sj.getAttribute("aria-pressed") === "true") { sj.setAttribute("aria-pressed", "false"); this.caption(""); }
    // Pieces apart: only on a stage that can take the pieces apart, with pieces on the figure
    const apartOk = !!ctl && typeof ctl.explodeLook === "function" && !!this.resultNow && this.page.modules.length > 0 && !this.page.preview.outline;
    const pa = $("#pieces-apart");
    pa.hidden = !apartOk;
    if (!apartOk && this.apart) this.setApart(false, { quiet: true });
    // Grows with you: a capsule outfit with an adjuster (a top's side lacing, a base's waist tabs)
    const mods = this.page.modules;
    const growsOk = !!ctl && typeof ctl.setView === "function" && !!this.resultNow && !this.page.preview.outline
      && typeof this.page.isCapsuleOutfit === "function" && this.page.isCapsuleOutfit()
      && mods.some((m) => ["bodice", "skirt-base", "shorts-base"].includes(m.kind));
    $("#grows").hidden = !growsOk;
    if (!growsOk && this.grows) this.setGrows(false);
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
      // a piece clicked on the figure is selected in Pieces in this look
      if (typeof ctl.onPick === "function") ctl.onPick((uid) => { if (uid != null) this.pieces.selectUid(uid); });
      if (this.material !== "finished" && typeof ctl.setPreview === "function") ctl.setPreview({ material: this.material });
      this.lastBodyKey = null;
      this.lastShot = undefined;
      this.renderPreview();
      this.renderTools();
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
    // the garments by uid (the stage diffs by it and keeps its camera); a piece only turned
    // inside out changes its face on the stage, nothing else is rebuilt
    const geoKey = JSON.stringify(drafts.map((d) => [d.uid ?? d.index, d.kind, d.band, d.fitMode, d.shape3d, d.faces]));
    const faces = drafts.map((d) => [d.uid ?? d.index, d.faceOut || "side1"]);
    const oKey = `${geoKey}|${JSON.stringify(faces)}`;
    if (oKey !== this.lastOutfitKey) {
      if (geoKey === this.lastGeoKey && typeof ctl.setModuleFace === "function" && faces.every(([u]) => u != null)) {
        for (const [uid, side] of faces) ctl.setModuleFace(uid, side);
      } else {
        // a new set of pieces closes Pieces apart (the stage zips everything back first)
        if (this.apart) this.setApart(false, { quiet: true });
        ctl.setFace(page.preview.face);
        ctl.setBodyChange(page.preview.bodyChangeCm);
        // an attach, remove or swap slides along its zip (K8); anything else changes as before
        const mo = page.assemblyMotion;
        const animate = mo && mo.version === page.version && mo !== this.lastMotion ? { attach: [...mo.attach], remove: [...mo.remove] } : null;
        if (mo) this.lastMotion = mo;
        if (animate) ctl.setOutfit(drafts, { animate });
        else ctl.setOutfit(drafts);
        this.lastFace = page.preview.face;
        this.lastChange = page.preview.bodyChangeCm;
      }
      this.lastGeoKey = geoKey;
      this.lastOutfitKey = oKey;
      this.pieces.restage();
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
    this.pieces.applyHighlight();
  }

  /** A string that changes whenever the garments on the stage, the side out or the outline do. */
  stageKey() {
    if (!this.page.previewController || !this.lastOutfitKey) return "";
    return `${this.lastOutfitKey}|${this.page.preview.face}|${this.page.preview.outline ? 1 : 0}|${this.lastBodyKey}`;
  }

  // ----- the stage's extras: the hotspot, Compare, the phone keyboard -----
  bindStageExtras() {
    $("#stage-hotspots").addEventListener("click", (e) => {
      const b = e.target.closest("[data-hotspot]");
      if (!b) return;
      this.pieces.select({ where: "shelf", uid: b.dataset.hotspot });
      const attach = $(`#pieces-shelf [data-attach="${CSS.escape(b.dataset.hotspot)}"]`);
      if (attach) attach.focus();
    });
    // the hotspot follows the figure while it turns (only while one is shown)
    const tick = () => {
      if (this.hotspotUid) this.placeHotspot();
      setTimeout(() => requestAnimationFrame(tick), 180);
    };
    tick();
  }

  /**
   * "<piece> attaches here": the first piece under Can attach that may go on now (ok), pinned to the
   * join it zips onto on the worn base (the stage's generic 'join:<id>' anchor of that base).
   */
  renderHotspot(st) {
    const asm = assemblyOf(st);
    const BASE = { "skirt-length": "skirt-base", "trouser-leg": "shorts-base", sleeve: "bodice" };
    const q = asm.available.find((x) => x.ok !== false && BASE[x.kind] && asm.pieces.some((p) => p.kind === BASE[x.kind] && p.shownIn3D !== false));
    const base = q ? asm.pieces.find((p) => p.kind === BASE[q.kind] && p.shownIn3D !== false) : null;
    // shown in the Front view only (from the side or back it would float off the figure), and not
    // while the pieces are apart or the adjusters are close up
    const front = (this.shot || "front") === "front";
    const uid = q && base && this.resultNow && !st.preview.outline && front && !this.apart && !this.grows ? q.uid : null;
    const key = uid ? `${uid}|${base.uid}|${q.kind}` : null;
    if (key !== this.hotspotKey) {
      this.hotspotKey = key;
      this.hotspotUid = uid;
      this.hotspotAt = uid ? { uid: base.uid, id: `join:${q.kind}` } : null;
      // a pair takes the plural ("Long sleeves attach here"); the phone shows the short label
      const many = /s$/i.test(q ? q.name : "") && !/ss$/i.test(q ? q.name : "");
      const words = uid ? `${q.name} ${many ? "attach" : "attaches"} here` : "";
      $("#stage-hotspots").replaceChildren(uid ? el("button", { type: "button", class: "hotspot", dataset: { hotspot: uid }, hidden: true, "aria-label": words },
        el("span", { class: "hs-long", text: words }), el("span", { class: "hs-short", "aria-hidden": "true", text: "Zips on here" })) : "");
    }
    if (uid) this.placeHotspot();
  }

  placeHotspot() {
    const ctl = this.page.previewController;
    const b = $("#stage-hotspots .hotspot");
    if (!b || !this.hotspotAt) return;
    const all = ctl && typeof ctl.anchors === "function" ? ctl.anchors() : [];
    const at = this.hotspotAt;
    const a = all.find((x) => x.uid === at.uid && x.id === at.id && x.visible);
    if (!a) { b.hidden = true; return; }
    b.hidden = false;
    // the pill's dot sits on the zip (the dot's centre is 16 px in from the pill's near edge). A zip
    // left of the stage's middle runs the label leftwards, a zip right of it rightwards, so the label
    // lies outside the arm, not across the shoulder; the pill stays inside the stage
    const box = b.parentElement ? b.parentElement.clientWidth : 0;
    const put = (flip) => {
      b.classList.toggle("is-flip", flip);
      const w = b.offsetWidth || 0;
      const want = flip ? a.x + 16 - w : a.x - 16;
      const left = box && w ? Math.max(8, Math.min(want, box - w - 8)) : want;
      b.style.transform = "translate(0, -50%)";
      b.style.left = `${left}px`;
      b.style.top = `${a.y}px`;
    };
    // a label that would run under the stage's own buttons (Show joins, Grows with you: on a phone
    // they sit over the shoulder) runs the other way; if both ways are covered, only the dot shows
    b.classList.toggle("is-dot", false);
    const flip = !!box && a.x < box / 2;
    put(flip);
    if (this.hotspotCovered(b)) {
      put(!flip);
      if (this.hotspotCovered(b)) { b.classList.toggle("is-dot", true); put(flip); }
    }
  }

  /** True when the hotspot pill overlaps a visible stage button. */
  hotspotCovered(b) {
    if (typeof b.getBoundingClientRect !== "function") return false;
    const r = b.getBoundingClientRect();
    if (!r.width) return false;
    const doc = b.ownerDocument;
    return [...doc.querySelectorAll(".stage-chips button, .stage-chips a")].some((el) => {
      if (el.hidden || el.closest("[hidden]")) return false;
      const o = el.getBoundingClientRect();
      return o.width > 0 && r.left < o.right && r.right > o.left && r.top < o.bottom && r.bottom > o.top;
    });
  }

  /**
   * After the prepared example (or a design) is created. The capsule sample opens in Finished (its
   * colours are the point: BUILD-CAPSULE §1.2), and Compare starts again with a "Before" still.
   */
  onCreated(how) {
    if (how === "sample") {
      this.compareShots = [];
      this.setMaterial("finished");
      this.captureCompare("Before", { replace: true, label: "Before" });
    }
    this.render();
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

  /** After each assembly action: Compare keeps the looks the visitor made (same shot). */
  afterAssembly(verb, r) {
    if (!r || !r.ok) return;
    if (verb === "attach" || verb === "swap" || verb === "reverse" || verb === "remove") this.captureCompare("After");
    this.renderTools();
  }

  /** A still of the figure as it is now, from the three-quarter shot, for Compare (at most three). */
  captureCompare(label, opts = {}) {
    const ctl = this.page.previewController;
    if (!ctl || typeof ctl.snapshot !== "function" || ctl.isWebGLAvailable === false) return;
    const name = opts.label || label;
    let p;
    try { p = ctl.snapshot("three"); } catch { p = null; }
    if (!p || typeof p.then !== "function") return;
    const at = this.compareShots.length;
    const entry = { label: name, url: null };
    if (opts.replace) this.compareShots = [entry];
    else this.compareShots = [...this.compareShots.filter((x) => x.label !== name), entry].slice(-3);
    p.then((url) => {
      entry.url = url || null;
      if (!url) this.compareShots = this.compareShots.filter((x) => x !== entry);
      this.pieces.render(this.page.getState());
    }).catch(() => { this.compareShots = this.compareShots.filter((x) => x !== entry); });
    void at;
  }

  /** Compare: the looks side by side, same angle and light; "Start your own" empties the brief. */
  openCompare() {
    const shots = this.compareShots.filter((x) => x.url);
    if (shots.length < 2) return;
    const box = $("#pieces-compare") || el("div", { class: "compare", id: "pieces-compare", role: "group", "aria-label": "Compare" });
    box.replaceChildren(
      el("h4", { class: "compare-h", id: "compare-h", tabindex: "-1", text: "Compare" }),
      el("ol", { class: "compare-tiles" }, shots.map((x) => el("li", {}, el("figure", {},
        el("img", { src: x.url, alt: x.label, width: 180, height: 270, decoding: "async" }),
        el("figcaption", { text: x.label }))))),
      el("div", { class: "compare-actions" },
        el("button", { type: "button", class: "btn primary small", dataset: { compareOwn: "1" }, text: "Start your own" }),
        el("button", { type: "button", class: "btn ghost small", dataset: { compareClose: "1" }, text: "Close" })));
    if (!box.isConnected) {
      $("#pieces-foot").after(box);
      box.addEventListener("click", (e) => {
        if (e.target.closest("[data-compare-close]")) { box.remove(); const c = $('#pieces-foot [data-foot="compare"]'); if (c) c.focus(); return; }
        if (e.target.closest("[data-compare-own]")) { box.remove(); this.startOwn(); }
      });
    }
    $("#compare-h").focus();
  }

  /** "Start your own": the look is saved under Your looks, the brief empties, Add photos is pointed out. */
  startOwn() {
    if (typeof this.page.assemble === "function") this.page.assemble({ do: "save" });
    if (typeof this.page.leaveSample === "function") this.page.leaveSample();
    else if (this.page.sample && this.page.sample.active) this.page.sample = { ...this.page.sample, active: false };
    this.dock.startOwn();
    this.render();
  }

  /** On a phone the stage shrinks while the brief has the keyboard, so "Create look" stays in view. */
  bindTyping() {
    const brief = $("#brief");
    const root = document.documentElement;
    const phone = () => typeof matchMedia === "function" && matchMedia("(max-width: 899px)").matches;
    const keep = () => {
      if (!root.classList.contains("is-typing")) return;
      const go = $("#brief-go");
      const vv = window.visualViewport;
      const bottom = vv ? vv.height + vv.offsetTop : innerHeight;
      const r = go.getBoundingClientRect();
      const head = parseFloat(getComputedStyle(root).getPropertyValue("--head-h")) || 52;
      if (r.bottom > bottom - 12) window.scrollBy({ top: Math.ceil(r.bottom - bottom + 16), behavior: "instant" });
      else if (r.top < head) window.scrollBy({ top: Math.floor(r.top - head - 8), behavior: "instant" });
    };
    brief.addEventListener("focus", () => { if (phone()) { root.classList.add("is-typing"); requestAnimationFrame(keep); } });
    brief.addEventListener("blur", () => root.classList.remove("is-typing"));
    // A press on a button by the brief would blur it on mousedown, the stage would grow back, and the
    // button would move away before mouseup (the click then lands on the form). Keep the focus until
    // the click is dispatched, then let the stage grow back.
    const form = brief.form || brief.closest("form");
    if (form) {
      form.addEventListener("mousedown", (e) => {
        if (root.classList.contains("is-typing") && e.target.closest("button")) e.preventDefault();
      });
      form.addEventListener("click", (e) => {
        if (root.classList.contains("is-typing") && e.target.closest("button")) brief.blur();
      }, true);
    }
    brief.addEventListener("input", () => requestAnimationFrame(keep));
    if (window.visualViewport) window.visualViewport.addEventListener("resize", () => requestAnimationFrame(keep));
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
    links.append(...COLLECTIVE.flatMap((d, i) => [i ? ", " : "", outLink(d.url, brandless(d.name))]), " and ",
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
    this.matteShowsReverse();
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
    void list;
    // Pieces in this look (pieces-panel.js), once there is a result (the first-view budget)
    const result = this.isResult(st);
    this.resultNow = result;
    $("#pieces").hidden = !result;
    $("#ctx-row").hidden = !result;
    $("#look-how").hidden = !result;
    this.pieces.render(st);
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
    this.renderHotspot(st);
    this.renderTools();
    this.renderStageLabel(st);
    // studio cloth
    const ch = st.faces.studioCloth.choice;
    this.setValue($("#cloth-print"), ch.side1.print);
    for (const b of $$("#cloth-form .swatch")) b.setAttribute("aria-pressed", String(ch[b.dataset.side].colour === b.dataset.colour));
    $("#cloth-names").textContent = `Side 1: ${shownColour(st.faces.studioCloth.side1)}. Side 2: ${shownColour(st.faces.studioCloth.side2)}.`;
    $("#cloth-preview").replaceChildren(faceDots({ side1: faceSpec(ch.side1, "side1"), side2: faceSpec(ch.side2, "side2") }));
  }

  /** True once the workspace has something to show for the visitor's work (see hasResult). */
  isResult(st) {
    const cur = typeof this.page.currentLook === "function" ? this.page.currentLook() : null;
    const look = cur && cur.look && cur.look.id ? this.page.looks.find((l) => l.id === cur.look.id) : null;
    const asm = assemblyOf(st);
    return hasResult({
      sampleActive: !!(this.page.sample && this.page.sample.active),
      designed: !!(look && look.mode !== "preset"),
      presetId: presetInUse(this.page.modules, this.page.presets),
      openingId: PRESETS[0] ? PRESETS[0].id : null,
      empty: st.outfit.empty,
      saved: asm.saved.length,
    });
  }

  joinSentence(j, st) {
    const words = { sleeve: "Sleeves zip on at the cap", "skirt-length": "The skirt length zips on 36 cm below the waist", "trouser-leg": "The trouser legs zip on 6 cm below the crotch" }[j.join] || j.join;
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
        el("p", { class: "hint" }, "Reads the public catalogues of ", ...COLLECTIVE.flatMap((d, i) => [i ? " and " : "", brandless(d.name)]), ". Nothing about you is sent.")));
      return;
    }
    this.rebuild(grid, key, () => st.collective.map((d) => {
      const c = this.page.collective[d.id];
      const head = el("header", { class: "designer-head" },
        el("h3", {}, outLink(d.url, brandless(d.name))),
        el("p", { class: "hint", text: `${d.look}. A fictional designer for this demo.` }));
      let body;
      if (d.status === "loading" || d.status === "idle") body = el("p", { class: "form-msg", text: `Asking ${brandless(d.name)} for its catalogue…` });
      else if (d.status === "failed") {
        body = el("div", { class: "offline" }, el("p", { text: `${brandless(d.name)} didn't answer just now (${d.reason}). The rest of the studio works without it.` }),
          el("button", { type: "button", class: "btn ghost small", dataset: { retry: d.id, fk: `retry-${d.id}` }, text: "Try again" }));
      } else {
        const pieces = d.piecesInYourFit.filter((p) => this.collectiveKind === "all" || p.kind === this.collectiveKind);
        const hidden = c.pieces.filter((p) => this.collectiveKind === "all" || p.kind === this.collectiveKind).length - pieces.length;
        const short = brandless(d.name);
        const card = (p) => {
          const full = c.pieces.find((x) => x.id === p.pieceId);
          const offer = p.yourBand && p.yourBand.stock > 0
            ? `Band ${p.yourBand.band} · £${p.yourBand.priceGBP} · ${p.yourBand.stock} in stock`
            : `Made to measure · £${p.madeToMeasure.priceGBP}${p.madeToMeasure.weeks ? ` · about ${p.madeToMeasure.weeks} weeks` : ""}`;
          const size = p.yourBand && p.yourBand.stock > 0 ? p.yourBand.band : "MTM";
          const back = studioBack(location, backLook(this.page.modules, this.page.presets));
          return el("li", { class: "piece" },
            faceDots(full.faces),
            el("div", { class: "piece-text" },
              el("h4", { text: p.name }),
              el("p", { class: "piece-kind", text: `${MODULES[p.kind].label}${optionsText(p.kind, p.options) ? ` · ${optionsText(p.kind, p.options)}` : ""}` }),
              el("p", { class: "piece-faces", text: `${p.faces.side1} / ${p.faces.side2}` }),
              el("p", { class: "piece-offer", text: offer })),
            el("div", { class: "piece-actions" },
              el("button", { type: "button", class: "btn small ghost", dataset: { addPiece: p.pieceId, designer: d.id, name: p.name, fk: `add-${p.pieceId}` }, text: "Try it on" }),
              outLink(partnerLink(d.url, { band: size, kind: p.kind, back }), `See at ${short}`, { class: "small-link" }),
              outLink(partnerLink(d.url, { band: size, kind: p.kind, back, bag: { piece: p.pieceId } }), `Add to ${short} bag`, { class: "small-link" })));
        };
        // the first few in view; the rest one tap away, so a phone screen is not all buttons
        const first = pieces.slice(0, COLLECTIVE_FIRST);
        const rest = pieces.slice(COLLECTIVE_FIRST);
        const more = rest.length ? el("details", { class: "more piece-more", open: this.collectiveOpen.has(d.id), dataset: { designer: d.id } },
          el("summary", { class: "more__sum" }, el("span", { class: "more__line", text: `More from ${short} (${rest.length})` }), el("span", { class: "more__hint", "aria-hidden": "true" })),
          el("ul", { class: "piece-list" }, rest.map(card))) : null;
        body = el("div", {},
          pieces.length ? el("ul", { class: "piece-list" }, first.map(card)) : el("p", { text: `Nothing of this kind from ${brandless(d.name)} in your fit right now.` }),
          more,
          hidden > 0 ? el("p", { class: "hint", text: `${hidden} other piece${hidden > 1 ? "s are" : " is"} not in stock in your band; every piece can also be made to measure at ${brandless(d.name)}.` }) : null);
      }
      return el("section", { class: "designer", "aria-label": brandless(d.name) }, head, body);
    }));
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
    $("#body-source").textContent = p.bodySource === "your scan" ? "Fitted to your scan." : st.measurementSource === "starter" ? "Sample figure." : "Fitted to your measurements.";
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
    for (const b of [$("#dl-svg"), $("#print-tiles")]) b.disabled = !has;
    $("#pattern-empty").hidden = has;
    $("#pattern-empty").textContent = st.outfit.empty
      ? "No pieces yet, so there is no pattern. Describe a look or try a sample brief."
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
            el("p", { class: "face-side", text: x.side === "side1" ? "Side\u00a01" : "Side\u00a02" }),
            el("p", { class: "face-name", text: shownColour(x.name) }),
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
      el("h3", { text: "The leftovers" }),
      el("p", {}, `Largest offcut about ${f.leftovers.largestRectCm[0]} × ${f.leftovers.largestRectCm[1]} cm. `, f.leftovers.charityIdea),
    ] : null);
    const shop = $("#shop-link");
    if (SITE.fabricShopUrl) {
      this.rebuild(shop, JSON.stringify([fab && fab.faces && fab.faces.map((x) => [x.name, x.metres]), f.widthCm, f.problem]), () => [
        `Short of cloth? ${SITE.fabricShopName} sells deadstock ends, including the capsule's wool crepe. `,
        fab && !fab.none && fab.ok !== false ? `Look for ${clothList(fab.faces)}, ${f.widthCm} cm wide.` : "",
        outLink(SITE.fabricShopUrl, `Find cloth at ${SITE.fabricShopName} ↗`, { class: "btn ghost small shop-btn" }),
      ]);
    }
    $("#fabric-notes").replaceChildren(...(fab && !fab.none ? [...fab.notes, ...(l ? l.est.notes : [])] : []).map((n) => el("li", { text: n })));
  }
}

/**
 * The cloths to look for, each by its colour: "0.8 m of Pearl (side 1) and 0.8 m of Ink (side 2)",
 * so two different cloths are never added together.
 */
function clothList(faces) {
  const side1 = faces.filter((x) => x.side === "side1");
  const side2 = faces.filter((x) => x.side === "side2");
  const m = (x) => `${x.metres.toFixed(1)} m`;
  const items = [...side1.map((x) => `${m(x)} of ${shownColour(x.name)} (side 1)`), ...side2.map((x) => `${m(x)} of ${shownColour(x.name)} (side 2)`)];
  return items.length > 1 ? `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}` : items[0];
}

/** A piece's name for a list, with who makes it, so two pieces of one kind can be told apart. */
function keptName(m) {
  const by = m.madeBy && typeof m.madeBy === "object" ? `${m.madeBy.pieceName || m.name} by ${brandless(m.madeBy.designerName)}` : `${m.name.toLowerCase()} (studio pattern)`;
  return by;
}

/** A fit message without its "Piece name:" prefix, as a sentence. */
function sentence(msg) { return cap(String(msg).replace(/^[^:]+:\s*/, "")); }

function cap(s) { return String(s).charAt(0).toUpperCase() + String(s).slice(1); }
/** "a, b and c". */
function listAnd(xs) { return xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] || ""; }
