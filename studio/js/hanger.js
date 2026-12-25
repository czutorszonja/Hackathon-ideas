// The marketplace's photograph of a design on hangers: every piece on a hanger of its own, side by side on a cream wall, the
// way it is sold. A pair of shorts and the legs that zip onto it are two purchases, so they are two hangers.
// preview3d.js renderHung builds the pieces (their own pattern, cloth and finish), hang() puts them on the rail, and
// photograph() sets the cut-out on the wall. No figure, and nothing else in the picture.

export const WALL = ["#f8efe1", "#f4e9d8"]; // light side, far corner: the paper of the mannequin photographs (apart.js PAPER)
const SIDE = /^(trouser-leg|sleeve)$/, EXTENSION = /^(trouser-leg|skirt-length)$/;
const GAP = 7; // cm between two hangers' pieces

const drawn = (geo) => { const P = geo.attributes.position.array, I = geo.index && geo.index.array; if (!I) return Array.from({ length: P.length / 3 }, (_, i) => i); const seen = new Uint8Array(P.length / 3); for (const v of I) seen[v] = 1; const out = []; for (let i = 0; i < seen.length; i++) if (seen[i]) out.push(i); return out; };
const smooth = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };

/**
 * Hang the pieces. pieces: [{kind, front, trims: [mesh], base: the base's cloth mesh or null}], left to right.
 * The meshes get geometries of their own (the stage poses its cloth afresh for every shot, on the old ones).
 * Gives {group: the hangers and pegs, top, bottom, half}: the frame, in cm.
 */
