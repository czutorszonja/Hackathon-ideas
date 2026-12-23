// Decoration for the marketplace skirts (see decor-kit.js for the tools and the coordinates).
// The helpers below the recipes are this file's own: fall (a skirt that hangs in folds), pleats, waistband, tier.
import { draw, lerp, clamp, ease, resample, smooth, vec, darker, lighter, tone } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, atan2, round, floor } = Math, TAU = Math.PI * 2, RAD = Math.PI / 180;

const NAVY = "#23284a", IVORY = "#efe5cf", STEEL = { color: "#c4c6cb", metal: 1, rough: 0.3 }, OLD_BRASS = { color: "#b3a27c", metal: 0.95, rough: 0.36 }, LEATHER = { color: "#1d1a19", rough: 0.5, coat: 0.25 };
/** Velvet drinks the light that falls straight on it: the pile is drawn a little deeper than the dye, with soft marks where it was brushed. */
const PILE = { size: [24, 24], px: 24, draw(g, w, h, base) { g.fillStyle = darker(base, 0.34); g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = (i * 7.3) % w, y = (i * 11.9) % h, r = 2 + (i % 5) * 0.9; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const c = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); c.addColorStop(0, i % 2 ? "rgba(255,255,255,.035)" : "rgba(0,0,0,.09)"); c.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = c; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } } };

export const skirts = {
  // Eclipse skirt: slim to the knee, then deep godets
  eclipse: {
    cloth: "velvet", print: PILE, deep: 0,
    shape: [fall({ from: 86, to: 8, add: 21, pow: 1.5, folds: 15, depth: 3.6, hug: 0.8, dip: 0.7, sag: 1.6, rise: 16 })],
    art: shaded({ deep: 0.6 }),
    build(k) { hem(k); waistband(k, { w: 3.8 }); },
  },
  // Sirocco skirt: flared, a handkerchief hem that falls in points
  sirocco: {
    cloth: "wool", deep: 0, shape: [fall({ from: 102, to: 34, add: 14, pow: 1.25, folds: 12, depth: 3, hug: 0.8, dip: 0.4, rise: 16, points: [[-32, 17, 26], [78, 11, 30], [-86, 11, 30], [135, 14, 30], [-140, 14, 30]] })],
    art: shaded(),
    build(k) { hem(k); waistband(k, { w: 3.4 }); },
  },
  // Curtain call skirt: a smooth yoke and three gathered tiers with satin bows
  curtain: {
    cloth: "silk", deep: 0, shape: [fall({ from: 106, to: 40, add: 3, folds: 7, depth: 0.2, hug: 0, dip: 0 })],
    build(k) {
      waistband(k, { w: 3.4 });
      for (const [y, d, w] of [[90, 25, 8.5], [70, 25, 10.5], [50, 25, 12.5]]) if (y < k.top - 1 && y > k.bottom) { tier(k, y, { depth: d, wide: w }); ribbon(k.front(0, y - 0.2), k, 5.6, { color: "#dc9ba3", rough: 0.34, sheen: 0.5 }); }
    },
  },
  // Match point skirt: knife pleats with two ivory stripes at the hem
  match: {
    cloth: "cotton", deep: 1.3, shape: [pleats({ add: 6, depth: 1.25, lap: 0.32 })],
    art: { mode: "round", repeats: 4, width: 30, rough: 0.8, draw(g, k) { g.fillStyle = IVORY; for (const y of [2.6, 4.9]) g.fillRect(-1, k.bottom + y, 40, 1.35); } },
    build(k) { waistband(k, { w: 4 }); },
  },
  // Amarena circle skirt: cherry gingham, full from the waist
  amarena: {
    cloth: "cotton", deep: 0, shape: [fall({ from: 107, to: 46, add: 19, pow: 1.02, folds: 14, depth: 3.1, hug: 0.7, dip: 0.5, sag: 1.4, rise: 12 })], gather: { top: 9, k: 0.5 }, grain: { round: 0.8 },
    print: { size: [3.4, 3.4], px: 60, draw(g, w, h) { g.fillStyle = "rgba(158,12,32,.66)"; g.fillRect(0, 0, w / 2, h); g.fillRect(0, 0, w, h / 2); } },
    art: shaded({ deep: 0.5 }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); },
  },
  // Absinthe column skirt: velvet with a gold satin facing in the slit
  absinthe: {
    cloth: "velvet", print: PILE, deep: 0, shape: [drag([[-62, 100, 20, 92, 0.5], [-70, 78, 34, 60, 0.7], [-40, 66, 32, 52, 0.55], [-60, 42, 20, 26, 0.5], [-20, 92, 46, 84, 0.45], [100, 88, 58, 66, 0.5]])],
    art: shaded({ deep: 0.5, span: 9, scale: 0.9 }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); lining(k, { color: "#a98648", rough: 0.38, sheen: 0.5 }); },
  },
  // Sunspoke skirt: gathered and full, a printed border of flowers
  sunspoke: {
    cloth: "cotton", deep: 0, gather: { top: 26, k: 0.9 }, shape: [fall({ from: 107, to: 36, add: 19, pow: 0.95, folds: 17, depth: 2.6, hug: 0.7, dip: 0.5, sag: 1.5, rise: 8 })],
    art: shaded({ deep: 0.5, width: 156, px: 23, rough: 0.8, more(g, k, w) { if (k.part === "skirt-length") for (let i = 0; i < 6; i++) { g.save(); g.translate((i * w) / 6, 0); g.beginPath(); g.rect(0, k.bottom - 1, w / 6 + 0.02, 60); g.clip(); sunBorder(g, k); g.restore(); } } }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); },
  },
  // First light skirt: a full, falling high-low train
  wake: {
    cloth: "satin", deep: 0, gather: { top: 22, k: 0.8 }, shape: [fall({ from: 107, to: 14, add: 27, pow: 0.92, folds: 16, depth: 4, hug: 1, dip: 0.8, rise: 10, back: 1.25, lift: 0.76 })],
    art: shaded({ deep: 0.42 }),
    build(k) { hem(k); waistband(k, { w: 3.4 }); },
  },
  // Riot mini: tartan box pleats with two buckled straps
  riot: {
    cloth: "wool", deep: 1.3, shape: [pleats({ style: "box", add: 6, depth: 1.3, lap: 0.24, fat: 2.6 })], grain: { straight: (7 * 24) / TAU },
    print: { size: [24, 24], px: 42, draw: tartan },
    build(k) { waistband(k, { w: 5 }); straps(k); },
  },
  // Checkmate mini: a black and cream checkerboard with a ring zip
  checkmate: {
    cloth: "wool", deep: 0, shape: [fall({ from: 104, to: 70, add: 5, pow: 1.1, folds: 5, depth: 0.2, hug: 0, dip: 0, sag: 0.8, rise: 4 })], grain: { straight: (6 * 18) / TAU },
    print: { size: [18, 18], px: 56, draw(g, w) { g.fillStyle = "#e6dbc4"; for (const [x, y] of [[0.25, 0], [-0.25, 0.5], [0.75, 0.5]]) g.fillRect(x * w, y * w, w / 2, w / 2); } },
    build(k) { waistband(k, { w: 3.6 }); placket(k, 2.3, 9); k.zip([[0, rim(k)(0) - 0.5], [0, k.bottom + 0.5]], { ring: 1.5, width: 0.55 }); },
  },
  // Ledger pencil skirt: a wrap edge that runs across the front, five buttons
  ledger: {
    cloth: "wool", deep: 0, shape: [closed({ lap: 2 })],
    build(k) { waistband(k, { w: 4 }); wrapEdge(k); },
  },
  // Opera maxi: a full, long line in folds from the waist
  opera: {
    cloth: "velvet", print: PILE, deep: 0, shape: [closed({ lap: 5 }), fall({ from: 106, to: 4, add: 25, pow: 1.02, folds: 15, depth: 3.9, hug: 0.85, dip: 0.8, sag: 1.6, rise: 12 })],
    art: shaded({ deep: 0.6 }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); },
  },
  // Inkwell pencil skirt: raw denim, topstitched seams
  "ink-line": {
    cloth: "denim", deep: 0, print: { size: [12, 12], px: 60, draw: rawDenim },
    art: { half: 26, front: (g, k) => inkSeams(g, k, 1), back: (g, k) => inkSeams(g, k, -1) },
    build(k) { waistband(k, { w: 4, stitch: THREAD }); inkStitches(k); },
  },
};
const THREAD = "#b98a4c";

