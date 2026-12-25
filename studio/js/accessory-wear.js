// The six accessories that are worn, put on the figure as it stands: its own mesh and the clothes on it are measured (how far
// out they come, all round and all the way down) and each accessory is laid on that, so it follows every size and never sinks in.
// Pure: numbers in, arrays out (preview3d.js setAccessories draws them).
import { shape, over, end, bowKnot, backCasing, inTwist, rightSide } from "./accessories.js";
import * as K from "./accessory-kit.js";

const { PI, TAU, abs, cos, sin, max, min, round, sqrt, hypot, floor, clamp, mix, ease, add, sub, unit, cross, dot, waves, formula, leaf, tube, sewn, skin, moved, shade } = K, { atan2, ceil } = Math;

// ---- measuring --------------------------------------------------------------------------------------------
/** Every point of some meshes, no two further apart than `gap` cm on the cloth or the skin. mesh: { pos, idx, from, to }. */
function each(meshes, gap, near, fn) {
  for (const { pos: P, idx: I } of meshes) for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2]; if (!near(P[a], P[a + 1], P[a + 2]) && !near(P[b], P[b + 1], P[b + 2]) && !near(P[c], P[c + 1], P[c + 2])) continue;
    const l = max(abs(P[a] - P[b]) + abs(P[a + 1] - P[b + 1]) + abs(P[a + 2] - P[b + 2]), abs(P[a] - P[c]) + abs(P[a + 1] - P[c + 1]) + abs(P[a + 2] - P[c + 2]), abs(P[c] - P[b]) + abs(P[c + 1] - P[b + 1]) + abs(P[c + 2] - P[b + 2])), n = clamp(ceil(l / gap), 1, 40);
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; fn(w * P[a] + u * P[b] + v * P[c], w * P[a + 1] + u * P[b + 1] + v * P[c + 1], w * P[a + 2] + u * P[b + 2] + v * P[c + 2]); }
  }
}
/** A grid of the farthest anything comes out at (s, y): filled in where nothing is, then rounded off outwards. ring: s goes round. */
function heights(C, R, ring) {
  const H = new Float64Array(C * R).fill(-Infinity), at = (i, j) => H[clamp(j, 0, R - 1) * C + (ring ? ((i % C) + C) % C : clamp(i, 0, C - 1))];
  return { H, put(i, j, h) { if (j < 0 || j >= R || (!ring && (i < 0 || i >= C))) return; const k = j * C + (ring ? ((i % C) + C) % C : i); if (h > H[k]) H[k] = h; }, at,
    done(soft = 2) {
      for (let r = 0; r < max(C, R) && H.includes(-Infinity); r++) { const o = H.slice(); for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) if (o[j * C + i] === -Infinity) { let s = 0, n = 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const J = clamp(j + b, 0, R - 1), I = ring ? (i + a + C) % C : clamp(i + a, 0, C - 1), h = o[J * C + I]; if (h > -Infinity) { s += h; n++; } } if (n) H[j * C + i] = s / n; } }
      const wide = H.slice(); for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) wide[j * C + i] = max(wide[j * C + i], at(i + a, j + b)); H.set(wide);
      for (let k = 0; k < soft; k++) { const o = H.slice(), q = (i, j) => o[clamp(j, 0, R - 1) * C + (ring ? ((i % C) + C) % C : clamp(i, 0, C - 1))]; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) H[j * C + i] = (4 * q(i, j) + q(i + 1, j) + q(i - 1, j) + q(i, j + 1) + q(i, j - 1)) / 8; }
    } };
}
const between = (G, x, y) => { const i = floor(x), j = floor(y), a = x - i, b = y - j; return mix(mix(G.at(i, j), G.at(i + 1, j), a), mix(G.at(i, j + 1), G.at(i + 1, j + 1), a), b); };
/** How far from an axis things come: o a point on it, frame [x, y, z] (y along it, z the front). at(a, y): a from the front towards x. */
function round_(meshes, o, [X, Y, Z], y0, y1, far = 60, step = 0.5, soft = 2) {
  const C = 120, R = ceil((y1 - y0) / step) + 1, G = heights(C, R, true), loc = (x, y, z) => { const d = [x - o[0], y - o[1], z - o[2]]; return [dot(d, X), dot(d, Y), dot(d, Z)]; };
  each(meshes, 0.55, (x, y, z) => { const [a, b, c] = loc(x, y, z); return b > y0 - 2 && b < y1 + 2 && hypot(a, c) < far; }, (x, y, z) => { const [a, b, c] = loc(x, y, z), r = hypot(a, c); if (r < far) G.put(round((atan2(a, c) / TAU) * C), round((b - y0) / step), r); });
  G.done(soft); return { at: (a, y) => between(G, (a / TAU) * C, clamp((y - y0) / step, 0, R - 1.001)) };
}
/** How far things come forward of a plane through o, seen from the direction Z: at(x, y). hang: cloth held at the top falls straight down in front of all of it. */
function wall(meshes, o, [X, Y, Z], half, y0, y1, { hang = null, from = -Infinity } = {}) {
  const step = 0.5, C = ceil((2 * half) / step) + 1, R = ceil((y1 - y0) / step) + 1, G = heights(C, R, false), loc = (x, y, z) => { const d = [x - o[0], y - o[1], z - o[2]]; return [dot(d, X), dot(d, Y), dot(d, Z)]; };
  each(meshes, 0.55, (x, y, z) => { const [a, b, c] = loc(x, y, z); return b > y0 - 2 && b < y1 + 2 && abs(a) < half + 2 && c > from; }, (x, y, z) => { const [a, b, c] = loc(x, y, z); if (c > from) G.put(round((a + half) / step), round((b - y0) / step), c); });
  G.done(1); if (hang !== null) for (let i = 0; i < C; i++) for (let j = R - 2; j >= 0; j--) { const y = y0 + j * step; if (y <= hang) G.H[j * C + i] = max(G.H[j * C + i], G.H[(j + 1) * C + i] - 0.02 * step); }
  if (hang !== null) G.done(3); return { at: (x, y) => between(G, clamp((x + half) / step, 0, C - 1.001), clamp((y - y0) / step, 0, R - 1.001)) };
}

