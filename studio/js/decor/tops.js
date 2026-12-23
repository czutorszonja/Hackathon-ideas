// Decoration for the marketplace tops (see decor-kit.js for the tools and the coordinates).
import { draw, lerp, clamp, ease, resample, smooth, vec, dice } from "../decor-kit.js";

const { add, sub, dot, cross, unit, mix } = vec, { sin, cos, abs, min, max, hypot, round, PI } = Math;
const GOLD = { color: "#c79a3e", metal: 0.85, rough: 0.34 };
const LACE = { lace: "#e9dcc0", scallop: 3 };
const CUT = { dark: "rgba(0,0,0,.5)", light: "rgba(255,255,255,.09)", width: 0.12 };
const THREAD = ["#c9a14e", "#7a5518", "#f3d993"], SHADE = { color: "#000000", rough: 0.9, alpha: 0.42 };

export const tops = {
  // Vow bodice: a sweetheart corset in velvet with a gold vine, small gathered cap sleeves
  vow: {
    cloth: "velvet", grain: { straight: 14 }, shape: [raised(heart), peplum({ len: 5.5 })],
    art: { half: 20, relief: 0.05, metal: 0.55, rough: 0.42, front(g) {
      corset(g, [[8.6, 126], [8.3, 119], [6.4, 110], [7.6, 100]], [[11.6, 121], [10, 112], [11.4, 100]]);
      const top = (x, d) => [x, heart(x) - d];
      const edge = Array.from({ length: 61 }, (_, i) => top(-13.5 + i * 0.45, 0.35));
      draw.stem(g, edge, THREAD[0], 0.34); for (const [x, y] of resampled(edge, 0.55)) dot2(g, x, y - 0.42, 0.13, THREAD[2], THREAD[1]);
      for (const s of [-1, 1]) {
        const vine = [[0.9, 120.8], [2.6, 123.4], [4.6, 126.4], [6.6, 127.2], [8.6, 126.5], [10.6, 126.9], [12.8, 126.2]].map(([x, y]) => [s * x, y]);
        draw.stem(g, vine, THREAD[0], 0.17);
        for (const [x, y, l, a] of [[1.8, 122.2, 1.5, 2.2], [2.2, 122.8, 1.5, -0.3], [3.3, 124.6, 1.5, 2.4], [3.4, 124.7, 1.6, 0], [6.4, 127.2, 1.5, -1], [7.3, 127.1, 1.4, 0.8], [8.2, 126.7, 1.5, -1.4], [9.4, 126.5, 1.4, 0.7], [10, 126.7, 1.4, -0.9], [11.2, 126.8, 1.3, 0.6], [12, 126.6, 1.3, -0.8]]) draw.sewnLeaf(g, s * x, y, l, s > 0 ? a : PI - a, THREAD, { wide: 0.3, gap: 0.07 });
        draw.poppy(g, s * 5, 126.2, 1.35, GILT); draw.poppy(g, s * 9, 126, 0.85, GILT); draw.poppy(g, s * 2.7, 122.9, 0.7, GILT);
      }
      draw.poppy(g, 0, 119.6, 1.7, GILT); for (const [l, a] of [[2.3, -PI / 2], [1.7, -PI / 2 - 0.75], [1.7, -PI / 2 + 0.75]]) draw.sewnLeaf(g, cos(a) * 1.3, 119.6 + sin(a) * 1.3, l, a, THREAD, { wide: 0.3, gap: 0.07 });
    } },
    build(k) { for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8.5, puff: 2.2, folds: 7, amp: 0.3, gather: 0.8 }); },
  },
  // Locket bodice: velvet, a mandarin collar over a diamond opening, four black frogs
  locket: {
    cloth: "velvet", grain: { straight: 14 }, shape: [closed(diamond), peplum({ len: 5.5 })],
    art: { half: 20, front(g) { corset(g, [[13.6, 131], [10.4, 127], [8.4, 119], [6.6, 110], [7.8, 100]], [[12, 120], [10.2, 112], [11.6, 100]], false); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8, puff: 0.5 });
      collar(k, { notch: 6 });
      const S = skin(k), BLACK = { color: "#17151a", rough: 0.42, sheen: 0.3 };
      k.cord(S.line([[0, 125.6], [0, 101]]), 0.12, "cloth", { lift: 0.02 });
      for (const y of [140.6, 123.4, 116, 108.6]) for (const s of [1, -1]) frog(k, S, 0, y, s, { reach: 0.45, loop: 2.7, r: 0.15, mat: BLACK, bar: false, knot: s > 0 ? 0.55 : 0 });
    },
  },
  // Chapel top: scalloped lace down the plunge, lace flutter sleeves
  aisle: {
    cloth: "satin",
    art: { half: 24, front(g) { draw.seam(g, [[-8.4, 122], [-8.2, 116], [-6.6, 108], [-6.8, 100]]); draw.seam(g, [[8.4, 122], [8.2, 116], [6.6, 108], [6.8, 100]]); draw.seam(g, [[-14, 118], [-11.6, 108], [-11.8, 100]]); draw.seam(g, [[14, 118], [11.6, 108], [11.8, 100]]); draw.seam(g, [[0, 121], [0, 100]]); } },
    build(k) {
      const onto = (p) => (p[2] > -2 ? k.front(p[0], p[1]) : k.back(p[0], p[1]));
      for (const s of [-1, 1]) k.band(k.vee(s, { past: 4 }), (u) => s * 5.4 * Math.min(1, (1 - u) * 9), { ...LACE, deep: 5.4 }, { lift: s > 0 ? 0.2 : 0.12, rows: 9, over: onto });
      for (const side of ["armRight", "armLeft"]) { k.flutter(side, { depth: 12, mat: { ...LACE, deep: 11, scallop: 4 } }); k.flutter(side, { depth: 7.5, waves: 3.6, lift: 0.5, mat: { ...LACE, deep: 7, scallop: 4 } }); }
    },
  },
  // Overture jacket: eight rows of gold braid with trefoil loops, piping and buttons
  overture: {
    shape: [standing(), peplum({ len: 5.5 })], grain: { straight: 14 },
    art: { half: 20, front(g) { corset(g, [[12.6, 128], [10.4, 118], [8.4, 110], [9.4, 100]], null, false); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 7, puff: 0.6 });
      const S = skin(k);
      for (const s of [1, -1]) k.cord(S.line([[0.34 * s, 101], [0.34 * s, 142], [0.7 * s, 144.5], [1.6 * s, 147]]), 0.13, GOLD);
      const top = collarTop(k); if (top.length) k.cord(top, 0.14, GOLD, { closed: true, lift: 0 });
      for (let i = 0; i < 8; i++) {
        const y = 138.2 - i * 4.75, w = [7.4, 8.2, 8.6, 8.4, 7.2, 6, 5.6, 6][i];
        for (const s of [1, -1]) frog(k, S, 0, y, s, { reach: w, loop: 2.7 - 0.09 * i, r: 0.24, mat: GOLD, bar: true, knot: 0.8 });
        medal(k, S(0, y), 1.05);
      }
    },
  },
  // Paper crane top: a wide folded lapel crossing over to a knot at the waist, squared shoulders
  fold: {
    cloth: "wool", grain: { straight: 14 }, shape: [raised((x) => 129.4 + abs(x) * 2.1, { half: 8.6 }), creased(6.4, 111), peplum({ len: 4, out: 0.7 })],
    art: { half: 20, front(g) { corset(g, [[9.4, 121], [8.6, 113], [9.8, 100]], null, false); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 5.6, flat: 0.55, puff: 0.35, gap: 1.3, from: 0.36, pow: 0.6 });
      const S = skin(k), A = [[-8.3, 145.6], [-6, 142], [-3.4, 136.6], [-0.4, 130.2], [2.6, 123.6], [5, 117], [6.6, 111.8]], B = [[-13.2, 143.4], [-14, 137.6], [-13.9, 131.4], [-12.2, 126.8], [-7.6, 124.2], [-1, 117.6], [5.6, 110.4]];
      lapel(k, S, A, B); knotted(k, S, 6.5, 111, { mat: "cloth", len: 15.5, lean: 0.22, wide: 3.3, size: 1.55 });
    },
  },
  // Apex racing top: racing stripes over the shoulders and down the sides, a front zip
  apex: {
    cloth: "drill", grain: { straight: 14 }, shape: [standing()],
    art: { half: 20, relief: 0.02, rough: 0.6, both: true, front(g) {
      for (const s of [1, -1]) { stripes(g, [[6.6, 145], [9.6, 142.6], [12.6, 140.4], [16, 138.8]].map(([x, y]) => [s * x, y]), [[-1.35, 1.35, WHITE], [0, 1.35, COAL], [1.35, 1.35, WHITE]]); stripes(g, [[16, 129.6], [13.2, 125.6], [11.2, 119], [9.2, 112], [8.9, 104]].map(([x, y]) => [s * x, y]), [[-0.8 * s, 1.5, WHITE], [0.7 * s, 1.5, COAL]]); draw.seam(g, [[5.4, 139], [6.2, 128], [5.4, 116], [5.6, 104]].map(([x, y]) => [s * x, y]), { ...CUT, top: "rgba(60,0,0,.35)" }); }
      for (const d of [106.5, 106.9]) draw.dashes(g, [[-17, d], [17, d]], "rgba(60,0,0,.4)", 0.09, 0.3, 0.16);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 8, puff: 0.5 }); if (c) for (const back of [0, 1]) for (const [d, col] of [[0, WHITE], [1, COAL], [2, WHITE]]) capStripe(k, c, (v) => { const u = lerp(0.36, 0.2, v) - d * 0.05; return back ? 1 - u : u; }, back ? -0.05 : 0.05, col); }
      const S = skin(k); k.zip([[0, 146.2], [0, 106]], { metal: "#c9ccd2", tape: "#161516", width: 0.55 }); void S;
    },
  },
  // Remnant bodice: denim patches, light and dark, joined with double orange topstitching
  remnant: {
    cloth: "denim", grain: { straight: 14 }, shape: [peplum({ len: 4.5 })],
    art: { half: 20, both: true, front(g) { patchwork(g); } },
    build(k) { for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 8, puff: 0.4 }); if (c) for (const v of [0.86, 0.95]) sew(k, Array.from({ length: 60 }, (_, i) => c.at(0.06 + 0.88 * (i / 59), v)), { color: "#c8863a", rough: 0.7 }); } },
  },
  // Beacon funnel top: an offset placket from the collar to the hem, a flapped patch pocket
  beacon: {
    cloth: "drill", grain: { straight: 14 }, shape: [standing({ front: 8.2, side: 7.6, back: 7.2, tall: -2.6, high: 13 })],
    art: { half: 20, both: true, front(g) {
      for (const s of [1, -1]) { twin(g, [[7.4, 143.2], [11, 140.6], [15, 137.8]].map(([x, y]) => [s * x, y])); twin(g, [[13.6, 126], [11.8, 116], [12.2, 104]].map(([x, y]) => [s * x, y])); }
      twin(g, [[-18, 107.2], [18, 107.2]]);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 6.2, flat: 0.45, puff: 0.3, gap: 1.2, from: 0.34, pow: 0.65 }); if (c) sew(k, Array.from({ length: 60 }, (_, i) => c.at(0.05 + 0.9 * (i / 59), 0.86)), SHADE); }
      const S = skin(k); placket(k, S); pocket(k, S, 2.6, 9.8, 121.4, 111.4);
    },
  },
  // Clover bodice: a laced sage corset, lace at the neck, daisies climbing on vines
  clover: {
    cloth: "cotton", grain: { straight: 14 }, shape: [peplum({ len: 5.5 })],
    art: { half: 20, relief: 0.035, rough: 0.75, front(g) {
      g.fillStyle = "rgba(20,26,12,.34)"; g.fillRect(-1.9, 98, 3.8, 33); corset(g, [[2.1, 130], [2.1, 98]], [[3.5, 130], [3.1, 116], [3.4, 98]], true); corset(g, [[12.4, 124], [10.4, 116], [9, 109], [10.4, 98]], null, false);
      for (const s of [1, -1]) daisies(g, s);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) sprig(k, cap(k, a, { len: 8.5, puff: 1.4 }));
      const S = skin(k), RIB = { color: "#f0e4cd", rough: 0.55, sheen: 0.4 }, H = hug(k), n = k.edge("neck");
      const e = spread(k, H, n, () => 1.25, 4, { closed: true, lift: () => 0.14 }); laceOn(k, e, 1.25, { lace: "#f4ead6", scallop: 7, deep: 1.7 });
      for (const s of [1, -1]) { const l = S.line([[2.1 * s, 130.4], [2.1 * s, 104]]); k.band(l, 0.7 * s, { lace: "#f4ead6", scallop: 8, deep: 1.4 }, { lift: 0.12 }); }
      const R = 7, y = (i) => lerp(128.6, 107.6, i / (R - 1)); for (let i = 0; i < R; i++) for (const s of [1, -1]) { k.button(S(2.7 * s, y(i)), 0.3, { color: "#8a7b52", metal: 0.6, rough: 0.4 }, { dome: 0.35 }); if (i < R - 1) ribbon(k, S.line([[2.7 * s, y(i)], [-2.7 * s, y(i + 1)]], 0.4), 0.72, RIB, s > 0 ? 0.42 : 0.26); }
      ribbon(k, S.line([[-2.7, y(0)], [2.7, y(0)]], 0.4), 0.72, RIB, 0.3); bowknot(k, S, 0, 106.2, RIB);
    },
  },
  // Ferry blouse: a white sailor collar with two navy stripes, a knotted navy scarf
  ferry: {
    cloth: "cotton", grain: { straight: 14 }, shape: [peplum({ len: 4, out: 0.4 })],
    art: { half: 20, both: true, front(g) { corset(g, [[8.2, 125], [7.6, 114], [8.4, 100]], null, true); corset(g, [[12.8, 124], [11.6, 114], [12, 100]], null, false); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8.5, puff: 0.7, gather: 0.5 });
      const H = hug(k), S = skin(k), NAVY = { color: "#1d2740", rough: 0.6, sheen: 0.35 }, white = { color: "#f3f0e8", rough: 0.78, sheen: 0.35 }; let tip = null;
      for (const s of [1, -1]) tip = sailor(k, H, s, white, NAVY) || tip;
      if (tip) { const [x, y] = [0, tip.p[1] - 1.1]; for (const s of [1, -1]) k.lay((u, v) => [s * lerp(0.2, 5.4, u), y + lerp(0, 5.6, u) + lerp(-1, 1, v) * lerp(0.9, 1.5, u)], NAVY, { lift: 0.14, nu: 14, nv: 5, bulge: 0.12 }); knotted(k, S, x, y - 0.6, { mat: NAVY, len: 14, lean: 0.3, wide: 3.2, size: 1.35, two: true }); }
    },
  },
};
const WHITE = "#f1f0ec", COAL = "#191819";
const GILT = { colours: THREAD, petals: 6, wide: 0.95, heart: [THREAD[2], THREAD[1], "#fff0c0"], stamens: null, dot: "#fff3cf", ruffle: 0.02, core: 0.3 };

