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
  tagline: "Undyed linen, hemp and natural indigo: quiet reversible pieces, made to last and to change with you.",
  origin: "Pécs and Bristol",
  meaning: "Kavics (say KAH-vich) is Hungarian for pebble.",
  story: [
    "Kavics is a made-up designer for this demo of the SZUGAR collective: picture a weaver's daughter from Pécs who now cuts linen in a small Bristol studio and dyes with indigo she grows on an allotment.",
    "The palette is a riverbed: stone, oat, sage and indigo. Every piece is reversible, with a textured face and a plain one, and follows the SZUGAR Fit Standard, so it zips to a Pipacs skirt length or any collective piece in the same band.",
    "Linen and hemp soften with every wash and need little water to grow. Buy one piece, wear both sides, change the length when the season changes. That is the idea.",
  ],
  orderPrefix: "KAV",
  referencePrefix: "KAVB",
  themePrimary: "#2f3d58",
  assistant: {
    heading: "Ask the Kavics assistant",
    sentence: "It can tell you your SZUGAR band from the bust, waist and hip you give it, find Kavics pieces by kind, band, join, shape or fabric, check stock and prices in your band or made to measure, add a piece to your bag and place a demo order for you.",
    greeting: "Hello. I can find Kavics pieces for your band, check stock and prices, explain which SZUGAR pieces they join, add a piece to your bag and place a demo order. No payment is taken.",
    description: "Find Kavics's reversible linen, hemp and indigo pieces by kind, band, join or fabric, check stock and prices in a fit band or made to measure, fill your bag and place a demo order.",
    sampleQueries: [
      "Which Kavics bodices are in stock in band E, and what necklines do they have?",
      "My waist is 92 cm and my hips 118. Which band am I in for shorts?",
      "How much is the wide-leg trouser pair made to measure, and how long does it take?",
      "Add the indigo bell sleeves in band C to my bag.",
      "Order the hemp shorts base in band B as a demo, for collection. I'm Rhian Moss, rhian@example.com.",
      "Can you post me fabric swatches, or dye a piece to a colour I choose?",
    ],
    styleLine: "Undyed linen, sage hemp and natural indigo, each reversible to a plain stone, oat or indigo face.",
  },
};

export const SHOP = {
  demoNotice: "SZUGAR × Kavics is a fictional demo shop: no payment is taken and nothing is made or posted.",
  fulfilment: {
    post: { label: "Royal Mail tracked, UK, in a reused box", pricePence: 395, freeOverPence: 15000, note: "£3.95, free on orders of £150 or more." },
    collect: { label: "Collect from the Kavics workroom, Stonebrook (a made-up place for this demo)", pricePence: 0, note: "Free. Thursdays and Fridays 10:00–16:00." },
  },
  madeToMeasure: "Made to measure costs £40 more than a band piece and takes 2–3 weeks. After ordering you send your bust, waist, hip and height (or your SZUGAR Studio measurements).",
  returns: "Unworn band pieces can be returned within 30 days. Made-to-measure pieces get one free alteration instead.",
  care: "Wash at 30 °C with a mild soap and line dry. Natural indigo fades softly; wash it alone the first time.",
  contact: "studio@kavics.example (a demo address)",
  // The fabric filter on the page, and what search_pieces' print values mean here. The
  // SZUGAR catalogue's print vocabulary has no "hemp": a woven, slubby face is "linen".
  printFilterLabel: "Fabric",
  printLabels: { linen: "Linen-weave texture (undyed linen or sage hemp)", indigo: "Natural indigo" },
  printNote: "Here \"linen\" tags the texture of every slubby woven face, so it covers both the Undyed linen faces and the Sage hemp faces, which are hemp, not linen.",
};

const undyed = "#d8cdb8";
const slub = "#b5a78c";
const hempSage = "#9da38a";
const hempDark = "#7f8770";
const indigo = "#2f3f5e";
const resist = "#e7e1d3";
const indigoMid = "#4a5d80";

const LINEN = { name: "Undyed linen", print: "linen", colors: [undyed, slub] };
const HEMP = { name: "Sage hemp", print: "linen", colors: [hempSage, hempDark] };
const SHIBORI = { name: "Natural indigo", print: "indigo", colors: [indigo, resist, indigoMid] };
const plain = (name, hex) => ({ name, print: "plain", colors: [hex] });

const bands = (priceGBP, stock) => Object.fromEntries(["A", "B", "C", "D", "E", "F"].map((b, i) => [b, { stock: stock[i], priceGBP }]));

