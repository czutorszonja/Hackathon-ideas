// The copy sweep (BUILD 4B, UX-PLAN §5 F): the words the two sites show after the sweep.
// No line from the copy deck's "Before" column is left in the visible text of a page or in the
// sentences the Studio's scripts put on screen; no bare "More" or "Learn more" link or hint; the
// Ask panel's heading and line, the privacy lines, the pattern line ("Patterns
// ready for 3 of 4 pieces") and the empty states.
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
  "Put in my", "Ask the SZUGAR studio",
  "SZUGAR Studio Assistant", "API key required", "THE COLLECTION", "Six looks in Puzzleware", "See the look",
  "Open in the studio", "Sleeve, shoulder to hand", "the gap is the construction", "From her left side",
  "Puzzleware in four moves", "One outfit, four outfits", "A SZUGAR BRAND EXTENSION", "See the pieces", "Choose band…",
  "DETAILS, FIT AND STOCK", "Not sure? Find your band", "Added from your link", "Review demo order", "No pieces match",
  "DEADSTOCK FABRIC", "Technical deadstock, cut to the length you need", "Deadstock & policies", "Your basket is empty",
  "Postage is worked out at checkout", "Demo — no payment taken", "Thank you — demo order placed", "Showing 25 of",
  "REVERSIBLE PAIR", "make the wrap longer",
];

const STUDIO_SCRIPTS = ["copy", "capsule", "view", "views", "look-card", "history", "chat-tools", "picture-note", "panels", "ask-panel", "options-strip", "lookbook-view", "assembly", "design-notes"]
  .map((f) => `studio/js/${f}.js`).concat(["studio/site.js"]);

