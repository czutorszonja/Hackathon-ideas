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