// ---- lines of the cuts ----------------------------------------------------------
/** The sweetheart line: its height at x. */
function heart(x) { const X = abs(x); return 123.6 + 5.7 * sin((min(1, X / 5) * PI) / 2) ** 0.8 - 0.012 * max(0, X - 5) ** 2; }
/** The opening of the locket: half its width at height y; above it, the line of the neck. */
function diamond(y) { if (y > 139.3) return 8.7 * clamp((y - 139.3) / 6.4) ** 0.55; return y > 132.6 ? 4 * clamp((138 - y) / 5.4) : 4 * clamp((y - 125) / 7.6); }
/** Seams of a corset, both sides and the middle. */
function corset(g, a, b, mid = true) { for (const s of [1, -1]) for (const l of [a, b]) if (l) draw.seam(g, l.map(([x, y]) => [s * x, y]), CUT); if (mid) draw.seam(g, [[0, 117.5], [0, 98]], CUT); }
function dot2(g, x, y, r, light, dark) { g.beginPath(); g.arc(x, y, r * 1.25, 0, 7); g.fillStyle = dark; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = light; g.fill(); }
/** Points along a drawn line, evenly spaced. */
function resampled(pts, step) { const q = pts.map(([x, y]) => ({ p: [x, y, 0], n: [0, 0, 1] })); let L = 0; for (let i = 1; i < q.length; i++) L += hypot(...sub(q[i].p, q[i - 1].p)); return resample(q, max(2, round(L / step))).map((o) => o.p); }

