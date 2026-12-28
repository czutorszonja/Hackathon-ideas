// The tech pack: what a seamstress gets with the pattern. A PDF of A4 pages in five parts: the style sheet with the front
// and back flats, the bill of materials, the measurements, the construction and the pattern pieces with their cut list.
//
//   techPack(page, { seamstress, date })  the file's bytes, or null when nothing is on the mannequin
//   techPackName(page)                    its file name
//
// `page` is the StudioPage (App.page). Everything that has a number comes from the drafted pieces, the fabric layout or the
// Fit Standard; the order of work, the pressing and the tolerances on lengths are ordinary sewing guidance, and say so.
// No DOM and no fetch: runs in Node. Load it when it is asked for: `await import("./tech-pack.js")`.
import { PdfFile, artworkPlan, threadsOf } from "./artwork.js";
import { num } from "./pattern-pdf.js";
import { technicalFlats } from "./tech-flats.js";
import { edgeCm } from "./join-facts.js";
import { JOIN_INTERFACE } from "./standard.js";
import { shownSize, isShaped } from "./shown-size.js";
import { shownColour, MEASUREMENT_LABELS } from "./copy.js";
import { decorFor, decorWords, SURFACE_WORKS } from "./decoration.js";
import { pieces as DESIGNS } from "./collective-data.js";

const { min, max, abs, hypot, ceil, round } = Math;
const INK = "#17161A", SOFT = "#47443F", BROWN = "#7A5230", RULE = "#DCD5C9", CREAM = "#F1EADF", WHITE = "#FFFFFF";
const PAGE = { w: 21, h: 29.7, left: 1.8, right: 19.2, top: 1.5, bottom: 27.85 }, WIDE = PAGE.right - PAGE.left;
/** A piece by its plain name: "skirt-base/front" and "front-left" are both a front. */
const partOf = (id) => String(id).split("/").pop().replace(/-(left|right)$/, "");
const isNum = Number.isFinite;
/** A length as it is printed: to the millimetre, no trailing nought. */
export const cm = (v) => String(round(v * 10) / 10);
const listAnd = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0] || "");
const upper = (s) => s.replace(/^./, (c) => c.toUpperCase());

// ---------------------------------------------------------------- letters: the PDF's own Helvetica, in WinAnsi
const HIGH = "\u20ac\u0081\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u008d\u017d\u008f\u0090\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u009d\u017e\u0178";
const PLAIN = { "\u0141": "L", "\u0142": "l", "\u0110": "D", "\u0111": "d", "\u0131": "i", "\u0126": "H", "\u0127": "h", "\u2212": "-", "\u00a0": " ", "\u2192": ">" };
/** The byte of a letter in WinAnsi; a letter it lacks is written without its accent, and only then as a question mark. */
function byteOf(c) {
  const n = c.codePointAt(0); if ((n >= 32 && n < 127) || (n >= 160 && n < 256)) return n;
  const i = HIGH.indexOf(c); if (i >= 0 && n > 159) return 128 + i;
  if (PLAIN[c]) return PLAIN[c].charCodeAt(0);
  const bare = c.normalize("NFD")[0]; return bare !== c && bare.charCodeAt(0) < 127 ? bare.charCodeAt(0) : 63;
}
const bytesOf = (s) => [...String(s).normalize("NFC")].map(byteOf);
const WIDTH = (() => {
  const w = { 64: 1015 }; "278278355556556889667191333333389584278333278278556556556556556556556556556556278278584584584556".match(/.../g).forEach((x, i) => { w[32 + i] = +x; });
  "667667722722667611778722278500667556833722778667778722667611722667944667667611278278278469556333".match(/.../g).forEach((x, i) => { w[65 + i] = +x; });
  "556556500556556278556556222222500222833556556556556333500278556500722500500500334260334584".match(/.../g).forEach((x, i) => { w[97 + i] = +x; }); return w;
})();
/** How wide a line sets, in cm. */
function widthOf(s, size, bold = false) {
  let t = 0; for (const c of String(s)) { const b = byteOf(c); t += WIDTH[b] ?? (b === 150 || b === 183 ? 556 : b === 151 ? 1000 : b === 149 ? 350 : b >= 145 && b <= 148 ? 278 : WIDTH[c.normalize("NFD").charCodeAt(0)] ?? 556); }
  return (t / 1000) * size * (bold ? 1.06 : 1);
}
/** Words in lines no wider than `w`. */
function wrap(words, w, size, bold = false) {
  const out = [""]; for (const x of String(words).split(/\s+/).filter(Boolean)) { const next = out.at(-1) ? `${out.at(-1)} ${x}` : x; if (out.at(-1) && widthOf(next, size, bold) > w) out.push(x); else out[out.length - 1] = next; } return out;
}
const clip = (s, w, size, bold) => { let t = String(s); if (widthOf(t, size, bold) <= w) return t; while (t && widthOf(`${t}\u2026`, size, bold) > w) t = t.slice(0, -1); return `${t.trimEnd()}\u2026`; };

// ---------------------------------------------------------------- marks on the page (cm, y down)
const rgb = (hex) => [1, 3, 5].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
const text = (x, y, size, s, { bold = false, colour = INK, align = "left", track = 0 } = {}) => {
  const w = widthOf(s, size, bold) + track * [...String(s)].length, at = align === "right" ? x - w : align === "centre" ? x - w / 2 : x;
  return `q ${rgb(colour)} rg BT /${bold ? "B" : "R"} ${num(size)} Tf ${track ? `${num(track)} Tc ` : ""}1 0 0 -1 ${num(at)} ${num(y)} Tm <${bytesOf(s).map((b) => b.toString(16).padStart(2, "0")).join("")}> Tj ET Q\n`;
};
const trace = (pts, close) => pts.map(([x, y], i) => `${num(x)} ${num(y)} ${i ? "l" : "m"}`).join(" ") + (close ? " h" : "");
const line = (pts, { width = 0.02, colour = INK, dash = "", close = false } = {}) => `q ${rgb(colour)} RG ${num(width)} w 1 J 1 j [${dash}] 0 d ${trace(pts, close)} S Q\n`;
const fill = (pts, colour) => `q ${rgb(colour)} rg ${trace(pts, true)} f Q\n`;
const box = (x, y, w, h, colour, edge = null) => fill([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], colour) + (edge ? line([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { colour: edge, width: 0.02, close: true }) : "");
const circle = (x, y, r) => Array.from({ length: 24 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 12), y + r * Math.sin((i * Math.PI) / 12)]);
const ball = (x, y, s, r = 0.21) => fill(circle(x, y, r), WHITE) + line(circle(x, y, r), { colour: BROWN, width: 0.022, close: true }) + text(x, y + 0.095, 0.27, s, { bold: true, colour: BROWN, align: "centre" });
const arrow = (a, b, size = 0.13, colour = INK) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return fill([b, [b[0] - u[0] * size - u[1] * size * 0.42, b[1] - u[1] * size + u[0] * size * 0.42], [b[0] - u[0] * size + u[1] * size * 0.42, b[1] - u[1] * size - u[0] * size * 0.42]], colour); };

/** The pages as they fill up: a heading, a place to write at, a new page when there is no room. */
class Sheets {
  constructor() { this.pages = []; }
  part(title, note = "") { this.title = title; this.pages.push({ title, body: "" }); this.y = PAGE.top; this.put(text(PAGE.left, this.y + 0.25, 0.3, "SZUGAR", { bold: true, track: 0.09 }) + text(PAGE.right, this.y + 0.25, 0.3, "Tech pack", { colour: SOFT, align: "right" })); this.y += 1.4; this.put(text(PAGE.left, this.y, 0.68, title, { bold: true })); this.y += 0.2; if (note) { this.y += 0.2; this.words(note, { colour: SOFT, size: 0.32 }); } this.y += 0.1; }
  put(s) { this.pages.at(-1).body += s; }
  need(h) { if (this.y + h > PAGE.bottom) { this.part(this.title.replace(/, continued$/, "") + ", continued"); this.y += 0.2; } }
  words(s, { size = 0.34, x = PAGE.left, w = WIDE, bold = false, colour = INK, lead = 1.42 } = {}) { for (const l of wrap(s, w, size, bold)) { this.need(size * lead); this.y += size * lead; this.put(text(x, this.y - size * 0.3, size, l, { bold, colour })); } }
  head(s, keep = 1.6) { this.need(0.8 + keep); this.y += 0.8; this.put(text(PAGE.left, this.y, 0.42, s, { bold: true })); this.y += 0.2; }
  /** Rows under a head: cols [{head, w, align, bold}]; a cell is words, or {draw(x, y)}; a row of one {code, name, rows} is a part's heading. */
  table(cols, rows, { size = 0.32 } = {}) {
    const lh = size * 1.32, pad = 0.105, edge = 0.45, at = cols.map((c, i) => PAGE.left + cols.slice(0, i).reduce((t, q) => t + q.w, 0));
    const head = () => { this.y += 0.42; cols.forEach((c, i) => this.put(text(c.align === "right" ? at[i] + c.w - (i === cols.length - 1 ? 0 : edge) : at[i], this.y, 0.28, c.head, { colour: BROWN, bold: true, align: c.align }))); this.y += 0.14; this.put(line([[PAGE.left, this.y], [PAGE.left + cols.reduce((t, c) => t + c.w, 0), this.y]], { width: 0.03 })); };
    const wide = cols.reduce((t, c) => t + c.w, 0); this.need(1.7); head();
    rows.forEach((row, r) => {
      const single = row.length === 1, cells = single ? [[row[0].name]] : row.map((c, i) => (c && c.draw ? [""] : wrap(c ?? "", cols[i].w - 0.25, size, cols[i].bold))), h = max(...cells.map((c) => c.length)) * lh + 2 * pad + (single && r ? 0.12 : 0);
      if (this.y + h + (single ? 0.633 * row[0].rows : 0) > PAGE.bottom) { this.need(99); head(); }
      const y = this.y + (single && r ? 0.12 : 0) + pad + size * 1.02;
      cells.forEach((lines, i) => { const c = row[i]; if (c && c.draw) this.put(c.draw(at[i], this.y + h / 2)); else lines.forEach((l, k) => this.put(text(!single && cols[i].align === "right" ? at[i] + cols[i].w - (i === cols.length - 1 ? 0 : edge) : at[i] + (single ? 0.6 : 0), y + k * lh, size, l, { bold: single || cols[i].bold, align: single ? "left" : cols[i].align }))); });
      if (single) this.put(text(PAGE.left, y, size, row[0].code, { bold: true, colour: BROWN }));
      this.y += h; this.put(line([[PAGE.left, this.y], [PAGE.left + wide, this.y]], { colour: RULE, width: 0.02 }));
    });
    this.y += 0.1;
  }
  steps(list, from = 1) { list.forEach((s, i) => { const lines = wrap(s, WIDE - 0.75, 0.33), h = lines.length * 0.46 + 0.1; this.need(h); this.put(text(PAGE.left + 0.42, this.y + 0.36, 0.33, String(from + i), { bold: true, colour: BROWN, align: "right" })); lines.forEach((l, k) => this.put(text(PAGE.left + 0.75, this.y + 0.36 + k * 0.46, 0.33, l))); this.y += h; }); return from + list.length; }
  file(foot) { const pdf = new PdfFile(), n = this.pages.length; this.pages.forEach((p, i) => { const of = `Page ${i + 1} of ${n}`, y = 28.7, side = widthOf(`${foot.size}`, 0.28) / 2 + 0.4; pdf.page(PAGE.w, PAGE.h, p.body + line([[PAGE.left, 28.25], [PAGE.right, 28.25]], { colour: RULE, width: 0.02 }) + text(PAGE.left, y, 0.28, clip(foot.name, WIDE / 2 - side, 0.28), { colour: SOFT }) + text(PAGE.w / 2, y, 0.28, foot.size, { colour: SOFT, align: "centre" }) + text(PAGE.right, y, 0.28, of, { colour: SOFT, align: "right" })); }); const parts = pdf.done(), out = new Uint8Array(parts.reduce((t, b) => t + b.length, 0)); let at = 0; for (const b of parts) { out.set(b, at); at += b.length; } return out; }
}

