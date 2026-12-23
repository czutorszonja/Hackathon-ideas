// Skirt geometry (open tube + waistband) fitted to a body, and a cheap CPU
// sway / walk deformation. Pure module (no DOM) so it can be tested in Node.
//
// Conventions: centimetres, Y up, body centred on x = z = 0, facing +Z.
// Angles are measured in the XZ plane from +X towards +Z; the centre-back
// seam (where the texture wraps) sits at angle -PI/2.
//
// Vertex layout (see geometry.userData):
//   skirt grid:  rows (waist -> hem) x (cols + 1) vertices, row-major; the
//                last column duplicates the first (seam) so UVs can wrap.
//   waistband:   bandRows (closed profile loop) x (cols + 1) vertices.

import * as THREE from '../vendor/three/three.module.js';

const TAU = Math.PI * 2;
const SEAM_ANGLE = -Math.PI / 2;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };

/** Perimeter of the polygon (cos t, aspect sin t) sampled with `n` points. */
function ellipseUnitPerimeter(aspect, n) {
  let p = 0;
  let px = 1;
  let pz = 0;
  for (let j = 1; j <= n; j++) {
    const t = (j / n) * TAU;
    const x = Math.cos(t);
    const z = aspect * Math.sin(t);
    p += Math.hypot(x - px, z - pz);
    px = x; pz = z;
  }
  return p;
}

/** Mean distance from the centre of an ellipse with semi-axes (1, aspect). */
function ellipseUnitMeanRadius(aspect) {
  let s = 0;
  const n = 64;
  for (let j = 0; j < n; j++) {
    const t = (j / n) * TAU;
    s += Math.hypot(Math.cos(t), aspect * Math.sin(t));
  }
  return s / n;
}

function normalizeGarment(g = {}) {
  const silhouette = ['straight', 'a-line', 'flared'].includes(g.silhouette) ? g.silhouette : 'a-line';
  const waist = clamp(Number(g.waistCircumference) || 72, 40, 200);
  const hip = Math.max(clamp(Number(g.hipCircumference) || 100, 50, 260), waist);
  const length = clamp(Number(g.length) || 60, 15, 150);
  const hipDepth = clamp(Number(g.hipDepth) || 20, 6, length * 0.8);
  let hem = Number(g.hemCircumference) || hip;
  if (silhouette === 'straight') hem = hip; // a straight skirt hangs straight from the hip
  else if (silhouette === 'a-line') hem = clamp(hem, hip, hip * 4);
  else hem = clamp(hem, hip * 1.25, hip * 8);
  return { silhouette, waist, hip, hem, length, hipDepth };
}

/** Smooth start for the hip -> hem transition: zero slope at the hip line. */
function easeFromHip(s, s0 = 0.22) {
  const k = 1 - s0 / 2;
  return s < s0 ? (s * s) / (2 * s0) / k : (s - s0 / 2) / k;
}

/** Fold profile: broad rounded outward crests, tighter inward pinches. */
function foldWave(theta, k) {
  const x = k * (theta - Math.PI / 2); // a crest at centre front
  const m = 1 + 0.22 * Math.sin(2 * theta + 0.7) + 0.12 * Math.sin(5 * theta + 2.1);
  return m * (Math.cos(x) - 0.18 * Math.cos(2 * x));
}

/**
 * Normals for a (rows x cols+1) grid whose last column duplicates the first.
 * Rows wrap when `wrapRows` (a closed profile, e.g. the waistband).
 */
