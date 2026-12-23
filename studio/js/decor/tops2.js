// Decoration for the marketplace tops, second half (see decor-kit.js for the tools and the coordinates).
import { draw, lerp, clamp, ease, vec, dice, smooth, resample, tone, lighter, darker } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, atan2, PI, floor, round } = Math;
const { add, sub, dot, cross, unit, mix } = vec;
const SPIN = 12; // a print runs round the body as one sheet: 75.4 cm to the full turn
const STEEL = { color: "#cfd2d6", metal: 0.9, rough: 0.36 };

export const tops2 = {
  // Pas de deux bodice: rose satin corset, ribbon lacing, gathered cap sleeves
  "pas-de-deux": {
    cloth: "satin", finish: { wrinkle: 0.7 }, fine: false, shape: [hem({ drop: 5, out: 0.7, tip: 1.4 })],
    art: { half: 17, front(g) { for (const s of [1, -1]) for (const l of [SEAM.corset, SEAM.corsetSide]) cut(g, l.map(([x, y]) => [s * x, y])); shade(g, 0, 128.4, 107, 2.2); }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y])); } },
    build(k) {
      caps(k, { t: -4.4, puff: 1, folds: 15, depth: 0.34, gather: 0.9 });
      k.both((s) => { for (const line of [SEAM.corset, SEAM.corsetSide]) for (const d of [-0.34, 0.34]) cordOn(k, spline(line.map(([x, y]) => [s * (x + d), y]), 60), 0.1, { lift: 0 }); });
      binding(k, 1.05, 0.1); ribbonLacing(k, 125.8, 109.4, 3, 6);
    },
  },
  // Daisy chain crop: orange petals and pink hearts, as large as a hand
  daisy: {
    fine: false, shape: [nip({ from: 126, to: 115.5, k: 0.7 })], grain: { straight: SPIN },
    print: { size: [PI * SPIN, 34], px: 30, draw(g, w, h, base) {
      const F = (x, y, R, turn, skip = []) => tiles(g, w, h, () => { const cx = (x * 12) / 13, cy = h - (((y % h) + h) % h);
        for (let i = 0; i < 8; i++) if (!skip.includes(i)) petal(g, cx, cy, R, turn + (i / 8) * PI * 2, "#d95a00", base); g.beginPath(); g.arc(cx, cy, R * 0.29, 0, PI * 2); g.fillStyle = "#ee4aa8"; g.fill(); });
      F(-15.5, 140, 9.4, 0.42, [0, 7]); F(18, 128, 9.5, 0.3, [3, 4, 5]); F(-13, 120.4, 10, 0.3, [6, 7]); F(9.8, 114.6, 9.4, 0.12, [5, 6, 7]); F(3, 133.6, 12.2, 0.14);
    } },
    build(k) { caps(k, { t: -5 }); rim(k, 0.13, [-6.5, 127.4]); },
  },
  // Margin waistcoat: pinstripes, horn buttons, split points
  margin: {
    fine: false, shape: [points()],
    print: { size: [2.6, 2.6], px: 90, draw(g, w, h, base) { g.fillStyle = "rgba(0,0,0,.26)"; for (let x = 0; x < w; x += 0.13) g.fillRect(x, 0, 0.065, h); const c = tone(base, "#dfe4ee", 0.66); g.fillStyle = c; g.globalAlpha = 0.8; for (let i = 0; i < 20; i++) g.fillRect(w / 2 - 0.035, (i / 20) * h, 0.07, h / 26); g.globalAlpha = 0.22; g.fillRect(w / 2 - 0.05, 0, 0.1, h); } },
    art: { half: 17, front(g) { for (const s of [1, -1]) cut(g, SEAM.vest.map(([x, y]) => [s * x, y]), { light: 0.12, dark: 0.7 }); cut(g, [[1.7, 125.4], [1.7, 101.5]], { light: 0.2, dark: 0.75 }); draw.dashes(g, [[1.35, 124], [1.35, 102]], "rgba(0,0,0,.5)", 0.07, 0.24, 0.14); }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y]), { light: 0.12, dark: 0.7 }); cut(g, [[0, 143], [0, 101]], { light: 0.12, dark: 0.7 }); } },
    build(k) {
      caps(k, { t: -7.2, grown: 13.6 });
      cordOn(k, spline([[1.72, 126], [1.72, 101]], 60), 0.09, { lift: 0 });
      loft(k, [[[-1.4, 124.6, 0.05], [0, 122.2, 0.05], [1.4, 124.6, 0.05]], [[-1, 119.4, 0.05], [0, 119, 0.05], [1, 119.4, 0.05]]], { nu: 12, nv: 6 });
      for (let i = 0; i < 5; i++) horn(k, k.front(0, 117.6 - i * 3.2), 1.02);
      plainly(k, [0, 100], () => binding(k, 0.35, 0.16, 0.42));
    },
  },
  // Icebreak top: one wide collar folded over the shoulder like a sheet of ice
  icebreak: {
    cloth: "satin", finish: { wrinkle: 0.4, rough: 0.36 }, fine: false,
    shape: [folds([[[9, 131], [-8, 112], 0.55, 1.5], [[4, 126], [-9.5, 118], 0.35, 1.2]]), hem({ drop: 3, out: 0.5 })],
    art: { half: 17, front(g) { for (const s of [1, -1]) cut(g, SEAM.dart.map(([x, y]) => [s * x, y])); }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y])); } },
    build(k) {
      caps(k, { t: -4.6 }); rim(k, 0.16);
      // the band across the chest
      loft(k, [
        [[-14.4, 137.6, 0.1], [-9.4, 139.9, 0.5], [-3, 140.4, 0.9], [2.6, 142.2, 1], [7, 145, 0.2]],
        [[-14.7, 134, 0.6], [-9.2, 136.8, 1], [-2.6, 138.6, 1.3], [3, 140.6, 0.9], [8.2, 142.6, 0.2]],
        [[-14.9, 129.6, 0.6], [-9, 132.6, 0.9], [-1.6, 136, 1.1], [4.6, 138, 0.7], [10, 139.4, 0.2]],
        [[-14.8, 125.4, 0.1], [-9, 128.6, 0.45], [-1, 132.8, 0.6], [6, 135.6, 0.3], [11.4, 136.8, 0.05]],
      ], { nu: 44, nv: 20, edge: 0.35, body: true });
      // the part that is folded down, up to its point over the shoulder
      loft(k, [
        [[12.8, 152.4, 0, 2.2], [8.8, 147, 1.5, 5.6], [3, 141.6, 1.9], [-4.6, 136, 1.4], [-14.8, 127, 0.4]],
        [[13, 152, 0, 2.3], [11.4, 145.6, 2, 6.2], [5.6, 139.6, 2.1], [-3.6, 133.8, 1.4], [-14.9, 126, 0.4]],
        [[13.2, 151.4, 0, 2.3], [13.6, 144.4, 1.6, 6.4], [9.4, 137.8, 1.5], [-1.6, 132.2, 1.1], [-15, 125, 0.3]],
        [[13.3, 150.8, 0, 2.1], [14.3, 141.2, 0.8, 7.4], [12.2, 136.9, 1], [0, 131.8, 0.55], [-15, 124.5, 0.2]],
      ], { nu: 52, nv: 18, edge: 0.32, body: true });
    },
  },
  // Hibiscus blouse: cream hibiscus and palm leaves, wrapped and tied at the waist
  hibiscus: {
    fine: false, shape: [nip({ from: 122, to: 106.2, k: 0.95 }), hem({ drop: 4, out: 0.8 })], grain: { straight: SPIN },
    print: { size: [(PI * 2 * SPIN) / 2, 32], px: 32, draw: hibiscusPrint },
    build(k) {
      caps(k, { t: -6.2, shift: (s) => (s < 0 ? [14.5, 9.5] : [0, 0]) }); rim(k, 0.15, [6.3, 123.6]);
      const onSheet = (p) => [atan2(p[0], p[2] + 0.8) * SPIN, p[1]];
      const row = (y0, y1, a) => [[-0.93 * (figure(y0, PI / 2) + 0.5), y0, 0.05], [-8, lerp(y0, y1, 0.22) + a * 0.6, 0.35], [-1, lerp(y0, y1, 0.5) + a, 0.6], [5, lerp(y0, y1, 0.82) + a * 0.4, 0.8], [8.6, y1, 1]];
      loft(k, [row(125.6, 114.8, 1.3), row(120, 114.2, 0.4), row(114.5, 113.6, -0.2), row(109, 113, -0.7), row(103.6, 112.4, -0.6)], { nu: 48, nv: 54, edge: 0.25, uv: onSheet, ripple: (u, v) => 0.36 * sin(v * PI * 10 + 1.5 * u + 0.8 * sin(v * 9)) * ease(u * 1.1) * (1 - 0.45 * ease((u - 0.75) * 4)) });
      loft(k, [[[8.4, 114.6, 0.9], [11, 114.4, 0.5], [12.6, 113.6, 0.35]], [[8.4, 113.4, 1], [11, 112.8, 0.55], [12.4, 112, 0.4]], [[8.4, 112.4, 0.9], [11, 111, 0.5], [12.2, 110.2, 0.35]]], { nu: 10, nv: 18, edge: 0.2, uv: onSheet, ripple: (u, v) => 0.2 * sin(v * PI * 6) });
      knot(k, 8.6, 113.6);
    },
  },
  // Slipstream top: black jersey, red racing insets, a front zip
  slipstream: {
    cloth: "jersey", finish: { wrinkle: 0.45 }, fine: false, shape: [highNeck(), hem({ drop: 4, out: 0.6 })],
    art: { half: 17, relief: 0.03, rough: 0.7, front(g) { for (const s of [1, -1]) { for (const f of [SEAM.dash, SEAM.wing]) draw.path(g, f.map(([x, y]) => [s * x, y]), null, 0, { close: true, fill: "#d3101c" }); } }, back(g) { for (const s of [1, -1]) draw.path(g, SEAM.wing.map(([x, y]) => [s * x, y]), null, 0, { close: true, fill: "#d3101c" }); } },
    build(k) {
      caps(k, { t: -4.4 }); const neck = stand(k, { height: 5.2 });
      k.both((s) => { for (const f of [SEAM.dash, SEAM.wing]) cordOn(k, spline([...f, f[0]], 110).map(([x, y]) => [s * x, y]), 0.08, { keep: (x, y) => y < 143 }); cordOn(k, spline(SEAM.sport.map(([x, y]) => [s * x, y]), 60), 0.09, { lift: 0 }); });
      zipper(k, neck);
    },
  },
  // Ripple top: black waves let into cream, a small turned collar
  ripple: {
    cloth: "wool", finish: { wrinkle: 0.4 }, fine: false, shape: [highNeck({ front: 143.2, collar: false }), hem({ drop: 4, out: 0.6 })],
    art: { half: 17, relief: 0.04, rough: 0.75, front(g) { for (const f of WAVES) draw.path(g, f, null, 0, { close: true, fill: "#171614" }); }, back(g) { for (const f of WAVES) draw.path(g, f, null, 0, { close: true, fill: "#171614" }); } },
    build(k) {
      caps(k, { t: -5 }); stand(k, { height: 2.3, lean: 0.35 });
      for (const f of WAVES) for (const behind of [false, true]) cordOn(k, spline([...f, f[0]], 200), 0.1, { behind, lift: 0.03, keep: (x, y) => y < 142.4 && abs(x) < (y > 127 ? 12.2 : 15.4) });
    },
  },
  // Axis high neck: technical nylon, raglan seams, a front zip
  axis: {
    cloth: "nylon", finish: { wrinkle: 0.55, rough: 0.6 }, fine: false, shape: [highNeck(), crinkle(), hem({ drop: 4, out: 0.6 })],
    print: { size: [2.4, 2.4], px: 100, draw(g, w, h) { g.fillStyle = "rgba(66,60,61,.55)"; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = "rgba(255,255,255,.05)"; g.fillRect(i * 0.4, 0, 0.05, h); g.fillRect(0, i * 0.4, w, 0.05); g.fillStyle = "rgba(0,0,0,.12)"; g.fillRect(i * 0.4 + 0.05, 0, 0.04, h); g.fillRect(0, i * 0.4 + 0.05, w, 0.04); } } },
    art: { half: 17, front(g) { for (const s of [1, -1]) cut(g, SEAM.axis.map(([x, y]) => [s * x, y]), { light: 0.09, dark: 0.7 }); }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y]), { light: 0.09, dark: 0.7 }); } },
    build(k) {
      caps(k, { t: -4.6, inset: (v) => 0.9 + 5.4 * ease(1 - abs(v) / 0.42) }); const neck = stand(k, { height: 5.8 });
      k.both((s) => { for (const d of [-0.3, 0.3]) cordOn(k, spline(SEAM.axis.map(([x, y]) => [s * (x + d), y]), 60), 0.09, { lift: 0 }); }); zipper(k, neck);
    },
  },
  // Noir square neck: black satin, eight panels
  noir: {
    cloth: "silk", finish: { wrinkle: 0.8, rough: 0.58, sheen: 0.55 }, fine: false, shape: [hem({ drop: 5.5, out: 1.4 })],
    art: { half: 17, front(g) { for (const s of [1, -1]) { cut(g, SEAM.noir.map(([x, y]) => [s * x, y]), { light: 0.1, dark: 0.7 }); cut(g, SEAM.noirSide.map(([x, y]) => [s * x, y]), { light: 0.1, dark: 0.7 }); } }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y]), { light: 0.1, dark: 0.7 }); } },
    build(k) { caps(k, { t: -3.6 }); k.both((s) => { for (const l of [SEAM.noir, SEAM.noirSide]) cordOn(k, spline(l.map(([x, y]) => [s * x + 0.1, y]), 70), 0.09, { lift: -0.01 }); }); rim(k, 0.1); },
  },
  // Leaf boat neck: sage poplin, princess seams
  leaf: {
    cloth: "silk", finish: { wrinkle: 0.38, rough: 0.56, spec: 0.7 }, fine: false, shape: [hem({ drop: 5, out: 1 })],
    art: { half: 17, front(g) { for (const s of [1, -1]) cut(g, SEAM.leaf.map(([x, y]) => [s * x, y])); }, back(g) { for (const s of [1, -1]) cut(g, SEAM.back.map(([x, y]) => [s * x, y])); } },
    build(k) { caps(k, { t: -4.4 }); rim(k, 0.17); },
  },
};