// ---------------------------------------------------------------- what the engine knows, in the words of the trade
const NOUN = { bodice: "bodice", sleeve: "sleeves", "skirt-base": "skirt base", "skirt-length": "skirt length", "shorts-base": "shorts base", "trouser-leg": "trouser legs" };
const ORDER = ["bodice", "sleeve", "skirt-base", "shorts-base", "skirt-length", "trouser-leg"];
const sideCm = (p) => edgeCm(p, "side") || edgeCm(p, "side-left");
const has = (d, name) => d.pieces.some((p) => partOf(p.id) === name);
const piece = (d, ...names) => d.pieces.find((p) => names.includes(partOf(p.id)));
const adjuster = (d, id) => (d.adjusters || []).find((a) => a.id === id);
const joinOf = (d, side) => (d.joins || []).find((j) => j.side === side);
/** The zip a top opens with: at the front or the back, as long as the edge it is set into, its collar with it. */
export function openingOf(draft) {
  for (const p of draft.pieces) { if (!(p.guides || []).some((g) => g.kind === "zip")) continue; const collar = draft.pieces.find((q) => q.edges && !Array.isArray(q.edges) && q.edges.opening); return { at: partOf(p.id) === "back" ? "centre back" : "centre front", piece: p, cm: edgeCm(p, "centre") + (collar ? edgeCm(collar, "opening") : 0) }; }
  return null;
}
/** The parts of the outfit, in the order they are made: {code, name, draft, module, noun}. */
function partsOf(page) {
  const drafts = page.makeDrafts(), idx = page.derived.makeIdx || [], worn = page.previewDrafts();
  return drafts.map((draft, k) => ({ draft, module: page.modules[idx[k]], decor: ((worn.find((d) => d.index === idx[k]) || {}).decor || []).filter((x) => !x.ready) })).filter((p) => p.draft.pieces && p.draft.pieces.length).sort((a, b) => ORDER.indexOf(a.draft.kind) - ORDER.indexOf(b.draft.kind)).map((p, i) => {
    const noun = NOUN[p.draft.kind] || p.draft.kind, said = typeof p.module.name === "string" && p.module.name ? page.nameOf(p.module) : upper(noun), [name, sub] = said.split(" \u00b7 "); return { ...p, code: "ABCDEFGHIJKL"[i], noun, name: sub ? `${name}, ${noun}` : name };
  });
}
/** The size as it is said and as it is explained. */
function sizeOf(page) {
  const starter = page.measurementSource === "starter", uk = starter ? shownSize({ measurementSource: "manual", measurements: page.measurements, body: null }) : shownSize(page), own = !starter && isShaped(page);
  return { uk, short: own ? `Made to measure, nearest UK ${uk}` : `UK ${uk}`, long: starter ? `UK ${uk}, the nearest to the studio's sample figure` : own ? `Made to measure (nearest UK ${uk})` : `UK ${uk}` };
}
const nameFor = (page) => page.outfitName() || listAnd([...new Set((page.modules || []).map((m) => page.nameOf(m)))]) || "Outfit";
const designOf = (m) => (String(m.uid || "").startsWith("mk-") ? DESIGNS.find((d) => d.id === String(m.uid).slice(3).replace(/-\d+$/, "")) : null);
const others = (parts, d, side, join) => parts.some((q) => q.draft !== d && (q.draft.joins || []).some((j) => j.side === side && j.join === join));

/** One line on a part, from its own draft. */
function describe({ draft: d }) {
  const s = d.summary, shape = /\(([^)]*)\)/.exec(d.label)?.[1], label = d.label.replaceAll(" \u00b7 ", ", "), out = [/-base$/.test(d.kind) ? null : shape && (d.kind === "skirt-length" || d.kind === "trouser-leg") ? upper(shape.replace(/^(ankle|floor|knee)\b/, "$1 length")) : label].filter(Boolean), open = d.kind === "bodice" ? openingOf(d) : null;
  if (open) out.push(`opens with a zip at the ${open.at}`);
  if (adjuster(d, "side-lacing")) out.push("laced at both sides over an underlay");
  if (/-base$/.test(d.kind)) { if (s.pleats) out.push(`${s.pleats.count} ${s.pleats.style} pleats`); if (d.kind === "skirt-base") out.push(`${cm(s.finishedLengthCm ?? s.lengthCm)} cm long from the waist`); if (adjuster(d, "waist-tabs")) out.push("button tabs over side vents at the waist"); if (s.hemLipCm) out.push(`a ${cm(s.hemLipCm)} cm lap hem over the hidden zip`); for (const x of s.slits || []) if (SLIT[x.at]) out.push(`a ${cm(x.heightCm)} cm ${x.inLip ? "vent in the lap" : "slit"} at the ${SLIT[x.at]}`); }
  if (d.kind === "skirt-length") { out.push(`${cm(s.lengthCm)} cm long below the join`); if (s.gatherRatio > 1) out.push("gathered into the join"); if (s.godets) out.push(`${s.godets.count} godets`); for (const x of s.slits || []) if (SLIT[x.at]) out.push(`${cm(x.heightCm)} cm slit at the ${SLIT[x.at]}`); }
  if (d.kind === "trouser-leg") { out.push(`${cm(s.lengthCm)} cm long below the join`); if (s.crease) out.push("sewn front crease"); if (s.bandCm) out.push("gathered into an ankle band"); if (s.cuffBandCm) out.push(`${cm(s.cuffBandCm)} cm cuff band`); }
  if (d.kind === "sleeve") { out.push(`${cm(s.lengthCm)} cm long from the sleeve join`); if (d.pieces.some((p) => p.carried)) out.push("on a sleeve head that zips to the armhole"); }
  return `${upper(out.join(", ").replace(/a-line/i, "A-line"))}.`;
}
const SLIT = { cf: "centre front", cb: "centre back", left: "left side", right: "right side" };
const NOTE = { darts: "Darts", lacing: "Side lacing: eyelets over an underlay", cfZip: "Zip, centre front", cbZip: "Zip, centre back", cfSeam: "Centre front seam", cbSeam: "Centre back seam", joinZip: "Hidden zip under the lap hem (dashed)", waistband: "Waistband", tabs: "Side tab on a link button", gathers: "Gathers", pleats: "Pleats, stitched down at the top", crease: "Sewn crease", cfSlit: "Slit, centre front", cbSlit: "Slit, centre back", hemVent: "Vent in the hem", wrapEdge: "Wrap edge, folded back", sideSlit: "Side slit", sleeveJoin: "Sleeve joins its head" };

