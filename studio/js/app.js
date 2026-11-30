// Bias & Block page logic. One page object (App.page) owns all state. The page's own
// forms and the assistant (site-actions.js) call the same methods, so both follow one
// set of rules. Operations refuse bad input by returning {ok:false, reason, field}
// without changing anything; they never move focus or reset forms.
import {
  LIMITS, validateMeasurements, validateStyle, normalizeStyle,
  draftSkirt, patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG,
} from "./drafting.js";
import {
  SITE, STARTER_MEASUREMENTS, FABRIC_COLOURS, FABRIC_PRINTS, FABRIC_WIDTHS, MOTIONS,
} from "./config.js";

const MEASUREMENT_KEYS = ["waist", "hip", "hipDepth", "skirtLength", "bust", "height"];
const OPTIONAL_MEASUREMENTS = new Set(["bust", "height"]);
const BODY_LIMITS = { bust: [60, 170], height: [120, 210] };
const SILHOUETTES = ["straight", "a-line", "flared"];
const DEFAULT_FABRIC_WIDTH = 150;
const ESTIMATE_KEYS = ["waist", "hip", "hipDepth", "skirtLength", "silhouette", "lengthCm", "fabricWidthCm"];
const TOILE_ADVICE = "Always make a toile (test version) before cutting good fabric.";
const MEASUREMENT_LABELS = {
  waist: "Waist", hip: "Hip", hipDepth: "Waist to hip", skirtLength: "Waist to knee",
  bust: "Bust", height: "Height",
};

