// 3D preview: a parametric mannequin (or a normalized body scan) in a soft
// studio, wearing the drafted skirt (setGarment) or a whole SZUGAR outfit of
// modules (setOutfit): skirt base + lengths, shorts + trouser legs, bodice +
// sleeves, with both reversible faces, the adjusters, the joins and a
// "your body changes" slider (setBodyChange). Browser only.
//
// Conventions: centimetres, Y up, feet at y = 0, body centred on x = z = 0,
// facing +Z.

import * as THREE from '../vendor/three/three.module.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';
import { makeMannequin, mannequinProfile, convexHull2D, polygonPerimeter, rayToPolygon } from './mannequin.js';
import { makeSkirtGeometry, applySway } from './skirt-mesh.js';
import { buildOutfit, bodyGirths, changedGirths, outfitFitReport, prepareMotion, applyOutfitMotion, wornDrafts } from './garment-mesh.js';
import { finishTextures, finishesReady, FINISHES, ALL_FINISHES, reliefMetal } from './chrome-prints.js';
import { softboxEnvironment, makeBackdrop, BACKDROPS } from './luxe-studio.js';
import { applyFigureSurface, figureGeometryParam, normalizeFigure } from './display-figure.js';

const MANNEQUIN_COLOR = '#DCD6CE'; // a warm plaster gallery form (matte, a soft satin bloom)
const SCAN_COLOR = '#D6D1CA';      // neutral matte for body scans
const DEFAULT_FABRIC = { color: '#adb1b6', sheen: 0.35, pattern: null };
const MOTIONS = ['still', 'sway', 'walk'];
const NEUTRAL_HEX = '#3A3F47'; // graphite: the options strip shows every option in it, on a #9AA0A6 ground, so cut and volume read at phone size

/**
 * Camera framings for shots (the Lookbook, option snapshots, the editorial stills). A shot's
 * own yTopCm / yBottomCm override the preset's default extent. fov in degrees.
 */
export const CAMERA_PRESETS = Object.freeze({
  // an editorial portrait lens (about 85 mm full frame), the camera a little below the middle of
  // the frame (a slight low angle: long legs, a calm horizon); elev is the camera direction's rise
  full: Object.freeze({ fov: 15, pad: 1.0, elev: -0.045, top: (H) => H + 0.075 * H, bottom: () => -0.05 * 180, halfW: () => 44 }),
  'three-quarter': Object.freeze({ fov: 17, pad: 1.06, elev: -0.02, top: (H) => H + 3, bottom: (H, f) => (f && f.kneeY ? f.kneeY - 8 : 0.24 * H), halfW: () => 44 }),
  crop: Object.freeze({ fov: 12, pad: 1.1, elev: -0.02, top: (H, f) => (f && f.waistY ? f.waistY + 30 : 0.82 * H), bottom: (H, f) => (f && f.waistY ? f.waistY - 30 : 0.45 * H), halfW: (half) => Math.max(14, half * 0.8) }),
});
/**
 * Light set-ups for shots: intensities of the hemisphere, key, rim and fill lights, the studio
 * reflections (env) and the exposure. The softbox room (luxe-studio.js) does most of the work;
 * the key casts the contact shadow.
 */
export const LIGHT_PRESETS = Object.freeze({
  studio: Object.freeze({ hemi: 0.15, key: 1.9, rim: 1.0, fill: 0.2, env: 1.0, exposure: 1.0 }),
  rim: Object.freeze({ hemi: 0.12, key: 1.25, rim: 2.0, fill: 0.15, env: 0.9, exposure: 1.02 }),
  soft: Object.freeze({ hemi: 0.3, key: 0.9, rim: 0.6, fill: 0.4, env: 1.15, exposure: 1.02 }),
});
const TAU_STRIDE = Math.PI * 2 * 0.9; // one stride per ~1.1 s (matches the cloth's walk)

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch {
    return false;
  }
}

function showUnavailable(container) {
  const p = document.createElement('p');
  p.className = 'stage-msg';
  p.setAttribute('role', 'note');
  p.textContent = 'The 3D preview needs WebGL, which this browser or device doesn\u2019t offer. '
    + 'Your pattern, measurements and fabric tools still work as normal.';
  container.appendChild(p);
  return p;
}

// ---------------------------------------------------------------------------
// Procedural textures
// ---------------------------------------------------------------------------

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function radialTexture(inner, outer, stops = [[0, 1], [0.6, 0.85], [1, 0]]) {
  const [c, g] = canvas2d(256, 256);
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, a] of stops) grd.addColorStop(o, `rgba(${inner},${a})`);
  g.fillStyle = outer;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

// ---- reversible faces: statement finishes (chrome-prints.js; uv units are cm) ----

// every finish a face can take (chrome-prints.js FINISHES): the statement prints and the luxe fabrics
const PRINTS = ALL_FINISHES;
/** A face's finish id: its `finish` or `material` (luxe names) or its `print`; else plain. */
const finishId = (f) => [f && f.finish, f && f.material, f && f.print].find((x) => PRINTS.includes(x)) || 'plain';
const DEFAULT_FACES = {
  side1: { print: 'thorn', colors: ['#ADB1B6', '#EEF1F4', '#7FD8E6', '#2A2F37', '#FFFFFF'] },
  side2: { print: 'plain', colors: ['#2E333B'] },
};

function weaveBumpTexture() {
  const S = 64;
  const [c, g] = canvas2d(S, S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      // soft twill: diagonal ribs with a gentle, smooth irregularity (no
      // per-pixel noise: that sparkles at grazing angles)
      const v = 128 + 70 * Math.sin(((x + y) / S) * Math.PI * 2 * 8)
        + 18 * Math.sin((x / S) * Math.PI * 2 * 3 + 1.3) * Math.sin((y / S) * Math.PI * 2 * 5);
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 1.2, 1 / 1.2);
  return t;
}

// finishes whose reflections show every dent: no weave bump, smoothed normals, roughness clamped
const SHINY = new Set(['chrome', 'holo', 'flow', 'silver', 'gold']);

/**
 * Laplacian smoothing of a cloth mesh's normals over its triangles (in place): each pass sets a
 * normal to the mean of its own and its neighbours'. Positions (and so the silhouette) stay.
 */
function smoothNormals(geo, passes = 3) {
  const nAttr = geo.attributes.normal; const idx = geo.index;
  if (!nAttr || !idx) return;
  const N = nAttr.array; const I = idx.array; const n = N.length / 3;
  const acc = new Float32Array(N.length);
  for (let p = 0; p < passes; p++) {
    acc.set(N);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
      for (let o = 0; o < 3; o++) {
        const na = N[3 * a + o]; const nb = N[3 * b + o]; const nc = N[3 * c + o];
        acc[3 * a + o] += nb + nc; acc[3 * b + o] += na + nc; acc[3 * c + o] += na + nb;
      }
    }
    for (let v = 0; v < n; v++) {
      const x = acc[3 * v]; const y = acc[3 * v + 1]; const z = acc[3 * v + 2];
      const l = Math.hypot(x, y, z) || 1;
      // keep the original direction when the neighbours cancel out (a fold edge seen from both sides)
      if (x * N[3 * v] + y * N[3 * v + 1] + z * N[3 * v + 2] <= 0) continue;
      N[3 * v] = x / l; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l;
    }
  }
  nAttr.needsUpdate = true;
}

// ---------------------------------------------------------------------------
// Body scan slicing: a convex outline per centimetre of height, ignoring arms
// ---------------------------------------------------------------------------