// ---- this file's own tools --------------------------------------------------------

const kept = new WeakMap(); // measured once: per piece, or (by the line of the visible top) once for a skirt's two parts
const once = (key, name, make) => { let m = kept.get(key); if (!m) kept.set(key, (m = {})); return name in m ? m[name] : (m[name] = make()); };
const wrap = (v, i) => v[((i % v.length) + v.length) % v.length];
const looped = (v) => (a) => { const x = (a / TAU) * v.length, i = floor(x), q = x - i; return wrap(v, i) * (1 - q) + wrap(v, i + 1) * q; };
const blur = (v, w) => Array.from(v, (_, i) => { let s = 0; for (let d = -w; d <= w; d++) s += wrap(v, i + d); return s / (2 * w + 1); });

/** Where the visible skirt begins, by angle: the hem line of the top worn over it, as one smooth curve. */
function rim(k) {
  const at = k.topAt || k.mod.topAt; if (!at) return () => 107;
  return once(at, "rim", () => { const n = 96, v = Array.from({ length: n }, (_, i) => at((i / n) * TAU)), c = [0, 1, 2, 3].map((h) => { let p = 0, q = 0; v.forEach((y, i) => { p += y * cos((h * i * TAU) / n); q += y * sin((h * i * TAU) / n); }); return [(p * (h ? 2 : 1)) / n, (q * 2) / n]; }); return (a) => c.reduce((s, [p, q], h) => s + p * cos(h * a) + (h ? q * sin(h * a) : 0), 0) - 0.75; });
}
/** The hip: how far out the cloth is at its widest, by angle, and at what height; below it a full skirt hangs straight or wider. */
function hipOf(kit) {
  return once(kit.topAt || kit, "hip", () => {
    const { P } = kit.surface, C = 128, R = new Array(C).fill(0), Y = new Array(C).fill(90), from = 103; for (let i = 0; i < P.length; i += 3) { if (P[i + 1] > from) continue; const j = ((round((atan2(P[i], P[i + 2] + 0.8) / TAU) * C) % C) + C) % C, r = hypot(P[i], P[i + 2] + 0.8); if (r > R[j]) { R[j] = r; Y[j] = P[i + 1]; } }
    for (let i = 0; i < C; i++) if (!R[i]) { R[i] = wrap(R, i - 1); Y[i] = wrap(Y, i - 1); } return { r: looped(blur(R, 3)), y: looped(blur(Y, 5)) };
  });
}
/** Takes the narrow turned strip off a cut hem or slit: it is sewn again on the hanging cloth (hem). */
function unhemmed(kit) {
  once(kit, "hem", () => {
    const { P, I } = kit.surface, n = P.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < I.length; t += 3) { up[root(I[t])] = root(I[t + 1]); up[root(I[t + 1])] = root(I[t + 2]); }
    const hi = new Float32Array(n).fill(-1e9); for (const v of I) { const r = root(v); hi[r] = max(hi[r], P[3 * v + 1]); }
    const slit = []; for (let t = 0; t < I.length; t += 3) if (hi[root(I[t])] < kit.top - 3) { for (let e = 0; e < 3; e++) { const v = 3 * I[t + e], d = atan2(P[v], P[v + 2]) / RAD - 45; if (abs(d) < 40) slit.push([P[v + 1], d]); } I[t + 1] = I[t + 2] = I[t]; }
    kit.slit = slit; return true;
  });
  return kit;
}

