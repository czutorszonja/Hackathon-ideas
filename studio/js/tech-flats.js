// The front and back technical flats of the outfit on the mannequin: black line drawings for the tech pack (tech-pack.js).
//
// They are not traced from a picture. The stage's own garment geometry (garment-mesh.js, the same pieces the mannequin
// wears) is built again without WebGL, looked at square from the front and from the back, and only its lines are kept:
// the outline, the edge where one piece lies over another, the edges of openings and the deep folds. What the geometry
// does not show is put on from the drafted pattern pieces at the place the pattern gives it: darts, centre seams, zips,
// slits, pleats, waistband, waist tabs and eyelets. A zip that is concealed is drawn dashed, as hidden lines are.
//
// A ready-made design's styling (added fullness, bows, ruffles, prints) is not drawn: it is not in the pattern either.
// No DOM, no WebGL, no fetch: runs in Node. Units: cm on the body, x to the viewer's right, y down from the garment's top.
import { buildOutfit } from "./garment-mesh.js";
import { headOf } from "./join-facts.js";
import { mannequinProfile } from "./mannequin.js";

const { min, max, abs, hypot, floor, ceil, round, sqrt } = Math;
const S = 6; // points of the drawing grid in a cm
const PAD = 2; // cm kept free round the garment
const FAR = -1e9;
const partOf = (id) => String(id).split("/").pop();
const isBase = (kind) => /-base$/.test(kind);
const isLength = (kind) => kind === "skirt-length" || kind === "trouser-leg";
/** Which piece lies on top where two touch: a top over the waistband, a hem over the zip, a sleeve head over the armhole. */
const OVER = { sleeve: 1.6, bodice: 1, "skirt-base": 0.5, "shorts-base": 0.5 };

// ---------------------------------------------------------------- the garment as the stage builds it
function worn(page) {
  const drafts = page.previewDrafts(); if (!drafts.length) return null;
  const m = page.measurements, profile = mannequinProfile({ ...m, heightCm: m.height, ...page.figure, heelCm: 0 });
  const built = buildOutfit(drafts, profile, { display: "luxe" }), mods = built.modules.filter((x) => x.mesh && x.mesh.indices.length);
  return { mods, drafts, fit: built.fit };
}

/** The triangles to look at: [{mod, part, P, I}]. The waistband, which the pattern sews on above the waist seam, is added from the waist's own ring. */
function solids(mods, drafts) {
  const list = [];
  mods.forEach((x, mod) => {
    const { positions: P, indices: I } = x.mesh, ends = []; let at = 0;
    for (const p of x.parts || []) { at += p.positions.length / 3; ends.push(at); }
    // (a top's caps and collar are parts of their own: the seam that sews them on is a line of the drawing)
    const caps = x.kind === "bodice" && ends.length > 1 && at === P.length / 3 ? capParts(x) : null;
    // (two legs are two parts: where they touch, a line runs between them)
    list.push({ mod, partAt: caps ? (v) => caps[ends.findIndex((e) => v < e)] || 0 : x.kind === "trouser-leg" ? (v) => (P[3 * v] < 0 ? 3 : 0) : () => 0, P, I });
    const wb = drafts[x.draftIndex].summary.waistbandWidthCm;
    if (isBase(x.kind) && wb && x.waistRow) {
      const R = x.waistRow, n = R.length / 3, Q = new Float32Array(n * 6), J = [];
      for (let i = 0; i < n; i++) { for (let o = 0; o < 3; o++) Q[3 * i + o] = R[3 * i + o]; Q[3 * (n + i)] = R[3 * i] * 0.985; Q[3 * (n + i) + 1] = R[3 * i + 1] + wb; Q[3 * (n + i) + 2] = R[3 * i + 2] * 0.985; const k = (i + 1) % n; J.push(i, k, n + i, k, n + k, n + i); }
      list.push({ mod, partAt: () => 2, P: Q, I: J, band: true });
    }
  });
  return list;
}
/** The parts of a top that are sewn on: 1 for its caps, which lie wholly to one side of the body, 2 for its collar. */
function capParts(x) { return x.parts.map((p) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < p.positions.length; i += 3) { lo = min(lo, p.positions[i]); hi = max(hi, p.positions[i]); } return p.name === "collar" ? 2 : lo > 2 || hi < -2 ? 1 : 0; }); }

