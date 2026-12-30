// Page rules found in review: the fit report agrees with the 3D body, measurements are
// always saved, scans reach the preview only once used, leftovers count both faces, a piece's
// cloth can be any Remnant Room fabric and colour, and old saves still load.
// Tests that need a particular outfit choose it with a legacy preset id; the default look is
// config.js PRESETS[0] and is never pinned here.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage, RETIRED_PIECES } from "../js/app.js";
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
  // sleeves alone, to zip onto a bodice made elsewhere: a pair of zips, and nothing to interface
  for (let i = page.modules.length - 1; i >= 0; i--) page.removeModule(i);
  page.addModule({ kind: "sleeve" });
  const alone = page.getState().diyKit;
  assert.match(alone[0].item, /^2 × reversible separating zip, 41\.5 cm \(one half of each used\)$/);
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

test("the visitor's work comes back from a snapshot, checked like new input", () => {
  const page = new StudioPage();
  page.usePreset("cargo-set");
  page.setMeasurements({ bust: 104, waist: 86, hip: 110 });
  page.addModule({ kind: "sleeve", options: { length: "wrist", shape: "bell" } });
  page.setCloth(page.modules.length - 1, { side1: { fabric: "cotton-velvet", colour: "garnet" } });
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
  bad.modules.push({ kind: "cape" }, { kind: "sleeve", options: { shape: "<b>" } }, { kind: "sleeve", source: { designer: "evil", pieceId: "x" } },
    { kind: "sleeve", faces: { side1: { fabric: "lurex", colour: "gold" } } });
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

// ---------- the Remnant Room's fabrics on any piece (retirement §11) ----------
import { FABRIC_OPTIONS } from "../js/fabric-options.js";
import { ReferenceStore } from "../js/references.js";
import { SAVED_KEY } from "../js/assembly.js";
import { pieceByUid } from "../js/capsule.js";

const memoryStore = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const withStore = (store) => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [store] });

test("setCloth takes a fabric and colour, round trips through getState and pageFacts, and prices it", () => {
  const page = new StudioPage();
  page.usePreset("tee-mini");
  const r = page.setCloth(0, { side1: { fabric: "viscose-challis", colour: "rust" } });
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.onRequest, undefined, "rust is in stock");
  const st = page.getState();
  assert.deepEqual(st.outfit.modules[0].cloth.side1, { fabric: "viscose-challis", colour: "rust" });
  assert.equal(st.outfit.modules[0].faces.side1, "Rust viscose challis");
  const face = st.fabric.perFace.find((f) => f.fabric === "viscose-challis");
  assert.equal(face.colour, "rust");
  assert.equal(face.pricePerMetre, FABRIC_OPTIONS.find((f) => f.id === "viscose-challis").pricePerMetre);
  assert.equal(face.priceGBP, Math.round(face.metres * face.pricePerMetre * 100) / 100);
  assert.equal(typeof st.fabric.totalPriceGBP, "number");
  // every fabric and colour the shop lists is in the page facts, out-of-stock ones marked
  const facts = page.pageFacts().fabrics;
  for (const f of FABRIC_OPTIONS) {
    const line = facts.find((x) => x.startsWith(`${f.id}: `));
    assert.ok(line, f.id);
    for (const c of f.colours) assert.ok(line.includes(c.inStock ? c.id : `${c.id} (on request)`), `${f.id} ${c.id}`);
  }
  // the capsule's own crepe goes back to the palette form, so presets and saved looks still match
  assert.equal(page.setCloth(0, { side1: { fabric: "wool-crepe", colour: "camel" } }).ok, true);
  assert.equal(page.modules[0].faces.side1.colour, "caramel");
  assert.equal(page.modules[0].faces.side1.fabric, undefined);
  assert.deepEqual(page.getState().outfit.modules[0].cloth.side1, { fabric: "wool-crepe", colour: "camel" });
  // the colour form still works and drops the fabric
  assert.equal(page.setCloth(0, { side1: { fabric: "cotton-poplin", colour: "navy" } }).ok, true);
  assert.equal(page.setCloth(0, { side1: { colour: "sage" } }).ok, true, "a colour alone stays on the same fabric");
  assert.deepEqual(page.getState().outfit.modules[0].cloth.side1, { fabric: "cotton-poplin", colour: "sage" });
  assert.equal(page.setCloth(0, { side1: { colour: "pearl" } }).ok, true);
  assert.deepEqual(page.getState().outfit.modules[0].cloth.side1, { fabric: "wool-crepe", colour: "pearl" });
});

