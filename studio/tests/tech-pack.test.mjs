// The tech pack: what is printed must be what was drafted. The PDF is read back the way a reader sees it (its text, page by
// page) and held against the drafted pieces, the fabric layout and the Fit Standard, worked out here a second time.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { StudioPage } from "../js/app.js";
import { tryPiece } from "../js/collective.js";
import { techPack, techPackName, partsList, measuresOf, cutListOf, fabricsOf, fasteningsOf, interfacingOf } from "../js/tech-pack.js";
import { technicalFlats } from "../js/tech-flats.js";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const DATE = new Date(2026, 11, 28);
const TOILE = "This pattern has not been sewn yet.";

const wear = (...ids) => { const p = new StudioPage({ savedStores: [] }); p.startBare(); for (const id of ids) { const r = tryPiece(p, id); assert.ok(r.ok, `${id}: ${r.reason || ""}`); } return p; };
const face = (colour) => ({ side1: { print: "plain", colour }, side2: { colour: "ice" } });
const design = (name, pieces) => {
  const p = new StudioPage({ savedStores: [] });
  const r = p.makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name, brief: { concept: "", silhouette: "" }, note: "A test.", asymmetric: true, pieces }) });
  assert.ok(r.ok, r.reason); return p;
};
const oneSleeve = () => design("Zo\u00eb's \u0141\u00f3d\u017a look", [
  { kind: "bodice", cut: { body: { length: "crop", fit: "fitted" }, asym: { side: "right", strapless: true } }, faces: face("lilac") },
  { kind: "sleeve", cut: { sleeve: { sides: "left", profile: "bell", folds: "flared" } }, faces: face("lilac") },
  { kind: "skirt-base", cut: { pleats: { style: "box", count: 12 } }, faces: face("ice") },
  { kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "tiered" } }, faces: face("ice") },
]);
const wrapSkirt = () => design("Wrap", [{ kind: "skirt-base", faces: face("lilac") }, { kind: "skirt-length", cut: { wrap: { side: "left" } }, faces: face("lilac") }]);

/** The pages of a pack as [{text: [{s, x, y}], words}], read from the file itself; x and y in cm from the top left. */
const CP1252 = new TextDecoder("windows-1252");
function pagesOf(bytes) {
  const raw = Buffer.from(bytes).toString("latin1"), out = [];
  for (const [, body] of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    if (!/ Tj/.test(body)) continue;
    const text = []; for (const [, block] of body.matchAll(/BT([\s\S]*?)ET/g)) { const at = /([\d.-]+) ([\d.-]+) (?:Td|Tm)/.exec(block), s = [...block.matchAll(/<([0-9a-fA-F]*)> Tj/g)].map((m) => CP1252.decode(Buffer.from(m[1], "hex"))).join(""); text.push({ s, x: Number(at[1]), y: Number(at[2]) }); }
    out.push({ text, words: text.map((t) => t.s).join("\n") });
  }
  return { raw, pages: out, words: out.map((p) => p.words).join("\n") };
}
const packOf = (page, options = {}) => pagesOf(techPack(page, { date: DATE, ...options }));
const flat = (s) => s.replace(/\s+/g, " ");

// one edge of a drafted piece, walked along its outline here and not by the module's own helper
const edge = (p, name) => { const o = p.outline, [a, b0] = p.edges[name], b = b0 || o.length; let l = 0; for (let i = a; i < b; i++) l += Math.hypot(o[i % o.length][0] - o[(i + 1) % o.length][0], o[i % o.length][1] - o[(i + 1) % o.length][1]); return l; };
const near = (a, b, what, within = 0.11) => assert.ok(Math.abs(a - b) <= within, `${what}: ${a} printed, ${b} drafted`);
const LOOKS = { start: () => new StudioPage({ savedStores: [] }), opera: () => wear("opera", "axis"), eclipse: () => wear("eclipse", "quill"), halo: () => wear("halo", "vesper"), plinth: () => wear("plinth"), noir: () => wear("noir"), curtain: () => wear("curtain", "vow"), cargo: () => wear("yard", "remnant"), oneSleeve, wrapSkirt };
const drawn = new Map(), shared = (name) => { if (!drawn.has(name)) { const page = LOOKS[name](), before = JSON.stringify(page.modules); drawn.set(name, { page, before, ...packOf(page) }); } return drawn.get(name); };

