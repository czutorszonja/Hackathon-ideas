// The embroidery and the prints of a design as something to have made: the artwork drawn afresh on each flat pattern
// piece at real size, what stitching or printing it would take, and the two files for the people who do it (an
// embroidery studio, a fabric printer). The mannequin shows the same motifs, laid on the garment as it hangs
// (needlework.js); here they are set out piece by piece and stop before every seam, so the pieces still sew together.
//
// Not proven: nobody has stitched or printed one. The stitch counts and the prices are estimates (the figures below),
// and an embroidery studio turns the artwork into its own machine's stitches.
import { decorFor, decorWords, threadOf, shapesOf, SURFACE_WORKS } from "./decoration.js";
import { num, label } from "./pattern-pdf.js";

const { min, max, hypot, floor, ceil, round, abs, sin, cos, atan2, PI } = Math;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => min(b, max(a, v));

// ---------------------------------------------------------------- what it takes
/**
 * Stitches in 1 cm² of worked motif: between satin stitch (about 55) and a full filling (about 270). An embroidery studio's
 * price in pounds for 1,000 stitches, and for setting up the artwork of one piece. Sequins and beads in 1 cm², sewn by hand,
 * so many an hour at the maker's rate (prices.js HOURLY). Printed fabric, pounds a metre with the fabric in it.
 */
export const RATES = Object.freeze({ stitches: 150, perThousand: 1, setUp: 30, sequins: 12, beads: 6.5, sewnAnHour: 400, hourly: 15, printed: 22, printWidth: 140 });
/**
 * :param areas: {embroidery, sequins, beads, print}: cm² of worked motif in the whole garment (print: 1 or 0)
 * :param pieces: how many different pattern pieces carry embroidery
 * :param metres: the printed fabric, m
 */
export function costOf(areas, pieces, metres) {
  const near = (n, by) => round(n / by) * by, stitches = near((areas.embroidery || 0) * RATES.stitches, 1000), count = (w) => near((areas[w] || 0) * RATES[w], 100), sewn = count("sequins") + count("beads"), hours = ceil((sewn / RATES.sewnAnHour) * 2) / 2;
  const stitched = stitches ? (stitches / 1000) * RATES.perThousand + pieces * RATES.setUp : 0;
  return { stitches, sequins: count("sequins"), beads: count("beads"), hours, stitchedGBP: near(stitched + hours * RATES.hourly, 5), printMetres: metres, printedGBP: near(metres * RATES.printed, 5) };
}

// ---------------------------------------------------------------- a flat pattern piece as something to draw on
const PANELS = { bodice: ["front", "back", "cap-sleeve"], sleeve: ["sleeve"], "skirt-base": ["front", "back"], "skirt-length": ["front", "back", "godet"], "shorts-base": ["front", "back"], "trouser-leg": ["front", "back"] };
const partOf = (id) => String(id).split("/").pop();
/** True for the pieces of a garment that carry work: not its bands, tabs and underlays. */
export const carries = (kind, piece) => (PANELS[kind] || []).includes(partOf(piece.id));

