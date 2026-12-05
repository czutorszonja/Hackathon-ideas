// SZUGAR × Pipacs — the designer, the shop's rules and the catalogue. A FICTIONAL
// designer, made up for this demo of the SZUGAR collective. Every page, the actions,
// the bridge and catalogue.json read this one file (designers/sync.mjs writes
// catalogue.json from it). Prices in whole pounds; stock per fit band A–F.
//
// Pipacs makes the extra sleeves for the SZUGAR capsule (scratch/hero/capsule/BUILD-CAPSULE.md
// §1.3 and §1.9 item 7): the capsule's long, elbow and bell sleeves in Pearl / Ink, cut exactly as
// the Studio's, plus its own Camel / Ink colourways of the elbow and bell sleeves. A colourway is
// a new colour, not a new garment: the capsule's "12 pieces. 47 garments." never counts it.

export const DESIGNER = {
  id: "pipacs",
  name: "SZUGAR × Pipacs",
  shortName: "Pipacs",
  network: "pipacs",
  frontAgent: "pipacs_assistant",
  tagline: "Extra sleeves for the SZUGAR capsule. Zip them onto your crew top.",
  origin: "Budapest and London",
  meaning: "Pipacs (say PEE-pach) is Hungarian for poppy.",
  // The identity band's one picture: this piece's image (designers/sync.mjs).
  heroPiece: "pip-bell-sleeves",
  story: [
    "Imagine a Budapest-born designer who only makes sleeves. Each pair zips onto the cap of the SZUGAR crew top, so one top becomes a tee, a long-sleeve top, an elbow-sleeve top or a bell-sleeve top.",
    "Every pair follows the SZUGAR Fit Standard: the sleeve zip sits 10 cm below the shoulder point, the same in every band, so a Pipacs pair fits any crew top of that band. Each one is reversible, matte wool crepe on both faces.",
    "The long, elbow and bell sleeves come in the capsule's Pearl and Ink. The elbow and bell pairs also come in Pipacs Camel, a warm brown that reverses to Ink. Small runs; when a band sells out we make it to measure.",
  ],
  orderPrefix: "PIP",
  referencePrefix: "PIPB",
  themePrimary: "#B3122B",
  assistant: {
    heading: "Ask Pipacs",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Pipacs sleeves by length, shape, colour or band, check stock and prices in your band or made to measure, add a pair to your bag and place a demo order for you.",
    greeting: "Hello. I can find Pipacs sleeves for your band, check stock and prices, tell you how they zip onto your SZUGAR crew top, add a pair to your bag and place a demo order. No payment is taken.",
    description: "Find Pipacs's reversible sleeves for the SZUGAR capsule by length, shape, colour or band, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which sleeves do you have in stock in band C, and how much are they?",
      "My bust is 98 cm, waist 80 and hip 106. Which band am I, and which sleeves fit?",
      "Are the bell sleeves in stock in band D, and will they zip onto my SZUGAR crew top?",
      "Add the Camel elbow sleeves in band B to my bag.",
      "Order the Pearl long sleeves in band C as a demo, for collection. I'm Ana Kis, ana@example.com.",
      "Can you shorten a dress I bought elsewhere, or give me a discount code?",
    ],
    styleLine: "Long, elbow and bell sleeves that zip onto the SZUGAR crew top's cap, reversible matte wool crepe in Pearl, Ink or Camel.",
  },
};

export const SHOP = {
  demoNotice: "Pipacs is a fictional designer, and this is a demo shop: no payment is taken and nothing is made or posted.",
  fulfilment: {
    post: { label: "Royal Mail tracked, UK", pricePence: 495, freeOverPence: 20000, note: "£4.95, free on orders of £200 or more." },
    collect: { label: "Collect from the Pipacs studio, Poppy Yard, Hollowmere", pricePence: 0, note: "Free. Saturdays 11:00–17:00." },
  },
  madeToMeasure: "Made to measure costs £40 more than a band piece and takes 2–3 weeks. After ordering you send your bust, waist, hip and height (or your SZUGAR Studio measurements).",
  returns: "Unworn band pieces can be returned within 30 days. Made-to-measure pieces get one free alteration instead.",
  care: "Wash at 30 °C inside out, dry flat and press on a cloth; both faces are finished, so either side can face out.",
  contact: "hello@pipacs.example (a demo address)",
};

// Matte wool crepe, as the SZUGAR capsule (BUILD-CAPSULE §1.2): the swatch colours.
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });
const PEARL = plain("Pearl", "#E6E3DE");
const INK = plain("Ink", "#16181C");
const CAMEL = plain("Camel", "#A47B52");

