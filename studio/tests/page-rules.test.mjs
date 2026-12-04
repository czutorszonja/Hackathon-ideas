// Page rules found in review: the fit report agrees with the 3D body, measurements are
// always saved, scans reach the preview only once used, leftovers count both faces, and
// collective catalogues are read as strictly as the designer shops write them.
// Tests that need a particular outfit choose it with a legacy preset id; the default look is
// config.js PRESETS[0] and is never pinned here.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage, normaliseCatalogue } from "../js/app.js";
import { draftModule } from "../js/garments/index.js";

const fitOf = (page, kind) => page.getState().outfit.modules.find((m) => m.kind === kind).fitNow;

test("gathered cuffs and balloon legs fit the starter body in its own band, as the 3D shows", () => {
  const page = new StudioPage();
  for (const [base, kind, options] of [
    ["bodice", "sleeve", { length: "wrist", shape: "bishop" }],
    ["bodice", "sleeve", { length: "wrist", shape: "puff" }],
    ["shorts-base", "trouser-leg", { length: "knee", shape: "balloon" }],
    ["shorts-base", "trouser-leg", { length: "ankle", shape: "balloon" }],
  ]) {
    page.usePreset("column");
    for (let i = page.modules.length - 1; i >= 0; i--) page.removeModule(i);
    assert.equal(page.addModule({ kind: base }).ok, true);
    assert.equal(page.addModule({ kind, options }).ok, true);
    const fit = fitOf(page, kind);
    assert.equal(fit.status, "fits", `${kind} ${JSON.stringify(options)}: ${fit.says}`);
  }
});

test("a piece loose on one girth is loose, not 'fits'", () => {
  const page = new StudioPage();
  page.usePreset("column");
  assert.equal(page.setMeasurements({ bust: 92, waist: 100, hip: 100 }).ok, true);
  const bodice = fitOf(page, "bodice");
  const skirt = fitOf(page, "skirt-base");
  assert.equal(bodice.status, "loose", bodice.says);
  assert.match(bodice.says, /loose at the bust/);
  assert.equal(skirt.status, "loose", skirt.says);
  assert.match(skirt.says, /loose over the hips/);
});

test("valid measurements are always saved; a base beyond band F is taken out and the note says why", () => {
  const page = new StudioPage();
  page.usePreset("column");
  const r = page.setMeasurements({ bust: 120, waist: 112, hip: 150 });
  assert.equal(r.ok, true);
  assert.equal(page.measurements.hip, 150);
  assert.deepEqual(r.setAside.map((x) => x.name), ["Skirt base", "Skirt length (maxi, straight)"]);
  assert.match(r.note, /^Your measurements are saved\. Skirt base and Skirt length .* were taken out of your outfit: .*beyond band F/);
  assert.deepEqual(page.modules.map((m) => m.kind), ["bodice", "sleeve"]);
  // a bad measurement is still refused, changing nothing
  const bad = page.setMeasurements({ hip: 70, waist: 100 });
  assert.equal(bad.ok, false);
  assert.equal(page.measurements.hip, 150);
});

test("made to measure ignores a band given with it", () => {
  const page = new StudioPage();
  const r = page.setFitMode({ mode: "measure", band: "C" });
  assert.equal(r.ok, true);
  assert.equal(r.fit.mode, "measure");
});

test("leftovers count both faces whether or not the print is one-way", () => {
  const page = new StudioPage();
  const flat = page.getState().fabric.leftovers.areaCm2;
  page.setFabric({ directional: true });
  // a one-way print can't be turned head to tail, so it leaves at least as much offcut;
  // the plain face's offcuts still count (were they dropped, the total would fall to about half)
  const oneWay = page.getState().fabric.leftovers.areaCm2;
  assert.ok(oneWay >= flat && oneWay < 1.5 * flat, `${oneWay} vs ${flat}`);
});

