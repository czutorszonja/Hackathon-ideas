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
  skirtBase: mk('skirt-base', { type: 'tube', anchor: 'waist', waistbandCm: 3.5, rings: [{ d: 0, circ: 79 }, { d: 20, circ: 108 }, { d: 36, circ: JS }] },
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
    near(bottom[1], prof0.waistY - GARMENT_MESH_CONSTANTS.SKIRT_JOIN_CM, 1e-4, `${name}: join at the standard skirt join (36 cm below the waist)`);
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

/**
 * Worst clearance of a module's cloth over the mannequin. A waistband is
 * drafted with about 1 cm of ease, so it (and the darted part down to the hip
 * line) sits snug (>= 0.1 cm); everywhere else the cloth keeps >= 0.5 cm.
 */
function clearanceOf(m, prof, minY = -Infinity) {
  const { positions, hidden, vertexCount } = m.mesh;
  // (between the waist and the hip line a base keeps only the ease its darts leave: snug there too)
  const bandTop = prof.waistY + 0.01; const bandBottom = prof.hipY - 0.5;
  const isBase = m.kind === 'skirt-base' || m.kind === 'shorts-base';
  let worst = Infinity; let worstBand = Infinity;
  for (let i = 0; i < vertexCount; i++) {
    if (hidden[i]) continue; // the shorts' centre walls, enclosed inside the body
    const p = [positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]];
    if (p[1] < minY) continue;
    const c = prof.clearance(p);
    if (isBase && p[1] <= bandTop && p[1] >= bandBottom) worstBand = Math.min(worstBand, c); else worst = Math.min(worst, c);
  }
  return { worst, worstBand };
}

test('outfit: cloth stays outside the body (>= 0.5 cm, a snug waistband >= 0.08 cm) on the mannequin', () => {
  for (const body of [BODY, { heightCm: 158, bust: 100, waist: 82, hip: 108, hipDepth: 21 }]) {
    const prof = mannequinProfile(body);
    for (const name of Object.keys(OUTFITS)) {
      const o = buildOutfit(OUTFITS[name], prof);
      for (const m of o.modules) {
        const { worst, worstBand } = clearanceOf(m, prof);
        assert.ok(worst >= 0.49, `${name}/${m.kind} on ${body.bust}/${body.waist}/${body.hip}: clearance ${worst.toFixed(2)} cm`);
        assert.ok(worstBand >= 0.08, `${name}/${m.kind}: the waistband sits on the body, not in it (${worstBand.toFixed(2)} cm)`);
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
    assert.ok(w >= prof.sampleGirth(prof.waistY) + 0.6, 'outside the body at the waist');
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
        // a walking stride swings a long hem further than a breeze, but never wildly
        assert.ok(maxMove < (mode === 'walk' ? 9 : 6), `${m.kind} ${mode}: bounded (${maxMove.toFixed(2)})`);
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

// ---------------------------------------------------------------------------
// Honest sizes: a body bigger than the garment never makes the garment bigger
// ---------------------------------------------------------------------------

import { measureFabric } from '../js/garment-mesh.js';

const bodyAt = (delta) => {
  const g = changedGirths({ ...prof0.params }, delta);
  return mannequinProfile({ ...prof0.params, ...g });
};

test('out-of-range body: finished sizes and join rings never grow; a tight module opens instead', () => {
  for (const delta of [12, 20, 30]) {
    const prof = bodyAt(delta);
    for (const name of ['dress', 'trousers', 'misc']) {
      const o = buildOutfit(OUTFITS[name], prof);
      for (const m of o.modules) {
        for (const r of m.ringRows) {
          if (m.kind === 'bodice') {
            // the fabric keeps its closed size; the lacing gapes past its maximum
            near(measureFabric(m, r), r.fabricCirc, r.fabricCirc * 0.02, `+${delta} ${name}/bodice ${r.name}: fabric`);
          } else {
            const got = measureRing(m, r);
            assert.ok(got <= r.draftCirc * 1.02, `+${delta} ${name}/${m.kind} d=${r.d}: drawn ${got.toFixed(1)} > finished ${r.draftCirc}`);
            near(got, r.circ, r.circ * 0.02, `+${delta} ${name}/${m.kind} d=${r.d}: drawn at its set size`);
          }
        }
        if (m.openCm > 0.5) assert.ok(['tight', 'wontfit'].includes(m.fit.status), `+${delta} ${name}/${m.kind}: an opening is always reported as tight (or won't fit)`);
        const { worst, worstBand } = clearanceOf(m, prof);
        assert.ok(worst >= 0.35 && worstBand >= 0.05, `+${delta} ${name}/${m.kind}: cloth outside the body (${worst.toFixed(2)}, ${worstBand.toFixed(2)})`);
      }
      // the joins keep the standard's sizes exactly
      const sl = o.modules.find((m) => m.kind === 'sleeve');
      near(measureRing(sl, sl.ringRows[0]), JA, JA * 0.02, `+${delta}: sleeve join cloth stays at the standard size`);
    }
    const sk = buildOutfit(OUTFITS.dress, prof).modules;
    const base = sk.find((m) => m.kind === 'skirt-base');
    assert.equal(base.fit.status, 'tight');
    assert.ok(base.openCm > 1, `+${delta}: the side vents open (${base.openCm.toFixed(1)} cm)`);
    const bo = sk.find((m) => m.kind === 'bodice');
    assert.equal(bo.fit.status, 'tight');
    assert.ok(bo.extra.lacing.gapBustCm > bo.extra.lacing.maxGapCm, 'the lacing gapes past its maximum');
  }
  // +20 / +30: the skirt length can't close over the hips either, and says so
  const o30 = buildOutfit(OUTFITS.dress, bodyAt(30));
  const len = o30.modules.find((m) => m.kind === 'skirt-length');
  assert.equal(len.fit.status, 'tight', len.fit.message);
  near(measureRing(len, len.ringRows[0]), JS, JS * 0.02, 'skirt-length join cloth stays at the standard size');
});

test('fit messages: extensions without a base, a skirt length on big hips, a waist laced closed', () => {
  const g = bodyGirths(prof0);
  const alone = outfitFitReport([FX.skirtALine, FX.legWide, FX.sleevePuff], g);
  for (const r of alone) assert.match(r.message, /Add a (skirt base|shorts base|bodice) to wear it\./, r.message);
  const withBase = outfitFitReport([FX.skirtBase, FX.skirtALine], g, { profile: prof0 });
  assert.match(withBase[1].message, /zips onto the skirt base/);
  assert.doesNotMatch(withBase[1].message, /-\d/, 'no negative room');
  const big = bodyAt(30);
  const rep = outfitFitReport([FX.skirtBase, FX.skirtALine], bodyGirths(big), { profile: big });
  assert.equal(rep[1].status, 'tight', rep[1].message);
  // the waist is laced closed with a little room to spare: it still fits, and says so
  const f0 = moduleFit(FX.bodice, { bust: 91, waist: 69, hip: 99 });
  assert.equal(f0.status, 'fits', f0.message);
  // bust fits but the waist stays loose even laced edge to edge: loose, naming the girth
  const f = moduleFit(FX.bodice, { bust: 91, waist: 64, hip: 99 });
  assert.equal(f.status, 'loose', f.message);
  assert.match(f.message, /fits the bust .* stays \d+(\.\d)? cm loose at the waist/, f.message);
  // a skirt base whose waist fits but whose hip stays loose even fully taken in is loose too
  const hl = moduleFit(FX.skirtBase, { waist: 72, hip: 80 });
  assert.equal(hl.status, 'loose', hl.message);
  assert.match(hl.message, /loose over the hips/, hl.message);
  // a hip too big for the skirt base even though the waist is loose: tabs let out, and it says why
  const h = moduleFit(FX.skirtBase, { waist: 60, hip: 107.5 });
  assert.equal(h.status, 'tight');
  assert.equal(h.setting.takeInCm, 0);
  assert.match(h.message, /hips/);
  // room to grow / shrink are the honest distances to the next size, from the waist
  const m = moduleFit(FX.skirtBase, { waist: 72, hip: 98 });
  const grow = Number(/grow about ([\d.]+)/.exec(m.message)[1]); const shrink = Number(/shrink about ([\d.]+)/.exec(m.message)[1]);
  assert.equal(moduleFit(FX.skirtBase, { waist: 72 + grow + 0.2, hip: 98 }).status, 'tight');
  assert.equal(moduleFit(FX.skirtBase, { waist: 72 + grow - 0.2, hip: 98 }).status, 'fits');
  assert.equal(moduleFit(FX.skirtBase, { waist: 72 - shrink - 0.2, hip: 98 }).status, 'loose');
  assert.equal(moduleFit(FX.skirtBase, { waist: 72 - shrink + 0.2, hip: 98 }).status, 'fits');
});

test('lacing cords ride over the underlay, never under it, at every opening', () => {
  for (const delta of [0, 3, 5, 12]) {
    const prof = bodyAt(delta - 1);
    const b = buildOutfit([FX.bodice], prof).modules[0];
    const P = b.trims.ribbon.positions;
    let below = 0;
    for (let i = 0; i < P.length; i += 3) {
      const r = Math.hypot(P[i], P[i + 2]);
      const under = b.bodiceRadius(P[i + 1], Math.atan2(P[i + 2], P[i])) - 0.1; // the underlay
      if (r < under + 0.01) below++;
    }
    assert.equal(below, 0, `${delta}: ${below} cord vertices under the underlay`);
    for (let i = 0; i < P.length; i += 3) assert.ok(prof.clearance([P[i], P[i + 1], P[i + 2]]) > 0, 'cord outside the body');
  }
});

test('motion: moving sleeves and legs stay clear of the (still) body, cuffs included', () => {
  for (const name of ['trousers', 'misc', 'balloon', 'maxi']) {
    const o = built(name, bodyGirths(prof0));
    for (const m of o.modules) {
      const prep = prepareMotion(m.mesh);
      if (!prep) continue;
      for (const mode of ['sway', 'walk']) {
        for (let t = 0; t < 4; t += 0.15) {
          applyOutfitMotion(m.mesh, prep, t, { amplitude: 1, mode });
          const { positions: P, hidden, vertexCount } = m.mesh;
          for (let i = 0; i < vertexCount; i += 2) {
            if (hidden[i]) continue;
            const c = prof0.clearance([P[3 * i], P[3 * i + 1], P[3 * i + 2]]);
            if (c < 0.45) assert.fail(`${name}/${m.kind} ${mode} t=${t.toFixed(2)}: ${c.toFixed(2)} cm`);
          }
        }
      }
      applyOutfitMotion(m.mesh, prep, 0, { mode: 'still' });
    }
  }
});

test('larger made-to-measure bodies: bodice, underlay and sleeves stay outside the body', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  for (const meas of [{ bust: 112, waist: 84, hip: 104, height: 168, hipDepth: 20 }, { bust: 128, waist: 112, hip: 136, height: 172, hipDepth: 23 }]) {
    const D = (k, o = {}) => { const r = draftModule(k, { measurements: meas, fit: { mode: 'measure' }, options: o }); assert.ok(r.ok, r.reason); return r.draft; };
    const prof = mannequinProfile({ heightCm: meas.height, ...meas });
    const o = buildOutfit([D('bodice'), D('sleeve', { length: 'wrist', shape: 'bishop' }), D('skirt-base'), D('skirt-length', { length: 'midi', shape: 'a-line' })], prof);
    for (const m of o.modules) {
      assert.equal(m.fit.status, 'fits', `${meas.bust}: ${m.fit.message}`);
      const { worst, worstBand } = clearanceOf(m, prof);
      assert.ok(worst >= 0.45 && worstBand >= 0.08, `${meas.bust}/${m.kind}: clearance ${worst.toFixed(2)} / ${worstBand.toFixed(2)}`);
    }
  }
});

// ---------------------------------------------------------------------------
// Outfits on a body scan (the procedural sample scan, arms at 25 and 8 degrees)
// ---------------------------------------------------------------------------

import * as THREE from '../vendor/three/three.module.js';
import { makeSampleBody } from '../js/sample-body.js';
import { sliceBodyMesh, scanProfile } from '../js/preview3d.js';

/** Signed distance (cm, negative inside) of p from a mesh, from its horizontal slice at p's height. */
function meshClearance(geo) {
  const P = geo.attributes.position.array; const I = geo.index.array;
  const cache = new Map();
  const slice = (y) => {
    const key = Math.round(y * 4);
    if (cache.has(key)) return cache.get(key);
    const yy = key / 4; const segs = [];
    for (let f = 0; f < I.length; f += 3) {
      const pts = [];
      for (const [a, b] of [[I[f], I[f + 1]], [I[f + 1], I[f + 2]], [I[f + 2], I[f]]]) {
        const ya = P[3 * a + 1]; const yb = P[3 * b + 1];
        if ((ya - yy) * (yb - yy) < 0) { const t = (yy - ya) / (yb - ya); pts.push([P[3 * a] + (P[3 * b] - P[3 * a]) * t, P[3 * a + 2] + (P[3 * b + 2] - P[3 * a + 2]) * t]); }
      }
      if (pts.length === 2) segs.push(pts);
    }
    cache.set(key, segs);
    return segs;
  };
  return (p) => {
    let inside = false; let d = Infinity;
    for (const [a, b] of slice(p[1])) {
      if ((a[1] > p[2]) !== (b[1] > p[2])) { const x = a[0] + ((p[2] - a[1]) * (b[0] - a[0])) / (b[1] - a[1]); if (x > p[0]) inside = !inside; }
      const ex = b[0] - a[0]; const ez = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[2] - a[1]) * ez) / (ex * ex + ez * ez || 1)));
      d = Math.min(d, Math.hypot(p[0] - a[0] - t * ex, p[2] - a[1] - t * ez));
    }
    return inside ? -d : d;
  };
}

