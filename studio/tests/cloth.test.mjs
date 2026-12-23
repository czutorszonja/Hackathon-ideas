// The cloth model (cloth.js) and how it reaches the builders: a piece hangs as its maker designed it
// in the maker's cloth; another Remnant Room cloth moves the hang by the difference between the two
// cloths; the capsule's crepe and every studio colour are the reference (no factors). The
// build-level checks draw the capsule midi in three cloths on the luxe path and expect the order a
// dressmaker expects (silk hangs closer than crepe, denim stands wider), with a clean hem in all
// three (the first silk hem stood in flat facets where its flutes were clamped onto the legs).
// Run from the repository root: node --test studio/tests/cloth.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CAPSULE_CLOTH, DRAPES, allHands, clothOf, clothOfFace, stiffnessOf, suitability } from "../js/cloth.js";
import { FABRIC_OPTIONS } from "../js/fabric-options.js";
import { StudioPage } from "../js/app.js";
import { buildOutfit, clothOfDraft } from "../js/garment-mesh.js";
import { tryPiece } from "../js/collective.js";
import { pieces as MARKET } from "../js/collective-data.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const ONE = { foldCount: 1, foldDepth: 1, flareHold: 1, puffHold: 1, creaseHold: 1, sag: 1, motion: 1 };
const fresh = () => new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });

test("the capsule crepe and a studio colour are the reference: the design's own drape, no factors", () => {
  for (const id of [null, undefined, "no-such-cloth", ...CAPSULE_CLOTH]) {
    for (const d of DRAPES) {
      const c = clothOf(id, d, null);
      assert.equal(c.shop, false, `${id} is not a shop cloth`);
      assert.equal(c.moved, false);
      assert.equal(c.drape, d, `${id}: the design's drape word stands`);
      assert.deepEqual({ ...c.k }, ONE);
    }
  }
  assert.equal(clothOf(null, "nonsense").drape, "medium", "an unknown drape word reads medium");
});

test("a design in its maker's cloth is drawn as designed; the same design in another cloth moves by the difference", () => {
  const own = clothOf("silk-crepe-de-chine", "crisp", "silk-crepe-de-chine");
  assert.equal(own.shop, true); assert.equal(own.moved, false); assert.equal(own.drape, "crisp"); assert.deepEqual({ ...own.k }, ONE);
  // the capsule (made in the medium crepe) follows the chosen cloth's class
  assert.equal(clothOf("silk-crepe-de-chine", "medium", null).drape, "fluid");
  assert.equal(clothOf("rigid-denim", "medium", null).drape, "crisp");
  assert.equal(clothOf("cotton-velvet", "medium", null).drape, "medium");
  // a crisp design made in a fluid cloth, put into a crisp cloth: two classes up, clamped at crisp
  assert.equal(clothOf("rigid-denim", "fluid", "silk-crepe-de-chine").drape, "crisp");
  // a crisp design made in the (reference) crepe, put into silk: one class down
  assert.equal(clothOf("silk-crepe-de-chine", "crisp", "wool-crepe").drape, "medium");
  // factors stay within their bounds for every pair of shop cloths
  const shop = FABRIC_OPTIONS.filter((f) => !CAPSULE_CLOTH.includes(f.id));
  for (const a of shop) for (const b of shop) {
    const c = clothOf(a.id, "medium", b.id);
    assert.equal(c.moved, a.id !== b.id);
    for (const [key, v] of Object.entries(c.k)) assert.ok(v >= 0.2 && v <= 1.7, `${a.id} in place of ${b.id}: ${key} ${v}`);
  }
  assert.equal(clothOfFace({ fabric: "rigid-denim" }, "medium").drape, "crisp");
  assert.equal(clothOfFace({ colour: "ink" }, "medium").shop, false);
});

