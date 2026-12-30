// The embroidery, sequins, beads and trims of a design (decoration.js), made for the stage: used only by
// preview3d.js. Surface work is drawn on a sheet laid over the whole piece, one half and its mirror image,
// so a design is symmetrical and never crosses a zip; its metal thread takes the light as metal does.
// Trims are made by the decoration kit (decor-kit.js), sewn along the piece's own edges.
//
// A place on a piece is (a, t): a from 0 to 1 is how far round it is, from the middle of the front to the middle
// of the back (on a sleeve or a leg from its outer side to its inner one), the same on both halves; t is
// how far down, cm. panelOf says how many cm one step of a and of t is at each place, so a flower
// drawn on a flared hem or a narrow waist is the same flower.
import { draw, dice, tone, lighter, darker, lerp, clamp, vec, resample, smooth } from "./decor-kit.js";
import { threadOf, shapesOf, SURFACE_WORKS } from "./decoration.js";

const { sin, cos, abs, min, max, hypot, floor, ceil, round, sqrt, atan2, sign, PI } = Math, TAU = PI * 2;
const SCALE = { small: 0.72, medium: 1, large: 1.45 };

// ---------------------------------------------------------------- the piece laid flat
const NA = 96;
/**
 * Where round a skirt each point lies, measured along the fabric and not by the angle seen from above: in a deep fold
 * much fabric lies at one angle, and work placed by angle would be pulled thin over the sides of the fold. Level cuts
 * through the piece give the fabric's length from the middle of the front to the middle of the back, on each side.
 */
function alongFabric(P, I, D, t0, H, level) {
  const NB = 180, RT = max(3, ceil(H / 3)), len = [0, 1].map(() => new Float32Array(NB * RT)), at = (j) => t0 + ((j + 0.5) / RT) * H, turn = (x, z) => atan2(abs(x), z + 0.8) / PI;
  for (let k = 0; k < I.length; k += 3) {
    const T = [I[k], I[k + 1], I[k + 2]], d = T.map((i) => D[i]), lo = min(...d), hi = max(...d); if (level(T[0])) continue;
    for (let j = max(0, ceil(((lo - t0) / H) * RT - 0.5)); j < RT && at(j) < hi; j++) {
      const c = []; for (let e = 0; e < 3; e++) { const a = d[e], b = d[(e + 1) % 3], y = at(j); if ((a <= y) === (b <= y)) continue; const q = (y - a) / (b - a), i = 3 * T[e], n = 3 * T[(e + 1) % 3]; c.push([lerp(P[i], P[n], q), lerp(P[i + 2], P[n + 2], q)]); }
      if (c.length < 2) continue;
      const [[x, z], [v, w]] = c, l = hypot(x - v, z - w), side = x + v < 0 ? 0 : 1, a = turn(x, z) * NB, b = turn(v, w) * NB, from = min(a, b), to = max(a, b), one = clamp(floor(from), 0, NB - 1), two = clamp(floor(to), 0, NB - 1);
      for (let f = one; f <= two; f++) len[side][j * NB + f] += one === two ? l : (l * (min(to, f + 1) - max(from, f))) / (to - from);
    }
  }
  // a wavy hem, or a slit, leaves gaps in a level cut: there the fabric is as long as in the nearest cut that has some
  for (const L of len) { const own = L.slice(); for (let f = 0; f < NB; f++) for (let j = 0; j < RT; j++) if (!own[j * NB + f]) for (let q = 1; q < RT; q++) { const v = own[(j - q) * NB + f] || own[(j + q) * NB + f]; if (v) { L[j * NB + f] = v; break; } } }
  const sums = len.map((L) => {
    // (evened out down the piece, and never quite nothing: a slit has no fabric in it)
    const S = new Float32Array((NB + 1) * RT); for (let j = 0; j < RT; j++) { const row = Array.from({ length: NB }, (_, f) => (L[max(0, j - 1) * NB + f] + 2 * L[j * NB + f] + L[min(RT - 1, j + 1) * NB + f]) / 4), mean = row.reduce((x, y) => x + y, 0) / NB; for (let f = 0; f < NB; f++) S[j * (NB + 1) + f + 1] = S[j * (NB + 1) + f] + max(row[f], mean * 0.12, 1e-4); }
    return S;
  });
  const down = (t) => { const y = clamp(((t - t0) / H) * RT - 0.5, 0, RT - 1.001), j = floor(y); return [j, y - j]; }, whole = (S, j) => S[j * (NB + 1) + NB];
  return {
    round(x, z, t) { const S = sums[x < 0 ? 0 : 1], [j, v] = down(t), y = clamp(turn(x, z) * NB, 0, NB - 1e-3), f = floor(y), get = (r) => lerp(S[r * (NB + 1) + f], S[r * (NB + 1) + f + 1], y - f) / whole(S, r); return clamp(lerp(get(j), get(j + 1), v)); },
    girth(t) { const [j, v] = down(t); return lerp(whole(sums[0], j) + whole(sums[1], j), whole(sums[0], j + 1) + whole(sums[1], j + 1), v) / 2; },
  };
}
export function panelOf(mod) {
  const { positions: P, normals: M, indices: I, frames: F } = mod.mesh, n = P.length / 3, A = new Float32Array(n), D = new Float32Array(n), R = new Float32Array(n), left = new Uint8Array(n), arm = mod.kind === "sleeve", leg = /^(trouser|shorts)/.test(mod.kind);
  let o = [20, 132, -1], e = [0.866, 0.5, 0]; if (arm && F && F[9] !== undefined) { o = [abs(F[0]), F[1], F[2]]; e = [abs(F[3]), F[4], 0]; }
  const out = vec.unit(e), down = vec.unit([out[1], -out[0], 0]), near = new Map();
  if (leg) for (let i = 0; i < n; i++) { const k = floor(P[3 * i + 1] / 4), x = abs(P[3 * i]), b = near.get(k) || near.set(k, [Infinity, -Infinity]).get(k); if (x < b[0]) b[0] = x; if (x > b[1]) b[1] = x; }
  const mid = (y) => { const at = (k) => { const b = near.get(k); return b ? (b[0] + b[1]) / 2 : null; }, u = y / 4 - 0.5, k = floor(u), p = at(k) ?? at(k + 1) ?? 9, q = at(k + 1) ?? p; return lerp(p, q, u - k); };
  for (let i = 0; i < n; i++) {
    const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; let u, w;
    if (arm) { const s = x < 0 ? -1 : 1, d = [s * x - o[0], y - o[1], z - o[2]]; u = vec.dot(d, out); w = abs(d[2]); left[i] = d[2] < 0; D[i] = vec.dot(d, down); }
    else if (leg) { u = abs(x) - mid(y); w = abs(z + 0.8); left[i] = z + 0.8 < 0; D[i] = -y; }
    else { u = z + 0.8; w = abs(x); left[i] = x < 0; D[i] = -y; }
    A[i] = atan2(w, u) / PI; R[i] = hypot(u, w);
  }
  const facing = (i) => (arm ? (P[3 * i] < 0 ? -M[3 * i] : M[3 * i]) * down[0] + M[3 * i + 1] * down[1] : M[3 * i + 1]);
  let t0 = Infinity, t1 = -Infinity; for (let i = 0; i < I.length; i++) { const t = D[I[i]]; if (t < t0) t0 = t; if (t > t1) t1 = t; }
  const skirt = /^skirt/.test(mod.kind) ? alongFabric(P, I, D, t0, max(1, t1 - t0), (i) => abs(facing(i)) > 0.8) : null;
  if (skirt) for (let i = 0; i < n; i++) A[i] = skirt.round(P[3 * i], P[3 * i + 2], D[i]);
  const H = max(1, t1 - t0), NT = max(4, ceil(H)), has = new Uint8Array(NA * NT);
  // how far from its middle line the piece lies, in fields of 1/24 round by about 3 cm down
  const RA = 24, RT = max(3, ceil(H / 3)), sum = new Float32Array(RA * RT), lean = new Float32Array(RA * RT), cnt = new Uint32Array(RA * RT);
  for (let i = 0; i < n; i++) { const k = min(RA - 1, floor(A[i] * RA)) * RT + clamp(floor(((D[i] - t0) / H) * RT), 0, RT - 1); sum[k] += R[i]; lean[k] += min(0.93, facing(i) ** 2); cnt[k]++; }
  const rows = Array.from({ length: RT }, (_, j) => { let s = 0, c = 0; for (let a = 0; a < RA; a++) { s += sum[a * RT + j]; c += cnt[a * RT + j]; } return c ? s / c : 0; }); for (let j = 0; j < RT; j++) if (!rows[j]) rows[j] = rows[j - 1] || rows.find(Boolean) || 10;
  let R0 = sum.map((s, k) => (cnt[k] ? s / cnt[k] : rows[k % RT]));
  for (let pass = 0; pass < 2; pass++) R0 = R0.map((v, k) => { const a = floor(k / RT), j = k % RT, g = (x, y) => R0[clamp(x, 0, RA - 1) * RT + clamp(y, 0, RT - 1)]; return (2 * v + g(a - 1, j) + g(a + 1, j) + g(a, j - 1) + g(a, j + 1)) / 6; });
  const steep = lean.map((v, k) => (cnt[k] ? 1 / sqrt(1 - v / cnt[k]) : 1));
  const field = (a, t, rad = R0) => { const x = clamp(a * RA - 0.5, 0, RA - 1.001), y = clamp(((t - t0) / H) * RT - 0.5, 0, RT - 1.001), i = floor(x), j = floor(y), g = (p, q) => rad[min(RA - 1, p) * RT + min(RT - 1, q)]; return lerp(lerp(g(i, j), g(i + 1, j), x - i), lerp(g(i, j + 1), g(i + 1, j + 1), x - i), y - j); };
  const pulled = (p, q, r) => {
    const at = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]], u = vec.sub(at(q), at(p)), v = vec.sub(at(r), at(p)), real = hypot(...vec.cross(u, v)), flat = abs((A[q] - A[p]) * (D[r] - D[p]) - (A[r] - A[p]) * (D[q] - D[p])), a = (A[p] + A[q] + A[r]) / 3, t = (D[p] + D[q] + D[r]) / 3, k = real / (flat * PI * field(a, t) * field(a, t, steep) || 1e-9); return k > 1.7 || k < 0.55;
  };
  for (let k = 0; k < I.length; k += 3) {
    const [p, q, r] = [I[k], I[k + 1], I[k + 2]]; if (abs(facing(p)) > (arm ? 0.6 : 0.8) || (arm && D[p] < t0 + 16 && pulled(p, q, r))) continue; const m = min(24, 1 + ceil(max(abs(A[p] - A[q]), abs(A[p] - A[r]), abs(A[q] - A[r])) * NA)), l = min(24, 1 + ceil(max(abs(D[p] - D[q]), abs(D[p] - D[r]), abs(D[q] - D[r])))), s = max(m, l);
    for (let x = 0; x <= s; x++) for (let y = 0; y <= s - x; y++) { const u = x / s, v = y / s, w = 1 - u - v; has[min(NA - 1, floor((A[p] * w + A[q] * u + A[r] * v) * NA)) * NT + clamp(floor(((D[p] * w + D[q] * u + D[r] * v - t0) / H) * NT), 0, NT - 1)] = 1; }
  }
  const row = (t) => floor(((t - t0) / H) * NT), there = (a, t) => { const j = row(t); return a >= 0 && a <= 1 && j >= 0 && j < NT && has[min(NA - 1, floor(a * NA)) * NT + j] === 1; };
  const rim = (from, step) => { const f = new Float32Array(NA); for (let a = 0; a < NA; a++) { let j = from; while (j >= 0 && j < NT && !has[a * NT + j]) j += step; f[a] = t0 + ((j + (step > 0 ? 0 : 1)) / NT) * H; } return (a) => { const x = clamp(a * NA - 0.5, 0, NA - 1.001), i = floor(x); return lerp(f[i], f[i + 1], x - i); }; };
  const sx = (a, t) => { if (skirt) return max(4, skirt.girth(t)); const r = field(a, t), d = (field(min(1, a + 0.02), t) - field(max(0, a - 0.02), t)) / 0.04; return max(4, hypot(PI * r, d)); }, sy = (a, t) => field(a, t, steep);
  let wide = 0; for (let t = t0; t <= t1; t += H / 12) { let w = 0; for (let k = 0; k < 24; k++) w += sx((k + 0.5) / 24, t) / 24; wide = max(wide, w); }
  let area = 0; for (let a = 0; a < NA; a += 2) for (let j = 0; j < NT; j++) if (has[a * NT + j]) { const t = t0 + ((j + 0.5) / NT) * H; area += (sx((a + 0.5) / NA, t) * 2 / NA) * sy((a + 0.5) / NA, t) * (H / NT); }
  const at = (p) => { let u, w, t; if (arm) { const s = p[0] < 0 ? -1 : 1, d = [s * p[0] - o[0], p[1] - o[1], p[2] - o[2]]; u = vec.dot(d, out); w = abs(d[2]); t = vec.dot(d, down); } else if (leg) { u = abs(p[0]) - mid(p[1]); w = abs(p[2] + 0.8); t = -p[1]; } else { u = p[2] + 0.8; w = abs(p[0]); t = -p[1]; } return [skirt ? skirt.round(p[0], p[2], t) : atan2(w, u) / PI, t]; };
  return { kind: mod.kind, A, D, left, t0, t1, H, sx, sy, there, top: rim(0, 1), low: rim(NT - 1, -1), wide, area, at, arm, leg };
}

