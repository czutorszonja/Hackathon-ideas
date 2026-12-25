// Decoration for the marketplace trousers (see decor-kit.js for the tools and the coordinates).
// A pair of trousers is two pieces, the shorts and the legs zipped on below them at y = 72: every width,
// fold, wash and line here is a function of the height alone, so it runs on across that join.
import { draw, lerp, clamp, ease, vec, resample, smooth, dice } from "../decor-kit.js";

const { sin, cos, abs, min, max, hypot, floor, ceil, round, sqrt, exp, PI } = Math;
const GOLD = "#c98f3c", STEEL = { color: "#8d9096", metal: 1, rough: 0.32 }, COPPER = { color: "#b9834a", metal: 0.9, rough: 0.34 };

// ---- the cut of each design ---------------------------------------------------------
// wide: half the width at each height, from the middle to the outer seam; deep: how deep from front to back
// (1 = as at the top of the leg); inner: where the inner seam runs, from the middle; folds: soft folds down
// the leg; crease: how sharp the pressed crease is; crumple: the creases of worn cloth; pleats: at the waist.
// (legs: the built leg, [height, half width, where its crease lies], for a leg that keeps its own mesh)
const FIT = {
  folio: { length: [72, 0.71], wide: [[106, 13.1], [96, 17.8], [88, 20.3], [72, 23.8], [50, 28.6], [27, 32.5]], deep: [[90, 1], [72, 1.03], [27, 1.26]], inner: [[72, 0], [27, 0.7]], crease: [[104, 0], [92, 0.3], [72, 0.8], [27, 1.2]],
    folds: [{ n: 3, ph: 2.2, d: [[80, 0], [50, 0.2], [27, 0.4]] }], crumple: [[104, 0], [92, 0.12], [82, 0.2], [68, 0], [27, 0]], pleats: [{ x: [[108, 5.6], [98, 7.4], [84, 9.4]], d: 0.35, to: 84 }] },
  yard: { spread: 0.014, wide: [[106, 13.1], [96, 17.8], [88, 20.4], [72, 24.2], [52, 28.6], [38, 29.6], [28, 27.2], [20, 20.6], [15, 14], [9, 12.4]], deep: [[92, 1], [72, 1.05], [40, 1.28], [28, 1.18], [20, 0.82], [15, 0.56], [9, 0.5]], inner: [[72, 0], [40, 0.6], [28, 0.7], [20, 1.8], [15, 3.4], [9, 3.6]],
    folds: [{ n: 9, ph: 0.4, uneven: 1.5, d: [[50, 0], [34, 0.5], [23, 1.1], [17, 0.6], [14, 0]] }, { n: 4, ph: 2, lean: 1.8, d: [[96, 0], [80, 0.4], [50, 0.9], [30, 0.9], [18, 0]] }], crumple: [[105, 0], [96, 0.6], [82, 1.3], [60, 1.4], [30, 1.9], [18, 0.6], [14, 0]], pleats: [{ x: [[108, 5.2], [96, 7.6], [76, 10]], d: 1, to: 74 }, { x: [[108, 8.4], [96, 11.4], [82, 14]], d: 0.55, to: 84 }] },
  gantry: { spread: 0.014, wide: [[106, 13.1], [96, 17.8], [88, 20.6], [72, 24.8], [52, 29], [34, 30.4], [22, 28.2], [14, 23.8], [9, 21.8]], deep: [[92, 1], [72, 1.06], [40, 1.28], [22, 1.2], [9, 0.9]], inner: [[72, 0], [40, 0.8], [20, 0.9], [9, 1.6]],
    folds: [{ n: 8, ph: 0.4, uneven: 1.4, d: [[40, 0], [24, 0.8], [15, 1.3], [11.4, 0.5], [9, 0.3]] }, { n: 4, ph: 1.2, lean: -1.6, d: [[96, 0], [76, 0.5], [48, 1], [24, 0.8], [11, 0]] }], crumple: [[105, 0], [96, 0.6], [80, 1.2], [50, 1.5], [28, 1.8], [12, 0.2]], pleats: [{ x: [[108, 5], [96, 6.4], [76, 9]], d: 0.6, to: 78 }] },
  jukebox: { legs: [[70, 18.4, 9.1], [62, 16.6, 8.2], [54, 13.9, 6.65], [46, 13.3, 6.5], [38, 13.9, 6.95], [30, 14.9, 7.6], [22, 16.3, 8.4], [14, 17.3, 9], [6, 18.5, 9.6]],
    wide: [[106, 13.1], [88, 19.2], [72, 18.3], [54, 14.8], [46, 14.9], [30, 20], [14, 25.5], [5, 27.5]], deep: [[80, 1], [40, 1.04], [6, 1.28]],
    folds: [{ n: 5, ph: 0.6, d: [[46, 0], [30, 0.5], [6, 1.3]] }], crumple: [[106, 0], [98, 0.35], [84, 0.5], [64, 0.25], [50, 0.55], [38, 0.35], [20, 0.25], [6, 0]] },
  encore: { wide: [[106, 13.1], [88, 19.1], [72, 18.2], [58, 15.2], [47, 14], [36, 16.8], [26, 21.2], [16, 25.4], [9, 27.6]], deep: [[84, 1], [72, 0.98], [58, 0.86], [47, 0.77], [36, 0.86], [22, 1.06], [9, 1.22]], inner: [[72, 0], [50, 0.5], [36, 1], [9, 0.6]],
    folds: [{ n: 5, ph: 0.2, d: [[48, 0], [34, 0.6], [20, 1.4], [9, 2]] }], crumple: [[106, 0], [98, 0.35], [84, 0.6], [66, 0.3], [50, 0.5], [38, 0.35], [26, 0.15], [16, 0]] },
  ray: { spread: 0.008, wide: [[106, 13.1], [97, 18.4], [88, 21.4], [72, 25.6], [50, 30.8], [25, 35.6], [12, 39], [3, 42]], deep: [[102, 1], [72, 1.12], [40, 1.36], [3, 1.6]], inner: [[72, 0], [40, 0.4], [3, 0.6]],
    folds: [{ n: 8, ph: 0.3, uneven: 1.1, d: [[104, 0.1], [94, 0.5], [72, 1.1], [40, 1.8], [3, 2.8]] }], pleats: [{ x: [[108, 3.6], [98, 5], [60, 9]], d: 0.8, to: 58 }, { x: [[108, 7], [98, 9.4], [60, 16]], d: 0.8, to: 56 }, { x: [[108, 10], [98, 13.6], [66, 22]], d: 0.6, to: 62 }] },
  tram: { wide: [[106, 13.1], [96, 17.8], [88, 20], [72, 20.4], [50, 18.4], [30, 16], [9, 13.6]], deep: [[92, 1], [72, 0.98], [50, 0.86], [30, 0.74], [9, 0.64]], inner: [[72, 0], [50, 0.3], [9, 0.8]], crease: [[104, 0], [92, 0.3], [72, 0.8], [40, 0.9], [9, 0.9]],
    crumple: [[104, 0], [90, 0.1], [81, 0.2], [70, 0], [9, 0]], pleats: [{ x: [[108, 5.4], [98, 7.2], [84, 9.2]], d: 0.75, to: 80 }] },
  orchard: { spread: 0.006, wide: [[106, 13.1], [96, 18.2], [88, 20.8], [72, 23.6], [47.9, 27]], deep: [[92, 1], [72, 1.06], [48, 1.26]], inner: [[72, 0], [48, 0.7]], crease: [[100, 0], [84, 0.4], [48, 0.7]],
    crumple: [[104, 0], [92, 0.15], [80, 0.35], [60, 0.2], [48, 0]], pleats: [{ x: [[108, 5.2], [98, 7], [80, 9.6]], d: 0.95, to: 74 }, { x: [[108, 8.2], [98, 10.8], [84, 13.4]], d: 0.85, to: 80 }] },
  boro: { spread: 0.014, wide: [[106, 13.1], [96, 17.8], [88, 20.6], [72, 25.2], [56, 28.8], [42, 29.6], [28, 26.6], [16, 21.4], [9, 18.6]], deep: [[92, 1], [72, 1.05], [42, 1.26], [28, 1.14], [9, 0.78]], inner: [[72, 0], [40, 0.8], [20, 1], [9, 1.8]],
    folds: [{ n: 3, ph: 1.6, lean: 0.8, d: [[90, 0], [60, 0.4], [30, 0.6], [12, 0.2]] }], crumple: [[106, 0], [97, 0.3], [82, 0.6], [56, 0.5], [34, 0.8], [18, 0.5], [9, 0]] },
  halo: { wide: [[106, 13.1], [96, 17.8], [88, 20.2], [72, 22.8], [50, 27.4], [25, 32], [9, 34.5]], deep: [[92, 1], [72, 1.02], [9, 1.36]], inner: [[72, 0], [9, 0.8]],
    folds: [{ n: 4, ph: 1.4, lean: 0.6, d: [[84, 0], [66, 0.35], [40, 0.8], [9, 1.5]] }], crumple: [[104, 0], [94, 0.45], [82, 0.8], [66, 0.7], [44, 0.9], [24, 0.8], [9, 0.3]], pleats: [{ x: [[108, 6.6], [98, 7.8], [84, 9]], d: 0.35, to: 86 }] },
  // ---- the atelier pieces: one pair of tailored shorts, and legs that zip on inside its hem ----
  // Each is a garment of its own, with its own cloth and its own shape. All four meet at the one ring (RING: at
  // y 72, half width 20.4, depth 0.98, the inner seam at the middle); the legs fall straight for the 2 cm that
  // stand inside the hem of the shorts, and take their own line below it. The shorts' table runs on below the
  // ring for the hem that laps over the legs (see lapDown).
  atlas: { wide: [[106, 13.1], [96, 17.8], [88, 20], [72, 20.4], [64, 20.4]], deep: [[92, 1], [72, 0.98], [64, 0.98]], inner: [[72, 0], [64, 0]],
    crease: [[104, 0], [94, 0.25], [80, 0.7], [64, 0.8]], crumple: [[104, 0], [92, 0.08], [82, 0.14], [72, 0.04], [64, 0]], pleats: [{ x: [[108, 5.4], [98, 7.2], [84, 9.2]], d: 0.75, to: 80 }] },
  meridian: { wide: [[72, 20.4], [70, 20.4], [60, 18.9], [47, 17.6], [30, 16], [16, 14.8], [9, 14.4]], deep: [[72, 0.98], [66, 0.95], [47, 0.84], [30, 0.72], [9, 0.62]], inner: [[72, 0], [66, 0.15], [47, 0.8], [30, 1.5], [9, 2.2]],
    crease: [[72, 0.8], [60, 0.95], [9, 0.95]], crumple: [[72, 0], [60, 0.06], [40, 0.1], [9, 0]] },
  tide: { wide: [[72, 20.4], [70, 20.5], [60, 22.8], [47, 25.6], [30, 28.4], [14, 30.4], [3, 31.2]], deep: [[72, 0.98], [60, 1], [47, 1.03], [30, 1.07], [3, 1.1]], inner: [[72, 0], [60, 0.1], [30, 0.5], [3, 1.1]],
    folds: [{ n: 6, ph: 0.5, uneven: 0.7, d: [[72, 0], [64, 0.15], [47, 0.5], [20, 0.95], [3, 1.3]] }] },
  // (orb: the built leg is cropped; its hem is lifted to mid-calf, the band from 23.6 to 28)
  orb: { length: [72, 0.88], wide: [[72, 20.4], [70, 20.5], [62, 22.2], [52, 24.4], [42, 24.6], [34, 22.4], [29.5, 17.6], [28, 16.2], [23.6, 15.6]], deep: [[72, 0.98], [62, 1.06], [50, 1.18], [42, 1.2], [34, 1.1], [29, 0.86], [23.6, 0.74]],
    inner: [[72, 0], [62, 0], [42, 0.1], [34, 0.3], [29.5, 1.3], [23.6, 1.8]], folds: [{ n: 9, ph: 0.3, uneven: 1.4, d: [[54, 0], [44, 0.5], [34, 1.2], [29.5, 0.6], [28, 0]] }], crumple: [[72, 0], [60, 0.15], [40, 0.25], [30, 0.1], [23.6, 0]] },
  // ---- what the Studio's own patterns draw (plainTrousers): plain shorts and five legs, all on the same ring ----
  "own-shorts": { wide: [[106, 13.1], [96, 17.8], [88, 20], [72, 20.4], [64, 20.4]], deep: [[92, 1], [72, 0.98], [64, 0.98]], inner: [[72, 0], [64, 0]], crumple: [[104, 0], [92, 0.1], [82, 0.2], [72, 0.06], [64, 0]] },
  "own-straight": { wide: [[72, 20.4], [70, 20.4], [60, 19.3], [47, 18.3], [30, 17.2], [9, 16.4]], deep: [[72, 0.98], [66, 0.96], [47, 0.88], [30, 0.8], [9, 0.74]], inner: [[72, 0], [66, 0.1], [47, 0.6], [30, 1], [9, 1.4]], crease: [[72, 0], [67, 0.05], [58, 0.8], [9, 0.95]], crumple: [[72, 0], [60, 0.1], [40, 0.2], [9, 0.05]] },
  "own-tapered": { wide: [[72, 20.4], [70, 20.4], [58, 19.4], [44, 17.4], [30, 15.6], [9, 13.4]], deep: [[72, 0.98], [58, 0.93], [44, 0.83], [30, 0.72], [9, 0.62]], inner: [[72, 0], [50, 0.4], [9, 1.4]], crease: [[72, 0], [67, 0.05], [58, 0.75], [9, 0.9]], crumple: [[72, 0], [60, 0.08], [30, 0.12], [9, 0]] },
  "own-wide": { wide: [[72, 20.4], [70, 20.5], [62, 21.4], [47, 24], [27, 27.6], [9, 30], [3, 30.6]], deep: [[72, 0.98], [60, 1], [47, 1.04], [27, 1.12], [3, 1.18]], inner: [[72, 0], [60, 0.1], [30, 0.5], [3, 1]], crease: [[72, 0], [67, 0.05], [56, 0.7], [3, 0.9]],
    folds: [{ n: 5, ph: 0.5, uneven: 0.7, d: [[72, 0], [64, 0.12], [47, 0.45], [20, 0.85], [3, 1.2]] }] },
  "own-flared": { wide: [[72, 20.4], [70, 20.3], [62, 18.6], [54, 16.9], [47, 16.4], [36, 18.6], [26, 21.8], [16, 25], [9, 27], [3, 28.2]], deep: [[72, 0.98], [62, 0.93], [47, 0.85], [36, 0.94], [22, 1.1], [3, 1.26]], inner: [[72, 0], [50, 0.5], [36, 0.9], [9, 0.6], [3, 0.5]], crease: [[72, 0], [67, 0.05], [56, 0.7], [3, 0.9]],
    folds: [{ n: 5, ph: 0.2, d: [[46, 0], [34, 0.4], [20, 1], [3, 1.6]] }], crumple: [[72, 0], [60, 0.15], [50, 0.3], [38, 0.2], [20, 0]] },
  "own-balloon": { wide: [[72, 20.4], [70, 20.6], [60, 23.6], [50, 26.2], [38, 27.6], [28, 25.6], [21, 21], [17, 16], [14.6, 13.2], [9, 12.8]], deep: [[72, 0.98], [60, 1.06], [40, 1.24], [28, 1.14], [20, 0.86], [15, 0.6], [9, 0.56]], inner: [[72, 0], [40, 0.4], [28, 0.7], [20, 1.8], [15, 3.2], [9, 3.4]],
    folds: [{ n: 9, ph: 0.4, uneven: 1.5, d: [[50, 0], [34, 0.5], [24, 1.1], [18, 0.6], [14.6, 0]] }], crumple: [[72, 0], [60, 0.2], [40, 0.5], [24, 0.4], [15, 0]] },
};
/** The ring all the atelier pieces meet at: [half width, depth, inner seam] at y 72, from a design's table. */
export const RING = Object.freeze({ y: 72, wide: 20.4, deep: 0.98, inner: 0 });
export function ringOf(id) { const f = fit(id); return { wide: f.wide(RING.y), deep: f.deep(RING.y), inner: f.inner(RING.y) }; }
export const ATELIER = Object.freeze({ shorts: "atlas", legs: Object.freeze(["meridian", "tide", "orb"]) });