export function computeGridNormals(pos, nrm, startVertex, rows, cols, wrapRows = false) {
  const C1 = cols + 1;
  const P = (i, j, o) => pos[(startVertex + i * C1 + j) * 3 + o];
  for (let i = 0; i < rows; i++) {
    const ip = i === 0 ? (wrapRows ? rows - 1 : 0) : i - 1;
    const inx = i === rows - 1 ? (wrapRows ? 0 : i) : i + 1;
    for (let j = 0; j <= cols; j++) {
      const jp = j === 0 ? cols - 1 : j - 1;
      const jn = j === cols ? 1 : j + 1;
      const ax = P(i, jn, 0) - P(i, jp, 0);
      const ay = P(i, jn, 1) - P(i, jp, 1);
      const az = P(i, jn, 2) - P(i, jp, 2);
      const bx = P(inx, j, 0) - P(ip, j, 0);
      const by = P(inx, j, 1) - P(ip, j, 1);
      const bz = P(inx, j, 2) - P(ip, j, 2);
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1;
      nx /= l; ny /= l; nz /= l;
      const o = (startVertex + i * C1 + j) * 3;
      nrm[o] = nx; nrm[o + 1] = ny; nrm[o + 2] = nz;
    }
  }
}

/**
 * Build the skirt.
 * @param garmentShape { waistCircumference, hipCircumference, hipDepth,
 *   hemCircumference, length, silhouette } (finished garment, cm)
 * @param bodyFit { waistY, aspect, radiusAt?(y, angle), sampleGirth?(y) }
 */