// ---------------------------------------------------------------- how thread, sequins and beads fill a shape
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = max(2, round(w)); c.height = max(2, round(h)); return c; };
const trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
const boxOf = (pts) => { const x = pts.map((p) => p[0]), y = pts.map((p) => p[1]); return [min(...x), min(...y), max(...x), max(...y)]; };
// (a printed decoration is the same drawing in flat colour: no thread, no shine; set while one is drawn)
let FLAT = false;
function sequin(g, x, y, r, [m, d, l], k) { g.beginPath(); g.arc(x, y, r, 0, TAU); const G = g.createLinearGradient(x - r, y - r, x + r, y + r); G.addColorStop(0, k > 0.6 ? l : m); G.addColorStop(0.5, k > 0.3 ? m : tone(m, d, 0.6)); G.addColorStop(1, k > 0.75 ? m : d); g.fillStyle = G; g.fill(); g.strokeStyle = d; g.lineWidth = r * 0.12; g.stroke(); g.beginPath(); g.arc(x, y, r * 0.14, 0, TAU); g.fillStyle = d; g.fill(); }
function bead(g, x, y, r, [m, d, l]) { if (FLAT) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = m; g.fill(); return; } const G = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r); G.addColorStop(0, "#ffffff"); G.addColorStop(0.18, l); G.addColorStop(0.62, m); G.addColorStop(1, d); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = G; g.fill(); }
/** Fills an outline (cm) in the work's own way. way: {from: [x, y]} threads fan out from there, or {angle}. */
function fill(g, pts, cols, work, way = {}, gap = 0.1) {
  if (FLAT) { trace(g, pts); g.fillStyle = cols[0]; g.fill(); return; }
  if (work === "embroidery") return draw.sewn(g, pts, cols, { gap, rim: 0.5, core: 0.32, ...way });
  const [x0, y0, x1, y1] = boxOf(pts), r = dice(round(x0 * 97 + y1 * 31) + 11);
  g.save(); trace(g, pts); g.save(); g.clip();
  if (work === "sequins") { const q = 0.21, s = q * 1.55; g.fillStyle = cols[1]; g.fillRect(x0, y0, x1 - x0, y1 - y0); let k = 0; for (let y = y0; y < y1 + s; y += s * 0.8, k++) for (let x = x0 - (k & 1 ? s / 2 : 0); x < x1 + s; x += s) sequin(g, x, y, q, cols, r()); g.restore(); }
  else {
    g.fillStyle = tone(cols[0], cols[1], 0.55); g.globalAlpha = 0.55; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.globalAlpha = 1; const s = 0.42; let k = 0; for (let y = y0 + s / 2; y < y1; y += s * 0.88, k++) for (let x = x0 + (k & 1 ? s / 2 : 0); x < x1 + s; x += s) bead(g, x, y, 0.15, cols); g.restore();
    const ring = resample([...pts, pts[0]].map(([x, y]) => ({ p: [x, y, 0], n: [0, 0, 1] })), max(6, round(lengthOf2(pts) / 0.36))); for (const q of ring) bead(g, q.p[0], q.p[1], 0.19, cols);
  }
  g.restore();
}
const lengthOf2 = (pts) => pts.reduce((s, p, i) => s + hypot(p[0] - pts[(i || pts.length) - 1][0], p[1] - pts[(i || pts.length) - 1][1]), 0);
const circle = (x, y, r, n = 20) => Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * r, y + sin((i / n) * TAU) * r]);
const leafShape = (x, y, len, a, wide = 0.25, bend = 0.16) => { const P = (u, v) => { const w = v + bend * sin(u * PI); return [x + (cos(a) * u - sin(a) * w) * len, y + (sin(a) * u + cos(a) * w) * len]; }, side = (k) => Array.from({ length: 12 }, (_, i) => { const u = i / 11; return P(u, k * wide * sin(PI * u ** 0.8) ** 0.9); }); return { whole: [...side(1), ...side(-1).reverse()], halves: [1, -1].map((k) => [...Array.from({ length: 12 }, (_, i) => P(i / 11, 0)), ...side(k).reverse()]), vein: Array.from({ length: 12 }, (_, i) => P(i / 11, 0)) }; };