// ---- laying on --------------------------------------------------------------------------------------------
/** A copy of some parts, each point and normal through fn(p, n) -> [p, n]. */
const laidOn = (parts, fn) => parts.map((p) => { const pos = new Array(p.pos.length), nrm = new Array(p.nrm.length); for (let i = 0; i < pos.length; i += 3) { const [a, n] = fn([p.pos[i], p.pos[i + 1], p.pos[i + 2]], [p.nrm[i], p.nrm[i + 1], p.nrm[i + 2]]), m = unit(n); for (let d = 0; d < 3; d++) { pos[i + d] = a[d]; nrm[i + d] = m[d]; } } return { ...p, pos, nrm }; });
const out = (o, [X, Y, Z], p) => [0, 1, 2].map((d) => o[d] + X[d] * p[0] + Y[d] * p[1] + Z[d] * p[2]), way = ([X, Y, Z], n) => [0, 1, 2].map((d) => X[d] * n[0] + Y[d] * n[1] + Z[d] * n[2]);
/** Onto a wall: what is z cm in front of the table is z cm in front of the figure. */
const against = (parts, W, o, frame, [x0, y0]) => laidOn(parts, ([x, y, z], n) => { const a = x + x0, b = y + y0, e = 0.4, f = W.at(a, b), fx = (W.at(a + e, b) - W.at(a - e, b)) / (2 * e), fy = (W.at(a, b + e) - W.at(a, b - e)) / (2 * e); return [out(o, frame, [a, b, z + f]), way(frame, [n[0] - fx * n[2], n[1] - fy * n[2], n[2]])]; });
const UP = [0, 1, 0], turned = (a) => [[cos(a), 0, -sin(a)], UP, [sin(a), 0, cos(a)]];
const once = new Map(), made = (key, make) => { if (!once.has(key)) once.set(key, make()); return once.get(key); };

