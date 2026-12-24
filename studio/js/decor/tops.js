// Decoration for the marketplace tops (see decor-kit.js for the tools and the coordinates).
import { draw, lerp, clamp, ease, resample, smooth, vec, dice } from "../decor-kit.js";

const { add, sub, dot, cross, unit, mix } = vec, { sin, cos, abs, min, max, hypot, round, PI } = Math;
const GOLD = { color: "#c0954a", metal: 0.85, rough: 0.36 };
const LACE = { lace: "#ecdfc5", scallop: 3 };
const CUT = { dark: "rgba(0,0,0,.5)", light: "rgba(255,255,255,.09)", width: 0.12 };
const SOFT = { dark: "rgba(22,34,54,.4)", light: "rgba(255,255,255,.1)", width: 0.13 };
const PALE = { dark: "rgba(70,52,28,.34)", light: "rgba(255,255,255,.24)", width: 0.12 };
const THREAD = ["#bd9348", "#6a4818", "#ead09a"], SHADE = { color: "#000000", rough: 0.9, alpha: 0.42 };

export const tops = {
  // Vow bodice: a sweetheart corset in velvet with a gold vine, small gathered cap sleeves
  vow: {
    cloth: "velvet", grain: { straight: 14 }, shape: [raised(heart), peplum({ len: 4.4 })],
    art: { half: 20, relief: 0.05, metal: 0.5, rough: 0.45, front(g) {
      pile(g); corset(g, [[8.8, 131.5], [8.6, 119], [6.4, 110], [7.6, 100]], [[11.6, 121], [10, 112], [11.4, 100]]);
      const line = (x) => heart(x) - 0.22, edge = Array.from({ length: 73 }, (_, i) => [-16.2 + i * 0.45, line(-16.2 + i * 0.45)]);
      draw.stem(g, edge, THREAD[0], 0.3); for (const [x, y] of resampled(edge, 0.52)) dot2(g, x, y - 0.38, 0.12, THREAD[2], THREAD[1]);
      for (const s of [-1, 1]) {
        const vine = [1.5, 2.8, 4.2, 5.8, 7.8, 9.8, 11.8, 14].map((x, i) => [x, heart(x) - 2.1 - (i ? 0.3 / i : 1.7) + 0.4 * sin(i * 2.6)]), P = curve(vine);
        draw.stem(g, P.map(([x, y]) => [s * x, y]), THREAD[0], 0.15);
        resampled(P, 0.95).forEach(([x, y], i, all) => { const q = all[i + 1] || all[i - 1], a = Math.atan2(q[1] - y, q[0] - x) * 1 + (i % 2 ? 0.95 : -0.95) + (all[i + 1] ? 0 : PI); draw.sewnLeaf(g, s * x, y, 1.15 + 0.2 * sin(i * 1.7), s > 0 ? a : PI - a, THREAD, { wide: 0.27, gap: 0.06 }); });
        for (const [x, r, t] of [[3.4, 0.72, 0.3], [6.2, 1.3, 0.1], [9, 0.75, 0.5], [11.4, 1.05, 0.2], [13.6, 0.65, 0.4]]) gilt(g, s * x, heart(x) - 2.05, r, t);
      }
      for (const [l, a] of [[2.4, -PI / 2], [1.8, -PI / 2 - 0.85], [1.8, -PI / 2 + 0.85]]) draw.sewnLeaf(g, cos(a) * 1.2, 126 + sin(a) * 1.2, l, a, THREAD, { wide: 0.28, gap: 0.06 }); gilt(g, 0, 126, 1.6, PI / 2);
    } },
    build(k) { for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8.5, puff: 2.2, folds: 8, amp: 0.4, gather: 1 }); },
  },
  // Locket bodice: velvet, a mandarin collar over a diamond opening, four black frogs
  locket: {
    cloth: "velvet", grain: { straight: 14 }, shape: [closed(diamond), peplum({ len: 4.4 })],
    art: { half: 20, front(g) { pile(g); corset(g, [[15.6, 132], [11.4, 128.4], [8.6, 119], [6.6, 110], [7.8, 100]], [[12, 120], [10.2, 112], [11.6, 100]], false); draw.seam(g, [[0, 128], [0, 98]], { ...CUT, dark: "rgba(0,0,0,.72)", width: 0.16 }); draw.path(g, [[0, 137], [0, 136.4]], "rgba(0,0,0,.6)", 0.14); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8, puff: 0.5 });
      collar(k);
      const S = skin(k); slab(k, (u, v) => { const y = lerp(128.3, k.bottom + 0.05, v); return S(lerp(-0.12, 1, u), y); }, 3, 44, 0.13, [1.1, 26]); k.cord(S.line([[-0.17, 128.1], [-0.17, k.bottom + 0.2]]), 0.085, { color: "#0c0709", rough: 0.95 }, { lift: 0.08, sides: 6 }); const BLACK = { color: "#17151a", rough: 0.42, sheen: 0.3 };
      for (const y of [138.4, 126.4, 117.8, 109]) for (const s of [1, -1]) frog(k, S, 0, y, s, { reach: 0.5, loop: 3.1, r: 0.17, flat: 0.62, mat: BLACK, bar: false, knot: s > 0 ? 0.55 : 0 });
    },
  },
  // Chapel top: scalloped lace down the plunge, lace flutter sleeves
  aisle: {
    cloth: "satin", grain: { straight: 14 }, shape: [peplum({ len: 4.4 })],
    art: { half: 20, front(g) { corset(g, [[9.4, 129], [8.9, 119], [6.9, 110], [8.1, 98]], [[15.4, 129], [12.4, 122], [10.4, 112], [11.8, 98]], true, PALE); } },
    build(k) {
      const H = hug(k), S = skin(k), foot = 108.6;
      for (const s of [-1, 1]) {
        const edge = neckSide(k, s, 60), end = edge[edge.length - 1].p[1], tail = Array.from({ length: 16 }, (_, i) => S(0.06 * s, lerp(end - 0.5, foot, i / 15))), path = smooth(resample([...edge, ...tail], 90), 2);
        const wide = (u, q) => { const down = clamp((q.p[1] - foot + 0.15) / 13), v = q.p[2] < 0 ? 5 : 6.6; return q.p[2] > 4 ? min(v, 0.05 + 6.6 * down ** 0.75) : v; };
        laceAlong(k, spread(k, H, path, wide, 10, { side: s, inset: 0.12, lift: () => (s > 0 ? 0.2 : 0.14) }), { ...LACE, deep: 7, scallop: 3 });
      }
      for (const a of ["armRight", "armLeft"]) for (const [len, gap] of [[14.5, 1.3], [9, 2.2]]) cap(k, a, { len, gap, from: 0.1, puff: 1.3, folds: 5, amp: 1.15, flute: true, pow: 0.6, n: 90, rows: 14, mat: { ...LACE, deep: len + 1, scallop: 3 } });
    },
  },
  // Overture jacket: eight rows of gold braid with trefoil loops, piping and buttons
  overture: {
    shape: [peplum({ len: 4.4 })], grain: { straight: 14 },
    art: { half: 20, front(g) { corset(g, [[15.4, 131], [11.4, 125], [9.6, 117], [8.4, 110], [9.4, 100]], null, false, { ...CUT, light: "rgba(255,255,255,.045)" }); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 7, puff: 0.6 });
      const S = skin(k);
      for (const s of [1, -1]) k.cord(S.line([[0.34 * s, k.bottom + 0.15], [0.34 * s, 144], [0.55 * s, 146.6], [1.3 * s, 149]]), 0.13, GOLD);
      const top = collarTop(k); if (top.length) k.cord(top, 0.14, GOLD, { closed: true, lift: 0 });
      for (let i = 0; i < 8; i++) {
        const y = 135.8 - i * 4.55, w = [7.4, 8.2, 8.5, 8, 6.8, 5.7, 5.3, 5.8][i];
        for (const s of [1, -1]) frog(k, S, 0, y, s, { reach: w, loop: 3.15 - 0.09 * i, r: 0.3, flat: 0.98, mat: GOLD, bar: true, knot: 0.78 });
        medal(k, S(0, y), 1.15);
      }
    },
  },
  // Paper crane top: a wide folded lapel from each shoulder, the pair meeting in a knot at the centre of the waist; squared shoulders
  fold: {
    cloth: "wool", grain: { straight: 14 }, shape: [raised((x) => 129.2 + abs(x) * 1.66, { half: 7 }), creased(0, 111), mirrored(creased(0, 111)), peplum({ len: 4 })],
    art: { half: 20, front(g) { corset(g, [[15.4, 129], [12, 123], [10.2, 113], [11, 99]], null, false, PALE); for (const s of [1, -1]) { shadow(g, curve(flip(LAPEL.shade, s)), 2.6, 0.3); shadow(g, curve(flip(LAPEL.inner, s)), 1.6, 0.22); } } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 6.5, flat: 0.5, puff: 0.5, gap: 1.15, from: 0.3, pow: 0.7 });
      const S = skin(k); for (const s of [1, -1]) lapel(k, S, flip(LAPEL.A, s), flip(LAPEL.B, s));
      knotted(k, S, 0, 110.8, { mat: "cloth", len: 17.5, lean: 0.11, wide: 4.6, size: 2, two: true });
    },
  },
  // Apex racing top: racing stripes over the shoulders and down the sides, a front zip
  apex: {
    cloth: "drill", grain: { straight: 14 }, finish: { wrinkle: 1.25, rough: 0.7, spec: 0.5, relief: 0.4 }, art: { half: 20, relief: 0.02, rough: 0.6, both: true, front(g, k) {
      for (const s of [1, -1]) { g.save(); offCollar(g, s); stripes(g, [[6, 143.7], [9.6, 141.4], [13, 139.2], [17, 137.2]].map(([x, y]) => [s * x, y]), [[-1.35, 1.35, WHITE], [0, 1.35, COAL], [1.35, 1.35, WHITE]]); g.restore(); stripes(g, [[16.2, 131], [13.4, 126.6], [11, 119], [9.1, 112], [8.8, 104]].map(([x, y]) => [s * x, y]), [[-0.75 * s, 1.5, WHITE], [0.75 * s, 1.5, COAL]], k); draw.seam(g, [[5.4, 139], [6.2, 128], [5.4, 116], [5.6, 104]].map(([x, y]) => [s * x, y]), { ...CUT, top: "rgba(60,0,0,.35)" }); }
      for (const d of [106.5, 106.9]) draw.dashes(g, [[-17, d], [17, d]], "rgba(60,0,0,.4)", 0.09, 0.3, 0.16);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 8, puff: 0.5 }); if (c) for (const back of [false, true]) { const w = 1.35 / c.long, u1 = c.uAt(back ? 138.6 : 139, back), q = back ? -1 : 1; [WHITE, COAL, WHITE].forEach((col, i) => capStripe(k, c, (v) => u1 + q * w * (1.5 - i) - q * 0.06 * v, q * w, col)); } }
      const S = skin(k); k.zip([[0, 148.6], [0, 106]], { metal: "#c9ccd2", tape: "#161516", width: 0.55 }); void S;
    },
  },
  // Remnant bodice: denim patches, light and dark, joined with double orange topstitching
  remnant: {
    cloth: "denim", grain: { straight: 14 }, shape: [peplum({ len: 4.5, dip: 0 })],
    art: { half: 20, both: true, front(g, k) { patchwork(g); for (const d of [0.55, 0.95]) draw.dashes(g, [[-19, k.bottom + d], [19, k.bottom + d]], "#cf8d3c", 0.1, 0.3, 0.14); } },
    build(k) { const e = spread(k, hug(k), mend(k).edge("neck"), () => 1.05, 2, { closed: true, lift: () => 0.03 }); for (const r of [e[1], e[2]]) sew(k, [...r, r[0]], { color: "#c8863a", rough: 0.7 }); const worn = { color: "#dfe6ea", rough: 0.9, alpha: 0.28 }; for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 8, puff: 0.4 }); if (!c) continue; const T = { color: "#c8863a", rough: 0.7 }, tint = (u0, u1, color, alpha) => { const g = Array.from({ length: 13 }, (_, i) => Array.from({ length: 13 }, (_, j) => c.at(lerp(u0, u1, j / 12), 0.01 + 0.98 * (i / 12), 0.1))); k.net(g.map((r) => r.map((q) => q.p)), { color, alpha, rough: 0.85 }, { out: g.map((r) => r.map((q) => q.n)) }); };
      tint(0.03, 0.44, "#a9b2b0", 0.24); tint(0.44, 0.97, "#10151f", 0.2); for (const d of [0.43, 0.45]) sew(k, Array.from({ length: 20 }, (_, i) => c.at(d, 0.05 + 0.92 * (i / 19), 0.1)), T);
      for (const v of [0.86, 0.95]) sew(k, Array.from({ length: 60 }, (_, i) => c.at(0.06 + 0.88 * (i / 59), v, 0.1)), T);
      // streaks down the warp, and pale rubbed marks along the seams
      const r = dice(9), mark = (u, v, du, dv, w, mat) => k.cord([0, 0.5, 1].map((t) => c.at(u + du * t, min(1, v + dv * t), 0.09)), w, mat, { sides: 4, lift: 0 });
      for (let i = 0; i < 46; i++) mark(0.06 + 0.88 * r(), 0.1 + 0.6 * r(), 0.004, 0.08 + 0.2 * r(), 0.03, i % 3 ? worn : { ...worn, color: "#0a1022" });
      for (let i = 0; i < 44; i++) mark(0.06 + 0.88 * r(), 0.79 + 0.03 * r(), 0.008 + 0.012 * r(), 0, 0.07, worn); for (let i = 0; i < 16; i++) mark(0.415 + 0.006 * r(), 0.06 + 0.75 * r(), 0, 0.03 + 0.04 * r(), 0.07, worn); } },
  },
  // Beacon funnel top: an offset placket from the collar to the hem, a flapped patch pocket
  beacon: {
    cloth: "drill", grain: { straight: 14 }, finish: { wrinkle: 1.5, mottle: 0.8 },
    art: { half: 20, back: utility, front(g) {
      shadow(g, curve([[3.1, 152], [2.8, 144], [1.8, 137], [0.4, 126], [-0.7, 114], [-1, 102]]), 1.5, 0.34); shadow(g, curve([[-4.1, 144], [-5.5, 137], [-7, 126], [-7.9, 114], [-8.2, 102]]), 1, 0.25); shadow(g, [[2.7, 124], [2.7, 113.2], [12, 113.2], [12, 124]], 1.1, 0.3); shadow(g, [[2.4, 125.2], [12.2, 125.2]], 1.2, 0.3); utility(g);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) { const c = cap(k, a, { len: 6.2, flat: 0.45, puff: 0.3, gap: 1.2, from: 0.34, pow: 0.65 }); if (c) for (const v of [0.8, 0.9]) sew(k, Array.from({ length: 60 }, (_, i) => c.at(0.05 + 0.9 * (i / 59), v)), SHADE); }
      const S = skin(k); placket(k, S); pocket(k, S, 2.4, 12.1, 129.4, 113.4);
    },
  },
  // Clover bodice: a laced sage corset, lace at the neck, daisies climbing on vines
  clover: {
    cloth: "cotton", grain: { straight: 14 }, shape: [peplum({ len: 4.4 })],
    art: { half: 20, relief: 0.035, rough: 0.75, front(g) {
      g.fillStyle = "rgba(20,26,12,.34)"; g.fillRect(-1.9, 98, 3.8, 33); corset(g, [[2.1, 130], [2.1, 98]], [[3.5, 130], [3.1, 116], [3.4, 98]], true); corset(g, [[12.4, 124], [10.4, 116], [9, 109], [10.4, 98]], null, false);
      for (const s of [1, -1]) daisies(g, s);
    } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) sprig(k, cap(k, a, { len: 8.5, puff: 1.4 }));
      const S = skin(k), RIB = { color: "#f0e4cd", rough: 0.55, sheen: 0.4 }, H = hug(k), n = mend(k).edge("neck");
      const e = spread(k, H, n, () => 1.25, 4, { closed: true, lift: () => 0.14 }); laceOn(k, e, 1.25, { lace: "#f4ead6", scallop: 7, deep: 1.7 });
      for (const s of [1, -1]) { const l = S.line([[2.1 * s, 128.2], [2.1 * s, 104]]); k.band(l, 0.7 * s, { lace: "#f4ead6", scallop: 8, deep: 1.4 }, { lift: 0.12 }); }
      const R = 7, y = (i) => lerp(127.4, 107.4, i / (R - 1)); for (let i = 0; i < R; i++) for (const s of [1, -1]) { k.button(S(2.7 * s, y(i)), 0.3, { color: "#8a7b52", metal: 0.6, rough: 0.4 }, { dome: 0.35 }); if (i < R - 1) ribbon(k, S.line([[2.7 * s, y(i)], [-2.7 * s, y(i + 1)]], 0.4), 0.72, RIB, s > 0 ? 0.42 : 0.26); }
      ribbon(k, S.line([[-2.7, y(0)], [2.7, y(0)]], 0.4), 0.72, RIB, 0.3); bowknot(k, S, 0, 106.2, RIB);
    },
  },
  // Ferry blouse: a white sailor collar with two navy stripes, a knotted navy scarf
  ferry: {
    cloth: "cotton", grain: { straight: 14 }, shape: [peplum({ len: 4, hip: 0.7 })],
    art: { half: 20, both: true, front(g) { corset(g, [[9, 128], [8.6, 118], [7.6, 111], [8.8, 98]], [[15.4, 129], [12.8, 122], [11.4, 112], [12.4, 98]], true, SOFT); } },
    build(k) {
      for (const a of ["armRight", "armLeft"]) cap(k, a, { len: 8.5, puff: 0.7, gather: 0.5 });
      const H = hug(k), S = skin(k), NAVY = { color: "#1d2740", rough: 0.6, sheen: 0.35 }, white = { color: "#f3f0e8", rough: 0.78, sheen: 0.35 }; let tip = null; k.front = (x, y) => seen(k, x, y);
      for (const s of [1, -1]) tip = sailor(k, H, s, white, NAVY) || tip;
      if (tip) { const [x, y] = [0, tip.p[1] - 0.75]; for (const s of [1, -1]) k.lay((u, v) => [s * lerp(0.2, 4.6, u), y + lerp(0, 4.4, u) + lerp(-1, 1, v) * lerp(0.9, 1.5, u)], NAVY, { lift: 0.14, nu: 14, nv: 5, bulge: 0.12 }); knotted(k, S, x, y - 0.6, { mat: NAVY, len: 15.5, lean: 0.27, wide: 4.8, size: 1.75, two: true }); }
    },
  },
};
const WHITE = "#f1f0ec", COAL = "#07090d";
/** A flower in gold thread: six pointed petals round a knot. */
function gilt(g, x, y, r, turn = 0) { for (let i = 0; i < 6; i++) draw.sewn(g, draw.petal(x, y, r, turn + (i / 6) * 2 * PI, 0.8, { ruffle: 0, point: 0.1, seed: i }), THREAD, { from: [x, y], core: 0.45, gap: 0.055, rim: 0.85, seed: i }); for (let i = 0; i < 7; i++) dot2(g, x + (i ? cos(i) * r * 0.16 : 0), y + (i ? sin(i) * r * 0.16 : 0), r * 0.07, THREAD[2], THREAD[1]); }

