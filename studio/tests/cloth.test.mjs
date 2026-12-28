// The cloth model (cloth.js) and how it reaches the builders: a piece hangs as its maker designed it
// in the maker's cloth; another Remnant Room cloth moves the hang by the difference between the two
// cloths; the capsule's crepe and every studio colour are the reference (no factors). The
// build-level checks draw the capsule midi in three cloths on the luxe path and expect the order a
// dressmaker expects (silk hangs closer than crepe, denim stands wider), with a clean hem in all
// three (the first silk hem stood in flat facets where its flutes were clamped onto the legs).
// Run from the repository root: node --test studio/tests/cloth.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CAPSULE_CLOTH, DRAPES, allHands, clothOf, clothOfFace, constructionWord, stiffnessOf, suitability, weightBand } from "../js/cloth.js";
import { character, fabricWhy, hangNote } from "../js/stylist.js";
import { cloth as swatchOf, fabrics as swatches } from "../js/swatches.js";
import { FABRIC_OPTIONS } from "../js/fabric-options.js";
import { StudioPage } from "../js/app.js";
import { buildOutfit, clothOfDraft } from "../js/garment-mesh.js";
import { tryPiece } from "../js/collective.js";
import { pieces as MARKET } from "../js/collective-data.js";
import { mannequinProfile } from "../js/mannequin.js";
import { draftModule } from "../js/garments/index.js";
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

// ---------------------------------------------------------------- what the review of 23 Dec 2026 found

test("the capsule crepe on a design made in another cloth is a cloth like any other: moved from the maker's cloth", () => {
  // tide is made in ivory silk crepe de chine and designed fluid: in a studio colour (the crepe) it is not "as designed"
  for (const id of [null, ...CAPSULE_CLOTH]) {
    const c = clothOf(id, "fluid", "silk-crepe-de-chine");
    assert.equal(c.moved, true, `${id}: the hang differs from the design's own`);
    assert.equal(c.shop, false, "the crepe keeps the studio materials");
    assert.equal(c.drape, "medium", "a fluid silk design in the medium crepe hangs one class firmer");
    assert.match(c.hand, /^medium weight and soft but stable: /);
    assert.notDeepEqual({ ...c.k }, ONE);
  }
  // a design made in the crepe itself (atlas, meridian) and the capsule are as designed in it
  assert.equal(clothOf(null, "crisp", "wool-crepe").moved, false);
  assert.equal(clothOf("oxblood-crepe", "medium", "wool-crepe").moved, false);
  assert.equal(clothOf(null, "medium", null).hand, null);
  // on the stage: a marketplace leg styled into the look's studio colour is drawn in the crepe's class and says so
  const item = MARKET.find((pc) => pc.id === "tide");
  const p = new StudioPage(); assert.equal(p.loadSample("capsule", { fitting: true }).ok, true);
  assert.equal(tryPiece(p, item.id).ok, true);
  const leg = p.previewDrafts().find((d) => String(d.uid).startsWith("mk-tide"));
  const face = leg.faces[leg.faceOut || "side1"];
  assert.notEqual(typeof face.fabric, "string", "the stylist put the leg into the look's studio colour");
  const c = clothOfDraft(leg);
  assert.equal(c.moved, true); assert.equal(c.drape, "medium");
  const row = p.piecesInLook().find((m) => m.uid === leg.uid);
  assert.ok(row && row.cloth, "the piece's facts carry its cloth");
  assert.equal(row.cloth.modelled, true);
  assert.equal(row.cloth.madeIn, "silk-crepe-de-chine");
  assert.match(row.cloth.hand, /^medium weight and soft but stable: holds a clean line/);
  assert.doesNotMatch(row.cloth.hand, /designed in/);
  // the capsule's own pieces are in the crepe they were designed in, and say so
  const own = p.piecesInLook().find((m) => m.cloth && !String(m.uid).startsWith("mk-"));
  assert.equal(own.cloth.modelled, false);
  assert.match(own.cloth.hand, /the capsule crepe the piece was designed in$/);
});

