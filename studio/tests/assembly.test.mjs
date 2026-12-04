// Assembly (BUILD C6, PLAN §5.1): every way a look is worn goes through page.assemble, the one
// rule path the Pieces buttons and the assistant share. The seven refusal codes and their words,
// undo apart from the design history, reverse on reversible pieces only, the prepared example
// (Lode mini with three wraps under Can attach), the status line, piecesInLook and the wrap's
// design edits.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { canAttach, CODES, briefEdited, VERB_FIELDS } from "../js/assembly.js";
import { REFUSE, SAMPLE, STATUS } from "../js/copy.js";
import { NOTES, SAMPLE_BRIEF } from "../js/hero.js";
import { createSample } from "../js/sample-walkthrough.js";

function memoryStorage() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const fresh = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [memoryStorage()] });
const sample = () => { const p = fresh(); assert.equal(p.loadSample("hero").ok, true); return p; };
const uidOf = (p, name) => [...p.modules, ...p.available].find((m) => p.nameOf(m) === name).uid;
const camera = (p) => JSON.stringify([p.measurements, p.preview, p.measurementSource]);

test("the prepared example: Lode mini on the sample figure, three wraps under Can attach", () => {
  const p = fresh();
  const r = p.loadSample("hero");
  assert.equal(r.ok, true);
  assert.equal(r.message, NOTES.afterCreate);
  assert.deepEqual(p.modules.map((m) => p.nameOf(m)), ["Lode bodice", "Lode mini base"]);
  assert.deepEqual(p.available.map((m) => p.nameOf(m)), ["Lode wrap", "Lode wrap, deep", "Lode wrap, right hip"]);
  assert.equal(p.getState().look.name, "Lode");
  assert.deepEqual(p.status(), { mode: STATUS.sample, body: STATUS.sampleFigure, text: "Prepared example · Sample figure", sample: true });
  assert.equal(p.sample.active, true);
  // the bodice and the base are one-faced, in silver duchess; the wraps reverse silver/graphite
  assert.deepEqual(p.modules.map((m) => m.reversible), [false, false]);
  assert.deepEqual(p.available.map((m) => m.reversible), [true, true, true]);
  assert.equal(p.modules[0].faces.side1.finish, "duchess");
  assert.equal(p.available[0].faces.side1.finish, "lame");
  assert.equal(p.previewDrafts()[0].faces.side1.finish, "duchess", "the stage gets the finish");
  assert.equal(p.loadSample("nope").ok, false);
  // a design of the visitor's own ends the prepared example; so does a ready-made look
  p.usePreset(p.presets[0].id);
  assert.equal(p.sample.active, false);
  assert.equal(p.status().text, "Your design · Sample figure");
  assert.equal(p.status({ provider: false }).text, STATUS.needsProvider);
  assert.equal(p.available.length, 0);
});

test("attach, reverse, swap, remove and undo all go through page.assemble, keep uids and never move the figure", () => {
  const p = sample();
  const cam = camera(p);
  const [bodice, base] = p.modules.map((m) => m.uid);
  const wrap = uidOf(p, "Lode wrap");
  let r = p.assemble({ do: "attach", piece: wrap });
  assert.equal(r.ok, true);
  assert.equal(r.kind, "styling");
  assert.deepEqual(r.changed, [wrap]);
  assert.equal(r.message, NOTES.afterAttachSimplified, "no prepared drape yet: the simplified line");
  assert.deepEqual(p.modules.map((m) => m.uid), [bodice, base, wrap]);
  assert.ok(p.derived.worn.includes(2), "the wrap is drawn on the figure");
  assert.deepEqual(p.previewDrafts().map((d) => d.uid), [bodice, base, wrap]);
  // a stage that draws the prepared drape gets the full attach line
  p.renderingOf = (uid) => (uid === wrap ? "prepared" : null);
  p.assemble({ do: "undo" });
  assert.equal(p.assemble({ do: "attach", piece: "Lode wrap" }).message, NOTES.afterAttach);
  p.renderingOf = null;

  r = p.assemble({ do: "reverse", piece: "Lode wrap" });
  assert.equal(r.message, NOTES.firstReverse);
  assert.equal(p.modules[2].faceOut, "side2");
  assert.equal(p.previewDrafts()[2].faceOut, "side2");
  assert.deepEqual(p.modules.slice(0, 2).map((m) => m.faceOut), ["side1", "side1"], "other pieces keep their faces");
  assert.equal(p.assemble({ do: "reverse", piece: wrap }).message, NOTES.reverse.silver);
  assert.equal(p.assemble({ do: "reverse", piece: 2 }).message, NOTES.reverse.graphite);
  r = p.assemble({ do: "reverse", piece: "Lode bodice" });
  assert.equal(r.ok, false);
  assert.equal(r.reason, NOTES.oneFace);

  const deep = uidOf(p, "Lode wrap, deep");
  r = p.assemble({ do: "swap", piece: wrap, with: deep });
  assert.equal(r.ok, true);
  assert.deepEqual(p.modules.map((m) => m.uid), [bodice, base, deep], "swapped at the same place");
  assert.ok(p.available.some((m) => m.uid === wrap && m.faceOut === "side2"), "the swapped-out wrap keeps its face");

  r = p.assemble({ do: "remove", piece: deep });
  assert.equal(r.message, NOTES.remove);
  assert.deepEqual(p.modules.map((m) => m.uid), [bodice, base]);

  // undo walks back through remove and swap, one assembly action at a time
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(p.modules.map((m) => m.uid), [bodice, base, deep]);
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(p.modules.map((m) => m.uid), [bodice, base, wrap]);
  assert.equal(p.modules[2].faceOut, "side2");
  assert.equal(camera(p), cam, "measurements, preview and figure never change");
});

