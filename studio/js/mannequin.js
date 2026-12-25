// Parametric dress-form / mannequin geometry built from body measurements.
// Pure module (no DOM) so it can be unit tested in Node.
//
// Conventions: centimetres, Y up, feet at y = 0, body centred on x = z = 0,
// facing +Z. Angles used by profile.radiusAt(y, angle) are measured in the
// XZ plane from +X towards +Z (x = r cos a, z = r sin a), so a = PI/2 is
// centre front and a = -PI/2 is centre back.
//
// The display default (a medium, toned figure, 175 cm, 87/65/93, hipDepth 20) is in
// display-figure.js. makeMannequin({ figure: 'gallery' }) gives the abstract
// gallery figure: the same body and fit, a smoother faceless ovoid head
// (geometry.userData.figure says which); display-figure.js has its surfaces.

import * as THREE from '../vendor/three/three.module.js';
import { ARM_AT_SLEEVE_JOIN, DERIVED } from './standard.js';
import { SLEEVE_DEFAULTS } from './garments/sleeve.js';

const TAU = Math.PI * 2;
const TORSO_SEGMENTS = 64;
const LIMB_SEGMENTS = 32;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const smooth01 = (u) => { const x = clamp(u, 0, 1); return x * x * (3 - 2 * x); };

/** A tapered round post from p0 (radius r0) to p1 (radius r1), capped: { positions, indices }. */
function postPart(p0, p1, r0, r1, sides = 20) {
  const positions = []; const indices = [];
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const L = Math.hypot(d[0], d[1], d[2]) || 1; const T = d.map((v) => v / L);
  const ref = Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [ref[1] * T[2] - ref[2] * T[1], ref[2] * T[0] - ref[0] * T[2], ref[0] * T[1] - ref[1] * T[0]];
  const ul = Math.hypot(...u); u = u.map((v) => v / ul);
  const v = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]];
  // rings: bottom edge (bevelled), body, top edge (bevelled)
  const rings = [[0, r0 * 0.9], [0.002 * L + 0.08, r0], [L - 0.08, r1], [L, r1 * 0.9]];
  for (const [t, r] of rings) for (let j = 0; j < sides; j++) {
    const a = (j / sides) * TAU; const c = Math.cos(a) * r; const sn = Math.sin(a) * r;
    positions.push(p0[0] + T[0] * t + u[0] * c + v[0] * sn, p0[1] + T[1] * t + u[1] * c + v[1] * sn, p0[2] + T[2] * t + u[2] * c + v[2] * sn);
  }
  for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < sides; j++) {
    const a = r * sides + j; const b = r * sides + ((j + 1) % sides); const c = a + sides; const e = b + sides;
    indices.push(a, c, b, b, c, e);
  }
  const c0 = positions.length / 3; positions.push(...p0);
  const c1 = positions.length / 3; positions.push(...p1);
  const last = (rings.length - 1) * sides;
  for (let j = 0; j < sides; j++) { indices.push(c0, j, (j + 1) % sides); indices.push(c1, last + ((j + 1) % sides), last + j); }
  return { positions, indices };
}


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

/** Ellipse perimeter (Ramanujan), semi-axes a and b. */
const ellPerim = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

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
//   n = 2 is an exact ellipse; n > 2 gets boxier. f scales the +v half (the
//   front, for vertical parts) and g the -v half (the back): f < 0 with g > 0
//   is a flat stomach over a full seat. L > 0 raises two soft lobes on the
//   front half at x = +-0.5 (the bust); the hull spans the hollow between
//   them, as a tape measure does.
// ---------------------------------------------------------------------------

function shapeXY(theta, n, f, g = 0, L = 0) {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  const e = 2 / n;
  const x = Math.sign(c) * Math.pow(Math.abs(c), e);
  let y = Math.sign(s) * Math.pow(Math.abs(s), e);
  if (y > 0) {
    y *= 1 + f;
    if (L > 0) y += L * Math.pow(s, 1.5) * Math.exp(-(((Math.abs(x) - 0.5) / 0.42) ** 2)); // (round 3: broader, rounder lobes, no points)
  } else if (y < 0) y *= 1 + g;
  return [x, y];
}

