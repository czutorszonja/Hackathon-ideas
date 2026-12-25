// Decoration for the marketplace skirts (see decor-kit.js for the tools and the coordinates).
// The helpers below the recipes are this file's own: fall (a skirt that hangs in folds), pleats, waistband, tier.
import { draw, lerp, clamp, ease, resample, smooth, vec, darker, lighter, tone } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, atan2, round, floor } = Math, TAU = Math.PI * 2, RAD = Math.PI / 180;

const THREAD = "#c08c46", NAVY = "#23284a", IVORY = "#efe5cf", STEEL = { color: "#c4c6cb", metal: 1, rough: 0.3 }, OLD_BRASS = { color: "#b3a27c", metal: 0.95, rough: 0.36 }, LEATHER = { color: "#1d1a19", rough: 0.5, coat: 0.25 };

export const skirts = {
  // Eclipse skirt: slim to the knee, then deep godets
  eclipse: {
    cloth: "velvet", join: "lap", finish: { wrinkle: 0.45 }, deep: 0, grain: { straight: 22 },
    shape: [fall({ from: 86, to: 8, add: 21, pow: 1.5, folds: 15, depth: 3.7, hug: 0.85, dip: 0.7, sag: 1.6, rise: 16 })],
    art: shaded({ deep: 0.6, px: 24, more: godetSeams }),
    build(k) { hem(k); waistband(k, { w: 3.8 }); },
  },
  // Sirocco skirt: flared, a hem that sweeps lower at the back
  sirocco: {
    cloth: "wool", join: "lap", deep: 0, grain: { straight: 22 }, shape: [fall({ from: 102, to: 34, add: 14, pow: 1.25, folds: 12, depth: 3, hug: 0.9, dip: 0.3, rise: 16 })],
    art: shaded(),
    build(k) { hem(k); waistband(k, { w: 3.4 }); },
  },
  // Curtain call skirt: a smooth yoke and three gathered tiers with satin bows
  curtain: {
    cloth: "silk", join: "lap", finish: { wrinkle: 0.7 }, deep: 0, grain: { straight: 22 }, shape: [fall({ from: 106, to: 40, add: 3, folds: 7, depth: 0.2, hug: 0, dip: 0 })],
    build(k) {
      waistband(k, { w: 3.4 }); const pink = { color: "#dc98a1", rough: 0.32, sheen: 0.5 };
      if (k.part === "skirt-base") ribbon(k, k.front(0, 90.1), 5.4, pink, 0.3, 0.1);
      for (const [y, d, w] of [[90, 25, 9], [70, 25, 11], [50, 25, 13]]) if (y < k.top - 1 && y > k.bottom + (k.part === "skirt-base" ? k.lip : 0)) { const front = tier(k, y, { depth: d, wide: w, slow: y < 80 }); if (y > 60 && y < 80) ribbon(k, front, 5.4, pink, 0.1, front.lean); }
    },
  },
  // Match point skirt: knife pleats with two ivory stripes at the hem
  match: {
    cloth: "cotton", deep: 1, shape: [pleats({ add: 8, depth: 1.3, lap: 0.32 })],
    art: { mode: "round", repeats: 1, width: 120, px: 29, draw(g, k) { g.fillStyle = IVORY; for (const y of [2.3, 4.6]) g.fillRect(-1, k.bottom + y, 122, 1.35); creases(g, k); } },
    build(k) { waistband(k, { w: 4, lift: 0.4, even: true }); },
  },
  // Amarena circle skirt: cherry gingham, full from the waist
  amarena: {
    cloth: "cotton", join: "lap", deep: 0, shape: [fall({ from: 107, to: 46, add: 19, pow: 1.02, folds: 14, depth: 3.9, hug: 0.8, dip: 0.6, sag: 1.4, rise: 14 })], gather: { top: 9, k: 0.5 }, grain: { round: 0.8 },
    print: { size: [3.4, 3.4], px: 60, draw(g, w, h) { g.fillStyle = "rgba(158,12,32,.66)"; g.fillRect(0, 0, w / 2, h); g.fillRect(0, 0, w, h / 2); } },
    art: shaded({ deep: 0.48 }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); },
  },
  // Absinthe column skirt: velvet with a gold satin facing in the slit
  absinthe: {
    cloth: "velvet", join: "lap", finish: { wrinkle: 0.45 }, deep: 0, grain: { straight: 20 }, shape: [combed(), drag([[-62, 100, 20, 92, 0.4], [-70, 79, 32, 60, 0.6], [-44, 64, 30, 50, 0.45], [-66, 44, 18, 24, 0.45], [-20, 91, 48, 82, 0.4], [100, 88, 58, 66, 0.45], [-150, 90, 150, 78, 0.4]])],
    art: shaded({ deep: 0.45, span: 9, scale: 1 }),
    build(k) { hem(k, { slit: 0.7 }); waistband(k, { w: 3.6 }); lining(k, { color: "#a98648", rough: 0.38, sheen: 0.5 }); },
  },
  // Sunspoke skirt: gathered and full, a printed border of flowers
  sunspoke: {
    cloth: "cotton", join: "lap", deep: 0, gather: { top: 26, k: 0.9 }, grain: { straight: 24 }, shape: [fall({ from: 107, to: 36, add: 19, pow: 0.95, folds: 17, depth: 2.6, hug: 0.7, dip: 0.5, sag: 1.5, rise: 8, ripple: [0.36, 38, 24] })],
    art: shaded({ deep: 0.53, width: 156, px: 23, rough: 0.8, more(g, k, w) { if (k.part === "skirt-length") for (let i = 0; i < 6; i++) { g.save(); g.translate((i * w) / 6, 0); g.beginPath(); g.rect(0, k.bottom - 1, w / 6 + 0.02, 60); g.clip(); sunBorder(g, k); g.restore(); } } }),
    build(k) { hem(k); waistband(k, { w: 3.6 }); },
  },
  // First light skirt: a full, falling sweep, level all round and fuller behind
  wake: {
    cloth: "satin", join: "lap", finish: { wrinkle: 0.4, rough: 0.34 }, deep: 0, gather: { top: 26, k: 0.85 }, grain: { straight: 26 }, shape: [fall({ from: 107, to: 16, add: 27, pow: 0.92, folds: 14, depth: 5, hug: 1.05, dip: 0.9, rise: 5, back: 1.25, quick: 1.7, ripple: [0.42, 36, 26] })],
    art: shaded({ deep: 0.52, scale: 3 }),
    build(k) { hem(k); waistband(k, { w: 3.4 }); },
  },
  // Riot mini: tartan box pleats with two buckled straps
  riot: {
    cloth: "wool", deep: 1, shape: [pleats({ style: "box", add: 8, depth: 1.4, lap: 0.24, fat: (a) => 2.3 * Math.exp(-(((a / RAD + 97) / 42) ** 4)) })], grain: { straight: (7 * 24) / TAU },
    print: { size: [24, 24], px: 42, draw: tartan },
    art: { mode: "round", repeats: 1, width: 120, px: 20, draw(g, k) { creases(g, k, true); } },
    build(k) { waistband(k, { w: 4.6, lift: 0.42, even: true, up: (a) => 1.3 * Math.exp(-(((a / RAD + 95) / 44) ** 4)), out: (a) => 1.6 * Math.exp(-(((a / RAD + 85) / 36) ** 4)) }); straps(k); },
  },
  // Checkmate mini: a black and cream checkerboard with a ring zip
  checkmate: {
    cloth: "wool", deep: 0, shape: [fall({ from: 104, to: 70, add: 5, pow: 1.1, folds: 5, depth: 0.2, hug: 0, dip: 0, sag: 0.8, rise: 4 })], grain: { straight: (6 * 18) / TAU },
    print: { size: [18, 18], px: 56, draw(g, w) { g.fillStyle = "#e6dbc4"; for (const [x, y] of [[0.25, 0], [-0.25, 0.5], [0.75, 0.5]]) g.fillRect(x * w, y * w, w / 2, w / 2); } },
    build(k) { waistband(k, { w: 3.6, straight: (6 * 18) / TAU, shift: 9 }); ringZip(k); },
  },
  // Ledger pencil skirt: princess seams front and back, a row of horn buttons down the centre front, a lapped vent at centre back
  ledger: {
    cloth: "wool", join: "lap", print: { size: [10, 10], px: 72, draw: marl }, deep: 0, grain: { straight: 17 }, shape: [closed({ lap: 2 })],
    art: { half: 26, front(g, k) { for (const s of [1, -1]) draw.seam(g, Array.from({ length: 16 }, (_, i) => { const y = lerp(k.top, k.bottom - 1, i / 15); return [s * INK(y), y]; }), SEAM_INK); }, back(g, k) { for (const s of [1, -1]) draw.seam(g, [[s * 8.6, k.top], [s * 9.4, k.bottom]], SEAM_INK); } },
    build(k) { tidy(k); backed(k, { wide: 6, down: 5 }); if (k.part === "skirt-base" && k.lip) hem(k); waistband(k, { w: 4, lift: 0.5 }); buttons(k); },
  },
  // Opera maxi: a full, long line in folds from the waist, its centre-front slit lapped closed (the two halves meet and overlap)
  opera: {
    cloth: "velvet", join: "lap", finish: { wrinkle: 0.45 }, deep: 0, grain: { straight: 22 }, shape: [closed({ lap: 5, over: 0.35, level: true }), fall({ from: 106, to: 4, add: 25, pow: 1.02, folds: 15, turn: -2.87, depth: 3.9, hug: 0.85, dip: 0.8, sag: 1.6, rise: 12 })],
    art: shaded({ deep: 0.6 }),
    build(k) { hem(k, { slit: 0.7 }); backed(k, { bare: true }); waistband(k, { w: 3.6 }); },
  },
  // ---- the in-house three: only what a workroom would add to the pattern as it is cut ----
  // Plinth mini: ink wool crepe, darts front and back, the vent in its lip
  plinth: {
    cloth: "wool", finish: { wrinkle: 0.2 }, deep: 0, grain: { straight: 17 },
    art: { half: 26, front(g, k) { for (const s of [1, -1]) draw.seam(g, [[s * 9.6, k.top], [s * 10.4, 95.5]], SEAM_SOFT); }, back(g, k) { draw.seam(g, [[0, k.top], [0, k.bottom]], SEAM_SOFT); for (const s of [1, -1]) draw.seam(g, [[s * 8.2, k.top], [s * 9, 92]], SEAM_SOFT); } },
    build(k) { waistband(k, { w: 3.4, lift: 0.24 }); },
  },
  // Pillar: the same cloth in one straight column, a lapped vent at the back
  pillar: {
    cloth: "wool", join: "lap", finish: { wrinkle: 0.2 }, deep: 0, grain: { straight: 17 }, shape: [closed({ lap: 2 })],
    art: { half: 26, front() {}, back(g, k) { draw.seam(g, [[0, k.top], [0, k.bottom]], SEAM_SOFT); } },
    build(k) { tidy(k); backed(k, { wide: 6, down: 5 }); hem(k, { slit: false }); },
  },
  // Dusk: silk crepe de chine to the floor; the folds open from the hem of the mini, a narrow rolled hem
  dusk: {
    cloth: "silk", join: "lap", finish: { wrinkle: 0.3 }, deep: 0, grain: { straight: 22 }, shape: [fluted()],
    art: shaded({ deep: 0.5, scale: 1.8 }),
    build(k) { hem(k); },
  },
  // Inkwell pencil skirt: raw denim, topstitched seams
  "ink-line": {
    cloth: "denim", join: "lap", deep: 0, print: { size: [12, 12], px: 60, draw: rawDenim }, grain: { straight: 17 },
    art: { half: 26, front: (g, k) => inkSeams(g, k, 1), back: (g, k) => inkSeams(g, k, -1) },
    build(k) { waistband(k, { w: 4, stitch: THREAD }); inkStitches(k); },
  },
};