// ---- the lines of the cut (cm, right half) ------------------------------------------
const SEAM = {
  corset: [[6.4, 135.4], [7.9, 131], [7.2, 124], [5.4, 117], [4.8, 111], [5.6, 105], [6.3, 100.6]],
  corsetSide: [[14, 131.6], [13, 127.6], [11.6, 124], [9.6, 117], [8.8, 111], [9.6, 105], [10.6, 100.8]],
  back: [[9.6, 138], [8.6, 130], [6.2, 120], [5, 111], [5.4, 105], [5.8, 100.6]],
  vest: [[13.4, 133], [10.4, 128], [8.4, 122], [6.8, 115], [6.4, 110], [7.2, 104]],
  dart: [[7.8, 124.4], [6.9, 118], [6.4, 111], [6.7, 102.6]],
  dash: [[7.4, 145], [9.6, 143.8], [12.4, 140.2], [14.4, 135], [14.9, 129.6], [14.5, 125], [13.6, 129.6], [11.6, 134], [8.6, 138.2], [5.4, 142.2]],
  wing: [[14.8, 125], [12, 121.2], [7.4, 117.4], [6.1, 112], [5.4, 106], [4.8, 101.4], [7.2, 105.6], [10.8, 111.6], [13, 117.6]],
  sport: [[10.8, 134.6], [9.4, 128], [8, 122], [7.3, 117.6]],
  axis: [[14.6, 133.4], [13.4, 130.6], [11, 127.4], [8.6, 121], [7.2, 114], [7.2, 109], [8.4, 102]],
  noir: [[9, 131], [7.4, 126], [6, 119], [5.4, 112], [6, 106], [7.2, 100]],
  noirSide: [[13.8, 128], [12, 122], [10.2, 116], [9.4, 111], [10.4, 105], [11.6, 100.4]],
  leaf: [[13.4, 133.6], [11, 130.6], [8.4, 124.6], [7, 118], [6.4, 111], [6.9, 105], [7.8, 100.8]],
};
/** Ripple's black pieces, as closed outlines. */
const WAVES = [
  [[17, 147], [8.4, 146], [4.2, 142.6], [2.6, 138.4], [4.6, 134.4], [7.6, 130.4], [6.6, 126.4], [1, 122.8], [-5, 119], [-8, 113], [-9.4, 106], [-10.4, 100.8], [-2.4, 100.8], [-3.4, 106], [-2.4, 112], [2, 117], [8, 119.6], [13, 123.4], [17, 128]],
  [[-17, 143.6], [-10.6, 143.4], [-8.2, 140], [-7.9, 135.4], [-10.6, 131], [-12.3, 126], [-12.2, 119], [-11.3, 112], [-11.8, 106], [-13.6, 100.8], [-17, 100.8]],
  [[17, 119], [12.4, 116.4], [7, 113.4], [3.4, 109.4], [3.2, 105], [5, 100.8], [17, 100.8]],
];

