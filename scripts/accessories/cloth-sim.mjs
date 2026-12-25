// A small cloth solver (position based, many short steps) for the nine accessories: sheets of points a few millimetres
// apart that keep their length, resist bending, lie on what is under them and never pass through themselves.
// settle.mjs sews the pieces with it, once, and keeps the shapes in studio/js/accessory-shapes.js; the site never runs it.

export class Cloth {
  constructor() { this.x = []; this.w = []; this.edges = []; this.sheets = []; this.thick = 0.3; this.time = 0; }
  /** A rectangle of cloth, nu x nv points, w x h cm. place(u, v) -> [x, y, z]. join(i, j) -> a point that is already there, or -1. */
  sheet(nu, nv, w, h, place, { join = null, bend = 0.1, stretch = 1, shear = 0.4, mass = 1, skip = null } = {}) {
    const du = w / (nu - 1), dv = h / (nv - 1), id = new Int32Array(nu * nv).fill(-1);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (skip && skip(i, j)) continue;
      const at = join ? join(i, j, id) : -1;
      if (at >= 0) { id[j * nu + i] = at; continue; }
      id[j * nu + i] = this.w.length; this.x.push(...place(i * du, j * dv)); this.w.push(1 / mass);
    }
    const s = { nu, nv, w, h, du, dv, id }; this.sheets.push(s);
    const seen = new Set(), link = (a, b, l, k) => { if (a < 0 || b < 0 || a === b) return; const q = a < b ? `${a},${b}` : `${b},${a}`; if (seen.has(q)) return; seen.add(q); this.edges.push([a, b, l, k]); };
    const at = (i, j) => (i < 0 || j < 0 || i >= nu || j >= nv ? -1 : id[j * nu + i]);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { link(at(i, j), at(i + 1, j), du, stretch); link(at(i, j), at(i, j + 1), dv, stretch); }
    const dg = Math.hypot(du, dv); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { link(at(i, j), at(i + 1, j + 1), dg, shear); link(at(i, j), at(i - 1, j + 1), dg, shear); }
    if (bend) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { link(at(i, j), at(i + 2, j), 2 * du, bend); link(at(i, j), at(i, j + 2), 2 * dv, bend); }
    return s;
  }
  link(a, b, l, k = 1) { this.edges.push([a, b, l, k]); }
  /** Fix the arrays before the first step. */
  freeze() {
    const n = this.w.length; this.n = n; this.p = Float64Array.from(this.x); this.q = this.p.slice(); this.v = new Float64Array(3 * n); this.im = Float64Array.from(this.w);
    this.ea = Int32Array.from(this.edges, (e) => e[0]); this.eb = Int32Array.from(this.edges, (e) => e[1]); this.el = Float64Array.from(this.edges, (e) => e[2]); this.ek = Float64Array.from(this.edges, (e) => e[3]);
    // the points a cloth's length apart are never pushed apart: near[i] holds those within reach along the cloth
    const adj = Array.from({ length: n }, () => []); for (const [a, b, l] of this.edges) { adj[a].push([b, l]); adj[b].push([a, l]); }
    const reach = this.thick * 1.7; this.near = Array.from({ length: n }, (_, i) => { const d = new Map([[i, 0]]), todo = [i]; while (todo.length) { const c = todo.pop(), dc = d.get(c); for (const [b, l] of adj[c]) { const t = dc + l; if (t <= reach && (!d.has(b) || d.get(b) > t + 1e-9)) { d.set(b, t); todo.push(b); } } } return new Set(d.keys()); });
    return this;
  }
  pin(i) { this.im[i] = 0; }
  free(i, m = 1) { this.im[i] = 1 / m; }
  set(i, p) { this.p[3 * i] = this.q[3 * i] = p[0]; this.p[3 * i + 1] = this.q[3 * i + 1] = p[1]; this.p[3 * i + 2] = this.q[3 * i + 2] = p[2]; }
  get(i) { return [this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]]; }

  /**
   * Let it hang, lie or fill for `seconds`. gravity: cm/s2 down; damp: how fast it comes to rest; push(p, i): moves a point out of
   * whatever it may not enter, in place, returns how much it holds on to it (0 slides, 1 sticks); air: { tris, p }: a cushion of air;
   * each(c, t): called before every step, t from 0 to 1.
   */
  run(seconds, { gravity = 0, damp = 3, push = null, self = true, air = null, each = null, steps = 240, iters = 2, vmax = 60, hold = 0.35, parts = 1 } = {}) {
    const n = this.n, N = Math.round(seconds * steps), dt = 1 / steps, { p, q, v, im } = this, keep = Math.exp(-damp * dt), out = new Float64Array(3);
    for (let s = 0; s < N; s++) {
      if (each) each(this, s / Math.max(1, N - 1), dt);
      if (air) this.blow(air.tris, air.p * (air.ramp ? Math.min(1, (s / N) / air.ramp) : 1) * dt);
      for (let i = 0; i < n; i++) { const k = 3 * i; if (im[i] === 0) { q[k] = p[k]; q[k + 1] = p[k + 1]; q[k + 2] = p[k + 2]; continue; } v[k + 1] -= gravity * dt; let sp = Math.hypot(v[k], v[k + 1], v[k + 2]); const c = sp > vmax ? vmax / sp : 1; for (let o = 0; o < 3; o++) { v[k + o] *= keep * c; q[k + o] = p[k + o]; p[k + o] += v[k + o] * dt; } }
      for (let it = 0; it < iters; it++) this.tie((it + s) & 1);
      if (this.ropes) for (const [i, a, b, c, l] of this.ropes) { if (!im[i]) continue; const k = 3 * i, dx = p[k] - a, dy = p[k + 1] - b, dz = p[k + 2] - c, d = Math.hypot(dx, dy, dz); if (d > l) { const g = l / d; p[k] = a + dx * g; p[k + 1] = b + dy * g; p[k + 2] = c + dz * g; } } // (never further from its peg than the cloth reaches)
      if (self) for (let k = 0; k < parts; k++) { this.part(k ? 0 : hold); if (k + 1 < parts) this.tie(1); }
      if (push) for (let i = 0; i < n; i++) { if (im[i] === 0) continue; const k = 3 * i; out[0] = p[k]; out[1] = p[k + 1]; out[2] = p[k + 2]; const f = push(out, i); if (f === undefined || f < 0) continue; for (let o = 0; o < 3; o++) p[k + o] = out[o] - f * (out[o] - q[k + o]) * (o === 1 ? 0 : 1); }
      for (let k = 0; k < 3 * n; k++) v[k] = (p[k] - q[k]) / dt;
    }
    return this;
  }
  /** Every point keeps its distance from its neighbours along the cloth. */
  tie(back) {
    const { p, im, ea, eb, el, ek } = this, m = ea.length;
    for (let c = 0; c < m; c++) { const e = back ? m - 1 - c : c, a = 3 * ea[e], b = 3 * eb[e], wa = im[ea[e]], wb = im[eb[e]], ws = wa + wb; if (ws === 0) continue; const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, g = (ek[e] * (l - el[e])) / (l * ws); p[a] += wa * g * dx; p[a + 1] += wa * g * dy; p[a + 2] += wa * g * dz; p[b] -= wb * g * dx; p[b + 1] -= wb * g * dy; p[b + 2] -= wb * g * dz; }
  }
  /** Two points of cloth never come nearer than the cloth is thick. */
  part(hold) {
    const { p, q, im, n, near } = this, h = this.thick, h2 = h * h, H = 1 << 15; if (!this.head) { this.head = new Int32Array(H); this.next = new Int32Array(n); this.cx = new Int32Array(3 * n); }
    const { head, next, cx } = this; head.fill(-1); const hash = (a, b, c) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) & (H - 1);
    for (let i = 0; i < n; i++) { const k = 3 * i; cx[k] = Math.floor(p[k] / h); cx[k + 1] = Math.floor(p[k + 1] / h); cx[k + 2] = Math.floor(p[k + 2] / h); const c = hash(cx[k], cx[k + 1], cx[k + 2]); next[i] = head[c]; head[c] = i; }
    for (let i = 0; i < n; i++) { const k = 3 * i;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const X = cx[k] + a, Y = cx[k + 1] + b, Z = cx[k + 2] + c;
        for (let j = head[hash(X, Y, Z)]; j >= 0; j = next[j]) { if (j <= i) continue; const l = 3 * j; if (cx[l] !== X || cx[l + 1] !== Y || cx[l + 2] !== Z) continue;
          const dx = p[l] - p[k], dy = p[l + 1] - p[k + 1], dz = p[l + 2] - p[k + 2], d2 = dx * dx + dy * dy + dz * dz; if (d2 >= h2 || d2 < 1e-12 || near[i].has(j)) continue; const ws = im[i] + im[j]; if (!ws) continue;
          const d = Math.sqrt(d2), g = (0.8 * (h - d)) / (d * ws); p[k] -= im[i] * g * dx; p[k + 1] -= im[i] * g * dy; p[k + 2] -= im[i] * g * dz; p[l] += im[j] * g * dx; p[l + 1] += im[j] * g * dy; p[l + 2] += im[j] * g * dz;
          // cloth on cloth does not slide freely
          for (let o = 0; o < 3; o++) { const r = (p[l + o] - q[l + o] - (p[k + o] - q[k + o])) * hold * 0.5; if (im[i]) p[k + o] += r; if (im[j]) p[l + o] -= r; }
        } }
    }
  }
  /** Air inside: every triangle is pushed along its own outside. */
  blow(tris, dv) { const { p, v, im } = this; for (let t = 0; t < tris.length; t += 3) { const a = 3 * tris[t], b = 3 * tris[t + 1], c = 3 * tris[t + 2], ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2], nx = (uy * wz - uz * wy) * dv, ny = (uz * wx - ux * wz) * dv, nz = (ux * wy - uy * wx) * dv; for (const k of [a, b, c]) if (im[k / 3]) { v[k] += nx; v[k + 1] += ny; v[k + 2] += nz; } } }
  /** The triangles of a sheet, its outside on the side of du x dv. */
  static tris(s) { const T = []; for (let j = 0; j + 1 < s.nv; j++) for (let i = 0; i + 1 < s.nu; i++) { const a = s.id[j * s.nu + i], b = s.id[j * s.nu + i + 1], c = s.id[(j + 1) * s.nu + i], d = s.id[(j + 1) * s.nu + i + 1]; if (a < 0 || b < 0 || c < 0 || d < 0) continue; if (a !== b && b !== c && a !== c) T.push(a, b, c); if (b !== d && d !== c && b !== c) T.push(b, d, c); } return T; }
  /** A sheet's points as they lie now, nu x nv x 3. */
  points(s) { const P = new Float64Array(3 * s.nu * s.nv); s.id.forEach((i, k) => { if (i < 0) return; P[3 * k] = this.p[3 * i]; P[3 * k + 1] = this.p[3 * i + 1]; P[3 * k + 2] = this.p[3 * i + 2]; }); return P; }
}
