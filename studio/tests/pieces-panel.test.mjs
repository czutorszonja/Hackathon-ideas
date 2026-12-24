// Pieces in this look, without a browser (BUILD 2C step 5, UX-PLAN §2.3), on the capsule's own rows:
// the row words ("Long sleeves · Ink face": the agent's "Black" face is shown as the capsule's Ink;
// a one-faced piece is its name alone), only the selected
// piece's actions and edits (absent, not disabled), the choosers with their refusal reasons, the
// shelf, the footer, the assemble inputs by uid, and a page without the assembly API. Also the brief
// block's routes (sample, edited sample, walkthrough, live, no provider) and the first-view budget.
// Run from the repository root: node --test studio/tests/pieces-panel.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { rowText, shelfText, panelModel, assemblyOf, assembleInput, fallbackRows, madeLines, LABELS } from "../js/pieces-panel.js";
import { tryPiece } from "../js/collective.js";
import { briefRoute, WORDS } from "../js/design-dock.js";
import { hasResult } from "../js/view.js";
import { MODULES } from "../js/garments/index.js";
import { SAMPLE_BRIEF } from "../js/capsule.js";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";

const MISSING = "The waistcoat has no sleeve zip. The crew top does.";
const PLACE = "Trouser legs zip onto a shorts base. Add a shorts base first.";
// the Tee + mini with long sleeves zipped on, rows as page.piecesInLook() gives them
const TOP = {
  uid: "n-tee", index: 0, name: "Crew top", kind: "bodice", faceOut: "side1", faceOutName: "Pearl face", reversible: true,
  detail: "Crew · cap", joins: [], canAttachHere: [{ uid: "n-elbow", name: "Elbow sleeves", ok: false, code: "occupied", reason: "One sleeve pair at a time." }],
  canSwapWith: [{ uid: "n-waistcoat", name: "Waistcoat", ok: true }], actions: ["attach", "swap", "reverse", "remove"], edits: [], rendering: "full", shownIn3D: true,
};
const MINI = {
  uid: "n-mini", index: 1, name: "Mini", kind: "skirt-base", faceOut: "side1", faceOutName: "Black face", reversible: true, detail: "Mini · base", joins: [],
  canAttachHere: [{ uid: "n-knee", name: "Knee length", ok: true }, { uid: "n-midi", name: "Midi length", ok: true }],
  canSwapWith: [{ uid: "n-shorts", name: "Shorts", ok: true }], actions: ["attach", "swap", "reverse", "remove"], edits: [], rendering: "full", shownIn3D: true,
};
const SLEEVES = {
  uid: "n-sleeves", index: 2, name: "Long sleeves", kind: "sleeve", faceOut: "side2", faceOutName: "Black face", reversible: true, detail: "Long · zips at the cap",
  joins: [], canAttachHere: [],
  canSwapWith: [{ uid: "n-elbow", name: "Elbow sleeves", ok: true }, { uid: "n-bell", name: "Bell sleeves", ok: true }],
  actions: ["swap", "reverse", "remove"], edits: [], rendering: "full", shownIn3D: true,
};
// a one-faced piece (none in the capsule today; the panel still says its name alone)
const PLAIN = { uid: "p1", index: 3, name: "Plain top", kind: "bodice", faceOut: "side1", faceOutName: "Pearl face", reversible: false, joins: [], canAttachHere: [], canSwapWith: [], actions: ["remove"], edits: [], rendering: "full", shownIn3D: true };
const SHELF = [
  { uid: "n-knee", name: "Knee length", kind: "skirt-length", faceOutName: "Black face", reversible: true, ok: true },
  { uid: "n-wide", name: "Wide legs", kind: "trouser-leg", faceOutName: "Black face", reversible: true, ok: false, code: "place", reason: PLACE },
  { uid: "n-waistcoat", name: "Waistcoat", kind: "bodice", faceOutName: "Camel face", reversible: true, ok: false, code: "occupied", reason: "One top at a time." },
];
const ASM = { pieces: [TOP, MINI, SLEEVES], available: SHELF, canUndo: true, saved: [], fallback: false };