// ---- this file's own tools --------------------------------------------------------

const kept = new WeakMap(); // measured once: per piece, or (by the line of the visible top) once for a skirt's two parts
const once = (key, name, make) => { let m = kept.get(key); if (!m) kept.set(key, (m = {})); return name in m ? m[name] : (m[name] = make()); };
const wrap = (v, i) => v[((i % v.length) + v.length) % v.length];
const looped = (v) => (a) => { const x = (a / TAU) * v.length, i = floor(x), q = x - i; return wrap(v, i) * (1 - q) + wrap(v, i + 1) * q; };
const blur = (v, w) => Array.from(v, (_, i) => { let s = 0; for (let d = -w; d <= w; d++) s += wrap(v, i + d); return s / (2 * w + 1); });

/**
 * The lap: the last hand of the mini lies a little proud of the length that zips on inside its hem, and the top of the
 * length a little within it, whatever folds the two hang in (kit.lip: how far the hem laps, cm; 0: no lap hem, no move).
 */
const LAP = { out: 0.34, inset: 0.16, run: 7 };
function lapped(q, p, kit) {
  if (!kit.lip) return q; const base = kit.part === "skirt-base", d = base ? LAP.out * ease((kit.bottom + LAP.run - p[1]) / LAP.run) : -LAP.inset * ease((p[1] - (kit.top - kit.lip - 2.5)) / 2.5); if (!d) return q;
  const x = q[0], z = q[2] + 0.8, r = hypot(x, z) || 1; return [x * (1 + d / r), q[1], z * (1 + d / r) - 0.8];
}
/** The cut's own shade goes where a skirt hangs in new folds; the shadow of the mini's hem on the length under it stays. */
function relit(kit) {
  const { positions: P, aoShade: S } = kit.mod.mesh; if (!S) return; const hem = kit.part === "skirt-length" && kit.lip ? kit.top - kit.lip : 0;
  for (let v = 0; v < S.length; v++) S[v] = hem ? lerp(0.55, 1, ease((hem - P[3 * v + 1]) / 3)) : 1;
}
/** Every skirt's movers in one: the panel's upper edge runs on in under the mini along the cloth's own slope, so no edge shows in the outline. */
function worn(moves) {
  const run = (p, kit) => lapped(moves.reduce((q, f) => f(q, kit), p), p, kit);
  return [(p, kit) => {
    if (kit.part !== "skirt-length") return run(p, kit);
    const m = once(kit, "worn", () => ({ flare: looped(blur(Array.from({ length: 48 }, (_, i) => { const [u, l] = [0.3, 2.3].map((d) => kit.around(i * 7.5, kit.top - d)), r = (q) => hypot(q.p[0], q.p[2] + 0.8); return u && l ? (r(l) - r(u)) / 2 : 0.2; }), 2)) }));
    const q = run(p, kit); if (p[1] < kit.top - 0.04) return q;
    const r = hypot(p[0], p[2] + 0.8) || 1, f = 1 + m.flare(atan2(p[0], p[2] + 0.8)) / r, up = vec.unit(vec.sub(q, run([p[0] * f, p[1] - 1, (p[2] + 0.8) * f - 0.8], kit))); return vec.add(vec.add(q, up, 0.45), [0, 1, 0], -0.45);
  }];
}
/** Where the visible skirt begins, by angle: the hem line of the top worn over it, as one smooth curve. */
function rim(k) {
  const at = k.topAt || k.mod.topAt; if (!at) return () => 107;
  return once(at, "rim", () => { const n = 96, v = Array.from({ length: n }, (_, i) => at((i / n) * TAU)), c = [0, 1, 2, 3].map((h) => { let p = 0, q = 0; v.forEach((y, i) => { p += y * cos((h * i * TAU) / n); q += y * sin((h * i * TAU) / n); }); return [(p * (h ? 2 : 1)) / n, (q * 2) / n]; }); const line = (a) => c.reduce((s, [p, q], h) => s + p * cos(h * a) + (h ? q * sin(h * a) : 0), 0) - 0.75, lone = v.every((y) => y > k.top - 1.4); return lone ? Object.assign(() => k.top - 0.3, { lone }) : line; });
}
/** The hip: how far out the cloth is at its widest, by angle, and at what height; below it a full skirt hangs straight or wider. */
function hipOf(kit) {
  return once(kit.topAt || kit, "hip", () => {
    const { P } = kit.surface, C = 128, R = new Array(C).fill(0), Y = new Array(C).fill(90), from = 82; for (let i = 0; i < P.length; i += 3) { if (P[i + 1] > from) continue; const j = ((round((atan2(P[i], P[i + 2] + 0.8) / TAU) * C) % C) + C) % C, r = hypot(P[i], P[i + 2] + 0.8); if (r > R[j]) { R[j] = r; Y[j] = P[i + 1]; } }
    for (let i = 0; i < C; i++) if (!R[i]) { R[i] = wrap(R, i - 1); Y[i] = wrap(Y, i - 1); } return { r: looped(blur(R, 3)), y: looped(blur(Y, 5)) };
  });
}
/** Takes the narrow turned strip off a cut hem or slit: it is sewn again on the hanging cloth (hem). */
function unhemmed(kit) {
  once(kit, "hem", () => {
    const { P, I } = kit.surface, n = P.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let t = 0; t < I.length; t += 3) { up[root(I[t])] = root(I[t + 1]); up[root(I[t + 1])] = root(I[t + 2]); }
    const hi = new Float32Array(n).fill(-1e9); for (const v of I) { const r = root(v); hi[r] = max(hi[r], P[3 * v + 1]); }
    const at = slitDeg(kit), slit = []; for (let t = 0; t < I.length; t += 3) if (hi[root(I[t])] < kit.top - 3) { for (let e = 0; e < 3; e++) { const v = 3 * I[t + e], d = turn(atan2(P[v], P[v + 2]) / RAD, at); if (abs(d) < 40) slit.push([P[v + 1], d, hypot(P[v], P[v + 2])]); } I[t + 1] = I[t + 2] = I[t]; }
    kit.slit = slit; return true;
  });
  return kit;
}

/**
 * A skirt that hangs: wider towards the hem by `add` cm, in `folds` folds, none alike, that begin at their own
 * heights and grow as they fall. `hug` makes the crests lean over the valleys; `dip` lets the crests hang lower at
 * the hem, `sag` the middle of the front. `ripple`: [cm, how many, reach in cm], the small folds under a gathered waist. `points`: [angle, cm, width], the hem falls in a point there; `lift`: how
 * much of the front's length is left (a high-low hem); `back`: how much fuller it is behind.
 */
