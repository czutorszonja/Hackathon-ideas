// Dresses a marketplace design on the stage: finds its recipe, gives the cloth its fullness, and
// makes its print, its artwork and its trims (decor-kit.js). Used only by preview3d.js.
import { Kit, printCanvas, artCanvas, laceCanvas, vec } from "./decor-kit.js";
import { tops } from "./decor/tops.js";
import { tops2 } from "./decor/tops2.js";
import { sleeves, fullSleeve } from "./decor/sleeves.js";
import { skirts, fullSkirt } from "./decor/skirts.js";
import { trousers, plainTrousers } from "./decor/trousers.js";
import { pieces } from "./collective-data.js";

const RECIPES = { ...tops, ...tops2, ...sleeves, ...skirts, ...trousers };
export const decorated = Object.freeze(Object.keys(RECIPES));

/** The recipe for a piece on the stage (its uid is "mk-<design>-<part>"), or null. */
export function recipeFor(uid) {
  const m = /^mk-(.+)-(\d)$/.exec(String(uid || ""));
  return m && Object.hasOwn(RECIPES, m[1]) ? { id: m[1], fabric: FABRIC.get(m[1]) || null, ...RECIPES[m[1]] } : null;
}
/** The recipe for a skirt, trousers or full sleeves designed in the Studio: `hang` is the cut of the length, the legs or the sleeve (app.js hangOf), or null. */
export function studioRecipe(hang) {
  const full = hang && (hang.sleeve ? fullSleeve(hang.sleeve) : hang.legs ? plainTrousers(hang.legs) : fullSkirt(hang));
  return full ? { id: `studio-${hang.look}-${(hang.sleeve ? ["sleeve", ...Object.values(hang.sleeve)] : hang.legs ? ["legs", ...Object.values(hang.legs)] : ["silhouette", "length", "folds", "drape", "extraCm", "suns"].map((k) => hang[k] ?? "")).join("-")}`, fabric: null, ...full } : null;
}
const FABRIC = new Map(pieces.map((p) => [p.id, String(p.fabric || "").split("/")[0]]));

/** Where a sleeve's shoulder seam sits, by angle round the arm (so fullness starts at the seam). */
function capOf(kit) {
  const { P, frames: [f] } = kit.surface, bins = new Array(24).fill(Infinity), slot = (a) => ((Math.floor(((a / (Math.PI * 2)) + 1) * 24) % 24) + 24) % 24, close = 0.98 * ((kit.mod.mesh.frames || [])[9] || 4.7);
  for (let i = 0; i < P.length; i += 3) {
    if (P[i] * f.side < 0) continue; const d = vec.sub([P[i], P[i + 1], P[i + 2]], f.o), u = vec.dot(d, f.out), k = slot(Math.atan2(u, d[2])), t = vec.dot(d, f.down);
    // (the tip of the head lies on the line of the arm: with the arm down it leans to the body, and would count as the underarm)
    if (u < 0 && Math.hypot(u, d[2]) < close) continue; if (t < bins[k]) bins[k] = t;
  }
  for (let i = 0; i < 24; i++) if (bins[i] === Infinity) bins[i] = 0;
  return (a) => { const x = ((a / (Math.PI * 2)) + 1) * 24 - 0.5, i = Math.floor(x), q = x - i, at = (n) => bins[((n % 24) + 24) % 24]; return at(i) * (1 - q) + at(i + 1) * q + 0.6; };
}

/** Where the visible cloth of a skirt or trousers begins, by angle round the body. */
function topOf(kit) {
  const { P, I } = kit.surface, n = 48, bins = new Array(n).fill(-Infinity);
  for (const v of I) { const k = ((Math.floor(((Math.atan2(P[3 * v], P[3 * v + 2] + 0.8) / (Math.PI * 2)) + 1) * n) % n) + n) % n; if (P[3 * v + 1] > bins[k]) bins[k] = P[3 * v + 1]; }
  const at = (i) => bins[((i % n) + n) % n], low = bins.map((_, i) => Math.min(at(i - 1), at(i), at(i + 1)) - 0.6), soft = low.map((v, i) => Math.min(v, (low[(i + n - 1) % n] + v + low[(i + 1) % n]) / 3));
  return (a) => { const x = ((a / (Math.PI * 2)) + 1) * n - 0.5, i = Math.floor(x), q = x - i, g = (j) => soft[((j % n) + n) % n]; return g(i) * (1 - q) + g(i + 1) * q; };
}

/**
 * The piece's mesh with the recipe's fullness in it (a copy; the built mesh is never changed).
 * grade: the design's grade on this figure (grade.js), or null on the sample figure: the recipe works on the
 * piece as it lies on the sample figure, and the finished cloth is carried back to the figure on the stage.
 */
