// SZUGAR Chrome: the statement faces of the cloth, drawn procedurally on canvas.
//
//   thorn  "Liquid thorn"   raised poured-chrome tendrils, hooked spikes and open cells on lamé
//   chrome "Liquid chrome"  clean mirror lamé with soft vertical folds
//   flow   "Mercury"        liquid-metal contour bands
//   holo   "Pearl holo"     a pearl ground with a soft pastel film
//   relief "Liquid-silver relief"  the thorn line work raised in polished metal (an accent)
//   plain                   no texture (the preview's weave bump, a matte finish)
//
// The luxe fabrics (satin, duchess, leather, crepe, organza) and the metals (silver, gold) are
// flat colours with a small relief tile (luxe-materials.js); FINISHES holds every finish's light.
//
// Every tile is seamless (motifs are drawn at the 9 wrapped offsets, noise is periodic,
// blurs are padded). uv units are cloth centimetres, so a texture's repeat is 1 / period.
// colors follow the catalogue: [ground, line/highlight, accent, dark, light].
//
// finishTextures() returns { map (sRGB albedo), fx (linear: R metalness, G roughness,
// B clearcoat mask) or null, bump (linear height), periodCm, bumpPeriodCm, finish, ready }
// or null for a plain face, and null when there is no document (node tests fall back to
// plain). The thorn tile is costly, so it is drawn in requestIdleCallback: until then its
// textures hold the plain ground colour with a chrome finish, and `ready` resolves once
// the real tile is in place.

import { drawFabricRelief, drawFabricNormal, FABRIC_FINISHES } from './luxe-materials.js';

/**
 * How each face catches the light (the 3D preview's per-face material parameters).
 *
 *   metal, rough      metalness and roughness (a texture's fx map overrides them per texel)
 *   irid, coat        iridescence and clearcoat amounts; coatRough the clearcoat roughness
 *   sheen             the soft rim glow of a pile or a satin (0..1); sheenRough its spread
 *   aniso             anisotropic highlight (0..1), stretched down the grain (rolling satin light)
 *   spec              dielectric specular intensity (1 = a smooth fibre, lower for a matte wool)
 *   alpha             1 opaque; less for a sheer (organza)
 *   bump              relief strength of the face's height tile
 *   base              a metal's own colour (the face colour is ignored), or null
 *   smooth            smooth the cloth's normals (a clean reflective face shows every dent)
 *
 * The luxe finishes (silk satin, duchess satin, leather, fine wool crepe, silk organza,
 * polished silver, soft gold, liquid-silver relief) are flat colours of the face, plus a small
 * relief tile (luxe-materials.js); relief has its own drawn tile (raised liquid-metal line work).
 */
