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
  tagline: "70s folk prints, poppies and market stripes: reversible pieces that grow with you.",
  origin: "Budapest and London",
  meaning: "Pipacs (say PEE-pach) is Hungarian for poppy.",
  story: [
    "Pipacs is a made-up designer for this demo of the SZUGAR collective: imagine a Budapest-born print designer who grew up with her grandmother's embroidered poppies and her mum's 1970s market-stall stripes.",
    "Every Pipacs piece follows the SZUGAR Fit Standard, so it zips to a Kavics sleeve, a SZUGAR studio skirt length or any other collective piece in the same band. Each one is reversible: a loud print on one side, a calm plain on the other, seams enclosed.",
    "Small runs, cut from deadstock where we can find it. When a band sells out we make it to measure instead of making more just in case. Enough is a good word.",
  ],
  orderPrefix: "PIP",
  referencePrefix: "PIPB",
  themePrimary: "#7d1424",
  assistant: {
    heading: "Ask the Pipacs assistant",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Pipacs pieces by kind, band, join, shape or print, check stock and prices in your band or made to measure, add a piece to your bag and place a demo order for you.",
    greeting: "Hello! I can find Pipacs pieces for your band, check stock and prices, tell you which SZUGAR pieces they join, add a piece to your bag and place a demo order. No payment is taken.",
    description: "Find Pipacs's reversible 70s folk pieces by kind, band, join or print, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which skirt lengths do you have in stock in band C, and how much are they?",
      "My bust is 98 cm, waist 80 and hip 106. Which band am I, and which bodices fit?",
      "Is the bishop sleeve in stock in band D, and will it zip onto a band-D bodice from another SZUGAR designer?",
      "Add the gingham shorts base in band B to my bag.",
      "Order the poppy mini skirt base in band C as a demo, for collection. I'm Ana Kis, ana@example.com.",
      "Can you shorten a dress I bought elsewhere, or give me a discount code?",
    ],
    styleLine: "70s folk prints: poppies, market stripes and picnic gingham, each reversible to a plain colour.",
  },
};

export const SHOP = {
  demoNotice: "SZUGAR × Pipacs is a fictional demo shop: no payment is taken and nothing is made or posted.",
  fulfilment: {
    post: { label: "Royal Mail tracked, UK", pricePence: 495, freeOverPence: 20000, note: "£4.95, free on orders of £200 or more." },
    collect: { label: "Collect from the Pipacs stall, Poppy Row market, Hollowmere (a made-up place for this demo)", pricePence: 0, note: "Free. Saturdays 11:00–17:00." },
  },
  madeToMeasure: "Made to measure costs £40 more than a band piece and takes 2–3 weeks. After ordering you send your bust, waist, hip and height (or your SZUGAR Studio measurements).",
  returns: "Unworn band pieces can be returned within 30 days. Made-to-measure pieces get one free alteration instead.",
  care: "Wash at 30 °C inside out; both faces are finished, so either side can face out.",
  contact: "hello@pipacs.example (a demo address)",
  // The print filter on the page, and what search_pieces' print values mean here.
  printFilterLabel: "Print",
  printLabels: { poppy: "Poppy", stripe: "Market stripe", gingham: "Gingham" },
};

const cream = "#f3e6c8";
const poppyRed = "#c8202f";
const ink = "#2b1b17";
const leaf = "#6f7d4c";
const mustard = "#d9a23a";

