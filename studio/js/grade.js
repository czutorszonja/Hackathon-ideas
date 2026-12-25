// Grading the finish of a marketplace design. Every finishing recipe (decor.js) counts its heights, widths
// and depths in centimetres on the sample figure. On any other figure the built piece is first laid out on
// the sample figure's places (hem to hem, seam to seam, waist to waist, side to side), finished there, and
// carried back. So a pleat, a crease or a fall of folds keeps its place on the body at every size and shape,
// and no fixed width can draw the cloth inside a fuller figure. On the sample figure nothing is changed.
import { mannequinProfile } from "./mannequin.js";
import { SPANS } from "./decor/spans.js";

/** The figure the recipes are written on (as js/standard.js has it). */
export const SAMPLE = Object.freeze({ bust: 87, waist: 65, hip: 93, hipDepth: 20, heightCm: 175 });
const SAME = ["bust", "underbust", "waist", "hip", "hipDepth", "heightCm", "upperArm", "thigh", "armLength", "seat", "tummy", "shoulders"];
const MARKS = ["kneeY", "crotchY", "hipY", "waistY", "bustY", "armpitY", "shoulderY", "neckBaseY"];
const CAP_FROM = 14.5; // (where the sample figure's armhole ends, cm from the middle)
const { min, max, abs, hypot, floor } = Math, clamp = (v, a, b) => min(b, max(a, v));

const samples = new Map();
/** The sample figure on a heel of this height. */
const sampleOf = (heelCm) => { const k = +heelCm || 0; if (!samples.has(k)) samples.set(k, mannequinProfile({ ...SAMPLE, heelCm: k })); return samples.get(k); };

/** How a piece lies on its figure: [lower end, upper end] (cm above the floor), or a sleeve's [length, its place x y z, its direction x y]. */
export function spanOf(mod) {
  const { positions: P, indices: I, frames: F } = mod.mesh, arm = mod.kind === "sleeve"; let lo = Infinity, hi = -Infinity;
  const o = arm ? armOf(F) : null;
  for (const i of I) { const t = arm ? (abs(P[3 * i]) - o[0]) * o[4] - (P[3 * i + 1] - o[1]) * o[3] : P[3 * i + 1]; if (t < lo) lo = t; if (t > hi) hi = t; }
  return arm ? [hi, ...o] : [lo, hi];
}
/** The arm's frame at the top of a sleeve: its place x y z and its outward direction x y (the viewer's right arm). */
const armOf = (F) => { const l = hypot(F[3], F[4]) || 1; return [abs(F[0]), F[1], F[2], abs(F[3]) / l, F[4] / l]; };

/** A curve given by its values every `step` cm from y0, read between them. */
const table = (y0, step, V) => { const n = V.length - 1; return (y) => { const v = clamp((y - y0) / step, 0, n), i = min(n - 1, floor(v)); return V[i] + (V[i + 1] - V[i]) * (v - i); }; };
const soft = (V, r) => { const S = new Float64Array(V.length + 1); V.forEach((v, i) => { S[i + 1] = S[i] + v; }); return V.map((_, i) => { const k = min(r, i, V.length - 1 - i); return (S[i + k + 1] - S[i - k]) / (2 * k + 1); }); };

const outlines = new WeakMap();
/** Half the width of the body and how far it reaches back and forward, by height. */
function outlineOf(p) {
  if (outlines.has(p)) return outlines.get(p);
  const lo = p.legRange[0] + 0.6, hi = p.torsoTopY - 0.6, n = Math.ceil(hi) * 2, at = (a) => table(0, 0.5, soft(soft(Array.from({ length: n + 1 }, (_, i) => p.radiusAt(clamp(i / 2, lo, hi), a)), 3), 3));
  const out = { side: at(0), front: at(Math.PI / 2), back: at(-Math.PI / 2) }; outlines.set(p, out); return out;
}
/** The same outline for a skirt: from the waist down it never comes in again, for a skirt hangs from the hip and not round the legs. */
function hanging(p) {
  const o = outlineOf(p), down = (f) => { const n = Math.ceil(p.waistY * 2), V = Array.from({ length: n + 1 }, (_, i) => f(i / 2)); for (let i = n - 1; i >= 0; i--) V[i] = max(V[i], V[i + 1]); const below = table(0, 0.5, soft(V, 4)); return (y) => (y < p.waistY - 4 ? below(y) : f(y)); };
  return o.hang || (o.hang = { side: down(o.side), front: down(o.front), back: down(o.back) });
}

