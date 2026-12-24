// The atelier pieces: one pair of tailored shorts and three legs that zip on inside its hem, each a garment of its
// own, all meeting at the one ring (studio/js/decor/trousers.js RING). Run from the repository root with
// node --test studio/tests/atelier.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { pieces, tryPiece, suggestedCloth, lookup, browse, matchBrief } from "../js/collective.js";
import { cloth, wornCloth } from "../js/swatches.js";
import { ATELIER, RING, ringOf, trousers } from "../js/decor/trousers.js";
import { recipeFor } from "../js/decor.js";
import { draftModule } from "../js/garments/index.js";
import { joinCircumference } from "../js/standard.js";
import { joinSideFacts, pairFacts } from "../js/join-facts.js";
import { CAPSULE_PIECES as CAPSULE } from "../js/capsule.js";

const ids = [ATELIER.shorts, ...ATELIER.legs];
const by = (id) => pieces.find((p) => p.id === id);

test("the four atelier pieces are in the catalogue, in-house, each a single part in a cloth of its own", () => {
  for (const id of ids) { const p = by(id); assert.ok(p, id); assert.equal(p.group, "In-house"); assert.equal(p.parts.length, 1); assert.equal(p.sheet, "atelier"); assert.equal(p.own, true); assert.equal(p.image, ids.indexOf(id)); }
  assert.equal(by(ATELIER.shorts).parts[0].kind, "shorts-base");
  for (const id of ATELIER.legs) assert.equal(by(id).parts[0].kind, "trouser-leg");
  // ink wool crepe twice (the shorts and the slim legs make one pair of trousers), then silk, then velvet
  assert.deepEqual(ids.map((id) => by(id).fabric), ["wool-crepe/ink", "wool-crepe/ink", "silk-crepe-de-chine/ivory", "cotton-velvet/garnet"]);
  // three silhouettes, genuinely different
  assert.deepEqual(ATELIER.legs.map((id) => by(id).parts[0].cut.leg.silhouette), ["straight", "wide", "balloon"]);
  assert.deepEqual(ATELIER.legs.map((id) => by(id).parts[0].cut.leg.length), ["ankle", "floor", "cropped"]);
});

test("the drafted pieces share the join: every leg's top is the shorts' leg opening, on every band", () => {
  const M = { bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 }, allowances = { seamAllowanceCm: 1.5, hemAllowanceCm: 3 };
  for (const band of ["A", "C", "F"]) {
    const fit = { mode: "band", band }, sh = draftModule("shorts-base", { measurements: M, fit, cut: by(ATELIER.shorts).parts[0].cut, allowances });
    assert.equal(sh.ok, true, sh.reason); const J = joinCircumference("trouser-leg", band);
    assert.deepEqual(sh.draft.joins.map((j) => [j.join, j.circumferenceCm]), [["trouser-leg", J]]);
    for (const id of ATELIER.legs) {
      const { cut, drape } = by(id).parts[0], tl = draftModule("trouser-leg", { measurements: M, fit, cut, drape, allowances });
      assert.equal(tl.ok, true, `${id}: ${tl.reason}`); assert.equal(tl.draft.joins[0].circumferenceCm, J, id);
    }
  }
});

test("on the stage all four meet at the one ring (half width, depth, inner seam at y 72) and are cut with a lap join", () => {
  for (const id of ids) {
    const r = ringOf(id);
    assert.ok(Math.abs(r.wide - RING.wide) < 0.12, `${id} wide ${r.wide}`);
    assert.ok(Math.abs(r.deep - RING.deep) < 0.02, `${id} deep ${r.deep}`);
    assert.ok(Math.abs(r.inner - RING.inner) < 0.05, `${id} inner ${r.inner}`);
    assert.equal(trousers[id].join, "lap"); assert.equal(recipeFor(`mk-${id}-0`).join, "lap");
  }
});

test("the lap: the shorts' hem is cut 4 cm past the ring and lies a little proud; a leg's top stands inside its own line, and only its top", () => {
  assert.equal(pieces.find((p) => p.id === ATELIER.shorts).parts[0].cut.hemLip, true, "the lap is in the pattern, not only on the stage");
  const down = trousers[ATELIER.shorts].shape().at(-1), kit = { part: "shorts-base", bottom: 68.1 }, q = down([20.4, 68.1, -0.8], kit);
  assert.ok(q[0] > 20.4 + 0.15 && q[0] < 20.4 + 0.4, `the hem lies ${q[0] - 20.4} proud`); assert.equal(q[1], 68.1);
  assert.deepEqual(down([20.4, 75.2, -0.8], kit), [20.4, 75.2, -0.8]);
  // a look saved before the patterns had the lap: its shorts end at the ring, so their last rows fall 1.2 cm further
  assert.ok(Math.abs(down([20.4, 72.1, -0.8], { part: "shorts-base", bottom: 72.1 })[1] - 70.9) < 1e-9);
  for (const id of ATELIER.legs) {
    const up = trousers[id].shape("trouser-leg").at(-1), k = { part: "trouser-leg", top: 72.1 }, p = up([20.4, 72.1, -0.8], k);
    assert.ok(p[0] < 20.4 - 0.1 && p[0] > 20.4 - 0.5, `${id} stands ${20.4 - p[0]} inside at the top`); assert.equal(p[1], 72.1);
    assert.deepEqual(up([20.4, 65, -0.8], k), [20.4, 65, -0.8]);
  }
});