// ---- lines of the cuts ----------------------------------------------------------
/** The sweetheart line: its height at x. */
function heart(x) { const X = abs(x); return 128.8 + 6.7 * sin((min(1, X / 6) * PI) / 2) ** 0.85 - 0.03 * max(0, X - 6) ** 2; }
/** The opening of the locket: half its width at height y; above it, the line of the neck. */
function diamond(y) { if (y > 137.4) return over(y, [[137.4, 0], [137.6, 1.8], [138.2, 3.4], [139.1, 5], [140.4, 6.4], [142, 7.4], [143.7, 8.1], [145.3, 8.4]]); return y > 132.6 ? 4.1 * clamp((137.3 - y) / 4.7) : 4.1 * clamp((y - 127.2) / 5.4); }
/** The depth of velvet: darker where one looks into the pile, with soft pressed marks. */
function pile(g) {
  const r = dice(5), glow = (x, y, R, a, tall = 1) => { g.save(); g.translate(x, y); g.scale(1, tall); const f = g.createRadialGradient(0, 0, 0, 0, 0, R); f.addColorStop(0, `rgba(0,0,0,${a})`); f.addColorStop(0.5, `rgba(0,0,0,${a * 0.6})`); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.beginPath(); g.arc(0, 0, R, 0, 7); g.fill(); g.restore(); };
  glow(0, 114, 12, 0.5, 1.9); for (let i = 0; i < 46; i++) glow(-11 + 22 * r(), 100 + 32 * r(), 1.5 + 2.4 * r(), 0.07 + 0.1 * r(), 0.6 + 1.2 * r());
}
/** Seams of a corset, both sides and the middle. */
function corset(g, a, b, mid = true, cut = CUT) { for (const s of [1, -1]) for (const l of [a, b]) if (l) draw.seam(g, l.map(([x, y]) => [s * x, y]), cut); if (mid) draw.seam(g, [[0, 117.5], [0, 98]], cut); }
/** A soft shadow that something laid on the cloth throws beside it. */
function shadow(g, pts, wide, a) { for (let i = 0; i < 8; i++) draw.path(g, pts, `rgba(40,28,16,${a / 8})`, (wide * (i + 1)) / 8, { curve: false }); }
function dot2(g, x, y, r, light, dark) { g.beginPath(); g.arc(x, y, r * 1.25, 0, 7); g.fillStyle = dark; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = light; g.fill(); }
/** Points along a drawn line, evenly spaced. */
function resampled(pts, step) { const q = pts.map(([x, y]) => ({ p: [x, y, 0], n: [0, 0, 1] })); let L = 0; for (let i = 1; i < q.length; i++) L += hypot(...sub(q[i].p, q[i - 1].p)); return resample(q, max(2, round(L / step))).map((o) => o.p); }