function fall({ from = 107, to = 46, add = 10, pow = 1.2, folds = 14, depth = 2.5, back = 1, hug = 0.6, dip = 0.5, sag = 0, rise = 12, turn = 0.4, points = null, lift = 1, quick = 1.3, ripple = null } = {}) {
  return (p, kit) => {
    once(kit, "lit", () => { relit(kit); return true; }); // (the shade of the cut's own folds goes: these are new ones)

    if (kit.part === "skirt-length") unhemmed(kit);
    const over = kit.over || 0, x = p[0], z = p[2] + 0.8, was = hypot(x, z) - over || 1, a = atan2(x, z), Y = p[1] - 6 * tuck(p, kit), begin = min(from, rim(kit)(a) - 0.4), start = lerp(begin, from, ease((begin - Y) / 20)), drop = start - Y; kit.over = 0; if (drop <= 0) return p;
    const hip = hipOf(kit), t = drop / (start - to), r = lerp(was, hip.r(a) + 0.02 * (was - hip.r(a)), ease((max(start - 1, hip.y(a) + 4) - Y) / max(5, start - 2.5 - hip.y(a))));
    const behind = 1 + (back - 1) * (0.5 - 0.5 * cos(a)), late = rise * clamp(0.5 + 0.32 * sin(4 * a + 1.1) + 0.24 * sin(7 * a + 2)), q = max(0, drop - late) / (start - to - late);
    const phase = folds * a + turn + 0.75 * sin(2 * a + 0.4) + 0.55 * sin(3 * a + 1.9) + 0.3 * sin(5 * a + 4), u = 0.5 + 0.5 * cos(phase), wave = 2 * u ** 0.86 - 1, deep = 0.74 + 0.3 * sin(3 * a + 0.8) + 0.22 * sin(5 * a + 2.6);
    const small = cos((folds * 2 - 3) * a + 1.7 + 0.5 * sin(2 * a)), k = add * t ** pow * behind + depth * deep * min(1, q * quick * 0.77) ** 1.15 * wave + 0.2 * depth * q * q * small + (ripple ? ripple[0] * ease(drop / 2) * clamp(1 - drop / ripple[2]) * (0.7 + 0.3 * sin(5 * a + 1)) * cos(ripple[1] * a + 1.3 * sin(3 * a) + 0.8 * sin(7 * a + 2)) : 0);
    const b = a + (hug * deep * sin(phase + 0.25) * min(1, q * quick)) / folds, R = r + k + tuck(p, kit) + over, low = min(1, t);
    let y = Y - (dip * wave + sag * cos(a)) * low * low; if (lift !== 1) y = lerp(y, start - (start - y) * lift, (0.5 + 0.5 * cos(a)) ** 1.5);
    if (points) for (const [deg, cm, w] of points) { let d = abs(a - deg * RAD); if (d > Math.PI) d = TAU - d; y -= cm * max(0, 1 - d / (w * RAD)) ** 1.1 * low ** 3; }
    return [sin(b) * R, y, cos(b) * R - 0.8];
  };
}
/**
 * How a full skirt designed in the Studio hangs, as the marketplace's own full skirts do: it widens from the waist and
 * opens in folds, the mini as well as the length zipped on under its hem. `add` comes from the cloth in its hem.
 * {silhouette, length, folds, drape, extraCm, suns} of its length; null for a skirt that hangs without folds.
 */
const HEM_CM = { knee: 183, midi: 226, maxi: 290, floor: 300 }, FULL_CM = { knee: 257, midi: 362, maxi: 516, floor: 541 }, HEM_Y = { knee: 50.3, midi: 33.1, maxi: 9, floor: 5 };
export function fullSkirt({ silhouette, length = "midi", folds = null, drape = "medium", extraCm = 0, suns = 1 }) {
  const circle = silhouette === "circle", gathered = folds === "gathered"; if (!HEM_Y[length] || !(circle || silhouette === "flared" || (silhouette === "a-line" && gathered))) return null;
  const y = HEM_Y[length] - (length === "floor" ? 0 : extraCm), round = circle ? FULL_CM[length] * (0.4 + 0.6 * suns) : silhouette === "flared" ? HEM_CM[length] : HEM_CM[length] * 0.8;
  const spare = round / TAU - 16.5, stiff = { fluid: 0.95, medium: 1.12, crisp: 1.32 }[drape] || 1.1, add = min(length === "knee" ? 20 : 25, 24 * (1 - Math.exp(-spare / 24)) * stiff);
  return {
    calm: 0.45, spans: [[70.25, 110.25], [y, 74.21]], join: "lap", deep: 0, grain: { straight: 24 }, ...(gathered ? { gather: { top: 26, k: 0.85 } } : {}),
    shape: worn([fall({ from: 107, to: y, add, pow: circle ? 1.02 : 1.12, folds: circle ? 15 : 13, depth: (drape === "crisp" ? 2.7 : 3.3) * (circle ? 1.15 : 1), hug: 0.85, dip: 0.5, sag: 1, rise: gathered ? 8 : 14 })]),
    art: shaded({ deep: 0.5 }), build(k) { hem(k); waistband(k, { w: 3.6 }); },
  };
}
/** Soft folds in a length that already has its fullness: they open from the join and deepen as they fall (cm at the hem). */
function fluted({ folds = 13, depth = 1.5, hug = 0.7, turn = 0.4, late = 10 } = {}) {
  return (p, kit) => {
    if (kit.part !== "skirt-length") return p; once(kit, "lit", () => { const S = kit.mod.mesh.aoShade; if (S) for (let v = 0; v < S.length; v++) if (kit.mod.mesh.positions[3 * v + 1] < kit.top - 9) S[v] = 1; return true; }); unhemmed(kit);
    const x = p[0], z = p[2] + 0.8, r = hypot(x, z) || 1, a = atan2(x, z), start = kit.top - 5 - late * (0.5 + 0.32 * sin(4 * a + 1.1) + 0.18 * sin(7 * a + 2)), t = (start - p[1]) / (start - kit.bottom); if (t <= 0) return p;
    const phase = folds * a + turn + 0.75 * sin(2 * a + 0.4) + 0.5 * sin(3 * a + 1.9), wave = 2 * (0.5 + 0.5 * cos(phase)) ** 0.9 - 1, deep = 0.78 + 0.26 * sin(3 * a + 0.8) + 0.18 * sin(5 * a + 2.6), k = depth * deep * t ** 0.9, b = a + (hug * deep * sin(phase + 0.25) * min(1, t * 1.3)) / folds, R = r + k * wave;
    return [sin(b) * R, p[1] - 0.35 * wave * t * t, cos(b) * R - 0.8];
  };
}
/** The last thread of a base laps a little over the length that zips on to it, so no light shows between them. */
const tuck = (p, kit) => (kit.part === "skirt-base" && p[1] < kit.bottom + 0.25 && kit.bottom > 72 ? 0.04 : 0);

/** The curve a B0 + b B1 + c B2 … that lies nearest to the points [t, value]. */
function fitted(pts, basis) {
  const n = basis(0).length, M = Array.from({ length: n }, () => new Array(n + 1).fill(0)); for (const [t, d] of pts) { const B = basis(t); for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) M[r][c] += B[r] * B[c]; M[r][n] += B[r] * d; } }
  for (let r = 0; r < n; r++) { const q = M[r][r] || 1; for (let c = 0; c <= n; c++) M[r][c] /= q; for (let o = 0; o < n; o++) if (o !== r) { const f = M[o][r]; for (let c = 0; c <= n; c++) M[o][c] -= f * M[r][c]; } }
  return (t) => basis(t).reduce((v, b, r) => v + M[r][n] * b, 0);
}
/** The slit's two edges (left, right) as smooth curves by height: `wide` in degrees from its middle, `far` from the axis in cm. */
function slitOf(kit) {
  return once(kit, "slit", () => {
    const pts = unhemmed(kit).slit, n = 40, lo = kit.bottom; let tip = lo; for (const [y] of pts) tip = max(tip, y); const H = (tip - lo) / n, T = (y) => clamp((tip - y) / (tip - lo), 0, 1.05);
    const side = (s) => {
      const v = new Array(n).fill(null); for (const [y, d, r] of pts) { if (d * s < 0) continue; const j = clamp(floor((tip - y) / H), 0, n - 1); if (!v[j] || d * s < v[j][0]) v[j] = [d * s, r]; }
      const have = v.map((q, j) => q && [(j + 0.5) / n, ...q]).filter(Boolean), wide = fitted(have.map(([t, d]) => [t, d]), (t) => [Math.sqrt(t), t, t ** 2, t ** 3, t ** 5]), far = fitted(have.map(([t, , r]) => [t, r]), (t) => [1, t, t * t]); return { wide: (y) => max(0, wide(T(y))), far: (y) => far(T(y)) };
    };
    return { tip, sides: [side(-1), side(1)] };
  });
}
/** The shortest signed turn from `at` to `deg`, in degrees (-180..180). */
const turn = (deg, at) => ((((deg - at) % 360) + 540) % 360) - 180;
/**
 * Where the cut's slit sits, in degrees round the body (0 = centre front, 90 = the wearer's left, 180 = centre back):
 * read from the built design (garment-mesh records each slit's axis angle), 45 (a left-front slit) when it says nothing.
 */
