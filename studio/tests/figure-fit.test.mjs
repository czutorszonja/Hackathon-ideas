// The marketplace designs on figures other than the sample one (js/grade.js): the finish of a design is
// written in centimetres on the sample figure, so on a fuller, smaller or taller one its hips, hems, folds
// and collars have to be carried over, not drawn at the sample's places.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { figure, finished, pokes, strays } from "./figure-kit.mjs";
import { gradeOf } from "../js/grade.js";

/** Longest side (cm) any triangle of the finished cloth may have: a little over what the design has on the sample figure. */
const DESIGNS = { atlas: 3.5, folio: 3.5, ray: 10, meridian: 3.5, hibiscus: 3.5, daisy: 3.5, axis: 5, slipstream: 5, fold: 4.5, opera: 6.5 };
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