// ---- the front as a soft, closed surface --------------------------------------------
const X0 = -15.4, Y0 = 97, ST = 0.7, NX = 45, NY = 76;
/** A smooth line through a table of [at, value] rows. */
const over = (y, T) => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], p = T[i - 1] || a, q = T[i + 2] || b, h = b[0] - a[0], t = clamp((y - a[0]) / h), m = p === a ? 0 : ((b[1] - p[1]) / (b[0] - p[0])) * h, n = q === b ? 0 : ((q[1] - a[1]) / (q[0] - a[0])) * h; return a[1] * (2 * t ** 3 - 3 * t * t + 1) + m * (t ** 3 - 2 * t * t + t) + b[1] * (3 * t * t - 2 * t ** 3) + n * (t ** 3 - t * t); };
/** The front of the cloth at (x, y), or null: looked up in a height map (0.25 cm) that is drawn once from the mesh. */
function seen(k, x, y) {
  const W = 153, H = 224, E = 0.25, OX = -19, OY = 96;
  if (!k.szMap) {
    const { P, N, I } = k.surface, z = new Float32Array(W * H).fill(-99), nx = new Float32Array(W * H), ny = new Float32Array(W * H), nz = new Float32Array(W * H); k.szMap = { z, nx, ny, nz };
    for (let t = 0; t < I.length; t += 3) {
      const a = 3 * I[t], b = 3 * I[t + 1], c = 3 * I[t + 2]; if (P[a + 2] + P[b + 2] + P[c + 2] < -6) continue;
      const ax = (P[a] - OX) / E, ay = (P[a + 1] - OY) / E, bx = (P[b] - OX) / E, by = (P[b + 1] - OY) / E, cx = (P[c] - OX) / E, cy = (P[c + 1] - OY) / E, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (abs(D) < 1e-6) continue;
      const x1 = min(W - 1, Math.floor(max(ax, bx, cx))), y1 = min(H - 1, Math.floor(max(ay, by, cy)));
      for (let j = max(0, Math.ceil(min(ay, by, cy))); j <= y1; j++) for (let i = max(0, Math.ceil(min(ax, bx, cx))); i <= x1; i++) {
        const u = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / D, v = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / D; if (u < -0.001 || v < -0.001 || u + v > 1.001) continue;
        const w = 1 - u - v, h = w * P[a + 2] + u * P[b + 2] + v * P[c + 2], o = j * W + i; if (h <= z[o]) continue; const s = w * N[a + 2] + u * N[b + 2] + v * N[c + 2] < 0 ? -1 : 1;
        z[o] = h; nx[o] = s * (w * N[a] + u * N[b] + v * N[c]); ny[o] = s * (w * N[a + 1] + u * N[b + 1] + v * N[c + 1]); nz[o] = s * (w * N[a + 2] + u * N[b + 2] + v * N[c + 2]);
      }
    }
  }
  const { z, nx, ny, nz } = k.szMap, u = (x - OX) / E, v = (y - OY) / E, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > W - 2 || j > H - 2) return null;
  const o = j * W + i, a = z[o], b = z[o + 1], c = z[o + W], d = z[o + W + 1]; if (min(a, b, c, d) < -50 || max(a, b, c, d) - min(a, b, c, d) > 3) return null;
  const f = u - i, g = v - j, q = (A) => (A[o] * (1 - f) + A[o + 1] * f) * (1 - g) + (A[o + W] * (1 - f) + A[o + W + 1] * f) * g; return { p: [x, y, q(z)], n: unit([q(nx), q(ny), q(nz)]) };
}
/** How far the front of the cloth stands forward at (x, y), carried on over a neckline or an opening. */
function field(k) {
  if (k.szField) return k.szField; const Z = new Float32Array(NX * NY).fill(NaN);
  for (let j = 0; j < NY; j++) {
    const y = Y0 + j * ST, at = (i) => j * NX + i; for (let i = 0; i < NX; i++) { const q = seen(k, X0 + i * ST, y); if (q) Z[at(i)] = q.p[2]; }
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
  const F = field(k), at = (x, y, lift = 0) => { let q = seen(k, x, y); if (!q) { const e = 0.3; q = { p: [x, y, F(x, y)], n: unit([(F(x - e, y) - F(x + e, y)) / (2 * e), (F(x, y - e) - F(x, y + e)) / (2 * e), 1]) }; } return lift ? { p: add(q.p, q.n, lift), n: q.n } : q; };
  at.line = (pts, step = 0.5) => { const out = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = i === 1 ? 0 : 1; j <= m; j++) out.push(at(lerp(a[0], b[0], j / m), lerp(a[1], b[1], j / m))); } return out; };
  return at;
}

// ---- movers: the cut of the neck, the hem and the collar ----------------------------------
/** The neck edge as built (points in no order). */
function neckEdge(k) { mend(k); return k.loops.filter((q) => abs(q.c[0]) <= 9 && q.c[1] > 114 && q.lo < 147).flatMap((q) => q.pts.map((o) => o.p)); }
/** The open edges of the mesh as the kit's edge() wants them (points that lie within 0.03 cm are one). */
function edges({ P, N, I }) {
  const n = P.length / 3, w = new Int32Array(n), cell = new Map(), g = (v) => Math.floor(v * 15) + 2048;
  for (let i = 0; i < n; i++) { const x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2]; w[i] = -1; const near = (v) => { const f = v * 15 - Math.floor(v * 15); return f < 0.46 ? [0, -1] : f > 0.54 ? [0, 1] : [0]; }; for (const a of near(x)) for (const b of near(y)) for (const c of near(z)) { if (w[i] >= 0) break; const h = cell.get(((g(x) + a) * 4096 + g(y) + b) * 4096 + g(z) + c); if (h !== undefined && hypot(P[3 * h] - x, P[3 * h + 1] - y, P[3 * h + 2] - z) < 0.03) w[i] = h; } if (w[i] < 0) { w[i] = i; const key = (g(x) * 4096 + g(y)) * 4096 + g(z); if (!cell.has(key)) cell.set(key, i); } }
  const count = new Map(); for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = w[I[t + e]], b = w[I[t + ((e + 1) % 3)]]; if (a === b) continue; const h = a < b ? a * n + b : b * n + a; count.set(h, (count.get(h) || 0) + 1); }
  const next = new Map(), link = (a, b) => (next.get(a) || next.set(a, new Set()).get(a)).add(b); for (const [h, c] of count) if (c === 1) { const a = Math.floor(h / n), b = h % n; link(a, b); link(b, a); }
  const out = [], q = (i) => ({ p: [P[3 * i], P[3 * i + 1], P[3 * i + 2]], n: [N[3 * i], N[3 * i + 1], N[3 * i + 2]] });
  for (const s of next.keys()) while (next.get(s).size) { const loop = [s]; let v = s; for (;;) { const [m] = next.get(v); if (m === undefined) break; next.get(v).delete(m); next.get(m).delete(v); v = m; if (v === s) break; loop.push(v); } if (loop.length > 7) out.push({ pts: loop.map(q) }); }
  return out;
}
/** The kit's edge loops, with the pieces of a loop that came out in two halves put together again (else its second half is a straight chord). */
function mend(k) {
  if (k.szMended) return k; k.szMended = true; k.loops = edges(k.surface); const far = (a, b) => hypot(...sub(a.p, b.p)), open = [], done = [], ends = (l) => [l[0], l[l.length - 1]];
  for (const l of k.loops) (far(...ends(l.pts)) < 1.2 ? done : open).push(l.pts);
  while (open.length) {
    let a = open.pop(), hit = true;
    while (hit) { hit = false; for (let i = 0; i < open.length; i++) { const b = open[i], [a0, a1] = ends(a), [b0, b1] = ends(b), near = [far(a1, b0), far(a1, b1), far(a0, b1), far(a0, b0)], m = near.indexOf(min(...near)); if (near[m] > 1.2) continue; const r = () => b.slice().reverse(); a = m === 0 ? [...a, ...b.slice(1)] : m === 1 ? [...a, ...r().slice(1)] : m === 2 ? [...b, ...a.slice(1)] : [...r(), ...a.slice(1)]; open.splice(i, 1); hit = true; break; } }
    done.push(a);
  }
  // the armholes: all their edge points by angle round the middle (a stray edge can break their loop)
  const all = done.flat(), rest = done.filter((l) => l.filter((q) => abs(q.p[0]) > 11.5 && q.p[1] > 122).length < l.length / 2);
  for (const s of [1, -1]) {
    const A = all.filter((q) => q.p[0] * s > 11.5 && q.p[1] > 122); if (A.length < 20) continue; const mid = [1, 2].map((e) => (min(...A.map((q) => q.p[e])) + max(...A.map((q) => q.p[e]))) / 2), bins = Array.from({ length: 80 }, () => []);
    for (const q of A) bins[Math.floor(((Math.atan2(q.p[2] - mid[1], q.p[1] - mid[0]) / (2 * PI) + 1) % 1) * 80)].push(q);
    const mean = (b, e) => [0, 1, 2].map((o) => b.reduce((t, q) => t + q[e][o], 0) / b.length); rest.push(bins.filter((b) => b.length).map((b) => ({ p: mean(b, "p"), n: unit(mean(b, "n")) })));
  }
  k.loops = rest.map((pts) => { const ys = pts.map((q) => q.p[1]); return { pts, c: [0, 1, 2].map((o) => pts.reduce((s, q) => s + q.p[o], 0) / pts.length), lo: min(...ys), hi: max(...ys), len: pts.reduce((s, q, i) => s + (i ? far(q, pts[i - 1]) : 0), 0) }; }).filter((l) => l.len > 12);
  return k;
}
/** One side of the neck edge, from the middle of the back over the shoulder to the middle of the front (side 1 = the viewer's right). */
function neckSide(k, s, n = 70) {
  const a = (q) => abs(Math.atan2(q.p[0], -(q.p[2] + 0.8))), l = mend(k).edge("neck", { n: 260 }).filter((q) => q.p[0] * s > 0.05).sort((x, y) => a(x) - a(y)), q = l[0]; if (!q) return l;
  return resample([{ p: [0, q.p[1], q.p[2]], n: unit([0, q.n[1], q.n[2]]) }, ...l], n);
}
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
    if (!k.szLow) { const e = neckEdge(k).filter((q) => q[2] > 0); k.szLow = table(e, -half, half, 0.1, min); k.szEnd = [-1, 1].map((d) => { const x = d * (half - 0.15), v = to(x) - k.szLow(x); return v > 0 ? v : 0; }); }
    // (whatever is left to rise at the ends of the raised part dies away over its last centimetres, so the edge runs on without a step)
    const e = k.szLow(p[0]), up = to(p[0]) - e - k.szEnd[p[0] < 0 ? 0 : 1] * ease((abs(p[0]) - half + 3) / 3); if (Number.isNaN(up) || (up < 0 && abs(p[0]) > 2.4)) return p;
    // (on a fuller figure the neck lies nearer the hem: the hem itself is never drawn up)
    return slide(p, k, p[0], p[1] + up * (1 - ease((e - p[1]) / min(reach, max(4, e - k.bottom + 0.2)))));
  };
}
/** Brings the two sides of a neck together, to `to`(y) from the middle: the cloth beside it is drawn in with it. */
function closed(to, { low = 100 } = {}) {
  return (p, k) => {
    if (p[2] < 0 || p[1] < low || p[1] > 146.6) return p; const s = p[0] < 0 ? -1 : 1, X = abs(p[0]);
    if (!k.szSide) { const e = neckEdge(k).filter((q) => q[2] > -2); k.szSide = [1, -1].map((d) => table(e.filter((q) => q[0] * d > 0).map((q) => [q[1], q[0] * d]), low, 146.6, 0.1, max)); }
    const e = k.szSide[s > 0 ? 0 : 1](p[1]); if (Number.isNaN(e)) return p;
    const wide = max(4, 13 - e), w = 1 - clamp((X - e) / wide); return slide(p, k, s * max(-0.25, X - (e - (to(p[1]) || -0.25)) * lerp(w, ease(w), 0.4)), p[1]);
  };
}
/** The body's own widening below the waist (cm at 6 cm below it), by angle from the front. */
const HIP = [[0, 0.8], [45, 1.4], [90, 3], [135, 2.7], [180, 2.3]];
/** A short skirt below the waist: the last few centimetres of the top let down over the hips. */
function peplum({ len = 5.5, from = 112, out = 1.8, dip = 1.5, hip = 1 } = {}) {
  return (p, k) => {
    if (p[1] >= from) return p; const low = min(k.bottom, 107), t = clamp((from - p[1]) / (from - low), 0, 1.05), x = p[0], z = p[2] + 0.8, r = hypot(x, z) || 1, a = abs((Math.atan2(x, z) * 180) / PI);
    const down = (len + dip * (1 - ease(a / 85))) * t ** 1.7, q = down / 6, w = over(a, HIP) * hip * q ** 1.15 + out * q ** 1.5; return [x + (x / r) * w, p[1] - down, p[2] + (z / r) * w];
  };
}
/** The line where a standing collar begins (height, and distance from the neck's middle), by angle from the front. */
const BASE = [[0, 137.4], [24, 138.7], [37, 140.8], [50, 143.3], [64, 144.6], [77, 145.2], [91, 145.4], [105, 145.3], [120, 144.7], [134, 143.8], [149, 143], [165, 142.4], [180, 142.3]], ROUND = [[0, 10.35], [24, 10.75], [37, 10.9], [50, 10.45], [64, 9.95], [77, 9.55], [91, 9.3], [105, 9.35], [120, 9.55], [134, 9.25], [149, 8.7], [165, 8.25], [180, 8.15]];