// ---- the figure's own shape: radius from the middle line (0, -0.8), from the front (0) to the back (180 degrees), y 152 to 94
const ROUND = [[5.5, 5.3, 5, 4.6, 4.3, 4.1, 4, 3.9, 3.9], [5.3, 5.2, 5.1, 4.9, 4.6, 4.4, 4.2, 4.1, 4.1], [5.1, 5.2, 5.3, 5.4, 5.3, 5, 4.7, 4.5, 4.4], [5.5, 5.7, 6.3, 7.1, 7.5, 7, 6.1, 5.5, 5.3], [6.7, 7.3, 8.8, 11.1, 12.6, 11.1, 8.6, 7.2, 6.7],
  [7.9, 8.4, 10.4, 14.1, 15, 13.9, 10.1, 8.2, 7.7], [8.9, 9.6, 12.1, 15, 15.4, 15.3, 11.3, 8.9, 8.3], [9.7, 10.5, 13.3, 15.4, 15.4, 15.3, 12.1, 9.5, 8.7], [10, 11, 13.9, 15.6, 15.4, 15.3, 12.5, 9.7, 8.8], [10.2, 11.3, 14.5, 15.7, 15.3, 15.3, 12.6, 9.8, 8.8], [10.5, 11.7, 14.8, 15.8, 15.2, 15.2, 12.7, 9.8, 8.7],
  [10.7, 12.1, 15.3, 15.8, 15, 15.1, 12.4, 9.7, 8.6], [10.9, 12.4, 15.7, 15.7, 14.8, 14.7, 12.1, 9.4, 8.4], [11, 12.6, 15.7, 15.3, 14.5, 14.3, 11.7, 9.1, 8.1], [11.1, 12.5, 15.1, 14.6, 14, 13.5, 11, 8.4, 7.5], [11.1, 12.1, 13.8, 13.7, 13.3, 12.6, 10, 7.7, 6.8], [11, 11.8, 12.8, 13.1, 12.7, 11.7, 9.2, 7.1, 6.3],
  [10.9, 11.6, 12.4, 12.7, 12.3, 11, 8.7, 6.8, 6.1], [10.7, 11.4, 12.3, 12.5, 12, 10.6, 8.5, 6.6, 5.9], [10.6, 11.2, 12.2, 12.3, 11.8, 10.3, 8.3, 6.4, 5.8], [10.4, 11, 12, 12, 11.6, 10.2, 8.1, 6.3, 5.7], [10.2, 10.7, 11.7, 11.8, 11.6, 10.3, 8.1, 6.3, 5.7], [9.9, 10.4, 11.5, 11.8, 11.9, 10.7, 8.1, 6.3, 5.8],
  [9.8, 10.4, 11.4, 12, 12.5, 11.3, 8.3, 6.6, 6.1], [10.1, 10.7, 11.6, 12.5, 13.5, 12.2, 9.1, 7.3, 6.8], [10.3, 10.8, 11.9, 13.2, 14.5, 13.4, 10.2, 8.3, 7.8], [10.1, 10.6, 12.1, 13.9, 15.1, 14.6, 12.1, 9.8, 8.9], [9.8, 10.3, 12.1, 14.5, 15.8, 15.4, 13.6, 11.2, 10], [9.5, 10.1, 12.1, 15, 16.6, 16, 14.2, 11.9, 10.5], [9.3, 9.9, 12.2, 15.6, 17.3, 16.3, 14.5, 12.1, 10.5]];
const soft = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** The figure's radius at height y and angle a (radians, 0 = front). */
function figure(y, a) {
  const f = clamp((152 - y) / 2, 0, 28.999), i = floor(f), t = f - i, u = (abs(atan2(sin(a), cos(a))) / PI) * 8, j = min(7, floor(u)), s = u - j, R = (r) => { const q = ROUND[clamp(r, 0, 29)], at = (c) => q[c < 0 ? -c : c > 8 ? 16 - c : c]; return soft(at(j - 1), at(j), at(j + 1), at(j + 2), s); };
  return soft(R(i - 1), R(i), R(i + 1), R(i + 2), t);
}
/** The front of the figure at (x, y), `off` cm out from it. */
function onFigure(x, y, off = 0.8) {
  let a = atan2(x, 9), r = 9; for (let i = 0; i < 12; i++) { r = figure(y, a) + off; a = lerp(a, Math.asin(clamp(x / r, -0.985, 0.985)), 0.7); }
  const z = r * cos(a) - 0.8; return { p: [x, y, z], n: unit([sin(a), 0.12, cos(a)]) };
}
const polar = (p) => [hypot(p[0], p[2] + 0.8), atan2(p[0], p[2] + 0.8)];
const step = (x, a, b) => ease((x - a) / (b - a));

