// Site settings the owner can change without touching the page logic.

import { CAPSULE_LOOKS, outfitPieces } from "./capsule.js";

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
    look: "Capsule sleeves: long, elbow and bell",
  },
  {
    id: "kavics",
    name: "SZUGAR × Kavics",
    url: "http://[::1]:8083/",
    network: "http://[::1]:8083/kavics",
    look: "Capsule legs and skirt lengths",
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

// Cloth colours for the studio's own pieces. The capsule uses four of them (BUILD-CAPSULE §1.2):
// black (shown as Ink, copy.js shownColour), pearl, caramel (named Camel) and oxblood; the others
// stay for designers' pieces and saved looks. The ids are what the assistant uses. `motifs` colour a finish on that ground, in the order the 3D preview's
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
  { id: "caramel", name: "Camel", hex: "#A47B52", family: "brown", motifs: ["#FBF0E2", "#7FD8E6", "#6B4A22", "#FFFFFF"] },
];

// Side 1 is a plain or a designer's print; side 2 is always a matte plain. The same enum, in this
// order, is used by the designers' catalogues and the 3D preview. No capsule piece, partner piece or
// Remnant Room fabric uses a print (BUILD-CAPSULE §1.9 #6); the page's cloth form offers plain only.
export const SIDE1_PRINTS = ["thorn", "flow", "chrome", "holo", "plain"];

// What each print is called in face names, for a designer piece or a saved look that has one.
export const PRINT_NAMES = { thorn: "Liquid thorn", flow: "Mercury", chrome: "Liquid chrome", holo: "Pearl holo" };

// A face choice: side 1 is a finish (or "plain") on a colour, side 2 a matte plain colour.
const face = (print, colour, side2) => ({ side1: { print, colour }, side2: { colour: side2 } });

// The studio's own cloth for each ready-made look, until the visitor picks another: the cloth
// a piece gets when it is added to that look, and what "reset the cloth" returns to. Each
// example look's pieces carry their own faces as well. `fallback` is for any other outfit.
// The capsule looks use the capsule palette (BUILD-CAPSULE §1.2): Ink (id black), Pearl, Camel
// (id caramel) and Oxblood, all matte plains.
export const STUDIO_FACES = {
  "tee-mini": face("plain", "pearl", "black"),
  "midi-dress": face("plain", "black", "pearl"),
  evening: face("plain", "oxblood", "caramel"),
  trousers: face("plain", "pearl", "black"),
  jumpsuit: face("plain", "caramel", "oxblood"),
  bermudas: face("plain", "pearl", "black"),
  "cargo-set": face("thorn", "silver", "graphite"),
  column: face("thorn", "silver", "graphite"),
  "wide-legs": face("thorn", "silver", "graphite"),
  fallback: face("plain", "black", "oxblood"),
};