// ---- cloth parts ------------------------------------------------------------------
const ARM = [[-14, 0.3], [-13, 0.9], [-12, 2.6], [-11, 4.1], [-10, 5], [-9, 5.45], [-8, 5.7], [-6, 6.05], [-2, 5.85], [4, 5.65], [12, 5.2]];
/**
 * A cap sleeve: cloth from the armhole's edge over the shoulder, `len` cm down the arm at its middle and nothing
 * at its two ends. puff: how high it stands at the seam; folds and amp: pleats; gap: how far it stands off the arm.
 * Gives back its net (rows down the arm, columns from front to back).
 */
function cap(k, name, { len = 8, from = 0.3, gap = 0.55, puff = 1, flute = false, folds = 0, amp = 0, gather = 0, mat = "cloth", n = 48, rows = 12, tuck = 0.6, hem = 0.7, flat = 0, pow = 0.75, lines = true } = {}) {
  if (k.sleeved) return null; // (sleeves are worn: they start at the armhole)
  const all = mend(k).edge(name); if (all.length < 8) return null;
  const c = [0, 1, 2].map((o) => all.reduce((s, q) => s + q.p[o], 0) / all.length), s = c[0] < 0 ? -1 : 1, hi = max(...all.map((q) => q.p[1])), lo = min(...all.map((q) => q.p[1])), o = [s * 20, 132, -1], out = [s * 0.866, 0.5, 0], dn = [s * 0.5, -0.866, 0], fwd = [0, 0, 1];
  const run = resample(smooth(all.map((q) => ({ q, a: Math.atan2(q.p[2] - c[2], q.p[1] - c[1]) })).filter(({ q }) => (q.p[1] - lo) / (hi - lo) > from).sort((a, b) => b.a - a.a).map(({ q }) => q), 2), n);
  const arm = (p) => { const d = sub(p, o), t = dot(d, dn), r = sub(d, dn.map((v) => v * t)); return { t, r, R: hypot(...r), up: dot(r, out), f: r[2] }; };
  const wide = (t, si, co) => { const top = over(t, ARM), side = min(top, lerp(5.25, 4.9, 0.5 - 0.5 * co)); return lerp(side, top, ease(max(0, si) * 1.6)); };
  const net = [], ends = run.map((q, i) => {
    const u = i / (n - 1), w = sin(PI * clamp(0.02 + 0.96 * u)) ** pow, T = unit(sub((run[i + 1] || q).p, (run[i - 1] || q).p)); let d0 = unit(cross(T, q.n)); if (d0[0] * s < 0) d0 = d0.map((v) => -v); d0 = unit(add(d0, [0, 1, 0], 0.55 * w));
    const q0 = arm(q.p), L = len * w, te = max(q0.t + L, -9), th = lerp(-0.7, PI + 0.7, u), si = sin(th), co = cos(th), R = wide(te, si, co) + gap, along = add(q.p, dn, L);
    const onArm = add(add(add(o, dn, te), out, si * R), fwd, co * R), E = mix(along, onArm, ease(w * 1.5 - 0.1));
    return { q, w, d0, E, th, L };
  });
  for (let i = 0; i < rows; i++) {
    const v = i / (rows - 1), v2 = v * v, v3 = v2 * v, h = [2 * v3 - 3 * v2 + 1, v3 - 2 * v2 + v, -2 * v3 + 3 * v2, v3 - v2];
    net.push(ends.map(({ q, w, d0, E, th }, j) => {
      const u = j / (n - 1), m = hypot(...sub(E, q.p)), lw = min(1, 1.7 * w), start = add(add(q.p, d0, -tuck * lw), q.n, 0.02 + 0.26 * lw), t0 = add(d0.map((x) => x * m * (1 + 0.5 * flat)), [0, 1, 0], puff * 2.2 * w), t1 = unit(add(dn, d0, flat)).map((x) => x * m * 0.9);
      let p = [0, 1, 2].map((a) => h[0] * start[a] + h[1] * t0[a] + h[2] * E[a] + h[3] * t1[a]); const A = arm(p), si = sin(th), co = cos(th), low = wide(A.t, A.up / (A.R || 1), A.f / (A.R || 1)) + gap * min(1, 0.3 + 3 * v);
      if (i && A.R < low) p = add(p, unit(add(A.r, unit(add(out.map((x) => x * si), fwd, co)), max(0, 2.4 - A.R))), (low - A.R) * min(1, 1.6 * w));
      if (amp) { const dir = unit(add(out.map((x) => x * max(0.2, si)), fwd, co)); p = add(p, dir, amp * w * (flute ? v ** 0.8 : sin(PI * min(1, v * 1.6 + 0.12)) ** 0.7) * (0.6 + 0.4 * sin(5 * u + 1)) * cos(folds * 2 * PI * (u + 0.03 * sin(9 * u)) + s)); }
      return p;
    }));
  }
  const dirs = dirs0(ends, out, fwd), L0 = 28, foot = net[rows - 1], turn = [0.1, 0.24, 0.3].map((r, i) => foot.map((p, j) => add(add(p, dirs[j], -r), dn, [0.08, 0.02, -hem][i] * ends[j].w)));
  if (mat.lace) { const foot = net[rows - 1], L = foot.reduce((t, p, i) => t + (i ? hypot(...sub(p, foot[i - 1])) : 0), 0), r = max(1, round((L * 0.85) / 12)); k.net(net, mat, { out: net.map(() => dirs0(ends, out, fwd)), uv: (i, j) => [(j / (n - 1)) * r, 1 - (i / (rows - 1)) * 0.995] }); return null; }
  const head = net[0].map((p, j) => add(add(p, ends[j].d0, -0.1 * min(1, 1.7 * ends[j].w)), ends[j].q.n, -0.03 - 0.27 * min(1, 1.7 * ends[j].w))), grid = [head, ...net, ...turn], g = gather && mat === "cloth" ? (i, j) => { const v = max(0, i - 1) / (rows - 1); return [(j / (n - 1)) * L0 * 1.3, v * len, gather * max(0, 1 - v) ** 0.8]; } : null;
  k.net(grid, mat, { out: grid.map(() => dirs), gather: g, uv: (i, j) => [(j / (n - 1)) * L0, -(min(i, rows + 1) / (rows - 1)) * len] });
  return { net, dirs, side: s, long: run.reduce((t, q, i) => t + (i ? hypot(...sub(q.p, run[i - 1].p)) : 0), 0), uAt: (y, behind = false) => { let b = 0, d = 99; run.forEach((q, i) => { if ((i > n / 2) === behind && abs(q.p[1] - y) < d) { d = abs(q.p[1] - y); b = i; } }); return b / (n - 1); }, at: (u, v, lift = 0) => { const y = clamp(v) * (rows - 1), x = clamp(u) * (n - 1), i = min(rows - 2, Math.floor(y)), j = min(n - 2, Math.floor(x)), p = mix(mix(net[i][j], net[i][j + 1], x - j), mix(net[i + 1][j], net[i + 1][j + 1], x - j), y - i); let m = unit(cross(sub(net[i][j + 1], net[i][j]), sub(net[i + 1][j], net[i][j]))); if (dot(m, dirs[j]) < 0) m = m.map((q) => -q); return { p: add(p, m, lift), n: m }; } };
}
const dirs0 = (ends, out, fwd) => ends.map(({ th }) => unit(add(out.map((x) => x * sin(th)), fwd, cos(th))));
/** A mandarin collar in the garment's cloth, open in the middle of the front; notch: how far it opens at the top (degrees). */
function collar(k, { notch = 9, n = 84, mat = "cloth" } = {}) { mend(k);
  const hs = [0, 0.1, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9, 1], ring = (h, inside) => Array.from({ length: n }, (_, j) => {
    const g = 0.35 + 1.5 * h + notch * h ** 5, a = lerp(g, 360 - g, j / (n - 1)), A = a > 180 ? a - 360 : a, B = abs(A), soft = max(0, 1 - (B - g) / 13), hh = h * (1 - 0.1 * soft ** 2), t = (A * PI) / 180;
    const R = lerp(over(B, ROUND) + 0.2, over(B, [[0, 5.95], [90, 6.75], [180, 5.5]]), 0.35 * ease(hh) + 0.65 * hh) - inside, y = lerp(over(B, BASE) - 0.3, over(B, [[0, 148.3], [90, 149.7], [180, 150]]), hh); return [sin(t) * R, y, cos(t) * R - 0.8];
  });
  const outer = hs.map((h) => ring(h, 0)), top = ring(1, 0.13).map((p) => add(p, [0, 1, 0], 0.1)), inner = [1, 0.8, 0.5, 0.15].map((h) => ring(h, 0.28)), away = (row) => row.map((p) => unit([p[0], 0.001, p[2] + 0.8])), uv = (i, j) => [(j / (n - 1)) * 44, -i];
  k.net([...outer, top], mat, { out: [...outer, top].map(away), uv }); k.net([top, ...inner], mat, { out: [top, ...inner].map((r) => away(r).map((v) => v.map((x) => -x))), uv });
  for (const e of [0, n - 1]) k.net([outer.map((r) => r[e]), hs.map((h) => ring(h, 0.28)[e])], mat, { out: [e ? -1 : 1, 0, 0.3] });
}
/** The upper edge of a collar that belongs to the cut. */
function collarTop(k) { mend(k); const l = k.loops.filter((q) => abs(q.c[0]) < 5 && q.c[1] > 142).sort((a, b) => b.c[1] - a.c[1])[0]; if (!l) return []; return smooth(resample(l.pts, 90, true), 2, true).map((q) => ({ p: q.p, n: unit([q.p[0] * 0.6, 1.2, (q.p[2] + 0.8) * 0.6]) })); }