function slitDeg(kit) {
  const d = kit.mod && kit.mod.design, s = d && Array.isArray(d.slits) && d.slits.length ? d.slits[0] : null;
  return s && typeof s.a === "number" ? ((90 - s.a / RAD) % 360 + 360) % 360 : 45;
}
/** The edges of an open slit cut clean along that curve (`at`: the slit's angle; by default the cut's own). */
function combed({ at = null, pad = 0.5 } = {}) {
  return (p, kit) => {
    if (kit.part !== "skirt-length") return p; const A = at ?? slitDeg(kit), { tip, sides } = slitOf(kit), down = tip - p[1]; if (down <= 0) return p;
    const r = hypot(p[0], p[2]), d = turn(atan2(p[0], p[2]) / RAD, A), s = d < 0 ? -1 : 1, h = sides[s < 0 ? 0 : 1].wide(p[1]) + pad * min(1, down / 3); if (abs(d) >= h) return p;
    const b = (A + s * h) * RAD; return [sin(b) * r, p[1], cos(b) * r];
  };
}
/** Closes the cut's slit: its two edges meet and lap by `lap` degrees, so it reads as the fall of a wrap. */
function closed({ at: At = null, lap = 3, reach = 46, over = 0.35, level = false } = {}) {
  const hang = (kit) => once(kit, "hang", () => { const { P } = kit.surface, C = 180, v = new Array(C).fill(99); for (let i = 0; i < P.length; i += 3) { const j = ((floor((atan2(P[i], P[i + 2]) / TAU) * C) % C) + C) % C; v[j] = min(v[j], P[i + 1]); } for (let i = 0; i < C; i++) if (v[i] > kit.bottom + 12) { let l = 1; while (wrap(v, i - l) > kit.bottom + 12 && wrap(v, i + l) > kit.bottom + 12) l++; v[i] = min(wrap(v, i - l), wrap(v, i + l)); }
    // (where no point of the hem itself falls in a slot, its lowest cloth is a higher row: the hem there runs on from the slots on both sides)
    return v.map((h, i) => { const m = max(min(wrap(v, i - 1), wrap(v, i - 2)), min(wrap(v, i + 1), wrap(v, i + 2))); return h > m + 0.4 ? m : h; }); });
  return (p, kit) => {
    if (kit.part !== "skirt-length") return p; const at = At ?? slitDeg(kit), { tip, sides } = slitOf(kit), r = hypot(p[0], p[2]), D = turn(atan2(p[0], p[2]) / RAD, at), s = D < 0 ? -1 : 1, down = max(0, tip - p[1]), [own, other] = s < 0 ? sides : [sides[1], sides[0]], h = own.wide(p[1]) + 0.35 * min(1, down / 2), d = down && abs(D) < h ? s * h : D; let y = p[1]; kit.over = 0;
    // (beside the slit the hem is read just outside it: over the slit itself the lowest cloth is the slit's slanting edge, not the hem)
    if (level) { const v = hang(kit), c = ((s * max(abs(d), own.wide(kit.bottom) + 4) + at) / 360) * v.length - 0.5, i = floor(c), q = c - i, A = wrap(v, i), B = wrap(v, i + 1), e = abs(A - B) > 1.2 ? (d < 0 ? min(A, B) : max(A, B)) : lerp(A, B, q); y = max(kit.bottom, kit.top - ((kit.top - y) * (kit.top - kit.bottom)) / (kit.top - e)); }
    if (abs(d) > h + reach || !down) return [p[0], y, p[2]];
    const w = ease(1 - (abs(d) - h) / reach), l = lap * ease(down / 12) + 2 * min(1, down / 1.2), b = (at + s * (abs(d) - (h + l) * w)) * RAD, edge = ease((abs(d) - h) / 3.4), o = ease(down / 9) * (((other.far(p[1]) - own.far(p[1])) / 2) * w + over * (s > 0 ? 0.5 * edge * w ** 4 - 2.3 * (1 - edge) : -0.3 * w ** 4)), R = r + o; if (down < 1) once(kit.topAt || kit, "tip", () => tip); kit.over = o;
    return [sin(b) * R, y, cos(b) * R];
  };
}

/** A piece of the same cloth behind the top of a closed slit. */
function backed(k, { at: At = null, wide = 9, down = 9, bare = false } = {}) {
  if (k.part !== "skirt-length") return; const at = At ?? slitDeg(k), { positions: P, normals: N, indices: I } = k.mod.mesh, out = (v) => { const i = 3 * v, x = P[i], z = P[i + 2] + 0.8; return abs(turn(atan2(x, z) / RAD, at)) > (bare ? 16 : 10) ? 2 : (N[i] * x + N[i + 2] * z) / hypot(x, z); };
  // (the turned-in strip faces the other way from the cloth it lies on; the wall of a deep fold may lean inwards too, but it faces the way the cloth beside it does)
  const all = Float32Array.from({ length: P.length / 3 }, (_, v) => out(v)), front = [...new Set(I)].filter((v) => all[v] > 0.2 && all[v] < 2);
  const strip = (v) => { let d = 9, near = -1; for (const f of front) { const y = abs(P[3 * f + 1] - P[3 * v + 1]); if (y >= d) continue; const l = hypot(P[3 * f] - P[3 * v], y, P[3 * f + 2] - P[3 * v + 2]); if (l < d) { d = l; near = f; } } return near < 0 || N[3 * v] * N[3 * near] + N[3 * v + 1] * N[3 * near + 1] + N[3 * v + 2] * N[3 * near + 2] < 0; };
  const inner = Uint8Array.from(all, (o, v) => (o < 0 && strip(v) ? 1 : 0)); let tip = 0; for (const v of I) if (inner[v]) tip = max(tip, P[3 * v + 1]); if (!tip) return;
  // (round the slit's top the facing's bits go: the piece behind shows there instead)
  for (let t = 0; t < I.length; t += 3) if (P[3 * I[t] + 1] > tip - 5 && [0, 1, 2].some((e) => out(I[t + e]) < 0.2)) I[t + 1] = I[t + 2] = I[t];
  // (`bare`: where two layers of velvet lie on each other the turned-in strip goes all the way down, it would show through)
  if (bare) {
    const face = front, dist = (a, b) => hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]), twin = new Map();
    for (let t = 0; t < I.length; t += 3) { const n = [0, 1, 2].filter((e) => inner[I[t + e]]); if (n.length > 1) I[t + 1] = I[t + 2] = I[t]; else if (n.length) { const v = I[t + n[0]]; if (!twin.has(v)) twin.set(v, face.reduce((a, b) => (dist(b, v) < dist(a, v) ? b : a))); I[t + n[0]] = twin.get(v); } }
  }
  const rows = [], outs = [];
  for (let i = 0; i <= 9; i++) { const y = tip + 1.5 - ((down + 1.5) * i) / 9, hit = Array.from({ length: 11 }, (_, j) => k.around(at + wide * (j / 5 - 1), y)); if (!hit[0] || !hit[10]) continue; rows.push(hit.map((q, j) => (q ? vec.add(q.p, q.n, -0.22 - 0.7 * max(abs(j / 5 - 1) ** 2, clamp((i - 3) / 6))) : vec.mix(rows.length ? rows[rows.length - 1][j] : hit[0].p, vec.mix(hit[0].p, hit[10].p, j / 10), 0.5)))); outs.push(hit.map((q) => (q || hit[0]).n)); }
  if (rows.length > 2) k.net(rows, "cloth", { out: outs, uv: (i, j) => [rows[i][j][0], rows[i][j][1]] });
}
/** Soft creases where a close skirt pulls: each [angle, height, angle, height, cm] a rounded ridge between two points. */
function drag(lines) {
  return (p, kit) => {
    if (kit.part === "skirt-length") unhemmed(kit);
    const a = atan2(p[0], p[2] + 0.8) / RAD, r = hypot(p[0], p[2] + 0.8), X = a * 0.3; let k = 0; const free = clamp((rim(kit)(a * RAD) - 1 - p[1]) / 5);
    for (const [a0, y0, a1, y1, cm] of lines) { const dx = (a1 - a0) * 0.3, dy = y1 - y0, L = dx * dx + dy * dy, s = ((X - a0 * 0.3) * dx + (p[1] - y0) * dy) / L; if (s < -0.1 || s > 1.1) continue; const d = ((X - a0 * 0.3) * dy - (p[1] - y0) * dx) / Math.sqrt(L) - 2.2 * sin(Math.PI * clamp(s)), e = ease((s + 0.1) / 0.45) * ease((1.1 - s) / 0.45); k += cm * e * (Math.exp(-((d / 2.1) ** 2)) - 0.4 * Math.exp(-(((d - 3.6) / 2.6) ** 2))); }
    k = max(-0.25, k) * free + tuck(p, kit); return [p[0] * (1 + k / r), p[1] - 6 * tuck(p, kit), (p[2] + 0.8) * (1 + k / r) - 0.8];
  };
}

/**
 * Pressed pleats round a mini, sixteen to the turn, closed at the waistband and opening to the hem. The cloth
 * is really folded: each pleat laps over the next by `lap` of its width. The cut's own pleats are ironed out first,
 * and the recess shows the same cloth. `fat`: cm more by angle, just under the waistline (where the top above stands out).
 */
