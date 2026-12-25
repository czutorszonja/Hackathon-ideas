// The sewing kit of the nine accessories (accessories.js): cloth surfaces from a grid of points or a formula, given a
// thickness, a pressed tube, a row of stitches, a cord, a chalk line. Everything is in cm; uv are cm of the cloth itself, so a
// print or a weave lies on an accessory at the size it has on a garment. Pure: numbers in, arrays out (preview3d.js draws them).

const { PI, abs, cos, exp, floor, hypot, max, min, round, sin, sqrt, sign } = Math;
export const TAU = 2 * PI;
export const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { const v = clamp(t); return v * v * (3 - 2 * v); };
export const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** The same "random" numbers every time. */
export const dice = (seed) => { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
/** Soft uneven waves over a plane, about -1 to 1, `size` cm from one to the next. */
export function waves(seed, size) { const r = dice(seed), W = Array.from({ length: 6 }, (_, i) => { const a = r() * TAU, k = (TAU / size) * (0.55 + 0.25 * i * r() + 0.2 * r()); return [cos(a) * k, sin(a) * k, r() * TAU, 0.5 + 0.5 * r()]; }), t = W.reduce((s, w) => s + w[3], 0) * 0.6; return (u, v) => { let s = 0; for (const [a, b, c, d] of W) s += d * sin(a * u + b * v + c); return s / t; }; }

/** A surface is { w, h, at(u, v) -> [x, y, z] } with u and v in cm of cloth. From a grid of settled points (accessory-shapes.js): */
export function surface({ nu, nv, w, h, P, loopU = false, loopV = false }) {
  const du = w / (loopU ? nu : nu - 1), dv = h / (loopV ? nv : nv - 1), pick = (i, n, loop) => (loop ? ((i % n) + n) % n : i < 0 ? 0 : i >= n ? n - 1 : i), c = [0, 0, 0, 0], d = [0, 0, 0, 0];
  const cr = (t, o) => { const a = t * t, b = a * t; o[0] = -0.5 * b + a - 0.5 * t; o[1] = 1.5 * b - 2.5 * a + 1; o[2] = -1.5 * b + 2 * a + 0.5 * t; o[3] = 0.5 * b - 0.5 * a; };
  return { w, h, at(u, v) {
    let a = u / du, b = v / dv; if (!loopU) a = clamp(a, 0, nu - 1); if (!loopV) b = clamp(b, 0, nv - 1);
    let i = floor(a), j = floor(b); if (!loopU && i > nu - 2) i = nu - 2; if (!loopV && j > nv - 2) j = nv - 2; cr(a - i, c); cr(b - j, d);
    let x = 0, y = 0, z = 0;
    for (let q = 0; q < 4; q++) { const J = j + q - 1, jj = pick(J, nv, loopV); for (let p = 0; p < 4; p++) { const I = i + p - 1, ii = pick(I, nu, loopU), k = 3 * (jj * nu + ii), m = c[p] * d[q]; let X = P[k], Y = P[k + 1], Z = P[k + 2];
      // (past an open edge the cloth would go on as it was going)
      if (!loopU && ii !== I) { const s = I < 0 ? 1 : -1, e = 3 * (jj * nu + ii + s); X = 2 * X - P[e]; Y = 2 * Y - P[e + 1]; Z = 2 * Z - P[e + 2]; }
      if (!loopV && jj !== J) { const s = J < 0 ? 1 : -1, e = 3 * ((jj + s) * nu + ii); X += P[k] - P[e]; Y += P[k + 1] - P[e + 1]; Z += P[k + 2] - P[e + 2]; }
      x += m * X; y += m * Y; z += m * Z; } }
    return [x, y, z];
  } };
}
/** ...or from a formula. */
export const formula = (w, h, at) => ({ w, h, at });
/**
 * W cm of cloth drawn together to `wide` cm: its folds, fold(t) for t from -0.5 to 0.5, are made just deep enough to take up all of
 * it (at most `most` cm). Gives, for u cm along the cloth, [t, how far the cloth stands out there]: a print keeps its size over the folds.
 */
export function gathered(W, wide, fold, most = 1.1, n = 56) {
  const y = Float64Array.from({ length: n + 1 }, (_, i) => fold(i / n - 0.5)), high = max(...y.map(abs)) || 1, long = (k) => { let s = 0; for (let i = 1; i <= n; i++) s += hypot(wide / n, k * (y[i] - y[i - 1])); return s; };
  let lo = 0, hi = most / high; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (long(m) < W) lo = m; else hi = m; } const k = hi, s = new Float64Array(n + 1); for (let i = 1; i <= n; i++) s[i] = s[i - 1] + hypot(wide / n, k * (y[i] - y[i - 1])); const all = s[n];
  return (u) => { const q = clamp(u / W) * all; let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (s[m] <= q) a = m; else b = m; } const f = clamp((q - s[a]) / (s[b] - s[a] || 1)); return [(a + f) / n - 0.5, k * mix(y[a], y[b], f)]; };
}
/** Keep what was worked out for a height v of a surface: its points are asked for row by row. */
export const perRow = (make) => { const kept = new Map(); return (v) => { const key = round(v * 1000); if (!kept.has(key)) { if (kept.size > 4000) kept.clear(); kept.set(key, make(v)); } return kept.get(key); }; };
/** Which way a surface faces at (u, v): along du x dv. */
export function facing(S, u, v, e = 0.12) { const a = sub(S.at(min(u + e, S.w), v), S.at(max(u - e, 0), v)), b = sub(S.at(u, min(v + e, S.h)), S.at(u, max(v - e, 0))); return unit(cross(a, b)); }

