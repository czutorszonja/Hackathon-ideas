// Dresses a marketplace design on the stage: finds its recipe, gives the cloth its fullness, and
// makes its print, its artwork and its trims (decor-kit.js). Used only by preview3d.js.
import { Kit, printCanvas, artCanvas, laceCanvas, vec } from "./decor-kit.js";
import { tops } from "./decor/tops.js";
import { sleeves } from "./decor/sleeves.js";
import { skirts } from "./decor/skirts.js";
import { trousers } from "./decor/trousers.js";

const RECIPES = { ...tops, ...sleeves, ...skirts, ...trousers };
export const decorated = Object.freeze(Object.keys(RECIPES));

/** The recipe for a piece on the stage (its uid is "mk-<design>-<part>"), or null. */
export function recipeFor(uid) {
  const m = /^mk-(.+)-(\d)$/.exec(String(uid || ""));
  return m && Object.hasOwn(RECIPES, m[1]) ? { id: m[1], ...RECIPES[m[1]] } : null;
}

/** Where a sleeve's shoulder seam sits, by angle round the arm (so fullness starts at the seam). */
function capOf(kit) {
  const { P, frames: [f] } = kit.surface, bins = new Array(24).fill(Infinity), slot = (a) => ((Math.floor(((a / (Math.PI * 2)) + 1) * 24) % 24) + 24) % 24;
  for (let i = 0; i < P.length; i += 3) {
    if (P[i] * f.side < 0) continue; const d = vec.sub([P[i], P[i + 1], P[i + 2]], f.o), k = slot(Math.atan2(vec.dot(d, f.out), d[2])), t = vec.dot(d, f.down); if (t < bins[k]) bins[k] = t;
  }
  for (let i = 0; i < 24; i++) if (bins[i] === Infinity) bins[i] = 0;
  return (a) => { const x = ((a / (Math.PI * 2)) + 1) * 24 - 0.5, i = Math.floor(x), q = x - i, at = (n) => bins[((n % 24) + 24) % 24]; return at(i) * (1 - q) + at(i + 1) * q + 0.6; };
}

/** Where the visible cloth of a skirt or trousers begins, by angle round the body. */
function topOf(kit) {
  const { P, I } = kit.surface, n = 48, bins = new Array(n).fill(-Infinity);
  for (const v of I) { const k = ((Math.floor(((Math.atan2(P[3 * v], P[3 * v + 2] + 0.8) / (Math.PI * 2)) + 1) * n) % n) + n) % n; if (P[3 * v + 1] > bins[k]) bins[k] = P[3 * v + 1]; }
  const at = (i) => bins[((i % n) + n) % n], low = bins.map((_, i) => Math.min(at(i - 1), at(i), at(i + 1)) - 0.6), soft = low.map((v, i) => Math.min(v, (low[(i + n - 1) % n] + v + low[(i + 1) % n]) / 3));
  return (a) => { const x = ((a / (Math.PI * 2)) + 1) * n - 0.5, i = Math.floor(x), q = x - i, g = (j) => soft[((j % n) + n) % n]; return g(i) * (1 - q) + g(i + 1) * q; };
}

/** The piece's mesh with the recipe's fullness in it (a copy; the built mesh is never changed). */
export function shaped(mod, recipe, THREE, above = null) {
  const moves = recipe && (typeof recipe.shape === "function" ? recipe.shape(mod.kind) : recipe.shape); if (!moves || !moves.length) return mod;
  const src = mod.mesh, kit = new Kit({ mod, positions: src.positions, normals: src.normals, THREE, cloth: null });
  if (mod.kind === "sleeve") kit.capAt = capOf(kit); else if (/-base$/.test(mod.kind)) kit.topAt = topOf(kit); else if (above) kit.topAt = above;
  const go = (p) => moves.reduce((q, f) => f(q, kit), p), e = 0.05;
  const move = (pos, nrm) => {
    const P = new Float32Array(pos.length), N = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
      const p = [pos[i], pos[i + 1], pos[i + 2]], q = go(p); P.set(q, i); if (!nrm) continue;
      const a = vec.sub(go([p[0] + e, p[1], p[2]]), q), b = vec.sub(go([p[0], p[1] + e, p[2]]), q), c = vec.sub(go([p[0], p[1], p[2] + e]), q);
      let n = vec.add(vec.add(vec.cross(b, c).map((v) => v * nrm[i]), vec.cross(c, a), nrm[i + 1]), vec.cross(a, b), nrm[i + 2]); n = vec.unit(n); N.set(n, i);
    }
    return { positions: P, normals: nrm ? N : undefined };
  };
  const trims = Object.fromEntries(Object.entries(mod.trims || {}).map(([k, t]) => [k, t && t.positions ? { ...t, ...move(t.positions, t.normals) } : t]));
  return { ...mod, mesh: { ...src, ...move(src.positions, src.normals) }, trims, topAt: kit.topAt };
}

