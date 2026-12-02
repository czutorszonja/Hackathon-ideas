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
    look: "Liquid thorn and liquid chrome, with signal-red plains",
  },
  {
    id: "kavics",
    name: "SZUGAR × Kavics",
    url: "http://[::1]:8083/",
    network: "http://[::1]:8083/kavics",
    look: "Mercury satin and pearl holo, with pearl, lilac and ice plains",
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

// Cloth colours for the studio's own pieces: the SZUGAR Chrome palette (docs/brand.md).
// The ids are what the assistant uses. `motifs` colour a finish on that ground, in the
// order the 3D preview's finish textures read them: [line, accent, dark, light].
export const FACE_COLOURS = [
  { id: "silver", name: "Silver", hex: "#ADB1B6", light: true, motifs: ["#EEF1F4", "#7FD8E6", "#2A2F37", "#FFFFFF"] },
  { id: "pearl", name: "Pearl", hex: "#E6E3DE", light: true, motifs: ["#C9CED6", "#7FD8E6", "#3D434C", "#FFFFFF"] },
  { id: "graphite", name: "Graphite", hex: "#2E333B", motifs: ["#C9CED6", "#7FD8E6", "#16181C", "#EEF1F4"] },
  { id: "gunmetal", name: "Gunmetal", hex: "#5A616B", motifs: ["#D9DDE2", "#7FD8E6", "#2A2F37", "#EEF1F4"] },
  { id: "ice", name: "Ice", hex: "#BFD6DF", light: true, motifs: ["#EEF6F9", "#0B6477", "#3E6B78", "#FFFFFF"] },
  { id: "lilac", name: "Lilac", hex: "#C7C0D8", light: true, motifs: ["#F1EEF7", "#7FD8E6", "#4A4270", "#FFFFFF"] },
  { id: "signal", name: "Signal red", hex: "#B3122B", motifs: ["#E9ECEF", "#7FD8E6", "#5E0A17", "#F3F5F7"] },
  { id: "black", name: "Black", hex: "#16181C", motifs: ["#B9C0CA", "#7FD8E6", "#000000", "#E9ECEF"] },
];

// Side 1 is a statement finish (or a plain); side 2 is always a matte plain. The same
// enum, in this order, is used by the designers' catalogues and the 3D preview.
export const SIDE1_PRINTS = ["thorn", "flow", "chrome", "holo", "plain"];

// What each finish is called on the page and in face names ("Liquid thorn on silver").
export const PRINT_NAMES = { thorn: "Liquid thorn", flow: "Mercury", chrome: "Liquid chrome", holo: "Pearl holo" };

// The studio's own cloth, until the visitor picks another.
export const STUDIO_FACES = {
  side1: { print: "thorn", colour: "silver" },
  side2: { colour: "graphite" },
};

// Ready-made outfits for the builder. The first one is on the page when it opens.
export const PRESETS = [
  {
    id: "cargo-set",
    label: "High-neck top, gauntlet sleeves, shorts and parachute legs",
    modules: [
      { kind: "bodice", options: { neckline: "high" } },
      { kind: "sleeve", options: { length: "wrist", shape: "straight" } },
      { kind: "shorts-base", options: {} },
      { kind: "trouser-leg", options: { length: "ankle", shape: "balloon" } },
    ],
  },
  {
    id: "column",
    label: "High-neck top, gauntlet sleeves and a column maxi",
    modules: [
      { kind: "bodice", options: { neckline: "high" } },
      { kind: "sleeve", options: { length: "wrist", shape: "straight" } },
      { kind: "skirt-base", options: {} },
      { kind: "skirt-length", options: { length: "maxi", shape: "straight" } },
    ],
  },
  {
    id: "wide-legs",
    label: "Shorts and wide trouser legs",
    modules: [
      { kind: "shorts-base", options: {} },
      { kind: "trouser-leg", options: { length: "ankle", shape: "wide" } },
    ],
  },
];

export const FABRIC_WIDTHS = [112, 140, 150];
export const MOTIONS = ["still", "sway", "walk"];
export const BODY_CHANGE_CM = [-15, 15];
