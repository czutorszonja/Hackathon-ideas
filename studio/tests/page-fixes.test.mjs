// Page rules from the fourth review: a refused fit changes nothing and a fit that lets
// set-aside pieces be drafted brings them back; ready-made outfits clear the set-aside list
// in one change; a scan with a limb figure out of range is still used; an empty cloth
// choice is refused; the page works out the fabric once; copy beyond band F is honest;
// Start again and Forget my scan; the privacy fact matches the storage.
// The page opens on config.js PRESETS[0], whatever it is: tests that need a particular outfit
// choose it (legacy preset ids stay accepted), and the default is read from config, never pinned.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage, _internals, presetState, presetFaces } from "../js/app.js";
import { STARTER_MEASUREMENTS, PRESETS } from "../js/config.js";

/** A page wearing the legacy four-piece outfit these rules were written against. */
function legacyPage() {
  const page = new StudioPage();
  assert.equal(page.usePreset("cargo-set").ok, true);
  return page;
}

const BEYOND_F = { bust: 140, waist: 122, hip: 150, hipDepth: 22, height: 170 };

test("a refused fit changes nothing and says why", () => {
  const page = legacyPage();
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
  const page = legacyPage();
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
  // no contact route exists, so the note promises none: it says the studio can't draft a one-off
  assert.match(r.note, /drafted\. The studio can't draft a one-off piece yet\.$/);
  assert.doesNotMatch(r.note, /contact/i);
  // the full reasons stay in the result, for the assistant, with a small letter after the piece's name
  assert.match(r.setAside[0].reason, /^Bodice: your upper arm \(44\.4 cm, estimated/);
  assert.doesNotMatch(r.note, /by itself once your measurements let it be drafted\.$/);
  for (const g of Object.values(page.getState().fit.groups)) {
    assert.doesNotMatch(g.note, /Choose made to measure\. So/);
    assert.match(g.note, /larger than band F/);
    // every piece is set aside, so the fit card never says they are drafted made to measure
    assert.doesNotMatch(g.note, /drafted made to measure/);
    assert.match(g.note, /can't be drafted for you yet, so they are set aside\.$/);
    assert.equal(g.draftsNothing, true);
  }
  let seen = null;
  const off = page.onChange((p) => { seen = p.getState().outfit; });
  const f = page.setFitMode({ mode: "band", band: "F" });
  off();
  assert.equal(f.ok, true);
  assert.equal(page.modules.length, 4);
  assert.deepEqual(f.putBack, ["Bodice (high neck)", "Sleeves (wrist, straight)", "Shorts base", "Trouser legs (ankle, balloon)"]);
  // band F is smaller than this body: back in the outfit, but tight (adjusters only take in)
  assert.match(f.note, /are back in your outfit: they can be drafted in band F, but they will be tight\.$/);
  assert.deepEqual(seen.setAside, [], "listeners see the set-aside list already cleared");
  for (const g of Object.values(f.fit.groups)) {
    assert.match(g.note, /it will be tight\. No band is larger than F\.$/);
    assert.doesNotMatch(g.note, /Made to measure fits/);
  }
});

test("pieces back in a band that fits say so without 'tight'", () => {
  const page = legacyPage();
  page.setMeasurements({ hip: 150, waist: 122 });
  assert.ok(page.setAside.length > 0);
  const back = page.setMeasurements({ hip: 98, waist: 72 });
  assert.doesNotMatch(back.note, /tight/);
});

test("one piece back reads in the singular", () => {
  const page = new StudioPage();
  page.usePreset("wide-legs");
  page.removeModule(1);
  const r = page.setMeasurements({ hip: 150, waist: 122 });
  assert.match(r.note, /It goes back in by itself once your measurements let it be drafted\./);
  const back = page.setMeasurements({ hip: 98, waist: 72 });
  assert.equal(back.note, "Shorts base is back in your outfit: it can be drafted for these measurements.");
});

test("a ready-made outfit clears the set-aside list in the same change", () => {
  const page = legacyPage();
  page.setFitMode({ mode: "measure" });
  page.setMeasurements({ upperArm: 50 }); // too big for any sleeve join made to measure
  assert.deepEqual(page.setAside.map((x) => x.module.kind), ["bodice", "sleeve"]);
  const seen = [];
  page.onChange((p) => seen.push(p.getState().outfit.setAside.length));
  const r = page.usePreset("wide-legs");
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
  const page = legacyPage();
  const v = page.version;
  for (const faces of [{}, { side1: {} }, { side1: {}, side2: {} }]) {
    const r = page.setFaces(1, faces);
    assert.equal(r.ok, false, JSON.stringify(faces));
    assert.equal(r.field, "faces");
    assert.equal(page.setFaces(null, faces).ok, false);
  }
  assert.equal(page.modules[1].faces, null);
  assert.equal(page.version, v);
  assert.equal(page.setFaces(1, { side2: { colour: "lilac" } }).ok, true);
  assert.equal(page.modules[1].faces.side2.colour, "lilac");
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
  // the starter body (175/87/65/93): band B for tops, band A for skirts and shorts
  assert.equal(st.fit.band, "B and A");
  assert.equal(st.fabric.estimate, null);
});

test("Start again goes back to how the page opens; Forget my scan forgets the scan and keeps the measurements", () => {
  const page = new StudioPage();
  page.usePreset("wide-legs");
  page.setFaces(null, { side1: { print: "flow" } });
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
  // the opening look is config.js PRESETS[0], through the same path as choosing it
  const opening = presetState(PRESETS[0]);
  assert.deepEqual(r.outfit.modules.map((m) => m.kind), opening.modules.map((m) => m.kind));
  assert.deepEqual(r.faces.studioCloth.choice, presetFaces(PRESETS[0]));
  assert.equal(r.fabric.widthCm, 150);
  assert.deepEqual(r.outfit.setAside, []);
});

test("the privacy fact says where a used scan file is kept and how it goes", () => {
  const { privacy } = new StudioPage().getState().pageFacts;
  assert.match(privacy, /kept in this browser tab \(sessionStorage\), until the tab is closed/);
  assert.match(privacy, /Each chat is also kept in History with its design and size, in this browser only \(localStorage\), until they delete it there\./);
  assert.match(privacy, /A scan file they use stays on this device \(IndexedDB, never uploaded\)/);
  assert.match(privacy, /Forget my scan or Start again deletes it/);
  assert.match(privacy, /Reference photos go only to your AI provider, when you ask for a design from them\./);
});

test("the page opens on PRESETS[0] from config, and the legacy preset ids are still accepted", () => {
  const page = new StudioPage();
  const opening = presetState(PRESETS[0]);
  assert.equal(opening.ok, true, opening.reason);
  assert.deepEqual(page.modules.map((m) => m.kind), opening.modules.map((m) => m.kind));
  assert.deepEqual(page.modules.map((m) => m.options), opening.modules.map((m) => m.options));
  assert.equal(page.lookId, opening.look ? opening.look.id : null);
  for (const id of ["cargo-set", "column", "wide-legs"]) {
    if (!PRESETS.some((p) => p.id === id)) continue;
    const r = page.usePreset(id);
    assert.equal(r.ok, true, `${id}: ${r.reason}`);
  }
});

test("beyond band F with band F chosen: auto and made to measure set pieces aside instead of being refused", () => {
  const page = legacyPage();
  page.setMeasurements(BEYOND_F);
  page.setFitMode({ mode: "band", band: "F" });
  assert.equal(page.modules.length, 4);
  for (const fit of [{ mode: "band", band: "auto" }, { mode: "measure" }]) {
    const r = page.setFitMode(fit);
    assert.equal(r.ok, true, r.reason);
    assert.equal(page.fit.mode, fit.mode);
    assert.equal(page.modules.length, 0);
    assert.equal(page.setAside.length, 4);
    assert.equal(r.setAside.length, 4);
    assert.match(r.note, /^(Your fit follows your measurements again|Made to measure is chosen)\. Bodice \(high neck\) and Sleeves \(wrist, straight\) were taken out of your outfit: /);
    assert.match(r.note, /They go back in by themselves once a fit or new measurements let them be drafted\. The studio can't draft a one-off piece yet\.$/);
    // band F brings them all back again
    const f = page.setFitMode({ mode: "band", band: "F" });
    assert.deepEqual(f.putBack.length, 4);
    assert.equal(page.setAside.length, 0);
  }
  // a body inside the bands: a fit that can't draft the outfit is still refused (nothing changes)
  const inBand = legacyPage();
  inBand.setMeasurements({ bust: 100, waist: 80, hip: 108, upperArm: 46 });
  assert.equal(inBand.setFitMode({ mode: "measure" }).ok, false);
  assert.equal(inBand.modules.length, 4);
});

test("in band F, a piece made to measure can't draft is never offered made to measure", () => {
  const page = legacyPage();
  page.setMeasurements(BEYOND_F);
  page.setFitMode({ mode: "band", band: "F" });
  const said = (st) => st.outfit.modules.flatMap((m) => [m.fitNow.says, ...m.warnings]).join(" | ");
  let st = page.getState();
  assert.doesNotMatch(said(st), /made to measure (will fit|fits|would fit)/i);
  assert.match(said(st), /made to measure can't be drafted for you yet/);
  assert.doesNotMatch(said(st), /contact SZUGAR/);
  // the body-change slider keeps the same honest copy
  page.setPreview({ bodyChangeCm: 4 });
  assert.doesNotMatch(page.getState().outfit.modules.map((m) => m.fitNow.says).join(" "), /made to measure (will fit|fits|would fit)/i);
  // where made to measure can draft the piece (slim arms, hip within the joins), it is still offered
  const near = legacyPage();
  near.setMeasurements({ bust: 138, waist: 117, hip: 140, upperArm: 38, hipDepth: 22, height: 170 });
  near.setFitMode({ mode: "band", band: "F" });
  const bodice = near.getState().outfit.modules.find((m) => m.kind === "bodice");
  assert.match([bodice.fitNow.says, ...bodice.warnings].join(" "), /made to measure (will fit|fits|would fit)/i);
});

test("a failed scan keeps the scan measured before it, and the state names figures to check", () => {
  const page = new StudioPage();
  const good = { ok: true, confidence: "good", figureConfidence: { bust: "good", waist: "good", hip: "good", thigh: "check", bodyRise: "poor" }, notes: [], warnings: [], mesh: { positions: new Float32Array(9) },
    measurements: { bust: 96, waist: 76, hip: 102, hipDepth: 20, height: 168, thigh: 60, bodyRise: 28, waistHeight: 104, hipHeight: 84 } };
  page.holdScanResult(good);
  assert.deepEqual(page.getState().scan.figuresToCheck, ["thigh", "bodyRise"]);
  page.useScanMeasurements();
  page.holdScanResult({ ok: false, reason: "We can’t read .txt file." });
  const st = page.getState();
  assert.equal(st.scan.status, "measured", "the earlier scan stays held, so Forget my scan stays in reach");
  assert.equal(st.scan.measured.bust, 96);
  assert.equal(st.scan.lastScanFailed, "We can’t read .txt file.");
  assert.equal(st.scan.previewUsesScan, true);
  // a scan that works clears the failure
  page.holdScanResult(good);
  assert.equal(page.getState().scan.lastScanFailed, undefined);
  // with no scan before it, a failed scan is just failed
  const fresh = new StudioPage();
  fresh.holdScanResult({ ok: false, reason: "That file is empty." });
  assert.equal(fresh.getState().scan.status, "failed");
  assert.deepEqual(fresh.getState().scan.figuresToCheck, []);
});

test("a design edit that recuts a capsule look keeps every piece's identity, and the reversed sleeves reversed", () => {
  const page = new StudioPage();
  assert.equal(page.loadSample("capsule").ok, true);
  assert.equal(page.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  assert.equal(page.assemble({ do: "attach", piece: "n-knee" }).ok, true);
  assert.equal(page.assemble({ do: "reverse", piece: "n-sleeves" }).ok, true);
  const before = Object.fromEntries(page.modules.map((m) => [m.uid, { name: m.name, pieceId: m.pieceId, origin: m.origin, reversible: m.reversible, faceOut: m.faceOut }]));
  assert.deepEqual(Object.keys(before).sort(), ["n-knee", "n-mini", "n-sleeves", "n-tee"]);
  assert.equal(before["n-sleeves"].faceOut, "side2");
  const lengthIndex = page.modules.findIndex((m) => m.uid === "n-knee");
  const r = page.makeDesign({ mode: "edit", scope: "proportion", design: JSON.stringify({ note: "Longer.", patches: [{ index: lengthIndex, cut: { skirt: { length: "midi" } } }] }) });
  assert.equal(r.ok, true, r.reason);
  assert.equal(page.modules.find((m) => m.kind === "skirt-length").cut.skirt.length, "midi", "the length is recut");
  const after = Object.fromEntries(page.modules.map((m) => [m.uid, { name: m.name, pieceId: m.pieceId, origin: m.origin, reversible: m.reversible, faceOut: m.faceOut }]));
  assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), "the same pieces (uids kept)");
  for (const uid of Object.keys(before)) {
    assert.equal(after[uid].name, before[uid].name, `${uid}: name kept`);
    assert.equal(after[uid].pieceId, before[uid].pieceId, `${uid}: pieceId kept`);
    assert.equal(after[uid].origin, "capsule");
    assert.notEqual(after[uid].reversible, false, `${uid}: still reversible`);
  }
  assert.equal(after["n-sleeves"].faceOut, "side2", "the reversed sleeves keep their Ink face out");
  assert.notEqual(after["n-tee"].faceOut, "side2");
});
