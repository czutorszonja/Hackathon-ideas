// SZUGAR × Kavics — the designer, the shop's rules and the catalogue. A FICTIONAL
// designer, made up for this demo of the SZUGAR collective. Every page, the actions,
// the bridge and catalogue.json read this one file (designers/sync.mjs writes
// catalogue.json from it). Prices in whole pounds; stock per fit band A–F.
//
// Kavics makes the extra legs and skirt lengths for the SZUGAR capsule
// (scratch/hero/capsule/BUILD-CAPSULE.md §1.3 and §1.9 item 7): the capsule's knee, slim ankle and
// wide legs and its knee and midi lengths in Ink / Camel, cut exactly as the Studio's, plus its
// own Camel / Pearl colourways of the wide legs and the midi. A colourway is a new colour, not a
// new garment: the capsule's "12 pieces. 47 garments." never counts it.

export const DESIGNER = {
  id: "kavics",
  name: "SZUGAR × Kavics",
  shortName: "Kavics",
  network: "kavics",
  frontAgent: "kavics_assistant",
  tagline: "Extra legs and skirt lengths for the SZUGAR capsule. Take off a length, zip on a new shape.",
  origin: "Pécs and Bristol",
  meaning: "Kavics (say KAH-vich) is Hungarian for pebble.",
  // The identity band's one picture: this piece's image (designers/sync.mjs).
  heroPiece: "kav-midi-length",
  story: [
    "Picture a designer from Pécs who names her work after the pebble: smooth, plain, made to last. She makes the lower half of the SZUGAR capsule longer.",
    "Every pair of legs zips onto the SZUGAR shorts 6 cm below the crotch, and every skirt length onto the mini 36 cm below the waist, at the Fit Standard's zips. So the same shorts become bermudas, slim trousers or wide-leg trousers, and the same mini a pencil skirt or an A-line midi.",
    "Ink and Camel, as the capsule, in reversible matte wool crepe. The wide legs and the midi also come in Kavics Camel with a Pearl reverse. Small runs; when a band sells out we make it to measure.",
  ],
  orderPrefix: "KAV",
  referencePrefix: "KAVB",
  themePrimary: "#4A4270",
  assistant: {
    heading: "Ask Kavics",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Kavics legs and skirt lengths by length, shape, colour or band, check stock and prices in your band or made to measure, add a piece to your bag and place a demo order for you.",
    greeting: "Hello. I can find Kavics legs and skirt lengths for your band, check stock and prices, explain how they zip onto your SZUGAR shorts or mini, add a piece to your bag and place a demo order. No payment is taken.",
    description: "Find Kavics's reversible legs and skirt lengths for the SZUGAR capsule by length, shape, colour or band, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which trouser legs are in stock in band E, and what shapes are they?",
      "My waist is 92 cm and my hips 118. Which band am I in for the legs?",
      "How much are the wide legs made to measure, and how long do they take?",
      "Is the midi length in stock in band C in Camel, and what does it cost?",
      "Add the Ink slim ankle legs in band B to my bag.",
      "Can you post me fabric swatches first, or make a piece in a colour you don't list?",
    ],
    styleLine: "Trouser legs that zip onto the SZUGAR shorts and skirt lengths that zip onto its mini, reversible matte wool crepe in Ink, Camel or Pearl.",
  },
};

export const SHOP = {
  demoNotice: "Kavics is a fictional designer, and this is a demo shop: no payment is taken and nothing is made or posted.",
  fulfilment: {
    post: { label: "Royal Mail tracked, UK, in a reused box", pricePence: 395, freeOverPence: 15000, note: "£3.95, free on orders of £150 or more." },
    collect: { label: "Collect from the Kavics workroom, Stonebrook", pricePence: 0, note: "Free. Thursdays and Fridays 10:00–16:00." },
  },
  madeToMeasure: "Made to measure costs £40 more than a band piece and takes 2–3 weeks. After ordering you send your bust, waist, hip and height (or your SZUGAR Studio measurements).",
  returns: "Unworn band pieces can be returned within 30 days. Made-to-measure pieces get one free alteration instead.",
  care: "Wash at 30 °C inside out, dry flat and press the creases on a cloth; both faces are finished, so either side can face out.",
  contact: "studio@kavics.example (a demo address)",
};

// Matte wool crepe, as the SZUGAR capsule (BUILD-CAPSULE §1.2): the swatch colours.
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });
const INK = plain("Ink", "#16181C");
const CAMEL = plain("Camel", "#A47B52");
const PEARL = plain("Pearl", "#E6E3DE");