export function makeSkirtGeometry(garmentShape = {}, bodyFit = {}) {
  const g = normalizeGarment(garmentShape);
  const waistY = Number.isFinite(bodyFit.waistY) ? bodyFit.waistY : 104;
  const aspect = clamp(Number(bodyFit.aspect) || 0.75, 0.45, 1);
  const radiusAt = typeof bodyFit.radiusAt === 'function' ? bodyFit.radiusAt : null;
  const sampleGirth = typeof bodyFit.sampleGirth === 'function' ? bodyFit.sampleGirth : null;
  const hipY = waistY - g.hipDepth;
  const flare = g.hem / g.hip;
  const isFlared = g.silhouette === 'flared';
  const isALine = g.silhouette === 'a-line';

  const cols = isFlared ? 176 : isALine ? 128 : 96;
  const rowsTop = Math.max(8, Math.round(g.hipDepth / 1.1));
  const rowsBot = Math.max(12, Math.round((g.length - g.hipDepth) / 1.1));
  const rows = rowsTop + rowsBot + 1;

  // Fold parameters: count and how much of the extra hem fabric hangs in folds.
  const foldCount = isFlared ? clamp(Math.round(4.5 + 2.6 * flare), 8, 16)
    : isALine ? clamp(Math.round(4 + 2 * flare), 6, 9) : 0;
  const absorb = isFlared ? clamp(0.42 + 0.08 * (flare - 2), 0.38, 0.6)
    : isALine ? clamp(0.1 + 0.1 * (flare - 1.2), 0.06, 0.2) : 0;
  const hemAspect = isFlared ? 0.9 : isALine ? lerp(aspect, 0.86, 0.6) : aspect;

  // Girth through the waist -> hip region (follows the body when we know it).
  const gw = sampleGirth ? sampleGirth(waistY) : 0;
  const gh = sampleGirth ? sampleGirth(hipY) : 0;
  const useBody = gw > 0 && gh > 0;
  const topCirc = (u, y) => {
    if (useBody) {
      const body = sampleGirth(y);
      if (body > 0) return body + (g.waist - gw) * (1 - u) + (g.hip - gh) * u;
    }
    const curve = 0.5 * (3 * u * u - 2 * u * u * u) + 0.5 * (1 - (1 - u) * (1 - u));
    return g.waist + (g.hip - g.waist) * curve;
  };

  // Row descriptors without folds: { y, circ, aspect, A (mean semi-major) }.
  const perimCache = new Map();
  const unitPerim = (asp) => {
    const key = Math.round(asp * 1e4);
    if (!perimCache.has(key)) perimCache.set(key, ellipseUnitPerimeter(asp, cols));
    return perimCache.get(key);
  };
  // Waist -> hip circumferences: never wider than the finished hip, never
  // narrowing on the way down, and smoothed so a body whose fullest point
  // sits above the garment's hip line doesn't leave a corner or ledge.
  const topCircs = new Float64Array(rowsTop + 1);
  {
    let prev = g.waist;
    for (let i = 0; i <= rowsTop; i++) {
      const u = i / rowsTop;
      const c = i === 0 ? g.waist : i === rowsTop ? g.hip : clamp(topCirc(u, waistY - u * g.hipDepth), prev, g.hip);
      topCircs[i] = c;
      prev = c;
    }
    const tmp = new Float64Array(rowsTop + 1);
    for (let pass = 0; pass < 4; pass++) {
      tmp.set(topCircs);
      for (let i = 1; i < rowsTop; i++) topCircs[i] = (tmp[i - 1] + 2 * tmp[i] + tmp[i + 1]) / 4;
    }
    for (let i = 1; i <= rowsTop; i++) topCircs[i] = Math.max(topCircs[i], topCircs[i - 1]);
  }
  const describeRows = (drop) => {
    const out = [];
    for (let i = 0; i < rows; i++) {
      if (i <= rowsTop) {
        const u = i / rowsTop;
        const y = waistY - u * g.hipDepth;
        const circ = topCircs[i];
        out.push({ y, circ, aspect, A: circ / unitPerim(aspect), s: 0, top: true });
      } else {
        const s = (i - rowsTop) / rowsBot;
        const e = g.silhouette === 'straight' ? 0 : easeFromHip(s);
        const y = hipY - s * drop;
        const asp = lerp(aspect, hemAspect, e);
        const circ = g.hip + (g.hem - g.hip) * e;
        const aC = circ / unitPerim(asp);
        const aH = g.hip / unitPerim(asp);
        // blend from the (body-shaped) hip ring towards a clean ellipse
        const hb = g.silhouette === 'straight' ? 1 : 1 - smooth01(s / 0.4);
        out.push({ y, circ, aspect: asp, A: aH + (aC - aH) * (1 - absorb), s, top: false, hb });
      }
    }
    return out;
  };
  const meridian = (desc) => {
    const arc = [0];
    for (let i = 1; i < desc.length; i++) {
      const r0 = desc[i - 1].A * ellipseUnitMeanRadius(desc[i - 1].aspect);
      const r1 = desc[i].A * ellipseUnitMeanRadius(desc[i].aspect);
      arc.push(arc[i - 1] + Math.hypot(desc[i].y - desc[i - 1].y, r1 - r0));
    }
    return arc;
  };

  // Choose the vertical drop below the hip so the meridian length == length.
  let drop = g.length - g.hipDepth;
  let desc = describeRows(drop);
  for (let it = 0; it < 6; it++) {
    const arc = meridian(desc);
    const topArc = arc[rowsTop];
    const botArc = arc[rows - 1] - topArc;
    drop *= (g.length - topArc) / botArc;
    desc = describeRows(drop);
  }
  const arcs = meridian(desc);
  const hemY = desc[rows - 1].y;

  // ---- skirt vertices ----------------------------------------------------
  const C1 = cols + 1;
  const thetas = new Float64Array(C1);
  for (let j = 0; j <= cols; j++) thetas[j] = SEAM_ANGLE + (j / cols) * TAU;
  const waves = new Float64Array(C1);
  for (let j = 0; j <= cols; j++) waves[j] = foldCount ? foldWave(thetas[j], foldCount) : 0;

  // Hip-ring shape (unit = per cm of semi-major axis), set once the hip row
  // has been placed and pushed clear of the body.
  const hipUnit = new Float64Array(C1 * 2);
  let hipShape = false;
  // Ring points relative to the ring centre (0, 0); callers add the centre.
  const ringXZ = (A, asp, d, out, hb = 0) => {
    const wb = hipShape ? hb : 0;
    for (let j = 0; j <= cols; j++) {
      let ex = A * Math.cos(thetas[j]);
      let ez = A * asp * Math.sin(thetas[j]);
      if (wb > 0) {
        ex = lerp(ex, A * hipUnit[2 * j], wb);
        ez = lerp(ez, A * hipUnit[2 * j + 1], wb);
      }
      const re = Math.hypot(ex, ez) || 1;
      const k = 1 + (d * waves[j]) / re;
      out[2 * j] = ex * k;
      out[2 * j + 1] = ez * k;
    }
    return out;
  };
  const ringPerim = (xz) => {
    let p = 0;
    for (let j = 0; j < cols; j++) p += Math.hypot(xz[2 * j + 2] - xz[2 * j], xz[2 * j + 3] - xz[2 * j + 1]);
    return p;
  };

  const skirtCount = rows * C1;
  const xz = new Float64Array(C1 * 2);
  const positions = [];
  const uvs = [];
  const foldDepth = new Float32Array(rows);
  const GAP = 0.5; // cloth thickness + clearance over the body (cm)
  const prevR = new Float64Array(C1);

  // Ring centre offset (z) so the ellipse sits on the body's own centre: a
  // scan's seat sticks out further behind than its tummy does in front.
  const czAt = (y) => (radiusAt
    ? clamp((radiusAt(y, Math.PI / 2) - radiusAt(y, -Math.PI / 2)) / 2, -6, 6)
    : 0);
  const czHip = czAt(hipY);

  for (let i = 0; i < rows; i++) {
    const r = desc[i];
    let A = r.A;
    let d = 0;
    const cz = i < rowsTop ? lerp(czAt(r.y), czHip, smooth01(i / rowsTop)) : czHip;
    if (foldCount && !r.top && r.s > 0) {
      // Solve the fold depth so the actual cloth length around == circ.
      for (let guard = 0; guard < 30; guard++) {
        const dMax = A * 0.42;
        if (ringPerim(ringXZ(A, r.aspect, dMax, xz, r.hb)) >= r.circ) break;
        A *= 1.04;
      }
      let lo = 0;
      let hi = A * 0.42;
      for (let it = 0; it < 32; it++) {
        const mid = (lo + hi) / 2;
        if (ringPerim(ringXZ(A, r.aspect, mid, xz, r.hb)) < r.circ) lo = mid; else hi = mid;
      }
      d = (lo + hi) / 2;
      ringXZ(A, r.aspect, d, xz, r.hb);
    } else {
      ringXZ(A, r.aspect, 0, xz, r.top ? 0 : r.hb);
      // Exact: scale the sampled polygon to the target circumference.
      const k = r.circ / ringPerim(xz);
      for (let q = 0; q < xz.length; q++) xz[q] *= k;
    }
    for (let j = 0; j <= cols; j++) xz[2 * j + 1] += cz;
    // At the waist the ring takes the body's own outline (a real waist is flatter behind than an
    // ellipse), let out evenly to the ring's length, and eases into the skirt's shape by the hip.
    if (radiusAt && i < rowsTop) {
      const w = 1 - smooth01(i / rowsTop);
      const on = new Float64Array(xz.length);
      const lay = (off) => {
        for (let j = 0; j <= cols; j++) { const th = Math.atan2(xz[2 * j + 1], xz[2 * j]); const q = radiusAt(r.y, th) + off; on[2 * j] = q * Math.cos(th); on[2 * j + 1] = q * Math.sin(th); }
        return ringPerim(on);
      };
      let lo = -4; let hi = 12;
      for (let it = 0; it < 24; it++) { const mid = (lo + hi) / 2; if (lay(mid) < r.circ) lo = mid; else hi = mid; }
      lay((lo + hi) / 2);
      for (let q = 0; q < xz.length; q++) xz[q] = lerp(xz[q], on[q], w);
    }
    foldDepth[i] = d;

    // Keep the cloth outside the body.
    if (radiusAt) {
      for (let j = 0; j < cols; j++) {
        const x = xz[2 * j];
        const z = xz[2 * j + 1];
        const rr = Math.hypot(x, z);
        const need = radiusAt(r.y, Math.atan2(z, x)) + GAP;
        if (need > 0 && rr < need) {
          xz[2 * j] = (x / rr) * need;
          xz[2 * j + 1] = (z / rr) * need;
        }
      }
      xz[2 * cols] = xz[0];
      xz[2 * cols + 1] = xz[1];
      // Between waist and hip the cloth drapes down from wherever the body
      // pushed it out (e.g. over the seat) instead of following it back in.
      if (i > 0 && i <= rowsTop) {
        for (let j = 0; j < cols; j++) {
          const x = xz[2 * j];
          const z = xz[2 * j + 1];
          const rr = Math.hypot(x, z) || 1;
          if (rr < prevR[j]) { xz[2 * j] = (x / rr) * prevR[j]; xz[2 * j + 1] = (z / rr) * prevR[j]; }
        }
        xz[2 * cols] = xz[0];
        xz[2 * cols + 1] = xz[1];
      }
      for (let j = 0; j <= cols; j++) prevR[j] = Math.hypot(xz[2 * j], xz[2 * j + 1]);
    }
    if (i === rowsTop) {
      // remember the hip ring's shape relative to its centre, in units of
      // the plain-ellipse semi-major axis
      const unitA = r.circ / unitPerim(r.aspect);
      for (let j = 0; j <= cols; j++) {
        hipUnit[2 * j] = xz[2 * j] / unitA;
        hipUnit[2 * j + 1] = (xz[2 * j + 1] - czHip) / unitA;
      }
      hipShape = true;
    }

    // Uneven hem: crests hang a touch lower in flared skirts.
    const hemWave = isFlared ? 0.07 * d * Math.pow(r.s, 3) : 0;
    let cum = 0;
    const perim = ringPerim(xz);
    for (let j = 0; j <= cols; j++) {
      if (j > 0) cum += Math.hypot(xz[2 * j] - xz[2 * j - 2], xz[2 * j + 1] - xz[2 * j - 1]);
      positions.push(xz[2 * j], r.y - hemWave * waves[j], xz[2 * j + 1]);
      uvs.push((cum / perim) * g.hip, -arcs[i]);
    }
  }

  // ---- waistband ----------------------------------------------------------
  // Rounded-rectangle profile (dr outward from the skirt surface, y) traced
  // outer face downwards -> bottom -> inner face upwards -> top.
  const bandTop = waistY + 0.4;
  const bandBot = Math.max(waistY - 3.4, hipY + 1);
  const tOut = 0.5;
  const tIn = -0.12;
  const rc = 0.22;
  const profile = [];
  const arc = (cx, cy, a0, a1, n) => {
    for (let k = 0; k <= n; k++) {
      const a = a0 + ((a1 - a0) * k) / n;
      profile.push([cx + rc * Math.cos(a), cy + rc * Math.sin(a)]);
    }
  };
  const side = (r0, y0, r1, y1, n) => {
    for (let k = 1; k < n; k++) profile.push([lerp(r0, r1, k / n), lerp(y0, y1, k / n)]);
  };
  side(tOut, bandTop - rc, tOut, bandBot + rc, 6); // outer face (excl. ends)
  arc(tOut - rc, bandBot + rc, 0, -Math.PI / 2, 3);
  side(tOut - rc, bandBot, tIn + rc, bandBot, 3);
  arc(tIn + rc, bandBot + rc, -Math.PI / 2, -Math.PI, 3);
  side(tIn, bandBot + rc, tIn, bandTop - rc, 4);
  arc(tIn + rc, bandTop - rc, Math.PI, Math.PI / 2, 3);
  side(tIn + rc, bandTop, tOut - rc, bandTop, 3);
  arc(tOut - rc, bandTop - rc, Math.PI / 2, 0, 3);
  // drop duplicated corner joins
  const bandProfile = profile.filter((p, k) => k === 0 || Math.hypot(p[0] - profile[k - 1][0], p[1] - profile[k - 1][1]) > 1e-6);
  if (Math.hypot(bandProfile[0][0] - bandProfile[bandProfile.length - 1][0], bandProfile[0][1] - bandProfile[bandProfile.length - 1][1]) < 1e-6) bandProfile.pop();
  const bandRows = bandProfile.length;

  const skirtPointAt = (y, j) => {
    // interpolate the skirt column j at height y (top region only)
    if (y >= desc[0].y) return [positions[j * 3], positions[j * 3 + 2]];
    for (let i = 0; i < rowsTop; i++) {
      const y0 = desc[i].y;
      const y1 = desc[i + 1].y;
      if (y <= y0 && y >= y1) {
        const t = (y0 - y) / (y0 - y1);
        const a = (i * C1 + j) * 3;
        const b = ((i + 1) * C1 + j) * 3;
        return [lerp(positions[a], positions[b], t), lerp(positions[a + 2], positions[b + 2], t)];
      }
    }
    const a = (rowsTop * C1 + j) * 3;
    return [positions[a], positions[a + 2]];
  };
  for (let p = 0; p < bandRows; p++) {
    const [dr, y] = bandProfile[p];
    for (let j = 0; j <= cols; j++) {
      const [bx, bz] = skirtPointAt(y, j);
      const l = Math.hypot(bx, bz) || 1;
      positions.push(bx + (bx / l) * dr, y, bz + (bz / l) * dr);
      uvs.push((j / cols) * g.waist, y - waistY);
    }
  }

  // ---- indices --------------------------------------------------------------
  const indices = [];
  for (let i = 0; i < rows - 1; i++) {
    for (let j = 0; j < cols; j++) {
      const a = i * C1 + j;
      const b = (i + 1) * C1 + j;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, c, d, b);
    }
  }
  const skirtIndexCount = indices.length;
  for (let p = 0; p < bandRows; p++) {
    const pn = (p + 1) % bandRows;
    for (let j = 0; j < cols; j++) {
      const a = skirtCount + p * C1 + j;
      const b = skirtCount + pn * C1 + j;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, c, b, c, d, b);
    }
  }

  const geo = new THREE.BufferGeometry();
  const posArr = new Float32Array(positions);
  const nrmArr = new Float32Array(posArr.length);
  computeGridNormals(posArr, nrmArr, 0, rows, cols, false);
  computeGridNormals(posArr, nrmArr, skirtCount, bandRows, cols, true);
  geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrmArr, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geo.setIndex(indices);
  geo.addGroup(0, skirtIndexCount, 0);
  geo.addGroup(skirtIndexCount, indices.length - skirtIndexCount, 1);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  geo.userData = {
    kind: 'skirt',
    silhouette: g.silhouette,
    rows, cols, rowsTop, hipRow: rowsTop,
    skirtVertexCount: skirtCount,
    bandRows,
    waistY, hipY, hemY,
    length: g.length,
    flare,
    foldCount,
    foldDepth: Array.from(foldDepth),
    rowCircumference: desc.map((r) => r.circ),
    garment: g,
    // how lively the cloth is: straight skirts barely move, flared ones swing
    motionScale: g.silhouette === 'straight' ? 0.3 : isALine ? 0.7 : 1,
  };
  return geo;
}

