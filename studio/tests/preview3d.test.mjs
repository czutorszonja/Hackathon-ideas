// Tests for the pure 3D-preview modules: node --test studio/tests/preview3d.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeMannequin, mannequinProfile } from '../js/mannequin.js';
import { makeSkirtGeometry, applySway } from '../js/skirt-mesh.js';

const BODIES = [
  { heightCm: 165, bust: 90, waist: 70, hip: 96, hipDepth: 20 },
  { heightCm: 152, bust: 84, waist: 64, hip: 90, hipDepth: 18 },
  { heightCm: 178, bust: 112, waist: 96, hip: 118, hipDepth: 22 },
  { heightCm: 170, bust: 86, waist: 76, hip: 92, hipDepth: 21 },
];

const SKIRTS = {
  straight: { waistCircumference: 72, hipCircumference: 100, hipDepth: 20, hemCircumference: 100, length: 58, silhouette: 'straight' },
  'a-line': { waistCircumference: 72, hipCircumference: 101, hipDepth: 20, hemCircumference: 165, length: 75, silhouette: 'a-line' },
  flared: { waistCircumference: 72, hipCircumference: 102, hipDepth: 20, hemCircumference: 270, length: 64, silhouette: 'flared' },
};

function ringPerimeter(pos, start, count) {
  let p = 0;
  for (let j = 0; j < count; j++) {
    const a = (start + j) * 3;
    const b = (start + ((j + 1) % count)) * 3;
    p += Math.hypot(pos[b] - pos[a], pos[b + 2] - pos[a + 2]);
  }
  return p;
}

/** Perimeter of skirt grid row i (the seam column duplicates column 0). */
function rowPerimeter(geo, i) {
  const { cols } = geo.userData;
  return ringPerimeter(geo.attributes.position.array, i * (cols + 1), cols);
}

function meanColumnLength(geo) {
  const { rows, cols } = geo.userData;
  const pos = geo.attributes.position.array;
  let total = 0;
  for (let j = 0; j < cols; j++) {
    for (let i = 1; i < rows; i++) {
      const a = ((i - 1) * (cols + 1) + j) * 3;
      const b = (i * (cols + 1) + j) * 3;
      total += Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]);
    }
  }
  return total / cols;
}

const near = (actual, expected, tol, msg) => assert.ok(Math.abs(actual - expected) <= tol,
  `${msg}: expected ${expected} ± ${tol}, got ${actual.toFixed(3)}`);

// ---------------------------------------------------------------------------
// Mannequin
// ---------------------------------------------------------------------------

test('mannequin girth at waist and hip height matches the measurements', () => {
  for (const b of BODIES) {
    const prof = mannequinProfile(b);
    near(prof.waistY - prof.hipY, b.hipDepth, 0.01, 'hip depth');
    near(prof.sampleGirth(prof.waistY), b.waist, 2, `waist girth (${JSON.stringify(b)})`);
    near(prof.sampleGirth(prof.hipY), b.hip, 2, `hip girth (${JSON.stringify(b)})`);
    assert.ok(prof.kneeY > 0 && prof.kneeY < prof.hipY, 'knee below hip');
    assert.ok(prof.waistY > 0.55 * b.heightCm && prof.waistY < 0.7 * b.heightCm, 'waist height plausible');
  }
});

test('mannequin geometry stands on the floor, centred, about the given height', () => {
  for (const b of BODIES) {
    const geo = makeMannequin(b);
    assert.ok(geo.isBufferGeometry);
    const pos = geo.attributes.position;
    assert.ok(pos.count > 1000, 'has a real mesh');
    for (const v of pos.array) assert.ok(Number.isFinite(v), 'finite positions');
    assert.ok(geo.attributes.normal, 'has normals');
    geo.computeBoundingBox();
    const bb = geo.boundingBox;
    near(bb.min.y, 0, 0.6, 'feet at y = 0');
    near(bb.max.y, b.heightCm, b.heightCm * 0.04, 'height');
    near((bb.min.x + bb.max.x) / 2, 0, 0.5, 'centred in x');
    assert.ok(Math.abs(bb.min.z + bb.max.z) / 2 < 8, 'roughly centred in z');
  }
});