test("a row says the piece and the face that is out; a one-faced piece says its name alone", () => {
  assert.equal(rowText(SLEEVES), "Long sleeves · Ink face", "the page's Black face reads as the capsule's Ink");
  assert.equal(rowText(TOP), "Crew top · Pearl face");
  assert.equal(rowText(PLAIN), "Plain top");
  assert.equal(rowText({ ...SLEEVES, faceOutName: "" }), "Long sleeves");
  assert.equal(shelfText(SHELF[0]), "Knee length");
});

test("with nothing selected no piece shows actions or edits", () => {
  const m = panelModel(ASM);
  assert.equal(m.empty, false);
  assert.deepEqual(m.rows.map((r) => r.text), ["Crew top · Pearl face", "Mini · Ink face", "Long sleeves · Ink face"]);
  for (const r of m.rows) { assert.equal(r.selected, false); assert.deepEqual(r.actions, []); assert.deepEqual(r.edits, []); assert.equal(r.detail, ""); }
  assert.deepEqual(m.rows.map((r) => r.face), ["Pearl face", "Ink face", "Ink face"]);
});

test("only the selected piece's own actions appear, in order, absent rather than disabled", () => {
  const m = panelModel(ASM, { sel: { where: "look", uid: "n-sleeves" } });
  const sleeves = m.rows.find((r) => r.uid === "n-sleeves");
  assert.deepEqual(sleeves.actions.map((a) => a.label), ["Swap", "Reverse", "Remove"]);
  assert.equal(sleeves.actions.some((a) => a.id === "attach"), false, "nothing zips onto the sleeves: no Attach");
  assert.equal(sleeves.detail, "Long · zips at the cap");
  assert.deepEqual(sleeves.hardware, []);
  assert.equal(sleeves.simplified, false, "every capsule piece is drawn in full");
  for (const r of m.rows.filter((x) => x.uid !== "n-sleeves")) assert.deepEqual(r.actions, []);
  const top = panelModel(ASM, { sel: { where: "look", uid: "n-tee" } }).rows[0];
  assert.deepEqual(top.actions.map((a) => a.label), ["Attach", "Swap", "Reverse", "Remove"]);
  assert.equal(top.detail, "Crew · cap");
  const plain = panelModel({ ...ASM, pieces: [PLAIN] }, { sel: { where: "look", uid: "p1" } }).rows[0];
  assert.deepEqual(plain.actions.map((a) => a.label), ["Remove"], "a one-faced piece has no Reverse");
});

test("a capsule piece has no edits; a page that offers one shows its options with the current value pressed", () => {
  const sleeves = panelModel(ASM, { sel: { where: "look", uid: "n-sleeves" } }).rows[2];
  assert.deepEqual(sleeves.edits, []);
  // the panel draws whatever edits a row carries, grouped design or wear
  const withEdit = { ...MINI, edits: [{ id: "length", label: "Length", options: [{ value: "mini", label: "Mini" }, { value: "knee", label: "Knee" }], value: "mini", group: "wear" }] };
  const row = panelModel({ ...ASM, pieces: [TOP, withEdit] }, { sel: { where: "look", uid: "n-mini" } }).rows[1];
  assert.deepEqual(row.edits.map((e) => [e.label, e.group, e.options.map((o) => `${o.label}${o.on ? "*" : ""}`)]), [["Length", "wear", ["Mini*", "Knee"]]]);
  const noGroup = { ...MINI, edits: [{ id: "x", label: "X", options: [{ value: 1, label: "One" }], value: 1 }] };
  assert.equal(panelModel({ ...ASM, pieces: [noGroup] }, { sel: { where: "look", uid: "n-mini" } }).rows[0].edits[0].group, "design", "an edit without a group is a design edit");
});