/**
 * A skirt that hangs: wider towards the hem by `add` cm, in `folds` folds, none alike, that begin at their own
 * heights and grow as they fall. `hug` makes the crests lean over the valleys; `dip` lets the crests hang lower at
 * the hem, `sag` the middle of the front. `points`: [angle, cm, width], the hem falls in a point there; `lift`: how
 * much of the front's length is left (a high-low hem); `back`: how much fuller it is behind.
 */
function fall({ from = 107, to = 46, add = 10, pow = 1.2, folds = 14, depth = 2.5, back = 1, hug = 0.6, dip = 0.5, sag = 0, rise = 12, turn = 0.4, points = null, lift = 1 } = {}) {
  return (p, kit) => {
    if (kit.part === "skirt-length") unhemmed(kit);
    const x = p[0], z = p[2] + 0.8, was = hypot(x, z) || 1, a = atan2(x, z), start = min(from, rim(kit)(a) - 0.4), drop = start - p[1]; if (drop <= 0) return p;
    const hip = hipOf(kit), t = drop / (start - to), r = p[1] < hip.y(a) ? hip.r(a) + 0.02 * (was - hip.r(a)) : was;
    const behind = 1 + (back - 1) * (0.5 - 0.5 * cos(a)), late = rise * clamp(0.5 + 0.32 * sin(4 * a + 1.1) + 0.24 * sin(7 * a + 2)), q = max(0, drop - late) / (start - to - late);
    const phase = folds * a + turn + 0.75 * sin(2 * a + 0.4) + 0.55 * sin(3 * a + 1.9) + 0.3 * sin(5 * a + 4), u = 0.5 + 0.5 * cos(phase), wave = 2 * u ** 0.86 - 1, deep = 0.74 + 0.3 * sin(3 * a + 0.8) + 0.22 * sin(5 * a + 2.6);
    const small = cos((folds * 2 - 3) * a + 1.7 + 0.5 * sin(2 * a)), k = add * t ** pow * behind + depth * deep * q ** 1.15 * wave + 0.2 * depth * q * q * small;
    const b = a + (hug * deep * sin(phase + 0.25) * min(1, q * 1.3)) / folds, R = r + k, low = min(1, t);
    let y = p[1] - (dip * wave + sag * cos(a)) * low * low; if (lift !== 1) y = lerp(y, start - (start - y) * lift, (0.5 + 0.5 * cos(a)) ** 1.5);
    if (points) for (const [deg, cm, w] of points) { let d = abs(a - deg * RAD); if (d > Math.PI) d = TAU - d; y -= cm * max(0, 1 - d / (w * RAD)) ** 1.1 * low ** 3; }
    return [sin(b) * R, y, cos(b) * R - 0.8];
  };
}

/** Closes the cut's slit: its two edges meet and lap by `lap` degrees, so it reads as the fall of a wrap. */
function closed({ at = 45, lap = 3, reach = 46, over = 0.35 } = {}) {
  const gap = (kit) => once(kit, "slit", () => {
    const n = 90, L = new Array(n).fill(-99), R = new Array(n).fill(99), lo = kit.bottom - 0.5, H = (kit.top - lo) / n; let hi = lo;
    for (const [y, d] of unhemmed(kit).slit) { const j = clamp(floor((y - lo) / H), 0, n - 1); if (d < 0) L[j] = max(L[j], d); else R[j] = min(R[j], d); hi = max(hi, y); }
    const h = L.map((v, i) => (v > -90 && R[i] < 90 ? (R[i] - v) / 2 : null)); let top = 0; h.forEach((v, i) => { if (v !== null) top = i; });
    for (let i = 0; i < n; i++) if (h[i] === null) h[i] = i > top ? 0 : i ? h[i - 1] : h.find((v) => v !== null) || 0; for (let i = 1; i < top; i++) h[i] = min(h[i], h[i - 1]);
    return (y) => { const v = (y - lo) / H - 0.5, i = floor(v), q = v - i, g = (j) => h[clamp(j, 0, n - 1)]; return lerp(g(i), g(i + 1), q); };
  });
  return (p, kit) => {
    if (kit.part !== "skirt-length") return p; const h = gap(kit)(p[1]); if (h < 0.05) return p;
    const r = hypot(p[0], p[2]), d = atan2(p[0], p[2]) / RAD - at; if (abs(d) > h + reach) return p;
    const s = d < 0 ? -1 : 1, w = ease(1 - (abs(d) - h) / reach), l = min(lap, h) + 0.5, b = (at + s * (abs(d) - (h + l) * w)) * RAD, R = r - s * over * min(1, h / 5) * w ** 6;
    return [sin(b) * R, p[1], cos(b) * R];
  };
}

/** Soft creases where a close skirt pulls: each [angle, height, angle, height, cm] a rounded ridge between two points. */
function drag(lines) {
  return (p, kit) => {
    if (kit.part === "skirt-length") unhemmed(kit);
    const a = atan2(p[0], p[2] + 0.8) / RAD, r = hypot(p[0], p[2] + 0.8), X = a * 0.3; let k = 0; const free = clamp((rim(kit)(a * RAD) - 1 - p[1]) / 5);
    for (const [a0, y0, a1, y1, cm] of lines) { const dx = (a1 - a0) * 0.3, dy = y1 - y0, L = dx * dx + dy * dy, s = ((X - a0 * 0.3) * dx + (p[1] - y0) * dy) / L; if (s < -0.1 || s > 1.1) continue; const d = ((X - a0 * 0.3) * dy - (p[1] - y0) * dx) / Math.sqrt(L) - 2.2 * sin(Math.PI * clamp(s)), e = ease((s + 0.1) / 0.45) * ease((1.1 - s) / 0.45); k += cm * e * (Math.exp(-((d / 1.7) ** 2)) - 0.45 * Math.exp(-(((d - 3) / 2.2) ** 2))); }
    k = max(-0.25, k) * free; return [p[0] * (1 + k / r), p[1], (p[2] + 0.8) * (1 + k / r) - 0.8];
  };
}

