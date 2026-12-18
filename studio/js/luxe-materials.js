// SZUGAR luxe cloth: small procedural relief tiles for the real-fabric finishes of the 3D
// preview (silk satin, duchess satin, leather, fine wool crepe, silk organza). Each tile is
// a seamless grey height map, drawn once on a canvas and shared; the colour of the face is
// a flat tint, so these are the only textures a luxe fabric face uploads (64 to 256 px).
//
// uv units are cloth centimetres (garment-mesh.js), so a texture's repeat is 1 / period.
// Pure canvas, no THREE: chrome-prints.js wraps the canvases as textures and caches them.

const hasCanvas = () => typeof document !== 'undefined' && typeof document.createElement === 'function';

function canvas2d(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}
function seeded(seed) {
  let x = seed >>> 0 || 1;
  return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
}
const smooth = (t) => t * t * (3 - 2 * t);
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Periodic value noise with cx by cy cells (seamless on [0,1)^2). */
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

function grey(S, fn) {
  const [c, g] = canvas2d(S, S);
  const img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = clamp255(255 * fn(x / S, y / S));
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

/**
 * Leather: a fine pebble grain (wrapped Worley cells: soft domes with narrow creases between
 * them) under a faint long-wave undulation, the hide's own drift. 256 px, 9 cm.
 */
function leatherGrain(S = 256) {
  const rnd = seeded(311);
  const N = 210; // cells per tile: ~0.6 cm pebbles at 9 cm
  const pts = Array.from({ length: N }, () => [rnd(), rnd()]);
  // a coarse bucket grid so each pixel looks at its 9 neighbouring buckets only
  const G = 12; const grid = Array.from({ length: G * G }, () => []);
  for (const p of pts) grid[Math.floor(p[1] * G) * G + Math.floor(p[0] * G)].push(p);
  const drift = makeNoise(3, 3, rnd); const fine = makeNoise(64, 64, rnd);
  return grey(S, (u, v) => {
    let d1 = 9; let d2 = 9;
    const gx = Math.floor(u * G); const gy = Math.floor(v * G);
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) {
        const bx = (gx + ox + G) % G; const by = (gy + oy + G) % G;
        for (const p of grid[by * G + bx]) {
          // wrapped distance
          let dx = Math.abs(p[0] - u); let dy = Math.abs(p[1] - v);
          if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
          const d = dx * dx + dy * dy;
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
        }
      }
    }
    const edge = Math.sqrt(d2) - Math.sqrt(d1); // 0 on a crease
    const crease = smooth(Math.min(1, edge * G * 1.4));
    return 0.2 + 0.62 * crease + 0.1 * drift(u, v) + 0.06 * fine(u, v);
  });
}

/**
 * Fine wool crepe: the pebbly, slightly crinkled face of a hard-twist yarn (two octaves of
 * fine noise, one stretched a little across the weft). 256 px, 4 cm.
 */
function crepeMicro(S = 256) {
  const rnd = seeded(523);
  const a = makeNoise(48, 48, rnd); const b = makeNoise(96, 72, rnd); const c = makeNoise(24, 40, rnd);
  return grey(S, (u, v) => 0.5 + 0.28 * (a(u, v) - 0.5) * 2 * 0.6 + 0.22 * (b(u, v) - 0.5) * 2 * 0.7 + 0.12 * (c(u, v) - 0.5));
}

/**
 * Satin: long floats down the grain. Very low relief: fine vertical striations with a slow
 * irregularity, so a highlight rolling across the cloth breaks a little, never sparkles.
 * 128 px, 3 cm.
 */
function satinFloat(S = 128) {
  const rnd = seeded(733);
  const slow = makeNoise(6, 2, rnd); const irr = makeNoise(32, 3, rnd);
  return grey(S, (u, v) => 0.5 + 0.18 * Math.sin(Math.PI * 2 * 64 * u + 3 * slow(u, v)) + 0.18 * (irr(u, v) - 0.5));
}

/** Duchess satin: the satin floats with a faint heavier rib across them. 128 px, 3 cm. */
function duchessFloat(S = 128) {
  const sat = satinFloat(S).getContext('2d').getImageData(0, 0, S, S).data;
  return grey(S, (u, v) => {
    const i = (Math.floor(v * S) * S + Math.floor(u * S)) * 4;
    return 0.75 * (sat[i] / 255) + 0.25 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * 24 * v));
  });
}

/** Silk organza: an open plain weave (a fine square grid of crossing yarns). 64 px, 0.8 cm. */
function organzaWeave(S = 64) {
  const n = 8;
  return grey(S, (u, v) => {
    const a = 0.5 + 0.5 * Math.cos(Math.PI * 2 * n * u);
    const b = 0.5 + 0.5 * Math.cos(Math.PI * 2 * n * v);
    return 0.25 + 0.5 * Math.max(a, b) ** 2;
  });
}

