// Decoration for the marketplace skirts (see decor-kit.js for the tools and the coordinates).
import { draw, flare } from "../decor-kit.js";

export const skirts = {
  // Amarena circle skirt: cherry gingham, full from the waist
  amarena: {
    shape: [flare({ from: 108, to: 46, add: 17, folds: 11, depth: 3 })], gather: { top: 20, k: 0.9 }, grain: { round: 0.8 },
    print: { size: [3, 3], px: 40, draw(g, w, h) { g.fillStyle = "rgba(178,24,44,.52)"; g.fillRect(0, 0, w / 2, h); g.fillRect(0, 0, w, h / 2); } },
  },
  // Curtain call skirt: three gathered tiers with satin bows
  curtain: {
    shape: [flare({ from: 106, to: 40, add: 9, folds: 9, depth: 1 })], cloth: "satin",
    build(k) {
      for (const [y, d] of [[96, 19], [80, 19], [64, 20]]) if (y < k.top - 1 && y > k.bottom) { k.frill(k.ring(y), { closed: true, depth: d, waves: 5, amp: 1.7, out: 0.32 }); k.bow(k.front(0, y - 0.5), 3.6, { color: "#e7a9b1", rough: 0.35, sheen: 0.5 }, { lift: 1.2, tails: 1.3 }); }
    },
  },
  // First light skirt: a full, falling high-low train
  wake: { cloth: "satin", gather: { top: 26, k: 0.8 }, shape: [flare({ from: 108, to: 50, add: 15, folds: 9, depth: 3.2, back: 1.7 })] },
};
