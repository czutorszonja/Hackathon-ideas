// The tailored hang of the lower pieces on the capsule draw path (tailor-hang.js, BUILD-CAPSULE §4
// C2A): no cloth vertex inside the body, the trousers' crotch fork as method A (the cloth crotch
// point never deeper than CROTCH_DROP, 2.75 cm below the body's), and a waistband that never
// crosses itself (each ring a simple loop, each ring outside the one above it in angle order); (MI2)
// the mini worn alone hangs soft (rounded hem corners, an elliptical hem), and keeps the join with a length.
// Run from the repository root: node --test studio/tests/tailor-hang.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CAPSULE_PIECES, CHECK_OUTFITS } from "../js/capsule.js";
import { pieces as MARKET } from "../js/collective-data.js";
import { fittingPiece } from "../js/fitting-set.js";
import { StudioPage } from "../js/app.js";
import { buildOutfit, setProofCut } from "../js/garment-mesh.js";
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
const lerpN = (a, b, t) => a + (b - a) * t;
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

test("(MI2) the mini worn alone hangs soft: a side line that eases into a rounded hem corner, an elliptical hem rising at the sides, nothing flouncy", () => {
  for (const id of ["tee-mini", "bell", "elbow"]) {
    const o = drawn(id); const sk = o.modules.find((m) => m.kind === "skirt-base");
    const P = sk.mesh.positions; const g = mainGrids(sk)[0]; const C1 = g.cols + 1;
    // per row: the side seam's reach (|x| max) and its height
    const side = Array.from({ length: g.rows }, (_, i) => { let xm = 0; let y = 0; for (let j = 0; j <= g.cols; j++) { const v = g.start + i * C1 + j; if (Math.abs(P[3 * v]) > xm) { xm = Math.abs(P[3 * v]); y = P[3 * v + 1]; } } return { x: xm, y }; });
    const hem = side[g.rows - 1];
    const iHip = side.findIndex((s) => s.y <= o.fit.hipY);
    assert.ok(iHip > 0 && iHip < g.rows - 4, `${id}: the hip row (${iHip})`);
    // an A-line below the hip that never narrows (MP: above the turned hem, its last 3 cm) ...
    for (let i = iHip + 1; i < g.rows; i++) if (side[i].y - hem.y > 3) assert.ok(side[i].x >= side[i - 1].x - 0.02, `${id}: the side line narrows at row ${i}`);
    assert.ok(hem.x - side[iHip].x >= 1.5, `${id}: an A-line (${(hem.x - side[iHip].x).toFixed(2)} cm wider at the hem than the hip)`);
    // (MP) ... whose hem turns under softly at the side seam over its last 3 cm (a rounded corner in every view), never pegged
    const widest = Math.max(...side.slice(iHip).map((s) => s.x));
    assert.ok(widest - hem.x <= 0.4, `${id}: the hem turns in ${(widest - hem.x).toFixed(2)} cm at the side (a soft turn, not a pegged hem)`);
    assert.ok(widest - hem.x >= 0.05, `${id}: the hem turns under at the side (${(widest - hem.x).toFixed(2)} cm)`);
    // ... easing into the hem: over its last ~3 cm the side line spreads at under half its mean rate (a rounded corner, not a cone's square one)
    let iLow = g.rows - 1; while (iLow > iHip && side[iLow].y - hem.y < 3) iLow--;
    const mean = (hem.x - side[iHip].x) / Math.max(1e-6, side[iHip].y - hem.y);
    const last = (hem.x - side[iLow].x) / Math.max(1e-6, side[iLow].y - hem.y);
    // (MP) the side line from the hip to 3 cm above the hem is gently curved (bowed out from its chord), not a straight cone's
    let bow = 0;
    for (let i = iHip; i <= iLow; i++) { const t = (side[iHip].y - side[i].y) / Math.max(1e-6, side[iHip].y - side[iLow].y); bow = Math.max(bow, side[i].x - lerpN(side[iHip].x, side[iLow].x, t)); }
    assert.ok(bow >= 0.2 && bow <= 0.8, `${id}: the side line bows ${bow.toFixed(2)} cm off its chord (gently curved, not straight)`);
    assert.ok(last < mean * 0.5, `${id}: the side line spreads ${last.toFixed(3)} cm/cm over the last 3 cm (mean ${mean.toFixed(3)})`);
    // the hem: higher at the side seams than at the centre front (elliptical, no square corner), a soft wave, never flouncy
    let cf = null; let lo = Infinity; let hi = -Infinity;
    for (let j = 0; j <= g.cols; j++) { const v = g.start + (g.rows - 1) * C1 + j; lo = Math.min(lo, P[3 * v + 1]); hi = Math.max(hi, P[3 * v + 1]); if (!cf || P[3 * v + 2] > cf[2]) cf = [P[3 * v], P[3 * v + 1], P[3 * v + 2]]; }
    assert.ok(hem.y - cf[1] >= 0.3, `${id}: the hem at the side ${hem.y.toFixed(2)} vs the centre front ${cf[1].toFixed(2)}`);
    assert.ok(hi - lo > 0.4 && hi - lo <= 1.5, `${id}: the hem rises and falls ${(hi - lo).toFixed(2)} cm (soft, not flouncy)`);
  }
});

