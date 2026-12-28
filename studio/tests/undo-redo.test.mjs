// Undo and Redo (founder, 28 Dec 2026): back until there is nowhere left to go, and forward the same way, over every
// change on the mannequin, whoever made it: designs and their edits, colours, embroidery, pieces, looks, sizes.
import test from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { MAX_UNDO, STEPS } from "../js/assembly.js";
import { ASSEMBLY } from "../js/copy.js";
import { SiteActions } from "../site-actions.js";
import { ReferenceStore } from "../js/references.js";
import { understand } from "../js/understand.js";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const BRIEF = { concept: "A quiet dress.", silhouette: "Close to the hip.", front: "Square.", back: "Square.", construction: "Seams.", fabric: "Crepe.", not: "Loud.", borrowed: [] };
const dress = (name, silhouette, colour) => JSON.stringify({ name, brief: BRIEF, note: `${name}, in one colour.`, pieces: [
  { kind: "bodice", cut: { body: { length: "waist" }, neck: { style: "square" } }, faces: { side1: { print: "plain", colour, finish: "matte" } } },
  { kind: "skirt-base", cut: {}, faces: { side1: { print: "plain", colour, finish: "matte" } } },
  { kind: "skirt-length", cut: { skirt: { silhouette, length: "midi" } }, faces: { side1: { print: "plain", colour, finish: "matte" } } }] });
const fresh = () => { const p = new StudioPage({ references: new ReferenceStore({ storage: null }) }); p.startBare(); return p; };
/** What the visitor sees: the pieces with their cut and colours, and the size they are in. */
const seen = (p) => JSON.stringify([p.modules.map((m) => [m.uid, m.kind, m.cut, m.options, m.faces, m.faceOut]), p.faces, p.lookId, p.measurements, p.fit, p.body && p.body.uk]);
/** A visit of every kind of change; the moments it went through. */
function visit(p) {
  const at = [seen(p)], did = (r, what) => { assert.equal(r.ok, true, `${what}: ${r.reason}`); at.push(seen(p)); };
  did(p.makeDesign({ mode: "create", scope: "new", design: dress("First", "a-line", "caramel") }), "a design");
  did(p.makeDesign({ mode: "edit", scope: "silhouette", design: JSON.stringify({ note: "Fuller.", patches: [{ index: 2, cut: { skirt: { silhouette: "circle" } } }] }) }), "an edit of its cut");
  did(p.makeDesign({ mode: "edit", scope: "colour", design: JSON.stringify({ note: "Oxblood.", patches: [{ index: 0, faces: { side1: { colour: "oxblood" } } }] }) }), "an edit of its colour");
  did(p.decorate(null, { decor: [{ work: "embroidery", motif: "vine", place: "all-over", colour: "gold" }] }), "embroidery");
  did(p.assemble({ do: "reverse", piece: 0 }), "a piece turned");
  did(p.assemble({ do: "remove", piece: 2 }), "a piece off");
  did(p.describeBody({ uk: 16 }), "a size");
  did(p.makeDesign({ mode: "create", scope: "new", design: dress("Second", "pencil", "black") }), "another design");
  return at;
}

test("undo goes back over every kind of change to the very first, and redo forward again to the last", () => {
  const p = fresh(), at = visit(p);
  assert.equal(p.assemblyUndo.length, at.length - 1, "one step for each change");
  for (let round = 0; round < 2; round++) {
    for (let i = at.length - 2; i >= 0; i--) { const r = p.assemble({ do: "undo" }); assert.equal(r.ok, true, r.reason); assert.equal(seen(p), at[i], `back to moment ${i}`); assert.equal(p.getState().assembly.canRedo, true); }
    assert.equal(p.getState().assembly.canUndo, false);
    const v = p.version, none = p.assemble({ do: "undo" }); assert.deepEqual([none.ok, p.version], [false, v]); assert.match(none.reason, /nothing more to undo/);
    for (let i = 1; i < at.length; i++) { const r = p.assemble({ do: "redo" }); assert.equal(r.ok, true, r.reason); assert.equal(seen(p), at[i], `forward to moment ${i}`); }
    assert.equal(p.getState().assembly.canRedo, false);
    assert.match(p.assemble({ do: "redo" }).reason, /nothing to redo/);
  }
});

test("a new change ends what redo could bring back; a change that alters nothing does not", () => {
  const p = fresh(); visit(p);
  p.assemble({ do: "undo" }); p.assemble({ do: "undo" });
  const here = seen(p);
  assert.equal(p.setMeasurements({ ...p.measurements }, { source: p.measurementSource, body: p.body }).ok, true);
  assert.equal(seen(p), here); assert.equal(p.assemblyRedo.length, 2, "the same size again is no change");
  assert.equal(p.setFabric({ widthCm: 140 }).ok !== false, true); assert.equal(p.assemblyRedo.length, 2, "nor is how wide the fabric on the roll is");
  assert.equal(p.assemble({ do: "reverse", piece: 0 }).ok, true);
  assert.equal(p.assemblyRedo.length, 0); assert.equal(p.getState().assembly.canRedo, false);
});

