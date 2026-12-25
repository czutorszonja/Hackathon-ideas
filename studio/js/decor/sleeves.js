// Decoration for the marketplace sleeves (see decor-kit.js for the tools and the coordinates).
// Most of these work in "sleeve space" (bottom of the file): s = cm down the arm along its own bent
// middle line, from the underarm; deg = round the arm (0 front, 90 outside, 180 back, 270 next to the body).
import { draw, darker, lighter, tone, dice, vec, lerp, clamp, ease } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, round, sqrt, atan2, exp, PI } = Math, TAU = PI * 2;
/** The shadow in a seam, on any colour. */
const SHADE = { color: "#1a1410", rough: 0.9, alpha: 0.42 };
const PEARL = { color: "#f3ead9", rough: 0.22, coat: 0.6, sheen: 0.3 };

// The forms that a hem or an edging is laid on.
const BELL = flared({ from: 22, add: 8.6, pow: 0.95, folds: 10, deep: 4.6, long: 4, inner: 0.78, seed: 15 });
const COURT = flared({ from: 19, add: 7.4, pow: 0.85, folds: 9, deep: 3, long: 2, seed: 7 });
const FRILL = flared({ from: 25.5, add: 6.2, pow: 0.6, folds: 15, deep: 2, long: 4, scallop: 20, seed: 10 });
const GAUNTLET = tube({ line: [[36, 0], [44, 1.3], [56, 5]], wear: 0.7, seed: 9 });
const POINTED = tube({ line: [[34, 0.2], [44, 1.8], [56, 6.6]], from: 38, long: (a) => 14 * peakAt(a, 1.2, 1.15) + 3.5 * peakAt(a, -1.1, 0.9) - 5 * peakAt(a, 0.12, 0.34), wear: 0.8, seed: 6 });
const WRAP = 60; // cm of artwork that go once round the arm

export const sleeves = {
  // Vesper: a plum brocade bishop, full to the wrist
  vesper: { cloth: "brocade", finish: { rough: 0.6, sheen: 0.9, wrinkle: 0.5, relief: 0.8 }, deep: 1.7, shape: [billow({ to: 45.5, full: 56, head: 0.1, low: 2.3, lie: 0.5, over: 2, turn: 4.2, folds: 11, tops: 9, long: 0.95, deep: 2.2, seed: 11 })], gather: { top: 9, end: 12, k: 1 },
    print: { size: [14.14, 19], px: 52, draw: (g, w, h, base) => arabesque(g, w, h, { figure: tone(base, "#14040f", 0.5), second: tone(base, "#f3b9e2", 0.2), line: tone(base, "#f3b9e2", 0.42), vein: tone(base, "#14040f", 0.35) }) }, build: (k) => k.eachArm(() => { cuff(k, 45); }) },
  // Soufflé: champagne satin, blown up over a long cuff with pearl buttons
  souffle: { cloth: "satin", finish: { rough: 0.27, wrinkle: 0.7, spec: 1 }, deep: 2, shape: [billow({ to: 36.4, full: 60, head: 0.35, low: 1.7, lie: 0.5, over: 1.9, turn: 4.4, folds: 11, tops: 12, long: 0.95, deep: 2.4, seed: 5 })], gather: { top: 9, end: 19, k: 1 },
    build: (k) => k.eachArm(() => { cuff(k, 36); const deg = 10, L = space(k).L; for (let i = 0; i < 5; i++) pearl(k, onCuff(k, lerp(37.7, L - 1.2, i / 4), deg), 0.7, PEARL); k.cord(Array.from({ length: 40 }, (_, i) => onCuff(k, lerp(36.3, L + 0.1, i / 39), deg + 18)), 0.05, SHADE, { lift: 0.02, sides: 5 }); }) },
  // Sarabande: a close black sleeve that opens into a fan of knife pleats
  sarabande: { cloth: "silk", finish: { rough: 0.62, wrinkle: 0.8 }, shape: [tube({ to: 26.5, cut: true, wear: 0.45, seed: 4 })], build: (k) => k.eachArm(() => { felled(k); pleats(k, 25.8, 28, 38, 4.9, 15.6); collar(k, 26.1, 0.75); }) },
  // Glacier: panels that wind round the arm, zips up the cuffs
  glacier: { cloth: "nylon", finish: { rough: 0.4, wrinkle: 1.05, spec: 0.9, gloss: 1.1 }, shape: [GAUNTLET], build: (k) => k.eachArm(() => { felled(k); winding(k); }) },
  // Flarepath: workwear panels, a zip and a cuff that ends in a point
  flarepath: { cloth: "drill", shape: [POINTED], build: (k) => k.eachArm(() => { felled(k); workwear(k); }) },
  // Poppy field sleeves: a full bishop with a climbing branch of embroidered poppies
  meadow: {
    deep: 1.2, shape: [billow({ to: 46.5, full: 54, head: 0.1, low: 2, lie: 0.5, over: 1.9, turn: 4.2, folds: 10, tops: 8, long: 0.95, deep: 2.3, seed: 3 })], gather: { top: 12, end: 14, k: 0.9 }, build: (k) => k.eachArm(() => { cuff(k, 46); }),
    art: { mode: "round", width: WRAP, repeats: 1, relief: 0.05, rough: 0.7, front: poppies },
  },
  // Gilt court sleeves: gold brocade with two lace flounces
  gilt: { cloth: "brocade", finish: { rough: 0.36, sheen: 0.9, wrinkle: 0.5, relief: 0.7 }, deep: 1.3, shape: [COURT], print: { size: [11.31, 16], px: 60, draw: (g, w, h, base) => arabesque(g, w, h, { figure: tone(base, "#5a3510", 0.72), second: tone(base, "#8a5a1c", 0.6), line: tone(base, "#fff3cf", 0.55), vein: tone(base, "#e3b25c", 0.6) }) },
    build: (k) => k.eachArm(() => { felled(k); const L = "#f6ecdb", N = { color: "#f1e7d4", rough: 0.9, alpha: 0.8 }, M = { color: "#d8c6a4", rough: 0.9, alpha: 0.8 }; collar(k, 19, 0.45); hem(k, COURT); picot(k, COURT, "#f1e6d0");
      flounce(k, 35.5, 9.8, { r0: 9.8, r1: 12.4, waves: 11, amp: 1, mat: { lace: L, scallop: 5, deep: 8 } }); flounce(k, 35.5, 9, { r0: 9.5, r1: 12, waves: 11, amp: 1, mat: N });
      flounce(k, 39, 13.4, { r0: 8, r1: 11.4, waves: 10, amp: 0.95, seed: 9, mat: { lace: L, scallop: 5, deep: 8 } }); flounce(k, 39, 12.2, { r0: 7.6, r1: 10.9, waves: 10, amp: 0.95, seed: 9, mat: M }); }) },
  // Heirloom: lilies, vines and pearls, white on ivory
  heirloom: { cloth: "silk", shape: [tube({ wear: 0.25, seed: 2 })], art: { half: 11, relief: 0.09, rough: 0.55, both: true, front: lilies }, build: (k) => k.eachArm(() => { felled(k); garland(k); cuff(k, space(k).L - 1.5, undefined, { off: CUFF + 0.42 }); }) },
  // Lagoon and rose: short puffs with gathered bands
  lagoon: { cloth: "silk", deep: 1.7, shape: [billow({ to: 22.5, full: 57, head: 0.45, low: 1.5, lie: 0.68, over: 2.6, turn: 4.4, folds: 8, tops: 10, tucks: 14, long: 0.95, deep: 2.6, seed: 21 })], gather: { top: 12, end: 12, k: 1 }, build: (k) => k.eachArm(() => { cuff(k, 22, undefined, { ribs: 34, amp: 0.13 }); }) },
  rose: { cloth: "silk", finish: { rough: 0.32, wrinkle: 0.8, spec: 1 }, deep: 1.7, shape: [billow({ to: 24, full: 57, head: 0.6, low: 1.3, lie: 0.5, over: 1.5, turn: 4.8, folds: 12, tops: 15, deep: 2.1, seed: 8 })], gather: { top: 10, end: 11, k: 1 }, build: (k) => k.eachArm(() => { cuff(k, 23.4); }) },
  // Maraschino puffs: blown-up satin with a black elastic cuff
  cherry: { cloth: "silk", deep: 1.3, shape: [billow({ to: 24.4, full: 60, head: 0.7, low: 1.25, lie: 0.4, over: 1.9, turn: 4.4, folds: 9, tops: 8, tucks: 18, long: 0.8, deep: 2.3, swags: 1, seed: 14 })], gather: { top: 12, end: 11, k: 0.9 }, build: (k) => k.eachArm(() => { cuff(k, 24, undefined, { ribs: 44, amp: 0.14, mat: { color: "#1b191b", rough: 0.78, sheen: 0.3 } }); }) },
  // Rodeo: suede with fringe down the outside, western stitching and snaps
  rodeo: { cloth: "velvet", finish: { pile: 0.3, sheen: 0.6, relief: 0.9 }, shape: [tube({ wear: 0.6, seed: 12 })], art: { half: 11, rough: 0.6, relief: 0.03, both: true, front: western }, build: (k) => k.eachArm(() => { felled(k); fringes(k, 3.5, 46, 226); cuff(k, 46.4, undefined, { off: CUFF + 0.42 }); for (const s of [47.6, 50]) k.button(onCuff(k, s, 20, CUFF + 0.56), 0.55, { color: "#e8dcc4", rough: 0.25, coat: 0.5 }, { dome: 0.6, rim: true, lift: 0 }); }) },
  // Buoy: Breton stripes and a red cuff
  buoy: { cloth: "jersey", shape: [tube({ wear: 0.4, seed: 3, ease: 0.3 })], print: { size: [8, 4.8], px: 60, draw(g, w, h) { g.fillStyle = "#efe7d6"; g.fillRect(0, 1.15, w, 2.5); } }, build: (k) => k.eachArm(() => { cuff(k, space(k).L - 4.8, undefined, { off: CUFF + 0.36, mat: { color: "#c3202b", rough: 0.8, sheen: 0.3 }, ribs: 60, amp: 0.05 }); }) },
  // Carapace: folds laid over one another like a shell
  shell: { cloth: "wool", finish: { rough: 0.72, sheen: 0.7 }, shape: [billow({ to: 32, full: 42, head: 0.3, low: 1.2, over: 0.2, turn: 2, folds: 5, tops: 5, tucks: 0, deep: 0.4, swags: 0, seed: 2 })], build: (k) => k.eachArm(() => { carapace(k); cuff(k, 31.6); }) },
  // Citron: eyelets and a gathered, scalloped frill
  citron: { cloth: "cotton", shape: [FRILL], gather: { end: 14, k: 0.7 }, art: { mode: "round", width: WRAP, repeats: 1, relief: 0.05, rough: 0.8, front: eyelets }, build: (k) => k.eachArm(() => { felled(k); collar(k, 25.2, 0.7); hem(k, FRILL, { deep: 0.5 }); }) },
  // Aria: a full satin bell
  aria: { cloth: "satin", finish: { rough: 0.27, wrinkle: 0.8, spec: 1 }, deep: 0.5, shape: [BELL], gather: { end: 26, k: 0.4 }, build: (k) => k.eachArm(() => { felled(k); collar(k, 21.8, 0.5); hem(k, BELL); }) },
  // ---- the in-house three: only what a workroom would add to the pattern as it is cut ----
  // Quill: ink wool crepe, close to the arm, a deep cuff that buttons up the back of the forearm
  quill: { cloth: "wool", finish: { wrinkle: 0.45 }, shape: [tube({ wear: 0.36, seed: 17, ease: 0.2 })], build: (k) => k.eachArm(() => { felled(k); buttoned(k, space(k).L - 12, 6, { off: CUFF + 0.3 }); }) },
  // Sonnet: silk crepe de chine, full to the elbow, gathered into a long close cuff with a row of covered buttons
  sonnet: { cloth: "silk", deep: 1, shape: [billow({ to: 33.4, full: 55, head: 0.5, low: 1.4, lie: 0.55, over: 1.6, turn: 4.4, folds: 9, tops: 11, long: 0.95, deep: 2.4, seed: 6 })], gather: { top: 8, end: 12, k: 0.9 },
    build: (k) => k.eachArm(() => { buttoned(k, 33, 10); }) },
  // Vault: crisp poplin; the curve is in two shaped seams, the hem is faced deep
  vault: { cloth: "cotton", finish: { wrinkle: 0.3 }, build: (k) => k.eachArm(() => { for (const d of [[38, 30, 24, 30], [142, 150, 156, 150]]) welt(k, [[2.5, d[0]], [10, d[1]], [18, d[2]], [space(k).L - 0.4, d[3]]], null, { r: 0.05 }); }) },
};