test("the hand model orders the catalogue the way the shop would (light fluid silk against heavy rigid denim)", () => {
  const H = Object.fromEntries(allHands().map((h) => [h.id, h]));
  const silk = H["silk-crepe-de-chine"]; const denim = H["rigid-denim"]; const velvet = H["cotton-velvet"]; const drill = H["cotton-drill"];
  assert.ok(silk.k.foldCount > denim.k.foldCount, "silk breaks into more folds");
  assert.ok(silk.k.motion > 1.3 && denim.k.motion < 0.85, "silk swings, denim barely moves");
  assert.ok(denim.k.flareHold > silk.k.flareHold, "denim stands a flare further out");
  assert.ok(denim.k.sag > drill.k.sag, "within a class the heavier cloth sags more between its supports");
  assert.ok(velvet.k.creaseHold < 0.45 && silk.k.creaseHold < 0.45, "pile and fluid cloth will not hold a crease");
  assert.ok(drill.k.creaseHold > 1 && denim.k.creaseHold > 1, "dry crisp cottons take a sharp crease");
  assert.ok(stiffnessOf("crisp", 400) > stiffnessOf("crisp", 120) && stiffnessOf("fluid", 400) < stiffnessOf("crisp", 120), "weight stiffens within a class, never across the class gap");
  assert.match(silk.hand, /fluid/); assert.match(denim.hand, /crisp/);
  for (const h of allHands()) if (h.shop) assert.match(h.hand, /^(light|medium weight|heavy) and (fluid|soft but stable|crisp): /, h.id);
});

test("suitability speaks the shop's words: suits, works or fights, with a reason", () => {
  assert.equal(suitability("rigid-denim", "fluid").fit, "fights");
  assert.equal(suitability("silk-crepe-de-chine", "pressed").fit, "fights");
  assert.equal(suitability("cotton-velvet", "sculpted").fit, "fights");
  assert.equal(suitability("cotton-drill", "pressed").fit, "suits");
  assert.equal(suitability("silk-crepe-de-chine", "fluid").fit, "suits");
  assert.equal(suitability("silk-crepe-de-chine", "gathered").fit, "suits");
  assert.equal(suitability("cotton-velvet", "gathered").fit, "fights");
  assert.equal(suitability("ponte-roma", "tailored").fit, "works");
  assert.equal(suitability(null, "crisp").fit, "works");
  for (const f of FABRIC_OPTIONS) for (const c of ["crisp", "fluid", "gathered", "pressed", "tailored", "sculpted", "medium"]) {
    const s = suitability(f.id, c);
    assert.ok(["suits", "works", "fights"].includes(s.fit) && typeof s.why === "string" && s.why.length > 8, `${f.id} ${c}`);
  }
});

