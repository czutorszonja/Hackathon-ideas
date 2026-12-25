// How each accessory is put together for the cloth solver (cloth-sim.mjs): the same folds, seams and gathers a sewist makes.
import { Cloth } from "./cloth-sim.mjs";
import { dice } from "../../studio/js/accessory-kit.js";
const { PI, cos, sin, max, min, abs, hypot, sqrt, exp } = Math, TAU = 2 * PI, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { const v = clamp(t); return v * v * (3 - 2 * v); };
const grid = (c, s) => ({ nu: s.nu, nv: s.nv, w: s.w, h: s.h, P: c.points(s) });
/** A ring of cloth along v: its last row is its first. */
const ring = (c, s) => ({ nu: s.nu, nv: s.nv - 1, w: s.w, h: s.h, loop: "v", P: c.points(s).slice(0, 3 * s.nu * (s.nv - 1)) });

/**
 * A hanging end: W wide, L long, gathered at the top into `folds` folds `top` cm wide, falling at `lean` (cm sideways per cm down) in
 * front of z = 0. It opens out as it falls and keeps some of its folds.
 */
function fall(W, L, { top, folds, lean = 0, nu, nv, z0 = 0.9, thick = 0.4, seconds = 1.6, bend = 0.12, deep = 1, turn = 0, seed = 1 }) {
  const c = new Cloth(); c.thick = thick; const k = top / W, amp = sqrt(1 - k * k) * (W / folds / 2) * 0.96 * deep, tri = (t) => 2 * abs(2 * (t - Math.floor(t + 0.5))) - 1, a = Math.atan(lean), rnd = dice(seed), off = rnd();
  const s = c.sheet(nu, nv, W, L, (u, v) => { const t = u / W - 0.5, open = 1 + 0.5 * (v / L), x = t * top * open, z = z0 + amp * (1 + tri(t * folds + off)) / 2 * (1 - 0.12 * (v / L)), tw = turn * (v / L), X = x * cos(tw) - (z - z0) * sin(tw) * 0.5; return [X * cos(a) + v * sin(a), -v * cos(a) + X * sin(a), max(0.2, z + x * sin(tw))]; }, { bend });
  c.freeze(); for (let j = 0; j < 2; j++) for (let i = 0; i < nu; i++) c.pin(s.id[j * nu + i]);
  c.run(seconds, { gravity: 300, damp: 3.5, steps: 240, iters: 4, push: (p) => { if (p[2] < 0.2) { p[2] = 0.2; return 0.15; } return -1; } });
  return grid(c, s);
}