// ---------------------------------------------------------------- one view of it: what is nearest at every point
function look(list, frame, sign, bias) {
  const { X, top, W, H } = frame, D = new Float32Array(W * H).fill(FAR), Z = new Float32Array(W * H).fill(FAR), id = new Int16Array(W * H).fill(-1), inside = new Uint8Array(W * H);
  for (const { mod, partAt, P, I, band } of list) for (let t = 0; t < I.length; t += 3) {
    const [i, j, k] = [I[t], I[t + 1], I[t + 2]], label = mod * 4 + partAt(i);
    const ax = (P[3 * i] * sign + X) * S, ay = (top - P[3 * i + 1]) * S, az = P[3 * i + 2] * sign, bx = (P[3 * j] * sign + X) * S, by = (top - P[3 * j + 1]) * S, bz = P[3 * j + 2] * sign, cx = (P[3 * k] * sign + X) * S, cy = (top - P[3 * k + 1]) * S, cz = P[3 * k + 2] * sign;
    const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (abs(area) < 1e-9) continue;
    // (turned away from the viewer: the inside of the garment, seen through its neck or under its hem)
    const away = band ? az + bz + cz < 0 : area > 0;
    const x0 = max(0, floor(min(ax, bx, cx))), x1 = min(W - 1, ceil(max(ax, bx, cx))), y0 = max(0, floor(min(ay, by, cy))), y1 = min(H - 1, ceil(max(ay, by, cy)));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / area, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / area, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const z = u * az + v * bz + w * cz, d = z + bias[mod], q = y * W + x; if (d > D[q]) { D[q] = d; Z[q] = z; id[q] = label; inside[q] = away ? 1 : 0; }
    }
  }
  // a sliver of the inside, a point or two wide at a seam, is no opening: it takes after its neighbour
  const wide = new Uint8Array(W * H), all = (q, f) => { for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (!f(q + y * W + x)) return false; return true; };
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (inside[q] && all(q, (k) => inside[k])) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) wide[q + j * W + i] = 1; }
  for (let y = 0; y < H; y++) for (let x = 1; x < W; x++) { const q = y * W + x; if (inside[q] && !wide[q]) { let k = q - 1; if (id[k] < 0) { k = q + 1; while (k < (y + 1) * W - 1 && inside[k] && !wide[k]) k++; } inside[q] = inside[k]; id[q] = id[k]; Z[q] = Z[k]; } }
  // nor is the turned edge of a neckline or a hem, a narrow band with a step in depth beyond it: it belongs to the outside
  const seen = new Uint8Array(W * H), solid = (q) => { for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (!inside[q + y * W + x]) return false; return true; };
  for (let s = 0; s < W * H; s++) if (inside[s] && !seen[s]) { const patch = [s]; seen[s] = 1; let open = false; for (let i = 0; i < patch.length; i++) { const q = patch[i]; if (!open && solid(q)) open = true; for (const k of [q - 1, q + 1, q - W, q + W]) if (inside[k] && !seen[k] && id[k] === id[q] && abs(Z[k] - Z[q]) < 0.8) { seen[k] = 1; patch.push(k); } } if (!open) for (const q of patch) inside[q] = 0; }
  return { Z, id, inside, W, H, X, top };
}

