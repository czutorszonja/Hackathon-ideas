// Body measurements from a phone body-scan mesh, entirely in the browser.
//
//   loadScanFile(file)                 -> {ok, object} | {ok:false, reason}
//   normalizeScan(object3D, {heightCm}) -> {ok, mesh, heightCm, scaleApplied, scaleSource, warnings}
//   measureBody(mesh, opts)            -> {ok, measurements, confidence, limbConfidence,
//                                          figureConfidence, notes, noteFigures, slices, landmarks}
//
// confidence ('good' | 'check' | 'poor') is the worst over the skirt figures
// only (height, bust, waist, hip, hipDepth, skirtLength), so a scan without
// arms is still 'good' for a skirt. limbConfidence is the worst over the limb
// figures that were measured; figureConfidence = {figure: 'good'|'check'|
// 'poor'|'missing'} for every figure, each from the notes about it (a bust
// note leaves the hip 'good'); noteFigures = {note text: [figures it is about]}.
//   measureScanFile(file, {heightCm})  -> everything above in one go
//
// Normalized convention: centimetres, Y up, feet at y = 0, torso axis at
// x = z = 0, body facing +Z (so +X is the body's left).
//
// Girths are measured like a tape: the mesh is cut by a horizontal plane, the
// cut segments are chained into closed loops, the torso loop is the one around
// the body's central axis (arms are separate loops and are never merged in),
// and the girth is the perimeter of that loop's convex hull (a tape bridges
// hollows such as between the breasts or the small of the back). On a
// single-surface scan the arms can join the trunk: inside the bust band they
// are cut off at the trunk's width just under the join, on the side(s) they
// join (bust marked 'check'); joined lower down, or creasing the sides of the
// bust loop, the bust is marked 'poor' as possibly too big. Hands resting on
// the waist or hips crease those loops the same way (waist or hip 'poor').
// Creases are looked for on an evened-out loop, so surface noise isn't taken
// for one; a rough surface (noise, creased clothes) makes every tape girth
// read 1-3 cm big, so the girths are then marked 'check' (see ROUGH_CM).
//
// Nothing here throws for bad input: every failure is {ok:false, reason}.
//
// Figures for the upper-body and trouser modules (null when the scan doesn't
// show them clearly; a note then says why):
//   upperArm   biceps girth: the fullest arm cross-section between the armpit and
//              the elbow, cut square to the arm (not horizontally, which would
//              read too big on an A-pose arm), convex hull of that one arm loop.
//   thigh      one leg loop's convex-hull girth 5 cm below the crotch (mean of
//              both legs when both are clear).
//   shoulder   neck point to shoulder point, straight 3D distance, from the
//              front-view outline. Neck point: where the side of the neck turns
//              onto the shoulder slope (outline flatter than 45 degrees).
//              Shoulder point: the bony tip of the shoulder (acromion), where the
//              straight shoulder slope ends and the outline starts rounding down
//              over the arm (20 degrees steeper than the fitted slope). The outer
//              edge over the deltoid, where the outline turns steeper than 45
//              degrees, is ~2-4 cm further out and is NOT the shoulder point; it
//              is only used to start following the arm. Checked against the
//              generator's acromion and the Fit Standard / Aldrich shoulder
//              (12-12.5 cm for a 90 cm bust). The outer edge is looked for no
//              further than 0.15 H out from the neck point, and a shoulder outside
//              8-19 cm or more than 5 cm from 0.0115 x bust + 11 (Fit Standard) is
//              dropped as a misread: with the arms raised past ~48 degrees, or in
//              a T-pose, the outline runs along the arm and the shoulder tip can't
//              be told from the front, so shoulder and armLength are then null
//              with a note (backLength and upperArm are still read).
//   backLength side-neck-point height minus waist height (vertical). Not the
//              tape from the centre-back nape: the side neck point sits ~1.5-2 cm
//              above the nape, which roughly cancels the 1-2 cm a tape gains
//              following the curve of the back, so it reads close to (and on
//              rounded backs a little under) a nape-to-waist tape.
//   armLength  shoulder point (acromion) to the centre of the wrist (narrowest
//              arm loop between the elbow and the hand), straight line: assumes
//              the arm hangs straight, as it does in an A-pose. Only when the
//              arm can be followed down to the fingertips: a hand merged into
//              the hip leaves no wrist to find (null, with a note).
//   bodyRise   waist height - crotch height + SEAT_ALLOWANCE_CM (1.5 cm): the
//              crotch level found in a scan is the top of the gap between the
//              legs; a sitting body-rise tape also passes under the seat curve.
//              The crotch is found from the leg gap itself (where the trunk
//              splits into two legs), so leaning or standing on one leg doesn't
//              move it; both get a note. With no clear gap between the legs,
//              bodyRise, crotchHeight and thigh are null (with a note). Inner
//              thighs that touch fuse into one pinched loop under the crotch;
//              the crotch is then put at the foot of the climb where the trunk
//              fills out (see FULL_RATIO), the thigh loop is split down the
//              middle, and both figures are marked 'check'.
//
// Every limb figure is then checked: arm length, back length and body rise
// against usual shares of height (LIMB_PROPORTIONS), and all of them against
// the ranges the studio page accepts (SCAN_LIMB_LIMITS). A figure that fails
// is null, with a note naming it. Back length and body rise are marked
// 'check' when the waist level is in doubt (any note about the waist). A
// crotch at an odd share of height (CROTCH_SHARE) or an odd body rise drops
// body rise, thigh and crotch height together, as all three come from the
// crotch.
//
// slices.upperArm = {side, alongArm, centre, normal, u, w, loop}: loop points
// [a, b] are at centre + a*u + b*w in 3D. slices.thigh = {y, side, loop} with
// [x, z] points relative to the torso axis, like the bust/waist/hip loops.
// landmarks = {neckPoints, shoulderPoints, wrists} in normalized 3D cm.

import * as THREE from '../vendor/three/three.module.js';
import { GLTFLoader } from '../vendor/three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from '../vendor/three/addons/loaders/OBJLoader.js';
import { PLYLoader } from '../vendor/three/addons/loaders/PLYLoader.js';
import { STLLoader } from '../vendor/three/addons/loaders/STLLoader.js';

export const SCAN_TIPS = [
  'Wear fitted clothes or underwear — loose clothing adds centimetres.',
  'Stand in an A-pose: arms straight and held a little away from your body.',
  'Keep your feet slightly apart (about hip width).',
  'Tie long hair up so it doesn’t cover your neck and shoulders.',
  'Use good, even light and avoid strong shadows or backlight.',
  'Scan your whole body, from the top of your head down to your feet.',
  'Stand still and breathe normally while the scan is taken.',
];

// Search bands, as fractions of height.
const BANDS = {
  bust: [0.68, 0.76],
  waist: [0.58, 0.66],
  hip: [0.46, 0.55],
  crotchSearch: [0.36, 0.56],
  knee: [0.24, 0.32],
  kneeDefault: 0.285,
};
const STEP = 0.5; // cm between slices
const RANGES = { bust: [60, 170], waist: [45, 160], hip: [65, 180] };

// Body rise = waist height - crotch height + this (see the header).
export const SEAT_ALLOWANCE_CM = 1.5;
// Upper-arm and thigh figures within this distance (cm) of another part of the
// body are flagged as possibly touching.
const TOUCH_CM = 1.0;
// The figures measureLimbs adds; each gets its own confidence.
const LIMB_FIGURES = ['upperArm', 'thigh', 'shoulder', 'backLength', 'armLength', 'bodyRise'];
const CORE_FIGURES = ['height', 'bust', 'waist', 'hip', 'hipDepth', 'skirtLength'];
const LEVELS = ['good', 'check', 'poor'];
// Shoulder search and plausibility (see shoulderSide): the outer shoulder edge
// is looked for no further than this x height out from the neck point (the real
// edge is <= 0.13 H out even on thick arms at 45 degrees; a raised arm's elbow
// is >= 0.16 H out), and a
// shoulder outside SHOULDER_RANGE_CM or more than SHOULDER_TOL_CM from the Fit
// Standard's 0.0115 x bust + 11 is treated as a misread.
const SHOULDER_REACH_H = 0.15;
const SHOULDER_RANGE_CM = [8, 19];
const SHOULDER_TOL_CM = 5;
// Arms merged into the trunk in the bust band are cut off this far (cm)
// outside the trunk's width just under the merge.
const ARM_TRIM_CM = 0.3;
// ...and only on a side whose edge jumps out by more than this (cm) from one
// cut to the next (half the 2.5 cm width jump that finds the join).
const ARM_JOIN_CM = 1.25;
// A followed arm whose last loops are still this share of its fullest loop
// ended at a merge, not at the fingertips.
const ARM_TIP_AREA = 0.2;
// A followed arm may vanish into the side for up to this many centimetres
// (one slice per cm) and still be picked up again below.
const ARM_GAP_CM = 6;
// The ranges studio/js/app.js accepts for these figures (BODY_LIMITS in
// studio/js/garments/common.js; a test checks they match). A scan figure
// outside them is dropped with a note, never passed on to be refused.
export const SCAN_LIMB_LIMITS = Object.freeze({
  upperArm: [18, 60], thigh: [35, 110], shoulder: [9, 18], backLength: [32, 55], armLength: [40, 80], bodyRise: [18, 42],
});
// Plausible share of height for the length figures: wide enough for real
// bodies (the Fit Standard's DERIVED shares, 0.355, 0.245 and about 0.16, sit
// in the middle; people vary by about 5 %), tight enough to catch a misread
// such as an arm length cut short where the hand merges into the hip. The
// girths are read straight off one loop and only get the limits above; the
// shoulder has its own check against the bust.
const LIMB_PROPORTIONS = { armLength: [0.30, 0.41], backLength: [0.20, 0.29], bodyRise: [0.12, 0.21] };
// Touching inner thighs (see the crotch search). A cut across both legs is
// one loop there, "pinched" in the middle: its depth at the middle (mid) is a
// share of its full depth, from about 0.1 for a light touch to 0.6 for thighs
// pressed together. Above the crotch the trunk fills out and the mid climbs
// steeply (2-4 cm per cm) to about 0.95 of the depth. So the crotch is the
// foot of that climb: from the first cut whose mid is FULL_RATIO of its depth,
// walk down while the mid still drops CLIMB_SLOPE cm or more over the next
// centimetre. A foot more than PINCH_RUN_CM above the gap between the legs
// means the thighs touch. The search stops PINCH_MAX_H x height above the gap.
// The thigh cut is split down the middle when the thighs touch, or when its
// loop is pinched under PINCH_RATIO.
const PINCH_RATIO = 0.3;
const FULL_RATIO = 0.75;
const CLIMB_SLOPE = 1.5;
const PINCH_RUN_CM = 2;
const PINCH_MAX_H = 0.14;
// Crotch height as a share of height: about 0.47 on most bodies (people vary
// by 1-2 %). Outside this, the crotch was misread, and the figures hung off it
// (body rise, thigh, crotch height) are left out.
const CROTCH_SHARE = [0.43, 0.52];
const THIGHS_TOUCH_NOTE = 'Your inner thighs touch in the scan, so we had to guess where your legs meet. The body rise and thigh may be a few centimetres out. Check them with a tape.';
const CROTCH_ODD_NOTE = 'We couldn’t tell where your legs meet in the scan, so the body rise and thigh are left out. Standing with feet apart helps, or measure them with a tape.';
const FIGURE_NAMES = { upperArm: 'upper arm', thigh: 'thigh', shoulder: 'shoulder', backLength: 'back length', armLength: 'arm length', bodyRise: 'body rise' };
const BUST_TRIM_NOTE = 'Your arms join your sides just under the armpits in the scan, so we cut them off to measure your bust. Check the bust figure with a tape.';

const fail = (reason) => ({ ok: false, reason });
const round05 = (v) => Math.round(v * 2) / 2;
const round1 = (v) => Math.round(v * 10) / 10;
const r05OrNull = (v) => (Number.isFinite(v) ? round05(v) : null);

// ===========================================================================
// Loading

const EXT_INFO = {
  zip: 'This is a .zip archive. Unzip it first, then upload the .glb, .obj, .ply or .stl file inside.',
  usdz: 'USDZ files can’t be read here. In your scanning app, export the scan as GLB (or OBJ) instead.',
  usd: 'USD files can’t be read here. In your scanning app, export the scan as GLB (or OBJ) instead.',
  fbx: 'FBX files can’t be read here. Export the scan as GLB, OBJ, PLY or STL instead.',
  dae: 'Collada (.dae) files can’t be read here. Export the scan as GLB, OBJ, PLY or STL instead.',
  mtl: 'That’s the material file that goes with an OBJ. Upload the .obj file itself.',
  jpg: 'That’s a picture, not a 3D scan. Upload the 3D file your scanning app exported (GLB, OBJ, PLY or STL).',
  jpeg: 'That’s a picture, not a 3D scan. Upload the 3D file your scanning app exported (GLB, OBJ, PLY or STL).',
  png: 'That’s a picture, not a 3D scan. Upload the 3D file your scanning app exported (GLB, OBJ, PLY or STL).',
  heic: 'That’s a picture, not a 3D scan. Upload the 3D file your scanning app exported (GLB, OBJ, PLY or STL).',
};
const SUPPORTED = ['glb', 'gltf', 'obj', 'ply', 'stl'];