test('mannequin defaults work with no arguments', () => {
  const prof = mannequinProfile();
  near(prof.sampleGirth(prof.waistY), 70, 2, 'default waist');
  near(prof.sampleGirth(prof.hipY), 96, 2, 'default hip');
  assert.ok(makeMannequin().attributes.position.count > 0);
});

// ---------------------------------------------------------------------------
// Skirt
// ---------------------------------------------------------------------------

for (const [name, shape] of Object.entries(SKIRTS)) {
  test(`${name} skirt: waist, hip and hem circumferences and length are ease-correct`, () => {
    for (const fitSource of ['plain', 'mannequin']) {
      const prof = mannequinProfile(BODIES[0]);
      const fit = fitSource === 'plain'
        ? { waistY: 104, aspect: 0.72 }
        : { waistY: prof.waistY, aspect: prof.aspect, radiusAt: prof.radiusAt, sampleGirth: prof.sampleGirth };
      const geo = makeSkirtGeometry(shape, fit);
      const ud = geo.userData;
      const pos = geo.attributes.position.array;
      for (const v of pos) assert.ok(Number.isFinite(v), 'finite positions');

      near(pos[1], fit.waistY, 1e-3, 'top ring sits at waistY');
      near(rowPerimeter(geo, 0), shape.waistCircumference, shape.waistCircumference * 0.02, `${fitSource}: waist ring`);
      near(rowPerimeter(geo, ud.hipRow), shape.hipCircumference, shape.hipCircumference * 0.02, `${fitSource}: hip ring`);
      const hemTarget = name === 'straight' ? shape.hipCircumference : shape.hemCircumference;
      near(rowPerimeter(geo, ud.rows - 1), hemTarget, hemTarget * 0.02, `${fitSource}: hem ring`);
      near(ud.waistY - ud.hipY, shape.hipDepth, 1e-3, 'hip line hipDepth below the waist');
      near(meanColumnLength(geo), shape.length, shape.length * 0.03, `${fitSource}: length along the cloth`);
      assert.ok(geo.groups.length === 2, 'skirt + waistband groups');
    }
  });
}

test('straight skirt hem does not flare even if a wider hem is asked for', () => {
  const geo = makeSkirtGeometry({ ...SKIRTS.straight, hemCircumference: 140 }, { waistY: 104, aspect: 0.72 });
  const ud = geo.userData;
  const hip = rowPerimeter(geo, ud.hipRow);
  for (let i = ud.hipRow; i < ud.rows; i++) {
    near(rowPerimeter(geo, i), hip, hip * 0.01, `row ${i} below the hip`);
  }
  near(rowPerimeter(geo, ud.rows - 1), SKIRTS.straight.hipCircumference, 2, 'hem == hip');
});

test('flared skirt has radial folds that grow towards the hem', () => {
  const geo = makeSkirtGeometry(SKIRTS.flared, { waistY: 104, aspect: 0.72 });
  const ud = geo.userData;
  assert.ok(ud.foldCount >= 8, 'several folds');
  const depths = ud.foldDepth;
  assert.ok(depths[ud.rows - 1] > 3, 'deep folds at the hem');
  assert.ok(depths[ud.rows - 1] > depths[ud.hipRow + Math.round((ud.rows - ud.hipRow) / 3)], 'folds grow downwards');
  assert.equal(depths[0], 0, 'no folds at the waist');
});

