// (CU3) Close-up round 3, zip teeth. The tape's teeth are a tilt of its normal along the tape. They were
// sin(TAU * s / ZIP_TOOTH_CM) sampled every ZIP_STEP_CM = ZIP_TOOTH_CM / 2, i.e. at almost exactly two
// samples a tooth: what showed was an alias beat whose phase hung on the ring's length, so a change of a
// few hundredths of a cm in a ring (the 30 degree sleeve ring after the underarm lap) made the teeth fade
// out over most of the tape. Now the tilt alternates sample by sample at one even strength (an even
// sample count closes it round the ring): every tape, at every arm angle, shows the same teeth.
// Run from the repository root: node --test studio/tests/closeup3-zip-teeth.test.mjs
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
  test(`zip teeth: every tape shows even teeth at ${deg} degrees, whatever its length`, () => {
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
        // the old beat left long stretches of a tape near 0 (the 30 degree sleeve ring's front median was 0.056)
        assert.ok(p05 > 0.12, `${name} ${z.join}: teeth faded on part of the tape (5th percentile tilt ${p05.toFixed(3)} rad)`);
        assert.ok(p95 < 0.3, `${name} ${z.join}: teeth no harsher than the old beat's peak (${p95.toFixed(3)} rad)`);
        let alt = 0; let pairs = 0;
        for (let i = 0; i < ns; i++) {
          const k = (i + 1) % ns; if (!closed && k === 0) continue;
          if (!ring.used[i] || !ring.used[k]) continue;
          pairs++; if (Math.sign(t[i]) !== Math.sign(t[k])) alt++;
        }
        assert.ok(alt / pairs > 0.97, `${name} ${z.join}: neighbouring samples tilt opposite ways (${alt}/${pairs})`);
        seen++;
      }
    }
    assert.ok(seen >= 6, `zip tapes checked (${seen})`);
  });
}