test("the hand words describe the cloth itself, whoever's design it is on", () => {
  const shop = FABRIC_OPTIONS.filter((f) => !CAPSULE_CLOTH.includes(f.id));
  const tail = (h) => h.slice(h.indexOf(": ") + 2).split(", ").slice(1).join(", "); // the bits after how it falls
  for (const f of shop) {
    const seen = new Map();
    for (const m of [null, ...shop.map((x) => x.id)]) for (const d of DRAPES) {
      if (m === f.id) continue;
      const c = clothOf(f.id, d, m);
      const key = c.drape; // the same cloth drawn in the same class says the same of itself
      if (!seen.has(key)) seen.set(key, tail(c.hand));
      assert.equal(tail(c.hand), seen.get(key), `${f.id} on a ${d} design made in ${m}`);
      assert.ok(c.hand.startsWith(`${weightBand(f.weightGsm)} and `), `${f.id}: the weight is the cloth's own`);
    }
  }
  // a light fluid cloth never "barely moves"; a heavy rigid one never "swings"
  for (const m of [null, "cotton-poplin", "rigid-denim", "silk-crepe-de-chine"]) {
    if (m !== "viscose-challis") assert.doesNotMatch(clothOf("viscose-challis", "medium", m).hand, /barely moves|broad folds/);
    assert.doesNotMatch(clothOf("rigid-denim", "medium", m === "rigid-denim" ? null : m).hand, /swings|fine ripples|gathers fall soft/);
  }
  assert.match(clothOf("viscose-challis", "medium", "cotton-poplin").hand, /swings as you move/);
  assert.match(clothOf("rigid-denim", "medium", "cotton-drill").hand, /barely moves/);
});

test("a knit or a pile cloth is never drawn crisper than itself", () => {
  for (const id of ["ponte-roma", "stretch-denim", "cotton-velvet"]) for (const m of [null, "wool-crepe", "silk-crepe-de-chine", "viscose-challis"]) {
    const c = clothOf(id, "crisp", m);
    assert.notEqual(c.drape, "crisp", `${id} on a crisp design made in ${m}`);
    assert.doesNotMatch(c.hand, /crisp|stands away/);
  }
  // in its maker's own cloth a design is still drawn as its maker designed it (orb: crisp balloon legs in velvet)
  assert.equal(clothOf("cotton-velvet", "crisp", "cotton-velvet").drape, "crisp");
});

test("a maker's own cloth suits the maker's own cut; a lining is not an outer cloth", () => {
  for (const item of MARKET) {
    if (typeof item.fabric !== "string") continue;
    const own = item.fabric.split("/")[0];
    for (const part of item.parts) {
      const s = suitability(own, constructionWord(part), own);
      assert.equal(s.fit, "suits", `${item.id} ${part.kind} in its own ${own}: ${s.why}`);
      assert.match(s.why, /designer’s own choice/);
    }
  }
  assert.equal(suitability("cupro-lining", "fluid").fit, "fights");
  assert.match(suitability("cupro-lining", "fluid").why, /lining/);
  // without the maker's cloth the judgement is the cloth's own (unchanged)
  assert.equal(suitability("cotton-velvet", "sculpted").fit, "fights");
});

test("a bodice's words promise nothing the stage does not draw", () => {
  for (const f of FABRIC_OPTIONS.filter((x) => !CAPSULE_CLOTH.includes(x.id))) for (const m of [null, "cotton-poplin", "silk-crepe-de-chine"]) {
    if (m === f.id) continue;
    const h = clothOf(f.id, "medium", m, "bodice").hand;
    assert.doesNotMatch(h, /ripples|swings|gathers|folds|barely moves|stands away/, `${f.id}: ${h}`);
    assert.match(h, /: (lies close to the body|holds its shape on the body|sits clean on the body)$/);
  }
  // a skirt length in the same cloth keeps its full words
  assert.match(clothOf("viscose-challis", "medium", null, "skirt-length").hand, /fine ripples/);
});

