// The marketplace designs on figures other than the sample one (js/grade.js): the finish of a design is
// written in centimetres on the sample figure, so on a fuller, smaller or taller one its hips, hems, folds
// and collars have to be carried over, not drawn at the sample's places.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as THREE from "../vendor/three/three.module.js";
import { dressing, tucked } from "../js/decor.js";
import { figure, finished, pokes, reach, strays } from "./figure-kit.mjs";
import { gradeOf } from "../js/grade.js";
import { pieces } from "../js/collective-data.js";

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
test("a top is a sleeveless garment of its own: nothing drawn on it lies over the arm, on any size", () => {
  // (the founder, 24 Dec 2026: "remnant bodice has a sleeve already"; a sleeve is a piece you zip on)
  const wrong = [];
  for (const say of ["", "UK 14, pear", "UK 26, apple"]) {
    const fig = figure(say), X = fig.profile.armAt(0).c[0];
    for (const item of pieces.filter((q) => q.parts.some((p) => p.kind === "bodice"))) {
      const t = top(fig, item.id); if (!t.recipe) continue;
      let far = 0, below = 0;
      for (const p of dressing(t.mod, { ...t.recipe, art: null }, THREE).pieces) for (let i = 0; i < p.pos.length; i += 3) {
        if (Math.abs(p.pos[i]) > X + 2.5 && p.pos[i + 1] > fig.profile.armpitY) { below++; far = Math.max(far, Math.abs(p.pos[i]) - X); }
      }
      if (below) wrong.push(`${say || "sample"} ${item.id}: ${below} points, up to ${far.toFixed(1)} cm out over the arm`);
    }
  }
  assert.deepEqual(wrong, []);
});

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

test("a skirt and its waistband stay under the top worn over them, on every size", () => {
  // (the gingham skirt's band stood out through a plain top above its hem from UK 14 up: red specks on green)
  const wrong = [];
  for (const say of ["", "UK 14, pear", "UK 22"]) {
    const worn = finished(figure(say), "leaf+amarena"), over = worn.find((p) => p.kind === "bodice"), skirt = worn.find((p) => p.kind === "skirt-base");
    const band = dressing(skirt.mod, { ...skirt.recipe, art: null }, THREE).pieces.map((p) => { const flat = Float32Array.from(p.pos); return { positions: tucked(flat, over, 0.15, 0.3) || flat, indices: p.idx }; });
    let hem = Infinity, seen = 0; for (const i of over.indices) hem = Math.min(hem, over.positions[3 * i + 1]);
    for (let y = hem + 1; y < hem + 8; y += 0.4) { const cloth = reach(over, y); for (const p of [skirt, ...band]) reach(p, y).forEach((r, j) => { if (r < 0 || cloth[j] < 0) return; seen++; if (r > cloth[j] + 0.02) wrong.push(`${say || "sample"}: ${(r - cloth[j]).toFixed(2)} cm out, ${(y - hem).toFixed(1)} cm above the hem`); }); }
    assert.ok(seen > 400, `${say || "sample"}: only ${seen} places compared`);
  }
  assert.deepEqual(wrong.slice(0, 5), []);
});

test("pressed pleats are folded alike on every size, and their edges are one clean line", () => {
  // (from UK 14 up the folds were cut by the angle a point had moved to, not by its thread, and one half of each small
  // square of the cloth turned under showed its other side: the edge of every pleat was a saw)
  const deg = 180 / Math.PI, on = (say, id) => {
    const fig = figure(say), p = finished(fig, id).find((q) => q.kind === "skirt-base"), g = gradeOf(fig.profile);
    return { p, flat: g ? g(id, [[0, p.built]]).part(0).flat({ positions: p.positions, normals: p.normals }).positions : p.positions };
  };
  for (const id of ["riot", "match"]) {
    const sample = on("", id); let top = -Infinity; for (let i = 1; i < sample.flat.length; i += 3) top = Math.max(top, sample.flat[i]);
    for (const say of ["", "UK 20", "UK 26, apple"]) {
      const { p, flat } = say ? on(say, id) : sample; assert.equal(flat.length, sample.flat.length);
      let off = 0, seen = 0; for (let i = 0; i < flat.length; i += 3) { if (sample.flat[i + 1] > top - 5) continue; seen++; const d = Math.abs(Math.atan2(flat[i], flat[i + 2]) - Math.atan2(sample.flat[i], sample.flat[i + 2])) * deg; off = Math.max(off, Math.min(d, 360 - d)); }
      assert.ok(seen > 5000 && off < 1, `${id} on ${say || "the sample"}: a fold lies ${off.toFixed(1)} degrees off its place`);
      // (two triangles side by side run along their shared side in opposite directions, or one of them shows its other face)
      const way = new Set(); let turned = 0; for (let t = 0; t < p.indices.length; t += 3) for (let e = 0; e < 3; e++) { const k = `${p.indices[t + e]},${p.indices[t + ((e + 1) % 3)]}`; if (way.has(k)) turned++; way.add(k); }
      assert.ok(turned < 60, `${id} on ${say || "the sample"}: ${turned} places where one half of a square is turned over`);
    }
  }
});