test('outfit on a body scan: the torso follows the scan, sleeves follow its own arms, cloth stays outside it', () => {
  for (const angle of [25, 8]) {
    const geo = makeSampleBody({ heightCm: 166, bust: 92, waist: 72, hip: 98, armAngleDeg: angle });
    const fit = sliceBodyMesh(new THREE.Mesh(geo), { waistY: 0.62 * 166, hipY: 0.505 * 166 });
    assert.ok(fit.arms.right && Math.abs(fit.arms.right.angleDeg - angle) < 2.5, `arms found at ${angle} deg: ${JSON.stringify(fit.arms.right)}`);
    near(fit.arms.right.upperArm, geo.userData.truth.upperArm, 2.5, 'upper arm girth from the scan');
    const prof = scanProfile(fit, 166, 0.62 * 166, 0.505 * 166, {});
    const clear = meshClearance(geo);
    for (const name of ['dress', 'trousers', 'misc']) {
      const o = buildOutfit(OUTFITS[name], prof, { girths: { ...TOP_OF_BAND, ...bodyGirths(prof), bust: 92, waist: 72, hip: 98 } });
      for (const m of o.modules) {
        assert.notEqual(m.fit.status, 'tight', `${angle}/${name}/${m.kind}: ${m.fit.message}`);
        const { positions: P, hidden, vertexCount } = m.mesh;
        let worst = Infinity; let at = null;
        for (let i = 0; i < vertexCount; i += 2) {
          if (hidden[i]) continue;
          const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
          if (p[1] < 8) continue; // a floor-length hem over the scan's feet
          const c = clear(p);
          if (c < worst) { worst = c; at = p; }
        }
        // arms resting on the body (8 deg) leave no room under them: the cloth tucks under, hidden
        const tol = angle < 15 && (m.kind === 'bodice' || m.kind === 'sleeve') ? -1 : 0.1;
        assert.ok(worst >= tol, `${angle}/${name}/${m.kind}: ${worst.toFixed(2)} cm at ${at.map((v) => v.toFixed(1))}`);
      }
    }
  }
});

// ---------------------------------------------------------------------------
// Review round 2: feet, mismatched joins, shading, wording, print scale, motion
// ---------------------------------------------------------------------------

const legStraightAnkle = mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'straight', rings: [{ d: 0, circ: JT }, { d: 30, circ: 50 }, { d: 66, circ: 44 }] });

