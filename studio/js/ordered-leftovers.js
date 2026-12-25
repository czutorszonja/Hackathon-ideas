// What is left of the cloth when one marketplace design is cut, and what can be made from it: the same layout the
// price is worked out from (scripts/build-cloth-needs.mjs), at the visitor's size once they have given one.
import { StudioPage } from "./app.js";
import { estimateFabric } from "./garments/index.js";
import { layoutLeftovers } from "./garments/common.js";
import { catalogue, tryPiece } from "./collective.js";
import { cloth } from "./swatches.js";
import { INSIDE } from "./prices.js";
import { makesFrom, placeMakes } from "./offcut-makes.js";

/**
 * item: a design; key: the cloth it is ordered in ("cotton-velvet/emerald"); like: the page whose figure it is cut for.
 * Gives {best: [make], cloths: [{key, name, colour, lays, offcutsCm, put, metres}], drafts} or null when it cannot be laid out.
 * The outside cloth comes first; the inside is offered only when the outside leaves nothing big enough.
 */
export function leftoversOf(item, key, like = null) {
  const page = new StudioPage({ savedStores: [] });
  if (like && like.measurementSource && like.measurementSource !== "starter") { page.measurements = { ...like.measurements }; page.measurementSource = like.measurementSource; page.figure = like.figure ? { ...like.figure } : like.figure; }
  if (item.parts[0].kind === "sleeve") tryPiece(page, "vow", catalogue().find((x) => x.id === "vow").fabric); // sleeves need an armhole
  if (!tryPiece(page, item.id, key).ok) return null;
  const idx = page.modules.map((m, i) => (new RegExp(`^mk-${item.id}-\\d+$`).test(m.uid || "") ? i : -1)).filter((i) => i >= 0), drafts = page.derived.drafts;
  if (!idx.length) return null;
  const cut = (k) => {
    const f = cloth(k), est = f && estimateFabric({ drafts: idx.map((i) => drafts[i]) }, { fabricWidthCm: f.width }); if (!est || !est.ok) return null;
    const lo = layoutLeftovers({ drafts: idx.map((i) => drafts[i]) }, est); if (!lo) return null;
    return { key: k, name: f.name, colour: f.hex, offcutsCm: lo.offcutsCm, uids: [], lays: [{ est, idx, offcutsCm: lo.offcutsCm, offcutAt: lo.offcutAt, areaCm2: lo.areaCm2 }] };
  };
  for (const keys of [[key], [key, INSIDE]]) {
    const cloths = keys.map(cut).filter(Boolean), { best } = makesFrom(cloths);
    if (best.length) return { best, drafts, cloths: cloths.map((c) => ({ ...c, put: placeMakes(c, best) })).filter((c) => c.put.length) };
  }
  return { best: [], drafts, cloths: [] };
}