export async function loadScanFile(file) {
  try {
    if (!file || typeof file.arrayBuffer !== 'function') return fail('No file was given.');
    const name = String(file.name || '');
    const m = /\.([a-z0-9]+)$/i.exec(name);
    const ext = m ? m[1].toLowerCase() : '';
    if (!SUPPORTED.includes(ext)) {
      if (EXT_INFO[ext]) return fail(EXT_INFO[ext]);
      return fail(`We can’t read ${ext ? `.${ext}` : 'this kind of'} file. Please upload a 3D scan saved as .glb, .gltf, .obj, .ply or .stl.`);
    }
    let buf;
    try { buf = await file.arrayBuffer(); } catch { return fail('We couldn’t read that file from your device. Please try again.'); }
    if (!buf || buf.byteLength === 0) return fail('That file is empty — there’s nothing in it to measure.');

    let object;
    if (ext === 'glb' || ext === 'gltf') {
      const r = await parseGltf(buf, ext);
      if (!r.ok) return r;
      object = r.object;
    } else if (ext === 'obj') {
      const text = new TextDecoder().decode(buf);
      if (!/^\s*f\s/m.test(text)) {
        return fail(/^\s*v\s/m.test(text)
          ? 'This OBJ file has points but no surface (no faces). Export the scan as a mesh, not a point cloud.'
          : 'This file has no 3D surface in it.');
      }
      object = new OBJLoader().parse(text);
    } else if (ext === 'ply') {
      const header = new TextDecoder().decode(buf.slice(0, Math.min(buf.byteLength, 4096)));
      if (!header.startsWith('ply')) return fail('This doesn’t look like a valid PLY file.');
      const fm = /element\s+face\s+(\d+)/.exec(header);
      if (!fm || Number(fm[1]) === 0) return fail('This PLY file is a point cloud (just dots, no surface). In your scanning app, export a mesh instead.');
      const geometry = new PLYLoader().parse(buf);
      object = new THREE.Mesh(geometry);
    } else if (ext === 'stl') {
      const geometry = new STLLoader().parse(buf);
      object = new THREE.Mesh(geometry);
    }
    if (!object) return fail('This file has no 3D surface in it.');
    if (!hasTriangles(object)) return fail('This file has no 3D surface in it.');
    return { ok: true, object };
  } catch (e) {
    return fail(`We couldn’t read this scan file — it may be damaged or in an unusual format. (${shortErr(e)})`);
  }
}

function shortErr(e) {
  const s = String((e && e.message) || e || 'unknown error').replace(/^THREE\.\w+:\s*/, '');
  return s.length > 140 ? s.slice(0, 137) + '...' : s;
}

function hasTriangles(object) {
  let found = false;
  object.traverse((o) => {
    if (found || !o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
    const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
    if (n >= 3) found = true;
  });
  return found;
}

// glTF: strip textures/materials before parsing (geometry is all we need; this
// avoids decoding big textures and failing on texture extensions we lack).
const KEEP_EXT = /^(KHR_draco_mesh_compression|EXT_meshopt_compression|KHR_mesh_quantization)$/;

function stripGltfJson(json) {
  delete json.images; delete json.textures; delete json.samplers; delete json.animations;
  if (Array.isArray(json.materials)) json.materials = json.materials.map((m) => ({ name: (m && m.name) || '' }));
  if (Array.isArray(json.extensionsUsed)) json.extensionsUsed = json.extensionsUsed.filter((e) => KEEP_EXT.test(e));
  if (Array.isArray(json.extensionsRequired)) json.extensionsRequired = json.extensionsRequired.filter((e) => KEEP_EXT.test(e));
  if (json.extensions) for (const k of Object.keys(json.extensions)) if (!KEEP_EXT.test(k)) delete json.extensions[k];
  return json;
}

async function parseGltf(buf, ext) {
  let data;
  let json;
  const dv = new DataView(buf);
  const isGlb = buf.byteLength >= 12 && dv.getUint32(0, true) === 0x46546c67;
  if (isGlb) {
    let off = 12, jsonChunk = null, binChunk = null;
    const total = Math.min(dv.getUint32(8, true), buf.byteLength);
    while (off + 8 <= total) {
      const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
      const body = buf.slice(off + 8, off + 8 + len);
      if (type === 0x4e4f534a) jsonChunk = body; else if (type === 0x004e4942) binChunk = body;
      off += 8 + len;
    }
    if (!jsonChunk) return fail('This GLB file looks damaged (no scene description inside).');
    try { json = JSON.parse(new TextDecoder().decode(jsonChunk)); } catch { return fail('This GLB file looks damaged.'); }
    stripGltfJson(json);
    data = buildGlb(json, binChunk);
  } else {
    try { json = JSON.parse(new TextDecoder().decode(buf)); } catch { return fail(ext === 'glb' ? 'This doesn’t look like a valid GLB file.' : 'This .gltf file looks damaged.'); }
    const external = (json.buffers || []).some((b) => b.uri && !/^data:/.test(b.uri));
    if (external) return fail('This .gltf file keeps its data in separate files we can’t see. Please export the scan as a single .glb file instead.');
    stripGltfJson(json);
    data = JSON.stringify(json);
  }
  const used = json.extensionsRequired || json.extensionsUsed || [];
  try {
    const gltf = await new Promise((resolve, reject) => new GLTFLoader().parse(data, '', resolve, reject));
    const scene = gltf.scene || (gltf.scenes && gltf.scenes[0]);
    if (!scene) return fail('This file has no 3D surface in it.');
    return { ok: true, object: scene };
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (/DRACO/i.test(msg) || used.includes('KHR_draco_mesh_compression')) return fail('This GLB uses Draco compression, which we can’t unpack here. Re-export it without mesh compression (or as OBJ/PLY).');
    if (/meshopt/i.test(msg) || used.includes('EXT_meshopt_compression')) return fail('This GLB uses meshopt compression, which we can’t unpack here. Re-export it without compression (or as OBJ/PLY).');
    return fail(`We couldn’t read this glTF/GLB scan. (${shortErr(e)})`);
  }
}

function buildGlb(json, bin) {
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = Math.ceil(enc.length / 4) * 4;
  const binLen = bin ? Math.ceil(bin.byteLength / 4) * 4 : 0;
  const total = 12 + 8 + jsonLen + (bin ? 8 + binLen : 0);
  const out = new ArrayBuffer(total);
  const dv = new DataView(out), u8 = new Uint8Array(out);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, 0x4e4f534a, true);
  u8.set(enc, 20); for (let i = 20 + enc.length; i < 20 + jsonLen; i++) u8[i] = 0x20;
  if (bin) {
    const o = 20 + jsonLen;
    dv.setUint32(o, binLen, true); dv.setUint32(o + 4, 0x004e4942, true);
    u8.set(new Uint8Array(bin), o + 8);
  }
  return out;
}

// ===========================================================================
// Geometry helpers

// Collect every triangle mesh in world space into one position/index pair.
function extractTriangles(object3D) {
  object3D.updateWorldMatrix(true, true);
  const parts = [];
  let nV = 0, nI = 0;
  const v = new THREE.Vector3();
  object3D.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.position) return;
    const g = o.geometry, pa = g.attributes.position;
    const count = pa.count;
    if (count < 3) return;
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
      p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
    }
    let idx;
    const start = Math.max(0, g.drawRange.start || 0);
    if (g.index) {
      const arr = g.index.array;
      const end = Math.min(arr.length, g.drawRange.count === Infinity ? arr.length : start + g.drawRange.count);
      const n = Math.floor((end - start) / 3) * 3;
      idx = new Uint32Array(n);
      for (let i = 0; i < n; i++) idx[i] = arr[start + i];
    } else {
      const end = Math.min(count, g.drawRange.count === Infinity ? count : start + g.drawRange.count);
      const n = Math.floor((end - start) / 3) * 3;
      idx = new Uint32Array(n);
      for (let i = 0; i < n; i++) idx[i] = start + i;
    }
    if (idx.length === 0) return;
    parts.push({ p, idx });
    nV += count; nI += idx.length;
  });
  const pos = new Float32Array(nV * 3), idx = new Uint32Array(nI);
  let ov = 0, oi = 0, k = 0;
  for (const part of parts) {
    pos.set(part.p, ov * 3);
    for (let i = 0; i < part.idx.length; i += 3) {
      const a = part.idx[i], b = part.idx[i + 1], c = part.idx[i + 2];
      const n = part.p.length / 3;
      if (a >= n || b >= n || c >= n || a === b || b === c || a === c) continue;
      if (!finite3(part.p, a) || !finite3(part.p, b) || !finite3(part.p, c)) continue;
      idx[k++] = a + ov; idx[k++] = b + ov; idx[k++] = c + ov;
    }
    ov += part.p.length / 3; oi += part.idx.length;
  }
  return { pos, idx: idx.subarray(0, k) };
}

function finite3(p, i) { return Number.isFinite(p[i * 3]) && Number.isFinite(p[i * 3 + 1]) && Number.isFinite(p[i * 3 + 2]); }

// Merge coincident vertices (scans/OBJ/STL often store each triangle's
// corners separately) so slices can be chained into loops. Drops unused
// vertices and degenerate triangles.
function weld(pos, idx, tol) {
  const map = new Map();
  const remap = new Int32Array(pos.length / 3).fill(-1);
  const out = [];
  const inv = 1 / tol;
  const used = new Uint8Array(pos.length / 3);
  for (let i = 0; i < idx.length; i++) used[idx[i]] = 1;
  for (let i = 0; i < pos.length / 3; i++) {
    if (!used[i]) continue;
    const key = Math.round(pos[i * 3] * inv) + ',' + Math.round(pos[i * 3 + 1] * inv) + ',' + Math.round(pos[i * 3 + 2] * inv);
    let id = map.get(key);
    if (id === undefined) { id = out.length / 3; map.set(key, id); out.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); }
    remap[i] = id;
  }
  const nIdx = new Uint32Array(idx.length);
  let k = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = remap[idx[t]], b = remap[idx[t + 1]], c = remap[idx[t + 2]];
    if (a === b || b === c || a === c) continue;
    nIdx[k++] = a; nIdx[k++] = b; nIdx[k++] = c;
  }
  return { pos: new Float32Array(out), idx: nIdx.slice(0, k) };
}

// --- 2D polygon helpers (points are [x, z])