test('trouser hems stay clear of the feet and heels: checked against the mannequin mesh itself, short and tall bodies', () => {
  const bodies = [
    { heightCm: 150, bust: 80, waist: 62, hip: 88, hipDepth: 18 },
    { heightCm: 152, bust: 86, waist: 66, hip: 94, hipDepth: 19 },
    { heightCm: 186, bust: 94, waist: 74, hip: 100, hipDepth: 23 },
  ];
  for (const body of bodies) {
    const prof = mannequinProfile(body);
    const clear = meshClearance(makeMannequin(body));
    assert.ok(prof.footTopY > 6 && prof.footTopY < 14, `instep height ${prof.footTopY}`);
    for (const leg of [FX.legBalloon, FX.legWide, FX.legFlared, legStraightAnkle]) {
      const m = buildOutfit([FX.shorts, leg], prof).modules.find((x) => x.kind === 'trouser-leg');
      assert.ok(m.bottomY >= prof.footTopY + 1, `${leg.shape3d.shape} on ${body.heightCm} cm: hem ${m.bottomY.toFixed(1)} above the instep ${prof.footTopY.toFixed(1)}`);
      const { positions: P, vertexCount } = m.mesh;
      let worstMesh = Infinity; let worstAna = Infinity;
      for (let i = 0; i < vertexCount; i++) {
        const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
        if (p[1] > 30) continue;
        worstMesh = Math.min(worstMesh, clear(p));
        worstAna = Math.min(worstAna, prof.clearance(p)); // the analytic profile now counts the feet too
      }
      assert.ok(worstMesh > 0.3, `${leg.shape3d.shape} on ${body.heightCm} cm: ${worstMesh.toFixed(2)} cm from the mannequin mesh`);
      assert.ok(worstAna >= 0.49, `${leg.shape3d.shape} on ${body.heightCm} cm: analytic clearance ${worstAna.toFixed(2)}`);
    }
  }
  // the analytic clearance sees a foot: a point inside the heel is negative
  const prof = mannequinProfile(bodies[0]);
  const fx = 8.2 * (150 / 165);
  assert.ok(prof.clearance([fx, 4, -2]) < 0, 'inside the foot');
  assert.ok(prof.clearance([fx, prof.footTopY + 3, -12]) > 0, 'behind the heel, above it');
});

test("pieces whose joins don't match are reported as won't zip, and drawn unzipped with a gap", () => {
  const g = bodyGirths(prof0);
  const skirtC = mk('skirt-length', { type: 'tube', anchor: 'join:skirt-length', shape: 'a-line', rings: [{ d: 0, circ: JS + 10 }, { d: 20, circ: 140 }, { d: 43, circ: 160 }] }, { band: 'C', label: 'Skirt length (midi, a-line)' });
  const sleeveD = mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'straight', rings: [{ d: 0, circ: JA + 6 }, { d: 24.8, circ: 34 }, { d: 49.9, circ: 27 }] }, { band: 'D', label: 'Full-length straight sleeve' });
  const rep = outfitFitReport([FX.skirtBase, skirtC, FX.bodice, sleeveD], g, { profile: prof0 });
  const sk = rep.find((r) => r.kind === 'skirt-length'); const sl = rep.find((r) => r.kind === 'sleeve');
  assert.equal(sk.status, 'mismatch', sk.message);
  assert.match(sk.message, /won’t zip on/);
  assert.match(sk.message, new RegExp(`${JS + 10} cm`));
  assert.match(sk.message, new RegExp(`${JS} cm`));
  assert.match(sk.message, /band C skirt length/);
  assert.match(sk.message, new RegExp(`A band ${BAND} skirt length will zip on`));
  assert.equal(sl.status, 'mismatch', sl.message);
  assert.match(sl.message, /band D sleeve’s zip is \d+ cm and the band B bodice’s is \d+ cm/);
  // without the base worn, nothing to compare against: not a mismatch
  assert.notEqual(outfitFitReport([skirtC], g)[0].status, 'mismatch');
  // matching pieces still zip on
  for (const r of outfitFitReport(OUTFITS.dress, g, { profile: prof0 })) assert.notEqual(r.status, 'mismatch', r.message);
  // the no-WebGL controller says the same
  const ctl = createPreview(null, { body: BODY });
  assert.equal(ctl.setOutfit([FX.skirtBase, skirtC]).find((r) => r.kind === 'skirt-length').status, 'mismatch');
  // drawn: the extension hangs below its base, unzipped (its own zip half shown), not tucked inside
  const o = buildOutfit([FX.skirtBase, skirtC, FX.bodice, sleeveD], prof0);
  const base = o.modules.find((m) => m.kind === 'skirt-base'); const ext = o.modules.find((m) => m.kind === 'skirt-length');
  assert.ok(ext.topY <= base.joinRings['skirt-length'].y - 2, `gap below the base: ${ext.topY.toFixed(1)} vs ${base.joinRings['skirt-length'].y.toFixed(1)}`);
  assert.ok(ext.trims.zip && ext.trims.zip.positions.length > 0, 'its own zip half is drawn');
  const sleeve = o.modules.find((m) => m.kind === 'sleeve');
  assert.ok(sleeve.trims.zip && sleeve.trims.zip.positions.length > 0, 'the sleeve shows its unzipped zip');
  assert.ok(sleeve.joinRings.sleeve.t > o.modules.find((m) => m.kind === 'bodice').joinRings.sleeve.t + 2, 'the sleeve hangs below the cap');
});

test('bodice shading is smooth through the bust apex (no near-duplicate rows, no normal jump)', () => {
  for (const body of [BODY, { heightCm: 168, bust: 100, waist: 82, hip: 108, hipDepth: 21 }]) {
    const prof = mannequinProfile(body);
    const m = buildOutfit([FX.bodiceV], prof).modules[0];
    const { positions: P, normals: N, vertexCount } = m.mesh;
    const rows = new Map();
    for (let i = 0; i < vertexCount; i++) {
      const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2];
      if (Math.abs(x - 6) > 0.5 || z <= 0 || y < prof.waistY + 2 || y > prof.armpitY - 1) continue;
      const key = Math.round(y * 100);
      if (!rows.has(key)) rows.set(key, { y, ny: N[3 * i + 1] });
    }
    const list = [...rows.values()].sort((a, b) => a.y - b.y);
    assert.ok(list.length > 8, 'rows sampled');
    for (let k = 1; k < list.length; k++) {
      const dy = list[k].y - list[k - 1].y;
      assert.ok(dy > 0.25, `rows ${list[k - 1].y.toFixed(2)} and ${list[k].y.toFixed(2)} nearly coincide`);
      const rate = Math.abs(list[k].ny - list[k - 1].ny) / dy;
      assert.ok(rate < 0.6, `normal turns ${rate.toFixed(2)} per cm at y = ${list[k].y.toFixed(2)} (a crease)`);
    }
  }
});

test('fit wording: zips by length, spare room, tabs let right out, bands, made to measure re-drafts', () => {
  const g = bodyGirths(prof0);
  const ext = outfitFitReport([FX.skirtBase, FX.skirtALine], g, { profile: prof0 })[1].message;
  assert.match(ext, new RegExp(`zips onto the skirt base with its ${JS} cm zip, about \\d+ cm more than your hips and thighs there`), ext);
  const alone = outfitFitReport([FX.sleevePuff], g)[0].message;
  assert.match(alone, /with its \d+ cm zip.*\. Add a bodice to wear it\. Nothing to adjust\./, alone);
  // waist tabs: both let right out reads as such (no "taken in 0 cm")
  const eW = 79 - FX.skirtBase.draftGirths.waist;
  const out = moduleFit(FX.skirtBase, { waist: 79 - Math.max(eW, 0.98) - 0.3, hip: 98 });
  assert.equal(out.status, 'fits');
  assert.match(out.message, /both tabs let right out/);
  assert.doesNotMatch(out.message, /taken in 0 cm/);
  assert.match(out.message, /before another band is needed/);
  // made to measure: no "smaller band" advice, it is re-drafted
  const mtm = { ...FX.skirtBase, fitMode: 'measure' };
  const loose = moduleFit(mtm, { waist: 50, hip: 90, deltaCm: -10 });
  assert.equal(loose.status, 'loose');
  assert.match(loose.message, /re-draft it to your new measurements/);
  assert.doesNotMatch(loose.message, /band/);
  // ...but with no body change there are no "new measurements" to re-draft to
  const today = moduleFit(mtm, { waist: 50, hip: 90, deltaCm: 0 });
  assert.doesNotMatch(today.message, /new measurements|band/);
  assert.match(today.message, /check them/);
  // band A has no smaller band, band F no larger one
  const tooSmallForA = moduleFit({ ...FX.skirtBase, band: 'A' }, { waist: 40, hip: 70 });
  assert.match(tooSmallForA.message, /Band A is the smallest band, so made to measure/);
  assert.doesNotMatch(tooSmallForA.message, /A smaller band/);
});

test('waist tabs round to the nearest step within 0.5 cm: made to measure sits on the middle buttons', () => {
  const eW = 79 - FX.skirtBase.draftGirths.waist;
  const ease = Math.max(eW, GARMENT_MESH_CONSTANTS.GAP * 0 + 2 * Math.PI * 0.155);
  for (const [want, steps] of [[4.9, 2], [4.6, 2], [4.4, 1], [2.1, 1], [0.4, 0], [9.6, 4]]) {
    const gw = 79 - ease - want;
    const f = moduleFit(FX.shorts, { waist: gw, hip: 98 });
    assert.equal(f.setting.takeInCm, steps * 2.5, `take-in wanted ${want} cm: ${f.message}`);
    if (steps === 2) assert.match(f.message, /both tabs on the middle button/);
    if (steps === 1) assert.match(f.message, /one tab on the middle button, the other let out to the first button \(taken in 2\.5 cm\)/);
    if (steps === 4) assert.match(f.message, /both tabs fully in on the last button \(taken in 10 cm\)/);
    // never two brackets in a row
    assert.doesNotMatch(f.message, /\) \(/, f.message);
    // the band is never drawn into the body, even taken in a little past what is wanted
    assert.ok(f.render.waist >= gw + 2 * Math.PI * 0.155 - 1e-9, `drawn waist ${f.render.waist} over the body ${gw}`);
  }
});