test("a held scan reaches the preview only once used, and a failed scan keeps the one in use", () => {
  const page = new StudioPage();
  const scan = (bust, mesh) => ({ ok: true, confidence: "good", measurements: { bust, waist: 72, hip: 98, hipDepth: 20, height: 165, waistHeight: 102, hipHeight: 82 }, mesh });
  const A = { geometry: "A" }, B = { geometry: "B" };
  page.holdScanResult(scan(90, A));
  page.useScanMeasurements();
  assert.equal(page.scanBody.mesh, A);
  const v = page.version;
  page.holdScanResult(scan(100, B)); // same waist height, not used yet
  assert.equal(page.scanBody.mesh, A, "a held scan is not the body in use");
  assert.equal(page.measurements.bust, 90);
  page.useScanMeasurements();
  assert.equal(page.scanBody.mesh, B);
  assert.ok(page.version > v);
  assert.notEqual(page.scanBody.id, 1, "each used scan gets its own id, whatever its waist height");
  page.holdScanResult({ ok: false, reason: "That file is not a body scan." });
  assert.equal(page.scanBody.mesh, B);
  assert.equal(page.getState().preview.bodySource, "your scan");
});

test("collective catalogues accept whole pounds and stock only, and 3- or 6-digit colours", () => {
  const designer = { id: "pipacs", name: "SZUGAR × Pipacs", url: "http://example.com/" };
  const piece = (bands, colors = ["#abc", "#aabbcc", "#aabbccdd", "#abcd"]) => ({
    id: "p1", name: "P", kind: "skirt-base", options: {},
    faces: { side1: { name: "A", print: "thorn", colors }, side2: { name: "B", print: "plain", colors: ["#123456"] } },
    bands, madeToMeasure: { priceGBP: 12.5, weeks: 2 },
  });
  const n = normaliseCatalogue(designer, { pieces: [piece({ A: { stock: 1, priceGBP: 12.5 }, B: { stock: -1, priceGBP: 10 }, C: { stock: 2, priceGBP: 40 }, D: { stock: 2, priceGBP: 0 } })] });
  // a price of £0 is refused, as the designer shops refuse it
  assert.deepEqual(Object.keys(n.pieces[0].bands), ["C"]);
  // short colours are written out in full, so a swatch can add an alpha to them
  assert.deepEqual(n.pieces[0].faces.side1.colors, ["#aabbcc", "#aabbcc"]);
  assert.equal(n.pieces[0].madeToMeasure, null);
});

test("every module kind treats a missing fit and allowances alike", () => {
  const measurements = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20 };
  for (const kind of ["skirt-base", "bodice", "sleeve"]) {
    const r = draftModule(kind, { measurements });
    assert.equal(r.ok, true, `${kind}: ${r.reason}`);
    assert.equal(r.draft.fitMode, "measure");
    assert.match(r.draft.notes.join(" "), /No fit was chosen, so this is drafted made to measure/);
    assert.equal(draftModule(kind, { measurements, fit: { mode: "band", band: "B" }, allowances: { seamAllowanceCm: 3.5 } }).field, "allowances.seamAllowanceCm");
    assert.equal(draftModule(kind, { measurements, fit: { mode: "band", band: "B" }, allowances: { hemAllowanceCm: 99 } }).field, "allowances.hemAllowanceCm");
  }
});

// ---------- round 3 ----------
import { readFileSync } from "node:fs";
import { wornModules } from "../js/app.js";
import { fitLabel, textWidthCm } from "../js/garments/common.js";

const PIPACS = JSON.parse(readFileSync(new URL("../../designers/pipacs/catalogue.json", import.meta.url), "utf8"));

test("an extension whose base is not worn is listed, never drawn floating", () => {
  const page = new StudioPage();
  page.usePreset("wide-legs");
  page.addModule({ kind: "bodice" });
  page.addModule({ kind: "sleeve" });
  const shorts = page.modules.findIndex((m) => m.kind === "shorts-base");
  page.removeModule(shorts);
  const bodice = page.modules.findIndex((m) => m.kind === "bodice");
  page.removeModule(bodice);
  const st = page.getState();
  assert.deepEqual(st.outfit.shownIn3D, []);
  for (const m of st.outfit.modules) assert.equal(m.notShownBecause, "needs-base", m.kind);
  assert.deepEqual(page.previewDrafts(), []);
  // a skirt length while shorts are worn is kept to swap in
  assert.deepEqual(wornModules([{ kind: "shorts-base" }, { kind: "skirt-length" }, { kind: "trouser-leg" }]), [0, 2]);
});

