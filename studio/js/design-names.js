// design-names.js: what a designed piece is called on the page, from its cut. No imports: the page and the free script share it.
const big = (x) => x.charAt(0).toUpperCase() + x.slice(1);
/** What a piece designed here is called, by its cut: "Lantern sleeves", "Square-neck top", "Flared skirt". */
export function titleOf(kind, cut = {}) {
  if (kind === "sleeve") return `${big((cut.sleeve || {}).profile || "straight")} sleeves`;
  if (kind === "bodice") { const n = (cut.neck || {}).style || "crew"; return `${{ v: "V-neck", stand: "Stand-collar", sweetheart: "Sweetheart", keyhole: "Keyhole", plunge: "Plunge" }[n] || `${big(n)}-neck`} top`; }
  if (kind === "skirt-length") { const s = (cut.skirt || {}).silhouette || "a-line"; return `${{ godet: "Panelled", "a-line": "A-line" }[s] || big(s)} skirt`; }
  if (kind === "trouser-leg") return `${big((cut.leg || {}).silhouette || "straight")} trousers`;
  return kind === "skirt-base" ? "Mini skirt" : "Shorts";
}