// ---------------------------------------------------------------------------
// Normal tiles (C2B, shading.md §3.1): the cloth's relief as tangent-space normal maps, which
// mipmap correctly (a bump map's screen derivatives average to nothing at full-figure size).
// The height fields are pure (Float32Array, no canvas) so Node tests can check them; the
// canvases are drawn only in the browser.
// ---------------------------------------------------------------------------

/** A periodic height field S x S in [0, 1] from fn(u, v) (u, v in [0, 1)). */
function heightField(S, fn) {
  const h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = fn(x / S, y / S);
  return h;
}

/**
 * Sobel over a periodic height field (S x S, heights in [0, 1]) to a tangent-space normal tile:
 * RGBA bytes, n = normalize(-dh/du * k, -dh/dv * k, 1) packed as n * 0.5 + 0.5. k is the slope
 * of one height unit per pixel (height units per pixel -> tangent). Row 0 is the top of the
 * canvas; three flips canvases on upload, so +v (the grain, down the body) is -y here, which
 * only flips the sign of a random relief.
 */
export function sobelNormal(height, S, k) {
  const out = new Uint8ClampedArray(S * S * 4);
  const at = (x, y) => height[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const gx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1));
      const gy = (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1)) - (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1));
      // gx / 8: height change per pixel along u; gy / 8 along +v (canvas up)
      const nx = -(gx / 8) * k; const ny = -(gy / 8) * k; const l = Math.hypot(nx, ny, 1);
      const i = (y * S + x) * 4;
      out[i] = Math.round((nx / l * 0.5 + 0.5) * 255);
      out[i + 1] = Math.round((ny / l * 0.5 + 0.5) * 255);
      out[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255);
      out[i + 3] = 255;
    }
  }
  return out;
}

/** The steepest per-pixel slope of a height field (Sobel), in height units per pixel. */
export function maxSobelSlope(height, S) {
  const at = (x, y) => height[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  let m = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const gx = ((at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1)) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))) / 8;
    const gy = ((at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1)) - (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1))) / 8;
    m = Math.max(m, Math.hypot(gx, gy));
  }
  return m;
}

/**
 * Wool crepe micro relief at true scale: the pebble of a hard-twist yarn, 256 px over 0.9 cm (CFA: 1.5 read as stucco at close-up)
 * (about 170 texels per cm: it mipmaps down to a soft tone and a wider highlight at full figure).
 */
export function crepeMicroHeights(S = 256) {
  const rnd = seeded(529);
  const a = makeNoise(22, 22, rnd); const b = makeNoise(44, 36, rnd); const c = makeNoise(11, 16, rnd);
  return heightField(S, (u, v) => 0.5 + 0.3 * (a(u, v) - 0.5) + 0.22 * (b(u, v) - 0.5) + 0.14 * (c(u, v) - 0.5));
}

/**
 * The hand of the cloth (shared by every crepe face): a very soft value noise, 128 px over 30 cm,
 * its cells 1.5 x longer down the grain (v) than across it (u). It breaks the mathematically
 * perfect curvature of a drafted ring without moving the silhouette.
 */
export function handHeights(S = 128) {
  const rnd = seeded(907);
  const a = makeNoise(6, 4, rnd); const b = makeNoise(12, 8, rnd);
  return heightField(S, (u, v) => 0.5 + 0.38 * (a(u, v) - 0.5) + 0.12 * (b(u, v) - 0.5));
}

/**
 * The crepe rough + mottle tile, 128 px over 4 cm: R the albedo mottle (0.5 = none; the shader
 * maps it to 0.97..1.03), G the roughness (0.5 = the finish's own; the shader maps it to +-0.07,
 * the valleys of the micro relief rougher). Both as Float32Arrays in [0, 1].
 */
export function crepeRoughMottle(S = 128) {
  const rnd = seeded(613);
  const m1 = makeNoise(5, 7, rnd); const m2 = makeNoise(17, 23, rnd);
  const r1 = makeNoise(29, 29, rnd); const r2 = makeNoise(58, 47, rnd);
  const mottle = heightField(S, (u, v) => Math.min(1, Math.max(0, 0.5 + 0.7 * (m1(u, v) - 0.5) + 0.35 * (m2(u, v) - 0.5))));
  const rough = heightField(S, (u, v) => Math.min(1, Math.max(0, 0.5 - 0.8 * (r1(u, v) - 0.5) - 0.4 * (r2(u, v) - 0.5))));
  return { mottle, rough };
}

/** Normal tile settings per fabric: the micro tile's period and its slope at full strength. */
const HAND_PERIOD_CM = 30;
const HAND_SIZE = 128;
/** The hand tile's steepest slope, in degrees (shading.md: at most 3). */
export const HAND_MAX_SLOPE_DEG = 2.5;
const NORMAL_TILES = {
  crepe: { heights: crepeMicroHeights, size: 256, periodCm: 0.9, rms: 0.55 },
  // soft lustre (viscose, silk crepe de chine, cupro, sateen): the same fine pebble, gentler, so
  // its low sheen breaks up softly like the crepe's instead of running as one smooth streak
  lustre: { heights: crepeMicroHeights, size: 256, periodCm: 0.9, rms: 0.3 },
};
/** Fabric finishes that carry a normal tile (the others keep their bump relief). */
export const NORMAL_FABRICS = Object.freeze(Object.keys(NORMAL_TILES));