/**
 * Pressed pleats round a mini, sixteen to the turn, closed at the waistband and opening to the hem. The cloth
 * is really folded: each pleat laps over the next by `lap` of its width. The cut's own pleats are ironed out first,
 * and the recess shows the same cloth. `fat`: cm more at the waistband (where the top above stands out).
 */
function pleats({ count = 16, style = "knife", add = 8, depth = 1, lap = 0.3, fat = 0 } = {}) {
  const ring = (kit) => once(kit, "ring", () => {
    const M = kit.mod.mesh; if (M.faceSwap) M.faceSwap.fill(0);
    const { P } = kit.surface, C = 128, rows = new Map(); for (let i = 0; i < P.length; i += 3) { const y = round(P[i + 1] * 20) / 20; if (!rows.has(y)) rows.set(y, new Array(C).fill(99)); const j = ((round((atan2(P[i], P[i + 2]) / TAU) * C) % C) + C) % C, R = rows.get(y); R[j] = min(R[j], hypot(P[i], P[i + 2])); }
    // (from the top down the cloth never comes in again: it hangs from the hip)
    const ys = [...rows.keys()].sort((a, b) => b - a), W = 5; let hip = null; const soft = ys.map((y) => { const v = rows.get(y), s = blur(v.map((_, i) => { let m = 99; for (let d = -W; d <= W; d++) m = min(m, wrap(v, i + d)); return m; }), W); return (hip = hip && y < 101 ? s.map((r, i) => max(r, hip[i])) : s); });
    const at = soft.map(looped); return (a, y) => { let i = ys.findIndex((v) => v < y); if (i < 0) i = ys.length - 1; i = max(1, i); return lerp(at[i - 1](a), at[i](a), clamp((ys[i - 1] - y) / (ys[i - 1] - ys[i]))); };
  });
  // one pleat: [part of the cloth, where it lies (in pleat widths), how high]; the corners fall between two threads of the mesh
  const o = 0.013, plan = style === "box" ? [[-o, 0.02, 1], [0.625 + o, 0.98, 1], [0.75 - o, 1 - lap, 0.2], [0.875 + o, 1 + lap, 0.2], [1 - o, 1.02, 1]] : [[-o, -lap, 0.02], [0.0625, -lap * 0.75, 0.25], [0.8125 + o, 1, 1], [1 - o, 1 - lap, 0.02]];
  return (p, kit) => {
    const a = atan2(p[0], p[2]), top = rim(kit)(a), hull = ring(kit), t = clamp((top - p[1]) / (top - kit.bottom)), w = ease((top + 0.3 - p[1]) / 2.4); if (w <= 0) return p;
    const c = ((a / TAU) * count + count) % count, n = floor(c + o), s = c - n; let i = 1; while (i < plan.length - 1 && s > plan[i][0]) i++;
    const [s0, x0, h0] = plan[i - 1], [s1, x1, h1] = plan[i], q = (s - s0) / (s1 - s0), x = lerp(x0, x1, q), h = lerp(h0, h1, q), open = lerp(0.25, 1, ease(t * 1.4)), b = ((n + lerp(s, x, w)) / count) * TAU;
    const R = lerp(hypot(p[0], p[2]), hull(b, p[1]) + 0.3 + fat * (1 - t * 0.6) + add * t ** 1.05 + depth * open * h, w); return [sin(b) * R, p[1] - 0.45 * h * t * t - 0.7 * t * cos(a), cos(b) * R];
  };
}

/**
 * The shade in the folds as artwork, drawn before `more` (a border print): darker where the cloth lies further in than
 * the cloth beside it. It is measured level round the skirt, so it runs on over the join of the two parts without a step.
 */
function shaded({ deep = 0.55, span = 11, scale = 2.4, width = 120, px = 7, rough = -1, more = null } = {}) {
  return { mode: "round", repeats: 1, width, px, rough, draw(g, k) {
    const P = k.surface.P, A = 180, H = 1.4, y0 = k.bottom, n = max(2, round((k.top - y0) / H)), h = (k.top - y0) / n, sum = new Float32Array(A * n), num = new Float32Array(A * n);
    for (let i = 0; i < P.length; i += 3) { const j = (floor((atan2(P[i], P[i + 2] + 0.8) / TAU) * A) + A) % A, y = clamp(floor((P[i + 1] - y0) / h), 0, n - 1); sum[y * A + j] += hypot(P[i], P[i + 2] + 0.8); num[y * A + j]++; }
    const w = round((span / 360) * A), c = document.createElement("canvas"); c.width = A + 2; c.height = n; const x = c.getContext("2d"), d = x.createImageData(A + 2, n);
    for (let y = 0; y < n; y++) {
      const v = Array.from({ length: A }, (_, j) => (num[y * A + j] ? sum[y * A + j] / num[y * A + j] : 0)); if (v.filter(Boolean).length < 9) continue;
      const full = v.map((q, j) => { if (q) return q; let l = 1, r = 1; while (!wrap(v, j - l)) l++; while (!wrap(v, j + r)) r++; return l + r > 14 ? 0 : lerp(wrap(v, j - l), wrap(v, j + r), l / (l + r)); }), solid = full.map((q, j) => { if (q) return q; let l = 1; while (!wrap(full, j - l) && !wrap(full, j + l)) l++; return wrap(full, j - l) || wrap(full, j + l); });
      const mean = blur(blur(solid, w), w >> 1), soft = blur(solid, 1); for (let j = 0; j < A + 2; j++) d.data[4 * (y * (A + 2) + j) + 3] = 255 * deep * ease(clamp((wrap(mean, j - 1) - wrap(soft, j - 1)) / scale + 0.1));
    }
    x.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, (-width * 1) / A, y0, (width * (A + 2)) / A, k.top - y0); if (more) more(g, k, width);
  } };
}