/** For trousers: from the hip down how much wider the figure is than the sample changes evenly (the lowest line without a dip that lies over it), so a leg falls straight and does not follow the knee in and out. */
function falling(K, step, y0, hipY) {
  const top = min(K.length - 1, floor((hipY - y0) / step)), low = Math.ceil(-y0 / step), up = []; // (K: this figure's width over the sample's, every `step` cm from y0)
  for (let i = low; i <= top; i++) { while (up.length > 1) { const [a, b] = [up[up.length - 2], up[up.length - 1]]; if ((K[b] - K[a]) * (i - a) <= (K[i] - K[a]) * (b - a)) up.pop(); else break; } up.push(i); }
  for (let j = 1; j < up.length; j++) for (let i = up[j - 1]; i <= up[j]; i++) K[i] = max(K[i], K[up[j - 1]] + ((K[up[j]] - K[up[j - 1]]) * (i - up[j - 1])) / (up[j] - up[j - 1]));
}

/** A rising curve through [from, to] pairs that never turns back, as a table and its inverse. */
function rising(pairs, top) {
  const K = pairs, n = K.length, d = K.slice(1).map((b, i) => (b[1] - K[i][1]) / (b[0] - K[i][0])), m = K.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  const at = (y) => { if (y <= K[0][0]) return K[0][1] + (y - K[0][0]) * d[0]; if (y >= K[n - 1][0]) return K[n - 1][1] + (y - K[n - 1][0]) * d[n - 2]; let i = 0; while (y > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (y - K[i][0]) / h, a = t * t * (3 - 2 * t); return K[i][1] * (1 - a) + K[i + 1][1] * a + h * (t * (1 - t) ** 2 * m[i] - t * t * (1 - t) * m[i + 1]); };
  const y0 = -10, step = 0.25, V = Float64Array.from({ length: Math.ceil((top - y0) / step) + 1 }, (_, i) => at(y0 + i * step)), to = table(y0, step, V);
  const from = (v) => { let a = 0, b = V.length - 1; if (v <= V[0]) return y0; if (v >= V[b]) return y0 + b * step; while (b - a > 1) { const c = (a + b) >> 1; if (V[c] <= v) a = c; else b = c; } return y0 + step * (a + (v - V[a]) / (V[b] - V[a])); };
  return { to, from };
}

/** Points (and the way they face) through a map; the facing follows the cloth as the map bends it. */
function carry(P, N, go, e = 0.05) {
  const Q = new Float32Array(P.length), M = N ? new Float32Array(P.length) : undefined;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2], q = go(x, y, z); Q[i] = q[0]; Q[i + 1] = q[1]; Q[i + 2] = q[2]; if (!N) continue;
    const a = go(x + e, y, z), b = go(x, y + e, z), c = go(x, y, z + e), ax = a[0] - q[0], ay = a[1] - q[1], az = a[2] - q[2], bx = b[0] - q[0], by = b[1] - q[1], bz = b[2] - q[2], cx = c[0] - q[0], cy = c[1] - q[1], cz = c[2] - q[2], u = N[i], v = N[i + 1], w = N[i + 2];
    const X = (by * cz - bz * cy) * u + (cy * az - cz * ay) * v + (ay * bz - az * by) * w, Y = (bz * cx - bx * cz) * u + (cz * ax - cx * az) * v + (az * bx - ax * bz) * w, Z = (bx * cy - by * cx) * u + (cx * ay - cy * ax) * v + (ax * by - ay * bx) * w, l = hypot(X, Y, Z), was = hypot(u, v, w);
    if (l > 1e-12) { M[i] = (X / l) * was; M[i + 1] = (Y / l) * was; M[i + 2] = (Z / l) * was; } else { M[i] = u; M[i + 1] = v; M[i + 2] = w; }
  }
  return { positions: Q, normals: M };
}