export function shaped(own, recipe, THREE, above = null, grade = null) {
  const mod = grade ? { ...own, mesh: grade.flat(own.mesh) } : own;
  const moves = (recipe && (typeof recipe.shape === "function" ? recipe.shape(mod.kind) : recipe.shape)) || [];
  const plain = moves.length ? sewn(mod.kind === "sleeve" ? evened(mod.mesh) : mod.mesh, mod.kind === "sleeve", mod.kind === "trouser-leg") : mod.mesh; let src = plain; const kit = new Kit({ mod, positions: src.positions, normals: src.normals, THREE, cloth: null });
  if (mod.kind === "sleeve") kit.capAt = capOf(kit); else if (/-base$/.test(mod.kind)) { kit.topAt = topOf(kit); if (kit.topAt) kit.topAt.lip = mod.lipCm || 0; } else if (above) kit.topAt = above;
  // (the angle of a point's thread as the piece was built, where the threads stand evenly round the body: laid out on the sample figure they shift a little)
  kit.thread = grade ? (p) => { const q = grade.at(p); return Math.atan2(q[0], q[2]); } : (p) => Math.atan2(p[0], p[2]);
  const go = (p) => moves.reduce((q, f) => f(q, kit), p), e = 0.05;
  const move = (pos, nrm) => {
    const P = new Float32Array(pos.length), N = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
      const p = [pos[i], pos[i + 1], pos[i + 2]], q = go(p); P.set(q, i); if (!nrm) continue;
      const a = vec.sub(go([p[0] + e, p[1], p[2]]), q), b = vec.sub(go([p[0], p[1] + e, p[2]]), q), c = vec.sub(go([p[0], p[1], p[2] + e]), q);
      let n = vec.add(vec.add(vec.cross(b, c).map((v) => v * nrm[i]), vec.cross(c, a), nrm[i + 1]), vec.cross(a, b), nrm[i + 2]); n = vec.unit(n); N.set(n, i);
    }
    return { positions: P, normals: nrm ? N : undefined };
  };
  // (the shade is worked out on the cloth as built, then the cloth is made finer for the folds)
  if (moves.length) { src = { ...plain, field: fieldOf(plain), aoShade: foldShade({ ...plain, ...move(plain.positions, plain.normals) }, plain.aoShade, recipe.deep ?? 1, mod.kind === "sleeve") }; if (recipe.fine !== false) src = finer(src); }
  // (join "lap": the piece's own construction hides the join (a hem that laps, a stand inside it), so its edges are left as cut: no tuck, no light carried over)
  // (a skirt from a look saved before the bases had one is cut edge to edge: that join is tucked and lit as before)
  const lap = !!(recipe && recipe.join === "lap") && (kit.lip > 0 || !/^skirt/.test(mod.kind));
  const lower = !/-base$|^bodice$|^sleeve$/.test(mod.kind), under = moves.length && above && lower && !lap ? edgeOf(src, 1) : null;
  const trimsOf = (m) => Object.fromEntries(Object.entries(m.trims || {}).map(([k, t]) => { if (!t || !t.positions || !moves.length) return [k, t && t.positions ? { ...t, ...move(t.positions, t.normals) } : t]; const f = grade ? grade.flat(t) : t, w = { ...f, ...move(f.positions, f.normals) }; return [k, grade ? grade.worn(w) : w]; }));
  const mesh = { ...src, ...(moves.length ? move(src.positions, src.normals) : {}) };
  // (its upper edge runs a little way in under the piece it hangs from, so no light shows between the two)
  if (under) for (const i of under) { const P = mesh.positions, N = mesh.normals; P[3 * i] -= 0.05 * N[3 * i]; P[3 * i + 1] += 0.45; P[3 * i + 2] -= 0.05 * N[3 * i + 2]; }
  if (recipe) { const turn = turned(mod.kind, src, kit); mesh.gather = gathered(mod.kind, src, recipe.gather || {}, kit, turn, recipe.id); if (recipe.grain) mesh.uvs = grained(mesh, recipe.grain, turn); else if (mod.kind === "sleeve") mesh.uvs = rolled(turn, recipe.round || 9); }
  if (moves.length && above && lower && above.rim && !lap) carryOn(mesh, above.rim);
  if (kit.topAt && /-base$/.test(mod.kind) && moves.length) { const P = mesh.positions, N = mesh.normals, S = mesh.aoShade; kit.topAt.rim = edgeOf(src, -1).map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2], N[3 * i], N[3 * i + 1], N[3 * i + 2], S ? S[i] : 1]);
    // (and the shorts turn towards their edge over a hand's width, not in the last row: no corner for the light to find)
    if (mod.kind === "shorts-base" && !lap) carryOn({ positions: P, normals: N }, kit.topAt.rim, 11, 3, -1); }
  // (again: the same cloth once more, for an outfit in which only another piece changed; a copy, since the stage moves its points and the finishing shades them)
  if (moves.length) faced(mesh); const made = ++shapes;
  if (grade) { const w = moves.length ? grade.worn(mesh) : own.mesh; mesh.positions = w.positions; mesh.normals = w.normals; if (own.mesh.frames) mesh.frames = w.frames; }
  const done = (m) => ({ ...m, made, mesh: Object.fromEntries(Object.entries(mesh).map(([k, v]) => [k, ArrayBuffer.isView(v) ? v.slice() : v])), trims: trimsOf(m), topAt: kit.topAt, above, grade, again: done }); return done(own);
}