// ---- braid ------------------------------------------------------------------------
/** Half a frog: a double braid from the middle to a trefoil of loops. */
function frog(k, S, x, y, s, { reach = 8, loop = 2.5, r = 0.24, mat = GOLD, bar = true, knot = 0.8, flat = 1.12 } = {}) {
  const cordOn = (pts, rr, turns) => { const q = smooth(resample(S.line(pts, 0.25), max(8, round(pts.length * 1.6))), 1); return bar ? twisted(k, q, rr, mat, turns, rr * 0.8) : (k.cord(q, rr, mat), k.cord(q, rr * 0.45, mat, { lift: rr * 1.9 })); };
  const X = x + s * reach, petal = (a, L, w) => Array.from({ length: 19 }, (_, i) => { const t = (i / 18) * 2 * PI, u = (1 - cos(t)) / 2, v = sin(t) * (0.35 + 0.65 * u) * w * (bar ? 1.25 : 1); return [X + s * (cos(a) * u * L - sin(a) * v), y + (sin(a) * u * L + cos(a) * v)]; });
  if (bar) { const e = r * 1.05, m = Array.from({ length: 11 }, (_, i) => i / 10); for (const d of [1, -1]) cordOn(m.map((t) => [x + s * lerp(0.6, reach, t), y + d * e * (1 + 0.5 * sin(t * PI))]), r, 0.8); }
  for (const [a, L, w] of bar ? [[flat, loop * 0.78, loop * 0.27], [-flat, loop * 0.78, loop * 0.27], [0, loop, loop * 0.25]] : [[flat, loop * 0.8, loop * 0.25], [-flat, loop * 0.8, loop * 0.25], [0, loop, loop * 0.28]]) cordOn(petal(a, L, w), r * (bar ? 0.84 : 1), 0.75);
  if (knot) { if (bar) medal(k, S(X, y), knot); else k.button(S(x, y), knot, mat, { dome: 0.9, rim: false }); }
}
/** A round gilt button with a rim and a raised heart. */
/** Two strands wound round each other (the kit's rope with fewer faces: there are a great many of them here). */
function twisted(k, path, r, mat, turns, lift) {
  let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...sub(path[i].p, path[i - 1].p)); const n = max(6, round(L / 0.24)), pts = resample(path, n);
  for (const ph of [0, PI]) k.cord(pts.map((q, i) => { const s = unit(cross(unit(sub((pts[i + 1] || q).p, (pts[i - 1] || q).p)), q.n)), a = ph + i * 0.24 * 2 * PI * turns; return { p: add(add(q.p, q.n, lift + cos(a) * r * 0.55), s, sin(a) * r * 0.55), n: q.n }; }), r * 0.64, mat, { lift: 0, sides: 4 });
}
function medal(k, q, r, mat = GOLD) { k.button(q, r, mat, { dome: 0.42, lift: 0.3 }); k.button({ p: add(q.p, q.n, 0.3 + r * 0.16), n: q.n }, r * 0.5, mat, { dome: 0.6, rim: false }); }