/**
 * How a full sleeve designed in the Studio hangs, as the marketplace's own do: gathered into its cuff, over which it pools.
 * {profile, slim, full, at, end, band}: cm round the shoulder seam and the widest place, how far down that is, how long the sleeve
 * and its cuff are, as drafted (app.js hangOf).
 */
export function fullSleeve({ profile, slim, full, at, end, band }) {
  const to = end - band, puff = profile === "puff", late = clamp((at / to - 0.5) * 2), turn = clamp(0.3 + 0.18 * to, 1.4, 4.4), seed = 3 + (round(full + to) % 17);
  return {
    deep: 1.7, fine: false, gather: { end: min(12, to / 2), k: 1 },
    shape: [billow({ band, slim, full: full * 1.14, head: puff ? 0.6 : lerp(0.36, 0.08, late), low: puff ? 1.3 : lerp(1.6, 2.3, late), lie: 0.5, over: turn * 0.45, turn, folds: 11, tops: puff ? 13 : 9, long: 0.95, deep: min(2.2, turn * 0.55), swags: to < 30 ? 0 : 2, seed })],
    build: (k) => k.eachArm(() => { cuff(k, space(k).L - band - 0.1); }),
  };
}

// ---- sleeve space ------------------------------------------------------------------
const SPACES = new WeakMap();
/** The grids of one arm: the right one's, or of a single sleeve on the left arm its own. */
const armOf = (grids) => { const own = grids.filter((g) => g.field === "armR"); return own.length ? own : grids.filter((g) => g.field === "armL"); };
/** The arm's middle line and size, from the frames the sleeve was built on: at(s) = centre, out, front, along, half widths. */
function space(kit) {
  if (SPACES.has(kit)) return SPACES.get(kit);
  const { frames: F, grids, positions: P } = kit.mod.mesh, G = armOf(grids).find((g) => g.rows > 2), W = G.cols + 1, m = G.field === "armL" ? -1 : 1, rows = [];
  for (let i = 1; i < G.rows; i++) { const o = 11 * (G.start + i * W), f = F.subarray(o, o + 11); rows.push({ c: [m * f[0], f[1], f[2]], O: [m * f[3], f[4], f[5]], a: f[9], b: f[10] }); }
  let q = rows; for (let n = 0; n < 6; n++) q = q.map((r, i) => { const a = q[i - 1], b = q[i + 1]; return !a || !b ? r : { c: r.c.map((v, k) => (a.c[k] + 2 * v + b.c[k]) / 4), O: r.O.map((v, k) => (a.O[k] + 2 * v + b.O[k]) / 4), a: (a.a + 2 * r.a + b.a) / 4, b: (a.b + 2 * r.b + b.b) / 4 }; });
  const at = [0]; for (let i = 1; i < q.length; i++) at.push(at[i - 1] + hypot(...vec.sub(q[i].c, q[i - 1].c)));
  const L = at[at.length - 1], H = 0.5, N = Math.ceil(L / H) + 1, tab = []; let j = 1;
  const c0 = [kit.frames[0].o[0], q[0].c[1], q[0].c[2]]; q[0] = { ...q[0], c: [q[0].c[0], q[0].c[1], q[0].c[2]] };
  for (let i = 0; i < N; i++) { const s = min(L, i * H); while (j < at.length - 1 && at[j] < s) j++; const t = clamp((s - at[j - 1]) / (at[j] - at[j - 1])), A = q[j - 1], B = q[j]; tab.push({ c: vec.mix(A.c, B.c, t), O: vec.mix(A.O, B.O, t), a: lerp(A.a, B.a, t), b: lerp(A.b, B.b, t) }); }
  tab.forEach((r, i) => { const a = tab[max(0, i - 2)], b = tab[min(N - 1, i + 2)]; r.T = vec.unit(vec.sub(b.c, a.c)); });
  tab.forEach((r) => { r.O = vec.unit(vec.add(r.O, r.T, -vec.dot(r.O, r.T))); r.F = vec.cross(r.O, r.T); if (r.F[2] < 0) r.F = r.F.map((v) => -v); });
  void c0; void P;
  const D = Float64Array.from(tab.flatMap((r) => [...r.c, ...r.T, ...r.O, ...r.F, r.a, r.b])), V = 14;
  const S = { L, tab,
    at(s) { if (s <= 0) { const r = tab[0]; return { ...r, c: vec.add(r.c, r.T, s) }; } if (s >= L) { const r = tab[N - 1]; return { ...r, c: vec.add(r.c, r.T, s - L) }; } const x = s / H, i = min(N - 2, Math.floor(x)), t = x - i, A = tab[i], B = tab[i + 1]; return { c: vec.mix(A.c, B.c, t), O: vec.mix(A.O, B.O, t), F: vec.mix(A.F, B.F, t), T: vec.mix(A.T, B.T, t), a: lerp(A.a, B.a, t), b: lerp(A.b, B.b, t) }; },
    /** A point on the right arm as [s, angle, radius]. */
    of(p) {
      const x = abs(p[0]), y = p[1], z = p[2]; let s = (x - D[0]) * D[3] + (y - D[1]) * D[4] + (z - D[2]) * D[5], i = 0, t = 0, u = 1, h = 0, dx = 0, dy = 0, dz = 0;
      for (let n = 0; n < 5; n++) {
        if (s <= 0) { i = 0; t = 0; h = s; } else if (s >= L) { i = N - 2; t = 1; h = s - L; } else { const v = s / H; i = min(N - 2, Math.floor(v)); t = v - i; h = 0; }
        i *= V; const j = i + V; u = 1 - t; const tx = D[i + 3] * u + D[j + 3] * t, ty = D[i + 4] * u + D[j + 4] * t, tz = D[i + 5] * u + D[j + 5] * t;
        dx = x - D[i] * u - D[j] * t - tx * h; dy = y - D[i + 1] * u - D[j + 1] * t - ty * h; dz = z - D[i + 2] * u - D[j + 2] * t - tz * h; if (n === 4) break; const k = dx * tx + dy * ty + dz * tz; s += k; if (abs(k) < 1e-6) break;
      }
      const j = i + V, a = dx * (D[i + 6] * u + D[j + 6] * t) + dy * (D[i + 7] * u + D[j + 7] * t) + dz * (D[i + 8] * u + D[j + 8] * t), f = dx * (D[i + 9] * u + D[j + 9] * t) + dy * (D[i + 10] * u + D[j + 10] * t) + dz * (D[i + 11] * u + D[j + 11] * t);
      return [s, atan2(a, f), sqrt(a * a + f * f), { a: D[i + 12] * u + D[j + 12] * t, b: D[i + 13] * u + D[j + 13] * t }];
    },
    to(s, ang, r, side = 1) { const e = S.at(s), a = sin(ang) * r, z = cos(ang) * r; return [side * (e.c[0] + e.O[0] * a + e.F[0] * z), e.c[1] + e.O[1] * a + e.F[1] * z, e.c[2] + e.O[2] * a + e.F[2] * z]; },
    /** How thick the arm is there. */
    arm(e, ang) { return (e.a * e.b) / hypot(e.b * sin(ang), e.a * cos(ang)); },
  };
  SPACES.set(kit, S); return S;
}
const BASES = new WeakMap();
/** The sleeve as it was cut: where the shoulder seam lies by angle, where it ends, and which points belong to the turned hem. */
function outline(kit, S) {
  if (BASES.has(kit)) return BASES.get(kit);
  const { grids } = kit.mod.mesh, P = kit.surface.P, M = 288, right = armOf(grids), G = right.find((g) => g.rows > 2), H = right.find((g) => g.rows === 2 && g.start > G.start);
  const row = (g, i) => {
    const W = g.cols + 1, pts = Array.from({ length: W }, (_, j) => { const v = 3 * (g.start + i * W + j), q = S.of([P[v], P[v + 1], P[v + 2]]); return [((q[1] / TAU) % 1 + 1) % 1, q[0], q[2]]; }).sort((a, b) => a[0] - b[0]), last = pts[pts.length - 1], all = [[last[0] - 1, last[1], last[2]], ...pts, [pts[0][0] + 1, pts[0][1], pts[0][2]]]; let j = 1;
    return Array.from({ length: M }, (_, k) => { const u = k / M; while (j < all.length - 1 && all[j][0] < u) j++; const t = clamp((u - all[j - 1][0]) / (all[j][0] - all[j - 1][0] || 1)); return [lerp(all[j - 1][1], all[j][1], t), lerp(all[j - 1][2], all[j][2], t)]; });
  };
  const cloth = [G.rows - 1, G.rows - 2, G.rows - 3, G.rows - 4].map((i) => row(G, i)), hem = H ? [row(H, 0), row(H, 1)] : null, end = cloth[0].reduce((s, v) => s + v[0], 0) / M;
  if (hem && abs(hem[0][0][0] - cloth[0][0][0]) + abs(hem[0][0][1] - cloth[0][0][1]) > abs(hem[1][0][0] - cloth[0][0][0]) + abs(hem[1][0][1] - cloth[0][0][1])) hem.reverse();
  // the seam to the top, by angle, rounded so that the fullness has no corners
  let cap = Array.from({ length: 72 }, (_, i) => kit.capAt((i / 72) * TAU)); const was = cap; for (let n = 0; n < 6; n++) cap = cap.map((v, i) => (cap[(i + 71) % 72] + 2 * v + cap[(i + 1) % 72]) / 4); cap = cap.map((v, i) => max(v, was[i] - 0.4) + 0.2 + 0.8 * ease(1 - sin((i / 72) * TAU))); for (let n = 0; n < 3; n++) cap = cap.map((v, i) => (cap[(i + 71) % 72] + 2 * v + cap[(i + 1) % 72]) / 4);
  const ring = (A, u) => { const x = (((u % 1) + 1) % 1) * A.length, i = Math.floor(x), t = x - i; return A[i % A.length] * (1 - t) + A[(i + 1) % A.length] * t; };
  const off = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = clamp(((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)); return [hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t), t]; };
  const out = { end, cap: (ang) => ring(cap, ang / TAU), /** 0 on the outside, up to 1 at the top of the turned hem */ turn(s, ang, rad) { if (!hem || s < end - 3) return 0; const i = (((round((ang / TAU) * M) % M) + M) % M), p = [s, rad], h = off(p, hem[0][i], hem[1][i]); return h[1] > 0.02 && h[0] + 0.012 < min(...cloth.slice(1).map((c, n) => off(p, cloth[n][i], c[i])[0])) ? h[1] : 0; } };
  BASES.set(kit, out); return out;
}
const near = (a) => a - TAU * round(a / TAU);
/** How far a cuff stands off the arm. */
const CUFF = 0.5;

