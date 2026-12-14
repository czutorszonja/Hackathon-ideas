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

// (PF) In a side view with both feet in frame the far shoe's counter showed above the near one's top line
// as a grey shard. The shoes are exact mirror images (this test), so the shard is the far counter seen
// from the close-up camera's 3.4 degree rise (16.4 cm between the feet: 1 cm higher); it is gone at eye
// level. What the pump owns is kept here: no left/right asymmetry, a back turned in enough rows that
// its outline reads as a curve, and a stiletto that runs up into the heel instead of ending on its sole.
test("the left pump and stiletto are the right ones mirrored exactly", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    for (const [r, l] of [["pumpR", "pumpL"], ["heelR", "heelL"]]) {
      const R = extra(geo, r).positions; const L = extra(geo, l).positions;
      assert.equal(R.length, L.length, `${b.heightCm}: ${r} and ${l} have as many points`);
      // as point sets (the stiletto's rings start at another angle on each side)
      const key = (x, y, z) => `${x.toFixed(6)},${y.toFixed(6)},${z.toFixed(6)}`;
      const set = new Set(); for (let i = 0; i < R.length; i += 3) set.add(key(-R[i], R[i + 1], R[i + 2]));
      let missing = 0; for (let i = 0; i < L.length; i += 3) if (!set.has(key(L[i], L[i + 1], L[i + 2]))) missing++;
      assert.equal(missing, 0, `${b.heightCm}: ${missing} points of ${l} are not ${r}'s mirrored`);
      let worst = 0;
      if (r === "pumpR") for (let i = 0; i < R.length; i += 3) worst = Math.max(worst, Math.abs(R[i] + L[i]), Math.abs(R[i + 1] - L[i + 1]), Math.abs(R[i + 2] - L[i + 2]));
      assert.ok(worst < 1e-9, `${b.heightCm}: ${l} differs from ${r} mirrored by ${worst} cm`);
    }
  }
});

test("the counter's top line turns round the back in small steps (no facets)", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const P = extra(geo, "pumpR").positions;
    let yTop = -Infinity; for (let i = 1; i < P.length; i += 3) yTop = Math.max(yTop, P[i]);
    const leg = legAt(geo, yTop);
    // the top line behind the leg's centre, in plan, ordered by its angle round the leg's centre line
    const pts = topEdge(extra(geo, "pumpR")).filter((p) => p[1] > yTop - 0.05 && p[2] < leg.zBack + 1.5);
    const cz = leg.zBack + 2.5;
    const uniq = [];
    for (const p of pts.map((q) => [Math.atan2(q[2] - cz, q[0] - leg.cx), q[0], q[2]]).sort((a, c) => a[0] - c[0])) {
      if (!uniq.length || Math.hypot(p[1] - uniq[uniq.length - 1][1], p[2] - uniq[uniq.length - 1][2]) > 1e-4) uniq.push(p);
    }
    assert.ok(uniq.length >= 20, `${b.heightCm}: ${uniq.length} points round the back of the top line`);
    let worst = 0;
    for (let i = 1; i < uniq.length - 1; i++) {
      const a = Math.atan2(uniq[i][2] - uniq[i - 1][2], uniq[i][1] - uniq[i - 1][1]);
      const c = Math.atan2(uniq[i + 1][2] - uniq[i][2], uniq[i + 1][1] - uniq[i][1]);
      let d = Math.abs(c - a); if (d > Math.PI) d = 2 * Math.PI - d;
      worst = Math.max(worst, (d * 180) / Math.PI);
    }
    assert.ok(worst <= 9, `${b.heightCm}: the top line turns ${worst.toFixed(1)} degrees at one point round the back`);
  }
});

test("the stiletto runs up into the heel: its top is hidden in the shoe, not a rim on the sole", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const H = extra(geo, "heelR").positions; const S = extra(geo, "pumpR").positions;
    let yTop = -Infinity; for (let i = 1; i < H.length; i += 3) yTop = Math.max(yTop, H[i]);
    // every point of the pin's top rings stands well above the shell's underside there (the lowest
    // shell point within 0.3 cm of it); at fce2501 the bevelled top rim's back stood 0.5 cm above it
    let worst = Infinity;
    for (let i = 0; i < H.length; i += 3) {
      if (H[i + 1] < yTop - 0.15) continue;
      let sole = Infinity;
      for (let j = 0; j < S.length; j += 3) if (Math.hypot(S[j] - H[i], S[j + 2] - H[i + 2]) < 0.3) sole = Math.min(sole, S[j + 1]);
      assert.ok(Number.isFinite(sole), `${b.heightCm}: the shell lies over the pin's top`);
      worst = Math.min(worst, H[i + 1] - sole);
    }
    assert.ok(worst >= 1.0, `${b.heightCm}: the pin's top rim stands only ${worst.toFixed(2)} cm above the sole over it`);
  }
});

