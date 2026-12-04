// The SZUGAR capsule data (scratch/hero/capsule/BUILD-CAPSULE.md §1.3-§1.4, contract K1) and the
// prepared example on the page (K4): twelve pieces with their exact cuts, all drafted (status D,
// no concept feature); the shape-override rules; 47 garments, each a distinct set of pieces that
// the assembly rules can build; the refusals (missing-join, occupied, place); loadSample("capsule")
// and its aliases; the capsule draw path.
// Run from the repository root: node --test studio/tests/capsule.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as C from "../js/capsule.js";
import { validateDesign, pieceStatus } from "../js/design-spec.js";
import { canAttach } from "../js/assembly.js";
import { StudioPage } from "../js/app.js";
import { proofCut, buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const page = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });

// BUILD-CAPSULE §1.3, copied as literals: the cut table is the contract
const CUTS = {
  "n-tee": { kind: "bodice", cut: { body: { length: "waist", fit: "fitted", closure: "back-zip", waistLap: true }, neck: { style: "crew" }, shoulder: { style: "cap" }, hem: { shape: "level" } }, faces: ["pearl", "black"] },
  "n-waistcoat": { kind: "bodice", cut: { body: { length: "waist", fit: "fitted", closure: "cf-zip", waistLap: true }, neck: { style: "v", depthCm: 14, widthCm: 7 }, shoulder: { style: "none" }, hem: { shape: "level" } }, faces: ["caramel", "oxblood"] },
  "n-sleeves": { kind: "sleeve", cut: { sleeve: { length: "wrist", profile: "straight", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-elbow": { kind: "sleeve", cut: { sleeve: { length: "elbow", profile: "straight", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-bell": { kind: "sleeve", cut: { sleeve: { length: "three-quarter", profile: "custom", shape: { elbow: 0.8, wrist: 0.95, hem: 1.2 }, folds: "flared", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-mini": { kind: "skirt-base", cut: { pleats: { style: "none" } }, faces: ["black", "caramel"] },
  "n-knee": { kind: "skirt-length", cut: { skirt: { length: "knee", silhouette: "pencil", taper: 0.85 }, slits: [{ at: "cb", heightCm: 15 }] }, faces: ["black", "caramel"] },
  "n-midi": { kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "a-line" } }, faces: ["black", "caramel"] },
  "n-shorts": { kind: "shorts-base", cut: {}, faces: ["black", "caramel"] },
  "n-bermuda": { kind: "trouser-leg", cut: { leg: { length: "knee", silhouette: "straight", crease: true } }, faces: ["black", "caramel"] },
  "n-trouser": { kind: "trouser-leg", cut: { leg: { length: "ankle", silhouette: "column", shape: { knee: 0.64, hem: 0.5 }, crease: true } }, faces: ["black", "caramel"] },
  "n-wide": { kind: "trouser-leg", cut: { leg: { length: "ankle", silhouette: "wide", shape: { knee: 0.9, hem: 0.95 }, crease: true } }, faces: ["black", "caramel"] },
};
const GROUP = { bodice: "top", sleeve: "sleeve", "skirt-base": "skirt-base", "skirt-length": "skirt-length", "shorts-base": "shorts-base", "trouser-leg": "trouser-leg" };
const BASE_FOR = { sleeve: "n-tee", "skirt-length": "n-mini", "trouser-leg": "n-shorts" };

test("K1: the twelve pieces, in order, with the exact cuts, faces and fields of §1.3", () => {
  assert.equal(C.CAPSULE_PIECES.length, 12);
  assert.deepEqual(C.CAPSULE_PIECES.map((p) => p.uid), Object.keys(CUTS));
  for (const p of C.CAPSULE_PIECES) {
    const want = CUTS[p.uid];
    assert.equal(p.kind, want.kind, p.uid);
    assert.deepEqual(p.cut, want.cut, `${p.uid}: the cut is exactly §1.3`);
    assert.deepEqual(p.faces, { side1: { colour: want.faces[0], finish: "crepe" }, side2: { colour: want.faces[1], finish: "crepe" }, edges: "clean" }, `${p.uid}: matte crepe both faces`);
    assert.equal(p.drape, "medium");
    assert.equal(p.reversible, true);
    assert.equal(p.group, GROUP[p.kind]);
    assert.ok(typeof p.name === "string" && p.name && typeof p.chip === "string" && p.chip.includes(" · "), `${p.uid}: shelf name and chip`);
    assert.equal(C.pieceByUid(p.uid), p);
  }
  assert.equal(C.pieceByUid("n-sleeves-bell"), null, "method A's uids are gone");
  assert.equal(C.pieceByUid("n-tank"), null, "the square tank is dropped");
  // only the waistcoat shows Oxblood, and only on its reverse
  assert.deepEqual(C.CAPSULE_PIECES.filter((p) => JSON.stringify(p.faces).includes("oxblood")).map((p) => [p.uid, p.faces.side2.colour]), [["n-waistcoat", "oxblood"]]);
  assert.deepEqual([...C.CAPSULE_START], ["n-tee", "n-mini"]);
  assert.equal(C.HEADLINE, "12 pieces. 47 garments.");
  for (const k of ["SAMPLE_BRIEF", "BRIEF_PLACEHOLDER", "LOOK_LINE"]) assert.ok(typeof C[k] === "string" && C[k].length > 10, k);
  assert.deepEqual({ ...C.SAMPLE_FIGURE }, { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
  assert.deepEqual({ ...C.CAPSULE_FIGURE }, { upperArm: 30 });
  assert.ok(!Object.keys(C).some((k) => k.startsWith("NINE_") || k === "PROOF_OUTFITS" || k === "SQUARE_TANK" || k === "WAISTCOAT_SATIN"), "no proof-stage names left");
});

test("the shape-override rules: only the bell has a sleeve.shape (custom profile); only the slim and wide legs a leg.shape, at exactly §1.3", () => {
  for (const p of C.CAPSULE_PIECES) {
    if (p.kind === "sleeve") {
      assert.ok(p.cut.sleeve.profile, `${p.uid}: profile explicit`);
      if (p.uid === "n-bell") {
        assert.equal(p.cut.sleeve.profile, "custom");
        assert.deepEqual(p.cut.sleeve.shape, { elbow: 0.8, wrist: 0.95, hem: 1.2 });
        assert.ok(p.cut.sleeve.shape.elbow < p.cut.sleeve.shape.wrist && p.cut.sleeve.shape.wrist < p.cut.sleeve.shape.hem, "spreads from the elbow");
      } else assert.equal(p.cut.sleeve.shape, undefined, `${p.uid}: no sleeve.shape`);
      assert.notEqual(p.cut.sleeve.profile, "bell", "never the drafter's bell flounce");
    }
    if (p.kind === "trouser-leg") {
      assert.ok(p.cut.leg.silhouette, `${p.uid}: silhouette explicit`);
      const want = { "n-trouser": { knee: 0.64, hem: 0.5 }, "n-wide": { knee: 0.9, hem: 0.95 } }[p.uid];
      assert.deepEqual(p.cut.leg.shape, want, `${p.uid}: leg.shape`);
      // above the straight multiples (0.8 / 0.75) only for the wide legs, and never the vocabulary wide 1.05 / 1.1
      if (want && p.uid !== "n-wide") assert.ok(want.knee <= 0.8 && want.hem <= 0.75);
      if (p.uid === "n-wide") assert.ok(want.knee < 1.05 && want.hem < 1.1, "tamed, not palazzo");
    }
    if (p.kind === "skirt-length") assert.ok(!["flared", "circle"].includes(p.cut.skirt.silhouette), `${p.uid}: never a skater flare`);
  }
  assert.equal(C.pieceByUid("n-midi").cut.skirt.silhouette, "a-line", "the midi is A-line");
  assert.equal(C.pieceByUid("n-midi").cut.slits, undefined, "the A-line walks freely: no slit");
});

test("all twelve pieces draft: status D (drafted), no concept or engine feature, the cut kept as given", () => {
  for (const p of C.CAPSULE_PIECES) {
    const st = pieceStatus(p.kind, p.cut);
    assert.equal(st.status, "drafted", `${p.uid}: ${JSON.stringify(st.concept)}`);
    assert.deepEqual(st.concept, []);
    assert.deepEqual(st.engine, []);
    // in context (an extension on its base), through the design rules
    const ctx = BASE_FOR[p.kind] ? [C.pieceByUid(BASE_FOR[p.kind]), p] : [p];
    const design = { name: "Check", note: "Capsule check.", brief: { concept: "c", silhouette: "s" }, pieces: ctx.map((q) => ({ kind: q.kind, cut: q.cut, faces: q.faces, drape: q.drape, reversible: true })) };
    const v = validateDesign("create", "new", JSON.stringify(design), {});
    assert.equal(v.ok, true, `${p.uid}: ${v.reason}`);
    const got = v.look.pieces.find((q) => q.kind === p.kind);
    for (const [k, val] of Object.entries(p.cut)) assert.deepEqual(got.cut[k], val, `${p.uid}: ${k} kept by the design rules`);
  }
  // on the page, made to measure on the sample figure: every piece drafts, nothing is set aside
  const pg = page();
  for (const p of C.CAPSULE_PIECES) {
    const wear = [...(BASE_FOR[p.kind] ? [BASE_FOR[p.kind]] : []), p.uid, ...(p.kind === "bodice" || p.kind === "sleeve" ? ["n-mini"] : [])].map((uid) => ({ uid, face: "side1" }));
    const r = pg.loadSample("capsule", { wear });
    assert.equal(r.ok, true, `${p.uid}: ${r.reason}`);
    assert.deepEqual(pg.setAside, [], `${p.uid}: nothing set aside`);
    assert.equal(pg.derived.drafts.length, wear.length);
    for (const d of pg.derived.drafts) assert.equal(d.fitMode, "measure");
  }
});

test("47 garments: 5 top states x 7 lower states, each a distinct set of pieces, = garmentCount()", () => {
  assert.deepEqual(C.TOP_STATES.map((s) => [...s]), [["n-tee"], ["n-tee", "n-sleeves"], ["n-tee", "n-elbow"], ["n-tee", "n-bell"], ["n-waistcoat"]]);
  assert.deepEqual(C.LOWER_STATES.map((s) => [...s]), [["n-mini"], ["n-mini", "n-knee"], ["n-mini", "n-midi"], ["n-shorts"], ["n-shorts", "n-bermuda"], ["n-shorts", "n-trouser"], ["n-shorts", "n-wide"]]);
  const T = C.TOP_STATES.length; const L = C.LOWER_STATES.length;
  assert.equal(T + L + T * L, 47);
  assert.equal((T + 1) * (L + 1) - 1, 47);
  assert.equal(C.garmentCount(), 47);
  // enumerate every set independently: a top state or none, a lower state or none, not both none
  const sets = [];
  for (const t of [null, ...C.TOP_STATES]) for (const l of [null, ...C.LOWER_STATES]) if (t || l) sets.push([...(t || []), ...(l || [])]);
  const keys = new Set(sets.map(C.garmentKey));
  assert.equal(keys.size, 47, "47 unique sets");
  assert.equal(C.CAPSULE_GARMENTS.length, 47);
  assert.deepEqual(new Set(C.CAPSULE_GARMENTS.map((g) => g.key)), keys);
  assert.deepEqual(C.CAPSULE_GARMENTS.map((g) => g.type).reduce((m, t) => ({ ...m, [t]: (m[t] || 0) + 1 }), {}), { top: 5, lower: 7, "top+lower": 35 });
  for (const g of C.CAPSULE_GARMENTS) assert.equal(g.key, C.garmentKey(g.pieces));
  // the key ignores order and repeats
  assert.equal(C.garmentKey(["n-mini", "n-tee", "n-mini"]), C.garmentKey(["n-tee", "n-mini"]));
  // every piece is used
  assert.deepEqual(new Set(C.CAPSULE_GARMENTS.flatMap((g) => g.pieces)), new Set(C.CAPSULE_PIECES.map((p) => p.uid)));
});

test("every one of the 47 sets is buildable with canAttach (bases first, then what zips onto them)", () => {
  const mod = (uid) => { const p = C.pieceByUid(uid); return { uid, kind: p.kind, cut: p.cut }; };
  const order = (uids) => [...uids].sort((a, b) => Number(!!BASE_FOR[C.pieceByUid(a).kind]) - Number(!!BASE_FOR[C.pieceByUid(b).kind]));
  for (const g of C.CAPSULE_GARMENTS) {
    const worn = [];
    for (const uid of order(g.pieces)) {
      const r = canAttach(mod(uid), worn);
      assert.equal(r.ok, true, `${g.key}: ${uid} - ${r.code} ${r.reason}`);
      worn.push(mod(uid));
    }
  }
});

test("the refusals: sleeves on the waistcoat (missing-join), a second sleeve pair, length or leg pair (occupied), legs on the mini and a length on the shorts (place)", () => {
  const pg = page();
  // the waistcoat has no sleeve zip
  assert.equal(pg.loadSample("capsule", { wear: [{ uid: "n-waistcoat" }, { uid: "n-mini" }] }).ok, true);
  const ms = pg.assemble({ do: "attach", piece: "n-sleeves" });
  assert.equal(ms.ok, false);
  assert.equal(ms.code, "missing-join");
  assert.match(ms.reason, /sleeve zip/);
  const row = pg.getState().assembly.available.find((q) => q.uid === "n-elbow");
  assert.equal(row.ok, false, "the shelf row says so too");
  assert.equal(row.code, "missing-join");
  assert.equal(pg.modules.length, 2, "nothing changed");
  // the crew top takes them
  assert.equal(pg.loadSample("capsule").ok, true);
  assert.equal(pg.assemble({ do: "attach", piece: "n-sleeves" }).ok, true);
  for (const [extra, wear] of [["n-elbow", null], ["n-bell", null], ["n-midi", ["n-tee", "n-mini", "n-knee"]], ["n-wide", ["n-tee", "n-shorts", "n-trouser"]], ["n-bermuda", ["n-shorts", "n-wide"]]]) {
    if (wear) assert.equal(pg.loadSample("capsule", { wear: wear.map((uid) => ({ uid })) }).ok, true);
    const r = pg.assemble({ do: "attach", piece: extra });
    assert.equal(r.ok, false, extra);
    assert.equal(r.code, "occupied", `${extra}: ${r.reason}`);
  }
  // one at a time: swap instead
  assert.equal(pg.loadSample("capsule", { wear: ["n-tee", "n-shorts", "n-trouser"].map((uid) => ({ uid })) }).ok, true);
  assert.equal(pg.assemble({ do: "swap", piece: "n-trouser", with: "n-wide" }).ok, true);
  assert.deepEqual(pg.modules.map((m) => m.uid).sort(), ["n-shorts", "n-tee", "n-wide"]);
  // legs on the mini, a length on the shorts
  assert.equal(pg.loadSample("capsule").ok, true);
  const legs = pg.assemble({ do: "attach", piece: "n-bermuda" });
  assert.equal(legs.code, "place", legs.reason);
  assert.equal(pg.loadSample("capsule", { wear: [{ uid: "n-tee" }, { uid: "n-shorts" }] }).ok, true);
  const len = pg.assemble({ do: "attach", piece: "n-knee" });
  assert.equal(len.code, "place", len.reason);
  // the pure rules agree on occupied and place
  const m = (uid) => ({ uid, kind: C.pieceByUid(uid).kind, cut: C.pieceByUid(uid).cut });
  assert.equal(canAttach(m("n-bell"), [m("n-tee"), m("n-sleeves")]).code, "occupied");
  assert.equal(canAttach(m("n-midi"), [m("n-mini"), m("n-knee")]).code, "occupied");
  assert.equal(canAttach(m("n-wide"), [m("n-shorts"), m("n-trouser")]).code, "occupied");
  assert.equal(canAttach(m("n-trouser"), [m("n-mini")]).code, "place");
  assert.equal(canAttach(m("n-knee"), [m("n-shorts")]).code, "place");
  assert.equal(canAttach(m("n-shorts"), [m("n-mini")]).code, "occupied", "one lower at a time");
});

test("K4: loadSample('capsule') opens Tee + mini on the sample figure; 'hero', '1' and '' are aliases; the other ten wait under Can attach", () => {
  for (const id of ["capsule", "hero", "1", "", undefined]) {
    const pg = page();
    const r = id === undefined ? pg.loadSample() : pg.loadSample(id);
    assert.equal(r.ok, true, `${id}: ${r.reason}`);
    assert.equal(r.kind, "styling");
    assert.deepEqual(r.changed, ["n-tee", "n-mini"]);
    assert.equal(r.look.name, "Tee + mini");
    assert.equal(typeof r.message, "string");
    assert.deepEqual(pg.modules.map((m) => [m.uid, m.name, m.faceOut || "side1", m.origin]), [["n-tee", "Crew top", "side1", "capsule"], ["n-mini", "Mini", "side1", "capsule"]]);
    assert.deepEqual(pg.available.map((m) => m.uid), C.CAPSULE_PIECES.map((p) => p.uid).filter((u) => !["n-tee", "n-mini"].includes(u)));
    assert.equal(pg.sample.active, true);
    assert.equal(pg.sample.id, "capsule");
    assert.equal(pg.measurements.upperArm, 30, "the capsule figure's arm");
    assert.equal(pg.measurements.height, 175);
  }
  const pg = page();
  const bad = pg.loadSample("lode");
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /capsule/);
  // a named outfit, with faces
  const o = pg.loadSample("capsule", { look: "jumpsuit" });
  assert.equal(o.ok, true, o.reason);
  assert.deepEqual(pg.modules.map((m) => [m.uid, m.faceOut || "side1"]), [["n-waistcoat", "side1"], ["n-shorts", "side2"], ["n-wide", "side2"]]);
  assert.equal(pg.loadSample("capsule", { look: "nope" }).ok, false);
  // the stable uids work by name, and attach / reverse / remove work on them
  assert.equal(pg.loadSample("capsule").ok, true);
  assert.equal(pg.assemble({ do: "attach", piece: "Long sleeves" }).ok, true);
  assert.equal(pg.assemble({ do: "reverse", piece: "n-tee" }).ok, true);
  assert.equal(pg.modules.find((m) => m.uid === "n-tee").faceOut, "side2");
  assert.equal(pg.assemble({ do: "remove", piece: "n-sleeves" }).ok, true);
  assert.deepEqual(pg.modules.map((m) => m.uid), ["n-tee", "n-mini"]);
  // no Lode words in what the page says about the capsule
  const words = JSON.stringify(pg.piecesInLook()) + JSON.stringify(pg.availableRows());
  assert.doesNotMatch(words, /lode|wrap|clasp|gather/i);
});

test("CHECK_OUTFITS: every outfit is made of capsule pieces and opens on the page", () => {
  const pg = page();
  assert.ok(C.CHECK_OUTFITS.length >= 8);
  assert.equal(new Set(C.CHECK_OUTFITS.map((o) => o.id)).size, C.CHECK_OUTFITS.length);
  for (const o of C.CHECK_OUTFITS) {
    for (const w of o.wear) assert.ok(C.pieceByUid(w.uid), `${o.id}: ${w.uid}`);
    const r = pg.loadSample("capsule", { look: o.id });
    assert.equal(r.ok, true, `${o.id}: ${r.reason}`);
    assert.deepEqual(pg.setAside, [], o.id);
  }
});

test("the capsule draw path is on while every piece on the figure is a capsule piece", () => {
  const pg = page();
  pg.loadSample("capsule");
  assert.equal(proofCut(), true);
  assert.equal(pg.assemble({ do: "attach", piece: "n-midi" }).ok, true);
  assert.equal(proofCut(), true, "still all capsule pieces");
  const id = pg.presets[0] && pg.presets[0].id;
  assert.ok(id, "a ready-made look to compare with");
  assert.equal(pg.usePreset(id).ok, true);
  assert.equal(proofCut(), false, "a ready-made look keeps the standard draw path");
  pg.loadSample("capsule");
  assert.equal(proofCut(), true);
});

test("the capsule cut draws what the cuts say: the midi flares (A-line), the wide legs meet flat at the centre, the waistcoat shows no sleeve zip", () => {
  const pg = page();
  const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
  const drawn = (look) => { assert.equal(pg.loadSample("capsule", { look }).ok, true, look); return buildOutfit(pg.derived.drafts, prof, { display: "luxe" }); };
  // the hem's width (x extent) of the lowest cloth of a module
  const hemWidth = (m) => { const P = m.mesh.positions; let yMin = Infinity; for (let v = 1; v < P.length; v += 3) yMin = Math.min(yMin, P[v]); let lo = Infinity; let hi = -Infinity; for (let v = 0; v < P.length; v += 3) if (P[v + 1] < yMin + 1.5) { lo = Math.min(lo, P[v]); hi = Math.max(hi, P[v]); } return hi - lo; };
  const hipWidth = (o) => { let lo = Infinity; let hi = -Infinity; for (const m of o.modules.filter((q) => q.kind === "skirt-base")) { const P = m.mesh.positions; let yMax = -Infinity; for (let v = 1; v < P.length; v += 3) yMax = Math.max(yMax, P[v]); for (let v = 0; v < P.length; v += 3) if (P[v + 1] < yMax - 18 && P[v + 1] > yMax - 22) { lo = Math.min(lo, P[v]); hi = Math.max(hi, P[v]); } } return hi - lo; };
  const midi = drawn("midi-dress"); const knee = drawn("dinner");
  const wMidi = hemWidth(midi.modules.find((m) => m.kind === "skirt-length")); const wKnee = hemWidth(knee.modules.find((m) => m.kind === "skirt-length"));
  assert.ok(wMidi > hipWidth(midi) + 6, `the A-line midi's hem (${wMidi.toFixed(1)} cm across) is well wider than its hip (${hipWidth(midi).toFixed(1)})`);
  assert.ok(wMidi > wKnee + 8, `the midi flares past the knee pencil's hem (${wMidi.toFixed(1)} vs ${wKnee.toFixed(1)} cm)`);
  // the wide legs: the front at the centre line is within 0.6 cm of the front 2 cm out, below the crotch
  const wide = drawn("wide-trousers");
  const legs = wide.modules.find((m) => m.kind === "trouser-leg"); const P = legs.mesh.positions;
  let yTop = -Infinity; for (let v = 1; v < P.length; v += 3) yTop = Math.max(yTop, P[v]);
  const front = (x, y) => { let z = -Infinity; for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v + 1] - y) < 0.6 && Math.abs(Math.abs(P[v]) - x) < 0.3) z = Math.max(z, P[v + 2]); return z; };
  for (const y of [yTop - 4, yTop - 12, yTop - 30]) assert.ok(front(2, y) - front(0, y) < 0.6, `y ${y.toFixed(0)}: no groove between the legs (${front(0, y).toFixed(2)} vs ${front(2, y).toFixed(2)})`);
  const wc = drawn("jumpsuit").modules.find((m) => m.kind === "bodice");
  assert.deepEqual(Object.keys(wc.joinRings), [], "the waistcoat has no sleeve ring to show");
  assert.deepEqual(Object.keys(drawn("tee-mini").modules.find((m) => m.kind === "bodice").joinRings), ["sleeve"]);
});