// ---- the front as a soft, closed surface --------------------------------------------
const X0 = -15.4, Y0 = 97, ST = 0.7, NX = 45, NY = 76;
const over = (y, T) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; return lerp(T[i][1], T[i + 1][1], clamp((y - T[i][0]) / (T[i + 1][0] - T[i][0]))); };
/** How far the front of the cloth stands forward at (x, y), carried on over a neckline or an opening. */
function field(k) {
  if (k.szField) return k.szField; const Z = new Float32Array(NX * NY).fill(NaN);
  for (let j = 0; j < NY; j++) {
    const y = Y0 + j * ST, at = (i) => j * NX + i; for (let i = 0; i < NX; i++) { const q = k.front(X0 + i * ST, y); if (q) Z[at(i)] = q.p[2]; }
    const inner = over(y, [[143, 7.2], [144.5, 6.2], [146, 5.4], [150, 5]]), bulge = over(y, [[134, 0], [137, 0.3], [140, 0.7], [143, 1.4], [146, 2.6]]);
    let last = -1; for (let i = 0; i < NX; i++) { if (Number.isNaN(Z[at(i)])) continue; if (last >= 0 && i - last > 1) for (let h = last + 1; h < i; h++) { const t = (h - last) / (i - last); Z[at(h)] = lerp(Z[at(last)], Z[at(i)], t) + bulge * (1 - (2 * t - 1) ** 2); } last = i; }
    if (last < 0) for (let i = 0; i < NX; i++) { const x = X0 + i * ST; Z[at(i)] = inner - 0.09 * x * x; }
    else { let a = 0; while (Number.isNaN(Z[at(a)])) a++; for (let i = a - 1; i >= 0; i--) Z[at(i)] = Z[at(i + 1)] - 0.8; let b = NX - 1; while (Number.isNaN(Z[at(b)])) b--; for (let i = b + 1; i < NX; i++) Z[at(i)] = Z[at(i - 1)] - 0.8; }
  }
  const w = (t) => [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  return (k.szField = (x, y) => { const u = clamp((x - X0) / ST, 1, NX - 3), v = clamp((y - Y0) / ST, 1, NY - 3), i = min(NX - 4, Math.floor(u)), j = min(NY - 4, Math.floor(v)), a = w(u - i), b = w(v - j); let z = 0; for (let m = 0; m < 4; m++) for (let n = 0; n < 4; n++) z += a[n] * b[m] * Z[(j - 1 + m) * NX + i - 1 + n]; return z; });
}
/** A place on the front at (x, y), also over an opening; .line and .net lay paths and panels. */
function skin(k) {
  const F = field(k), at = (x, y, lift = 0) => { let q = k.front(x, y); if (!q) { const e = 0.3; q = { p: [x, y, F(x, y)], n: unit([(F(x - e, y) - F(x + e, y)) / (2 * e), (F(x, y - e) - F(x, y + e)) / (2 * e), 1]) }; } return lift ? { p: add(q.p, q.n, lift), n: q.n } : q; };
  at.line = (pts, step = 0.5) => { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = i === 1 ? 0 : 1; j <= m; j++) out.push(at(lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m))); } return out; };
  return at;
}

// ---- movers: the cut of the neck, the hem and the collar ----------------------------------
/** The neck edge as built (points in no order). */
function neckEdge(k) { k.edge("neck"); return k.loops.filter((q) => abs(q.c[0]) <= 9 && q.c[1] > 114 && q.lo < 147).flatMap((q) => q.pts.map((o) => o.p)); }
/** A line through scattered [t, v] pairs, in steps; keep = min or max where there are several. */
function table(pairs, lo, hi, step, keep) {
  const n = round((hi - lo) / step) + 1, T = new Float32Array(n).fill(NaN), s = pairs.slice().sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < n; i++) { const t = lo + i * step; let v = NaN; for (let j = 1; j < s.length; j++) if (s[j - 1][0] <= t && s[j][0] >= t) { const q = lerp(s[j - 1][1], s[j][1], (t - s[j - 1][0]) / (s[j][0] - s[j - 1][0] || 1)); v = Number.isNaN(v) ? q : keep(v, q); } T[i] = v; }
  return (t) => { const u = (t - lo) / step, i = clamp(Math.floor(u), 0, n - 2); if (u < 0 || u > n - 1) return NaN; return Number.isNaN(T[i]) ? T[i + 1] : Number.isNaN(T[i + 1]) ? T[i] : lerp(T[i], T[i + 1], u - i); };
}
/** Moves the front along the figure: to (x, y), keeping its own distance from the body. */
const slide = (p, k, x, y) => { const F = field(k); return [x, y, p[2] + F(x, y) - F(p[0], p[1])]; };
/** Brings the bottom of a scooped neck up to the line `to`(x): the cloth below it is drawn up with it. */
function raised(to, { reach = 15, half = 9 } = {}) {
  return (p, k) => {
    if (p[2] < 0 || abs(p[0]) >= half || p[1] > 146) return p;
    if (!k.szLow) { const e = neckEdge(k).filter((q) => q[2] > 0); k.szLow = table(e, -half, half, 0.1, min); }
    const e = k.szLow(p[0]), up = to(p[0]) - e; if (!(up > 0)) return p;
    return slide(p, k, p[0], p[1] + up * (1 - ease((e - p[1]) / reach)));
  };
}
/** Brings the two sides of a neck together, to `to`(y) from the middle: the cloth beside it is drawn in with it. */
function closed(to, { low = 100 } = {}) {
  return (p, k) => {
    if (p[2] < 0 || p[1] < low || p[1] > 146.6) return p; const s = p[0] < 0 ? -1 : 1, X = abs(p[0]);
    if (!k.szSide) { const e = neckEdge(k).filter((q) => q[2] > -2); k.szSide = [1, -1].map((d) => table(e.filter((q) => q[0] * d > 0).map((q) => [q[1], q[0] * d]), low, 146.6, 0.1, max)); }
    const e = k.szSide[s > 0 ? 0 : 1](p[1]); if (Number.isNaN(e)) return p;
    const wide = max(4, 13 - e), w = 1 - clamp((X - e) / wide); return slide(p, k, s * max(0, X - (e - to(p[1])) * lerp(w, ease(w), 0.4)), p[1]);
  };
}
/** The body's own widening below the waist (cm at 6 cm below it), by angle from the front. */
const HIP = [[0, 0.5], [45, 0.9], [90, 2.9], [135, 4], [180, 3]];
/** A short skirt below the waist: the last few centimetres of the top let down over the hips. */
function peplum({ len = 5.5, from = 112, out = 1.1 } = {}) {
  return (p, k) => {
    if (p[1] >= from) return p; const low = min(k.bottom, 107), t = clamp((from - p[1]) / (from - low), 0, 1.05), x = p[0], z = p[2] + 0.8, r = hypot(x, z) || 1, a = abs((Math.atan2(x, z) * 180) / PI);
    const down = len * t ** 1.7, q = down / 6, w = over(a, HIP) * q ** 1.15 + out * q ** 1.5; return [x + (x / r) * w, p[1] - down, p[2] + (z / r) * w];
  };
}
/** The line where a standing collar begins (height, and distance from the neck's middle), by angle from the front. */
const BASE = [[0, 139.3], [22.5, 140.2], [45, 143.2], [67.5, 145.1], [90, 145.9], [112.5, 145.6], [135, 144.3], [157.5, 143.1], [180, 142.6]], ROUND = [[0, 10.7], [22.5, 10.9], [45, 10.1], [67.5, 8.9], [90, 8.5], [112.5, 8.4], [135, 8.8], [157.5, 8.1], [180, 7.9]];
/** A stand collar that follows the neck: its upper edge drawn in to `front`, `side`, `back` cm from the neck's middle, `tall` cm higher. */
function standing({ front = 7, side = 6.4, back = 6.1, tall = 1.6, high = 5.2 } = {}) {
  return (p) => {
    const x = p[0], z = p[2] + 0.8, r = hypot(x, z) || 1, a = abs((Math.atan2(x, z) * 180) / PI), b = over(a, BASE), t = clamp((p[1] - b) / high, 0, 1.15); if (!t || r > over(a, ROUND) + 1.6) return p;
    const want = over(a, [[0, front], [90, side], [180, back]]), w = lerp(r, min(r, want + (r - over(a, ROUND)) * 0.4), ease(min(1, t * 1.05)) * 0.5 + 0.5 * min(1, t)); return [(x / r) * w, p[1] + tall * t, (z / r) * w - 0.8];
  };
}

