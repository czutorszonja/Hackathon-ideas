// node --test studio/tests/measure-scan.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../vendor/three/three.module.js';
import { SCAN_TIPS, SEAT_ALLOWANCE_CM, SCAN_LIMB_LIMITS, loadScanFile, normalizeScan, measureBody, measureScanFile } from '../js/measure-scan.js';
import { makeSampleBody, geometryToOBJ, fuseBody } from '../js/sample-body.js';
import { BODY_LIMITS } from '../js/garments/common.js';

const SAMPLE_URL = new URL('../samples/sample-body.obj', import.meta.url);
const TRUTH = { bust: 90, waist: 70, hip: 96, height: 165 };

const fileFrom = (name, data) => ({
  name,
  arrayBuffer: async () => {
    if (typeof data === 'string') return new TextEncoder().encode(data).buffer;
    if (data instanceof ArrayBuffer) return data;
    return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  },
});
const sampleFile = () => fileFrom('sample-body.obj', readFileSync(SAMPLE_URL));

function transformed(geometry, matrix) {
  const g = geometry.clone();
  g.applyMatrix4(matrix);
  return g;
}

function toAsciiSTL(geometry) {
  const p = geometry.attributes.position.array, idx = geometry.index.array;
  const out = ['solid body'];
  const f = (i) => `${p[i * 3]} ${p[i * 3 + 1]} ${p[i * 3 + 2]}`;
  for (let t = 0; t < idx.length; t += 3) {
    out.push(' facet normal 0 0 0', '  outer loop', `   vertex ${f(idx[t])}`, `   vertex ${f(idx[t + 1])}`, `   vertex ${f(idx[t + 2])}`, '  endloop', ' endfacet');
  }
  out.push('endsolid body');
  return out.join('\n');
}

// Minimal GLB writer (positions + indices), with a dangling texture/material
// reference to check that the loader strips textures it doesn't need.
function toGLB(geometry, scale = 0.01) {
  const pos = new Float32Array(geometry.attributes.position.array.length);
  for (let i = 0; i < pos.length; i++) pos[i] = geometry.attributes.position.array[i] * scale;
  const idx = Uint32Array.from(geometry.index.array);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < pos.length; i++) { min[i % 3] = Math.min(min[i % 3], pos[i]); max[i % 3] = Math.max(max[i % 3], pos[i]); }
  const bin = new Uint8Array(pos.byteLength + idx.byteLength);
  bin.set(new Uint8Array(pos.buffer), 0); bin.set(new Uint8Array(idx.buffer), pos.byteLength);
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, translation: [0.3, 0, -0.2] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }],
    textures: [{ source: 0 }], images: [{ uri: 'missing-texture.jpg' }],
    buffers: [{ byteLength: bin.byteLength }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: pos.byteLength }, { buffer: 0, byteOffset: pos.byteLength, byteLength: idx.byteLength }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: pos.length / 3, type: 'VEC3', min, max },
      { bufferView: 1, componentType: 5125, count: idx.length, type: 'SCALAR' },
    ],
  };
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jl = Math.ceil(enc.length / 4) * 4, bl = Math.ceil(bin.length / 4) * 4;
  const out = new Uint8Array(12 + 8 + jl + 8 + bl);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true); out.set(enc, 20); out.fill(0x20, 20 + enc.length, 20 + jl);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004e4942, true); out.set(bin, 28 + jl);
  return out.buffer;
}

function cubeOBJ(size) {
  const g = new THREE.BoxGeometry(size, size, size);
  return geometryToOBJ(g);
}

function assertGirths(m, truth, tol = 1, label = '') {
  for (const k of ['bust', 'waist', 'hip']) {
    assert.ok(Math.abs(m[k] - truth[k]) <= tol, `${label} ${k}: measured ${m[k]} vs ${truth[k]}`);
  }
}

function footForward(mesh) {
  // toes should point to +Z in the normalized frame
  const p = mesh.geometry.attributes.position.array;
  let zMax = -Infinity, zMin = Infinity;
  for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 3) { zMax = Math.max(zMax, p[i + 2]); zMin = Math.min(zMin, p[i + 2]); }
  return zMax > -zMin;
}

// ---------------------------------------------------------------------------

test('SCAN_TIPS is a list of short strings', () => {
  assert.ok(Array.isArray(SCAN_TIPS) && SCAN_TIPS.length >= 5);
  for (const t of SCAN_TIPS) assert.ok(typeof t === 'string' && t.length < 120);
});

test('generator truth matches the requested values', () => {
  const g = makeSampleBody();
  assert.deepEqual([g.userData.truth.bust, g.userData.truth.waist, g.userData.truth.hip], [90, 70, 96]);
  const tris = g.index.count / 3;
  assert.ok(tris > 20000 && tris < 40000, `triangle count ${tris}`);
});

test('sample OBJ measures to the generator values (±1 cm)', async () => {
  const loaded = await loadScanFile(sampleFile());
  assert.equal(loaded.ok, true, loaded.reason);
  assert.ok(loaded.object.isObject3D);
  const norm = normalizeScan(loaded.object);
  assert.equal(norm.ok, true, norm.reason);
  assert.equal(norm.scaleSource, 'assumed-metres');
  assert.equal(norm.scaleApplied, 100);
  assert.ok(Math.abs(norm.heightCm - 165) < 0.1);
  const bb = new THREE.Box3().setFromBufferAttribute(norm.mesh.geometry.attributes.position);
  assert.ok(Math.abs(bb.min.y) < 1e-6 && Math.abs(bb.max.y - 165) < 0.1, 'feet at 0, head at 165');
  assert.ok(footForward(norm.mesh), 'facing +Z');
  const m = measureBody(norm.mesh);
  assert.equal(m.ok, true, m.reason);
  assertGirths(m.measurements, TRUTH, 1, 'sample');
  assert.equal(m.measurements.height, 165);
  assert.equal(m.confidence, 'good', m.notes.join(' | '));
  for (const k of ['bust', 'waist', 'hip']) {
    assert.ok(m.slices[k].loop.length > 20 && Number.isFinite(m.slices[k].y));
    for (const v of Object.values(m.measurements)) assert.equal(v * 2, Math.round(v * 2), 'rounded to 0.5');
  }
  const mm = m.measurements;
  assert.ok(mm.bust > 0 && mm.waistHeight > mm.hipHeight && mm.hipHeight > mm.kneeHeight);
  assert.ok(Math.abs(mm.waistHeight - 0.62 * 165) < 2.5, `waist height ${mm.waistHeight}`);
  assert.ok(Math.abs(mm.hipHeight - 0.505 * 165) < 2.5, `hip height ${mm.hipHeight}`);
  assert.ok(Math.abs(mm.kneeHeight - 0.285 * 165) < 2.5, `knee height ${mm.kneeHeight}`);
  assert.equal(mm.hipDepth, mm.waistHeight - mm.hipHeight);
  assert.equal(mm.skirtLength, mm.waistHeight - mm.kneeHeight);
});

