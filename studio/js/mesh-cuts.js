// Cut geometry for designed garments (shape3d.design, design spec v2): hems,
// necklines and collars, slits, cut-outs, armhole cut-ins, princess lines and the
// edge strips that show the reverse face along every cut. Pure module (no DOM, no
// THREE): garment-mesh.js calls it while it builds each module.
//
// Angles. garment-mesh.js measures a ring angle `a` (radians) from +X towards +Z,
// with the body facing +Z: a = PI/2 is centre front, -PI/2 centre back. The design
// spec measures thetaDeg (degrees) from centre front towards the wearer's LEFT, so
// 90 is the wearer's left and 180 centre back. The wearer faces +Z, so her left is
// +X (seen from the front it is on the viewer's right):
//   thetaDeg = 90 - a * 180 / PI        a = (90 - thetaDeg) * PI / 180
// Implicit cut functions return > 0 where cloth is removed (garment-mesh clipPart).

import { hemOffsetCm } from './design-spec.js';

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Design angle (degrees, 0 = CF, 90 = wearer's left) of a mesh angle (radians). */
export function thetaOf(a) { const t = 90 - a / DEG; return ((t % 360) + 360) % 360; }
/** Mesh angle (radians) of a design angle (degrees). */
export function angleOf(thetaDeg) { return (90 - thetaDeg) * DEG; }
/** x sign of a named side: the wearer's left is +X, her right -X. */
export function sideSign(side) { return side === 'left' ? 1 : side === 'right' ? -1 : 0; }
/** Shortest signed angle from b to a (radians). */
export function angDiff(a, b) { const d = a - b; return Math.atan2(Math.sin(d), Math.cos(d)); }

const SLIT_THETA = { cf: 0, left: 90, cb: 180, right: 270, 'left-front': 40, 'right-front': 320 };
/** Design angle of a slit position name. */
export function slitTheta(at) { return num(SLIT_THETA[at], 180); }

// ---------------------------------------------------------------------------
// Hems
// ---------------------------------------------------------------------------

/**
 * A hem round the body: the length below a reference line (the waist for a bodice,
 * the join for a skirt length) at every angle, from the shared hemOffsetCm (design
 * spec 3.4), so pattern and 3D cannot drift. `base` is the nominal length (cm below
 * the reference); `lengthsCm` {cf, left, cb, right}, when the drafter gives them, are
 * the pattern's own lengths: the small differences (a lacing clamp, a floor that the
 * drafter keeps clear) are spread round the body smoothly, so the 3D matches the
 * pattern exactly at CF, CB and both sides.
 * Returns { lenAt(a), offsetAt(a), min, max, minA, maxA, varies }.
 */
export function hemLength({ base = 0, hem = null, asym = null, lengthsCm = null } = {}) {
  const off = (th) => hemOffsetCm(th, hem || {}, asym);
  let A = 0; let B = 0; let C = 0; let D = 0;
  if (isObj(lengthsCm)) {
    const e = (k, th) => (Number.isFinite(lengthsCm[k]) ? lengthsCm[k] - base - off(th) : null);
    const ef = e('cf', 0); const eb = e('cb', 180); const el = e('left', 90); const er = e('right', 270);
    const f = ef ?? 0; const b = eb ?? f; const l = el ?? (f + b) / 2; const r = er ?? l;
    const fb = (f + b) / 2; const lr = (l + r) / 2;
    A = (fb + lr) / 2; D = (fb - lr) / 2; B = (f - b) / 2; C = (l - r) / 2;
  }
  const lenTh = (th) => {
    const t = th * DEG;
    return base + off(th) + A + B * Math.cos(t) + C * Math.sin(t) + D * Math.cos(2 * t);
  };
  let min = Infinity; let max = -Infinity; let minA = 0; let maxA = 0;
  for (let i = 0; i < 360; i += 2) {
    const v = lenTh(i);
    if (v < min) { min = v; minA = angleOf(i); }
    if (v > max) { max = v; maxA = angleOf(i); }
  }
  return {
    lenAt: (a) => lenTh(thetaOf(a)),
    lenTh,
    offsetAt: (a) => off(thetaOf(a)),
    min, max, minA, maxA, varies: max - min > 0.05,
  };
}

// ---------------------------------------------------------------------------
// Necklines (bodice). The neck point (HPS) height is yN; depths are measured down
// from it. Every style is one implicit function of the cloth point.
// ---------------------------------------------------------------------------

const smoothMin = (a, b, k = 1.2) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return lerp(b, a, h) - k * h * (1 - h); };