test("(MI2) with a length on, the mini keeps the join: its hem laps the length's top by the lap hem, close all round (no gap, no step)", () => {
  for (const id of ["midi-dress", "evening", "dinner"]) {
    const o = drawn(id);
    const sk = o.modules.find((m) => m.kind === "skirt-base"); const ln = o.modules.find((m) => m.kind === "skirt-length");
    assert.ok(sk && ln, `${id}: the mini and a length`);
    const gs = mainGrids(sk)[0];
    // (the lap hem runs on past the zip, so the cloth of the length to meet is the ring at the hem's own height, inside it)
    const a = []; for (let j = 0; j <= gs.cols; j++) { const v = gs.start + (gs.rows - 1) * (gs.cols + 1) + j; a.push([sk.mesh.positions[3 * v], sk.mesh.positions[3 * v + 1], sk.mesh.positions[3 * v + 2]]); }
    // the mini reaches below the length's top by its lap hem
    const L = ln.mesh.positions; let yTop = -Infinity; for (let v = 1; v < L.length; v += 3) yTop = Math.max(yTop, L[v]);
    const hemY = a.reduce((t, q) => t + q[1], 0) / a.length; assert.ok(yTop - hemY > 1.5 && yTop - hemY < 5, `${id}: the hem laps the length by ${(yTop - hemY).toFixed(2)} cm`);
    const b = []; for (let v = 0; v < L.length; v += 3) if (Math.abs(L[v + 1] - hemY) <= 1.5) b.push([L[v], L[v + 1], L[v + 2]]);
    let worst = 0;
    for (const p of a) { let d = Infinity; for (const q of b) d = Math.min(d, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); worst = Math.max(worst, d); }
    assert.ok(worst <= 1.0, `${id}: the mini's hem ring lies ${worst.toFixed(2)} cm from the length's top ring`);
  }
  // (MI1 graft) a length on (the knee, the midi): the mini's hem is the join ring, exactly level, as before
  for (const id of ["dinner", "midi-dress"]) {
    const sk = drawn(id).modules.find((m) => m.kind === "skirt-base");
    const P = sk.mesh.positions; const g = mainGrids(sk)[0]; const C1 = g.cols + 1;
    let lo = Infinity; let hi = -Infinity;
    for (let j = 0; j <= g.cols; j++) { const y = P[3 * (g.start + (g.rows - 1) * C1 + j) + 1]; lo = Math.min(lo, y); hi = Math.max(hi, y); }
    assert.ok(hi - lo < 0.01, `${id}: the mini's hem ring is level under a length (${(hi - lo).toFixed(3)} cm)`);
  }
});

/** The drawn cloth of a piece cut at height y, right side only: segments [[x, z], [x, z]] (the zip tape left out). */
const sectionAt = (m, y) => {
  const P = m.mesh.positions; const I = m.mesh.indices; const Z = m.mesh.zipTone; const H = m.mesh.hidden; const out = [];
  for (let q = 0; q < I.length; q += 3) {
    const t = [I[q], I[q + 1], I[q + 2]];
    if (t.some((v) => (Z && Z[v]) || (H && H[v]))) continue;
    const pts = [];
    for (let e = 0; e < 3; e++) {
      const a = t[e]; const b = t[(e + 1) % 3]; const ya = P[3 * a + 1] - y; const yb = P[3 * b + 1] - y;
      if ((ya > 0) !== (yb > 0)) { const s = ya / (ya - yb); pts.push([lerpN(P[3 * a], P[3 * b], s), lerpN(P[3 * a + 2], P[3 * b + 2], s)]); }
    }
    if (pts.length === 2 && pts[0][0] > 0) out.push(pts);
  }
  return out;
};
/** How far the points of section A lie from section B at most (cm). */
const apart = (A, B) => {
  let worst = 0;
  for (const s of A) for (const p of s) {
    let d = Infinity;
    for (const [a, b] of B) {
      const ex = b[0] - a[0]; const ez = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ez) / (ex * ex + ez * ez || 1e-9)));
      d = Math.min(d, Math.hypot(p[0] - a[0] - t * ex, p[1] - a[1] - t * ez));
    }
    worst = Math.max(worst, d);
  }
  return worst;
};