/** The tie belt: round the waist over whatever is worn, knotted at the side of the front, its two ends hanging. */
function sash({ profile, trunk, clothes }) {
  const y0 = profile.waistY, o = [0, 0, 0], all = [...trunk, ...clothes], M = round_(all, o, turned(0), y0 - 4, y0 + 4, 70, 0.5, 1), ak = 0.42, N = 180, rows = 9;
  // pulled tight it bridges every hollow: the outline all round, at each height; the whole belt stays near the widest of them
  const hull = (y) => { const p = Array.from({ length: N }, (_, i) => { const a = (i / N) * TAU, r = M.at(a, y); return [r * sin(a), r * cos(a)]; }), r = new Float64Array(N); for (let i = 0; i < N; i++) { const a = (i / N) * TAU, d = [sin(a), cos(a)]; let best = hypot(...p[i]); for (let j = 1; j < N / 3; j++) for (let k = 1; k < N / 3; k += 2) { const q = p[(i + j) % N], s = p[(i - k + N) % N], x = [s[0] - q[0], s[1] - q[1]], den = d[0] * x[1] - d[1] * x[0]; if (abs(den) < 1e-9) continue; const h = (q[0] * x[1] - q[1] * x[0]) / den; if (h > best) best = h; } r[i] = best; } return r; };
  const at = Array.from({ length: rows }, (_, j) => hull(y0 + 2 - j / 2)), most = Float64Array.from({ length: N }, (_, i) => max(...at.map((r) => r[i]))), R = (a, u) => { const i = (((a / TAU) * N) % N + N) % N, k = floor(i), t = i - k, j = clamp(u * 2, 0, rows - 1.001), q = floor(j), g = (r) => mix(r[k], r[(k + 1) % N], t); return mix(g(most), mix(g(at[q]), g(at[q + 1]), j - q), 0.2); };
  const s = [0]; for (let i = 1; i <= N; i++) { const a = ak + (i / N) * TAU, b = ak + ((i - 1) / N) * TAU, r = R(a, 2), q = R(b, 2); s.push(s[i - 1] + hypot(r * sin(a) - q * sin(b), r * cos(a) - q * cos(b))); } const girth = s[N], wob = waves(4, 7), long = clamp((145 - girth - 13) / 2, 7, 39);
  const angle = (v) => { let lo = 0, hi = N; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m] <= v) lo = m; else hi = m; } return ak + ((lo + (v - s[lo]) / (s[hi] - s[lo] || 1)) / N) * TAU; };
  // round the waist, drawn together where it goes into the knot
  const S = formula(4, girth, (u, v) => { const e = min(v, girth - v), k = mix(0.55, 1, ease(e / 7)), t = u - 2, a = angle(clamp(v, 0, girth)), r = R(a, 2 + t * k) + 0.24 + (1 - ease(e / 9)) * 0.16 * (1 + cos(t * 2.6 + wob(u, v))) + 0.05 * (1 + wob(3 * u, v * 0.6)); return [r * sin(a), y0 - t * k, r * cos(a)]; });
  const belt = tube(S, { T: 0.26, flat: 5, step: 0.6, across: 14, name: "belt", shut: false }), stitch = [0.4, 3.6].map((u) => sewn(S, [[u, 0.4], [u, girth - 0.4]], { off: 0.12, fine: 0.8 }));
  const f = turned(ak), r = R(ak, 2), W = wall([...all, { pos: belt.pos, idx: belt.idx }], o, f, 11, y0 - long - 6, y0 + 3, { hang: y0 - 1, from: 0 }), ends = [["sash-front", long, 0.35], ["sash-back", long - 2.6, -0.4]].flatMap(([k, l, x]) => { const E = shape(k); return against(made(`${k}|${round(l)}`, () => [tube(E, { v0: 0, v1: round(l), T: 0.26, flat: 5, step: 0.5, across: 16, ends: [0, 1.5], name: k, shift: [6, 0] }), ...[0.4, 3.6].map((u) => sewn(E, [[u, 0.5], [u, round(l) - 2]], { off: 0.12, fine: 0.8 }))]), W, o, f, [x, y0 - 0.2]); });
  const knot = laidOn(made("sash|knot", () => [over([0, 0, 0], 3, 1.45, 1.25, { W: 4, tilt: 1, folds: 1.5, deep: 0.13, arch: 0.3, seed: 6, T: 0.26, step: 0.15, shift: [6, 50] })]), (p, n) => [out([f[2][0] * (r + 0.45), y0, f[2][2] * (r + 0.45)], f, p), way(f, n)]);
  return [belt, ...stitch, ...ends, ...knot];
}

