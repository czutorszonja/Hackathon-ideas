// The size the marketplace shows every piece on: the page's own figure, as a UK dress size. One size for the whole site: said
// in the chat ("I'm a US 10"), chosen over the marketplace, or measured, it is the figure in Create and in every picture.
import { SIZE_SYSTEMS, rowFor } from "./body-types.js";
import { UK_SIZES } from "./standard.js";

/** The sizes every design was photographed on (scripts/collective-photos/sizes.cjs). */
export const CHART = Object.freeze(UK_SIZES.map((x) => x.uk));
/** The UK size the pictures are on, or null for the studio's own mannequin. A size between two is shown on the larger. */
export function shownSize(page) {
  if (!page || page.measurementSource === "starter") return null;
  const said = page.body && page.body.uk;
  if (said) return CHART.find((uk) => uk >= said) ?? CHART.at(-1);
  // (no size named: the nearest by what they measured)
  const m = page.measurements, off = (uk) => { const r = rowFor(uk); return ["bust", "waist", "hip"].reduce((n, k) => n + (Number.isFinite(m[k]) ? Math.abs(m[k] - r[k]) : 0), 0); };
  return CHART.reduce((best, uk) => (off(uk) < off(best) ? uk : best), CHART[0]);
}
/** Whether the figure is more than a dress size: a shape, a trait, their own measurements or a scan. */
export function isShaped(page) {
  if (!page || page.measurementSource === "starter") return false;
  const b = page.body;
  return !b || b.uk == null || !!b.shape || !!(b.traits && b.traits.length) || b.low != null || Object.keys(b.measured || {}).length > 0 || !!(page.useScanBody && page.scanBody);
}
/** A size as the list names it: "UK 14 \u00b7 US 10 \u00b7 EU 42". */
export const sizeOption = (uk) => ["uk", "us", "eu"].map((id) => { const x = SIZE_SYSTEMS.find((y) => y.id === id); return `${x.label} ${uk + x.less}`; }).join(" \u00b7 ");
