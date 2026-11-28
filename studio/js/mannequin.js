// Parametric dress-form / mannequin geometry built from body measurements.
// Pure module (no DOM) so it can be unit tested in Node.
//
// Conventions: centimetres, Y up, feet at y = 0, body centred on x = z = 0,
// facing +Z. Angles used by profile.radiusAt(y, angle) are measured in the
// XZ plane from +X towards +Z (x = r cos a, z = r sin a), so a = PI/2 is
// centre front and a = -PI/2 is centre back.

import * as THREE from '../vendor/three/three.module.js';

const TAU = Math.PI * 2;
const TORSO_SEGMENTS = 64;
const LIMB_SEGMENTS = 32;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------------------
// Small 2D geometry helpers (exported for reuse by the preview's scan slicer)
// ---------------------------------------------------------------------------

/** Convex hull (monotone chain) of [[x, z], ...]; returns CCW hull points. */
export function convexHull2D(points) {
  const pts = points.slice().sort((p, q) => (p[0] - q[0]) || (p[1] - q[1]));
  if (pts.length < 3) return pts;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/** Perimeter of a closed polygon [[x, z], ...]. */
export function polygonPerimeter(poly) {
  let p = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    p += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return p;
}

/** Distance from the origin to a convex polygon along direction `angle` (0 if the ray misses). */
export function rayToPolygon(poly, angle) {
  const dx = Math.cos(angle);
  const dz = Math.sin(angle);
  let best = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0];
    const ez = b[1] - a[1];
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (a[0] * ez - a[1] * ex) / den; // distance along ray
    const u = (a[0] * dz - a[1] * dx) / den; // position along edge
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t > best) best = t;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Cross-section shape: asymmetric superellipse.
//   n = 2 is an exact ellipse; n > 2 gets boxier. f > 0 pushes the +v side
//   (the front, for vertical parts) further out.
// ---------------------------------------------------------------------------

function shapeXY(theta, n, f) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  const x = Math.sign(c) * Math.pow(Math.abs(c), e);
  let y = Math.sign(s) * Math.pow(Math.abs(s), e);
  if (y > 0) y *= 1 + f;
  return [x, y];
}

/** Polygon perimeter of the section with semi-axes (1, aspect), sampled like the mesh. */
function unitPerimeter(aspect, n, f, segments) {
  let p = 0;
  let prev = shapeXY(0, n, f);
  for (let i = 1; i <= segments; i++) {
    const q = shapeXY((i / segments) * TAU, n, f);
    p += Math.hypot(q[0] - prev[0], (q[1] - prev[1]) * aspect);
    prev = q;
  }
  return p;
}

// ---------------------------------------------------------------------------
// Monotone cubic (Fritsch–Carlson) interpolation: passes through every key,
// never overshoots, flat at local extrema (good for waist minima, hip maxima).
// ---------------------------------------------------------------------------

function monotone(xs, ys) {
  const n = xs.length;
  const d = new Array(n - 1);
  const m = new Array(n);
  for (let i = 0; i < n - 1; i++) d[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  m[0] = d[0];
  m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) m[i] = 0;
    else {
      const w1 = 2 * (xs[i + 1] - xs[i]) + (xs[i] - xs[i - 1]);
      const w2 = (xs[i + 1] - xs[i]) + 2 * (xs[i] - xs[i - 1]);
      m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i]);
    }
  }
  return (x) => {
    if (x <= xs[0]) return ys[0];
    if (x >= xs[n - 1]) return ys[n - 1];
    let i = 0;
    let hi = n - 1;
    while (hi - i > 1) {
      const mid = (i + hi) >> 1;
      if (xs[mid] > x) hi = mid; else i = mid;
    }
    const h = xs[i + 1] - xs[i];
    const t = (x - xs[i]) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i]
      + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1];
  };
}

// A "part" is a lofted tube: keys along parameter t with centre, semi-axes,
// superellipse exponent and front bias. Frames come from the tangent.
function makeInterpolator(keys) {
  const ts = keys.map((k) => k.t);
  const ch = {};
  for (const name of ['cx', 'cy', 'cz', 'a', 'b', 'n', 'f']) {
    ch[name] = monotone(ts, keys.map((k) => k[name] ?? (name === 'n' ? 2 : 0)));
  }
  return {
    t0: ts[0],
    t1: ts[ts.length - 1],
    at(t) {
      return {
        c: [ch.cx(t), ch.cy(t), ch.cz(t)],
        a: ch.a(t), b: ch.b(t), n: ch.n(t), f: ch.f(t),
      };
    },
  };
}

