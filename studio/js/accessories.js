// The nine small accessories The Remnant Room can make from what is left of a visitor's cloth (fabric-shop/js/offcuts.js), in
// three steps: "cut" (the shop's own cut pieces on the offcut), "sew" (half made) and "done". Sizes are the shop's, in cm.
// The finished shapes were sewn and settled once by scripts/accessories/settle.mjs (accessory-shapes.js); here they are given
// their thickness, seams, stitches and notions. preview3d.js draws them: renderAccessory photographs one, setAccessories puts
// the worn ones on the mannequin (accessory-wear.js).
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
    thread: { color: hex(dark ? toward(c, [244, 232, 212], 0.13) : toward(c, [104, 80, 56], 0.17)), rough: 0.75 },
    tack: { color: dark ? "#f4e8d2" : "#8f3337", rough: 0.75 }, chalk: { color: dark ? "#f0e6d6" : "#b4746a", rough: 1 },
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
  const T = formula(cw, cl, (u, v) => S.at(cw - u, v)), parts = [];
  const cloth = leaf(T, { step: max(0.5, max(cw, cl) / 150), t: 0.1, name: "offcut" }); parts.push(cloth);
  parts.push(fray(T, [[0, 0], [cw, 0], [cw, cl], [0, cl], [0, 0]], { seed, len: clamp(cl / 90, 0.45, 1), every: clamp(cl / 420, 0.12, 0.3) }));
  lay.forEach((p, i) => {
    const u0 = room + p.x, v0 = room + p.y, r = dice(seed + i * 13), wave = waves(seed + 20 + i, 17), corner = [r(), r(), r(), r()].map((q) => 0.35 + 0.9 * q), k = clamp(p.w / 12, 0.45, 1), turn = (i % 2 ? -1 : 1) * min(0.035, 1.1 / p.l + 0.006), dx = (i % 2 ? -0.35 : 0.45) * k, dy = 0.5 * k * (r() - 0.3), ct = cos(turn), st = sin(turn);
    // cut out and moved a finger's width, so its edge and the chalk line it was cut along both show; its corners lift
    const lift = (u, v) => 0.34 + 0.12 * (1 + wave(u, v)) + 1.5 * k * [[0, 0], [p.w, 0], [0, p.l], [p.w, p.l]].reduce((s, [a, b], c) => s + corner[c] * Math.exp(-(((u - a) ** 2 + (v - b) ** 2) / (6 * k * k + 1.5))), 0);
    const Q = formula(p.w, p.l, (u, v) => { const a = u - p.w / 2, b = v - p.l / 2, x = u0 + p.w / 2 + dx + a * ct - b * st, y = v0 + p.l / 2 + dy + a * st + b * ct, q = T.at(clamp(x, 0, cw), clamp(y, 0, cl)); return [cw / 2 - x, q[1] + lift(u, v), y - cl / 2]; });
    parts.push(leaf(Q, { step: clamp(max(p.w, p.l) / 90, 0.35, 0.8), t: 0.1, name: `piece:${p.name}`, shift: [u0, v0] }));
    const o = 0.42, a = u0 - o, b = u0 + p.w + o, c = v0 - o, d = v0 + p.l + o, over = 1.1; parts.push(chalk(T, [[a, c - over], [a, d + over]], { seed: seed + i }), chalk(T, [[b, c - over], [b, d + over]], { seed: seed + i + 5 }), chalk(T, [[a - over, c], [b + over, c]], { seed: seed + i + 8 }), chalk(T, [[a - over, d], [b + over, d]], { seed: seed + i + 11 }));
  });
  const long = cl > 2.4 * cw; return { parts, view: { yaw: 0, pitch: 89, roll: long ? 38 : 0, fov: 16, fill: long ? 0.95 : 0.9, exposure: 0.92 }, lay };
}

const MAKE = {};
/** Laid on its back on the table: what faced forward faces up. */
const laid = (parts) => moved(parts, ([x, y, z]) => [x, z, -y], ([x, y, z]) => [x, z, -y]);
/** Stood on the table: the lowest point touches it. */
function rest(parts, sink = 0) { let low = Infinity; for (const p of parts) for (let i = 1; i < p.pos.length; i += 3) low = min(low, p.pos[i]); return moved(parts, ([x, y, z]) => [x, y - low - sink, z]); }

// ---- bow --------------------------------------------------------------------------------------------------
MAKE.bow = {
  done() {
    const S = shape("bow"), parts = [tube(S, { T: 0.32, flat: 4.5, step: 0.22, across: 34, loop: true, shut: false }), bowKnot()];
    return { parts: rest(laid(parts)), view: { yaw: 12, pitch: 58, fov: 16, fill: 0.8 } };
  },
};

// ---- scrunchie --------------------------------------------------------------------------------------------
/** The same surface with its other side out. */
export const rightSide = (S) => formula(S.w, S.h, (u, v) => S.at(S.w - u, v));
MAKE.scrunchie = {
  done() { const parts = [K.skin(rightSide(shape("scrunchie")), { step: 0.2, name: "tube" })]; return { parts: rest(parts), view: { yaw: 8, pitch: 50, fov: 16, fill: 0.78 }, cell: 0.35 }; },
};
// ---- purse ------------------------------------------------------------------------------------------------
/**
 * A zip between two edges, A(t) and B(t), t 0 to 1, that are sewn to it; out(t): the way its face looks; len: cm. open: how far it is
 * open, 0 to 1: there the edges stand apart and each keeps its own teeth. pull: which way the pull lies.
 */
