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

// BUILD-CAPSULE §1.3, copied as literals: the cut table is the contract (since docs/PROGRESS.md D15 the two bases have a lap hem)
const CUTS = {
  "n-tee": { kind: "bodice", cut: { body: { length: "waist", fit: "fitted", closure: "back-zip", waistLap: true }, neck: { style: "crew" }, shoulder: { style: "cap" }, hem: { shape: "level" } }, faces: ["pearl", "black"] },
  "n-waistcoat": { kind: "bodice", cut: { body: { length: "waist", fit: "fitted", closure: "cf-zip", waistLap: true }, neck: { style: "v", depthCm: 14, widthCm: 7 }, shoulder: { style: "none" }, hem: { shape: "level" } }, faces: ["caramel", "oxblood"] },
  "n-sleeves": { kind: "sleeve", cut: { sleeve: { length: "wrist", profile: "straight", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-elbow": { kind: "sleeve", cut: { sleeve: { length: "elbow", profile: "straight", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-bell": { kind: "sleeve", cut: { sleeve: { length: "three-quarter", profile: "custom", shape: { elbow: 0.8, wrist: 0.95, hem: 1.2 }, folds: "flared", cuff: { type: "none" } } }, faces: ["pearl", "black"] },
  "n-mini": { kind: "skirt-base", cut: { pleats: { style: "none" }, hemLip: true }, faces: ["black", "caramel"] },
  "n-knee": { kind: "skirt-length", cut: { skirt: { length: "knee", silhouette: "pencil", taper: 0.85 }, slits: [{ at: "cb", heightCm: 15 }] }, faces: ["black", "caramel"] },
  "n-midi": { kind: "skirt-length", cut: { skirt: { length: "midi", silhouette: "a-line" } }, faces: ["black", "caramel"] },
  "n-shorts": { kind: "shorts-base", cut: { hemLip: true }, faces: ["black", "caramel"] },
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
  assert.equal(C.HEADLINE, "A few pieces. Endless outfits.");
  assert.equal(C.CAPSULE_COUNT, "12 pieces, 47 garments");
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
  // a capsule look from the collection (PRESETS opens on the six capsule looks) stays on the capsule draw path
  const looks = new Set(C.CAPSULE_LOOKS.map((l) => l.id));
  assert.ok(looks.has(pg.presets[0].id), "the ready-made looks open on a capsule look");
  assert.equal(pg.usePreset(pg.presets[0].id).ok, true);
  assert.equal(proofCut(), true, "a capsule look is all capsule pieces");
  const legacy = pg.presets.find((p) => !looks.has(p.id));
  const id = legacy && legacy.id;
  assert.ok(id, "a ready-made look of other pieces to compare with");
  assert.equal(pg.usePreset(id).ok, true);
  assert.equal(proofCut(), false, "a ready-made look of other pieces keeps the standard draw path");
  pg.loadSample("capsule");
  assert.equal(proofCut(), true);
});

test("the capsule cut draws what the cuts say: the midi flares (A-line), the wide legs part from the fork as two tubes, the waistcoat shows no sleeve zip", () => {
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
  // the wide legs (C4A, after the C2 review): two pressed tubes parted from the fork, not one column.
  // Below the crotch the cloth within 1.5 cm of the centre line is at most 16 cm deep at half the leg
  // and 13.5 cm at three quarters (a column wall reads 18-22 cm), and the hem falls inside the hip.
  const wide = drawn("wide-trousers");
  const legs = wide.modules.find((m) => m.kind === "trouser-leg"); const P = legs.mesh.positions;
  let yTop = -Infinity; let yBot = Infinity; for (let v = 1; v < P.length; v += 3) { yTop = Math.max(yTop, P[v]); yBot = Math.min(yBot, P[v]); }
  const wall = (y) => { let lo = Infinity; let hi = -Infinity; for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v + 1] - y) < 0.6 && Math.abs(P[v]) < 1.5) { lo = Math.min(lo, P[v + 2]); hi = Math.max(hi, P[v + 2]); } return hi > lo ? hi - lo : 0; };
  for (const [f, cap] of [[0.5, 16], [0.75, 13.5]]) { const y = yTop - (yTop - yBot) * f; assert.ok(wall(y) <= cap, `y ${y.toFixed(0)}: cloth by the centre line ${wall(y).toFixed(1)} cm deep (a column wall if over ${cap})`); }
  let hx = 0; for (const p of wide.fit.torsoPolyAt(wide.fit.hipY)) hx = Math.max(hx, Math.abs(p[0]));
  let hemX = 0; for (let v = 0; v < P.length; v += 3) if (P[v + 1] < yBot + 1.5) hemX = Math.max(hemX, Math.abs(P[v]));
  assert.ok(hemX < hx, `the wide hem's outer edge (${hemX.toFixed(1)} cm) falls inside the hip (${hx.toFixed(1)})`);
  const wc = drawn("jumpsuit").modules.find((m) => m.kind === "bodice");
  assert.deepEqual(Object.keys(wc.joinRings), [], "the waistcoat has no sleeve ring to show");
  assert.deepEqual(Object.keys(drawn("tee-mini").modules.find((m) => m.kind === "bodice").joinRings), ["sleeve"]);
});