// ---------------------------------------------------------------- its lines
const KINDS = ["", "outline", "edge", "seam", "fold"]; // from the heaviest line to the lightest
/** What kind of line runs between two neighbouring points of the view, 0 for none. */
function between(v, p, q, p0, q1) {
  const a = v.id[p], b = v.id[q]; if (a === b && a < 0) return 0; if (a < 0 || b < 0) return 1;
  const dz = abs(v.Z[p] - v.Z[q]);
  if (a >> 2 !== b >> 2 || (a ^ b) === 3) return 2; if (a !== b) return 3;
  if (dz < 0.8) return 0;
  // a step in depth, not the fabric merely turning away from the viewer
  const s0 = v.id[p0] === a ? abs(v.Z[p] - v.Z[p0]) : 0, s1 = v.id[q1] === b ? abs(v.Z[q1] - v.Z[q]) : 0;
  return dz > max(0.8, 3 * max(s0, s1)) ? (v.inside[p] || v.inside[q] ? 2 : 4) : 0;
}
/** All lines of one kind as chains of grid points. */
function chains(v, kind) {
  const { W, H } = v, C = W + 1, next = new Map(), link = (a, b) => { for (const [x, y] of [[a, b], [b, a]]) { const l = next.get(x); if (l) l.push(y); else next.set(x, [y]); } };
  for (let y = 1; y < H - 2; y++) for (let x = 1; x < W - 2; x++) {
    const p = y * W + x;
    if (between(v, p, p + 1, p - 1, p + 2) === kind) link(y * C + x + 1, (y + 1) * C + x + 1);
    if (between(v, p, p + W, p - W, p + 2 * W) === kind) link((y + 1) * C + x, (y + 1) * C + x + 1);
  }
  const out = [], take = (a, b) => { const l = next.get(a), m = next.get(b); l.splice(l.indexOf(b), 1); m.splice(m.indexOf(a), 1); };
  const walk = (from) => { const c = [from]; let at = from; for (;;) { const l = next.get(at); if (!l || !l.length || (c.length > 1 && l.length !== 1)) break; const to = l[0]; take(at, to); c.push(to); at = to; if (at === from) break; } return c; };
  const ends = [...next.keys()].filter((k) => next.get(k).length !== 2);
  for (const k of ends) while (next.get(k).length) out.push(walk(k));
  for (const k of next.keys()) if (next.get(k).length) out.push(walk(k));
  return out.map((c) => c.map((k) => [(k % C) / S, floor(k / C) / S]));
}
const areaOf = (c) => abs(c.reduce((t, p, i) => { const q = c[(i + 1) % c.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const lengthOf = (c) => { let l = 0; for (let i = 1; i < c.length; i++) l += hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return l; };
/** A chain of grid steps as the smooth line it stands for: its corners stay, the steps between them go. */
export function smooth(c, near = 3) {
  const n = c.length, closed = n > 8 && c[0][0] === c[n - 1][0] && c[0][1] === c[n - 1][1]; if (n < 5) return c;
  const P = closed ? c.slice(0, -1) : c, m = P.length, at = (i) => P[closed ? ((i % m) + m) % m : min(m - 1, max(0, i))], k = 7;
  const turn = P.map((p, i) => { if (!closed && (i < k || i >= m - k)) return 0; const a = at(i - k), b = at(i + k), u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]]; return abs(Math.atan2(u[0] * w[1] - u[1] * w[0], u[0] * w[0] + u[1] * w[1])); });
  const pin = turn.map((t, i) => { if (!closed && (i === 0 || i === m - 1)) return true; if (t < 0.95) return false; for (let d = -k; d <= k; d++) if ((turn[closed ? (i + d + m) % m : i + d] || 0) > t || (d < 0 && turn[closed ? (i + d + m) % m : i + d] === t)) return false; return true; });
  const G = Array.from({ length: 2 * near * 2 + 1 }, (_, i) => Math.exp(-((i - near * 2) ** 2) / (2 * near * near)));
  const out = P.map((p, i) => {
    if (pin[i]) return p; let x = 0, y = 0, w = 0;
    // (nothing beyond a corner pulls on the line before it; both sides are taken alike, so the line does not shrink)
    let reach = near * 2; for (let d = 1; d <= reach; d++) if ((closed || i - d >= 0) && pin[closed ? (i - d + m) % m : i - d] || (closed || i + d < m) && pin[closed ? (i + d) % m : i + d] || (!closed && (i - d < 0 || i + d >= m))) { reach = d; break; }
    for (let d = -reach; d <= reach; d++) { const q = at(i + d), g = G[d + near * 2]; x += q[0] * g; y += q[1] * g; w += g; } return [x / w, y / w];
  });
  if (closed) out.push(out[0]); return out;
}
const toLine = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = min(1, max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
const dense = (c) => c.flatMap((p, i) => { const q = c[i + 1]; if (!q) return [p]; const n = max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]))); return Array.from({ length: n }, (_, k) => [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n]); });
/** The same line in as few points as it needs. */
export function fewer(c, eps = 0.05) {
  if (c.length < 3) return c; const keep = new Uint8Array(c.length), todo = [[0, c.length - 1]]; keep[0] = keep[c.length - 1] = 1;
  if (hypot(c[0][0] - c.at(-1)[0], c[0][1] - c.at(-1)[1]) < 1e-6) { let far = 0, d = 0; c.forEach((p, i) => { const l = hypot(p[0] - c[0][0], p[1] - c[0][1]); if (l > d) { d = l; far = i; } }); keep[far] = 1; todo.splice(0, 1, [0, far], [far, c.length - 1]); }
  while (todo.length) { const [a, b] = todo.pop(), [p, q] = [c[a], c[b]], dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1; let far = -1, d = eps; for (let i = a + 1; i < b; i++) { const e = abs((c[i][0] - p[0]) * dy - (c[i][1] - p[1]) * dx) / l; if (e > d) { d = e; far = i; } } if (far > 0) { keep[far] = 1; todo.push([a, far], [far, b]); } }
  return c.filter((_, i) => keep[i]);
}