// ---- movers: the cloth itself ---------------------------------------------------------
/** A longer hem that falls over the hips: drop cm longer, out cm wider than the figure; tip = cm more at the middle of the front. */
function hem({ drop = 4, out = 0.6, tip = 0, from = 115 } = {}) {
  return (p) => {
    if (p[1] >= from) return p; const [r, a] = polar(p), q = clamp((from - p[1]) / (from - 106.1)), y = p[1] - (drop + tip * max(0, cos(a)) ** 3) * q ** 1.5;
    const wide = r + figure(y, a) - figure(p[1], a) + out * q * q + max(0, 106 - y) * 0.13; return [(p[0] / r) * wide, y, ((p[2] + 0.8) / r) * wide - 0.8];
  };
}
/** Takes the width in towards the figure between two heights (k = how far). */
function nip({ from = 122, to = 106, k = 0.8, off = 0.75 } = {}) {
  return (p) => { if (p[1] >= from) return p; const [r, a] = polar(p), w = k * step(p[1], from, lerp(from, to, 0.75)), q = lerp(r, min(r, figure(p[1], a) + off), w); return [(p[0] / r) * q, p[1], ((p[2] + 0.8) / r) * q - 0.8]; };
}
/** Soft folds lying across the front: [from [x, y], to [x, y], height, width] each. */
function folds(list) {
  return (p) => { if (p[2] < 0) return p; let h = 0; for (const [[x0, y0], [x1, y1], deep, wide] of list) { const dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy), t = ((p[0] - x0) * dx + (p[1] - y0) * dy) / (L * L), d = ((p[0] - x0) * dy - (p[1] - y0) * dx) / L + 1.2 * sin(t * PI); if (t > 0 && t < 1) h += deep * sin(PI * t) ** 0.8 * Math.exp(-((d / wide) ** 2)); }
    if (!h) return p; const [r] = polar(p), z = step(p[2], 0, 4); return add(p, [p[0] / r, 0, (p[2] + 0.8) / r], h * z); };
}
/** The small slack folds of a light technical cloth: they start at the zip and the seams and die away. */
function crinkle(deep = 0.2) {
  return (p) => { const [r, a] = polar(p); if (p[1] > 141 || r < 7) return p; const x = a * 11, y = p[1], w = 0.35 + 0.65 * (Math.exp(-((x / 3.4) ** 2)) + Math.exp(-(((abs(x) - 9) / 2.4) ** 2)) + step(y, 113, 106)), q = y + 0.9 * sin(x * 0.55 + 0.3 * y) + 0.5 * abs(x), h = max(0, sin(q * 1.35 + 1.1 * sin(x * 0.4 + 2))) ** 2 * (0.6 + 0.4 * sin(x * 0.9 + y * 0.5)) + 0.6 * max(0, sin(q * 0.8 - x * 0.7 + 1)) ** 3;
    return add(p, [p[0] / r, 0, (p[2] + 0.8) / r], deep * w * h * step(y, 141, 137)); };
}
/** The height of the garment's neckline by angle (radians), as built. */
function necklineOf(kit) {
  if (kit.neckAt) return kit.neckAt;
  kit.edge("neck"); const n = 96, bins = new Array(n).fill(Infinity), slot = (a) => ((round((a / (PI * 2)) * n) % n) + n) % n;
  for (const l of kit.loops) if (abs(l.c[0]) < 3 && l.c[1] > 136 && l.lo < 143 + (l.c[2] < 0 ? 3 : 0)) for (const q of l.pts) { const s = slot(polar(q.p)[1]); if (q.p[1] < bins[s]) bins[s] = q.p[1]; }
  for (let i = 0; i < n; i++) if (bins[i] === Infinity) { let d = 1; while (bins[(i + d) % n] === Infinity && bins[(i + n - d) % n] === Infinity && d < n) d++; bins[i] = min(bins[(i + d) % n], bins[(i + n - d) % n]); }
  const even = bins.map((v, i) => (bins[(i + n - 1) % n] + 2 * v + bins[(i + 1) % n]) / 4);
  return (kit.neckAt = (a) => { const x = (((a / (PI * 2)) * n) % n + n) % n, i = floor(x), t = x - i; return lerp(even[i % n], even[(i + 1) % n], t); });
}
/** Where a high neck begins: the foot of the figure's own neck. */
const foot = (a, front) => { const c = cos(a), s = abs(sin(a)); return lerp(c > 0 ? front : 145.2, 146.7, s ** (c > 0 ? 1.7 : 2)); };
/** Carries a round neckline up to the foot of the neck; a stand-up collar that was built on it is folded away under the new one. */
function highNeck({ front = 142.8, collar = true } = {}) {
  return (p, kit) => {
    if (p[1] < 126) return p; const [r, a] = polar(p); if (r > 14.5) return p; const at = necklineOf(kit)(a), to = foot(a, front);
    if (collar && p[1] > at + 0.35 && r < 11.5) { const h = p[1] - at, y = to - 0.05 - 0.09 * h, q = figure(y, a) + 0.1 + 0.03 * (r - figure(min(p[1], 151), a)) + 0.012 * h; return [sin(a) * q, y, cos(a) * q - 0.8]; }
    const w = step(p[1], at - 8, at) * (1 - step(r, 11, 14.5)), y = p[1] + (to - at) * w, q = r + figure(y, a) - figure(p[1], a); return [sin(a) * q, y, cos(a) * q - 0.8];
  };
}
/** The waistcoat's hem: two points with a gap between them, longer than the sides. */
function points() {
  const fall = hem({ drop: 2.6, out: 0.5 });
  return (p) => { let q = p; if (p[2] > 2 && p[1] < 112) { const x = abs(p[0]), was = 106.2 - 4 * clamp(1 - x / 5.8), to = 106.2 - 4.4 * clamp(x < 3 ? 0.32 + (0.68 * x) / 3 : 1 - (x - 3) / 5), w = clamp((112 - p[1]) / (112 - was)); q = [p[0], p[1] + (to - was) * w, p[2]]; } const y = max(q[1], 106.1), f = fall([q[0], y, q[2]]), a = polar(q)[1]; if (q[1] >= 106.1) return f; const [r] = polar(f), y2 = f[1] - (106.1 - q[1]), k = r + figure(y2, a) - figure(f[1], a) + 0.05; return [sin(a) * k, y2, cos(a) * k - 0.8]; };
}

// ---- placing cloth on the body -----------------------------------------------------------
/** Any point on the front: on the garment, or on the figure where the garment ends. */
const place = (k, x, y, off) => { const q = k.front(x, y), f = onFigure(x, y); return q && q.p[2] > f.p[2] - 1.5 ? q : { p: f.p, n: f.n, off }; };
/** The front of the figure, a finger's thickness out, and never under the garment: for cloth that lies partly beyond its edge. */
const over = (k, x, y) => { const f = onFigure(x, y, 1), q = k.front(x, y); if (q && q.p[2] + 0.12 > f.p[2]) f.p[2] = q.p[2] + 0.12; return f; };
const spread = (g, u, m) => { const f = clamp(u) * (m - 1), i = min(m - 2, floor(f)); return [i, f - i]; };
/** Cloth over the front, from a net of control points [x, y, lift, z?] (z: a free place, off the body). ripple(u, v): cm of folds. */
function loft(k, ctrl, { nu = 24, nv = 12, mat = "cloth", edge = 0, uv = null, ripple = null, body = false } = {}) {
  const R = ctrl.length, C = ctrl[0].length, rows = [], outs = [], at = (i, j, c) => { const q = ctrl[clamp(i, 0, R - 1)][clamp(j, 0, C - 1)]; return c === 3 ? (q[3] === undefined ? 0 : 1) : c === 4 ? q[3] ?? 0 : q[c] ?? 0; };
  const S = Array.from({ length: R }, (_, i) => ctrl[i]);
  for (let i = 0; i <= nv; i++) { const [a, t] = spread(null, i / nv, R), row = [], out = []; for (let j = 0; j <= nu; j++) {
    const [b, s] = spread(null, j / nu, C), V = [0, 1, 2, 3, 4].map((c) => { const line = (r) => soft(at(r, b - 1, c), at(r, b, c), at(r, b + 1, c), at(r, b + 2, c), s); return soft(line(a - 1), line(a), line(a + 1), line(a + 2), t); });
    const free = clamp(V[3]), d = min(i, nv - i) / nv, e = edge && min(i, nv - i) === 0 ? 0.2 : 1, h = max(0.05, V[2] * e + (ripple ? ripple(j / nu, i / nv) : 0)), q = body ? over(k, V[0], V[1]) : place(k, V[0], V[1]); let p = add(q.p, q.n, h);
    if (free > 0.001) p = mix(p, [V[0], V[1], V[4] / free], free); row.push(p); out.push(q.n); } rows.push(row); outs.push(out); }
  // the edges are turned under, so the cloth has a thickness
  if (edge) for (const [i, j] of [[0, 1], [nv, nv - 1]]) { const from = rows[i], to = rows[j], under = from.map((p, c) => add(add(p, unit(sub(to[c], p)), 0.5), outs[i][c], -edge * 0.5)); if (i) { rows.push(under); outs.push(outs[nv]); } else { rows.unshift(under); outs.unshift(outs[0]); } if (!i) { /* the last row has moved down by one */ rows.first = 1; } if (i === 0) break; }
  k.net(rows, mat, { out: outs, uv: (i, j) => (uv ? uv(rows[i][min(j, rows[i].length - 1)]) : [rows[i][min(j, rows[i].length - 1)][0], rows[i][min(j, rows[i].length - 1)][1]]) });
  return rows;
}
const spline = (pts, n) => { const m = pts.length, out = []; for (let i = 0; i <= n; i++) { const [b, s] = spread(null, i / n, m); out.push([0, 1].map((c) => soft((pts[b - 1] || pts[b])[c], pts[b][c], pts[b + 1][c], (pts[b + 2] || pts[b + 1])[c], s))); } return out; };