export const PIECES = [
  {
    id: "kav-linen-skirt-base",
    name: "Linen mini skirt base",
    kind: "skirt-base",
    options: {},
    faces: { side1: LINEN, side2: plain("Indigo", "#2e3b57") },
    bands: bands(150, [1, 3, 4, 3, 2, 1]),
    madeToMeasure: { priceGBP: 190, weeks: 2 },
    description: "A plain, well-cut linen mini with button tabs at both hips. The hem zip takes any SZUGAR skirt length.",
  },
  {
    id: "kav-linen-knee-length",
    name: "Linen straight knee length",
    kind: "skirt-length",
    options: { length: "knee", shape: "straight" },
    faces: { side1: LINEN, side2: plain("Indigo", "#2e3b57") },
    bands: bands(70, [2, 2, 3, 3, 1, 1]),
    madeToMeasure: { priceGBP: 110, weeks: 2 },
    description: "Zips on to make a straight knee-length skirt with a small back vent. The simplest way to try the system.",
  },
  {
    id: "kav-indigo-maxi-length",
    name: "Indigo A-line maxi length",
    kind: "skirt-length",
    options: { length: "maxi", shape: "a-line" },
    faces: { side1: SHIBORI, side2: plain("Stone", "#b8b0a2") },
    bands: bands(118, [1, 1, 2, 2, 0, 1]),
    madeToMeasure: { priceGBP: 158, weeks: 3 },
    description: "Hand-dyed with natural indigo in a ring resist, cut into a long A-line. Reverse it to plain stone linen.",
  },
  {
    id: "kav-hemp-shorts-base",
    name: "Hemp shorts base",
    kind: "shorts-base",
    options: {},
    faces: { side1: HEMP, side2: plain("Stone", "#b8b0a2") },
    bands: bands(140, [2, 2, 3, 2, 2, 1]),
    madeToMeasure: { priceGBP: 180, weeks: 2 },
    description: "Hard-wearing hemp shorts with waist tabs and deep pockets. Zip on any SZUGAR trouser legs.",
  },
  {
    id: "kav-hemp-wide-leg",
    name: "Hemp wide ankle legs",
    kind: "trouser-leg",
    options: { length: "ankle", shape: "wide" },
    faces: { side1: HEMP, side2: plain("Stone", "#b8b0a2") },
    bands: bands(110, [1, 2, 2, 3, 1, 0]),
    madeToMeasure: { priceGBP: 150, weeks: 3 },
    description: "A pair of wide, straight-falling legs to the ankle. Zip them onto the shorts base for full trousers.",
  },
  {
    id: "kav-indigo-knee-leg",
    name: "Indigo straight knee legs",
    kind: "trouser-leg",
    options: { length: "knee", shape: "straight" },
    faces: { side1: SHIBORI, side2: plain("Sage", "#8f9a82") },
    bands: bands(78, [0, 1, 2, 2, 1, 1]),
    madeToMeasure: { priceGBP: 118, weeks: 2 },
    description: "A pair of straight legs that stop at the knee, for long walking shorts. Indigo one side, sage the other.",
  },
  {
    id: "kav-linen-boat-bodice",
    name: "Linen boat-neck bodice",
    kind: "bodice",
    options: { neckline: "boat" },
    faces: { side1: LINEN, side2: plain("Indigo", "#2e3b57") },
    bands: bands(195, [1, 2, 2, 2, 2, 1]),
    madeToMeasure: { priceGBP: 235, weeks: 3 },
    description: "A wide boat neck and cap sleeves, laced at both sides over an underlay so it closes edge to edge or opens 5 cm a side.",
  },
  {
    id: "kav-indigo-v-bodice",
    name: "Indigo V-neck bodice",
    kind: "bodice",
    options: { neckline: "v" },
    faces: { side1: SHIBORI, side2: plain("Oat", "#dcd3c1") },
    bands: bands(225, [0, 1, 1, 2, 1, 1]),
    madeToMeasure: { priceGBP: 265, weeks: 3 },
    description: "A soft V neck in hand-dyed indigo, reversing to oat. Side lacing makes room as your body changes.",
  },
  {
    id: "kav-indigo-bell-sleeve",
    name: "Indigo bell elbow sleeves",
    kind: "sleeve",
    options: { length: "elbow", shape: "bell" },
    faces: { side1: SHIBORI, side2: plain("Stone", "#b8b0a2") },
    bands: bands(65, [1, 2, 3, 2, 1, 1]),
    madeToMeasure: { priceGBP: 105, weeks: 2 },
    description: "A pair of sleeves that flare gently to a bell just below the elbow. They zip onto any SZUGAR cap sleeve.",
  },
  {
    id: "kav-linen-wrist-sleeve",
    name: "Linen straight wrist sleeves",
    kind: "sleeve",
    options: { length: "wrist", shape: "straight" },
    faces: { side1: LINEN, side2: plain("Indigo", "#2e3b57") },
    bands: bands(68, [2, 2, 2, 1, 1, 0]),
    madeToMeasure: { priceGBP: 108, weeks: 2 },
    description: "A pair of plain long sleeves with a turned-back cuff. Zip them on for cool evenings.",
  },
];