/** Body pieces: heights by the landmarks and the piece's own hem and seam, widths and depths by the body's outline (`skirt`: a skirt, and what hangs from the hem of a top, falls from the hip and the belly and does not follow the legs in). */
function trunk(p, p0, ends, skirt) {
  const own = ends.filter(([a, b]) => a > 1 && b > 1).sort((a, b) => a[0] - b[0]), marks = [[0, 0], ...MARKS.map((k) => [p[k], p0[k]]).filter(([a, b]) => !own.some(([c, d]) => abs(a - c) < 5 || abs(b - d) < 5 || (a - c) * (b - d) <= 0))];
  const pairs = [...marks, ...own].sort((a, b) => a[0] - b[0]).filter((r, i, all) => !i || (r[0] - all[i - 1][0] > 0.5 && r[1] - all[i - 1][1] > 0.5));
  const h = rising(pairs, max(p.heightCm, 60) + 10), A = (skirt ? hanging : outlineOf)(p), B = (skirt ? hanging : outlineOf)(p0), step = 0.25, n = Math.ceil((p.heightCm + 20) / step), rx = [], rz = [], sh = [];
  for (let i = 0; i <= n; i++) { const y = -10 + i * step, y0 = h.to(y), d = A.front(y) + A.back(y), d0 = B.front(y0) + B.back(y0), k = d > 1 && d0 > 1 ? d0 / d : 1; rx.push(A.side(y) > 1 && B.side(y0) > 1 ? B.side(y0) / A.side(y) : 1); rz.push(k); sh.push((B.front(y0) - B.back(y0)) / 2 - (k * (A.front(y) - A.back(y))) / 2); }
  if (!skirt) for (const V of [rx, rz]) { const K = V.map((v) => 1 / v); falling(K, step, -10, p.hipY); K.forEach((v, i) => { V[i] = 1 / v; }); }
  const X = table(-10, step, soft(rx, 8)), Z = table(-10, step, soft(rz, 8)), S = table(-10, step, soft(sh, 8));
  return { to: (x, y, z) => [x * X(y), h.to(y), z * Z(y) + S(y)], from: (x, y, z) => { const v = h.from(y); return [x / X(v), v, (z - S(v)) / Z(v)]; } };
}

/** A trim on a top, where it goes out over the arm (a cap sleeve): as far off this figure's arm as it was off the sample's, straight out from the arm, and never under its skin. */
function overArm(p, p0, g) {
  const F = p.shoulderField, F0 = p0.shoulderField, e = 0.4; if (!F || !F0) return g.from;
  const least = 0.25 + clamp(((p.params.upperArm / p.params.heightCm) * 175) / 28 - 1, 0, 0.6) * 0.85; // (the drawn shoulder's top is a little fuller than the arm it is measured by)
  return (x, y, z) => {
    const q = g.from(x, y, z), a = clamp((abs(x) - CAP_FROM) / 3.5, 0, 1), w = a * a * (3 - 2 * a) * clamp((y - p0.armpitY + 5) / 4, 0, 1); if (!(w > 0)) return q;
    const n = [0, 1, 2].map((o) => { const u = q.slice(), v = q.slice(); u[o] += e; v[o] -= e; return F.arm(u) - F.arm(v); }), l = hypot(...n) || 1, d = F.arm(q);
    // (its layers keep their order over the skin)
    let off = d + w * (F0.arm([x, y, z]) - d); if (off < least + 0.35) off += min(1, 4 * w) * (least + 0.35 * Math.exp((max(off, -3) - least - 0.35) / 0.35) - off);
    const k = (off - d) / l; return [q[0] + n[0] * k, q[1] + n[1] * k, q[2] + n[2] * k];
  };
}