/**
 * Neckline of a designed bodice.
 * nd: shape3d.design.neck {style, frontDepthCm, backDepthCm, widthCm, heightCm, curve,
 * bareSide, dropSide}; asym: shape3d.design.asym; drafted: {depthCm, widthCm} the
 * drafter's own neckline (from the HPS), when it gives them.
 * Returns { f(x, y, z), kind, D, Db, half, yN, collar: {style, heightCm} | null,
 * topEdge: 'neck' | 'strapless' | 'halter' | 'one-shoulder', bareSide }.
 */
export function designNeck(fit, nd = {}, asym = {}, drafted = {}) {
  const s = fit.s;
  const style = nd.style || 'square';
  const yN = fit.neckBaseY - 0.6 * s;
  const neckR = 6.6 * s;
  const frontDrop = 6.5 * s; // a round neck at the neck base sits this far below the HPS at CF
  const Dfd = num(nd.frontDepthCm, 8);
  // depth from the HPS: the drafted neckline when the drafter gives it, else the base neck drop + the design depth
  let D = num(drafted.depthCm, NaN);
  if (!Number.isFinite(D)) D = frontDrop + Dfd;
  if (style === 'funnel' || style === 'stand') D = Math.min(D, frontDrop + Dfd + 0.5);
  D = clamp(D, 1, 40);
  let half = num(drafted.widthCm, NaN) / 2;
  if (!Number.isFinite(half)) half = neckR + num(nd.widthCm, 8) * 0.25;
  half = clamp(half, neckR + 0.8, 18);
  const Db = clamp(num(nd.backDepthCm, 3) + 1.5 * s, 0.8, 30);
  const curve = clamp(num(nd.curve, 0), -1, 1);
  // one-sided neck drop
  const dropS = sideSign(nd.dropSide || null);
  const dropCm = dropS ? num(asym && asym.neckDropCm, 0) : 0;
  const drop = (x) => (dropS ? dropCm * smooth01(0.5 + (dropS * x) / (2 * half)) : 0);
  const frontDepth = (u) => {
    switch (style) {
      case 'boat': return D * (1 - u * u) * (1 + 0.3 * curve * (1 - u));
      case 'v': case 'plunge': return D * Math.pow(Math.max(0, 1 - u), Math.pow(2, -curve));
      case 'sweetheart': {
        // as the pattern is drawn (garments/bodice.js sweetheart): lowest in a V at the centre front, a
        // rounded lobe over each bust, then up to the neck point. (It was drawn the other way up, with
        // a spike of cloth in the middle.)
        const lobe = D * 0.58; const t = (Math.hypot(u, 0.03) - 0.03) / 0.55;
        if (t < 1) return lobe + (D - lobe) * Math.pow(1 - t, 1.8 + 0.4 * curve);
        return lobe * Math.sqrt(Math.max(0, 1 - ((u - 0.55) / 0.45) ** 2));
      }
      default: return D * Math.sqrt(Math.max(0, 1 - u * u)); // crew, high, keyhole, funnel, stand
    }
  };
  const backDepth = (u) => Db * Math.sqrt(Math.max(0, 1 - u * u));
  // the round / V / boat family
  const base = (x, y, z) => {
    const ax = Math.abs(x);
    const front = z > 0;
    if (style === 'square' && front) {
      const bottom = yN - D - drop(x) - 2.2 * curve * (1 - Math.min(1, (ax / half) ** 2));
      return smoothMin(half - ax, y - bottom, 1.0);
    }
    if (ax >= half) return -1 - (ax - half);
    const u = ax / half;
    return y - (yN - (front ? frontDepth(u) : backDepth(u)) - drop(x));
  };
  let f = base;
  let topEdge = 'neck';
  let halterRing = null;
  let bareSide = nd.bareSide || null;
  if (style === 'keyhole') {
    const yc = yN - D - 4.5 * s;
    f = (x, y, z) => {
      const nf = base(x, y, z);
      if (z <= 0) return nf;
      const e = 1 - ((x / (2.6 * s)) ** 2 + ((y - yc) / (4.6 * s)) ** 2);
      return Math.max(nf, e);
    };
  }
  if (style === 'strapless') {
    topEdge = 'strapless';
    const yF = fit.bustY + 5.5 * s; const yB = fit.bustY + 2 * s;
    // curve above 0: a sweetheart top edge (founder check 3: "straight across with peaks over
    // each bust"): the edge rises into a peak over each bust and dips to a point at CF; it fades
    // out towards the side seams so the back stays straight across. Curve 0 or below: as before.
    const peakX = 8.5 * s; const peakUp = 3.2 * curve * s; const dipDown = 4.5 * curve * s;
    const sweet = curve > 0
      // the peaks sharpen with the curve: rounded lobes at 0.5, pointed tips at 1
      ? (x, z) => clamp(z / 5, 0, 1) * (peakUp * Math.exp(-((Math.abs(Math.abs(x) - peakX) / (4.2 * s)) ** (2 - curve))) - dipDown * Math.exp(-(x * x) / (2 * (1.9 * s) ** 2)))
      : (x) => -1.2 * curve * Math.exp(-(x * x) / (16 * s * s));
    f = (x, y, z) => {
      const ye = z > 0 ? yF + sweet(x, z) : lerp(yF, yB, clamp(-z / 6, 0, 1));
      return y - ye - (dropS ? -drop(x) : 0);
    };
  } else if (style === 'halter' && curve >= 0.5) {
    // a HIGH halter (curve 0.5 and over): the front panel rises from the bust into a mock neck
    // band that is part of the top (no ring, no separate choker); the armholes sweep from the
    // band down round the sides into a low, open back that keeps one slim band at the bra line;
    // a keyhole opens at centre front
    topEdge = 'halter';
    const y0 = fit.bustY + 1.5 * s;
    const bandW = 3.6 * s; const bandY = fit.neckBaseY - 1.8 * s + bandW / 2; // laps the panel's top (round 2: lower, so no skin shows between them)
    const yTop = fit.neckBaseY - 0.2 * s; // the panel runs on into the band
    const fullHalf = 11.5 * s; const tipHalf = 4.6 * s;
    const yB = fit.bustY - lerp(4, 9, clamp(num(nd.backDepthCm, 16) / 24, 0, 1)) * s;
    const yKey = fit.bustY + 6.5 * s;
    halterRing = { y: yTop, r: 0, bandY, bandW, high: true, off: 0.8 };
    f = (x, y, z) => {
      const t = clamp((y - y0) / Math.max(1, yTop - y0), 0, 1);
      // a concave sweep: wide over the bust, quickly in, then straight up to the band
      const halfW = lerp(fullHalf, tipHalf, 1 - Math.pow(1 - t, 2.2));
      let fPanel = y > yTop ? y - yTop : Math.abs(x) - halfW;
      fPanel += Math.max(0, 2 - z) * 1.5; // the panel is the front only
      // the band round the body: its top falls from the panel's foot at the front to the bra line at the back
      const eSide = lerp(yB, y0, smooth01((z + 5) / 12));
      let fv = smoothMin(fPanel, y - eSide, 3.5);
      if (z > 0) fv = Math.max(fv, 1 - ((x / (2.5 * s)) ** 2 + ((y - yKey) / (4.5 * s)) ** 2));
      return fv;
    };
  } else if (style === 'halter') {
    topEdge = 'halter';
    // a front panel narrowing from the bust to a tip at the base of the neck, held by a ring to a
    // slim band round the neck; bare shoulders and an open back
    const y0 = fit.bustY + 3 * s; const fullHalf = 12.5 * s;
    const yB = fit.bustY - lerp(2, 8, clamp(num(nd.backDepthCm, 16) / 24, 0, 1)) * s;
    // the neck band sits round the neck just above its base (a strap: garment-mesh draws it);
    // the panel's tip stops a ring's width below it
    const bandY = fit.neckBaseY + 1.4 * s; const bandW = 1.6 * s;
    const rR = 1.3 * s;
    const ringY = bandY - bandW / 2 - rR * 0.9;
    const yRing = ringY - rR * 0.85;
    const tipHalf = 1.3 * s;
    halterRing = { y: ringY, r: rR, bandY, bandW };
    f = (x, y, z) => {
      const t = clamp((y - y0) / Math.max(1, yRing - y0), 0, 1);
      const halfW = lerp(fullHalf, tipHalf, Math.pow(t, 0.8));
      const fFront = y < y0 ? -1 : y > yRing ? y - yRing : Math.abs(x) - halfW;
      const w = clamp((z + 3) / 6, 0, 1); // 0 at the back, 1 at the front
      return lerp(y - yB, fFront, w);
    };
  } else if (asym && asym.strapless && sideSign(asym.side)) {
    // one shoulder: the named side is bare; a diagonal edge falls from the neck on the
    // covered side to under the bare arm
    topEdge = 'one-shoulder';
    bareSide = asym.side;
    const sx = sideSign(asym.side);
    // (2A) one clean diagonal from the covered shoulder, at the side of the neck, down to under
    // the bare arm: no round neck under it (the dip and rise of a round neck where it met the
    // diagonal read as a bump in the line). The strap is the cloth outside the neck on the
    // covered shoulder; the diagonal is cut on a gentle curve, monotone all the way down.
    const xL = -half; const yL = yN - 0.4;
    const xR = 17 * s; const yR = fit.bustY + 2.5 * s;
    const bow = Math.min(1.4 * (1 + curve), 0.3 * (yL - yR));
    f = (x, y, z) => {
      const X = sx * x;
      if (X < xL) return -1 - (xL - X); // the covered shoulder: the strap
      const k = clamp((X - xL) / (xR - xL), 0, 1);
      // (round 2: the back drops in smoothly round the side, not as a 1.5 cm step at z = 0)
      const ye = lerp(yL, yR, k) - bow * Math.sin(Math.PI * k) - 1.5 * k * smooth01(-z / 4);
      // the back of the covered side: a shallow back neck between the strap and CB
      const back = z < 0 && Math.abs(x) < half ? y - (yN - backDepth(Math.abs(x) / half) - drop(x)) : -Infinity;
      return Math.max(y - ye, back);
    };
  }
  const collar = style === 'funnel' || style === 'stand' ? { style, heightCm: clamp(num(nd.heightCm, 5), 2, 10) } : null;
  return { f, kind: style, D, Db, half, yN, collar, topEdge, bareSide, ...(halterRing ? { ring: halterRing } : {}) };
}