const F = (o) => Object.freeze({ metal: 0, rough: 0.6, irid: 0, coat: 0, coatRough: 0.1, sheen: 0, sheenRough: 0.45, aniso: 0, spec: 1, alpha: 1, bump: 0.08, base: null, smooth: false, ...o });
export const FINISHES = Object.freeze({
  thorn: F({ metal: 0.75, rough: 0.40, coat: 1, coatRough: 0.06, bump: 1.2, smooth: true }),
  chrome: F({ metal: 1.0, rough: 0.18, bump: 0.25, smooth: true }),
  flow: F({ metal: 0.9, rough: 0.2, coat: 0.4, coatRough: 0.10, bump: 0.2, smooth: true }),
  holo: F({ metal: 0.35, rough: 0.18, irid: 0.5, coat: 0.6, coatRough: 0.12, bump: 0.1, smooth: true }),
  plain: F({ rough: 0.66, sheen: 0.5, sheenRough: 0.5, spec: 0.7, bump: 0.08 }),
  // ---- luxe ----
  // silk satin: a fluid charmeuse, soft long highlights that roll down the grain
  // (looks round 2: a tighter, brighter highlight band that rolls down the folds seen straight on)
  satin: F({ rough: 0.24, sheen: 0.32, sheenRough: 0.3, aniso: 0.82, spec: 1, bump: 0.025, smooth: true }),
  // duchess satin: heavier and crisper, a broader, brighter highlight, less rim glow
  // (looks round 1: a little softer than lacquer, so a dark duchess reads as silk, not latex)
  // (looks round 2: rougher and less specular again, so oxblood and black read as heavy silk, not latex)
  duchess: F({ rough: 0.5, sheen: 0.55, sheenRough: 0.45, aniso: 0.45, spec: 0.62, bump: 0.05, smooth: true }),
  // leather: a lacquered nappa, a soft clearcoat over a low-roughness hide with a fine grain
  leather: F({ rough: 0.6, coat: 0.2, coatRough: 0.4, spec: 0.7, bump: 0.2, smooth: true }),
  // fine wool crepe: matte, the micro pebble of the yarn, a whisper of rim light
  crepe: F({ rough: 0.88, sheen: 0.25, sheenRough: 0.75, spec: 0.35, bump: 0.32 }),
  // soft lustre: an everyday fluid cloth with a low sheen (viscose challis, silk crepe de chine,
  // cupro, cotton sateen): mostly matte like the crepe, a faint soft highlight, never a streak
  // (no anisotropy, no smoothed normals; the stage calibrates it beside the crepe)
  lustre: F({ rough: 0.72, sheen: 0.3, sheenRough: 0.6, spec: 0.55, bump: 0.16 }),
  // silk organza: a crisp sheer with a little lustre
  organza: F({ rough: 0.4, sheen: 0.6, sheenRough: 0.35, spec: 0.8, alpha: 0.46, bump: 0.03 }),
  // polished silver and soft gold: accents (a bodice, a collar, a cuff), their own colour
  silver: F({ metal: 1, rough: 0.14, spec: 1, bump: 0, base: '#E4E5E7', smooth: true }),
  gold: F({ metal: 1, rough: 0.2, spec: 1, bump: 0, base: '#E2C48E', smooth: true }),
  // liquid silver lame: a metal-coated silk, polished but soft, its highlights stretched down the
  // grain like satin (the cloth of a liquid-silver sheath; mirror silver on a skirt read as chrome)
  lame: F({ metal: 1, rough: 0.2, aniso: 0.7, spec: 1, bump: 0.015, base: '#D9DBDE', smooth: true }),
  // liquid-silver relief: polished metal with raised, organic poured line work
  relief: F({ metal: 1, rough: 0.2, coat: 0.5, coatRough: 0.05, bump: 2.2, base: '#DCDEE1', smooth: true }),
});

/** Finishes with a drawn colour tile (the face's colour is in the texture). */
export const FINISH_PRINTS = Object.freeze(['thorn', 'flow', 'chrome', 'holo', 'relief']);
/** Every finish id the preview draws, in the order the page should offer them. */
export const ALL_FINISHES = Object.freeze(['plain', 'satin', 'duchess', 'leather', 'crepe', 'lustre', 'organza', 'silver', 'gold', 'lame', 'relief', 'thorn', 'flow', 'chrome', 'holo']);
/** Names for the page ("Silk satin in ivory"). */
export const FINISH_NAMES = Object.freeze({
  plain: 'Matte', satin: 'Silk satin', duchess: 'Duchess satin', leather: 'Leather', crepe: 'Wool crepe', lustre: 'Soft lustre',
  organza: 'Silk organza', silver: 'Polished silver', gold: 'Soft gold', lame: 'Liquid silver lame', relief: 'Liquid-silver relief',
  thorn: 'Liquid thorn', flow: 'Mercury', chrome: 'Liquid chrome', holo: 'Pearl holo',
});

// the pastel film of the holo face: no green and no orange
const HOLO_PASTELS = ['#CDBFEA', '#BFD8F2', '#B5E3DF', '#F1CBD3'];