test('measureScanFile convenience returns everything and is deterministic', async () => {
  const a = await measureScanFile(sampleFile());
  const b = await measureScanFile(sampleFile());
  assert.equal(a.ok, true, a.reason);
  assert.ok(a.mesh.isMesh && Array.isArray(a.warnings) && Array.isArray(a.notes));
  assert.deepEqual(a.measurements, b.measurements);
  assert.deepEqual(a.slices, b.slices);
});

test('Z-up, metres, rotated and offset variant gives the same results', async () => {
  const g = makeSampleBody();
  const m4 = new THREE.Matrix4()
    .makeTranslation(1.3, -0.4, 2.0)
    .multiply(new THREE.Matrix4().makeScale(0.01, 0.01, 0.01))
    .multiply(new THREE.Matrix4().makeRotationZ(THREE.MathUtils.degToRad(30))) // turned about the vertical
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)); // Y-up -> Z-up
  const obj = geometryToOBJ(transformed(g, m4), { decimals: 5 });
  const r = await measureScanFile(fileFrom('zup.obj', obj));
  assert.equal(r.ok, true, r.reason);
  assertGirths(r.measurements, TRUTH, 1, 'z-up');
  const ref = await measureScanFile(sampleFile());
  for (const k of ['bust', 'waist', 'hip', 'height']) assert.ok(Math.abs(r.measurements[k] - ref.measurements[k]) <= 0.5, k);
  assert.ok(footForward(r.mesh), 'facing +Z after normalization');
});

test('upside-down, back-to-front STL in centimetres is fixed up', async () => {
  const g = transformed(makeSampleBody(), new THREE.Matrix4().makeRotationX(Math.PI)); // head down, facing -Z
  const r = await measureScanFile(fileFrom('flipped.stl', toAsciiSTL(g)));
  assert.equal(r.ok, true, r.reason);
  assertGirths(r.measurements, TRUTH, 1, 'flipped');
  assert.ok(footForward(r.mesh), 'facing +Z');
  const lo = loadScanFile; // keep reference to avoid lint noise
  assert.ok(lo);
});

test('GLB path works (textures stripped, node transform applied)', async () => {
  const r = await measureScanFile(fileFrom('scan.glb', toGLB(makeSampleBody())));
  assert.equal(r.ok, true, r.reason);
  assertGirths(r.measurements, TRUTH, 1, 'glb');
});

test('heightCm override rescales the girths proportionally', async () => {
  const loaded = await loadScanFile(sampleFile());
  const norm = normalizeScan(loaded.object, { heightCm: 170 });
  assert.equal(norm.ok, true, norm.reason);
  assert.equal(norm.scaleSource, 'height');
  assert.ok(Math.abs(norm.heightCm - 170) < 0.01);
  const m = measureBody(norm.mesh);
  assert.equal(m.ok, true, m.reason);
  const f = 170 / 165;
  assertGirths(m.measurements, { bust: 90 * f, waist: 70 * f, hip: 96 * f }, 1, 'rescaled');
  assert.equal(m.measurements.height, 170);
});

test('arms down (touching the torso) is flagged with a bust note', async () => {
  const g = makeSampleBody({ armAngleDeg: 3 });
  const r = await measureScanFile(fileFrom('arms-down.obj', geometryToOBJ(g, { scale: 0.01 })));
  assert.equal(r.ok, true, r.reason);
  assert.ok(['poor', 'check'].includes(r.confidence), r.confidence);
  assert.ok(r.notes.some((n) => /bust/i.test(n) && /arm/i.test(n)), r.notes.join(' | '));
});

test('a different body is measured correctly too', async () => {
  const opts = { heightCm: 178, bust: 104, waist: 88, hip: 108 };
  const g = makeSampleBody(opts);
  const r = await measureScanFile(fileFrom('other.obj', geometryToOBJ(g, { scale: 0.01, decimals: 5 })));
  assert.equal(r.ok, true, r.reason);
  assertGirths(r.measurements, opts, 1, 'other');
});

test('a cube is refused with a reason (no throw)', async () => {
  for (const [size, h] of [[1, undefined], [1.7, undefined], [1.7, 165], [170, undefined]]) {
    const r = await measureScanFile(fileFrom('cube.obj', cubeOBJ(size)), { heightCm: h });
    assert.equal(r.ok, false, `cube ${size}`);
    assert.ok(typeof r.reason === 'string' && r.reason.length > 10);
  }
});

test('a tall thin box is refused by the measuring step', async () => {
  const g = new THREE.BoxGeometry(0.3, 1.7, 0.2);
  const r = await measureScanFile(fileFrom('pillar.obj', geometryToOBJ(g)));
  assert.equal(r.ok, false);
  assert.ok(r.reason.length > 10);
});

test('empty, unsupported, broken and point-cloud files refuse without throwing', async () => {
  const cases = [
    fileFrom('empty.obj', ''),
    fileFrom('empty.glb', new ArrayBuffer(0)),
    fileFrom('scan.fbx', 'xxx'),
    fileFrom('notes.txt', 'hello'),
    fileFrom('scan.zip', 'PK'),
    fileFrom('noext', 'v 0 0 0'),
    fileFrom('broken.glb', 'this is not a glb'),
    fileFrom('broken.stl', new Uint8Array([1, 2, 3, 4, 5]).buffer),
    fileFrom('points.obj', 'v 0 0 0\nv 1 0 0\nv 0 1 0\n'),
    fileFrom('cloud.ply', 'ply\nformat ascii 1.0\nelement vertex 3\nproperty float x\nproperty float y\nproperty float z\nend_header\n0 0 0\n1 0 0\n0 1 0\n'),
    null,
    {},
  ];
  for (const f of cases) {
    const r = await measureScanFile(f);
    assert.equal(r.ok, false, f && f.name);
    assert.ok(typeof r.reason === 'string' && r.reason.length > 5, f && f.name);
  }
  const empty = await loadScanFile(fileFrom('empty.obj', ''));
  assert.match(empty.reason, /empty/i);
  const unsupported = await loadScanFile(fileFrom('scan.fbx', 'xxx'));
  assert.match(unsupported.reason, /GLB|glb/);
});

test('bad arguments to normalizeScan / measureBody refuse without throwing', () => {
  assert.equal(normalizeScan(null).ok, false);
  assert.equal(normalizeScan(new THREE.Group()).ok, false);
  assert.equal(normalizeScan(new THREE.Mesh(new THREE.BoxGeometry(1, 2, 0.3)), { heightCm: 20 }).ok, false);
  assert.equal(measureBody(null).ok, false);
  assert.equal(measureBody(new THREE.Mesh(new THREE.BufferGeometry())).ok, false);
  const r = measureBody(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1)));
  assert.equal(r.ok, false);
});

