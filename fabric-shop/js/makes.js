// The small things to sew from the offcuts of a cut: each with its cut pieces (cm, 1 cm seams included), its price on The
// Remnant Room's offcut shelf, and whether it can be worn. One file, byte-identical on both SZUGAR sites: this shop suggests
// them (offcuts.js) and sells them (shelf.js); the Studio makes them for a look (studio/js/offcut-makes.js). Pure.

/**
 * The makes, largest first. `ways` are alternative cut lists: the first is the plain one, a later
 * one joins shorter pieces with a seam (said in the answer). Each piece: [name, width, length, count].
 * price: pounds on the offcut shelf; cloth: the one on the shelf (fabric/colour), as in its picture; worn: it goes on the mannequin.
 */
export const OFFCUT_MAKES = Object.freeze([
  { id: "tote", name: "Unlined tote bag", short: "Tote bag", price: 18, worn: false, cloth: "cotton-drill/stone", finished: "about 37 × 42 cm, two straps", notions: "none",
    ways: [[["body, folded at the base", 40, 90, 1], ["strap", 8, 60, 2]]],
    how: "Fold the body in half, sew the sides, box the corners 4 cm; fold each strap in four lengthways, topstitch and sew inside the top hem." },
  { id: "fruit-bag", name: "Drawstring fruit and veg bag", short: "Fruit and veg bag", price: 9, worn: false, cloth: "cotton-poplin/sage", finished: "about 27 × 33 cm", notions: "1 m cord",
    ways: [[["body, folded at the base", 30, 70, 1]], [["body", 30, 35, 2]]],
    how: "Sew the sides, turn a 2 cm channel at the top, thread the cord." },
  { id: "sash", name: "Tie belt", short: "Tie belt", price: 14, worn: true, cloth: "oxblood-crepe/oxblood", finished: "about 4 × 145 cm", notions: "none",
    ways: [[["belt", 10, 150, 1]], [["belt half", 10, 76, 2]]],
    how: "Fold lengthways right sides together, sew with angled ends, turn and press." },
  { id: "scarf", name: "Skinny neck scarf", short: "Neck scarf", price: 12, worn: true, cloth: "silk-crepe-de-chine/dusty-rose", finished: "about 10 × 108 cm", notions: "none",
    ways: [[["scarf", 12, 110, 1]], [["scarf half", 12, 56, 2]]],
    how: "Turn a narrow double hem on all four sides, 1 cm in all, and sew it close to the fold." },
  { id: "pocket-square", name: "Pocket square", short: "Pocket square", price: 8, worn: false, cloth: "cotton-poplin/mustard", finished: "30 × 30 cm", notions: "none",
    ways: [[["square", 32, 32, 1]]],
    how: "Turn a narrow double hem on all four sides." },
  { id: "headband", name: "Knotted headband", short: "Headband", price: 10, worn: true, cloth: "cotton-velvet/emerald", finished: "about 9 cm wide", notions: "15 cm of 1 cm elastic",
    ways: [[["band", 12, 46, 2]]],
    how: "Sew each band into a tube, knot the two tubes together at the centre, close the back over the elastic." },
  { id: "purse", name: "Zip purse", short: "Zip purse", price: 14, worn: false, cloth: "rigid-denim/indigo", finished: "about 13 × 16 cm", notions: "a 14 cm zip",
    ways: [[["side", 16, 18, 2]]],
    how: "Sew the zip between the two tops, open it halfway, sew round the other three sides and turn." },
  { id: "bow", name: "Hair bow", short: "Hair bow", price: 8, worn: true, cloth: "cotton-velvet/garnet", finished: "about 12 × 7 cm", notions: "a hair clip",
    ways: [[["bow", 14, 36, 1], ["knot", 6, 8, 1]]],
    how: "Sew the bow into a tube, turn, fold the ends to the centre, wrap the knot round and stitch to the clip." },
  { id: "scrunchie", name: "Scrunchie", short: "Scrunchie", price: 5, worn: true, cloth: "silk-crepe-de-chine/champagne", finished: "about 12 cm across", notions: "20 cm of 1 cm elastic",
    ways: [[["tube", 10, 50, 1]], [["tube half", 10, 26, 2]]],
    how: "Sew into a tube, turn, thread the elastic, join the ends." },
]);

const clamp = (n) => Math.max(0, Number(n) || 0);

/**
 * Where these pieces go in these offcuts, or null. Guillotine packing: each piece, largest first, goes into the
 * first free rectangle it fits (turned if it must), which splits into the strip beside it and the
 * strip below. Plain and honest: it never claims a fit a real lay could not give.
 * Gives one {piece, offcut, x, y, w, l} for each cut: its row in `pieces`, the offcut, and its corner and size there (cm).
 */
export function placePieces(offcuts, pieces) {
  const free = offcuts.map(([w, l], offcut) => ({ w: clamp(w), l: clamp(l), offcut, x: 0, y: 0 })).filter((f) => f.w > 0 && f.l > 0);
  const all = pieces.flatMap(([, w, l, n], piece) => Array.from({ length: n }, () => ({ w, l, piece })))
    .sort((a, b) => b.w * b.l - a.w * a.l);
  const out = [];
  for (const p of all) {
    free.sort((a, b) => a.w * a.l - b.w * b.l);
    const fits = (f) => [[p.w, p.l], [p.l, p.w]].find(([w, l]) => w <= f.w && l <= f.l), i = free.findIndex(fits);
    if (i < 0) return null;
    const [f] = free.splice(i, 1), [w, l] = fits(f);
    if (f.w - w > 0) free.push({ ...f, w: f.w - w, x: f.x + w });
    if (f.l - l > 0) free.push({ ...f, w, l: f.l - l, y: f.y + l });
    out.push({ piece: p.piece, offcut: f.offcut, x: f.x, y: f.y, w, l });
  }
  return out;
}
/** Do these pieces fit in these offcuts? */
export const piecesFit = (offcuts, pieces) => placePieces(offcuts, pieces) !== null;