// ---------------------------------------------------------------- the motifs: each draws itself in cm round (0, 0), up is -y
const MOTIF = {
  leafy(g, L, s) { const f = leafShape(0, 0, L, 0); if (s.work === "embroidery") { f.halves.forEach((h, i) => fill(g, h, i ? [tone(s.leaf[0], s.leaf[1], 0.32), s.leaf[1], s.leaf[0]] : s.leaf, s.work, { angle: i ? -0.8 : 0.8 }, s.gap)); draw.path(g, f.vein, s.leaf[2], s.gap * 1.3); } else fill(g, f.whole, s.leaf, s.work); },
  petals(g, r, s, { n = 5, wide = 1.35, ruffle = 0.05, point = 0, turn = 0, heart = 0.2, inner = 0 } = {}) {
    for (let i = 0; i < n; i++) { const k = (i * 2) % n, a = turn - PI / 2 + (n % 2 ? k : i) / n * TAU; fill(g, draw.petal(0, 0, r, a, wide, { ruffle, point, seed: i + 1 }), s.bloom, s.work, { from: [0, 0], core: 0.42, seed: i + 5 }, s.gap); }
    if (inner) for (let i = 0; i < n; i++) fill(g, draw.petal(0, 0, r * inner, turn - PI / 2 + ((i + 0.5) / n) * TAU, wide, { ruffle, point, seed: i + 7 }), [s.bloom[2], s.bloom[0], lighter(s.bloom[2], 0.3)], s.work, { from: [0, 0], core: 0.4, seed: i + 9 }, s.gap);
    fill(g, circle(0, 0, r * heart), s.heart, s.work, { from: [0.01, 0] }, s.gap * 0.8); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; bead(g, cos(a) * r * heart * 1.05, sin(a) * r * heart * 1.05, max(0.09, r * 0.055), s.heart); }
  },
  /** A curl of thread that starts at (0, 0), runs along x and winds in, with a bead at its end; r: its half width. */
  curl(g, r, s) {
    const P = Array.from({ length: 46 }, (_, i) => { const u = i / 45, a = PI - u * TAU * 1.5, q = r * 0.95 * (1 - 0.8 * u ** 0.85); return [r * 0.95 + cos(a) * q, sin(a) * q * 0.96]; }), w = max(0.1, r * 0.11);
    if (s.work === "embroidery") for (const [c, k] of [[s.leaf[1], 1.35], [s.leaf[0], 0.9], [s.leaf[2], 0.3]]) for (let i = 1; i < P.length; i++) { g.strokeStyle = c; g.lineWidth = w * k * lerp(1.2, 0.75, i / 45); g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); }
    else P.forEach((p, i) => { if (i % 3 === 0) (s.work === "sequins" ? sequin(g, p[0], p[1], 0.16, s.leaf, (i % 7) / 7) : bead(g, p[0], p[1], 0.13, s.leaf)); });
    bead(g, ...P[45], w * 1.5, s.heart);
  },
  /** A closed flower seen from the side, its foot at the bottom. */
  bud(g, r, s) { for (const [a, l, c] of [[-0.5, 0.95, 1], [0.5, 0.95, 1], [0, 1.25, 0]]) fill(g, draw.petal(0, r * 0.75, r * 1.35 * l, -PI / 2 + a, 0.75, { point: 0.5, ruffle: 0.02, seed: 3 }), c ? [tone(s.bloom[0], s.bloom[1], 0.25), s.bloom[1], s.bloom[0]] : s.bloom, s.work, { from: [0, r * 0.75], core: 0.4 }, s.gap); for (const a of [-0.75, 0.75]) fill(g, leafShape(0, r * 0.85, r * 0.9, -PI / 2 + a, 0.2, a > 0 ? -0.2 : 0.2).whole, s.leaf, s.work, { angle: a }, s.gap); },
  rose(g, r, s) {
    const c = s.bloom, ring = (q, n, w, off, k) => { for (let i = 0; i < n; i++) fill(g, draw.petal(0, 0, r * q, off + (i / n) * TAU, w, { ruffle: 0.03, seed: i + k }), [tone(c[0], c[2], k * 0.12), tone(c[1], c[0], k * 0.08), c[2]], s.work, { from: [0, 0], core: 0.62, seed: k * 9 + i }, s.gap); };
    ring(1, 5, 1.75, -0.4, 1); ring(0.76, 5, 1.7, 0.25, 2); ring(0.54, 4, 1.9, 0.7, 3); ring(0.33, 3, 2.3, 0.2, 4); fill(g, circle(0, 0, r * 0.13), [c[1], darker(c[1], 0.3), c[0]], s.work, { angle: 0.5 }, s.gap * 0.8);
  },
  scroll(g, r, s) {
    const turn = Array.from({ length: 60 }, (_, i) => { const q = i / 59, a = PI / 2 + q * TAU * 1.55, k = r * (1 - 0.86 * q ** 0.8); return [cos(a) * k, sin(a) * k - r * 0.02]; }), w = (q) => r * lerp(0.26, 0.12, q), side = (k) => turn.map((p, i) => { const z = turn[min(59, i + 1)], y = turn[max(0, i - 1)], l = hypot(z[0] - y[0], z[1] - y[1]) || 1; return [p[0] - (z[1] - y[1]) / l * w(i / 59) * k * 0.5, p[1] + (z[0] - y[0]) / l * w(i / 59) * k * 0.5]; });
    const u = side(1), v = side(-1); for (let i = 0; i < 59; i += 3) { const j = min(59, i + 3); fill(g, [u[i], u[min(59, i + 1)], u[min(59, i + 2)], u[j], v[j], v[min(59, i + 2)], v[min(59, i + 1)], v[i]], s.leaf, s.work, { angle: atan2(turn[j][1] - turn[i][1], turn[j][0] - turn[i][0]) + 1.1, rim: 0.12 }, s.gap); }
    fill(g, circle(turn[59][0], turn[59][1], r * 0.17), s.heart, s.work, { from: turn[59] }, s.gap);
    for (const [q, l] of [[4, 0.62], [13, 0.55], [22, 0.42]]) { const p = turn[q], a = atan2(p[1], p[0]), f = leafShape(p[0], p[1], r * l, a + 0.55, 0.34, 0.28); if (s.work === "embroidery") f.halves.forEach((h, i) => fill(g, h, i ? [s.leaf[0], s.leaf[1], s.leaf[0]] : s.leaf, s.work, { angle: a + (i ? -0.3 : 1.4) }, s.gap)); else fill(g, f.whole, s.leaf, s.work); }
  },
  star(g, r, s, { n = 8, depth = 0.3 } = {}) { for (let i = 0; i < n; i++) { const a = -PI / 2 + (i / n) * TAU, q = r * (i % 2 && n > 5 ? 0.56 : 1), h = PI / n; for (const k of [1, -1]) fill(g, [[0, 0], [cos(a) * q, sin(a) * q], [cos(a + k * h) * r * depth, sin(a + k * h) * r * depth]], k > 0 ? s.bloom : [tone(s.bloom[0], s.bloom[1], 0.45), s.bloom[1], s.bloom[0]], s.work, { angle: a + k * 0.9, rim: 0.2 }, s.gap); } },
  moon(g, r, s) { const P = [], q = 0.62; for (let i = 0; i <= 26; i++) { const a = -PI * 0.68 + (i / 26) * PI * 1.36; P.push([-cos(a) * r, sin(a) * r]); } for (let i = 26; i >= 0; i--) { const a = -PI * 0.6 + (i / 26) * PI * 1.2; P.push([-cos(a) * r * q + r * 0.2, sin(a) * r * 0.835]); } fill(g, P, s.bloom, s.work, { from: [r * 0.55, 0], core: 0.7 }, s.gap); g.save(); g.translate(r * 0.42, 0); MOTIF.star(g, r * 0.36, { ...s, bloom: s.heart }); g.restore(); },
  sun(g, r, s) { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU - PI / 2, q = r * (i % 2 ? 0.74 : 1), w = i % 2 ? 0.1 : 0.13, m = r * 0.72; if (i % 2) fill(g, leafShape(cos(a) * r * 0.44, sin(a) * r * 0.44, q - r * 0.44, a, 0.17, 0.25).whole, s.bloom, s.work, { angle: a + 0.7 }, s.gap); else fill(g, [[cos(a - w) * r * 0.44, sin(a - w) * r * 0.44], [cos(a - w * 0.45) * m, sin(a - w * 0.45) * m], [cos(a) * q, sin(a) * q], [cos(a + w * 0.45) * m, sin(a + w * 0.45) * m], [cos(a + w) * r * 0.44, sin(a + w) * r * 0.44]], s.bloom, s.work, { angle: a + 1.2 }, s.gap); } fill(g, circle(0, 0, r * 0.38, 30), s.heart, s.work, { from: [0, 0], core: 0.7 }, s.gap); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; bead(g, cos(a) * r * 0.41, sin(a) * r * 0.41, r * 0.035, s.bloom); } },
  butterfly(g, r, s) { for (const k of [-1, 1]) { const w = (x, y, q, a, b, c) => fill(g, draw.petal(k * x, y, q, k > 0 ? a : PI - a, b, { ruffle: 0.03 }), c, s.work, { from: [0, y * 0.4], core: 0.45 }, s.gap); w(r * 0.05, 0.06 * r, r * 0.74, 0.72, 1.15, [tone(s.bloom[0], s.bloom[1], 0.2), s.bloom[1], s.bloom[2]]); w(r * 0.05, -0.05 * r, r, -0.6, 1.05, s.bloom); fill(g, circle(k * r * 0.6, -r * 0.42, r * 0.13), s.heart, s.work, { from: [k * r * 0.6, -r * 0.42] }, s.gap); fill(g, circle(k * r * 0.4, r * 0.34, r * 0.09), s.heart, s.work, { from: [k * r * 0.4, r * 0.34] }, s.gap); draw.path(g, [[0, -r * 0.3], [k * r * 0.1, -r * 0.62], [k * r * 0.26, -r * 0.78]], s.leaf[0], max(0.07, r * 0.03)); } fill(g, leafShape(0, -r * 0.42, r * 0.9, PI / 2, 0.09, 0).whole, s.leaf, s.work, { angle: 0.2 }, s.gap); },
  heart(g, r, s) { const P = Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * TAU; return [sin(t) ** 3 * r, -(13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) / 16 * r]; }); fill(g, P, s.bloom, s.work, { from: [0, -r * 0.2], core: 0.5 }, s.gap); },
  dot(g, r, s) { fill(g, circle(0, 0, r, 24), s.bloom, s.work, { from: [0, 0], core: 0.5 }, s.gap); },
  /** An open fan: two arcs and seven slim blades, the fabric showing between them. */
  fan(g, r, s) {
    const arc = (k, w) => { const P = Array.from({ length: 31 }, (_, i) => [cos(-PI + (i / 30) * PI) * r * k, sin(-PI + (i / 30) * PI) * r * k]); if (s.work === "embroidery") { draw.path(g, P, s.leaf[1], w * 1.35); draw.path(g, P, s.leaf[0], w); draw.path(g, P, s.leaf[2], w * 0.3); } else { const n = round(PI * r * k / 0.34); for (let i = 0; i <= n; i++) { const a = -PI + (i / n) * PI; (s.work === "sequins" ? sequin(g, cos(a) * r * k, sin(a) * r * k, 0.18, s.leaf, (i % 5) / 5) : bead(g, cos(a) * r * k, sin(a) * r * k, 0.155, s.leaf)); } } };
    arc(0.965, max(0.14, r * 0.05)); arc(0.8, max(0.1, r * 0.03)); arc(0.2, max(0.1, r * 0.03));
    for (let i = 0; i < 7; i++) { const a = -PI + ((i + 0.5) / 7) * PI, f = leafShape(cos(a) * r * 0.24, sin(a) * r * 0.24, r * 0.5, a, 0.13, 0).whole; if (s.work === "embroidery") fill(g, f, i % 2 ? s.bloom : s.leaf, s.work, { from: [0, 0], core: 0.35 }, s.gap); else for (let q = 0.28; q < 0.76; q += 0.33 / r) bead(g, cos(a) * r * q, sin(a) * r * q, 0.13 + 0.07 * sin((q - 0.28) * 6), i % 2 ? s.bloom : s.leaf); }
  },
  own(g, r, s) {
    const k = r / 50; g.save(); g.scale(k, k); g.translate(-50, -50);
    for (const [i, sh] of (shapesOf(s.own) || []).entries()) {
      const p = new Path2D(sh.d), c = sh.colour ? colours(sh.colour, s.base) : i % 2 && s.accented ? s.heart : s.bloom, gap = s.gap / k; g.lineCap = g.lineJoin = "round";
      if (sh.line) { g.strokeStyle = c[FLAT ? 0 : 1]; g.lineWidth = sh.line; g.stroke(p); if (FLAT) continue; g.strokeStyle = c[0]; g.lineWidth = sh.line * 0.72; g.stroke(p); g.save(); g.setLineDash([gap * 1.6, gap * 1.4]); g.strokeStyle = c[2]; g.lineWidth = sh.line * 0.34; g.stroke(p); g.restore(); continue; }
      if (FLAT) { g.fillStyle = c[0]; g.fill(p); continue; }
      g.save(); g.clip(p); g.fillStyle = tone(c[0], c[1], 0.45); g.fillRect(-10, -10, 120, 120); const a = 0.5 + i * 0.9, ca = cos(a), sa = sin(a), q = dice(i + 3);
      if (s.work === "embroidery") { g.lineWidth = gap * 1.05; for (let l = -75; l <= 75; l += gap) { const v = q(); g.strokeStyle = v < 0.22 ? tone(c[0], c[1], 0.35) : v > 0.72 ? tone(c[0], c[2], 0.6) : c[0]; g.beginPath(); g.moveTo(50 - sa * l - ca * 75, 50 + ca * l - sa * 75); g.lineTo(50 - sa * l + ca * 75, 50 + ca * l + sa * 75); g.stroke(); } }
      else { const d = (s.work === "sequins" ? 0.32 : 0.36) / k; let e = 0; for (let y = 0; y < 100 + d; y += d * 0.85, e++) for (let x = e & 1 ? d / 2 : 0; x < 100 + d; x += d) (s.work === "sequins" ? sequin(g, x, y, d * 0.62, c, q()) : bead(g, x, y, d * 0.42, c)); }
      g.restore(); g.strokeStyle = c[1]; g.globalAlpha = 0.6; g.lineWidth = gap * 1.1; g.stroke(p); g.globalAlpha = 1;
    }
    g.restore();
  },
};
// flower: the motif at the head of a stem; r: its size in cm; leaf: cm; gap: cm between flowers; stem: how the work grows
const KIND = {
  vine: { head: (g, r, s) => MOTIF.petals(g, r, s, { n: 5, wide: 1.2, point: 0.14, inner: 0.52 }), r: 1.5, leaf: 2, gap: 8.4, every: 0.95, stem: 0.2, curl: 6 },
  blossom: { head: (g, r, s) => MOTIF.petals(g, r, s, { n: 5, wide: 1.5, heart: 0.15, ruffle: 0.07 }), r: 2.2, leaf: 1.5, gap: 8.6, every: 1.9, stem: 0.24 },
  rose: { head: MOTIF.rose, r: 2.8, leaf: 2.4, gap: 11, every: 1.5, stem: 0.24, curl: 7 },
  leaf: { head: null, r: 1, leaf: 2.5, gap: 8, every: 0.95, stem: 0.2 },
  scroll: { mid: false, head: MOTIF.scroll, r: 2.7, leaf: 1.9, gap: 9.4, every: 1.5, stem: 0.3, curl: 2 },
  star: { head: (g, r, s) => MOTIF.star(g, r, s, { n: 8, depth: 0.36 }), r: 2.5, gap: 7, vary: 0.6 }, moon: { mid: false, head: MOTIF.moon, r: 2.1, gap: 8.4, vary: 0.25, also: MOTIF.star }, sun: { head: MOTIF.sun, r: 2.9, gap: 10.4, vary: 0.3 },
  butterfly: { head: MOTIF.butterfly, r: 3.3, gap: 10.4, vary: 0.3, tilt: 0.5 }, heart: { head: MOTIF.heart, r: 1.5, gap: 7, vary: 0.3, tilt: 0.15 }, dot: { head: MOTIF.dot, r: 0.75, gap: 4.4, vary: 0.35 },
  fan: { head: MOTIF.fan, r: 4.2 }, lattice: { head: (g, r, s) => MOTIF.star(g, r, s, { n: 4, depth: 0.32 }), r: 1.1 }, own: { mid: false, head: MOTIF.own, r: 4, gap: 12, vary: 0.15, tilt: 0.12 },
};

