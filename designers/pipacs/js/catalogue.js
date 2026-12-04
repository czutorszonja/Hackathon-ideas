// SZUGAR × Pipacs — the designer, the shop's rules and the catalogue. A FICTIONAL
// designer, made up for this demo of the SZUGAR collective. Every page, the actions,
// the bridge and catalogue.json read this one file (designers/sync.mjs writes
// catalogue.json from it). Prices in whole pounds; stock per fit band A–F.

export const DESIGNER = {
  id: "pipacs",
  name: "SZUGAR × Pipacs",
  shortName: "Pipacs",
  network: "pipacs",
  frontAgent: "pipacs_assistant",
  tagline: "Liquid chrome pieces that reverse to signal red.",
  origin: "Budapest and London",
  meaning: "Pipacs (say PEE-pach) is Hungarian for poppy.",
  // The identity band's one picture: this piece's image (designers/sync.mjs).
  heroPiece: "pip-chrome-midi-length",
  story: [
    "Imagine a Budapest-born designer who keeps one thing from the poppy her label is named after: a single flash of red. The rest is liquid chrome, cut sharp.",
    "Every Pipacs piece follows the SZUGAR Fit Standard, so it zips to a Kavics sleeve, a SZUGAR studio skirt length or any other collective piece in the same band. Each one is reversible: a chrome face on one side, a matte plain on the other.",
    "Small runs, cut from deadstock foils and lamé where we can find them. When a band sells out we make it to measure instead of making more just in case.",
  ],
  orderPrefix: "PIP",
  referencePrefix: "PIPB",
  themePrimary: "#B3122B",
  assistant: {
    heading: "Ask the Pipacs assistant",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Pipacs pieces by kind, band, join, shape or finish, check stock and prices in your band or made to measure, add a piece to your bag and place a demo order for you.",
    greeting: "Hello. I can find Pipacs pieces for your band, check stock and prices, tell you which SZUGAR pieces they join, add a piece to your bag and place a demo order. No payment is taken.",
    description: "Find Pipacs's reversible liquid-chrome pieces by kind, band, join or finish, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which skirt lengths do you have in stock in band C, and how much are they?",
      "My bust is 98 cm, waist 80 and hip 106. Which band am I, and which bodices fit?",
      "Are the thorn gauntlet sleeves in stock in band D, and will they zip onto a band-D bodice from another SZUGAR designer?",
      "Add the liquid chrome shorts base in band B to my bag.",
      "Order the liquid thorn mini skirt base in band C as a demo, for collection. I'm Ana Kis, ana@example.com.",
      "Can you shorten a dress I bought elsewhere, or give me a discount code?",
    ],
    styleLine: "Liquid thorn and liquid chrome, each reversible to a matte signal-red, graphite or black plain.",
  },
};

export const SHOP = {
  demoNotice: "Pipacs is a fictional designer, and this is a demo shop: no payment is taken and nothing is made or posted.",
  fulfilment: {
    post: { label: "Royal Mail tracked, UK", pricePence: 495, freeOverPence: 20000, note: "£4.95, free on orders of £200 or more." },
    collect: { label: "Collect from the Pipacs studio, Signal Yard, Hollowmere", pricePence: 0, note: "Free. Saturdays 11:00–17:00." },
  },
  madeToMeasure: "Made to measure costs £40 more than a band piece and takes 2–3 weeks. After ordering you send your bust, waist, hip and height (or your SZUGAR Studio measurements).",
  returns: "Unworn band pieces can be returned within 30 days. Made-to-measure pieces get one free alteration instead.",
  care: "Wash at 30 °C inside out and iron on the plain side only; both faces are finished, so either side can face out.",
  contact: "hello@pipacs.example (a demo address)",
  // The finish filter on the page, and what search_pieces' print values mean here.
  printFilterLabel: "Finish",
  printLabels: { thorn: "Liquid thorn", chrome: "Liquid chrome" },
};

// Colours in the SZUGAR order: [ground, line or highlight, accent, dark, light].
const signal = "#B3122B";
const graphite = "#2E333B";
const black = "#16181C";