// ---------------------------------------------------------------------------
// Figures for the bodice, sleeve and trouser modules

const NEW_FIGS = ['upperArm', 'thigh', 'shoulder', 'backLength', 'armLength', 'bodyRise'];

function assertNewFigures(m, truth, tol = 1.5, label = '', keys = NEW_FIGS) {
  for (const k of keys) {
    assert.ok(Number.isFinite(m[k]), `${label} ${k} missing (${m[k]})`);
    assert.ok(Math.abs(m[k] - truth[k]) <= tol, `${label} ${k}: measured ${m[k]} vs ${truth[k].toFixed(2)}`);
  }
}

test('generator truth carries the new figures, in plausible human ranges', () => {
  const t = makeSampleBody().userData.truth;
  const ranges = { upperArm: [22, 40], thigh: [40, 75], shoulder: [10, 18], backLength: [33, 45], armLength: [50, 65], bodyRise: [22, 32] };
  for (const [k, [lo, hi]] of Object.entries(ranges)) assert.ok(t[k] > lo && t[k] < hi, `${k} ${t[k]}`);
  // the upperArm option calibrates the biceps girth exactly
  assert.ok(Math.abs(makeSampleBody({ upperArm: 32 }).userData.truth.upperArm - 32) < 0.01);
});

test('sample OBJ: upper arm, thigh, shoulder, back length, arm length and body rise (±1.5 cm)', async () => {
  const truth = makeSampleBody().userData.truth;
  const r = await measureScanFile(sampleFile());
  assert.equal(r.ok, true, r.reason);
  const m = r.measurements;
  assertNewFigures(m, truth, 1.5, 'sample');
  assert.equal(r.confidence, 'good', r.notes.join(' | '));
  assert.equal(m.bodyRise, m.waistHeight - m.crotchHeight + 1.5);
  assert.ok(Math.abs(m.crotchHeight - truth.crotchHeight) <= 1, `crotch ${m.crotchHeight}`);
  // loops for the new figures are returned for display
  assert.ok(r.slices.upperArm.loop.length > 12 && r.slices.upperArm.normal.length === 3);
  assert.ok(r.slices.thigh.loop.length > 12 && Math.abs(r.slices.thigh.y - (m.crotchHeight - 5)) < 0.6);
  assert.ok(r.landmarks.shoulderPoints.length === 2 && r.landmarks.neckPoints.length === 2);
  // the neck and shoulder points land near the generator's landmarks
  const L = truth.landmarks;
  const sp = r.landmarks.shoulderPoints.find((p) => p[0] > 0), np = r.landmarks.neckPoints.find((p) => p[0] > 0);
  assert.ok(Math.hypot(sp[0] - L.shoulderPoint[0], sp[1] - L.shoulderPoint[1]) < 1.5, `shoulder point ${sp}`);
  assert.ok(Math.hypot(np[0] - L.neckPoint[0], np[1] - L.neckPoint[1]) < 1.5, `neck point ${np}`);
});

test('new figures hold for a taller, fuller body, thicker arms and other arm angles', async () => {
  for (const opts of [
    { heightCm: 178, bust: 104, waist: 88, hip: 108 },
    { upperArm: 32 },
    { armAngleDeg: 35 },
    { armAngleDeg: 18 },
  ]) {
    const g = makeSampleBody(opts);
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    assertNewFigures(r.measurements, g.userData.truth, 1.5, JSON.stringify(opts));
  }
});

test('new figures scale with the heightCm override', async () => {
  const loaded = await loadScanFile(sampleFile());
  const norm = normalizeScan(loaded.object, { heightCm: 180 });
  const m = measureBody(norm.mesh).measurements;
  const t = makeSampleBody().userData.truth, f = 180 / 165;
  const scaled = Object.fromEntries(NEW_FIGS.map((k) => [k, k === 'bodyRise' ? (t.bodyRise - 1.5) * f + 1.5 : t[k] * f]));
  assertNewFigures(m, scaled, 1.5, 'h180');
});

test('arms touching the body: upper-arm note, figures still reported or null (never NaN)', async () => {
  const g = makeSampleBody({ armAngleDeg: 3 });
  const r = await measureScanFile(fileFrom('arms-down.obj', geometryToOBJ(g, { scale: 0.01 })));
  assert.equal(r.ok, true, r.reason);
  assert.ok(r.notes.some((n) => /upper-arm/i.test(n) && /touch/i.test(n)), r.notes.join(' | '));
  for (const k of NEW_FIGS) assert.ok(r.measurements[k] === null || Number.isFinite(r.measurements[k]), k);
  // figures that don't depend on the arms being clear are still right
  assertNewFigures(r.measurements, g.userData.truth, 1.5, 'arms-down', ['thigh', 'backLength', 'bodyRise', 'armLength']);
});

test('a body without arms: arm figures are null with a note, the rest still measures', () => {
  const g2 = makeSampleBody({ arms: false });
  const r = measureBody(new THREE.Mesh(g2));
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.measurements.upperArm, null);
  assert.equal(r.measurements.armLength, null);
  assert.ok(r.notes.some((n) => /arms/i.test(n)), r.notes.join(' | '));
  assertGirths(r.measurements, TRUTH, 1, 'armless');
  assert.ok(Number.isFinite(r.measurements.thigh) && Number.isFinite(r.measurements.bodyRise));
});

// ---------------------------------------------------------------------------
// Checks that don't rely on the generator's truth values

test('shoulder and arm length agree with the Fit Standard and Aldrich, not just the generator', async () => {
  const { DERIVED } = await import('../js/standard.js');
  const r = await measureScanFile(sampleFile());
  const m = r.measurements;
  // Fit Standard estimate (0.0115 x bust + 11 = 12.0) and Aldrich size 12 (12.25)
  assert.ok(Math.abs(m.shoulder - DERIVED.shoulder(m)) <= 1.5, `shoulder ${m.shoulder} vs standard ${DERIVED.shoulder(m)}`);
  assert.ok(Math.abs(m.shoulder - 12.25) <= 1.5, `shoulder ${m.shoulder} vs Aldrich 12.25`);
  assert.ok(Math.abs(m.armLength - DERIVED.armLength(m)) <= 2, `arm length ${m.armLength} vs standard ${DERIVED.armLength(m)}`);
  // the two shoulder points sit a woman's shoulder width apart (~34-39 cm), not
  // out on the deltoids (~42 cm and more)
  const [a, b] = r.landmarks.shoulderPoints;
  const width = Math.abs(a[0] - b[0]);
  assert.ok(width > 33 && width < 39.5, `shoulder width ${width}`);
  // and the generator's own acromion truth agrees with the references too
  const t = makeSampleBody().userData.truth;
  assert.ok(Math.abs(t.shoulder - 12.25) <= 1, `truth shoulder ${t.shoulder}`);
});