test("a chooser lists every candidate, a refused one with its reason in plain words", () => {
  const swap = panelModel(ASM, { sel: { where: "look", uid: "n-sleeves" }, chooser: "swap" }).rows[2].chooser;
  assert.equal(swap.title, LABELS.choose.swap);
  assert.deepEqual(swap.options.map((o) => [o.text, o.ok]), [["Elbow sleeves", true], ["Bell sleeves", true]]);
  // a chooser for an action the piece lacks is not drawn
  assert.equal(panelModel(ASM, { sel: { where: "look", uid: "n-sleeves" }, chooser: "attach" }).rows[2].chooser, null);
  const attach = panelModel(ASM, { sel: { where: "look", uid: "n-mini" }, chooser: "attach" }).rows[1].chooser;
  assert.equal(attach.title, LABELS.choose.attach);
  assert.deepEqual(attach.options.map((o) => o.text), ["Knee length", "Midi length"]);
  const topAttach = panelModel(ASM, { sel: { where: "look", uid: "n-tee" }, chooser: "attach" }).rows[0].chooser;
  assert.deepEqual(topAttach.options.map((o) => [o.text, o.ok]), [["Elbow sleeves", false]]);
  assert.match(topAttach.options[0].reason, /One sleeve pair/);
  // the waistcoat: its sleeves chooser says why there is no zip
  const vest = { ...TOP, uid: "n-waistcoat", name: "Waistcoat", canAttachHere: [{ uid: "n-sleeves", name: "Long sleeves", ok: false, code: "missing-join", reason: MISSING }] };
  const c = panelModel({ ...ASM, pieces: [vest, MINI] }, { sel: { where: "look", uid: "n-waistcoat" }, chooser: "attach" }).rows[0].chooser;
  assert.equal(c.options[0].ok, false);
  assert.equal(c.options[0].reason, MISSING);
});

test("Can attach: each waiting piece, selectable; a refused one keeps its reason", () => {
  const m = panelModel(ASM, { sel: { where: "shelf", uid: "n-wide" } });
  assert.deepEqual(m.shelf.map((q) => [q.text, q.selected, q.ok]), [["Knee length", false, true], ["Wide legs", true, false], ["Waistcoat", false, false]]);
  assert.equal(m.shelf[1].reason, PLACE);
  assert.match(m.shelf[2].reason, /One top/);
  for (const r of m.rows) assert.deepEqual(r.actions, [], "a shelf selection selects no worn piece");
});

test("Can attach in rows: Tops, Sleeves, Skirt lengths, Shorts and legs, each piece with its chip and one action", () => {
  const p = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  assert.equal(p.loadSample("capsule").ok, true);
  const model = () => panelModel(assemblyOf(p.getState()));
  const act = (m) => Object.fromEntries(m.groups.flatMap((g) => [...g.items, ...g.folded].map((q) => [q.uid, q.action])));
  let m = model();
  assert.deepEqual(m.groups.map((g) => g.label), ["Tops", "Sleeves", "Skirt lengths", "Shorts and legs"]);
  assert.deepEqual(m.groups.map((g) => g.items.map((q) => q.uid)), [["n-waistcoat"], ["n-sleeves", "n-elbow", "n-bell"], ["n-knee", "n-midi"], ["n-shorts"]]);
  assert.deepEqual(m.groups.find((g) => g.id === "sleeves").items.map((q) => q.chip), ["Wrist · straight", "Elbow · straight", "Three-quarter · bell"]);
  // nothing for the legs to zip onto: folded under what they need
  const legs = m.groups.find((g) => g.id === "trousers");
  assert.deepEqual([legs.needs, legs.folded.map((q) => q.uid)], ["Needs the shorts", ["n-bermuda", "n-trouser", "n-wide"]]);
  assert.deepEqual(act(m), { "n-waistcoat": "swap", "n-sleeves": "attach", "n-elbow": "attach", "n-bell": "attach", "n-knee": "attach", "n-midi": "attach", "n-shorts": "swap", "n-bermuda": null, "n-trouser": null, "n-wide": null });

  // a pair of sleeves worn: the other pairs offer Swap, not Attach, and say which pair they replace
  p.assemble({ do: "attach", piece: "n-sleeves" });
  m = model();
  const sleeves = m.groups.find((g) => g.id === "sleeves").items;
  assert.deepEqual(sleeves.map((q) => [q.uid, q.action, q.swapWith]), [["n-elbow", "swap", "n-sleeves"], ["n-bell", "swap", "n-sleeves"]]);
  assert.ok(!sleeves.some((q) => q.action === "attach"), "no Attach while a pair is worn");
  // the same for a length on the mini
  p.assemble({ do: "attach", piece: "n-midi" });
  assert.deepEqual(model().groups.find((g) => g.id === "skirt").items.map((q) => [q.uid, q.action, q.swapWith]), [["n-knee", "swap", "n-midi"]]);
  // the swap through the page: like for like, at the same zip
  const r = p.assemble(assembleInput("swap", "n-midi", "n-knee"));
  assert.equal(r.message, "Same mini, new length. Knee length in place of the midi length, at the same zip.");

  // the waistcoat on: every sleeve pair folds under "Needs the crew top"
  p.assemble({ do: "swap", piece: "n-tee", with: "n-waistcoat" });
  m = model();
  const sg = m.groups.find((g) => g.id === "sleeves");
  assert.deepEqual([sg.items.length, sg.needs, sg.folded.map((q) => q.uid).sort()], [0, "Needs the crew top", ["n-bell", "n-elbow", "n-sleeves"]]);
  // the shorts on: the lengths need the mini, the legs attach
  p.assemble({ do: "swap", piece: "n-mini", with: "n-shorts" });
  m = model();
  assert.equal(m.groups.find((g) => g.id === "skirt").needs, "Needs the mini");
  assert.deepEqual(m.groups.find((g) => g.id === "trousers").items.map((q) => [q.uid, q.action]), [["n-bermuda", "attach"], ["n-trouser", "attach"], ["n-wide", "attach"]]);
});