// ---------------------------------------------------------------------------
// Cut-outs (bodice): ellipses on the cloth surface, measured as arc length round
// the body and height. sizeCm is the long axis.
// ---------------------------------------------------------------------------

/** Cut-out holes: f(x, y, z) > 0 inside any hole. Also returns each hole's centre. */
export function cutoutFn(cutouts, fit) {
  const s = fit.s;
  const holes = [];
  for (const c of Array.isArray(cutouts) ? cutouts : []) {
    const size = clamp(num(c && c.sizeCm, 8), 3, 12);
    switch (c && c.at) {
      case 'waist-pair':
        for (const sg of [1, -1]) holes.push({ a: Math.PI / 2 - sg * 0.66, y: fit.waistY + 1.5 * s, A: size * 0.55, B: size * 0.36, rot: sg * 0.35 });
        break;
      case 'underbust':
        holes.push({ a: Math.PI / 2, y: fit.bustY - 7.5 * s, A: size * 0.85, B: size * 0.22, rot: 0 });
        break;
      case 'back':
        holes.push({ a: -Math.PI / 2, y: fit.bustY - 1, A: size * 0.42, B: size * 0.62, rot: 0 });
        break;
      default: // slash: a diagonal slash across the front, above the bust
        holes.push({ a: Math.PI / 2 - 0.22, y: fit.bustY + 3.5 * s, A: size * 0.95, B: size * 0.17, rot: 0.42 });
    }
  }
  const f = (x, y, z) => {
    if (!holes.length) return -1;
    let best = -1;
    const R = Math.hypot(x, z) || 1;
    const a = Math.atan2(z, x);
    for (const h of holes) {
      const sArc = angDiff(a, h.a) * R; const v = y - h.y;
      const cr = Math.cos(h.rot); const sr = Math.sin(h.rot);
      const p = (sArc * cr + v * sr) / h.A; const q = (-sArc * sr + v * cr) / h.B;
      best = Math.max(best, 1 - p * p - q * q);
    }
    return best;
  };
  return { f, holes };
}