const hasCanvas = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  return [c, g];
}
function seeded(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
function hexRgb(h, fallback = '#ADB1B6') {
  const s = String(h || fallback).replace('#', '');
  const full = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
  const n = parseInt(full, 16);
  if (!Number.isFinite(n)) return hexRgb(fallback);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const smooth = (t) => t * t * (3 - 2 * t);

/** Periodic value noise with cx cells across and cy cells down (seamless on [0,1)²). */
function makeNoise(cx, cy, rnd) {
  const v = new Float32Array(cx * cy).map(() => rnd());
  return (x, y) => {
    const fx = x * cx; const fy = y * cy;
    const x0 = Math.floor(fx); const y0 = Math.floor(fy);
    const tx = smooth(fx - x0); const ty = smooth(fy - y0);
    const at = (a, b) => v[(((b % cy) + cy) % cy) * cx + (((a % cx) + cx) % cx)];
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
    return a + (b - a) * ty;
  };
}

/** Soft vertical folds of lamé: anisotropic periodic noise folded into ridges (0..1). */
function makeFolds(rnd) {
  const ns = [makeNoise(7, 2, rnd), makeNoise(13, 4, rnd), makeNoise(23, 9, rnd)];
  const w = [0.5, 0.3, 0.2];
  return (u, v) => {
    let s = 0;
    for (let k = 0; k < 3; k++) s += w[k] * (1 - Math.abs(ns[k](u, v) * 2 - 1));
    return s;
  };
}

/** Draw fn at the 9 wrapped offsets, so motifs crossing an edge come back on the other. */
function wrapped(S, fn) { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) fn(ox, oy); }

/** Blur a tile seamlessly (pad with wrapped copies, blur, crop). */
function blurTile(src, S, px) {
  const p = Math.ceil(px * 3);
  const [c, g] = canvas2d(S + 2 * p, S + 2 * p);
  g.filter = `blur(${px}px)`;
  wrapped(S, (ox, oy) => g.drawImage(src, ox + p, oy + p));
  const [o, og] = canvas2d(S, S);
  og.drawImage(c, -p, -p);
  return o;
}

// ---------------------------------------------------------------------------
// Liquid thorn: the line work (a white-on-transparent mask)
// ---------------------------------------------------------------------------

/**
 * Four long smooth tendrils per tile (sums of two sines, no jitter, no branches; two down
 * the grain and two crossing it on the diagonal), tapering
 * to points, each with two or three swept, hooked spikes; three open oval cells that sit
 * against a tendril, as if poured from it. pxPerCm sets the scale.
 */
function drawThornMask(S, pxPerCm, seed) {
  const [c, g] = canvas2d(S, S);
  g.fillStyle = '#fff';
  const rnd = seeded(seed);
  const cm = (v) => v * pxPerCm;
  const tendrils = [];
  const N = 4;
  for (let i = 0; i < N; i++) {
    const L = S * (0.7 + rnd() * 0.18);             // long, but never meets itself
    const x0 = ((i + 0.5) / N) * S + (rnd() - 0.5) * S * 0.08;
    const y0 = ((i * 0.37) % 1) * S + rnd() * S * 0.12; // staggered starts
    // two run down the grain; the other two cross it at 35-50 degrees, so the line work
    // wraps the body like filigree instead of running in parallel stripes
    const tilt = i % 2 === 0 ? 0.14 + (rnd() - 0.5) * 0.1 : (i === 1 ? 1 : -1) * (0.62 + rnd() * 0.25);
    const a1 = cm(2.2 + rnd() * 2.0); const f1 = 0.7 + rnd() * 0.5; const p1 = rnd() * Math.PI * 2;
    const a2 = cm(0.7 + rnd() * 0.8); const f2 = 1.7 + rnd() * 1.0; const p2 = rnd() * Math.PI * 2;
    const wMax = cm(1.4 + rnd() * 0.6);
    const n = 90;
    const pts = [];
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const along = t * L;
      const side = a1 * Math.sin(Math.PI * 2 * f1 * t + p1) + a2 * Math.sin(Math.PI * 2 * f2 * t + p2);
      // rotate the (side, along) frame by the tilt
      pts.push([x0 + side * Math.cos(tilt) + along * Math.sin(tilt), y0 + along * Math.cos(tilt) - side * Math.sin(tilt)]);
    }
    // width: tapers to a point at both ends, full through the middle
    const wp = rnd() * Math.PI * 2;
    // poured, not drawn: the width swells and thins a little along the length
    const widths = pts.map((_, k) => { const t = k / n; return wMax * Math.pow(Math.sin(Math.PI * t), 0.55) * (0.86 + 0.14 * Math.sin(Math.PI * 2 * 2.3 * t + wp)); });
    tendrils.push({ pts, widths, wMax });
  }
  const n0 = (pts) => pts.length - 1;
  const frame = (pts, k) => {
    const q = pts[Math.min(pts.length - 1, k + 1)]; const o = pts[Math.max(0, k - 1)];
    let dx = q[0] - o[0]; let dy = q[1] - o[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    return { tx: dx, ty: dy, nx: -dy, ny: dx };
  };
  const shapes = [];
  for (const td of tendrils) {
    const { pts, widths } = td;
    // the body: a smooth tapered ribbon
    shapes.push((ox, oy) => {
      const L = []; const R = [];
      for (let k = 0; k < pts.length; k++) {
        const f = frame(pts, k); const w = widths[k] / 2;
        L.push([pts[k][0] + f.nx * w + ox, pts[k][1] + f.ny * w + oy]);
        R.push([pts[k][0] - f.nx * w + ox, pts[k][1] - f.ny * w + oy]);
      }
      g.beginPath();
      g.moveTo(L[0][0], L[0][1]);
      for (let k = 1; k < L.length; k++) g.lineTo(L[k][0], L[k][1]);
      for (let k = R.length - 1; k >= 0; k--) g.lineTo(R[k][0], R[k][1]);
      g.closePath();
      g.fill();
    });
    // swept, hooked spikes, shaped like a rose thorn: a broad base on the tendril, a convex
    // back edge and a concave front edge meeting at a sharp tip that leans forward
    const spikes = 2 + (rnd() < 0.5 ? 1 : 0);
    for (let s = 0; s < spikes; s++) {
      const k = Math.round(n0(pts) * (0.2 + (0.6 * (s + 0.25 + rnd() * 0.5)) / spikes));
      const f = frame(pts, k);
      const side = (s + Math.round(rnd())) % 2 ? 1 : -1;
      const len = cm(2.5 + rnd() * 1.5);
      const bw = Math.max(widths[k] * 1.35, cm(1.2));
      const p = pts[k];
      const lean = 0.48 + rnd() * 0.2;
      shapes.push((ox, oy) => {
        const nx = f.nx * side; const ny = f.ny * side;
        const bx = p[0] + nx * widths[k] * 0.25 + ox; const by = p[1] + ny * widths[k] * 0.25 + oy;
        const tipX = bx + nx * len * 0.78 + f.tx * len * lean; const tipY = by + ny * len * 0.78 + f.ty * len * lean;
        g.beginPath();
        g.moveTo(bx - f.tx * bw / 2, by - f.ty * bw / 2);
        g.quadraticCurveTo(bx + nx * len * 0.72 - f.tx * len * 0.06, by + ny * len * 0.72 - f.ty * len * 0.06, tipX, tipY);
        g.quadraticCurveTo(bx + nx * len * 0.22 + f.tx * len * 0.3, by + ny * len * 0.22 + f.ty * len * 0.3, bx + f.tx * bw / 2, by + f.ty * bw / 2);
        g.closePath();
        g.fill();
      });
    }
  }
  // open oval cells, each against a tendril
  for (let q = 0; q < 3; q++) {
    const td = tendrils[(q * 3 + 1) % tendrils.length];
    const k = Math.round(td.pts.length * (0.3 + rnd() * 0.4));
    const f = frame(td.pts, k);
    const side = q % 2 ? 1 : -1;
    const d = cm(3 + rnd() * 2);               // the cell's long axis, 3-5 cm
    const rx = d / 2; const ry = rx * (0.5 + rnd() * 0.15);
    const ring = cm(0.5 + rnd() * 0.15);
    const off = td.widths[k] / 2 + ry * 0.75;
    const cx = td.pts[k][0] + f.nx * side * off; const cy = td.pts[k][1] + f.ny * side * off;
    const rot = Math.atan2(f.ty, f.tx) + (rnd() - 0.5) * 0.5;
    shapes.push((ox, oy) => {
      g.save();
      g.translate(cx + ox, cy + oy);
      g.rotate(rot);
      g.beginPath();
      g.ellipse(0, 0, rx + ring, ry + ring * 0.85, 0, 0, Math.PI * 2);
      g.ellipse(ring * 0.18, -ring * 0.12, rx, ry, 0.04, 0, Math.PI * 2);
      g.fill('evenodd');
      g.restore();
    });
  }
  for (const draw of shapes) wrapped(S, draw);
  return c;
}

// ---------------------------------------------------------------------------
// Tile builders: each returns { map, fx, bump } canvases (fx may be null)
// ---------------------------------------------------------------------------

function newTile(S) {
  const [c, g] = canvas2d(S, S);
  return { c, g, img: g.createImageData(S, S) };
}
function done(t) { t.g.putImageData(t.img, 0, 0); return t.c; }

function buildThorn(colors, S, periodCm) {
  const pxPerCm = S / periodCm;
  const k = S / 768; // blur radii were tuned at 768 px
  const mask = drawThornMask(S, pxPerCm, 2027);
  const soft = blurTile(mask, S, 7 * k);
  const crest = blurTile(mask, S, 3 * k);
  const rnd = seeded(91);
  const folds = makeFolds(rnd);
  const mI = mask.getContext('2d').getImageData(0, 0, S, S).data;
  const sI = soft.getContext('2d').getImageData(0, 0, S, S).data;
  const cI = crest.getContext('2d').getImageData(0, 0, S, S).data;
  const A = newTile(S); const F = newTile(S); const H = newTile(S);
  const gr = hexRgb(colors[0], '#ADB1B6'); const lr = hexRgb(colors[1], '#EEF1F4'); const dk = hexRgb(colors[3], '#2A2F37');
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const m = mI[i + 3] / 255;   // line coverage
      const s = sI[i + 3] / 255;   // soft halo
      const cr = cI[i + 3] / 255;  // rounded crest
      const ridge = folds(x / S, y / S);
      const lame = 0.92 + 0.10 * ridge;
      // a dark rim where the poured metal meets the cloth (reads as relief)
      const rim = 0.35 * Math.min(1, Math.max(0, s - m) * 2.2);
      const shine = 0.86 + 0.2 * cr;
      for (let ch = 0; ch < 3; ch++) {
        const ground = gr[ch] * lame;
        const g0 = ground + (dk[ch] - ground) * rim;
        const line = Math.min(255, lr[ch] * shine);
        A.img.data[i + ch] = clamp255(g0 + (line - g0) * m);
      }
      A.img.data[i + 3] = 255;
      F.img.data[i] = Math.round(255 * (0.75 + 0.25 * m));            // metalness
      F.img.data[i + 1] = Math.round(255 * (0.40 + (0.08 - 0.40) * m)); // roughness
      F.img.data[i + 2] = Math.round(255 * Math.min(1, m * 1.15));      // clearcoat mask (lines only)
      F.img.data[i + 3] = 255;
      const h = 0.15 * ridge + 0.5 * s + 0.35 * cr * cr;
      H.img.data[i] = H.img.data[i + 1] = H.img.data[i + 2] = clamp255(255 * h);
      H.img.data[i + 3] = 255;
    }
  }
  return { map: done(A), fx: done(F), bump: done(H) };
}

