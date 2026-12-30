// The decoration kit: prints, embroidery, lace, ruffles, bows, buttons, fringe and extra fullness for
// the marketplace designs, built on the garment's own mesh. A recipe (js/decor/*.js) says what goes
// where; this file finds the surface and the edges, makes the shapes and draws the textures.
//
// Everything here is dressing on the figure. The pattern a visitor downloads is still the plain cut.
//
// Coordinates are the figure's centimetres: x to the viewer's right, y up from the floor, z towards
// the viewer. On a sleeve, "arm" coordinates are used instead: a = across the arm (positive = the
// outside), t = down the arm from the underarm; one recipe dresses both arms, mirrored.

const TAU = Math.PI * 2;
const { sin, cos, abs, min, max, hypot, floor, round, sqrt, atan2 } = Math;
export const clamp = (v, lo = 0, hi = 1) => min(hi, max(lo, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const vec = { sub, add, dot, cross, unit, mix: mix3 };
/** A repeatable random number source, so a garment looks the same each time it is built. */
export function dice(seed = 1) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---- colours -----------------------------------------------------------------
const rgb = (hex) => { const n = parseInt(String(hex).replace("#", "").slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const hex = (c) => "#" + c.map((v) => round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
/** Mix two colours: tone("#fff", "#000", .2). */
export const tone = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => lerp(v, q[i], t))); };
export const lighter = (c, t = 0.2) => tone(c, "#ffffff", t);
export const darker = (c, t = 0.2) => tone(c, "#000000", t);

// ---- the surface of one garment piece ------------------------------------------
/** The local frame of a piece: the body axis, or one arm. */
function framesOf(mod) {
  if (mod.kind !== "sleeve") return [{ side: 0, o: [0, 0, 0], down: [0, -1, 0], out: [1, 0, 0], fwd: [0, 0, 1] }];
  const f = mod.mesh.frames, P = mod.mesh.positions;
  let o = [20, 132, -1], e = [0.866, 0.5, 0];
  if (f && f[9] !== undefined) { o = [abs(f[0]), f[1], f[2]]; e = [abs(f[3]), f[4], 0]; }
  const out = unit(e), down = unit([out[1], -out[0], 0]);
  const sides = P.some((v, i) => i % 3 === 0 && v < -8) ? [1, -1] : [1];
  return sides.map((s) => ({ side: s, o: [s * o[0], o[1], o[2]], down: [s * down[0], down[1], 0], out: [s * out[0], out[1], 0], fwd: [0, 0, 1] }));
}

class Surface {
  constructor(mod, positions, normals) {
    this.P = positions; this.N = normals; this.I = mod.mesh.indices; this.frames = framesOf(mod);
    this.bins = this.frames.map((f) => {
      const bins = new Map(); let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < this.I.length; i += 3) {
        const P = positions, I = this.I, A = 3 * I[i], B = 3 * I[i + 1], C = 3 * I[i + 2]; if (f.side && P[A] * f.side < 0) continue;
        const deep = (v) => (P[v] - f.o[0]) * f.down[0] + (P[v + 1] - f.o[1]) * f.down[1] + (P[v + 2] - f.o[2]) * f.down[2], t0 = deep(A), t1 = deep(B), t2 = deep(C);
        const a = min(t0, t1, t2), b = max(t0, t1, t2); if (a < lo) lo = a; if (b > hi) hi = b;
        for (let k = floor(a); k <= floor(b); k++) { if (!bins.has(k)) bins.set(k, []); bins.get(k).push(i); }
      }
      return { bins, lo, hi };
    });
  }
  at(i) { return [this.P[3 * i], this.P[3 * i + 1], this.P[3 * i + 2]]; }
  normal(i) { return [this.N[3 * i], this.N[3 * i + 1], this.N[3 * i + 2]]; }
  /** The outermost point met by a ray square to the axis at depth t; null where there is no cloth. */
  cast(fi, t, origin, dir) {
    const f = this.frames[fi], list = this.bins[fi].bins.get(floor(t)); if (!list) return null;
    let best = null, far = -Infinity; const { P, I } = this, [dx, dy, dz] = dir, [ox, oy, oz] = origin;
    for (const i of list) { // (written out in plain numbers: this runs for every stitch, pocket and petal)
      const a = 3 * I[i], b = 3 * I[i + 1], c = 3 * I[i + 2], ax = P[a], ay = P[a + 1], az = P[a + 2];
      const px = P[b] - ax, py = P[b + 1] - ay, pz = P[b + 2] - az, rx = P[c] - ax, ry = P[c + 1] - ay, rz = P[c + 2] - az;
      const hx = dy * rz - dz * ry, hy = dz * rx - dx * rz, hz = dx * ry - dy * rx, d = px * hx + py * hy + pz * hz; if (abs(d) < 1e-9) continue;
      const sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * hx + sy * hy + sz * hz) / d; if (u < -0.001 || u > 1.001) continue;
      const qx = sy * pz - sz * py, qy = sz * px - sx * pz, qz = sx * py - sy * px, v = (dx * qx + dy * qy + dz * qz) / d; if (v < -0.001 || u + v > 1.001) continue;
      const w = (rx * qx + ry * qy + rz * qz) / d; if (w <= far || w < 0) continue;
      far = w; best = [I[i], I[i + 1], I[i + 2], u, v];
    }
    if (!best) return null;
    const [ia, ib, ic, u, v] = best;
    let n = unit(add(add(this.normal(ia).map((x) => x * (1 - u - v)), this.normal(ib), u), this.normal(ic), v));
    if (dot(n, dir) < 0) n = n.map((x) => -x);
    return { p: add(origin, dir, far), n, frame: f };
  }
}

/** The open edges of a mesh as closed, ordered loops of vertex numbers. */
function openLoops(P, I) {
  const id = new Map(), w = new Int32Array(P.length / 3);
  for (let i = 0; i < w.length; i++) { const k = ((round(P[3 * i] * 60) + 65536) * 131072 + round(P[3 * i + 1] * 60) + 65536) * 131072 + round(P[3 * i + 2] * 60) + 65536; if (!id.has(k)) id.set(k, i); w[i] = id.get(k); }
  const count = new Map(), m = w.length;
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = w[I[t + e]], b = w[I[t + ((e + 1) % 3)]]; if (a !== b) { const k = a < b ? a * m + b : b * m + a; count.set(k, (count.get(k) || 0) + 1); } }
  const next = new Map(); const link = (a, b) => { if (!next.has(a)) next.set(a, new Set()); next.get(a).add(b); };
  for (const [k, n] of count) if (n === 1) { const a = floor(k / m), b = k % m; link(a, b); link(b, a); }
  // where two open edges touch (at the top of a slit), the way on is found through the triangles between them: the edge
  // of the same fabric, not of the layer beside it
  const meets = new Map([...next].filter(([, to]) => to.size > 2).map(([v]) => [v, []])), key = (a, b) => (a < b ? a * m + b : b * m + a);
  if (meets.size) for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const T = meets.get(w[I[t + e]]); if (T) T.push([w[I[t]], w[I[t + 1]], w[I[t + 2]]]); }
  const onward = (from, v) => { const T = [...(meets.get(v) || [])]; for (let u = from; ; ) { const k = T.findIndex((t) => t.includes(u)); if (k < 0) return undefined; const x = T.splice(k, 1)[0].find((i) => i !== u && i !== v); if (x === undefined) return undefined; if (count.get(key(v, x)) === 1 && next.get(v).has(x)) return x; u = x; } };
  const loops = [];
  for (const s of meets.size ? [...next.keys()].sort((a, b) => meets.has(a) - meets.has(b)) : next.keys()) while (next.get(s).size) {
    const loop = [s]; let v = s, last = null;
    for (;;) { const n = (last !== null && next.get(v).size > 1 && onward(last, v)) || [...next.get(v)][0]; if (n === undefined) break; next.get(v).delete(n); next.get(n).delete(v); last = v; v = n; if (v === s) break; loop.push(v); }
    if (loop.length > 7) loops.push(loop);
  }
  return loops;
}
const lengthOf = (pts, closed) => pts.reduce((s, p, i) => s + (i || closed ? hypot(...sub(p.p, pts[(i || pts.length) - 1].p)) : 0), 0);
/** Points along a path, evenly spaced. */
export function resample(pts, n, closed = false) {
  const src = closed ? [...pts, pts[0]] : pts, at = [0];
  for (let i = 1; i < src.length; i++) at.push(at[i - 1] + hypot(...sub(src[i].p, src[i - 1].p)));
  const L = at[at.length - 1], out = []; let j = 1;
  for (let i = 0; i < n; i++) {
    const d = (L * i) / (closed ? n : n - 1); while (j < at.length - 1 && at[j] < d) j++;
    const k = clamp((d - at[j - 1]) / (at[j] - at[j - 1] || 1)); out.push({ p: mix3(src[j - 1].p, src[j].p, k), n: unit(mix3(src[j - 1].n, src[j].n, k)) });
  }
  return out;
}
/** Rounds the corners of a path (its points and its normals). */
export function smooth(pts, passes = 2, closed = false) {
  for (let k = 0; k < passes; k++) pts = pts.map((q, i) => {
    const a = pts[i - 1] || (closed ? pts[pts.length - 1] : q), b = pts[i + 1] || (closed ? pts[0] : q);
    return { p: mix3(q.p, mix3(a.p, b.p, 0.5), 0.5), n: unit(mix3(q.n, mix3(a.n, b.n, 0.5), 0.5)) };
  });
  return pts;
}