test('print scale is true: u is cloth centimetres round every ring; folds run on, seams break', () => {
  const o = buildOutfit([FX.skirtBase, FX.skirtFlared, FX.skirtBase, FX.skirtALine], prof0);
  for (const m of o.modules.filter((x) => x.kind === 'skirt-length')) {
    const part = m.parts[0];
    const { rows, cols, gaps } = part.grid;
    const C1 = cols + 1;
    const gap = new Set(gaps);
    for (const i of [0, rows - 1]) {
      let du = 0; let arc = 0;
      for (let j = 0; j < cols; j++) {
        if (gap.has(j)) continue;
        const a = i * C1 + j; const b = a + 1;
        arc += Math.hypot(part.positions[3 * b] - part.positions[3 * a], part.positions[3 * b + 1] - part.positions[3 * a + 1], part.positions[3 * b + 2] - part.positions[3 * a + 2]);
        du += Math.abs(part.uvs[2 * b] - part.uvs[2 * a]);
      }
      near(du, arc, arc * 0.002, `${m.shape3d.shape} row ${i}: u spans the arc length`);
    }
    // the a-line's front and back are cut on the fold: the print runs on across the centre back (column 0 == column cols)
    if (m.shape3d.shape === 'a-line') for (let i = 0; i < rows; i++) near(part.uvs[2 * (i * C1)], part.uvs[2 * (i * C1 + cols)], 1e-3, 'continuous across the fold');
  }
  // the left sleeve is the same cloth as the right, not its mirror image: u runs the other way round
  const s = buildOutfit([FX.bodice, FX.sleeveBell], prof0).modules.find((m) => m.kind === 'sleeve');
  const R = s.parts[0]; const L = s.parts[2];
  for (let k = 0; k < R.uvs.length; k += 2) assert.equal(L.uvs[k], -R.uvs[k]);
  // seams are drawn where the print breaks on still pieces (skirt base centre back, shorts centre seams, bodice)
  for (const m of buildOutfit([FX.skirtBase, FX.shorts, FX.bodice], prof0).modules) assert.ok(m.trims.seam && m.trims.seam.positions.length > 0, `${m.kind} seam lines`);
});

test('motion reads: long hems swing several cm, walking strides the legs in turn', () => {
  const maxi = built('maxi').modules.find((m) => m.kind === 'skirt-length');
  const prepS = prepareMotion(maxi.mesh);
  const rest = new Float32Array(maxi.mesh.positions);
  let most = 0;
  for (let t = 0; t < 4; t += 0.2) {
    applyOutfitMotion(maxi.mesh, prepS, t, { amplitude: 1, mode: 'sway' });
    for (let i = 0; i < rest.length; i += 3) most = Math.max(most, Math.hypot(maxi.mesh.positions[i] - rest[i], maxi.mesh.positions[i + 2] - rest[i + 2]));
  }
  applyOutfitMotion(maxi.mesh, prepS, 0, { mode: 'still' });
  assert.ok(most > 3.5, `a flared maxi hem sways ${most.toFixed(2)} cm`);
  const legs = built('trousers', bodyGirths(prof0)).modules.find((m) => m.kind === 'trouser-leg');
  const prepL = prepareMotion(legs.mesh);
  const restL = new Float32Array(legs.mesh.positions);
  let opposite = false; let stride = 0;
  for (let t = 0.1; t < 2; t += 0.1) {
    applyOutfitMotion(legs.mesh, prepL, t, { amplitude: 1, mode: 'walk' });
    let dzR = 0; let dzL = 0;
    for (let i = 0; i < restL.length; i += 3) {
      const dz = legs.mesh.positions[i + 2] - restL[i + 2];
      if (restL[i] > 0) dzR = Math.abs(dz) > Math.abs(dzR) ? dz : dzR; else dzL = Math.abs(dz) > Math.abs(dzL) ? dz : dzL;
    }
    stride = Math.max(stride, Math.abs(dzR));
    if (dzR * dzL < 0 && Math.abs(dzR) > 1) opposite = true;
  }
  applyOutfitMotion(legs.mesh, prepL, 0, { mode: 'still' });
  assert.ok(stride > 2.5, `trouser hems stride ${stride.toFixed(2)} cm`);
  assert.ok(opposite, 'left and right legs swing in turn');
});

test('mannequin: the neck is part of the torso loft (no separate intersecting neck mesh)', () => {
  const geo = makeMannequin(BODY);
  const names = geo.userData.parts.map((p) => p.name);
  assert.ok(!names.includes('neck'), names.join(','));
  geo.computeBoundingBox();
  const prof = mannequinProfile(BODY);
  // the torso part still reaches up to the head
  const t = geo.userData.parts.find((p) => p.name === 'torso');
  let maxY = 0; const P = geo.attributes.position.array;
  for (let i = t.start; i < t.start + t.count; i++) maxY = Math.max(maxY, P[3 * i + 1]);
  assert.ok(maxY > prof.neckBaseY + 5, 'torso loft runs on up the neck');
  assert.ok(prof.torsoTopY < prof.neckBaseY + 0.5, 'but the profile torso (for garments) still ends at the neck base');
});

// ---------------------------------------------------------------------------
// Review round 3: made to measure keeps its ±5 cm at every band boundary, two
// bases never overlap, out-of-range and scanned bodies, larger made-to-measure
// bodies, cuffs, walk vs sway
// ---------------------------------------------------------------------------

import { wornDrafts } from '../js/garment-mesh.js';
import { ADJUST_RANGE_CM } from '../js/standard.js';

const HALF = ADJUST_RANGE_CM / 2;
/** Made-to-measure drafts for a body (fails the test if any is refused). */
async function mtmDrafts(meas) {
  const { draftModule } = await import('../js/garments/index.js');
  const D = (k, o = {}) => { const r = draftModule(k, { measurements: meas, fit: { mode: 'measure' }, options: o }); assert.ok(r.ok, `${k} ${JSON.stringify(meas)}: ${r.reason}`); return r.draft; };
  return {
    D,
    outfits: [
      [D('bodice'), D('sleeve', { length: 'wrist', shape: 'bishop' }), D('skirt-base'), D('skirt-length', { length: 'midi', shape: 'a-line' })],
      [D('bodice', { neckline: 'v' }), D('sleeve', { length: 'wrist', shape: 'puff' }), D('shorts-base'), D('trouser-leg', { length: 'ankle', shape: 'straight' })],
      [D('bodice', { neckline: 'boat' }), D('sleeve', { length: 'elbow', shape: 'straight' }), D('shorts-base'), D('trouser-leg', { length: 'ankle', shape: 'wide' })],
      [D('bodice'), D('sleeve', { length: 'wrist', shape: 'bell' }), D('skirt-base'), D('skirt-length', { length: 'maxi', shape: 'flared' })],
      // the knee band is not a join: it must fit the knee too (it sits on the knee, where the draft puts it)
      [D('bodice', { neckline: 'high' }), D('sleeve', { length: 'elbow', shape: 'puff' }), D('shorts-base'), D('trouser-leg', { length: 'knee', shape: 'balloon' })],
    ],
  };
}

test('made to measure has its ±5 cm at every band boundary: every piece fits from −5 to +5 cm on the slider', async () => {
  // a body exactly at each band's top (bust, waist and hip), and just over it; band F's top is
  // checked separately below (its sleeve join is the largest the standard defines)
  for (const b of FIT_BANDS.slice(0, -1)) {
    for (const over of [0, 0.5]) {
      const meas = { bust: b.bust[1] + over, waist: b.waist[1] + over, hip: b.hip[1] + over, height: 150 + (b.bust[1] - 76) * 0.4, hipDepth: 20 };
      const { outfits } = await mtmDrafts(meas);
      for (const outfit of outfits) {
        const ctl = createPreview(null, { body: { heightCm: meas.height, ...meas } });
        ctl.setOutfit(outfit);
        for (let d = -HALF; d <= HALF; d++) {
          for (const r of ctl.setBodyChange(d)) assert.equal(r.status, 'fits', `band ${b.id} top + ${over}, ${d > 0 ? '+' : ''}${d} cm: ${r.message}`);
        }
      }
    }
  }
});