const colours = (id, base) => { const t = threadOf(id) || threadOf("gold"); if (t.main) return [t.main, t.deep, t.light]; const b = base || "#888888"; return [lighter(b, 0.2), darker(b, 0.25), lighter(b, 0.45)]; };

// ---------------------------------------------------------------- the sheet
class Sheet {
  constructor(panel, item, { base, seed = 1, budget }) {
    this.p = panel; this.item = item; this.k = SCALE[item.size] || 1; this.kind = KIND[item.motif] || KIND.vine; this.rand = dice(seed); this.taken = [];
    // (as fine as the budget of points allows, never finer than a thread needs)
    const { wide, H } = panel; this.px = min(34, 4096 / wide, 4096 / (H * 1.15), sqrt(budget / (wide * H * 1.15))); this.c = canvas(wide * this.px, H * this.px * 1.15); this.g = this.c.getContext("2d"); this.g.lineCap = this.g.lineJoin = "round";
    const main = colours(item.colour, base), two = item.accent ? colours(item.accent, base) : null;
    this.style = { work: item.work === "print" ? "embroidery" : item.work, gap: clamp(1.9 / this.px, 0.085, 0.2), leaf: main, bloom: two || main, heart: two ? main : [main[2], main[0], "#ffffff"], accented: !!two, own: item.draw, base }; this.stamps = new Map();
  }
  X(a) { return a * this.c.width; } Y(t) { return ((t - this.p.t0) / this.p.H) * this.c.height; }
  /** cm on the piece to points on the sheet at (a, t). */
  scale(a, t) { return [this.c.width / this.p.sx(a, t), this.c.height / this.p.H / this.p.sy(a, t)]; }
  /** Where [a, t] lies on the sheet, and how 1 cm across and 1 cm down the piece lie there: a canvas transform. */
  xy([a, t]) { return [this.X(a), this.Y(t)]; }
  local(a, t) { const [x, y] = this.scale(clamp(a), t); return [x, 0, 0, y, this.X(a), this.Y(t)]; }
  /** How many points 1 cm is across a line that runs [dx, dy] (points) at [a, t]. */
  across(a, t, dx, dy) { const [x, y] = this.scale(clamp(a), t); return hypot(x * dy, y * dx); }
  far([a, t], [b, u]) { const m = (a + b) / 2, n = (t + u) / 2; return hypot((a - b) * this.p.sx(m, n), (t - u) * this.p.sy(m, n)); }
  go([a, t], x, y) { return [a + x / this.p.sx(clamp(a), t), t + y / this.p.sy(clamp(a), t)]; }
  stamp(key, r, fn) { const id = `${key}|${r.toFixed(2)}`; if (!this.stamps.has(id)) { const q = this.px * 1.15, m = r * 1.3 + 0.3, c = canvas(2 * m * q, 2 * m * q), g = c.getContext("2d"); g.setTransform(q, 0, 0, q, m * q, m * q); g.lineCap = g.lineJoin = "round"; fn(g, r, this.style); this.stamps.set(id, { c, m }); } return this.stamps.get(id); }
  put(st, [a, t], angle = 0, k = 1, flip = 1, turn = 1) { const M = this.local(a, t), g = this.g, u = cos(angle) * k, v = sin(angle) * k; g.setTransform((M[0] * u + M[2] * v) * flip, (M[1] * u + M[3] * v) * flip, (M[2] * u - M[0] * v) * turn, (M[3] * u - M[1] * v) * turn, M[4], M[5]); g.drawImage(st.c, -st.m, -st.m, 2 * st.m, 2 * st.m); g.setTransform(1, 0, 0, 1, 0, 0); }
  free(q, r) { return this.taken.every(([p, s]) => abs(p[1] - q[1]) > r + s || this.far(p, q) > r + s); }
  take(q, r) { this.taken.push([q, r]); }
  /** True when a disc of r cm lies on the piece (with room to the middle line of the front and the back). */
  fits(q, r, open = false) { if (!open && (q[0] * this.p.sx(q[0], q[1]) < r || (1 - q[0]) * this.p.sx(q[0], q[1]) < r)) return false; for (const [x, y] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) { const [a, t] = this.go(q, x * r, y * r); if (!this.p.there(clamp(a, 0.002, 0.998), t)) return false; } return true; }
  /** A line of thread, sequins or beads through [a, t] points. */
  stem(path, w, cols = this.style.leaf) {
    const { g } = this, work = this.style.work, P = path.map((q) => this.xy(q));
    if (work !== "embroidery") { let left = 0; const step = work === "sequins" ? 0.3 : 0.34; for (let i = 1; i < path.length; i++) { const d = this.far(path[i - 1], path[i]); for (; left < d; left += step) { const u = left / d, q = [lerp(path[i - 1][0], path[i][0], u), lerp(path[i - 1][1], path[i][1], u)], M = this.local(...q); g.setTransform(...M); if (work === "sequins") sequin(g, 0, 0, 0.19, cols, this.rand()); else bead(g, 0, 0, 0.16, cols); g.setTransform(1, 0, 0, 1, 0, 0); } left -= d; } return; }
    const line = (c, k) => { g.strokeStyle = c; for (let i = 1; i < P.length; i++) { const d = [P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]], l = hypot(...d) || 1; const wide = typeof w === "function" ? w(i / (P.length - 1)) : w; g.lineWidth = max(1.2, wide * k * this.across(...path[i], d[0] / l, d[1] / l)); g.beginPath(); g.moveTo(...P[i - 1]); g.lineTo(...P[i]); g.stroke(); } };
    if (FLAT) return line(cols[0], 1);
    line(cols[1], 1.3); line(cols[0], 0.86); g.save(); g.setLineDash([this.px * 0.17, this.px * 0.15]); line(cols[2], 0.4); g.restore();
  }
  /** Places spread evenly, `gap(a, t)` cm apart (0: none there), the middle line of the front and the back among them. */
  spread(gap, r, { middle = true, tries = 26, among = null } = {}) {
    const { p } = this, all = [], least = max(2, this.kind.gap ? this.kind.gap * this.k * 0.6 : 3), n = min(9000, ceil((p.area / (least * least)) * tries)), grid = new Map(), cell = (q) => [floor(q[1] / 12)];
    const near = (q, d) => { const k = cell(q)[0]; for (let j = k - 1; j <= k + 1; j++) for (const o of grid.get(j) || []) if (this.far(o, q) < (o.d || d)) return true; return false; }, keep = (q) => { all.push(q); const k = cell(q)[0]; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(q); };
    for (const [q, d] of among || []) { const k = cell(q)[0]; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(Object.assign([...q], { d })); }
    if (middle) for (const a of p.middles || [0, 1]) for (let t = p.t1 - r - this.rand() * 3; t > p.t0 + r; ) { const d = gap(a, t); if (d && this.fits([a, t], r, true)) { keep([a, t]); t -= d * (0.95 + 0.2 * this.rand()); } else t -= 1; }
    for (let i = 0; i < n; i++) { const q = [this.rand(), lerp(p.t0, p.t1, this.rand())], d = gap(...q); if (!d || !this.fits(q, r)) continue; if (near(q, d)) continue; keep(q); }
    return all;
  }
}

