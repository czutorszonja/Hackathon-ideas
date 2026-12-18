// A Remnant Room fabric chosen for a piece stays through every later design edit (retirement
// verifier, round 4): the design spec's looks keep palette colours only, so before this fix any edit
// that rebuilt the look's pieces from the design (a length, a sleeve, the assistant's make_design, a
// look put back from the history) quietly gave the piece the nearest palette crepe instead. The
// chosen fabric and colour, its width, metres, price and shop line now survive every design edit,
// save, reload and "Your looks"; a deliberate change of cloth (set_cloth, or a design that recolours
// that face) still replaces it; palette-only looks are exactly as they were.
// Run from the repository root: node --test "studio/tests/fabric-keeps.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { StubDocument } from "./stub_document.mjs";
import { StubOption } from "./stub_option.mjs";

globalThis.document = StubDocument.fromHtml(await readFile(new URL("../index.html", import.meta.url), "utf8"), "http://127.0.0.1:8080/");
globalThis.Option = StubOption;
globalThis.CSS = { escape: String };
class NeverIntersects { observe() {} disconnect() {} }
globalThis.IntersectionObserver = NeverIntersects;
globalThis.window = { IntersectionObserver: NeverIntersects };
const { SiteActions } = await import("../site-actions.js");
const { StudioPage } = await import("../js/app.js");
const { ReferenceStore } = await import("../js/references.js");
const { createSample } = await import("../js/sample-walkthrough.js");
delete globalThis.window;

const memoryStore = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const newPage = (store = memoryStore()) => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [store] });

const RUST = { fabric: "viscose-challis", colour: "rust" };
const VELVET = { fabric: "cotton-velvet", colour: "emerald" };
/** The shop cloth of a piece as getState gives it ({side1:{fabric, colour}, side2:...}). */
const clothOf = (page, uid) => page.getState().outfit.modules[page.modules.findIndex((m) => m.uid === uid)].cloth;
/** The same for the first piece of a kind (a look put back from the history has new piece ids). */
const clothOfKind = (page, kind) => page.getState().outfit.modules[page.modules.findIndex((m) => m.kind === kind)].cloth;
/** The fabric lines for a piece: [side, fabric, colour, metres, widthCm, priceGBP]. */
const linesOf = (page, fabric) => page.getState().fabric.perFace.filter((f) => f.fabric === fabric).map((f) => [f.side, f.fabric, f.colour, f.metres, f.widthCm, f.priceGBP]);
/** A design edit as the assistant makes it (make_design), on the look on the stage. */
const edit = (page, scope, patches, note = "An edit.") => SiteActions.tools(page).make_design.execute({ mode: "edit", scope, design: JSON.stringify({ note, patches }) });
/** The index in the look of the piece with this uid (make_design patches index the look's pieces). */
const lookIndex = (page, uid) => page.currentLook().outfitIndex.indexOf(page.modules.findIndex((m) => m.uid === uid));

/** The capsule's prepared example with the Tee in rust viscose challis, emerald velvet inside. */
function velvetTee() {
  const page = newPage();
  assert.equal(page.loadSample("capsule").ok, true);
  const r = SiteActions.tools(page).set_cloth.execute({ index: 0, side1: RUST, side2: VELVET });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  return page;
}

test("the opening look's fabric survives an assistant design edit to another piece (the bug)", () => {
  const page = newPage();
  assert.equal(page.setCloth(0, { side1: RUST, side2: VELVET }).ok, true);
  const before = linesOf(page, "viscose-challis").concat(linesOf(page, "cotton-velvet"));
  assert.equal(before.length, 2);
  // the mini gets box pleats: a silhouette edit rebuilds the look's pieces from the design
  const r = edit(page, "silhouette", [{ index: 1, cut: { pleats: { style: "box" } } }], "Box pleats.");
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.level, "silhouette");
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET }, "the Tee is still rust viscose, emerald velvet inside");
  assert.deepEqual(linesOf(page, "viscose-challis").concat(linesOf(page, "cotton-velvet")), before, "the same widths, metres and prices");
  // and an edit to the piece itself: its fabric stays when the edit leaves its faces alone
  const own = edit(page, "silhouette", [{ index: 0, cut: { neck: { style: "v" } } }], "V neck.");
  assert.equal(own.ok, true, own.reason);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
});