// ---- fullness: moves the cloth itself -------------------------------------------
// (each follows the cloth the piece is drawn in, kit.hand (cloth.js): as the maker designed it in
// the maker's cloth; in a lighter or softer cloth more and deeper folds and less held width, in
// a stiffer or heavier one fewer folds and more)
const HAND_ONE = Object.freeze({ foldCount: 1, foldDepth: 1, flareHold: 1, puffHold: 1, creaseHold: 1, sag: 1, motion: 1 });
const handOf = (kit) => (kit && kit.hand && kit.hand.k) || HAND_ONE;
/** Gathers and width on a skirt: `add` cm wider all round at the hem, with `folds` soft folds. */
export function flare({ from = 107, to = 46, add: wide0 = 10, pow = 1.15, folds: folds0 = 12, depth: depth0 = 2, back = 1, cz = -0.8, turn = 0.4 } = {}) {
  return (p, kit) => {
    const H = handOf(kit), wide = wide0 * H.flareHold, folds = max(3, round(folds0 * H.foldCount)), depth = depth0 * H.foldDepth;
    const x = p[0], z = p[2] - cz, r = hypot(x, z) || 1, a = atan2(x, z);
    // never above the edge of the top worn over it: the cloth under a top is not there to be widened
    const start = min(from, kit.topAt ? kit.topAt(a) - 1.2 : from), t = clamp((start - p[1]) / (start - to), 0, 1.4); if (!t) return p;
    const behind = 1 + (back - 1) * (0.5 - 0.5 * cos(a));
    const lean = 0.45 * sin(2 * a + 0.4) + 0.3 * sin(3 * a + 1.9), deep = 0.8 + 0.2 * sin(3 * a + 0.8);
    const k = wide * t ** pow * behind + depth * deep * t ** 1.3 * (cos(folds * a + turn + lean) + 0.3 * cos((folds * 2 - 3) * a + 1.7 + lean));
    return [x + (x / r) * k, p[1], p[2] + (z / r) * k];
  };
}
/** A gathered, blown-up sleeve between t0 and t1 down the arm; the shoulder seam and the cuff stay put. */
export function puff({ t0 = null, t1 = 40, add: wide0 = 6, peak = 0.5, pow = 0.8, folds: folds0 = 11, depth: depth0 = 0.7, inner = 0.4 } = {}) {
  const fn = (p, k) => {
    const H = handOf(k), wide = wide0 * H.puffHold, folds = max(3, round(folds0 * H.foldCount)), depth = depth0 * H.foldDepth;
    const f = k.frames[p[0] < 0 && k.frames[1] ? 1 : 0], d = sub(p, f.o), t = dot(d, f.down);
    const c = add(f.o, f.down, t), r = sub(p, c), a = dot(r, f.out), z = r[2], R = hypot(a, z); if (R < 0.01) return p;
    const ang = atan2(a, z), w = 0.5 + 0.5 * sin(ang), start = t0 === null ? k.capAt(ang) : max(t0, k.capAt(ang));
    const q = (t - start) / (t1 - start); if (q <= 0 || q >= 1) return p;
    const s = q < peak ? (q / peak) * 0.5 : 0.5 + ((q - peak) / (1 - peak)) * 0.5, b = sin(Math.PI * s) ** pow;
    // no two folds alike: they lean, some are deeper, and they melt away where the cloth is fullest
    const lean = 0.5 * sin(2 * ang + 0.7) + 0.35 * sin(3 * ang + 2.1) + 0.5 * sin(2.6 * q + 2 * ang), deep = 0.75 + 0.25 * sin(3 * ang + 1.3) + 0.2 * sin(5 * ang + 4 * q);
    const g = (wide * b * (1 + 0.05 * sin(3 * ang + 1)) + depth * deep * sqrt(b) * (1 - 0.35 * b) * (cos(folds * ang + 0.6 + lean) + 0.22 * cos((2 * folds - 3) * ang + 1.4 * lean))) * lerp(inner, 1, w);
    return add(p, r, g / R);
  };
  return fn;
}
/** A wide, falling bell from t0 to the end of the sleeve (or of a trouser leg with `leg: true`). */
export function bell({ t0 = 24, t1 = 54, add: wide0 = 7, pow = 1.4, folds: folds0 = 9, depth: depth0 = 1, inner = 0.5 } = {}) {
  return (p, k) => {
    const H = handOf(k), wide = wide0 * H.flareHold, folds = max(3, round(folds0 * H.foldCount)), depth = depth0 * H.foldDepth;
    const f = k.frames[p[0] < 0 && k.frames[1] ? 1 : 0], t = dot(sub(p, f.o), f.down); if (t <= t0) return p;
    const c = add(f.o, f.down, t), r = sub(p, c), a = dot(r, f.out), R = hypot(a, r[2]); if (R < 0.01) return p;
    const ang = atan2(a, r[2]), q = clamp((t - t0) / (t1 - t0), 0, 1.2), w = 0.5 + 0.5 * sin(ang);
    return add(p, r, ((wide * q ** pow + depth * q * cos(folds * ang + 0.5)) * lerp(inner, 1, w)) / R);
  };
}
/** Fuller trouser legs: `out` cm added outwards and to the front and back, `peak` of the way down. */
export function legs({ from = 104, to = 8, add: wide0 = 5, peak = 0.6, end = 0.6, folds: folds0 = 5, depth: depth0 = 0.8, cx = 9 } = {}) {
  return (p, kit) => {
    const H = handOf(kit), wide = wide0 * H.flareHold, folds = max(3, round(folds0 * H.foldCount)), depth = depth0 * H.foldDepth;
    const t = clamp((from - p[1]) / (from - to)); if (!t) return p;
    const s = p[0] < 0 ? -1 : 1, leg = lerp(5, cx, clamp((from - p[1]) / 34)), x = p[0] * s - leg, z = p[2] + 0.8, r = hypot(x, z) || 1, a = atan2(x, z);
    const shape = t < peak ? sin((t / peak) * Math.PI / 2) : lerp(1, end, ((t - peak) / (1 - peak)) ** 1.6);
    const inside = clamp((x / r + 1) / 1, 0, 1), low = clamp((84 - p[1]) / 16), w = lerp(clamp(0.5 + 0.5 * x / r), 1, low) * lerp(0.25, 1, inside);
    const k = (wide * shape + depth * shape * cos(folds * a + 0.5)) * w;
    return [p[0] + s * (x / r) * k, p[1], p[2] + (z / r) * k];
  };
}

// ---- textures ----------------------------------------------------------------
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = max(2, round(w)); c.height = max(2, round(h)); return c; };

/**
 * Lace by the metre, 12 cm to a repeat: a fine net, corded flowers and leaves, a scalloped edge with
 * small loops. White on clear; how thick the thread lies is in the red channel (the relief).
 */
