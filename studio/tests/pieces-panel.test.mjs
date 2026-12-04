// Pieces in this look, without a browser (BUILD 2C step 5, UX-PLAN §2.3): the row words ("Lode wrap ·
// Graphite face", a one-faced piece is its name alone), only the selected piece's actions and edits
// (absent, not disabled), the choosers with their refusal reasons, the shelf, the footer, the
// assemble inputs by uid, and a page without the assembly API. Also the brief block's routes
// (sample, edited sample, walkthrough, live, no provider) and the partner links (C8).
// Run from the repository root: node --test studio/tests/pieces-panel.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { rowText, shelfText, panelModel, assemblyOf, assembleInput, fallbackRows, LABELS } from "../js/pieces-panel.js";
import { briefRoute, WORDS } from "../js/design-dock.js";
import { partnerLink, studioBack, hasResult } from "../js/view.js";

const WRAP = {
  uid: "w1", index: 2, name: "Lode wrap", kind: "wrap-extension", faceOut: "side2", faceOutName: "Graphite face", reversible: true,
  detail: "Zips on along the curved seam.", hardware: [{ id: "vein-clasp", name: "Vein clasp", detail: "Both ends meet on its post." }],
  joins: [], canAttachHere: [], canSwapWith: [{ uid: "w2", name: "Lode wrap, deep", ok: true }, { uid: "w3", name: "Lode wrap, right hip", ok: false, code: "side", reason: "This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip." }],
  actions: ["swap", "reverse", "remove"],
  edits: [
    { id: "gather", label: "Gather at", options: [{ value: "left", label: "Wearer-left" }, { value: "right", label: "Wearer-right" }], value: "left", group: "design" },
    { id: "fullness", label: "Fullness", options: [{ value: "shallow", label: "Shallow" }, { value: "deep", label: "Deep" }], value: "shallow", group: "design" },
  ],
  rendering: "simplified", shownIn3D: true,
};
const BODICE = { uid: "b1", index: 0, name: "Lode bodice", kind: "bodice", faceOut: "side1", faceOutName: "Silver face", reversible: false, joins: [], canAttachHere: [], canSwapWith: [], actions: ["remove"], edits: [], rendering: "full", shownIn3D: true };
const BASE = { uid: "m1", index: 1, name: "Lode mini base", kind: "skirt-base", faceOut: "side1", faceOutName: "Silver face", reversible: true, joins: [], canAttachHere: [{ uid: "w2", name: "Lode wrap, deep", ok: true }], canSwapWith: [], actions: ["attach", "reverse", "remove"], edits: [], rendering: "full", shownIn3D: true };
const SHELF = [
  { uid: "w2", name: "Lode wrap, deep", kind: "wrap-extension", faceOutName: "Silver face", reversible: true, ok: true },
  { uid: "w3", name: "Lode wrap, right hip", kind: "wrap-extension", faceOutName: "Silver face", reversible: true, ok: false, code: "side", reason: "This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip." },
];
const ASM = { pieces: [BODICE, BASE, WRAP], available: SHELF, canUndo: true, saved: [], fallback: false };

test("a row says the piece and the face that is out; a one-faced piece says its name alone", () => {
  assert.equal(rowText(WRAP), "Lode wrap · Graphite face");
  assert.equal(rowText(BODICE), "Lode bodice");
  assert.equal(rowText({ ...WRAP, faceOutName: "" }), "Lode wrap");
  assert.equal(shelfText(SHELF[0]), "Lode wrap, deep · not attached");
});

test("with nothing selected no piece shows actions or edits", () => {
  const m = panelModel(ASM);
  assert.equal(m.empty, false);
  assert.deepEqual(m.rows.map((r) => r.text), ["Lode bodice", "Lode mini base · Silver face", "Lode wrap · Graphite face"]);
  for (const r of m.rows) { assert.equal(r.selected, false); assert.deepEqual(r.actions, []); assert.deepEqual(r.edits, []); assert.equal(r.detail, ""); }
  assert.deepEqual(m.rows.map((r) => r.face), ["", "Silver face", "Graphite face"]);
});

