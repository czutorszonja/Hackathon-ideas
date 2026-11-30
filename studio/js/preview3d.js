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
import { buildOutfit, bodyGirths, changedGirths, outfitFitReport, prepareMotion, applyOutfitMotion, wornDrafts } from './garment-mesh.js';

const MANNEQUIN_COLOR = '#c6c1bb'; // warm grey dress-form
const SCAN_COLOR = '#c9c4be';      // neutral matte for body scans
const DEFAULT_FABRIC = { color: '#2f4f6f', sheen: 0.35, pattern: null };
const MOTIONS = ['still', 'sway', 'walk'];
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

// ---- reversible faces: procedural prints (uv units are cm) -------------------

const PRINTS = ['poppy', 'stripe', 'gingham', 'linen', 'indigo', 'plain'];
const DEFAULT_FACES = {
  side1: { print: 'poppy', colors: ['#EDE1C8', '#BB1735', '#E8962E', '#303030', '#A69577'] },
  side2: { print: 'plain', colors: ['#8C6447'] },
};

function seededRandom(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}

function cssColor(c, fallback) {
  try { return `#${new THREE.Color(c || fallback).getHexString()}`; } catch { return fallback; }
}
function shade(c, k) {
  const col = new THREE.Color(c);
  if (k >= 0) col.lerp(new THREE.Color('#ffffff'), k); else col.lerp(new THREE.Color('#000000'), -k);
  return `#${col.getHexString()}`;
}

/** Draw fn(g, ox, oy) at the 9 wrapped offsets so motifs tile seamlessly. */
function wrapped(S, fn) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); }