function pleats({ count = 16, style = "knife", add = 8, depth = 1, lap = 0.3, fat = null } = {}) {
  const ring = (kit) => once(kit, "ring", () => {
    const M = kit.mod.mesh; if (M.faceSwap) M.faceSwap.fill(0);
    const { P } = kit.surface, C = 128, rows = new Map(); for (let i = 0; i < P.length; i += 3) { const y = round(P[i + 1] * 20) / 20; if (!rows.has(y)) rows.set(y, new Array(C).fill(99)); const j = ((round((atan2(P[i], P[i + 2]) / TAU) * C) % C) + C) % C, R = rows.get(y); R[j] = min(R[j], hypot(P[i], P[i + 2])); }
    // (from the top down the cloth never comes in again: it hangs from the hip)
    const ys = [...rows.keys()].filter((y) => rows.get(y).filter((v) => v < 99).length > C * 0.3).sort((a, b) => b - a), W = 5; let hip = null; const soft = ys.map((y) => { const v = rows.get(y), s = blur(v.map((_, i) => { let m = 99; for (let d = -W; d <= W; d++) m = min(m, wrap(v, i + d)); return m; }), W); return (hip = hip && y < 101 ? s.map((r, i) => max(r, hip[i])) : s); });
    const at = soft.map(looped); return (a, y) => { let i = ys.findIndex((v) => v < y); if (i < 0) i = ys.length - 1; i = max(1, i); return lerp(at[i - 1](a), at[i](a), clamp((ys[i - 1] - y) / (ys[i - 1] - ys[i]))); };
  });
  // one pleat: [part of the cloth, where it lies (in pleat widths), how high]; the corners fall between two threads of the mesh
  const o = 0.013, plans = (g) => style === "box" ? [[-o, g, 1], [0.625 + o, 1 - g, 1], [0.75 - o, 1 - lap, 0.2], [0.875 + o, 1 + lap, 0.2], [1 - o, 1 + g, 1]] : [[-o, -lap, 0.02], [0.0625, -lap * 0.75, 0.25], [0.8125 + o, 1, 1], [1 - o, 1 - lap, 0.02]];
  return (p, kit) => {
    const a = atan2(p[0], p[2]), top = rim(kit)(a), hull = ring(kit), t = clamp((top - p[1]) / (top - kit.bottom)), w = ease((top + 0.3 - p[1]) / 2.4); if (w <= 0) return p; const plan = plans(0.012 + 0.075 * t * t);
    // (each fold goes by the thread, not by where the point lies: a point a hair to the other side of a corner than its neighbours above and below made the fold a saw)
    const c = ((kit.thread(p) / TAU) * count + count) % count, k = 256 / count, near = round(c * k) / k, on = abs(c - near) * k < 0.3 ? near : c, n = floor(on + o), s = c - n; let i = 1; while (i < plan.length - 1 && on - n > plan[i][0]) i++;
    const [s0, x0, h0] = plan[i - 1], [s1, x1, h1] = plan[i], q = (s - s0) / (s1 - s0), x = lerp(x0, x1, q), h = lerp(h0, h1, q), open = lerp(0.25, 1, ease(t * 1.4)), to = ((n + x) / count) * TAU, from = to + atan2(sin(a - to), cos(a - to)), b = lerp(from, to, w);
    const R = lerp(hypot(p[0], p[2]), hull(b, p[1]) + 0.3 + (fat ? fat(b) * ease((top - 0.3 - p[1]) / 2.6) * (1 - t * 0.6) : 0) + add * t ** 1.05 + depth * open * h, w); return [sin(b) * R, p[1] - 0.45 * h * t * t - 0.7 * t * cos(a), cos(b) * R];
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
    // (small gaps in a row are bridged; beyond a slanting edge the nearest row that has cloth is carried on)
    const rows = Array.from({ length: n }, (_, y) => { const v = Array.from({ length: A }, (_, j) => (num[y * A + j] ? sum[y * A + j] / num[y * A + j] : 0)); if (v.filter(Boolean).length < 9) return new Array(A).fill(0); return v.map((q, j) => { if (q) return q; let l = 1, r = 1; while (l < 9 && !wrap(v, j - l)) l++; while (r < 9 && !wrap(v, j + r)) r++; return l + r > 8 ? 0 : lerp(wrap(v, j - l), wrap(v, j + r), l / (l + r)); }); });
    for (let j = 0; j < A; j++) { const have = []; for (let y = 0; y < n; y++) if (rows[y][j]) have.push(y); if (have.length) for (let y = 0, i = 0; y < n; y++) { while (i < have.length - 1 && abs(have[i + 1] - y) <= abs(have[i] - y)) i++; if (!rows[y][j]) rows[y][j] = rows[have[i]][j]; } }
    const w = round((span / 360) * A), c = document.createElement("canvas"); c.width = A + 2; c.height = n; const x = c.getContext("2d"), d = x.createImageData(A + 2, n);
    for (let y = 0; y < n; y++) {
      const full = rows[y]; if (full.filter(Boolean).length < 9) continue; const solid = full.map((q, j) => { if (q) return q; let l = 1; while (!wrap(full, j - l) && !wrap(full, j + l)) l++; return wrap(full, j - l) || wrap(full, j + l); });
      const mean = blur(blur(solid, w), w >> 1), soft = blur(solid, 1); for (let j = 0; j < A + 2; j++) d.data[4 * (y * (A + 2) + j) + 3] = 255 * deep * ease(clamp((wrap(mean, j - 1) - wrap(soft, j - 1)) / scale + 0.1));
    }
    x.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(c, (-width * 1) / A, y0, (width * (A + 2)) / A, k.top - y0); if (more) more(g, k, width);
  } };
}

/** Slivers of cloth along a cut edge that the folds have turned over are turned back, so none shows its reverse. */
function tidy(k) {
  const { positions: P, normals: N, indices: I } = k.mod.mesh; for (let t = 0; t < I.length; t += 3) {
    const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2], x = P[b] - P[a], y = P[b + 1] - P[a + 1], z = P[b + 2] - P[a + 2], u = P[c] - P[a], v = P[c + 1] - P[a + 1], w = P[c + 2] - P[a + 2];
    if ((y * w - z * v) * (N[a] + N[b] + N[c]) + (z * u - x * w) * (N[a + 1] + N[b + 1] + N[c + 1]) + (x * v - y * u) * (N[a + 2] + N[b + 2] + N[c + 2]) < 0) { const q = I[t + 1]; I[t + 1] = I[t + 2]; I[t + 2] = q; }
  }
}
/** Just above the join the cloth turns, over `len` cm, to the way it faces at the join: the light runs on without a step. */
function onward(k, len = 11) {
  const rim = k.mod.topAt && k.mod.topAt.rim; if (k.part !== "skirt-base" || !rim || !rim.length) return; const { positions: P, normals: N } = k.mod.mesh, turn = (x, z) => atan2(x, z + 0.8) / TAU + 0.5;
  const n = 240, bins = Array.from({ length: n }, () => [0, 0, 0, 0, 0]); for (const q of rim) { const b = bins[floor(turn(q[0], q[2]) * n) % n]; [q[1], q[3], q[4], q[5], 1].forEach((v, c) => (b[c] += v)); }
  const row = bins.map((b, j) => { let l = 0, r = 0; while (!wrap(bins, j - l)[4]) l++; while (!wrap(bins, j + r)[4]) r++; const at = (q) => q.map((v) => v / q[4]), a = at(wrap(bins, j - l)), c = at(wrap(bins, j + r)); return a.map((v, i) => lerp(v, c[i], l + r ? l / (l + r) : 0)); });
  for (let i = 0; i < P.length; i += 3) {
    const f = turn(P[i], P[i + 2]) * n - 0.5, j = floor(f), a = wrap(row, j), b = wrap(row, j + 1), t = f - j, w = ease(1 - (P[i + 1] - lerp(a[0], b[0], t)) / len); if (w <= 0) continue;
    N.set(vec.unit([0, 1, 2].map((c) => lerp(N[i + c], lerp(a[c + 1], b[c + 1], t), w))), i);
  }
}
/** A narrow rolled hem along the lower edge and a slit's edges (`slit: false`: not along the slit; a number: only so many cm up it). */
function hem(k, { r = 0.13, slit = true } = {}) {
  if (!k.lip) onward(k); if (k.part !== "skirt-length" && !k.lip) return; tidy(k); k.edge("hem"); const at = slitDeg(k);
  for (const l of k.loops) {
    if (l.hi > k.top - (k.part === "skirt-length" ? 1 : 9)) continue; const far = (p, q) => hypot(...vec.sub(p.p, q.p)), shut = far(l.pts[0], l.pts[l.pts.length - 1]) < 1.6, runs = [[]];
    for (const q of l.pts) { const run = runs[runs.length - 1], last = run[run.length - 1]; if (slit !== true && abs(turn(atan2(q.p[0], q.p[2]) / RAD, at)) < 24 && q.p[1] > k.bottom + (slit || 6)) { if (run.length) runs.push([]); continue; } if (last && far(last, q) > 4) runs.push([q]); else run.push(q); }
    for (const run of runs) { if (run.length < 4) continue; const closed = shut && runs.length === 1, L = run.reduce((s, q, i) => s + (i ? far(q, run[i - 1]) : 0), 0); if (L < 3) continue; k.cord(smooth(resample(run, max(8, round(L / 0.55)), closed), 1, closed), r, "cloth", { closed, lift: 0, sides: 6 }); }
  }
}

