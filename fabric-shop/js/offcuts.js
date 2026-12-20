// What a sewist can make from the offcuts of a cut: The Remnant Room's small makes, each with its
// cut pieces (cm, 1 cm seams included), checked against the offcut sizes a cutting layout leaves.
// Pure: no page, no basket. site-actions.js offers it to this page's assistant and
// bridge/bridge-actions.js to other sites' assistants (the SZUGAR Studio sends its offcuts).
import { SHOP } from "./catalog.js";

/**
 * The makes, largest first. `ways` are alternative cut lists: the first is the plain one, a later
 * one joins shorter pieces with a seam (said in the answer). Each piece: [name, width, length, count].
 */
export const OFFCUT_MAKES = Object.freeze([
  { id: "tote", name: "Unlined tote bag", finished: "about 37 × 42 cm, two straps", notions: "none",
    ways: [[["body, folded at the base", 40, 90, 1], ["strap", 8, 60, 2]]],
    how: "Fold the body in half, sew the sides, box the corners 4 cm; fold each strap in four lengthways, topstitch and sew inside the top hem." },
  { id: "fruit-bag", name: "Drawstring fruit and veg bag", finished: "about 27 × 33 cm", notions: "1 m cord",
    ways: [[["body, folded at the base", 30, 70, 1]], [["body", 30, 35, 2]]],
    how: "Sew the sides, turn a 2 cm channel at the top, thread the cord." },
  { id: "sash", name: "Tie belt", finished: "about 4 × 145 cm", notions: "none",
    ways: [[["belt", 10, 150, 1]], [["belt half", 10, 76, 2]]],
    how: "Fold lengthways right sides together, sew with angled ends, turn and press." },
  { id: "scarf", name: "Skinny neck scarf", finished: "about 10 × 105 cm", notions: "none",
    ways: [[["scarf", 12, 110, 1]], [["scarf half", 12, 56, 2]]],
    how: "Fold lengthways, sew leaving a 6 cm gap, turn, press and close the gap by hand." },
  { id: "pocket-square", name: "Pocket square", finished: "30 × 30 cm", notions: "none",
    ways: [[["square", 32, 32, 1]]],
    how: "Turn a narrow double hem on all four sides." },
  { id: "headband", name: "Knotted headband", finished: "about 9 cm wide", notions: "15 cm of 1 cm elastic",
    ways: [[["band", 12, 46, 2]]],
    how: "Sew each band into a tube, knot the two tubes together at the centre, close the back over the elastic." },
  { id: "purse", name: "Zip purse", finished: "about 13 × 16 cm", notions: "a 14 cm zip",
    ways: [[["side", 16, 18, 2]]],
    how: "Sew the zip between the two tops, open it halfway, sew round the other three sides and turn." },
  { id: "bow", name: "Hair bow", finished: "about 12 × 7 cm", notions: "a hair clip",
    ways: [[["bow", 14, 36, 1], ["knot", 6, 8, 1]]],
    how: "Sew the bow into a tube, turn, fold the ends to the centre, wrap the knot round and stitch to the clip." },
  { id: "scrunchie", name: "Scrunchie", finished: "about 12 cm across", notions: "20 cm of 1 cm elastic",
    ways: [[["tube", 10, 50, 1]], [["tube half", 10, 26, 2]]],
    how: "Sew into a tube, turn, thread the elastic, join the ends." },
]);

const clamp = (n) => Math.max(0, Number(n) || 0);

/**
 * Do these pieces fit in these offcuts? Guillotine packing: each piece, largest first, goes into the
 * first free rectangle it fits (turned if it must), which splits into the strip beside it and the
 * strip below. Plain and honest: it never claims a fit a real lay could not give.
 */
export function piecesFit(offcuts, pieces) {
  const free = offcuts.map(([w, l]) => [clamp(w), clamp(l)]).filter(([w, l]) => w > 0 && l > 0);
  const all = pieces.flatMap(([, w, l, n]) => Array.from({ length: n }, () => [w, l]))
    .sort((a, b) => b[0] * b[1] - a[0] * a[1]);
  for (const [pw, pl] of all) {
    let placed = false;
    free.sort((a, b) => a[0] * a[1] - b[0] * b[1]);
    for (let i = 0; i < free.length && !placed; i++) {
      const [fw, fl] = free[i];
      for (const [w, l] of [[pw, pl], [pl, pw]]) {
        if (w <= fw && l <= fl) {
          free.splice(i, 1);
          if (fw - w > 0) free.push([fw - w, fl]);
          if (fl - l > 0) free.push([w, fl - l]);
          placed = true;
          break;
        }
      }
    }
    if (!placed) return false;
  }
  return true;
}

/**
 * The makes that fit the offcuts, largest first (at most `limit`), each with its cut list, and the
 * shop's charity trims for what is left.
 *
 * :param args: {offcuts: [{widthCm, lengthCm}], fabric?: string, limit?: number}
 * :return: {ok, makes: [{id, name, finished, notions, cut, joined, how}], charityTrims, note} or ok false.
 */
export function suggestOffcutMakes(args = {}) {
  const list = Array.isArray(args.offcuts) ? args.offcuts : [];
  const offcuts = list.map((o) => [clamp(o && o.widthCm), clamp(o && o.lengthCm)]).filter(([w, l]) => w > 0 && l > 0);
  if (!offcuts.length) return { ok: false, reason: "Give at least one offcut with its width and length in cm." };
  const limit = Math.min(6, Math.max(1, Math.round(Number(args.limit) || 3)));
  const makes = [];
  for (const m of OFFCUT_MAKES) {
    const at = m.ways.findIndex((way) => piecesFit(offcuts, way));
    if (at < 0) continue;
    makes.push({
      id: m.id, name: m.name, finished: m.finished, notions: m.notions,
      cut: m.ways[at].map(([piece, widthCm, lengthCm, count]) => ({ piece, widthCm, lengthCm, count })),
      joined: at > 0, how: m.how,
    });
    if (makes.length >= limit) break;
  }
  const fabric = typeof args.fabric === "string" && args.fabric.trim() ? ` in ${args.fabric.trim().slice(0, 60)}` : "";
  return {
    ok: true,
    makes,
    charityTrims: SHOP.charityTrims,
    note: makes.length
      ? `Makes that fit these offcuts${fabric}, largest first. Pieces include 1 cm seams; "joined" means two shorter pieces sewn end to end.`
      : `These offcuts${fabric} are too small for any of the shop's makes; keep them for patchwork, or the charity sewing groups can take them.`,
  };
}

/** The input of suggest_offcut_makes. */
export function offcutSchema() {
  return {
    type: "object",
    additionalProperties: false,
    required: ["offcuts"],
    properties: {
      offcuts: {
        type: "array", minItems: 1, maxItems: 8,
        description: "Each offcut rectangle left from a cutting layout, in cm.",
        items: {
          type: "object", additionalProperties: false, required: ["widthCm", "lengthCm"],
          properties: {
            widthCm: { type: "number", minimum: 1, maximum: 400 },
            lengthCm: { type: "number", minimum: 1, maximum: 2000 },
          },
        },
      },
      fabric: { type: "string", maxLength: 80, description: "The cloth, such as \"wool crepe, Ink\", for the answer." },
      limit: { type: "integer", minimum: 1, maximum: 6, description: "How many makes, largest first (default 3)." },
    },
  };
}
