// SZUGAR × Kavics — the designer, the shop's rules and the catalogue. A FICTIONAL
// designer, made up for this demo of the SZUGAR collective. Every page, the actions,
// the bridge and catalogue.json read this one file (designers/sync.mjs writes
// catalogue.json from it). Prices in whole pounds; stock per fit band A–F.

export const DESIGNER = {
  id: "kavics",
  name: "SZUGAR × Kavics",
  shortName: "Kavics",
  network: "kavics",
  frontAgent: "kavics_assistant",
  tagline: "Mercury satin and pearl holo, reversible to soft plains.",
  origin: "Pécs and Bristol",
  meaning: "Kavics (say KAH-vich) is Hungarian for pebble.",
  // The identity band's one picture: this piece's image (designers/sync.mjs).
  heroPiece: "kav-holo-maxi-length",
  story: [
    "Picture a designer from Pécs who names her work after the pebble: a stone the river has polished until it holds the light.",
    "Every piece follows the SZUGAR Fit Standard, so it zips to a Pipacs skirt length or any collective piece in the same band.",
    "Small runs, cut from deadstock satins and films. The shapes stay simple and rounded, so a piece works with whatever it zips onto. Buy one piece, wear both sides, change the length when the season changes.",
  ],
  orderPrefix: "KAV",
  referencePrefix: "KAVB",
  themePrimary: "#4A4270",
  assistant: {
    heading: "Ask the Kavics assistant",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Kavics pieces by kind, band, join, shape or finish, check stock and prices in your band or made to measure, add a piece to your bag and place a demo order for you.",
    greeting: "Hello. I can find Kavics pieces for your band, check stock and prices, explain which SZUGAR pieces they join, add a piece to your bag and place a demo order. No payment is taken.",
    description: "Find Kavics's reversible mercury and pearl-holo pieces by kind, band, join or finish, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which Kavics bodices are in stock in band E, and what necklines do they have?",
      "My waist is 92 cm and my hips 118. Which band am I in for shorts?",
      "How much is the wide-leg trouser pair made to measure, and how long does it take?",
      "Are the pearl holo bell sleeves in stock in band C, and what do they cost?",
      "Add the pearl holo shorts base in band B to my bag.",
      "Can you post me fabric swatches first, or make a piece in a colour you don't list?",
    ],
    styleLine: "Mercury satin and pearl holo, each reversible to a matte pearl, lilac, ice or graphite plain.",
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
  care: "Wash at 30 °C inside out and never iron the film side; both faces are finished, so either side can face out.",
  contact: "studio@kavics.example (a demo address)",
  // The finish filter on the page, and what search_pieces' print values mean here.
  printFilterLabel: "Finish",
  printLabels: { flow: "Mercury satin", holo: "Pearl holo" },
};