// ---- laid-on cloth -----------------------------------------------------------------
/** Cloth folds that run out from a knot at (x, y) over the front. */
function creased(x0, y0, { amp = 0.34, n = 11, far = 17 } = {}) {
  return (p, k) => { if (p[2] < 1) return p; const F = field(k), x = p[0] - x0, y = p[1] - y0, r = hypot(x, y), a = Math.atan2(y, -x), w = ease(r / 2.6) * (1 - ease((r - 3) / far)) * ease((p[0] < x0 ? 1 : 0) * (x0 - p[0]) / 2) * ease((0.95 - abs(a - 0.16)) / 0.35); void F; return w > 0 ? [p[0], p[1], p[2] + amp * w * (0.55 + 0.45 * cos(n * a + 0.8 * sin(3 * a)))] : p; };
}
/** A path through a few points, evenly: at(t) for t from 0 to 1. */
function through(pts) { const f = resampled(curve(pts), 0.4); return (t) => { const u = clamp(t) * (f.length - 1), i = min(f.length - 2, Math.floor(u)); return [lerp(f[i][0], f[i + 1][0], u - i), lerp(f[i][1], f[i + 1][1], u - i)]; }; }
function curve(P, m = 8) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || c; for (let j = 0; j < m; j++) { const t = j / m, q = (e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3); o.push([q(0), q(1)]); } } o.push(P[P.length - 1]); return o; }
/** The same fullness, mirrored left for right. */
function mirrored(fn) { return (p, k) => { const q = fn([-p[0], p[1], p[2]], k); return q === p ? p : [-q[0], q[1], q[2]]; }; }
/** Points [x, y] mirrored to side s (1: as given, on the wearer's right; -1: her left). */
const flip = (pts, s) => pts.map(([x, y]) => [s * x, y]);
/** The crane top's lapel, from the wearer's right shoulder in to the knot at the centre: its upper edge A, its lower edge B, and where its shadows fall. */
const LAPEL = {
  A: [[-8.3, 145.3], [-7.2, 140.8], [-5.2, 135.9], [-3.2, 130.3], [-1.9, 123.6], [-1.1, 117], [-0.7, 111.8]],
  B: [[-14.6, 142.9], [-15.4, 137.6], [-15, 131.8], [-13.2, 127.6], [-9.6, 126], [-5.2, 120.4], [-1.4, 110.2]],
  shade: [[-15, 131.4], [-13.2, 127.2], [-9.6, 125.4], [-5.2, 119.8], [-1.4, 109.8]],
  inner: [[-3.2, 130], [-1.6, 122], [-0.7, 112]],
};
/** The folded lapel of the crane top, from the shoulder (its upper edge A, its lower edge B) into the knot. */
function lapel(k, S, A, B, mat = "cloth") {
  const a = through(A), b = through(B), nu = 60, nv = 20, grid = [], outs = [];
  // (near the knot it stands off the figure, not off every small crease that runs out from the knot: there its end flapped)
  const F = field(k), broad = (x, y) => unit([(F(x - 2, y) - F(x + 2, y)) / 4, (F(x, y - 2) - F(x, y + 2)) / 4, 1]);
  for (let i = 0; i <= nv + 4; i++) { const v = clamp((i - 2) / nv), under = i < 2 ? (2 - i) : i > nv + 2 ? i - nv - 2 : 0; grid.push([]); outs.push([]); for (let j = 0; j <= nu; j++) {
    const u = j / nu, p = a(u), q = b(u), late = ease((u - 0.45) / 0.5), roll = 1 - (1 - min(1, 7 * (1 - v))) ** 2, inn = 1 - (1 - min(1, 9 * v)) ** 2;
    const x = lerp(p[0], q[0], v), y = lerp(p[1], q[1], v), at = S(x, y), c = { p: at.p, n: late > 0 ? unit(mix(at.n, broad(x, y), late)) : at.n }, pleat = late * 0.3 * cos(v * PI * 5 + 0.4) * roll, lift = (0.12 + 0.3 * inn * roll + 0.62 * exp((v - 0.86) / 0.13) * inn + pleat) * (0.8 + 0.5 * late);
    const w = under ? [0, 0.5, 0.95][under] : 0, d = unit([(i < 2 ? 1 : -1) * (q[0] - p[0]), (i < 2 ? 1 : -1) * (q[1] - p[1]), 0]); let o = add(c.p, c.n, max(under ? 0.03 : 0.1, under === 2 ? 0.02 : lift * (under ? 0.35 : 1))); if (under) o = add(o, d, w * 0.35);
    grid[i].push(o); outs[i].push(c.n);
  } }
  k.net(grid, mat, { out: outs, uv: (i, j) => [(j / nu) * 40, -(i / nv) * 8] });
}
const exp = (t) => Math.exp(-(t * t));
/** A knot with two pointed ends hanging from it. */
function knotted(k, S, x, y, { mat = "cloth", len = 14, lean = 0.2, wide = 3, size = 1.5, two = false } = {}) {
  const hem = k.bottom + 2.4, on = (X, Y, l) => { const lim = 9.6, over9 = max(0, abs(X) - lim), q = S(clamp(X, -lim, lim), max(Y, hem)), n = q.n; if (over9) { q.p = [X, q.p[1], q.p[2] - 0.7 * over9]; } return add([q.p[0], Y, q.p[2]], [n[0], 0, n[2]], l + 0.12 * max(0, hem - Y)); };
  const ends = two ? [[-lean, 1, 0], [lean, 1, 1]] : [[-0.08, 0.86, 0], [lean + 0.1, 1, 1]];
  for (const [d, l, m] of ends) {
    const L = len * l, rows = 26, cols = 14, grid = []; for (let i = 0; i <= rows; i++) { const v = i / rows, w = wide * (v < 0.58 ? 0.3 + 0.7 * sin((v / 0.58) * PI / 2) ** 1.1 : 0.05 + 0.95 * max(0, cos(((v - 0.58) / 0.42) * PI / 2)) ** 0.85), mid = x + d * len * v ** 0.9 + (m ? 1 : -1) * 0.5; grid.push(Array.from({ length: cols + 1 }, (_, j) => { const t = j / cols * 2 - 1, slant = t * (m ? -1 : 1) * 0.9 * ease((v - 0.4) / 0.5), fold = (1 - v) ** 0.6 * 0.42 * cos(t * PI * 2.2 + 0.5 + m) + 0.2 * (1 - t * t) + 0.16 * cos(t * 3 + v * 4); return on(mid + (t * w) / 2 * (1 + 0.1 * sin(v * 5 + m)), y - 0.5 - L * v + slant * (1 - ease((v - 0.6) / 0.4)), 0.42 + m * 0.3 + fold * ease(v * 4 + 0.3) + 0.35 * sin(v * PI)); })); }
    k.net(grid, mat, { out: [0, 0.1, 1], uv: (i, j) => [(j / cols) * wide, -(i / rows) * L] });
  }
  // the knot: cloth wound round, with creases
  const c = S(x, y), n = c.n, U = unit(add([0.25 * (two ? 0 : 1), 1, 0], n, -dot([0.25 * (two ? 0 : 1), 1, 0], n))), X = cross(U, n), rows = 16, cols = 20, ball = []; for (let i = 0; i <= rows; i++) { const v = (i / rows) * 2 - 1, r = (1 - 0.22 * v * v) * size * 0.62; ball.push(Array.from({ length: cols }, (_, j) => { const a = (j / cols) * 2 * PI, e = 1 + 0.07 * cos(6 * v * PI * 0.5 + 2.4 * sin(a) + a); return add(add(add(c.p, n, 0.55 + sin(a) * r * 0.8 * e), X, cos(a) * r * e * 1.02), U, v * size * 0.72 * (1 - 0.16 * cos(a) ** 2)); })); }
  const cap0 = (row, d) => row.map((p) => add(mix(p, add(add(c.p, n, 0.5), U, d * size * 0.7), 0.55), U, d * 0.1)); k.net([cap0(ball[0], -1), ...ball, cap0(ball[rows], 1)], mat, { wrap: true, out: [cap0(ball[0], -1), ...ball, cap0(ball[rows], 1)].map((r) => r.map((p) => sub(p, add(c.p, n, 0.5)))), uv: (i, j) => [j * 0.3, i * 0.3] });
}
/** Finds the nearest place on the cloth: for trims that travel over a shoulder. */
function hug(k) {
  const { P, N, I } = k.surface, m = I.length / 3, CX = 64, CY = 76, CZ = 44, E = 1.5, C = new Float32Array(4 * m), head = new Int32Array(CX * CY * CZ).fill(-1), next = new Int32Array(m), cx = (v) => clamp(Math.floor((v + 48) / E), 0, CX - 1), cy = (v) => clamp(Math.floor((v - 56) / E), 0, CY - 1), cz = (v) => clamp(Math.floor((v + 33) / E), 0, CZ - 1);
  for (let t = 0; t < m; t++) { const a = 3 * I[3 * t], b = 3 * I[3 * t + 1], c = 3 * I[3 * t + 2]; let r = 0; for (let e = 0; e < 3; e++) C[4 * t + e] = (P[a + e] + P[b + e] + P[c + e]) / 3; for (const v of [a, b, c]) r = max(r, hypot(P[v] - C[4 * t], P[v + 1] - C[4 * t + 1], P[v + 2] - C[4 * t + 2])); C[4 * t + 3] = r; const h = (cx(C[4 * t]) * CY + cy(C[4 * t + 1])) * CZ + cz(C[4 * t + 2]); next[t] = head[h]; head[h] = t; }
  const list = new Int32Array(m), far = new Float32Array(m);
  return (p, n0) => {
    let best = null, near = 3, c = 0, first = -1, low = 1e9; const x0 = cx(p[0]), y0 = cy(p[1]), z0 = cz(p[2]);
    for (let x = max(0, x0 - 1); x <= min(CX - 1, x0 + 1); x++) for (let y = max(0, y0 - 1); y <= min(CY - 1, y0 + 1); y++) for (let z = max(0, z0 - 1); z <= min(CZ - 1, z0 + 1); z++) for (let t = head[(x * CY + y) * CZ + z]; t >= 0; t = next[t]) { const u = C[4 * t] - p[0], v = C[4 * t + 1] - p[1], w = C[4 * t + 2] - p[2], d = u * u + v * v + w * w; if (d < low) { low = d; first = t; } far[c] = d; list[c++] = t; }
    const look = (t) => {
      const T = [I[3 * t], I[3 * t + 1], I[3 * t + 2]], [A, B, D] = T.map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), q = onTriangle(p, A, B, D), g = [0, 1, 2].map((e) => A[e] * (1 - q[0] - q[1]) + B[e] * q[0] + D[e] * q[1]), d = hypot(g[0] - p[0], g[1] - p[1], g[2] - p[2]); if (d >= near) return;
      const n = unit([0, 1, 2].map((e) => N[3 * T[0] + e] * (1 - q[0] - q[1]) + N[3 * T[1] + e] * q[0] + N[3 * T[2] + e] * q[1])); if (dot(n, n0) < 0.2) return; near = d; best = { p: g, n };
    };
    // the nearest one first: then hardly any other has to be measured
    if (first >= 0) look(first); for (let i = 0; i < c; i++) { const r = near + C[4 * list[i] + 3]; if (far[i] < r * r) look(list[i]); }
    return best;
  };
}
/** The nearest point of a triangle, as shares of its second and third corner. */
function onTriangle(p, a, b, c) {
  const e = sub(b, a), f = sub(c, a), v = sub(a, p), A = dot(e, e), B = dot(e, f), D = dot(f, f), E = dot(e, v), F = dot(f, v), det = A * D - B * B || 1e-9; let s = (B * F - D * E) / det, t = (B * E - A * F) / det;
  if (s >= 0 && t >= 0 && s + t <= 1) return [s, t]; const to = (o, d) => clamp(-dot(sub(o, p), d) / (dot(d, d) || 1e-9)), s1 = to(a, e), t2 = to(a, f), w = to(b, sub(c, b)), P = [[s1, 0], [0, t2], [1 - w, w]], far = ([x, y]) => hypot(...sub(add(add(a, e, x), f, y), p)); return P.reduce((m, q) => (far(q) < far(m) ? q : m));
}
/** Travels over the cloth away from a neck edge: rows of places, `width`(u, start) cm wide. */
function spread(k, H, path, width, rows, { closed = false, lift = () => 0.2, droop = 0.05, inset = 0, side = 0 } = {}) {
  const n = path.length, W = path.map((q, i) => width(i / (n - 1), q)), lines = path.map((q, i) => {
    const a = path[i - 1] || (closed ? path[n - 1] : q), b = path[i + 1] || (closed ? path[0] : q), T = unit(sub(b.p, i || closed || abs(q.p[0]) > 0.3 ? a.p : [-b.p[0], b.p[1], b.p[2]])); let at = H(q.p, q.n) || q, s = unit(cross(at.n, T)); if (dot(s, [q.p[0] + side * 4, q.p[2] > 0 ? -4 : -7, q.p[2] * 0.2]) < 0) s = s.map((v) => -v);
    if (inset) at = { p: add(at.p, s, -inset), n: at.n }; const out = [at], m = max(1, rows * 2), step = (W[i] + inset) / m; let p = at.p, o = at.n; for (let j = 0; j < m; j++) { const g = add(p, s, step), h = H(add(g, o, 0), o); if (h && hypot(...sub(h.p, g)) < max(0.12, step * 0.8)) { p = h.p; o = h.n; s = unit(add(s, o, -dot(s, o))); } else { p = g; s = unit(add(s, [0, -1, 0], droop * step)); o = unit(add(o, s, -dot(o, s))); } out.push({ p, n: o }); }
    return out;
  });
  // (a line that lost its way at an armhole's edge is drawn back between its neighbours)
  for (let t = 0; t < 3; t++) { const was = lines.map((l) => l.map((q) => ({ ...q }))), at = (i) => was[closed ? (i + n) % n : clamp(i, 0, n - 1)]; for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) for (let j = 1; j < was[i].length; j++) { const [a, b, c] = [at(i - 1)[j], was[i][j], at(i + 1)[j]]; lines[i][j] = { p: mix(b.p, mix(a.p, c.p, 0.5), 0.5), n: unit(mix(b.n, mix(a.n, c.n, 0.5), 0.5)) }; } }
  return Array.from({ length: rows + 1 }, (_, r) => lines.map((l) => { const q = l[r * 2]; return { p: add(q.p, q.n, lift(r / rows)), n: q.n, flat: q.p }; }));
}
/** A narrow lace edging on rows from spread(). */
function laceOn(k, rows, wide, mat) { const L = rows[0].reduce((s, q, i) => s + (i ? hypot(...sub(q.p, rows[0][i - 1].p)) : 0), 0), shut = rows.map((r) => [...r, r[0]]), n = shut[0].length; k.net(shut.map((r) => r.map((q) => q.p)), mat, { out: shut[0].map((q) => q.n), uv: (i, j) => [(j / (n - 1)) * max(1, round(L / 12)), 1 - i / (rows.length - 1)] }); }
/** Lace on rows from spread(): its scallops keep their size, whatever the width. */
function laceAlong(k, rows, mat) {
  const R = rows.length - 1, foot = rows[R], at = [0]; for (let j = 1; j < foot.length; j++) at.push(at[j - 1] + max(hypot(...sub(foot[j].p, foot[j - 1].p)), hypot(...sub(rows[0][j].p, rows[0][j - 1].p)) * 0.6)); const L = at[at.length - 1], n = max(1, round(L / 12)), w = foot.map((q, j) => hypot(...sub(q.p, rows[0][j].p)));
  k.net(rows.map((r) => r.map((q) => q.p)), mat, { out: rows.map((r) => r.map((q) => q.n)), uv: (i, j) => [(at[j] / L) * n, min(0.999, (w[j] * (1 - i / R)) / mat.deep + 0.001)] });
}
/** One half of a sailor collar with two stripes; gives back the place where it ends in front. */
function sailor(k, H, s, white, navy) {
  const path = neckSide(k, s, 64); if (path.length < 8) return null; const R = 16;
  let w = path.map((q, i) => { const u = i / 63, x = abs(q.p[0]), behind = q.p[2] < -1, box = behind ? min(13.5, max(7.4, 13.6 * (1 - ease((x - 4.5) / 4)))) : 7.6; return min(box, 8.4 * sin(clamp((1 - u) / 0.5) * PI / 2) ** 0.85 + 0.02); }); for (let i = 0; i < 6; i++) w = w.map((v, j) => (2 * v + w[max(0, j - 1)] + w[min(63, j + 1)]) / 4);
  const rows = spread(k, H, path, (u) => w[round(u * 63)], R, { lift: (v) => 0.3 + 0.28 * (1 - v) ** 2, droop: 0.06, inset: 0.35 }), P = rows.map((r) => r.map((q) => q.p)), N = rows.map((r) => r.map((q) => q.n));
  // turned in at the neck and at the outer edge, so the collar has a thickness
  const inn = rows[0].map((q, j) => add(add(q.flat, unit(sub(rows[1][j].flat, q.flat)), -0.3), q.n, -0.1)), rim = rows[R].map((q) => add(q.flat, q.n, 0.1)); k.net([inn, ...P, rim], white, { out: [N[0], ...N, N[R]], uv: (i, j) => [j * 0.6, i * 0.5] });
  const at = (j, d) => { const u = clamp(1 - d / max(0.01, w[j])) * R, i = min(R - 1, Math.floor(u)); return { p: add(mix(P[i][j], P[i + 1][j], u - i), N[i][j], 0.045), n: N[i][j] }; };
  for (const [a, b] of [[0.75, 1.3], [1.85, 2.4]]) { const g = [a, (a + b) / 2, b].map((d) => path.map((_, j) => at(j, d))); k.net(g.map((r) => r.map((q) => q.p)), navy, { out: g.map((r) => r.map((q) => q.n)), uv: (i, j) => [j * 0.6, i * 0.3] }); }
  return path[63];
}
/** Stitches along places on the cloth. */
function sew(k, path, mat, { long = 0.34, gap = 0.2, r = 0.045, lift = 0.05 } = {}) { let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...sub(path[i].p, path[i - 1].p)); const n = Math.floor(L / (long + gap)), f = resample(path, max(5, n * 4 + 1)); for (let i = 0; i + 2 < f.length; i += 4) k.cord(f.slice(i, i + 3), r, mat, { lift, sides: 4 }); }
/** A flat ribbon along places on the cloth. */
function ribbon(k, path, w, mat, lift = 0.3) { const g = []; for (let i = 0; i < 4; i++) g.push(path.map((q, j) => { const T = unit(sub((path[j + 1] || q).p, (path[j - 1] || q).p)), s = cross(q.n, T), v = i / 3 - 0.5, arc = sin((j / (path.length - 1)) * PI); return add(add(q.p, s, v * w), q.n, 0.12 + (lift - 0.12) * arc + 0.05 * (1 - 4 * v * v)); })); k.net(g, mat, { out: path.map((q) => q.n), uv: (i, j) => [j * 0.4, i * 0.24] }); }