/** Points of a skirt or trousers as worn under a top (its mesh): whatever stands out through the top's cloth is drawn in beneath it (null: nothing does). */
const covers = new WeakMap();
export function tucked(src, { positions: T, indices: I }, cm = 0.4, run = 1.2) {
  const A = 90, Y0 = 85, H = 40, turn = (x, z) => Math.floor(((Math.atan2(x, z) / (Math.PI * 2)) + 1) * A) % A;
  if (!covers.has(T)) {
    const near = new Float32Array(A * H).fill(Infinity), hem = new Float32Array(A).fill(Infinity); covers.set(T, { near, hem });
    const put = (x, y, z) => { const k = Math.floor(y - Y0), a = turn(x, z); if (k < 0 || k >= H) return; const r = Math.hypot(x, z), o = a * H + k; if (r < near[o]) near[o] = r; if (y < hem[a]) hem[a] = y; };
    // (along the sides of its triangles, not only at its points: on a larger figure the rows of a top lie further apart than a
    // step of this table, and a waistband between two rows was held to the wider one and stood out through the cloth)
    for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
      const p = 3 * I[t + e], q = 3 * I[t + ((e + 1) % 3)], x = T[p], y = T[p + 1], z = T[p + 2] + 0.8, dx = T[q] - x, dy = T[q + 1] - y, dz = T[q + 2] + 0.8 - z; if (Math.max(y, y + dy) < Y0 || Math.min(y, y + dy) > Y0 + H) continue;
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.5)); for (let k = 0; k < n; k++) put(x + (dx * k) / n, y + (dy * k) / n, z + (dz * k) / n);
    }
  }
  const { near, hem } = covers.get(T); let P = null;
  for (let i = 0; i < src.length; i += 3) {
    const x = src[i], y = src[i + 1], z = src[i + 2] + 0.8, k = Math.floor(y - Y0), a = turn(x, z), up = y - Math.min(hem[(a + A - 1) % A], hem[a], hem[(a + 1) % A]); if (!(up > 0) || k < 0 || k >= H || up === Infinity) continue;
    let lim = Infinity; for (let da = -1; da <= 1; da++) for (let dk = -1; dk <= 1; dk++) if (k + dk >= 0 && k + dk < H) lim = Math.min(lim, near[((a + da + A) % A) * H + k + dk]);
    const r = Math.hypot(x, z), to = lim - cm * Math.min(1, up / run); if (!(r > to)) continue; if (!P) P = Float32Array.from(src); P[i] = (x * to) / r; P[i + 2] = (z * to) / r - 0.8;
  }
  return P;
}

/** One number for the small cube a point lies in (whole-number coordinates between -65536 and 65535). */
const cube = (x, y, z) => ((x + 65536) * 131072 + y + 65536) * 131072 + z + 65536;

/** The points along the upper (1) or lower (-1) edge of a piece. */
function edgeOf({ positions: P, indices: I }, up) {
  const n = P.length / 3, key = new Map(), w = Array.from({ length: n }, (_, i) => { const k = cube(Math.round(P[3 * i] * 50), Math.round(P[3 * i + 1] * 50), Math.round(P[3 * i + 2] * 50)); if (!key.has(k)) key.set(k, i); return key.get(k); }), seen = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = w[I[t + e]], b = w[I[t + ((e + 1) % 3)]]; if (a === b) continue; const k = a < b ? a * n + b : b * n + a; seen.set(k, (seen.get(k) || 0) + 1); }
  let far = -Infinity; for (let i = 0; i < n; i++) far = Math.max(far, up * P[3 * i + 1]);
  const edge = new Set(); for (const [k, c] of seen) if (c === 1) for (const i of [Math.floor(k / n), k % n]) if (up * P[3 * i + 1] > far - 6) edge.add(i);
  return Array.from({ length: n }, (_, i) => i).filter((i) => edge.has(w[i]));
}
/** The light runs on over the join: just under it the cloth faces the way the piece above faces, and turns to its own way in 9 cm. */
function carryOn({ positions: P, normals: N, aoShade: S }, rim, len = 9, near = 3, up = 1) {
  for (let i = 0; i < P.length / 3; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2], a = N[3 * i], b = N[3 * i + 1], c = N[3 * i + 2]; let d = near * near, sum = 0, nx = 0, ny = 0, nz = 0, sh = 0, h0 = 0;
    // (the edge's points close by, each counting less with distance: beside a sharp fold the direction changes smoothly)
    for (const q of rim) {
      const h = up * (q[1] - y); if (h > len || h < -1) continue;
      const k = (q[0] - x) ** 2 + (q[2] - z) ** 2 - 0.02 * (a * q[3] + c * q[5]); if (k >= near * near || a * q[3] + b * q[4] + c * q[5] < 0.2) continue;
      const w = Math.exp(-k / 0.35); if (k < d) d = k; sum += w; nx += w * q[3]; ny += w * q[4]; nz += w * q[5]; sh += w * q[6]; h0 += w * h;
    }
    if (!(sum > 0)) continue;
    const k = Math.max(0, Math.min(1, 1 - h0 / sum / len)) ** 2 * (1 - Math.sqrt(Math.max(0, d)) / near), n = vec.unit([a * (1 - k) + (nx / sum) * k, b * (1 - k) + (ny / sum) * k, c * (1 - k) + (nz / sum) * k]); N.set(n, 3 * i); if (S) S[i] = S[i] * (1 - k) + (sh / sum) * k;
  }
}