/** The waistband: it starts under the hem of the top worn over it and follows that line, folded in at both edges. */
function waistband(k, { w = 3.6, lift = 0.32, mat = "cloth", n = 160, stitch = null, straight = 0, shift = 0, even = false, up = null, out = null } = {}) {
  if (k.part !== "skirt-base" || !k.mod.topAt) return; const top = rim(k); if (top.lone) up = out = null; const prof = [...(even ? [[-0.24, -2.4]] : []), [-0.2, -0.12], [-0.02, lift * 0.72], [0.3, lift], [w * 0.5, lift * 1.15], [w - 0.35, lift], [w - 0.05, lift * 0.75], [w + 0.12, -0.05]], rows = [], outs = [];
  for (const [d, l] of prof) { const row = [], o = []; for (let i = 0; i <= n; i++) { const a = -Math.PI + (i / n) * TAU, y = top(a) - d + (up ? up(a) * (1 - max(0, d) / w) : 0), q = k.around(a / RAD, y) || (row.length ? { p: row[i - 1], n: o[i - 1] } : null); if (!q) return; const m = [sin(a), 0.12, cos(a)]; row.push(even ? [q.p[0], y, q.p[2]] : vec.add(q.p, m, l)); o.push(m); } rows.push(row); outs.push(o); }
  // (`even`: one smooth ring over a skirt that is pleated under it; `up`: cm higher, by angle)
  if (even) { const R = rows.map((row) => { const r = row.slice(0, n).map((p) => hypot(p[0], p[2] + 0.8)), m = r.map((_, i) => { let v = 0; for (let c = -5; c <= 5; c++) v = max(v, wrap(r, i + c)); return v; }); return blur(blur(m, 4), 3); }), least = R[3]; rows.forEach((row, j) => row.forEach((p, i) => { const a = -Math.PI + (i / n) * TAU, r = max(wrap(R[j], i), j < 4 ? wrap(least, i) : 0) + prof[j][1] + (out ? out(a) * (j < 2 ? 0.7 : 1 - 0.75 * clamp(prof[j][0] / w)) : 0); row[i] = [sin(a) * r, p[1], cos(a) * r - 0.8]; })); rows.shift(); outs.shift(); rows[0] = rows[0].map((p, i) => [p[0], p[1], p[2]]); }
  const at = [0]; for (let i = 1; i <= n; i++) at.push(at[i - 1] + hypot(...vec.sub(rows[3][i], rows[3][i - 1])));
  k.net(rows, mat, { out: outs, uv: (i, j) => [straight ? (-Math.PI + (j / n) * TAU) * straight + shift : at[j] - at[n >> 1], rows[i][j][1]] });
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
function tier(k, y, { depth = 24, wide = 8, folds = 21, deep = 2.1, n = 340, rows = 13, slow = false } = {}) {
  const ring = Array.from({ length: n }, (_, i) => k.around(-180 + (i / n) * 360, y)).map((q, i, A) => q || A[i - 1]), grid = [], outs = [], sh = y * 0.7;
  for (let i = 0; i <= rows; i++) {
    const v = i / rows, row = [], o = [];
    for (let j = 0; j < n; j++) {
      const a = -Math.PI + (j / n) * TAU, q = ring[j], r = hypot(q.p[0], q.p[2] + 0.8), ph = folds * a + sh + 0.8 * sin(2 * a + sh) + 0.6 * sin(3 * a + 2 * sh) + 0.35 * sin(5 * a), u = 0.5 + 0.5 * cos(ph), wave = 2 * u ** 0.8 - 1, big = 0.78 + 0.3 * sin(3 * a + sh) + 0.25 * sin(5 * a + 1);
      const f = deep * big * v ** 0.7 * wave + 0.25 * deep * v * cos((2 * folds - 5) * a + sh), R = r + 0.3 + wide * (slow ? v ** 1.35 : 0.2 * (1 - (1 - v) ** 4) + 0.8 * v ** 0.9) + f, b = a + (0.9 * big * sin(ph + 0.2) * v) / folds;
      row.push([sin(b) * R, y + 0.25 - depth * v - (0.5 * wave + 1.1 * cos(a)) * v * v, cos(b) * R - 0.8]); o.push([sin(b), 0.2, cos(b)]);
    }
    grid.push(row); outs.push(o);
  }
  k.net(grid, "cloth", { wrap: true, out: outs, uv: (i, j) => [(j / n) * 420, -(i / rows) * depth], gather: (i, j) => [(j / n) * 168, (i / rows) * depth, max(0.4, 0.95 * max(0, 1 - i / rows / 0.8) ** 0.9)] });
  k.cord(grid[rows].map((p, j) => ({ p, n: outs[rows][j] })), 0.12, "cloth", { closed: true, lift: 0, sides: 5 });
  // the gathering seam: a narrow turned heading; then the place of the next bow, on the front of the hem
  const f = grid[rows - 1].reduce((m, p) => (abs(p[0]) < 3.2 && p[2] > m[2] ? p : m), [0, 0, -99]);
  k.cord(ring.map((q) => ({ p: vec.add([q.p[0], y + 0.25, q.p[2]], q.n, 0.18), n: q.n })), 0.2, "cloth", { closed: true, lift: 0, sides: 5 });
  const e = grid[rows - 5].reduce((m, p) => (abs(p[0]) < 3.2 && p[2] > m[2] ? p : m), [0, 0, -99]), lean = clamp((f[2] - e[2]) / (e[1] - f[1]), 0, 1); return { p: [0, f[1] + 1.2, f[2] - 1.2 * lean], n: [0, 0, 1], lean };
}

/** A satin ribbon bow that lies on the skirt: two full loops, a knot and two tails with slanted ends. */
function ribbon(k, q, size = 5, mat, slope = 0.2, lean = 0) {
  if (!q) return; const n = vec.unit([q.n[0], 0, q.n[2]]), X = vec.unit(vec.cross([0, 1, 0], n)), c = vec.add(q.p, n, 0.4), P = (x, y, z) => { const l = z * size - lean * max(-0.42, y) * size - (x * size) ** 2 / 44; return [c[0] + X[0] * x * size + n[0] * l, c[1] + y * size, c[2] + X[2] * x * size + n[2] * l]; };
  // (it leans back with the slope of the cloth and bends round the body with it)
  for (const s of [1, -1]) {
    const loop = []; for (let i = 0; i <= 22; i++) { const v = i / 22, a = v * TAU, o = 0.5 - 0.5 * cos(a), back = v > 0.5, wide = 0.085 + 0.26 * o ** 0.8 * (back ? 0.94 : 1), x = 0.08 + 0.98 * o ** 0.92, z = 0.06 + 0.2 * sin(a) * (0.4 + 0.6 * o), up = 0.1 * o - 0.05 * o * o; loop.push(Array.from({ length: 9 }, (_, j) => { const w = j / 4 - 1, pinch = (1 - o) ** 2; return P(s * (x - 0.24 * abs(w) ** 2.6 * o ** 3), up + w * wide * (1 - 0.12 * o ** 4), z + 0.045 * cos(w * 7) * pinch * 1.2 + 0.03 * (1 - w * w) * o); })); }
    k.net(loop, mat, { out: null, uv: (i, j) => [i, j] });
    const tail = []; for (let i = 0; i <= 12; i++) { const v = i / 12, mid = 0.1 + 0.42 * v ** 0.9, wide = 0.07 + 0.12 * v ** 0.6; tail.push(Array.from({ length: 5 }, (_, j) => { const w = j / 2 - 1; return P(s * (mid + w * wide), -1.05 * v - (i === 12 ? 0.07 * (1 - abs(w)) * -1 : 0) + s * w * -0.05, 0.05 + (0.12 + slope * 1.5) * v + 0.05 * sin(v * 7 + s) + 0.03 * cos(w * 3) * (1 - v)); })); } k.net(tail, mat, { out: n, uv: (i, j) => [j, i] });
  }
  const knot = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; knot.push(Array.from({ length: 7 }, (_, j) => { const v = j / 3 - 1; return P(cos(a) * (0.13 - 0.025 * (1 - v * v)), v * 0.15, 0.08 + sin(a) * 0.2 * (1 - 0.25 * v * v) + 0.012 * cos(v * 9)); })); } k.net(knot, mat, { out: n });
}

/** A lining in another colour, just inside the lower part: it shows where the slit parts. */
function lining(k, mat, { from = 56, at: At = null, m = 20, n = 84 } = {}) {
  if (k.part !== "skirt-length") return; const at = At ?? slitDeg(k), rows = [], y1 = min(from, k.top - 1), y0 = k.bottom + 0.35;
  for (let i = 0; i <= m; i++) { const y = lerp(y1, y0, i / m), row = []; let l = at - 3, r = at + 3; while (r < at + 45 && !k.around(r, y)) r += 0.5; while (l > at - 45 && !k.around(l, y)) l -= 0.5; for (let j = 0; j <= n; j++) { const q = k.around(lerp(r + 0.7, l + 359.3, j / n), y); row.push(q ? vec.add(q.p, [q.n[0], 0, q.n[2]], -0.4) : row[j - 1] || [0, y, 0]); } rows.push(row); }
  k.net(rows, mat, { out: rows.map((r) => r.map((p) => [-p[0], 0, -p[2]])), uv: (i, j) => [j, i] });
}