// ---------- C2C: the six looks, usePreset, the shelf rows (BUILD-CAPSULE §1.7, K9) ----------

test("CAPSULE_LOOKS: the six looks of §1.7 in order, each valid and named by the rule; together all twelve pieces, the Oxblood face exactly once", () => {
  assert.deepEqual(C.CAPSULE_LOOKS.map((l) => [l.id, l.name]), [
    ["tee-mini", "Tee + mini"], ["midi-dress", "Long-sleeve midi dress"], ["evening", "Waistcoat + pencil skirt"],
    ["trousers", "Elbow-sleeve top + slim trousers"], ["jumpsuit", "Waistcoat wide-leg jumpsuit"], ["bermudas", "Bell-sleeve top + bermudas"],
  ]);
  const mod = (uid) => { const p = C.pieceByUid(uid); return { uid, kind: p.kind, cut: p.cut }; };
  const pg = page();
  for (const look of C.CAPSULE_LOOKS) {
    assert.ok(look.wear.every((w) => C.pieceByUid(w.uid) && ["side1", "side2"].includes(w.face)), look.id);
    // a capsule garment (one of the 47) that canAttach builds, bases first
    assert.ok(C.CAPSULE_GARMENTS.some((g) => g.key === C.garmentKey(look.wear.map((w) => w.uid))), `${look.id} is one of the 47`);
    const worn = [];
    for (const w of [...look.wear].sort((a, b) => Number(!!BASE_FOR[C.pieceByUid(a.uid).kind]) - Number(!!BASE_FOR[C.pieceByUid(b.uid).kind]))) {
      const r = canAttach(mod(w.uid), worn);
      assert.equal(r.ok, true, `${look.id}: ${w.uid} ${r.reason}`);
      worn.push(mod(w.uid));
    }
    assert.equal(C.garmentName(look.wear).label, look.name, `${look.id}: its name is the naming rule's`);
    const r = pg.usePreset(look.id);
    assert.equal(r.ok, true, `${look.id}: ${r.reason}`);
    assert.deepEqual(pg.modules.map((m) => [m.uid, m.faceOut || "side1"]), look.wear.map((w) => [w.uid, w.face]), `${look.id}: the pieces and faces`);
    assert.equal(pg.getState().look.name, look.name);
    assert.equal(proofCut(), true, `${look.id}: the capsule draw path`);
    assert.deepEqual(pg.setAside, [], look.id);
  }
  const used = new Set(C.CAPSULE_LOOKS.flatMap((l) => l.wear.map((w) => w.uid)));
  assert.deepEqual([...used].sort(), C.CAPSULE_PIECES.map((p) => p.uid).sort(), "all twelve pieces");
  const oxblood = C.CAPSULE_LOOKS.flatMap((l) => l.wear).filter((w) => C.faceColour(w.uid, w.face) === "oxblood");
  assert.deepEqual(oxblood, [{ uid: "n-waistcoat", face: "side2" }], "the Oxblood face once");
  assert.equal(C.lookById("evening").name, "Waistcoat + pencil skirt");
  assert.equal(C.lookById("orbit"), null);
  // the check outfits start with the six looks (the render scripts shoot them all)
  assert.deepEqual(C.CHECK_OUTFITS.slice(0, 6).map((o) => [o.id, o.wear]), C.CAPSULE_LOOKS.map((l) => [l.id, l.wear]));
});

test("K9: usePreset of a capsule look is loadSample('capsule', {wear}); the counter reads 12 pieces and 47 garments", () => {
  const pg = page();
  const calls = [];
  const orig = pg.loadSample.bind(pg);
  pg.loadSample = (id, opts) => { calls.push([id, opts]); return orig(id, opts); };
  const r = pg.usePreset("jumpsuit");
  assert.equal(r.ok, true);
  assert.deepEqual(calls, [["capsule", { wear: C.lookById("jumpsuit").wear.map((w) => ({ ...w })) }]]);
  assert.equal(pg.sample.active, true);
  const c = pg.counter();
  assert.deepEqual(c, { worn: 3, found: c.found, pieces: 12, garments: 47 });
  assert.ok(c.found >= 1);
  assert.deepEqual(pg.getState().assembly.counter, c);
  assert.equal(pg.getState().assembly.garment.label, "Waistcoat wide-leg jumpsuit");
  // an unknown id is still refused with the presets' words
  assert.equal(pg.usePreset("no-such-look").ok, false);
});