test('skirt cloth stays outside the mannequin', () => {
  for (const b of [BODIES[0], BODIES[2]]) {
    const prof = mannequinProfile(b);
    // a close-fitting garment: barely any ease
    const shape = { waistCircumference: b.waist + 1, hipCircumference: b.hip + 2, hipDepth: b.hipDepth, hemCircumference: b.hip + 2, length: 60, silhouette: 'straight' };
    const geo = makeSkirtGeometry(shape, { waistY: prof.waistY, aspect: prof.aspect, radiusAt: prof.radiusAt, sampleGirth: prof.sampleGirth });
    const { skirtVertexCount } = geo.userData;
    const pos = geo.attributes.position.array;
    let worst = Infinity;
    for (let i = 0; i < skirtVertexCount; i++) {
      const x = pos[3 * i]; const y = pos[3 * i + 1]; const z = pos[3 * i + 2];
      worst = Math.min(worst, Math.hypot(x, z) - prof.radiusAt(y, Math.atan2(z, x)));
    }
    assert.ok(worst >= 0, `cloth clearance ${worst.toFixed(3)} cm`);
  }
});

test('bad or missing garment values still give a valid skirt', () => {
  const geo = makeSkirtGeometry({ silhouette: 'nonsense', length: -5 }, {});
  for (const v of geo.attributes.position.array) assert.ok(Number.isFinite(v));
  assert.ok(geo.attributes.position.count > 100);
});

// ---------------------------------------------------------------------------
// Sway
// ---------------------------------------------------------------------------

for (const name of Object.keys(SKIRTS)) {
  test(`${name} skirt: applySway keeps the waist-to-hip rows fixed and motion bounded`, () => {
    const geo = makeSkirtGeometry(SKIRTS[name], { waistY: 104, aspect: 0.72 });
    const rest = new Float32Array(geo.attributes.position.array);
    const ud = geo.userData;
    const C1 = ud.cols + 1;
    for (const mode of ['sway', 'walk']) {
      let maxMove = 0;
      let hemMove = 0;
      for (let t = 0; t < 4; t += 0.37) {
        applySway(geo, rest, t, { amplitude: 1, mode });
        const pos = geo.attributes.position.array;
        for (let i = 0; i <= ud.hipRow; i++) {
          for (let j = 0; j < C1; j++) {
            const o = (i * C1 + j) * 3;
            assert.equal(pos[o], rest[o]); assert.equal(pos[o + 1], rest[o + 1]); assert.equal(pos[o + 2], rest[o + 2]);
          }
        }
        // waistband untouched
        for (let o = ud.skirtVertexCount * 3; o < pos.length; o++) assert.equal(pos[o], rest[o]);
        for (let o = 0; o < ud.skirtVertexCount * 3; o += 3) {
          const d = Math.hypot(pos[o] - rest[o], pos[o + 1] - rest[o + 1], pos[o + 2] - rest[o + 2]);
          assert.ok(Number.isFinite(d));
          maxMove = Math.max(maxMove, d);
        }
        const lastRow = (ud.rows - 1) * C1 * 3;
        hemMove = Math.max(hemMove, Math.hypot(pos[lastRow] - rest[lastRow], pos[lastRow + 2] - rest[lastRow + 2]));
      }
      assert.ok(hemMove > 0.05, `${mode}: hem moves (${hemMove.toFixed(2)})`);
      assert.ok(maxMove < Math.max(8, 0.15 * SKIRTS[name].length), `${mode}: bounded displacement (${maxMove.toFixed(2)} cm)`);
    }
    // 'still' restores the rest pose exactly
    applySway(geo, rest, 1.3, { mode: 'still' });
    assert.deepEqual(Array.from(geo.attributes.position.array), Array.from(rest));
  });
}

test('motion grows below the hip', () => {
  const geo = makeSkirtGeometry(SKIRTS['a-line'], { waistY: 104, aspect: 0.72 });
  const rest = new Float32Array(geo.attributes.position.array);
  const ud = geo.userData;
  const C1 = ud.cols + 1;
  const rowMove = new Float64Array(ud.rows);
  for (let t = 0.1; t < 3; t += 0.29) {
    applySway(geo, rest, t, { amplitude: 1, mode: 'sway' });
    const pos = geo.attributes.position.array;
    for (let i = 0; i < ud.rows; i++) {
      for (let j = 0; j < C1; j++) {
        const o = (i * C1 + j) * 3;
        rowMove[i] = Math.max(rowMove[i], Math.hypot(pos[o] - rest[o], pos[o + 2] - rest[o + 2]));
      }
    }
  }
  const mid = Math.round((ud.hipRow + ud.rows - 1) / 2);
  assert.ok(rowMove[ud.hipRow] === 0);
  assert.ok(rowMove[mid] > 0);
  assert.ok(rowMove[ud.rows - 1] > rowMove[mid], 'hem moves most');
});

