// Decoration for the marketplace tops (see decor-kit.js for the tools and the coordinates).
import { draw, lerp } from "../decor-kit.js";

const GOLD = { color: "#c79a3e", metal: 0.85, rough: 0.34 };
const LACE = { lace: "#e9dcc0", scallop: 3 };

export const tops = {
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