const near = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = x * x + y * y, u = l ? clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / l, 0, 1) : 0; return hypot(p[0] - a[0] - u * x, p[1] - a[1] - u * y); };
const inside = (poly, [x, y]) => { let hit = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit; } return hit; };
/** The same outline with a point at least every half centimetre. */
const fine = (P, step = 0.5) => P.flatMap((a, i) => { const b = P[(i + 1) % P.length], m = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)); return Array.from({ length: m }, (_, k) => [lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); });
/** Both halves of a piece cut on the fold, as one shape: its right half and the mirror image of it. */
const doubled = (P, cx) => { const n = P.length, right = (p) => p[0] >= cx - 0.02, on = P.findIndex((p, i) => right(p) && P[(i + n - 1) % n][0] < cx + 0.06 && P[(i + 1) % n][0] > cx + 0.06), R = [...P.slice(max(0, on)), ...P.slice(0, max(0, on))].filter(right); return [...R, ...[...R].reverse().map(([x, y]) => [2 * cx - x, y])]; };
/** The outline from point `from`, away from the middle line, to the next corner (or to point `to`). */
function edgeFrom(P, from, dir, { to = null } = {}) {
  const n = P.length, out = [P[from]]; let run = 0;
  for (let k = 1; k < n; k++) {
    const i = (from + dir * k + n * k) % n, q = P[i]; run += hypot(q[0] - out.at(-1)[0], q[1] - out.at(-1)[1]); out.push(q); if (to !== null) { if (i === to) break; continue; }
    // how much the outline turns here, over 1.2 cm on either side
    const look = (s) => { let d = 0, p = q; for (let m = 1; m < n; m++) { const z = P[(i + s * m + n * m) % n], l = hypot(z[0] - p[0], z[1] - p[1]); if (d + l >= 1.2) { const u = (1.2 - d) / l; return [lerp(p[0], z[0], u), lerp(p[1], z[1], u)]; } d += l; p = z; } return p; };
    const a = look(-dir), b = look(dir), t = abs(atan2((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]), (q[0] - a[0]) * (b[0] - q[0]) + (q[1] - a[1]) * (b[1] - q[1])));
    if (run > 2 && t > 0.72) break;
  }
  return out;
}
/** The same piece seen from its other side: a leg that is split at one side has two different halves, and each is drawn as a right half. */
const mirrored = (piece, cx) => { const M = ([x, y]) => [2 * cx - x, y], over = (P) => P.map(M).reverse(); return { ...piece, outline: over(piece.outline), cutLine: over(piece.cutLine), darts: (piece.darts || []).map((d) => ({ ...d, legs: d.legs.map(M).reverse(), apex: M(d.apex) })), guides: (piece.guides || []).map((g) => ({ ...g, from: M(g.from), to: M(g.to) })) }; };
/**
 * One flat pattern piece in the terms of needlework.js panelOf: a place is (a, t), a from 0 on the middle line to 1 at the
 * side, t cm down the piece as it hangs. On a flared skirt the level lines are arcs, so the motifs stand upright all round it.
 *
 * :param piece: a drafted piece {id, outline, cutLine, onFold, copies, darts}, cm
 * :param clear: cm kept free at every seam
 * :param opened: draw both halves of a piece that is two halves sewn together
 * :param bleed: for a print: over the seams and darts and out to the cutting line, as printed fabric has it
 * :return: {kind, shape, seams, darts, cx, mirror, box, flat(a, t): [x, y, cos, sin], ...} or null
 */
