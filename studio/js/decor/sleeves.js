// Decoration for the marketplace sleeves (see decor-kit.js for the tools and the coordinates).
import { draw, puff, darker, dice } from "../decor-kit.js";

export const sleeves = {
  // Poppy field sleeves: a full bishop with a climbing branch of embroidered poppies
  meadow: {
    shape: [puff({ t1: 50, add: 7, peak: 0.68, folds: 11, depth: 0.9 })], gather: { top: 12, end: 14, k: 0.9 },
    art: { half: 18, relief: 0.05, rough: 0.7, front(g) {
      const G = ["#66803a", "#36491d", "#9ab062"], D = ["#4f6a30", "#2a3a17", "#7f9850"], vine = [[1.2, 4], [3.2, 9], [1.6, 15], [4.6, 22], [2.4, 29], [5.2, 36], [3.4, 43], [4.4, 47.5]];
      draw.stem(g, vine, "#5b7434", 0.3);
      for (const [x, y, x1, y1] of [[2.8, 7.5, -1.6, 4.6], [2.2, 12.5, 6.4, 9.6], [1.7, 15, -3, 18.2], [4.4, 21, 8.6, 18.4], [3, 26.5, -3.2, 25], [3, 31, 8.6, 30], [5, 35.5, -2.6, 38.2], [4, 41, 8.4, 43.4]]) draw.stem(g, [[x, y], [(x + x1) / 2, (y + y1) / 2 - 0.8], [x1, y1]], "#5b7434", 0.2);
      const L = (x, y, len, a, c = G) => draw.sewnLeaf(g, x, y, len, a, c);
      for (const [x, y, n, a] of [[1.3, 4.2, 3, -1.9], [1.5, 4.6, 2.8, -0.9], [3.2, 9, 3, 0.4], [2.6, 10.6, 3.2, 2.7], [1.7, 14, 3, 0.3], [2.4, 17.6, 3.6, 2.5], [4.2, 20.4, 3.4, 2.9], [4.5, 23, 3.8, 0.7], [2.6, 28, 3.8, 2.6], [2.8, 30.4, 3.6, 0.2], [4.6, 34, 4, 0.1], [5, 37.4, 4.2, 2.6], [4, 40.4, 4, 2.9], [3.5, 43.6, 4, 0.5], [4.2, 46, 3.6, 2.3], [4.4, 47, 3, 1.1], [-2, 25.4, 3.2, 2.2], [8, 30.4, 3.2, 0.9], [-1.6, 37.8, 3.4, 3.6], [7.6, 42.8, 3.2, -0.3], [-2.4, 17.8, 2.8, 3.7]]) L(x, y, n, a, (x * 7 + y) % 2 < 1 ? D : G);
      for (const [x, y, q, a] of [[-1.8, 4.4, 1.6, -2.4], [6.6, 9.4, 1.7, -0.6], [8.8, 18.2, 1.8, -0.7], [-3.4, 24.8, 1.9, 3.5], [8.8, 43.8, 2, 0.5]]) draw.bud(g, x, y, q, a);
      for (const [x, y, q, t] of [[3.4, 9.6, 2.1, 0.4], [-2.6, 18.6, 2.5, 1.3], [4.8, 23, 3.1, 2.2], [8, 30.6, 2.4, 0.2], [2.6, 31.6, 3.3, 0.9], [-2.4, 38.6, 2.7, 1.9], [5.2, 39.2, 4.1, 0.5]]) draw.poppy(g, x, y, q, { turn: t });
    }, both: true },
  },
  // Maraschino puffs: blown-up satin with a black elastic cuff
  cherry: { cloth: "satin", gather: { top: 14, end: 12 }, shape: [puff({ t1: 26, add: 8.5, folds: 12, depth: 1.2 })], build(k) { k.eachArm(() => k.band(k.ring(26.2), 2.4, { color: "#151315", rough: 0.8 }, { closed: true, lift: 0.35 })); } },
};