/** A narrow rolled hem along the lower edge (and a slit's edges). */
function hem(k, r = 0.13) { if (k.part !== "skirt-length") return; const e = k.edge("hem", { smoothing: 1 }); if (e.length > 9) k.cord(e, r, "cloth", { closed: true, lift: 0, sides: 6 }); }

/** The waistband: it starts under the hem of the top worn over it and follows that line, folded in at both edges. */
function waistband(k, { w = 3.6, lift = 0.32, mat = "cloth", n = 160, stitch = null } = {}) {
  if (k.part !== "skirt-base" || !k.mod.topAt) return; const top = rim(k), prof = [[-0.4, 0], [0.15, lift * 0.8], [0.5, lift], [w * 0.5, lift * 1.15], [w - 0.35, lift], [w - 0.05, lift * 0.75], [w + 0.12, -0.05]], rows = [], outs = [];
  for (const [d, l] of prof) { const row = [], o = []; for (let i = 0; i <= n; i++) { const a = -Math.PI + (i / n) * TAU, q = k.around(a / RAD, top(a) - d) || (row.length ? { p: row[i - 1], n: o[i - 1] } : null); if (!q) return; const m = [sin(a), 0.12, cos(a)]; row.push(vec.add(q.p, m, l)); o.push(m); } rows.push(row); outs.push(o); }
  const at = [0]; for (let i = 1; i <= n; i++) at.push(at[i - 1] + hypot(...vec.sub(rows[3][i], rows[3][i - 1])));
  k.net(rows, mat, { out: outs, uv: (i, j) => [at[j] - at[n >> 1], rows[i][j][1]] });
  k.band3 = { rows, n }; if (stitch) for (const v of [0.6, w - 0.6]) sewnLine(k, onBand(k, v, w), stitch, true);
}
/** A path on the waistband, d cm under its upper edge. */
function onBand(k, d, w) { const [a, b] = [k.band3.rows[2], k.band3.rows[4]], m = k.band3.rows[3], v = clamp((d - 0.5) / (w - 0.85)); return a.slice(0, -1).map((p, i) => { const t = 2 * v, q = v < 0.5 ? vec.mix(p, m[i], t) : vec.mix(m[i], b[i], t - 1); return { p: q, n: vec.unit([q[0], 0, q[2] + 0.8]) }; }); }
/** Topstitching along a path of points: short threads that lie in the cloth. */
function sewnLine(k, path, color, closed = false, { long = 0.36, gap = 0.2, r = 0.05, lift = 0.03 } = {}) {
  if (path.length < 3) return; const pts = closed ? [...path, path[0]] : path; let L = 0; for (let i = 1; i < pts.length; i++) L += hypot(...vec.sub(pts[i].p, pts[i - 1].p));
  const m = max(1, round(L / (long + gap))), fine = resample(pts, m * 3 + 1); for (let i = 0; i + 2 < fine.length; i += 3) k.cord([fine[i], fine[i + 1], { p: vec.mix(fine[i + 1].p, fine[i + 2].p, 0.35), n: fine[i + 1].n }], r, { color, rough: 0.65 }, { lift, sides: 4 });
}

/** A gathered tier sewn on at height y: wide folds at its hem, fine gathers at its seam, a rolled edge. */
function tier(k, y, { depth = 24, wide = 8, folds = 21, deep = 1.7, n = 340, rows = 13 } = {}) {
  const ring = Array.from({ length: n }, (_, i) => k.around(-180 + (i / n) * 360, y)).map((q, i, A) => q || A[i - 1]), grid = [], outs = [], sh = y * 0.7;
  for (let i = 0; i <= rows; i++) {
    const v = i / rows, row = [], o = [];
    for (let j = 0; j < n; j++) {
      const a = -Math.PI + (j / n) * TAU, q = ring[j], r = hypot(q.p[0], q.p[2] + 0.8), ph = folds * a + sh + 0.8 * sin(2 * a + sh) + 0.6 * sin(3 * a + 2 * sh) + 0.35 * sin(5 * a), u = 0.5 + 0.5 * cos(ph), wave = 2 * u ** 0.8 - 1, big = 0.78 + 0.3 * sin(3 * a + sh) + 0.25 * sin(5 * a + 1);
      const f = deep * big * v ** 0.7 * wave + 0.25 * deep * v * cos((2 * folds - 5) * a + sh), R = r + 0.3 + wide * (0.2 * (1 - (1 - v) ** 4) + 0.8 * v ** 0.9) + f, b = a + (0.9 * big * sin(ph + 0.2) * v) / folds;
      row.push([sin(b) * R, y + 0.25 - depth * v - (0.5 * wave + 1.1 * cos(a)) * v * v, cos(b) * R - 0.8]); o.push([sin(b), 0.2, cos(b)]);
    }
    grid.push(row); outs.push(o);
  }
  k.net(grid, "cloth", { wrap: true, out: outs, uv: (i, j) => [(j / n) * 190, -(i / rows) * depth], gather: (i, j) => [(j / n) * 168, (i / rows) * depth, max(0.12, 0.95 * max(0, 1 - i / rows / 0.8) ** 0.9)] });
  k.cord(grid[rows].map((p, j) => ({ p, n: outs[rows][j] })), 0.12, "cloth", { closed: true, lift: 0, sides: 5 });
  // the gathering seam: a narrow turned heading
  k.cord(ring.map((q) => ({ p: vec.add([q.p[0], y + 0.25, q.p[2]], q.n, 0.18), n: q.n })), 0.2, "cloth", { closed: true, lift: 0, sides: 5 });
}

