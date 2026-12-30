// How a skirt hangs, whoever made it (24 Dec 2026). The mini and every plainly cut length hang from the fullest
// part of the hip like cut cloth: the same piece keeps the same shape whatever is worn with it, it measures what its
// pattern measures, the lip lies evenly over the length zipped on under it, and no cloth shows its wrong side.
// Run from the repository root: node --test studio/tests/plain-skirts.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "../vendor/three/three.module.js";
import { StudioPage } from "../js/app.js";
import { tryPiece } from "../js/collective.js";
import { dressing, recipeFor, shaped } from "../js/decor.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const TAU = Math.PI * 2;
/** The sample look with these designs tried on, built the way the site builds it. */
function worn(...ids) {
  const page = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  assert.equal(page.loadSample("capsule", { fitting: true }).ok, true);
  for (const id of ids) assert.equal(tryPiece(page, id).ok, true, id);
  const m = page.measurements, body = mannequinProfile({ heightCm: m.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth, upperArm: m.upperArm });
  const out = buildOutfit(page.previewDrafts(), body, { display: "luxe" }); return { base: out.modules.find((x) => x.kind === "skirt-base"), length: out.modules.find((x) => x.kind === "skirt-length") };
}
/** The outermost cloth at a height, by angle round the body. */
function ring(mesh, y, { band = 1.2, n = 48 } = {}) {
  const P = mesh.positions, R = new Array(n).fill(0);
  for (let v = 0; v < P.length; v += 3) if (Math.abs(P[v + 1] - y) < band) { const k = Math.floor(((Math.atan2(P[v], P[v + 2]) / TAU + 1) % 1) * n); R[k] = Math.max(R[k], Math.hypot(P[v], P[v + 2])); }
  return R;
}
const girth = (R) => { const pts = R.map((r, k) => r && [Math.sin(((k + 0.5) / R.length) * TAU) * r, Math.cos(((k + 0.5) / R.length) * TAU) * r]).filter(Boolean); return pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0); };
const lowest = (mesh) => { let y = Infinity; for (let v = 1; v < mesh.positions.length; v += 3) y = Math.min(y, mesh.positions[v]); return y; };

test("the mini keeps its shape when a sleeve from another maker is added", () => {
  const own = worn().base.mesh, mixed = worn("quill").base.mesh, cloth = (m) => m.grids.find((g) => g.name === "skirt-base"), g = cloth(own), n = g.rows * (g.cols + 1); // (the cloth itself: the capsule look also draws the turned hem)
  assert.deepEqual([cloth(mixed).start, cloth(mixed).rows, cloth(mixed).cols], [g.start, g.rows, g.cols]);
  let far = 0; for (let v = 3 * g.start; v < 3 * (g.start + n); v += 3) far = Math.max(far, Math.hypot(own.positions[v] - mixed.positions[v], own.positions[v + 1] - mixed.positions[v + 1], own.positions[v + 2] - mixed.positions[v + 2]));
  assert.ok(far < 0.05, `the mini moves ${far.toFixed(2)} cm`);
});

test("a mini worn alone goes round as far as its pattern does, to 2%", () => {
  for (const ids of [[], ["noir"], ["plinth"]]) {
    const { base } = worn(...ids), rings = base.shape3d.rings, cut = Number(rings.at(-1).circ), drawn = girth(ring(base.mesh, lowest(base.mesh) + 1.6, { n: 72 }));
    assert.ok(Math.abs(drawn / cut - 1) < 0.02, `${ids.join() || "the sample"}: drawn ${drawn.toFixed(1)} cm, cut ${cut} cm`);
  }
});

test("the lip lies evenly over the length under it, all the way round", () => {
  for (const id of ["pillar", "dusk"]) {
    const { base, length } = worn("plinth", id), y = lowest(base.mesh) + 0.4, over = ring(base.mesh, y, { band: 0.6 }), under = ring(length.mesh, y, { band: 1.2 });
    over.forEach((r, k) => { if (!r || !under[k]) return; const d = r - under[k], deg = Math.round(((k + 0.5) / over.length) * 360); assert.ok(d > 0.1 && d < 0.75, `${id} at ${deg} degrees: the lip lies ${d.toFixed(2)} cm outside the length`); });
  }
});

