// Every join is a concealed zip (the founder, 23 Dec: "I don't want to see these bulky attachments, I want
// to see them being smooth in all of the garments"): the seam lies flush on the cloth, has no teeth and no
// pull on the outside, and closes round its ring at every arm angle. The waist tabs and the turned edges of
// the tops lie flat too.
// Run from the repository root: node --test studio/tests/joins-flush.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const w = (uid, face = "side1") => ({ uid, face });
const WEARS = {
  "crew + long sleeves + midi": [w("n-tee"), w("n-sleeves"), w("n-mini"), w("n-midi")],
  "Ink crew + Pearl elbow + mini": [w("n-tee", "side2"), w("n-elbow"), w("n-mini")],
  "waistcoat + shorts + wide legs": [w("n-waistcoat"), w("n-shorts"), w("n-wide")],
};
const W = 5; // tape vertices across (ZIP_TAPE_CM in five)

const tapes = (wear, deg) => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: deg });
  assert.equal(pg.loadSample("capsule", { wear }).ok, true);
  assert.equal(proofCut(), true, "the capsule draw path");
  const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
  const mods = o.modules || o.meshes || o;
  const list = Array.isArray(mods) ? mods : Object.values(mods);
  return list.flatMap((m) => (m && m.zipTapes) || []);
};

/**
 * The tape rings in a zip-tape mesh (a join's rings, each followed by its pull): the connected pieces of
 * at least 100 vertices, as {start, rows, used[]} (W vertices a row; used: the row is in a face).
 */
function rings(mesh) {
  const I = mesh.indices; const n = mesh.positions.length / 3;
  const up = Int32Array.from({ length: n }, (_, i) => i);
  const find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  const inFace = new Uint8Array(n);
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { inFace[I[t + k]] = 1; up[find(I[t + k])] = find(I[t + (k + 1) % 3]); }
  const span = new Map();
  for (let v = 0; v < n; v++) {
    if (!inFace[v]) continue;
    const r = find(v); const s = span.get(r) || { lo: v, hi: v, count: 0 };
    s.lo = Math.min(s.lo, v); s.hi = Math.max(s.hi, v); s.count++; span.set(r, s);
  }
  return [...span.values()].filter((s) => s.count >= 100).map((s) => {
    const rows = Math.floor((s.hi - s.lo + 1) / W);
    const used = Array.from({ length: rows }, (_, i) => inFace[s.lo + i * W + 2] === 1);
    // closed: a face joins the last row to the first (a tape with a stretch left out is open)
    const first = (v) => v >= s.lo && v < s.lo + W; const last = (v) => v >= s.lo + (rows - 1) * W && v < s.lo + rows * W;
    let closed = false;
    for (let t = 0; t < I.length && !closed; t += 3) {
      const f = [I[t], I[t + 1], I[t + 2]]; if (f.some(first) && f.some(last)) closed = true;
    }
    return { start: s.lo, rows, used, closed };
  });
}

/** Per row of a ring: the tilt of the centre normal off the mean of its edges, signed by its way along the tape. */
function tilts(mesh, ring) {
  const N = mesh.normals; const P = mesh.positions; const ns = ring.rows; const v0 = ring.start;
  const out = [];
  for (let i = 0; i < ns; i++) {
    const c = 3 * (v0 + i * W + 2); const e = 3 * (v0 + i * W); const f = 3 * (v0 + i * W + 4);
    const a = [N[e] + N[f], N[e + 1] + N[f + 1], N[e + 2] + N[f + 2]]; const la = Math.hypot(...a);
    const ip = 3 * (v0 + ((i - 1 + ns) % ns) * W + 2); const inx = 3 * (v0 + ((i + 1) % ns) * W + 2);
    const T = [P[inx] - P[ip], P[inx + 1] - P[ip + 1], P[inx + 2] - P[ip + 2]]; const lt = Math.hypot(...T);
    const dot = (N[c] * a[0] + N[c + 1] * a[1] + N[c + 2] * a[2]) / la;
    const along = ((N[c] - a[0] / la) * T[0] + (N[c + 1] - a[1] / la) * T[1] + (N[c + 2] - a[2] / la) * T[2]) / lt;
    out.push(Math.sign(along) * Math.acos(Math.min(1, dot)));
  }
  return out;
}

