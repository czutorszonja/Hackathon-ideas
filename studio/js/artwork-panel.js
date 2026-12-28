// "Embroidery and prints" in Sewing patterns: the design's motifs on its flat pattern pieces, what it would take to
// have them stitched or printed, and the two files to send (artwork.js). It is drawn when it comes into view, because
// a decorated look takes a second to draw flat, and again when the pieces, their decoration or their fabric change.
import { artworkPlan, waysOf, drawPiece, cutOf, factsOf, addAreas, stitchFile, printFile } from "./artwork.js";
import { SURFACE_WORKS } from "./decoration.js";
import { SITE } from "./config.js";

const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k === "text") n.textContent = v; else n.setAttribute(k, v); n.append(...kids.filter((k) => k != null)); return n; };
const say = (n) => n.toLocaleString("en-GB"), many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;
const andList = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] || "");

/** What a visitor reads about having it stitched: "About 602,000 stitches by machine, in gold thread." */
export function stitchWords({ cost, threads }) {
  const work = [cost.stitches && `${say(cost.stitches)} stitches by machine`, cost.sequins && `${say(cost.sequins)} sequins`, cost.beads && `${say(cost.beads)} beads`].filter(Boolean);
  return `About ${andList(work)}, in ${andList(threads.map((t) => t.name))}${cost.stitches ? " thread" : ""}${cost.hours ? `. Sequins and beads are sewn on by hand: about ${many(cost.hours, "hour")}` : ""}.`;
}
/** ... and printed. */
export const printWords = ({ layout }) => `${layout.metres.toFixed(1)} m of fabric, ${layout.width.toFixed(0)} cm wide, printed with every piece in its place, ready to cut out.`;