/**
 * Stems that grow to every place from the edge they start at, each from the nearest stem already there: thick where
 * many branches leave it, thin at the tips, with small leaves on both sides, curls in the room between and a flower or
 * a bud at the head. places: [{q: [a, t], big}].
 */
function grow(s, places, { up = true, roots }) {
  const K = s.kind, k = s.k, L = K.leaf * k, R = K.r * k, sign = up ? 1 : -1, nodes = roots.map((q) => ({ q, dir: up ? -PI / 2 : PI / 2, from: null, root: true })), stems = [], ends = new Map();
  const rOf = (o) => (K.head ? R * (o.big ? 1 : 0.5) : L * 0.3); for (const o of places) s.take(o.q, rOf(o) * 0.86);
  for (const o of [...places].sort((a, b) => sign * (b.q[1] - a.q[1]))) {
    const q = o.q; let best = null, d = Infinity; for (const n of nodes) { if (abs(n.q[1] - q[1]) > d) continue; const ahead = sign * (q[1] - n.q[1]) > 1.5 ? 1.7 : 1, e = s.far(n.q, q) * ahead; if (e < d) { d = e; best = n; } }
    if (!best) continue; const len = s.far(best.q, q); if (len < 1) continue;
    const v = [(q[0] - best.q[0]) * s.p.sx(q[0], q[1]), (q[1] - best.q[1]) * s.p.sy(q[0], q[1])], to = atan2(v[1], v[0]); let off = to - best.dir; while (off > PI) off -= TAU; while (off < -PI) off += TAU;
    // (a stem leaves the one it grows from gently and swings round to its flower: an S, not a straight line)
    const bend = off || (s.rand() - 0.5), start = best.dir + clamp(off * 0.4, -0.95, 0.95), end = to + clamp(bend * 0.75, -1.15, 1.15), P1 = s.go(best.q, cos(start) * len * 0.42, sin(start) * len * 0.42), P2 = s.go(q, -cos(end) * len * 0.4, -sin(end) * len * 0.4), m = max(6, ceil(len / 0.35)), bow = min(len * 0.3, L * 0.75), path = [], me = { path, len, from: best.from, load: 1 };
    for (let i = 0; i <= m; i++) { const u = i / m, c = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3], w = [0, 1].map((x) => c[0] * best.q[x] + c[1] * P1[x] + c[2] * P2[x] + c[3] * q[x]); 
      // (never along the middle line, where its mirror image would cut every leaf in half: it bows out and back)
      const wide = s.p.sx(clamp(w[0]), w[1]), out = (x) => hypot(x * wide, bow * sin(PI * u)) / wide; w[0] = w[0] < 0.5 ? out(w[0]) : 1 - out(1 - w[0]); w[0] = clamp(w[0]); path.push(w); }
    stems.push(me); for (let g = me.from; g; g = g.from) g.load++; ends.set(o, end);
    for (let i = 3; i <= m; i += 3) { const a = path[i - 1], b = path[i]; nodes.push({ q: b, from: me, dir: atan2((b[1] - a[1]) * s.p.sy(...b), (b[0] - a[0]) * s.p.sx(...b)) }); }
  }
  const thick = (n) => K.stem * k * min(1.75, 0.62 + 0.26 * sqrt(n));
  for (const { path, load, from } of stems) s.stem(path, (u) => lerp(min(thick(load), from ? thick(from.load) : 9), thick(max(1, load * 0.5)), u));
  const sizes = [1, 0.78, 0.58, 0.42], leaf = sizes.map((q) => s.stamp("leaf", L * q, (g, r, st) => MOTIF.leafy(g, r, st))), curl = [2.1, 1.5, 1.05].map((q) => [q * k, s.stamp("curl", q * k, MOTIF.curl)]);
  const inside = (q, r) => q[0] * s.p.sx(clamp(q[0]), q[1]) > r && (1 - q[0]) * s.p.sx(clamp(q[0]), q[1]) > r && s.p.there(clamp(q[0], 0.002, 0.998), q[1]);
  for (const { path, len } of stems) {
    let side = s.rand() < 0.5 ? 1 : -1, next = K.every * k * 0.7, run = 0, count = 0;
    for (let i = 1; i < path.length; i++) {
      run += s.far(path[i - 1], path[i]); if (run < next || run > len - (K.head ? R * 0.55 : 0)) continue; next += K.every * k * (0.9 + 0.2 * s.rand()); side = -side; count++;
      const [a, t] = path[i], along = atan2((t - path[i - 1][1]) * s.p.sy(a, t), (a - path[i - 1][0]) * s.p.sx(a, t)), u = run / len;
      if (K.curl && count % K.curl === 0) { let done = false; for (const [r, st] of curl) { const dir = along + side * 1.15, c = s.go([a, t], cos(dir) * r * 1.05, sin(dir) * r * 1.05); if (!inside(c, r) || !s.free(c, r * 0.86)) continue; s.take(c, r * 0.86); s.put(st, [a, t], dir, 1, 1, side); done = true; break; } if (done) continue; }
      const dir = along + side * (0.62 + 0.2 * s.rand());
      for (let j = u > 0.6 ? 1 : 0; j < 4; j++) { const l = L * sizes[j], c = s.go([a, t], cos(dir) * l * 0.55, sin(dir) * l * 0.55), e = s.go([a, t], cos(dir) * l, sin(dir) * l); if (!inside(c, l * 0.2) || !inside(e, 0.12) || !s.free(c, l * 0.27)) continue; s.take(c, l * 0.27); s.put(leaf[j], [a, t], dir); break; }
    }
  }
  if (!K.head) { for (const o of places) if (inside(o.q, L * 0.3)) s.put(leaf[1], o.q, ends.get(o) ?? -PI / 2); return; }
  const heads = [1, 0.84].map((v, i) => s.stamp(`head${i}`, R * v, K.head)), bud = s.stamp("bud", R * 0.5, K.bud || MOTIF.bud); let n = 0;
  for (const o of places) { const on = o.q[0] === 0 || o.q[0] === 1, scroll = s.item.motif === "scroll"; if (o.big) s.put(heads[on ? 0 : n++ % 2], o.q, on ? 0 : scroll ? (s.rand() - 0.5) : s.rand() * TAU, 1, scroll && n % 2 ? -1 : 1); else s.put(bud, o.q, (ends.get(o) ?? -PI / 2) + PI / 2); }
}

