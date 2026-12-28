// The decoration of the marketplace designs (js/decor.js): every recipe belongs to a real design, and what it
// does to the cloth keeps the garment whole. Run from the repository root: node --test studio/tests/decor.test.mjs
// The pictures themselves are judged by eye; the canvas work (prints, embroidery) needs a browser and is not covered here.
import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import * as THREE from "../vendor/three/three.module.js";
import { pieces } from "../js/collective-data.js";
import { decorated, recipeFor, shaped } from "../js/decor.js";
import { CLOTHS, clothFor } from "../js/decor-cloth.js";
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

test("a piece taken over into the next outfit is the same cloth again: finishing one copy leaves the next untouched", async () => {
  const { buildOutfit } = await import("../js/garment-mesh.js"), { mannequinProfile } = await import("../js/mannequin.js"), { draftModule } = await import("../js/garments/index.js"), { pieces } = await import("../js/collective.js"), { recipeFor, shaped } = await import("../js/decor.js");
  const item = pieces.find((p) => p.id === "yard"), M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20, upperArm: 30 };
  const drafts = item.parts.map((p) => draftModule(p.kind, { fit: { mode: "measure" }, measurements: M, cut: p.cut || {}, drape: p.drape || "medium" }).draft);
  const base = buildOutfit(drafts, mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 }), { display: "luxe" }).modules.find((m) => m.kind === "shorts-base");
  const one = shaped(base, { id: "yard", shape: [(p) => p] }, null), before = Array.from(one.mesh.aoShade); assert.equal(typeof recipeFor, "function");
  for (const k of ["positions", "normals", "aoShade"]) one.mesh[k].fill(0.123);
  const two = one.again(base); assert.deepEqual(Array.from(two.mesh.aoShade), before); assert.equal(two.made, one.made); assert.notEqual(two.mesh.positions, one.mesh.positions); assert.ok(two.mesh.positions.some((v) => v > 50));
});

test("a print keeps its maker's cloth when its own colour is asked for, so it stays visible", async () => {
  const { pieces, suggestedCloth } = await import("../js/collective.js"), of = id => pieces.find(p => p.id === id);
  assert.equal(suggestedCloth(of("amarena"), "a red checked skirt"), of("amarena").fabric);
  assert.equal(suggestedCloth(of("meadow"), "red sleeves"), of("meadow").fabric);
  assert.notEqual(suggestedCloth(of("amarena"), "a blue checked skirt"), of("amarena").fabric);
});

test("a full sleeve hangs by its own weight: near the arm on top, lowest under it, never blown up; sleeves designed in the Studio the same", async () => {
  const { studioRecipe } = await import("../js/decor.js"), { StudioPage } = await import("../js/app.js");
  // how far the cloth stands off the arm below the shoulder, over it and under it (cm)
  const off = (mod, recipe) => {
    const out = shaped(mod, recipe, THREE).mesh, P = out.positions, room = { over: 0, under: 0, least: Infinity };
    for (const v of new Set(out.indices)) { const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]], t = profile.armParamOf(p); if (t < 14) continue; const c = profile.clearance(p, ["arms"]); room.least = Math.min(room.least, c); const n = [...p]; n[1] -= 0.5; const side = profile.clearance(n, ["arms"]) < c ? "over" : "under"; room[side] = Math.max(room[side], c); }
    return room;
  };
  for (const id of ["vesper", "rose", "sonnet", "souffle", "meadow", "lagoon", "cherry"]) {
    const item = pieces.find((p) => p.id === id), room = off(build(item)[0], recipeFor(`mk-${id}-0`)), say = `${id}: ${JSON.stringify(room)}`;
    assert.ok(room.least > 0, `${say}: the cloth is in the arm`); assert.ok(room.over < 6 && room.under < 8, `${say}: it stands off like a balloon`); assert.ok(room.under > room.over, `${say}: its weight is not under the arm`);
  }
  const hang = (sleeve) => { const [mod] = build({ id: sleeve.profile, parts: [{ kind: "sleeve", cut: { sleeve } }] }), draft = draftModule("sleeve", { fit: { mode: "measure" }, measurements: M, cut: { sleeve }, drape: "medium" }).draft; return [mod, StudioPage.prototype.hangOf.call({ looks: [{ id: "l", mode: "custom" }] }, { uid: "pc-1", look: "l", kind: "sleeve", cut: { sleeve } }, draft)]; };
  for (const cut of [{ profile: "bishop", length: "wrist", cuff: { type: "band", lenCm: 5 } }, { profile: "puff", length: "elbow", cuff: { type: "band", lenCm: 4 } }, { profile: "lantern", length: "three-quarter", cuff: { type: "band", lenCm: 6 } }, { profile: "bishop", length: "wrist", sides: "right", cuff: { type: "band", lenCm: 5 } }]) {
    const [mod, h] = hang({ folds: "gathered", ...cut }), recipe = studioRecipe(h); assert.ok(recipe && recipe.shape, `${cut.profile}: no hang`);
    const room = off(mod, recipe), say = `${cut.profile} ${cut.length} ${cut.sides || ""}: ${JSON.stringify(room)}`; assert.ok(room.least > 0 && room.over < 6 && room.under < 8 && room.under > room.over, say);
  }
  for (const cut of [{ profile: "bell", length: "wrist", folds: "flared" }, { profile: "straight", length: "wrist" }, { profile: "bishop", length: "wrist", folds: "pleated" }]) assert.equal(hang(cut)[1], null, `${cut.profile} ${cut.folds || ""} has its own drawing`);
});

test("a velvet design in the capsule's crepe is crepe: no velvet shine on a pale skirt", () => {
  const velvet = decorated.map((id) => [id, recipeFor(`mk-${id}-0`)]).filter(([, r]) => r.cloth === "velvet" && r.fabric);
  assert.ok(velvet.length > 3);
  for (const [id, r] of velvet) {
    assert.equal(clothFor(r, { fabric: r.fabric }, r.fabric).name, "velvet", `${id} in its designer's own fabric`);
    assert.equal(clothFor(r, { colour: "ivory" }, r.fabric).name, "wool", `${id} in a studio colour`);
  }
  // photographs taken off the stage are told the fabric as well
  const preview = readFileSync(new URL("../js/preview3d.js", import.meta.url), "utf8"), at = preview.indexOf("function shotFaceSpec(");
  assert.match(preview.slice(at, preview.indexOf("\n  }", at)), /fabric: g\.fabric/);
});

test("the Icebreak collar lies flat: nothing of it stands above the shoulder", () => {
  const item = pieces.find((p) => p.id === "icebreak"), src = readFileSync(new URL("../js/decor/tops2.js", import.meta.url), "utf8"), own = src.slice(src.indexOf("  icebreak: {"), src.indexOf("  // Hibiscus blouse"));
  assert.ok(item && !/\bfold\b\(/.test(own));
  // a control point of a sheet is [x, y, lift], drawn on the body: a fourth number would let the fabric stand off it
  const collar = own.slice(own.indexOf("const sheet"));
  assert.match(collar, /body: true/);
  for (const [, y] of collar.matchAll(/\[[\d.]+, (1\d\d(?:\.\d+)?)\]/g)) assert.ok(Number(y) < 146, `${y} cm is above the shoulder`);
  assert.doesNotMatch(collar, /\[-?\d{1,2}(?:\.\d+)?, 1\d\d(?:\.\d+)?, -?[\d.]+, -?[\d.]+\]/);
});