test('shoulder point is the bony tip for every arm angle and arm thickness', () => {
  for (const opts of [{ armAngleDeg: 12 }, { armAngleDeg: 45 }, { upperArm: 38 }, { upperArm: 24 }]) {
    const g = makeSampleBody(opts);
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    assert.ok(Math.abs(r.measurements.shoulder - g.userData.truth.shoulder) <= 1, `${JSON.stringify(opts)} shoulder ${r.measurements.shoulder} vs ${g.userData.truth.shoulder.toFixed(2)}`);
    const sp = r.landmarks.shoulderPoints.find((p) => p[0] > 0), L = g.userData.truth.landmarks.shoulderPoint;
    assert.ok(Math.hypot(sp[0] - L[0], sp[1] - L[1]) < 1.5, `${JSON.stringify(opts)} shoulder point ${sp}`);
  }
});

function hipShift(geometry, dx) {
  // pelvis and legs pushed sideways below the waist (weight on one leg)
  const g = geometry.clone();
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) p[i] += dx * Math.min(1, Math.max(0, (100 - p[i + 1]) / 25));
  return g;
}

test('leaning to one side or standing on one leg keeps body rise and thigh, with a note', () => {
  const base = makeSampleBody();
  const t = base.userData.truth;
  const LEAN = /lean|weight on one leg/i;
  for (const [label, g, expectNote] of [
    ['lean 1deg', transformed(base, new THREE.Matrix4().makeRotationZ((1 * Math.PI) / 180)), false],
    ['lean 3deg', transformed(base, new THREE.Matrix4().makeRotationZ((3 * Math.PI) / 180)), true],
    ['lean -2deg', transformed(base, new THREE.Matrix4().makeRotationZ((-2 * Math.PI) / 180)), true],
    ['hip shift 4 cm', hipShift(base, 4), true],
  ]) {
    const n = normalizeScan(new THREE.Mesh(g));
    assert.equal(n.ok, true, n.reason);
    const r = measureBody(n.mesh);
    assert.equal(r.ok, true, r.reason);
    assertNewFigures(r.measurements, t, 1.5, label, ['thigh', 'bodyRise']);
    assertGirths(r.measurements, TRUTH, 1, label);
    if (expectNote) assert.ok(r.notes.some((x) => LEAN.test(x)), `${label}: ${r.notes.join(' | ')}`);
  }
});

test('legs pressed together: no crotch, so body rise, crotch height and thigh are null with a note', () => {
  const g = makeSampleBody();
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1];
    if (Math.abs(p[i]) > 30 || y > 77.5 || y < 1) continue;
    p[i] -= Math.sign(p[i]) * 6 * Math.min(1, (77.5 - y) / 4); // legs overlap below the crotch
  }
  const r = measureBody(new THREE.Mesh(g));
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.measurements.bodyRise, null);
  assert.equal(r.measurements.crotchHeight, null);
  assert.equal(r.measurements.thigh, null);
  assert.ok(r.notes.some((n) => /gap between your legs/i.test(n) && /body rise/i.test(n)), r.notes.join(' | '));
  assertGirths(r.measurements, TRUTH, 1, 'legs together');
});

test('the upper-arm loop can be placed in 3D from centre, u and w', async () => {
  const r = await measureScanFile(sampleFile());
  const s = r.slices.upperArm;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const v of [s.u, s.w]) {
    assert.ok(Math.abs(Math.hypot(...v) - 1) < 0.01);
    assert.ok(Math.abs(dot(v, s.normal)) < 0.01);
  }
  assert.ok(Math.abs(dot(s.u, s.w)) < 0.01);
  // the 3D points ring the arm: about the biceps radius from the centre, out at the side
  const pts = s.loop.map(([a, b]) => [0, 1, 2].map((i) => s.centre[i] + a * s.u[i] + b * s.w[i]));
  const rMean = pts.reduce((acc, q) => acc + Math.hypot(q[0] - s.centre[0], q[1] - s.centre[1], q[2] - s.centre[2]), 0) / pts.length;
  assert.ok(Math.abs(2 * Math.PI * rMean - r.measurements.upperArm) < 2, `ring radius ${rMean}`);
  assert.ok(pts.every((q) => Math.abs(q[0]) > 15), 'loop sits out on the arm');
});

// ---------------------------------------------------------------------------
// Wide arms, per-figure confidence, fuller bodies (review round 2)

test('wide A-pose and T-pose: shoulder and arm length are right or null with a note, never a wrong guess', () => {
  for (const armAngleDeg of [49, 50, 51, 60, 80, 90]) {
    const g = makeSampleBody({ armAngleDeg });
    const t = g.userData.truth;
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    const m = r.measurements, label = `arms ${armAngleDeg}`;
    for (const k of NEW_FIGS) assert.ok(m[k] === null || Number.isFinite(m[k]), `${label} ${k}`);
    // a figure that is reported must be right (the old bug: shoulder 40-88 cm,
    // arm length 29 cm, upper arm 23.5 cm, all 'good')
    for (const k of ['shoulder', 'armLength', 'upperArm']) {
      if (m[k] !== null) assert.ok(Math.abs(m[k] - t[k]) <= 1.5, `${label} ${k}: ${m[k]} vs ${t[k].toFixed(1)}`);
    }
    for (const k of ['shoulder', 'armLength', 'upperArm']) {
      if (m[k] === null) {
        assert.equal(r.figureConfidence[k], 'missing', `${label} ${k}`);
        assert.ok(r.notes.some((n) => (r.noteFigures[n] || []).includes(k)), `${label}: no note names ${k}: ${r.notes.join(' | ')}`);
      }
    }
    // the neck point doesn't need the shoulder tip: back length survives
    assert.ok(Math.abs(m.backLength - t.backLength) <= 1.5, `${label} backLength ${m.backLength}`);
    // the skirt figures and their confidence are unaffected by the arms
    assertGirths(m, TRUTH, 1, label);
    assert.equal(r.confidence, 'good', `${label}: ${r.notes.join(' | ')}`);
  }
  // 49-51 degrees still read the biceps (cut square to the arm)
  const m50 = measureBody(new THREE.Mesh(makeSampleBody({ armAngleDeg: 50 }))).measurements;
  assert.equal(m50.shoulder, null);
  assert.ok(Number.isFinite(m50.upperArm));
});

test('a wide A-pose on a bigger body does not report a shoulder at the elbow', () => {
  const g = makeSampleBody({ armAngleDeg: 50, heightCm: 178, bust: 104, waist: 88, hip: 108 });
  const r = measureBody(new THREE.Mesh(g));
  const m = r.measurements, t = g.userData.truth;
  assert.ok(m.shoulder === null || Math.abs(m.shoulder - t.shoulder) <= 1.5, `shoulder ${m.shoulder}`);
  assert.ok(m.armLength === null || Math.abs(m.armLength - t.armLength) <= 1.5, `armLength ${m.armLength}`);
  for (const p of r.landmarks.shoulderPoints || []) assert.ok(Math.abs(p[0]) < 25, `shoulder point x ${p[0]}`);
});