test("setCloth refuses unknown fabrics and colours clearly, never throws, and allows out-of-stock colours on request", () => {
  const page = new StudioPage();
  page.usePreset("tee-mini");
  const before = JSON.stringify(page.modules);
  const fabric = page.setCloth(0, { side1: { fabric: "lurex", colour: "gold" } });
  assert.equal(fabric.ok, false);
  assert.equal(fabric.field, "faces.side1.fabric");
  assert.match(fabric.reason, /wool-crepe, .*caramel-cotton, .*printed-viscose\.$/);
  const colour = page.setCloth(0, { side2: { fabric: "silk-crepe-de-chine", colour: "gold" } });
  assert.deepEqual([colour.ok, colour.field], [false, "faces.side2.colour"]);
  assert.match(colour.reason, /ivory, champagne, black, dusty-rose/);
  assert.equal(page.setCloth(0, { side1: { fabric: "silk-crepe-de-chine" } }).field, "faces.side1.colour");
  assert.equal(page.setCloth(0, { side1: { fabric: "silk-crepe-de-chine", colour: "ivory", print: "thorn" } }).field, "faces.side1.print");
  for (const bad of ["x", 5, [], { side1: "x" }, { side1: { fabric: 3, colour: "x" } }, { side3: { colour: "pearl" } }]) {
    const r = page.setCloth(0, bad);
    assert.equal(r.ok, false, JSON.stringify(bad));
    assert.equal(typeof r.reason, "string");
  }
  assert.equal(page.setCloth(99, { side1: { colour: "pearl" } }).field, "index");
  assert.equal(page.setCloth("a", { side1: { colour: "pearl" } }).field, "index");
  assert.equal(JSON.stringify(page.modules), before, "a refusal changes nothing");
  // out of stock: allowed, and said
  const coral = page.setCloth(1, { side2: { fabric: "cotton-poplin", colour: "coral" } });
  assert.equal(coral.ok, true, coral.reason);
  assert.match(coral.onRequest, /^Coral cotton poplin is out of stock at The Remnant Room: on request/);
  assert.deepEqual(page.getState().outfit.modules[1].cloth.side2, { fabric: "cotton-poplin", colour: "coral", onRequest: true });
  assert.equal(typeof page.getState().fabric.totalPriceGBP, "number", "the shop's list price still counts");
  assert.equal(page.getState().fabric.perFace.find((f) => f.colour === "coral").onRequest, true);
});

test("a saved look keeps each piece's fabric and colour, and an old colour-only save still opens", () => {
  const store = memoryStore();
  const a = withStore(store);
  a.loadSample("capsule");
  assert.equal(a.setCloth(0, { side1: { fabric: "cotton-velvet", colour: "midnight" }, side2: { fabric: "cupro-lining", colour: "nude" } }).ok, true);
  assert.equal(a.saveLook("Velvet", () => assert.fail("save")).ok, true);
  const saved = JSON.parse(store.m.get(SAVED_KEY)).at(-1).modules[0];
  assert.deepEqual([saved.faces.side1.print, saved.faces.side1.fabric, saved.faces.side1.colour], ["plain", "cotton-velvet", "midnight"]);
  const b = withStore(store);
  assert.equal(b.openLook("Velvet", () => assert.fail("open")).ok, true);
  assert.deepEqual(b.getState().outfit.modules[0].cloth, a.getState().outfit.modules[0].cloth);
  assert.deepEqual(b.getState().outfit.modules[0].cloth.side2, { fabric: "cupro-lining", colour: "nude" });
  // the old form: palette colour ids only, as every save before the fabrics
  const old = { id: "sv-old", name: "Old", savedAt: 1, modules: [
    { uid: "n-tee", kind: "bodice", cut: pieceByUid("n-tee").cut, faces: { side1: { print: "plain", colour: "pearl" }, side2: { colour: "oxblood" } }, name: "Crew top", pieceId: "n-tee", origin: "capsule" },
  ], available: [] };
  store.setItem(SAVED_KEY, JSON.stringify([old]));
  const c = withStore(store);
  const r = c.openLook("Old", () => assert.fail("open old"));
  assert.equal(r.ok, true);
  assert.deepEqual(c.getState().outfit.modules[0].cloth, { side1: { fabric: "wool-crepe", colour: "pearl" }, side2: { fabric: "oxblood-crepe", colour: "oxblood" } });
});