test("every trouser leg leaves the shorts at the shorts' own width: no rim or gap at the zip, any shape, drape or maker", () => {
  const wide = CAPSULE_PIECES.find((p) => p.uid === "n-wide");
  const legs = [
    ...CAPSULE_PIECES.filter((p) => p.kind === "trouser-leg").map((p) => [p.uid, p]),
    ["the fitting's floor-length wide legs", fittingPiece(wide)],
    ["a floor-length leg with a hem split", { cut: { leg: { length: "floor", silhouette: "flared", crease: true, hemSplit: 11 } } }],
    ...MARKET.flatMap((it) => it.parts.filter((p) => p.kind === "trouser-leg").map((p) => [it.id, p])),
  ];
  assert.ok(legs.length >= 15, `${legs.length} legs`);
  try {
    for (const [name, leg] of legs) for (const drape of ["crisp", "medium", "fluid"]) for (const capsule of [true, false]) {
      const r = pg.compute({ modules: [{ kind: "shorts-base", options: {}, cut: {}, drape: "medium" }, { kind: "trouser-leg", options: {}, cut: leg.cut, drape }] });
      assert.notEqual(r.ok, false, `${name}: ${r.reason}`);
      setProofCut(capsule);
      const o = buildOutfit(r.derived.drafts, prof, { display: "luxe" });
      const sb = o.modules.find((m) => m.kind === "shorts-base"); const tl = o.modules.find((m) => m.kind === "trouser-leg");
      const yJ = tl.topY; const say = `${name}, ${drape}, ${capsule ? "capsule" : "standard"} path`;
      const hem = sectionAt(sb, yJ + 0.2); const top = sectionAt(tl, yJ - 0.2);
      assert.ok(hem.length > 40 && top.length > 40, `${say}: both rings found`);
      const step = Math.max(apart(top, hem), apart(hem, top));
      assert.ok(step <= 0.25, `${say}: the leg's first ring ${step.toFixed(2)} cm off the shorts' last`);
      // ... and the fullness and folds start from nothing below it
      const below = apart(sectionAt(tl, yJ - 3), hem);
      assert.ok(below <= 1.2, `${say}: 3 cm below the zip the leg is already ${below.toFixed(2)} cm off the join`);
    }
  } finally { setProofCut(true); }
});

test("trousers fall in one line from the hip on every size, slim ones first: no dip above the shorts' hem, in front or behind", () => {
  // (the drawn outline seen from the side: how far it lies inside a straight line between two points of it 3 to 8 cm above and below;
  // the step in under the hem that laps the zip is the construction, so the shorts and the leg are each looked at alone)
  for (const say of ["", "UK 8", "UK 12", "UK 16", "UK 22"]) for (const leg of ["n-trouser", "n-bermuda", "n-wide"]) {
    const page = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] }); page.loadSample("capsule", { fitting: true }); if (say) assert.equal(page.describeBody(say).ok, true);
    for (const m of page.modules.slice()) page.assemble({ do: "remove", piece: m.uid }); for (const piece of ["n-shorts", leg]) assert.equal(page.assemble({ do: "attach", piece }).ok, true);
    const m = page.measurements; const body = mannequinProfile({ ...m, heightCm: m.height, ...page.figure });
    const o = buildOutfit(page.previewDrafts(), body, { display: "luxe" }); const join = o.modules.find((q) => q.kind === "trouser-leg").topY;
    for (const mod of o.modules) {
      const rings = mainGrids(mod).filter((g) => mod.mesh.positions[3 * (g.start + 32)] > 0)[0]; const line = [];
      for (let i = 0; i < rings.rows; i++) { const at = rings.start + i * (rings.cols + 1); let f = -Infinity; let b = Infinity; for (let j = 0; j <= rings.cols; j++) { const z = mod.mesh.positions[3 * (at + j) + 2]; f = Math.max(f, z); b = Math.min(b, z); } line.push([mod.mesh.positions[3 * at + 1], f, b]); }
      const near = line.filter(([y]) => y < body.crotchY + 2 && y > Math.max(body.kneeY, join - 14) && (mod.kind === "shorts-base" || y < join - 4.5));
      for (let i = 1; i < near.length - 1; i++) for (const cm of [3, 5, 8]) {
        const up = near.find(([y]) => Math.abs(y - near[i][0] - cm) < 0.8); const down = near.find(([y]) => Math.abs(near[i][0] - y - cm) < 0.8); if (!up || !down) continue;
        const t = (near[i][0] - down[0]) / (up[0] - down[0]);
        for (const [side, k, s] of [["front", 1, 1], ["back", 2, -1]]) { const dip = s * (down[k] + (up[k] - down[k]) * t - near[i][k]); assert.ok(dip <= (leg === "n-wide" ? 0.4 : 0.25), `${say || "the sample figure"}, ${leg}, ${mod.kind}: the ${side} dips ${dip.toFixed(2)} cm, ${(body.crotchY - near[i][0]).toFixed(0)} cm below the crotch`); }
      }
    }
  }
});
