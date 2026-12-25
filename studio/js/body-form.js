// body-form.js: size and shape without a tape. A small form in "Fit to me": the dress size, the body shape
// and, if they like, a word on each part. Every choice goes straight to the mannequin (page.describeBody);
// what the visitor told the agent shows here too. Choices replace, words to the agent add.
import { SHAPES, SHAPE_IDS, SIZE_SYSTEMS, TRAITS, UK_RANGE } from "./body-types.js";

const PAIRS = [
  ["bust", "Bust", "small-bust", "full-bust"], ["waist", "Waist", "small-waist", "full-waist"], ["tummy", "Tummy", "flat-tummy", "round-tummy"],
  ["hips", "Hips", "narrow-hips", "full-hips"], ["bottom", "Bottom", "small-bottom", "full-bottom"], ["legs", "Legs", "slim-legs", "full-thighs"],
  ["arms", "Arms", "slim-arms", "full-arms"], ["shoulders", "Shoulders", "narrow-shoulders", "broad-shoulders"], ["height", "Height", "petite", "tall"],
];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const option = (value, text) => el("option", { value, textContent: text });
/** "full bust" in the bust row is just "full". */
const short = (id, part) => { const w = TRAITS[id].label.split(" "); return (w.length > 1 ? w[0] : id).replace(/^./, (c) => c.toUpperCase()) || part; };

/** "UK 12 · EU 40 · US 8", or "Italian 44 (UK 12)". */
const sizeName = (uk, id) => { const x = SIZE_SYSTEMS.find((y) => y.id === id); return x ? `${x.label} ${uk + x.less} (UK ${uk})` : `UK ${uk} · EU ${uk + 28} · US ${uk - 4}`; };

export class BodyForm {
  constructor(root, page) {
    this.root = root; this.page = page;
    // (the same sizes, named the way the visitor's own clothes are: only the labels change)
    this.uk = el("select", { id: "b-uk", name: "uk" }, option("", "Not given"), ...Array.from({ length: (UK_RANGE[1] - UK_RANGE[0]) / 2 + 1 }, (_, i) => UK_RANGE[0] + 2 * i).map((n) => option(String(n), sizeName(n))));
    this.system = el("select", { id: "b-system" }, option("", "UK · EU · US"), ...SIZE_SYSTEMS.slice(3, 8).map((x) => option(x.id, x.label)));
    this.system.setAttribute("aria-label", "Size system");
    this.system.addEventListener("change", (e) => { e.stopPropagation(); for (const o of this.uk.options) if (o.value) o.textContent = sizeName(Number(o.value), this.system.value); });
    this.shapes = el("div", { className: "seg seg-small body-shapes" }, ...[["", "None"], ...SHAPE_IDS.map((id) => [id, SHAPES[id].label.replace(/^./, (c) => c.toUpperCase())])].map(([id, text]) => this.radio("b-shape", id, text)));
    const rows = PAIRS.map(([key, name, small, full]) => el("fieldset", { className: "body-part" }, el("legend", { textContent: name }),
      el("div", { className: "seg seg-small" }, this.radio(`b-${key}`, small, short(small)), this.radio(`b-${key}`, "", "Average"), this.radio(`b-${key}`, full, short(full)))));
    this.msg = el("p", { className: "form-msg", id: "body-msg" });
    this.msg.setAttribute("role", "status");
    this.sample = el("button", { type: "button", className: "linklike", id: "b-sample", textContent: "Back to the sample figure" });
    root.replaceChildren(
      el("div", { className: "body-main" },
        el("div", { className: "body-size" }, el("label", { htmlFor: "b-uk", textContent: "Dress size" }), el("div", { className: "body-size-row" }, this.uk, this.system)),
        el("fieldset", { className: "body-shape" }, el("legend", { textContent: "Body shape" }), this.shapes)),
      el("details", { className: "body-more" }, el("summary", { textContent: "Small bust, full hips, petite…" }), el("div", { className: "body-parts" }, ...rows)),
      this.msg, this.sample);
    root.addEventListener("change", () => this.apply());
    root.addEventListener("submit", (e) => e.preventDefault());
    this.sample.addEventListener("click", () => { const r = this.page.sampleFigure(); this.say(r.ok ? r.note : r.reason, r.ok); });
  }
  radio(name, value, text) { return el("label", {}, el("input", { type: "radio", name, value, checked: value === "" }), el("span", { textContent: text })); }
  apply() {
    const picked = (name) => (this.root.querySelector(`input[name="${name}"]:checked`) || {}).value || "";
    const said = { uk: this.uk.value ? Number(this.uk.value) : null, shape: picked("b-shape") || null, traits: PAIRS.map(([key]) => picked(`b-${key}`)).filter(Boolean) };
    const none = said.uk == null && !said.shape && !said.traits.length;
    const r = none ? this.page.sampleFigure() : this.page.describeBody(said);
    this.say(r.ok ? r.note : r.reason, r.ok);
  }
  say(text, ok) { this.msg.textContent = text || ""; this.msg.classList.toggle("bad", !ok); this.msg.classList.toggle("ok", !!ok); }
  /** Show the figure in force: what the agent was told, a restored tab, or nothing. */
  render(st) {
    const f = st.figure || { uk: null, shape: null, traits: [] };
    const key = JSON.stringify([f.uk, f.shape, f.traits, st.measurementSource === "starter"]);
    if (key === this.shown) return;
    this.shown = key;
    this.uk.value = f.uk != null && f.uk % 2 === 0 ? String(f.uk) : "";
    const set = (name, value) => { const box = [...this.root.querySelectorAll(`input[name="${name}"]`)].find((x) => x.value === value); if (box) box.checked = true; };
    set("b-shape", f.shape || "");
    for (const [name, , small, full] of PAIRS) set(`b-${name}`, f.traits.find((id) => id === small || id === full) || "");
    this.sample.hidden = st.measurementSource === "starter";
    if (st.measurementSource === "starter" && !st.figure && !this.msg.textContent.startsWith("Back")) this.say("", true);
  }
}
