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
import { hang, cutOut, photograph, PLATES as HANG_PLATES } from './hanger.js';
import { CLEAR, EXTENSION, PAPER, armsOut, bodyWithout, ghost, reachOf, takeOff, topEdges, wayOf, zipOf } from './apart.js';
import { FEET_CM, FLOOR_HEM_CM } from './tailor-hang.js';
import { buildOutfit, bodyGirths, changedGirths, outfitFitReport, prepareMotion, applyOutfitMotion, wornDrafts, proofCut } from './garment-mesh.js';
import { finishTextures, finishesReady, FINISHES, ALL_FINISHES, reliefMetal } from './chrome-prints.js';
import { softboxEnvironment, makeBackdrop } from './luxe-studio.js';
import { applyFigureSurface, figureGeometryParam, normalizeFigure } from './display-figure.js';
import { pieceByUid } from './capsule.js';
import { gradeOf } from './grade.js';
import { recipeFor, studioRecipe, shaped, tucked, dressing, printTexture, artTexture, trimMaterial, anchorsOf } from './decor.js';
import { needlework, trims as sewnTrims } from './needlework.js';
import { decorFor } from './decoration.js';
import { Kit, lerp } from './decor-kit.js';
import { CAPSULE_CLOTH } from './cloth.js';
import { clothFor, clothTextures, onCloth, CLOTH_LIGHT } from './decor-cloth.js';
import { WORN, buildAccessory, clothOfFaces, notionsFor } from './accessories.js';
import { wearAccessories } from './accessory-wear.js';
import { photograph as photographAccessory } from './accessory-photo.js';

const TOILE = '#EFEAE0'; // what a design is shown with but not sold with: undyed calico
const MANNEQUIN_COLOR = '#AC9D87'; // a dressmaker's form: natural linen canvas over the whole figure, whatever is worn
const SCAN_COLOR = '#D6D1CA';      // neutral matte for body scans
// The capsule: swatch hex -> stage albedo, measured so the rendered cloth reads as
// the swatch. Ink is lifted (folds and seams read, not a flat black), Oxblood deepened and browned
// (it rendered cherry), Camel browned and desaturated (it rendered mustard), Pearl a touch cooler.
// (C2B) slightly richer than method A (the founder preferred A's colour to Blender's faded look),
// recalibrated for the new light (full room light on the cloth, vertex AO in the folds): Camel
// browner and a touch more saturated (never mustard), Ink deep with readable folds, Pearl clean
// (neither cream nor chalk), Oxblood a deep burgundy-brown.
export const STAGE_ALBEDO = Object.freeze({
  '#16181C': '#1D1F23', // Ink (CFA: a touch deeper, black wool with a soft rim, not charcoal felt)
  '#581213': '#432628', // Oxblood (C4A: off red-brown toward burgundy-brown, hue just under red)
  '#A47B52': '#A47E5A', // Camel (CFA: browner and richer, toward method A: about L 55 / C 30 on screen; still 9 L* apart from the clay figure #7E6A5E)
  '#E6E3DE': '#E8EAEA', // Pearl (CFA: clean, not cream)
});
/**
 * (C2B, shading.md §3.2) the stage's calibration of a finish, over chrome-prints FINISHES: wool
 * crepe reads as matte wool, not rubber: specular 0.9 (F0 about 0.036, a wool fibre), a broad
 * sheen in the face's own colour that dark faces keep (black wool's signature is its sheen rim),
 * and the normal path (micro + hand normal, Toksvig, mottle) at normalScale.
 */
export const CLOTH_CALIBRATION = Object.freeze({
  crepe: Object.freeze({ rough: 0.86, spec: 0.9, sheen: 0.7, sheenRough: 0.55, normalScale: 0.22, hand: 1, mottle: 1, roughTile: 1 }),
  // (polish) soft lustre, the Remnant Room's sheen fabrics (viscose challis, silk crepe de chine,
  // cupro, cotton sateen): the crepe's normal path with a gentler pebble, a little smoother and a
  // touch more specular, so a faint soft highlight shows on the folds; no anisotropy, so never a
  // hard streak (the satin preset read as plastic: rust viscose came out bright, glossy orange)
  lustre: Object.freeze({ rough: 0.72, spec: 1, sheen: 0.75, sheenRough: 0.5, normalScale: 0.16, hand: 1, mottle: 0.8, roughTile: 1 }),
});
const DEFAULT_FABRIC = { color: '#adb1b6', sheen: 0.35, pattern: null };
const MOTIONS = ['still', 'sway', 'walk'];
const NEUTRAL_HEX = '#3A3F47'; // graphite: the options strip shows every option in it, on a #E6DAC8 ground, so cut and volume read at phone size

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
  // (C2B) the hemisphere fill is at most 0.05: unshadowed, unoccluded light that no AO can touch
  studio: Object.freeze({ hemi: 0.05, key: 1.9, rim: 1.0, fill: 0.2, env: 1.0, exposure: 1.0 }),
  rim: Object.freeze({ hemi: 0.05, key: 1.25, rim: 2.0, fill: 0.15, env: 0.9, exposure: 1.02 }),
  soft: Object.freeze({ hemi: 0.05, key: 0.9, rim: 0.6, fill: 0.4, env: 1.15, exposure: 1.02 }),
  // soft side light (BUILD C1): a soft key from camera-right front (52 degrees round from the
  // front view, 40 degrees up), so the wearer-left hip is lit and raked; fill 0.3 at most of the
  // key's side; the softbox room is turned with the key (envYawDeg) and dimmed, so its own big
  // panel does not fill the shadow side back in. Fixed in the world: every same-side comparison
  // is lit the same way. (C2B: env 0.62 -> 0.5 with the full room light on the cloth, so matte
  // still reads about L* 50.)
  'soft-side': Object.freeze({ hemi: 0.05, key: 2.3, rim: 0.4, fill: 0.3, env: 0.5, exposure: 1.0, keyAzDeg: 52, keyElDeg: 40, envYawDeg: 97 }),
});
/** Where the key stands when a light preset does not say (high front left, as the studio light). */
const KEY_POS = Object.freeze([-85, 300, 230]);
/** Where the fill stands when a light preset does not say (low front right). */
const FILL_POS = Object.freeze([190, 70, 160]);
/** The stage field behind the figure (BUILD C1): a mid warm grey, wall then floor. */
export const STAGE_FIELD = Object.freeze(['#F8F0E2', '#EDE1CE']);
/**
 * Matte (setPreview({material:'matte'})): every garment face and every hardware piece in one
 * matte mid grey, about L* 50 under the soft side light, so cut and drape are judged without
 * colour or shine (at least 20 L* from the field and from the figure).
 */
export const MATTE_HEX = '#8D8984';
/** Named stage shots (setPreview({shot}), snapshot(shot)). */
export const STAGE_SHOTS = Object.freeze(['front', 'three', 'side', 'back', 'closeup']);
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
/**
 * Finish ids of the design vocabulary (finishes.js: matte, lame, satin, duchess, crepe, leather)
 * by id string: every one but matte is a luxe material of the same name; matte is the plain face.
 */
const FINISH_ALIAS = Object.freeze({ matte: 'plain' });
/** The stage material for a design finish id; an unknown id falls back to matte (plain). */
export function stageFinish(id) {
  if (typeof id !== 'string') return 'plain';
  if (Object.prototype.hasOwnProperty.call(FINISH_ALIAS, id)) return FINISH_ALIAS[id];
  return PRINTS.includes(id) ? id : 'plain';
}
/**
 * A face's finish id: its design `finish` (stageFinish: unknown ids are matte), else its
 * `material` (luxe names) or its `print`; else plain.
 */
const finishId = (f) => (f && typeof f.finish === 'string' ? stageFinish(f.finish)
  : [f && f.material, f && f.print].find((x) => PRINTS.includes(x)) || 'plain');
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
/** A finish's stage light: chrome-prints FINISHES with the stage calibration over it (CLOTH_CALIBRATION). */
export function finishLight(print) {
  const f = FINISHES[print] || FINISHES.plain;
  const cal = CLOTH_CALIBRATION[print];
  return cal ? { ...f, ...cal, calibrated: true } : f;
}
/** How much of the vertex AO also reaches the key's direct diffuse (the rest: indirect light only). */
const AO_DIRECT = 0.35;
const INNER_AO = 0.7; // (CFA) the inner face's soft occlusion (a lighter inside showed through the waistcoat V)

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
// Stage modules: identity, geometry key, material groups (BUILD C1)
// ---------------------------------------------------------------------------

/**
 * Who each built module is: its draft's `uid` when it has one (explicit), else
 * `<kind>#<n>` (the n-th module of that kind). modules: [{kind}] in draft order.
 */
export function moduleIds(modules, drafts = []) {
  const seen = new Map();
  return modules.map((m, i) => {
    const d = drafts[i] || {};
    const kind = (m && m.kind) || d.kind || 'module';
    const n = seen.get(kind) || 0;
    seen.set(kind, n + 1);
    const u = d.uid;
    return u != null && u !== '' ? { uid: String(u), explicit: true } : { uid: `${kind}#${n}`, explicit: false };
  });
}

/**
 * A key for a module mesh's geometry (positions to 0.001 cm, triangles, reverse panels and
 * groups): two builds with the same key draw exactly the same cloth.
 */
export function geometryKey(mesh) {
  if (!mesh || !mesh.positions) return '';
  let h = 2166136261 >>> 0;
  const mix = (v) => { h ^= v; h = Math.imul(h, 16777619) >>> 0; };
  const P = mesh.positions;
  for (let i = 0; i < P.length; i++) mix(Math.round(P[i] * 1000) | 0);
  const I = mesh.indices || [];
  mix(I.length);
  for (let i = 0; i < I.length; i += 7) mix(I[i]);
  const F = mesh.faceSwap;
  if (F) for (let i = 0; i < F.length; i++) if (F[i] > 0.5) mix(i);
  for (const g of meshGroups(mesh) || []) { mix(g.start); mix(g.count); mix(g.materialIndex); }
  return `${P.length}:${I.length}:${h.toString(16)}`;
}

/**
 * The material groups of a module mesh, or null when it has none. The garment module may name
 * an edge band (BUILD C1: group 1, always side 1, a rolled edge): mesh.groups
 * [{start, count, materialIndex}] (index ranges, materialIndex 0 cloth, 1 edge band) or
 * mesh.edgeBand {start, count}. Gaps are filled with group 0, so every triangle is drawn.
 */
export function meshGroups(mesh) {
  if (!mesh || !mesh.indices) return null;
  const n = mesh.indices.length;
  let gs = Array.isArray(mesh.groups) ? mesh.groups : (mesh.edgeBand ? [{ ...mesh.edgeBand, materialIndex: 1 }] : null);
  if (!gs) return null;
  gs = gs.map((g) => ({ start: Math.max(0, Math.floor(Number(g.start) || 0)), count: Math.max(0, Math.floor(Number(g.count) || 0)), materialIndex: g.materialIndex === 1 ? 1 : 0 }))
    .filter((g) => g.count > 0 && g.start < n)
    .map((g) => ({ ...g, start: g.start - (g.start % 3), count: Math.min(g.count - (g.count % 3), n - g.start + (g.start % 3)) }))
    .sort((a, b) => a.start - b.start);
  if (!gs.some((g) => g.materialIndex === 1)) return null;
  const out = []; let at = 0;
  for (const g of gs) {
    if (g.start < at) continue; // overlapping ranges: the first wins
    if (g.start > at) out.push({ start: at, count: g.start - at, materialIndex: 0 });
    out.push(g); at = g.start + g.count;
  }
  if (at < n) out.push({ start: at, count: n - at, materialIndex: 0 });
  return out;
}

/** Polylines of one join ring ({row} closed; {front, back, points, polyline} open) as [[x,y,z]...] lists. */
/**
 * (C2B, K7) A module mesh's soft AO per vertex (garment-mesh `aoShade`, in [0.55, 1]) as a
 * Float32Array of one value per vertex, clamped to [0, 1]; null when missing or the wrong length
 * (the shader then compiles without it: no AO, never black).
 */
/**
 * (C4A) The zip tape's tone: the factor on a face's (linear) albedo that sets the tape `dL` L* off
 * the face: darker on a light face (Pearl, Camel), lighter on a dark one (Ink, Oxblood), so the
 * tape reads as a fine seam on every face and never as a stripe. Hex in, factor out.
 */
export const ZIP_TONE_L = 2; // (was 6: with the zips concealed the join is a seam in the face's own colour)
// (CFA) on a light or mid face (Pearl, Camel) the tape sits only this far off: at 6 it sliced the
// Camel pencil into two boxes at full-figure size (Ink and Oxblood keep ZIP_TONE_L lighter)
export const ZIP_TONE_L_LIGHT = 3;
export function zipToneK(hex, dL = null) {
  const h = String(hex || '').replace('#', '');
  if (!/^[0-9a-f]{6}$/i.test(h)) return 1;
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [0, 2, 4].map((i) => lin(parseInt(h.slice(i, i + 2), 16) / 255));
  const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  if (Y <= 1e-6) return 1;
  const L = Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y;
  const Lt = L < 35 ? L + (dL ?? ZIP_TONE_L) : L - (dL ?? ZIP_TONE_L_LIGHT);
  const Yt = Lt > 8 ? ((Lt + 16) / 116) ** 3 : Lt * (27 / 24389);
  return Yt / Y;
}

/**
 * (CFA) The highlight's strength on one face: the warm lift (emissive, linear) is capped so the face
 * rises at most HIGHLIGHT_MAX_DL L* (shaded about STAGE_LIGHT_K of its albedo on the stage). On a
 * light face the full lift reads as a faint glow; on Ink the same lift turned a swapped-in leg mid
 * grey (the judge's "grey ghost leg"). Linear face albedo luminance and the full lift in; the factor
 * (0..1) on the lift out.
 */
export const HIGHLIGHT_MAX_DL = 8;
const STAGE_LIGHT_K = 0.5;
export function highlightScale(albedoY, liftY) {
  if (!(liftY > 0)) return 0;
  const y0 = Math.max(0, albedoY) * STAGE_LIGHT_K;
  const L0 = y0 > 216 / 24389 ? 116 * Math.cbrt(y0) - 16 : (24389 / 27) * y0;
  const Lt = L0 + HIGHLIGHT_MAX_DL;
  const yt = Lt > 8 ? ((Lt + 16) / 116) ** 3 : Lt * (27 / 24389);
  return Math.min(1, Math.max(0, (yt - y0) / liftY));
}

export function aoShadeOf(mesh) {
  if (!mesh || !mesh.positions) return null;
  const a = mesh.aoShade || (mesh.attributes && mesh.attributes.aoShade);
  const arr = a && (a.array || a);
  const n = mesh.positions.length / 3;
  if (!arr || typeof arr.length !== 'number' || arr.length !== n) return null;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = Number(arr[i]); out[i] = Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1; }
  return out;
}

/** (FU1A) how far a base piece's lit join ring stands off its hem (cm; at most 0.3) */
const APART_RING_OFF_CM = 0.25;
/**
 * (FU1A) A closed join ring as a smooth lit tube: two Laplacian passes, each point pushed `off` cm
 * out from the ring's centre within the ring's own plane (Newell normal), so it hugs that hem.
 */
export function glowLoopPoints(points, off, cloth = null) {
  const n = points.length;
  let pts = points.map((p) => [p[0], p[1], p[2]]);
  for (let pass = 0; pass < 2; pass++) pts = pts.map((p, i) => { const a = pts[(i + n - 1) % n]; const b = pts[(i + 1) % n]; return [0, 1, 2].map((o) => 0.5 * p[o] + 0.25 * (a[o] + b[o])); });
  const c = [0, 1, 2].map((o) => pts.reduce((s, p) => s + p[o], 0) / n);
  const nn = [0, 0, 0];
  for (let i = 0; i < n; i++) { const a = pts[i]; const b = pts[(i + 1) % n]; nn[0] += (a[1] - b[1]) * (a[2] + b[2]); nn[1] += (a[2] - b[2]) * (a[0] + b[0]); nn[2] += (a[0] - b[0]) * (a[1] + b[1]); }
  const nl = Math.hypot(nn[0], nn[1], nn[2]) || 1; nn[0] /= nl; nn[1] /= nl; nn[2] /= nl;
  // the ring plane's frame (u, w) about the centre
  const u0 = Math.abs(nn[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const U = cr(nn, u0); const ul = Math.hypot(...U) || 1; U[0] /= ul; U[1] /= ul; U[2] /= ul; const W = cr(nn, U);
  // fitted to the cloth: per angle round the centre, the outermost cloth within 1.2 cm of the ring's
  // plane (and near the ring: never the other leg), so the light hugs that hem (at most `off` over it)
  const NB = 72; let fit = null;
  if (cloth && cloth.length) {
    const rMean = pts.reduce((q, p) => q + Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]), 0) / n;
    fit = new Float64Array(NB).fill(-1);
    for (let v = 0; v < cloth.length; v += 3) {
      const d = [cloth[v] - c[0], cloth[v + 1] - c[1], cloth[v + 2] - c[2]];
      if (Math.abs(dot(d, nn)) > 1.2) continue;
      const a = dot(d, U); const b = dot(d, W); const r = Math.hypot(a, b);
      if (r > rMean * 1.25 || r < rMean * 0.6) continue;
      const k = Math.floor(((Math.atan2(b, a) + Math.PI) / (2 * Math.PI)) * NB) % NB;
      if (r > fit[k]) fit[k] = r;
    }
  }
  return pts.map((p) => {
    const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; const dn = dot(d, nn);
    const r = [d[0] - dn * nn[0], d[1] - dn * nn[1], d[2] - dn * nn[2]]; const rl = Math.hypot(r[0], r[1], r[2]) || 1;
    let R = rl + off;
    if (fit) {
      const k = Math.floor(((Math.atan2(dot(r, W), dot(r, U)) + Math.PI) / (2 * Math.PI)) * NB) % NB;
      let best = -1; for (let j = -1; j <= 1; j++) best = Math.max(best, fit[(k + j + NB) % NB]);
      if (best > 0) R = Math.min(rl + 1, Math.max(rl - 1.5, best)) + off; // (never off to other cloth across the plane)
    }
    return [c[0] + dn * nn[0] + (r[0] / rl) * R, c[1] + dn * nn[1] + (r[1] / rl) * R, c[2] + dn * nn[2] + (r[2] / rl) * R];
  });
}
function glowLoop(points, off, cloth) {
  const pts = glowLoopPoints(points, off, cloth).map(([x, y, z]) => new THREE.Vector3(x, y, z));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true, 'centripetal'), Math.min(400, Math.max(32, pts.length * 3)), 0.32, 6, true);
}

export function ringPolylines(ring) {
  if (!ring || typeof ring !== 'object') return [];
  const pts = (a) => {
    if (!a || typeof a.length !== 'number' || !a.length) return null;
    if (Array.isArray(a[0])) return a.filter((p) => p.length >= 3 && p.every(Number.isFinite)).map((p) => [p[0], p[1], p[2]]);
    if (a.length % 3) return null;
    const out = [];
    for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2]]);
    return out.every((p) => p.every(Number.isFinite)) ? out : null;
  };
  const out = [];
  for (const [k, closed] of [['row', true], ['front', false], ['back', false], ['points', false], ['polyline', false]]) {
    const p = pts(ring[k]);
    if (p && p.length >= 2) out.push({ id: k, closed, points: p });
  }
  return out;
}

/** A module's anchors as [{id, point, normal|null}] (module.anchors or module.mesh.anchors; array or {id: {point, normal}}). */
export function moduleAnchors(mod) {
  const src = (mod && (mod.anchors || (mod.mesh && mod.mesh.anchors))) || null;
  if (!src) return [];
  const list = Array.isArray(src) ? src : Object.entries(src).map(([id, a]) => ({ id, ...(Array.isArray(a) ? { point: a } : a) }));
  return list.filter((a) => a && a.id && Array.isArray(a.point) && a.point.length >= 3 && a.point.slice(0, 3).every(Number.isFinite))
    .map((a) => ({ id: String(a.id), point: a.point.slice(0, 3), normal: Array.isArray(a.normal) && a.normal.length >= 3 ? a.normal.slice(0, 3) : null }));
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
/** The display figure stands flat on its own feet: no heel, no shoe. */
export const DISPLAY_HEEL_CM = 0;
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
  return { ...base, ...(base.underbust ? { underbust: base.underbust * (g.bust / p.bust) } : {}), bust: g.bust, waist: g.waist, hip: g.hip, upperArm: g.upperArm, thigh: g.thigh };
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
    setPreview: () => ({ display: opts.display === 'workshop' ? 'workshop' : 'luxe', material: 'finished', light: 'studio', shot: 'front' }),
    setModuleFace: () => false,
    showWhole: noop,
    highlight: () => null,
    showJoins: () => [],
    anchors: () => [],
    onPick: () => noop,
    pickAt: () => null,
    getFitReport: report,
    flush: noop,
    resetView: noop,
    setView: () => 'front',
    snapshot: (o) => (typeof o === 'string' ? Promise.resolve(null) : null),
    setOutline: () => false,
    renderShot: () => null,
    explodeLook: () => Promise.resolve([]), showFigure: () => true,
    setPose: () => false,
    renderLookShots: () => [], renderPieces: () => null, renderHung: () => null,
    renderAccessory: () => null, setAccessories: () => [], getAccessories: () => [],
    renderSwatch: () => null,
    meshHash: () => '',
    whenReady: () => Promise.resolve(),
    dispose: noop,
  };
}

function clampDelta(d) { return THREE.MathUtils.clamp(Number(d) || 0, -30, 30); }

/**
 * (C2B, shading.md §3.3) the display figure's shader: the cavity AO baked per body in mannequin.js
 * (aoShade: armpits, under the bust, between the legs) times the ring shade the stage writes after
 * every outfit build (ringShade: the skin just outside a neckline, armhole or hem darkens, a contact
 * shadow), both in the indirect light and a share of the direct; and a faint gesso normal (0.3 cm,
 * amplitude 0.02 since CFA, was 0.04) that fades out before it can shimmer. Both attributes always exist on the stage
 * figure (ensureFigureAttributes); a geometry without them falls back to 1 (SZ_FIG_AO undefined).
 */
const FIG_BOUNCE = 0.3; // (FU1A) the up-bounce on the figure's downward faces, as a share of its albedo
// (FU2A) the head's lowest diffuse light, as a share of its albedo (the lit neck's level): under the
// jaw and at the back of the head the light is raised to it, so the head reads one even clay tone
const FIG_HEAD_MIN = 1.12;
// (CU3 repair 2) the figure's depth is pushed back by this share of its own depth slope (one pixel's
// worth: glPolygonOffset factor, no constant units). A multisampled software rasteriser (SwiftShader,
// which draws every still and card here, and Chrome's own fallback where the GPU is blocked) takes
// each sample's depth from the pixel's centre, so on the steep top of the shoulder the skin, 0.4-0.9
// cm under the cloth, won one of the four samples in a pixel column wherever a skin triangle's plane
// ran nearer at the centre than at the sample: a 1-2 px light (skin-tinted) tick down the cap of the
// crew top in the card pose (9°, wearer-right front cap). Measured: gone from 0.5 (the
// samples lie 0.375 px off centre); 1 leaves a margin. Cloth over cloth is untouched; only where the
// cloth and the skin lie within a pixel's depth of each other can the order change, to the cloth
const FIG_DEPTH_SLOPE = 1;
// The dressmaker's form: the whole figure is covered in linen canvas, always, with its seams (centre front and back,
// princess lines, sides, armholes, neck) and a waist tape. szFormAt: waist, crotch, armhole line, neck seam (cm).
const armTube = () => ({ szTubeO: { value: new THREE.Vector3() }, szTubeW: { value: new THREE.Vector3(0, -1, 0) }, szTubeS: { value: new THREE.Vector4(0, 0, 0, 0) }, szTubeU: { value: 0 } });
/**
 * tube: a sleeve being pulled on (origin and direction on the x > 0 side; along it, where it is as narrow as a hand and where
 * it ends; which arms). The arm inside it is drawn thin there, so a hand never shows through a narrow cuff, and a little
 * thinner (szTubeU) from its opening down. to = 0: no sleeve on its way.
 */