// ---------------------------------------------------------------------------
// Sway / walk deformation
// ---------------------------------------------------------------------------

const swayCache = new WeakMap();

function prepareSway(geometry, rest) {
  let c = swayCache.get(geometry);
  if (c && c.rest === rest) return c;
  const ud = geometry.userData;
  const n = ud.skirtVertexCount;
  const r = new Float32Array(n);
  const th = new Float32Array(n);
  const w = new Float32Array(n);
  const below = new Float32Array(n);
  const span = Math.max(1, ud.hipY - ud.hemY);
  for (let i = 0; i < n; i++) {
    const x = rest[3 * i];
    const y = rest[3 * i + 1];
    const z = rest[3 * i + 2];
    r[i] = Math.hypot(x, z);
    th[i] = Math.atan2(z, x);
    const s = clamp((ud.hipY - y) / span, 0, 1);
    below[i] = s;
    w[i] = Math.pow(s, 1.6);
  }
  const restNormals = new Float32Array(geometry.attributes.normal.array.length);
  restNormals.set(geometry.attributes.normal.array);
  computeGridNormals(rest, restNormals, 0, ud.rows, ud.cols, false);
  c = { rest, r, th, w, below, restNormals, atRest: false };
  swayCache.set(geometry, c);
  return c;
}