// ---------------------------------------------------------------------------
// Whole outfits (garment-mesh.js): hand-made shape3d fixtures that follow the
// garment-module contract exactly, so these tests don't depend on the
// drafting modules.
// ---------------------------------------------------------------------------

import {
  buildOutfit, measureRing, moduleFit, outfitFitReport, changedGirths, bodyGirths,
  prepareMotion, applyOutfitMotion, GARMENT_MESH_CONSTANTS,
} from '../js/garment-mesh.js';
import { createPreview } from '../js/preview3d.js';
import { joinCircumference, FIT_BANDS } from '../js/standard.js';

const BAND = 'B';
const bandB = FIT_BANDS.find((b) => b.id === BAND);
const JS = joinCircumference('skirt-length', BAND); // 114
const JT = joinCircumference('trouser-leg', BAND);  // 75
const JA = joinCircumference('sleeve', BAND);       // 37
const BODY = { heightCm: 166, bust: 92, waist: 72, hip: 98, hipDepth: 20 };
const TOP_OF_BAND = { bust: bandB.bust[1], waist: bandB.waist[1], hip: bandB.hip[1], upperArm: 30.8, thigh: 62.9 };

const mk = (kind, shape3d, extra = {}) => ({
  kind, label: kind, band: BAND, fitMode: 'band', reversible: true, pieces: [], joins: [], adjusters: [], notes: [], warnings: [],
  draftGirths: { bust: bandB.bust[1], waist: bandB.waist[1], hip: bandB.hip[1] }, shape3d, ...extra,
});
const FX = {
  skirtBase: mk('skirt-base', { type: 'tube', anchor: 'waist', waistbandCm: 3.5, rings: [{ d: 0, circ: 79 }, { d: 20, circ: 108 }, { d: 30, circ: JS }] },
    { adjusters: [{ id: 'waist-tabs', takesInCm: 10, positions: 3, spacingCm: 2.5 }] }),
  skirtALine: mk('skirt-length', { type: 'tube', anchor: 'join:skirt-length', shape: 'a-line', rings: [{ d: 0, circ: JS }, { d: 20, circ: 132 }, { d: 43, circ: 152 }] }),
  skirtFlared: mk('skirt-length', { type: 'tube', anchor: 'join:skirt-length', shape: 'flared', rings: [{ d: 0, circ: JS }, { d: 30, circ: 200 }, { d: 66, circ: 286 }] }),
  skirtStraight: mk('skirt-length', { type: 'tube', anchor: 'join:skirt-length', shape: 'straight', rings: [{ d: 0, circ: JS }, { d: 28, circ: JS }] }),
  shorts: mk('shorts-base', { type: 'shorts', anchor: 'waist', waistCirc: 79, hipCirc: 108, hipDepth: 20, riseCm: 29.6, legJoinCirc: JT, inseamCm: 6, waistbandCm: 3.5 },
    { adjusters: [{ id: 'waist-tabs', takesInCm: 10, positions: 3, spacingCm: 2.5 }] }),
  legWide: mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'wide', rings: [{ d: 0, circ: JT }, { d: 19, circ: JT }, { d: 61.5, circ: 83 }] }),
  legBalloon: mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'balloon', rings: [{ d: 0, circ: JT }, { d: 46, circ: 78.8 }, { d: 57.5, circ: 54 }, { d: 61.5, circ: 33 }] }),
  legFlared: mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'flared', rings: [{ d: 0, circ: JT }, { d: 20, circ: 60 }, { d: 40, circ: 56 }, { d: 61.5, circ: 90 }] }),
  bodice: mk('bodice', { type: 'bodice', anchor: 'waist', bustCirc: 104, waistCirc: 82, backLengthCm: 40.7, neckline: 'square', necklineDepthCm: 11, necklineWidthCm: 19, capSleeveCm: 10, sleeveJoinCirc: JA, lacing: true },
    { draftGirths: { bust: 96, waist: 78 }, adjusters: [{ id: 'side-lacing', takesInCm: 10, spacingCm: 2.5 }] }),
  bodiceV: mk('bodice', { type: 'bodice', anchor: 'waist', bustCirc: 104, waistCirc: 82, backLengthCm: 40.7, neckline: 'v', necklineDepthCm: 15, necklineWidthCm: 17, capSleeveCm: 10, sleeveJoinCirc: JA, lacing: true },
    { draftGirths: { bust: 96, waist: 78 } }),
  sleevePuff: mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'puff', rings: [{ d: 0, circ: JA }, { d: 3, circ: JA }, { d: 11, circ: 53.7 }, { d: 22.8, circ: 31.1 }, { d: 25.8, circ: 31.1 }] }),
  sleeveBishop: mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'bishop', rings: [{ d: 0, circ: JA }, { d: 24.7, circ: 46.3 }, { d: 43.4, circ: 47.2 }, { d: 44.9, circ: 23 }, { d: 49.9, circ: 23 }] }),
  sleeveBell: mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'bell', rings: [{ d: 0, circ: JA }, { d: 24.8, circ: 34.1 }, { d: 49.9, circ: 70.3 }] }),
  sleeveStraight: mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'straight', rings: [{ d: 0, circ: JA }, { d: 24.8, circ: 31 }, { d: 49.9, circ: 25 }] }),
};
const OUTFITS = {
  dress: [FX.bodice, FX.sleevePuff, FX.skirtBase, FX.skirtALine],
  trousers: [FX.bodiceV, FX.sleeveBishop, FX.shorts, FX.legWide],
  balloon: [FX.shorts, FX.legBalloon],
  maxi: [FX.skirtBase, FX.skirtFlared, FX.bodice, FX.sleeveBell],
  misc: [FX.skirtBase, FX.skirtStraight, FX.bodiceV, FX.sleeveStraight],
  flaredLegs: [FX.shorts, FX.legFlared],
};
const prof0 = mannequinProfile(BODY);
const builtCache = new Map();
const built = (name, girths = TOP_OF_BAND) => {
  const key = `${name}:${JSON.stringify(girths)}`;
  if (!builtCache.has(key)) builtCache.set(key, buildOutfit(OUTFITS[name], prof0, { girths }));
  return builtCache.get(key);
};