function drawLace(g, W, H, { scallop = 3, net = 1, dense = 1, edge = true, pale = false } = {}) {
  const sw = W / scallop, r = dice(scallop * 7 + round(H)), foot = edge ? H * 0.88 : H, deep = edge ? min(H * 0.11, sw * 0.42) : 0, white = (v) => { if (pale) v = round(190 + v * 0.255); return `rgb(${v},${v},${v})`; };
  g.clearRect(0, 0, W, H); g.save(); g.lineCap = g.lineJoin = "round";
  const outline = () => { g.beginPath(); g.moveTo(-9, -9); g.lineTo(W + 9, -9); g.lineTo(W + 9, foot); for (let i = scallop; i > -1; i--) g.quadraticCurveTo((i - 0.5) * sw, foot + deep * 2, (i - 1) * sw, foot); g.lineTo(-9, foot); g.closePath(); };
  g.save(); outline(); g.clip();
  // the net: small hexagons
  if (net) { const m = W / 58, h = m * 0.866; g.strokeStyle = white(150); g.lineWidth = m * 0.3; for (let y = -1; y * h < H + 4 * h; y++) for (let x = -1; x < 60; x++) { const cx = x * m + (y & 1 ? m / 2 : 0), cy = y * h; g.beginPath(); g.moveTo(cx - m * 0.5, cy + h * 0.3); g.lineTo(cx, cy); g.lineTo(cx + m * 0.5, cy + h * 0.3); g.moveTo(cx, cy); g.lineTo(cx, cy - h * 0.7); g.stroke(); } }
  const shape = (path, fill = 176) => { g.fillStyle = white(fill); g.strokeStyle = white(250); g.lineWidth = W * 0.0045; g.beginPath(); path(); g.fill(); g.stroke(); };
  const petals = (x, y, R, n, turn) => {
    for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU, c = cos(a), s = sin(a), px = (u, v) => x + (c * u - s * v) * R, py = (u, v) => y + (s * u + c * v) * R;
      shape(() => { g.moveTo(px(0.16, 0), py(0.16, 0)); g.bezierCurveTo(px(0.45, 0.42), py(0.45, 0.42), px(0.95, 0.46), py(0.95, 0.46), px(1, 0), py(1, 0)); g.bezierCurveTo(px(0.95, -0.46), py(0.95, -0.46), px(0.45, -0.42), py(0.45, -0.42), px(0.16, 0), py(0.16, 0)); });
      g.strokeStyle = white(120); g.lineWidth = W * 0.002; for (const k of [-0.16, 0, 0.16]) { g.beginPath(); g.moveTo(px(0.28, k * 0.4), py(0.28, k * 0.4)); g.lineTo(px(0.84, k), py(0.84, k)); g.stroke(); } }
    shape(() => g.arc(x, y, R * 0.2, 0, TAU), 235);
  };
  const leaf = (x, y, a, L) => { const c = cos(a), s = sin(a), P = (u, v) => [x + (c * u - s * v) * L, y + (s * u + c * v) * L]; shape(() => { g.moveTo(...P(0, 0)); g.quadraticCurveTo(...P(0.5, 0.36), ...P(1, 0)); g.quadraticCurveTo(...P(0.5, -0.36), ...P(0, 0)); }, 160); g.strokeStyle = white(250); g.lineWidth = W * 0.002; g.beginPath(); g.moveTo(...P(0.08, 0)); g.lineTo(...P(0.9, 0)); g.stroke(); };
  // rows of flowers, large at the edge and smaller higher up, joined by stems and leaves; drawn three times so the repeat has no seam
  const step = sw * 0.8 / dense, rows = max(1, round((foot - sw * 0.1) / step)), plan = [];
  for (let q = 0; q < rows; q++) for (let i = 0; i < scallop; i++) plan.push([(i + (q & 1 ? 1 : 0.5)) * sw, foot - sw * 0.24 - q * step, sw * (q ? 0.27 + 0.05 * r() : 0.36), q & 1 ? 5 : 6, r() * 3]);
  for (const off of [-W, 0, W]) for (const [x, y, R, , t] of plan) { g.strokeStyle = white(235); g.lineWidth = W * 0.006; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + off, y); g.quadraticCurveTo(x + off + d * sw * 0.12, y - step * 0.55, x + off + d * sw * 0.5, y - step); g.stroke(); leaf(x + off + d * sw * 0.2, y - step * 0.42, -Math.PI / 2 + d * 0.95 + 0.2 * sin(t), sw * 0.24); leaf(x + off + d * sw * 0.26, y - step * 0.12, d > 0 ? 0.3 : Math.PI - 0.3, sw * 0.2); } }
  for (const off of [-W, 0, W]) for (const [x, y, R, n, t] of plan) petals(x + off, y, R, n, t);
  g.restore();
  if (edge) { g.strokeStyle = white(250); g.lineWidth = W * 0.009; for (let i = 0; i < scallop; i++) { g.beginPath(); g.moveTo(i * sw, foot); g.quadraticCurveTo((i + 0.5) * sw, foot + deep * 2, (i + 1) * sw, foot); g.stroke(); const m = 9; for (let k = 0; k <= m; k++) { const u = k / m, x = (i + u) * sw, y = foot + deep * 4 * u * (1 - u); g.lineWidth = W * 0.004; g.beginPath(); g.arc(x, y + W * 0.006, W * 0.0062, 0, TAU); g.stroke(); } } }
  g.fillStyle = white(235); g.fillRect(0, 0, W, W * 0.008); g.restore();
}

// ---- the kit a recipe works with -------------------------------------------------
export class Kit {
  constructor({ mod, positions, normals, THREE, cloth, seed = 1, hand = null }) {
    this.THREE = THREE; this.mod = mod; this.part = mod.kind; this.cloth = cloth; this.hand = hand || (mod && mod.cloth) || null; this.rand = dice(seed);
    this.surface = new Surface(mod, positions, normals); this.frames = this.surface.frames; this.parts = new Map(); this.arm = 0;
    const b = this.surface.bins[0]; this.t0 = b.lo; this.t1 = b.hi; this.top = -b.lo; this.bottom = -b.hi; // top/bottom: heights (y) of a body piece
  }
  /** How far the hem of the shorts or the mini laps over the piece zipped on inside it, cm (0: a base cut without a lap hem, or none worn). */
  get lip() { const t = this.topAt || this.mod.topAt || this.mod.above; return (t && t.lip) || this.mod.lipCm || 0; }
  /** Runs fn once per arm; inside it, arm coordinates mean that arm. */
  eachArm(fn) { this.frames.forEach((f, i) => { this.arm = i; fn(f.side || 1); }); this.arm = 0; }
  /** Runs fn for x and for its mirror: both((s) => k.button(k.front(s * 7, 100))). */
  both(fn) { fn(1); fn(-1); }

