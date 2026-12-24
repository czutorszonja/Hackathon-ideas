// Shared by the figure tests: a marketplace design built and finished on a described figure, as the stage
// does it (preview3d.js makeOutfitMeshes), and how far the body stands out through the cloth.
import * as THREE from "../vendor/three/three.module.js";
import { StudioPage } from "../js/app.js";
import { catalogue, tryPiece } from "../js/collective.js";
import { recipeFor, shaped, tucked } from "../js/decor.js";
import { gradeOf } from "../js/grade.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { mannequinProfile } from "../js/mannequin.js";

export const listed = catalogue().filter((i) => !i.set);
/** A page and its body for a figure in words ("" = the sample figure). */
export function figure(say = "") {
  const page = new StudioPage({ savedStores: [] }); if (say) { const r = page.describeBody(say); if (!r.ok) throw new Error(r.reason); }
  const m = page.measurements, profile = mannequinProfile({ ...m, heightCm: m.height, ...page.figure, heelCm: 7 });
  return { say, profile, measurements: m, snapshot: JSON.stringify({ ...page.snapshot(), modules: [], looks: [], lookId: null }) };
}
/** The finished pieces of a design (or of several worn together, "leaf+amarena") on a figure: [{ kind, uid, part, positions, normals, indices, built }]. */
export function finished(fig, ids, { grade: on = true } = {}) {
  const page = new StudioPage({ savedStores: [] }); page.restore(JSON.parse(fig.snapshot));
  for (const id of ids.split("+")) {
    const item = listed.find((x) => x.id === id); if (item.parts[0].kind === "sleeve") tryPiece(page, "vow", (listed.find((x) => x.id === "vow") || {}).fabric);
    const t = tryPiece(page, id, item.fabric); if (!t.ok) throw new Error(`${id}: ${t.reason}`);
  }
  const drafts = page.previewDrafts(), mods = buildOutfit(drafts, fig.profile, { display: "luxe" }).modules.filter((m) => m.mesh && m.mesh.positions), uid = (m) => String(drafts[Number.isInteger(m.draftIndex) ? m.draftIndex : m.index].uid);
  const grading = on ? gradeOf(fig.profile) : null, tops = new Map(), grades = new Map(), out = [];
  for (const m of mods) {
    const u = uid(m), r = recipeFor(u), n = +u.split("-").pop(); if (!r) { out.push({ kind: m.kind, uid: u, mod: m, built: m, ...m.mesh }); continue; }
    if (!grades.has(r.id)) grades.set(r.id, grading ? grading(r.id, mods.filter((q) => (recipeFor(uid(q)) || {}).id === r.id).map((q) => [+uid(q).split("-").pop(), q])) : null);
    const g = grades.get(r.id), s = shaped(m, r, THREE, tops.get(r.id) || null, g && g.part(n)); if (s.topAt) tops.set(r.id, s.topAt);
    out.push({ kind: m.kind, uid: u, mod: s, built: m, recipe: r, ...s.mesh });
  }
  const top = out.find((p) => p.kind === "bodice"); if (top && top.recipe) for (const p of out) if (/-base$/.test(p.kind)) p.positions = tucked(p.positions, top) || p.positions;
  return out;
}
/** The farthest a sleeve's cloth lies inside the arm: { cm, t } (cm < 0: it clears the arm everywhere). */
export function armPokes(profile, { positions: P, indices: I }) {
  let worst = { cm: -Infinity, t: 0 }; const used = new Uint8Array(P.length / 3); for (const i of I) used[i] = 1;
  for (let i = 0; i < used.length; i += 3) { if (!used[i]) continue; const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]], t = profile.armParamOf(p); if (t < 6) continue; const c = -profile.clearance(p, ["arms"]); if (c > worst.cm) worst = { cm: c, t: +t.toFixed(1) }; }
  return worst;
}
/** The farthest the body stands out through a skirt, trousers or a top: { cm, y, deg } (cm < 0: the cloth clears it everywhere). */
export function pokes(profile, { positions: P, indices: I }, { step = 2, turns = 48, low = 14 } = {}) {
  let top = -Infinity, bottom = Infinity; for (const i of I) { const y = P[3 * i + 1]; if (y > top) top = y; if (y < bottom) bottom = y; }
  const rows = Math.max(1, Math.floor((top - bottom) / step)), cuts = Array.from({ length: rows + 1 }, () => []), at = (k) => bottom + (k + 0.5) * step;
  for (let t = 0; t < I.length; t += 3) {
    const v = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], ys = v.map((o) => P[o + 1]), a = Math.min(...ys), b = Math.max(...ys);
    for (let k = Math.max(0, Math.ceil((a - bottom) / step - 0.5)); k <= rows && at(k) <= b; k++) { const y = at(k), c = []; for (let e = 0; e < 3; e++) { const p = v[e], q = v[(e + 1) % 3]; if ((P[p + 1] > y) !== (P[q + 1] > y)) { const u = (y - P[p + 1]) / (P[q + 1] - P[p + 1]); c.push(P[p] + u * (P[q] - P[p]), P[p + 2] + u * (P[q + 2] - P[p + 2])); } } if (c.length === 4) cuts[k].push(c); }
  }
  let worst = { cm: -Infinity, y: 0, deg: 0 };
  for (let k = 0; k <= rows; k++) {
    const y = at(k); if (y > top - 3 || y < Math.max(bottom + 1.5, low) || y > profile.armpitY - 6) continue; const leg = y < profile.crotchY - 1 ? profile.legAt(y) : null, hull = leg ? null : profile.sectionAt(y);
    for (let j = 0; j < turns; j++) {
      const w = leg ? -1.7 + (3.4 * j) / (turns - 1) : (j / turns) * Math.PI * 2 + 0.01, dx = Math.cos(w), dz = Math.sin(w), cx = leg ? leg.cx : 0, cz = leg ? leg.cz : -0.8;
      let body = 0; if (leg) body = (leg.a * leg.b) / Math.hypot(leg.b * dx, leg.a * dz); else for (let e = 0; e < hull.length; e++) { const [ax, az] = hull[e], [bx, bz] = hull[(e + 1) % hull.length], r = ray(cx, cz, dx, dz, ax, az, bx, bz); if (r > body) body = r; }
      let cloth = -1; for (const c of cuts[k]) { const r = ray(cx, cz, dx, dz, c[0], c[1], c[2], c[3]); if (r > cloth) cloth = r; }
      if (cloth < body * 0.5) continue; if (body - cloth > worst.cm) worst = { cm: body - cloth, y: +y.toFixed(1), deg: Math.round((w * 180) / Math.PI) };
    }
  }
  return worst;
}
/** How far out a mesh reaches at a height, in each of `turns` directions round the body (-1: nothing there). */
export function reach({ positions: P, indices: I }, y, turns = 72) {
  const out = new Array(turns).fill(-1), cut = [];
  for (let t = 0; t < I.length; t += 3) { const c = []; for (let e = 0; e < 3; e++) { const p = 3 * I[t + e], q = 3 * I[t + ((e + 1) % 3)]; if ((P[p + 1] > y) !== (P[q + 1] > y)) { const u = (y - P[p + 1]) / (P[q + 1] - P[p + 1]); c.push(P[p] + (P[q] - P[p]) * u, P[p + 2] + (P[q + 2] - P[p + 2]) * u); } } if (c.length === 4) cut.push(c); }
  for (let j = 0; j < turns; j++) { const w = (j / turns) * Math.PI * 2 + 0.01; for (const c of cut) out[j] = Math.max(out[j], ray(0, -0.8, Math.cos(w), Math.sin(w), ...c)); }
  return out;
}
/** Stray cloth: { long: the longest side of any triangle (cm), torn: triangles longer than 4 cm that face against their own light }. */
export function strays({ positions: P, normals: N, indices: I }) {
  let long = 0, torn = 0; for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [3 * I[t], 3 * I[t + 1], 3 * I[t + 2]], side = (p, q) => Math.hypot(P[p] - P[q], P[p + 1] - P[q + 1], P[p + 2] - P[q + 2]), l = Math.max(side(a, b), side(b, c), side(a, c)); if (l > long) long = l; if (l < 4) continue;
    const u = [0, 1, 2].map((o) => P[b + o] - P[a + o]), v = [0, 1, 2].map((o) => P[c + o] - P[a + o]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], area = Math.hypot(...n); if (area < 0.4) continue;
    if ([a, b, c].some((o) => (n[0] * N[o] + n[1] * N[o + 1] + n[2] * N[o + 2]) / area < -0.5)) torn++;
  }
  return { long, torn };
}
function ray(ox, oz, dx, dz, ax, az, bx, bz) { const ex = bx - ax, ez = bz - az, d = dx * ez - dz * ex; if (Math.abs(d) < 1e-9) return -1; const t = ((ax - ox) * ez - (az - oz) * ex) / d, u = ((ax - ox) * dz - (az - oz) * dx) / d; return u >= -1e-6 && u <= 1 + 1e-6 ? t : -1; }