test("only the selected piece's own actions appear, in order, absent rather than disabled", () => {
  const m = panelModel(ASM, { sel: { where: "look", uid: "w1" } });
  const wrap = m.rows.find((r) => r.uid === "w1");
  assert.deepEqual(wrap.actions.map((a) => a.label), ["Swap", "Reverse", "Remove"]);
  assert.equal(wrap.actions.some((a) => a.id === "attach"), false, "the wrap has nothing to attach: no Attach");
  assert.equal(wrap.detail, "Zips on along the curved seam.");
  assert.deepEqual(wrap.hardware.map((h) => h.name), ["Vein clasp"]);
  assert.equal(wrap.simplified, true);
  for (const r of m.rows.filter((x) => x.uid !== "w1")) assert.deepEqual(r.actions, []);
  const bodice = panelModel(ASM, { sel: { where: "look", uid: "b1" } }).rows[0];
  assert.deepEqual(bodice.actions.map((a) => a.label), ["Remove"], "a one-faced piece has no Reverse");
});

test("the wrap's design edits: Gather at Wearer-left · Wearer-right and Fullness Shallow · Deep, the current value pressed", () => {
  const wrap = panelModel(ASM, { sel: { where: "look", uid: "w1" } }).rows[2];
  assert.deepEqual(wrap.edits.map((e) => [e.label, e.group, e.options.map((o) => `${o.label}${o.on ? "*" : ""}`)]), [
    ["Gather at", "design", ["Wearer-left*", "Wearer-right"]],
    ["Fullness", "design", ["Shallow*", "Deep"]],
  ]);
});