const $ = (sel, root = document) => root.querySelector(sel);
const round1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => `${round1(n)} cm`;

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function reduceMotion() {
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The studio: measurements -> style -> draft -> preview, pattern and fabric. */
export class StudioPage {
  constructor() {
    this.version = 0;
    this.measurements = { ...STARTER_MEASUREMENTS };
    this.measurementSource = "starter";
    this.style = normalizeStyle({});
    this.style.lengthCm = null; // null: follow the waist-to-knee measurement
    this.fabric = { widthCm: DEFAULT_FABRIC_WIDTH, directional: false, colour: FABRIC_COLOURS[0].id, print: "" };
    this.preview = { motion: reduceMotion() ? "still" : "sway", autoRotate: false };
    this.scan = { status: "none", confidence: null, notes: [], warnings: [], measured: null };
    this.scanMesh = null;
    this.useScanBody = false;
    this.draft = null;
    this.fabricEstimate = null;
    this.previewController = null;
    this.listeners = new Set();
    this.redraft();
  }

  // ---------- reading ----------

  /** Plain-JSON copy of everything the page shows. */
  getState() {
    const d = this.draft;
    return clone({
      version: this.version,
      measurements: this.measurements,
      measurementSource: this.measurementSource,
      style: { ...this.style, lengthCm: this.effectiveLength() },
      styleFollowsKneeLength: this.style.lengthCm == null,
      pattern: d ? {
        summary: d.summary,
        pieces: d.pieces.map((p) => ({ id: p.id, name: p.name, cut: p.cut })),
        notes: d.notes,
        warnings: d.warnings,
      } : null,
      fabric: {
        widthCm: this.fabric.widthCm,
        directional: this.fabric.directional,
        colour: this.fabric.colour,
        print: this.fabric.print || "plain",
        estimate: this.fabricEstimate && this.fabricEstimate.ok ? {
          recommendedMetres: this.fabricEstimate.recommendedMetres,
          lengthCm: Math.round(this.fabricEstimate.lengthCm),
          notes: this.fabricEstimate.notes,
        } : (this.fabricEstimate ? { refused: this.fabricEstimate.reason } : null),
      },
      scan: {
        status: this.scan.status,
        confidence: this.scan.confidence,
        notes: this.scan.notes,
        measured: this.scan.measured,
        previewUsesScan: this.useScanBody && !!this.scanMesh,
      },
      preview: { ...this.preview, bodySource: this.useScanBody && this.scanMesh ? "your scan" : "mannequin from measurements" },
      options: {
        silhouettes: SILHOUETTES,
        fabricColours: FABRIC_COLOURS.map((c) => c.id),
        fabricPrints: FABRIC_PRINTS.map((x) => x || "plain"),
        fabricWidthsCm: FABRIC_WIDTHS,
        motions: MOTIONS,
      },
      limits: LIMITS,
      pageFacts: this.pageFacts(),
    });
  }

  pageFacts() {
    return {
      units: "All figures are centimetres.",
      privacy: "The studio uploads nothing: scan files are measured in the visitor's browser. The assistant sends the chat, and the measurements and pattern figures it reads, to the AI provider the visitor chose.",
      printing: "Print at 100% (actual size) and check the 5 cm test square before taping pages together. Paper: A4 or US Letter.",
      method: "Close-fitting straight skirt block (front on fold, back in two with a centre-back zip), with A-line and flared variations made by transferring dart into hem flare.",
      advice: TOILE_ADVICE,
      fabricShop: SITE.fabricShopUrl ? { name: SITE.fabricShopName, url: SITE.fabricShopUrl } : null,
      patternShop: SITE.patternShopUrl ? { label: SITE.patternShopLabel, url: SITE.patternShopUrl } : null,
    };
  }

  effectiveLength() {
    return this.style.lengthCm == null ? this.measurements.skirtLength : this.style.lengthCm;
  }

  draftStyle(style = this.style, measurements = this.measurements) {
    return { ...style, lengthCm: style.lengthCm == null ? measurements.skirtLength : style.lengthCm };
  }

  /**
   * Draft a skirt for the measurements given and work out its fabric, on the studio's
   * default fit (ease, allowances, waistband) and plain, non-directional fabric. It reads
   * and changes nothing on the page, so it answers "what if" questions, and other sites.
   */
  estimateSkirt(input) {
    const p = input || {};
    for (const key of Object.keys(p)) {
      if (!ESTIMATE_KEYS.includes(key)) {
        return { ok: false, reason: `"${key}" is not something this estimate uses.`, field: key };
      }
    }
    const number = (key, label) => {
      const value = typeof p[key] === "string" ? Number(p[key]) : p[key];
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return { refusal: { ok: false, reason: `${label} needs a number in centimetres.`, field: key } };
      }
      return { value: round1(value) };
    };
    const measurements = {};
    for (const key of ["waist", "hip", "hipDepth", "skirtLength"]) {
      const n = number(key, MEASUREMENT_LABELS[key]);
      if (n.refusal) return n.refusal;
      measurements[key] = n.value;
    }
    const silhouette = p.silhouette == null ? "straight" : p.silhouette;
    if (!SILHOUETTES.includes(silhouette)) {
      return { ok: false, reason: `Silhouette must be one of: ${SILHOUETTES.join(", ")}.`, field: "silhouette" };
    }
    let lengthCm = measurements.skirtLength;
    if (p.lengthCm != null) {
      const n = number("lengthCm", "Finished length");
      if (n.refusal) return n.refusal;
      lengthCm = n.value;
    }
    let fabricWidthCm = DEFAULT_FABRIC_WIDTH;
    if (p.fabricWidthCm != null) {
      const n = number("fabricWidthCm", "Fabric width");
      if (n.refusal) return n.refusal;
      fabricWidthCm = n.value;
    }
    const style = { ...normalizeStyle({ silhouette }), lengthCm, hemFlareCm: null };
    const drafted = draftSkirt(measurements, style);
    if (!drafted.ok) return drafted;
    const d = drafted.draft;
    const est = estimateFabric(d, { fabricWidthCm, directional: false });
    if (!est.ok) return est;
    return clone({
      ok: true,
      measurements,
      silhouette,
      fabricWidthCm,
      finished: d.summary,
      fit: {
        waistEaseCm: d.style.waistEaseCm, hipEaseCm: d.style.hipEaseCm,
        seamAllowanceCm: d.style.seamAllowanceCm, hemAllowanceCm: d.style.hemAllowanceCm,
        waistband: d.style.waistband,
      },
      pieces: d.pieces.map((piece) => ({ name: piece.name, cut: piece.cut })),
      recommendedMetres: est.recommendedMetres,
      layoutLengthCm: Math.round(est.lengthCm),
      notes: est.notes,
      warnings: d.warnings,
      advice: TOILE_ADVICE,
    });
  }

  // ---------- operations ----------

  /** Change one or more measurements. Unlisted measurements stay as they are. */
  setMeasurements(partial, { source = "manual" } = {}) {
    const next = { ...this.measurements };
    for (const [key, raw] of Object.entries(partial || {})) {
      if (!MEASUREMENT_KEYS.includes(key)) {
        return { ok: false, reason: `"${key}" is not a measurement this studio uses.`, field: key };
      }
      if ((raw === null || raw === "") && OPTIONAL_MEASUREMENTS.has(key)) {
        next[key] = null;
        continue;
      }
      const value = typeof raw === "string" ? Number(raw) : raw;
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return { ok: false, reason: `${MEASUREMENT_LABELS[key]} needs a number in centimetres.`, field: key };
      }
      next[key] = round1(value);
    }
    for (const key of OPTIONAL_MEASUREMENTS) {
      const v = next[key];
      if (v != null && (v < BODY_LIMITS[key][0] || v > BODY_LIMITS[key][1])) {
        return { ok: false, reason: `${MEASUREMENT_LABELS[key]} should be between ${BODY_LIMITS[key][0]} and ${BODY_LIMITS[key][1]} cm.`, field: key };
      }
    }
    const check = validateMeasurements(next);
    if (!check.ok) return check;
    const drafted = draftSkirt(next, this.draftStyle(this.style, next));
    if (!drafted.ok) return drafted;
    this.measurements = next;
    this.measurementSource = source;
    if (source !== "scan") this.useScanBody = false;
    this.commit(drafted.draft);
    return { ok: true, ...this.getState() };
  }

  /** Change one or more style settings. */
  setStyle(partial) {
    const p = { ...(partial || {}) };
    const next = { ...this.style, waistband: { ...this.style.waistband } };
    if ("silhouette" in p) {
      if (!SILHOUETTES.includes(p.silhouette)) {
        return { ok: false, reason: `Silhouette must be one of: ${SILHOUETTES.join(", ")}.`, field: "silhouette" };
      }
      // A new silhouette brings its own default flare unless a flare is given too.
      if (p.silhouette !== next.silhouette && !("hemFlareCm" in p)) next.hemFlareCm = null;
      next.silhouette = p.silhouette;
    }
    for (const key of ["lengthCm", "waistEaseCm", "hipEaseCm", "hemFlareCm", "seamAllowanceCm", "hemAllowanceCm"]) {
      if (!(key in p)) continue;
      const raw = p[key];
      if ((raw === null || raw === "") && (key === "hemFlareCm" || key === "lengthCm")) {
        next[key] = null;
        continue;
      }
      const value = typeof raw === "string" ? Number(raw) : raw;
      if (typeof value !== "number" || !Number.isFinite(value)) {
        return { ok: false, reason: `${key} needs a number in centimetres.`, field: key };
      }
      next[key] = round1(value);
    }
    if ("waistband" in p) {
      if (typeof p.waistband !== "boolean") return { ok: false, reason: "waistband must be true or false.", field: "waistband" };
      next.waistband.on = p.waistband;
    }
    if ("waistbandWidthCm" in p) {
      const v = Number(p.waistbandWidthCm);
      if (!Number.isFinite(v)) return { ok: false, reason: "Waistband width needs a number in centimetres.", field: "waistbandWidthCm" };
      next.waistband.widthCm = round1(v);
    }
    const full = this.draftStyle(next);
    const check = validateStyle(full);
    if (!check.ok) return check;
    const drafted = draftSkirt(this.measurements, full);
    if (!drafted.ok) return drafted;
    this.style = next;
    this.commit(drafted.draft);
    return { ok: true, ...this.getState() };
  }

  resetStyle() {
    const silhouette = this.style.silhouette;
    const fresh = normalizeStyle({ silhouette });
    fresh.lengthCm = null;
    fresh.hemFlareCm = null;
    const drafted = draftSkirt(this.measurements, this.draftStyle(fresh));
    if (!drafted.ok) return drafted;
    this.style = fresh;
    this.commit(drafted.draft);
    return { ok: true, ...this.getState() };
  }

  /** Fabric width, one-way print, and the colour/print shown in the 3D preview. */
  setFabric(partial) {
    const p = partial || {};
    const next = { ...this.fabric };
    if ("widthCm" in p) {
      const v = Number(p.widthCm);
      if (!Number.isFinite(v)) return { ok: false, reason: "Fabric width needs a number in centimetres.", field: "widthCm" };
      next.widthCm = round1(v);
    }
    if ("directional" in p) {
      if (typeof p.directional !== "boolean") return { ok: false, reason: "directional must be true or false.", field: "directional" };
      next.directional = p.directional;
    }
    if ("colour" in p) {
      if (!FABRIC_COLOURS.some((c) => c.id === p.colour)) {
        return { ok: false, reason: `Colour must be one of: ${FABRIC_COLOURS.map((c) => c.id).join(", ")}.`, field: "colour" };
      }
      next.colour = p.colour;
    }
    if ("print" in p) {
      const print = p.print === "plain" ? "" : p.print;
      if (!FABRIC_PRINTS.includes(print)) return { ok: false, reason: `Print must be one of: ${FABRIC_PRINTS.map((x) => x || "plain").join(", ")}.`, field: "print" };
      next.print = print;
    }
    let estimate = this.fabricEstimate;
    if (this.draft && (next.widthCm !== this.fabric.widthCm || next.directional !== this.fabric.directional || !estimate)) {
      estimate = estimateFabric(this.draft, { fabricWidthCm: next.widthCm, directional: next.directional });
      if (!estimate.ok) return estimate;
    }
    this.fabric = next;
    this.fabricEstimate = estimate;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  /** Preview movement and slow turning. */
  setPreview(partial) {
    const p = partial || {};
    const next = { ...this.preview };
    if ("motion" in p) {
      if (!MOTIONS.includes(p.motion)) return { ok: false, reason: "Movement must be still, sway or walk.", field: "motion" };
      next.motion = p.motion;
    }
    if ("autoRotate" in p) {
      if (typeof p.autoRotate !== "boolean") return { ok: false, reason: "autoRotate must be true or false.", field: "autoRotate" };
      next.autoRotate = p.autoRotate;
    }
    this.preview = next;
    this.version += 1;
    this.emit();
    return { ok: true, ...this.getState() };
  }

  /** Keep a measured scan (from measure-scan.js) so the visitor can review and use it. */
  holdScanResult(result) {
    if (!result || !result.ok) {
      this.scan = { status: "failed", confidence: null, notes: [result ? result.reason : "The scan could not be read."], warnings: [], measured: null };
      this.scanMesh = null;
    } else {
      this.scan = {
        status: "measured",
        confidence: result.confidence,
        notes: [...(result.notes || [])],
        warnings: [...(result.warnings || [])],
        measured: { ...result.measurements },
        waistY: result.measurements.waistHeight,
        hipY: result.measurements.hipHeight,
      };
      this.scanMesh = result.mesh || null;
    }
    this.version += 1;
    this.emit();
    return { ok: !!(result && result.ok), ...this.getState() };
  }

  /** Copy the scan's figures into the measurements and show the scan in the preview. */
  useScanMeasurements() {
    if (this.scan.status !== "measured" || !this.scan.measured) {
      return { ok: false, reason: "There is no measured scan to use yet.", field: "scan" };
    }
    const m = this.scan.measured;
    const result = this.setMeasurements({
      waist: m.waist, hip: m.hip, hipDepth: m.hipDepth, skirtLength: m.skirtLength,
      bust: m.bust ?? null, height: m.height ?? null,
    }, { source: "scan" });
    if (result.ok) {
      this.useScanBody = !!this.scanMesh;
      this.emit();
      return { ok: true, ...this.getState() };
    }
    return result;
  }

  // ---------- internals ----------

  commit(draft) {
    this.draft = draft;
    const est = estimateFabric(draft, { fabricWidthCm: this.fabric.widthCm, directional: this.fabric.directional });
    this.fabricEstimate = est;
    this.version += 1;
    this.emit();
  }

  redraft() {
    const drafted = draftSkirt(this.measurements, this.draftStyle());
    if (drafted.ok) this.commit(drafted.draft);
  }

  onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit() { for (const fn of this.listeners) { try { fn(this); } catch (e) { console.error(e); } } }

  // Used by the page's buttons only (files and printing are not agent actions).
  patternSVG() { return this.draft ? patternToSVG(this.draft, { showSeamAllowance: true }) : ""; }
  printTiles(paper) { return this.draft ? patternToPrintTiles(this.draft, { paper }) : { pages: [] }; }
  layoutSVG() { return this.draft && this.fabricEstimate && this.fabricEstimate.ok ? layoutToSVG(this.draft, this.fabricEstimate) : ""; }
}