/** Convex-hull perimeter of the section with semi-axes (1, aspect), sampled like the mesh. */
function unitPerimeter(aspect, n, f, segments, g = 0, L = 0) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const q = shapeXY((i / segments) * TAU, n, f, g, L);
    pts.push([q[0], q[1] * aspect]);
  }
  return polygonPerimeter(convexHull2D(pts));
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
  for (const name of ['cx', 'cy', 'cz', 'a', 'b', 'n', 'f', 'g', 'L']) {
    ch[name] = monotone(ts, keys.map((k) => k[name] ?? (name === 'n' ? 2 : 0)));
  }
  return {
    t0: ts[0],
    t1: ts[ts.length - 1],
    at(t) {
      return {
        c: [ch.cx(t), ch.cy(t), ch.cz(t)],
        a: ch.a(t), b: ch.b(t), n: ch.n(t), f: ch.f(t), g: ch.g(t), L: Math.max(0, ch.L(t)),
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
    const [sx, sy] = shapeXY((j / segments) * TAU, st.n, st.f, st.g, st.L);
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
function loftPart(keys, { segments, step, refU = [1, 0, 0], startCap = 0, endCap = 0, horizontal = false, ringAt = null }) {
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
  for (const t of ts) rings.push(ringAt ? ringAt(t) : ringPoints(interp.at(t), frameOf(t), segments));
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
  const heightCm = clamp(Number(p.heightCm) || Number(p.height) || 165, 120, 215);
  const bust = clamp(Number(p.bust) || 90, 60, 170);
  const waist = clamp(Number(p.waist) || 70, 45, 160);
  const hip = clamp(Number(p.hip) || 96, 65, 180);
  const hipDepth = clamp(Number(p.hipDepth) || 20, 12, heightCm * 0.17);
  // limb girths: measured when given, else the Fit Standard's typical proportions
  // the rib cage under the bust: measured when given, else a typical proportion of the bust. The bust is
  // two forms on it, as big as the difference between the two tapes (bustForms)
  const underbust = clamp(Number(p.underbust) || Math.max(UNDERBUST_OF_BUST * bust, Math.min(0.93 * waist, 0.93 * bust)), 0.7 * bust, bust);
  const upperArm = clamp(Number(p.upperArm) || 0.31 * bust + 1, 18, 60);
  const thigh = clamp(Number(p.thigh) || 0.6 * hip + 0.5, 34, 100);
  // the arm as the sleeves are drafted on it: arm length (shoulder point to wrist), elbow and
  // wrist measured when given, else the Fit Standard's (DERIVED) and the sleeve draft's proportions
  const armLength = clamp(Number(p.armLength) || DERIVED.armLength({ height: heightCm }), 0.25 * heightCm, 0.45 * heightCm);
  const elbow = clamp(Number(p.elbow) || SLEEVE_DEFAULTS.elbowGirth(upperArm), 0.6 * upperArm, 0.98 * upperArm);
  const wrist = clamp(Number(p.wrist) || SLEEVE_DEFAULTS.wristGirth(upperArm), 10, 0.9 * elbow);
  const armAngleDeg = clamp(p.armAngleDeg == null || !Number.isFinite(Number(p.armAngleDeg)) ? ARM_ANGLE_DEG : Number(p.armAngleDeg), 5, 45);
  // optional shoulder-joint position (cm), e.g. fitted to a body scan's arms
  const fin = (v) => (v != null && Number.isFinite(Number(v)) ? Number(v) : null);
  const shoulderX = fin(p.shoulderX) != null ? clamp(fin(p.shoulderX), 8, 30) : null;
  const shoulderZ = fin(p.shoulderZ) != null ? clamp(fin(p.shoulderZ), -8, 8) : null;
  // how far the forearm tips forwards from the upper arm (a relaxed arm: about 9 degrees)
  const forearmFwdDeg = fin(p.forearmFwdDeg) != null ? clamp(fin(p.forearmFwdDeg), -15, 45) : 9;
  // how far the whole arm swings forwards at the shoulder (editorial side shots: 20 degrees, so
  // the arm clears the side seam); 0 in the workspace
  const armFwdDeg = fin(p.armFwdDeg) != null ? clamp(fin(p.armFwdDeg), 0, 40) : 0;
  // display figure: 'standard' (the dress form) or 'gallery' (abstract, faceless gallery figure:
  // the same body and fit, a smoother ovoid head); preview3d picks the surface (display-figure.js)
  const figure = p.figure === 'gallery' ? 'gallery' : 'standard';
  // display shoes (cm): the feet stand in a pointed pump on a slim heel this high, and the whole
  // figure is lifted by it (geometry.userData.liftCm); 0 (the default) is a flat foot on the floor
  const heelCm = fin(p.heelCm) != null ? clamp(fin(p.heelCm), 0, 10) : 0;
  // the shape of the figure beside its girths, as a visitor describes it (body-types.js): 0 is the display
  // figure; seat fuller (+) or flatter (-), tummy rounder or flatter, shoulders broader or narrower
  const shape = (v) => clamp(Number(v) || 0, -1.5, 1.5);
  const seat = shape(p.seat); const tummy = shape(p.tummy); const shoulders = shape(p.shoulders);
  return { seat, tummy, shoulders, heightCm, bust, underbust, waist, hip, hipDepth, upperArm, thigh, armLength, elbow, wrist, armAngleDeg, shoulderX, shoulderZ, forearmFwdDeg, armFwdDeg, figure, heelCm };
}

/** The rib cage under the bust as a part of the bust, when it is not measured (UK 10: 75 for 87). */
export const UNDERBUST_OF_BUST = 0.86;

/** Default arm abduction (A-pose): wide enough for sleeves to clear a bodice. */
export const ARM_ANGLE_DEG = 30;

const BODY_ASPECT = 0.72; // nominal depth / width at waist and hip (garment fallbacks read it)
const WAIST_ASPECT = 0.8; // (round 3: a rounder, narrower-fronted waist, so the waist reads from the front) // a real waist is rounder than the hip ...
const BACK = [[0.785, 0.125], [0.801, 0.285], [0.811, 0.435], [0.82, 0.605], [0.828, 0.8]]; // [height, how far in the back has come there on its way from the armpit line to the neck]
const CHEST = [[0.785, 0.96], [0.801, 0.83], [0.811, 0.73], [0.82, 0.62], [0.828, 0.54]]; // [height, how far forward the front stands there as a part of the armpit line]
const BLADE_OUT = 1.08;    // the shoulder blades: this much further back than the ribs at the armpit are deep
const BLADE_FADE = 0.07;   // ... easing out into the shoulders over this much of the height
const HIP_ASPECT = 0.672;   // ... and the hip wider and flatter, the seat at the back
const THIGH_GAP_HALF = 0.8; // cm from the centre line to each inner thigh, below the crotch

/** Semi-axes {a, b} for a section with given girth, aspect, exponent, bias. */
function axesForGirth(girth, aspect, n = 2, f = 0, g = 0, L = 0) {
  const a = girth / unitPerimeter(aspect, n, f, TORSO_SEGMENTS, g, L);
  return { a, b: a * aspect };
}

function buildStations(params) {
  const np = normalizeParams(params);
  const { heightCm: H, bust, underbust, waist, hip, hipDepth, upperArm, thigh, armLength, elbow: elbowG, wrist: wristG } = np;
  const s = H / 165;
  const bf = Math.sqrt(bust / 90); // breadth factor for shoulders / arms
  const hf = Math.sqrt(hip / 96);  // breadth factor for legs
  const hl = hip > 96 ? Math.pow(hip / 96, 0.85) : hf; // knees and calves fill out with fuller hips

  const waistY = 0.63 * H;
  const hipY = waistY - hipDepth;
  const crotchY = Math.min(0.472 * H, hipY - 5);
  const kneeY = 0.285 * H;
  const underbustY = Math.max(waistY + 5, 0.68 * H);
  const bustY = Math.max(underbustY + 3, 0.722 * H);
  const armpitY = Math.max(bustY + 2, 0.752 * H);

  // Girth-driven torso keys (bottom -> top). Each section is calibrated to its
  // girth (convex hull, as a tape reads it). The side silhouette is what reads
  // as a figure: the FRONT stays one quiet, nearly flat line from the underbust
  // to the pubis (a toned stomach, no belly: the old symmetric ellipses pushed
  // the front out as far as the seat), and the seat happens at the BACK (g > 0
  // under a flatter f < 0 front). Front view: a rounder waist (WAIST_ASPECT)
  // narrows the waist line between a flatter, wider hip and a softly lobed
  // bust, so the waist reads without being cinched.
  // m: where the middle of the section's front-to-back extent sits, as a fraction of its half
  // depth. The garment engine wraps rings round the body axis, so every section stays close to
  // centred (|m| <= 0.16): the asymmetry is in the shape (f, g), not in an offset.
  const G = (t, girth, aspect, n = 2, f = 0, m = 0, g = 0, L = 0) => {
    const { a, b } = axesForGirth(girth, aspect, n, f, g, L);
    return { t, cx: 0, cy: t, cz: (m - (f - g) / 2) * b, a, b, n, f, g, L };
  };
  const D = (t, a, b, n = 2.2, cz = 0) => ({ t, cx: 0, cy: t, cz, a: a * s * bf, b: b * s * bf, n, f: 0, g: 0, L: 0 });

  // a fuller seat is deeper, and all of it behind: the girth stays the tape's
  const hipAspect = HIP_ASPECT * (1 + 0.035 * np.seat); const seatG = 0.16 + 0.075 * np.seat;
  const hipAxes = axesForGirth(hip, hipAspect, 2.1, -0.14, seatG);
  // broader or narrower shoulders: the shoulder line and the arms' joints with it
  const sw = 1 + 0.045 * np.shoulders;
  const Dw = (t, a, ...r) => D(t, a * sw, ...r);
  // the hip section's half width and half depth: the thigh tops are placed against them
  // (the hip key's front is at 0.88 HB, its back at -1.14 HB)
  const HA = hipAxes.a; const HB = hipAxes.b;

  const dHW = hip - waist;
  // a fuller waist is carried in front (0: a waist well in from the hips, 1: as full as the hips), so the
  // back stays one line and the stomach rounds out below the waist
  const belly = clamp(smooth01((waist / hip - 0.76) / 0.24) + 0.5 * np.tummy, 0, 1.4);
  // the rib cage's girth above the underbust: u = 1 at the bust line
  const ribGrow = Math.min(RIB_GROW_CM * s, 0.55 * (bust - underbust));
  const rib = (u) => underbust + ribGrow * u;
  const torso = [
    // Between the hip line and the crotch the trunk's rings morph into the two thigh tops (see
    // torsoRingXZ), so trunk and legs are ONE surface: no band across the hips, no ledge where
    // the seat ends, and the groin reads as a soft V. These two keys only shape the blend.
    G(crotchY, hip * 0.945, 0.7, 2.12, -0.16, -0.1, 0.18),
    G((hipY + crotchY) / 2, hip * 0.985, 0.7, 2.12, -0.17, -0.14, 0.2),
    G(hipY, hip, hipAspect, 2.1, -0.14, -0.13 - 0.02 * np.seat, seatG),
    G(waistY - hipDepth * 0.72, waist + 0.84 * dHW, 0.7, 2.08, 0, 0, 0),
    G(waistY - hipDepth * 0.45, waist + 0.5 * dHW, 0.73, 2.06, 0, 0, 0),
    G(waistY - hipDepth * 0.2, waist + 0.15 * dHW, 0.76, 2.03, 0, 0, 0),
    G(waistY, waist, WAIST_ASPECT, 2.0, -0.02, 0.15 * belly, -0.02),
    G((waistY + underbustY) / 2, waist + 0.4 * (underbust - waist), 0.74, 2.16, 0.0, 0, -0.02),
    // the rib cage, without the bust: the bust is two forms laid on it (bustForms). Its girth grows from
    // the underbust tape up to the armpits by the back and the sides, less than the bust tape does
    G(underbustY, underbust, 0.72, 2.3, 0, 0.02, 0.0),
    G(underbustY + 0.5 * (bustY - underbustY), rib(0.6), 0.7, 2.34, 0, 0.02, 0.0),
    G(bustY, rib(1), 0.66, 2.36, 0, 0.02, 0.0),
    G((bustY + armpitY) / 2, rib(1.12), 0.63, 2.29, 0, 0.02, 0.0),
    G(armpitY, rib(1.25), 0.61, 2.2, 0.0, 0.01, 0.0),
    // (the armless gallery form: the shoulder line rounds over into the arm's socket, no walls)
    ...(np.figure === 'gallery' ? [
      Dw(0.785 * H, 16.2, 9.2, 2.15, -0.3),
      Dw(0.803 * H, 16.6, 8.2, 2.1, -0.5),
      Dw(0.814 * H, 15.4, 7.2, 2.05, -0.7),
      D(0.823 * H, 13.2, 6.4, 2.05, -0.9),
    ] : [
      // (round 3) a sloped, rounded shoulder line from the neck down to the arm (no square
      // block), with a faint collarbone ridge on the front of the slope
      Dw(0.785 * H, 16.9, 9.2, 2.2, -0.3),
      Dw(0.801 * H, 17.7, 8.3, 2.3, -0.5),
      Dw(0.811 * H, 16.5, 7.5, 2.25, -0.7),
      { ...D(0.82 * H, 13.4, 6.7, 2.15, -0.85), L: 0.06 },
      { ...D(0.828 * H, 10.0, 5.9, 2.08, -0.85), L: 0.03 },
    ]),
    D(0.834 * H, 7.3, 5.2, 2.0, -0.7),
    D(0.84 * H, 5.6, 4.6, 2.0, -0.55),
  ];
  // Waist to hip: one line in front and one behind, the back running out slowly into the seat; the half
  // width is what is left of each key's girth.
  {
    const kW = torso.find((k) => k.t === waistY); const kH = torso.find((k) => k.t === hipY);
    const back = (k) => k.cz - k.b * (1 + k.g); const front = (k) => k.cz + k.b * (1 + k.f);
    for (const k of torso) {
      if (!(k.t > hipY && k.t < waistY)) continue;
      const u = (waistY - k.t) / (waistY - hipY);
      // (fullest a little above the hip tape and level from there, so the seat is round, not a point)
      const zb = back(kW) + (back(kH) - back(kW)) * (0.9 * smooth01(u * 1.12) + 0.1 * u);
      const zf = front(kW) + (front(kH) - front(kW)) * smooth01(u) + 1.1 * s * belly * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 2;
      const girth = k.a * unitPerimeter(k.b / k.a, k.n, k.f, TORSO_SEGMENTS, k.g);
      k.b = (zf - zb) / 2; k.cz = (zf + zb) / 2; k.f = 0; k.g = 0;
      let lo = 0.6 * k.b; let hi = 3 * k.b;
      for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (mid * unitPerimeter(k.b / mid, k.n, 0, TORSO_SEGMENTS) < girth) lo = mid; else hi = mid; }
      k.a = (lo + hi) / 2;
    }
  }
  // (looks round 2) Front view: the half width runs as ONE smooth V from the waist up to the
  // armpit (rib cage, not a band at the bust line). Each key between them keeps its girth; only
  // its aspect is re-solved so its half width lands on the taper (more depth = more bust).
  {
    const kW = torso.find((k) => k.t === waistY); const kA = torso.find((k) => k.t === armpitY);
    if (kW && kA) {
      const h = (u) => 0.6 * smooth01(u) + 0.4 * (1 - (1 - u) * (1 - u));
      for (const k of torso) {
        if (!(k.t > waistY && k.t < armpitY)) continue;
        const u = (k.t - waistY) / (armpitY - waistY);
        const target = kW.a + (kA.a - kW.a) * h(u);
        const girth = k.a * unitPerimeter(k.b / k.a, k.n, k.f, TORSO_SEGMENTS, k.g, k.L);
        let lo = 0.4; let hi = 1.1;
        for (let it = 0; it < 40; it++) {
          const mid = (lo + hi) / 2;
          const a = girth / unitPerimeter(mid, k.n, k.f, TORSO_SEGMENTS, k.g, k.L);
          if (a > target) lo = mid; else hi = mid;
        }
        const asp = (lo + hi) / 2;
        const a = girth / unitPerimeter(asp, k.n, k.f, TORSO_SEGMENTS, k.g, k.L);
        const m = k.cz / k.b + (k.f - k.g) / 2;
        k.a = a; k.b = a * asp; k.cz = (m - (k.f - k.g) / 2) * k.b;
      }
    }
  }
  // Side view: the back runs as ONE calm line, from the small of the back at the waist out to the
  // shoulder blades at the armpit, the furthest point above the seat (each section was as deep behind as
  // in front, so the bust showed a second time on the back). Each key keeps its width and its girth:
  // its back is set on that line and its front solved for the rest, so the bust is all in front.
  {
    const kW = torso.find((k) => k.t === waistY); const kA = torso.find((k) => k.t === armpitY);
    const backOf = (k) => k.cz - k.b * (1 + k.g);
    const frontOf = (k) => k.cz + k.b * (1 + k.f);
    if (kW && kA) {
      const zW = backOf(kW); const zB = Math.min(backOf(kA) * BLADE_OUT, zW - 1.05 * s); // (z runs back as it falls)
      const fW = frontOf(kW); const fA = frontOf(kA) - 0.45 * (backOf(kA) - zB);
      for (const k of torso) {
        if (!(k.t > waistY && k.t <= armpitY)) continue;
        const girth = k.a * unitPerimeter(k.b / k.a, k.n, k.f, TORSO_SEGMENTS, k.g);
        const u = (k.t - waistY) / (armpitY - waistY);
        // the front of the rib cage is a calm line as well (the bust is laid on it): each key's depth is
        // set by the two lines and its width solved for its girth
        const zb = zW + (zB - zW) * smooth01(Math.pow(u, 0.9));
        const zf = fW + (fA - fW) * smooth01(u);
        k.b = (zf - zb) / 2; k.f = 0; k.g = 0; k.cz = (zf + zb) / 2;
        let lo = 0.5 * k.b; let hi = 3 * k.b;
        for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (mid * unitPerimeter(k.b / mid, k.n, 0, TORSO_SEGMENTS) < girth) lo = mid; else hi = mid; }
        k.a = (lo + hi) / 2;
      }
      // ... and over the blades it rounds in to the shoulders: the keys above keep their depth, moved
      // back at the blades and less so towards the neck
      for (const k of torso) {
        const w = 1 - smooth01((k.t - armpitY) / BLADE_FADE / H);
        if (!(k.t > armpitY) || !(w > 0)) continue;
        const d = Math.max(0, backOf(k) - zB * (0.985 - 0.1 * (1 - w))) * w;
        const front = k.b * (1 + k.f) - d;
        k.b += d / (1 + k.g); k.f = front / k.b - 1;
      }
      // a fuller back runs in to the neck as the sample's does, in one curve (only the armpit line followed the size:
      // the back ran straight out to it and turned there in a corner, and the cloth over it showed a band)
      const kN = torso.find((k) => k.t > 0.833 * H && k.t < 0.835 * H); const nB = kN ? backOf(kN) : 0;
      if (kN) for (const [t, part] of BACK) for (const k of torso) if (Math.abs(k.t - t * H) < 1e-6) {
        const d = Math.max(0, backOf(k) - (zB + (nB - zB) * part)); const front = frontOf(k);
        if (d > 0) { const back = backOf(k) - d; k.b = (front - back) / 2; k.cz = (front + back) / 2; k.f = 0; k.g = 0; }
        // (nor does the trunk draw in under the shoulders before it widens to the armpits)
        if (t < 0.79) k.a = Math.max(k.a, 0.99 * kA.a);
      }
      // a fuller figure is fuller above the bust as well: from the armpits up the front runs in to the neck
      // as it does on the sample figure (it followed the height only: the bust stood under a ledge)
      for (const [t, part] of CHEST) for (const k of torso) if (Math.abs(k.t - t * H) < 1e-6) k.f += 0.85 * Math.max(0, part * frontOf(kA) - frontOf(k)) / k.b;
    }
  }

  const own = smooth01((hip / s - 88) / 8); // 0 on the sample figure (88 cm at 165) and slimmer ones, 1 on every fuller one
  const blend = { y0: crotchY, y1: hipY, leg: null, bust: null, own }; // (own: how much the fuller figure's outline is set from every side, see roundRing)
  blend.bust = bustForms(torso, { bust, underbust, bustY, underbustY, s });

  // Legs (right leg, x > 0; the left one is mirrored). Upper-leg girths come
  // from the thigh girth (Fit Standard: measured 5 cm below the crotch).
  const L = (t, cx, girth, aspect = 0.92, cz = 0) => {
    const { a, b } = axesForGirth(girth, aspect);
    return { t, cx, cy: t, cz, a, b, n: 2, f: 0 };
  };
  const thighCx = Math.max(hipAxes.a - ((0.575 * hip) / TAU) * 1.08, 5);
  // a thigh-top key: half width aw x HA, outer edge at ox x HA, front at fz x HB; its depth is what is left
  // of the girth round both thighs (the hip is the fullest line of the body: the tape never reads more below it)
  const legTop = (t, aw, ox, fz, round) => {
    const a = aw * HA; const cx = ox * HA - a; let lo = 0.6 * a; let hi = 2.2 * a;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (ellPerim(a, m) + 4 * cx < round) lo = m; else hi = m; }
    return { t, cx, cy: t, cz: fz * HB - lo, a, b: lo, n: 2, f: 0 };
  };
  // calf, knee and ankle girths follow the hip far more than the height: a tall body with
  // the same hip has slimmer legs, not fuller ones (only the bones grow a little)
  const sg = Math.pow(s, 0.35);
  const st = s * Math.pow(Math.max(hf, 0.9), 0.55); // (wider hips stand with the feet a little further apart)
  // the thigh tops at the crotch: the two touching ellipses the trunk morphs into. Outer edge just inside
  // the hip line, front in line with the thigh below it, the back what is left of the girth: under the seat.
  // On fuller hips the seat is carried lower and the thigh starts nearer the hip line: with the sample's parts
  // the trunk stepped in at the crotch all round, a ledge that every pair of trousers showed.
  const full = smooth01((hip / s - 97) / 16);
  const thighTop = legTop(crotchY, 0.47 + 0.012 * full, 0.965 + 0.018 * full, 0.8 - 0.03 * full, (0.982 + 0.016 * full) * hip);
  // the thigh 5 cm down stays within that depth, so the seat runs into the leg in one line (standing
  // out behind it, the leg cut a notch across the back, like the edge of a pair of shorts)
  const thighKey = (() => {
    const k = L(crotchY - 5, thighCx, thigh, 1.27, 0);
    k.b = Math.min(k.b, thighTop.b + 0.15 * s); let lo = 0.5 * k.b; let hi = 2 * k.b;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (ellPerim(m, k.b) < thigh) lo = m; else hi = m; }
    k.a = (lo + hi) / 2; k.cz = thighTop.cz + 0.15 * s;
    return k;
  })();
  const leg = [
    L(0.032 * H, 7.6 * st, 23 * sg * Math.pow(hf, 0.4), 0.85, -0.6 * s),
    L(0.058 * H, 7.6 * st, 20.5 * sg * Math.pow(hf, 0.4), 0.85, -0.4 * s),
    L(0.12 * H, 7.4 * st, 24.5 * sg * Math.pow(hf, 0.6), 0.9, -0.6 * s),
    L(0.205 * H, 6.85 * st, 34 * sg * Math.pow(hl, 0.8), 0.98, -1.5 * s),
    L(0.25 * H, 6.6 * st, 31.5 * sg * Math.pow(hl, 0.85), 0.98, -0.8 * s),
    L(kneeY, 6.4 * st, 31.8 * sg * hl, 0.94, 0.2 * s),
    L(0.335 * H, 6.9 * s, Math.max(38.5 * sg * hl, 0.69 * thigh), 0.98, -0.2 * s),
    L(0.39 * H, 7.6 * s, 0.86 * thigh, 1.06, -0.6 * s),
    thighKey, thighTop,
  ].sort((p, q) => p.t - q.t);
  // A dress form's legs have a small thigh gap (about 1.6 cm) below the
  // crotch, so trouser legs can hang without passing through each other.
  for (const k of leg) {
    if (k.t > crotchY - 3) continue;
    k.cx = Math.max(k.cx, k.a + THIGH_GAP_HALF);
    // ... but the outer thigh stays inside the hip line (no saddlebags)
    if (k.t > crotchY - 12) k.cx = Math.max(k.a + THIGH_GAP_HALF, Math.min(k.cx, hipAxes.a - k.a - 1.0)); // (round 2: the outer line falls on from the hip, no saddlebag)
    // (round 2) the top thigh key's outer edge sits just under the hip line, so the outer leg
    // line falls in one taper from the hip to the knee (no step where the blend ends)
    if (Math.abs(k.t - (crotchY - 5)) < 1e-9) k.cx = Math.max(k.cx, hipAxes.a - k.a - 1.1 + 0.35 * full);
  }
  // Fuller legs grow deeper rather than out past the line from the hip to the knee (no jodhpurs)
  {
    const kn = leg.find((k) => Math.abs(k.t - kneeY) < 1e-9); const yT = crotchY - 5; const oT = hipAxes.a * 0.985; const oK = Math.max(kn.cx, kn.a + THIGH_GAP_HALF) + kn.a;
    for (const k of leg) {
      if (!(k.t > kneeY && k.t < yT - 1e-6)) continue;
      const u = (k.t - kneeY) / (yT - kneeY);
      const out = oK + (oT - oK) * (0.8 * u + 0.2 * (1 - (1 - u) * (1 - u))) + 0.5 * s;
      if (k.cx + k.a <= out) continue;
      const girth = ellPerim(k.a, k.b); const a = Math.max((out - THIGH_GAP_HALF) / 2, 0.8 * k.a);
      if (a < k.a) { let lo = k.b; let hi = 1.35 * a; if (hi > lo) { for (let it = 0; it < 30; it++) { const m = (lo + hi) / 2; if (ellPerim(a, m) < girth) lo = m; else hi = m; } k.b = (lo + hi) / 2; } k.a = a; }
      k.cx = Math.max(out - k.a, k.a + THIGH_GAP_HALF);
    }
  }

  // On a figure fuller than the sample's the thigh falls from the hip to the knee in one curve (its top was held
  // out under the hip and turned in 5 cm down: a corner in the outline from behind, just under the seat, and on
  // slimmer thighs a gap between them; on fuller thighs the outline swelled out again there)
  const legWas = leg.slice();
  if (own > 0) fairThigh(leg, { w: own, s, kneeY, crotchY, thigh, hipY, hipA: hipAxes.a });

  // the trunk's rings morph from the hip line (pure section) to the crotch (the thigh tops)
  const joinTo = (keys, rise) => ({ leg: keys.find((k) => Math.abs(k.t - crotchY) < 1e-9), fair: fairLines(torso, keys, crotchY, hipY, rise) });
  Object.assign(blend, joinTo(leg, own > 0 ? 4 * s : 0));
  if (own > 0) { // ... and no tape between the two reads more than it did (to 0.1 cm; the hip's own to 0.4%), so that skirts and shorts made to measure keep their room
    const T = makeInterpolator(torso); const tape = (y, bl = blend) => polygonPerimeter(convexHull2D(torsoRingXZ(T, bl, y)));
    const rows = [2, 3, 4, 5, 6].map((i) => crotchY + (i / 6) * (hipY - crotchY)); const was = { ...blend, ...joinTo(legWas, 0), own: 0 };
    const room = Math.max(hip, tape(crotchY), ...rows.map((y) => tape(y, was))) + 0.1;
    const over = (trim) => { blend.fair.trim = trim; return Math.max(tape(hipY) - 1.004 * hip, ...rows.map((y) => tape(y) - room)); };
    let t0 = 0; let g0 = over(0); let t1 = g0 > 0 ? -g0 / 5 : 0; // (secant steps: a tape reads about 5 cm less for each cm the ring is drawn in)
    for (let it = 0; it < 4 && g0 > 0; it++) { const g1 = over(t1); if (Math.abs(g1) < 0.01 || Math.abs(g1 - g0) < 1e-9) break; const t2 = t1 - (g1 * (t1 - t0)) / (g1 - g0); t0 = t1; g0 = g1; t1 = t2; }
    blend.fair.trim = clamp(t1, -0.5, 0);
  }

  // Arm (right, x > 0) as a polyline: shoulder joint -> elbow -> wrist -> hand.
  const tilt = (np.armAngleDeg * Math.PI) / 180;
  // (a fuller arm hangs from the same shoulder: past a 30 cm upper arm its root sits lower by as much as it is
  // thicker, so it grows down and out and never up over the shoulder line, through the cloth that lies on it)
  const heavy = Math.max(0, upperArm / s - ARM_ROOT_CM) * s * (4.6 / (TAU * 4.3));
  const shoulder = [np.shoulderX != null ? np.shoulderX : 16.2 * s * bf * sw, 0.793 * H - heavy, np.shoulderZ != null ? np.shoulderZ : -0.8 * s];
  // shoulder point (3 cm above the joint) to wrist = the arm length the sleeves are drafted to
  // (measured, else DERIVED.armLength), so a full-length sleeve ends at this mannequin's wrist
  const armK = (armLength - 3 * s) / (0.322 * H);
  const L1 = 0.18 * H * armK; // upper arm
  const L2 = 0.142 * H * armK; // forearm
  const flex = (np.armFwdDeg * Math.PI) / 180;
  const d1 = [Math.sin(tilt), -Math.cos(tilt) * Math.cos(flex), Math.cos(tilt) * Math.sin(flex)];
  const fwd = ((np.forearmFwdDeg + np.armFwdDeg) * Math.PI) / 180;
  const d2 = [Math.sin(tilt) * Math.cos(fwd), -Math.cos(tilt) * Math.cos(fwd), Math.sin(fwd)];
  const elbow = shoulder.map((v, i) => v + d1[i] * L1);
  // above the shoulder joint the arm root turns in towards the neck (so the
  // deltoid sits under the shoulder line instead of poking up above it)
  const BEND = 7 * s;
  const d0 = [-0.86, 0.5, 0]; // (looks round 2: flatter, so the arm root sinks under the shoulder line)
  const armC = (t) => (t < 0
    ? shoulder.map((v, i) => v - d0[i] * t)
    : t <= L1 - BEND
      ? shoulder.map((v, i) => v + d1[i] * t)
      : t < L1 + BEND // the elbow is a soft bend, not a corner
        ? elbow.map((v, i) => { const w = (t - L1 + BEND) / (2 * BEND); return v - d1[i] * BEND * (1 - w) * (1 - w) + d2[i] * BEND * w * w; })
        : elbow.map((v, i) => v + d2[i] * (t - L1)));
  // Upper arm sized so the bicep girth (key at 15) equals upperArm; forearm and
  // hand follow more gently.
  const ar = Math.pow(bust / 90, 0.45) * s;
  const arU = upperArm / (TAU * 4.3);
  const arF = 0.55 * ar + 0.45 * arU;
  const A = (t, a, b, k = 1) => {
    const c = armC(t * s);
    const sc = arU * k + arF * (1 - k);
    return { t: t * s, cx: c[0], cy: c[1], cz: c[2], a: a * sc, b: b * sc, n: 2, f: 0 };
  };
  const k1 = L1 / s;
  const k2 = (L1 + L2) / s;
  // at the sleeve join (10 cm below the shoulder point, at key -3) the arm is exactly
  // ARM_AT_SLEEVE_JOIN x the bicep (key 15), as the Fit Standard sizes the join, at any height
  const jk = 10 / s - 3;
  const jf = (ARM_AT_SLEEVE_JOIN * ellPerim(4.2, 4.4)) / ellPerim(4.6, 4.5);
  // elbow and wrist have the girths the sleeve draft assumes (from the upper arm, not the
  // height), so a cuff or band drafted on them sits as planned on any height. The draft's
  // elbow is taken round the bent elbow; straight, as here, the arm there is about 8% less.
  const Ag = (t, a, b, girth) => { const c = armC(t * s); const sc = girth / ellPerim(a, b); return { t: t * s, cx: c[0], cy: c[1], cz: c[2], a: a * sc, b: b * sc, n: 2, f: 0 }; };
  // (CFA) the capsule hand eased back: 1.18 fuller and 1.5 cm longer read as paddles in side views;
  // now 6% fuller and 0.5 cm longer than round 3 (HL scales the hand's keys past the wrist end)
  const HK = 1.06;
  const HL = 14.5 / 15.5;
  const hk = (d) => k2 + 2.0 + (d - 2.0) * HL;
  const arm = [
    A(-3.5, 3.1, 3.6),
    A(0, 4.4, 4.6),
    A(jk, 4.6 * jf, 4.5 * jf),
    A(15, 4.2, 4.4),
    // (round 3) a slim elbow, the forearm's soft swell below it, then a clear wrist
    A(k1 - 6, 3.75, 3.95),
    Ag(k1, 3.3, 3.55, 0.9 * elbowG),
    Ag(k1 + 5, 3.6, 3.55, 0.92 * elbowG),
    Ag(k2 - 6, 2.6, 3.1, 1.08 * wristG),
    // (1A) a flatter wrist (about 0.64 deep for its width, as a real wrist) and a fuller heel of
    // the hand: the cuff of a sleeve that swings in the walk no longer meets a sudden step from
    // a thin hand up to the wrist (at least 0.45 cm clear in every walk and sway frame)
    Ag(k2, 1.8, 2.8, wristG),
    // (looks round 2) a closed, sculpted hand: palm 3.2 cm thick and 7.6 cm across the
    // knuckles, the fingers together and softly rounded at the tip (no spike), curling a
    // little in towards the thigh; the thumb is its own small form (thumbR / thumbL)
    // (round 3) an abstract display hand: one slim, smooth tapering form with the thumb folded
    // into the palm (a gentle swell on its front edge), fingers together, a soft rounded tip
    // (capsule proofs) a fuller, longer hand (about 18% fuller, 1.5 cm longer): the round-3 hand read
    // as a stub at the end of the arm; (CFA) eased to 6% and 0.5 cm (HK, HL above)
    A(k2 + 2.0, 1.62, 3.15, 0), // (the wrist end as before: a sleeve to the wrist keeps its clearance)
    { ...A(hk(5.4), 1.5 * HK, 3.6 * HK, 0), f: 0 },
    A(hk(9.0), 1.4 * HK, 3.6 * HK, 0),
    A(hk(12.6), 1.22 * HK, 3.2 * HK, 0),
    A(hk(15.6), 1.0 * HK, 2.5 * HK, 0),
    A(hk(17.5), 0.8 * HK, 1.7 * HK, 0),
  ];
  // the folded thumb: the front edge of the palm sits a little forward over the thumb's root
  for (const k of arm) {
    const d = k.t / s - (k2 + 5.2);
    if (k.t / s > k2 + 0.5) k.cz += 0.35 * s * Math.exp(-((d / 3.2) ** 2));
  }
  // the fingers curl in (towards the body, -x on the right arm) and a touch forward
  for (const k of arm) {
    const d = k.t / s - (k2 + 8.8);
    if (d <= 0) continue;
    const c = (d / 7.4) ** 2;
    k.cx -= 0.7 * s * c * Math.cos(tilt); k.cy -= 0.7 * s * c * Math.sin(tilt); k.cz += 0.3 * s * c;
  }
  // thumb: from the base of the palm (front side), along the hand, resting against it
  const thumb = null && (() => {
    const base = armC((k2 + 2.6) * s);
    const sc = arF;
    const o = (t, dx, dz, a, b) => {
      const c = armC((k2 + t) * s);
      return { t: t * s, cx: c[0] + dx * s, cy: c[1], cz: c[2] + dz * s, a: a * sc, b: b * sc, n: 2, f: 0 };
    };
    void base;
    return [
      o(1.6, -0.35, 1.7, 1.15, 1.25),
      o(3.6, -0.55, 2.75, 1.0, 1.05),
      o(6.0, -0.75, 3.15, 0.86, 0.9),
      o(8.0, -0.95, 3.05, 0.74, 0.76),
    ];
  })();

  // Foot, lofted along +Z (heel -> toe). Width a along X, half-height b along Y.
  const F = (z, cy, a, b) => ({ t: z * s, cx: 0, cy: cy * s, cz: z * s, a: a * s, b: b * s, n: 2.2, f: 0 });
  const heel = np.heelCm;
  // the sole drops from the heel (on its pin) to the ball of the foot, which stands on the floor
  const sole = (z) => -heel * smooth01((z + 3.5) / 14);
  const P = (z, cy, a, b) => { const k = F(z, cy, a, b); k.cy += sole(z); return k; };
  const foot = heel > 0 ? [
    // (FU2A) a narrower heel (2.7 / 3.3 -> 2.25 / 2.85 wide): the pump's counter follows it, and at
    // the old width it read from behind as a black balloon wider than the ankle, not a slim pump
    // (PN) the heel sits under the ankle, close behind the Achilles line (it stood 2.5 cm behind the
    // leg and as tall as the ankle, and the closed counter over it read from behind as a balloon)
    // (MP) the heel tucked in under the leg (its back 1.4 cm behind the Achilles line, not 3.7) and
    // taller, the counter's walls rising from it
    // (PW) the heel 0.6 cm further in (-3.0 -> -2.4) and the section behind the ankle slimmer and lower
    // (3.0 / 3.1 -> 2.5 / 2.7, its top 7.1 -> 6.5): it stood out behind the leg above the counter as a
    // pale bump, and held the counter's top 1.1-1.65 cm off the Achilles as a collar
    P(-2.4, 3.4, 2.1, 2.4),
    P(-1.4, 3.8, 2.5, 2.7),
    P(1, 4.7, 3.4, 4.2),
    P(5.5, 3.2, 3.4, 2.7),
    P(10, 1.9, 3.5, 1.6),
    P(14, 1.25, 2.7, 1.05),
    P(17.5, 0.95, 1.5, 0.7),
    P(19.6, 0.8, 0.55, 0.42),
  ] : [
    // a bare foot standing flat: the heel close under the ankle, the instep falling to a rounded toe
    F(-2.3, 2.75, 2.3, 2.7),
    F(-1.1, 3.45, 2.85, 3.4),
    F(1.4, 4.35, 3.15, 4.25),
    F(4, 3.95, 3.2, 3.8),
    F(7.5, 2.95, 3.6, 2.8),
    F(11.5, 2.1, 4.15, 1.95),
    F(14.6, 1.6, 4.25, 1.45),
    F(17, 1.3, 3.75, 1.15),
    F(18.7, 1.1, 2.75, 0.9),
  ];

  // Neck and head (vertical lofts). A display figure's head is a little
  // smaller than life (about 8 heads tall rather than 7.5) on a long, slim
  // neck held upright: that, not the body, is most of what reads as poise.
  const N = (t, a, b, cz) => ({ t, cx: 0, cy: t, cz: cz * s, a: a * s * Math.pow(bf, 0.4), b: b * s * Math.pow(bf, 0.4), n: 2, f: 0 });
  // (round 3: about 12% slimmer, and set upright under the head)
  const neck = [N(0.812 * H, 6.0, 5.5, -0.8), N(0.84 * H, 4.6, 4.7, -0.4), N(0.87 * H, 4.15, 4.45, 0.0), N(0.886 * H, 4.1, 4.45, 0.15), N(0.906 * H, 4.0, 4.35, 0.3)]; // (round 2: runs on up inside the skull, so no flat neck top shows behind the head)
  const hs = s * 0.97; // head scale (round 3: a touch larger, so the neck reads shorter)
  const gallery = np.figure === 'gallery';
  // gallery: one smooth, slightly elongated ovoid (no jaw or brow at all)
  const Hd = (dy, a, b, cz) => ({ t: H - dy * hs, cx: 0, cy: H - dy * hs, cz: cz * hs, a: a * hs, b: b * hs, n: 2, f: 0 });
  const head = gallery
    ? [Hd(22.6, 2.1, 2.2, 2.4), Hd(21.2, 4.0, 4.5, 2.1), Hd(18.2, 5.5, 7.0, 1.4), Hd(13.8, 6.3, 8.3, 0.6),
      Hd(8.6, 6.4, 8.5, 0.1), Hd(4.2, 5.7, 7.4, -0.2), Hd(1.4, 3.6, 4.6, -0.3)]
    : [Hd(21.8, 3.3, 2.8, 2.5), Hd(20.4, 4.9, 4.9, 1.9), Hd(17.8, 5.8, 7.1, 1.0), Hd(14, 6.8, 9.0, 0.2),
      Hd(9, 7.2, 9.6, -0.2), Hd(4.6, 6.7, 8.6, -0.4), Hd(1.6, 4.4, 5.4, -0.5)]; // (round 3: upright over the neck, not pushed forward)

  return {
    H, s, waistY, hipY, crotchY, kneeY, bustY, underbustY, armpitY,
    torso, leg, arm, thumb, foot, neck, head,
    blend,
    footX: 8.2 * s, footToeOut: (8 * Math.PI) / 180,
    params: np,
    heelCm: heel,
    armPath: { shoulder, d0, d1, d2, L1, L2, elbow, tStart: -3.5 * s, tEnd: (k2 + 19.1) * s, s },
    neckBaseY: 0.838 * H,
    shoulderY: 0.796 * H,
    // highest point of the instep (the loft never overshoots its keys)
    footTopY: Math.max(...foot.map((k) => k.cy + k.b)),
  };
}

