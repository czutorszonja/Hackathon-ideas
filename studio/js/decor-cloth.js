// The cloth of the decorated marketplace designs: how each fabric looks up close and how it takes the
// light. The surfaces are baked from CC0 fabric scans (scripts/bake-surfaces.py, media/cloth/): a relief
// and the cloth's own light and dark; the colour is always the visitor's. Two more reliefs are made here:
// soft wrinkles (the hand of the cloth) and gathers (fine folds running down from a seam).
// uv units are cloth centimetres. Used only by preview3d.js and decor.js.

const SCAN_CM = 26.8, SCAN_PX = 384, HAND_CM = 42, GATHER_CM = [21, 60];

/**
 * scan: the surface; relief: how deep it is (1 = as scanned); mottle: how strong its light and dark are;
 * wrinkle: how much the cloth creases; the rest is how it takes the light (chrome-prints.js FINISHES).
 */
export const CLOTHS = Object.freeze({
  cotton: { scan: "linen", relief: 0.5, mottle: 0.45, wrinkle: 1, rough: 0.82, spec: 0.55, sheen: 0.4, sheenRough: 0.7 },
  drill: { scan: "denim", relief: 0.7, mottle: 0.5, wrinkle: 0.9, rough: 0.84, spec: 0.55, sheen: 0.35, sheenRough: 0.7 },
  denim: { scan: "denim", relief: 1.15, mottle: 1.5, wrinkle: 0.9, rough: 0.86, spec: 0.55, sheen: 0.3, sheenRough: 0.7 },
  // (the light of the capsule's wool crepe, preview3d.js CLOTH_CALIBRATION: the same cloth in the same ink looks the same on every piece)
  wool: { scan: "wool", relief: 0.5, mottle: 0.4, wrinkle: 0.6, rough: 0.86, spec: 0.9, sheen: 0.7, sheenRough: 0.55 },
  jersey: { scan: "jersey", relief: 0.9, mottle: 0.8, wrinkle: 0.8, rough: 0.84, spec: 0.6, sheen: 0.5, sheenRough: 0.6 },
  velvet: { scan: "velvet", relief: 0.8, mottle: 0.9, wrinkle: 0.95, rough: 0.95, spec: 0.15, sheen: 1.5, sheenRough: 0.42, pile: 1 },
  brocade: { scan: "brocade", relief: 1, mottle: 0.75, wrinkle: 0.6, rough: 0.5, spec: 0.8, sheen: 0.5, sheenRough: 0.4 },
  silk: { scan: "jersey", relief: 0.25, mottle: 0.3, wrinkle: 1.1, rough: 0.5, spec: 0.8, sheen: 0.6, sheenRough: 0.4, gloss: 0.55 },
  satin: { scan: "jersey", relief: 0.14, mottle: 0.25, wrinkle: 1, rough: 0.45, spec: 0.8, sheen: 0.4, sheenRough: 0.35, gloss: 1 },
  nylon: { scan: "linen", relief: 0.3, mottle: 0.2, wrinkle: 0.75, rough: 0.62, spec: 0.55, sheen: 0.25, sheenRough: 0.5, gloss: 0.45 },
});

/** The look of each fabric The Remnant Room stocks. */
const OF_FABRIC = {
  "cotton-velvet": "velvet", "rigid-denim": "denim", "stretch-denim": "denim", "cotton-drill": "drill", "ember-twill": "drill", "cotton-poplin": "cotton", "cotton-chambray": "cotton",
  "silk-crepe-de-chine": "silk", "viscose-challis": "silk", "cupro-lining": "satin", "caramel-cotton": "silk", "nylon-ripstop": "nylon", "ponte-roma": "jersey", "wool-crepe": "wool", "oxblood-crepe": "wool",
};
const CREPE = ["wool-crepe", "oxblood-crepe"];
/** The cloth a face is made of: the recipe's own while the visitor keeps the design's fabric (`finish` may tune it), else the fabric they chose. */
export function clothFor(recipe, face, own = null) {
  // (the capsule's crepe goes without a name on a face: a velvet design recoloured in it is crepe, not velvet)
  const id = (face && face.fabric) || (own && !CREPE.includes(own) ? CREPE[0] : null), name = recipe && recipe.cloth && (!id || !own || id === own) ? recipe.cloth : OF_FABRIC[id] || (recipe && recipe.cloth) || "wool";
  const cloth = { name, tone: LIGHT[CLOTHS[name].scan], pile: 0, ...CLOTHS[name], ...(recipe && recipe.finish && name === recipe.cloth ? recipe.finish : null) };
  return recipe && recipe.calm && cloth.wrinkle > recipe.calm ? { ...cloth, wrinkle: recipe.calm } : cloth; // (calm: new clothes, just pressed)
}

