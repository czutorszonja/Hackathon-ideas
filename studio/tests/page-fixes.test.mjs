// Page rules from the fourth review: a refused fit changes nothing and a fit that lets
// set-aside pieces be drafted brings them back; ready-made outfits clear the set-aside list
// in one change; a scan with a limb figure out of range is still used; an empty cloth
// choice is refused; the page works out the fabric once; copy beyond band F is honest;
// Start again and Forget my scan; the privacy fact matches the storage.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage, _internals } from "../js/app.js";
import { STARTER_MEASUREMENTS } from "../js/config.js";

const BEYOND_F = { bust: 140, waist: 122, hip: 150, hipDepth: 22, height: 170 };

test("a refused fit changes nothing and says why", () => {
  const page = new StudioPage();
  page.setMeasurements({ bust: 100, waist: 80, hip: 108, upperArm: 46 });
  const before = page.getState();
  const r = page.setFitMode({ mode: "measure" });
  assert.equal(r.ok, false);
  assert.match(r.reason, /sleeve join/);
  const after = page.getState();
  assert.equal(after.version, before.version);
  assert.deepEqual(after.fit, before.fit);
  assert.equal(after.fit.mode, "band");
});

test("beyond band F: band F brings the set-aside pieces back, and the notes promise nothing they can't keep", () => {
  const page = new StudioPage();
  const r = page.setMeasurements(BEYOND_F);
  assert.equal(page.modules.length, 0);
  assert.equal(page.setAside.length, 4);
  // plural agreement in the note
  assert.match(r.note, /They go back in by themselves once your measurements let them be drafted\./);
  // short: one sentence per reason, no doubled brackets, and the one-off offer said once
  assert.ok(r.note.length < 520, `${r.note.length}: ${r.note}`);
  assert.doesNotMatch(r.note, /\) \(/);
  assert.doesNotMatch(r.note, /so far/);
  assert.match(r.note, /your upper arm \(44\.4 cm, estimated from your bust — measure it to be sure\) needs a sleeve join of at least [\d.]+ cm to move freely, more than band F's 50 cm\./);
  assert.equal(r.note.match(/one-off/g).length, 1);
  assert.match(r.note, /drafted\. For a one-off piece, contact SZUGAR\.$/);
  // the full reasons stay in the result, for the assistant, with a small letter after the piece's name
  assert.match(r.setAside[0].reason, /^Bodice: your upper arm \(44\.4 cm, estimated/);
  assert.doesNotMatch(r.note, /by itself once your measurements let it be drafted\.$/);
  for (const g of Object.values(page.getState().fit.groups)) {
    assert.doesNotMatch(g.note, /Choose made to measure\. So/);
    assert.match(g.note, /larger than band F/);
  }
  let seen = null;
  const off = page.onChange((p) => { seen = p.getState().outfit; });
  const f = page.setFitMode({ mode: "band", band: "F" });
  off();
  assert.equal(f.ok, true);
  assert.equal(page.modules.length, 4);
  assert.deepEqual(f.putBack, ["Bodice (square neck)", "Sleeves (elbow, puff)", "Skirt base", "Skirt length (midi, A-line)"]);
  // band F is smaller than this body: back in the outfit, but tight (adjusters only take in)
  assert.match(f.note, /are back in your outfit: they can be drafted in band F, but they will be tight\.$/);
  assert.deepEqual(seen.setAside, [], "listeners see the set-aside list already cleared");
  for (const g of Object.values(f.fit.groups)) {
    assert.match(g.note, /it will be tight\. No band is larger than F\.$/);
    assert.doesNotMatch(g.note, /Made to measure fits/);
  }
});

test("pieces back in a band that fits say so without 'tight'", () => {
  const page = new StudioPage();
  page.setMeasurements({ hip: 150, waist: 122 });
  assert.ok(page.setAside.length > 0);
  const back = page.setMeasurements({ hip: 98, waist: 72 });
  assert.doesNotMatch(back.note, /tight/);
});

test("one piece back reads in the singular", () => {
  const page = new StudioPage();
  page.usePreset("travel-trousers");
  page.removeModule(1);
  const r = page.setMeasurements({ hip: 150, waist: 122 });
  assert.match(r.note, /It goes back in by itself once your measurements let it be drafted\./);
  const back = page.setMeasurements({ hip: 98, waist: 72 });
  assert.equal(back.note, "Shorts base is back in your outfit: it can be drafted for these measurements.");
});

test("a ready-made outfit clears the set-aside list in the same change", () => {
  const page = new StudioPage();
  page.setFitMode({ mode: "measure" });
  page.setMeasurements({ upperArm: 50 }); // too big for any sleeve join made to measure
  assert.deepEqual(page.setAside.map((x) => x.module.kind), ["bodice", "sleeve"]);
  const seen = [];
  page.onChange((p) => seen.push(p.getState().outfit.setAside.length));
  const r = page.usePreset("travel-trousers");
  assert.equal(r.ok, true);
  assert.deepEqual(r.outfit.setAside, []);
  assert.deepEqual(seen, [0], "one change, and it already has no set-aside pieces");
});

test("a scan with an arm or leg figure out of range is used, and says which figure was left out", () => {
  const page = new StudioPage();
  page.holdScanResult({ ok: true, confidence: "check", notes: [], warnings: [], measurements: {
    bust: 94, waist: 74, hip: 100, hipDepth: 20, height: 166, upperArm: 75, thigh: 56, armLength: 59, waistHeight: 102, hipHeight: 82,
  } });
  const r = page.useScanMeasurements();
  assert.equal(r.ok, true);
  assert.equal(page.measurements.bust, 94);
  assert.equal(page.measurements.thigh, 56);
  assert.equal(page.measurements.upperArm, undefined, "a typical proportion is used instead");
  assert.deepEqual(r.leftOut, ["upperArm"]);
  assert.match(r.note, /Left out of your scan: upper arm \(75 cm; the studio drafts for 18 to 60 cm\)\. A typical proportion is used instead/);
  // a body figure the studio needs still refuses the scan
  page.holdScanResult({ ok: true, confidence: "poor", notes: [], warnings: [], measurements: { bust: 250, waist: 74, hip: 100, hipDepth: 20, height: 166 } });
  assert.equal(page.useScanMeasurements().ok, false);
});

test("a cloth change that names nothing is refused, so a piece never quietly gets its own cloth", () => {
  const page = new StudioPage();
  const v = page.version;
  for (const faces of [{}, { side1: {} }, { side1: {}, side2: {} }]) {
    const r = page.setFaces(1, faces);
    assert.equal(r.ok, false, JSON.stringify(faces));
    assert.equal(r.field, "faces");
    assert.equal(page.setFaces(null, faces).ok, false);
  }
  assert.equal(page.modules[1].faces, null);
  assert.equal(page.version, v);
  assert.equal(page.setFaces(1, { side2: { colour: "sage" } }).ok, true);
  assert.equal(page.modules[1].faces.side2.colour, "sage");
});

test("the page works out the outfit's fabric once per change, and the same lay's offcuts once", () => {
  const page = new StudioPage();
  const r = page.compute({ measurements: { ...page.measurements, bust: 93 } });
  assert.equal(r.ok, true);
  assert.equal(r.derived.outfit.fabric, null, "draftOutfit's own whole-outfit lay is skipped");
  assert.ok(r.derived.fabric.totalMetres > 0);
  const { leftoverStats } = _internals;
  const hits = leftoverStats.hits;
  const again = page.compute({ measurements: { ...page.measurements, bust: 93 } });
  assert.ok(leftoverStats.hits > hits, "the offcuts of an unchanged lay come from the cache");
  assert.deepEqual(again.derived.fabric.leftovers, r.derived.fabric.leftovers);
});

test("an empty outfit still names the fit, never an empty band list", () => {
  const page = new StudioPage();
  for (let i = page.modules.length - 1; i >= 0; i--) page.removeModule(i);
  const st = page.getState();
  assert.equal(st.outfit.empty, true);
  assert.equal(st.fit.band, "B");
  assert.equal(st.fabric.estimate, null);
});

test("Start again goes back to how the page opens; Forget my scan forgets the scan and keeps the measurements", () => {
  const page = new StudioPage();
  page.usePreset("travel-trousers");
  page.setFaces(null, { side1: { print: "stripe" } });
  page.setFabric({ widthCm: 112 });
  page.holdScanResult({ ok: true, confidence: "good", notes: [], warnings: [], mesh: { positions: new Float32Array(9) }, measurements: { bust: 96, waist: 76, hip: 102, hipDepth: 20, height: 168, waistHeight: 104, hipHeight: 84 } });
  page.useScanMeasurements();
  assert.equal(page.getState().preview.bodySource, "your scan");
  const f = page.forgetScan();
  assert.equal(f.ok, true);
  assert.equal(f.scan.status, "none");
  assert.equal(f.preview.bodySource, "mannequin from your measurements");
  assert.equal(page.measurements.bust, 96, "the measurements stay");
  assert.equal(page.snapshot().scan, null);
  const r = page.reset();
  assert.equal(r.ok, true);
  assert.deepEqual(page.measurements, STARTER_MEASUREMENTS);
  assert.equal(r.measurementSource, "starter");
  assert.deepEqual(r.outfit.modules.map((m) => m.kind), ["bodice", "sleeve", "skirt-base", "skirt-length"]);
  assert.equal(r.faces.studioCloth.choice.side1.print, "poppy");
  assert.equal(r.fabric.widthCm, 150);
  assert.deepEqual(r.outfit.setAside, []);
});

test("the privacy fact says where a used scan file is kept and how it goes", () => {
  const { privacy } = new StudioPage().getState().pageFacts;
  assert.match(privacy, /kept in this browser tab only \(sessionStorage\), until the tab is closed/);
  assert.match(privacy, /A scan file they use stays on this device \(IndexedDB, never uploaded\)/);
  assert.match(privacy, /Forget my scan or Start again deletes it/);
});
