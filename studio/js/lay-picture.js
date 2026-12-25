// The cloth of a look (or of one design) after its pieces are cut out of it: a picture of what is really left. The shapes
// are the cutting layout's own (garments/common.js estimateFabric), opened out flat: a lay cut on folded cloth has every piece
// twice, mirrored. The small makes lie in it as chalk lines, where offcut-makes.js placeMakes found room for their pieces.
import { _internals } from "./drafting.js";
import { piecesOf } from "./garments/common.js";

const { transformCut } = _internals;
const NS = "http://www.w3.org/2000/svg";
const r1 = (n) => Math.round(n * 10) / 10;

/**
 * One lay as shapes, in cm: across the cloth (x) and along it (y).
 * cloth: a row of page.derived.fabric.left (lays, offcutsCm); at: which of its lays; drafts: the drafts its pieces come from;
 * put: placeMakes(cloth, makes). Gives {width, length, cut: [{id, points}], makes: [{id, x, y, w, l}]}.
 */
export function cutCloth(cloth, at, drafts, put = []) {
  const { est, idx, offcutAt } = cloth.lays[at], half = est.foldedWidthCm, folded = !!est.folded, width = folded ? 2 * half : half;
  // (layer 0 lies to the right of the fold, layer 1 to the left)
  const across = (x, layer) => (folded ? (layer ? half - x : half + x) : x);
  const byId = new Map(piecesOf({ drafts: idx.map((i) => drafts[i]) }).map((p) => [p.id, p])), cut = [];
  for (const pl of est.layout) {
    const p = byId.get(pl.pieceId); if (!p) continue;
    const t = transformCut(p, { rotated: pl.rotated, flipped: pl.flipped, opened: pl.opened });
    for (const layer of folded ? [0, 1] : [0]) for (const poly of t.polys) {
      cut.push({ id: p.id, points: poly.map(([x, y]) => [r1(across(pl.x + x, layer)), r1(pl.y + y)]) });
    }
  }
  const first = cloth.lays.slice(0, at).reduce((n, l) => n + l.offcutsCm.length, 0);
  const makes = put.filter((m) => m.offcut >= first && m.offcut < first + offcutAt.length).map((m) => {
    const [x0, y0, layer] = offcutAt[m.offcut - first], a = across(x0 + m.x, layer), b = across(x0 + m.x + m.w, layer);
    return { id: m.id, x: r1(Math.min(a, b)), y: r1(y0 + m.y), w: r1(m.w), l: r1(m.l) };
  });
  return { width: r1(width), length: r1(est.lengthCm), cut, makes };
}

const rgb = (hex) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "")); const n = m ? parseInt(m[1], 16) : 0xcdbfa8; return [n >> 16, (n >> 8) & 255, n & 255]; };
const light = (hex) => { const [r, g, b] = rgb(hex); return 0.3 * r + 0.59 * g + 0.11 * b > 150; };

/** The picture (an SVG element): the cloth in its colour, holes where the garment was cut, the makes numbered in chalk. order: the ids, in the order of their numbers. */
export function layPicture(shape, { colour, order = [], says = "" } = {}) {
  const el = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); if (text !== undefined) n.textContent = text; return n; };
  // the longer way of the cloth runs across the page
  const long = shape.length >= shape.width, W = long ? shape.length : shape.width, H = long ? shape.width : shape.length, at = ([x, y]) => (long ? [y, x] : [x, y]);
  const svg = el("svg", { viewBox: `-1 -1 ${r1(W + 2)} ${r1(H + 2)}`, class: `lay-cut${light(colour) ? " is-light" : ""}`, role: "img" });
  svg.append(el("title", {}, says), el("rect", { class: "lay-cloth", x: 0, y: 0, width: W, height: H, fill: `rgb(${rgb(colour).join(",")})` }));
  svg.append(el("path", { class: "lay-hole", d: shape.cut.map((c) => `M${c.points.map((p) => at(p).map(r1).join(" ")).join("L")}Z`).join("") }));
  const size = Math.max(5.5, W / 26);
  for (const m of shape.makes) {
    const [x, y] = at([m.x, m.y]), [w, h] = at([m.w, m.l]), n = order.indexOf(m.id) + 1;
    svg.append(el("rect", { class: "lay-make", x, y, width: w, height: h }));
    const s = Math.min(size, 0.8 * Math.min(w, h));
    svg.append(el("text", { class: "lay-n", x: r1(x + w / 2), y: r1(y + h / 2), "font-size": r1(s) }, String(n || "")));
  }
  return svg;
}