  // ---- finding a place: each returns { p: point, n: outward direction } or null
  front(x, y) { return this.surface.cast(0, -y, [x, y, -0.8], [0, 0, 1]); }
  back(x, y) { return this.surface.cast(0, -y, [x, y, -0.8], [0, 0, -1]); }
  /** Round the body at height y: angle 0 = front, 90 = the viewer's right, 180 = back. */
  around(deg, y, cx = 0) { const a = (deg * Math.PI) / 180; return this.surface.cast(0, -y, [cx, y, -0.8], [sin(a), 0, cos(a)]); }
  /** On a sleeve: a cm across the arm (positive = outside) and t cm down it, on the front or the back. */
  armFront(a, t, behind = false) { const f = this.frames[this.arm]; return this.surface.cast(this.arm, t, add(add(f.o, f.down, t), f.out, a), [0, 0, behind ? -1 : 1]); }
  /** Round the arm: angle 0 = front, 90 = the outside, 180 = back, 270 = next to the body. */
  armAround(deg, t) { const f = this.frames[this.arm], a = (deg * Math.PI) / 180; return this.surface.cast(this.arm, t, add(f.o, f.down, t), unit(add(f.fwd.map((v) => v * cos(a)), f.out, sin(a)))); }
  /** A ring round the body at height y (or, on a sleeve, round the arm at t), as a closed path. */
  ring(at, { n = 96, from = 0, to = 360, cx = 0 } = {}) {
    const full = to - from >= 360, out = [];
    for (let i = 0; i < n; i++) { const d = lerp(from, to, i / (full ? n : n - 1)), q = this.part === "sleeve" ? this.armAround(d, at) : this.around(d, at, cx); if (q) out.push(q); }
    return out;
  }
  /** A path through points given as [x, y] on the front (or back) of the garment. */
  line(points, { behind = false, step = 0.7, lift = 0 } = {}) {
    const out = [];
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1], [x1, y1] = points[i], m = max(1, round(hypot(x1 - x0, y1 - y0) / step));
      for (let j = i === 1 ? 0 : 1; j <= m; j++) { const x = lerp(x0, x1, j / m), y = lerp(y0, y1, j / m), q = this.part === "sleeve" ? this.armFront(x, y, behind) : behind ? this.back(x, y) : this.front(x, y); if (q) out.push(lift ? { ...q, p: add(q.p, q.n, lift) } : q); }
    }
    return out;
  }
  /**
   * The garment's own edges as ordered paths. A top: neck, armRight, armLeft, hem (and collar). A skirt:
   * top, hem. Trousers: top, hemRight, hemLeft. A sleeve (inside eachArm): cap, cuff.
   * { n } sets the number of points; the path is closed.
   */
  edge(name, { n = 0, smoothing = 3 } = {}) {
    if (!this.loops) this.loops = openLoops(this.surface.P, this.surface.I).map((l) => {
      const pts = l.map((i) => ({ p: this.surface.at(i), n: this.surface.normal(i) })), c = [0, 1, 2].map((k) => pts.reduce((s, q) => s + q.p[k], 0) / pts.length);
      const ys = pts.map((q) => q.p[1]); return { pts, c, lo: min(...ys), hi: max(...ys), len: lengthOf(pts, true) };
    }).filter((l) => l.len > 12);
    const mid = (this.top + this.bottom) / 2, side = this.frames[this.arm].side;
    const fits = this.loops.filter((l) => {
      const x = l.c[0], y = l.c[1];
      if (this.part === "sleeve") return x * side > 0 && (name === "cuff" ? y < 112 && l.hi < 118 : y > 118);
      if (this.part === "bodice") { if (name === "armRight") return x > 9; if (name === "armLeft") return x < -9; if (abs(x) > 5) return false; return name === "hem" ? y < 112 : name === "collar" ? l.lo > 147 : y > 124 && l.lo < 147; }
      if (name === "top") return y > mid; if (y > mid) return false;
      return name === "hemRight" ? x > 3 : name === "hemLeft" ? x < -3 : true;
    });
    if (!fits.length) return [];
    const best = fits.reduce((a, b) => (b.len > a.len * 1.02 ? b : a));
    const pts = resample(best.pts, n || max(24, round(best.len / 0.6)), true);
    // outward means away from the body's (or the arm's) middle line, not into the turned hem
    const out = pts.map((q) => { const f = this.frames[this.arm], t = dot(sub(q.p, f.o), f.down), r = unit(sub(q.p, add(f.o[0] ? f.o : [q.p[0] * 0.35, 0, -0.8], f.down, f.side ? t : -q.p[1]))); return { p: q.p, n: unit(mix3(q.n, dot(q.n, r) < 0 ? q.n.map((v) => -v) : r, dot(q.n, r) < 0.2 ? 0.9 : 0.35)) }; });
    return smooth(out, smoothing, true);
  }

  // ---- materials: { color, rough, metal, sheen, lace } or "cloth" (the visitor's own cloth and colour)
  bucket(mat) {
    const key = mat === "cloth" ? "cloth" : JSON.stringify(mat);
    if (!this.parts.has(key)) this.parts.set(key, { mat, pos: [], nrm: [], uv: [], idx: [], side: [], gat: [], held: [] });
    return this.parts.get(key);
  }
  /** Any surface as a net of points rows x cols; out[i][j] = the outward direction there (or one for all). */
  net(rows, mat, { out = null, wrap = false, uv = null, gather = null } = {}) {
    const b = this.bucket(mat), start = b.pos.length / 3, R = rows.length, C = rows[0].length;
    const get = (i, j) => rows[clamp(i, 0, R - 1)][wrap ? (j + C) % C : clamp(j, 0, C - 1)];
    const N = [], tip = []; let flip = 0;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
      let n = cross(sub(get(i, j + 1), get(i, j - 1)), sub(get(i + 1, j), get(i - 1, j)));
      const o = !out ? null : Array.isArray(out[0]) ? (Array.isArray(out[0][0]) ? out[i][j] : out[j]) : out;
      // (at the tip of a dome the points fall together: it faces outwards)
      if (hypot(...n) < 1e-9) { N.push([0, 0, 0]); tip.push([i * C + j, unit(o && hypot(...o) > 1e-9 ? o : [0, 0, 1])]); continue; }
      n = unit(n); if (o) flip += dot(n, o); N.push(n);
    }
    const s = flip < 0 ? -1 : 1, W = wrap ? C + 1 : C; for (const [k, o] of tip) N[k] = o.map((v) => s * v);
    for (let i = 0; i < R; i++) for (let jj = 0; jj < W; jj++) { const j = jj % C, p = rows[i][j], n = N[i * C + j]; b.pos.push(...p); b.nrm.push(s * n[0], s * n[1], s * n[2]); b.uv.push(...(uv ? uv(i, jj) : [jj * 0.5, i * 0.5])); b.side.push(this.frames[this.arm].side); b.gat.push(...(gather ? gather(i, jj) : [0, 0, 0])); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < W - 1; j++) { const a = start + i * W + j, c = a + 1, d = a + W, e = d + 1; if (s < 0) b.idx.push(a, d, c, c, d, e); else b.idx.push(a, c, d, c, e, d); }
    if (this.hold) b.held.push([start, b.pos.length / 3, this.hold]);
    return this;
  }
  /** A cord, a seam piping or a wire along a path. */
  cord(path, r = 0.2, mat = { color: "#c9a64a", metal: 0.6, rough: 0.4 }, { lift = r * 0.7, closed = false, sides = 7 } = {}) {
    if (path.length < 2) return this;
    const n = path.length, rows = [];
    for (let i = 0; i < n; i++) {
      const a = path[i - 1] || (closed ? path[n - 1] : path[i]), b = path[i + 1] || (closed ? path[0] : path[i]), T = unit(sub(b.p, a.p)), o = unit(add(path[i].n, T, -dot(path[i].n, T))), s = cross(T, o), c = add(path[i].p, path[i].n, lift);
      rows.push(Array.from({ length: sides }, (_, j) => { const q = (j / sides) * TAU, rr = typeof r === "function" ? r(i / (n - 1)) : r; return add(add(c, o, cos(q) * rr), s, sin(q) * rr); }));
    }
    if (closed) rows.push(rows[0].slice());
    return this.net(rows, mat, { wrap: true, out: rows.map((row, i) => row.map((p) => sub(p, add(path[i % n].p, path[i % n].n, lift)))) });
  }
  /** Two strands twisted together. */
  rope(path, r = 0.25, mat, { turns = 0.9, lift = r } = {}) {
    if (path.length < 2) return this;
    const L = lengthOf(path), pts = resample(path, max(6, round(L / 0.18)));
    for (const ph of [0, Math.PI]) this.cord(pts.map((q, i) => { const T = unit(sub((pts[i + 1] || q).p, (pts[i - 1] || q).p)), s = unit(cross(T, q.n)), a = ph + (i * 0.18 * TAU * turns); return { p: add(add(q.p, q.n, lift + cos(a) * r * 0.55), s, sin(a) * r * 0.55), n: q.n }; }), r * 0.62, mat, { lift: 0, sides: 5 });
    return this;
  }
  /**
   * A gathered frill hanging from a path. depth: cm (or a function of 0..1 along the path); waves: cm of
   * path per wave; amp: how deep the waves are; out: how far it stands off; dir: the way it falls
   * (default down); mat "cloth", a colour, or { lace: "#f3ead6" }.
   */
  /**
   * A flutter sleeve or a cape over the shoulder: a soft frill that falls down the arm all round it.
   * path: a run of an armhole's edge; depth: cm, or a function of 0..1 along it.
   */
  flutter(name, { depth = 9, waves = 4.5, amp = 0.9, mat = "cloth", from = 0.42, flare = 0.45, lift = 0.15, rows = 10, over = 1 } = {}) {
    const all = this.edge(name); if (all.length < 8) return this;
    const c = [0, 1, 2].map((o) => all.reduce((s, q) => s + q.p[o], 0) / all.length), side = c[0] < 0 ? -1 : 1, d = unit([side * 0.62, -0.78, 0]), hi = max(...all.map((q) => q.p[1])), lo = min(...all.map((q) => q.p[1]));
    // the run over the shoulder, from low on the front, up and over, to low on the back
    const run = all.map((q) => ({ q, a: atan2(q.p[2] - c[2], q.p[1] - c[1]) })).filter(({ q }) => (q.p[1] - lo) / (hi - lo) > from).sort((a, b) => b.a - a.a).map(({ q }) => ({ p: q.p, n: unit(add(sub(q.p, c), d, -dot(sub(q.p, c), d))) }));
    return this.frill(smooth(run, 3), { depth: typeof depth === "function" ? depth : (u) => depth * sin(Math.PI * clamp(0.06 + 0.88 * u)) ** 0.55 * over, waves, amp, out: flare, lift, dir: d, mat, rows, curl: 0.15 });
  }
  frill(path, { depth = 5, waves = 2.6, amp = 0.8, out = 0.35, lift = 0.12, dir = null, mat = "cloth", closed = false, rows = 7, curl = 0.35, head = 0 } = {}) {
    if (path.length < 3) return this;
    const L = lengthOf(path, closed), n = max(12, round((L / waves) * 9)), pts = resample(path, n, closed), D = typeof depth === "function" ? depth : () => depth, w = max(1, round(L / waves)), wob = this.rand() * 6, grid = [];
    if (closed) pts.push(pts[0]);
    for (let i = 0; i < rows; i++) {
      const v = i / (rows - 1);
      grid.push(pts.map((q, j) => {
        const u = j / (closed ? n : n - 1), a = u * w * TAU + 0.7 * sin(u * TAU * 2 + wob), T = unit(sub((pts[j + 1] || q).p, (pts[j - 1] || q).p));
        let d = dir ? (typeof dir === "function" ? dir(q, u) : dir) : [0, -1, 0]; d = unit(add(unit(add(d, q.n, -dot(d, q.n) * 0.75)), q.n, out));
        const dep = D(u), wave = amp * v ** 0.75, base = add(q.p, q.n, lift + (v < 0.08 ? 0 : 0.05));
        return add(add(add(base, d, dep * v - head), q.n, wave * (0.55 + 0.45 * sin(a)) + wave * 0.45 * sin(a)), T, curl * wave * sin(2 * a));
      }));
    }
    const full = 1.25; // the gathered cloth is longer than the edge it hangs from
    const gather = mat === "cloth" ? (i, j) => [(j / n) * L * full, (i / (rows - 1)) * D(j / n), 0.9 * Math.max(0, 1 - i / (rows - 1)) ** 0.8] : null;
    return this.net(grid, mat, { gather, out: pts.map((q) => q.n), uv: mat && mat.lace ? (i, j) => [(j / n) * max(1, round((L * full) / 12)), 1 - i / (rows - 1)] : (i, j) => [(j / n) * L * full, -(i / (rows - 1)) * D(j / n)] });
  }
  /**
   * One side of a V neckline as a path, from the middle of the back over the shoulder to the point of the V
   * and `past` cm beyond it, so two bands cross in a neat point. side: 1 = the viewer's right, -1 = left.
   */
  vee(side, { past = 3, name = "neck" } = {}) {
    const all = this.edge(name).filter((q) => q.p[0] * side > -0.3); if (all.length < 8) return [];
    const run = all, low = run.reduce((m, q) => (q.p[2] > 0 && q.p[1] < m.p[1] ? q : m), run.find((q) => q.p[2] > 0) || run[0]), out = [low], left = new Set(run); left.delete(low);
    while (left.size) { const l = out[out.length - 1]; let b = null, d = 2.5; for (const q of left) { const e = hypot(...sub(q.p, l.p)); if (e < d) { d = e; b = q; } } if (!b) break; left.delete(b); out.push(b); }
    const path = smooth(out.reverse(), 2), end = path[path.length - 1], back = path[max(0, path.length - 9)], d = unit(sub(end.p, back.p));
    for (let i = 1; i <= past / 0.6; i++) { const p = add(end.p, d, i * 0.6), q = this.front(p[0], p[1]); if (q) path.push(q); }
    return path;
  }
  /** Flat trim laid along a path: ribbon, braid, waistband, lace edging. width goes to the path's right-hand side. */
  band(path, width = 1.2, mat = { color: "#222222" }, { lift = 0.12, closed = false, dir = null, rows = 3, over = null } = {}) {
    if (path.length < 2) return this;
    const pts = closed ? [...path, path[0]] : path, L = lengthOf(pts), grid = [], outs = [];
    for (let i = 0; i < rows; i++) { const v = i / (rows - 1); grid.push(pts.map((q, j) => {
      const T = unit(sub((pts[j + 1] || (closed ? pts[1] : q)).p, (pts[j - 1] || (closed ? pts[pts.length - 2] : q)).p)), s = dir ? unit(add(dir, q.n, -dot(dir, q.n))) : unit(cross(q.n, T)), w = typeof width === "function" ? width(j / (pts.length - 1)) : width;
      let p = add(q.p, s, w * v); if (over) { const h = over(p); if (h) p = h.p; } outs[j] = q.n; return add(p, q.n, lift); })); }
    return this.net(grid, mat, { out: outs, uv: mat && mat.lace ? (i, j) => [(j / (pts.length - 1)) * max(1, round(L / 12)), 1 - i / (rows - 1)] : (i, j) => [(j / (pts.length - 1)) * L, -(i / (rows - 1)) * (typeof width === "function" ? 1 : width)] });
  }
  /**
   * Cloth laid over the garment: at(u, v) gives [x, y] on the front (or back, or arm coordinates on a
   * sleeve) for u and v from 0 to 1. Pockets, collars, panels, patches. bulge puffs the middle.
   */
  lay(at, mat = "cloth", { nu = 12, nv = 12, lift = 0.25, bulge = 0, behind = false, stitch = null } = {}) {
    const grid = [], outs = [];
    for (let i = 0; i <= nv; i++) { const row = [], o = []; for (let j = 0; j <= nu; j++) {
      const [x, y] = at(j / nu, i / nv); let q = this.part === "sleeve" ? this.armFront(x, y, behind) : behind ? this.back(x, y) : this.front(x, y);
      if (!q) { const prev = row.length ? { p: add(row[j - 1], o[j - 1], -lift), n: o[j - 1] } : grid.length ? { p: add(grid[i - 1][j], outs[i - 1][j], -lift), n: outs[i - 1][j] } : { p: [x, y, 9], n: [0, 0, 1] }; q = this.part === "sleeve" ? prev : { p: [x, y, prev.p[2]], n: prev.n }; }
      const e = min(j, nu - j, i, nv - i) === 0 ? 0.35 : 1, m = 4 * (j / nu) * (1 - j / nu) * 4 * (i / nv) * (1 - i / nv); o.push(q.n); row.push(add(q.p, q.n, lift * e + bulge * m)); } grid.push(row); outs.push(o); }
    this.net(grid, mat, { out: outs, uv: (i, j) => { const [x, y] = at(j / nu, i / nv); return [x, y]; } });
    if (stitch) { const m = 0.06, rim = []; const go = (f, n) => { for (let i = 0; i < n; i++) rim.push(at(...f(i / n))); }; go((q) => [lerp(m, 1 - m, q), m], nu); go((q) => [1 - m, lerp(m, 1 - m, q)], nv); go((q) => [lerp(1 - m, m, q), 1 - m], nu); go((q) => [m, lerp(1 - m, m, q)], nv); rim.push(rim[0]); this.stitches(rim, stitch, { behind, lift: lift + 0.05 }); }
    return this;
  }
  /** A dashed line of stitches through [x, y] points. */
  stitches(points, color = "#d9a441", { behind = false, lift = 0.06, long = 0.42, gap = 0.26, r = 0.05 } = {}) {
    const path = this.line(points, { behind, step: 0.3 }); if (path.length < 2) return this;
    const L = lengthOf(path), n = floor(L / (long + gap)), fine = resample(path, max(4, n * 4 + 1));
    for (let i = 0; i + 2 < fine.length; i += 4) this.cord(fine.slice(i, i + 3), r, { color, rough: 0.7 }, { lift, sides: 4 });
    return this;
  }
  /** A round button (or a pearl, a stud, a bead with dome: 1). */
  button(q, r = 0.7, mat = { color: "#1b1a19", rough: 0.35 }, { dome = 0.35, holes = 0, rim = true, lift = 0.1 } = {}) {
    if (!q) return this;
    const n = q.n, a = unit(cross(abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), b = cross(n, a), prof = dome >= 0.9 ? Array.from({ length: 7 }, (_, i) => [sin((i / 6) * Math.PI * 0.62) * r, cos((i / 6) * Math.PI * 0.62) * r * dome]).map(([s, h]) => [s, h + r * 0.35]) : rim ? [[0, 0.55], [0.55, 0.5], [0.68, 0.85], [0.88, 1], [1, 0.7], [1, 0]].map(([s, h]) => [s * r, h * r * dome]) : [[0, 1], [0.5, 0.92], [0.85, 0.6], [1, 0.2], [1, 0]].map(([s, h]) => [s * r, h * r * dome]);
    const C = r > 0.35 ? 18 : 10, c = add(q.p, n, lift); this.net(prof.map(([s, h]) => Array.from({ length: C }, (_, j) => { const t = (j / C) * TAU; return add(add(add(c, a, cos(t) * s), b, sin(t) * s), n, h); })), mat, { wrap: true, out: n });
    for (let i = 0; i < holes; i++) { const t = (i / holes) * TAU + 0.785; this.button({ p: add(add(add(c, a, cos(t) * r * 0.22), b, sin(t) * r * 0.22), n, r * dome * 0.5), n }, r * 0.1, { color: "#0a0909", rough: 0.9 }, { dome: 0.4, rim: false, lift: 0 }); }
    return this;
  }
  /** A soft bow with tails: size = half its width in cm; up = which way is up. */
  bow(q, size = 3, mat = { color: "#e59aa4", rough: 0.4, sheen: 0.4 }, { tails = 1.2, up = [0, 1, 0], width = 0.55, lift = 0.3, spread = 0.4 } = {}) {
    if (!q) return this;
    const n = q.n, U = unit(add(up, n, -dot(up, n))), X = cross(U, n), c = add(q.p, n, lift), P = (x, y, z) => add(add(add(c, X, x * size), U, y * size), n, z * size);
    for (const s of [1, -1]) {
      const loop = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * TAU, o = 0.5 - 0.5 * cos(a), x = s * o, z = 0.05 + 0.22 * sin(a) * (0.35 + o), w = width * (0.22 + 0.78 * o ** 0.7); loop.push(Array.from({ length: 6 }, (_, j) => { const v = j / 5 - 0.5; return P(x, v * w * 2 * 0.62 + 0.1 * o, z + 0.05 * cos(v * 9) * o); })); }
      this.net(loop, mat, { uv: (i, j) => [i * 0.3, j * 0.3] });
      if (tails) { const tail = []; for (let i = 0; i <= 8; i++) { const v = i / 8; tail.push(Array.from({ length: 4 }, (_, j) => { const e = (j / 3 - 0.5) * width * (0.45 + 0.65 * v), cut = i === 8 ? -0.12 * (j === 0 || j === 3 ? 0 : -1) : 0; return P(s * (0.08 + spread * v) + e, -v * tails + cut, 0.08 + 0.07 * sin(v * 6 + s)); })); } this.net(tail, mat, { out: n, uv: (i, j) => [j * 0.4, i * 0.4] }); }
    }
    const knot = []; for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI; knot.push(Array.from({ length: 5 }, (_, j) => { const v = j / 4 - 0.5; return P(cos(a) * 0.17, v * width * 0.8, 0.06 + sin(a) * 0.24 * (1 - v * v * 1.2)); })); } this.net(knot, mat, { out: n });
    return this;
  }
  /** Criss-cross lacing down the front from y1 to y0, with eyelets and a bow at the bottom. */
  lacing(y1, y0, half = 2.2, rows = 7, mat = { color: "#f4ecd8", rough: 0.5 }, { cx = 0, bow = 2.6, eyelet = { color: "#d8c9a0", metal: 0.7, rough: 0.35 }, r = 0.18 } = {}) {
    const at = (i, s) => [cx + s * half, lerp(y1, y0, i / (rows - 1))];
    for (let i = 0; i < rows; i++) for (const s of [1, -1]) { this.button(this.front(...at(i, s)), 0.36, eyelet, { dome: 0.3 }); if (i < rows - 1) this.cord(this.line([at(i, s), at(i + 1, -s)], { step: 0.5 }), r, mat, { lift: 0.28 + (s > 0 ? 0.18 : 0) }); }
    this.cord(this.line([at(0, 1), at(0, -1)], { step: 0.5 }), r, mat, { lift: 0.35 });
    if (bow) this.bow(this.front(cx, y0 - 0.6), bow, mat, { tails: 1.7, width: 0.2, lift: 0.5, spread: 0.25 });
    return this;
  }
  /** A zip: dark tape, metal teeth and a puller at the top (ring: a round pull). */
  zip(points, { metal = "#c9ccd2", tape = "#141414", width = 0.5, ring = 0, pull = true, behind = false } = {}) {
    const path = this.line(points, { step: 0.4, behind }); if (path.length < 2) return this;
    for (const s of [1, -1]) this.band(path, s * width, { color: tape, rough: 0.9 }, { lift: 0.1 });
    const m = { color: metal, metal: 1, rough: 0.28 }, fine = resample(path, max(4, round(lengthOf(path) / 0.36)));
    fine.forEach((q, i) => { const T = unit(sub((fine[i + 1] || q).p, (fine[i - 1] || q).p)), s = cross(q.n, T); this.cord([{ p: add(q.p, s, -0.2), n: q.n }, { p: add(q.p, s, 0.2), n: q.n }], 0.09, m, { lift: 0.18, sides: 4 }); });
    if (pull) { const a = path[1], T = unit(sub(path[min(5, path.length - 1)].p, a.p)); this.cord([{ p: a.p, n: a.n }, { p: add(a.p, T, 0.8), n: a.n }], 0.28, m, { lift: 0.32 });
      if (ring) this.hoop({ p: add(add(a.p, T, 0.8 + ring), a.n, 0.45), n: a.n }, ring, 0.14, m); else this.cord([{ p: add(a.p, T, 0.7), n: a.n }, { p: add(a.p, T, 2.6), n: a.n }], 0.16, m, { lift: 0.5 }); }
    return this;
  }
  /** A ring (D-ring, zip pull): a thin torus lying flat on the cloth. */
  hoop(q, R = 1, r = 0.12, mat = { color: "#c9ccd2", metal: 1, rough: 0.25 }) {
    if (!q) return this; const a = unit(cross([0, 1, 0], q.n)), b = cross(q.n, a);
    return this.cord(Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * TAU; return { p: add(add(q.p, a, cos(t) * R), b, sin(t) * R), n: q.n }; }), r, mat, { lift: 0.1, closed: true, sides: 6 });
  }
  /** A square or round-cornered buckle. */
  buckle(q, w = 2, h = 2, mat = { color: "#b9bcc2", metal: 1, rough: 0.3 }) {
    if (!q) return this; const a = unit(cross([0, 1, 0], q.n)), b = cross(q.n, a), P = (x, y) => ({ p: add(add(q.p, a, x), b, y), n: q.n }), pts = [];
    [[w / 2, h / 2], [-w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]].forEach(([x, y], i, A) => { const [x2, y2] = A[(i + 1) % 4]; for (let j = 0; j < 5; j++) pts.push(P(lerp(x, x2, j / 5), lerp(y, y2, j / 5))); });
    this.cord(pts, 0.15, mat, { lift: 0.3, closed: true, sides: 6 }); return this.cord([P(-w / 2, 0), P(w * 0.45, 0)], 0.1, mat, { lift: 0.42 });
  }
  /** Fringe: loose strips hanging from a path. */
  fringe(path, { len = 12, gap = 0.55, width = 0.38, mat = "cloth", sway = 0.5, dir = [0, -1, 0], lift = 0.25 } = {}) {
    if (path.length < 2) return this;
    const L = lengthOf(path), n = round(L / gap), pts = resample(path, n);
    pts.forEach((q, i) => { const l = (typeof len === "function" ? len(i / (n - 1)) : len) * (0.88 + 0.24 * this.rand()), ph = this.rand() * TAU, T = unit(sub((pts[i + 1] || q).p, (pts[i - 1] || q).p)), lean = (this.rand() - 0.5) * 0.25, rows = [];
      for (let k = 0; k <= 6; k++) { const v = k / 6, d = unit(add(add(dir, q.n, 0.18 * (1 - v) + 0.05), T, lean)), c = add(add(q.p, q.n, lift + sway * 0.5 * v * (1 + sin(ph + v * 3))), d, l * v); rows.push([add(c, T, -width / 2), add(c, T, width / 2)]); }
      this.net(rows, mat, { out: q.n, uv: (a, b) => [i * gap + b * width, -a] }); });
    return this;
  }
  /** A raised flower: petals round a centre. */
  bloom(q, r = 2, petals = 5, mat = { color: "#f6efe0", rough: 0.6 }, { heart = { color: "#e8c26a", rough: 0.5 }, cup = 0.35, turn = 0, wide = 0.5, lift = 0.15 } = {}) {
    if (!q) return this; const n = q.n, a = unit(cross([0, 1, 0], n)), b = cross(n, a), c = add(q.p, n, lift);
    for (let k = 0; k < petals; k++) { const t = turn + (k / petals) * TAU, d = add(a.map((v) => v * cos(t)), b, sin(t)), s = cross(n, d), rows = [];
      for (let i = 0; i <= 5; i++) { const v = i / 5, w = wide * r * sin(Math.PI * (0.12 + 0.83 * v)) ** 0.8; rows.push(Array.from({ length: 5 }, (_, j) => { const u = j / 2 - 1; return add(add(add(c, d, v * r), s, u * w), n, cup * r * v * v + 0.1 * r * u * u + k * 0.01); })); }
      this.net(rows, mat, { out: n }); }
    if (heart) this.button({ p: c, n }, r * 0.24, heart, { dome: 0.9, rim: false, lift: 0.05 });
    return this;
  }

  // ---- hand over to the stage
  /** The shapes as buffers, one per material. */
  pieces() { return [...this.parts.values()].filter((b) => b.idx.length); }
}