const back = (n) => [-n[0], -n[1], -n[2]];
const blank = (mat, name) => ({ mat, name, pos: [], nrm: [], uv: [], idx: [], gat: [] });
/** Normals of a grid of points: the mean of the faces round each. over / down: the grid closes on itself that way. */
function normalsOf(G, C, R, over, down) {
  const N = Array.from({ length: C * R }, () => [0, 0, 0]);
  for (let j = 0; j < (down ? R : R - 1); j++) for (let i = 0; i < (over ? C : C - 1); i++) { const a = j * C + i, b = j * C + ((i + 1) % C), c = ((j + 1) % R) * C + i, d = ((j + 1) % R) * C + ((i + 1) % C), n = cross(sub(G[d], G[a]), sub(G[c], G[b])); for (const k of [a, b, c, d]) { N[k][0] += n[0]; N[k][1] += n[1]; N[k][2] += n[2]; } }
  // (where the cloth is pulled to a point there is no face to ask: take the nearest one's)
  for (let k = 0; k < N.length; k++) if (hypot(...N[k]) < 1e-9) { for (let r = 1; r < max(C, R); r++) { const near = [k + r, k - r, k + r * C, k - r * C].find((q) => N[q] && hypot(...N[q]) > 1e-9); if (near !== undefined) { N[k] = [...N[near]]; break; } } }
  return N.map(unit);
}
/** Add a grid of points to a part. flip: seen from the other side. */
function put(part, G, N, UV, C, R, { flip = false, over = false, down = false } = {}) {
  const at = part.pos.length / 3; for (let k = 0; k < G.length; k++) { part.pos.push(...G[k]); part.nrm.push(...N[k]); part.uv.push(...UV[k]); part.gat.push(UV[k][0], UV[k][1], 0); }
  const tri = (a, b, c) => { if (dist(G[a], G[b]) < 1e-5 || dist(G[b], G[c]) < 1e-5 || dist(G[a], G[c]) < 1e-5) return; if (flip) part.idx.push(at + a, at + c, at + b); else part.idx.push(at + a, at + b, at + c); };
  for (let j = 0; j < (down ? R : R - 1); j++) for (let i = 0; i < (over ? C : C - 1); i++) { const a = j * C + i, b = j * C + ((i + 1) % C), c = ((j + 1) % R) * C + i, d = ((j + 1) % R) * C + ((i + 1) % C); tri(a, b, c); tri(b, d, c); }
}

/**
 * One layer of cloth, t cm thick, its edges soft. from, to: the window of the surface, [u, v]; step: cm between points;
 * lift(u, v): how much thicker it is there on the outside (a hem, a seam underneath); out: the edges that are shown (raw or
 * folded); shift: where on the roll it was cut. The outside is on the side of du x dv.
 */