function frameAt(interp, t, refU) {
  const e = 0.05;
  const p0 = interp.at(Math.max(interp.t0, t - e)).c;
  const p1 = interp.at(Math.min(interp.t1, t + e)).c;
  let T = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  let len = Math.hypot(T[0], T[1], T[2]) || 1;
  T = T.map((v) => v / len);
  const dot = refU[0] * T[0] + refU[1] * T[1] + refU[2] * T[2];
  let u = [refU[0] - dot * T[0], refU[1] - dot * T[1], refU[2] - dot * T[2]];
  len = Math.hypot(u[0], u[1], u[2]) || 1;
  u = u.map((v) => v / len);
  // v = u x T  (for a vertical part with u = +X this is +Z, the front)
  const v = [u[1] * T[2] - u[2] * T[1], u[2] * T[0] - u[0] * T[2], u[0] * T[1] - u[1] * T[0]];
  return { T, u, v };
}

function ringPoints(st, fr, segments, scale = 1, offset = 0) {
  const pts = [];
  const c = [st.c[0] + fr.T[0] * offset, st.c[1] + fr.T[1] * offset, st.c[2] + fr.T[2] * offset];
  for (let j = 0; j < segments; j++) {
    const [sx, sy] = shapeXY((j / segments) * TAU, st.n, st.f);
    const X = sx * st.a * scale;
    const Y = sy * st.b * scale;
    pts.push([
      c[0] + fr.u[0] * X + fr.v[0] * Y,
      c[1] + fr.u[1] * X + fr.v[1] * Y,
      c[2] + fr.u[2] * X + fr.v[2] * Y,
    ]);
  }
  return pts;
}

/** Sample parameters: every key exactly, plus subdivisions of at most `step`. */
function sampleParams(keys, step) {
  const out = [keys[0].t];
  for (let i = 0; i < keys.length - 1; i++) {
    const t0 = keys[i].t;
    const t1 = keys[i + 1].t;
    const k = Math.max(1, Math.ceil((t1 - t0) / step));
    for (let j = 1; j <= k; j++) out.push(t0 + ((t1 - t0) * j) / k);
  }
  return out;
}

/**
 * Loft a part into positions/indices. Rounded end caps (quarter-ellipse
 * profile) close each end with a pole vertex.
 */