let shapes = 0; // (each shaped cloth's own number: the stage keeps a piece only while it is the same cloth)
/** Which part of the body every point swings with (as prepareMotion names them), so the points `finer` adds swing too. */
function fieldOf(mesh) {
  const field = new Uint8Array(mesh.positions.length / 3), code = { skirt: 1, legR: 2, legL: 3, armR: 4, armL: 5, flap: 6 };
  for (const g of mesh.grids || []) field.fill(code[g.field] || 0, g.start, g.start + g.rows * (g.cols + 1)); for (const r of mesh.tris || []) field.fill(code[r.field] || 0, r.start, r.start + r.count);
  return field;
}
/**
 * Every triangle's outer side is the side its points face (a sliver turned over by the shaping would show the reverse).
 * Where cloth is folded sharply under, the points on the crease face the way of one side of it only: there the triangle keeps
 * the side the cloth gives it, or one half of each small square was turned over and the pleat's edge drew as a saw.
 */
function faced({ positions: P, normals: N, indices: I }) {
  for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2];
    const X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u, on = (o) => X * N[o] + Y * N[o + 1] + Z * N[o + 2], i = on(a), j = on(b), k = on(c);
    if (i + j + k < 0 && Math.max(i, j, k) < 0.5 * Math.hypot(X, Y, Z)) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; }
  }
}

/** The shade in the folds: where the cloth lies further in than the cloth a few centimetres round it. */
function foldShade({ positions: P, normals: N, indices: I }, was, deep, sleeve) {
  const n = P.length / 3, sum = new Float32Array(3 * n), count = new Uint16Array(n), out = new Float32Array(n); let Q = Float32Array.from(P);
  const id = new Map(), w = new Int32Array(n); for (let i = 0; i < n; i++) { const k = cube(Math.round(P[3 * i] * 50), Math.round(P[3 * i + 1] * 50), Math.round(P[3 * i + 2] * 50)); if (!id.has(k)) id.set(k, i); w[i] = id.get(k); }
  // (every neighbour counts once; a point on an open edge is smoothed along that edge only, so the edge is never drawn inwards)
  const use = new Map(), open = new Uint8Array(n), A = [], B = [];
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = w[I[t + e]], b = w[I[t + ((e + 1) % 3)]]; if (a !== b) { const k = a < b ? a * n + b : b * n + a; use.set(k, (use.get(k) || 0) + 1); } }
  for (const [k, c] of use) { const a = Math.floor(k / n), b = k % n; A.push(a); B.push(b); if (c === 1) open[a] = open[b] = 1; }
  const only = Uint8Array.from(use.values(), (c) => (c === 1 ? 1 : 0));
  for (let pass = 0; pass < 14; pass++) {
    sum.fill(0); count.fill(0);
    for (let e = 0; e < A.length; e++) { const a = A[e], b = B[e]; if (only[e] || !open[a]) { sum[3 * a] += Q[3 * b]; sum[3 * a + 1] += Q[3 * b + 1]; sum[3 * a + 2] += Q[3 * b + 2]; count[a]++; } if (only[e] || !open[b]) { sum[3 * b] += Q[3 * a]; sum[3 * b + 1] += Q[3 * a + 1]; sum[3 * b + 2] += Q[3 * a + 2]; count[b]++; } }
    for (let i = 0; i < n; i++) if (count[i]) for (let c = 0; c < 3; c++) Q[3 * i + c] = 0.4 * Q[3 * i + c] + (0.6 * sum[3 * i + c]) / count[i];
  }
  // (right at the armhole a sleeve lies flat: no fold is shaded there)
  const hop = new Float32Array(n).fill(sleeve ? 5 : 9); if (sleeve) { for (let i = 0; i < n; i++) if (open[i] && P[3 * i + 1] > 120) hop[i] = 0; for (let k = 0; k < 5; k++) for (let e = 0; e < A.length; e++) { const a = A[e], b = B[e]; if (hop[a] > hop[b] + 1) hop[a] = hop[b] + 1; if (hop[b] > hop[a] + 1) hop[b] = hop[a] + 1; } }
  for (let i = 0; i < n; i++) { const v = 3 * w[i], d = (Q[v] - P[v]) * N[3 * i] + (Q[v + 1] - P[v + 1]) * N[3 * i + 1] + (Q[v + 2] - P[v + 2]) * N[3 * i + 2]; out[i] = (was ? was[i] : 1) * (1 - 0.6 * deep * Math.min(1, hop[w[i]] / 5) * Math.max(0, Math.min(1, (d - 0.03) / 0.9)) ** 0.8); }
  // (an open edge is as light or dark as the cloth beside it, so no line shows where the next piece goes on)
  const by = new Float32Array(n), k = new Uint16Array(n); for (let e = 0; e < A.length; e++) { const a = A[e], b = B[e]; if (open[a] && !open[b]) { by[a] += out[b]; k[a]++; } else if (open[b] && !open[a]) { by[b] += out[a]; k[b]++; } }
  for (let i = 0; i < n; i++) if (k[w[i]]) out[i] = by[w[i]] / k[w[i]];
  return out;
}