// ---------------------------------------------------------------- part 1: the style sheet
const PEN = { outline: 0.05, edge: 0.036, seam: 0.024, fold: 0.016, dart: 0.02, detail: 0.02, zip: 0.024, hidden: 0.02 };
/** One view of the flats at a scale, its corner at x, y. */
function drawView(v, x, y, k, pen = 1) {
  const at = (pts) => pts.map((p) => [x + p[0] * k, y + p[1] * k]); let s = "";
  for (const f of v.fills) s += fill(at(f), CREAM);
  for (const l of v.lines) s += line(at(l.pts), { width: PEN[l.kind] * pen, close: l.close, dash: l.kind === "hidden" ? "0.1 0.08" : "" });
  // (a zip is drawn as a seam with its teeth: short strokes across it)
  for (const l of v.lines) if (l.kind === "zip") { const [a, b] = [l.pts[0], l.pts.at(-1)]; for (let t = a[1] + 0.6; t < b[1]; t += 1.1) s += line(at([[a[0] - 0.45, t], [a[0] + 0.45, t]]), { width: 0.014 * pen }); }
  for (const m of v.marks) { const c = circle(x + m.at[0] * k, y + m.at[1] * k, m.r * k); s += fill(c, WHITE) + line(c, { width: 0.014 * pen, close: true }); }
  return s;
}
function styleSheet(sheets, { page, parts, flats, name, size, date, seamstress }) {
  sheets.part("Style sheet"); const left = PAGE.left;
  sheets.y += 0.75; for (const l of wrap(name, WIDE, 0.6, true).slice(0, 3)) { sheets.put(text(left, sheets.y, 0.6, l, { bold: true, colour: BROWN })); sheets.y += 0.75; }
  const makers = new Map(); for (const p of parts) { const by = page.makerOf(p.module); if (by) makers.set(by.name, [...(makers.get(by.name) || []), by.design]); }
  const facts = [["Date", new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date)], ["Size", size.long]];
  if (makers.size) facts.push([makers.size > 1 ? "Designers" : "Designer", [...makers].map(([n, d]) => (makers.size > 1 ? `${n} (${listAnd([...new Set(d)])})` : n)).join(", ")]);
  if (seamstress && seamstress.name) facts.push(["Prepared for", [seamstress.name, seamstress.town].filter(Boolean).join(", ")]);
  for (const [k, v] of facts) { const lines = wrap(v, WIDE - 2.6, 0.34); sheets.put(text(left, sheets.y, 0.34, k, { colour: SOFT })); lines.forEach((l, i) => sheets.put(text(left + 2.6, sheets.y + i * 0.48, 0.34, l))); sheets.y += lines.length * 0.48 + 0.04; }
  const what = parts.map((p) => ({ p, lines: wrap(describe(p), WIDE - 0.75, 0.33) })), finishes = [...new Set(parts.map((p) => designOf(p.module)?.finishing).filter(Boolean))];
  const pending = [...new Set(parts.flatMap((p) => (p.draft.conceptFeatures || []).filter((f) => f.status === "C" && !(p.draft.summary.wrap && /^wrap/.test(f.key))).map((f) => f.label)))], added = [
    `Every piece is reversible: two full layers, side 1 and side 2, with the seams inside.${flats ? " The flats show the cut as it hangs on the body, not laid flat." : ""}`,
    parts.some((p) => p.decor.length) && "Not drawn: the embroidery, prints and trims listed in the bill of materials.",
    finishes.length && `Not drawn: the designer's finish on the sample, ${finishes.join("; ")}. The pattern gives the cut; the finish is added after sewing.`,
    pending.length && `Drawn, but only a 3D idea so far, not in this pattern: ${listAnd(pending)}. The pieces are the nearest cut.`].filter(Boolean).flatMap((x) => wrap(x, WIDE, 0.33));
  const toile = wrap("This pattern has not been sewn yet. Make a toile (a test version in cheap fabric) first, and check the fit and every zip on it before you cut the good fabric.", WIDE - 0.7, 0.36, true);
  const below = 0.25 + what.reduce((t, w) => t + w.lines.length * 0.46 + 0.46, 0) + 0.2 + added.length * 0.46 + toile.length * 0.52 + 0.75;
  if (flats) {
    const keys = [...new Set(["front", "back"].flatMap((f) => [...flats[f].notes].sort((a, b) => a.at[1] - b.at[1])).map((n) => n.key))].filter((k) => NOTE[k]), rows = ceil(keys.length / 3), room = PAGE.bottom - sheets.y - below - rows * 0.46 - 1;
    const gap = 1.7, k = min((WIDE - gap * 2) / (2 * flats.width), room / flats.height), wide = 2 * (flats.width * k + gap), x0 = left + (WIDE - wide) / 2, y0 = sheets.y + 0.2;
    ["front", "back"].forEach((face, i) => {
      const v = flats[face], x = x0 + i * (flats.width * k + gap); sheets.put(drawView(v, x, y0, k));
      sheets.put(text(x + flats.centre * k, y0 + flats.height * k + 0.25, 0.32, upper(face), { bold: true, align: "centre" }));
      // the numbers stand clear of the garment on the right, one under another, each at the end of its line
      let last = -9; for (const n of v.notes.filter((q) => NOTE[q.key]).sort((a, b) => a.at[1] - b.at[1])) { const from = [x + n.at[0] * k, y0 + n.at[1] * k], y = max(from[1], last + 0.5), to = [x + flats.width * k + 0.45, y]; last = y; sheets.put(line([from, [to[0] - 0.55, y], to], { colour: BROWN, width: 0.014 }) + fill(circle(...from, 0.045), BROWN) + ball(...to, String(keys.indexOf(n.key) + 1))); }
    });
    sheets.y = y0 + flats.height * k + 0.75;
    keys.forEach((key, i) => { const x = left + (i % 3) * (WIDE / 3), y = sheets.y + Math.floor(i / 3) * 0.46; sheets.put(text(x, y, 0.29, String(i + 1), { bold: true, colour: BROWN }) + text(x + 0.45, y, 0.29, NOTE[key])); });
    sheets.y += rows * 0.46;
  } else sheets.words("The flat could not be drawn for this outfit. The pieces are drawn on the last pages.", { colour: SOFT });
  sheets.y += 0.25; for (const { p, lines } of what) { sheets.need(1.1); sheets.y += 0.3; sheets.put(text(left, sheets.y, 0.33, p.code, { bold: true, colour: BROWN }) + text(left + 0.75, sheets.y, 0.33, p.name, { bold: true })); lines.forEach((l) => { sheets.y += 0.46; sheets.put(text(left + 0.75, sheets.y, 0.33, l)); }); sheets.y += 0.16; }
  sheets.y -= 0.06; for (const l of added) { sheets.y += 0.46; sheets.put(text(left, sheets.y, 0.33, l)); }
  const h = toile.length * 0.52 + 0.45; sheets.need(h + 0.2); sheets.y += 0.3; sheets.put(box(left, sheets.y, WIDE, h, CREAM)); toile.forEach((l, i) => sheets.put(text(left + 0.35, sheets.y + 0.57 + i * 0.52, 0.36, l, { bold: true }))); sheets.y += h;
}