/** The capsule midi outfit in a cloth (null: the studio crepe), drawn on the luxe path. */
function midiIn(cloth) {
  const p = fresh();
  assert.equal(p.loadSample("capsule", { fitting: true }).ok, true);
  assert.equal(p.assemble({ do: "attach", piece: "n-midi" }).ok, true);
  if (cloth) {
    const i = p.modules.findIndex((m) => m.uid === "n-midi");
    assert.equal(p.setCloth(i, { side1: cloth, side2: cloth }).ok, true, JSON.stringify(cloth));
  }
  const drafts = p.previewDrafts();
  return { drafts, built: buildOutfit(drafts, prof, { display: "luxe" }) };
}
/** Hem band of a module: mean radius about the figure's axis, and the buckets with stacked or inward cloth. */
function hemBand(m) {
  const P = m.mesh.positions; const N = m.mesh.normals;
  let yMin = Infinity; for (let v = 1; v < P.length; v += 3) yMin = Math.min(yMin, P[v]);
  const NB = 72; const B = Array.from({ length: NB }, () => []);
  for (let v = 0; v < P.length; v += 3) {
    const y = P[v + 1]; if (y > yMin + 2.5) continue;
    const x = P[v]; const z = P[v + 2] + 0.8; const r = Math.hypot(x, z);
    const b = Math.floor(((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * NB) % NB;
    B[b].push({ r, nIn: N ? (N[v] * x + N[v + 2] * z) / (r || 1) : 0 });
  }
  let sum = 0; let n = 0; let bad = 0;
  for (const q of B) {
    if (!q.length) continue;
    const rs = q.map((e) => e.r); sum += rs.reduce((a, b) => a + b); n += rs.length;
    const spread = Math.max(...rs) - Math.min(...rs); const inward = q.filter((e) => e.nIn < -0.3).length;
    if (spread > 1.6 || inward > q.length * 0.3) bad++;
  }
  return { meanR: sum / Math.max(1, n), bad };
}

test("the capsule midi in silk hangs closer than in crepe, in denim stands wider, and every hem is clean", () => {
  const crepe = midiIn(null);
  const silk = midiIn({ fabric: "silk-crepe-de-chine", colour: "ivory" });
  const denim = midiIn({ fabric: "rigid-denim", colour: "indigo" });
  const length = (o) => o.built.modules.find((m) => m.kind === "skirt-length");
  // what reaches the builder
  assert.equal(clothOfDraft(crepe.drafts.find((d) => d.kind === "skirt-length")).moved, false);
  const cs = length(silk).cloth; const cd = length(denim).cloth;
  assert.equal(cs.moved, true); assert.equal(cs.drape, "fluid");
  assert.equal(cd.moved, true); assert.equal(cd.drape, "crisp");
  assert.ok(length(silk).mesh.motionScale > 1.5 && length(denim).mesh.motionScale < 0.7, "silk swings, denim barely moves");
  // the hang
  const hC = hemBand(length(crepe)); const hS = hemBand(length(silk)); const hD = hemBand(length(denim));
  assert.ok(hS.meanR < hC.meanR - 1, `silk closer: ${hS.meanR.toFixed(2)} vs crepe ${hC.meanR.toFixed(2)}`);
  assert.ok(hD.meanR > hC.meanR + 0.5, `denim wider: ${hD.meanR.toFixed(2)} vs crepe ${hC.meanR.toFixed(2)}`);
  for (const [name, h] of [["crepe", hC], ["silk", hS], ["denim", hD]]) assert.equal(h.bad, 0, `${name}: hem buckets with stacked or inward cloth`);
  // the capsule pieces in the studio crepe carry no factors
  for (const m of crepe.built.modules) if (m.cloth) assert.equal(m.cloth.moved, false, m.kind);
});

test("a marketplace design in its maker's cloth is drawn as designed; moved to another cloth, its hand follows", () => {
  const withLegs = MARKET.find((pc) => Array.isArray(pc.parts) && pc.parts.some((q) => q.kind === "trouser-leg") && typeof pc.fabric === "string" && !CAPSULE_CLOTH.includes(pc.fabric.split("/")[0]));
  assert.ok(withLegs, "a marketplace trouser leg in a shop cloth");
  const p = fresh();
  const r = tryPiece(p, withLegs.id);
  assert.equal(r.ok, true, r.message || r.reason);
  const drafts = p.previewDrafts();
  const leg = drafts.find((d) => d.kind === "trouser-leg" && String(d.uid).startsWith("mk-"));
  assert.ok(leg, "the leg is worn");
  assert.equal(leg.madeIn, withLegs.fabric.split("/")[0], "the draft carries the maker's cloth");
  assert.equal(clothOfDraft(leg).moved, false, "in the maker's cloth: as designed");
  const i = p.modules.findIndex((m) => m.uid === leg.uid);
  const other = withLegs.fabric.startsWith("silk-crepe-de-chine") ? { fabric: "rigid-denim", colour: "indigo" } : { fabric: "silk-crepe-de-chine", colour: "black" };
  assert.equal(p.setCloth(i, { side1: other, side2: other }).ok, true);
  const moved = clothOfDraft(p.previewDrafts().find((d) => d.uid === leg.uid));
  assert.equal(moved.moved, true);
  assert.equal(moved.id, other.fabric);
});
