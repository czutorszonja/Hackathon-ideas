// (MP) The display pump (mannequin.js pumpShell): a sleek closed pointed pump. From behind its heel
// counter follows the heel (no wider than the ankle above it, standing no more than 2.4 cm behind the
// Achilles line: the round-3 shell ballooned round the heel as a black bulb), and its top line is one
// clean curve (the leg's end cut through the old shell's top edge as a torn line).
// Run from the repository root: node --test studio/tests/pump.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { makeMannequin } from "../js/mannequin.js";

const BODIES = [
  { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20, heelCm: 7 },
  { heightCm: 160, bust: 84, waist: 66, hip: 92, hipDepth: 20, heelCm: 7 },
  { heightCm: 186, bust: 92, waist: 70, hip: 98, hipDepth: 21, heelCm: 7 },
];
const part = (geo, name) => geo.userData.parts.find((p) => p.name === name);
const extra = (geo, name) => geo.userData.extras.find((e) => e.name === name);

/** The right leg's back line and half-width at height y (from its own mesh rings near y). */
function legAt(geo, y) {
  const P = geo.attributes.position.array; const r = part(geo, "legR");
  let zMin = Infinity; let xLo = Infinity; let xHi = -Infinity;
  for (let i = r.start; i < r.start + r.count; i++) {
    if (Math.abs(P[3 * i + 1] - y) > 1.2) continue;
    zMin = Math.min(zMin, P[3 * i + 2]); xLo = Math.min(xLo, P[3 * i]); xHi = Math.max(xHi, P[3 * i]);
  }
  return { zBack: zMin, cx: (xLo + xHi) / 2, half: (xHi - xLo) / 2 };
}

/**
 * The shell's open edge (edges used by one triangle), as [x, y, z] points. The shell's rows run from
 * the back's closing line to the toe's point (all its vertices at one spot, which gives the row
 * length); the back line is a seam of the cap's two halves, not the top edge, so it is left out.
 */
function topEdge(e) {
  const I = e.indices; const P = e.positions; const n = P.length / 3;
  const same = (a, b) => Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]) < 1e-6;
  let W = 1; while (W < n && same(n - 1, n - 1 - W)) W++;
  const count = new Map(); const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`);
  for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) {
    if (a < W && b < W) continue; // the back's closing line
    if (same(a, b)) continue;
    count.set(key(a, b), (count.get(key(a, b)) || 0) + 1);
  }
  const out = new Set();
  for (const [k, c] of count) if (c === 1) for (const v of k.split(",").map(Number)) out.add(v);
  return [...out].map((v) => [P[3 * v], P[3 * v + 1], P[3 * v + 2]]);
}

test("the pump's heel counter follows the heel: no wider than the ankle, close behind the Achilles line", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const pump = extra(geo, "pumpR"); assert.ok(pump, "a right pump");
    const P = pump.positions;
    let yTop = -Infinity; for (let i = 1; i < P.length; i += 3) yTop = Math.max(yTop, P[i]);
    const leg = legAt(geo, yTop);
    let zBack = Infinity; let half = 0;
    for (let i = 0; i < P.length; i += 3) {
      zBack = Math.min(zBack, P[i + 2]);
      if (P[i + 2] < leg.zBack + 1) half = Math.max(half, Math.abs(P[i] - leg.cx));
    }
    assert.ok(leg.zBack - zBack <= 2.4, `${b.heightCm}: the counter stands ${(leg.zBack - zBack).toFixed(2)} cm behind the Achilles line`);
    assert.ok(half <= leg.half + 0.6, `${b.heightCm}: the counter is ${(2 * half).toFixed(1)} cm wide behind the ankle (the ankle ${(2 * leg.half).toFixed(1)})`);
  }
});

test("the pump's top line is one clean curve: no tear, no step between neighbouring points", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const edge = topEdge(extra(geo, "pumpR"));
    assert.ok(edge.length > 40, `${b.heightCm}: an open top edge (${edge.length} points)`);
    // walk the edge in order of its nearest neighbours; neighbouring points never jump in height
    const left = edge.slice(); let cur = left.shift(); let worst = 0;
    while (left.length) {
      let bi = 0; let bd = Infinity;
      for (let i = 0; i < left.length; i++) { const d = Math.hypot(left[i][0] - cur[0], left[i][2] - cur[2]); if (d < bd) { bd = d; bi = i; } }
      const nx = left.splice(bi, 1)[0];
      if (bd < 1.2 && Math.abs(nx[1] - cur[1]) / Math.max(0.05, bd) > worst) { worst = Math.abs(nx[1] - cur[1]) / Math.max(0.05, bd); }
      cur = nx;
    }
    assert.ok(worst < 2.5, `${b.heightCm}: the top line climbs ${worst.toFixed(2)} cm per cm between neighbours (torn)`);
  }
});

test("the stiletto is slim and stands under the heel", () => {
  const geo = makeMannequin(BODIES[0]);
  const h = extra(geo, "heelR"); const P = h.positions;
  let lo = Infinity; let w = 0; let y0 = Infinity; let y1 = -Infinity;
  for (let i = 0; i < P.length; i += 3) { y0 = Math.min(y0, P[i + 1]); y1 = Math.max(y1, P[i + 1]); }
  for (let i = 0; i < P.length; i += 3) if (P[i + 1] < y0 + 0.5) { lo = Math.min(lo, P[i]); w = Math.max(w, P[i]); }
  assert.ok(w - lo <= 0.7, `the stiletto's tip is ${(w - lo).toFixed(2)} cm across`);
  assert.ok(y1 - y0 > 7, "it reaches the floor");
});

// (PW) The counter's top lies on the Achilles: at bb86c66 it stood 1.1-1.65 cm off the leg as a round
// collar, and in a side view the other shoe's counter (behind, and a little higher seen from above)
// stood up over it as a curled double tab.
test("the counter's top lies on the Achilles: no collar standing off the leg at the back", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const P = extra(geo, "pumpR").positions;
    let yTop = -Infinity; for (let i = 1; i < P.length; i += 3) yTop = Math.max(yTop, P[i]);
    const leg = legAt(geo, yTop);
    let zTop = Infinity;
    for (let i = 0; i < P.length; i += 3) if (P[i + 1] > yTop - 0.15 && Math.abs(P[i] - leg.cx) < 1) zTop = Math.min(zTop, P[i + 2]);
    assert.ok(leg.zBack - zTop <= 0.6, `${b.heightCm}: the counter's top stands ${(leg.zBack - zTop).toFixed(2)} cm off the Achilles`);
    assert.ok(leg.zBack - zTop >= 0, `${b.heightCm}: the counter's top is inside the leg`);
  }
});