function zip(A, B, out, len, { open = 0, pull = 1 } = {}) {
  const parts = [], mid = (t) => A(t).map((x, d) => (x + B(t)[d]) / 2), along = (t) => unit(sub(mid(min(1, t + 0.01)), mid(max(0, t - 0.01)))), n = round(len / 0.27), teeth = [], reach = (t) => min(0.94 * dist(A(t), mid(t)), 0.62);
  for (const E of [A, B]) { const tape = formula(1, len, (u, v) => { const t = clamp(v / len), e = E(t), into = unit(sub(mid(t), e)); return add(add(e, into, mix(-0.4, reach(t), u)), out(t), -0.1 + 0.03 * u); }); parts.push(leaf(E === A ? tape : rightSide(tape), { step: 0.3, t: 0.06, mat: "tape", name: "zip tape" })); }
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = along(t), o = out(t), x = unit(cross(y, o)), E = i % 2 ? B : A, at = t < open ? add(E(t), unit(sub(mid(t), E(t))), reach(t)) : add(mid(t), x, i % 2 ? 0.09 : -0.09); teeth.push(block(add(at, o, 0.02), y, x, unit(cross(y, x)), 0.17, 0.3, 0.17, { name: "zip teeth" })); }
  parts.push(joined(teeth)); const t = clamp(open || 0.035, 0.03, 0.97), y = along(t), o = out(t), x = unit(cross(y, o)), up = unit(cross(y, x)), c = add(mid(t), o, 0.1);
  parts.push(block(c, y, x, up, 0.95, 0.72, 0.34, { name: "zip slider" }), block(add(c, o, 0.24), y, x, up, 0.5, 0.18, 0.22, { name: "zip bridge" }));
  // the pull hangs from its bridge
  const h = unit(add(add(x.map((q) => q * pull), o, 0.28), y, -0.35)), f = unit(cross(h, y)), w = unit(cross(f, h)), p = add(add(c, o, 0.28), h, 1.15), ring = Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * TAU; return add(add(p, h, 1.02 * Math.sign(cos(a)) * abs(cos(a)) ** 0.6), w, 0.27 * Math.sign(sin(a)) * abs(sin(a)) ** 0.7); }); parts.push(cord(ring, 0.075, { strands: 0, loop: true, sides: 10, mat: "metal", name: "zip pull" }), block(add(p, h, 0.42), h, w, f, 1.1, 0.5, 0.09, { name: "zip pull" }));
  return parts;
}
MAKE.purse = {
  done() {
    const A = shape("purse-front"), B = shape("purse-back"), W = 14, hem = (u, v) => (v < 0.7 ? 0.05 : 0), parts = [leaf(A, { step: 0.25, t: 0.12, name: "front", lift: hem }), leaf(B, { step: 0.25, t: 0.12, name: "back", shift: [16, 0], lift: hem })];
    for (const S of [A, B]) parts.push(sewn(S, [[0.5, 0.42], [W - 0.5, 0.42]], { off: 0.12, len: 0.26 }));
    const a = (t) => A.at(mix(0.15, W - 0.15, t), 0), b = (t) => B.at(mix(W - 0.15, 0.15, t), 0), out = (t) => unit(add(unit(sub(a(t), A.at(mix(0.15, W - 0.15, t), 0.6))), unit(sub(b(t), B.at(mix(W - 0.15, 0.15, t), 0.6)))));
    parts.push(...zip(a, b, out, W - 0.3)); return { parts: rest(parts), view: { yaw: 30, pitch: 40, fov: 16, fill: 0.8 } };
  },
};
// ---- a knot, and a peg on the wall ------------------------------------------------------------------------
/**
 * The strand of a knot that shows: it comes from behind, crosses over the front and goes behind again, in the same soft folds as
 * what it holds. w: how wide it is there, a: half its way across, b: how far it stands out; tilt: which way it runs.
 */
export function over(c, w, a, b, { W = 10, tilt = 0.7, folds = 2.5, deep = 0.3, arch = 0.55, seed = 7, T = 0.3, step = 0.22, name = "knot", shift = [0, 0] } = {}) {
  const wob = waves(seed, 5), d = [cos(tilt), sin(tilt)], e = [-d[1], d[0]], len = PI * 1.2 * sqrt((a * a + b * b) / 2);
  const S = formula(W, len, (u, v) => { const q = (v / len - 0.5) * PI * 1.2, t = 0.5 - u / W, near = cos(q), k = w * (0.8 + 0.2 * near) * (1 + 0.05 * wob(0, 2 * v)), f = deep * cos(t * TAU * folds + 0.7 * wob(u, 2 * v)) - arch * (2 * t) ** 2 + 0.1 * wob(u * 2, v * 2), x = (a + 0.8 * f) * sin(q), y = t * k; return [c[0] + d[0] * x + e[0] * y, c[1] + d[1] * x + e[1] * y, c[2] + (b + f) * near - (1 - near) * 0.2]; });
  return tube(S, { T, flat: 5, step, across: 34, name, shift, shut: false });
}
/** The bow's knot, in the bow's own place. */
export const bowKnot = () => over([0, 0, 0], 2.5, 1.55, 1.25, { W: 4, tilt: PI / 2, folds: 1.5, deep: 0.1, arch: 0.22, seed: 12, T: 0.26, step: 0.13, shift: [40, 6] });
const peg = (x, y) => turned([x, y, -0.2], [0, 0, 1], [[0, 1.15], [5.6, 1.15], [5.7, 1.9], [6.1, 2.15], [6.7, 2.2], [7.2, 1.9], [7.4, 1.2], [7.45, 0]], { mat: "wood", name: "peg", sides: 40 });