// ---------------------------------------------------------------- part 2: the bill of materials
/** Every fastening of the outfit: [{item, size, count, where}]. Lengths are the drafted edges they are set into. */
export function fasteningsOf(parts) {
  const out = [], add = (item, size, count, where) => out.push({ item, size, count: String(count), where });
  for (const { draft: d, code } of parts) {
    const s = d.summary;
    if (d.kind === "bodice") { const z = openingOf(d); if (z) add("Reversible separating zip", `${cm(z.cm)} cm`, 1, `${code}: ${z.at} opening`); }
    for (const j of d.joins || []) {
      const n = (d.pieces.length && joinsMade(d, j)) || 0, no = (/no\. \d+/.exec(j.fastening || "") || [j.join === "sleeve" ? "no. 3" : ""])[0], zip = `Reversible separating zip${no ? `, ${no}` : ""}`; if (!n) continue;
      const mate = others(parts, d, j.side === "provides" ? "attaches" : "provides", j.join), where = { "skirt-length": "skirt join, under the lap hem", "trouser-leg": "leg join, one round each leg", sleeve: n === 1 ? "sleeve join, one arm" : "sleeve join, one round each arm" }[j.join];
      const carried = parts.find((q) => q.draft.kind === "sleeve" && q.draft.pieces.some((p) => p.carried));
      if (j.side === "provides") {
        // a top without its sleeve head: the armhole is what a sleeve zips to
        if (j.join === "sleeve" && d.shape3d.detachable) { if (carried) add(zip, `${cm(s.armholeSewnCm)} cm`, n, `${code} and ${carried.code}: armhole, one at each arm`); else add(`${zip}, the bodice half`, `${cm(s.armholeSewnCm)} cm`, n, `${code}: armholes, only if sleeves are to zip on`); continue; }
        add(mate ? zip : `${zip}, the half on the base`, `${cm(j.zipLengthCm)} cm`, n, `${code}: ${s.hemLipCm || j.join === "sleeve" ? where : where.replace(", under the lap hem", "")}${mate ? "" : "; the other half goes on the piece that zips on"}`);
      } else if (j.join === "sleeve" && d.pieces.some((p) => p.carried)) { if (d.pieces.some((p) => partOf(p.id) === "sleeve")) add(zip, `${cm(j.zipLengthCm)} cm`, n, `${code}: where the sleeve joins its head`); } else if (!mate) add(`${zip}, one half`, `${cm(j.zipLengthCm)} cm`, n, `${code}: ${where}; the other half is on the base it zips to`);
    }
    const lace = adjuster(d, "side-lacing"); if (lace) { const eyes = eyeletsOf(d); add("Eyelets with washers, small", "", eyes, `${code}: ${eyes / 4 === Math.floor(eyes / 4) ? `${eyes / 4} on each laced edge, ` : ""}${cm(lace.spacingCm)} cm apart`); const caps = capEyes(d) || parts.filter((q) => q.draft.kind === "sleeve").reduce((t, q) => t + capEyes(q.draft), 0); if (caps) add("Eyelets, the same", "", caps, `${code}: underarm of the sleeve heads, laced on with the sides`); add("Lacing cord or ribbon", `about ${laceCm(d, lace)} cm`, 2, `${code}: one for each side`); }
    if (adjuster(d, "waist-tabs")) add("Flat sew-through buttons", "about 18 mm", 4, `${code}: two link buttons, a button on each face joined by a thread shank`);
    const band = piece(d, "band"), studs = band ? (band.marks || []).filter((m) => m.type === "button").length * (band.copies || 1) : 0; if (studs) add("Flat sew-through buttons", "about 15 mm", studs * 2, `${code}: link buttons on the ankle bands`);
    const bone = d.pieces.reduce((t, p) => t + (p.guides || []).filter((g) => g.kind === "boning").reduce((l, g) => l + g.points.slice(1).reduce((q, a, i) => q + hypot(a[0] - g.points[i][0], a[1] - g.points[i][1]), 0), 0) * (p.cutSingle ? 1 : 2), 0); if (bone) add("Boning, 6 mm", `${cm(bone)} cm in all`, 1, `${code}: channel along the top edge`);
    if (s.wrap) { if (s.wrap.fasten === "snaps") add("Snaps", "", 2, `${code}: inside the flap of the wrap`); if (has(d, "ring-tab")) add("Ring", "3 cm", 1, `${code}: on the tab at the corner of the wrap`); }
    // (both halves of a snap are marked on a piece that closes on itself)
    const snaps = s.wrap || d.kind === "bodice" ? 0 : d.pieces.reduce((t, p) => t + ceil((p.marks || []).filter((m) => m.type === "snap").length / 2) * (p.copies || 1), 0); if (snaps) add("Snaps", "", snaps, `${code}: where the hem opens`);
    const armlets = d.pieces.filter((p) => partOf(p.id) === "armlet").reduce((t, p) => t + (p.copies || 1), 0); if (armlets) add("Snaps", "", armlets, `${code}: armlet tab, one on each armlet`);
    const lap = d.shape3d && d.shape3d.lap; if (lap && parts.some((p) => /-base$/.test(p.draft.kind))) add("Snaps, hidden", "no. 2", lap.snaps, `${code}: hem of the bodice to the waistband`);
    if ((d.notes || []).some((n) => /close it at the neck with a hook/.test(n))) add("Hook and loop", "small", 1, `${code}: top of the keyhole`);
  }
  return out;
}
/** How many of a join a draft has: as many as its own piece at that join is cut in one fabric, two for a pair. */
function joinsMade(d, j) { if (j.join === "skirt-length") return 1; if (d.kind === "sleeve") { const p = piece(d, "sleeve", "cap-sleeve"); return p ? p.copies || 1 : j.count || 1; } if (d.kind === "bodice" && d.cut) { const c = d.cut; if (c.asym && c.asym.strapless && c.asym.side !== "none") return 1; if (c.shoulder && !c.shoulder.armlets && (c.shoulder.style === "none" || (c.neck && ["halter", "strapless"].includes(c.neck.style)))) return 0; } return j.count || 1; }
const eyesIn = (list) => list.reduce((t, p) => t + (p.marks || []).filter((m) => m.type === "eyelet").length * (p.cutSingle ? 1 : p.onFold ? 2 : p.copies || 1), 0);
const eyeletsOf = (d) => eyesIn(d.pieces.filter((p) => partOf(p.id) !== "cap-sleeve")), capEyes = (d) => eyesIn(d.pieces.filter((p) => partOf(p.id) === "cap-sleeve"));
/** Zigzag through the eyelets at the widest gap, and enough to tie (the drafter's own rule, rounded up to 10 cm). */
const laceCm = (d, a) => ceil((2 * (eyeletsOf(d) / 4) * hypot(a.spacingCm, a.maxGapPerSideCm + 2.4) + 60) / 10) * 10;
/** The interfacing: [{what, size, count}], from the pieces that ask for it. */
export function interfacingOf(parts) {
  const out = [];
  for (const { draft: d, code } of parts) for (const [i, p] of d.pieces.entries()) {
    if (!p.carried && (p.guides || []).some((g) => g.kind === "eyelet-strip")) out.push({ no: `${code}${i + 1}`, what: `Eyelet strips, ${p.name.toLowerCase()}`, size: `3 x ${cm(sideCm(p))} cm`, count: p.cutSingle && !edgeCm(p, "side-left") ? 1 : 2 });
    if (/^waistband/.test(partOf(p.id))) out.push({ no: `${code}${i + 1}`, what: p.name, size: "the whole piece", count: p.copies || 1 });
  }
  return out;
}
/** The fabrics as they are bought: one row for each side and fabric, its metres added up. */
export function fabricsOf(page, parts) {
  const rows = new Map(), code = new Map(parts.map((p) => [p.draft.label, p.code]));
  for (const f of page.derived.fabric.faces || []) {
    const c = f.fabric, colour = c ? c.colourName : f.name, key = [f.side, c ? c.fabric : f.name, colour, f.print, f.widthCm].join("|"), row = rows.get(key) || { side: f.side === "side2" ? 2 : 1, fabric: c ? c.fabricName : "Fabric of your choice", colour: `${shownColour(colour)}${f.print && f.print !== "plain" ? `, ${f.print} print` : ""}`, hex: (c && c.hex) || (f.colors && f.colors[0]) || WHITE, widthCm: f.widthCm, metres: 0, shop: !!c, onRequest: !!(c && !c.inStock), codes: new Set() };
    row.metres = round((row.metres + f.metres) * 10) / 10; for (const p of f.pieces) row.codes.add(code.get(p) || ""); rows.set(key, row);
  }
  return [...rows.values()].map((r) => ({ ...r, codes: [...r.codes].filter(Boolean).sort() }));
}
function materials(sheets, { page, parts, size }) {
  sheets.part("Bill of materials", `For one outfit. The letters are the parts on the style sheet: ${parts.map((p) => `${p.code} ${p.noun}`).join(", ")}.`);
  const fabrics = fabricsOf(page, parts), bad = page.derived.fabric.ok === false; sheets.head("Fabric");
  if (fabrics.length) sheets.table([{ head: "Side", w: 1.3 }, { head: "", w: 1 }, { head: "Fabric", w: 4.9, bold: true }, { head: "Colour", w: 4 }, { head: "For", w: 2.2 }, { head: "Width", w: 2, align: "right" }, { head: "Metres", w: 2, align: "right", bold: true }], fabrics.map((f) => [String(f.side), { draw: (x, y) => box(x, y - 0.17, 0.6, 0.34, f.hex, "#8A6F55") }, f.fabric, f.colour, f.codes.join(", "), `${cm(f.widthCm)} cm`, `${f.metres.toFixed(1)} m`]));
  if (bad) sheets.words(page.derived.fabric.reason || "These pieces do not fit the width of the fabric chosen: choose a wider one before you cut.", { colour: SOFT });
  else { const shop = fabrics.some((f) => f.shop), ask = fabrics.filter((f) => f.onRequest); sheets.y += 0.1; sheets.words(`Metres come from a cutting layout of these pieces at that width, with their seam allowances. Allow more for shrinkage, a nap or a pattern to match.${shop ? " The fabrics named are sold by The Remnant Room, SZUGAR's partner fabric shop." : ""}${ask.length ? ` On request there: ${listAnd(ask.map((f) => `${f.fabric}, ${f.colour}`))}.` : ""}`, { colour: SOFT, size: 0.31 }); }
  const fast = fasteningsOf(parts); if (fast.length) { sheets.head("Zips and fastenings"); sheets.table([{ head: "Item", w: 6.3, bold: true }, { head: "Size", w: 2.7 }, { head: "Quantity", w: 1.9, align: "right" }, { head: "Where", w: 6.5 }], fast.map((f) => [f.item, f.size, f.count, f.where])); if (fast.some((f) => /zip/.test(f.item))) { sheets.y += 0.1; sheets.words("Zip lengths are the length of the edge they are set into. Buy the next length up and cut it down. Reversible means a slider with a puller that works from both faces.", { colour: SOFT, size: 0.31 }); } }
  const firm = interfacingOf(parts); if (firm.length) { sheets.head("Interfacing, light fusible"); sheets.table([{ head: "For", w: 6.3, bold: true }, { head: "Size", w: 4.9 }, { head: "Quantity", w: 1.9, align: "right" }, { head: "Piece", w: 4.3 }], firm.map((f) => [f.what, f.size, String(f.count), f.no])); const how = [firm.some((f) => /strip/.test(f.what)) && "Cut the strips on the straight grain of the interfacing.", firm.some((f) => !/strip/.test(f.what)) && "Fuse the waistbands on the side 1 layer only."].filter(Boolean); sheets.y += 0.1; sheets.words(how.join(" "), { colour: SOFT, size: 0.31 }); }
  const colours = (side) => listAnd([...new Set(fabrics.filter((f) => f.side === side).map((f) => f.colour))]);
  const reels = (side) => { const n = new Set(fabrics.filter((f) => f.side === side).map((f) => f.colour)).size; return n > 1 ? `${n} reels` : "1 reel"; };
  sheets.head("Thread and labels"); sheets.table([{ head: "Item", w: 6.3, bold: true }, { head: "Colour or words", w: 8.6 }, { head: "Quantity", w: 2.5, align: "right" }], [
    ["Sewing thread, side 1", colours(1) ? `to match ${colours(1)}` : "to match side 1", reels(1)], ["Sewing thread, side 2", colours(2) ? `to match ${colours(2)}` : "to match side 2", reels(2)],
    ["Size and care label", `${size.short}; the fibre content and care of both fabrics, from the shop's label`, String(parts.length)]]);
  const plan = artworkPlan(page.previewDrafts()), rows = [];
  for (const p of parts) { const mine = decorFor(p.draft.kind, p.decor, { below: parts.some((q) => /-base$/.test(q.draft.kind)) }); for (const x of mine) rows.push([p.code, upper(decorWords(x)), SURFACE_WORKS.includes(x.work) ? "on the flat fabric, before the piece is cut out" : "on its own layer, before the two layers are joined"]); }
  if (rows.length) { sheets.head("Embroidery and trims"); sheets.table([{ head: "Part", w: 1.3 }, { head: "Work", w: 9.6, bold: true }, { head: "When", w: 6.5 }], rows); const th = plan.length ? threadsOf(plan) : []; if (th.length) { sheets.y += 0.1; sheets.words(`Embroidery threads: ${listAnd(th.map((t) => `${t.name}${t.metal ? ", metallic" : ""}`))}. The motifs at real size are in the studio's separate artwork file.`, { colour: SOFT, size: 0.31 }); } }
}