// ---------------------------------------------------------------------------
// Slits: vertical openings rising from a hem. hemYAt(a) gives the hem height there.
// ---------------------------------------------------------------------------

/**
 * Slits: f(x, y, z) > 0 inside an opening. slits: [{thetaDeg | at, heightCm}];
 * openCm: how far each slit stands open at the hem (a V that closes at its top);
 * cx, cz: the axis the slit is measured round (a leg's own centre, or the body).
 */
export function slitFn(slits, hemYAt, { openCm = 5, cx = 0, cz = 0, axisAngle = null } = {}) {
  const list = (Array.isArray(slits) ? slits : []).map((sl) => {
    const th = Number.isFinite(sl && sl.thetaDeg) ? sl.thetaDeg : slitTheta(sl && sl.at);
    return { a: axisAngle ? axisAngle(th) : angleOf(th), h: Math.max(1, num(sl && sl.heightCm, 18)), open: num(sl && sl.openCm, openCm) };
  });
  const f = (x, y, z) => {
    if (!list.length) return -1;
    let best = -1;
    const dx = x - cx; const dz = z - cz;
    const R = Math.hypot(dx, dz) || 1;
    const a = Math.atan2(dz, dx);
    for (const sl of list) {
      const top = hemYAt(sl.a) + sl.h;
      if (y > top + 1) continue;
      const t = clamp((top - y) / sl.h, 0, 1);
      const half = 0.12 + (sl.open / 2) * Math.pow(t, 0.85);
      best = Math.max(best, half - Math.abs(angDiff(a, sl.a)) * R);
    }
    return best;
  };
  return { f, list };
}

