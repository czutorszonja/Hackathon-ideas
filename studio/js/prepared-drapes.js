// Prepared drapes of the Lode wrap in the Studio (BUILD §7 4A, contract C9).
//
// The drape bake (scripts/drape, package 3A) ships quantized GLBs of the wrap draped by Blender
// cloth on the Studio's own figure, bodice and mini base, listed in media/hero/drapes.json. This
// module reads that manifest, loads a variant's GLB on demand with the vendored GLTFLoader (imported
// only when a GLB is needed), dequantises it once into plain arrays (cm, figure coordinates; the
// node's transform is applied to the dequantised floats, never to the int16 attribute) and caches
// it by key. It registers the wrap's builder with garment-mesh (registerBuilder): the builder picks
// the variant by band, side and fullness and draws it with buildWrapFromDrape, or falls back to the
// procedural wrap with an honest label when the variant is simplified, not loaded, failed to load,
// or would have to move too far to fit another body. The Vein clasp GLB is loaded the same way and
// handed to garment-mesh (setClaspModel).
//
// The builder never waits: garment-mesh builds outfits synchronously. A variant that is not loaded
// yet is drawn procedurally (rendering 'simplified', drape.status 'loading') while its GLB loads;
// listeners (onDrapeChange) are told when it lands, and the stage builds the outfit again.
// Loading starts on its own only in a browser page (configure({ autoLoad }) elsewhere).

import { registerBuilder, buildWrapFromDrape, setClaspModel, buildOutfit, bodyGirths } from './garment-mesh.js';
import { mannequinProfile } from './mannequin.js';

/** Words the stage shows for how the wrap is drawn (BUILD §7 4A). */
export const DRAPE_LABELS = Object.freeze({
  prepared: (v) => `Prepared drape · ${v.band === 'A' ? 'sample figure' : `band ${v.band} figure`}${v.band === 'A' ? ` · band ${v.band}` : ''} · wearer-${v.side} · ${v.fullness}`,
  approximated: 'Drape approximated on your measurements',
  concept: 'Concept on the sample figure',
  seeOnSample: 'See it on the sample figure',
  simplified: 'Simplified preview',
  loading: 'Loading the prepared drape…',
});

/** A body is the bake figure when every measurement is within this (cm). */
export const EXACT_TOLERANCE_CM = 0.25;

const isBrowser = () => typeof window !== 'undefined' && typeof document !== 'undefined';
const state = {
  manifestUrl: new URL('../media/hero/drapes.json', import.meta.url).href,
  autoLoad: isBrowser(),
  fetchBytes: null, // (url) -> Promise<ArrayBuffer>; default: fetch, or the file system for file: URLs
  manifest: null,
  manifestStatus: 'idle', // idle | loading | ready | failed
  manifestPromise: null,
  drapes: new Map(), // key -> { status: 'loading' | 'ready' | 'failed', data, promise }
  clasp: { status: 'idle', promise: null },
  listeners: new Set(),
  fetched: [], // urls of the GLBs fetched (for checks)
};

/**
 * Settings, mostly for tests and scripts: { manifestUrl, autoLoad, fetchBytes }. Returns the
 * settings now. reset: true forgets the manifest, every loaded drape and the clasp.
 */
export function configure(o = {}) {
  if (typeof o.manifestUrl === 'string') state.manifestUrl = o.manifestUrl;
  if (typeof o.autoLoad === 'boolean') state.autoLoad = o.autoLoad;
  if (typeof o.fetchBytes === 'function' || o.fetchBytes === null) state.fetchBytes = o.fetchBytes;
  if (o.reset) {
    state.manifest = null; state.manifestStatus = 'idle'; state.manifestPromise = null;
    state.drapes.clear(); state.clasp = { status: 'idle', promise: null }; state.fetched = [];
    setClaspModel(null);
  }
  return { manifestUrl: state.manifestUrl, autoLoad: state.autoLoad };
}

/** Call fn({type, key}) when a drape, the clasp or the manifest loads or fails. Returns an unsubscribe. */
export function onDrapeChange(fn) {
  if (typeof fn !== 'function') return () => {};
  state.listeners.add(fn);
  return () => state.listeners.delete(fn);
}
function tell(ev) { for (const fn of [...state.listeners]) { try { fn(ev); } catch (e) { console.error(e); } } }

