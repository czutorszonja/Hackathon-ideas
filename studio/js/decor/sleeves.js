// Decoration for the marketplace sleeves (see decor-kit.js for the tools and the coordinates).
// Most of these work in "sleeve space" (bottom of the file): s = cm down the arm along its own bent
// middle line, from the underarm; deg = round the arm (0 front, 90 outside, 180 back, 270 next to the body).
import { draw, darker, lighter, tone, dice, vec, lerp, clamp, ease } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, round, sqrt, atan2, exp, PI } = Math, TAU = PI * 2;
const PEARL = { color: "#f3ead9", rough: 0.22, coat: 0.6, sheen: 0.3 };

export const sleeves = {
  // Vesper: a plum brocade bishop, full to the wrist
  vesper: { cloth: "brocade", deep: 1.3, shape: [billow({ to: 45.5, add: 8.8, peak: 0.66, folds: 14, ends: 16, deep: 3.1, over: 2.4, swags: 4, seed: 11 })], gather: { top: 9, end: 12, k: 0.8 },
    print: { size: [15, 19], px: 46, draw: (g, w, h, base) => arabesque(g, w, h, { figure: tone(base, "#1d0a1c", 0.42), line: tone(base, "#e6b6d6", 0.24), vein: tone(base, "#1d0a1c", 0.2) }) }, build: (k) => k.eachArm(() => cuff(k, 45)) },
  // Soufflé: champagne satin, blown up over a long cuff with pearl buttons
  souffle: { cloth: "satin", deep: 1.3, shape: [billow({ to: 38, add: 9.8, peak: 0.62, folds: 13, ends: 16, deep: 3.2, over: 2.2, swags: 3, seed: 5 })], gather: { top: 9, end: 17, k: 0.85 },
    build: (k) => k.eachArm(() => { cuff(k, 37.6); const deg = 12; for (let i = 0; i < 5; i++) k.button(onCuff(k, 39.6 + i * 2.35, deg), 0.52, PEARL, { dome: 1, lift: 0 }); k.cord(Array.from({ length: 16 }, (_, i) => onCuff(k, 37.8 + i * 0.86, deg + 13)), 0.05, "cloth", { lift: 0.01, sides: 5 }); }) },
  // Sarabande: a close black sleeve that opens into a fan of knife pleats
  sarabande: { cloth: "satin", shape: [tube({ to: 26.5, cut: true, wear: 0.4, seed: 4 })], build: (k) => k.eachArm(() => { pleats(k, 26, 28, 40, 6.2, 17); collar(k, 26.2, 0.75); }) },
  // Glacier: panels that wind round the arm, zips up the cuffs
  glacier: { cloth: "nylon", shape: [tube({ line: [[36, 0], [44, 1.2], [56, 4.6]], wear: 0.7, seed: 9 })], build: (k) => k.eachArm(() => winding(k)) },
  // Flarepath: workwear panels, a zip and a cuff that ends in a point
  flarepath: { cloth: "drill", shape: [tube({ line: [[34, 0.2], [44, 1.6], [56, 5.4]], from: 38, long: (a) => 9 * peakAt(a, 1.25, 1.15) + 2.5 * peakAt(a, -1.1, 0.9) - 5 * peakAt(a, 0.12, 0.34), wear: 0.8, seed: 6 })], build: (k) => k.eachArm(() => workwear(k)) },
  // Poppy field sleeves: a full bishop with a climbing branch of embroidered poppies
  meadow: {
    shape: [billow({ to: 46.5, add: 8.4, peak: 0.68, folds: 12, ends: 15, deep: 1.9, over: 2.2, swags: 2, seed: 3 })], gather: { top: 12, end: 14, k: 0.9 }, build: (k) => k.eachArm(() => cuff(k, 46)),
    art: { half: 19, relief: 0.05, rough: 0.7, both: true, front: poppies },
  },
  // Gilt court sleeves: gold brocade with two lace flounces
  gilt: { cloth: "brocade", shape: [flared({ from: 19, add: 7.6, pow: 0.8, folds: 9, deep: 2.6, long: 3, seed: 7 })], print: { size: [13, 17], px: 48, draw: (g, w, h, base) => arabesque(g, w, h, { figure: tone(base, "#5a3510", 0.72), line: tone(base, "#fff0c2", 0.55), vein: tone(base, "#c98f35", 0.35) }) },
    build: (k) => k.eachArm(() => { collar(k, 19, 0.45); flounce(k, 38, 9.5, { r0: 9.4, r1: 13, waves: 9, amp: 1.1, mat: { lace: "#f4ead9", scallop: 3, deep: 8 } }); flounce(k, 41, 12, { r0: 7.4, r1: 11, waves: 8, amp: 1, mat: { lace: "#f4ead9", scallop: 3, deep: 9 } }); }) },
  // Heirloom: lilies, vines and pearls, white on ivory
  heirloom: { cloth: "silk", shape: [tube({ wear: 0.25, seed: 2 })], art: { half: 11, relief: 0.07, rough: 0.55, both: true, front: lilies }, build: (k) => k.eachArm(() => garland(k)) },
  // Lagoon and rose: short puffs with gathered bands
  lagoon: { cloth: "satin", deep: 1.3, shape: [billow({ to: 22.5, add: 8.4, peak: 0.62, folds: 16, ends: 17, deep: 2.6, over: 1.6, swags: 2, seed: 21 })], gather: { top: 12, end: 12, k: 1 }, build: (k) => k.eachArm(() => cuff(k, 22, undefined, { ribs: 34, amp: 0.13 })) },
  rose: { cloth: "satin", deep: 1.3, shape: [billow({ to: 24, add: 9.6, peak: 0.52, pow: 0.7, folds: 14, ends: 16, deep: 3, over: 1.6, swags: 3, seed: 8 })], gather: { top: 10, end: 11, k: 1 }, build: (k) => k.eachArm(() => cuff(k, 23.4)) },
  // Maraschino puffs: blown-up satin with a black elastic cuff
  cherry: { cloth: "silk", deep: 1.3, shape: [billow({ to: 24.4, add: 9.4, peak: 0.62, folds: 13, ends: 15, deep: 3.1, over: 1.8, swags: 3, seed: 14 })], gather: { top: 12, end: 11, k: 0.9 }, build: (k) => k.eachArm(() => cuff(k, 24, undefined, { ribs: 44, amp: 0.14, mat: { color: "#1b191b", rough: 0.78, sheen: 0.3 } })) },
  // Rodeo: suede with fringe down the outside, western stitching and snaps
  rodeo: { cloth: "velvet", shape: [tube({ wear: 0.6, seed: 12 })], art: { half: 11, rough: 0.6, relief: 0.03, both: true, front: western }, build: (k) => k.eachArm(() => { fringes(k, 1.5, 45, 74); for (const s of [47.4, 49.9]) k.button(place(k, s, 28), 0.55, { color: "#e8dcc4", rough: 0.25, coat: 0.5 }, { dome: 0.6, rim: true }); }) },
  // Buoy: Breton stripes and a red cuff
  buoy: { cloth: "jersey", shape: [tube({ wear: 0.4, seed: 3, ease: 0.3 })], print: { size: [8, 4.8], px: 60, draw(g, w, h) { g.fillStyle = "#efe7d6"; g.fillRect(0, 1.15, w, 2.5); } }, build: (k) => k.eachArm(() => cuff(k, 33.6, undefined, { mat: { color: "#c3202b", rough: 0.8, sheen: 0.3 }, ribs: 60, amp: 0.05 })) },
  // Carapace: folds laid over one another like a shell
  shell: { cloth: "wool", shape: [billow({ to: 31, add: 4.4, peak: 0.6, folds: 3, ends: 3, deep: 0.4, over: 0, swags: 0, seed: 2 })], build: (k) => k.eachArm(() => { carapace(k); cuff(k, 31); }) },
  // Citron: eyelets and a gathered, scalloped frill
  citron: { cloth: "cotton", shape: [flared({ from: 27, add: 6.2, pow: 0.62, folds: 15, deep: 1.7, long: 2.5, scallop: 20, seed: 10 })], gather: { end: 14, k: 0.7 }, art: { half: 19, relief: 0.05, rough: 0.8, front: (g, k) => eyelets(g, k, false), back: (g, k) => eyelets(g, k, true) }, build: (k) => k.eachArm(() => collar(k, 26.6, 0.6)) },
  // Aria: a full satin bell
  aria: { cloth: "satin", deep: 1.2, shape: [flared({ from: 22, add: 10.5, pow: 0.9, folds: 8, deep: 4.2, long: 3, seed: 15 })], gather: { end: 26, k: 0.45 }, build: (k) => k.eachArm(() => collar(k, 21.8, 0.5)) },
};