/** Panels that meet share their edge exactly: one place and one direction for every point within half a millimetre (pair: the two legs of a pair stay two, however close they stand). */
function sewn(mesh, arm = false, pair = false) {
  const P = Float32Array.from(mesh.positions), N = Float32Array.from(mesh.normals), n = P.length / 3, S = 0.05, cells = new Map(), sets = [];
  for (let i = 0; i < n; i++) {
    // (cubes of twice the reach: the points near enough lie in at most two of them each way)
    const x = P[3 * i] / S / 2, y = P[3 * i + 1] / S / 2, z = P[3 * i + 2] / S / 2, cx = Math.floor(x - 0.5), cy = Math.floor(y - 0.5), cz = Math.floor(z - 0.5); let hit = null;
    for (let k = 0; k < 8 && !hit; k++) for (const g of cells.get(cube(cx + (k & 1), cy + ((k >> 1) & 1), cz + (k >> 2))) || []) { const j = g[0]; if (pair && P[3 * i] * P[3 * j] < 0) continue; if (Math.hypot(P[3 * i] - P[3 * j], P[3 * i + 1] - P[3 * j + 1], P[3 * i + 2] - P[3 * j + 2]) < S && N[3 * i] * N[3 * j] + N[3 * i + 1] * N[3 * j + 1] + N[3 * i + 2] * N[3 * j + 2] > 0.3) { hit = g; break; } }
    if (hit) hit.push(i); else { const g = [i], k = cube(Math.floor(x), Math.floor(y), Math.floor(z)); sets.push(g); if (cells.has(k)) cells.get(k).push(g); else cells.set(k, [g]); }
  }
  for (const g of sets) { if (g.length < 2) continue; const q = [0, 0, 0]; for (const i of g) for (let o = 0; o < 3; o++) q[o] += N[3 * i + o]; const u = vec.unit(q); for (const i of g) for (let o = 0; o < 3; o++) { N[3 * i + o] = u[o]; P[3 * i + o] = P[3 * g[0] + o]; } }
  // open edges that lie a few millimetres apart (the two halves of a sleeve) are closed: each point meets its nearest across the gap
  const I = mesh.indices, at = new Int32Array(n); sets.forEach((g, k) => { for (const i of g) at[i] = k; });
  const use = new Map(); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = at[I[t + e]], b = at[I[t + ((e + 1) % 3)]]; if (a !== b) { const k = a < b ? a * n + b : b * n + a; use.set(k, (use.get(k) || 0) + 1); } }
  const near = new Map(), par = Int32Array.from({ length: sets.length }, (_, i) => i), root = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (const [k, c] of use) { const a = Math.floor(k / n), b = k % n; if (c === 1) { near.set(a, (near.get(a) || new Set()).add(b)); near.set(b, (near.get(b) || new Set()).add(a)); } }
  const rim = [...near.keys()], p = (k) => sets[k][0], gap = (a, b) => Math.hypot(P[3 * p(a)] - P[3 * p(b)], P[3 * p(a) + 1] - P[3 * p(b) + 1], P[3 * p(a) + 2] - P[3 * p(b) + 2]), facing = (a, b) => N[3 * p(a)] * N[3 * p(b)] + N[3 * p(a) + 1] * N[3 * p(b) + 1] + N[3 * p(a) + 2] * N[3 * p(b) + 2];
  // (points a few steps apart along one edge are neighbours, not two sides of a gap; on a sleeve they are two sides when the way round is far longer than the gap: the tip of the opening over the shoulder)
  const apart = (a, b) => { const seen = new Map([[a, 0]]); let q = [a]; for (let d = 0; d < 4; d++) { const m = []; for (const x of q) for (const y of near.get(x) || []) if (!seen.has(y)) { seen.set(y, seen.get(x) + gap(x, y)); m.push(y); } q = m; } return !seen.has(b) || (arm && seen.get(b) > 3 * gap(a, b)); };
  const wide = arm ? 0.9 : 0.7, best = new Map(); for (const a of rim) { let w = null, l = wide; for (const b of rim) { if (a === b || Math.abs(P[3 * p(a) + 1] - P[3 * p(b) + 1]) > l || (pair && P[3 * p(a)] * P[3 * p(b)] < 0)) continue; const d = gap(a, b); if (d < l && facing(a, b) > 0.5 && apart(a, b)) { l = d; w = b; } } if (w !== null) best.set(a, w); }
  // (nearest pairs first, and never a chain: a run of points along the edge must not fall into one)
  const kin = new Map(), group = (r) => kin.get(r) || [r];
  for (const [a, b] of [...best].sort((u, v) => gap(...u) - gap(...v))) { const s = root(a), t = root(b); if (s === t || group(s).some((x) => group(t).some((y) => gap(x, y) > wide || (near.get(x) && near.get(x).has(y))))) continue; par[s] = t; kin.set(t, [...group(s), ...group(t)]); }
  const closed = new Map(); for (const a of best.keys()) { const k = root(a); if (!closed.has(k)) closed.set(k, new Set()); closed.get(k).add(a); closed.get(k).add(best.get(a)); }
  for (const g of closed.values()) { const all = [...g], q = [0, 0, 0], u = [0, 0, 0]; if (all.length > 4) continue; for (const k of all) for (let o = 0; o < 3; o++) { q[o] += P[3 * p(k) + o] / all.length; u[o] += N[3 * p(k) + o]; } const w = vec.unit(u); for (const k of all) for (const i of sets[k]) for (let o = 0; o < 3; o++) { P[3 * i + o] = q[o]; N[3 * i + o] = w[o]; } }
  return { ...mesh, positions: P, normals: N };
}