export function flatPanel(kind, piece, { clear = 0.7, opened = false, bleed = false, twin = false } = {}) {
  const O = fine(piece.outline), C = bleed ? fine(piece.cutLine) : O, xs = O.map((p) => p[0]), ys = O.map((p) => p[1]), left = min(...xs), right = max(...xs), n = O.length; if (n < 4) return null;
  const leg = /^(trouser|shorts)/.test(kind), arm = kind === "sleeve", centred = !leg && !arm && !/^(cap-sleeve|godet)$/.test(partOf(piece.id));
  // a front or a back has its middle line on its left edge; a sleeve or a leg is drawn from the line down its middle
  const highest = ys.indexOf(min(...ys)), cx = centred ? left : arm || !leg ? xs[highest] : (left + right) / 2, mirror = !centred || piece.onFold || opened || bleed;
  const reach = centred ? right - cx : (bleed ? max : min)(right - cx, cx - left), onLine = (p) => centred && p[0] < cx + 0.06;
  const half = (x) => cx + abs(x - cx), whole = (p) => { const q = [2 * cx - p[0], p[1]]; return bleed ? inside(C, p) || (!centred && inside(C, q)) : inside(O, p) && (centred || inside(O, q)); };
  // the edges, walked from the middle line outwards
  const line = O.map((p, i) => i).filter((i) => (centred ? onLine(O[i]) : true)), pick = (better) => line.reduce((m, i) => (better(O[i], O[m]) ? i : m), line[0]);
  const upper = centred ? pick((p, q) => p[1] < q[1]) : highest, lower = centred ? pick((p, q) => p[1] > q[1]) : O.reduce((m, p, i) => (abs(p[0] - cx) - 0.02 * p[1] * 10 < abs(O[m][0] - cx) - 0.02 * O[m][1] * 10 && p[1] > lerp(min(...ys), max(...ys), 0.6) ? i : m), O.findIndex((p) => p[1] === max(...ys)));
  const outward = (i) => { const go = (d) => { let r = 0, k = i; while (r < 2) { const z = (k + d + n) % n; r += hypot(O[z][0] - O[k][0], O[z][1] - O[k][1]); k = z; if (k === i) break; } return O[k][0]; }; return go(1) >= go(-1) ? 1 : -1; };
  const topEdge = edgeFrom(O, upper, outward(upper), kind === "bodice" && centred ? { to: highest } : {}), hemEdge = edgeFrom(O, lower, outward(lower));
  // a slit is an edge too: the hem's own line goes up one side of it and round its top, as it does on the sewn piece
  const slits = centred || leg ? (piece.guides || []).filter((g) => g.slit).map(({ from: p, to: q }) => (p[1] > q[1] ? { from: p, to: q } : { from: q, to: p })) : [], climb = (from, dir, top) => { const out = []; for (let k = 1; k < n; k++) { const q = O[(from + dir * k + n * k) % n]; if (q[1] < top) break; out.push(q); } return out; }, dir = outward(lower);
  const middleSlit = centred && slits.find((s) => abs(s.from[0] - cx) < 0.3 && abs(s.to[0] - cx) < 0.3), sideSlit = slits.find((s) => hypot(s.from[0] - hemEdge.at(-1)[0], s.from[1] - hemEdge.at(-1)[1]) < 1.5);
  const lowEdge = [...(middleSlit ? climb(lower, -dir, middleSlit.to[1]).reverse() : []), ...hemEdge, ...(sideSlit ? climb(O.indexOf(hemEdge.at(-1)), dir, sideSlit.to[1]) : [])];
  // the lines the piece hangs by: straight down, or fanned out from the point where its middle and its side would meet
  let apex = null, fan = 0; if (/^skirt/.test(kind) && centred) { const p = topEdge.at(-1), q = hemEdge.at(-1), dx = q[0] - p[0], dy = q[1] - p[1]; fan = atan2(dx, max(dy, 1e-6)); if (fan > 0.06 && p[0] > cx + 1) apex = p[1] - (p[0] - cx) / Math.tan(min(fan, PI / 2 - 1e-3)); else fan = 0; }
  const flat = (a, t) => { if (!fan) return [cx + a * reach, t, 1, 0]; const th = a * fan; return [cx + sin(th) * t, apex + cos(th) * t, cos(th), -sin(th)]; };
  const back = (x, y) => (fan ? [atan2(x - cx, y - apex) / fan, hypot(x - cx, y - apex)] : [(x - cx) / reach, y]);
  const T = C.filter((p) => p[0] >= cx - 0.01).map((p) => back(...p)[1]), t0 = min(...T), t1 = max(...T), H = max(1, t1 - t0);
  const start = centred ? max(0, O.findIndex((p, i) => onLine(p) && !onLine(O[(i + 1) % n]))) : 0, ring = [...O.slice(start), ...O.slice(0, start)];
  const seams = []; for (let i = 0, cur = null; i <= n; i++) { const a = ring[i % n], b = ring[(i + 1) % n]; if (i === n || (mirror && onLine(a) && onLine(b))) { cur = null; continue; } if (!cur) seams.push((cur = [a])); cur.push(b); }
  if (mirror && middleSlit && !bleed) seams.push([middleSlit.from, middleSlit.to]);
  const both = centred && (piece.onFold || opened); if (both) for (const e of [...seams]) seams.push(e.map(([x, y]) => [2 * cx - x, y]));
  const shape = both ? doubled(bleed ? C : ring, cx) : bleed ? C : ring;
  const darts = (piece.darts || []).map((d) => [d.legs[0], d.apex, d.legs[1]]); if (both) for (const d of [...darts]) darts.push(d.map(([x, y]) => [2 * cx - x, y]));
  const NA = 72, NT = max(6, ceil(H * 2)), has = new Uint8Array(NA * NT), cuts = bleed ? [] : slits.map((s) => [s.from, s.to]), segs = [...(bleed ? [] : seams).flatMap((e) => e.slice(1).map((q, i) => [e[i], q])), ...cuts].filter(([p, q]) => max(p[0], q[0]) > cx - 2);
  for (let i = 0; i < NA; i++) for (let j = 0; j < NT; j++) { const [x, y] = flat((i + 0.5) / NA, t0 + ((j + 0.5) / NT) * H), p = [x, y]; if (!whole(p) || segs.some(([a, b]) => min(a[1], b[1]) - clear < y && max(a[1], b[1]) + clear > y && near(p, a, b) < clear) || (!bleed && darts.some((d) => inside(d, p) || near(p, d[0], d[1]) < 0.4 || near(p, d[1], d[2]) < 0.4))) continue; has[i * NT + j] = 1; }
  if (!has.some(Boolean)) return null;
  const there = (a, t) => { const j = floor(((t - t0) / H) * NT); return a >= 0 && a <= 1 && j >= 0 && j < NT && has[min(NA - 1, floor(a * NA)) * NT + j] === 1; };
  const rim = (from, step) => { const f = Array.from({ length: NA }, (_, i) => { let j = from; while (j >= 0 && j < NT && !has[i * NT + j]) j += step; return j < 0 || j >= NT ? null : t0 + ((j + (step > 0 ? 0 : 1)) / NT) * H; }); for (let i = 1; i < NA; i++) f[i] ??= f[i - 1]; for (let i = NA - 2; i >= 0; i--) f[i] ??= f[i + 1]; return (a) => { const x = clamp(a * NA - 0.5, 0, NA - 1.001), i = floor(x); return lerp(f[i], f[i + 1], x - i); }; };
  const sx = fan ? (a, t) => max(4, fan * t) : () => reach; let area = 0; for (let i = 0; i < NA; i++) for (let j = 0; j < NT; j++) if (has[i * NT + j]) area += (sx(0, t0 + ((j + 0.5) / NT) * H) / NA) * (H / NT);
  /** A line along the neckline, the waist or the lower edge, `inset` cm in from it and `stop` cm short of a seam: [{q: [a, t], d}]. */
  const run = (place, inset, stop) => {
    const src = place === "neckline" || place === "waist" ? topEdge : lowEdge, L = [src[0]]; for (let i = 1; i < src.length; i++) { const a = src[i - 1], b = src[i], l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, ceil(l / 0.4)); for (let k = 1; k <= m; k++) L.push([lerp(a[0], b[0], k / m), lerp(a[1], b[1], k / m)]); }
    const mids = centred ? (p) => [p[0], p[1]] : (p) => [half(p[0]), p[1]], other = segs.filter(([a, b]) => !src.includes(a) || !src.includes(b)); let out = [], d = 0;
    const keep = (p) => { if (inside(O, p) && !other.some(([u, v]) => near(p, u, v) < stop && !(mirror && onLine(u) && onLine(v))) && !L.some((z) => hypot(z[0] - p[0], z[1] - p[1]) < inset * 0.93)) out.push(p); };
    // round the top of a slit: from beside it to straight above it
    const round90 = (at, to) => { const l = hypot(at[0] - to[0], at[1] - to[1]) || 1, up = [(at[0] - to[0]) / l, (at[1] - to[1]) / l], N = [-up[1], up[0]].map((x) => x * (inside(O, [at[0] - up[1] * 0.8 - up[0], at[1] + up[0] * 0.8 - up[1]]) ? 1 : -1)); return Array.from({ length: 9 }, (_, i) => { const a = ((i + 1) / 9) * (PI / 2); return [at[0] + inset * (N[0] * cos(a) + up[0] * sin(a)), at[1] + inset * (N[1] * cos(a) + up[1] * sin(a))]; }); };
    if (src === lowEdge && middleSlit) round90(L[0], L[min(3, L.length - 1)]).reverse().forEach((p) => keep([max(cx, p[0]), p[1]]));
    for (let i = 0; i < L.length; i++) { const a = L[max(0, i - 3)], b = L[min(L.length - 1, i + 3)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, N = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = whole([L[i][0] + N[0] * 0.8, L[i][1] + N[1] * 0.8]) || !whole([L[i][0] - N[0] * 0.8, L[i][1] - N[1] * 0.8]) ? 1 : -1, p = mids([max(cx, L[i][0] + s * N[0] * inset), L[i][1] + s * N[1] * inset]); keep(p); }
    if (src === lowEdge && sideSlit) round90(L.at(-1), L[max(0, L.length - 4)]).forEach(keep);
    // (a vine swings round the corner between slit and hem; the plain lines beside the edge turn it sharply)
    if (src === lowEdge && src !== hemEdge && slits.length && inset > 4 && inset < 9) for (let k = 0; k < 30; k++) out = out.map((p, i) => (i && i < out.length - 1 ? [0, 1].map((x) => (out[i - 1][x] + 2 * p[x] + out[i + 1][x]) / 4) : p));
    out = out.map((p, i) => { if (i) d += hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]); return { q: back(...p), d }; }); return out;
  };
  const K = piece.cutLine, kx = K.map((p) => p[0]), ky = K.map((p) => p[1]), pad = 0.4, bx1 = max(...kx, right), bx0 = both ? 2 * cx - bx1 : min(...kx, left);
  return { kind, id: piece.id, shape, seams, darts, clear, bleed, both, cx, mirror, middles: mirror ? [0] : [], box: [bx0 - pad, min(...ky, ...ys) - pad, bx1 + pad, max(...ky, ...ys) + pad], flat, back, t0, t1, H, sx, sy: () => 1, there, top: rim(0, 1), low: rim(NT - 1, -1), wide: sx(0, t1), area, arm, leg, run, twin: leg && slits.length && !twin ? flatPanel(kind, mirrored(piece, cx), { clear, opened, bleed, twin: true }) : null, edges: { top: topEdge, low: lowEdge } };
}