/** Where the neck is: its narrowest height, where the shoulders begin, and the middle of it. */
function neckOf({ torso, head }) {
  const rows = new Map(); for (const { pos: P, idx: I } of [torso, head]) for (const k of new Set(I)) { const y = round(P[3 * k + 1]), r = rows.get(y) || [0, Infinity, -Infinity], x = abs(P[3 * k]), z = P[3 * k + 2]; r[0] = max(r[0], x); if (x < 2.5) { r[1] = min(r[1], z); r[2] = max(r[2], z); } rows.set(y, r); }
  const top = max(...rows.keys()), ys = [...rows.keys()].filter((y) => y > top - 36 && y < top - 14).sort((a, b) => a - b), thin = ys.reduce((a, b) => (rows.get(b)[0] < rows.get(a)[0] ? b : a)), w = rows.get(thin)[0]; let base = thin; while (rows.get(base - 1) && rows.get(base - 1)[0] < w * 1.42) base--;
  return { thin, base, w, z: (rows.get(thin)[1] + rows.get(thin)[2]) / 2, top };
}
/** The scarf: once round the neck, knotted loosely in front, both ends falling over the chest. */
function scarf(fig) {
  const { torso, clothes, neck } = fig, o = [0, 0, neck.z], F = turned(0), all = [torso, fig.head, ...clothes], yk = neck.base - 4.2, M = round_(all, o, F, yk - 6, neck.thin + 7, 24, 0.5, 3), wob = waves(23, 9);
  // round the back it lies spread out, half on the neck and half on the shoulders, in shallow folds; to the front it comes down in a V
  // and draws together for the knot (deep folds all the way round stand off the neck like plates)
  const yOf = (a) => { const q = abs(atan2(sin(a), cos(a))); return mix(yk, neck.base + 1, ease((q - 0.05) / 1.9)) + 1.1 * ease((q - 1.9) / 1.2); }, a0 = 0.1, n = 90, path = Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, TAU - a0, i / n), y = yOf(a), r = min(M.at(a, y), 12); return { a, y, r }; });
  const at3 = (p) => [p.r * sin(p.a), p.y, p.r * cos(p.a)], s = [0]; for (let i = 1; i <= n; i++) s.push(s[i - 1] + hypot(...sub(at3(path[i]), at3(path[i - 1])))); const len = s[n];
  const row = K.perRow((v) => { const q = clamp(v / len), a = mix(a0, TAU - a0, q), open = ease(sin(PI * q) / 0.9), wide = mix(2.4, 7.6, open) * (1 + 0.07 * wob(2, v)), most = mix(0.85, 0.42, open); // (its two edges lie down)
    return { a, wide, most, fold: K.gathered(10, wide, (t) => { const flat = open * ease((abs(2 * t) - 0.55) / 0.4); return mix(cos(t * TAU * 2.1 + 1.1 * wob(3 * t, 0.5 * v)) + 0.3 * wob(8 * t, v * 0.5), -1, flat); }, most) }; });
  const S = formula(10, len, (u, v) => {
    const { a, wide, most, fold } = row(v), [t, deep] = fold(u); let y = yOf(a), l = -t * wide; const go = Math.sign(l); l = abs(l); // (up or down the figure from the middle of the band, along its surface)
    while (l > 0) { const h = min(l, 0.4), g = clamp((M.at(a, y + 0.3) - M.at(a, y - 0.3)) / 0.6, -2.5, 2.5); y += (go * h) / sqrt(1 + g * g); l -= h; }
    const g = clamp((M.at(a, y + 0.4) - M.at(a, y - 0.4)) / 0.8, -2.5, 2.5), c = sqrt(1 + g * g), lift = 0.38 + most + deep + 0.3 * (1 - (2 * t) ** 2), r = M.at(a, y) + lift / c; return [o[0] + r * sin(a), y - (g / c) * lift, o[2] + r * cos(a)];
  });
  const loop = tube(S, { T: 0.3, flat: 5, step: 0.4, across: 32, name: "loop", shift: [0, 26], shut: false }), W = wall([torso, ...clothes], o, F, 9, yk - 34, yk + 4, { hang: yk, from: 0 });
  const tails = [["scarf-front", 0.35], ["scarf-back", -0.35]].flatMap(([k, x]) => against(made(k, () => [end(k, k === "scarf-back" ? { shift: [22, 60] } : {})]), W, o, F, [x, yk - 0.2]));
  const slope = clamp((W.at(0, yk + 1.5) - W.at(0, yk - 1.5)) / 3, -0.9, 0.9), Zk = unit([0, -slope, 1]), Kf = [[1, 0, 0], unit(cross(Zk, [1, 0, 0])), Zk], knot = laidOn(made("scarf|knot", () => [over([0, 0, 0], 3.7, 1.9, 1.75, { tilt: 0.62, seed: 5, shift: [2, 44] })]), (p, m) => [out([o[0], yk + 0.1, o[2] + W.at(0, yk) + 0.95], Kf, p), way(Kf, m)]);
  return [loop, ...tails, ...knot];
}

