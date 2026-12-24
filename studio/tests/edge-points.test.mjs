// Every point of a finished edge faces the way its cloth faces: node --test studio/tests/edge-points.test.mjs
//
// A turned edge is built out from the direction its points face. One point facing inwards stands the
// edge up on the outside there: a dark, metal-looking fleck. The plain crew top had one on its neckline
// (24 December 2026), where smoothing the cut had carried a point 0.003 cm past the cloth's own grid.
import test from "node:test";
import assert from "node:assert/strict";
import { StudioPage } from "../js/app.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { GRID_TOPS, GRID_LOWERS, gridWear } from "../js/capsule.js";
import { pieces, tryPiece } from "../js/collective.js";

const BODIES = [{}, { bust: 80, waist: 60, hip: 86 }, { bust: 112, waist: 96, hip: 120 }];
const dot = (N, a, b) => N[3 * a] * N[3 * b] + N[3 * a + 1] * N[3 * b + 1] + N[3 * a + 2] * N[3 * b + 2];

/** The points of a part's cut edges that face against both their neighbours along the edge. */
function turnedOver({ cut, normals: N, positions: P, indices: I }) {
  const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  const uses = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const k = key(I[t + e], I[t + ((e + 1) % 3)]); uses.set(k, (uses.get(k) || 0) + 1); }
  const beside = new Map(); const add = (a, b) => beside.set(a, [...(beside.get(a) || []), b]);
  for (const [k, n] of uses) { const a = Math.floor(k / 4194304), b = k % 4194304; if (n === 1 && cut[a] && cut[b]) { add(a, b); add(b, a); } }
  return [...beside].filter(([v, near]) => near.length === 2 && near.every((w) => dot(N, v, w) < 0)).map(([v]) => [0, 1, 2].map((o) => P[3 * v + o].toFixed(1)).join(" "));
}
function check(name, body, dress) {
  const page = new StudioPage(); Object.assign(page.measurements, body); dress(page);
  const m = { ...page.measurements, ...body };
  const outfit = buildOutfit(page.previewDrafts(), mannequinProfile({ heightCm: m.height, bust: m.bust, waist: m.waist, hip: m.hip, hipDepth: m.hipDepth, upperArm: m.upperArm, heelCm: 9 }), { display: "luxe" });
  let edges = 0;
  for (const module of outfit.modules) for (const part of module.parts || []) if (part.cut && part.normals) { edges++; assert.deepEqual(turnedOver(part), [], `${name}, bust ${m.bust}: ${module.kind}`); }
  assert.ok(edges, `${name}: no cut edge looked at`);
}

test("the twelve pieces: every top on three bodies, every lower on the sample body", () => {
  for (const body of BODIES) GRID_TOPS.forEach((_, t) => check(`top ${t}`, body, (page) => page.loadSample("capsule", { wear: gridWear(t, 0) })));
  GRID_LOWERS.forEach((_, l) => check(`lower ${l}`, {}, (page) => page.loadSample("capsule", { wear: gridWear(1, l) })));
});

test("every marketplace design, on the sample body", () => {
  for (const piece of pieces) check(piece.id, {}, (page) => { page.loadSample("capsule", { fitting: true }); const put = tryPiece(page, piece.id, piece.fabric); assert.ok(put.ok, piece.id + ": " + put.reason); });
});
