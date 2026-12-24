// The marketplace designs on figures other than the sample one (js/grade.js): the finish of a design is
// written in centimetres on the sample figure, so on a fuller, smaller or taller one its hips, hems, folds
// and collars have to be carried over, not drawn at the sample's places.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as THREE from "../vendor/three/three.module.js";
import { dressing } from "../js/decor.js";
import { figure, finished, pokes, strays } from "./figure-kit.mjs";
import { gradeOf } from "../js/grade.js";

/** Longest side (cm) any triangle of the finished cloth may have: a little over what the design has on the sample figure. */
const DESIGNS = { atlas: 3.5, folio: 3.5, ray: 10, meridian: 3.5, hibiscus: 3.5, daisy: 3.5, axis: 5, slipstream: 5, fold: 4.5, opera: 9 };
const FIGURES = ["", "UK 6", "UK 20", "UK 26, apple", "petite UK 8, pear", "tall UK 12, rectangle"];

test("the sample figure needs no grading: what is finished there is what the recipe says", () => {
  assert.equal(gradeOf(figure("").profile), null);
  for (const say of FIGURES.slice(1)) assert.equal(typeof gradeOf(figure(say).profile), "function", say);
});

test("the measured places of every design (js/decor/spans.js) are up to date", () => {
  execFileSync(process.execPath, [fileURLToPath(new URL("../../scripts/build-spans.mjs", import.meta.url)), "--check"], { stdio: "pipe" });
});

for (const say of FIGURES) {
  test(`${say || "the sample figure"}: the cloth clears the body, and none of it is torn or stretched`, () => {
    const fig = figure(say), wrong = [];
    for (const [id, most] of Object.entries(DESIGNS)) for (const p of finished(fig, id)) {
      if (!p.recipe || p.recipe.id !== id) continue;
      const s = strays(p), k = pokes(fig.profile, p);
      if (k.cm > -0.1) wrong.push(`${id} ${p.kind}: the body is ${(-k.cm).toFixed(2)} cm inside the cloth at ${k.y} cm up, ${k.deg}°`);
      if (s.long > most) wrong.push(`${id} ${p.kind}: a triangle ${s.long.toFixed(1)} cm long (at most ${most})`);
      if (s.torn > 2) wrong.push(`${id} ${p.kind}: ${s.torn} long triangles face against their own light`);
    }
    assert.deepEqual(wrong, []);
  });
}

test("a skirt hangs from the hip: on a fuller figure it is nowhere narrower below the hip than at it", () => {
  const fig = figure("UK 20"), p = finished(fig, "opera").find((q) => q.kind === "skirt-length"), wide = (y) => { let r = 0; for (let i = 0; i < p.positions.length; i += 3) if (Math.abs(p.positions[i + 1] - y) < 1.5) r = Math.max(r, Math.abs(p.positions[i])); return r; };
  const at = [60, 50, 40, 30, 20, 10].map(wide);
  for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1] - 0.5, `half widths from 60 cm down to 10 cm: ${at.map((v) => v.toFixed(1)).join(", ")}`);
});

const top = (fig, id) => finished(fig, id).find((p) => p.kind === "bodice");
for (const say of ["UK 14, pear", "UK 22", "UK 26, apple"]) {
  test(`${say}: a top's own cap sleeves lie over the arm, not in it`, () => {
    const fig = figure(say), F = fig.profile.shoulderField, X = fig.profile.armAt(0).c[0], wrong = [];
    for (const id of ["noir", "vow", "fold", "icebreak"]) {
      const t = top(fig, id); let least = Infinity, seen = 0;
      for (const p of dressing(t.mod, { ...t.recipe, art: null }, THREE).pieces) for (let i = 0; i < p.pos.length; i += 3) { const q = [p.pos[i], p.pos[i + 1], p.pos[i + 2]]; if (Math.abs(q[0]) < X + 1 || q[1] < fig.profile.armpitY) continue; seen++; least = Math.min(least, F.arm(q)); }
      if (!(seen > 200 && least > 0.1)) wrong.push(`${id}: ${seen} points over the arm, the nearest ${least.toFixed(2)} cm off it`);
    }
    assert.deepEqual(wrong, []);
  });
}

test("a fuller arm does not bite the front of the armhole in towards the neck", () => {
  const edge = (say) => {
    const { profile: p, ...fig } = figure(say), { positions: P, indices: I } = top({ profile: p, ...fig }, "leaf").built.mesh, X = p.armAt(0).c[0], sides = new Map(); let x = Infinity;
    for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) { const a = I[i + e], b = I[i + ((e + 1) % 3)], k = a < b ? `${a},${b}` : `${b},${a}`; sides.set(k, (sides.get(k) || 0) + 1); }
    for (const [k, n] of sides) if (n === 1) { const v = 3 * +k.split(",")[0]; if (P[v] > X * 0.55 && P[v + 2] > 0 && P[v + 1] > p.armpitY + 1 && P[v + 1] < p.shoulderY + 1) x = Math.min(x, P[v]); }
    return x / X;
  };
  const sample = edge("");
  for (const say of ["UK 14", "UK 22", "UK 26, apple"]) assert.ok(edge(say) > sample - 0.06, `${say}: ${edge(say).toFixed(2)} of the way out to the shoulder (the sample figure ${sample.toFixed(2)})`);
});