/** The head: its middle, and how far out it is in every direction from there. */
function headOf(head) {
  let y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity; const P = head.pos, used = new Set(head.idx); for (const k of used) { y0 = min(y0, P[3 * k + 1]); y1 = max(y1, P[3 * k + 1]); } for (const k of used) if (P[3 * k + 1] > y1 - 12) { z0 = min(z0, P[3 * k + 2]); z1 = max(z1, P[3 * k + 2]); }
  return { c: [0, y1 - 9.2, (z0 + z1) / 2], top: y1 };
}
/** The headband: its knot over the forehead, down behind the ears to the nape. */
function headband({ head, skull }) {
  const lean = 0.36, F = [[1, 0, 0], [0, cos(lean), -sin(lean)], [0, sin(lean), cos(lean)]], o = add(skull.c, F[1], 0.9), M = round_([head], o, F, -6.5, 7.5, 30, 0.5, 2), ax = 7.4, bz = 9.9;
  const base = made("headband", () => ["a", "b"].map((k, i) => tube(shape(`headband-${k}`), { T: 0.42, flat: 4.5, puff: inTwist, step: 0.35, across: 22, name: `band ${k}`, shift: [i * 14, 0] })).concat([backCasing()]));
  // (it was settled on an upright oval 55 cm round: how far each point stood off that oval is how far it stands off this head)
  return laidOn(base, ([x, y, z], n) => { const a = atan2(x, z), oval = 1 / hypot(sin(a) / ax, cos(a) / bz), off = max(0.06, hypot(x, z) - oval), e = 0.4, r = M.at(a, y), g = clamp((M.at(a, y + e) - M.at(a, y - e)) / (2 * e), -1.6, 1.6), c = sqrt(1 + g * g), R = r + off / c, s = [sin(a), 0, cos(a)], nr = dot(n, s), nt = [n[0] - nr * s[0], n[1], n[2] - nr * s[2]]; return [out(o, F, [R * s[0], y - (g * off) / c, R * s[2]]), way(F, [nt[0] + nr * s[0] / c, nt[1] - (nr * g) / c, nt[2] + (nr * s[2]) / c])]; });
}
/** The bow, clipped high on the side of the head (behind the headband when that is worn too). */
function bow({ head, skull, worn }) {
  const both = worn.includes("headband"), az = both ? 2.4 : 0.8, el = both ? 0.7 : 0.62, d = [sin(az) * cos(el), sin(el), cos(az) * cos(el)], x0 = unit(cross(UP, d)), y00 = cross(d, x0), roll = both ? 0 : 0.5, X = add(x0.map((q) => q * cos(roll)), y00, sin(roll)), Y = cross(d, X), c = skull.c, F = [X, Y, d];
  const W = wall([head], c, F, 9, -7, 7, { from: 0 }), base = made("bow", () => [tube(shape("bow"), { T: 0.3, flat: 4.5, step: 0.25, across: 30, loop: true, shut: false, name: "bow" }), bowKnot()]);
  // its loops bend with the head
  const low = base.reduce((m, p) => { for (let i = 2; i < p.pos.length; i += 3) m = min(m, p.pos[i]); return m; }, 0);
  return laidOn(base, ([x, y, z], n) => { const f = W.at(x, y), h = f + (z - low) * 0.86 + 0.05, e = 0.4, gx = (W.at(x + e, y) - W.at(x - e, y)) / (2 * e), gy = (W.at(x, y + e) - W.at(x, y - e)) / (2 * e); return [out(c, F, [x, y, h]), way(F, [n[0] - gx * n[2], n[1] - gy * n[2], n[2]])]; });
}

