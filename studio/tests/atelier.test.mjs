// The atelier pieces: one pair of tailored shorts and three legs that zip on inside its hem, each a garment of its
// own, all meeting at the one ring (studio/js/decor/trousers.js RING). Run from the repository root with
// node --test studio/tests/atelier.test.mjs.
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { pieces, tryPiece, suggestedCloth, lookup } from "../js/collective.js";
import { cloth, wornCloth } from "../js/swatches.js";
import { ATELIER, RING, ringOf, trousers } from "../js/decor/trousers.js";
import { recipeFor } from "../js/decor.js";
import { draftModule } from "../js/garments/index.js";
import { joinCircumference } from "../js/standard.js";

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

test("the lap: the shorts' hem falls 1.2 cm below the ring; a leg's top stands inside its own line, and only its top", () => {
  const down = trousers[ATELIER.shorts].shape().at(-1), kit = { bottom: 72.1 };
  assert.ok(Math.abs(down([10, 72.1, 0], kit)[1] - 70.9) < 1e-9);
  assert.deepEqual(down([10, 74.5, 0], kit), [10, 74.5, 0]);
  for (const id of ATELIER.legs) {
    const up = trousers[id].shape("trouser-leg").at(-1), k = { top: 72.1 }, p = up([20.4, 72.1, -0.8], k);
    assert.ok(p[0] < 20.4 - 0.4 && p[0] > 20.4 - 0.5, `${id} stands ${20.4 - p[0]} inside at the top`); assert.equal(p[1], 72.1);
    assert.deepEqual(up([20.4, 69, -0.8], k), [20.4, 69, -0.8]);
  }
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