// ---------------------------------------------------------------- part 3: the measurements
/**
 * The finished measurements of one part: [{name, how, cm, from, tol, draw}]. `from` is the smallest setting of an adjuster.
 * A length is measured on the drafted piece's stitching line, a girth is the one the piece was drafted to. `draw` says where on the flat it is taken.
 */
export function measuresOf(d) {
  const s = d.summary, out = [], T = { girth: 1, length: 1, small: 0.5, join: JOIN_INTERFACE.common.toleranceCm }, add = (name, how, v, tol, draw = null, from = null) => { if (isNum(v) && v > 0) out.push({ name, how, cm: round(v * 10) / 10, ...(isNum(from) ? { from: round(from * 10) / 10 } : {}), tol: T[tol], draw }); };
  const f = piece(d, "front", "front-outer"), b = piece(d, "back");
  if (d.kind === "bodice") {
    const lace = adjuster(d, "side-lacing"), S3 = d.shape3d || {}, collar = piece(d, "collar"), crop = s.hemLengthsCm && s.hemLengthsCm.cf < 0, below = collar ? "collar seam to hem" : "neck edge to hem";
    const laced = lace ? ", laced closed to let out" : ""; add("Bust", `all round under the arms${laced}`, s.bustCm, "girth", { across: "bust" }, lace ? s.bustClosedCm : null);
    const low = crop ? ["Hem", "above the waist", s.hemCm, s.hemClosedCm, "hem"] : ["Waist", "all round", s.waistCm ?? S3.waistCirc, s.waistClosedCm ?? S3.waistCircClosed, "waist"]; add(low[0], `${low[1]}${laced}`, low[2], "girth", { across: low[4] }, lace ? low[3] : null);
    if (f) add("Centre front length", below, edgeCm(f, "centre"), "length", { down: "front" }); if (b) add("Centre back length", below, edgeCm(b, "centre"), "length", { down: "back" }); if (collar) add("Collar height", "at the opening", edgeCm(collar, "opening"), "small");
    if (b) add(lace ? "Laced side" : "Side seam", "armhole to hem", sideCm(b), "small"); if (f) add("Shoulder seam", "neck point to shoulder point", edgeCm(f, "shoulder"), "small"); add("Neckline", "all round the neck edge", s.necklineCm, "length"); add("Armhole", "all round the armhole", s.armholeSewnCm, "small"); add("Sleeve join", "round the hem of the cap", d.shape3d.detachable ? NaN : s.sleeveJoinCm, "join");
  } else if (/-base$/.test(d.kind)) {
    const tabs = adjuster(d, "waist-tabs"), short = d.kind === "shorts-base";
    add("Waist", `all round${tabs ? ", tightest tab hole to loosest" : " the waistband"}`, s.waistCm, "girth", { across: "waistband" }, tabs ? s.waistSmallestCm : null); add("Hip", `all round, ${cm(s.hipDepthCm)} cm below the waist`, s.hipCm, "girth", { across: "hip" });
    if (short) { add("Front rise", "waist seam to crotch, along the seam", edgeCm(f, "crotch"), "length"); add("Back rise", "waist seam to crotch, along the seam", edgeCm(b, "crotch"), "length"); add("Inside leg", "crotch to hem", edgeCm(f, "inseam"), "small"); add("Leg at the zip line", `round one leg, ${cm(s.hemLipCm || 0)} cm above the hem`, s.legJoinMeasuredCm ?? s.legJoinCm, "join", { across: "join", half: 1 }); }
    else { add("Length", "waist seam to hem, centre front", f && !f.cutSingle ? edgeCm(f, "centre") : s.finishedLengthCm ?? s.lengthCm, "length", { down: "front" }); add("Zip line", `all round, ${cm(s.hemLipCm || 0)} cm above the hem`, s.joinMeasuredCm ?? s.joinCm, "join", { across: "join" }); }
    add("Waistband depth", "finished", s.waistbandWidthCm, "small"); add("Side vent", "waist seam to the foot of the vent", s.ventDepthCm, "small"); for (const x of s.slits || []) add(`${x.inLip ? "Hem vent" : "Slit"}, ${SLIT[x.at] || "side"}`, "hem to the top of the opening", x.heightCm, "small");
  } else if (d.kind === "skirt-length") {
    add("Top edge", "all round, on the zip line", s.joinMeasuredCm ?? s.joinCm, "join"); const l = s.lengthsCm || { cf: s.lengthCm };
    add("Length, centre front", "zip line to hem", l.cf, "length", { down: "front" }); if (abs((l.cb ?? l.cf) - l.cf) > 0.05) add("Length, centre back", "zip line to hem", l.cb, "length", { down: "back" }); if (isNum(l.left) && abs(l.left - l.cf) > 0.05) add("Length, side seam", "zip line to hem", l.left, "length");
    add("Hem", "all round the hem", s.hemCm, "girth", { across: "hem" }); for (const x of s.slits || []) add(`Slit, ${SLIT[x.at] || "side"}`, "hem to the top of the slit", x.heightCm, "small");
  } else if (d.kind === "trouser-leg") {
    add("Top edge", "round one leg, on the zip line", s.joinMeasuredCm ?? s.joinCm, "join"); add("Knee", isNum(s.kneeLineCm) ? `round one leg, ${cm(s.kneeLineCm)} cm below the zip line` : "round one leg", s.kneeCm, "girth"); add("Widest point", "round one leg", s.widestCm, "girth"); add(s.bandCm ? "Ankle band" : "Hem", "round one leg", s.hemCm, "girth", { across: "hem", half: 1 });
    const crease = piece(d, "front-outer"); add("Length", "zip line to hem, down the crease", crease ? edgeCm(crease, "crease") : s.lengthCm, "length", { down: "leg" }); if (b) add(s.bandCm ? "Inside leg, above the band" : "Inside leg", "zip line to hem, along the seam", edgeCm(b, "inseam"), "length"); add("Hem split", "hem to the top of the split", s.hemSplitCm, "small");
  } else if (d.kind === "sleeve") {
    const head2 = d.pieces.find((p) => p.carried); if (head2) add("Sleeve head", "round the crown, eased to the armhole", Object.keys(head2.edges).filter((e) => /^crown/.test(e)).reduce((t, e) => t + edgeCm(head2, e), 0), "small");
    add("Sleeve join", head2 ? "round the arm, where it meets its head" : "round the arm, on the zip line", s.topCircumferenceCm, "join"); for (const r of s.ringsCm || []) if (r.at === "elbow" || (r.at === "wrist" && abs(r.d - s.lengthCm) > 1)) add(upper(r.at), `round the sleeve, ${cm(r.d)} cm below the join`, r.circ, "girth");
    add(s.bandCm ? "Cuff" : "Hem", "all round the hand opening", s.hemCircumferenceCm ?? s.hemCm, "small"); add("Length", "sleeve join to hem", s.lengthCm, "length", { outside: true }); if (s.bandCm) add("Cuff depth", "finished", s.bandCm, "small");
  }
  return out;
}
/** Where a measurement is taken on a flat, as a line: {face, pts}, or null when it cannot be seen there. */
function takenAt(flats, d, m) {
  const L = flats.levels, s = d.summary; if (!m.draw) return null; const { across, down, half = 0, outside } = m.draw;
  if (across) { const low = () => { const x = half ? flats.centre + 6 : flats.centre, r = flats.down("front", x, [d.kind]); return r ? r[1] : NaN; };
    const y = { bust: L.bust, waist: L.waist - 0.6, waistband: L.waist - 1.75, hip: L.hip, join: d.kind === "skirt-base" ? L.waist + s.lengthCm : low() - (s.hemLipCm || 0), hem: low() - 1.2 }[across]; if (!isNum(y)) return null;
    const r = flats.across("front", y, [d.kind], half); if (!r || r[1] - r[0] < 5) return null; return { face: "front", pts: [[r[0], y], [r[1], y]] }; }
  if (down) { const face = down === "leg" ? "front" : down, x = down === "leg" ? flats.centre + 9 : flats.centre + (d.kind === "bodice" ? 2.2 : 3.4), r = flats.down(face, x, [d.kind]); return r && r[1] - r[0] > 5 ? { face, pts: [[x, r[0]], [x, r[1]]] } : null; }
  if (outside) { const c = flats.outside("back", [d.kind], L.neck + 10); return c && c.length > 1 ? { face: "back", pts: c.map(([x, y]) => [x + 1.6, y]) } : null; }
  return null;
}
function measurements(sheets, { page, parts, flats }) {
  sheets.part("Measurements"); const y0 = sheets.y, rows = parts.map((p) => ({ p, list: measuresOf(p.draft) })), letters = new Map(), drawn = { front: [], back: [] };
  if (flats) for (const { p, list } of rows) for (const m of list) { const t = letters.size < 26 ? takenAt(flats, p.draft, m) : null; if (t) { const l = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[letters.size].toLowerCase(); letters.set(m, l); drawn[t.face].push({ l, pts: t.pts }); } }
  // the body, beside the drawing that shows where each measurement is taken
  const M = page.measurements, order = ["bust", "waist", "hip", "hipDepth", "height"], keys = [...order, ...Object.keys(MEASUREMENT_LABELS).filter((k) => !order.includes(k))].filter((k) => isNum(M[k])), col = 6.6;
  sheets.put(text(PAGE.left, y0 + 0.5, 0.42, "The body it is drafted for", { bold: true })); let y = y0 + 0.75; for (const k of keys) { sheets.put(text(PAGE.left, y + 0.4, 0.32, MEASUREMENT_LABELS[k]) + text(PAGE.left + col - 0.6, y + 0.4, 0.32, `${cm(M[k])} cm`, { align: "right" }) + line([[PAGE.left, y + 0.58], [PAGE.left + col - 0.6, y + 0.58]], { colour: RULE })); y += 0.6; }
  const from = { starter: "These are the studio's sample figure.", described: "These follow from the size and shape described in the studio.", manual: "These were entered in the studio.", scan: "These were taken from a scan: check them with a tape." }[page.measurementSource] || "";
  const girths = parts.filter((p) => p.draft.draftGirths && !/sleeve|length|leg/.test(p.draft.kind)).map(({ draft: d, code }) => { const g = Object.entries(d.draftGirths).filter(([, v]) => isNum(v)).map(([k, v]) => `${k} ${cm(v)}`), a = (d.adjusters || []).reduce((t, q) => t + (q.takesInCm || 0), 0); return `${code} is drafted at ${listAnd(g)} cm, ${d.fitMode === "measure" ? "5 cm over the body" : `the top of band ${d.band}`}${a ? ` (the ${adjuster(d, "side-lacing") ? "lacing takes in" : "tabs take in"} up to ${cm(a)} cm)` : ""}.`; });
  y += 0.25; if (from) { for (const l of wrap(from, col - 0.6, 0.31)) { sheets.put(text(PAGE.left, y + 0.3, 0.31, l, { colour: SOFT })); y += 0.43; } y += 0.1; }
  let low = y; if (flats) {
    const area = WIDE - col, gap = 0.9, count = rows.reduce((t, q) => t + q.list.length + 1, 0), spare = PAGE.bottom - y0 - 4.5 - count * 0.633 - rows.length * 0.12, high = spare > 5 ? min(9.6, spare) : 9.6, k = min((area - 2 * gap) / (2 * flats.width), high / flats.height), x0 = PAGE.left + col + (area - 2 * (flats.width * k + gap)) / 2 + 0.2;
    const taken = []; ["front", "back"].forEach((face, i) => { const x = x0 + i * (flats.width * k + gap), at = (pts) => pts.map((q) => [x + q[0] * k, y0 + 0.2 + q[1] * k]); sheets.put(drawView(flats[face], x, y0 + 0.2, k, 0.7)); sheets.put(text(x + flats.centre * k, y0 + 0.35 + flats.height * k, 0.28, upper(face), { colour: SOFT, align: "centre" }));
      for (const { l, pts } of drawn[face]) { const q = at(pts), flat = abs(q[0][1] - q.at(-1)[1]) < 1e-6; sheets.put(line(q, { colour: BROWN, width: 0.022 }) + arrow(q[1], q[0], 0.12, BROWN) + arrow(q.at(-2), q.at(-1), 0.12, BROWN)); const e = flat ? [q.at(-1)[0] + 0.28, q[0][1]] : q.length > 2 ? [q[round(q.length / 2)][0] + 0.24, q[round(q.length / 2)][1]] : [q[0][0], q[0][1] + (q[1][1] - q[0][1]) * 0.6]; while (taken.some((t) => hypot(t[0] - e[0], t[1] - e[1]) < 0.36)) e[flat ? 0 : 1] += 0.1; sheets.put(ball(...e, l, 0.17)); taken.push(e); } });
    low = max(y, y0 + 0.7 + flats.height * k);
  }
  sheets.y = low; sheets.head("The finished garment");
  sheets.table([{ head: "", w: 0.9, bold: true }, { head: "Measurement", w: 4.7 }, { head: "Where", w: 7 }, { head: "cm", w: 3, align: "right", bold: true }, { head: "Tolerance", w: 1.8, align: "right" }], rows.flatMap(({ p, list }) => [[{ code: p.code, name: p.name, rows: list.length }], ...list.map((m) => [letters.get(m) || "", m.name, m.how, `${m.from ? `${m.from.toFixed(1)} to ` : ""}${m.cm.toFixed(1)}`, `\u00b1 ${m.tol}`])]));
  sheets.y += 0.1; sheets.words(`${girths.length ? `${girths.join(" ")} ` : ""}Measured on the stitching line, darts and pleats closed. Edges with a join zip keep SZUGAR's own tolerance, ${JOIN_INTERFACE.common.toleranceCm} cm in all, so that the halves meet; the others are usual for a single garment.`, { colour: SOFT, size: 0.31 });
}