// ---------------------------------------------------------------- the design's own artwork, piece by piece
const UNDER = { "skirt-base": ["skirt-length"], "shorts-base": ["trouser-leg"], bodice: ["skirt-base", "shorts-base"] };
const FOR_PART = { front: (d) => d.place !== "back", back: (d) => d.place !== "front", "cap-sleeve": (d) => ["all-over", "falling"].includes(d.place), godet: (d) => ["all-over", "rising", "hem"].includes(d.place) };
/**
 * What there is to stitch or print: [{draft, piece, panel, items, copies, joined}].
 *
 * :param drafts: the page's drafts with their decor and faces (App.previewDrafts)
 * :param only: the indexes of the pieces wanted; every piece when left out
 * joined: both halves are drawn as one, because a motif lies across their seam: that seam is sewn first
 */
export function artworkPlan(drafts, only = null) {
  const out = [];
  for (const draft of drafts) {
    if (only && !only.includes(draft.index)) continue;
    const items = decorFor(draft.kind, draft.decor, { below: drafts.some((d) => (UNDER[draft.kind] || []).includes(d.kind)) }).filter((d) => SURFACE_WORKS.includes(d.work) && !d.ready); if (!items.length) continue;
    for (const piece of draft.pieces.filter((p) => carries(draft.kind, p))) {
      const mine = items.filter(FOR_PART[partOf(piece.id)] || (() => true)); if (!mine.length) continue;
      const joined = !piece.onFold && partOf(piece.id) !== "sleeve" && mine.some((d) => d.place === "front" || d.place === "back"), panel = flatPanel(draft.kind, piece, { opened: joined }); if (!panel) continue;
      out.push({ draft, piece, panel, print: mine.some((d) => d.work === "print") ? flatPanel(draft.kind, piece, { opened: joined, bleed: true }) : null, items: mine, joined, copies: joined ? 1 : piece.copies || 1 });
    }
  }
  return out;
}
/** The pieces somebody stitches, and the pieces a printer prints: its prints, or the whole design as a print where nothing in it is one. */
export const waysOf = (plan) => ({ stitched: plan.filter((p) => p.items.some((d) => d.work !== "print")), printed: plan.some((p) => p.print) ? plan.filter((p) => p.print).map((p) => ({ ...p, items: p.items.filter((d) => d.work === "print") })) : plan });
const baseOf = (draft) => (draft.faces && draft.faces.side1 && draft.faces.side1.colors ? draft.faces.side1.colors[0] : "#888888");
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = max(2, round(w)); c.height = max(2, round(h)); return c; };
/** The cutting line as one shape: both halves of a piece cut on the fold, or of two halves joined first. */
export const cutOf = ({ piece, panel }) => (panel.both ? doubled(fine(piece.cutLine), panel.cx) : piece.cutLine);