function polyArea(pts) {
  let a = 0;
  for (let i = 0, n = pts.length; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

function polyCentroid(pts) {
  let a = 0, cx = 0, cz = 0;
  for (let i = 0, n = pts.length; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const c = p[0] * q[1] - q[0] * p[1];
    a += c; cx += (p[0] + q[0]) * c; cz += (p[1] + q[1]) * c;
  }
  if (Math.abs(a) < 1e-12) {
    let sx = 0, sz = 0; for (const p of pts) { sx += p[0]; sz += p[1]; }
    return [sx / pts.length, sz / pts.length];
  }
  return [cx / (3 * a), cz / (3 * a)];
}

function perimeter(pts, closed = true) {
  let per = 0;
  const n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) { const p = pts[i], q = pts[(i + 1) % n]; per += Math.hypot(q[0] - p[0], q[1] - p[1]); }
  return per;
}

function pointInPolygon(pt, pts) {
  let inside = false;
  const x = pt[0], z = pt[1];
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Clip a closed polygon to the strip lo <= x <= hi (Sutherland-Hodgman).
function clipX(pts, lo, hi) {
  let out = pts;
  for (const [edge, keep] of [[lo, (x) => x >= lo], [hi, (x) => x <= hi]]) {
    const src = out;
    out = [];
    for (let i = 0; i < src.length; i++) {
      const p = src[i], q = src[(i + 1) % src.length];
      const pin = keep(p[0]), qin = keep(q[0]);
      if (pin) out.push(p);
      if (pin !== qin) {
        const t = (edge - p[0]) / (q[0] - p[0]);
        out.push([edge, p[1] + t * (q[1] - p[1])]);
      }
    }
  }
  return out;
}

function convexHull(points) {
  const p = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

function distToSegment(p, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const L = dx * dx + dz * dz;
  let t = L > 0 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

// Depth (cm) of the deepest hollow in the sides of a trunk loop: how far
// the loop dips inside its convex hull, over the outer 40 % of each side. A
// trunk's sides bulge out; an arm merged into the trunk leaves a crease
// (the armpit fold) front and back that a tape would bridge. The loop is
// first evened out over about 2 cm (NOTCH_SMOOTH_CM): a crease is several
// centimetres wide and keeps most of its depth, while the roughness of a
// noisy scan surface mostly goes. What roughness is left raises the bar:
// the hollow is returned less NOTCH_ROUGH_K x the loop's roughness (the
// mean distance between the loop and its evened-out copy). On test bodies,
// merged arms and hands leave 0.7-4 cm; 3 mm of surface noise leaves up to
// 0.6 cm, at a roughness of about 0.2 cm (0.15 cm once roughness is taken
// off). Above NOTCH_CM is a crease.
const NOTCH_SMOOTH_CM = 1;
// A trunk loop rougher than this (see smoothLoop) marks the girths 'check'.
const ROUGH_CM = 0.1;
const ROUGH_NOTE = 'The scan surface is rough, so the girths may read 1–3 cm big. Check them with a tape.';
const NOTCH_ROUGH_K = 2.5;
const NOTCH_CM = 0.45;
function evenLoop(pts, ds0) {
  const per = perimeter(pts), n = Math.max(12, Math.round(per / ds0)), ds = per / n;
  const out = [];
  let i = 0, run = 0; // arc length at pts[i]
  for (let k = 0; k < n; k++) {
    const at = k * ds;
    for (;;) {
      const p = pts[i % pts.length], q = pts[(i + 1) % pts.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (run + len >= at || i >= 2 * pts.length) { const t = len > 0 ? Math.max(0, Math.min(1, (at - run) / len)) : 0; out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); break; }
      run += len; i++;
    }
  }
  return { pts: out, ds };
}
// The loop evened out over +-NOTCH_SMOOTH_CM, and its roughness: the mean
// distance (cm) between the loop and that evened-out copy. About 0.03 on a
// clean scan, 0.1 with 1.5 mm of surface noise, 0.2 with 3 mm.
function smoothLoop(l) {
  if (l.smooth) return l.smooth;
  const { pts: even, ds } = evenLoop(l.pts, 0.25), n = even.length;
  const w = Math.max(1, Math.round(NOTCH_SMOOTH_CM / ds));
  let rough = 0;
  const pts = even.map((e, k) => {
    let x = 0, z = 0;
    for (let j = -w; j <= w; j++) { const p = even[(k + j + n) % n]; x += p[0]; z += p[1]; }
    const q = [x / (2 * w + 1), z / (2 * w + 1)];
    rough += Math.hypot(e[0] - q[0], e[1] - q[1]) / n;
    return q;
  });
  l.smooth = { pts, rough };
  return l.smooth;
}
function sideNotch(l, cx) {
  const half = l.width / 2;
  const { pts, rough } = smoothLoop(l), hull = convexHull(pts);
  let depth = 0;
  for (const p of pts) {
    if (Math.abs(p[0] - cx) < 0.6 * half) continue;
    let d = Infinity;
    for (let i = 0; i < hull.length; i++) d = Math.min(d, distToSegment(p, hull[i], hull[(i + 1) % hull.length]));
    if (d > depth) depth = d;
  }
  return depth - NOTCH_ROUGH_K * rough;
}

// Where a closed polygon crosses the vertical line x = x0: the z values, sorted.
function crossZ(pts, x0) {
  const zs = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    if ((p[0] - x0) * (q[0] - x0) < 0) zs.push(p[1] + ((x0 - p[0]) / (q[0] - p[0])) * (q[1] - p[1]));
  }
  return zs.sort((a, b) => a - b);
}

// The biggest loop across x0: its depth at x0 (mid) and that as a share of
// its full depth (ratio: about 0.1-0.6 where touching inner thighs fuse into
// one pinched loop, near 1 across the trunk). null when no loop spans x0.
function midDepth(s, x0) {
  let best = null;
  for (const l of s.loops) if (l.area > 40 && l.minX < x0 - 4 && l.maxX > x0 + 4 && (!best || l.area > best.area)) best = l;
  if (!best) return null;
  const zs = crossZ(best.pts, x0);
  if (zs.length < 2) return null;
  const mid = zs[zs.length - 1] - zs[0];
  return { loop: best, mid, ratio: mid / best.depth };
}

function analyzeLoop(loop) {
  const pts = loop.pts;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) { if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0]; if (p[1] < minZ) minZ = p[1]; if (p[1] > maxZ) maxZ = p[1]; }
  const hull = convexHull(pts);
  return {
    pts, gap: loop.gap, maxGap: loop.maxGap,
    area: Math.abs(polyArea(pts)),
    centroid: polyCentroid(pts),
    perimeter: perimeter(pts),
    hull, hullPerimeter: perimeter(hull),
    width: maxX - minX, depth: maxZ - minZ, minX, maxX, minZ, maxZ,
  };
}

// ===========================================================================
// Plane slicer: triangles bucketed by height; each slice chains the
// plane/triangle segments into loops using shared mesh edges.

class Slicer {
  constructor(pos, idx) {
    this.pos = pos; this.idx = idx;
    this.nV = pos.length / 3;
    const nT = idx.length / 3;
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < pos.length; i += 3) { if (pos[i] < y0) y0 = pos[i]; if (pos[i] > y1) y1 = pos[i]; }
    this.y0 = y0; this.y1 = y1;
    const span = Math.max(1e-9, y1 - y0);
    this.nBins = Math.max(1, Math.min(4096, Math.ceil(span / 1.0)));
    this.binSize = span / this.nBins;
    const lo = new Int32Array(nT), hi = new Int32Array(nT);
    const counts = new Int32Array(this.nBins + 1);
    for (let t = 0; t < nT; t++) {
      const a = pos[idx[t * 3] * 3 + 1], b = pos[idx[t * 3 + 1] * 3 + 1], c = pos[idx[t * 3 + 2] * 3 + 1];
      const mn = Math.min(a, b, c), mx = Math.max(a, b, c);
      lo[t] = this.bin(mn); hi[t] = this.bin(mx);
      for (let k = lo[t]; k <= hi[t]; k++) counts[k + 1]++;
    }
    for (let k = 0; k < this.nBins; k++) counts[k + 1] += counts[k];
    this.offsets = counts;
    this.items = new Int32Array(counts[this.nBins]);
    const fill = counts.slice(0, this.nBins);
    for (let t = 0; t < nT; t++) for (let k = lo[t]; k <= hi[t]; k++) this.items[fill[k]++] = t;
  }

  bin(y) { return Math.max(0, Math.min(this.nBins - 1, Math.floor((y - this.y0) / this.binSize))); }

  // Returns [{pts:[[x,z]...], gap, maxGap}] closed loops (small gaps bridged).
  loops(y, { maxGap = 3 } = {}) {
    if (y < this.y0 || y > this.y1) return [];
    const { pos, idx, nV } = this;
    const b = this.bin(y);
    const keyToPt = new Map();
    const px = [], pz = [];
    const segA = [], segB = [];
    const pointFor = (i, j) => {
      if (i > j) { const t = i; i = j; j = t; }
      const key = i * nV + j;
      let id = keyToPt.get(key);
      if (id === undefined) {
        const yi = pos[i * 3 + 1], yj = pos[j * 3 + 1];
        const t = (y - yi) / (yj - yi);
        px.push(pos[i * 3] + t * (pos[j * 3] - pos[i * 3]));
        pz.push(pos[i * 3 + 2] + t * (pos[j * 3 + 2] - pos[i * 3 + 2]));
        id = px.length - 1;
        keyToPt.set(key, id);
      }
      return id;
    };
    for (let k = this.offsets[b]; k < this.offsets[b + 1]; k++) {
      const t = this.items[k];
      const i0 = idx[t * 3], i1 = idx[t * 3 + 1], i2 = idx[t * 3 + 2];
      const s0 = pos[i0 * 3 + 1] >= y, s1 = pos[i1 * 3 + 1] >= y, s2 = pos[i2 * 3 + 1] >= y;
      if (s0 === s1 && s1 === s2) continue;
      const e = [];
      if (s0 !== s1) e.push(pointFor(i0, i1));
      if (s1 !== s2) e.push(pointFor(i1, i2));
      if (s2 !== s0) e.push(pointFor(i2, i0));
      if (e.length === 2 && e[0] !== e[1]) { segA.push(e[0]); segB.push(e[1]); }
    }
    const nSeg = segA.length;
    if (!nSeg) return [];
    // adjacency
    const adj = new Map();
    const addAdj = (p, s) => { const l = adj.get(p); if (l) l.push(s); else adj.set(p, [s]); };
    for (let s = 0; s < nSeg; s++) { addAdj(segA[s], s); addAdj(segB[s], s); }
    const used = new Uint8Array(nSeg);
    const nextFrom = (p) => {
      const l = adj.get(p);
      for (const s of l) if (!used[s]) { used[s] = 1; return segA[s] === p ? segB[s] : segA[s]; }
      return -1;
    };
    const closed = [], open = [];
    for (let s = 0; s < nSeg; s++) {
      if (used[s]) continue;
      used[s] = 1;
      const chain = [segA[s], segB[s]];
      let isClosed = false;
      for (;;) {
        const nx = nextFrom(chain[chain.length - 1]);
        if (nx < 0) break;
        if (nx === chain[0]) { isClosed = true; break; }
        chain.push(nx);
      }
      if (!isClosed) {
        const back = [];
        let cur = chain[0];
        for (;;) {
          const nx = nextFrom(cur);
          if (nx < 0 || nx === chain[chain.length - 1]) break;
          back.push(nx); cur = nx;
        }
        back.reverse();
        const full = back.concat(chain);
        open.push(full.map((p) => [px[p], pz[p]]));
      } else {
        closed.push({ pts: chain.map((p) => [px[p], pz[p]]), gap: 0, maxGap: 0 });
      }
    }
    // bridge small gaps between open chains (holes in the scan)
    let chains = open.map((pts) => ({ pts, gap: 0, maxGap: 0 }));
    if (chains.length > 0 && chains.length <= 300) {
      for (;;) {
        let best = null;
        for (let i = 0; i < chains.length; i++) {
          const A = chains[i].pts, aS = A[0], aE = A[A.length - 1];
          const self = Math.hypot(aE[0] - aS[0], aE[1] - aS[1]);
          if (A.length > 2 && self < maxGap && (!best || self < best.d)) best = { d: self, i, j: i };
          for (let j = i + 1; j < chains.length; j++) {
            const B = chains[j].pts, bS = B[0], bE = B[B.length - 1];
            const opts = [
              [Math.hypot(aE[0] - bS[0], aE[1] - bS[1]), 'ES'], [Math.hypot(aE[0] - bE[0], aE[1] - bE[1]), 'EE'],
              [Math.hypot(aS[0] - bS[0], aS[1] - bS[1]), 'SS'], [Math.hypot(aS[0] - bE[0], aS[1] - bE[1]), 'SE'],
            ];
            for (const [d, how] of opts) if (d < maxGap && (!best || d < best.d)) best = { d, i, j, how };
          }
        }
        if (!best) break;
        const A = chains[best.i];
        if (best.i === best.j) {
          closed.push({ pts: A.pts, gap: A.gap + best.d, maxGap: Math.max(A.maxGap, best.d) });
          chains.splice(best.i, 1);
          continue;
        }
        const B = chains[best.j];
        let a = A.pts, bb = B.pts;
        if (best.how === 'EE') bb = bb.slice().reverse();
        else if (best.how === 'SS') a = a.slice().reverse();
        else if (best.how === 'SE') { const t = a; a = bb; bb = t; }
        chains[best.i] = { pts: a.concat(bb), gap: A.gap + B.gap + best.d, maxGap: Math.max(A.maxGap, B.maxGap, best.d) };
        chains.splice(best.j, 1);
      }
      // close what is left if the remaining opening is modest
      for (const c of chains) {
        const A = c.pts, d = Math.hypot(A[A.length - 1][0] - A[0][0], A[A.length - 1][1] - A[0][1]);
        const len = perimeter(A, false);
        if (A.length > 3 && d < 15 && d < 0.25 * (len + d)) closed.push({ pts: A, gap: c.gap + d, maxGap: Math.max(c.maxGap, d) });
      }
    }
    return closed.filter((l) => l.pts.length >= 3);
  }
}

// ===========================================================================
// Normalization

function hull2DArea(pts) { return pts.length < 3 ? 0 : Math.abs(polyArea(convexHull(pts))); }