test("one construction word for a part, wherever it is read", () => {
  const part = (id, kind) => MARKET.find((pc) => pc.id === id).parts.find((q) => q.kind === kind);
  assert.equal(constructionWord(part("curtain", "skirt-length")), "gathered");
  assert.equal(constructionWord(part("orb", "trouser-leg")), "gathered", "a balloon leg is gathered into its cuff");
  assert.equal(constructionWord(part("lagoon", "sleeve")), "gathered");
  assert.equal(constructionWord(part("vesper", "sleeve")), "gathered", "a bishop sleeve");
  assert.equal(constructionWord(part("meridian", "trouser-leg")), "crisp");
  assert.equal(constructionWord(null), "medium");
  assert.equal(constructionWord({ drape: "fluid" }, { gatherRatio: 1.6 }), "gathered");
});

test("the stylist's words and the stage agree: one weight band, one default class, no repeated phrase", () => {
  let said = 0;
  for (const sw of (typeof swatches === "function" ? swatches() : swatches)) {
    const key = sw.key || `${sw.fabric}/${sw.colour}`;
    const f = swatchOf(key); if (!f || !f.weightGsm) continue;
    const words = character(key);
    assert.doesNotMatch(words, /mid-weight|weighty/, key);
    assert.ok(words.startsWith(weightBand(f.weightGsm)), `${key}: "${words}" opens with the cloth model's weight band`);
    said += 1;
  }
  assert.ok(said > 10, "every swatch was read");
  // a design without a drape word is drawn at medium, and the hang note describes that drawing
  for (const item of MARKET) {
    if (typeof item.fabric !== "string") continue;
    const part = item.parts.find((q) => q.kind === "skirt-length" || q.kind === "trouser-leg") || item.parts[0];
    for (const key of ["cotton-chambray/sky", "silk-crepe-de-chine/ivory", "rigid-denim/indigo"]) {
      if (!swatchOf(key) || key === item.fabric) continue;
      const note = hangNote(item.fabric, key, part.drape || null);
      const why = fabricWhy(item, key);
      if (note) {
        assert.ok(why.endsWith(note), `${item.id} in ${key}: the reason carries the same hang note the rows carry`);
        const drawn = clothOf(key.split("/")[0], part.drape || null, item.fabric.split("/")[0]);
        assert.ok(note.endsWith(`${drawn.hand.slice(drawn.hand.indexOf(": ") + 2)}.`), `${item.id} in ${key}: the note is the drawn hang`);
        assert.doesNotMatch(note, /it would be (light|medium weight|heavy) and/);
      }
    }
  }
});

// ---------------------------------------------------------------- soft shade and the lip hem (24 Dec 2026)
// The soft shade (garment-mesh aoShade) used to run only while every piece worn was a capsule piece: one
// marketplace piece in the look and its folds, its waist lap and the side under the arm were lit flat.