// ---------------------------------------------------------------------------
// Princess lines: through the bust point in front and the shoulder blade behind.
// ---------------------------------------------------------------------------

/** |x| of the princess seam at height y, front or back. */
export function princessX(fit, y, front = true) {
  const s = fit.s;
  const xTop = (front ? 7.6 : 7.8) * s; // mid-shoulder
  const xMid = (front ? 9.3 : 8.6) * s; // bust point / shoulder blade
  const xLow = (front ? 7.6 : 7.4) * s; // at the waist and below
  const yTop = fit.shoulderY - 0.5;
  const yMid = front ? fit.bustY : fit.bustY + 3 * s;
  if (y >= yMid) return lerp(xMid, xTop, smooth01((y - yMid) / Math.max(1, yTop - yMid)));
  if (y >= fit.waistY) return lerp(xLow, xMid, smooth01((y - fit.waistY) / Math.max(1, yMid - fit.waistY)));
  return xLow + 0.08 * (fit.waistY - y); // below the waist the panel opens a little over the hip
}

// ---------------------------------------------------------------------------
// Edge strips: a narrow turned-back facing along every cut edge of a clipped part,
// wound inwards so the module's inner-face material draws it (the reverse face shows
// at the edge, and the edge gains a visible thickness).
// part: { positions, normals, indices, cut: Uint8Array (1 = vertex on the cut),
// weights?, vfield? }. Returns a part (or null when there is no cut edge).
// ---------------------------------------------------------------------------