export function normalizeScan(object3D, { heightCm } = {}) {
  try {
    if (!object3D || !object3D.isObject3D) return fail('There’s no 3D model to work with.');
    let wanted = null;
    if (heightCm !== undefined && heightCm !== null && heightCm !== '') {
      wanted = Number(heightCm);
      if (!Number.isFinite(wanted) || wanted < 100 || wanted > 230) return fail('Please enter your height in centimetres (between 100 and 230).');
    }
    const raw = extractTriangles(object3D);
    if (raw.idx.length < 3) return fail('This file has no 3D surface in it.');
    const P = raw.pos, I = raw.idx;
    const used = new Uint8Array(P.length / 3);
    for (let i = 0; i < I.length; i++) used[I[i]] = 1;

    // bounding box of used vertices
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < used.length; i++) {
      if (!used[i]) continue;
      for (let a = 0; a < 3; a++) { const v = P[i * 3 + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; }
    }
    const ext = [mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]];
    const order = [0, 1, 2].sort((a, b) => ext[b] - ext[a] || a - b);
    const up = order[0], L = ext[up];
    if (!(L > 0)) return fail('This file has no 3D surface in it.');
    if (ext[order[1]] > 0.9 * L) return fail('This doesn’t look like a standing person — it’s about as wide as it is tall. Stand in an A-pose (arms a little away from your body) and scan from head to feet.');

    const warnings = [];
    // --- which end is the head? Primary cue: near the feet end, horizontal
    // cuts show two separate leg loops (shins), while near the head end they
    // show one (head/neck). Fallback cue: the feet end has a much larger
    // footprint (two feet, toes forward, a bit apart) than the crown.
    const h1 = order[1], h2 = order[2];
    const legVote = endLegVote(P, I, used, up, h1, h2, mn[up], L);
    const slab = 0.04 * L;
    const bottomPts = [], topPts = [];
    for (let i = 0; i < used.length; i++) {
      if (!used[i]) continue;
      const c = P[i * 3 + up];
      if (c <= mn[up] + slab) bottomPts.push([P[i * 3 + h1], P[i * 3 + h2]]);
      else if (c >= mx[up] - slab) topPts.push([P[i * 3 + h1], P[i * 3 + h2]]);
    }
    const aBottom = hull2DArea(bottomPts), aTop = hull2DArea(topPts);
    const ratio = Math.max(aTop, aBottom) / Math.max(1e-12, Math.min(aTop, aBottom));
    let upSign;
    if (legVote !== 0) upSign = legVote; // +1: legs at the min end, so head at the max end
    else upSign = aTop > aBottom ? -1 : 1; // head at the max end unless its footprint is bigger
    if (legVote === 0 && ratio < 1.5) warnings.push('We weren’t completely sure which end of the scan is your head. If the model looks upside down, re-export it with Y (or Z) as the up axis.');

    const U = [0, 0, 0]; U[up] = upSign;
    const H1 = [0, 0, 0]; H1[h1] = 1;
    const H2 = [0, 0, 0]; H2[h2] = 1;
    const dot = (i, v) => P[i * 3] * v[0] + P[i * 3 + 1] * v[1] + P[i * 3 + 2] * v[2];
    const upMin = upSign > 0 ? mn[up] : -mx[up];

    // --- lateral axis: principal horizontal direction of the trunk + arms
    // (shoulders and A-pose arms spread side to side). Triangle area weighted.
    let sw = 0, sx = 0, sz = 0, sxx = 0, szz = 0, sxz = 0;
    const tri = (t, f) => {
      const a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
      const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2];
      const ux = P[b * 3] - ax, uy = P[b * 3 + 1] - ay, uz = P[b * 3 + 2] - az;
      const vx = P[c * 3] - ax, vy = P[c * 3 + 1] - ay, vz = P[c * 3 + 2] - az;
      const area = 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      const cx = ax + (ux + vx) / 3, cy = ay + (uy + vy) / 3, cz = az + (uz + vz) / 3;
      f(area, cx, cy, cz);
    };
    const nT = I.length / 3;
    const hgt = (cx, cy, cz) => (cx * U[0] + cy * U[1] + cz * U[2] - upMin) / L;
    for (let t = 0; t < nT; t++) {
      tri(t, (w, cx, cy, cz) => {
        const h = hgt(cx, cy, cz);
        if (h < 0.35 || h > 0.85 || !(w > 0)) return;
        const x = cx * H1[0] + cy * H1[1] + cz * H1[2], z = cx * H2[0] + cy * H2[1] + cz * H2[2];
        sw += w; sx += w * x; sz += w * z; sxx += w * x * x; szz += w * z * z; sxz += w * x * z;
      });
    }
    let lat = H1, sag = H2;
    if (sw > 0) {
      const mxv = sx / sw, mzv = sz / sw;
      const cxx = sxx / sw - mxv * mxv, czz = szz / sw - mzv * mzv, cxz = sxz / sw - mxv * mzv;
      const ang = 0.5 * Math.atan2(2 * cxz, cxx - czz);
      const c = Math.cos(ang), s = Math.sin(ang);
      lat = [c * H1[0] + s * H2[0], c * H1[1] + s * H2[1], c * H1[2] + s * H2[2]];
      sag = [-s * H1[0] + c * H2[0], -s * H1[1] + c * H2[1], -s * H1[2] + c * H2[2]];
    }

    // --- front: toes stick out forward of the shins.
    const slabCentroid = (lo, hi) => {
      let w = 0, z = 0;
      for (let t = 0; t < nT; t++) tri(t, (a, cx, cy, cz) => {
        const h = hgt(cx, cy, cz);
        if (h >= lo && h <= hi && a > 0) { w += a; z += a * (cx * sag[0] + cy * sag[1] + cz * sag[2]); }
      });
      return w > 0 ? z / w : NaN;
    };
    let frontSign = 0;
    const dFeet = slabCentroid(0, 0.04) - slabCentroid(0.08, 0.15);
    if (Number.isFinite(dFeet) && Math.abs(dFeet) > 0.01 * L) frontSign = Math.sign(dFeet);
    else {
      // fallback: posture — chest/bust sits forward of the buttocks
      const dPost = slabCentroid(0.69, 0.75) - slabCentroid(0.48, 0.53);
      if (Number.isFinite(dPost) && Math.abs(dPost) > 0.008 * L) {
        frontSign = Math.sign(dPost);
        warnings.push('We couldn’t see your feet clearly, so we guessed which way you’re facing from your posture. Front and back may be swapped in the 3D view (this doesn’t change your measurements).');
      } else {
        // keep the file's own convention: glTF faces +Z; Z-up files usually face -Y
        const pref = up === 2 ? [0, -1, 0] : [0, 0, 1];
        frontSign = sag[0] * pref[0] + sag[1] * pref[1] + sag[2] * pref[2] >= 0 ? 1 : -1;
        warnings.push('We couldn’t tell which way you’re facing in the scan. Front and back may be swapped in the 3D view (this doesn’t change your measurements).');
      }
    }
    const F = sag.map((v) => v * frontSign);
    const X = [U[1] * F[2] - U[2] * F[1], U[2] * F[0] - U[0] * F[2], U[0] * F[1] - U[1] * F[0]];

    // --- scale
    let scale, scaleSource;
    if (wanted !== null) { scale = wanted / L; scaleSource = 'height'; }
    else if (L >= 1.2 && L <= 2.2) { scale = 100; scaleSource = 'assumed-metres'; warnings.push(`We assumed your scan is in metres (it’s ${(L).toFixed(2)} m tall). Type your height for the most accurate result.`); }
    else if (L >= 120 && L <= 220) { scale = 1; scaleSource = 'assumed-cm'; warnings.push(`We assumed your scan is in centimetres (it’s ${Math.round(L)} cm tall). Type your height for the most accurate result.`); }
    else if (L >= 0.3 && L < 1.2) {
      return fail(`The scan looks like it isn’t a whole standing body — if it’s in metres, it’s only ${Math.round(L * 100)} cm tall. Scan yourself from head to feet, or type your height if the file uses other units.`);
    } else if (L >= 1200 && L <= 2200) {
      return fail(`We can’t be sure what units this scan uses (it’s ${Math.round(L)} units tall — maybe millimetres?). Please type your height in centimetres so we can scale it.`);
    } else {
      return fail(`We can’t tell what units this scan uses (it’s ${+L.toPrecision(3)} units tall). Please type your height in centimetres so we can scale it.`);
    }

    // --- transform to the normalized frame
    const nVert = used.length;
    const out = new Float32Array(nVert * 3);
    let yMin = Infinity;
    for (let i = 0; i < nVert; i++) {
      const y = dot(i, U) * scale;
      out[i * 3] = dot(i, X) * scale; out[i * 3 + 1] = y; out[i * 3 + 2] = dot(i, F) * scale;
      if (used[i] && y < yMin) yMin = y;
    }
    for (let i = 0; i < nVert; i++) out[i * 3 + 1] -= yMin;
    const welded = weld(out, I, 1e-3);
    if (welded.idx.length < 3) return fail('This file has no 3D surface in it.');
    const pos = welded.pos;

    let wMin = Infinity, wMax = -Infinity, dMin = Infinity, dMax = -Infinity, hMax = -Infinity;
    for (let i = 0; i < pos.length; i += 3) {
      if (pos[i] < wMin) wMin = pos[i]; if (pos[i] > wMax) wMax = pos[i];
      if (pos[i + 2] < dMin) dMin = pos[i + 2]; if (pos[i + 2] > dMax) dMax = pos[i + 2];
      if (pos[i + 1] > hMax) hMax = pos[i + 1];
    }
    const Hn = hMax;
    if (Hn < 2.0 * (dMax - dMin)) return fail('This doesn’t look like a standing person — it’s too deep for its height. Please upload a scan of your whole body standing upright.');

    // --- centre on the torso axis (centroid of the trunk cross-section)
    const slicer = new Slicer(pos, welded.idx);
    const axis = findAxis(slicer, Hn, [(wMin + wMax) / 2, (dMin + dMax) / 2]);
    let cx = (wMin + wMax) / 2, cz = (dMin + dMax) / 2;
    if (axis) { cx = axis[0]; cz = axis[1]; } else warnings.push('We couldn’t find a clear outline of your torso, so the scan may not measure well.');
    for (let i = 0; i < pos.length; i += 3) { pos[i] -= cx; pos[i + 2] -= cz; }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setIndex(new THREE.BufferAttribute(welded.idx, 1));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0xd8bfae, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }));
    mesh.name = 'body-scan';
    return { ok: true, mesh, heightCm: Hn, scaleApplied: scale, scaleSource, warnings };
  } catch (e) {
    return fail(`Something went wrong while preparing the scan. (${shortErr(e)})`);
  }
}

// Count, at a few levels 8–22 % in from each end of the up axis, how many
// sizeable separate loops the cross-section has. Two legs => that end is the
// feet. Returns +1 (feet at the min end), -1 (feet at the max end) or 0
// (can't tell, e.g. legs pressed together).
function endLegVote(P, I, used, up, h1, h2, upMin, L) {
  try {
    const n = used.length;
    const q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      q[i * 3] = P[i * 3 + h1]; q[i * 3 + 1] = P[i * 3 + up] - upMin; q[i * 3 + 2] = P[i * 3 + h2];
    }
    const w = weld(q, I, 1e-5 * L);
    const slicer = new Slicer(w.pos, w.idx);
    const minArea = 0.0004 * L * L; // ~ a 3.3 cm-wide loop on a 165 cm body
    const twoLoops = (y) => {
      const loops = slicer.loops(y, { maxGap: 0.015 * L }).map(analyzeLoop).filter((l) => l.area > minArea);
      if (loops.length < 2) return false;
      loops.sort((a, b) => b.area - a.area);
      const [a, b] = loops;
      // two similar-sized loops side by side (not a head with a hair bun)
      return b.area > 0.4 * a.area && Math.hypot(a.centroid[0] - b.centroid[0], a.centroid[1] - b.centroid[1]) > 0.03 * L;
    };
    let lo = 0, hi = 0;
    for (const f of [0.08, 0.11, 0.14, 0.17, 0.20, 0.22]) {
      if (twoLoops(f * L)) lo++;
      if (twoLoops((1 - f) * L)) hi++;
    }
    if (lo >= 3 && lo > hi + 1) return 1;
    if (hi >= 3 && hi > lo + 1) return -1;
    return 0;
  } catch {
    return 0;
  }
}

// Torso axis = average centroid of the biggest loop around the waist area.
function findAxis(slicer, H, guess) {
  const cs = [];
  for (const f of [0.55, 0.58, 0.61, 0.64]) {
    const loops = slicer.loops(f * H).map(analyzeLoop).filter((l) => l.area > 20);
    if (!loops.length) continue;
    let best = null;
    for (const l of loops) {
      const contains = guess && pointInPolygon(guess, l.pts);
      const score = l.area * (contains ? 2 : 1);
      if (!best || score > best.score) best = { l, score };
    }
    cs.push(best.l.centroid);
  }
  if (!cs.length) return null;
  cs.sort((a, b) => a[0] - b[0]);
  const mid = cs[Math.floor(cs.length / 2)];
  // average of those close to the median (robust to one odd slice)
  const near = cs.filter((c) => Math.hypot(c[0] - mid[0], c[1] - mid[1]) < 6);
  return [near.reduce((s, c) => s + c[0], 0) / near.length, near.reduce((s, c) => s + c[1], 0) / near.length];
}

// ===========================================================================
// Measuring