function loftPart(keys, { segments, step, refU = [1, 0, 0], startCap = 0, endCap = 0, horizontal = false }) {
  const interp = makeInterpolator(keys);
  const H_FRAME = { T: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] };
  const frameOf = (t) => (horizontal ? H_FRAME : frameAt(interp, t, refU));
  const ts = sampleParams(keys, step);
  const rings = [];
  const CAP_STEPS = 6;
  let startPole = null;
  let endPole = null;

  if (startCap > 0) {
    const st = interp.at(ts[0]);
    const fr = frameOf(ts[0]);
    startPole = [st.c[0] - fr.T[0] * startCap, st.c[1] - fr.T[1] * startCap, st.c[2] - fr.T[2] * startCap];
    for (let k = CAP_STEPS - 1; k >= 1; k--) {
      const phi = (k / CAP_STEPS) * (Math.PI / 2);
      rings.push(ringPoints(st, fr, segments, Math.cos(phi), -startCap * Math.sin(phi)));
    }
  }
  for (const t of ts) rings.push(ringPoints(interp.at(t), frameOf(t), segments));
  if (endCap > 0) {
    const tl = ts[ts.length - 1];
    const st = interp.at(tl);
    const fr = frameOf(tl);
    for (let k = 1; k < CAP_STEPS; k++) {
      const phi = (k / CAP_STEPS) * (Math.PI / 2);
      rings.push(ringPoints(st, fr, segments, Math.cos(phi), endCap * Math.sin(phi)));
    }
    endPole = [st.c[0] + fr.T[0] * endCap, st.c[1] + fr.T[1] * endCap, st.c[2] + fr.T[2] * endCap];
  }

  const positions = [];
  for (const ring of rings) for (const p of ring) positions.push(p[0], p[1], p[2]);
  const R = segments;
  const indices = [];
  for (let r = 0; r < rings.length - 1; r++) {
    for (let j = 0; j < R; j++) {
      const a = r * R + j;
      const b = r * R + ((j + 1) % R);
      const c = (r + 1) * R + j;
      const d = (r + 1) * R + ((j + 1) % R);
      indices.push(a, b, c, b, d, c);
    }
  }
  if (startPole) {
    const pi = positions.length / 3;
    positions.push(...startPole);
    for (let j = 0; j < R; j++) indices.push(pi, (j + 1) % R, j);
  }
  if (endPole) {
    const pi = positions.length / 3;
    positions.push(...endPole);
    const base = (rings.length - 1) * R;
    for (let j = 0; j < R; j++) indices.push(base + j, base + ((j + 1) % R), pi);
  }

  // Make the winding face outwards: test a face in the middle of the part.
  const mid = Math.floor(rings.length / 2);
  const ia = mid * R;
  const ib = mid * R + 1;
  const ic = (mid + 1) * R;
  const P = (i) => [positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]];
  const A = P(ia); const B = P(ib); const C = P(ic);
  const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
  const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  let cen = [0, 0, 0];
  for (let j = 0; j < R; j++) { const q = P(mid * R + j); cen = [cen[0] + q[0] / R, cen[1] + q[1] / R, cen[2] + q[2] / R]; }
  const out = [A[0] - cen[0], A[1] - cen[1], A[2] - cen[2]];
  if (nrm[0] * out[0] + nrm[1] * out[1] + nrm[2] * out[2] < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const tmp = indices[i + 1]; indices[i + 1] = indices[i + 2]; indices[i + 2] = tmp;
    }
  }
  return { positions, indices, interp, ringCount: rings.length };
}

// ---------------------------------------------------------------------------
// Body proportions
// ---------------------------------------------------------------------------

function normalizeParams(p = {}) {
  const heightCm = clamp(Number(p.heightCm) || 165, 120, 215);
  const bust = clamp(Number(p.bust) || 90, 60, 170);
  const waist = clamp(Number(p.waist) || 70, 45, 160);
  const hip = clamp(Number(p.hip) || 96, 65, 180);
  const hipDepth = clamp(Number(p.hipDepth) || 20, 12, heightCm * 0.17);
  return { heightCm, bust, waist, hip, hipDepth };
}

const BODY_ASPECT = 0.72; // depth / width at waist and hip (ellipses there)

/** Semi-axes {a, b} for a section with given girth, aspect, exponent, bias. */
function axesForGirth(girth, aspect, n = 2, f = 0) {
  const a = girth / unitPerimeter(aspect, n, f, TORSO_SEGMENTS);
  return { a, b: a * aspect };
}