// ---- cloth parts ------------------------------------------------------------------
const ARM = [[-16, 0.8], [-14, 1.6], [-12, 3.4], [-10, 5], [-8, 5.6], [-6, 6], [-2, 5.8], [4, 5.6], [12, 5.2]];
/**
 * A cap sleeve: cloth from the armhole's edge over the shoulder, `len` cm down the arm at its middle and nothing
 * at its two ends. puff: how high it stands at the seam; folds and amp: pleats; gap: how far it stands off the arm.
 * Gives back its net (rows down the arm, columns from front to back).
 */
function cap(k, name, { len = 8, from = 0.3, gap = 0.7, puff = 1, folds = 0, amp = 0, gather = 0, mat = "cloth", n = 48, rows = 12, tuck = 0.45, hem = 0.7, flat = 0, pow = 0.75, lines = true } = {}) {
  const all = k.edge(name); if (all.length < 8) return null;
  const c = [0, 1, 2].map((o) => all.reduce((s, q) => s + q.p[o], 0) / all.length), s = c[0] < 0 ? -1 : 1, hi = max(...all.map((q) => q.p[1])), lo = min(...all.map((q) => q.p[1])), o = [s * 20, 132, -1], out = [s * 0.866, 0.5, 0], dn = [s * 0.5, -0.866, 0], fwd = [0, 0, 1];
  const run = resample(smooth(all.map((q) => ({ q, a: Math.atan2(q.p[2] - c[2], q.p[1] - c[1]) })).filter(({ q }) => (q.p[1] - lo) / (hi - lo) > from).sort((a, b) => b.a - a.a).map(({ q }) => q), 2), n);
  const arm = (p) => { const d = sub(p, o), t = dot(d, dn), r = sub(d, dn.map((v) => v * t)); return { t, r, R: hypot(...r), up: dot(r, out), f: r[2] }; };
  const wide = (t, si, co) => { const top = over(t, ARM), side = min(top, lerp(5.2, 4.8, 0.5 - 0.5 * co)); return lerp(side, top, max(0, si)); };
  const net = [], ends = run.map((q, i) => {
    const u = i / (n - 1), w = sin(PI * clamp(0.02 + 0.96 * u)) ** pow, T = unit(sub((run[i + 1] || q).p, (run[i - 1] || q).p)); let d0 = unit(cross(T, q.n)); if (d0[0] * s < 0) d0 = d0.map((v) => -v);
    const q0 = arm(q.p), L = len * w, te = max(q0.t + L, -9), th = lerp(-0.7, PI + 0.7, u), si = sin(th), co = cos(th), R = wide(te, si, co) + gap, along = add(q.p, dn, L);
    const onArm = add(add(add(o, dn, te), out, si * R), fwd, co * R), E = mix(along, onArm, ease(w * 1.5 - 0.1));
    return { q, w, d0, E, th, L };
  });
  for (let i = 0; i < rows; i++) {
    const v = i / (rows - 1), v2 = v * v, v3 = v2 * v, h = [2 * v3 - 3 * v2 + 1, v3 - 2 * v2 + v, -2 * v3 + 3 * v2, v3 - v2];
    net.push(ends.map(({ q, w, d0, E, th }, j) => {
      const u = j / (n - 1), m = hypot(...sub(E, q.p)), start = add(add(q.p, d0, -tuck), q.n, -0.12), t0 = add(d0.map((x) => x * m * (1 + 0.5 * flat)), [0, 1, 0], puff * 2.2 * w), t1 = unit(add(dn, d0, flat)).map((x) => x * m * 0.9);
      let p = [0, 1, 2].map((a) => h[0] * start[a] + h[1] * t0[a] + h[2] * E[a] + h[3] * t1[a]); const A = arm(p), si = sin(th), co = cos(th), low = wide(A.t, A.up / (A.R || 1), A.f / (A.R || 1)) + gap * (0.35 + 0.65 * v);
      if (v > 0.12 && A.R < low && A.R > 0.3) p = add(p, A.r, ((low - A.R) / A.R) * ease((v - 0.12) * 4) * w ** 0.5);
      if (amp) { const dir = unit(add(out.map((x) => x * max(0.2, si)), fwd, co)); p = add(p, dir, amp * w * sin(PI * min(1, v * 1.6 + 0.12)) ** 0.7 * (0.6 + 0.4 * sin(5 * u + 1)) * cos(folds * 2 * PI * (u + 0.03 * sin(9 * u)) + s)); }
      return p;
    }));
  }
  const dirs = ends.map(({ th }) => unit(add(out.map((x) => x * sin(th)), fwd, cos(th)))), L0 = 28, foot = net[rows - 1], turn = [0.1, 0.24, 0.3].map((r, i) => foot.map((p, j) => add(add(p, dirs[j], -r), dn, [0.08, 0.02, -hem][i] * ends[j].w)));
  const grid = [...net, ...turn], g = gather && mat === "cloth" ? (i, j) => { const v = i / (rows - 1); return [(j / (n - 1)) * L0 * 1.3, v * len, gather * max(0, 1 - v) ** 0.8]; } : null;
  k.net(grid, mat, { out: grid.map(() => dirs), gather: g, uv: (i, j) => [(j / (n - 1)) * L0, -(min(i, rows) / (rows - 1)) * len] });
  return { net, dirs, side: s, at: (u, v, lift = 0) => { const y = clamp(v) * (rows - 1), x = clamp(u) * (n - 1), i = min(rows - 2, Math.floor(y)), j = min(n - 2, Math.floor(x)), p = mix(mix(net[i][j], net[i][j + 1], x - j), mix(net[i + 1][j], net[i + 1][j + 1], x - j), y - i); let m = unit(cross(sub(net[i][j + 1], net[i][j]), sub(net[i + 1][j], net[i][j]))); if (dot(m, dirs[j]) < 0) m = m.map((q) => -q); return { p: add(p, m, lift), n: m }; } };
}
/** A mandarin collar in the garment's cloth, open in the middle of the front; notch: how far it opens at the top (degrees). */
function collar(k, { notch = 6, tall = 5.4, front = 6.9, side = 6.4, back = 6.1, n = 72, mat = "cloth", trim = null } = {}) {
  const e = k.edge("neck").filter((q) => q.p[1] > 138), polar = e.map((q) => [(Math.atan2(q.p[0], q.p[2] + 0.8) * 180) / PI, q.p[1], hypot(q.p[0], q.p[2] + 0.8)]);
  const at = (a) => { const A = abs(a); let y = over(A, BASE), r = over(A, ROUND); if (A > 60) { const near = polar.filter((q) => abs(abs(q[0]) - A) < 7 && q[0] * a > 0); if (near.length) { const w = ease((A - 60) / 25); y = lerp(y, near.reduce((s, q) => s + q[1], 0) / near.length, w); r = lerp(r, near.reduce((s, q) => s + q[2], 0) / near.length, w); } } return [y, r]; };
  const hs = [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.85, 0.94, 1], ring = (h, inside) => Array.from({ length: n }, (_, j) => {
    const g = 0.4 + notch * h * h * (1 - 0.0 * h), a = lerp(g, 360 - g, j / (n - 1)), A = a > 180 ? a - 360 : a, [y, r] = at(A), top = over(abs(A), [[0, front], [90, side], [180, back]]), round0 = max(0, 1 - (abs(A) - g) / 7), hh = h * (1 - 0.13 * round0 ** 2);
    const R = lerp(r + 0.16, top, ease(hh) * 0.5 + 0.5 * hh) - inside, t = (A * PI) / 180, Y = y - 0.45 + (tall + over(abs(A), [[0, 0], [90, 0.4], [180, 1.4]])) * hh; return [sin(t) * R, Y, cos(t) * R - 0.8];
  });
  const rows = [...hs.map((h) => ring(h, 0)), ...[1, 0.9, 0.6, 0.2].map((h, i) => { const q = ring(h, i ? 0.28 : 0.14); return i ? q : q.map((p) => add(p, [0, 1, 0], 0.08)); })], dirs = rows.map((row, i) => row.map((p) => unit([p[0], 0.001, p[2] + 0.8]).map((v) => (i > hs.length ? -v : v))));
  k.net(rows.slice(0, hs.length + 1), mat, { out: dirs[0], uv: (i, j) => [(j / (n - 1)) * 44, -hs[min(i, hs.length - 1)] * tall] }); k.net(rows.slice(hs.length), mat, { out: dirs[rows.length - 1], uv: (i, j) => [(j / (n - 1)) * 44, i] });
  if (trim) { const nrm = (p) => unit([p[0], 0, p[2] + 0.8]), P = (p) => ({ p, n: nrm(p) }); k.cord([...hs.map((_, i) => P(rows[i][0])), ...rows[hs.length - 1].map(P), ...hs.map((_, i) => P(rows[hs.length - 1 - i][n - 1]))], 0.12, trim, { lift: 0.02 }); }
}
/** The upper edge of a collar that belongs to the cut. */
function collarTop(k) { k.edge("hem"); const l = k.loops.filter((q) => abs(q.c[0]) < 5 && q.c[1] > 142).sort((a, b) => b.c[1] - a.c[1])[0]; if (!l) return []; return smooth(resample(l.pts, 90, true), 2, true).map((q) => ({ p: q.p, n: unit([q.p[0] * 0.6, 1.2, (q.p[2] + 0.8) * 0.6]) })); }

