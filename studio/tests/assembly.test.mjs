// Assembly (BUILD C6, PLAN §5.1; BUILD-CAPSULE §1.4): every way a look is worn goes through
// page.assemble, the one rule path the Pieces buttons and the assistant share. On the capsule: the
// prepared example (Tee + mini with the other ten pieces under Can attach), attach long sleeves,
// swap a length, removing the mini takes its length, reverse, undo apart from the design history,
// the refusal codes and their words, the status line and piecesInLook.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { canAttach, attachedTo, baseOf, joinOf, slotOf, CODES, VERBS, briefEdited, VERB_FIELDS } from "../js/assembly.js";
import * as S from "../js/standard.js";
import { REFUSE, SAMPLE, STATUS, ASSEMBLY, SAMPLE_NOTES, JOIN_LABELS, joinWhere, EDITS } from "../js/copy.js";
import { CAPSULE_PIECES, CAPSULE_LOOKS, SAMPLE_BRIEF } from "../js/capsule.js";
import { createSample } from "../js/sample-walkthrough.js";

function memoryStorage() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const fresh = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [memoryStorage()] });
const sample = () => { const p = fresh(); assert.equal(p.loadSample("capsule").ok, true); return p; };
const camera = (p) => JSON.stringify([p.measurements, p.preview, p.measurementSource]);
const uids = (p) => p.modules.map((m) => m.uid);
const faceName = (p, uid) => p.piecesInLook().find((r) => r.uid === uid).faceOutName;
const mod = (p, uid) => [...p.modules, ...p.available].find((m) => m.uid === uid);

test("the prepared example: Tee + mini on the sample figure, the other ten pieces under Can attach", () => {
  const p = fresh();
  const r = p.loadSample("capsule");
  assert.equal(r.ok, true);
  assert.equal(r.kind, "styling");
  assert.equal(r.message, SAMPLE_NOTES.afterCreate);
  assert.deepEqual(r.changed, ["n-tee", "n-mini"]);
  assert.deepEqual(p.modules.map((m) => p.nameOf(m)), ["Crew top", "Mini"]);
  assert.deepEqual(p.available.map((m) => m.uid), CAPSULE_PIECES.map((x) => x.uid).filter((u) => u !== "n-tee" && u !== "n-mini"));
  assert.deepEqual(p.available.map((m) => p.nameOf(m)), ["Waistcoat", "Long sleeves", "Elbow sleeves", "Bell sleeves", "Knee length", "Midi length", "Shorts", "Knee legs", "Slim ankle legs", "Wide legs"]);
  assert.equal(p.getState().look.name, SAMPLE.lookName);
  assert.deepEqual(p.status(), { mode: STATUS.sample, body: STATUS.sampleFigure, text: "Sample look · no AI key needed", sample: true });
  assert.equal(p.sample.active, true);
  // every capsule piece has two faces in matte crepe: the crew top Pearl out, the mini Ink out
  assert.ok([...p.modules, ...p.available].every((m) => m.reversible === true));
  assert.deepEqual(p.modules.map((m) => [m.faces.side1.colour, m.faces.side2.colour]), [["pearl", "black"], ["black", "caramel"]]);
  assert.ok([...p.modules, ...p.available].every((m) => m.faces.side1.finish === "crepe" && m.faces.side2.finish === "crepe"));
  assert.equal(p.previewDrafts()[0].faces.side1.finish, "crepe", "the stage gets the finish");
  assert.equal(p.loadSample("nope").ok, false);
  for (const alias of ["hero", "1", ""]) assert.equal(fresh().loadSample(alias).ok, true, `"${alias}" is an alias of the capsule`);
  // a capsule look keeps the prepared example (it is the same twelve pieces, K9)
  const capsuleIds = new Set(CAPSULE_LOOKS.map((l) => l.id));
  assert.equal(p.presets[0].id, "tee-mini");
  assert.equal(p.usePreset("midi-dress").ok, true);
  assert.equal(p.sample.active, true, "a capsule look stays in the prepared example");
  // a design of the visitor's own ends the prepared example; so does a ready-made look of other pieces
  p.usePreset(p.presets.find((x) => !capsuleIds.has(x.id)).id);
  assert.equal(p.sample.active, false);
  assert.equal(p.status().text, "Your design · Sample figure");
  assert.equal(p.status({ provider: false }).text, STATUS.needsProvider);
  assert.equal(p.available.length, 0);
});