// ---------------------------------------------------------------- from a pattern piece to its place in the view
const crossing = (piece, edges, y) => { const o = piece.outline, n = o.length; let best = null; for (const e of edges) { const r = piece.edges && piece.edges[e]; if (!r) continue; for (let i = r[0]; i < (r[1] <= r[0] ? r[1] + n : r[1]); i++) { const a = o[i % n], b = o[(i + 1) % n]; if (min(a[1], b[1]) <= y + 0.02 && max(a[1], b[1]) >= y - 0.02) { const t = abs(b[1] - a[1]) < 1e-6 ? 0 : (y - a[1]) / (b[1] - a[1]); best = a[0] + (b[0] - a[0]) * min(1, max(0, t)); } } } return best; };
/** How wide a dart is open at a level of the pattern, and where its middle lies. */
const dartAt = (d, y) => { const [l, r] = d.legs, end = (p) => { const t = (y - p[1]) / (d.apex[1] - p[1]); return t < -0.02 || t > 1.001 ? null : p[0] + (d.apex[0] - p[0]) * max(0, t); }, a = end(l), b = end(r); return a === null || b === null ? null : [min(a, b), max(a, b)]; };

/** The distance from the centre line round the garment to a place on the piece, its darts closed. */
function closedFrom(piece, centre, x, y, own = null) {
  const mid = own ? dartAt(own, y) : null; if (own && !mid) return null; const at = mid ? (mid[0] + mid[1]) / 2 : x; let s = abs(at - centre);
  const seen = []; for (const d of piece.darts || []) { const w = dartAt(d, y); if (!w || seen.some((q) => abs(q - w[0]) < 0.05)) continue; seen.push(w[0]); const [a, b] = [abs(w[0] - centre), abs(w[1] - centre)].sort((p, q) => p - q); if (d === own) s -= (b - a) / 2; else if (b <= abs(at - centre)) s -= b - a; }
  return s;
}
/** Where a distance round the garment from its centre line lies in the view, at a level: null past the edge or under another piece. */
function screenX(v, mod, y, s, side, { hidden = false } = {}) {
  const row = round((y + 0) * S), mid = round(v.X * S); if (row < 0 || row >= v.H) return null;
  let run = 0, last = null; const mine = (q) => v.id[q] >= 0 && v.id[q] >> 2 === mod && !v.inside[q];
  for (let i = 0; i < v.W - mid - 1; i++) { const q = row * v.W + mid + side * i; if (!mine(q)) { if (hidden && last === null) { run += 1 / S; if (run >= s) return null; } if (last !== null) return null; continue; } run += last === null ? 1 / S : min(1.2, sqrt(1 / (S * S) + (v.Z[q] - last) ** 2)); last = v.Z[q]; if (run >= s) return (mid + side * i + 0.5) / S; }
  return null;
}
const visible = (v, mod, x, y) => { const px = floor(x * S), py = floor(y * S), q = py * v.W + px; return px >= 0 && py >= 0 && px < v.W && py < v.H && v.id[q] >= 0 && v.id[q] >> 2 === mod && !v.inside[q]; };
/** The visible stretches of a line drawn on a piece. */
function shown(v, mod, pts) { const out = []; let cur = null; for (const p of pts) { if (p && visible(v, mod, p[0], p[1])) { if (!cur) out.push((cur = [])); cur.push(p); } else cur = null; } return out.filter((c) => c.length > 1); }

/** For each column of the view, the piece's own lowest (or highest) visible point: the hem as it is seen, in runs. */
function rim(v, mod, low = true) {
  const runs = []; let cur = null, last = null;
  for (let x = 0; x < v.W; x++) { let y = -1; for (let i = 0; i < v.H; i++) { const r = low ? v.H - 1 - i : i, q = r * v.W + x; if (v.id[q] >= 0 && v.id[q] >> 2 === mod && !v.inside[q]) { y = r; break; } } if (y < 0 || (last !== null && abs(y - last) > 6)) cur = null; if (y >= 0) { if (!cur) runs.push((cur = [])); cur.push([(x + 0.5) / S, (y + (low ? 1 : 0)) / S]); last = y; } else last = null; }
  return runs.filter((r) => r.length > 2 * S);
}