// The cuts, copied exactly from the SZUGAR capsule (BUILD-CAPSULE §1.3; studio/js/capsule.js).
const LONG = { sleeve: { length: "wrist", profile: "straight", cuff: { type: "none" } } };
const ELBOW = { sleeve: { length: "elbow", profile: "straight", cuff: { type: "none" } } };
const BELL = { sleeve: { length: "three-quarter", profile: "custom", shape: { elbow: 0.8, wrist: 0.95, hem: 1.2 }, folds: "flared", cuff: { type: "none" } } };

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "pip-long-sleeves",
    name: "Pearl long sleeves",
    kind: "sleeve",
    // the Standard's options for the cut, as the Studio derives them (design-spec.js deriveOptions)
    options: { length: "wrist", shape: "straight" },
    cut: LONG,
    capsule: "n-sleeves",
    shapeText: "Wrist length, straight, snap wrist split",
    faces: { side1: PEARL, side2: INK },
    bands: bands(78, [2, 3, 4, 3, 1, 1]),
    madeToMeasure: { priceGBP: 118, weeks: 2 },
    description: "A pair of straight sleeves to the wrist, with a 10 cm snap split at the wrist. Zip them onto your crew top's cap for a long-sleeve top; turn them inside out for Ink.",
    image: "brand/pieces/pip-long-sleeves-400.webp",
    imageAlt: "Pearl long sleeves on the SZUGAR standard figure, zipped onto an Ink crew top, over an Ink mini.",
  },
  {
    id: "pip-elbow-sleeves",
    name: "Pearl elbow sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "straight" },
    cut: ELBOW,
    capsule: "n-elbow",
    shapeText: "Elbow length, straight",
    faces: { side1: PEARL, side2: INK },
    bands: bands(64, [1, 2, 3, 2, 2, 0]),
    madeToMeasure: { priceGBP: 104, weeks: 2 },
    description: "A pair of straight sleeves to the elbow. They zip onto your crew top's cap and off again when it gets warm.",
    image: "brand/pieces/pip-elbow-sleeves-400.webp",
    imageAlt: "Pearl elbow sleeves on the SZUGAR standard figure, zipped onto an Ink crew top, over an Ink mini.",
  },
  {
    id: "pip-bell-sleeves",
    name: "Pearl bell sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "bell" },
    cut: BELL,
    capsule: "n-bell",
    shapeText: "Three-quarter length, soft bell from the elbow",
    faces: { side1: PEARL, side2: INK },
    bands: bands(82, [1, 3, 2, 0, 1, 1]),
    madeToMeasure: { priceGBP: 122, weeks: 3 },
    description: "Close to the elbow, then a soft bell to three-quarter length with a level hem. Zip them onto your crew top's cap for a bell-sleeve top.",
    image: "brand/pieces/pip-bell-sleeves-400.webp",
    imageAlt: "Pearl bell sleeves on the SZUGAR standard figure, zipped onto an Ink crew top, over an Ink mini.",
  },
  {
    id: "pip-elbow-sleeves-camel",
    name: "Camel elbow sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "straight" },
    cut: ELBOW,
    capsule: "n-elbow",
    colourway: true,
    shapeText: "Elbow length, straight",
    faces: { side1: CAMEL, side2: INK },
    bands: bands(68, [0, 2, 2, 3, 1, 1]),
    madeToMeasure: { priceGBP: 108, weeks: 2 },
    description: "The elbow sleeves in Pipacs Camel, a warm brown that reverses to Ink. Camel sleeves on a Pearl or Ink crew top, or Ink out to match it.",
    image: "brand/pieces/pip-elbow-sleeves-camel-400.webp",
    imageAlt: "Camel elbow sleeves on the SZUGAR standard figure, zipped onto an Ink crew top, over an Ink mini.",
  },
  {
    id: "pip-bell-sleeves-camel",
    name: "Camel bell sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "bell" },
    cut: BELL,
    capsule: "n-bell",
    colourway: true,
    shapeText: "Three-quarter length, soft bell from the elbow",
    faces: { side1: CAMEL, side2: INK },
    bands: bands(86, [1, 1, 3, 2, 0, 1]),
    madeToMeasure: { priceGBP: 126, weeks: 3 },
    description: "The bell sleeves in Pipacs Camel, reversing to Ink: close at the elbow, a soft bell below it, never a frill.",
    image: "brand/pieces/pip-bell-sleeves-camel-400.webp",
    imageAlt: "Camel bell sleeves on the SZUGAR standard figure, zipped onto an Ink crew top, over an Ink mini.",
  },
];
