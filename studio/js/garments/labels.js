// garments/labels.js — where the words on a pattern piece go: the rough width of a line of text,
// keeping a level label inside the stitching line (as pieceSVG prints it), and tidying a finished
// piece so no label crosses its stitching line, its grainline or another label (the grainline is
// moved along the piece first, so a title block stays together; then any label still in the way is
// nudged to the nearest clear place). Pure ES module, no DOM, no imports. Units: cm.

/** Measure the text once in ems. The same label may be tried at many positions and sizes. */
function widthEm(text) {
  let w = 0;
  for (const ch of String(text)) {
    if (ch === ' ') w += 0.28;
    else if (/[A-Z0-9MW@%&]/.test(ch)) w += /[MW@%]/.test(ch) ? 0.85 : 0.68;
    else if (/[a-z]/.test(ch)) w += /[mw]/.test(ch) ? 0.8 : /[iljtf]/.test(ch) ? 0.3 : 0.55;
    else w += 0.38;
  }
  return w;
}
const scaledWidth = (em, fs, bold) => em * fs * (bold ? 1.06 : 1);

/** Rough width of a line of text in the pattern's sans-serif face (cm at font size fs). */
export function textWidthCm(text, fs, bold = false) {
  return scaledWidth(widthEm(text), fs, bold);
}

/** The span [left, right] of a polygon along the horizontal line y that holds x (else the widest span). */
function spanAt(poly, y, x) {
  const xs = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  xs.sort((p, q) => p - q);
  let best = null;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const sp = [xs[i], xs[i + 1]];
    if (x >= sp[0] - 1e-9 && x <= sp[1] + 1e-9) return sp;
    if (!best || sp[1] - sp[0] > best[1] - best[0]) best = sp;
  }
  return best;
}

/**
 * Where a label starts, and its size, so it stays inside the piece: the same place when it
 * fits; else moved left as far as needed; else set smaller (never below 0.3 cm).
 */
export function fitLabel(text, at, fs, outline, bold = false) {
  return fitMeasured(widthEm(text), at, fs, outline, bold);
}
function fitMeasured(em, at, fs, outline, bold) {
  const margin = 0.4;
  const [x, y] = at;
  const top = spanAt(outline, y - 0.75 * fs, x), base = spanAt(outline, y + 0.1, x);
  if (!top || !base) return { x, fs };
  const left = Math.max(top[0], base[0]) + margin, right = Math.min(top[1], base[1]) - margin;
  if (right <= left) return { x, fs };
  let size = fs;
  let w = scaledWidth(em, size, bold);
  if (x >= left - 1e-9 && x + w <= right + 1e-9) return { x, fs };
  if (w > right - left) { size = Math.max(0.3, fs * ((right - left) / w)); w = scaledWidth(em, size, bold); }
  return { x: Math.max(left, Math.min(x, right - w)), fs: size };
}