test('outfit: every module is built, with finite geometry and outward-facing grids', () => {
  for (const name of Object.keys(OUTFITS)) {
    const o = built(name);
    assert.equal(o.modules.length, OUTFITS[name].length, name);
    for (const m of o.modules) {
      const { positions, normals, indices, vertexCount } = m.mesh;
      assert.ok(vertexCount > 200, `${name}/${m.kind}: has a mesh`);
      for (const v of positions) assert.ok(Number.isFinite(v), `${name}/${m.kind}: finite positions`);
      for (const v of normals) assert.ok(Number.isFinite(v), `${name}/${m.kind}: finite normals`);
      for (const i of indices) assert.ok(i < vertexCount, 'index in range');
    }
  }
});

test('outfit: ring circumferences of every tube match shape3d within 2% (adjusters let out)', () => {
  for (const name of Object.keys(OUTFITS)) {
    const o = built(name);
    for (const m of o.modules) {
      if (m.kind === 'bodice' && o.modules.some((x) => x.kind === 'skirt-base' || x.kind === 'shorts-base')) continue; // worn over a waistband: checked alone below
      assert.ok(m.ringRows.length >= 2, `${name}/${m.kind}: rings recorded`);
      for (const r of m.ringRows) {
        near(r.circ, r.draftCirc, 1e-6, `${name}/${m.kind}: drawn girth = shape3d girth at d=${r.d}`);
        const got = measureRing(m, r);
        near(got, r.draftCirc, r.draftCirc * 0.02, `${name}/${m.kind}: ring d=${r.d}`);
      }
    }
  }
  const b = buildOutfit([FX.bodice], prof0, { girths: TOP_OF_BAND }).modules[0];
  for (const r of b.ringRows) near(measureRing(b, r), r.draftCirc, r.draftCirc * 0.02, `bodice ${r.name}`);
});