/** Under the arm the rows of a sleeve are pushed together at the armhole until they lie over one another: there they are set evenly again, from the edge to the first row with room (a copy). */
function evened(mesh) {
  const P = Float32Array.from(mesh.positions), N = Float32Array.from(mesh.normals);
  for (const g of mesh.grids || []) {
    if (!/^arm/.test(g.field || "") || g.rows < 16) continue; const w = g.cols + 1, at = (i, j) => 3 * (g.start + i * w + j), far = (i, j) => Math.hypot(...[0, 1, 2].map((o) => P[at(i, j) + o] - P[at(0, j) + o]));
    for (let j = 0; j < w; j++) {
      let m = 0; for (let i = 1; i < 12; i++) if (far(i, j) - far(i - 1, j) < 0.35) m = i; if (!m) continue; while (m < 14 && far(m, j) < 0.35 * m) m++; const a = at(0, j), b = at(m, j);
      for (let i = 1; i < m; i++) { const v = at(i, j), q = i / m, n = vec.unit([0, 1, 2].map((o) => N[a + o] * (1 - q) + N[b + o] * q)); for (let o = 0; o < 3; o++) { P[v + o] = P[a + o] * (1 - q) + P[b + o] * q; N[v + o] = n[o]; } }
    }
  }
  return { ...mesh, positions: P, normals: N };
}

/** The same cloth in four times as many triangles, rounded between its points, so soft folds draw without corners. */
function finer(mesh) {
  const { positions: P, normals: N, indices: I } = mesh, n = P.length / 3, mid = new Map(), J = new Uint32Array(I.length * 4), pairs = [];
  const half = (a, b) => { const k = a < b ? a * n + b : b * n + a; if (!mid.has(k)) { mid.set(k, n + pairs.length); pairs.push([a, b]); } return mid.get(k); };
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], ab = half(a, b), bc = half(b, c), ca = half(c, a); J.set([a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca], 4 * t); }
  const m = n + pairs.length, out = { ...mesh, indices: J, vertexCount: m };
  for (const [key, was] of Object.entries(mesh)) {
    if (!ArrayBuffer.isView(was) || key === "indices" || was.length % n || !was.length) continue; const w = was.length / n, A = new was.constructor(w * m); A.set(was);
    pairs.forEach(([a, b], i) => { for (let c = 0; c < w; c++) A[w * (n + i) + c] = was instanceof Float32Array ? (was[w * a + c] + was[w * b + c]) / 2 : key === "field" ? was[a] || was[b] : Math.min(was[w * a + c], was[w * b + c]); }); out[key] = A;
  }
  pairs.forEach(([a, b], i) => {
    const o = 3 * (n + i), q = vec.unit([out.normals[o], out.normals[o + 1], out.normals[o + 2]]); out.normals.set(q, o);
    const d = [0, 1, 2].map((c) => P[3 * b + c] - P[3 * a + c]), da = d[0] * N[3 * a] + d[1] * N[3 * a + 1] + d[2] * N[3 * a + 2], db = d[0] * N[3 * b] + d[1] * N[3 * b + 1] + d[2] * N[3 * b + 2];
    for (let c = 0; c < 3; c++) out.positions[o + c] += (db * N[3 * b + c] - da * N[3 * a + c]) / 8;
    // (rounded out, the inner side of one leg never comes over the middle: it would be shaped as the other leg)
    const xa = P[3 * a], xb = P[3 * b]; if (xa * xb > 0 && out.positions[o] * xa <= 0) out.positions[o] = Math.abs(xa) < Math.abs(xb) ? xa : xb;
  });
  if (Array.isArray(mesh.groups)) out.groups = mesh.groups.map((g) => ({ ...g, start: g.start * 4, count: g.count * 4 }));
  if (mesh.edgeBand) out.edgeBand = { ...mesh.edgeBand, start: mesh.edgeBand.start * 4, count: mesh.edgeBand.count * 4 };
  return out;
}

