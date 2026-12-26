// What a sewist can make from the offcuts of a cut: The Remnant Room's small makes, each with its
// cut pieces (cm, 1 cm seams included), checked against the offcut sizes a cutting layout leaves.
// Pure: no page, no basket. site-actions.js offers it to this page's assistant and
// bridge/bridge-actions.js to other sites' assistants (the SZUGAR Studio sends its offcuts).
import { SHOP } from "./catalog.js";
import { OFFCUT_MAKES, piecesFit } from "./makes.js";

export { OFFCUT_MAKES, piecesFit };

const clamp = (n) => Math.max(0, Number(n) || 0);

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
      fabric: { type: "string", maxLength: 80, description: "The fabric, such as \"wool crepe, Ink\", for the answer." },
      limit: { type: "integer", minimum: 1, maximum: 6, description: "How many makes, largest first (default 3)." },
    },
  };
}