export function leaf(S, { from = [0, 0], to = [S.w, S.h], step = 0.5, t = 0.09, lift = null, mat = "cloth", name = "cloth", shift = [0, 0], edge = true, skip = null } = {}) {
  const part = blank(mat, name), C = max(2, round((to[0] - from[0]) / step) + 1), R = max(2, round((to[1] - from[1]) / step) + 1), U = (i) => mix(from[0], to[0], i / (C - 1)), V = (j) => mix(from[1], to[1], j / (R - 1));
  const M = [], UV = []; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { M.push(S.at(U(i), V(j))); UV.push([U(i) + shift[0], V(j) + shift[1]]); }
  const N = normalsOf(M, C, R), A = M.map((p, k) => add(p, N[k], t / 2 + (lift ? lift(U(k % C), V(floor(k / C))) : 0))), B = M.map((p, k) => add(p, N[k], -t / 2)), NA = lift ? normalsOf(A, C, R) : N;
  put(part, A, NA, UV, C, R); put(part, B, N.map((n) => n.map((q) => -q)), UV, C, R, { flip: true });
  part.swap = new Float32Array(2 * M.length).fill(1, M.length); // (its inner side is the wrong side of the cloth)
  if (edge) {
    // the edge all round, half a turn from the outside to the inside
    const ring = []; for (let i = 0; i < C; i++) ring.push([i, 0]); for (let j = 1; j < R; j++) ring.push([C - 1, j]); for (let i = C - 2; i >= 0; i--) ring.push([i, R - 1]); for (let j = R - 2; j > 0; j--) ring.push([0, j]);
    const K = 4, G = [], Q = [], W = [];
    for (let q = 0; q <= K; q++) for (const [i, j] of ring) {
      const k = j * C + i, a = unit(sub(M[j * C + min(C - 1, i + 1)], M[j * C + max(0, i - 1)])), b = unit(sub(M[min(R - 1, j + 1) * C + i], M[max(0, j - 1) * C + i])), o = unit(add((i === 0 ? a.map((x) => -x) : i === C - 1 ? a : [0, 0, 0]), j === 0 ? b.map((x) => -x) : j === R - 1 ? b : [0, 0, 0]));
      const mid = A[k].map((x, d) => (x + B[k][d]) / 2), half = dist(A[k], B[k]) / 2, an = PI / 2 - (PI * q) / K, n = unit([0, 1, 2].map((d) => N[k][d] * sin(an) + o[d] * cos(an))); G.push([0, 1, 2].map((d) => mid[d] + half * (N[k][d] * sin(an) + 0.8 * o[d] * cos(an)))); Q.push(n); W.push([UV[k][0], UV[k][1]]);
    }
    put(part, G, Q, W, ring.length, K + 1, { over: true, flip: true });
  }
  const swap = new Float32Array(part.pos.length / 3); swap.set(part.swap); part.swap = swap; return part;
}

/** The outside of a closed tube of cloth whose surface goes all the way round (u) and back to its start (v). */
export function skin(S, { step = 0.3, mat = "cloth", name = "cloth", shift = [0, 0] } = {}) {
  const part = blank(mat, name), C = round(S.w / step), R = round(S.h / step), G = [], UV = []; for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) { G.push(S.at((i / C) * S.w, (j / R) * S.h)); }
  const N = normalsOf(G, C, R, true, true); const G2 = [], N2 = []; for (let j = 0; j <= R; j++) for (let i = 0; i <= C; i++) { const k = (j % R) * C + (i % C); G2.push(G[k]); N2.push(N[k]); UV.push([(i / C) * S.w + shift[0], (j / R) * S.h + shift[1]]); }
  put(part, G2, N2, UV, C + 1, R + 1); return part;
}

/**
 * A strip sewn into a tube and pressed: two layers and a soft fold down each side. v runs along it. T: how thick, flat: how flat
 * (2 is round, 5 pressed hard); ends: [a, b] cm the end is cut on the slant; puff(v): more or less thickness on the way; loop: a ring.
 */