test("a chooser lists every candidate, a refused one with its reason in plain words", () => {
  const swap = panelModel(ASM, { sel: { where: "look", uid: "w1" }, chooser: "swap" }).rows[2].chooser;
  assert.equal(swap.title, LABELS.choose.swap);
  assert.deepEqual(swap.options.map((o) => [o.text, o.ok]), [["Lode wrap, deep", true], ["Lode wrap, right hip", false]]);
  assert.match(swap.options[1].reason, /wearer's right hip/);
  // a chooser for an action the piece lacks is not drawn
  assert.equal(panelModel(ASM, { sel: { where: "look", uid: "w1" }, chooser: "attach" }).rows[2].chooser, null);
  const attach = panelModel(ASM, { sel: { where: "look", uid: "m1" }, chooser: "attach" }).rows[1].chooser;
  assert.deepEqual(attach.options.map((o) => o.text), ["Lode wrap, deep"]);
});

test("Can attach: each waiting piece, selectable; a refused one keeps its reason", () => {
  const m = panelModel(ASM, { sel: { where: "shelf", uid: "w3" } });
  assert.deepEqual(m.shelf.map((q) => [q.text, q.selected, q.ok]), [["Lode wrap, deep · not attached", false, true], ["Lode wrap, right hip · not attached", true, false]]);
  assert.match(m.shelf[1].reason, /right hip/);
  for (const r of m.rows) assert.deepEqual(r.actions, [], "a shelf selection selects no worn piece");
});

test("the footer: Undo when there is something to undo, Save look, Compare once two states exist", () => {
  assert.deepEqual(panelModel(ASM).foot, { undo: true, save: true, compare: false });
  assert.deepEqual(panelModel(ASM, { compareCount: 2 }).foot, { undo: true, save: true, compare: true });
  assert.deepEqual(panelModel({ ...ASM, canUndo: false }).foot.undo, false);
  assert.equal(panelModel({ pieces: [], available: [], canUndo: false, fallback: false }).empty, true);
});

test("every action is one page.assemble input by uid", () => {
  assert.deepEqual(assembleInput("attach", "w2"), { do: "attach", piece: "w2" });
  assert.deepEqual(assembleInput("swap", "w1", "w2"), { do: "swap", piece: "w1", with: "w2" });
  assert.deepEqual(assembleInput("reverse", "w1"), { do: "reverse", piece: "w1" });
  assert.deepEqual(assembleInput("remove", "w1"), { do: "remove", piece: "w1" });
  assert.deepEqual(assembleInput("undo"), { do: "undo" });
  assert.deepEqual(assembleInput("save"), { do: "save" });
  assert.equal(assembleInput("explode", "w1"), null);
});

test("a page state with the assembly rows is read as is; without them each piece offers Remove only", () => {
  const st = { assembly: { pieces: [WRAP], available: SHELF, canUndo: false, saved: [{ id: "sv1", name: "Lode" }] } };
  const a = assemblyOf(st);
  assert.equal(a.fallback, false);
  assert.equal(a.pieces[0].uid, "w1");
  assert.equal(a.saved.length, 1);
  const old = { outfit: { modules: [{ kind: "bodice", name: "Bodice (high neck)" }, { kind: "skirt-base", name: "Skirt base" }], shownIn3D: [0] } };
  const b = assemblyOf(old);
  assert.equal(b.fallback, true);
  assert.deepEqual(b.pieces.map((p) => [p.uid, p.name, p.actions, p.shownIn3D]), [["bodice", "Bodice (high neck)", ["remove"], true], ["skirt-base", "Skirt base", ["remove"], false]]);
  assert.deepEqual(fallbackRows({}), []);
  // a piece keeps its name when a row above it goes (what it is, then its place among identical ones)
  const two = { outfit: { modules: [{ kind: "sleeve", options: { side: "left" } }, { kind: "bodice" }, { kind: "sleeve", options: { side: "left" } }] } };
  assert.deepEqual(fallbackRows(two).map((p) => p.uid), ["sleeve", "bodice", "sleeve-2"]);
  two.outfit.modules.shift();
  assert.deepEqual(fallbackRows(two).map((p) => p.uid), ["bodice", "sleeve"]);
  const m = panelModel(b, { sel: { where: "look", uid: "skirt-base" } });
  assert.deepEqual(m.rows[1].actions.map((a) => a.id), ["remove"]);
  assert.equal(m.rows[1].notWorn, true);
  assert.deepEqual(m.foot, { undo: false, save: false, compare: false });
});

test("the brief block's routes: sample, edited sample, a sentence for the prepared example, live, no provider", () => {
  const S = "A silver one-shoulder mini with a clean neckline.";
  assert.equal(briefRoute({ text: S, sampleMode: true, sampleBrief: S }), "sample");
  assert.equal(briefRoute({ text: `  ${S.toUpperCase()} `, sampleMode: true, sampleBrief: S }), "sample", "case and spacing are not an edit");
  assert.equal(briefRoute({ text: "A black linen day dress", sampleMode: true, sampleBrief: S }), "edited");
  assert.equal(briefRoute({ text: "A black linen day dress", sampleMode: true, sampleBrief: S, provider: true }), "live");
  assert.equal(briefRoute({ text: "x", sampleMode: true, isEdited: () => false }), "sample", "the page's own isEdited decides when it has one");
  assert.equal(briefRoute({ text: "Reverse the wrap", sampleActive: true, sampleMode: true }), "walkthrough");
  assert.equal(briefRoute({ text: "A black linen day dress" }), "noProvider");
  assert.equal(briefRoute({ text: "A black linen day dress", provider: true }), "live");
  assert.equal(briefRoute({ text: "   " }), "empty");
  assert.equal(WORDS.noProvider, "Live design needs an AI provider. Your brief and photos are kept. Try the sample, or connect a provider.");
  assert.equal(WORDS.failed, "The provider didn't answer. Your brief is still here. Try again.");
  assert.equal(WORDS.edited, "The prepared example uses the sample brief. To design from your words, connect a provider.");
});

test("partner links carry from, band, kind and the way back (C8)", () => {
  const back = studioBack({ origin: "https://studio.example", pathname: "/" }, "orbit");
  assert.equal(back, "https://studio.example/?look=orbit#create");
  assert.equal(studioBack({ origin: "https://studio.example", pathname: "/s/" }), "https://studio.example/s/#create");
  const u = new URL(partnerLink("https://pipacs.example/", { band: "C", kind: "sleeve", back }));
  assert.equal(u.hash, "#pieces");
  assert.deepEqual([...u.searchParams], [["from", "studio"], ["band", "C"], ["kind", "sleeve"], ["back", back]]);
  const bag = new URL(partnerLink("https://pipacs.example/", { band: "Z", kind: "bodice", back, bag: { piece: "pp-1" } }));
  assert.equal(bag.searchParams.get("band"), "MTM");
  assert.equal(bag.hash, "#bag=pp-1:MTM:1");
});

test("the first-view budget waits for a result: the prepared example, a design, or a changed outfit", () => {
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit" }), false);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", sampleActive: true }), true);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", designed: true }), true);
  assert.equal(hasResult({ presetId: null, openingId: "orbit" }), true);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", saved: 1 }), true);
});
