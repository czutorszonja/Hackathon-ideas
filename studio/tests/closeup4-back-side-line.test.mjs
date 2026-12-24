// (CU4 BK) Close-up round 4: the crew top's side line seen from the back three-quarters in the
// editorial pose (9 degrees). Drafted ring by ring at the trunk's girth plus the ease, the back took
// the trunk's own profile, so from yaw 145 / 215 the line next to the arm pinched in just under the
// armpit and bulged out a hand lower: a small step. The back columns are now faired down their height
// (swFairBack) so the line runs from the armpit as one curve. Front columns, the stage A-pose (30
// degrees) and the cloth's distance off the back stay as they were.
// Run from the repository root: node --test studio/tests/closeup4-back-side-line.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const w = (uid, face = "side1") => ({ uid, face });
const bodice = (wear, deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { wear }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
  return { prof, part: o.modules.find((m) => m.kind === "bodice").parts[0] };
};

/** The bodice's silhouette edge (furthest extent to the camera's right) seen from yaw, row by row (0.1 cm) from y0 down to y1. */
const silhouette = (part, yaw, y0, y1) => {
  const a = (yaw * Math.PI) / 180; const sg = yaw > 180 ? -1 : 1; const r = [sg * Math.cos(a), 0, -sg * Math.sin(a)];
  const P = part.positions; const I = part.indices; const ys = [];
  for (let y = y0; y >= y1; y -= 0.1) ys.push(y);
  const best = new Float64Array(ys.length).fill(-1e9);
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const A = I[t + e]; const B = I[t + ((e + 1) % 3)];
    let ya = P[3 * A + 1]; let yb = P[3 * B + 1]; let sa = P[3 * A] * r[0] + P[3 * A + 2] * r[2]; let sb = P[3 * B] * r[0] + P[3 * B + 2] * r[2];
    if (ya > yb) { [ya, yb] = [yb, ya]; [sa, sb] = [sb, sa]; }
    if (yb === ya) continue;
    for (let k = 0; k < ys.length; k++) { const y = ys[k]; if (y < ya || y > yb) continue; const s = sa + ((sb - sa) * (y - ya)) / (yb - ya); if (s > best[k]) best[k] = s; }
  }
  return best;
};
/** The largest step in a silhouette: how far a point stands off the chord of its neighbours 1 cm above and below. */
const step = (s) => { let m = 0; for (let k = 10; k < s.length - 10; k++) m = Math.max(m, Math.abs(s[k] - (s[k - 10] + s[k + 10]) / 2)); return m; };
const sideSteps = (part, prof, yaws) => yaws.map((yaw) => step(silhouette(part, yaw, prof.armpitY - 0.5, prof.armpitY - 11)));

test("editorial pose (9 degrees), back three-quarters: the crew top's side line under the arm runs as one curve (no pinch and bulge)", () => {
  for (const wear of [[w("n-tee"), w("n-mini")], [w("n-tee"), w("n-sleeves"), w("n-mini")], [w("n-tee", "side2"), w("n-elbow"), w("n-mini")]]) {
    const { prof, part } = bodice(wear, 9);
    const st = sideSteps(part, prof, [130, 145, 215, 230]);
    // 763370b: 0.117 / 0.077 / 0.084 / 0.117 cm; faired: about 0.06 / 0.035 / 0.034 / 0.06
    for (const [i, yaw] of [130, 145, 215, 230].entries()) assert.ok(st[i] < 0.08, `yaw ${yaw}: the side line steps ${st[i].toFixed(3)} cm off its chord`);
    // (on the real body's sections, body-sections.js, up to 0.072)
    // the yaw 145 / 215 views of the brief: under a millimetre (0.072 on the real body)
    assert.ok(Math.max(st[1], st[2]) < 0.08, `yaw 145/215 steps ${st[1].toFixed(3)} / ${st[2].toFixed(3)} cm`);
  }
});

test("editorial pose (9 degrees): the faired back keeps its ease (never clings) and the front is not moved", () => {
  const { prof, part } = bodice([w("n-tee"), w("n-mini")], 9);
  const F = prof.shoulderField; const P = part.positions; const used = new Set(part.indices);
  let mn = 1e9;
  for (let v = 0; v < P.length / 3; v++) {
    const y = P[3 * v + 1]; const z = P[3 * v + 2];
    if (!used.has(v) || y > prof.armpitY - 2 || y < prof.bustY - 4 || z > -2) continue;
    mn = Math.min(mn, F.parts([P[3 * v], y, z]).trunk);
  }
  assert.ok(mn > 0.4, `the back between armpit and bust lies ${mn.toFixed(2)} cm off the trunk at its closest`);
  // the front view's side line (front columns only, never faired): 0.203 cm on 763370b, 0.194 on the body
  // whose back no longer swells at the bust (body-back.test.mjs);
  // the far edge from the other three-quarters (back columns) no worse than its 0.084 / 0.077 there
  const st = sideSteps(part, prof, [0, 35, 325]);
  assert.ok(st[0] < 0.2, `front view side line ${st[0].toFixed(3)} cm (never more than before the real body: 0.194)`);
  assert.ok(st[1] < 0.085 && st[2] < 0.085, `far edge ${st[1].toFixed(3)} / ${st[2].toFixed(3)} cm`);
});

test("stage A-pose (30 degrees): the fairing is gated off (the side line is as it was)", () => {
  const { prof, part } = bodice([w("n-tee"), w("n-mini")], 30);
  const st = sideSteps(part, prof, [130, 145, 215, 230]);
  // 763370b at 30 degrees: 0.095 / 0.091 / 0.091 / 0.097 cm; the steps were the back's own swell at the
  // bust, so on the body without it (body-back.test.mjs) they are smaller: 0.049 / 0.071 / 0.071 / 0.048;
  // on the natural figure (two rounded forms in front, a straight rib cage) smaller again:
  // 0.040 / 0.049 / 0.046 / 0.040
  for (const [i, want] of [0.040, 0.049, 0.046, 0.040].entries()) assert.ok(Math.abs(st[i] - want) < 0.005, `30 degrees: ${st[i].toFixed(3)} cm (expected ${want})`);
});