test("a length change keeps the fabric: a Standard option on a designed piece, and a proportion edit", () => {
  const page = velvetTee();
  assert.equal(page.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  assert.equal(SiteActions.tools(page).set_cloth.execute({ index: 2, side1: { fabric: "cotton-poplin", colour: "navy" } }).ok, true);
  const sleeve = page.modules.findIndex((m) => m.uid === "n-sleeves");
  // the option path (change_outfit update {index, options})
  const r = SiteActions.tools(page).change_outfit.execute({ do: "update", index: sleeve, options: { length: "elbow" } });
  assert.equal(r.ok, true, r.reason);
  assert.equal(page.modules[sleeve].cut.sleeve.length, "elbow");
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  assert.deepEqual(clothOf(page, "n-sleeves").side1, { fabric: "cotton-poplin", colour: "navy" });
  // the design path: the sleeves back to the wrist, as the assistant edits a length
  const d = edit(page, "silhouette", [{ index: lookIndex(page, "n-sleeves"), cut: { sleeve: { length: "wrist" } } }], "Long sleeves again.");
  assert.equal(d.ok, true, d.reason);
  assert.equal(page.modules.find((m) => m.uid === "n-sleeves").cut.sleeve.length, "wrist");
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  assert.deepEqual(clothOf(page, "n-sleeves").side1, { fabric: "cotton-poplin", colour: "navy" });
  // the prepared walkthrough's own length change (make it a midi) keeps it too
  const ex = createSample(page);
  assert.ok(ex.say("make it a midi").steps.every((x) => x.ok));
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
});

test("a sleeve zipped on, then the look edited, keeps the Tee's fabric", () => {
  const page = velvetTee();
  const lines = linesOf(page, "viscose-challis");
  assert.equal(page.assemble({ do: "attach", piece: "n-elbow" }).ok, true);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  const d = edit(page, "silhouette", [{ index: lookIndex(page, "n-elbow"), cut: { sleeve: { length: "wrist" } } }], "Longer sleeves.");
  assert.equal(d.ok, true, d.reason);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  assert.deepEqual(linesOf(page, "viscose-challis").map((x) => x.slice(0, 3)), lines.map((x) => x.slice(0, 3)));
  assert.equal(linesOf(page, "viscose-challis")[0][4], 140, "laid at the shop's 140 cm");
  // a colour edit to another piece leaves it as well
  const c = edit(page, "colour", [{ index: lookIndex(page, "n-mini"), faces: { side1: { colour: "caramel" } } }], "Camel mini.");
  assert.equal(c.ok, true, c.reason);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: RUST, side2: VELVET });
  assert.equal(page.modules.find((m) => m.uid === "n-mini").faces.side1.colour, "caramel");
});

test("a look put back from the history comes back in its fabric", () => {
  const page = velvetTee();
  const withFabric = page.lookId;
  const d = edit(page, "silhouette", [{ index: lookIndex(page, "n-tee"), faces: { side1: { colour: "pearl" } }, cut: { neck: { style: "v" } } }], "Pearl V neck.");
  assert.equal(d.ok, true, d.reason);
  assert.notEqual(page.lookId, withFabric);
  assert.deepEqual(clothOf(page, "n-tee").side1, { fabric: "wool-crepe", colour: "pearl" }, "the design recoloured side 1: its fabric goes");
  assert.deepEqual(clothOf(page, "n-tee").side2, VELVET, "side 2, which the design left alone, stays velvet");
  assert.equal(page.selectLook(withFabric).ok, true);
  assert.deepEqual(clothOfKind(page, "bodice"), { side1: RUST, side2: VELVET });
});