const SLIVER_CM = 0.3;
/** Each edge vertex's way into the cloth, evened with its neighbours along the edge (no single one turns the fold over). */
function evenInward(inward, edges, passes = 3) {
  for (let i = 0; i < passes; i++) {
    const sum = new Map(); for (const [v, d] of inward) sum.set(v, d.slice());
    for (const [a, b] of edges) {
      const A = inward.get(a); const B = inward.get(b); const p = sum.get(a); const q = sum.get(b);
      for (let o = 0; o < 3; o++) { p[o] += 0.5 * B[o]; q[o] += 0.5 * A[o]; }
    }
    for (const [v, d] of sum) inward.set(v, d);
  }
}
const ROLL_FLAT = 0.2; // a rolled edge's height over the cloth, as a share of its width
export function edgeStrip(part, { width = 0.3, lift = 0.2, lip = 0.3, keep = null, outer = false, roll = 0, flush = null } = {}) {
  if (!part || !part.cut || !part.indices || !part.indices.length) return null;
  const P = part.positions; const N = part.normals; const I = part.indices; const cut = part.cut;
  const useCount = new Map();
  const key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a);
  for (let q = 0; q < I.length; q += 3) {
    for (let e = 0; e < 3; e++) {
      const a = I[q + e]; const b = I[q + ((e + 1) % 3)];
      const k = key(a, b);
      useCount.set(k, (useCount.get(k) || 0) + 1);
    }
  }
  const inward = new Map(); // vertex -> [x, y, z]
  const edges = [];
  for (let q = 0; q < I.length; q += 3) {
    for (let e = 0; e < 3; e++) {
      const a = I[q + e]; const b = I[q + ((e + 1) % 3)]; const c = I[q + ((e + 2) % 3)];
      if (!cut[a] || !cut[b] || useCount.get(key(a, b)) !== 1) continue;
      if (keep && !keep(P[3 * a], P[3 * a + 1], P[3 * a + 2])) continue;
      const ex = P[3 * b] - P[3 * a]; const ey = P[3 * b + 1] - P[3 * a + 1]; const ez = P[3 * b + 2] - P[3 * a + 2];
      const el = Math.hypot(ex, ey, ez);
      if (el < 1e-5) continue;
      const cx = P[3 * c] - P[3 * a]; const cy = P[3 * c + 1] - P[3 * a + 1]; const cz = P[3 * c + 2] - P[3 * a + 2];
      const t = (cx * ex + cy * ey + cz * ez) / (el * el);
      let ix = cx - t * ex; let iy = cy - t * ey; let iz = cz - t * ez;
      const il = Math.hypot(ix, iy, iz) || 1;
      ix /= il; iy /= il; iz /= il;
      for (const v of [a, b]) {
        const w = inward.get(v) || [0, 0, 0];
        // (by the triangle's size: a sliver at the edge, which smoothing the edge can turn over, hardly counts)
        const k = el * Math.min(il, SLIVER_CM);
        w[0] += ix * k; w[1] += iy * k; w[2] += iz * k;
        inward.set(v, w);
      }
      edges.push([a, b]);
    }
  }
  if (!edges.length) return null;
  evenInward(inward, edges);
  const pos = []; const nrm = []; const uv = []; const wt = []; const idx = [];
  const map = new Map();
  const W = part.weights || null;
  const U = part.uvs || null;
  const vert = (v) => {
    let m = map.get(v);
    if (m !== undefined) return m;
    const p = [P[3 * v], P[3 * v + 1], P[3 * v + 2]];
    let n = [N[3 * v], N[3 * v + 1], N[3 * v + 2]];
    const nl = Math.hypot(n[0], n[1], n[2]) || 1;
    n = [n[0] / nl, n[1] / nl, n[2] / nl];
    let d = inward.get(v) || [0, -1, 0];
    // keep the inward direction in the cloth's tangent plane
    const dn = d[0] * n[0] + d[1] * n[1] + d[2] * n[2];
    d = [d[0] - dn * n[0], d[1] - dn * n[1], d[2] - dn * n[2]];
    const dl = Math.hypot(d[0], d[1], d[2]) || 1;
    d = [d[0] / dl, d[1] / dl, d[2] / dl];
    m = pos.length / 3;
    // three rows: the lip below the edge (thickness), the edge, the facing's inner edge
    // (round 3, roll > 0: a rolled edge, a half-round bead of radius `roll` whose outer extent is
    // the cut edge, melting back into the cloth: the edge reads as a finished, turned garment edge)
    let rows; let rn = null;
    if (roll > 0) {
      const c = [p[0] + d[0] * roll, p[1] + d[1] * roll, p[2] + d[2] * roll];
      // (1B: the bead starts on the inside of the cloth a little in, as it ends on the outside,
      // so it is a closed roll: through the open slot under it the inside of the bead showed, in
      // the reverse face's colour, as dark specks along a strapless or one-shoulder edge)
      // (0.05 cm in, not 0.02: over a curve the cloth's own facets dip that far, and the bead's inside came through
      // the outside as a row of dark dashes along the neckline)
      rows = [[0, 1, 2].map((o) => p[o] + d[o] * roll * 2.6 - n[o] * 0.05)];
      rn = [[-n[0], -n[1], -n[2]]];
      for (let q = 0; q <= 6; q++) {
        const ph = -Math.PI / 2 + (q / 6) * Math.PI; // under the cloth -> the edge -> over it
        const co = Math.cos(ph); const si = Math.sin(ph);
        // the outside lies nearly flat on the cloth (a pressed, turned edge): its crown stood 0.18 cm
        // proud and read as a cord round every hem and neckline
        const f = si > 0 ? ROLL_FLAT : 1; const r = roll;
        rows.push([c[0] - d[0] * r * co + n[0] * r * f * si, c[1] - d[1] * r * co + n[1] * r * f * si, c[2] - d[2] * r * co + n[2] * r * f * si]);
        const l = Math.hypot(co * f, si) || 1;
        rn.push([(-d[0] * co * f + n[0] * si) / l, (-d[1] * co * f + n[1] * si) / l, (-d[2] * co * f + n[2] * si) / l]);
      }
      // ... and back down onto the cloth a little further in
      rows.push([p[0] + d[0] * roll * 2.6 + n[0] * 0.02, p[1] + d[1] * roll * 2.6 + n[1] * 0.02, p[2] + d[2] * roll * 2.6 + n[2] * 0.02]);
      rn.push([n[0], n[1], n[2]]);
      // flush: nothing lies on the outside, the cloth itself runs to the edge and turns under there
      if (flush && flush(p[0], p[1], p[2])) {
        for (let q = 5; q < rows.length; q++) rows[q] = p.slice();
        rows[0] = [0, 1, 2].map((o) => p[o] + d[o] * roll * 2 - n[o] * 0.35); // well inside, so it never shows through
      }
    } else rows = [
      [p[0] - n[0] * lip, p[1] - n[1] * lip, p[2] - n[2] * lip],
      [p[0] + n[0] * lift, p[1] + n[1] * lift, p[2] + n[2] * lift],
      [p[0] + d[0] * width + n[0] * lift * 0.6, p[1] + d[1] * width + n[1] * lift * 0.6, p[2] + d[2] * width + n[2] * lift * 0.6],
    ];
    const u0 = U ? U[2 * v] : 0; const v0 = U ? U[2 * v + 1] : 0;
    rows.forEach((r, k) => {
      pos.push(r[0], r[1], r[2]);
      // inward normals: the inner-face material lights it as seen from outside
      const nn = rn ? [-rn[k][0], -rn[k][1], -rn[k][2]] : k === 0 ? [d[0], d[1], d[2]] : [-n[0], -n[1], -n[2]];
      nrm.push(nn[0], nn[1], nn[2]);
      uv.push(u0, v0 + (k - 1) * 0.4);
      wt.push(W ? W[v] : 0);
    });
    map.set(v, m);
    return m;
  };
  const nRows = roll > 0 ? 9 : 3;
  for (const [a, b] of edges) {
    const A = vert(a); const B = vert(b);
    // quads between rows k and k + 1 of A and B; wound so that their front faces point
    // into the cloth (the side seen from outside is a back face: the inner face draws it)
    for (let k = 0; k < nRows - 1; k++) {
      const a0 = A + k; const a1 = A + k + 1; const b0 = B + k; const b1 = B + k + 1;
      // orientation test against the inward direction
      const pa = [pos[3 * a0], pos[3 * a0 + 1], pos[3 * a0 + 2]];
      const pb = [pos[3 * b0], pos[3 * b0 + 1], pos[3 * b0 + 2]];
      const pc = [pos[3 * a1], pos[3 * a1 + 1], pos[3 * a1 + 2]];
      const u1 = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
      const u2 = [pc[0] - pa[0], pc[1] - pa[1], pc[2] - pa[2]];
      const fn = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]];
      // (round 2: the lip wall, k = 0, lies along the cloth normal: test it against its own row's
      // normal, else its winding flipped at random and the edge drew as a dashed dark line)
      // (1B: a rolled edge turns its normal round the bead, so each quad is tested against the
      // mean of its own four normals; one corner's normal flipped the quads of the crown at random
      // and the reverse face showed through as dark specks along the edge)
      const wv = k === 0 ? a0 : a1;
      const want = roll > 0
        ? [0, 1, 2].map((o) => nrm[3 * a0 + o] + nrm[3 * a1 + o] + nrm[3 * b0 + o] + nrm[3 * b1 + o])
        : [nrm[3 * wv], nrm[3 * wv + 1], nrm[3 * wv + 2]];
      if (fn[0] * want[0] + fn[1] * want[1] + fn[2] * want[2] >= 0) idx.push(a0, b0, a1, b0, b1, a1);
      else idx.push(a0, a1, b0, b0, a1, b1);
    }
  }
  return {
    positions: new Float32Array(pos), normals: new Float32Array(nrm), uvs: new Float32Array(uv),
    indices: idx, weights: new Float32Array(wt), grid: null, field: part.field || null, hidden: null,
    vfield: part.vfield || null, motionTri: !!part.motionTri, edge: true,
    // outer: the turned edge shows the outer face's cloth (a rolled self edge, luxe display), not
    // the reverse (a dark reverse read as a drawn outline round every edge)
    ...(outer ? { faceSwap: new Float32Array(pos.length / 3).fill(1) } : {}),
  };
}