/** A stylised 1970s poppy: rounded petals, dark heart, stamen dots. */
function drawPoppy(g, x, y, r, rot, petal, heart, dark, rnd) {
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const n = 5;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    g.save();
    g.rotate(a);
    g.fillStyle = petal;
    g.beginPath();
    g.ellipse(r * 0.52, 0, r * 0.62, r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    // a soft fold line on each petal
    g.strokeStyle = shade(petal, -0.25);
    g.lineWidth = r * 0.05;
    g.beginPath();
    g.moveTo(r * 0.25, 0);
    g.quadraticCurveTo(r * 0.7, r * 0.08 * (rnd() - 0.5), r * 0.98, 0);
    g.stroke();
    g.restore();
  }
  g.fillStyle = heart;
  g.beginPath(); g.arc(0, 0, r * 0.34, 0, Math.PI * 2); g.fill();
  g.fillStyle = dark;
  g.beginPath(); g.arc(0, 0, r * 0.2, 0, Math.PI * 2); g.fill();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    g.beginPath(); g.arc(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.045, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

/**
 * Print texture for a face: { texture, periodCm } or null for plain. colors
 * follow the catalogue: [ground, motif, accent, dark, leaf].
 */
function printTexture(print, colors = [], baseColor) {
  const c0 = cssColor(colors[0] || baseColor, '#EDE1C8');
  let S = 256;
  let periodCm = 3;
  let c; let g;
  const tex = () => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.userData.periodCm = periodCm;
    return t;
  };
  if (print === 'poppy') {
    S = 512; periodCm = 21;
    [c, g] = canvas2d(S, S);
    const petal = cssColor(colors[1], '#BB1735');
    const accent = cssColor(colors[2], '#E8962E');
    const dark = cssColor(colors[3], '#303030');
    const leaf = cssColor(colors[4], '#A69577');
    const rnd = seededRandom(7);
    g.fillStyle = c0; g.fillRect(0, 0, S, S);
    // folk filler: tiny accent dots and sprigs
    for (let k = 0; k < 60; k++) {
      const x = rnd() * S; const y = rnd() * S;
      wrapped(S, (ox, oy) => { g.fillStyle = shade(accent, 0.15); g.beginPath(); g.arc(x + ox, y + oy, 3 + rnd() * 2, 0, Math.PI * 2); g.fill(); });
    }
    const flowers = [[90, 110, 62], [330, 70, 50], [230, 270, 70], [440, 330, 56], [120, 410, 52], [370, 480, 40], [20, 250, 34]];
    // stems and leaves first
    for (const [x, y, r] of flowers) {
      const a = rnd() * Math.PI * 2;
      wrapped(S, (ox, oy) => {
        g.strokeStyle = leaf; g.lineWidth = 7; g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.bezierCurveTo(x + ox + r * 0.6, y + oy + r * 0.8, x + ox - r * 0.4, y + oy + r * 1.3, x + ox + r * 0.2, y + oy + r * 1.8);
        g.stroke();
        g.fillStyle = leaf;
        for (const sgn of [1, -1]) {
          g.save();
          g.translate(x + ox + r * 0.15, y + oy + r * 1.05);
          g.rotate(a * 0.2 + sgn * 0.9);
          g.beginPath(); g.ellipse(sgn * r * 0.38, 0, r * 0.4, r * 0.13, 0, 0, Math.PI * 2); g.fill();
          g.restore();
        }
      });
    }
    for (const [x, y, r] of flowers) {
      const rot = rnd() * Math.PI;
      wrapped(S, (ox, oy) => drawPoppy(g, x + ox, y + oy, r, rot, petal, accent, dark, seededRandom(Math.round(x * 13 + y))));
    }
    addThreadNoise(g, S, S, 6);
    return { texture: tex(), periodCm };
  }
  if (print === 'stripe') {
    S = 128; periodCm = 3.2;
    [c, g] = canvas2d(S, S);
    const c1 = cssColor(colors[1], '#f4efe6');
    g.fillStyle = c0; g.fillRect(0, 0, S, S);
    g.fillStyle = c1; g.fillRect(S * 0.1, 0, S * 0.32, S);
    g.fillStyle = shade(c1, -0.12); g.fillRect(S * 0.6, 0, S * 0.06, S);
    addThreadNoise(g, S, S, 8);
    return { texture: tex(), periodCm };
  }
  if (print === 'gingham') {
    S = 128; periodCm = 2.4;
    [c, g] = canvas2d(S, S);
    const ground = cssColor(colors[1], '#f6f3ec');
    g.fillStyle = ground; g.fillRect(0, 0, S, S);
    g.globalAlpha = 0.55; g.fillStyle = c0;
    g.fillRect(0, 0, S / 2, S); g.fillRect(0, 0, S, S / 2);
    g.globalAlpha = 1; g.fillRect(0, 0, S / 2, S / 2);
    addThreadNoise(g, S, S, 8);
    return { texture: tex(), periodCm };
  }
  if (print === 'linen') {
    S = 256; periodCm = 9;
    [c, g] = canvas2d(S, S);
    g.fillStyle = c0; g.fillRect(0, 0, S, S);
    const rnd = seededRandom(11);
    // the fine plain weave: faint alternating threads both ways
    for (let k = 0; k < S; k += 2) {
      g.fillStyle = k % 4 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      g.fillRect(0, k, S, 1); g.fillRect(k, 0, 1, S);
    }
    // slub weave: irregular thick-and-thin threads in both directions, the
    // thing that makes linen read as linen from a distance
    for (let k = 0; k < 300; k++) {
      const horiz = k % 3 !== 0; // more slubs in the weft
      const p = rnd() * S; const start = rnd() * S; const len = 25 + rnd() * 150;
      const w = 1.2 + rnd() * 2.8;
      const light = rnd() < 0.55;
      g.strokeStyle = shade(c0, light ? 0.14 + rnd() * 0.12 : -(0.12 + rnd() * 0.12));
      g.globalAlpha = 0.45 + rnd() * 0.3;
      g.lineWidth = w;
      g.lineCap = 'round';
      const wob = (rnd() - 0.5) * 1.5;
      wrapped(S, (ox, oy) => {
        g.beginPath();
        if (horiz) { g.moveTo(start + ox, p + oy); g.quadraticCurveTo(start + len / 2 + ox, p + oy + wob, start + len + ox, p + oy); } else { g.moveTo(p + ox, start + oy); g.quadraticCurveTo(p + ox + wob, start + len / 2 + oy, p + ox, start + len + oy); }
        g.stroke();
      });
    }
    g.globalAlpha = 1;
    addThreadNoise(g, S, S, 14);
    return { texture: tex(), periodCm };
  }
  if (print === 'indigo') {
    S = 512; periodCm = 30;
    [c, g] = canvas2d(S, S);
    const base = cssColor(colors[0] || baseColor, '#25395f');
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    const rnd = seededRandom(23);
    const tint = (to, k) => { const col = new THREE.Color(base).lerp(new THREE.Color(to), k); return `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`; };
    // hand-dyed indigo: the warp takes the dye unevenly, so the cloth shows
    // soft lengthwise streaks of lighter and deeper blue
    for (let k = 0; k < 55; k++) {
      const x = rnd() * S; const w = 10 + rnd() * 30; const y0 = rnd() * S; const len = S * (0.3 + rnd() * 0.9);
      const light = rnd() < 0.5;
      const rgb = tint(light ? '#9fb3d1' : '#081022', light ? 0.04 + rnd() * 0.05 : 0.05 + rnd() * 0.06);
      wrapped(S, (ox, oy) => {
        const grd = g.createLinearGradient(0, y0 + oy, 0, y0 + oy + len);
        grd.addColorStop(0, `rgba(${rgb},0)`); grd.addColorStop(0.5, `rgba(${rgb},0.5)`); grd.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = grd; g.filter = 'blur(1.5px)'; g.fillRect(x + ox, y0 + oy, w, len); g.filter = 'none';
      });
    }
    // a few very soft dip marks (gentle, not tie-dye)
    for (let k = 0; k < 10; k++) {
      const x = rnd() * S; const y = rnd() * S; const r = 90 + rnd() * 120;
      const rgb = tint('#8ea3c3', 0.08);
      wrapped(S, (ox, oy) => {
        const grd = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r);
        grd.addColorStop(0, `rgba(${rgb},0.35)`); grd.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = grd; g.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      });
    }
    // the weft slub of hand-woven cloth
    for (let k = 0; k < 200; k++) {
      const p = rnd() * S; const st = rnd() * S; const len = 15 + rnd() * 80;
      g.strokeStyle = rnd() < 0.5 ? 'rgba(175,195,225,0.10)' : 'rgba(5,10,25,0.12)';
      g.lineWidth = 0.8 + rnd() * 1.6;
      const j = rnd() - 0.5;
      wrapped(S, (ox, oy) => { g.beginPath(); g.moveTo(st + ox, p + oy); g.lineTo(st + len + ox, p + oy + j); g.stroke(); });
    }
    addThreadNoise(g, S, S, 10);
    return { texture: tex(), periodCm };
  }
  return null;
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
function bodyParams(m = {}) {
  const out = { ...m };
  if (out.heightCm == null && out.height != null) out.heightCm = out.height;
  return out;
}

/** Mannequin params after the body changes by delta cm (limbs in proportion). */
function changedParams(base, delta) {
  const prof = mannequinProfile(base); // fills the defaults (incl. upperArm, thigh)
  const p = prof.params;
  const g = changedGirths(p, delta);
  return { ...base, bust: g.bust, waist: g.waist, hip: g.hip, upperArm: g.upperArm, thigh: g.thigh };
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
    getFitReport: report,
    flush: noop,
    resetView: noop,
    setView: () => 'front',
    snapshot: () => null,
    dispose: noop,
  };
}

