// (PO) Close-up round 2 polish: the crew top's armhole seam line (the cap's cut edge over the bodice)
// runs as one smooth curve. The cap's rows lie 0.8 cm apart down the arm; where the seam crossed them
// at a slant, the default cut-edge smoothing left a step a row high wherever the edge turned past 35
// degrees (the stepped notch at the top of the front seam in the editorial pose, the angular step at
// the back of the armhole at the stage's back three-quarter). The cap's cut edge is now smoothed
// through such turns (SW_CAP_EDGE_*), while true corners (where the cut meets the hem) stay.
// Run from the repository root: node --test studio/tests/cap-seam-edge.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });

/** The open edges of the crew top's mesh round the right armhole, above the armpit: each vertex's turn (degrees). */
const armholeTurns = (deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { look: "tee-mini" }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const m = buildOutfit(pg.derived.drafts, prof, { display: "luxe" }).modules.find((x) => x.kind === "bodice").mesh;
  const P = m.positions; const I = m.indices;
  const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
  const use = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(I[t + e], I[t + ((e + 1) % 3)]); use.set(k, (use.get(k) || 0) + 1); }
  const nb = new Map();
  for (const [k, c] of use) {
    if (c !== 1) continue;
    const [a, b] = k.split(",").map(Number);
    (nb.get(a) || nb.set(a, []).get(a)).push(b); (nb.get(b) || nb.set(b, []).get(b)).push(a);
  }
  const out = [];
  for (const [v, l] of nb) {
    if (l.length !== 2) continue;
    const y = P[3 * v + 1];
    if (P[3 * v] < 10 || y < prof.armpitY + 1.5 || y > prof.armpitY + 13) continue;
    const [a, b] = l;
    const u = [0, 1, 2].map((o) => P[3 * v + o] - P[3 * a + o]); const w = [0, 1, 2].map((o) => P[3 * b + o] - P[3 * v + o]);
    const lu = Math.hypot(...u); const lw = Math.hypot(...w);
    if (lu < 0.05 || lw < 0.05) continue;
    out.push((Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (lu * lw)))) * 180) / Math.PI);
  }
  return out;
};

test("editorial pose (9 degrees): the armhole seam line carries no row-high steps (turns of 20-80 degrees)", () => {
  const t = armholeTurns(9);
  assert.ok(t.length > 100, `edge vertices round the armhole (${t.length})`);
  const steps = t.filter((d) => d > 20 && d < 80);
  const sum = steps.reduce((s, d) => s + d, 0);
  // 15 such turns summing 777 degrees before (the notch at the top of the front seam among them)
  assert.ok(sum < 620, `summed step turn ${sum.toFixed(0)} degrees over ${steps.length} vertices`);
});

test("stage A-pose (30 degrees): the armhole seam line keeps no more steps than before (454 degrees)", () => {
  const steps = armholeTurns(30).filter((d) => d > 20 && d < 80);
  const sum = steps.reduce((s, d) => s + d, 0);
  assert.ok(sum < 455, `summed step turn ${sum.toFixed(0)} degrees over ${steps.length} vertices`);
});