const LUXE = { display: "luxe" };
const LOOK_M = { heightCm: 175, height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const draftPart = (part, band = "B") => draftModule(part.kind, { cut: part.cut, drape: part.drape, measurements: LOOK_M, fit: { mode: "band", band } }).draft;
const designed = (id) => MARKET.find((p) => p.id === id).parts.map((q) => draftPart(q));

test("every piece of a marketplace look carries the soft shade, dark where cloth lies over cloth", () => {
  const out = buildOutfit([...designed("noir"), ...designed("vesper"), ...designed("opera")], mannequinProfile(LOOK_M), LUXE);
  assert.ok(out.modules.length >= 4);
  for (const m of out.modules) {
    const ao = m.mesh.aoShade;
    assert.ok(ao && ao.length === m.mesh.positions.length / 3, `${m.kind}: one value per vertex`);
    let lo = 1, hi = 0; for (const v of ao) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    assert.ok(lo >= 0.55 - 1e-6 && hi <= 1, `${m.kind}: ${lo} to ${hi}`);
    assert.ok(lo < 0.95 && hi > 0.99, `${m.kind}: some cloth is shaded and some is open`);
  }
  // the skirt just under the top's hem is darker than the skirt a hand's width below it
  const top = out.modules.find((m) => m.kind === "bodice"), skirt = out.modules.find((m) => m.kind === "skirt-base");
  let hem = Infinity; for (let v = 0; v < top.mesh.positions.length; v += 3) if (Math.abs(top.mesh.positions[v]) < 4 && top.mesh.positions[v + 2] > 0) hem = Math.min(hem, top.mesh.positions[v + 1]);
  const mean = (a, b) => { let s = 0, n = 0; const P = skirt.mesh.positions; for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v]) < 4 && P[v + 2] > 4 && P[v + 1] < a && P[v + 1] > b) { s += skirt.mesh.aoShade[v / 3]; n++; } assert.ok(n > 3); return s / n; };
  assert.ok(mean(hem, hem - 1.5) < mean(hem - 6, hem - 10) - 0.1, "the lap casts a soft shade");
});

test("a length zipped under a lip hem lies under the lip, and is in its shade below the edge", () => {
  const ledger = MARKET.find((p) => p.id === "ledger");
  const build = (hemLip) => buildOutfit([draftPart({ kind: "skirt-base", cut: hemLip ? { hemLip: true } : {} }), draftPart(ledger.parts[1])], mannequinProfile(LOOK_M), LUXE);
  const lipped = build(true), plain = build(false);
  const base = lipped.modules.find((m) => m.kind === "skirt-base"), len = lipped.modules.find((m) => m.kind === "skirt-length"), was = plain.modules.find((m) => m.kind === "skirt-length");
  assert.equal(base.lipCm, 4);
  assert.equal(plain.modules.find((m) => m.kind === "skirt-base").lipCm, undefined);
  // by angle: the base's radius at the lip and the length's at the same height
  const NB = 36, bin = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NB) % NB) + NB) % NB;
  const edge = new Array(NB).fill(Infinity), B = base.mesh.positions, L = len.mesh.positions;
  for (let v = 0; v < B.length; v += 3) { const k = bin(B[v], B[v + 2]); edge[k] = Math.min(edge[k], B[v + 1]); }
  const outer = edge.map((y, k) => { let r = 0; for (let v = 0; v < B.length; v += 3) if (bin(B[v], B[v + 2]) === k && B[v + 1] < y + 4.5) r = Math.max(r, Math.hypot(B[v], B[v + 2])); return r; });
  let covered = 0;
  for (let v = 0; v < L.length; v += 3) {
    const k = bin(L[v], L[v + 2]); if (!(L[v + 1] > edge[k] + 0.2)) continue; covered++;
    assert.ok(Math.hypot(L[v], L[v + 2]) < outer[k], "no covered cloth stands outside the lip");
  }
  assert.ok(covered > 40, `${covered} covered vertices`);
  const shade = (lo, hi) => { let s = 0, n = 0; for (let v = 0; v < L.length; v += 3) { const d = edge[bin(L[v], L[v + 2])] - L[v + 1]; if (d > lo && d < hi) { s += len.mesh.aoShade[v / 3]; n++; } } return s / n; };
  assert.ok(shade(0, 1) < 0.75, `just under the edge: ${shade(0, 1).toFixed(2)}`);
  assert.ok(shade(4, 8) > 0.93, `clear of it: ${shade(4, 8).toFixed(2)}`);
  // well below the lip the length is exactly the length it was
  assert.equal(L.length, was.mesh.positions.length);
  let moved = 0; for (let v = 0; v < L.length; v += 3) if (L[v + 1] < Math.min(...edge) - 6 && Math.hypot(L[v] - was.mesh.positions[v], L[v + 1] - was.mesh.positions[v + 1], L[v + 2] - was.mesh.positions[v + 2]) > 0.3) moved++;
  assert.equal(moved, 0, "the hem half of the length does not move");
});