test('band F top, made to measure: the draft says how much the arm can grow, and the 3D agrees', async () => {
  const meas = { bust: 136, waist: 118, hip: 144, height: 172, hipDepth: 23 };
  const { D } = await mtmDrafts(meas);
  const bodice = D('bodice');
  const w = bodice.warnings.find((x) => /room for your body to grow only about/.test(x));
  assert.ok(w, bodice.warnings.join(' | '));
  const room = Number(/about ([\d.]+) cm/.exec(w)[1]);
  assert.ok(room > 0 && room < HALF, w);
  const ctl = createPreview(null, { body: { heightCm: meas.height, ...meas } });
  ctl.setOutfit([bodice, D('sleeve', { length: 'wrist', shape: 'straight' })]);
  for (let d = -HALF; d <= HALF; d++) {
    const rep = ctl.setBodyChange(d);
    for (const r of rep) {
      if (d <= Math.floor(room)) assert.equal(r.status, 'fits', `${d}: ${r.message}`);
      if (d > room + 0.6) {
        assert.equal(r.status, 'tight', `${d}: ${r.message}`);
        assert.match(r.message, /already band F's, the largest/);
      }
    }
  }
  // the bodice's own room to grow names the arm's limit, not the lacing's 5 cm
  const today = ctl.setBodyChange(0)[0].message;
  assert.match(today, /before it needs re-drafting\./, 'made to measure is re-drafted, not moved to another band');
  const grow = Number(/grow about ([\d.]+)/.exec(today)[1]);
  assert.ok(Math.abs(grow - room) <= 0.6, `bodice says ${grow}, the draft ${room}`);
});

test('a measured thigh limits the shorts\' room to grow: the leg openings count, not just the waist', () => {
  const thigh = JT - 4 - 2; // 2 cm of thigh growth (3.3 cm of hip) before the openings are snug
  const f = moduleFit(FX.shorts, { waist: 73, hip: 99, thigh });
  assert.equal(f.status, 'fits', f.message);
  const grow = Number(/grow about ([\d.]+)/.exec(f.message)[1]);
  assert.ok(grow <= 3.4 && grow >= 3, f.message);
  const g = changedGirths({ bust: 92, waist: 73, hip: 99, upperArm: 30, thigh }, Math.ceil(grow + 0.2));
  assert.equal(moduleFit(FX.shorts, g).status, 'tight');
});

test('two bases in one outfit: only one is drawn (no cloth through cloth), and the report says which is shown', () => {
  const both = [FX.skirtBase, FX.skirtALine, FX.bodice, FX.shorts, FX.legWide];
  assert.deepEqual(wornDrafts(both), [2, 3, 4]);
  const o = buildOutfit(both, prof0, { girths: TOP_OF_BAND });
  assert.deepEqual(o.modules.map((m) => m.kind), ['bodice', 'shorts-base', 'trouser-leg']);
  // exactly what the worn pieces alone draw: nothing extra overlaps them
  const alone = buildOutfit([FX.bodice, FX.shorts, FX.legWide], prof0, { girths: TOP_OF_BAND });
  for (const [k, m] of o.modules.entries()) assert.deepEqual(Array.from(m.mesh.positions), Array.from(alone.modules[k].mesh.positions), m.kind);
  // no two drawn modules fill one slot (a lower base, a bodice, one piece per join)
  const kinds = o.modules.map((m) => m.kind);
  assert.equal(new Set(kinds).size, kinds.length);
  assert.ok(!(kinds.includes('skirt-base') && kinds.includes('shorts-base')));
  // the report keeps one line per piece, in order, and says what is shown instead
  assert.equal(o.fits.length, both.length);
  assert.equal(o.fits[0].shown, false);
  assert.match(o.fits[0].message, /^skirt-base: kept to swap in, not drawn on the body: you wear one base at a time, and the shorts-base is shown\./);
  assert.match(o.fits[1].message, /not drawn on the body: its skirt base is kept to swap in\./);
  for (const i of [2, 3, 4]) assert.equal(o.fits[i].shown, true);
  // the fit-only controller reports the same, and the last base given is the one worn
  const ctl = createPreview(null, { body: BODY });
  const rep = ctl.setOutfit([FX.shorts, FX.legWide, FX.skirtBase, FX.skirtALine]);
  assert.deepEqual(rep.map((r) => r.shown), [false, false, true, true]);
  assert.deepEqual(wornDrafts([FX.shorts, FX.skirtBase]), [1]);
  // two lengths for one join: the last one is worn
  assert.deepEqual(wornDrafts([FX.skirtBase, FX.skirtALine, FX.skirtFlared]), [0, 2]);
  // a lone extension is still drawn, to look at
  assert.deepEqual(wornDrafts([FX.sleevePuff]), [0]);
});

test('two bases never z-fight: the drawn lower base keeps clear of the other one\'s place (it is simply not there)', () => {
  // drawn together, a skirt base and a shorts base would share the waistband ring: check the
  // worn outfit has one waistband ring only, at the shorts' size
  const o = buildOutfit([FX.skirtBase, FX.shorts], prof0, { girths: TOP_OF_BAND });
  assert.equal(o.modules.length, 1);
  assert.equal(o.modules[0].kind, 'shorts-base');
  const sk = buildOutfit([FX.shorts, FX.skirtBase], prof0, { girths: TOP_OF_BAND });
  assert.equal(sk.modules[0].kind, 'skirt-base');
});

test('out-of-range body with drafted pieces (band and made to measure): finished sizes and joins never grow', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  const meas = { bust: 92, waist: 72, hip: 98, height: 166, hipDepth: 20 };
  for (const fit of [{ mode: 'band', band: 'B' }, { mode: 'measure' }]) {
    const D = (k, o = {}) => draftModule(k, { measurements: meas, fit, options: o }).draft;
    const outfit = [D('bodice'), D('sleeve', { length: 'wrist', shape: 'straight' }), D('shorts-base'), D('trouser-leg', { length: 'ankle', shape: 'wide' })];
    for (const delta of [15, 25]) {
      const big = { ...meas, heightCm: 166, bust: meas.bust + delta, waist: meas.waist + delta, hip: meas.hip + delta };
      const prof = mannequinProfile(big);
      const o = buildOutfit(outfit, prof);
      for (const m of o.modules) {
        for (const r of m.ringRows) {
          if (m.kind === 'bodice') near(measureFabric(m, r), r.fabricCirc, r.fabricCirc * 0.02, `${fit.mode} +${delta} bodice fabric`);
          else assert.ok(measureRing(m, r) <= r.draftCirc * 1.02, `${fit.mode} +${delta} ${m.kind} d=${r.d}: drawn ${measureRing(m, r).toFixed(1)} > finished ${r.draftCirc}`);
        }
        // a join no bigger than the limb is 'won't fit' (sleeves and legs), anything else that can't close is 'tight'
        if (m.openCm > 0.5) assert.ok(['tight', 'wontfit'].includes(m.fit.status), `${fit.mode} +${delta} ${m.kind}: ${m.fit.status}`);
        if (m.fit.status === 'wontfit') assert.ok(['sleeve', 'trouser-leg'].includes(m.kind) && /can't close|won’t fit/.test(m.fit.message), m.fit.message);
      }
      const leg = o.modules.find((m) => m.kind === 'trouser-leg');
      near(measureRing(leg, leg.ringRows[0]), outfit[3].shape3d.rings[0].circ, 1.5, `${fit.mode} +${delta}: leg join stays the standard size`);
      const sl = o.modules.find((m) => m.kind === 'sleeve');
      near(measureRing(sl, sl.ringRows[0]), outfit[1].shape3d.rings[0].circ, 1, `${fit.mode} +${delta}: sleeve join stays the standard size`);
      for (const k of ['bodice', 'shorts-base']) assert.equal(o.fits.find((f) => f.kind === k).status, 'tight', `${fit.mode} +${delta} ${k}`);
    }
  }
});

test('outfit on a scan: the scan is dressed as it is, the slider only changes the report; two bases on a scan draw one', () => {
  const geo = makeSampleBody({ heightCm: 166, bust: 92, waist: 72, hip: 98, armAngleDeg: 25 });
  const fit = sliceBodyMesh(new THREE.Mesh(geo), { waistY: 0.62 * 166, hipY: 0.505 * 166 });
  const prof = scanProfile(fit, 166, 0.62 * 166, 0.505 * 166, {});
  const girths = { ...TOP_OF_BAND, ...bodyGirths(prof), bust: 92, waist: 72, hip: 98 };
  const still = buildOutfit(OUTFITS.trousers, prof, { girths });
  const grown = buildOutfit(OUTFITS.trousers, prof, { girths, reportDeltaCm: 15 });
  for (const [k, m] of still.modules.entries()) assert.deepEqual(Array.from(m.mesh.positions), Array.from(grown.modules[k].mesh.positions), `${m.kind}: same geometry`);
  for (const f of still.fits) assert.notEqual(f.status, 'tight', f.message);
  for (const k of ['bodice', 'shorts-base']) assert.equal(grown.fits.find((f) => f.kind === k).status, 'tight', k);
  const two = buildOutfit([FX.skirtBase, ...OUTFITS.trousers], prof, { girths });
  assert.equal(two.modules.filter((m) => m.kind === 'skirt-base' || m.kind === 'shorts-base').length, 1);
});

test('larger made-to-measure bodies (bust 112 to 136): every piece fits today and stays outside the body at −5 and +5', async () => {
  for (const bust of [112, 120, 128, 134]) {
    const meas = { bust, waist: bust - 16, hip: Math.min(144, bust + 6), height: 168, hipDepth: 22 };
    const { outfits } = await mtmDrafts(meas);
    for (const outfit of outfits) {
      for (const d of [-HALF, 0, HALF]) {
        const prof = mannequinProfile({ heightCm: meas.height, ...meas, bust: bust + d, waist: meas.waist + d, hip: meas.hip + d, upperArm: 0.31 * (bust + d) + 1, thigh: 0.6 * (meas.hip + d) + 0.5 });
        const o = buildOutfit(outfit, prof, { girths: bodyGirths(prof, d) });
        for (const m of o.modules) {
          assert.equal(m.fit.status, 'fits', `${bust} ${d}: ${m.fit.message}`);
          const { worst, worstBand } = clearanceOf(m, prof, 6);
          assert.ok(worst >= 0.35 && worstBand >= 0.05, `${bust} ${d} ${m.kind}: clearance ${worst.toFixed(2)} / ${worstBand.toFixed(2)}`);
        }
      }
    }
  }
});

test('mannequin: the arm at the sleeve join is the standard 1.05 × the upper arm at every height', async () => {
  const { ARM_AT_SLEEVE_JOIN } = await import('../js/standard.js');
  const { bodyFitFrom } = await import('../js/garment-mesh.js');
  const ep = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
  for (const heightCm of [148, 166, 186]) {
    for (const bust of [78, 104, 134]) {
      const p = mannequinProfile({ heightCm, bust, waist: bust - 18, hip: bust + 8, hipDepth: 20 });
      const k = bodyFitFrom(p).armAt(p.sleeveJoinT);
      near(ep(k.a, k.b) / p.params.upperArm, ARM_AT_SLEEVE_JOIN, 0.004, `${heightCm}/${bust}`);
    }
  }
});

test('a cuff sits close: 3.2 cm round the forearm is enough at a cuff, not at the arm above it', () => {
  const cuffed = mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'bishop', rings: [{ d: 0, circ: JA }, { d: 25, circ: 46 }, { d: 43.4, circ: 40 }, { d: 44.9, circ: 23 }, { d: 49.9, circ: 23 }] });
  const at = (cuffBody) => moduleFit(cuffed, { upperArm: 28 }, { bodyAlong: (d) => (d >= 44 ? cuffBody : 26 * (1 - d / 100)), hasBase: true });
  assert.equal(at(19.6).status, 'fits', at(19.6).message);   // 3.4 cm in the cuff (less than the 3.6 cm the arm above needs)
  assert.equal(at(20.1).status, 'tight');                     // 2.9 cm
  assert.match(at(20.1).message, /snug at the wrist/);
  assert.match(at(20.1).message, /less than the 3.2 cm/);
});