export class ArtworkPanel {
  /** :param save: (blobParts, filename, type) gives the visitor a file; :param message: (text, kind) says how it went */
  constructor(root, { page, save, message }) {
    Object.assign(this, { root, page, save, message, key: null, stale: false, seen: false, busy: false, index: null, stem: "szugar" });
    this.view = root.querySelector("#artwork-view"); this.ways = root.querySelector("#artwork-ways"); this.note = root.querySelector("#artwork-note"); this.lead = root.querySelector("#artwork-lead");
    if (typeof IntersectionObserver === "function") { this.watch = new IntersectionObserver((es) => { this.seen = es.some((e) => e.isIntersecting); if (this.seen && this.stale) this.draw(); }, { rootMargin: "300px" }); this.watch.observe(root); } else this.seen = true;
  }
  /** The pieces to show: every piece the visitor makes, or the one the pattern list is on. */
  drafts() { const make = (this.page.derived && this.page.derived.makeIdx) || []; return { all: this.page.previewDrafts(), only: this.index == null ? make : [this.index] }; }
  update(index, key, stem) {
    this.index = index; this.stem = stem;
    const { all, only } = this.drafts(), mine = all.filter((d) => only.includes(d.index)), decor = mine.map((d) => (d.decor || []).filter((x) => SURFACE_WORKS.includes(x.work))), any = decor.some((d) => d.length);
    this.root.hidden = !any; if (!any) { this.key = null; this.stale = false; return; }
    const k = JSON.stringify([key, index, decor, mine.map((d) => d.faces.side1.colors)]); if (k === this.key) return;
    this.key = k; this.stale = true; if (this.seen) this.draw();
  }
  async draw() {
    this.stale = false; const run = this.run = (this.run || 0) + 1, { all, only } = this.drafts(), plan = artworkPlan(all, only), ready = all.filter((d) => only.includes(d.index)).some((d) => (d.decor || []).some((x) => x.ready));
    const already = ready ? "The pattern that is already on your fabric needs nothing done to it." : "";
    if (!plan.length) { this.lead.textContent = ready ? "Your fabric comes with its pattern already on it, so there is nothing to stitch or print. Buy it, and cut every piece the same way up." : "This decoration is sewn along the edges, so there is no artwork to stitch or print."; this.view.replaceChildren(); this.ways.replaceChildren(); this.view.hidden = this.note.hidden = true; this.message("", ""); return; }
    this.view.hidden = this.note.hidden = false; this.lead.textContent = "The motifs at real size on your flat pattern pieces, for someone to stitch or to print.";
    this.view.setAttribute("aria-busy", "true");
    const { flatwork } = await import("./needlework.js"); this.flatwork = flatwork; let cm2 = {}; const shots = [], tall = Math.max(...plan.map((p) => p.panel.box[3] - p.panel.box[1])), q = Math.min(8, Math.max(4.5, (innerWidth < 900 ? 300 : 420) / tall * Math.min(2, devicePixelRatio || 1)));
    for (const part of plan) {
      await new Promise((r) => setTimeout(r)); if (run !== this.run) return; // a newer look came in
      const { canvas, cm2: a } = drawPiece(part, flatwork, q); cm2 = addAreas(cm2, a);
      const { box } = part.panel, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = canvas.width; c.height = canvas.height; g.beginPath(); cutOf(part).forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"]((x - box[0]) * q, (y - box[1]) * q)); g.closePath(); g.save(); g.clip(); g.drawImage(canvas, 0, 0); g.restore(); g.strokeStyle = "rgba(20,18,16,.45)"; g.lineWidth = 1; g.stroke(); canvas.width = 0;
      c.setAttribute("aria-hidden", "true"); c.style.setProperty("--h", ((box[3] - box[1]) / tall).toFixed(3));
      shots.push(el("figure", {}, c, el("figcaption", { text: part.piece.name + (part.copies > 1 ? ` ×${part.copies}` : "") })));
    }
    const ways = waysOf(plan), facts = { stitched: ways.stitched.length ? factsOf(ways.stitched, all, cm2) : null, printed: factsOf(ways.printed, all, {}) };
    this.ready = { all, ways, facts }; this.view.replaceChildren(...shots); this.view.removeAttribute("aria-busy"); this.view.setAttribute("aria-label", `${many(plan.length, "pattern piece")} with ${andList(factsOf(plan, all, {}).words)}`);
    const asPrint = !ways.printed.some((p) => p.print), card = (id, title, words, price, button) => el("div", { class: "artwork-way" }, el("h4", { text: title }), el("p", { text: words }), el("p", { class: "artwork-price" }, el("b", { text: `About £${say(price)}` })), Object.assign(el("button", { type: "button", class: "btn ghost", id, text: button }), { onclick: () => this.file(id) }));
    this.ways.replaceChildren(...[facts.stitched && card("dl-stitch", "Have it stitched", stitchWords(facts.stitched), facts.stitched.cost.stitchedGBP, "File for an embroiderer"), card("dl-print", asPrint ? "Or have it printed instead" : "Have it printed", `${printWords(facts.printed)}${asPrint ? " It looks like the embroidery, but flat." : ""}`, facts.printed.cost.printedGBP, "File for a fabric printer")].filter(Boolean));
    this.note.textContent = `${already ? `${already} ` : ""}Prices are our estimates, and nobody has stitched or printed this design yet, so ask for a quote and a sample first. ${SITE.fabricShopName} also has fabrics that come embroidered or printed.`;
  }
  async file(id) {
    if (this.busy || !this.ready) return; this.busy = true; const stitch = id === "dl-stitch", { all, ways, facts } = this.ready, plan = stitch ? ways.stitched : ways.printed, buttons = [...this.ways.querySelectorAll("button")];
    for (const b of buttons) b.disabled = true; const tell = (i, n) => this.message(`Drawing piece ${i + 1} of ${n} at real size…`, "");
    try {
      tell(0, plan.length); const look = typeof this.page.currentLook === "function" && this.page.currentLook(), title = `SZUGAR ${(look && look.name) || "Studio"}: ${stitch ? "artwork to stitch" : "artwork to print"}`;
      const file = await (stitch ? stitchFile : printFile)({ plan, facts: stitch ? facts.stitched : facts.printed, title, flatwork: this.flatwork, tell, drafts: all });
      this.save(file, `${this.stem}-${stitch ? "embroidery" : "print"}.pdf`, "application/pdf"); this.message(stitch ? `${many(plan.length + 1, "page")} ready, at real size.` : "Ready, at real size: one long page, as fabric printers want it.", "ok");
    } catch (e) { console.error(e); this.message("The file could not be made. Try again with one piece chosen in “Pattern for”.", "bad"); } finally { this.busy = false; for (const b of buttons) b.disabled = false; }
  }
}
