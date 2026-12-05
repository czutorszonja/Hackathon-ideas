// Saved looks and the tab snapshot (BUILD C6, PLAN §5.1): save writes localStorage
// "szugar.saved.v1" (at most 12, falling back to sessionStorage, every access in try/catch) and
// never a photo; a reload (a new page restored from the keep snapshot) keeps the shelf, faces and
// undo stack; open restores the uids, what is attached, each face out and the cut edits, checking
// every piece again.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";
import { SAVED_KEY, MAX_SAVED, readSaved, writeSaved, savedModule } from "../js/assembly.js";
import { saveState, loadState, withoutImages, assemblyPart } from "../js/keep.js";
import { SAMPLE_NOTES } from "../js/copy.js";
import { CAPSULE_LOOKS } from "../js/capsule.js";

function memoryStorage() {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}
const throwing = { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); }, removeItem() { throw new Error("blocked"); } };
const PHOTO = `data:image/jpeg;base64,${Buffer.from("photo").toString("base64")}`;
const page = (stores, refs = new ReferenceStore({ storage: null })) => new StudioPage({ references: refs, savedStores: stores });

/** The capsule sample with long sleeves zipped on and reversed, and a knee length recut to midi (a cut edit). */
function styled(stores) {
  const p = page(stores);
  p.loadSample("capsule");
  p.assemble({ do: "attach", piece: "Knee length" });
  const r = p.makeDesign({ mode: "edit", scope: "proportion", design: JSON.stringify({ note: "Longer.", patches: [{ index: 2, cut: { skirt: { length: "midi" } } }] }) });
  assert.equal(r.ok, true, r.reason);
  p.assemble({ do: "attach", piece: "Long sleeves" });
  p.assemble({ do: "reverse", piece: "Long sleeves" });
  p.setPreview({ shot: "three" });
  return p;
}

test("save, reload from the tab snapshot, open: uids, attachment, faceOut, cut edits and shot come back", () => {
  const local = memoryStorage();
  const a = styled([local]);
  const want = a.modules.map((m) => ({ uid: m.uid, kind: m.kind, faceOut: m.faceOut, cut: m.cut, name: a.nameOf(m) }));
  const r = a.assemble({ do: "save", name: "Weekend" });
  assert.equal(r.ok, true);
  assert.equal(r.message, SAMPLE_NOTES.save);
  assert.ok(local.getItem(SAVED_KEY));

  // the tab snapshot (keep.js) through JSON, into a new page: a reload
  const snap = JSON.parse(JSON.stringify(withoutImages(a.snapshot())));
  const b = page([local]);
  assert.equal(b.restore(snap).ok, true);
  assert.deepEqual(b.modules.map((m) => ({ uid: m.uid, kind: m.kind, faceOut: m.faceOut, cut: m.cut, name: b.nameOf(m) })), want, "the reload keeps everything");
  assert.deepEqual(b.available.map((m) => m.uid), a.available.map((m) => m.uid));
  assert.equal(b.sample.active, true);
  assert.equal(b.preview.shot, "three");
  assert.deepEqual(assemblyPart(snap).pieces.map((x) => x.faceOut), ["side1", "side1", "side1", "side2"]);
  assert.equal(a.modules.find((m) => m.uid === "n-knee").cut.skirt.length, "midi", "the cut edit is in the look");

  // change it, then open the saved look by name (any case) or id
  b.assemble({ do: "remove", piece: "Long sleeves" });
  b.setPreview({ shot: "front" });
  const o = b.assemble({ do: "open", name: "weekend" });
  assert.equal(o.ok, true);
  assert.equal(o.message, "Opened Weekend.");
  assert.deepEqual(b.modules.map((m) => ({ uid: m.uid, kind: m.kind, faceOut: m.faceOut, cut: m.cut, name: b.nameOf(m) })), want);
  assert.ok(b.derived.worn.includes(3), "the sleeves are zipped on again");
  assert.equal(b.preview.shot, "three");
  // the look is named by what is worn (copy.js lookName): Pearl top and sleeves, Ink mini, a Camel length
  assert.equal(b.getState().look.name, "Long-sleeve top + pencil skirt");
  assert.equal(b.assemble({ do: "open", name: r.saved.id }).ok, true);
  // open is an assembly action: undo goes back to before it
  b.assemble({ do: "undo" });
  assert.equal(b.assemble({ do: "undo" }).ok, true);
  assert.equal(b.modules.length, 3);
  assert.match(b.assemble({ do: "open", name: "nothing" }).reason, /no saved look/);
});