const THORN = { name: "Liquid thorn", print: "thorn", colors: ["#ADB1B6", "#EEF1F4", signal, "#2A2F37", "#FFFFFF"] };
const CHROME = { name: "Liquid chrome", print: "chrome", colors: ["#C9CED6", "#F4F6F8", signal, "#2A2F37", "#FFFFFF"] };
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });
const SIGNAL = plain("Signal red", signal);
const GRAPHITE = plain("Graphite", graphite);
const BLACK = plain("Black", black);

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "pip-thorn-skirt-base",
    name: "Liquid thorn mini skirt base",
    kind: "skirt-base",
    options: {},
    faces: { side1: THORN, side2: SIGNAL },
    bands: bands(165, [2, 4, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 205, weeks: 2 },
    description: "A mini that is a whole skirt on its own. Button tabs at both hips take it in by up to 10 cm, and a zip at the hem takes any SZUGAR skirt length.",
    image: "brand/pieces/pip-thorn-skirt-base-400.webp",
    imageAlt: "Liquid thorn mini skirt base on the SZUGAR standard figure, front view.",
  },
  {
    id: "pip-thorn-maxi-length",
    name: "Liquid thorn column maxi length",
    kind: "skirt-length",
    options: { length: "maxi", shape: "straight" },
    faces: { side1: THORN, side2: GRAPHITE },
    bands: bands(128, [1, 3, 2, 0, 1, 1]),
    madeToMeasure: { priceGBP: 168, weeks: 3 },
    description: "Zips on to make a straight column to the floor, with chrome tendrils running the full length and a deep hem you can let down.",
    image: "brand/pieces/pip-thorn-maxi-length-400.webp",
    imageAlt: "Liquid thorn column maxi length on the SZUGAR standard figure, front view, zipped onto a plain graphite skirt base.",
  },
  {
    id: "pip-chrome-midi-length",
    name: "Liquid chrome straight midi length",
    kind: "skirt-length",
    options: { length: "midi", shape: "straight" },
    faces: { side1: CHROME, side2: BLACK },
    bands: bands(98, [2, 2, 4, 3, 2, 0]),
    madeToMeasure: { priceGBP: 138, weeks: 2 },
    description: "A straight midi in mirror lamé that hangs in soft vertical folds. Reverse it for a matte black skirt.",
    image: "brand/pieces/pip-chrome-midi-length-400.webp",
    imageAlt: "Liquid chrome straight midi length on the SZUGAR standard figure, front view, zipped onto a plain graphite skirt base.",
  },
  {
    id: "pip-chrome-shorts-base",
    name: "Liquid chrome shorts base",
    kind: "shorts-base",
    options: {},
    faces: { side1: CHROME, side2: SIGNAL },
    bands: bands(150, [1, 3, 3, 2, 0, 1]),
    madeToMeasure: { priceGBP: 190, weeks: 2 },
    description: "High-waisted shorts with button tabs at the waist. Zip on any SZUGAR trouser legs at the leg openings.",
    image: "brand/pieces/pip-chrome-shorts-base-400.webp",
    imageAlt: "Liquid chrome shorts base on the SZUGAR standard figure, front view.",
  },
  {
    id: "pip-chrome-balloon-leg",
    name: "Liquid chrome parachute legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "balloon" },
    faces: { side1: CHROME, side2: GRAPHITE },
    bands: bands(125, [0, 2, 3, 2, 2, 1]),
    madeToMeasure: { priceGBP: 165, weeks: 3 },
    description: "A pair of ankle-length legs gathered into a cuff, parachute style. Zip them on for trousers, off for shorts.",
    image: "brand/pieces/pip-chrome-balloon-leg-400.webp",
    imageAlt: "Liquid chrome parachute legs on the SZUGAR standard figure, front view, zipped onto a plain graphite shorts base.",
  },
  {
    id: "pip-thorn-knee-leg",
    name: "Liquid thorn straight knee legs",
    kind: "trouser-leg",
    options: { length: "knee", shape: "straight" },
    faces: { side1: THORN, side2: BLACK },
    bands: bands(95, [2, 2, 1, 1, 1, 0]),
    madeToMeasure: { priceGBP: 135, weeks: 2 },
    description: "A pair of straight legs to the knee. Zip them on for knee-length trousers.",
    image: "brand/pieces/pip-thorn-knee-leg-400.webp",
    imageAlt: "Liquid thorn straight knee legs on the SZUGAR standard figure, front view, zipped onto a plain graphite shorts base.",
  },
  {
    id: "pip-thorn-v-bodice",
    name: "Liquid thorn V-neck bodice",
    kind: "bodice",
    options: { neckline: "v" },
    faces: { side1: THORN, side2: SIGNAL },
    bands: bands(210, [1, 2, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 250, weeks: 3 },
    description: "A V-neck bodice with cap sleeves and a chrome zip at the front. Side lacing over an underlay closes edge to edge or opens 5 cm a side.",
    image: "brand/pieces/pip-thorn-v-bodice-400.webp",
    imageAlt: "Liquid thorn V-neck bodice on the SZUGAR standard figure, front view.",
  },
  {
    id: "pip-thorn-gauntlet-sleeve",
    name: "Liquid thorn gauntlet sleeves",
    kind: "sleeve",
    options: { length: "wrist", shape: "straight" },
    faces: { side1: THORN, side2: GRAPHITE },
    bands: bands(85, [2, 3, 2, 2, 1, 1]),
    madeToMeasure: { priceGBP: 125, weeks: 2 },
    description: "A pair of close-fitting straight sleeves to the wrist, like a gauntlet. They zip onto any SZUGAR cap sleeve.",
    image: "brand/pieces/pip-thorn-gauntlet-sleeve-400.webp",
    imageAlt: "Liquid thorn gauntlet sleeves on the SZUGAR standard figure, front view, zipped onto a plain graphite bodice.",
  },
  {
    id: "pip-chrome-bell-sleeve",
    name: "Liquid chrome bell sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "bell" },
    faces: { side1: CHROME, side2: SIGNAL },
    bands: bands(72, [1, 2, 2, 1, 0, 1]),
    madeToMeasure: { priceGBP: 112, weeks: 2 },
    description: "A pair of elbow sleeves that flare into a mirror bell. Zip them off when it gets hot.",
    image: "brand/pieces/pip-chrome-bell-sleeve-400.webp",
    imageAlt: "Liquid chrome bell sleeves on the SZUGAR standard figure, front view, zipped onto a plain graphite bodice.",
  },
];
