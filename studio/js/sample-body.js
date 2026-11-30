// Procedural "body scan" generator used for the demo sample and for tests.
//
// Builds a believable A-pose body by lofting horizontal cross-sections
// (superellipses with bust / buttock bulges) from the feet to the head, with
// two separate legs below the crotch, two arms angled away from the torso, a
// neck, a head and simple feet. Output follows the normalized-scan convention
// used by measure-scan.js: centimetres, Y up, feet at y = 0, centred on the
// torso axis (x = z = 0), facing +Z (x = the body's left).
//
// The convex-hull girths of the torso at the bust / waist / hip levels are
// calibrated numerically so they equal the requested measurements (a tape
// measure spans hollows, so the hull is what a tape reads).
//
// geometry.userData.truth also carries the upper-body and trouser figures,
// worked out from the generator's own shape rather than with the scanner's
// rules: the acromion is the widest point of the trunk's shoulder (the arm's
// rounded top is kept under it, as the deltoid sits under the bony tip), the
// neck point is the base of the modelled neck, the biceps is the fullest arm
// cross-section between armpit and elbow, the thigh is the leg ring 5 cm below
// the crotch and the crotch is where the modelled legs meet. Shoulder and arm
// length come out at the Fit Standard / Aldrich values for this body (about
// 12.5 and 58 cm for 165 cm, 90/70/96).

import * as THREE from '../vendor/three/three.module.js';
// body rise = waist height - crotch height + this allowance, by definition.
// Same value as measure-scan.js SEAT_ALLOWANCE_CM (a test checks they match);
// kept here so the generator doesn't pull in the scanner and its loaders.
const SEAT_ALLOWANCE_CM = 1.5;

// Fractions of height. Kept in step with the search bands in measure-scan.js.
export const SAMPLE_LANDMARKS = {
  crotch: 0.47,
  hip: 0.505,
  waist: 0.62,
  bust: 0.72,
  knee: 0.285,
  bands: { bust: [0.68, 0.76], waist: [0.58, 0.66], hip: [0.46, 0.55] },
};

// ---------------------------------------------------------------------------
// Shape tables (dimensions in cm for a 165 cm body; everything scales with height)

// t (fraction of height), half-width a, half-depth b, z-centre, superellipse
// exponent n, bust bulge, buttock bulge, belly bulge, peanut blend p, scale group
const TORSO_KEYS = [
  [0.470, 16.6, 11.0, -0.8, 2.00, 0.0, 0.8, 0.0, 1.00, 'H'],
  [0.480, 16.6, 11.0, -0.9, 2.20, 0.0, 1.6, 0.0, 0.65, 'H'],
  [0.492, 17.3, 11.3, -1.0, 2.30, 0.0, 2.6, 0.0, 0.25, 'H'],
  [0.505, 17.6, 11.4, -1.0, 2.35, 0.0, 3.0, 0.0, 0.00, 'H'],
  [0.530, 17.0, 10.9, -0.8, 2.30, 0.0, 2.2, 0.3, 0.00, 'H'],
  [0.560, 15.6, 10.2, -0.4, 2.25, 0.0, 0.8, 0.6, 0.00, 'HW'],
  [0.590, 14.0, 9.7, -0.1, 2.20, 0.0, 0.0, 0.4, 0.00, 'W'],
  [0.620, 13.2, 9.4, 0.0, 2.20, 0.0, 0.0, 0.2, 0.00, 'W'],
  [0.650, 13.8, 9.7, 0.1, 2.20, 0.0, 0.0, 0.0, 0.00, 'W'],
  [0.680, 14.6, 10.2, 0.2, 2.25, 0.8, 0.0, 0.0, 0.00, 'WB'],
  [0.700, 15.1, 10.5, 0.3, 2.30, 2.6, 0.0, 0.0, 0.00, 'B'],
  [0.720, 15.4, 10.6, 0.4, 2.30, 4.0, 0.0, 0.0, 0.00, 'B'],
  [0.740, 15.5, 10.6, 0.3, 2.35, 2.4, 0.0, 0.0, 0.00, 'B'],
  [0.760, 15.7, 10.3, 0.0, 2.40, 0.8, 0.0, 0.0, 0.00, 'B1'],
  [0.785, 17.0, 9.6, -0.4, 2.60, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.805, 17.7, 8.9, -0.7, 2.80, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.822, 18.0, 7.8, -0.8, 2.90, 0.0, 0.0, 0.0, 0.00, '1'], // acromion: the bony tip of the shoulder
  [0.832, 15.6, 7.0, -0.8, 2.60, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.842, 10.8, 6.3, -0.6, 2.30, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.851, 6.4, 5.9, -0.2, 2.00, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.862, 5.6, 5.7, 0.2, 2.00, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.873, 5.6, 5.9, 0.8, 2.00, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.880, 6.4, 7.6, 1.8, 2.10, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.900, 7.0, 9.0, 1.9, 2.20, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.930, 7.5, 9.7, 1.5, 2.20, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.955, 7.4, 9.5, 1.0, 2.20, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.975, 6.6, 8.4, 0.6, 2.10, 0.0, 0.0, 0.0, 0.00, '1'],
  [0.990, 4.6, 6.0, 0.3, 2.00, 0.0, 0.0, 0.0, 0.00, '1'],
  [1.000, 0.0, 0.0, 0.2, 2.00, 0.0, 0.0, 0.0, 0.00, '1'],
];