// ---- sleeve space ------------------------------------------------------------------
const SPACES = new WeakMap();
/** The arm's middle line and size, from the frames the sleeve was built on: at(s) = centre, out, front, along, half widths. */
function space(kit) {
  if (SPACES.has(kit)) return SPACES.get(kit);
  const { frames: F, grids, positions: P } = kit.mod.mesh, G = grids.find((g) => g.field === "armR" && g.rows > 2), W = G.cols + 1, rows = [];
  for (let i = 1; i < G.rows; i++) { const o = 11 * (G.start + i * W), f = F.subarray(o, o + 11); rows.push({ c: [f[0], f[1], f[2]], O: [f[3], f[4], f[5]], a: f[9], b: f[10] }); }
  let q = rows; for (let n = 0; n < 6; n++) q = q.map((r, i) => { const a = q[i - 1], b = q[i + 1]; return !a || !b ? r : { c: r.c.map((v, k) => (a.c[k] + 2 * v + b.c[k]) / 4), O: r.O.map((v, k) => (a.O[k] + 2 * v + b.O[k]) / 4), a: (a.a + 2 * r.a + b.a) / 4, b: (a.b + 2 * r.b + b.b) / 4 }; });
  const at = [0]; for (let i = 1; i < q.length; i++) at.push(at[i - 1] + hypot(...vec.sub(q[i].c, q[i - 1].c)));
  const L = at[at.length - 1], H = 0.5, N = Math.ceil(L / H) + 1, tab = []; let j = 1;
  const c0 = [kit.frames[0].o[0], q[0].c[1], q[0].c[2]]; q[0] = { ...q[0], c: [q[0].c[0], q[0].c[1], q[0].c[2]] };
  for (let i = 0; i < N; i++) { const s = min(L, i * H); while (j < at.length - 1 && at[j] < s) j++; const t = clamp((s - at[j - 1]) / (at[j] - at[j - 1])), A = q[j - 1], B = q[j]; tab.push({ c: vec.mix(A.c, B.c, t), O: vec.mix(A.O, B.O, t), a: lerp(A.a, B.a, t), b: lerp(A.b, B.b, t) }); }
  tab.forEach((r, i) => { const a = tab[max(0, i - 2)], b = tab[min(N - 1, i + 2)]; r.T = vec.unit(vec.sub(b.c, a.c)); });
  tab.forEach((r) => { r.O = vec.unit(vec.add(r.O, r.T, -vec.dot(r.O, r.T))); r.F = vec.cross(r.O, r.T); if (r.F[2] < 0) r.F = r.F.map((v) => -v); });
  void c0; void P;
  const S = { L, tab,
    at(s) { if (s <= 0) { const r = tab[0]; return { ...r, c: vec.add(r.c, r.T, s) }; } if (s >= L) { const r = tab[N - 1]; return { ...r, c: vec.add(r.c, r.T, s - L) }; } const x = s / H, i = min(N - 2, Math.floor(x)), t = x - i, A = tab[i], B = tab[i + 1]; return { c: vec.mix(A.c, B.c, t), O: vec.mix(A.O, B.O, t), F: vec.mix(A.F, B.F, t), T: vec.mix(A.T, B.T, t), a: lerp(A.a, B.a, t), b: lerp(A.b, B.b, t) }; },
    /** A point on the right arm as [s, angle, radius]. */
    of(p) { const q = [abs(p[0]), p[1], p[2]]; let s = vec.dot(vec.sub(q, tab[0].c), tab[0].T), e = tab[0], d; for (let n = 0; n < 4; n++) { e = S.at(s); d = vec.sub(q, e.c); const k = vec.dot(d, e.T); s += k; if (abs(k) < 1e-6) break; } e = S.at(s); d = vec.sub(q, e.c); const a = vec.dot(d, e.O), z = vec.dot(d, e.F); return [s, atan2(a, z), hypot(a, z), e]; },
    to(s, ang, r, side = 1) { const e = S.at(s), a = sin(ang) * r, z = cos(ang) * r; return [side * (e.c[0] + e.O[0] * a + e.F[0] * z), e.c[1] + e.O[1] * a + e.F[1] * z, e.c[2] + e.O[2] * a + e.F[2] * z]; },
    /** How thick the arm is there. */
    arm(e, ang) { return (e.a * e.b) / hypot(e.b * sin(ang), e.a * cos(ang)); },
  };
  SPACES.set(kit, S); return S;
}
const BASES = new WeakMap();
/** The sleeve's own outline as it was cut: its radius by s and angle, so a mover can set a new one. */
function outline(kit, S) {
  if (BASES.has(kit)) return BASES.get(kit);
  const { grids } = kit.mod.mesh, P = kit.surface.P, G = grids.find((g) => g.field === "armR" && g.rows > 2), W = G.cols + 1, M = 48, rows = [];
  for (let i = 0; i < G.rows; i++) {
    const pts = []; let s = 0; for (let j = 0; j < W; j++) { const v = 3 * (G.start + i * W + j), q = S.of([P[v], P[v + 1], P[v + 2]]); pts.push([((q[1] / TAU) % 1 + 1) % 1, q[2]]); s += q[0] / W; } pts.sort((a, b) => a[0] - b[0]);
    const all = [[pts[pts.length - 1][0] - 1, pts[pts.length - 1][1]], ...pts, [pts[0][0] + 1, pts[0][1]]], r = new Float32Array(M); let j = 1; for (let k = 0; k < M; k++) { const u = k / M; while (j < all.length - 1 && all[j][0] < u) j++; const t = clamp((u - all[j - 1][0]) / (all[j][0] - all[j - 1][0] || 1)); r[k] = lerp(all[j - 1][1], all[j][1], t); }
    rows.push({ s, r });
  }
  // the seam to the top, by angle, rounded so that the fullness has no corners
  let cap = Array.from({ length: 72 }, (_, i) => kit.capAt((i / 72) * TAU)); const was = cap; for (let n = 0; n < 6; n++) cap = cap.map((v, i) => (cap[(i + 71) % 72] + 2 * v + cap[(i + 1) % 72]) / 4); cap = cap.map((v, i) => max(v, was[i] - 0.4) + 0.2); for (let n = 0; n < 3; n++) cap = cap.map((v, i) => (cap[(i + 71) % 72] + 2 * v + cap[(i + 1) % 72]) / 4);
  const ring = (A, u) => { const x = (((u % 1) + 1) % 1) * A.length, i = Math.floor(x), t = x - i; return A[i % A.length] * (1 - t) + A[(i + 1) % A.length] * t; };
  const out = { end: rows[rows.length - 1].s, cap: (ang) => ring(cap, ang / TAU), r(s, ang) { let i = 1; while (i < rows.length - 1 && rows[i].s < s) i++; const A = rows[i - 1], B = rows[i], t = clamp((s - A.s) / (B.s - A.s || 1)), u = ang / TAU; return lerp(ring(A.r, u), ring(B.r, u), t); } };
  BASES.set(kit, out); return out;
}
const near = (a) => a - TAU * round(a / TAU);
/** How far a cuff stands off the arm. */
const CUFF = 0.5;