async function bytesOf(url) {
  if (state.fetchBytes) return state.fetchBytes(url);
  if (String(url).startsWith('file:')) {
    const [{ readFile }, { fileURLToPath }] = await Promise.all([import('node:fs/promises'), import('node:url')]);
    const b = await readFile(fileURLToPath(url));
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r.arrayBuffer();
}

/** The manifest (drapes.json), loaded once. Resolves to the manifest or null when it can't be read. */
export function loadManifest() {
  if (state.manifestPromise) return state.manifestPromise;
  state.manifestStatus = 'loading';
  state.manifestPromise = bytesOf(state.manifestUrl).then((buf) => {
    const m = JSON.parse(new TextDecoder().decode(buf));
    if (!m || !Array.isArray(m.variants)) throw new Error('drapes.json has no variants');
    state.manifest = m; state.manifestStatus = 'ready';
    tell({ type: 'manifest' });
    return m;
  }).catch((err) => {
    console.warn('Prepared drapes: the manifest could not be read.', err);
    state.manifestStatus = 'failed';
    tell({ type: 'manifest', failed: true });
    return null;
  });
  return state.manifestPromise;
}
/** The manifest when it has loaded, else null. */
export function manifest() { return state.manifest; }

/** The variant for {band, side, fullness} (the manifest's own entry), or null. */
export function variantFor({ band, side, fullness } = {}, m = state.manifest) {
  if (!m) return null;
  return m.variants.find((v) => v.band === band && v.side === side && v.fullness === fullness) || null;
}

/** What a wrap draft asks for: {band, side, fullness} (a band only when it is cut for one). */
export function wrapSpec(d) {
  const s3 = (d && d.shape3d) || {};
  const w = s3.wrap || {};
  return {
    band: d && (d.fitMode === 'band' || d.fitMode == null) ? d.band || null : null,
    side: w.side || s3.side || 'left',
    fullness: w.fullness || s3.fullness || 'shallow',
  };
}

const urlOf = (rel) => new URL(rel, state.manifestUrl).href;

let gltfModule = null;
async function parseGLB(buf) {
  if (!gltfModule) gltfModule = import('../vendor/three/addons/loaders/GLTFLoader.js');
  const { GLTFLoader } = await gltfModule;
  return new Promise((resolve, reject) => new GLTFLoader().parse(buf, '', resolve, reject));
}

/**
 * A mesh node dequantised once into plain arrays, its node transform applied to the floats:
 * { positions (cm), normals, uvs | null, indices }.
 */
function dequantise(mesh, scale) {
  mesh.updateMatrixWorld(true);
  const e = mesh.matrixWorld.elements;
  const g = mesh.geometry;
  const pa = g.attributes.position; const na = g.attributes.normal; const ua = g.attributes.uv;
  const n = pa.count;
  const positions = new Float32Array(n * 3); const normals = new Float32Array(n * 3);
  const uvs = ua ? new Float32Array(n * 2) : null;
  for (let i = 0; i < n; i++) {
    const x = pa.getX(i); const y = pa.getY(i); const z = pa.getZ(i);
    positions[3 * i] = (e[0] * x + e[4] * y + e[8] * z + e[12]) * scale;
    positions[3 * i + 1] = (e[1] * x + e[5] * y + e[9] * z + e[13]) * scale;
    positions[3 * i + 2] = (e[2] * x + e[6] * y + e[10] * z + e[14]) * scale;
    if (na) {
      const a = na.getX(i); const b = na.getY(i); const c = na.getZ(i);
      // the node's rotation (its scale is uniform): a normal turns with the linear part, then unit length
      let nx = e[0] * a + e[4] * b + e[8] * c; let ny = e[1] * a + e[5] * b + e[9] * c; let nz = e[2] * a + e[6] * b + e[10] * c;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      normals[3 * i] = nx; normals[3 * i + 1] = ny; normals[3 * i + 2] = nz;
    }
    if (uvs) { uvs[2 * i] = ua.getX(i); uvs[2 * i + 1] = ua.getY(i); }
  }
  const indices = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i);
  return { positions, normals, uvs, indices };
}

/**
 * Load one variant's GLB (cached by key). Resolves to true when it is ready; false when the variant
 * is unknown, is not prepared (simplified or concept: no GLB ships), or the file can't be read.
 */