test("attach long sleeves, reverse, swap a length, remove and undo all go through page.assemble, keep uids and never move the figure", () => {
  const p = sample();
  const cam = camera(p);
  let r = p.assemble({ do: "attach", piece: "n-sleeves" });
  assert.equal(r.ok, true);
  assert.equal(r.kind, "styling");
  assert.deepEqual(r.changed, ["n-sleeves"]);
  assert.equal(r.message, ASSEMBLY.attach("Long sleeves", { kind: "sleeve" }));
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves"]);
  assert.ok(p.derived.worn.includes(2), "the sleeves are drawn on the figure");
  assert.deepEqual(p.previewDrafts().map((d) => d.uid), ["n-tee", "n-mini", "n-sleeves"]);
  assert.ok(!p.available.some((m) => m.uid === "n-sleeves"), "it left Can attach");

  // reverse: the first time says so; then each face by name
  r = p.assemble({ do: "reverse", piece: "Long sleeves" });
  assert.equal(r.message, SAMPLE_NOTES.firstReverse);
  assert.equal(r.faceOut, "side2");
  assert.equal(p.modules[2].faceOut, "side2");
  assert.equal(p.previewDrafts()[2].faceOut, "side2");
  assert.deepEqual(p.modules.slice(0, 2).map((m) => m.faceOut), ["side1", "side1"], "other pieces keep their faces");
  r = p.assemble({ do: "reverse", piece: "n-sleeves" });
  assert.equal(r.message, ASSEMBLY.reverse(faceName(p, "n-sleeves")));
  assert.match(r.message, /^Pearl face out\.$/);
  r = p.assemble({ do: "reverse", piece: 2 });
  assert.equal(r.message, ASSEMBLY.reverse(faceName(p, "n-sleeves")));
  assert.equal(p.modules[2].faceOut, "side2");

  // lengthen the skirt, then swap the length at the same zip; the swapped-out length keeps its face
  assert.equal(p.assemble({ do: "attach", piece: "Midi length" }).ok, true);
  assert.equal(p.assemble({ do: "reverse", piece: "Midi length" }).ok, true);
  r = p.assemble({ do: "swap", piece: "n-midi", with: "n-knee" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.changed, ["n-midi", "n-knee"]);
  assert.equal(r.message, ASSEMBLY.swap("Midi length", "Knee length", "skirt-length"));
  assert.equal(r.message, "Same mini, new length. Knee length in place of the midi length, at the same zip.");
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves", "n-knee"], "swapped at the same place");
  assert.ok(p.available.some((m) => m.uid === "n-midi" && m.faceOut === "side2"), "the swapped-out length keeps its face");

  r = p.assemble({ do: "remove", piece: "n-knee" });
  assert.equal(r.message, ASSEMBLY.remove("Knee length", "skirt-length"));
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves"]);

  // undo walks back through remove and swap, one assembly action at a time
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves", "n-knee"]);
  r = p.assemble({ do: "undo" });
  assert.equal(r.message, ASSEMBLY.undo(ASSEMBLY.undoWhat.swap));
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves", "n-midi"]);
  assert.equal(p.modules[3].faceOut, "side2");
  assert.equal(camera(p), cam, "measurements, preview and figure never change");
});

test("removing the mini takes its length to Can attach; undo puts both back as they were", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Midi length" });
  p.assemble({ do: "reverse", piece: "Midi length" });
  const before = structuredClone(p.modules);
  assert.deepEqual(attachedTo(mod(p, "n-mini"), p.modules).map((m) => m.uid), ["n-midi"]);
  const r = p.assemble({ do: "remove", piece: "Mini" });
  assert.equal(r.ok, true);
  assert.deepEqual(r.changed.sort(), ["n-midi", "n-mini"]);
  assert.deepEqual(uids(p), ["n-tee"]);
  assert.ok(["n-mini", "n-midi"].every((u) => p.available.some((m) => m.uid === u)), "both wait under Can attach");
  assert.equal(mod(p, "n-midi").faceOut, "side2", "the length keeps its face");
  // the shorts now fit; a length brings the mini along
  const rows = Object.fromEntries(p.availableRows().map((a) => [a.uid, a]));
  assert.equal(rows["n-shorts"].ok, true);
  assert.deepEqual([rows["n-knee"].ok, rows["n-knee"].code], [true, undefined]);
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(p.modules, before);
  // the crew top takes its sleeves with it the same way
  p.assemble({ do: "attach", piece: "Bell sleeves" });
  assert.deepEqual(p.assemble({ do: "remove", piece: "Crew top" }).changed.sort(), ["n-bell", "n-tee"]);
  assert.deepEqual(uids(p), ["n-mini", "n-midi"]);
});