/** A satin ribbon bow that lies on the skirt: two full loops, a knot and two tails with slanted ends. */
function ribbon(q, k, size = 5, mat) {
  if (!q) return; const n = vec.unit([q.n[0], 0, q.n[2]]), X = vec.unit(vec.cross([0, 1, 0], n)), c = vec.add(q.p, n, 0.55), P = (x, y, z) => [c[0] + X[0] * x * size + n[0] * z * size, c[1] + y * size, c[2] + X[2] * x * size + n[2] * z * size];
  for (const s of [1, -1]) {
    const loop = []; for (let i = 0; i <= 22; i++) { const v = i / 22, a = v * TAU, o = 0.5 - 0.5 * cos(a), back = v > 0.5, wide = 0.085 + 0.26 * o ** 0.8 * (back ? 0.94 : 1), x = 0.08 + 0.94 * o ** 0.92, z = 0.06 + 0.2 * sin(a) * (0.4 + 0.6 * o), lean = 0.13 * o; loop.push(Array.from({ length: 9 }, (_, j) => { const w = j / 4 - 1, pinch = (1 - o) ** 2; return P(s * (x - 0.05 * w * w * o), lean + w * wide, z + 0.045 * cos(w * 7) * pinch * 1.2 + 0.03 * (1 - w * w) * o); })); }
    k.net(loop, mat, { out: null, uv: (i, j) => [i, j] });
    const tail = []; for (let i = 0; i <= 12; i++) { const v = i / 12, mid = 0.1 + 0.42 * v ** 0.9, wide = 0.07 + 0.12 * v ** 0.6; tail.push(Array.from({ length: 5 }, (_, j) => { const w = j / 2 - 1; return P(s * (mid + w * wide), -1.05 * v - (i === 12 ? 0.13 * (1 - abs(w)) * -1 : 0) + s * w * -0.05, 0.05 + 0.17 * v + 0.05 * sin(v * 7 + s) + 0.03 * cos(w * 3) * (1 - v)); })); } k.net(tail, mat, { out: n, uv: (i, j) => [j, i] });
  }
  const knot = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; knot.push(Array.from({ length: 7 }, (_, j) => { const v = j / 3 - 1; return P(cos(a) * (0.13 - 0.025 * (1 - v * v)), v * 0.15, 0.08 + sin(a) * 0.2 * (1 - 0.25 * v * v) + 0.012 * cos(v * 9)); })); } k.net(knot, mat, { out: n });
}

/** A lining in another colour, just inside the lower part: it shows where the slit parts. */
function lining(k, mat, { from = 56, at = 45, m = 40, n = 110 } = {}) {
  if (k.part !== "skirt-length") return; const rows = [], y1 = min(from, k.top - 1), y0 = k.bottom + 0.35;
  for (let i = 0; i <= m; i++) { const y = lerp(y1, y0, i / m), row = []; let l = at - 3, r = at + 3; while (r < at + 45 && !k.around(r, y)) r += 0.5; while (l > at - 45 && !k.around(l, y)) l -= 0.5; for (let j = 0; j <= n; j++) { const q = k.around(lerp(r + 0.7, l + 359.3, j / n), y); row.push(q ? vec.add(q.p, [q.n[0], 0, q.n[2]], -0.4) : row[j - 1] || [0, y, 0]); } rows.push(row); }
  k.net(rows, mat, { out: rows.map((r) => r.map((p) => [-p[0], 0, -p[2]])), uv: (i, j) => [j, i] });
}

/** A narrow stand beside the zip, cut from the same print, `shift` cm further along. */
function placket(k, w, shift) {
  const m = 40, y1 = rim(k)(0) - 0.4, y0 = k.bottom + 0.1, rows = []; for (let i = 0; i <= m; i++) { const y = lerp(y1, y0, i / m), row = []; for (const [x, l] of [[-w - 0.05, -0.05], [-w, 0.1], [-w + 0.2, 0.16], [-w / 2, 0.16], [0, 0.16], [w / 2, 0.16], [w - 0.2, 0.16], [w, 0.1], [w + 0.05, -0.05]]) { const q = k.front(x, y); if (!q) return; const up = i < 9 ? 0.34 * ease((9 - i) / 2) : 0; row.push(vec.add(q.p, q.n, l + up)); } rows.push(row); }
  k.net(rows, "cloth", { out: [0, 0, 1], uv: (i, j) => [rows[i][j][0] + shift, rows[i][j][1]] });
}

/** Two leather straps with buckles on the hip. */
function straps(k) {
  const top = rim(k); for (const [y0, x0, x1] of [[top(0.5) - 2.6, 1.6, 12.6], [top(0.5) - 7.4, 2.6, 13.8]]) {
    const put = (x, dy) => { const q = k.front(x, y0 + dy + (x - x0) * 0.16); return q; }, h = 1.15, rows = [], outs = []; for (let i = 0; i <= 26; i++) { const u = i / 26, x = lerp(x0, x1, u), w = h * min(1, 0.12 + (u * 26) / 3.2), row = [], o = []; for (const [v, l] of [[-1, 0.1], [-0.92, 0.42], [-0.5, 0.5], [0, 0.52], [0.5, 0.5], [0.92, 0.42], [1, 0.1]]) { const q = put(x, v * w); if (!q) return; row.push(vec.add(q.p, [q.n[0], 0, q.n[2]], l + 0.25)); o.push(q.n); } rows.push(row); outs.push(o); }
    k.net(rows, LEATHER, { out: outs }); const c = put(lerp(x0, x1, 0.52), 0); if (!c) return; const q = { p: vec.add(c.p, c.n, 0.72), n: vec.unit([c.n[0], 0, c.n[2]]) }; k.buckle(q, 3.1, 3.5, OLD_BRASS);
    for (const u of [0.16, 0.28, 0.4]) { const e = put(lerp(x0, x1, u), 0); if (e) k.button({ p: vec.add(e.p, e.n, 0.68), n: e.n }, 0.17, OLD_BRASS, { dome: 0.5, rim: false }); }
    for (const v of [-0.78, 0.78]) { const line = []; for (let i = 4; i <= 25; i++) { const e = put(lerp(x0, x1, i / 26), v * h); if (e) line.push({ p: vec.add(e.p, e.n, 0.72), n: e.n }); } sewnLine(k, line, "#5d5148", false, { r: 0.035, long: 0.25, gap: 0.16 }); }
  }
}