/**
 * A full sleeve as its cloth hangs, from the shoulder seam to `to` (cm down the arm); past that it is close to the arm.
 * The cloth lies near the top of the arm, its weight falls to the underside, and it pools over the cuff before it turns in.
 * full: cm of cloth round the widest place; head: how much of that is there from the shoulder on (0: slim above, a bishop);
 * low: how late it fills (1 at once, 3 only just above the cuff); lie: how much of the room is under the arm (0 all round it, 1 all below);
 * over: cm the pool hangs past the edge of the cuff; turn: how round it turns in, cm; folds: long folds that rise from the cuff,
 * tops: short ones from the shoulder, tucks: fine gathers in the band; long: how far up the folds run; deep: cm; swags: loops across the underside.
 * slim: cm round the shoulder seam; band: cm of cuff, in place of `to`, on a sleeve of any length.
 * The cloth it is drawn in (kit.hand, cloth.js) moves all this: a lighter one falls closer in more folds, a stiffer one stands a little.
 */
function billow({ to: cuffAt = 40, band = 0, slim = 37, full = 50, head: puffed = 0.2, low = 1.8, lie = 0.6, over = 1.6, turn = 2.8, folds = 9, tops = 8, tucks = 16, long = 0.8, deep = 1.5, swags = 2, seed = 1 } = {}) {
  const sets = new Map(), make = (n, seed) => {
    const r = dice(seed * 977 + 13), set = (n, long, wide) => Array.from({ length: n }, (_, i) => ({ a: spread((i + 0.62 * (r() - 0.5)) / n), l: long * (0.42 + 0.7 * r()), d: 0.5 + 0.6 * r(), lean: 0.36 * (r() - 0.5), w: (TAU / n) * (wide + 0.1 * r()) }));
    return { long: set(n, long, 0.24), top: set(tops, 0.5, 0.2), fine: set(tucks, 0.2, 0.26), swags: Array.from({ length: swags }, (_, i) => ({ a: -PI / 2 + (i - (swags - 1) / 2) * 1.5 + 0.5 * (r() - 0.5), q: 0.58 + 0.16 * r(), span: 0.5 + 0.25 * r(), bow: 0.1 + 0.06 * r(), w: 0.05 + 0.025 * r(), d: 0.35 + 0.3 * r() })) };
  };
  // (they stand closer together on the underside, where there is more cloth)
  const spread = (u) => u * TAU - 0.42 * cos(u * TAU), valley = (x) => max(0, 1.004 * exp(-1.5 * (sqrt(x * x + 0.16) - 0.4)) - 0.004);
  // v: how far from the gathers. A fold hangs plumb, not along the arm: it leans to the top of the arm on the way up
  const creased = (set, ang, v, plumb) => { let sum = 0; for (const f of set) { if (v >= f.l) continue; const u = v / f.l, d = near(ang - f.a - f.lean * u - plumb * cos(f.a) * v), w = f.w * (1 + 0.9 * u); if (abs(d) > 4.4 * w) continue; sum += f.d * valley(d / w) * (1 - ease(u)) ** 0.8; } return sum; };
  return (p, kit) => {
    const S = space(kit), B = outline(kit, S), [s, ang, rad, e] = S.of(p), cap = B.cap(ang), side = p[0] < 0 ? -1 : 1, to = band ? S.L - band + 0.4 : cuffAt; if (s <= cap) return p;
    // (the turned hem keeps its place inside the cloth)
    const near0 = CUFF - 0.16, tuck = -0.22 * B.turn(s, ang, rad); if (s >= to) return S.to(s, ang, max(1, S.arm(e, ang) + near0 + tuck), side);
    const H = (kit.hand && kit.hand.k) || HAND, n = max(5, round(folds * H.foldCount)); if (!sets.has(n)) sets.set(n, make(n, seed)); const F = sets.get(n);
    const top = 0.5 + 0.5 * sin(ang), under = 1 - top, hang = clamp(lie * H.sag ** 0.5, 0, 0.9), q = (s - cap) / (to - cap);
    // (a sleeve zipped on below the cap of a top has no head of its own to be gathered into: it goes on from the cap in one line)
    const own = clamp(-B.cap(PI / 2) / 4), head = puffed * lerp(0.3, 1, own);
    // where it lies lowest, and the round in which it turns back up to the cuff
    const T = turn * lerp(1.45, 1, under), fall = min(over * lerp(0.4, 1, under), T * 0.9), s1 = to + fall - T, end = PI - Math.asin(1 - fall / T), q1 = 1 - clamp((T * 1.05 + 1.2 + 2.4 * under) / (to - cap), 0.1, 0.45), t = min(1, q / q1), fi = q > q1 ? (end * (q - q1)) / (1 - q1) : 0;
    // the room between arm and cloth: the ring as cut, less what its folds take up, less the arm
    const at = lerp(cap, s1, t), here = S.at(at), arm = S.arm(here, ang), rise = head * (1 - exp((cap - s) / 2.2)), ring = lerp(slim, full, rise + (1 - rise) * (1 - (1 - t ** low) ** 2)), taken = lerp(1.03, 1.16, ease(t * 1.4));
    const room = max(0.25, (ring / TAU / taken - (here.a + here.b) / 2 - near0) * H.puffHold ** 0.5), wide0 = room * (1 - hang * lerp(0.25, 1, ease(t)) * sin(ang)); // (held round the arm by the seam above, fallen lower down)
    // (beside the body the sleeve has only the gap between the two: about what it was built with, and more as the arm leaves the side)
    const inner = ease(2.4 * under - 1.3), d = s - cap, gap = max(0.1, rad - arm - near0) + 0.1 * (d + sqrt(d * d + 4)), wide = lerp(wide0, wide0 > gap ? gap + 0.8 * (1 - exp((gap - wide0) / 0.8)) : wide0, inner);
    const x = clamp((s - cap) / lerp(16, 10, min(1, 2 * head))), fit = lerp(ease(x), 1 - (1 - x) ** 2.2, min(1, 2 * head) * (1 - inner)), R1 = lerp(rad, arm + near0 + wide, fit * fit), R0 = fi ? S.arm(S.at(to), ang) + near0 : 0, c = cos(fi), edge = cos(end), body = fi ? R0 + ((R1 - R0) * (c - edge)) / (1 - edge) : R1;
    let fold = creased(F.long, ang, 1 - q, 0.55) + (own && 0.85 * own * creased(F.top, ang, q, 0)) + 0.75 * creased(F.fine, ang, 1 - q, 0);
    for (const b of F.swags) { const d = near(ang - b.a); if (abs(d) > 2.6 * b.span) continue; const x = (q - b.q + b.bow * d * d) / b.w; if (abs(x) < 5) fold += b.d * exp(-1.4 * (d / b.span) ** 2) * (x > 0 ? exp(-x * x * 0.9) : exp(-x * x * 0.3)); }
    // the folds are as deep as there is room for, and shallow where the cloth lies on the arm
    const depth = deep * H.foldDepth * (1 - exp(-wide / 1.6)) * (1 - exp((cap - s) / lerp(lerp(9, 2, own), 6, inner))) * (1 - 0.7 * ease((fi - 1.7) / 0.8)) * fit, into = depth * (fold - 0.32), floor = arm + near0 - 0.1, R = body - into * max(0, c), soft = R < floor + 0.4 ? lerp(R, floor + 0.4 * exp((R - floor - 0.4) / 0.4), ease(4 * fit) * (1 - ease(fi / 0.8))) : R;
    // (a fold runs up into the edge of the cuff, never past it)
    const down = T * sin(fi), lim = fi > PI / 2 ? s1 + down - to : fall + 3 * (1 - sin(fi)), up = 0.8 * into * sin(fi);
    return S.to(fi ? s1 + down - (up > 0 ? lim * (1 - exp(-up / max(0.01, lim))) : up * min(1, lim)) : at, ang, soft + tuck, side);
  };
}
const HAND = Object.freeze({ foldCount: 1, foldDepth: 1, puffHold: 1, sag: 1 });