test("every two-part design in the marketplace is cut that way: a complete pair of shorts or a mini whose hem laps over what zips on inside it", () => {
  const two = pieces.filter((p) => p.parts.length > 1 && /-base$/.test(p.parts[0].kind)); assert.ok(two.length >= 20, `${two.length}`);
  for (const p of two) { assert.equal(p.parts[0].cut.hemLip, true, p.id); assert.equal(recipeFor(`mk-${p.id}-0`)?.join, "lap", p.id); }
});

test("on the stage the shorts go on alone, and each leg zips on as one garment with them, the shorts kept", () => {
  const page = new StudioPage(); assert.ok(page.loadSample("capsule", { fitting: true }).ok);
  const uids = () => page.modules.map((m) => m.uid);
  assert.ok(tryPiece(page, ATELIER.shorts).ok); assert.deepEqual(uids(), ["n-tee", "mk-atlas-0"]);
  assert.equal(wornCloth(page, page.modules[1]).key, "wool-crepe/ink");
  // browsing with nothing of the design's garment on, each leg is shown as its maker made it
  const bare = new StudioPage(); bare.loadSample("capsule", { fitting: true });
  for (const id of ATELIER.legs) assert.equal(suggestedCloth(lookup(id), "", bare), by(id).fabric, id);
  // zipped onto the ink shorts without a word about colour, a leg reads as one garment with them: each
  // in the shorts' own ink crepe (the maker's silk or velvet is one tap away, under Original design).
  // The shorts, the piece already worn, never change under a leg.
  const expect = { meridian: ["wool-crepe/ink", "wool-crepe/ink"], tide: ["wool-crepe/ink", "wool-crepe/ink"], orb: ["wool-crepe/ink", "wool-crepe/ink"] };
  for (const id of ATELIER.legs) {
    assert.ok(tryPiece(page, id).ok, id); assert.deepEqual(uids(), ["n-tee", "mk-atlas-0", `mk-${id}-0`]);
    assert.equal(wornCloth(page, page.modules[2]).key, expect[id][0], `${id} with the shorts`);
    assert.equal(wornCloth(page, page.modules[1]).key, expect[id][1], `the shorts under the ${id}`);
    assert.equal(page.modules[2].chosen, "stylist", `${id}: the stylist chose its cloth`);
  }
  // the maker's own cloth is always there to be chosen, and a cloth asked for wins
  assert.ok(tryPiece(page, "tide", by("tide").fabric).ok); assert.equal(wornCloth(page, page.modules[2]).key, by("tide").fabric);
  assert.equal(page.modules[2].chosen, "visitor");
  assert.ok(tryPiece(page, "tide", "wool-crepe/pearl").ok); assert.equal(wornCloth(page, page.modules[2]).key, "wool-crepe/pearl");
});

// The other six of the in-house twelve: three sleeves for the in-house tops, the Plinth mini (the one in-house base
// whose pattern cuts the lip hem) and two lengths that zip onto it.
const SIX = { sleeves: ["quill", "sonnet", "vault"], base: "plinth", lengths: ["pillar", "dusk"] }, six = [...SIX.sleeves, SIX.base, ...SIX.lengths];
const BODIES = [{ bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 }, { bust: 84, waist: 64, hip: 90, height: 160, hipDepth: 19 }];
const FITS = [..."ABCDEF"].map((band) => ({ mode: "band", band })).concat([{ mode: "measure" }]);
const drafted = (part, measurements, fit) => { const r = draftModule(part.kind, { measurements, fit, cut: part.cut, drape: part.drape }); assert.equal(r.ok, true, `${part.kind} ${JSON.stringify(fit)}: ${r.reason}`); return r.draft; };
const capsule = (uid) => CAPSULE.find((p) => p.uid === uid);