test("a saved piece from a retired partner site opens as its capsule piece; an unknown one is left out", () => {
  assert.equal(RETIRED_PIECES["pip-bell-sleeves"], "n-bell");
  assert.equal(Object.keys(RETIRED_PIECES).length, 12);
  for (const uid of Object.values(RETIRED_PIECES)) assert.ok(pieceByUid(uid), uid);
  const store = memoryStore();
  const camel = { kind: "sleeve", options: { length: "elbow", shape: "bell" }, name: "SZUGAR × Pipacs Camel bell sleeves",
    source: { designer: "pipacs", pieceId: "pip-bell-sleeves-camel", faces: { side1: { name: "Camel", print: "plain", colors: ["#A47B52"] }, side2: { name: "Ink", print: "plain", colors: ["#16181C"] } } } };
  const bell = { kind: "sleeve", options: { length: "elbow", shape: "bell" }, source: { designer: "pipacs", pieceId: "pip-bell-sleeves", faces: { side1: { name: "Thorn", print: "thorn", colors: ["#123456"] } } } };
  const unknown = { kind: "trouser-leg", options: { length: "ankle", shape: "wide" }, name: "Mystery legs", source: { designer: "kavics", pieceId: "kav-gone" } };
  store.setItem(SAVED_KEY, JSON.stringify([{ id: "sv-pip", name: "Pipacs", savedAt: 1, modules: [camel], available: [bell, unknown] }]));
  const page = withStore(store);
  const r = page.openLook("Pipacs", () => assert.fail("open"));
  assert.equal(r.ok, true);
  assert.match(r.message, /Mystery legs/, "the dropped piece is named");
  const [m] = page.modules;
  assert.deepEqual([m.kind, m.pieceId, m.origin, m.name], ["sleeve", "n-bell", "capsule", pieceByUid("n-bell").name]);
  assert.equal(m.source, undefined);
  assert.deepEqual([m.faces.side1.colour, m.faces.side2.colour], ["caramel", "black"], "a Camel piece comes back Camel");
  assert.deepEqual(page.available.map((x) => x.pieceId), ["n-bell"], "the unknown piece is left out");
  assert.deepEqual(page.available[0].faces, pieceByUid("n-bell").faces, "a print it no longer has: the capsule crepe");
  // the same through a page snapshot
  const snap = JSON.parse(JSON.stringify(page.snapshot()));
  snap.modules = [camel, unknown];
  const again = new StudioPage();
  assert.equal(again.restore(snap).ok, true);
  assert.deepEqual(again.modules.map((x) => x.pieceId), ["n-bell"]);
});

// (polish, 18 Dec 2026) A face in a Remnant Room fabric is laid at that fabric's own width (the shop
// sells one width per roll), not at the page's 150 cm; the capsule's crepe colours are 150 cm wide and
// keep the page's width, so their metres are as they were.
import { shopCutMetres } from "../js/app.js";
import { SHOP_CUTTING } from "../js/fabric-options.js";
import { ShopPage } from "../../fabric-shop/js/shop.js";
import { SHOP } from "../../fabric-shop/js/catalog.js";

test("a Remnant Room fabric face is laid at that fabric's own width: metres, price and width per face; the capsule crepe unchanged", () => {
  const page = new StudioPage();
  page.usePreset("bermudas");
  const before = page.getState().fabric;
  assert.ok(before.perFace.every((f) => f.widthCm === 150), "the capsule crepe at the page's 150 cm");
  const bell = page.modules.findIndex((m) => m.uid === "n-bell");
  const legs = page.modules.findIndex((m) => m.uid === "n-bermuda");
  assert.equal(page.setCloth(bell, { side1: { fabric: "viscose-challis", colour: "rust" }, side2: { fabric: "silk-crepe-de-chine", colour: "champagne" } }).ok, true);
  assert.equal(page.setCloth(legs, { side1: { fabric: "cotton-velvet", colour: "emerald" } }).ok, true);
  const f = page.getState().fabric;
  const face = (side, fabric) => f.perFace.find((x) => x.side === side && x.fabric === fabric);
  const width = (id) => FABRIC_OPTIONS.find((x) => x.id === id).widthCm;
  for (const [side, id] of [["side1", "viscose-challis"], ["side2", "silk-crepe-de-chine"], ["side1", "cotton-velvet"]]) {
    const x = face(side, id);
    assert.ok(x, `${side} ${id}`);
    assert.equal(x.widthCm, width(id), `${id} is laid at the shop's ${width(id)} cm`);
    assert.equal(x.priceGBP, Math.round(x.metres * x.pricePerMetre * 100) / 100, `${id}: the price is for those metres`);
  }
  assert.deepEqual([width("viscose-challis"), width("silk-crepe-de-chine"), width("cotton-velvet")], [140, 112, 112]);
  // a narrower roll takes more cloth: the opening look's side 1 at 112 cm (velvet) against 150 cm (poplin)
  const side1In = (fabric, colour) => {
    const p = new StudioPage();
    p.setCloth(null, { side1: { fabric, colour } });
    return p.getState().fabric.perFace.find((x) => x.side === "side1" && x.fabric === fabric);
  };
  const v = side1In("cotton-velvet", "emerald");
  const poplin = side1In("cotton-poplin", "navy");
  assert.deepEqual([v.widthCm, poplin.widthCm], [112, 150]);
  assert.ok(v.metres > poplin.metres, `velvet at 112 cm ${v.metres} m, poplin at 150 cm ${poplin.metres} m`);
  // the capsule crepe faces the change left alone keep their metres and 150 cm (the top: Pearl and Ink)
  const top = (fs) => fs.filter((x) => x.fabric === "wool-crepe" && x.pieces.length === 1 && /bodice/.test(x.pieces[0])).map((x) => [x.side, x.colour, x.metres, x.widthCm, x.priceGBP]);
  assert.equal(top(f.perFace).length, 2);
  assert.deepEqual(top(f.perFace), [["side1", "pearl", 0.8, 150, 22.4], ["side2", "ink", 0.8, 150, 22.4]]);
  // the page's own width still sets the capsule crepe faces (the visitor's cloth), never a chosen fabric's
  assert.equal(page.setFabric({ widthCm: 112 }).ok, true);
  const g = page.getState().fabric;
  assert.equal(g.perFace.find((x) => x.side === "side1" && x.fabric === "viscose-challis").widthCm, 140);
  assert.ok(g.perFace.filter((x) => x.fabric === "wool-crepe").every((x) => x.widthCm === 112));
});

