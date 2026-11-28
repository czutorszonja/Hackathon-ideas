// 3D skirt preview: a parametric mannequin (or a normalized body scan) in a
// soft studio, wearing the drafted skirt. Browser only.
//
// Conventions: centimetres, Y up, feet at y = 0, body centred on x = z = 0,
// facing +Z.

import * as THREE from '../vendor/three/three.module.js';
import { OrbitControls } from '../vendor/three/addons/controls/OrbitControls.js';
import { makeMannequin, mannequinProfile, convexHull2D, polygonPerimeter, rayToPolygon } from './mannequin.js';
import { makeSkirtGeometry, applySway } from './skirt-mesh.js';

const MANNEQUIN_COLOR = '#c6c1bb'; // warm grey dress-form
const SCAN_COLOR = '#c9c4be';      // neutral matte for body scans
const DEFAULT_FABRIC = { color: '#2f4f6f', sheen: 0.35, pattern: null };
const MOTIONS = ['still', 'sway', 'walk'];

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

function gradientBackground() {
  const [c, g] = canvas2d(4, 512);
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#f6f3ef');
  grd.addColorStop(0.55, '#ece6df');
  grd.addColorStop(1, '#d9d1c7');
  g.fillStyle = grd;
  g.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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

function addThreadNoise(g, w, h, strength = 10) {
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  let seed = 1234567;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const n = (rnd() - 0.5) * strength + ((x + y) % 4 < 2 ? 2 : -2);
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
  }
  g.putImageData(img, 0, 0);
}

/** Pattern texture; returns { texture, periodCm } (uv units are cm). */
function patternTexture(pattern, color) {
  const S = 128;
  const [c, g] = canvas2d(S, S);
  const col = new THREE.Color(color);
  const css = `#${col.getHexString()}`;
  let periodCm = 2.4;
  if (pattern === 'gingham') {
    g.fillStyle = '#f6f3ec';
    g.fillRect(0, 0, S, S);
    g.globalAlpha = 0.55;
    g.fillStyle = css;
    g.fillRect(0, 0, S / 2, S);
    g.fillRect(0, 0, S, S / 2);
    g.globalAlpha = 1;
    g.fillRect(0, 0, S / 2, S / 2);
    periodCm = 2.2;
  } else if (pattern === 'stripe') {
    g.fillStyle = css;
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#f4efe6';
    g.fillRect(S * 0.08, 0, S * 0.3, S);
    periodCm = 3.2;
  } else {
    return null;
  }
  addThreadNoise(g, S, S, 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / periodCm, 1 / periodCm);
  t.userData.periodCm = periodCm;
  return t;
}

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

