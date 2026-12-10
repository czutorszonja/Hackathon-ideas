// (CU2 repair 1) Close-up round 2, repair after the verifier: two round-1 (UA) changes to the crew top
// made things worse than the live site (bb86c66), and are taken out at the root.
// - The dip under the cap's seam allowance (the bodice eased in to 0.3 cm under the cap's cut edge)
//   left a 0.18 cm step there: a dark notch where the seam crosses the top of the shoulder, 3-4x the
//   live site's in both poses, and in the editorial pose (9 degrees, no relax passes) a thin dark slash
//   on the back armhole seam. The bodice lies at its ease (0.42 cm) round the whole armhole again.
// - The bodice's normals in the armpit were turned to the shoulder field's gradient where they faced
//   into it; below the armpit the stage-pose bodice keeps to the trunk alone, the joined field's
//   gradient there points across the crease, and the cloth beside the arm shaded as a dark grey smudge
//   (front three-quarter, the How it works 'Zip on' still). Its normals now follow its own faces.
// Run from the repository root: node --test studio/tests/closeup2-repair.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const crewTop = (deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { look: "tee-mini" }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const mesh = buildOutfit(pg.derived.drafts, prof, { display: "luxe" }).modules.find((m) => m.kind === "bodice").mesh;
  return { prof, mesh };
};

for (const deg of [9, 30]) {
  test(`${deg} degrees: no seam-allowance dip, the crew bodice round the upper armhole lies at its ease on the shoulder field`, () => {
    const { prof, mesh } = crewTop(deg);
    const P = mesh.positions; const F = prof.shoulderField;
    let n = 0; let dipped = 0; let atEase = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
      if (Math.abs(p[0]) < 8 || p[1] < prof.armpitY + 3) continue;
      const g = F.G(p);
      if (!(g > 0.1 && g < 0.7)) continue;
      n++;
      if (g >= 0.275 && g < 0.325) dipped++; // the dip's 0.3 cm (268-324 such vertices with it, 20-24 without, as on the live site)
      if (Math.abs(g - 0.42) < 0.03) atEase++;
    }
    assert.ok(n > 1000, `cloth round the upper armhole (${n})`);
    assert.ok(dipped < 60, `vertices eased in to the dip's 0.3 cm: ${dipped}`);
    assert.ok(atEase > 6 * dipped, `at the bodice's 0.42 cm ease ${atEase} vs dipped ${dipped}`);
  });

  test(`${deg} degrees: the crew top's normals in the armpit follow its own faces (no turn to the field's gradient)`, () => {
    const { prof, mesh } = crewTop(deg);
    const P = mesh.positions; const N = mesh.normals; const I = mesh.indices;
    const acc = new Float64Array(P.length);
    for (let t = 0; t < I.length; t += 3) {
      const a = 3 * I[t]; const b = 3 * I[t + 1]; const c = 3 * I[t + 2];
      const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
      const w = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) acc[v + k] += f[k];
    }
    let n = 0; let off = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const x = Math.abs(P[3 * v]); const y = P[3 * v + 1];
      if (x < 4 || y < prof.armpitY - 5 || y > prof.armpitY + 4) continue;
      const l = Math.hypot(acc[3 * v], acc[3 * v + 1], acc[3 * v + 2]); if (l < 1e-12) continue;
      n++;
      if ((acc[3 * v] * N[3 * v] + acc[3 * v + 1] * N[3 * v + 1] + acc[3 * v + 2] * N[3 * v + 2]) / l < 0.35) off++;
    }
    assert.ok(n > 1000, `vertices round the armpit (${n})`);
    // with the field's gradient: 211 at 9 degrees, 57 at 30; now 19 and 2 (the cap's own fold, which keeps it)
    assert.ok(off <= 30, `normals more than ~70 degrees off their faces: ${off} of ${n}`);
  });
}