export function tube(S, { v0 = 0, v1 = S.h, step = 0.5, across = 28, T = 0.3, flat = 4, ends = [0, 0], puff = null, wide = null, mat = "cloth", name = "cloth", shift = [0, 0], loop = false, shut = true } = {}) {
  const part = blank(mat, name), R = max(3, round((v1 - v0) / step) + 1), C = across * 2, G = [], UV = [], hw = S.w / 2, pw = (x) => sign(x) * abs(x) ** (2 / flat);
  // how far round the tube each point is, measured along its pressed outline: that is where it lies on the cloth
  const edge = Array.from({ length: C + 1 }, (_, i) => [hw * pw(cos((i / C) * TAU)), (T / 2) * pw(sin((i / C) * TAU))]), at = [0]; for (let i = 1; i <= C; i++) at.push(at[i - 1] + hypot(edge[i][0] - edge[i - 1][0], edge[i][1] - edge[i - 1][1]));
  for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
    const a = (i / C) * TAU, s = j / (R - 1), k = wide ? wide(mix(v0, v1, s)) : 1, x = hw * k * pw(cos(a)), z = pw(sin(a)), slant = ((1 - s) ** 4 * ends[0] + s ** 4 * ends[1]) * (x / hw), v = clamp(mix(v0, v1, s) + slant, 0, S.h), u = hw - x;
    // (the ends are sewn shut: the two layers meet)
    const off = shut ? min(v - (v0 + ends[0] * (x / hw)), v1 + ends[1] * (x / hw) - v) : 9, round_ = off >= T ? 1 : sqrt(max(0, 1 - (1 - max(0, off) / T) ** 2));
    const n = facing(S, u, v), p = S.at(u, v); G.push(add(p, n, (T / 2) * z * (loop ? 1 : round_) * (puff ? puff(v) : 1))); UV.push([(at[i] / at[C]) * 2 * S.w + shift[0], v + shift[1]]);
  }
  put(part, G, normalsOf(G, C, R, true, loop), UV, C, R, { over: true, down: false }); return part;
}

/** The same tube before it is turned: the wrong side of the cloth is outside. */
export const unturned = (part) => { part.swap = new Float32Array(part.pos.length / 3).fill(1); return part; };
/** A run of sewing along pts [[x, y, z]...] with the cloth's outside n at each: stitches of `len` cm, `gap` apart. */
export function stitches(pts, nrms, { len = 0.3, gap = 0.12, r = 0.03, proud = 0.012, mat = "thread", name = "stitches", from = 0, to = Infinity } = {}) {
  const part = blank(mat, name), at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + dist(pts[i - 1], pts[i])); const total = min(to, at[at.length - 1]); let k = 0;
  const where = (s) => { while (k > 0 && at[k] > s) k--; while (k < pts.length - 2 && at[k + 1] < s) k++; const t = clamp((s - at[k]) / ((at[k + 1] - at[k]) || 1)); return [pts[k].map((x, d) => mix(x, pts[k + 1][d], t)), unit(nrms[k].map((x, d) => mix(x, nrms[k + 1][d], t)))]; };
  for (let s = from + gap / 2; s + len <= total; s += len + gap) {
    const G = [], Q = [], W = [], C = 6, up = [-0.6, 0.55, 1, 1, 0.55, -0.6], fat = [0.35, 0.85, 1, 1, 0.85, 0.35], R = up.length, ends = [where(s)[0], where(s + len)[0]], dir = unit(sub(ends[1], ends[0]));
    for (let j = 0; j < R; j++) { const [p, n] = where(s + (len * j) / (R - 1)), b = unit(cross(dir, n)); for (let i = 0; i < C; i++) { const a = (i / C) * TAU, o = [0, 1, 2].map((d) => b[d] * cos(a) + n[d] * sin(a)); G.push([0, 1, 2].map((d) => p[d] + n[d] * (proud * up[j]) + o[d] * r * fat[j])); Q.push(o); W.push([i / C, j / R]); } }
    put(part, G, Q, W, C, R, { over: true, flip: true });
  }
  return part;
}
/** The same, along a path in the cloth: path [[u, v]...], off: how far above the middle of the cloth it lies, side: -1 on the inside. */
export function sewn(S, path, { off = 0.05, side = 1, fine = 0.4, ...o } = {}) {
  const P = [], N = []; for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], n = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / fine)); for (let k = i ? 1 : 0; k <= n; k++) { const u = mix(a[0], b[0], k / n), v = mix(a[1], b[1], k / n), q = facing(S, u, v).map((x) => x * side); P.push(add(S.at(u, v), q, typeof off === "function" ? off(u, v) : off)); N.push(q); } }
  return stitches(P, N, o);
}

