// Embroidery, sequins, beads and trims on a design (js/decoration.js): what a list may say, how it is
// shared out over an outfit, and that the page and the agent's two tools (restyle, make_design) use it.
import test from "node:test";
import assert from "node:assert/strict";
import { DECOR_TEXT, MAX_DECOR, MOTIFS, THREADS, checkDecor, decorFor, decorWords, placesFor, shapesOf, shareDecor } from "../js/decoration.js";
import { StudioPage } from "../js/app.js";
import { SiteActions } from "../site-actions.js";
import { recolour, recolourAll, wornCloth } from "../js/swatches.js";
import { PRESETS } from "../js/config.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";
import { panelOf } from "../js/needlework.js";

const VINE = { work: "embroidery", motif: "vine", place: "all-over", colour: "gold" };
const SWAN = "ivory M20 70 C22 88 50 92 74 84 Z | gold line 2 M8 90 L96 92";
const brief = { concept: "Evening", silhouette: "Fitted", front: "", back: "", construction: "", fabric: "", not: "", borrowed: [] };
const VELVET = { fabric: "cotton-velvet", colour: "emerald" };
const dress = (faces = {}) => JSON.stringify({ name: "Evergreen", note: "A velvet dress.", brief, pieces: [
  { kind: "bodice", cut: { neck: { style: "v" } }, faces },
  { kind: "sleeve", cut: {}, faces },
  { kind: "skirt-length", cut: { skirt: { silhouette: "trumpet" } }, faces },
] });
const made = (faces) => {
  const page = new StudioPage({ presets: PRESETS });
  const r = page.makeDesign({ mode: "create", scope: "new", design: dress(faces) });
  assert.equal(r.ok, true, r.reason);
  return page;
};
const restyle = (page, args) => SiteActions.setClothAction(() => page).execute(args);
const decorOf = (page) => page.modules.map((m) => ((m.faces || page.faces).decor || []).map((d) => [d.work, d.motif, d.place].filter(Boolean).join(" ")));

test("a list is filled in with its defaults, and refused with the reason when a word is unknown", () => {
  assert.deepEqual(checkDecor([{ work: "embroidery" }]).decor, [{ work: "embroidery", motif: "vine", place: "all-over", colour: "gold", size: "medium" }]);
  assert.deepEqual(checkDecor([]).decor, []);
  assert.deepEqual(checkDecor([{ work: "Embroidery", place: "all over", color: "Rose Gold" }]).decor[0].colour, "rose-gold", "loose spelling is read");
  for (const list of [[{ work: "piping" }, VINE], [{ work: "sequins", draw: SWAN }]]) { const once = checkDecor(list).decor; assert.deepEqual(checkDecor(once).decor, once, "checked twice, the same"); }
  for (const [bad, path] of [[[{ work: "painting" }], "work"], [[{ ...VINE, colour: "neon" }], "colour"], [[{ ...VINE, motif: "own" }], "draw"], [Array(MAX_DECOR + 1).fill(VINE), "decor"], ["gold", "decor"]]) {
    const r = checkDecor(bad);
    assert.equal(r.ok, false); assert.match(r.path, new RegExp(path)); assert.ok(r.reason.length > 10);
  }
  for (const m of MOTIFS) assert.ok(DECOR_TEXT.includes(m), m);
  assert.ok(THREADS.find((t) => t.id === "gold").metal > 0.5, "gold thread shines as metal");
});

test("a drawing of one's own is thread colours and SVG paths, and nothing else", () => {
  assert.deepEqual(shapesOf(SWAN), [{ d: "M20 70 C22 88 50 92 74 84 Z", colour: "ivory" }, { d: "M8 90 L96 92", colour: "gold", line: 2 }]);
  for (const bad of ["", "ivory", "neon M0 0 L1 1", "M0 0 L1 1 <script>", "url(#x)", Array(40).fill("M0 0 L9 9").join("|")]) assert.equal(shapesOf(bad), null, bad.slice(0, 20));
});

test("shared over an outfit: what repeats goes everywhere, one large motif or a bow on one piece", () => {
  const kinds = ["bodice", "sleeve", "skirt-base", "skirt-length"];
  const d = checkDecor([VINE, { work: "embroidery", motif: "rose", place: "back" }]).decor;
  const lists = shareDecor(kinds, d);
  assert.deepEqual(lists.map((l) => l.filter((x) => x.motif === "vine").length), [1, 1, 1, 1]);
  assert.deepEqual(lists.map((l) => l.filter((x) => x.motif === "rose").length), [1, 0, 0, 0]);
  for (const k of kinds) assert.ok(placesFor(k).length >= 2, k);
  assert.equal(decorFor("skirt-base", checkDecor([{ ...VINE, place: "neckline" }]).decor).length, 0);
  assert.match(decorWords(d[0]), /gold embroidery/);
});