/** The wrap edge of a pencil skirt: the upper layer ends on a slant, five horn buttons beside it. */
function wrapEdge(k) {
  const edge = (y) => lerp(-1.6, 10.6, (y - 43) / 61), y1 = k.part === "skirt-base" ? rim(k)(0.7) - 0.6 : k.top, y0 = k.bottom + (k.part === "skirt-base" ? 0 : 0.1), m = round((y1 - y0) / 1.1), rows = [], outs = [], fold = [];
  for (let i = 0; i <= m; i++) { const y = lerp(y1, y0, i / m), row = [], o = []; for (const [d, l] of [[0.06, -0.06], [0.05, 0.16], [-0.1, 0.3], [-0.45, 0.34], [-1.4, 0.33], [-3, 0.28], [-5, 0.18], [-7.5, 0.05], [-9, -0.08]]) { const q = k.front(edge(y) + d, y); if (!q) return; row.push(vec.add(q.p, q.n, l)); o.push(q.n); } rows.push(row); outs.push(o); const s = k.front(edge(y) - 1, y); if (s) fold.push({ p: vec.add(s.p, s.n, 0.36), n: s.n }); }
  k.net(rows, "cloth", { out: outs, uv: (i, j) => [rows[i][j][0], rows[i][j][1]] });
  for (let i = 0; i < 5; i++) { const y = 98 - i * 11.4; if (y > y1 - 0.5 || y < y0) continue; const x = edge(y) - 2.6, q = k.front(x, y); if (!q) continue; const on = { p: vec.add(q.p, q.n, 0.34), n: q.n }; k.button(on, 1.15, { color: "#17130f", rough: 0.24, coat: 0.6 }, { dome: 0.36, holes: 4 });
    const slot = []; for (let j = 0; j <= 6; j++) { const e = k.front(x - 1.1 - j * 0.22, y); if (e) slot.push({ p: vec.add(e.p, e.n, 0.33), n: e.n }); } k.cord(slot, 0.09, { color: "#2a2826", rough: 0.9 }, { lift: 0.02, sides: 5 }); }
}

// ---- drawings ---------------------------------------------------------------------

/** The flower border: x 0..26 cm across one repeat, y up from the hem. */
function sunBorder(g, k) {
  const c = NAVY, b = k.bottom, W = 26; g.save(); g.translate(0, b); g.fillStyle = g.strokeStyle = c;
  // a leaf with a nick of the ground colour along its vein, like a cut block
  const L = (x, y, n, a, w = 0.36) => { const C = cos(a), S = sin(a), P = (u, v) => [x + (C * u - S * v) * n, y + (S * u + C * v) * n]; for (const s of [1, -1]) { g.beginPath(); g.moveTo(...P(0, 0.012 * s)); g.bezierCurveTo(...P(0.2, w * 0.75 * s), ...P(0.62, w * 0.9 * s), ...P(1, 0.02 * s)); g.quadraticCurveTo(...P(0.5, 0.035 * s), ...P(0, 0.012 * s)); g.fill(); } }, line = (p, w = 0.36) => draw.path(g, p, c, w);
  const curl = (x, y, r, a, s) => line(Array.from({ length: 12 }, (_, i) => { const t = i / 11, q = r * (1 - 0.82 * t); return [x + cos(a + s * t * 5.2) * q, y + sin(a + s * t * 5.2) * q]; }), 0.34);
  for (const y of [1.3, 5.5]) g.fillRect(-1, y, W + 2, 0.34);
  for (let i = 0; i < 8; i++) { const x = (i + 0.5) * (W / 8); if (i % 2) { for (let q = 0; q < 6; q++) L(x, 3.55, 1.3, (q * TAU) / 6, 0.5); } else for (const s of [0, 1]) for (const v of [0.55, -0.55]) L(x + (s ? 0.18 : -0.18), 3.55, 1.45, (s ? 0 : Math.PI) + v, 0.42); }
  const flower = (x, y, r, n) => { for (let q = 0; q < n; q++) { const a = (q / n) * TAU + TAU / n / 2, C = cos(a), S = sin(a), P = (u, v) => [x + (C * u - S * v) * r, y + (S * u + C * v) * r], w = (2.45 / n) * 0.98; g.beginPath(); g.moveTo(...P(0.34, 0)); g.bezierCurveTo(...P(0.5, w * 0.55), ...P(0.78, w), ...P(0.96, w * 0.5)); g.quadraticCurveTo(...P(0.94, w * 0.18), ...P(0.9, 0)); g.quadraticCurveTo(...P(0.94, -w * 0.18), ...P(0.96, -w * 0.5)); g.bezierCurveTo(...P(0.78, -w), ...P(0.5, -w * 0.55), ...P(0.34, 0)); g.fill(); g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = r * 0.026; for (const v of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(...P(0.42, v * w * 0.4)); g.lineTo(...P(0.8 - abs(v) * 0.2, v * w)); g.stroke(); } g.restore(); }
    g.lineWidth = r * 0.05; g.beginPath(); g.arc(x, y, r * 0.27, 0, TAU); g.stroke(); for (let q = 0; q < 12; q++) { g.beginPath(); g.arc(x + cos((q / 12) * TAU) * r * 0.19, y + sin((q / 12) * TAU) * r * 0.19, r * 0.028, 0, TAU); g.fill(); } g.beginPath(); g.arc(x, y, r * 0.11, 0, TAU); g.fill(); };
  for (const x of [0, W]) {
    flower(x, 17.4, 5.9, 11);
    for (const s of [1, -1]) { const F = (u) => (s > 0 ? u : Math.PI - u);
      line([[x, 7], [x + s * 2.4, 8.2], [x + s * 5, 7.7], [x + s * 7, 9.2]]); curl(x + s * 7.5, 10.4, 1.3, s > 0 ? -1.9 : -1.24, s); line([[x + s * 2, 8.1], [x + s * 5.6, 11.2], [x + s * 7.9, 15.6], [x + s * 7.4, 21], [x + s * 4.4, 25.4], [x + s * 1.3, 27.4]]);
      for (const [u, v, n, a, w] of [[1.4, 7.7, 2.7, 1.35], [3.4, 8.2, 2.5, 0.85], [4.6, 7.8, 2.2, -0.75], [5.6, 11.2, 2.9, 0.1], [6.9, 13.2, 2.9, 0.75], [7.8, 15.6, 2.8, 0.2], [7.9, 18, 3, 1.0], [7.5, 20.6, 2.9, 0.55], [6.4, 23, 2.9, 1.25], [4.6, 25.2, 2.7, 0.7], [3, 26.5, 2.6, 1.5], [6.6, 20.6, 1.9, 3.7], [5.2, 23.8, 1.9, 3.9]]) L(x + s * u, v, n, F(a), w); L(x, 7, 3.4, F(0.95)); L(x, 27, 3.1, F(0.75)); L(x, 30, 2.8, F(0.8)); L(x, 32.4, 2.2, F(0.85)); }
    line([[x, 25.6], [x, 34]]); L(x, 33.4, 3.4, Math.PI / 2, 0.42); L(x, 6.4, 4.6, Math.PI / 2, 0.36); }
  const m = W / 2; flower(m, 12.6, 3.7, 8); line([[m, 6], [m, 8.8]]); line([[m, 16.2], [m, 25.4]]); for (const s of [1, -1]) { const F = (u) => (s > 0 ? u : Math.PI - u); L(m, 6.8, 2.8, F(0.45)); for (const [v, n] of [[17.2, 3], [19.6, 2.8], [21.9, 2.4], [23.9, 2]]) L(m, v, n, F(0.72)); } L(m, 25, 2.8, Math.PI / 2, 0.42);
  g.restore();
}