/** One piece drawn at `px` points to the cm on its own fabric's colour: {canvas, cm2: {embroidery, sequins, beads}}. */
export function drawPiece(part, flatwork, px) {
  const { panel, draft, items } = part, base = baseOf(draft), [x0, y0, x1, y1] = panel.box, c = canvas((x1 - x0) * px, (y1 - y0) * px), g = c.getContext("2d"), cm2 = {};
  g.fillStyle = base; g.fillRect(0, 0, c.width, c.height);
  const prints = items.filter((d) => d.work === "print"), sewn = items.filter((d) => d.work !== "print");
  for (const w of [...(prints.length ? flatwork(part.print, prints, { base, px }) : []), ...(sewn.length ? flatwork(panel, sewn, { base, px }) : [])]) {
    g.drawImage(w.canvas, 0, 0);
    // how much of the fabric the stitching covers, counted on a small copy
    if (w.item.work === "print") { w.canvas.width = 0; continue; }
    const q = min(px, 8), m = canvas((x1 - x0) * q, (y1 - y0) * q), h = m.getContext("2d", { willReadFrequently: true }); h.drawImage(w.canvas, 0, 0, m.width, m.height); const D = h.getImageData(0, 0, m.width, m.height).data; let sum = 0; for (let i = 3; i < D.length; i += 4) sum += D[i]; cm2[w.item.work] = (cm2[w.item.work] || 0) + (sum / 255 / (q * q)) * part.copies;
    w.canvas.width = 0;
  }
  return { canvas: c, cm2 };
}

