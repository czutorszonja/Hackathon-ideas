// The capsule's garment geometry and the puzzle on the cloth (BUILD-CAPSULE §1.6, §4 C2A, contract
// K7): a zip tape at every worn join (never hidden in the luxe view), the waist tabs below a top's
// lap, the side lacing only on request, the explode axes per kind, the soft AO attribute on every
// cloth geometry, the bell spreading from the elbow, the mini's slight A-line, and the wide legs'
// hem on the drafted ring.
// Run from the repository root: node --test studio/tests/capsule-geometry.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { CHECK_OUTFITS } from "../js/capsule.js";
import { StudioPage } from "../js/app.js";
import { buildOutfit, proofCut } from "../js/garment-mesh.js";
import { mannequinProfile, makeMannequin } from "../js/mannequin.js";
import { ReferenceStore } from "../js/references.js";

const pg = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
const prof = mannequinProfile({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
const JOIN_KINDS = ["sleeve", "skirt-length", "trouser-leg"];
const cache = new Map();
const drawn = (look, opts = {}) => {
  const key = look + JSON.stringify(opts);
  if (!cache.has(key)) {
    assert.equal(pg.loadSample("capsule", { look }).ok, true, look);
    assert.equal(proofCut(), true, `${look}: the capsule draw path`);
    cache.set(key, buildOutfit(pg.derived.drafts, prof, { display: "luxe", ...opts }));
  }
  return cache.get(key);
};
const mainGrids = (m) => (m.mesh.grids || []).filter((g) => g.rows > 3 && g.name !== "hem-roll");
const rowPerimeter = (P, g, i) => {
  const C1 = g.cols + 1; let s = 0;
  for (let j = 0; j < g.cols; j++) { const a = g.start + i * C1 + j; const b = a + 1; s += Math.hypot(P[3 * b] - P[3 * a], P[3 * b + 1] - P[3 * a + 1], P[3 * b + 2] - P[3 * a + 2]); }
  return s;
};

test("K7: a zip tape at every worn join, merged into the cloth and drawn (none hidden in luxe)", () => {
  for (const { id } of CHECK_OUTFITS) {
    const o = drawn(id);
    for (const m of o.modules) {
      if (!JOIN_KINDS.includes(m.kind)) { assert.deepEqual(m.zipTapes, [], `${id} ${m.kind}: no join of its own, no tape`); continue; }
      assert.equal(m.zipTapes.length, 1, `${id} ${m.kind}: one tape entry for its join`);
      const z = m.zipTapes[0];
      assert.equal(z.join, m.kind);
      assert.equal(z.mesh.userData.zipTape, m.kind, "userData.zipTape names the join");
      assert.ok(z.mesh.indices.length > 300 && z.mesh.positions.length === z.mesh.normals.length, `${id} ${m.kind}: a tape mesh`);
      const rings = m.kind === "skirt-length" ? 1 : 2; // a sleeve and a leg each have two
      assert.equal(m.puzzle.zipTapes, rings, `${id} ${m.kind}: ${rings} tapes`);
      // (C4A) the tape's vertices carry zipTone 1 (the stage sets them ZIP_TONE_L off the face); the cloth 0
      const zt = m.mesh.zipTone;
      assert.ok(zt && zt.length === m.mesh.positions.length / 3, `${id} ${m.kind}: zipTone, one per vertex`);
      let on = 0; for (const v of zt) { assert.ok(v === 0 || v === 1); on += v; }
      assert.ok(on >= z.mesh.positions.length / 3 && on < zt.length * 0.75, `${id} ${m.kind}: ${on} tape vertices of ${zt.length}`);
      // (founder, 23 Dec: no bulky attachments) a concealed zip: no pull hangs on the outside, and the
      // seam lies flush (joins-flush.test.mjs)
      assert.equal(m.puzzle.pulls, 0, `${id} ${m.kind}: nothing hangs on the join`);
      // the K7 copy lies 0.03 cm proud of the tape in the module's cloth: find those cloth vertices
      // and check each is drawn (used by a triangle, not hidden)
      const P = m.mesh.positions; const key = (x, y, z2) => `${Math.round(x * 200)},${Math.round(y * 200)},${Math.round(z2 * 200)}`;
      const at = new Map(); for (let v = 0; v < P.length / 3; v++) at.set(key(P[3 * v], P[3 * v + 1], P[3 * v + 2]), v);
      const used = new Uint8Array(P.length / 3); for (const i of m.mesh.indices) used[i] = 1;
      const T = z.mesh.positions; const N = z.mesh.normals; let found = 0; let shown = 0; let samples = 0;
      const tapeUsed = new Uint8Array(T.length / 3); for (const i of z.mesh.indices) tapeUsed[i] = 1;
      for (let v = 0; v < T.length / 3; v += 7) {
        if (!tapeUsed[v]) continue; // (a stretch on the centre wall between two legs is left out of the tape)
        samples++;
        const w = at.get(key(T[3 * v] - N[3 * v] * 0.03, T[3 * v + 1] - N[3 * v + 1] * 0.03, T[3 * v + 2] - N[3 * v + 2] * 0.03));
        if (w === undefined) continue;
        found++; if (used[w] && !(m.mesh.hidden && m.mesh.hidden[w])) shown++;
      }
      assert.ok(samples > 20 && found >= samples * 0.98, `${id} ${m.kind}: the tape is in the cloth (${found} of ${samples} samples)`);
      assert.equal(shown, found, `${id} ${m.kind}: every tape vertex is drawn`);
    }
  }
});

test("K7: visible waist tabs (a tab and two self-covered buttons each side) on the bases, below a top's lap", () => {
  for (const { id } of CHECK_OUTFITS) {
    const o = drawn(id);
    const top = o.modules.find((m) => m.kind === "bodice");
    for (const m of o.modules.filter((q) => q.kind === "skirt-base" || q.kind === "shorts-base")) {
      assert.equal(m.puzzle.tabs, 2, `${id} ${m.kind}: a tab at each side`);
      assert.equal(m.puzzle.buttons, 4, `${id} ${m.kind}: two buttons at each side`);
      if (!top) continue;
      // the top's lowest cloth at the side seams: the tab cloth (lifted off the base) shows below it
      const T = top.mesh.positions; let hem = Infinity;
      for (let v = 0; v < T.length; v += 3) if (Math.abs(T[v + 2]) < 3 && Math.abs(T[v]) > 8) hem = Math.min(hem, T[v + 1]);
      const P = m.mesh.positions; let below = 0;
      for (let v = m.mesh.positions.length / 3 - 1; v >= 0; v--) { const y = P[3 * v + 1]; if (Math.abs(P[3 * v + 2]) < 3 && Math.abs(P[3 * v]) > 8 && y < hem && y > hem - 4) below++; }
      assert.ok(below > 0, `${id} ${m.kind}: cloth below the top's hem at the sides`);
    }
  }
  const off = drawn("tee-mini", { tabs: "hide" }).modules.find((m) => m.kind === "skirt-base");
  assert.equal(off.puzzle.tabs, 0, "opts.tabs 'hide' leaves them out");
});

test("K7: the side lacing is drawn only with opts.lacing 'show'", () => {
  for (const id of ["tee-mini", "dinner"]) {
    assert.equal(drawn(id).modules.find((m) => m.kind === "bodice").puzzle.eyelets, 0, `${id}: no lacing by default`);
    const shown = drawn(id, { lacing: "show" }).modules.find((m) => m.kind === "bodice");
    assert.ok(shown.puzzle.eyelets >= 8, `${id}: eyelets with lacing 'show' (${shown.puzzle.eyelets})`);
    assert.ok(shown.mesh.positions.length > drawn(id).modules.find((m) => m.kind === "bodice").mesh.positions.length, "the lacing adds cloth");
  }
});

test("K7: explode axes per kind, and a label anchor on each piece", () => {
  const seen = new Set();
  for (const { id } of CHECK_OUTFITS) {
    for (const m of drawn(id).modules) {
      const e = m.explode; seen.add(m.kind);
      assert.ok(e && Array.isArray(e.axis) && e.axis.length === 3 && Number.isFinite(e.distCm), `${id} ${m.kind}: explode {axis, distCm}`);
      assert.ok(Math.abs(Math.hypot(...e.axis) - 1) < 1e-6, "a unit axis");
      if (m.kind === "sleeve") {
        assert.equal(e.axis[0], 0); assert.ok(e.axis[1] < -0.7, "the sleeves slide down their arms"); assert.equal(e.distCm, 6);
        assert.equal(e.mirrorX, true); assert.ok(e.axisRight[0] > 0 && e.axisRight[1] < -0.7, "the +x arm's own direction");
      } else if (m.kind === "skirt-length" || m.kind === "trouser-leg") { assert.deepEqual(e.axis, [0, -1, 0]); assert.equal(e.distCm, 8); }
      else if (m.kind === "bodice") { assert.deepEqual(e.axis, [0, 1, 0]); assert.equal(e.distCm, 4); }
      else assert.equal(e.distCm, 0, `${m.kind}: the bases stay`);
      assert.ok(Array.isArray(m.labelAnchor) && m.labelAnchor.length === 3 && m.labelAnchor.every(Number.isFinite), `${id} ${m.kind}: labelAnchor`);
      assert.ok(m.labelAnchor[1] <= m.topY + 0.5 && m.labelAnchor[1] >= m.bottomY - 0.5, `${id} ${m.kind}: the anchor is on the piece`);
    }
  }
  for (const k of ["bodice", "sleeve", "skirt-base", "skirt-length", "shorts-base", "trouser-leg"]) assert.ok(seen.has(k), `${k} checked`);
});

test("soft AO: aoShade in [0.55, 1] on every cloth geometry, shading somewhere", () => {
  for (const { id } of CHECK_OUTFITS) {
    for (const m of drawn(id).modules) {
      const a = m.mesh.aoShade;
      assert.ok(a instanceof Float32Array && a.length === m.mesh.positions.length / 3, `${id} ${m.kind}: one aoShade per vertex`);
      let lo = 1; for (const v of a) { assert.ok(v >= 0.55 && v <= 1, `${id} ${m.kind}: aoShade ${v}`); lo = Math.min(lo, v); }
      assert.ok(lo < 0.95, `${id} ${m.kind}: some cloth is shaded (min ${lo.toFixed(2)})`);
    }
  }
});

test("the bell spreads from the elbow: the sleeve's girth grows monotonically from its narrowest ring to the hem", () => {
  const sl = drawn("bell").modules.find((m) => m.kind === "sleeve");
  const P = sl.mesh.positions; const g = mainGrids(sl)[0];
  const per = Array.from({ length: g.rows }, (_, i) => rowPerimeter(P, g, i));
  let iMin = 1; for (let i = 1; i < g.rows; i++) if (per[i] < per[iMin]) iMin = i;
  assert.ok(iMin > 2 && iMin < g.rows - 4, `the narrowest ring (row ${iMin} of ${g.rows}) is at the elbow, not an end`);
  for (let i = iMin + 1; i < g.rows; i++) assert.ok(per[i] >= per[i - 1] - 0.05, `row ${i}: ${per[i].toFixed(2)} < ${per[i - 1].toFixed(2)}`);
  assert.ok(per[g.rows - 1] >= per[iMin] * 1.15, `the hem spreads (${per[g.rows - 1].toFixed(1)} vs ${per[iMin].toFixed(1)} cm)`);
});

test("the mini's hem goes round at least the hip + 6 cm (a slight A-line), worn alone", () => {
  for (const id of ["tee-mini", "bell", "elbow"]) {
    const sk = drawn(id).modules.find((m) => m.kind === "skirt-base");
    const g = mainGrids(sk)[0];
    const hem = rowPerimeter(sk.mesh.positions, g, g.rows - 1);
    assert.ok(hem >= 93 + 6, `${id}: the mini's hem ${hem.toFixed(1)} cm round (hip 93)`);
    assert.equal(sk.puzzle.rolls, 1, `${id}: the open hem is rolled inward`);
  }
});

test("the wide legs' hem lies within 3% of the drafted ring", () => {
  for (const id of ["wide-trousers", "jumpsuit"]) {
    const tl = drawn(id).modules.find((m) => m.kind === "trouser-leg");
    const rings = tl.shape3d.rings; const drafted = Number(rings[rings.length - 1].circ);
    const legs = mainGrids(tl);
    assert.equal(legs.length, 2, `${id}: two legs`);
    for (const g of legs) {
      const hem = rowPerimeter(tl.mesh.positions, g, g.rows - 1);
      assert.ok(Math.abs(hem - drafted) <= drafted * 0.03, `${id}: a leg's hem ${hem.toFixed(1)} cm round, drafted ${drafted}`);
    }
  }
});

test("(C4A) wide and knee legs are two tubes from the fork: no column wall between them, and the wide hem falls from the thigh", () => {
  // C3 review: the wide legs read as one column with a centre crease (a flat wall 18-22 cm deep at
  // the centre line); now each leg is its own pressed tube, parted from the crotch
  const sec = (P, g, r) => { const C1 = g.cols + 1; let lo = Infinity; let hi = -Infinity; let xo = 0; for (let j = 0; j < g.cols; j++) { const v = g.start + r * C1 + j; xo = Math.max(xo, Math.abs(P[3 * v])); if (Math.abs(P[3 * v]) < 1.5) { lo = Math.min(lo, P[3 * v + 2]); hi = Math.max(hi, P[3 * v + 2]); } } return { wall: hi > lo ? hi - lo : 0, xOut: xo }; };
  for (const [id, mid, low] of [["wide-trousers", 16, 13.5], ["jumpsuit", 16, 13.5], ["bermudas", 15.5, 13]]) {
    const o = drawn(id); const tl = o.modules.find((m) => m.kind === "trouser-leg");
    let hx = 0; for (const p of o.fit.torsoPolyAt(o.fit.hipY)) hx = Math.max(hx, Math.abs(p[0]));
    for (const g of mainGrids(tl)) {
      const P = tl.mesh.positions;
      const a = sec(P, g, Math.round(g.rows * 0.5)); const b = sec(P, g, Math.round(g.rows * 0.75));
      assert.ok(a.wall <= mid && b.wall <= low, `${id}: cloth by the centre line ${a.wall.toFixed(1)} / ${b.wall.toFixed(1)} cm deep (a column wall if deeper)`);
      const hem = sec(P, g, g.rows - 1);
      assert.ok(hem.xOut <= hx - 0.4, `${id}: the hem's outer edge ${hem.xOut.toFixed(1)} inside the hip ${hx.toFixed(1)}`);
    }
  }
});

test("(C4A) the shoulder is round, not square: figure and top lie inside the shoulder round line", () => {
  const params = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
  const sr = prof.shoulderRound;
  assert.ok(sr && sr.k1 <= -0.2 && sr.R > 5, "a shoulder round line: a falling slope and a round corner");
  const inCorner = (x, y) => (x - sr.T1[0]) * (sr.T2[0] - sr.T1[0]) + (y - sr.T1[1]) * (sr.T2[1] - sr.T1[1]) > 0 && x < sr.T2[0] && y > sr.T2[1];
  // the capsule's stage asks for it (roundShoulder: proofCut()); off the capsule the figure is as before
  const plain = makeMannequin(params).attributes.position.array;
  const geo = makeMannequin({ ...params, roundShoulder: true }); const F = geo.attributes.position.array;
  assert.equal(plain.length, F.length);
  let worst = -Infinity;
  for (let v = 0; v < F.length / 3; v++) {
    const x = Math.abs(F[3 * v]); const y = F[3 * v + 1]; if (Math.abs(F[3 * v + 2]) > 3 || !inCorner(x, y)) continue;
    worst = Math.max(worst, Math.hypot(x - sr.C[0], y - sr.C[1]) - sr.R);
  }
  assert.ok(worst <= 0.3, `the figure's shoulder corner at most 0.3 cm outside the round (${worst.toFixed(2)})`);
  let plainWorst = -Infinity;
  for (let v = 0; v < plain.length / 3; v++) { const x = Math.abs(plain[3 * v]); const y = plain[3 * v + 1]; if (Math.abs(plain[3 * v + 2]) > 3 || !inCorner(x, y)) continue; plainWorst = Math.max(plainWorst, Math.hypot(x - sr.C[0], y - sr.C[1]) - sr.R); }
  assert.ok(plainWorst > worst + 0.2, `without roundShoulder the figure keeps its own (squarer) shoulder (${plainWorst.toFixed(2)})`);
  const bod = drawn("tee-mini").modules.find((m) => m.kind === "bodice"); const B = bod.mesh.positions;
  let cloth = -Infinity; let n = 0;
  for (let v = 0; v < B.length / 3; v++) {
    const x = Math.abs(B[3 * v]); const y = B[3 * v + 1]; if (Math.abs(B[3 * v + 2]) > 3 || !inCorner(x, y)) continue;
    n++; cloth = Math.max(cloth, Math.hypot(x - sr.C[0], y - sr.C[1]) - sr.R);
  }
  assert.ok(n > 0 && cloth <= 0.9, `the crew top over the corner within 0.9 cm of the round (the cloth 0.75 cm proud) (${cloth.toFixed(2)}, ${n} vertices)`);
});

test("(C4A) the waist tab follows the fit report's button (1-3) on the wearer's left; the side lacing opens with its gap", () => {
  assert.equal(pg.loadSample("capsule", { look: "tee-mini" }).ok, true);
  const drafts = pg.derived.drafts;
  const body = (d) => mannequinProfile({ heightCm: 175, bust: 87 + d, waist: 65 + d, hip: 93 + d, hipDepth: 20 });
  const theta = (P, from, test) => { let t = -Infinity; for (let v = from; v < P.length / 3; v++) { if (!test(P[3 * v], P[3 * v + 2])) continue; t = Math.max(t, Math.atan2(P[3 * v + 2], P[3 * v])); } return t; };
  const tabs = [4, 0, -4].map((d) => {
    const pr = body(d);
    const on = buildOutfit(drafts, pr, { display: "luxe" }).modules.find((m) => m.kind === "skirt-base");
    const off = buildOutfit(drafts, pr, { display: "luxe", tabs: "hide" }).modules.find((m) => m.kind === "skirt-base");
    // the tab's front end on +x (the wearer's left, the 'waist-left' close-up)
    return { btn: on.fit.setting.leftButton, th: theta(on.mesh.positions, off.mesh.positions.length / 3, (x) => x > 0) };
  });
  assert.deepEqual(tabs.map((t) => t.btn), [1, 2, 3], "buttons 1, 2, 3 for the let-out, middle and taken-in body");
  assert.ok(tabs[1].th > tabs[0].th + 0.1 && tabs[2].th > tabs[1].th + 0.03, `the tab reaches further forward on each button: ${tabs.map((t) => t.th.toFixed(3))}`);
  const lace = [4, -4].map((d) => {
    const pr = body(d);
    const on = buildOutfit(drafts, pr, { display: "luxe", lacing: "show" }).modules.find((m) => m.kind === "bodice");
    const off = buildOutfit(drafts, pr, { display: "luxe" }).modules.find((m) => m.kind === "bodice");
    const from = off.mesh.positions.length / 3; const P = on.mesh.positions;
    let lo = Infinity; let hi = -Infinity;
    for (let v = from; v < P.length / 3; v++) { if (P[3 * v] <= 0) continue; const t = Math.atan2(P[3 * v + 2], P[3 * v]); lo = Math.min(lo, t); hi = Math.max(hi, t); }
    return { gap: on.fit.setting.gapBustCm, spread: hi - lo };
  });
  assert.ok(lace[0].gap > lace[1].gap + 1, `the fit report opens the lacing on the larger body: ${lace.map((l) => l.gap)}`);
  assert.ok(lace[0].spread > lace[1].spread * 1.4, `open lacing draws wider than closed: ${lace.map((l) => l.spread.toFixed(3))}`);
});