test("a bare mannequin has no tech pack", () => {
  const p = new StudioPage({ savedStores: [] }); p.startBare();
  assert.equal(techPack(p), null); assert.deepEqual(partsList(p), []); assert.equal(techPack(null), null); assert.equal(techPackName(p), "szugar-tech-pack.pdf");
});

for (const name of Object.keys(LOOKS)) test(`${name}: five parts, numbered pages, nothing missing and nothing off the paper`, () => {
  const { page, before, raw, pages, words } = shared(name);
  assert.equal(JSON.stringify(page.modules), before, "making the pack leaves the outfit alone");
  assert.ok(raw.startsWith("%PDF-") && /%%EOF\s*$/.test(raw));
  const count = Number(/\/Count (\d+)/.exec(raw)[1]); assert.equal(pages.length, count); assert.ok(count >= 5 && count <= 10, `${count} pages`);
  const part = ["Style sheet", "Bill of materials", "Measurements", "Construction", "Pattern pieces and cut list"], at = part.map((t) => pages.findIndex((p) => p.text.some((x) => x.s === t)));
  assert.ok(at.every((n, i) => n >= 0 && (!i || n > at[i - 1])), `the parts in order: ${at}`);
  pages.forEach((p, i) => {
    assert.ok(p.text.some((t) => t.s === `Page ${i + 1} of ${count}`), `page ${i + 1} is numbered`); assert.ok(p.text.some((t) => /^UK \d/.test(t.s) && t.y > 28), `page ${i + 1} names the size at its foot`);
    for (const t of p.text) assert.ok(t.x >= 1.7 && t.x <= 19.3 && t.y >= 1.5 && t.y <= 29, `page ${i + 1}: "${t.s}" at ${t.x}, ${t.y}`);
  });
  assert.equal(flat(words).split(TOILE).length, 2, "the toile sentence stands once"); assert.ok(pages[0].words.includes(TOILE), "and on the first page");
  assert.doesNotMatch(words, /undefined|\bNaN\b|\bnull\b|Infinity|\[object|\ufffd/); assert.doesNotMatch(words, /\bcloth\b|\bmakers?\b|\u2014/i); assert.doesNotMatch(raw.replace(/<[0-9a-f]+>/gi, ""), /NaN|undefined|Infinity/);
});

test("the measurements are the ones of the drafted pieces, and they are printed", () => {
  const { page, words } = shared("opera"), lines = words.split("\n");
  for (const { draft } of partsList(page)) for (const m of measuresOf(draft)) { const i = lines.findIndex((l, k) => l === m.name && lines.slice(k, k + 6).includes(`${m.from ? `${m.from.toFixed(1)} to ` : ""}${m.cm.toFixed(1)}`)); assert.ok(i >= 0, `${m.name} ${m.cm} is printed`); }
  const drafts = page.makeDrafts(), of = (kind) => drafts.find((d) => d.kind === kind), get = (kind, name) => measuresOf(of(kind)).find((m) => m.name === name).cm, pc = (kind, end) => of(kind).pieces.find((p) => p.id.split("/").pop() === end);
  near(get("bodice", "Centre front length"), edge(pc("bodice", "front"), "centre"), "centre front"); near(get("bodice", "Centre back length"), edge(pc("bodice", "back"), "centre"), "centre back"); near(get("bodice", "Laced side"), edge(pc("bodice", "back"), "side"), "side");
  near(get("bodice", "Shoulder seam"), edge(pc("bodice", "front"), "shoulder"), "shoulder"); near(get("bodice", "Neckline"), 2 * (edge(pc("bodice", "front"), "neck") + edge(pc("bodice", "back"), "neck")), "neckline", 0.6);
  // every piece of a skirt is half of its front or back: a pair, or one on the fold
  const round = (kind, name) => 2 * (edge(pc(kind, "front"), name) + edge(pc(kind, "back"), name));
  near(get("skirt-length", "Top edge"), round("skirt-length", "join"), "top edge of the length", 0.3); near(get("skirt-length", "Hem"), round("skirt-length", "hem"), "hem", 0.6); near(get("skirt-length", "Length, centre front"), edge(pc("skirt-length", "front"), "centre"), "length");
  near(get("skirt-base", "Length"), edge(pc("skirt-base", "front"), "centre"), "length of the base"); near(get("skirt-base", "Side vent"), edge(pc("skirt-base", "back"), "vent"), "vent", 0.4);
  assert.equal(get("skirt-base", "Zip line"), get("skirt-length", "Top edge"), "the two halves of the join are the same length");
});

test("an edge that zips keeps the join's own tolerance", () => {
  for (const make of [LOOKS.eclipse, LOOKS.halo]) for (const { draft } of partsList(make())) for (const m of measuresOf(draft)) if (/zip line|top edge|sleeve join/i.test(m.name)) assert.equal(m.tol, 0.5, `${draft.kind} ${m.name}`);
});

test("a crop top is measured at its hem, not at a waist it does not reach", () => {
  const names = measuresOf(partsList(oneSleeve())[0].draft).map((m) => m.name); assert.ok(names.includes("Hem") && !names.includes("Waist"), names.join(", "));
});

for (const name of Object.keys(LOOKS)) test(`${name}: the cut list is the pattern`, () => {
  const { page, words } = shared(name), parts = partsList(page), list = cutListOf(parts), drafts = page.makeDrafts(), pieces = parts.flatMap((p) => p.draft.pieces), lines = words.split("\n");
  assert.deepEqual(new Set(parts.map((p) => p.draft)), new Set(drafts), "every part of the outfit"); assert.equal(list.length, drafts.reduce((t, d) => t + d.pieces.length, 0)); assert.equal(new Set(list.map((c) => c.no)).size, list.length, "each number once");
  list.forEach((c, i) => {
    const p = pieces[i], said = /cut (\d+)/i.exec(p.cut); assert.equal(c.piece.id, p.id); assert.ok(said, `${p.id}: ${p.cut}`);
    assert.equal(c.each, Number(said[1]), `${p.id} is cut as the pattern says: ${p.cut}`); assert.equal(c.total, 2 * c.each, "in both fabrics"); assert.equal(c.fold, /on (the )?fold/i.test(p.cut), `${p.id} on the fold`);
    // it is drawn with its number, and stands in the table with its number, name and total
    assert.ok(lines.filter((l) => l === c.no).length >= 2, `${c.no} is drawn and listed`);
    assert.ok(lines.some((l, k) => l === c.no && flat(lines.slice(k + 1, k + 9).join(" ")).startsWith(flat(c.name).slice(0, 12)) && lines.slice(k + 1, k + 9).includes(String(c.total))), `${c.no} ${c.name}: ${c.total}`);
  });
  const total = list.reduce((t, c) => t + c.total, 0); assert.ok(flat(words).includes(`${list.length} pattern pieces, ${total} pieces of fabric`));
});

test("the bill of materials: the fabrics, metres and widths of the fabric layout", () => {
  const page = wear("opera", "axis"), rows = fabricsOf(page, partsList(page)), faces = page.derived.fabric.faces, sum = (l) => Math.round(l.reduce((t, f) => t + f.metres, 0) * 10) / 10;
  for (const side of ["side1", "side2"]) assert.equal(sum(rows.filter((r) => r.side === (side === "side2" ? 2 : 1))), sum(faces.filter((f) => f.side === side)));
  const { words } = packOf(page), lines = words.split("\n");
  for (const f of faces) assert.ok(lines.includes(f.fabric.fabricName) && lines.includes(f.fabric.colourName) && lines.includes(`${f.widthCm} cm`), f.name);
  for (const side of [1, 2]) assert.deepEqual([...new Set(rows.filter((r) => r.side === side).flatMap((r) => r.codes))].sort(), ["A", "B", "C"], `every part is made in a side ${side} fabric`);
});

test("a shop fabric keeps the shop's own colour name: black silk is Black, the wool crepe is Ink", () => {
  const page = new StudioPage({ savedStores: [] }); page.startBare();
  const r = tryPiece(page, "vow", "silk-crepe-de-chine/black"); assert.ok(r.ok, r.reason);
  const named = fabricsOf(page, partsList(page)).filter((x) => x.shop).map((x) => `${x.colour} ${x.fabric}`);
  assert.ok(named.includes("Black Silk crepe de chine"), named.join(", "));
  assert.ok(!named.includes("Ink Silk crepe de chine"), named.join(", "));
  assert.ok(named.includes("Ink Wool crepe"), named.join(", "));
});

test("the zips: the opening is as long as its edge, and each join has one zip of its own length", () => {
  const page = wear("opera", "axis"), parts = partsList(page), list = fasteningsOf(parts), top = page.makeDrafts().find((d) => d.kind === "bodice"), front = top.pieces.find((p) => p.id === "front"), collar = top.pieces.find((p) => p.id === "collar");
  const open = list.find((f) => /centre front opening/.test(f.where)); near(parseFloat(open.size), edge(front, "centre") + edge(collar, "opening"), "front zip", 0.6);
  const join = list.filter((f) => /skirt join/.test(f.where)); assert.equal(join.length, 1); assert.equal(join[0].size, "104 cm"); assert.equal(join[0].count, "1");
  // a leg each and an arm each take one; a single sleeve takes one
  assert.equal(fasteningsOf(partsList(wear("halo"))).find((f) => /leg join/.test(f.where)).count, "2");
  assert.equal(fasteningsOf(partsList(oneSleeve())).find((f) => /armhole/.test(f.where)).count, "1");
});

test("the eyelets are the ones marked on the pattern, and each laced edge gets its strip", () => {
  for (const make of [LOOKS.start, LOOKS.noir, oneSleeve]) {
    const parts = partsList(make()), pieces = parts.flatMap((p) => p.draft.pieces).filter((p) => !p.carried), marked = pieces.reduce((t, p) => t + (p.marks || []).filter((m) => m.type === "eyelet").length * (p.onFold ? 2 : p.copies || 1), 0);
    const said = fasteningsOf(parts).filter((f) => /^Eyelets/.test(f.item)).reduce((t, f) => t + Number(f.count), 0); assert.equal(said, marked);
    const strips = interfacingOf(parts).filter((f) => /strip/i.test(f.what)); assert.equal(strips.reduce((t, f) => t + f.count, 0), 4); for (const f of strips) assert.ok(parseFloat(/x ([\d.]+)/.exec(f.size)[1]) > 10, f.size);
  }
});

test("a wrap skirt is made as a wrap: no side seams, two snaps and a ring", () => {
  const page = wrapSkirt(), f = fasteningsOf(partsList(page)).filter((x) => /^B/.test(x.where)); assert.deepEqual(f.map((x) => [x.item, x.count]), [["Snaps", "2"], ["Ring", "1"]]);
  const text = flat(packOf(page).words), steps = text.slice(text.lastIndexOf("Skirt length", text.indexOf("The concealed join"))); assert.match(steps, /Wrap: one piece/); assert.doesNotMatch(steps.slice(0, steps.indexOf("The concealed join")), /Sew the side seams/);
});

test("the concealed join is told as the garments are cut: the hem laps the zip by the lip the base was drafted with", () => {
  const page = wear("opera"), lip = page.makeDrafts().find((d) => d.kind === "skirt-base").summary.hemLipCm, text = flat(packOf(page).words); assert.equal(lip, 4);
  assert.ok(text.includes(`The hem of the skirt base runs ${lip} cm on past the zip`) && text.includes(`${lip} cm above the finished hem`));
  assert.doesNotMatch(flat(packOf(wear("noir")).words), /The concealed join/, "a top alone has no hem join");
});

test("letters with accents are printed, in names, places and outfits", () => {
  const page = oneSleeve(), { pages, words } = packOf(page, { seamstress: { name: "Ren\u00e9e \u0141uczak-Gy\u0151ri", town: "S\u00e3o Br\u00e1s" } });
  assert.ok(pages[0].text.some((t) => t.s === "Zo\u00eb's L\u00f3dz look"), pages[0].text.map((t) => t.s).slice(0, 6).join(" | ")); const i = pages[0].text.findIndex((t) => t.s === "Prepared for"); assert.equal(pages[0].text[i + 1].s, "Ren\u00e9e Luczak-Gyori, S\u00e3o Br\u00e1s");
  assert.doesNotMatch(words, /\?/); assert.match(techPackName(page), /^szugar-tech-pack-zoe-s-lodz-look-uk-\d+\.pdf$/);
  assert.ok(!packOf(page).words.includes("Prepared for"), "nobody is named unless someone is given"); assert.ok(packOf(page, { seamstress: { name: "Ann" } }).pages[0].text.some((t) => t.s === "Ann"), "a town is not needed");
});

test("the first page: the date, the size and the designers, only for marketplace pieces", () => {
  const first = packOf(wear("opera", "axis")).pages[0].words; assert.match(first, /28 December 2026/); assert.match(first, /^UK 6/m); assert.match(first, /Designers\n[^\n]*\(Axis high neck\)[^\n]*\(Opera maxi\)/);
  assert.doesNotMatch(packOf(new StudioPage({ savedStores: [] })).pages[0].words, /Designer/);
});

test("embroidery and trims are listed when the design has them", () => {
  const page = oneSleeve(); assert.doesNotMatch(packOf(page).words, /Embroidery and trims/);
  assert.ok(page.decorate(0, { decor: [{ work: "embroidery", motif: "rose", place: "front", size: "medium", colour: "gold" }, { work: "piping", place: "neckline", colour: "silver" }] }).ok);
  const words = packOf(page).words; assert.match(words, /Embroidery and trims/); assert.match(words, /Gold embroidery, roses on the front/); assert.match(words, /Silver piping/);
});

test("the flats are the garment: two views, the opening on its own side, as long as the outfit", () => {
  for (const [ids, where, not] of [[["opera", "axis"], "front", "back"], [["vow"], "back", "front"]]) {
    const f = technicalFlats(wear(...ids)), zip = (v) => f[v].lines.filter((l) => l.kind === "zip").length; assert.ok(zip(where) > 0 && !zip(not), `${ids}: the zip is on the ${where}`);
    for (const v of ["front", "back"]) { assert.ok(f[v].lines.some((l) => l.kind === "outline")); for (const l of f[v].lines) for (const [x, y] of l.pts) assert.ok(x >= 0 && x <= f.width && y >= 0 && y <= f.height, `${v} ${l.kind}`); }
  }
  const f = technicalFlats(wear("opera")), page = wear("opera"), [base, long] = ["skirt-base", "skirt-length"].map((k) => page.makeDrafts().find((d) => d.kind === k).summary);
  near(f.height - 2 * f.levels.neck, base.waistbandWidthCm + base.lengthCm + long.lengthCm, "the drawn length", 4); assert.ok(f.front.lines.some((l) => l.kind === "hidden"), "the concealed zip is a hidden line");
});

test("the panel has the button and one short line, and the module is loaded only when it is asked for", () => {
  const html = read("../index.html"), view = read("../js/view.js"); assert.match(html, /<button type="button" class="btn ghost" id="dl-tech">Download the tech pack<\/button>/);
  const note = /<p class="hint" id="tech-note">([^<]+)<\/p>/.exec(html)[1]; assert.match(note, /comes with the pattern licence/); assert.match(note, /free only in this demo/);
  assert.match(view, /await import\("\.\/tech-pack\.js"\)/); assert.doesNotMatch(view, /^import .*tech-pack/m);
  for (const f of ["tech-pack", "tech-flats"]) assert.doesNotMatch(read(`../js/${f}.js`).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""), /\b(document|window|localStorage)\.|\bfetch\(/, `${f} runs without a page`);
});