test("cloth too narrow for a piece never refuses a body: the fabric says so", () => {
  const page = new StudioPage();
  // a top and an A-line midi: the skirt length's front is the widest piece
  page.usePreset("column");
  page.removeModule(3);
  assert.equal(page.addModule({ kind: "skirt-length", options: { length: "midi", shape: "a-line" } }).ok, true);
  assert.equal(page.setFabric({ widthCm: 90 }).ok, true);
  const r = page.setMeasurements({ hip: 120, waist: 95, bust: 112 });
  assert.equal(r.ok, true, r.reason);
  assert.equal(page.measurements.hip, 120);
  assert.match(r.fabric.problem, /wider than your 90 cm fabric/);
  assert.equal(r.fabric.totalMetres, null);
  // choosing a width that cannot hold a piece is still refused, and changes nothing
  const narrow = page.setFabric({ widthCm: 80 });
  assert.equal(narrow.ok, false);
  assert.equal(page.fabric.widthCm, 90);
  assert.equal(page.setFabric({ widthCm: 150 }).ok, true);
  assert.equal(page.getState().fabric.problem, undefined);
});

test("the DIY kit has a zip for each leg and each sleeve, and interfacing only for what is made", () => {
  const page = new StudioPage();
  page.usePreset("wide-legs");
  const kit = page.getState().diyKit.map((k) => k.item);
  // the trouser-leg join of band A (the starter body's skirts-and-shorts band): 69 cm
  assert.ok(kit.some((k) => /^2 × reversible separating zip, 69 cm, custom cut$/.test(k)), kit.join(" | "));
  assert.ok(kit.includes("Thread and interfacing"));
  assert.match(page.getState().diyKit.find((k) => k.item === "Thread and interfacing").why, /waistband$/);
  // sleeves alone, to zip onto a collective bodice: a pair of zips, and nothing to interface
  for (let i = page.modules.length - 1; i >= 0; i--) page.removeModule(i);
  page.addModule({ kind: "sleeve" });
  const alone = page.getState().diyKit;
  assert.match(alone[0].item, /^2 × reversible separating zip, 37 cm \(one half of each used\)$/);
  assert.equal(alone.at(-1).item, "Thread");
});

test("pieces a body can't have are set aside and come back when the measurements allow", () => {
  const page = new StudioPage();
  page.usePreset("column");
  const before = page.modules.map((m) => m.kind);
  const m0 = { bust: page.measurements.bust, waist: page.measurements.waist, hip: page.measurements.hip };
  // with the skirt join at 36 cm (Fit Standard, capsule C1B) no hip depth the page takes is too close
  // to it any more; an upper arm wider than band F's sleeve join (estimated from a 140 cm bust) is a
  // piece the body can't have: the bodice and its sleeves are set aside
  const deep = page.setMeasurements({ bust: 140, waist: 60, hip: 90 });
  assert.equal(deep.ok, true);
  assert.ok(deep.setAside.length >= 1);
  assert.ok(deep.setAside.some((x) => /sleeve join/.test(x.reason)), JSON.stringify(deep.setAside));
  assert.ok(page.getState().outfit.setAside.length >= 1);
  const back = page.setMeasurements(m0);
  assert.equal(back.ok, true);
  assert.ok(back.putBack.length >= 1, back.note);
  assert.deepEqual(page.modules.map((m) => m.kind).sort(), [...before].sort());
  assert.deepEqual(page.getState().outfit.setAside, []);
});

test("advice never names a band that doesn't exist, and the suggested band fits a body inside it", () => {
  const page = new StudioPage();
  page.usePreset("column");
  page.setMeasurements({ bust: 70, waist: 54, hip: 76, height: 145 });
  const st = page.getState();
  for (const g of Object.values(st.fit.groups)) assert.doesNotMatch(g.note || "", /smaller band/i);
  for (const m of st.outfit.modules) assert.doesNotMatch(`${m.fitNow.says} ${m.warnings.join(" ")}`, /A smaller band/);
  // top of band F, its suggested band: every piece fits
  page.setMeasurements({ bust: 136, waist: 118, hip: 144, height: 165 });
  for (const m of page.getState().outfit.modules) assert.equal(m.fitNow.status, "fits", `${m.name}: ${m.fitNow.says}`);
  // made to measure with no body change never says "re-draft it to your new measurements"
  page.setFitMode({ mode: "measure" });
  for (const m of page.getState().outfit.modules) assert.doesNotMatch(m.fitNow.says, /new measurements/);
});