/** Runs fn and gives everything it adds in the garment's cloth one spot of the print, so a narrow edge has one colour. */
function plainly(k, spot, fn) { const b = k.bucket("cloth"), from = b.uv.length; fn(); if (spot) for (let i = from; i < b.uv.length; i += 2) { b.uv[i] = spot[0] + b.uv[i] * 0.004; b.uv[i + 1] = spot[1] + b.uv[i + 1] * 0.004; } }
/** A fine cord of the cloth along [x, y] points on the front (or back), only where there is cloth under it. */
function cordOn(k, pts, r = 0.09, { lift = 0.02, behind = false, keep = null } = {}) {
  let run = []; const end = () => { if (run.length > 3) k.cord(smooth(run, 1), r, "cloth", { lift, sides: 6 }); run = []; };
  for (const [x, y] of pts) { const q = (!keep || keep(x, y)) && (behind ? k.back(x, y) : k.front(x, y)); if (!q || abs(q.n[2]) < 0.12) { end(); continue; } if (run.length && hypot(...sub(q.p, run[run.length - 1].p)) > 1.6) end(); run.push(q); } end();
}
/** How far forward a tail hangs at (x, y): clear of the garment, and of the hips below it. */
const clear = (k, x, y, off = 0.4) => { const q = y > k.bottom ? k.front(x, y) : null; return (q ? q.p[2] : onFigure(x, y, 1.9 + max(0, k.bottom - y) * 0.05).p[2]) + off; };
/** The neckline as a clean path. */
function neckline(k) {
  k.edge("neck"); const l = k.loops.filter((q) => abs(q.c[0]) < 3 && q.c[1] > 136 && q.lo > 116).sort((a, b) => b.len - a.len)[0]; if (!l) return [];
  return smooth(resample(l.pts, max(60, round(l.len / 0.7)), true).map((q) => ({ p: q.p, n: unit(sub(q.p, [q.p[0] * 0.35, q.p[1] - 1.5, -0.8])) })), 2, true);
}
/** A bound neckline: a strip of the cloth, `wide` cm, folded over the edge and lying on the garment. */
function binding(k, wide = 0.9, lift = 0.16, inner = 0) {
  const path = smooth(neckline(k), 5, true); if (!path.length) return; const n = path.length, c = [0, 1, 2].map((i) => path.reduce((s, q) => s + q.p[i], 0) / n), rows = [], outs = [];
  for (const [w, h] of [[-0.12, -0.35], [-0.2, 0.02], [-0.08, lift], [wide * 0.5, lift * 1.15], [wide, lift], [wide + 0.06, -0.08]]) { const row = []; for (let j = 0; j < n; j++) {
    const q = path[j], T = unit(sub(path[(j + 1) % n].p, path[(j + n - 1) % n].p)); let s = unit(cross(q.n, T)); if (dot(s, sub(q.p, c)) < 0) s = s.map((v) => -v); const fore = step(q.p[2], 1.5, 5), slim = w > 0 ? lerp(0.28, 1, fore) : 1; let p = add(q.p, s, w * slim - (w < 0 ? inner * fore * (q.p[1] < 125 ? 1.35 : 1) : 0)), m = q.n; const g = w > 0 && p[2] > 3 && k.front(p[0], p[1]); if (g && hypot(...sub(g.p, p)) < 1) { p = g.p; m = g.n; } row.push(add(p, m, h)); } rows.push(smooth(row.map((p) => ({ p, n: [0, 0, 1] })), 1, true).map((q) => q.p)); outs.push(path.map((q) => q.n)); }
  k.net(rows, "cloth", { wrap: true, out: outs, uv: (i, j) => [j * 0.7, i * 0.3] });
}
/** A narrow turned edge along the neckline. */
const rim = (k, r = 0.13, spot = null) => { const path = neckline(k); if (path.length) plainly(k, spot, () => k.cord(path, r, "cloth", { closed: true, lift: r * 0.1, sides: 8 })); };

// ---- cap sleeves ----------------------------------------------------------------------------
const ARM = { o: [20, 132, -1], out: [0.866, 0.5, 0], down: [0.5, -0.866, 0], t0: -14, R: [[0.6, 0.6, 0.6, 0.6, 0.6], [4, 2.6, 2.3, 2.5, 3.6], [5.2, 4.7, 4.8, 4.5, 4.4], [5.1, 5.5, 5.6, 5.3, 4.8], [5.1, 5.8, 6, 5.6, 4.8], [5.1, 5.8, 6, 5.6, 4.8], [5.1, 5.6, 5.8, 5.4, 4.8], [5, 5.6, 5.7, 5.3, 4.7], [5, 5.5, 5.7, 5.3, 4.7], [5, 5.5, 5.6, 5.2, 4.7]] };
const armRound = (deg, t) => { const f = clamp((t - ARM.t0) / 2, 0, 8.999), i = floor(f), u = clamp(deg / 45, 0, 3.999), j = floor(u), g = (r) => lerp(ARM.R[r][j], ARM.R[r][j + 1], u - j); return lerp(g(i), g(i + 1), f - i); };
const armPoint = (deg, t, r) => { const a = (deg * PI) / 180; return add(add(add(ARM.o, ARM.down, t), ARM.out, sin(a) * r), [0, 0, 1], cos(a) * r); };
/**
 * A cap sleeve, set in a finger's width inside the armhole and lying over the shoulder; below, it narrows to a facing.
 * t: how far down the arm it reaches; ease: how far off the arm; inset: cm (or a function of -1..1 round the armhole, 0 = the top).
 * puff, folds, depth, gather: for a gathered one.
 */
