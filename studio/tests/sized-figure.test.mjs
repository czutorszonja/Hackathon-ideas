// The figure in the size a visitor describes (24 Dec 2026): the same calm shape as the sample's, larger or
// smaller, and clothes that hang on it as well as they do there. The seat runs into the thighs without a
// shelf, the back into the neck in one curve; trousers fall from the hip in one line; sleeves cover the
// shoulder.
// Run from the repository root: node --test studio/tests/sized-figure.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { figure, finished } from "./figure-kit.mjs";

const SIZES = ["", "UK 6 petite", "UK 14 pear", "UK 20 apple, big bust", "UK 22 apple", "UK 26 apple"];
const named = (say) => say || "the sample";

/** The sharpest corner of a line between two heights: how much its slope changes over 1 cm. */
function corner(at, from, to) {
  let worst = { cm: 0, y: 0 };
  for (let y = from; y >= to; y -= 0.25) { const cm = Math.abs(at(y + 1) - 2 * at(y) + at(y - 1)); if (cm > worst.cm) worst = { cm, y }; }
  return worst;
}

test("the seat runs into the thighs, and the back into the neck, in one line on every size", () => {
  // (before: 0.47 to 0.68 behind and 0.43 to 0.65 in front, a corner over the thighs in profile; now up to 0.43 and 0.27)
  const most = { back: 0.46, front: 0.3, side: 0.15 };
  for (const say of SIZES) {
    const p = figure(say).profile;
    const line = { back: (y) => -Math.min(...p.sectionAt(y).map((q) => q[1])), front: (y) => Math.max(...p.sectionAt(y).map((q) => q[1])), side: (y) => Math.max(...p.sectionAt(y).map((q) => q[0])) };
    for (const [name, at] of Object.entries(line)) {
      const c = corner(at, p.crotchY + 3.5, p.crotchY - 12);
      assert.ok(c.cm < most[name], `${named(say)}: the ${name} turns by ${c.cm.toFixed(2)} at ${(c.y - p.crotchY).toFixed(1)} cm from the crotch`);
    }
    // (before: up to 0.19 cm off the line, a band across the shoulder blades of a fuller figure)
    const back = (y) => -Math.min(...p.torsoSectionAt(y).map((q) => q[1]));
    for (let y = p.armpitY - 4; y <= p.armpitY + 8; y += 0.5) {
      const cm = Math.abs(back(y) - (back(y - 1.5) + back(y + 1.5)) / 2);
      assert.ok(cm < 0.15, `${named(say)}: the back turns ${cm.toFixed(2)} cm at ${(y - p.armpitY).toFixed(1)} cm from the armpit`);
    }
  }
});

/** How far some meshes stand out at a height: { front, back }. */
function standsOut(meshes, y) {
  let front = -Infinity; let back = Infinity;
  for (const { positions: P, indices: I } of meshes) for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = 3 * I[t + e]; const b = 3 * I[t + ((e + 1) % 3)]; if ((P[a + 1] > y) === (P[b + 1] > y)) continue;
    const w = (y - P[a + 1]) / (P[b + 1] - P[a + 1]); const z = P[a + 2] + w * (P[b + 2] - P[a + 2]); front = Math.max(front, z); back = Math.min(back, z);
  }
  return { front, back: -back };
}

test("wide trousers fall from the hip in one line: no ledge under the seat of a fuller figure", () => {
  for (const say of SIZES) {
    const fig = figure(say); const meshes = finished(fig, "tram").filter((q) => /short|leg/.test(q.kind)).map((q) => q.built.mesh); assert.equal(meshes.length, 2);
    const rows = []; for (let d = 4; d >= -26; d--) rows.push({ d, ...standsOut(meshes, fig.profile.crotchY + d) });
    for (const side of ["front", "back"]) for (let i = 1; i < rows.length; i++) {
      const step = rows[i][side] - rows[i - 1][side]; const where = `${named(say)}: ${rows[i].d} cm from the crotch the ${side}`;
      assert.ok(step > -0.6, `${where} drops in ${(-step).toFixed(2)} cm in 1 cm`);
      assert.ok(step < 0.2, `${where} stands out again by ${step.toFixed(2)} cm`);
    }
  }
});

test("long sleeves cover the shoulder on every size", () => {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Whether the triangle lies on the ray from o along d, between 0.3 cm inside the skin and 2.2 cm off it. */
  const over = (o, d, q) => {
    const e1 = sub(q[1], q[0]), e2 = sub(q[2], q[0]), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) return false;
    const w = sub(o, q[0]), u = dot(w, h) / det; if (u < -1e-6 || u > 1 + 1e-6) return false;
    const c = cross(w, e1), v = dot(d, c) / det; if (v < -1e-6 || u + v > 1 + 1e-6) return false;
    const t = dot(e2, c) / det; return t > -0.3 && t < 2.2;
  };
  for (const say of SIZES) {
    const p = figure(say).profile, field = p.shoulderField, arm = p.armAt(0);
    const page = new StudioPage({ savedStores: [] }); page.loadSample("capsule", { fitting: true }); if (say) page.describeBody(say);
    const on = page.assemble({ do: "attach", piece: "long sleeves" }); assert.equal(on.ok, true, on.reason);
    const cloth = [];
    for (const m of buildOutfit(page.previewDrafts(), p, { display: "luxe" }).modules.filter((q) => /bodice|sleeve/.test(q.kind))) {
      const { positions: P, indices: I } = m.mesh;
      for (let t = 0; t < I.length; t += 3) { const q = [0, 1, 2].map((k) => [P[3 * I[t + k]], P[3 * I[t + k] + 1], P[3 * I[t + k] + 2]]); if (Math.max(q[0][0], q[1][0], q[2][0]) > 7 && Math.max(q[0][1], q[1][1], q[2][1]) > p.armpitY - 8) cloth.push(q); }
    }
    let bare = 0, seen = 0;
    for (const side of [1, -1]) for (let x = 10; x < 30; x += 0.8) for (let y = p.armpitY - 5; y < arm.c[1] + arm.a + 2; y += 0.8) {
      const at = (z) => [x, y, arm.c[2] + side * z]; if (field.G(at(0)) > 0) continue;
      let lo = 0, hi = 26; for (let i = 0; i < 22; i++) { const mid = (lo + hi) / 2; if (field.G(at(mid)) < 0) lo = mid; else hi = mid; }
      const skin = at(lo), out = field.grad(skin); if (Math.abs(out[2]) < 0.25) continue; seen++;
      if (!cloth.some((q) => over(skin, out, q))) bare++;
    }
    assert.ok(seen > 200 && bare <= seen * 0.015, `${named(say)}: ${bare} of ${seen} points on the shoulder show skin`);
  }
});
