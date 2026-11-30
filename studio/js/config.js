// Site settings the owner can change without touching the page logic.

export const SITE = {
  name: "Bias & Block",
  // Your own shop for ready-printed patterns, e.g. an Etsy listing. Leave null to hide the line.
  patternShopUrl: null,
  patternShopLabel: "Buy a ready-printed pattern",
  // The fabric shop partner site (its own agentic website). Leave null to hide the link.
  fabricShopUrl: "http://localhost:8081/", // local dev; the shop's https address once hosted
  fabricShopName: "The Remnant Room",
};

// Starting measurements (a typical UK 12 / US 8), so the page shows a pattern straight away.
export const STARTER_MEASUREMENTS = {
  waist: 72,
  hip: 98,
  hipDepth: 20.5,
  skirtLength: 58,
  bust: 92,
  height: 165,
};

// Fabric colours for the 3D preview: the SZUGAR palette (docs/brand.md). The ids are what
// the assistant uses. `motifs` colour the prints on that ground, in the order the preview's
// print textures read them: [motif, accent, dark, leaf] (stripe uses the motif; gingham uses a
// cream ground, or the motif on `light` colours).
export const FABRIC_COLOURS = [
  { id: "oxblood", name: "Oxblood", hex: "#581213", motifs: ["#E4BF8E", "#E8962E", "#303030", "#A69577"] },
  { id: "crimson", name: "Crimson", hex: "#BB1735", motifs: ["#EDE1C8", "#E8962E", "#581213", "#E4BF8E"] },
  { id: "caramel", name: "Caramel", hex: "#E4BF8E", light: true, motifs: ["#BB1735", "#E8962E", "#581213", "#8C6447"] },
  { id: "orange", name: "Orange", hex: "#E8962E", motifs: ["#581213", "#EDE1C8", "#303030", "#8C6447"] },
  { id: "rust", name: "Rust", hex: "#8C6447", motifs: ["#E4BF8E", "#E8962E", "#303030", "#A69577"] },
  { id: "sage", name: "Sage", hex: "#A69577", motifs: ["#581213", "#E8962E", "#303030", "#EDE1C8"] },
  { id: "parchment", name: "Parchment", hex: "#EDE1C8", light: true, motifs: ["#BB1735", "#E8962E", "#303030", "#A69577"] },
  { id: "charcoal", name: "Charcoal", hex: "#303030", motifs: ["#E8962E", "#E4BF8E", "#BB1735", "#A69577"] },
];

// "" is plain. Poppy, stripe and gingham are the collective's catalogue prints.
export const FABRIC_PRINTS = ["", "poppy", "stripe", "gingham"];
export const FABRIC_WIDTHS = [112, 140, 150];
export const MOTIONS = ["still", "sway", "walk"];