function caps(k, { t = -5, ease: off = 0.55, inset = (v) => lerp(1.9, 0.6, step(abs(v), 0.45, 0.9)), puff = 0, folds: count = 0, depth = 0, gather = 0, low = 0.2, grown = 0, shift = null, mat = "cloth", rows: n = 11, cols = 88 } = {}) {
  if (k.sleeved) return; // (sleeves are worn: they start at the armhole)
  const P = k.surface.P, I = k.surface.I, IN = typeof inset === "function" ? inset : () => inset;
  for (const s of [1, -1]) {
    const loop = k.edge(s > 0 ? "armRight" : "armLeft", { smoothing: 3 }); if (loop.length < 12) continue;
    const pts = loop.map((q) => [q.p[0] * s, q.p[1], q.p[2]]), c = [0, 1, 2].map((i) => pts.reduce((m, q) => m + q[i], 0) / pts.length), cy = c[1] - 1, cz = c[2];
    // the edge's x by angle, evened out
    const bins = Array.from({ length: 36 }, () => []); for (const q of pts) bins[(round((atan2(q[2] - cz, q[1] - cy) / (PI * 2)) * 36) + 36) % 36].push(q[0]);
    let ex = bins.map((b) => (b.length ? b.reduce((a, v) => a + v, 0) / b.length : null)); ex = ex.map((v, i) => v ?? ex[(i + 1) % 36] ?? ex[(i + 35) % 36] ?? 14); for (let i = 0; i < 3; i++) ex = ex.map((v, j) => (ex[(j + 35) % 36] + v + ex[(j + 1) % 36]) / 3);
    const X = (a) => { const f = (((a / (PI * 2)) * 36) % 36 + 36) % 36, i = floor(f); return lerp(ex[i % 36], ex[(i + 1) % 36], f - i); };
    const tris = []; for (let i = 0; i < I.length; i += 3) if (P[3 * I[i]] * s > 6 && P[3 * I[i] + 1] > 118) tris.push(i);
    const hit = (o, d) => { let far = -1, n0 = null; for (const i of tris) { const A = k.surface.at(I[i]), e1 = sub(k.surface.at(I[i + 1]), A), e2 = sub(k.surface.at(I[i + 2]), A), h = cross(d, e2), q = dot(e1, h); if (abs(q) < 1e-9) continue; const w = sub(o, A), u = dot(w, h) / q; if (u < 0 || u > 1) continue; const g = cross(w, e1), v = dot(d, g) / q; if (v < 0 || u + v > 1) continue; const l = dot(e2, g) / q; if (l > far) { far = l; n0 = unit(cross(e1, e2)); } } return far < 0 ? null : { p: add(o, d, far), n: dot(n0, d) < 0 ? n0.map((v) => -v) : n0 }; };
    const seam = []; for (let j = 0; j < cols; j++) { const a = (j / cols) * PI * 2, v = a > PI ? a / PI - 2 : a / PI, d = [0, cos(a), sin(a)], q = hit([s * (X(a) - IN(v)), cy, cz], d); seam.push(q || (seam.length ? seam[seam.length - 1] : { p: [s * 13, 143, 0], n: [0, 1, 0] })); }
    const S = smooth(seam, 3, true).map((q) => ({ p: [q.p[0] * s, q.p[1], q.p[2]], n: [q.n[0] * s, q.n[1], q.n[2]] })), grid = [], outs = [], uvs = [], gat = []; let run = 0; const arc = S.map((q, j) => (run += j ? hypot(...sub(q.p, S[j - 1].p)) : 0));
    for (let i = 0; i < n + 3; i++) { grid.push([]); outs.push([]); uvs.push([]); gat.push([]); }
    for (let j = 0; j < cols; j++) {
      const a = (j / cols) * PI * 2, v = a > PI ? a / PI - 2 : a / PI, { p: A, n: N } = S[j], w = 1 - step(abs(v), 0.42, 0.82), deg = 90 - 180 * v, tt = lerp(t, t + 2.6, clamp(abs(v) * 2) ** 1.5), side = unit(add([1, 0, 0], N, -N[0])), o = off * (1 + 0.25 * puff);
      const H = mix(add(add(A, side, IN(v) + low), N, 0.12), armPoint(clamp(deg, -25, 205), tt, armRound(clamp(deg, 0, 180), tt) + o + 0.25), w), L = hypot(...sub(H, A)), d2 = unit(mix(side, ARM.down, w)), c1 = add(A, side, L * 0.42), c2 = add(H, d2, -L * 0.3);
      const point = (q) => {
        const m = 1 - q; let p = [0, 1, 2].map((x) => m * m * m * A[x] + 3 * m * m * q * c1[x] + 3 * m * q * q * c2[x] + q * q * q * H[x]); p = add(p, N, 0.2 * (1 - q * 0.5));
        const d = sub(p, ARM.o), tq = dot(d, ARM.down), x = dot(d, ARM.out), r = hypot(x, d[2]), g = (atan2(x, d[2]) * 180) / PI; let out = r; if (tq > -13.5 && g > -20 && x > -3.2) out = max(r, armRound(clamp(g, 0, 180), tq) + o * min(1, 0.35 + q)); if (out > r) p = add(p, add(ARM.out.map((z) => (z * x) / r), [0, 0, 1], d[2] / r), (out - r) * step(x, -3.2, -1));
        if (puff) { const b = sin(PI * clamp(q * 1.02) ** 0.8) ** 0.75 * w, f = cos(a * count * 1 + 0.9 * sin(3 * a) + 0.7 * sin(5 * a + 1)) + 0.35 * cos(a * (2 * count - 3) + 1), nn = unit(add(N, unit(sub(p, add(ARM.o, ARM.down, tq))), q)); p = add(p, nn, puff * b + depth * f * min(1, q * 7) * (1 - q) ** 1.6 * w); }
        return p; };
      const m = n - 2, Q = (i) => (max(0, i - 1) / m) ** 1.15; let last = null; for (let i = 0; i < n; i++) { const p = i ? point(Q(i)) : add(add(A, N, -0.25), side, 0.06); grid[i][j] = p; last = p; }
      const nn = unit(sub(last, add(add(ARM.o, ARM.down, dot(sub(last, ARM.o), ARM.down)), [-6, 0, 0], 1 - w))), back = unit(sub(grid[n - 2][j], last));
      grid[n][j] = add(add(last, nn, -0.1), back, -0.03); grid[n + 1][j] = add(add(last, nn, -0.17), back, 0.12); grid[n + 2][j] = add(add(last, nn, -0.2), back, min(0.9, L * 0.5));
      const u0 = 12 * sin(a / 2) * (a > PI ? -1 : 1) * (a > PI ? 1 : 1), y0 = (A[1] - S[0].p[1]) * 0.9;
      for (let i = 0; i < n + 3; i++) { const q = i < n ? Q(i) : 1; const [du, dv] = shift ? shift(s) : [0, 0]; uvs[i][j] = grown ? [s * (grown + q * L), A[1]] : [s * u0 * (1 - 0.12 * q * w) + du, y0 - q * L + dv]; outs[i][j] = i < n ? nn.map((x, c) => (c ? x : x * s)) : [0, 0, 0]; gat[i][j] = [arc[j] * 1.7, q * L, gather * w * (1 - q) ** 1.8]; }
    }
    // on the underside the pattern would run back to its start: the join is hidden there
    for (const r of [...grid]) r.push(r[0]); for (const r of outs) r.push(r[0]); for (const r of gat) r.push([run * 1.7, r[0][1], r[0][2]]); for (const r of uvs) r.push([r[0][0], r[0][1]]);
    const turnAt = cols / 2, cutRow = (r) => [...r.slice(turnAt, cols), ...r.slice(0, turnAt + 1)];
    const G = grid.map((r) => cutRow(r).map((p) => [p[0] * s, p[1], p[2]])), O = outs.map(cutRow), U = uvs.map((r) => { const q = cutRow(r); const [du] = shift ? shift(s) : [0]; q[0] = [2 * du - q[q.length - 1][0], q[q.length - 1][1]]; return q; }), T = gat.map(cutRow);
    k.net(G, mat, { out: O, uv: (i, j) => U[i][j], gather: gather ? (i, j) => T[i][j] : null });
  }
}

// ---- collars and zips ------------------------------------------------------------------------
/** A stand-up collar round the foot of the neck, double cloth with a rolled top edge. Returns the line down its front. */
function stand(k, { height = 5.4, front = 142.8, lean = 0.6, cols = 96 } = {}) {
  const rows = [], outs = [], m = 9, F = [], on = Array.from({ length: cols }, (_, j) => { const a = (j / cols) * PI * 2, y = foot(a, front) - 0.55, q = k.around((a * 180) / PI, y); return q ? polar(q.p)[0] - figure(y, a) : 0.8; }), ease3 = (v) => { for (let i = 0; i < 3; i++) v = v.map((x, j) => (v[(j + cols - 1) % cols] + 2 * x + v[(j + 1) % cols]) / 4); return v; }, off = ease3(on), under = (a) => off[((round((a / (PI * 2)) * cols) % cols) + cols) % cols];
  const at = (a, h, inner) => { const y0 = foot(a, front) - 0.4, up = height * (1 - 0.1 * (1 - cos(a)) * 0.5 * 0) * lerp(1, 0.82, abs(sin(a)) * 0.5), y = y0 + up * h, base = figure(y0, a) + under(a) + 0.13, top = max(figure(min(150.5, y0 + up), a), figure(min(150, y0 + up * 0.6), a)) + 0.95 + lean * 0.4, r = lerp(base, top, max(0, h) ** 0.75) - inner; return [sin(a) * r, y, cos(a) * r - 0.8]; };
  const list = [[-0.05, 0.45], [-0.02, 0.06], [0, 0], ...Array.from({ length: m }, (_, i) => [(i + 1) / m, 0]), [1.03, 0.1], [1.03, 0.24], [0.99, 0.32], [0.7, 0.34], [0.35, 0.34], [0.1, 0.3]];
  for (const [h, d] of list) { const row = [], out = []; for (let j = 0; j < cols; j++) { const a = (j / cols) * PI * 2; row.push(at(a, h, d)); out.push([sin(a), 0.1, cos(a)]); } rows.push(row); outs.push(out); }
  k.net(rows, "cloth", { wrap: true, out: outs, uv: (i, j) => [(j / cols) * 46, rows[i][0][1]] });
  for (let i = m; i >= 0; i--) F.push({ p: at(0, i / m, 0), n: unit([0, 0.25, 1]) }); return F;
}
/** A metal zip from the top of the collar to the hem, between two topstitched edges. */
function zipper(k, neck) {
  const low = k.bottom + 0.5, y1 = neck.length ? neck[neck.length - 1].p[1] - 0.6 : 140, body = k.line([[0, y1], [0, low]], { step: 0.5 }), path = resample(smooth([...neck, ...body.map((q) => ({ p: add(q.p, q.n, 0.05), n: q.n }))], 3), 110), L = path.reduce((s, q, i) => s + (i ? hypot(...sub(q.p, path[i - 1].p)) : 0), 0);
  for (const s of [1, -1]) { k.band(path, s * 0.42, { color: "#1b1c1f", rough: 0.8 }, { lift: 0.1 }); k.band(path.map((q) => ({ p: add(q.p, [1, 0, 0], s * 0.4), n: q.n })), s * 0.95, "cloth", { lift: 0.17, rows: 4 }); k.cord(path.map((q) => ({ p: add(q.p, [1, 0, 0], s * 0.41), n: q.n })), 0.08, "cloth", { lift: 0.15, sides: 6 }); }
  const fine = resample(path, round(L / 0.25)); fine.forEach((q, i) => { const s = i & 1 ? 1 : -1, x = (d) => ({ p: add(q.p, [1, 0, 0], d), n: q.n }); k.cord([x(s * 0.3), x(-s * 0.08)], 0.1, STEEL, { lift: 0.16, sides: 5 }); });
  // the slider and its pull
  const a = path[2], T = unit(sub(path[8].p, a.p)), at = (d, x, h) => add(add(add(a.p, T, d), [1, 0, 0], x), a.n, h), plate = (d0, d1, w0, w1, h, thick) => { const n = 10; k.net([[0, 0], [0.8, 0], [1, 0.4], [1, 1]].map(([r, z]) => Array.from({ length: n * 2 }, (_, j) => { const t = (j / (n * 2)) * PI * 2, cx = Math.sign(cos(t)) * abs(cos(t)) ** 0.45, sy = Math.sign(sin(t)) * abs(sin(t)) ** 0.45, d = lerp(d0, d1, 0.5 + 0.5 * sy * r); return at(d, cx * r * lerp(w0, w1, 0.5 + 0.5 * sy), h - z * thick); })), STEEL, { wrap: true, out: a.n }); };
  plate(-0.1, 1.1, 0.42, 0.3, 0.42, 0.3); plate(0.75, 2.9, 0.2, 0.3, 0.6, 0.13); k.cord([{ p: at(0.35, 0, 0.42), n: a.n }, { p: at(0.6, 0, 0.62), n: a.n }, { p: at(0.95, 0, 0.6), n: a.n }], 0.1, STEEL, { lift: 0, sides: 6 });
}