/** Everything the recipe adds to a (shaped) piece: { art, pieces, coords }. */
export function dressing(mod, recipe, THREE) {
  const { positions, normals } = mod.mesh, kit = new Kit({ mod, positions, normals, THREE, seed: recipe.id.length * 7 + recipe.id.charCodeAt(0) });
  const own = (v) => (typeof v === "function" && v.length === 0 ? v() : v), art = own(recipe.art), out = { art: null, pieces: [], coords: null };
  if (art && (!art.parts || art.parts.includes(mod.kind))) {
    out.art = { ...artCanvas(art, kit), metal: art.metal || 0, relief: art.relief || 0, rough: art.rough ?? -1 };
    const C = out.coords = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      if (!out.art.arm) { C[i] = positions[i]; C[i + 1] = positions[i + 1]; C[i + 2] = positions[i + 2] + 0.8; continue; }
      const f = kit.frames[positions[i] < 0 && kit.frames[1] ? 1 : 0], d = vec.sub([positions[i], positions[i + 1], positions[i + 2]], f.o); C[i] = vec.dot(d, f.out); C[i + 1] = vec.dot(d, f.down); C[i + 2] = d[2];
    }
  }
  if (recipe.build) { recipe.build(kit); out.pieces = kit.pieces(); }
  return out;
}

const cache = new Map();
/** A recipe's repeating print on this cloth colour (kept: a visitor goes back and forth between colours). */
export function printTexture(recipe, base, THREE, anisotropy) {
  const key = recipe.id + base; if (cache.has(key)) return cache.get(key);
  const t = new THREE.CanvasTexture(printCanvas(recipe.print, base)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
  t.repeat.set(1 / recipe.print.size[0], 1 / recipe.print.size[1]); cache.set(key, t); return t;
}
export function artTexture(art, THREE, anisotropy) {
  const t = new THREE.CanvasTexture(art.canvas); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = anisotropy; if (art.round) t.wrapS = THREE.RepeatWrapping; return t;
}
const mats = new Map();
/** The material for a trim, shared between garments. */
export function trimMaterial(m, THREE) {
  const key = JSON.stringify(m); if (mats.has(key)) return mats.get(key);
  const color = new THREE.Color(m.lace && typeof m.lace === "string" ? m.lace : m.color || "#ffffff"), mat = new THREE.MeshPhysicalMaterial({ color, roughness: m.rough ?? 0.6, metalness: m.metal || 0, side: THREE.DoubleSide, envMapIntensity: m.metal ? 1 : 0.8 });
  if (m.sheen) { mat.sheen = m.sheen; mat.sheenRoughness = 0.4; mat.sheenColor.copy(color).lerp(new THREE.Color("#ffffff"), 0.4); }
  if (m.coat) { mat.clearcoat = m.coat; mat.clearcoatRoughness = 0.2; }
  if (m.alpha) { mat.transparent = true; mat.opacity = m.alpha; }
  if (m.lace) { const t = new THREE.CanvasTexture(laceCanvas("#ffffff", m)); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; mat.alphaMap = t; mat.alphaTest = 0.36; mat.roughness = 0.85; }
  mat.shadowSide = THREE.DoubleSide; mats.set(key, mat); return mat;
}

/** The nearest cloth point to every point of a trim, so trims swing with the cloth they are sewn to. */
export function anchorsOf(pos, cloth) {
  const cell = 2.5, key = (x, y, z) => Math.floor(x / cell) + "," + Math.floor(y / cell) + "," + Math.floor(z / cell), grid = new Map();
  for (let i = 0; i < cloth.length; i += 3) { const k = key(cloth[i], cloth[i + 1], cloth[i + 2]); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i / 3); }
  const out = new Int32Array(pos.length / 3); let last = 0;
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let best = -1, near = Infinity;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) for (const v of grid.get(key(x + dx * cell, y + dy * cell, z + dz * cell)) || []) { const d = (cloth[3 * v] - x) ** 2 + (cloth[3 * v + 1] - y) ** 2 + (cloth[3 * v + 2] - z) ** 2; if (d < near) { near = d; best = v; } }
    out[i / 3] = best < 0 ? last : (last = best);
  }
  return out;
}