/** The scrunchie, on the wearer's left wrist, over a sleeve that comes that far. */
function scrunchie({ profile, arm, sleeves }) {
  const L = profile.armPath.L1 + profile.armPath.L2, at = profile.armAt(L - 3.4, "left"), T = unit(at.T), c = at.c, x = unit(cross(T, [0, 0, 1])), F = [x, T, cross(x, T)], M = round_([...arm, ...sleeves], c, F, -3, 3, 8, 0.5, 2), S = shape("scrunchie"), N = 60;
  const hole = new Float64Array(N).fill(Infinity); for (let i = 0; i < S.P.length; i += 3) { const k = ((round((atan2(S.P[i], S.P[i + 2]) / TAU) * N) % N) + N) % N; hole[k] = min(hole[k], hypot(S.P[i], S.P[i + 2])); } let even = hole; for (let k = 0; k < 3; k++) even = even.map((r, i) => (even[(i + 1) % N] + even[(i + N - 1) % N] + 2 * r) / 4);
  const inner = (a) => { const i = (((a / TAU) * N) % N + N) % N, k = floor(i); return mix(even[k], even[(k + 1) % N], i - k); };
  return laidOn(made("scrunchie", () => [skin(rightSide(S), { step: 0.24, name: "tube" })]), ([px, py, pz], n) => { const a = atan2(px, pz), y = py * 1.3, r = max(M.at(a, y), M.at(a, y * 0.4)) + max(0.05, (hypot(px, pz) - inner(a)) * 0.86 + 0.05); return [out(c, F, [r * sin(a), y, r * cos(a)]), way(F, n)]; });
}

/** The pocket square, tucked in on the other side from the belt's knot: under the hem of the top, or else inside the waistband. */
function square({ profile, trunk, clothes }) {
  const a = -0.55, f = turned(a), o = [0, 0, 0], y = profile.waistY, tops = clothes.filter((c) => c.kind === "bodice"), lower = clothes.filter((c) => c.kind !== "bodice");
  // how low the top comes there, and how high what is under it
  let hem = Infinity, band = -Infinity; const near = (list, fn) => { for (const { pos: P, idx: I } of list) for (const k of I) { const p = [P[3 * k], P[3 * k + 1], P[3 * k + 2]]; if (abs(dot(p, f[0])) < 2.5 && dot(p, f[2]) > 0) fn(p[1]); } }; near(tops, (h) => { hem = min(hem, h); }); near(lower, (h) => { band = max(band, h); });
  const under = hem > y - 16 && hem < y + 4, edge = under ? hem + 0.6 : band > y - 20 && band < y + 12 ? band - 0.15 : y, y0 = edge + 2.6, W = wall([...trunk, ...(under ? lower : clothes)], o, f, 11, y0 - 24, y0 + 4, { hang: under ? y0 : edge - 0.5, from: 0 }), B = wall(trunk, o, f, 11, y0 - 24, y0 + 4, { from: 0 }), base = made("square", squareHung);
  return laidOn(against(base, W, o, f, [0, y0]), (p, n) => {
    const x = dot(p, f[0]), z = dot(p, f[2]), over_ = p[1] - edge, skin = B.at(x, p[1]) + 0.08; if (over_ < -1.6) return [p, n];
    // (it lies flat where the hem covers it; over a waistband it turns in behind the edge)
    if (under) return [add(p, f[2], -max(0, (z - W.at(x, p[1])) * 0.6 * ease((over_ + 1.6) / 1.6))), n];
    return over_ < 0 ? [p, n] : [add([p[0], edge + 0.12 * sin(min(over_, 1.5) * 2), p[2]], f[2], max(skin, W.at(x, edge - 0.6) + 0.1 - over_) - z), n];
  });
}
/**
 * The square held at its middle and let fall: four corners one over the other, each a pleated point. The cloth is a cone folded
 * flat: at a distance r from the middle it hangs r down, spread over a narrow fan.
 */