test('per-figure confidence: limb notes name their figures and leave the skirt confidence alone', () => {
  const armless = measureBody(new THREE.Mesh(makeSampleBody({ arms: false })));
  assert.equal(armless.confidence, 'good', armless.notes.join(' | '));
  assert.equal(armless.figureConfidence.upperArm, 'missing');
  assert.equal(armless.figureConfidence.armLength, 'missing');
  for (const k of ['bust', 'waist', 'hip', 'hipDepth', 'skirtLength', 'height']) assert.equal(armless.figureConfidence[k], 'good', k);
  assert.equal(armless.figureConfidence.thigh, 'good');
  const armNote = armless.notes.find((n) => /follow your arms/i.test(n));
  assert.ok(armNote, armless.notes.join(' | '));
  assert.deepEqual(armless.noteFigures[armNote].sort(), ['armLength', 'upperArm']);
  // every note is mapped to at least one figure
  for (const n of armless.notes) assert.ok(Array.isArray(armless.noteFigures[n]) && armless.noteFigures[n].length, n);

  // arms down: upper arm is flagged, thigh is not
  const down = measureBody(new THREE.Mesh(makeSampleBody({ armAngleDeg: 3 })));
  assert.ok(['check', 'poor'].includes(down.figureConfidence.upperArm), down.figureConfidence.upperArm);
  assert.equal(down.figureConfidence.thigh, 'good');
  assert.ok(['check', 'poor'].includes(down.limbConfidence));

  // the default body is good everywhere
  const ok = measureBody(new THREE.Mesh(makeSampleBody()));
  assert.equal(ok.limbConfidence, 'good');
  for (const v of Object.values(ok.figureConfidence)) assert.equal(v, 'good');
});

test('fuller bodies: the arm hangs clear of the bust and the upper arm reads right', () => {
  for (const opts of [{ heightCm: 168, bust: 120, waist: 105, hip: 128 }, { heightCm: 168, bust: 130, waist: 115, hip: 138 }]) {
    const g = makeSampleBody(opts);
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    assertNewFigures(r.measurements, g.userData.truth, 1.5, JSON.stringify(opts));
    assert.equal(r.figureConfidence.upperArm, 'good', r.notes.join(' | '));
  }
});

test('an arm hanging ~1 cm off the side at bust level is not reported as touching', () => {
  for (const opts of [{ heightCm: 172, bust: 80, waist: 60, hip: 86 }, { heightCm: 178, bust: 104, waist: 88, hip: 108 }]) {
    const r = measureBody(new THREE.Mesh(makeSampleBody(opts)));
    assert.ok(!r.notes.some((n) => /bust level/i.test(n)), `${JSON.stringify(opts)}: ${r.notes.join(' | ')}`);
    assert.equal(r.confidence, 'good', r.notes.join(' | '));
  }
});

test('the generator uses the scanner’s seat allowance for body rise', () => {
  const t = makeSampleBody().userData.truth;
  assert.ok(Math.abs(t.bodyRise - (t.waistHeight - t.crotchHeight + SEAT_ALLOWANCE_CM)) < 1e-9);
});

test('measureScanFile passes the per-figure confidence through', async () => {
  const r = await measureScanFile(sampleFile());
  assert.equal(r.limbConfidence, 'good');
  assert.equal(r.figureConfidence.shoulder, 'good');
  assert.equal(typeof r.noteFigures, 'object');
});

// ---------------------------------------------------------------------------
// Single-surface scans (review round 3). A phone scan is one closed surface:
// where an arm touches the side, or a hand the hip, the surfaces join. The
// generator's parts pass through each other instead, so fuseBody rebuilds the
// body as one surface for these tests.

const fusedCache = new Map();
function fused(opts = {}) {
  const key = JSON.stringify(opts);
  if (!fusedCache.has(key)) {
    const g = fuseBody(makeSampleBody(opts));
    fusedCache.set(key, { g, t: g.userData.truth, r: measureBody(new THREE.Mesh(g)) });
  }
  return fusedCache.get(key);
}
const FIGS = ['bust', 'waist', 'hip', ...NEW_FIGS];
// a figure that is off by more than 2 cm must not be marked 'good'
function assertNoHiddenErrors(r, t, label) {
  for (const k of FIGS) {
    const v = r.measurements[k];
    if (v === null || r.figureConfidence[k] !== 'good') continue;
    assert.ok(Math.abs(v - t[k]) <= 2, `${label}: ${k} ${v} vs ${t[k].toFixed(1)} is marked good. Notes: ${r.notes.join(' | ')}`);
  }
}
const noteFor = (r, k, re) => r.notes.find((n) => re.test(n) && (r.noteFigures[n] || []).includes(k));

test('fuseBody makes one closed surface and keeps the truth values', () => {
  const src = makeSampleBody({ armAngleDeg: 3 });
  const g = fuseBody(src);
  assert.deepEqual(g.userData.truth, src.userData.truth);
  const I = g.index.array, nV = g.attributes.position.count;
  const edges = new Map();
  for (let i = 0; i < I.length; i += 3) for (let e = 0; e < 3; e++) {
    const a = I[i + e], b = I[i + (e + 1) % 3], key = Math.min(a, b) * nV + Math.max(a, b);
    edges.set(key, (edges.get(key) || 0) + 1);
  }
  for (const c of edges.values()) assert.equal(c % 2, 0, 'no open edges');
  const parent = Int32Array.from({ length: nV }, (_, i) => i);
  const root = (x) => { while (parent[x] !== x) x = parent[x] = parent[parent[x]]; return x; };
  for (let i = 0; i < I.length; i += 3) { parent[root(I[i])] = root(I[i + 1]); parent[root(I[i + 1])] = root(I[i + 2]); }
  const roots = new Set();
  for (let i = 0; i < nV; i++) roots.add(root(i));
  assert.equal(roots.size, 1, 'one piece: arms and legs joined to the body');
});

test('single-surface scan of the default body measures like the separate parts', () => {
  const { t, r } = fused();
  assert.equal(r.ok, true, r.reason);
  assertGirths(r.measurements, TRUTH, 1, 'fused');
  assertNewFigures(r.measurements, t, 1.5, 'fused');
  assert.equal(r.confidence, 'good', r.notes.join(' | '));
  assert.equal(r.limbConfidence, 'good', r.notes.join(' | '));
  // and through normalizeScan, as an uploaded file goes
  const n = normalizeScan(new THREE.Mesh(fused().g));
  assert.equal(n.ok, true, n.reason);
  assertGirths(measureBody(n.mesh).measurements, TRUTH, 1, 'fused, normalized');
});