const SKINS = new WeakMap();
/** The sleeve as it is now, sorted by place: triangles by cm down the arm and angle. */
function skin(k) {
  const side = k.frames[k.arm].side || 1; let both = SKINS.get(k.surface); if (!both) SKINS.set(k.surface, (both = {})); if (both[side]) return both[side];
  const S = space(k), { P, N, I } = k.surface, n = P.length / 3, Q = new Float64Array(3 * n), bins = new Map(), A = 48;
  for (let i = 0; i < n; i++) { if (P[3 * i] * side < 0) { Q[3 * i + 2] = -1; continue; } const q = S.of([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); Q[3 * i] = q[0]; Q[3 * i + 1] = q[1]; Q[3 * i + 2] = q[2]; }
  for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2]; if (Q[a + 2] < 0 || Q[b + 2] < 0 || Q[c + 2] < 0) continue; const x = Q[a + 1], y = x + near(Q[b + 1] - x), z = x + near(Q[c + 1] - x), lo = min(x, y, z), hi = max(x, y, z); if (hi - lo > 1) continue;
    for (let i = Math.floor(min(Q[a], Q[b], Q[c])); i <= Math.floor(max(Q[a], Q[b], Q[c])); i++) for (let j = Math.floor((lo / TAU) * A); j <= Math.floor((hi / TAU) * A); j++) { const key = i * A + (((j % A) + A) % A); if (!bins.has(key)) bins.set(key, []); bins.get(key).push(t); }
  }
  return (both[side] = { Q, bins, A, P, N, I });
}
/** A place on the sleeve as it is now: s cm down, deg round the arm. */
function place(k, s, deg) {
  const { Q, bins, A, P, N, I } = skin(k), g = near((deg * PI) / 180), list = bins.get(Math.floor(s) * A + (((Math.floor((g / TAU) * A) % A) + A) % A)); if (!list) return null;
  let best = -1, far = -1, U = 0, V = 0;
  for (const t of list) { const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], x = Q[a + 1] - g, o = near(x), bx = near(Q[b + 1] - Q[a + 1]), cx = near(Q[c + 1] - Q[a + 1]), by = Q[b] - Q[a], cy = Q[c] - Q[a], d = bx * cy - cx * by; if (abs(d) < 1e-12) continue; const px = -o, py = s - Q[a], u = (px * cy - cx * py) / d, v = (bx * py - px * by) / d; if (u < -0.002 || v < -0.002 || u + v > 1.002) continue; const r = Q[a + 2] * (1 - u - v) + Q[b + 2] * u + Q[c + 2] * v; if (r > far) { far = r; best = t; U = u; V = v; } }
  if (best < 0) return null; const W = [1 - U - V, U, V], mix = (M) => [0, 1, 2].map((c) => W.reduce((q, w, i) => q + w * M[3 * I[best + i] + c], 0)), p = mix(P); let n = vec.unit(mix(N)); if (vec.dot(n, vec.sub(p, space(k).to(s, 0, 0, k.frames[k.arm].side || 1))) < 0) n = n.map((v) => -v);
  return { p, n, frame: k.frames[k.arm] };
}
/** A closed ring round the arm at s, `off` cm away from the arm itself (not from the cloth). */
function ringOf(k, s, off, n = 72) { const S = space(k), side = k.frames[k.arm].side || 1, e = S.at(s); return Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p = S.to(s, a, S.arm(e, a) + off, side), c = S.to(s, a, 0, side); return { p, n: vec.unit(vec.sub(p, c)) }; }); }

/** A made-up cuff from s0 to s1: a double cloth with turned edges; ribs: gathered on elastic. */
function cuff(k, s0, s1 = space(k).L + 0.35, { mat = "cloth", ribs = 0, amp = 0.1, off = CUFF, flare = 0 } = {}) {
  const S = space(k), side = k.frames[k.arm].side || 1, n = ribs ? max(96, ribs * 5) : 72, len = s1 - s0, prof = [[0.12, -0.3], [0, -0.12], [0.02, 0.06], [0.16, 0.13]];
  const rows = [...prof, ...Array.from({ length: ribs ? 5 : 3 }, (_, i, A) => [lerp(0.5, len - 0.5, i / (ribs ? 4 : 2)), 0.15]), [len - 0.16, 0.13], [len - 0.02, 0.06], [len, -0.12], [len - 0.2, -0.34], [len - 1.4, -0.36]], r = dice(ribs + 3), wob = Array.from({ length: ribs + 1 }, () => r());
  const grid = rows.map(([d, h]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU, e = S.at(s0 + d), mid = sin(PI * clamp(d / len)), x = (a / TAU) * ribs + 0.6 * sin(3 * a), w = ribs ? amp * (0.5 + 0.5 * mid) * cos(x * TAU) * (0.7 + 0.5 * wob[Math.floor(j / n * ribs)]) : 0; return S.to(s0 + d, a, S.arm(e, a) + off + h + w + flare * (d / len), side); }));
  k.net(grid, mat, { wrap: true, out: grid.map((row, i) => row.map((p) => (i > 2 && i < rows.length - 3 ? vec.sub(p, S.to(s0 + rows[i][0], 0, 0, side)) : [0, 0, 0.0001]))), uv: (i, j) => [(j / n) * 22, -s0 - rows[i][0]], gather: (i, j) => [(j / n) * 22, s0 + rows[i][0], 0] });
}