// ---------------------------------------------------------------- part 4: the construction
const EDGE = { hem: "hem", bottom: "lower edge", edge: "outer edge", edge2: "outer edge", loop: "outer edge", seam: "caught end", centre: "fold", fold: "fold" };
/** The seam allowances, as the pieces are cut: [{cm, edges}], the usual one first. */
export function allowancesOf(parts) {
  const m = new Map(); let usual = 0, most = 0;
  for (const { draft: d, code } of parts) d.pieces.forEach((p, i) => { const o = p.outline, n = o.length; (p.segmentAllowances || []).forEach((a, k) => { const len = hypot(o[k][0] - o[(k + 1) % n][0], o[k][1] - o[(k + 1) % n][1]), key = round(a * 100) / 100, e = m.get(key) || { cm: key, length: 0, edges: new Map() }; e.length += len; let tag = Array.isArray(p.edgeTags) ? p.edgeTags[k] : Object.keys(p.edges || {}).find((x) => { const [q, r] = p.edges[x]; return r > q ? k >= q && k < r : k >= q || k < r; }); if (len > 0.01) { tag = key === 0 ? "fold" : EDGE[tag] || tag; e.edges.set(`${code}${i + 1}`, new Set([...(e.edges.get(`${code}${i + 1}`) || []), tag])); } m.set(key, e); }); });
  for (const [k, e] of m) if (e.length > most) { most = e.length; usual = k; }
  return [...m.values()].filter((e) => e.edges.size).sort((a, b) => (b.cm === usual) - (a.cm === usual) || b.cm - a.cm).map((e) => ({ cm: e.cm, usual: e.cm === usual, edges: e.edges }));
}
const own = (d, ...res) => (d.notes || []).filter((n) => res.some((r) => r.test(n))).map((n) => n.replace(/\ba (?=8|11|18)/g, "an "));
/** The order of work for one part: what its pieces need, one step a line. */
function stepsOf({ draft: d }, parts) {
  const s = d.summary, out = [], darts = d.pieces.some((p) => (p.darts || []).length), lace = adjuster(d, "side-lacing"), open = d.kind === "bodice" ? openingOf(d) : null, mate = (side, join) => others(parts, d, side, join), dart = "Sew the darts in each layer. Press those of side 1 towards the centre and those of side 2 away from it, so that the two lie flat together.";
  if (d.kind === "bodice") {
    if (lace) out.push(`Fuse a 3 cm strip of interfacing along the four laced edges of one layer, on the straight grain of the interfacing.`);
    if (darts) out.push(dart); if (has(d, "cap-sleeve") && s.capMode !== "set") out.push("Sew the shoulder seams in each layer, then the caps into the upper armholes, between the balance notches. Below them the cap and the armhole stay open."); if ((!has(d, "cap-sleeve") || s.capMode === "set") && piece(d, "front")?.edges?.shoulder) out.push("Sew the shoulder seams in each layer and press them open.");
    if (has(d, "cap-sleeve") && s.capMode === "set") out.push(`Set the sleeve head into the armhole of each layer${s.capCrownEaseCm ? `, easing in ${cm(s.capCrownEaseCm)} cm at the crown` : ""}. Leave its underarm edges open: they are laced with the sides.`);
    if (has(d, "collar")) out.push("Sew one collar layer to the neck edge of each layer."); out.push(...own(d, /^Keyhole neck/, /^Armlets/)); if (d.pieces.some((p) => (p.guides || []).some((g) => g.kind === "boning"))) out.push("Once the top edge is bagged out, stitch the 6 mm boning channel through both layers 1.5 cm below it and slip in the boning.");
    if (has(d, "underlay")) out.push("Bag out each lacing underlay on three sides, side 1 fabric to side 2 fabric. Lay its open long edge in the laced seam of the back, between the two layers.");
    out.push(`Place the two layers right sides together${open ? `, with one half of the ${cm(open.cm)} cm zip between them at each ${open.at} edge, teeth inwards` : ""}. Stitch round every edge${!has(d, "cap-sleeve") && d.shape3d.detachable ? (mate("attaches", "sleeve") ? ", with the fixed half of an armhole zip between the layers at each armhole" : ", both armholes too") : ""}, leaving a gap of about 12 cm in the hem to turn through.`);
    out.push(`Grade the allowances${lace ? " (1 cm or less at the laced edges, so that the eyelets clear them)" : ""}, clip the curves, turn, press the edges and close the gap by hand.`);
    if (lace) out.push(`Work the ${eyeletsOf(d) + capEyes(d)} eyelets last, through both layers and the strip.`); const lap = d.shape3d.lap; if (lap && parts.some((p) => /-base$/.test(p.draft.kind))) out.push(`Sew the ${lap.snaps} hidden snaps: balls inside the hem of the bodice, sockets on the waistband ${cm(lap.depthCm)} cm below its top.`);
  } else if (/-base$/.test(d.kind)) {
    const short = d.kind === "shorts-base"; out.push("Fuse the interfacing to the side 1 layer of both waistbands."); if (darts) out.push(`${dart} The small peaks on the waist edge fill the folded darts: cut them as drawn.`); out.push(...own(d, /^\d+ (knife|box) pleats/, /^Sew the pleats/));
    out.push(short ? `In each layer sew the inside legs, then the centre front and centre back as one crotch seam. Sew the side seams from the hem up to the foot of the vent, ${cm(s.ventDepthCm)} cm below the waist.` : `In each layer sew the centre back seam${piece(d, "front")?.onFold ? "" : " and the centre front seam"}. Sew the side seams from the hem up to the foot of the vent, ${cm(s.ventDepthCm)} cm below the waist.`);
    out.push("Place the layers right sides together, stitch the edges of both side vents, turn and press. The front carries the 3 cm lap under the back edge. Bar-tack across the foot of each vent."); out.push(...own(d, /vent \S+ cm: it is in the lip only/));
    if (adjuster(d, "waist-tabs")) out.push("Bag out the two tabs, one layer of each fabric, and work three buttonholes in each. Catch a tab in each end of the back waistband."); out.push(`Sew the waistbands to the waist edge, ${cm(s.waistbandWidthCm)} cm finished, and close them.`); if (adjuster(d, "waist-tabs")) out.push(`Sew a link button on each side of the front waistband, ${cm(adjuster(d, "waist-tabs").buttonFromSideCm)} cm from the side seam: a button on each face, joined through a thread shank.`);
    out.push(s.hemLipCm ? "Set the hidden zip and finish the hem as shown in the drawing of the join." : "Lay the zip tape between the two layers at the hem and stitch through all of them.");
  } else if (d.kind === "skirt-length") {
    const f = piece(d, "front"), b = piece(d, "back"), seams = [!has(d, "wrap") && "side seams", f && !f.onFold && !f.cutSingle && "centre front seam", b && !b.onFold && !b.cutSingle && "centre back seam"].filter(Boolean); if (seams.length) out.push(`Sew the ${listAnd(seams)} in each layer${(s.slits || []).length ? ", stopping at the notch of the slit" : ""}, and press them open.`);
    if (s.godets) out.push(`Set the ${s.godets.count} godets, each ${cm(s.godets.depthCm)} cm up from the hem: stitch from the point down, one side and then the other, pivoting at the point.`); if (s.gatherRatio > 1) out.push(`Gather the top edge of each layer to ${cm(s.joinCm)} cm, evenly between the seams.`); out.push(...own(d, /^Pleated:/, /^Wrap:/, /^It fastens/, /^The free edge is folded/, /^The grain runs round/));
    out.push(`Place the layers right sides together with the free half of the ${cm(s.joinCm)} cm zip between them at the top edge, starting at the ${JOIN_INTERFACE["skirt-length"].start}. Stitch, turn and press.`); if ((s.slits || []).length) out.push("Bag out the edges of the slit with the hem, and bar-tack its top.");
    if (/flared|circle|godet|trumpet/.test(s.silhouette || s.draftedAs || "")) out.push("Hang the skirt for a day before you level the hem: the bias drops.");
  } else if (d.kind === "trouser-leg") {
    if (s.crease) out.push("Join the two halves of each front along the crease. Press the seam flat, then fold on it and edge-stitch through both layers once they are together, so the crease shows on both faces."); out.push(...own(d, /^Hem split/)); out.push("Sew the side seams and the inside legs in each layer and press them open.");
    if (s.gatheredEdgeCm) out.push(`Gather the lower edge of each leg from ${cm(s.gatheredEdgeCm)} to ${cm(s.bandCm)} cm and sew on the ankle band. It closes with a buttonhole and a link button.`); out.push(...own(d, /^Cuff band/));
    out.push(`Place the layers right sides together with the free half of the ${cm(s.joinCm)} cm zip between them at the top edge, starting at the ${JOIN_INTERFACE["trouser-leg"].start}. Stitch, turn and press.`);
  } else if (d.kind === "sleeve") {
    const carried = d.pieces.some((p) => p.carried); out.push(...own(d, /^Puff/)); out.push("Sew the underarm seam in each layer and press it open."); const full = has(d, "cuff") ? edgeCm(piece(d, "sleeve"), "hem") : 0; if (full > s.hemCircumferenceCm + 1) out.push(`Gather the lower edge of each layer from ${cm(full)} to ${cm(s.hemCircumferenceCm)} cm.`); if (has(d, "cuff")) out.push(`Join the ends of each ${piece(d, "cuff").name.toLowerCase()} and sew it to the hem of the sleeve.`); out.push(...own(d, /^Hand length/));
    if (has(d, "sleeve")) out.push(`Put one layer inside the other, wrong sides together, and bag out the hem. Close the top edge with the zip tape between the layers, ${cm(s.topCircumferenceCm)} cm, starting at the ${JOIN_INTERFACE.sleeve.start}.`);
    if (carried) out.push(`Make up the sleeve head in the same way: the other half of that zip at its lower edge, and the free half of the armhole zip round the crown${s.crownEaseCm ? `, easing in ${cm(s.crownEaseCm)} cm` : ""}.${capEyes(d) ? ` Work the ${capEyes(d)} eyelets in its underarm edges, which are laced with the sides.` : ""}`);
  }
  return out;
}
/** The join in section, as it hangs: the base's two layers, the zip between them and the piece that zips on. */
function joinDrawing(x, y, lap, base, length) {
  const at = (pts) => pts.map(([a, b]) => [x + a, y + b]), L = (pts, o) => line(at(pts), o), label = (a, b, s, to, align = "left") => text(x + a, y + b + 0.1, 0.3, s, { align }) + line(at([[align === "left" ? a - 0.12 : a + 0.12, b], to]), { colour: BROWN, width: 0.014 }) + fill(circle(x + to[0], y + to[1], 0.045), BROWN); let s = "";
  const side = (m) => [[-0.42, 0], [-0.3, 0.9], [-0.16, 1.35], [-0.2, 1.7], [-0.62, 2.6], [-0.7, 4.7], [-0.62, 4.85], [-0.52, 4.7], [-0.5, 3.9]].map(([a, b]) => [4.6 + a * m, b]);
  s += L(side(1), { width: 0.06 }) + L(side(-1), { width: 0.06, colour: BROWN }); // side 1 in ink, side 2 in brown
  s += L([[4.6, 0.75], [4.6, 1.95]], { width: 0.05 }) + L([[4.38, 1.42], [4.82, 1.42]], { dash: "0.07 0.06", width: 0.03 }); // the tape, stitched through
  s += [0, 1, 2].map((i) => box(x + 4.52, y + 1.95 + i * 0.13, 0.16, 0.08, INK)).join(""); // the teeth
  s += L([[4.6, 2.36], [4.6, 3.3]], { width: 0.05 }) + L([[4.6, 2.75], [4.45, 3.0], [4.4, 3.5], [4.36, 6.1]], { width: 0.06 }) + L([[4.6, 2.75], [4.75, 3.0], [4.8, 3.5], [4.84, 6.1]], { width: 0.06, colour: BROWN }) + L([[4.4, 3.1], [4.8, 3.1]], { dash: "0.07 0.06", width: 0.03 });
  s += L([[2.7, 2.1], [2.7, 4.85]], { width: 0.02 }) + arrow([x + 2.7, y + 3], [x + 2.7, y + 2.1]) + arrow([x + 2.7, y + 3], [x + 2.7, y + 4.85]) + L([[2.5, 2.1], [4.4, 2.1]], { colour: RULE }) + L([[2.5, 4.85], [3.85, 4.85]], { colour: RULE }) + text(x + 2.55, y + 3.6, 0.34, `${cm(lap)} cm`, { bold: true, align: "right" });
  s += label(3.1, 0.3, `${upper(base)}, side 1`, [4.2, 0.3], "right") + label(6.1, 0.3, `${upper(base)}, side 2`, [5.0, 0.3]) + label(6.1, 1.1, "Zip tape, stitched through both layers", [4.62, 1.1]) + label(6.1, 2.1, "Zip teeth, pointing down", [4.68, 2.1]) + label(6.1, 3.7, "Lap hem, each layer turned up alone", [5.28, 3.7]) + label(6.1, 5.5, `${upper(length)}, both layers`, [4.84, 5.5]);
  return s;
}
function construction(sheets, { parts }) {
  sheets.part("Construction"); sheets.head("Seam allowances"); const all = allowancesOf(parts), hemDeep = all.find((a) => a.cm > 2);
  sheets.table([{ head: "Allowance", w: 2.4, bold: true }, { head: "Edges", w: 15 }], all.map((a) => { const by = new Map(); for (const [no, tags] of a.edges) { const k = listAnd([...tags].map((t) => String(t).replace(/-/g, " "))); by.set(k, [...(by.get(k) || []), no]); } const names = [...by].map(([k, nos]) => `${k} of ${listAnd(nos)}`).join("; "); return [`${cm(a.cm)} cm`, a.usual ? "Every edge not named below" : a.cm === 0 ? `None on a fold: ${[...a.edges.keys()].join(", ")}` : upper(names) + (a.cm > 2 ? ", trimmed to 1 cm once the hem is level" : "")]; }));
  sheets.y += 0.1; sheets.words("The allowances are already in the pattern: solid line to stitch, dashed line to cut.", { colour: SOFT, size: 0.31 });
  sheets.head("Order of work"); sheets.words("The two layers of a part are sewn separately first, then joined with their seams inside. The steps are general sewing guidance written from the pieces; follow your own order where it serves you better.", { colour: SOFT, size: 0.31 });
  let n = 1; for (const p of parts) { sheets.need(1.6); sheets.y += 0.62; sheets.put(text(PAGE.left, sheets.y, 0.35, `${p.code}  ${p.name}`, { bold: true })); sheets.y += 0.1; n = sheets.steps(stepsOf(p, parts), n); }
  const bases = parts.filter((p) => p.draft.summary.hemLipCm > 0);
  if (bases.length) {
    const d = bases[0].draft, lap = d.summary.hemLipCm, short = d.kind === "shorts-base", j = JOIN_INTERFACE[short ? "trouser-leg" : "skirt-length"], z = joinOf(d, "provides"), below = short ? "trouser leg" : "skirt length";
    sheets.need(12.2); sheets.head("The concealed join", 11); sheets.words(`The hem of the ${NOUN[d.kind]} runs ${cm(lap)} cm on past the zip and hangs over it, so the zip does not show from either side. In section:`); sheets.y += 0.35; sheets.put(joinDrawing(PAGE.left + 0.6, sheets.y, lap, NOUN[d.kind], below)); sheets.y += 6.3;
    sheets.steps([`Mark the zip line on both layers: ${short ? "LEG ZIP" : "HEM ZIP"} on the pattern, ${cm(lap)} cm above the finished hem.`, "Turn up and hem the lower edge of each layer on its own. The two hems are never joined: they make the lap.", `Lay the fixed half of the ${cm(z.zipLengthCm)} cm zip between the layers on the zip line, teeth down, starting at the ${j.start}. Stitch once through layer, tape and layer. That line, ${cm(lap)} cm above the hem, is the only stitching of the join that shows.`, `The ${below} carries the other half at its top edge. It zips on between the two hems, which then fall over it. Match its seams to the seams of the base.`]);
  }
  sheets.head("Pressing and hems"); const list = ["Test the iron on a scrap of each fabric. Press every seam flat, then open, before the next seam crosses it.", "Press curved seams over a ham, and roll each bagged edge so that the seam sits exactly on it: both faces are the right side."]; if (hemDeep) list.push(`Level the hem on the body first. Then stitch the two layers together at the hem line, trim the ${cm(hemDeep.cm)} cm allowance to 1 cm, turn and press.`); list.push("Press again from both faces when the piece is finished, keeping the iron off the zip teeth."); sheets.steps(list);
}