function geometryArrays(meshOrGeom) {
  const g = meshOrGeom && (meshOrGeom.isBufferGeometry ? meshOrGeom : meshOrGeom.geometry);
  if (!g || !g.attributes || !g.attributes.position) return null;
  const pa = g.attributes.position;
  let pos;
  if (pa.isInterleavedBufferAttribute || !(pa.array instanceof Float32Array) || pa.itemSize !== 3) {
    pos = new Float32Array(pa.count * 3);
    for (let i = 0; i < pa.count; i++) { pos[i * 3] = pa.getX(i); pos[i * 3 + 1] = pa.getY(i); pos[i * 3 + 2] = pa.getZ(i); }
  } else pos = pa.array;
  let idx;
  if (g.index) idx = g.index.array instanceof Uint32Array ? g.index.array : Uint32Array.from(g.index.array);
  else {
    const n = Math.floor(pa.count / 3) * 3;
    idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
  }
  if (!g.index) return weld(pos, idx, 1e-3);
  return { pos, idx };
}

export function measureBody(mesh, opts = {}) {
  try {
    const arr = geometryArrays(mesh);
    if (!arr || arr.idx.length < 3) return fail('There’s no 3D surface to measure.');
    const step = opts.step > 0 ? opts.step : STEP;
    const slicer = new Slicer(arr.pos, arr.idx);
    const H = slicer.y1 - Math.min(0, slicer.y0);
    if (Math.abs(slicer.y0) > 2) return fail('The scan needs to be prepared (normalized) before it can be measured.');
    if (H < 100 || H > 240) return fail(`The scan looks like it isn’t a whole standing body — it’s ${Math.round(H)} cm tall after scaling.`);

    const axis = findAxis(slicer, H, [0, 0]);
    if (!axis) return fail('We couldn’t find your torso in the scan. Make sure the scan shows your whole body, standing, from head to feet.');

    const notes = [];
    let level = 0; // 0 good, 1 check, 2 poor: the worst over the skirt figures
    // each skirt figure's own level, and the figures each note is about
    const coreFig = Object.fromEntries(CORE_FIGURES.map((k) => [k, 0]));
    const coreNoteFigs = {};
    // a note naming the waist (not the whole scan, nor its roughness) means
    // the waist level may be off too, and back length and body rise with it
    let waistDoubt = false;
    const flag = (lv, note, figs = CORE_FIGURES) => {
      level = Math.max(level, lv);
      if (figs !== CORE_FIGURES && figs.includes('waist') && note !== ROUGH_NOTE) waistDoubt = true;
      for (const k of figs) if (k in coreFig) coreFig[k] = Math.max(coreFig[k], lv); // limb figures named here get their level in measureLimbs
      if (note && !notes.includes(note)) { notes.push(note); coreNoteFigs[note] = figs.slice(); }
    };

    const cache = new Map();
    const slice = (y) => {
      const key = Math.round(y * 100);
      if (cache.has(key)) return cache.get(key);
      const loops = slicer.loops(y).map(analyzeLoop).filter((l) => l.perimeter > 1.5 && l.area > 0.5);
      let torso = null;
      for (const l of loops) if (l.area > 20 && pointInPolygon(axis, l.pts) && (!torso || l.area > torso.area)) torso = l;
      const info = { y, loops, torso, girth: torso ? torso.hullPerimeter : NaN };
      cache.set(key, info);
      return info;
    };
    const grid = (lo, hi) => { const ys = []; for (let y = lo; y <= hi + 1e-9; y += step) ys.push(y); return ys; };

    // --- crotch: highest level where the trunk splits into two legs. Found
    // from the leg gap itself (the two biggest loops near the body, side by
    // side and of similar size), not from the torso axis: a body leaning a
    // little to one side, or standing with its weight on one leg, would
    // otherwise keep the axis inside one leg and push the crotch down.
    const legPair = (s) => {
      const big = s.loops.filter((l) => l.area > 40 && Math.abs(l.centroid[0] - axis[0]) < 30).sort((a, b) => b.area - a.area);
      if (big.length < 2 || big[1].area < 0.4 * big[0].area) return null;
      const [L, R] = big[0].centroid[0] < big[1].centroid[0] ? [big[0], big[1]] : [big[1], big[0]];
      if (R.minX - L.maxX < -1) return null; // overlapping, not side by side (legs pressed together)
      return { L, R, x: (L.maxX + R.minX) / 2 };
    };
    let crotchY = null, crotchX = axis[0];
    {
      const ys = grid(BANDS.crotchSearch[0] * H, BANDS.crotchSearch[1] * H).reverse();
      for (let i = 0; i < ys.length - 1; i++) {
        const p = legPair(slice(ys[i]));
        if (p && legPair(slice(ys[i + 1]))) { crotchY = ys[i] + step / 2; crotchX = p.x; break; }
      }
      // older rule (the axis falls between the legs), for scans the pair test misses
      for (let i = 0; crotchY === null && i < ys.length - 1; i++) {
        const s = slice(ys[i]);
        if (s.torso) continue;
        const legs = s.loops.filter((l) => l.area > 15 && Math.abs(l.centroid[0] - axis[0]) < 25);
        const left = legs.some((l) => l.centroid[0] < axis[0]), right = legs.some((l) => l.centroid[0] > axis[0]);
        if (left && right && !slice(ys[i + 1]).torso) crotchY = ys[i] + step / 2;
      }
    }
    // --- does this look like a person at all? The head is far narrower than
    // the trunk (head ~55–60 cm round vs hips ~90–130 cm).
    let headG = 0;
    for (let y = 0.88 * H; y <= 0.96 * H; y += 1) {
      for (const l of slicer.loops(y).map(analyzeLoop)) if (l.area > 5) headG = Math.max(headG, l.hullPerimeter);
    }
    const trunkG = Math.max(slice(0.5 * H).girth || 0, slice(0.62 * H).girth || 0, slice(0.72 * H).girth || 0);
    const headTooBig = trunkG > 0 && headG > 0.8 * trunkG;
    if (crotchY === null && headTooBig) {
      return fail('This doesn’t look like a person standing — we couldn’t find a head, a waist or two legs. Please upload a scan of your whole body, standing with feet slightly apart.');
    }
    if (headTooBig) flag(2, 'We couldn’t find a clear head and neck at the top of the scan, so the body heights may be off. Make sure the scan includes your whole body, from head to feet.');
    const crotchFound = crotchY !== null;
    // Touching inner thighs: the scan fuses them into one loop for some way
    // under the crotch, so the gap between the legs opens lower down and the
    // body rise reads too deep (6-15 cm). Find the crotch as the foot of the
    // climb where the trunk fills out (see FULL_RATIO); a normal crotch,
    // rounding up into the trunk, starts climbing within 1-1.5 cm of the gap.
    let thighsTouch = false, crotchUnclear = false;
    if (crotchFound) {
      const prof = [];
      const yMax = Math.min(crotchY + PINCH_MAX_H * H, BANDS.crotchSearch[1] * H);
      for (let y = crotchY + step / 2; y <= yMax; y += step) {
        const m = midDepth(slice(y), crotchX);
        if (!m) break;
        prof.push({ y, mid: m.mid, ratio: m.ratio });
        if (m.ratio >= FULL_RATIO) break;
      }
      // median of three against a noisy surface
      const mid = prof.map((p, i) => (i > 0 && i < prof.length - 1 ? [prof[i - 1].mid, p.mid, prof[i + 1].mid].sort((a, b) => a - b)[1] : p.mid));
      const top = prof.length - 1, k = Math.max(1, Math.round(1 / step));
      if (top >= 0 && prof[top].ratio >= FULL_RATIO) {
        let i = top;
        while (i - k >= 0 && mid[i] - mid[i - k] >= CLIMB_SLOPE) i--;
        // climbing right from the gap: a clean crotch, left where it is. A
        // crotch fused for a centimetre or two moves up without a note.
        if (i - k >= 0) {
          thighsTouch = prof[i].y - crotchY > PINCH_RUN_CM;
          crotchY = prof[i].y - step / 2;
        }
      } else if (prof.length * step > PINCH_RUN_CM) {
        crotchUnclear = true; // one loop all the way up the search: no crotch to be sure of
      }
    }
    if (!crotchFound) {
      crotchY = 0.47 * H; // a typical crotch height, only to place the hip search
      flag(1, 'We couldn’t see a clear gap between your legs, so the hip level is estimated and the body rise and thigh figures are missing. Standing with feet slightly apart helps.', ['hip', 'hipDepth', 'bodyRise', 'thigh']);
    }

    // --- profile helpers
    const profile = (lo, hi) => grid(lo, hi).map(slice);
    const smoothG = (arr, i) => {
      const v = [arr[i - 1], arr[i], arr[i + 1]].filter((s) => s && Number.isFinite(s.girth)).map((s) => s.girth).sort((a, b) => a - b);
      return v.length ? v[Math.floor(v.length / 2)] : NaN;
    };
    const pick = (prof, better) => {
      let best = -1, bv = NaN;
      for (let i = 0; i < prof.length; i++) {
        const g = smoothG(prof, i);
        if (!Number.isFinite(g) || !Number.isFinite(prof[i].girth)) continue;
        if (best < 0 || better(g, bv)) { best = i; bv = g; }
      }
      return best;
    };
    const missing = (prof) => prof.filter((s) => !s.torso).length;
    const maxJump = (prof) => {
      let j = 0;
      for (let i = 1; i < prof.length; i++) {
        const a = prof[i - 1].girth, b = prof[i].girth;
        if (Number.isFinite(a) && Number.isFinite(b)) j = Math.max(j, Math.abs(b - a) / Math.min(a, b));
      }
      return j;
    };

    // --- hip: biggest girth between the crotch and ~0.55 H
    let hipLo = Math.max(BANDS.hip[0] * H, crotchY + 1), hipHi = BANDS.hip[1] * H;
    if (hipHi - hipLo < 3) { hipLo = hipHi - 3; flag(1, 'Your crotch looks unusually high in the scan, so the hip level may be off.', ['hip', 'hipDepth']); }
    const hipProf = profile(hipLo, hipHi);
    const iHip = pick(hipProf, (g, b) => g > b);
    if (iHip < 0) return fail('We couldn’t find your hips in the scan. Make sure the scan shows your whole body, standing, with feet slightly apart.');
    const hip = hipProf[iHip];

    // --- waist: narrowest girth between ~0.58 and 0.66 H, above the hip
    const waistProf = profile(Math.max(BANDS.waist[0] * H, hip.y + 3), BANDS.waist[1] * H);
    const iWaist = pick(waistProf, (g, b) => g < b);
    if (iWaist < 0) return fail('We couldn’t find your waist in the scan. The middle of your body may be missing — try scanning again.');
    const waist = waistProf[iWaist];
    // back length and body rise are measured from the waist level too
    if (iWaist <= 1 || iWaist >= waistProf.length - 2) flag(1, 'Your waist doesn’t show a clear narrowest point, so we measured at the usual waist height. You may want to check it with a tape.', ['waist', 'hipDepth', 'skirtLength']);

    // --- armpit: a sudden widening of the trunk loop above the bust band
    let bustHi = BANDS.bust[1] * H;
    let armsMergedLow = false;
    let cleanBelowArms = null; // the last trunk loop under arms that merge into it
    {
      const prof = profile(Math.max(BANDS.bust[0] * H, waist.y + 3) - 2, 0.8 * H);
      for (let i = 1; i < prof.length; i++) {
        const a = prof[i - 1].torso, b = prof[i].torso;
        if (!a || !b) continue;
        if (b.width - a.width > 2.5 && b.width > a.width * 1.08) {
          if (prof[i].y <= 0.70 * H) armsMergedLow = true;
          else if (prof[i].y - 1 < bustHi) { bustHi = prof[i].y - 1; cleanBelowArms = a; }
          break;
        }
      }
    }
    const bustLo = Math.max(BANDS.bust[0] * H, waist.y + 3);
    const bustProf = profile(bustLo, Math.max(bustLo + 2, bustHi));
    // On a single-surface scan the arms can merge into the trunk inside the
    // bust band, which stops the search below the fullest point and reads
    // the bust 3-5 cm small. Above the merge, cut the arms off the trunk loop
    // at the trunk's own width just under it (the side of the bust is nearly
    // upright there) and keep searching up to the top of the band.
    if (cleanBelowArms) {
      const c = cleanBelowArms;
      // cut only a side whose edge jumps out from one cut to the next (an
      // arm joining): with one arm in, or a trunk that widens a little
      // higher up, the clear side stays whole
      let prev = null, cutL = false, cutR = false;
      for (let y = bustProf[bustProf.length - 1].y + step; y <= BANDS.bust[1] * H + 1e-9; y += step) {
        const s = slice(y);
        if (s.torso && prev) {
          if (prev.minX - s.torso.minX > ARM_JOIN_CM) cutL = true;
          if (s.torso.maxX - prev.maxX > ARM_JOIN_CM) cutR = true;
        }
        if (s.torso) prev = s.torso;
        if (!s.torso || (!cutL && !cutR)) { bustProf.push(s); continue; }
        const lo = cutL ? c.minX - ARM_TRIM_CM : -Infinity, hi = cutR ? c.maxX + ARM_TRIM_CM : Infinity;
        const pts = clipX(s.torso.pts, lo, hi);
        if (pts.length < 3) break;
        const torso = analyzeLoop({ pts, gap: s.torso.gap, maxGap: s.torso.maxGap });
        bustProf.push({ y, loops: s.loops, torso, girth: torso.hullPerimeter, trimmed: true });
      }
    }
    const iBust = pick(bustProf, (g, b) => g > b);
    if (iBust < 0) return fail('We couldn’t find your chest in the scan. Make sure your upper body is fully scanned.');
    const bust = bustProf[iBust];
    if (bust.trimmed) flag(1, BUST_TRIM_NOTE, ['bust']);

    // --- knee: narrowest leg girth between ~0.24 and 0.32 H
    let kneeY = null;
    {
      const ys = grid(BANDS.knee[0] * H, Math.min(BANDS.knee[1] * H, crotchY - 5));
      const lg = ys.map((y) => {
        const s = slice(y);
        const cand = s.loops.filter((l) => l.area > 10 && !pointInPolygon(axis, l.pts) && Math.abs(l.centroid[0] - axis[0]) < 25);
        const L = cand.filter((l) => l.centroid[0] < axis[0]).sort((a, b) => b.area - a.area)[0];
        const R = cand.filter((l) => l.centroid[0] > axis[0]).sort((a, b) => b.area - a.area)[0];
        const g = [L, R].filter(Boolean).map((l) => l.hullPerimeter);
        return g.length ? g.reduce((a, b) => a + b, 0) / g.length : NaN;
      });
      const sm = lg.map((_, i) => {
        const v = [lg[i - 1], lg[i], lg[i + 1]].filter(Number.isFinite);
        return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN;
      });
      let bi = -1;
      for (let i = 0; i < sm.length; i++) if (Number.isFinite(sm[i]) && (bi < 0 || sm[i] < sm[bi])) bi = i;
      if (bi >= 2 && bi <= sm.length - 3) {
        const below = Math.max(...sm.slice(0, bi).filter(Number.isFinite));
        const above = Math.max(...sm.slice(bi + 1).filter(Number.isFinite));
        if (below > sm[bi] * 1.01 && above > sm[bi] * 1.01) kneeY = ys[bi];
      }
    }
    if (kneeY === null) {
      kneeY = BANDS.kneeDefault * H;
      notes.push('We couldn’t pinpoint your knees in the scan, so knee height (and skirt length) is estimated from your height.');
    }

    // --- quality checks
    const ARMS_NOTE = 'Your arms may be touching your sides at bust level — the bust figure may be too big. Re-scan with arms slightly out, or type your bust measurement.';
    const bt = bust.torso, ht = hip.torso;
    // sideNotch: arms merged into the trunk all the way down (a single-surface
    // scan with the arms by the sides) pass the other tests on fuller bodies
    // but leave armpit creases in the sides of the bust loop
    if (armsMergedLow || bt.width > 1.7 * bt.depth || bt.width > 1.15 * ht.width || maxJump(bustProf) > 0.08 || sideNotch(bt, axis[0]) > NOTCH_CM) flag(2, ARMS_NOTE, ['bust']);
    const touching = (s, name, noteTouch) => {
      const hull = s.torso.hull;
      for (const l of s.loops) {
        if (l === s.torso || l.area < 3 || pointInPolygon(l.centroid, s.torso.pts)) continue;
        let inside = 0, dmin = Infinity;
        for (const p of l.pts) {
          if (pointInPolygon(p, hull)) inside++;
          for (let i = 0; i < hull.length; i++) dmin = Math.min(dmin, distToSegment(p, hull[i], hull[(i + 1) % hull.length]));
        }
        if (inside > 0) return flag(name === 'bust' ? 2 : 1, noteTouch, [name]);
        // near but still a separate loop: the hull girth doesn't include it,
        // so only warn when it is close enough that a real (noisier) scan may
        // have fused it in places. At the bust an A-pose arm often hangs ~1 cm
        // off the side; that alone doesn't make the bust figure too big.
        if (dmin < (name === 'bust' ? 0.5 : 1.5)) return flag(1, noteTouch, [name]);
      }
    };
    const WAIST_NOTE = 'Your arms or hands seem to touch your body at waist level — the waist figure may be too big. Re-scan with arms slightly out, or check it with a tape.';
    const HIP_NOTE = 'Your hands seem to touch your hips in the scan — the hip figure may be too big. Re-scan with hands away from your body, or check it with a tape.';
    if (!bust.trimmed) touching(bust, 'bust', ARMS_NOTE); // a trimmed bust has its arms cut off already
    touching(waist, 'waist', WAIST_NOTE);
    touching(hip, 'hip', HIP_NOTE);
    // on a single surface a hand or forearm resting on the body is part of
    // the trunk loop, so touching() can't see it; it leaves creases in the
    // sides, as the arms do at the bust (8-18 cm too big on test bodies)
    if (sideNotch(waist.torso, axis[0]) > NOTCH_CM) flag(2, WAIST_NOTE, ['waist']);
    if (sideNotch(ht, axis[0]) > NOTCH_CM) flag(2, HIP_NOTE, ['hip']);
    // a rough surface (a noisy scan, or creased clothes) makes every tape
    // girth read big: 1.5-3 cm at a roughness over ROUGH_CM on test bodies
    const rough = Math.max(...[bt, waist.torso, ht].map((l) => smoothLoop(l).rough)) > ROUGH_CM;
    if (rough) flag(1, ROUGH_NOTE, ['bust', 'waist', 'hip', 'upperArm', 'thigh']);

    for (const [name, s, prof] of [['bust', bust, bustProf], ['waist', waist, waistProf], ['hip', hip, hipProf]]) {
      const g = s.torso.maxGap;
      if (g > 6) flag(2, `There’s a big hole in the scan around your ${name}, so the ${name} figure is unreliable. Try scanning again, covering that area.`, [name]);
      else if (g > 1) flag(1, `We had to patch a small hole in the scan around your ${name}. The ${name} figure should be close, but check it if it looks off.`, [name]);
      if (missing(prof) > prof.length / 3) flag(1, `Parts of the scan around your ${name} were hard to read. Check the ${name} figure with a tape if it looks off.`, [name]);
      if (name !== 'bust' && maxJump(prof) > 0.06) flag(1, `The scan surface looks uneven around your ${name}. Check the ${name} figure with a tape if it looks off.`, [name]);
    }
    const g = { bust: bust.girth, waist: waist.girth, hip: hip.girth };
    for (const k of Object.keys(RANGES)) {
      if (g[k] < RANGES[k][0] || g[k] > RANGES[k][1]) flag(2, `The ${k} came out at ${Math.round(g[k])} cm, which is outside the usual human range — the scan may be scaled wrongly or incomplete. Check your height and the scan.`);
    }
    if (g.waist > 1.25 * Math.max(g.bust, g.hip)) flag(1, 'Your waist came out much bigger than your bust and hips — please double-check these figures.', ['bust', 'waist', 'hip']);
    notes.push('Hip depth is measured straight down from waist to hip level (a tape following your curve reads slightly more).');

    // --- upper-body and trouser figures (never fail the whole measurement)
    let limbs;
    try {
      limbs = measureLimbs({ arr, slicer, slice, axis, H, crotchY, crotchX, crotchFound, thighsTouch, crotchUnclear, rough, waistDoubt, legPair, waist, bust, hip });
    } catch (e) {
      const note = `We couldn’t read your arms and legs from this scan, so the upper-arm, thigh, shoulder and arm figures are missing. (${shortErr(e)})`;
      limbs = { figures: {}, notes: [note], level: 1, slices: {}, figLevel: Object.fromEntries(LIMB_FIGURES.map((k) => [k, 1])), noteFigures: { [note]: LIMB_FIGURES.slice() } };
    }
    // The overall confidence stays about the skirt figures (height, bust,
    // waist, hip, hip depth, skirt length), as before the limb figures were
    // added: a scan without arms still reads 'good' for a skirt. The limb
    // figures get their own confidence each, and their notes say which.
    const coreLevel = level;
    const coreNotes = notes.slice();
    for (const n of limbs.notes) if (!notes.includes(n)) notes.push(n);

    const loopOut = (s) => {
      let pts = s.torso.pts;
      if (pts.length > 240) { const k = pts.length / 240; pts = Array.from({ length: 240 }, (_, i) => pts[Math.floor(i * k)]); }
      return { y: round1(s.y), loop: pts.map((p) => [round1(p[0] - axis[0]) + 0, round1(p[1] - axis[1]) + 0]) };
    };
    const measurements = {
      height: round05(H),
      bust: round05(g.bust),
      waist: round05(g.waist),
      hip: round05(g.hip),
      hipDepth: round05(waist.y - hip.y),
      skirtLength: round05(waist.y - kneeY),
      waistHeight: round05(waist.y),
      hipHeight: round05(hip.y),
      kneeHeight: round05(kneeY),
      upperArm: r05OrNull(limbs.figures.upperArm),
      thigh: r05OrNull(limbs.figures.thigh),
      shoulder: r05OrNull(limbs.figures.shoulder),
      backLength: r05OrNull(limbs.figures.backLength),
      armLength: r05OrNull(limbs.figures.armLength),
      bodyRise: r05OrNull(limbs.figures.bodyRise),
      crotchHeight: crotchFound && !limbs.crotchRejected ? round05(crotchY) : null,
    };
    return {
      ok: true,
      measurements,
      confidence: LEVELS[coreLevel],
      limbConfidence: LEVELS[Math.max(0, ...LIMB_FIGURES.filter((k) => measurements[k] !== null).map((k) => limbs.figLevel[k]))],
      figureConfidence: Object.fromEntries([
        ...CORE_FIGURES.map((k) => [k, LEVELS[coreFig[k]]]),
        ...LIMB_FIGURES.map((k) => [k, measurements[k] === null ? 'missing' : LEVELS[limbs.figLevel[k]]]),
      ]),
      notes,
      // which figures each note is about (skirt-figure notes name the skirt figures)
      noteFigures: Object.fromEntries([
        ...coreNotes.map((n) => [n, n.startsWith('Hip depth is measured') ? ['hipDepth'] : n.startsWith('We couldn’t pinpoint your knees') ? ['skirtLength'] : coreNoteFigs[n] || CORE_FIGURES]),
        ...limbs.notes.map((n) => [n, limbs.noteFigures[n] || LIMB_FIGURES.slice()]),
      ]),
      slices: { bust: loopOut(bust), waist: loopOut(waist), hip: loopOut(hip), ...limbs.slices },
      landmarks: limbs.landmarks || {},
    };
  } catch (e) {
    return fail(`Something went wrong while measuring the scan. (${shortErr(e)})`);
  }
}


