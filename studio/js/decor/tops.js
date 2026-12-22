// Decoration for the marketplace tops (see decor-kit.js for the tools and the coordinates).
import { draw, lerp } from "../decor-kit.js";

const GOLD = { color: "#c79a3e", metal: 0.85, rough: 0.34 };
const LACE = { lace: "#e9dcc0", scallop: 3 };

export const tops = {
  // Chapel top: scalloped lace down the plunge, lace flutter sleeves
  aisle: {
    build(k) {
      const neck = k.edge("neck"); k.band(neck, (u) => -4.2, LACE, { closed: true, lift: 0.18, rows: 5, over: (p) => p[2] > 0 ? k.front(p[0], p[1]) : null });
      for (const side of ["armRight", "armLeft"]) {
        const arm = k.edge(side), top = arm.filter((q) => q.p[1] > 131);
        k.frill(sorted(top), { depth: (u) => 3 + 8 * Math.sin(Math.PI * u), waves: 3.2, amp: 1, out: 0.7, mat: LACE });
        k.frill(sorted(top), { depth: (u) => 2 + 5 * Math.sin(Math.PI * u), waves: 2.6, amp: 0.8, out: 0.9, mat: LACE, lift: 0.3 });
      }
    },
  },
  // Overture jacket: gold braid, frogs and buttons
  overture: {
    build(k) {
      k.cord(k.line([[0, 143], [0, 107]]), 0.16, GOLD);
      for (let i = 0; i < 7; i++) {
        const y = 138 - i * 4.6, w = lerp(8.2, 5.6, i / 6);
        k.both((s) => { k.rope(k.line([[0.9 * s, y], [w * s, y]]), 0.26, GOLD);
          for (const d of [1, -1]) k.rope(k.line(Array.from({ length: 13 }, (_, j) => { const a = (j / 12) * Math.PI * 1.9; return [s * (w - 0.2 + 1.5 * Math.sin(a / 1.9)), y + d * 1.1 * Math.sin(a) * (1 - j / 26)]; })), 0.2, GOLD);
          k.button(k.front(s * w, y), 0.5, GOLD, { dome: 0.7, rim: false }); });
        k.button(k.front(0, y), 0.75, GOLD, { dome: 0.7, rim: false });
      }
    },
  },
};
/** One open run of a closed edge, in order, starting at its lowest point at the back. */
function sorted(pts) { return pts.slice().sort((a, b) => a.p[2] - b.p[2]); }