async function pages() {
  const collection = (await readdir(path.join(ROOT, "studio/collection"))).filter((f) => f.endsWith(".html")).map((f) => `studio/collection/${f}`);
  return ["studio/index.html", ...collection, "fabric-shop/index.html"];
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

/** The quoted text in a script: the strings and template parts, without comments, patterns and code. */
function quoted(src) {
  const out = [], braces = []; // braces: how deep each open ${ } of a template is
  let i = 0, last = "";
  const template = () => { let t = ""; for (; i < src.length; i++) { if (src[i] === "\\") { t += src[i + 1]; i++; } else if (src[i] === "`") { i++; last = "x"; break; } else if (src.startsWith("${", i)) { i += 2; braces.push(0); last = "("; break; } else t += src[i]; } out.push(t); };
  while (i < src.length) {
    const c = src[i];
    if (src.startsWith("//", i)) i = (src.indexOf("\n", i) + 1 || src.length + 1) - 1;
    else if (src.startsWith("/*", i)) i = src.indexOf("*/", i) + 2;
    else if (c === '"' || c === "'") { let t = ""; for (i++; src[i] !== c; i++) { if (src[i] === "\\") i++; t += src[i]; } i++; out.push(t); last = "x"; }
    else if (c === "`") { i++; template(); }
    else if (c === "/" && (/[(,=:[!&|?{};+\n>]/.test(last) || !last || /\b(?:return|typeof|case)\s*$/.test(src.slice(Math.max(0, i - 8), i)))) { let set = false; for (i++; src[i] !== "/" || set; i++) { if (src[i] === "\\") i++; else if (src[i] === "[") set = true; else if (src[i] === "]") set = false; } i++; last = "x"; }
    else if (c === "{" && braces.length) { braces[braces.length - 1]++; last = c; i++; }
    else if (c === "}" && braces.length && braces[braces.length - 1]-- === 0) { braces.pop(); i++; template(); }
    else { if (!/\s/.test(c)) last = c; i++; }
  }
  return out;
}

test("both sites say fabric, never cloth (the founder, 26 Dec 2026: in British English a cloth wipes up the milk)", async () => {
  const CLOTH = /(?<![\w#.\/-])cloths?(?![\w=\/-])/i;
  for (const rel of await pages()) {
    const html = await read(rel);
    assert.doesNotMatch(visibleText(html), CLOTH, rel);
    for (const [, words] of html.matchAll(/\b(?:aria-label|title|alt|placeholder|content)="([^"]*)"/g)) assert.doesNotMatch(words, CLOTH, rel);
  }
  for (const rel of ["studio/agent-manifest.json", "fabric-shop/agent-manifest.json", "studio/szugar_studio.hocon", "fabric-shop/remnant_room.hocon", "studio/skills/topics.json", "scripts/demo/steps.mjs", "docs/DEVPOST-FORM.md"]) assert.doesNotMatch(await read(rel), CLOTH, rel);
  // the starter kit shows the actions by their own names ("Actions: ... restyle"), so no action is called cloth
  for (const rel of ["studio/szugar_studio.network.json", "fabric-shop/remnant_room.network.json"]) assert.doesNotMatch(await read(rel), /website_\w*cloth/, rel);
  const scripts = async (dir) => (await readdir(path.join(ROOT, dir), { recursive: true })).filter((f) => /\.m?js$/.test(f)).map((f) => `${dir}/${f}`);
  const files = [...await scripts("studio/js"), ...await scripts("studio/fallback"), ...await scripts("fabric-shop/js"), "studio/site.js", "studio/site-actions.js", "studio/bridge/bridge-actions.js", "fabric-shop/site.js", "fabric-shop/site-actions.js"];
  let read1 = 0;
  for (const rel of files) for (const words of quoted(await read(rel))) {
    if (!/\s/.test(words.trim())) continue; // a name in the code
    read1++;
    // kept: the words the chat understands, and the name of the state's field, which tells the agent to say fabric
    if (/^poppy happy|\bknee-length full-length\b/.test(words)) continue;
    assert.doesNotMatch(words.replace(/<svg class="[^"]*/g, "").replace("carries cloth (say fabric to visitors)", ""), CLOTH, rel);
  }
  assert.ok(read1 > 2000, `${read1} sentences read`);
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

test("Ask the studio is one label everywhere: the header's button on every page, the chat's heading and the greeting", async () => {
  const html = await read("studio/index.html");
  assert.match(html, /<h2 id="assistant-heading">Ask the studio<\/h2>/);
  const label = '<span>Ask<span class="ask-more"> the studio</span></span>';
  for (const rel of ["studio/index.html", "studio/ai.html", "scripts/collection-template.html"]) {
    const page = await read(rel);
    assert.equal(page.split(label).length - 1, 1, `${rel}: one Ask button in the header, with the shared label`);
    assert.match(page, /css\/look\.css/, `${rel}: the shared look`);
    for (const name of ["Create", "Marketplace", "Seamstresses", "How it works", "AI setup"]) assert.ok(page.includes(`>${name}</a>`), `${rel}: ${name} in the header`);
  }
  // the long intro paragraph is gone, so the sheet no longer hides the panel's line
  assert.doesNotMatch(await read("studio/css/ask.css"), /:is\(\.panel-head p,/);
  const site = await read("studio/site.js");
  const greeting = /static GREETING = "([^"]*)";/.exec(site)[1];
  assert.match(greeting, /^Hello\. What would you like to wear\?/);
  assert.match(greeting, /what this website is for and how to start/);
  assert.ok(!greeting.includes("make it black"), "the greeting leads with the puzzle, not a recolour (UX item 10)");
  assert.ok(!greeting.includes("Ask for a change to this look"), "the greeting does not repeat the panel's line");
  assert.doesNotMatch(greeting, /SZUGAR × |basket/);
  for (const rel of ["studio/agent-manifest.json", "fabric-shop/agent-manifest.json"]) {
    const brand = JSON.parse(await read(rel)).brand;
    assert.doesNotMatch(brand, /SZUGAR × | Assistant$/, `${rel}: brand "${brand}" in sentence case, without the network's "SZUGAR ×"`);
  }
});

test("privacy sits by the control it is about: History, voice (25 Dec 2026) and the footer note on saved looks", async () => {
  const html = await read("studio/index.html");
  assert.match(html, /<p class="panel-line">Every chat is kept here with the design it made, in this browser only\. Open one to carry on\.<\/p>/, "History says where it is kept");
  assert.match(await read("studio/js/chat-tools.js"), /Your browser turns your voice into words; this site never gets the sound\./, "Speak says where the sound goes");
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

test("empty states say what to do next", async () => {
  assert.match(await read("studio/js/look-card.js"), /Ask for a look in the chat first\./);
  assert.match(await read("studio/js/history.js"), /No chats yet\. Your first one appears here as soon as you ask for something\./);
  const { STATUS } = await import("../js/copy.js");
  assert.equal(STATUS.readyMade, "Ready-made look");
});