test('arms merging under the armpits: the bust is not read small, and is marked check', () => {
  for (const opts of [{ armAngleDeg: 12 }, { armAngleDeg: 12, heightCm: 178, bust: 104, waist: 88, hip: 108 }]) {
    const { t, r } = fused(opts);
    const label = JSON.stringify(opts);
    assert.equal(r.ok, true, r.reason);
    // before: 85 for a 90 bust and 99.5 for 104, both marked good
    assert.ok(Math.abs(r.measurements.bust - t.bust) <= 1, `${label} bust ${r.measurements.bust} vs ${t.bust}`);
    assert.equal(r.figureConfidence.bust, 'check', `${label}: ${r.notes.join(' | ')}`);
    assert.ok(noteFor(r, 'bust', /arms join your sides/i), `${label}: ${r.notes.join(' | ')}`);
    // the bust loop shown on the page is the trunk with the arms cut off
    assert.ok(r.slices.bust.loop.every(([x]) => Math.abs(x) < 17.5 * t.height / 165), `${label}: bust loop reaches out to the arms`);
    assertNoHiddenErrors(r, t, label);
  }
});

test('arms down on a single surface: no short arm length, and no bust or hip marked good', () => {
  for (const opts of [{ armAngleDeg: 3 }, { armAngleDeg: 3, heightCm: 168, bust: 120, waist: 105, hip: 128 }]) {
    const { t, r } = fused(opts);
    const label = JSON.stringify(opts);
    assert.equal(r.ok, true, r.reason);
    // before: arm length 36 cm (truth 59.8) marked good; the hand merges into
    // the hip, so the arm can't be followed to the wrist
    assert.equal(r.measurements.armLength, null, `${label} armLength ${r.measurements.armLength}`);
    assert.equal(r.figureConfidence.armLength, 'missing');
    assert.ok(noteFor(r, 'armLength', /arm length/i), `${label}: ${r.notes.join(' | ')}`);
    // before: a 120 bust read 131.5 and was marked good on the fuller body
    assert.equal(r.confidence, 'poor', `${label}: ${r.notes.join(' | ')}`);
    assert.ok(r.notes.some((n) => /bust/i.test(n) && /arm/i.test(n)), `${label}: ${r.notes.join(' | ')}`);
    assertNoHiddenErrors(r, t, label);
  }
});

test('an arm length that does not fit the height is left out with a note', () => {
  for (const armLengthScale of [0.8, 1.25]) {
    const g = makeSampleBody({ armLengthScale });
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    assert.equal(r.measurements.armLength, null, `scale ${armLengthScale}: ${r.measurements.armLength} (truth ${g.userData.truth.armLength.toFixed(1)})`);
    assert.equal(r.figureConfidence.armLength, 'missing');
    assert.ok(noteFor(r, 'armLength', /not a usual arm length for your height/i), r.notes.join(' | '));
    // the other figures are untouched
    assertNewFigures(r.measurements, g.userData.truth, 1.5, `scale ${armLengthScale}`, ['upperArm', 'thigh', 'shoulder', 'backLength', 'bodyRise']);
  }
});

test('scan limb figures stay inside the ranges the studio accepts', () => {
  for (const [k, lim] of Object.entries(SCAN_LIMB_LIMITS)) assert.deepEqual(lim, BODY_LIMITS[k], k);
  assert.deepEqual(Object.keys(SCAN_LIMB_LIMITS).sort(), [...NEW_FIGS].sort());
  // a short body's back length (about 30 cm) is below the 32 cm the page takes
  const g = makeSampleBody({ heightCm: 130, bust: 76, waist: 58, hip: 84 });
  const r = measureBody(new THREE.Mesh(g));
  assert.equal(r.ok, true, r.reason);
  assert.ok(g.userData.truth.backLength < BODY_LIMITS.backLength[0]);
  assert.equal(r.measurements.backLength, null);
  assert.equal(r.figureConfidence.backLength, 'missing');
  assert.ok(noteFor(r, 'backLength', /32–55 cm/), r.notes.join(' | '));
  for (const opts of [{ heightCm: 130, bust: 76, waist: 58, hip: 84 }, { heightCm: 210, bust: 110, waist: 90, hip: 115 }, { armAngleDeg: 3 }]) {
    const m = measureBody(new THREE.Mesh(makeSampleBody(opts))).measurements;
    for (const k of NEW_FIGS) {
      if (m[k] === null) continue;
      const [lo, hi] = BODY_LIMITS[k];
      assert.ok(m[k] >= lo && m[k] <= hi, `${JSON.stringify(opts)} ${k} ${m[k]} outside ${lo}-${hi}`);
    }
  }
});

// ---------------------------------------------------------------------------
// Single-surface scans, review round 4: touching thighs, hands on the hips,
// one-sided poses, and arms that touch the side for a short way.

const H185 = { heightCm: 185, bust: 96, waist: 80, hip: 98 };

test('touching inner thighs: body rise and thigh are not read deep and small, and are marked check', () => {
  // the generator's legs touch for ~6 cm under the crotch on this body (and
  // on the short one at some arm angles); fused, they make one pinched loop
  // there, so the gap between the legs opens lower down
  for (const opts of [{ ...H185, armAngleDeg: 5 }, { ...H185, armAngleDeg: 15 }, { ...H185, armAngleDeg: 25 }, { heightCm: 155, bust: 79, waist: 60, hip: 86, armAngleDeg: 12 }]) {
    const { t, r } = fused(opts);
    const label = JSON.stringify(opts);
    assert.equal(r.ok, true, r.reason);
    // before: body rise 35.5-37 for 29.4 and thigh 55-56.5 for 59.8, both good
    assertNewFigures(r.measurements, t, 1.5, label, ['bodyRise', 'thigh']);
    assert.ok(Math.abs(r.measurements.crotchHeight - t.crotchHeight) <= 1.5, `${label} crotch ${r.measurements.crotchHeight} vs ${t.crotchHeight.toFixed(1)}`);
    for (const k of ['bodyRise', 'thigh']) {
      assert.equal(r.figureConfidence[k], 'check', `${label} ${k}: ${r.notes.join(' | ')}`);
      assert.ok(noteFor(r, k, /inner thighs touch/i), `${label}: ${r.notes.join(' | ')}`);
    }
    assert.ok(!r.notes.some((n) => /hands seem to touch your thighs/i.test(n)), `${label}: ${r.notes.join(' | ')}`);
    assertNoHiddenErrors(r, t, label);
  }
  // the same bodies as separate parts, and the default fused body (whose
  // crotch only fuses for a centimetre), get no thigh note
  for (const r of [measureBody(new THREE.Mesh(makeSampleBody(H185))), fused().r]) {
    assert.ok(!r.notes.some((n) => /inner thighs/i.test(n)), r.notes.join(' | '));
    assert.equal(r.figureConfidence.bodyRise, 'good');
  }
});