/**
 * A gathered sleeve: blown up between the shoulder seam and `to` (cm down the arm), then close to the arm.
 * add: cm of fullness; peak: where it is widest (0..1); folds / ends: pleats that run from the shoulder and
 * from the cuff, each its own length, lean and depth; swags: soft hanging folds across; over: how far the
 * cloth falls over the cuff.
 */
function billow({ to = 40, add = 8, peak = 0.62, pow = 0.85, low = 0.62, folds = 14, ends = 16, deep = 1.1, over = 1.5, swags = 4, inner = 0.42, seed = 1 } = {}) {
  const r = dice(seed * 977 + 13), set = (n, long) => Array.from({ length: n }, (_, i) => ({ a: ((i + 0.7 * (r() - 0.5)) / n) * TAU, l: long * (0.45 + 0.75 * r() ** 0.8), d: 0.45 + 0.8 * r(), lean: 0.7 * (r() - 0.5), w: (TAU / n) * (0.24 + 0.16 * r()) }));
  const top = set(folds, 0.85), end = set(ends, 0.62), bags = Array.from({ length: swags }, (_, i) => ({ a: ((i + 0.6 * r()) / swags) * TAU, q: 0.55 + 0.32 * r(), span: 0.35 + 0.3 * r(), bow: 0.16 + 0.2 * r(), tilt: 0.3 * (r() - 0.5), w: 0.045 + 0.03 * r(), d: 0.25 + 0.35 * r() }));
  const valley = (x) => max(0, 1.004 * exp(-1.5 * (sqrt(x * x + 0.16) - 0.4)) - 0.004);
  const crease = (set, ang, q) => { let v = 0; for (const f of set) { if (q >= f.l) continue; const u = q / f.l, d = near(ang - f.a - f.lean * u), w = f.w * (1 + 1.6 * u); if (abs(d) > 4.4 * w) continue; v += f.d * valley(d / w) * (1 - ease(u)) * (1 - exp(-q * 14)); } return v; };
  return (p, kit) => {
    const S = space(kit), B = outline(kit, S), [s, ang, rad, e] = S.of(p), cap = B.cap(ang), side = p[0] < 0 ? -1 : 1; if (s <= cap) return p;
    // (the turned hem keeps its place inside the cloth)
    const arm = S.arm(e, ang) + CUFF - 0.16, fit = ease((s - 0.5) / 7), tuck = s > B.end - 1.5 ? min(0, rad - B.r(s, ang) + 0.25) : 0;
    if (s >= to) return S.to(s, ang, max(1, arm + tuck), side);
    const q = (s - cap) / (to - cap), up = q < peak, v = up ? sin((PI / 2) * (q / peak) ** 0.86) ** pow : cos((PI / 2) * ((q - peak) / (1 - peak)) ** 1.25) ** low;
    const w = 0.5 + 0.5 * sin(ang), room = lerp(lerp(inner, 0.95, ease((s - 14) / 22)), 1, w ** 0.8), base = lerp(5.7, arm, ease((q - 0.35) / 0.65));
    let fold = crease(top, ang, q) + crease(end, ang, 1 - q);
    for (const b of bags) { const d = near(ang - b.a); if (abs(d) > 2.8 * b.span) continue; const x = (q - b.q - b.tilt * d + b.bow * d * d) / b.w; if (x > 4 || x < -7) continue; fold += b.d * exp(-1.4 * (d / b.span) ** 2) * (x > 0 ? exp(-x * x * 0.9) : exp(-x * x * 0.25)); }
    const full = add * v * (1 + 0.05 * sin(2 * ang + seed) + 0.04 * sin(3 * ang + 4 * q)) * room, R = lerp(rad, base, fit) + full - deep * (fold - 0.35) * (1 - exp(-full / 2)) * lerp(0.6, 1, room);
    const floor = lerp(rad, arm, fit), soft = R < floor + 0.5 ? floor + 0.5 * exp((R - floor - 0.5) / 0.5) : R;
    return S.to(s + over * v * ease((q - 0.3) / 0.5) * ease((1 - q) * 9), ang, soft + tuck, side);
  };
}

/** A place on the sleeve as it is now: s cm down, deg round the arm. */
function place(k, s, deg) {
  const S = space(k), f = k.frames[k.arm], e = S.at(s), a = (deg * PI) / 180, m = (v) => [v[0] * (f.side || 1), v[1], v[2]], d = vec.unit(m(vec.add(e.O.map((v) => v * sin(a)), e.F, cos(a)))), o = m(e.c);
  // the ray may cross several slices of the surface: take the one that holds the crossing
  let best = null; const t0 = Math.floor(vec.dot(vec.sub(o, f.o), f.down)), slope = vec.dot(d, f.down); for (let i = -4; i <= 4; i++) { const h = k.surface.cast(k.arm, t0 + i + 0.5, o, d); if (h) { const r = vec.dot(vec.sub(h.p, o), d); if (!best || r > best.r) best = { ...h, r }; } } void slope;
  return best;
}
/** A closed ring round the arm at s, `off` cm away from the arm itself (not from the cloth). */
function ringOf(k, s, off, n = 72) { const S = space(k), side = k.frames[k.arm].side || 1, e = S.at(s); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p = S.to(s, a, S.arm(e, a) + off, side), c = S.to(s, a, 0, side); return { p, n: vec.unit(vec.sub(p, c)) }; }); }

