// The nine small accessories The Remnant Room can make from what is left of a visitor's cloth (fabric-shop/js/offcuts.js), in
// three steps: "cut" (the shop's own cut pieces on the offcut), "sew" (half made) and "done". Sizes are the shop's, in cm.
// The finished shapes were sewn and settled once by scripts/accessories/settle.mjs (accessory-shapes.js); here they are given
// their thickness, seams, stitches and notions. preview3d.js draws them: renderAccessory photographs one, setAccessories puts
// the worn ones on the mannequin.
import { FABRIC_OPTIONS } from "./fabric-options.js";
import { SHAPES } from "./accessory-shapes.js";
import * as K from "./accessory-kit.js";

const { PI, TAU, abs, cos, sin, max, min, round, sqrt, hypot, floor, clamp, mix, ease, add, sub, unit, cross, dot, dist, waves, formula, surface, facing, leaf, tube, sewn, stitches, cord, line, turned, block, chalk, fray, joined, moved, shade, dice } = K;

/** The ones that are worn on the mannequin; the bags are not. */
export const WORN = Object.freeze(["scarf", "sash", "bow", "headband", "scrunchie", "pocket-square"]);
/** What the shop cuts for each: [name, width, length, count], and the lay when two shorter pieces are joined. */
export const PIECES = Object.freeze({
  tote: [[["body", 40, 90, 1], ["strap", 8, 60, 2]]],
  "fruit-bag": [[["body", 30, 70, 1]], [["body", 30, 35, 2]]],
  sash: [[["belt", 10, 150, 1]], [["belt half", 10, 76, 2]]],
  scarf: [[["scarf", 12, 110, 1]], [["scarf half", 12, 56, 2]]],
  "pocket-square": [[["square", 32, 32, 1]]],
  headband: [[["band", 12, 46, 2]]],
  purse: [[["side", 16, 18, 2]]],
  bow: [[["bow", 14, 36, 1], ["knot", 6, 8, 1]]],
  scrunchie: [[["tube", 10, 50, 1]], [["tube half", 10, 26, 2]]],
});
export const IDS = Object.freeze(Object.keys(PIECES));
export const STEPS = Object.freeze(["cut", "sew", "done"]);

// ---- cloth and notions ------------------------------------------------------------------------------------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), hex = (c) => "#" + c.map((v) => round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join(""), light = (c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255, toward = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
/** The one cloth of a module's faces, as the stage's materials take it. A face is {fabric, colour} or already has its colour in hex. */
export function clothOfFaces(faces) {
  const f = (faces && (faces.side1 || faces.side2)) || faces || {}, id = f.colour || f.color, own = FABRIC_OPTIONS.find((o) => o.id === f.fabric), c = own && own.colours.find((q) => q.id === id);
  const color = c ? c.hex : [f.color, f.colour, Array.isArray(f.colors) && f.colors[0]].find((q) => typeof q === "string" && q[0] === "#") || "#e6e3de";
  return { print: "plain", color, colors: [color], fabric: f.fabric || "wool-crepe" };
}
/** Thread, chalk, zip, cord and elastic to go with a cloth of this colour, and the cloth's own wrong side. */
export function notionsFor(color) {
  const c = rgb(color), l = light(c), dark = l < 0.5, grey = [l * 255, l * 255, l * 255];
  return {
    reverse: hex(dark ? toward(toward(c, grey, 0.18), [214, 200, 180], l < 0.2 ? 0.13 : 0.18) : toward(toward(c, grey, 0.1), [176, 158, 132], 0.12)),
    thread: { color: hex(dark ? toward(c, [244, 232, 212], 0.2) : toward(c, [96, 74, 52], 0.2)), rough: 0.7 },
    tack: { color: dark ? "#f4e8d2" : "#8f3337", rough: 0.75 }, chalk: { color: dark ? "#f3eadb" : "#a5524d", rough: 1 },
    tape: { color: hex(dark ? toward(c, [20, 16, 14], 0.2) : toward(c, [120, 98, 74], 0.18)), rough: 0.85 },
    cord: { color: "#eadfc9", rough: 0.9 }, elastic: { color: "#f2ece0", rough: 0.8 }, metal: { color: "#d8b478", rough: 0.26, metal: 1 }, steel: { color: "#d5d3cf", rough: 0.24, metal: 1 }, wood: { color: "#b98f5f", rough: 0.52 }, pearl: { color: "#f7f1e6", rough: 0.25 },
  };
}

// ---- the settled shapes -----------------------------------------------------------------------------------
const kept = new Map();
/** A shape of accessory-shapes.js as a surface: its points are stored in tenths of a millimetre, each as the step from the one before. */
export function shape(name) {
  if (kept.has(name)) return kept.get(name);
  const { nu, nv, w, h, q, d, loop } = SHAPES[name], raw = atob(d), n = nu * nv * 3, P = new Float64Array(n), last = [0, 0, 0];
  for (let i = 0; i < n; i++) { let v = raw.charCodeAt(2 * i) | (raw.charCodeAt(2 * i + 1) << 8); if (v > 32767) v -= 65536; last[i % 3] += v; P[i] = last[i % 3] * q; }
  const S = { ...surface({ nu, nv, w, h, P, loopU: /u/.test(loop || ""), loopV: /v/.test(loop || "") }), nu, nv, P }; kept.set(name, S); return S;
}