test("the opening look's capsule crepe metres and prices are unchanged at 150 cm", () => {
  const f = new StudioPage().getState().fabric;
  assert.deepEqual(f.perFace.map((x) => [x.side, x.colour, x.metres, x.widthCm, x.priceGBP]), [
    ["side1", "pearl", 0.8, 150, 22.4], ["side1", "ink", 0.6, 150, 16.8], ["side2", "ink", 0.8, 150, 22.4], ["side2", "camel", 0.6, 150, 16.8],
  ]);
  assert.equal(f.totalMetres, 2.8);
  assert.equal(f.totalPriceGBP, 78.4);
});

test("a face never comes out under The Remnant Room's smallest cut: rounded up to 0.5 m, in its 0.1 m steps", () => {
  // the Studio's copy of the shop's cutting rule is the shop's own
  assert.deepEqual({ ...SHOP_CUTTING }, { minCutMetres: SHOP.cutting.minCutMetres, stepMetres: SHOP.cutting.stepMetres });
  assert.deepEqual({ ...SHOP_CUTTING }, { minCutMetres: 0.5, stepMetres: 0.1 });
  assert.equal(shopCutMetres(0.2), 0.5);
  assert.equal(shopCutMetres(0.4), 0.5);
  assert.equal(shopCutMetres(0.5), 0.5);
  assert.equal(shopCutMetres(0.51), 0.6, "up to the next 10 cm step");
  assert.equal(shopCutMetres(0.6), 0.6, "a whole step stays (no float creep: 0.6 / 0.1 is 5.999...)");
  assert.equal(shopCutMetres(1.2), 1.2);
  assert.equal(shopCutMetres(1.23), 1.3);
  // a small body's elbow sleeve lays in 0.4 m: the shop's smallest cut is 0.5 m, so it asks for 0.5 m
  const page = new StudioPage();
  page.usePreset("trousers");
  assert.equal(page.setMeasurements({ height: 150, bust: 76, waist: 58, hip: 82 }).ok, true);
  const sleeve = page.modules.findIndex((m) => m.kind === "sleeve");
  assert.equal(page.setCloth(sleeve, { side1: { fabric: "cotton-poplin", colour: "navy" }, side2: { fabric: "cotton-velvet", colour: "garnet" } }).ok, true);
  const f = page.getState().fabric;
  const faces = f.perFace.filter((x) => x.pieces.length === 1 && /sleeve/i.test(x.pieces[0]));
  assert.equal(faces.length, 2);
  for (const x of faces) {
    assert.equal(x.metres, 0.5, `${x.fabric} ${x.colour}: the smallest cut, not ${x.metres}`);
    assert.equal(x.priceGBP, Math.round(0.5 * x.pricePerMetre * 100) / 100);
  }
  // the hand-off: every face The Remnant Room sells passes its own checkStock as it stands, no rounding by the caller
  const shop = new ShopPage();
  for (const x of f.perFace.filter((y) => y.fabric)) {
    const check = shop.checkStock({ fabricId: x.fabric, colourId: x.colour, metres: x.metres });
    assert.equal(check.ok, true, `${x.fabric} ${x.colour} ${x.metres} m: ${check.reason}`);
    assert.equal(check.metres, x.metres);
    assert.equal(check.pricePence, Math.round(x.priceGBP * 100), `${x.fabric}: the Studio's price is the shop's`);
  }
  assert.ok(f.side1Metres >= faces.find((x) => x.side === "side1").metres);
});