test("the founder's request: gold embroidery all over the green velvet dress, in one call, undone in one step", () => {
  const page = made({ side1: VELVET });
  assert.deepEqual(page.modules.map((m) => m.kind), ["bodice", "sleeve", "skirt-base", "skirt-length"]);
  assert.deepEqual(page.modules.map((m) => wornCloth(page, m)?.key), Array(4).fill("cotton-velvet/emerald"), "a design may name a Remnant Room fabric, the added base too");
  const undos = page.assemblyUndo.length;
  const r = restyle(page, { decor: JSON.stringify([VINE]) });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(decorOf(page), Array(4).fill(["embroidery vine all-over"]));
  assert.deepEqual(page.modules.map((m) => wornCloth(page, m)?.key), Array(4).fill("cotton-velvet/emerald"), "the velvet stays");
  assert.equal(page.assemblyUndo.length, undos + 1);
  assert.match(JSON.stringify(r.outfit), /gold embroidery/, "the assistant sees what is sewn on");
  // a change of cut and a change of colour keep it; undo takes the last step back
  const cut = page.makeDesign({ mode: "edit", scope: "proportion", design: JSON.stringify({ note: "Shorter.", patches: [{ index: 3, cut: { skirt: { length: "knee" } } }] }) });
  assert.equal(cut.ok, true, cut.reason);
  assert.deepEqual(decorOf(page), Array(4).fill(["embroidery vine all-over"]), "an edit of the cut keeps the embroidery");
  assert.equal(recolour(page, page.modules[0].uid, "wool-crepe/ink").ok, true);
  assert.deepEqual(decorOf(page)[0], ["embroidery vine all-over"]);
  // off again
  assert.equal(restyle(page, { decor: "[]" }).ok, true);
  assert.deepEqual(decorOf(page), [[], [], [], []]);
  assert.equal(page.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(decorOf(page)[1], ["embroidery vine all-over"]);
});

test("one piece takes only what it has a place for, and a refusal teaches the words", () => {
  const page = made({ side1: { colour: "black" } });
  const r = restyle(page, { index: 0, decor: JSON.stringify([{ work: "beads", motif: "star", place: "neckline", colour: "silver" }]), side1: VELVET });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(decorOf(page), [["beads star neckline"], [], [], []]);
  assert.equal(wornCloth(page, page.modules[0]).key, "cotton-velvet/emerald", "the fabric changes in the same step");
  const no = restyle(page, { index: 3, decor: JSON.stringify([{ ...VINE, place: "neckline" }]) });
  assert.equal(no.ok, false); assert.match(no.reason, /hem/);
  for (const decor of ["gold please", JSON.stringify([{ work: "glitter" }])]) {
    const bad = restyle(page, { decor });
    assert.equal(bad.ok, false); assert.ok(bad.reason.includes(DECOR_TEXT));
  }
  assert.deepEqual(decorOf(page)[0], ["beads star neckline"], "a refusal changes nothing");
});

test("decoration in a new design, and start_design tells the words when there is a wish for it", async () => {
  const page = made({ side1: { colour: "black" }, decor: [{ work: "sequins", motif: "own", place: "front", draw: SWAN }, { work: "piping", colour: "gold" }] });
  assert.ok(decorOf(page)[0].some((x) => x.startsWith("sequins own")));
  const s = await page.startDesign({ mode: "edit", request: "gold embroidery all over the dress, please" });
  assert.ok(s.guide.decor.includes(DECOR_TEXT));
  assert.ok(s.guide.notes.some((n) => n.id === "decoration"));
  assert.ok(JSON.stringify(s).length <= 15000);
});

test("saved and opened again, the work is still there", () => {
  const page = made({ side1: VELVET });
  restyle(page, { decor: JSON.stringify([VINE]) });
  const again = new StudioPage({ presets: PRESETS });
  again.restore(JSON.parse(JSON.stringify(page.snapshot())));
  assert.deepEqual(decorOf(again), Array(4).fill(["embroidery vine all-over"]));
});

test("All pieces: one fabric for the whole outfit is one change and one Undo, and keeps the embroidery", () => {
  const page = made({ side1: { colour: "black" } });
  restyle(page, { decor: JSON.stringify([VINE]) });
  const undos = page.assemblyUndo.length;
  const r = recolourAll(page, "cotton-velvet/emerald");
  assert.equal(r.ok, true, r.reason); assert.equal(r.changed.length, 4);
  assert.deepEqual(page.modules.map((m) => wornCloth(page, m).key), Array(4).fill("cotton-velvet/emerald"));
  assert.deepEqual(decorOf(page), Array(4).fill(["embroidery vine all-over"]));
  assert.equal(page.assemblyUndo.length, undos + 1);
  assert.deepEqual(recolourAll(page, "cotton-velvet/emerald").changed, []);
  // a later edit by the assistant keeps the colour, also one the studio palette has
  assert.equal(recolourAll(page, "wool-crepe/ink").ok, true);
  assert.equal(page.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(page.modules.map((m) => wornCloth(page, m).key), Array(4).fill("cotton-velvet/emerald"));
  assert.equal(recolourAll(page, "nope").ok, false);
});

// Without a key the same wishes are read by decor-words.js; the first two are the founder's own (27 Dec).
const TALKS = [
  ["design me an emerald velvet dress >> can you add some gold decoration, and make the bottom of the skirt less full?", /I redrew your flared skirt.*\n\nI added gold embroidery/s, (worn, cloths) => { assert.ok(worn.every((d) => /embroidery scroll/.test(d)), worn.join(" | ")); assert.deepEqual([...new Set(cloths)], ["cotton-velvet/emerald"], "gold is the thread, not the dress"); }],
  ["design me an emerald velvet dress >> I couldn't see any gold. Can you do a gold embroidered design all over the green dress?", /^I added gold embroidery, vines all over\./, (worn, cloths) => { assert.ok(worn.every((d) => d === "gold embroidery vine all-over"), worn.join(" | ")); assert.deepEqual([...new Set(cloths)], ["cotton-velvet/emerald"]); }],
  ["design me an emerald velvet dress with gold embroidery all over", /^Here is your dress: .*emerald cotton velvet.*I added gold embroidery, vines all over/s, (worn) => assert.ok(worn.every((d) => d === "gold embroidery vine all-over"))],
  ["design me an emerald velvet dress with gold embroidery all over >> make the skirt shorter >> a square neck", /^I redrew your/, (worn, cloths) => { assert.ok(worn.every((d) => d === "gold embroidery vine all-over"), `cut again, the work stays: ${worn.join(" | ")}`); assert.deepEqual([...new Set(cloths)], ["cotton-velvet/emerald"]); }],
  ["add gold embroidery all over >> make the embroidery silver", /embroidery is now in silver/, (worn) => assert.ok(worn.every((d) => d === "silver embroidery vine all-over"))],
  ["add gold embroidery all over >> add pearls on the neckline", /^I added ivory pearls, at the neckline/, (worn) => assert.equal(worn.filter((d) => /pearls neckline/.test(d)).length, 1)],
  ["add gold embroidery all over >> take the embroidery off", /^I took the embroidery off/, (worn) => assert.ok(worn.every((d) => d === ""))],
  ["add gold embroidery all over >> undo", /^Undone: the decoration\./, (worn) => assert.ok(worn.every((d) => d === ""))],
  ["embroider a swan on the back", /^Without an AI key I can’t draw a swan/, (worn) => assert.ok(worn.some((d) => /embroidery .* back/.test(d)))],
  ["add silver stars to the sleeves", /has no sleeves/, (worn) => assert.ok(worn.every((d) => d === ""))],
  // said the way people say it: a garment nobody made yet, two works in one breath, and short follow-ups
  ["I'd like a black skirt with silver stars", /^Here is your flared skirt.*I added silver embroidery, stars all over/s, (worn, cloths) => { assert.ok(worn.every((d) => /silver embroidery star/.test(d))); assert.ok(cloths.slice(1).every((c) => c === "wool-crepe/ink"), cloths.join()); }],
  ["design me a wedding dress with lace and pearls", /I added ivory lace, at the hem and ivory pearls, at the neckline/, (worn) => assert.match(worn.join(" | "), /pearls neckline.*lace hem/)],
  ["design me a black evening gown with silver stars and pearls on the neckline", /silver embroidery, stars all over and ivory pearls, at the neckline/, () => {}],
  ["design me a navy skirt >> gold stars please >> bigger stars", /^The embroidery is larger now/, (worn, cloths) => { assert.ok(worn.every((d) => d === "gold embroidery star all-over")); assert.equal(cloths.at(-1), "ponte-roma/navy"); }],
  ["design me a green dress >> add gold embroidery >> only on the hem", /^Now it is gold embroidery, vines at the hem/, (worn) => assert.ok(worn.every((d) => d === "gold embroidery vine hem"))],
  ["design me a green dress with sleeves >> add gold embroidery on the front >> just on the sleeves", /on the sleeves only/, (worn) => assert.deepEqual(worn, ["", "gold embroidery vine all-over", "", ""])],
  ["design me a red dress >> longer >> bigger", /^I redrew your flared skirt/, (worn) => assert.ok(worn.every((d) => d === ""), "a shape wish stays a shape wish")],
  // a print is flat colour, light on dark and dark on light; "make it printed viscose" is a fabric to wear, and paper is paper
  ["design me a red evening dress >> can you print stars on it?", /^I added an ivory print, stars all over\. .*Sewing patterns/, (worn) => assert.ok(worn.every((d) => d === "ivory print star all-over"))],
  ["design me a white dress with a leaf print", /I added a black print, leaves all over/, (worn) => assert.ok(worn.every((d) => d === "black print leaf all-over"))],
  ["design me a red evening dress >> put a floral pattern on the fabric >> take the print off", /^I took the print off/, (worn) => assert.ok(worn.every((d) => d === ""))],
  ["design me a red evening dress >> make it embroidered silk", /embroidered silk/, (worn, cloths) => { assert.ok(worn.every((d) => d === "")); assert.ok(cloths.every((c) => c === "embroidered-silk/midnight"), cloths.join()); }],
  ["design me a dress in embroidered crepe", /in ink embroidered wool crepe/, (worn, cloths) => { assert.ok(worn.every((d) => d === "")); assert.ok(cloths.every((c) => /^embroidered-crepe\//.test(c))); }],
  ["design me a red evening dress >> make it black", /./, (worn, cloths) => assert.ok(cloths.every((c) => !/embroidered|printed/.test(c)), "a colour alone never picks a patterned fabric")],
  ["design me a red evening dress >> print the pattern", /Download PDF/, (worn) => assert.ok(worn.every((d) => d === ""))],
  ["do you have embroidered fabrics?", /embroidered silk.*printed viscose/, (worn) => assert.ok(worn.every((d) => d === ""))],
  ...["can someone really stitch this?", "how much would the embroidery cost?", "where can i get it printed?"].map((said) => [`design me a red dress >> add gold embroidery >> ${said}`, /^It can be made, by someone else.*Embroidery and prints/, (worn) => assert.ok(worn.every((d) => d === "gold embroidery vine all-over"), said)]),
  // a garment to look for is still looked for
  ...["show me tops with embroidery", "a dress with ruffles", "the lace sleeves", "sequins", "do you have anything with beads?"].map((said) => [said, /^(?!I added)/, (worn) => assert.ok(worn.every((d) => d === ""), said)]),
];
test("without a key: the wish is sewn on, the thread's colour is not the dress's, and a search stays a search", async () => {
  for (const [talk, reply, check] of TALKS) {
    const chat = new NoKeyChat(); let r;
    for (const line of talk.split(" >> ")) r = await chat.say(line);
    assert.match(r.reply, reply, talk);
    check(chat.page.modules.map((m) => ((m.faces || chat.page.faces).decor || []).map((d) => [d.colour, d.work, d.motif, d.place].filter(Boolean).join(" ")).join("; ")), chat.page.modules.map((m) => wornCloth(chat.page, m)?.key), r);
  }
});

test("on a skirt in deep folds the work lies on the fabric: not pulled thin over the sides of a fold, nor at a wavy hem", () => {
  // a ring with twelve deep folds and a hem that dips under each, no point of it exactly in the middle of the front
  const NR = 180, ROWS = 16, P = [], N = [], I = [];
  for (let j = 0; j <= ROWS; j++) for (let i = 0; i < NR; i++) {
    const a = ((i + 0.5) / NR) * Math.PI * 2, deep = 7 * (j / ROWS), r = 24 + 12 * (j / ROWS) + deep * Math.sin(12 * a + 0.7), y = 80 - 50 * (j / ROWS) - (j === ROWS ? 2 * Math.sin(12 * a) : 0);
    P.push(Math.sin(a) * r, y, Math.cos(a) * r - 0.8); N.push(Math.sin(a), 0, Math.cos(a));
  }
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < NR; i++) { const a = j * NR + i, b = j * NR + ((i + 1) % NR); I.push(a, a + NR, b, b, a + NR, b + NR); }
  const p = panelOf({ kind: "skirt-length", mesh: { positions: Float32Array.from(P), normals: Float32Array.from(N), indices: Uint32Array.from(I) } });
  let worst = 0, n = 0;
  for (let j = 4; j <= ROWS; j++) for (let i = 0; i < NR; i++) {
    const a = j * NR + i, b = j * NR + ((i + 1) % NR); if (p.left[a] !== p.left[b]) continue;
    const real = Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 2] - P[3 * b + 2]), sheet = Math.abs(p.A[a] - p.A[b]) * p.sx(p.A[a], p.D[a]), k = real / sheet;
    if (j < ROWS) worst = Math.max(worst, k, 1 / k); else n = Math.max(n, k, 1 / k);
  }
  assert.ok(worst < 1.45, `a flower is at most a little wider or narrower on a fold: ${worst.toFixed(2)} times`);
  assert.ok(n < 1.9, `and at the hem: ${n.toFixed(2)} times`);
  assert.ok(Math.min(...p.A) < 0.02 && Math.max(...p.A) > 0.98, "from the middle of the front to the middle of the back");
});