// ---- 1. cut -----------------------------------------------------------------------------------------------
/** The pieces on the offcut they were cut from. */
function cutStep(id, way) {
  const list = PIECES[id][way].flatMap(([name, w, l, n]) => Array.from({ length: n }, () => ({ name, w, l }))), gap = 1.6;
  // side by side along the cloth, the long way up; what is much shorter goes in a column of its own
  let x = 0; const lay = []; for (const p of list) { const last = lay[lay.length - 1]; if (last && last.name !== p.name && p.l < last.l / 2) { lay.push({ ...p, x, y: 0 }); x += p.w + gap; } else { lay.push({ ...p, x, y: 0 }); x += p.w + gap; } }
  const W = x - gap, L = max(...lay.map((p) => p.l)), room = clamp(0.07 * max(W, L), 2.6, 6), cw = W + 2 * room, cl = L + 2 * room, seed = id.length * 7 + L, big = waves(seed, 26), small = waves(seed + 3, 9), turnDown = waves(seed + 9, 40);
  const lie = (u, v) => 0.16 + 0.13 * (1 + big(u, v)) + 0.03 * (1 + small(u, v)), rim = (u, v) => 0.12 * sin(u * 1.1) * 0.5 + 0.1 * turnDown(u, v);
  const S = formula(cw, cl, (u, v) => { const e = (a, w) => (a - w / 2) + (rim(u, v) * (abs(a - w / 2) / (w / 2)) ** 6); return [e(u, cw), lie(u, v), e(v, cl)]; }); // (du x dv points down: turned over below)
  const T = formula(cw, cl, (u, v) => S.at(cw - u, v)), shift = (u) => u, parts = [];
  const cloth = leaf(T, { step: max(0.5, max(cw, cl) / 150), t: 0.1, name: "offcut" }); parts.push(cloth);
  parts.push(fray(T, [[0, 0], [cw, 0], [cw, cl], [0, cl], [0, 0]], { seed, len: clamp(cl / 90, 0.45, 1), every: clamp(cl / 420, 0.12, 0.3) }));
  lay.forEach((p, i) => {
    const u0 = room + p.x, v0 = room + p.y, r = dice(seed + i * 13), wave = waves(seed + 20 + i, 17), corner = [r(), r(), r(), r()].map((q) => 0.35 + 0.9 * q), k = clamp(p.w / 12, 0.45, 1);
    // cut out, it lies a little higher than the cloth it came from, its corners lifting
    const lift = (u, v) => 0.26 + 0.1 * (1 + wave(u, v)) + k * [[0, 0], [p.w, 0], [0, p.l], [p.w, p.l]].reduce((s, [a, b], c) => s + corner[c] * Math.exp(-(((u - a) ** 2 + (v - b) ** 2) / (5 * k * k + 1.5))), 0);
    const Q = formula(p.w, p.l, (u, v) => { const q = T.at(clamp(u0 + u, 0, cw), clamp(v0 + v, 0, cl)); return [cw / 2 - (u0 + u), q[1] + lift(u, v), v0 + v - cl / 2]; });
    parts.push(leaf(Q, { step: clamp(max(p.w, p.l) / 90, 0.35, 0.8), t: 0.1, name: `piece:${p.name}`, shift: [u0, v0] }));
    const o = 0.42, a = u0 - o, b = u0 + p.w + o, c = v0 - o, d = v0 + p.l + o, over = 1.1; parts.push(chalk(T, [[a, c - over], [a, d + over]], { seed: seed + i }), chalk(T, [[b, c - over], [b, d + over]], { seed: seed + i + 5 }), chalk(T, [[a - over, c], [b + over, c]], { seed: seed + i + 8 }), chalk(T, [[a - over, d], [b + over, d]], { seed: seed + i + 11 }));
  });
  void shift; const long = cl > 2.4 * cw; return { parts, view: { yaw: long ? 0 : 0, pitch: 89, roll: long ? 38 : 0, fov: 16, fill: long ? 0.95 : 0.9, exposure: 0.8 }, lay };
}

const MAKE = {};
/** Laid on its back on the table: what faced forward faces up. */
const laid = (parts) => moved(parts, ([x, y, z]) => [x, z, -y], ([x, y, z]) => [x, z, -y]);
/** Stood on the table: the lowest point touches it. */
function rest(parts, sink = 0) { let low = Infinity; for (const p of parts) for (let i = 1; i < p.pos.length; i += 3) low = min(low, p.pos[i]); return moved(parts, ([x, y, z]) => [x, y - low - sink, z]); }