const FONT = (l) => (l.size === 'title' ? 0.8 : l.size === 'small' ? 0.4 : 0.5);
function inPoly(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}
function segX(a, b, c, d) {
  if (Math.max(a[1], b[1]) < Math.min(c[1], d[1]) || Math.max(c[1], d[1]) < Math.min(a[1], b[1])) return false;
  const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-12) return false;
  const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 0 && t < 1 && u > 0 && u < 1;
}
const edgesOf = (b) => b.map((q, i) => [q, b[(i + 1) % b.length]]);
/** Do two convex boxes (corner lists) overlap? */
function boxesMeet(a, b) {
  // Most positions tried while moving a label are far from the other labels.
  // Skip edge intersections only when the two extents are strictly disjoint.
  for (let axis = 0; axis < 2; axis++) {
    let lo = Infinity, hi = -Infinity;
    for (const p of a) { lo = Math.min(lo, p[axis]); hi = Math.max(hi, p[axis]); }
    if (b.every((p) => p[axis] < lo) || b.every((p) => p[axis] > hi)) return false;
  }
  return a.some((q) => inPoly(q, b)) || b.some((q) => inPoly(q, a)) || edgesOf(a).some(([u, v]) => edgesOf(b).some(([s, t]) => segX(u, v, s, t)));
}
/** The box a label is printed in (as pieceSVG prints it), as four corners. */
export function labelBox(l, outline) {
  return measuredBox(l, outline, widthEm(l.text));
}
function measuredBox(l, outline, em) {
  const fs0 = FONT(l), bold = l.size === 'title';
  const { x, fs } = l.rotate ? { x: l.at[0], fs: fs0 } : fitMeasured(em, l.at, fs0, outline, bold);
  const w = scaledWidth(em, fs, bold);
  const a = ((l.rotate || 0) * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a), y = l.at[1];
  return [[0, -0.74 * fs], [w, -0.74 * fs], [w, 0.14 * fs], [0, 0.14 * fs]].map(([u, v]) => [x + u * cs - v * sn, y + u * sn + v * cs]);
}
/** The grainline with its arrow heads, as a thin box (vertical grainlines only). */
function grainBox(g) {
  const hw = 0.4;
  return [[g.from[0] - hw, g.from[1]], [g.from[0] + hw, g.from[1]], [g.to[0] + hw, g.to[1]], [g.to[0] - hw, g.to[1]]];
}
const insideAll = (b, outline, holes) => b.every((q) => inPoly(q, outline)) && !edgesOf(b).some(([u, v]) => outline.some((o, i) => segX(u, v, o, outline[(i + 1) % outline.length])))
  && !(holes || []).some((h) => boxesMeet(b, h.outline)); // clear of any inner hole (common.js makePiece holes)
/**
 * Where a guide's words are printed: 15% of the way along the guide itself (not
 * the straight line between its ends, which leaves a bent guide such as the
 * front bust line), turned with the segment there. Returns {at, ang} (ang in
 * radians, never upside down).
 */
export function guideLabelPlace(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  let s = 0.15 * total, k = 1;
  for (; k < pts.length - 1; k++) {
    const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    if (s <= d) break;
    s -= d;
  }
  const a = pts[k - 1], b = pts[k], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = Math.min(1, s / d);
  let ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  if (Math.abs(ang) > Math.PI / 2) ang += Math.PI;
  return { at: [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])], ang };
}
/** The boxes of the words printed along guides (pieceSVG: see guideLabelPlace, 0.4 cm text). */
function guideBoxes(piece) {
  const out = [];
  for (const g of piece.guides || []) {
    if (g.kind === 'fold' || !g.label) continue;
    const { at, ang } = guideLabelPlace(g.points || [g.from, g.to]), w = textWidthCm(g.label, 0.4);
    const cs = Math.cos(ang), sn = Math.sin(ang);
    out.push([[0, -0.6], [w, -0.6], [w, -0.15], [0, -0.15]].map(([u, v]) => [at[0] + u * cs - v * sn, at[1] + u * sn + v * cs]));
  }
  return out;
}
/** Which labels of a piece cross its stitching line, its grainline, a guide's words or another label: [{i, why}]. */
export function labelProblems(piece) {
  const out = [], boxes = piece.labels.map((l) => labelBox(l, piece.outline)), gw = guideBoxes(piece);
  const g = piece.grainline, gb = g && Math.abs(g.from[0] - g.to[0]) < 1e-6 ? grainBox(g) : null;
  boxes.forEach((b, i) => {
    if (!insideAll(b, piece.outline, piece.holes)) out.push({ i, why: 'crosses the stitching line' });
    if (gb && boxesMeet(b, gb)) out.push({ i, why: 'crosses the grainline' });
    if (gw.some((q) => boxesMeet(b, q))) out.push({ i, why: 'overlaps the words on a guide' });
    for (let j = i + 1; j < boxes.length; j++) if (boxesMeet(b, boxes[j])) out.push({ i, j, why: 'overlaps another label' });
  });
  return out;
}
/** Is label i clear of the stitching line, the grainline, the guides' words and every other label? */
function labelClear(piece, i, gw, boxes) {
  const b = boxes[i];
  const g = piece.grainline;
  if (g && Math.abs(g.from[0] - g.to[0]) < 1e-6 && boxesMeet(b, grainBox(g))) return false;
  if (gw.some((q) => boxesMeet(b, q))) return false;
  for (let j = 0; j < boxes.length; j++) if (j !== i && boxesMeet(b, boxes[j])) return false;
  return insideAll(b, piece.outline, piece.holes);
}
/** Does a vertical grainline box cross a dart (its two legs and the line to its point)? */
function crossesDart(gb, piece) {
  return (piece.darts || []).some((d) => boxesMeet(gb, [d.legs[0], d.apex, d.legs[1]]));
}
/**
 * Tidy a finished piece in place: move a vertical grainline sideways (keeping its length) until no
 * label touches it, then nudge any label that still crosses the stitching line, the grainline or
 * another label to the nearest clear place (within 6 cm). Pieces whose labels are already clear are
 * left exactly as drafted.
 */