function buildChrome(colors) {
  // the clean mirror: soft mottling, never crumpled
  const S = 256;
  const rnd = seeded(5);
  const ns = [makeNoise(3, 3, rnd), makeNoise(6, 6, rnd), makeNoise(12, 12, rnd)];
  const A = newTile(S);
  const gr = hexRgb(colors[0], '#ADB1B6');
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4; const u = x / S; const v = y / S;
      const n = (0.57 * ns[0](u, v) + 0.29 * ns[1](u, v) + 0.14 * ns[2](u, v));
      const k = 0.94 + 0.12 * n;
      for (let ch = 0; ch < 3; ch++) A.img.data[i + ch] = clamp255(gr[ch] * k);
      A.img.data[i + 3] = 255;
    }
  }
  // the bump: vertical folds only (a separate tile, 40 cm)
  const folds = makeFolds(seeded(17));
  const H = newTile(S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      H.img.data[i] = H.img.data[i + 1] = H.img.data[i + 2] = clamp255(255 * folds(x / S, y / S));
      H.img.data[i + 3] = 255;
    }
  }
  return { map: done(A), fx: null, bump: done(H) };
}

function buildFlow(colors) {
  const S = 512;
  const rnd = seeded(29);
  const warp = [makeNoise(3, 3, rnd), makeNoise(6, 6, rnd)];
  const fine = makeNoise(16, 16, rnd);
  const A = newTile(S); const F = newTile(S); const H = newTile(S);
  const c0 = hexRgb(colors[0], '#C9CED6'); const c1 = hexRgb(colors[1], '#EEF1F4');
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4; const u = x / S; const v = y / S;
      const w = 0.65 * warp[0](u, v) + 0.35 * warp[1](u, v);
      // integer frequencies keep the bands seamless; the warp makes them pool like mercury
      const b = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (u + 3 * v + 1.6 * w));
      const band = smooth(b);
      for (let ch = 0; ch < 3; ch++) A.img.data[i + ch] = clamp255(c0[ch] + (c1[ch] - c0[ch]) * band);
      A.img.data[i + 3] = 255;
      F.img.data[i] = Math.round(255 * 0.9);
      F.img.data[i + 1] = Math.round(255 * (0.30 - 0.20 * band));
      F.img.data[i + 2] = 255; F.img.data[i + 3] = 255;
      const h = 0.8 * band + 0.2 * fine(u, v);
      H.img.data[i] = H.img.data[i + 1] = H.img.data[i + 2] = clamp255(255 * h);
      H.img.data[i + 3] = 255;
    }
  }
  return { map: done(A), fx: done(F), bump: done(H) };
}