function details(v, { mods, drafts, fit }, back, drawn) {
  const lines = [], marks = [], notes = [], face = back ? "back" : "front", cx = v.X, yAt = (up) => v.top - up;
  const line = (kind, pts, mod = null) => { for (const c of mod === null ? [pts] : shown(v, mod, pts)) if (c.length > 1) lines.push({ kind, pts: fewer(c, 0.04) }); };
  const note = (key, at) => { if (!notes.some((n) => n.key === key)) notes.push({ key, at }); };
  const straight = (mod, x, y0, y1, step = 0.5) => { const out = []; for (let y = y0; y <= y1 + 1e-6; y += step) out.push([x, min(y, y1)]); return out; };
  // where the legs part: the highest line between them
  const split = min(...drawn.filter((l) => l.kind !== "fold").flatMap((l) => l.pts).filter((p) => abs(p[0] - cx) < 1 && p[1] > yAt(fit.crotchY) - 4).map((p) => p[1]), Infinity);
  // (a piece cut whole or as a pair is drawn on both halves; a left and a right piece each on their own)
  const halves = mods.flatMap((x, mod) => { const P = drafts[x.draftIndex].pieces, whole = P.find((p) => partOf(p.id) === face), one = (side) => P.find((p) => partOf(p.id) === `${face}-${side}`), l = back ? -1 : 1; return whole || !one("left") || !one("right") ? [[x, mod, whole || null, [1, -1], true]] : [[x, mod, one("left"), [l], true], [x, mod, one("right"), [-l], false]]; });
  halves.forEach(([x, mod, piece, sides, first]) => {
    const d = drafts[x.draftIndex], sm = d.summary, kind = d.kind;
    const centre = piece && !piece.cutSingle ? ["centre", "crotch"].filter((e) => piece.edges && piece.edges[e]) : [];
    // a level of the pattern as a level of the drawing: the waist is fixed; a top is measured on from there to its neck point
    let level = null;
    if (piece && (isBase(kind) || kind === "bodice")) {
      const ys = piece.outline.map((p) => p[1]), topY = min(...ys), waistUp = fit.waistY;
      if (kind === "bodice") { const cy = piece.outline[piece.edges.centre ? piece.edges.centre[0] : 0][1], cyEnd = piece.edges.centre ? max(cy, piece.outline[piece.edges.centre[1] % piece.outline.length][1]) : max(...ys), waist = cyEnd - (sm.hemLengthsCm ? sm.hemLengthsCm[back ? "cb" : "cf"] : 0), k = (x.topY - waistUp) / max(1, waist - topY); level = (y) => yAt(waistUp - (y > waist ? y - waist : (y - waist) * k)); }
      else { const waist = crossingTop(piece); level = (y) => yAt(waistUp - (y - waist)); }
    }
    const place = (px, py, side, own = null) => { const c = crossing(piece, centre, py); if (c === null || !level) return null; const y = level(py), s = closedFrom(piece, c, px, py, own), sx = s === null ? null : screenX(v, mod, y, s, side, { hidden: true }); return sx === null ? null : [sx, y]; };
    if (level && centre.length) {
      // (a waist dart above and one below that share their legs are one line, from point to point)
      const groups = new Map(); for (const dart of piece.darts || []) { const key = String(dart.legs), g = groups.get(key); if (g) g.push(dart); else groups.set(key, [dart]); }
      for (const darts of groups.values()) for (const side of sides) {
        const pts = [];
        for (const dart of darts) { const ys = [dart.legs[0][1], dart.legs[1][1], dart.apex[1]]; for (let y = min(...ys) + 0.05; y <= max(...ys); y += 0.4) { const p = place(0, y, side, dart); if (p && visible(v, mod, ...p)) pts.push(p); } }
        if (pts.length < 3) continue; pts.sort((p, q) => p[1] - q[1]);
        lines.push({ kind: "dart", pts: fewer(smoothRow(pts), 0.25) }); if (side === 1) note("darts", pts[floor(pts.length * 0.4)]);
      }
    }
  // the centre line: a seam, or the zip the garment opens with; none where the piece is cut on the fold
    const zip = piece && (piece.guides || []).find((g) => g.kind === "zip"), seam = piece && !piece.onFold && !piece.cutSingle && centre.length;
    if (first && (seam || zip)) {
      const rows = []; for (let r = 0; r < v.H; r++) { const q = r * v.W + round(cx * S); if (v.id[q] >= 0 && v.id[q] >> 2 === mod && !v.inside[q]) rows.push(r / S); }
      // (legs part at the crotch: the centre seam ends there)
      if (rows.length > S) { const y0 = rows[0], y1 = kind === "shorts-base" ? min(rows.at(-1), max(yAt(fit.crotchY), split)) : rows.at(-1); if (kind !== "trouser-leg") line(zip ? "zip" : "seam", straight(mod, cx, y0, y1), mod); if (zip) note(back ? "cbZip" : "cfZip", [cx, y0 + (y1 - y0) * 0.3]); else note(back ? "cbSeam" : "cfSeam", [cx, y0 + (y1 - y0) * 0.6]); }
    }
    if (kind === "bodice") {
      // side lacing: the eyelets beside the laced edge
      const eyes = piece ? (piece.marks || []).filter((m) => m.type === "eyelet") : [];
      if (level) for (const m of eyes) { const y = level(m.at[1]), r = round(y * S); for (const side of sides) { let e = null; for (let i = 0; i < v.W; i++) { const q = r * v.W + (side > 0 ? v.W - 1 - i : i); if (v.id[q] >= 0 && v.id[q] >> 2 === mod) { if (v.id[q] & 3) continue; e = (side > 0 ? v.W - i : i) / S; break; } } if (e !== null && visible(v, mod, e - side * 1.1, y)) { marks.push({ kind: "eyelet", at: [e - side * 1.1, y], r: 0.32 }); if (side === 1) note("lacing", [e - 1.1, y]); } } }
    }
    if (isBase(kind)) {
      const lip = sm.hemLipCm || 0, hems = rim(v, mod);
      // the zip lies under the hem: a hidden line
      // (a vent cut into the lap alone does not lift it)
      const vent = (sm.slits || []).find((x) => x.at === (back ? "cb" : "cf")), flat = (r) => (vent ? r.filter((q) => abs(q[0] - cx) > 2.5) : r);
      if (vent && hems.length) { const r = hems[0], q = r.reduce((a, b) => (abs(abs(b[0] - cx) - 2.5) < abs(abs(a[0] - cx) - 2.5) ? b : a)); note("hemVent", [cx, q[1] - vent.heightCm * 0.35]); }
      if (lip) for (const r of hems) { line("hidden", smoothRow(flat(r)).map(([px, py]) => [px, py - lip]), mod); note("joinZip", [r[floor(r.length * 0.78)][0], r[floor(r.length * 0.78)][1] - lip]); }
      const y = yAt(fit.waistY), tab = (d.adjusters || []).find((a) => a.id === "waist-tabs");
      // waist tabs: from the side over the front band to a link button
      if (tab && !back) { const w = sm.waistbandWidthCm || 3.5, ym = y - w / 2, half = sm.waistCm / 2 * 0.51; for (const side of [1, -1]) { const at = (s) => screenX(v, mod, ym, s, side, { hidden: true }), end = at(half - (tab.buttonFromSideCm + 3)), root = edgeOf(v, mod, ym, side), but = at(half - tab.buttonFromSideCm); if (end === null || root === null || !visible(v, mod, end, ym)) continue; line("detail", [[root, ym - 1.4], [end + side * 1.4, ym - 1.4], [end, ym], [end + side * 1.4, ym + 1.4], [root, ym + 1.4]]); if (but !== null) marks.push({ kind: "button", at: [but, ym], r: 0.75 }); if (side === 1) note("tabs", [but ?? end, ym]); } }
      if (sm.waistbandWidthCm && visible(v, mod, cx + 1, y - 1.5)) note("waistband", [cx + 3, y - sm.waistbandWidthCm / 2]);
    }
    // pleats, by their fold lines, from the waist down
    if (level && centre.length && piece.pleats) for (const p of piece.pleats) for (const side of [1, -1]) { const c = crossing(piece, centre, crossingTop(piece) + 2) ?? 0, before = piece.pleats.filter((q) => abs(q.x - c) < abs(p.x - c)).reduce((t, q) => t + q.intakeCm, 0), pts = [], y0 = yAt(fit.waistY); for (let y = y0; y < v.H / S; y += 0.6) { const s0 = abs(p.x - c) - before - (piece.darts || []).reduce((t, q) => t + (abs(q.legs[1][0] - c) < abs(p.x - c) ? q.intakeCm : 0), 0); pts.push(((sx) => (sx === null ? null : [sx, y]))(screenX(v, mod, y, s0, side, { hidden: true }))); } lines.push(...shown(v, mod, pts).map((c) => ({ kind: "seam", pts: fewer(smoothRow(smoothRow(c)), 0.35) }))); note("pleats", pts.filter(Boolean).at(-6) || [cx, y0]); }
    if (kind === "skirt-length" && piece) {
      const hem = rim(v, mod), low = hem.length ? hem.reduce((a, b) => (b.length > a.length ? b : a)) : []; const mid = low.reduce((a, p) => (!a || abs(p[0] - cx) < abs(a[0] - cx) ? p : a), null);
      const slit = (sm.slits || []).find((s) => s.at === (back ? "cb" : "cf")); if (slit && mid) { line("edge", straight(mod, cx, mid[1] - slit.heightCm, mid[1]), mod); note(back ? "cbSlit" : "cfSlit", [cx, mid[1] - slit.heightCm * 0.6]); }
      const side = (sm.slits || []).find((s) => s.at === "left" || s.at === "right"); if (side && !back && low.length) note("sideSlit", low[side.at === "left" ? low.length - 3 : 2]);
    }
    if (isLength(kind) && sm.gatherRatio > 1 && sm.gatheredEdge === "join") for (const r of rim(v, mod, false)) { for (let i = 5; i < r.length - 5; i += 7) { const [px, py] = r[i], long = 2 + ((i * 37) % 11) * 0.35, lean = (px - cx) * 0.012; line("fold", [[px, py + 0.2], [px + lean * long, py + long]]); } note("gathers", [r[floor(r.length * 0.3)][0], r[floor(r.length * 0.3)][1] + 1.5]); }
    // a pressed crease that is sewn: down the middle of each leg
    if (kind === "trouser-leg" && sm.crease && !back) for (const side of [1, -1]) { const pts = []; for (let r = 0; r < v.H; r += 3) { let a = null, b = null; for (let i = 0; i < v.W - cx * S - 1; i++) { const q = r * v.W + round(cx * S) + side * i; if (v.id[q] >= 0 && v.id[q] >> 2 === mod && !v.inside[q]) { if (a === null) a = i; b = i; } } pts.push(a === null || b - a < 4 * S ? null : [cx + (side * (a + b)) / 2 / S, r / S]); } line("seam", smoothRow(pts.filter(Boolean)), mod); if (side === 1 && pts.some(Boolean)) note("crease", pts.filter(Boolean)[floor(pts.filter(Boolean).length / 2)]); }
    // where a sleeve meets its own head
    // (a sleeve cut in one piece with its head has no line there, nor has a mini sleeve, which is all head: only a puff gathered into its head, or a sleeve on a cap)
    if (kind === "sleeve" && !d.shape3d.mini && !/^sleeve(-left|-right)?$/.test(headOf(d)?.id || "")) { const b = mods.find((q) => q.kind === "bodice"), ring = b && b.capJoinRow; const rows = ring ? (ring[0] && ring[0].length ? ring : [ring]) : []; for (const flat of rows) for (const side of [1, -1]) { const pts = []; for (let i = 0; i + 2 < flat.length; i += 3) { const X3 = flat[i] * side * (back ? -1 : 1), z = flat[i + 2] * (back ? -1 : 1), sx = X3 + cx, sy = yAt(flat[i + 1]), q = floor(sy * S) * v.W + floor(sx * S); if (v.id[q] >= 0 && v.id[q] >> 2 === mod && abs(v.Z[q] - z) < 1.6) pts.push([sx, sy]); } if (pts.length > 3) { pts.sort((p, q) => p[0] - q[0]); line("seam", pts); if (pts[0][0] > cx) note("sleeveJoin", pts[floor(pts.length / 2)]); } } }
  });
  return { lines, marks, notes };
}
/** The waist edge's level on the centre line of a base's panel. */
function crossingTop(piece) { const r = piece.edges && piece.edges.waist, o = piece.outline; if (!r) return min(...o.map((p) => p[1])); const a = o[r[0] % o.length], b = o[r[1] % o.length], c = crossingMin(piece); return abs(a[0] - c) < abs(b[0] - c) ? a[1] : b[1]; }
const crossingMin = (piece) => { const e = piece.edges.centre || piece.edges.crotch; return e ? piece.outline[e[0] % piece.outline.length][0] : min(...piece.outline.map((p) => p[0])); };
const edgeOf = (v, mod, y, side) => { const r = round(y * S); for (let i = 0; i < v.W; i++) { const q = r * v.W + (side > 0 ? v.W - 1 - i : i); if (v.id[q] >= 0 && v.id[q] >> 2 === mod) return (side > 0 ? v.W - i : i) / S; } return null; };
const smoothRow = (r) => r.map((p, i) => { let y = 0, x = 0, n = 0; for (let d = -4; d <= 4; d++) { const q = r[i + d], m = r[i - d]; if (!q || !m) continue; y += q[1]; x += q[0]; n++; } return n ? [x / n, y / n] : p; });