test("the footer: Undo when there is something to undo, Save look, Compare once two states exist", () => {
  assert.deepEqual(panelModel(ASM).foot, { undo: true, save: true, compare: false });
  assert.deepEqual(panelModel(ASM, { compareCount: 2 }).foot, { undo: true, save: true, compare: true });
  assert.deepEqual(panelModel({ ...ASM, canUndo: false }).foot.undo, false);
  assert.equal(panelModel({ pieces: [], available: [], canUndo: false, fallback: false }).empty, true);
});

test("every action is one page.assemble input by uid", () => {
  assert.deepEqual(assembleInput("attach", "n-sleeves"), { do: "attach", piece: "n-sleeves" });
  assert.deepEqual(assembleInput("swap", "n-knee", "n-midi"), { do: "swap", piece: "n-knee", with: "n-midi" });
  assert.deepEqual(assembleInput("reverse", "n-sleeves"), { do: "reverse", piece: "n-sleeves" });
  assert.deepEqual(assembleInput("remove", "n-mini"), { do: "remove", piece: "n-mini" });
  assert.deepEqual(assembleInput("undo"), { do: "undo" });
  assert.deepEqual(assembleInput("save"), { do: "save" });
  assert.equal(assembleInput("explode", "n-mini"), null);
});

test("a page state with the assembly rows is read as is; without them each piece offers Remove only", () => {
  const st = { assembly: { pieces: [SLEEVES], available: SHELF, canUndo: false, saved: [{ id: "sv1", name: "Weekend" }] } };
  const a = assemblyOf(st);
  assert.equal(a.fallback, false);
  assert.equal(a.pieces[0].uid, "n-sleeves");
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
  const S = SAMPLE_BRIEF;
  assert.ok(typeof S === "string" && S.length > 10, "the capsule's sample brief");
  assert.equal(briefRoute({ text: S, sampleMode: true, sampleBrief: S }), "sample");
  assert.equal(briefRoute({ text: `  ${S.toUpperCase()} `, sampleMode: true, sampleBrief: S }), "sample", "case and spacing are not an edit");
  assert.equal(briefRoute({ text: "A black linen day dress", sampleMode: true, sampleBrief: S }), "edited");
  assert.equal(briefRoute({ text: "A black linen day dress", sampleMode: true, sampleBrief: S, provider: true }), "live");
  assert.equal(briefRoute({ text: "x", sampleMode: true, isEdited: () => false }), "sample", "the page's own isEdited decides when it has one");
  assert.equal(briefRoute({ text: "Reverse the sleeves", sampleActive: true, sampleMode: true }), "walkthrough");
  assert.equal(briefRoute({ text: "A black linen day dress" }), "noProvider");
  assert.equal(briefRoute({ text: "A black linen day dress", provider: true }), "live");
  assert.equal(briefRoute({ text: "   " }), "empty");
  assert.equal(WORDS.noProvider, "Live design needs an AI provider. Your brief and photos are kept. Try the sample, or connect a provider.");
  assert.equal(WORDS.failed, "The provider didn't answer. Your brief is still here. Try again.");
  assert.equal(WORDS.edited, "The sample look uses the sample brief. To design from your words, connect a provider.");
});