// (a button, a bow, a ring, a buckle or a flower is one hard thing at one place: on another figure it moves there and is not stretched, see decor.js `placed`)
for (const name of ["button", "bow", "hoop", "buckle", "bloom"]) {
  const make = Kit.prototype[name];
  Kit.prototype[name] = function (q, ...rest) { if (!q || this.hold) return make.call(this, q, ...rest); this.hold = q.p; try { return make.call(this, q, ...rest); } finally { this.hold = null; } };
}

// ---- drawn cloth ------------------------------------------------------------------
/** A repeating print: size in cm; draw(g, w, h, base) in cm on the cloth's colour. */
export function printCanvas(print, base) {
  const [w, h] = print.size, px = min(print.px || 24, 1024 / max(w, h)), c = sheet(w * px, h * px), g = c.getContext("2d");
  g.scale(c.width / w, c.height / h); g.fillStyle = base; g.fillRect(0, 0, w, h); print.draw(g, w, h, base); return c;
}
/**
 * Placed artwork, drawn in cm. "flat": two views side by side, the front and the back, in the garment's
 * own coordinates (y up on a body piece; on a sleeve x = across, y = down the arm). "round": one motif of
 * a border, repeated `repeats` times round the piece: x from 0 to 1 across the motif, y as above.
 */