test("the in-house capsule is twelve: the six new pieces are in the catalogue, each a single part in a cloth the shop lists", () => {
  assert.deepEqual(pieces.filter((p) => p.group === "In-house").map((p) => p.id), ["noir", "leaf", ...ids, ...six]);
  for (const id of six) { const p = by(id); assert.ok(p, id); assert.equal(p.maker, "SZUGAR"); assert.equal(p.parts.length, 1); assert.equal(p.sheet, "twelve"); assert.equal(p.grid, 3); assert.equal(p.own, true); assert.equal(p.image, six.indexOf(id)); assert.ok(cloth(p.fabric), `${id}: ${p.fabric}`); assert.ok(!/—/.test(p.description), id); }
  for (const id of SIX.sleeves) assert.equal(by(id).parts[0].kind, "sleeve");
  assert.equal(by(SIX.base).parts[0].kind, "skirt-base"); assert.equal(by(SIX.base).parts[0].cut.hemLip, true);
  for (const id of SIX.lengths) assert.equal(by(id).parts[0].kind, "skirt-length");
  assert.deepEqual(six.map((id) => by(id).fabric), ["wool-crepe/ink", "silk-crepe-de-chine/black", "cotton-poplin/white", "wool-crepe/ink", "wool-crepe/ink", "silk-crepe-de-chine/black"]);
  // three sleeves, genuinely different: long and close into a deep cuff; full to the elbow into a long cuff; short and standing away
  assert.deepEqual(SIX.sleeves.map((id) => by(id).parts[0].cut.sleeve.length), ["wrist", "wrist", "elbow"]);
  assert.deepEqual(SIX.sleeves.map((id) => (by(id).parts[0].cut.sleeve.cuff || {}).lenCm || 0), [12, 20, 0]);
  // the column has its vent at the back, the evening length reaches the floor
  assert.deepEqual(by("pillar").parts[0].cut.slits, [{ at: "cb", heightCm: 24 }]); assert.equal(by("pillar").parts[0].cut.skirt.silhouette, "straight");
  // (a maxi plus 4 cm: the same pattern as the vocabulary's floor length, 2 cm clear of the floor on every height)
  assert.equal(by("dusk").parts[0].cut.skirt.length, "maxi"); assert.equal(by("dusk").parts[0].cut.skirt.extraCm, 4);
  for (const M of BODIES) assert.equal(drafted(by("dusk").parts[0], M, { mode: "band", band: "C" }).summary.floorClearCm, 2);
  // the licence is in the founder's range (24 December: a pattern from about £20; prices.test.mjs has the made-to-order total)
  for (const id of six) assert.ok(by(id).price >= 20 && by(id).price <= 40, `${id} £${by(id).price}`);
});

test("each of the six drafts as a real pattern in every band and made to measure for two bodies, and earns the join claim measured", () => {
  for (const id of six) for (const M of BODIES) for (const fit of FITS) {
    const part = by(id).parts[0], d = drafted(part, M, fit), where = `${id} ${fit.band || "measure"} bust ${M.bust}`;
    assert.equal(d.patternStatus, "drafted", where); assert.ok(d.pieces.length > 0, where);
    const j = d.joins.find((x) => x.side === (id === SIX.base ? "provides" : "attaches")); assert.ok(j, where);
    assert.equal(j.join, part.kind === "sleeve" ? "sleeve" : "skirt-length", where);
    const f = joinSideFacts(d, j.join); assert.equal(f.claim, "measured", `${where}: ${f.statement}`);
    if (id === SIX.base) { assert.equal(f.lapCm, 4, where); assert.equal(d.summary.hemLipCm, 4, where); }
  }
});

test("each pairs with its base: the sleeves with Noir, Leaf and the capsule's crew top, the lengths with the Plinth mini and the capsule's mini", () => {
  for (const M of BODIES) for (const fit of FITS) {
    const tops = [by("noir").parts[0], by("leaf").parts[0], capsule("n-tee")].map((p) => drafted(p, M, fit));
    for (const id of SIX.sleeves) for (const top of tops) { const pf = pairFacts(top, drafted(by(id).parts[0], M, fit)); assert.equal(pf.ok, true, `${id}: ${pf.reason}`); assert.equal(pf.claim, "measured", id); assert.equal(pf.join, "sleeve"); }
    const plinth = drafted(by(SIX.base).parts[0], M, fit), mini = drafted(capsule("n-mini"), M, fit);
    for (const id of SIX.lengths) {
      const ext = drafted(by(id).parts[0], M, fit), a = pairFacts(plinth, ext), b = pairFacts(mini, ext);
      assert.equal(a.ok, true, `${id} on the Plinth mini: ${a.reason}`); assert.equal(a.claim, "measured", id); assert.equal(a.gapCm, 0, id);
      // the Plinth mini is the base whose pattern cuts the lip: its pair says so, and the capsule's mini says it cuts none
      assert.match(a.statement, /The base’s 4 cm lip laps the zip\./, id);
      assert.equal(b.ok, true, `${id} on the capsule mini: ${b.reason}`); assert.equal(b.claim, "measured", id);
      assert.match(b.statement, /this pattern cuts no lip/, id);
    }
  }
});

