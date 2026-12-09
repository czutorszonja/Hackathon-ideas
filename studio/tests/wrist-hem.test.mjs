// (PW) The capsule sleeve's turned hem (garment-mesh inwardRoll, innerFacing): the founder saw a lighter
// inner rim at the long sleeve's wrist on the live stage. The facing's front looks in at the arm, so it
// was shaded as the outside (full room light, none of the inside's shade) and read as a pale ring
// inside a dark Ink cuff; and the round turned its normal a full quarter turn by the edge, out of the
// key light, a grey ring round a Pearl wrist. Now the far half of the round and the facing carry
// faceSwap (the inside's shade), and the visible half of the round turns at most 0.3 pi.
// Run from the repository root: node --test studio/tests/wrist-hem.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
const sleeveOf = (look) => {
  assert.equal(pg.loadSample("capsule", { look }).ok, true, look);
  assert.equal(proofCut(), true, `${look}: the capsule draw path`);
  const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
  const m = o.modules.find((x) => x.kind === "sleeve");
  assert.ok(m, `${look}: a sleeve`);
  return m;
};
const ROUND = 5; // the round's rows (0, pi/4, pi/2, 3pi/4, pi), then the facing's

for (const look of ["flight", "elbow", "bell"]) {
  test(`${look}: the sleeve hem's facing shades as the inside, the round's outer half as the cloth`, () => {
    const m = sleeveOf(look);
    const rolls = (m.mesh.grids || []).filter((g) => g.name === "hem-roll");
    assert.equal(rolls.length, 2, "a turned hem on each sleeve");
    const F = m.mesh.faceSwap; assert.ok(F, "the sleeve carries faceSwap");
    const N = m.mesh.normals;
    for (const g of rolls) {
      const C1 = g.cols + 1;
      assert.ok(g.rows > ROUND, "a facing after the round");
      for (let i = 0; i < g.rows; i++) for (let j = 0; j <= g.cols; j++) {
        const v = g.start + i * C1 + j;
        assert.equal(F[v], i >= ROUND - 1 ? 1 : 0, `row ${i}: ${i >= ROUND - 1 ? "the inside" : "the outside"}`);
      }
      // the edge (row 2) turns at most about 0.3 pi from the cloth's own normal at the hem (row 0)
      let worst = 0;
      for (let j = 0; j < g.cols; j++) {
        const a = 3 * (g.start + j); const b = 3 * (g.start + 2 * C1 + j);
        const d = N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2];
        worst = Math.max(worst, Math.acos(Math.max(-1, Math.min(1, d))));
      }
      assert.ok(worst < 0.36 * Math.PI, `the edge turns ${(worst / Math.PI).toFixed(2)} pi from the cloth`);
    }
  });
}