// ---- closures -----------------------------------------------------------------------------------
/** A horn button: brown, with a darker streak, a rim and four holes. */
function horn(k, q, r) { if (!q) return; q = { p: add(q.p, q.n, 0.3), n: q.n }; k.button(q, r, { color: "#6b4122", rough: 0.28, coat: 0.6 }, { dome: 0.36 }); k.button(q, r * 0.66, { color: "#a8713c", rough: 0.3, coat: 0.6 }, { dome: 0.3, rim: false, holes: 4, lift: 0.1 }); }
/** Flat ribbon crossed through eyelets, tied in a bow at the waist. */
function ribbonLacing(k, y1, y0, half, rows) {
  const at = (i, s) => [s * half * lerp(1, 0.92, i / (rows - 1)), lerp(y1, y0, i / (rows - 1))], hole = { color: "#8d6a5e", metal: 0.5, rough: 0.4 };
  k.both((s) => { for (const [d, r] of [[1.05, 0.09], [-1.15, 0.13]]) cordOn(k, spline([[s * (half + d), y1 + 2.4 + d * 1.2], [s * (half * 0.95 + d), y0 - 8]], 60), r, { lift: 0 }); });
  cordOn(k, spline([[0, y1 + 2.6], [0, y0 - 9]], 60), 0.07, { lift: 0 });
  const flat = (a, b, h) => { const n = 12, path = Array.from({ length: n + 1 }, (_, i) => { const u = i / n, x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u), q = place(k, x, y); return { p: add(q.p, q.n, 0.1 + h * sin(PI * u) ** 0.6), n: q.n }; }), T = unit(sub(path[n].p, path[0].p)); const w = 0.4; k.net([-1, -0.92, 0, 0.92, 1].map((v) => path.map((q) => { const s = unit(cross(q.n, T)); return add(add(q.p, s, v * w), q.n, abs(v) === 1 ? -0.05 : 0.02); })), "cloth", { out: path.map((q) => q.n), uv: (i, j) => [i * 0.2, j * 0.6] }); };
  for (let i = 0; i < rows; i++) for (const s of [1, -1]) { const q = k.front(...at(i, s)); if (q) k.button(q, 0.42, hole, { dome: 0.25, lift: 0.02 }); if (i < rows - 1) flat(at(i, s), at(i + 1, -s), s > 0 ? 0.42 : 0.24); }
  const c = k.front(0, y0 - 0.4); if (!c) return; tieBow(k, add(c.p, c.n, 0.45), c.n);
}
/** A bow of flat ribbon with long tails that hang free over the skirt. */
function tieBow(k, c, n, { size = 4.7, tail = 11.5, width = 0.55 } = {}) {
  const P = (x, y, z) => [c[0] + x, c[1] + y, c[2] + z];
  for (const s of [1, -1]) {
    // a loop: an open drop of ribbon, hanging a little
    const loop = [], m = 30, tilt = -0.46, L = (t) => { const x = size * (0.5 - 0.5 * cos(t * PI * 2)), y = 1.75 * sin(t * PI * 2) * max(0, sin(t * PI)) ** 1.2; return [x * cos(tilt) - y * sin(tilt), x * sin(tilt) + y * cos(tilt)]; };
    for (let i = 0; i <= m; i++) { const t = i / m, [x, y] = L(t), [a, b] = [L(t - 0.01), L(t + 0.01)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = width * (0.7 + 0.35 * sin(PI * t)); loop.push([-1, -0.5, 0, 0.5, 1].map((v) => P(s * (x + nx * v * w * 0.62), y + ny * v * w * 0.62, 0.55 + 0.35 * sin(PI * t) - v * w * 0.75 + 0.06 * cos(v * 3)))); }
    k.net(loop, "cloth", { uv: (i, j) => [i * 0.4, j * 0.3] });
    const tails = [], q = 18; let far = 0; for (let i = 0; i <= q; i++) { const v = i / q, x = s * (0.12 + 1.25 * v ** 0.75 + 0.3 * sin(v * 5.5)), y = -tail * (s > 0 ? 1 : 0.93) * v; far = max(far, clear(k, c[0] + x, c[1] + y, 0.3) - c[2]); tails.push([-1, -0.33, 0.33, 1].map((e) => P(x + e * width * (0.6 + 0.4 * v), y - (i === q ? 0.5 * (0.5 + 0.5 * e * s) : 0), max(0.1, far) + 0.14 * sin(v * 9 + s) * v + e * 0.14 * sin(v * 6 + s)))); }
    k.net(tails, "cloth", { out: n, uv: (i, j) => [j * 0.5, i * 0.7] });
  }
  k.net(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return [-1, -0.5, 0, 0.5, 1].map((v) => P(v * 0.5 * (1 - 0.15 * sin(a)), cos(a) * 0.62, sin(a) * 0.95 * (1 - 0.2 * v * v))); }), "cloth", { out: n, uv: (i, j) => [j * 0.3, i * 0.3] });
}
/** The blouse's knot: a wrapped knot, a small loop and two leaf-shaped tails. */
function knot(k, x, y) {
  const q = place(k, x, y), c = add(q.p, q.n, 1), n = unit([q.n[0], 0, q.n[2]]), X = unit(cross([0, 1, 0], n)), P = (a, b, z) => add(add(add(c, X, a), [0, 1, 0], b), n, z), uv = (p) => [atan2(p[0], p[2] + 0.8) * SPIN, p[1]];
  const leaf = (a, len, wide, lean, ph, du = 0) => { const rows = [], m = 22; let far = 0; for (let i = 0; i <= m; i++) { const v = i / m, w = wide * (0.2 + 0.8 * sin(PI * clamp(v * 0.86 + 0.09)) ** 0.9) * (v > 0.75 ? (1 - v) / 0.25 * 0.98 + 0.02 : 1) , cx = a * (0.3 + lean * v ** 0.8), at = P(cx, -0.4 - len * v, 0); far = max(far, (clear(k, at[0], at[1], 0.55) - at[2]) / max(0.5, n[2])); const z = max(0.25 + 0.55 * sin(v * 3.4), far) + 0.35 * v; rows.push([-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((e) => P(cx + e * w, -0.4 - len * v, z - 0.55 * w * e * e + 0.22 * sin(e * 5 + ph) * (1 - v * 0.6)))); } k.net(rows, "cloth", { out: n, uv: (i, j) => { const p = rows[i][j]; return [uv(p)[0] + du, p[1]]; } }); };
  leaf(-1, 19.5, 2, 2.6, 0.4, 1.2); leaf(1, 17.6, 2.2, 3.4, 2, -5);
  for (const [s, L, up] of [[1, 2.7, 0.9], [-1, 2.2, 1.3]]) { const loop = [], m = 16; for (let i = 0; i <= m; i++) { const a = (i / m) * PI * 2, o = 0.5 - 0.5 * cos(a); loop.push([-1, -0.5, 0, 0.5, 1].map((v) => P(s * L * o, up * o + v * (0.5 + 0.55 * o), 0.35 + 0.6 * sin(a) * (0.4 + o) + 0.1 * cos(v * 6)))); } k.net(loop, "cloth", { uv: (i, j) => uv(loop[i][j]) }); }
  k.net(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI; return Array.from({ length: 9 }, (_, j) => { const v = j / 4 - 1; return P(v * 0.95 * (1 - 0.1 * sin(a)) + 0.12 * cos(a), cos(a) * 1.15 + 0.25 * v, sin(a) * (1.25 - 0.35 * v * v + 0.09 * cos(v * 11))); }); }), "cloth", { out: n, uv: (i, j) => [i * 0.3, 100 + j * 0.3] });
}