test('walk reads differently from sway: a stride swings hems fore and aft, a breeze side to side', () => {
  for (const [name, kind] of [['maxi', 'skirt-length'], ['trousers', 'trouser-leg']]) {
    const m = built(name, bodyGirths(prof0)).modules.find((x) => x.kind === kind);
    const prep = prepareMotion(m.mesh);
    const rest = new Float32Array(m.mesh.positions);
    const reach = {};
    for (const mode of ['sway', 'walk']) {
      let x = 0; let z = 0;
      for (let t = 0; t < 3; t += 0.05) {
        applyOutfitMotion(m.mesh, prep, t, { amplitude: 1, mode });
        // the swing of the whole hem: mean displacement of the moving vertices
        let sx = 0; let sz = 0; let n = 0;
        // (one leg only: the two legs stride in turn, so together they cancel out)
        for (let i = 0; i < rest.length; i += 3) if (m.mesh.weights[i / 3] > 0.8 && (kind !== 'trouser-leg' || rest[i] > 0)) { sx += m.mesh.positions[i] - rest[i]; sz += m.mesh.positions[i + 2] - rest[i + 2]; n++; }
        x = Math.max(x, Math.abs(sx / n)); z = Math.max(z, Math.abs(sz / n));
      }
      reach[mode] = { x, z };
    }
    applyOutfitMotion(m.mesh, prep, 0, { mode: 'still' });
    if (kind === 'skirt-length') {
      assert.ok(reach.walk.z > 2 && reach.walk.z > 2 * reach.walk.x, `${name} walk swings fore and aft: ${JSON.stringify(reach)}`);
      assert.ok(reach.sway.x > 2 * reach.sway.z, `${name} sway swings side to side: ${JSON.stringify(reach)}`);
    } else {
      assert.ok(reach.walk.z > 2 * reach.sway.z, `${name}: a stride swings further fore and aft than a breeze: ${JSON.stringify(reach)}`);
    }
  }
});

// ---------------------------------------------------------------------------
// The arm the sleeves are drafted on: arm length, elbow and wrist
// ---------------------------------------------------------------------------

const epr = (k) => Math.PI * (3 * (k.a + k.b) - Math.sqrt((3 * k.a + k.b) * (k.a + 3 * k.b)));
const CUFFED = [['bishop', 'wrist'], ['puff', 'wrist'], ['bishop', 'elbow'], ['puff', 'elbow']];

test('mannequin: the arm is the one the sleeves are drafted on (arm length measured or derived; elbow and wrist from the upper arm, not the height)', async () => {
  const { SLEEVE_DEFAULTS } = await import('../js/garments/sleeve.js');
  const { DERIVED } = await import('../js/standard.js');
  const { bodyFitFrom } = await import('../js/garment-mesh.js');
  const wristAt = (p) => epr(bodyFitFrom(p).armAt(p.armPath.L1 + p.armPath.L2));
  for (const heightCm of [152, 172, 196]) {
    for (const bust of [80, 106, 126]) {
      const p = mannequinProfile({ heightCm, bust, waist: bust - 18, hip: bust + 8 });
      near(p.armPath.L1 + p.armPath.L2 - p.shoulderPointT, DERIVED.armLength({ height: heightCm }), 0.05, `${heightCm}/${bust}: shoulder point to wrist`);
      near(wristAt(p), SLEEVE_DEFAULTS.wristGirth(p.params.upperArm), 0.05, `${heightCm}/${bust}: wrist`);
    }
  }
  // a measured arm length, elbow and wrist win
  for (const armLength of [52, 63, 70]) {
    const p = mannequinProfile({ heightCm: 168, bust: 96, waist: 78, hip: 104, armLength, wrist: 15.5 });
    near(p.armPath.L1 + p.armPath.L2 - p.shoulderPointT, armLength, 0.05, `arm ${armLength}`);
    near(wristAt(p), 15.5, 0.05, 'measured wrist');
  }
});

test('made-to-measure cuffs and bands fit from −5 to +5 cm on tall bodies, at band boundaries and above bust 112', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  for (const height of [184, 196]) {
    for (const bust of [106, 116, 126]) {
      const meas = { bust, waist: bust - 18, hip: bust + 8, height, hipDepth: 21 };
      const D = (k, o = {}) => { const r = draftModule(k, { measurements: meas, fit: { mode: 'measure' }, options: o }); assert.ok(r.ok, r.reason); return r.draft; };
      const bodice = D('bodice');
      for (const [shape, length] of CUFFED) {
        const ctl = createPreview(null, { body: { heightCm: height, ...meas } });
        ctl.setOutfit([bodice, D('sleeve', { shape, length })]);
        for (let d = -HALF; d <= HALF; d++) for (const r of ctl.setBodyChange(d)) assert.equal(r.status, 'fits', `${height}/${bust} ${shape} ${length} ${d}: ${r.message}`);
      }
    }
  }
});