test("what one request changed goes back and forward together: from the buttons, and from the assistant", () => {
  const p = fresh(), tools = SiteActions.tools(p), start = seen(p);
  p.request = "run-1";
  p.makeDesign({ mode: "create", scope: "new", design: dress("One", "a-line", "caramel") });
  p.assemble({ do: "reverse", piece: 0 }); p.assemble({ do: "reverse", piece: 1 });
  const one = seen(p);
  p.request = "run-2"; p.assemble({ do: "remove", piece: 2 });
  p.request = null; const two = seen(p);
  assert.equal(p.undoRequest().ok, true); assert.equal(seen(p), one);
  const back = p.undoRequest(); assert.equal(seen(p), start); assert.equal(back.message, ASSEMBLY.undoRequest(3));
  const fwd = tools.change_outfit.execute({ do: "redo" }); assert.equal(fwd.ok, true); assert.equal(seen(p), one); assert.equal(fwd.message, ASSEMBLY.redoRequest(3));
  assert.equal(tools.change_outfit.execute({ do: "redo" }).ok, true); assert.equal(seen(p), two);
  assert.equal(tools.change_outfit.execute({ do: "undo" }).ok, true); assert.equal(seen(p), one);
  assert.equal(tools.change_outfit.execute({ do: "redo", piece: "0" }).ok, false, "redo takes nothing with it");
});

test("both ways survive a reload, and a full history stays far inside what a tab can keep", () => {
  const p = fresh(), at = visit(p);
  p.assemble({ do: "undo" }); p.assemble({ do: "undo" }); p.assemble({ do: "undo" });
  const saved = JSON.stringify(p.snapshot()), q = fresh();
  q.restore(JSON.parse(saved));
  assert.deepEqual([q.assemblyUndo.length, q.assemblyRedo.length], [p.assemblyUndo.length, 3]);
  for (let i = at.length - 3; i < at.length; i++) { assert.equal(q.assemble({ do: "redo" }).ok, true); assert.equal(seen(q), at[i], `forward to moment ${i} after a reload`); }
  while (q.assemble({ do: "undo" }).ok) { /* all the way */ }
  assert.equal(seen(q), at[0]);
  // a long visit
  for (let i = 0; i < MAX_UNDO + 20; i++) p.assemble({ do: "reverse", piece: i % 2 });
  assert.equal(p.assemblyUndo.length, MAX_UNDO);
  const size = JSON.stringify(p.snapshot()).length;
  assert.ok(size < 1_000_000, `${size} characters`);
});

test("a snapshot from before Redo still opens, and one that was tampered with loses only the steps that do not pass", () => {
  const p = fresh(); visit(p); const snap = JSON.parse(JSON.stringify(p.snapshot()));
  const old = { ...snap, assemblyUndo: [{ op: "reverse", uid: null, before: { modules: snap.modules, available: snap.available } }] }; delete old.assemblyRedo; delete old.stepPieces;
  const q = fresh(); q.restore(old); assert.equal(q.assemblyUndo.length, 1); assert.equal(q.assemble({ do: "undo" }).ok, true);
  const bad = structuredClone(snap); bad.assemblyUndo[3].op = "nonsense"; bad.assemblyUndo[4].before.modules = [99999];
  const r = fresh(); r.restore(bad); assert.equal(r.assemblyUndo.length, snap.assemblyUndo.length - 5, "the steps after the broken ones are kept");
  assert.equal(r.modules.length, p.modules.length);
  for (const op of STEPS) { assert.ok(ASSEMBLY.undoWhat[op], `undo says what ${op} was`); assert.ok(ASSEMBLY.redoWhat[op], `redo says what ${op} was`); }
});

test("a design that dropped out of the last few looks comes back whole", () => {
  const p = fresh(); const names = [];
  for (let i = 0; i < 12; i++) { names.push(`Look ${i}`); assert.equal(p.makeDesign({ mode: "create", scope: "new", design: dress(`Look ${i}`, i % 2 ? "pencil" : "circle", "caramel") }).ok, true); }
  for (let i = 11; i >= 0; i--) { assert.equal(p.looks.find((l) => l.id === p.lookId).name, names[i]); assert.equal(p.assemble({ do: "undo" }).ok, true); }
  assert.equal(p.modules.length, 0);
});

test("without an AI key: redo, and several steps at once, in a visitor's own words", async () => {
  for (const t of ["redo", "redo that", "go forward", "step forwards", "undo the undo", "please redo it"]) assert.equal(understand(t)[0].do, "redo", t);
  for (const t of ["undo", "undo that", "go back", "oops"]) assert.equal(understand(t)[0].do, "undo", t);
  const chat = new NoKeyChat(), looks = [];
  for (const t of ["design me a green dress", "make it navy", "add gold embroidery all over"]) { await chat.say(t); looks.push(seen(chat.page)); }
  assert.match((await chat.say("undo the last two changes")).reply, /Two changes back/); assert.equal(seen(chat.page), looks[0]);
  await chat.say("redo"); assert.equal(seen(chat.page), looks[1]);
  await chat.say("redo"); assert.equal(seen(chat.page), looks[2]);
  assert.match((await chat.say("redo")).reply, /nothing to redo/);
});
