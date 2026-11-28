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

// Fabric colours for the 3D preview. The ids are what the assistant uses.
export const FABRIC_COLOURS = [
  { id: "navy", name: "Navy", hex: "#22344d" },
  { id: "terracotta", name: "Terracotta", hex: "#b5482f" },
  { id: "sage", name: "Sage", hex: "#8a9a7b" },
  { id: "mustard", name: "Mustard", hex: "#c99a2e" },
  { id: "burgundy", name: "Burgundy", hex: "#6d1f2c" },
  { id: "denim", name: "Denim blue", hex: "#4f6f8f" },
  { id: "black", name: "Black", hex: "#1c1c1e" },
  { id: "ivory", name: "Ivory", hex: "#efe6d2" },
];

export const FABRIC_PRINTS = ["", "stripe", "gingham"];
export const FABRIC_WIDTHS = [112, 140, 150];
export const MOTIONS = ["still", "sway", "walk"];