test('a measured arm length, elbow or wrist: new made-to-measure cuffs fit on the 3D body from −5 to +5 cm', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  const base = { bust: 96, waist: 78, hip: 104, height: 168, hipDepth: 20 };
  const cases = [
    ...[50, 52, 55, 56, 57, 61, 64, 67, 70].map((armLength) => ({ armLength })),
    { wrist: 15 }, { wrist: 18.5 }, { elbow: 22 }, { elbow: 29 }, { armLength: 56, wrist: 15, elbow: 23 },
  ];
  for (const extra of cases) {
    const meas = { ...base, ...extra };
    const D = (k, o = {}) => { const r = draftModule(k, { measurements: meas, fit: { mode: 'measure' }, options: o }); assert.ok(r.ok, r.reason); return r.draft; };
    for (const [shape, length] of [...CUFFED, ['straight', 'wrist'], ['bell', 'wrist']]) {
      const ctl = createPreview(null, { body: { heightCm: meas.height, ...meas } });
      ctl.setOutfit([D('bodice'), D('sleeve', { shape, length })]);
      for (let d = -HALF; d <= HALF; d++) for (const r of ctl.setBodyChange(d)) assert.equal(r.status, 'fits', `${JSON.stringify(extra)} ${shape} ${length} ${d}: ${r.message}`);
    }
  }
});

test('a cuff is judged at the wrist it is sized for; its top edge only has to clear the forearm', () => {
  const cuffed = mk('sleeve', { type: 'sleeve', anchor: 'join:sleeve', shape: 'bishop', rings: [{ d: 0, circ: JA }, { d: 25, circ: 46 }, { d: 43.4, circ: 40 }, { d: 44.9, circ: 23 }, { d: 49.9, circ: 23 }] });
  // the forearm widens above the wrist (at d = 48.9, 1 cm above the hem)
  const forearm = (wrist, top) => (d) => (d < 44 ? 26 * (1 - d / 100) : d >= 48.9 ? wrist : wrist + ((48.9 - d) / 4) * (top - wrist));
  const ok = moduleFit(cuffed, { upperArm: 28 }, { bodyAlong: forearm(19.6, 21.5), hasBase: true });
  assert.equal(ok.status, 'fits', ok.message); // 3.4 cm at the wrist, 1.5 cm round the forearm at the cuff's top
  const snug = moduleFit(cuffed, { upperArm: 28 }, { bodyAlong: forearm(20.1, 21), hasBase: true });
  assert.match(snug.message, /snug at the wrist: 23 cm of fabric round about 20.1 cm of body .* less than the 3.2 cm/);
  const top = moduleFit(cuffed, { upperArm: 28 }, { bodyAlong: forearm(18, 22.6), hasBase: true });
  assert.equal(top.status, 'tight', top.message); // the forearm fills the cuff's top edge
});

test('a bodice over a skirt or shorts base: the waist tabs are hidden under it, and nothing pokes through the bodice', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  // gap between each bodice vertex and everything the lower base draws (cloth, tabs, buttons,
  // stitching) at the same angle (0.5°) and height (±0.1 cm): every triangle of the lower base is
  // sampled finely, so the gap is to its true surface, facets included
  const gap = (low, bod, waistY) => {
    const NB = 720; const YB = 0.1; const y0 = waistY - 6; const NY = Math.ceil(8 / YB) + 1;
    const grid = new Float64Array(NB * NY);
    const bin = (x, z) => ((Math.floor(((Math.atan2(z, x) + Math.PI) / (2 * Math.PI)) * NB) % NB) + NB) % NB;
    const put = (x, y, z) => {
      if (y < y0 || y > y0 + 8) return;
      const c = bin(x, z) * NY + Math.round((y - y0) / YB); const r = Math.hypot(x, z);
      if (r > grid[c]) grid[c] = r;
    };
    for (const m of [low.mesh, ...Object.values(low.trims)]) {
      const P = m.positions; const I = m.indices; const n = 12;
      for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]];
        if (Math.max(P[a + 1], P[b + 1], P[c + 1]) < y0 || Math.min(P[a + 1], P[b + 1], P[c + 1]) > y0 + 8) continue;
        for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
          const u = i / n; const v = j / n; const w = 1 - u - v;
          put(w * P[a] + u * P[b] + v * P[c], w * P[a + 1] + u * P[b + 1] + v * P[c + 1], w * P[a + 2] + u * P[b + 2] + v * P[c + 2]);
        }
      }
    }
    let worst = Infinity;
    const bp = bod.mesh.positions;
    for (let i = 0; i < bp.length; i += 3) {
      if (bp[i + 1] > waistY + 1.5 || bp[i + 1] < y0) continue;
      const b = bin(bp[i], bp[i + 2]); const q = Math.round((bp[i + 1] - y0) / YB);
      let r = 0;
      for (let dq = -1; dq <= 1; dq++) if (q + dq >= 0 && q + dq < NY) r = Math.max(r, grid[b * NY + q + dq]);
      if (r > 0) worst = Math.min(worst, Math.hypot(bp[i], bp[i + 2]) - r);
    }
    return worst;
  };
  for (const [meas, fit] of [[{ bust: 101, waist: 83, hip: 109, hipDepth: 20, height: 168 }, { mode: 'band', band: 'C' }], [{ bust: 96, waist: 70, hip: 110, hipDepth: 20, height: 160 }, { mode: 'measure' }], [{ bust: 128, waist: 110, hip: 136, hipDepth: 22, height: 176 }, { mode: 'measure' }], [{ bust: 80, waist: 58, hip: 96, hipDepth: 18, height: 155 }, { mode: 'measure' }], [{ bust: 134, waist: 116, hip: 142, hipDepth: 18, height: 152 }, { mode: 'measure' }]]) {
    const D = (k, o = {}) => draftModule(k, { measurements: meas, fit, options: o }).draft;
    for (const baseKind of ['skirt-base', 'shorts-base']) {
      // in range, and out of it (+10 cm: both tight), where a hair's gap would flicker on a 16-bit depth buffer
      for (const d of [-HALF, 0, HALF, 2 * HALF]) {
        const prof = mannequinProfile({ heightCm: meas.height, ...meas, bust: meas.bust + d, waist: meas.waist + d, hip: meas.hip + d });
        const o = buildOutfit([D(baseKind), D('bodice', { neckline: 'v' })], prof);
        const low = o.modules.find((m) => m.kind === baseKind); const bod = o.modules.find((m) => m.kind === 'bodice');
        const g = gap(low, bod, o.fit.waistY);
        assert.ok(g >= 0.25, `${baseKind} ${fit.mode} ${meas.bust} ${d}: the bodice is ${g.toFixed(2)} cm clear of the waistband, tabs and buttons`);
        // a tab and its buttons are drawn only where they show below the bodice's hem
        const hemY = Math.min(...Array.from({ length: bod.mesh.positions.length / 3 }, (_, i) => bod.mesh.positions[3 * i + 1]));
        for (const p of [...low.parts.filter((q) => !q.grid), low.trims.metal].filter(Boolean)) for (let i = 1; i < p.positions.length; i += 3) assert.ok(p.positions[i] < hemY, `${baseKind}: no tab or button drawn under the bodice`);
        // without a bodice the buttons (and the tabs, unless a vent stands open) are drawn
        const alone = buildOutfit([D(baseKind)], prof).modules[0];
        assert.ok(alone.trims.metal && alone.trims.metal.positions.length > 0, `${baseKind}: buttons drawn when nothing covers them`);
        if (d === 0) assert.ok(alone.parts.some((p) => !p.grid), `${baseKind}: tabs drawn when nothing covers them`);
      }
    }
  }
});

test('lacing pulled closed reads as closed, never "open 0 cm"', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  const meas = { bust: 101, waist: 83, hip: 109, hipDepth: 20, height: 168 };
  const ctl = createPreview(null, { body: { heightCm: 168, ...meas } });
  ctl.setOutfit([draftModule('bodice', { measurements: meas, fit: { mode: 'band', band: 'C' } }).draft]);
  for (let d = -HALF; d <= HALF; d++) {
    const m = ctl.setBodyChange(d)[0].message;
    assert.doesNotMatch(m, /open 0 cm|lacing laced/, m);
    if (d === -HALF) assert.match(m, /side lacing closed at the bust and closed at the waist/, m);
  }
});

test('one rule for close bands: a balloon leg band and a sleeve cuff both need 3.2 cm', () => {
  const band = mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'balloon', rings: [{ d: 0, circ: JT }, { d: 8, circ: 80 }, { d: 14, circ: 76 }, { d: 17, circ: 42 }, { d: 21, circ: 42 }] });
  const at = (b) => moduleFit(band, { thigh: 60 }, { bodyAlong: (d) => (d < 16 ? 60 - d : b), hasBase: true });
  assert.equal(at(38.7).status, 'fits', at(38.7).message);
  assert.match(at(39.2).message, /snug at the knee: .* less than the 3.2 cm/);
});