test("a hem at the floor has no bump over the feet", () => {
  for (const silhouette of ["pencil", "straight"]) {
    const page = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] }), faces = { side1: { print: "plain", colour: "oxblood" }, side2: { colour: "black" } }; page.startBare();
    const r = page.makeDesign({ mode: "create", scope: "new", design: JSON.stringify({ name: "Gown", brief: { concept: "evening", silhouette: "column", mood: "calm" }, note: "A long gown.", lookbook: { detail: "auto", movement: "auto" }, pieces: [{ kind: "bodice", cut: {}, faces }, { kind: "skirt-base", cut: {}, faces }, { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette } }, faces }] }) }); assert.ok(r.ok, r.reason);
    const m = page.measurements, body = mannequinProfile({ heightCm: m.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth, upperArm: m.upperArm });
    const { mesh } = buildOutfit(page.previewDrafts(), body, { display: "luxe" }).modules.find((x) => x.kind === "skirt-length"), low = lowest(mesh), hem = ring(mesh, low + 0.6, { band: 0.8, n: 36 }), above = ring(mesh, low + 6, { n: 36 });
    hem.forEach((d, k) => { if (d && above[k]) assert.ok(d - above[k] < 0.4, `${silhouette} at ${k * 10} degrees: the hem stands out ${(d - above[k]).toFixed(2)} cm`); });
  }
});

test("a straight length hangs in one line from the hip: it never falls in between the legs", () => {
  for (const ids of [["plinth", "pillar"], ["ink-line"], ["absinthe"]]) {
    const { length } = worn(...ids), P = length.mesh.positions; let top = -Infinity; for (let v = 1; v < P.length; v += 3) top = Math.max(top, P[v]);
    const low = lowest(length.mesh), front = []; for (let y = top - 4; y > low + 3; y -= 3) front.push(ring(length.mesh, y, { band: 1.6, n: 24 })[0]);
    const widest = Math.max(...front), least = Math.min(...front); assert.ok(widest - least < 1.2, `${ids.join(" + ")}: the centre front moves ${(widest - least).toFixed(2)} cm`);
  }
});

test("no strip of the Opera skirt shows its wrong side beside the slit", () => {
  const { base, length } = worn("opera"), r = recipeFor("mk-opera-0"), top = shaped(base, r, THREE), { positions: P, indices: I } = shaped(length, r, THREE, top.topAt).mesh, near = new Map(), c = 0.5;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, d] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]]; if (a === b || Math.max(P[a + 2], P[b + 2], P[d + 2]) < 5) continue;
    const A = (P[b] - P[a]) * (P[d + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[d] - P[a]); if (Math.abs(A) < 1e-9) continue;
    for (let i = Math.ceil(Math.min(P[a], P[b], P[d]) / c); i * c <= Math.max(P[a], P[b], P[d]); i++) for (let j = Math.ceil(Math.min(P[a + 1], P[b + 1], P[d + 1]) / c); j * c <= Math.max(P[a + 1], P[b + 1], P[d + 1]); j++) {
      const x = i * c, y = j * c, u = ((P[b] - x) * (P[d + 1] - y) - (P[b + 1] - y) * (P[d] - x)) / A, v = ((P[d] - x) * (P[a + 1] - y) - (P[d + 1] - y) * (P[a] - x)) / A, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
      const z = u * P[a + 2] + v * P[b + 2] + w * P[d + 2], k = `${i},${j}`; if (!near.has(k) || near.get(k).z < z) near.set(k, { z, A });
    }
  }
  const all = [...near.values()], right = Math.sign(all.reduce((s, e) => s + Math.sign(e.A), 0)), wrong = all.filter((e) => Math.sign(e.A) !== right).length;
  assert.ok(wrong <= 3, `${wrong} of ${all.length} points seen from the front show the wrong side`);
});

test("the Checkmate's ring zip is there, with or without another maker's top", () => {
  for (const ids of [["checkmate"], ["noir", "checkmate"]]) {
    const { base } = worn(...ids), r = recipeFor("mk-checkmate-0"), { pieces } = dressing(shaped(base, r, THREE), r, THREE);
    assert.ok(pieces.some((q) => q.mat && q.mat.metal), `${ids.join(" + ")}: ${pieces.length} added parts, none of them steel`);
  }
});