// ===========================================================================
// Arms, legs, shoulders: figures for the bodice, sleeve and trouser modules.

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm3 = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Least-squares line x(y), z(y) through 3D points [x, y, z].
function fitLineY(pts) {
  const n = pts.length;
  let sy = 0, sx = 0, sz = 0, syy = 0, sxy = 0, szy = 0;
  for (const [x, y, z] of pts) { sy += y; sx += x; sz += z; syy += y * y; sxy += x * y; szy += z * y; }
  const den = n * syy - sy * sy;
  if (n < 3 || Math.abs(den) < 1e-9) return null;
  const bx = (n * sxy - sx * sy) / den, bz = (n * szy - sz * sy) / den;
  return { ax: (sx - bx * sy) / n, bx, az: (sz - bz * sy) / n, bz };
}

// A slicer whose cutting planes are square to direction n (planes n.(v - O) = s).
// Only triangles accepted by keep(centroid) are used. Loop points are in the
// plane's own [u, w] coordinates, with (0, 0) on the line through O along n.
function planeSlicer(pos, idx, O, n, keep) {
  const u = norm3(Math.abs(n[0]) < 0.9 ? sub3([1, 0, 0], n.map((c) => c * n[0])) : sub3([0, 0, 1], n.map((c) => c * n[2])));
  const w = cross3(n, u);
  const nV = pos.length / 3;
  const q = new Float32Array(pos.length);
  for (let i = 0; i < nV; i++) {
    const v = [pos[i * 3] - O[0], pos[i * 3 + 1] - O[1], pos[i * 3 + 2] - O[2]];
    q[i * 3] = dot3(v, u); q[i * 3 + 1] = dot3(v, n); q[i * 3 + 2] = dot3(v, w);
  }
  const kept = [];
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const cen = [(pos[a] + pos[b] + pos[c]) / 3, (pos[a + 1] + pos[b + 1] + pos[c + 1]) / 3, (pos[a + 2] + pos[b + 2] + pos[c + 2]) / 3];
    if (keep(cen)) kept.push(idx[t], idx[t + 1], idx[t + 2]);
  }
  if (kept.length < 3) return null;
  const slicer = new Slicer(q, Uint32Array.from(kept));
  const to3D = (s, p) => [O[0] + s * n[0] + p[0] * u[0] + p[1] * w[0], O[1] + s * n[1] + p[0] * u[1] + p[1] * w[1], O[2] + s * n[2] + p[0] * u[2] + p[1] * w[2]];
  return { slicer, u, w, to3D };
}