function buildHolo(colors) {
  const S = 512;
  const rnd = seeded(43);
  const warp = [makeNoise(3, 3, rnd), makeNoise(5, 5, rnd)];
  const fleck = makeNoise(128, 128, rnd);
  const A = newTile(S); const H = newTile(S);
  const c0 = hexRgb(colors[0], '#E6E3DE');
  const pastels = HOLO_PASTELS.map((h) => hexRgb(h));
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4; const u = x / S; const v = y / S;
      const w = 0.6 * warp[0](u, v) + 0.4 * warp[1](u, v);
      // a hue position that cycles through the four pastels (seamless: integer frequencies)
      let hpos = (u + 2 * v + 1.4 * w) * 2;
      hpos -= Math.floor(hpos);
      const seg = hpos * 4; const a = Math.floor(seg) % 4; const t = smooth(seg - Math.floor(seg));
      const pa = pastels[a]; const pb = pastels[(a + 1) % 4];
      const fl = fleck(u, v) > 0.86 ? 1 : 0;
      for (let ch = 0; ch < 3; ch++) {
        const p = pa[ch] + (pb[ch] - pa[ch]) * t;
        A.img.data[i + ch] = clamp255(c0[ch] * 0.93 + p * 0.07 + fl * 10);
      }
      A.img.data[i + 3] = 255;
      const h = 0.45 + 0.35 * w + 0.2 * fl;
      H.img.data[i] = H.img.data[i + 1] = H.img.data[i + 2] = clamp255(255 * h);
      H.img.data[i + 3] = 255;
    }
  }
  return { map: done(A), fx: null, bump: done(H) };
}

