// The copy sweep (BUILD 4B, UX-PLAN §5 F): the words the four sites show after the sweep.
// No line from the copy deck's "Before" column is left in the visible text of a page or in the
// sentences the Studio's scripts put on screen; no bare "More" or "Learn more" link or hint; the
// Ask panel's heading and line, the photo privacy line (BUILD §1 #25), the pattern line ("Patterns
// ready for 3 of 4 pieces"), the empty states and the designer card's compatibility line.
// The browser inventory of every screen at 390 and 1440 is an evidence script (6A); this file
// guards the sources it read.
// Run from the repository root: node --test studio/tests/copy-sweep.test.mjs
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const read = (rel) => readFile(path.join(ROOT, rel), "utf8");

/** The text a reader sees in an HTML page: no comments, scripts, styles, tags or attributes. */
function visibleText(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|template|noscript)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’")
    .replace(/\s+/g, " ");
}

// The deck's "Before" lines (UX-PLAN §5 F), as phrases that cannot be part of a kept sentence.
const BEFORE = [
  "Skip to the studio", "Clothes that grow with you", "Bases fit your body", "Design a garment", "See the collection",
  "Design and see it on you", "YOUR REFERENCES", "Design from my photos", "Add up to 3 photos of garments you like",
  "ON THE FIGURE", "READY-MADE", "Choose a piece to edit", "Make the lookbook", "drafted by the pattern engine once you enter",
  "Nothing on the figure", "Ask the assistant to design a garment", "Your outfit is empty", "More views and movement",
  "Your body changes", "back to today", "Showing a mannequin built from your measurements", "Find my fit", "Download SVG",
  "From the collective", "Pieces by designers who build on the SZUGAR standard", "Put in my", "Ask the SZUGAR studio",
  "SZUGAR Studio Assistant", "API key required", "THE COLLECTION", "Six looks in Puzzleware", "See the look",
  "Open in the studio", "Sleeve, shoulder to hand", "the gap is the construction", "From her left side",
  "Puzzleware in four moves", "One outfit, four outfits", "A SZUGAR BRAND EXTENSION", "See the pieces", "Choose band…",
  "DETAILS, FIT AND STOCK", "Not sure? Find your band", "Added from your link", "Review demo order", "No pieces match",
  "DEADSTOCK FABRIC", "Technical deadstock, cut to the length you need", "Deadstock & policies", "Your basket is empty",
  "Postage is worked out at checkout", "Demo — no payment taken", "Thank you — demo order placed", "Showing 25 of",
  "REVERSIBLE PAIR", "make the wrap longer",
];

const STUDIO_SCRIPTS = ["copy", "capsule", "view", "views", "design-dock", "look-card", "pieces-panel", "panels", "ask-panel", "options-strip", "lookbook-view", "assembly", "design-notes"]
  .map((f) => `studio/js/${f}.js`).concat(["studio/site.js"]);

async function pages() {
  const collection = (await readdir(path.join(ROOT, "studio/collection"))).filter((f) => f.endsWith(".html")).map((f) => `studio/collection/${f}`);
  return ["studio/index.html", ...collection, "designers/pipacs/index.html", "designers/kavics/index.html", "fabric-shop/index.html"];
}

test("no line of the copy deck's Before column is left on a page or in the Studio's on-screen sentences", async () => {
  for (const rel of await pages()) {
    const text = visibleText(await read(rel));
    for (const b of BEFORE) assert.ok(!text.includes(b), `${rel} still shows "${b}"`);
  }
  for (const rel of STUDIO_SCRIPTS) {
    // the code without its comments, which may quote the old words to explain a change
    const src = (await read(rel)).replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
    // copy.js reads the pattern summary's own words to rewrite them, so that phrase is allowed there
    for (const b of BEFORE.filter((x) => !(rel.endsWith("copy.js") && x.startsWith("drafted by")))) assert.ok(!src.includes(b), `${rel} still writes "${b}"`);
  }
});

test("no bare More, Less or Learn more link or hint: links and disclosures are named by what they open", async () => {
  for (const rel of await pages()) {
    const html = await read(rel);
    assert.doesNotMatch(html, />\s*(More|Less|Learn more|Read more)\s*</, `${rel}: a bare More/Learn more`);
  }
  for (const rel of ["studio/js/view.js", "studio/js/look-card.js"]) {
    assert.doesNotMatch(await read(rel), /class: "more__hint"[^)]*text:/, `${rel}: a disclosure hint with words`);
  }
});

