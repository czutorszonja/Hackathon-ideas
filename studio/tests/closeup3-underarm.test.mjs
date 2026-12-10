// (CU3) Close-up round 3: two things on fdd567b worse than the live site (bb86c66), each bisected
// and gated at its root.
// - Stage A-pose (arm 30 degrees out), front three-quarter: the crew top's bodice beside the arm keeps
//   to the trunk alone (round 1), and just above the armpit, where the arm grows out of the trunk
//   through the shoulder field's fillet, that cloth lay at or under the surface the figure is drawn
//   on. The skin covered it: a skin-coloured wedge between the cap's edge and the bodice (a dark brown
//   gash on Pearl). There the bodice is now lifted clear of the joined field; nothing moves with the
//   arm hanging close (the editorial pose).
// - Editorial pose (9 degrees), crew top with a sleeve of the other colour: the cap's column smoothing
//   (round 1) stood the cap's cloth over the top edge of the sleeve's zip tape beside a column it left
//   unsmoothed, a 1-2 px notch in the tape's edge. Over the tape the cap now keeps its unsmoothed line.
// Run from the repository root: node --test studio/tests/closeup3-underarm.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODIES = [
  { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 },
  { heightCm: 162, bust: 96, waist: 78, hip: 102, hipDepth: 23 },
  { heightCm: 182, bust: 82, waist: 62, hip: 88, hipDepth: 19 },
];
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const w = (uid, face = "side1") => ({ uid, face });
const build = (body, deg, sample) => {
  const prof = mannequinProfile({ ...body, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", sample).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  return { prof, modules: buildOutfit(pg.derived.drafts, prof, { display: "luxe" }).modules };
};

/**
 * The crew top's bodice cloth beside the arm on the front, from 0.75 cm above the armpit up (where the
 * wedge showed in the front three-quarter): how much of it lies within 0.3 cm of the figure's joined
 * surface (or under it). Right by the armpit and behind the side the cloth is left as it was: lifted
 * there it stood out past the cap's edge (round 1's back flap and front gash, back again in small).
 */
const bodiceBesideArm = (body, deg) => {
  const { prof, modules } = build(body, deg, { look: "tee-mini" });
  const part = modules.find((m) => m.kind === "bodice").parts[0];
  const P = part.positions; const F = prof.shoulderField;
  let n = 0; let under = 0;
  for (const v of new Set(part.indices)) {
    const q = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
    if (Math.abs(q[0]) < 8 || q[2] <= 0 || q[1] < prof.armpitY + 0.75 || q[1] > prof.armpitY + 3.5) continue;
    if (F.parts(q).arm > 1.5) continue;
    n++;
    if (F.G(q) < 0.3) under++;
  }
  return { n, under };
};

test("stage A-pose (30 degrees): the bodice beside the arm lies clear of the figure's surface (three figures)", () => {
  for (const body of BODIES) {
    const { n, under } = bodiceBesideArm(body, 30);
    assert.ok(n > 40, `bodice vertices beside the arm (${n})`);
    // fdd567b: 70-83 % of them within 0.3 cm of the surface or under it (the skin showed over them);
    // now 1-6 % on the 175 and 162 cm figures and 24 % on the 182 cm one (the live site 0-2 %)
    assert.ok(under / n < 0.3, `${under} of ${n} bodice vertices beside the arm within 0.3 cm of the figure (${body.heightCm} cm)`);
  }
});

/** Cap cloth standing over the top edge of the sleeve's zip tape, on the front of the arm (cm, per tape sample). */
const capOverTapeFront = (wear, deg) => {
  const { prof, modules } = build(BODIES[0], deg, { wear });
  const bod = modules.find((m) => m.kind === "bodice"); const sl = modules.find((m) => m.kind === "sleeve");
  const tape = sl.zipTapes.find((z) => z.join === "sleeve").mesh;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tris = [];
  // the caps (right and left): the bodice module's parts after the body and its reverse faces
  for (const part of bod.parts.slice(2, 4)) {
    const P = part.positions; const I = part.indices;
    for (let t = 0; t < I.length; t += 3) {
      const T = [I[t], I[t + 1], I[t + 2]].map((v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]]);
      if (T[0][1] > prof.armpitY - 3 && T[0][1] < prof.armpitY + 8 && Math.abs(T[0][0]) > 10) tris.push(T);
    }
  }
  assert.ok(tris.length > 200, `cap triangles by the join (${tris.length})`);
  const hit = (o, d, T) => {
    const e1 = sub(T[1], T[0]); const e2 = sub(T[2], T[0]); const p = cross(d, e2); const det = dot(e1, p);
    if (Math.abs(det) < 1e-12) return Infinity;
    const s = sub(o, T[0]); const u = dot(s, p) / det; if (u < 0 || u > 1) return Infinity;
    const q = cross(s, e1); const v = dot(d, q) / det; if (v < 0 || u + v > 1) return Infinity;
    const t = dot(e2, q) / det; return t > 1e-6 ? t : Infinity;
  };
  const TP = tape.positions; const TN = tape.normals; const over = [];
  // five vertices across the tape per sample; the first is its top edge (towards the shoulder), the
  // K7 copy stands 0.03 cm proud of the tape itself
  for (let k = 0; k < TP.length / 15; k++) {
    const v = 5 * k; const n = [TN[3 * v], TN[3 * v + 1], TN[3 * v + 2]];
    const E = [0, 1, 2].map((o) => TP[3 * v + o] - n[o] * 0.03);
    if (!(E[2] > 0)) continue;
    const o = E.map((x, i) => x + n[i] * 0.5);
    let tm = Infinity; for (const T of tris) tm = Math.min(tm, hit(o, n.map((x) => -x), T));
    if (tm < 1 && 0.5 - tm > 0.005) over.push(+(0.5 - tm).toFixed(3));
  }
  return over;
};

test("editorial pose (9 degrees), mixed colours: no cap cloth over the front of the sleeve zip tape's top edge", () => {
  for (const [name, wear] of [["Ink crew + Pearl elbow", [w("n-tee", "side2"), w("n-elbow"), w("n-mini")]], ["Pearl crew + Ink long", [w("n-tee"), w("n-sleeves", "side2"), w("n-mini")]]]) {
    const over = capOverTapeFront(wear, 9);
    // fdd567b: three samples a side, 0.01-0.02 cm proud (the notch)
    assert.deepEqual(over, [], `${name}: cap over the tape's top edge (cm) ${JSON.stringify(over)}`);
  }
});

test("stage A-pose (30 degrees), mixed colours: the tape's top edge stays clear too", () => {
  const over = capOverTapeFront([w("n-tee", "side2"), w("n-elbow"), w("n-mini")], 30);
  assert.deepEqual(over, [], `cap over the tape's top edge (cm) ${JSON.stringify(over)}`);
});