/** Every piece of the decorated garments laid out for a fabric printer, all the same way up: {width, length, metres, places: [{draft, piece, part, x, y, flip, whole}]}. */
export function printLayout(drafts, plan, { width = RATES.printWidth, gap = 1.6, head = 1 } = {}) {
  const decorated = [...new Set(plan.map((p) => p.draft))], units = [];
  for (const draft of decorated) for (const piece of draft.pieces) {
    const C = piece.cutLine, x0 = min(...C.map((p) => p[0])), x1 = max(...C.map((p) => p[0])), y0 = min(...C.map((p) => p[1])), y1 = max(...C.map((p) => p[1])), part = plan.find((p) => p.draft === draft && p.piece === piece) || null;
    for (let i = 0; i < (piece.onFold ? 1 : piece.copies || 1); i++) units.push({ draft, piece, part, whole: !!piece.onFold, flip: !piece.onFold && i % 2 === 1 && /pair/i.test(piece.cut || ""), x0, x1, y0, y1, w: piece.onFold ? 2 * x1 : x1 - x0, h: y1 - y0 });
  }
  units.sort((a, b) => b.h - a.h); const rows = [];
  for (const u of units) { let r = rows.find((z) => z.x + u.w <= width - 1); if (!r) rows.push((r = { x: 1, h: u.h, units: [] })); u.x = r.x; r.x += u.w + gap; r.units.push(u); }
  let y = 1; for (const r of rows) { for (const u of r.units) u.y = y + head; y += r.h + head + gap; }
  return { width: max(width, ...units.map((u) => u.w + 2)), length: y, metres: units.length ? ceil(y / 10 - 1e-9) / 10 : 0, rows, places: units };
}

/** Thread by thread: what the design is worked in, for the list an embroidery studio reads. */
export function threadsOf(plan) {
  const ids = new Map(), add = (id, base) => { const t = threadOf(id); if (!t) return; const k = id === "tonal" ? `tonal ${base}` : id; if (!ids.has(k)) ids.set(k, { id, name: id === "tonal" ? "matching the fabric" : t.name, hex: t.main || base, metal: !!t.metal }); };
  const sewn = plan.some((p) => p.items.some((d) => d.work !== "print")); // the inks of a print are not threads
  for (const { items, draft } of plan) for (const d of items) { if (sewn && d.work === "print") continue; if (d.motif === "own") for (const sh of shapesOf(d.draw) || []) add(sh.colour || d.colour, baseOf(draft)); else add(d.colour, baseOf(draft)); if (d.accent) add(d.accent, baseOf(draft)); }
  return [...ids.values()];
}
/** The whole design: {plan, layout, threads, words, cost} once its areas are known. */
export function factsOf(plan, drafts, cm2) {
  const layout = printLayout(drafts, plan), stitchedPieces = plan.filter((p) => p.items.some((d) => d.work === "embroidery")).length;
  return { threads: threadsOf(plan), words: [...new Set(plan.flatMap((p) => p.items.map(decorWords)))], pieces: plan.length, layout, cost: costOf(cm2, stitchedPieces, layout.metres) };
}
export const addAreas = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = (o[k] || 0) + v; return o; };