// ---- drawing ----------------------------------------------------------------------------------------
/** A seam of the cut: a fine groove with the light on its edge. */
function cut(g, pts, { light = 0.34, dark = 0.55 } = {}) {
  const P = spline(pts, 90), off = (d) => P.map(([x, y]) => [x + d, y]);
  draw.path(g, off(0.13), `rgba(255,255,255,${light})`, 0.1); draw.path(g, P, `rgba(0,0,0,${dark * 0.3})`, 0.26); draw.path(g, P, `rgba(0,0,0,${dark})`, 0.085);
}
const shade = (g, x, y1, y0, w) => { for (let y = y0; y < y1; y += 0.25) { const u = (y - y0) / (y1 - y0), e = ease(u * 6) * ease((1 - u) * 6); const q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(0.3, `rgba(0,0,0,${0.3 * e})`); q.addColorStop(0.7, `rgba(0,0,0,${0.3 * e})`); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - w, y, 2 * w, 0.25); } };
/** Draws a motif so that it runs on over the edges of a repeat. */
function tiles(g, w, h, fn) { for (const x of [-w, 0, w]) for (const y of [-h, 0, h]) { g.save(); g.translate(x, y); fn(); g.restore(); } }
/** One long petal, narrow at the heart and round at its end, with a rim of the ground round it. */
function petal(g, x, y, R, a, fill, ground) {
  const half = (r) => R * (r > 0.745 ? Math.sqrt(max(0, 0.255 ** 2 - (r - 0.745) ** 2)) : 0.012 + 0.243 * sin(clamp((r - 0.2) / 0.545) * PI * 0.5) ** 1.25), P = Array.from({ length: 41 }, (_, i) => { const r = 0.2 + 0.8 * (1 - (1 - i / 40) ** 1.6); return [r, half(r)]; });
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); P.forEach(([r, h], i) => (i ? g.lineTo(r * R, h) : g.moveTo(r * R, h))); [...P].reverse().forEach(([r, h]) => g.lineTo(r * R, -h)); g.closePath(); if (ground) { g.strokeStyle = ground; g.lineWidth = R * 0.06; g.stroke(); } g.fillStyle = fill; g.fill(); g.restore();
}
/** Hibiscus flowers and palm leaves in cream, with the ground showing through as their veins. */
function hibiscusPrint(g, w, h, base) {
  const CREAM = "#f2dfba", DEEP = "#e2bf8c", INK = base, at = (x, y) => [(x * 12) / 13, h - (((y % h) + h) % h)];
  const flower = (x, y, R, turn) => { const [cx, cy] = at(x, y); tiles(g, w, h, () => {
    for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * PI * 2, e = draw.petal(cx, cy, R, a, 1.42, { ruffle: 0.05, seed: i + R }); draw.path(g, e, INK, 0.16, { close: true, fill: CREAM });
      for (let j = -5; j <= 5; j++) { const t = a + j * 0.105, l = R * (0.62 + 0.24 * ((j * 7 + i * 3 + 20) % 3) / 2 - 0.02 * abs(j)); draw.path(g, [[cx + cos(t) * R * 0.08, cy + sin(t) * R * 0.08], [cx + cos(t + 0.02 * j) * l * 0.6, cy + sin(t + 0.02 * j) * l * 0.6], [cx + cos(t + 0.05 * j) * l, cy + sin(t + 0.05 * j) * l]], INK, j % 2 ? 0.07 : 0.1); }
      const s = draw.petal(cx, cy, R * 0.42, a, 0.8, { ruffle: 0.12, seed: i, point: 0.2 }); g.globalAlpha = 0.6; draw.path(g, s, null, 0, { close: true, fill: INK }); g.globalAlpha = 1; }
    const sx = cx + cos(turn + 0.6) * R * 0.62, sy = cy + sin(turn + 0.6) * R * 0.62; draw.path(g, [[cx, cy], [lerp(cx, sx, 0.5) + 0.2, lerp(cy, sy, 0.5) - 0.2], [sx, sy]], INK, 0.42); draw.path(g, [[cx, cy], [lerp(cx, sx, 0.5) + 0.2, lerp(cy, sy, 0.5) - 0.2], [sx, sy]], CREAM, 0.24);
    for (let i = 0; i < 9; i++) { const u = 0.55 + 0.05 * i, d = i & 1 ? 0.34 : -0.34; g.beginPath(); g.arc(lerp(cx, sx, u) - (sy - cy) / R * d, lerp(cy, sy, u) + (sx - cx) / R * d, 0.14, 0, PI * 2); g.fillStyle = DEEP; g.fill(); } }); };
  const frond = (x, y, L, a, n = 8, bend = 0.5) => { const [cx, cy] = at(x, y); tiles(g, w, h, () => {
    const rib = (u) => { const t = a + bend * (u - 0.3); return [cx + cos(t) * L * u, cy + sin(t) * L * u]; };
    for (let i = n; i >= 0; i--) for (const s of i === n ? [0] : [1, -1]) { const u = 0.14 + (0.8 * i) / n, [px, py] = rib(u), t = a + bend * (u - 0.3) + s * lerp(1.05, 0.5, u), l = L * (0.46 * sin(PI * (0.22 + 0.62 * u)) + 0.06), c = cos(t), q = sin(t), b = -s * 0.12, Q = (v, z) => [px + (c * v - q * (z + b * sin(v * PI))) * l, py + (q * v + c * (z + b * sin(v * PI))) * l], e = [...Array.from({ length: 9 }, (_, k) => Q(k / 8, 0.115 * sin(PI * (k / 8) ** 0.75))), ...Array.from({ length: 8 }, (_, k) => Q(1 - (k + 1) / 8, -0.115 * sin(PI * (1 - (k + 1) / 8) ** 0.75)))];
      draw.path(g, e, INK, 0.1, { close: true, fill: CREAM }); draw.path(g, Array.from({ length: 5 }, (_, k) => Q(0.08 + k * 0.19, 0)), INK, 0.075); }
    draw.path(g, [0, 0.25, 0.5, 0.75, 0.96].map(rib), INK, 0.26); draw.path(g, [0, 0.25, 0.5, 0.75, 0.96].map(rib), CREAM, 0.15); }); };
  frond(-14.5, 121, 15, -1.15, 9, 0.7); frond(-4, 106.5, 14, -0.35, 8, -0.5); frond(14.5, 143, 13, 2.6, 8, 0.5); frond(5, 144, 12, 2.4, 7, -0.6); frond(17, 108, 13, -1.9, 8, 0.6); frond(-16, 107, 9, -1.3, 7, -0.4);
  frond(-8.6, 125.4, 14.5, 0.66, 8, 0.35);
  flower(8.4, 132.5, 6.6, 0.3); flower(-10.2, 109.5, 5.6, 1); flower(-17, 134.5, 5.2, 0.1); flower(4.6, 117, 4.6, 2);
}