const POPPY = { name: "Poppy field", print: "poppy", colors: [cream, poppyRed, ink, leaf] };
const STRIPE = { name: "Market stripe", print: "stripe", colors: [poppyRed, mustard, cream, leaf] };
const GINGHAM = { name: "Picnic gingham", print: "gingham", colors: [poppyRed, cream] };
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "pip-poppy-skirt-base",
    name: "Poppy mini skirt base",
    kind: "skirt-base",
    options: {},
    faces: { side1: POPPY, side2: plain("Mustard", mustard) },
    bands: bands(165, [2, 4, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 205, weeks: 2 },
    description: "A mini that is a whole skirt on its own. Button tabs at both hips take it in by up to 10 cm, and a zip at the hem takes any SZUGAR skirt length.",
  },
  {
    id: "pip-poppy-maxi-length",
    name: "Poppy flared maxi length",
    kind: "skirt-length",
    options: { length: "maxi", shape: "flared" },
    faces: { side1: POPPY, side2: plain("Crimson", "#a3162c") },
    bands: bands(128, [1, 3, 2, 0, 1, 1]),
    madeToMeasure: { priceGBP: 168, weeks: 3 },
    description: "Zips on to make a floor-sweeping 70s maxi. Cut in eight flared panels, each with the grain down its centre so the poppies stand upright, and a deep hem you can let down.",
  },
  {
    id: "pip-stripe-midi-length",
    name: "Market stripe A-line midi length",
    kind: "skirt-length",
    options: { length: "midi", shape: "a-line" },
    faces: { side1: STRIPE, side2: plain("Sage", "#8e9a6c") },
    bands: bands(98, [2, 2, 4, 3, 2, 0]),
    madeToMeasure: { priceGBP: 138, weeks: 2 },
    description: "Mid-calf and gently A-line, with the stripes chevroned at the side seams. Reverse it for a quiet sage skirt.",
  },
  {
    id: "pip-gingham-shorts-base",
    name: "Picnic gingham shorts base",
    kind: "shorts-base",
    options: {},
    faces: { side1: GINGHAM, side2: plain("Cream", "#efe2c4") },
    bands: bands(150, [1, 3, 3, 2, 0, 1]),
    madeToMeasure: { priceGBP: 190, weeks: 2 },
    description: "High-waisted shorts with button tabs at the waist. Zip on any SZUGAR trouser legs at the leg openings.",
  },
  {
    id: "pip-stripe-flared-leg",
    name: "Market stripe flared trouser legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "flared" },
    faces: { side1: STRIPE, side2: plain("Mustard", mustard) },
    bands: bands(125, [0, 2, 3, 2, 2, 1]),
    madeToMeasure: { priceGBP: 165, weeks: 3 },
    description: "A pair of ankle-length legs with a proper 70s flare from the knee. Zip them on for trousers, off for shorts.",
  },
  {
    id: "pip-poppy-balloon-leg",
    name: "Poppy balloon knee legs",
    kind: "trouser-leg",
    options: { length: "knee", shape: "balloon" },
    faces: { side1: POPPY, side2: plain("Sage", "#8e9a6c") },
    bands: bands(95, [2, 2, 1, 1, 1, 0]),
    madeToMeasure: { priceGBP: 135, weeks: 2 },
    description: "A pair of gathered legs that balloon to a cuffed band at the knee, for culottes that travel well.",
  },
  {
    id: "pip-poppy-square-bodice",
    name: "Poppy square-neck bodice",
    kind: "bodice",
    options: { neckline: "square" },
    faces: { side1: POPPY, side2: plain("Cream", "#efe2c4") },
    bands: bands(210, [1, 2, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 250, weeks: 3 },
    description: "A corset-inspired bodice with a square neck and cap sleeves. Side lacing over an underlay closes edge to edge or opens 5 cm a side.",
  },
  {
    id: "pip-poppy-bishop-sleeve",
    name: "Poppy bishop sleeves",
    kind: "sleeve",
    options: { length: "wrist", shape: "bishop" },
    faces: { side1: POPPY, side2: plain("Cream", "#efe2c4") },
    bands: bands(85, [2, 3, 2, 2, 1, 1]),
    madeToMeasure: { priceGBP: 125, weeks: 2 },
    description: "A pair of full sleeves gathered into a narrow wrist band, folk-blouse style. They zip onto any SZUGAR cap sleeve.",
  },
  {
    id: "pip-gingham-puff-sleeve",
    name: "Gingham puff elbow sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "puff" },
    faces: { side1: GINGHAM, side2: plain("Crimson", "#a3162c") },
    bands: bands(72, [1, 2, 2, 1, 0, 1]),
    madeToMeasure: { priceGBP: 112, weeks: 2 },
    description: "A pair of puffed sleeves gathered into a narrow band at the elbow. Add them for a picnic, zip them off when it gets hot.",
  },
];