// ---------------------------------------------------------------- the files
const CM = 72 / 2.54, enc = new TextEncoder();
const rgb = (hex) => [1, 3, 5].map((i) => num(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
/** A small PDF writer that can hold photographs of the artwork: pages in cm, y down. */
export class PdfFile {
  constructor() { this.parts = []; this.size = 0; this.at = []; this.kids = []; this.raw("%PDF-1.4\n%\u00e2\u00e3\n"); this.id = 4; this.put(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"); this.put(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"); }
  raw(x) { const b = typeof x === "string" ? enc.encode(x) : x; this.parts.push(b); this.size += b.length; }
  put(id, dict, bytes = null) { this.at[id] = this.size; this.raw(`${id} 0 obj\n${dict}\n`); if (bytes) { this.raw("stream\n"); this.raw(bytes); this.raw("\nendstream\n"); } this.raw("endobj\n"); }
  add(dict, bytes) { const id = ++this.id; this.put(id, dict, bytes); return id; }
  /** A JPEG once in the file, however often it is drawn. */
  image(jpeg, w, h) { return this.add(`<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg); }
  page(w, h, body, images = []) {
    const s = enc.encode(`${num(CM)} 0 0 ${num(-CM)} 0 ${num(h * CM)} cm\n${body}`), c = this.add(`<< /Length ${s.length} >>`, s);
    this.kids.push(this.add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${num(w * CM)} ${num(h * CM)}] /Resources << /Font << /R 3 0 R /B 4 0 R >> /XObject << ${[...new Set(images)].map((i) => `/I${i} ${i} 0 R`).join(" ")} >> >> /Contents ${c} 0 R >>`));
  }
  /** The finished file, as a Blob's parts. */
  done() {
    this.put(1, "<< /Type /Catalog /Pages 2 0 R >>"); this.put(2, `<< /Type /Pages /Count ${this.kids.length} /Kids [${this.kids.map((k) => `${k} 0 R`).join(" ")}] >>`);
    const at = this.size, n = this.id + 1; this.raw(`xref\n0 ${n}\n0000000000 65535 f \n${Array.from({ length: n - 1 }, (_, i) => `${String(this.at[i + 1]).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${at}\n%%EOF\n`); return this.parts;
  }
}
const text = (x, y, size, words, { bold = false, colour = "#111111" } = {}) => `q ${rgb(colour)} rg BT /${bold ? "B" : "R"} ${size} Tf 1 0 0 -1 ${num(x)} ${num(y)} Tm <${label(words)}> Tj ET Q\n`;
const path = (pts, close = true) => pts.map(([x, y], i) => `${num(x)} ${num(y)} ${i ? "l" : "m"}`).join(" ") + (close ? " h" : "");
const line = (pts, { width = 0.05, dash = "", close = true, colour = "#111111" } = {}) => `q ${rgb(colour)} RG ${width} w [${dash}] 0 d ${path(pts, close)} S Q\n`;
const shade = (hex) => [0.3, 0.59, 0.11].reduce((sum, k, i) => sum + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0); // 0 black, 1 white
const wrap = (words, n) => { const out = [""]; for (const w of words.split(" ")) { if (out.at(-1) && `${out.at(-1)} ${w}`.length > n) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); } return out; };
const jpegOf = (c, quality = 0.92) => new Promise((yes, no) => c.toBlob((b) => (b ? b.arrayBuffer().then((a) => yes(new Uint8Array(a)), no) : no(new Error("no picture"))), "image/jpeg", quality));
const say = (n) => n.toLocaleString("en-GB");
const nameOf = ({ piece, joined }) => (joined ? `${piece.name}, both halves joined` : piece.name);
/** How often a piece is worked, in words. */
const often = ({ piece, joined, copies }) => (joined ? "Sew the middle seam first: the motif lies across it. Work it once." : piece.onFold ? "Shown opened out. Work it once." : copies > 1 && /pair/i.test(piece.cut || "") ? `Work ${copies === 2 ? "two" : copies}: one as drawn, one as its mirror image.` : copies > 1 ? `Work ${copies}.` : "Work it once.");

/** Pictures of every piece at printing size, one at a time so a phone copes: Map(part -> {id, w, h}). `tell(done, all)` between pieces. */
async function pictures(pdf, plan, flatwork, px, tell) {
  const out = new Map(); for (const [i, part] of plan.entries()) { tell?.(i, plan.length); await new Promise((r) => setTimeout(r)); const { canvas: c } = drawPiece(part, flatwork, px), id = pdf.image(await jpegOf(c), c.width, c.height); out.set(part, id); c.width = 0; } return out;
}
const pxFor = (plan, want) => { const big = max(...plan.map(({ panel: { box } }) => (box[2] - box[0]) * (box[3] - box[1]))); return min(want, Math.sqrt(16e6 / big)); };

/** The file for an embroidery studio: a first page with the threads and the pieces, then each piece at real size. */
export async function stitchFile({ plan, facts, title, flatwork, dpi = 150, tell }) {
  const pdf = new PdfFile(), px = pxFor(plan, dpi / 2.54), ids = await pictures(pdf, plan, flatwork, px, tell), { cost } = facts; let y = 2.6, body = text(2, y, 0.75, title, { bold: true });
  const row = (s, o = {}) => { for (const l of wrap(s, 86)) { y += 0.62; body += text(2, y, 0.42, l, o); } }, headline = (s) => { y += 0.5; row(s, { bold: true }); };
  row("Artwork to stitch, at real size, on the garment's flat pattern pieces."); headline("The work"); { const print = (w) => /\bprint,/.test(w), on = facts.words.filter(print); facts.words.filter((w) => !print(w)).forEach((w) => row(w[0].toUpperCase() + w.slice(1))); if (on.length) row(`The fabric is printed first (${on.join("; ")}), then stitched.`); }
  headline("Threads"); for (const t of facts.threads) { y += 0.75; body += `q ${rgb(t.hex)} rg 0.4 0.4 0.4 RG 0.02 w 2 ${num(y - 0.42)} 0.9 0.5 re B Q\n` + text(3.2, y, 0.42, `${t.name}${t.metal ? ", metallic" : ""}  ${t.hex}`); }
  headline("The pieces"); for (const p of plan) row(`${nameOf(p)}: ${often(p)}`);
  headline("Estimate, to be checked by whoever stitches it"); if (cost.stitches) row(`About ${say(cost.stitches)} stitches by machine.`); if (cost.sequins) row(`About ${say(cost.sequins)} sequins.`); if (cost.beads) row(`About ${say(cost.beads)} beads.`); if (cost.hours) row(`About ${cost.hours} hours of sewing by hand for the sequins and beads.`);
  headline("How to use it"); for (const s of ["Work the fabric before the piece is cut out: stitch, press, then lay the pattern over the crosses and cut.", "Solid line: where the piece is sewn. Dashed line: where it is cut. The work stops before every seam and dart.", "The artwork shows where each colour lies and which way the thread runs. It is a drawing, not a machine file: your studio digitises it for its own machine and thread.", "Try one motif on a scrap of the same fabric first. Nobody has stitched this design yet."]) row(s);
  pdf.page(21, 29.7, body);
  for (const part of plan) {
    const { panel } = part, ink = shade(baseOf(part.draft)) < 0.35 ? "#ffffff" : "#111111", [x0, y0, x1, y1] = panel.box, w = max(x1 - x0 + 2, 18), h = y1 - y0 + 9, ox = 1 - x0, oy = 3 - y0, move = `q 1 0 0 1 ${num(ox)} ${num(oy)} cm\n`, id = ids.get(part), cut = cutOf(part), cross = (x, y2) => line([[x - 1, y2], [x + 1, y2]], { close: false }) + line([[x, y2 - 1], [x, y2 + 1]], { close: false });
    const middle = panel.mirror ? line([[panel.cx, y0 + 0.4], [panel.cx, y1 - 0.4]], { width: 0.02, dash: "0.8 0.2 0.1 0.2", close: false, colour: "#777777" }) + cross(panel.cx, y0 + 0.6) + cross(panel.cx, y1 - 0.6) : "";
    const s = text(1, 1.3, 0.6, nameOf(part), { bold: true }) + wrap(often(part), 60).map((l, i) => text(1, 2 + i * 0.5, 0.4, l)).join("") + move + `q ${path(cut)} W n q ${num(x1 - x0)} 0 0 ${num(-(y1 - y0))} ${num(x0)} ${num(y1)} cm /I${id} Do Q Q\n` + line(cut, { dash: "0.5 0.25", width: 0.04 }) + line(panel.shape, { colour: ink }) + panel.darts.map((d) => line(d, { close: false, width: 0.04, colour: ink })).join("") + middle + "Q\n";
    const by = h - 5.6; pdf.page(w, h, s + line([[1, by], [6, by], [6, by + 5], [1, by + 5]], { width: 0.04 }) + text(1.2, by + 2.6, 0.4, "5 cm: check before work"), [id]);
  }
  return new Blob(pdf.done(), { type: "application/pdf" });
}

/** The file for a fabric printer: every piece of the decorated garments, printed in its own colour with its artwork, at real size on one length. */
export async function printFile({ plan, facts, title, flatwork, dpi = 150, tell }) {
  const pdf = new PdfFile(), ids = await pictures(pdf, plan, flatwork, pxFor(plan, dpi / 2.54), tell), { layout } = facts, most = 480; let rows = [], from = 0;
  const flush = (to) => {
    if (!rows.length) return; const used = []; let s = "";
    for (const u of rows.flatMap((r) => r.units)) {
      const base = baseOf(u.draft), dy = u.y - from - u.y0; s += text(u.x, u.y - from - 0.35, 0.45, `${u.piece.name}${u.flip ? ", mirrored" : ""}`);
      for (const side of u.whole ? [1, -1] : [u.flip ? -1 : 1]) {
        const ox = u.whole ? u.x + u.x1 : u.flip ? u.x + u.x1 : u.x - u.x0; s += `q ${side} 0 0 1 ${num(ox)} ${num(dy)} cm\nq ${rgb(base)} rg ${rgb(base)} RG 0.6 w ${path(u.piece.cutLine)} B Q\n`;
        if (u.part) { const id = ids.get(u.part), [x0, y0, x1, y1] = u.part.panel.box; used.push(id); s += `q ${path(u.piece.cutLine)} W n q ${num(x1 - x0)} 0 0 ${num(-(y1 - y0))} ${num(x0)} ${num(y1)} cm /I${id} Do Q Q\n`; }
        const C = u.whole ? u.piece.cutLine.filter((p) => p[0] > 0.02) : u.piece.cutLine; s += line(C, { width: 0.03, close: !u.whole, colour: "#8a8a8a" }) + "Q\n";
      }
    }
    const last = rows.at(-1), h = last.units[0].y + last.h + 1 - from; pdf.page(layout.width, h, s, used); rows = []; from = to;
  };
  for (const r of layout.rows) { const top = r.units[0].y - 1; if (rows.length && top + r.h + 2 - from > most) flush(top - 1); rows.push(r); }
  flush(0); void title; return new Blob(pdf.done(), { type: "application/pdf" });
}