/** Keeps a drawing off the collar on one side. */
function offCollar(g, s) { g.beginPath(); [[0, 137.2], [2, 137.4], [4.5, 138.6], [6.7, 140.7], [8.2, 143.2], [9.1, 144.6], [9.5, 146], [9.6, 149], [22, 149], [22, 90], [0, 90]].forEach(([x, y], i) => (i ? g.lineTo(s * x, y) : g.moveTo(s * x, y))); g.closePath(); g.clip(); }
// ---- sport and work details ------------------------------------------------------------
/** Parallel stripes along a line: [offset, width, colour] each. With the kit they keep their width where the cloth turns to the side. */
function stripes(g, pts, list, k = null) {
  const c = resampled(curve(pts), 0.4), n = c.map((p, i) => { const a = c[i - 1] || p, b = c[i + 1] || p, l = hypot(b[0] - a[0], b[1] - a[1]) || 1, q = k && seen(k, p[0], p[1]), m = q ? max(0.4, q.n[2] / (hypot(q.n[0], q.n[2]) || 1)) : k ? 0.4 : 1; return [(-(b[1] - a[1]) / l) * m, (b[0] - a[0]) / l]; });
  const at = (d) => c.map((p, i) => [p[0] + n[i][0] * d, p[1] + n[i][1] * d]); g.save(); g.lineCap = "butt";
  for (const [d, w, col] of list) draw.path(g, [...at(d - w / 2 - 0.02), ...at(d + w / 2 + 0.02).reverse()], null, 0, { curve: false, close: true, fill: col });
  for (const d of [min(...list.map(([d, w]) => d - w / 2)), max(...list.map(([d, w]) => d + w / 2))]) draw.path(g, at(d), "rgba(0,0,0,.35)", 0.07);
  for (const [d, w] of list) for (const e of [-w / 2 + 0.16, w / 2 - 0.16]) draw.dashes(g, at(d + e), "rgba(90,90,90,.35)", 0.06, 0.28, 0.16); g.restore();
}
/** The same stripe carried on over a cap sleeve. */
function capStripe(k, c, u0, du, color) { const g = [0, 0.5, 1].map((t) => Array.from({ length: 15 }, (_, i) => c.at(u0(i / 14) - du * t * 0.98, i / 14, 0.045))); k.net(g.map((r) => r.map((q) => q.p)), { color, rough: 0.62, sheen: 0.2 }, { out: g.map((r) => r.map((q) => q.n)), uv: (i, j) => [i * 0.6, j * 0.5] }); }
const twin = (g, pts) => { for (const d of [0, 0.5]) draw.dashes(g, pts.map(([x, y]) => [x, y - d]), "rgba(70,40,0,.5)", 0.09, 0.32, 0.17); draw.path(g, pts.map(([x, y]) => [x, y + 0.2]), "rgba(60,35,0,.28)", 0.09); };
/** A placket off the middle, from the collar's edge to the hem, in the garment's cloth. */
/** The double-stitched yoke, side and hem seams of a work top. */
function utility(g) {
  for (const s of [1, -1]) { twin(g, [[8.2, 142.4], [11.6, 139.8], [16.6, 136.6]].map(([x, y]) => [s * x, y])); twin(g, [[14.4, 127], [12.4, 116], [12.4, 104]].map(([x, y]) => [s * x, y])); }
  twin(g, [[-18, 107.2], [18, 107.2]]);
}
function placket(k, S) {
  const top = 152.6, foot = k.bottom + 0.15, L = through([[-3.2, top], [-4, 144], [-5.4, 137], [-6.9, 126], [-7.8, 114], [-8.1, foot]]), R = through([[3, top], [2.7, 144], [1.7, 137], [0.3, 126], [-0.8, 114], [-1.1, foot]]);
  slab(k, (u, v) => { const a = L(v), b = R(v), y = lerp(top, foot, v); return S(lerp(a[0], b[0], u), y); }, 12, 64, 0.42, [7, top - foot], [[0.02, 0.985, 0.04, 0.04], [0.02, 0.985, 0.96, 0.96], [0.02, 0.985, 0.1, 0.1], [0.02, 0.985, 0.9, 0.9], [0.985, 0.985, 0.04, 0.96]]);
}
/** A patch pocket with a flap. */
function pocket(k, S, x0, x1, y1, y0) {
  const w = x1 - x0, at = (a, b) => (u, v) => { const r = 0.5 * exp(min(u, 1 - u) * w / 0.7) * (v > 0.5 ? 1 : 0); return S(lerp(x0 - 0 + a, x1 + 0 - a, u), lerp(b[0], b[1], v) + r * ease((v - 0.8) * 5)); };
  slab(k, at(0.15, [y1 - 1.4, y0]), 12, 14, 0.24, [w, y1 - y0], [[0.05, 0.95, 0.04, 0.04], [0.05, 0.95, 0.96, 0.96], [0.95, 0.95, 0.04, 0.96], [0.05, 0.92, 0.085, 0.085], [0.05, 0.92, 0.915, 0.915], [0.92, 0.92, 0.085, 0.915]]); slab(k, at(0, [y1, y1 - 3.9]), 12, 6, 0.52, [w, 3.9], [[0.06, 0.82, 0.045, 0.045], [0.06, 0.82, 0.955, 0.955], [0.82, 0.82, 0.045, 0.955], [0.14, 0.14, 0.045, 0.955]]);
}
/** A flat piece of cloth with a turned edge and stitching: at(u, v) gives its places; seams = [v0, v1, u0, u1]. */
function slab(k, at, nu, nv, lift, [w, h], seams = [], mat = "cloth") {
  const grid = [], outs = []; for (let i = -1; i <= nv + 1; i++) { grid.push([]); outs.push([]); for (let j = -1; j <= nu + 1; j++) { const rim = i < 0 || j < 0 || i > nv || j > nu, q = at(clamp(j / nu), clamp(i / nv)); grid[i + 1].push(add(q.p, q.n, rim ? 0.0 : lift)); outs[i + 1].push(q.n); } }
  k.net(grid, mat, { out: outs, uv: (i, j) => [(j / nu) * w + 3, -(i / nv) * h] });
  for (const [a, b, c, d] of seams) sew(k, Array.from({ length: 50 }, (_, i) => { const q = at(lerp(c, d, i / 49), lerp(a, b, i / 49)); return { p: add(q.p, q.n, lift), n: q.n }; }), SHADE, { lift: 0.03 });
}
/** Denim patches: washed and dark, with worn edges, the threads of the twill and double stitching. */
function patchwork(g) {
  g.fillStyle = "rgba(24,30,38,.3)"; g.fillRect(-40, 90, 80, 70); const r = dice(17), P = [[-8.6, 128.2, 2.6, 139, 0.5], [2.6, 124.4, 8.9, 139, -0.62], [-8.6, 124.4, -5.4, 128.2, 0.3], [-5.4, 117.6, -1.6, 124.4, -0.7], [-8.6, 117.6, -5.4, 124.4, 0.34], [-5.4, 124.4, 2.6, 128.2, 0.18], [-1.6, 113.6, 8.9, 124.4, -0.12], [-8.6, 96, -1.6, 117.6, 0.42], [-1.6, 96, 8.9, 113.6, -0.55], [8.9, 122, 18, 139, 0.12], [8.9, 96, 18, 122, -0.2], [-18, 124, -8.6, 139, -0.16], [-18, 96, -8.6, 124, 0.26], [-18, 139, 0, 148, -0.45], [0, 139, 18, 148, 0.25]];
  for (const [x0, y0, x1, y1, d] of P) {
    g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip(); g.fillStyle = d > 0 ? `rgba(12,18,36,${d})` : `rgba(150,166,172,${-d})`; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    // a worn middle, streaks down the warp
    const cx = lerp(x0, x1, 0.35 + 0.3 * r()), cy = lerp(y0, y1, 0.35 + 0.3 * r()), f = g.createRadialGradient(cx, cy, 0.5, cx, cy, 6); f.addColorStop(0, `rgba(220,228,232,${d > 0 ? 0.13 : 0.24})`); f.addColorStop(1, "rgba(220,228,232,0)"); g.fillStyle = f; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < (x1 - x0) * 7; i++) { const x = lerp(x0, x1, r()), y = lerp(y0, y1, r()), l = 0.6 + 2.6 * r(); if (abs(x) > 12.4) continue; g.strokeStyle = r() < 0.55 ? `rgba(228,234,238,${0.05 + 0.1 * r()})` : `rgba(8,12,28,${0.05 + 0.1 * r()})`; g.lineWidth = 0.05 + 0.05 * r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 0.06, y - l); g.stroke(); }
    // the ridges beside a sewn edge wash out first
    for (const [a, b, c, e] of [[x0, y0, x1, y0], [x0, y1, x1, y1], [x0, y0, x0, y1], [x1, y0, x1, y1]]) { const L = hypot(c - a, e - b); for (let i = 0; i < L * 2.2; i++) { const t = r(), x = lerp(a, c, t), y = lerp(b, e, t); g.fillStyle = `rgba(224,230,232,${0.08 + 0.2 * r()})`; g.beginPath(); g.ellipse(x, y, a === c ? 0.34 : 0.16 + 0.2 * r(), a === c ? 0.16 + 0.2 * r() : 0.34, 0, 0, 7); g.fill(); } }
    g.restore();
  }
  for (const [x0, y0, x1, y1] of P) for (const [a, b, c, e] of [[x0, y0, x1, y0], [x1, y0, x1, y1], [x0, y0, x0, y1]]) { if (abs(a) > 17 && abs(c) > 17 && a === c) continue; const h = b === e, S = (d) => (h ? [[a, b + d], [c, e + d]] : [[a + d, b], [c + d, e]]); draw.path(g, S(0), "rgba(6,8,18,.55)", 0.1); for (const d of [0.26, 0.62]) { draw.dashes(g, S(d).map(([x, y]) => [x + 0.03, y - 0.05]), "rgba(0,0,0,.4)", 0.11, 0.3, 0.14); draw.dashes(g, S(d), "#cf8d3c", 0.1, 0.3, 0.14); } }
}