test("the shelf rows: every piece has a row; Swap names the worn piece of its kind; a piece with nothing to zip onto says what it needs", () => {
  assert.deepEqual(C.SHELF_GROUPS.map((g) => g.label), ["Tops", "Sleeves", "Skirt lengths", "Shorts and legs"]);
  for (const p of C.CAPSULE_PIECES) assert.ok(C.SHELF_GROUPS.some((g) => g.kinds.includes(p.kind)), p.uid);
  const pg = page();
  pg.loadSample("capsule");
  pg.assemble({ do: "attach", piece: "n-sleeves" });
  const rows = Object.fromEntries(pg.availableRows().map((r) => [r.uid, r]));
  assert.deepEqual([rows["n-waistcoat"].group, rows["n-elbow"].group, rows["n-knee"].group, rows["n-wide"].group], ["tops", "sleeves", "skirt", "trousers"]);
  assert.equal(rows["n-elbow"].chip, "Elbow · straight");
  assert.equal(rows["n-elbow"].code, "occupied");
  assert.deepEqual(rows["n-elbow"].swap, { uid: "n-sleeves", name: "Long sleeves", ok: true });
  assert.deepEqual(rows["n-waistcoat"].swap, { uid: "n-tee", name: "Crew top", ok: true });
  assert.deepEqual(rows["n-shorts"].swap, { uid: "n-mini", name: "Mini", ok: true });
  assert.equal(rows["n-knee"].ok, true);
  assert.equal(rows["n-wide"].needs, "Needs the shorts");
  assert.equal(rows["n-bermuda"].code, "place");
  // the waistcoat on: every sleeve pair needs the crew top
  pg.assemble({ do: "swap", piece: "n-tee", with: "n-waistcoat" });
  for (const uid of ["n-sleeves", "n-elbow", "n-bell"]) {
    const r = pg.availableRows().find((x) => x.uid === uid);
    assert.deepEqual([r.code, r.needs, r.reason], ["missing-join", "Needs the crew top", "The waistcoat has no sleeve zip. The crew top does."], uid);
  }
  // the shorts on: the lengths need the mini
  pg.assemble({ do: "swap", piece: "n-mini", with: "n-shorts" });
  assert.equal(pg.availableRows().find((x) => x.uid === "n-midi").needs, "Needs the mini");
  // a swap is like for like: legs for a length is refused in plain words
  pg.assemble({ do: "attach", piece: "n-wide" });
  const bad = pg.assemble({ do: "swap", piece: "n-wide", with: "n-midi" });
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /can't be swapped/);
  const ok = pg.assemble({ do: "swap", piece: "n-wide", with: "n-trouser" });
  assert.equal(ok.message, "Same shorts, new legs. Slim ankle legs in place of the wide legs, at the same zip.");
});

test("removing a base takes its extensions to the shelf, said in one line; an attach and a remove tell the stage what slid", () => {
  const pg = page();
  pg.loadSample("capsule");
  pg.assemble({ do: "attach", piece: "n-midi" });
  assert.deepEqual(pg.assemblyMotion && [pg.assemblyMotion.attach, pg.assemblyMotion.remove, pg.assemblyMotion.version], [["n-midi"], [], pg.version]);
  const r = pg.assemble({ do: "remove", piece: "n-mini" });
  assert.equal(r.message, "Mini is off, and the midi length with it. Say “put them back” and they zip on again.");
  assert.deepEqual(r.changed.sort(), ["n-midi", "n-mini"]);
  assert.ok(["n-mini", "n-midi"].every((u) => pg.available.some((m) => m.uid === u)));
  assert.deepEqual([pg.assemblyMotion.attach, pg.assemblyMotion.remove.sort()], [[], ["n-midi", "n-mini"]]);
  pg.assemble({ do: "attach", piece: "n-shorts" });
  const sw = pg.assemble({ do: "swap", piece: "n-shorts", with: "n-mini" });
  assert.equal(sw.ok, true);
  assert.deepEqual([pg.assemblyMotion.attach, pg.assemblyMotion.remove], [["n-mini"], ["n-shorts"]]);
  pg.assemble({ do: "reverse", piece: "n-mini" });
  assert.equal(pg.assemblyMotion, null, "a reverse slides nothing");
  // a plural base: "Shorts are off, and the … with them"
  const q = page();
  q.usePreset("bermudas");
  assert.match(q.assemble({ do: "remove", piece: "n-shorts" }).message, /^Shorts are off, and the .+ legs with them\. Say “put them back” and they zip on again\.$/);
});