// The words of each collection look (BUILD-CAPSULE §1.7). The pieces and faces come from
// capsule.js CAPSULE_LOOKS (one source); a look's name here is at most 24 characters (the design
// spec's preset name), its full garment name (§1.5) is CAPSULE_LOOKS' own and the label's.
const LOOK_WORDS = {
  "tee-mini": {
    name: "Tee + mini",
    note: "The opening look: the Pearl crew top over the Ink mini, both in matte wool crepe. Every other garment in the capsule starts from these two pieces.",
    brief: {
      concept: "Two neat everyday pieces that every other garment zips onto.",
      silhouette: "A fitted crew top with cap sleeves to the waist over a short, slightly A-line mini.",
      front: "Crew neck; the top's waist lap sits over the mini's waistband.",
      back: "A back zip on the top; the mini's waist tabs show at the sides.",
      construction: "Crew top with a cap carrying the sleeve zip; mini base carrying the skirt-length zip 36 cm below the waist.",
      fabric: "Matte wool crepe, Pearl reversing to Ink; Ink reversing to Camel.",
      not: "No print, no shine, nothing loose.",
    },
    lookbook: { detail: "waist", movement: "walk" },
  },
  "midi-dress": {
    name: "Long-sleeve midi dress",
    note: "The crew top and the mini, turned to Ink, with the long sleeves and the A-line midi length zipped on. Four pieces, one colour, so it reads as one dress.",
    brief: {
      concept: "Separates that become a dress once every piece shows the same colour.",
      silhouette: "Fitted long-sleeve top over an A-line midi that swings clear of the legs.",
      front: "Crew neck; a fine tonal zip line at the sleeve cap and 36 cm below the waist.",
      back: "Back zip; the midi falls level all round.",
      construction: "Crew top, long sleeves, mini base and the midi length, joined by three tonal zips and the waist lap.",
      fabric: "Matte Ink wool crepe throughout; every piece turns to its second colour.",
      not: "No slit, no flare beyond an A-line.",
    },
    lookbook: { detail: "hem", movement: "walk" },
  },
  evening: {
    name: "Waistcoat + pencil skirt",
    note: "The waistcoat turned to its Oxblood face over the Ink mini with the knee length zipped on. The one Oxblood face in the capsule, kept for the evening.",
    brief: {
      concept: "A sharp V waistcoat over a narrow pencil skirt.",
      silhouette: "Fitted sleeveless V waistcoat to the waist over a knee-length pencil.",
      front: "A 14 cm V neck and a centre-front zip; the armhole sits close under the arm.",
      back: "A 15 cm vent at centre back of the knee length.",
      construction: "Waistcoat (no sleeve zip), mini base and the knee pencil length.",
      fabric: "Matte crepe: the waistcoat's Oxblood reverse, Ink skirt.",
      not: "No sleeves, nothing loose.",
    },
    lookbook: { detail: "waist", movement: "turn" },
  },
  trousers: {
    name: "Top + slim trousers",
    note: "The Pearl crew top with elbow sleeves, over Ink shorts with the slim ankle legs zipped on. Unzip the legs and the same shorts are shorts again.",
    brief: {
      concept: "Everyday trousers made from shorts and a pair of legs.",
      silhouette: "Fitted elbow-sleeve top over slim, pressed ankle trousers.",
      front: "Crew neck; a pressed crease down each leg; the leg zip 6 cm below the crotch.",
      back: "Back zip on the top; clean seat and legs.",
      construction: "Crew top, elbow sleeves, shorts base and the slim ankle legs.",
      fabric: "Matte crepe: Pearl top and sleeves, Ink trousers.",
      not: "No volume at the hip or thigh.",
    },
    lookbook: { detail: "leg", movement: "walk" },
  },
  jumpsuit: {
    name: "Wide-leg jumpsuit",
    note: "The waistcoat, the shorts and the wide legs, all on their Camel face. One colour from neck to ankle, so the three pieces read as one garment: the Waistcoat wide-leg jumpsuit.",
    brief: {
      concept: "A jumpsuit that is a waistcoat, shorts and a pair of legs.",
      silhouette: "Fitted V waistcoat over wide legs that fall almost straight from the hip.",
      front: "V neck and centre-front zip; pressed creases; the hem just breaks on the shoe.",
      back: "Clean back; the legs fall level.",
      construction: "Waistcoat, shorts base and the wide ankle legs.",
      fabric: "Matte Camel wool crepe throughout.",
      not: "No palazzo width, no sleeves.",
    },
    lookbook: { detail: "leg", movement: "walk" },
  },
  bermudas: {
    name: "Top + bermudas",
    note: "The Pearl crew top with the bell sleeves, over Camel shorts with the knee legs zipped on. The bell opens softly from the elbow; the bermudas are pressed.",
    brief: {
      concept: "A soft bell sleeve against neat pressed bermudas.",
      silhouette: "Fitted top with three-quarter sleeves that spread from the elbow, over straight knee-length bermudas.",
      front: "Crew neck; the sleeve zip at the cap; pressed creases.",
      back: "Back zip; level hems.",
      construction: "Crew top, bell sleeves, shorts base and the knee legs.",
      fabric: "Matte crepe: Pearl top and sleeves, Camel bermudas.",
      not: "No frill or flounce at the sleeve hem.",
    },
    lookbook: { detail: "sleeve", movement: "turn" },
  },
};

/** A collection look as a preset: its pieces in the face each shows (side 1 = the face out). */
function capsulePreset(look) {
  const w = LOOK_WORDS[look.id];
  return {
    id: look.id,
    label: `${look.name}: ${outfitPieces(look).map((p) => p.name.toLowerCase()).join(", ")}`,
    name: w.name,
    note: w.note,
    brief: w.brief,
    modules: outfitPieces(look).map((p) => ({ kind: p.kind, cut: p.cut, faces: p.faces, drape: p.drape })),
    lookbook: w.lookbook,
  };
}

// Ready-made outfits. The first one is on the page when it opens.
// The six collection looks are the capsule's (BUILD-CAPSULE §1.7, contract K10: the same ids, in
// this order, as site-actions.js DESIGNED_PRESETS); they follow the design spec's preset shape
// (design-spec.js PRESET_SCHEMA), and page.usePreset puts one on through loadSample('capsule').
// The three legacy outfits keep the Standard options only: still accepted by name, not shown.
export const PRESETS = [
  ...CAPSULE_LOOKS.map(capsulePreset),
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