test("Ask is one word everywhere: the Studio's panel heading, its one line and the greeting", async () => {
  const html = await read("studio/index.html");
  assert.match(html, /<h2 id="assistant-heading">Ask<\/h2>\s*<p>Ask for a change to this look, or about fit and fabric\.<\/p>/);
  assert.match(html, /<button type="button" class="btn ghost small ask-btn" id="ask-open"[^>]*>Ask<\/button>/);
  // the long intro paragraph is gone, so the sheet no longer hides the panel's line
  assert.doesNotMatch(await read("studio/css/ask.css"), /:is\(\.panel-head p,/);
  const site = await read("studio/site.js");
  const greeting = /static GREETING = "([^"]*)";/.exec(site)[1];
  assert.match(greeting, /^Hello\. I can zip pieces on and off this look, change a length or the legs, or turn a piece inside out to its second colour/);
  assert.ok(!greeting.includes("make it black"), "the greeting leads with the puzzle, not a recolour (UX item 10)");
  assert.ok(!greeting.includes("Ask for a change to this look"), "the greeting does not repeat the panel's line");
  assert.doesNotMatch(greeting, /SZUGAR × |basket/);
  for (const rel of ["studio/agent-manifest.json", "fabric-shop/agent-manifest.json", "designers/pipacs/agent-manifest.json", "designers/kavics/agent-manifest.json"]) {
    const brand = JSON.parse(await read(rel)).brand;
    assert.doesNotMatch(brand, /SZUGAR × | Assistant$/, `${rel}: brand "${brand}" in sentence case, without the network's "SZUGAR ×"`);
  }
});

test("privacy sits by the control it is about: the photo line (BUILD §1 #25) and the footer note on saved looks", async () => {
  const html = await read("studio/index.html");
  assert.match(html, /<details class="refs-where">\s*<summary>Photos stay in this tab\. Saved looks stay in this browser\.<\/summary>/);
  const note = /<p class="privacy-note" id="privacy-note">([^<]*)<\/p>/.exec(html)[1];
  assert.match(note, /Looks you save stay in this browser and never hold photos\.$/);
  assert.match(html, /<p class="hint" id="fit-band-why">Fit bands let a piece follow you as your size changes\.<\/p>/, "the benefit line sits on the band control");
  assert.equal((visibleText(html).match(/Fit bands let a piece follow you as your size changes\./g) || []).length, 1);
});

test("the pattern line reads as what is ready (copy.js patternLine), in the Studio and on the look pages", async () => {
  const { patternLine } = await import("../js/copy.js");
  assert.equal(patternLine("Pattern: 3 of 4 pieces drafted; drafted by the pattern engine once you enter your measurements: the princess seams."),
    "Patterns ready for 3 of 4 pieces. The princess seams need your measurements.");
  assert.equal(patternLine("Pattern: 1 of 1 piece drafted."), "Pattern ready.");
  assert.equal(patternLine("Pattern: 3 of 3 pieces drafted."), "Patterns ready for all 3 pieces.");
  assert.equal(patternLine("Pattern: 2 of 3 pieces drafted; 3D concept for now, with the nearest base pattern drafted: the mini length."),
    "Patterns ready for 2 of 3 pieces. The mini length is a 3D concept for now; the nearest base pattern is ready.");
  assert.equal(patternLine("Pattern: 2 of 2 pieces drafted."), "Patterns ready for both pieces.");
  assert.equal(patternLine("Something else."), "Something else.");
  // the look pages carry the same line: the capsule's Tee + mini is two drafted pieces
  const teeMini = await read("studio/collection/tee-mini.html");
  assert.match(teeMini, /<p>Patterns ready for both pieces\.<\/p>/);
});

test("empty states and the sample's edit placeholder say what to do next", async () => {
  const dock = await read("studio/js/design-dock.js");
  assert.match(dock, /placeholderEdit: "For example: zip on the long sleeves"/, "an edit the sample look can make with no AI key");
  assert.match(dock, /labelEdit: "Describe a change"/);
  const pieces = await read("studio/js/pieces-panel.js");
  assert.match(pieces, /empty: "No pieces yet\. Describe a look or try a sample brief\."/);
  const { shelfText } = await import("../js/pieces-panel.js");
  assert.equal(shelfText({ name: "Wide legs" }), "Wide legs", "the heading Can attach says where it is");
  const { STATUS } = await import("../js/copy.js");
  assert.equal(STATUS.readyMade, "Ready-made look");
});

test("a designer card's compatibility line names the join, not the brand again", async () => {
  const { fitsLine } = await import("../../designers/pipacs/js/shop.js");
  assert.equal(fitsLine("skirt-base"), "Joins any skirt length");
  assert.equal(fitsLine("skirt-length", "C"), "Zips onto any band C skirt base");
});