test("on the stage each of the six goes on the capsule sample: sleeves on the top worn, lengths on the mini worn, the Plinth mini in the mini's place", () => {
  const start = () => { const page = new StudioPage(); assert.ok(page.loadSample("capsule", { fitting: true }).ok); return page; };
  const uids = (page) => page.modules.map((m) => m.uid);
  for (const id of SIX.sleeves) {
    const page = start(); assert.ok(tryPiece(page, id, by(id).fabric).ok, id); assert.deepEqual(uids(page), ["n-tee", "n-mini", `mk-${id}-0`]);
    assert.equal(wornCloth(page, page.modules[2]).key, by(id).fabric); assert.ok(page.derived.drafts.every((d) => d.patternStatus === "drafted"), id);
    // and on the in-house tops: Noir, then Leaf in its place, the sleeves kept
    assert.ok(tryPiece(page, "noir").ok); assert.deepEqual(uids(page), ["n-mini", "mk-noir-0", `mk-${id}-0`]);
    assert.ok(tryPiece(page, "leaf").ok); assert.deepEqual(uids(page), ["n-mini", "mk-leaf-0", `mk-${id}-0`]);
    assert.deepEqual(page.derived.outfit.missing, [], id);
  }
  const page = start();
  for (const id of SIX.lengths) {
    const r = tryPiece(page, id, by(id).fabric); assert.ok(r.ok, `${id}: ${r.reason}`); assert.deepEqual(uids(page), ["n-tee", "n-mini", `mk-${id}-0`]);
    assert.match(r.message, /I kept your mini in place/); assert.equal(wornCloth(page, page.modules[2]).key, by(id).fabric);
  }
  // the Plinth mini takes the mini's place under the length worn, and each length zips onto it
  assert.ok(tryPiece(page, SIX.base, by(SIX.base).fabric).ok); assert.deepEqual(uids(page), ["n-tee", "mk-plinth-0", "mk-dusk-0"]);
  assert.equal(wornCloth(page, page.modules[1]).key, "wool-crepe/ink");
  for (const id of SIX.lengths) { assert.ok(tryPiece(page, id, by(id).fabric).ok, id); assert.deepEqual(uids(page), ["n-tee", "mk-plinth-0", `mk-${id}-0`]); assert.deepEqual(page.derived.outfit.missing, [], id); }
  // with shorts on and no skirt base, a length brings the Plinth mini, as an atelier leg brings the Atlas shorts
  const shorts = start(); assert.ok(tryPiece(shorts, ATELIER.shorts).ok); assert.deepEqual(uids(shorts), ["n-tee", "mk-atlas-0"]);
  const brought = tryPiece(shorts, "dusk"); assert.ok(brought.ok, brought.reason); assert.deepEqual(uids(shorts), ["n-tee", "mk-plinth-0", "mk-dusk-0"]);
  assert.match(brought.message, /I put the Plinth mini on first/);
});

test("the no-key marketplace search finds the six for the requests they answer", () => {
  const page = new StudioPage(); assert.ok(page.loadSample("capsule", { fitting: true }).ok);
  const shown = (q) => browse(page, q).matches.map((m) => m.id), all = (q) => matchBrief(q).ranked.map((r) => r.item.id);
  // the Juliet sleeves are what "romantic Renaissance sleeves, in a modern way" finds first, the top kept
  for (const q of ["romantic renaissance sleeves", "romantic Renaissance-inspired sleeves, in a modern way", "Keep my fitted bodice but give it romantic Renaissance-inspired sleeves, in a modern way."]) assert.equal(shown(q)[0], "sonnet", q);
  assert.match(browse(page, "Keep my fitted bodice but give it romantic Renaissance-inspired sleeves, in a modern way.").plan, /keep your [\w ]+ and change just the sleeves/);
  assert.equal(shown("tailored sleeves")[0], "quill"); assert.equal(shown("long sleeves with a deep cuff")[0], "quill");
  assert.equal(shown("sculpted sleeves")[0], "vault"); assert.equal(shown("architectural short sleeves")[0], "vault");
  assert.equal(shown("tailored mini")[0], "plinth");
  assert.equal(shown("pencil midi")[0], "pillar"); assert.ok(shown("column skirt").includes("pillar"));
  assert.ok(shown("evening skirt").includes("dusk")); assert.ok(shown("a long evening skirt").includes("dusk"));
  assert.ok(shown("keep my mini, add an evening panel").includes("dusk")); assert.equal(shown("floor length skirt panel")[0], "dusk");
  assert.deepEqual(new Set(all("In-house")), new Set(["noir", "leaf", ...ids, ...six]));
});