/** A made-up cuff from s0 to s1: a double cloth with turned edges; ribs: gathered on elastic. */
function cuff(k, s0, s1 = space(k).L + 0.35, { mat = "cloth", ribs = 0, amp = 0.1, off = CUFF, flare = 0 } = {}) {
  const S = space(k), side = k.frames[k.arm].side || 1, n = ribs ? max(96, ribs * 5) : 72, len = s1 - s0, prof = [[0.12, -0.3], [0, -0.12], [0.02, 0.06], [0.16, 0.13]];
  const rows = [...prof, ...Array.from({ length: ribs ? 5 : 3 }, (_, i, A) => [lerp(0.5, len - 0.5, i / (ribs ? 4 : 2)), 0.15]), [len - 0.16, 0.13], [len - 0.02, 0.06], [len, -0.12], [len - 0.2, -0.34], [len - 1.4, -0.36]], r = dice(ribs + 3), wob = Array.from({ length: ribs + 1 }, () => r());
  const grid = rows.map(([d, h]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, e = S.at(s0 + d), mid = sin(PI * clamp(d / len)), x = (a / TAU) * ribs + 0.6 * sin(3 * a), w = ribs ? amp * (0.5 + 0.5 * mid) * cos(x * TAU) * (0.7 + 0.5 * wob[Math.floor(j / n * ribs)]) : 0; return S.to(s0 + d, a, S.arm(e, a) + off + h + w + flare * (d / len), side); }));
  k.net(grid, mat, { wrap: true, out: grid.map((row, i) => row.map((p) => (i > 2 && i < rows.length - 3 ? vec.sub(p, S.to(s0 + rows[i][0], 0, 0, side)) : [0, 0, 0.0001]))), uv: (i, j) => [(j / n) * 22, -s0 - rows[i][0]] });
}

/** The place on a cuff (see cuff) at s, deg. */
function onCuff(k, s, deg, off = CUFF + 0.15) { const S = space(k), side = k.frames[k.arm].side || 1, e = S.at(s), a = (deg * PI) / 180, p = S.to(s, a, S.arm(e, a) + off, side); return { p, n: vec.unit(vec.sub(p, S.to(s, a, 0, side))) }; }
/** A narrow bound seam round the sleeve at s. */
function collar(k, s, width = 0.5) { const rows = [-0.5, -0.42, 0, 0.42, 0.5], pts = Array.from({ length: 60 }, (_, i) => rows.map((v) => { const q = place(k, s + v * width, i * 6); return q && vec.add(q.p, q.n, abs(v) > 0.45 ? -0.06 : abs(v) > 0.1 ? 0.1 : 0.15); })); if (pts.some((c) => c.some((p) => !p))) return; const mid = space(k).to(s, 0, 0, k.frames[k.arm].side || 1), grid = rows.map((_, i) => pts.map((c) => c[i])); k.net(grid, "cloth", { wrap: true, out: grid.map((r) => r.map((p) => vec.sub(p, mid))), uv: (i, j) => [j * 0.6, -s - rows[i] * width] }); }
/** 1 at angle `at`, falling to 0 `wide` radians away. */
function peakAt(a, at, wide) { const d = abs(near(a - at)) / wide; return d >= 1 ? 0 : (1 - d) ** 1.2 * (1 + 0.2 * d); }
/** Soft creases of a worn sleeve, across the elbow and up and down the arm. */
function creases(seed, wear) {
  const r = dice(seed * 577 + 5), L = Array.from({ length: 15 }, (_, i) => ({ s: i < 9 ? 17 + i * 2.1 + r() : 4 + (i - 9) * 7.5 + 2 * r(), a: i < 9 ? -0.9 + 2.6 * (r() - 0.5) : r() * TAU, span: 0.7 + 0.6 * r(), tilt: 3.4 * (r() - 0.5), w: 0.7 + 0.6 * r(), d: (i < 9 ? 0.55 : 0.3) * (0.6 + 0.7 * r()) }));
  return (s, ang) => { let v = 0; for (const c of L) { const d = near(ang - c.a); if (abs(d) > 2.6 * c.span) continue; const x = (s - c.s - c.tilt * d + 0.9 * d * d) / c.w; if (abs(x) > 4) continue; v += c.d * exp(-1.6 * (d / c.span) ** 2) * (exp(-x * x) - 0.55 * exp(-((x + 1.7) ** 2) * 0.7)); } return v * wear; };
}
/** A sleeve that follows the arm: line = [[s, cm further out], ...]; cut: it ends at `to`; long(angle): cm longer at the hem, from `from` down. */
function tube({ line = [[0, 0]], to = 99, cut = false, from = 40, long = null, wear = 0.5, seed = 1, ease: loose = 0.55 } = {}) {
  const worn = creases(seed, wear), off = (s) => { if (s <= line[0][0]) return line[0][1]; for (let i = 1; i < line.length; i++) if (s < line[i][0]) return lerp(line[i - 1][1], line[i][1], (s - line[i - 1][0]) / (line[i][0] - line[i - 1][0])); return line[line.length - 1][1]; }, soft = (s) => (off(s - 1.6) + 2 * off(s) + off(s + 1.6)) / 4;
  return (p, kit) => {
    const S = space(kit), B = outline(kit, S), [s, ang, rad, e] = S.of(p), side = p[0] < 0 ? -1 : 1; if (s <= 0.5) return p;
    const fit = ease((s - 0.5) / 9), tuck = s > B.end - 1.2 ? min(0, rad - B.r(s, ang) + 0.2) : 0, R = lerp(rad, S.arm(e, ang) + CUFF + loose + soft(s), fit) - fit * worn(s, ang) * (1 - ease((s - B.end + 5) / 3) * 0.8);
    if (cut && s > to) return S.to(to + (s - to) * 0.03, ang, R * 0.94 - 0.3, side);
    return S.to(long && s > from ? s + long(ang) * ((s - from) / (B.end - from)) ** 1.1 : s, ang, R + tuck, side);
  };
}
/** Close to the arm down to `from`, then a gathered flare: add cm wider at the hem, `folds` rolling folds. */
function flared({ from = 24, add = 8, pow = 0.9, folds = 9, deep = 2.4, long = 0, scallop = 0, seed = 1, wear = 0.4 } = {}) {
  const worn = creases(seed, wear), r = dice(seed * 331 + 7), set = Array.from({ length: folds }, (_, i) => ({ a: ((i + 0.5 * (r() - 0.5)) / folds) * TAU, d: 0.7 + 0.6 * r(), lean: 0.5 * (r() - 0.5), w: (TAU / folds) * (0.3 + 0.1 * r()) })), small = Array.from({ length: folds * 2 }, (_, i) => ({ a: ((i + 0.6 * r()) / folds / 2) * TAU, l: 0.25 + 0.4 * r(), d: 0.4 + 0.5 * r(), w: (TAU / folds / 2) * 0.3 }));
  const valley = (x) => max(0, 1.004 * exp(-1.4 * (sqrt(x * x + 0.3) - 0.548)) - 0.004);
  return (p, kit) => {
    const S = space(kit), B = outline(kit, S), [s, ang, rad, e] = S.of(p), side = p[0] < 0 ? -1 : 1; if (s <= 0.5) return p;
    const fit = ease((s - 0.5) / 8), near0 = S.arm(e, ang) + CUFF + 0.6, tuck = s > B.end - 1 ? min(0, rad - B.r(s, ang) + 0.2) : 0;
    if (s <= from) return S.to(s, ang, lerp(rad, near0, fit) - fit * worn(s, ang) * (1 - ease((s - from + 5) / 4)), side);
    const q = (s - from) / (B.end - from), w = 0.5 + 0.5 * sin(ang), k0 = S.at(from), r0 = lerp(S.arm(k0, ang) + CUFF + 0.6, near0, 0.3 * (1 - q)); let v = 0, u = 0;
    for (const f of set) { const d = near(ang - f.a - f.lean * q), x = d / f.w; if (abs(x) < 5) v += f.d * valley(x); } for (const f of small) { if (q > f.l) continue; const x = near(ang - f.a) / f.w; if (abs(x) < 5) u += f.d * valley(x) * (1 - ease(q / f.l)) * (1 - exp(-q * 22)); }
    const room = lerp(0.7, 1, w), wide = add * (1 - (1 - min(1, q)) ** (1 / pow)) ** 1.05 * room, fold = deep * (v - 0.9) * q ** 0.85 * lerp(0.75, 1, room), R = max(S.arm(e, ang) + 0.7, r0 + wide - fold - 0.9 * u);
    const lap = scallop ? 0.75 * abs(sin((scallop * ang) / 2)) ** 0.7 * ease((q - 0.75) * 4) : 0;
    return S.to(s + long * q - 0.22 * fold * q + lap, ang, R + tuck, side);
  };
}
/** A ring of folds that hangs from under the sleeve's edge: a lace flounce. */
function flounce(k, s0, len, { r0 = 6, r1 = 10, waves = 9, amp = 1, mat = "cloth", rows = 12, seed = 3 } = {}) {
  const S = space(k), side = k.frames[k.arm].side || 1, n = 168, r = dice(seed + waves), ph = [r() * 6, r() * 6, r() * 6];
  const grid = Array.from({ length: rows }, (_, i) => { const v = i / (rows - 1); return Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, x = waves * a + 0.7 * sin(2 * a + ph[0]) + 0.4 * sin(3 * a + ph[1]), f = cos(x) + 0.25 * cos(2 * x + ph[2]), s = s0 + len * v - 0.25 * amp * f * v; return S.to(s, a, lerp(r0, r1, v ** 0.8) * lerp(0.84, 1, 0.5 + 0.5 * sin(a)) + amp * f * (0.25 + 0.75 * v), side); }); });
  const L = TAU * r1 * 1.1; k.net(grid, mat, { wrap: true, out: grid.map((row, i) => { const c = S.to(s0 + (len * i) / (rows - 1), 0, 0, side); return row.map((p) => vec.sub(p, c)); }), uv: mat.lace ? (i, j) => [(j / n) * round(L / 12), 1 - i / (rows - 1)] : (i, j) => [(j / n) * L, -(i / (rows - 1)) * len] });
}
/** Knife pleats that open like a fan from s0. */
function pleats(k, s0, len, count, r0, r1) {
  const S = space(k), side = k.frames[k.arm].side || 1, rows = 14, prof = [[0, 0], [0.03, 0.16], [0.62, 0.95], [0.66, 1], [0.7, 0.9], [0.98, 0.02]], cols = [];
  for (let j = 0; j < count; j++) for (const [u, h] of prof) cols.push([((j + u) / count) * TAU, h]);
  const grid = Array.from({ length: rows }, (_, i) => { const v = i / (rows - 1), dep = lerp(0.2, 2, v ** 0.9); return cols.map(([a, h]) => { const w = 0.5 + 0.5 * sin(a), base = lerp(r0, r1, v ** 1.12) * lerp(lerp(1, 0.8, v), 1, w); return S.to(s0 + len * v, a + (side > 0 ? 0 : 0), base + dep * (h - 0.6), side); }); });
  k.net(grid, "cloth", { wrap: true, out: grid.map((row, i) => { const c = S.to(s0 + (len * i) / (rows - 1), 0, 0, side); return row.map((p) => vec.sub(p, c)); }), uv: (i, j) => [j * 0.5, -i * 2] });
}