/** A close cuff from s0 that opens at the back of the forearm: the lap's edge, and `n` small buttons covered in the same cloth. */
function buttoned(k, s0, n, { deg = 208, off = CUFF } = {}) {
  const L = space(k).L; cuff(k, s0, undefined, { off });
  k.cord(Array.from({ length: 40 }, (_, i) => onCuff(k, lerp(s0 + 0.25, L + 0.15, i / 39), deg - 9, off + 0.13)), 0.05, SHADE, { lift: 0.01, sides: 5 });
  for (let i = 0; i < n; i++) k.button(onCuff(k, lerp(s0 + 1.1, L - 0.9, i / (n - 1)), deg, off + 0.15), 0.46, "cloth", { dome: 0.75, rim: false, lift: 0 });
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
  return mover((S, end, s, ang, e) => {
    const R = S.arm(e, ang) + CUFF + loose + soft(s) - worn(s, ang) * (1 - ease((s - end + 5) / 3) * 0.8);
    if (cut && s > to) return [to + (s - to) * 0.03, R * 0.94 - 0.3];
    return [long && s > from ? s + long(ang) * ((s - from) / (end - from)) ** 1.1 : s, R];
  }, 9);
}
/** Close to the arm down to `from`, then a gathered flare: add cm wider at the hem, `folds` rolling folds. */
function flared({ from = 24, add = 8, pow = 0.9, folds = 9, deep = 2.4, long = 0, scallop = 0, seed = 1, wear = 0.4, inner = 0.7 } = {}) {
  const worn = creases(seed, wear), r = dice(seed * 331 + 7), set = Array.from({ length: folds }, (_, i) => ({ a: ((i + 0.5 * (r() - 0.5)) / folds) * TAU, d: 0.7 + 0.6 * r(), lean: 0.5 * (r() - 0.5), w: (TAU / folds) * (0.3 + 0.1 * r()) })), small = Array.from({ length: folds * 2 }, (_, i) => ({ a: ((i + 0.6 * r()) / folds / 2) * TAU, l: 0.25 + 0.4 * r(), d: 0.4 + 0.5 * r(), w: (TAU / folds / 2) * 0.3 }));
  const valley = (x) => max(0, 1.004 * exp(-1.4 * (sqrt(x * x + 0.3) - 0.548)) - 0.004);
  return mover((S, end, s, ang, e) => {
    const snug = S.arm(e, ang) + CUFF + 0.6; if (s <= from) return [s, snug - worn(s, ang) * (1 - ease((s - from + 5) / 4))];
    const q = (s - from) / (end - from), w = 0.5 + 0.5 * sin(ang), k0 = S.at(from), r0 = lerp(S.arm(k0, ang) + CUFF + 0.6, snug, 0.3 * (1 - q)); let v = 0, u = 0;
    for (const f of set) { const x = near(ang - f.a - f.lean * q) / f.w; if (abs(x) < 5) v += f.d * valley(x); } for (const f of small) { if (q > f.l) continue; const x = near(ang - f.a) / f.w; if (abs(x) < 5) u += f.d * valley(x) * (1 - ease(q / f.l)) * (1 - exp(-q * 22)); }
    const room = lerp(inner, 1, w), wide = add * (1 - (1 - min(1, q)) ** (1 / pow)) ** 1.05 * room, fold = deep * (v - 0.9) * q ** 0.85 * lerp(0.75, 1, room), R = max(S.arm(e, ang) + 0.7, r0 + wide - fold - 0.9 * u);
    return [s + long * q - 0.22 * fold * q + (scallop ? 0.75 * abs(sin((scallop * ang) / 2)) ** 0.7 * ease((q - 0.75) * 4) : 0), R];
  }, 8);
}
/** A mover made from a form; `join` = the cm over which it eases in below the shoulder seam. */
function mover(form, join) {
  const fn = (p, kit) => { const S = space(kit), [s, ang, rad, e] = S.of(p); if (s <= 0.5) return p; const B = outline(kit, S), fit = ease((s - 0.5) / join), [s1, R] = form(S, B.end, s, ang, e), turn = B.turn(s, ang, rad); return S.to(s1 - 0.4 * turn, ang, fit < 1 ? lerp(rad, R, fit) : R - 0.22 * turn, p[0] < 0 ? -1 : 1); };
  fn.form = form; return fn;
}
/** The seam down the outside of the sleeve, where its two halves meet: a fine felled ridge of the same cloth. */
function felled(k) {
  const { Q, P, N } = skin(k), at = new Map(), path = []; for (let i = 0; i < P.length / 3; i++) { if (Q[3 * i + 2] < 0 || abs(near(Q[3 * i + 1] - PI / 2)) > 0.05 || Q[3 * i] > space(k).L - 1) continue; const key = [0, 1, 2].map((c) => round(P[3 * i + c] * 40)).join(), j = at.get(key); if (j === undefined) at.set(key, i); else if (j >= 0) { at.set(key, -1); path.push({ s: Q[3 * i], r: Q[3 * i + 2], p: [P[3 * i], P[3 * i + 1], P[3 * i + 2]], n: vec.unit([0, 1, 2].map((c) => N[3 * i + c] + N[3 * j + c])) }); } }
  path.sort((a, b) => a.s - b.s); const q = path.filter((v, i) => !i || v.s - path[i - 1].s > 0.02); if (q.length > 8) k.cord(q, 0.09, "cloth", { lift: 0.04, sides: 6 });
}
/** A pearl. */
function pearl(k, q, r, mat) { if (!q) return; const a = vec.unit(vec.cross(abs(q.n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], q.n)), b = vec.cross(q.n, a), c = vec.add(q.p, q.n, r * 0.72), C = r > 0.3 ? 14 : 8, rows = [0.05, 0.6, 1.1, 1.6, 2.15].map((h) => Array.from({ length: C }, (_, j) => vec.add(vec.add(vec.add(c, a, cos((j / C) * TAU) * sin(h) * r), b, sin((j / C) * TAU) * sin(h) * r), q.n, cos(h) * r))); k.net(rows, mat, { wrap: true, out: rows.map((w) => w.map((p) => vec.sub(p, c))) }); }
/** The cloth's own edge as a net: rows = [[cm above the edge, cm out from the cloth], ...]. */
function edgeNet(k, move, rows, mat, uv, n = 192) {
  const S = space(k), side = k.frames[k.arm].side || 1, end = S.L, at = (s, a) => { const [q, R] = move.form(S, end, s, a, S.at(s)); return S.to(q, a, R, side); };
  const base = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, p = at(end, a), up = vec.unit(vec.sub(at(end - 0.6, a), p)); let m = vec.unit(vec.cross(vec.sub(at(end, a + 0.03), at(end, a - 0.03)), up)); if (vec.dot(m, vec.sub(p, S.to(S.L, a, 0, side))) < 0) m = m.map((v) => -v); return { a, m, up, p }; });
  const grid = rows.map(([d, h]) => base.map((q) => { const D = typeof d === "function" ? d(q.a) : d; return vec.add(D > 0 ? at(end - D, q.a) : vec.add(q.p, q.up, D), q.m, h); }));
  return k.net(grid, mat, { wrap: true, out: rows.map((r) => base.map((q) => (r[2] ? q.m.map((v) => v * r[2]) : q.m))), uv, gather: mat === "cloth" ? (i, j) => [...uv(i, j).map((v, m) => (m ? -v : v)), 0] : null });
}
/** A turned hem that wraps the end of a sleeve made by `move`; stitch: a row of topstitching along its upper edge. */
function hem(k, move, { deep = 0.9, stitch = null } = {}) {
  const S = space(k), rows = [[deep, 0.01], [deep - 0.06, 0.07], [0.12, 0.08], [0, 0.05], [-0.05, -0.06], [0, -0.2], [0.14, -0.26], [deep, -0.26]];
  edgeNet(k, move, rows.map(([d, h], i) => [d, h, i < 3 ? 0 : 0.0001]), "cloth", (i, j) => [(j / 192) * TAU * 9, rows[i][0] - S.L]);
  if (stitch) { const side = k.frames[k.arm].side || 1, q = Array.from({ length: 121 }, (_, i) => { const a = (i / 120) * TAU, [s, R] = move.form(S, S.L, S.L - deep + 0.16, a, S.at(S.L - deep + 0.16)), p = S.to(s, a, R + 0.08, side); return { p, n: vec.unit(vec.sub(p, S.to(s, a, 0, side))) }; }); sew(k, q, stitch, 0.02); }
}
/** A narrow picot edging along the end of a sleeve made by `move`. */
function picot(k, move, color, n = 64) { const loop = (a) => -0.3 - 0.62 * abs(sin((n * a) / 2)) ** 0.7, mat = { color, rough: 0.75, sheen: 0.3 }; edgeNet(k, move, [[0.42, 0.09], [0.36, 0.17], [-0.06, 0.2], [loop, 0.16]], mat, (i, j) => [j * 0.4, i * 0.3], n * 6); }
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
  k.net(grid, "cloth", { wrap: true, out: grid.map((row, i) => { const c = S.to(s0 + (len * i) / (rows - 1), 0, 0, side); return row.map((p) => vec.sub(p, c)); }), uv: (i, j) => [j * 0.5, -i * 2], gather: (i, j) => [j * 0.5, i * 2, 0] });
}

/** The kit with its flat tools turned to sleeve space: line, lay, stitches and zip take [cm round the arm, s]. */
function roundKit(k, R = 6) { const q = Object.create(k); q.armFront = (x, s) => place(k, s, (x / R) * (180 / PI)); return q; }
/** A strip of the same cloth laid along a path of [s, deg] points, with a stitched line down each edge. */
function strip(k, pts, width, { mat = "cloth", lift = 0.16, stitch = null, inset = 0.32, edge = null } = {}) {
  const path = [], n = 40; for (let i = 0; i <= n; i++) { const x = (i / n) * (pts.length - 1), j = min(pts.length - 2, Math.floor(x)), t = x - j, a = pts[max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[min(pts.length - 1, j + 2)], h = (m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); path.push([h(0), h(1)]); }
  const rows = [-0.5, -0.47, -0.2, 0.2, 0.47, 0.5].map(() => []), outs = rows.map(() => []), lines = [[], []], W = [-0.5, -0.47, -0.2, 0.2, 0.47, 0.5], cm = 0.105;
  path.forEach(([s, deg], i) => { const a = path[max(0, i - 1)], b = path[min(n, i + 1)], ds = b[0] - a[0], dd = (b[1] - a[1]) * cm, l = hypot(ds, dd) || 1; const at = (o) => place(k, s + (dd / l) * o, deg - ((ds / l) * o) / cm);
    W.forEach((w, m) => { const q = at(w * width) || at(0); if (!q) return; rows[m].push(vec.add(q.p, q.n, abs(w) > 0.49 ? 0.01 : lift)); outs[m].push(q.n); }); [-1, 1].forEach((d, m) => { const q = at(d * (width / 2 - inset)); if (q) lines[m].push(q); }); });
  if (rows.every((r) => r.length === rows[0].length && r.length > 2)) k.net(rows, mat, { out: outs, uv: (i, j) => [j * 0.6, W[i] * width], gather: (i, j) => [j * 0.6, W[i] * width, 0] });
  if (edge) for (const m of [0, 5]) k.cord(rows[m].map((p, i) => ({ p, n: outs[m][i] })), 0.055, edge, { lift: 0.05, sides: 5 });
  if (stitch) for (const l of lines) sew(k, l, stitch, lift + 0.02); return lines;
}
/** Stitches along a path that already lies on the cloth. */
function sew(k, path, colour, lift = 0.05, { long = 0.34, gap = 0.2, r = 0.042 } = {}) { let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...vec.sub(path[i].p, path[i - 1].p)); const n = Math.floor(L / (long + gap)); if (n < 1) return; const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + hypot(...vec.sub(path[i].p, path[i - 1].p))); let j = 1; const pick = (d) => { while (j < at.length - 1 && at[j] < d) j++; const t = clamp((d - at[j - 1]) / (at[j] - at[j - 1] || 1)); return { p: vec.mix(path[j - 1].p, path[j].p, t), n: vec.unit(vec.mix(path[j - 1].n, path[j].n, t)) }; }; for (let i = 0; i < n; i++) { const d = i * (long + gap); k.cord([pick(d), pick(d + long)], r, { color: colour, rough: 0.7 }, { lift, sides: 4 }); } }
/** The same points as one flowing line. */
function rounded(p) { const o = []; for (let i = 1; i < p.length; i++) for (let j = i > 1 ? 1 : 0; j <= 6; j++) { const t = j / 6, a = p[i - 2] || p[i - 1], b = p[i - 1], c = p[i], d = p[i + 1] || c; o.push([0, 1].map((m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3))); } return o; }
/** A path over the sleeve through [s, deg] points. */
function over(k, pts, step = 0.8) { const out = []; for (let i = 1; i < pts.length; i++) { const [s0, d0] = pts[i - 1], [s1, d1] = pts[i], m = max(1, round(hypot(s1 - s0, (d1 - d0) * 0.105) / step)); for (let j = i > 1 ? 1 : 0; j <= m; j++) { const q = place(k, lerp(s0, s1, j / m), lerp(d0, d1, j / m)); if (q) out.push(q); } } return out; }
/** A seam: a fine welt with topstitching beside it. */
function welt(k, pts, stitch, { gap = 0.32, both = true, r = 0.07, line = SHADE, wide = 0.12 } = {}) { const path = over(k, pts); if (path.length < 3) return; k.cord(path, r, "cloth", { lift: 0.02, sides: 5 }); if (line) k.band(path.map((q, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], s = vec.unit(vec.cross(q.n, vec.sub(b.p, a.p))); return { p: vec.add(q.p, s, 0.05), n: q.n }; }), wide, line, { lift: 0.03, rows: 2 }); if (!stitch) return; for (const d of both ? [-gap, gap] : [gap]) sew(k, path.map((q, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], s = vec.unit(vec.cross(q.n, vec.sub(b.p, a.p))); return { p: vec.add(q.p, s, d), n: q.n }; }), stitch, 0.02); }
/** A zip along a path of [s, deg]. */
function zipOn(k, pts, opts) { const path = over(k, pts, 0.4), z = Object.create(k); z.line = () => path; z.zip([[0, 0]], opts); }