// ---------------------------------------------------------------- part 5: the pieces and the cut list
/** Every pattern piece: [{no, name, each, total, fold, piece}]; `each` is how many to cut in each of the two fabrics. */
export function cutListOf(parts) {
  return parts.flatMap(({ draft, code }) => draft.pieces.map((p, i) => ({ code, no: `${code}${i + 1}`, name: p.name, each: p.copies || 1, total: (p.copies || 1) * (draft.reversible === false ? 1 : 2), fold: !!p.onFold, pair: /pair/i.test(p.cut || ""), piece: p })));
}
const span = (pts) => [min(...pts.map((p) => p[0])), min(...pts.map((p) => p[1])), max(...pts.map((p) => p[0])), max(...pts.map((p) => p[1]))];
function cutList(sheets, { parts }) {
  const list = cutListOf(parts), boxes = new Map(list.map((c) => [c, span(c.piece.cutLine && c.piece.cutLine.length ? c.piece.cutLine : c.piece.outline)])), GAP = 0.55, CAP = 1.25;
  // the largest scale at which they all lie on one page, or on two
  const shelves = (k) => { const rows = []; for (const p of parts) { let row = { part: p, items: [], w: 0, h: 0 }; rows.push(row); for (const c of list.filter((q) => q.code === p.code)) { const b = boxes.get(c), w = max((b[2] - b[0]) * k, 2.75), h = (b[3] - b[1]) * k; if (row.items.length && row.w + w > WIDE) { row = { items: [], w: 0, h: 0 }; rows.push(row); } row.items.push({ c, w, h, x: row.w }); row.w += w + GAP; row.h = max(row.h, h); } } return rows; };
  // (as few pages as they can take with the cut list, and then as large as that allows)
  const HEAD = 0.75, room = PAGE.bottom - 5, sheetsAt = (k) => { const rows = shelves(k); if (rows.some((r) => r.h + CAP + 0.75 > room || r.w - GAP > WIDE)) return Infinity; let n = 1, y = 0; for (const h of [...rows.map((r) => r.h + CAP + (r.part ? HEAD : 0.15)), 2.4 + list.length * 0.633]) { if (y && y + h > room) { n++; y = 0; } y += h; } return n; };
  const scales = [5, 6, 7, 8, 9, 10, 12, 15, 20], fewest = min(...scales.map((n) => sheetsAt(1 / n))), k = 1 / scales.find((n) => sheetsAt(1 / n) === fewest);
  sheets.part("Pattern pieces and cut list", `Drawn at 1:${round(1 / k)}. Solid line: stitching. Dashed line: cutting. The arrow is the straight grain. Cut every piece in both fabrics, side 1 and side 2.`);
  for (const r of shelves(k)) {
    const h = r.h + CAP + (r.part ? 0.75 : 0.15); sheets.need(h); if (r.part) { sheets.y += 0.5; sheets.put(text(PAGE.left, sheets.y, 0.35, `${r.part.code}  ${r.part.name}`, { bold: true })); sheets.y += 0.25; } else sheets.y += 0.15;
    for (const { c, w, h: tallOne, x } of r.items) {
      const p = c.piece, b = boxes.get(c), ox = PAGE.left + x + (w - (b[2] - b[0]) * k) / 2 - b[0] * k, oy = sheets.y - b[1] * k, at = (pts) => pts.map((q) => [ox + q[0] * k, oy + q[1] * k]);
      let s = p.cutLine && p.cutLine.length ? fill(at(p.cutLine), "#FBF8F3") + line(at(p.cutLine), { width: 0.014, dash: "0.07 0.05", close: true }) : ""; s += line(at(p.outline), { width: 0.032, close: true }); for (const hole of p.holes || []) if (Array.isArray(hole) && hole.length > 2) s += line(at(hole), { width: 0.032, close: true });
      for (const q of p.darts || []) s += line(at([q.legs[0], q.apex, q.legs[1]]), { width: 0.014 }); for (const g of p.guides || []) if (g.kind === "line" && /ZIP|slit|godet/i.test(g.label || "")) s += line(at(g.points || [g.from, g.to]), { width: 0.016, dash: "0.16 0.07" });
      for (const m of p.marks || []) if (/eyelet|button|snap/.test(m.type)) s += line(circle(ox + m.at[0] * k, oy + m.at[1] * k, 0.03), { width: 0.01, close: true });
      const g = p.grainline; if (g) { const [a, e] = at([g.from, g.to]); s += line([a, e], { width: 0.018, colour: BROWN }) + arrow(a, e, 0.14, BROWN) + arrow(e, a, 0.14, BROWN); }
      // (the fold: the edge without an allowance)
      if (c.fold) { const f = (p.guides || []).find((q) => q.kind === "fold"), [a, e] = at(f && (f.from || f.points) ? (f.from ? [f.from, f.to] : [f.points[0], f.points.at(-1)]) : [[b[0], b[1]], [b[0], b[3]]]); s += line([a, e], { width: 0.055, colour: BROWN }); }
      const cap = sheets.y + r.h + 0.38; s += text(PAGE.left + x, cap, 0.29, c.no, { bold: true, colour: BROWN }) + wrap(c.name, w + GAP - 0.75, 0.29, true).slice(0, 2).map((l, i) => text(PAGE.left + x + 0.62, cap + i * 0.36, 0.29, l, { bold: true })).join(""); const extra = wrap(c.name, w + GAP - 0.75, 0.29, true).length > 1 ? 0.36 : 0; s += text(PAGE.left + x + 0.62, cap + 0.36 + extra, 0.27, c.fold ? `${c.each} on fold` : `Cut ${c.each}`, { colour: SOFT }); sheets.put(s);
    }
    sheets.y += r.h + CAP;
  }
  const fused = new Set(interfacingOf(parts).map((f) => f.no)), strips = new Set(interfacingOf(parts).filter((f) => /strip/.test(f.what)).map((f) => f.no)), sizeOf2 = (p) => { const b = span(p.outline); return `${cm(b[2] - b[0])} x ${cm(b[3] - b[1])}`; };
  sheets.head("Cut list", min(20, 1.4 + list.length * 0.633)); sheets.table([{ head: "Piece", w: 1.4, bold: true }, { head: "Name", w: 4.8 }, { head: "Side 1", w: 1.5, align: "right" }, { head: "Side 2", w: 1.5, align: "right" }, { head: "In all", w: 1.5, align: "right", bold: true }, { head: "How", w: 2.6 }, { head: "Net size, cm", w: 2.3 }, { head: "Interfacing", w: 1.8 }], list.map((c) => [c.no, c.name, String(c.each), c.total > c.each ? String(c.each) : "", String(c.total), c.fold ? "on the fold" : c.pair ? "a mirrored pair" : c.each > 1 ? "all alike" : "", sizeOf2(c.piece), strips.has(c.no) ? "strips" : fused.has(c.no) ? "side 1" : ""]));
  sheets.y += 0.1; sheets.words(`${list.length} pattern pieces, ${list.reduce((t, c) => t + c.total, 0)} pieces of fabric. Net size is the pattern piece without its allowances; a piece on the fold is half the finished width.`, { colour: SOFT, size: 0.31 });
}