/** The kit with its flat tools turned to sleeve space: line, lay, stitches and zip take [cm round the arm, s]. */
function roundKit(k, R = 6) { const q = Object.create(k); q.armFront = (x, s) => place(k, s, (x / R) * (180 / PI)); return q; }
/** A strip of the same cloth laid along a path of [s, deg] points, with a stitched line down each edge. */
function strip(k, pts, width, { mat = "cloth", lift = 0.16, stitch = null, inset = 0.32 } = {}) {
  const path = [], n = 40; for (let i = 0; i <= n; i++) { const x = (i / n) * (pts.length - 1), j = min(pts.length - 2, Math.floor(x)), t = x - j, a = pts[max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[min(pts.length - 1, j + 2)], h = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); path.push([h(0), h(1)]); }
  const rows = [-0.5, -0.47, -0.2, 0.2, 0.47, 0.5].map(() => []), outs = rows.map(() => []), lines = [[], []], W = [-0.5, -0.47, -0.2, 0.2, 0.47, 0.5], cm = 0.105;
  path.forEach(([s, deg], i) => { const a = path[max(0, i - 1)], b = path[min(n, i + 1)], ds = b[0] - a[0], dd = (b[1] - a[1]) * cm, l = hypot(ds, dd) || 1; const at = (o) => place(k, s + (dd / l) * o, deg - ((ds / l) * o) / cm);
    W.forEach((w, m) => { const q = at(w * width) || at(0); if (!q) return; rows[m].push(vec.add(q.p, q.n, abs(w) > 0.49 ? 0.01 : lift)); outs[m].push(q.n); }); [-1, 1].forEach((d, m) => { const q = at(d * (width / 2 - inset)); if (q) lines[m].push(q); }); });
  if (rows.every((r) => r.length === rows[0].length && r.length > 2)) k.net(rows, mat, { out: outs, uv: (i, j) => [j * 0.6, W[i] * width] });
  if (stitch) for (const l of lines) sew(k, l, stitch, lift + 0.02); return lines;
}
/** Stitches along a path that already lies on the cloth. */
function sew(k, path, colour, lift = 0.05, { long = 0.34, gap = 0.2, r = 0.042 } = {}) { let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...vec.sub(path[i].p, path[i - 1].p)); const n = Math.floor(L / (long + gap)); if (n < 1) return; const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + hypot(...vec.sub(path[i].p, path[i - 1].p))); let j = 1; const pick = (d) => { while (j < at.length - 1 && at[j] < d) j++; const t = clamp((d - at[j - 1]) / (at[j] - at[j - 1] || 1)); return { p: vec.mix(path[j - 1].p, path[j].p, t), n: vec.unit(vec.mix(path[j - 1].n, path[j].n, t)) }; }; for (let i = 0; i < n; i++) { const d = i * (long + gap); k.cord([pick(d), pick(d + long)], r, { color: colour, rough: 0.7 }, { lift, sides: 4 }); } }
/** A path over the sleeve through [s, deg] points. */
function over(k, pts, step = 0.8) { const out = []; for (let i = 1; i < pts.length; i++) { const [s0, d0] = pts[i - 1], [s1, d1] = pts[i], m = max(1, round(hypot(s1 - s0, (d1 - d0) * 0.105) / step)); for (let j = i > 1 ? 1 : 0; j <= m; j++) { const q = place(k, lerp(s0, s1, j / m), lerp(d0, d1, j / m)); if (q) out.push(q); } } return out; }
/** A seam: a fine welt with topstitching beside it. */
function welt(k, pts, stitch, { gap = 0.32, both = true, r = 0.07 } = {}) { const path = over(k, pts); if (path.length < 3) return; k.cord(path, r, "cloth", { lift: 0.02, sides: 5 }); if (!stitch) return; for (const d of both ? [-gap, gap] : [gap]) sew(k, path.map((q, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], s = vec.unit(vec.cross(q.n, vec.sub(b.p, a.p))); return { p: vec.add(q.p, s, d), n: q.n }; }), stitch, 0.02); }
/** A zip along a path of [s, deg]. */
function zipOn(k, pts, opts) { const path = over(k, pts, 0.4), z = Object.create(k); z.line = () => path; z.zip([[0, 0]], opts); }