const border = (d) => ["neckline", "waist", "hem", "cuff"].includes(d.place);
/** Draws one decoration on its sheet: {canvas} for the whole piece, or null when it has no place there. */
function compose(s, kit) {
  const { p, item, kind: K, k } = s, R = K.r * k, up = item.place !== "falling", oval = item.place === "front" || item.place === "back", side = item.place === "back" ? 1 : 0;
  let hi = 0, lo = 0, rx = 0; if (oval) { hi = s.high ?? p.top(abs(side - 0.01)); lo = p.low(abs(side - 0.01)); const tall = lo - hi; rx = min((p.kind === "bodice" ? 9.5 : 13) * k, p.sx(side, (hi + lo) / 2) * 0.42); const ry = min(tall / 2 - 0.6, rx * 1.35), c = (hi + lo) / 2 + (p.kind === "bodice" ? tall * 0.02 : 0); hi = c - ry; lo = c + ry; if (s.avoid) s.avoid.push({ side, t: c, r: (rx + ry) / 2 }); }
  if (border(item)) return along(s, kit);
  const near = (a, t) => !oval && (s.avoid || []).some((o) => hypot(abs(a - o.side) * p.sx(a, t), t - o.t) < o.r + R * 0.8);
  const Hh = p.H, share = (a, t) => { if (near(a, t)) return 2; if (oval) { const x = abs(a - side) * p.sx(a, t) / rx, y = (t - (hi + lo) / 2) / ((lo - hi) / 2); return hypot(x * (y > 0 ? 1 + 0.55 * y : 1), y) > 1 ? 2 : 0; } return along1(a, t); }, along1 = (a, t) => { const lo = p.low(a), hi = p.top(a), reach = clamp(Hh * 0.72, 16, 62); return item.place === "rising" ? (lo - t) / reach : item.place === "falling" ? (t - hi) / reach : 0; };
  if (item.motif === "fan" || item.motif === "lattice") {
    // rows of the same number all the way down: on a flared piece they open with it
    const round12 = (t) => { let w = 0; for (let i = 0; i < 12; i++) w += p.sx((i + 0.5) / 12, t) / 12; return w; }, w = round12(lerp(p.t0, p.t1, 0.35)), cell = item.motif === "fan" ? 8.6 * k : 7 * k, n = max(p.run ? 1 : 2, round(w / cell)), step = (w / n) * 1.25, full = p.bleed && item.place === "all-over";
    if (item.motif === "fan") {
      const g = s.g, big = w / n / 2, st = s.stamp("fan", big, K.head); let j = 0;
      for (let t = p.t0; t < p.t1 + 2 * big; j++) {
        for (let i = 0; i <= (full ? n + 1 : n); i++) { const a = (i + (j & 1 ? 0.5 : 0)) / n; if (a > (full ? 1.6 : 1.001)) continue; const q = p.sx(clamp(a, 0.02, 0.98), t) / n / 2; if (!full && share(clamp(a), t - q) > 1) continue; g.setTransform(...s.local(a, t)); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.arc(0, 0, q, PI, TAU); g.fill(); g.globalCompositeOperation = "source-over"; g.scale(q / big, min(1.25, q / big)); g.drawImage(st.c, -st.m, -st.m, 2 * st.m, 2 * st.m); g.setTransform(1, 0, 0, 1, 0, 0); }
        t += max(0.8, (round12(t) / n / 2) * 0.66);
      }
      return true;
    }
    for (const d of [1, -1]) for (let i = -30; i < n + 30; i++) { const path = []; for (let t = p.t0; t <= p.t1 + 1; t += 1) { const a = (i + d * (t - p.t0) / step) / n; if (a >= -0.05 && a <= (full ? 1.6 : 1.05) && (full || share(clamp(a), t) <= 1)) path.push([a, t]); } if (path.length > 1) s.stem(path, 0.2 * k); }
    let j = 0; const st = s.stamp("knot", R, K.head); for (let t = p.t0; t <= p.t1 + step; t += step / 2, j++) for (let i = 0; i <= n; i++) { const a = (i + (j & 1 ? 0.5 : 0)) / n; if (a <= 1 && share(a, t) <= 1) s.put(st, [a, t]); } return true;
  }
  const G = K.gap * k, gap = (a, t) => { const u = share(a, t); return u > 1 || u < -0.05 ? 0 : G * (1 + 1.5 * u * u); };
  if (K.stem) {
    const main = s.spread(gap, max(R, 1) * 0.92, { middle: K.mid !== false }), buds = s.spread((a, t) => gap(a, t) * 0.62, max(R * 0.6, 0.9), { middle: false, tries: 14, among: main.map((q) => [q, G * 0.6]) }), places = [...main.map((q) => ({ q, big: true })), ...buds.map((q) => ({ q, big: false }))], w = p.wide, count = max(1, round(w / (G * 1.7))), edge = up ? p.low : p.top;
    const roots = oval ? [[side, lo]] : Array.from({ length: count }, (_, i) => { const a = (i + 0.5) / count; return [a, edge(a) + (up ? 0.6 : -0.6)]; }); if (!places.length) return false; grow(s, places, { up, roots }); specks(s, 0.7, oval ? (a, t) => share(a, t) < 1 : (a, t) => !near(a, t)); return true;
  }
  const places = s.spread(gap, R * 0.8, { middle: K.mid !== false }), sizes = [1, 1 - K.vary * 0.55, 1 - K.vary].map((q, v) => s.stamp(`head${v}`, R * q, K.head)), other = K.also && s.stamp("also", R * 0.62, K.also); if (!places.length) return false;
  places.forEach((q, i) => { const u = share(...q), v = q[0] === 0 || q[0] === 1 ? 0 : i % 3, st = other && i % 2 ? other : sizes[v]; s.put(st, q, K.tilt && q[0] > 0 && q[0] < 1 ? (s.rand() - 0.5) * 2 * K.tilt : 0, item.place === "all-over" ? 1 : lerp(1.12, 0.62, clamp(u))); s.take(q, R); });
  specks(s, item.motif === "dot" ? 0 : 1, (a, t) => !near(a, t)); return true;
}
/** Small knots in the room that is left. */
function specks(s, much, within = null) { if (!much) return; const { p, k } = s, st = s.stamp("speck", 0.2 * sqrt(k), (g, r, q) => bead(g, 0, 0, r, q.leaf)), n = round((p.area / 9) * much / k); for (let i = 0; i < n; i++) { const q = [s.rand(), lerp(p.t0, p.t1, s.rand())]; const u = s.item.place === "rising" ? (p.low(q[0]) - q[1]) / clamp(p.H * 0.8, 16, 70) : s.item.place === "falling" ? (q[1] - p.top(q[0])) / clamp(p.H * 0.8, 16, 70) : 0; if ((within && !within(...q)) || u > s.rand() || !s.fits(q, 0.4) || !s.free(q, 0.75)) continue; s.take(q, 0.3); s.put(st, q); } }

/** The run of an edge on one half of the piece, from the middle of the front to the middle of the back, moved `inset` cm in from it: [{q: [a, t], d: cm along it}]. */
function edgeRun(kit, p, place, inset) {
  const name = place === "neckline" ? "neck" : place === "waist" ? "top" : place === "cuff" ? "cuff" : p.leg ? "hemRight" : "hem"; let pts = kit.edge(name, { smoothing: 4 }); if (pts.length < 8 && p.leg) pts = kit.edge("hem"); if (pts.length < 8) return [];
  const c = [0, 1, 2].map((o) => pts.reduce((v, q) => v + q.p[o], 0) / pts.length), n = pts.length, sum = p.arm ? 1 : 0;
  let run = pts.map((q, i) => { const T = vec.unit(vec.sub(pts[(i + 1) % n].p, pts[(i + n - 1) % n].p)); let v = vec.unit(vec.cross(q.n, T)); const away = place === "neckline" ? vec.sub(q.p, c) : place === "waist" ? [0, -1, 0] : p.arm ? kit.frames[0].down.map((x) => -x) : [0, 1, 0]; if (vec.dot(v, away) < 0) v = v.map((x) => -x); return { p: vec.add(q.p, v, inset), at: q.p, v, T }; });
  // the edge of a slit goes up one side of it and down the other: the line keeps its distance there too, in a clean corner at the hem and a bow over the top
  const bent = name.startsWith("hem") && !p.arm && run.reduce((s, q) => s + (abs(q.T[1]) > 0.8 ? 1 : 0), 0) > n * 0.06; if (bent) {
    const turn = pts.reduce((s, q, i) => s + sign(vec.cross(q.n, run[i].T)[1]), 0) < 0 ? -1 : 1, all = [];
    run = run.map((q, i) => { let v = q.v; if (abs(q.T[1]) > 0.8) v = vec.unit(vec.cross(pts[i].n, q.T)).map((x) => x * turn); return { ...q, v, p: vec.add(q.at, v, inset) }; });
    run.forEach((q, i) => { all.push(q); const z = run[(i + 1) % n], a = Math.acos(clamp(vec.dot(q.v, z.v), -1, 1)); for (let k = 1, m = floor(a / 0.18); k <= m && a < 2.8; k++) { const u = k / (m + 1), v = vec.unit(q.v.map((x, j) => lerp(x, z.v[j], u))), at = q.at.map((x, j) => lerp(x, z.at[j], u)); all.push({ at, v, p: vec.add(at, v, inset) }); } });
    run = all.filter((q) => !pts.some((z) => hypot(q.p[0] - z.p[0], q.p[1] - z.p[1], q.p[2] - z.p[2]) < inset * 0.9));
  }
  // one half of it: the longest unbroken run on the viewer's right (on a sleeve or a leg, the front half)
  const half = p.arm || p.leg ? (q) => q.at[2] - c[2] >= -0.05 : (q) => q.at[0] >= -0.05; const from = run.findIndex((q, i) => half(q) && !half(run[(i + run.length - 1) % run.length])); if (from > 0) run = [...run.slice(from), ...run.slice(0, from)]; run = run.filter(half);
  if (bent && inset > 4 && inset < 9) for (let k = 0; k < 14; k++) run = run.map((q, i) => (i && i < run.length - 1 ? { ...q, p: q.p.map((x, j) => (run[i - 1].p[j] + 2 * x + run[i + 1].p[j]) / 4) } : q)); // (a vine swings round the corner between slit and hem)
  let L = run.map((q) => ({ q: p.at(q.p), p: q.p })); if (L.length > 2 && L[0].q[0] > L[L.length - 1].q[0]) L.reverse(); let d = 0; L = L.map((q, i) => { if (i) d += hypot(...vec.sub(q.p, L[i - 1].p)); return { q: q.q, d }; }); return sum >= 0 ? L : [];
}
function along(s, kit) {
  const { p, item, kind: K, k } = s, wide = (item.place === "neckline" ? 4.2 : item.place === "hem" && !p.leg ? 8.5 : 5.2) * k, first = item.place === "hem" || item.place === "cuff" ? 1.3 : 1.1, run = (inset, stop) => (p.run ? p.run(item.place, inset, stop) : edgeRun(kit, p, item.place, inset)), line = run(first, 0.7), mid = run(first + 0.6 + wide / 2, 0.7 + wide * 0.36), far = run(first + 1.2 + wide, 0.7); if (mid.length < 4) return false;
  const total = mid[mid.length - 1].d, at = (L, d) => { let i = 1; while (i < L.length - 1 && L[i].d < d) i++; const a = L[i - 1], b = L[i], u = clamp((d - a.d) / (b.d - a.d || 1)); return [lerp(a.q[0], b.q[0], u), lerp(a.q[1], b.q[1], u)]; }, dir = (d) => { const a = at(mid, max(0, d - 0.6)), b = at(mid, min(total, d + 0.6)); return atan2((b[1] - a[1]) * p.sy(...a), (b[0] - a[0]) * p.sx(...a)); };
  s.stem(line.map((q) => q.q), 0.34 * sqrt(k)); if (item.place !== "neckline") s.stem(far.map((q) => q.q), 0.22 * sqrt(k));
  const st = (r) => s.stamp("head0", r, K.head), inward = item.place === "neckline" || item.place === "waist" ? 1 : -1;
  if (item.motif === "fan" || item.motif === "lattice") { const r = wide * 0.52, n = max(2, round(total / (2 * r))), q = st(r); for (let i = 0; i <= n; i++) { const d = (i / n) * total, a = at(mid, d), v = dir(d); s.put(q, s.go(a, -sin(v) * -inward * r * 0.4, cos(v) * -inward * r * 0.4), v + (inward > 0 ? PI : 0)); } return true; }
  if (K.stem) {
    const step = wide * (item.motif === "leaf" ? 1.5 : 1.75), n = max(1, round(total / step)), wave = (d) => { const v = dir(d), h = wide * 0.24 * cos((d / total) * n * PI); return s.go(at(mid, d), -sin(v) * h, cos(v) * h); }, path = Array.from({ length: max(8, ceil(total / 0.5)) + 1 }, (_, i, A = ceil(total / 0.5)) => wave((i / max(8, A)) * total));
    const heads = K.head ? Array.from({ length: n + 1 }, (_, i) => wave((i / n) * total)) : [], r = min(K.r * k, wide * 0.36); heads.forEach((q) => s.take(q, r * 0.9)); s.stem(path, K.stem * k);
    const L = min(K.leaf * k, wide * 0.46), leaf = s.stamp("leaf", L, (g, l, q) => MOTIF.leafy(g, l, q)); let side = 1, next = L * 0.4, run = 0;
    for (let i = 1; i < path.length; i++) { run += s.far(path[i - 1], path[i]); if (run < next) continue; next += K.every * k * 0.8; side = -side; const q = path[i], v = atan2((q[1] - path[i - 1][1]) * p.sy(...q), (q[0] - path[i - 1][0]) * p.sx(...q)) + side * 0.8, c = s.go(q, cos(v) * L * 0.55, sin(v) * L * 0.55); if (!s.free(c, L * 0.3) || !p.there(clamp(c[0], 0.002, 0.998), c[1])) continue; s.take(c, L * 0.3); s.put(leaf, q, v); }
    const q = K.head && st(r); heads.forEach((h, i) => s.put(q, h, i * 1.3, i % 2 ? 0.86 : 1)); return true;
  }
  const r = min(K.r * k, wide * 0.46), n = max(1, round(total / (r * 2.7))), q = st(r), dot = s.stamp("speck", 0.24 * sqrt(k), (g, l, z) => bead(g, 0, 0, l, z.leaf)); for (let i = 0; i <= n; i++) { const d = (i / n) * total; s.put(q, at(mid, d), item.place === "neckline" ? dir(d) : 0); if (i < n) for (const o of [-0.3, 0, 0.3]) s.put(dot, at(mid, d + (0.5 + o * 0.35) * total / n)); } return true;
}