test('hands resting on the hips or waist of a single surface: the hip and waist get a note', () => {
  // before: hip 107.5 for 96 (and waist 123 for 105) with no hip or waist note
  for (const [opts, figs] of [[{ armAngleDeg: 3 }, ['hip']], [{ armAngleDeg: 3, heightCm: 168, bust: 120, waist: 105, hip: 128 }, ['hip', 'waist']]]) {
    const { t, r } = fused(opts);
    const label = JSON.stringify(opts);
    for (const k of figs) {
      assert.ok(r.measurements[k] > t[k] + 4, `${label} ${k} ${r.measurements[k]} (the hand is in the loop)`);
      assert.equal(r.figureConfidence[k], 'poor', `${label} ${k}`);
      assert.ok(noteFor(r, k, k === 'hip' ? /hands seem to touch your hips/i : /touch your body at waist level/i), `${label} ${k}: ${r.notes.join(' | ')}`);
    }
    assertNoHiddenErrors(r, t, label);
  }
  // arms clear of the body: no hip or waist note
  const clear = fused().r;
  assert.ok(!clear.notes.some((n) => /hips|waist level/i.test(n)), clear.notes.join(' | '));
});

test('a note about the bust leaves the other skirt figures good', () => {
  const { r } = fused({ armAngleDeg: 12 });
  assert.equal(r.figureConfidence.bust, 'check');
  for (const k of ['height', 'waist', 'hip', 'hipDepth', 'skirtLength']) assert.equal(r.figureConfidence[k], 'good', `${k}: ${r.notes.join(' | ')}`);
  assert.equal(r.confidence, 'check');
  assert.deepEqual(r.noteFigures[noteFor(r, 'bust', /arms join your sides/i)], ['bust']);
});

test('arms down on a single surface: no note about a missing upper-arm figure, and a plain arm length note', () => {
  const { r } = fused({ armAngleDeg: 3 });
  assert.equal(r.measurements.upperArm, null);
  assert.ok(!r.notes.some((n) => /upper-arm figure may be off/i.test(n)), r.notes.join(' | '));
  // the trail can end at a hand on the hip or at a scan cut off at the wrists
  assert.ok(noteFor(r, 'armLength', /couldn’t follow your arms down to your hands/i), r.notes.join(' | '));
});

test('one arm joining under the armpit: only that side is cut off the bust', () => {
  const src = makeSampleBody({ armAngleDeg: 35, armAngleDegRight: 12 });
  assert.equal(src.userData.truth.armAngleDeg, 35);
  const g = fuseBody(src);
  // widen the trunk 0.8 cm on the clear (left) side from 0.70 H up, as a back
  // or a high bust can; the cut must not clip it off
  const p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1];
    if (x > 8 && x <= 17.5 && y < 0.8 * 165) p[i] = x + 0.8 * Math.min(1, Math.max(0, (y - 0.7 * 165) / 2)) * Math.min(1, (x - 8) / 6);
  }
  const r = measureBody(new THREE.Mesh(g));
  assert.equal(r.ok, true, r.reason);
  assert.ok(noteFor(r, 'bust', /arms join your sides/i), r.notes.join(' | '));
  const y = r.slices.bust.y;
  let trunkLeft = -Infinity; // the trunk's own left edge at the bust level
  const I = g.index.array;
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = I[t + e] * 3, b = I[t + (e + 1) % 3] * 3;
    if ((p[a + 1] - y) * (p[b + 1] - y) >= 0) continue;
    const x = p[a] + ((y - p[a + 1]) / (p[b + 1] - p[a + 1])) * (p[b] - p[a]);
    if (x > 0 && x < 17.5) trunkLeft = Math.max(trunkLeft, x);
  }
  const xs = r.slices.bust.loop.map(([x]) => x);
  assert.ok(Math.abs(Math.max(...xs) - trunkLeft) < 0.25, `clear side cut: loop reaches ${Math.max(...xs)}, trunk ${trunkLeft.toFixed(2)}`);
  assert.ok(Math.min(...xs) > -16, `joined side not cut: ${Math.min(...xs)}`);
  assert.ok(Math.abs(r.measurements.bust - 91) <= 1, `bust ${r.measurements.bust}`);
});

test('an arm that touches the side for a short way is followed past it', () => {
  // before: a full bust at 25 degrees lost both arms ("We couldn't follow your arms")
  const { t, r } = fused({ heightCm: 172, bust: 130, waist: 118, hip: 138, armAngleDeg: 25 });
  assertNewFigures(r.measurements, t, 1.5, 'H172 B130 a25', ['upperArm', 'armLength']);
  assertNoHiddenErrors(r, t, 'H172 B130 a25');
  // a hand that rests on the hip and comes clear again below gives a wrist,
  // but the arm length is marked check
  const down = fused({ heightCm: 155, bust: 79, waist: 60, hip: 86, armAngleDeg: 3 });
  if (down.r.measurements.armLength !== null) {
    assert.ok(Math.abs(down.r.measurements.armLength - down.t.armLength) <= 1.5, `armLength ${down.r.measurements.armLength}`);
    assert.equal(down.r.figureConfidence.armLength, 'check', down.r.notes.join(' | '));
  }
  assertNoHiddenErrors(down.r, down.t, 'H155 a3');
});

// ---------------------------------------------------------------------------
// Review round 5: firmer thigh contact, coarse meshes, rough surfaces, and
// figures that hang off a misread crotch or waist.

// Press the thighs together: each leg moves d cm towards the middle, ramped in
// over the 4 cm under the crotch, before the body is fused into one surface.
function squeezedThighs(opts, d) {
  const g = makeSampleBody(opts);
  const cy = g.userData.truth.crotchHeight, p = g.attributes.position.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1];
    if (y < cy - 0.01 && y > 5 && Math.abs(x) < 22) p[i] -= Math.sign(x) * d * Math.min(1, (cy - y) / 4);
  }
  return fuseBody(g);
}
// Seeded Gaussian noise on every vertex (sigma in cm), as a rough phone scan.
function noisy(g, sigma, seed = 7) {
  const out = g.clone(), p = out.attributes.position.array;
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < p.length; i++) p[i] += sigma * Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  return out;
}
const H155 = { heightCm: 155, bust: 79, waist: 60, hip: 86 };