// ---- braid ------------------------------------------------------------------------
/** Half a frog: a double braid from the middle to a trefoil of loops. */
function frog(k, S, x, y, s, { reach = 8, loop = 2.5, r = 0.24, mat = GOLD, bar = true, knot = 0.8 } = {}) {
  const cordOn = (pts, rr, turns) => { const q = smooth(resample(S.line(pts, 0.25), max(8, round(pts.length * 1.6))), 1); return bar ? k.rope(q, rr, mat, { turns, lift: rr * 0.8 }) : (k.cord(q, rr, mat), k.cord(q, rr * 0.45, mat, { lift: rr * 1.9 })); };
  const X = x + s * reach, petal = (a, L, w) => Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * 2 * PI, u = (1 - cos(t)) / 2, v = sin(t) * (0.35 + 0.65 * u) * w; return [X + s * (cos(a) * u * L - sin(a) * v), y + (sin(a) * u * L + cos(a) * v)]; });
  if (bar) { const e = r * 1.05, m = Array.from({ length: 11 }, (_, i) => i / 10); for (const d of [1, -1]) cordOn(m.map((t) => [x + s * lerp(0.6, reach, t), y + d * e * (1 + 0.5 * sin(t * PI))]), r, 0.8); }
  for (const [a, L, w] of [[1.25, loop * 0.8, loop * 0.24], [-1.25, loop * 0.8, loop * 0.24], [0, loop, loop * 0.27]]) cordOn(petal(a, L, w), r * (bar ? 0.86 : 1), 0.9);
  if (knot) { if (bar) medal(k, S(X, y), knot); else k.button(S(x, y), knot, mat, { dome: 0.9, rim: false }); }
}
/** A round gilt button with a rim and a raised heart. */
function medal(k, q, r, mat = GOLD) { k.button(q, r, mat, { dome: 0.42, lift: 0.3 }); k.button({ p: add(q.p, q.n, 0.3 + r * 0.16), n: q.n }, r * 0.5, mat, { dome: 0.6, rim: false }); }