// The cuts, copied exactly from the SZUGAR capsule (BUILD-CAPSULE §1.3; studio/js/capsule.js).
const KNEE_LEGS = { leg: { length: "knee", silhouette: "straight", crease: true } };
const SLIM_LEGS = { leg: { length: "ankle", silhouette: "column", shape: { knee: 0.64, hem: 0.5 }, crease: true } };
const WIDE_LEGS = { leg: { length: "ankle", silhouette: "wide", shape: { knee: 0.9, hem: 0.95 }, crease: true } };
const KNEE_LENGTH = { skirt: { length: "knee", silhouette: "pencil", taper: 0.85 }, slits: [{ at: "cb", heightCm: 15 }] };
const MIDI_LENGTH = { skirt: { length: "midi", silhouette: "a-line" } };

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "kav-slim-legs",
    name: "Ink slim ankle legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "straight" },
    cut: SLIM_LEGS,
    capsule: "n-trouser",
    shapeText: "Ankle length, slim, pressed crease",
    faces: { side1: INK, side2: CAMEL },
    bands: bands(96, [1, 2, 4, 3, 2, 0]),
    madeToMeasure: { priceGBP: 136, weeks: 2 },
    description: "A pair of slim legs to the ankle, narrowing below the knee, with a pressed crease. Zip them onto your shorts for slim trousers.",
    image: "brand/pieces/kav-slim-legs-400.webp",
    imageAlt: "Ink slim ankle legs on the SZUGAR standard figure, zipped onto Camel shorts, with a Pearl crew top.",
  },
  {
    id: "kav-midi-length",
    name: "Ink midi length",
    kind: "skirt-length",
    options: { length: "midi", shape: "a-line" },
    cut: MIDI_LENGTH,
    capsule: "n-midi",
    shapeText: "Midi length, A-line",
    faces: { side1: INK, side2: CAMEL },
    bands: bands(98, [1, 3, 2, 3, 2, 1]),
    madeToMeasure: { priceGBP: 138, weeks: 3 },
    description: "Zips onto the hem of your mini to make an A-line midi that swings as you walk. No slit needed.",
    image: "brand/pieces/kav-midi-length-400.webp",
    imageAlt: "Ink midi length on the SZUGAR standard figure, zipped onto a Camel mini, with a Pearl crew top.",
  },
  {
    id: "kav-wide-legs",
    name: "Ink wide legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "wide" },
    cut: WIDE_LEGS,
    capsule: "n-wide",
    shapeText: "Ankle length, wide, falling straight from the hip",
    faces: { side1: INK, side2: CAMEL },
    bands: bands(104, [1, 3, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 144, weeks: 3 },
    description: "A pair of wide legs to the ankle that fall almost straight from the hip, with a pressed crease: wide, never a palazzo. Zip off the slim legs, zip these on.",
    image: "brand/pieces/kav-wide-legs-400.webp",
    imageAlt: "Ink wide legs on the SZUGAR standard figure, zipped onto Camel shorts, with a Pearl crew top.",
  },
  {
    id: "kav-knee-length",
    name: "Ink knee length",
    kind: "skirt-length",
    options: { length: "knee", shape: "straight" },
    cut: KNEE_LENGTH,
    capsule: "n-knee",
    shapeText: "Knee length, pencil, back slit",
    faces: { side1: INK, side2: CAMEL },
    bands: bands(84, [2, 2, 3, 1, 1, 0]),
    madeToMeasure: { priceGBP: 124, weeks: 2 },
    description: "Zips onto the hem of your mini to make a pencil skirt to the knee, with a 15 cm back slit for walking.",
    image: "brand/pieces/kav-knee-length-400.webp",
    imageAlt: "Ink knee length on the SZUGAR standard figure, zipped onto a Camel mini, with a Pearl crew top.",
  },
  {
    id: "kav-knee-legs",
    name: "Ink knee legs",
    kind: "trouser-leg",
    // the Standard's options for the cut, as the Studio derives them (design-spec.js deriveOptions)
    options: { length: "knee", shape: "straight" },
    cut: KNEE_LEGS,
    capsule: "n-bermuda",
    shapeText: "Knee length, straight, pressed crease",
    faces: { side1: INK, side2: CAMEL },
    bands: bands(72, [2, 3, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 112, weeks: 2 },
    description: "A pair of straight legs to the knee with a pressed crease. Zip them onto your shorts for bermudas; turn them inside out for Camel.",
    image: "brand/pieces/kav-knee-legs-400.webp",
    imageAlt: "Ink knee legs on the SZUGAR standard figure, zipped onto Camel shorts, with a Pearl crew top.",
  },
  {
    id: "kav-midi-length-camel",
    name: "Camel midi length",
    kind: "skirt-length",
    options: { length: "midi", shape: "a-line" },
    cut: MIDI_LENGTH,
    capsule: "n-midi",
    colourway: true,
    shapeText: "Midi length, A-line",
    faces: { side1: CAMEL, side2: PEARL },
    bands: bands(102, [1, 1, 3, 2, 0, 1]),
    madeToMeasure: { priceGBP: 142, weeks: 3 },
    description: "The A-line midi in Kavics Camel, reversing to Pearl. On the Camel side of your mini it reads as one skirt.",
    image: "brand/pieces/kav-midi-length-camel-400.webp",
    imageAlt: "Camel midi length on the SZUGAR standard figure, zipped onto an Ink mini, with a Pearl crew top.",
  },
  {
    id: "kav-wide-legs-camel",
    name: "Camel wide legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "wide" },
    cut: WIDE_LEGS,
    capsule: "n-wide",
    colourway: true,
    shapeText: "Ankle length, wide, falling straight from the hip",
    faces: { side1: CAMEL, side2: PEARL },
    bands: bands(108, [0, 2, 2, 3, 1, 1]),
    madeToMeasure: { priceGBP: 148, weeks: 3 },
    description: "The wide legs in Kavics Camel, reversing to Pearl. Camel out on Camel shorts for one long line, or Pearl for summer.",
    image: "brand/pieces/kav-wide-legs-camel-400.webp",
    imageAlt: "Camel wide legs on the SZUGAR standard figure, zipped onto Ink shorts, with a Pearl crew top.",
  },
];