test('outfit: taken-in rings match the adjuster setting within 2%', () => {
  const girths = { ...bodyGirths(prof0) }; // the mannequin's own girths: tabs / lacing part way
  const o = buildOutfit([FX.skirtBase, FX.skirtALine], prof0, { girths });
  const base = o.modules.find((m) => m.kind === 'skirt-base');
  assert.ok(base.fit.setting.takeInCm > 0, 'tabs take in');
  for (const r of base.ringRows) near(measureRing(base, r), r.circ, r.circ * 0.02, `taken-in skirt base d=${r.d}`);
  const bo = buildOutfit([FX.bodice], prof0, { girths }).modules[0];
  assert.ok(bo.fit.setting.gapBustCm > 0 && bo.fit.setting.gapBustCm < 5, 'lacing part open');
  for (const r of bo.ringRows) near(measureRing(bo, r), r.circ, r.circ * 0.02, `laced bodice ${r.name}`);
});

const rowOf = (m, partIdx, row) => {
  const p = m.parts[partIdx]; const C1 = p.grid.cols + 1;
  return Array.from(p.positions.subarray(row * C1 * 3, (row + 1) * C1 * 3));
};
const maxDiff = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i])); return d; };

test('outfit: joins coincide (base join ring == extension top ring, position and size)', () => {
  for (const name of ['dress', 'maxi', 'misc']) {
    const o = built(name);
    const base = o.modules.find((m) => m.kind === 'skirt-base');
    const ext = o.modules.find((m) => m.kind === 'skirt-length');
    const bottom = rowOf(base, 0, base.parts[0].grid.rows - 1);
    const top = rowOf(ext, 0, 0);
    assert.ok(maxDiff(bottom, top) < 1e-4, `${name}: skirt join rings coincide`);
    near(bottom[1], prof0.waistY - GARMENT_MESH_CONSTANTS.SKIRT_JOIN_CM, 1e-4, `${name}: join 30 cm below the waist`);
    const rj = ext.ringRows[0];
    near(measureRing(ext, rj), JS, JS * 0.02, `${name}: join circumference`);
  }
  for (const name of ['trousers', 'balloon', 'flaredLegs']) {
    const o = built(name);
    const sh = o.modules.find((m) => m.kind === 'shorts-base');
    const leg = o.modules.find((m) => m.kind === 'trouser-leg');
    for (const [pi, li] of [[0, 0], [1, 2]]) { // right and left legs
      const a = rowOf(sh, pi, sh.parts[pi].grid.rows - 1);
      const b = rowOf(leg, li, 0);
      assert.ok(maxDiff(a, b) < 1e-4, `${name}: leg join rings coincide (part ${pi})`);
    }
    near(sh.extra.yc - sh.extra.yJoin, GARMENT_MESH_CONSTANTS.INSEAM_CM, 1e-6, 'leg join 6 cm below the crotch');
  }
  for (const name of ['dress', 'trousers', 'maxi', 'misc']) {
    const o = built(name);
    const bo = o.modules.find((m) => m.kind === 'bodice');
    const sl = o.modules.find((m) => m.kind === 'sleeve');
    const cap = bo.capRows[bo.capRows.length - 1];
    const top = rowOf(sl, 0, 0);
    const cols = cap.length / 3;
    for (let j = 0; j < cols; j++) for (let k = 0; k < 3; k++) assert.ok(Math.abs(cap[3 * j + k] - top[3 * j + k]) < 1e-4, `${name}: sleeve join coincides`);
    near(measureRing(sl, sl.ringRows[0]), JA, JA * 0.02, `${name}: sleeve join circumference`);
  }
});