/** Sleeves: lengths by the sleeve's own length, thickness by the arm's, along each arm. */
function arm(p, p0, span, span0) {
  const k = span0[0] / span[0], side = (q, s) => { const [, ox, oy, oz, ex, ey] = s, t0 = q.armParamOf([ox, oy, oz]), n = 200, a = [], z = [], r = []; for (let i = 0; i <= n; i++) { const f = q.armAt(t0 + i / 2 - 15); a.push((f.c[0] - ox) * ex + (f.c[1] - oy) * ey); z.push(f.c[2] - oz); r.push((f.a + f.b) / 2); } const c = (V) => table(-15, 0.5, soft(V, 3)); return { ox, oy, oz, ex, ey, a: c(a), z: c(z), r: c(r) }; };
  const A = side(p, span), B = side(p0, span0);
  const go = (F, G, len, x, y, z) => { const s = x < 0 ? -1 : 1, dx = x * s - F.ox, dy = y - F.oy, a = dx * F.ex + dy * F.ey, t = dx * F.ey - dy * F.ex, v = t * len, q = G.r(v) / F.r(t), b = G.a(v) + (a - F.a(t)) * q, c = G.z(v) + (z - F.oz - F.z(t)) * q; return [s * (G.ox + b * G.ex + v * G.ey), G.oy + b * G.ey - v * G.ex, G.oz + c]; };
  const size = (F, G, len, x, y) => { const s = x < 0 ? -1 : 1, t = (x * s - F.ox) * F.ey - (y - F.oy) * F.ex; return G.r(t * len) / F.r(t); };
  return { to: (x, y, z) => go(A, B, k, x, y, z), from: (x, y, z) => go(B, A, 1 / k, x, y, z), sizeTo: (x, y) => size(A, B, k, x, y), sizeFrom: (x, y) => size(B, A, 1 / k, x, y) };
}

/** A mesh, a trim or any points and facings through the map; a sleeve's own arm frames go with it. */
function through(m, go, size, step) {
  const out = { ...m, ...carry(m.positions, m.normals, go, step) }; if (!out.normals) delete out.normals;
  if (size && m.frames) { const F = out.frames = Float32Array.from(m.frames); for (let o = 0; o < F.length; o += 11) { if (!(abs(F[o]) < 1e6)) continue; const k = size(F[o], F[o + 1]), q = go(F[o], F[o + 1], F[o + 2]); F[o] = q[0]; F[o + 1] = q[1]; F[o + 2] = q[2]; F[o + 9] *= k; F[o + 10] *= k; } }
  return out;
}

/**
 * The grade of a design on this figure: null on the sample figure, else (id, parts) => the design's own grade.
 * parts: [[part number, built module], ...], every piece of the design in the outfit.
 */
export function gradeOf(profile) {
  if (!profile || !profile.legRange || typeof profile.radiusAt !== "function") return null;
  const p0 = sampleOf(profile.params && profile.params.heelCm), a = profile.params || {}, b = p0.params;
  if (!profile.fromScan && SAME.every((k) => abs((+a[k] || 0) - (+b[k] || 0)) < 0.05)) return null;
  const figure = SAME.map((k) => (+a[k] || 0).toFixed(1)).join(",");
  return (id, parts, own = null) => {
    const spans = own || SPANS[id]; if (!spans) return null;
    const body = parts.filter(([n, m]) => m.kind !== "sleeve" && m.kind !== "bodice" && spans[n]), ends = [];
    for (const [n, m] of body) { const [lo, hi] = spanOf(m); ends.push([lo, spans[n][0]]); if (!/-base$/.test(m.kind) && !body.some(([, q]) => /-base$/.test(q.kind))) ends.push([hi, spans[n][1]]); }
    let whole = null; const arms = new Map(); for (const [n, m] of parts) if (m.kind === "sleeve" && spans[n]) arms.set(n, m);
    const of = (n) => { if (arms.has(n)) { const m = arms.get(n); if (Array.isArray(m)) return m[0]; const g = arm(profile, p0, spanOf(m), spans[n]); arms.set(n, [g]); return g; } return whole || (whole = trunk(profile, p0, ends, !body.length || body.some(([, m]) => /^skirt/.test(m.kind)))); };
    return {
      key: `${figure}:${ends.map((e) => e[0].toFixed(1)).join(",")}`,
      /** How one part goes over to the sample figure (flat) and back to this one (worn; trim: what is sewn on it, at: one place). */
      part(n) {
        const g = of(n), top = parts.some(([k, m]) => k === n && m.kind === "bodice"), trim = top ? overArm(profile, p0, g) : g.from;
        return { flat: (m) => through(m, g.to, g.sizeTo), worn: (m) => through(m, g.from, g.sizeFrom), trim: (m) => through(m, trim, g.sizeFrom, top ? 0.4 : undefined), at: (p) => trim(p[0], p[1], p[2]) };
      },
    };
  };
}