// ---------------------------------------------------------------- a piece that fits is drawn closed (24 Dec 2026)
// A set-in crown and a close sleeve were held to the usual 0.55 cm of air all round. Where their pattern gives
// less, the ring could not close: every set-in top was drawn with a slit at the shoulder point and told its
// wearer it was 1.2 cm too small, on the very body it was drafted for.

test("no design is drawn open, or called too small, on a body in its own band", () => {
  const bodies = [[LOOK_M, "B"], [{ heightCm: 165, height: 165, bust: 106, waist: 88, hip: 112, hipDepth: 20.5 }, "D"]];
  for (const [M, band] of bodies) {
    const profile = mannequinProfile(M), draft = (part) => draftModule(part.kind, { cut: part.cut, drape: part.drape, measurements: M, fit: { mode: "band", band } }).draft;
    for (const item of MARKET) {
      const kinds = item.parts.map((q) => q.kind); if (!kinds.includes("bodice") && !kinds.includes("sleeve")) continue;
      const drafts = item.parts.map(draft); if (!kinds.includes("bodice")) drafts.unshift(draft({ kind: "bodice", cut: {} }));
      const out = buildOutfit(drafts, profile, LUXE);
      for (const m of out.modules) assert.ok(!(m.openCm > 0.05), `${item.id} ${m.kind}, band ${band}: open by ${m.openCm} cm`);
      for (const f of out.fits) assert.doesNotMatch(f.message, /too small for this body/, `${item.id} ${f.kind}, band ${band}`);
    }
  }
});

test("nor on the site's own path: every design tried on the sample look, with the visitor's own arm girth", () => {
  for (const arm of [30, 26]) for (const item of MARKET) {
    const page = fresh(); assert.equal(page.loadSample("capsule", { fitting: true }).ok, true);
    page.measurements = { ...page.measurements, upperArm: arm }; if (!tryPiece(page, item.id).ok) continue;
    const m = page.measurements, body = mannequinProfile({ heightCm: m.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth, upperArm: m.upperArm });
    const out = buildOutfit(page.previewDrafts(), body, LUXE);
    for (const x of out.modules) assert.ok(!(x.openCm > 0.05), `${item.id} ${x.kind}, arm ${arm} cm: open by ${x.openCm} cm`);
    // near the arm, never in it
    for (const x of out.modules.filter((q) => q.kind === "sleeve")) { let near = Infinity; for (let i = 0; i < x.mesh.vertexCount; i += 3) if (!x.mesh.hidden[i]) near = Math.min(near, body.clearance([x.mesh.positions[3 * i], x.mesh.positions[3 * i + 1], x.mesh.positions[3 * i + 2]])); assert.ok(near > 0.05, `${item.id}, arm ${arm} cm: ${near} cm from the arm`); }
  }
});

test("a sleeve that really is too small still opens and still says so", () => {
  const small = draftModule("sleeve", { cut: { sleeve: { profile: "straight", length: "wrist" } }, measurements: LOOK_M, fit: { mode: "band", band: "A" } }).draft;
  const M = { heightCm: 170, height: 170, bust: 132, waist: 114, hip: 138, hipDepth: 21 };
  const out = buildOutfit([draftModule("bodice", { cut: {}, measurements: LOOK_M, fit: { mode: "band", band: "A" } }).draft, small], mannequinProfile(M), LUXE);
  assert.ok(out.modules.find((m) => m.kind === "sleeve").openCm > 1);
  assert.notEqual(out.fits.find((f) => f.kind === "sleeve").status, "fits");
});
