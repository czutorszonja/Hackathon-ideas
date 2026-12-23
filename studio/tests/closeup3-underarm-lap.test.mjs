// (CU3) Close-up round 3: two things on fdd567b worse than the live site (bb86c66), both taken out at
// the root.
// - Stage A-pose (30 degrees), front three-quarter: round 1 laid the crew top's bodice under the arm
//   onto the trunk alone, so its armhole edge ends in the crease on the arm's skin, while the cap,
//   still wrapped onto the joined shoulder field, bridged the crease at its corner 0.6 cm off both
//   surfaces. The arm's skin between the two edges showed as a dark wedge beside the cap or the
//   zipped sleeve (on Pearl a brown sliver on white). The cap is now laid on the arm alone there
//   (swCapField) and runs down into the crease under the bodice: no skin between the two.
// - Editorial pose (9 degrees), mixed colours: round 1's column smoothing of the cap ran to the zip in
//   some columns and not in the held ones beside them, so the rows just over the zip stood proud by
//   different amounts and the cap's edge over a different-coloured sleeve's zip tape stepped by a
//   pixel or two. The smoothing eases off over the last centimetre (SW_COL_HEM_CM).
// Run from the repository root: node --test studio/tests/closeup3-underarm-lap.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { makeMannequin, mannequinProfile } from "../js/mannequin.js";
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

/** Ray from o along d meets triangle v (further than 0.03 cm)? */
const hits = (o, d, v) => {
  const e1 = [0, 1, 2].map((i) => v[1][i] - v[0][i]); const e2 = [0, 1, 2].map((i) => v[2][i] - v[0][i]);
  const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]; if (Math.abs(det) < 1e-12) return false;
  const tv = [0, 1, 2].map((i) => o[i] - v[0][i]); const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) return false;
  const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
  const s = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) / det; if (s < 0 || u + s > 1) return false;
  return (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det > 0.03;
};

/**
 * The arm's skin at the front underarm that the cap (or the zipped sleeve) should cover: points on the
 * figure's arm from 2 cm below to 3 cm above the armpit, in front of the side, above the sleeve join;
 * returned are those that a camera at each yaw (front, three-quarters) sees past all the cloth and
 * the figure itself.
 */
const visibleSkin = ({ prof, o }, yaws) => {
  const geo = makeMannequin({ ...BODY, armAngleDeg: 30, roundShoulder: true });
  const FP = geo.attributes.position.array; const FI = geo.index.array;
  const torso = geo.userData.parts.find((r) => r.name === "torso");
  const ap = prof.armpitY; const tJ = prof.sleeveJoinT;
  const tris = [];
  const add = (P, I) => {
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]].map((k) => [P[3 * k], P[3 * k + 1], P[3 * k + 2]]);
      if (v.some((p) => Math.abs(p[0]) > 9 && p[1] > ap - 6 && p[1] < ap + 8 && p[2] > -3)) tris.push(v);
    }
  };
  add(FP, FI);
  for (const m of o.modules) if (m.kind === "bodice" || m.kind === "sleeve") add(m.mesh.positions, m.mesh.indices);
  const pts = [];
  for (let t = 0; t < FI.length; t += 3) {
    if (FI[t] >= torso.start && FI[t] < torso.start + torso.count) continue;
    const v = [FI[t], FI[t + 1], FI[t + 2]].map((k) => [FP[3 * k], FP[3 * k + 1], FP[3 * k + 2]]);
    for (const [a, b] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1]]) {
      const c = [0, 1, 2].map((q) => a * v[0][q] + b * v[1][q] + (1 - a - b) * v[2][q]);
      if (Math.abs(c[0]) < 10 || c[1] < ap - 2 || c[1] > ap + 3 || c[2] < 0) continue;
      if (!(prof.armParamOf(c) < tJ - 0.5)) continue;
      pts.push(c);
    }
  }
  assert.ok(pts.length > 200, `skin samples at the front underarm (${pts.length})`);
  const out = {};
  for (const yaw of yaws) {
    const r = (yaw * Math.PI) / 180; const d = [-Math.sin(r), 0, Math.cos(r)];
    out[yaw] = pts.filter((c) => !tris.some((v) => hits(c, d, v))).length;
  }
  return out;
};

for (const [name, wear] of Object.entries(WEARS)) {
  test(`stage A-pose (30 degrees), ${name}: no arm skin shows between the cap and the bodice at the front underarm`, () => {
    // fdd567b: 20 / 11 / 12 / 22 / 20 samples seen (crew alone), bb86c66 and this build 0
    const seen = visibleSkin(outfit(wear, 30), [0, 15, 20, -15, -20]);
    for (const [yaw, n] of Object.entries(seen)) assert.equal(n, 0, `yaw ${yaw}: ${n} skin samples seen past the cloth`);
  });
}