function figureShader(mat, tube = armTube()) {
  const form = mat.userData.form || (mat.userData.form = { szFormAt: { value: new THREE.Vector4(110, 83, 17.4, 147) } });
  mat.polygonOffset = true; mat.polygonOffsetFactor = FIG_DEPTH_SLOPE; mat.polygonOffsetUnits = 0;
  mat.defines = { ...(mat.defines || {}), SZ_FIG_AO: '', SZ_GESSO: '', FIG_BOUNCE: FIG_BOUNCE.toFixed(3), FIG_HEAD_MIN: FIG_HEAD_MIN.toFixed(3) };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, form, tube);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSzNor;\nattribute float aoShade;\nattribute float ringShade;\nattribute float headLift;\nvarying float vSzAo;\nvarying float vSzHead;\nvarying vec3 vSzObj;\nuniform vec3 szTubeO; uniform vec3 szTubeW; uniform vec4 szTubeS; uniform float szTubeU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSzAo = mix( aoShade, 1.0, 0.45 ) * ringShade;\n  vSzHead = headLift;\n  vSzObj = position;\n  vSzNor = normal;\n  if ( szTubeS.y > 0.0 && ( position.x > 0.0 ? szTubeS.z : szTubeS.w ) > 0.5 ) { vec3 q = vec3( abs( position.x ), position.yz ) - szTubeO; float s = dot( q, szTubeW ); vec3 r = q - s * szTubeW; float d = length( r );\n    if ( d < 11.5 ) { r *= ( 1.0 - smoothstep( 9.5, 11.5, d ) ) * max( 0.65 * smoothstep( szTubeS.x, szTubeS.x + 3.0, s ), szTubeU * smoothstep( 1.0, 8.0, s ) ) * ( 1.0 - smoothstep( szTubeS.y - 0.5, szTubeS.y + 2.5, s ) ); transformed -= vec3( position.x < 0.0 ? - r.x : r.x, r.yz ); } }');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', [
        '#include <common>',
        'varying float vSzAo;',
        'varying float vSzHead;',
        'varying vec3 vSzObj;',
        'varying vec3 vSzNor;',
        'uniform vec4 szFormAt; float szSlub = 0.0; float szSeamAt = 0.0;',
        'float szLine( float d, float w ) { float f = fwidth( d ) + 1e-4; return ( 1.0 - smoothstep( w, w + f, abs( d ) ) ) * min( 1.0, 2.4 * w / f + 0.25 ); }',
        'float szH3( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }',
        'float szN3( vec3 x ) { vec3 i = floor( x ); vec3 f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );',
        '  return mix( mix( mix( szH3( i ), szH3( i + vec3( 1, 0, 0 ) ), f.x ), mix( szH3( i + vec3( 0, 1, 0 ) ), szH3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),',
        '    mix( mix( szH3( i + vec3( 0, 0, 1 ) ), szH3( i + vec3( 1, 0, 1 ) ), f.x ), mix( szH3( i + vec3( 0, 1, 1 ) ), szH3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }',
      ].join('\n'))
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        '  {',
        '    vec3 szNo = normalize( vSzNor ); float szX = abs( vSzObj.x ), szY = vSzObj.y, szZ = vSzObj.z;',
        // the canvas: threads of uneven thickness both ways (seen from across the room), and the weave itself close up
        '    float szSide = smoothstep( 0.55, 0.75, abs( szNo.x ) ); float szU = szX * ( 1.0 - szSide ) + szZ * szSide;',
        '    float szPx = max( fwidth( szY ), 1e-4 );',
        '    float szA = szN3( vec3( szU * 0.45, szY * 4.2, 3.0 ) ) - 0.5, szB = szN3( vec3( szU * 4.2, szY * 0.45, 9.0 ) ) - 0.5;',
        '    szSlub = ( szA + szB ) * ( 1.0 - smoothstep( 0.18, 0.42, szPx ) );',
        '    float szThread = sin( szU * 44.0 ) * sin( szY * 44.0 ) * ( 1.0 - smoothstep( 0.02, 0.055, szPx ) );',
        '    diffuseColor.rgb *= 1.0 + 0.2 * szSlub + 0.1 * szThread;',
        '    float szTrunk = step( szX, szFormAt.z ) * step( szFormAt.y - 1.0, szY ), szBelowNeck = step( szY, szFormAt.w - 0.55 * szZ );',
        '    float szT = clamp( ( szY - szFormAt.x ) / 24.0, -1.0, 1.0 );',
        '    float szSeam = szTrunk * szBelowNeck * max( szLine( szX, 0.06 ), szLine( szX - ( 5.2 + 2.6 * szT * szT ), 0.06 ) );',
        '    szSeam = max( szSeam, step( szX, szFormAt.z ) * step( szY, 0.5 * ( szFormAt.x + szFormAt.w ) ) * step( 0.6, abs( szNo.x ) ) * szLine( szZ + 0.7, 0.06 ) );',
        '    szSeam = max( szSeam, step( szFormAt.x + 14.0, szY ) * szLine( szX - szFormAt.z, 0.07 ) );',
        '    szSeam = max( szSeam, step( szX, 11.0 ) * szLine( szY - szFormAt.w + 0.55 * szZ, 0.07 ) );',
        '    szSeamAt = szSeam;',
        '    diffuseColor.rgb *= 1.0 - 0.42 * szSeam;',
        '    diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.045, 0.036, 0.03 ), 0.88 * step( szX, szFormAt.z + 1.0 ) * szLine( szY - szFormAt.x, 0.45 ) );',
        '  }',
      ].join('\n'))
      .replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '  normal = normalize( normal + 0.12 * szSlub * ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );',
        '#ifdef SZ_GESSO',
        '  {',
        '    vec3 szQ = vSzObj / 0.3;',
        '    float szFw = length( fwidth( szQ ) );',
        '    float szAmp = 0.02 * ( 1.0 - smoothstep( 0.1, 0.3, szFw ) );', // (CFA) halved: blotchy in close-ups
        '    if ( szAmp > 0.0 ) {',
        '      vec3 szG = vec3( szN3( szQ ), szN3( szQ + vec3( 17.3, 5.1, 0.0 ) ), szN3( szQ + vec3( 0.0, 31.7, 9.2 ) ) ) - 0.5;',
        '      vec3 szV = normalize( ( viewMatrix * vec4( szG, 0.0 ) ).xyz );',
        '      normal = normalize( normal + szAmp * ( szV - normal * dot( szV, normal ) ) );',
        '    }',
        '  }',
        '#endif',
      ].join('\n'))
      .replace('#include <aomap_fragment>', [
        '#include <aomap_fragment>',
        '#ifdef SZ_FIG_AO',
        '  {',
        '    float szAo = clamp( vSzAo, 0.0, 1.0 );',
        '    reflectedLight.indirectDiffuse *= szAo;',
        '    float szDotNV = saturate( dot( geometryNormal, geometryViewDir ) );',
        '    reflectedLight.indirectSpecular *= computeSpecularOcclusion( szDotNV, szAo, material.roughness );',
        '#ifdef USE_SHEEN',
        '    sheenSpecularIndirect *= szAo;',
        '#endif',
        '    reflectedLight.directDiffuse *= mix( 1.0, szAo, 0.5 );',
        // (FU1A) the light bounced up from the floor and the cloth: a downward face (under the
        // jaw, the skull's underside) is lit softly instead of falling to a dark band (a hood)
        '    vec3 szWn = inverseTransformDirection( normal, viewMatrix );',
        '    reflectedLight.indirectDiffuse += material.diffuseColor * FIG_BOUNCE * smoothstep( 0.05, 0.85, - szWn.y );',
        // (FU2A) the head never falls below the neck's light (no chin band, no hood, no step at the neck)
        '    vec3 szTot = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;',
        '    reflectedLight.indirectDiffuse += clamp( vSzHead, 0.0, 1.0 ) * max( vec3( 0.0 ), material.diffuseColor * FIG_HEAD_MIN - szTot );',
        '  }',
        '#endif',
      ].join('\n'));
  };
  mat.customProgramCacheKey = () => 'szugar-figure-linen-form';
  return mat;
}

// (CFA) the contact ring shade: within 2 cm above an open edge, and never above the jaw line
const RING_ABOVE_CM = 2;
const RING_MAX_Y_K = 0.86;

/** The figure's AO attributes: a geometry without aoShade (cavity) or ringShade (contact) gets ones. */
function ensureFigureAttributes(geo) {
  const n = geo && geo.attributes && geo.attributes.position ? geo.attributes.position.count : 0;
  if (!n) return;
  for (const name of ['aoShade', 'ringShade']) {
    const a = geo.attributes[name];
    if (!a || a.count !== n) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
  }
  // (FU2A) the head's even-light mask (mannequin.js figureHeadLift); none: no lift
  const h = geo.attributes.headLift;
  if (!h || h.count !== n) geo.setAttribute('headLift', new THREE.BufferAttribute(new Float32Array(n), 1));
}

/**
 * (C2B) The skin next to a garment's open edge darkens (a neckline, an armhole, a hem): for every
 * figure vertex, the distance to the nearest open-edge vertex of the cloth (a spatial hash of
 * cells), shade = mix(0.7, 1, smoothstep(0.2, 2.6 cm, d)). (CFA) `above`: only skin up to that many cm
 * over an edge point; `maxY`: none above that height (the stage passes 2 cm and the jaw line: never on the head). Writes into `out` (Float32Array, one per
 * figure vertex). edges: [{positions (Float32Array xyz), verts (Uint32Array of open-edge vertex
 * ids)}]. Pure (exported for the tests).
 */
export function ringShadeInto(out, figurePos, edges, { reach = 2.6, inner = 0.2, floor = 0.7, above = Infinity, maxY = Infinity } = {}) {
  out.fill(1);
  const cell = reach;
  const grid = new Map();
  const key = (x, y, z) => `${x},${y},${z}`;
  let any = false;
  for (const e of edges || []) {
    if (!e || !e.positions || !e.verts) continue;
    for (const v of e.verts) {
      const x = e.positions[3 * v]; const y = e.positions[3 * v + 1]; const z = e.positions[3 * v + 2];
      if (!Number.isFinite(x + y + z)) continue;
      const k = key(Math.floor(x / cell), Math.floor(y / cell), Math.floor(z / cell));
      let arr = grid.get(k);
      if (!arr) grid.set(k, (arr = []));
      arr.push(x, y, z);
      any = true;
    }
  }
  if (!any) return out;
  const r2 = reach * reach;
  for (let i = 0; i < out.length; i++) {
    const x = figurePos[3 * i]; const y = figurePos[3 * i + 1]; const z = figurePos[3 * i + 2];
    if (y > maxY) continue;
    const cx = Math.floor(x / cell); const cy = Math.floor(y / cell); const cz = Math.floor(z / cell);
    let best = r2;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const arr = grid.get(key(cx + a, cy + b, cz + c));
      if (!arr) continue;
      for (let j = 0; j < arr.length; j += 3) {
        const dx = arr[j] - x; const dy = arr[j + 1] - y; const dz = arr[j + 2] - z;
        if (-dy > above) continue; // the skin more than `above` cm over this edge point
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < best) best = d2;
      }
    }
    if (best < r2) out[i] = floor + (1 - floor) * THREE.MathUtils.smoothstep(Math.sqrt(best), inner, reach);
  }
  return out;
}