/** A smooth curve through some points (a cubic spline: its bend changes gradually as well), leaving the ends with the slopes given (null: straight on). */
function splineThrough(xs, ys, s0 = null, s1 = null) {
  const n = xs.length; const h = xs.slice(1).map((x, i) => x - xs[i]); const d = h.map((v, i) => (ys[i + 1] - ys[i]) / v);
  const lo = new Array(n).fill(0); const di = new Array(n).fill(1); const up = new Array(n).fill(0); const r = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { lo[i] = h[i - 1]; di[i] = 2 * (h[i - 1] + h[i]); up[i] = h[i]; r[i] = 6 * (d[i] - d[i - 1]); }
  if (s0 != null) { di[0] = 2 * h[0]; up[0] = h[0]; r[0] = 6 * (d[0] - s0); }
  if (s1 != null) { lo[n - 1] = h[n - 2]; di[n - 1] = 2 * h[n - 2]; r[n - 1] = 6 * (s1 - d[n - 2]); }
  for (let i = 1; i < n; i++) { const m = lo[i] / di[i - 1]; di[i] -= m * up[i - 1]; r[i] -= m * r[i - 1]; }
  for (let i = n - 1; i >= 0; i--) r[i] = (r[i] - (i < n - 1 ? up[i] * r[i + 1] : 0)) / di[i];
  return (x) => {
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const a = xs[i + 1] - x; const b = x - xs[i];
    return (r[i] * a * a * a + r[i + 1] * b * b * b) / (6 * h[i]) + (ys[i] / h[i] - (r[i] * h[i]) / 6) * a + (ys[i + 1] / h[i] - (r[i + 1] * h[i]) / 6) * b;
  };
}

/**
 * The thigh of a fuller figure, from the crotch to the knee, on smooth curves: its outer edge one line that
 * leaves the hip upright and bends in evenly to the knee, its inner edge along the gap between the legs, its
 * girth through the tapes (the thigh's own 5 cm down, and never less at the crotch) and its depth what is left
 * of the girth. The leg's keys above the knee are replaced by one every 1.3 cm; w: how much of the way (0: the
 * thigh as it was, 1: on the curves).
 */
function fairThigh(leg, { w, s, kneeY, crotchY, thigh, hipY, hipA }) {
  const was = makeInterpolator(leg); const yT = crotchY - 5; const top = leg[leg.length - 1];
  // (the tape's own key is set on the curves; a key close under it would only make them wave)
  const low = leg.filter((k) => k.t > kneeY - 1e-6 && k.t < yT - 4 * s); const ts = [...low.map((k) => k.t), yT, crotchY];
  const atKnee = (f) => f(was.at(kneeY + 0.5)) - f(was.at(kneeY - 0.5));
  const out = splineThrough([...low.map((k) => k.t), hipY], [...low.map((k) => k.cx + k.a), hipA], atKnee((k) => k.c[0] + k.a), 0);
  const inner = splineThrough(ts, [...low.map((k) => k.cx - k.a), THIGH_GAP_HALF + 0.1, top.cx - top.a]);
  const wide = (y) => (out(y) - inner(y)) / 2;
  const girth = splineThrough(ts, [...low.map((k) => ellPerim(k.a, k.b)), thigh, Math.max(thigh, ellPerim(wide(crotchY), top.b))], atKnee((k) => ellPerim(k.a, k.b)));
  const mid = splineThrough(ts, [...low.map((k) => k.cz), was.at(yT).c[2], top.cz], atKnee((k) => k.c[2]));
  const n = Math.ceil((yT - kneeY) / (1.3 * s)); const ys = [];
  for (let i = 1; i <= n; i++) ys.push(i === n ? yT : kneeY + ((yT - kneeY) * i) / n);
  for (let i = 1; i <= 4; i++) ys.push(i === 4 ? crotchY : yT + (5 * i) / 4);
  const keys = ys.map((y) => {
    const k = was.at(y); const to = (a, b) => a + w * (b - a);
    const a = to(k.a, wide(y)); const g = to(ellPerim(k.a, k.b), girth(y)); let lo = 0.5 * a; let hi = 2.2 * a;
    for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (ellPerim(a, m) < g) lo = m; else hi = m; }
    return { t: y, cx: to(k.c[0], inner(y) + wide(y)), cy: y, cz: to(k.c[2], mid(y)), a, b: (lo + hi) / 2, n: 2, f: 0 };
  });
  leg.splice(leg.findIndex((k) => k.t > kneeY + 1e-6), leg.length, ...keys);
}

function mirrorKeysX(keys) {
  return keys.map((k) => ({ ...k, cx: -k.cx }));
}

/**
 * Where on the thigh-top ellipse (angle about the thigh's own centre) the trunk ring's point
 * at angle th (right half, -PI/2..PI/2) lands. Twice the angle would send a point on the
 * front of the hip to the inside of the thigh, and the rings in between would sag into a
 * groove along the groin; this map lands each point roughly straight below itself.
 */
const THIGH_MAP_K = 1.7;
function thighAngle(th) {
  const u = Math.min(1, Math.abs(th) / (Math.PI / 2));
  return Math.sign(th) * Math.PI * Math.pow(u, THIGH_MAP_K);
}

/** Angles of the right leg's ring points (LIMB_SEGMENTS of them), matching the trunk ring's right half. */
function legRingAngles() {
  const out = [];
  for (let k = 0; k < LIMB_SEGMENTS; k++) {
    const th = (k / TORSO_SEGMENTS) * TAU; // 0 .. just under PI
    out.push(k <= LIMB_SEGMENTS / 2 ? thighAngle(th) : -thighAngle(((LIMB_SEGMENTS - k) / TORSO_SEGMENTS) * TAU));
  }
  return out;
}
const LEG_RING_ANGLES = legRingAngles();

/** How far the trunk ring at height y has morphed into the thigh tops (1 at the crotch, 0 from the hip up). */
function blendAt(bl, y) {
  if (!bl || !bl.leg || y >= bl.y1) return 0;
  const u = clamp((y - bl.y0) / Math.max(1e-6, bl.y1 - bl.y0), 0, 1);
  return (1 - u) * (1 - u); // flat at the hip line; at the crotch the trunk arrives still tapering, as the thigh goes on tapering below it
}

/**
 * The bust: two rounded forms laid on the rib cage. How far each point of the trunk's front stands out is
 * P x (how high up the form) x (how far round it): a long soft slope from under the collarbone down to the
 * fullest point, then rounder below it into the rib cage; fullest a little outside the middle of each side,
 * easing off to the side seam and dipping softly between the two. P is solved so that a tape round the
 * bust line reads the bust. No bust beyond the rib cage: no forms (null). A fuller bust is not the same
 * form standing further out (a cone): its base is wider and taller, it is fullest a little lower, and it
 * closes rounder below (`full`: 0 up to the sample figure's, 1 for the two tapes 22.5 cm or more apart).
 */
const RIB_GROW_CM = 6.5;     // the rib cage and back widen this much (at most) from the underbust to the bust line
const BUST_PHI = 0.60;       // the fullest point, radians round from the centre front
const BUST_IN = 0.54;        // the spread towards the centre front ...
const BUST_OUT = 0.50;       // ... and towards the side
const BUST_UP_CM = 12.5;     // from the fullest point up to where the form starts
const BUST_DOWN_CM = 7.2;    // ... and down to where it ends in the rib cage
const BUST_CLOSE = 1.35;     // how roundly a form closes below
const BUST_SPLAY = 0.30;     // the forms point this much outwards for each part forwards
const FULL = { from: 12.5, over: 10, in: 0.06, out: 0.24, up: 2, down: 2.6, drop: 1, close: 0.7, roof: 0.4 }; // what a full bust adds to the numbers above (cm, radians); `close` in place of BUST_CLOSE
function bustUp(u) { // the slope above the fullest point, u = 0 there and 1 where it starts
  return u >= 1 ? 0 : 0.45 * (1 - smooth01(u)) + 0.55 * (1 - u) * (1 - u) * (1 + 2 * u);
}
function bustRound(phi, full) {
  const a = Math.abs(phi); const d = (a - BUST_PHI) / (a < BUST_PHI ? BUST_IN + FULL.in * full : BUST_OUT + FULL.out * full);
  return Math.exp(-d * d);
}
function addBust(pts, b, y) {
  if (!b || !(b.P > 0) || y >= b.y + b.up || y <= b.y - b.down) return pts;
  const up = y >= b.y; const u = up ? (y - b.y) / b.up : (b.y - y) / b.down;
  const slope = up ? bustUp(u) : 0; const rise = up ? slope + (Math.pow(1 - u * u, 1.5) - slope) * FULL.roof * b.full : 0;
  const close = BUST_CLOSE + (FULL.close - BUST_CLOSE) * b.full;
  for (let j = 1; j < TORSO_SEGMENTS / 2; j++) { // the front half
    const phi = Math.PI / 2 - (j / TORSO_SEGMENTS) * TAU; // + towards +X
    const h = bustRound(phi, b.full);
    // below the fullest point each form closes in a rounded line of its own, lowest under its middle
    // (one height for both was a straight ledge from side to side)
    const v = up ? h * rise : Math.pow(Math.max(0, Math.pow(h, 1 / close) - u * u), close);
    const d = b.P * v * smooth01((Math.PI / 2 - Math.abs(phi)) / 0.5);
    pts[j][0] += Math.sin(phi) * BUST_SPLAY * d;
    pts[j][1] += d;
  }
  return pts;
}
function bustForms(torso, { bust, underbust, bustY, underbustY, s }) {
  const size = bust - underbust;
  const full = clamp((size / s - FULL.from) / FULL.over, 0, 1);
  const b = { full, y: bustY - FULL.drop * s * full, P: 0, up: (BUST_UP_CM + FULL.up * full) * s, down: Math.max(0.98 * (bustY - underbustY), BUST_DOWN_CM * s) + FULL.down * s * full };
  const interp = makeInterpolator(torso);
  const girth = (P) => { b.P = P; return polygonPerimeter(convexHull2D(torsoRingXZ(interp, { bust: b, y0: 0, y1: 0 }, bustY))); };
  if (!(size > 0.5) || girth(0) >= bust - 0.05) { b.P = 0; return b.P > 0 ? b : null; }
  let lo = 0; let hi = 16;
  for (let it = 0; it < 40; it++) { const m = (lo + hi) / 2; if (girth(m) < bust) lo = m; else hi = m; }
  b.P = (lo + hi) / 2;
  return b;
}