export function hang(THREE, pieces) {
  const T = THREE, group = new T.Group(); group.name = "hangers";
  const wood = new T.MeshStandardMaterial({ color: "#b98f5f", roughness: 0.52 }), knob = new T.MeshStandardMaterial({ color: "#a98257", roughness: 0.6 }), steel = new T.MeshStandardMaterial({ color: "#a9a59e", roughness: 0.32, metalness: 0.75 }), felt = new T.MeshStandardMaterial({ color: "#3a332d", roughness: 0.8 });
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  const tube = (pts, r, mat, x) => add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q))), 80, r, 14, false), mat, x);
  const hook = (x, y, z, rise) => { const R = 2.1, cy = y + rise + 2.6, pts = [[0, y, z], [0, y + rise, z]]; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + 0.35 + (i / 12) * Math.PI * 1.32; pts.push([Math.cos(a) * R, cy + Math.sin(a) * R + 0.4, z]); } tube(pts, 0.17, steel, x); add(new T.CylinderGeometry(0.42, 0.55, 1.1, 20), steel, x, y + 0.5, z); const peg = cy + 0.4 + R - 1.25; add(new T.SphereGeometry(1.05, 28, 20), knob, x, peg, z - 0.9).scale.z = 0.7; return peg; };

  let at = 0; const hung = [];
  for (const piece of pieces) {
    const meshes = [piece.front, ...piece.trims], first = group.children.length;
    for (const m of meshes) m.geometry = m.geometry.clone();
    if (piece.kind === "sleeve") straighten(meshes);
    if (EXTENSION.test(piece.kind) && piece.base) unshade(meshes, piece.base, piece.kind);
    const V = []; for (const m of meshes) { const P = m.geometry.attributes.position.array; for (const i of drawn(m.geometry)) V.push([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); }
    let X = 0, hi = -Infinity, lo = Infinity; for (const [x, y] of V) { X = Math.max(X, Math.abs(x)); hi = Math.max(hi, y); lo = Math.min(lo, y); }
    let peg, wide = X;
    if (piece.kind === "bodice") {
      // arms that follow the shoulders of this very top, from the inside
      const N = 24, top = Array(N).fill(null); { const P = piece.front.geometry.attributes.position.array; for (const i of drawn(piece.front.geometry)) { const k = Math.floor(Math.abs(P[3 * i])); if (k < N && (!top[k] || P[3 * i + 1] > top[k][0])) top[k] = [P[3 * i + 1], P[3 * i + 2]]; } }
      let edge = 0; for (let k = 0; k < N; k++) if (top[k] && top[k][0] > 128) edge = k;
      const from = Math.max(6, edge - 9), reach = Math.min(edge - 0.5, 17.5), A = top[Math.min(from + 2, edge - 1)] || top[edge], B = top[Math.floor(reach) - 1] || top[edge], y0 = A[0], slope = (B[0] - 1.2 - y0) / Math.max(1, reach - from - 2), neck = y0 + 0.9, z = A[1], pts = [];
      for (let i = -20; i <= 20; i++) { const x = (i / 20) * reach, u = Math.abs(x); pts.push([x, u < 3 ? neck + 1.2 - 0.08 * u * u : Math.min(neck + 0.5, y0 - 1.25 + slope * (u - from - 2)), z]); }
      tube(pts, 0.95, wood); peg = hook(0, neck + 1.6, z, Math.max(2.5, hi - neck + 0.6));
    } else {
      // a bar with felt-lined clips on the top edge
      const pair = SIDE.test(piece.kind), near = V.filter((q) => q[1] > hi - (piece.kind === "sleeve" ? 9 : 6)), inner = near.reduce((m, q) => Math.min(m, Math.abs(q[0])), 99), outer = near.reduce((m, q) => Math.max(m, Math.abs(q[0])), 0), crown = near.reduce((m, q) => (q[1] > m[1] ? q : m));
      const xs = piece.kind === "sleeve" ? [Math.abs(crown[0])] : pair ? [0.24, 0.76].map((t) => inner + (outer - inner) * t) : [outer * 0.72], bar = hi + 2.7, reach = piece.kind === "sleeve" ? xs[0] + 3.4 : outer * 1.02;
      // (the front edge at x: the highest cloth of the front half there, and how far forward it stands)
      const rimAt = (x) => { const c = near.filter((q) => Math.abs(q[0] - x) < 1.6 && (piece.kind === "sleeve" || q[2] > 0)); if (!c.length) return [x, hi, 0]; const y = c.reduce((m, q) => Math.max(m, q[1]), -Infinity); return [x, y, c.reduce((m, q) => (q[1] > y - 3 ? Math.max(m, q[2]) : m), -Infinity)]; };
      const rims = [1, -1].flatMap((s) => xs.map((x) => rimAt(s * x))), z = Math.max(...rims.map((q) => q[2])) + 0.3; wide = Math.max(X, reach);
      tube([[-reach, bar, z], [0, bar, z], [reach, bar, z]], 0.55, wood); peg = hook(0, bar + 0.3, z, 2.5);
      for (const [x, y, zc] of rims) { const len = bar - y + 1.4; add(new T.BoxGeometry(3, 1.5, 0.5), felt, x, y - 0.7, zc + 0.5); add(new T.BoxGeometry(1.1, len, 0.2), steel, x, bar - len / 2 + 0.6, zc + 0.75); add(new T.TorusGeometry(0.72, 0.13, 10, 24), steel, x, bar, z).rotation.y = Math.PI / 2; }
    }
    hung.push({ meshes, rig: group.children.slice(first), dy: -peg, lo: lo - peg, x: at + wide, wide }); at += 2 * wide + GAP;
  }
  // every hook hangs at one height; the row stands in the middle of the stage's light, clear of its floor
  const mid = (at - GAP) / 2, low = Math.min(...hung.map((h) => h.lo)), PEG = Math.max(8 - low, 95 - low / 2);
  for (const h of hung) {
    const dx = h.x - mid;
    for (const m of h.meshes) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + dx, P.getY(i) + h.dy + PEG, P.getZ(i)); P.needsUpdate = true; m.geometry.computeBoundingSphere(); m.frustumCulled = false; if (m.userData.rest) { m.userData.rest = P.array.slice(); m.userData.anchors = null; } }
    for (const m of h.rig) { m.position.x += dx; m.position.y += h.dy + PEG; }
  }
  return { group, top: PEG + 6, bottom: low + PEG - 9, half: mid * 1.08 + 4, at: hung.map((h) => [h.x - mid, h.lo + PEG]), cut: hung.length > 1 ? hung[0].x + hung[0].wide + GAP / 2 - mid : null, dispose() { for (const m of group.children) m.geometry.dispose(); for (const m of [wood, knob, steel, felt]) m.dispose(); } };
}

/** A pair of sleeves off the arms: each turned to hang straight down, a hand's width between them. */
function straighten(meshes) {
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6), sides = []; let inner = Infinity;
  for (const m of meshes) {
    const P = m.geometry.attributes.position, N = m.geometry.attributes.normal, side = new Int8Array(P.count); sides.push(side);
    for (let i = 0; i < P.count; i++) { const k = P.getX(i) < 0 ? -1 : 1, x = P.getX(i) * k - 20, y = P.getY(i) - 132, nx = N.getX(i) * k, ny = N.getY(i); side[i] = k; P.setXYZ(i, k * (c * x + s * y), c * y - s * x + 132, P.getZ(i)); N.setXYZ(i, k * (c * nx + s * ny), c * ny - s * nx, N.getZ(i)); }
    for (const i of drawn(m.geometry)) inner = Math.min(inner, P.getX(i) * side[i]);
  }
  meshes.forEach((m, j) => { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) + sides[j][i] * (2.6 - inner)); P.needsUpdate = m.geometry.attributes.normal.needsUpdate = true; });
}