export const RECIPES = {
  /** Hair bow: the pressed tube (6.6 cm wide, 34 round), its ends met at the back, pulled in at the middle. */
  bow() {
    const W = 6.6, L = 34, nu = 16, nv = 81, c = new Cloth(); c.thick = 0.36;
    // laid flat: two layers with a round turn at each end
    const r = 0.5, flat = (L - TAU * r) / 4, lie = (v) => { let a = ((v % L) + L) % L, m = 1; if (a > L / 2) { a = L - a; m = -1; } if (a < flat) return [m * a, r]; if (a < flat + PI * r) { const q = (a - flat) / r; return [m * (flat + r * sin(q)), r * cos(q)]; } return [m * (L / 2 - a), -r]; };
    const s = c.sheet(nu, nv, W, L, (u, v) => { const [x, z] = lie(v); return [x, W / 2 - u, z]; }, { join: (i, j, id) => (j === nv - 1 ? id[i] : -1), bend: 0.35 });
    c.freeze(); const n = nv - 1, start = c.p.slice(), held = [];
    // three soft pleats, front and back, held while the loops fill out
    const target = (i, back) => { const t = i / (nu - 1) - 0.5, z = 0.24 * cos(t * TAU * 3); return [-t * 2.1, (back ? -0.3 : 0.3) + z * 0.8]; };
    for (const [j, back] of [[0, false], [n / 2, true]]) for (let d = -1; d <= 1; d++) for (let i = 0; i < nu; i++) { const k = s.id[((j + d + n) % n) * nu + i]; held.push([k, i, back, d]); c.pin(k); }
    const T = Cloth.tris(s), each = (cl, t) => { const e = ease(t / 0.7); for (const [k, i, back, d] of held) { const [y, z] = target(i, back); cl.p[3 * k] = mix(start[3 * k], (back ? -1 : 1) * d * 0.38, e); cl.p[3 * k + 1] = mix(start[3 * k + 1], y, e); cl.p[3 * k + 2] = mix(start[3 * k + 2], z, e); } };
    c.run(2.2, { each, air: { tris: T, p: 34 }, damp: 4, steps: 220 }); c.run(1.5, { air: { tris: T, p: 26 }, damp: 5, steps: 220 });
    return { bow: ring(c, s) };
  },
  /** Scrunchie: a tube 8.6 cm round and 48 long, drawn up on its elastic to 12 cm across. */
  scrunchie() {
    const W = 8.6, L = 48, nu = 19, nv = 107, c = new Cloth(); c.thick = 0.4; const r = W / TAU, rnd = dice(7);
    const bump = Array.from({ length: 9 }, () => [2 + Math.floor(rnd() * 17), rnd() * TAU, rnd()]), un = (a) => bump.reduce((t, [k, p, m]) => t + m * sin(k * a + p), 0) * 0.05, R0 = L / TAU;
    const s = c.sheet(nu, nv, W, L, (u, v) => { const a = (v / L) * TAU, b = (u / W) * TAU, q = r * (1 + un(a)), R = R0 - q * cos(b); return [R * cos(a), q * sin(b) + 0.25 * un(a * 1.7 + 1), R * sin(a)]; }, { join: (i, j, id) => (i === nu - 1 ? id[j * nu] ?? -1 : j === nv - 1 ? id[i] : -1), bend: 0.1 });
    // (the last corner closes both ways)
    c.freeze(); const T = Cloth.tris(s), n = nv - 1, inner = []; let slip = 0; for (let j = 0; j < n; j++) { inner.push([s.id[j * nu], 0]); slip += 0.35 + rnd(); } let run = 0; const rnd2 = dice(7); for (let j = 0; j < n; j++) { inner[j][1] = (run / n) * TAU; run += 1; } void rnd2; void slip;
    for (const [k] of inner) c.pin(k);
    c.run(4, { air: { tris: T, p: 16 }, damp: 5, steps: 200, vmax: 30, each: (cl, t) => { const R = mix(R0 - r, 3.15, ease(t / 0.75)); for (const [k, a] of inner) { cl.p[3 * k] = R * cos(a); cl.p[3 * k + 1] = 0; cl.p[3 * k + 2] = R * sin(a); } } });
    const P = c.points(s), Q = new Float64Array(3 * (nu - 1) * n); for (let j = 0; j < n; j++) for (let i = 0; i < nu - 1; i++) for (let o = 0; o < 3; o++) Q[3 * (j * (nu - 1) + i) + o] = P[3 * (j * nu + i) + o];
    return { scrunchie: { nu: nu - 1, nv: n, w: W, h: L, loop: "uv", P: Q } };
  },
  /** Zip purse: two sides sewn round three edges, the zip between the tops, filled a little. */
  purse() {
    const W = 14, H = 16.4, nu = 29, nv = 34, c = new Cloth(); c.thick = 0.3;
    const side = (sg, first) => c.sheet(nu, nv, W, H, (u, v) => [sg * (u - W / 2), 0.9 + sg * (0.3 + 0.15 * sin((u / W) * PI) * sin((v / H) * PI)), H / 2 - v], { join: first ? (i, j) => (i === 0 ? first.id[j * nu + nu - 1] : i === nu - 1 ? first.id[j * nu] : j === nv - 1 ? first.id[j * nu + nu - 1 - i] : -1) : null, bend: 0.3 });
    const a = side(1, null), b = side(-1, a), gap = 1.15; for (let i = 0; i < nu; i++) { const p = a.id[i], q = b.id[nu - 1 - i]; if (p !== q) c.link(p, q, gap, 1); if (i + 1 < nu) { const q2 = b.id[nu - 2 - i]; if (p !== q2) c.link(p, q2, hypot(gap, a.du), 0.6); } if (i + 2 < nu) { for (const d of [2, 5, 11]) if (i + d < nu) { c.link(a.id[i], a.id[i + d], d * a.du, 0.9); c.link(b.id[i], b.id[i + d], d * b.du, 0.9); } } }
    c.freeze(); const T = [...Cloth.tris(a), ...Cloth.tris(b)]; for (let i = 0; i + 1 < nu; i++) { const p = a.id[i], p2 = a.id[i + 1], q = b.id[nu - 1 - i], q2 = b.id[nu - 2 - i]; T.push(p, q, p2, p2, q, q2); }
    c.run(3, { gravity: 40, push: (p) => (p[1] < 0.1 ? ((p[1] = 0.1), 0.2) : -1), air: { tris: T, p: 70, ramp: 0.4 }, damp: 4, steps: 220, iters: 3 });
    return { "purse-front": grid(c, a), "purse-back": grid(c, b) };
  },
  /** Tote: 37 wide and 42 high with a boxed base 4 deep, hung by its two straps on a peg against the wall. */
  tote() {
    const W = 37, L = 84, nu = 36, nv = 81, m = 40, c = new Cloth(); c.thick = 0.5; const du = W / (nu - 1), dv = L / (nv - 1);
    // the base corners are boxed: a square of cloth at each is folded away and its two edges sewn together
    const K = 2, gone = (i, j) => { const e = min(i, nu - 1 - i), r = abs(j - m); return e < K && r < K; };
    const s = c.sheet(nu, nv, W, L, (u, v) => { const back = v > L / 2, q = back ? L - v : v, e = min(u, W - u); return [W / 2 - u, 60 - q, (back ? -1 : 1) * (0.25 + 1.75 * ease(q / (L / 2)) * ease(e / 3)) + 2.6]; }, { bend: 0.22, skip: gone, join: (i, j, id) => {
      const e = min(i, nu - 1 - i), left = i < nu / 2, at = (x, y) => id[y * nu + (left ? x : nu - 1 - x)]; if (j > m && e === 0 && j >= m + K) return at(0, 2 * m - j); // the side seam
      return -1; } });
    for (const left of [true, false]) for (const sg of [-1, 1]) for (let t = 0; t <= K; t++) { const at = (x, y) => s.id[y * nu + (left ? x : nu - 1 - x)], a = at(t, m + sg * K), b = at(K, m + sg * t); if (a !== b && a >= 0 && b >= 0) c.link(a, b, 0.02, 1); }
    // the hem is three layers: it keeps its line
    for (const [a, b] of [[0, 2], [nv - 3, nv - 1]]) for (let j = a; j <= b; j++) for (let i = 0; i + 4 < nu; i++) c.link(s.id[j * nu + i], s.id[j * nu + i + 4], 4 * du, 0.5);
    const straps = [], hold = [0.29, 0.71].map((t) => Math.round(t * (nu - 1))), SL = 56, sn = 57, tuck = 3, peg = [0, 82.5, 2.6], pr = 1.15;
    for (const [side, z] of [[0, 1.25], [1, -1.25]]) {
      const x0 = W / 2 - hold[0] * du, st = c.sheet(3, sn, 2, SL, (u, v) => { const t = v / SL, a = (t - 0.5) * PI, x = -x0 * sin(a) * -1 * -1, up = 57.5 + (peg[1] + pr + 1.2 - 57.5) * (1 - abs(2 * t - 1) ** 1.35); return [x0 * (1 - 2 * t) * (1 - 0.0 * a) + (u - 1) * (t < 0.5 ? 1 : 1) * 0 + (u - 1) * 0.95 * (1 - (1 - abs(2 * t - 1)) ** 6), up, 2.6 + z + (u - 1) * ((1 - abs(2 * t - 1)) ** 6) + 0 * x]; }, { bend: 0.4 });
      straps.push([st, z]);
      const row = side ? (k) => nv - 1 - k : (k) => k;
      for (let k = 0; k < tuck; k++) for (const end of [0, 1]) for (let i = 0; i < 3; i++) { const a = st.id[(end ? sn - 1 - (tuck - 1 - k) : tuck - 1 - k) * 3 + i], b = s.id[row(k) * nu + hold[end] - 1 + i]; if (a >= 0 && b >= 0) c.link(a, b, 0.25, 1); }
    }
    c.freeze(); const T = Cloth.tris(s), half = (sn - 1) / 2; c.ropes = [];
    for (const [st, z] of straps) for (let j = 0; j < sn; j++) for (let i = 0; i < 3; i++) { const k = st.id[j * 3 + i], d = abs(j - half), a = min(d / 1.6, PI / 2), zz = 2.6 + z + (i - 1) * 0.95; if (d <= 2) { c.set(k, [peg[0] - Math.sign(j - half) * (pr + 0.3) * sin(a), peg[1] + (pr + 0.3) * cos(a), zz]); c.pin(k); } else c.ropes.push([k, peg[0], peg[1], zz, d + 0.6]); }
    for (const [side, st] of [[0, straps[0][0]], [1, straps[1][0]]]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const near = min(abs(i - hold[0]), abs(i - hold[1])), row = side ? nv - 1 - j : j; if (row <= 6 && near <= 1 && s.id[j * nu + i] >= 0) c.ropes.push([s.id[j * nu + i], peg[0], peg[1], 2.6, half - tuck + 0.8 + row * dv]); void st; }
    const wall = (p) => { let f = -1; const dx = p[0] - peg[0], dy = p[1] - peg[1], d = hypot(dx, dy); if (d < pr + 0.25 && p[2] < 6.4) { const g = (pr + 0.25) / (d || 1e-6); p[0] = peg[0] + dx * g; p[1] = peg[1] + dy * g; f = 0.5; } if (p[2] < 0.35) { p[2] = 0.35; f = max(f, 0.25); } if (p[2] > 5.6 && p[1] > peg[1]) p[2] = 5.6; return f; };
    c.run(4.2, { gravity: 200, push: wall, air: { tris: T, p: 3, ramp: 0.2 }, damp: 3.2, steps: 260, iters: 8 });
    // the folded-away corners lie on their seam
    const P = c.points(s); for (const left of [true, false]) for (let j = m - K + 1; j < m + K; j++) for (let i = 0; i < K; i++) { const x = left ? i : nu - 1 - i, sg = j <= m ? -1 : 1, e = max(i, 0), b = s.id[(m + sg * min(K, e)) * nu + (left ? K : nu - 1 - K)], k = j * nu + x; for (let o = 0; o < 3; o++) P[3 * k + o] = c.p[3 * b + o]; }
    return { tote: { ...grid(c, s), P }, "tote-strap-front": grid(c, straps[0][0]), "tote-strap-back": grid(c, straps[1][0]) };
  },
  /** Drawstring bag, 27 wide and 33 high, full of apples, the cord drawn up. */
  "fruit-bag"() {
    const C = 56, H = 33, n = 80, nv = 48, c = new Cloth(); c.thick = 0.5;
    // all the way round, then the bottom fold closed flat across
    const s = c.sheet(n + 1, nv, C, H + 1.5, (u, v) => { const a = (u / C) * TAU, k = clamp(v / 6), sq = (x, p) => Math.sign(x) * abs(x) ** p; const fx = 13.4 * mix(1, 0.75, clamp((v - 4) / 20)), fz = mix(0.4, 6.4, ease(k)); return [-fx * sq(cos(a), 0.8), 0.3 + v * 0.93, fz * sq(sin(a), 0.9)]; }, { join: (i, j, id) => (i === n ? id[j * (n + 1)] : -1), bend: 0.08 });
    for (let i = 1; i < n / 2; i++) c.link(s.id[i], s.id[n - i], 0.02, 1);
    c.freeze(); const T = Cloth.tris(s), apples = [[-7, 4.3, 0.6, 4.1], [0.4, 4.4, 3.2, 4.2], [7.4, 4.2, 0.2, 4], [0.2, 4.2, -4.4, 4], [-4.1, 10.9, 0.2, 4.1], [4.2, 10.7, 0.3, 4], [0.2, 15.8, 0.2, 3.9]], grow = (t) => ease(t / 0.35);
    let now = 0; const top = nv - 1, rows = 4;
    const push = (p, i) => { let f = -1; for (const [x, y, z, r0] of apples) { const r = (r0 + 0.2) * now, dx = p[0] - x, dy = p[1] - y, dz = p[2] - z, d = hypot(dx, dy, dz); if (d < r) { const g = r / (d || 1e-6); p[0] = x + dx * g; p[1] = y + dy * g; p[2] = z + dz * g; f = 0.3; } } if (p[1] < 0.12) { p[1] = 0.12; f = max(f, 0.12); } return f; };
    const neck = []; for (let j = nv - 1 - rows; j <= top; j++) for (let i = 0; i < n; i++) neck.push([s.id[j * (n + 1) + i], j - (nv - 1 - rows)]);
    const each = (cl, t) => { now = grow(t); const R = mix(11, 1.75, ease((t - 0.12) / 0.6)), Y = mix(31, 24, ease((t - 0.1) / 0.6)); for (const [k, q] of neck) { const x = cl.p[3 * k] - 0.6, z = cl.p[3 * k + 2], d = hypot(x, z), Rq = R * (q === 1 || q === 2 ? 1 : 1.16); if (d > Rq) { cl.p[3 * k] = 0.6 + (x / d) * mix(d, Rq, 0.5); cl.p[3 * k + 2] = (z / d) * mix(d, Rq, 0.5); } cl.p[3 * k + 1] += (Y + q * 0.72 - cl.p[3 * k + 1]) * 0.12; } };
    c.run(3.4, { gravity: 260, push, each, air: { tris: T, p: 22 }, damp: 4, steps: 240, iters: 3 });
    const P = c.points(s), Q = new Float64Array(3 * n * nv); for (let j = 0; j < nv; j++) for (let i = 0; i < n; i++) for (let o = 0; o < 3; o++) Q[3 * (j * n + i) + o] = P[3 * (j * (n + 1) + i) + o];
    // the base, creased by its own seam, is eased along the seam
    for (let k = 0; k < 14; k++) for (let j = 0; j < 7; j++) { const row = Q.slice(3 * j * n, 3 * (j + 1) * n), g = 0.5 * (1 - j / 7); for (let i = 0; i < n; i++) { if (i === 0 || i === n / 2) continue; for (let o = 0; o < 3; o++) Q[3 * (j * n + i) + o] = mix(row[3 * i + o], (row[3 * ((i + 1) % n) + o] + row[3 * ((i + n - 1) % n) + o]) / 2, g); } }
    return { "fruit-bag": { nu: n, nv, w: C, h: s.h, loop: "u", P: Q } };
  },
  /** Knotted headband: two pressed tubes, each folded in half round the other, drawn tight on a head 55 cm round. */
  headband() {
    const W = 5, L = 44, nu = 11, nv = 89, c = new Cloth(); c.thick = 0.54;
    const ax = 7.4, bz = 9.9, N = 720, arc = [0]; for (let i = 1; i <= N; i++) { const a = (i / N) * PI, b = ((i - 1) / N) * PI; arc.push(arc[i - 1] + hypot(ax * (sin(a) - sin(b)), bz * (cos(a) - cos(b)))); } const half = arc[N];
    /** On the head: x cm round from the front (to the wearer's left is +), y up, z off the head. */
    const on = (x, y, z) => { const s = min(abs(x), half); let i = arc.findIndex((q) => q >= s); if (i < 1) i = 1; const a = ((i - 1 + (s - arc[i - 1]) / (arc[i] - arc[i - 1])) / N) * PI, nx = sin(a) / ax, nz = cos(a) / bz, l = hypot(nx, nz); return [Math.sign(x || 1) * (ax * sin(a) + (z * nx) / l), y, bz * cos(a) + (z * nz) / l]; };
    const r = 3.2, reach = 2.9, X0 = (L - PI * r) / 2 + r - reach, straight = (L - PI * r) / 2, bands = [];
    // out along one strand, round the other band and back along the other strand; the loops stand crosswise, like links of a chain
    const mid = (v) => { if (v < straight) return [reach - r - (straight - v), r]; if (v > straight + PI * r) return [reach - r - (v - straight - PI * r), -r]; const a = (v - straight) / r; return [reach - r + r * sin(a), r * cos(a)]; };
    for (const m of [1, -1]) bands.push(c.sheet(nu, nv, W, L, (u, v) => {
      // near the middle each band is gathered in three folds, so it goes through the other
      const [X, q] = mid(v), far = ease((abs(X) - 3) / 9), t = (1 - far) * (PI / 4), f = mix(PI / 4, PI / 2, far), k = mix(0.42, 1, far), w = (u - W / 2) * k, zig = sqrt(1 - k * k) * (W / 6) * (abs((((u / W) * 3) % 1) * 2 - 1) - 0.5) * 2 * 0.95, back = ease((abs(X) - 13) / 6);
      // (which way the band faces: out from the loop at the turn, off the head further along)
      const turn = v < straight ? 0 : v > straight + PI * r ? PI : (v - straight) / r, nx = sin(turn) * zig, nq = cos(turn) * zig, y = q + nq;
      return on(m * (X + nx), y * cos(t) * mix(1, 0.47, far) * mix(1, 0.6, back) - m * w * sin(f) * mix(1, 0.94, back), mix(4.7, 0.62, far) + m * y * sin(t) + m * Math.sign(q) * 0.3 * far + w * cos(f));
    }, { bend: 0.05 }));
    // drawn in where it goes round the other band, so its folds run into the knot
    for (const b of bands) for (let j = 0; j < nv; j++) { const d = abs(j * b.dv - L / 2); if (d < 3.4) { const w = mix(2, 3.4, d / 3.4); c.link(b.id[j * nu], b.id[j * nu + nu - 1], w, 0.6); c.link(b.id[j * nu + 2], b.id[j * nu + nu - 3], w * 0.6, 0.4); } }
    c.freeze(); const ends = []; for (const [b, m] of [[bands[0], 1], [bands[1], -1]]) for (const j of [0, 1, nv - 2, nv - 1]) for (let i = 0; i < nu; i++) { const k = b.id[j * nu + i], v = j < 2 ? j * b.dv : (nv - 1 - j) * b.dv; ends.push([k, m, i / (nu - 1) - 0.5, j < 2 ? 1 : -1, v]); c.pin(k); }
    const loose = { "headband-loose-a": grid(c, bands[0]), "headband-loose-b": grid(c, bands[1]) };
    const start = c.p.slice(), end = ([, m, t, up, v], e) => on(-m * (mix(X0, 19.35, e) - v), up * mix(0.9, 0.25, e) - m * t * mix(4.7, 2.1, e), mix(0.6, 0.85, e) + m * up * 0.26 + 0.2 * e * cos(t * TAU * 2.5));
    const push = (p) => { const k = hypot(p[0] / ax, p[2] / bz), g = 1 + 0.3 / 8.5; if (k < g) { p[0] *= g / k; p[2] *= g / k; return 0.12; } return -1; };
    // the two strands of a side lie edge over edge right up to the knot, so no gap is left beside it
    const pairs = []; bands.forEach((b, k) => { for (let j = 0; j < nv; j++) { const d = L / 2 - j * b.dv; if (d > 2.2 && d < 17) pairs.push([b.id[j * nu + (k ? 1 : nu - 2)], b.id[(nv - 1 - j) * nu + (k ? nu - 2 : 1)]]); } });
    const together = (cl, t) => { const g = 0.16 * ease((t - 0.3) / 0.3); for (const [a, b] of pairs) { const i = 3 * a, k = 3 * b, d = hypot(cl.p[i] - cl.p[k], cl.p[i + 1] - cl.p[k + 1], cl.p[i + 2] - cl.p[k + 2]); if (d > 0.62) for (let o = 0; o < 3; o++) { const q = g * (1 - 0.62 / d) * (cl.p[k + o] - cl.p[i + o]); cl.p[i + o] += q; cl.p[k + o] -= q; } } };
    c.run(7, { push, damp: 5, steps: 260, iters: 3, parts: 3, vmax: 25, hold: 0.15, each: (cl, t) => { together(cl, t); const e = ease(t / 0.7); for (const q of ends) { const g = end(q, e), i = 3 * q[0], b = ease(t / 0.15); for (let o = 0; o < 3; o++) cl.p[i + o] = mix(start[i + o], g[o], b); } } });
    return { ...loose, "headband-a": grid(c, bands[0]), "headband-b": grid(c, bands[1]) };
  },
  /** The two ends of the neck scarf below its knot. */
  scarf() { return { "scarf-front": fall(10, 27, { top: 2.5, folds: 3, lean: 0.16, nu: 20, nv: 52, thick: 0.42, z0: 1.3, seed: 3 }), "scarf-back": fall(10, 24, { top: 2.4, folds: 3, lean: -0.24, nu: 20, nv: 46, thick: 0.42, z0: 0.5, seed: 8 }) }; },
  /** The two ends of the tie belt below its knot: as long as the longest any figure leaves; accessories.js cuts them to length. */
  sash() { return { "sash-front": fall(4, 42, { top: 2, folds: 2, lean: 0.1, nu: 9, nv: 85, thick: 0.4, z0: 1, turn: 0.5, seed: 3 }), "sash-back": fall(4, 42, { top: 2, folds: 2, lean: -0.16, nu: 9, nv: 85, thick: 0.4, z0: 0.5, turn: -0.4, seed: 5 }) }; },
  /** The pocket square held a third of the way in, its corners falling in folds. */
  square() {
    const W = 30, n = 47, c = new Cloth(); c.thick = 0.4; const hold = [13.5, 9];
    // held at one place, the cloth falls round it like a cone: what was above the hand folds over and hangs too
    const s = c.sheet(n, n, W, W, (u, v) => { const dx = u - hold[0], dy = v - hold[1], r = hypot(dx, dy), a = Math.atan2(dx, dy), f = 5, b = a * 0.24, w = 1.15 + 0.9 * cos(a * f + 0.6); return [r * 0.94 * sin(b) * 1.1, -r * 0.93, 0.35 + min(1, r / 5) * w * 0.8 + 0.5 * (abs(a) / PI)]; }, { bend: 0.06 });
    c.freeze(); for (const i of s.id) if (hypot(c.p[3 * i], c.p[3 * i + 1]) < 1.1) c.pin(i);
    c.run(2.2, { gravity: 300, damp: 3.5, steps: 240, iters: 4, push: (p) => { if (p[2] < 0.2) { p[2] = 0.2; return 0.2; } return -1; } });
    return { "square-hung": grid(c, s) };
  },
};