test("every capsule look saved and reopened comes back exactly: pieces, faces, zips, name and counter", () => {
  const local = memoryStorage();
  const p = page([local]);
  const sigOf = (pg) => pg.getState().assembly.pieces.map((x) => [x.uid, x.faceOut, JSON.stringify(x.joins), x.shownIn3D, JSON.stringify(pg.modules[x.index].cut ?? null)]);
  const sig = () => sigOf(p);
  const kept = [];
  for (const look of CAPSULE_LOOKS) {
    assert.equal(p.usePreset(look.id).ok, true, look.id);
    assert.deepEqual(p.modules.map((m) => [m.uid, m.faceOut]).sort(), look.wear.map((w) => [w.uid, w.face]).sort(), look.id);
    assert.equal(p.getState().assembly.garment.label, look.name, look.id);
    const r = p.assemble({ do: "save", name: look.id });
    assert.equal(r.ok, true, r.reason);
    kept.push({ id: look.id, name: look.name, sig: sig(), shelf: p.available.map((m) => m.uid).sort() });
  }
  // reopen in another order, in a fresh page reading the same storage (a reload)
  const b = page([local]);
  b.loadSample("capsule");
  const bsig = () => sigOf(b);
  for (const k of [...kept].reverse()) {
    const o = b.assemble({ do: "open", name: k.id });
    assert.equal(o.ok, true, o.reason);
    assert.deepEqual(bsig(), k.sig, `${k.id} reopens exactly`);
    assert.deepEqual(b.available.map((m) => m.uid).sort(), k.shelf, `${k.id}: the same pieces wait on the shelf`);
    assert.equal(b.getState().assembly.garment.label, k.name, `${k.id}: the same name`);
    assert.equal(b.getState().look.name, k.name);
    assert.equal(b.counter().worn, k.sig.length);
  }
});

test("a reopened saved look says Saved look, already in the render the open makes (judge UX U11: it said Ready-made look)", () => {
  const local = memoryStorage();
  const a = page([local]);
  assert.equal(a.usePreset(CAPSULE_LOOKS[1].id).ok, true);
  assert.equal(a.assemble({ do: "save", name: "Mine" }).ok, true);
  const b = page([local]);
  b.loadSample("capsule");
  assert.doesNotMatch(b.status().text, /^Saved look/);
  const seen = [];
  b.onChange(() => seen.push(b.status().text));
  assert.equal(b.assemble({ do: "open", name: "Mine" }).ok, true);
  assert.ok(seen.length > 0, "the open renders");
  assert.equal(seen[seen.length - 1], "Saved look · no AI key needed");
  assert.equal(b.status().saved, "Mine");
  // opening a collection look ends it
  assert.equal(b.usePreset(CAPSULE_LOOKS[0].id).ok, true);
  assert.doesNotMatch(b.status().text, /^Saved look/);
});

test("the undo stack survives a reload", () => {
  const p = page([memoryStorage()]);
  p.loadSample("capsule");
  p.assemble({ do: "attach", piece: "Long sleeves" });
  p.assemble({ do: "reverse", piece: "Long sleeves" });
  const q = page([memoryStorage()]);
  q.restore(JSON.parse(JSON.stringify(p.snapshot())));
  assert.equal(q.assemblyUndo.length, 2);
  assert.equal(q.assemble({ do: "undo" }).ok, true);
  assert.equal(q.modules[2].faceOut, "side1");
  assert.equal(q.assemble({ do: "undo" }).ok, true);
  assert.equal(q.modules.length, 2);
});