// t, leg radius, z-centre (top radius is replaced by the calibrated thigh radius)
const LEG_KEYS = [
  [0.030, 2.4, -1.2],
  [0.045, 3.4, -1.2],
  [0.065, 3.4, -1.1],
  [0.100, 3.8, -1.0],
  [0.140, 4.6, -1.0],
  [0.180, 5.6, -1.0],
  [0.215, 6.0, -0.8],
  [0.250, 5.9, -0.2],
  [0.270, 5.75, 0.3],
  [0.285, 5.7, 0.5],
  [0.300, 5.85, 0.5],
  [0.320, 6.15, 0.4],
  [0.360, 7.0, 0.2],
  [0.400, 7.8, -0.1],
  [0.440, 8.5, -0.5],
  [0.470, 9.0, -0.8],
];

// distance along the arm from the shoulder joint, radius in the frontal plane,
// radius front-back (the hand is flat, palm towards the thigh)
const ARM_KEYS = [
  [-3.4, 0.3, 0.3],
  [-3.0, 2.4, 2.4],
  [-2.2, 3.8, 3.9],
  [-1.0, 4.7, 4.8],
  [2.0, 5.0, 5.0],
  [6.3, 4.45, 4.5],
  [9.5, 4.2, 4.25],
  [13.8, 4.4, 4.45], // biceps: the fullest point below the armpit
  [19.1, 4.15, 4.2],
  [25.5, 3.9, 4.0],
  [30.9, 3.4, 3.6], // elbow
  [36.2, 3.6, 3.9],
  [44.8, 3.0, 3.3],
  [55.0, 2.2, 2.7], // wrist
  [57.6, 1.8, 3.2],
  [64.1, 1.5, 4.0],
  [69.4, 1.3, 3.6],
  [73.7, 1.1, 2.4],
  [76.4, 0.6, 1.0],
  [77.2, 0.1, 0.1],
];
// Along-arm ranges (cm at 165 cm) where the generator's truth values are read.
const ARM_RANGES = { biceps: [9.5, 31.0], wrist: [45.0, 64.0] };

const THIGH_R = 9.0; // at the crotch, for 165 cm (scaled by the hip calibration)
const ANKLE_X = 10.0; // ankle centre distance from the midline
// shoulder joint (centre of the arm's top): under and just inside the acromion
const SHOULDER = { x: 16.8, t: 0.796, z: -0.6 };
// the trunk's half-width at t = 0.75 (just under the armpit) on the default
// 165/90/70/96 body is 15.70 cm; the arm joint moves out past this (see armOut)
const ARMPIT_HALF_WIDTH_REF = 15.75;


function ellipsePerimeter(a, b) { // Ramanujan II
  const h = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

// ---------------------------------------------------------------------------
// Monotone cubic (Fritsch-Carlson) interpolation: no overshoot, so extremes of
// each shape parameter sit exactly on keyframes.

function pchip(xs, ys) {
  const n = xs.length;
  const h = [], d = [], m = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * h[i] + h[i - 1], w2 = h[i] + 2 * h[i - 1];
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (xs[mid] <= x) lo = mid; else hi = mid; }
    const t = (x - xs[lo]) / h[lo], t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[lo] + (t3 - 2 * t2 + t) * h[lo] * m[lo]
      + (-2 * t3 + 3 * t2) * ys[lo + 1] + (t3 - t2) * h[lo] * m[lo + 1];
  };
}

function hullPerimeter(pts) {
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return 0;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const q of p) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop(); lower.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop(); upper.push(q); }
  const h = lower.slice(0, -1).concat(upper.slice(0, -1));
  let per = 0;
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; per += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return per;
}

// ---------------------------------------------------------------------------

