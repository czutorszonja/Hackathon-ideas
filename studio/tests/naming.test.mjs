// The capsule's naming rule (scratch/hero/capsule/BUILD-CAPSULE.md §1.5, C2C): copy.js lookName.
// A top worn with a lower is a dress, playsuit or jumpsuit only when every worn piece shows the same
// face colour; otherwise it is "Top + lower", the same garment row worn as separates. Plus the
// counter ("N of 12 pieces worn · M of 47 found") and the label on the live page.
// Run from the repository root: node --test studio/tests/naming.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { lookName, COUNTER, APART } from "../js/copy.js";
import * as C from "../js/capsule.js";
import { StudioPage } from "../js/app.js";
import { ReferenceStore } from "../js/references.js";

const w = (uid, face = "side1") => ({ uid, face });
const name = (...worn) => lookName(worn).label;

test("the opening look: a Pearl crew top over an Ink mini is Tee + mini (separates: the colours differ)", () => {
  const r = lookName([w("n-tee"), w("n-mini")]);
  assert.deepEqual(r, { label: "Tee + mini", cell: { top: 0, lower: 0 }, matched: false });
});

test("all-Ink long sleeves + mini + midi is the Long-sleeve midi dress", () => {
  const r = lookName([w("n-tee", "side2"), w("n-sleeves", "side2"), w("n-mini"), w("n-midi")]);
  assert.equal(r.label, "Long-sleeve midi dress");
  assert.equal(r.matched, true);
  assert.deepEqual(r.cell, { top: 1, lower: 2 });
});

test("one reversed piece drops the dress back to separates, in the same garment row", () => {
  const dress = [w("n-tee", "side2"), w("n-sleeves", "side2"), w("n-mini"), w("n-midi")];
  const base = lookName(dress);
  for (let i = 0; i < dress.length; i++) {
    const turned = dress.map((x, j) => (j === i ? { ...x, face: x.face === "side2" ? "side1" : "side2" } : x));
    const r = lookName(turned);
    assert.equal(r.label, "Long-sleeve top + midi skirt", `${dress[i].uid} turned`);
    assert.equal(r.matched, false);
    assert.deepEqual(r.cell, base.cell, "the same cell: not counted again");
  }
  // the sleeves alone turned back to Pearl
  assert.equal(name(w("n-tee", "side2"), w("n-sleeves"), w("n-mini"), w("n-midi")), "Long-sleeve top + midi skirt");
});

test("the waistcoat: Waistcoat for every one-piece (dresses, playsuits, jumpsuits); Camel matches", () => {
  assert.equal(name(w("n-waistcoat"), w("n-shorts", "side2"), w("n-wide", "side2")), "Waistcoat wide-leg jumpsuit");
  assert.equal(name(w("n-waistcoat"), w("n-shorts", "side2")), "Waistcoat playsuit");
  assert.equal(name(w("n-waistcoat"), w("n-shorts", "side2"), w("n-bermuda", "side2")), "Waistcoat bermuda playsuit");
  assert.equal(name(w("n-waistcoat"), w("n-shorts", "side2"), w("n-trouser", "side2")), "Waistcoat jumpsuit");
  assert.equal(name(w("n-waistcoat"), w("n-mini", "side2"), w("n-knee", "side2")), "Waistcoat pencil dress");
  assert.equal(name(w("n-waistcoat"), w("n-mini", "side2")), "Waistcoat mini dress");
  // the Oxblood reverse never matches a lower: separates
  assert.equal(name(w("n-waistcoat", "side2"), w("n-mini"), w("n-knee")), "Waistcoat + pencil skirt");
  assert.equal(name(w("n-waistcoat"), w("n-shorts"), w("n-wide")), "Waistcoat + wide-leg trousers");
});

test("every sleeve word, alone, as separates and in one piece", () => {
  const SLEEVES = { "n-sleeves": ["Long-sleeve top", "Long-sleeve"], "n-elbow": ["Elbow-sleeve top", "Elbow-sleeve"], "n-bell": ["Bell-sleeve top", "Bell-sleeve"] };
  for (const [uid, [top, one]] of Object.entries(SLEEVES)) {
    assert.equal(name(w("n-tee"), w(uid)), top, `${uid} alone`);
    assert.equal(name(w("n-tee"), w(uid), w("n-shorts"), w("n-bermuda")), `${top} + bermudas`);
    assert.equal(name(w("n-tee", "side2"), w(uid, "side2"), w("n-mini")), `${one} mini dress`);
    assert.equal(name(w("n-tee", "side2"), w(uid, "side2"), w("n-shorts"), w("n-trouser")), `${one} jumpsuit`);
    assert.equal(name(w("n-tee", "side2"), w(uid, "side2"), w("n-shorts"), w("n-wide")), `${one} wide-leg jumpsuit`);
  }
  assert.equal(name(w("n-tee")), "Tee");
  assert.equal(name(w("n-tee", "side2"), w("n-mini")), "Tee mini dress");
  assert.equal(name(w("n-tee", "side2"), w("n-shorts")), "Tee playsuit");
});