const noise = (cx, cy, seed) => {
  let x = seed; const r = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }, v = Float32Array.from({ length: cx * cy }, r), s = (t) => t * t * (3 - 2 * t);
  return (u, w) => { const fx = u * cx, fy = w * cy, i = Math.floor(fx), j = Math.floor(fy), a = s(fx - i), b = s(fy - j), at = (p, q) => v[(((q % cy) + cy) % cy) * cx + (((p % cx) + cx) % cx)]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
};
/** A height map (cm over w x h cm) as normal bytes; blue keeps the height for the shade in the folds. */
function toNormals(S, H, wCm, hCm) {
  const out = new Uint8ClampedArray(S * S * 4), at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)]; let lo = Infinity, hi = -Infinity; for (const v of H) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = 4 * (y * S + x), sx = ((at(x + 1, y) - at(x - 1, y)) * S) / (2 * wCm), sy = ((at(x, y - 1) - at(x, y + 1)) * S) / (2 * hCm);
    out[i] = 127.5 - 127.5 * Math.max(-1, Math.min(1, sx)); out[i + 1] = 127.5 - 127.5 * Math.max(-1, Math.min(1, sy)); out[i + 2] = (255 * (at(x, y) - lo)) / (hi - lo || 1); out[i + 3] = 255;
  }
  return out;
}
/** A repeating height map made of soft rounded waves: never a hard edge, so the light rolls over it. */
const blurred = (S, H, rx, ry = rx) => {
  const pass = (A, r, dx, dy) => { const B = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let t = 0; for (let k = -r; k <= r; k++) t += A[((y + k * dy + S * 4) % S) * S + ((x + k * dx + S * 4) % S)]; B[y * S + x] = t / (2 * r + 1); } return B; };
  let A = H; for (let i = 0; i < 2; i++) { if (rx) A = pass(A, rx, 1, 0); if (ry) A = pass(A, ry, 0, 1); } return A;
};
/** Soft creases of worn cloth: long, slanting both ways, a few centimetres apart, each fading out along its length (never a ring). */
function wrinkles(S = 256) {
  const big = noise(4, 5, 77), one = noise(7, 2, 131), two = noise(6, 2, 59), warp = noise(5, 4, 31), here = noise(3, 4, 17), H = new Float32Array(S * S), bump = (t, w) => Math.exp(-(((t - 0.5) / w) ** 2));
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S, w = warp(u, v) - 0.5;
    // (stretched along the slant, so their lines stay open; the slant is a whole turn of the sheet, so it still repeats)
    const m = here(u, v), a = Math.max(0, Math.min(1, (m - 0.4) * 5)), b = Math.max(0, Math.min(1, (0.56 - m) * 5));
    H[y * S + x] = 0.32 * big(u + 0.2 * w, v + 0.25 * w) + 0.25 * a * bump(one(u + v + 0.16 * w, v), 0.17) + 0.23 * b * bump(two(u - v + 0.16 * w, v + 0.3), 0.15);
  }
  return toNormals(S, blurred(S, H, 3), HAND_CM, HAND_CM);
}
/** Gathers: folds running down the cloth, uneven, some joining as they fall. */
function gathers(S = 512) {
  const wide = noise(13, 2, 11), mid = noise(29, 3, 23), sway = noise(6, 4, 9), H = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S + 0.014 * (sway(x / S, y / S) - 0.5), v = y / S;
    H[y * S + x] = 0.6 * wide(u, v) + 0.4 * mid(u, v);
  }
  return toNormals(S, blurred(S, H, 2, 4), GATHER_CM[0], GATHER_CM[1]);
}