/** How a strip folds, seen from its edge: points [[along, up]...] in cm; gives the point v cm along it. */
export function fold(pts) { const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return (v) => { let i = 1; while (i < s.length - 1 && s[i] < v) i++; const t = (v - s[i - 1]) / (s[i] - s[i - 1] || 1); return [mix(pts[i - 1][0], pts[i][0], t), mix(pts[i - 1][1], pts[i][1], t)]; }; }
/** Half a turn of a fold, from (x, y) up and back: way 1 when it was running towards +x. */
export const halfTurn = (x, y, r, way = 1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * PI; return [x + way * r * sin(a), y + r - r * cos(a)]; });
/** Cloth lying at [x, y, z] rolled back past a line on the table: through p, rolled the way of d (a unit [x, z]), round r cm. */
export function rolled([x, y, z], p, d, r) { const s = (x - p[0]) * d[0] + (z - p[1]) * d[1]; if (s <= 0) return [x, y, z]; const a = min(PI, s / r), go = r * sin(a) - s - max(0, s - PI * r); return [x + d[0] * go, y + r * (1 - cos(a)), z + d[1] * go]; }

/** A smooth line through points, `step` cm between the points given back. loop: closed. */
export function line(pts, step = 0.3, loop = false) {
  const n = pts.length, at = (i) => pts[loop ? (i + n) % n : clamp(i, 0, n - 1)], out = [];
  for (let i = 0; i < (loop ? n : n - 1); i++) { const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], m = max(1, round(dist(b, c) / step)); for (let k = 0; k < m; k++) { const t = k / m, q = t * t, w = q * t; out.push([0, 1, 2].map((o) => 0.5 * (2 * b[o] + (c[o] - a[o]) * t + (2 * a[o] - 5 * b[o] + 4 * c[o] - d[o]) * q + (3 * b[o] - a[o] - 3 * c[o] + d[o]) * w))); } }
  if (!loop) out.push([...pts[n - 1]]); return out;
}
/** Frames that do not spin along a line: [tangent, side, up] at each point. */
export function frames(L, up = [0, 1, 0], loop = false) { const n = L.length, F = []; let b = null; for (let i = 0; i < n; i++) { const t = unit(sub(L[loop ? (i + 1) % n : min(n - 1, i + 1)], L[loop ? (i + n - 1) % n : max(0, i - 1)])); let o = b || up; o = add(o, t, -dot(o, t)); if (hypot(...o) < 1e-3) o = cross(t, [1, 0, 0.3]); b = unit(o); F.push([t, unit(cross(t, b)), b]); } return F; }
/** A cord: strands twisted together (strands 0: a smooth round one). */
export function cord(L, r, { strands = 3, lay = 5, sides = 18, mat = "cord", name = "cord", loop = false, taper = null } = {}) {
  const part = blank(mat, name), F = frames(L, [0.13, 0.99, 0.05], loop), G = [], UV = []; let s = 0;
  L.forEach((p, j) => { if (j) s += dist(p, L[j - 1]); const R = r * (taper ? taper(j / (L.length - 1)) : 1); for (let i = 0; i < sides; i++) { const a = (i / sides) * TAU, k = strands ? 0.84 + 0.2 * abs(cos((strands / 2) * (a - (s / (lay * r)) * TAU / strands))) : 1; G.push(add(add(p, F[j][1], cos(a) * R * k), F[j][2], sin(a) * R * k)); UV.push([(i / sides) * TAU * r, s]); } });
  put(part, G, normalsOf(G, sides, L.length, true, loop).map(back), UV, sides, L.length, { over: true, down: loop, flip: true }); return part;
}
/** A solid turned round a line in space: profile [[along, radius]...] from p in direction d. */
export function turned(p, d, profile, { sides = 24, mat = "metal", name = "turned" } = {}) { const [t, a, b] = frames([p, add(p, d)], abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])[0], G = [], part = blank(mat, name); for (const [s, r] of profile) for (let i = 0; i < sides; i++) { const q = (i / sides) * TAU; G.push(add(add(add(p, t, s), a, cos(q) * max(r, 1e-3)), b, sin(q) * max(r, 1e-3))); } put(part, G, normalsOf(G, sides, profile.length, true).map(back), G.map(() => [0, 0]), sides, profile.length, { over: true, flip: true }); return part; }
/** A block with its corners eased: at c, axes x, y, z (units), sizes a, b, h. */
export function block(c, x, y, z, a, b, h, { mat = "metal", name = "block", soft = 0.25 } = {}) {
  const part = blank(mat, name), C = 16, rows = [[-1, 0.72], [-0.9, 0.93], [-0.6, 1], [0.6, 1], [0.9, 0.93], [1, 0.72]], G = [], q = (v) => sign(v) * abs(v) ** soft;
  for (const [s, k] of rows) for (let i = 0; i < C; i++) { const w = ((i + 0.5) / C) * TAU; G.push(add(add(add(c, x, (a / 2) * k * q(cos(w))), y, (b / 2) * k * q(sin(w))), z, (h / 2) * s)); }
  const cap = (j) => { const m = [0, 0, 0]; for (let i = 0; i < C; i++) for (let d = 0; d < 3; d++) m[d] += G[j * C + i][d] / C; return Array.from({ length: C }, () => m); }; const all = [...cap(0), ...G, ...cap(rows.length - 1)], f = dot(cross(x, y), z) > 0;
  put(part, all, normalsOf(all, C, rows.length + 2, true).map((n) => (f ? n : n.map((v) => -v))), all.map(() => [0, 0]), C, rows.length + 2, { over: true, flip: !f }); return part;
}
/** Tailor's chalk along a path on a surface: short dabs, uneven, as chalk drags over a weave. */
export function chalk(S, path, { seed = 3, off = 0.06, wide = 0.2, mat = "chalk" } = {}) {
  const part = blank(mat, "chalk"), r = dice(seed);
  for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (let s = -0.1; s < l; s += 0.13) { if (r() < 0.05) continue; const o = (r() - 0.5) * 0.05, len = 0.12 + 0.18 * r(), w = wide * (0.55 + 0.6 * r()), at = (x, y) => { const u = clamp(a[0] + t[0] * (s + x) - t[1] * (o + y), 0, S.w), v = clamp(a[1] + t[1] * (s + x) + t[0] * (o + y), 0, S.h); return add(S.at(u, v), facing(S, u, v), off); }; const G = [at(0, -w * 0.35), at(len, -w / 2), at(0, w / 2), at(len, w * 0.4)], n = facing(S, clamp(a[0] + t[0] * s, 0, S.w), clamp(a[1] + t[1] * s, 0, S.h)); put(part, G, G.map(() => n), G.map(() => [0, 0]), 2, 2); } }
  return part;
}
/** The loose threads of a raw edge. */
export function fray(S, path, { seed = 5, len = 0.5, every = 0.16, mat = "cloth", shift = [0, 0] } = {}) {
  const part = blank(mat, "fray"), r = dice(seed), cu = S.w / 2, cv = S.h / 2;
  for (let i = 0; i + 1 < path.length; i++) { const [a, b] = [path[i], path[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; let o = [t[1], -t[0]]; if ((a[0] + 3 * o[0] - cu) ** 2 + (a[1] + 3 * o[1] - cv) ** 2 < (a[0] - 3 * o[0] - cu) ** 2 + (a[1] - 3 * o[1] - cv) ** 2 && abs(o[0] * (a[0] - cu) + o[1] * (a[1] - cv)) > 0) o = o.map((x) => -x);
    for (let s = 0; s < l; s += every * (0.4 + 1.2 * r())) { const u = a[0] + t[0] * s, v = a[1] + t[1] * s, p = S.at(u, v), q = S.at(clamp(u - o[0], 0, S.w), clamp(v - o[1], 0, S.h)), way = unit(sub(p, q)), n = facing(S, u, v), side = unit(cross(way, n)), L = len * (0.35 + r() ** 2), c = (r() - 0.5) * 0.9, w = 0.028, G = []; for (const [f, k] of [[-0.1, 1], [0.5, 0.9], [1, 0.5]]) { const m = add(add(p, way, L * f), side, c * L * f * f), z = add(m, n, -0.03 * f); G.push(add(z, side, -w * k), add(z, side, w * k)); } put(part, G, G.map(() => n), G.map(() => [u + shift[0], v + shift[1]]), 2, 3); } }
  return part;
}

/** Several parts of one material as one. */
export function joined(parts) { const out = blank(parts[0].mat, parts[0].name); for (const p of parts) { const at = out.pos.length / 3; for (const k of ["pos", "nrm", "uv", "gat"]) for (const v of p[k]) out[k].push(v); for (const i of p.idx) out.idx.push(at + i); } return out; }
/** Move parts: fn(p) -> p, turn(n) -> n. */
export function moved(parts, fn, turn = (n) => n) { for (const p of parts) for (let i = 0; i < p.pos.length; i += 3) { const a = fn([p.pos[i], p.pos[i + 1], p.pos[i + 2]]), n = unit(turn([p.nrm[i], p.nrm[i + 1], p.nrm[i + 2]])); for (let d = 0; d < 3; d++) { p.pos[i + d] = a[d]; p.nrm[i + d] = n[d]; } } return parts; }

/**
 * How much of the room each point of the cloth sees (aoShade, as on the garments): 1 in the open, less in a fold. Looks out in a
 * few directions through a coarse grid of everything that is there. ground: the height it lies on.
 */
export function shade(parts, { cell = 0.45, reach = [0.7, 1.4, 2.6, 4.2], ground = -Infinity, deep = 0.75 } = {}) {
  const full = new Set(), key = (x, y, z) => (floor(x / cell) + 512) * 1048576 + (floor(y / cell) + 512) * 1024 + floor(z / cell) + 512;
  for (const p of parts) { if (p.mat === "chalk" || p.name === "fray") continue; for (let i = 0; i < p.pos.length; i += 3) full.add(key(p.pos[i], p.pos[i + 1], p.pos[i + 2])); }
  const dirs = Array.from({ length: 13 }, (_, i) => { const z = 1 - (i + 0.5) / 13, a = i * 2.39996, r = sqrt(1 - z * z); return [cos(a) * r, sin(a) * r, z]; });
  for (const p of parts) { if (p.mat !== "cloth") continue; const n = p.pos.length / 3; let ao = new Float32Array(n);
    for (let i = 0; i < n; i++) { const N = [p.nrm[3 * i], p.nrm[3 * i + 1], p.nrm[3 * i + 2]], o = [p.pos[3 * i] + N[0] * cell * 1.3, p.pos[3 * i + 1] + N[1] * cell * 1.3, p.pos[3 * i + 2] + N[2] * cell * 1.3], a = unit(abs(N[1]) < 0.9 ? cross(N, [0, 1, 0]) : cross(N, [1, 0, 0])), b = cross(N, a); let open = 0, all = 0;
      for (const d of dirs) { const w = d[2] + 0.15, D = [0, 1, 2].map((k) => a[k] * d[0] + b[k] * d[1] + N[k] * d[2]); let see = 1; for (let q = 0; q < reach.length; q++) { const x = o[0] + D[0] * reach[q], y = o[1] + D[1] * reach[q], z = o[2] + D[2] * reach[q]; if (y < ground || full.has(key(x, y, z))) { see = q / reach.length; break; } } open += w * see; all += w; }
      ao[i] = 1 - deep * (1 - open / all); }
    // evened out over the cloth, so the grid it was looked up in does not show
    for (let k = 0; k < 6; k++) { const s = new Float32Array(n), c = new Float32Array(n); for (let t = 0; t < p.idx.length; t += 3) { const [a, b, d] = [p.idx[t], p.idx[t + 1], p.idx[t + 2]], m = ao[a] + ao[b] + ao[d]; s[a] += m; s[b] += m; s[d] += m; c[a] += 3; c[b] += 3; c[d] += 3; } for (let i = 0; i < n; i++) if (c[i]) ao[i] = s[i] / c[i]; }
    p.ao = ao; }
  return parts;
}
export { exp, hypot, max, min, abs, cos, sin, sqrt, round, floor, PI };
