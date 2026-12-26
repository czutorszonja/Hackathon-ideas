// The marketplace's photograph of a design, on the mannequin: what zips off is shown coming off, with its zip in
// sight, so one look says which pieces there are and that each is a garment of its own. preview3d.js renderPieces
// builds the pieces (their own pattern, cloth and finish); this file moves them, draws the zip, and frames the shot.

export const EXTENSION = /^(trouser-leg|skirt-length|sleeve)$/;
const PAIR = /^(trouser-leg|sleeve)$/;
/** How far a piece comes away (cm) beyond the hem that covered it: enough to see the zip, and the body between. */
export const CLEAR = 9;
/** The ground of the marketplace photographs: the card behind them is the same colour (css/market.css). */
export const PAPER = "#f6ecdc";
/**
 * What the piece for sale is worn with is not for sale here, and shows it the way a game shows what is still locked: there,
 * in the colour of the piece for sale so the two belong together, but greyed and a little see-through, under the pale squares
 * of cutting paper (so it is never taken for cloth) and inside a dashed line. lift: how much lighter a line is than what it is on.
 * g: the picture's 2D context, with those clothes drawn in that colour; x0, w, h: the part of it; where: RGBA of the same view
 * with them white and the piece for sale red; behind: RGBA of the view without either; size: the whole picture's side in px.
 */
export const GHOST = Object.freeze({ grey: [130, 113, 95], greyed: 0.54, cover: 0.87, line: 0.5, chalk: [252, 246, 233], square: 1 / 44, lift: 52 });
export function ghost(g, x0, w, h, where, behind, size) {
  const pic = g.getImageData(x0, 0, w, h), D = pic.data, tone = [0, 0, 0], square = size * GHOST.square, half = size / 1300; let seen = 0;
  const rule = (v) => Math.max(0, Math.min(1, half + 0.5 - Math.abs(v - square * Math.round(v / square))));
  for (let i = 0; i < D.length; i += 4) {
    const s = where[i + 1] / 255; if (!(s > 0.004)) continue;
    const dim = [0, 1, 2].map((c) => { const cloth = D[i + c] + (GHOST.grey[c] - D[i + c]) * GHOST.greyed; return behind[i + c] + (cloth - behind[i + c]) * GHOST.cover; });
    const p = i / 4, ruled = Math.max(rule(p % w), rule(Math.floor(p / w))) * Math.min(0.8, GHOST.lift / Math.max(1, GHOST.chalk[1] - (dim[0] + dim[1] + dim[2]) / 3));
    for (let c = 0; c < 3; c++) { if (s > 0.99) { tone[c] += dim[c]; seen += c ? 0 : 1; } D[i + c] += s * (dim[c] + (GHOST.chalk[c] - dim[c]) * ruled - D[i + c]); }
  }
  g.putImageData(pic, x0, 0);
  g.save(); g.beginPath(); g.rect(x0, 0, w, h); g.clip();
  g.lineWidth = size / 270; g.lineCap = "round"; g.lineJoin = "round"; g.strokeStyle = `rgb(${tone.map((t) => Math.round((t / (seen || 1)) * GHOST.line))})`; g.setLineDash([size / 62, size / 72]);
  for (const run of outlines((x, y) => { const i = 4 * (y * w + x); return where[i + 1] > 127 ? 1 : where[i] > 127 ? 2 : 0; }, w, h, size)) {
    g.beginPath(); run.forEach(([x, y], k) => (k ? g.lineTo(x0 + x, y) : g.moveTo(x0 + x, y))); g.stroke();
  }
  g.restore();
}
/** The edge of what is(x, y) says is 1, as smooth lines, left out where it only meets a 2 (the piece for sale) or the picture's edge. */
function outlines(is, w, h, size) {
  const next = new Map(), key = (x, y) => y * (w + 1) + x, add = (x, y, u, v, free) => { const k = key(x, y); if (!next.has(k)) next.set(k, []); next.get(k).push([u, v, free]); };
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 3 : is(x, y));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (is(x, y) !== 1) continue;
    const n = at(x, y - 1), e = at(x + 1, y), s = at(x, y + 1), o = at(x - 1, y);
    if (n !== 1) add(x, y, x + 1, y, !n); if (e !== 1) add(x + 1, y, x + 1, y + 1, !e); if (s !== 1) add(x + 1, y + 1, x, y + 1, !s); if (o !== 1) add(x, y + 1, x, y, !o);
  }
  const runs = [], k = Math.max(2, Math.round(size / 170));
  for (const [start, list] of next) while (list.length) {
    const loop = []; let at = start;
    for (let step = next.get(at)?.pop(); step; step = next.get(at)?.pop()) { loop.push(step); at = key(step[0], step[1]); if (at === start) break; }
    if (loop.length < size / 9) continue; // (specks between folds are no edge)
    const n = loop.length, soft = loop.map((_, i) => { let x = 0, y = 0; for (let d = -k; d <= k; d++) { const q = loop[(i + d + n) % n]; x += q[0]; y += q[1]; } return [x / (2 * k + 1), y / (2 * k + 1)]; });
    const from = Math.max(0, loop.findIndex((q, i) => q[2] && !loop[(i + n - 1) % n][2]));
    let run = [];
    for (let j = 0; j <= n; j++) { const i = (from + j) % n; if (loop[i][2] && j < n) run.push(soft[i]); else { if (loop[i][2]) run.push(soft[i]); if (run.length > size / 40) runs.push(run); run = []; } }
  }
  return runs;
}
const ZIP_PITCH = 1.05; // cm from tooth to tooth: a little over a real no. 5, so it still reads as a zip in a small picture