/** Glacier's panels. */
function winding(k) {
  const T = "#6d8794", o = { stitch: T, edge: { color: "#3d4f59", rough: 0.8, alpha: 0.6 }, lift: 0.17 };
  for (const back of [0, 1]) { const S = (pts, width, lift) => strip(k, pts.map(([s, d]) => [s, back ? 180 - d : d]), width, { ...o, lift });
    S([[-1, -78], [4, -40], [10, 6], [15, 50], [20, 98]], 2.8, 0.17); S([[18, 100], [23, 56], [28, 8], [32, -36], [36, -84]], 2.8, 0.3); S([[31, -78], [35.5, -36], [40, -2], [44.6, 16]], 2.4, 0.24); S([[33.5, 92], [37.5, 62], [41, 36], [45.4, 12]], 2.4, 0.36); }
  hem(k, GAUNTLET, { deep: 1.3, stitch: T }); zipOn(k, [[space(k).L - 0.9, 44], [41, 44]], { metal: "#c3c9ce", tape: "#14161a", width: 0.6 });
}
/** Flarepath's panels. */
function workwear(k) {
  const T = "#ffe2b4", W = (pts, both = true) => welt(k, rounded(pts), T, { both, r: 0.1, wide: 0.26, gap: 0.38, line: { color: "#4a1a00", rough: 0.9, alpha: 0.5 } });
  W([[3, -34], [14, -30], [26, -18], [35, 4]]); W([[2, 44], [12, 41], [24, 46], [34, 62]], false); W([[7, -74], [10, -34], [8, 8], [9, 43]]); W([[21, 84], [29, 42], [36, -6], [42.5, -44]]); W([[25, -74], [32, -30], [39, 4]]); W([[43.6, -84], [45, -40], [44, 2]]); W([[44, 14], [46, 50], [44.4, 100]]); W([[46, 52], [51, 60], [57, 70]]); W([[45.4, -40], [51, -52]], false); W([[1, 128], [14, 140], [28, 158], [42.5, 178]]); W([[44.4, 100], [45.6, 180], [43.6, 276]]); W([[30, 262], [36, 215], [42.5, 184]]);
  hem(k, POINTED, { deep: 1.2, stitch: T }); zipOn(k, [[45, 7], [28.5, 7]], { metal: "#c4c7cd", tape: "#17181b", width: 0.68, ring: 0.5 });
}
/** Rodeo's fringe: thin suede strips sewn into the seam under the arm that hang straight down by their own weight, each a little different, cut blunt. */
function fringes(k, s0, s1, deg) {
  const side = k.frames[k.arm].side || 1, r = dice(29);
  for (let s = s0; s < s1; s += 1.22 + 0.2 * r()) {
    const q = place(k, s, deg + 6 * (r() - 0.5)); if (!q) continue; const long = ease((s - s0) / 16) * (1 - 0.6 * ease((s - 28) / 18)), len = lerp(8.5, 16.5, long) * (0.88 + 0.24 * r()), lean = 0.12 * (r() - 0.5), back = 0.1 * (r() - 0.5), turn = 0.5 * (r() - 0.5), more = 0.9 * (r() - 0.5), ph = r() * 6, w = 0.44 + 0.08 * r(), n = 11, rows = [];
    for (let i = 0; i <= n; i++) { const d = (len * i) / n, v = i / n, off = 0.4 * (1 - exp(-1.6 * d)), a = turn + more * v, W = [cos(a), 0, sin(a)], N = [-sin(a), 0, cos(a)], p = [q.p[0] + q.n[0] * off + side * lean * d + 0.14 * sin(ph + d * 0.42) * v, q.p[1] - d, q.p[2] + q.n[2] * off + back * d + 0.2 * sin(ph * 2 + d * 0.3) * v]; rows.push([-0.5, 0, 0.5].map((u) => vec.add(vec.add(p, W, u * w), N, u ? 0 : 0.08))); }
    k.net(rows, "cloth", { out: [0, 0, 1], uv: (i, j) => [s + j * 0.22, -(i * len) / n], gather: (i, j) => [s + j * 0.22, (i * len) / n, 0] });
  }
  strip(k, [[s0 - 0.6, deg], [s0 + 13, deg], [s0 + 27, deg], [s1 + 0.4, deg]], 1.1, { lift: 0.14, stitch: "#e2a56c", inset: 0.28, edge: SHADE });
}
/** Carapace: three rings of cloth laid over one another, each with a turned lip, twisted against each other. */
function carapace(k) {
  const S = space(k), side = k.frames[k.arm].side || 1, n = 96;
  const tier = (s0, s1, r0, r1, sway, turn, twist, curl) => {
    const lip = (a) => s1 + sway * (cos(2 * (a - turn)) * 0.75 + 0.35 * cos(a - turn + 0.6)), V = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.82, 0.92, 0.985, 1, 0.985, 0.9, 0.75];
    const grid = V.map((v, i) => Array.from({ length: n }, (_, j) => { const a0 = (j / n) * TAU, a = a0 + twist * v, w = 0.5 + 0.5 * sin(a), under = i > 9, R = lerp(r0, r1 * lerp(0.74, 1, w), v ** 0.9) + curl * v ** 5 - (under ? 0.22 + 0.5 * (1 - v) * 4 : i === 9 ? 0.1 : 0) + 0.35 * v * cos(3 * a0 + turn); return S.to(lerp(s0, lip(a0), v), a, R, side); }));
    k.net(grid, "cloth", { wrap: true, out: grid.map((row, i) => row.map((p) => (i < 9 ? vec.sub(p, S.to(s1, 0, 0, side)) : [0, 0, 0.0001]))), uv: (i, j) => [(j / n) * 60, -s0 - V[i] * (s1 - s0) - (i > 9 ? 3 : 0)], gather: (i, j) => [(j / n) * 60, s0 + V[i] * (s1 - s0), 0] });
  };
  // (each lip is an arch over the front, low at the sides, so the folds close over one another like a shell)
  tier(17, 30.8, 5.4, 8.6, 1.4, 1.7, 0.15, -2); tier(11, 26.8, 5.6, 10.2, 2.7, 1.35, -0.2, -1.6); tier(5.5, 20.4, 5.6, 10.2, 3.3, 1.75, 0.2, -1.2); tier(0, 12.6, 5.2, 9.2, 3.4, 1.4, -0.2, -0.9);
}
/** Artwork drawn once round the arm: at(s, deg) = where it lies on the sheet; put() draws there in true cm; line() maps a path. */
function round1(g, k) {
  const f = k.frames[k.arm], at = (s, deg) => { const q = place(k, s, deg); if (!q) return null; const d = vec.sub(q.p, f.o), a = vec.dot(d, f.out), r = hypot(a, d[2]); return [near(atan2(a, d[2]) - (deg * PI) / 180) / TAU * WRAP + (deg / 360) * WRAP, vec.dot(d, f.down), WRAP / (TAU * r), r]; };
  const each = (x, m, fn) => { for (let n = -1; n <= 1; n++) if (x + n * WRAP > -m && x + n * WRAP < WRAP + m) { g.save(); g.translate(n * WRAP, 0); fn(); g.restore(); } };
  return { at, put(s, deg, fn, m = 7) { const p = at(s, deg); if (p) each(p[0], m, () => { g.translate(p[0], p[1]); g.scale(p[2], 1); fn(0, 0); }); }, line(pts, fn) { const q = pts.map(([s, d]) => at(s, d)).filter(Boolean); if (q.length > 1) each(q[0][0], 16, () => fn(q.map((p) => [p[0], p[1]]))); } };
}
/** Citron's eyelets. */
function eyelets(g, k) {
  const A = round1(g, k), hole = (x, y, a, b, t) => { g.save(); g.translate(x, y); g.rotate(t); g.beginPath(); g.ellipse(0, 0, a + 0.16, b + 0.16, 0, 0, TAU); g.fillStyle = "rgba(255,214,84,.7)"; g.fill(); g.lineWidth = 0.035; g.strokeStyle = "rgba(120,70,0,.4)"; for (let i = 0; i < 22; i++) { const q = (i / 22) * TAU; g.beginPath(); g.moveTo(cos(q) * a, sin(q) * b); g.lineTo(cos(q) * (a + 0.16), sin(q) * (b + 0.16)); g.stroke(); } g.beginPath(); g.ellipse(0, 0, a, b, 0, 0, TAU); g.fillStyle = "rgba(74,42,16,.94)"; g.fill(); g.restore(); };
  const star = (s, deg, R, long) => A.put(s, deg, (x, y) => { hole(x, y, R * 0.14, R * 0.14, 0); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; hole(x + cos(a) * R * 0.64, y + sin(a) * R * 0.64, R * 0.2, R * 0.1, a); } if (long) for (const d of [1, -1]) for (const [q, m] of [[1.15, 0.13], [1.5, 0.1], [1.8, 0.075]]) hole(x, y + d * R * q, R * m, R * m * 0.6, PI / 2); });
  for (let i = 0; i < 5; i++) { const d = i * 72 + 12; star(9.5, d, 3.1, 1); star(19, d + 36, 2.9, 1); star(3.4, d + 36, 1.35, 0); star(13.6, d + 36, 0.9, 0); star(22.4, d, 1.2, 0); } for (const [s, d, R] of [[-4.6, 62, 2.3], [-4.4, 112, 2.3], [-0.6, 28, 1.3], [0.6, 88, 1.8], [-0.6, 148, 1.3]]) star(s, d, R, 0);
  for (let d = 0; d < 360; d += 12) A.put(24, d, (x, y) => hole(x, y, 0.22, 0.15, 0));
  // the frill: sprays that stand on a border of holes, one to each scallop
  for (let i = 0; i < 20; i++) { const d = i * 18 + 9, e = space(k).L + 3.9, h = (s, o, a, b, t) => A.put(s, d + o, (x, y) => hole(x, y, a, b, t), 2); h(e - 0.75, 0, 0.36, 0.3, 0); h(e - 1.5, 5, 0.17, 0.17, 0); h(e - 1.5, -5, 0.17, 0.17, 0); h(e - 2.2, 0, 0.42, 0.2, PI / 2); h(e - 2.6, 5.4, 0.34, 0.17, PI / 2 + 0.6); h(e - 2.6, -5.4, 0.34, 0.17, PI / 2 - 0.6); h(e - 3.7, 0, 0.22, 0.22, 0); if (i % 2) { h(e - 5.6, 0, 0.2, 0.2, 0); for (const [x, y, t] of [[0, -1.05, PI / 2], [8, -0.7, -0.7], [-8, -0.7, 0.7], [9, 0.35, 0.2], [-9, 0.35, -0.2]]) h(e - 5.6 + y, x, 0.42, 0.19, t); } else h(e - 4.6, 0, 0.3, 0.15, PI / 2); }
}
/** Rodeo's stitching. */
function western(g) {
  const C = "#e6ab72", two = (pts) => { for (const o of [0, 0.42]) { draw.path(g, pts.map(([x, y]) => [x + 0.02, y + o + 0.05]), "rgba(40,12,0,.4)", 0.11); draw.dashes(g, pts.map(([x, y]) => [x, y + o]), C, 0.075, 0.3, 0.17); } };
  for (const d of [1, -1]) { two([[0.2, 13.5], [d * 1.2, 8.5], [d * 3.2, 3.6], [d * 5.2, 0.8]]); two([[0.2, 9.8], [d * 1.7, 5.6], [d * 1.1, 1.8], [0.2, -2]]); draw.dashes(g, [[0.2, 7.6], [d * 0.8, 5], [0.2, 1.6]], C, 0.075, 0.28, 0.16); two([[d * 5, 30], [d * 1.4, 36], [d * -2.6, 41.5], [d * -4.4, 44]]); }
  
}
/** Heirloom's embroidery: a climbing vine, white on fine tulle. */
const VINE = [[-1.6, -9], [0.6, -4], [-0.6, 1.5], [1, 7], [-0.8, 14], [0.8, 21], [-1, 28], [0.7, 35], [-0.6, 42], [0.4, 49]];
function lilies(g, k) {
  g.fillStyle = "rgba(172,140,106,.34)"; g.fillRect(-14, -14, 28, 80); g.strokeStyle = "rgba(255,250,240,.32)"; g.lineWidth = 0.035; g.beginPath(); for (let i = -70; i < 70; i += 0.3) { g.moveTo(-12, i); g.lineTo(12, i + 24); g.moveTo(-12, i + 24); g.lineTo(12, i); } g.stroke(); void k;
  const W = ["#fff8ea", "#c3ab83", "#ffffff"], stem = (p, w) => { draw.path(g, p.map(([x, y]) => [x + 0.07, y + 0.09]), "rgba(105,78,46,.5)", w * 1.7); draw.stem(g, p, "#f3e8d2", w); }; stem(VINE, 0.36);
  for (const [y, x1, y1] of BOUGHS) { const x = xOn(y); stem([[x, y + 1.6], [(x + x1) / 2, (y + y1) / 2 + 0.9], [x1, y1]], 0.22); for (const [px, py, n, a] of sprays([y, x1, y1])) { g.save(); g.globalAlpha = 0.5; draw.leaf(g, px + 0.12, py + 0.16, n * 1.08, a, "#6d5030"); g.restore(); draw.sewnLeaf(g, px, py, n, a, W, { wide: 0.42, gap: 0.075 }); } }
}
const BOUGHS = [[-3.4, 3.4, -5.6], [-0.4, -3.8, -3], [3.4, 3.8, 1.6], [6, -3.6, 3.4], [10, 4.2, 7.6], [12.5, -4.2, 9.6], [24, 3.9, 21.6], [26, -4, 24], [30.5, 3.7, 28], [33, -3.6, 31], [38.5, 3.3, 36], [41, -3.2, 38.8], [45.5, 2.8, 43.2]];
/** The leaves on one bough: [x, y, length, direction]. */
const sprays = ([y, x1, y1]) => { const x = xOn(y), a = atan2(y1 - y - 1, x1 - x); return [[1, 0, 3], [0.66, 0.85, 2.6], [0.66, -0.85, 2.6], [0.32, 0.8, 2.3], [0.32, -0.9, 2]].map(([u, o, n]) => [lerp(x, x1, u), lerp(y + 1.4, y1, u), n, a + o]); };
/** The place seen straight from the front at x cm outward and y cm down (the plane that flat artwork is drawn on). */
function ahead(k, x, y) { const f = k.frames[k.arm], S = space(k), b = vec.add(vec.add(f.o, f.down, y), f.out, x); let z = b[2] + 5, q = null; for (let i = 0; i < 5; i++) { const w = S.of([b[0], b[1], z]); q = place(k, w[0], (w[1] * 180) / PI); if (!q) return null; if (abs(q.p[2] - z) < 0.01) break; z = q.p[2]; } return q; }
/** A leaf of cloth sewn on by its middle: x, y on the front of the sleeve, len along `a`. */
function petal(k, [x, y, len, a], mat) {
  const c = cos(a), s = sin(a), wide = len * 0.36, rows = Array.from({ length: 7 }, (_, i) => { const v = i / 6, w = wide * sin(PI * (0.05 + 0.94 * v ** 0.72)) ** 1.05; return [-1, -0.5, 0, 0.5, 1].map((u) => { const X = x + c * len * v - s * u * w, Y = y + s * len * v + c * u * w, q = ahead(k, X, Y); return q && { p: vec.add(q.p, q.n, 0.05 + 0.24 * sin(PI * v) * (1 - (abs(u) * 2 - 1) ** 2 * 0.7) + (abs(u) === 1 ? 0.02 : 0) - (u === 0 ? 0.17 * sin(PI * min(1, v + 0.12)) : 0)), n: q.n }; }); });
  if (rows.some((r) => r.some((q) => !q))) return; k.net(rows.map((r) => r.map((q) => q.p)), mat, { out: rows.map((r) => r.map((q) => q.n)) });
}
const xOn = (y) => { for (let i = 1; i < VINE.length; i++) if (y <= VINE[i][1]) { const t = ease((y - VINE[i - 1][1]) / (VINE[i][1] - VINE[i - 1][1])); return lerp(VINE[i - 1][0], VINE[i][0], t); } return 0; };
/** Heirloom's lily and pearls. */
function garland(k) {
  const r = dice(41), P = { color: "#f7efe0", rough: 0.24, coat: 0.6, sheen: 0.3 }; lily(k, k.armFront(0.2, 17.4), 4.9, 0.3); lily(k, k.armFront(0.5, 35.6), 2.9, 1.1);
  for (const b of BOUGHS) for (const l of sprays(b)) petal(k, l, { color: "#fbf5e8", rough: 0.55, sheen: 0.6 });
  for (let i = 0; i < 78; i++) { const s = 1.5 + (i / 78) * 47, deg = -78 + 156 * r(); if ((abs(s - 17.4) < 4 && abs(deg) < 48) || (abs(s - 35.6) < 2.6 && abs(deg) < 32)) continue; pearl(k, place(k, s, deg), i % 6 === 0 ? 0.44 : 0.18 + 0.13 * r(), P); } for (let i = 0; i < 26; i++) pearl(k, place(k, 2 + i * 1.9, 180 + 130 * (r() - 0.5)), 0.16 + 0.1 * r(), P);
}
/** A lily: six long petals that curl back, with gold stamens. */
function lily(k, q, R, turn = 0) {
  if (!q) return; const n = q.n, a = vec.unit(vec.cross([0, 1, 0], n)), b = vec.cross(n, a);
  for (let i = 0; i < 6; i++) { const t = turn + (i * TAU) / 6, low = i % 2, d = vec.add(a.map((v) => v * cos(t)), b, sin(t)), s = vec.cross(n, d), rows = [];
    for (let j = 0; j <= 9; j++) { const v = j / 9, w = R * (low ? 0.2 : 0.27) * sin(PI * v ** 0.75 * 0.97 + 0.08) ** 0.85, h = R * (0.1 + 0.34 * sin(v * PI * 0.72) - 0.16 * v ** 3) + (low ? 0 : 0.12); rows.push(Array.from({ length: 7 }, (_, m) => { const u = m / 3 - 1; return vec.add(vec.add(vec.add(q.p, d, R * v * 0.98 + 0.1), s, u * w), n, h + 0.09 * R * u * u * (1 - v) - (abs(u) < 0.01 ? 0.05 * R * (1 - v) : 0) + 0.03 * R * sin(v * 9 + i) * u); })); }
    k.net(rows, { color: "#f8f1e2", rough: 0.5, sheen: 0.5 }, { out: n }); }
  for (let i = 0; i < 6; i++) { const t = turn + 0.5 + (i * TAU) / 6, d = vec.add(a.map((v) => v * cos(t)), b, sin(t)), tip = vec.add(vec.add(q.p, d, R * 0.34), n, R * 0.62); k.cord([{ p: vec.add(q.p, n, R * 0.12), n: d }, { p: vec.add(vec.add(q.p, d, R * 0.14), n, R * 0.42), n: d }, { p: tip, n: d }], 0.035, { color: "#e8d9a8", rough: 0.5 }, { lift: 0, sides: 5 }); pearl(k, { p: tip, n }, 0.13, { color: "#c79335", rough: 0.5 }); }
}
/** Meadow's branch, on the front of the sleeve and again on its back. */
function poppies(g, k) {
  const A = round1(g, k), G = ["#66803a", "#36491d", "#9ab062"], D = ["#4f6a30", "#2a3a17", "#7f9850"], N = Array.from({ length: 50 }, (_, s) => { const q = A.at(s, 40); return q ? q[3] : 6; }), vine = [[1.2, 2], [3.4, 9], [1.4, 15], [4.4, 22], [2.2, 29], [4.8, 36], [3, 42], [3.6, 47]];
  for (const back of [0, 1]) {
    const deg = (x, y) => { const d = 40 + ((x - 2.8) / N[clamp(round(y), 0, 49)]) * 57.3; return back ? 180 - d : d; }, F = (a) => (back ? PI - a : a);
    const stem = (pts, w) => { const q = []; for (let i = 1; i < pts.length; i++) for (let j = i > 1 ? 1 : 0; j <= 5; j++) { const t = j / 5, a = pts[i - 1], b = pts[i], z = pts[i - 2] || a, c = pts[i + 1] || b, h = (m) => 0.5 * (2 * a[m] + (b[m] - z[m]) * t + (2 * z[m] - 5 * a[m] + 4 * b[m] - c[m]) * t * t + (3 * a[m] - z[m] - 3 * b[m] + c[m]) * t ** 3), x = h(0), y = h(1); q.push([y, deg(x, y)]); } A.line(q, (p) => draw.stem(g, p, "#5b7434", w)); };
    stem(vine, 0.36); for (const [x, y, x1, y1] of [[2.6, 6, -1.2, 3], [2.4, 12.5, 6.6, 9.6], [1.6, 15, -3, 18.2], [4.2, 21, 8.8, 18.4], [3, 26.5, -3.2, 25], [3, 31, 8.8, 30], [4.6, 35.5, -2.8, 38.2], [3.4, 41, 8.4, 43.4]]) stem([[x, y], [(x + x1) / 2, (y + y1) / 2 - 0.8], [x1, y1]], 0.24);
    for (const [x, y, n, a] of [[1.2, 2.2, 2.6, -1.9], [1.5, 3, 2.6, -0.9], [3.4, 9, 3, 0.4], [2.6, 10.6, 3.2, 2.7], [1.6, 14, 3, 0.3], [2.4, 17.6, 3.6, 2.5], [4, 20.4, 3.4, 2.9], [4.4, 23, 3.8, 0.7], [2.4, 28, 3.8, 2.6], [2.6, 30.4, 3.6, 0.2], [4.4, 34, 4, 0.1], [4.6, 37.4, 4.2, 2.6], [3.4, 40.4, 4, 2.9], [3.2, 43, 3.8, 0.5], [3.5, 45.4, 3.2, 2.3], [-2, 25.4, 3.2, 2.2], [8.2, 30.4, 3.2, 0.9], [-1.6, 37.8, 3.4, 3.6], [7.6, 42.8, 3.2, -0.3], [-2.4, 17.8, 2.8, 3.7]]) A.put(y, deg(x, y), () => draw.sewnLeaf(g, 0, 0, n * 1.12, F(a), (x * 7 + y) % 2 < 1 ? D : G));
    for (const [x, y, q, a] of [[-1.4, 2.8, 1.7, -2.4], [6.8, 9.4, 1.9, -0.6], [9, 18.2, 2, -0.7], [-3.4, 24.8, 2.1, 3.5], [8.8, 43.6, 2.1, 0.5]]) A.put(y, deg(x, y), () => draw.bud(g, 0, 0, q, F(a)));
    for (const [x, y, q, w] of [[3.4, 8.8, 2.4, 0.4], [-2.6, 18.8, 2.7, 1.3], [4.6, 22.6, 3.4, 2.2], [8.4, 30.4, 2.6, 0.2], [2, 31, 3.4, 0.9], [-2.6, 39, 2.9, 1.9], [5, 38.6, 4.5, 0.5]]) A.put(y, deg(x, y), () => draw.poppy(g, 0, 0, q, { turn: w }));
  }
}
/** A woven baroque pattern: fronds of curling acanthus on climbing stems, dark and light. */
function arabesque(g, w, h, { figure, second = figure, line, vein }) {
  g.lineCap = g.lineJoin = "round"; const lw = 0.075;
  // one finger of a leaf: narrow at its foot, round at its tip, bending as it grows
  const lobe = (x, y, a, L, fat, bend, fill) => { const l = [], r = []; let px = x, py = y; for (let i = 0; i <= 12; i++) { const u = i / 12, t = a + bend * u, b = L * fat * (0.22 + 0.78 * u ** 0.8) * sqrt(max(0, 1 - u ** 5)) * 0.5; l.push([px - sin(t) * b, py + cos(t) * b]); r.push([px + sin(t) * b, py - cos(t) * b]); px += (cos(t) * L) / 12; py += (sin(t) * L) / 12; } g.beginPath(); [...l, ...r.reverse()].forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = lw; g.stroke(); };
  const frond = (x, y, a0, dir, L, fill) => {
    const ax = []; let px = x, py = y; for (let i = 0; i <= 22; i++) { const u = i / 22, a = a0 + dir * (0.5 * u + 3.7 * u ** 2.6); ax.push([px, py, a, u]); const d = (L / 22) * (1.15 - 0.6 * u); px += cos(a) * d; py += sin(a) * d; }
    for (const i of [15, 13, 11, 9, 7, 5, 3, 1]) { const [qx, qy, a, u] = ax[i], n = L * 0.4 * sin(PI * (0.24 + 0.62 * u)); lobe(qx, qy, a - dir * (0.95 - 0.35 * u), n * 1.12, 0.42, dir * 0.75, fill); lobe(qx, qy, a + dir * (0.9 - 0.3 * u), n * 0.66, 0.46, -dir * 0.5, fill); }
    g.strokeStyle = fill; for (let i = 1; i < ax.length; i++) { g.lineWidth = L * 0.085 * (1 - 0.6 * ax[i][3]); g.beginPath(); g.moveTo(ax[i - 1][0], ax[i - 1][1]); g.lineTo(ax[i][0], ax[i][1]); g.stroke(); } draw.path(g, ax.map((p) => [p[0], p[1]]), vein, L * 0.022, { curve: false });
    const e = ax[22]; g.beginPath(); g.arc(e[0], e[1], L * 0.075, 0, TAU); g.fillStyle = fill; g.fill(); g.strokeStyle = line; g.lineWidth = lw; g.stroke();
  };
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { g.save(); g.translate(ox, oy); for (const [x, y0, m] of [[w * 0.25, 0, 1], [w * 0.75, h * 0.5, -1]]) {
    const at = (v) => [x + m * w * 0.1 * sin(v * TAU), y0 + h * v], stem = Array.from({ length: 25 }, (_, i) => at(i / 24)); draw.path(g, stem, line, w * 0.05); draw.path(g, stem, figure, w * 0.036);
    const F = (v, a, dir, L, c) => { const [px, py] = at(v); frond(px, py, m > 0 ? a : PI - a, m > 0 ? dir : -dir, w * L, c); };
    F(0.1, 0.55, -1, 0.42, second); F(0.6, PI - 0.55, 1, 0.42, second); F(0.0, PI - 0.75, 1, 0.5, figure); F(0.5, 0.75, -1, 0.5, figure); F(0.8, 0.3, 1, 0.34, figure); F(0.3, PI - 0.3, -1, 0.34, figure);
    const [fx, fy] = at(0.27); for (let i = 0; i < 7; i++) lobe(fx, fy, (i * TAU) / 7 + 0.4, w * 0.105, 0.72, 0.15, second); g.beginPath(); g.arc(fx, fy, w * 0.032, 0, TAU); g.fillStyle = line; g.fill(); } g.restore(); }
}
