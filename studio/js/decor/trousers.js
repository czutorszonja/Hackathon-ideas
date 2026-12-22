// Decoration for the marketplace trousers (see decor-kit.js for the tools and the coordinates).
import { draw, legs, lerp } from "../decor-kit.js";

const THREAD = "#d19a45";
export const trousers = {
  // Jukebox flares: jeans pockets, fly, belt loops and topstitching over a washed denim
  jukebox: {
    art: { half: 30, front(g) {
      for (const s of [1, -1]) { const wash = g.createRadialGradient(s * 9, 82, 1, s * 9, 78, 16); wash.addColorStop(0, "rgba(214,228,240,.55)"); wash.addColorStop(1, "rgba(214,228,240,0)"); g.fillStyle = wash; g.fillRect(-30, 40, 60, 70);
        draw.dashes(g, [[s * 8, 105.5], [s * 9.5, 100], [s * 16.5, 97.5]], THREAD, 0.14); draw.dashes(g, [[s * 8.5, 105.5], [s * 10, 100.6], [s * 16.5, 98.3]], THREAD, 0.14); }
      draw.dashes(g, [[0.2, 105], [2.6, 104], [2.4, 95], [0.2, 91]], THREAD, 0.14); draw.dashes(g, [[-19, 105.6], [19, 105.6]], THREAD, 0.14);
    } },
    build(k) {
      if (k.part !== "shorts-base") return;
      k.band(k.ring(109.4), 3.4, "cloth", { closed: true, lift: 0.3, dir: [0, -1, 0] }); k.button(k.front(0, 107.8), 0.8, { color: "#b9834a", metal: 0.8, rough: 0.35 }, { lift: 0.4 });
      for (const a of [-38, 38, -80, 80, 180]) k.band([k.around(a, 109.8), k.around(a, 105.4)].filter(Boolean), 1, "cloth", { lift: 0.55 });
    },
  },
};