export function artCanvas(art, kit) {
  const arm = kit.part === "sleeve", W = art.half || (arm ? 16 : 34), y0 = art.y0 ?? (arm ? kit.t0 : kit.bottom), y1 = art.y1 ?? (arm ? kit.t1 : kit.top), H = y1 - y0;
  const roundabout = art.mode === "round", wide = roundabout ? art.width || 12 : W * 4, most = globalThis.matchMedia && globalThis.matchMedia("(pointer: coarse)").matches ? 2048 : 3584, px = min(art.px || 44, most / wide, most / H), c = sheet(wide * px, H * px), g = c.getContext("2d");
  const views = roundabout ? [[0, wide]] : [[W, 1], [W * 3, 1]];
  views.forEach(([cx], i) => { g.save(); if (roundabout) g.setTransform((c.width / wide), 0, 0, arm ? c.height / H : -c.height / H, 0, arm ? -y0 * (c.height / H) : y1 * (c.height / H));
    else { g.beginPath(); g.rect(i * c.width / 2, 0, c.width / 2, c.height); g.clip(); g.setTransform(c.width / wide, 0, 0, arm ? c.height / H : -c.height / H, cx * (c.width / wide), arm ? -y0 * (c.height / H) : y1 * (c.height / H)); }
    g.lineCap = g.lineJoin = "round"; (i ? art.back || (art.both ? art.front : () => {}) : art.front || art.draw)(g, kit); g.restore(); });
  return { canvas: c, half: W, y0, y1, round: roundabout ? art.repeats || 8 : 0, arm };
}