/** Per point: how far round the piece it is (turns, running on over the seam), and how far down it from the upper seam (cm) and up from its end. */
function turned(kind, { positions: P, indices: I }, kit) {
  const n = P.length / 3, A = new Float32Array(n), D = new Float32Array(n), U = new Float32Array(n), arm = kind === "sleeve", T = Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
    if (arm) { const f = kit.frames[x < 0 && kit.frames[1] ? 1 : 0], t = vec.dot(vec.sub([x, y, z], f.o), f.down), c = vec.add(f.o, f.down, t); A[i] = Math.atan2(z - c[2], (x - c[0]) * f.out[0] + (y - c[1]) * f.out[1]) / T; D[i] = t; U[i] = kit.t1 - t; }
    else { A[i] = Math.atan2(x, z + 0.8) / T; D[i] = -y; U[i] = y - kit.bottom; }
  }
  // walk over the cloth from point to point, so the count never jumps back inside a panel
  const next = Array.from({ length: n }, () => []); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) next[I[t + e]].push(I[t + ((e + 1) % 3)], I[t + ((e + 2) % 3)]);
  const done = new Uint8Array(n), order = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(A[a]) - Math.abs(A[b]));
  for (const s of order) { if (done[s]) continue; done[s] = 1; let q = [s]; while (q.length) { const m = []; for (const a of q) for (const b of next[a]) if (!done[b]) { done[b] = 1; const d = A[b] - A[a]; A[b] -= Math.round(d); m.push(b); } q = m; } }
  return { A, D, U };
}
/** A sleeve's cloth as one sheet: `round` cm of radius, so the surface never jumps between cap and tube. */
const rolled = ({ A, D }, round) => { const out = new Float32Array(2 * A.length); for (let i = 0; i < A.length; i++) { out[2 * i] = A[i] * Math.PI * 2 * round; out[2 * i + 1] = -D[i]; } return out; };

/**
 * Where the cloth is gathered, for its fine folds: per point, how far it is round the piece, how far down
 * from the seam (cm), and how strong the folds are there. recipe.gather: { top, end: cm the folds run from the
 * upper seam and up from the lower one; k: how strong; all: how much of it lies over the whole piece }.
 */
function gathered(kind, { positions: P }, { top = 0, end = 0, k = 1, all = 0 }, kit, { A, D, U }, id = "") {
  // (each design has its own stretch of the crease sheet, so no two show the same crease in the same place)
  let seed = 7; for (const c of id) seed = (seed * 31 + c.charCodeAt(0)) % 9973; const goX = (seed % 42), goY = (seed * 7) % 42;
  const n = P.length / 3, out = new Float32Array(3 * n), arm = kind === "sleeve";
  const lower = kind === "skirt-length" || kind === "trouser-leg"; // (a zip-on length: the folds run on from the waist, over the join)
  // (measured from the waistband, which dips on one side, and by the join from one level line, so both pieces agree)
  const fromWaist = (a, t) => { const h = lower ? 108 : kit.topAt ? kit.topAt(Math.atan2(Math.sin(a), Math.cos(a))) : kit.top; return 108 + t - (108 - h) * Math.max(0, 1 - (108 + t) / 34); };
  const near = (cm, len) => (len > 0 ? Math.max(0, 1 - Math.max(0, cm) / len) ** 1.25 : 0);
  for (let i = 0; i < n; i++) {
    const a = A[i] * Math.PI * 2, d = arm ? D[i] - (kit.capAt ? kit.capAt(Math.atan2(Math.cos(a), Math.sin(a))) : kit.t0) : fromWaist(a, D[i]);
    out[3 * i] = A[i] * (arm ? 42 : 126) + goX; out[3 * i + 1] = D[i] + goY; out[3 * i + 2] = d < -0.5 ? 0 : k * Math.min(1, Math.max(all, near(d, top), near(U[i], end)));
  }
  return out;
}

/** The print's own direction: { round: s } a circle skirt cut as s of a full circle, { straight: r } level round the body. */
function grained({ positions: P }, { round = 0, waist = 107.5, r0 = 11.5, straight = 0 }, { A }) {
  const n = P.length / 3, out = new Float32Array(2 * n);
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2] + 0.8, a = A[i] * Math.PI * 2;
    if (!round) { out[2 * i] = a * straight; out[2 * i + 1] = y; continue; }
    const rho = r0 / round + Math.hypot(Math.max(0, Math.hypot(x, z) - r0), waist - y); out[2 * i] = rho * Math.sin(a * round); out[2 * i + 1] = -rho * Math.cos(a * round);
  }
  return out;
}