// ======================================================================
// Page wiring: renders state into the DOM and turns forms into operations.
// ======================================================================

class PageView {
  constructor(page) {
    this.page = page;
    this.previewLoading = null;
    this.scanModule = null;
    this.marked = new Map(); // form -> the input its last refusal marked
  }

  init() {
    this.buildSwatches();
    this.bindTabs();
    this.bindMeasure();
    this.bindScan();
    this.bindStyle();
    this.bindPreview();
    this.bindPattern();
    this.bindFabric();
    this.renderStaticLinks();
    this.page.onChange(() => this.render());
    this.render();
    this.lazyPreview();
  }

  // ----- helpers -----
  setMsg(el, text, kind = "") {
    el.textContent = text || "";
    el.className = `form-msg${kind ? " " + kind : ""}`;
  }

  markField(form, field, reason) {
    for (const input of form.querySelectorAll("[aria-invalid]")) {
      input.removeAttribute("aria-invalid");
      input.setCustomValidity("");
    }
    this.marked.delete(form);
    if (!field) return null;
    const input = form.querySelector(`[name="${CSS.escape(field)}"]`);
    if (input) {
      input.setAttribute("aria-invalid", "true");
      input.setCustomValidity(reason || "");
      this.marked.set(form, input);
    }
    return input;
  }