function buildStations(params) {
  const { heightCm: H, bust, waist, hip, hipDepth } = normalizeParams(params);
  const s = H / 165;
  const bf = Math.sqrt(bust / 90); // breadth factor for shoulders / arms
  const hf = Math.sqrt(hip / 96);  // breadth factor for legs

  const waistY = 0.63 * H;
  const hipY = waistY - hipDepth;
  const crotchY = Math.min(0.472 * H, hipY - 5);
  const kneeY = 0.285 * H;
  const underbustY = Math.max(waistY + 5, 0.688 * H);
  const bustY = Math.max(underbustY + 3, 0.722 * H);
  const armpitY = Math.max(bustY + 2, 0.752 * H);

  // Girth-driven torso keys (bottom -> top).
  const G = (t, girth, aspect, n = 2, f = 0, cz = 0) => {
    const { a, b } = axesForGirth(girth, aspect, n, f);
    return { t, cx: 0, cy: t, cz, a, b, n, f };
  };
  const D = (t, a, b, n = 2.2, cz = 0) => ({ t, cx: 0, cy: t, cz, a: a * s * bf, b: b * s * bf, n, f: 0 });

  const hipAxes = axesForGirth(hip, BODY_ASPECT);
  const torso = [
    G(crotchY - 1.5, hip * 0.62, 0.58, 2.2, 0, -0.6),
    G(crotchY, hip * 0.84, 0.6, 2.2, 0, -0.9),
    G((hipY + crotchY) / 2, hip * 0.965, 0.68, 2.1, 0, -0.7),
    G(hipY, hip, BODY_ASPECT),
    G(waistY - hipDepth * 0.5, waist + 0.74 * (hip - waist), BODY_ASPECT),
    G(waistY, waist, BODY_ASPECT),
    G(underbustY, waist + 0.36 * (bust - waist), 0.7, 2.1, 0.02, 0.6),
    G(bustY, bust, 0.68, 2.2, 0.12, 0.4),
    G(armpitY, bust * 0.95, 0.62, 2.4, 0.06, 0.2),
    D(0.785 * H, 16.4, 9.4, 2.6, -0.2),
    D(0.803 * H, 17.4, 8.4, 2.7, -0.4),
    D(0.814 * H, 16.6, 7.4, 2.6, -0.6),
    D(0.823 * H, 13.2, 6.5, 2.3, -0.8),
    D(0.831 * H, 8.6, 5.6, 2.1, -0.8),
    D(0.838 * H, 6.2, 5.0, 2.0, -0.6),
  ];

  // Legs (right leg, x > 0; the left one is mirrored).
  const L = (t, cx, girth, aspect = 0.92, cz = 0) => {
    const { a, b } = axesForGirth(girth, aspect);
    return { t, cx, cy: t, cz, a, b, n: 2, f: 0 };
  };
  const thighCx = Math.max(hipAxes.a - ((0.575 * hip) / TAU) * 1.08, 5);
  const leg = [
    L(0.032 * H, 7.6 * s, 23 * s * Math.pow(hf, 0.4), 0.85, -0.6 * s),
    L(0.058 * H, 7.6 * s, 20.5 * s * Math.pow(hf, 0.4), 0.85, -0.4 * s),
    L(0.12 * H, 7.4 * s, 24.5 * s * Math.pow(hf, 0.6), 0.9, -0.6 * s),
    L(0.2 * H, 7.0 * s, 34 * s * Math.pow(hf, 0.8), 0.95, -1.2 * s),
    L(0.25 * H, 6.6 * s, 32.5 * s * Math.pow(hf, 0.8), 0.93, -0.8 * s),
    L(kneeY, 6.4 * s, 34 * s * hf, 0.9, 0.2 * s),
    L(0.335 * H, 6.9 * s, 38.5 * s * hf, 0.92, 0.1 * s),
    L(0.39 * H, 7.8 * s, 0.48 * hip, 0.93, -0.2 * s),
    L(crotchY - 1, thighCx, 0.575 * hip, 0.93, -0.6),
    L(hipY + 2, thighCx * 0.9, 0.56 * hip, 0.9, -0.4),
  ];

  // Arm (right, x > 0) as a polyline: shoulder joint -> elbow -> wrist -> hand.
  const tilt = (20 * Math.PI) / 180;
  const shoulder = [15.2 * s * bf, 0.8 * H, -0.8 * s];
  const L1 = 0.18 * H; // upper arm
  const L2 = 0.142 * H; // forearm
  const d1 = [Math.sin(tilt), -Math.cos(tilt), 0];
  const fwd = (9 * Math.PI) / 180;
  const d2 = [Math.sin(tilt) * Math.cos(fwd), -Math.cos(tilt) * Math.cos(fwd), Math.sin(fwd)];
  const elbow = shoulder.map((v, i) => v + d1[i] * L1);
  const armC = (t) => (t <= L1
    ? shoulder.map((v, i) => v + d1[i] * t)
    : elbow.map((v, i) => v + d2[i] * (t - L1)));
  const ar = Math.pow(bust / 90, 0.45) * s;
  const A = (t, a, b) => { const c = armC(t * s); return { t: t * s, cx: c[0], cy: c[1], cz: c[2], a: a * ar, b: b * ar, n: 2, f: 0 }; };
  const k1 = L1 / s;
  const k2 = (L1 + L2) / s;
  const arm = [
    A(-3.5, 4.4, 4.6),
    A(0, 5.0, 5.0),
    A(6, 4.6, 4.5),
    A(15, 4.2, 4.4),
    A(k1, 3.4, 3.6),
    A(k1 + 6, 3.8, 3.5),
    A(k2, 1.9, 2.7),
    A(k2 + 3, 1.6, 3.8),
    A(k2 + 8, 1.35, 4.0),
    A(k2 + 13, 1.05, 3.3),
    A(k2 + 16, 0.9, 2.2),
  ];

  // Foot, lofted along +Z (heel -> toe). Width a along X, half-height b along Y.
  const F = (z, cy, a, b) => ({ t: z * s, cx: 0, cy: cy * s, cz: z * s, a: a * s, b: b * s, n: 2.2, f: 0 });
  const foot = [
    F(-5.5, 3.6, 2.8, 3.3),
    F(-3, 4.6, 3.3, 4.4),
    F(1, 4.9, 3.5, 4.6),
    F(6, 3.5, 4.1, 3.2),
    F(11, 2.1, 4.4, 1.95),
    F(15, 1.35, 3.6, 1.2),
    F(17.4, 1.05, 2.0, 0.85),
  ];

  // Neck and head (vertical lofts).
  const N = (t, a, b, cz) => ({ t, cx: 0, cy: t, cz: cz * s, a: a * s * Math.pow(bf, 0.4), b: b * s * Math.pow(bf, 0.4), n: 2, f: 0 });
  const neck = [N(0.812 * H, 6.6, 6.0, -0.8), N(0.84 * H, 5.5, 5.6, -0.2), N(0.87 * H, 5.0, 5.3, 0.6), N(0.884 * H, 4.9, 5.3, 1.0)];
  const Hd = (dy, a, b, cz) => ({ t: H - dy * s, cx: 0, cy: H - dy * s, cz: cz * s, a: a * s, b: b * s, n: 2, f: 0 });
  const head = [
    Hd(21.8, 2.6, 2.4, 3.8), Hd(20.6, 4.3, 4.4, 3.0), Hd(17.8, 6.0, 7.2, 1.8), Hd(14, 7.1, 9.2, 0.8),
    Hd(9, 7.6, 9.8, 0.2), Hd(4.6, 7.0, 8.8, -0.1), Hd(1.6, 4.6, 5.6, -0.3),
  ];

  return {
    H, s, waistY, hipY, crotchY, kneeY, bustY, underbustY, armpitY,
    torso, leg, arm, foot, neck, head,
    footX: 8.2 * s, footToeOut: (8 * Math.PI) / 180,
    params: { heightCm: H, bust, waist, hip, hipDepth },
  };
}

