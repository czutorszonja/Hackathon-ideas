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

/** [builder, periodCm] per fabric finish id. */
const FABRIC_TILES = {
  satin: [satinFloat, 3],
  duchess: [duchessFloat, 3],
  leather: [leatherGrain, 9],
  crepe: [crepeMicro, 4],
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
 * The luxe palette the finishes were tuned on (sRGB). Rich neutrals plus one accent each look:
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