function makeTorsoShape(k, s) {
  const groupScale = (g) => ({ H: s.H, W: s.W, B: s.B, HW: Math.sqrt(s.H * s.W), WB: Math.sqrt(s.W * s.B), B1: Math.sqrt(s.B), 1: 1 })[g];
  const ts = TORSO_KEYS.map((r) => r[0]);
  const col = (i, scaled) => pchip(ts, TORSO_KEYS.map((r) => r[i] * k * (scaled ? groupScale(r[9]) : 1)));
  return {
    a: col(1, true), b: col(2, true), zc: col(3, false),
    n: pchip(ts, TORSO_KEYS.map((r) => r[4])),
    bust: col(5, true), butt: col(6, true), belly: col(7, true),
    p: pchip(ts, TORSO_KEYS.map((r) => r[8])),
    R: THIGH_R * k * s.H,
  };
}

// Point of the "two touching circles" outline at ring angle theta (this is
// exactly the top ring of the two legs, so torso and legs join seamlessly).
function peanut(theta, R) {
  const sg = Math.cos(theta) >= 0 ? 1 : -1;
  return [sg * R * (1 + Math.cos(2 * theta)), sg * R * Math.sin(2 * theta)];
}

function torsoRing(sh, t, N) {
  const a = sh.a(t), b = sh.b(t), zc = sh.zc(t), n = sh.n(t);
  const bust = sh.bust(t), butt = sh.butt(t), belly = sh.belly(t);
  const p = Math.min(1, Math.max(0, sh.p(t)));
  const e = 2 / n;
  const pts = [];
  for (let i = 0; i < N; i++) {
    const th = (2 * Math.PI * i) / N;
    const c = Math.cos(th), sn = Math.sin(th);
    let x = a * Math.sign(c) * Math.pow(Math.abs(c), e);
    let z = b * Math.sign(sn) * Math.pow(Math.abs(sn), e);
    if (sn > 0) {
      const w = Math.pow(sn, 1.2);
      if (bust > 0 && a > 0) z += bust * w * Math.exp(-(((Math.abs(x) - 0.58 * a) / (0.33 * a)) ** 2));
      if (belly > 0 && a > 0) z += belly * sn * sn * Math.exp(-((x / (0.5 * a)) ** 2));
    } else if (sn < 0 && butt > 0 && a > 0) {
      const w = Math.pow(-sn, 1.2);
      z -= butt * w * Math.exp(-(((Math.abs(x) - 0.42 * a) / (0.36 * a)) ** 2));
    }
    if (p > 0) {
      const q = peanut(th, sh.R);
      x = (1 - p) * x + p * q[0];
      z = (1 - p) * z + p * q[1];
    }
    pts.push([x, z + zc]);
  }
  return pts;
}

function calibrationProfile(sh, H, N) {
  const B = SAMPLE_LANDMARKS.bands;
  const scan = (lo, hi, better) => {
    let best = null;
    for (let y = lo * H; y <= hi * H + 1e-9; y += 0.25) {
      const g = hullPerimeter(torsoRing(sh, y / H, N));
      if (!best || better(g, best.g)) best = { g, y };
    }
    return best;
  };
  const hipLo = Math.max(B.hip[0], SAMPLE_LANDMARKS.crotch + 1 / H);
  return {
    bust: scan(B.bust[0], B.bust[1], (g, b) => g > b),
    waist: scan(B.waist[0], B.waist[1], (g, b) => g < b),
    hip: scan(hipLo, B.hip[1], (g, b) => g > b),
  };
}

// ---------------------------------------------------------------------------
// Mesh assembly helpers

class MeshBuilder {
  constructor() { this.pos = []; this.idx = []; }
  vert(x, y, z) { this.pos.push(x, y, z); return this.pos.length / 3 - 1; }
  // rings: array of arrays of [x,y,z]; all rings same length; closed loops.
  loft(rings, { capStart = null, capEnd = null, flip = false } = {}) {
    const base = this.pos.length / 3;
    const ids = rings.map((r) => r.map((p) => this.vert(p[0], p[1], p[2])));
    const tri = (a, b, c) => (flip ? this.idx.push(a, c, b) : this.idx.push(a, b, c));
    const M = rings[0].length;
    for (let r = 0; r < rings.length - 1; r++) {
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M;
        const a = ids[r][i], b = ids[r][j], c = ids[r + 1][j], d = ids[r + 1][i];
        tri(a, c, b); tri(a, d, c);
      }
    }
    if (capStart) {
      const cI = this.vert(...capStart);
      for (let i = 0; i < M; i++) tri(cI, ids[0][i], ids[0][(i + 1) % M]);
    }
    if (capEnd) {
      const cI = this.vert(...capEnd);
      const L = ids[ids.length - 1];
      for (let i = 0; i < M; i++) tri(cI, L[(i + 1) % M], L[i]);
    }
    return base;
  }
}