function mirrorKeysX(keys) {
  return keys.map((k) => ({ ...k, cx: -k.cx }));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Build the mannequin as one indexed BufferGeometry (with vertex normals).
 * The torso vertices come first; geometry.userData.parts lists every part's
 * vertex range, and userData.profile holds the mannequinProfile values.
 */
export function makeMannequin(params = {}) {
  const st = buildStations(params);
  const parts = [];
  const add = (name, part) => parts.push({ name, ...part });

  add('torso', loftPart(st.torso, { segments: TORSO_SEGMENTS, step: 1.6, startCap: 2.2, endCap: 1.5, horizontal: true }));
  add('legR', loftPart(st.leg, { segments: LIMB_SEGMENTS, step: 2.2, endCap: 3, horizontal: true }));
  add('legL', loftPart(mirrorKeysX(st.leg), { segments: LIMB_SEGMENTS, step: 2.2, endCap: 3, horizontal: true }));
  add('armR', loftPart(st.arm, { segments: LIMB_SEGMENTS, step: 1.8, refU: [1, 0, 0], startCap: 1.2, endCap: 1.1 }));
  add('armL', loftPart(mirrorKeysX(st.arm), { segments: LIMB_SEGMENTS, step: 1.8, refU: [-1, 0, 0], startCap: 1.2, endCap: 1.1 }));
  add('neck', loftPart(st.neck, { segments: LIMB_SEGMENTS, step: 1.5, startCap: 1, endCap: 1, horizontal: true }));
  add('head', loftPart(st.head, { segments: 40, step: 1.2, startCap: 0.8, endCap: 1.6, horizontal: true }));

  // Feet: loft in local space, then rotate (toe-out) and place under each ankle.
  for (const side of [1, -1]) {
    const f = loftPart(st.foot, { segments: LIMB_SEGMENTS, step: 1.5, startCap: 1.4, endCap: 0.9 });
    const ang = side * st.footToeOut;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let i = 0; i < f.positions.length; i += 3) {
      const x = f.positions[i];
      const z = f.positions[i + 2];
      f.positions[i] = x * ca + z * sa + side * st.footX;
      f.positions[i + 2] = -x * sa + z * ca - 1.5 * st.s;
    }
    add(side > 0 ? 'footR' : 'footL', f);
  }

  let vCount = 0;
  let iCount = 0;
  for (const p of parts) { vCount += p.positions.length / 3; iCount += p.indices.length; }
  const pos = new Float32Array(vCount * 3);
  const idx = new Uint32Array(iCount);
  const ranges = [];
  let vo = 0;
  let io = 0;
  for (const p of parts) {
    pos.set(p.positions, vo * 3);
    for (let i = 0; i < p.indices.length; i++) idx[io + i] = p.indices[i] + vo;
    ranges.push({ name: p.name, start: vo, count: p.positions.length / 3 });
    vo += p.positions.length / 3;
    io += p.indices.length;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  geo.userData = {
    kind: 'mannequin',
    parts: ranges,
    torsoVertexCount: ranges[0].count,
    torsoSegments: TORSO_SEGMENTS,
    profile: {
      waistY: st.waistY, hipY: st.hipY, kneeY: st.kneeY, crotchY: st.crotchY,
      bustY: st.bustY, heightCm: st.H, aspect: BODY_ASPECT,
    },
    params: st.params,
  };
  return geo;
}

/**
 * Body profile for fitting garments. Returns
 * { waistY, hipY, kneeY, crotchY, bustY, heightCm, aspect,
 *   sampleGirth(y), radiusAt(y, angle), aspectAt(y), sectionAt(y) }.
 * sampleGirth is the tape-measure (convex) girth of the body at height y
 * (torso above the crotch, both legs together below it); radiusAt is the
 * distance from the body axis to that convex outline in direction `angle`.
 */
export function mannequinProfile(params = {}) {
  const st = buildStations(params);
  const torso = makeInterpolator(st.torso);
  const legR = makeInterpolator(st.leg);
  const ring2D = (it, y, mirror = false) => {
    const k = it.at(y);
    const pts = [];
    for (let j = 0; j < TORSO_SEGMENTS; j++) {
      const [sx, sy] = shapeXY((j / TORSO_SEGMENTS) * TAU, k.n, k.f);
      const x = k.c[0] + sx * k.a;
      pts.push([mirror ? -x : x, k.c[2] + sy * k.b]);
    }
    return pts;
  };
  const cache = new Map();
  const sectionAt = (y) => {
    const key = Math.round(y * 100);
    if (cache.has(key)) return cache.get(key);
    let pts = [];
    if (y >= torso.t0 && y <= torso.t1) pts = pts.concat(ring2D(torso, y));
    if (y >= legR.t0 && y <= legR.t1) pts = pts.concat(ring2D(legR, y), ring2D(legR, y, true));
    const hull = pts.length ? convexHull2D(pts) : [];
    if (cache.size > 4000) cache.clear();
    cache.set(key, hull);
    return hull;
  };
  return {
    waistY: st.waistY,
    hipY: st.hipY,
    kneeY: st.kneeY,
    crotchY: st.crotchY,
    bustY: st.bustY,
    heightCm: st.H,
    aspect: BODY_ASPECT,
    sampleGirth(y) {
      const hull = sectionAt(y);
      return hull.length ? polygonPerimeter(hull) : 0;
    },
    radiusAt(y, angle) {
      const hull = sectionAt(y);
      return hull.length ? rayToPolygon(hull, angle) : 0;
    },
    aspectAt(y) {
      const hull = sectionAt(y);
      if (!hull.length) return BODY_ASPECT;
      let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
      for (const [x, z] of hull) {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
      }
      return (maxZ - minZ) / (maxX - minX);
    },
    sectionAt,
  };
}