test("every lower word of §1.5, alone and as separates", () => {
  const LOWERS = [
    [["n-mini"], "Mini skirt", "mini"], [["n-mini", "n-knee"], "Pencil skirt", "pencil skirt"], [["n-mini", "n-midi"], "A-line midi skirt", "midi skirt"],
    [["n-shorts"], "Shorts", "shorts"], [["n-shorts", "n-bermuda"], "Bermudas", "bermudas"], [["n-shorts", "n-trouser"], "Slim trousers", "slim trousers"],
    [["n-shorts", "n-wide"], "Wide-leg trousers", "wide-leg trousers"],
  ];
  for (const [uids, alone, sep] of LOWERS) {
    assert.equal(name(...uids.map((u) => w(u))), alone);
    assert.equal(name(w("n-tee"), ...uids.map((u) => w(u))), `Tee + ${sep}`);
  }
});

test("all 47 garments have a name, the 35 one-colour cells are dresses, playsuits or jumpsuits, and no two cells share one", () => {
  const labels = C.CAPSULE_GARMENTS.map((g) => lookName(g.pieces.map((u) => w(u))).label);
  assert.equal(labels.length, 47);
  assert.ok(labels.every((l) => typeof l === "string" && l.length > 2));
  const cells = [];
  for (let t = 0; t < C.TOP_STATES.length; t++) for (let l = 0; l < C.LOWER_STATES.length; l++) cells.push(C.gridName(t, l));
  assert.equal(cells.length, 35);
  assert.equal(new Set(cells).size, 35);
  assert.ok(cells.every((c) => /(dress|playsuit|jumpsuit)$/.test(c)), cells.join(", "));
});

test("not a capsule garment: a stranger's piece, sleeves without the crew top, nothing worn", () => {
  assert.equal(lookName([w("n-tee"), w("p-other")]).label, null);
  assert.equal(lookName([w("n-sleeves"), w("n-mini")]).label, null);
  assert.equal(lookName([w("n-mini"), w("n-knee"), w("n-midi")]).label, null);
  assert.equal(lookName([]).label, "");
  // the page's modules read the same ({uid, faceOut})
  assert.equal(lookName([{ uid: "n-tee", faceOut: "side2" }, { uid: "n-mini", faceOut: "side1" }]).label, "Tee mini dress");
});

test("the counter and the Pieces apart words", () => {
  assert.equal(COUNTER.line({ worn: 2, found: 1, pieces: 12, garments: 47 }), "2 of 12 pieces worn · 1 of 47 found");
  assert.match(COUNTER.headline, /^A few pieces\. Endless.outfits\.$/, "the home page's promise, without a count");
  assert.equal(APART.label(4), "4 pieces");
  assert.equal(APART.label(1), "1 piece");
  assert.equal(APART.tag("Wide legs", "Ink"), "Wide legs · Ink");
});

test("the live page: the label follows each step of the demo, the counter counts each set found once", () => {
  const p = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  const label = () => p.getState().assembly.garment.label;
  assert.equal(p.loadSample("capsule").ok, true);
  assert.equal(label(), "Tee + mini");
  assert.deepEqual(p.counter(), { worn: 2, found: 1, pieces: 12, garments: 47 });
  assert.equal(p.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  assert.equal(label(), "Long-sleeve top + mini");
  assert.equal(p.assemble({ do: "attach", piece: "n-midi" }).ok, true);
  assert.equal(label(), "Long-sleeve top + midi skirt");
  p.assemble({ do: "reverse", piece: "n-tee" });
  assert.equal(label(), "Long-sleeve top + midi skirt", "one piece turned is not enough");
  p.assemble({ do: "reverse", piece: "n-sleeves" });
  assert.equal(label(), "Long-sleeve midi dress");
  assert.equal(p.getState().assembly.garment.matched, true);
  assert.equal(p.getState().look.name, "Long-sleeve midi dress", "the look card's name follows");
  assert.deepEqual(p.counter(), { worn: 4, found: 3, pieces: 12, garments: 47 }, "reversing finds no new garment");
  p.assemble({ do: "remove", piece: "n-mini" });
  p.assemble({ do: "attach", piece: "n-shorts" });
  p.assemble({ do: "attach", piece: "n-trouser" });
  assert.equal(label(), "Long-sleeve jumpsuit");
  p.assemble({ do: "remove", piece: "n-trouser" });
  const r = p.assemble({ do: "attach", piece: "n-wide" });
  assert.equal(r.message, "Same shorts, new legs. Wide legs zipped on.");
  assert.equal(label(), "Long-sleeve wide-leg jumpsuit");
  // found: Tee + mini, + long sleeves, + midi, the long-sleeve top alone (the mini came off), + shorts,
  // + slim legs, + wide legs (the shorts without legs were already found)
  assert.equal(p.counter().found, 7);
  p.assemble({ do: "undo" });
  p.assemble({ do: "undo" });
  assert.equal(p.counter().found, 7, "going back finds nothing new");
  // a ready-made look that is not the capsule: no garment label
  const id = p.presets.find((x) => !C.lookById(x.id));
  if (id) { p.usePreset(id.id); assert.equal(label(), null); }
});

test("a worn piece may carry the colour its out face has now (a recoloured face counts)", () => {
  assert.equal(name(w("n-tee"), w("n-mini")), "Tee + mini");
  assert.equal(name({ uid: "n-tee", face: "side1", colour: "black" }, w("n-mini")), "Tee mini dress");
  assert.equal(name({ uid: "n-tee", face: "side1", colour: "black" }, { uid: "n-mini", face: "side1", colour: "caramel" }), "Tee + mini");
});
