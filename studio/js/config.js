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

// Starting measurements, so the page shows an outfit straight away: the medium display figure
// (js/display-figure.js DISPLAY_FIGURE): 175 cm, toned, neither heavy nor skinny (about UK 8-10).
export const STARTER_MEASUREMENTS = {
  bust: 87,
  waist: 65,
  hip: 93,
  hipDepth: 20,
  height: 175,
};

// Cloth colours for the studio's own pieces: the SZUGAR Chrome palette (docs/brand.md), with
// three warm plains (oxblood, ember, caramel) for the example looks. The ids are what the
// assistant uses. `motifs` colour a finish on that ground, in the order the 3D preview's
// finish textures read them: [line, accent, dark, light]. `family` is the colour family The
// Remnant Room files the same colour under, so a fabric request can name it.
export const FACE_COLOURS = [
  { id: "silver", name: "Silver", hex: "#ADB1B6", light: true, family: "grey", motifs: ["#EEF1F4", "#7FD8E6", "#2A2F37", "#FFFFFF"] },
  { id: "pearl", name: "Pearl", hex: "#E6E3DE", light: true, family: "neutral", motifs: ["#C9CED6", "#7FD8E6", "#3D434C", "#FFFFFF"] },
  { id: "graphite", name: "Graphite", hex: "#2E333B", family: "grey", motifs: ["#C9CED6", "#7FD8E6", "#16181C", "#EEF1F4"] },
  { id: "gunmetal", name: "Gunmetal", hex: "#5A616B", family: "grey", motifs: ["#D9DDE2", "#7FD8E6", "#2A2F37", "#EEF1F4"] },
  { id: "ice", name: "Ice", hex: "#BFD6DF", light: true, family: "blue", motifs: ["#EEF6F9", "#0B6477", "#3E6B78", "#FFFFFF"] },
  { id: "lilac", name: "Lilac", hex: "#C7C0D8", light: true, family: "purple", motifs: ["#F1EEF7", "#7FD8E6", "#4A4270", "#FFFFFF"] },
  { id: "signal", name: "Signal red", hex: "#B3122B", family: "red", motifs: ["#E9ECEF", "#7FD8E6", "#5E0A17", "#F3F5F7"] },
  { id: "black", name: "Black", hex: "#16181C", family: "black", motifs: ["#B9C0CA", "#7FD8E6", "#000000", "#E9ECEF"] },
  { id: "oxblood", name: "Oxblood", hex: "#581213", family: "red", motifs: ["#E3C4C6", "#7FD8E6", "#2B0607", "#F4E7E7"] },
  { id: "ember", name: "Ember", hex: "#E8962E", light: true, family: "orange", motifs: ["#FFF1DE", "#7FD8E6", "#7A3E0A", "#FFFFFF"] },
  { id: "caramel", name: "Caramel", hex: "#E4BF8E", light: true, family: "brown", motifs: ["#FBF0E2", "#7FD8E6", "#6B4A22", "#FFFFFF"] },
];

// Side 1 is a statement finish (or a plain); side 2 is always a matte plain. The same
// enum, in this order, is used by the designers' catalogues and the 3D preview.
export const SIDE1_PRINTS = ["thorn", "flow", "chrome", "holo", "plain"];

// What each finish is called on the page and in face names ("Liquid thorn on silver").
export const PRINT_NAMES = { thorn: "Liquid thorn", flow: "Mercury", chrome: "Liquid chrome", holo: "Pearl holo" };

// A face choice: side 1 is a finish (or "plain") on a colour, side 2 a matte plain colour.
const face = (print, colour, side2) => ({ side1: { print, colour }, side2: { colour: side2 } });

// The studio's own cloth for each ready-made look, until the visitor picks another: the cloth
// a piece gets when it is added to that look, and what "reset the cloth" returns to. Each
// example look's pieces carry their own faces as well. `fallback` is for any other outfit.
export const STUDIO_FACES = {
  orbit: face("plain", "black", "graphite"),
  comet: face("plain", "graphite", "black"),
  "pleat-static": face("plain", "ice", "graphite"),
  meridian: face("plain", "oxblood", "black"),
  "half-moon": face("plain", "signal", "black"),
  "fault-line": face("plain", "black", "graphite"),
  "cargo-set": face("thorn", "silver", "graphite"),
  column: face("thorn", "silver", "graphite"),
  "wide-legs": face("thorn", "silver", "graphite"),
  fallback: face("plain", "black", "oxblood"),
};