test('outfit: cloth stays outside the body (>= 0.5 cm) on the mannequin', () => {
  for (const body of [BODY, { heightCm: 158, bust: 100, waist: 82, hip: 108, hipDepth: 21 }]) {
    const prof = mannequinProfile(body);
    for (const name of Object.keys(OUTFITS)) {
      const o = buildOutfit(OUTFITS[name], prof);
      for (const m of o.modules) {
        const { positions, hidden, vertexCount } = m.mesh;
        let worst = Infinity;
        for (let i = 0; i < vertexCount; i++) {
          if (hidden[i]) continue; // the shorts' centre walls, enclosed inside the body
          const c = prof.clearance([positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]]);
          if (c < worst) worst = c;
        }
        assert.ok(worst >= 0.49, `${name}/${m.kind} on ${body.bust}/${body.waist}/${body.hip}: clearance ${worst.toFixed(2)} cm`);
      }
    }
  }
});

test('setBodyChange statuses at -12, -5, 0, +5, +12 cm for band drafts (middle of the band)', () => {
  const mid = { bust: 91, waist: 73, hip: 99, upperArm: 0.31 * 91 + 1, thigh: 0.6 * 99 + 0.5 };
  const expect = {
    'skirt-base': ['loose', 'fits', 'fits', 'fits', 'tight'],
    'shorts-base': ['loose', 'fits', 'fits', 'fits', 'tight'],
    bodice: ['loose', 'fits', 'fits', 'fits', 'tight'],
  };
  const deltas = [-12, -5, 0, 5, 12];
  for (const [kind, want] of Object.entries(expect)) {
    const d = { skirt: FX.skirtBase, shorts: FX.shorts, bodice: FX.bodice }[kind.split('-')[0]];
    deltas.forEach((delta, k) => {
      const f = moduleFit(d, changedGirths(mid, delta));
      assert.equal(f.status, want[k], `${kind} at ${delta} cm: ${f.message}`);
      assert.ok(typeof f.message === 'string' && f.message.length > 20, 'plain-English message');
    });
  }
  // tab positions step through the buttons as the waist grows
  const takeIns = deltas.map((delta) => moduleFit(FX.skirtBase, changedGirths(mid, delta)).setting.takeInCm);
  assert.deepEqual(takeIns, [10, 10, 5, 0, 0]);
  const gaps = deltas.map((delta) => moduleFit(FX.bodice, changedGirths(mid, delta)).setting.gapBustCm);
  assert.ok(gaps[0] === 0 && gaps[4] === 5 && gaps[1] <= gaps[2] && gaps[2] <= gaps[3], `lacing opens as the bust grows: ${gaps}`);
});

test('setBodyChange through the preview controller (no WebGL): reports per module', () => {
  const ctl = createPreview(null, { body: { heightCm: 166, bust: 91, waist: 73, hip: 99, hipDepth: 20 } });
  assert.equal(ctl.isWebGLAvailable, false);
  const rep0 = ctl.setOutfit([FX.bodice, FX.sleevePuff, FX.skirtBase, FX.skirtALine]);
  assert.equal(rep0.length, 4);
  for (const r of rep0) assert.ok(['fits', 'loose', 'tight'].includes(r.status) && r.message);
  const statuses = [-12, -5, 0, 5, 12].map((d) => ctl.setBodyChange(d).find((r) => r.kind === 'skirt-base').status);
  assert.deepEqual(statuses, ['loose', 'fits', 'fits', 'fits', 'tight']);
  const ext = ctl.setBodyChange(0).find((r) => r.kind === 'skirt-length');
  assert.equal(ext.status, 'fits');
});

