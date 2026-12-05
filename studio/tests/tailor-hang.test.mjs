// The tailored hang of the lower pieces on the capsule draw path (tailor-hang.js, BUILD-CAPSULE §4
// C2A): no cloth vertex inside the body, the trousers' crotch fork as method A (the cloth crotch
// point never deeper than CROTCH_DROP, 2.75 cm below the body's), and a waistband that never
// crosses itself (each ring a simple loop, each ring outside the one above it in angle order).
// Run from the repository root: node --test studio/tests/tailor-hang.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CHECK_OUTFITS } from "../js/capsule.js";
import { StudioPage } from "../js/app.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { _test as TH } from "../js/tailor-hang.js";
import { mannequinProfile } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
const LOWER = new Set(["skirt-base", "skirt-length", "shorts-base", "trouser-leg"]);
const cache = new Map();
const drawn = (look) => {
  if (!cache.has(look)) {
    assert.equal(pg.loadSample("capsule", { look }).ok, true, look);
    cache.set(look, buildOutfit(pg.derived.drafts, prof, { display: "luxe" }));
  }
  return cache.get(look);
};
/** Vertices a module draws: used by a triangle and not flagged hidden. */
const drawnVerts = (m) => {
  const n = m.mesh.positions.length / 3; const used = new Uint8Array(n);
  for (const i of m.mesh.indices) used[i] = 1;
  if (m.mesh.hidden) for (let v = 0; v < n; v++) if (m.mesh.hidden[v]) used[v] = 0;
  return used;
};
const mainGrids = (m) => (m.mesh.grids || []).filter((g) => g.rows > 3 && g.name !== "hem-roll");

test("no vertex of a tailored lower piece lies inside the body (every check outfit)", () => {
  for (const { id } of CHECK_OUTFITS) {
    const o = drawn(id);
    for (const m of o.modules.filter((q) => LOWER.has(q.kind))) {
      const P = m.mesh.positions; const used = drawnVerts(m);
      let worst = Infinity; let at = null;
      for (let v = 0; v < used.length; v++) {
        if (!used[v]) continue;
        const q = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
        const c = prof.clearance(q, ["torso", "legs"]);
        if (c < worst) { worst = c; at = q; }
      }
      assert.ok(worst > -0.05, `${id} ${m.kind}: a vertex ${worst.toFixed(2)} cm inside the body at ${at && at.map((x) => x.toFixed(1)).join(", ")}`);
    }
  }
});

test("the trousers' crotch fork is method A's: the cloth crotch point sits no deeper than 2.75 cm below the body's", () => {
  assert.equal(TH.CROTCH_DROP, 2.75);
  for (const id of ["trousers", "flight"]) {
    const o = drawn(id); const fit = o.fit;
    const zCG = fit.legAt(fit.crotchY - 1).cz;
    const sb = o.modules.find((m) => m.kind === "shorts-base"); assert.ok(sb, `${id}: shorts base`);
    const P = sb.mesh.positions; const used = drawnVerts(sb);
    // the highest cloth on the centre plane between the legs (below the hip) is the crotch point
    let yTop = -Infinity;
    for (let v = 0; v < used.length; v++) if (used[v] && Math.abs(P[3 * v]) < 0.3 && Math.abs(P[3 * v + 2] - zCG) < 1.5 && P[3 * v + 1] < fit.hipY) yTop = Math.max(yTop, P[3 * v + 1]);
    assert.ok(Number.isFinite(yTop), `${id}: a crotch point on the centre plane`);
    const drop = fit.crotchY - yTop;
    assert.ok(drop >= 1 && drop <= TH.CROTCH_DROP + 0.25, `${id}: the cloth crotch ${drop.toFixed(2)} cm below the body's (1 .. ${TH.CROTCH_DROP + 0.25})`);
  }
});

/** Do segments ab and cd (2D) cross properly? */
const crosses = (a, b, c, d) => {
  const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
};

test("the waistband never crosses itself: each ring near the waist is a simple loop", () => {
  for (const { id } of CHECK_OUTFITS) {
    const o = drawn(id); const fit = o.fit;
    for (const m of o.modules.filter((q) => q.kind === "skirt-base" || q.kind === "shorts-base")) {
      const P = m.mesh.positions; let rings = 0;
      for (const g of mainGrids(m)) {
        const C1 = g.cols + 1; const gaps = new Set(g.gaps || []);
        for (let i = 0; i < g.rows; i++) {
          const y = P[3 * (g.start + i * C1) + 1];
          if (y < fit.waistY - 5 || y > fit.waistY + 1) continue;
          rings++;
          const pts = []; for (let j = 0; j <= g.cols; j++) { const v = g.start + i * C1 + j; pts.push([P[3 * v], P[3 * v + 2]]); }
          const segs = []; for (let j = 0; j < g.cols; j++) if (!gaps.has(j)) segs.push(j);
          for (let a = 0; a < segs.length; a++) for (let b = a + 2; b < segs.length; b++) {
            const ja = segs[a]; const jb = segs[b];
            if (ja === 0 && jb === g.cols - 1) continue; // neighbours across the wrap
            assert.ok(!crosses(pts[ja], pts[ja + 1], pts[jb], pts[jb + 1]), `${id} ${m.kind}: the waistband ring at y ${y.toFixed(1)} crosses itself (columns ${ja} and ${jb})`);
          }
        }
      }
      assert.ok(rings >= 3, `${id} ${m.kind}: ${rings} waistband rings checked`);
    }
  }
});
