// Decoration for the marketplace trousers (see decor-kit.js for the tools and the coordinates).
// A pair of trousers is two pieces, the shorts and the legs zipped on below them at y = 72: every width,
// fold, wash and line here is a function of the height alone, so it runs on across that join.
import { draw, lerp, clamp, ease, vec, resample, smooth, dice } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, floor, round, sqrt, exp, PI } = Math;
const GOLD = "#c98f3c", STEEL = { color: "#8d9096", metal: 1, rough: 0.32 }, COPPER = { color: "#b9834a", metal: 0.9, rough: 0.34 };

// ---- the cut of each design ---------------------------------------------------------
// legs: the built leg, [height, half width from the middle, where the pressed crease lies]; wide: the half width
// it is given here; deep: how much deeper from front to back; folds: soft folds down the leg.
const FIT = {
  folio: { length: [72, 0.71], legs: [[70, 18.7, 9.3], [54, 18, 9.2], [38, 17.9, 9.3], [22, 18.8, 9.65], [14, 19.8, 9.95], [6, 20.6, 10.3]],
    wide: [[106, 13.1], [96, 17.8], [88, 20.3], [72, 23.8], [50, 28.6], [27, 32.5]], deep: [[92, 1], [60, 1.1], [27, 1.28]], gap: [[80, 0], [60, 0.7], [27, 1.2]], crease: [[104, 0], [92, 0.3], [72, 0.7], [27, 1.1]],
    folds: [{ n: 3, ph: 2.2, d: [[80, 0], [50, 0.25], [27, 0.5]] }], crumple: [[104, 0], [92, 0.12], [80, 0.22], [60, 0.12], [27, 0]], pleats: [{ x: [[108, 5.6], [98, 7.4], [84, 9.4]], d: 0.35, to: 84 }] },
  yard: { legs: [[70, 19, 9.3], [64, 20.3, 10], [58, 22, 11], [52, 23.5, 11.8], [46, 24.3, 12.1], [40, 24.6, 12.3], [34, 23.5, 11.9], [28, 20.3, 10.3], [22, 17.1, 8.9], [16, 13.6, 7.8], [10, 12.4, 7.9]],
    wide: [[106, 13.1], [96, 17.8], [88, 20.4], [72, 24.2], [52, 28.6], [38, 29.6], [28, 27.2], [20, 21], [15, 14.4], [9, 12.4]], deep: [[92, 1], [60, 1.1], [36, 1.16], [20, 1.16], [14, 1]], gap: [[80, 0], [55, 1], [30, 1.6], [14, 0]],
    folds: [{ n: 9, ph: 0.4, uneven: 1.5, d: [[52, 0], [34, 0.45], [22, 1.15], [16, 0.7], [13, 0]] }, { n: 3, ph: 2, lean: 1.4, d: [[96, 0], [80, 0.3], [50, 0.6], [30, 0.5], [18, 0]] }], crumple: [[105, 0], [96, 0.5], [82, 0.9], [50, 1.1], [30, 1.5], [18, 0.8], [13, 0]], pleats: [{ x: [[108, 5.2], [96, 7.6], [76, 10]], d: 0.7, to: 78 }, { x: [[108, 8.4], [96, 11.4], [82, 14]], d: 0.55, to: 84 }] },
  gantry: { legs: [[70, 18.8, 9.3], [64, 20.6, 10.2], [58, 22.2, 11], [52, 23.6, 11.7], [46, 24.6, 12.2], [40, 24.8, 12.3], [34, 23.3, 11.6], [28, 20.2, 10], [22, 18, 9.3], [16, 15.2, 9.2], [10, 14.2, 8.9]],
    wide: [[106, 13.1], [96, 17.8], [88, 20.6], [72, 24.8], [52, 29], [34, 30.4], [22, 28.4], [14, 24.6], [9, 22.4]], deep: [[92, 1], [60, 1.08], [36, 1.12], [22, 1.36], [14, 1.75], [9, 1.85]], gap: [[80, 0], [50, 1.2], [9, 0.6]],
    folds: [{ n: 8, ph: 0.4, uneven: 1.4, d: [[44, 0], [26, 0.5], [14, 0.8], [10, 0.3]] }, { n: 3, ph: 1.2, lean: -1.2, d: [[96, 0], [76, 0.35], [48, 0.7], [24, 0.4], [10, 0]] }], crumple: [[105, 0], [96, 0.45], [80, 0.8], [50, 1], [28, 1.2], [12, 0.3]], pleats: [{ x: [[108, 5], [96, 6.4], [76, 9]], d: 0.6, to: 78 }] },
  jukebox: { legs: [[70, 18.4, 9.1], [62, 16.6, 8.2], [54, 13.9, 6.65], [46, 13.3, 6.5], [38, 13.9, 6.95], [30, 14.9, 7.6], [22, 16.3, 8.4], [14, 17.3, 9], [6, 18.5, 9.6]],
    wide: [[106, 13.1], [88, 19.2], [72, 18.3], [54, 14.8], [46, 14.9], [30, 20], [14, 25.5], [5, 27.5]], deep: [[80, 1], [40, 1.04], [6, 1.28]], gap: [[80, 0], [60, 0.8], [40, 1], [6, 0.6]],
    folds: [{ n: 5, ph: 0.6, d: [[46, 0], [30, 0.5], [6, 1.3]] }], crumple: [[106, 0], [98, 0.35], [84, 0.5], [64, 0.25], [50, 0.55], [38, 0.35], [20, 0.25], [6, 0]] },
  encore: { legs: [[70, 18.3, 9.1], [64, 17.2, 8.5], [58, 15.1, 7.4], [52, 13.3, 6.5], [46, 13.1, 6.4], [40, 13.6, 6.9], [34, 15.6, 7.9], [28, 18.3, 9.1], [22, 21.3, 10.6], [16, 25, 12.5], [10, 27.5, 13.7]],
    wide: [[106, 13.1], [88, 19.1], [72, 18], [58, 15], [47, 13.9], [36, 17], [26, 21.6], [16, 25.6], [9, 27.6]], deep: [[80, 1], [40, 1.02], [9, 1.02]], gap: [[80, 0], [60, 0.8], [40, 1.2], [9, 0.7]],
    folds: [{ n: 5, ph: 0.2, d: [[46, 0], [32, 0.45], [20, 0.9], [9, 1.2]] }], crumple: [[106, 0], [98, 0.4], [84, 0.6], [66, 0.35], [52, 0.6], [40, 0.45], [26, 0.2], [16, 0]] },
  ray: { legs: [[70, 19, 9.3], [64, 19.7, 9.7], [58, 20.5, 10.1], [52, 21.5, 10.6], [46, 22.9, 11.3], [40, 24, 11.9], [34, 25.4, 12.6], [28, 26.5, 13.1], [22, 27.6, 13.7], [16, 28.6, 14.2], [10, 29.6, 14.7], [4, 30.4, 15.1]],
    wide: [[106, 13.1], [97, 18.4], [88, 21.4], [72, 25.6], [50, 30.8], [25, 36], [3, 40.5]], deep: [[102, 1], [72, 1.14], [40, 1.2], [3, 1.3]], gap: [[80, 0], [60, 0.5], [3, 0.8]],
    folds: [{ n: 7, ph: 0.3, uneven: 1.1, d: [[104, 0.1], [94, 0.4], [72, 0.85], [40, 1.5], [3, 2.5]] }], crumple: [[104, 0], [80, 0.2], [3, 0.2]] },
  tram: { legs: [[70, 18.4, 9.1], [62, 17.9, 8.9], [54, 17.3, 8.55], [46, 16.6, 8.3], [38, 15.9, 8], [30, 15.1, 7.65], [22, 14.1, 7.15], [14, 13.1, 6.5], [6, 12, 6]],
    wide: [[106, 13.1], [96, 17.8], [88, 20], [72, 20.4], [50, 18.6], [30, 16.2], [9, 13.6]], deep: [[92, 1], [50, 1.06], [9, 1.12]], gap: [[80, 0], [50, 0.6], [9, 0.8]], crease: [[104, 0], [92, 0.3], [72, 0.7], [40, 0.8], [9, 0.8]],
    crumple: [[104, 0], [90, 0.14], [80, 0.22], [50, 0.16], [14, 0.1], [9, 0]], pleats: [{ x: [[108, 5.4], [98, 7.2], [84, 9.2]], d: 0.55, to: 82 }] },
  orchard: { legs: [[70, 18.6, 9.3], [64, 19, 9.5], [58, 19.7, 9.8], [52, 20.4, 10.2], [47.9, 21, 10.5]],
    wide: [[106, 13.1], [96, 18.2], [88, 20.8], [72, 23.6], [47.9, 27]], deep: [[92, 1], [70, 1.06], [48, 1.12]], gap: [[80, 0], [60, 0.8], [48, 1]], crease: [[100, 0], [84, 0.35], [48, 0.6]],
    crumple: [[104, 0], [92, 0.2], [80, 0.35], [60, 0.2], [48, 0]], pleats: [{ x: [[108, 5.2], [98, 7], [80, 9.6]], d: 0.65, to: 80 }, { x: [[108, 8.2], [98, 10.8], [84, 13.4]], d: 0.55, to: 86 }] },
  boro: { legs: [[70, 18.8, 9.3], [64, 20.5, 10.2], [58, 22, 11], [52, 23.2, 11.6], [46, 24, 12], [40, 23.8, 11.9], [34, 21.9, 10.9], [28, 18.4, 9.2], [22, 15.8, 8.3], [16, 12.5, 7], [10, 12.3, 7.4]],
    wide: [[106, 13.1], [96, 17.8], [88, 20.6], [72, 25.2], [56, 28.8], [42, 29.6], [28, 26.6], [16, 21.4], [9, 18.6]], deep: [[92, 1], [60, 1.06], [40, 1.08], [22, 1.24], [9, 1.7]], gap: [[80, 0], [50, 1], [9, 1]],
    folds: [{ n: 3, ph: 1.6, lean: 0.8, d: [[90, 0], [60, 0.4], [30, 0.5], [12, 0.2]] }], crumple: [[106, 0], [97, 0.35], [82, 0.6], [56, 0.45], [34, 0.8], [18, 0.6], [9, 0]] },
  halo: { legs: [[70, 18.6, 9.3], [54, 18, 9.3], [46, 18, 9.4], [38, 18.3, 9.65], [30, 18.7, 9.85], [22, 19.4, 10.2], [14, 20, 10.4], [6, 20.6, 10.7]],
    wide: [[106, 13.1], [96, 17.8], [88, 20.2], [72, 22.8], [50, 27.4], [25, 32], [9, 34.5]], deep: [[92, 1], [50, 1.08], [9, 1.24]], gap: [[80, 0], [60, 0.8], [9, 1.2]],
    folds: [{ n: 4, ph: 1.4, d: [[70, 0], [40, 0.4], [9, 1]] }], crumple: [[104, 0], [94, 0.35], [82, 0.65], [74, 0.35], [60, 0.55], [40, 0.6], [20, 0.45], [9, 0.1]], pleats: [{ x: [[108, 6.6], [98, 7.8], [84, 9]], d: 0.35, to: 86 }] },
};