const cache = new Map(), waiting = new Set();
/** Called when a scan has arrived, so the stage draws again. */
export function onCloth(fn) { waiting.add(fn); return () => waiting.delete(fn); }
const canvasOf = (S, bytes) => { const c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d", { willReadFrequently: true }), d = g.createImageData(S, S); if (bytes) d.data.set(bytes); else for (let i = 0; i < d.data.length; i += 4) d.data.set([128, 128, 255, 255], i); g.putImageData(d, 0, 0); return c; };
const texture = (canvas, THREE, w, h, anisotropy) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy; t.repeat.set(1 / w, 1 / h); return t; };

/** The textures of a cloth, in the shape preview3d.js gives a fabric finish. A flat relief stands in until the scan is here. */
export function clothTextures(name, THREE, anisotropy = 4) {
  const scan = CLOTHS[name].scan; if (cache.has(scan)) return cache.get(scan);
  const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
  const normal = canvasOf(SCAN_PX), tone = canvasOf(SCAN_PX, new Uint8ClampedArray(SCAN_PX * SCAN_PX * 4).fill(128).map((v, i) => (i % 4 === 3 ? 255 : v)));
  const p = { normal: texture(normal, THREE, SCAN_CM, SCAN_CM, anisotropy), rough: texture(tone, THREE, 1, 1, anisotropy), normalPeriodCm: SCAN_CM, roughPeriodCm: SCAN_CM, handPeriodCm: HAND_CM,
    hand: once("hand", () => texture(canvasOf(256, wrinkles()), THREE, 1, 1, anisotropy)), gather: once("gather", () => texture(canvasOf(512, gathers()), THREE, 1, 1, anisotropy)), gatherCm: GATHER_CM };
  cache.set(scan, p);
  const img = new Image(); img.onload = () => {
    const S = SCAN_PX, c = document.createElement("canvas"); c.width = 3 * S; c.height = S; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 3 * S, S);
    const px = g.getImageData(0, 0, 3 * S, S).data, a = new ImageData(S, S), b = new ImageData(S, S), K = SLOPE[scan] || 0.15;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = 4 * (y * S + x), q = (k) => px[4 * (y * 3 * S + x + k * S)] / 127.5 - 1, sx = q(0) * K, sy = q(1) * K, l = Math.hypot(sx, sy, 1);
      a.data[i] = 127.5 + (127.5 * sx) / l; a.data[i + 1] = 127.5 + (127.5 * sy) / l; a.data[i + 2] = 127.5 + 127.5 / l; b.data[i] = b.data[i + 1] = b.data[i + 2] = px[4 * (y * 3 * S + x + 2 * S)]; a.data[i + 3] = b.data[i + 3] = 255;
    }
    normal.getContext("2d").putImageData(a, 0, 0); tone.getContext("2d").putImageData(b, 0, 0); p.normal.needsUpdate = p.rough.needsUpdate = true; for (const fn of waiting) fn();
  };
  img.src = new URL(`../media/cloth/${scan}.webp`, import.meta.url).href; return p;
}
/** How deep the gathers are drawn (cm). */
export const CLOTH_LIGHT = { gatherDepth: 0.34 };
/** How far each scan's light and dark goes from its middle. */
const LIGHT = { denim: 0.18, velvet: 0.14, brocade: 0.33, linen: 0.07, wool: 0.19, jersey: 0.03 };
/** The steepest slope of each scan, as baked (scripts/bake-surfaces.py prints them). */
const SLOPE = { denim: 0.097, velvet: 0.115, brocade: 0.213, linen: 0.116, wool: 0.145, jersey: 0.06 };