/**
 * Liquid-silver relief: the thorn line work as raised poured metal on a polished ground. Every
 * texel is metal; the ground is a soft polish (roughness 0.22), the lines a mirror with a clear
 * coat, a faint occlusion where they rise from the ground. A warm light face colour pours it in
 * soft gold, any other in silver.
 */
export function reliefMetal(colors = []) {
  const [r, g, b] = hexRgb(colors[0], '#ADB1B6');
  const warm = r - b > 28 && (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.45;
  return warm ? FINISHES.gold.base : FINISHES.relief.base;
}
function buildRelief(colors, S, periodCm) {
  const pxPerCm = S / periodCm;
  const k = S / 768;
  const mask = drawThornMask(S, pxPerCm, 4049);
  const soft = blurTile(mask, S, 9 * k);
  const crest = blurTile(mask, S, 3.5 * k);
  const folds = makeFolds(seeded(77));
  const mI = mask.getContext('2d').getImageData(0, 0, S, S).data;
  const sI = soft.getContext('2d').getImageData(0, 0, S, S).data;
  const cI = crest.getContext('2d').getImageData(0, 0, S, S).data;
  const A = newTile(S); const Fx = newTile(S); const H = newTile(S);
  const base = hexRgb(reliefMetal(colors));
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      const m = mI[i + 3] / 255; const s = sI[i + 3] / 255; const cr = cI[i + 3] / 255;
      const ridge = folds(x / S, y / S);
      const occl = 0.38 * Math.min(1, Math.max(0, s - m) * 2.4);
      const tone = (0.93 + 0.06 * ridge) * (1 - occl) * (1 - m) + (1.0 + 0.04 * cr) * m;
      for (let ch = 0; ch < 3; ch++) A.img.data[i + ch] = clamp255(base[ch] * tone);
      A.img.data[i + 3] = 255;
      Fx.img.data[i] = 255;                                         // metal everywhere
      Fx.img.data[i + 1] = Math.round(255 * (0.22 + (0.07 - 0.22) * cr)); // polished ground, mirror crest
      Fx.img.data[i + 2] = Math.round(255 * Math.min(1, cr * 1.2));  // clearcoat on the lines
      Fx.img.data[i + 3] = 255;
      const h = 0.06 * ridge + 0.5 * s + 0.44 * cr * cr;
      H.img.data[i] = H.img.data[i + 1] = H.img.data[i + 2] = clamp255(255 * h);
      H.img.data[i + 3] = 255;
    }
  }
  return { map: done(A), fx: done(Fx), bump: done(H) };
}