test("the first-view budget waits for a result: the prepared example, a design, or a changed outfit", () => {
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit" }), false);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", sampleActive: true }), true);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", designed: true }), true);
  assert.equal(hasResult({ presetId: null, openingId: "orbit" }), true);
  assert.equal(hasResult({ presetId: "orbit", openingId: "orbit", saved: 1 }), true);
});

// ---------------------------------------------------------------- cloth and join, under a selected piece

test("a selected piece can say how it is made: its cloth's hand, what its join has earned, and that nothing is sewn", () => {
  const p = new StudioPage(); assert.equal(p.loadSample("capsule", { fitting: true }).ok, true);
  assert.equal(tryPiece(p, "opera").ok, true);
  const rows = p.piecesInLook();
  const by = (re) => rows.find((r) => re.test(r.name));
  // the capsule crepe as designed: its weight and class, no promise of folds
  const top = madeLines(by(/bodice/i));
  assert.equal(top[0], "Cloth: the capsule wool crepe, medium weight and soft but stable.");
  assert.match(top[1], /^Join: pattern measured, zips at the armhole, 40 cm\.$/);
  assert.equal(top.at(-1), "Measured on the pattern, not sewn: a maker’s toile does that.");
  // a marketplace length in its maker's cloth: the cloth's own hand, the maker's choice, the zip, the seams
  const length = madeLines(by(/Opera.*extension/));
  assert.match(length[0], /^Cloth: cotton velvet, heavy and fluid: .*\. Cotton velvet is the maker’s own choice for this cut\.$/);
  assert.match(length[1], /^Join: pattern measured, \d+ cm zip from the left side seam\.$/);
  assert.equal(length[2], "Its seams meet the base’s.");
  assert.equal(length.at(-1), "Measured on the pattern, not sewn: a maker’s toile does that.");
  for (const r of rows) for (const line of madeLines(r)) {
    assert.doesNotMatch(line, /—|undefined|null|NaN/, `${r.name}: ${line}`);
    assert.ok(line.length <= 200, `${r.name}: a short line (${line.length})`);
  }
  // what the pattern has not earned is said as plainly
  assert.deepEqual(madeLines({ construction: [{ claim: "simulated", claimWords: "3D concept" }] }), ["Join: a 3D concept, shown joined in the preview only."]);
  assert.deepEqual(madeLines({ construction: [{ claim: "measured", claimWords: "pattern measured", zipLengthCm: 114, start: "left side seam", lapCm: 4 }], pairing: { ok: true, seamsMeet: false, seamGapCm: -2 } }),
    ["Join: pattern measured, 114 cm zip from the left side seam, under a 4 cm lip.", "It zips on, but its seams sit 2 cm off the base’s.", "Measured on the pattern, not sewn: a maker’s toile does that."]);
  assert.deepEqual(madeLines({ construction: [{ claim: "measured", claimWords: "pattern measured", zipLengthCm: 81, start: "inside leg seam" }], pairing: { ok: false, says: "The trouser leg join edges differ by 6 cm (bands B and C: 75 and 81 cm): the zip halves would not meet. Not sewn and tested: the maker’s toile does that." } }).slice(1, 2),
    ["The trouser leg join edges differ by 6 cm (bands B and C: 75 and 81 cm): the zip halves would not meet."]);
  assert.deepEqual(madeLines({}), []);
  // the panel: on the selected row only
  const asm = assemblyOf(p.getState());
  const uid = asm.pieces.find((r) => /Opera.*extension/.test(r.name)).uid;
  const model = panelModel(asm, { sel: { where: "look", uid } });
  assert.deepEqual(model.rows.find((r) => r.uid === uid).made, length);
  assert.ok(model.rows.filter((r) => r.uid !== uid).every((r) => r.made.length === 0));
  assert.equal(LABELS.made, "Cloth and join");
});
