// (CA) Close-up round 4: the crew top worn alone read as a box from the side (yaw 90 / 270, both
// poses): the cap ran on at its full ease (about 0.6 cm over the arm) straight down to the zip ring
// and stopped there in a bare cut edge, so its walls stood straight and the hem's corners were square.
// Over its last few centimetres the cap now draws in towards the arm and the edge turns under in a
// soft roll, so the side silhouette rounds off onto the arm like a fitted set-in sleeve's hem. With a
// sleeve zipped on nothing changes (the join ring keeps its ease for the sleeve and the zip tape).
// Geometry measures over the figure's real arm mesh, not pixels.
// Run from the repository root: node --test studio/tests/closeup4-cap-hem.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { makeMannequin, mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const w = (uid, face = "side1") => ({ uid, face });
const INK_ALONE = [w("n-tee", "side2"), w("n-mini")];
const PEARL_LONG = [w("n-tee"), w("n-sleeves"), w("n-mini")];

/** Distance along the ray o + s d to the furthest crossing of triangle v (null if none). */
const ray = (o, d, v) => {
  const e1 = [0, 1, 2].map((i) => v[1][i] - v[0][i]); const e2 = [0, 1, 2].map((i) => v[2][i] - v[0][i]);
  const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2]; if (Math.abs(det) < 1e-12) return null;
  const tv = [0, 1, 2].map((i) => o[i] - v[0][i]); const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) return null;
  const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
  const s = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) / det; if (s < 0 || u + s > 1) return null;
  const r = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det; return r > 0 ? r : null;
};

/**
 * The left cap (x > 0) of the outfit's crew top: per drawn cap row (the module's capRows, the last
 * 4 cm), the row's arm parameter and each column's clearance over the arm's skin, measured along the
 * column's own radial ray in the ring plane; plus the bodice mesh and the arm frame for the hem checks.
 */
const capProfile = (wear, deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { wear }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
  const geo = makeMannequin({ ...BODY, armAngleDeg: deg, roundShoulder: true });
  const FP = geo.attributes.position.array; const FI = geo.index.array;
  const bod = o.modules.find((m) => m.kind === "bodice");
  const rows = bod.capRows; const C = rows[0].length / 3;
  const sg = Math.sign(rows[rows.length - 1][0]);
  const tJ = prof.sleeveJoinT;
  const tris = [];
  for (let t = 0; t < FI.length; t += 3) {
    const v = [FI[t], FI[t + 1], FI[t + 2]].map((k) => [FP[3 * k], FP[3 * k + 1], FP[3 * k + 2]]);
    if (v.some((p) => Math.sign(p[0]) === sg && Math.abs(p[0]) > 10)) tris.push(v);
  }
  const frameAt = (t) => { const k = prof.armAt(Math.min(t, tJ)); return { c: [sg * k.c[0], k.c[1], k.c[2]], T: [sg * k.T[0], k.T[1], k.T[2]] }; };
  const skinR = (o0, dir) => { let best = null; for (const v of tris) { const r = ray(o0, dir, v); if (r != null && (best == null || r > best)) best = r; } return best; };
  const inner = [-sg, 0, 0];
  const out = [];
  for (const row of rows) {
    const cen = [0, 0, 0]; for (let j = 0; j < C; j++) for (let q = 0; q < 3; q++) cen[q] += row[3 * j + q] / C;
    const t = prof.armParamOf([Math.abs(cen[0]), cen[1], cen[2]]);
    if (t < tJ - 4.2) continue;
    const { c, T } = frameAt(t);
    const cols = [];
    for (let j = 0; j < C; j++) {
      const p = [row[3 * j], row[3 * j + 1], row[3 * j + 2]];
      const d0 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const dt = d0[0] * T[0] + d0[1] * T[1] + d0[2] * T[2];
      const dr = [d0[0] - dt * T[0], d0[1] - dt * T[1], d0[2] - dt * T[2]]; const L = Math.hypot(...dr);
      const dir = dr.map((x) => x / L); const o0 = [c[0] + dt * T[0], c[1] + dt * T[1], c[2] + dt * T[2]];
      const s = skinR(o0, dir);
      cols.push({ dir, cl: s == null ? NaN : L - s, cosI: dir[0] * inner[0] + dir[1] * inner[1] + dir[2] * inner[2] });
    }
    out.push({ dt: t - tJ, cols });
  }
  return { prof, bod, out, tJ, sg, frameAt, skinR, inner };
};
/** The side silhouette's columns: the ones facing most to the front (+z) and to the back (-z). */
const sideCols = (cols) => [cols.reduce((a, b) => (b.dir[2] > a.dir[2] ? b : a)), cols.reduce((a, b) => (b.dir[2] < a.dir[2] ? b : a))];