/** The thorn tile size: 768 px on desktop, 512 px on phones. */
export function thornSize() {
  try {
    if (typeof matchMedia === 'function' && matchMedia('(max-width: 700px), (pointer: coarse)').matches) return 512;
  } catch { /* no matchMedia */ }
  return 768;
}

const PERIODS = { thorn: [44, 44], chrome: [48, 40], flow: [26, 26], holo: [30, 30], relief: [40, 40] };

/**
 * The canvases of one face, drawn now (no THREE): { map, fx|null, bump, periodCm,
 * bumpPeriodCm, finish }, or null for plain / no document. For swatches and films.
 */
export function drawFinish(print, colors = [], { size } = {}) {
  if (!FINISH_PRINTS.includes(print) || !hasCanvas()) return null;
  const [periodCm, bumpPeriodCm] = PERIODS[print];
  const cs = Array.isArray(colors) ? colors : [];
  const tiles = print === 'thorn' ? buildThorn(cs, size || thornSize(), periodCm)
    : print === 'relief' ? buildRelief(cs, size || Math.min(512, thornSize()), periodCm)
    : print === 'chrome' ? buildChrome(cs)
      : print === 'flow' ? buildFlow(cs)
        : buildHolo(cs);
  return { ...tiles, periodCm, bumpPeriodCm, finish: FINISHES[print] };
}

// ---------------------------------------------------------------------------
// Textures (cached; the thorn tile is drawn when the browser is idle)
// ---------------------------------------------------------------------------

const CACHE_MAX = 8;
const cache = new Map();
const pending = new Set();

function solidCanvas(rgb) {
  const [c, g] = canvas2d(4, 4);
  g.fillStyle = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
  g.fillRect(0, 0, 4, 4);
  return c;
}

function whenIdle(fn) {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(fn, { timeout: 300 });
  else setTimeout(fn, 0);
}

function disposeEntry(e) {
  for (const t of [e.map, e.fx, e.bump]) if (t) t.dispose();
}

/**
 * Textures for a face: { map, fx, bump, periodCm, bumpPeriodCm, finish, ready } or null
 * (plain, unknown print, or no document). Shared and cached (at most 8 faces; an evicted
 * face's textures are disposed, and three uploads them again if they are still in use).
 */