// Colours in the SZUGAR order: [ground, line or highlight, accent, dark, light].
const FLOW = { name: "Mercury satin", print: "flow", colors: ["#C9CED6", "#EEF1F4", "#4A4270", "#5A616B", "#FFFFFF"] };
const HOLO = { name: "Pearl holo", print: "holo", colors: ["#E6E3DE", "#CDBFEA", "#BFD8F2", "#B5E3DF", "#F1CBD3"] };
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });
const PEARL = plain("Pearl", "#E6E3DE");
const LILAC = plain("Lilac", "#C7C0D8");
const ICE = plain("Ice", "#BFD6DF");
const GRAPHITE = plain("Graphite", "#2E333B");

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "kav-flow-skirt-base",
    name: "Mercury mini skirt base",
    kind: "skirt-base",
    options: {},
    faces: { side1: FLOW, side2: LILAC },
    bands: bands(150, [1, 3, 4, 3, 2, 1]),
    madeToMeasure: { priceGBP: 190, weeks: 2 },
    description: "A plain, well-cut mini in mercury satin with button tabs at both hips. The hem zip takes any SZUGAR skirt length.",
    image: "brand/pieces/kav-flow-skirt-base-400.webp",
    imageAlt: "Mercury mini skirt base on the SZUGAR standard figure, front view, in mercury satin.",
  },
  {
    id: "kav-flow-knee-length",
    name: "Mercury straight knee length",
    kind: "skirt-length",
    options: { length: "knee", shape: "straight" },
    faces: { side1: FLOW, side2: PEARL },
    bands: bands(70, [2, 2, 3, 3, 1, 1]),
    madeToMeasure: { priceGBP: 110, weeks: 2 },
    description: "Zips on to make a straight knee-length skirt with a small back vent. The simplest way to try the system.",
    image: "brand/pieces/kav-flow-knee-length-400.webp",
    imageAlt: "Mercury straight knee length on the SZUGAR standard figure, front view, in mercury satin, zipped onto a plain graphite skirt base.",
  },
  {
    id: "kav-holo-maxi-length",
    name: "Pearl holo column maxi length",
    kind: "skirt-length",
    options: { length: "maxi", shape: "straight" },
    faces: { side1: HOLO, side2: ICE },
    bands: bands(118, [1, 1, 2, 2, 0, 1]),
    madeToMeasure: { priceGBP: 158, weeks: 3 },
    description: "A pearl film that turns lilac, ice and rose as you move, cut into a long straight column. Reverse it to a matte ice plain.",
    image: "brand/pieces/kav-holo-maxi-length-400.webp",
    imageAlt: "Pearl holo column maxi length on the SZUGAR standard figure, front view, zipped onto a plain graphite skirt base.",
  },
  {
    id: "kav-holo-shorts-base",
    name: "Pearl holo shorts base",
    kind: "shorts-base",
    options: {},
    faces: { side1: HOLO, side2: GRAPHITE },
    bands: bands(140, [2, 2, 3, 2, 2, 1]),
    madeToMeasure: { priceGBP: 180, weeks: 2 },
    description: "Pearl holo shorts with waist tabs and deep pockets inside. Zip on any SZUGAR trouser legs.",
    image: "brand/pieces/kav-holo-shorts-base-400.webp",
    imageAlt: "Pearl holo shorts base on the SZUGAR standard figure, front view.",
  },
  {
    id: "kav-holo-wide-leg",
    name: "Pearl holo wide legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "wide" },
    faces: { side1: HOLO, side2: LILAC },
    bands: bands(110, [1, 2, 2, 3, 1, 0]),
    madeToMeasure: { priceGBP: 150, weeks: 3 },
    description: "A pair of wide, straight-falling legs to the ankle. Zip them onto the shorts base for full trousers.",
    image: "brand/pieces/kav-holo-wide-leg-400.webp",
    imageAlt: "Pearl holo wide legs on the SZUGAR standard figure, front view, zipped onto a plain graphite shorts base.",
  },
  {
    id: "kav-flow-knee-leg",
    name: "Mercury straight knee legs",
    kind: "trouser-leg",
    options: { length: "knee", shape: "straight" },
    faces: { side1: FLOW, side2: ICE },
    bands: bands(78, [0, 1, 2, 2, 1, 1]),
    madeToMeasure: { priceGBP: 118, weeks: 2 },
    description: "A pair of straight legs that stop at the knee, for long walking shorts. Mercury one side, ice the other.",
    image: "brand/pieces/kav-flow-knee-leg-400.webp",
    imageAlt: "Mercury straight knee legs on the SZUGAR standard figure, front view, in mercury satin, zipped onto a plain graphite shorts base.",
  },
  {
    id: "kav-flow-boat-bodice",
    name: "Mercury boat-neck bodice",
    kind: "bodice",
    options: { neckline: "boat" },
    faces: { side1: FLOW, side2: PEARL },
    bands: bands(195, [1, 2, 2, 2, 2, 1]),
    madeToMeasure: { priceGBP: 235, weeks: 3 },
    description: "A wide boat neck and cap sleeves, laced at both sides over an underlay so it closes edge to edge or opens 5 cm a side.",
    image: "brand/pieces/kav-flow-boat-bodice-400.webp",
    imageAlt: "Mercury boat-neck bodice on the SZUGAR standard figure, front view, in mercury satin.",
  },
  {
    id: "kav-holo-high-bodice",
    name: "Pearl holo high-neck bodice",
    kind: "bodice",
    options: { neckline: "high" },
    faces: { side1: HOLO, side2: LILAC },
    bands: bands(225, [0, 1, 1, 2, 1, 1]),
    madeToMeasure: { priceGBP: 265, weeks: 3 },
    description: "A high round neck in pearl holo, reversing to lilac. Side lacing makes room as your body changes.",
    image: "brand/pieces/kav-holo-high-bodice-400.webp",
    imageAlt: "Pearl holo high-neck bodice on the SZUGAR standard figure, front view.",
  },
  {
    id: "kav-holo-bell-sleeve",
    name: "Pearl holo bell sleeves",
    kind: "sleeve",
    options: { length: "wrist", shape: "bell" },
    faces: { side1: HOLO, side2: ICE },
    bands: bands(65, [1, 2, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 105, weeks: 2 },
    description: "A pair of sleeves that flare gently to a bell at the wrist. They zip onto any SZUGAR cap sleeve.",
    image: "brand/pieces/kav-holo-bell-sleeve-400.webp",
    imageAlt: "Pearl holo bell sleeves on the SZUGAR standard figure, front view, zipped onto a plain graphite bodice.",
  },
  {
    id: "kav-flow-wrist-sleeve",
    name: "Mercury gauntlet sleeves",
    kind: "sleeve",
    options: { length: "wrist", shape: "straight" },
    faces: { side1: FLOW, side2: GRAPHITE },
    bands: bands(68, [2, 2, 2, 1, 1, 0]),
    madeToMeasure: { priceGBP: 108, weeks: 2 },
    description: "A pair of close, straight sleeves to the wrist with a turned-back cuff. Zip them on for cool evenings.",
    image: "brand/pieces/kav-flow-wrist-sleeve-400.webp",
    imageAlt: "Mercury gauntlet sleeves on the SZUGAR standard figure, front view, in mercury satin, zipped onto a plain graphite bodice.",
  },
];