test("raising a neckline never draws the hem up, and the knot over it hangs whole on every size", () => {
  // (from UK 18 up the crane top's hem had a notch at its middle, up to 3.7 cm deep, and the ends of its knot, laid over that notch, were torn)
  const middle = (p) => { const { positions: P, indices: I } = p; return [0, 1, 3].map((x) => { let low = Infinity; for (let k = 0; k < I.length; k += 3) for (let e = 0; e < 3; e++) { const a = 3 * I[k + e], b = 3 * I[k + ((e + 1) % 3)]; if (P[a + 2] < 0 || P[b + 2] < 0 || (P[a] > x) === (P[b] > x)) continue; low = Math.min(low, P[a + 1] + ((x - P[a]) / (P[b] - P[a])) * (P[b + 1] - P[a + 1])); } return low; }); };
  for (const [say, most] of [["", 1.7], ["UK 18", 2.3], ["UK 26, apple", 2.9]]) for (const id of ["fold", "vow"]) {
    const p = finished(figure(say), id).find((q) => q.kind === "bodice"), y = middle(p), name = `${id} on ${say || "the sample"}`;
    assert.ok(Math.max(...y) - Math.min(...y) < 0.3, `${name}: the hem at its middle ${y.map((v) => v.toFixed(1)).join(", ")}`); if (id !== "fold") continue;
    let long = 0; for (const t of dressing(p.mod, { ...p.recipe, art: null }, THREE).pieces) if (t.mat === "cloth") for (let k = 0; k < t.idx.length; k++) { const a = 3 * t.idx[k], b = 3 * t.idx[k % 3 === 2 ? k - 2 : k + 1]; long = Math.max(long, Math.hypot(t.pos[a] - t.pos[b], t.pos[a + 1] - t.pos[b + 1], t.pos[a + 2] - t.pos[b + 2])); }
    assert.ok(long < most, `${name}: the knot's cloth is pulled ${long.toFixed(2)} cm in one step`);
  }
});

test("a trouser leg is about as deep as it is wide, from the thigh to the hem", () => {
  // (four wide designs widened from front to back with every centimetre they fell: a hoop from the side, three times too deep at the hem)
  const wrong = [];
  for (const id of ["boro", "yard", "gantry", "ray", "halo", "folio", "tram"]) for (const p of finished(figure(""), id)) {
    if (p.kind !== "trouser-leg" || !p.recipe) continue; const { positions: P, indices: I } = p; let seen = 0;
    for (let y = 65; y > 5; y -= 10) {
      const x = [Infinity, -Infinity], z = [Infinity, -Infinity]; for (const i of I) { if (P[3 * i] < 0 || Math.abs(P[3 * i + 1] - y) > 0.8) continue; x[0] = Math.min(x[0], P[3 * i]); x[1] = Math.max(x[1], P[3 * i]); z[0] = Math.min(z[0], P[3 * i + 2]); z[1] = Math.max(z[1], P[3 * i + 2]); }
      const wide = x[1] - x[0], deep = z[1] - z[0]; if (!(wide > 0)) continue; seen++; if (deep > 1.2 * wide + 5) wrong.push(`${id} at ${y} cm: ${wide.toFixed(0)} cm wide, ${deep.toFixed(0)} deep`);
    }
    assert.ok(seen > 2, id);
  }
  assert.deepEqual(wrong, []);
});