/** How high the piece reaches on its middle line, front (z 1) or back (z -1): the point of a V neck. */
function headOf(kit, y0, y1, z) { for (let y = y1; y > y0; y -= 0.5) if (z > 0 ? kit.front(0, y) : kit.back(0, y)) return y - 0.4; return y1; }
/** One large motif on the front or the back: a sheet of its own, seen straight on. {canvas, box: [x0, x1, y0, y1], z} */
function placed(item, panel, mod, { base, kit, px = 26 }) {
  const { positions: P, normals: N, indices: I } = mod.mesh, z = item.place === "back" ? -1 : 1, k = SCALE[item.size] || 1, K = KIND[item.motif] || KIND.vine, arm = panel.arm;
  let y0 = Infinity, y1 = -Infinity, half = 0; if (arm) return null; for (let v = 0; v < I.length; v++) { const i = I[v]; if (N[3 * i + 2] * z < 0.35 || abs(P[3 * i]) > 1.6) continue; const y = P[3 * i + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; } y1 = headOf(kit, y0, y1, z); for (let v = 0; v < I.length; v++) { const i = I[v]; if (N[3 * i + 2] * z > 0.45) half = max(half, abs(P[3 * i])); }
  if (!(y1 > y0)) return null; const tall = y1 - y0, r = min((mod.kind === "bodice" ? 9 : 12) * k, half * 0.92, tall * 0.47), cy = mod.kind === "bodice" ? y0 + tall * 0.54 : y0 + tall * 0.5, m = r * 1.18, c = canvas(2 * m * px, 2 * m * px), g = c.getContext("2d"); g.setTransform(px, 0, 0, px, m * px, m * px); g.lineCap = g.lineJoin = "round";
  const main = colours(item.colour, base), two = item.accent ? colours(item.accent, base) : null, s = { work: item.work === "print" ? "embroidery" : item.work, gap: 0.085, leaf: main, bloom: two || main, heart: two ? main : [main[2], main[0], "#ffffff"], accented: !!two, own: item.draw, base };
  { const big = item.motif === "own" ? r : r * 0.72; K.head(g, big, s); if (item.motif !== "own") for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, q = r * (i % 2 ? 0.96 : 0.86); g.save(); g.translate(cos(a) * q, sin(a) * q); if (i % 2) bead(g, 0, 0, 0.24 * sqrt(k), s.leaf); else MOTIF.star(g, 0.62 * k, s); g.restore(); } }
  return { canvas: c, box: [-m, m, cy - m, cy + m], z };
}

/** compose, in thread or in flat printed colour. */
function drawn(s, kit) { FLAT = s.item.work === "print"; try { return compose(s, kit); } finally { FLAT = false; } }

/** A sheet for a flat pattern piece (artwork.js flatPanel): a place lies where the pattern has it, turned as the piece hangs there. */
class FlatSheet extends Sheet {
  constructor(panel, item, { base, seed, px }) {
    super(panel, item, { base, seed, budget: 4e4 });
    const [x0, y0, x1, y1] = panel.box; this.px = px; this.c = canvas((x1 - x0) * px, (y1 - y0) * px); this.g = this.c.getContext("2d"); this.g.lineCap = this.g.lineJoin = "round"; this.style.gap = clamp(1.9 / px, 0.085, 0.2);
  }
  local(a, t) { const [x, y, u, v] = this.p.flat(a, t), k = this.px; return [u * k, v * k, -v * k, u * k, (x - this.p.box[0]) * k, (y - this.p.box[1]) * k]; }
  xy([a, t]) { return this.local(a, t).slice(4); }
  across() { return this.px; }
}
/**
 * The surface work of one flat pattern piece at real size: one canvas for each decoration, px points to the cm, over panel.box.
 * Half of the piece is drawn and mirrored where the piece is the same on both sides of its middle line.
 */
export function flatwork(panel, items, { base = "#888888", px = 12 } = {}) {
  const out = [], avoid = [], one = (d) => d.place === "front" || d.place === "back";
  const work = items.filter((d) => SURFACE_WORKS.includes(d.work)), [x0, y0, x1, y1] = panel.box, X = (x) => (x - x0) * px, Y = (y) => (y - y0) * px;
  for (const [i, given] of [...work.filter(one), ...work.filter((d) => !one(d))].entries()) {
    // (a flat piece is a front or a back already: its one large motif sits on its own middle line)
    const item = one(given) ? { ...given, place: "front" } : given, K = KIND[item.motif] || KIND.vine, k = SCALE[item.size] || 1;
    const s = new FlatSheet(panel, item, { base, seed: 40 + i * 13 + panel.kind.length, px }), { g } = s;
    if (one(item) && !K.stem) {
      const hi = panel.top(0.01), lo = panel.low(0.01), tall = lo - hi, r = min((panel.kind === "bodice" ? 9 : 12) * k, panel.sx(0, (hi + lo) / 2) * 0.92, tall * 0.47), t = (hi + lo) / 2 - (panel.kind === "bodice" ? tall * 0.04 : 0); if (!(r > 1)) continue;
      g.setTransform(...s.local(0, t)); FLAT = item.work === "print"; const big = item.motif === "own" ? r : r * 0.72; K.head(g, big, s.style);
      if (item.motif !== "own") for (let q = 0; q < 22; q++) { const a = (q / 22) * TAU, d = r * (q % 2 ? 0.96 : 0.86); g.save(); g.translate(cos(a) * d, sin(a) * d); if (q % 2) bead(g, 0, 0, 0.24 * sqrt(k), s.style.leaf); else MOTIF.star(g, 0.62 * k, s.style); g.restore(); }
      FLAT = false; g.setTransform(1, 0, 0, 1, 0, 0); avoid.push({ side: 0, t, r }); out.push({ canvas: s.c, item: given, middle: true }); continue;
    }
    s.avoid = avoid; if (!drawn(s, null)) continue;
    const other = panel.twin && border(item) ? new FlatSheet(panel.twin, item, { base, seed: 40 + i * 13 + panel.kind.length, px }) : null; if (other) { other.avoid = avoid; drawn(other, null); }
    if (panel.mirror) { // the right half, and its mirror image on the left
      const c = canvas(s.c.width, s.c.height), h = c.getContext("2d"), m = X(panel.cx); h.save(); h.beginPath(); h.rect(m, 0, c.width - m, c.height); h.clip(); h.drawImage(s.c, 0, 0); h.restore(); h.save(); h.translate(2 * m, 0); h.scale(-1, 1); h.beginPath(); h.rect(m, 0, c.width, c.height); h.clip(); h.drawImage(other ? other.c : s.c, other ? m - (panel.cx - panel.twin.box[0]) * px : 0, 0); h.restore(); s.c = c;
    }
    // nothing runs into a seam or a dart
    const h = s.c.getContext("2d"), way = (pts, close = true) => { h.beginPath(); pts.forEach(([x, y], n) => (n ? h.lineTo(X(x), Y(y)) : h.moveTo(X(x), Y(y)))); if (close) h.closePath(); };
    h.globalCompositeOperation = "destination-in"; way(panel.shape); h.fill(); if (panel.bleed) { h.globalCompositeOperation = "source-over"; out.push({ canvas: s.c, item: given }); continue; } h.globalCompositeOperation = "destination-out"; h.lineWidth = 2 * panel.clear * px; h.lineJoin = "round"; for (const e of panel.seams) { way(e, false); h.stroke(); } for (const d of panel.darts) { way(d); h.fill(); h.lineWidth = 0.6 * px; h.stroke(); }
    h.globalCompositeOperation = "source-over"; out.push({ canvas: s.c, item: given, middle: item.place === "front" });
  }
  return out;
}