/**
 * The outfit's two flats, or null when nothing is worn or it cannot be drawn.
 *
 * :param page: the StudioPage
 * :return: {width, height, levels, front, back}; a view is {fills, lines: [{kind, pts, close}], marks, notes}. kind: outline, edge,
 *   seam, fold, dart, detail, zip or hidden. fills: the inside of the garment where it shows. notes: where each feature is.
 */
export function technicalFlats(page) {
  const w = worn(page); if (!w) return null;
  const list = solids(w.mods, w.drafts); let X = 0, lo = Infinity, hi = -Infinity;
  for (const { P, I } of list) for (const i of I) { X = max(X, abs(P[3 * i])); lo = min(lo, P[3 * i + 1]); hi = max(hi, P[3 * i + 1]); }
  if (!(X > 0)) return null;
  const frame = { X: X + PAD, top: hi + PAD, W: ceil(2 * (X + PAD) * S), H: ceil((hi - lo + 2 * PAD) * S) }, bias = w.mods.map((m) => OVER[m.kind] || 0);
  const view = (sign) => {
    const v = look(list, frame, sign, bias), lines = [];
    for (const [k, kind] of KINDS.entries()) if (k) for (const c of chains(v, k)) { if (lengthOf(c) < (k === 1 ? 3 : k === 4 ? 3.5 : 1.6)) continue; const s = fewer(smooth(c)); lines.push({ kind, pts: s, close: c.length > 8 && c[0][0] === c.at(-1)[0] && c[0][1] === c.at(-1)[1] }); }
    // a fold that only runs along the outline doubles it: left out
    const rim2 = lines.filter((l) => l.kind === "outline").map((l) => l.pts), hugs = (p) => rim2.some((c) => c.some((a, i) => i && toLine(p, c[i - 1], a) < 1.1));
    for (let i = lines.length; i--; ) if (lines[i].kind === "fold") { const c = dense(lines[i].pts), near = c.filter(hugs).length; if (near > 0.5 * c.length) lines.splice(i, 1); }
    // the inside of the garment, where the neck or a hem shows it
    const seen = { ...v, id: Int16Array.from(v.id, (n, i) => (n >= 0 && v.inside[i] ? 0 : -1)) }, fills = chains(seen, 1).filter((c) => lengthOf(c) > 6 && areaOf(c) > 0.35 * lengthOf(c)).map((c) => fewer(smooth(c, 2)));
    const d = details(v, w, sign < 0, lines);
    // the edge of a wrap skirt, folded back to show the other fabric: the two sides of that band
    const wrap = w.mods.findIndex((m) => w.drafts[m.draftIndex].summary.wrap); if (wrap >= 0) for (const c of fills) {
      const ys = c.map((q) => q[1]), y0 = min(...ys), y1 = max(...ys), mid = [(min(...c.map((q) => q[0])) + max(...c.map((q) => q[0]))) / 2, (y0 + y1) / 2]; if (v.id[round(mid[1] * S) * v.W + round(mid[0] * S)] >> 2 !== wrap) continue;
      const side = (f) => { const pts = []; for (let y = y0 + 0.5; y < y1; y += 4) { const x = c.filter((q) => abs(q[1] - y) < 3).map((q) => q[0]); if (x.length) pts.push([f(...x), y]); } return pts; };
      for (const f of [min, max]) { const e = side(f); if (e.length > 2) d.lines.push({ kind: "seam", pts: [[e[0][0], y0], [e.at(-1)[0], y1]] }); } d.notes.push({ key: "wrapEdge", at: mid });
    }
    return { fills, lines: [...lines, ...d.lines], marks: d.marks, notes: d.notes, view: v };
  };
  const front = view(1), back = view(-1), at = (up) => frame.top - up;
  const levels = { neck: PAD, bust: at(w.fit.bustY), armpit: at(w.fit.armpitY), waist: at(w.fit.waistY), hip: at(w.fit.hipY), crotch: at(w.fit.crotchY) };
  const out = { width: 2 * frame.X, height: hi - lo + 2 * PAD, centre: frame.X, levels, kinds: w.mods.map((m) => m.kind), front, back };
  const of = (face, kinds) => { const v = out[face].view; return { v, mine: (x, y) => x >= 0 && y >= 0 && x < v.W && y < v.H && v.id[y * v.W + x] >= 0 && kinds.includes(w.mods[v.id[y * v.W + x] >> 2].kind), sewnOn: (x, y) => (v.id[y * v.W + x] & 3) === 2 }; };
  // where the measurements are taken: across the garment at a level (of one half, for a leg), down it at a place (without its collar or waistband), and along the outside of a sleeve
  out.across = (face, y, kinds, half = 0) => { const { v, mine } = of(face, kinds), r = round(y * S), xs = []; for (let x = 0; x < v.W; x++) if (mine(x, r) && !(half && (x / S - v.X) * half < 0)) xs.push(x); return xs.length ? [xs[0] / S, (xs.at(-1) + 1) / S] : null; };
  out.down = (face, x, kinds) => { const { v, mine, sewnOn } = of(face, kinds), c = round(x * S), ys = []; for (let y = 0; y < v.H; y++) if (mine(c, y) && !sewnOn(c, y)) ys.push(y); return ys.length ? [ys[0] / S, (ys.at(-1) + 1) / S] : null; };
  out.outside = (face, kinds, y0 = 0) => { const { v, mine } = of(face, kinds), pts = []; for (let y = max(0, round(y0 * S)); y < v.H; y += 3) { let x = v.W - 1; while (x > v.X * S && !mine(x, y)) x--; if (x > v.X * S) pts.push([(x + 1) / S, y / S]); } return pts.length > 3 ? fewer(smoothRow(pts), 0.1) : null; };
  return out;
}
