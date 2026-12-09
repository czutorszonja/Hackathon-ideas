// (RB) Close-up round 2: the A-pose underarm repairs are gated by the posed arm angle, and the bare
// figure's shoulder no longer has two coincident skins.
// - Round 1 (UA) laid the crew top's bodice under the arm onto the trunk alone (swProjectBodice), which
//   cleared the stage's back-underarm flap and front gash with the arm 30 degrees out. In the editorial
//   pose (9 degrees, the lookbook and the Pipacs / Kavics cards) the trunk-only bodice stood out past the
//   hanging arm: its side line bulged into the sleeve's inner edge with a V-kink below the armpit. The
//   repair now comes in with the arm angle (swStageGate: none at 9, in full by 22, smooth between).
// - The figure's trunk and arm were both laid onto the shoulder field over the deltoid; two coincident
//   skins fought in the depth buffer (a light zig-zag shard on the bare shoulder). The trunk now lies a
//   hair (0.06 cm) under the field, the arm on it.
// Run from the repository root: node --test studio/tests/underarm-gate.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut, swStageGate } from "../js/garment-mesh.js";
import { makeMannequin, mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const fitAt = (deg) => { const a = (deg * Math.PI) / 180; return { armPath: { d1: [Math.sin(a), -Math.cos(a), 0] } }; };

test("swStageGate: none in the editorial pose, in full in the stage's A-pose, smooth and monotone between", () => {
  assert.equal(swStageGate(fitAt(9)), 0, "9 degrees (lookbook, piece cards)");
  for (const d of [22, 26, 30, 45]) assert.equal(swStageGate(fitAt(d)), 1, `${d} degrees`);
  let prev = 0; let step = 0;
  for (let d = 9; d <= 30; d += 0.5) {
    const g = swStageGate(fitAt(d));
    assert.ok(g >= prev - 1e-12, `monotone at ${d}`);
    step = Math.max(step, g - prev); prev = g;
  }
  assert.ok(step < 0.1, `no pop between poses (largest step per half degree ${step.toFixed(3)})`);
  // the left arm (x < 0) reads the same; no arm path keeps the A-pose behaviour
  const a = (15 * Math.PI) / 180;
  assert.equal(swStageGate({ armPath: { d1: [-Math.sin(a), -Math.cos(a), 0] } }), swStageGate(fitAt(15)));
  assert.equal(swStageGate({}), 1);
});

const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
/** The crew top's bodice below the armpit near the arm: how many vertices lie on the joined shoulder field and how many on the trunk alone. */
const underarm = (deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { look: "tee-mini" }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
  const B = o.modules.find((m) => m.kind === "bodice").mesh.positions;
  const F = prof.shoulderField; const E = 0.42; // SW_BODICE_CM
  let n = 0; let onField = 0; let onTrunk = 0;
  for (let v = 0; v < B.length / 3; v++) {
    const p = [B[3 * v], B[3 * v + 1], B[3 * v + 2]];
    if (p[1] > prof.armpitY - 0.5 || p[1] < prof.armpitY - 4) continue;
    const pr = F.parts(p); if (!(pr.arm < 2.5)) continue;
    n++;
    if (Math.abs(F.G(p) - E) < 0.06) onField++;
    if (Math.abs(pr.trunk - E) < 0.06) onTrunk++;
  }
  return { n, onField, onTrunk };
};

test("editorial pose (9 degrees): the bodice under the hanging arm follows the joined surface, not the trunk alone (no side-line kink)", () => {
  const r = underarm(9);
  assert.ok(r.n > 40, `vertices under the arm (${r.n})`);
  assert.ok(r.onField > 1.5 * r.onTrunk, `on the joined field ${r.onField} vs on the trunk alone ${r.onTrunk}`);
});

test("stage A-pose (30 degrees): the bodice under the arm still keeps to the trunk (round 1's flap and gash fix)", () => {
  const r = underarm(30);
  assert.ok(r.n > 40, `vertices under the arm (${r.n})`);
  assert.ok(r.onTrunk > 1.3 * r.onField, `on the trunk alone ${r.onTrunk} vs on the joined field ${r.onField}`);
});

test("the bare figure's shoulder: the trunk lies just under the shoulder field where the arm lies on it (no coincident skins)", () => {
  for (const deg of [9, 30]) {
    const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
    const geo = makeMannequin({ ...BODY, armAngleDeg: deg, roundShoulder: true });
    const P = geo.attributes.position.array; const F = prof.shoulderField;
    const parts = geo.userData.parts || [];
    const torso = parts.find((r) => r.name === "torso"); const arm = parts.find((r) => r.name === "armR");
    assert.ok(torso && arm, "the figure lists its torso and arm ranges");
    const near = (r) => {
      const out = [];
      for (let i = r.start; i < r.start + r.count; i++) {
        const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
        if (p[0] < 12 || p[1] < prof.armpitY + 2 || p[1] > prof.armpitY + 9) continue;
        const g = F.G(p); if (Math.abs(g) < 0.2) out.push(g);
      }
      out.sort((a, b) => a - b);
      return out;
    };
    const t = near(torso); const a = near(arm);
    assert.ok(t.length > 20 && a.length > 20, `${deg}: vertices over the deltoid (trunk ${t.length}, arm ${a.length})`);
    const med = (x) => x[x.length >> 1];
    assert.ok(med(t) < -0.04 && med(t) > -0.1, `${deg}: the trunk's skin ${med(t).toFixed(3)} cm, just under the field`);
    assert.ok(Math.abs(med(a)) < 0.02, `${deg}: the arm's skin ${med(a).toFixed(3)} cm, on the field`);
  }
});
