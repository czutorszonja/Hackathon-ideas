// The figure in the size a visitor describes (24 Dec 2026): the same calm shape as the sample's, larger or
// smaller, and clothes that hang on it as well as they do there. The seat runs into the thighs without a
// shelf, the back into the neck in one curve; trousers fall from the hip in one line; sleeves cover the
// shoulder.
// Run from the repository root: node --test studio/tests/sized-figure.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { draftModule } from "../js/garments/index.js";
import { makeMannequin, mannequinProfile } from "../js/mannequin.js";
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

/** The drawn trunk and legs of a figure in words: { mesh, profile }. */
function drawnFigure(say) {
  const page = new StudioPage({ savedStores: [] }); if (say) page.describeBody(say);
  const m = page.measurements, params = { ...m, heightCm: m.height, ...page.figure, heelCm: 7, roundShoulder: true }; return { mesh: makeMannequin(params), profile: mannequinProfile(params) };
}
/** Its outline to one side, seen from a yaw (180: from behind), every `step` cm between two heights: how far out it reaches, bottom to top. */
function outlineOf(mesh, yawDeg, side, from, to, step) {
  const P = mesh.attributes.position.array, I = mesh.index.array, w = (yawDeg * Math.PI) / 180, c = side * Math.cos(w), s = -side * Math.sin(w), out = new Array(Math.round((to - from) / step) + 1).fill(-Infinity);
  const parts = mesh.userData.parts.filter((r) => /^(torso|leg[RL])$/.test(r.name));
  for (let t = 0; t < I.length; t += 3) {
    if (!parts.some((r) => I[t] >= r.start && I[t] < r.start + r.count)) continue;
    for (let e = 0; e < 3; e++) {
      const a = 3 * I[t + e], b = 3 * I[t + ((e + 1) % 3)], y0 = Math.min(P[a + 1], P[b + 1]), y1 = Math.max(P[a + 1], P[b + 1]); if (y0 === y1) continue;
      for (let k = Math.max(0, Math.ceil((y0 - from) / step)); k < out.length && from + k * step <= y1; k++) { const u = (from + k * step - P[a + 1]) / (P[b + 1] - P[a + 1]); out[k] = Math.max(out[k], (P[a] + u * (P[b] - P[a])) * c + (P[a + 2] + u * (P[b + 2] - P[a + 2])) * s); }
    }
  }
  return out;
}

test("seen from behind, the hip runs into the thigh in one line on every fuller figure", () => {
  // (before: a turn of 0.13 to 0.20 over 1 cm at the top of the thigh and 0.18 to 0.32 cm in and out again between the
  // hip and the leg; with full thighs 0.52 and 1.84 cm. Now up to 0.12 and 0.04)
  const step = 0.25, one = Math.round(1 / step);
  for (const say of ["UK 6 petite", "UK 12", "UK 14 pear", "UK 18, 150 cm", "UK 22", "UK 22 apple", "UK 22 full thighs", "UK 22 slim legs", "UK 26 apple", "UK 26 pear"]) {
    const { mesh, profile } = drawnFigure(say), from = profile.crotchY - 13, to = profile.hipY + 1, hip = profile.params.hip, tape = profile.sampleGirth(profile.hipY);
    assert.ok(Math.abs(tape - hip) < 0.0045 * hip, `${say}: the tape round the hip reads ${tape.toFixed(1)}, not ${hip}`);
    for (const yaw of [150, 165, 180, 195, 210]) for (const side of [1, -1]) {
      const line = outlineOf(mesh, yaw, side, from, to, step), where = (k) => `${say} from ${yaw}: ${(from + k * step - profile.crotchY).toFixed(1)} cm from the crotch the outline`;
      for (let k = one; k < line.length - one; k++) { const turn = Math.abs(line[k + one] - 2 * line[k] + line[k - one]); assert.ok(turn < 0.125, `${where(k)} turns by ${turn.toFixed(2)} cm in 1 cm`); }
      // how far it goes in and out again: its depth inside the straight line over any two of its points
      for (let i = 0; i < line.length; i += 2) for (let j = i + 4; j < line.length; j += 2) for (let k = i + 1; k < j; k++) { const dip = line[i] + ((line[j] - line[i]) * (k - i)) / (j - i) - line[k]; assert.ok(dip < 0.06, `${where(k)} dips in by ${dip.toFixed(2)} cm`); }
    }
  }
});

test("a skirt or shorts made to measure still close on a fuller figure 5 cm larger, whatever its thighs", () => {
  // (the outline above, drawn without its tape in mind, made the top of the thighs 1 cm fuller than the tape: too small there)
  for (const [hip, thigh, height] of [[104, 0.56, 155], [134, 0.56, 168], [134, 0.6, 168], [140, 0.56, 168]]) {
    const m = { bust: hip - 5, waist: hip - 22, hip, height, hipDepth: 21, thigh: thigh * hip }, now = { ...m, bust: hip, waist: hip - 17, hip: hip + 5, thigh: thigh * (hip + 5) };
    const cut = (kind) => draftModule(kind, { measurements: m, fit: { mode: "measure" }, options: {} }).draft, profile = mannequinProfile({ ...now, heightCm: height });
    for (const kind of ["skirt-base", "shorts-base"]) { const { fit } = buildOutfit([cut("bodice"), cut(kind)], profile, { girths: now }).modules.find((x) => x.kind === kind); assert.equal(fit.status, "fits", `hip ${hip}, thigh ${Math.round(m.thigh)}: ${fit.message}`); }
  }
});

test("the sample figure keeps its shape: the hip and the thighs its photographs were taken on", () => {
  const p = figure("").profile, was = [[4, 17.075, 9.775, -12.182], [0, 16.701, 9.304, -10.659], [-5, 16.525, 9.476, -10.513], [-10, 16.203, 8.525, -9.692], [-20, 14.543, 6.381, -7.247]]; // [from the crotch, side, front, back]
  for (const [d, side, front, back] of was) {
    const h = p.sectionAt(p.crotchY + d), now = [Math.max(...h.map((q) => q[0])), Math.max(...h.map((q) => q[1])), Math.min(...h.map((q) => q[1]))];
    [side, front, back].forEach((v, i) => assert.ok(Math.abs(now[i] - v) < 0.01, `${d} cm from the crotch the ${["side", "front", "back"][i]} is at ${now[i].toFixed(3)}, was ${v}`));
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
    // Since the lap hem (24 Dec) the shorts end in a hem of their own over the leg. In that one centimetre the outline
    // steps from the hem to the leg under it, as a real hem does; every other centimetre keeps the 0.6 it always had.
    let hem = Infinity; const P = meshes[0].positions; for (let i = 1; i < P.length; i += 3) hem = Math.min(hem, P[i]);
    for (const side of ["front", "back"]) for (let i = 1; i < rows.length; i++) {
      const step = rows[i][side] - rows[i - 1][side]; const where = `${named(say)}: ${rows[i].d} cm from the crotch the ${side}`;
      const lap = fig.profile.crotchY + rows[i].d <= hem && fig.profile.crotchY + rows[i - 1].d >= hem;
      assert.ok(step > (lap ? -0.9 : -0.6), `${where} drops in ${(-step).toFixed(2)} cm in 1 cm${lap ? ", at the hem" : ""}`);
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