/** Worn, the top of a leg or a length lies in the shade of the hem that laps it; on its own hanger it does not. */
function unshade(meshes, base, kind) {
  const n = 72, legs = kind === "trouser-leg", bin = (x, z) => (legs ? 0 : ((Math.round((Math.atan2(z, x) / (2 * Math.PI)) * n) % n) + n) % n), hem = Array(n).fill(Infinity), B = base.geometry.attributes.position.array;
  for (const i of drawn(base.geometry)) { const b = bin(B[3 * i], B[3 * i + 2]); hem[b] = Math.min(hem[b], B[3 * i + 1]); }
  for (const m of meshes) {
    const ao = m.geometry.attributes.aoShade, P = m.geometry.attributes.position.array; if (!ao) continue;
    for (let i = 0; i < ao.count; i++) { const h = hem[bin(P[3 * i], P[3 * i + 2])]; if (h === Infinity) continue; const t = Math.max(0, Math.min(1, (h - P[3 * i + 1]) / 3)); ao.setX(i, Math.min(1, Math.max(0.94 * (1 - t), ao.getX(i) / (0.55 + 0.45 * smooth(t))))); }
    ao.needsUpdate = true;
  }
}

/** The grounds the pieces are shot on: what differs between the two is see-through, exactly. */
export const PLATES = ["#1c1c1c", "#e4e4e4"];
/** shots: the same frame on both grounds; plates: the bare grounds (any size). A canvas with the pieces cut out. */
export function cutOut(shots, plates) {
  const w = shots[0].width, h = shots[0].height, read = (c) => { const q = document.createElement("canvas"); q.width = w; q.height = h; const g = q.getContext("2d", { willReadFrequently: true }); g.imageSmoothingQuality = "high"; g.drawImage(c, 0, 0, w, h); return g.getImageData(0, 0, w, h); };
  const [a, b] = shots.map(read), [a0, b0] = plates.map(read), D = a.data, E = b.data, F = a0.data, G = b0.data;
  for (let i = 0; i < D.length; i += 4) {
    let on = 0, off = 0; for (let c = 0; c < 3; c++) { on += E[i + c] - D[i + c]; off += G[i + c] - F[i + c]; }
    let k = 1 - on / Math.max(3, off); k = k < 0.03 ? 0 : k > 0.97 ? 1 : k;
    if (k && k < 1) for (let c = 0; c < 3; c++) D[i + c] = Math.max(0, Math.min(255, (D[i + c] - (1 - k) * F[i + c]) / k));
    D[i + 3] = Math.round(k * 255);
  }
  const out = document.createElement("canvas"); out.width = w; out.height = h; out.getContext("2d").putImageData(a, 0, 0); return out;
}

/** The finished picture, size × size: the cut-out on the wall with its soft shadow. perCm: the cut-out's own scale.
 * place(x, y): where a point of the cut-out (px) is in the picture, 0 to 1. */
export function photograph(cut, perCm, size) {
  const { width: w, height: h } = cut, D = cut.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  let x0 = w, x1 = 0, y0 = h, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (D[4 * (y * w + x) + 3] > 12) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"), wall = g.createRadialGradient(size * 0.42, size * 0.34, 0, size * 0.42, size * 0.34, size * 0.95); wall.addColorStop(0, WALL[0]); wall.addColorStop(1, WALL[1]); g.fillStyle = wall; g.fillRect(0, 0, size, size);
  if (x1 <= x0 || y1 <= y0) return { canvas: c, place: () => [0.5, 0.5] };
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min((size * 0.915) / bw, (size * 0.87) / bh, (size * 0.0122) / perCm), W = bw * k, H = bh * k, X = (size - W) / 2, Y = Math.max(size * 0.05, (size - H) * 0.44), u = size / 1000;
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  for (const [dx, dy, blur, dark] of [[17, 21, 44, 0.26], [7, 9, 14, 0.16]]) { g.save(); g.shadowColor = `rgba(92,70,48,${dark})`; g.shadowOffsetX = dx * u; g.shadowOffsetY = dy * u; g.shadowBlur = blur * u; g.drawImage(cut, x0, y0, bw, bh, X, Y, W, H); g.restore(); }
  g.drawImage(cut, x0, y0, bw, bh, X, Y, W, H);
  return { canvas: c, place: (x, y) => [(X + (x - x0) * k) / size, (Y + (y - y0) * k) / size] };
}