test("a collective piece says what its designer offers in the band it is drafted at", () => {
  const page = new StudioPage();
  page.receiveCatalogue("pipacs", PIPACS);
  page.usePreset("column");
  const r = page.addModule({ source: { designer: "pipacs", pieceId: "pip-thorn-maxi-length" } });
  assert.equal(r.ok, true, r.reason);
  page.setFitMode({ mode: "band", band: "D" });
  const m = page.getState().outfit.modules.find((x) => typeof x.madeBy === "object");
  assert.equal(m.madeBy.offer.inStock, false);
  assert.match(m.madeBy.offer.says, /Pipacs has none in band D in stock right now; it can be made to measure at Pipacs for £\d+/);
  // a skirt length has no waist or hip, so it carries none of the base's girth warnings
  assert.deepEqual(m.warnings, []);
  page.setFitMode({ mode: "band", band: "B" });
  const b = page.getState().outfit.modules.find((x) => typeof x.madeBy === "object");
  assert.equal(b.madeBy.offer.inStock, true);
  assert.match(b.madeBy.offer.says, /^Band B at Pipacs: £\d+, 3 in stock\.$/);
});

test("the visitor's work comes back from a snapshot, checked like new input", () => {
  const page = new StudioPage();
  page.usePreset("cargo-set");
  page.receiveCatalogue("pipacs", PIPACS);
  page.setMeasurements({ bust: 104, waist: 86, hip: 110 });
  page.addModule({ source: { designer: "pipacs", pieceId: "pip-thorn-gauntlet-sleeve" } });
  page.setFaces(null, { side1: { colour: "lilac", print: "flow" } });
  page.setFabric({ widthCm: 140, directional: true });
  const snap = JSON.parse(JSON.stringify(page.snapshot()));
  const again = new StudioPage();
  assert.equal(again.restore(snap).ok, true);
  const a = page.getState(), b = again.getState();
  for (const k of ["measurements", "fit", "faces", "fabric"]) assert.deepEqual(b[k], a[k], k);
  assert.deepEqual(b.outfit.modules.map((m) => [m.kind, m.madeBy]), a.outfit.modules.map((m) => [m.kind, m.madeBy]));
  // bad parts are dropped, never trusted
  const bad = JSON.parse(JSON.stringify(snap));
  bad.modules.push({ kind: "cape" }, { kind: "sleeve", options: { shape: "<b>" } }, { kind: "sleeve", source: { designer: "evil", pieceId: "x" } });
  bad.fabric = { widthCm: 9999 };
  const third = new StudioPage();
  third.usePreset("cargo-set");
  assert.equal(third.restore(bad).ok, true);
  assert.equal(third.modules.length, page.modules.length);
  assert.equal(third.fabric.widthCm, 150);
  assert.equal(new StudioPage().restore({ v: 1, measurements: { bust: "x" } }).ok, false);
  assert.equal(new StudioPage().restore(null).ok, false);
});

test("pattern labels stay inside the piece: moved left, or set smaller", () => {
  const square = [[0, 0], [20, 0], [20, 30], [0, 30]];
  const fits = fitLabel("SHORT", [2, 5], 0.8, square, true);
  assert.deepEqual(fits, { x: 2, fs: 0.8 });
  const long = "TROUSER LEG FRONT";
  const moved = fitLabel(long, [12, 5], 0.8, square, true);
  assert.ok(moved.x < 12 && moved.x + textWidthCm(long, moved.fs, true) <= 19.6 + 1e-9);
  const narrow = [[0, 0], [6, 0], [6, 30], [0, 30]];
  const small = fitLabel(long, [1, 5], 0.8, narrow, true);
  assert.ok(small.fs < 0.8 && small.x + textWidthCm(long, small.fs, true) <= 5.6 + 1e-6);
});