/**
 * Trunk cross-section at height y as [[x, z], ...] (TORSO_SEGMENTS points, angle from +X
 * towards +Z): the keyed superellipse, morphed below the hip line towards the "two touching
 * ellipses" of the thigh tops. At the crotch the ring IS the two legs' top rings: its right half
 * (cos >= 0) traces the right thigh (at thighAngle), the left half the mirrored left thigh, so
 * the leg lofts (built on LEG_RING_ANGLES) start exactly on it, vertex for vertex: one surface.
 */
/**
 * Hip to thigh as one line. Morphing the trunk's ring into the two thigh tops pulls it in half way (a
 * mean of two shapes is smaller than both), which read as a ledge right across the figure, like the edge
 * of a pair of shorts. So the ring's furthest points in front, behind and at the side are set on curves
 * that leave the hip and arrive at the thigh with the slopes the body has there. So is every point of the
 * ring away from the centre line (`at`): with those three alone the quarters between them jumped out in the
 * last centimetre, a crease all round at the crotch, plainest on fuller figures.
 */
function fairLines(torso, legKeys, y0, y1, rise) {
  const T = makeInterpolator(torso); const G = makeInterpolator(legKeys);
  const ext = (pts) => { let f = -1e9; let b = 1e9; let o = 0; for (const [x, z] of pts) { f = Math.max(f, z); b = Math.min(b, z); o = Math.max(o, x); } return [f, b, o]; };
  const hipAt = (y) => ext(torsoRingXZ(T, null, y));
  const legAt = (y) => { const k = G.at(y); return [k.c[2] + k.b, k.c[2] - k.b, k.c[0] + k.a]; };
  const h = 0.4; const top = hipAt(y1); const top2 = hipAt(y1 + h); const bot = legAt(y0); const bot2 = legAt(y0 - h);
  const lines = top.map((v, i) => ({ v0: bot[i], m0: (bot[i] - bot2[i]) / h, v1: v, m1: (top2[i] - v) / h }));
  const hips = [torsoRingXZ(T, null, y1), torsoRingXZ(T, null, y1 + h)];
  const thighs = [y0, y0 - h].map((y) => { const k = G.at(y); return Array.from({ length: TORSO_SEGMENTS }, (_, j) => thighPoint({ cx: k.c[0], cz: k.c[2], a: k.a, b: k.b }, (j / TORSO_SEGMENTS) * TAU)); });
  const leg = G.at(y0); // (back: 1 at the back of a thigh's top, -1 at its front)
  lines.at = hips[0].map((v, j) => ({ back: (leg.c[2] - thighs[0][j][1]) / leg.b, w: smooth01((Math.abs(Math.cos((j / TORSO_SEGMENTS) * TAU)) - 0.12) / 0.3),
    c: [0, 1].map((i) => ({ v0: thighs[0][j][i], m0: (thighs[0][j][i] - thighs[1][j][i]) / h, v1: v[i], m1: (hips[1][j][i] - v[i]) / h })) }));
  if (rise > 0) { // the outline as seen from every side, from the thigh to a little above the hip (roundRing)
    lines.y2 = y1 + rise; lines.trim = 0; const cut = [legSection(G.at(y0 - h)), legSection(leg), torsoRingXZ(T, null, lines.y2), torsoRingXZ(T, null, lines.y2 + h)];
    lines.round = VIEWS.map((v) => { const [l1, l0, h0, h1] = cut.map((q) => reachOf(q, v)); return { v0: l0, m0: (l0 - l1) / h, v1: h0, m1: (h1 - h0) / h }; });
  }
  return lines;
}
/** The directions the outline is set in, all round: [x, z, how much of it is set here (none straight in front and behind: the seat's own line, fairRing)]. */
const VIEWS = Array.from({ length: 72 }, (_, i) => { const w = (i / 72) * TAU; return [Math.cos(w), Math.sin(w), smooth01((Math.abs(Math.cos(w)) - 0.15) / 0.35)]; });
/** How far a section reaches in a direction. */
function reachOf(pts, [c, s]) { let best = -Infinity; for (const [x, z] of pts) { const r = x * c + z * s; if (r > best) best = r; } return best; }
/** The two legs' sections at one height, as points. */
function legSection(k) {
  const out = []; for (let j = 0; j < 2 * TORSO_SEGMENTS; j++) { const w = (j / (2 * TORSO_SEGMENTS)) * TAU; const x = k.c[0] + k.a * Math.cos(w); const z = k.c[2] + k.b * Math.sin(w); out.push([x, z], [-x, z]); }
  return out;
}
/**
 * One line from every side. The ring's points run down on lines of their own, but the outline passes from one to
 * the next on the way: on a fuller figure it went in under the hip and out again over the top of the thigh, a
 * small step seen from a quarter behind. So the ring is moved in or out until it reaches, in every direction, as
 * far as one curve from above the hip to the thigh does there (what lies inside the outline, between the legs,
 * stays). Not on the sample figure (bl.own 0).
 */