const drawn = (geo) => { const n = geo.attributes.position.count, I = geo.index && geo.index.array; if (!I) return Array.from({ length: n }, (_, i) => i); const seen = new Uint8Array(n); for (const v of I) seen[v] = 1; const out = []; for (let i = 0; i < n; i++) if (seen[i]) out.push(i); return out; };
const smooth = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };

/** The way a piece comes off, for its x > 0 side: straight down, or along the arm. */
export const wayOf = (mod) => { const e = mod.explode || {}, a = (e.mirrorX && e.axisRight) || e.axis || [0, -1, 0], l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

/**
 * How far the arms stand out in a picture of sleeves (degrees): close enough that a pair fills it, and further the wider the hip (cm),
 * to where they stand on the stage. Between an arm and a hip that nearly touch there is no room for a full sleeve: its cloth was pushed down out of the gap.
 */
export const armsOut = (hip) => Math.min(30, Math.max(20, 20 + (hip - 111) / 3));

/**
 * Take a piece off by cm. meshes: its cloth and everything on it (they get geometries of their own).
 * side: 0 both, 1 only the x > 0 one of a pair. base: the cloth it was zipped to, whose shade it leaves.
 */
export function takeOff(meshes, mod, cm, { side = 0, base = null } = {}) {
  const w = wayOf(mod), pair = PAIR.test(mod.kind);
  for (const m of meshes) {
    m.geometry = m.geometry.clone();
    const P = m.geometry.attributes.position;
    const moves = (i) => !pair || !side || P.getX(i) > 0;
    if (base && mod.kind !== "sleeve") unshade(m, base, mod.kind, moves);
    for (let i = 0; i < P.count; i++) { if (!moves(i)) continue; const s = pair && P.getX(i) < 0 ? -1 : 1; P.setXYZ(i, P.getX(i) + s * w[0] * cm, P.getY(i) + w[1] * cm, P.getZ(i) + w[2] * cm); }
    P.needsUpdate = true; m.geometry.computeBoundingSphere(); m.frustumCulled = false;
  }
}

/** Zipped on, the top of a leg or a length lies in the shade of the hem that laps it; taken off it does not. */
function unshade(m, base, kind, moves) {
  const n = 72, legs = kind === "trouser-leg", bin = (x, z) => (legs ? 0 : ((Math.round((Math.atan2(z, x) / (2 * Math.PI)) * n) % n) + n) % n), hem = Array(n).fill(Infinity), B = base.geometry.attributes.position.array;
  for (const i of drawn(base.geometry)) { const b = bin(B[3 * i], B[3 * i + 2]); hem[b] = Math.min(hem[b], B[3 * i + 1]); }
  const ao = m.geometry.attributes.aoShade, P = m.geometry.attributes.position.array; if (!ao) return;
  for (let i = 0; i < ao.count; i++) { if (!moves(i)) continue; const h = hem[bin(P[3 * i], P[3 * i + 2])]; if (h === Infinity) continue; const t = Math.max(0, Math.min(1, (h - P[3 * i + 1]) / 3)); ao.setX(i, Math.min(1, Math.max(0.94 * (1 - t), ao.getX(i) / (0.55 + 0.45 * smooth(t))))); }
  ao.needsUpdate = true;
}

/** The open top edges of a piece, in order round: one, or one for each of a pair. */
export function topEdges(geo, pair) {
  const P = geo.attributes.position.array, I = geo.index.array, key = (i) => `${Math.round(P[3 * i] * 20)},${Math.round(P[3 * i + 1] * 20)},${Math.round(P[3 * i + 2] * 20)}`;
  const uses = new Map(), at = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const k = [key(I[t]), key(I[t + 1]), key(I[t + 2])]; if (k[0] === k[1] || k[1] === k[2] || k[0] === k[2]) continue;
    for (let e = 0; e < 3; e++) { const a = k[e], b = k[(e + 1) % 3], q = a < b ? `${a}|${b}` : `${b}|${a}`; uses.set(q, (uses.get(q) || 0) + 1); at.set(a, I[t + e]); }
  }
  const next = new Map(); for (const [q, n] of uses) if (n === 1) { const [a, b] = q.split("|"); if (!next.has(a)) next.set(a, []); if (!next.has(b)) next.set(b, []); next.get(a).push(b); next.get(b).push(a); }
  const seen = new Set(), loops = [];
  for (const start of next.keys()) { if (seen.has(start)) continue; const loop = []; let v = start; while (v !== undefined) { seen.add(v); const i = at.get(v); loop.push([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); v = next.get(v).find((q) => !seen.has(q)); } if (loop.length > (pair === "sleeve" ? 5 : 24)) loops.push(loop); }
  if (pair === "sleeve") return [1, -1].map((s) => armhole(loops.flat().filter((q) => q[0] * s > 0), s));
  const high = (l) => l.reduce((t, q) => t + q[1], 0) / l.length, best = (list) => list.sort((a, b) => high(b) - high(a)).slice(0, 1);
  return pair ? [1, -1].flatMap((s) => best(loops.filter((l) => l.every((q) => q[0] * s > -0.2)))) : best(loops);
}

/** The armhole edge of a sleeve, out of all its open edges: the one nearest the shoulder, all the way round the arm. */
function armhole(points, s) {
  const near = points.filter((q) => q[1] > 122), n = 48, c = [0, 1, 2].map((k) => near.reduce((t, q) => t + q[k], 0) / near.length), rim = Array(n).fill(null);
  for (const q of near) { const b = ((Math.round((Math.atan2(q[1] - c[1], q[2] - c[2]) / (2 * Math.PI)) * n) % n) + n) % n; if (!rim[b] || q[0] * s < rim[b][0] * s) rim[b] = q; }
  let r = rim.filter(Boolean); for (let k = 0; k < 2; k++) r = r.map((q, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length]; return q.map((v, j) => (a[j] + 2 * v + b[j]) / 4); });
  return r;
}