for (const deg of [9, 30]) {
  test(`crew alone, ${deg} deg: the cap draws in towards the arm over its last centimetres (no straight walls to a square hem)`, () => {
    const { out } = capProfile(INK_ALONE, deg);
    const hem = out[out.length - 1]; const up = out.find((r) => r.dt >= -3.7);
    assert.ok(hem && up && up.dt < -3, "rows from 3-4 cm above the hem to the hem");
    for (const [k, side] of ["front", "back"].entries()) {
      const cH = sideCols(hem.cols)[k].cl; const cU = sideCols(up.cols)[k].cl;
      // 763370b: 0.59-0.62 at the hem, as far off the arm as 3.6 cm above it
      assert.ok(cH <= 0.45, `${side} of the arm: the hem stands ${cH.toFixed(2)} cm off the skin (<= 0.45: it closes onto the arm)`);
      assert.ok(cH >= 0.25, `${side} of the arm: the hem keeps ${cH.toFixed(2)} cm over the skin (>= 0.25: the arm never shows through)`);
      assert.ok(cU - cH >= 0.15, `${side} of the arm: the cap narrows by ${(cU - cH).toFixed(2)} cm from ${(-up.dt).toFixed(1)} cm above the hem (>= 0.15)`);
    }
    // no column round the outer arm comes nearer the skin than 0.25 cm on any of these rows
    for (const r of out) for (const c of r.cols) if (c.cosI < 0.3 && Number.isFinite(c.cl)) assert.ok(c.cl >= 0.25, `row ${r.dt.toFixed(2)}: a column ${c.cl.toFixed(2)} cm over the skin`);
  });

  test(`crew alone, ${deg} deg: the hem turns under round the outer arm (cloth past the hem ring, inside it)`, () => {
    const { bod, prof, tJ, sg, frameAt, skinR, inner } = capProfile(INK_ALONE, deg);
    const P = bod.mesh.positions;
    let n = 0; let inside = 0; let minCl = Infinity;
    for (let v = 0; v < P.length; v += 3) {
      const p = [P[v], P[v + 1], P[v + 2]]; if (Math.sign(p[0]) !== sg || Math.abs(p[0]) < 8) continue;
      const t = prof.armParamOf([Math.abs(p[0]), p[1], p[2]]);
      if (!(t > tJ - 0.6 && t < tJ + 0.6)) continue;
      const { c, T } = frameAt(tJ);
      const d0 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const dt = d0[0] * T[0] + d0[1] * T[1] + d0[2] * T[2];
      const dr = [d0[0] - dt * T[0], d0[1] - dt * T[1], d0[2] - dt * T[2]]; const L = Math.hypot(...dr); if (L > 9) continue;
      const dir = dr.map((x) => x / L);
      if (dir[0] * inner[0] + dir[1] * inner[1] + dir[2] * inner[2] > 0) continue; // the outer half of the arm
      const s = skinR([c[0] + dt * T[0], c[1] + dt * T[1], c[2] + dt * T[2]], dir); if (s == null) continue;
      const cl = L - s; minCl = Math.min(minCl, cl);
      if (t > tJ + 0.03) n++;
      // (the cap itself keeps >= 0.25 cm over the skin round the outer arm: the first test)
      if (cl < 0.2) inside++;
    }
    // 763370b: the cap stops at the hem ring (no cloth past it round the outer arm)
    assert.ok(n >= 20, `cloth just past the hem ring round the outer arm (${n} vertices)`);
    assert.ok(inside >= 20, `the roll turns in towards the arm (${inside} vertices within 0.2 cm of the skin)`);
    assert.ok(minCl >= 0.03, `the turned edge stays over the skin (closest ${minCl.toFixed(2)} cm, >= 0.03)`);
  });
}

test("with a sleeve zipped on the cap's join ring keeps its ease (the sleeve and its zip tape meet it as before)", () => {
  for (const deg of [9, 30]) {
    const { out, bod } = capProfile(PEARL_LONG, deg);
    assert.ok(!bod.capHemRolled, `${deg} deg: no turned hem under a sleeve`);
    const hem = out[out.length - 1];
    for (const c of sideCols(hem.cols)) assert.ok(c.cl >= 0.55, `${deg} deg: the join ring stands ${c.cl.toFixed(2)} cm off the arm at the side (>= 0.55)`);
  }
});
