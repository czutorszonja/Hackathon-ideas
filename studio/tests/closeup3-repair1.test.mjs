// (CU3 repair 1) Three things on 9eb124b worse than the live site (bb86c66), taken out at the root.
// - Stage A-pose (30 degrees), every sleeved wear: the sleeve join's zip pull (1.5 cm, at the
//   underarm seam) hung into the gap between the arm and the trunk below the tape, a dark wedge of
//   "sleeve interior" with a light cut edge beside the bodice. The sleeve-join pull is now 0.9 cm:
//   it ends on the tape's own underarm, clear of the gap.
//   Below the tape the bodice's side, kept to the trunk under the arm since round 1, stood in from
//   the sleeve: a slot of background from right under the tape, where the live site's bodice met
//   the sleeve. With a sleeve on, in the A-pose, the bodice's side now reaches out to the sleeve
//   over 6 cm below the armpit (SW_REACH_*), smoothly, still on the trunk's side of the crease.
// - Editorial pose (9 degrees), front three-quarter: a grey hairline 2 cm down the front cap seam.
//   Round 1's sharper shoulder rounding (SHOULDER_RZ 4.5) was also used for the shoulder field the
//   crew top is wrapped onto; the cap's edge and the bodice under it crossed between their chords.
//   The field keeps the live site's 5.5 (SHOULDER_FIELD_RZ); the drawn form keeps 4.5.
// - Editorial pose, back, Ink crew + Pearl elbow: the Ink bodice showed past the Pearl sleeve's back
//   edge (a dark sliver). Round 1's close join (0.5-0.62 cm of ease) slimmed the sleeve's first
//   10 cm. With a sleeve zipped on, in the photo pose, the join keeps the live site's ease again,
//   easing to the close join by the stage pose; crew alone keeps the close join in both poses.
// Run from the repository root: node --test studio/tests/closeup3-repair1.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const w = (uid, face = "side1") => ({ uid, face });
const WEARS = {
  "crew alone": [w("n-tee"), w("n-mini")],
  "crew + long sleeves": [w("n-tee"), w("n-sleeves"), w("n-mini")],
  "Ink crew + Pearl elbow": [w("n-tee", "side2"), w("n-elbow"), w("n-mini")],
};
const outfit = (wear, deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { wear }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  return { prof, o: buildOutfit(pg.derived.drafts, prof, { display: "luxe" }) };
};
const joinPerim = ({ o }) => {
  const r = o.modules.find((m) => m.kind === "bodice").capJoinRow;
  const P = []; for (let i = 0; i + 2 < r.length; i += 3) P.push([r[i], r[i + 1], r[i + 2]]);
  let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i]; const b = P[(i + 1) % P.length]; s += Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); }
  return s;
};

for (const [name, wear] of Object.entries(WEARS).filter(([n]) => n !== "crew alone")) {
  for (const deg of [9, 30]) {
    test(`${deg} degrees, ${name}: the sleeve join's pull ends within 1.25 cm of the tape's row (no tab hanging into the underarm gap)`, () => {
      const { o } = outfit(wear, deg);
      const sl = o.modules.find((m) => m.kind === "sleeve");
      const zt = sl.zipTapes.find((z) => z.join === "sleeve");
      assert.ok(zt, "the sleeve join's tape");
      const P = zt.mesh.positions; const g = sl.parts[0]; const C = g.grid.cols + 1; const S = g.positions;
      let reach = 0;
      for (let v = 0; v < P.length / 3; v++) {
        let best = Infinity;
        for (let j = 0; j < C; j++) best = Math.min(best, Math.hypot(Math.abs(P[3 * v]) - Math.abs(S[3 * j]), P[3 * v + 1] - S[3 * j + 1], P[3 * v + 2] - S[3 * j + 2]));
        reach = Math.max(reach, best);
      }
      // 9eb124b: 1.71 cm (the 1.5 cm pull); now 1.11
      assert.ok(reach > 0.8 && reach < 1.25, `the pull reaches ${reach.toFixed(2)} cm from the sleeve's top row`);
    });
  }
}

test("the sleeve join's ease: the live site's with a sleeve on in the photo pose, the close join otherwise", () => {
  const crew9 = joinPerim(outfit(WEARS["crew alone"], 9));
  const crew30 = joinPerim(outfit(WEARS["crew alone"], 30));
  for (const name of ["crew + long sleeves", "Ink crew + Pearl elbow"]) {
    const s9 = joinPerim(outfit(WEARS[name], 9));
    const s30 = joinPerim(outfit(WEARS[name], 30));
    // bb86c66 / now: 35.86 cm sleeved at 9 degrees; 9eb124b: 32.16 (the sleeve slimmed under the cap)
    assert.ok(s9 - crew9 > 2.5 && s9 - crew9 < 5, `${name}, 9 degrees: join ${s9.toFixed(2)} cm vs crew alone ${crew9.toFixed(2)}`);
    // (CA, close-up round 4) the crew alone's hem now draws in round the outer arm and turns under
    // (closeup4-cap-hem): its ring is about 1 cm shorter than the close join (bb86c66 / 763370b: equal,
    // 33.00 cm at 30 degrees). The sleeved wears keep the close join there, not the photo pose's ease
    // (which would stand some 3-4 cm over the crew alone's ring)
    assert.ok(Math.abs(s30 - 33.0) < 0.05, `${name}, 30 degrees: join ${s30.toFixed(2)} cm (the close join, 33.00 cm on 763370b)`);
    assert.ok(s30 - crew30 > 0.6 && s30 - crew30 < 1.6, `${name}, 30 degrees: join ${s30.toFixed(2)} cm, crew alone ${crew30.toFixed(2)} (the close join, less the crew alone's draw-in)`);
  }
});