/** The vertices on a triangle mesh's open edges (edges used by one triangle only), as a Uint32Array. */
export function openEdgeVertices(indices) {
  if (!indices || !indices.length) return new Uint32Array(0);
  const count = new Map();
  for (let t = 0; t + 2 < indices.length; t += 3) {
    for (let e = 0; e < 3; e++) {
      const a = indices[t + e]; const b = indices[t + ((e + 1) % 3)];
      const k = a < b ? a * 4194304 + b : b * 4194304 + a;
      count.set(k, (count.get(k) || 0) + 1);
    }
  }
  const out = new Set();
  for (const [k, c] of count) if (c === 1) { out.add(Math.floor(k / 4194304)); out.add(k % 4194304); }
  return Uint32Array.from(out);
}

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
  const defaultBackdrop = STAGE_FIELD;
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
  key.position.set(...KEY_POS);
  key.castShadow = true;
  key.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -80, right: 80, top: 125, bottom: -80, near: 50, far: 700 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.25;
  key.shadow.radius = isSmall ? 5 : 12;
  key.target.position.set(0, 70, 0);
  scene.add(key, key.target);
  // rim: behind right, cool white, a fine edge on shoulders and hips
  const rim = new THREE.DirectionalLight(0xf1f4f8, LIGHT_PRESETS.studio.rim);
  rim.position.set(160, 190, -190);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xf6f3ee, LIGHT_PRESETS.studio.fill);
  fill.position.set(...FILL_POS);
  scene.add(fill);

  // contact shadow: a shadow catcher on the backdrop floor (the key's soft shadow), with a faint
  // ambient-occlusion pool under the feet; `floorMat` tints nothing (the backdrop is the floor)
  const floorMat = new THREE.ShadowMaterial({ color: 0x2a241f, opacity: 0.2, depthWrite: false });
  // The studio key throws one arm's shadow across the head's. On the floor the same shadow is turned to fall further behind
  // the figure, so head, arms and body all show: what a height of 1 cm shifts it by (across, back), as the key has it and as
  // it is drawn. The light on the figure stays as it is; a preset with a key of its own keeps its own shadow, and so does a
  // picture (lightShot): its camera is level, and a shadow straight behind the figure is hidden there but for the arms.
  const floorTurn = { value: new THREE.Vector4(-KEY_POS[0] / KEY_POS[2], 1, 0, 0.8) }; // (the key looks from KEY_POS to 70 cm up: 230 down for 230 back)
  floorMat.onBeforeCompile = (shader) => {
    shader.uniforms.floorTurn = floorTurn;
    shader.vertexShader = `uniform vec4 floorTurn;\n${shader.vertexShader.replace('#include <shadowmap_vertex>', `if ( worldPosition.z < 0.0 ) {
      float up = - worldPosition.z / floorTurn.w; worldPosition.x += up * ( floorTurn.x - floorTurn.z ); worldPosition.z = - up * floorTurn.y;
    }
    #include <shadowmap_vertex>`)}`;
  };
  const floorGeo = new THREE.CircleGeometry(330, 96); // (the shadow of a head falls about 1.1 times the figure's height away: at 160 cm the floor ended before it)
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
  // linen canvas: matte, with the faint fuzz of the cloth at grazing angles
  const mannequinMat = new THREE.MeshPhysicalMaterial({ color: MANNEQUIN_COLOR, roughness: 0.92, metalness: 0, sheen: 0.25, sheenRoughness: 0.9, sheenColor: new THREE.Color('#fff4ea'), specularIntensity: 0.25 });
  const tube = armTube();
  figureShader(mannequinMat, tube);
  const scanMat = new THREE.MeshStandardMaterial({ color: SCAN_COLOR, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  const mannequin = new THREE.Mesh(new THREE.BufferGeometry(), mannequinMat);
  let figRound = false; // (C4A) the figure drawn with the capsule's round shoulder line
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
    // (capsule proofs) a softer coat: the full clear coat mirrored the pale room and the pump read as a grey ghost
    shoe: new THREE.MeshPhysicalMaterial({ color: '#141211', metalness: 0, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.5, side: THREE.DoubleSide }),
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
  // the small accessories worn with it (setAccessories), rebuilt whenever the figure or the outfit is
  let accessoryList = [];
  const accessoryGroup = new THREE.Group(); accessoryGroup.name = 'accessories'; figure.add(accessoryGroup);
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
    // matte (setPreview({material:'matte'})): hardware in the garments' matte grey (BUILD C1)
    matte: new THREE.MeshStandardMaterial({ color: MATTE_HEX, roughness: 0.92, metalness: 0 }),
  };
  // garments drawn as finished pieces (concealed lacing, tabs and zips; seamless joins): 'luxe'
  // by default; opts.display 'workshop' shows every adjuster and zip (garment-mesh buildOutfit)
  let displayMode = opts.display === 'workshop' ? 'workshop' : 'luxe';
  // setPreview: matte or finished faces, the stage light, the stage shot (BUILD C1)
  let materialMode = 'finished';
  let lightName = 'studio';
  // per-module face out, by uid (setModuleFace, or a draft's own faceOut)
  const moduleFaceOut = new Map();
  // the camera stays where it is while the outfit is restyled (setOutfit keeps a piece)
  let holdCamera = false;
  let whole = false; // (Fit to me) the whole figure in view, whatever is worn: every change of shape shows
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
  // motion asked for, and why it is held still (nothing holds it today), or null
  let wantedMotion = motion;
  const motionLock = null;
  let amp = motion === 'still' ? 0 : 1;
  const SLOW_FRAME_MS = 100; const SLOW_FOR_MS = 2500; let slowMs = 0; let tired = false;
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
  let shownTop = 0; // the heights the camera was last framed to, in cm
  let shownBottom = 0;

  function frameCamera(force = false) {
    if (!bodyFit) return;
    if (view === 'adjusters' && frameAdjusters(force)) return;
    if (framed && userMoved && !force) return; // respect the visitor's own view
    // a restyle (a piece kept on) never moves the camera, except on the capsule cut: there every
    // look is framed head to feet, so a longer length or wider legs never run under the toolbar
    // (and except when a piece just put on reaches past what the camera shows, such as a top over a skirt)
    const hold = framed && holdCamera && !force && !proofCut();
    if (!hold) framed = true;
    if (force) userMoved = false;
    const fit = bodyFit;
    // waist-to-knee, extended to show the whole hem of longer skirts; an
    // outfit shows every module (with the head when there is a bodice)
    const hemY = skirt.visible && skirt.geometry.userData.hemY != null ? skirt.geometry.userData.hemY : fit.kneeY;
    let top = fit.waistY + 18;
    let bottom = Math.max(Math.min(fit.kneeY - 12, hemY - 9), 4);
    let halfW = 48;
    if (!skirt.visible && !(outfit && outfit.modules.length)) { // nothing on yet: the whole form
      top = fit.heightCm + 10 + figure.position.y;
      bottom = -3 - 0.09 * (top + 3);
      halfW = camera.aspect < 0.62 ? 41 : camera.aspect < 0.85 ? 50 : 58;
    } else if (outfit && outfit.modules.length) {
      const hasTop = outfit.modules.some((m) => m.type === 'bodice' || m.type === 'sleeve');
      // the whole figure, crown to feet, whatever it wears: the stage stays still from one look to the next, and the
      // bottom is padded by the toolbar's share of the stage (about 9 %), the top by the buttons', so nothing hangs behind them
      top = fit.heightCm + 10 + figure.position.y; bottom = -3 - 0.09 * (top + 3);
      // the A-pose arms need width; on a narrow (portrait) screen let the hands
      // go a little past the edges so the outfit fills the height instead
      if (hasTop) halfW = camera.aspect < 0.62 ? 41 : camera.aspect < 0.85 ? 50 : 58;
    }
    if (whole) { top = fit.heightCm + 10 + figure.position.y; bottom = -3 - 0.09 * (top + 3); halfW = 30; }
    if (hold && shownTop >= top - 2 && shownBottom <= bottom + 2) return;
    shownTop = top;
    shownBottom = bottom;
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
    return { print, colors, color: f.color || colors[0], fabric: f.fabric || null };
  }

  // (C2B) anisotropic filtering: at most 8 on a desktop, 4 on a phone (grazing views of a skirt)
  const maxAniso = () => Math.min(isSmall || coarse ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  /** A face's finish textures (shared, cached in chrome-prints.js), or null for a plain. */
  const foldShadow = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 12 });
  const stopCloth = onCloth(() => { if (!disposed) dirty = true; }); // (a cloth scan has arrived)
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
      // (C2B) the normal path: the shared hand normal and the rough + mottle tile, their uv
      // scales against the micro normal's (x hand, y rough, z the panel-scale mottle), per face
      // (y hand, z mottle, w rough tile amounts), and the inner face's share of the micro relief
      handMap: { value: whiteTex }, roughMap: { value: whiteTex },
      szUvK: { value: new THREE.Vector3(0.05, 0.375, 0.052) },
      nrm1: { value: new THREE.Vector4(0, 0, 0, 0) }, nrm2: { value: new THREE.Vector4(0, 0, 0, 0) },
      normalK2: { value: 1 },
      // (C4A) the zip tape's albedo factor per face (zipToneK); read only where SZ_ZIP is compiled
      zipK: { value: new THREE.Vector2(1, 1) },
      // (C4A) Pieces apart: a pair piece (both sleeves in one mesh) parts along each arm: the
      // offset beyond the shared move, x mirrored for the x < 0 side (SZ_SPLIT only)
      szSplit: { value: new THREE.Vector3(0, 0, 0) },
      // placed artwork on a marketplace design (decor.js): the drawing, its box (half width, low edge,
      // height, repeats round), and metal, relief, roughness, on; read only where SZ_DECOR is compiled
      // a decorated design's cloth (decor-cloth.js): the gathers' height map and scale, and how strong its light and dark is
      gatherMap: { value: whiteTex }, gatherK: { value: new THREE.Vector3(1, 1, 0) }, clothTone: { value: 0 }, clothPile: { value: 0 },
      decorMap: { value: whiteTex }, decorBox: { value: new THREE.Vector4(34, 0, 1, 0) }, decorFx: { value: new THREE.Vector4(0, 0, -1, 0) }, decorArm: { value: 0 },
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
      // (C2B) aoShade (garment-mesh, K7): soft occlusion in [0.55, 1] per vertex; compiled in
      // only when the geometry has it (SZ_AO), so a missing attribute reads as 1, never as black
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float faceSwap;\nvarying float vFaceSwap;\n#ifdef SZ_SPLIT\nuniform vec3 szSplit;\n#endif\n#ifdef SZ_AO\nattribute float aoShade;\nvarying float vAoShade;\n#endif\n#ifdef SZ_ZIP\nattribute float zipTone;\nvarying float vZipTone;\n#endif\n#ifdef SZ_CLOTH\nattribute vec3 gather;\nvarying vec3 vGather;\n#endif\n#ifdef SZ_DECOR\nattribute vec3 decorP;\nvarying vec3 vDecorP;\n#endif')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFaceSwap = faceSwap;\n#ifdef SZ_AO\n  vAoShade = aoShade;\n#endif\n#ifdef SZ_ZIP\n  vZipTone = zipTone;\n#endif\n#ifdef SZ_CLOTH\n  vGather = gather;\n#endif\n#ifdef SZ_DECOR\n  vDecorP = decorP;\n#endif\n#ifdef SZ_SPLIT\n  transformed += vec3( ( position.x < 0.0 ? -1.0 : 1.0 ) * szSplit.x, szSplit.y, szSplit.z );\n#endif');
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
          'uniform sampler2D handMap;',
          'uniform sampler2D roughMap;',
          'uniform vec3 szUvK;',
          'uniform vec4 nrm1;',
          'uniform vec4 nrm2;',
          'uniform float normalK2;',
          '#ifdef SZ_AO',
          'varying float vAoShade;',
          '#endif',
          '#ifdef SZ_ZIP',
          'uniform vec2 zipK;',
          'varying float vZipTone;',
          '#endif',
          'varying float vFaceSwap;',
          // (at the cloth's very outline a sliver of its far side faces the camera edge on: it is still the outside. Drawn
          // as the reverse, a white top with a black side 2 had a dotted black line round it)
          'float szEdge = -1.0;',
          'bool szFront() { return vFaceSwap > 0.5 ? ! gl_FrontFacing : gl_FrontFacing || szEdge > -0.12; }',
          '#ifdef SZ_CLOTH',
          'uniform sampler2D gatherMap;',
          'uniform vec3 gatherK;',
          'uniform float clothTone;',
          'uniform float clothPile;',
          'varying vec3 vGather;',
          'float szGatherH( vec2 o ) { return texture2D( gatherMap, ( vGather.xy + o ) * gatherK.xy ).b; }',
          '#endif',
          '#ifdef SZ_DECOR',
          'uniform sampler2D decorMap;',
          'uniform vec4 decorBox;',
          'uniform vec4 decorFx;',
          'uniform float decorArm;',
          'varying vec3 vDecorP;',
          // the art at a cloth point (moved by whole pixels for the relief); its colour is stored multiplied by its cover
          'vec4 szArt( vec2 px ) {',
          '  vec3 q = vDecorP + dFdx( vDecorP ) * px.x + dFdy( vDecorP ) * px.y;',
          '  float v = ( q.y - decorBox.y ) / decorBox.z; if ( decorArm > 0.5 ) v = 1.0 - v;',
          '  if ( v < 0.0 || v > 1.0 ) return vec4( 0.0 );',
          '  vec2 dv = vec2( dFdx( vDecorP.y ), dFdy( vDecorP.y ) ) / decorBox.z; float u; vec2 du;',
          '  if ( decorBox.w > 0.5 ) { float a = atan( q.x, q.z ) / 6.2831853; u = a * decorBox.w; float w = decorBox.w / ( 6.2831853 * max( length( q.xz ), 1.0 ) ); du = vec2( length( dFdx( vDecorP.xz ) ), length( dFdy( vDecorP.xz ) ) ) * w; }',
          '  else { u = ( clamp( q.x / decorBox.x, -0.995, 0.995 ) + ( q.z >= 0.0 ? 1.0 : 3.0 ) ) * 0.25; du = vec2( dFdx( vDecorP.x ), dFdy( vDecorP.x ) ) / decorBox.x * 0.25; }',
          '  vec4 c = textureGrad( decorMap, vec2( u, v ), vec2( du.x, dv.x ), vec2( du.y, dv.y ) );',
          '  return vec4( c.a > 0.003 ? min( c.rgb / pow( c.a, 2.2 ), vec3( 1.0 ) ) : vec3( 0.0 ), c.a );',
          '}',
          'vec4 szD = vec4( 0.0 );',
          '#endif',
        ].join('\n'))
        // the inner face takes a softer share of the outer face's relief
        .replace('#include <bumpmap_pars_fragment>', THREE.ShaderChunk.bumpmap_pars_fragment
          .replaceAll('bumpScale * texture2D', '( szFront() ? bumpScale : bumpScale * bumpK2 ) * texture2D'))
        .replace('#include <map_fragment>', [
          '  szEdge = dot( normalize( vNormal ), normalize( vViewPosition ) );',
          '#ifdef USE_MAP',
          '  vec4 sampledDiffuseColor = szFront() ? texture2D( map, vMapUv ) : texture2D( map2, vMapUv * uvScale2 );',
          '  diffuseColor *= sampledDiffuseColor;',
          '#endif',
          '  diffuseColor.rgb *= szFront() ? tint1 : tint2;',
          '#ifdef SZ_ZIP',
          '  diffuseColor.rgb *= mix( 1.0, szFront() ? zipK.x : zipK.y, clamp( vZipTone, 0.0, 1.0 ) );',
          '#endif',
          '  diffuseColor.a *= szFront() ? ext1.w : ext2.w;',
          '#ifdef SZ_DECOR',
          '  if ( decorFx.w > 0.5 && gl_FrontFacing ) { szD = szArt( vec2( 0.0 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, szD.rgb, szD.a ); }',
          '#endif',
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
          '#ifdef SZ_DECOR',
          '  metalnessFactor = mix( metalnessFactor, decorFx.x, szD.a );',
          '  if ( decorFx.z >= 0.0 ) roughnessFactor = mix( roughnessFactor, decorFx.z, szD.a );',
          '#endif',
          // (C2B) the crepe's rough + mottle tile: the valleys of the micro relief rougher, a 2-4 %
          // tonal mottle (fine, plus a panel-scale drift from the same tile at about 29 cm)
          '#ifdef SZ_FABRIC',
          '  {',
          '    vec4 szN = szFront() ? nrm1 : nrm2;',
          '    vec4 szR = texture2D( roughMap, vNormalMapUv * szUvK.y );',
          '    float szBig = texture2D( roughMap, vNormalMapUv * szUvK.z + vec2( 0.37, 0.61 ) ).r;',
          '    diffuseColor.rgb *= 1.0 + ( ( szR.r - 0.5 ) * 0.06 + ( szBig - 0.5 ) * 0.07 ) * szN.z;',
          '    roughnessFactor = clamp( roughnessFactor + ( szR.g - 0.5 ) * 0.14 * szN.w, 0.05, 1.0 );',
          '#ifdef SZ_CLOTH',
          '    diffuseColor.rgb *= 1.0 + ( szR.r - 0.5 ) * 2.0 * clothTone;',
          // the valleys of the gathers lie in their own shade
          '    diffuseColor.rgb *= 1.0 - 0.42 * clamp( vGather.z, 0.0, 1.0 ) * smoothstep( 0.62, 0.12, szGatherH( vec2( 0.0 ) ) );',
          '#endif',
          '  }',
          '#endif',
          // (C2B) Toksvig specular anti-aliasing: where the micro normal minifies, its lost variance
          // (the mip-averaged normal grows shorter) widens the highlight instead of vanishing, so
          // distant wool reads soft, not plastic
          '#ifdef SZ_TOKSVIG',
          '  {',
          '    vec3 szRaw = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;',
          '    float szNl = mix( 1.0, clamp( length( szRaw ), 0.001, 1.0 ), clamp( normalScale.x * ( szFront() ? 1.0 : normalK2 ), 0.0, 1.0 ) );',
          '    float szA2 = roughnessFactor * roughnessFactor;',
          '    float szS = 2.0 / max( szA2 * szA2, 1e-4 );',
          '    float szFt = szNl / ( szNl + szS * ( 1.0 - szNl ) );',
          '    roughnessFactor = clamp( sqrt( sqrt( 2.0 / ( szFt * szS ) ) ), roughnessFactor, 1.0 );',
          '  }',
          '#endif',
        ].join('\n'))
        // (C2B) the normal path: the micro normal at normalScale (the inner face takes normalK2 of
        // it), plus the shared hand normal, UDN-blended (partial derivatives added)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps
          .replace('mapN.xy *= normalScale;', [
            'mapN.xy *= normalScale * ( szFront() ? 1.0 : normalK2 );',
            '#ifdef SZ_FABRIC',
            '#ifdef SZ_CLOTH',
            // (one sheet of creases over the whole garment, so they run on across a join; cloth pulled into gathers has few)
            '  mapN.xy += ( texture2D( handMap, vec2( vGather.x, - vGather.y ) / 42.0 ).xy * 2.0 - 1.0 ) * ( szFront() ? nrm1.y : nrm2.y ) * ( 1.0 - 0.8 * clamp( 1.6 * vGather.z, 0.0, 1.0 ) );',
            '#else',
            '  mapN.xy += ( texture2D( handMap, vNormalMapUv * szUvK.x ).xy * 2.0 - 1.0 ) * ( szFront() ? nrm1.y : nrm2.y );',
            '#endif',
            '#endif',
          ].join('\n')) + [
          '',
          '#ifdef SZ_CLOTH',
          '  if ( vGather.z > 0.001 ) {',
          '    float szG0 = szGatherH( vec2( 0.0 ) ), szGd = gatherK.z * vGather.z * ( szFront() ? 1.0 : -1.0 );',
          '    vec2 szGh = ( vec2( szGatherH( dFdx( vGather.xy ) ), szGatherH( dFdy( vGather.xy ) ) ) - szG0 ) * szGd;',
          '    vec3 szGx = dFdx( vViewPosition ), szGy = dFdy( vViewPosition ), szG1 = cross( szGy, normal ), szG2 = cross( normal, szGx );',
          '    float szGt = dot( szGx, szG1 );',
          '    normal = normalize( abs( szGt ) * normal - sign( szGt ) * ( szGh.x * szG1 + szGh.y * szG2 ) );',
          '  }',
          '#endif',
          // embroidery and appliqué stand a little proud of the cloth
          '#ifdef SZ_DECOR',
          '  if ( decorFx.y > 0.0 && decorFx.w > 0.5 && gl_FrontFacing ) {',
          '    vec2 szH = ( vec2( szArt( vec2( 1.0, 0.0 ) ).a, szArt( vec2( 0.0, 1.0 ) ).a ) - szD.a ) * decorFx.y;',
          '    vec3 szX = dFdx( vViewPosition ), szY = dFdy( vViewPosition ), szR1 = cross( szY, normal ), szR2 = cross( normal, szX );',
          '    float szDet = dot( szX, szR1 );',
          '    normal = normalize( abs( szDet ) * normal - sign( szDet ) * ( szH.x * szR1 + szH.y * szR2 ) );',
          '  }',
          '#endif',
        ].join('\n'))
        .replace('#include <lights_physical_fragment>', [
          lightsChunk,
          'float szPile = 1.0;',
          // velvet: deep where the pile faces you, bright where it turns away, and brushed unevenly
          '#ifdef SZ_CLOTH',
          '  if ( clothPile > 0.0 ) {',
          '    float szNv = clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 );',
          '    float szNap = texture2D( handMap, vec2( vGather.x, - vGather.y ) / 42.0 + vec2( 0.21, 0.4 ) ).b;',
          // (a turned edge a pixel wide would flash at a flat angle: there the pile keeps its depth)
          '    szPile = 1.0 - clothPile * smoothstep( 0.25, 0.9, length( fwidth( vNormal ) ) );',
          '    material.diffuseColor *= mix( 1.0, 0.27 + 0.48 * szNap * szNap + 1.6 * szPile * pow( 1.0 - szNv, 1.8 ), clothPile );',
          '  }',
          '#endif',
          // satin: long floats of thread mirror the room, so each fold carries a broad bright band (a tall
          // window on the left, a narrow one on the right, the ceiling) and goes deep between them
          '#ifdef SZ_CLOTH',
          '  if ( clothPile < 0.0 ) {',
          '    vec3 szRf = reflect( - normalize( vViewPosition ), normal );',
          '    float szBand = exp( - pow( ( szRf.x + 0.52 ) / 0.3, 2.0 ) ) * smoothstep( -0.75, 0.25, szRf.y ) + 0.62 * exp( - pow( ( szRf.x - 0.66 ) / 0.2, 2.0 ) ) + 0.55 * smoothstep( 0.35, 0.95, szRf.y );',
          '    material.diffuseColor *= mix( 1.0, 0.7 + 0.52 * min( szBand, 1.25 ), - clothPile );',
          '  }',
          '#endif',
          // a matte wool reflects less than a silk fibre; metals keep their colour
          '  material.specularColor *= mix( extF.z, 1.0, metalnessFactor );',
          '#ifdef USE_CLEARCOAT',
          '  material.clearcoat *= finF.w * mix( 1.0, fxS.b, fxOn );',
          '#endif',
          '#ifdef USE_IRIDESCENCE',
          '  material.iridescence *= finF.z;',
          '#endif',
          '#ifdef USE_SHEEN',
          '  material.sheenColor = ( szFront() ? sheenC1 : sheenC2 ) * szPile;',
          '  material.sheenRoughness = clamp( extF.y, 0.07, 1.0 );',
          '#endif',
        ].join('\n'))
        // (C2B) the room light is no longer dimmed everywhere (the old iblIrradiance *= 0.7): the
        // vertex AO darkens only the occluded cloth, in the indirect diffuse, sheen and specular
        .replace('#include <aomap_fragment>', [
          '#include <aomap_fragment>',
          '#ifdef SZ_AO',
          '  {',
          // (CFA) the inside of a piece sits in its own shade: a lighter inside showed through the
          // waistcoat's V and the bell's mouth (SZ_INNER_AO on the inner face)
          '    float szAo = clamp( vAoShade, 0.0, 1.0 ) * ( szFront() ? 1.0 : SZ_INNER_AO );',
          '    reflectedLight.indirectDiffuse *= szAo;',
          '    float szDotNV = saturate( dot( geometryNormal, geometryViewDir ) );',
          '    reflectedLight.indirectSpecular *= computeSpecularOcclusion( szDotNV, szAo, material.roughness );',
          '#ifdef USE_SHEEN',
          '    sheenSpecularIndirect *= szAo;',
          '#endif',
          // a deep fold or a lap is out of the soft key's reach too (its shadow map is too soft to see it)
          '    reflectedLight.directDiffuse *= mix( 1.0, szAo, SZ_AO_DIRECT );',
          '  }',
          '#endif',
        ].join('\n'));
    };
    mat.customProgramCacheKey = () => `szugar-two-faced-cloth-${mat.userData.flags}`;
    return mat;
  }

  const lumOf = (hex) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
  // (FU1A) the micro-normal's share on a face of this luminance: 1 up to 0.45, 0.55 from 0.8
  const lightReliefK = (lum) => 1 - 0.45 * THREE.MathUtils.smoothstep(lum, 0.45, 0.8);
  const WHITE = new THREE.Color('#ffffff');
  /** A face's flat colour: a metal's own colour, else the face colour. */
  function faceTint(spec, fin) {
    if (spec.print === 'relief') return reliefMetal(spec.colors);
    const hex = fin.base || spec.colors[0] || spec.color;
    // stage albedo for a few plains whose swatch hex reads wrong under the stage light (NeutralToneMapping
    // lifts and saturates warm darks; a near-black crushes to a silhouette): the cloth on screen
    // then reads as its swatch
    const cal = proofCut() && typeof hex === 'string' ? STAGE_ALBEDO[hex.toUpperCase()] : null;
    return cal || hex;
  }

  /** Point a module's material at its outer and inner faces. */
  function applyFaces(mat, outerSpec, innerSpec, decor = null) {
    const u = mat.userData.faceUniforms;
    // a decorated design is drawn as its real cloth (decor-cloth.js), whatever the plain finish is;
    // so is any face in a Remnant Room cloth other than the capsule's crepe (a capsule piece in
    // velvet shows the pile, in denim the twill: the same cloth looks the same on every piece)
    const shop = outerSpec && typeof outerSpec.fabric === 'string' && !CAPSULE_CLOTH.includes(outerSpec.fabric);
    const cloth = decor && decor.recipe ? clothFor(decor.recipe, outerSpec, decor.recipe.fabric) : shop ? clothFor(null, outerSpec) : null;
    const p1 = cloth ? clothTextures(cloth.name, THREE, maxAniso()) : printFor(outerSpec); const p2 = printFor(innerSpec);
    // a drawn print carries its colour in the texture; a luxe fabric or a plain is a tint
    const drawn = decor && decor.recipe.print ? printTexture(decor.recipe, faceTint(outerSpec, finishLight(outerSpec.print)), THREE, maxAniso()) : null;
    const t1 = drawn || (p1 && p1.map ? p1.map : whiteTex); const t2 = p2 && p2.map ? p2.map : whiteTex;
    mat.map = t1;
    u.map2.value = t2;
    // the shader takes the outer texture's uv transform; rescale for the inner one
    u.uvScale2.value.set(t2.repeat.x / (t1.repeat.x || 1), t2.repeat.y / (t1.repeat.y || 1));
    const f0 = finishLight(outerSpec.print);
    const f1 = cloth ? { ...f0, metal: 0, irid: 0, coat: 0, aniso: 0, alpha: 1, ...cloth, normalScale: cloth.relief, hand: cloth.wrinkle, mottle: 0, roughTile: 0.5, calibrated: true } : f0;
    const f2 = cloth && innerSpec === outerSpec ? f1 : finishLight(innerSpec.print);
    if (cloth) { u.gatherMap.value = p1.gather; u.gatherK.value.set(1 / p1.gatherCm[0], 1 / p1.gatherCm[1], CLOTH_LIGHT.gatherDepth); u.clothTone.value = cloth.tone * cloth.mottle; u.clothPile.value = cloth.pile || -(cloth.gloss || 0); }
    u.tint1.value.set(drawn || (p1 && p1.map) ? '#ffffff' : faceTint(outerSpec, f1));
    u.decorFx.value.w = decor && decor.art ? 1 : 0;
    u.tint2.value.set(p2 && p2.map ? '#ffffff' : faceTint(innerSpec, f2));
    // (C4A) the zip tape ZIP_TONE_L off each face (a drawn print: the tape keeps the print)
    u.zipK.value.set(p1 && p1.map ? 1 : zipToneK(faceTint(outerSpec, f1)), p2 && p2.map ? 1 : zipToneK(faceTint(innerSpec, f2)));
    u.fin1.value.set(f1.metal, f1.rough, f1.irid, f1.coat);
    u.fin2.value.set(f2.metal, f2.rough, f2.irid, f2.coat);
    u.ext1.value.set(f1.aniso, f1.sheenRough, f1.spec, f1.alpha);
    u.ext2.value.set(f2.aniso, f2.sheenRough, f2.spec, f2.alpha);
    u.fxMap1.value = (p1 && p1.fx) || whiteTex; u.fxOn1.value = p1 && p1.fx ? 1 : 0;
    u.fxMap2.value = (p2 && p2.fx) || whiteTex; u.fxOn2.value = p2 && p2.fx ? 1 : 0;
    // sheen: the face's own colour lifted towards white (a dark cloth glows less than a pale one)
    // (C2B) a calibrated cloth (wool crepe): mix(albedo, white, 0.35), never reduced for a dark
    // face (black wool's sheen rim is what makes it read as wool; dark faces x1.15), a pale face
    // held back a little so Pearl stays clean, not chalky
    const sheenOf = (spec, f, target) => {
      const col = new THREE.Color(faceTint(spec, f));
      if (f.calibrated) {
        const l = lumOf(col);
        // (CFA) a near-black face (L* under about 20) lifts its sheen toward white by 0.2 only, so Ink
        // reads black wool with a soft rim, not charcoal
        target.copy(col).lerp(WHITE, l < 0.03 ? 0.2 : 0.35).multiplyScalar(f.sheen * (l < 0.1 ? 1.15 : 1 - 0.4 * THREE.MathUtils.smoothstep(l, 0.35, 0.85)));
        return;
      }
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
    // (C2B) the normal path: the outer face has a normal tile (wool crepe); else the bump path
    const nrm = !!(p1 && p1.normal && f1.normalScale > 0);
    const ao = !!mat.userData.ao;
    const zip = !!mat.userData.zip;
    const split = !!mat.userData.split;
    const flags = `${irid ? 'i' : ''}${coat ? 'c' : ''}${sheen ? 's' : ''}${fx ? 'f' : ''}${aniso ? 'a' : ''}${sheer ? 't' : ''}${nrm ? 'n' : ''}${ao ? 'o' : ''}${zip ? 'z' : ''}${split ? 'x' : ''}${mat.userData.decor ? 'd' : ''}${cloth ? 'k' : ''}`;
    if (flags !== mat.userData.flags) {
      mat.userData.flags = flags;
      for (const d of ['SZ_FABRIC', 'SZ_TOKSVIG', 'SZ_AO', 'SZ_AO_DIRECT', 'SZ_INNER_AO', 'SZ_ZIP', 'SZ_SPLIT', 'SZ_DECOR', 'SZ_CLOTH']) delete mat.defines[d];
      if (nrm) { mat.defines.SZ_FABRIC = ''; mat.defines.SZ_TOKSVIG = ''; }
      if (ao) { mat.defines.SZ_AO = ''; mat.defines.SZ_AO_DIRECT = AO_DIRECT.toFixed(2); mat.defines.SZ_INNER_AO = INNER_AO.toFixed(2); }
      if (zip) mat.defines.SZ_ZIP = '';
      if (split) mat.defines.SZ_SPLIT = '';
      if (mat.userData.decor) mat.defines.SZ_DECOR = '';
      if (cloth) mat.defines.SZ_CLOTH = '';
      mat.needsUpdate = true;
    }
    const shiny1 = SHINY.has(outerSpec.print); const shiny2 = SHINY.has(innerSpec.print);
    const sameKind = innerSpec.print === outerSpec.print;
    if (nrm) {
      mat.bumpMap = null;
      mat.normalMap = p1.normal;
      // (FU1A) a light face takes less micro relief: on Pearl the weave read as grain (a speckle)
      const nS = f1.normalScale * lightReliefK(lumOf(faceTint(outerSpec, f1)));
      mat.normalScale.set(nS, nS);
      u.handMap.value = p1.hand || whiteTex;
      u.roughMap.value = p1.rough || whiteTex;
      const mp = p1.normalPeriodCm || 1.5;
      u.szUvK.value.set(mp / (p1.handPeriodCm || 30), mp / (p1.roughPeriodCm || 4), mp / 29);
      u.nrm1.value.set(nS, f1.hand || 0, f1.mottle || 0, f1.roughTile || 0);
      // an inner face of the same cloth has the same relief; another cloth takes little of it
      const k2 = shiny2 ? 0 : sameKind ? 1 : 0.3;
      u.nrm2.value.set(nS * k2, (f2.hand || 0), sameKind ? (f2.mottle || 0) : 0, sameKind ? (f2.roughTile || 0) : 0);
      u.normalK2.value = k2;
      return;
    }
    mat.normalMap = null;
    // the relief follows the outer face; an inner face of another kind takes little of it
    mat.bumpMap = (p1 && p1.bump) || weaveTex;
    // a mirror face (chrome, holo, mercury) magnifies the weave relief: none there. Very dark
    // plains show it as lumpy noise: half there.
    mat.bumpScale = shiny1 ? 0 : f1.bump * (outerSpec.print === 'plain' && lumOf(outerSpec.colors[0] || outerSpec.color) < 0.15 ? 0.5 : 1);
    u.bumpK2.value = shiny2 || f2.bump === 0 ? 0 : sameKind ? 1 : 0.3;
  }

  /** Which face of a stage module is out: its own (setModuleFace, draft faceOut), else the outfit's. */
  // (2A) a one-faced piece (reversible: false) always shows side 1
  const outerOf = (om) => (om && om.module && om.module.reversible === false ? 'side1' : (om && om.uid && moduleFaceOut.get(om.uid)) || face);
  /** A module's index among the drafts it was built from (its faces and uid are the draft's). */
  const draftIdx = (mod) => (Number.isInteger(mod && mod.draftIndex) ? mod.draftIndex : mod.index);
  const MATTE_SPEC = Object.freeze({ print: 'plain', colors: [MATTE_HEX], color: MATTE_HEX });
  /** What lies on a piece's cloth: a marketplace design's trims (om.decor) and the design's own embroidery and trims (om.work). */
  const sewnOn = (om) => [om.decor, om.work].filter(Boolean);
  const onCloths = (om) => sewnOn(om).flatMap((d) => d.meshes);
  const trimShows = (d, m, lines = outline) => !lines && (d.on || m.material === d.clothMat);
  /** Point one module's materials at its faces (and its edge band at side 1, BUILD C1). */
  let selfLined = false;
  function applyModuleFaces(om, specOf = faceSpec, matte = false) {
    const outer = outerOf(om);
    const inner = outer === 'side1' ? 'side2' : 'side1';
    const so = matte ? MATTE_SPEC : specOf(outer, draftIdx(om.module));
    // selfLined (a capture option, the capsule proofs): the inside shows the face that is out, so
    // the reverse never peeps at a hem, cuff or armhole; it shows only when the piece is turned
    // (C2 close) a capsule piece (garment-mesh capsuleFinish: module.puzzle) is always self-lined on
    // the stage: its rolled hems are faced in the face that is out, so no light rim at a dark cuff
    const lined = selfLined || !!(om.module && om.module.puzzle) || !!(om.decor && outer === 'side1');
    const si = matte ? MATTE_SPEC : lined ? so : specOf(inner, draftIdx(om.module));
    // a marketplace design shows its print, artwork and trims on its own side only: turned over, or in
    // the matte view, it is the plain cut (with the parts made of its own cloth: waistband, caps, collar)
    const dec = om.decor && !matte && outer === 'side1' ? om.decor : null;
    applyFaces(om.front.userData.faceMat || om.front.material, so, si, dec);
    for (const d of sewnOn(om)) { if (d.clothMat) applyFaces(d.clothMat, so, so, dec && { recipe: dec.recipe }); d.on = !matte && outer === 'side1'; for (const m of d.meshes) m.visible = trimShows(d, m); }
    // group 1, the edge band: always side 1 (a rolled edge shows a fine side-1 edge when side 2
    // is out); drawn with side 1 on both of its surfaces, so on the side-2 surface too
    // (selfLined: the face that is out, so a turned piece has no contrast rim at its cuffs)
    if (om.front.userData.edgeMat) { const s1 = matte ? MATTE_SPEC : lined ? so : specOf('side1', draftIdx(om.module)); applyFaces(om.front.userData.edgeMat, s1, s1, dec); }
    return [so, si];
  }

  function refreshFaces(list = outfitMeshes, specOf = faceSpec, { matte = materialMode === 'matte' && list === outfitMeshes } = {}) {
    for (const om of list) {
      const [so, si] = applyModuleFaces(om, specOf, matte);
      // a reflective face magnifies every small dent in the cloth: its normals are smoothed (3 passes)
      const smooth = (sp) => finishLight(sp.print).smooth;
      // (a luxe outfit's normals are already smoothed across its joins: garment-mesh luxeFinish)
      if (!om.smoothed && !(om.mesh && om.mesh.normalsSmoothed) && (smooth(so) || smooth(si))) { smoothNormals(om.geo, 3); om.smoothed = true; }
    }
    if (list === outfitMeshes) applyTrimMaterials();
    if (outline) applyOutline(true);
    dirty = true;
  }

  // ---- outfit: geometry -------------------------------------------------------
  /** The cloth material(s) a module mesh is drawn with when not in the outline view. */
  const clothMats = (om) => (om.front.userData.edgeMat ? [om.front.userData.faceMat, om.front.userData.edgeMat] : om.front.userData.faceMat);
  function disposeModuleMesh(om, group = outfitGroup) {
    if (om.glow) setGlow(om, 0);
    group.remove(om.front);
    for (const d of sewnOn(om)) { for (const m of d.meshes) { om.front.remove(m); m.geometry.dispose(); if (m.userData.own) { m.material.map.dispose(); m.material.dispose(); } } if (d.clothMat) d.clothMat.dispose(); if (d.tex) d.tex.dispose(); } om.decor = om.work = null;
    if (om.hull) { om.front.remove(om.hull); om.hull = null; }
    om.geo.dispose();
    om.front.userData.faceMat.dispose(); // its textures are shared (chrome-prints.js cache)
    if (om.front.userData.edgeMat) om.front.userData.edgeMat.dispose();
  }
  function clearTrims() {
    for (const tm of trimMeshes) { outfitGroup.remove(tm); tm.geometry.dispose(); }
    trimMeshes = [];
  }
  function clearOutfitMeshes() {
    for (const om of outfitMeshes) disposeModuleMesh(om);
    outfitMeshes = [];
    clearTrims();
    clearJoinLines();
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

  /**
   * Meshes for a built outfit, added to `group`: [{geo, front, prep, module, mesh, uid, key}] and
   * the trim meshes. drafts: the drafts the outfit was built from (their uid names each module).
   * reuse: the modules on the stage now; one with the same uid and the same geometry key keeps
   * its mesh and buffers (BUILD C1: setOutfit diffs by uid + geometry key).
   */
  /** A marketplace design's artwork and trims (decor.js), as children of its cloth. */
  function dress(om, recipe, { under = null } = {}) {
    let d; try { d = dressing(om.module, recipe, THREE); } catch (e) { console.warn(`Decoration skipped on ${recipe.id}:`, e); return; }
    // (a design may finish its cloth by hand: the cloth swings from there)
    if (om.prep) om.prep = prepareMotion(om.mesh);
    const decor = om.decor = { recipe, art: d.art, meshes: [], clothMat: null, tex: null, on: true };
    if (d.art) {
      decor.tex = artTexture(d.art, THREE, maxAniso());
      om.geo.setAttribute('decorP', new THREE.BufferAttribute(d.coords, 3));
      for (const m of [om.front.userData.faceMat, om.front.userData.edgeMat]) if (m) {
        const u = m.userData.faceUniforms; m.userData.decor = true; u.decorMap.value = decor.tex; u.decorArm.value = d.art.arm ? 1 : 0;
        u.decorBox.value.set(d.art.half, d.art.y0, d.art.y1 - d.art.y0, d.art.round); u.decorFx.value.set(d.art.metal, d.art.relief, d.art.rough, 1);
      }
    }
    sewOn(om, decor, d.pieces, under);
  }
  /** Trims made by the decoration kit, as children of their cloth. */
  function sewOn(om, decor, pieces, under = null) {
    for (const p of pieces) {
      const n = p.pos.length / 3; const geo = new THREE.BufferGeometry(); const flat = Float32Array.from(p.pos); const pos = (under && tucked(flat, under, 0.15, 0.3)) || flat; // (a waistband lies under the top worn over it)
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(p.nrm), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(Float32Array.from(p.uv), 2)); geo.setIndex(p.idx);
      let mat;
      if (p.mat === 'cloth') { geo.setAttribute('faceSwap', new THREE.BufferAttribute(new Float32Array(n), 1)); geo.setAttribute('gather', new THREE.BufferAttribute(Float32Array.from(p.gat), 3)); mat = decor.clothMat = decor.clothMat || makeFaceMaterial(); } else mat = trimMaterial(p.mat, THREE);
      const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.name = 'decor'; if (mat.userData.depth) m.customDepthMaterial = mat.userData.depth; m.userData.uid = om.uid;
      m.userData.rest = Float32Array.from(pos); m.userData.side = Int8Array.from(p.side); m.userData.anchors = om.prep ? anchorsOf(pos, om.mesh.positions) : null;
      om.front.add(m); decor.meshes.push(m);
    }
  }
  /**
   * The design's own decoration (decoration.js): embroidery, sequins and beads on a sheet laid over the cloth
   * (needlework.js), and trims sewn along its edges. base: the fabric's colour.
   */
  function embellish(om, items, base) {
    const work = om.work = { meshes: [], clothMat: null, tex: null, on: true }; const mod = om.module; const mesh = om.mesh;
    const small = globalThis.matchMedia && globalThis.matchMedia('(pointer: coarse)').matches;
    try {
      const kit = new Kit({ mod: { ...mod, mesh }, positions: mesh.positions, normals: mesh.normals, THREE });
      for (const w of needlework({ kind: mod.kind, mesh }, items, { kit, base, budget: small ? 2e6 : 6e6 })) {
        const from = w.from || Int32Array.from({ length: mesh.positions.length / 3 }, (_, i) => i); const n = from.length; const geo = new THREE.BufferGeometry(); const pos = new Float32Array(3 * n); const nor = new Float32Array(3 * n); const side = new Int8Array(n);
        for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { nor[3 * i + k] = mesh.normals[3 * from[i] + k]; pos[3 * i + k] = mesh.positions[3 * from[i] + k] + 0.05 * nor[3 * i + k]; } if (mod.kind === 'sleeve') for (let i = 0; i < n; i++) side[i] = pos[3 * i] < 0 ? -1 : 1;
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(w.uv, 2)); geo.setIndex(new THREE.BufferAttribute(w.indices, 1));
        const ao = aoShadeOf(mesh); if (ao) { const c = new Float32Array(3 * n); for (let i = 0; i < n; i++) c[3 * i] = c[3 * i + 1] = c[3 * i + 2] = 0.35 + 0.65 * ao[from[i]]; geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
        const map = new THREE.CanvasTexture(w.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = maxAniso(); if (w.from) map.wrapS = THREE.MirroredRepeatWrapping;
        const mat = new THREE.MeshPhysicalMaterial({ map, transparent: true, alphaTest: 0.04, depthWrite: false, side: THREE.FrontSide, metalness: 0.88 * w.metal, roughness: w.item.work === 'print' ? 0.92 : w.item.work === 'embroidery' ? lerp(0.62, 0.36, w.metal) : 0.24, vertexColors: !!ao, bumpMap: w.item.work === 'print' ? null : map, bumpScale: 1.4, envMapIntensity: w.item.work === 'print' ? 0.5 : 1.15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
        if (w.metal < 1 && w.item.work === 'embroidery') { mat.sheen = 0.35; mat.sheenRoughness = 0.5; }
        const m = new THREE.Mesh(geo, mat); m.name = 'decor'; m.receiveShadow = true; m.renderOrder = 2 + work.meshes.length; m.userData = { own: true, uid: om.uid, rest: pos.slice(), side, anchors: om.prep ? from : null };
        om.front.add(m); work.meshes.push(m);
      }
      const build = sewnTrims(items, { base }); if (build) sewOn(om, work, dressing(mod, { id: `sewn-${mod.kind}`, build }, THREE).pieces);
    } catch (e) { console.warn('Decoration skipped:', e); }
  }
  /** Trims go where their cloth goes: with its swing, and apart with each arm (Pieces apart). */
  function placeTrims(om) {
    if (!om.decor && !om.work) return;
    const P = om.mesh.positions; const R = om.prep && om.prep.rest; const sp = om.split || NO_SPLIT;
    for (const m of onCloths(om)) {
      const { rest, side, anchors } = m.userData; const Q = m.geometry.attributes.position.array;
      for (let i = 0, v = 0; i < Q.length; i += 3, v++) {
        const a = anchors && R ? 3 * anchors[v] : -1;
        Q[i] = rest[i] + (a < 0 ? 0 : P[a] - R[a]) + (side[v] < 0 ? -sp.x : sp.x); Q[i + 1] = rest[i + 1] + (a < 0 ? 0 : P[a + 1] - R[a + 1]) + sp.y; Q[i + 2] = rest[i + 2] + (a < 0 ? 0 : P[a + 2] - R[a + 2]) + sp.z;
      }
      m.geometry.attributes.position.needsUpdate = true;
    }
  }

  function makeOutfitMeshes(res, group, { drafts = [], reuse = [], list = drafts } = {}) {
    const meshes = []; const trims = [];
    const trimSinks = {};
    // ids over every draft (as setOutfit names them); a module carries its draft's index
    const all = drafts.length ? moduleIds(drafts.map((d) => ({ kind: d.kind })), drafts) : null;
    const own = moduleIds(res.modules);
    const free = new Set(reuse); const tops = new Map();
    // on another figure than the sample, a design's finish is graded with it (grade.js)
    const grading = gradeOf(bodyProfile); const grades = new Map();
    const uidOf = (mod, mi) => (all && all[draftIdx(mod)]) || own[mi];
    // (a skirt, trousers or full sleeves designed in the Studio are drawn as the marketplace's are: the base is part 0, its length or legs part 1)
    const styles = res.modules.map((m, i) => { const { uid } = uidOf(m, i); const r = recipeFor(uid); if (r) return { recipe: r, n: +uid.split('-').pop() }; const d = drafts[draftIdx(m)]; const s = d && d.hang ? studioRecipe(d.hang) : null; return s ? { recipe: s, n: /-base$|^sleeve$/.test(m.kind) ? 0 : 1 } : null; });
    const gradeFor = (own) => { const { id } = own; if (!grading) return null; if (!grades.has(id)) grades.set(id, grading(id, res.modules.map((m, i) => [styles[i] && styles[i].recipe.id === id ? styles[i].n : -1, m]).filter(([n]) => n >= 0), own.spans || null)); return grades.get(id); };
    const made = [];
    for (let [mi, mod] of res.modules.entries()) {
      const { uid, explicit } = uidOf(mod, mi);
      mod.uid = uid; // (4A) the page asks the stage how a piece is drawn, by uid
      const { recipe, n } = styles[mi] || { recipe: null }; const grade = recipe ? gradeFor(recipe) : null;
      const key = geometryKey(mod.mesh) + (grade ? `@${grade.key}` : '') + (recipe && recipe.spans ? `~${recipe.id}` : '');
      // a marketplace design's fullness (decor.js); a zip-on length widens from the same line as its base
      if (recipe) {
        const worn = reuse.find((om) => om.uid === uid && om.cut === key && om.module.again && om.module.above === (tops.get(recipe.id) || null));
        mod = worn ? worn.module.again(mod) : shaped(mod, recipe, THREE, tops.get(recipe.id) || null, grade && grade.part(n)); if (mod.topAt) tops.set(recipe.id, mod.topAt);
      }
      // (the design's own embroidery and trims: a base with something zipped on under it keeps its lower edge plain)
      const d = list[draftIdx(mod)]; const work = d && d.decor ? decorFor(mod.kind, d.decor, { below: res.modules.some((m) => ({ 'skirt-base': ['skirt-length'], 'shorts-base': ['trouser-leg'], bodice: ['skirt-base', 'shorts-base'] }[mod.kind] || []).includes(m.kind)) }) : [];
      const base = d && d.faces && d.faces.side1 && d.faces.side1.colors ? d.faces.side1.colors[0] : '#888888';
      const sewn = work.length ? `+${JSON.stringify(work)}${work.some((w) => w.colour === 'tonal' || w.accent === 'tonal' || /\btonal\b/.test(w.draw || '')) ? base : ''}` : '';
      made.push({ mod, uid, explicit, key: (mod.made ? `${key}#${mod.made}` : key) + sewn, cut: key, recipe, work, base });
    }
    // a decorated top goes over the skirt or trousers (a plain top's hem already lies on the waist)
    const over = made.find((m) => m.mod.kind === 'bodice');
    if (over && over.recipe) for (const m of made) if (/-base$/.test(m.mod.kind)) { const P = tucked(m.mod.mesh.positions, over.mod.mesh); m.under = over.mod.mesh; if (P) m.mod = { ...m.mod, mesh: { ...m.mod.mesh, positions: P } }; m.key += `|${over.uid}|${over.key}`; }
    for (const { mod, uid, explicit, key, cut, recipe, under, work, base } of made) {
      for (const [k, t] of Object.entries(mod.trims || {})) { if (t && t.positions) (trimSinks[k] = trimSinks[k] || []).push({ t, uid }); }
      const old = [...free].find((om) => om.uid === uid && om.key === key);
      if (old) {
        free.delete(old);
        // the same cloth, unchanged: keep its mesh, buffers and motion data (they are the old
        // build's arrays); only the module record moves on (its index, fit and trims)
        old.module = { ...mod, mesh: old.mesh };
        old.explicitUid = explicit;
        meshes.push(old);
        continue;
      }
      const mesh = mod.mesh;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
      // uv is in cloth cm: each piece starts the print tile at its own place, so a large
      // motif does not line up at the same spot on both legs or on every panel
      const uvs = Float32Array.from(mesh.uvs);
      // (a design's zip-on length or legs are bought on their own: their check or print starts at its own place
      // too, and never runs on from the base's as if the two had been one cloth)
      const own = recipe && /^(skirt-length|trouser-leg)$/.test(mod.kind) ? 1.37 : recipe ? 0 : mod.index;
      const du = (own * 17.3) % 44; const dv = (own * 29.1) % 44;
      for (let i = 0; i < uvs.length; i += 2) { uvs[i] += du; uvs[i + 1] += dv; }
      // the left leg or sleeve of a pair is its own piece of cloth, cut from further along the roll
      const gs = (mesh.grids || []).slice().sort((a, b) => a.start - b.start);
      gs.forEach((g, k) => {
        if (recipe || !/^(leg|arm)L$/.test(g.field || '')) return;
        const end = k + 1 < gs.length ? gs[k + 1].start : uvs.length / 2;
        for (let v = g.start; v < end; v++) uvs[2 * v + 1] += 21;
      });
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      // a princess panel or a pleat recess shows the other face (the shader reads faceSwap)
      if (mesh.faceSwap) geo.setAttribute('faceSwap', new THREE.BufferAttribute(mesh.faceSwap, 1));
      // (C2B, K7) soft AO per vertex, when garment-mesh gives it (read in the cloth shader)
      const aoArr = aoShadeOf(mesh);
      if (aoArr) geo.setAttribute('aoShade', new THREE.BufferAttribute(aoArr, 1));
      // (C4A) the zip tapes' tone (garment-mesh zipTone), when the module has tapes
      const zipArr = mesh.zipTone && mesh.zipTone.length === mesh.positions.length / 3 ? mesh.zipTone : null;
      if (zipArr) geo.setAttribute('zipTone', new THREE.BufferAttribute(zipArr, 1));
      if (mesh.gather) geo.setAttribute('gather', new THREE.BufferAttribute(mesh.gather, 3));
      geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
      geo.computeBoundingSphere();
      // one mesh, both faces (outer on the front faces, inner on the back faces); the only extra
      // group is group 1, the edge band (BUILD C1), when the module mesh names one
      const faceMat = makeFaceMaterial();
      faceMat.userData.ao = !!aoArr;
      faceMat.userData.zip = !!zipArr;
      const splitOn = !!(mod.explode && mod.explode.mirrorX && Array.isArray(mod.explode.axisRight));
      faceMat.userData.split = splitOn;
      const groups = meshGroups(mesh);
      let edgeMat = null;
      if (groups) { for (const g of groups) geo.addGroup(g.start, g.count, g.materialIndex); edgeMat = makeFaceMaterial(); edgeMat.userData.ao = !!aoArr; edgeMat.userData.zip = !!zipArr; edgeMat.userData.split = splitOn; }
      const front = new THREE.Mesh(geo, edgeMat ? [faceMat, edgeMat] : faceMat);
      front.userData.faceMat = faceMat;
      front.userData.edgeMat = edgeMat;
      front.castShadow = true; front.receiveShadow = true;
      front.name = `${mod.kind}:cloth`;
      // (deep folds shade themselves in stripes unless their shadow is drawn a little further back)
      if (recipe) front.customDepthMaterial = foldShadow;
      front.userData.uid = uid;
      group.add(front);
      const prep = prepareMotion(mesh);
      const om = { geo, front, prep, module: mod, mesh, uid, explicitUid: explicit, key, cut };
      if (recipe) dress(om, recipe, { under });
      if (work.length) embellish(om, work, base);
      meshes.push(om);
    }
    for (const om of free) disposeModuleMesh(om, group);
    // one merged mesh per trim material (few draw calls on phones)
    for (const [k, list] of Object.entries(trimSinks)) {
      let nv = 0; let ni = 0;
      for (const { t } of list) { nv += t.positions.length / 3; ni += t.indices.length; }
      const pos = new Float32Array(nv * 3); const nrm = new Float32Array(nv * 3); const idx = new Uint32Array(ni);
      let vo = 0; let io = 0;
      // (C2B) each module's vertex range in the merged trim, so a piece's hardware moves with it
      // (Pieces apart, attach and remove) while the trims stay one draw call per material
      const ranges = [];
      for (const { t, uid } of list) {
        pos.set(t.positions, vo * 3); if (t.normals) nrm.set(t.normals, vo * 3);
        for (let i = 0; i < t.indices.length; i++) idx[io + i] = t.indices[i] + vo;
        ranges.push({ uid, start: vo, count: t.positions.length / 3 });
        vo += t.positions.length / 3; io += t.indices.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(geo, k === 'zip' ? trimMats.zipLine : (trimMats[k] || trimMats.zip));
      m.userData.mat = m.material;
      m.userData.trim = k;
      m.userData.ranges = ranges;
      m.castShadow = k !== 'stitch' && k !== 'seam'; m.receiveShadow = true; m.name = `trim:${k}`;
      group.add(m);
      trims.push(m);
    }
    return { meshes, trims };
  }

  /**
   * Build the stage outfit. keep: the modules on the stage stay where they are unchanged (same
   * uid, same geometry): their meshes and buffers are kept, the rest are built new.
   */
  function rebuildOutfit({ keep = false } = {}) {
    // (C4A) on to or off the capsule path: the figure's shoulder line follows (see applyMannequin)
    if (proofCut() !== figRound && mannequin && !disposed) applyMannequin(false);
    const reuse = keep ? outfitMeshes : [];
    if (keep) { clearTrims(); clearJoinLines(); } else clearOutfitMeshes();
    outfitMeshes = [];
    outfit = null;
    if (!outfitDrafts.length || !bodyProfile) {
      for (const om of reuse) disposeModuleMesh(om);
      updateFigureShade(); wearList(); dressFigure();
      lastReport = quickReport(); dirty = true; return lastReport;
    }
    // a scan can't be reshaped: it is dressed as it is, and the change is reported on
    const res = buildOutfit(outfitDrafts, bodyProfile, { girths: currentGirths(), reportDeltaCm: isScan() ? bodyDelta : 0, display: displayMode });
    res.display = displayMode; // which display the stage outfit was built for
    outfit = res;
    const made = makeOutfitMeshes(res, outfitGroup, { drafts: outfitDrafts, reuse });
    outfitMeshes = made.meshes; trimMeshes = made.trims;
    refreshFaces();
    refreshHighlight();
    refreshJoinLines();
    updateFigureShade();
    // (C2B) a kept piece keeps no stale offset or light from before; Pieces apart stays apart
    for (const om of outfitMeshes) { if (om.offset && om.offset.lengthSq() && !apart) restoreModule(om); if (om.glow && !apart) setGlow(om, 0); }
    reapplyApart(); wearList();
    lastReport = res.fits.map((f) => ({ kind: f.kind, status: f.status, setting: f.setting, message: f.message, shown: f.shown !== false }));
    if (amp > 0) poseOutfit(simTime, amp, swayMode);
    frameCamera();
    dirty = true;
    return lastReport;
  }

  /** No toes through a hem that comes down to the floor, as on a dress stand: the feet are drawn again when it comes off. */
  function standIn(geo, list) {
    if (geo.userData.cut) return; // (a picture's own cut of the figure: bodyWithout)
    const low = hemAtFloor(list);
    const all = geo.userData.whole || (geo.userData.whole = geo.index);
    if (low && !geo.userData.footless) geo.userData.footless = bodyWithout(geo, ['footR', 'footL'], (n, x, y) => y < FEET_CM).index;
    const want = low ? geo.userData.footless : all; if (geo.index !== want) geo.setIndex(want);
    if (scanMesh) standScan(low);
  }
  function hemAtFloor(list) {
    return list.some((om) => { if (!om || !om.module || !/^(skirt-length|trouser-leg)$/.test(om.module.kind)) return false; const P = om.prep && om.prep.rest ? om.prep.rest : om.geo.attributes.position.array; let y = Infinity; for (let i = 1; i < P.length; i += 3) if (P[i] < y) y = P[i]; return y - (list === outfitMeshes && apart && onFigure ? OFF_CM[om.module.kind] : 0) < FLOOR_HEM_CM; });
  }
  /** The same for a 3D scan: its own geometry is the visitor's and stays whole, so the feet are left out of a copy that shares its points. */
  function standScan(low) {
    const kept = scanMesh.userData; if (!kept.whole) kept.whole = scanMesh.geometry;
    if (low && !kept.footless) {
      const g = kept.whole, P = g.attributes.position, e = scanMesh.matrix.elements, at = g.index ? g.index.array : null, n = at ? at.length : P.count, out = [];
      const up = (i) => e[1] * P.getX(i) + e[5] * P.getY(i) + e[9] * P.getZ(i) + e[13] >= FEET_CM;
      for (let k = 0; k + 2 < n; k += 3) { const a = at ? at[k] : k; const b = at ? at[k + 1] : k + 1; const c = at ? at[k + 2] : k + 2; if (up(a) || up(b) || up(c)) out.push(a, b, c); }
      kept.footless = new THREE.BufferGeometry(); for (const [name, attr] of Object.entries(g.attributes)) kept.footless.setAttribute(name, attr); kept.footless.setIndex(out);
    }
    scanMesh.geometry = low ? kept.footless : kept.whole;
  }

  /**
   * (C2B) The figure's contact shade next to the worn pieces' open edges (ringShadeInto). Each
   * module's open-edge vertices are found once (om.openEdges); the positions are read as built.
   */
  function updateFigureShade(list = outfitMeshes) {
    const geo = mannequin.geometry;
    const body = geo.userData && geo.userData.profile; const form = mannequinMat.userData.form;
    if (body && body.waistY && form) form.szFormAt.value.set(body.waistY, body.crotchY, 0.0995 * body.heightCm, 0.84 * body.heightCm);
    // (the shoes come off with the last piece; the figure itself is the same clay figure whatever is worn)
    if (list === outfitMeshes) extrasGroup.visible = !!(outfit && outfit.modules && outfit.modules.length) || skirt.visible;
    ensureFigureAttributes(geo);
    if (list === outfitMeshes) { raise(apart ? raiseFor() : 0); dressFigure(); const off = list.find((om) => om.module && om.module.kind === 'sleeve' && om.offset && om.offset.lengthSq()); if (off) thinArm(off, off.offset); } else standIn(geo, list);
    const attr = geo.attributes.ringShade;
    if (!attr) return;
    const edges = [];
    for (const om of list) {
      if (!om || !om.geo || !om.geo.index) continue;
      if (!om.openEdges) om.openEdges = openEdgeVertices(om.geo.index.array);
      edges.push({ positions: om.prep && om.prep.rest ? om.prep.rest : om.geo.attributes.position.array, verts: om.openEdges });
    }
    const prof = geo.userData && geo.userData.profile;
    ringShadeInto(attr.array, geo.attributes.position.array, edges, { above: RING_ABOVE_CM, maxY: prof && prof.heightCm ? prof.heightCm * RING_MAX_Y_K : Infinity });
    attr.needsUpdate = true;
    dirty = true;
  }
  /** For a picture of its own the mannequin stands there as it always does; updateFigureShade() puts the stage back. */
  function forPicture() { thinArm(null); raise(0); hideFigureApart(false); }

  function poseOutfit(t, a, mode, list = outfitMeshes) {
    let changed = false;
    for (const om of list) {
      if (!om.prep) continue;
      if (applyOutfitMotion(om.mesh, om.prep, t, { amplitude: a, mode })) {
        om.geo.attributes.position.needsUpdate = true;
        om.geo.attributes.normal.needsUpdate = true;
        placeTrims(om);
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
  function setOutfit(drafts, o = {}) {
    if (disposed) return [];
    // (C2B, K8) o.animate {attach:[uid], remove:[uid]}: the change is shown as a move, not a fade
    const anim = o && o.animate && typeof o.animate === 'object' ? o.animate : null;
    const uidList = (x) => (Array.isArray(x) ? x : x == null ? [] : [x]).map(String);
    const attachUids = anim ? uidList(anim.attach) : [];
    const removeUids = anim ? uidList(anim.remove) : [];
    // (a sleeve on its way when its colour changes goes on from where it was)
    const going = new Map(anims.filter((a) => a.pull).map((a) => [a.pull.uid, a.pull.pulled || 0]));
    cancelAnims((a) => a.kind === 'move');
    const next = Array.isArray(drafts) ? drafts.filter((d) => d && d.shape3d) : [];
    const nextUids = new Set(moduleIds(next.map((d) => ({ kind: d.kind })), next).map((x) => x.uid));
    const ghosts = removeUids.length ? outfitMeshes.filter((om) => removeUids.includes(om.uid) && !nextUids.has(om.uid)) : [];
    if (ghosts.length) outfitMeshes = outfitMeshes.filter((om) => !ghosts.includes(om));
    const before = new Set(outfitMeshes.filter((om) => om.explicitUid).map((om) => om.uid).concat(ghosts.map((g) => g.uid)));
    outfitDrafts = Array.isArray(drafts) ? drafts.filter((d) => d && d.shape3d) : [];
    // per-module faces belong to the pieces: a draft may carry its own `faces`
    moduleFaces = outfitDrafts.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? { side1: d.faces.side1, side2: d.faces.side2 } : undefined));
    // and its own face out (a reversed piece), by uid
    const ids = moduleIds(outfitDrafts.map((d) => ({ kind: d.kind })), outfitDrafts);
    const live = new Set(ids.map((x) => x.uid));
    for (const k of [...moduleFaceOut.keys()]) if (!live.has(k) && !ghosts.some((g) => g.uid === k)) moduleFaceOut.delete(k);
    outfitDrafts.forEach((d, i) => { if (d.faceOut === 'side1' || d.faceOut === 'side2') moduleFaceOut.set(ids[i].uid, d.faceOut); });
    if (outfitDrafts.length) { garment = null; skirt.visible = false; }
    // BUILD C1: restyling (a piece with the same uid stays on) never resets the camera; a new
    // look (no piece in common, or drafts without uids) is framed as before, unless the user moved
    const kept = ids.some((x) => x.explicit && before.has(x.uid));
    holdCamera = !!o.keepCamera || kept || ghosts.length > 0;
    if (!anim || anim.fade) startCrossFade();
    if (!holdCamera) framed = framed && userMoved;
    flushBody(false);
    updateLabel();
    let report;
    try { report = rebuildOutfit({ keep: true }); } finally { holdCamera = false; }
    if (anim) {
      playMoves(ghosts, attachUids);
      // (CFA) the pieces attached by a move take their faces again: built beside the ghosts they
      // drew with stale face light until the next re-face (a grey Ink leg through the whole swap)
      refreshFaces(outfitMeshes.filter((om) => attachUids.includes(om.uid)));
    }
    for (const uid of [...going.keys()]) if (attachUids.includes(uid) || !nextUids.has(uid)) going.delete(uid);
    if (going.size) playMoves([], [...going.keys()], going);
    return report;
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
    moduleFaceOut.clear(); // the whole outfit turned: no piece keeps its own face out
    refreshFaces();
  }

  /** Faces for one module (pieces with their own cloth). */
  function setModuleFaces(index, f) {
    if (disposed || !Number.isInteger(index) || index < 0) return;
    moduleFaces[index] = f ? { side1: f.side1 ? { ...f.side1 } : undefined, side2: f.side2 ? { ...f.side2 } : undefined } : undefined;
    refreshFaces();
  }

  // ---- stage API (BUILD C1): per-piece faces, matte, light, shots, highlight, joins, anchors ----
  /** Hardware trims that take the matte grey (thread lines, seams and zip lines keep their own). */
  const MATTE_TRIMS = new Set(['zip', 'metal', 'ribbon', 'accent', 'accentGold', 'hardware']);
  /** Trim materials for the finished or the matte stage (a trim's own material is userData.mat). */
  function applyTrimMaterials(list = trimMeshes, matte = materialMode === 'matte') {
    for (const m of list) {
      if (outline && list === trimMeshes) { m.material = outlineMats.black; continue; }
      const own = m.userData.mat || m.material;
      // a zip in a full view is a darker line of the cloth (zipLine): it stays a line in matte
      const hardware = MATTE_TRIMS.has(m.userData.trim) && own !== trimMats.zipLine && own !== trimMats.seam;
      m.material = matte && hardware ? trimMats.matte : own;
    }
    dirty = true;
  }

  /** The stage module with this uid, or null. */
  const moduleByUid = (uid) => (uid == null ? null : outfitMeshes.find((om) => om.uid === String(uid)) || null);

  /**
   * Which face of one piece is out, by uid: 'side1' | 'side2'. Only that module's face uniforms
   * change (its edge band stays side 1); nothing is rebuilt. False when no module has the uid.
   */
  function setModuleFace(uid, side) {
    if (disposed || (side !== 'side1' && side !== 'side2')) return false;
    const om = moduleByUid(uid);
    if (!om || om.module.reversible === false) return false; // a one-faced piece: "This piece has one face."
    moduleFaceOut.set(om.uid, side);
    if (!outline) applyModuleFaces(om, faceSpec, materialMode === 'matte');
    dirty = true;
    return true;
  }

  // highlight: one piece lifted with a faint warm glow (the Pieces list's hover and focus)
  // (C2 close) a neutral warm grey, faint: the old olive #6A5A3A at 0.3 turned Ink pieces brown
  const HIGHLIGHT_HEX = '#9A938A';
  const HIGHLIGHT_K = 0.12;
  let highlightUid = null;
  function refreshHighlight() {
    for (const om of outfitMeshes) {
      const on = !outline && highlightUid != null && om.uid === highlightUid;
      for (const mat of [om.front.userData.faceMat, om.front.userData.edgeMat]) {
        if (!mat) continue;
        mat.emissive.set(on ? HIGHLIGHT_HEX : '#000000');
        mat.emissiveIntensity = on ? HIGHLIGHT_K * highlightOn(mat) : 1;
      }
    }
    dirty = true;
  }
  // (CFA) the lift capped on the darker of the piece's two faces (HIGHLIGHT_MAX_DL)
  const lumY = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; // linear
  const HIGHLIGHT_Y = lumY(new THREE.Color(HIGHLIGHT_HEX));
  function highlightOn(mat) {
    const fu = mat.userData && mat.userData.faceUniforms;
    const ys = fu ? [fu.tint1, fu.tint2].filter((u) => u && u.value && u.value.isColor).map((u) => lumY(u.value)) : [];
    return ys.length ? highlightScale(Math.min(...ys), HIGHLIGHT_Y * HIGHLIGHT_K) : 1;
  }
  /** Highlight one piece by uid (null: none). Returns the uid highlighted, or null. */
  function highlight(uid) {
    if (disposed) return null;
    highlightUid = uid == null ? null : String(uid);
    refreshHighlight();
    return moduleByUid(highlightUid) ? highlightUid : null;
  }

  // joins: the piece's join rings drawn as fine ink cords (0.4 cm), its anchors as small beads
  const joinGroup = new THREE.Group();
  joinGroup.name = 'joins';
  outfitGroup.add(joinGroup);
  const joinLineMat = new THREE.MeshBasicMaterial({ color: '#1F2328' });
  const joinBeadMat = new THREE.MeshBasicMaterial({ color: '#1F2328' });
  const joinBeadGeo = new THREE.SphereGeometry(0.45, 12, 8);
  let joinsUid = null;
  function clearJoinLines() {
    for (const c of joinGroup.children.slice()) { joinGroup.remove(c); if (c.geometry !== joinBeadGeo) c.geometry.dispose(); }
    dirty = true;
  }
  /** Draw the shown piece's join lines again (after a rebuild); [ids of the joins drawn]. */
  function refreshJoinLines() {
    clearJoinLines();
    const om = moduleByUid(joinsUid);
    if (!om) return [];
    const ids = [];
    const rings = { ...(om.module.joinRings || {}) };
    for (const [id, ring] of Object.entries(rings)) {
      const lines = ringPolylines(ring);
      // (C2 close) a ring wholly on one side of the body (the sleeve join: the module keeps the
      // wearer's left arm's ring) stands for a pair: the other arm's ring is its mirror in x
      for (const pl of lines.slice()) {
        const xs = pl.points.map((p) => p[0]);
        if (xs.length > 1 && (xs.every((x) => x > 4) || xs.every((x) => x < -4))) lines.push({ ...pl, id: `${pl.id}-mirror`, points: pl.points.map(([x, y, z]) => [-x, y, z]) });
      }
      for (const pl of lines) {
        // pushed 0.3 cm out from the body axis, so the cord sits on the cloth, not in it
        const pts = pl.points.map(([x, y, z]) => { const r = Math.hypot(x, z) || 1; const k = (r + 0.3) / r; return new THREE.Vector3(x * k, y, z * k); });
        const curve = new THREE.CatmullRomCurve3(pts, pl.closed, 'centripetal');
        const g = new THREE.TubeGeometry(curve, Math.min(600, Math.max(16, pts.length * 2)), 0.2, 6, pl.closed);
        const line = new THREE.Mesh(g, joinLineMat);
        line.name = `join:${id}:${pl.id}`;
        joinGroup.add(line);
      }
      ids.push(id);
    }
    for (const a of moduleAnchors(om.module)) {
      const b = new THREE.Mesh(joinBeadGeo, joinBeadMat);
      b.position.set(...a.point); b.name = `anchor:${a.id}`;
      joinGroup.add(b);
    }
    // (2A, C5) a piece's exploded hardware parts (module.explode {normal, stepCm, parts:[{id, layer,
    // positions, normals?, indices}]}), shown stepCm apart along the normal in their layer order
    if (om.module.explode && Array.isArray(om.module.explode.parts)) {
      const frame = om.module.explode;
      const parts = frame.parts.filter((pt) => pt && pt.positions && pt.positions.length);
      if (frame && parts.length) {
        const layers = [...new Set(parts.map((pt) => Number(pt.layer) || 0))].sort((a, b) => a - b);
        const n = new THREE.Vector3(...frame.normal).normalize();
        const step = Number(frame.stepCm) || 1;
        const mat = materialMode === 'matte' ? trimMats.matte : trimMats.accent;
        for (const pt of parts) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pt.positions), 3));
          if (pt.normals) g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(pt.normals), 3));
          g.setIndex(new THREE.BufferAttribute(Uint32Array.from(pt.indices), 1));
          if (!pt.normals) g.computeVertexNormals();
          const mesh = new THREE.Mesh(g, mat);
          mesh.position.copy(n).multiplyScalar(layers.indexOf(Number(pt.layer) || 0) * step);
          mesh.name = `explode:${pt.id}`;
          joinGroup.add(mesh);
        }
        ids.push('explode');
      }
    }
    dirty = true;
    return ids;
  }
  /** Show one piece's joins (its join rings and anchors) by uid; null hides them. [join ids shown]. */
  function showJoins(uid) {
    if (disposed) return [];
    joinsUid = uid == null ? null : String(uid);
    const ids = refreshJoinLines();
    if (running) render();
    return ids;
  }

  // ---- (C2B, K8) the puzzle in motion: Pieces apart, attach / remove / swap, zip highlights ----
  /** Moving a piece: its cloth (the mesh position) and its share of every merged trim. */
  const ZERO = new THREE.Vector3();
  function trimRest(tm) {
    if (!tm.userData.rest) tm.userData.rest = Float32Array.from(tm.geometry.attributes.position.array);
    return tm.userData.rest;
  }
  function setModuleOffset(om, v) {
    if (!om || !om.front) return;
    if (!om.home) om.home = om.front.position.clone(); // the transform it was built with (restored exactly)
    om.offset = (om.offset || new THREE.Vector3()).copy(v);
    om.front.position.copy(om.home).add(v);
    const sp = setSplit(om, v);
    if (om.module && om.module.kind === 'sleeve') thinArm(om, v);
    for (const tm of trimMeshes) {
      const rs = (tm.userData.ranges || []).filter((r) => r.uid === om.uid);
      if (!rs.length) continue;
      const rest = trimRest(tm); const P = tm.geometry.attributes.position.array;
      for (const r of rs) for (let i = r.start; i < r.start + r.count; i++) {
        const sx = rest[3 * i] < 0 ? -sp.x : sp.x;
        P[3 * i] = rest[3 * i] + v.x + sx; P[3 * i + 1] = rest[3 * i + 1] + v.y + sp.y; P[3 * i + 2] = rest[3 * i + 2] + v.z + sp.z;
      }
      tm.geometry.attributes.position.needsUpdate = true;
    }
    dirty = true;
  }
  /**
   * (C4A) A pair piece (K7 explode {axisRight, mirrorX}: both sleeves in one mesh) parts along each
   * arm: the mesh moves by v (the shared x = 0 axis) and each side by split = (axisRight - axis)
   * times v's length along the axis, x mirrored on the x < 0 side (the cloth shader, its zip light
   * and its trims). Returns the split (zero for any other piece).
   */
  const NO_SPLIT = new THREE.Vector3();
  /** Which way a piece moves: off its zip, or (a sleeve being pulled on) over the hand and up the arm. */
  const wayFor = (om) => { const e = om && om.module && om.module.explode; return e && (om.pulling || onFigure) && e.pull ? { ...e, ...e.pull } : e; };
  function splitOf(om, v) {
    const e = wayFor(om);
    if (!e || !e.mirrorX || !Array.isArray(e.axisRight) || !Array.isArray(e.axis)) return NO_SPLIT;
    const a = new THREE.Vector3(...e.axis.map(Number)); const r = new THREE.Vector3(...e.axisRight.map(Number));
    if (!(a.lengthSq() > 1e-8) || !(r.lengthSq() > 1e-8) || ![a.x, a.y, a.z, r.x, r.y, r.z].every(Number.isFinite)) return NO_SPLIT;
    a.normalize(); r.normalize();
    const d = v.dot(a);
    return Math.abs(d) < 1e-9 || Math.abs(d) > 1e3 ? NO_SPLIT : r.sub(a).multiplyScalar(d);
  }
  function setSplit(om, v) {
    const sp = splitOf(om, v);
    om.split = (om.split || new THREE.Vector3()).copy(sp);
    for (const m of [om.front && om.front.userData.faceMat, om.front && om.front.userData.edgeMat, om.glow && om.glow.mat]) {
      const u = m && (m.userData.faceUniforms || m.userData.splitUniforms);
      if (u && u.szSplit) u.szSplit.value.copy(sp);
    }
    placeTrims(om);
    return sp;
  }
  /** A pair of sleeves along its pull (x > 0 side): its opening o, its way w, where it is as narrow as a hand (from, to), and which arms; or null. */
  function tubeOf(om) {
    if (om.tube !== undefined) return om.tube;
    om.tube = null;
    const e = om.module && om.module.explode; const P = om.mesh && om.mesh.positions;
    if (!P || !e || !e.pull) return null;
    const w = new THREE.Vector3(...e.pull.axisRight).normalize(); const q = new THREE.Vector3(); const rows = new Map(); let right = 0; let left = 0;
    for (let i = 0; i < P.length; i += 3) {
      if (P[i] > 0) right = 1; else left = 1;
      q.set(Math.abs(P[i]), P[i + 1], P[i + 2]); const k = Math.round(q.dot(w) / 2);
      const r = rows.get(k) || rows.set(k, { n: 0, c: new THREE.Vector3(), p: [] }).get(k); r.n++; r.c.add(q); r.p.push(q.clone());
    }
    const ks = [...rows.keys()].sort((a, b) => a - b); const wide = new THREE.Vector3();
    for (const r of rows.values()) { r.c.divideScalar(r.n); r.r = r.p.map((x) => wide.copy(x).sub(r.c).addScaledVector(w, -wide.dot(w)).length()).sort((a, b) => a - b)[r.n >> 1]; }
    // the narrow stretch nearest the hem (a cuff; above a bell's flare), well below the opening the arm is seen in
    const side = new THREE.Vector3(0, 0, 1).cross(w).normalize(); const up = w.clone().cross(side);
    const round = (r) => new Set(r.p.map((x) => Math.floor((Math.atan2(wide.copy(x).sub(r.c).dot(up), wide.dot(side)) / Math.PI + 1) * 3.999))).size >= 8;
    const top = ks.findIndex((k) => round(rows.get(k))); if (top < 0) return null;
    let b = ks.length - 1; while (b > top && rows.get(ks[b]).r > 6) b--;
    let a = b; while (a > top + 5 && rows.get(ks[a - 1]).r <= 6) a--;
    const o = rows.get(ks[top]).c; const w1 = rows.get(ks[b]).c.clone().sub(o); const to = w1.length();
    if (to > 4) { w1.divideScalar(to); om.tube = { o, w: w1, from: a > top + 4 ? wide.copy(rows.get(ks[a]).c).sub(o).dot(w1) - 1 : to + 9, to: to + 1, right, left }; }
    return om.tube;
  }
  /** The arm inside a sleeve on its way is drawn thin (figureShader); no sleeve on its way: as it is. */
  function thinArm(om, v) {
    const at = om && (om.pulling || onFigure) && v.lengthSq() > 0 && outfitMeshes.includes(om) ? tubeOf(om) : null;
    if (!at) { tube.szTubeS.value.set(0, 0, 0, 0); return; }
    tube.szTubeO.value.copy(at.o).add(v).add(om.split || ZERO); tube.szTubeW.value.copy(at.w); tube.szTubeS.value.set(at.from, at.to, at.right, at.left);
    tube.szTubeU.value = 0.35 * Math.min(1, Math.max(0, v.length() - 4) / 8); // (nothing left of it beside the body, when the sleeve is nearly home)
  }
  /** Every piece back where it was built: positions and trim buffers copied back bit for bit. */
  function restoreOffsets(list = outfitMeshes) {
    thinArm(null);
    for (const om of list) {
      if (om.home) om.front.position.copy(om.home);
      if (om.offset) om.offset.set(0, 0, 0);
      if (om.split) setSplit(om, ZERO);
    }
    for (const tm of trimMeshes) {
      if (!tm.userData.rest) continue;
      tm.geometry.attributes.position.array.set(tm.userData.rest);
      tm.geometry.attributes.position.needsUpdate = true;
    }
    dirty = true;
  }
  /** A still shows the outfit as it is worn, on its mannequin: nothing on its way, apart or taken away. The stage goes on as it was. */
  function inPlace(take) {
    const away = outfitMeshes.filter((om) => om.offset && om.offset.lengthSq()).map((om) => [om, om.offset.clone(), om.front.visible]);
    if (!away.length && !apart && !figureOff) return take();
    const was = [apart, onFigure, figureOff, raised]; const lit = outfitMeshes.map((om) => [om, om.glow ? om.glow.mat.opacity / 0.65 : 0]).filter(([, level]) => level > 0);
    apart = onFigure = figureOff = false; restoreOffsets(away.map(([om]) => om)); raise(0); dressFigure();
    for (const [om] of away) om.front.visible = true;
    for (const [om] of lit) setGlow(om, 0);
    try { return take(); } finally {
      [apart, onFigure, figureOff] = was; raise(was[3]); dressFigure();
      for (const [om, v, seen] of away) { setModuleOffset(om, v); om.front.visible = seen; }
      for (const [om, level] of lit) setGlow(om, level);
    }
  }
  /** A module's explode vector (K7 explode {axis, distCm}; world = figure axes), or null without data. */
  function explodeVec(om, distCm) {
    const e = wayFor(om);
    if (!e || !Array.isArray(e.axis) || e.axis.length < 3) return null;
    const v = new THREE.Vector3(Number(e.axis[0]), Number(e.axis[1]), Number(e.axis[2]));
    const d = distCm == null ? Number(e.distCm) : distCm;
    if (![v.x, v.y, v.z, d].every(Number.isFinite) || v.lengthSq() < 1e-8) return null;
    return v.normalize().multiplyScalar(d);
  }

  // zip highlight: a warm light laid over a piece's zip tapes (K7 zipTapes; else its join rings)
  const glowMat = new THREE.MeshBasicMaterial({ color: '#FFE2B0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function glowGeometries(om) {
    const out = [];
    const tapes = Array.isArray(om.module && om.module.zipTapes) ? om.module.zipTapes : [];
    for (const zt of tapes) {
      const m = zt && zt.mesh;
      try {
        if (m && m.isMesh && m.geometry) out.push(m.geometry.clone());
        else if (m && m.positions && m.indices && m.positions.length >= 9) {
          const g = new THREE.BufferGeometry();
          g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(m.positions), 3));
          g.setIndex(new THREE.BufferAttribute(Uint32Array.from(m.indices), 1));
          out.push(g);
        }
      } catch { /* a tape we cannot read is not lit */ }
    }
    if (out.length) return out;
    // (a marketplace top or pair of sleeves is cut in its own shape and has no zip to light)
    if (om.decor || (om.module && !om.module.puzzle && /^(sleeve|bodice)$/.test(om.module.kind))) return out;
    // (FU1A) a base piece (the top's cap hems, the shorts' leg hems, the mini's hem) lights its join
    // rings: one smooth closed loop per ring (open front/back polylines ran down the underarm and the
    // side seam), each pushed off its own centre in its own plane (pushed off the body's axis, a leg's
    // ring stood out as a flat disc), and a one-sided ring mirrored for the other arm or leg
    let xMin = Infinity;
    const MP = om.module && om.module.mesh && om.module.mesh.positions;
    if (MP) for (let v = 0; v < MP.length; v += 3) xMin = Math.min(xMin, MP[v]);
    for (const ring of Object.values((om.module && om.module.joinRings) || {})) {
      for (const pl of ringPolylines(ring)) {
        if (!pl.closed || pl.points.length < 6) continue;
        const loops = [pl.points];
        if (pl.points.every((p) => p[0] > -0.5) && xMin < -5) loops.push(pl.points.map(([x, y, z]) => [-x, y, z]));
        for (const loop of loops) out.push(glowLoop(loop, APART_RING_OFF_CM, MP));
      }
    }
    return out;
  }
  /** Light a piece's zips at `level` (0..1); 0 removes the light. */
  function setGlow(om, level) {
    if (!om || !om.front) return;
    if (level > 0 && !om.glow) {
      const mat = glowMat.clone();
      if (om.front.userData.faceMat && om.front.userData.faceMat.userData.split) {
        // (C4A) the zip light parts with the sleeves
        const su = { szSplit: { value: (om.split || NO_SPLIT).clone() } };
        mat.userData.splitUniforms = su;
        mat.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, su);
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 szSplit;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += vec3( ( position.x < 0.0 ? -1.0 : 1.0 ) * szSplit.x, szSplit.y, szSplit.z );');
        };
        mat.customProgramCacheKey = () => 'szugar-zip-glow-split';
      }
      const meshes = glowGeometries(om).map((g) => { const m = new THREE.Mesh(g, mat); m.name = 'zip-glow'; m.renderOrder = 5; om.front.add(m); return m; });
      om.glow = { mat, meshes };
    }
    if (!om.glow) return;
    om.glow.mat.opacity = 0.65 * Math.min(1, Math.max(0, level));
    if (level <= 0) {
      for (const m of om.glow.meshes) { om.front.remove(m); m.geometry.dispose(); }
      om.glow.mat.dispose(); om.glow = null;
    }
    dirty = true;
  }

  // a small timeline driven by the render loop (and finished by a timer when no frame comes).
  // The clock starts on the first frame drawn, so a slow first frame after a rebuild (shader
  // compiles) does not swallow the whole move; the timer re-arms while frames are coming.
  let anims = [];
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2);
  function animate(durS, step, done, delayS = 0) {
    const a = { t0: null, delay: delayS * 1000, dur: Math.max(1, durS * 1000), step, done, over: false };
    a.finish = () => { if (a.over) return; a.over = true; clearTimeout(a.timer); try { a.step(1); } finally { anims = anims.filter((x) => x !== a); if (a.done) a.done(); dirty = true; } };
    const arm = (ms) => {
      a.timer = setTimeout(() => {
        // no frame yet while the loop runs (a long first frame): wait a little for it, a few times
        if (a.t0 == null && running && !(typeof document !== 'undefined' && document.hidden) && (a.waits = (a.waits || 0) + 1) <= 10) { arm(200); return; }
        const left = a.t0 == null ? 0 : a.t0 + a.dur - performance.now();
        if (left > 0) arm(left + 120); else a.finish();
      }, ms);
    };
    arm(a.delay + a.dur + 120);
    anims.push(a);
    dirty = true;
    return a;
  }
  function runAnims() {
    // performance.now, not the frame's timestamp: after a long frame the timestamp is the frame's
    // start, well before this callback runs, and the move would seem half over at its first frame
    const now = performance.now();
    for (const a of anims.slice()) {
      if (a.t0 == null) a.t0 = now + a.delay;
      // (a sleeve on its way waits through a long frame, such as a fabric being drawn, and does not jump: 1.5 s at most in all)
      if (a.pull && a.last && now - a.last > 100) { const late = Math.min(now - a.last - 60, 1500 - (a.waited || 0)); a.waited = (a.waited || 0) + late; a.t0 += late; }
      a.last = now;
      const t = (now - a.t0) / a.dur;
      if (t < 0) continue;
      if (t >= 1) { clearTimeout(a.timer); a.finish(); } else { a.step(t); dirty = true; }
    }
  }
  function cancelAnims(filter = () => true) {
    for (const a of anims.filter(filter)) { clearTimeout(a.timer); a.finish(); }
  }
  const prefersReduced = () => reduced || !!(reducedQuery && reducedQuery.matches);

  // Pieces apart
  let apart = false;
  // onFigure: they come apart on the mannequin (what zips on slides off it: a sleeve down the arm, a length or a leg down) while
  // the top and the base stay on; else the mannequin steps out and every piece moves. figureOff: the visitor took it away
  let onFigure = false; let figureOff = false; let raised = 0;
  const OFF_CM = { sleeve: 15, 'skirt-length': 13, 'trouser-leg': 13 }; // (clear of the hem that laps the zip, with the body in sight between)
  /** How far a piece goes now: its vector, zero where it stays, or null without data. */
  function apartVec(om) { if (!onFigure) return explodeVec(om); const v = explodeVec(om, OFF_CM[om.module.kind] || 1); return v && !OFF_CM[om.module.kind] ? v.set(0, 0, 0) : v; }
  /** What slides down goes to the floor and no further: the mannequin stands that much higher (cm). */
  function raiseFor() {
    if (!onFigure) return 0; let low = Infinity;
    for (const om of outfitMeshes) if (/^(skirt-length|trouser-leg)$/.test(om.module.kind)) { if (!om.geo.boundingBox) om.geo.computeBoundingBox(); low = Math.min(low, om.geo.boundingBox.min.y - OFF_CM[om.module.kind]); }
    return low < 0.5 ? 0.5 - low : 0;
  }
  function raise(cm) {
    if (cm === raised) return; figure.position.y += cm - raised; raised = cm; dirty = true;
    // (the whole of it stays in sight, from the same side; a visitor who moved the camera keeps their own view)
    if (framed && !userMoved && !autoRotate && view !== 'adjusters') { framed = false; frameCamera(); }
  }
  const COLOUR_NAMES = { '#16181C': 'Ink', '#E6E3DE': 'Pearl', '#A47B52': 'Camel', '#581213': 'Oxblood' };
  const COLOUR_IDS = { black: 'Ink', ink: 'Ink', pearl: 'Pearl', camel: 'Camel', oxblood: 'Oxblood' };
  function pieceLabel(om, o) {
    const d = outfitDrafts[draftIdx(om.module)] || {};
    if (typeof o.labels === 'function') { try { const t = o.labels(om.uid, d); if (typeof t === 'string') return t; } catch { /* default below */ } }
    if (o.labels && typeof o.labels === 'object' && typeof o.labels[om.uid] === 'string') return o.labels[om.uid];
    // a capsule piece by its own name ("Wide legs"); else the draft's
    let cap = null; try { cap = pieceByUid(om.uid); } catch { cap = null; }
    const name = (cap && cap.name) || d.name || d.label || om.module.label || om.module.kind || 'Piece';
    let colour = '';
    try {
      const side = outerOf(om); const idx = draftIdx(om.module);
      const sp = faceSpec(side, idx);
      colour = COLOUR_NAMES[String(sp.color || '').toUpperCase()] || '';
      // a capsule face may still name its colour by id ({colour: 'black'}, before the page resolves it)
      const raw = moduleFaces[idx] && moduleFaces[idx][side];
      if (!colour && raw && typeof raw.colour === 'string') colour = COLOUR_IDS[raw.colour.toLowerCase()] || '';
    } catch { /* no colour word */ }
    return colour ? `${name} · ${colour}` : String(name);
  }
  /** Screen anchors of the labels: [{uid, label, x, y}] (CSS px), at each module's labelAnchor as it now stands. */
  function labelAnchors(o = {}) {
    camera.updateMatrixWorld(); figure.updateMatrixWorld(true);
    const out = [];
    for (const om of outfitMeshes) {
      const la = om.module && om.module.labelAnchor;
      let p;
      if (Array.isArray(la) && la.length >= 3 && la.slice(0, 3).every((v) => Number.isFinite(Number(v)))) p = new THREE.Vector3(Number(la[0]), Number(la[1]), Number(la[2])).add(om.offset || ZERO);
        // (C4A) a pair piece's anchor (on its x > 0 side) parts with that side
        if (om.split) p.add(new THREE.Vector3(Number(la[0]) < 0 ? -om.split.x : om.split.x, om.split.y, om.split.z));
      else { if (!om.geo.boundingBox) om.geo.computeBoundingBox(); p = om.geo.boundingBox.getCenter(new THREE.Vector3()).add(om.front.position); }
      const w = figure.localToWorld(p.clone());
      const sc = toScreen(w);
      out.push({ uid: om.uid, label: pieceLabel(om, o), x: Math.round(sc.x * 10) / 10, y: Math.round(sc.y * 10) / 10 });
    }
    return out;
  }
  /**
   * Pieces apart (K8): explodeLook(true) moves every piece with explode data out along its axis
   * by its distance (sleeves out along the arm, lengths and legs down, the top up) in 0.6 s with
   * its zip tapes lit; explodeLook(false) brings them back and restores every transform exactly.
   * Resolves with the label anchors [{uid, label, x, y}] when opening (o.labels false: []); a look
   * without explode data is left as it is and resolves [] (never throws). Reduced motion: no glide.
   */
  function explodeLook(on, o = {}) {
    if (disposed) return Promise.resolve([]);
    const open = !!on; const wasOn = onFigure;
    if (open && !apart) cancelAnims((a) => a.kind === 'move'); // (a sleeve still on its way up is home first)
    const settled = !anims.some((a) => a.kind === 'apart');
    if (open === apart && (!open || (!!o.figure && !figureOff) === onFigure) && settled) return Promise.resolve(open && o.labels !== false ? labelAnchors(o) : []);
    if (!settled) cancelAnims((a) => a.kind === 'apart');
    if (open) onFigure = !!o.figure && !figureOff;
    const movers = outfitMeshes.map((om) => [om, apartVec(om)]).filter(([, v]) => v);
    if (!movers.length) { if (!open && apart) { apart = false; restoreOffsets(); } onFigure = false; dressFigure(); return Promise.resolve([]); }
    apart = open; if (open) dressFigure();
    // (from one way of lying apart to the other: along the new way, from as far as it was)
    const from = new Map(movers.map(([om, v]) => [om, wasOn === onFigure || !om.offset || !v.lengthSq() ? (om.offset || ZERO).clone() : v.clone().setLength(om.offset.length())]));
    const to = new Map(movers.map(([om, v]) => [om, open ? v : ZERO.clone()])); const lift = [raised, open ? raiseFor() : 0];
    const tmp = new THREE.Vector3();
    const step = (t) => {
      const e = ease(t); raise(lift[0] + (lift[1] - lift[0]) * e);
      for (const [om] of movers) { setModuleOffset(om, tmp.copy(from.get(om)).lerp(to.get(om), e)); setGlow(om, open ? Math.min(1, t * 1.5) : 1 - t); }
    };
    return new Promise((resolve) => {
      const done = () => {
        if (!open) { onFigure = false; restoreOffsets(); dressFigure(); } // exact, whatever the float path
        for (const [om] of movers) setGlow(om, open ? 1 : 0);
        if (running) render();
        resolve(open && o.labels !== false ? labelAnchors(o) : []);
      };
      if (prefersReduced()) { step(1); done(); return; }
      const a = animate(0.6, step, done); a.kind = 'apart';
    });
  }
  /** Re-apply Pieces apart to a rebuilt outfit (new pieces included), at once. */
  function reapplyApart() {
    if (apart) for (const om of outfitMeshes) { const v = apartVec(om); if (v) { setModuleOffset(om, v); setGlow(om, 1); } }
    raise(apart ? raiseFor() : 0); dressFigure();
  }
  /** The mannequin is there, or taken away by the visitor: showFigure(false). Gives whether it is shown. */
  function showFigure(on) { figureOff = !on; dressFigure(); if (running) render(); return !figureOff; }
  function dressFigure() { hideFigureApart(figureOff || (apart && !onFigure)); if (bodyProfile) standIn(mannequin.geometry, outfitMeshes); }
  /**
   * (C2 close) While the pieces are apart the figure steps out: the body stays where it is, so a top
   * lifted 4 cm or a sleeve slid down the arm would show skin through the cloth. Only what was
   * visible is hidden, and only that is shown again.
   */
  function hideFigureApart(hide) {
    for (const o of [mannequin, extrasGroup, scanMesh, accessoryGroup]) {
      if (!o) continue;
      if (hide && o.visible) { o.visible = false; o.userData.apartHidden = true; }
      else if (!hide && o.userData.apartHidden) { o.visible = o !== mannequin || !scanMesh; delete o.userData.apartHidden; }
    }
    dirty = true;
  }

  // attach / remove / swap
  const SLIDE_CM = 10;
  /** A short highlight round a piece's zips (0.5 s, a soft rise and fall). */
  function pulse(om, delayS = 0) {
    const a = animate(0.5, (t) => setGlow(om, apart ? 1 : Math.sin(Math.PI * t)), () => setGlow(om, apart ? 1 : 0), delayS);
    a.kind = 'move';
  }
  /**
   * (K8) The pieces removed (ghosts: their meshes, kept off the rebuild) slide 10 cm out along
   * their explode axis and go; the pieces attached slide 10 cm in to their place, each with one
   * zip highlight (0.5 s). Both: remove, then attach (1.2 s in all). Reduced motion: highlight only.
   */
  // (a marketplace piece lies closer to the figure than the capsule's: sliding, it would show skin
  // through the cloth, so it appears in its place)
  const slides = (om) => !!(om.module && om.module.puzzle);
  // (a designed or marketplace sleeve goes on as in life: over the hand and up the arm, which is thinner than it all the way)
  const SLEEVE_CM = 46, SLEEVE_S = 1.6;
  const pulledOn = (om) => !!(om.module && !om.module.puzzle && om.module.kind === 'sleeve');
  function playMoves(ghosts, attachUids, since = new Map()) {
    const reducedNow = prefersReduced();
    const att = outfitMeshes.filter((om) => attachUids.includes(om.uid));
    const swapDelay = ghosts.length && att.length ? 0.6 : 0;
    const tmp = new THREE.Vector3();
    for (const g of ghosts) {
      const v = slides(g) ? explodeVec(g, SLIDE_CM) : null;
      const finish = () => { setGlow(g, 0); disposeModuleMesh(g); };
      if (reducedNow || !v) {
        // highlight the piece where it was, then it goes
        const a = animate(reducedNow ? 0.5 : 0.5, (t) => setGlow(g, Math.sin(Math.PI * t)), finish); a.kind = 'move';
        continue;
      }
      const base = (g.offset || ZERO).clone();
      const a = animate(0.5, (t) => { setGhostOffset(g, tmp.copy(base).addScaledVector(v, ease(t))); setGlow(g, Math.sin(Math.PI * Math.min(1, t * 1.2))); }, finish);
      a.kind = 'move';
    }
    for (const om of att) {
      const on = !apart && pulledOn(om);
      om.pulling = on;
      const v = slides(om) || on ? explodeVec(om, on ? SLEEVE_CM : SLIDE_CM) : null;
      const target = apart ? (apartVec(om) || ZERO.clone()) : ZERO.clone();
      if (reducedNow || !v) { om.pulling = false; pulse(om, swapDelay); continue; }
      // held out of sight until its turn (a swap shows the old piece leave first)
      const t0 = on ? Math.min(0.98, since.get(om.uid) || 0) : 0;
      if (swapDelay) { om.front.visible = false; setModuleOffset(om, tmp.set(0, -1e5, 0)); }
      else setModuleOffset(om, tmp.copy(target).addScaledVector(v, 1 - ease(t0)));
      const a = animate((on ? SLEEVE_S : 0.45) * (1 - t0), (u) => {
        const t = om.pulled = t0 + (1 - t0) * u;
        om.front.visible = true;
        setModuleOffset(om, tmp.copy(target).addScaledVector(v, 1 - ease(t)));
        setGlow(om, Math.sin(Math.PI * Math.min(1, 0.25 + 0.75 * t)));
      }, () => { om.front.visible = true; om.pulling = false; setModuleOffset(om, target); if (!apart && target.lengthSq() === 0) restoreModule(om); pulseTail(om); }, swapDelay);
      a.kind = 'move'; if (on) a.pull = om;
    }
  }
  /** A ghost (no longer in the outfit, no trims) moves by its mesh alone. */
  function setGhostOffset(g, v) { if (!g.home) g.home = g.front.position.clone(); g.front.position.copy(g.home).add(v); dirty = true; }
  /** One piece back to its built transform and trim buffers, exactly. */
  function restoreModule(om) {
    thinArm(null);
    if (om.home) om.front.position.copy(om.home);
    if (om.offset) om.offset.set(0, 0, 0);
    if (om.split) setSplit(om, ZERO);
    for (const tm of trimMeshes) {
      const rs = (tm.userData.ranges || []).filter((r) => r.uid === om.uid);
      if (!rs.length || !tm.userData.rest) continue;
      const P = tm.geometry.attributes.position.array; const rest = tm.userData.rest;
      for (const r of rs) P.set(rest.subarray(3 * r.start, 3 * (r.start + r.count)), 3 * r.start);
      tm.geometry.attributes.position.needsUpdate = true;
    }
    dirty = true;
  }
  /** The last of the zip light after a piece lands (0.05 s fall). */
  function pulseTail(om) { const a = animate(0.05, (t) => setGlow(om, apart ? 1 : 0.35 * (1 - t)), () => setGlow(om, apart ? 1 : 0)); a.kind = 'move'; }

  // anchors: where each piece (and each named point of it) is on the screen, for hotspots
  const raycaster = new THREE.Raycaster();
  const _v = new THREE.Vector3(); const _w = new THREE.Vector3();
  const occluders = () => [mannequin, ...(scanMesh ? [scanMesh] : []), ...outfitMeshes.map((om) => om.front)];
  /** Screen px (CSS) of a world point, and whether it is in front of the camera and inside the canvas. */
  function toScreen(p) {
    const w = canvas.clientWidth || canvas.width; const h = canvas.clientHeight || canvas.height;
    _v.copy(p).project(camera);
    const inFront = _v.z > -1 && _v.z < 1;
    const x = (_v.x + 1) / 2 * w; const y = (1 - _v.y) / 2 * h;
    return { x, y, on: inFront && x >= 0 && y >= 0 && x <= w && y <= h };
  }
  /** True when nothing stands between the camera and the point (1 cm tolerance), the piece itself included. */
  function seen(p) {
    _w.copy(p).sub(camera.position);
    const d = _w.length();
    raycaster.set(camera.position, _w.normalize());
    raycaster.far = d - 1;
    const hit = raycaster.intersectObjects(occluders(), false);
    raycaster.far = Infinity;
    return hit.length === 0;
  }
  /**
   * Screen anchors of the worn pieces: [{uid, id, x, y, visible}] in CSS px of the canvas. Every
   * piece has 'piece' (the cloth point nearest the middle of the piece as seen); join rings add
   * 'join:<id>' (the ring point nearest the camera); a module's named anchors add their own ids.
   */
  function anchors() {
    if (disposed) return [];
    camera.updateMatrixWorld(); figure.updateMatrixWorld(true);
    const out = [];
    const push = (om, id, world) => { const s = toScreen(world); out.push({ uid: om.uid, id, x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10, visible: !!(s.on && om.front.visible && seen(world)) }); };
    for (const om of outfitMeshes) {
      const geo = om.geo;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3());
      const wc = om.front.localToWorld(c.clone());
      // the cloth point on the line of sight through the middle of the piece
      raycaster.set(camera.position, wc.clone().sub(camera.position).normalize());
      const hit = raycaster.intersectObject(om.front, false)[0];
      push(om, 'piece', hit ? hit.point.clone() : wc);
      for (const [id, ring] of Object.entries(om.module.joinRings || {})) {
        let best = null; let bd = Infinity;
        for (const pl of ringPolylines(ring)) for (const q of pl.points) {
          const wq = om.front.localToWorld(new THREE.Vector3(...q));
          const d = wq.distanceToSquared(camera.position);
          if (d < bd) { bd = d; best = wq; }
        }
        if (best) push(om, `join:${id}`, best);
      }
      for (const a of moduleAnchors(om.module)) push(om, a.id, om.front.localToWorld(new THREE.Vector3(...a.point)));
    }
    return out;
  }

  // pick: a click or tap on a piece (not a drag) names it
  const pickers = new Set();
  let downAt = null;
  const onPointerDown = (e) => { downAt = { x: e.clientX, y: e.clientY, t: performance.now() }; };
  const onPointerUp = (e) => {
    const d = downAt; downAt = null;
    if (!d || !pickers.size || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || performance.now() - d.t > 600) return;
    const r = canvas.getBoundingClientRect();
    const uid = pickAt(e.clientX - r.left, e.clientY - r.top);
    for (const cb of [...pickers]) { try { cb(uid); } catch (err) { console.warn(err); } }
  };
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointerup', onPointerUp);
  /** The uid of the piece under a canvas point (CSS px), or null (the figure, the ground). */
  function pickAt(x, y) {
    const w = canvas.clientWidth || canvas.width; const h = canvas.clientHeight || canvas.height;
    raycaster.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
    const hit = raycaster.intersectObjects(occluders(), false)[0];
    return hit && hit.object.userData.uid != null ? hit.object.userData.uid : null;
  }
  /** Call cb(uid) when a piece is clicked or tapped (cb(null) off the garments). Returns an unsubscribe. */
  function onPick(cb) {
    if (typeof cb !== 'function') return () => {};
    pickers.add(cb);
    return () => pickers.delete(cb);
  }

  // stage shots: the camera views of setPreview({shot}) and the stills of snapshot(shot)
  let shotName = 'front';
  VIEW_DIRS.three = [1, 0.06, 1.05]; // three-quarter from the wearer's left
  /** The point a close-up looks at: the wearer's left hip (the waist tab and the side seam). */
  function closeupPoint() {
    const fit = bodyFit || { hipY: 90, waistY: 105 };
    const hipY = Number.isFinite(fit.hipY) ? fit.hipY : fit.waistY - 20;
    // 25 degrees in front of the wearer's left side seam (mannequin angles: from +X towards +Z)
    const a = THREE.MathUtils.degToRad(25);
    const r = bodyFit && typeof bodyFit.radiusAt === 'function' ? (() => { try { const v = bodyFit.radiusAt(hipY, a); return Number.isFinite(v) && v > 0 ? v + 1 : 16; } catch { return 16; } })() : 16;
    return { point: new THREE.Vector3(r * Math.cos(a), hipY + 4, r * Math.sin(a)), normal: new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), id: 'hip' };
  }
  function frameCloseup() {
    if (!bodyFit) return;
    const c = closeupPoint();
    const target = c.point.clone(); target.y += figure.position.y || 0;
    const dir = (c.normal && c.normal.lengthSq() > 0 ? c.normal.clone().setY(0) : new THREE.Vector3(0.7, 0, 1)).normalize();
    dir.lerp(new THREE.Vector3(0, 0, 1), 0.35).setY(0.08).normalize(); // a little towards the front, a little from above
    const half = 16;
    const vfov = THREE.MathUtils.degToRad(camera.fov / 2);
    const dist = THREE.MathUtils.clamp(Math.max(half / Math.tan(vfov), half / (Math.tan(vfov) * Math.max(0.3, camera.aspect))), controls.minDistance, controls.maxDistance);
    controls.target.copy(target);
    camera.position.copy(target).addScaledVector(dir, dist);
    camera.lookAt(target);
    controls.update();
    framed = true; userMoved = false;
    dirty = true;
  }
  /** A still's spec for a named stage shot (renderShot): same figure, the stage light. */
  function stageShotSpec(name) {
    const L = lightName;
    if (name === 'closeup') {
      const c = closeupPoint();
      const th = THREE.MathUtils.radToDeg(Math.atan2(c.point.x, c.point.z));
      const yawDeg = c.normal ? THREE.MathUtils.radToDeg(Math.atan2(c.normal.x, c.normal.z)) * 0.65 : th * 0.65;
      return { yawDeg, framing: { preset: 'crop', target: [c.point.x, c.point.y, c.point.z], halfHeightCm: 14 }, light: L, motion: 'still', phase: 0 };
    }
    const yaw = { front: 0, three: 40, side: 90, back: 180 }[name] ?? 0;
    return { yawDeg: yaw, framing: { preset: name === 'three' ? 'three-quarter' : 'full' }, light: L, motion: 'still', phase: 0 };
  }

  /** The stage settings now: {display, material, light, shot}. */
  const previewState = () => ({ display: displayMode, material: materialMode, light: lightName, shot: shotName });
  /**
   * Stage settings at runtime (BUILD C1); any subset: display 'luxe' | 'workshop' (finished
   * pieces or every adjuster and zip shown: the changed pieces are rebuilt, the camera stays),
   * material 'finished' | 'matte', light a LIGHT_PRESETS name ('studio', 'soft-side', ...), shot
   * 'front' | 'three' | 'side' | 'back' | 'closeup' (moves the camera: the visitor asked). Unknown
   * values are ignored. Returns the settings now.
   */
  function setPreview(p = {}) {
    if (disposed || !p || typeof p !== 'object') return previewState();
    if ((p.display === 'luxe' || p.display === 'workshop') && p.display !== displayMode) {
      displayMode = p.display;
      if (outfitDrafts.length) { holdCamera = true; try { rebuildOutfit({ keep: true }); } finally { holdCamera = false; } }
    }
    if ((p.material === 'finished' || p.material === 'matte') && p.material !== materialMode) {
      materialMode = p.material;
      if (!outline) refreshFaces();
    }
    if (typeof p.light === 'string' && LIGHT_PRESETS[p.light]) {
      lightName = p.light;
      if (!outline) lightShot(lightName);
      dirty = true;
    }
    if (STAGE_SHOTS.includes(p.shot)) {
      shotName = p.shot;
      if (p.shot === 'closeup') frameCloseup();
      else { view = p.shot; frameCamera(true); }
    }
    if (running) render();
    return previewState();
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
    // (C4A) the capsule's figure has the round shoulder line its tops are laid on
    figRound = proofCut();
    const geo = makeMannequin({ ...params, roundShoulder: figRound });
    const prof = mannequinProfile(params);
    const old = mannequin.geometry;
    ensureFigureAttributes(geo);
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
    figure.position.y = geo.userData.liftCm || 0; raised = 0;
    // Free the scan's GPU buffers (three re-uploads them if the scan is shown again).
    if (scanMesh) { standScan(false); figure.remove(scanMesh); scanMesh.geometry.dispose(); scanMesh = null; }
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
      standScan(false); figure.remove(scanMesh);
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
    wantedMotion = m;
    if (motionLock) { motion = 'still'; dirty = true; return; }
    motion = m;
    if (m !== 'still') swayMode = m;
    tired = false; slowMs = 0;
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
    const frameMs = Math.max(0, now - lastNow);
    const dt = Math.min(0.05, frameMs / 1000);
    lastNow = now;
    // a slow computer: when every frame of the gentle sway takes this long, the cloth comes to rest,
    // so turning the figure and clicking stay quick (choosing a movement starts it again)
    if (amp > 0 && !tired && frameMs < 1500) {
      slowMs = frameMs > SLOW_FRAME_MS ? slowMs + frameMs : Math.max(0, slowMs - 3 * frameMs);
      if (slowMs > SLOW_FOR_MS) tired = true;
    }
    const moved = controls.update(dt);
    if (anims.length) runAnims();
    const target = motion === 'still' || (tired && swayMode !== 'walk') ? 0 : 1;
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
    for (const list of lists) for (const om of list) { om.front.material = on ? outlineMats.black : clothMats(om); for (const d of sewnOn(om)) for (const m of d.meshes) m.visible = !on && trimShows(d, m, false); }
    for (const list of trimsLists) {
      if (on) for (const m of list) m.material = outlineMats.black;
      else applyTrimMaterials(list, list === trimMeshes && materialMode === 'matte');
    }
    if (!on) refreshHighlight();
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
  function frameShot(shot, aspect, list = outfitMeshes) {
    let fr = shot.framing || {};
    // (4A) a close-up on a named point of the pieces shot (framing.anchor, a module anchor id): the
    // point as built; without it, the framing's own window
    if (typeof fr.anchor === 'string') {
      let hit = null;
      for (const om of list) { const a = moduleAnchors(om.module).find((x) => x.id === fr.anchor); if (a) { hit = a; break; } }
      if (hit) fr = { ...fr, target: hit.point.slice(0, 3), halfHeightCm: Number(fr.halfHeightCm) || 12 };
    }
    const preset = CAMERA_PRESETS[fr.preset] || CAMERA_PRESETS.full;
    const H = heightNow();
    const k = Number(fr.refHeightCm) > 0 ? H / Number(fr.refHeightCm) : 1;
    const lift = figure.position.y || 0;
    // a close-up on a point of the figure (cm, figure coordinates): framing.target [x, y, z] and
    // framing.halfHeightCm (the stage's 'closeup' shot)
    if (Array.isArray(fr.target) && fr.target.length >= 3 && fr.target.slice(0, 3).every(Number.isFinite)) {
      const half = Math.max(4, Number(fr.halfHeightCm) || 14);
      const vfov = THREE.MathUtils.degToRad(preset.fov / 2);
      const dist = Math.max((half / Math.tan(vfov)) * preset.pad, half / (Math.tan(vfov) * Math.max(0.3, aspect)));
      const target = new THREE.Vector3(fr.target[0], fr.target[1] + lift, fr.target[2]);
      const ya = THREE.MathUtils.degToRad(90 - (Number(shot.yawDeg) || 0));
      const dir = new THREE.Vector3(Math.cos(ya), 0.06, Math.sin(ya)).normalize();
      return { fov: preset.fov, target, pos: target.clone().addScaledVector(dir, dist) };
    }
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
  /**
   * Set the lights to a preset: intensities, exposure and, when the preset names one, the key's
   * place (keyAzDeg round from the front towards the wearer's left, i.e. camera-right in the front
   * view; keyElDeg up), the fill on the far side, and the softbox room turned with the key.
   */
  function lightShot(name, picture = false) {
    const L = LIGHT_PRESETS[name] || LIGHT_PRESETS.studio;
    hemi.intensity = L.hemi; key.intensity = L.key; rim.intensity = L.rim; fill.intensity = L.fill;
    scene.environmentIntensity = L.env; renderer.toneMappingExposure = L.exposure;
    if (picture || Number.isFinite(L.keyAzDeg)) floorTurn.value.set(0, 1, 0, 1); else floorTurn.value.set(-KEY_POS[0] / KEY_POS[2], 1, 0, 0.8);
    if (Number.isFinite(L.keyAzDeg)) {
      const az = THREE.MathUtils.degToRad(L.keyAzDeg); const el = THREE.MathUtils.degToRad(Number.isFinite(L.keyElDeg) ? L.keyElDeg : 40);
      const r = Math.hypot(...KEY_POS);
      key.position.set(r * Math.cos(el) * Math.sin(az), 70 + r * Math.sin(el), r * Math.cos(el) * Math.cos(az));
      fill.position.set(-Math.sign(Math.sin(az) || 1) * FILL_POS[0], FILL_POS[1], FILL_POS[2]);
    } else {
      key.position.set(...KEY_POS);
      fill.position.set(...FILL_POS);
    }
    if (scene.environmentRotation) scene.environmentRotation.set(0, THREE.MathUtils.degToRad(Number(L.envYawDeg) || 0), 0);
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
    const saved = { pos: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, aspect: camera.aspect, accessories: accessoryGroup.visible,
    };
    try {
      if (o.hideFigure || o.onlyUids) accessoryGroup.visible = false;
      // o.supersample (1..3): draw at that multiple and filter down, for print-quality stills
      const ss = Math.max(1, Math.min(3, Math.round(Number(o.supersample) || 1)));
      renderer.setPixelRatio(ss); renderer.setSize(w, h, false);
      backdrop.setResolution(w * ss, h * ss);
      const fr = frameShot(shot, w / h, list);
      camera.aspect = w / h; camera.fov = fr.fov; camera.updateProjectionMatrix();
      camera.position.copy(fr.pos); camera.lookAt(fr.target);
      if (!outline) lightShot(shot.light, true);
      poseShot(shot, list);
      // o.mannequinTone: a dark satin form under pale cloth (stills and the Lookbook)
      if (o.mannequinTone && !outline) { saved.tone = [mannequinMat.color.getHex(), mannequinMat.roughness]; mannequinMat.color.set(o.mannequinTone); mannequinMat.roughness = lumOf(o.mannequinTone) < 0.2 ? 0.42 : 0.58; }
      // o.selfLined: insides drawn in the face that is out (see applyModuleFaces)
      if (o.selfLined && !outline && list === outfitMeshes) { saved.selfLined = true; selfLined = true; refreshFaces(list); }
      // o.onlyUids: only these pieces' cloth is drawn (no trims): a piece shot on its own, drafted in
      // context (the capsule pieces strip); o.joinsOf: that piece's join rings drawn as cords, in
      // o.joinColor (a pale cord on a dark piece)
      if (Array.isArray(o.onlyUids) && list === outfitMeshes) {
        saved.only = [];
        for (const om of list) { saved.only.push([om.front, om.front.visible]); om.front.visible = o.onlyUids.includes(om.uid); }
        for (const tm of trimMeshes) { saved.only.push([tm, tm.visible]); tm.visible = false; }
        // the figure's contact shade only where a piece shot is (none: the bare form)
        updateFigureShade(list.filter((om) => o.onlyUids.includes(om.uid))); saved.shade = true;
      }
      if (o.joinsOf && list === outfitMeshes) {
        saved.joins = [joinsUid, joinLineMat.color.getHex()];
        if (o.joinColor) joinLineMat.color.set(o.joinColor);
        joinsUid = String(o.joinsOf); refreshJoinLines();
      }
      // o.noTeeth: a close detail keeps the fine zip line (no chrome teeth)
      // o.hideShoes: the figure's pumps hidden (the bare display foot)
      if (o.hideShoes && !o.hideFigure) { saved.shoes = extrasGroup.visible; extrasGroup.visible = false; }
      // o.hideFeet: no toes through a hem that comes down past them, as on a dress stand
      if (o.hideFeet && !o.hideFigure) { saved.body = mannequin.geometry; mannequin.geometry = bodyWithout(saved.body, ['footR', 'footL'], (n, x, y) => y < 9); }
      // o.hideFigure: the garments alone, without the form or its floor shadow (the capsule's pieces strip)
      if (o.hideFigure) { saved.figureVisible = [mannequin.visible, extrasGroup.visible, floor.visible]; mannequin.visible = false; extrasGroup.visible = false; floor.visible = false; }
      // o.noFloor: nothing on the ground (no cast shadow, no pool under the feet), for a cut-out
      if (o.noFloor) { saved.ground = [floor.visible, contact.visible]; floor.visible = false; contact.visible = false; }
      // o.field: [wall, floor] of the studio backdrop behind the look (lookbook-plan.js editorialStyle)
      if (Array.isArray(o.field) && o.field.length >= 2 && !outline) {
        saved.field = backdrop.getColours();
        backdrop.setColours(o.field[0], o.field[1]);
        // (flat: one even colour everywhere, past the backdrop's far edge too)
        if (o.flat) { backdrop.setFlat(true); saved.background = scene.background; scene.background = new THREE.Color(o.field[0]); }
      }
      // a close detail shot shows the chrome zip teeth; every other view a darker line
      const teeth = !outline && !o.noTeeth && shot.framing && shot.framing.preset === 'crop';
      const zips = [];
      const teethMat = materialMode === 'matte' && list === outfitMeshes ? trimMats.matte : trimMats.zip;
      if (teeth) figure.traverse((m) => { if (m.isMesh && m.name === 'trim:zip' && m.material === trimMats.zipLine) { m.material = teethMat; zips.push(m); } });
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
      if (o.raw) { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(src, 0, 0, w, h); return c; }
      let url = src.toDataURL(type, o.quality ?? 0.86);
      if (type === 'image/webp' && !url.startsWith('data:image/webp')) url = src.toDataURL('image/png');
      return url;
    } finally {
      if (saved.tone) { mannequinMat.color.setHex(saved.tone[0]); mannequinMat.roughness = saved.tone[1]; }
      if (saved.selfLined) { selfLined = false; refreshFaces(list); }
      if (saved.only) for (const [m, v] of saved.only) m.visible = v;
      if (saved.shade) updateFigureShade();
      if (saved.joins) { joinLineMat.color.setHex(saved.joins[1]); joinsUid = saved.joins[0]; refreshJoinLines(); }
      if (saved.shoes !== undefined) extrasGroup.visible = saved.shoes;
      if (saved.body) { mannequin.geometry.dispose(); mannequin.geometry = saved.body; }
      if (saved.ground) [floor.visible, contact.visible] = saved.ground; // (first: hideFigure below may have hidden the floor before it)
      accessoryGroup.visible = saved.accessories;
      if (saved.figureVisible) { mannequin.visible = saved.figureVisible[0]; extrasGroup.visible = saved.figureVisible[1]; floor.visible = saved.figureVisible[2]; }
      if (saved.field) { backdrop.setColours(...saved.field); backdrop.setFlat(false); }
      if (saved.background !== undefined) scene.background = saved.background;
      lightShot(lightName); // the stage light, its key and room included
      renderer.setPixelRatio(prevPR); renderer.setSize(prevSize.x, prevSize.y, false);
      backdrop.setResolution(prevSize.x * prevPR, prevSize.y * prevPR);
      camera.fov = saved.fov; camera.aspect = saved.aspect; camera.updateProjectionMatrix();
      camera.position.copy(saved.pos); controls.target.copy(saved.target); camera.lookAt(saved.target); controls.update();
      figure.rotation.set(0, 0, 0);
      // (clothes made only for a picture stay as they are: swaying them would undo a piece that was moved off)
      if (list === outfitMeshes) { poseOutfit(simTime, amp, amp > 0 ? swayMode : 'still', list); poseFigure(simTime, swayMode === 'walk' ? amp : 0); } else poseOutfit(0, 0, 'still', list);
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
      return { print, colors, color: g.color || colors[0], fabric: g.fabric || null }; // (its fabric too: a photograph shows the same surface as the stage)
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

  /**
   * (C2B, K8) renderShot options: apart (Pieces apart for this still: each piece at its explode
   * offset with its zips lit, everything restored after), lacing (the tops' side lacing drawn:
   * the outfit built off stage with lacing 'show'), closeup 'waist-left' (the waist tabs at the
   * wearer-left side seam) | 'side-lacing' (the side lacing, the arm lifted clear).
   */
  function closeupShot(name, shot) {
    const fit = bodyFit || { waistY: 105, hipY: 87 };
    const rAt = (y, a) => { try { const v = bodyFit && bodyFit.radiusAt ? bodyFit.radiusAt(y, a) : NaN; return Number.isFinite(v) && v > 0 ? v : 14; } catch { return 14; } };
    if (name === 'waist-left') {
      const a = THREE.MathUtils.degToRad(12); const y = fit.waistY - 4;
      const r = rAt(y, a) + 1.5;
      return { ...shot, yawDeg: Number.isFinite(shot.yawDeg) ? shot.yawDeg : 62, framing: { preset: 'crop', target: [r * Math.cos(a), y, r * Math.sin(a)], halfHeightCm: 11 } };
    }
    if (name === 'side-lacing') {
      const y = fit.waistY + 9; const r = rAt(y, 0) + 1;
      return { ...shot, yawDeg: Number.isFinite(shot.yawDeg) ? shot.yawDeg : 84, framing: { preset: 'crop', target: [r, y, 0], halfHeightCm: 13 } };
    }
    return shot;
  }
  function renderShot(shot = {}, o = {}) {
    if (disposed) return null;
    flushBody(true);
    const sh = o.closeup ? closeupShot(o.closeup, shot || {}) : shot;
    if (o.lacing) {
      // the stage's own pieces, built again off stage with the side lacing shown (their faces and
      // the face each has out are the stage's); the side-lacing close-up lifts the arm clear
      const opts = { ...o, lacing: null, apart: null, closeup: null, buildLacing: 'show', keepUids: true };
      if (o.closeup === 'side-lacing' && !opts.pose) opts.pose = { armAngleDeg: 26 };
      if (!opts.faces) opts.faces = outfitDrafts.map((d, i) => moduleFaces[i] || null);
      const out = renderLookShots(outfitDrafts, [sh], opts);
      return out && out.length ? out[0] : null;
    }
    if (o.faces) refreshFaces(outfitMeshes, shotFaceSpec(o.faces, faceSpec));
    const wasApart = apart; const wasOn = onFigure;
    const saved = o.apart ? outfitMeshes.map((om) => [om, om.offset ? om.offset.clone() : null, om.glow ? om.glow.mat.opacity / 0.65 : 0]) : null;
    if (saved) {
      cancelAnims(); if (wasOn) { onFigure = false; raise(0); }
      for (const om of outfitMeshes) { const v = explodeVec(om); if (v) { setModuleOffset(om, v); setGlow(om, 1); } }
      hideFigureApart(true);
    }
    try { return saved ? capture(sh, o, outfitMeshes) : inPlace(() => capture(sh, o, outfitMeshes)); } finally {
      if (saved) {
        restoreOffsets(); onFigure = wasOn;
        for (const [om, off, glow] of saved) { if (off && off.lengthSq()) setModuleOffset(om, off); setGlow(om, glow); }
        apart = wasApart; raise(apart ? raiseFor() : 0); dressFigure();
      }
      if (o.faces) refreshFaces();
      render();
    }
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
      if (savedMat) { applyFigureSurface(mannequinMat, variant); figureShader(mannequinMat, tube); } // (copy() resets a material's defines)
      applyMannequin(false);
      try { return renderLookShots(drafts, shots, { ...o, pose: null, figure: null, mannequinTone: savedMat ? null : o.mannequinTone }); } finally {
        bodyBase = saved;
        if (savedMat) { mannequinMat.copy(savedMat); figureShader(mannequinMat, tube); mannequinMat.needsUpdate = true; savedMat.dispose(); }
        applyMannequin(false); updateFigureShade(); render();
      }
    }
    forPicture();
    const res = buildOutfit(list, bodyProfile, { girths: currentGirths(), display: o.display || displayMode, ...(o.buildLacing ? { lacing: o.buildLacing } : {}) });
    const group = new THREE.Group(); group.name = 'look-offscreen';
    figure.add(group);
    // o.keepUids: the pieces keep their drafts' uids (so the stage's face out per piece applies)
    const made = makeOutfitMeshes(res, group, o.keepUids ? { drafts: list } : { list });
    if (o.bare) group.visible = false; // the figure alone (judging the form)
    // the figure's contact shade follows the pieces shot (the stage's own come back after)
    updateFigureShade(o.bare ? [] : made.meshes);
    const perDraft = list.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? d.faces : null));
    const specOf = shotFaceSpec(o.faces || (perDraft.some(Boolean) ? perDraft : null), (side) => faceSpec(side, -1));
    // o.material 'matte': cut and drape judged without colour or shine (as the stage's matte)
    const matte = o.material === 'matte';
    refreshFaces(made.meshes, specOf, { matte });
    applyTrimMaterials(made.trims, matte);
    if (outline) applyOutline(true, [made.meshes], [made.trims]);
    const wasVisible = outfitGroup.visible;
    outfitGroup.visible = false;
    // the worn accessories are in the picture too, laid over these clothes (not in the drawings of a cut)
    accessoryGroup.visible = false; const worn = o.bare || o.hideFigure || o.faces === 'neutral' || outline ? null : dressAccessories(made.meshes); if (worn) figure.add(worn);
    // the options are shot in graphite on a flat parchment ground (#E6DAC8), so the difference in cut reads at
    // phone size (not in the outline view)
    const prevField = backdrop.getColours();
    if (o.faces === 'neutral' && !outline) backdrop.setColours('#E6DAC8', '#E6DAC8');
    try {
      return shots.map((sh) => capture(sh, o, made.meshes));
    } finally {
      backdrop.setColours(...prevField);
      outfitGroup.visible = wasVisible; accessoryGroup.visible = true; if (worn) undress(worn);
      for (const om of made.meshes) disposeModuleMesh(om, group);
      for (const m of made.trims) m.geometry.dispose();
      figure.remove(group);
      updateFigureShade();
      render();
    }
  }

  /**
   * The marketplace's photograph (apart.js): a design on the mannequin, with what zips off coming off.
   * drafts: the whole look it is drafted in (a leg needs its shorts, a sleeve its top); uids: the design's
   * own pieces, in order; what it zips onto, when that is not part of it, is dimmed, under a grid and inside a dashed line (apart.js ghost).
   * A design with a length or legs is shown twice, side by side: zipped on, and taken off.
   * Gives {url, marks: [[x, y]], cut}: where each piece's number goes beside it, and the height between two pieces
   * (all 0 to 1), or null.
   */
  function renderPieces(drafts, uids, { size = 600, type = 'image/webp', quality = 0.9, supersample = 2, paper = PAPER, posed = false } = {}) {
    const list = (Array.isArray(drafts) ? drafts : []).filter((d) => d && d.shape3d);
    if (disposed || !bodyProfile || outline || !list.length) return null;
    flushBody(true);
    const kinds = uids.map((u) => (list.find((d) => d.uid === u) || {}).kind);
    if (kinds.includes('sleeve') && !posed && !isScan()) {
      // (arms a little lower than on the stage, so a pair of sleeves fills the picture)
      const saved = bodyBase; bodyBase = { ...bodyBase, ...poseParams({ armAngleDeg: armsOut(bodyProfile.params.hip), armFwdDeg: 0 }) }; applyMannequin(false);
      try { return renderPieces(drafts, uids, { size, type, quality, supersample, paper, posed: true }); } finally { bodyBase = saved; applyMannequin(false); updateFigureShade(); render(); }
    }
    forPicture();
    const out = document.createElement('canvas'); out.width = out.height = size; const g = out.getContext('2d');
    const seen = [outfitGroup, accessoryGroup, floor, contact].map((m) => [m, m.visible]);
    // (sewn once: the halves of a picture share the clothes, and each puts back what it moved)
    const group = new THREE.Group(); group.name = 'pieces'; figure.add(group);
    const made = makeOutfitMeshes(buildOutfit(list, bodyProfile, { girths: currentGirths(), display: displayMode }), group, { drafts: list });
    const all = (om) => [om.front, ...onCloths(om)];
    const cloths = made.meshes.flatMap(all).map((m) => [m, m.geometry]);
    const one = (away, side, w, x0, frame) => {
      const zips = []; let body = null;
      try {
        const own = uids.map((u) => made.meshes.find((om) => om.uid === u)).filter(Boolean); if (!own.length) return null;
        // (what it is worn with takes its colour, and is greyed below)
        const mine = shotFaceSpec((list.find((d) => d.uid === uids[0]) || {}).faces || null, () => ({ color: TOILE }))('side1'); const bare = { print: 'plain', color: mine.color, colors: [mine.color] };
        refreshFaces(made.meshes, shotFaceSpec(list.map((d) => (uids.includes(d.uid) ? (d.faces && (d.faces.side1 || d.faces.side2) ? d.faces : null) : { side1: bare, side2: bare })), (sd) => faceSpec(sd, -1)));
        for (const m of made.trims) m.visible = false;
        const under = (om) => made.meshes.find((b) => b.module.kind === { 'trouser-leg': 'shorts-base', 'skirt-length': 'skirt-base', sleeve: 'bodice' }[om.module.kind]);
        // of the rest, only what the design zips onto is in the picture
        const shown = new Set([...own, ...own.map(under)]);
        for (const om of made.meshes) if (!shown.has(om)) for (const m of all(om)) m.visible = false;
        for (const om of own) if (EXTENSION.test(om.module.kind) && away) {
          const base = under(om); const edges = topEdges(om.front.geometry, { 'trouser-leg': 'leg', sleeve: 'sleeve' }[om.module.kind]);
          // (to clear the hem that laps the zip, with whatever the hem carries)
          const lap = base && om.module.kind !== 'sleeve' ? Math.max(0, Math.min(...edges.map((l) => Math.min(...l.map((q) => q[1])))) - reachOf(all(base), 0).y0) : 0;
          away = lap + CLEAR; takeOff(all(om), om.module, away, { side, base: base && base.front });
          const z = zipOf(THREE, om.module, edges, away, { side, from: lap }); group.add(z.group); zips.push(z);
        }
        // no arms beside a skirt or trousers; no toes through a hem that comes down past them, and no hand in a sleeve that is off
        const low = Math.min(...own.map((om) => reachOf(all(om), 0).y0)); const sleeve = own.find((om) => om.module.kind === 'sleeve'); const way = sleeve && wayOf(sleeve.module);
        const hide = lower && low < 13 ? (n, x, y) => y < Math.max(low + 2, 15) : sleeve && away ? (n, x, y, z) => /^(arm|thumb)R$/.test(n) && way[0] * (x - 15) + way[1] * (y - 137) + way[2] * z > away + 9 : null;
        if (!kinds.includes('bodice')) { body = mannequin.geometry; mannequin.geometry = bodyWithout(body, sleeve ? [] : ['armR', 'armL', 'thumbR', 'thumbL'], hide); }
        updateFigureShade([...shown].filter(Boolean));
        for (const [m] of seen) m.visible = false;
        const fr = frame(lower ? [...shown].filter(Boolean) : own, all); const h = size;
        const shot = { yawDeg: fr.yaw, framing: { preset: 'full', yTopCm: fr.top, yBottomCm: fr.bottom, halfWidthCm: fr.half, ...(fr.cx ? { centreThDeg: 90, centreRadiusCm: fr.cx } : {}) }, light: 'studio', motion: 'still', phase: 0 };
        const o = { raw: true, field: [paper, paper], flat: true, w, h, supersample };
        g.drawImage(capture(shot, o, made.meshes), x0, 0);
        const worn = [...shown].filter((om) => om && !own.includes(om));
        if (worn.length) ghosted(g, x0, w, h, worn.flatMap(all), [...own.flatMap(all), ...zips.map((z) => z.group)], (extra) => capture(shot, { ...o, ...extra }, made.meshes));
        const cam = new THREE.PerspectiveCamera(); const f = frameShot(shot, w / h, made.meshes); cam.fov = f.fov; cam.aspect = w / h; cam.position.copy(f.pos); cam.lookAt(f.target); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        return own.map((om) => { const b = reachOf(all(om), 0); const y = (b.y0 + b.y1) / 2; const v = new THREE.Vector3(b.x0, y + (figure.position.y || 0), 0).project(cam); const at = (h) => (1 - new THREE.Vector3(0, h + (figure.position.y || 0), 0).project(cam).y) / 2; return { x: (x0 + ((v.x + 1) / 2) * w) / size, y: (1 - v.y) / 2, top: at(b.y1), low: at(b.y0) }; });
      } finally {
        for (const [m, v] of seen) m.visible = v;
        for (const [m, geo] of cloths) if (m.geometry !== geo) { m.geometry.dispose(); m.geometry = geo; }
        for (const z of zips) { group.remove(z.group); z.dispose(); }
        if (body) { mannequin.geometry.dispose(); mannequin.geometry = body; }
      }
    };
    /**
     * What the piece for sale is worn with, dimmed (apart.js ghost).
     * Two more pictures from the same place say where it is (those clothes white, the piece for sale red, all else black) and
     * what is behind it: the figure, not the top of the piece that zips on under its hem.
     */
    const ghosted = (g, x0, w, h, meshes, sold, again) => {
      const read = (canvas) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const q = c.getContext('2d', { willReadFrequently: true }); q.drawImage(canvas, 0, 0, w, h); return q.getImageData(0, 0, w, h).data; };
      const black = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide, toneMapped: false }); const white = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }); const red = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide, toneMapped: false });
      const mats = []; scene.traverseVisible((m) => { if (m.isMesh && m !== backdrop.mesh) mats.push([m, m.material]); });
      let where; let behind;
      try { for (const [m] of mats) m.material = meshes.includes(m) ? white : sold.includes(m) ? red : black; where = read(again({ field: ['#000000', '#000000'] })); } finally { for (const [m, mat] of mats) m.material = mat; black.dispose(); white.dispose(); red.dispose(); }
      const was = [...meshes, ...sold].map((m) => [m, m.visible]);
      try { for (const [m] of was) m.visible = false; behind = read(again({})); } finally { for (const [m, v] of was) m.visible = v; }
      ghost(g, x0, w, h, where, behind, size);
    };
    const lower = kinds.find((k) => k === 'trouser-leg' || k === 'skirt-length');
    // the same window for both halves: from a hand above the waistband to a hand below the hem taken off
    const frame = (own, all) => {
      const yaw = lower ? 16 : kinds[0] === 'sleeve' ? 0 : 20; const b = reachOf(own.flatMap(all), yaw); const asp = lower ? 0.5 : 1;
      let top = b.y1 + (lower ? 9 : kinds[0] === 'bodice' ? 20 : 9); let bottom = b.y0 - 7;
      const wide = Math.max(Math.abs(b.x0), Math.abs(b.x1)) + (lower || kinds[0] === 'sleeve' ? 5 : 10); const half = Math.max((top - bottom) / 2, wide / asp); const mid = (top + bottom) / 2; top = mid + half; bottom = mid - half;
      return { yaw, top, bottom, half: half * asp };
    };
    let fixed = null; const held = frame; const same = (own, all) => (fixed = fixed || held(own, all));
    try {
      const shoot = (away, side, w, x0) => one(away, side, w, x0, lower ? same : held);
      let at;
      // (what is taken off reaches lowest: it sets the window both halves share)
      if (lower) { const half = Math.round(size / 2); at = shoot(1, 0, size - half, half); shoot(0, 0, half, 0); } else at = shoot(kinds.includes('sleeve'), 1, size, 0);
      if (!at) return null;
      const p3 = (v) => Math.round(v * 1000) / 1000; const marks = at.map((m) => [p3(m.x), p3(m.y)]); const cut = at.length > 1 ? p3((at[0].low + at[1].top) / 2) : undefined;
      const url = out.toDataURL(type, quality);
      return { url: type === 'image/webp' && !url.startsWith('data:image/webp') ? out.toDataURL('image/jpeg', quality) : url, marks, cut };
    } finally {
      for (const om of made.meshes) disposeModuleMesh(om, group);
      for (const m of made.trims) m.geometry.dispose();
      figure.remove(group); updateFigureShade(); render();
    }
  }

  /**
   * The marketplace's other photograph (hanger.js): the pieces named in uids, each on a hanger of its own, on a
   * cream wall. drafts: the whole look they are drafted in (a leg needs its shorts, a sleeve its top); size:
   * the picture's side in pixels. Gives {url, marks: [[x, y]], cut}: the foot of each piece, where its number goes, and the line between two
   * pieces (all 0 to 1), or null.
   */
  function renderHung(drafts, uids, { size = 600, type = 'image/webp', quality = 0.9, supersample = 2 } = {}) {
    const list = (Array.isArray(drafts) ? drafts : []).filter((d) => d && d.shape3d);
    if (disposed || !bodyProfile || outline || !list.length) return null;
    flushBody(true);
    const res = buildOutfit(list, bodyProfile, { girths: currentGirths(), display: displayMode });
    const group = new THREE.Group(); group.name = 'hung'; figure.add(group);
    const made = makeOutfitMeshes(res, group, { drafts: list });
    const shown = uids.map((u) => made.meshes.find((om) => om.uid === u)).filter(Boolean);
    const cloths = made.meshes.map((om) => [om.front, om.front.geometry]).concat(made.meshes.flatMap((om) => onCloths(om).map((m) => [m, m.geometry])));
    const seen = [mannequin, extrasGroup, floor, contact, outfitGroup, accessoryGroup].map((m) => [m, m.visible]); const field = backdrop.getColours();
    let rig = null;
    try {
      if (!shown.length) return null;
      selfLined = true; refreshFaces(made.meshes, shotFaceSpec(list.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? d.faces : null)), (side) => faceSpec(side, -1)));
      const baseOf = (kind) => (made.meshes.find((om) => om.module.kind === (kind === 'trouser-leg' ? 'shorts-base' : 'skirt-base')) || {}).front || null;
      for (const om of made.meshes) om.front.visible = shown.includes(om);
      for (const m of made.trims) m.visible = false;
      rig = hang(THREE, shown.map((om) => ({ kind: om.module.kind, front: om.front, trims: onCloths(om), base: baseOf(om.module.kind) })));
      group.add(rig.group);
      for (const [m] of seen) m.visible = false;
      const tall = rig.top - rig.bottom; const perCm = (size * 0.96) / Math.max(tall, 2 * rig.half); const w = Math.round(2 * rig.half * perCm); const h = Math.round(tall * perCm);
      const shot = { yawDeg: 0, framing: { preset: 'full', yTopCm: rig.top, yBottomCm: rig.bottom, halfWidthCm: rig.half }, light: 'studio', motion: 'still', phase: 0 };
      const on = (c, o) => capture(shot, { raw: true, field: [c, c], ...o }, made.meshes);
      const shots = HANG_PLATES.map((c) => on(c, { w, h, supersample }));
      group.visible = false;
      const plates = HANG_PLATES.map((c) => on(c, { w: Math.round(w / 5), h: Math.round(h / 5) }));
      const { canvas: out, place } = photograph(cutOut(shots, plates), perCm, size); const src = out.toDataURL(type, quality);
      const p3 = (v) => Math.round(v * 1000) / 1000; const inPicture = (x, y) => place((x + rig.half) * perCm, (rig.top - y) * perCm).map(p3);
      const marks = rig.at.map(([x, y]) => inPicture(x, y)); const cut = rig.cut == null ? undefined : inPicture(rig.cut, 0)[0];
      return { url: type === 'image/webp' && !src.startsWith('data:image/webp') ? out.toDataURL('image/jpeg', quality) : src, marks, cut };
    } finally {
      selfLined = false;
      for (const [m, v] of seen) m.visible = v;
      backdrop.setColours(...field);
      for (const [m, g] of cloths) if (m.geometry !== g) { m.geometry.dispose(); m.geometry = g; }
      if (rig) rig.dispose();
      for (const om of made.meshes) disposeModuleMesh(om, group);
      for (const m of made.trims) m.geometry.dispose();
      figure.remove(group); updateFigureShade(); render();
    }
  }

  // ---- the small accessories made of what is left of the cloth (accessories.js) ----
  /** The meshes of an accessory's parts in the cloth of `faces`; design: a marketplace design whose print the cloth has. */
  function accessoryMeshes(parts, faces, design = null) {
    const spec = clothOfFaces(faces); const recipe = (design && recipeFor(`mk-${design}-0`)) || {}; const notions = notionsFor(spec.color);
    const group = new THREE.Group(); group.name = 'accessory';
    for (const p of parts) {
      const geo = new THREE.BufferGeometry(); const n = p.pos.length / 3; let mat;
      for (const [k, v, size] of [['position', p.pos, 3], ['normal', p.nrm, 3], ['uv', p.uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(Float32Array.from(v), size));
      geo.setIndex(p.idx);
      if (p.mat === 'cloth') {
        geo.setAttribute('faceSwap', new THREE.BufferAttribute(p.swap || new Float32Array(n), 1)); geo.setAttribute('gather', new THREE.BufferAttribute(Float32Array.from(p.gat), 3));
        if (p.ao) geo.setAttribute('aoShade', new THREE.BufferAttribute(p.ao, 1));
        mat = makeFaceMaterial(); mat.userData.ao = !!p.ao; applyFaces(mat, spec, spec, { recipe }); mat.shadowSide = THREE.BackSide;
        // the wrong side of the same cloth: a little duller, its print the same
        const u = mat.userData.faceUniforms; u.map2.value = mat.map; u.uvScale2.value.set(1, 1); if (recipe.print) u.tint2.value.setScalar(0.9); else u.tint2.value.set(notions.reverse);
      } else mat = trimMaterial(notions[p.mat] || notions.metal, THREE);
      const m = new THREE.Mesh(geo, mat); m.name = `accessory:${p.name}`; m.castShadow = p.mat !== 'chalk'; m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    }
    return group;
  }
  function disposeAccessory(group) { for (const m of group.children) { m.geometry.dispose(); if (m.material.userData.faceUniforms) m.material.dispose(); } if (group.parent) group.parent.remove(group); }

  /** The worn accessories on the figure as it is now, over the clothes of `list`, in a group of their own; null without any. */
  function dressAccessories(list) {
    if (!accessoryList.length || !bodyProfile || !mannequin.geometry.index || (scanMesh && scanMesh.visible)) return null;
    const mesh = (geo, more) => ({ pos: geo.attributes.position.array, idx: geo.index.array, ...more });
    const clothes = list.flatMap((om) => [om.front, ...onCloths(om)].filter((m) => m.geometry.index && !m.userData.own).map((m) => mesh(m.geometry, { kind: om.module.kind })));
    const got = wearAccessories(accessoryList.map((a) => a.id), { profile: bodyProfile, body: mesh(mannequin.geometry, { parts: mannequin.geometry.userData.parts }), clothes });
    const group = new THREE.Group(); group.name = 'accessories-worn';
    for (const a of accessoryList) if (got[a.id]) group.add(accessoryMeshes(got[a.id], a.faces, a.design));
    return group;
  }
  function undress(group) { for (const g of group.children.slice()) disposeAccessory(g); if (group.parent) group.parent.remove(group); }
  /** Put the worn accessories on the stage's figure again (it, its clothes or the list changed). */
  function wearList() { for (const g of accessoryGroup.children.slice()) undress(g); const g = dressAccessories(outfitMeshes); if (g) accessoryGroup.add(g); dirty = true; }
  /** What small accessories the figure wears: [{ id, faces, design }], ids of WORN; [] takes them off. Gives the ids that are worn. */
  function setAccessories(list) {
    if (disposed) return [];
    accessoryList = (Array.isArray(list) ? list : []).filter((a, i, all) => a && WORN.includes(a.id) && all.findIndex((b) => b && b.id === a.id) === i).map((a) => ({ id: a.id, faces: a.faces || {}, design: a.design || null }));
    wearList(); return getAccessories();
  }
  function getAccessories() { return accessoryList.map((a) => a.id); }

  /**
   * A photograph of one accessory by itself, on warm paper: step 'cut' (its pieces on the offcut), 'sew' (half made) or 'done'.
   * faces: a module's faces, the cloth it is made of; design: a marketplace design whose printed cloth it is. The stage is
   * never touched. Gives {url}, or null.
   */
  function renderAccessory(id, faces, { size = 600, step = 'done', type = 'image/webp', quality = 0.9, supersample = 2, paper, design = null, joined = false, shots = 0 } = {}) {
    if (disposed) return null;
    const made = buildAccessory(id, step, { joined }); if (!made) return null;
    const group = accessoryMeshes(made.parts, faces, design);
    try { return photographAccessory(THREE, { renderer, env: envRT.texture, group, view: made.view, size, supersample, paper, type, quality, shots }); } finally { disposeAccessory(group); backdrop.setResolution(...renderer.getDrawingBufferSize(new THREE.Vector2()).toArray()); render(); }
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
      field: backdrop.getColours() };
    try {
      const ss = Math.max(1, Math.min(3, Math.round(Number(o.supersample) || 1)));
      renderer.setPixelRatio(ss); renderer.setSize(w, h, false); backdrop.setResolution(w * ss, h * ss);
      if (Array.isArray(o.field)) backdrop.setColours(o.field[0], o.field[1]);
      lightShot(o.light || 'studio', true);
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
      lightShot(lightName);
      renderer.setPixelRatio(prevPR); renderer.setSize(prevSize.x, prevSize.y, false);
      backdrop.setResolution(prevSize.x * prevPR, prevSize.y * prevPR);
      camera.fov = saved.fov; camera.aspect = saved.aspect; camera.updateProjectionMatrix();
      camera.position.copy(saved.pos); controls.target.copy(saved.target); camera.lookAt(saved.target); controls.update();
      dirty = true;
    }
  }

  /**
   * snapshot(): the canvas as it is (PNG data URL). snapshot(shot) with a stage shot name
   * ('front' | 'three' | 'side' | 'back' | 'closeup'): a Promise of that still (PNG data URL) at
   * the canvas's size, in the stage's light, material and faces; the stage view is unchanged.
   * snapshot({yaws}): one still per yaw (as before).
   */
  function snapshot(o) {
    if (typeof o === 'string') {
      if (disposed || !STAGE_SHOTS.includes(o)) return Promise.resolve(null);
      return finishesReady().catch(() => {}).then(() => {
        if (disposed) return null;
        flushBody(true);
        const w = canvas.clientWidth || 480; const h = canvas.clientHeight || 720;
        return inPlace(() => capture(stageShotSpec(o), { w, h, type: 'image/png' }, outfitMeshes));
      }).finally(() => { if (!disposed) render(); });
    }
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
    for (const a of anims) clearTimeout(a.timer);
    anims = [];
    disposed = true; stopCloth();
    running = false;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    canvas.removeEventListener('pointerdown', onPointerDown);
    canvas.removeEventListener('pointerup', onPointerUp);
    pickers.clear();
    if (reducedQuery && reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', onReducedChange);
    controls.dispose();
    if (scanMesh) { standScan(false); figure.remove(scanMesh); scanMesh.geometry.dispose(); }
    for (const g of [mannequin.geometry, skirt.geometry, floorGeo, contactGeo]) g.dispose();
    for (const m of [mannequinMat, scanMat, fabricMat, floorMat, contactMat]) m.dispose();
    clearOutfitMeshes(); accessoryList = []; wearList();
    for (const m of Object.values(trimMats)) m.dispose();
    for (const m of Object.values(outlineMats)) m.dispose();
    joinLineMat.dispose(); joinBeadMat.dispose(); joinBeadGeo.dispose(); glowMat.dispose();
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
    // BUILD C1 stage API
    setPreview,
    get preview() { return previewState(); },
    setModuleFace,
    highlight,
    showJoins,
    anchors,
    onPick,
    /** The uid of the piece under a canvas point (CSS px), or null. */
    pickAt,
    /** The last fit report (same shape as setBodyChange's result). */
    getFitReport: () => lastReport.slice(),
    get face() { return face; },
    get bodyChange() { return bodyDelta; },
    /** Re-frame the camera on the garments (front view). */
    resetView: () => { view = 'front'; frameCamera(true); },
    /** Camera presets: 'front' | 'back' | 'side' | 'adjusters' (close on the side lacing and waist tabs). */
    setView,
    get view() { return view; },
    /** The whole figure in view (Fit to me), or the framing of what is worn again. */
    showWhole: (on) => { if (whole === !!on) return; whole = !!on; frameCamera(true); },
    snapshot,
    setOutline,
    get outline() { return outline; },
    renderShot,
    /** (C2B, K8) Pieces apart: explodeLook(on, {labels}) -> Promise<[{uid, label, x, y}]>. */
    explodeLook,
    /** True while the pieces are shown apart. */
    get apart() { return apart; },
    /** The mannequin is there, or taken away: showFigure(false). explodeLook(true, {figure: true}): the pieces come apart on it. */
    showFigure, get figureShown() { return !figureOff; },
    renderLookShots, renderPieces, renderHung,
    renderAccessory, setAccessories, getAccessories,
    renderSwatch,
    setPose,
    meshHash,
    /** Resolves once every finish texture has its real tile (the thorn tile is drawn when idle). */
    whenReady: () => finishesReady().then(() => { dirty = true; }),
    dispose,
    // for debugging / demos
    get motion() { return motion; },
    /** Why Walk and Sway are held off, or null (nothing holds them today). */
    get motionLock() { return motionLock; },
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