// ---- laid-on cloth -----------------------------------------------------------------
/** Cloth folds that run out from a knot at (x, y) over the front. */
function creased(x0, y0, { amp = 0.34, n = 11, far = 17 } = {}) {
  return (p, k) => { if (p[2] < 1) return p; const F = field(k), x = p[0] - x0, y = p[1] - y0, r = hypot(x, y), a = Math.atan2(y, -x), w = ease(r / 2.6) * (1 - ease((r - 3) / far)) * ease((p[0] < x0 ? 1 : 0) * (x0 - p[0]) / 2) * ease((0.95 - abs(a - 0.16)) / 0.35); void F; return w > 0 ? [p[0], p[1], p[2] + amp * w * (0.55 + 0.45 * cos(n * a + 0.8 * sin(3 * a)))] : p; };
}
/** A path through a few points, evenly: at(t) for t from 0 to 1. */
function through(pts) { const f = resampled(curve(pts), 0.4); return (t) => { const u = clamp(t) * (f.length - 1), i = min(f.length - 2, Math.floor(u)); return [lerp(f[i][0], f[i + 1][0], u - i), lerp(f[i][1], f[i + 1][1], u - i)]; }; }
function curve(P, m = 8) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; for (let j = 0; j < m; j++) { const t = j / m, q = (e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3); o.push([q(0), q(1)]); } } o.push(P[P.length - 1]); return o; }
/** The folded lapel of the crane top, from the shoulder (its upper edge A, its lower edge B) into the knot. */
function lapel(k, S, A, B, mat = "cloth") {
  const a = through(A), b = through(B), nu = 60, nv = 20, grid = [], outs = [];
  for (let i = 0; i <= nv + 4; i++) { const v = clamp((i - 2) / nv), under = i < 2 ? (2 - i) : i > nv + 2 ? i - nv - 2 : 0; grid.push([]); outs.push([]); for (let j = 0; j <= nu; j++) {
    const u = j / nu, p = a(u), q = b(u), late = ease((u - 0.45) / 0.5), roll = 1 - (1 - min(1, 7 * (1 - v))) ** 2, inn = 1 - (1 - min(1, 9 * v)) ** 2;
    const x = lerp(p[0], q[0], v), y = lerp(p[1], q[1], v), c = S(x, y), pleat = late * 0.3 * cos(v * PI * 5 + 0.4) * roll, lift = (0.12 + 0.3 * inn * roll + 0.34 * exp((v - 0.84) / 0.12) * inn + pleat) * (0.8 + 0.5 * late);
    const w = under ? [0, 0.5, 0.95][under] : 0, d = unit([(i < 2 ? 1 : -1) * (q[0] - p[0]), (i < 2 ? 1 : -1) * (q[1] - p[1]), 0]); let o = add(c.p, c.n, max(under ? 0.03 : 0.1, under === 2 ? 0.02 : lift * (under ? 0.35 : 1))); if (under) o = add(o, d, w * 0.35);
    grid[i].push(o); outs[i].push(c.n);
  } }
  k.net(grid, mat, { out: outs, uv: (i, j) => [(j / nu) * 40, -(i / nv) * 8] });
}
const exp = (t) => Math.exp(-(t * t));
/** A knot with two pointed ends hanging from it. */
function knotted(k, S, x, y, { mat = "cloth", len = 14, lean = 0.2, wide = 3, size = 1.5, two = false } = {}) {
  const hem = k.bottom + 0.6, on = (X, Y, l) => { const q = S(X, max(Y, hem)), n = q.n; return add([q.p[0], Y, q.p[2]], [n[0], 0, n[2]], l + 0.12 * max(0, hem - Y)); };
  const ends = two ? [[-lean, 1, 0], [lean, 1, 1]] : [[-0.08, 0.86, 0], [lean + 0.1, 1, 1]];
  for (const [d, l, m] of ends) {
    const L = len * l, rows = 26, cols = 14, grid = []; for (let i = 0; i <= rows; i++) { const v = i / rows, w = wide * (v < 0.58 ? 0.3 + 0.7 * sin((v / 0.58) * PI / 2) ** 1.1 : cos(((v - 0.58) / 0.42) * PI / 2) ** 0.85), mid = x + d * len * v ** 0.9 + (m ? 1 : -1) * 0.5; grid.push(Array.from({ length: cols + 1 }, (_, j) => { const t = j / cols * 2 - 1, slant = t * (m ? -1 : 1) * 0.9 * ease((v - 0.4) / 0.5), fold = (1 - v) ** 0.6 * 0.42 * cos(t * PI * 2.2 + 0.5 + m) + 0.2 * (1 - t * t) + 0.16 * cos(t * 3 + v * 4); return on(mid + (t * w) / 2 * (1 + 0.1 * sin(v * 5 + m)), y - 0.5 - L * v + slant * (1 - ease((v - 0.9) * 10)), 0.42 + m * 0.3 + fold * ease(v * 4 + 0.3) + 0.35 * sin(v * PI)); })); }
    k.net(grid, mat, { out: [0, 0.1, 1], uv: (i, j) => [(j / cols) * wide, -(i / rows) * L] });
  }
  // the knot: cloth wound round, with creases
  const c = S(x, y), n = c.n, U = unit(add([0.25 * (two ? 0 : 1), 1, 0], n, -dot([0.25 * (two ? 0 : 1), 1, 0], n))), X = cross(U, n), rows = 16, cols = 20, ball = []; for (let i = 0; i <= rows; i++) { const v = (i / rows) * 2 - 1, r = (1 - 0.22 * v * v) * size * 0.62; ball.push(Array.from({ length: cols }, (_, j) => { const a = (j / cols) * 2 * PI, e = 1 + 0.07 * cos(6 * v * PI * 0.5 + 2.4 * sin(a) + a); return add(add(add(c.p, n, 0.55 + sin(a) * r * 0.8 * e), X, cos(a) * r * e * 1.02), U, v * size * 0.72 * (1 - 0.16 * cos(a) ** 2)); })); }
  const cap0 = (row, d) => row.map((p) => add(mix(p, add(add(c.p, n, 0.5), U, d * size * 0.7), 0.55), U, d * 0.1)); k.net([cap0(ball[0], -1), ...ball, cap0(ball[rows], 1)], mat, { wrap: true, out: [cap0(ball[0], -1), ...ball, cap0(ball[rows], 1)].map((r) => r.map((p) => sub(p, add(c.p, n, 0.5)))), uv: (i, j) => [j * 0.3, i * 0.3] });
}
/** Finds the nearest place on the cloth: for trims that travel over a shoulder. */
function hug(k) {
  const { I } = k.surface, cell = 1.5, grid = new Map(), key = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791, C = (v) => Math.floor(v / cell);
  for (let i = 0; i < I.length; i += 3) { const t = [0, 1, 2].map((e) => k.surface.at(I[i + e])), c = [0, 1, 2].map((e) => (t[0][e] + t[1][e] + t[2][e]) / 3), h = key(...c.map(C)); if (!grid.has(h)) grid.set(h, []); grid.get(h).push(i); }
  return (p, n0) => {
    let best = null, near = Infinity; const [a, b, c] = p.map(C);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const i of grid.get(key(a + x, b + y, c + z)) || []) {
      const [A, B, D] = [0, 1, 2].map((e) => k.surface.at(I[i + e])), q = onTriangle(p, A, B, D), g = add(add(A.map((v) => v * (1 - q[0] - q[1])), B, q[0]), D, q[1]), d = hypot(...sub(g, p)); if (d >= near) continue;
      const m = unit(add(add(k.surface.normal(I[i]).map((v) => v * (1 - q[0] - q[1])), k.surface.normal(I[i + 1]), q[0]), k.surface.normal(I[i + 2]), q[1])); if (dot(m, n0) < 0.2) continue; near = d; best = { p: g, n: m };
    }
    return best;
  };
}
/** The nearest point of a triangle, as shares of its second and third corner. */
function onTriangle(p, a, b, c) {
  const e = sub(b, a), f = sub(c, a), v = sub(a, p), A = dot(e, e), B = dot(e, f), D = dot(f, f), E = dot(e, v), F = dot(f, v), det = A * D - B * B || 1e-9; let s = (B * F - D * E) / det, t = (B * E - A * F) / det;
  if (s >= 0 && t >= 0 && s + t <= 1) return [s, t]; const to = (o, d) => clamp(-dot(sub(o, p), d) / (dot(d, d) || 1e-9)), s1 = to(a, e), t2 = to(a, f), w = to(b, sub(c, b)), P = [[s1, 0], [0, t2], [1 - w, w]], far = ([x, y]) => hypot(...sub(add(add(a, e, x), f, y), p)); return P.reduce((m, q) => (far(q) < far(m) ? q : m));
}
/** Travels over the cloth away from a neck edge: rows of places, `width`(u, start) cm wide. */
function spread(k, H, path, width, rows, { closed = false, lift = () => 0.2, droop = 0.05 } = {}) {
  const n = path.length, W = path.map((q, i) => width(i / (n - 1), q)), lines = path.map((q, i) => {
    const a = path[i - 1] || (closed ? path[n - 1] : q), b = path[i + 1] || (closed ? path[0] : q), T = unit(sub(b.p, a.p)); let at = H(q.p, q.n) || q, s = unit(cross(at.n, T)); if (dot(s, [q.p[0], q.p[2] > 0 ? -4 : -7, q.p[2] * 0.2]) < 0) s = s.map((v) => -v);
    const out = [at], m = max(1, rows * 2), step = W[i] / m; let p = at.p, o = at.n; for (let j = 0; j < m; j++) { const g = add(p, s, step), h = H(add(g, o, 0), o); if (h && hypot(...sub(h.p, g)) < max(0.12, step * 0.8)) { p = h.p; o = h.n; s = unit(add(s, o, -dot(s, o))); } else { p = g; s = unit(add(s, [0, -1, 0], droop * step)); o = unit(add(o, s, -dot(o, s))); } out.push({ p, n: o }); }
    return out;
  });
  return Array.from({ length: rows + 1 }, (_, r) => lines.map((l) => { const q = l[r * 2]; return { p: add(q.p, q.n, lift(r / rows)), n: q.n, flat: q.p }; }));
}
/** A narrow lace edging on rows from spread(). */
function laceOn(k, rows, wide, mat) { const L = rows[0].reduce((s, q, i) => s + (i ? hypot(...sub(q.p, rows[0][i - 1].p)) : 0), 0), shut = rows.map((r) => [...r, r[0]]), n = shut[0].length; k.net(shut.map((r) => r.map((q) => q.p)), mat, { out: shut[0].map((q) => q.n), uv: (i, j) => [(j / (n - 1)) * max(1, round(L / 12)), 1 - i / (rows.length - 1)] }); }
/** One half of a sailor collar with two stripes; gives back the place where it ends in front. */
function sailor(k, H, s, white, navy) {
  const path = resample(k.vee(s, { past: 0.4 }), 64); if (path.length < 8) return null; const R = 16;
  let w = path.map((q, i) => { const u = i / 63, x = abs(q.p[0]), behind = q.p[2] < -1, box = behind ? min(13.5, max(5.6, 13.6 * (1 - ease((x - 5) / 4)))) : 6; return min(box, 7.6 * clamp((1 - u) / 0.42) ** 0.8 + 0.02); }); for (let i = 0; i < 6; i++) w = w.map((v, j) => (2 * v + w[max(0, j - 1)] + w[min(63, j + 1)]) / 4);
  const rows = spread(k, H, path, (u) => w[round(u * 63)], R, { lift: (v) => 0.3 + 0.28 * (1 - v) ** 2, droop: 0.06 }), P = rows.map((r) => r.map((q) => q.p)), N = rows.map((r) => r.map((q) => q.n));
  // turned in at the neck and at the outer edge, so the collar has a thickness
  const inn = rows[0].map((q) => add(q.flat, q.n, -0.15)), rim = rows[R].map((q) => add(q.flat, q.n, 0.1)); k.net([inn, ...P, rim], white, { out: [N[0], ...N, N[R]], uv: (i, j) => [j * 0.6, i * 0.5] });
  const at = (j, d) => { const u = clamp(1 - d / max(0.01, w[j])) * R, i = min(R - 1, Math.floor(u)); return { p: add(mix(P[i][j], P[i + 1][j], u - i), N[i][j], 0.045), n: N[i][j] }; };
  for (const [a, b] of [[0.75, 1.3], [1.85, 2.4]]) { const g = [a, (a + b) / 2, b].map((d) => path.map((_, j) => at(j, d))); k.net(g.map((r) => r.map((q) => q.p)), navy, { out: g.map((r) => r.map((q) => q.n)), uv: (i, j) => [j * 0.6, i * 0.3] }); }
  return path[63];
}
/** Stitches along places on the cloth. */
function sew(k, path, mat, { long = 0.34, gap = 0.2, r = 0.045, lift = 0.05 } = {}) { let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...sub(path[i].p, path[i - 1].p)); const n = Math.floor(L / (long + gap)), f = resample(path, max(5, n * 4 + 1)); for (let i = 0; i + 2 < f.length; i += 4) k.cord(f.slice(i, i + 3), r, mat, { lift, sides: 4 }); }
/** A flat ribbon along places on the cloth. */
function ribbon(k, path, w, mat, lift = 0.3) { const g = []; for (let i = 0; i < 4; i++) g.push(path.map((q, j) => { const T = unit(sub((path[j + 1] || q).p, (path[j - 1] || q).p)), s = cross(q.n, T), v = i / 3 - 0.5, arc = sin((j / (path.length - 1)) * PI); return add(add(q.p, s, v * w), q.n, 0.12 + (lift - 0.12) * arc + 0.05 * (1 - 4 * v * v)); })); k.net(g, mat, { out: path.map((q) => q.n), uv: (i, j) => [j * 0.4, i * 0.24] }); }