/** A tartan over 24 cm on the visitor's own ground: black and bottle green bars, fine cream and mustard lines, woven as a twill. */
function tartan(g, w, h) {
  const bars = [[0, 3, "#17100f", 0.7], [4, 1, "#17100f", 0.55], [9.2, 4.2, "#173022", 0.78], [15, 1, "#17100f", 0.55], [18.4, 2.4, "#17100f", 0.68]], lines = [[7, 0.26, "#e6dcc4", 0.72], [11.15, 0.32, "#c79a45", 0.7], [14.3, 0.2, "#e6dcc4", 0.5], [22.6, 0.26, "#e6dcc4", 0.72]];
  for (const [x, d, c, o] of [...bars, ...lines]) { g.fillStyle = c; g.globalAlpha = o * 0.62; g.fillRect(x, 0, d, h); g.fillRect(0, x, w, d); }
  g.save(); g.beginPath(); for (let i = -h; i < w; i += 0.24) { g.moveTo(i, 0); g.lineTo(i + h, h); g.lineTo(i + h + 0.12, h); g.lineTo(i + 0.12, 0); } g.clip(); for (const [x, d, c, o] of [...bars, ...lines]) { g.fillStyle = c; g.globalAlpha = o * 0.6; g.fillRect(0, x, w, d); } g.restore(); g.globalAlpha = 1;
}

/** Raw denim: deep dye with a slub of paler warp and the odd white fleck of the weft. */
function rawDenim(g, w, h, base) {
  g.fillStyle = darker(base, 0.42); g.fillRect(0, 0, w, h); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, line = (x, y, l, c, t) => { g.fillStyle = c; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) g.fillRect(x + dx, y + dy, t, l); };
  for (let i = 0; i < 2600; i++) line(r() * w, r() * h, 0.5 + r() * 2.4, r() < 0.5 ? "rgba(225,232,245,.085)" : "rgba(0,0,12,.13)", 0.035 + r() * 0.04); for (let i = 0; i < 900; i++) line(r() * w, r() * h, 0.05, "rgba(235,238,245,.16)", 0.08 + r() * 0.12);
}
const INK = (y) => lerp(8.6, 7.4, clamp((104 - y) / 20)) + 1.6 * sin(Math.PI * clamp((106 - y) / 56)); // the princess seam: x at height y
function inkSeams(g, k, side) {
  const y1 = k.top, y0 = k.bottom, run = (f) => Array.from({ length: 24 }, (_, i) => { const y = lerp(y1, y0, i / 23); return [f(y), y]; });
  for (const s of [1, -1]) { draw.seam(g, run((y) => s * INK(y)), { dark: "rgba(4,6,18,.7)", light: "rgba(210,220,245,.12)", width: 0.16 }); }
  if (side < 0) draw.seam(g, [[0, y1], [0, y0]], { dark: "rgba(4,6,18,.7)", light: "rgba(210,220,245,.12)", width: 0.16 });
  const y = k.part === "skirt-base" ? y0 + 0.12 : y1 - 0.12; draw.path(g, [[-26, y], [26, y]], "rgba(4,6,18,.7)", 0.18);
  if (k.part === "skirt-length") draw.path(g, [[-26, y0 + 2.1], [26, y0 + 2.1]], "rgba(4,6,18,.35)", 0.14);
}
function inkStitches(k) {
  const base = k.part === "skirt-base", y1 = base ? rim(k)(0) - 4.4 : k.top - 0.2, y0 = k.bottom + (base ? 0.5 : 0.4);
  for (const s of [1, -1]) for (const d of [0.32, -0.32]) for (const behind of [false, true]) { const top = base ? rim(k)(behind ? Math.PI - s * 0.6 : s * 0.6) - 4.6 : y1; sewnLine(k, k.line(Array.from({ length: 16 }, (_, i) => { const y = lerp(top, y0, i / 15); return [s * INK(y) + d, y]; }), { behind, step: 0.6 }), THREAD); }
  const ring = (y) => { const out = []; for (let i = 0; i < 180; i++) { const q = k.around(i * 2, y); if (q) out.push(q); } return out; };
  if (base) sewnLine(k, ring(k.bottom + 0.55), THREAD, true); else { sewnLine(k, ring(k.top - 0.55), THREAD, true); sewnLine(k, ring(k.bottom + 1.9), THREAD, true); }
}