/** The hand tile's normal bytes (RGBA, HAND_SIZE^2), scaled so no slope exceeds HAND_MAX_SLOPE_DEG. */
export function handNormalBytes(S = HAND_SIZE) {
  const h = handHeights(S);
  const k = Math.tan((HAND_MAX_SLOPE_DEG * Math.PI) / 180) / (maxSobelSlope(h, S) || 1);
  return sobelNormal(h, S, k);
}

function rmsSlope(h, S) {
  const at = (x, y) => h[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  let s = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const gx = (at(x + 1, y) - at(x - 1, y)) / 2; const gy = (at(x, y + 1) - at(x, y - 1)) / 2;
    s += gx * gx + gy * gy;
  }
  return Math.sqrt(s / (S * S));
}

/** The micro normal bytes of a fabric (RGBA) and its size, or null. */
export function fabricNormalBytes(id) {
  const t = NORMAL_TILES[id];
  if (!t) return null;
  const h = t.heights(t.size);
  return { bytes: sobelNormal(h, t.size, t.rms / (rmsSlope(h, t.size) || 1)), size: t.size, periodCm: t.periodCm };
}

function bytesCanvas(bytes, S) {
  const [c, g] = canvas2d(S, S);
  const img = g.createImageData(S, S);
  img.data.set(bytes);
  g.putImageData(img, 0, 0);
  return c;
}

/**
 * The normal tiles of a fabric finish: { normal (canvas, micro relief), rough (canvas: R mottle,
 * G roughness), hand (canvas, the shared 30 cm hand), periodCm (micro), roughPeriodCm,
 * handPeriodCm } or null (no normal tile for this finish, or no document). Built once per call;
 * chrome-prints.js caches the textures.
 */
export function drawFabricNormal(id) {
  if (!NORMAL_TILES[id] || !hasCanvas()) return null;
  const n = fabricNormalBytes(id);
  const RS = 128;
  const { mottle, rough } = crepeRoughMottle(RS);
  const rb = new Uint8ClampedArray(RS * RS * 4);
  for (let i = 0; i < RS * RS; i++) { rb[4 * i] = Math.round(mottle[i] * 255); rb[4 * i + 1] = Math.round(rough[i] * 255); rb[4 * i + 2] = 128; rb[4 * i + 3] = 255; }
  return {
    normal: bytesCanvas(n.bytes, n.size),
    rough: bytesCanvas(rb, RS),
    hand: bytesCanvas(handNormalBytes(HAND_SIZE), HAND_SIZE),
    periodCm: n.periodCm, roughPeriodCm: 4, handPeriodCm: HAND_PERIOD_CM,
  };
}

/** [builder, periodCm] per fabric finish id. */
const FABRIC_TILES = {
  satin: [satinFloat, 3],
  duchess: [duchessFloat, 3],
  leather: [leatherGrain, 9],
  crepe: [crepeMicro, 4],
  lustre: [crepeMicro, 4],
  organza: [organzaWeave, 0.8],
  lame: [satinFloat, 3],
};
export const FABRIC_FINISHES = Object.freeze(Object.keys(FABRIC_TILES));

/** The relief tile of a fabric finish: { bump (canvas), periodCm } or null. */
export function drawFabricRelief(id) {
  const t = FABRIC_TILES[id];
  if (!t || !hasCanvas()) return null;
  return { bump: t[0](), periodCm: t[1] };
}

/**
 * The luxe palette the finishes  were tuned on (sRGB). Rich neutrals plus one accent each look:
 * ids for config.js FACE_COLOURS if the page adopts them (lookbook-plan.js falls back to these).
 */
export const LUXE_COLOURS = Object.freeze([
  { id: 'ivory', name: 'Ivory', hex: '#EEE7DB', light: true, family: 'neutral' },
  { id: 'bone', name: 'Bone', hex: '#DDD3C3', light: true, family: 'neutral' },
  { id: 'champagne', name: 'Champagne', hex: '#D8C29E', light: true, family: 'neutral' },
  { id: 'camel', name: 'Camel', hex: '#B08657', family: 'brown' },
  { id: 'chocolate', name: 'Chocolate', hex: '#3E2A20', family: 'brown' },
  { id: 'oxblood', name: 'Oxblood', hex: '#561418', family: 'red' },
  { id: 'black', name: 'Black', hex: '#141414', family: 'black' },
  { id: 'silver', name: 'Silver', hex: '#C9CCD0', light: true, family: 'grey' },
]);