// ---- the garden --------------------------------------------------------------------------
const PETAL = ["#f8f2e4", "#cbbf9f", "#ffffff"], MOSS = ["#5f6630", "#363b16", "#969b55"];
function daisy(g, x, y, r, turn = 0) { for (let i = 0; i < 8; i++) draw.sewn(g, draw.petal(x, y, r * (i % 2 ? 1 : 0.94), turn + (i / 8) * 2 * PI, 0.62, { ruffle: 0.01, point: 0.05, seed: i }), PETAL, { from: [x, y], core: 0.22, gap: 0.06, rim: 0.4, seed: i }); draw.sewn(g, Array.from({ length: 14 }, (_, i) => [x + cos(i * 0.45) * r * 0.27, y + sin(i * 0.45) * r * 0.27]), ["#b8743a", "#6f3d17", "#e0a45c"], { gap: 0.05, angle: 0.6 }); }
/** One side of the bodice: a vine from the hem to the strap, with leaves and daisies. */
function daisies(g, s) {
  const M = (pts) => pts.map(([x, y]) => [s * x, y]), vine = [[5.2, 101], [5.8, 105], [4.9, 109.5], [5.7, 114], [5.2, 118.5], [6.8, 123], [8.2, 127], [11.6, 131], [13, 135], [12.4, 139], [12.8, 143]];
  draw.stem(g, M(curve(vine)), MOSS[0], 0.2); const twig = (a, b, c) => draw.stem(g, M([a, b, c]), MOSS[0], 0.14); twig([5.8, 105], [7.4, 106], [8.4, 108]); twig([5.6, 114], [7.4, 114.6], [8.2, 117]); twig([8, 126.4], [6.6, 128], [5, 128.4]); twig([11.8, 131.6], [13.4, 131], [14.4, 132.4]);
  const f = resampled(curve(vine), 0.95); f.forEach(([x, y], i) => { const q = f[i + 1] || f[i - 1], a = Math.atan2((q[1] - y) * (f[i + 1] ? 1 : -1), (q[0] - x) * (f[i + 1] ? 1 : -1)), d = i % 2 ? 0.85 : -0.85, b = a + d, c = i % 3 ? MOSS : [MOSS[2], MOSS[0], "#c9cc8a"]; draw.sewnLeaf(g, s * x, y, 1.25 + 0.3 * sin(i * 2.3), s > 0 ? b : PI - b, c, { wide: 0.27, gap: 0.06 }); if (i % 2) { const b2 = a - d * 1.15; draw.sewnLeaf(g, s * x, y, 0.95 + 0.2 * sin(i), s > 0 ? b2 : PI - b2, MOSS, { wide: 0.26, gap: 0.06 }); } });
  for (const [x, y, b, l] of [[6, 104.2, 2.6, 1.7], [5, 110.4, 2.8, 1.8], [5.8, 113.2, 0.3, 2.4], [5.2, 118.9, 2.7, 1.7], [7, 123.6, 0.1, 2.6], [8.6, 127.6, 0.2, 2.6], [12.9, 135.4, 2.9, 2], [12.4, 139.4, 0.4, 2]]) { const e = [x + cos(b) * l, y + sin(b) * l + 0.5]; draw.stem(g, M([[x, y], [x + cos(b) * l * 0.55, y + sin(b) * l * 0.4], e]), MOSS[0], 0.12); for (const [t, o] of [[1, 0], [0.75, 0.42], [0.55, -0.34]]) { const p = [lerp(x, e[0], t), lerp(y, e[1], t) + o]; draw.sewn(g, draw.petal(s * p[0], p[1], 0.52, s > 0 ? b + 0.7 : PI - b - 0.7, 0.5, { seed: 3 }), t === 1 ? PETAL : ["#d9b9a0", "#a87c62", "#f0dccb"], { gap: 0.06 }); } }
  for (const [x, y, r, t] of [[6.4, 103.4, 1.5, 0.2], [4.4, 107.6, 1.1, 0.5], [8.3, 108.6, 0.95, 0.1], [6.4, 111.8, 1.3, 0.3], [4.6, 116.2, 1.25, 0.6], [8.3, 117.4, 0.9, 0.2], [6.5, 120.8, 1.45, 0.1], [5.2, 127.8, 1.35, 0.4], [8.6, 125, 1.25, 0.7], [10.6, 129.2, 1.35, 0.2], [14.5, 132.8, 0.95, 0.5], [12.4, 134.2, 1.2, 0.3], [13.6, 138, 1.1, 0.1], [12, 141.4, 1, 0.4]]) daisy(g, s * x, y, r, t);
}
/** Raised daisies and leaves on a cap sleeve. */
function sprig(k, c) {
  if (!c) return;
  const W = { color: "#f8f2e4", rough: 0.65, sheen: 0.3 }, H = { color: "#b8743a", rough: 0.6 }, G = { color: "#6d7434", rough: 0.75 }, L = { color: "#8f954a", rough: 0.75 }, line = Array.from({ length: 40 }, (_, i) => { const t = i / 39; return c.at(0.12 + 0.76 * t, 0.5 + 0.16 * sin(t * 11), 0.02); });
  k.cord(line, 0.09, G, { sides: 5 }); line.forEach((q, i) => { if (i % 3 || !i) return; const T = unit(sub(line[min(39, i + 1)].p, line[i - 1].p)), side = cross(q.n, T), d = i % 2 ? 1 : -1, dir = unit(add(T, side, d * 0.9)), w = cross(q.n, dir), len = 1.25; k.net(Array.from({ length: 6 }, (_, a) => Array.from({ length: 3 }, (_, b) => add(add(add(q.p, dir, (a / 5) * len), w, (b - 1) * 0.3 * sin(PI * min(1, a / 5 + 0.04)) * 0.9), q.n, 0.06 + 0.12 * sin((a / 5) * PI) - (b === 1 ? 0.04 : 0)))), i % 4 ? G : L, { out: q.n }); });
  for (const [u, v, r] of [[0.16, 0.5, 0.75], [0.3, 0.62, 1], [0.42, 0.34, 1.15], [0.54, 0.66, 1.05], [0.66, 0.36, 1.1], [0.8, 0.56, 0.9]]) k.bloom(c.at(u, v), r, 8, W, { heart: H, cup: 0.16, wide: 0.24, turn: u * 9, lift: 0.1 });
}
/** The ribbon's bow at the foot of the lacing, with long flat ends. */
function bowknot(k, S, x, y, mat) {
  const q = S(x, y), n = q.n, P = (a, b, c) => add([q.p[0] + a, q.p[1] + b, q.p[2]], n, c);
  for (const s of [1, -1]) { const loop = Array.from({ length: 22 }, (_, i) => { const t = (i / 21) * 2 * PI, o = 0.5 - 0.5 * cos(t); return { p: P(s * (3.9 * o + 0.1), 1.1 * sin(t) * (0.4 + 0.6 * o) - 0.75 * o, 0.42 + 0.22 * o + 0.12 * sin(t)), n: unit([0.1 * s, 0.55, 0.8]) }; }); strip(k, loop, 0.84, mat);
    const tail = Array.from({ length: 24 }, (_, i) => { const v = i / 23, X = x + s * (0.25 + 1.5 * v + 0.2 * sin(v * 5)), Y = y - 0.2 - 10.2 * v, low = k.bottom + 2.4, c = S(X, max(Y, low)); return { p: [X, Y, c.p[2] + 0.36 + 0.3 * v + 0.16 * max(0, low - Y) * ease((low - Y) / 2) + 0.08 * sin(v * 7 + s)], n: unit([0.25 * sin(v * 6 + s), 0, 1]) }; }); strip(k, tail, 0.86, mat); }
  k.button({ p: add(q.p, n, 0.3), n }, 0.52, mat, { dome: 0.7, rim: false });
}
function strip(k, path, w, mat) { k.net([-0.5, 0, 0.5].map((v) => path.map((q, i) => { const T = unit(sub((path[i + 1] || q).p, (path[i - 1] || q).p)); return add(add(q.p, unit(cross(q.n, T)), v * w), q.n, v ? 0 : 0.04); })), mat, { out: path.map((q) => q.n), uv: (i, j) => [j * 0.4, i * 0.3] }); }