/** The front zip of the checkerboard mini: a stand with topstitching, metal teeth and a slider with a large ring. */
function ringZip(k) {
  let hem = k.bottom; while (hem < k.bottom + 4 && ![-3.4, 0, 3.4].every((x) => k.front(x, hem + 0.15))) hem += 0.1; // (a hem that swings: from its lowest cloth at the front)
  const top = rim(k)(0), y1 = top - 0.25, y0 = hem + 0.15, m = 44, line = rim(k), half = (y) => { const q = k.around(14.6, y); return q ? q.p[0] : 3; }, rows = [], mid = [];
  for (let i = 0; i <= m; i++) { const row = [], w = half(lerp(y1, y0, i / m)); for (const [x, l] of [[-w - 0.03, -0.1], [-w, 0.1], [-w + 0.16, 0.17], [-w / 2, 0.18], [0, 0.18], [w / 2, 0.18], [w - 0.16, 0.17], [w, 0.1], [w + 0.03, -0.1]]) { const e = line(x / 11.5) - 0.1, y = lerp(e, y0, i / m), up = 0.4 * ease((y - e + 4.4) / 0.6), q = k.front(x, y); if (!q) return; row.push(vec.add(q.p, q.n, l + up)); if (!x) mid.push({ p: vec.add(q.p, q.n, 0.2 + up), n: vec.unit([0, q.n[1] * 0.5, q.n[2]]) }); } rows.push(row); }
  k.net(rows, "cloth", { out: [0, 0, 1], uv: (i, j) => [(-1 + j / 4) * 4.3 + 18, rows[i][j][1]] }); const path = smooth(mid, 3);
  for (const s of [1, -1]) { k.band(path, s * 0.62, { color: "#191817", rough: 0.85 }, { lift: 0.05 }); for (const v of [0.34, 0.9]) sewnLine(k, rows.map((r) => { const a = r[4], b = r[s > 0 ? 5 : 3], c = r[s > 0 ? 6 : 2], q = v < 0.5 ? vec.mix(a, b, v * 2) : vec.mix(b, c, v * 2 - 1); return { p: q, n: [0, 0, 1] }; }), "#8c8576", false, { r: 0.035, long: 0.3, gap: 0.18 }); }
  let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...vec.sub(path[i].p, path[i - 1].p)); resample(path, round(L / 0.3)).forEach((q, i) => { if (i < 7) return; const x = i % 2 ? 0.06 : -0.06; k.cord([{ p: [x - 0.17, q.p[1], q.p[2]], n: q.n }, { p: [x + 0.17, q.p[1], q.p[2]], n: q.n }], 0.085, STEEL, { lift: 0.12, sides: 5 }); });
  const at = (y) => path.reduce((a, b) => (abs(b.p[1] - y) < abs(a.p[1] - y) ? b : a)), a = at(y1 - 0.9), b = at(y1 - 2.3), c = at(y1 - 4.6); k.cord([a, b], (t) => 0.42 - 0.12 * t, STEEL, { lift: 0.2, sides: 10 });
  k.cord([a, b].map((q) => q), 0.16, STEEL, { lift: 0.62, sides: 8 }); k.hoop({ p: vec.add(c.p, c.n, 0.42), n: c.n }, 1.85, 0.27, STEEL);
}

/** Two leather straps with buckles on the hip, that lie smooth over the pleats. */
function straps(k) {
  const top = rim(k); for (const [d, x0, x1] of [[2.4, 1.4, 11.8], [7.2, 2.4, 13]]) {
    const y0 = top(0.55) - d, line = []; for (let i = 0; i <= 40; i++) { const x = lerp(x0, x1, i / 40), y = y0 + (x - x0) * 0.13, q = [-1, 0, 1].map((v) => k.front(x, y + v)).filter(Boolean).reduce((a, b) => (!a || b.p[2] > a.p[2] ? b : a), null); if (!q) return; line.push({ p: [x, y, q.p[2]], n: vec.unit([q.n[0], 0, q.n[2]]) }); }
    const path = smooth(line, 14).map((q) => ({ p: vec.add(q.p, q.n, d < 4 ? 0.62 : 0.5), n: q.n })), h = 1.2, X = path.map((q, i) => vec.unit(vec.sub((path[i + 1] || q).p, (path[i - 1] || q).p))), Y = path.map((q, i) => { const v = vec.cross(q.n, X[i]); return v[1] < 0 ? v.map((c) => -c) : v; });
    const put = (i, v, l) => vec.add(vec.add(path[i].p, Y[i], v), path[i].n, l), rows = [], outs = [];
    for (let i = 0; i <= 40; i++) { const w = h * min(1, 0.06 + i / 6.5), e = i > 38 ? -0.3 : 0; rows.push([[-1, -0.35], [-1, 0.06], [-0.9, 0.15], [-0.45, 0.19], [0, 0.2], [0.45, 0.19], [0.9, 0.15], [1, 0.06], [1, -0.35]].map(([v, l]) => put(i, v * w, l + e * (i - 38)))); outs.push(rows[i].map(() => path[i].n)); }
    k.net(rows, LEATHER, { out: outs }); for (const v of [-0.94, 0.94]) sewnLine(k, path.slice(5, 38).map((q, j) => ({ p: put(j + 5, v, 0.17), n: q.n })), "#6a5c4e", false, { r: 0.03, long: 0.24, gap: 0.15 });
    // the frame, its prong, a keeper beside it and the holes
    const c = 20, frame = []; for (let i = 0; i < 40; i++) { const t = (i / 40) * TAU, sq = (v) => Math.sign(v) * abs(v) ** 0.32; frame.push({ p: vec.add(vec.add(path[c].p, X[c], 1.45 * sq(cos(t))), Y[c], 1.75 * sq(sin(t))), n: path[c].n }); }
    k.cord(frame, 0.21, OLD_BRASS, { closed: true, lift: 0.36, sides: 8 }); k.cord([-1.35, -0.5, 0.5, 1.5].map((v, i) => ({ p: vec.add(vec.add(path[c].p, X[c], -v), path[c].n, [0.42, 0.34, 0.36, 0.5][i]), n: path[c].n })), 0.13, OLD_BRASS, { lift: 0, sides: 7 });
    k.net([-0.35, -0.3, 0.3, 0.35].map((u, i) => [-1.32, -1.3, -0.6, 0.6, 1.3, 1.32].map((v, j) => vec.add(put(28, v, i % 3 || 0 ? 0.33 : 0.1), X[28], u).map((q, o) => q - (j % 5 ? 0 : path[28].n[o] * 0.4)))), LEATHER, { out: path[28].n });
    for (const i of [6, 9, 12]) k.button({ p: put(i, 0, 0.17), n: path[i].n }, 0.16, { color: "#0b0a09", rough: 0.9 }, { dome: 0.3, rim: false, lift: 0 });
  }
}

/** The shadow each pressed pleat throws on the next one (or, in a box pleat, the dark of its gap), as artwork: x 0..n*w cm. */
function creases(g, k, box = false) {
  const n = 16, w = 120 / n, y0 = k.bottom - 2, y1 = 101, dark = box ? "8,2,4" : "3,5,18";
  for (let i = -1; i <= n; i++) {
    const a = (i / n) * TAU, x = w * i - (1.9 * sin(a) + (box ? 0 : 0.3)) / 3;
    const wedge = (u0, u1, v0, v1, o) => { g.save(); g.translate(x, 0); const c = g.createLinearGradient(v0, 0, v1, 0); for (let q = 0; q <= 6; q++) c.addColorStop(q / 6, `rgba(${dark},${o * (1 - q / 6) ** 1.6})`); g.fillStyle = c; g.beginPath(); g.moveTo(v0, y1); g.lineTo(u0, y1); g.lineTo(u1, y0); g.lineTo(v0, y0); g.fill(); g.restore(); };
    if (box) for (const s of [1, -1]) { wedge(s * w * 0.03, s * w * 0.11, 0, s * w * 0.13, 0.8); wedge(s * w * 0.3, s * w * 0.42, s * w * 0.09, s * w * 0.45, 0.22); } else { wedge(w * 0.14, w * 0.46, -0.04, w * 0.48, 0.62); wedge(-w * 0.1, -w * 0.12, 0, -w * 0.14, 0.16); }
  }
}