test('body change: garments are drawn taken in to hug the body within their range', () => {
  const mid = { heightCm: 166, bust: 91, waist: 73, hip: 99, hipDepth: 20 };
  const waists = [];
  for (const delta of [-5, 0, 5]) {
    const params = { ...mid, bust: mid.bust + delta, waist: mid.waist + delta, hip: mid.hip + delta };
    const prof = mannequinProfile(params);
    const o = buildOutfit([FX.skirtBase, FX.bodice], prof);
    const sk = o.modules.find((m) => m.kind === 'skirt-base');
    const w = measureRing(sk, sk.ringRows[0]);
    assert.ok(w >= 79 - 10 - 0.5 && w <= 79 * 1.02 + prof.params.waist * 0 + 4, `waist ring ${w} within the adjust range`);
    assert.ok(w >= prof.sampleGirth(prof.waistY) + 3, 'outside the body at the waist');
    waists.push(w);
  }
  assert.ok(waists[0] < waists[1] && waists[1] < waists[2], `taken in further as the body shrinks: ${waists.map((x) => x.toFixed(1))}`);
});

test('outfit motion: joins never move, hems do, motion stays bounded; still restores rest', () => {
  const o = built('maxi');
  for (const m of o.modules) {
    const prep = prepareMotion(m.mesh);
    if (m.kind === 'skirt-base' || m.kind === 'bodice') { assert.equal(prep, null, `${m.kind} does not move`); continue; }
    assert.ok(prep, `${m.kind} moves`);
    const rest = new Float32Array(m.mesh.positions);
    const C1 = m.parts[0].grid.cols + 1;
    let hemMove = 0;
    for (const mode of ['sway', 'walk']) {
      for (let t = 0.1; t < 3; t += 0.43) {
        applyOutfitMotion(m.mesh, prep, t, { amplitude: 1, mode });
        for (let j = 0; j < C1; j++) for (let k = 0; k < 3; k++) assert.equal(m.mesh.positions[j * 3 + k], rest[j * 3 + k], `${m.kind}: top (join) row fixed`);
        let maxMove = 0;
        for (let i = 0; i < rest.length; i += 3) maxMove = Math.max(maxMove, Math.hypot(m.mesh.positions[i] - rest[i], m.mesh.positions[i + 1] - rest[i + 1], m.mesh.positions[i + 2] - rest[i + 2]));
        assert.ok(maxMove < 6, `${m.kind} ${mode}: bounded (${maxMove.toFixed(2)})`);
        hemMove = Math.max(hemMove, maxMove);
      }
    }
    assert.ok(hemMove > 0.3, `${m.kind}: hem moves`);
    applyOutfitMotion(m.mesh, prep, 1, { mode: 'still' });
    assert.deepEqual(Array.from(m.mesh.positions), Array.from(rest));
  }
});

test('outfit: bad or partial input never throws', () => {
  assert.doesNotThrow(() => buildOutfit(null, prof0));
  assert.equal(buildOutfit([{ kind: 'nonsense' }], prof0).modules.length, 0);
  const o = buildOutfit([mk('skirt-length', { type: 'tube', anchor: 'join:skirt-length', shape: 'odd', rings: [] })], prof0);
  assert.equal(o.modules.length, 1);
  for (const v of o.modules[0].mesh.positions) assert.ok(Number.isFinite(v));
  assert.equal(outfitFitReport([FX.skirtBase, null, { kind: 'x' }], bodyGirths(prof0)).length, 1);
});

test('mannequin limbs follow upperArm and thigh measurements', () => {
  const thin = mannequinProfile({ ...BODY, upperArm: 25, thigh: 50 });
  const full = mannequinProfile({ ...BODY, upperArm: 36, thigh: 66 });
  const armG = (p) => { const k = p.armAt(15); return 2 * Math.PI * Math.sqrt((k.a * k.a + k.b * k.b) / 2); };
  near(armG(thin), 25, 1, 'thin upper arm');
  near(armG(full), 36, 1.4, 'full upper arm');
  const legG = (p) => { const k = p.legAt(p.crotchY - 5); return 2 * Math.PI * Math.sqrt((k.a * k.a + k.b * k.b) / 2); };
  near(legG(thin), 50, 1.2, 'thin thigh');
  near(legG(full), 66, 1.5, 'full thigh');
  // small thigh gap below the crotch: the legs don't cross the centre line
  const k = thin.legAt(thin.crotchY - 8);
  assert.ok(k.cx - k.a > 0.3, 'thigh gap');
});