export function finishTextures(print, colors, THREE, { size, anisotropy = 1 } = {}) {
  if (FABRIC_FINISHES.includes(print)) return fabricTextures(print, THREE, anisotropy);
  if (!FINISH_PRINTS.includes(print) || !hasCanvas() || !THREE) return null;
  const cs = (Array.isArray(colors) ? colors : []).map(String);
  const sz = print === 'thorn' ? (size || thornSize()) : 0;
  const key = `${print}|${cs.join(',')}|${sz}`;
  if (cache.has(key)) {
    const e = cache.get(key);
    cache.delete(key); cache.set(key, e); // most recently used last
    return e;
  }
  const [periodCm, bumpPeriodCm] = PERIODS[print];
  const mk = (canvas, srgb, period) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / period, 1 / period);
    t.anisotropy = anisotropy;
    return t;
  };
  let entry;
  if (print === 'thorn') {
    // a plain placeholder in the ground colour with a chrome finish, until the tile is drawn
    const ground = hexRgb(cs[0], '#ADB1B6');
    entry = {
      map: mk(solidCanvas(ground), true, periodCm),
      fx: mk(solidCanvas([230, 64, 0]), false, periodCm),
      bump: mk(solidCanvas([128, 128, 128]), false, bumpPeriodCm),
      periodCm, bumpPeriodCm, finish: FINISHES.thorn, placeholder: true,
    };
    entry.ready = new Promise((resolve) => {
      whenIdle(() => {
        try {
          const tiles = buildThorn(cs, sz, periodCm);
          for (const k of ['map', 'fx', 'bump']) {
            const t = entry[k];
            t.dispose(); // the image changes size: let three allocate it again
            t.image = tiles[k];
            t.needsUpdate = true;
          }
          entry.placeholder = false;
        } catch { /* keep the plain placeholder */ }
        pending.delete(entry.ready);
        resolve(entry);
      });
    });
    pending.add(entry.ready);
  } else {
    const d = drawFinish(print, cs);
    entry = {
      map: mk(d.map, true, periodCm),
      fx: d.fx ? mk(d.fx, false, periodCm) : null,
      bump: mk(d.bump, false, bumpPeriodCm),
      periodCm, bumpPeriodCm, finish: FINISHES[print], placeholder: false,
      ready: Promise.resolve(null),
    };
    entry.ready = Promise.resolve(entry);
  }
  cache.set(key, entry);
  while (cache.size > CACHE_MAX) {
    const [oldKey, old] = cache.entries().next().value;
    cache.delete(oldKey);
    disposeEntry(old);
  }
  return entry;
}

// the relief tiles of the luxe fabrics: one per finish, whatever the colour (the colour is a tint)
const fabricCache = new Map();
/**
 * A luxe fabric face (satin, duchess, leather, crepe, organza): { map: null, fx: null, bump,
 * periodCm, bumpPeriodCm, finish, ready } or null without a document. The face colour is a tint.
 * (C2B) A finish with a normal tile (luxe-materials NORMAL_FABRICS: wool crepe) also carries
 * normal (the micro relief, tangent space, linear), rough (R albedo mottle, G roughness), hand
 * (the shared 30 cm hand normal), each with its own repeat (uv is cloth cm), mipmapped and with
 * the anisotropy asked for (the stage asks at most 8 on a desktop, 4 on a phone), and
 * normalPeriodCm, roughPeriodCm, handPeriodCm.
 */
function fabricTextures(print, THREE, anisotropy) {
  if (!hasCanvas() || !THREE) return null;
  if (fabricCache.has(print)) return fabricCache.get(print);
  const d = drawFabricRelief(print);
  if (!d) return null;
  const tex = (canvas, period) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1 / period, 1 / period);
    t.anisotropy = anisotropy;
    t.generateMipmaps = true;
    return t;
  };
  const t = tex(d.bump, d.periodCm);
  const entry = { map: null, fx: null, bump: t, periodCm: d.periodCm, bumpPeriodCm: d.periodCm, finish: FINISHES[print], placeholder: false, fabric: true };
  const n = drawFabricNormal(print);
  if (n) {
    Object.assign(entry, {
      normal: tex(n.normal, n.periodCm), rough: tex(n.rough, n.roughPeriodCm), hand: tex(n.hand, n.handPeriodCm),
      normalPeriodCm: n.periodCm, roughPeriodCm: n.roughPeriodCm, handPeriodCm: n.handPeriodCm,
    });
  }
  entry.ready = Promise.resolve(entry);
  fabricCache.set(print, entry);
  return entry;
}

/** Resolves once every face texture asked for so far has its real tile (films, snapshots). */
export function finishesReady() {
  return Promise.all([...pending]);
}