test("swapping the crew top for the waistcoat takes the sleeves off: the waistcoat has no sleeve zip", () => {
  const p = sample();
  assert.equal(p.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  const r = p.assemble({ do: "swap", piece: "n-tee", with: "n-waistcoat" });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(uids(p), ["n-waistcoat", "n-mini"], "no sleeves left on a top without a sleeve zip");
  assert.ok(p.available.some((m) => m.uid === "n-sleeves") && p.available.some((m) => m.uid === "n-tee"), "the sleeves and the crew top wait under Can attach");
  assert.deepEqual(r.changed, ["n-tee", "n-waistcoat", "n-sleeves"]);
  assert.equal(r.message, `${ASSEMBLY.swap("Crew top", "Waistcoat", "bodice")} ${ASSEMBLY.swapOff("Waistcoat", ["Long sleeves"], "sleeve")}`);
  assert.match(r.message, /Long sleeves came off/);
  // a swap back keeps what the new top can carry, and undo puts the sleeves back on the crew top
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.deepEqual(uids(p), ["n-tee", "n-mini", "n-sleeves"]);
  // a top swapped for one with the same zip keeps its sleeves
  const q = sample();
  assert.equal(q.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  assert.equal(q.assemble({ do: "swap", piece: "n-sleeves", with: "n-elbow" }).ok, true);
  assert.deepEqual(uids(q), ["n-tee", "n-mini", "n-elbow"]);
});

test("remove then attach restores the identical module", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Long sleeves" });
  p.assemble({ do: "reverse", piece: "Long sleeves" });
  const before = structuredClone(p.modules[2]);
  p.assemble({ do: "remove", piece: "Long sleeves" });
  p.assemble({ do: "attach", piece: before.uid });
  assert.deepEqual(p.modules[2], before);
});

test("the refusal codes, in order, with their words; a refusal changes nothing", () => {
  const p = sample();
  const v = p.version;
  p.assemble({ do: "attach", piece: "Long sleeves" });
  const snap = JSON.stringify([p.modules, p.available]);
  const v1 = p.version;
  // occupied: one sleeve pair at a time
  let r = p.assemble({ do: "attach", piece: "Elbow sleeves" });
  assert.deepEqual([r.ok, r.code, r.reason], [false, "occupied", REFUSE.occupied("sleeve", { base: "Crew top", on: "Long sleeves" })]);
  assert.equal(r.reason, "The crew top already has the long sleeves zipped on. Swap them instead.");
  assert.deepEqual(r.changed, []);
  assert.equal(p.version, v1);
  assert.ok(v1 > v);
  assert.equal(JSON.stringify([p.modules, p.available]), snap);
  // one lower at a time: the shorts while the mini is on
  r = p.assemble({ do: "attach", piece: "Shorts" });
  assert.deepEqual([r.code, r.reason], ["occupied", REFUSE.occupied("shorts-base", { on: "Mini" })]);
  assert.equal(r.reason, "The mini is already on. Swap it instead.");
  // place: trouser legs on the mini
  r = p.assemble({ do: "attach", piece: "Wide legs" });
  assert.deepEqual([r.code, r.reason], ["place", REFUSE.place("trouser-leg", "skirt-base")]);
  assert.equal(JSON.stringify([p.modules, p.available]), snap, "no refusal changed anything");

  const tee = mod(p, "n-tee"); const mini = mod(p, "n-mini"); const sleeves = mod(p, "n-sleeves");
  const elbow = mod(p, "n-elbow"); const knee = mod(p, "n-knee"); const shorts = mod(p, "n-shorts");
  const check = (piece, modules, ctx) => canAttach(piece, modules, ctx);
  // slot: sleeves with no top at all
  r = check(elbow, [mini]);
  assert.deepEqual([r.code, r.reason], ["slot", REFUSE.slot("sleeve")]);
  // place: a length on the shorts
  r = check(knee, [tee, shorts]);
  assert.deepEqual([r.code, r.reason], ["place", REFUSE.place("skirt-length", "shorts-base")]);
  // band: sleeves cut for band C on a band A crew top
  r = check({ ...elbow, band: "C" }, [tee, mini], { bandOf: () => "A" });
  assert.equal(r.code, "band");
  assert.equal(r.reason, REFUSE.band({ joinName: S.JOINS.sleeve.name.toLowerCase(), pieceKind: "sleeve", pieceBand: "C", pieceCm: S.joinCircumference("sleeve", "C"), baseBand: "A", baseCm: S.joinCircumference("sleeve", "A"), baseName: "top" }));
  assert.match(r.reason, /band C \(\d+(\.\d+)? cm\); your top's is band A/);
  // the order: a band C sleeve pair over a worn pair fails on band before occupied
  assert.equal(check({ ...elbow, band: "C" }, [tee, mini, sleeves], { bandOf: () => "A" }).code, "band");
  assert.equal(check(elbow, [tee, mini, sleeves]).code, "occupied");
  // a swap leaves the piece it replaces out of the checks
  assert.deepEqual(check(elbow, [tee, mini, sleeves], { replacing: "n-sleeves" }), { ok: true });
  assert.deepEqual(CODES, ["slot", "missing-join", "side", "band", "occupied", "renderer", "place"]);

  // missing-join: the waistcoat has no sleeve zip (the page reads the drafted joins)
  p.assemble({ do: "remove", piece: "Crew top" });
  assert.equal(p.assemble({ do: "attach", piece: "Waistcoat" }).ok, true);
  r = p.assemble({ do: "attach", piece: "Long sleeves" });
  assert.deepEqual([r.ok, r.code, r.reason], [false, "missing-join", REFUSE["missing-join"]]);
  assert.equal(r.reason, "The waistcoat has no sleeve zip. The crew top does.");
  // the same band refusal through page.assemble
  p.assemble({ do: "remove", piece: "Waistcoat" });
  p.assemble({ do: "attach", piece: "Crew top" });
  p.available = p.available.map((m) => (m.uid === "n-bell" ? { ...m, band: "C" } : m));
  p.bandOfModule = () => "A";
  r = p.assemble({ do: "attach", piece: "n-bell" });
  assert.deepEqual([r.ok, r.code], [false, "band"]);
});

test("no capsule piece in any of the twelve states is refused for a side or a renderer", () => {
  const p = sample();
  const all = [...p.modules, ...p.available];
  const byUid = Object.fromEntries(all.map((m) => [m.uid, m]));
  const seen = new Set();
  const tops = [[], ["n-tee"], ["n-tee", "n-sleeves"], ["n-waistcoat"]];
  const lowers = [[], ["n-mini"], ["n-mini", "n-midi"], ["n-shorts"], ["n-shorts", "n-wide"]];
  for (const t of tops) for (const l of lowers) {
    const worn = [...t, ...l].map((u) => byUid[u]);
    for (const q of all.filter((m) => !worn.includes(m))) {
      const r = canAttach(q, worn);
      if (!r.ok) seen.add(r.code);
    }
  }
  assert.ok(!seen.has("side") && !seen.has("renderer"), [...seen].join(", "));
  assert.deepEqual([...seen].sort(), ["occupied", "place", "slot"]);
  // the joins: sleeves at the crew top's cap, lengths at the mini's hem, legs at the shorts
  assert.deepEqual(["sleeve", "skirt-length", "trouser-leg"].map((k) => [baseOf(k), joinOf(k)]), [["bodice", "sleeve"], ["skirt-base", "skirt-length"], ["shorts-base", "trouser-leg"]]);
  assert.deepEqual(["bodice", "skirt-base", "shorts-base"].map(slotOf), ["top", "lower", "lower"]);
  assert.equal(baseOf("wrap-extension"), null, "no fourth join");
  assert.deepEqual(VERBS, ["attach", "remove", "swap", "reverse", "undo", "redo", "save", "open"]);
});

test("page.assemble refuses unknown verbs, fields and pieces in plain words; with is read from the input", () => {
  const p = sample();
  assert.equal(p.assemble(null).ok, false);
  assert.equal(p.assemble({ do: "fly" }).field, "do");
  assert.equal(p.assemble({ do: "reverse", piece: "Mini", with: "x" }).field, "with");
  assert.equal(p.assemble({ do: "undo", piece: 1 }).field, "piece");
  assert.equal(p.assemble({ do: "undo" }).ok, false, "nothing to undo yet");
  assert.match(p.assemble({ do: "remove", piece: "no such" }).reason, /no piece "no such"/);
  assert.match(p.assemble({ do: "attach", piece: "Crew top" }).reason, /already on/);
  assert.equal(p.assemble({ do: "swap", piece: "Mini", with: "Long sleeves" }).field, "with");
  assert.deepEqual(VERB_FIELDS.swap, ["piece", "with"]);
});

test("piecesInLook: rows with faces, joins, Can attach with reasons and only the actions a piece has", () => {
  const p = sample();
  let rows = p.piecesInLook();
  assert.deepEqual(rows.map((r) => [r.name, r.faceOutName, r.reversible]), [["Crew top", "Pearl face", true], ["Mini", faceName(p, "n-mini"), true]]);
  assert.deepEqual(rows.map((r) => r.detail), ["Crew · cap", "Mini · base"]);
  assert.deepEqual(rows[0].joins, [{ id: "sleeve", label: JOIN_LABELS.sleeve, where: joinWhere("sleeve"), attachedTo: null }]);
  assert.deepEqual(rows[1].joins, [{ id: "skirt-length", label: JOIN_LABELS["skirt-length"], where: joinWhere("skirt-length"), attachedTo: null }]);
  assert.deepEqual(rows[0].canAttachHere.map((c) => [c.name, c.ok]), [["Long sleeves", true], ["Elbow sleeves", true], ["Bell sleeves", true]]);
  assert.deepEqual(rows[1].canAttachHere.map((c) => [c.name, c.ok]), [["Knee length", true], ["Midi length", true]]);
  assert.deepEqual(rows[1].canSwapWith.map((c) => [c.name, c.ok]), [["Shorts", true]], "a lower swaps for the other lower");
  assert.deepEqual(rows.map((r) => r.actions), [["attach", "swap", "reverse", "remove"], ["attach", "swap", "reverse", "remove"]]);
  assert.ok(rows.every((r) => r.edits.length === 0), "no capsule piece has a design edit: it changes shape by zipping");
  p.assemble({ do: "attach", piece: "Long sleeves" });
  rows = p.piecesInLook();
  const s = rows[2];
  assert.equal(rows[0].joins[0].attachedTo, "n-sleeves");
  assert.deepEqual(s.joins, [{ id: "sleeve", label: JOIN_LABELS.sleeve, where: joinWhere("sleeve"), attachedTo: "n-tee" }]);
  assert.deepEqual(s.actions, ["swap", "reverse", "remove"]);
  assert.deepEqual(s.canSwapWith.map((c) => [c.name, c.ok]), [["Elbow sleeves", true], ["Bell sleeves", true]]);
  assert.deepEqual(rows[0].canAttachHere.map((c) => [c.name, c.code]), [["Elbow sleeves", "occupied"], ["Bell sleeves", "occupied"]]);
  assert.equal(s.shownIn3D, true);
  p.assemble({ do: "reverse", piece: s.uid });
  assert.equal(p.piecesInLook()[2].faceOutName, faceName(p, "n-sleeves"));
  assert.notEqual(p.piecesInLook()[2].faceOutName, "Pearl face");
  const st = p.getState();
  assert.equal(st.assembly.pieces.length, 3);
  assert.deepEqual(st.assembly.available.map((a) => a.name), ["Waistcoat", "Elbow sleeves", "Bell sleeves", "Knee length", "Midi length", "Shorts", "Knee legs", "Slim ankle legs", "Wide legs"]);
  assert.equal(st.assembly.canUndo, true);
  assert.equal(st.assembly.status.text, "Sample look · no AI key needed");
  assert.equal(st.outfit.modules[2].faceOut, "side2");
  // the waistcoat provides no sleeve join, so it lists none
  p.assemble({ do: "remove", piece: "Crew top" });
  p.assemble({ do: "attach", piece: "Waistcoat" });
  const w = p.piecesInLook().find((r) => r.uid === "n-waistcoat");
  assert.deepEqual(w.joins, []);
  assert.deepEqual(w.canAttachHere, []);
});

test("a colour edit is a design version that keeps every piece's identity; undo and redo step over it like any change; capsule pieces have no cut edits", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Long sleeves" });
  const ids = uids(p);
  const look = p.lookId;
  const looksBefore = p.looks.length;
  const cur = p.currentLook();
  const r = p.makeDesign({ mode: "edit", scope: "colour", design: JSON.stringify({ note: "Camel mini.", patches: [{ index: cur.outfitIndex.indexOf(1), faces: { side1: { colour: "caramel" } } }] }) });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(uids(p), ids, "the same pieces");
  assert.equal(mod(p, "n-mini").faces.side1.colour, "caramel");
  assert.equal(mod(p, "n-tee").faces.side1.colour, "pearl");
  assert.notEqual(p.lookId, look);
  assert.equal(p.looks.length, looksBefore + 1);
  // (founder, 28 Dec: undo goes back until there is nowhere to go back, and forward the same way)
  const edited = p.lookId;
  assert.equal(p.assemblyUndo.length, 2, "the sleeves, then the design edit");
  assert.equal(p.assemble({ do: "undo" }).ok, true);
  assert.equal(p.lookId, look); assert.notEqual(mod(p, "n-mini").faces?.side1?.colour, "caramel");
  assert.equal(p.assemble({ do: "undo" }).ok, true); assert.ok(!uids(p).includes("n-sleeves"));
  assert.equal(p.assemble({ do: "undo" }).ok, false, "nowhere further back");
  assert.equal(p.assemble({ do: "redo" }).ok, true); assert.equal(p.assemble({ do: "redo" }).ok, true);
  assert.equal(p.assemble({ do: "redo" }).ok, false, "nowhere further forward");
  assert.equal(p.lookId, edited); assert.deepEqual(uids(p), ids); assert.equal(mod(p, "n-mini").faces.side1.colour, "caramel");
  // the shelf still fits: the other lengths and sleeves keep their own faces and rules
  assert.deepEqual(p.availableRows().filter((a) => a.kind === "skirt-length").map((a) => [a.name, a.ok]), [["Knee length", true], ["Midi length", true]]);
  let e = p.editPiece("Mini", "length", "midi");
  assert.deepEqual([e.ok, e.reason], [false, EDITS.noEdits]);
  e = p.editPiece("No such", "length", "midi");
  assert.equal(e.ok, false);
  assert.equal(e.field, "piece");
});

test("setPreview({face}) turns every reversible piece: on the capsule that is all of them", () => {
  const p = sample();
  p.assemble({ do: "attach", piece: "Long sleeves" });
  const r = p.setPreview({ face: "side2" });
  assert.equal(r.preview.face, "side2");
  assert.deepEqual(p.modules.map((m) => m.faceOut), ["side2", "side2", "side2"]);
  // on a ready-made look every piece is reversible too
  p.usePreset(p.presets[0].id);
  p.setPreview({ face: "side2" });
  assert.ok(p.modules.every((m) => m.faceOut === "side2"));
  assert.equal(p.setPreview({ shot: "closeup" }).preview.shot, "closeup");
  assert.equal(p.setPreview({ shot: "sky" }).field, "shot");
});

test("a piece with nothing to zip onto is listed, never drawn; two lengths at one zip are never drawn together", () => {
  const p = sample();
  const tee = mod(p, "n-tee"); const mini = mod(p, "n-mini");
  let r = p.compute({ modules: [tee, mod(p, "n-knee")] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.derived.worn, [0], "a length with no mini is not drawn");
  r = p.compute({ modules: [tee, mini, mod(p, "n-knee"), mod(p, "n-midi")] });
  assert.equal(r.ok, true);
  assert.equal(r.derived.worn.filter((i) => i >= 2).length, 1, "one length drawn at the skirt zip");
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
  // a sentence the matcher does not know gets the help text
  const out = s.say("tell me a joke");
  assert.deepEqual(out, { handled: false, reply: SAMPLE.help, steps: [] });
  assert.match(SAMPLE.help, /sleeves/);
  assert.doesNotMatch(SAMPLE.help, /wrap|gather|fold/i);
  assert.equal(JSON.stringify(p.modules), before, "an unknown sentence changes nothing");
});