// Smallest distance from any point of loop `a` to loop `b` (sampled), or 0
// when one sits inside the other.
function loopGap(a, b) {
  let d = Infinity;
  const bp = b.pts.length > 160 ? b.pts.filter((_, i) => i % Math.ceil(b.pts.length / 160) === 0) : b.pts;
  for (const p of a.pts) {
    if (pointInPolygon(p, b.pts)) return 0;
    for (const q of bp) { const e = Math.hypot(p[0] - q[0], p[1] - q[1]); if (e < d) d = e; }
  }
  for (const q of bp) if (pointInPolygon(q, a.pts)) return 0;
  return d;
}

function measureLimbs({ arr, slicer, slice, axis, H, crotchY, crotchX, crotchFound, thighsTouch, crotchUnclear, rough, waistDoubt, legPair, waist, bust, hip }) {
  const figures = {}, notes = [], slices = {}, landmarks = {};
  // per-figure confidence: 0 good, 1 check, 2 poor; every limb note names the
  // figures it is about, so a caller using only some figures can tell
  const figLevel = Object.fromEntries(LIMB_FIGURES.map((k) => [k, 0]));
  const noteFigures = {};
  let level = 0;
  const flag = (lv, note, figs) => {
    level = Math.max(level, lv);
    for (const k of figs) figLevel[k] = Math.max(figLevel[k], lv);
    if (note && !notes.includes(note)) { notes.push(note); noteFigures[note] = figs.slice(); }
  };

  // ---- thigh: one leg loop 5 cm below the crotch
  {
    const y = crotchY - 5;
    const s = slice(y);
    const legs = [];
    const pair = legPair(s);
    // touching thighs fused into one pinched loop: split it down the middle.
    // Each half's hull closes straight across the contact, as a tape does.
    let fusedLegs = null;
    const pinch = !pair && crotchFound ? midDepth(s, crotchX) : null;
    if (pinch && (thighsTouch || pinch.ratio < PINCH_RATIO)) {
      fusedLegs = pinch.loop;
      const R = analyzeLoop({ pts: clipX(fusedLegs.pts, crotchX, Infinity), gap: 0, maxGap: 0 });
      const L = analyzeLoop({ pts: clipX(fusedLegs.pts, -Infinity, crotchX), gap: 0, maxGap: 0 });
      legs.push({ side: 1, loop: R }, { side: -1, loop: L });
    }
    if (pair) {
      legs.push({ side: 1, loop: pair.R }, { side: -1, loop: pair.L });
    } else if (!fusedLegs) {
      for (const side of [1, -1]) {
        const cand = s.loops.filter((l) => l.area > 30 && !pointInPolygon([crotchX, axis[1]], l.pts) && side * (l.centroid[0] - crotchX) > 0 && Math.abs(l.centroid[0] - crotchX) < 30);
        cand.sort((a, b) => b.area - a.area);
        if (cand[0]) legs.push({ side, loop: cand[0] });
      }
    }
    if (!crotchFound) {
      // the thigh level hangs off the crotch: without one there is no thigh figure
    } else if (!legs.length || (!pair && !fusedLegs && s.torso)) {
      flag(1, 'We couldn’t see your two legs separately just below the crotch, so the thigh figure is missing. Standing with feet slightly apart helps — or measure your thigh with a tape.', ['thigh']);
    } else {
      let touch = false;
      for (const g of legs) {
        for (const l of s.loops) {
          if (l === g.loop || l === fusedLegs || legs.some((o) => o.loop === l) || l.area < 2) continue;
          if (loopGap(l, g.loop) < TOUCH_CM) touch = true;
        }
      }
      const gs = legs.map((g) => g.loop.hullPerimeter);
      figures.thigh = gs.reduce((a, b) => a + b, 0) / gs.length;
      if (legs.length === 1) flag(1, 'Only one leg was clear just below the crotch, so the thigh figure comes from that leg alone.', ['thigh']);
      else if (Math.abs(gs[0] - gs[1]) > 0.08 * figures.thigh) flag(1, 'Your two thighs came out quite different in the scan — check the thigh figure with a tape.', ['thigh']);
      if (touch) flag(1, 'Your hands seem to touch your thighs in the scan — the thigh figure may be off. Re-scan with hands away from your legs, or check it with a tape.', ['thigh']);
      const best = legs[0];
      slices.thigh = { y: round1(y), side: best.side > 0 ? 'left' : 'right', loop: best.loop.pts.filter((_, i, a) => a.length <= 240 || i % Math.ceil(a.length / 240) === 0).map((p) => [round1(p[0] - axis[0]) + 0, round1(p[1] - axis[1]) + 0]) };
    }
  }

  if (thighsTouch) flag(1, THIGHS_TOUCH_NOTE, ['bodyRise', 'thigh']);
  // notes made with the skirt figures, which also name these
  if (rough) flag(1, null, ['upperArm', 'thigh']);

  // ---- leaning to one side, or standing with the weight on one leg: the
  // crotch is found from the leg gap, so it stays right, but the legs' angle
  // changes the thigh cut and the waist-to-crotch height a little
  if (crotchFound) {
    const lean = Math.abs(Math.atan2(bust.torso.centroid[0] - hip.torso.centroid[0], bust.y - hip.y)) * 180 / Math.PI;
    if (lean > 1.5 || Math.abs(crotchX - axis[0]) > 2.5) {
      flag(1, 'You seem to lean, or stand with your weight on one leg, in the scan — the body rise and thigh figures may be a little off. Standing straight with your weight on both feet helps.', ['bodyRise', 'thigh']);
    }
  }

  // ---- neck: the narrowest loop round the body axis between 0.80 and 0.92 H
  let neck = null;
  for (let y = 0.80 * H; y <= 0.92 * H; y += 0.5) {
    const loops = slicer.loops(y).map(analyzeLoop).filter((l) => l.area > 20 && pointInPolygon([axis[0], l.centroid[1]], l.pts) && Math.abs(l.centroid[0] - axis[0]) < 6);
    const l = loops.sort((a, b) => b.area - a.area)[0];
    if (l && l.width < 30 && (!neck || l.hullPerimeter < neck.g)) neck = { y, g: l.hullPerimeter };
  }

  // ---- front-view outline x_max(y) for each side, from the neck down past the shoulder
  const outlineAt = (y, side) => {
    let best = null;
    for (const l of slicer.loops(y).map(analyzeLoop)) {
      if (l.area < 1) continue;
      for (const p of l.pts) { const x = side * (p[0] - axis[0]); if (!best || x > best[0]) best = [x, p[1]]; }
    }
    return best;
  };
  const shoulderSide = (side) => {
    if (!neck) return null;
    const dy = 0.25;
    const pts = [];
    for (let y = neck.y; y >= neck.y - 0.2 * H; y -= dy) { const o = outlineAt(y, side); pts.push(o ? { y, x: o[0], z: o[1] } : null); }
    // width gained per cm going down, over +-0.5 cm
    const k = Math.round(0.5 / dy);
    const gain = (i) => (pts[i + k] && pts[i - k] ? (pts[i + k].x - pts[i - k].x) / (2 * k * dy) : NaN);
    let iNeck = -1, iSh = -1;
    for (let i = k; i < pts.length - k; i++) {
      const g = gain(i);
      if (!Number.isFinite(g)) continue;
      if (iNeck < 0) { if (g > 1) iNeck = i; continue; }
      // the outer shoulder edge is never more than ~0.13 H out from the neck
      // point (about 21 cm on a 165 cm body with thick arms at 45 degrees). Beyond
      // that the outline is a raised arm, and the first steep step there is
      // the elbow or the fingertips, not the shoulder.
      if (pts[i] && pts[i].x > pts[iNeck].x + SHOULDER_REACH_H * H) break;
      if (g < 1 && pts[i].x > pts[iNeck].x + 0.03 * H) {
        // stays steep for the next centimetre
        let ok = true;
        for (let j = i + 1; j <= i + 4 * k && j < pts.length - k; j++) if (gain(j) > 1.2) ok = false;
        if (ok) { iSh = i; break; }
      }
    }
    if (iNeck < 0) return null;
    const P = (i) => [axis[0] + side * pts[i].x, pts[i].y, pts[i].z];
    // neck point found but no shoulder edge (arms raised high, or a T-pose):
    // the back length only needs the neck point, so keep it
    if (iSh < 0) return { neckPoint: P(iNeck), shoulderPoint: null, outerPoint: null };
    // iSh is the outer edge of the shoulder, over the deltoid. The shoulder
    // point a pattern cutter means (the bony tip, where the shoulder seam
    // ends) is further in: where the straight shoulder slope ends and the
    // outline starts rounding down over the arm. Fit the slope over the inner
    // part of the shoulder, then take the first point that is clearly (20
    // degrees) steeper than it.
    const xMid = (pts[iNeck].x + pts[iSh].x) / 2;
    let iA = iNeck + 2 * k, iB = iA;
    while (iB < iSh && pts[iB] && pts[iB].x < xMid) iB++;
    let iTip = iSh;
    if (iB > iA + 1 && pts[iA] && pts[iB] && pts[iB].x - pts[iA].x > 1) {
      const slope = Math.atan2(pts[iA].y - pts[iB].y, pts[iB].x - pts[iA].x); // below horizontal
      const gT = 1 / Math.tan(Math.min(Math.PI / 2 - 0.05, slope + (20 * Math.PI) / 180));
      for (let i = iB; i < iSh; i++) {
        const g = gain(i);
        if (Number.isFinite(g) && g < gT) { iTip = i; break; }
      }
    }
    // no rounding-over found inside the outer edge: the "edge" is not a
    // shoulder (a raised arm's elbow or hand), so don't guess a point
    if (iTip === iSh) return { neckPoint: P(iNeck), shoulderPoint: null, outerPoint: null };
    return { neckPoint: P(iNeck), shoulderPoint: P(iTip), outerPoint: P(iSh) };
  };
  const sh = { 1: shoulderSide(1), [-1]: shoulderSide(-1) };
  // plausibility gate: a shoulder far from what the bust predicts (Fit
  // Standard: 0.0115 x bust + 11, about 12 cm for a 90 cm bust; real bodies
  // spread +-2-3 cm) is a misread, not a body. Drop the shoulder point (and so
  // the arm length) but keep the neck point for the back length.
  const shExpected = 0.0115 * bust.girth + 11;
  let shRejected = false;
  for (const side of [1, -1]) {
    const s = sh[side];
    if (!s || !s.shoulderPoint) continue;
    const len = dist3(s.neckPoint, s.shoulderPoint);
    if (len < SHOULDER_RANGE_CM[0] || len > SHOULDER_RANGE_CM[1] || Math.abs(len - shExpected) > SHOULDER_TOL_CM) {
      sh[side] = { neckPoint: s.neckPoint, shoulderPoint: null, outerPoint: null };
      shRejected = true;
    }
  }
  const necks = [sh[1], sh[-1]].filter(Boolean);
  const shBoth = necks.filter((s) => s.shoulderPoint);
  if (necks.length) {
    const napeY = necks.reduce((a, s) => a + s.neckPoint[1], 0) / necks.length;
    figures.backLength = napeY - waist.y;
    landmarks.neckPoints = necks.map((s) => s.neckPoint.map(round1));
  } else {
    flag(1, 'We couldn’t make out your neck in the scan, so the shoulder, back length and arm length figures are missing. Tie long hair up so your neck shows clearly.', ['shoulder', 'backLength', 'armLength']);
  }
  if (shBoth.length) {
    figures.shoulder = shBoth.reduce((a, s) => a + dist3(s.neckPoint, s.shoulderPoint), 0) / shBoth.length;
    landmarks.shoulderPoints = shBoth.map((s) => s.shoulderPoint.map(round1));
    if (shBoth.length === 2 && Math.abs(dist3(sh[1].neckPoint, sh[1].shoulderPoint) - dist3(sh[-1].neckPoint, sh[-1].shoulderPoint)) > 2) {
      flag(1, 'Your two shoulders came out quite different in the scan — check the shoulder figure with a tape.', ['shoulder', 'armLength']);
    }
    if (shBoth.length === 1) flag(1, 'Only one shoulder was clear in the scan, so the shoulder figure comes from that side alone.', ['shoulder']);
  } else if (necks.length) {
    flag(1, shRejected
      ? 'Your shoulder line didn’t read clearly in the scan (it came out far from a usual shoulder for your bust), so the shoulder and arm length figures are missing. Stand in an A-pose with your arms about 30 degrees from your body, or measure them with a tape.'
      : 'We couldn’t make out where your shoulders end in the scan — usually because the arms are raised too high — so the shoulder and arm length figures are missing. Stand in an A-pose with your arms about 30 degrees from your body, or measure them with a tape.', ['shoulder', 'armLength']);
  }

  // ---- arms: follow each arm down in horizontal slices, fit its axis, then cut square to it
  const arms = [];
  for (const side of [1, -1]) {
    const shs = sh[side] && sh[side].shoulderPoint ? sh[side] : null;
    const yTop = shs ? shs.outerPoint[1] - 6 : Math.min(0.78 * H, bust.y + 8);
    const yLock = Math.max(crotchY + 3, waist.y - 15);
    let prev = null, vel = [0, 0], missed = 0;
    const track = [], gapYs = [];
    let armTouch = 0, armSeen = 0;
    const areas = [];
    for (let y = yTop; y > 1; y -= 1) {
      const s = slice(y);
      const torsoW = s.torso ? (side > 0 ? s.torso.maxX : -s.torso.minX) - side * axis[0] : 0;
      const cand = s.loops.filter((l) => l !== s.torso && l.area > 1.5 && l.area < 300 && !pointInPolygon(axis, l.pts) && side * (l.centroid[0] - axis[0]) > 0);
      let pick = null;
      if (!prev) {
        if (y < yLock) break;
        const out = cand.filter((l) => side * (l.centroid[0] - axis[0]) > torsoW - 2).sort((a, b) => side * (b.centroid[0] - a.centroid[0]));
        pick = out[0] || null;
      } else {
        // an arm can touch the side for a few centimetres (a full bust) and
        // come clear again below: keep going along its line for a while
        const pred = [prev[0] + (missed + 1) * vel[0], prev[1] + (missed + 1) * vel[1]];
        for (const l of cand) {
          const d = Math.hypot(l.centroid[0] - pred[0], l.centroid[1] - pred[1]);
          if (d < 3.5 + 0.5 * missed && (!pick || d < pick.d)) pick = { l, d };
        }
        pick = pick ? pick.l : null;
        if (!pick) {
          if (++missed > ARM_GAP_CM) break;
          gapYs.push(y);
          if (s.torso && y > crotchY) { armSeen++; armTouch++; } // merged into the side here
          continue;
        }
      }
      if (!pick) continue;
      if (s.torso && y > crotchY) { armSeen++; if (loopGap(pick, s.torso) < TOUCH_CM) armTouch++; }
      track.push([pick.centroid[0], y, (pick.minZ + pick.maxZ) / 2]);
      areas.push(pick.area);
      if (prev && track.length > 1) vel = [(pick.centroid[0] - prev[0]) / (missed + 1), (pick.centroid[1] - prev[1]) / (missed + 1)];
      prev = pick.centroid; missed = 0;
    }
    if (track.length < 15) { arms.push({ side, ok: false }); continue; }
    // Followed down to the fingertips, the last loops are small. If the arm
    // was still thick where the trail ended, the hand (or forearm) merged
    // into the hip or thigh, as on a single-surface scan with the arms down:
    // the far end is not the fingertips, so there is no wrist to find.
    const reachedHand = Math.min(...areas.slice(-3)) < ARM_TIP_AREA * Math.max(...areas);
    // lost for a while below the elbow (a forearm or hand resting on the
    // hip) and picked up again: the wrist may sit in the joined part
    const yLast = track[track.length - 1][1];
    const lowGap = gapYs.some((y) => y > yLast && yTop - y > 0.45 * (yTop - yLast));
    const line = fitLineY(track.slice(2, -2));
    if (!line) { arms.push({ side, ok: false }); continue; }
    const yEnd = track[track.length - 1][1];
    const at = (y) => [line.ax + line.bx * y, y, line.az + line.bz * y];
    const d = norm3(sub3(at(yEnd), at(yTop)));
    const O = at(yTop);
    const sEnd = dot3(sub3(at(yEnd), O), d);
    const sStart = shs ? dot3(sub3(shs.shoulderPoint, O), d) : -6;
    // keep whole cross-sections (not just the arm's neighbourhood) so a torso
    // the arm touches shows up as a closed loop next to it
    const ps = planeSlicer(arr.pos, arr.idx, O, d, (c) => {
      const s = dot3(sub3(c, O), d);
      return s >= sStart - 8 && s <= sEnd + 5;
    });
    if (!ps) { arms.push({ side, ok: false }); continue; }
    const prof = [];
    for (let s = sStart; s <= sEnd; s += 0.5) {
      const loops = ps.slicer.loops(s).map(analyzeLoop).filter((l) => l.area > 0.5);
      const arm = loops.filter((l) => pointInPolygon([0, 0], l.pts)).sort((a, b) => a.area - b.area)[0];
      if (!arm) { prof.push({ s, arm: null }); continue; }
      const rMax = Math.max(...arm.hull.map((p) => Math.hypot(p[0], p[1])));
      let gap = Infinity;
      for (const l of loops) if (l !== arm) gap = Math.min(gap, loopGap(arm, l));
      prof.push({ s, arm, rMax, clear: gap >= TOUCH_CM && rMax < 9, g: arm.hullPerimeter });
    }
    arms.push({ side, ok: true, d, O, sStart, sEnd, prof, ps, reachedHand, lowGap, touchFrac: armSeen ? armTouch / armSeen : 0 });
  }

  const armFig = [];
  for (const a of arms) {
    if (!a.ok) continue;
    const L = a.sEnd - a.sStart;
    const inR = (p, lo, hi) => p.arm && p.s >= a.sStart + lo * L && p.s <= a.sStart + hi * L;
    // wrist: narrowest loop between 55 % and 85 % of shoulder -> fingertips
    let wrist = null;
    if (a.reachedHand) for (const p of a.prof) if (inR(p, 0.55, 0.85) && p.rMax < 9 && (!wrist || p.g < wrist.g)) wrist = p;
    // biceps: fullest clear loop between below the shoulder cap (14 % of
    // shoulder -> fingertips, about a quarter of the way to the elbow) and the
    // elbow (42 %); the deltoid above is not the biceps even where it is clear
    const upper = a.prof.filter((p) => inR(p, 0.14, 0.42));
    const clear = upper.filter((p) => p.clear);
    let biceps = null;
    for (const p of clear) if (!biceps || p.g > biceps.g) biceps = p;
    let bicepsTouch = clear.length < 4 || (biceps && biceps.s <= clear[0].s + 0.6);
    if (!biceps) {
      // nothing clear: use the arm loop anyway when it still looks like an arm
      for (const p of upper) if (p.rMax < 9 && (!biceps || p.g > biceps.g)) biceps = p;
      bicepsTouch = true;
    }
    armFig.push({ a, wrist, biceps, bicepsTouch });
  }
  if (!armFig.length) {
    flag(1, 'We couldn’t follow your arms in the scan, so the upper-arm and arm length figures are missing. Stand in an A-pose with your arms a little away from your body.', ['upperArm', 'armLength']);
  } else {
    const bs = armFig.filter((f) => f.biceps);
    if (bs.length) {
      figures.upperArm = bs.reduce((s, f) => s + f.biceps.g, 0) / bs.length;
      const f0 = bs[0];
      const pts = f0.biceps.arm.pts;
      slices.upperArm = {
        side: f0.a.side > 0 ? 'left' : 'right',
        alongArm: round1(f0.biceps.s - f0.a.sStart),
        centre: f0.a.ps.to3D(f0.biceps.s, [0, 0]).map(round1),
        normal: f0.a.d.map((v) => Math.round(v * 1000) / 1000),
        // the loop's [a, b] points sit at centre + a * u + b * w in 3D
        u: f0.a.ps.u.map((v) => Math.round(v * 1000) / 1000 + 0),
        w: f0.a.ps.w.map((v) => Math.round(v * 1000) / 1000 + 0),
        loop: (pts.length > 240 ? pts.filter((_, i) => i % Math.ceil(pts.length / 240) === 0) : pts).map((p) => [round1(p[0]) + 0, round1(p[1]) + 0]),
      };
    }
    if (bs.length && (armFig.some((f) => f.bicepsTouch) || arms.some((a) => a.ok && a.touchFrac > 0.25))) {
      flag(1, 'Your arms seem to touch your sides near the armpit or upper arm — the upper-arm figure may be off. Re-scan with your arms a little away from your body, or check it with a tape.', ['upperArm']);
    }
    const ws = armFig.filter((f) => f.wrist && sh[f.a.side] && sh[f.a.side].shoulderPoint);
    if (ws.length) {
      figures.armLength = ws.reduce((s, f) => s + dist3(sh[f.a.side].shoulderPoint, f.a.ps.to3D(f.wrist.s, f.wrist.arm.centroid)), 0) / ws.length;
      landmarks.wrists = ws.map((f) => f.a.ps.to3D(f.wrist.s, f.wrist.arm.centroid).map(round1));
      if (ws.some((f) => f.a.lowGap)) flag(1, 'Your forearm or hand touches your body in the scan, so the arm length may be a little off. Check it with a tape.', ['armLength']);
    } else if (shBoth.length && armFig.some((f) => !f.a.reachedHand)) {
      flag(1, 'We couldn’t follow your arms down to your hands in the scan, so the arm length is missing. Your hands may touch your hips, or be out of the scan. Re-scan with your hands clear of your body, or measure it with a tape.', ['armLength']);
    } else if (shBoth.length) {
      flag(1, 'We couldn’t find your wrists in the scan, so the arm length is missing. Make sure your hands are in the scan.', ['armLength']);
    }
  }

  if (crotchFound) figures.bodyRise = waist.y - crotchY + SEAT_ALLOWANCE_CM;
  // ---- sanity check: a figure far from the usual share of height, or
  // outside what the studio accepts, is a misread. Drop it with a note rather
  // than pass on a wrong figure. Body rise, thigh and crotch height all hang
  // off the crotch: a crotch at an odd height, or an odd body rise, drops all
  // three.
  const riseShare = Number.isFinite(figures.bodyRise) ? figures.bodyRise / H : null;
  const crotchRejected = crotchFound && (crotchUnclear || crotchY < CROTCH_SHARE[0] * H || crotchY > CROTCH_SHARE[1] * H
    || (riseShare !== null && (riseShare < LIMB_PROPORTIONS.bodyRise[0] || riseShare > LIMB_PROPORTIONS.bodyRise[1])));
  for (const [k, [min, max]] of Object.entries(SCAN_LIMB_LIMITS)) {
    const v = figures[k];
    if (!Number.isFinite(v)) continue;
    const r = round05(v), share = LIMB_PROPORTIONS[k];
    const odd = share && (v < share[0] * H || v > share[1] * H);
    if (!odd && r >= min && r <= max) continue;
    delete figures[k];
    if (crotchRejected && (k === 'bodyRise' || k === 'thigh')) continue;
    const name = FIGURE_NAMES[k];
    flag(1, odd
      ? `Your ${name} came out at ${Math.round(v)} cm, which is not a usual ${name} for your height, so we left it out. Measure it with a tape.`
      : `Your ${name} came out at ${Math.round(v)} cm, outside the ${min}–${max} cm the studio accepts, so we left it out. Measure it with a tape.`, [k]);
  }
  if (crotchRejected) {
    delete figures.bodyRise; delete figures.thigh; delete slices.thigh;
    flag(1, CROTCH_ODD_NOTE, ['bodyRise', 'thigh']);
  }
  // back length and body rise are measured from the waist level
  const fromWaist = ['backLength', 'bodyRise'].filter((k) => Number.isFinite(figures[k]));
  if (waistDoubt && fromWaist.length) {
    flag(1, `Your waist level isn’t clear in the scan, so the ${fromWaist.map((k) => FIGURE_NAMES[k]).join(' and ')} may be a little off. Check ${fromWaist.length > 1 ? 'them' : 'it'} with a tape.`, fromWaist);
  }
  return { figures, notes, level, slices, landmarks, figLevel, noteFigures, crotchRejected };
}

// ===========================================================================

export async function measureScanFile(file, { heightCm } = {}) {
  try {
    const loaded = await loadScanFile(file);
    if (!loaded.ok) return loaded;
    const norm = normalizeScan(loaded.object, { heightCm });
    if (!norm.ok) return norm;
    const m = measureBody(norm.mesh);
    if (!m.ok) return { ok: false, reason: m.reason, mesh: norm.mesh, warnings: norm.warnings };
    return {
      ok: true,
      mesh: norm.mesh,
      measurements: m.measurements,
      confidence: m.confidence,
      limbConfidence: m.limbConfidence,
      figureConfidence: m.figureConfidence,
      notes: m.notes,
      noteFigures: m.noteFigures,
      warnings: norm.warnings,
      slices: m.slices,
      landmarks: m.landmarks,
    };
  } catch (e) {
    return fail(`Something went wrong while measuring the scan. (${shortErr(e)})`);
  }
}