const SEAM_INK = { dark: "rgba(0,0,0,.42)", light: "rgba(255,255,255,.12)", width: 0.16 };
// (a plain seam or a dart in any colour: a fine shadow and hardly a light beside it, so it is never a pinstripe on black)
const SEAM_SOFT = { dark: "rgba(0,0,0,.45)", light: "rgba(255,255,255,.03)", width: 0.11 };
/** A row of horn buttons down the centre front (of the mini and of the length over it), each with its buttonhole bar. */
function buttons(k, { from = 98, step = 11.4, n = 5 } = {}) {
  const base = k.part === "skirt-base", y1 = base ? rim(k)(0) - 3.6 : k.top - 0.02, y0 = k.bottom + 1.2;
  // (with a lap hem each piece has its own row: three down the mini, clear of its hem; under the hem the length begins again)
  if (k.lip) { if (base) step = (from - (k.bottom + 5)) / 2; else from = k.top - k.lip - 5; }
  for (let i = 0; i < n; i++) { const y = from - i * step; if (y > y1 - 0.5 || y < y0) continue; const q = k.front(0, y); if (!q) continue; k.button({ p: vec.add(q.p, q.n, 0.02), n: q.n }, 1.65, { color: "#0c0b0b", rough: 0.28, coat: 0.5 }, { dome: 0.34, holes: 4 });
    const slot = []; for (let j = 0; j <= 8; j++) { const e = k.front(-0.8 + j * 0.2, y + 1.9); if (e) slot.push({ p: vec.add(e.p, e.n, 0.06), n: e.n }); } if (slot.length > 3) k.cord(slot, 0.11, { color: "#141312", rough: 0.9 }, { lift: 0.02, sides: 5 }); }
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
  const flower = (x, y, r, n) => { for (let q = 0; q < n; q++) { const a = (q / n) * TAU + TAU / n / 2, C = cos(a), S = sin(a), P = (u, v) => [x + (C * u - S * v) * r, y + (S * u + C * v) * r], w = (2.9 / n) * 0.98; g.beginPath(); g.moveTo(...P(0.33, 0.02)); g.bezierCurveTo(...P(0.5, w * 0.7), ...P(0.76, w * 1.04), ...P(0.97, w * 0.6)); g.quadraticCurveTo(...P(0.98, w * 0.2), ...P(0.92, 0)); g.quadraticCurveTo(...P(0.98, -w * 0.2), ...P(0.97, -w * 0.6)); g.bezierCurveTo(...P(0.76, -w * 1.04), ...P(0.5, -w * 0.7), ...P(0.33, -0.02)); g.fill(); g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = r * 0.026; for (const v of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo(...P(0.42, v * w * 0.4)); g.lineTo(...P(0.8 - abs(v) * 0.2, v * w)); g.stroke(); } g.restore(); }
    g.lineWidth = r * 0.05; g.beginPath(); g.arc(x, y, r * 0.27, 0, TAU); g.stroke(); for (let q = 0; q < 12; q++) { g.beginPath(); g.arc(x + cos((q / 12) * TAU) * r * 0.19, y + sin((q / 12) * TAU) * r * 0.19, r * 0.028, 0, TAU); g.fill(); } g.beginPath(); g.arc(x, y, r * 0.11, 0, TAU); g.fill(); };
  for (const x of [0, W]) {
    flower(x, 17.2, 6.6, 10);
    for (const s of [1, -1]) { const F = (u) => (s > 0 ? u : Math.PI - u);
      line([[x, 7], [x + s * 2.4, 8.2], [x + s * 5, 7.7], [x + s * 7, 9.2]]); curl(x + s * 7.5, 10.4, 1.3, s > 0 ? -1.9 : -1.24, s); line([[x + s * 2, 8.1], [x + s * 6, 10.6], [x + s * 8.3, 14.6], [x + s * 7.7, 19.2], [x + s * 6.6, 22.4], [x + s * 7.4, 25.2]], 0.42); curl(x + s * 6.3, 25.6, 1.1, s > 0 ? 0 : Math.PI, s); line([[x + s * 1, 26.4], [x + s * 3.4, 25.2], [x + s * 5, 26.2], [x + s * 4.7, 28]], 0.42);
      for (const [u, v, n, a, w] of [[1.4, 7.7, 2.7, 1.35], [3.4, 8.2, 2.5, 0.85], [4.6, 7.8, 2.2, -0.75], [5.6, 11.2, 2.9, 0.1], [6.9, 13.2, 2.9, 0.75], [7.8, 15.6, 2.8, 0.2], [7.9, 18, 3, 1.0], [7.6, 20.4, 2.9, 0.55], [6.7, 22.6, 2.9, 1.9], [2.6, 25.6, 2.2, 0.9], [4.7, 27.6, 2.4, 1.3], [4.9, 26.4, 1.9, 0.3], [7.5, 19.4, 2, 2.6]]) L(x + s * u, v, n, F(a), w); L(x, 7, 3.4, F(0.95)); L(x, 27, 3.1, F(0.75)); L(x, 30, 2.8, F(0.8)); L(x, 32.4, 2.2, F(0.85)); }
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

/** Grey marl: dark and pale fibres spun together over the visitor's ground, a shade deeper, as a fine plain weave. */
function marl(g, w, h, base) {
  g.fillStyle = darker(base, 0.36); g.fillRect(0, 0, w, h); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, dab = (x, y, a, b, c) => { g.fillStyle = c; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) g.fillRect(x + dx, y + dy, a, b); };
  for (let i = 0; i < 5200; i++) { const up = i % 2, l = 0.12 + r() * 0.5; dab(r() * w, r() * h, up ? 0.045 : l, up ? l : 0.045, r() < 0.5 ? "rgba(255,255,255,.13)" : "rgba(0,0,0,.16)"); }
}
/** Eclipse: the seams of the cut. One line from the waist, that parts at the knee round each godet. */
function godetSeams(g, k, w) {
  const x = (deg) => ((((deg / 360) % 1) + 1) % 1) * w, fork = 70, seam = (deg, to) => { for (const o of [-w, 0, w]) draw.path(g, Array.from({ length: 14 }, (_, i) => { const y = lerp(k.top, k.bottom, i / 13), v = ease((fork - y) / 60) * to; return [x(deg) + (v / 360) * w + o, y]; }), "rgba(0,0,0,.5)", 0.2); };
  for (const deg of [-24, 24, 78, -78, 135, -135, 180]) { if (k.part === "skirt-base") seam(deg, 0); else { seam(deg, 13); seam(deg, -13); } }
}

/** Raw denim: deep dye with a slub of paler warp and the odd white fleck of the weft. */
function rawDenim(g, w, h, base) {
  g.fillStyle = darker(base, 0.42); g.fillRect(0, 0, w, h); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, line = (x, y, l, c, t) => { g.fillStyle = c; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) g.fillRect(x + dx, y + dy, t, l); };
  // the twill: slanting ribs, a pale thread on each
  g.lineCap = "butt"; for (const [c, o, t] of [["rgba(0,0,10,.3)", 0, 0.2], ["rgba(190,206,240,.17)", 0.2, 0.13]]) { g.strokeStyle = c; g.lineWidth = t; g.beginPath(); for (let i = -h; i < w + h; i += 0.4) { g.moveTo(i + o, -0.2); g.lineTo(i + o + h + 0.4, h + 0.2); } g.stroke(); }
  for (let i = 0; i < 2600; i++) line(r() * w, r() * h, 0.5 + r() * 2.4, r() < 0.5 ? "rgba(225,232,245,.06)" : "rgba(0,0,12,.12)", 0.035 + r() * 0.04); for (let i = 0; i < 900; i++) line(r() * w, r() * h, 0.05, "rgba(235,238,245,.16)", 0.08 + r() * 0.12);
}
const INK = (y) => lerp(8.6, 7.4, clamp((104 - y) / 20)) + 1.6 * sin(Math.PI * clamp((106 - y) / 56)); // the princess seam: x at height y
function inkSeams(g, k, side) {
  const y1 = k.top, y0 = k.bottom, run = (f) => Array.from({ length: 24 }, (_, i) => { const y = lerp(y1, y0, i / 23); return [f(y), y]; });
  // worn paler along the seams and the hem
  const worn = (pts, w) => { for (let i = 0; i < 7; i++) draw.path(g, pts, "rgba(140,172,235,.009)", w * (0.25 + i / 7)); }, across = k.part === "skirt-base" ? y0 : y1;
  for (const s of [1, -1]) worn(run((y) => s * INK(y)), 2.6); if (side < 0) worn([[0, y1], [0, y0]], 2.6); worn([[-26, across], [26, across]], 3.4); if (k.part === "skirt-length") worn([[-26, y0 + 0.9], [26, y0 + 0.9]], 2.8);
  for (const s of [1, -1]) { draw.seam(g, run((y) => s * INK(y)), { dark: "rgba(4,6,18,.7)", light: "rgba(210,220,245,.12)", width: 0.16 }); }
  if (side < 0) draw.seam(g, [[0, y1], [0, y0]], { dark: "rgba(4,6,18,.7)", light: "rgba(210,220,245,.12)", width: 0.16 });
  if (!k.lip) { const y = k.part === "skirt-base" ? y0 + 0.12 : y1 - 0.12; draw.path(g, [[-26, y], [26, y]], "rgba(4,6,18,.7)", 0.18); }
  if (k.part === "skirt-length") draw.path(g, [[-26, y0 + 2.1], [26, y0 + 2.1]], "rgba(4,6,18,.35)", 0.14);
}
function inkStitches(k) {
  const base = k.part === "skirt-base", y1 = base ? rim(k)(0) - 4.4 : k.top - 0.2, y0 = k.bottom + (base ? 0.5 : 0.4);
  for (const s of [1, -1]) for (const d of [0.32, -0.32]) for (const behind of [false, true]) { const top = base ? rim(k)(behind ? Math.PI - s * 0.6 : s * 0.6) - 4.6 : y1; sewnLine(k, k.line(Array.from({ length: 16 }, (_, i) => { const y = lerp(top, y0, i / 15); return [s * INK(y) + d, y]; }), { behind, step: 0.6 }), THREAD); }
  const ring = (y) => { const out = []; for (let i = 0; i < 180; i++) { const q = k.around(i * 2, y); if (q) out.push(q); } return out; };
  if (base) { sewnLine(k, ring(k.bottom + (k.lip ? 1.9 : 0.55)), THREAD, true); if (k.lip) hem(k); } else { sewnLine(k, ring(k.top - 0.55), THREAD, true); sewnLine(k, ring(k.bottom + 1.9), THREAD, true); }
}
for (const r of Object.values(skirts)) if (r.shape) r.shape = worn(r.shape);