test('thighs pressed together, or fused on a coarse grid: the crotch is found where the legs meet', () => {
  const cases = [
    // before: body rise 38 for 29.4 and thigh 54.5 for 59.8, both good
    [`${JSON.stringify(H185)} a8 cell 1`, () => fuseBody(makeSampleBody({ ...H185, armAngleDeg: 8 }), { cell: 1 })],
    [`${JSON.stringify(H185)} a25 cell 1`, () => fuseBody(makeSampleBody({ ...H185, armAngleDeg: 25 }), { cell: 1 })],
    // before: thigh 39 for 50.1 marked good (body rise dropped)
    ['H155 pressed 1.5 cm', () => squeezedThighs({ ...H155, armAngleDeg: 20 }, 1.5)],
    // before: body rise +8.6 and +5.6, thigh -5.8 and -3.9
    ['H185 pressed 0.5 cm', () => squeezedThighs({ ...H185, armAngleDeg: 20 }, 0.5)],
    ['H165 pressed 1 cm', () => squeezedThighs({ armAngleDeg: 20 }, 1)],
  ];
  for (const [label, make] of cases) {
    const g = make(), t = g.userData.truth;
    const r = measureBody(new THREE.Mesh(g));
    assert.equal(r.ok, true, r.reason);
    assert.ok(Math.abs(r.measurements.crotchHeight - t.crotchHeight) <= 1.5, `${label} crotch ${r.measurements.crotchHeight} vs ${t.crotchHeight.toFixed(1)}`);
    assertNewFigures(r.measurements, t, 1.5, label, ['bodyRise', 'thigh']);
    for (const k of ['bodyRise', 'thigh']) {
      assert.equal(r.figureConfidence[k], 'check', `${label} ${k}: ${r.notes.join(' | ')}`);
      assert.ok(noteFor(r, k, /inner thighs touch.*a few centimetres out/i), `${label}: ${r.notes.join(' | ')}`);
    }
    assertNoHiddenErrors(r, t, label);
  }
});

test('a crotch at an odd height drops body rise, thigh and crotch height together', () => {
  const t = makeSampleBody().userData.truth, cy = t.crotchHeight, wy = t.waistHeight;
  const remap = (f) => {
    const g = makeSampleBody(), p = g.attributes.position.array;
    for (let i = 1; i < p.length; i += 3) p[i] = f(p[i]);
    return g;
  };
  for (const [label, f] of [
    // legs a fifth shorter: crotch at 0.415 of height
    ['short legs', (y) => (y < cy ? 0.8 * y : y - 0.2 * cy)],
    // waist to crotch 45 % longer: body rise about 0.22 of height
    ['long rise', (y) => (y < cy + 1 ? y : y < wy - 1 ? cy + 1 + 1.45 * (y - cy - 1) : y + 0.45 * (wy - cy - 2))],
  ]) {
    const r = measureBody(new THREE.Mesh(remap(f)));
    assert.equal(r.ok, true, r.reason);
    for (const k of ['bodyRise', 'thigh', 'crotchHeight']) assert.equal(r.measurements[k], null, `${label} ${k} ${r.measurements[k]}`);
    for (const k of ['bodyRise', 'thigh']) {
      assert.equal(r.figureConfidence[k], 'missing', `${label} ${k}`);
      assert.ok(noteFor(r, k, /couldn’t tell where your legs meet/i), `${label}: ${r.notes.join(' | ')}`);
    }
    assert.equal(r.slices.thigh, undefined, `${label}: no thigh loop shown`);
    // the arm and shoulder figures don't hang off the crotch
    for (const k of ['upperArm', 'shoulder']) assert.ok(Number.isFinite(r.measurements[k]), `${label} ${k}`);
  }
});

test('a rough scan surface: no false hand-on-hip note, and the girths are marked check', () => {
  for (const opts of [{ armAngleDeg: 25 }, { armAngleDeg: 25, heightCm: 178, bust: 104, waist: 88, hip: 108 }]) {
    const { g, t } = fused(opts);
    const label = JSON.stringify(opts);
    const r = measureBody(new THREE.Mesh(noisy(g, 0.3)));
    assert.equal(r.ok, true, r.reason);
    // before: 3 mm of noise read as a crease, so the hip was 'poor' with a
    // note that the hands touch the hips
    assert.ok(!r.notes.some((n) => /hands seem to touch your hips|touch your body at waist level/i.test(n)), `${label}: ${r.notes.join(' | ')}`);
    // the noise makes every tape girth read 1.5-3 cm big: say so
    for (const k of ['bust', 'waist', 'hip', 'thigh']) {
      assert.notEqual(r.figureConfidence[k], 'good', `${label} ${k} ${r.measurements[k]} vs ${t[k].toFixed(1)}`);
      assert.ok(noteFor(r, k, /surface is rough/i), `${label} ${k}: ${r.notes.join(' | ')}`);
    }
    assertNoHiddenErrors(r, t, `${label} noise 3 mm`);
    // 1 mm of noise is fine: no rough note, and the skirt figures stay good
    const fine = measureBody(new THREE.Mesh(noisy(g, 0.1)));
    assert.ok(!fine.notes.some((n) => /rough|hands seem to touch/i.test(n)), `${label} 1 mm: ${fine.notes.join(' | ')}`);
    assert.equal(fine.confidence, 'good', `${label} 1 mm: ${fine.notes.join(' | ')}`);
  }
  // hands resting on the hips are still found through the noise
  const { g, t } = fused({ armAngleDeg: 3 });
  const r = measureBody(new THREE.Mesh(noisy(g, 0.3)));
  assert.equal(r.figureConfidence.hip, 'poor');
  assert.ok(noteFor(r, 'hip', /hands seem to touch your hips/i), r.notes.join(' | '));
  assertNoHiddenErrors(r, t, 'a3 noise 3 mm');
});

test('coarse single-surface scans (1 cm and 0.75 cm grid): no figure more than 2 cm out is marked good', () => {
  const bodies = [{}, { heightCm: 178, bust: 104, waist: 88, hip: 108 }, { heightCm: 168, bust: 120, waist: 105, hip: 128 }, H155, H185, { heightCm: 150, bust: 100, waist: 85, hip: 110 }];
  for (const [cell, angles, list] of [[1, [3, 12, 25], bodies], [0.75, [8, 15], bodies.slice(0, 3)]]) {
    for (const b of list) for (const a of angles) {
      const g = fuseBody(makeSampleBody({ ...b, armAngleDeg: a }), { cell });
      const r = measureBody(new THREE.Mesh(g));
      const label = `${JSON.stringify(b)} a${a} cell ${cell}`;
      assert.equal(r.ok, true, `${label}: ${r.reason}`);
      // before: H178 a3 at 1 cm had back length 43.5 for 41.0, marked good
      assertNoHiddenErrors(r, g.userData.truth, label);
    }
  }
});

test('a waist level the scan can’t pin down marks back length and body rise check', () => {
  const g = fuseBody(makeSampleBody({ heightCm: 178, bust: 104, waist: 88, hip: 108, armAngleDeg: 3 }), { cell: 1 });
  const r = measureBody(new THREE.Mesh(g));
  assert.notEqual(r.figureConfidence.waist, 'good');
  for (const k of ['backLength', 'bodyRise']) {
    assert.equal(r.figureConfidence[k], 'check', `${k}: ${r.notes.join(' | ')}`);
    assert.ok(noteFor(r, k, /waist level isn’t clear/i), r.notes.join(' | '));
  }
  // a clear waist leaves them good
  const clear = fused().r;
  for (const k of ['backLength', 'bodyRise']) assert.equal(clear.figureConfidence[k], 'good', clear.notes.join(' | '));
});