// (PF) the top line's back corners are rounded onto the ankle: in a side view (the toe-out turns the
// outer corner to the back) the top line ended 0.44-0.51 cm behind the Achilles line in a ledge
test("in a side view the counter's top line ends close on the Achilles line (no ledge behind it)", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const P = extra(geo, "pumpR").positions;
    let yTop = -Infinity; for (let i = 1; i < P.length; i += 3) yTop = Math.max(yTop, P[i]);
    const leg = legAt(geo, yTop);
    let zTop = Infinity; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > yTop - 0.15) zTop = Math.min(zTop, P[i + 2]);
    assert.ok(leg.zBack - zTop <= 0.42, `${b.heightCm}: the top line ends ${(leg.zBack - zTop).toFixed(2)} cm behind the Achilles line`);
  }
});

// (PU) In a side view from the close-up camera (it looks down 0.06: 3.4 degrees) the far shoe's counter
// shows 0.8 cm higher than the near one and 18% smaller, behind it. The loft's heel ended in a shelf
// 0.3-0.5 cm behind the Achilles 0.6 cm under the counter's top, and the counter turned out over it at
// once (its side-view outline receded 0.56-1.01 cm over the top 1.2 cm), so the far counter's turn-out
// stood behind the near ankle above this one's top line as a stepped edge. The heel under the counter now
// rises to the Achilles in one gentle line: the outline is near upright just under the top.
/** The furthest-back point of a mesh's slice at height y (side view along x: min z). */
function backAtY(pos, idx, y) {
  let z = Infinity;
  for (let t = 0; t < idx.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = idx[t + e]; const b = idx[t + ((e + 1) % 3)];
    const ya = pos[3 * a + 1]; const yb = pos[3 * b + 1];
    if ((ya - y) * (yb - y) > 0 || ya === yb) continue;
    const u = (y - ya) / (yb - ya); z = Math.min(z, pos[3 * a + 2] + u * (pos[3 * b + 2] - pos[3 * a + 2]));
  }
  return z;
}
test("in a side view the counter's back rises to its top line without turning out just under it", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const e = extra(geo, "pumpR");
    let yTop = -Infinity; for (let i = 1; i < e.positions.length; i += 3) yTop = Math.max(yTop, e.positions[i]);
    const z = [0.02, 0.3, 0.6, 0.9, 1.2].map((d) => backAtY(e.positions, e.indices, yTop - d));
    const recede = z[0] - z[4];
    assert.ok(recede <= 0.4, `${b.heightCm}: the counter's outline recedes ${recede.toFixed(2)} cm over the top 1.2 cm`);
    for (let i = 1; i < z.length; i++) assert.ok(z[i - 1] - z[i] <= 0.15, `${b.heightCm}: the outline turns out ${(z[i - 1] - z[i]).toFixed(2)} cm in 0.3 cm at ${(0.3 * i).toFixed(1)} cm under the top`);
    // the heel itself is kept: its back stands as far behind the Achilles as before (no slimmer heel cup)
    let zHeel = Infinity; for (let i = 2; i < e.positions.length; i += 3) zHeel = Math.min(zHeel, e.positions[i]);
    assert.ok(z[0] - zHeel >= 0.7, `${b.heightCm}: the heel stands only ${(z[0] - zHeel).toFixed(2)} cm behind the counter's top`);
  }
});

// (PU) The far shoe's counter shows from the close-up camera 0.8 cm higher than the near one, behind it,
// wherever the near outline (counter, then the leg above it) stands further forward than the counter
// 0.8 cm lower. The counter's top stood 0.38-0.44 cm behind the leg's back line in a side view (the back
// rows run straight across behind the ankle in the foot's space, and the toe-out swings their outer end
// back), and 0.5-1.1 cm behind it 0.8 cm under the top, so the far counter stood above this one's top
// line as a stepped edge. The counter's top now follows the Achilles closely in a side view.
test("in a side view the counter's top follows the leg's back line (the far counter does not show above it)", () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    const P = geo.attributes.position.array; const I = geo.index.array; const r = part(geo, "legR");
    const legIdx = []; for (let t = 0; t < I.length; t += 3) if (I[t] >= r.start && I[t] < r.start + r.count) legIdx.push(I[t], I[t + 1], I[t + 2]);
    const e = extra(geo, "pumpR");
    let yTop = -Infinity; for (let i = 1; i < e.positions.length; i += 3) yTop = Math.max(yTop, e.positions[i]);
    const off = [0.02, 0.2, 0.4, 0.6, 0.8].map((d) => backAtY(P, legIdx, yTop - d) - backAtY(e.positions, e.indices, yTop - d));
    assert.ok(off[0] <= 0.22, `${b.heightCm}: at its top line the counter stands ${off[0].toFixed(2)} cm behind the leg's back line`);
    for (let i = 1; i < off.length; i++) assert.ok(off[i] <= 0.32, `${b.heightCm}: ${(0.2 * i).toFixed(1)} cm under the top the counter stands ${off[i].toFixed(2)} cm behind the leg's back line`);
    for (const o of off) assert.ok(o > 0, `${b.heightCm}: the counter is inside the leg in a side view`);
  }
});