export const trousers = {
  // Folio culottes: wide and cropped, pressed creases, turn-ups, contrast stitching
  folio: {
    cloth: "drill", finish: { wrinkle: 0.1 }, join: "lap", shape: () => lapped("folio"),
    art: { half: 36, front(g, k) { const f = fit("folio"); pleatShade(g, k, f); flyShade(g, k); pressed(g, f, 98, 27); }, back(g, k) { pressed(g, fit("folio"), 92, 27); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("folio"), T = "#b98046"; quick(k); dim(k, f); lapHem(k, f, { stitch: T, at: 3.1 }); if (k.part === "shorts-base") { waistband(k, { w: 3.6, stitch: T, loops: LOOPS }); fly(k, T); slants(k, f, T); } else turnUps(k, f, 7, { stitch: T }); sideSeams(k, f, T, { y1: 34.6 }); },
  },
  // Yard cargos: ballooning drill gathered into elastic, cargo pockets with flaps
  yard: {
    cloth: "drill", join: "lap", finish: { wrinkle: 0.5 }, shape(kind) { this.gather = kind === "trouser-leg" ? { end: 20, k: 0.9 } : null; return lapped("yard", { out: 0.34, inset: 0.3 }); },
    art: { half: 32, front(g, k) { const f = fit("yard"); wash(g, k, 32, (x, y) => worn(f, x, y, 0.5), COTTON); pleatShade(g, k, f); flyShade(g, k); for (const s of [1, -1]) draw.seam(g, bend([[s * 2.6, 47], [s * 8, 44.6], [s * 15, 45.6], [s * 21, 50]])); }, back(g, k) { wash(g, k, 32, (x, y) => worn(fit("yard"), x, y, 0.5), COTTON); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("yard"), T = "#8d8256"; quick(k); dim(k, f); lapHem(k, f, { stitch: T, at: 2.8 }); if (k.part === "shorts-base") { waistband(k, { w: 3.4, stitch: T, loops: LOOPS, button: { r: 0.85, mat: { color: "#3a3423", rough: 0.45 }, holes: 4 } }); fly(k, T); slants(k, f, T); } else { for (const s of [1, -1]) cargo(k, f, s, T); elastic(k, f, 14.6); for (const s of [1, -1]) sew(k, k.line(bend([[s * 2.6, 47.5], [s * 8, 45.1], [s * 15, 46.1], [s * 21, 50.5]]), { step: 0.4 }), T); } sideSeams(k, f, T, { deg: 97, y1: 16 }); },
  },
  // Gantry trousers: black denim, webbing straps through D-rings and slides
  gantry: {
    cloth: "denim", join: "lap", shape(kind) { this.gather = kind === "trouser-leg" ? { end: 16, k: 0.9 } : null; return lapped("gantry", { out: 0.34, inset: 0.3 }); },
    art: { half: 33, front(g, k) { flyShade(g, k, false, 0.07); for (const s of [1, -1]) { draw.seam(g, bend([[s * 2.4, 52], [s * 9, 50.4], [s * 18, 51.4], [s * 28.4, 55.4]]), { light: "rgba(255,255,255,.09)" }); draw.seam(g, bend([[s * 2, 30], [s * 12, 31.6], [s * 21, 35], [s * 29.6, 40]]), { light: "rgba(255,255,255,.09)" }); } }, back(g, k) { draw.seam(g, [[0, 108], [0, 82]], { light: "rgba(255,255,255,.07)" }); } },
    build(k) {
      const f = fit("gantry"), T = "#57575e"; quick(k); dim(k, f); lapHem(k, f, { stitch: T, at: 2.8 });
      if (k.part === "shorts-base") { waistband(k, { w: 3.6, stitch: T, loops: [-33, 33, -88, 88, 150, -150], loopW: 1.5, button: { r: 0.8, mat: { color: "#2a2a2d", metal: 0.6, rough: 0.45 } } }); fly(k, T); slants(k, f, T); } else { turnUps(k, f, 2.6, { thick: 0.5 }); for (const s of [1, -1]) for (const L of [[[s * 2.4, 52.5], [s * 9, 50.9], [s * 18, 51.9], [s * 27.6, 55.4]], [[s * 2, 30.5], [s * 12, 32.1], [s * 21, 35.5], [s * 28.6, 39.8]]]) sew(k, k.line(bend(L), { step: 0.4 }), T); }
      straps(k); sideSeams(k, f, T, { deg: 96, y1: 10 });
    },
  },
  // Jukebox flares: washed denim, five pockets, fly, topstitching in gold
  jukebox: {
    cloth: "denim", join: "lap", shape: () => lapped("jukebox"),
    art: { half: 31, front(g, k) { const f = fit("jukebox"); wash(g, k, 31, (x, y) => denimWash(f, x, y)); draw.seam(g, [[0, 108], [0, 82]], { width: 0.16 }); if (k.part !== "shorts-base") for (const s of [1, -1]) draw.seam(g, SPLIT(s), { width: 0.16 }); }, back(g, k) { const f = fit("jukebox"); wash(g, k, 31, (x, y) => denimWash(f, x, y, true)); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("jukebox"); quick(k); dim(k, f); lapHem(k, f, { stitch: GOLD, at: 2.2 }); if (k.part === "shorts-base") jeans(k, GOLD); sideSeams(k, f, GOLD); hemStitch(k, GOLD, 1.2);
      if (k.part !== "shorts-base") for (const s of [1, -1]) { const P = k.line(SPLIT(s), { step: 0.4 }); sew(k, beside(P, 0.4), GOLD); sew(k, beside(P, -0.4), GOLD); for (const e of [[[s * 8.95, 16.6], [s * 9.6, 11], [s * 10.7, 5.6]], [[s * 7.9, 16.6], [s * 7.3, 11], [s * 6.2, 5.6]]]) sew(k, k.line(e, { step: 0.4 }), GOLD); } },
  },
  // Encore trousers: velvet flares, gold scrollwork sewn round the hem
  encore: {
    cloth: "velvet", join: "lap", shape: () => lapped("encore"),
    art: { parts: ["trouser-leg"], half: 31, metal: 0.55, rough: 0.46, relief: 0.08, both: true, front(g, k) { damask(g, fit("encore"), hemOf(k)); } },
    build(k) { const f = fit("encore"); quick(k); dim(k, f); lapHem(k, f); if (k.part === "shorts-base") waistband(k, { w: 3.2, thick: 0.26 }); const fine = { mat: { color: "#2a0c22", rough: 0.95 }, r: 0.07, lift: 0.015 }; ridges(k, f, 0, 21.5, fine); sideSeams(k, f, null, { y1: 21, ...fine }); if (k.part !== "shorts-base") gilding(k, f); if (k.part === "shorts-base") k.cord(k.line([[0, waistline(k)(0) - 3.4], [0, 83]], { step: 0.6 }), 0.07, fine.mat, { lift: 0.015, sides: 5 }); },
  },
  // Manta palazzos: a very full fall of satin from waist pleats
  ray: {
    cloth: "satin", join: "lap", shape: () => lapped("ray", { out: 0.34, inset: 0.3 }), finish: { wrinkle: 0.12, rough: 0.39, sheen: 0.12 }, gather: { top: 66, k: 0.6 },
    build(k) { const f = fit("ray"); quick(k); dim(k, f); lapHem(k, f, { thick: 0.14 }); if (k.part === "shorts-base") waistband(k, { w: 3.8, thick: 0.28 }); },
  },
  // Tramline trousers: tailored wool, pressed creases, turn-ups, slant pockets
  tram: {
    cloth: "wool", finish: { wrinkle: 0.1 }, join: "lap", shape: () => lapped("tram"),
    art: { half: 24, front(g, k) { const f = fit("tram"); pleatShade(g, k, f); flyShade(g, k, true); pressed(g, f, 98, 9); }, back(g) { pressed(g, fit("tram"), 92, 9); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("tram"); quick(k); dim(k, f); lapHem(k, f); if (k.part === "shorts-base") { waistband(k, { w: 3.8, loops: LOOPS }); slants(k, f, null); } else turnUps(k, f, 4.6); sideSeams(k, f, null, { y1: 13.8 }); },
  },
  // Orchard Bermudas: a blossom branch sewn up one leg, double pleats
  orchard: {
    cloth: "drill", finish: { wrinkle: 0.25 }, join: "lap", shape: () => lapped("orchard"),
    art: { half: 30, relief: 0.045, rough: 0.7, front(g, k) { const f = fit("orchard"); pleatShade(g, k, f); flyShade(g, k, true); g.save(); if (k.part === "shorts-base") { g.translate(-15.4, 74); g.scale(-0.4, 0.4); } else { g.translate(20.8, 48.4); g.scale(0.4, 0.4); } g.translate(-20.6, -47.4); blossom(g); g.restore(); }, back(g) { draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("orchard"), T = "#8d8256"; quick(k); dim(k, f); lapHem(k, f, { stitch: T, at: 3.2 }); if (k.part === "shorts-base") { waistband(k, { w: 3.6, loops: LOOPS }); slants(k, f, null); } else hemStitch(k, T, 3.2); sideSeams(k, f, null); },
  },
  // Blue hour jeans: light wash, the shorts and the legs each mended on their own with patches and sashiko
  boro: {
    cloth: "denim", finish: { wrinkle: 0.4 }, join: "lap", shape: () => lapped("boro", { out: 0.34, inset: 0.3 }),
    art: { half: 32, front(g, k) { const f = fit("boro"); wash(g, k, 32, (x, y) => denimWash(f, x, y, false, 0.8, 0.1)); draw.seam(g, [[0, 108], [0, 82]], { width: 0.16 }); for (const q of PATCHES) patch(g, q); }, back(g, k) { const f = fit("boro"); wash(g, k, 32, (x, y) => denimWash(f, x, y, true, 0.8, 0.1)); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("boro"); quick(k); dim(k, f); lapHem(k, f, { stitch: "#d9b98a", at: 2.2 }); if (k.part === "shorts-base") jeans(k, "#d9b98a"); sideSeams(k, f, "#d9b98a"); hemStitch(k, "#d9b98a", 1.4); for (const q of PATCHES) mend(k, q); },
  },
  // Halo wide legs: crisp nylon, a metal zip round each thigh
  halo: {
    cloth: "nylon", finish: { rough: 0.3, spec: 1, wrinkle: 0.4, gloss: 1.15 }, join: "lap", shape: () => lapped("halo"),
    art: { half: 37, front(g, k) { const f = fit("halo"); pleatShade(g, k, f, 0.7); flyShade(g, k, true); }, back(g, k) { draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("halo"); quick(k); dim(k, f); lapHem(k, f, { row: 2.6, thick: 0.08 }); if (k.part === "shorts-base") { waistband(k, { w: 3.6, loops: LOOPS }); slants(k, f, null); } ridges(k, f, 0); ridges(k, f, 180); sideSeams(k, f, null); },
  },
  // ---- the atelier pieces (join: "lap": the fastening is inside the construction, see lapDown / lapUp) ----
  // (OWN: their shade is the cloth's own colour, darkened: a brown shade would warm an ink cloth, and band into colours)
  // Atlas shorts: tailored, high in the waist, in ink wool crepe. One soft pleat, slanted pockets, a pressed
  // crease, a plain fly. The hem is faced and laps 1.2 cm over the top of whichever legs are zipped inside it:
  // one row of stitching in the cloth's own tone, 0.7 cm above the fold, is all that shows of the join.
  atlas: {
    cloth: "wool", finish: { wrinkle: 0.1 }, join: "lap", shape: () => lapped("atlas"),
    art: { half: 24, front(g, k) { const f = fit("atlas"); pleatShade(g, k, f, 1, OWN); flyShade(g, k, true); pressed(g, f, 98, 64, OWN); }, back(g) { pressed(g, fit("atlas"), 92, 64, OWN); draw.seam(g, [[0, 108], [0, 82]]); } },
    build(k) { const f = fit("atlas"); quick(k); dim(k, f); if (k.part === "shorts-base") { waistband(k, { w: 3.8, loops: LOOPS }); slants(k, f, null); hemFold(k, f); } sideSeams(k, f, null, { y1: k.bottom + 0.9 }); },
  },
  // Meridian legs: slim and straight, in the same ink wool crepe; on the Atlas shorts, one pair of cigarette trousers
  meridian: {
    cloth: "wool", finish: { wrinkle: 0.1 }, join: "lap", shape: () => lapped("meridian"),
    art: { half: 24, front(g) { pressed(g, fit("meridian"), 71, 9, OWN); }, back(g) { pressed(g, fit("meridian"), 71, 9, OWN); } },
    build(k) { const f = fit("meridian"); quick(k); dim(k, f); lapZip(k, f); hemFold(k, f); sideSeams(k, f, null, { y1: 9.8 }); },
  },
  // Tide legs: palazzo legs to the floor in ivory silk crepe de chine, long soft folds from the hem of the shorts
  tide: {
    cloth: "silk", join: "lap", shape: () => lapped("tide"),
    art: { half: 36, front() {}, back() {} },
    build(k) { const f = fit("tide"); quick(k); dim(k, f, 0.8); lapZip(k, f); hemFold(k, f, { thick: 0.14 }); },
  },
  // Orb legs: a sculptural balloon in garnet cotton velvet, gathered into a flat band at mid-calf
  orb: {
    cloth: "velvet", join: "lap", shape(kind) { this.gather = kind === "trouser-leg" ? { end: 13, k: 0.85 } : null; return lapped("orb"); },
    art: { half: 30, front() {}, back() {} },
    build(k) { const f = fit("orb"); quick(k); dim(k, f); lapZip(k, f); cuffBand(k, f, 28); },
  },
};
/**
 * How trousers and shorts designed in the Studio are drawn: the plain garment its patterns give (a waistband, a turned
 * hem that laps over the zip, side seams, a pressed crease or an ankle band if the cut has one; no pockets, no pleats).
 * {silhouette, length, crease, cuff} of its legs, or {} for shorts alone; null for a cut these lines do not cover.
 */
const LEG_END = { knee: 47.9, cropped: 27.6, ankle: 10.32, floor: 3 };
export function plainTrousers({ silhouette = null, length = "ankle", crease = false, cuff = "none" } = {}) {
  const leg = !silhouette ? null : silhouette === "balloon" ? (cuff === "band" && length === "ankle" ? "own-balloon" : cuff === "band" && length === "cropped" ? "orb" : "") : FIT[`own-${silhouette === "column" ? "straight" : silhouette}`] ? `own-${silhouette === "column" ? "straight" : silhouette}` : "";
  if (leg === "" || (leg && !LEG_END[length]) || (cuff === "band" && silhouette !== "balloon")) return null;
  const of = (kind) => (kind === "shorts-base" ? "own-shorts" : leg), band = leg === "orb" ? 28 : 14.6;
  return {
    calm: 0.3, spans: [[68.1, 110.25], [leg === "orb" ? 23.6 : LEG_END[length], 72.1]], join: "lap",
    shape(kind) { this.gather = kind === "trouser-leg" && cuff === "band" ? { end: 14, k: 0.85 } : undefined; const [move, over] = lapped(of(kind)); return [(p, kit) => { kit.soft = !crease; return move(p, kit); }, over]; },
    art: { half: 32, front(g, k) { if (k.part === "shorts-base") draw.seam(g, [[0, 108], [0, 82]], { light: "rgba(255,255,255,.05)" }); else if (crease) pressed(g, fit(leg), 66, LEG_END[length], OWN); }, back(g, k) { if (k.part === "shorts-base") draw.seam(g, [[0, 108], [0, 82]], { light: "rgba(255,255,255,.05)" }); else if (crease) pressed(g, fit(leg), 66, LEG_END[length], OWN); } },
    build(k) {
      const f = fit(of(k.part)); quick(k); dim(k, f, 0.85); if (k.part === "shorts-base") { waistband(k, { w: 3.8 }); hemFold(k, f); } else { lapZip(k, f); if (cuff === "band") cuffBand(k, f, band); else hemFold(k, f); }
      sideSeams(k, f, null, { y1: k.part === "shorts-base" ? k.bottom + 0.9 : cuff === "band" ? band + 0.6 : k.bottom + 0.4 });
    },
  };
}
// (the shade in the folds comes from the folds' own curves, see `dim`)
for (const r of Object.values(trousers)) r.deep = 0;
const OWN = { dark: [0, 0, 0] }, COTTON = { px: 4, pale: [214, 212, 200], deep: [0, 0, 0] }, LOOPS = [-32, 32, -90, 90, 150, -150], SPLIT = (s) => bend([[s * 6.8, 104], [s * 8.2, 92], [s * 8.5, 72], [s * 7.4, 52], [s * 7.7, 34], [s * 8.4, 16]]);

// ---- the cut: widths, folds, creases ---------------------------------------------------
const HIPS = [[112, 11, 5], [106, 13.1, 6], [100, 16.2, 7.5], [94, 18.3, 8.5], [88, 19.1, 9.1], [82, 19.1, 9.25], [76, 19, 9.2], [72, 18.95, 9.2]];
/** A smooth curve through [height, value] knots, as a quick table (never overshoots). */
function curve(knots, q = 1) {
  const K = knots.map((r) => [r[0], r[q]]).sort((a, b) => a[0] - b[0]), n = K.length, d = K.slice(1).map((b, i) => (b[1] - K[i][1]) / (b[0] - K[i][0])), m = K.map((_, i) => (i === 0 ? d[0] || 0 : i === n - 1 ? d[n - 2] || 0 : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  const at = (y) => { if (y <= K[0][0]) return K[0][1]; if (y >= K[n - 1][0]) return K[n - 1][1]; let i = 0; while (y > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], t = (y - K[i][0]) / h, a = t * t * (3 - 2 * t); return K[i][1] * (1 - a) + K[i + 1][1] * a + h * (t * (1 - t) ** 2 * m[i] - t * t * (1 - t) * m[i + 1]); };
  let T = Float64Array.from({ length: 484 }, (_, i) => at(i / 4)); for (let k = 0; k < 3; k++) { const S = new Float64Array(485); T.forEach((v, i) => { S[i + 1] = S[i] + v; }); T = T.map((_, i) => { const r = min(8, i, 483 - i); return (S[i + r + 1] - S[i - r]) / (2 * r + 1); }); }
  return (y) => { const v = clamp(y, 0.3, 120) * 4, i = floor(v), t = v - i, a = T[i - 1], b = T[i], c = T[i + 1], d = T[i + 2]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
}
const zero = () => 0, fits = new Map();
/** The cut of a design: wide(y), mid(y) (where the crease lies), len(y) and the rest, as curves. */
function fit(id) {
  if (fits.has(id)) return fits.get(id);
  const F = FIT[id], tab = [...HIPS, ...(F.legs || [[0, 18.95, 9.2]])], was = curve(tab, 1), axis = curve(tab, 2), c = (k, d) => (F[k] ? curve(F[k]) : d), [y0, L] = F.length || [0, 1], wide = curve(F.wide), inner = c("inner", zero);
  const len = (y) => (y < y0 ? y0 - (y0 - y) * L : y), back = (y) => (y < y0 ? y0 - (y0 - y) / L : y), across = (x0, y) => inner(y) + (x0 * (wide(y) - inner(y))) / was(back(y));
  const f = { ...F, len, was: (y) => was(y), across, wide, inner, mid: (y) => across(axis(back(y)), y), deep: c("deep", () => 1), crease: c("crease", zero), crumple: c("crumple", zero), folds: (F.folds || []).map((o) => ({ lean: 0, ph: 0, uneven: 1, ...o, d: curve(o.d) })), pleats: (F.pleats || []).map((o) => ({ ...o, x: curve(o.x) })) };
  f.fold = (a, y, s) => { let k = 0; for (const o of f.folds) { const d = o.d(y); if (!d) continue; const q = o.uneven * (0.45 * sin(2 * a + 0.4 + s * 0.3) + 0.3 * sin(3 * a + 1.9)) + o.lean * (y / 40); k += d * (1 + 0.3 * sin(3 * a + 0.8 + s)) * (0.75 + cos(o.n * a + o.ph + s * 0.35 + q) + 0.28 * cos((2 * o.n - 3) * a + 1.7 + q)); } return k; };
  // The built shorts fall straight and the built legs start to widen at y = 72, a bend the light would find. The
  // shorts widen early instead (spread: the legs' slope there, a share of the depth per cm), and the legs carry it on.
  const g = F.spread || 0; f.over = (y, shorts) => (shorts ? 1 + (g * max(0, 90 - y) ** 2) / 36 : 1 + 9 * g * ease((y - 30) / 42));
  fits.set(id, f); return f;
}
/** Moves the cloth of both parts to the design's cut. */
function cut(id) {
  const f = fit(id);
  return [(p, kit) => {
    if (!kit.straight) { straighten(kit); kit.even = evened(kit, f); }
    const s = p[0] < 0 ? -1 : 1, x0 = p[0] * s * kit.even(p[1]), body = Math.atan2(p[0], p[2] + 0.8), y = f.len(p[1]);
    // the waist stays as it is: the widening starts under the waistband
    const t = kit.topAt ? ease((kit.topAt(body) - 3.4 - p[1]) / 6) : 1; const room = kit.topAt ? 0.24 * hip((body * 180) / PI) * ease((p[1] - 90) / 7) * ease((kit.topAt(body) - 0.9 - p[1]) / 1.6) : 0; if (room) { const l = hypot(p[0], p[2] + 0.8) || 1; p = [p[0] + (p[0] / l) * room, p[1], p[2] + ((p[2] + 0.8) / l) * room]; }
    if (!t) return p;
    const m = f.mid(y), z = (p[2] + 0.8) * lerp(1, f.deep(y) * f.over(y, kit.part === "shorts-base"), t); let x = lerp(x0, f.across(x0, y), t); const low = ease((81 - y) / 6);
    const dx = x - m, r = sqrt(dx * dx + z * z) || 1, a = Math.atan2(dx, z), in0 = lerp(ease(x / 5), 1, low), out = lerp(0.12, 1, ease((dx / r + 1) / 1.1)) * in0; let k = 0;
    k += f.fold(a, y, s) * out;
    const cr = kit.soft ? 0 : f.crease(y); if (cr) k += cr * in0 * (exp(-abs(a) / 0.3) + exp(-(PI - abs(a)) / 0.3));
    const w = f.crumple(y); if (w) k += w * out * creased(p[0] + s * 40, y, z);
    // a waist pleat: cloth folded over towards the side, melting away as it falls
    if (z > 0) for (const o of f.pleats) { const fall = clamp((y - o.to) / (100 - o.to)); if (fall <= 0) continue; const e = x - o.x(y); if (e < -4 || e > 5) continue; k += o.d * ease(fall) * ease(z / 4) * exp(-((e / (e < 0 ? lerp(1.5, 0.45, ease(fall * 1.3)) : 1.9)) ** 2)); }
    k *= t; return [s * max(0.02, x + (dx / r) * k), y, z + (z / r) * k - 0.8];
  }];
}
/** Room on the low side of the waist (degrees round the body), where the hem of the top lies thick under the band. */
const hip = (deg) => exp(-(((((((deg + 95) % 360) + 540) % 360) - 180) / 78) ** 4));
/** The built cloth is not equally wide on every body: this gives, by height, what brings its outer edge to the width the tables here count from. */
function evened(kit, f) {
  const { P, I } = kit.surface, y0 = floor(kit.bottom) - 1, W = new Float64Array(140), base = kit.part === "shorts-base", dir = base ? 1 : -1; let low = Infinity, edge = 0; for (const i of I) { const y = P[3 * i + 1], x = abs(P[3 * i]), b = round(y) - y0; if (b >= 0 && b < 140 && x > W[b]) W[b] = x; if (y * dir < low - 0.05) { low = y * dir; edge = 0; } if (y * dir < low + 0.05 && x > edge) edge = x; }
  const got = []; W.forEach((w, i) => { if (w > 5 && !(w < 0.97 * max(W[i - 1] || 0, W[i + 1] || 0))) got.push([i, w]); }); if (got.length < 2) return () => 1;
  const raw = (v) => { if (v <= got[0][0]) return got[0][1]; for (let i = 1; i < got.length; i++) if (v <= got[i][0]) return lerp(got[i - 1][1], got[i][1], (v - got[i - 1][0]) / (got[i][0] - got[i - 1][0])); return got[got.length - 1][1]; };
  const T = Float64Array.from({ length: 562 }, (_, i) => { const v = i / 4, y = y0 + v; let w = (raw(v - 1.5) + raw(v - 0.75) + raw(v) + raw(v + 0.75) + raw(v + 1.5)) / 5; w = lerp(edge, w, ease((y * dir - low) / 3)); return f.was(y) / w; });
  return (y) => { const v = clamp((y - y0) * 4, 0, 560), i = floor(v); return lerp(T[i], T[i + 1], v - i); };
}
/** Even random heights in space, softly joined. */
const GRID = (() => { const r = dice(91), v = Float32Array.from({ length: 32768 }, r); return (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), e = (t) => t * t * (3 - 2 * t), a = e(x - i), b = e(y - j), c = e(z - k), at = (p, q, w) => v[((p & 31) << 10) | ((q & 31) << 5) | (w & 31)], l = (q, w) => at(i, q, w) * (1 - a) + at(i + 1, q, w) * a; return (l(j, k) * (1 - b) + l(j + 1, k) * b) * (1 - c) + (l(j, k + 1) * (1 - b) + l(j + 1, k + 1) * b) * c; }; })();
/** The creases of a worn leg: long soft ridges that climb outwards, 0..1. */
function creased(x, y, z) {
  const u = abs(x > 0 ? x - 40 : x + 40), w = GRID(x / 14, y / 13 + 7, z / 14) - 0.5, ridge = (v, q) => exp(-(((v - 0.52) / q) ** 2));
  return 0.6 * ridge(GRID(x / 24, (y - 0.55 * u) / 8.5 + 1.6 * w, z / 24), 0.17) + 0.4 * ridge(GRID(x / 18 + 9, (y + 0.45 * u) / 10 + w, z / 18 + 5), 0.17);
}
/**
 * The built legs have deep folds of their own with few points in them; here the leg starts again as a clean tube,
 * the ring of its upper seam carried straight down, so the cut above decides every fold. (Same points, same pattern.)
 */
function straighten(kit) {
  kit.straight = true; const { P, N, I } = kit.surface, G = kit.part === "trouser-leg" ? kit.mod.mesh.grids || [] : [], n = P.length / 3;
  if (!G.length) { // the shorts: at the fork the directions are taken from the cloth itself
    const key = new Map(), w = new Int32Array(n), S = new Float64Array(3 * n); for (let i = 0; i < n; i++) { const k = `${round(P[3 * i] * 20)},${round(P[3 * i + 1] * 20)},${round(P[3 * i + 2] * 20)}`; if (!key.has(k)) key.set(k, i); w[i] = key.get(k); }
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]].map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]), g = vec.cross(vec.sub(b, a), vec.sub(c, a)); for (let e = 0; e < 3; e++) for (let o = 0; o < 3; o++) S[3 * w[I[t + e]] + o] += g[o]; }
    for (let i = 0; i < n; i++) { const g = [S[3 * w[i]], S[3 * w[i] + 1], S[3 * w[i] + 2]]; if (hypot(...g) < 1e-9) continue; const u = vec.unit(g); if (u[0] * N[3 * i] + u[1] * N[3 * i + 1] + u[2] * N[3 * i + 2] < 0.6) for (let o = 0; o < 3; o++) N[3 * i + o] = u[o]; }
    return;
  }
  for (const field of ["legR", "legL"]) {
    const own = G.filter((g) => g.field === field), main = own.find((g) => g.rows > 4); if (!main) continue; const wide = main.cols + (main.gaps ? main.gaps.length : 0), at = (c) => [P[3 * (main.start + c)], P[3 * (main.start + c) + 2]], ring = Array.from({ length: wide }, (_, c) => at(c)), s = ring.reduce((q, v) => q + v[0], 0) < 0 ? -1 : 1;
    const seen = []; const slot = ring.map((v) => { const l = seen[seen.length - 1]; if (!l || hypot(v[0] - l[0], v[1] - l[1]) > 0.02) seen.push(v); return seen.length - 1; }), shut = hypot(seen[0][0] - seen[seen.length - 1][0], seen[0][1] - seen[seen.length - 1][1]) < 0.02, m = seen.length - (shut ? 1 : 0), get = (i) => seen[((i % m) + m) % m];
    let dir = Array.from({ length: m }, (_, i) => { const a = get(i - 1), b = get(i + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; let q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; const v = get(i); if (q[0] * (v[0] - s * 9.2) + q[1] * (v[1] + 0.8) < 0) q = [-q[0], -q[1]]; return q; }); dir = dir.map((q, i) => { const a = dir[(i + m - 1) % m], b = dir[(i + 1) % m], v = [q[0] * 2 + a[0] + b[0], q[1] * 2 + a[1] + b[1]], l = hypot(...v) || 1; return [v[0] / l, v[1] / l]; });
    for (const g of own) { const hem = g !== main; for (let r = hem ? 0 : 1; r < g.rows; r++) for (let c = 0; c < wide; c++) { const i = 3 * (g.start + r * wide + c), q = dir[slot[c] % m], v = ring[c], d = hem ? -0.3 : 0; P[i] = v[0] + q[0] * d; P[i + 2] = v[1] + q[1] * d; const o = hem ? -1 : 1, t = hem ? 1 : ease(r / 6), j = 3 * (main.start + c), u = vec.unit([lerp(N[j], q[0], t), lerp(N[j + 1], 0, t), lerp(N[j + 2], q[1], t)]); N[i] = u[0] * o; N[i + 1] = u[1] * o; N[i + 2] = u[2] * o; } }
  }
}

// ---- finding places quickly ---------------------------------------------------------------
/** The kit looks through a whole slice of the cloth for each point; this looks only where the ray goes. */
function quick(k) {
  const S = k.surface, { P, N, I } = S; if (S.quick) return S.quick; const T = I.length / 3, H = 2, lo = floor(-400), from = new Int32Array(1602), top = (t) => max(P[3 * I[3 * t] + 1], P[3 * I[3 * t + 1] + 1], P[3 * I[3 * t + 2] + 1]), low = (t) => min(P[3 * I[3 * t] + 1], P[3 * I[3 * t + 1] + 1], P[3 * I[3 * t + 2] + 1]), row = (y) => clamp(floor(y * H) - lo, 0, 1599);
  for (let t = 0; t < T; t++) for (let r = row(low(t)); r <= row(top(t)); r++) from[r + 2]++; for (let r = 1; r < 1602; r++) from[r] += from[r - 1]; const list = new Int32Array(from[1601]); for (let t = 0; t < T; t++) for (let r = row(low(t)); r <= row(top(t)); r++) list[from[r + 1]++] = t;
  const hit = (ox, y, oz, dx, dz, side = 0) => {
    let far = -1, best = null; const e0 = 1e-3;
    for (let q = from[row(y)], end = from[row(y) + 1]; q < end; q++) {
      const t = 3 * list[q], a = I[t], b = I[t + 1], c = I[t + 2], ya = P[3 * a + 1] - y, yb = P[3 * b + 1] - y, yc = P[3 * c + 1] - y; if ((ya > 0 && yb > 0 && yc > 0) || (ya < 0 && yb < 0 && yc < 0)) continue;
      const xa = P[3 * a], xb = P[3 * b], xc = P[3 * c], ca = (xa - ox) * dz - (P[3 * a + 2] - oz) * dx, cb = (xb - ox) * dz - (P[3 * b + 2] - oz) * dx, cc = (xc - ox) * dz - (P[3 * c + 2] - oz) * dx; if ((ca > e0 && cb > e0 && cc > e0) || (ca < -e0 && cb < -e0 && cc < -e0)) continue;
      if ((side > 0 && xa < 0 && xb < 0 && xc < 0) || (side < 0 && xa > 0 && xb > 0 && xc > 0)) continue;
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
function sew(k, path, color, { long = 0.42, gap = 0.23, r = 0.05, lift = 0.05 } = {}) {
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
  const Y = waistline(k), N = 144, clear = (deg, d) => 0.3 * hip(deg) * clamp(1.7 - d / 1.5), prof = [[0.02, -0.15], [0.02, thick * 1.2], [0.14, thick * 1.45], [0.9, thick * 1.4], [w * 0.35, thick * 1.06], [w * 0.7, thick * 1.04], [w - 0.1, thick], [w, thick * 0.7], [w, -0.1]], rows = [], outs = [];
  // (the cloth's own cut edge is ragged under the top, so the first centimetre is carried up from below it)
  const at = (deg, d, lift = 0) => {
    const y = Y(deg) - 0.12, q = k.around(deg, y - max(d, 1.1)); if (lift > 0.1) lift += clear(deg, d); if (!q) return null; if (d >= 1.1) return { p: vec.add(q.p, q.n, lift), n: q.n };
    const r = k.around(deg, y - 2.1); if (!r) return null; const g = 1.1 - d; return { p: vec.add([q.p[0] + (q.p[0] - r.p[0]) * g, y - d, q.p[2] + (q.p[2] - r.p[2]) * g], q.n, lift), n: q.n };
  };
  let ring = 0; const cols = Array.from({ length: N }, (_, i) => at((i / N) * 360, w * 0.5)); if (cols.some((q) => !q)) return at; const arc = [0]; for (let i = 1; i <= N; i++) arc.push(ring += hypot(...vec.sub(cols[i % N].p, cols[i - 1].p)));
  for (const [d, h] of prof) { rows.push(cols.map((c, i) => { const q = at((i / N) * 360, d, h) || c; return q.p; })); outs.push(cols.map((c) => c.n)); }
  k.net(rows, mat, { wrap: true, out: outs, uv: (i, j) => [arc[j], -prof[i][0]] });
  const line = (d, lift) => Array.from({ length: N + 1 }, (_, i) => at((i / N) * 360, d, lift)).filter(Boolean); if (stitch) { sew(k, line(w - 0.35, thick), stitch); sew(k, line(0.4, thick * 1.42), stitch); }
  for (const a of loops) { const path = Array.from({ length: 12 }, (_, i) => at(a, lerp(0.22, w + 0.75, i / 11), lerp(thick * 1.45, thick, clamp((i - 1) / 4)) + 0.06 - (i < 9 ? 0 : ((i - 8) / 3) * thick))).filter(Boolean); strip(k, path, loopW, loopMat, { lift: 0.02, thick: 0.16 }); if (stitch) for (const d of [-0.3, 0.3]) sew(k, lifted(beside(path, d * loopW), 0.18), stitch, { lift: 0.03, r: 0.04 }); }
  if (button) k.button(at(button.at || 0, w * 0.5, thick), button.r || 0.8, button.mat || COPPER, { lift: 0.04, ...button });
  return at;
}
/** Side seams (and inner seams) as fine ridges with topstitching beside them. */
function sideSeams(k, f, thread, { deg = 90, y1 = 0, mat = "cloth", r = 0.1, lift = 0.06 } = {}) {
  const base = k.part === "shorts-base"; for (const s of [1, -1]) { const top = base ? waistline(k)(s * 90) - 4 : k.top - 0.25, end = max(y1, k.bottom + 0.3), path = []; for (let y = top; y > end; y -= 1.1) { const q = onLeg(k, f, s, deg, y); if (q) path.push(q); } const q = onLeg(k, f, s, deg, end); if (q) path.push(q); const P = smooth(path, 2); if (P.length < 3) continue; k.cord(P, r, mat, { lift, sides: 5 }); if (thread) sew(k, beside(P, s * -0.45), thread); }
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
function wash(g, k, half, fn, { pale = [222, 224, 214], deep = [9, 14, 28], px = 6 } = {}) {
  const y0 = k.bottom, y1 = k.top, w = round(half * 2 * px), h = round((y1 - y0) * px), c = document.createElement("canvas"); c.width = w; c.height = h; const q = c.getContext("2d"), d = q.createImageData(w, h);
  for (let j = 0, i = 0; j < h; j++) { const y = y1 - ((j + 0.5) / h) * (y1 - y0); for (let x = 0; x < w; x++, i += 4) { const v = clamp(fn(((x + 0.5) / w) * 2 * half - half, y), -1, 1), t = v > 0 ? pale : deep; d.data[i] = t[0]; d.data[i + 1] = t[1]; d.data[i + 2] = t[2]; d.data[i + 3] = 255 * (v > 0 ? 0.5 * v * v / (v + 0.12) : -v); } }
  q.putImageData(d, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.translate(0, y1); g.scale(1, -1); g.drawImage(c, -half, 0, half * 2, y1 - y0); g.restore();
}
const bell = (t, w) => exp(-((t / w) ** 2));
const THIGH = curve([[106, 0], [98, 0.08], [90, 0.26], [80, 0.36], [68, 0.34], [58, 0.44], [50, 0.52], [41, 0.4], [30, 0.24], [18, 0.12], [6, 0.12]]), SEAT = curve([[106, 0], [97, 0.12], [89, 0.42], [82, 0.36], [70, 0.2], [50, 0.16], [36, 0.2], [20, 0.08], [6, 0.12]]);
/** A real wash: one soft fade down the thigh, stronger at the knee, worn lines at the hip, deep colour at the seams. */
function denimWash(f, x, y, back = false, k = 1, rinse = -0.16) {
  const s = x < 0 ? -1 : 1, u = abs(x), m = f.mid(y), X = f.wide(y), n = GRID(x / 7 + 3, y / 8, 2.5) - 0.5, fine = GRID(x / 1.1, y / 1.5, 7.5) - 0.5;
  const w = X * lerp(0.36, 0.3, clamp((80 - y) / 30)), across = exp(-((abs(u - m * lerp(0.94, 1, clamp((90 - y) / 20))) / w) ** 2.4)); let v = (back ? SEAT : THIGH)(y) * across * (1 + 0.5 * n + 0.18 * fine);
  if (!back) { for (let i = 0; i < 5; i++) { const q = y - (84.5 + i * 2.9 + (u - 3) * (0.4 - i * 0.05) + 0.5 * sin(u * 0.45 + i * 2 + s)); v += (0.2 * bell(q, 0.75) - 0.09 * bell(q + 1.35, 0.7)) * bell(u - 9 - (i % 2), 5) * (0.75 + 0.5 * GRID(x / 5, i * 3.7, 1.5)); }
    for (let i = 0; i < 4; i++) { const q = y - (43.5 + i * 3.6 + (i % 2 ? 0.16 : -0.14) * (u - m)); v += (0.09 * bell(q, 0.8) - 0.05 * bell(q + 1.4, 0.8)) * across; } }
  v -= 0.26 * bell(u - X, 3.6) + 0.22 * clamp((y - 94) / 9) + (y < 84 ? 0.2 * bell(u - f.inner(y), 2.4) : 0.1 * bell(u, 1.8)); return k * v + rinse + 0.03 * fine;
}
/** Cotton that has been worn and washed: a little paler on the folds, deeper at the seams. */
function worn(f, x, y, k = 1) { const u = abs(x), X = f.wide(y), n = GRID(x / 6 + 5, y / 8, 3.5) - 0.5, m = GRID(x / 2.2, y / 3, 8.5) - 0.5; return k * (0.24 * n + 0.14 * m + 0.12 * bell(u - f.mid(y), 6) - 0.2 * bell(u - X, 3) - 0.12 * bell(u, 2)); }

/**
 * The shade between the folds, laid on the cloth's own points from the same curves as the folds, all round and
 * right over the join (the kit's shade is worked out piece by piece and leaves a dark rim at each open edge).
 */
function dim(k, f, much = 1) {
  const { P, N } = k.surface, A = k.mod.mesh.aoShade; if (!A) return;
  for (let i = 0; i < A.length; i++) {
    const x = abs(P[3 * i]), y = P[3 * i + 1], z = P[3 * i + 2] + 0.8, s = P[3 * i] < 0 ? -1 : 1, dx = x - f.mid(y), r = hypot(dx, z) || 1, a = Math.atan2(dx, z), low = ease((81 - y) / 6), in0 = lerp(ease(x / 5), 1, low), out = lerp(0.12, 1, ease((dx / r + 1) / 1.1)) * in0; let v = 0, l = 0;
    if (f.folds.length) { for (const o of f.folds) l += o.d(y); if (l > 0.05) v += (out * max(0, 0.8 * l - f.fold(a, y, s))) / (0.6 + 1.4 * l); } // (darkest only at the bottom of a fold: levelled off sooner, the shade lay on pale cloth as grey stripes)
    // (between the legs: a soft shade; any darker, or gathered in the hollow of the fork, it read as a stain on pale cloth)
    v += 0.34 * ease((-dx / r - 0.35) / 0.6) * ease((83 - y) / 9);
    A[i] *= 1 - 0.5 * much * clamp(v) ** 0.9 * (N[3 * i + 1] > 0.85 ? 0 : 1);
    // (the bridge of cloth in front of the fork is lit like the cloth beside it)
    const fork = (1 - ease((x - 5) / 5)) * (1 - ease((y - 84) / 5)) * ease((y - 66) / 6); if (z > 0 && fork > 0) { A[i] += (max(A[i], 0.96) - A[i]) * fork; const w = 0.85 * fork, nx = lerp(N[3 * i], 0.05 * s, w), ny = lerp(N[3 * i + 1], 0.02, w), nz = lerp(N[3 * i + 2], 1, w), n = hypot(nx, ny, nz) || 1; N[3 * i] = nx / n; N[3 * i + 1] = ny / n; N[3 * i + 2] = nz / n; }
  }
}

// ---- shade drawn in the cloth ------------------------------------------------------------------------
/** A soft line of light and shade that grows and fades: pts = [x, y, strength]. */
function shade(g, pts, { w = 1.2, side = 1, dark = [20, 14, 8], k = 0.34, crisp = 0.4 } = {}) {
  if (pts.length < 2) return; const px = 10, ys = pts.map((p) => p[1]), xs = pts.map((p) => p[0]), y1 = max(...ys), y0 = min(...ys), x0 = min(...xs) - w - 0.5, x1 = max(...xs) + w + 0.5, W = ceil((x1 - x0) * px), H = max(2, ceil((y1 - y0) * px)), c = document.createElement("canvas"); c.width = W; c.height = H; const q = c.getContext("2d"), d = q.createImageData(W, H);
  let i = 1; for (let j = 0; j < H; j++) { const y = y1 - ((j + 0.5) / H) * (y1 - y0); while (i < pts.length - 1 && pts[i][1] > y) i++; const t = clamp((pts[i - 1][1] - y) / (pts[i - 1][1] - pts[i][1] || 1)), x = lerp(pts[i - 1][0], pts[i][0], t), a = lerp(pts[i - 1][2], pts[i][2], t);
    for (let u = 0; u < W; u++) { const o = side * (x0 + ((u + 0.5) / W) * (x1 - x0) - x), v = k * a * clamp(o * px + 0.5) * clamp(1 - o / w) ** 1.6 + crisp * a * clamp(1.4 - abs(o) * 14), n = 4 * (j * W + u); d.data[n] = dark[0]; d.data[n + 1] = dark[1]; d.data[n + 2] = dark[2]; d.data[n + 3] = 255 * clamp(v); } }
  q.putImageData(d, 0, 0); g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.translate(x0, y1); g.scale(1, -1); g.drawImage(c, 0, 0, x1 - x0, y1 - y0); g.restore();
}
/** The shadow under each waist pleat. */
function pleatShade(g, k, f, much = 1, o = {}) { if (k.part !== "shorts-base") return; for (const s of [1, -1]) for (const q of f.pleats) { const pts = []; for (let y = 107; y >= q.to; y -= 0.7) pts.push([s * q.x(y) - s * 0.35, y, much * clamp((y - q.to) / (100 - q.to)) ** 0.8]); shade(g, pts, { side: -s, w: 1.3, ...o }); } }
/** A pressed crease: a fine bright edge with shade on its inner side. */
function pressed(g, f, y1, y0, o = {}) { for (const s of [1, -1]) { const pts = []; for (let y = y1; y >= y0 - 1; y -= 1) pts.push([s * f.mid(y), y, clamp((y1 - y) / 12)]); shade(g, pts, { side: -s, w: 4.6, k: 0.26, crisp: 0.18, ...o }); draw.path(g, pts.filter((p) => p[2] > 0.5).map(([x, y]) => [x + s * 0.12, y]), "rgba(255,255,255,.09)", 0.12); } }
/** The front seam and the edge of the fly. */
function flyShade(g, k, plain = false, lit = 0.2) { if (k.part !== "shorts-base") return; draw.seam(g, [[0, 108], [0, 82]], { light: `rgba(255,255,255,${lit})` }); if (plain) draw.seam(g, bend([[-3, 108], [-3, 93.5], [-2.7, 90.8], [-1.6, 88.8], [-0.2, 88]]), { dark: "rgba(20,14,10,.2)", light: "rgba(255,255,255,.1)", width: 0.11 }); }
/** A stitched fly. */
function fly(k, thread) { const y = waistline(k)(0) - 4, P = k.line(bend([[-3, y - 0.3], [-3, 93.5], [-2.7, 90.6], [-1.6, 88.4], [-0.2, 87.6]]), { step: 0.4 }); sew(k, P, thread); sew(k, beside(P, 0.5), thread); sew(k, k.line([[0.42, y], [0.42, 83]], { step: 0.4 }), thread); }
/** Slanting front pockets: a sewn edge from the waistband to the side seam. */
function slants(k, f, thread) {
  const Y = waistline(k); for (const s of [1, -1]) {
    const a = angleOf(k, s * 9.6), y = Y(a) - 3.7, low = min(y - 9, 90), pts = Array.from({ length: 22 }, (_, i) => { const t = i / 21, q = quick(k)(0, lerp(y, low, t), -0.8, sin((lerp(a, s * 84, t ** 1.15) * PI) / 180), cos((lerp(a, s * 84, t ** 1.15) * PI) / 180)); return q; }).filter(Boolean), P = smooth(pts, 3);
    strip(k, P, 0.5, "cloth", { lift: 0.02, thick: 0.13 }); if (thread) { sew(k, beside(P, s * -0.75), thread); sew(k, beside(P, s * -1.25), thread); }
  }
}
/** Seam ridges down the legs at a given angle (0 = the front line, 180 = the back). */
function ridges(k, f, deg, y1 = 0, o = {}) { sideSeams(k, f, null, { deg, y1, ...o }); }

// ---- made-up parts -------------------------------------------------------------------------------------
/** A net of cloth round one leg: rows = [height, distance from the leg (or a function of the angle)]. */
function round1(k, f, s, rows, n = 108, mat = "cloth") {
  const out = [], net = []; let arc = null; for (const [y, h] of rows) { const row = [], o = []; let last = null; for (let i = 0; i < n; i++) { const a = (i / n) * 360, q = onLeg(k, f, s, a, clamp(y, k.bottom + 0.06, k.top - 0.06)) || last; if (!q) { last = null; continue; } last = q; const d = typeof h === "function" ? h(a) : h; const p = vec.add(q.p, q.n, d); p[1] = y; row.push(p); o.push(q.n); } if (row.length !== n) continue; if (!arc) { arc = [0]; for (let i = 1; i <= n; i++) arc.push(arc[i - 1] + hypot(...vec.sub(row[i % n], row[i - 1]))); } net.push(row); out.push(o); }
  if (net.length > 1) k.net(net, mat, { wrap: true, out, uv: (i, j) => [arc[j], rows[i][0]] });
}
/** Turn-ups: the hem folded back up on itself, `deep` cm. */
function turnUps(k, f, deep, { stitch = null, thick = 0.6 } = {}) {
  const y0 = k.bottom, y1 = y0 + deep; for (const s of [1, -1]) { round1(k, f, s, [[y1 - 0.25, 0], [y1, thick * 0.7], [y1 - 0.12, thick], [y1 - deep * 0.4, thick * 1.03], [y0 + 0.5, thick], [y0 + 0.02, thick * 0.8], [y0 - 0.12, thick * 0.4], [y0 + 0.02, -0.05]]);
    if (stitch) { const ring = Array.from({ length: 97 }, (_, i) => onLeg(k, f, s, (i / 96) * 360, y1 - 0.7)).filter(Boolean); sew(k, lifted(ring, thick), stitch); } }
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
  const A = [34, 86], y = [57.6, 41.5], P = (u, v, h) => { const q = onLeg(k, f, s, lerp(A[0], A[1], u), lerp(y[0], y[1], v)); return q ? { p: vec.add(q.p, q.n, h), n: q.n } : null; }, run = (list, h) => sew(k, list.map(([u, v]) => P(u, v, h)).filter(Boolean), thread), to = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  box(k, f, s, A, y, 1.1, { sag: 0.5 }); box(k, f, s, [A[0] - 2, A[1] + 2], [59.4, 53.2], 1.75, {});
  run(to(14, (t) => [0.06, lerp(0.3, 0.95, t)]), 1.16); run(to(14, (t) => [0.94, lerp(0.3, 0.95, t)]), 1.16); run(to(12, (t) => [lerp(0.06, 0.94, t), 0.94]), 1.4);
  for (const u of [0.38, 0.62]) { const q = to(12, (t) => P(u, lerp(0.28, 0.93, t), 1.36)).filter(Boolean); k.cord(q, 0.12, "cloth", { lift: 0.02, sides: 5 }); }
  const F = (u, y, h) => { const q = onLeg(k, f, s, lerp(A[0] - 2, A[1] + 2, u), y); return q ? { p: vec.add(q.p, q.n, h), n: q.n } : null; }; for (const d of [0.45, 0.95]) sew(k, to(16, (t) => F(lerp(0.05, 0.95, t), 53.2 + d, 1.78)).filter(Boolean), thread); sew(k, to(16, (t) => F(lerp(0.05, 0.95, t), 58.7, 1.78)).filter(Boolean), thread);
  for (const u of [0.14, 0.86]) k.button(F(u, 55.2, 1.78), 0.62, { color: "#3a3423", rough: 0.45 }, { holes: 4, lift: 0.02 });
}
/** Webbing straps: from the waist through a D-ring and a slide, with a long loose end. */
function straps(k) {
  const web = { color: "#2c2c30", rough: 0.58, sheen: 0.3 }, rib = "#4c4c54", Y = waistline.call(null, k), base = k.part === "shorts-base"; const lay = (pts, w, lift, on = 0) => { let P = smooth(k.line(bend(pts), { step: 0.35 }), 2); if (P.length < 4) return; const ext = (a, b) => ({ p: vec.add(a.p, vec.unit(vec.sub(a.p, b.p)), 0.8), n: a.n }); if (on > 0) P = [...P, ext(P[P.length - 1], P[P.length - 3])]; if (on < 0) P = [ext(P[0], P[2]), ...P]; strip(k, P, w, web, { lift: lift + (on < 0 ? 0.03 : 0), thick: 0.16, ends: !on }); for (const d of [-0.36, 0.36]) sew(k, beside(P, d * w), rib, { lift: lift + 0.17, long: 0.5, gap: 0.12, r: 0.04 }); };
  for (const s of [1, -1]) {
    if (base) { const y = Y(angleOf(k, s * 6.6)) - 2.2, r = y - 9.5; lay([[s * 6.4, y], [s * 7.2, (y + r) / 2], [s * 8.2, r]], 3.9, 0.4); dRing(k, k.front(s * 8.3, r - 0.8), 2.45, s * 0.15); lay([[s * 8.5, r - 0.9], [s * 9.5, r - 5], [s * 10.8, r - 9.6]], 3.9, 0.35); }
    else { lay([[s * 17.2, 60.6], [s * 18.2, 56.4]], 3.9, 0.35); slide(k, k.front(s * 18.4, 55.6), 4.7, 2.8, s * 0.24); lay([[s * 18.6, 55.8], [s * 21, 48], [s * 23.4, 39], [s * 24.4, 33.6]], 3.9, 0.5); lay([[s * 17.6, 55], [s * 17.4, 46], [s * 16.8, 36], [s * 16.2, 29]], 3.9, 0.3); }
  }
}
const frameAt = (q, turn = 0) => { const U0 = vec.unit(vec.add([0, 1, 0], q.n, -q.n[1])), X0 = vec.cross(U0, q.n), c = cos(turn), d = sin(turn), X = vec.add(X0.map((v) => v * c), U0, d), U = vec.add(U0.map((v) => v * c), X0, -d); return (x, y, z = 0) => ({ p: vec.add(vec.add(vec.add(q.p, X, x), U, y), q.n, z), n: q.n }); };
/** A D-ring lying on the cloth, its straight side up. */
function dRing(k, q, r, turn = 0) { if (!q) return; const P = frameAt(q, turn), pts = [...Array.from({ length: 17 }, (_, i) => { const a = PI + (i / 16) * PI; return P(cos(a) * r, sin(a) * r * 1.05, 0.55 - 0.42 * sin(a)); }), ...Array.from({ length: 5 }, (_, i) => P(lerp(r, -r, (i + 0.5) / 5), 0.12, 0.62))]; k.cord(pts, 0.17, STEEL, { lift: 0, closed: true, sides: 8 }); }
/** A slide buckle: a flat frame with a middle bar. */
function slide(k, q, w, h, turn = 0) { if (!q) return; const P = frameAt(q, turn), pts = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x, y], i, A) => { const [u, v] = A[(i + 1) % 4]; for (let j = 0; j < 6; j++) pts.push(P((lerp(x, u, (j + 0.5) / 6) * w) / 2, (lerp(y, v, (j + 0.5) / 6) * h) / 2, 0.72)); }); k.cord(smooth(pts, 1, true), 0.17, STEEL, { lift: 0, closed: true, sides: 8 }); k.cord([P(-w / 2, 0, 0.78), P(w / 2, 0, 0.78)], 0.13, STEEL, { lift: 0 }); }
// ---- the concealed join ----------------------------------------------------------------------------------
// The shorts' hem laps over the top of the legs (4 cm, cut in the pattern: hemLip); the legs' top is a faced stand
// that goes up inside that hem, the zip's coil along its edge. Worn, the stand and the zip are inside the hem; apart, they show.
/**
 * The cut of a design, with its lap: from the leg zip down the hem of the shorts lies `out` cm over the legs, and the
 * top of the legs stands `inset` cm inside it (until a little below the hem, where they take their own line).
 * (A look saved before the patterns had a lap hem: its shorts end at the zip, so the last rows fall 1.2 cm further.)
 */
const lapped = (id, o) => [...cut(id), lap(fit(id), o)];
const lap = (f, { out = 0.2, inset = 0.16, deep = 4, run = 1.8, old = 1.2 } = {}) => (p, kit) => {
  const base = kit.part === "shorts-base", h = base ? kit.bottom + 7 - p[1] : p[1] - (kit.top - deep - run); if (h <= 0) return p;
  const s = p[0] < 0 ? -1 : 1, cx = s * f.mid(p[1]), dx = p[0] - cx, dz = p[2] + 0.8, r = hypot(dx, dz) || 1, d = base ? out * ease(h / 7) : -inset * ease(h / run);
  const y = base && kit.bottom > RING.y - 1 ? p[1] - old * ease((kit.bottom + 2.4 - p[1]) / 2.4) : p[1];
  return [s * max(0.02, s * (p[0] + (dx / r) * d)), y, p[2] + (dz / r) * d];
};
/** A ring of points round one leg at height y (null if the leg is not found there). */
function legRing(k, f, s, y, n = 120) { const all = Array.from({ length: n }, (_, i) => onLeg(k, f, s, (i / n) * 360, y)).filter(Boolean); return all.length < n * 0.8 ? null : all; }
/** A turned hem: a fine rounded bead along the lower edge, the fold of the cloth (thick: both layers). */
function hemFold(k, f, { thick = 0.22, y = k.bottom } = {}) { for (const s of [1, -1]) round1(k, f, s, [[y + 0.4, -0.02], [y + 0.28, thick * 0.6], [y + 0.1, thick], [y - 0.04, thick * 0.75], [y - 0.14, thick * 0.3], [y - 0.1, -0.12]], 108); }
/** One row of stitching round both legs at height y, in the cloth's own tone (a tailor's hem): a fine ridge. */
function hemRow(k, f, y, { r = 0.05, lift = 0.03 } = {}) { for (const s of [1, -1]) { const ring = legRing(k, f, s, y); if (ring) k.cord(resample(smooth(ring, 1, true), 160, true), r, "cloth", { lift, closed: true, sides: 4 }); } }
/** The join's finish on either piece: the turned hem of the shorts (`stitch`: a row of thread `at` cm up; `row`: the same in the cloth's own tone), or the legs' zip. */
function lapHem(k, f, { stitch = null, at = 2.8, row = 0, thick = 0.1 } = {}) {
  if (k.part !== "shorts-base") return lapZip(k, f); hemFold(k, f, { thick }); if (row) hemRow(k, f, k.bottom + row, { r: 0.04 });
  if (stitch) for (const s of [1, -1]) { const ring = legRing(k, f, s, k.bottom + at); if (ring) sew(k, resample(smooth([...ring, ring[0]], 1), 220), stitch); }
}
/** The legs' half of the zip: a fine dark coil along the top of the stand, the row that holds its tape inside, the slider parked at the back of the inside seam. */
function lapZip(k, f) {
  const coil = { color: "#2f3138", metal: 0.35, rough: 0.52 }; for (const s of [1, -1]) {
    const ring = legRing(k, f, s, k.top - 0.22); if (!ring) continue; const shut = resample(smooth(ring, 1, true), 200, true);
    k.cord(shut, 0.09, coil, { lift: 0, closed: true, sides: 6 }); const row = legRing(k, f, s, k.top - 0.75); if (row) k.cord(resample(smooth(row, 1, true), 160, true), 0.045, "cloth", { lift: 0.03, closed: true, sides: 4 });
    const q = onLeg(k, f, s, 222, k.top - 0.6); if (q) { const P = frameAt(q); k.cord([P(-0.5, 0.18, 0.2), P(0, 0.28, 0.26), P(0.5, 0.18, 0.2)], 0.26, STEEL, { lift: 0, sides: 8 }); k.cord([P(0, -0.1, 0.38), P(0, -1.1, 0.34), P(0, -1.7, 0.3)], 0.11, STEEL, { lift: 0 }); }
  }
}
/** A flat band at the hem of a gathered leg, from the hem up to y1, `thick` cm proud of the cloth. */
function cuffBand(k, f, y1, thick = 0.42) { const y0 = k.bottom; for (const s of [1, -1]) round1(k, f, s, [[y1 + 0.3, -0.1], [y1 + 0.05, thick * 0.5], [y1 - 0.15, thick], [(y0 + y1) / 2, thick * 1.02], [y0 + 0.15, thick], [y0 - 0.02, thick * 0.6], [y0 - 0.12, thick * 0.2], [y0 - 0.05, -0.1]], 144); }

// ---- embroidery and mending ------------------------------------------------------------------------------
/** Gold scrollwork round a flared hem, drawn as seen on the leg: narrower towards its sides, so it wraps. */
const GILT = ["#c8ab76", "#745a30", "#f0e2c0"], ROUND = 13.4, hemOf = (k) => max(9.2, k.bottom + 0.3);
function sprig({ line, leaf, dot }, c, big) {
  const h = big ? 1 : 0.7, q = (u, v) => [c + u * h, 1.9 + v * h], W = 0.24 * (big ? 1 : 0.86);
  line([q(0, 0), q(0, 3.4), q(0, 7)], W); leaf(...q(0, 7), 3.2 * h, PI / 2, 0.2, 0); dot(...q(0, 10.7), 0.26 * h + 0.06);
  for (const d of [1, -1]) {
    leaf(...q(0, 6.4), 2.3 * h, PI / 2 - d * 0.7, 0.2, -d * 0.2); leaf(...q(0, 4.9), 2.2 * h, PI / 2 - d * 1.0, 0.2, -d * 0.24); leaf(...q(0, 0.4), 1.7 * h, PI / 2 - d * 1.2, 0.22, d * 0.2);
    // a long scroll that rolls in on itself, with a leaf where it leaves the stem
    line([q(0, 0.6), q(d * 1, 1.5), q(d * 1.5, 2.9), q(d * 1.2, 4.1), q(d * 0.5, 4), q(d * 0.45, 3.2), q(d * 0.9, 3)], W * 0.85); leaf(...q(d * 1.45, 2.6), 1.5 * h, PI / 2 - d * 0.75, 0.22, -d * 0.2);
    if (big) { line([q(d * 0.3, 0.2), q(d * 1.9, 0.5), q(d * 3.1, 1.5), q(d * 3.1, 2.8), q(d * 2.2, 3), q(d * 1.95, 2.2), q(d * 2.5, 1.9)], W * 0.85); leaf(...q(d * 3.2, 2.3), 1.5, PI / 2 - d * 0.3, 0.22, -d * 0.2); dot(...q(d * 2.5, 5), 0.2); line([q(d * 0.1, 4.4), q(d * 1.3, 5.6), q(d * 2.4, 5.1)], 0.13); }
  }
}
function damask(g, f, HEM) {
  const G = GILT; for (const s of [1, -1]) {
    const M = (u, v) => { const y = HEM + v, a = clamp(u / ROUND, -1.2, 1.2), m = f.mid(y); return [s * (m + (f.wide(y) - m) * sin(a) * 0.985), y]; }, line = (pts, w) => { const q = bend(pts, 6).map(([u, v]) => M(u, v)); draw.path(g, q, G[1], w * 1.35); draw.path(g, q, G[0], w); g.save(); g.setLineDash([0.16, 0.12]); draw.path(g, q, G[2], w * 0.4); g.restore(); };
    const leaf = (u, v, len, a, wide = 0.32, b = 0.1) => { const P = (t, w) => { const e = w + b * sin(t * PI); return M(u + (cos(a) * t - sin(a) * e) * len, v + (sin(a) * t + cos(a) * e) * len); }, side = (d) => Array.from({ length: 11 }, (_, i) => P(i / 10, d * wide * sin(PI * (i / 10) ** 0.8) ** 0.9)), vein = Array.from({ length: 11 }, (_, i) => P(i / 10, 0)); draw.sewn(g, [...vein, ...side(1).reverse()], G, { angle: a + 0.7, gap: 0.08 }); draw.sewn(g, [...vein, ...side(-1).reverse()], [G[0], G[1], G[0]], { angle: a - 0.7, gap: 0.08 }); };
    const dot = (u, v, r) => { const [x, y] = M(u, v); draw.sewn(g, Array.from({ length: 12 }, (_, i) => [x + cos((i / 12) * 2 * PI) * r, y + sin((i / 12) * 2 * PI) * r]), G, { angle: 0.5, gap: 0.07 }); };
    for (let i = -2; i <= 2; i++) sprig({ line, leaf, dot }, i * 5.5, i % 2 === 0);
  }
}
/** The gold cords of the border all round each hem, and the sprigs round the outer seam, where a painted one would stretch. */
function gilding(k, f) {
  const HEM = hemOf(k), gold = { color: "#c2a368", metal: 0.6, rough: 0.42 }; for (const s of [1, -1]) {
    for (const [v, r] of [[0.35, 0.13], [1.75, 0.13]]) k.cord(Array.from({ length: 120 }, (_, i) => onLeg(k, f, s, i * 3, HEM + v)).filter(Boolean), r, gold, { lift: 0.05, closed: true, sides: 5 });
    const all = Array.from({ length: 121 }, (_, i) => onLeg(k, f, s, i * 3, HEM + 1.05)).filter(Boolean); if (all.length < 100) continue; const ring = resample(all, 92, true); for (const q of ring) { const P = frameAt(q); k.cord([P(-0.24, 0, 0.02), P(-0.12, 0, 0.12), P(0.12, 0, 0.12), P(0.24, 0, 0.02)], (t) => (t > 0.1 && t < 0.9 ? 0.23 : 0.08), gold, { lift: 0, sides: 6 }); }
    const at = (u, v, d = 0) => { const q = onLeg(k, f, s, (u / ROUND) * 57.3, HEM + v); return q && { p: vec.add(q.p, q.n, d), n: q.n }; };
    const line = (pts, w) => { const P = bend(pts, 3).map(([u, v]) => at(u, v)).filter(Boolean); if (P.length > 2) k.cord(P, w * 0.52, gold, { lift: 0.05, sides: 4 }); }, dot = (u, v, r) => { const q = at(u, v); if (!q) return; const P = frameAt(q); k.cord([P(-r, 0, 0), P(-r * 0.5, 0, 0.1), P(r * 0.5, 0, 0.1), P(r, 0, 0)], (t) => (t > 0.1 && t < 0.9 ? r : r * 0.3), gold, { lift: 0, sides: 6 }); };
    const leaf = (u, v, len, a, wide = 0.32, b = 0.1) => { const rows = []; for (let i = 0; i <= 7; i++) { const t = i / 7, w = wide * sin(PI * clamp(t, 0.02, 0.98) ** 0.8) ** 0.9, row = [-w, 0, w].map((q) => { const e = q + b * sin(t * PI); return at(u + (cos(a) * t - sin(a) * e) * len, v + (sin(a) * t + cos(a) * e) * len, q ? 0.03 : 0.17); }); if (row.every(Boolean)) rows.push(row); } if (rows.length > 3) k.net(rows.map((r) => r.map((q) => q.p)), gold, { out: rows.map((r) => r.map((q) => q.n)) }); };
    for (const [deg, big] of [[69, false], [90, true], [111, false]]) sprig({ line, leaf, dot }, (deg / 57.3) * ROUND, big);
  }
}
/** A branch of white blossom climbing one leg. */
function blossom(g) {
  const W = ["#f4eee0", "#cbbd9f", "#ffffff"], B = "#d8c9a6", D = "#a08c62", twig = (pts, w0, w1) => { const q = bend(pts, 7), n = q.length; for (let i = 1; i < n; i++) { const w = lerp(w0, w1, i / n); draw.path(g, [q[i - 1], q[i]], D, w * 1.3); } for (let i = 1; i < n; i++) { const w = lerp(w0, w1, i / n), a = Math.atan2(q[i][1] - q[i - 1][1], q[i][0] - q[i - 1][0]); draw.path(g, [q[i - 1], q[i]], B, w); for (const o of [-0.28, 0.05, 0.32]) draw.path(g, [[q[i - 1][0] - sin(a) * w * o, q[i - 1][1] + cos(a) * w * o], [q[i][0] - sin(a) * w * o, q[i][1] + cos(a) * w * o]], o > 0.1 ? "#f0e6cb" : o < 0 ? "#b7a478" : "#e2d5b4", w * 0.12); } };
  twig([[20.6, 47.4], [19.6, 51.6], [17.6, 54.6], [17.2, 57.8], [14.6, 61.8], [14.9, 65.6], [16, 69], [14, 72.6], [11.2, 75.8], [11.4, 79.4], [12.4, 82.6], [11.6, 86.4], [12.4, 90]], 1.05, 0.24);
  const side = [[[18.4, 53.4], [15.4, 54.2], [13.4, 53], [12.2, 53.4]], [[17.3, 56.6], [19.6, 59], [20.6, 62.2]], [[15.4, 60.6], [11.8, 61.2], [9, 63.6], [6.4, 63]], [[14.8, 64.6], [17.2, 66.6], [18.4, 66.2]], [[15.6, 70], [18.8, 72.6], [19.6, 75.6]], [[13.4, 73.4], [10, 72.8], [7.2, 74.6], [4.8, 74.4]], [[11.3, 77.4], [8.6, 79.4], [7.8, 82.2]], [[12.3, 82], [14.8, 84.2], [15.4, 86.6]], [[11.7, 86], [9.6, 88], [9.4, 90.2]]]; for (const p of side) twig(p, 0.36, 0.15);
  const bloom = (x, y, r, t, n = 5, fan = 0) => { const order = Array.from({ length: n }, (_, i) => (i * 2) % n); for (const k of order) { const a = fan ? t + (k - (n - 1) / 2) * 0.72 : t + (k / n) * 2 * PI; draw.sewn(g, draw.petal(x, y, r * (0.92 + 0.12 * sin(k * 2.7 + x)), a, fan ? 0.82 : 1.02, { ruffle: 0.045, point: 0.05, seed: k + r }), W, { from: [x, y], core: 0.4, gap: 0.062, rim: 0.85 }); } if (fan) { for (const d of [-0.5, 0.5, 0]) draw.sewnLeaf(g, x - cos(t) * r * 0.2, y - sin(t) * r * 0.2, r * 0.62, t + d, ["#c9bb94", "#8f7d54", "#e8dfc4"], { wide: 0.3, gap: 0.06 }); return; }
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * PI + t, q = r * 0.34; draw.path(g, [[x, y], [x + cos(a) * q, y + sin(a) * q]], "#b98a5a", 0.045); g.beginPath(); g.arc(x + cos(a) * q, y + sin(a) * q, 0.075, 0, 7); g.fillStyle = "#c08a48"; g.fill(); } draw.sewn(g, Array.from({ length: 10 }, (_, i) => [x + cos((i / 10) * 2 * PI) * r * 0.12, y + sin((i / 10) * 2 * PI) * r * 0.12]), ["#a8623e", "#6f3a22", "#d19a62"], { gap: 0.05 }); };
  const leaf = (x, y, l, a) => draw.sewnLeaf(g, x, y, l, a, ["#e0d5b6", "#a08f66", "#f7f0dc"], { gap: 0.065, wide: 0.28 });
  for (const [x, y, l, a] of [[19.2, 52.4, 1.7, 0.5], [17.3, 56, 1.6, 2.6], [15.9, 60, 1.6, 0.6], [14.8, 66.4, 1.6, 2.5], [15.2, 70.6, 1.5, 0.2], [12.4, 74.6, 1.5, 1], [11.3, 78.6, 1.4, 0.4], [12, 84.4, 1.4, 2.6], [9.4, 63.4, 1.4, 1.5], [7.6, 74.4, 1.4, 3.9], [19.3, 58.6, 1.3, -0.2], [18.4, 72.2, 1.3, -0.3], [8.8, 79.2, 1.3, 3.5]]) leaf(x, y, l, a);
  for (const [x, y, r, t, n, fan] of [[12, 53.4, 1.9, 0.3], [20.7, 62.6, 1.9, 1.1], [8.4, 63.8, 2.6, 0.7], [14.2, 62, 1.6, 0.2], [19.7, 75.8, 2, 0.9], [7, 74.8, 2.1, 1.4], [13.2, 73.2, 1.6, 0.5], [7.7, 82.4, 1.8, 0.1], [15.5, 86.8, 1.7, 1.2], [18.7, 66.2, 1.6, -0.1, 3, 1], [5.9, 63, 1.5, 3.4, 3, 1], [4.5, 74.3, 1.4, 3.1, 3, 1], [9.3, 90.4, 1.6, 1.8, 3, 1], [12.5, 90.4, 1.7, 1.3, 3, 1], [11.5, 79.8, 1.3, 0.8]]) bloom(x, y, r, t, n, fan);
  for (const [x, y, a] of [[13.4, 55, 2.2], [20.9, 60.2, 0.3], [10.4, 60.6, 4.1], [17.6, 68.2, 0.9], [17.8, 70.8, -0.5], [8.6, 72.2, 4.2], [9.4, 80.6, 0.9], [13.6, 85.2, 2], [10.6, 88.4, 0.9]]) draw.bud(g, x, y, 0.8, a, W, ["#c9bb94", "#8f7d54", "#e8dfc4"]);
}
// the mended places: centre, size, turn, how deep the indigo is (0 = a pale patch), and the stitch pattern
const PATCHES = [{ x: -12.2, y: 85, w: 11.5, h: 13.5, r: 0.03, ink: 0, by: "rows" }, { x: 13.6, y: 80.6, w: 8.5, h: 9, r: 0.06, ink: 0.86, by: "rows" }, { x: -16, y: 52.5, w: 15, h: 19, r: -0.03, ink: 0.8, by: "cross" }, { x: -11, y: 38, w: 10.5, h: 11.5, r: 0.02, ink: 0, by: "rows" }, { x: 9.4, y: 47, w: 10.5, h: 11, r: -0.05, ink: 0.16, by: "cross" }, { x: 15.6, y: 32.5, w: 15, h: 11.5, r: 0.03, ink: 0.86, by: "waves" }];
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
  const P = inPatch(q), { w, h, by } = q, a = w / 2 - 0.55, b = h / 2 - 0.55, r = dice(round(q.x * 5 + q.y + 400)), T = q.ink ? "#eef0ea" : "#f6f4ec", one = (u, v, du, dv, thick = 0.075) => { const e = () => (r() - 0.5) * 0.09, A = [[u - du / 2 + e(), v - dv / 2 + e()], [u, v], [u + du / 2 + e(), v + dv / 2 + e()]].map(([x, y]) => k.front(...P(x, y))); if (A.every(Boolean)) k.cord(A.map((o, j) => (j === 1 ? { ...o, p: vec.add(o.p, o.n, 0.04) } : o)), thick, { color: T, rough: 0.7 }, { lift: 0.05, sides: 4 }); };
  for (let u = -a; u <= a + 0.01; u += 0.62) for (const d of [1, -1]) one(u, d * (b + 0.2), 0.36, 0, 0.06); for (let v = -b; v <= b + 0.01; v += 0.62) for (const d of [1, -1]) one(d * (a + 0.2), v, 0, 0.36, 0.06);
  const n = max(4, round((2 * a) / 1.15)), m = max(4, round((2 * b) / 1.05)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const u = lerp(-a, a, (i + 0.5) / n), v = lerp(-b, b, (j + 0.5) / m); if (by === "rows") one(u, v, 0, 0.55); else if (by === "cross") { one(u, v, 0.44, 0, 0.065); one(u, v, 0, 0.44, 0.065); } else one(u, v + (i % 2 ? 0.16 : -0.16), 0.5, (i % 2 ? -1 : 1) * 0.42); }
}