export async function preloadDrape(spec) {
  const m = state.manifest || await loadManifest();
  const v = variantFor(spec, m);
  if (!v || v.rendering !== 'prepared' || !v.url) return false;
  const have = state.drapes.get(v.key);
  if (have) return have.status === 'ready' ? true : have.promise;
  const entry = { status: 'loading', data: null, promise: null };
  state.drapes.set(v.key, entry);
  entry.promise = (async () => {
    try {
      const url = urlOf(v.url);
      state.fetched.push(url);
      const gltf = await parseGLB(await bytesOf(url));
      let mesh = null; gltf.scene.traverse((o) => { if (!mesh && o.isMesh) mesh = o; });
      if (!mesh) throw new Error(`${v.url}: no mesh`);
      const scale = Number(m.transform && m.transform.scale) || 100;
      const q = dequantise(mesh, scale);
      if (!q.uvs) throw new Error(`${v.url}: no uv`);
      entry.data = { key: v.key, ...q, uvScaleCm: v.uvScaleCm || { u: v.topCutCm || 121, v: 60 }, pleats: v.pleats || [], variant: v };
      entry.status = 'ready';
      tell({ type: 'drape', key: v.key });
      return true;
    } catch (err) {
      console.warn(`Prepared drapes: ${v.key} could not be loaded; the simplified preview stands in.`, err);
      entry.status = 'failed';
      tell({ type: 'drape', key: v.key, failed: true });
      return false;
    }
  })();
  return entry.promise;
}

/** A variant's state: 'ready' | 'loading' | 'failed' | 'idle'. */
export function drapeStatus(key) { const e = state.drapes.get(key); return e ? e.status : 'idle'; }
/** The URLs of the GLBs fetched so far (drapes, then the clasp, in order). */
export function fetchedGLBs() { return state.fetched.slice(); }

/** Load the Vein clasp GLB and hand it to garment-mesh. Resolves to true when it is in use. */
export async function preloadClasp() {
  if (state.clasp.status === 'ready') return true;
  if (state.clasp.promise) return state.clasp.promise;
  state.clasp.status = 'loading';
  state.clasp.promise = (async () => {
    try {
      const m = state.manifest || await loadManifest();
      if (!m || !m.clasp || !m.clasp.url) throw new Error('no clasp in the manifest');
      const url = urlOf(m.clasp.url);
      state.fetched.push(url);
      const gltf = await parseGLB(await bytesOf(url));
      const nodes = {};
      gltf.scene.traverse((o) => { if (o.isMesh && (o.name === 'plate' || o.name === 'plaque')) nodes[o.name] = dequantise(o, Number(m.transform && m.transform.scale) || 100); });
      if (!nodes.plate || !nodes.plaque) throw new Error('clasp.glb lacks the plate or the plaque');
      // the manifest's frame note: the plaque stands 0.75 cm off over the wrap's tabs, 0.42 cm over the flap end
      setClaspModel({ plate: nodes.plate, plaque: nodes.plaque, liftCm: { on: 0.75, off: 0.42 } });
      state.clasp.status = 'ready';
      tell({ type: 'clasp' });
      return true;
    } catch (err) {
      console.warn('Prepared drapes: the clasp could not be loaded; the placeholder stands in.', err);
      state.clasp.status = 'failed';
      tell({ type: 'clasp', failed: true });
      return false;
    }
  })();
  return state.clasp.promise;
}
export function claspStatus() { return state.clasp.status; }

/** How a body compares with a band's bake figure: 'exact' | 'near' (within 3 cm) | 'other'. */
export function bodyMatch(params, figure) {
  if (!params || !figure) return 'other';
  const pairs = [[params.heightCm ?? params.height, figure.height], [params.bust, figure.bust], [params.waist, figure.waist], [params.hip, figure.hip], [params.hipDepth, figure.hipDepth]];
  if (pairs.some(([a, b]) => !Number.isFinite(Number(a)) || !Number.isFinite(Number(b)))) return 'other';
  const worst = Math.max(...pairs.map(([a, b]) => Math.abs(Number(a) - Number(b))));
  return worst <= EXACT_TOLERANCE_CM ? 'exact' : worst <= 3 ? 'near' : 'other';
}

/**
 * What the stage will draw for a wrap draft on a body (params as mannequinProfile gives them), as
 * far as is known without building: 'prepared' | 'simplified' | 'concept'.
 */
export function expectedRendering(d, params) {
  const spec = wrapSpec(d);
  const v = variantFor(spec);
  if (!v) return state.manifest ? 'concept' : 'simplified';
  if (v.rendering !== 'prepared') return v.rendering || 'simplified';
  if (drapeStatus(v.key) !== 'ready') return 'simplified';
  void params;
  return 'prepared';
}

/**
 * The wrap zip as the bake saw it: the base (the same draft: a base cut for a band is drafted the
 * same for every body in it) built on the band's bake figure. Cached by band, side and display.
 */
