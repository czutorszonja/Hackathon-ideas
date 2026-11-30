// Site settings the owner can change without touching the page logic.

export const SITE = {
  name: "SZUGAR Studio",
  // Your own shop for ready-printed patterns, e.g. an Etsy listing. Leave null to hide the line.
  patternShopUrl: null,
  patternShopLabel: "Buy a ready-printed pattern",
  // The deadstock fabric supplier (its own agentic website). Leave null to hide the link.
  fabricShopUrl: "http://localhost:8081/", // set by scripts/set-origins.mjs from deploy/origins.json
  fabricShopName: "The Remnant Room",
};

// The collective: independent designers whose pieces follow the SZUGAR Fit Standard.
// Each publishes catalogue.json at its root and an agent network ("network" is the
// network URL). Both designers are fictional members made up for this demo.
// The addresses are set by scripts/set-origins.mjs from deploy/origins.json (local ones
// in the repository).
export const COLLECTIVE = [
  {
    id: "pipacs",
    name: "SZUGAR × Pipacs",
    url: "http://[::1]:8082/",
    network: "http://[::1]:8082/pipacs",
    look: "70s folk prints: poppies, market stripes and gingham",
  },
  {
    id: "kavics",
    name: "SZUGAR × Kavics",
    url: "http://[::1]:8083/",
    network: "http://[::1]:8083/kavics",
    look: "undyed linen, hemp and natural indigo",
  },
];

// Starting measurements (a typical UK 10), so the page shows an outfit straight away.
export const STARTER_MEASUREMENTS = {
  bust: 92,
  waist: 72,
  hip: 98,
  hipDepth: 20.5,
  height: 165,
};

// Cloth colours for the studio's own pieces: the SZUGAR palette (docs/brand.md). The ids
// are what the assistant uses. `motifs` colour a print on that ground, in the order the 3D
// preview's print textures read them: [motif, accent, dark, leaf] (gingham uses a cream
// ground, or the motif on `light` colours).
export const FACE_COLOURS = [
  { id: "parchment", name: "Parchment", hex: "#EDE1C8", light: true, motifs: ["#BB1735", "#E8962E", "#303030", "#A69577"] },
  { id: "oxblood", name: "Oxblood", hex: "#581213", motifs: ["#E4BF8E", "#E8962E", "#303030", "#A69577"] },
  { id: "crimson", name: "Crimson", hex: "#BB1735", motifs: ["#EDE1C8", "#E8962E", "#581213", "#E4BF8E"] },
  { id: "caramel", name: "Caramel", hex: "#E4BF8E", light: true, motifs: ["#BB1735", "#E8962E", "#581213", "#8C6447"] },
  { id: "orange", name: "Orange", hex: "#E8962E", motifs: ["#581213", "#EDE1C8", "#303030", "#8C6447"] },
  { id: "rust", name: "Rust", hex: "#8C6447", motifs: ["#E4BF8E", "#E8962E", "#303030", "#A69577"] },
  { id: "sage", name: "Sage", hex: "#A69577", motifs: ["#581213", "#E8962E", "#303030", "#EDE1C8"] },
  { id: "charcoal", name: "Charcoal", hex: "#303030", motifs: ["#E8962E", "#E4BF8E", "#BB1735", "#A69577"] },
];

// Side 1 is the print (or a plain); side 2 is always a plain.
export const SIDE1_PRINTS = ["poppy", "stripe", "gingham", "plain"];

// The studio's own cloth, until the visitor picks another.
export const STUDIO_FACES = {
  side1: { print: "poppy", colour: "parchment" },
  side2: { colour: "oxblood" },
};

// Ready-made outfits for the builder. The first one is on the page when it opens.
export const PRESETS = [
  {
    id: "folk-dress",
    label: "Bodice, puff sleeves and a midi skirt",
    modules: [
      { kind: "bodice", options: { neckline: "square" } },
      { kind: "sleeve", options: { length: "elbow", shape: "puff" } },
      { kind: "skirt-base", options: {} },
      { kind: "skirt-length", options: { length: "midi", shape: "a-line" } },
    ],
  },
  {
    id: "travel-trousers",
    label: "Shorts and wide trouser legs",
    modules: [
      { kind: "shorts-base", options: {} },
      { kind: "trouser-leg", options: { length: "ankle", shape: "wide" } },
    ],
  },
  {
    id: "boat-maxi",
    label: "Boat-neck bodice, bell sleeves and a maxi",
    modules: [
      { kind: "bodice", options: { neckline: "boat" } },
      { kind: "sleeve", options: { length: "wrist", shape: "bell" } },
      { kind: "skirt-base", options: {} },
      { kind: "skirt-length", options: { length: "maxi", shape: "flared" } },
    ],
  },
];

export const FABRIC_WIDTHS = [112, 140, 150];
export const MOTIONS = ["still", "sway", "walk"];
export const BODY_CHANGE_CM = [-15, 15];