  /**
   * Clear a form's last refusal once the state changes, so an old error never sits next
   * to a new result, such as a change the assistant made. Moves no focus.
   */
  clearRefusal(form, msg) {
    if (String(msg.className).includes("bad")) this.setMsg(msg, "");
    const input = this.marked.get(form);
    if (input) {
      input.removeAttribute("aria-invalid");
      input.setCustomValidity("");
      this.marked.delete(form);
    }
  }

  setValue(input, value) {
    if (!input || document.activeElement === input) return; // never overwrite what the visitor is typing
    const v = value == null ? "" : String(value);
    if (input.value !== v) input.value = v;
  }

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
      for (const key of MEASUREMENT_KEYS) data[key] = form.elements[key].value.trim();
      const result = this.page.setMeasurements(data, { source: "manual" });
      const msg = $("#measure-msg");
      if (!result.ok) {
        const input = this.markField(form, result.field, result.reason);
        this.setMsg(msg, result.reason, "bad");
        if (input) input.focus();
        return;
      }
      this.markField(form, null);
      this.setMsg(msg, "Pattern drafted. Scroll down to see it.", "ok");
    });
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
    // Tips come from the measuring module, loaded on demand.
    const tipsEl = $("#scan-tips");
    $("#tab-scan").addEventListener("click", async () => {
      if (tipsEl.childElementCount) return;
      try {
        const mod = await this.loadScanModule();
        for (const tip of mod.SCAN_TIPS) {
          const li = document.createElement("li"); li.textContent = tip; tipsEl.append(li);
        }
      } catch (err) { console.error(err); }
    });
    fileInput.addEventListener("change", () => {
      const f = fileInput.files[0];
      $(".drop-title", drop).textContent = f ? f.name : "Choose your scan file";
    });
    for (const type of ["dragenter", "dragover"]) drop.addEventListener(type, (e) => { e.preventDefault(); drop.classList.add("over"); });
    for (const type of ["dragleave", "drop"]) drop.addEventListener(type, () => drop.classList.remove("over"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      if (e.dataTransfer.files.length) {
        fileInput.files = e.dataTransfer.files;
        fileInput.dispatchEvent(new Event("change"));
      }
    });

    const run = async (fileLike) => {
      const heightRaw = $("#scan-height").value.trim();
      const heightCm = heightRaw ? Number(heightRaw) : undefined;
      if (heightRaw && (!Number.isFinite(heightCm) || heightCm < 120 || heightCm > 210)) {
        this.setMsg(msg, "Height should be between 120 and 210 cm.", "bad");
        $("#scan-height").focus();
        return;
      }
      this.setMsg(msg, "Measuring your scan… this stays on your device.");
      form.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      try {
        const mod = await this.loadScanModule();
        const result = await mod.measureScanFile(fileLike, { heightCm });
        this.page.holdScanResult(result);
        if (result.ok) {
          this.setMsg(msg, "Done. Check the figures below.", "ok");
          $("#scan-result").hidden = false;
          $("#scan-result h3").scrollIntoView({ block: "nearest" });
        } else {
          this.setMsg(msg, result.reason, "bad");
          $("#scan-result").hidden = true;
        }
      } catch (err) {
        console.error(err);
        this.setMsg(msg, "Something went wrong reading that file. Try exporting it again as GLB or OBJ.", "bad");
      } finally {
        form.querySelectorAll("button").forEach((b) => { b.disabled = false; });
      }
    };

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = fileInput.files[0];
      if (!f) { this.setMsg(msg, "Choose a scan file first, or try the sample scan.", "bad"); fileInput.focus(); return; }
      run(f);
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
      if (!result.ok) { this.setMsg(msg, result.reason, "bad"); return; }
      this.setMsg(msg, "Measurements copied in. The preview now shows your scan.", "ok");
      $("#preview").scrollIntoView({ block: "start" });
    });
    $("#scan-to-manual").addEventListener("click", () => { this.selectTab("#tab-manual"); $("#m-waist").focus(); });
  }

  // ----- style -----
  bindStyle() {
    const form = $("#style-form");
    const msg = $("#style-msg");
    const submit = () => {
      const f = form.elements;
      const result = this.page.setStyle({
        silhouette: form.querySelector('input[name="silhouette"]:checked')?.value,
        lengthCm: f.lengthCm.value.trim(),
        hemFlareCm: f.hemFlareCm.value.trim(),
        hipEaseCm: f.hipEaseCm.value.trim(),
        waistEaseCm: f.waistEaseCm.value.trim(),
        seamAllowanceCm: f.seamAllowanceCm.value.trim(),
        hemAllowanceCm: f.hemAllowanceCm.value.trim(),
        waistband: f.waistband.checked,
        waistbandWidthCm: f.waistbandWidthCm.value.trim(),
      });
      if (!result.ok) {
        const input = this.markField(form, result.field, result.reason);
        this.setMsg(msg, result.reason, "bad");
        return input;
      }
      this.markField(form, null);
      this.setMsg(msg, "Pattern updated.", "ok");
      return null;
    };
    form.addEventListener("submit", (e) => { e.preventDefault(); const bad = submit(); if (bad) bad.focus(); });
    // Silhouette and waistband apply at once.
    form.addEventListener("change", (e) => {
      if (e.target.name === "silhouette") {
        // Changing shape resets the flare to that shape's default.
        form.elements.hemFlareCm.value = "";
        submit();
      } else if (e.target.name === "waistband") submit();
    });
    $("#style-reset").addEventListener("click", () => {
      const r = this.page.resetStyle();
      this.markField(form, null);
      this.setMsg(msg, r.ok ? "Back to the default fit for this shape." : r.reason, r.ok ? "ok" : "bad");
    });
  }

  // ----- preview -----
  buildSwatches() {
    const box = $("#swatches");
    for (const c of FABRIC_COLOURS) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "swatch"; b.style.background = c.hex;
      b.dataset.colour = c.id; b.title = c.name; b.setAttribute("aria-label", c.name);
      b.addEventListener("click", () => this.page.setFabric({ colour: c.id }));
      box.append(b);
    }
  }

  bindPreview() {
    $("#preview-form").addEventListener("change", (e) => {
      if (e.target.name === "motion") this.page.setPreview({ motion: e.target.value });
      if (e.target.id === "p-rotate") this.page.setPreview({ autoRotate: e.target.checked });
      if (e.target.id === "p-print") this.page.setFabric({ print: e.target.value || "plain" });
    });
    $("#preview-form").addEventListener("submit", (e) => e.preventDefault());
  }

  lazyPreview() {
    const stage = $("#stage");
    const start = () => {
      if (this.previewLoading) return;
      this.previewLoading = import("./preview3d.js").then((mod) => {
        const ctl = mod.createPreview(stage, {});
        this.page.previewController = ctl;
        this.lastPreviewKey = null;
        this.renderPreview();
      }).catch((err) => {
        console.error(err);
        stage.innerHTML = "";
        const p = document.createElement("p"); p.className = "stage-msg";
        p.textContent = "The 3D preview could not start on this device. The pattern and fabric tools still work.";
        stage.append(p);
      });
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
      }, { rootMargin: "300px" });
      io.observe(stage);
    } else start();
  }

  renderPreview() {
    const ctl = this.page.previewController;
    const page = this.page;
    if (!ctl || !page.draft) return;
    const m = page.measurements;
    const bodyKey = page.useScanBody && page.scanMesh ? `scan:${page.scan.waistY}` :
      `m:${m.height}:${m.bust}:${m.waist}:${m.hip}:${m.hipDepth}`;
    if (bodyKey !== this.lastBodyKey) {
      if (page.useScanBody && page.scanMesh) {
        ctl.setBodyFromMesh(page.scanMesh, { waistY: page.scan.waistY, hipY: page.scan.hipY });
      } else {
        ctl.setBodyFromMeasurements({
          heightCm: m.height || STARTER_MEASUREMENTS.height,
          bust: m.bust || Math.max(m.waist + 18, m.hip - 6),
          waist: m.waist, hip: m.hip, hipDepth: m.hipDepth,
        });
      }
      this.lastBodyKey = bodyKey;
      this.lastGarmentKey = null; // refit the skirt to the new body
    }
    const g = page.draft.garmentShape;
    const gKey = JSON.stringify(g);
    if (gKey !== this.lastGarmentKey) { ctl.setGarment(g); this.lastGarmentKey = gKey; }
    const colour = FABRIC_COLOURS.find((c) => c.id === page.fabric.colour) || FABRIC_COLOURS[0];
    const fKey = `${colour.hex}:${page.fabric.print}`;
    if (fKey !== this.lastFabricKey) {
      // Prints use the brand colours that go with this ground: [ground, motif, accent, dark, leaf].
      // Gingham checks the colour against a cream ground (the motif colour on light grounds).
      const motifs = [...(colour.motifs || [])];
      if (page.fabric.print === "gingham" && !colour.light) motifs[0] = "#F3E9D4";
      ctl.setFabric({ color: colour.hex, sheen: 0.3, pattern: page.fabric.print || null, colors: [colour.hex, ...motifs] });
      this.lastFabricKey = fKey;
    }
    ctl.setMotion(page.preview.motion);
    ctl.setAutoRotate(page.preview.autoRotate);
  }

  // ----- pattern -----
  bindPattern() {
    $("#dl-svg").addEventListener("click", () => {
      const svg = this.page.patternSVG();
      if (!svg) return;
      const s = this.page.style;
      this.download(svg, `skirt-${s.silhouette}-${Math.round(this.page.measurements.waist)}w-${Math.round(this.page.measurements.hip)}h.svg`, "image/svg+xml");
    });
    $("#print-tiles").addEventListener("click", () => this.printAtHome($("#paper").value));
  }

  download(text, filename, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  printAtHome(paper) {
    const tiles = this.page.printTiles(paper);
    if (!tiles.pages || !tiles.pages.length) return;
    let sheet = $(".print-sheet");
    if (!sheet) { sheet = document.createElement("div"); sheet.className = "print-sheet"; document.body.append(sheet); }
    sheet.replaceChildren();
    for (const page of tiles.pages) {
      const div = document.createElement("div");
      div.className = "page";
      div.innerHTML = page.svg; // generated by drafting.js from numbers and escaped labels
      sheet.append(div);
    }
    let sizeStyle = $("#print-page-size");
    if (!sizeStyle) { sizeStyle = document.createElement("style"); sizeStyle.id = "print-page-size"; document.head.append(sizeStyle); }
    sizeStyle.textContent = `@page { size: ${paper === "Letter" ? "letter" : "A4"} portrait; margin: 0; }`;
    document.body.classList.add("printing");
    const done = () => { document.body.classList.remove("printing"); window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    window.print();
    setTimeout(done, 1000);
  }

  // ----- fabric -----
  bindFabric() {
    $("#fabric-form").addEventListener("change", () => {
      this.page.setFabric({ widthCm: Number($("#f-width").value), directional: $("#f-directional").checked });
    });
    $("#fabric-form").addEventListener("submit", (e) => e.preventDefault());
  }

  renderStaticLinks() {
    const etsy = $("#etsy-line");
    if (SITE.patternShopUrl) {
      const a = document.createElement("a"); a.href = SITE.patternShopUrl; a.textContent = SITE.patternShopLabel; a.rel = "noopener";
      etsy.append("Prefer a ready-printed pattern? ", a);
    }
    const shop = $("#shop-link");
    if (SITE.fabricShopUrl) {
      const a = document.createElement("a"); a.href = SITE.fabricShopUrl; a.textContent = SITE.fabricShopName; a.rel = "noopener";
      shop.append("Need fabric? Browse ", a, ", or ask the assistant to check its stock.");
    }
  }

  // ----- render everything from state -----
  render() {
    const page = this.page;
    const m = page.measurements;
    const mf = $("#measure-form");
    this.clearRefusal(mf, $("#measure-msg"));
    this.clearRefusal($("#style-form"), $("#style-msg"));
    for (const key of MEASUREMENT_KEYS) this.setValue(mf.elements[key], m[key]);

    const sf = $("#style-form");
    const s = page.style;
    for (const r of sf.querySelectorAll('input[name="silhouette"]')) r.checked = r.value === s.silhouette;
    this.setValue(sf.elements.lengthCm, page.effectiveLength());
    this.setValue(sf.elements.hemFlareCm, s.hemFlareCm);
    this.setValue(sf.elements.hipEaseCm, s.hipEaseCm);
    this.setValue(sf.elements.waistEaseCm, s.waistEaseCm);
    this.setValue(sf.elements.seamAllowanceCm, s.seamAllowanceCm);
    this.setValue(sf.elements.hemAllowanceCm, s.hemAllowanceCm);
    sf.elements.waistband.checked = !!s.waistband.on;
    this.setValue(sf.elements.waistbandWidthCm, s.waistband.widthCm);
    sf.elements.waistbandWidthCm.disabled = !s.waistband.on;

    // preview controls
    for (const r of document.querySelectorAll('input[name="motion"]')) r.checked = r.value === page.preview.motion;
    $("#p-rotate").checked = page.preview.autoRotate;
    $("#p-print").value = page.fabric.print;
    for (const b of document.querySelectorAll(".swatch")) b.setAttribute("aria-pressed", String(b.dataset.colour === page.fabric.colour));
    const colourName = (FABRIC_COLOURS.find((c) => c.id === page.fabric.colour) || {}).name || "";
    $("#body-source").textContent = page.useScanBody && page.scanMesh
      ? "Showing your scanned body."
      : "Showing a mannequin built from your measurements.";
    $("#stage").setAttribute("aria-label", `3D preview: ${s.silhouette} skirt, ${fmt(page.effectiveLength())} long, in ${colourName.toLowerCase()}${page.fabric.print ? " " + page.fabric.print : ""}, on ${page.useScanBody && page.scanMesh ? "your scanned body" : "a mannequin"}.`);
    this.renderPreview();

    // pattern
    const d = page.draft;
    const summary = $("#pattern-summary");
    summary.replaceChildren();
    const notes = $("#pattern-notes");
    notes.replaceChildren();
    if (d) {
      const chips = [
        ["Shape", s.silhouette], ["Finished waist", fmt(d.summary.waistFinishedCm)],
        ["Finished hip", fmt(d.summary.hipFinishedCm)], ["Hem", fmt(d.summary.hemCircumferenceCm)],
        ["Length", fmt(d.summary.lengthCm)],
      ];
      for (const [k, v] of chips) {
        const c = document.createElement("span"); c.className = "chip";
        const b = document.createElement("b"); b.textContent = v;
        c.append(`${k}: `, b); summary.append(c);
      }
      $("#pattern-view").innerHTML = page.patternSVG(); // our own generated SVG
      for (const n of d.notes || []) { const li = document.createElement("li"); li.textContent = n; notes.append(li); }
      for (const w of d.warnings || []) { const li = document.createElement("li"); li.className = "warn"; li.textContent = w; notes.append(li); }
    }

    // fabric
    $("#f-width").value = String(page.fabric.widthCm);
    if (!$("#f-width").value) {
      const opt = document.createElement("option"); opt.value = String(page.fabric.widthCm); opt.textContent = `${page.fabric.widthCm} cm`;
      $("#f-width").append(opt); $("#f-width").value = String(page.fabric.widthCm);
    }
    $("#f-directional").checked = page.fabric.directional;
    const fr = $("#fabric-result");
    const fn = $("#fabric-notes");
    fr.replaceChildren(); fn.replaceChildren();
    const est = page.fabricEstimate;
    if (est && est.ok) {
      const big = document.createElement("span"); big.className = "big"; big.textContent = `${est.recommendedMetres.toFixed(1)} m`;
      fr.append(big, `of ${page.fabric.widthCm} cm wide fabric${page.fabric.directional ? ", laid one way" : ""}.`);
      $("#layout-view").innerHTML = page.layoutSVG();
      for (const n of est.notes || []) { const li = document.createElement("li"); li.textContent = n; fn.append(li); }
    } else if (est) {
      fr.textContent = est.reason; $("#layout-view").replaceChildren();
    }

    // scan result
    const sc = page.scan;
    if (sc.status === "measured") {
      const conf = $("#scan-confidence");
      const label = { good: "Looks good.", check: "Mostly fine, but check the notes.", poor: "Some figures may be off. Check the notes." }[sc.confidence] || "";
      conf.textContent = label; conf.className = `confidence ${sc.confidence}`;
      const figs = $("#scan-figures"); figs.replaceChildren();
      for (const key of ["height", "bust", "waist", "hip", "hipDepth", "skirtLength"]) {
        if (sc.measured[key] == null) continue;
        const div = document.createElement("div");
        const dt = document.createElement("dt"); dt.textContent = MEASUREMENT_LABELS[key];
        const dd = document.createElement("dd"); dd.textContent = fmt(sc.measured[key]);
        div.append(dt, dd); figs.append(div);
      }
      const sn = $("#scan-notes"); sn.replaceChildren();
      for (const n of [...sc.notes, ...sc.warnings]) { const li = document.createElement("li"); li.textContent = n; sn.append(li); }
    }
  }
}

/** Static access to the single page object, as site-actions.js and site.js expect. */
export class App {
  static page = new StudioPage();
  static view = null;
}

if (typeof document !== "undefined" && document.querySelector && document.querySelector("#measure-form")) {
  App.view = new PageView(App.page);
  App.view.init();
}