// ---------------------------------------------------------------- the file
/**
 * The tech pack of the outfit on the mannequin.
 *
 * :param page: the StudioPage (App.page)
 * :param seamstress: {name, town} prints "Prepared for ..." on the first page; null leaves it out
 * :param date: the date on the first page
 * :return: the PDF's bytes (Uint8Array), or null when nothing is on the mannequin
 */
export function techPack(page, { seamstress = null, date = new Date() } = {}) {
  const parts = partsList(page); if (!parts.length) return null;
  let flats = null; try { flats = technicalFlats(page); } catch (err) { console.error(err); }
  const name = nameFor(page), size = sizeOf(page), it = { page, parts, flats, name, size, date, seamstress }, sheets = new Sheets();
  styleSheet(sheets, it); materials(sheets, it); measurements(sheets, it); construction(sheets, it); cutList(sheets, it);
  return sheets.file({ name, size: size.short });
}
/** The parts the pack is about, lettered in the order they are made; none on a bare mannequin. */
export function partsList(page) { return page && page.modules && page.modules.length && page.derived ? partsOf(page) : []; }
/** The file's name: szugar-tech-pack-halo-wide-legs-uk-6.pdf */
export function techPackName(page) {
  const slug = (s) => bytesOf(s).map((b) => String.fromCharCode(b)).join("").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const parts = partsList(page); return `${["szugar-tech-pack", parts.length ? slug(nameFor(page)).slice(0, 60).replace(/-+$/, "") : "", parts.length ? `uk-${sizeOf(page).uk}` : ""].filter(Boolean).join("-")}.pdf`;
}