/** The cap's rows just over the zip: per column, how far each stands out past the sleeve's top ring (cm). */
const hemProud = ({ o }) => {
  const cap = o.modules.find((m) => m.kind === "bodice").parts[2];
  const sl = o.modules.find((m) => m.kind === "sleeve").parts[0];
  const C = sl.grid.cols + 1; const S = sl.positions;
  const top = []; for (let j = 0; j < C; j++) top.push([S[3 * j], S[3 * j + 1], S[3 * j + 2]]);
  const c = [0, 1, 2].map((q) => top.reduce((s, p) => s + p[q], 0) / C);
  const ang = (p) => Math.atan2(p[2] - c[2], p[0] - c[0]); const rad = (p) => Math.hypot(p[0] - c[0], p[2] - c[2]);
  const P = cap.positions; const used = new Set(cap.indices); const out = [];
  for (const v of used) {
    const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
    const dTop = Math.min(...top.map((t) => Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])));
    if (dTop < 0.08 || dTop > 0.2) continue; // the row just over the zip ring
    const a = ang(p); const t = top.reduce((b, q) => (Math.abs(ang(q) - a) < Math.abs(ang(b) - a) ? q : b));
    out.push([a, rad(p) - rad(t)]);
  }
  return out.sort((x, y) => x[0] - y[0]);
};

test("editorial pose (9 degrees), mixed colours: the cap's row over the zip stands evenly off the sleeve's top (no step over the tape)", () => {
  const rows = hemProud(outfit(WEARS["Ink crew + Pearl elbow"], 9));
  assert.ok(rows.length > 20, `cap vertices just over the zip (${rows.length})`);
  // a step: a column out of line with its two neighbours (second difference down the ring of regular
  // columns, 6-9 degrees apart, short of the corners where the armhole cut meets the zip)
  // fdd567b: 0.041 between 0.021 and 0.010 cm at the inner underarm (0.051), the pixel step on the tape
  // (CU3 repair 1) with a sleeve zipped on, the photo-pose join has the live site's ease again (bb86c66,
  // to close the dark sliver past a Pearl sleeve's back edge): the cap's row now rises smoothly towards
  // the two corners, from -0.02 cm over the top of the arm to about 0.06 cm 95 degrees round, as on
  // bb86c66, and the corner region where the armhole cut meets the zip starts at about 100 degrees
  // (it was 120 with the close join). The rendered tape edge in the mixed wear is straighter than on
  // bb86c66 (0.5-0.6 px off a straight line against 1.9-3.0 px). So: no step across the regular
  // columns short of 100 degrees, and the row stays within 0.07 cm of the sleeve's top there
  // (0.09 since the body has a real one's sections, body-sections.js: 0.084 measured).
  const R = rows.filter(([a]) => Math.abs(a) < (100 * Math.PI) / 180);
  let worst = 0;
  for (let i = 1; i < R.length - 1; i++) {
    const g0 = R[i][0] - R[i - 1][0]; const g1 = R[i + 1][0] - R[i][0];
    const reg = (g) => g > (5 * Math.PI) / 180 && g < (9 * Math.PI) / 180;
    if (!reg(g0) || !reg(g1)) continue;
    worst = Math.max(worst, Math.abs(R[i - 1][1] - 2 * R[i][1] + R[i + 1][1]));
  }
  assert.ok(worst < 0.02, `largest step between neighbouring columns ${worst.toFixed(3)} cm`);
  for (const [, d] of R) assert.ok(d > -0.03 && d < 0.09, `stands ${d.toFixed(3)} cm off the sleeve's top`);
});

// (CU3 repair 1) the close join, where it is still used with a sleeve on (towards and at the stage
// pose): the CU3 smoothing guard, across the regular columns short of the corners at 120 degrees
// fdd567b: 0.030 cm at 20 degrees and 0.025 at 30 degrees, at the inner underarm; now 0.002 or less
for (const deg of [20, 30]) {
  test(`${deg} degrees, mixed colours (the close join): the cap's row over the zip has no step over the tape`, () => {
    const R = hemProud(outfit(WEARS["Ink crew + Pearl elbow"], deg)).filter(([a]) => Math.abs(a) < (2 * Math.PI) / 3);
    assert.ok(R.length > 20, `cap vertices just over the zip (${R.length})`);
    let worst = 0;
    for (let i = 1; i < R.length - 1; i++) {
      const g0 = R[i][0] - R[i - 1][0]; const g1 = R[i + 1][0] - R[i][0];
      const reg = (g) => g > (5 * Math.PI) / 180 && g < (9 * Math.PI) / 180;
      if (!reg(g0) || !reg(g1)) continue;
      worst = Math.max(worst, Math.abs(R[i - 1][1] - 2 * R[i][1] + R[i + 1][1]));
    }
    assert.ok(worst < 0.02, `largest step between neighbouring columns ${worst.toFixed(3)} cm`);
  });
}
