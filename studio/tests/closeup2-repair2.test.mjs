// (CU2 repair 2) Close-up round 2, second repair after the verifier: two things worse than the live
// site (bb86c66), each taken out at the root.
// - With the arm 30 degrees out (the stage's A-pose) the crew top's bodice under the arm keeps to the
//   trunk alone (round 1), and below the armpit it eased back into the drafted bodice over only
//   2.5 cm, the relax passes pulling the eased rows on to the trunk all the same: its side line ran in
//   under the armhole and turned back out at a corner 3 cm below it, a V-kink that shows in Pieces
//   apart (the figure steps out). In the A-pose the wrap now eases back over 6 cm and the relax passes
//   keep each row's own ease: one smooth side line.
// - A lone vertex just over the armhole seam's cut, inside the cloth behind the shoulder, cut a
//   pinhole in the bodice; the cap's smoothed cut edge no longer covered it, and the skin showed
//   through as a speck in the editorial pose. Such pinholes are kept closed.
// Run from the repository root: node --test studio/tests/closeup2-repair2.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
/** The crew top's bodice cloth (its first part: the body of the top, without the caps). */
const crewBodice = (body, deg) => {
  const prof = mannequinProfile({ ...body, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { look: "tee-mini" }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const mod = buildOutfit(pg.derived.drafts, prof, { display: "luxe" }).modules.find((m) => m.kind === "bodice");
  const part = mod.parts[0];
  assert.ok(part && part.indices.length > 1000, "the bodice part");
  return { prof, part };
};

/** The side line (the side seam's column, z = 0) from just below the armhole to the waist's side: [y, |x|] by height. */
const sideLine = ({ prof, part }, sign) => {
  const P = part.positions; const used = new Set(part.indices); const rows = new Map(); const F = prof.shoulderField;
  for (const v of used) {
    // (the cut edge tucked in under the arm, inside the body, is never seen)
    if (F.parts([P[3 * v], P[3 * v + 1], P[3 * v + 2]]).trunk < -0.2) continue;
    const x = sign * P[3 * v]; const y = P[3 * v + 1]; const z = P[3 * v + 2];
    if (x <= 0 || Math.abs(z) > 0.3 || y > prof.armpitY - 1.2 || y < prof.armpitY - 9) continue;
    const k = Math.round(y * 10); const r = rows.get(k);
    if (!r || x > r[1]) rows.set(k, [y, x]);
  }
  return [...rows.values()].sort((a, b) => b[0] - a[0]);
};
/** The largest turn along a line of [y, x]: how far a point lies off the chord of its two neighbours (cm). */
const largestTurn = (L) => {
  let worst = 0;
  for (let i = 1; i < L.length - 1; i++) {
    const [y0, x0] = L[i - 1]; const [y1, x1] = L[i]; const [y2, x2] = L[i + 1];
    const t = (y1 - y0) / (y2 - y0);
    worst = Math.max(worst, Math.abs(x1 - (x0 + (x2 - x0) * t)));
  }
  return worst;
};

test("stage A-pose (30 degrees): the crew bodice's side line under the armhole runs on in one smooth line (no V-kink)", () => {
  const b = crewBodice(BODY, 30);
  for (const sign of [1, -1]) {
    const L = sideLine(b, sign);
    assert.ok(L.length >= 6, `side line rows (${L.length})`);
    // with the 2.5 cm ease-back: a 0.25 cm corner 3 cm below the armhole (and 0.16 cm in under it)
    const turn = largestTurn(L);
    assert.ok(turn < 0.1, `${sign > 0 ? "left" : "right"} side: largest turn ${turn.toFixed(3)} cm`);
    // and never drawn in under the armhole past the line it runs down to
    const top = L[0][1]; const lowest = Math.min(...L.slice(0, 4).map((r) => r[1]));
    assert.ok(top - lowest < 0.05, `no pinch below the armhole (${(top - lowest).toFixed(3)} cm)`);
  }
});

test("editorial pose (9 degrees): the side line is as before (the band below the armpit is unchanged there)", () => {
  const b = crewBodice(BODY, 9);
  // (0.1 before the figure had a real body's sections, body-sections.js: its side narrows faster under the bust)
  for (const sign of [1, -1]) { const t = largestTurn(sideLine(b, sign)); assert.ok(t < 0.15, `largest turn ${t.toFixed(3)} cm`); }
});

/** Holes in the cloth: closed loops of boundary edges with fewer than 12 edges (vertices welded by position). */
const pinholes = (part) => {
  const P = part.positions; const I = part.indices;
  const key = (v) => `${Math.round(P[3 * v] * 1000)},${Math.round(P[3 * v + 1] * 1000)},${Math.round(P[3 * v + 2] * 1000)}`;
  const id = new Map(); const W = (v) => { const k = key(v); if (!id.has(k)) id.set(k, id.size); return id.get(k); };
  const E = new Map();
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = W(I[t + e]); const b = W(I[t + ((e + 1) % 3)]); if (a === b) continue;
    const k = a < b ? `${a}_${b}` : `${b}_${a}`; E.set(k, (E.get(k) || 0) + 1);
  }
  const adj = new Map();
  for (const [k, c] of E) if (c === 1) { const [a, b] = k.split("_").map(Number); for (const [u, w] of [[a, b], [b, a]]) { if (!adj.has(u)) adj.set(u, []); adj.get(u).push(w); } }
  const seen = new Set(); let small = 0;
  for (const s of adj.keys()) {
    if (seen.has(s)) continue;
    const st = [s]; let n = 0; seen.add(s);
    while (st.length) { const u = st.pop(); n++; for (const w of adj.get(u)) if (!seen.has(w)) { seen.add(w); st.push(w); } }
    if (n < 12) small++;
  }
  return small;
};

test("no pinholes in the crew top's bodice (behind the shoulder, editorial and stage poses, three figures)", () => {
  // before: one each side behind the shoulder at 9 degrees (175 cm) and at 15 degrees (160 cm)
  const bodies = [BODY, { heightCm: 160, bust: 84, waist: 66, hip: 92, hipDepth: 19 }, { heightCm: 166, bust: 90, waist: 72, hip: 98, hipDepth: 21 }];
  for (const body of bodies) for (const deg of [9, 15, 30]) {
    const n = pinholes(crewBodice(body, deg).part);
    assert.equal(n, 0, `${body.heightCm} cm, ${deg} degrees: ${n} pinholes`);
  }
});