test("remove then attach restores the identical module", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Lode wrap" });
  p.assemble({ do: "reverse", piece: "Lode wrap" });
  const before = structuredClone(p.modules[2]);
  p.assemble({ do: "remove", piece: "Lode wrap" });
  p.assemble({ do: "attach", piece: before.uid });
  assert.deepEqual(p.modules[2], before);
});

test("all seven refusal codes, in order, with their words; a refusal changes nothing", () => {
  const p = sample();
  const v = p.version;
  const snap = JSON.stringify([p.modules, p.available]);
  // side: the right-hip wrap on a left-hip mini
  let r = p.assemble({ do: "attach", piece: "Lode wrap, right hip" });
  assert.deepEqual([r.ok, r.code, r.reason], [false, "side", "This wrap gathers on the wearer's right hip; your mini's wrap zip runs to the left hip."]);
  assert.deepEqual(r.changed, []);
  assert.equal(p.version, v);
  assert.equal(JSON.stringify([p.modules, p.available]), snap);
  // occupied
  p.assemble({ do: "attach", piece: "Lode wrap" });
  r = p.assemble({ do: "attach", piece: "Lode wrap, deep" });
  assert.deepEqual([r.code, r.reason], ["occupied", "A wrap is already on. Swap it, or remove it first."]);

  const wrap = p.available.find((m) => m.pieceId === "lode-wrap-deep");
  const base = p.modules[1];
  const bodice = p.modules[0];
  const check = (piece, modules, ctx) => canAttach(piece, modules, ctx);
  // slot: no skirt base
  r = check(wrap, [bodice]);
  assert.deepEqual([r.code, r.reason], ["slot", "The wrap zips onto a skirt base. Add the Lode mini base first."]);
  // missing-join: a skirt base with no wrap zip
  r = check(wrap, [bodice, { ...base, uid: "plain", cut: {} }]);
  assert.deepEqual([r.code, r.reason], ["missing-join", "This skirt base has no wrap zip, so the wrap has nothing to zip onto."]);
  // band: a wrap cut for band C on a band A mini
  r = check({ ...wrap, band: "C" }, [bodice, base], { bandOf: () => "A" });
  assert.equal(r.code, "band");
  assert.equal(r.reason, "This wrap fits a different wrap zip: cut for band C (120 cm); your mini's is band A (101 cm).");
  // renderer: a wrap with a skirt length on
  r = check(wrap, [bodice, base, { uid: "len", kind: "skirt-length" }]);
  assert.deepEqual([r.code, r.reason], ["renderer", "The Studio can't show the wrap over a skirt length yet. Wear one at a time."]);
  // place: trouser legs on a skirt base
  r = check({ uid: "legs", kind: "trouser-leg" }, [bodice, base]);
  assert.deepEqual([r.code, r.reason], ["place", "Trouser legs zip onto a shorts base, not a skirt base."]);
  // the order: a band C right-hip wrap on a band A left-hip mini fails on side before band
  assert.equal(check({ ...wrap, band: "C", cut: { gather: { side: "right" } } }, [bodice, base], { bandOf: () => "A" }).code, "side");
  assert.deepEqual(CODES, ["slot", "missing-join", "side", "band", "occupied", "renderer", "place"]);
  assert.equal(REFUSE["missing-join"], "This skirt base has no wrap zip, so the wrap has nothing to zip onto.");
  // the same band refusal through page.assemble
  const q = p.available.find((m) => m.pieceId === "lode-wrap-deep");
  p.assemble({ do: "remove", piece: "Lode wrap" });
  p.available = p.available.map((m) => (m.uid === q.uid ? { ...m, band: "C" } : m));
  r = p.assemble({ do: "attach", piece: q.uid });
  assert.deepEqual([r.ok, r.code], [false, "band"]);
});