/** Glacier's panels. */
function winding(k) {
  const L = space(k).L, T = "#8fa6b1"; for (const [a, b] of [[0, 1], [1, 0]]) { const d = a ? 1 : -1; void b; strip(k, [[3, 8 + d * 66], [12, 8 + d * 20], [20, 8 - d * 38], [27, 8 - d * 62]], 2.6, { stitch: T, lift: 0.12 + a * 0.12 }); strip(k, [[20, 8 + d * 66], [28, 8 + d * 20], [35, 8 - d * 26], [40, 8 - d * 52]], 2.4, { stitch: T, lift: 0.12 + a * 0.12 }); }
  welt(k, [[36, -30], [43, 0], [36, 30]], T); const hem = Array.from({ length: 61 }, (_, i) => place(k, L - 1.3, i * 6)).filter(Boolean); sew(k, hem, T, 0.03); zipOn(k, [[L - 0.7, 62], [41, 62]], { metal: "#c3c9ce", tape: "#14161a", width: 0.55 });
}
/** Flarepath's panels. */
function workwear(k) {
  const T = "#f3b06a", L = space(k).L; welt(k, [[2, -34], [14, -30], [26, -18], [34, 4]], T); welt(k, [[2, 40], [12, 38], [24, 46], [33, 60]], T, { both: false }); welt(k, [[8, -70], [10.5, -34], [8.5, 10], [9.5, 40]], T, { both: false }); welt(k, [[22, 80], [29, 40], [35, -6], [42, -40]], T); welt(k, [[24, -70], [32, -30], [38, 6]], T); welt(k, [[42, -80], [44, -40], [43, 0]], T); welt(k, [[43, 14], [45, 50], [43, 100]], T); welt(k, [[45, 50], [54, 68]], T, { both: false });
  zipOn(k, [[44.6, 7], [29, 7]], { metal: "#b9bcc2", tape: "#17181b", width: 0.6 }); void L;
}
/** Rodeo's fringe: two rows of suede strips that swing out and fall. */
function fringes(k, s0, s1, deg) {
  const S = space(k), side = k.frames[k.arm].side || 1, r = dice(29), seam = [];
  for (let row = 0; row < 2; row++) for (let s = s0 + row * 0.22; s < s1; s += 0.44) {
    const q = place(k, s, deg + row * 5); if (!q) continue; const e = S.at(s), m = (v) => [v[0] * side, v[1], v[2]], T = m(e.T), O = m(e.O), F = m(e.F), len = lerp(15, 11, s / 50) * (0.82 + 0.3 * r()), out = 2.4 + 2.6 * r(), fan = (r() - 0.35) * 2.4 + row * -1.2, ph = r() * 6, w = 0.36 + 0.08 * r(), rows = [];
    for (let i = 0; i <= 8; i++) { const v = i / 8, c = vec.add(vec.add(vec.add(vec.add(q.p, q.n, 0.08), O, out * sin(min(1, v * 1.5) * PI * 0.5) - 1.2 * v * v), T, len * v), F, fan * v ** 1.3 + 0.22 * sin(ph + v * 5)), a = ph * 0.3 + 0.7 * sin(ph + v * 2.2), W = vec.add(F.map((x) => x * cos(a)), O, 0.5 * sin(a)); rows.push([vec.add(c, W, -w / 2), vec.add(vec.add(c, W, 0), O, 0.05), vec.add(c, W, w / 2)]); }
    k.net(rows, "cloth", { out: O, uv: (a, b) => [s + b * 0.2, -a * 1.6] }); if (!row) seam.push(q);
  }
  strip(k, [[s0 - 0.4, deg - 1], [s0 + 14, deg - 1], [s0 + 29, deg - 1], [s1 + 0.4, deg - 1]], 1.1, { lift: 0.2, stitch: "#e2a56c", inset: 0.3 });
}
/** Carapace: three rings of cloth laid over one another, each with a turned lip, twisted against each other. */
function carapace(k) {
  const S = space(k), side = k.frames[k.arm].side || 1, n = 96;
  const tier = (s0, s1, r0, r1, sway, turn, twist, curl) => {
    const lip = (a) => s1 + sway * (cos(2 * (a - turn)) * 0.75 + 0.35 * cos(a - turn + 0.6)), V = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.82, 0.92, 0.985, 1, 0.985, 0.9, 0.75];
    const grid = V.map((v, i) => Array.from({ length: n }, (_, j) => { const a0 = (j / n) * TAU, a = a0 + twist * v, w = 0.5 + 0.5 * sin(a), under = i > 9, R = lerp(r0, r1 * lerp(0.62, 1, w), v ** 0.9) + curl * v ** 5 - (under ? 0.22 + 0.5 * (1 - v) * 4 : i === 9 ? 0.1 : 0) + 0.35 * v * cos(3 * a0 + turn); return S.to(lerp(s0, lip(a0), v), a, R, side); }));
    k.net(grid, "cloth", { wrap: true, out: grid.map((row, i) => row.map((p) => (i < 9 ? vec.sub(p, S.to(s1, 0, 0, side)) : [0, 0, 0.0001]))), uv: (i, j) => [(j / n) * 60, -s0 - V[i] * (s1 - s0) - (i > 9 ? 3 : 0)] });
  };
  tier(17, 30, 8.6, 9.6, 1.6, 0.4, 0.3, -1.4); tier(9, 24.5, 7.6, 12.2, 2.6, 1.5, -0.3, 0.2); tier(1.5, 15.5, 6.3, 12.4, 3, 0.1, 0.25, 0.4);
}
/** Citron's eyelets. */
function eyelets(g, k, behind) {
  const at = (s, deg) => { const q = place(k, s, behind ? 180 - deg : deg); if (!q) return null; const f = k.frames[k.arm], d = vec.sub(q.p, f.o); return [vec.dot(d, f.out), vec.dot(d, f.down)]; };
  const hole = (x, y, a, b, t) => { g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.ellipse(0, 0, a + 0.17, b + 0.17, 0, 0, TAU); g.fillStyle = "rgba(255,240,190,.5)"; g.fill(); g.lineWidth = 0.035; g.strokeStyle = "rgba(120,70,0,.35)"; for (let i = 0; i < 22; i++) { const q = (i / 22) * TAU; g.beginPath(); g.moveTo(cos(q) * a, sin(q) * b); g.lineTo(cos(q) * (a + 0.17), sin(q) * (b + 0.17)); g.stroke(); } g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.fillStyle = "rgba(74,42,16,.93)"; g.fill(); g.restore(); };
  const star = (x, y, R, long) => { hole(x, y, R * 0.13, R * 0.13, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; hole(x + cos(a) * R * 0.62, y + sin(a) * R * 0.62, R * 0.2, R * 0.095, a); } if (long) for (const d of [1, -1]) for (const [q, m] of [[1.15, 0.13], [1.55, 0.1], [1.88, 0.07]]) hole(x, y + d * R * q, R * m, R * m * 0.6, PI / 2); };
  for (const [s, deg, R, long] of [[3, 34, 1.5, 0], [8, -12, 2.6, 1], [12.5, 52, 2, 1], [14.5, -62, 1.9, 1], [19.5, 12, 2.6, 1], [22, -46, 1.8, 0], [23.5, 62, 1.6, 0]]) { const p = at(s, deg); if (p) star(p[0], p[1], R, long); }
  for (let d = -80; d <= 80; d += 9) { const p = at(25.4, d); if (p) hole(p[0], p[1], 0.2, 0.14, 0); }
  for (let d = -84; d <= 84; d += 9) { const f = (s, off) => at(s, d + off); let p = f(36, 0); if (p) hole(p[0], p[1], 0.32, 0.2, PI / 2); for (const o of [-3, 3]) { p = f(37.4, o); if (p) hole(p[0], p[1], 0.26, 0.17, PI / 2 + o * 0.12); } p = f(38.7, 0); if (p) hole(p[0], p[1], 0.24, 0.24, 0); p = f(38.4, 4.5); if (p) hole(p[0], p[1], 0.16, 0.16, 0); if ((d + 84) % 18 === 0) { p = f(32.6, 0); if (p) { hole(p[0], p[1], 0.16, 0.16, 0); for (let i = 0; i < 5; i++) { const a = -PI / 2 + (i - 2) * 0.62; hole(p[0] + cos(a) * 0.95, p[1] - sin(a) * 0.95, 0.34, 0.15, -a); } } } }
}
/** Rodeo's stitching. */
function western(g) {
  const C = "#eebd86", two = (pts) => { for (const o of [0, 0.42]) { draw.path(g, pts.map(([x, y]) => [x + 0.02, y + o + 0.05]), "rgba(40,12,0,.35)", 0.1); draw.dashes(g, pts.map(([x, y]) => [x, y + o]), C, 0.1, 0.32, 0.16); } };
  for (const d of [1, -1]) { two([[0.2, 14.5], [d * 1.1, 10.5], [d * 3.2, 6.5], [d * 5, 4.4]]); two([[0.2, 11], [d * 1.4, 7.4], [d * 0.9, 4.8], [0.2, 2.2]]); draw.dashes(g, [[0.2, 9], [d * 0.7, 7], [0.2, 4.6]], C, 0.1, 0.3, 0.16); two([[d * 5, 30], [d * 1.4, 36], [d * -2.6, 41.5], [d * -4.4, 44]]); }
  two([[-6, 46], [0, 46.4], [6, 46]]);
}
/** Heirloom's embroidery: a climbing vine, white on ivory. */
const VINE = [[-0.4, 1], [1, 7], [-0.8, 14], [0.8, 21], [-1, 28], [0.7, 35], [-0.6, 42], [0.4, 49]];
function lilies(g) {
  const W = ["#fffaf0", "#cbb996", "#ffffff"], stem = (p, w) => { draw.path(g, p, "rgba(120,95,60,.4)", w * 1.7); draw.stem(g, p, "#efe4cd", w); }; stem(VINE, 0.3);
  const side = [[4, 3.6, 3], [6, -3.4, 4.2], [10, 3.8, 8], [12.5, -4, 10], [23.5, 3.6, 21.5], [25.5, -3.8, 24], [30, 3.4, 28], [32.5, -3.4, 31], [38, 3, 36], [40.5, -3, 39], [45, 2.6, 43.4]];
  for (const [y, x1, y1] of side) { const x = xOn(y), m = (x + x1) / 2; stem([[x, y + 1.6], [m, (y + y1) / 2 + 0.9], [x1, y1]], 0.18); const a = atan2(y1 - y - 1, x1 - x); for (const [u, o] of [[1, 0], [0.62, 0.9], [0.62, -0.9], [0.3, 0.8]]) draw.sewnLeaf(g, lerp(x, x1, u), lerp(y + 1.4, y1, u), u === 1 ? 1.9 : 1.7, a + o, W, { wide: 0.36, gap: 0.07 }); }
}
const xOn = (y) => { for (let i = 1; i < VINE.length; i++) if (y <= VINE[i][1]) { const t = ease((y - VINE[i - 1][1]) / (VINE[i][1] - VINE[i - 1][1])); return lerp(VINE[i - 1][0], VINE[i][0], t); } return 0; };
/** Heirloom's lily and pearls. */
function garland(k) {
  const r = dice(41), P = { color: "#f7efe0", rough: 0.24, coat: 0.6, sheen: 0.3 }; lily(k, k.armFront(0.2, 17), 3.7, 0.3); lily(k, k.armFront(0.6, 35.5), 2, 1.1);
  for (let i = 0; i < 64; i++) { const s = 1.5 + (i / 64) * 50, deg = -78 + 156 * r(); if (abs(s - 17) < 3.4 && abs(deg) < 40) continue; k.button(place(k, s, deg), i % 7 === 0 ? 0.36 : 0.14 + 0.12 * r(), P, { dome: 1, lift: -0.04 }); } for (let i = 0; i < 26; i++) k.button(place(k, 2 + i * 1.9, 180 + 130 * (r() - 0.5)), 0.16 + 0.1 * r(), P, { dome: 1, lift: -0.04 });
}
/** A lily: six long petals that curl back, with gold stamens. */
function lily(k, q, R, turn = 0) {
  if (!q) return; const n = q.n, a = vec.unit(vec.cross([0, 1, 0], n)), b = vec.cross(n, a);
  for (let i = 0; i < 6; i++) { const t = turn + (i * TAU) / 6, low = i % 2, d = vec.add(a.map((v) => v * cos(t)), b, sin(t)), s = vec.cross(n, d), rows = [];
    for (let j = 0; j <= 9; j++) { const v = j / 9, w = R * (low ? 0.2 : 0.27) * sin(PI * v ** 0.75 * 0.97 + 0.08) ** 0.85, h = R * (0.1 + 0.34 * sin(v * PI * 0.72) - 0.16 * v ** 3) + (low ? 0 : 0.12); rows.push(Array.from({ length: 7 }, (_, m) => { const u = m / 3 - 1; return vec.add(vec.add(vec.add(q.p, d, R * v * 0.98 + 0.1), s, u * w), n, h + 0.09 * R * u * u * (1 - v) - (abs(u) < 0.01 ? 0.05 * R * (1 - v) : 0) + 0.03 * R * sin(v * 9 + i) * u); })); }
    k.net(rows, { color: "#f8f1e2", rough: 0.5, sheen: 0.5 }, { out: n }); }
  for (let i = 0; i < 6; i++) { const t = turn + 0.5 + (i * TAU) / 6, d = vec.add(a.map((v) => v * cos(t)), b, sin(t)), tip = vec.add(vec.add(q.p, d, R * 0.34), n, R * 0.62); k.cord([{ p: vec.add(q.p, n, R * 0.12), n: d }, { p: vec.add(vec.add(q.p, d, R * 0.14), n, R * 0.42), n: d }, { p: tip, n: d }], 0.035, { color: "#e8d9a8", rough: 0.5 }, { lift: 0, sides: 5 }); k.button({ p: tip, n }, 0.13, { color: "#c79335", rough: 0.5 }, { dome: 1, lift: -0.05 }); }
}
/** Meadow's branch. */
function poppies(g) {
  const X = (x) => 0.9 + x * 1.2, G = ["#66803a", "#36491d", "#9ab062"], D = ["#4f6a30", "#2a3a17", "#7f9850"], vine = [[1.2, 2], [3.2, 9], [1.6, 15], [4.6, 22], [2.4, 29], [5.2, 36], [3.4, 43], [4.4, 47.5]].map(([x, y]) => [X(x), y]);
  draw.stem(g, vine, "#5b7434", 0.34);
  for (const [x, y, x1, y1] of [[2.6, 6, -1.6, 3], [2.2, 12.5, 6.4, 9.6], [1.7, 15, -3, 18.2], [4.4, 21, 8.6, 18.4], [3, 26.5, -3.2, 25], [3, 31, 8.6, 30], [5, 35.5, -2.6, 38.2], [4, 41, 8.4, 43.4]]) draw.stem(g, [[X(x), y], [X((x + x1) / 2), (y + y1) / 2 - 0.8], [X(x1), y1]], "#5b7434", 0.22);
  const L = (x, y, len, a, c = G) => draw.sewnLeaf(g, X(x), y, len * 1.15, a, c);
  for (const [x, y, n, a] of [[1.2, 2.2, 3, -1.9], [1.5, 3, 2.8, -0.9], [3.2, 9, 3, 0.4], [2.6, 10.6, 3.2, 2.7], [1.7, 14, 3, 0.3], [2.4, 17.6, 3.6, 2.5], [4.2, 20.4, 3.4, 2.9], [4.5, 23, 3.8, 0.7], [2.6, 28, 3.8, 2.6], [2.8, 30.4, 3.6, 0.2], [4.6, 34, 4, 0.1], [5, 37.4, 4.2, 2.6], [4, 40.4, 4, 2.9], [3.5, 43.6, 4, 0.5], [4.2, 46, 3.6, 2.3], [4.4, 47, 3, 1.1], [-2, 25.4, 3.2, 2.2], [8, 30.4, 3.2, 0.9], [-1.6, 37.8, 3.4, 3.6], [7.6, 42.8, 3.2, -0.3], [-2.4, 17.8, 2.8, 3.7]]) L(x, y, n, a, (x * 7 + y) % 2 < 1 ? D : G);
  for (const [x, y, q, a] of [[-1.8, 2.8, 1.8, -2.4], [6.6, 9.4, 1.9, -0.6], [8.8, 18.2, 2, -0.7], [-3.4, 24.8, 2.1, 3.5], [8.8, 43.8, 2.2, 0.5]]) draw.bud(g, X(x), y, q, a);
  for (const [x, y, q, t] of [[3.2, 9, 2.5, 0.4], [-2.6, 18.6, 2.9, 1.3], [4.8, 23, 3.5, 2.2], [8, 30.6, 2.7, 0.2], [2.4, 31.4, 3.5, 0.9], [-2.4, 38.6, 3.1, 1.9], [5.2, 39.4, 4.7, 0.5]]) draw.poppy(g, X(x), y, q, { turn: t });
}
/** A woven baroque pattern: two climbing stems with curling fronds and lobed leaves. */
function arabesque(g, w, h, { figure, line, vein }) {
  g.lineCap = g.lineJoin = "round"; const fill = (pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = figure; g.fill(); g.strokeStyle = line; g.lineWidth = 0.07; g.stroke(); };
  const leaf = (x, y, a, L, fat = 0.3) => { const P = (u, v) => [x + (cos(a) * u - sin(a) * v) * L, y + (sin(a) * u + cos(a) * v) * L], e = []; for (let i = 0; i <= 20; i++) { const u = i / 20; e.push(P(u, fat * sin(PI * u ** 0.7) * (1 + 0.28 * abs(sin(u * 9))) + 0.12 * u * u)); } for (let i = 20; i >= 0; i--) { const u = i / 20; e.push(P(u, -fat * 0.8 * sin(PI * u ** 0.7) * (1 + 0.28 * abs(sin(u * 9 + 1))) + 0.12 * u * u)); } fill(e); g.strokeStyle = vein; g.lineWidth = 0.09; g.beginPath(); for (let i = 1; i < 9; i++) { const u = i / 10, p = P(u, 0.12 * u * u); if (i > 1) g.lineTo(...p); else g.moveTo(...p); } g.stroke(); };
  const curl = (x, y, a0, dir, R) => { const cx = x + cos(a0 + (dir * PI) / 2) * R, cy = y + sin(a0 + (dir * PI) / 2) * R, mid = []; for (let i = 0; i <= 44; i++) { const t = i / 44, th = a0 - (dir * PI) / 2 + dir * t * TAU * 1.35, q = R * (1 - 0.8 * t ** 0.9); mid.push([cx + cos(th) * q, cy + sin(th) * q, th, t]); } for (const t of [0.12, 0.27, 0.42, 0.56]) { const [px, py, th] = mid[round(t * 44)]; leaf(px, py, th + dir * 0.75, R * (0.95 - t * 0.7), 0.27); } const o = mid.map(([px, py, th, t]) => [px + cos(th) * R * 0.1 * (1.1 - t), py + sin(th) * R * 0.1 * (1.1 - t)]), n = mid.map(([px, py, th, t]) => [px - cos(th) * R * 0.1 * (1.1 - t), py - sin(th) * R * 0.1 * (1.1 - t)]).reverse(); fill([...o, ...n]); const e = mid[44]; g.beginPath(); g.arc(e[0], e[1], R * 0.17, 0, TAU); g.fillStyle = figure; g.fill(); g.strokeStyle = line; g.lineWidth = 0.07; g.stroke(); };
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); for (const [x, y0] of [[w * 0.25, 0], [w * 0.75, h * 0.5]]) { const pts = Array.from({ length: 25 }, (_, i) => [x + w * 0.07 * sin((i / 24) * TAU), y0 + (i / 24) * h]); draw.path(g, pts, line, 0.4); draw.path(g, pts, figure, 0.28); curl(x + w * 0.06, y0 + h * 0.2, -0.5, 1, w * 0.13); curl(x - w * 0.06, y0 + h * 0.68, PI + 0.5, -1, w * 0.13); leaf(x + w * 0.02, y0 + h * 0.46, 0.5, w * 0.2); leaf(x, y0 + h * 0.52, PI - 0.6, w * 0.18); leaf(x - w * 0.02, y0 + h * 0.94, PI - 0.4, w * 0.2); leaf(x, y0 + h * 0.03, 0.7, w * 0.17); } g.restore(); }
}