// ---- tote -------------------------------------------------------------------------------------------------
MAKE.tote = {
  done() {
    const S = shape("tote"), W = 37, L = 84, top = (v) => min(v, L - v), holds = [0.29, 0.71].map((t) => (round(t * 35) * W) / 35), parts = [leaf(S, { step: 0.55, t: 0.16, name: "body", lift: (u, v) => (top(v) < 2.8 ? 0.08 : 0) })];
    // (each strap is sewn on inside: its two ends step back behind the cloth they were settled into)
    for (const [k, row] of [["front", 1.2], ["back", L - 1.2]]) {
      const A = shape(`tote-strap-${k}`), inside = [0, A.h].map((v) => { const p = A.at(1, v), u = holds.reduce((m, q) => (dist(S.at(q, row), p) < dist(S.at(m, row), p) ? q : m)); return K.facing(S, u, row, 0.8).map((x) => -x); });
      parts.push(tube(formula(A.w, A.h, (u, v) => add(A.at(u, v), inside[v > A.h / 2 ? 1 : 0], 0.36 * (1 - ease((min(v, A.h - v) - 2.6) / 5)))), { T: 0.34, flat: 6, step: 0.5, across: 12, name: "strap" }));
    }
    for (const side of [0, 1]) {
      const V = (v) => (side ? L - v : v), off = (u, v) => (top(v) < 2.8 ? 0.17 : 0.09); parts.push(sewn(S, [[0.4, V(2.6)], [W - 0.4, V(2.6)]], { off }), sewn(S, [[0.4, V(0.3)], [W - 0.4, V(0.3)]], { off }));
      // each strap end: a square and its two diagonals
      for (const u of holds) parts.push(sewn(S, [[u - 0.8, V(0.45)], [u + 0.8, V(0.45)], [u + 0.8, V(2.4)], [u - 0.8, V(2.4)], [u - 0.8, V(0.45)], [u + 0.8, V(2.4)]], { off }), sewn(S, [[u + 0.8, V(0.45)], [u - 0.8, V(2.4)]], { off }));
    }
    parts.push(peg(0, 82.5)); return { parts, view: { yaw: 20, pitch: 4, fov: 16, fill: 0.9, wall: true } };
  },
};
// ---- fruit bag --------------------------------------------------------------------------------------------
/** A knot at the end of a cord: the cord goes round and through itself. */
const cordKnot = (c, r, size, name = "cord knot") => cord(Array.from({ length: 90 }, (_, i) => { const t = (i / 90) * TAU; return add(c, [(size * (sin(t) + 2 * sin(2 * t))) / 3, (size * 1.15 * (cos(t) - 2 * cos(2 * t))) / 3, (-size * sin(3 * t)) / 2.4]); }), r, { loop: true, name });
MAKE["fruit-bag"] = {
  done() {
    const S = shape("fruit-bag"), H = S.h, C = 56, P = S.P, parts = [leaf(S, { step: 0.4, t: 0.12, name: "body", lift: (u, v) => (v > H - 2.2 ? 0.05 : 0) }), sewn(S, Array.from({ length: 141 }, (_, i) => [(i / 140) * C, H - 2.2]), { off: 0.11 })];
    // how far out the bag is at a height, in a direction (0: the front): the cord lies on it, over the folds
    const reach = (y, a) => { let r = 0.8; for (let i = 0; i < P.length; i += 3) { if (abs(P[i + 1] - y) > 0.9) continue; const x = P[i] - 0.6, z = P[i + 2]; if (abs(Math.atan2(x, z) - a) < 0.16) r = max(r, hypot(x, z)); } return r; };
    const lie = (a, y0, y1, n) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), y = mix(y0, y1, t), q = a(t), r = reach(max(0.6, y), q) + 0.42; return [0.6 + r * sin(q), y, r * cos(q)]; }), even = (L) => { let o = L; for (let k = 0; k < 3; k++) o = o.map((p, i) => (i && i < o.length - 1 ? p.map((x, d) => (o[i - 1][d] + 2 * x + o[i + 1][d]) / 4) : p)); return o; };
    const r = 0.24, a0 = 0.66, top = P[3 * ((S.nv - 3) * S.nu) + 1], k = lie(() => a0, top, top, 2)[0], knot = [k[0] + 0.25 * sin(a0), k[1] - 0.2, k[2] + 0.4]; parts.push(cordKnot(knot, r, 0.62));
    for (const [turn, low] of [[-0.42, 6.6], [0.36, 4.4]]) { const deep = hypot(k[0] - 0.6, k[2]) - 1, b = a0 + Math.sign(turn) * 0.12, L = line([[0.6 + deep * sin(b), top, deep * cos(b)], knot, ...even(lie((t) => a0 + turn * ease(t * 1.3), top - 1.6, low, 14))], 0.25); parts.push(cord(L, r), cordKnot(add(L[L.length - 1], [0, -0.3, 0]), r, 0.55)); }
    return { parts, view: { yaw: 31, pitch: 18, fov: 16, fill: 0.84 } };
  },
};
// ---- headband ---------------------------------------------------------------------------------------------
/** The two bands. In the twist, where they are pressed over each other, they are fuller: thin layers would show through one another there. */
export const inTwist = (v) => 1 + 0.5 * Math.exp(-(((v - 22) / 4.5) ** 2));
const bands = (name) => ["a", "b"].map((k, i) => tube(shape(`${name}-${k}`), { T: 0.42, flat: 4.5, puff: inTwist, step: 0.3, across: 26, name: `band ${k}`, shift: [i * 14, 0] }));
/** The back of the band: its cloth drawn up over the elastic, from one side's ends to the other's. */
export function backCasing() {
  const ax = 7.4, bz = 9.9, a0 = 1.95, len = 34, wob = waves(31, 2.6), S = formula(7, len, (u, v) => { const a = a0 + (TAU - 2 * a0) * (v / len), q = (u / 7) * TAU, e = min(v, len - v), r = 0.07 * wob(3 * sin(q), v) + 0.13 * sin(v * 2.5 + 0.8 * wob(0, v) + 0.5 * sin(q)), mouth = 1 - ease(e / 5), y = (1.35 + 0.5 * mouth + r * (1 - 0.8 * mouth)) * cos(q), z = 0.9 + (0.42 + 0.42 * mouth + r * (1 - 0.8 * mouth)) * sin(q); return [sin(a) * (ax + z), y, cos(a) * (bz + z)]; });
  return leaf(S, { step: 0.17, t: 0.1, name: "back", shift: [30, 0] });
}
MAKE.headband = {
  done() { return { parts: rest([...bands("headband"), backCasing()]), view: { yaw: 6, pitch: 26, fov: 16, fill: 0.8 } }; },
};
// ---- scarf ------------------------------------------------------------------------------------------------
/** An end of the scarf or the belt: v0 cm of it goes up into the knot. */
export const end = (name, o) => tube(shape(name), { T: 0.3, flat: 5, step: 0.4, across: 32, name, ...o });
/** Both ends and the knot, the knot's middle at the origin. */
function scarfKnot() {
  const f = moved([end("scarf-front")], ([x, y, z]) => [x + 0.5, y - 0.3, z - 0.3]), b = moved([end("scarf-back", { shift: [22, 60] })], ([x, y, z]) => [x - 0.5, y - 0.2, z - 0.2]);
  return [...f, ...b, over([0, 0.1, 0.6], 3.8, 2, 2.25, { tilt: 0.62, seed: 5, shift: [2, 44] })];
}
MAKE.scarf = {
  done() {
    // laid down as it comes off the neck: the loop, the loose knot and the two ends
    const parts = scarfKnot(), path = line([[-0.7, -0.6, 1.4], [-1.6, 2.4, 1.6], [-5, 8.5, 1.4], [-7.4, 15.5, 1.35], [-5.6, 22.2, 1.35], [0.4, 24.9, 1.4], [6.2, 21.8, 1.35], [7.6, 14.8, 1.35], [4.8, 8, 1.4], [1.5, 2.4, 1.6], [0.7, -0.6, 1.4]], 0.5), F = K.frames(path, [0, 0, 1]), len = path.reduce((s, p, i) => s + (i ? dist(p, path[i - 1]) : 0), 0), n = path.length, wob = waves(21, 12);
    // drawn together lengthways into soft folds, wider half way round
    const row = K.perRow((v) => { const i = clamp((v / len) * (n - 1), 0, n - 1.001), j = floor(i), q = i - j, m = sin(PI * clamp(v / len)) ** 0.8, wide = mix(3, 6.2, m) * (1 + 0.08 * wob(3, v * 0.5)); return { p: path[j].map((x, d) => mix(x, path[j + 1][d], q)), side: unit(F[j][1].map((x, d) => mix(x, F[j + 1][1][d], q))), up: unit(F[j][2].map((x, d) => mix(x, F[j + 1][2][d], q))), wide, fold: K.gathered(10, wide, (t) => cos(t * TAU * 2.5 + 0.8 * wob(3 * t, v)) + 0.25 * wob(t * 8, v * 0.6)) }; });
    const S = formula(10, len, (u, v) => { const { p, side, up, wide, fold } = row(v), [t, out] = fold(u); return add(add(p, side, -t * wide), up, out); });
    parts.push(tube(S, { T: 0.3, flat: 5, step: 0.35, across: 36, name: "loop", shift: [0, 26] }));
    return { parts, view: { yaw: 0, pitch: 0, roll: -36, fov: 16, fill: 0.93, wall: true } };
  },
};
// ---- tie belt ---------------------------------------------------------------------------------------------
MAKE.sash = {
  done() {
    // rolled up loosely and stood on its edge, the last of it falling flat
    const W = 4, L = 145, r0 = 1.5, wob = waves(4, 30), pts = []; let a = 0, s = 0; const step = 0.6; let r = r0;
    for (; s < L - 26; s += step) { pts.push([r * cos(a), r * sin(a)]); a += step / r; r = r0 + (0.92 + 0.16 * sin(a * 0.6)) * (a / TAU) + 0.12 * wob(s, 0); }
    const dir = [-sin(a), cos(a)]; let p = pts[pts.length - 1], th = Math.atan2(dir[1], dir[0]); for (; s <= L; s += step) { th += 0.028 * cos((L - s) / 9); p = [p[0] + step * cos(th), p[1] + step * sin(th)]; pts.push(p); }
    const n = pts.length, at = (v) => { const i = clamp((v / L) * (n - 1), 0, n - 1.001), j = floor(i); return [mix(pts[j][0], pts[j + 1][0], i - j), mix(pts[j][1], pts[j + 1][1], i - j)]; };
    const S = formula(W, L, (u, v) => { const [x, y] = at(v), q = at(min(L, v + 0.6)), o = at(max(0, v - 0.6)), l = hypot(q[0] - o[0], q[1] - o[1]) || 1, nx = -(q[1] - o[1]) / l, ny = (q[0] - o[0]) / l, down = ease((v - (L - 22)) / 15) * (PI / 2 - 0.05), t = W - u, lean = 0.05 * wob(v * 2, 9); return [x + nx * -t * (sin(down) + lean), 0.17 + t * cos(down), y + ny * -t * (sin(down) + lean)]; });
    const belt = tube(S, { T: 0.28, flat: 5, step: 0.4, across: 20, ends: [1.6, 1.6], name: "belt" }), thread = [1, -1].flatMap((side) => [0.4, W - 0.4].map((u) => sewn(S, [[u, 2], [u, L - 2]], { off: 0.125, side, fine: 0.8 }))); return { parts: rest([belt, ...thread]), view: { yaw: 24, pitch: 38, fov: 16, fill: 0.82 }, cell: 0.35 };
  },
};
// ---- pocket square ----------------------------------------------------------------------------------------
MAKE["pocket-square"] = {
  done() {
    // folded in four: over the middle one way, then the other; the layers are not quite even, as real ones are not
    const W = 30, H = W / 2, wob = waves(9, 13), fine = waves(14, 6), turn = (s, f, r) => { const arc = PI * r, a = f - arc / 2, b = f + arc / 2; if (s <= a) return [s, 0]; if (s >= b) return [a - (s - b), PI]; const q = (s - a) / r; return [a + r * sin(q), q]; };
    const S = formula(W, W, (u, v) => {
      const [x, t1] = turn(u, H + 0.3, 0.13), low = 0.13 * (1 - cos(t1)), r2 = 0.55 - low, [z, t2] = turn(v, H - 0.25, max(0.12, r2)), top = 0.55 - (0.55 - low) * cos(t2);
      const lift = Math.exp(-(x ** 2 + z ** 2) / 30) * (1.7 * ease(t2 / PI) + 0.8 * ease(t2 / PI) * (1 - ease(t1 / PI))); return [x - H / 2 + 0.05 * fine(u, v), 0.12 + top + 0.13 * (1 + wob(x, z)) + 1.3 * lift, z - H / 2];
    });
    const hem = (u, v) => (min(u, v, W - u, W - v) < 0.75 ? 0.05 : 0), parts = [leaf(S, { step: 0.25, t: 0.1, lift: hem, name: "square" })], q = 0.62;
    for (const side of [1, -1]) parts.push(sewn(S, [[q, q], [W - q, q], [W - q, W - q], [q, W - q], [q, q]], { off: side > 0 ? 0.1 : 0.05, side, len: 0.26 }));
    return { parts: rest(parts), view: { yaw: -32, pitch: 50, fov: 16, fill: 0.8 }, cell: 0.35 };
  },
};