test("page.assemble refuses unknown verbs, fields and pieces in plain words; with is read from the input", () => {
  const p = sample();
  assert.equal(p.assemble(null).ok, false);
  assert.equal(p.assemble({ do: "fly" }).field, "do");
  assert.equal(p.assemble({ do: "reverse", piece: "Lode wrap", with: "x" }).field, "with");
  assert.equal(p.assemble({ do: "undo", piece: 1 }).field, "piece");
  assert.equal(p.assemble({ do: "undo" }).ok, false, "nothing to undo yet");
  assert.match(p.assemble({ do: "remove", piece: "no such" }).reason, /no piece "no such"/);
  assert.match(p.assemble({ do: "attach", piece: "Lode bodice" }).reason, /already on/);
  assert.equal(p.assemble({ do: "swap", piece: "Lode mini base", with: "Lode wrap" }).field, "with");
  assert.deepEqual(VERB_FIELDS.swap, ["piece", "with"]);
});

test("piecesInLook: rows with faces, joins, Can attach with reasons, only the actions a piece has, and the wrap's design edits", () => {
  const p = sample();
  let rows = p.piecesInLook();
  assert.deepEqual(rows.map((r) => [r.name, r.faceOutName, r.reversible]), [["Lode bodice", "Silver face", false], ["Lode mini base", "Silver face", false]]);
  assert.equal(rows[0].detail, "One shoulder, covered on the wearer's right. Clean neckline.");
  assert.deepEqual(rows[1].hardware.map((h) => h.name), ["Vein clasp"]);
  assert.ok(!rows[0].actions.includes("reverse"), "a one-faced piece has no Reverse");
  assert.ok(rows[1].actions.includes("attach"));
  const zip = rows[1].joins.find((j) => j.id === "wrap-zip");
  assert.deepEqual([zip.label, zip.where, zip.attachedTo], ["Wrap zip", "Curved seam to the wearer's left hip", null]);
  assert.deepEqual(rows[1].canAttachHere.map((c) => [c.name, c.ok, c.code || null]), [["Lode wrap", true, null], ["Lode wrap, deep", true, null], ["Lode wrap, right hip", false, "side"]]);
  p.assemble({ do: "attach", piece: "Lode wrap" });
  rows = p.piecesInLook();
  const w = rows[2];
  assert.equal(rows[1].joins.find((j) => j.id === "wrap-zip").attachedTo, w.uid);
  assert.deepEqual(w.actions, ["swap", "reverse", "remove"]);
  assert.deepEqual(w.edits.map((e) => [e.id, e.label, e.group, e.value, e.options.map((o) => o.label)]), [
    ["gather", "Gather at", "design", "left", ["Wearer-left", "Wearer-right"]],
    ["fullness", "Fullness", "design", "shallow", ["Shallow", "Deep"]],
  ]);
  assert.equal(w.rendering, "simplified");
  assert.deepEqual(w.canSwapWith.map((c) => [c.name, c.ok]), [["Lode wrap, deep", true], ["Lode wrap, right hip", false]]);
  p.assemble({ do: "reverse", piece: w.uid });
  assert.equal(p.piecesInLook()[2].faceOutName, "Graphite face");
  const st = p.getState();
  assert.equal(st.assembly.pieces.length, 3);
  assert.deepEqual(st.assembly.available.map((a) => a.name), ["Lode wrap, deep", "Lode wrap, right hip"]);
  assert.equal(st.assembly.canUndo, true);
  assert.equal(st.assembly.status.text, "Prepared example · Sample figure");
  assert.equal(st.outfit.modules[2].faceOut, "side2");
});