/** A tiny procedural photo studio (softboxes in a grey room) for reflections. */
function studioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  const geos = [];
  const mats = [];
  const roomGeo = new THREE.BoxGeometry(20, 12, 20);
  const roomMat = new THREE.MeshBasicMaterial({ color: 0x6f6862, side: THREE.BackSide });
  geos.push(roomGeo); mats.push(roomMat);
  const room = new THREE.Mesh(roomGeo, roomMat);
  room.position.y = 4;
  env.add(room);
  const floorGeo = new THREE.PlaneGeometry(20, 20);
  const floorMat = new THREE.MeshBasicMaterial({ color: 0x9a9188 });
  geos.push(floorGeo); mats.push(floorMat);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.9;
  env.add(floor);
  const panel = (w, h, intensity, tint, pos) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(intensity), side: THREE.DoubleSide });
    geos.push(geo); mats.push(mat);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(...pos);
    m.lookAt(0, 0.5, 0);
    env.add(m);
  };
  panel(5, 4, 9, 0xfff2e2, [-6, 4, 6]);   // key softbox
  panel(3, 6, 6, 0xe6eeff, [7, 2.5, -6]); // rim strip
  panel(8, 8, 2.5, 0xffffff, [0, 9.5, 0]); // overhead
  panel(6, 3, 2, 0xfff8f0, [7, 1, 6]);    // fill
  const rt = pmrem.fromScene(env, 0.035);
  for (const g of geos) g.dispose();
  for (const m of mats) m.dispose();
  pmrem.dispose();
  return rt;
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
  const top = Math.min(maxY, waistY + 8);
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
    for (let k = 0; k <= count; k++) {
      const pts = buckets[k].length >= 3 ? torsoOnly(buckets[k]) : [];
      if (pts.length >= 3) sections.push({ y: bottom + k * step, hull: convexHull2D(pts) });
    }
  }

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

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export function createPreview(container, opts = {}) {
  const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const reduced = !!(reducedQuery && reducedQuery.matches);

  const noop = () => {};
  if (!container || !canUseWebGL()) {
    const box = container ? showUnavailable(container) : null;
    return {
      isWebGLAvailable: false,
      setBodyFromMeasurements: noop,
      setBodyFromMesh: noop,
      setGarment: noop,
      setFabric: noop,
      setMotion: noop,
      setAutoRotate: noop,
      resetView: noop,
      snapshot: () => null,
      dispose: () => { if (box) box.remove(); },
    };
  }

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' });
  } catch (err) {
    const box = showUnavailable(container);
    return {
      isWebGLAvailable: false,
      setBodyFromMeasurements: noop, setBodyFromMesh: noop, setGarment: noop, setFabric: noop,
      setMotion: noop, setAutoRotate: noop, resetView: noop, snapshot: () => null,
      dispose: () => box.remove(),
    };
  }

  // ---- renderer / scene ---------------------------------------------------
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.setAttribute('aria-label', opts.label || '3D preview of the skirt on a mannequin. Drag to turn, pinch or scroll to zoom.');
  canvas.setAttribute('role', 'img');
  container.appendChild(canvas);

  const scene = new THREE.Scene();
  const bgTex = gradientBackground();
  scene.background = bgTex;
  const envRT = studioEnvironment(renderer);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.55;

  const hemi = new THREE.HemisphereLight(0xfbf8f4, 0xb3aba2, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff4e9, 2.3);
  key.position.set(-90, 230, 150);
  key.castShadow = true;
  const isSmall = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 600;
  key.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -75, right: 75, top: 120, bottom: -75, near: 50, far: 600 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.25;
  key.shadow.radius = 4;
  key.target.position.set(0, 70, 0);
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xe4ecff, 1.6);
  rim.position.set(140, 170, -170);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff6ea, 0.45);
  fill.position.set(170, 60, 140);
  scene.add(fill);

  // floor disc with soft edge + contact shadow
  const floorAlpha = radialTexture('255,255,255', '#000', [[0, 1], [0.55, 0.95], [1, 0]]);
  const floorMat = new THREE.MeshStandardMaterial({ color: '#e8e1d7', roughness: 0.95, metalness: 0, transparent: true, alphaMap: floorAlpha, depthWrite: false });
  const floorGeo = new THREE.CircleGeometry(95, 96);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const contactTex = radialTexture('0,0,0', 'rgba(0,0,0,0)', [[0, 0.55], [0.45, 0.28], [1, 0]]);
  const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.6 });
  const contactGeo = new THREE.PlaneGeometry(52, 44);
  const contact = new THREE.Mesh(contactGeo, contactMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, 0.06, 3);
  contact.renderOrder = 1;
  scene.add(contact);

  // ---- body -------------------------------------------------------------------
  const mannequinMat = new THREE.MeshStandardMaterial({ color: MANNEQUIN_COLOR, roughness: 0.52, metalness: 0 });
  const scanMat = new THREE.MeshStandardMaterial({ color: SCAN_COLOR, roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
  const mannequin = new THREE.Mesh(new THREE.BufferGeometry(), mannequinMat);
  mannequin.castShadow = true;
  mannequin.receiveShadow = true;
  scene.add(mannequin);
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
  scene.add(skirt);
  let garment = null;
  let restPositions = null;

  // ---- camera / controls ---------------------------------------------------
  const camera = new THREE.PerspectiveCamera(28, 1, 10, 1000) // tight near/far: 16-bit depth buffers exist (phones, software GL);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 45;
  controls.maxDistance = 520;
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
  let amp = motion === 'still' ? 0 : 1;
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

  function frameCamera(force = false) {
    if (!bodyFit) return;
    if (framed && userMoved && !force) return; // respect the visitor's own view
    framed = true;
    if (force) userMoved = false;
    const fit = bodyFit;
    // waist-to-knee, extended to show the whole hem of longer skirts
    const hemY = skirt.visible && skirt.geometry.userData.hemY != null ? skirt.geometry.userData.hemY : fit.kneeY;
    const top = fit.waistY + 18;
    const bottom = Math.max(Math.min(fit.kneeY - 12, hemY - 9), 4);
    const ty = (top + bottom) / 2;
    const half = (top - bottom) / 2;
    const vfov = THREE.MathUtils.degToRad(camera.fov / 2);
    const distV = (half / Math.tan(vfov)) * 1.08;
    const distH = 48 / (Math.tan(vfov) * Math.max(0.3, camera.aspect));
    const dist = THREE.MathUtils.clamp(Math.max(distV, distH), controls.minDistance, controls.maxDistance);
    const dir = new THREE.Vector3(0.38, 0.2, 1).normalize();
    controls.target.set(0, ty, 0);
    camera.position.copy(controls.target).addScaledVector(dir, dist);
    camera.lookAt(controls.target);
    controls.update();
    dirty = true;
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

  function setBodyFromMeasurements(m = {}) {
    if (disposed) return;
    const geo = makeMannequin(m);
    const prof = mannequinProfile(m);
    const old = mannequin.geometry;
    mannequin.geometry = geo;
    old.dispose();
    if (scanMesh) { scene.remove(scanMesh); scanMesh = null; }
    mannequin.visible = true;
    const wasScan = bodyFit && bodyFit.fromScan;
    bodyFit = {
      waistY: prof.waistY, hipY: prof.hipY, kneeY: prof.kneeY, heightCm: prof.heightCm,
      aspect: prof.aspect, radiusAt: prof.radiusAt, sampleGirth: prof.sampleGirth,
    };
    frameCamera(!!wasScan);
    rebuildSkirt();
  }

  function setBodyFromMesh(mesh, info = {}) {
    if (disposed || !mesh || !mesh.geometry || !mesh.geometry.attributes.position) return;
    const geo = mesh.geometry;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (scanMesh) scene.remove(scanMesh);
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
    scene.add(scanMesh);
    mannequin.visible = false;
    const box = new THREE.Box3().setFromObject(mesh);
    const h = box.max.y - Math.min(0, box.min.y);
    const waistY = Number.isFinite(info.waistY) ? info.waistY : 0.63 * h;
    const hipY = Number.isFinite(info.hipY) && info.hipY < waistY ? info.hipY : waistY - 20;
    bodyFit = sliceBodyMesh(mesh, { waistY, hipY, slices: info.slices });
    framed = false;
    frameCamera(true);
    rebuildSkirt();
  }

  function setGarment(shape) {
    if (disposed) return;
    garment = shape ? { ...shape } : null;
    rebuildSkirt();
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
    if (patternTex) { patternTex.dispose(); patternTex = null; }
    const pattern = fabric.pattern === 'gingham' || fabric.pattern === 'stripe' ? fabric.pattern : null;
    if (pattern) {
      patternTex = patternTexture(pattern, base);
      patternTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      fabricMat.map = patternTex;
      fitPatternRepeat();
      fabricMat.color.set('#ffffff');
    } else {
      fabricMat.map = null;
      fabricMat.color.copy(base);
    }
    fabricMat.roughness = 0.86 - 0.32 * sheen;
    fabricMat.sheen = 0.15 + 0.85 * sheen;
    fabricMat.sheenRoughness = 0.65 - 0.3 * sheen;
    fabricMat.sheenColor.copy(base).lerp(new THREE.Color('#ffffff'), 0.55);
    fabricMat.needsUpdate = true;
    dirty = true;
  }

  function setMotion(m) {
    if (!MOTIONS.includes(m)) return;
    motion = m;
    if (m !== 'still') swayMode = m;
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
    const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    const moved = controls.update(dt);
    const target = motion === 'still' ? 0 : 1;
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
    if (moved || dirty) render();
    raf = requestAnimationFrame(tick);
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
  updateRunning();
  render();

  function snapshot() {
    if (disposed) return null;
    render();
    return canvas.toDataURL('image/png');
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    running = false;
    cancelAnimationFrame(raf);
    if (ro) ro.disconnect(); else window.removeEventListener('resize', resize);
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    if (reducedQuery && reducedQuery.removeEventListener) reducedQuery.removeEventListener('change', onReducedChange);
    controls.dispose();
    if (scanMesh) scene.remove(scanMesh);
    for (const g of [mannequin.geometry, skirt.geometry, floorGeo, contactGeo]) g.dispose();
    for (const m of [mannequinMat, scanMat, fabricMat, floorMat, contactMat]) m.dispose();
    for (const t of [bgTex, floorAlpha, contactTex, weaveTex, patternTex]) if (t) t.dispose();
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
    /** Re-frame the camera on the waist-to-knee area. */
    resetView: () => frameCamera(true),
    snapshot,
    dispose,
    // for debugging / demos
    get motion() { return motion; },
    _three: { scene, camera, renderer, controls, skirt, mannequin, get bodyFit() { return bodyFit; }, get scanMesh() { return scanMesh; } },
    /** Pose the cloth at a given time (for screenshots / tests). */
    _setTime(t, mode = swayMode) {
      simTime = t;
      if (restPositions) applySway(skirt.geometry, restPositions, t, { amplitude: 1, mode });
      skirtAtRest = false;
      render();
    },
  };
}