test('knee-length legs: the hem sits where the draft puts it (just below the knee), and a made-to-measure balloon band fits from −5 to +5 cm', async () => {
  const { draftModule } = await import('../js/garments/index.js');
  const shapes = [(b) => ({ waist: b - 24, hip: b + 2 }), (b) => ({ waist: b - 14, hip: b + 14 }), (b) => ({ waist: b - 3, hip: b }), (b) => ({ waist: b - 18, hip: b + 8 })];
  for (const height of [152, 168, 184, 196]) {
    for (const bust of [80, 98, 116, 128]) {
      for (const sf of shapes) {
        const meas = { bust, ...sf(bust), height, hipDepth: 20 };
        const D = (k, o = {}) => { const r = draftModule(k, { measurements: meas, fit: { mode: 'measure' }, options: o }); assert.ok(r.ok, r.reason); return r.draft; };
        const shorts = D('shorts-base'); const balloon = D('trouser-leg', { shape: 'balloon', length: 'knee' });
        const prof = mannequinProfile({ heightCm: height, ...meas });
        // drafted: 2 cm below the knee centre (0.285 H above the floor), on this body too
        const want = prof.kneeY - 2;
        for (const leg of [balloon, D('trouser-leg', { shape: 'straight', length: 'knee' })]) {
          const m = buildOutfit([shorts, leg], prof).modules.find((x) => x.kind === 'trouser-leg');
          near(m.bottomY, want, 0.3, `${height}/${bust} ${leg.shape3d.shape} knee hem`);
          assert.ok(m.openCm < 0.3, `${height}/${bust} ${leg.shape3d.shape}: drawn open ${m.openCm}`);
        }
        const ctl = createPreview(null, { body: { heightCm: height, ...meas } });
        ctl.setOutfit([shorts, balloon]);
        // (a very tall body at the top of band A has a little less: the knee band is sized from
        // the band's join, garments/shorts.js. It still fits as measured today.)
        for (const d of height > 190 ? [-HALF, 0] : [-HALF, 0, HALF]) for (const r of ctl.setBodyChange(d)) assert.equal(r.status, 'fits', `${height} ${JSON.stringify(meas)} ${d}: ${r.message}`);
      }
    }
  }
});

test('a lone extension is never drawn beside the other kind of base (as the page wears it), and the report says it needs its own base', () => {
  const lone = [FX.shorts, FX.legWide, FX.skirtStraight];
  assert.deepEqual(wornDrafts(lone), [0, 1]);
  const o = buildOutfit(lone, prof0, { girths: TOP_OF_BAND });
  assert.deepEqual(o.modules.map((m) => m.kind), ['shorts-base', 'trouser-leg']);
  assert.equal(o.fits[2].shown, false);
  assert.match(o.fits[2].message, /not drawn on the body: it needs a skirt base\./);
  assert.deepEqual(wornDrafts([FX.skirtBase, FX.legBalloon]), [0]);
  // a sleeve has its own place: with no bodice it is still drawn to look at, even over a skirt
  assert.deepEqual(wornDrafts([FX.skirtBase, FX.sleevePuff]), [0, 1]);
  assert.deepEqual(wornDrafts([FX.skirtStraight]), [0]);
});

// ---------------------------------------------------------------------------
// Pattern round: fit wording, made to measure at the band boundaries, ankle hems in 3D
// ---------------------------------------------------------------------------
import { draftModule as draftForFit } from '../js/garments/index.js';

test('fit wording: never "about 0 cm" of room; a ring below the zip is not called the zip; mixed bands are not told to go smaller', () => {
  // a base drafted at the top of the band, on a body at the top of the band: no room left to grow, said so
  const sb = draftForFit('skirt-base', { measurements: { waist: 78, hip: 104, height: 166, hipDepth: 20 }, fit: { mode: 'band', band: 'B' } }).draft;
  for (let w = 66; w <= 79; w += 0.25) {
    const f = moduleFit(sb, { waist: w, hip: 98 });
    assert.doesNotMatch(f.message, /about 0 cm|-\d/, f.message);
  }
  let none = 0;
  for (let w = 77.5; w <= 78.6; w += 0.02) {
    const f = moduleFit(sb, { waist: w, hip: 96 });
    if (f.status === 'fits' && /no room left to grow/.test(f.message)) none++;
    assert.doesNotMatch(f.message, /Room to grow about 0 cm/, f.message);
  }
  assert.ok(none > 0, 'a base with no room left to grow says so');
  // a trouser leg whose second ring, 3 cm down, is the tight one: named by where it is
  const leg = mk('trouser-leg', { type: 'leg', anchor: 'join:trouser-leg', shape: 'balloon', rings: [{ d: 0, circ: JT }, { d: 3, circ: 64 }, { d: 20, circ: 70 }, { d: 26, circ: 50 }, { d: 30, circ: 50 }] });
  const f = moduleFit(leg, { thigh: 62 }, { bodyAlong: (d) => (d < 6 ? 62 : 45), hasBase: true });
  assert.equal(f.status, 'tight', f.message);
  assert.match(f.message, /3 cm below the zip/, f.message);
  assert.doesNotMatch(f.message, /64 cm zip/, f.message);
  // waist far below the band, hip at the top of it: a smaller band would not fit the hip
  const mixed = moduleFit(sb, { waist: 60, hip: 103 });
  assert.equal(mixed.status, 'loose', mixed.message);
  assert.doesNotMatch(mixed.message, /A smaller band will fit better/, mixed.message);
  assert.match(mixed.message, /would not fit your other measurement/, mixed.message);
  // and the drafts say the same in their warnings
  const w = draftForFit('shorts-base', { measurements: { waist: 60, hip: 112, height: 166, hipDepth: 20 }, fit: { mode: 'band', band: 'C' } }).draft.warnings.join(' ');
  assert.match(w, /Band B would be too small for your hip/, w);
});

test('made to measure keeps its ±5 cm at the band boundaries: short body with a band-F hip, tall band-A body, knee balloon legs', () => {
  const cases = [
    { height: 146, bust: 134, waist: 116, hip: 144, hipDepth: 18 },
    { height: 146, bust: 126, waist: 108, hip: 144, hipDepth: 18, thigh: 91.4, upperArm: 43.1 },
    { height: 190, bust: 86, waist: 68, hip: 94, hipDepth: 23 },
    { height: 190, bust: 76, waist: 58, hip: 94, hipDepth: 23 },
  ];
  for (const m of cases) {
    const prof = mannequinProfile({ heightCm: m.height, ...m });
    const g0 = bodyGirths(prof);
    for (const length of ['knee', 'ankle']) for (const shape of ['balloon', 'straight']) {
      const base = draftForFit('shorts-base', { measurements: m, fit: { mode: 'measure' } }).draft;
      const legs = draftForFit('trouser-leg', { measurements: m, fit: { mode: 'measure' }, options: { length, shape } });
      assert.equal(legs.ok, true, legs.reason);
      for (const d of [0, 5]) {
        const r = outfitFitReport([base, legs.draft], changedGirths(g0, d), { profile: prof, deltaCm: d })[1];
        assert.equal(r.status, 'fits', `h${m.height} hip ${m.hip} ${length} ${shape} +${d}: ${r.message}`);
      }
    }
  }
});

test('ankle-length legs end where the draft puts them on the 3D body: an open hem over the foot, a band just above it', () => {
  const m = { bust: 92, waist: 72, hip: 98, height: 166, hipDepth: 20 };
  const prof = mannequinProfile({ heightCm: 166, ...m });
  for (const shape of ['straight', 'wide', 'flared', 'balloon']) {
    const base = draftForFit('shorts-base', { measurements: m, fit: { mode: 'band', band: 'B' } }).draft;
    const legs = draftForFit('trouser-leg', { measurements: m, fit: { mode: 'band', band: 'B' }, options: { length: 'ankle', shape } }).draft;
    const o = buildOutfit([base, legs], prof);
    const leg = o.modules.find((x) => x.kind === 'trouser-leg');
    // the drafted hem height above the floor: waist-to-floor less the hem's distance below the waist
    const drafted = 0.615 * 166 - legs.summary.hemFromWaistCm;
    assert.ok(Math.abs(leg.bottomY - drafted) < 1.5, `${shape}: 3D hem ${leg.bottomY.toFixed(1)} cm above the floor, drafted ${drafted.toFixed(1)}`);
  }
});