// ---------------------------------------------------------------------------
// Drape (piece.drape): how the cloth holds or falls. Numbers the builders use.
// ---------------------------------------------------------------------------

/**
 * crisp: smooth rings that stand off the body (no folds, an even ellipse);
 * fluid: hangs closer, soft folds take up the cloth, swings more.
 */
export function drapeOf(d) {
  switch (d) {
    case 'crisp': return { name: 'crisp', blend: 0.45, absorb: 0, folds: 0, keep: 1, sag: 0.35, motion: 0.7, dip: 0 };
    case 'fluid': return { name: 'fluid', blend: -0.1, absorb: 0.55, folds: 9, keep: 0.42, sag: 1.5, motion: 1.45, dip: 1.6 };
    default: return { name: 'medium', blend: 0, absorb: 0.2, folds: 0, keep: 0.8, sag: 1, motion: 1, dip: 1 };
  }
}

/** Design fold profile for a sleeve or skirt: {count, absorb, style, type}. */
export function designFolds(folds, drape, fallback) {
  const dr = drapeOf(drape);
  const k = dr.name === 'crisp' ? 0.6 : dr.name === 'fluid' ? 1.35 : 1;
  switch (folds) {
    case 'smooth': return dr.name === 'fluid' ? { count: 7, absorb: 0.22, style: 'skirt', type: 'flare' } : { count: 0, absorb: 0, style: 'skirt', type: 'none' };
    case 'flared': return { count: dr.name === 'crisp' ? 6 : 8, absorb: 0.3 * k, style: 'skirt', type: 'flare' };
    case 'gathered': return { count: 13, absorb: 0.45 * k, style: 'gather', type: 'gather' };
    case 'pleated': return { count: 10, absorb: 0.38 * k, style: 'box', type: 'flare' };
    default: return fallback || { count: 0, absorb: 0, style: 'skirt', type: 'none' };
  }
}

export const MESH_CUTS = Object.freeze({ TAU, DEG, SLIT_THETA });