const bakeRings = new Map();
function bakeRing(v, base, display) {
  const draft = base && base.draft;
  const fig = state.manifest && state.manifest.bands && state.manifest.bands[v.band] && state.manifest.bands[v.band].figure;
  if (!draft || !fig) return null;
  const key = `${v.band}|${v.side}|${display}|${JSON.stringify(draft.shape3d && draft.shape3d.wrapZip && draft.shape3d.wrapZip.line && draft.shape3d.wrapZip.line.length)}`;
  if (bakeRings.has(key)) return bakeRings.get(key);
  let ring = null;
  try {
    const heel = Number(state.manifest.transform && state.manifest.transform.heelCm) || 7;
    const prof = mannequinProfile({ heightCm: fig.height, bust: fig.bust, waist: fig.waist, hip: fig.hip, hipDepth: fig.hipDepth, heelCm: heel });
    const res = buildOutfit([draft], prof, { display, girths: bodyGirths({ params: prof.params }, 0) });
    const b = res.modules.find((m) => m && m.wrapZip);
    ring = b ? b.wrapZip.ring.map((q) => q.p) : null;
  } catch (err) { console.warn('Prepared drapes: the bake ring could not be built.', err); ring = null; }
  bakeRings.set(key, ring);
  return ring;
}

let fallback = null; // the builder registered before this one (the procedural wrap)
const procedural = (d, fit, ctx, rendering, drape) => {
  const r = fallback ? fallback(d, fit, ctx) : null;
  if (r) { r.rendering = rendering; r.drape = drape; }
  return r;
};

/**
 * The wrap's builder (registered for 'wrap-extension'): the prepared drape when its variant is
 * prepared, loaded and fits this body; else the procedural wrap, labelled (drape.status: 'loading',
 * 'failed', 'simplified', 'concept'), its GLB loading meanwhile when it can be.
 */
export function buildPrepared(d, fit, ctx) {
  const WZ = ctx && ctx.wrapBase && ctx.wrapBase.wrapZip;
  if (!WZ) return fallback ? fallback(d, fit, ctx) : null;
  const spec = wrapSpec(d);
  if (!state.manifest) {
    if (state.autoLoad && state.manifestStatus === 'idle') loadManifest();
    return procedural(d, fit, ctx, 'simplified', { status: state.manifestStatus === 'failed' ? 'failed' : 'loading', label: state.manifestStatus === 'failed' ? DRAPE_LABELS.simplified : DRAPE_LABELS.loading, ...spec });
  }
  const v = variantFor(spec);
  if (!v) return procedural(d, fit, ctx, 'concept', { status: 'concept', label: DRAPE_LABELS.concept, action: DRAPE_LABELS.seeOnSample, ...spec });
  if (v.rendering !== 'prepared') return procedural(d, fit, ctx, v.rendering === 'concept' ? 'concept' : 'simplified', { status: v.rendering || 'simplified', label: DRAPE_LABELS.simplified, key: v.key, ...spec });
  const e = state.drapes.get(v.key);
  if (!e || e.status !== 'ready') {
    if (!e && state.autoLoad) preloadDrape(spec);
    const failed = e && e.status === 'failed';
    return procedural(d, fit, ctx, 'simplified', { status: failed ? 'failed' : 'loading', label: failed ? DRAPE_LABELS.simplified : DRAPE_LABELS.loading, key: v.key, ...spec });
  }
  const band = state.manifest.bands && state.manifest.bands[v.band];
  const match = bodyMatch(fit && fit.params, band && band.figure);
  const exact = match === 'exact';
  const ringBake = exact ? null : bakeRing(v, ctx.wrapBase, ctx.luxe ? 'luxe' : 'workshop');
  if (!exact && !ringBake) return procedural(d, fit, ctx, 'concept', { status: 'concept', label: DRAPE_LABELS.concept, action: DRAPE_LABELS.seeOnSample, key: v.key, ...spec });
  const res = buildWrapFromDrape(d, fit, ctx, e.data, { exact, ringBake });
  if (!res) return procedural(d, fit, ctx, 'simplified', { status: 'failed', label: DRAPE_LABELS.simplified, key: v.key, ...spec });
  if (res.concept) return procedural(d, fit, ctx, 'concept', { status: 'concept', label: DRAPE_LABELS.concept, action: DRAPE_LABELS.seeOnSample, key: v.key, maxPushCm: res.maxPushCm, ...spec });
  res.drape = { ...res.drape, status: match === 'exact' ? 'prepared' : 'approximated', label: match === 'exact' ? DRAPE_LABELS.prepared(v) : DRAPE_LABELS.approximated, match, ...spec };
  return res;
}

fallback = registerBuilder('wrap-extension', buildPrepared);
if (fallback === buildPrepared) fallback = null;