// ---- sport and work details ------------------------------------------------------------
/** Parallel stripes along a line: [offset, width, colour] each. */
function stripes(g, pts, list) { const c = resampled(curve(pts), 0.4), n = c.map((p, i) => { const a = c[i - 1] || p, b = c[i + 1] || p, l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); g.save(); g.lineCap = "butt"; for (const [d, w, col] of list) draw.path(g, c.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]), col, w + 0.03); const [lo, hi] = [min(...list.map(([d, w]) => d - w / 2)), max(...list.map(([d, w]) => d + w / 2))]; for (const [d, col] of [[lo, "rgba(0,0,0,.35)"], [hi, "rgba(0,0,0,.35)"]]) draw.path(g, c.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]), col, 0.07); for (const [d, w] of list) for (const e of [-w / 2 + 0.16, w / 2 - 0.16]) draw.dashes(g, c.map((p, i) => [p[0] + n[i][0] * (d + e), p[1] + n[i][1] * (d + e)]), "rgba(90,90,90,.35)", 0.06, 0.28, 0.16); g.restore(); }
/** The same stripe carried on over a cap sleeve. */
function capStripe(k, c, u0, du, color) { const g = [0, 0.5, 1].map((t) => Array.from({ length: 15 }, (_, i) => c.at(u0(i / 14) - du * t * 0.98, i / 14, 0.045))); k.net(g.map((r) => r.map((q) => q.p)), { color, rough: 0.62, sheen: 0.2 }, { out: g.map((r) => r.map((q) => q.n)), uv: (i, j) => [i * 0.6, j * 0.5] }); }
const twin = (g, pts) => { for (const d of [0, 0.5]) draw.dashes(g, pts.map(([x, y]) => [x, y - d]), "rgba(70,40,0,.5)", 0.09, 0.32, 0.17); draw.path(g, pts.map(([x, y]) => [x, y + 0.2]), "rgba(60,35,0,.28)", 0.09); };
/** A placket off the middle, from the collar's edge to the hem, in the garment's cloth. */
function placket(k, S) {
  const top = 150.4, foot = k.bottom + 0.15, L = through([[-3.6, top], [-3.9, 143], [-5.4, 137], [-6.2, 126], [-6.4, 114], [-6.4, foot]]), R = through([[2.2, top], [1.8, 143], [0.8, 137], [-0.4, 126], [-1, 114], [-1.1, foot]]);
  slab(k, (u, v) => { const a = L(v), b = R(v), y = lerp(top, foot, v); return S(lerp(a[0], b[0], u), y); }, 10, 64, 0.3, [5.6, top - foot], [[0.12, 0.985, 0.03, 0.03], [0.12, 0.985, 0.97, 0.97]]);
}
/** A patch pocket with a flap. */
function pocket(k, S, x0, x1, y1, y0) {
  const w = x1 - x0, at = (a, b) => (u, v) => { const r = 0.5 * exp(min(u, 1 - u) * w / 0.7) * (v > 0.5 ? 1 : 0); return S(lerp(x0 - 0 + a, x1 + 0 - a, u), lerp(b[0], b[1], v) + r * ease((v - 0.8) * 5)); };
  slab(k, at(0.15, [y1 - 1.4, y0]), 12, 14, 0.24, [w, y1 - y0], [[0.05, 0.93, 0.05, 0.05], [0.05, 0.93, 0.95, 0.95], [0.93, 0.93, 0.05, 0.95]]); slab(k, at(0, [y1, y1 - 3]), 12, 6, 0.5, [w, 3], [[0.06, 0.82, 0.045, 0.045], [0.06, 0.82, 0.955, 0.955], [0.82, 0.82, 0.045, 0.955], [0.14, 0.14, 0.045, 0.955]]);
}
/** A flat piece of cloth with a turned edge and stitching: at(u, v) gives its places; seams = [v0, v1, u0, u1]. */
function slab(k, at, nu, nv, lift, [w, h], seams = [], mat = "cloth") {
  const grid = [], outs = []; for (let i = -1; i <= nv + 1; i++) { grid.push([]); outs.push([]); for (let j = -1; j <= nu + 1; j++) { const rim = i < 0 || j < 0 || i > nv || j > nu, q = at(clamp(j / nu), clamp(i / nv)); grid[i + 1].push(add(q.p, q.n, rim ? 0.0 : lift)); outs[i + 1].push(q.n); } }
  k.net(grid, mat, { out: outs, uv: (i, j) => [(j / nu) * w + 3, -(i / nv) * h] });
  for (const [a, b, c, d] of seams) sew(k, Array.from({ length: 50 }, (_, i) => { const q = at(lerp(c, d, i / 49), lerp(a, b, i / 49)); return { p: add(q.p, q.n, lift), n: q.n }; }), SHADE, { lift: 0.03 });
}
/** Denim patches: washed and dark, with worn edges, the threads of the twill and double stitching. */
function patchwork(g) {
  const r = dice(17), P = [[-8.6, 128.2, 2.6, 139, 0.5], [2.6, 124.4, 8.9, 139, -0.62], [-8.6, 124.4, -5.4, 128.2, 0.3], [-5.4, 117.6, -1.6, 124.4, -0.7], [-8.6, 117.6, -5.4, 124.4, 0.34], [-5.4, 124.4, 2.6, 128.2, 0.18], [-1.6, 113.6, 8.9, 124.4, -0.12], [-8.6, 96, -1.6, 117.6, 0.42], [-1.6, 96, 8.9, 113.6, -0.55], [8.9, 122, 18, 139, 0.12], [8.9, 96, 18, 122, -0.2], [-18, 124, -8.6, 139, -0.16], [-18, 96, -8.6, 124, 0.26], [-18, 139, 0, 148, -0.45], [0, 139, 18, 148, 0.25]];
  for (const [x0, y0, x1, y1, d] of P) {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = d > 0 ? `rgba(12,18,36,${d})` : `rgba(206,216,222,${-d})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // a worn middle, streaks down the warp
    const cx = lerp(x0, x1, 0.35 + 0.3 * r()), cy = lerp(y0, y1, 0.35 + 0.3 * r()), f = g.createRadialGradient(cx, cy, 0.5, cx, cy, 6); f.addColorStop(0, `rgba(220,228,232,${d > 0 ? 0.13 : 0.24})`); f.addColorStop(1, "rgba(220,228,232,0)"); g.fillStyle = f; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < (x1 - x0) * 7; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), l = 0.6 + 2.6 * r(); g.strokeStyle = r() < 0.55 ? `rgba(228,234,238,${0.05 + 0.1 * r()})` : `rgba(8,12,28,${0.05 + 0.1 * r()})`; g.lineWidth = 0.05 + 0.05 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.06, y - l); g.stroke(); }
    // the ridges beside a sewn edge wash out first
    for (const [a, b, c, e] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]]) { const L = hypot(c - a, e - b); for (let i = 0; i < L * 2.2; i++) { const t = r(), x = lerp(a, c, t), y = lerp(b, e, t); g.fillStyle = `rgba(224,230,232,${0.08 + 0.2 * r()})`; g.beginPath(); g.ellipse(x, y, a === c ? 0.34 : 0.16 + 0.2 * r(), a === c ? 0.16 + 0.2 * r() : 0.34, 0, 0, 7); g.fill(); } }
    g.restore();
  }
  for (const [x0, y0, x1, y1] of P) for (const [a, b, c, e] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x0, y0, x0, y1]]) { if (abs(a) > 17 && abs(c) > 17 && a === c) continue; const h = b === e, S = (d) => (h ? [[a, b + d], [c, e + d]] : [[a + d, b], [c + d, e]]); draw.path(g, S(0), "rgba(6,8,18,.55)", 0.1); for (const d of [0.26, 0.62]) { draw.dashes(g, S(d).map(([x, y]) => [x + 0.03, y - 0.05]), "rgba(0,0,0,.4)", 0.11, 0.3, 0.14); draw.dashes(g, S(d), "#cf8d3c", 0.1, 0.3, 0.14); } }
}

// ---- the garden --------------------------------------------------------------------------
const PETAL = ["#f8f2e4", "#cbbf9f", "#ffffff"], MOSS = ["#6d7434", "#3f4419", "#a3a860"];
function daisy(g, x, y, r, turn = 0) { for (let i = 0; i < 8; i++) draw.sewn(g, draw.petal(x, y, r * (i % 2 ? 1 : 0.94), turn + (i / 8) * 2 * PI, 0.62, { ruffle: 0.01, point: 0.05, seed: i }), PETAL, { from: [x, y], core: 0.22, gap: 0.06, rim: 0.4, seed: i }); draw.sewn(g, Array.from({ length: 14 }, (_, i) => [x + cos(i * 0.45) * r * 0.27, y + sin(i * 0.45) * r * 0.27]), ["#b8743a", "#6f3d17", "#e0a45c"], { gap: 0.05, angle: 0.6 }); }
/** One side of the bodice: a vine from the hem to the strap, with leaves and daisies. */
function daisies(g, s) {
  const M = (pts) => pts.map(([x, y]) => [s * x, y]), vine = [[5.2, 101], [5.8, 105], [4.9, 109.5], [5.7, 114], [5.2, 118.5], [6.8, 123], [8.2, 127], [10.6, 131], [11.4, 136], [10.9, 140], [11.6, 144]];
  draw.stem(g, M(curve(vine)), MOSS[0], 0.2); const twig = (a, b, c) => draw.stem(g, M([a, b, c]), MOSS[0], 0.14); twig([5.8, 105], [7.4, 106], [8.4, 108]); twig([5.6, 114], [7.4, 114.6], [8.2, 117]); twig([8, 126.4], [6.6, 128], [5, 128.4]); twig([10.6, 131], [12.4, 131], [13.2, 133]);
  const f = resampled(curve(vine), 0.95); f.forEach(([x, y], i) => { const q = f[i + 1] || f[i - 1], a = Math.atan2((q[1] - y) * (f[i + 1] ? 1 : -1), (q[0] - x) * (f[i + 1] ? 1 : -1)), d = i % 2 ? 0.85 : -0.85, b = a + d, c = i % 3 ? MOSS : [MOSS[2], MOSS[0], "#c9cc8a"]; draw.sewnLeaf(g, s * x, y, 1.25 + 0.3 * sin(i * 2.3), s > 0 ? b : PI - b, c, { wide: 0.27, gap: 0.06 }); });
  for (const [x, y, r, t] of [[6.4, 103.4, 1.5, 0.2], [4.4, 107.6, 1.1, 0.5], [8.3, 108.6, 0.95, 0.1], [6.4, 111.8, 1.3, 0.3], [4.6, 116.2, 1.25, 0.6], [8.3, 117.4, 0.9, 0.2], [6.5, 120.8, 1.45, 0.1], [5.2, 127.8, 1.35, 0.4], [8.6, 125, 1.25, 0.7], [10.3, 129.4, 1.4, 0.2], [12.6, 133.4, 0.95, 0.5], [10.6, 137.2, 1.3, 0.1], [11.8, 141.8, 1.1, 0.4]]) daisy(g, s * x, y, r, t);
}
/** Raised daisies and leaves on a cap sleeve. */
function sprig(k, c) {
  if (!c) return; const W = { color: "#f8f2e4", rough: 0.65, sheen: 0.3 }, H = { color: "#b8743a", rough: 0.6 }, G = { color: "#6d7434", rough: 0.75 }, L = { color: "#8f954a", rough: 0.75 }, line = Array.from({ length: 40 }, (_, i) => { const t = i / 39; return c.at(0.12 + 0.76 * t, 0.5 + 0.16 * sin(t * 11), 0.02); });
  k.cord(line, 0.09, G, { sides: 5 }); line.forEach((q, i) => { if (i % 3 || !i) return; const T = unit(sub(line[min(39, i + 1)].p, line[i - 1].p)), side = cross(q.n, T), d = i % 2 ? 1 : -1, dir = unit(add(T, side, d * 0.9)), w = cross(q.n, dir), len = 1.25; k.net(Array.from({ length: 6 }, (_, a) => Array.from({ length: 3 }, (_, b) => add(add(add(q.p, dir, (a / 5) * len), w, (b - 1) * 0.3 * sin(PI * min(1, a / 5 + 0.04)) * 0.9), q.n, 0.06 + 0.12 * sin((a / 5) * PI) - (b === 1 ? 0.04 : 0)))), i % 4 ? G : L, { out: q.n }); });
  for (const [u, v, r] of [[0.16, 0.5, 0.75], [0.3, 0.62, 1], [0.42, 0.34, 1.15], [0.54, 0.66, 1.05], [0.66, 0.36, 1.1], [0.8, 0.56, 0.9]]) k.bloom(c.at(u, v), r, 8, W, { heart: H, cup: 0.16, wide: 0.24, turn: u * 9, lift: 0.1 });
}
/** The ribbon's bow at the foot of the lacing, with long flat ends. */
function bowknot(k, S, x, y, mat) {
  const q = S(x, y), n = q.n, P = (a, b, c) => add([q.p[0] + a, q.p[1] + b, q.p[2]], n, c);
  for (const s of [1, -1]) { const loop = Array.from({ length: 22 }, (_, i) => { const t = (i / 21) * 2 * PI, o = 0.5 - 0.5 * cos(t); return { p: P(s * (3.5 * o + 0.1), 0.95 * sin(t) * (0.4 + 0.6 * o) - 0.75 * o, 0.42 + 0.22 * o + 0.12 * sin(t)), n: unit([0.1 * s, 0.55, 0.8]) }; }); strip(k, loop, 0.72, mat);
    const tail = Array.from({ length: 16 }, (_, i) => { const v = i / 15; return { p: P(s * (0.25 + 1.5 * v + 0.2 * sin(v * 5)), -0.2 - 9 * v, 0.34 + 0.35 * v + 0.1 * sin(v * 7 + s)), n: unit([0.25 * sin(v * 6 + s), 0, 1]) }; }); strip(k, tail, 0.74, mat); }
  k.button({ p: add(q.p, n, 0.3), n }, 0.52, mat, { dome: 0.7, rim: false });
}
function strip(k, path, w, mat) { k.net([-0.5, 0, 0.5].map((v) => path.map((q, i) => { const T = unit(sub((path[i + 1] || q).p, (path[i - 1] || q).p)); return add(add(q.p, unit(cross(q.n, T)), v * w), q.n, v ? 0 : 0.04); })), mat, { out: path.map((q) => q.n), uv: (i, j) => [j * 0.4, i * 0.3] }); }