function signedVolume(pos, idx, from, to) {
  let v = 0;
  let cx = 0, cy = 0, cz = 0, cnt = 0;
  for (let t = from; t < to; t++) { const i = idx[t] * 3; cx += pos[i]; cy += pos[i + 1]; cz += pos[i + 2]; cnt++; }
  cx /= cnt; cy /= cnt; cz /= cnt;
  for (let t = from; t < to; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ax = pos[a] - cx, ay = pos[a + 1] - cy, az = pos[a + 2] - cz;
    const bx = pos[b] - cx, by = pos[b + 1] - cy, bz = pos[b + 2] - cz;
    const qx = pos[c] - cx, qy = pos[c + 1] - cy, qz = pos[c + 2] - cz;
    v += ax * (by * qz - bz * qy) - ay * (bx * qz - bz * qx) + az * (bx * qy - by * qx);
  }
  return v / 6;
}

// ---------------------------------------------------------------------------

/**
 * makeSampleBody(options) -> THREE.BufferGeometry (indexed, position only + normals)
 * options: heightCm=165, bust=90, waist=70, hip=96 (convex-hull girths, cm),
 *          armAngleDeg=25 (angle of the arms away from the body; ~3 = arms down
 *          touching the sides), torsoSegments=96, upperArm (optional biceps
 *          girth, cm: scales the arms' thickness to match), arms=true (false
 *          leaves the arms off, for tests of scans that don't show them),
 *          armLengthScale=1 (stretches or shortens the arm below the shoulder,
 *          for tests of arm lengths that don't fit the height),
 *          armAngleDegRight (the body's right arm, x < 0, at its own angle,
 *          for one-sided poses; the truth figures come from the left arm).
 * geometry.userData.truth holds the exact values the body was built to.
 */