test("save, reload and reopen from Your looks keep the fabric, and a later edit keeps it too", () => {
  const store = memoryStore();
  const a = newPage(store);
  assert.equal(a.loadSample("capsule").ok, true);
  assert.equal(a.setCloth(0, { side1: RUST, side2: VELVET }).ok, true);
  const lines = linesOf(a, "viscose-challis");
  assert.equal(a.assemble({ do: "save", name: "Rust tee" }).ok, true);
  // the tab snapshot (reload)
  const snap = JSON.parse(JSON.stringify(a.snapshot()));
  const b = newPage(store);
  assert.equal(b.restore(snap).ok, true);
  assert.deepEqual(clothOf(b, "n-tee"), { side1: RUST, side2: VELVET });
  assert.deepEqual(linesOf(b, "viscose-challis"), lines);
  const e = edit(b, "silhouette", [{ index: 1, cut: { pleats: { style: "box" } } }], "Box pleats.");
  assert.equal(e.ok, true, e.reason);
  assert.deepEqual(clothOf(b, "n-tee"), { side1: RUST, side2: VELVET });
  // the look from before the edit, restored from the snapshot's history, still has its fabric
  const c = newPage(store);
  assert.equal(c.restore(JSON.parse(JSON.stringify(b.snapshot()))).ok, true);
  assert.equal(c.selectLook(snap.lookId).ok, true);
  assert.deepEqual(clothOfKind(c, "bodice"), { side1: RUST, side2: VELVET });
  // Your looks, in a new page: opened, then edited
  const d = newPage(store);
  const r = d.assemble({ do: "open", name: "Rust tee" });
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(clothOf(d, "n-tee"), { side1: RUST, side2: VELVET });
  assert.deepEqual(linesOf(d, "viscose-challis"), lines);
  assert.equal(d.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  const e2 = edit(d, "silhouette", [{ index: lookIndex(d, "n-sleeves"), cut: { sleeve: { length: "elbow" } } }], "Elbow sleeves.");
  assert.equal(e2.ok, true, e2.reason);
  assert.deepEqual(clothOf(d, "n-tee"), { side1: RUST, side2: VELVET });
  // saved again after the edit, and opened once more
  assert.equal(d.assemble({ do: "save", name: "Rust tee elbow" }).ok, true);
  const f = newPage(store);
  assert.equal(f.assemble({ do: "open", name: "Rust tee elbow" }).ok, true);
  assert.deepEqual(clothOf(f, "n-tee"), { side1: RUST, side2: VELVET });
  assert.equal(f.modules.find((m) => m.uid === "n-sleeves").cut.sleeve.length, "elbow");
});

test("a deliberate change of cloth still wins: set_cloth, the palette, reset, and a design that recolours the face", () => {
  const page = velvetTee();
  // another fabric
  assert.equal(SiteActions.tools(page).set_cloth.execute({ index: 0, side1: { fabric: "cotton-poplin", colour: "navy" } }).ok, true);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: { fabric: "cotton-poplin", colour: "navy" }, side2: VELVET });
  // a later edit keeps the new one, never the old one
  assert.equal(edit(page, "silhouette", [{ index: 1, cut: { pleats: { style: "box" } } }], "Box pleats.").ok, true);
  assert.deepEqual(clothOf(page, "n-tee"), { side1: { fabric: "cotton-poplin", colour: "navy" }, side2: VELVET });
  // a studio colour: the fabric goes, and stays gone after an edit
  assert.equal(page.setCloth(0, { side2: { colour: "caramel" } }).ok, true);
  assert.deepEqual(clothOf(page, "n-tee").side2, { fabric: "wool-crepe", colour: "camel" });
  assert.equal(edit(page, "silhouette", [{ index: 1, cut: { pleats: { style: "none" } } }], "Plain mini.").ok, true);
  assert.deepEqual(clothOf(page, "n-tee").side2, { fabric: "wool-crepe", colour: "camel" });
  // a design that names the palette colour the face already shows changes nothing you can see: the
  // fabric stays (the cloth itself changes through set_cloth); another colour is the design's
  const shown = page.currentLook().look.pieces[lookIndex(page, "n-tee")].faces.side1.colour;
  const same = edit(page, "colour", [{ index: lookIndex(page, "n-tee"), faces: { side1: { colour: shown } } }], "The same colour.");
  assert.equal(same.ok, true, same.reason);
  assert.equal(page.modules.find((m) => m.uid === "n-tee").faces.side1.fabric, "cotton-poplin");
  const other = edit(page, "colour", [{ index: lookIndex(page, "n-tee"), faces: { side1: { colour: shown === "oxblood" ? "pearl" : "oxblood" } } }], "Another colour.");
  assert.equal(other.ok, true, other.reason);
  assert.equal(page.modules.find((m) => m.uid === "n-tee").faces.side1.fabric, undefined, "a face the design recolours is the design's");
  assert.deepEqual(clothOf(page, "n-tee").side2, { fabric: "wool-crepe", colour: "camel" });
  // reset puts the piece back on the studio's cloth
  const p2 = velvetTee();
  assert.equal(SiteActions.tools(p2).set_cloth.execute({ index: 0, reset: true }).ok, true);
  assert.equal(clothOf(p2, "n-tee").side1.fabric, "wool-crepe");
});

test("palette-only looks are as they were: the opening look's 2.8 m and GBP 78.40, and no shop cloth on any look", () => {
  const page = newPage();
  const f = page.getState().fabric;
  assert.equal(f.totalMetres, 2.8);
  assert.equal(f.totalPriceGBP, 78.4);
  const faces = page.modules.map((m) => m.faces);
  const r = edit(page, "silhouette", [{ index: 1, cut: { pleats: { style: "box" } } }], "Box pleats.");
  assert.equal(r.ok, true, r.reason);
  assert.deepEqual(page.modules.map((m) => m.faces), faces, "the palette faces exactly as before");
  assert.ok(page.looks.every((l) => !("cloth" in l)), "a palette look carries no shop cloth");
  assert.ok(page.getState().fabric.perFace.every((x) => !x.fabric || x.fabric === "wool-crepe" || x.fabric === "oxblood-crepe"));
  // and the opening look again, untouched
  const again = newPage().getState().fabric;
  assert.deepEqual([again.totalMetres, again.totalPriceGBP], [2.8, 78.4]);
});
