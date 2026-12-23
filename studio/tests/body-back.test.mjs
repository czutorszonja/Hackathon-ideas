// The back in side view (founder, 22 Dec: "the mannequin and the tops have breast on the back as well as
// on the front"). Above the waist the back is one calm line, furthest out at the shoulder blades, with
// no bulge at bust height; the bust is in front only. The tops follow it.
// Run from the repository root: node --test studio/tests/body-back.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, setProofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const FIGURE = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BODIES = [FIGURE, { heightCm: 160, bust: 82, waist: 64, hip: 90 }, { heightCm: 168, bust: 104, waist: 84, hip: 110 }];
const say = (b) => `${b.heightCm} cm, ${b.bust}/${b.waist}/${b.hip}`;

/** How far a line stands out at y from the straight line between its points 5 cm above and below. */
const swell = (at, y) => at(y) - (at(y - 5) + at(y + 5)) / 2;

test("the mannequin's back: furthest out at the shoulder blades, one calm line down to the waist, no bulge at bust height", () => {
  for (const body of BODIES) {
    const p = mannequinProfile(body);
    const back = (y) => -Math.min(...p.torsoSectionAt(y).map((q) => q[1]));
    const front = (y) => Math.max(...p.torsoSectionAt(y).map((q) => q[1]));
    let far = -1; let yFar = 0;
    for (let y = p.waistY; y <= p.shoulderY; y += 0.5) if (back(y) > far) { far = back(y); yFar = y; }
    assert.ok(yFar > p.bustY + 2 && yFar < p.shoulderY - 2, `${say(body)}: the back is furthest out at y ${yFar.toFixed(1)} (bust ${p.bustY.toFixed(1)}, shoulder ${p.shoulderY.toFixed(1)})`);
    assert.ok(far - back(p.waistY) > 0.6, `${say(body)}: the small of the back lies ${(far - back(p.waistY)).toFixed(2)} cm in from the blades`);
    // (the body's shape is a real one's now, body-sections.js: its back is gently round over the blades,
    // 0.48 cm over 10 cm; a bust behind stood out more than twice that)
    // it only ever falls in from the blades to the waist, and nothing swells out at the bust
    for (let y = p.waistY; y < yFar - 0.5; y += 0.5) assert.ok(back(y + 0.5) > back(y) - 0.02, `${say(body)}: the back comes in again at y ${(y + 0.5).toFixed(1)}`);
    assert.ok(Math.abs(swell(back, p.bustY)) < 0.6, `${say(body)}: the back swells ${swell(back, p.bustY).toFixed(2)} cm at bust height`);
    // the bust is there, in front
    assert.ok(swell(front, p.bustY) > 0.7, // (0.86 on the real body)
      `${say(body)}: the bust stands out ${swell(front, p.bustY).toFixed(2)} cm in front`);
    // no lobes behind: across the bust section the back is furthest out at its centre
    const s = p.torsoSectionAt(p.bustY).filter((q) => q[1] < 0);
    // (the depth at x = 0, between the section's two points either side of it: the real back is flat there)
    const near = (g) => s.filter((q) => g * q[0] >= 0).sort((u, v) => Math.abs(u[0]) - Math.abs(v[0]))[0];
    const [l, r] = [near(-1), near(1)]; const mid = r[0] - l[0] > 1e-6 ? l[1] + ((r[1] - l[1]) * -l[0]) / (r[0] - l[0]) : l[1];
    assert.ok(Math.min(...s.map((q) => q[1])) > mid - 0.02, `${say(body)}: the back's centre is its furthest point`);
  }
});

test("the tops follow it: no bulge on the back at bust height, fitted or loose, with or without sleeves", () => {
  const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  const p = mannequinProfile(FIGURE);
  const top = (fit, neck = "crew") => ({ kind: "bodice", options: {}, drape: "medium", cut: { body: { fit, length: "waist" }, neck: { style: neck }, shoulder: { style: "set" } } });
  const sleeves = { kind: "sleeve", options: {}, drape: "medium", cut: { sleeve: { length: "wrist", profile: "straight" } } };
  try {
    for (const capsule of [true, false]) for (const fit of ["bodycon", "fitted", "relaxed", "oversized"]) for (const more of [[], [sleeves]]) {
      const r = pg.compute({ modules: [top(fit), ...more] });
      assert.notEqual(r.ok, false, r.reason);
      setProofCut(capsule);
      const m = buildOutfit(r.derived.drafts, p, { display: "luxe" }).modules.find((q) => q.kind === "bodice");
      const P = m.mesh.positions; const I = m.mesh.indices;
      // the cloth's back at a height, near the centre back
      const back = (y) => {
        let z = Infinity;
        for (let q = 0; q < I.length; q += 3) for (let e = 0; e < 3; e++) {
          const a = I[q + e]; const b = I[q + ((e + 1) % 3)]; const ya = P[3 * a + 1] - y; const yb = P[3 * b + 1] - y;
          if ((ya > 0) !== (yb > 0) && Math.abs(P[3 * a]) < 9) z = Math.min(z, P[3 * a + 2] + (ya / (ya - yb)) * (P[3 * b + 2] - P[3 * a + 2]));
        }
        return -z;
      };
      const name = `${fit}${more.length ? " with sleeves" : ""}, ${capsule ? "capsule" : "standard"} path`;
      // (a loose top falls straight from the blades, so it is measured against the further of its
      // points 5 cm above and below the bust: a bulge stands out from both)
      const out = back(p.bustY) - Math.max(back(p.bustY - 5), back(p.bustY + 5));
      assert.ok(out < 0.35, `${name}: the back stands out ${out.toFixed(2)} cm at bust height`);
    }
  } finally { setProofCut(false); }
});