for (const deg of [30, 9]) {
  test(`joins: every seam is flush and even at ${deg} degrees, whatever its length`, () => {
    let seen = 0;
    for (const [name, wear] of Object.entries(WEARS)) {
      const list = tapes(wear, deg);
      assert.ok(list.length >= 1, `${name}: has zip tapes`);
      for (const z of list) for (const ring of rings(z.mesh)) {
        const t = tilts(z.mesh, ring); const ns = t.length;
        const { closed } = ring;
        if (closed) assert.equal(ns % 2, 0, `${name} ${z.join}: an even sample count round a closed ring (${ns})`);
        const mags = t.filter((_, i) => ring.used[i]).map(Math.abs).sort((a, b) => a - b);
        const p05 = mags[Math.floor(mags.length * 0.05)]; const p95 = mags[Math.floor(mags.length * 0.95)];
        assert.ok(p95 < 0.02, `${name} ${z.join}: no teeth on the outside (tilt ${p95.toFixed(3)} rad; 5th percentile ${p05.toFixed(3)})`);
        // the seam's middle stands no further out than its edges
        const P = z.mesh.positions; const N = z.mesh.normals; let proud = 0;
        for (let i = 0; i < ns; i++) {
          if (!ring.used[i]) continue;
          const c = 3 * (ring.start + i * W + 2); const e = 3 * (ring.start + i * W); const f = 3 * (ring.start + i * W + 4);
          proud = Math.max(proud, [0, 1, 2].reduce((q, o) => q + (P[c + o] - (P[e + o] + P[f + o]) / 2) * N[c + o], 0));
          assert.ok(Math.hypot(P[f] - P[e], P[f + 1] - P[e + 1], P[f + 2] - P[e + 2]) < 0.35, `${name} ${z.join}: a fine seam, not a tape`);
        }
        assert.ok(proud < 0.02, `${name} ${z.join}: flush (${proud.toFixed(3)} cm proud)`);
        seen++;
      }
    }
    assert.ok(seen >= 6, `zip tapes checked (${seen})`);
  });
}

test("joins: the skirt's line over the hip is one smooth curve (no ledge where two shapes meet)", () => {
  const prof = mannequinProfile({ ...BODY, armAngleDeg: 30 });
  for (const wear of [[w("n-tee"), w("n-mini")], [w("n-tee"), w("n-mini"), w("n-midi")], [w("n-waistcoat"), w("n-mini"), w("n-knee")]]) {
    assert.equal(pg.loadSample("capsule", { wear }).ok, true);
    const o = buildOutfit(pg.derived.drafts, prof, { display: "luxe" });
    const m = (o.modules || o).find((q) => q && q.kind === "skirt-base");
    const g = m.mesh.grids.find((q) => q.rows > 3 && q.name !== "hem-roll"); const P = m.mesh.positions;
    const side = []; const back = []; const front = [];
    for (let i = 0; i < g.rows; i++) {
      let x = -1e9; let f = -1e9; let b = 1e9;
      for (let j = 0; j <= g.cols; j++) { const v = 3 * (g.start + i * (g.cols + 1) + j); x = Math.max(x, P[v]); f = Math.max(f, P[v + 2]); b = Math.min(b, P[v + 2]); }
      side.push(x); front.push(f); back.push(-b);
    }
    // from the high hip down (rows about 1.1 cm apart): the line's turn from one row to the next
    for (const [nm, L] of Object.entries({ side, front, back })) for (let i = 9; i < L.length - 3; i++) {
      const turn = Math.abs(L[i + 1] - 2 * L[i] + L[i - 1]);
      assert.ok(turn < 0.2, `${wear.map((q) => q.uid)}: the ${nm} turns ${turn.toFixed(2)} cm at row ${i}`);
    }
  }
});