test("saved looks never hold a photo, even with photos in the tray", async () => {
  const local = memoryStorage();
  const refs = new ReferenceStore({ storage: memoryStorage() });
  const p = page([local], refs);
  await p.addReference({ dataUrl: PHOTO, w: 10, h: 10, hash: "a".repeat(64) }, { caption: "the neckline", role: "the neckline" });
  p.loadSample("capsule");
  // even a piece that somehow carried a data: URL is cleaned
  p.modules = p.modules.map((m, i) => (i === 0 ? { ...m, name: PHOTO } : m));
  assert.equal(p.assemble({ do: "save", name: "With photos" }).ok, true);
  const raw = local.getItem(SAVED_KEY);
  assert.doesNotMatch(raw, /data:/);
  assert.doesNotMatch(JSON.stringify(withoutImages(p.snapshot())), /data:image/);
  assert.equal(savedModule({ kind: "bodice", name: PHOTO }).name, undefined);
});

test("at most 12 saved looks; the same name replaces; blocked localStorage falls back to sessionStorage; both blocked refuses plainly", () => {
  const local = memoryStorage();
  const p = page([local]);
  p.loadSample("capsule");
  for (let i = 1; i <= MAX_SAVED + 2; i++) assert.equal(p.assemble({ do: "save", name: `Look ${i}` }).ok, true);
  let list = readSaved([local]);
  assert.equal(list.length, MAX_SAVED);
  assert.equal(list[0].name, "Look 3", "the oldest go first");
  p.assemble({ do: "save", name: "Look 14" });
  list = readSaved([local]);
  assert.equal(list.filter((x) => x.name === "Look 14").length, 1);
  assert.equal(p.getState().assembly.saved.length, MAX_SAVED);

  const session = memoryStorage();
  const q = page([throwing, session]);
  q.loadSample("capsule");
  assert.equal(q.assemble({ do: "save", name: "Fallback" }).ok, true);
  assert.equal(readSaved([throwing, session])[0].name, "Fallback");
  assert.equal(q.assemble({ do: "open", name: "Fallback" }).ok, true);

  const none = page([throwing]);
  none.loadSample("capsule");
  const r = none.assemble({ do: "save", name: "Nowhere" });
  assert.equal(r.ok, false);
  assert.match(r.reason, /wouldn't keep the look/);
  assert.equal(none.modules.length, 2, "the look stays on the stage");
  assert.deepEqual(readSaved([throwing]), []);
  assert.equal(writeSaved([{ id: "x" }], []), false);
});

test("open re-checks every piece: a broken saved piece is left out and said", () => {
  const local = memoryStorage();
  const p = page([local]);
  p.loadSample("capsule");
  p.assemble({ do: "attach", piece: "Long sleeves" });
  p.assemble({ do: "save", name: "Edited" });
  const list = readSaved([local]);
  list[0].modules[2].cut = { sleeve: { length: "sideways" } };
  writeSaved(list, [local]);
  const r = p.assemble({ do: "open", name: "Edited" });
  assert.equal(r.ok, true);
  assert.match(r.message, /without Long sleeves/);
  assert.equal(p.modules.length, 2);
});

test("the tab snapshot written by keep.js holds the assembly state, never images", () => {
  const store = memoryStorage();
  const saved = globalThis.window;
  globalThis.window = { sessionStorage: store };
  try {
    const p = styled([memoryStorage()]);
    assert.equal(saveState(p.snapshot()), true);
    const back = loadState();
    assert.equal(back.available.length, 8);
    assert.equal(back.modules[3].faceOut, "side2");
    assert.ok(back.modules.every((m) => typeof m.uid === "string"));
    assert.doesNotMatch(JSON.stringify(back), /data:/);
  } finally {
    if (saved === undefined) delete globalThis.window; else globalThis.window = saved;
  }
});
