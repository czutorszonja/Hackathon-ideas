// The display figure: the body the looks are shown on when no visitor body is
// set, and the surface it is finished in. Browser and Node (no DOM needed
// except figureFromLocation).
//
// Body: a medium, toned figure, about UK 8-10, 175 cm (8 heads): flat stomach,
// defined waist, natural bust and seat, long legs. The shape itself comes from
// mannequin.js (the same generator that fits every visitor's measurements);
// these are only the default numbers.
//
// Surface (the flag), one of FIGURE_VARIANTS:
//   'standard'      refined dress form: matte bone/ivory, soft sheen, no gloss
//   'gallery'       abstract gallery figure: glossy pearl, faceless ovoid head
//   'gallery-black' the gallery figure in satin black
// 'gallery*' also asks mannequin.js for its smoother head: pass
// figureGeometryParam(variant) as makeMannequin's `figure` option.
//
// Use:
//   import { DISPLAY_FIGURE, makeFigureMaterial, figureGeometryParam, figureFromLocation } from './display-figure.js';
//   const variant = figureFromLocation() || 'standard';        // ?figure=gallery
//   const geo = makeMannequin({ ...DISPLAY_FIGURE, figure: figureGeometryParam(variant) });
//   const mat = makeFigureMaterial(variant);

import * as THREE from '../vendor/three/three.module.js';

/**
 * Default display body (config.js STARTER_MEASUREMENTS carries the same numbers:
 * bust 87, waist 65, hip 93, hipDepth 20, height 175). Girths are tape (convex
 * hull) girths in cm, as everywhere in the studio.
 */
export const DISPLAY_FIGURE = Object.freeze({
  heightCm: 175,
  bust: 87,
  waist: 65,
  hip: 93,
  hipDepth: 20,
});

export const FIGURE_VARIANTS = Object.freeze(['standard', 'gallery', 'gallery-black']);

/** Surface specs (plain data, so they can be inspected, tested and tweaked without three). */
export const FIGURE_SURFACES = Object.freeze({
  // matte bone: a sanded-plaster / gesso dress form; the faint white sheen keeps the
  // silhouette edge soft instead of chalky
  standard: Object.freeze({
    color: '#7E6A5E', roughness: 0.72, metalness: 0,
    sheen: 0.35, sheenRoughness: 0.75, sheenColor: '#fff8ee',
    clearcoat: 0, clearcoatRoughness: 0, iridescence: 0, envMapIntensity: 0.8,
  }),
  // glossy pearl: lacquered warm white with a soft, wide highlight and a faint pearl
  // iridescence in the clear coat (gloss, but not wet plastic)
  // (looks round 2: the pearl clear coat and iridescence read as wet plastic; now a mineral
  // chalk resin, matte with a soft bloom, as a gallery sculpture is finished)
  gallery: Object.freeze({
    color: '#e9e4dc', roughness: 0.66, metalness: 0,
    sheen: 0.3, sheenRoughness: 0.6, sheenColor: '#fffaf2',
    clearcoat: 0.12, clearcoatRoughness: 0.45, iridescence: 0, envMapIntensity: 0.9,
  }),
  // satin black: deep warm black with a broad, low highlight that rolls over the curves,
  // like satin-finish lacquer (never mirror gloss, which reads as black vinyl)
  'gallery-black': Object.freeze({
    color: '#1d1a17', roughness: 0.5, metalness: 0,
    sheen: 0.45, sheenRoughness: 0.45, sheenColor: '#857a6e',
    clearcoat: 0.25, clearcoatRoughness: 0.42, iridescence: 0, envMapIntensity: 1.0,
  }),
});

/** A known variant name, else 'standard'. */
export function normalizeFigure(v) {
  return FIGURE_VARIANTS.includes(v) ? v : 'standard';
}

/** makeMannequin's `figure` option for a variant ('gallery' for both gallery surfaces). */
export function figureGeometryParam(variant) {
  return normalizeFigure(variant).startsWith('gallery') ? 'gallery' : 'standard';
}

/** The variant asked for in the page URL (?figure=gallery | gallery-black | standard), or null. */
export function figureFromLocation(loc = typeof location !== 'undefined' ? location : null) {
  if (!loc) return null;
  try {
    const v = new URLSearchParams(loc.search || '').get('figure');
    return v && FIGURE_VARIANTS.includes(v) ? v : null;
  } catch {
    return null;
  }
}

/** A MeshPhysicalMaterial for the variant (caller disposes it). */
export function makeFigureMaterial(variant = 'standard') {
  const v = normalizeFigure(variant);
  const S = FIGURE_SURFACES[v];
  const m = new THREE.MeshPhysicalMaterial({
    color: S.color, roughness: S.roughness, metalness: S.metalness,
    sheen: S.sheen, sheenRoughness: S.sheenRoughness, sheenColor: new THREE.Color(S.sheenColor),
    clearcoat: S.clearcoat, clearcoatRoughness: S.clearcoatRoughness,
    iridescence: S.iridescence || 0,
  });
  if (S.iridescence) {
    m.iridescenceIOR = S.iridescenceIOR;
    m.iridescenceThicknessRange = S.iridescenceThicknessRange.slice();
  }
  m.envMapIntensity = S.envMapIntensity;
  m.name = `figure-${v}`;
  m.userData.figure = v;
  return m;
}

/** Re-finish an existing material in place (keeps the mesh's material object; for live switching). */
export function applyFigureSurface(material, variant = 'standard') {
  const fresh = makeFigureMaterial(variant);
  if (!material || !material.isMeshPhysicalMaterial) return fresh;
  material.copy(fresh);
  material.needsUpdate = true;
  fresh.dispose();
  return material;
}