export function makeSampleBody(options = {}) {
  const o = { heightCm: 165, bust: 90, waist: 70, hip: 96, armAngleDeg: 25, torsoSegments: 96, ...options };
  const H = o.heightCm, k = H / 165;
  const N = Math.max(16, Math.round(o.torsoSegments / 4) * 4);

  // --- calibrate girths
  const s = { H: 1, W: 1, B: 1 };
  let sh = makeTorsoShape(k, s), prof = calibrationProfile(sh, H, N);
  for (let it = 0; it < 30; it++) {
    const eB = o.bust / prof.bust.g, eW = o.waist / prof.waist.g, eH = o.hip / prof.hip.g;
    if (Math.abs(eB - 1) < 1e-5 && Math.abs(eW - 1) < 1e-5 && Math.abs(eH - 1) < 1e-5) break;
    s.B *= eB; s.W *= eW; s.H *= eH;
    sh = makeTorsoShape(k, s);
    prof = calibrationProfile(sh, H, N);
  }

  const mb = new MeshBuilder();
  const parts = [];
  const mark = () => mb.idx.length;

  // --- torso + neck + head (one loft from the crotch to the crown)
  let from = mark();
  const tC = SAMPLE_LANDMARKS.crotch;
  const nRings = Math.max(20, Math.round((1 - tC) * H / 1.0));
  const torsoRings = [];
  for (let i = 0; i < nRings; i++) {
    const t = tC + ((1 - tC) * i) / nRings;
    torsoRings.push(torsoRing(sh, t, N).map(([x, z]) => [x, t * H, z]));
  }
  mb.loft(torsoRings, { capEnd: [0, H, sh.zc(1)] });
  parts.push([from, mark()]);

  // --- legs (top ring identical to the torso's bottom ring)
  const M = N / 2;
  const legT = LEG_KEYS.map((r) => r[0]);
  const legR = pchip(legT, LEG_KEYS.map((r, i) => (i === LEG_KEYS.length - 1 ? sh.R : r[1] * k)));
  const legZ = pchip(legT, LEG_KEYS.map((r) => r[2] * k));
  const tBottom = LEG_KEYS[0][0];
  const nLeg = Math.max(12, Math.round((tC - tBottom) * H / 1.5));
  const zcCrotch = sh.zc(tC);
  // one ring of one leg at height fraction t (the top ring, i = 0, is the
  // torso's bottom ring so the two join seamlessly)
  const legRing = (side, t, top) => {
    const f = (tC - t) / (tC - tBottom);
    const R = top ? sh.R : legR(t);
    const cx = sh.R + (ANKLE_X * k - sh.R) * f;
    const ell = Math.min(1, f / 0.1) * 0.05;
    const rx = R * (1 - ell), rz = R * (1 + ell);
    const zc = top ? zcCrotch : legZ(t);
    const ring = [];
    for (let j = 0; j < M; j++) {
      const th = side > 0 ? -Math.PI / 2 + (2 * Math.PI * j) / N : Math.PI / 2 + (2 * Math.PI * j) / N;
      const c2 = Math.cos(2 * th), s2 = Math.sin(2 * th);
      ring.push([side * (cx + rx * c2), t * H, zc + side * rz * s2]);
    }
    return ring;
  };
  for (const side of [1, -1]) {
    from = mark();
    const rings = [];
    for (let i = 0; i <= nLeg; i++) rings.push(legRing(side, tC - ((tC - tBottom) * i) / nLeg, i === 0));
    // rings run top -> bottom, so reverse to keep the winding outward
    rings.reverse();
    const b = rings[0];
    const cxB = b.reduce((acc, p) => acc + p[0], 0) / b.length, czB = b.reduce((acc, p) => acc + p[2], 0) / b.length;
    mb.loft(rings, { capStart: [cxB, tBottom * H - 0.3 * k, czB] });
    parts.push([from, mark()]);
  }

  // --- feet
  for (const side of [1, -1]) {
    from = mark();
    const zA = legZ(0.05);
    const c = [side * (ANKLE_X + 0.3) * k, 3.0 * k, zA + 5.2 * k];
    const ax = 4.4 * k, ay = 4.2 * k, az = 12.0 * k;
    const rings = [];
    const nu = 12, nv = 20;
    for (let u = 1; u < nu; u++) {
      const phi = -Math.PI / 2 + (Math.PI * u) / nu;
      const ring = [];
      for (let v = 0; v < nv; v++) {
        const th = (2 * Math.PI * v) / nv;
        // narrower heel, wider toes
        const zz = Math.cos(phi) * Math.sin(th);
        const widen = 1 + 0.15 * zz;
        ring.push([c[0] + ax * widen * Math.cos(phi) * Math.cos(th), Math.max(0, c[1] + ay * Math.sin(phi)), c[2] + az * zz]);
      }
      rings.push(ring);
    }
    mb.loft(rings, { capStart: [c[0], 0, c[2]], capEnd: [c[0], c[1] + ay, c[2]] });
    parts.push([from, mark()]);
  }

  // --- arms
  const alpha = (o.armAngleDeg * Math.PI) / 180;
  // along-arm distances below the shoulder joint stretch with armLengthScale
  const kA = k * (o.armLengthScale > 0 ? o.armLengthScale : 1);
  const armS = ARM_KEYS.map((r) => r[0] * (r[0] > 0 ? kA : k));
  // optional calibration: scale the arm's thickness so the biceps girth
  // (fullest cross-section between the armpit and the elbow) is o.upperArm
  let armF = 1;
  let armR1 = pchip(armS, ARM_KEYS.map((r) => r[1] * k));
  let armR2 = pchip(armS, ARM_KEYS.map((r) => r[2] * k));
  const armMax = (lo, hi, better) => {
    let best = null;
    for (let sv = lo * kA; sv <= hi * kA + 1e-9; sv += 0.05 * kA) {
      const g = ellipsePerimeter(armR1(sv), armR2(sv));
      if (!best || better(g, best.g)) best = { g, s: sv };
    }
    return best;
  };
  if (Number.isFinite(o.upperArm) && o.upperArm > 0) {
    armF = o.upperArm / armMax(...ARM_RANGES.biceps, (g, b) => g > b).g;
    armR1 = pchip(armS, ARM_KEYS.map((r) => r[1] * k * armF));
    armR2 = pchip(armS, ARM_KEYS.map((r) => r[2] * k * armF));
  }
  const biceps = armMax(...ARM_RANGES.biceps, (g, b) => g > b);
  const wrist = armMax(...ARM_RANGES.wrist, (g, b) => g < b);
  const sStart = armS[0], sEnd = armS[armS.length - 1];
  const nArm = Math.max(16, Math.round((sEnd - sStart) / 1.5));
  const MA = 24;
  // The acromion (the trunk's widest shoulder point) stays the top of the
  // shoulder: the deltoid sits under it, so the arm's rounded top is kept below
  // a line rising 20 degrees inwards and falling 35 degrees outwards from it.
  let acrT = 0.79;
  for (let t = 0.79; t <= 0.84; t += 0.0005) if (sh.a(t) > sh.a(acrT)) acrT = t;
  const acrX = sh.a(acrT), acrY = acrT * H;
  const capLimit = (p, sv) => {
    const w = Math.min(1, Math.max(0, (8 * k - sv) / (3 * k)));
    if (w <= 0) return p;
    const X = Math.abs(p[0]);
    const lim = (X < acrX ? acrY + (acrX - X) * Math.tan(Math.PI / 9) : acrY - (X - acrX) * Math.tan((35 * Math.PI) / 180)) - 0.3 * k;
    const e = 0.6 * k;
    const soft = (p[1] + lim - Math.sqrt((p[1] - lim) ** 2 + e * e)) / 2;
    return [p[0], p[1] + w * (soft - p[1]), p[2]];
  };
  // Fuller bodies: the trunk's shoulder rows aren't scaled by the bust
  // calibration, but the chest under them is, so a fixed shoulder joint would
  // bury the arm in a big bust. Move the joint out by however much the trunk
  // at the armpit (t = 0.75) is wider than on the reference body. 0 for the
  // default and slimmer bodies, so they are unchanged.
  const armOut = Math.max(0, sh.a(0.75) / k - ARMPIT_HALF_WIDTH_REF);
  const shX = (SHOULDER.x + armOut) * k;
  for (const side of o.arms === false ? [] : [1, -1]) {
    from = mark();
    const J = [side * shX, SHOULDER.t * H, SHOULDER.z * k];
    const al = side < 0 && Number.isFinite(o.armAngleDegRight) ? (o.armAngleDegRight * Math.PI) / 180 : alpha;
    const d = [side * Math.sin(al), -Math.cos(al), 0];
    const e1 = [side * Math.cos(al), Math.sin(al), 0];
    const rings = [];
    for (let i = 1; i < nArm; i++) {
      const sv = sStart + ((sEnd - sStart) * i) / nArm;
      const r1 = armR1(sv), r2 = armR2(sv);
      const ring = [];
      for (let j = 0; j < MA; j++) {
        const ph = (2 * Math.PI * j) / MA;
        const u = r1 * Math.cos(ph), w = r2 * Math.sin(ph);
        ring.push(capLimit([J[0] + sv * d[0] + u * e1[0], J[1] + sv * d[1] + u * e1[1], J[2] + w], sv));
      }
      rings.push(ring);
    }
    const at = (sv) => [J[0] + sv * d[0], J[1] + sv * d[1], J[2]];
    mb.loft(rings, { capStart: capLimit(at(sStart), sStart), capEnd: at(sEnd) });
    parts.push([from, mark()]);
  }

  // --- landmarks for the truth values (left side; the body is symmetric).
  // These are anatomical points of the generator's own shape, NOT read with the
  // scanner's outline rules, so the tests check what the scanner measures:
  //   neck point  the base of the neck at the side, where the generator's neck
  //               (TORSO_KEYS row at t = 0.851) meets the shoulder slope
  //   acromion    the bony tip of the shoulder: the widest point of the trunk's
  //               own shoulder (TORSO_KEYS row at t = 0.822), before the arm is
  //               added. The arm's joint sits under and just inside it.
  const J = [shX, SHOULDER.t * H, SHOULDER.z * k];
  const dA = [Math.sin(alpha), -Math.cos(alpha), 0];
  const NECK_T = 0.851;
  const neckPoint = [sh.a(NECK_T), NECK_T * H, sh.zc(NECK_T)];
  const shoulderPoint = [sh.a(acrT), acrT * H, sh.zc(acrT)];
  const wristCentre = [J[0] + wrist.s * dA[0], J[1] + wrist.s * dA[1], J[2]];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const thighY = tC * H - 5;
  const thighRing = legRing(1, thighY / H, false).map((p) => [p[0], p[2]]);

  // make every part's winding outward
  for (const [a, b] of parts) {
    if (signedVolume(mb.pos, mb.idx, a, b) < 0) {
      for (let t = a; t < b; t += 3) { const tmp = mb.idx[t + 1]; mb.idx[t + 1] = mb.idx[t + 2]; mb.idx[t + 2] = tmp; }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(mb.pos, 3));
  geometry.setIndex(mb.idx);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.userData.truth = {
    height: H,
    bust: o.bust, waist: o.waist, hip: o.hip,
    bustHeight: prof.bust.y, waistHeight: prof.waist.y, hipHeight: prof.hip.y,
    crotchHeight: tC * H, kneeHeight: SAMPLE_LANDMARKS.knee * H,
    armAngleDeg: o.armAngleDeg,
    // new-module figures (see measure-scan.js for how a scan reads them)
    upperArm: biceps.g, // fullest arm cross-section between armpit and elbow
    thigh: hullPerimeter(thighRing), // one leg, 5 cm below the crotch
    shoulder: dist(neckPoint, shoulderPoint), // neck point to acromion
    backLength: neckPoint[1] - prof.waist.y, // side-neck-point height minus waist height
    armLength: dist(shoulderPoint, wristCentre), // acromion to wrist centre
    bodyRise: prof.waist.y - tC * H + SEAT_ALLOWANCE_CM,
    landmarks: { neckPoint, shoulderPoint, wristCentre, bicepsAlongArm: biceps.s, wristAlongArm: wrist.s, wristGirth: wrist.g, thighHeight: thighY },
  };
  return geometry;
}

/** Serialise a geometry as Wavefront OBJ text. scale 0.01 writes metres. */
export function geometryToOBJ(geometry, { scale = 1, decimals = 4, header = '' } = {}) {
  const pos = geometry.attributes.position.array;
  const idx = geometry.index ? geometry.index.array : null;
  const lines = [];
  if (header) for (const h of header.split('\n')) lines.push('# ' + h);
  const f = (v) => {
    const s = (v * scale).toFixed(decimals);
    return s === '-0.' + '0'.repeat(decimals) ? '0.' + '0'.repeat(decimals) : s;
  };
  for (let i = 0; i < pos.length; i += 3) lines.push(`v ${f(pos[i])} ${f(pos[i + 1])} ${f(pos[i + 2])}`);
  const n = idx ? idx.length : pos.length / 3;
  for (let t = 0; t < n; t += 3) {
    const a = idx ? idx[t] : t, b = idx ? idx[t + 1] : t + 1, c = idx ? idx[t + 2] : t + 2;
    lines.push(`f ${a + 1} ${b + 1} ${c + 1}`);
  }
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// Single-surface variant

/**
 * fuseBody(geometry, {cell = 0.5}) -> a new geometry with the same body as ONE
 * closed surface, as a phone scan gives it: where an arm touches the side or a
 * hand the hip, the two surfaces join instead of passing through each other as
 * the generator's separate parts do. Built on a grid of `cell` cm: a point is
 * inside if any part encloses it (winding count along grid lines), and the
 * surface is rebuilt with surface nets, each vertex placed at the exact mesh
 * crossings of its grid edges. userData.truth is copied over.
 */
export function fuseBody(geometry, { cell = 0.5 } = {}) {
  const P = geometry.attributes.position.array, I = geometry.index.array;
  const h = cell;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], P[i + a]); hi[a] = Math.max(hi[a], P[i + a]); }
  const o = lo.map((v) => v - 2 * h);
  const n = hi.map((v, a) => Math.ceil((v - o[a]) / h) + 3);
  const nT = I.length / 3;

  // Where each grid line along `axis` enters and leaves the union of the parts:
  // Map(column key -> sorted boundary positions).
  const crossings = (axis) => {
    const [a1, a2] = [0, 1, 2].filter((a) => a !== axis);
    const cols = new Map();
    for (let t = 0; t < nT; t++) {
      const q = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]].map((v) => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]]);
      const x0 = q[0][a1], y0 = q[0][a2], x1 = q[1][a1], y1 = q[1][a2], x2 = q[2][a1], y2 = q[2][a2];
      const det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (Math.abs(det) < 1e-12) continue; // edge-on to this axis
      // outward normal along the axis: the line leaves the part (-1) or enters it (+1)
      const u = [q[1][0] - q[0][0], q[1][1] - q[0][1], q[1][2] - q[0][2]], w = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]];
      const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const sign = nn[axis] > 0 ? -1 : 1;
      const i0 = Math.ceil((Math.min(x0, x1, x2) - o[a1]) / h), i1 = Math.floor((Math.max(x0, x1, x2) - o[a1]) / h);
      const j0 = Math.ceil((Math.min(y0, y1, y2) - o[a2]) / h), j1 = Math.floor((Math.max(y0, y1, y2) - o[a2]) / h);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const p1 = o[a1] + i * h + 1e-7, p2 = o[a2] + j * h + 2e-7; // nudged off vertices and edges
        const l0 = ((y1 - y2) * (p1 - x2) + (x2 - x1) * (p2 - y2)) / det;
        const l1 = ((y2 - y0) * (p1 - x2) + (x0 - x2) * (p2 - y2)) / det;
        const l2 = 1 - l0 - l1;
        if (l0 < 0 || l1 < 0 || l2 < 0) continue;
        const key = i * n[a2] + j;
        let c = cols.get(key);
        if (!c) cols.set(key, (c = []));
        c.push([l0 * q[0][axis] + l1 * q[1][axis] + l2 * q[2][axis], sign]);
      }
    }
    for (const [key, xs] of cols) {
      xs.sort((a, b) => a[0] - b[0]);
      const out = [];
      let wind = 0;
      for (const [pos, s] of xs) { const was = wind > 0; wind += s; if (was !== wind > 0) out.push(pos); }
      cols.set(key, out);
    }
    return cols;
  };
  const C = [crossings(0), crossings(1), crossings(2)];
  const [nx, ny, nz] = n;
  const at = (i, j, k) => (i * ny + j) * nz + k;
  const inside = new Uint8Array(nx * ny * nz);
  for (const [key, ys] of C[1]) { // columns along y are keyed by x * nz + z
    const i = Math.floor(key / nz), k = key % nz;
    for (let c = 0; c + 1 < ys.length; c += 2) {
      for (let j = Math.max(0, Math.ceil((ys[c] - o[1]) / h)); j <= Math.min(ny - 1, Math.floor((ys[c + 1] - o[1]) / h)); j++) inside[at(i, j, k)] = 1;
    }
  }
  // exact crossing on the grid edge from g to g + 1 along `axis` (column c1, c2)
  const cross = (axis, c1, c2, g) => {
    const a = o[axis] + g * h, b = a + h;
    const ys = C[axis].get(c1 * n[axis === 2 ? 1 : 2] + c2);
    if (ys) for (const p of ys) if (p >= a - 1e-9 && p <= b + 1e-9) return p;
    return a + h / 2;
  };
  const cellId = new Int32Array((nx - 1) * (ny - 1) * (nz - 1)).fill(-1);
  const cid = (i, j, k) => (i * (ny - 1) + j) * (nz - 1) + k;
  const verts = [];
  for (let i = 0; i < nx - 1; i++) for (let j = 0; j < ny - 1; j++) for (let k = 0; k < nz - 1; k++) {
    let cnt = 0;
    for (let c = 0; c < 8; c++) cnt += inside[at(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))];
    if (cnt === 0 || cnt === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [d1, d2] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      if (inside[at(i, j + d1, k + d2)] !== inside[at(i + 1, j + d1, k + d2)]) { sx += cross(0, j + d1, k + d2, i); sy += o[1] + (j + d1) * h; sz += o[2] + (k + d2) * h; m++; }
      if (inside[at(i + d1, j, k + d2)] !== inside[at(i + d1, j + 1, k + d2)]) { sx += o[0] + (i + d1) * h; sy += cross(1, i + d1, k + d2, j); sz += o[2] + (k + d2) * h; m++; }
      if (inside[at(i + d1, j + d2, k)] !== inside[at(i + d1, j + d2, k + 1)]) { sx += o[0] + (i + d1) * h; sy += o[1] + (j + d2) * h; sz += cross(2, i + d1, j + d2, k); m++; }
    }
    cellId[cid(i, j, k)] = verts.length / 3;
    verts.push(sx / m, sy / m, sz / m);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d);
  };
  for (let i = 1; i < nx - 1; i++) for (let j = 1; j < ny - 1; j++) for (let k = 1; k < nz - 1; k++) {
    const v = inside[at(i, j, k)];
    if (v !== inside[at(i + 1, j, k)]) quad(cellId[cid(i, j - 1, k - 1)], cellId[cid(i, j, k - 1)], cellId[cid(i, j, k)], cellId[cid(i, j - 1, k)], v === 1);
    if (v !== inside[at(i, j + 1, k)]) quad(cellId[cid(i - 1, j, k - 1)], cellId[cid(i - 1, j, k)], cellId[cid(i, j, k)], cellId[cid(i, j, k - 1)], v === 1);
    if (v !== inside[at(i, j, k + 1)]) quad(cellId[cid(i - 1, j - 1, k)], cellId[cid(i, j - 1, k)], cellId[cid(i, j, k)], cellId[cid(i - 1, j, k)], v === 1);
  }
  let yMin = Infinity;
  for (let i = 1; i < verts.length; i += 3) yMin = Math.min(yMin, verts[i]);
  for (let i = 1; i < verts.length; i += 3) verts[i] -= yMin; // feet back on y = 0
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  out.computeBoundingBox();
  if (geometry.userData.truth) out.userData.truth = geometry.userData.truth;
  return out;
}