function clampDelta(d) { return THREE.MathUtils.clamp(Number(d) || 0, -30, 30); }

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
  const baseLabel = opts.label || '3D preview of your garments on a mannequin. Drag to turn, pinch or scroll to zoom.';
  canvas.setAttribute('aria-label', baseLabel);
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
  // the body and everything worn on it: 'walk' shifts its weight from foot to foot
  const figure = new THREE.Group();
  figure.name = 'figure';
  scene.add(figure);
  figure.add(mannequin);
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
  let outfitDrafts = [];
  let outfit = null;          // last buildOutfit result
  let outfitMeshes = [];      // [{ geo, front, back, prep, module }]
  let trimMeshes = [];
  let faces = { side1: { ...DEFAULT_FACES.side1 }, side2: { ...DEFAULT_FACES.side2 } };
  let moduleFaces = [];       // per module index: { side1, side2 } or undefined
  let face = 'side1';
  let lastReport = [];
  const printCache = new Map(); // key -> { texture, periodCm }
  const trimMats = {
    zip: new THREE.MeshStandardMaterial({ color: '#5a4630', roughness: 0.4, metalness: 0.55 }),
    metal: new THREE.MeshStandardMaterial({ color: '#b49c84', roughness: 0.32, metalness: 0.85 }),
    ribbon: new THREE.MeshStandardMaterial({ color: '#581213', roughness: 0.55, metalness: 0, side: THREE.DoubleSide }),
    stitch: new THREE.MeshStandardMaterial({ color: '#3a3330', roughness: 0.9, metalness: 0 }),
    // seams: a soft shadow line that darkens whatever face is out
    seam: new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }),
  };
  let bodyBase = bodyParams(opts.body || {});
  let bodyDelta = 0;
  let bodyProfile = null; // mannequin profile (or a scan + mannequin limbs)
  let pendingBody = false; // a body change waiting to be drawn (slider drags rebuild at most every ~120 ms)
  let lastBodyBuild = 0;
  let bodyTimer = 0;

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

  /** Camera directions for the named views (towards the camera from the target). */
  const VIEW_DIRS = {
    front: [0.5, 0.2, 1],
    back: [-0.45, 0.2, -1],
    side: [1, 0.15, 0.12],
    // three-quarter: the side lacing and the waist tabs read clearly past the A-pose arm
    adjusters: [0.95, 0.12, 0.85],
  };
  let view = 'front';

  function frameCamera(force = false) {
    if (!bodyFit) return;
    if (view === 'adjusters' && frameAdjusters(force)) return;
    if (framed && userMoved && !force) return; // respect the visitor's own view
    framed = true;
    if (force) userMoved = false;
    const fit = bodyFit;
    // waist-to-knee, extended to show the whole hem of longer skirts; an
    // outfit shows every module (with the head when there is a bodice)
    const hemY = skirt.visible && skirt.geometry.userData.hemY != null ? skirt.geometry.userData.hemY : fit.kneeY;
    let top = fit.waistY + 18;
    let bottom = Math.max(Math.min(fit.kneeY - 12, hemY - 9), 4);
    let halfW = 48;
    if (outfit && outfit.modules.length) {
      const hasTop = outfit.modules.some((m) => m.type === 'bodice' || m.type === 'sleeve');
      top = hasTop ? fit.heightCm + 3 : Math.max(top, outfit.bounds.maxY + 12);
      bottom = Math.max(2, Math.min(bottom, outfit.bounds.minY - 8));
      // the A-pose arms need width; on a narrow (portrait) screen let the hands
      // go a little past the edges so the outfit fills the height instead
      if (hasTop) halfW = camera.aspect < 0.62 ? 41 : camera.aspect < 0.85 ? 50 : 58;
    }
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
    const print = PRINTS.includes(f.print) ? f.print : 'plain';
    const colors = Array.isArray(f.colors) && f.colors.length ? f.colors : [f.color || (side === 'side1' ? '#BB1735' : '#8C6447')];
    return { print, colors, color: f.color || colors[0] };
  }

  function printFor(spec) {
    const key = `${spec.print}|${spec.colors.join(',')}`;
    if (!printCache.has(key)) {
      const pt = printTexture(spec.print, spec.colors, spec.color);
      if (pt) {
        pt.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        // u and v are cloth centimetres (garment-mesh.js): one shared texture
        // per print, at its true scale everywhere (no copies, no re-uploads)
        pt.texture.repeat.set(1 / pt.periodCm, 1 / pt.periodCm);
        pt.texture.needsUpdate = true;
      }
      printCache.set(key, pt);
    }
    return printCache.get(key);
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
   * outer + inner mesh pair.
   */
  function makeFaceMaterial() {
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', roughness: 0.82, metalness: 0, side: THREE.DoubleSide,
      sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color('#ffffff'),
      bumpMap: weaveTex, bumpScale: 0.12, map: whiteTex,
    });
    mat.shadowSide = THREE.DoubleSide;
    const u = {
      map2: { value: whiteTex },
      uvScale2: { value: new THREE.Vector2(1, 1) },
      tint1: { value: new THREE.Color('#ffffff') },
      tint2: { value: new THREE.Color('#ffffff') },
    };
    mat.userData.faceUniforms = u;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D map2;\nuniform vec2 uvScale2;\nuniform vec3 tint1;\nuniform vec3 tint2;')
        .replace('#include <map_fragment>', [
          '#ifdef USE_MAP',
          '  vec4 sampledDiffuseColor = gl_FrontFacing ? texture2D( map, vMapUv ) : texture2D( map2, vMapUv * uvScale2 );',
          '  diffuseColor *= sampledDiffuseColor;',
          '#endif',
          '  diffuseColor.rgb *= gl_FrontFacing ? tint1 : tint2;',
        ].join('\n'));
    };
    mat.customProgramCacheKey = () => 'szugar-two-faced-cloth';
    return mat;
  }

  /** Point a module's material at its outer and inner faces. */
  function applyFaces(mat, outerSpec, innerSpec) {
    const u = mat.userData.faceUniforms;
    const p1 = printFor(outerSpec); const p2 = printFor(innerSpec);
    const t1 = p1 ? p1.texture : whiteTex; const t2 = p2 ? p2.texture : whiteTex;
    mat.map = t1;
    u.map2.value = t2;
    // the shader takes the outer texture's uv transform; rescale for the inner one
    u.uvScale2.value.set(t2.repeat.x / (t1.repeat.x || 1), t2.repeat.y / (t1.repeat.y || 1));
    u.tint1.value.set(p1 ? '#ffffff' : (outerSpec.colors[0] || outerSpec.color));
    u.tint2.value.set(p2 ? '#ffffff' : (innerSpec.colors[0] || innerSpec.color));
    // the face the visitor sees sets the cloth's feel
    const base = new THREE.Color(outerSpec.colors[0] || outerSpec.color);
    const linenish = outerSpec.print === 'linen' || outerSpec.print === 'indigo';
    mat.roughness = linenish ? 0.9 : 0.8;
    mat.sheen = linenish ? 0.2 : 0.4;
    mat.bumpScale = outerSpec.print === 'linen' ? 0.18 : 0.1;
    mat.sheenColor.copy(base).lerp(new THREE.Color('#ffffff'), 0.6);
  }

  function refreshFaces() {
    for (const om of outfitMeshes) {
      const outer = face;
      const inner = face === 'side1' ? 'side2' : 'side1';
      applyFaces(om.front.material, faceSpec(outer, om.module.index), faceSpec(inner, om.module.index));
    }
    // the lacing ribbon picks up the bodice's inner face colour (a quiet contrast)
    const bodiceMod = outfit && outfit.modules.find((m) => m.kind === 'bodice');
    const bi = bodiceMod ? bodiceMod.index : 0;
    const inner = faceSpec(face === 'side1' ? 'side2' : 'side1', bi);
    const outerSpec = faceSpec(face, bi);
    const rib = new THREE.Color(outerSpec.print === 'plain' ? '#581213' : (inner.colors[0] || '#581213'));
    trimMats.ribbon.color.copy(rib);
    dirty = true;
  }

  // ---- outfit: geometry -------------------------------------------------------
  function clearOutfitMeshes() {
    for (const om of outfitMeshes) {
      outfitGroup.remove(om.front);
      om.geo.dispose();
      om.front.material.dispose(); // its textures are shared (printCache)
    }
    for (const tm of trimMeshes) { outfitGroup.remove(tm); tm.geometry.dispose(); }
    outfitMeshes = [];
    trimMeshes = [];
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

  function rebuildOutfit() {
    clearOutfitMeshes();
    outfit = null;
    if (!outfitDrafts.length || !bodyProfile) { lastReport = quickReport(); dirty = true; return lastReport; }
    // a scan can't be reshaped: it is dressed as it is, and the change is reported on
    const res = buildOutfit(outfitDrafts, bodyProfile, { girths: currentGirths(), reportDeltaCm: isScan() ? bodyDelta : 0 });
    outfit = res;
    const trimSinks = {};
    for (const mod of res.modules) {
      const mesh = mod.mesh;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(mesh.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(mesh.normals, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(mesh.uvs, 2));
      geo.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
      geo.computeBoundingSphere();
      // one mesh, both faces (outer on the front faces, inner on the back faces)
      const front = new THREE.Mesh(geo, makeFaceMaterial());
      front.castShadow = true; front.receiveShadow = true;
      front.name = `${mod.kind}:cloth`;
      outfitGroup.add(front);
      const prep = prepareMotion(mesh);
      outfitMeshes.push({ geo, front, prep, module: mod, mesh });
      for (const [k, t] of Object.entries(mod.trims)) (trimSinks[k] = trimSinks[k] || []).push(t);
    }
    // one merged mesh per trim material (few draw calls on phones)
    for (const [k, list] of Object.entries(trimSinks)) {
      let nv = 0; let ni = 0;
      for (const t of list) { nv += t.positions.length / 3; ni += t.indices.length; }
      const pos = new Float32Array(nv * 3); const nrm = new Float32Array(nv * 3); const idx = new Uint32Array(ni);
      let vo = 0; let io = 0;
      for (const t of list) {
        pos.set(t.positions, vo * 3); nrm.set(t.normals, vo * 3);
        for (let i = 0; i < t.indices.length; i++) idx[io + i] = t.indices[i] + vo;
        vo += t.positions.length / 3; io += t.indices.length;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(geo, trimMats[k] || trimMats.zip);
      m.castShadow = k !== 'stitch' && k !== 'seam'; m.receiveShadow = true; m.name = `trim:${k}`;
      outfitGroup.add(m);
      trimMeshes.push(m);
    }
    refreshFaces();
    lastReport = res.fits.map((f) => ({ kind: f.kind, status: f.status, setting: f.setting, message: f.message, shown: f.shown !== false }));
    if (amp > 0) poseOutfit(simTime, amp, swayMode);
    frameCamera();
    dirty = true;
    return lastReport;
  }

  function poseOutfit(t, a, mode) {
    let changed = false;
    for (const om of outfitMeshes) {
      if (!om.prep) continue;
      if (applyOutfitMotion(om.mesh, om.prep, t, { amplitude: a, mode })) {
        om.geo.attributes.position.needsUpdate = true;
        om.geo.attributes.normal.needsUpdate = true;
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
  function setOutfit(drafts) {
    if (disposed) return [];
    outfitDrafts = Array.isArray(drafts) ? drafts.filter((d) => d && d.shape3d) : [];
    // per-module faces belong to the pieces: a draft may carry its own `faces`
    moduleFaces = outfitDrafts.map((d) => (d.faces && (d.faces.side1 || d.faces.side2) ? { side1: d.faces.side1, side2: d.faces.side2 } : undefined));
    if (outfitDrafts.length) { garment = null; skirt.visible = false; }
    framed = framed && userMoved;
    flushBody(false);
    updateLabel();
    return rebuildOutfit();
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
    refreshFaces();
  }

  /** Faces for one module (pieces from different designers have different cloth). */
  function setModuleFaces(index, f) {
    if (disposed || !Number.isInteger(index) || index < 0) return;
    moduleFaces[index] = f ? { side1: f.side1 ? { ...f.side1 } : undefined, side2: f.side2 ? { ...f.side2 } : undefined } : undefined;
    refreshFaces();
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
    const geo = makeMannequin(params);
    const prof = mannequinProfile(params);
    const old = mannequin.geometry;
    mannequin.geometry = geo;
    old.dispose();
    // Free the scan's GPU buffers (three re-uploads them if the scan is shown again).
    if (scanMesh) { figure.remove(scanMesh); scanMesh.geometry.dispose(); scanMesh = null; }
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
      figure.remove(scanMesh);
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
    if (patternTex) { patternTex.dispose(); patternTex = null; }
    const pattern = ['gingham', 'stripe', 'poppy'].includes(fabric.pattern) ? fabric.pattern : null;
    if (pattern) {
      // With catalogue colours ([ground, motif, accent, dark, leaf]) or for poppy, use the
      // reversible-face prints; otherwise the plain two-tone stripe and gingham.
      const colors = Array.isArray(fabric.colors) && fabric.colors.length ? fabric.colors : null;
      if (colors || pattern === 'poppy') {
        const pt = printTexture(pattern, colors || [], base);
        patternTex = pt.texture;
        patternTex.repeat.set(1 / pt.periodCm, 1 / pt.periodCm);
      } else {
        patternTex = patternTexture(pattern, base);
      }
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

  function snapshot() {
    if (disposed) return null;
    flushBody(true);
    render();
    return canvas.toDataURL('image/png');
  }

  function dispose() {
    if (disposed) return;
    if (bodyTimer) clearTimeout(bodyTimer);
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
    if (scanMesh) { figure.remove(scanMesh); scanMesh.geometry.dispose(); }
    for (const g of [mannequin.geometry, skirt.geometry, floorGeo, contactGeo]) g.dispose();
    for (const m of [mannequinMat, scanMat, fabricMat, floorMat, contactMat]) m.dispose();
    clearOutfitMeshes();
    for (const m of Object.values(trimMats)) m.dispose();
    for (const pt of printCache.values()) if (pt) pt.texture.dispose();
    for (const t of [bgTex, floorAlpha, contactTex, weaveTex, patternTex, whiteTex]) if (t) t.dispose();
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
    /** The last fit report (same shape as setBodyChange's result). */
    getFitReport: () => lastReport.slice(),
    get face() { return face; },
    get bodyChange() { return bodyDelta; },
    /** Re-frame the camera on the garments (front view). */
    resetView: () => { view = 'front'; frameCamera(true); },
    /** Camera presets: 'front' | 'back' | 'side' | 'adjusters' (close on the side lacing and waist tabs). */
    setView,
    get view() { return view; },
    snapshot,
    dispose,
    // for debugging / demos
    get motion() { return motion; },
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

/** Procedural print for a reversible face (exposed for the studio's swatches and tests). */
export { printTexture as _printTexture };