function squareHung() {
  const W = 30, wob = waves(6, 11), S = formula(W, W, (u, v) => {
    const x = u - W / 2, y = v - W / 2, r = hypot(x, y), t = atan2(x, y) / TAU, n = 3, tri = (s) => 1 - abs(2 * (s - floor(s)) - 1), fan = tri(t * n + 0.18), pleat = 2 * fan - 1, soft = sin((pleat * PI) / 2) * 0.55 + pleat * 0.45, w = 0.22 * r * (1 + 0.12 * wob(x, y)) * (1 - 0.004 * r), layer = ((t * n + 0.18) - floor(t * n + 0.18) > 0.5 ? 1 : 0) + 2 * (((floor(t * n + 0.18) % n) + n) % n);
    return [soft * w + 0.03 * r * (layer / 2.5 - 1), -r * 0.97, 0.12 + min(1, r / 3) * (0.16 * layer + 0.22 * (1 - soft * soft) + 0.12 * (1 + wob(x * 0.7, y * 0.7)))]; }), hem = (u, v) => (min(u, v, W - u, W - v) < 0.75 ? 0.05 : 0), k = 0.62;
  return [leaf(S, { step: 0.35, t: 0.1, lift: hem, name: "square" }), ...[1, -1].map((side) => sewn(S, [[k, k], [W - k, k], [W - k, W - k], [k, W - k], [k, k]], { off: side > 0 ? 0.1 : 0.05, side, len: 0.26 }))];
}

const WEAR = { scarf, sash, bow, headband, scrunchie, "pocket-square": square };
/**
 * The parts of the worn accessories, in the figure's own place. ids: which; body: { pos, idx, parts: [{ name, start, count }] } (the
 * mannequin's mesh, parts by vertex); profile: its mannequinProfile; clothes: [{ pos, idx, kind }], what it wears.
 */
export function wearAccessories(ids, { profile, body, clothes = [] }) {
  const part = (re) => { const P = body.parts.filter((p) => re.test(p.name)), idx = []; for (let t = 0; t < body.idx.length; t += 3) { const v = body.idx[t]; if (P.some((p) => v >= p.start && v < p.start + p.count)) idx.push(v, body.idx[t + 1], body.idx[t + 2]); } return { pos: body.pos, idx }; };
  const worn = ids.filter((id) => WEAR[id]); if (!worn.length) return {};
  const torso = part(/^torso$/), head = part(/^head$/), fig = { profile, worn, torso, head, trunk: [torso, part(/^leg/)], arm: worn.includes("scrunchie") ? [part(/^armL$/)] : [], clothes: clothes.filter((c) => c.kind !== "sleeve"), sleeves: clothes.filter((c) => c.kind === "sleeve") }; if (head.idx.length) { fig.skull = headOf(head); fig.neck = neckOf(fig); }
  const got = {}; for (const id of worn) { if (!head.idx.length && /^(scarf|bow|headband)$/.test(id)) continue; got[id] = shade(WEAR[id](fig)); } return got;
}