/**
 * Deform the skirt in place for time `t` (seconds).
 * The waist -> hip region never moves; motion grows with distance below the
 * hip; flared skirts get soft folds travelling around the hem.
 */
export function applySway(geometry, restPositions, t, { amplitude = 1, mode = 'sway' } = {}) {
  const ud = geometry.userData;
  if (!ud || ud.kind !== 'skirt') return geometry;
  const posAttr = geometry.attributes.position;
  const nrmAttr = geometry.attributes.normal;
  const arr = posAttr.array;
  const c = prepareSway(geometry, restPositions);
  const amp = Math.max(0, Number(amplitude) || 0);

  if (mode === 'still' || amp === 0) {
    if (!c.atRest) {
      arr.set(restPositions);
      nrmAttr.array.set(c.restNormals);
      posAttr.needsUpdate = true;
      nrmAttr.needsUpdate = true;
      c.atRest = true;
    }
    return geometry;
  }
  c.atRest = false;

  const n = ud.skirtVertexCount;
  const F = ud.motionScale * amp;
  const foldAmt = clamp((ud.flare - 1.15) / 1.5, 0, 1) * amp;
  const m = Math.max(3, Math.round((ud.foldCount || 8) / 2));
  const walk = mode === 'walk';
  const omega = TAU * (walk ? 0.9 : 0.42);
  const legR = Math.PI / 2 - 0.45;
  const legL = Math.PI / 2 + 0.45;

  for (let i = 0; i < n; i++) {
    const o = 3 * i;
    const wv = c.w[i];
    if (wv === 0) {
      arr[o] = restPositions[o]; arr[o + 1] = restPositions[o + 1]; arr[o + 2] = restPositions[o + 2];
      continue;
    }
    const lag = 1.1 * c.below[i];
    const ph = omega * t - lag;
    const r0 = c.r[i];
    const th0 = c.th[i];
    let dx;
    let dz;
    let twist;
    let dr = foldAmt * wv * 1.1 * Math.sin(m * th0 - 1.6 * omega * t + 2 * c.below[i]);
    if (walk) {
      dx = F * 1.6 * wv * Math.sin(ph);
      dz = F * 2.0 * wv * Math.sin(2 * ph);
      twist = F * 0.045 * wv * Math.sin(ph - 0.5);
      const kick = Math.sin(ph);
      const lobe = (a) => { const cc = Math.cos(th0 - a); return cc > 0 ? cc ** 6 : 0; };
      dr += F * 2.2 * wv * (Math.max(0, kick) * lobe(legR) + Math.max(0, -kick) * lobe(legL));
    } else {
      dx = F * 3.0 * wv * Math.sin(ph);
      dz = F * 0.8 * wv * Math.sin(0.5 * omega * t + 1.3 - lag);
      twist = F * F * 0.07 * wv * Math.sin(ph - 0.8);
    }
    const th1 = th0 + twist;
    const r1 = r0 + dr;
    let x = r1 * Math.cos(th1) + dx;
    let z = r1 * Math.sin(th1) + dz;
    // never fall in towards the body (rest pose is outside it)
    const rr = Math.hypot(x, z);
    const minR = Math.max(r0 - 1.0, r0 * 0.96);
    if (rr < minR && rr > 1e-6) { x *= minR / rr; z *= minR / rr; }
    const ex = x - restPositions[o];
    const ez = z - restPositions[o + 2];
    const lift = (ex * ex + ez * ez) / (2 * (ud.hipY - restPositions[o + 1] + 20));
    arr[o] = x;
    arr[o + 1] = restPositions[o + 1] + lift;
    arr[o + 2] = z;
  }
  computeGridNormals(arr, nrmAttr.array, 0, ud.rows, ud.cols, false);
  posAttr.needsUpdate = true;
  nrmAttr.needsUpdate = true;
  return geometry;
}