test("the shoulder field the crew top is wrapped onto keeps the live site's rounding; the drawn form keeps round 1's", () => {
  for (const deg of [9, 30]) {
    const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
    const F = prof.shoulderField; const sh = prof.armPath.shoulder;
    for (const dx of [0, 1, 2]) {
      const p = [Math.abs(sh[0]) + dx, sh[1] + 1.5, sh[2]];
      const g0 = F.G(p);
      for (const dz of [4, -4]) {
        const drop = F.G([p[0], p[1], p[2] + dz]) - g0;
        // bb86c66 / now: 1.62-1.73 cm; 9eb124b: 2.12-2.17 (the field rounded as sharply as the form)
        assert.ok(drop > 1.3 && drop < 1.9, `${deg} degrees, dx ${dx}, dz ${dz}: the field drops ${drop.toFixed(2)} cm`);
      }
    }
    const form = prof.shoulderRound.depthDrop(sh[2] + 4);
    assert.ok(form > 1.95, `${deg} degrees: the drawn form still drops ${form.toFixed(2)} cm 4 cm in front of the shoulder`);
  }
});

const sideReach = ({ prof, o }) => {
  const P = o.modules.find((m) => m.kind === "bodice").parts[0].positions;
  return [2, 3].map((d) => { let mx = 0; for (let v = 0; v < P.length / 3; v++) if (Math.abs(P[3 * v + 1] - (prof.armpitY - d)) <= 0.4) mx = Math.max(mx, Math.abs(P[3 * v])); return mx; });
};

test("A-pose (30 degrees), a sleeve zipped on: the bodice's side reaches out to the sleeve under the arm; crew alone and the photo pose unchanged", () => {
  const crew30 = sideReach(outfit(WEARS["crew alone"], 30));
  const crew9 = sideReach(outfit(WEARS["crew alone"], 9));
  // 9eb124b: 16.09 and 16.17 cm out at 2 and 3 cm under the armpit, sleeved or not
  for (const v of crew30) assert.ok(v < 16.3, `crew alone, 30 degrees: the side ${v.toFixed(2)} cm out (as before)`);
  for (const name of ["crew + long sleeves", "Ink crew + Pearl elbow"]) {
    const s30 = sideReach(outfit(WEARS[name], 30));
    const s9 = sideReach(outfit(WEARS[name], 9));
    // now 16.53 and 16.56 cm
    s30.forEach((v, k) => assert.ok(v - crew30[k] > 0.25 && v - crew30[k] < 0.8, `${name}, 30 degrees, ${k + 2} cm under the armpit: ${v.toFixed(2)} cm out against crew alone ${crew30[k].toFixed(2)}`));
    s9.forEach((v, k) => assert.ok(Math.abs(v - crew9[k]) < 1e-6, `${name}, 9 degrees: the side as crew alone's`));
  }
});

// (CU3 repair 1) the lid that closes the cap's root ring is built after the held vertices relax;
// relaxed with them, the root ring took the lid's rim out of the region the cut takes off, and lid
// vertices 1-2.5 cm inside the shoulder were kept: the cap's cut edge ran down to them under the
// bodice and the bodice's edge showed as a grey tick at the top of the front cap seam (photo pose)
// before this fix: 28 such vertices on each cap at 9 degrees; bb86c66 and now: none
for (const deg of [9, 30]) {
  test(`${deg} degrees, crew alone: no kept cap vertex lies under the bodice over the shoulder`, () => {
    const { prof, o } = outfit(WEARS["crew alone"], deg);
    const bd = o.modules.find((m) => m.kind === "bodice"); const F = prof.shoulderField;
    for (const k of [2, 3]) {
      const cap = bd.parts[k]; const P = cap.positions; const used = new Set(cap.indices);
      const sunk = [];
      for (const v of used) {
        const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
        if (p[1] > prof.armpitY + 3 && F.G(p) < 0.3) sunk.push(p.map((x) => x.toFixed(1)).join(","));
      }
      assert.equal(sunk.length, 0, `cap ${k}: ${sunk.length} vertices under the bodice (${sunk.slice(0, 4).join(" ")})`);
    }
  });
}
