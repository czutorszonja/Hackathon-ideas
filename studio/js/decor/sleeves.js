// Decoration for the marketplace sleeves (see decor-kit.js for the tools and the coordinates).
import { draw, puff, darker, dice } from "../decor-kit.js";

export const sleeves = {
  // Poppy field sleeves: a full bishop with a climbing branch of embroidered poppies
  meadow: {
    shape: [puff({ t1: 50, add: 7, peak: 0.68, folds: 11, depth: 0.9 })], gather: { top: 12, end: 14, k: 0.9 },
    art: { half: 18, relief: 0.05, rough: 0.7, front(g) {
      const stem = [[3, 46], [5, 38], [2, 30], [5, 22], [2.5, 14], [4, 6], [3, 0]]; draw.path(g, stem, "#4d5a2a", 0.4);
      const r = dice(4); for (const [x, y] of stem) for (const s of [1, -1]) { draw.leaf(g, x, y + 1.5, 3.4, s > 0 ? -0.5 - r() * 0.5 : Math.PI + 0.5 + r() * 0.5, "#5b6b33", "#3f4a22"); }
      for (const [x, y, R] of [[4.5, 40, 3.4], [-0.5, 33, 2.6], [6, 27, 3.6], [1, 20, 2.8], [5.5, 13, 2.6], [1.5, 7, 2]]) { draw.flower(g, x, y, R, 5, ["#c2232b", "#a81a24", "#cf3036"], "#2a1512", { turn: x, wide: 1.25, long: 0.5, line: "#7d1018" }); draw.flower(g, x, y, R * 0.36, 9, "#1e0f0d", "#d9b45a", { long: 0.8, wide: 0.4 }); }
      draw.threads(g, -18, 0, 36, 60, 0.9);
    }, both: true },
  },
  // Maraschino puffs: blown-up satin with a black elastic cuff
  cherry: { cloth: "satin", gather: { top: 14, end: 12 }, shape: [puff({ t1: 26, add: 8.5, folds: 12, depth: 1.2 })], build(k) { k.eachArm(() => k.band(k.ring(26.2), 2.4, { color: "#151315", rough: 0.8 }, { closed: true, lift: 0.35 })); } },
};