/**
 * The surface work of one piece: [{canvas, uv: Float32Array, indices, metal, item}] for preview3d.js to lay over
 * the cloth. mod: the piece as drawn; kit: a decoration kit for it (its edges); base: the fabric's
 * colour; budget: how many points a sheet may have.
 */
export function needlework(mod, decor, { kit, base = "#888888", budget = 5e6 } = {}) {
  const work = decor.filter((d) => SURFACE_WORKS.includes(d.work)); if (!work.length) return [];
  const panel = panelOf(mod), { positions: P, normals: N, indices: I } = mod.mesh, n = P.length / 3, out = [];
  // room kept clear round one large motif, so small ones never lie under it
  const avoid = [];
  const metal = (d) => { if (d.work === "print") return 0; const m = (id) => { const t = threadOf(id); return t && t.metal ? 1 : 0; }, a = m(d.colour), b = d.accent ? m(d.accent) : a; return (a + b) / 2; };
  const one = (d) => d.place === "front" || d.place === "back"; for (const [i, item] of [...work.filter(one), ...work.filter((d) => !one(d))].entries()) {
    if ((item.place === "front" || item.place === "back") && !(KIND[item.motif] || {}).stem) {
      FLAT = item.work === "print"; const got = placed(item, panel, mod, { base, kit }); FLAT = false; if (!got) continue;
      avoid.push({ side: got.z > 0 ? 0 : 1, t: -(got.box[2] + got.box[3]) / 2, r: (got.box[1] - got.box[0]) / 2.36 });
      const [x0, x1, y0, y1] = got.box, uv = new Float32Array(2 * n), idx = []; for (let v = 0; v < n; v++) { uv[2 * v] = ((P[3 * v] - x0) / (x1 - x0) - 0.5) * got.z + 0.5; uv[2 * v + 1] = (P[3 * v + 1] - y0) / (y1 - y0); }
      for (let t = 0; t < I.length; t += 3) { const T = [I[t], I[t + 1], I[t + 2]]; if (T.every((v) => N[3 * v + 2] * got.z > 0.05) && T.some((v) => uv[2 * v] > -0.02 && uv[2 * v] < 1.02 && uv[2 * v + 1] > -0.02 && uv[2 * v + 1] < 1.02)) idx.push(...T); }
      out.push({ canvas: got.canvas, uv, indices: Uint32Array.from(idx), metal: metal(item), item }); continue;
    }
    const s = new Sheet(panel, item, { base, seed: 40 + i * 13 + mod.kind.length, budget: budget / work.length }); if (item.place === "front" || item.place === "back") s.high = -headOf(kit, -panel.t1, -panel.t0, item.place === "back" ? -1 : 1);
    s.avoid = avoid; if (drawn(s, kit)) out.push({ canvas: s.c, ...laid(panel, n, I), metal: metal(item), item });
  }
  return out;
}
/**
 * Where each point of the piece lies on the sheet. The left half is the mirror image: it lies at -a, and the picture is
 * repeated mirrored (THREE.MirroredRepeatWrapping), so a flower on the middle line is whole whether or not the mesh has
 * a point there. A triangle across the middle of the back takes its left points at 2 - a, as points of its own:
 * from[i] is the point of the piece that point i is.
 */
function laid(p, n, I) {
  const u = Array.from({ length: n }, (_, i) => (p.left[i] ? -p.A[i] : p.A[i])), from = Array.from({ length: n }, (_, i) => i), indices = Uint32Array.from(I), over = new Map();
  for (let k = 0; k < I.length; k += 3) {
    const T = [I[k], I[k + 1], I[k + 2]], l = T.filter((i) => p.left[i]).length; if (!l || l === 3 || T.reduce((s, i) => s + p.A[i], 0) < 1.5) continue;
    for (let e = 0; e < 3; e++) { const i = T[e]; if (!p.left[i]) continue; if (!over.has(i)) { over.set(i, u.length); u.push(2 - p.A[i]); from.push(i); } indices[k + e] = over.get(i); }
  }
  const uv = new Float32Array(2 * u.length); for (let i = 0; i < u.length; i++) { uv[2 * i] = u[i]; uv[2 * i + 1] = 1 - (p.D[from[i]] - p.t0) / p.H; } return { uv, indices, from: Int32Array.from(from) };
}

// ---------------------------------------------------------------- trims
/** Sews a piece's trims with the decoration kit: a recipe's build(kit) for decor.js dressing. base: the fabric's colour. */
export function trims(decor, { base = "#888888" } = {}) {
  const list = decor.filter((d) => !SURFACE_WORKS.includes(d.work)); if (!list.length) return null;
  return (kit) => { for (const d of list) kit.eachArm(() => trim(kit, d, base)); };
}
function edgesFor(k, place) {
  if (k.part === "sleeve") return place === "cuff" || place === "edge" ? [k.edge("cuff")] : [];
  if (place === "neckline") return [k.edge("neck")]; if (place === "waist") return [k.edge("top")];
  if (k.part === "bodice") return [k.edge("hem")]; if (/^(trouser|shorts)/.test(k.part)) return [k.edge("hemRight"), k.edge("hemLeft")]; return [k.edge("hem")];
}
function trim(k, d, base) {
  const c = colours(d.colour, base), t = threadOf(d.colour) || {}, two = d.accent ? colours(d.accent, base) : null, q = SCALE[d.size] || 1, metal = !!t.metal, mat = metal ? { color: c[0], metal: 0.92, rough: 0.34 } : { color: c[0], rough: 0.55, sheen: 0.4 }, second = two ? { color: two[0], rough: 0.4, metal: (threadOf(d.accent) || {}).metal ? 0.9 : 0 } : mat;
  if (d.work === "buttons") {
    if (k.part === "sleeve") { for (let i = 0; i < 4; i++) k.button(k.armAround(200, k.t1 - 2 - i * 2.2 * q), 0.55 * q, mat, { dome: metal ? 0.6 : 0.4 }); return; }
    const hi = k.front(0, k.top - 1) ? k.top - 2 : Math.max(...Array.from({ length: 60 }, (_, i) => k.top - i).filter((y) => k.front(0, y)).slice(0, 1), k.bottom) - 1.6, n = max(3, round((hi - k.bottom - 2) / (5 * q))); for (let i = 0; i < n; i++) k.button(k.front(1.6, lerp(hi, k.bottom + 2, i / (n - 1))), 0.85 * q, mat, { dome: metal ? 0.6 : 0.4, holes: metal ? 0 : 4 }); return;
  }
  if (d.work === "bow") { const at = k.part === "sleeve" ? k.armAround(90, k.t1 - 3) : d.place === "back" ? k.back(0, k.top - 4) : d.place === "neckline" ? (() => { const e = k.edge("neck"); const low = e.filter((p) => p.p[2] > 0).reduce((a, b) => (!a || b.p[1] < a.p[1] ? b : a), null); return low && k.front(0, low.p[1] - 1.6); })() : k.front(0, k.top - 3); const high = k.part === "bodice"; k.bow(at, 4.6 * q, { ...mat, sheen: 0.5 }, { tails: high ? 1.9 : 1.1, width: 0.62, lift: high ? 0.3 : 0.9 }); return; }
  for (const e of edgesFor(k, d.place)) {
    if (e.length < 8) continue; const up = d.place === "waist" || d.place === "neckline" ? -1 : 1;
    if (d.work === "piping") k.cord(e, 0.2 * q, mat, { closed: true, lift: 0.05 });
    else if (d.work === "braid") { k.rope([...e, e[0]], 0.34 * q, mat, { turns: 0.75, lift: 0.22 }); }
    else if (d.work === "pearls") { const n = round(e.reduce((s, p, i) => s + hypot(...vec.sub(p.p, e[(i || e.length) - 1].p)), 0) / (0.95 * q)); for (const p of resample(e, n, true)) k.button(p, 0.42 * q, { color: c[0], rough: metal ? 0.25 : 0.22, metal: metal ? 0.9 : 0, coat: metal ? 0 : 0.7 }, { dome: 1, rim: false, lift: 0.02 }); }
    else if (d.work === "lace") k.frill(e, { depth: 6 * q, waves: 5, amp: 0.35, out: 0.22, mat: { lace: c[0], scallop: 3 }, closed: true, dir: up < 0 && d.place === "neckline" ? (p) => vec.unit(vec.sub(p.p, [0, p.p[1] + 12, 0])) : null });
    else if (d.work === "ruffle") k.frill(e, { depth: 5.5 * q, waves: 3.2, amp: 0.85, mat: d.colour === "tonal" ? "cloth" : second, closed: true });
    else if (d.work === "fringe") k.fringe([...e, e[0]], { len: 11 * q, gap: 0.42, width: 0.24, mat });
  }
}
export { smooth };