/** Lace as a cut-out mask: white thread on black. */
export function laceCanvas(_, opts = {}) {
  const depth = opts.deep || 6, W = 1024, H = round(clamp((W * depth) / 12, 256, 1024)), c = sheet(W, H); drawLace(c.getContext("2d"), W, H, opts); return c;
}

// ---- drawing helpers for prints and artwork (all in cm) ------------------------------
export const draw = {
  /** A petal flower: fill, centre and optional outline. */
  flower(g, x, y, r, n, fill, heart, { turn = 0, wide = 0.5, line = null, long = 0.62 } = {}) {
    for (let i = 0; i < n; i++) { const a = turn + (i / n) * TAU; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(r * long, 0, r * (1 - long) * 1.25, r * wide * 0.62, 0, 0, TAU); g.fillStyle = Array.isArray(fill) ? fill[i % fill.length] : fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = r * 0.05; g.stroke(); } g.restore(); }
    if (heart) { g.beginPath(); g.arc(x, y, r * 0.26, 0, TAU); g.fillStyle = heart; g.fill(); }
  },
  leaf(g, x, y, len, angle, fill, vein) { g.save(); g.translate(x, y); g.rotate(angle); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.45, len * 0.34, len, 0); g.quadraticCurveTo(len * 0.45, -len * 0.34, 0, 0); g.fillStyle = fill; g.fill(); if (vein) { g.strokeStyle = vein; g.lineWidth = len * 0.045; g.beginPath(); g.moveTo(len * 0.08, 0); g.lineTo(len * 0.86, 0); g.stroke(); } g.restore(); },
  /** A line through points; tension makes it a curve. */
  path(g, pts, color, width = 0.2, { close = false, fill = null, curve = true } = {}) {
    g.beginPath(); g.moveTo(...pts[0]); if (!curve) pts.slice(1).forEach((p) => g.lineTo(...p)); else for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], z = pts[i - 2] || a, q = pts[i + 1] || b; g.bezierCurveTo(a[0] + (b[0] - z[0]) / 6, a[1] + (b[1] - z[1]) / 6, b[0] - (q[0] - a[0]) / 6, b[1] - (q[1] - a[1]) / 6, b[0], b[1]); }
    if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (color && width) { g.strokeStyle = color; g.lineWidth = width; g.stroke(); }
  },
  /** Stitch texture over what is already drawn: fine lines, so a filled shape reads as embroidery. */
  threads(g, x, y, w, h, angle = 0.7, dark = "rgba(0,0,0,.13)", gap = 0.16) { g.save(); g.globalCompositeOperation = "source-atop"; g.translate(x + w / 2, y + h / 2); g.rotate(angle); g.strokeStyle = dark; g.lineWidth = gap * 0.42; const R = hypot(w, h) / 2; g.beginPath(); for (let i = -R; i < R; i += gap) { g.moveTo(-R, i); g.lineTo(R, i); } g.stroke(); g.restore(); },
  /** A line of the cut: two panels sewn together, a fine shadow with a lit edge beside it. */
  seam(g, pts, { dark = "rgba(20,14,10,.34)", light = "rgba(255,255,255,.2)", width = 0.13, top = null } = {}) { draw.path(g, pts.map(([x, y]) => [x + 0.13, y]), light, width); draw.path(g, pts, dark, width); if (top) for (const d of [-0.42, 0.42]) draw.dashes(g, pts.map(([x, y]) => [x + d, y]), top, 0.1, 0.3, 0.16); },
  /**
   * Satin stitch: fills an outline with single threads. pts = the outline; from = [x, y] the threads fan out from,
   * or angle = the way they lie; colours = [main, deep, light]; gap = cm from thread to thread.
   */
  sewn(g, pts, colours, { from = null, angle = 0, gap = 0.085, seed = 3, core = 0.35, rim = 0.3 } = {}) {
    const [main, deep = darker(main, 0.35), light = lighter(main, 0.25)] = [].concat(colours), r = dice(seed + round(pts[0][0] * 31 + pts[0][1] * 17)), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), x0 = min(...xs), x1 = max(...xs), y0 = min(...ys), y1 = max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, R = hypot(x1 - x0, y1 - y0) / 2 + 0.1;
    g.save(); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = tone(main, deep, 0.45); g.fill(); g.clip(); g.lineCap = "round"; g.lineWidth = gap * 1.05;
    const line = (ax, ay, bx, by, c) => { g.strokeStyle = c; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }, vary = () => { const k = r(); return k < 0.22 ? tone(main, deep, 0.35 * r()) : k > 0.72 ? tone(main, light, 0.75 * r()) : main; };
    if (from) {
      const as = pts.map((p) => atan2(p[1] - from[1], p[0] - from[0])), mid = atan2(cy - from[1], cx - from[0]), off = as.map((a) => { let d = a - mid; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; return d; }), lo = min(...off), hi = max(...off), far = max(...pts.map((p) => hypot(p[0] - from[0], p[1] - from[1])));
      for (let a = lo; a <= hi; a += gap / far) { const t = mid + a, c = cos(t), q = sin(t), l0 = far * core * (0.5 + 0.9 * r()), col = vary(); line(from[0] + c * far * 0.04, from[1] + q * far * 0.04, from[0] + c * far, from[1] + q * far, col); line(from[0], from[1], from[0] + c * l0, from[1] + q * l0, tone(deep, main, 0.35 * r())); if (r() < 0.3) line(from[0] + c * far * (0.55 + 0.2 * r()), from[1] + q * far * (0.55 + 0.2 * r()), from[0] + c * far, from[1] + q * far, tone(main, light, 0.7)); }
    } else { const c = cos(angle), q = sin(angle); for (let k = -R; k <= R; k += gap) line(cx - q * k - c * R, cy + c * k - q * R, cx - q * k + c * R, cy + c * k + q * R, vary()); }
    g.restore(); if (rim) { g.save(); g.globalAlpha = rim; g.strokeStyle = deep; g.lineWidth = gap * 0.9; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.stroke(); g.restore(); }
  },
  /** The outline of one ruffled petal: from the heart at (x, y), r long, facing `a`, `wide` radians across. */
  petal(x, y, r, a, wide = 1.3, { ruffle = 0.06, point = 0, seed = 1 } = {}) { const n = 22, out = [[x, y]]; for (let i = 0; i <= n; i++) { const t = (i / n) * 2 - 1, q = r * (1 - 0.3 * abs(t) ** 3.4 + point * (1 - abs(t)) ** 2 + ruffle * sin(t * 5 + seed * 2.3) + ruffle * 0.35 * sin(t * 10 + seed)); out.push([x + cos(a + (t * wide) / 2) * q, y + sin(a + (t * wide) / 2) * q]); } return out; },
  /** A stitched leaf from (x, y): two halves whose threads slant to the vein. */
  sewnLeaf(g, x, y, len, a, colours = ["#5f7a35", "#33461c", "#93a95c"], { wide = 0.34, bend = 0.12, gap = 0.08 } = {}) {
    const [m, d, l] = colours, P = (u, v) => { const w = v + bend * sin(u * Math.PI); return [x + (cos(a) * u - sin(a) * w) * len, y + (sin(a) * u + cos(a) * w) * len]; }, side = (k) => Array.from({ length: 13 }, (_, i) => { const u = i / 12; return P(u, k * wide * sin(Math.PI * u ** 0.8) ** 0.9); });
    const vein = Array.from({ length: 13 }, (_, i) => P(i / 12, 0)); for (const k of [1, -1]) draw.sewn(g, [...vein, ...side(k).reverse()], k > 0 ? [m, d, l] : [tone(m, d, 0.4), d, m], { angle: a + k * 0.75, gap, rim: 0.2 });
    draw.path(g, vein, tone(m, l, 0.7), gap * 1.1);
  },
  /** A stitched poppy (or, with other colours and counts, an anemone, a cosmos, a wild rose). */
  poppy(g, x, y, r, { turn = 0, colours = ["#bd2325", "#6d0c14", "#e2523f"], petals = 5, wide = 1.75, heart = ["#1c1a1f", "#0b0a0c", "#4a4650"], stamens = "#1a171b", dot = "#c9b25a", ruffle = 0.055, core = 0.4 } = {}) {
    for (let i = 0; i < petals; i++) { const k = (i * 2) % petals, a = turn + (k / petals) * TAU; draw.sewn(g, draw.petal(x, y, r * (i < petals / 2 ? 1 : 0.93), a, wide, { ruffle, seed: k + r }), colours, { from: [x, y], core, seed: i + 5, rim: 0.55, gap: clamp(r * 0.032, 0.06, 0.1) }); }
    if (stamens) for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU + 0.2, q = r * (0.36 + 0.07 * sin(i * 2.4)); draw.path(g, [[x + cos(a) * r * 0.14, y + sin(a) * r * 0.14], [x + cos(a) * q, y + sin(a) * q]], stamens, r * 0.025); g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q, r * 0.036, 0, TAU); g.fillStyle = stamens; g.fill(); }
    draw.sewn(g, Array.from({ length: 16 }, (_, i) => [x + cos((i / 16) * TAU) * r * 0.2, y + sin((i / 16) * TAU) * r * 0.2]), heart, { from: [x + r * 0.01, y], gap: 0.05, core: 0.2 }); if (dot) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, q = i ? r * 0.1 : 0; g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q, r * 0.024, 0, TAU); g.fillStyle = dot; g.fill(); }
  },
  /** A closed bud on its cup. */
  bud(g, x, y, r, a, colours = ["#bd2325", "#6d0c14", "#e2523f"], green = ["#5f7a35", "#33461c", "#93a95c"]) { for (const d of [-0.3, 0.3, 0]) draw.sewn(g, draw.petal(x, y, r * (d ? 0.95 : 1.05), a + d, 0.85, { ruffle: 0.02, point: 0.06 }), d ? [tone(colours[0], colours[1], 0.35), colours[1], colours[0]] : colours, { from: [x, y], core: 0.3, gap: 0.07, rim: 0.4 }); for (const d of [-0.6, 0.6, 0]) draw.sewnLeaf(g, x - cos(a) * r * 0.15, y - sin(a) * r * 0.15, r * 0.7, a + d, green, { wide: 0.3, gap: 0.07 }); },
  /** A stitched stem: two twisted threads. */
  stem(g, pts, colour = "#5f7a35", width = 0.24) { draw.path(g, pts, darker(colour, 0.35), width * 1.25); draw.path(g, pts, colour, width * 0.8); g.save(); g.setLineDash([0.16, 0.14]); draw.path(g, pts, lighter(colour, 0.35), width * 0.35); g.restore(); },
  dashes(g, pts, color, width = 0.12, on = 0.45, off = 0.28) { g.save(); g.setLineDash([on, off]); g.lineCap = "butt"; draw.path(g, pts, color, width, { curve: pts.length > 2 }); g.restore(); },
};
