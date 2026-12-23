// The decoration of the marketplace designs (js/decor.js): every recipe belongs to a real design, and what it
// does to the cloth keeps the garment whole. Run from the repository root: node --test studio/tests/decor.test.mjs
// The pictures themselves are judged by eye; the canvas work (prints, embroidery) needs a browser and is not covered here.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as THREE from "../vendor/three/three.module.js";
import { pieces } from "../js/collective-data.js";
import { decorated, recipeFor, shaped } from "../js/decor.js";
import { CLOTHS } from "../js/decor-cloth.js";
import { draftModule } from "../js/garments/index.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";

const M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20, upperArm: 30 };
const profile = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
const build = (item) => buildOutfit(item.parts.map((p) => {
  const r = draftModule(p.kind, { fit: { mode: "measure" }, measurements: M, cut: p.cut || {}, drape: p.drape || "medium" });
  assert.ok(r.ok, `${item.id}: ${r.reason}`); return r.draft;
}), profile, { display: "luxe" }).modules.filter((m) => m.mesh && m.mesh.positions);

test("every recipe belongs to a marketplace design and names a cloth that has its scan", () => {
  for (const id of decorated) {
    const item = pieces.find((p) => p.id === id), r = recipeFor(`mk-${id}-0`);
    assert.ok(item, `${id} is not in the marketplace`);
    if (r.cloth) { assert.ok(CLOTHS[r.cloth], `${id}: no cloth "${r.cloth}"`); assert.ok(existsSync(new URL(`../media/cloth/${CLOTHS[r.cloth].scan}.webp`, import.meta.url)), `${id}: the scan of ${r.cloth}`); }
  }
  assert.equal(recipeFor("tee"), null); assert.equal(recipeFor("mk-constructor-0"), null);
});

test("a recipe's fullness keeps the cloth whole: every point is a number, near the body, and the pieces still meet", () => {
  for (const id of decorated) {
    const item = pieces.find((p) => p.id === id); let above = null, base = null;
    for (const [i, mod] of build(item).entries()) {
      const recipe = recipeFor(`mk-${id}-${i}`), was = Float32Array.from(mod.mesh.positions), out = shaped(mod, recipe, THREE, above); if (out.topAt) above = out.topAt;
      const P = out.mesh.positions, N = out.mesh.normals, count = P.length / 3; let low = Infinity, high = -Infinity;
      assert.deepEqual(mod.mesh.positions, was, `${id}: the built cloth itself was changed`);
      for (const v of out.mesh.indices) assert.ok(v < count, `${id}: a triangle points past the cloth`);
      const drawn = new Set(out.mesh.indices); let lost = 0;
      const Q = mod.mesh.normals, before = [...new Set(mod.mesh.indices)].filter((v) => Math.hypot(Q[3 * v], Q[3 * v + 1], Q[3 * v + 2]) < 0.5).length; // (a few under the crotch, never seen)
      for (const v of drawn) {
        const [x, y, z] = [P[3 * v], P[3 * v + 1], P[3 * v + 2]], l = Math.hypot(N[3 * v], N[3 * v + 1], N[3 * v + 2]);
        if (!(Math.hypot(x, z) < 110 && y > -1 && y < 175)) assert.fail(`${id} part ${i}: a point at ${x}, ${y}, ${z}`);
        if (!(l > 0.5 && l < 1.5)) lost++;
        low = Math.min(low, y); high = Math.max(high, y);
      }
      assert.ok(lost <= 4 * before, `${id} part ${i}: ${lost} points that face nowhere`);
      if (/-base$/.test(mod.kind)) base = low; else if (base !== null) assert.ok(high > base - 0.6, `${id}: a gap of ${(base - high).toFixed(1)} cm under the ${item.parts[0].kind}`);
    }
  }
});

test("the scans of the cloth stay small", () => {
  const dir = new URL("../media/cloth/", import.meta.url); let all = 0;
  for (const f of readdirSync(dir)) { const b = readFileSync(new URL(f, dir)).length; all += b; assert.ok(b < 200e3, `${f}: ${b} bytes`); }
  assert.ok(all < 1.2e6, `${all} bytes`);
});