export function sliceBodyMesh(mesh, { waistY, hipY, slices } = {}) {
  mesh.updateMatrixWorld(true);
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
  }
  const heightCm = maxY - Math.min(0, minY);
  // the whole torso up to the neck (outfits need the shoulders), not just the skirt's part
  const top = Math.min(maxY, Math.max(waistY + 8, 0.87 * heightCm));
  const bottom = Math.max(minY, 0);
  const sections = []; // { y, hull }

  const torsoOnly = (pts) => {
    // Walk outwards from the centre line in 1 cm bins; stop at the first gap
    // after reaching the body, so hanging arms are left out.
    const OFF = 90;
    const occ = new Uint8Array(OFF * 2 + 1);
    for (const p of pts) {
      const b = Math.round(p[0]) + OFF;
      if (b >= 0 && b < occ.length) occ[b] = 1;
    }
    const walk = (dir) => {
      let b = OFF;
      let started = false;
      let last = OFF;
      for (let k = 0; k <= 40 && b >= 0 && b < occ.length; k++, b += dir) {
        if (occ[b]) { started = true; last = b; } else if (started) {
          const nb = b + dir;
          if (!(nb >= 0 && nb < occ.length && occ[nb])) break; // 2 cm gap -> stop
        }
      }
      return last - OFF;
    };
    const xr = walk(1) + 0.5;
    const xl = walk(-1) - 0.5;
    return pts.filter((p) => p[0] >= xl && p[0] <= xr);
  };
  // the arm beside the torso in a slice: points beyond the torso's edge on one side
  const armBlob = (pts, torso, side) => {
    let edge = side > 0 ? -Infinity : Infinity;
    for (const p of torso) edge = side > 0 ? Math.max(edge, p[0]) : Math.min(edge, p[0]);
    const out = pts.filter((p) => side * (p[0] - edge) > 0.4 && side * (p[0] - edge) < 26);
    return out.length >= 6 ? convexHull2D(out) : null;
  };
  const armSamples = { 1: [], [-1]: [] };
  const yJ = 0.796 * heightCm; // shoulder-joint height (as the mannequin's)
  // fit a straight arm to each side's samples: its angle from the vertical,
  // where it meets the shoulder-joint height, and its girth across the arm
  const arms = {};
  const fitArms = () => {
    for (const side of [1, -1]) {
      const S = armSamples[side];
      if (S.length < 5) continue;
      let my = 0; let mx = 0;
      for (const q of S) { my += q.y; mx += q.c[0]; }
      my /= S.length; mx /= S.length;
      let sxy = 0; let syy = 0;
      for (const q of S) { const dy = q.y - my; syy += dy * dy; sxy += dy * (q.c[0] - mx); }
      if (syy < 1e-6) continue;
      const bx = sxy / syy; // dx/dy (the arm goes out as y falls)
      if (side * bx > 0.02) continue; // not an arm hanging from the shoulder
      const tilt = Math.atan(Math.abs(bx));
      // depth from the upper-arm samples (the forearm tips forwards)
      const up = S.filter((q) => q.y > 0.64 * heightCm);
      const zs = (up.length >= 2 ? up : S).map((q) => q.c[1]);
      const mz = zs.reduce((t, v) => t + v, 0) / zs.length;
      const cosT = Math.cos(tilt);
      let girth = 0;
      for (const q of (up.length >= 2 ? up : S)) {
        // a horizontal cut of a slanted arm is stretched across: squeeze it back
        const sq = q.hull.map(([x, z]) => [q.c[0] + (x - q.c[0]) * cosT, z]);
        girth = Math.max(girth, polygonPerimeter(sq));
      }
      if (up.length < 2) girth *= 1.12; // the forearm is slimmer than the upper arm
      // the forearm's forward tip, from the samples below the elbow
      const yElbow = yJ - 0.18 * heightCm * cosT;
      const fore = S.filter((q) => q.y < yElbow - 3);
      let forearmFwdDeg = null;
      if (fore.length >= 3) {
        let fy = 0; let fz = 0;
        for (const q of fore) { fy += q.y; fz += q.c[1]; }
        fy /= fore.length; fz /= fore.length;
        let szy = 0; let syy2 = 0;
        for (const q of fore) { const dy = q.y - fy; syy2 += dy * dy; szy += dy * (q.c[1] - fz); }
        if (syy2 > 1e-6) forearmFwdDeg = THREE.MathUtils.radToDeg(Math.atan(-(szy / syy2) * cosT));
      }
      arms[side > 0 ? 'right' : 'left'] = {
        angleDeg: THREE.MathUtils.radToDeg(tilt),
        shoulder: [mx + bx * (yJ - my), yJ, mz],
        upperArm: girth,
        forearmFwdDeg,
        samples: S.length,
        x: (y) => mx + bx * (y - my), z: mz, radius: girth / (2 * Math.PI), cosT,
      };
    }
  };
  /** A slice's points without those inside either fitted arm (between the elbow and the shoulder joint). */
  const withoutArms = (pts, y) => {
    const list = Object.values(arms);
    if (!list.length || y < 0.5 * heightCm || y > yJ - 1) return pts;
    return pts.filter(([x, z]) => {
      for (const a of list) {
        const ax = a.radius * 1.18 / a.cosT + 0.3; const az = a.radius * 1.18 + 0.3;
        const dx = (x - a.x(y)) / ax; const dz = (z - a.z) / az;
        if (dx * dx + dz * dz < 1) return false;
      }
      return true;
    });
  };

  if (Array.isArray(slices)) {
    for (const s of slices) {
      if (!s || !Array.isArray(s.points) || s.points.length < 3) continue;
      sections.push({ y: s.y, hull: convexHull2D(s.points) });
    }
    sections.sort((a, b) => a.y - b.y);
  } else {
    const count = Number.isFinite(slices) && slices > 4 ? Math.round(slices) : Math.ceil(top - bottom);
    const step = (top - bottom) / count;
    const buckets = Array.from({ length: count + 1 }, () => []);
    // World-space vertices, then exact plane cuts of every triangle edge
    // (vertex buckets alone miss parts of coarse scans between rings).
    const W = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      W[3 * i] = v.x; W[3 * i + 1] = v.y; W[3 * i + 2] = v.z;
      const k = Math.round((v.y - bottom) / step);
      if (k >= 0 && k <= count && Math.abs(v.y - (bottom + k * step)) < step * 0.25) buckets[k].push([v.x, v.z]);
    }
    const index = geo.index ? geo.index.array : null;
    const triCount = index ? index.length / 3 : pos.count / 3;
    const cutEdge = (a, b) => {
      const ya = W[3 * a + 1];
      const yb = W[3 * b + 1];
      if (ya === yb) return;
      const lo = Math.min(ya, yb);
      const hi = Math.max(ya, yb);
      const k0 = Math.max(0, Math.ceil((lo - bottom) / step));
      const k1 = Math.min(count, Math.floor((hi - bottom) / step));
      for (let k = k0; k <= k1; k++) {
        const y = bottom + k * step;
        const t = (y - ya) / (yb - ya);
        buckets[k].push([W[3 * a] + (W[3 * b] - W[3 * a]) * t, W[3 * a + 2] + (W[3 * b + 2] - W[3 * a + 2]) * t]);
      }
    };
    for (let f = 0; f < triCount; f++) {
      const i0 = index ? index[3 * f] : 3 * f;
      const i1 = index ? index[3 * f + 1] : 3 * f + 1;
      const i2 = index ? index[3 * f + 2] : 3 * f + 2;
      // each edge is shared by two triangles in a closed mesh; only cut it from
      // one side (i < j) unless the mesh isn't indexed
      if (!index || i0 < i1) cutEdge(i0, i1);
      if (!index || i1 < i2) cutEdge(i1, i2);
      if (!index || i2 < i0) cutEdge(i2, i0);
    }
    // pass 1: the arms where they hang clear of the torso (elbow up to the
    // armpit, and the forearm when the arms are close to the body)
    for (let k = 0; k <= count; k++) {
      const y = bottom + k * step;
      if (y < 0.52 * heightCm || y > 0.735 * heightCm || buckets[k].length < 3) continue;
      const pts = torsoOnly(buckets[k]);
      if (pts.length < 3) continue;
      for (const side of [1, -1]) {
        const hull = armBlob(buckets[k], pts, side);
        if (!hull) continue;
        let cx = 0; let cz = 0;
        for (const q of hull) { cx += q[0]; cz += q[1]; }
        armSamples[side].push({ y, c: [cx / hull.length, cz / hull.length], hull });
      }
    }
    fitArms();
    // pass 2: torso sections, leaving out the arms where they touch the torso
    for (let k = 0; k <= count; k++) {
      const y = bottom + k * step;
      let pts = buckets[k];
      if (pts.length >= 3) pts = torsoOnly(withoutArms(pts, y));
      if (pts.length >= 3) sections.push({ y, hull: convexHull2D(pts) });
    }
  }
  if (Array.isArray(slices)) fitArms();

  const find = (y) => {
    if (!sections.length) return null;
    if (y <= sections[0].y) return [sections[0], sections[0], 0];
    const last = sections[sections.length - 1];
    if (y >= last.y) return [last, last, 0];
    let lo = 0;
    let hi = sections.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (sections[mid].y > y) hi = mid; else lo = mid;
    }
    const a = sections[lo];
    const b = sections[hi];
    return [a, b, (y - a.y) / (b.y - a.y || 1)];
  };
  const perimCache = new WeakMap();
  const perim = (s) => {
    if (!perimCache.has(s)) perimCache.set(s, polygonPerimeter(s.hull));
    return perimCache.get(s);
  };
  const radiusAt = (y, angle) => {
    const f = find(y);
    if (!f) return 0;
    const [a, b, t] = f;
    return rayToPolygon(a.hull, angle) * (1 - t) + rayToPolygon(b.hull, angle) * t;
  };
  const sampleGirth = (y) => {
    const f = find(y);
    if (!f) return 0;
    const [a, b, t] = f;
    return perim(a) * (1 - t) + perim(b) * t;
  };
  let aspect = 0.75;
  const hs = find(hipY);
  if (hs) {
    let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
    for (const [x, z] of hs[0].hull) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    if (maxX > minX) aspect = THREE.MathUtils.clamp((maxZ - minZ) / (maxX - minX), 0.5, 1);
  }
  return {
    waistY, hipY, kneeY: 0.285 * heightCm, heightCm, aspect, radiusAt, sampleGirth, fromScan: true,
    arms: Object.fromEntries(Object.entries(arms).map(([k, a]) => [k, { angleDeg: a.angleDeg, shoulder: a.shoulder, upperArm: a.upperArm, forearmFwdDeg: a.forearmFwdDeg, samples: a.samples }])),
  };
}

/** Signed volume of a mesh (positive when triangles wind outwards); 0 if degenerate. */
function signedVolume(geo) {
  const p = geo.attributes.position.array;
  const idx = geo.index ? geo.index.array : null;
  const n = idx ? idx.length : p.length / 3;
  let vol = 0;
  let mag = 0;
  for (let f = 0; f + 2 < n; f += 3) {
    const a = 3 * (idx ? idx[f] : f);
    const b = 3 * (idx ? idx[f + 1] : f + 1);
    const c = 3 * (idx ? idx[f + 2] : f + 2);
    const v = p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1])
      - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c])
      + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]);
    vol += v;
    mag += Math.abs(v);
  }
  // an open or self-inconsistent mesh gives a small net volume: stay double-sided
  return Math.abs(vol) > 0.3 * mag ? vol : 0;
}

/**
 * Body profile for dressing a scan: the torso (to the neck) follows the scan;
 * arms and legs come from a mannequin with the scan's measurements, its arms
 * set to the scan's own arm angle, shoulder-joint position and upper-arm
 * girth (fitted from the scan), so sleeves follow the scan's arms.
 */
export function scanProfile(fit, h, waistY, hipY, measurements = {}) {
  const meas = bodyParams({ heightCm: h, ...measurements });
  if (!meas.waist) meas.waist = fit.sampleGirth(waistY) || undefined;
  if (!meas.hip) meas.hip = fit.sampleGirth(hipY) || undefined;
  if (!meas.bust) meas.bust = fit.sampleGirth(0.72 * h) || undefined;
  meas.hipDepth = waistY - hipY;
  const arms = Object.values(fit.arms || {}).filter((a) => a && a.angleDeg > 2 && a.angleDeg < 50 && a.shoulder[0] !== 0);
  if (arms.length) {
    const avg = (f) => arms.reduce((t, a) => t + f(a), 0) / arms.length;
    meas.armAngleDeg = avg((a) => a.angleDeg);
    meas.shoulderX = avg((a) => Math.abs(a.shoulder[0]));
    meas.shoulderZ = avg((a) => a.shoulder[2]);
    const fw = arms.filter((a) => a.forearmFwdDeg != null);
    if (fw.length) meas.forearmFwdDeg = fw.reduce((t, a) => t + a.forearmFwdDeg, 0) / fw.length;
    const ua = avg((a) => a.upperArm);
    if (!measurements.upperArm && ua > 18 && ua < 60) meas.upperArm = ua;
  }
  const limbs = mannequinProfile(meas);
  return {
    ...limbs,
    waistY, hipY, heightCm: h,
    radiusAt: fit.radiusAt, sampleGirth: fit.sampleGirth,
    sectionAt: null, torsoSectionAt: null,
    params: { ...limbs.params },
    fromScan: true,
  };
}

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

/** Measurements -> mannequin params (accepts height or heightCm). */
/** The display figure stands in a pointed pump on a heel this high (cm); floor-length hems clear it. */
export const DISPLAY_HEEL_CM = 7;
function bodyParams(m = {}) {
  const out = { ...m };
  if (out.heightCm == null && out.height != null) out.heightCm = out.height;
  if (out.heelCm == null) out.heelCm = DISPLAY_HEEL_CM;
  return out;
}

/** Mannequin params after the body changes by delta cm (limbs in proportion). */
function changedParams(base, delta) {
  const prof = mannequinProfile(base); // fills the defaults (incl. upperArm, thigh)
  const p = prof.params;
  const g = changedGirths(p, delta);
  return { ...base, bust: g.bust, waist: g.waist, hip: g.hip, upperArm: g.upperArm, thigh: g.thigh };
}

/** Controller without WebGL: no picture, but outfits and body changes still get plain-English fit reports. */
function fitOnlyController(opts = {}) {
  const noop = () => {};
  let base = bodyParams(opts.body || {});
  let delta = 0;
  let drafts = [];
  const report = () => {
    const prof = mannequinProfile(changedParams(base, delta));
    return outfitFitReport(drafts, bodyGirths(prof, delta), { profile: prof });
  };
  return {
    isWebGLAvailable: false,
    setBodyFromMeasurements: (m) => { base = bodyParams(m || {}); return report(); },
    setBodyFromMesh: noop,
    setGarment: noop,
    setFabric: noop,
    setMotion: noop,
    setAutoRotate: noop,
    setOutfit: (d) => { drafts = Array.isArray(d) ? d.filter(Boolean) : []; return report(); },
    setFaces: noop,
    setFace: noop,
    setModuleFaces: noop,
    setBodyChange: (d) => { delta = clampDelta(d); return report(); },
    getFitReport: report,
    flush: noop,
    resetView: noop,
    setView: () => 'front',
    snapshot: () => null,
    setOutline: () => false,
    renderShot: () => null,
    setPose: () => false,
    renderLookShots: () => [],
    renderSwatch: () => null,
    meshHash: () => '',
    whenReady: () => Promise.resolve(),
    dispose: noop,
  };
}

function clampDelta(d) { return THREE.MathUtils.clamp(Number(d) || 0, -30, 30); }