// Ready-made outfits. The first one is on the page when it opens.
// The six example looks follow the design spec's preset shape (studio/js/design-spec.js
// PRESET_SCHEMA): pieces with a cut, faces and drape, a name, a two-sentence designer's
// note, the garment brief and a lookbook hint. Their rules (studio/tests/presets.test.mjs):
// at most one feature per look that the studio does not draft as a pattern at band B, and
// liquid chrome or pearl holo on at most one piece. The three legacy outfits keep the
// Standard options only: still accepted by name, not shown as chips.
export const PRESETS = [
  {
    id: "orbit",
    label: "Chrome funnel crop on armlets, graphite gauntlets and a black floor pencil with a front slit",
    name: "ORBIT",
    note: "A chrome crop with a funnel collar floats over a black floor-length pencil skirt; the shoulders are bare, and graphite three-quarter gauntlets hang from armlets below them, so the gap is part of the design. The skirt splits 55 cm at centre front and falls 20 cm longer on the left, so the line breaks on a diagonal as she walks.",
    brief: {
      concept: "A short armoured crop floating over one long dark column.",
      silhouette: "Long and narrow: point-hem crop with a 6 cm funnel collar and bare shoulders, three-quarter gauntlets on armlets, a floor-length pencil skirt.",
      front: "The crop ends in a 6 cm point at centre front; princess seams run over the bust; the skirt splits 55 cm at centre front.",
      back: "Level crop hem; the skirt hem drops on a diagonal to the left.",
      construction: "Shoulder none with 5 cm armlets carrying the sleeve zips; princess lines; skirt base plus a floor pencil length, cf slit 55 cm, asym left 20 cm.",
      fabric: "Crisp chrome bodice; graphite gauntlets that flare a little below the elbow; a firm matte black for the skirt.",
      not: "No puffed shoulder, no gathers, no warm accent.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "crop", fit: "bodycon", lines: "princess" }, neck: { style: "funnel", heightCm: 6 }, hem: { shape: "point", dropCm: 6 }, shoulder: { style: "none", armlets: true } }, faces: face("chrome", "silver", "oxblood"), drape: "crisp" },
      { kind: "sleeve", cut: { sleeve: { length: "three-quarter", profile: "gauntlet" } }, faces: face("plain", "graphite", "black"), drape: "medium" },
      { kind: "skirt-base", cut: {}, faces: face("plain", "black", "graphite"), drape: "crisp" },
      { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "pencil" }, asym: { side: "left", hemCm: 20 }, slits: [{ at: "cf", heightCm: 55 }] }, faces: face("plain", "black", "graphite"), drape: "crisp" },
    ],
    lookbook: { detail: "sleeve", movement: "walk" },
  },
  {
    id: "comet",
    label: "Black underbust top whose back falls behind the knee, on armlets, over graphite floor column trousers",
    name: "COMET",
    note: "From the front it is a short, body-close top with a funnel collar and bare shoulders; from the side its hem sweeps down in one crisp curve to a tail behind the knee, lined in the pearl reverse. Black gauntlets hang from armlets, and graphite column trousers run to the floor, so the tail is the only volume in the look.",
    brief: {
      concept: "A short top from the front, a long sculpted tail from the side and back.",
      silhouette: "Underbust bodycon top whose high-low hem falls 60 cm at centre back, over floor-length column trousers; gauntlets on armlets.",
      front: "Ends just below the bust; a 6 cm funnel collar; bare shoulders.",
      back: "The hem curves down round the sides without a break to a tail behind the knee; the pearl reverse shows inside it.",
      construction: "Bodycon underbust bodice, shoulder none with armlets, high-low hem back 60 cm; hand gauntlets; shorts base with floor column legs.",
      fabric: "Crisp matte black that holds the curve of the tail, reversing to pearl; black gauntlets; graphite trousers.",
      not: "No volume at the sleeves or the shoulders; no shorts; the back carries the design.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "underbust", fit: "bodycon" }, neck: { style: "funnel", heightCm: 6 }, shoulder: { style: "none", armlets: true }, hem: { shape: "high-low", backCm: 60 } }, faces: face("plain", "black", "pearl"), drape: "crisp" },
      { kind: "sleeve", cut: { sleeve: { length: "hand", profile: "gauntlet" } }, faces: face("plain", "black", "graphite"), drape: "medium" },
      { kind: "shorts-base", cut: {}, faces: face("plain", "graphite", "black"), drape: "medium" },
      { kind: "trouser-leg", cut: { leg: { length: "floor", silhouette: "column", shape: { knee: 0.8, hem: 0.78 }, crease: true } }, faces: face("plain", "graphite", "black"), drape: "medium" },
    ],
    lookbook: { detail: "back", movement: "turn" },
  },
  {
    id: "pleat-static",
    label: "Ice sleeveless hip-length top, graphite gauntlets on armlets and a box-pleated holo mini below it",
    name: "PLEAT STATIC",
    note: "A sleeveless ice top with a square neck runs past the waist to the hip, and below it the box pleats of a holo mini open out. Graphite gauntlets hang from armlets, and the lilac reverse flashes inside the pleats as she walks.",
    brief: {
      concept: "A dropped line: a long matte top, then a short band of pleats that flash when they move.",
      silhouette: "Hip-length bodycon top with a square neck and bare shoulders, hand-length gauntlets on armlets, a pleated mini showing below the top.",
      front: "Square neck; the top runs straight to the hip; the pleats start below it.",
      back: "The same line; pleats all round.",
      construction: "Hip-length bodycon bodice, shoulder none with armlets; gauntlets with thumb loops; skirt base with 16 box pleats 1.4 cm deep, stitched 6 cm.",
      fabric: "Matte ice plain top reversing to graphite; graphite gauntlets; pearl holo pleats reversing to lilac.",
      not: "No skirt length, no midriff, no second shiny piece.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "hip", fit: "bodycon" }, neck: { style: "square" }, shoulder: { style: "none", armlets: true } }, faces: face("plain", "ice", "graphite"), drape: "medium" },
      { kind: "sleeve", cut: { sleeve: { length: "hand", profile: "gauntlet" } }, faces: face("plain", "graphite", "black"), drape: "medium" },
      { kind: "skirt-base", cut: { pleats: { style: "box", count: 16, depthCm: 1.4, stitchedCm: 6 } }, faces: face("holo", "pearl", "lilac"), drape: "crisp" },
    ],
    lookbook: { detail: "pleats", movement: "walk" },
  },
  {
    id: "meridian",
    label: "Oxblood high-neck mini column with an open back, over a floor pencil skirt with a left-front slit",
    name: "MERIDIAN",
    note: "One colour and one long line: a sleeveless mini column with a high neck and an open back runs over a floor-length pencil skirt in the same oxblood, so nothing breaks at the waist. The only other break is a 40 cm slit at the left front, which shows the black reverse when she walks.",
    brief: {
      concept: "Restraint: a floor-length column in one colour, opened only at the back and at one slit.",
      silhouette: "Long and narrow: a sleeveless, body-close mini column with a high neck over a floor pencil skirt.",
      front: "High neck, cut-in armholes; the mini covers the skirt base; a 40 cm slit at the left front of the skirt.",
      back: "The neckline drops 20 cm at the back; level at the floor, with the pencil's own vent.",
      construction: "Mini-length bodycon bodice, shoulder none, back neck 20 cm deep; skirt base plus a floor pencil length.",
      fabric: "Matte oxblood plain throughout, reversing to black.",
      not: "No print, no chrome, no sleeves, no midriff; nothing competes with the line.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "mini", fit: "bodycon" }, neck: { style: "high", backDepthCm: 20 }, shoulder: { style: "none" } }, faces: face("plain", "oxblood", "black"), drape: "medium" },
      { kind: "skirt-base", cut: {}, faces: face("plain", "oxblood", "black"), drape: "medium" },
      { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "pencil" }, slits: [{ at: "left-front", heightCm: 40 }] }, faces: face("plain", "oxblood", "black"), drape: "medium" },
    ],
    lookbook: { detail: "back", movement: "walk" },
  },
  {
    id: "half-moon",
    label: "One-shoulder black top with an underbust cut-out over a signal-red godet maxi",
    name: "HALF-MOON",
    note: "A black top cut on a diagonal from the left shoulder to under the right arm, with one slot cut out under the bust, sits over a signal-red maxi skirt. Six half-moon godets open below the knee, so the skirt is narrow at the hip and swings out only at the hem.",
    brief: {
      concept: "Narrow above, flared only at the hem: half-moon godets that open as she moves.",
      silhouette: "One-shoulder bodycon top to the waist over a maxi skirt that stays close to the knee and flares in six godets below it.",
      front: "The top edge runs from the left shoulder to under the right arm; an underbust slot cut-out; the godets open below the knee.",
      back: "The same diagonal; godets all round.",
      construction: "One-shoulder bodice, right side bare, underbust cut-out 6 cm; skirt base plus a maxi godet length with 6 godets 30 cm wide and 40 cm deep.",
      fabric: "Crisp matte black top reversing to graphite; fluid signal-red skirt reversing to black, so the godets fall and swing.",
      not: "No sleeves, no gathers, no fullness above the knee.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "waist", fit: "bodycon" }, asym: { side: "right", strapless: true }, cutouts: [{ at: "underbust", sizeCm: 6 }] }, faces: face("plain", "black", "graphite"), drape: "crisp" },
      { kind: "skirt-base", cut: {}, faces: face("plain", "signal", "black"), drape: "medium" },
      { kind: "skirt-length", cut: { skirt: { length: "maxi", silhouette: "godet", godets: { count: 6, widthCm: 30, depthCm: 40 } } }, faces: face("plain", "signal", "black"), drape: "fluid" },
    ],
    lookbook: { detail: "hem", movement: "walk" },
  },
  {
    id: "fault-line",
    label: "High-neck black top with a slash cut-out, chrome gauntlets and a diagonal signal-red wrap midi",
    name: "FAULT LINE",
    note: "A signal-red midi wraps right over left, and its hem runs on a diagonal from the right knee to the left ankle with a 55 cm slit at the left front; where the wrap opens, the pearl reverse shows. Above it sit a black high-neck top to the waist with one slash cut-out and chrome gauntlets to the hand.",
    brief: {
      concept: "The reversible cloth used as design: where the wrap opens, the second face shows.",
      silhouette: "Fitted high-neck top to the waist over a wrap midi with a diagonal hem; gauntlet sleeves to the hand.",
      front: "The wrap laps right over left by 20 cm; the hem falls from the right knee to the left ankle; a 55 cm slit at the left front.",
      back: "The diagonal continues round the back; the top's hem is level.",
      construction: "Waist-length bodice, high neck, set-in shoulders, one 12 cm slash cut-out; gauntlets with thumb loops; skirt base plus a midi wrap length, asym left 26 cm.",
      fabric: "Matte black top; chrome gauntlets; signal-red plain skirt reversing to pearl.",
      not: "No volume anywhere; the diagonal and the reverse face do the work.",
    },
    modules: [
      { kind: "bodice", cut: { body: { length: "waist", fit: "bodycon" }, neck: { style: "high" }, shoulder: { style: "set" }, cutouts: [{ at: "slash", sizeCm: 12 }] }, faces: face("plain", "black", "graphite"), drape: "medium" },
      { kind: "sleeve", cut: { sleeve: { length: "hand", profile: "gauntlet" } }, faces: face("chrome", "silver", "black"), drape: "medium" },
      { kind: "skirt-base", cut: {}, faces: face("plain", "signal", "pearl"), drape: "medium" },
      { kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "straight" }, wrap: { overlapCm: 20, side: "right" }, asym: { side: "left", hemCm: 26 }, slits: [{ at: "left-front", heightCm: 55 }] }, faces: face("plain", "signal", "pearl"), drape: "fluid" },
    ],
    lookbook: { detail: "wrap", movement: "walk" },
  },
  // ----- Legacy outfits (Standard options only): accepted by name, not shown as chips.
  {
    id: "cargo-set",
    legacy: true,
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
    legacy: true,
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
    legacy: true,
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