// ---- bow --------------------------------------------------------------------------------------------------
/** The strip wrapped round the middle of the bow, a little full, its folds running round. */
function bowKnot() {
  const w = 2.3, h = 7.2, wob = waves(11, 3.1), S = formula(w, h, (u, v) => { const a = (v / h) * TAU, t = u / w - 0.5, crown = 1 - 0.55 * (2 * t) ** 4, f = 0.05 * wob(u * 2, 1.4 * sin(a)) + 0.05 * cos(t * TAU * 1.5 + 0.8 * sin(a)), pw = (x) => Math.sign(x) * abs(x) ** 0.72; return [t * 2.25 * (1 - 0.1 * cos(a) ** 2), (1.22 + 0.16 * crown + f) * pw(sin(a)), (0.8 + 0.28 * crown + f) * pw(cos(a))]; });
  return leaf(S, { step: 0.12, t: 0.12, name: "knot", shift: [30, 4] });
}
MAKE.bow = {
  done() {
    const S = shape("bow"), parts = [tube(S, { T: 0.32, flat: 4.5, step: 0.22, across: 34, loop: true, shut: false }), bowKnot()];
    return { parts: rest(laid(parts)), view: { yaw: 12, pitch: 58, fov: 16, fill: 0.8 } };
  },
};

// ---- scrunchie --------------------------------------------------------------------------------------------
MAKE.scrunchie = {
  done() { const S = shape("scrunchie"), parts = [K.skin(S, { step: 0.2, name: "tube" })]; return { parts: rest(parts), view: { yaw: 8, pitch: 50, fov: 16, fill: 0.78 }, cell: 0.35 }; },
};
// ---- purse ------------------------------------------------------------------------------------------------
MAKE.purse = {
  done() { const A = shape("purse-front"), B = shape("purse-back"), parts = [leaf(A, { step: 0.25, t: 0.12, name: "front" }), leaf(B, { step: 0.25, t: 0.12, name: "back", shift: [16, 0] })]; return { parts: rest(parts), view: { yaw: 32, pitch: 40, fov: 16, fill: 0.8 } }; },
};

// ---- tote -------------------------------------------------------------------------------------------------
MAKE.tote = {
  done() { const S = shape("tote"), parts = [leaf(S, { step: 0.55, t: 0.16, name: "body" })]; for (const k of ["front", "back"]) parts.push(tube(shape(`tote-strap-${k}`), { T: 0.34, flat: 6, step: 0.5, across: 12, name: "strap" }));
    parts.push(turned([0, 82.5, -0.2], [0, 0, 1], [[0, 1.15], [5.6, 1.15], [5.7, 1.9], [6.1, 2.15], [6.7, 2.2], [7.2, 1.9], [7.4, 1.2], [7.45, 0]], { mat: "wood", name: "peg" }));
    return { parts, view: { yaw: 20, pitch: 4, fov: 16, fill: 0.9, wall: true } }; },
};
// ---- fruit bag --------------------------------------------------------------------------------------------
MAKE["fruit-bag"] = {
  done() { const S = shape("fruit-bag"), parts = [leaf(S, { step: 0.4, t: 0.12, name: "body" })]; return { parts, view: { yaw: -14, pitch: 20, fov: 16, fill: 0.82 } }; },
};

// ---- headband ---------------------------------------------------------------------------------------------
MAKE.headband = {
  sew() { const parts = ["a", "b"].map((k, i) => tube(shape(`headband-loose-${k}`), { T: 0.36, flat: 4.5, step: 0.3, across: 26, name: `band ${k}`, shift: [i * 14, 0] })); return { parts: rest(parts), view: { yaw: 16, pitch: 24, fov: 16, fill: 0.8 } }; },
  done() { const parts = ["a", "b"].map((k, i) => tube(shape(`headband-${k}`), { T: 0.36, flat: 4.5, step: 0.3, across: 26, name: `band ${k}`, shift: [i * 14, 0] })); return { parts: rest(parts), view: { yaw: 16, pitch: 24, fov: 16, fill: 0.8 } }; },
};

const built = new Map();
/**
 * An accessory's geometry at a step: { parts: [{ name, mat, pos, nrm, uv, idx, gat, ao }], view }, or null. joined: cut from two
 * shorter pieces. The same object is given back each time: it is not to be changed.
 */
export function buildAccessory(id, step = "done", { joined: two = false } = {}) {
  if (!PIECES[id] || !STEPS.includes(step)) return null;
  const way = two && PIECES[id][1] ? 1 : 0, key = `${id}|${step}|${step === "cut" ? way : 0}`; if (built.has(key)) return built.get(key);
  const make = step === "cut" ? () => cutStep(id, way) : MAKE[id] && MAKE[id][step]; if (!make) return null;
  const made = make(); shade(made.parts, { ground: made.view.wall ? -Infinity : 0, cell: made.cell || 0.45 }); built.set(key, made); return made;
}
export function wearAccessories() { return []; }