export function tidyLabels(piece) {
  if (!piece || !Array.isArray(piece.labels) || !piece.labels.length) return piece;
  const outline = piece.outline, g = piece.grainline;
  const boxes = () => piece.labels.map((l) => labelBox(l, outline));
  if (g && Math.abs(g.from[0] - g.to[0]) < 1e-6) {
    const clearAt = (x, bs, darts = true) => { const gb = grainBox({ from: [x, g.from[1]], to: [x, g.to[1]] }); return !bs.some((b) => boxesMeet(b, gb)) && (!darts || !crossesDart(gb, piece)) && insideAll(gb, outline, piece.holes); };
    const bs = boxes();
    // a grainline clear of the labels as drafted stays where it is, even across a dart
    if (!clearAt(g.from[0], bs, false)) {
      let best = null;
      const xs = outline.map((q) => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      for (let k = 1; k <= 200 && best === null; k++) for (const sgn of [1, -1]) { const x = g.from[0] + sgn * 0.4 * k; if (best === null && x > x0 && x < x1 && clearAt(x, bs)) best = x; }
      if (best !== null) piece.grainline = { from: [best, g.from[1]], to: [best, g.to[1]] };
    }
  }
  // a title block (a title and the level lines under it at the same x) moves as one
  const groupOf = (i) => {
    let t = i;
    while (t > 0 && piece.labels[t].size !== 'title' && !piece.labels[t].rotate && !piece.labels[t - 1].rotate
      && Math.abs(piece.labels[t - 1].at[0] - piece.labels[t].at[0]) < 1e-6 && piece.labels[t].at[1] - piece.labels[t - 1].at[1] > 0 && piece.labels[t].at[1] - piece.labels[t - 1].at[1] < 1.3) t--;
    if (piece.labels[t].size !== 'title' || piece.labels[t].rotate) return [i];
    const out = [t];
    for (let k = t + 1; k < piece.labels.length; k++) {
      const a = piece.labels[k - 1], b = piece.labels[k];
      if (b.rotate || b.size === 'title' || Math.abs(b.at[0] - a.at[0]) > 1e-6 || !(b.at[1] - a.at[1] > 0 && b.at[1] - a.at[1] < 1.3)) break;
      out.push(k);
    }
    return out;
  };
  const tryMove = (ids) => {
    const orig = ids.map((k) => piece.labels[k]);
    const widths = orig.map((l) => widthEm(l.text));
    const gw = guideBoxes(piece);
    // Only the moving group changes during this search. Reuse the other text metrics.
    const bs = boxes();
    const clear = () => ids.every((id) => labelClear(piece, id, gw, bs));
    for (let r = 0.2; r <= 8; r += 0.2) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * Math.PI, dx = r * Math.cos(a), dy = r * Math.sin(a);
        ids.forEach((id, n) => {
          piece.labels[id] = { ...orig[n], at: [orig[n].at[0] + dx, orig[n].at[1] + dy] };
          bs[id] = measuredBox(piece.labels[id], outline, widths[n]);
        });
        if (clear()) return true;
      }
    }
    ids.forEach((id, n) => { piece.labels[id] = orig[n]; });
    return false;
  };
  for (let pass = 0; pass < 3; pass++) {
    const probs = labelProblems(piece);
    if (!probs.length) break;
    const done = new Set();
    for (const i of [...new Set(probs.map((p) => p.i))]) {
      if (done.has(i)) continue;
      const grp = groupOf(i);
      grp.forEach((k) => done.add(k));
      if (!(grp.length > 1 && tryMove(grp))) tryMove([i]);
    }
  }
  return piece;
}