export function createPreview(container, opts = {}) {
  const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = !!(reducedQuery && reducedQuery.matches);

  const noop = () => {};
  if (!container || !canUseWebGL()) {
    const box = container ? showUnavailable(container) : null;
    return { ...fitOnlyController(opts), dispose: () => { if (box) box.remove(); } };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  } catch (err) {
    const box = showUnavailable(container);
    return { ...fitOnlyController(opts), dispose: () => box.remove() };
  }

  // ---- renderer / scene ---------------------------------------------------
  // phones: a pixel ratio of at most 1.5 and a smaller shadow map; desktops at most 2
  const isSmall = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 600;
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const maxPR = isSmall || coarse ? 1.5 : 2;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxPR));
  // filmic: Khronos PBR Neutral keeps the cloth's own colour (ivory stays ivory, oxblood stays
  // oxblood: AgX greyed the neutrals, ACES bleached the pales) and rolls highlights off softly
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // PCF honours shadow.radius: a soft penumbra
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  const baseLabel = opts.label || '3D preview of your garments on a mannequin. Drag to turn, pinch or scroll to zoom.';
  canvas.setAttribute('aria-label', baseLabel);
  canvas.setAttribute('role', 'img');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  // the seamless studio backdrop (luxe-studio.js): a cyclorama in calm neutral tones
  const backdrop = makeBackdrop(THREE);
  const defaultBackdrop = BACKDROPS.stone;
  backdrop.setColours(...defaultBackdrop);
  scene.add(backdrop.mesh);
  scene.background = new THREE.Color(defaultBackdrop[0]);
  const bgTex = scene.background;
  const envRT = softboxEnvironment(THREE, renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 1.0;

  const hemi = new THREE.HemisphereLight(0xfbf8f3, 0xb8b0a6, LIGHT_PRESETS.studio.hemi);
  scene.add(hemi);
  // key: high front left, warm white, the only shadow caster (a soft contact shadow)
  const key = new THREE.DirectionalLight(0xfff6ec, LIGHT_PRESETS.studio.key);
  key.position.set(-85, 300, 230);
  key.castShadow = true;
  key.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 125, bottom: -80, near: 50, far: 700 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.25;
  key.shadow.radius = isSmall ? 5 : 12;
  key.shadow.blurSamples = 16;
  key.target.position.set(0, 70, 0);
  scene.add(key, key.target);
  // rim: behind right, cool white, a fine edge on shoulders and hips
  const rim = new THREE.DirectionalLight(0xf1f4f8, LIGHT_PRESETS.studio.rim);
  rim.position.set(160, 190, -190);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xf6f3ee, LIGHT_PRESETS.studio.fill);
  fill.position.set(190, 70, 160);
  scene.add(fill);

  // contact shadow: a shadow catcher on the backdrop floor (the key's soft shadow), with a faint
  // ambient-occlusion pool under the feet; `floorMat` tints nothing (the backdrop is the floor)
  const floorMat = new THREE.ShadowMaterial({ color: 0x2a241f, opacity: 0.2, depthWrite: false });
  const floorGeo = new THREE.CircleGeometry(160, 64);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.03;
  floor.receiveShadow = true;
  floor.renderOrder = -5;
  scene.add(floor);
  const floorAlpha = null;
  const contactTex = radialTexture('34,28,24', 'rgba(0,0,0,0)', [[0, 0.5], [0.4, 0.24], [1, 0]]);
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.55, toneMapped: false });
  const contactGeo = new THREE.PlaneGeometry(56, 44);
  const contact = new THREE.Mesh(contactGeo, contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, 0.06, 3);
  contact.renderOrder = -4;
  scene.add(contact);

  // ---- body -------------------------------------------------------------------
  // the gallery form: a matte warm plaster with a soft satin bloom at grazing angles
  const mannequinMat = new THREE.MeshPhysicalMaterial({ color: MANNEQUIN_COLOR, roughness: 0.58, metalness: 0, sheen: 0.35, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), specularIntensity: 0.6 });
  const scanMat = new THREE.MeshStandardMaterial({ color: SCAN_COLOR, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  const mannequin = new THREE.Mesh(new THREE.BufferGeometry(), mannequinMat);
  mannequin.castShadow = true;
  mannequin.receiveShadow = true;
  // the body and everything worn on it: 'walk' shifts its weight from foot to foot
  const figure = new THREE.Group();
  figure.name = 'figure';
  scene.add(figure);
  figure.add(mannequin);
  // a heel's or a plinth's pieces in their own materials (mannequin.js geometry.userData.extras)
  const extraMats = {
    brass: new THREE.MeshPhysicalMaterial({ color: '#c9a66b', metalness: 1, roughness: 0.22 }),
    stone: new THREE.MeshPhysicalMaterial({ color: '#d9d3ca', metalness: 0, roughness: 0.82, sheen: 0.2, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff') }),
    // (round 3) the display pump: black patent leather, a soft clear coat (double-sided: the shell is open at the instep)
    shoe: new THREE.MeshPhysicalMaterial({ color: '#141211', metalness: 0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, side: THREE.DoubleSide }),
  };
  const extrasGroup = new THREE.Group();
  extrasGroup.name = 'figure-extras';
  figure.add(extrasGroup);
  let scanMesh = null;
  let bodyFit = null; // { waistY, hipY, kneeY, heightCm, aspect, radiusAt, sampleGirth }

  // ---- skirt ------------------------------------------------------------------
  const fabric = { ...DEFAULT_FABRIC };
  const weaveTex = weaveBumpTexture();
  const fabricMat = new THREE.MeshPhysicalMaterial({
    color: fabric.color, roughness: 0.8, metalness: 0, side: THREE.DoubleSide,
    sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ffffff'),
    bumpMap: weaveTex, bumpScale: 0.12,
  });
  fabricMat.shadowSide = THREE.DoubleSide;
  let patternTex = null;
  const skirt = new THREE.Mesh(new THREE.BufferGeometry(), fabricMat);
  skirt.castShadow = true;
  skirt.receiveShadow = true;
  skirt.visible = false;
  figure.add(skirt);
  let garment = null;
  let restPositions = null;

  // ---- outfit (modules) ---------------------------------------------------------
  const outfitGroup = new THREE.Group();
  outfitGroup.name = 'outfit';
  figure.add(outfitGroup);
  let outfitDrafts = [];
  let outfit = null;          // last buildOutfit result
  let outfitMeshes = [];      // [{ geo, front, back, prep, module }]
  let trimMeshes = [];
  let faces = { side1: { ...DEFAULT_FACES.side1 }, side2: { ...DEFAULT_FACES.side2 } };
  let moduleFaces = [];       // per module index: { side1, side2 } or undefined
  let face = 'side1';
  let lastReport = [];
  let outline = false;
  const trimMats = {
    // chrome zips, eyelets and buttons; the lacing cord is the one ice-blue accent
    zip: new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.22, metalness: 1 }),
    metal: new THREE.MeshStandardMaterial({ color: '#d4d8de', roughness: 0.16, metalness: 1 }),
    ribbon: new THREE.MeshStandardMaterial({ color: '#7fd8e6', roughness: 0.35, metalness: 0.2, side: THREE.DoubleSide }),
    stitch: new THREE.MeshStandardMaterial({ color: '#6b727c', roughness: 0.9, metalness: 0.3 }),
    // seams: a soft shadow line that darkens whatever face is out
    seam: new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.14, depthWrite: false }),
    // zips and join lines in a full view: the cloth's own colour, darker (never a light line round
    // the body); the chrome teeth (zip) are shown only in a close detail shot
    zipLine: new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.2, depthWrite: false }),
    // a luxe look's one hardware accent (garment-mesh luxe display): polished silver or soft gold
    accent: new THREE.MeshStandardMaterial({ color: '#e4e5e7', roughness: 0.12, metalness: 1 }),
    accentGold: new THREE.MeshStandardMaterial({ color: '#e2c48e', roughness: 0.18, metalness: 1 }),
  };
  // garments drawn as finished pieces (concealed lacing, tabs and zips; seamless joins): 'luxe'
  // by default; opts.display 'workshop' shows every adjuster and zip (garment-mesh buildOutfit)
  const displayMode = opts.display || 'luxe';
  let bodyBase = bodyParams(opts.body || {});
  let bodyDelta = 0;
  let bodyProfile = null; // mannequin profile (or a scan + mannequin limbs)
  let pendingBody = false; // a body change waiting to be drawn (slider drags rebuild at most every ~120 ms)
  let lastBodyBuild = 0;
  let bodyTimer = 0;

  // ---- camera / controls ---------------------------------------------------
  const camera = new THREE.PerspectiveCamera(22, 1, 10, 4000) // tight near/far: 16-bit depth buffers exist (phones, software GL);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 45;
  controls.maxDistance = 760;
  controls.maxPolarAngle = Math.PI * 0.53;
  controls.minPolarAngle = 0.15;
  controls.rotateSpeed = 0.7;
  controls.zoomSpeed = 0.8;
  controls.autoRotateSpeed = 1.1;
  controls.screenSpacePanning = true;

  // ---- state ------------------------------------------------------------------
  let motion = MOTIONS.includes(opts.motion) ? opts.motion : 'sway';
  if (reduced) motion = 'still';
  let autoRotate = reduced ? false : !!opts.autoRotate;
  controls.autoRotate = autoRotate;
  let swayMode = motion === 'still' ? 'sway' : motion; // mode being eased in/out
  let amp = motion === 'still' ? 0 : 1;
  let simTime = 0;
  let skirtAtRest = true;
  let dirty = true;
  let framed = false;
  let userMoved = false;
  let disposed = false;
  let visible = true;
  let tabVisible = typeof document === 'undefined' ? true : !document.hidden;
  let running = false;
  let raf = 0;
  let lastNow = 0;

  const render = () => {
    renderer.render(scene, camera);
    dirty = false;
  };

  /** Camera directions for the named views (towards the camera from the target). */
  const VIEW_DIRS = {
    front: [0.42, 0.04, 1],
    back: [-0.42, 0.04, -1],
    side: [1, 0.03, 0.12],
    // three-quarter: the side lacing and the waist tabs read clearly past the A-pose arm
    adjusters: [0.95, 0.12, 0.85],
  };
  let view = 'front';

  function frameCamera(force = false) {
    if (!bodyFit) return;
    if (view === 'adjusters' && frameAdjusters(force)) return;
    if (framed && userMoved && !force) return; // respect the visitor's own view
    framed = true;
    if (force) userMoved = false;
    const fit = bodyFit;
    // waist-to-knee, extended to show the whole hem of longer skirts; an
    // outfit shows every module (with the head when there is a bodice)
    const hemY = skirt.visible && skirt.geometry.userData.hemY != null ? skirt.geometry.userData.hemY : fit.kneeY;
    let top = fit.waistY + 18;
    let bottom = Math.max(Math.min(fit.kneeY - 12, hemY - 9), 4);
    let halfW = 48;
    if (outfit && outfit.modules.length) {
      const hasTop = outfit.modules.some((m) => m.type === 'bodice' || m.type === 'sleeve');
      top = hasTop ? fit.heightCm + 3 + figure.position.y : Math.max(top, outfit.bounds.maxY + 12);
      bottom = Math.max(-3, Math.min(bottom, outfit.bounds.minY - 8)); // the feet stay in frame
      // the A-pose arms need width; on a narrow (portrait) screen let the hands
      // go a little past the edges so the outfit fills the height instead
      if (hasTop) halfW = camera.aspect < 0.62 ? 41 : camera.aspect < 0.85 ? 50 : 58;
    }
    const ty = (top + bottom) / 2;
    const half = (top - bottom) / 2;
    const vfov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distV = (half / Math.tan(vfov)) * 1.08;
    const distH = halfW / (Math.tan(vfov) * Math.max(0.3, camera.aspect));
    const dist = THREE.MathUtils.clamp(Math.max(distV, distH), controls.minDistance, controls.maxDistance);
    const dir = new THREE.Vector3(...(VIEW_DIRS[view] || VIEW_DIRS.front)).normalize();
    controls.target.set(0, ty, 0);
    camera.position.copy(controls.target).addScaledVector(dir, dist);
    camera.lookAt(controls.target);
    controls.update();
    dirty = true;
  }

  /** Close three-quarter view of the adjusters (side lacing, waist tabs). False when there are none. */
  function frameAdjusters(force) {
    const mods = outfit ? outfit.modules : [];
    const hasBodice = mods.some((m) => m.type === 'bodice');
    const hasBase = mods.some((m) => m.kind === 'skirt-base' || m.kind === 'shorts-base');
    if (!hasBodice && !hasBase) return false;
    if (framed && userMoved && !force) return true;
    framed = true;
    if (force) userMoved = false;
    const fit = bodyFit;
    const bustY = Number.isFinite(fit.bustY) ? fit.bustY : fit.waistY + 0.15 * fit.heightCm;
    const top = hasBodice ? bustY + 10 : fit.waistY + 10;
    const bottom = hasBase ? fit.waistY - 16 : fit.waistY - 8;
    const half = (top - bottom) / 2;
    const vfov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distV = (half / Math.tan(vfov)) * 1.15;
    const distH = 30 / (Math.tan(vfov) * Math.max(0.3, camera.aspect));
    const dist = THREE.MathUtils.clamp(Math.max(distV, distH), controls.minDistance, controls.maxDistance);
    const dir = new THREE.Vector3(...VIEW_DIRS.adjusters).normalize();
    controls.target.set(0, (top + bottom) / 2, 0);
    camera.position.copy(controls.target).addScaledVector(dir, dist);
    camera.lookAt(controls.target);
    controls.update();
    dirty = true;
    return true;
  }

  /** Named camera view: 'front' (default), 'back', 'side' or 'adjusters'. Returns the view now shown. */
  function setView(name) {
    if (!VIEW_DIRS[name]) return view;
    view = name;
    frameCamera(true);
    if (running) render();
    return view;
  }

  controls.addEventListener('start', () => { userMoved = true; });
  controls.addEventListener('change', () => {
    // keep the pivot near the body so you can't pan away or under the floor
    const t = controls.target;
    const h = bodyFit ? bodyFit.heightCm : 170;
    t.x = THREE.MathUtils.clamp(t.x, -40, 40);
    t.z = THREE.MathUtils.clamp(t.z, -40, 40);
    t.y = THREE.MathUtils.clamp(t.y, 12, h);
    if (camera.position.y < 3) camera.position.y = 3;
    dirty = true;
  });

  function rebuildSkirt() {
    if (!garment || !bodyFit) { skirt.visible = false; dirty = true; return; }
    const geo = makeSkirtGeometry(garment, {
      waistY: bodyFit.waistY,
      aspect: bodyFit.aspect,
      radiusAt: bodyFit.radiusAt,
      sampleGirth: bodyFit.sampleGirth,
    });
    const old = skirt.geometry;
    skirt.geometry = geo;
    old.dispose();
    restPositions = new Float32Array(geo.attributes.position.array);
    skirt.visible = true;
    skirtAtRest = true;
    fitPatternRepeat();
    if (amp > 0) { applySway(geo, restPositions, simTime, { amplitude: amp, mode: swayMode }); skirtAtRest = false; }
    frameCamera();
    dirty = true;
  }

  // ---- outfit: materials ------------------------------------------------------
  function faceSpec(side, index) {
    const per = moduleFaces[index];
    const f = (per && per[side]) || faces[side] || DEFAULT_FACES[side];
    const print = finishId(f);
    const colors = Array.isArray(f.colors) && f.colors.length ? f.colors : [f.color || (side === 'side1' ? '#ADB1B6' : '#2E333B')];
    return { print, colors, color: f.color || colors[0] };
  }

  const maxAniso = () => Math.min(8, renderer.capabilities.getMaxAnisotropy());
  /** A face's finish textures (shared, cached in chrome-prints.js), or null for a plain. */
  function printFor(spec) {
    // u and v are cloth centimetres (garment-mesh.js): one shared texture per face, at its
    // true scale everywhere (no copies, no re-uploads)
    const pt = finishTextures(spec.print, spec.colors, THREE, { anisotropy: maxAniso() });
    if (pt && pt.placeholder) pt.ready.then(() => { if (!disposed) dirty = true; });
    return pt;
  }

  // A plain face still samples a texture (so one shader serves every face):
  // a 1 x 1 white one, tinted by the face colour.
  const whiteTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  whiteTex.colorSpace = THREE.SRGBColorSpace;
  whiteTex.needsUpdate = true;

  /**
   * One double-sided material per module: the outer face (side the visitor
   * turned out) on front faces, the inner face on back faces, chosen in the
   * shader with gl_FrontFacing. Half the draw calls and vertex work of an
   * outer + inner mesh pair. Every finish parameter is per face (fin*, ext*, sheenC*), so a
   * satin outside and a crepe inside share one program; anisotropy, clearcoat, sheen,
   * iridescence and transparency are compiled in only when a face needs them.
   */
  function makeFaceMaterial() {
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.6, metalness: 0, side: THREE.DoubleSide,
      sheen: 0, sheenRoughness: 0.45, sheenColor: new THREE.Color('#ffffff'),
      iridescence: 0, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 520],
      clearcoat: 0, clearcoatRoughness: 0.06,
      anisotropy: 0, anisotropyRotation: Math.PI / 2, // highlights stretch down the grain (v)
      bumpMap: weaveTex, bumpScale: 0.08, map: whiteTex,
    });
    mat.shadowSide = THREE.DoubleSide;
    const u = {
      map2: { value: whiteTex },
      uvScale2: { value: new THREE.Vector2(1, 1) },
      tint1: { value: new THREE.Color('#ffffff') },
      tint2: { value: new THREE.Color('#ffffff') },
      // per face: metalness, roughness, iridescence, clearcoat; the fx maps (R metal,
      // G roughness, B clearcoat mask) when the face has one
      fin1: { value: new THREE.Vector4(0, 0.6, 0, 0) },
      fin2: { value: new THREE.Vector4(0, 0.6, 0, 0) },
      // per face: anisotropy, sheen roughness, specular intensity, opacity
      ext1: { value: new THREE.Vector4(0, 0.45, 1, 1) },
      ext2: { value: new THREE.Vector4(0, 0.45, 1, 1) },
      fxOn1: { value: 0 }, fxOn2: { value: 0 },
      fxMap1: { value: whiteTex }, fxMap2: { value: whiteTex },
      sheenC1: { value: new THREE.Color(0, 0, 0) }, sheenC2: { value: new THREE.Color(0, 0, 0) },
      bumpK2: { value: 1 },
    };
    mat.userData.faceUniforms = u;
    mat.userData.flags = '';
    const lightsChunk = THREE.ShaderChunk.lights_physical_fragment
      .replace('vec2 anisotropyV = anisotropyVector;', 'vec2 anisotropyV = anisotropyVector * ( szFront() ? ext1.x : ext2.x );')
      // the grain runs down the body: the anisotropic direction is world up laid onto the surface
      // (a uv-derivative tangent bands across the rings of a garment mesh), falling back to the
      // uv frame only where the cloth faces straight up (a shoulder seam)
      .replace('material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;', [
        'vec3 szUp = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );',
        '  vec3 szG = szUp - normal * dot( szUp, normal );',
        '  material.anisotropyT = dot( szG, szG ) > 0.02 ? normalize( szG ) : normalize( tbn[ 1 ] );',
      ].join('\n'))
      .replace('material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;', 'material.anisotropyB = normalize( cross( normal, material.anisotropyT ) );');
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      // per-vertex faceSwap (garment-mesh.js): a princess panel or a pleat recess shows the
      // other face; geometry facing (and so lighting) is unchanged
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float faceSwap;\nvarying float vFaceSwap;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFaceSwap = faceSwap;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', [
          '#include <common>',
          'uniform sampler2D map2;',
          'uniform vec2 uvScale2;',
          'uniform vec3 tint1;',
          'uniform vec3 tint2;',
          'uniform vec4 fin1;',
          'uniform vec4 fin2;',
          'uniform vec4 ext1;',
          'uniform vec4 ext2;',
          'uniform float fxOn1;',
          'uniform float fxOn2;',
          'uniform sampler2D fxMap1;',
          'uniform sampler2D fxMap2;',
          'uniform vec3 sheenC1;',
          'uniform vec3 sheenC2;',
          'uniform float bumpK2;',
          'varying float vFaceSwap;',
          'bool szFront() { return gl_FrontFacing != ( vFaceSwap > 0.5 ); }',
        ].join('\n'))
        // the inner face takes a softer share of the outer face's relief
        .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment
          .replaceAll('bumpScale * texture2D', '( szFront() ? bumpScale : bumpScale * bumpK2 ) * texture2D'))
        .replace('#include <map_fragment>', [
          '#ifdef USE_MAP',
          '  vec4 sampledDiffuseColor = szFront() ? texture2D( map, vMapUv ) : texture2D( map2, vMapUv * uvScale2 );',
          '  diffuseColor *= sampledDiffuseColor;',
          '#endif',
          '  diffuseColor.rgb *= szFront() ? tint1 : tint2;',
          '  diffuseColor.a *= szFront() ? ext1.w : ext2.w;',
        ].join('\n'))
        .replace('#include <metalnessmap_fragment>', [
          '#include <metalnessmap_fragment>',
          '  vec4 finF = szFront() ? fin1 : fin2;',
          '  vec4 extF = szFront() ? ext1 : ext2;',
          '  float fxOn = szFront() ? fxOn1 : fxOn2;',
          '  vec4 fxS = szFront() ? texture2D( fxMap1, vMapUv ) : texture2D( fxMap2, vMapUv * uvScale2 );',
          '  metalnessFactor = mix( finF.x, fxS.r, fxOn );',
          '  roughnessFactor = mix( finF.y, fxS.g, fxOn );',
          // mirror cloth is never a perfect mirror: a near-zero roughness shows every dent
          '  if ( metalnessFactor > 0.5 || finF.z > 0.0 ) roughnessFactor = clamp( roughnessFactor, 0.07, 0.24 );',
        ].join('\n'))
        .replace('#include <lights_physical_fragment>', [
          lightsChunk,
          // a matte wool reflects less than a silk fibre; metals keep their colour
          '  material.specularColor *= mix( extF.z, 1.0, metalnessFactor );',
          '#ifdef USE_CLEARCOAT',
          '  material.clearcoat *= finF.w * mix( 1.0, fxS.b, fxOn );',
          '#endif',
          '#ifdef USE_IRIDESCENCE',
          '  material.iridescence *= finF.z;',
          '#endif',
          '#ifdef USE_SHEEN',
          '  material.sheenColor = szFront() ? sheenC1 : sheenC2;',
          '  material.sheenRoughness = clamp( extF.y, 0.07, 1.0 );',
          '#endif',
        ].join('\n'))
        // cloth keeps its form under the bright room: a little less ambient light off the walls
        .replace('#include <lights_fragment_maps>', [
          '#include <lights_fragment_maps>',
          '  if ( metalnessFactor < 0.3 ) iblIrradiance *= 0.7;',
        ].join('\n'));
    };
    mat.customProgramCacheKey = () => `szugar-two-faced-cloth-${mat.userData.flags}`;
    return mat;
  }

  const lumOf = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  const WHITE = new THREE.Color('#ffffff');
  /** A face's flat colour: a metal's own colour, else the face colour. */
  function faceTint(spec, fin) {
    if (spec.print === 'relief') return reliefMetal(spec.colors);
    return fin.base || spec.colors[0] || spec.color;
  }

  /** Point a module's material at its outer and inner faces. */
  function applyFaces(mat, outerSpec, innerSpec) {
    const u = mat.userData.faceUniforms;
    const p1 = printFor(outerSpec); const p2 = printFor(innerSpec);
    // a drawn print carries its colour in the texture; a luxe fabric or a plain is a tint
    const t1 = p1 && p1.map ? p1.map : whiteTex; const t2 = p2 && p2.map ? p2.map : whiteTex;
    mat.map = t1;
    u.map2.value = t2;
    // the shader takes the outer texture's uv transform; rescale for the inner one
    u.uvScale2.value.set(t2.repeat.x / (t1.repeat.x || 1), t2.repeat.y / (t1.repeat.y || 1));
    const f1 = FINISHES[outerSpec.print] || FINISHES.plain;
    const f2 = FINISHES[innerSpec.print] || FINISHES.plain;
    u.tint1.value.set(p1 && p1.map ? '#ffffff' : faceTint(outerSpec, f1));
    u.tint2.value.set(p2 && p2.map ? '#ffffff' : faceTint(innerSpec, f2));
    u.fin1.value.set(f1.metal, f1.rough, f1.irid, f1.coat);
    u.fin2.value.set(f2.metal, f2.rough, f2.irid, f2.coat);
    u.ext1.value.set(f1.aniso, f1.sheenRough, f1.spec, f1.alpha);
    u.ext2.value.set(f2.aniso, f2.sheenRough, f2.spec, f2.alpha);
    u.fxMap1.value = (p1 && p1.fx) || whiteTex; u.fxOn1.value = p1 && p1.fx ? 1 : 0;
    u.fxMap2.value = (p2 && p2.fx) || whiteTex; u.fxOn2.value = p2 && p2.fx ? 1 : 0;
    // sheen: the face's own colour lifted towards white (a dark cloth glows less than a pale one)
    const sheenOf = (spec, f, target) => {
      const col = new THREE.Color(faceTint(spec, f));
      target.copy(col).lerp(WHITE, 0.5).multiplyScalar(f.sheen * (1 - 0.55 * Math.min(1, lumOf(col) * 1.6)));
    };
    sheenOf(outerSpec, f1, u.sheenC1.value); sheenOf(innerSpec, f2, u.sheenC2.value);
    // iridescence, clearcoat, sheen, anisotropy and transparency cost shader work: on only when a face needs them
    const irid = f1.irid > 0 || f2.irid > 0;
    const coat = f1.coat > 0 || f2.coat > 0;
    const sheen = f1.sheen > 0 || f2.sheen > 0;
    const aniso = f1.aniso > 0 || f2.aniso > 0;
    const sheer = f1.alpha < 1 || f2.alpha < 1;
    const fx = u.fxOn1.value > 0 || u.fxOn2.value > 0;
    mat.iridescence = irid ? 1 : 0;
    mat.clearcoat = coat ? 1 : 0;
    mat.clearcoatRoughness = f1.coat > 0 ? f1.coatRough : f2.coatRough;
    mat.sheen = sheen ? 1 : 0;
    mat.anisotropy = aniso ? 1 : 0;
    mat.transparent = sheer;
    mat.depthWrite = true;
    const flags = `${irid ? 'i' : ''}${coat ? 'c' : ''}${sheen ? 's' : ''}${fx ? 'f' : ''}${aniso ? 'a' : ''}${sheer ? 't' : ''}`;
    if (flags !== mat.userData.flags) { mat.userData.flags = flags; mat.needsUpdate = true; }
    // the relief follows the outer face; an inner face of another kind takes little of it
    mat.bumpMap = (p1 && p1.bump) || weaveTex;
    // a mirror face (chrome, holo, mercury) magnifies the weave relief: none there. Very dark
    // plains show it as lumpy noise: half there.
    const shiny1 = SHINY.has(outerSpec.print); const shiny2 = SHINY.has(innerSpec.print);
    mat.bumpScale = shiny1 ? 0 : f1.bump * (outerSpec.print === 'plain' && lumOf(outerSpec.colors[0] || outerSpec.color) < 0.15 ? 0.5 : 1);
    const sameKind = innerSpec.print === outerSpec.print;
    u.bumpK2.value = shiny2 || f2.bump === 0 ? 0 : sameKind ? 1 : 0.3;
  }

  function refreshFaces(list = outfitMeshes, specOf = faceSpec) {
    for (const om of list) {
      const outer = face;
      const inner = face === 'side1' ? 'side2' : 'side1';
      const so = specOf(outer, om.module.index); const si = specOf(inner, om.module.index);
      applyFaces(om.front.userData.faceMat || om.front.material, so, si);
      // a reflective face magnifies every small dent in the cloth: its normals are smoothed (3 passes)
      const smooth = (sp) => (FINISHES[sp.print] || FINISHES.plain).smooth;
      // (a luxe outfit's normals are already smoothed across its joins: garment-mesh luxeFinish)
      if (!om.smoothed && !(om.mesh && om.mesh.normalsSmoothed) && (smooth(so) || smooth(si))) { smoothNormals(om.geo, 3); om.smoothed = true; }
    }
    if (outline) applyOutline(true);
    dirty = true;
  }

  // ---- outfit: geometry -------------------------------------------------------
  function clearOutfitMeshes() {
    for (const om of outfitMeshes) {
      outfitGroup.remove(om.front);
      om.geo.dispose();
      (om.front.userData.faceMat || om.front.material).dispose(); // its textures are shared (chrome-prints.js cache)
    }
    for (const tm of trimMeshes) { outfitGroup.remove(tm); tm.geometry.dispose(); }
    outfitMeshes = [];
    trimMeshes = [];
  }

  const isScan = () => !!(bodyFit && bodyFit.fromScan);
  /** Girths the garments are drawn for: the body as shown (a mannequin already carries the change). */
  function currentGirths() {
    const p = bodyProfile && bodyProfile.params ? bodyProfile.params : mannequinProfile(bodyBase).params;
    return bodyGirths({ params: p }, bodyDelta);
  }

  /** The fit report for the current body and change, without building any geometry. */
  function quickReport() {
    if (isScan() && bodyProfile) {
      return outfitFitReport(outfitDrafts, changedGirths(currentGirths(), bodyDelta), { profile: bodyProfile, deltaCm: bodyDelta });
    }
    const prof = mannequinProfile(changedParams(bodyBase, bodyDelta));
    return outfitFitReport(outfitDrafts, bodyGirths(prof, bodyDelta), { profile: prof });
  }

  /** Meshes for a built outfit, added to `group`: [{geo, front, prep, module, mesh}] and the trim meshes. */
  function makeOutfitMeshes(res, group) {
    const meshes = []; const trims = [];
    const trimSinks = {};
    for (const mod of res.modules) {
      const mesh = mod.mesh;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
      // uv is in cloth cm: each piece starts the print tile at its own place, so a large
      // motif does not line up at the same spot on both legs or on every panel
      const uvs = Float32Array.from(mesh.uvs);
      const du = (mod.index * 17.3) % 44; const dv = (mod.index * 29.1) % 44;
      for (let i = 0; i < uvs.length; i += 2) { uvs[i] += du; uvs[i + 1] += dv; }
      // the left leg or sleeve of a pair is its own piece of cloth, cut from further along the roll
      const gs = (mesh.grids || []).slice().sort((a, b) => a.start - b.start);
      gs.forEach((g, k) => {
        if (!/^(leg|arm)L$/.test(g.field || '')) return;
        const end = k + 1 < gs.length ? gs[k + 1].start : uvs.length / 2;
        for (let v = g.start; v < end; v++) uvs[2 * v + 1] += 21;
      });
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      // a princess panel or a pleat recess shows the other face (the shader reads faceSwap)
      if (mesh.faceSwap) geo.setAttribute('faceSwap', new THREE.BufferAttribute(mesh.faceSwap, 1));
      geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
      geo.computeBoundingSphere();
      // one mesh, both faces (outer on the front faces, inner on the back faces)
      const front = new THREE.Mesh(geo, makeFaceMaterial());
      front.userData.faceMat = front.material;
      front.castShadow = true; front.receiveShadow = true;
      front.name = `${mod.kind}:cloth`;
      group.add(front);
      const prep = prepareMotion(mesh);
      meshes.push({ geo, front, prep, module: mod, mesh });
      for (const [k, t] of Object.entries(mod.trims)) (trimSinks[k] = trimSinks[k] || []).push(t);
    }
    // one merged mesh per trim material (few draw calls on phones)
    for (const [k, list] of Object.entries(trimSinks)) {
      let nv = 0; let ni = 0;
      for (const t of list) { nv += t.positions.length / 3; ni += t.indices.length; }
      const pos = new Float32Array(nv * 3); const nrm = new Float32Array(nv * 3); const idx = new Uint32Array(ni);
      let vo = 0; let io = 0;
      for (const t of list) {
        pos.set(t.positions, vo * 3); nrm.set(t.normals, vo * 3);
        for (let i = 0; i < t.indices.length; i++) idx[io + i] = t.indices[i] + vo;
        vo += t.positions.length / 3; io += t.indices.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(geo, k === 'zip' ? trimMats.zipLine : (trimMats[k] || trimMats.zip));
      m.userData.mat = m.material;
      m.castShadow = k !== 'stitch' && k !== 'seam'; m.receiveShadow = true; m.name = `trim:${k}`;
      group.add(m);
      trims.push(m);
    }
    return { meshes, trims };
  }

  function rebuildOutfit() {
    clearOutfitMeshes();
    outfit = null;
    if (!outfitDrafts.length || !bodyProfile) { lastReport = quickReport(); dirty = true; return lastReport; }
    // a scan can't be reshaped: it is dressed as it is, and the change is reported on
    const res = buildOutfit(outfitDrafts, bodyProfile, { girths: currentGirths(), reportDeltaCm: isScan() ? bodyDelta : 0, display: displayMode });
    outfit = res;
    const made = makeOutfitMeshes(res, outfitGroup);
    outfitMeshes = made.meshes; trimMeshes = made.trims;
    refreshFaces();
    lastReport = res.fits.map((f) => ({ kind: f.kind, status: f.status, setting: f.setting, message: f.message, shown: f.shown !== false }));
    if (amp > 0) poseOutfit(simTime, amp, swayMode);
    frameCamera();
    dirty = true;
    return lastReport;
  }

  function poseOutfit(t, a, mode, list = outfitMeshes) {
    let changed = false;
    for (const om of list) {
      if (!om.prep) continue;
      if (applyOutfitMotion(om.mesh, om.prep, t, { amplitude: a, mode })) {
        om.geo.attributes.position.needsUpdate = true;
        om.geo.attributes.normal.needsUpdate = true;
        changed = true;
      }
    }
    return changed;
  }

  /**
   * Show a whole outfit: drafts are garment-module drafts (with shape3d). One
   * mesh per module (outer face + inner face), joins zipped, adjusters set for
   * the current body. Returns the fit report [{kind, status, setting, message}].
   */
  function setOutfit(drafts) {
    if (disposed) return [];
    outfitDrafts = Array.isArray(drafts) ? drafts.filter((d) => d && d.shape3d) : [];
    // per-module faces belong to the pieces: a draft may carry its own `faces`
    moduleFaces = outfitDrafts.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? { side1: d.faces.side1, side2: d.faces.side2 } : undefined));
    if (outfitDrafts.length) { garment = null; skirt.visible = false; }
    startCrossFade();
    framed = framed && userMoved;
    flushBody(false);
    updateLabel();
    return rebuildOutfit();
  }

  function updateLabel() {
    const on = isScan() ? 'your body scan' : 'a mannequin';
    if (!outfitDrafts.length) {
      canvas.setAttribute('aria-label', garment ? `3D preview of the skirt on ${on}. Drag to turn, pinch or scroll to zoom.` : baseLabel);
      return;
    }
    const and = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0]);
    // sleeves come as a pair: 'full-length bell sleeves', as the page calls them
    const name = (d) => String(d.label || d.kind).toLowerCase().replace(/sleeve$/, 'sleeves');
    const worn = wornDrafts(outfitDrafts);
    const BASE = { 'skirt-length': 'skirt base', 'trouser-leg': 'shorts base', sleeve: 'bodice' };
    const out = outfitDrafts.map((d, i) => i).filter((i) => !worn.includes(i));
    const needs = (d) => BASE[d.kind] && !outfitDrafts.some((x) => x.kind === BASE[d.kind].replace(' ', '-'));
    const kept = out.filter((i) => !needs(outfitDrafts[i])).map((i) => name(outfitDrafts[i]));
    const lone = out.filter((i) => needs(outfitDrafts[i])).map((i) => `${name(outfitDrafts[i])}, which needs a ${BASE[outfitDrafts[i].kind]}`);
    const keptText = (kept.length ? ` Not shown: ${and(kept)}, kept to swap in (you wear one base and one length at a time).` : '')
      + (lone.length ? ` Not worn: ${lone.join('; ')}.` : '');
    canvas.setAttribute('aria-label', `3D preview of your outfit (${and(worn.map((i) => name(outfitDrafts[i])))}) on ${on}.${keptText} Drag to turn, pinch or scroll to zoom.`);
  }

  /** Both faces of a reversible outfit: {side1:{color, print, colors}, side2:{...}}. */
  function setFaces(f = {}) {
    if (disposed) return;
    for (const side of ['side1', 'side2']) if (f[side]) faces[side] = { ...faces[side], ...f[side] };
    refreshFaces();
  }

  /** Which face is outside: 'side1' (usually the print) or 'side2' (plain). */
  function setFace(side) {
    if (disposed || (side !== 'side1' && side !== 'side2')) return;
    face = side;
    refreshFaces();
  }

  /** Faces for one module (pieces from different designers have different cloth). */
  function setModuleFaces(index, f) {
    if (disposed || !Number.isInteger(index) || index < 0) return;
    moduleFaces[index] = f ? { side1: f.side1 ? { ...f.side1 } : undefined, side2: f.side2 ? { ...f.side2 } : undefined } : undefined;
    refreshFaces();
  }

  /**
   * "Your body changes": bust, waist, hip change by deltaCm (upper arm and
   * thigh in proportion). Each garment is drawn taken in or let out by its
   * adjusters. Returns [{kind, status: 'fits'|'loose'|'tight'|'wontfit'|'mismatch', setting, message}]
   * ('wontfit': a join no bigger than the limb it goes round; see garment-mesh moduleFit).
   */
  function setBodyChange(deltaCm) {
    if (disposed) return [];
    const d = clampDelta(deltaCm);
    const changed = d !== bodyDelta;
    bodyDelta = d;
    // the report is immediate; the picture follows (throttled, so a slider stays smooth)
    lastReport = quickReport();
    if (isScan()) {
      // a scan can't be reshaped: it stays dressed as it is; only the report changes
      if (outfit) for (const m of outfit.modules) { const r = lastReport[m.index]; if (r) m.fit = { ...m.fit, ...r }; }
      return lastReport.slice();
    }
    if (changed || !bodyProfile) scheduleBody();
    return lastReport.slice();
  }

  function scheduleBody() {
    pendingBody = true;
    dirty = true;
    if (bodyTimer) return;
    const wait = Math.max(0, 120 - (performance.now() - lastBodyBuild));
    bodyTimer = setTimeout(() => { bodyTimer = 0; flushBody(true); }, wait);
  }

  /** Draw a pending body change now (snapshots, tests and the end of a drag). */
  function flushBody(draw = true) {
    if (bodyTimer) { clearTimeout(bodyTimer); bodyTimer = 0; }
    if (!pendingBody || disposed) return;
    pendingBody = false;
    lastBodyBuild = performance.now();
    applyMannequin(false);
    rebuildSkirt();
    if (draw) rebuildOutfit();
  }

  function applyMannequin(reframe) {
    const params = changedParams(bodyBase, bodyDelta);
    const geo = makeMannequin(params);
    const prof = mannequinProfile(params);
    const old = mannequin.geometry;
    mannequin.geometry = geo;
    old.dispose();
    for (const m of extrasGroup.children.slice()) { extrasGroup.remove(m); m.geometry.dispose(); }
    for (const e of (geo.userData.extras || [])) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(e.positions, 3));
      g.setIndex(e.indices);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, extraMats[e.material] || mannequinMat);
      m.castShadow = true; m.receiveShadow = true; m.name = `figure:${e.name}`;
      extrasGroup.add(m);
    }
    // a heel or a plinth lifts the figure (and everything it wears) off the floor
    figure.position.y = geo.userData.liftCm || 0;
    // Free the scan's GPU buffers (three re-uploads them if the scan is shown again).
    if (scanMesh) { figure.remove(scanMesh); scanMesh.geometry.dispose(); scanMesh = null; }
    mannequin.visible = true;
    bodyProfile = prof;
    bodyFit = {
      waistY: prof.waistY, hipY: prof.hipY, kneeY: prof.kneeY, heightCm: prof.heightCm,
      aspect: prof.aspect, radiusAt: prof.radiusAt, sampleGirth: prof.sampleGirth,
    };
    void reframe;
  }

  function setBodyFromMeasurements(m = {}) {
    if (disposed) return [];
    const wasScan = bodyFit && bodyFit.fromScan;
    bodyBase = bodyParams(m);
    pendingBody = false; if (bodyTimer) { clearTimeout(bodyTimer); bodyTimer = 0; }
    applyMannequin(true);
    frameCamera(!!wasScan);
    rebuildSkirt();
    return rebuildOutfit();
  }

  function setBodyFromMesh(mesh, info = {}) {
    if (disposed || !mesh || !mesh.geometry || !mesh.geometry.attributes.position) return;
    const geo = mesh.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (scanMesh) {
      figure.remove(scanMesh);
      // a replaced scan's GPU buffers are freed (three re-uploads them if it comes back)
      if (scanMesh.geometry !== geo) scanMesh.geometry.dispose();
    }
    // Our own mesh sharing the scan's geometry, so the caller's mesh (and its
    // material / parent) is left untouched.
    mesh.updateMatrixWorld(true);
    // Scans come with either winding; render the outside only (double-sided
    // bodies leak through close-fitting cloth on some GPUs).
    const vol = signedVolume(geo);
    const side = vol > 0 ? THREE.FrontSide : vol < 0 ? THREE.BackSide : THREE.DoubleSide;
    if (scanMat.side !== side) { scanMat.side = side; scanMat.needsUpdate = true; }
    scanMesh = new THREE.Mesh(geo, scanMat);
    scanMesh.matrixAutoUpdate = false;
    scanMesh.matrix.copy(mesh.matrixWorld);
    scanMesh.castShadow = true;
    scanMesh.receiveShadow = true;
    figure.add(scanMesh);
    mannequin.visible = false;
    const box = new THREE.Box3().setFromObject(mesh);
    const h = box.max.y - Math.min(0, box.min.y);
    const waistY = Number.isFinite(info.waistY) ? info.waistY : 0.63 * h;
    const hipY = Number.isFinite(info.hipY) && info.hipY < waistY ? info.hipY : waistY - 20;
    pendingBody = false; if (bodyTimer) { clearTimeout(bodyTimer); bodyTimer = 0; }
    bodyFit = sliceBodyMesh(mesh, { waistY, hipY, slices: info.slices });
    bodyProfile = scanProfile(bodyFit, h, waistY, hipY, info.measurements || {});
    framed = false;
    frameCamera(true);
    rebuildSkirt();
    updateLabel();
    rebuildOutfit();
  }

  function setGarment(shape) {
    if (disposed) return;
    garment = shape ? { ...shape } : null;
    if (garment && outfitDrafts.length) { outfitDrafts = []; clearOutfitMeshes(); outfit = null; }
    rebuildSkirt();
    updateLabel();
  }

  // Whole number of repeats around the skirt so the print meets cleanly at
  // the centre-back seam (u runs 0 -> finished hip circumference).
  function fitPatternRepeat() {
    if (!patternTex || !skirt.geometry.userData.garment) return;
    const period = patternTex.userData.periodCm || 2.4;
    const hip = skirt.geometry.userData.garment.hip;
    patternTex.repeat.x = Math.max(1, Math.round(hip / period)) / hip;
  }

  function setFabric(f = {}) {
    if (disposed) return;
    Object.assign(fabric, f);
    const sheen = THREE.MathUtils.clamp(Number(fabric.sheen) || 0, 0, 1);
    const base = new THREE.Color(fabric.color || DEFAULT_FABRIC.color);
    // the skirt's own copy of a shared finish (its repeat is fitted round the skirt)
    if (patternTex) { patternTex.dispose(); patternTex = null; }
    const print = PRINTS.includes(fabric.pattern) && fabric.pattern !== 'plain' ? fabric.pattern : null;
    const colors = Array.isArray(fabric.colors) && fabric.colors.length ? fabric.colors : [`#${base.getHexString()}`];
    const pt0 = print ? finishTextures(print, colors, THREE, { anisotropy: maxAniso() }) : null;
    const pt = pt0 && pt0.map ? pt0 : null; // a luxe fabric is a flat colour (its finish below)
    const fin = FINISHES[pt ? print : 'plain'];
    const lux = !pt && print ? FINISHES[print] : null;
    if (pt) {
      patternTex = pt.map.clone();
      patternTex.userData.periodCm = pt.periodCm;
      fabricMat.map = patternTex;
      fitPatternRepeat();
      fabricMat.color.set('#ffffff');
      fabricMat.metalness = fin.metal;
      fabricMat.roughness = fin.rough;
      fabricMat.sheen = 0;
      if (pt.placeholder) {
        const asked = fabric.pattern;
        pt.ready.then(() => { if (!disposed && fabric.pattern === asked) setFabric({}); });
      }
    } else {
      fabricMat.map = null;
      fabricMat.color.copy(lux && lux.base ? new THREE.Color(lux.base) : base);
      fabricMat.metalness = lux ? lux.metal : 0;
      fabricMat.roughness = lux ? lux.rough : 0.86 - 0.32 * sheen;
      fabricMat.sheen = lux ? lux.sheen : 0.15 + 0.85 * sheen;
    }
    fabricMat.sheenRoughness = 0.65 - 0.3 * sheen;
    fabricMat.sheenColor.copy(base).lerp(new THREE.Color('#ffffff'), 0.55);
    fabricMat.needsUpdate = true;
    dirty = true;
  }

  function setMotion(m) {
    if (!MOTIONS.includes(m)) return;
    motion = m;
    if (m !== 'still') swayMode = m;
    dirty = true;
  }

  function setAutoRotate(on) {
    autoRotate = !!on;
    controls.autoRotate = autoRotate;
    dirty = true;
  }

  // ---- loop -------------------------------------------------------------------
  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const moved = controls.update(dt);
    const target = motion === 'still' ? 0 : 1;
    if (amp !== target) {
      amp += (target - amp) * Math.min(1, dt * 2.5);
      if (Math.abs(target - amp) < 0.003) amp = target;
    }
    if (skirt.visible && restPositions) {
      if (amp > 0) {
        simTime += dt;
        applySway(skirt.geometry, restPositions, simTime, { amplitude: amp, mode: swayMode });
        skirtAtRest = false;
        dirty = true;
      } else if (!skirtAtRest) {
        applySway(skirt.geometry, restPositions, simTime, { mode: 'still' });
        skirtAtRest = true;
        dirty = true;
      }
    }
    // walking: the whole figure turns its hips a little and shifts its weight
    // from foot to foot with each step (the cloth swings with the stride)
    if (poseFigure(simTime, swayMode === 'walk' ? amp : 0)) dirty = true;
    if (outfitMeshes.length) {
      if (amp > 0) {
        if (!(skirt.visible && restPositions)) simTime += dt;
        if (poseOutfit(simTime, amp, swayMode)) dirty = true;
      } else if (poseOutfit(simTime, 0, 'still')) dirty = true;
    }
    if (moved || dirty) render();
    raf = requestAnimationFrame(tick);
  }

  /** Walking: the figure turns its hips and shifts its weight from foot to foot with each step. */
  function poseFigure(t, wAmp) {
    if (!(wAmp > 0) && figure.rotation.y === 0 && figure.rotation.z === 0) return false;
    const ph = TAU_STRIDE * t;
    figure.rotation.y = wAmp > 0 ? wAmp * 0.08 * Math.sin(ph) : 0;
    figure.rotation.z = wAmp > 0 ? wAmp * 0.012 * Math.sin(ph + 0.4) : 0;
    return true;
  }

  function updateRunning() {
    const should = !disposed && visible && tabVisible;
    if (should && !running) {
      running = true;
      lastNow = performance.now();
      dirty = true;
      raf = requestAnimationFrame(tick);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  }

  function resize() {
    const w = container.clientWidth;
    let h = container.clientHeight;
    if (!w) return;
    if (!h) h = Math.round(w * 1.15);
    renderer.setSize(w, h, false);
    backdrop.setResolution(w * renderer.getPixelRatio(), h * renderer.getPixelRatio());
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (framed && !userMoved) frameCamera();
    dirty = true;
    if (running) render();
  }

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container); else window.addEventListener('resize', resize);
  const io = typeof IntersectionObserver === 'function'
    ? new IntersectionObserver((entries) => {
      for (const e of entries) visible = e.isIntersecting;
      updateRunning();
    }, { threshold: 0 })
    : null;
  if (io) io.observe(container);
  const onVisibility = () => { tabVisible = !document.hidden; updateRunning(); };
  document.addEventListener('visibilitychange', onVisibility);
  const onContextLost = (e) => { e.preventDefault(); running = false; cancelAnimationFrame(raf); };
  const onContextRestored = () => { dirty = true; updateRunning(); };
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);
  const onReducedChange = (e) => {
    if (e.matches) { setMotion('still'); setAutoRotate(false); }
  };
  if (reducedQuery && reducedQuery.addEventListener) reducedQuery.addEventListener('change', onReducedChange);

  // ---- initial content ------------------------------------------------------------
  resize();
  setBodyFromMeasurements(opts.body || {});
  setFabric(opts.fabric || {});
  if (opts.garment) setGarment(opts.garment);
  if (opts.faces) setFaces(opts.faces);
  if (opts.outfit) setOutfit(opts.outfit);
  updateRunning();
  render();

  // ---- outline (black garments, white mannequin, white ground) -----------------
  const outlineMats = {
    black: new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, toneMapped: false }),
    white: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }),
  };
  const whiteBg = new THREE.Color(0xffffff);
  let toneBefore = renderer.toneMapping;
  function applyOutline(on, lists = [outfitMeshes], trimsLists = [trimMeshes]) {
    for (const list of lists) for (const om of list) om.front.material = on ? outlineMats.black : (om.front.userData.faceMat || om.front.material);
    for (const list of trimsLists) for (const m of list) m.material = on ? outlineMats.black : (m.userData.mat || m.material);
    mannequin.material = on ? outlineMats.white : mannequinMat;
    if (scanMesh) scanMesh.material = on ? outlineMats.white : scanMat;
    skirt.material = on ? outlineMats.black : fabricMat;
    scene.background = on ? whiteBg : bgTex;
    floor.visible = !on; contact.visible = !on; backdrop.mesh.visible = !on;
    if (on && renderer.toneMapping !== THREE.NoToneMapping) { toneBefore = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; }
    if (!on) renderer.toneMapping = toneBefore;
    dirty = true;
  }
  /** Outline view: garments unlit black, the mannequin white, the ground white (the UI toggle and the verification masks). */
  function setOutline(on) {
    if (disposed) return outline;
    outline = !!on;
    applyOutline(outline);
    if (running) render();
    return outline;
  }

  // ---- cross-fade between the old and the new garments (0.4 s; off under reduced motion) ----
  let fadeEl = null; let fadeTimer = 0;
  function startCrossFade() {
    if (reduced || opts.crossFade === false || !running || !outfitMeshes.length || typeof document === 'undefined') return;
    try {
      render();
      const c = document.createElement('canvas');
      c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d');
      if (!g) return;
      g.drawImage(canvas, 0, 0);
      if (fadeEl) fadeEl.remove();
      if (fadeTimer) clearTimeout(fadeTimer);
      if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
      Object.assign(c.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', pointerEvents: 'none', opacity: '1', transition: 'opacity 0.4s ease' });
      c.setAttribute('aria-hidden', 'true');
      container.appendChild(c);
      fadeEl = c;
      requestAnimationFrame(() => { if (fadeEl === c) c.style.opacity = '0'; });
      fadeTimer = setTimeout(() => { c.remove(); if (fadeEl === c) fadeEl = null; fadeTimer = 0; }, 460);
    } catch { /* a fade is decoration only */ }
  }

  // ---- shots: fixed cameras, lights and poses (Lookbook, option snapshots, stills) ----
  const heightNow = () => (bodyFit && bodyFit.heightCm) || 166;
  function frameShot(shot, aspect) {
    const fr = shot.framing || {};
    const preset = CAMERA_PRESETS[fr.preset] || CAMERA_PRESETS.full;
    const H = heightNow();
    const k = Number(fr.refHeightCm) > 0 ? H / Number(fr.refHeightCm) : 1;
    const lift = figure.position.y || 0;
    const top = Number.isFinite(fr.yTopCm) ? fr.yTopCm * k + lift : preset.top(H + lift, bodyFit && { ...bodyFit, waistY: bodyFit.waistY + lift, kneeY: bodyFit.kneeY + lift });
    const bottom = Number.isFinite(fr.yBottomCm) ? fr.yBottomCm * k + lift : preset.bottom(H + lift, bodyFit && { ...bodyFit, waistY: bodyFit.waistY + lift, kneeY: bodyFit.kneeY + lift });
    const half = Math.max(4, (top - bottom) / 2);
    const vfov = THREE.MathUtils.degToRad(preset.fov / 2);
    const halfW = Number.isFinite(fr.halfWidthCm) ? fr.halfWidthCm * k : preset.halfW(half);
    const dist = Math.max((half / Math.tan(vfov)) * preset.pad, halfW / (Math.tan(vfov) * Math.max(0.3, aspect)));
    const ca = THREE.MathUtils.degToRad(90 - (Number(fr.centreThDeg) || 0));
    const cr = (Number(fr.centreRadiusCm) || 0) * k;
    const target = new THREE.Vector3(cr * Math.cos(ca), (top + bottom) / 2, cr * Math.sin(ca));
    const ya = THREE.MathUtils.degToRad(90 - (Number(shot.yawDeg) || 0));
    const dir = new THREE.Vector3(Math.cos(ya), preset.elev, Math.sin(ya)).normalize();
    return { fov: preset.fov, target, pos: target.clone().addScaledVector(dir, dist) };
  }
  function lightShot(name) {
    const L = LIGHT_PRESETS[name] || LIGHT_PRESETS.studio;
    hemi.intensity = L.hemi; key.intensity = L.key; rim.intensity = L.rim; fill.intensity = L.fill;
    scene.environmentIntensity = L.env; renderer.toneMappingExposure = L.exposure;
  }
  /** Pose a mesh list for a shot: motion still | walk | sway | turn at phase 0..1 of its cycle. */
  function poseShot(shot, list) {
    const ph = ((Number(shot.phase) || 0) % 1 + 1) % 1;
    const m = shot.motion || 'still';
    figure.rotation.set(0, 0, 0);
    if (m === 'walk') { const t = ph / 0.9; poseOutfit(t, 1, 'walk', list); poseFigure(t, 1); return; }
    if (m === 'sway') { poseOutfit(ph / 0.42, 1, 'sway', list); return; }
    poseOutfit(0, 0, 'still', list);
    if (m === 'turn') figure.rotation.y = ph * Math.PI * 2;
  }
  function capture(shot, o, list) {
    const w = Math.max(16, Math.round(Number(o.w) || 480)); const h = Math.max(16, Math.round(Number(o.h) || 720));
    const prevPR = renderer.getPixelRatio(); const prevSize = renderer.getSize(new THREE.Vector2());
    const saved = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, aspect: camera.aspect,
      li: [hemi.intensity, key.intensity, rim.intensity, fill.intensity, scene.environmentIntensity, renderer.toneMappingExposure] };
    try {
      // o.supersample (1..3): draw at that multiple and filter down, for print-quality stills
      const ss = Math.max(1, Math.min(3, Math.round(Number(o.supersample) || 1)));
      renderer.setPixelRatio(ss); renderer.setSize(w, h, false);
      backdrop.setResolution(w * ss, h * ss);
      const fr = frameShot(shot, w / h);
      camera.aspect = w / h; camera.fov = fr.fov; camera.updateProjectionMatrix();
      camera.position.copy(fr.pos); camera.lookAt(fr.target);
      if (!outline) lightShot(shot.light);
      poseShot(shot, list);
      // o.mannequinTone: a dark satin form under pale cloth (stills and the Lookbook)
      if (o.mannequinTone && !outline) { saved.tone = [mannequinMat.color.getHex(), mannequinMat.roughness]; mannequinMat.color.set(o.mannequinTone); mannequinMat.roughness = lumOf(o.mannequinTone) < 0.2 ? 0.42 : 0.58; }
      // o.field: [wall, floor] of the studio backdrop behind the look (lookbook-plan.js editorialStyle)
      if (Array.isArray(o.field) && o.field.length >= 2 && !outline) {
        saved.field = backdrop.getColours();
        backdrop.setColours(o.field[0], o.field[1]);
      }
      // a close detail shot shows the chrome zip teeth; every other view a darker line
      const teeth = !outline && shot.framing && shot.framing.preset === 'crop';
      const zips = [];
      if (teeth) figure.traverse((m) => { if (m.isMesh && m.name === 'trim:zip' && m.material === trimMats.zipLine) { m.material = trimMats.zip; zips.push(m); } });
      renderer.render(scene, camera); // read in the same frame it is drawn
      for (const m of zips) m.material = trimMats.zipLine;
      const type = o.type || 'image/webp';
      let src = canvas;
      if (ss > 1) {
        // filter the big frame down in halves (a clean box filter, no shimmer on fine relief)
        let cur = canvas; let cw = canvas.width; let ch = canvas.height;
        while (cw > w * 1.01) {
          const nw = Math.max(w, Math.round(cw / 2)); const nh = Math.max(h, Math.round(ch / 2));
          const c2 = document.createElement('canvas'); c2.width = nw; c2.height = nh;
          const g2 = c2.getContext('2d'); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
          g2.drawImage(cur, 0, 0, nw, nh);
          cur = c2; cw = nw; ch = nh;
        }
        src = cur;
      }
      let url = src.toDataURL(type, o.quality ?? 0.86);
      if (type === 'image/webp' && !url.startsWith('data:image/webp')) url = src.toDataURL('image/png');
      return url;
    } finally {
      if (saved.tone) { mannequinMat.color.setHex(saved.tone[0]); mannequinMat.roughness = saved.tone[1]; }
      if (saved.field) backdrop.setColours(...saved.field);
      [hemi.intensity, key.intensity, rim.intensity, fill.intensity, scene.environmentIntensity, renderer.toneMappingExposure] = saved.li;
      renderer.setPixelRatio(prevPR); renderer.setSize(prevSize.x, prevSize.y, false);
      backdrop.setResolution(prevSize.x * prevPR, prevSize.y * prevPR);
      camera.fov = saved.fov; camera.aspect = saved.aspect; camera.updateProjectionMatrix();
      camera.position.copy(saved.pos); controls.target.copy(saved.target); camera.lookAt(saved.target); controls.update();
      figure.rotation.set(0, 0, 0);
      poseOutfit(simTime, amp, amp > 0 ? swayMode : 'still', list);
      if (list === outfitMeshes) poseFigure(simTime, swayMode === 'walk' ? amp : 0);
      dirty = true;
    }
  }
  /** Faces for a shot: {side1, side2} for every piece, an array per piece, or 'neutral' (pearl both sides). */
  function shotFaceSpec(f, fallback) {
    if (!f) return fallback;
    if (f === 'neutral') return (side) => ({ print: 'plain', colors: [NEUTRAL_HEX], color: NEUTRAL_HEX, _s: side });
    return (side, index) => {
      const per = Array.isArray(f) ? f[index] : f;
      const g = (per && per[side]) || faces[side] || DEFAULT_FACES[side];
      const print = finishId(g);
      const colors = Array.isArray(g.colors) && g.colors.length ? g.colors : [g.color || (side === 'side1' ? '#ADB1B6' : '#2E333B')];
      return { print, colors, color: g.color || colors[0] };
    };
  }
  /**
   * One Lookbook shot of the outfit on the stage, as a data URL (WebP where the browser
   * writes it, else PNG). shot: {yawDeg, framing: {preset, yTopCm, yBottomCm, centreThDeg,
   * centreRadiusCm, refHeightCm}, light, motion, phase}. Rendered and read in the same
   * frame; the stage's view, light and pose are restored after.
   */
  /** Pose numbers the mannequin takes: {armAngleDeg, armFwdDeg}, each only when a number. */
  function poseParams(pose) {
    const out = {};
    if (pose && Number.isFinite(Number(pose.armAngleDeg))) out.armAngleDeg = Number(pose.armAngleDeg);
    if (pose && Number.isFinite(Number(pose.armFwdDeg))) out.armFwdDeg = Number(pose.armFwdDeg);
    return out;
  }
  /**
   * The editorial pose for the Lookbook (arms 12-15 degrees from the body, swung forwards for a
   * side view): the stage's figure and garments are rebuilt in it. null returns to the A-pose
   * of the workspace. A scan keeps its own pose.
   */
  let poseBase = null;
  function setPose(pose) {
    if (disposed || isScan()) return false;
    if (pose) {
      if (!poseBase) poseBase = { armAngleDeg: bodyBase.armAngleDeg, armFwdDeg: bodyBase.armFwdDeg };
      bodyBase = { ...bodyBase, ...poseParams(pose) };
    } else if (poseBase) {
      bodyBase = { ...bodyBase, armAngleDeg: poseBase.armAngleDeg, armFwdDeg: poseBase.armFwdDeg };
      poseBase = null;
    } else return false;
    applyMannequin(false);
    rebuildOutfit();
    return true;
  }

  function renderShot(shot = {}, o = {}) {
    if (disposed) return null;
    flushBody(true);
    if (o.faces) refreshFaces(outfitMeshes, shotFaceSpec(o.faces, faceSpec));
    try { return capture(shot, o, outfitMeshes); } finally { if (o.faces) refreshFaces(); render(); }
  }
  /**
   * Shots of a look built off the stage (options in NEUTRAL faces, a Lookbook of a look not
   * worn): the stage's own garments are hidden, never rebuilt, and shown again after.
   */
  function renderLookShots(drafts, shots = [], o = {}) {
    if (disposed || !bodyProfile) return [];
    flushBody(true);
    const list = (Array.isArray(drafts) ? drafts : []).filter((d) => d && d.shape3d);
    if (!list.length) return [];
    // o.pose: the editorial pose for these shots (arms lower, or swung forwards for a side view);
    // the stage's body and garments are untouched
    if ((o.pose || o.figure) && !isScan()) {
      // o.figure: 'standard' | 'gallery' | 'gallery-black' (display-figure.js): the gallery
      // figure's geometry and surface for these shots only
      const saved = bodyBase;
      const variant = o.figure ? normalizeFigure(o.figure) : null;
      bodyBase = { ...bodyBase, ...poseParams(o.pose), ...(variant ? { figure: figureGeometryParam(variant) } : {}) };
      const savedMat = variant && variant !== 'standard' ? mannequinMat.clone() : null;
      if (savedMat) applyFigureSurface(mannequinMat, variant);
      applyMannequin(false);
      try { return renderLookShots(drafts, shots, { ...o, pose: null, figure: null, mannequinTone: savedMat ? null : o.mannequinTone }); } finally {
        bodyBase = saved;
        if (savedMat) { mannequinMat.copy(savedMat); mannequinMat.needsUpdate = true; savedMat.dispose(); }
        applyMannequin(false); render();
      }
    }
    const res = buildOutfit(list, bodyProfile, { girths: currentGirths(), display: o.display || displayMode });
    const group = new THREE.Group(); group.name = 'look-offscreen';
    figure.add(group);
    const made = makeOutfitMeshes(res, group);
    if (o.bare) group.visible = false; // the figure alone (judging the form)
    const perDraft = list.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? d.faces : null));
    const specOf = shotFaceSpec(o.faces || (perDraft.some(Boolean) ? perDraft : null), (side) => faceSpec(side, -1));
    refreshFaces(made.meshes, specOf);
    if (outline) applyOutline(true, [made.meshes], [made.trims]);
    const wasVisible = outfitGroup.visible;
    outfitGroup.visible = false;
    // the options are shot in graphite on a flat #9AA0A6 ground, so the difference in cut reads at
    // phone size (not in the outline view)
    const prevField = backdrop.getColours();
    if (o.faces === 'neutral' && !outline) backdrop.setColours('#9AA0A6', '#9AA0A6');
    try {
      return shots.map((sh) => capture(sh, o, made.meshes));
    } finally {
      backdrop.setColours(...prevField);
      outfitGroup.visible = wasVisible;
      figure.remove(group);
      for (const om of made.meshes) { om.geo.dispose(); (om.front.userData.faceMat || om.front.material).dispose(); }
      for (const m of made.trims) m.geometry.dispose();
      render();
    }
  }

  /**
   * A fabric swatch: one face finish on a draped column (soft folds) beside a sphere, in the
   * studio light, without the figure. spec {print|finish, colors|color}; o {w, h, light,
   * supersample, field, type, inner}. Returns a data URL (for a fabric chooser, and to judge a
   * finish on its own). The figure and garments are hidden for the shot, never rebuilt.
   */
  function renderSwatch(spec = {}, o = {}) {
    if (disposed) return null;
    const norm = (f) => { const print = finishId(f); const colors = Array.isArray(f.colors) && f.colors.length ? f.colors : [f.color || '#8A8580']; return { print, colors, color: colors[0] }; };
    const outer = norm(spec); const inner = norm(o.inner || spec);
    const group = new THREE.Group(); group.name = 'swatch';
    // a draped column: radius 17 cm, 9 soft folds, 84 cm tall; uv in cloth cm (as the garments)
    const segU = 180; const segV = 60; const H = 84; const R = 17;
    const pos = []; const uv = []; const idx = [];
    for (let j = 0; j <= segV; j++) {
      const v = j / segV; const y = 8 + v * H;
      let arc = 0; let px = null; let pz = null;
      for (let i = 0; i <= segU; i++) {
        const a = (i / segU) * Math.PI * 2;
        const fold = 2.4 * Math.sin(9 * a + 0.6 * Math.sin(3 * a)) * (0.55 + 0.45 * (1 - v)) + 0.8 * Math.sin(4 * a + 1.3);
        const r = R + fold + 3.5 * (1 - v) * (1 - v);
        const x = r * Math.sin(a); const z = r * Math.cos(a);
        if (px !== null) arc += Math.hypot(x - px, z - pz);
        px = x; pz = z;
        pos.push(x - 26, y, z); uv.push(arc, (1 - v) * H);
      }
    }
    for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
      const a = j * (segU + 1) + i; const b = a + segU + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const col = new THREE.BufferGeometry();
    col.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    col.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    col.setIndex(idx); col.computeVertexNormals();
    const sph = new THREE.SphereGeometry(19, 96, 64);
    sph.translate(24, 21, 6);
    { const a = sph.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 2 * Math.PI * 19, a.getY(i) * Math.PI * 19); }
    const meshes = [];
    for (const g of [col, sph]) {
      g.setAttribute('faceSwap', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
      const m = new THREE.Mesh(g, makeFaceMaterial());
      m.castShadow = true; m.receiveShadow = true;
      applyFaces(m.material, outer, inner);
      group.add(m); meshes.push(m);
    }
    scene.add(group);
    const wasFig = figure.visible; figure.visible = false;
    const w = Math.max(16, Math.round(Number(o.w) || 480)); const h = Math.max(16, Math.round(Number(o.h) || 400));
    const prevPR = renderer.getPixelRatio(); const prevSize = renderer.getSize(new THREE.Vector2());
    const saved = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, aspect: camera.aspect,
      li: [hemi.intensity, key.intensity, rim.intensity, fill.intensity, scene.environmentIntensity, renderer.toneMappingExposure], field: backdrop.getColours() };
    try {
      const ss = Math.max(1, Math.min(3, Math.round(Number(o.supersample) || 1)));
      renderer.setPixelRatio(ss); renderer.setSize(w, h, false); backdrop.setResolution(w * ss, h * ss);
      if (Array.isArray(o.field)) backdrop.setColours(o.field[0], o.field[1]);
      lightShot(o.light || 'studio');
      camera.aspect = w / h; camera.fov = 16; camera.updateProjectionMatrix();
      const target = new THREE.Vector3(0, 48, 0);
      camera.position.set(Math.sin(0.25) * 330, 70, Math.cos(0.25) * 330); camera.lookAt(target);
      renderer.render(scene, camera);
      let src = canvas;
      if (ss > 1) { const c2 = document.createElement('canvas'); c2.width = w; c2.height = h; const g2 = c2.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(canvas, 0, 0, w, h); src = c2; }
      return src.toDataURL(o.type || 'image/png');
    } finally {
      scene.remove(group);
      for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); }
      figure.visible = wasFig;
      backdrop.setColours(...saved.field);
      [hemi.intensity, key.intensity, rim.intensity, fill.intensity, scene.environmentIntensity, renderer.toneMappingExposure] = saved.li;
      renderer.setPixelRatio(prevPR); renderer.setSize(prevSize.x, prevSize.y, false);
      backdrop.setResolution(prevSize.x * prevPR, prevSize.y * prevPR);
      camera.fov = saved.fov; camera.aspect = saved.aspect; camera.updateProjectionMatrix();
      camera.position.copy(saved.pos); controls.target.copy(saved.target); camera.lookAt(saved.target); controls.update();
      dirty = true;
    }
  }

  function snapshot(o) {
    if (disposed) return null;
    flushBody(true);
    if (!o || !Array.isArray(o.yaws)) { render(); return canvas.toDataURL('image/png'); }
    // fixed cameras round the figure, still pose (also under reduced motion): one data URL per yaw
    return o.yaws.map((yaw) => renderShot({ yawDeg: yaw, framing: { preset: o.preset || 'full' }, light: o.light || 'studio', motion: 'still', phase: 0 },
      { w: o.w || 320, h: o.h || 480, type: o.type || 'image/png', faces: o.faces }));
  }
  /** A hash of the stage garments' rest positions (unchanged by colour, by shots, by off-stage looks). */
  function meshHash() {
    let h = 2166136261 >>> 0;
    const f32 = new Float32Array(1); const u32 = new Uint32Array(f32.buffer);
    for (const om of outfitMeshes) {
      const P = om.prep ? om.prep.rest : om.mesh.positions;
      for (let i = 0; i < P.length; i++) { f32[0] = Math.round(P[i] * 1000) / 1000; h ^= u32[0]; h = Math.imul(h, 16777619) >>> 0; }
    }
    return h.toString(16);
  }

  function dispose() {
    if (disposed) return;
    if (bodyTimer) clearTimeout(bodyTimer);
    disposed = true;
    running = false;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    if (reducedQuery && reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', onReducedChange);
    controls.dispose();
    if (scanMesh) { figure.remove(scanMesh); scanMesh.geometry.dispose(); }
    for (const g of [mannequin.geometry, skirt.geometry, floorGeo, contactGeo]) g.dispose();
    for (const m of [mannequinMat, scanMat, fabricMat, floorMat, contactMat]) m.dispose();
    clearOutfitMeshes();
    for (const m of Object.values(trimMats)) m.dispose();
    for (const m of Object.values(outlineMats)) m.dispose();
    if (fadeEl) fadeEl.remove(); if (fadeTimer) clearTimeout(fadeTimer);
    for (const t of [floorAlpha, contactTex, weaveTex, patternTex, whiteTex]) if (t) t.dispose();
    backdrop.dispose();
    envRT.dispose();
    renderer.dispose();
    canvas.remove();
  }

  return {
    get isWebGLAvailable() { return true; },
    setBodyFromMeasurements,
    setBodyFromMesh,
    setGarment,
    setFabric,
    setMotion,
    setAutoRotate,
    setOutfit,
    setFaces,
    setFace,
    setModuleFaces,
    setBodyChange,
    /** The last fit report (same shape as setBodyChange's result). */
    getFitReport: () => lastReport.slice(),
    get face() { return face; },
    get bodyChange() { return bodyDelta; },
    /** Re-frame the camera on the garments (front view). */
    resetView: () => { view = 'front'; frameCamera(true); },
    /** Camera presets: 'front' | 'back' | 'side' | 'adjusters' (close on the side lacing and waist tabs). */
    setView,
    get view() { return view; },
    snapshot,
    setOutline,
    get outline() { return outline; },
    renderShot,
    renderLookShots,
    renderSwatch,
    setPose,
    meshHash,
    /** Resolves once every finish texture has its real tile (the thorn tile is drawn when idle). */
    whenReady: () => finishesReady().then(() => { dirty = true; }),
    dispose,
    // for debugging / demos
    get motion() { return motion; },
    _three: { scene, camera, renderer, controls, skirt, mannequin, outfitGroup, get outfit() { return outfit; }, get bodyFit() { return bodyFit; }, get scanMesh() { return scanMesh; } },
    /** Draw a pending body change now (the picture otherwise follows within ~120 ms). */
    flush: () => flushBody(true),
    /** Pose the cloth at a given time (for screenshots / tests). */
    _setTime(t, mode = swayMode) {
      flushBody(true);
      simTime = t;
      if (restPositions) applySway(skirt.geometry, restPositions, t, { amplitude: 1, mode });
      skirtAtRest = false;
      poseOutfit(t, mode === 'still' ? 0 : 1, mode);
      poseFigure(t, mode === 'walk' ? 1 : 0);
      render();
    },
  };
}