const CREAM = "#efe6d0", INK = ["#24406b", "#142643"];
export const trousers = {
  // Folio culottes: wide and cropped, pressed creases, turn-ups, contrast stitching
  folio: {
    cloth: "drill", shape: () => cut("folio"),
    art: { half: 36, front(g, k) { const f = fit("folio"); pleatShade(g, k, f); flyShade(g, k); pressed(g, f, 98, 27); }, back(g, k) { pressed(g, fit("folio"), 92, 27); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("folio"), T = "#b98046"; quick(k); if (k.part === "shorts-base") { waistband(k, { w: 3.6, stitch: T, loops: LOOPS }); fly(k, T); slants(k, f, T); } else turnUps(k, f, 7, { stitch: T }); sideSeams(k, f, T, { y1: 34.6 }); },
  },
  // Yard cargos: ballooning drill gathered into elastic, cargo pockets with flaps
  yard: {
    cloth: "drill", shape: () => cut("yard"), gather: { end: 20, k: 0.9 },
    art: { half: 32, front(g, k) { const f = fit("yard"); wash(g, k, 32, (x, y) => worn(f, x, y, 0.8)); pleatShade(g, k, f); flyShade(g, k); for (const s of [1, -1]) draw.seam(g, bend([[s * 2.6, 47], [s * 8, 44.6], [s * 15, 45.6], [s * 21, 50]])); }, back(g, k) { wash(g, k, 32, (x, y) => worn(fit("yard"), x, y, 0.8)); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("yard"), T = "#8d8256"; quick(k); if (k.part === "shorts-base") { waistband(k, { w: 3.4, stitch: T, loops: LOOPS, button: { r: 0.85, mat: { color: "#3a3423", rough: 0.45 }, holes: 4 } }); fly(k, T); slants(k, f, T, { flap: true }); } else { for (const s of [1, -1]) cargo(k, f, s, T); elastic(k, f, 14.6); for (const s of [1, -1]) sew(k, k.line(bend([[s * 2.6, 47.5], [s * 8, 45.1], [s * 15, 46.1], [s * 21, 50.5]]), { step: 0.4 }), T); } sideSeams(k, f, T, { deg: 97, y1: 16 }); },
  },
  // Gantry trousers: black denim, webbing straps through D-rings and slides
  gantry: {
    cloth: "denim", shape: () => cut("gantry"), gather: { end: 12, k: 0.6 },
    art: { half: 33, front(g, k) { const f = fit("gantry"); wash(g, k, 33, (x, y) => worn(f, x, y, 0.7)); pleatShade(g, k, f); flyShade(g, k); for (const s of [1, -1]) { draw.seam(g, bend([[s * 2.4, 52], [s * 9, 50], [s * 18, 53], [s * 28, 58]]), { light: "rgba(255,255,255,.12)" }); draw.seam(g, bend([[s * 3, 27], [s * 12, 29.5], [s * 21, 36], [s * 29, 44]]), { light: "rgba(255,255,255,.12)" }); } }, back(g) { draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) {
      const f = fit("gantry"), T = "#4b4b50"; quick(k);
      if (k.part === "shorts-base") { waistband(k, { w: 3.6, stitch: T, loops: [-33, 33, -88, 88, 150, -150], loopW: 1.5, button: { r: 0.8, mat: { color: "#2a2a2d", metal: 0.6, rough: 0.45 } } }); fly(k, T); slants(k, f, T); } else hemStitch(k, T, 1.6);
      for (const s of [1, -1]) for (const [y, x0, x1, x2] of [[51, 2.4, 9, 27], [27, 3, 12, 29]]) if (k.part !== "shorts-base") sew(k, k.line(bend(y > 40 ? [[s * 2.4, 52.5], [s * 9, 50.5], [s * 18, 53.5], [s * 27, 58]] : [[s * 3, 27.5], [s * 12, 30], [s * 21, 36.5], [s * 28, 43.6]]), { step: 0.4 }), T);
      straps(k); sideSeams(k, f, T, { deg: 96, y1: 10 });
    },
  },
  // Jukebox flares: washed denim, five pockets, fly, topstitching in gold
  jukebox: {
    cloth: "denim", shape: () => cut("jukebox"),
    art: { half: 31, front(g, k) { const f = fit("jukebox"); wash(g, k, 31, (x, y) => denimWash(f, x, y)); draw.seam(g, [[0, 108], [0, 82]], { width: 0.16 }); for (const s of [1, -1]) draw.seam(g, SPLIT(s), { width: 0.16 }); }, back(g, k) { const f = fit("jukebox"); wash(g, k, 31, (x, y) => denimWash(f, x, y, true)); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("jukebox"); quick(k); if (k.part === "shorts-base") jeans(k, GOLD); sideSeams(k, f, GOLD); hemStitch(k, GOLD, 1.2);
      for (const s of [1, -1]) { const P = k.line(SPLIT(s).filter(([, y]) => y < k.top - 4 || k.part !== "shorts-base"), { step: 0.4 }); if (k.part === "shorts-base") while (P.length && P[0].p[1] > waistline(k)(angleOf(k, P[0].p[0])) - 3.4) P.shift(); sew(k, beside(P, 0.4), GOLD); sew(k, beside(P, -0.4), GOLD); if (k.part !== "shorts-base") for (const e of [[[s * 8.95, 16.6], [s * 9.6, 11], [s * 10.7, 5.6]], [[s * 7.9, 16.6], [s * 7.3, 11], [s * 6.2, 5.6]]]) sew(k, k.line(e, { step: 0.4 }), GOLD); } },
  },
  // Encore trousers: velvet flares, gold scrollwork sewn round the hem
  encore: {
    cloth: "velvet", shape: () => cut("encore"),
    art: (k) => ({ half: 31, metal: 0.7, rough: 0.42, relief: 0.07, both: true, front(g, kit) { if (kit.part !== "shorts-base") damask(g, fit("encore")); } }),
    build(k) { const f = fit("encore"); quick(k); if (k.part === "shorts-base") waistband(k, { w: 3.2, thick: 0.26 }); ridges(k, f, 0); sideSeams(k, f, null); if (k.part === "shorts-base") k.cord(k.line([[0, waistline(k)(0) - 3.4], [0, 83]], { step: 0.6 }), 0.09, "cloth", { lift: 0.02, sides: 5 }); },
  },
  // Manta palazzos: a very full fall of satin from waist pleats
  ray: {
    cloth: "satin", shape: () => cut("ray"), gather: { top: 34, k: 0.8, all: 0.12 },
    build(k) { quick(k); if (k.part === "shorts-base") waistband(k, { w: 3.8, thick: 0.28 }); },
  },
  // Tramline trousers: tailored wool, pressed creases, turn-ups, slant pockets
  tram: {
    cloth: "wool", shape: () => cut("tram"),
    art: { half: 24, front(g, k) { const f = fit("tram"); pleatShade(g, k, f); flyShade(g, k, true); pressed(g, f, 98, 9); }, back(g) { pressed(g, fit("tram"), 92, 9); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("tram"); quick(k); if (k.part === "shorts-base") { waistband(k, { w: 3.8, loops: LOOPS }); slants(k, f, null); } else turnUps(k, f, 4.6); sideSeams(k, f, null, { y1: 13.8 }); },
  },
  // Orchard Bermudas: a blossom branch sewn up one leg, double pleats
  orchard: {
    cloth: "drill", shape: () => cut("orchard"),
    art: { half: 30, relief: 0.045, rough: 0.7, front(g, k) { const f = fit("orchard"); pleatShade(g, k, f); flyShade(g, k, true); blossom(g); }, back(g) { draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("orchard"), T = "#8d8256"; quick(k); if (k.part === "shorts-base") { waistband(k, { w: 3.6, loops: LOOPS }); slants(k, f, null); } else hemStitch(k, T, 3.2); sideSeams(k, f, null); },
  },
  // Blue hour jeans: light wash, mended with indigo patches and sashiko
  boro: {
    cloth: "denim", shape: () => cut("boro"),
    art: { half: 32, front(g, k) { const f = fit("boro"); wash(g, k, 32, (x, y) => denimWash(f, x, y, false, 0.8, 0.12)); draw.seam(g, [[0, 108], [0, 82]], { width: 0.16 }); for (const q of PATCHES) patch(g, q); }, back(g, k) { const f = fit("boro"); wash(g, k, 32, (x, y) => denimWash(f, x, y, true, 0.8, 0.12)); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("boro"); quick(k); if (k.part === "shorts-base") jeans(k, "#d9b98a"); sideSeams(k, f, "#d9b98a"); hemStitch(k, "#d9b98a", 1.4); for (const q of PATCHES) mend(k, q); },
  },
  // Halo wide legs: crisp nylon, a metal zip round each thigh
  halo: {
    cloth: "nylon", shape: () => cut("halo"),
    art: { half: 37, front(g, k) { const f = fit("halo"); pleatShade(g, k, f, 0.7); flyShade(g, k, true); }, back(g) { draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("halo"); quick(k); if (k.part === "shorts-base") { waistband(k, { w: 3.6, loops: LOOPS }); slants(k, f, null); } ridges(k, f, 0); ridges(k, f, 180); sideSeams(k, f, null); if (k.part === "shorts-base") thighZip(k, f); },
  },
};
const LOOPS = [-32, 32, -90, 90, 150, -150], SPLIT = (s) => bend([[s * 6.8, 104], [s * 8.2, 92], [s * 8.5, 72], [s * 7.4, 52], [s * 7.7, 34], [s * 8.4, 16]]);

// ---- the cut: widths, folds, creases ---------------------------------------------------
const HIPS = [[112, 11, 5], [106, 13.1, 6], [100, 16.2, 7.5], [94, 18.3, 8.5], [88, 19.1, 9.1], [82, 19.1, 9.25], [76, 19, 9.2]];
/** A smooth curve through [height, value] knots, as a quick table (never overshoots). */
function curve(knots, q = 1) {
  const K = knots.map((r) => [r[0], r[q]]).sort((a, b) => a[0] - b[0]), n = K.length, d = K.slice(1).map((b, i) => (b[1] - K[i][1]) / (b[0] - K[i][0])), m = K.map((_, i) => (i === 0 ? d[0] || 0 : i === n - 1 ? d[n - 2] || 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  const at = (y) => { if (y <= K[0][0]) return K[0][1]; if (y >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (y > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (y - K[i][0]) / h, a = t * t * (3 - 2 * t); return K[i][1] * (1 - a) + K[i + 1][1] * a + h * (t * (1 - t) ** 2 * m[i] - t * t * (1 - t) * m[i + 1]); };
  const T = Float64Array.from({ length: 482 }, (_, i) => at(i / 4)); return (y) => { const v = clamp(y, 0, 119.9) * 4, i = floor(v); return T[i] + (T[i + 1] - T[i]) * (v - i); };
}
const zero = () => 0, fits = new Map();
/** The cut of a design: wide(y), mid(y) (where the crease lies), len(y) and the rest, as curves. */
function fit(id) {
  if (fits.has(id)) return fits.get(id);
  const F = FIT[id], tab = [...HIPS, ...F.legs], was = curve(tab, 1), axis = curve(tab, 2), c = (k, d) => (F[k] ? curve(F[k]) : d), [y0, L] = F.length || [0, 1];
  const len = (y) => (y < y0 ? y0 - (y0 - y) * L : y), back = (y) => (y < y0 ? y0 - (y0 - y) / L : y), wide = curve(F.wide), scale = curve(Array.from({ length: 57 }, (_, i) => [i * 2, wide(len(i * 2)) / was(i * 2)]));
  const f = { ...F, len, back, scale, wide, was, mid: (y) => axis(back(y)) * scale(back(y)), deep: c("deep", () => 1), gap: c("gap", zero), crease: c("crease", zero), crumple: c("crumple", zero), folds: (F.folds || []).map((o) => ({ lean: 0, ph: 0, uneven: 1, ...o, d: curve(o.d) })), pleats: (F.pleats || []).map((o) => ({ ...o, x: curve(o.x) })) };
  fits.set(id, f); return f;
}
/** Moves the cloth of both parts to the design's cut. */
function cut(id) {
  const f = fit(id);
  return [(p, kit) => {
    const s = p[0] < 0 ? -1 : 1, x0 = p[0] * s, body = Math.atan2(p[0], p[2] + 0.8), y = f.len(p[1]);
    // the waist stays as it is: the widening starts under the waistband
    const t = kit.topAt ? ease((kit.topAt(body) - 3.4 - p[1]) / 6) : 1; if (!t) return p;
    const kx = 1 + (f.scale(p[1]) - 1) * t, kz = 1 + (f.deep(y) - 1) * t, X = f.wide(y), m = f.mid(y); let x = x0 * kx, z = (p[2] + 0.8) * kz;
    const low = ease((81 - y) / 6), inner = clamp(1 - x / m) ** 2 * low; x += inner * (f.gap(y) + 1.4 * min(1, (z / 9) ** 2));
    const dx = x - m, r = hypot(dx, z) || 1, a = Math.atan2(dx, z), in0 = lerp(ease(x / 5), 1, low), out = lerp(0.3, 1, ease((dx / r + 1) / 1.1)) * in0; let k = 0;
    for (const o of f.folds) { const d = o.d(y); if (!d) continue; const q = o.uneven * (0.45 * sin(2 * a + 0.4 + s * 0.3) + 0.3 * sin(3 * a + 1.9)) + o.lean * (y / 40), deep = 1 + 0.3 * sin(3 * a + 0.8 + s); k += d * deep * out * (0.75 + cos(o.n * a + o.ph + s * 0.35 + q) + 0.28 * cos((2 * o.n - 3) * a + 1.7 + q)); }
    const cr = f.crease(y); if (cr) k += cr * in0 * (exp(-abs(a) / 0.3) + exp(-(PI - abs(a)) / 0.3));
    const w = f.crumple(y); if (w) k += w * in0 * creased(p[0] + s * 40, y, z);
    // a waist pleat: cloth folded over towards the side, melting away as it falls
    if (z > 0) for (const o of f.pleats) { const fall = clamp((y - o.to) / (100 - o.to)); if (fall <= 0) continue; const e = x - o.x(y); k += o.d * ease(fall) * ease(z / 4) * exp(-((e / (e < 0 ? 0.45 : 1.9)) ** 2)); }
    k *= t; return [s * max(0.02, x + (dx / r) * k * (x < 0.3 ? 0 : 1)), y, z + (z / r) * k - 0.8];
  }];
}
/** Even random heights in space, softly joined. */
const GRID = (() => { const r = dice(91), v = Float32Array.from({ length: 32768 }, r); return (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), e = (t) => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j), c = e(z - k), at = (p, q, w) => v[((p & 31) << 10) | ((q & 31) << 5) | (w & 31)], l = (q, w) => at(i, q, w) * (1 - a) + at(i + 1, q, w) * a; return (l(j, k) * (1 - b) + l(j + 1, k) * b) * (1 - c) + (l(j, k + 1) * (1 - b) + l(j + 1, k + 1) * b) * c; }; })();
/** The creases of a worn leg: long soft ridges that climb outwards, 0..1. */
function creased(x, y, z) {
  const u = abs(x > 0 ? x - 40 : x + 40), v = y - 0.42 * u, w = GRID(x / 9, y / 9 + 7, z / 9), a = 1 - abs(2 * GRID(x / 17, v / 4.6 + w * 0.9, z / 17) - 1), b = 1 - abs(2 * GRID(x / 12 + 9, (y + 0.3 * u) / 6.5 + w, z / 12 + 5) - 1);
  return max(0, 0.62 * a * a + 0.38 * b * b - 0.12);
}

// ---- finding places quickly ---------------------------------------------------------------
/** The kit looks through a whole slice of the cloth for each point; this looks only where the ray goes. */
function quick(k) {
  const S = k.surface, { P, N, I } = S, rows = new Map(), tri = []; if (S.quick) return S.quick;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], xs = [P[3 * a], P[3 * b], P[3 * c]], ys = [P[3 * a + 1], P[3 * b + 1], P[3 * c + 1]], id = tri.push([a, b, c, min(...xs), max(...xs)]) - 1;
    for (let y = floor(min(...ys)); y <= floor(max(...ys)); y++) { if (!rows.has(y)) rows.set(y, []); rows.get(y).push(id); }
  }
  const hit = (ox, y, oz, dx, dz, side = 0) => {
    let far = -1, best = null; const straight = abs(dx) < 1e-6;
    for (const id of rows.get(floor(y)) || []) {
      const [a, b, c, x0, x1] = tri[id]; if (straight ? ox < x0 - 1e-4 || ox > x1 + 1e-4 : (side > 0 && x1 < 0) || (side < 0 && x0 > 0)) continue;
      const e = [], add = (i, j) => { const u = P[3 * i + 1] - y, v = P[3 * j + 1] - y; if (u * v > 0 || u === v) return; const q = u / (u - v); e.push([P[3 * i] + (P[3 * j] - P[3 * i]) * q, P[3 * i + 2] + (P[3 * j + 2] - P[3 * i + 2]) * q, i, j, q]); }; add(a, b); add(b, c); add(c, a); if (e.length < 2) continue;
      const [A, B] = e.length > 2 && hypot(e[0][0] - e[1][0], e[0][1] - e[1][1]) < 1e-7 ? [e[0], e[2]] : e, sx = B[0] - A[0], sz = B[1] - A[1], den = dx * sz - dz * sx; if (abs(den) < 1e-9) continue;
      const u = ((ox - A[0]) * dz - (oz - A[1]) * dx) / -den, w = ((A[0] - ox) * sz - (A[1] - oz) * sx) / den; if (u < -0.002 || u > 1.002 || w <= far || w < 0) continue; far = w; best = [A, B, u];
    }
    if (!best) return null; const [A, B, u] = best, n = [0, 1, 2].map((o) => { const g = ([, , i, j, q]) => N[3 * i + o] * (1 - q) + N[3 * j + o] * q; return g(A) * (1 - u) + g(B) * u; }); let m = vec.unit(n); if (m[0] * dx + m[2] * dz < 0) m = m.map((v) => -v);
    return { p: [ox + dx * far, y, oz + dz * far], n: m, frame: k.frames[0] };
  };
  S.cast = (fi, t, o, d) => hit(o[0], -t, o[2], d[0], d[2]); S.quick = hit; return hit;
}
/** A place on one leg: a = turns from the crease in degrees (0 = front, 90 = the outside, 180 = back). */
function onLeg(k, f, s, deg, y) { const a = (deg * PI) / 180; return quick(k)(s * f.mid(y), y, -0.8, s * sin(a), cos(a), s); }
const lifted = (path, d) => path.map((q) => ({ p: vec.add(q.p, q.n, d), n: q.n }));
/** Moves a path sideways over the cloth by d cm. */
const beside = (path, d) => path.map((q, i) => { const T = vec.unit(vec.sub((path[i + 1] || q).p, (path[i - 1] || q).p)); return { p: vec.add(q.p, vec.unit(vec.cross(q.n, T)), d), n: q.n }; });

// ---- sewing ----------------------------------------------------------------------------------
/** Topstitching along a path: single raised threads. */
function sew(k, path, color, { long = 0.36, gap = 0.2, r = 0.048, lift = 0.05 } = {}) {
  if (!color || path.length < 2) return; let L = 0; for (let i = 1; i < path.length; i++) L += hypot(...vec.sub(path[i].p, path[i - 1].p));
  const n = max(1, round(L / (long + gap))), fine = resample(path, n * 3 + 1); for (let i = 0; i + 2 < fine.length; i += 3) k.cord([fine[i], fine[i + 1], fine[i + 2]].map((q, j) => (j === 1 ? { ...q, p: vec.add(q.p, q.n, 0.025) } : q)), r, { color, rough: 0.62 }, { lift, sides: 4 });
}
/** A strip of cloth or webbing with its own thickness, closed at both ends. */
function strip(k, path, w, mat = "cloth", { lift = 0.05, thick = 0.14, ends = true } = {}) {
  if (path.length < 2) return; const W = typeof w === "function" ? w : () => w, n = path.length, rows = [], outs = [], at = [0]; for (let i = 1; i < n; i++) at.push(at[i - 1] + hypot(...vec.sub(path[i].p, path[i - 1].p)));
  const side = path.map((q, i) => vec.unit(vec.cross(q.n, vec.unit(vec.sub((path[i + 1] || q).p, (path[i - 1] || q).p))))), row = (i, flat) => { const h = W(i / (n - 1)) / 2, e = min(0.07, h * 0.3); return [[-h, -0.12], [-h, thick * 0.7], [-h + e, thick], [0, thick * 1.05], [h - e, thick], [h, thick * 0.7], [h, -0.12]].map(([u, v]) => vec.add(vec.add(path[i].p, side[i], u), path[i].n, lift + (flat ? -0.12 : v))); };
  if (ends) { rows.push(row(0, true)); outs.push(path[0].n); } for (let i = 0; i < n; i++) { rows.push(row(i)); outs.push(path[i].n); } if (ends) { rows.push(row(n - 1, true)); outs.push(path[n - 1].n); }
  const v = [0, 0.1, 0.18, 0.5, 0.82, 0.9, 1]; k.net(rows, mat, { out: rows.map((r, i) => r.map(() => outs[i])), uv: (i, j) => [at[clamp(i - (ends ? 1 : 0), 0, n - 1)], v[j] * W(0)] });
}
/** The visible upper edge of the trousers by angle round the body (0 = front, 90 = the viewer's right). */
function waistline(k) {
  if (k.waistY) return k.waistY; const e = k.edge("top", { smoothing: 6 }), n = 72, bin = Array.from({ length: n }, () => []); for (const q of e) bin[((round((Math.atan2(q.p[0], q.p[2] + 0.8) / (2 * PI)) * n) % n) + n) % n].push(q.p[1]);
  let y = bin.map((b, i) => (b.length ? b.reduce((s, v) => s + v, 0) / b.length : null)); y = y.map((v, i) => { if (v !== null) return v; for (let d = 1; d < n; d++) { const q = y[(i + d) % n] ?? y[(i + n - d) % n]; if (q != null) return q; } return k.top; });
  for (let s = 0; s < 3; s++) y = y.map((v, i) => 0.5 * v + 0.25 * (y[(i + 1) % n] + y[(i + n - 1) % n]));
  return (k.waistY = (deg) => { const t = ((((deg / 360) * n) % n) + n) % n, i = floor(t), q = t - i; return y[i] * (1 - q) + y[(i + 1) % n] * q; });
}
/** The angle round the body of a front (or back) place x at the waist. */
const angleOf = (k, x, back = false) => { const y = waistline(k)(0) - 2, q = back ? k.back(x, y) : k.front(x, y); return q ? (Math.atan2(q.p[0], q.p[2] + 0.8) * 180) / PI : x * 6; };
/** A waistband that follows the edge you see; gives back its lower edge as a path maker. */
function waistband(k, { w = 3.4, thick = 0.38, mat = "cloth", stitch = null, loops = [], loopMat = "cloth", loopW = 1, button = null } = {}) {
  const Y = waistline(k), N = 144, prof = [[0.02, -0.15], [0.02, thick * 0.8], [0.12, thick], [w * 0.35, thick * 1.06], [w * 0.7, thick * 1.04], [w - 0.1, thick], [w, thick * 0.7], [w, -0.1]], rows = [], outs = [];
  // (the cloth's own cut edge is ragged under the top, so the first centimetre is carried up from below it)
  const at = (deg, d, lift = 0) => {
    const y = Y(deg) - 0.12, q = k.around(deg, y - max(d, 1.1)); if (!q) return null; if (d >= 1.1) return { p: vec.add(q.p, q.n, lift), n: q.n };
    const r = k.around(deg, y - 2.1); if (!r) return null; const g = 1.1 - d; return { p: vec.add([q.p[0] + (q.p[0] - r.p[0]) * g, y - d, q.p[2] + (q.p[2] - r.p[2]) * g], q.n, lift), n: q.n };
  };
  let ring = 0; const cols = Array.from({ length: N }, (_, i) => at((i / N) * 360, w * 0.5)); if (cols.some((q) => !q)) return at; const arc = [0]; for (let i = 1; i <= N; i++) arc.push(ring += hypot(...vec.sub(cols[i % N].p, cols[i - 1].p)));
  for (const [d, h] of prof) { rows.push(cols.map((c, i) => { const q = at((i / N) * 360, d) || c; return vec.add(q.p, q.n, h); })); outs.push(cols.map((c) => c.n)); }
  k.net(rows, mat, { wrap: true, out: outs, uv: (i, j) => [arc[j], -prof[i][0]] });
  const line = (d, lift) => Array.from({ length: N + 1 }, (_, i) => at((i / N) * 360, d, lift)).filter(Boolean); if (stitch) { sew(k, line(w - 0.35, thick), stitch); sew(k, line(0.4, thick), stitch); }
  for (const a of loops) { const path = Array.from({ length: 12 }, (_, i) => at(a, lerp(0.05, w + 0.75, i / 11), i < 9 ? thick + 0.06 : lerp(thick + 0.06, 0.06, (i - 8) / 3))).filter(Boolean); strip(k, path, loopW, loopMat, { lift: 0.02, thick: 0.16 }); if (stitch) for (const d of [-0.3, 0.3]) sew(k, lifted(beside(path, d * loopW), 0.18), stitch, { lift: 0.03, r: 0.04 }); }
  if (button) k.button(at(button.at || 0, w * 0.5, thick), button.r || 0.8, button.mat || COPPER, { lift: 0.04, ...button });
  return at;
}
/** Side seams (and inner seams) as fine ridges with topstitching beside them. */
function sideSeams(k, f, thread, { deg = 90, y1 = 0 } = {}) {
  const base = k.part === "shorts-base"; for (const s of [1, -1]) { const top = base ? waistline(k)(s * 90) - 4 : k.top - 0.25, end = max(y1, k.bottom + 0.3), path = []; for (let y = top; y > end; y -= 1.1) { const q = onLeg(k, f, s, deg, y); if (q) path.push(q); } const q = onLeg(k, f, s, deg, end); if (q) path.push(q); const P = smooth(path, 2); if (P.length < 3) continue; k.cord(P, 0.1, "cloth", { lift: 0.03, sides: 5 }); if (thread) sew(k, beside(P, s * -0.45), thread); }
}
/** Topstitching round the hems, d cm above the edge. */
function hemStitch(k, thread, d = 2.5) { if (k.part === "shorts-base") return; for (const e of ["hemRight", "hemLeft"]) { const ring = k.edge(e); if (ring.length < 8) continue; const up = ring.map((q) => { const s = q.p[0] < 0 ? -1 : 1; return { p: [q.p[0], q.p[1] + d, q.p[2]], n: q.n, s }; }); const path = up.map((q) => { const c = [q.s * (up.reduce((m, v) => m + abs(v.p[0]), 0) / up.length), -0.8], dx = q.p[0] - c[0], dz = q.p[2] - c[1], l = hypot(dx, dz) || 1; return quick(k)(c[0], q.p[1], c[1], dx / l, dz / l, q.s); }).filter(Boolean); let run = []; for (const q of [...path, path[0]]) { const l = run[run.length - 1]; if (l && hypot(...vec.sub(q.p, l.p)) > 1.6) { sew(k, run, thread); run = []; } run.push(q); } sew(k, run, thread); } }

// ---- jeans -------------------------------------------------------------------------------------
/** Waistband, belt loops, fly, scoop pockets with rivets, coin pocket, back yoke and back pockets. */
function jeans(k, thread, { band = 3.2, metal = COPPER } = {}) {
  const Y = waistline(k), at = waistband(k, { w: band, stitch: thread, loops: [-34, 34, -86, 86, 180], button: { r: 0.85, mat: metal } }), top = (x, back) => Y(angleOf(k, x, back)) - band - 0.1, L = (pts, back) => k.line(pts, { behind: back, step: 0.4 }), two = (pts, back) => { const p = L(pts, back); sew(k, p, thread); sew(k, beside(p, 0.55), thread); };
  // the fly: a curved double row beside the front seam
  const y0 = top(-1.5), J = [[-3.1, y0], [-3.1, 93], [-2.9, 90.4], [-2.2, 88.6], [-1.1, 87.4], [-0.1, 86.9]]; two(bend(J)); sew(k, L([[0.42, top(0.4)], [0.42, 83]]), thread);
  for (const s of [1, -1]) {
    const x = 7.4, y = top(s * x), low = min(y - 5.4, 97.5), scoop = bend([[s * x, y], [s * (x + 0.35), lerp(y, low, 0.45)], [s * (x + 1.7), lerp(y, low, 0.82)], [s * (x + 4), low], [s * 16.4, low + 1]]).filter(([u, v]) => k.front(u, v)), P = L(scoop);
    k.cord(P, 0.13, "cloth", { lift: 0.06, sides: 6 }); sew(k, beside(P, s * 0.4), thread); sew(k, beside(P, s * 0.95), thread);
    for (const [u, v] of [[s * (x + 0.05), y - 0.7], [s * 15.6, low + 0.7]]) k.button(k.front(u, v), 0.34, metal, { lift: 0.08, dome: 0.5, rim: false });
  }
  // the back: a slanting yoke and two patch pockets
  for (const s of [1, -1]) {
    two([[s * 0.2, 95.2], [s * 9, 97.4], [s * 15.5, 99]], true); const c = s * 8.6, T = [[c - 5.6, 93.6], [c + 5.6, 94.4 + s * 0.2], [c + 5.2, 83], [c, 80.6], [c - 5.2, 82.6]].map(([u, v]) => [u, v]);
    const shape = (u, v) => { const l = lerp(-5.7, -5.2, v), r = lerp(5.7, 5.2, v), e = lerp(l, r, u); return [c + e, lerp(94, 82.6, v) - (v > 0.7 ? ((v - 0.7) / 0.3) * 2.2 * (1 - abs(2 * u - 1)) : 0)]; }; k.lay(shape, "cloth", { nu: 14, nv: 14, lift: 0.2, behind: true });
    const rim = (m) => [...Array.from({ length: 9 }, (_, i) => shape(m, i / 8 * (1 - m))), ...Array.from({ length: 9 }, (_, i) => shape(lerp(m, 1 - m, i / 8), 1 - m)), ...Array.from({ length: 9 }, (_, i) => shape(1 - m, (1 - i / 8) * (1 - m)))]; for (const m of [0.05, 0.1]) sew(k, lifted(L(rim(m), true), 0.2), thread); sew(k, lifted(L([shape(0.04, 0.1), shape(0.96, 0.1)], true), 0.2), thread); void T;
  }
  sew(k, L([[0.4, 94.5], [0.4, 82]], true), thread); return at;
}
/** A soft curve through [x, y] points. */
function bend(pts, n = 8) { const out = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], z = pts[i - 2] || a, q = pts[i + 1] || b; for (let j = i === 1 ? 0 : 1; j <= n; j++) { const t = j / n, h = (o) => { const m0 = (b[o] - z[o]) / 2, m1 = (q[o] - a[o]) / 2; return (2 * t ** 3 - 3 * t * t + 1) * a[o] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * b[o] + (t ** 3 - t * t) * m1; }; out.push([h(0), h(1)]); } } return out; }

// ---- washes ----------------------------------------------------------------------------------------
/** Worn colour: fn(x, y) from -1 (deep) to 1 (faded), laid over the cloth in soft light and shade. */
function wash(g, k, half, fn, { pale = [226, 226, 212], deep = [9, 14, 28], px = 6 } = {}) {
  const y0 = k.bottom, y1 = k.top, w = round(half * 2 * px), h = round((y1 - y0) * px), c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d"), d = q.createImageData(w, h);
  for (let j = 0, i = 0; j < h; j++) { const y = y1 - ((j + 0.5) / h) * (y1 - y0); for (let x = 0; x < w; x++, i += 4) { const v = clamp(fn(((x + 0.5) / w) * 2 * half - half, y), -1, 1), t = v > 0 ? pale : deep; d.data[i] = t[0]; d.data[i + 1] = t[1]; d.data[i + 2] = t[2]; d.data[i + 3] = 255 * (v > 0 ? 0.62 * v ** 1.45 : -v); } }
  q.putImageData(d, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.translate(0, y1); g.scale(1, -1); g.drawImage(c, -half, 0, half * 2, y1 - y0); g.restore();
}
const bell = (t, w) => exp(-((t / w) ** 2));
const THIGH = curve([[106, 0], [97, 0.1], [90, 0.42], [80, 0.6], [68, 0.52], [58, 0.66], [48, 0.72], [40, 0.42], [30, 0.2], [18, 0.12], [6, 0.16]]), SEAT = curve([[106, 0], [97, 0.12], [89, 0.5], [82, 0.42], [70, 0.22], [50, 0.2], [36, 0.24], [20, 0.1], [6, 0.18]]);
function denimWash(f, x, y, back = false, k = 1, rinse = -0.2) {
  const s = x < 0 ? -1 : 1, u = abs(x), m = f.mid(y), X = f.wide(y), n = GRID(x / 5 + 3, y / 9, 2.5) - 0.5, fine = GRID(x * 1.7, y / 2.6, 7.5) - 0.5, slub = GRID(x * 5, y / 5, 11.5) - 0.5;
  const w = lerp(5.6, 3.6, clamp((80 - y) / 30)) * (X / 18), across = bell(u - m * lerp(0.92, 1, clamp((90 - y) / 20)), w); let v = (back ? SEAT : THIGH)(y) * across * (1 + 1.1 * n + 0.5 * fine);
  // whiskers: worn lines from the crotch out to the hips, and fainter ones round the knee
  if (!back) { for (let i = 0; i < 6; i++) { const q = y - (83.5 + i * 2.35 + (u - 3) * (0.42 - i * 0.05) + 0.7 * sin(u * 0.5 + i * 2 + s)); v += (0.24 * bell(q, 0.5) - 0.12 * bell(q + 1.05, 0.5)) * bell(u - 8.5 - (i % 2), 5.2) * (0.6 + 0.9 * GRID(x / 3, i * 3.7, 1.5)); }
    for (let i = 0; i < 4; i++) { const q = y - (43 + i * 3.4 + (i % 2 ? 0.16 : -0.14) * (u - m)); v += (0.13 * bell(q, 0.55) - 0.08 * bell(q + 1.1, 0.55)) * across * (0.4 + 1.2 * GRID(x / 3, i * 5.1, 4.5)); } }
  // the colour stays deep along the seams and under the band, and the edges are rubbed
  v -= 0.34 * bell(u - X, 3.4) + 0.3 * clamp((y - 95) / 9) + (y < 84 ? 0.24 * bell(u - 0.4, 2.2) : 0.16 * bell(u, 1.6)); v += 0.1 * slub + 0.07 * fine; return v * k + rinse;
}
/** Cotton that has been worn and washed: a little paler on the folds, deeper at the seams. */
function worn(f, x, y, k = 1) { const u = abs(x), X = f.wide(y), n = GRID(x / 6 + 5, y / 8, 3.5) - 0.5, m = GRID(x / 2.2, y / 3, 8.5) - 0.5; return k * (0.24 * n + 0.14 * m + 0.12 * bell(u - f.mid(y), 6) - 0.2 * bell(u - X, 3) - 0.12 * bell(u, 2)); }

// ---- shade drawn in the cloth ------------------------------------------------------------------------
/** A soft line of light and shade that grows and fades: pts = [x, y, strength]. */
function shade(g, pts, { w = 1.2, side = 1, dark = "20,14,8", k = 0.34, crisp = 0.4 } = {}) {
  g.save(); g.lineCap = "butt"; for (let i = 1; i < pts.length; i++) { const [x0, y0, a] = pts[i - 1], [x1, y1] = pts[i]; for (let j = 0; j < 7; j++) { const o = (side * w * (j + 0.5)) / 7; g.strokeStyle = `rgba(${dark},${(k * a * (1 - (j + 0.5) / 7) ** 1.6).toFixed(3)})`; g.lineWidth = w / 7 + 0.03; g.beginPath(); g.moveTo(x0 + o, y0 + 0.02); g.lineTo(x1 + o, y1 - 0.02); g.stroke(); } if (crisp) { g.strokeStyle = `rgba(${dark},${(crisp * a).toFixed(3)})`; g.lineWidth = 0.1; g.beginPath(); g.moveTo(x0, y0 + 0.03); g.lineTo(x1, y1 - 0.03); g.stroke(); } }
  g.restore();
}
/** The shadow under each waist pleat. */
function pleatShade(g, k, f, much = 1) { if (k.part !== "shorts-base") return; for (const s of [1, -1]) for (const o of f.pleats) { const pts = []; for (let y = 107; y >= o.to; y -= 0.7) pts.push([s * o.x(y) - s * 0.35, y, much * clamp((y - o.to) / (100 - o.to)) ** 0.8]); shade(g, pts, { side: -s, w: 1.3 }); } }
/** A pressed crease: a fine bright edge with shade on its inner side. */
function pressed(g, f, y1, y0) { for (const s of [1, -1]) { const pts = []; for (let y = y1; y >= y0 - 1; y -= 1) pts.push([s * f.mid(y), y, clamp((y1 - y) / 12)]); shade(g, pts, { side: -s, w: 2.2, k: 0.13, crisp: 0.13 }); draw.path(g, pts.filter((p) => p[2] > 0.5).map(([x, y]) => [x + s * 0.12, y]), "rgba(255,255,255,.16)", 0.14); } }
/** The front seam and the edge of the fly. */
function flyShade(g, k, plain = false) { if (k.part !== "shorts-base") return; draw.seam(g, [[0, 108], [0, 82]]); if (plain) draw.seam(g, bend([[-3, 108], [-3, 93.5], [-2.7, 90.8], [-1.6, 88.8], [-0.2, 88]]), { dark: "rgba(20,14,10,.2)", light: "rgba(255,255,255,.1)", width: 0.11 }); }
/** A stitched fly. */
function fly(k, thread) { const y = waistline(k)(0) - 4, P = k.line(bend([[-3, y - 0.3], [-3, 93.5], [-2.7, 90.6], [-1.6, 88.4], [-0.2, 87.6]]), { step: 0.4 }); sew(k, P, thread); sew(k, beside(P, 0.5), thread); sew(k, k.line([[0.42, y], [0.42, 83]], { step: 0.4 }), thread); }
/** Slanting front pockets: a sewn edge from the waistband to the side seam. */
function slants(k, f, thread, { flap = false } = {}) {
  const Y = waistline(k); for (const s of [1, -1]) {
    const a = angleOf(k, s * 9.6), y = Y(a) - 3.7, low = min(y - 9, 90), pts = Array.from({ length: 22 }, (_, i) => { const t = i / 21, q = quick(k)(0, lerp(y, low, t), -0.8, sin((lerp(a, s * 84, t ** 1.15) * PI) / 180), cos((lerp(a, s * 84, t ** 1.15) * PI) / 180)); return q; }).filter(Boolean), P = smooth(pts, 3);
    strip(k, P, 0.5, "cloth", { lift: 0.02, thick: 0.13 }); if (thread) { sew(k, beside(P, s * -0.75), thread); sew(k, beside(P, s * -1.25), thread); } if (flap) sew(k, beside(P, s * -2.6), thread);
  }
}
/** Seam ridges down the legs at a given angle (0 = the front line, 180 = the back). */
function ridges(k, f, deg) { sideSeams(k, f, null, { deg, y1: 0 }); }

// ---- made-up parts -------------------------------------------------------------------------------------
/** A net of cloth round one leg: rows = [height, distance from the leg (or a function of the angle)]. */
function round1(k, f, s, rows, n = 108, mat = "cloth") {
  const out = [], net = []; let arc = null; for (const [y, h] of rows) { const row = [], o = []; let last = null; for (let i = 0; i < n; i++) { const a = (i / n) * 360, q = onLeg(k, f, s, a, clamp(y, k.bottom + 0.06, k.top - 0.06)) || last; if (!q) { last = null; continue; } last = q; const d = typeof h === "function" ? h(a) : h; const p = vec.add(q.p, q.n, d); p[1] = y; row.push(p); o.push(q.n); } if (row.length !== n) continue; if (!arc) { arc = [0]; for (let i = 1; i <= n; i++) arc.push(arc[i - 1] + hypot(...vec.sub(row[i % n], row[i - 1]))); } net.push(row); out.push(o); }
  if (net.length > 1) k.net(net, mat, { wrap: true, out, uv: (i, j) => [arc[j], rows[i][0]] });
}
/** Turn-ups: the hem folded back up on itself, `deep` cm. */
function turnUps(k, f, deep, { stitch = null } = {}) {
  const y0 = k.bottom, y1 = y0 + deep; for (const s of [1, -1]) { round1(k, f, s, [[y1 - 0.25, 0], [y1, 0.42], [y1 - 0.12, 0.6], [y1 - deep * 0.4, 0.62], [y0 + 0.5, 0.6], [y0 + 0.02, 0.5], [y0 - 0.12, 0.25], [y0 + 0.02, -0.05]]);
    if (stitch) { const ring = Array.from({ length: 97 }, (_, i) => onLeg(k, f, s, (i / 96) * 360, y1 - 0.7)).filter(Boolean); sew(k, lifted(ring, 0.6), stitch); } }
}
/** A ribbed elastic cuff from the end of the leg up to y1. */
function elastic(k, f, y1) { const y0 = k.bottom; for (const s of [1, -1]) { const h = (d) => (a) => d + 0.16 * cos((a * PI * 34) / 180); round1(k, f, s, [[y1, -0.1], [y1 - 0.1, h(0.4)], [y1 - 0.9, h(0.5)], [(y0 + y1) / 2, h(0.42)], [y0 + 0.7, h(0.5)], [y0 + 0.1, h(0.4)], [y0 - 0.05, -0.1]], 204); } }
/** A box-shaped pocket on the outside of the leg: a = [from, to] in degrees from the front, y = [top, bottom]. */
function box(k, f, s, a, y, deep, { mat = "cloth", sag = 0, slope = 0 } = {}) {
  const U = [0, 0, 0.03, 0.09, 0.2, 0.35, 0.5, 0.65, 0.8, 0.91, 0.97, 1, 1], hu = U.map((_, i) => (i === 0 || i === U.length - 1 ? -0.1 : i === 1 || i === U.length - 2 ? 0.6 : i === 2 || i === U.length - 3 ? 0.9 : 1)), net = [], out = [];
  for (let i = 0; i < U.length; i++) { const row = [], o = []; for (let j = 0; j < U.length; j++) { const q = onLeg(k, f, s, lerp(a[0], a[1], U[j]), clamp(lerp(y[0], y[1], U[i]) - slope * U[j], k.bottom + 0.1, k.top - 0.1)); if (!q) return; const m = min(hu[i], hu[j]); o.push(q.n); row.push(vec.add(q.p, q.n, m < 0 ? m : deep * m + sag * m * sin(PI * U[j]) * U[i])); } net.push(row); out.push(o); }
  k.net(net, mat, { out, uv: (i, j) => [U[j] * 13, -U[i] * (y[0] - y[1])] });
}
/** A cargo pocket with a pleat down its middle and a buttoned flap. */
function cargo(k, f, s, thread) {
  const A = [30, 84], y = [69.6, 52.5], P = (u, v, h) => { const q = onLeg(k, f, s, lerp(A[0], A[1], u), lerp(y[0], y[1], v)); return q ? { p: vec.add(q.p, q.n, h), n: q.n } : null; }, run = (list, h) => sew(k, list.map(([u, v]) => P(u, v, h)).filter(Boolean), thread), to = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  box(k, f, s, A, y, 1.1, { sag: 0.5 }); box(k, f, s, [A[0] - 2, A[1] + 2], [71.4, 65.2], 1.75, {});
  run(to(14, (t) => [0.06, lerp(0.3, 0.95, t)]), 1.16); run(to(14, (t) => [0.94, lerp(0.3, 0.95, t)]), 1.16); run(to(12, (t) => [lerp(0.06, 0.94, t), 0.94]), 1.4);
  for (const u of [0.38, 0.62]) { const q = to(12, (t) => P(u, lerp(0.28, 0.93, t), 1.36)).filter(Boolean); k.cord(q, 0.12, "cloth", { lift: 0.02, sides: 5 }); }
  const F = (u, y, h) => { const q = onLeg(k, f, s, lerp(A[0] - 2, A[1] + 2, u), y); return q ? { p: vec.add(q.p, q.n, h), n: q.n } : null; }; for (const d of [0.45, 0.95]) sew(k, to(16, (t) => F(lerp(0.05, 0.95, t), 65.2 + d, 1.78)).filter(Boolean), thread); sew(k, to(16, (t) => F(lerp(0.05, 0.95, t), 70.7, 1.78)).filter(Boolean), thread);
  for (const u of [0.14, 0.86]) k.button(F(u, 67.2, 1.78), 0.62, { color: "#3a3423", rough: 0.45 }, { holes: 4, lift: 0.02 });
}
/** Webbing straps: from the waist through a D-ring and a slide, with a long loose end. */
function straps(k) {
  const web = { color: "#1d1d20", rough: 0.62, sheen: 0.25 }, rib = "#34343a", Y = waistline.call(null, k), base = k.part === "shorts-base"; const lay = (pts, w, lift) => { const P = smooth(k.line(bend(pts), { step: 0.35 }), 2); if (P.length < 4) return; strip(k, P, w, web, { lift, thick: 0.16 }); for (const d of [-0.36, 0.36]) sew(k, beside(P, d * w), rib, { lift: lift + 0.17, long: 0.5, gap: 0.12, r: 0.04 }); };
  for (const s of [1, -1]) {
    if (base) { const y = Y(angleOf(k, s * 6.6)) - 2.2, r = y - 9.5; lay([[s * 6.4, y], [s * 7.2, (y + r) / 2], [s * 8.2, r]], 2.5, 0.4); dRing(k, k.front(s * 8.3, r - 0.6), 1.55, s * 0.15); lay([[s * 8.5, r - 0.9], [s * 11.4, 84], [s * 14.6, 76], [s * 16.2, 71.6]], 2.5, 0.35); }
    else { lay([[s * 16, 72.2], [s * 17.6, 66]], 2.5, 0.35); slide(k, k.front(s * 17.8, 65.2), 2.9, 2, s * 0.24); lay([[s * 18, 65.4], [s * 21.4, 56], [s * 24.6, 46], [s * 26, 40.6]], 2.5, 0.5); lay([[s * 17, 64.6], [s * 16.8, 54], [s * 16.2, 42], [s * 15.6, 34]], 2.5, 0.3); }
  }
}
const frameAt = (q, turn = 0) => { const U0 = vec.unit(vec.add([0, 1, 0], q.n, -q.n[1])), X0 = vec.cross(U0, q.n), c = cos(turn), d = sin(turn), X = vec.add(X0.map((v) => v * c), U0, d), U = vec.add(U0.map((v) => v * c), X0, -d); return (x, y, z = 0) => ({ p: vec.add(vec.add(vec.add(q.p, X, x), U, y), q.n, z), n: q.n }); };
/** A D-ring lying on the cloth, its straight side up. */
function dRing(k, q, r, turn = 0) { if (!q) return; const P = frameAt(q, turn), pts = [...Array.from({ length: 17 }, (_, i) => { const a = PI + (i / 16) * PI; return P(cos(a) * r, sin(a) * r * 1.05, 0.55); }), ...Array.from({ length: 5 }, (_, i) => P(lerp(r, -r, (i + 0.5) / 5), 0.12, 0.62))]; k.cord(pts, 0.17, STEEL, { lift: 0, closed: true, sides: 8 }); }
/** A slide buckle: a flat frame with a middle bar. */
function slide(k, q, w, h, turn = 0) { if (!q) return; const P = frameAt(q, turn), pts = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, y], i, A) => { const [u, v] = A[(i + 1) % 4]; for (let j = 0; j < 6; j++) pts.push(P((lerp(x, u, (j + 0.5) / 6) * w) / 2, (lerp(y, v, (j + 0.5) / 6) * h) / 2, 0.72)); }); k.cord(smooth(pts, 1, true), 0.17, STEEL, { lift: 0, closed: true, sides: 8 }); k.cord([P(-w / 2, 0, 0.78), P(w / 2, 0, 0.78)], 0.13, STEEL, { lift: 0 }); }
/** A metal zip round each thigh, over the join of the two parts, with its puller at the front. */
function thighZip(k, f) {
  const metal = { color: "#c9ccd2", metal: 1, rough: 0.28 }, tape = { color: "#5d646c", rough: 0.8 }; for (const s of [1, -1]) {
    const ring = resample(Array.from({ length: 120 }, (_, i) => onLeg(k, f, s, (i / 120) * 360, 72.7)).filter(Boolean), 230, true); if (ring.length < 200) continue; const shut = [...ring, ring[0]];
    strip(k, shut.map((q) => ({ p: [q.p[0], q.p[1] - 0.45, q.p[2]], n: q.n })), 1.5, tape, { lift: 0.04, thick: 0.1, ends: false }); for (const d of [0.55, -1.45]) k.cord(shut.map((q) => ({ p: [q.p[0], q.p[1] + d, q.p[2]], n: q.n })), 0.12, "cloth", { lift: 0.14, sides: 5 });
    ring.forEach((q, i) => { const e = i % 2 ? 0.1 : -0.1; k.cord([{ p: [q.p[0], q.p[1] - 0.45 - 0.22 + e, q.p[2]], n: q.n }, { p: [q.p[0], q.p[1] - 0.45 + 0.22 + e, q.p[2]], n: q.n }], 0.105, metal, { lift: 0.17, sides: 4 }); });
    const q = onLeg(k, f, s, 4, 72.2); if (q) { const P = frameAt(q); k.cord([P(-0.75, 0, 0.35), P(0, 0, 0.42), P(0.75, 0, 0.35)], 0.36, metal, { lift: 0, sides: 8 }); k.cord([P(0, -0.2, 0.55), P(0, -0.9, 0.5)], 0.15, metal, { lift: 0 }); k.cord([P(-0.42, -1, 0.42), P(-0.5, -2.8, 0.4), P(0, -3.3, 0.4), P(0.5, -2.8, 0.4), P(0.42, -1, 0.42)], 0.13, metal, { lift: 0, closed: true, sides: 6 }); }
  }
}

// ---- embroidery and mending ------------------------------------------------------------------------------
/** Gold scrollwork round a flared hem, drawn as seen on the leg: narrower towards its sides, so it wraps. */
function damask(g, f) {
  const G = ["#c9a253", "#7d5a22", "#f0d590"], y0 = 9.2, R = 13.4; for (const s of [1, -1]) {
    const M = (u, v) => { const y = y0 + v, a = clamp(u / R, -1.5, 1.5), m = f.mid(y); return [s * (m + (f.wide(y) - m) * sin(a) * 0.985), y]; }, line = (pts, w) => { const q = bend(pts, 6).map(([u, v]) => M(u, v)); draw.path(g, q, G[1], w * 1.35); draw.path(g, q, G[0], w); g.save(); g.setLineDash([0.16, 0.12]); draw.path(g, q, G[2], w * 0.4); g.restore(); };
    const leaf = (u, v, len, a, wide = 0.32, b = 0.1) => { const P = (t, w) => { const e = w + b * sin(t * PI); return M(u + (cos(a) * t - sin(a) * e) * len, v + (sin(a) * t + cos(a) * e) * len); }, side = (d) => Array.from({ length: 11 }, (_, i) => P(i / 10, d * wide * sin(PI * (i / 10) ** 0.8) ** 0.9)), vein = Array.from({ length: 11 }, (_, i) => P(i / 10, 0)); draw.sewn(g, [...vein, ...side(1).reverse()], G, { angle: a + 0.7, gap: 0.08 }); draw.sewn(g, [...vein, ...side(-1).reverse()], [G[0], G[1], G[0]], { angle: a - 0.7, gap: 0.08 }); };
    const curl = (u, v, r, d, turn, w = 0.24) => line(Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = turn + d * t * 4.6, q = r * (1 - 0.72 * t); return [u + cos(a) * q, v + sin(a) * q]; }), w), dot = (u, v, r) => { const [x, y] = M(u, v); draw.sewn(g, Array.from({ length: 12 }, (_, i) => [x + cos((i / 12) * 2 * PI) * r, y + sin((i / 12) * 2 * PI) * r]), G, { angle: 0.5, gap: 0.07 }); };
    // the border: two cords with small beads between them
    for (const v of [0.35, 1.75]) line(Array.from({ length: 30 }, (_, i) => [lerp(-R * 1.45, R * 1.45, i / 29), v]), 0.26); for (let u = -19; u <= 19; u += 0.95) dot(u, 1.05, 0.24);
    const step = 10.5; for (let i = -2; i <= 2; i++) { const c = i * step * 0.5, big = i % 2 === 0, h = big ? 1 : 0.66, q = (u, v) => [c + u * h, 1.9 + v * h];
      line([q(0, 0), q(0, 3), q(0, 6.4)], 0.26 * (big ? 1 : 0.85)); leaf(...q(0, 6.2), 4.4 * h, PI / 2, 0.24, 0); for (const d of [1, -1]) { leaf(...q(0, 5.6), 2.9 * h, PI / 2 - d * 0.62, 0.28, -d * 0.16); leaf(...q(0, 3.6), 2.6 * h, PI / 2 - d * 1.05, 0.3, -d * 0.2); curl(...q(d * 1.75, 2.1), 1.55 * h, d, d > 0 ? PI : 0); leaf(...q(d * 0.4, 0.5), 2.3 * h, PI / 2 - d * 1.25, 0.26, d * 0.16); if (big) { curl(...q(d * 3.5, 1.5), 1.05, -d, d > 0 ? PI : 0, 0.2); dot(...q(d * 2.5, 4.9), 0.3); line([q(d * 0.2, 3), q(d * 1.5, 4.3), q(d * 2.4, 4.8)], 0.18); } } dot(...q(0, 11), 0.34 * h + 0.06); }
  }
}
/** A branch of white blossom climbing one leg. */
function blossom(g) {
  const W = ["#f4eee0", "#cbbd9f", "#ffffff"], B = "#d8c9a6", D = "#a08c62", twig = (pts, w0, w1) => { const q = bend(pts, 7), n = q.length; for (let i = 1; i < n; i++) { const w = lerp(w0, w1, i / n); draw.path(g, [q[i - 1], q[i]], D, w * 1.3); } for (let i = 1; i < n; i++) { const w = lerp(w0, w1, i / n), a = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]); draw.path(g, [q[i - 1], q[i]], B, w); for (const o of [-0.28, 0.05, 0.32]) draw.path(g, [[q[i - 1][0] - sin(a) * w * o, q[i - 1][1] + cos(a) * w * o], [q[i][0] - sin(a) * w * o, q[i][1] + cos(a) * w * o]], o > 0.1 ? "#f0e6cb" : o < 0 ? "#b7a478" : "#e2d5b4", w * 0.12); } };
  twig([[21.6, 47.4], [20.2, 53], [17.4, 58.6], [15.6, 64], [16.2, 69.6], [14, 75.4], [10.8, 80.4], [10.4, 86], [9, 91]], 0.95, 0.26);
  const side = [[[18.6, 56.4], [14.6, 58], [11.6, 57]], [[17, 59.4], [20, 63], [20.6, 66]], [[15.7, 65], [11.6, 67], [8.2, 66.4]], [[16.2, 69], [19, 72.4], [19.4, 76]], [[14, 75.4], [9.4, 75.2], [6, 77]], [[11.4, 79.6], [14.4, 83], [15.2, 86]], [[10.4, 85], [7.2, 87], [5.8, 89.6]], [[10, 88], [12, 91], [12.6, 93]]]; for (const p of side) twig(p, 0.42, 0.18);
  const bloom = (x, y, r, t) => { for (let i = 0; i < 5; i++) { const k = (i * 2) % 5, a = t + (k / 5) * 2 * PI; draw.sewn(g, draw.petal(x, y, r, a, 1.12, { ruffle: 0.03, point: -0.1, seed: k + r }), W, { from: [x, y], core: 0.32, gap: 0.07, rim: 0.7 }); } for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + t, q = r * 0.42; draw.path(g, [[x, y], [x + cos(a) * q, y + sin(a) * q]], "#b5764a", 0.05); g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q, 0.09, 0, 7); g.fillStyle = "#c98a3e"; g.fill(); } draw.sewn(g, Array.from({ length: 10 }, (_, i) => [x + cos((i / 10) * 2 * PI) * r * 0.15, y + sin((i / 10) * 2 * PI) * r * 0.15]), ["#a8623e", "#6f3a22", "#d19a62"], { gap: 0.05 }); };
  const leaf = (x, y, l, a) => draw.sewnLeaf(g, x, y, l, a, ["#e6dcc0", "#a8976c", "#f7f0dc"], { gap: 0.07 });
  for (const [x, y, l, a] of [[19.4, 54.6, 2, 0.2], [16.2, 61.4, 1.9, 2.8], [15.8, 67, 1.8, 0.4], [15.2, 72.4, 1.8, 0.5], [12.6, 77.6, 1.9, 0.6], [10.5, 83, 1.7, 2.9], [9.8, 88.6, 1.6, 2.4], [20.4, 64.8, 1.6, 2.5], [9, 66.4, 1.6, 2.4], [7, 76.4, 1.6, 3.6], [19.3, 75, 1.5, 0.3], [14.8, 84.6, 1.5, 0.2]]) leaf(x, y, l, a);
  for (const [x, y, r, t] of [[11.4, 57, 2.3, 0.3], [20.8, 66.6, 2.2, 1.1], [8, 66.6, 2.7, 0.7], [19.6, 76.8, 2.1, 0.2], [14.3, 74.6, 2, 0.9], [5.8, 77.4, 2.1, 1.4], [15.4, 86.8, 1.9, 0.5], [5.6, 90, 1.7, 0.1], [17.2, 59.8, 1.8, 0.4], [10.6, 81.6, 1.7, 1.2]]) bloom(x, y, r, t);
  for (const [x, y, a] of [[8.9, 91.8, 1.8], [12.7, 93.6, 1.3], [13.4, 55.6, 3.6], [6.6, 64.4, 3.9], [21.4, 69, 0.8]]) draw.bud(g, x, y, 1.05, a, W, ["#c9bb94", "#8f7d54", "#e8dfc4"]);
}
// the mended places: centre, size, turn, how deep the indigo is (0 = a pale patch), and the stitch pattern
const PATCHES = [{ x: -13, y: 84, w: 10, h: 11.5, r: 0.03, ink: 0, by: "rows" }, { x: 15.4, y: 74.5, w: 10, h: 10.5, r: 0.05, ink: 0.86, by: "rows" }, { x: -15.4, y: 53, w: 13.5, h: 15.5, r: -0.03, ink: 0.8, by: "cross" }, { x: -11.4, y: 40.4, w: 9, h: 9.4, r: 0.02, ink: 0, by: "rows" }, { x: 9.6, y: 48, w: 9.4, h: 9.4, r: -0.05, ink: 0.18, by: "cross" }, { x: 14.6, y: 35, w: 13, h: 9.5, r: 0.03, ink: 0.86, by: "waves" }];
const inPatch = ({ x, y, r }) => { const c = cos(r), d = sin(r); return (u, v) => [x + u * c - v * d, y + u * d + v * c]; };
/** One patch as cloth: its own colour over the weave, a frayed edge, the shadow it casts. */
function patch(g, q) {
  const P = inPatch(q), { w, h, ink } = q, r = dice(round(q.x * 7 + q.y * 3 + 900)), a = w / 2, b = h / 2; g.save(); const edge = []; for (const [u0, v0, u1, v1] of [[-a, b, a, b], [a, b, a, -b], [a, -b, -a, -b], [-a, -b, -a, b]]) for (let i = 0; i < 24; i++) { const t = i / 24, e = 0.1 * (r() - 0.5); edge.push(P(lerp(u0, u1, t) + e, lerp(v0, v1, t) + e)); }
  const body = (d) => { g.beginPath(); edge.forEach(([x, y], i) => (i ? g.lineTo(x + d, y - d) : g.moveTo(x + d, y - d))); g.closePath(); }; for (let i = 5; i > 0; i--) { body(i * 0.07); g.fillStyle = "rgba(12,18,34,.09)"; g.fill(); }
  body(0); g.fillStyle = ink ? `rgba(24,46,86,${ink})` : "rgba(226,232,236,.4)"; g.fill(); body(0); g.clip(); for (let i = 0; i < 260; i++) { const u = (r() - 0.5) * w, v = (r() - 0.5) * h, l = 0.6 + 2 * r(); draw.path(g, r() < 0.5 ? [P(u, v), P(u + l, v)] : [P(u, v), P(u, v + l)], r() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(8,14,30,.09)", 0.1); } g.restore();
  for (let i = 0; i < edge.length; i++) { const [x, y] = edge[i], t = r() * 6.3, l = 0.12 + 0.25 * r(); if (r() < 0.75) draw.path(g, [[x, y], [x + cos(t) * l, y + sin(t) * l]], ink > 0.5 ? "rgba(190,205,226,.7)" : "rgba(240,242,240,.7)", 0.05); }
}
/** The sashiko on a patch: single white running stitches, and the row that holds its edge. */
function mend(k, q) {
  const P = inPatch(q), { w, h, by } = q, a = w / 2 - 0.55, b = h / 2 - 0.55, r = dice(round(q.x * 5 + q.y + 400)), T = q.ink ? "#eef0ea" : "#f6f4ec", one = (u, v, du, dv, thick = 0.075) => { const e = () => (r() - 0.5) * 0.09, A = [[u - du / 2 + e(), v - dv / 2 + e()], [u, v], [u + du / 2 + e(), v + dv / 2 + e()]].map(([x, y]) => k.front(...P(x, y))); if (A.every(Boolean)) k.cord(A.map((o, j) => (j === 1 ? { ...o, p: vec.add(o.p, o.n, 0.04) } : o)), thick, { color: T, rough: 0.7 }, { lift: 0.05, sides: 5 }); };
  for (let u = -a; u <= a + 0.01; u += 0.62) for (const d of [1, -1]) one(u, d * (b + 0.2), 0.36, 0, 0.06); for (let v = -b; v <= b + 0.01; v += 0.62) for (const d of [1, -1]) one(d * (a + 0.2), v, 0, 0.36, 0.06);
  const n = max(4, round((2 * a) / 1.15)), m = max(4, round((2 * b) / 1.05)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = lerp(-a, a, (i + 0.5) / n), v = lerp(-b, b, (j + 0.5) / m); if (by === "rows") one(u, v, 0, 0.55); else if (by === "cross") { one(u, v, 0.44, 0, 0.065); one(u, v, 0, 0.44, 0.065); } else one(u, v + (i % 2 ? 0.16 : -0.16), 0.5, (i % 2 ? -1 : 1) * 0.42); }
}