/** Everything the recipe adds to a (shaped) piece: { art, pieces, coords }. */
export function dressing(mod, recipe, THREE) {
  const grade = mod.grade || null, real = mod.mesh; if (grade) mod = { ...mod, mesh: grade.flat(real) };
  const { positions, normals } = mod.mesh, kit = new Kit({ mod, positions, normals, THREE, seed: recipe.id.length * 7 + recipe.id.charCodeAt(0) });
  const own = (v) => (typeof v === "function" && v.length === 0 ? v() : v), art = own(recipe.art), out = { art: null, pieces: [], coords: null };
  if (art && (!art.parts || art.parts.includes(mod.kind))) {
    out.art = { ...artCanvas(art, kit), metal: art.metal || 0, relief: art.relief || 0, rough: art.rough ?? -1 };
    const C = out.coords = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      if (!out.art.arm) { C[i] = positions[i]; C[i + 1] = positions[i + 1]; C[i + 2] = positions[i + 2] + 0.8; continue; }
      const f = kit.frames[positions[i] < 0 && kit.frames[1] ? 1 : 0], d = vec.sub([positions[i], positions[i + 1], positions[i + 2]], f.o); C[i] = vec.dot(d, f.out); C[i + 1] = vec.dot(d, f.down); C[i + 2] = d[2];
    }
  }
  if (recipe.build) {
    const P = grade && positions.slice(), N = grade && normals.slice(); recipe.build(kit); out.pieces = kit.pieces();
    if (grade) {
      // (what the hand finish moved goes back to the figure on the stage; the rest of the cloth is left exactly as it was)
      const w = grade.worn({ positions, normals });
      for (let i = 0; i < P.length; i += 3) for (const [a, b, c, d] of [[positions, P, w.positions, real.positions], [normals, N, w.normals, real.normals]]) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) { d[i] = c[i]; d[i + 1] = c[i + 1]; d[i + 2] = c[i + 2]; }
      for (const p of out.pieces) p.pos = placed(p, grade);
    }
  }
  return out;
}

/** A trim carried back to the figure on the stage: a seam, a band or a panel goes with the cloth; a button, a bow or a buckle goes to its place and keeps its size. */
function placed(p, grade) {
  const w = grade.trim({ positions: Float32Array.from(p.pos), normals: Float32Array.from(p.nrm) }), out = w.positions, faces = w.normals;
  for (const [from, to, q] of p.held) { const at = grade.at(q); for (let i = 3 * from; i < 3 * to; i += 3) for (let o = 0; o < 3; o++) { out[i + o] = at[o] + p.pos[i + o] - q[o]; faces[i + o] = p.nrm[i + o]; } }
  p.nrm = faces; return out;
}

const cache = new Map();
/** A recipe's repeating print on this cloth colour (kept: a visitor goes back and forth between colours). */
export function printTexture(recipe, base, THREE, anisotropy) {
  const key = recipe.id + base; if (cache.has(key)) return cache.get(key);
  const t = new THREE.CanvasTexture(printCanvas(recipe.print, base)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
  t.repeat.set(1 / recipe.print.size[0], 1 / recipe.print.size[1]); cache.set(key, t); return t;
}
export function artTexture(art, THREE, anisotropy) {
  const t = new THREE.CanvasTexture(art.canvas); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = anisotropy; if (art.round) t.wrapS = THREE.RepeatWrapping; return t;
}
const mats = new Map();
/** The material for a trim, shared between garments. */
export function trimMaterial(m, THREE) {
  const key = JSON.stringify(m); if (mats.has(key)) return mats.get(key);
  const color = new THREE.Color(m.lace && typeof m.lace === "string" ? m.lace : m.color || "#ffffff"), mat = new THREE.MeshPhysicalMaterial({ color, roughness: m.rough ?? 0.6, metalness: m.metal || 0, side: THREE.DoubleSide, envMapIntensity: m.metal ? 1 : 0.8 });
  if (m.sheen) { mat.sheen = m.sheen; mat.sheenRoughness = 0.4; mat.sheenColor.copy(color).lerp(new THREE.Color("#ffffff"), 0.4); }
  if (m.coat) { mat.clearcoat = m.coat; mat.clearcoatRoughness = 0.2; }
  if (m.alpha) { mat.transparent = true; mat.opacity = m.alpha; }
  if (m.lace) { // soft-edged thread with its own relief: drawn after the cloth, back first
    const t = new THREE.CanvasTexture(laceCanvas("#ffffff", { ...m, pale: true })), b = new THREE.CanvasTexture(laceCanvas("#ffffff", m)); for (const q of [t, b]) { q.wrapS = THREE.RepeatWrapping; q.anisotropy = 8; } t.colorSpace = THREE.SRGBColorSpace;
    mat.map = t; mat.bumpMap = b; mat.bumpScale = 1.6; mat.transparent = true; mat.alphaTest = 0.12; mat.roughness = 0.8; mat.sheen = 0.3; mat.sheenRoughness = 0.6; mat.forceSinglePass = false;
    mat.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, map: t, alphaTest: 0.4 }); }
  mat.shadowSide = THREE.DoubleSide; mats.set(key, mat); return mat;
}

/** The nearest cloth point to every point of a trim, so trims swing with the cloth they are sewn to. */
export function anchorsOf(pos, cloth) {
  const cell = 2.5, key = (x, y, z) => cube(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell)), grid = new Map();
  for (let i = 0; i < cloth.length; i += 3) { const k = key(cloth[i], cloth[i + 1], cloth[i + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i / 3); }
  const out = new Int32Array(pos.length / 3); let last = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let best = -1, near = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const v of grid.get(key(x + dx * cell, y + dy * cell, z + dz * cell)) || []) { const d = (cloth[3 * v] - x) ** 2 + (cloth[3 * v + 1] - y) ** 2 + (cloth[3 * v + 2] - z) ** 2; if (d < near) { near = d; best = v; } }
    out[i / 3] = best < 0 ? last : (last = best);
  }
  return out;
}