function roundRing(pts, bl, y) {
  const { round, y2 } = bl.fair; const d = y2 - bl.y0; const u = (y - bl.y0) / d; if (u < 1e-6 || u >= 1) return;
  const n = pts.length; const V = VIEWS.length; const line = curveAt(u, d);
  // (drawn in a little all round, most a third of the way up, where its tape would read more than it did: bl.fair.trim)
  const draw = bl.fair.trim * Math.sin(Math.PI * u ** 0.65) ** 2;
  const goal = round.map((c, i) => { const r = reachOf(pts, VIEWS[i]); return r + (1 - (1 - VIEWS[i][2]) ** 3) * (line(c) - r) + draw; });
  for (let it = 0; it < 3; it++) {
    const miss = VIEWS.map((v, i) => goal[i] - reachOf(pts, v));
    const off = miss.map((_, i) => { let a = 0; for (let k = -2; k <= 2; k++) a += (3 - Math.abs(k)) * miss[(i + k + V) % V]; return a / 9; });
    const by = pts.map((q, j) => {
      const p = pts[(j + n - 1) % n]; const r = pts[(j + 1) % n]; const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1; const out = [(r[1] - p[1]) / l, (p[0] - r[0]) / l];
      const at = ((Math.atan2(out[1], out[0]) / TAU + 1) % 1) * V; const i = Math.floor(at); const f = at - i;
      const inside = reachOf(pts, out) - (q[0] * out[0] + q[1] * out[1]);
      const m = bl.own * (1 - smooth01(inside / 3)) * (off[i % V] * (1 - f) + off[(i + 1) % V] * f);
      return [m * out[0], m * out[1]];
    });
    pts.forEach((q, j) => { q[0] += by[j][0]; q[1] += by[j][1]; });
  }
}
/** Where the trunk's ring angle th lands on the thigh tops: the right half on the right thigh, the left its mirror image. */
function thighPoint(L, th) {
  const right = Math.cos(th) >= -1e-12;
  let tr = right ? th : Math.PI - th; // the mirrored right-half angle
  tr = Math.atan2(Math.sin(tr), Math.cos(tr));
  const ph = thighAngle(tr); const x = L.cx + L.a * Math.cos(ph);
  return [right ? x : -x, L.cz + L.b * Math.sin(ph)];
}
/** A part u of the way along a curve d cm long, from the value v0 and the slope m0 to the value v1 and the slope m1. */
function curveAt(u, d) {
  const u2 = u * u; const u3 = u2 * u;
  return (c) => (2 * u3 - 3 * u2 + 1) * c.v0 + (u3 - 2 * u2 + u) * d * c.m0 + (3 * u2 - 2 * u3) * c.v1 + (u3 - u2) * d * c.m1;
}
function fairRing(pts, bl, y) {
  const d = bl.y1 - bl.y0; const u = clamp((y - bl.y0) / d, 0, 1);
  if (u < 1e-6) return; // at the crotch the ring IS the two thigh tops, point for point
  const { at } = bl.fair; const line = curveAt(u, d);
  at.forEach(({ w, c }, j) => { if (w > 0) for (const i of [0, 1]) pts[j][i] += w * (line(c[i]) - pts[j][i]); });
  // the centre front and back hold their shape longer (torsoRingXZ), but never out past the thighs' own lines
  const [F, B] = bl.fair.map(line); let f = F; let b = B;
  // the seat's middle follows its line down and tucks in softly over the last third; the two sides carry the
  // line on from there (below): held to the end, the middle stood out in profile as a corner over the thighs
  const seat = smooth01(u / 0.35);
  pts.forEach((q, j) => { const { w, c } = at[j]; if (w < 1 && c[1].v1 < 0) q[1] += (1 - w) * seat * Math.min(0, B + (c[1].v1 - bl.fair[1].v1) - q[1]); });
  pts.forEach((q, j) => { if (at[j].w < 1) { f = Math.max(f, q[1]); b = Math.min(b, q[1]); } });
  const mid = (F + B) / 2; const rf = (F - mid) / (f - mid); const rb = (B - mid) / (b - mid);
  pts.forEach((q, j) => {
    const out = q[1] > mid; const t = (q[1] - mid) / ((out ? f : b) - mid);
    q[1] = mid + (q[1] - mid) * (1 + ((out ? rf : rb) - 1) * t * (1 - at[j].w));
  });
  // on the way down the line passes from the middle to the two sides, over the middle of each thigh: in profile,
  // from any distance, the seat and the front run into the legs in one curve
  const side = 1 - smooth01(u / 0.9); let zF = -1e9; let zB = 1e9;
  pts.forEach((q, j) => { const s = at[j].back; if (s > 0.9) zB = Math.min(zB, q[1]); else if (s < -0.9) zF = Math.max(zF, q[1]); });
  pts.forEach((q, j) => { const s = at[j].back; q[1] += side * smooth01((Math.abs(s) - 0.2) / 0.8) * (s > 0 ? Math.min(0, B - zB) : Math.max(0, F - zF)); });
}
function torsoRingXZ(interp, bl, y) {
  const k = interp.at(y);
  const p = blendAt(bl, y);
  const L = bl && bl.leg;
  const pts = [];
  for (let j = 0; j < TORSO_SEGMENTS; j++) {
    const th = (j / TORSO_SEGMENTS) * TAU;
    const [sx, sy] = shapeXY(th, k.n, k.f, k.g, k.L);
    let x = k.c[0] + sx * k.a;
    let z = k.c[2] + sy * k.b;
    if (p > 0) {
      // the centre front (mons) and centre back (seat) hold their shape longer than the sides,
      // so the groin and the cleft are short soft notches just above the crotch, not a band
      const cc = 1 - Math.abs(Math.cos(th));
      const pe = Math.pow(p, 1 + (Math.sin(th) > 0 ? 2.2 : 0.8) * cc * cc);
      const [px, pz] = thighPoint(L, th);
      x = (1 - pe) * x + pe * px;
      z = (1 - pe) * z + pe * pz;
    }
    pts.push([x, z]);
  }
  if (p > 0 && bl.fair) fairRing(pts, bl, y);
  if (bl && bl.fair && bl.own > 0) roundRing(pts, bl, y);
  return addBust(pts, bl && bl.bust, y);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * The trunk's bottom ring and the legs' top rings share positions (not vertices): average
 * their normals so the join at the crotch shades as one smooth surface.
 */
function weldNormals(geo, ranges, names, y) {
  const P = geo.attributes.position.array;
  const N = geo.attributes.normal.array;
  const groups = new Map();
  for (const r of ranges) {
    if (!names.includes(r.name)) continue;
    for (let i = r.start; i < r.start + r.count; i++) {
      if (Math.abs(P[3 * i + 1] - y) > 1e-3) continue;
      const key = `${Math.round(P[3 * i] * 1000)},${Math.round(P[3 * i + 2] * 1000)}`;
      let g = groups.get(key);
      if (!g) groups.set(key, (g = []));
      g.push(i);
    }
  }
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    let x = 0; let yy = 0; let z = 0;
    for (const i of g) { x += N[3 * i]; yy += N[3 * i + 1]; z += N[3 * i + 2]; }
    const l = Math.hypot(x, yy, z) || 1;
    for (const i of g) { N[3 * i] = x / l; N[3 * i + 1] = yy / l; N[3 * i + 2] = z / l; }
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * The turn from the hip to the thigh, spread over a few cm up and down each side: taken within the two rows
 * at the join, it drew a line round the top of the thigh on a wider hip. Only up and down (what lies beside a
 * point counts little), and only among normals that face the same way (never across the gap between the legs).
 */
function blendHipNormals(geo, ranges, st, reach = 7) {
  const P = geo.attributes.position.array; const N = geo.attributes.normal.array; const s = st.s; const R = reach * s;
  const near = [];
  for (const r of ranges) if (/^(torso|leg[RL])$/.test(r.name)) for (let i = r.start; i < r.start + r.count; i++) if (Math.abs(P[3 * i + 1] - st.crotchY) < 1.7 * R) near.push(i);
  const cell = 2 * s; const key = (x, z) => (Math.floor(x / cell) + 512) * 1024 + Math.floor(z / cell) + 512; const grid = new Map();
  for (const i of near) { const k = key(P[3 * i], P[3 * i + 2]); (grid.get(k) || grid.set(k, []).get(k)).push(i); }
  const out = [];
  for (const i of near) {
    const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2]; const k = 1 - smooth01((Math.abs(y - st.crotchY) / R - 0.4) / 0.6); if (!(k > 0)) continue;
    let a = 0; let b = 0; let c = 0;
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const j of grid.get(key(x + u * cell, z + v * cell)) || []) {
      const dot = N[3 * i] * N[3 * j] + N[3 * i + 1] * N[3 * j + 1] + N[3 * i + 2] * N[3 * j + 2]; if (dot < 0.7) continue;
      const w = Math.exp(-(((P[3 * j + 1] - y) / (3 * s)) ** 2) - ((P[3 * j] - x) ** 2 + (P[3 * j + 2] - z) ** 2) / (0.8 * s * s));
      a += w * N[3 * j]; b += w * N[3 * j + 1]; c += w * N[3 * j + 2];
    }
    const l = Math.hypot(a, b, c); if (l > 0) out.push([i, k, a / l, b / l, c / l]);
  }
  for (const [i, k, a, b, c] of out) {
    const x = N[3 * i] * (1 - k) + a * k; const y = N[3 * i + 1] * (1 - k) + b * k; const z = N[3 * i + 2] * (1 - k) + c * k; const l = Math.hypot(x, y, z) || 1;
    N[3 * i] = x / l; N[3 * i + 1] = y / l; N[3 * i + 2] = z / l;
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * (MP) A closed pointed pump over the foot, in the foot's local space (heel -> toe along +Z). Each
 * section across the foot (a slab of the skin a little either side of z: the foot's own loft and the
 * leg's bottom, so the ankle is always inside it) is wrapped in its convex hull, grown by PUMP_PAD,
 * and kept from one top edge, under the sole, to the other: the top line is a clean curve at
 * pumpRimAt(z) cm above the sole (the heel counter high enough to hide the leg's end, the sides
 * low at the arch, a rounded throat, closed over the toes), never cut by the skin under it. Behind
 * the leg the counter is not hulled: its rows are the section at the leg's back, swept round in a
 * quarter-ellipse plan to the heel's own back line (backAt), so it follows the heel and Achilles and
 * from behind is a slim cup, not the round-3 black bulb with stacked ridges.
 * skin: [[x, y, z, isFoot], ...] in the same local space (isFoot 1 for the foot loft, 0 for the leg).
 * Double-sided shell; returns { positions, indices }.
 * (The round-3 shell was the foot's own sections grown and cut at an angle: it ballooned round the
 * heel, its sheared rings folded into ridges, and the leg cut through its top edge as a torn line.)
 */
const PUMP_PAD = 0.24;     // the shell's clearance over the skin (cm, scaled)
const PUMP_THROAT_K = 0.07; // the top line's rise to the sides toward the throat (cm per cm^2 off the centre line)
const PUMP_SLAB = 0.55;    // skin within this of a section's z shapes it
const PUMP_TOP_PAD = 0.06; // (PW) ... closing to this at the top of the counter's back (it lies on the Achilles)
// the top line's height above the sole along the foot (z in cm, scaled), heel to toe
const PUMP_RIM = [[-9, 5.6], [-1.6, 5.6], [1.5, 4.5], [4.5, 3.7], [7.5, 3.25], [9.6, 3.1], [11.0, 4.2], [12.2, 9]];
function pumpRimAt(z, s) {
  const R = PUMP_RIM; const zz = z / s;
  if (zz <= R[0][0]) return R[0][1] * s;
  for (let i = 1; i < R.length; i++) {
    if (zz <= R[i][0]) { const u = (zz - R[i - 1][0]) / (R[i][0] - R[i - 1][0]); return (R[i - 1][1] + (R[i][1] - R[i - 1][1]) * smooth01(u)) * s; }
  }
  return R[R.length - 1][1] * s;
}
// (PF) Up at the top line the back is shallow (it lies on the Achilles), so its quarter ellipse closed to
// a straight edge behind the ankle that met the side walls in a square corner standing 0.5-1 cm off the
// leg: in a side view (the toe-out turns the outer corner to the back) the top line ended in a ledge
// behind the Achilles. Round the top's plan through that corner: each column of the shell (one height)
// is relaxed across the rows from the back seam to PUMP_CORNER_ROWS rows along the sides, more toward the
// top, never closer to the skin than PUMP_TOP_PAD.
const PUMP_CORNER_H = 1.4;   // cm under the top over which the rounding fades out
const PUMP_CORNER_ROWS = 10;
function pumpRoundTopCorners(back, rows, skin, yTop, s) {
  const pad = PUMP_TOP_PAD * s; const H = PUMP_CORNER_H * s;
  const W = back[0].length; const J = back.length + Math.min(PUMP_CORNER_ROWS, rows.length - 1);
  const at = (j) => (j < back.length ? back[j] : rows[j - back.length]);
  // the skin's plan section at a height (its convex hull), for keeping the shell off it
  const cache = new Map();
  const bandAt = (y) => {
    const key = Math.round(y / (0.05 * s));
    if (!cache.has(key)) {
      const pts = []; for (const p of skin) if (Math.abs(p[1] - key * 0.05 * s) <= 0.2 * s) pts.push([p[0], p[2]]);
      let band = null;
      if (pts.length >= 3) { const hull = convexHull2D(pts); let cx = 0; let cz = 0; for (const p of hull) { cx += p[0]; cz += p[1]; } cx /= hull.length; cz /= hull.length; band = { cx, cz, rel: hull.map((p) => [p[0] - cx, p[1] - cz]) }; }
      cache.set(key, band);
    }
    return cache.get(key);
  };
  for (let i = 0; i < W; i++) {
    const col = []; for (let j = 0; j < J; j++) col.push(at(j)[i]);
    const w = col.map((p) => smooth01((p[1] - (yTop - H)) / H));
    if (w.every((v) => v <= 0)) continue;
    for (let it = 0; it < 40; it++) {
      const nx = col.map((p) => p[0]); const nz = col.map((p) => p[2]);
      for (let j = 1; j < J - 1; j++) {
        const k = 0.5 * w[j] * (j < J - 3 ? 1 : (J - 1 - j) / 3);
        nx[j] = col[j][0] + k * ((col[j - 1][0] + col[j + 1][0]) / 2 - col[j][0]);
        nz[j] = col[j][2] + k * ((col[j - 1][2] + col[j + 1][2]) / 2 - col[j][2]);
      }
      // the seam point (j 0) stays where it is: it is shared by the two halves, so the back stays closed
      for (let j = 1; j < J - 1; j++) {
        let x = nx[j]; let z = nz[j];
        const b = bandAt(col[j][1]);
        if (b) {
          const dx = x - b.cx; const dz = z - b.cz; const d = Math.hypot(dx, dz);
          const r = d > 1e-6 ? rayToPolygon(b.rel, Math.atan2(dz, dx)) + pad : 0;
          if (d > 1e-6 && d < r) { x = b.cx + (dx / d) * r; z = b.cz + (dz / d) * r; }
        }
        col[j][0] = x; col[j][2] = z;
      }
    }
  }
}
function pumpShell(st, skin) {
  const s = st.s;
  const pad = PUMP_PAD * s; const slab = PUMP_SLAB * s;
  const it = makeInterpolator(st.foot);
  let zMin = Infinity; let zMax = -Infinity;
  for (const p of skin) if (p[3]) { zMin = Math.min(zMin, p[2]); zMax = Math.max(zMax, p[2]); }
  const N = 40; // points across a section, from one top edge, under the sole, to the other
  const NZ = 64;
  // section stations: denser at both ends (the heel's back and the toe's point)
  const zs = [];
  for (let k = 0; k <= NZ; k++) { const u = k / NZ; zs.push(zMin + 0.03 * s + (zMax - zMin - 0.06 * s) * (0.5 - 0.5 * Math.cos(Math.PI * u))); }
  // a slab narrows toward the heel's back and the toe's point (a wide one there took in skin ahead of
  // the end and the shell ballooned round it)
  const slabAt = (z) => clamp(0.12 * s + 0.5 * Math.min(z - zMin, zMax - z), 0.15 * s, slab);
  // the sole under each station (the foot's keyed bottom, cy - b, held level past its ends), smoothed
  // along the foot (taken from the skin in each slab it stepped from slab to slab and the top line read
  // torn, and the heel's rounded back lifted the counter into a fin)
  const bot = zs.map((z) => { const k = it.at(clamp(z, it.t0, it.t1)); return k.c[1] - k.b; });
  const botS = bot.map((b, k) => {
    let acc = 0; let w = 0;
    for (let j = 0; j < zs.length; j++) { const d = (zs[j] - zs[k]) / (1.2 * s); const ww = Math.exp(-d * d / 2); acc += ww * bot[j]; w += ww; }
    return acc / w;
  });
  // each station's convex section (from its own centre), then one profile per station on a fixed
  // grid of angles (from straight down), so it can be smoothed along the foot and across consistently
  const K = 96; const angK = (j) => -Math.PI + (2 * Math.PI * j) / K;
  const raw = [];
  zs.forEach((z, k) => {
    const pts = []; const w = slabAt(z);
    for (const p of skin) if (Math.abs(p[2] - z) <= w) pts.push([p[0], p[1]]);
    if (pts.length < 3 || !Number.isFinite(bot[k])) return;
    const rim = botS[k] + pumpRimAt(z, s);
    const hull = convexHull2D(pts);
    let cx = 0; let cy = 0; for (const p of hull) { cx += p[0]; cy += p[1]; } cx /= hull.length; cy /= hull.length;
    raw.push({ z, rim, hull, cx, cy: Math.min(cy, rim - 0.5 * s) });
  });
  const M = raw.length;
  const gz = (k, d, sig) => Math.exp(-(d * d) / (2 * sig * sig));
  // the centres, smoothed along the foot
  const cen = raw.map((sc, k) => { let x = 0; let y = 0; let w = 0; for (let d = -3; d <= 3; d++) { const j = k + d; if (j < 0 || j >= M) continue; const ww = gz(k, d, 1.5); x += ww * raw[j].cx; y += ww * raw[j].cy; w += ww; } return [x / w, Math.min(y / w, sc.rim - 0.5 * s)]; });
  const R0 = raw.map((sc, k) => { const rel = sc.hull.map((p) => [p[0] - cen[k][0], p[1] - cen[k][1]]); return Array.from({ length: K }, (_, j) => rayToPolygon(rel, -Math.PI / 2 + angK(j))); });
  // smoothed: the largest of +-1 stations, then a gaussian along (+-4) and across (+-2), never inside the raw section
  const D = R0.map((row, k) => row.map((r, j) => Math.max(r, k > 0 ? R0[k - 1][j] : 0, k < M - 1 ? R0[k + 1][j] : 0)));
  const R1 = R0.map((row, k) => row.map((r, j) => {
    let acc = 0; let w = 0;
    for (let d = -4; d <= 4; d++) { const q = k + d; if (q < 0 || q >= M) continue; for (let e = -2; e <= 2; e++) { const ww = gz(0, d, 2) * gz(0, e, 1); acc += ww * D[q][(j + e + K) % K]; w += ww; } }
    return Math.max(r, acc / w) + pad;
  }));
  const rAt = (k, ph) => { const f = ((ph + Math.PI) / (2 * Math.PI)) * K; const j = Math.floor(f); const u = f - j; return R1[k][((j % K) + K) % K] * (1 - u) + R1[k][(((j + 1) % K) + K) % K] * u; };
  const yAt = (k, ph) => cen[k][1] + rAt(k, ph) * Math.sin(-Math.PI / 2 + ph);
  const xAt = (k, ph) => cen[k][0] + rAt(k, ph) * Math.cos(-Math.PI / 2 + ph);
  // toward the throat the top line rises to the sides (PUMP_THROAT_K x^2), so the vamp's opening ends
  // in a rounded U across the instep (a level cut there closed in one step: a straight edge with square
  // corners, and the skin pushed through at them)
  const rimAt = (k, x) => raw[k].rim + PUMP_THROAT_K * smooth01((raw[k].z / s - 5) / 4) * (x - cen[k][0]) ** 2 / s;
  const reach = (k, sg) => {
    const under = (ph) => yAt(k, ph) < rimAt(k, xAt(k, ph));
    if (under(sg * Math.PI)) return Math.PI;
    let lo = 0; let hi = Math.PI;
    for (let q = 0; q < 30; q++) { const m = (lo + hi) / 2; if (under(sg * m)) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  let zLeg = Infinity; for (const p of skin) if (!p[3] && p[1] < 9 * s) zLeg = Math.min(zLeg, p[2]);
  const rows = raw.map((sc, k) => {
    const aL = reach(k, -1); const aR = reach(k, 1);
    return Array.from({ length: N + 1 }, (_, i) => {
      const u = -1 + (2 * i) / N; const ph = u < 0 ? u * aL : u * aR; const a = -Math.PI / 2 + ph; const r = rAt(k, ph);
      const x = cen[k][0] + r * Math.cos(a); return [x, Math.min(cen[k][1] + r * Math.sin(a), rimAt(k, x)), sc.z];
    });
  });
  const secs = raw.map((sc, k) => ({ z: sc.z, cx: cen[k][0], cy: cen[k][1] }));
  // the counter's back: behind the Achilles line every row is the section there, narrowed on an
  // elliptical plan to the back of the skin at each height (the heel's back, and up at the top line the
  // Achilles), so it hugs the leg at the top, rounds over the heel and under it (the cap's own slabs
  // narrowed in steps: a ridged inset panel with a slit down it, standing off the leg as a block)
  const kA = Math.max(0, raw.findIndex((sc) => sc.z >= zLeg));
  const zA = raw[kA].z; const tA = rows[kA]; const cA = cen[kA][0];
  // (PW) the back of the skin at each height is read in a narrow band (0.2 cm) and smoothed by HEIGHT
  // (a 0.3 cm gaussian), not along the row: the row's top points are 0.4 cm apart in height, and an
  // 11-point window along it reached down to the heel's bulge, so the top of the counter stood 1 cm
  // off the Achilles as a round collar, with a step under it where it met the side walls (from the
  // side a curled double tab above the top line)
  // Up the last 0.8 cm the clearance closes to PUMP_TOP_PAD and the back follows the skin unsmoothed: the
  // top line lies on the Achilles as leather does, so the other shoe's counter (behind, and a little
  // higher in a side view from above) hides behind the leg instead of standing up over this one
  const yTop = Math.max(...tA.map((p) => p[1]));
  const topK = (y) => smooth01((y - (yTop - 0.8 * s)) / (0.8 * s));
  const backAt = (y) => { let z = zA; for (const p of skin) if (Math.abs(p[1] - y) <= 0.2 * s && Math.abs(p[0] - cA) < 2.5 * s) z = Math.min(z, p[2]); return z - (pad + (PUMP_TOP_PAD * s - pad) * topK(y)); };
  const zE0 = tA.map((p) => backAt(p[1]));
  const zE = zE0.map((z, i) => { let a = 0; let w = 0; for (let j = 0; j <= N; j++) { const d = (tA[j][1] - tA[i][1]) / (0.3 * s); const ww = Math.exp(-(d * d) / 2); a += ww * zE0[j]; w += ww; } const m = Math.min(z, a / w); return m + (z - m) * topK(tA[i][1]); });
  // (every height narrows at the same pace, a quarter ellipse in plan from the section to its back
  // point, so the rows never fold over one another where the back steps from the heel to the Achilles)
  // (PF) at least 14 rows round the back (6): the top line's quarter turn behind the ankle was 8 straight
  // facets, and its outline read as faceted where it shows against the leg
  const nB = Math.max(14, kA);
  const back = [];
  for (let q = nB; q >= 1; q--) {
    const ph = (q / nB) * (Math.PI / 2); const c = Math.cos(ph); const sn = Math.sin(ph);
    back.push(tA.map((p, i) => [cA + (p[0] - cA) * c, p[1], zA - (zA - zE[i]) * sn]));
  }
  rows.splice(0, kA);
  const tipC = secs[M - 1]; const last = rows[rows.length - 1].map(() => [tipC.cx, tipC.cy, zMax + pad]);
  const all = [...back, ...rows, last];
  pumpRoundTopCorners(back, rows, skin, yTop, s);
  const positions = []; const indices = [];
  for (const r of all) for (const p of r) positions.push(p[0], p[1], p[2]);
  const W = N + 1;
  for (let r = 0; r < all.length - 1; r++) for (let i = 0; i < N; i++) {
    const a = r * W + i; const b = a + 1; const c = a + W; const d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  return { positions, indices };
}

/**
 * (MP) In the pump, the bare instep meets the leg's end as two lofts crossing: the foot's top faces
 * up and caught the key light, the leg's side faces out, and their crossing read as a torn pale
 * edge at the ankle. Near the leg (within FOOT_LEG_BLEND cm of its section) the foot's normals turn
 * towards the leg's own outward normal, so the two shade as one surface where they meet.
 */
/** (MP) the leg's keys: it runs on 3.5 cm down into the foot, narrowing into the heel. */
function heelLegKeys(st) {
  const k = st.leg[0]; const t = k.t - 3.5 * st.s;
  return [{ ...k, t, cy: t, a: k.a * 0.8, b: k.b * 0.86 }, ...st.leg];
}
const FOOT_LEG_BLEND = 3.0;
const FOOT_UP_K = 0.55;
function footLegNormals(geo, ranges, st) {
  const P = geo.attributes.position.array; const N = geo.attributes.normal.array;
  const legIt = makeInterpolator(heelLegKeys(st));
  const W = FOOT_LEG_BLEND * st.s;
  for (const r of ranges) {
    if (r.name !== 'footR' && r.name !== 'footL') continue;
    const sg = r.name === 'footR' ? 1 : -1;
    for (let i = r.start; i < r.start + r.count; i++) {
      const x = P[3 * i] * sg; const y = P[3 * i + 1]; const z = P[3 * i + 2];
      const k = legIt.at(clamp(y, legIt.t0, legIt.t1));
      const dx = x - k.c[0]; const dz = z - k.c[2];
      const e = Math.hypot(dx / k.a, dz / k.b);
      const d = (e - 1) * Math.min(k.a, k.b) + Math.max(0, legIt.t0 - y) * 0.6; // outside the leg's section (cm), and below its end
      const w = 1 - smooth01(d / W);
      // the bare instep faces up and caught the key light a tone paler than the leg: its normals lean
      // to the horizontal a little everywhere (FOOT_UP_K), and fully to the leg's near it
      { const ny = N[3 * i + 1] * FOOT_UP_K; const L0 = Math.hypot(N[3 * i], ny, N[3 * i + 2]) || 1; N[3 * i] /= L0; N[3 * i + 1] = ny / L0; N[3 * i + 2] /= L0; }
      if (w <= 0) continue;
      // the leg's own normal there: outward, tipped by its taper (it narrows into the foot)
      let nx = dx / (k.a * k.a); let nz = dz / (k.b * k.b); const l = Math.hypot(nx, nz) || 1; nx = (nx / l) * sg; nz /= l;
      const yc = clamp(y, legIt.t0 + 0.5, legIt.t1 - 0.5); const k0 = legIt.at(yc - 0.5); const k1 = legIt.at(yc + 0.5);
      const ny = -((k1.a + k1.b) - (k0.a + k0.b)) / 2;
      const a = w;
      const X = N[3 * i] * (1 - a) + nx * a; const Y = N[3 * i + 1] * (1 - a) + ny * a; const Z = N[3 * i + 2] * (1 - a) + nz * a;
      const L = Math.hypot(X, Y, Z) || 1; N[3 * i] = X / L; N[3 * i + 1] = Y / L; N[3 * i + 2] = Z / L;
    }
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * (capsule proofs) the hand's rounded end faces the floor, so it shaded near black and read as a
 * painted fingertip: over its last 4 cm the normals are turned towards the horizontal, so the tip
 * takes the same clay tone as the rest of the hand (a soft abstract end, no dark nail).
 */
function softHandTips(geo, ranges, s) {
  const pos = geo.attributes.position; const nor = geo.attributes.normal;
  for (const r of ranges) {
    if (r.name !== 'armR' && r.name !== 'armL') continue;
    let minY = Infinity;
    for (let i = r.start; i < r.start + r.count; i++) minY = Math.min(minY, pos.getY(i));
    const span = 4 * s;
    for (let i = r.start; i < r.start + r.count; i++) {
      const w = 1 - (pos.getY(i) - minY) / span;
      if (w <= 0) continue;
      let nx = nor.getX(i); let ny = nor.getY(i); let nz = nor.getZ(i);
      if (ny >= 0) continue;
      ny *= 1 - 0.85 * Math.min(1, w * 1.4);
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      // the pole itself has no horizontal direction: give it the arm's outward one
      if (Math.abs(nx) + Math.abs(nz) < 0.05) { nx = r.name === 'armR' ? 0.7 : -0.7; nz = 0.7; ny = -0.2; }
      const l2 = Math.hypot(nx, ny, nz) || 1;
      nor.setXYZ(i, nx / l2, ny / l2, nz / l2);
    }
  }
  nor.needsUpdate = true;
}

/**
 * (C2B) Laplacian smoothing of the named parts' normals over their own triangles: the lofts are
 * C1 between keys, so their normals bend in steps and the form showed soft horizontal bands
 * (Mach bands) at every key. A few passes average over about 2 cm; positions do not move.
 */
function smoothPartNormals(geo, ranges, names, passes = 3) {
  const N = geo.attributes.normal.array; const I = geo.index.array;
  const inPart = new Uint8Array(N.length / 3);
  for (const r of ranges) if (names.includes(r.name)) inPart.fill(1, r.start, r.start + r.count);
  const acc = new Float32Array(N.length);
  for (let p = 0; p < passes; p++) {
    acc.set(N);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
      if (!inPart[a] || !inPart[b] || !inPart[c]) continue;
      for (let o = 0; o < 3; o++) {
        const na = N[3 * a + o]; const nb = N[3 * b + o]; const nc = N[3 * c + o];
        acc[3 * a + o] += nb + nc; acc[3 * b + o] += na + nc; acc[3 * c + o] += na + nb;
      }
    }
    for (let v = 0; v < inPart.length; v++) {
      if (!inPart[v]) continue;
      const x = acc[3 * v]; const y = acc[3 * v + 1]; const z = acc[3 * v + 2];
      const l = Math.hypot(x, y, z) || 1;
      if (x * N[3 * v] + y * N[3 * v + 1] + z * N[3 * v + 2] <= 0) continue;
      N[3 * v] = x / l; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l;
    }
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * (C2B) The arm keys the drawn form is lofted on (mannequinProfile keeps st.arm, which the sleeves
 * are drafted to): a fuller, rounder deltoid at the arm root, and the root run on 3.5 cm further
 * in and up under the shoulder line, so its end cap is buried in the trunk and the arm grows out of
 * the shoulder as one round form instead of a cylinder standing beside it.
 */
function deltoidKeys(st) {
  const arm = st.arm;
  const ap = st.armPath;
  if (!arm || arm.length < 3 || !ap) return arm;
  const s = st.s;
  const unit = arm[1].a / 4.4; // the root keys' scale (A(0, 4.4, 4.6))
  const at = (t) => ap.shoulder.map((v, i) => v - ap.d0[i] * t);
  // the buried root keys sit lower (dy) and slimmer than the arm's own top, so nothing of them
  // rises above the trunk's shoulder line where a garment lies close (they showed through a tee)
  const key = (t, a, b, dy) => { const c = at(t * s); return { t: t * s, cx: c[0], cy: c[1] - dy * s, cz: c[2], a: a * unit, b: b * unit, n: 2, f: 0 }; };
  return [key(-7, 2.4, 2.8, 1.6), key(-3.5, 3.4, 3.8, 0.9), arm[1], ...arm.slice(2)];
}

/**
 * (C2B) A rounder shoulder point (the drawn form only; mannequinProfile, which the garments are
 * fitted to, is unchanged): the trunk's outer shoulder corner, which stood out square past the arm
 * root, is tucked in and down inside the arm root, so the arm's own round top becomes the shoulder
 * point and the shoulder line slopes into it. Every moved vertex stays inside the arm root.
 */
function roundShoulderPoints(pos, torso, st) {
  const s = st.s;
  const sh = st.armPath.shoulder;
  const xs = Math.abs(sh[0]);
  const y0 = st.armpitY + 2 * s; const y1 = st.shoulderY + 2.5 * s;
  const sstep = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = torso.start; i < torso.start + torso.count; i++) {
    const x = pos[3 * i]; const y = pos[3 * i + 1];
    if (y < y0 || y > y1 + 3 * s) continue;
    const ax = Math.abs(x);
    const wx = sstep(ax, xs - 5 * s, xs + 1.5 * s);
    if (wx <= 0) continue;
    const wy = sstep(y, y0, y0 + 0.5 * (y1 - y0)) * (1 - sstep(y, y1, y1 + 3 * s));
    const k = 1.0 * s * wx * wy;
    pos[3 * i] = Math.sign(x) * (ax - k);
    pos[3 * i + 1] = y - 0.55 * k;
  }
}

/**
 * (C4A) The round shoulder (BUILD-CAPSULE §4 C4A: "the shoulder must be round, not square"). The
 * fitting profile's shoulder runs down the trapezius slope, then levels into a ledge over the arm
 * root (the deltoid's top) and turns down the arm at a corner: the square, padded line the capsule
 * tops showed. This is a convex replacement for that line in the front plane (x, y), the same at
 * every depth: the slope line L1 (fitted to the profile's top between the neck and the shoulder)
 * runs on over the ledge, then a circle of radius R, tangent to L1 and to the arm's outer line L2,
 * turns it down the arm. round(x, y, off) returns the point moved inside the line grown by `off`
 * (a point already inside is returned as it is): above L1 it drops onto it (eased in from the
 * neck side), in the corner it is pulled toward the circle's centre. Pure; null when the profile
 * has no arm.
 */
const SHOULDER_ROUND_R = 7;
/** The fullest upper arm (cm, on a 175 cm figure) whose root needs no lowering. */
const ARM_ROOT_CM = 30;
// (FU1A) the round line's half-depth front to back (depthDrop)
// (UA) 4.5, was 5.5: at 5.5 the line held the deltoid's top flat across the arm's depth and let go
// at its front and back in a tight corner, and the cap over it read as a squared box in side views
const SHOULDER_RZ = 4.5;
// (CU3 repair 1) ... but the shoulder field the crew top is wrapped onto keeps the live site's 5.5
// (bb86c66): at 4.5 the field curved more sharply over the front of the shoulder, the cap's edge
// (0.06 cm over the bodice) and the bodice under it crossed between their chords, and the bodice's
// cut edge under the cap showed through as a grey hairline 2 cm down the front cap seam (photo pose,
// front three-quarter; a grey tick on the Tee + mini hero still). The drawn form keeps 4.5.
const SHOULDER_FIELD_RZ = 5.5;
/** How much thicker than ARM_ROOT_CM the upper arm is (1 up to there): the round line is as much deeper front to back,
 * or it would shave the front and back off a fuller arm and lay the cloth inside it. */
const armFullness = (st) => Math.max(1, (st.arm && st.arm[1] ? st.arm[1].a / 4.4 : 0) * ((TAU * 4.3) / ((st.s || 1) * ARM_ROOT_CM)));
export function shoulderRoundOf(clearance, st) {
  const ap = st && st.armPath;
  if (!ap || typeof clearance !== 'function') return null;
  const s = st.s || 1;
  const inside = (x, y) => { for (let z = -4; z <= 4; z += 1) if (clearance([x, y, z], ['torso', 'arms']) < 0) return true; return false; };
  const topAt = (x) => { let lo = st.armpitY; let hi = st.neckBaseY + 2; if (!inside(x, lo)) return NaN; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (inside(x, m)) lo = m; else hi = m; } return lo; };
  const outAt = (y) => { let lo = 4; let hi = 45 * s; if (!inside(lo, y)) return NaN; for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (inside(m, y)) lo = m; else hi = m; } return lo; };
  const xs0 = Math.abs(ap.shoulder[0]);
  // L1: least squares over the slope, from 2 cm past the neck to 2 cm inside the arm root
  const pts = [];
  for (let x = 8 * s; x <= xs0 - 2.5 * s; x += 1.5 * s) { const y = topAt(x); if (Number.isFinite(y)) pts.push([x, y]); }
  if (pts.length < 3) return null;
  let mx = 0; let my = 0; for (const [x, y] of pts) { mx += x; my += y; } mx /= pts.length; my /= pts.length;
  let sxy = 0; let sxx = 0; for (const [x, y] of pts) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const k1 = Math.min(-0.2, sxy / Math.max(1e-9, sxx)); // never flatter than about 11 degrees
  const L1y = (x) => my + k1 * (x - mx);
  // L2: the arm's outer line, through two heights between the armpit and the shoulder
  const ya = st.armpitY + 2 * s; const yb = st.armpitY + 6 * s;
  const xa = outAt(ya); const xb = outAt(yb);
  if (!Number.isFinite(xa) || !Number.isFinite(xb)) return null;
  const k2 = (xb - xa) / (yb - ya); // dx / dy (negative: the arm hangs outward)
  // unit directions: along L1 outward (d1) and along L2 downward (d2); inward normals n1, n2
  const d1 = (() => { const l = Math.hypot(1, k1); return [1 / l, k1 / l]; })();
  const d2 = (() => { const l = Math.hypot(-k2, -1); return [-k2 / l, -1 / l]; })();
  const n1 = [d1[1], -d1[0]]; // below L1
  const n2 = [-d2[1], d2[0]]; // inside L2 (toward the body)
  const fix = (n, p, q) => ((p[0] - q[0]) * n[0] + (p[1] - q[1]) * n[1] < 0 ? [-n[0], -n[1]] : n);
  const P1 = [mx, my]; const P2 = [xa, ya];
  const N1 = fix(n1, [mx, my - 5], P1); const N2 = fix(n2, [xa - 5, ya], P2);
  const R = SHOULDER_ROUND_R * s;
  // the circle's centre: R inside both lines
  const a1 = [P1[0] + N1[0] * R, P1[1] + N1[1] * R]; const a2 = [P2[0] + N2[0] * R, P2[1] + N2[1] * R];
  const den = d1[0] * d2[1] - d1[1] * d2[0];
  if (Math.abs(den) < 1e-6) return null;
  const t = ((a2[0] - a1[0]) * d2[1] - (a2[1] - a1[1]) * d2[0]) / den;
  const C = [a1[0] + d1[0] * t, a1[1] + d1[1] * t];
  const T1 = [C[0] - N1[0] * R, C[1] - N1[1] * R]; const T2 = [C[0] - N2[0] * R, C[1] - N2[1] * R];
  const x0 = xs0 - 4 * s; // eased in from here (the slope inside it is the profile's own)
  const yLo = st.armpitY + 1 * s;
  const smooth = (v) => { const q = Math.min(1, Math.max(0, v)); return q * q * (3 - 2 * q); };
  /** p = [|x|, y]: moved inside the round line grown by off (cm); w eases the move. */
  const round = (ax, y, off = 0) => {
    if (y < yLo || ax < x0) return [ax, y];
    const w = smooth((ax - x0) / (2 * s)) * smooth((y - yLo) / (2 * s));
    if (w <= 0) return [ax, y];
    const beyond1 = (ax - T1[0]) * d1[0] + (y - T1[1]) * d1[1] > 0;
    const before2 = (ax - T2[0]) * d2[0] + (y - T2[1]) * d2[1] < 0;
    if (beyond1 && before2) {
      // the corner: pull toward the centre onto the circle grown by off
      const dx = ax - C[0]; const dy = y - C[1]; const r = Math.hypot(dx, dy); const Ro = R + off;
      if (!(r > Ro)) return [ax, y];
      const k = 1 + w * (Ro / r - 1);
      return [C[0] + dx * k, C[1] + dy * k];
    }
    if (!beyond1) {
      // over the slope: never above L1 grown by off
      const lim = L1y(ax) + off * Math.hypot(1, k1);
      return y > lim ? [ax, y - w * (y - lim)] : [ax, y];
    }
    return [ax, y];
  };
  // (FU1A) the line drops away front and back of the arm's depth like the deltoid under it (an
  // ellipse of half-depth SHOULDER_RZ): laid onto one line at every depth, the form's shoulder top
  // and the tops over it were a flat plate from front to back (the squared block in side views)
  const z0 = ap.shoulder[2]; const Rz = SHOULDER_RZ * s * armFullness(st);
  const depthDrop = (z) => { const dz = Math.min(Math.abs(z - z0), Rz * 0.94); return Rz - Math.sqrt(Rz * Rz - dz * dz); };
  return { k1, k2, C, R, T1, T2, x0, yLo, round, depthDrop };
}

/**
 * (SH2) The capsule's shoulder as ONE smooth surface: a signed distance field (cm, positive outside)
 * for the figure's shoulder and the capsule tops shrink-wrapped onto it. The trunk and the arm are
 * joined by a smooth union (a fillet, so the arm grows out of the shoulder with no crease front or
 * back), and the result is held inside the round shoulder line (shoulderRoundOf: the slope from the
 * neck rounding down over the deltoid, dropping away front and back) by a smooth intersection: a
 * natural rounded female shoulder, no ledge, no corner, no flat plate on top.
 * Built from the fitting profile's own trunk sections and arm; pure. null without an arm.
 *   G(p) the field; grad(p) its unit gradient; project(p, e) the point moved onto G = e along the
 *   gradient; along(c, dir, e, rMax) the first r >= 0 with G(c + dir r) = e (null if none);
 *   parts(p) { trunk, arm } the two distances before they are joined.
 */
const SHOULDER_FILLET_CM = 2.6; // the fillet radius where the arm root meets the trunk (above the armpit)
const SHOULDER_ROUND_SOFT_CM = 1.2; // the smooth intersection with the round line (no crease where it starts)
function shoulderFieldOf(sr, st, torsoSectionAt, armAt, armParamOf) {
  if (!sr || !st.armPath) return null;
  const s = st.s || 1;
  const ellipseR = (a, b, ang) => (a * b) / Math.hypot(b * Math.cos(ang), a * Math.sin(ang));
  const smin = (a, b, k) => { if (!(k > 1e-6)) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const secR = (y, th) => { const h = torsoSectionAt(y); return h && h.length ? rayToPolygon(h, th) : 0; };
  // the trunk: radial distance to its section, corrected for the slope of the surface (on the top
  // of the shoulder a horizontal section's radius changes fast with height)
  const trunk = (p) => {
    const th = Math.atan2(p[2], p[0]); const R = secR(p[1], th);
    if (!(R > 0)) return 50;
    const Ry = (secR(p[1] + 0.35, th) - secR(p[1] - 0.35, th)) / 0.7;
    return (Math.hypot(p[0], p[2]) - R) / Math.sqrt(1 + Ry * Ry);
  };
  const ap = st.armPath; const tRootEnd = st.arm[0].t;
  const arm = (p) => {
    const t = armParamOf(p);
    const k = armAt(t, p[0] < 0 ? 'left' : 'right');
    const d = [p[0] - k.c[0], p[1] - k.c[1], p[2] - k.c[2]];
    const X = d[0] * k.u[0] + d[1] * k.u[1] + d[2] * k.u[2]; const Y = d[0] * k.v[0] + d[1] * k.v[1] + d[2] * k.v[2];
    const rad = Math.hypot(X, Y) - ellipseR(k.a, k.b, Math.atan2(Y, X));
    // the root is closed where its keys end (inside the trunk): an open-ended tube there ran on up
    // towards the neck and counted the top of the shoulder as arm
    const q = [Math.abs(p[0]) - ap.shoulder[0], p[1] - ap.shoulder[1], p[2] - ap.shoulder[2]];
    const past = -(q[0] * ap.d0[0] + q[1] * ap.d0[1] + q[2] * ap.d0[2]) - tRootEnd;
    if (!(past < 0)) return rad;
    const over = -past;
    return rad > 0 ? Math.hypot(rad, over) : Math.max(rad, over);
  };
  // the round line as an exact 2D distance (|x|, y), the circle's centre C with radius R between the
  // slope L1 (through T1) and the arm's outer line L2 (through T2); dropping away front and back
  const C = sr.C; const R = sr.R;
  const nrm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
  const n1 = nrm([sr.T1[0] - C[0], sr.T1[1] - C[1]]); // outward normal of L1
  const n2 = nrm([sr.T2[0] - C[0], sr.T2[1] - C[1]]); // outward normal of L2
  const e1 = [n1[1], -n1[0]]; const e1In = e1[0] < 0 ? e1 : [-e1[0], -e1[1]]; // along L1 towards the neck
  const e2 = [n2[1], -n2[0]]; const e2Dn = e2[1] < 0 ? e2 : [-e2[0], -e2[1]]; // along L2 down the arm
  const round2 = (ax, y) => {
    const q = [ax - C[0], y - C[1]];
    const a1 = q[0] * n1[0] + q[1] * n1[1]; const a2 = q[0] * n2[0] + q[1] * n2[1];
    if (a1 <= 0 && a2 <= 0) return Math.max(a1, a2) - R;
    const ray = (d) => { const t = Math.max(0, q[0] * d[0] + q[1] * d[1]); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t); };
    return Math.min(ray(e1In), ray(e2Dn)) - R;
  };
  // past the corner, down the arm, the arm is its own outer line (L2 is only the arm's line between
  // the armpit and the shoulder, and held on below it notched the arm where the two parted)
  const roundArm = (ax, y) => {
    const below = (ax - C[0]) * e2Dn[0] + (y - C[1]) * e2Dn[1];
    const d = round2(ax, y);
    return below <= -1.5 * s ? d : d + (-8 - d) * smooth01((below + 1.5 * s) / (4.5 * s));
  };
  // the line drops away front and back of the arm like the deltoid under it (SHOULDER_FIELD_RZ over the
  // arm), the ellipse widening towards the neck so the top of the chest and back is never carved
  const z0 = st.armPath.shoulder[2]; const full = armFullness(st);
  const drop = (z, ax) => {
    const rz = SHOULDER_FIELD_RZ * full; const Rz = (rz + (14 * full - rz) * (1 - smooth01((ax - 9 * s) / Math.max(1, C[0] - 9 * s)))) * s;
    // (an ellipse to 0.8 of its half-depth, then on along its tangent: no kink where it stops)
    const dz = Math.abs(z - z0); const d0 = 0.8 * Rz; const e0 = Rz - Math.sqrt(Rz * Rz - Math.min(dz, d0) ** 2);
    return dz <= d0 ? e0 : e0 + (4 / 3) * (dz - d0);
  };
  // the round line holds from just inside the arm root outward and from just above the armpit up
  // (the slope line is fitted from 8 cm out, so it holds from there; it eases out over 4 cm inside
  // that, and below the armpit, where the arm hangs free of the trunk)
  const x0 = 4.5 * s; const yLo = st.armpitY - 3 * s;
  const round = (p) => {
    const ax = Math.abs(p[0]);
    const w = smooth01((ax - x0) / (4 * s)) * smooth01((p[1] - yLo) / (3 * s));
    return roundArm(ax, p[1]) + drop(p[2], ax) - 8 * (1 - w);
  };
  const filletAt = (y) => SHOULDER_FILLET_CM * s * smooth01((y - st.armpitY) / (3 * s));
  const parts = (p) => ({ trunk: trunk(p), arm: arm(p) });
  const G = (p) => { const a = trunk(p); const b = arm(p); return smax(smin(a, b, filletAt(p[1])), round(p), SHOULDER_ROUND_SOFT_CM * s); };
  // (CU) the joined distance and the trunk's alone from one trunk evaluation (the bodice's projection
  // under the arm blends the two; asking G and parts separately ran the trunk twice)
  const gTrunk = (p) => { const a = trunk(p); const b = arm(p); return { g: smax(smin(a, b, filletAt(p[1])), round(p), SHOULDER_ROUND_SOFT_CM * s), trunk: a }; };
  const H = 0.04;
  const grad = (p, g0 = G(p)) => {
    const gx = (G([p[0] + H, p[1], p[2]]) - g0) / H; const gy = (G([p[0], p[1] + H, p[2]]) - g0) / H; const gz = (G([p[0], p[1], p[2] + H]) - g0) / H;
    const l = Math.hypot(gx, gy, gz) || 1;
    return [gx / l, gy / l, gz / l, l];
  };
  const project = (p, e = 0, iters = 8) => {
    let q = [p[0], p[1], p[2]];
    for (let it = 0; it < iters; it++) {
      const g0 = G(q) - e; if (Math.abs(g0) < 0.004) break;
      const n = grad(q, g0 + e); const st2 = clamp(g0 / Math.max(0.3, n[3]), -2, 2);
      q = [q[0] - n[0] * st2, q[1] - n[1] * st2, q[2] - n[2] * st2];
    }
    return q;
  };
  const along = (c, dir, e, rMax, step = 0.4) => {
    let r0 = 0; let g0 = G(c) - e;
    if (g0 >= 0) return 0;
    for (let r = step; r <= rMax + 1e-9; r += step) {
      const g = G([c[0] + dir[0] * r, c[1] + dir[1] * r, c[2] + dir[2] * r]) - e;
      if (g >= 0) {
        let lo = r0; let hi = r;
        for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (G([c[0] + dir[0] * m, c[1] + dir[1] * m, c[2] + dir[2] * m]) - e >= 0) hi = m; else lo = m; }
        return (lo + hi) / 2;
      }
      r0 = r; g0 = g;
    }
    return null;
  };
  return { G, grad, project, along, parts, trunk, arm, gTrunk, yLo: st.armpitY - 4 * s };
}

/**
 * (SH2) The drawn form's shoulder laid onto the shoulder field (shoulderFieldOf): every trunk and
 * arm-root vertex near the surface goes onto G = 0 with the field's normal, so the drawn figure IS
 * the surface the capsule tops are shrink-wrapped onto (the arm grows out of the shoulder: no
 * crease where the two lofts met, no ledge, no flat plate on the deltoid in side views). Vertices
 * deep inside the other part (the buried arm root, the trunk inside the arm) stay hidden where they
 * are. Returns the moved vertices' indices and normals, set after the form's own normal passes.
 */
const SHOULDER_TRUNK_UNDER_CM = 0.06; // (RB) the trunk's skin this far under the shoulder field where the arm's lies on it
function shoulderFieldPoints(pos, ranges, st, F) {
  if (!F) return null;
  const s = st.s;
  const out = [];
  for (const r of ranges) {
    const isTrunk = r.name === 'torso'; const isArm = r.name === 'armR' || r.name === 'armL';
    if (!isTrunk && !isArm) continue;
    for (let i = r.start; i < r.start + r.count; i++) {
      const p = [pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]];
      if (p[1] < F.yLo || p[1] > st.neckBaseY + 1 || Math.abs(p[0]) < 7 * s) continue;
      const w = smooth01((p[1] - F.yLo) / (2.5 * s)) * smooth01((Math.abs(p[0]) - 7 * s) / (2.5 * s)) * (1 - smooth01((p[1] - (st.neckBaseY - 1.5)) / 2));
      if (!(w > 0)) continue;
      // deep inside the joined form (the buried arm root, the trunk inside the arm): hidden, left where
      // it is; eased by the depth, so neighbours never part with a step
      const g = F.G(p);
      if (g > 3.5) continue;
      const wd = w * smooth01((g + 2.6) / 1.2);
      if (!(wd > 0)) continue;
      // (RB) the trunk a hair under the surface, the arm on it: over the top of the deltoid both are
      // laid onto the same field, and two coincident skins fought in the depth buffer (a light zig-zag
      // shard on the deltoid and faceted shading at the front of the shoulder, worst with the arm hanging)
      const q = F.project(p, isTrunk ? -SHOULDER_TRUNK_UNDER_CM * s : 0);
      const n = F.grad(q);
      for (let o = 0; o < 3; o++) pos[3 * i + o] = p[o] + (q[o] - p[o]) * wd;
      out.push([i, n, wd]);
    }
  }
  return out;
}

/** (C4A) The drawn form's shoulders laid inside the round line (shoulderRoundOf), torso and arm roots. */
function roundShoulderLine(pos, ranges, sr) {
  if (!sr) return;
  for (const r of ranges) {
    if (r.name !== 'torso' && r.name !== 'armR' && r.name !== 'armL') continue;
    for (let i = r.start; i < r.start + r.count; i++) {
      const x = pos[3 * i]; const y = pos[3 * i + 1];
      const [ax, ny] = sr.round(Math.abs(x), y, sr.depthDrop ? -sr.depthDrop(pos[3 * i + 2]) : 0);
      pos[3 * i] = Math.sign(x || 1) * ax; pos[3 * i + 1] = ny;
    }
  }
}

/**
 * (C2B) The normals of a lofted part (rings of R vertices, row after row, poles last) taken from
 * a copy of its positions smoothed along each column (x and z only, `passes` passes of a 1-2-1
 * filter). The silhouette is the real one; the shading follows the smoothed form, so the C1 kinks
 * of the loft at its keys (soft horizontal bands across the form) and the hard turn of the
 * shoulder read as one calm surface.
 */
function smoothLoftNormals(geo, range, R, passes = 8) {
  const P = geo.attributes.position.array; const N = geo.attributes.normal.array; const I = geo.index.array;
  const rows = Math.floor(range.count / R);
  if (rows < 3) return;
  const Q = Float32Array.from(P.subarray(3 * range.start, 3 * (range.start + range.count)));
  const tmp = new Float32Array(rows);
  for (let j = 0; j < R; j++) for (const o of [0, 2]) {
    for (let p = 0; p < passes; p++) {
      for (let r = 0; r < rows; r++) tmp[r] = Q[3 * (r * R + j) + o];
      for (let r = 1; r < rows - 1; r++) Q[3 * (r * R + j) + o] = 0.25 * tmp[r - 1] + 0.5 * tmp[r] + 0.25 * tmp[r + 1];
    }
  }
  const acc = new Float32Array(Q.length);
  const lo = range.start; const hi = range.start + range.count;
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]; const b = I[t + 1]; const c = I[t + 2];
    if (a < lo || a >= hi || b < lo || b >= hi || c < lo || c >= hi) continue;
    const ia = 3 * (a - lo); const ib = 3 * (b - lo); const ic = 3 * (c - lo);
    const ux = Q[ib] - Q[ia]; const uy = Q[ib + 1] - Q[ia + 1]; const uz = Q[ib + 2] - Q[ia + 2];
    const vx = Q[ic] - Q[ia]; const vy = Q[ic + 1] - Q[ia + 1]; const vz = Q[ic + 2] - Q[ia + 2];
    const nx = uy * vz - uz * vy; const ny = uz * vx - ux * vz; const nz = ux * vy - uy * vx;
    for (const i of [ia, ib, ic]) { acc[i] += nx; acc[i + 1] += ny; acc[i + 2] += nz; }
  }
  for (let v = 0; v < rows * R; v++) {
    const x = acc[3 * v]; const y = acc[3 * v + 1]; const z = acc[3 * v + 2];
    const l = Math.hypot(x, y, z);
    if (!(l > 0)) continue;
    const g = 3 * (lo + v);
    // keep the side the real normal faces (a cap ring folded over by the smoothing never flips)
    if (x * N[g] + y * N[g + 1] + z * N[g + 2] <= 0) continue;
    N[g] = x / l; N[g + 1] = y / l; N[g + 2] = z / l;
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * (C2B) Where the arm root meets the trunk (above the armpit) the two surfaces cross with a hard
 * turn in shading: within `reach` cm of each other their normals are blended towards the shared
 * mean, so the deltoid reads as one form with the shoulder.
 */
function blendShoulderNormals(geo, ranges, st, reach = 2.2) {
  const P = geo.attributes.position.array; const N = geo.attributes.normal.array;
  const torso = ranges.find((r) => r.name === 'torso'); if (!torso) return;
  // (eased in over the armpit: cut off at one height, the blend ended in a short dark line beside each arm)
  const y0 = st.armpitY - 1 * st.s; const ease = (y) => smooth01((y - y0) / (4 * st.s));
  const cell = reach;
  const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  const grid = new Map();
  for (let i = torso.start; i < torso.start + torso.count; i++) {
    if (P[3 * i + 1] < y0) continue;
    const k = key(Math.floor(P[3 * i] / cell), Math.floor(P[3 * i + 1] / cell), Math.floor(P[3 * i + 2] / cell));
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(i);
  }
  const pairs = [];
  for (const r of ranges) {
    if (r.name !== 'armR' && r.name !== 'armL') continue;
    for (let i = r.start; i < r.start + r.count; i++) {
      const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2];
      if (y < y0) continue;
      let best = reach * reach; let bj = -1;
      const cx = Math.floor(x / cell); const cy = Math.floor(y / cell); const cz = Math.floor(z / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
        const arr = grid.get(key(cx + a, cy + b, cz + c)); if (!arr) continue;
        for (const j of arr) { const d = (P[3 * j] - x) ** 2 + (P[3 * j + 1] - y) ** 2 + (P[3 * j + 2] - z) ** 2; if (d < best) { best = d; bj = j; } }
      }
      if (bj >= 0) pairs.push([i, bj, 1 - Math.sqrt(best) / reach, ease(y)]);
    }
  }
  const out = new Map();
  for (const [i, j, w, e] of pairs) {
    const mx = N[3 * i] + N[3 * j]; const my = N[3 * i + 1] + N[3 * j + 1]; const mz = N[3 * i + 2] + N[3 * j + 2];
    const l = Math.hypot(mx, my, mz); if (!(l > 0.2)) continue;
    const k = 0.85 * w * w * (3 - 2 * w) * e; if (!(k > 1e-4)) continue;
    for (const v of [i, j]) {
      const o = out.get(v) || [0, 0, 0, 0];
      o[0] += mx / l * k; o[1] += my / l * k; o[2] += mz / l * k; o[3] += k;
      out.set(v, o);
    }
  }
  for (const [v, o] of out) {
    const k = Math.min(0.85, o[3]);
    const tx = o[0] / o[3]; const ty = o[1] / o[3]; const tz = o[2] / o[3];
    const x = N[3 * v] * (1 - k) + tx * k; const y = N[3 * v + 1] * (1 - k) + ty * k; const z = N[3 * v + 2] * (1 - k) + tz * k;
    const l = Math.hypot(x, y, z) || 1;
    N[3 * v] = x / l; N[3 * v + 1] = y / l; N[3 * v + 2] = z / l;
  }
  geo.attributes.normal.needsUpdate = true;
}

/**
 * Nearest-point distances from the vertices of one set of parts (those `keep` accepts) to the
 * vertices of another, through a hash of `cell` cm cells; beyond one cell the distance is `cell`.
 */
function nearestDistances(P, from, to, cell = 3, keep = null) {
  const grid = new Map();
  const key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  for (const r of to) for (let i = r.start; i < r.start + r.count; i++) {
    const k = key(Math.floor(P[3 * i] / cell), Math.floor(P[3 * i + 1] / cell), Math.floor(P[3 * i + 2] / cell));
    let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(i);
  }
  const out = new Map();
  for (const r of from) for (let i = r.start; i < r.start + r.count; i++) {
    if (keep && !keep(i)) continue;
    const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2];
    const cx = Math.floor(x / cell); const cy = Math.floor(y / cell); const cz = Math.floor(z / cell);
    let best = cell * cell;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const arr = grid.get(key(cx + a, cy + b, cz + c)); if (!arr) continue;
      for (const j of arr) { const d = (P[3 * j] - x) ** 2 + (P[3 * j + 1] - y) ** 2 + (P[3 * j + 2] - z) ** 2; if (d < best) best = d; }
    }
    out.set(i, Math.sqrt(best));
  }
  return out;
}

/**
 * (C2B, shading.md §3.3) the figure's cavity AO, baked once per body as the `aoShade` attribute
 * in [0.6, 1] (1 = open): the armpits and the inside of the upper arm (torso and arm close to each
 * other below the armpit line), the inner thighs towards the crotch, under the bust and under the
 * jaw (downward-facing surfaces there). The stage multiplies it into the figure's indirect light.
 */
const HEAD_AO_MIN = 0.9;
function figureCavityAO(geo, ranges, st) {
  const P = geo.attributes.position.array; const N = geo.attributes.normal.array;
  const n = P.length / 3;
  const ao = new Float32Array(n).fill(1);
  const part = (name) => ranges.filter((r) => r.name === name);
  const sstep = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mul = (i, v) => { ao[i] *= v; };
  const below = st.armpitY + 1.5 * st.s;
  // torso <-> arms (each side), below the armpit line only (the arm root meets the shoulder above it),
  // coming in over a few cm there: started at one height, the shade drew a dark line beside each arm
  const under = (i, v) => mul(i, 1 - (1 - v) * (1 - sstep(P[3 * i + 1], st.armpitY - 4.5 * st.s, below)));
  const R = 6 * st.s;
  for (const [arm, sign] of [['armR', 1], ['armL', -1]]) {
    const A = part(arm); if (!A.length) continue;
    const dT = nearestDistances(P, part('torso'), A, R, (i) => P[3 * i + 1] < below && P[3 * i] * sign > 4 * st.s);
    for (const [i, d] of dT) under(i, 0.62 + 0.38 * sstep(d, 0.4 * st.s, R));
    const dA = nearestDistances(P, A, part('torso').concat(part(sign > 0 ? 'legR' : 'legL')), R, (i) => P[3 * i + 1] < below);
    for (const [i, d] of dA) under(i, 0.66 + 0.34 * sstep(d, 0.4 * st.s, 5 * st.s));
  }
  // the inner thighs (each leg against the other), fading out down the leg
  const inner = (i) => P[3 * i + 1] > st.kneeY - 10 * st.s && Math.abs(P[3 * i]) < 9 * st.s;
  const RL = 7 * st.s;
  const dL = nearestDistances(P, part('legR'), part('legL'), RL, inner);
  const dR = nearestDistances(P, part('legL'), part('legR'), RL, inner);
  // (what faces forward where the legs meet is open to the light: shaded like the inside it was a dark spot on the bare figure)
  for (const m of [dL, dR]) for (const [i, d] of m) mul(i, 1 - 0.34 * (1 - sstep(d, 0.5 * st.s, RL)) * (1 - 0.85 * sstep(N[3 * i + 2], 0.15, 0.75)));
  // downward-facing surfaces under the bust and under the jaw
  for (const r of part('torso')) for (let i = r.start; i < r.start + r.count; i++) {
    const y = P[3 * i + 1]; const ny = N[3 * i + 1]; const nz = N[3 * i + 2];
    if (y > st.underbustY - 3 * st.s && y < st.bustY + 1 * st.s && nz > 0.2) mul(i, 1 - 0.2 * sstep(-ny, 0.05, 0.5));
  }
  for (const r of part('head')) for (let i = r.start; i < r.start + r.count; i++) {
    const ny = N[3 * i + 1];
    // (CFA) under the jaw only (facing forward): the back of the skull's underside took the same
    // shade and read as a dark hood from behind
    const nz = N[3 * i + 2];
    if (P[3 * i + 1] < st.H - 15 * st.s) mul(i, 1 - 0.28 * sstep(-ny, 0.15, 0.7) * sstep(nz, -0.1, 0.35));
  }
  for (let i = 0; i < n; i++) ao[i] = Math.max(0.6, Math.min(1, ao[i]));
  // (FU1A) the head never darker than HEAD_AO_MIN: the fill lights the jaw (a dark band at the chin read as a hood)
  for (const r of part('head')) for (let i = r.start; i < r.start + r.count; i++) ao[i] = Math.max(HEAD_AO_MIN, ao[i]);
  geo.setAttribute('aoShade', new THREE.BufferAttribute(ao, 1));
  return ao;
}

/**
 * (FU2A) The head's even light (the founder's audit: a dark band under the chin and jaw, a hood at
 * the back of the head, a hard tone step where the head meets the neck): a per-vertex mask
 * `headLift` in [0, 1], 1 on the head and easing in over the top HEAD_LIFT_RAMP_CM of the neck, so
 * the stage can raise the head's lowest diffuse light to the neck's level (preview3d.js
 * figureShader, FIG_HEAD_MIN) without a seam where the mask ends.
 */
const HEAD_LIFT_RAMP_CM = 5;
function figureHeadLift(geo, ranges, st) {
  const P = geo.attributes.position.array; const n = P.length / 3;
  const lift = new Float32Array(n);
  const heads = ranges.filter((r) => r.name === 'head');
  let yMin = Infinity;
  for (const r of heads) for (let i = r.start; i < r.start + r.count; i++) { lift[i] = 1; yMin = Math.min(yMin, P[3 * i + 1]); }
  if (Number.isFinite(yMin)) {
    const ramp = HEAD_LIFT_RAMP_CM * st.s;
    const sstep = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
    for (const r of ranges) {
      if (r.name !== 'torso') continue;
      for (let i = r.start; i < r.start + r.count; i++) { const y = P[3 * i + 1]; if (y > yMin - ramp) lift[i] = Math.max(lift[i], sstep((y - (yMin - ramp)) / ramp)); }
    }
  }
  geo.setAttribute('headLift', new THREE.BufferAttribute(lift, 1));
  return lift;
}

/**
 * Build the mannequin as one indexed BufferGeometry (with vertex normals).
 * The torso vertices come first; geometry.userData.parts lists every part's
 * vertex range, and userData.profile holds the mannequinProfile values.
 */
export function makeMannequin(params = {}) {
  const st = buildStations(params);
  const parts = [];
  const add = (name, part) => parts.push({ name, ...part });

  // the torso runs on up into the neck as one loft (two intersecting meshes
  // left a jagged, hard-shaded edge at the base of the neck)
  const neckUp = st.neck.filter((k) => k.t > st.neckBaseY + 1.5);
  // the trunk starts at the crotch on the thigh tops (no cap: the legs close it)
  const trunkKeys = [...st.torso, ...neckUp];
  const trunkIt = makeInterpolator(trunkKeys);
  add('torso', loftPart(trunkKeys, {
    segments: TORSO_SEGMENTS, step: 1.0, endCap: 1.2, horizontal: true,
    ringAt: (t) => torsoRingXZ(trunkIt, st.blend, t).map(([x, z]) => [x, t, z]),
  }));
  // legs on the trunk's angle map (so their top rings are the trunk's bottom ring); the left
  // leg is the mirror image of the right one, point for point
  // (MP) the leg runs on down into the foot, narrowing into the heel (its rounded end showed
  // at the front of the ankle, over the instep, as a pale torn edge, and overhung the foot at the sides)
  const legKeys = st.params.figure === 'gallery' ? st.leg.filter((k) => k.t >= 0.058 * st.H - 1e-6)
    : heelLegKeys(st);
  const legIt = makeInterpolator(legKeys);
  const legR = loftPart(legKeys, {
    // (gallery: a flat, bevelled cut at the ankle; in heels a rounded end inside the shoe, so the leg is never an open tube)
    segments: LIMB_SEGMENTS, step: 2.2, horizontal: true, startCap: st.params.figure === 'gallery' ? 0.3 : 1.2,
    ringAt: (t) => { const k = legIt.at(t); return LEG_RING_ANGLES.map((ph) => [k.c[0] + k.a * Math.cos(ph), t, k.c[2] + k.b * Math.sin(ph)]); },
  });
  add('legR', legR);
  const legL = { positions: legR.positions.slice(), indices: legR.indices.slice() };
  for (let i = 0; i < legL.positions.length; i += 3) legL.positions[i] = -legL.positions[i];
  for (let i = 0; i < legL.indices.length; i += 3) { const tmp = legL.indices[i + 1]; legL.indices[i + 1] = legL.indices[i + 2]; legL.indices[i + 2] = tmp; }
  add('legL', legL);
  const gallery = st.params.figure === 'gallery';
  // the gallery figure: arms cut at mid-bicep with a flat, softly bevelled cap (a sculpture's
  // section), no hands; the sleeves are still drafted on the full arm (mannequinProfile)
  // (looks round 2: arms cut at mid-bicep read as cap sleeves; the gallery form is armless, its
  // shoulders the torso's own smooth line, as a couture dress form)
  if (!gallery) {
    const armMesh = deltoidKeys(st);
    add('armR', loftPart(armMesh, { segments: LIMB_SEGMENTS, step: 1.3, refU: [1, 0, 0], startCap: 1.2, endCap: 1.1 }));
    add('armL', loftPart(mirrorKeysX(armMesh), { segments: LIMB_SEGMENTS, step: 1.3, refU: [-1, 0, 0], startCap: 1.2, endCap: 1.1 }));
    if (st.thumb) {
      add('thumbR', loftPart(st.thumb, { segments: 20, step: 0.8, refU: [1, 0, 0], startCap: 0.6, endCap: 1.0 }));
      add('thumbL', loftPart(mirrorKeysX(st.thumb), { segments: 20, step: 0.8, refU: [-1, 0, 0], startCap: 0.6, endCap: 1.0 }));
    }
  }
  const head = loftPart(st.head, { segments: TORSO_SEGMENTS, step: 0.8, startCap: 0.8, endCap: 1.6, horizontal: true });
  if (gallery) {
    // the ovoid head lifted a little (5 degrees, chin up): poise, not a dummy's stare
    const py = st.head[0].cy; const pz = st.head[0].cz; const th = (5 * Math.PI) / 180;
    const c = Math.cos(th); const sn = Math.sin(th);
    for (let i = 0; i < head.positions.length; i += 3) {
      const dy = head.positions[i + 1] - py; const dz = head.positions[i + 2] - pz;
      head.positions[i + 1] = py + dy * c + dz * sn; head.positions[i + 2] = pz - dy * sn + dz * c;
    }
  }
  add('head', head);
  const extras = [];
  let liftCm = 0;

  // (round 3) the pump: a shell over the foot in its own material (patent leather), cut low at
  // the instep (a pointed toe box, low sides, a heel counter), so the shoe reads as a pump with
  // a heel and a bare instep, never a bootie; the foot under it stays the form's own surface
  // (MP) the shell wraps the foot's own loft and the leg's end (in the right foot's local space)
  const heels = st.heelCm > 0 && !gallery;
  const footLoft = () => loftPart(st.foot, heels ? { segments: 48, step: 0.6, startCap: 0.9 * st.s, endCap: 0.9 } : { segments: 48, step: 0.7, startCap: 1.3 * st.s, endCap: 1.1 * st.s });
  let pump = null;
  if (heels) {
    const toR = (X, Z) => { const x = X - st.footX; const z = Z + 1.5 * st.s; const c = Math.cos(st.footToeOut); const sn = Math.sin(st.footToeOut); return [x * c - z * sn, x * sn + z * c]; };
    const skin = [];
    const fl = footLoft(); for (let i = 0; i < fl.positions.length; i += 3) skin.push([fl.positions[i], fl.positions[i + 1], fl.positions[i + 2], 1]);
    for (let i = 0; i < legR.positions.length; i += 3) { if (legR.positions[i + 1] > 16 * st.s) continue; const [x, z] = toR(legR.positions[i], legR.positions[i + 2]); skin.push([x, legR.positions[i + 1], z, 0]); }
    for (let y = legKeys[0].t; y < 16 * st.s; y += 0.5) { const k = legIt.at(y); for (let j = 0; j < 96; j++) { const ph = (j / 96) * TAU; const [x, z] = toR(k.c[0] + k.a * Math.cos(ph), k.c[2] + k.b * Math.sin(ph)); skin.push([x, y, z, 0]); } }
    pump = pumpShell(st, skin);
  }
  // Feet: loft in local space, then rotate (toe-out) and place under each ankle.
  for (const side of gallery ? [] : [1, -1]) {
    const f = footLoft();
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
    if (pump) {
      const sp = pump.positions.slice();
      for (let i = 0; i < sp.length; i += 3) {
        const x = side * sp[i]; const z = sp[i + 2]; // (MP) the left shell is the right one mirrored (the legs are)
        sp[i] = x * ca + z * sa + side * st.footX;
        sp[i + 2] = -x * sa + z * ca - 1.5 * st.s;
      }
      const ix = pump.indices.slice();
      if (side < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
      extras.push({ name: side > 0 ? 'pumpR' : 'pumpL', material: 'shoe', positions: sp, indices: ix });
    }
    if (st.heelCm > 0) {
      // a slim heel pin under the heel of the pump, to the floor (drawn in brass, as an extra)
      // (MP) under the tucked-in heel, slimmer (a stiletto, 0.38 / 0.95 -> 0.28 / 0.78 cm)
      // (CU) -2.5 -> -1.9: PW moved the heel's back 0.6 cm in, and the stiletto's top stood out behind the
      // counter as a ledge in a side view; it moves in with it
      const hz = -1.9 * st.s; const hx = 0; // (PN -3.6 -> -3.2: under the slimmer heel; MP -2.5)
      const X = hx * ca + hz * sa + side * st.footX; const Z = -hx * sa + hz * ca - 1.5 * st.s;
      // (PF) its top runs on 1.3 cm up into the heel (1.1 -> 2.4 cm), its taper kept (0.78 cm where it met
      // the sole before): the pin ended just at the sole, and its bevelled top rim showed at a 5 cm crop
      // as a small step where the counter met the stiletto; now the pin simply goes into the shoe
      const yTopPin = 2.4 * st.s; const rTopPin = 0.28 + (0.78 - 0.28) * (st.heelCm + yTopPin) / (st.heelCm + 1.1 * st.s);
      extras.push({ name: side > 0 ? 'heelR' : 'heelL', material: 'shoe', ...postPart([X, -st.heelCm, Z + 0.25], [X, yTopPin, Z - 0.25 * (yTopPin - 1.1 * st.s) / (st.heelCm + 1.1 * st.s)], 0.28, rTopPin, 20) });
    }
  }
  if (st.heelCm > 0) liftCm = st.heelCm;
  if (gallery) {
    // on a polished brass pin under each ankle, to a low round stone plinth; the figure is lifted
    const ankleY = 0.058 * st.H; const lift = 9; const plinthH = 4;
    for (const side of [1, -1]) {
      const k = legIt.at(ankleY);
      const x = side * k.c[0]; const z = k.c[2];
      extras.push({ name: side > 0 ? 'pinR' : 'pinL', material: 'brass', ...postPart([x, plinthH - lift, z], [x, ankleY - 0.1, z], 0.62, 0.62, 18) });
    }
    extras.push({ name: 'plinth', material: 'stone', ...postPart([0, -lift, 1], [0, plinthH - lift, 1], 17, 16.6, 72) });
    liftCm = lift;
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
  if (!gallery) roundShoulderPoints(pos, ranges[0], st);
  // (C4A) the round shoulder line, the same one the capsule tops are laid on (garment-mesh): on the
  // capsule's stage only (params.roundShoulder; the stage passes proofCut()), so every other
  // garment's figure draws as before
  // (SH2) ... and laid onto the shoulder field (one smooth surface: trunk and arm joined, round line)
  let fieldMoved = null;
  if (!gallery && params.roundShoulder) {
    const prof = mannequinProfile(params);
    roundShoulderLine(pos, ranges, prof.shoulderRound);
    fieldMoved = shoulderFieldPoints(pos, ranges, st, prof.shoulderField);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  for (const r of ranges) {
    if (r.name === 'torso') smoothLoftNormals(geo, r, TORSO_SEGMENTS, 10);
    else if (/^(arm|leg)[RL]$/.test(r.name)) smoothLoftNormals(geo, r, LIMB_SEGMENTS, 6);
  }
  smoothPartNormals(geo, ranges, ['torso', 'legR', 'legL', 'armR', 'armL'], 2);
  if (!gallery) blendShoulderNormals(geo, ranges, st);
  if (fieldMoved) {
    // the moved vertices take the field's own normal (both lofts shade as one surface)
    const N = geo.attributes.normal.array;
    for (const [i, n, w] of fieldMoved) {
      const x = N[3 * i] * (1 - w) + n[0] * w; const y = N[3 * i + 1] * (1 - w) + n[1] * w; const z = N[3 * i + 2] * (1 - w) + n[2] * w;
      const l = Math.hypot(x, y, z) || 1; N[3 * i] = x / l; N[3 * i + 1] = y / l; N[3 * i + 2] = z / l;
    }
    geo.attributes.normal.needsUpdate = true;
  }
  weldNormals(geo, ranges, ['torso', 'legR', 'legL'], st.crotchY);
  if (!gallery) blendHipNormals(geo, ranges, st);
  softHandTips(geo, ranges, st.s);
  if (!gallery) footLegNormals(geo, ranges, st);
  figureCavityAO(geo, ranges, st);
  figureHeadLift(geo, ranges, st);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  geo.userData = {
    kind: 'mannequin',
    figure: st.params.figure,
    // the figure stands this far above the floor (a heel or a plinth): draw it lifted
    liftCm,
    // pieces in another material (heel pins and plinth pins in brass, the plinth in stone), in
    // the same body coordinates: { name, material, positions, indices }
    extras,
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
      const [sx, sy] = shapeXY((j / TORSO_SEGMENTS) * TAU, k.n, k.f, k.g, k.L);
      const x = k.c[0] + sx * k.a;
      pts.push([mirror ? -x : x, k.c[2] + sy * k.b]);
    }
    return pts;
  };
  const torsoRing = (y) => torsoRingXZ(torso, st.blend, y);
  const cache = new Map();
  const torsoCache = new Map();
  const sectionAt = (y) => {
    const key = Math.round(y * 100);
    if (cache.has(key)) return cache.get(key);
    let pts = [];
    if (y >= torso.t0 && y <= torso.t1) pts = pts.concat(torsoRing(y));
    if (y >= legR.t0 && y <= legR.t1) pts = pts.concat(ring2D(legR, y), ring2D(legR, y, true));
    const hull = pts.length ? convexHull2D(pts) : [];
    if (cache.size > 4000) cache.clear();
    cache.set(key, hull);
    return hull;
  };
  // ---- limbs (right side; the left is the mirror image in x) ----
  const armIt = makeInterpolator(st.arm);
  const ap = st.armPath;
  const sideSign = (side) => (side === 'left' || side === -1 ? -1 : 1);
  /** Right-leg section at height y: ellipse centre (cx, cz), semi-axes a (x), b (z). */
  const legAt = (y, side = 'right') => {
    const k = legR.at(clamp(y, legR.t0, legR.t1));
    return { cx: k.c[0] * sideSign(side), cz: k.c[2], a: k.a, b: k.b, inRange: y >= legR.t0 && y <= legR.t1 };
  };
  const armFrame = (t) => {
    // the tangent turns smoothly through the elbow (rings must not kink there)
    const w = clamp((t - ap.L1 + 5) / 10, 0, 1);
    const ws = w * w * (3 - 2 * w);
    const T = t < 0 ? ap.d0.map((v) => -v)
      : (() => { const q = ap.d1.map((v, i) => v + (ap.d2[i] - v) * ws); const l = Math.hypot(q[0], q[1], q[2]); return q.map((v) => v / l); })();
    // u: perpendicular to the axis, in the arm's (x, y) plane, pointing up/out
    const ref = [1, 0, 0];
    const dot = ref[0] * T[0] + ref[1] * T[1] + ref[2] * T[2];
    let u = [ref[0] - dot * T[0], ref[1] - dot * T[1], ref[2] - dot * T[2]];
    const l = Math.hypot(u[0], u[1], u[2]) || 1;
    u = u.map((v) => v / l);
    const v = [u[1] * T[2] - u[2] * T[1], u[2] * T[0] - u[0] * T[2], u[0] * T[1] - u[1] * T[0]];
    return { T, u, v };
  };
  /**
   * Arm section at distance t (cm) along the arm from the shoulder joint:
   * centre c, unit tangent T (down the arm), frame u/v, semi-axes a (along u), b (along v).
   * For the left arm, x components are mirrored (u then points out to -x).
   */
  const armAt = (t, side = 'right') => {
    const tc = clamp(t, armIt.t0, armIt.t1);
    const k = armIt.at(tc);
    // centre: the interpolated loft centre (smooth through the elbow, as drawn)
    const c = t < 0 ? ap.shoulder.map((q, i) => q - ap.d0[i] * t) : k.c.slice();
    const fr = armFrame(t);
    const sg = sideSign(side);
    const mx = (vv) => [vv[0] * sg, vv[1], vv[2]];
    // keep a right-handed frame on the mirrored side: v = u x T flips with the mirror
    const u = mx(fr.u); const T = mx(fr.T);
    const v = [u[1] * T[2] - u[2] * T[1], u[2] * T[0] - u[0] * T[2], u[0] * T[1] - u[1] * T[0]];
    return { c: mx(c), T, u, v, a: k.a, b: k.b, inRange: t >= armIt.t0 && t <= armIt.t1 };
  };
  /** Closest arm parameter t to a point (right arm unless x < 0). */
  const armParamOf = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    const proj = (o, d, lo, hi) => {
      const t = clamp((q[0] - o[0]) * d[0] + (q[1] - o[1]) * d[1] + (q[2] - o[2]) * d[2], lo, hi);
      const c = [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];
      return { t, dist: Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) };
    };
    const a = proj(ap.shoulder, ap.d1, 0, ap.L1);
    const b = proj(ap.elbow, ap.d2, 0, armIt.t1 - ap.L1);
    const r = proj(ap.shoulder, ap.d0, 0, -armIt.t0); // the root, above the joint
    if (r.dist < a.dist && r.dist < b.dist) return -r.t;
    return a.dist <= b.dist ? a.t : ap.L1 + b.t;
  };
  const ellipseR = (a, b, ang) => (a * b) / Math.hypot(b * Math.cos(ang), a * Math.sin(ang));
  // ---- feet (lofted heel -> toe along local +z, turned out, under each ankle) ----
  const footIt = makeInterpolator(st.foot);
  const footClear = (p) => {
    let best = Infinity;
    if (p[1] > st.footTopY + 3) return best;
    for (const sd of [1, -1]) {
      const ang = sd * st.footToeOut;
      const ca = Math.cos(ang); const sa = Math.sin(ang);
      const X = p[0] - sd * st.footX; const Z = p[2] + 1.5 * st.s;
      const lx = X * ca - Z * sa; const lz = X * sa + Z * ca;
      const tc = clamp(lz, footIt.t0, footIt.t1);
      const k = footIt.at(tc);
      const dx = lx - k.c[0]; const dy = p[1] - k.c[1];
      const th = Math.atan2(dy, dx);
      const r = 1 / Math.pow(Math.pow(Math.abs(Math.cos(th) / k.a), k.n) + Math.pow(Math.abs(Math.sin(th) / k.b), k.n), 1 / k.n);
      const d = Math.hypot(dx, dy) - r;
      best = Math.min(best, Math.abs(lz - tc) > 0 ? Math.max(d, Math.abs(lz - tc)) : d);
    }
    return best;
  };
  /**
   * Clearance (cm) of point p = [x, y, z] from the mannequin surface: positive
   * outside, negative inside. Uses the torso (with legs merged below the
   * crotch, as a tape measure would), each leg, each arm and each foot; head
   * and neck are ignored. parts: optional subset of ['torso', 'legs', 'arms', 'feet'].
   */
  const clearance = (p, parts = null) => {
    const use = (n) => !parts || parts.includes(n);
    let best = Infinity;
    const [x, y, z] = p;
    if (use('torso') && y >= torso.t0 && y <= torso.t1) {
      // the merged convex hull below the crotch would count the gap between
      // the legs as body: there, use the legs only
      if (y >= st.crotchY - 3 || !use('legs')) {
        const r = rayToPolygon(sectionAt(y), Math.atan2(z, x));
        if (r > 0) best = Math.min(best, Math.hypot(x, z) - r);
      } else {
        const r = rayToPolygon(convexHull2D(torsoRing(y)), Math.atan2(z, x));
        if (r > 0 && y >= torso.t0 + 2.2) best = Math.min(best, Math.hypot(x, z) - r);
      }
    }
    if (use('legs') && y >= legR.t0 && y <= legR.t1) {
      for (const sd of [1, -1]) {
        const k = legAt(y, sd);
        const dx = x - k.cx; const dz = z - k.cz;
        best = Math.min(best, Math.hypot(dx, dz) - ellipseR(k.a, k.b, Math.atan2(dz, dx)));
      }
    }
    if (use('arms')) {
      for (const sd of [1, -1]) {
        if (sd * x < 0) continue;
        const t = armParamOf([x, y, z]);
        if (t < armIt.t0 + 0.5) continue; // the rounded arm root sits inside the torso
        const k = armAt(t, sd);
        const d = [x - k.c[0], y - k.c[1], z - k.c[2]];
        const X = d[0] * k.u[0] + d[1] * k.u[1] + d[2] * k.u[2];
        const Y = d[0] * k.v[0] + d[1] * k.v[1] + d[2] * k.v[2];
        best = Math.min(best, Math.hypot(X, Y) - ellipseR(k.a, k.b, Math.atan2(Y, X)));
      }
    }
    if (use('feet')) best = Math.min(best, footClear(p));
    return best;
  };
  const shoulderPointT = -3 * st.s;
  let shoulderRoundMemo;
  let shoulderFieldMemo;
  // (1A) depth / width of this body's own convex sections at the waist and the hip (a tape's
  // view), averaged: the shape a plain skirt's rings start from. The constant BODY_ASPECT is
  // only the fallback: the waist is rounder than the hip, so a skirt waist drawn on 0.72 had
  // to be pushed out round the front and back and came out 2% too big
  const aspectOf = (y) => {
    const hull = sectionAt(y);
    if (!hull.length) return BODY_ASPECT;
    let minX = Infinity; let maxX = -Infinity; let minZ = Infinity; let maxZ = -Infinity;
    for (const [x, z] of hull) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    return maxX > minX ? (maxZ - minZ) / (maxX - minX) : BODY_ASPECT;
  };
  const bodyAspect = clamp((aspectOf(st.waistY) + aspectOf(st.hipY)) / 2, 0.55, 0.95);

  return {
    waistY: st.waistY,
    hipY: st.hipY,
    kneeY: st.kneeY,
    crotchY: st.crotchY,
    bustY: st.bustY,
    underbustY: st.underbustY,
    armpitY: st.armpitY,
    shoulderY: st.shoulderY,
    neckBaseY: st.neckBaseY,
    /** Top of the instep: trouser hems stop clear above it. */
    footTopY: st.footTopY,
    torsoTopY: torso.t1,
    heightCm: st.H,
    aspect: bodyAspect,
    params: { ...st.params },
    armPath: { ...ap, tStart: armIt.t0, tEnd: armIt.t1 },
    /** Arm parameter of the shoulder point; the sleeve join is 10 cm further down the arm. */
    shoulderPointT,
    sleeveJoinT: shoulderPointT + 10,
    legRange: [legR.t0, legR.t1],
    legAt,
    armAt,
    armParamOf,
    clearance,
    /** (C4A) the round shoulder line (shoulderRoundOf), for the drawn form and the capsule tops */
    get shoulderRound() { if (shoulderRoundMemo === undefined) shoulderRoundMemo = shoulderRoundOf(clearance, st); return shoulderRoundMemo; },
    /** (SH2) the capsule's shoulder field (shoulderFieldOf): the drawn form and the capsule tops share it */
    get shoulderField() {
      if (shoulderFieldMemo === undefined) {
        const tsec = (y) => this.torsoSectionAt(y);
        shoulderFieldMemo = shoulderFieldOf(this.shoulderRound, st, tsec, armAt, armParamOf);
      }
      return shoulderFieldMemo;
    },
    /** Torso-only section (no legs) as a convex polygon [[x, z], ...]. */
    torsoSectionAt: (y) => {
      const key = Math.round(clamp(y, torso.t0, torso.t1) * 100);
      let h = torsoCache.get(key);
      if (!h) {
        h = convexHull2D(torsoRing(key / 100));
        if (torsoCache.size > 4000) torsoCache.clear();
        torsoCache.set(key, h);
      }
      return h;
    },
    sampleGirth(y) {
      const hull = sectionAt(y);
      return hull.length ? polygonPerimeter(hull) : 0;
    },
    radiusAt(y, angle) {
      const hull = sectionAt(y);
      return hull.length ? rayToPolygon(hull, angle) : 0;
    },
    aspectAt: aspectOf,
    sectionAt,
  };
}