// ---- 2. sew: half made, laid on the table, the wrong side out where it is sewn wrong side out ------------------
const { fold, halfTurn, rolled, unturned } = K, TACK = { mat: "tack", len: 0.42, gap: 0.2, r: 0.045 };
/** Stitches on the side of a cloth that is seen here: its wrong side. */
const tacked = (S, path, o = {}) => sewn(S, path, { off: 0.1, side: -1, ...TACK, ...o });
/** A dressmaker's pin lying on the cloth: from its head at p, the way of d. */
const pin = (p, d) => [turned(p, d, [[0.1, 0.002], [0.1, 0.03], [3.1, 0.03], [3.4, 0.002]], { mat: "steel", name: "pin", sides: 8 }), turned(add(p, d, -0.16), d, [[-0.17, 0.02], [-0.12, 0.12], [0, 0.17], [0.12, 0.12], [0.17, 0.02]], { mat: "pearl", name: "pin head", sides: 14 })];
const table = { fov: 16, fill: 0.88 }, ripple = (seed, size = 14, by = 0.05) => { const w = waves(seed, size); return (x, z) => by * (1 + w(x, z)); };
/** A cloth W x L folded across so its right sides meet, the fold towards us; gap: how far the layers lie apart. fn: more to do to a point of the upper layer. */
function foldedUp(W, L, { seed = 3, gap = 0.34, fn = null } = {}) {
  const lie = ripple(seed), half = L / 2, q = half / 2, P = fold([[-q, 0.1], [q, 0.1], ...halfTurn(q, 0.1, gap / 2), [-q, 0.1 + gap]]);
  return formula(W, L, (u, v) => { const [z, y] = P(v), x = W / 2 - u, p = [x, y + lie(x, z), z]; return fn && v > half + 1 ? fn(p, u, v) : p; });
}
MAKE.tote.sew = () => {
  // folded at the base, one side sewn, the other pinned, its corner turned back to show the right side; one strap folded in four, one on the way
  const S = foldedUp(40, 90, { seed: 5, fn: (p) => rolled(p, [-12, -14.5], [-0.72, -0.69], 1.5) }), lie = ripple(8), parts = [leaf(S, { step: 0.55, t: 0.1, name: "body" }), tacked(S, [[1, 47], [1, 89]])];
  for (const v of [51, 60]) { const q = S.at(38.2, v); parts.push(...pin(add(q, [-0.9, 0.24, 0]), [1, 0, 0])); }
  // the edges turned to the middle, then in half: flat at one end, folded at the other
  const strap = (x0, k, name) => { const at = formula(8, 60, (u, v) => { const t = k(v), c = u - 4, s = Math.sign(c), a = PI * 0.97 * t, e = max(0, abs(c) - 2), x = s * (min(abs(c), 2) + e * cos(a)), y = 0.1 + e * sin(a) + (t > 0.9 ? 0.12 * min(1, e) : 0); return [x0 - x, y + lie(x, v), v - 34]; }); return leaf(at, { step: 0.4, t: 0.1, name }); };
  const done = formula(2, 60, (u, v) => [-31.5 - u, 0.26 + lie(u, v), v - 34]); parts.push(strap(-26, (v) => ease((v - 8) / 34), "strap"), tube(done, { T: 0.4, flat: 6, step: 0.5, across: 14, name: "strap" }), ...[0.28, 1.72].map((u) => sewn(done, [[u, 0.6], [u, 59.4]], { off: 0.18 })));
  return { parts: rest(parts), view: { yaw: 0, pitch: 64, ...table } };
};
MAKE["fruit-bag"].sew = () => {
  // both sides sewn, the channel turned down and sewn half way, the cord on its way through
  const lie = ripple(4), up = (x) => ease((2 - x) / 9), P = fold([[-34.4, 0.1], [0, 0.1], ...halfTurn(0, 0.1, 0.17), [-32.6, 0.44]]), S = formula(30, 70, (u, v) => {
    const x = 15 - u, base = 67.35; if (v <= base) { const [z, y] = P(v); return [x, y + lie(x, z), z + 17]; }
    const [z, y] = P(base), r = 0.4, a = min(PI * mix(0.99, 0.52, up(x)), (v - base) / r), e = max(0, v - base - a * r); return [x, y + lie(x, z) + r * (1 - cos(a)) + e * sin(a) + 0.04, z + 17 - r * sin(a) - e * cos(a)]; });
  const parts = [leaf(S, { step: 0.32, t: 0.1, name: "body" }), ...[1, 29].map((u) => tacked(S, [[u, 35.8], [u, 66.6]])), sewn(S, [[14.5 - 14, 69.6], [12.6, 69.6]], { off: 0.12, ...TACK })];
  const [, h, z] = S.at(1, 67.35), y = h + 0.41, c = line([[-13, y, z + 0.6], [-9, y, z + 0.7], [2, y, z + 0.7], [14, y, z + 0.7], [16.2, 0.5, z + 1.2], [19.5, 0.26, z + 4], [20.5, 0.26, z + 9], [18.4, 0.26, z + 13], [20.6, 0.26, z + 18]], 0.3); parts.push(cord(c, 0.22));
  // (the leading end comes out where the channel is still open, a safety pin through it)
  const e = [-13.6, y + 0.12, z + 0.5], ring = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * TAU, s = Math.sign(cos(a)) * abs(cos(a)) ** 0.35; return add(e, [-1.6 + 1.7 * s, 0.05 * sin(a), 0.32 * Math.sign(sin(a)) * abs(sin(a)) ** 0.5]); }); parts.push(cord(ring, 0.05, { strands: 0, loop: true, sides: 8, mat: "steel", name: "safety pin" }));
  return { parts: rest(parts), view: { yaw: 0, pitch: 60, ...table } };
};
/** A strip folded lengthways, right sides together, lying from left to right: W wide before it is folded, L cm of it shown. */
function foldedLong(W, L, { seed = 6, x0 = -L / 2, fn = null } = {}) { const lie = ripple(seed, 12), h = W / 2, P = fold([[-h / 2, 0.1], [h / 2, 0.1], ...halfTurn(h / 2, 0.1, 0.15), [-h / 2, 0.4]]); return formula(W, L, (u, v) => { const [z, y] = P(u), p = [x0 + v, y + lie(v, z), z]; return fn && u > h + 1 ? fn(p, u, v) : p; }); }
MAKE.sash.sew = () => {
  // sewn along its edge and turned half way: the finished belt comes out of the wrong side
  const lie = ripple(9, 15), bend = (x) => 0.006 * x * x, W = formula(5, 46, (u, v) => { const x = v - 48; return [x, 0.42 + lie(x, u), u - 2.5 + bend(x)]; }), mouth = (v) => 1 + 1.1 * ease((v - 41) / 5), sleeve = unturned(tube(W, { T: 0.5, flat: 4, step: 0.25, across: 26, puff: mouth, shut: false, name: "belt, wrong side" }));
  const B = formula(4, 22, (u, v) => { const x = v - 3.6; return [x, 0.42 - 0.2 * ease((x - 1) / 6) + lie(x, u), u - 2 + bend(x)]; }), belt = tube(B, { T: 0.3, flat: 5, step: 0.3, across: 24, ends: [0, 1.6], name: "belt", shift: [0, 90] });
  return { parts: rest([sleeve, tacked(W, [[0.6, 1], [0.6, 45]], { side: 1, off: 0.24 }), belt]), view: { yaw: 0, pitch: 56, roll: -30, fov: 16, span: 34, aim: [1.5, 0, 0.6] } };
};
MAKE.scarf.sew = () => {
  // wrong side up: one end and one long side turned twice, narrow, and sewn; the other long side turned half way and pinned
  const W = 12, L = 46, lie = ripple(9, 17), turn2 = (d) => (d >= 1 ? [d, 0] : d >= 0.5 ? [2 - d, 0.13] : [1 + d * 0.96, 0.24]);
  const S = formula(W, L, (u, v) => { const [a, h1] = u < 1 ? turn2(u) : u > W - 1 && v < 27 ? turn2(W - u).map((q, i) => (i ? q : W - q)) : [u, 0], [b, h2] = v < 1 ? turn2(v) : [v, 0]; return [a - W / 2, 0.1 + h1 + h2 + lie(a, b), b - 15]; }), Q = formula(W, L, (u, v) => [u - W / 2, 0.1 + lie(u, v), v - 15]);
  const parts = [leaf(S, { step: 0.2, t: 0.08, name: "scarf" }), tacked(Q, [[1.6, 1.6], [1.6, L - 1]], { off: 0.42 }), tacked(Q, [[1.6, 1.6], [W - 1.6, 1.6]], { off: 0.42 }), tacked(Q, [[W - 1.6, 1.6], [W - 1.6, 14]], { off: 0.42 })];
  for (const z of [18, 23.5]) parts.push(...pin([W / 2 - 2.9, 0.5 + lie(W - 1.5, z), z - 15], [1, 0.1, 0.1]));
  parts.push(fray(S, [[W, 28], [W, L]], { seed: 4, len: 0.35, every: 0.14 }));
  return { parts: rest(parts), view: { yaw: -58, pitch: 58, roll: 0, fov: 16, span: 33, aim: [0, 0, 0] } };
};
MAKE["pocket-square"].sew = () => {
  // wrong side up: two hems turned twice and sewn, the third turned once and pinned, the last still raw
  const W = 32, lie = ripple(7), turn2 = (d) => { const e = d; if (e >= 2) return [e, 0]; if (e >= 1) return [2 + (2 - e) - 0.0, 0.17]; return [2 + e * 0.98, 0.3]; }, turn1 = (d) => { const a = 1.9, r = 0.35; if (d >= a) return [d, 0]; const s = (a - d) / r, q = min(s, PI * 0.72); return [a - r * sin(q) - (s - q) * r * cos(q), r * (1 - cos(q)) + (s - q) * r * sin(q)]; };
  const S = formula(W, W, (u, v) => { const [a, h1] = u < 2 ? turn2(u) : [u, 0], [b, h2] = v < 2 ? turn2(v) : v > W - 2 ? turn1(W - v).map((q, i) => (i ? q : W - q)) : [v, 0]; return [a - W / 2, 0.1 + h1 + h2 + lie(a, b), b - W / 2]; }), Q = formula(W - 4, W - 4, (u, v) => { const x = u + 2 - W / 2, z = v + 2 - W / 2; return [x, 0.1 + lie(u + 2, v + 2), z]; }), parts = [leaf(S, { step: 0.25, t: 0.1, name: "square" })], y = 0.52;
  parts.push(tacked(Q, [[0.75, 0.75], [0.75, W - 5]], { off: y }), tacked(Q, [[0.75, 0.75], [W - 5, 0.75]], { off: y })); for (const x of [-7, 4]) parts.push(...pin([x, 0.62 + lie(x, 30), W / 2 - 4.6], [0, 0.1, 1]));
  parts.push(fray(S, [[W, 1], [W, W - 2.2]], { seed: 4, len: 0.4, every: 0.14 })); return { parts: rest(parts), view: { yaw: -24, pitch: 56, ...table } };
};
MAKE.headband.sew = () => ({ parts: rest(bands("headband-loose")), view: { yaw: 10, pitch: 40, ...table } });
MAKE.purse.sew = () => {
  // the two sides, right side up, joined by the zip; it is half open, so the purse can be turned when the other sides are sewn
  const lie = ripple(5), W = 16, H = 17, part_ = (t) => 0.75 + 0.75 * sin(PI * clamp(t / 0.52)) ** 0.8 * (t < 0.52 ? 1 : 0), side = (s) => formula(W, H + 0.8, (u, v) => { const x = s * (W / 2 - u), t = clamp((x + 7) / 14), e = part_(t) * ease((H + 0.8 - v) / 5), r = 0.13, d = v - 0.8; if (d < 0) return [x, 0.12 + lie(x, 0) - min(0.12, -d * 0.4), s * (e - d * 0.9)]; return [x, 0.16 + lie(x, s * d) + r * 0.5 * Math.exp(-d * 3), s * (d + e)]; });
  const N = side(1), F = side(-1), parts = [leaf(N, { from: [0, 0.8], step: 0.25, t: 0.12, name: "side" }), leaf(F, { from: [0, 0.8], step: 0.25, t: 0.12, name: "side", shift: [18, 0] })]; for (const S of [N, F]) parts.push(sewn(S, [[0.6, 1.25], [W - 0.6, 1.25]], { off: 0.1, len: 0.26 }));
  const edge = (S, s) => (t) => { const x = mix(-7, 7, t); return add(S.at(W / 2 - s * x, 0.8), [0, -0.02, 0]); }; parts.push(...zip(edge(F, -1), edge(N, 1), () => [0, 1, 0], 14, { open: 0.5 })); return { parts: rest(parts), view: { yaw: 22, pitch: 56, ...table } };
};
MAKE.bow.sew = () => {
  // the tube with both ends folded to the middle, tacked there, and the strip that goes round it
  const L = 34, W = 6.6, r = 0.55, half = (L - 2 * PI * r) / 4, lie = ripple(3, 9, 0.04), P = fold([[0.12, 0.2 + 2 * r], [half, 0.2 + 2 * r], ...halfTurn(half, 0.2, r).reverse(), [-half, 0.2], ...halfTurn(-half, 0.2, r, -1), [-0.12, 0.2 + 2 * r]]), S = formula(W, L, (u, v) => { const [x, y] = P(v), z = u - W / 2, sink = Math.exp(-((x / 2.4) ** 2)); return [x, 0.2 + (y - 0.2) * (1 - 0.5 * sink) + lie(x, z), z * (1 + 0)]; });
  const K2 = formula(2.4, 8, (u, v) => [u - 1.2 + 0.25 * sin(v * 0.35), 0.2 + lie(u, v + 5), v + 5.6]), parts = [tube(rightSide(S), { T: 0.3, flat: 4.5, step: 0.25, across: 32, name: "bow" }), tube(rightSide(K2), { T: 0.3, flat: 5, step: 0.25, across: 20, name: "knot strip", shift: [40, 6] })];
  parts.push(...[-0.62, 0.62].map((x) => stitches(...[...Array(24)].reduce(([p, n], _, i) => { const z = mix(-2.9, 2.9, i / 23), v = x > 0 ? x - 0.12 : L + x + 0.12, q = S.at(z + W / 2, v); p.push([q[0], q[1] + 0.17, q[2]]); n.push([0, 1, 0]); return [p, n]; }, [[], []]), TACK))); return { parts: rest(parts), view: { yaw: 24, pitch: 46, ...table } };
};
MAKE.scrunchie.sew = () => {
  // the tube, half of it already pushed together on the elastic
  const R = 11, A0 = -1.32, A1 = 1.32, wob = waves(12, 3), fine = waves(5, 1.4), L = 24, gather = (v) => ease((v - 9.5) / 5), S = formula(8, L, (u, v) => { const g = gather(v), a = mix(A0, A1, v / L), q = -(u / 8) * TAU, e = min(v, L - v), shutIn = ease(e / 1.2), ruche = g * (0.34 * sin(v * 4.2 + 0.9 * wob(0, v) + 0.5 * sin(q)) + 0.16 * fine(2 * sin(q), v)), w = mix(1.9, 1.25, g) + ruche, h = mix(0.17, 0.95, g) + ruche * 0.8, y = mix(0.2, 1.05, g) + h * sin(q) * mix(0.75, 1, shutIn), c = Math.sign(cos(q)) * abs(cos(q)) ** mix(0.45, 1, g), r = R + w * c * mix(0.96, 1, shutIn); return [r * sin(a), max(0.05, y), 6 - r * cos(a)]; });
  const parts = [leaf(rightSide(S), { step: 0.17, t: 0.1, name: "tube" })], strip = (a, b, seed) => { const wv = waves(seed, 9), len = abs(b - a) * R; return leaf(formula(1, len, (u, v) => { const t = mix(a, b, v / len), r = R + (0.5 - u) * Math.sign(b - a) + 0.5 * wv(0, v); return [r * sin(t), 0.12 + Math.exp(-(v ** 2) / 5) * (a > 0 ? 0.75 : 0.08), 6 - r * cos(t)]; }), { step: 0.25, t: 0.1, mat: "elastic", name: "elastic" }); };
  parts.push(strip(A1 - 0.1, A1 + 0.72, 3), strip(A0 + 0.1, A0 - 0.6, 8)); return { parts: rest(parts), view: { yaw: 0, pitch: 52, ...table } };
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