test("the wrap's design edits make a new look version and keep the pieces' identity; undo never undoes them", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Lode wrap" });
  const uids = p.modules.map((m) => m.uid);
  const looksBefore = p.looks.length;
  let r = p.editPiece("Lode wrap", "gather", "right");
  assert.equal(r.ok, true);
  assert.equal(r.message, NOTES.gatherMoved("right"));
  assert.deepEqual(p.modules.map((m) => m.uid), uids, "the same pieces, recut");
  assert.equal(p.modules[2].cut.gather.side, "right");
  assert.equal(p.modules[1].cut.wrapZip, "right", "the mini's wrap zip mirrors with it");
  assert.equal(p.looks.length, looksBefore + 1);
  assert.equal(p.assemblyUndo.length, 0, "a design edit starts the assembly undo again");
  // the right-hip wrap on the shelf now fits, the left ones don't
  assert.deepEqual(p.availableRows().map((a) => [a.name, a.ok]), [["Lode wrap, deep", false], ["Lode wrap, right hip", false]]);
  assert.equal(p.availableRows()[1].code, "occupied");
  r = p.editPiece("Lode wrap", "fullness", "deep");
  assert.equal(r.ok, true);
  assert.equal(p.modules[2].cut.gather.fullness, "deep");
  r = p.editPiece("Lode wrap", "fullness", "deep");
  assert.deepEqual([r.ok, r.reason], [false, NOTES.deepest]);
  assert.equal(p.editPiece("Lode bodice", "gather", "left").ok, false);
  assert.equal(p.editPiece("Lode wrap", "gather", "up").field, "value");
});

test("setPreview({face}) still turns every reversible piece, and leaves one-faced pieces alone", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Lode wrap" });
  const r = p.setPreview({ face: "side2" });
  assert.equal(r.preview.face, "side2");
  assert.deepEqual(p.modules.map((m) => m.faceOut), ["side1", "side1", "side2"]);
  // on a ready-made look every piece is reversible
  p.usePreset(p.presets[0].id);
  p.setPreview({ face: "side2" });
  assert.ok(p.modules.every((m) => m.faceOut === "side2"));
  assert.equal(p.setPreview({ shot: "closeup" }).preview.shot, "closeup");
  assert.equal(p.setPreview({ shot: "sky" }).field, "shot");
});

test("a design not cut for the wrap: a wrap without a wrap-zip base is listed, never drawn; a skirt length and a wrap are never drawn together", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Lode wrap" });
  const mods = [...p.modules, { uid: "len", kind: "skirt-length", options: { length: "midi", shape: "a-line" }, source: null, faces: null }];
  const r = p.compute({ modules: mods });
  assert.equal(r.ok, true);
  assert.ok(!r.derived.worn.includes(2), "the wrap is not drawn over a skirt length");
});

test("the sample brief check and the walkthrough skeleton", () => {
  assert.equal(briefEdited(SAMPLE_BRIEF, SAMPLE_BRIEF), false);
  assert.equal(briefEdited(`${SAMPLE_BRIEF} Please.`, SAMPLE_BRIEF), false, "a word added is not an edit");
  assert.equal(briefEdited("A black linen day dress with a square neck", SAMPLE_BRIEF), true);
  assert.equal(briefEdited("", SAMPLE_BRIEF), true);
  const p = sample();
  assert.equal(p.sample.brief, SAMPLE_BRIEF);
  assert.equal(p.sample.isEdited(SAMPLE_BRIEF.toUpperCase()), false);
  const s = createSample(p, {});
  const before = JSON.stringify(p.modules);
  // 3B filled the matcher (sample-walkthrough.test.mjs): a sentence it does not know still gets the help text
  const out = s.say("tell me a joke");
  assert.deepEqual(out, { handled: false, reply: SAMPLE.help, steps: [] });
  assert.equal(SAMPLE.help, "In the prepared example I can: attach, reverse or remove the wrap, move the gather, deepen the folds, make it black. To design freely, connect a provider.");
  assert.equal(JSON.stringify(p.modules), before, "an unknown sentence changes nothing");
});