/** The half of the zip a piece carries on its edges (as they were before it came off), and dashes to where it was. */
export function zipOf(THREE, mod, edges, cm, { side = 0, from = 0 } = {}) {
  const T = THREE, group = new T.Group(); group.name = "zip"; const w = wayOf(mod), geos = [];
  const steel = new T.MeshStandardMaterial({ color: "#e6e1d6", roughness: 0.3, metalness: 0.55 }), tape = new T.MeshStandardMaterial({ color: "#2d2723", roughness: 0.9 }), chalk = new T.MeshBasicMaterial({ color: "#6a2333" });
  const box = new T.BoxGeometry(0.56, 0.8, 0.44); geos.push(box);
  for (const edge of edges) {
    const s = PAIR.test(mod.kind) && edge[0][0] < 0 ? -1 : 1; if (side && s !== side) continue;
    const dir = new T.Vector3(s * w[0], w[1], w[2]), up = dir.clone().negate(), pts = edge.map((q) => new T.Vector3(...q).addScaledVector(dir, cm));
    const path = new T.CatmullRomCurve3(pts.filter((_, i) => edge.length < 60 || i % 3 === 0), true), count = Math.round(path.getLength() / ZIP_PITCH), even = path.getSpacedPoints(count * 2);
    const teeth = new T.InstancedMesh(box, steel, count), m4 = new T.Matrix4(); teeth.castShadow = true; teeth.frustumCulled = false;
    for (let k = 0; k < count; k++) { const p = even[2 * k], t = even[2 * k + 1].clone().sub(p).normalize(), o = new T.Vector3().crossVectors(t, up).normalize(), u = new T.Vector3().crossVectors(o, t).normalize(); if (u.dot(up) < 0) u.negate(); m4.makeBasis(t, u, new T.Vector3().crossVectors(t, u)).setPosition(p.clone().addScaledVector(u, 0.5)); teeth.setMatrixAt(k, m4); }
    group.add(teeth);
    const cord = new T.TubeGeometry(path, count * 2, 0.32, 8, true); geos.push(cord); const band = new T.Mesh(cord, tape); band.frustumCulled = false; group.add(band);
    // two rows of dashes from the hem it came out of to the zip it takes with it, at its widest
    const across = mod.kind === "sleeve" ? (q) => q[1] : (q) => q[0], ends = [edge.reduce((a, b) => (across(b) > across(a) ? b : a)), edge.reduce((a, b) => (across(b) < across(a) ? b : a))];
    const dash = new T.CylinderGeometry(0.2, 0.2, 1.2, 8); geos.push(dash);
    for (const e of ends) for (let d = from + 1; d < cm - 1.4; d += 2.1) { const k = new T.Mesh(dash, chalk); k.position.set(...e).addScaledVector(dir, d + 0.6); k.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up); group.add(k); }
  }
  return { group, dispose() { for (const g of geos) g.dispose(); for (const m of [steel, tape, chalk]) m.dispose(); } };
}

/** The mannequin without some of its parts, and without the points that hide(name, x, y, z) picks. */
export function bodyWithout(geo, names, hide = null) {
  const P = geo.attributes.position.array, I = geo.index.array, off = new Uint8Array(P.length / 3), out = [];
  for (const r of geo.userData.parts || []) for (let i = r.start; i < r.start + r.count; i++) if (names.includes(r.name) || (hide && hide(r.name, P[3 * i], P[3 * i + 1], P[3 * i + 2]))) off[i] = 1;
  for (let t = 0; t < I.length; t += 3) if (!off[I[t]] || !off[I[t + 1]] || !off[I[t + 2]]) out.push(I[t], I[t + 1], I[t + 2]);
  const g = geo.clone(); g.setIndex(out); g.userData = { ...geo.userData, cut: true }; return g; // (cut: the stage leaves this one as it is)
}

/** The box (cm) round the drawn cloth of some meshes, as seen from the front turned by yaw degrees. */
export function reachOf(meshes, yaw) {
  const a = (yaw * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const m of meshes) { const P = m.geometry.attributes.position.array; for (const i of drawn(m.geometry)) { const x = P[3 * i] * c - P[3 * i + 2] * s, y = P[3 * i + 1]; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); } }
  return b;
}
