// The prepared drape in the Studio (BUILD §7 4A): node --test studio/tests/prepared-drape.test.mjs
// In Node: the manifest and its variants, the drape on the sample figure (top edge on the built
// ring, nothing inside the body or the base, the zip band facing out), bodies near the bake figures
// (approximated, clear of the body and the base), a far body (a concept with the sample figure on
// offer), a deep wrap and a file that can't be read (the simplified preview), the base and bodice
// untouched, the rolled edge as group 1, the clasp from its GLB, the cache headers. Then the real
// stage in Chromium (skipped where Playwright or its Chromium is not installed): the drape lands
// with the camera and the other pieces kept, Reverse turns only the wrap's face, a 404 falls back,
// and on the Studio page the sample's wrap is fetched before Attach and not after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as PD from '../js/prepared-drapes.js';
import { StudioPage } from '../js/app.js';
import { buildOutfit, bodyGirths, bodyFitFrom, DRAPE_CLEARANCE } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';
import { SAMPLE_FIGURE } from '../js/hero.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const MAN_FILE = path.join(ROOT, 'studio/media/hero/drapes.json');
const MAN = JSON.parse(fs.readFileSync(MAN_FILE, 'utf8'));

const SAMPLE = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BAKE_B = { height: 175, bust: 96, waist: 78, hip: 104, hipDepth: 20 };

PD.configure({ autoLoad: false, manifestUrl: pathToFileURL(MAN_FILE).href, fetchBytes: null });
await PD.preloadDrape({ band: 'A', side: 'left', fullness: 'shallow' });
await PD.preloadDrape({ band: 'B', side: 'left', fullness: 'shallow' });
await PD.preloadClasp();

/** The sample look on a body, with the shelf's wrap of that fullness attached (or none). */
function build(body, { fullness = 'shallow', attach = true } = {}) {
  const p = new StudioPage();
  p.setMeasurements(body);
  p.loadSample('hero');
  if (attach) {
    const w = p.available.find((x) => x.kind === 'wrap-extension' && (x.cut.gather || {}).side === 'left' && ((x.cut.gather || {}).fullness || 'shallow') === fullness);
    assert.ok(w, `a ${fullness} wrap waits on the shelf`);
    const r = p.assemble({ do: 'attach', piece: w.uid });
    assert.ok(r.ok, JSON.stringify(r));
  }
  const drafts = p.previewDrafts();
  const prof = mannequinProfile({ ...body, heightCm: body.height, heelCm: 7 });
  const res = buildOutfit(drafts, prof, { display: 'luxe', girths: bodyGirths({ params: prof.params }, 0) });
  return { page: p, res, prof, wrap: res.modules.find((m) => m && m.kind === 'wrap-extension'), base: res.modules.find((m) => m && m.kind === 'skirt-base'), bodice: res.modules.find((m) => m && m.kind === 'bodice') };
}

// --- measuring the drawn wrap ---------------------------------------------------------------------
const groupVerts = (M, mi) => { const g = M.groups.find((q) => q.materialIndex === mi); const s = new Set(); for (let k = g.start; k < g.start + g.count; k++) s.add(M.indices[k]); return s; };
function rayPoly(poly, dx, dy) {
  let best = -1;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]; const b = poly[(i + 1) % poly.length];
    const ex = b[0] - a[0]; const ey = b[1] - a[1]; const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = (a[0] * ey - a[1] * ex) / den; const u = (a[0] * dy - a[1] * dx) / den;
    if (t > 0 && u >= -1e-9 && u <= 1 + 1e-9 && t > best) best = t;
  }
  return best > 0 ? best : 0;
}
/** The base's outermost surface along the level ray from the body axis at angle th, height y (cm). */
function baseSurface(base) {
  const parts = base.parts.filter((q) => q && q.name !== 'wrap-zip-flap' && q.name !== 'wrap-zip-tongue');
  const tris = [];
  for (const q of parts) {
    const P = q.positions; const I = q.indices;
    for (let t = 0; t < I.length; t += 3) {
      const v = [I[t], I[t + 1], I[t + 2]].map((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]);
      tris.push([...v, Math.min(v[0][1], v[1][1], v[2][1]), Math.max(v[0][1], v[1][1], v[2][1])]);
    }
  }
  return (th, y) => {
    const d = [Math.cos(th), 0, Math.sin(th)]; let best = 0;
    for (const [a, b, c, y0, y1] of tris) {
      if (y < y0 || y > y1) continue;
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const pv = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
      const det = e1[0] * pv[0] + e1[1] * pv[1] + e1[2] * pv[2];
      if (Math.abs(det) < 1e-12) continue;
      const tv = [-a[0], y - a[1], -a[2]];
      const u = (tv[0] * pv[0] + tv[1] * pv[1] + tv[2] * pv[2]) / det; if (u < 0 || u > 1) continue;
      const qv = [tv[1] * e1[2] - tv[2] * e1[1], tv[2] * e1[0] - tv[0] * e1[2], tv[0] * e1[1] - tv[1] * e1[0]];
      const w = (d[0] * qv[0] + d[1] * qv[1] + d[2] * qv[2]) / det; if (w < 0 || u + w > 1) continue;
      const t = (e2[0] * qv[0] + e2[1] * qv[1] + e2[2] * qv[2]) / det; if (t > best) best = t;
    }
    return best;
  };
}
/**
 * Clearances of the wrap's cloth: from the body (every vertex) and from the base (the cloth 4 cm or
 * more below its zipped top edge, within the base's height), in cm, and the count inside each.
 */
function clearances({ wrap, base, prof }) {
  const M = wrap.mesh; const cloth = groupVerts(M, 0); const P = M.positions; const UV = M.uvs;
  const fit = bodyFitFrom(prof); const surf = baseSurface(base);
  let body = Infinity; let baseMin = Infinity; let inBody = 0; let inBase = 0;
  for (const i of cloth) {
    const x = P[3 * i]; const y = P[3 * i + 1]; const z = P[3 * i + 2];
    const r = Math.hypot(x, z); const th = Math.atan2(z, x);
    const poly = fit.polyAt(y); const br = poly ? rayPoly(poly, Math.cos(th), Math.sin(th)) : 0;
    body = Math.min(body, r - br); if (r < br) inBody++;
    if (-UV[2 * i + 1] >= 4 && y >= base.bottomY - 0.2) { const s = surf(th, y); if (s > 0) { baseMin = Math.min(baseMin, r - s); if (r < s) inBase++; } }
  }
  return { body, base: baseMin, inBody, inBase };
}
/** The innermost layer of the top edge in each 1 cm of the built ring: distance to the ring (cm). */
function topEdgeBins({ wrap, base }) {
  const M = wrap.mesh; const cloth = groupVerts(M, 0); const P = M.positions; const UV = M.uvs;
  const ring = base.wrapZip.ring.map((q) => q.p);
  const S = [0]; for (let k = 1; k < ring.length; k++) S.push(S[k - 1] + Math.hypot(ring[k][0] - ring[k - 1][0], ring[k][1] - ring[k - 1][1], ring[k][2] - ring[k - 1][2]));
  const bins = new Map();
  for (const i of cloth) {
    if (UV[2 * i + 1] < -1e-3) continue; // uv v = 0 is the top edge (v runs down the cloth, in cm, negative)
    const p = [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
    let bd = Infinity; let bs = 0;
    for (let k = 0; k < ring.length - 1; k++) {
      const a = ring[k]; const b = ring[k + 1];
      const ex = b[0] - a[0]; const ey = b[1] - a[1]; const ez = b[2] - a[2]; const L2 = ex * ex + ey * ey + ez * ez || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey + (p[2] - a[2]) * ez) / L2));
      const d = Math.hypot(a[0] + ex * t - p[0], a[1] + ey * t - p[1], a[2] + ez * t - p[2]);
      if (d < bd) { bd = d; bs = S[k] + t * (S[k + 1] - S[k]); }
    }
    const key = Math.floor(bs); bins.set(key, Math.min(bins.get(key) ?? Infinity, bd));
  }
  return [...bins.values()];
}
/** The zip band (within 6 cm of the top edge, outside the pleat strips): the share of faces facing out. */
function zipBandOut({ wrap }) {
  const M = wrap.mesh; const P = M.positions; const UV = M.uvs; const I = M.indices;
  const v = MAN.variants.find((q) => q.key === wrap.drape.key); const US = v.uvScaleCm.u;
  let acc = 0;
  const strips = [...v.pleats].sort((a, b) => a.sZipCm - b.sZipCm).map((q) => { const u0 = q.sZipCm + acc; acc += q.intakeCm; return [u0 - 0.3, u0 + q.intakeCm + 0.3]; });
  const g0 = M.groups.find((g) => g.materialIndex === 0);
  let out = 0; let all = 0;
  for (let k = g0.start; k < g0.start + g0.count; k += 3) {
    const a = I[k]; const b = I[k + 1]; const c = I[k + 2];
    if (-(UV[2 * a + 1] + UV[2 * b + 1] + UV[2 * c + 1]) / 3 > 6) continue;
    const uc = (UV[2 * a] + UV[2 * b] + UV[2 * c]) / 3 + US / 2; // pattern u (cm along the top cut)
    if (strips.some(([x0, x1]) => uc >= x0 && uc <= x1)) continue;
    const e1 = [0, 1, 2].map((o) => P[3 * b + o] - P[3 * a + o]); const e2 = [0, 1, 2].map((o) => P[3 * c + o] - P[3 * a + o]);
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const cx = (P[3 * a] + P[3 * b] + P[3 * c]) / 3; const cz = (P[3 * a + 2] + P[3 * b + 2] + P[3 * c + 2]) / 3;
    all++; if (n[0] * cx + n[2] * cz > 0) out++;
  }
  return { share: out / all, faces: all };
}

// ---------------------------------------------------------------------------
// Node
// ---------------------------------------------------------------------------

test('the manifest: four prepared shallow variants with GLBs, the deep ones simplified; the bake figures are the sample and the top of band B', () => {
  const m = PD.manifest();
  assert.ok(m && m.variants.length === 8);
  assert.deepEqual(m.variants.filter((v) => v.rendering === 'prepared').map((v) => v.key).sort(), ['A-left-shallow', 'A-right-shallow', 'B-left-shallow', 'B-right-shallow']);
  assert.ok(m.variants.filter((v) => v.fullness === 'deep').every((v) => v.rendering === 'simplified' && !v.url));
  assert.equal(PD.variantFor({ band: 'A', side: 'left', fullness: 'shallow' }).key, 'A-left-shallow');
  assert.equal(PD.variantFor({ band: 'C', side: 'left', fullness: 'shallow' }), null);
  assert.deepEqual(m.bands.A.figure, { ...SAMPLE });
  assert.deepEqual(m.bands.B.figure, { ...BAKE_B });
  assert.deepEqual({ height: SAMPLE_FIGURE.heightCm, bust: SAMPLE_FIGURE.bust, waist: SAMPLE_FIGURE.waist, hip: SAMPLE_FIGURE.hip, hipDepth: SAMPLE_FIGURE.hipDepth }, SAMPLE, 'the sample figure is the band A bake figure');
  assert.equal(PD.drapeStatus('A-left-shallow'), 'ready');
  assert.equal(PD.drapeStatus('A-left-deep'), 'idle');
  // each GLB is fetched once, whatever asks again
  const n = PD.fetchedGLBs().length;
  return PD.preloadDrape({ band: 'A', side: 'left', fullness: 'shallow' }).then((ok) => { assert.equal(ok, true); assert.equal(PD.fetchedGLBs().length, n); });
});

test('bodyMatch and the labels', () => {
  const figA = MAN.bands.A.figure;
  assert.equal(PD.bodyMatch({ heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 }, figA), 'exact');
  assert.equal(PD.bodyMatch({ heightCm: 172, bust: 85, waist: 63, hip: 91, hipDepth: 20 }, figA), 'near');
  assert.equal(PD.bodyMatch({ heightCm: 168, bust: 100, waist: 80, hip: 108, hipDepth: 22 }, figA), 'other');
  assert.equal(PD.DRAPE_LABELS.prepared(PD.variantFor({ band: 'A', side: 'left', fullness: 'shallow' })), 'Prepared drape · sample figure · band A · wearer-left · shallow');
  assert.equal(PD.DRAPE_LABELS.approximated, 'Drape approximated on your measurements');
  assert.equal(PD.DRAPE_LABELS.concept, 'Concept on the sample figure');
  assert.equal(PD.DRAPE_LABELS.seeOnSample, 'See it on the sample figure');
  assert.equal(PD.DRAPE_LABELS.simplified, 'Simplified preview');
});

test('on the sample figure: the prepared drape, labelled; the top edge on the built ring; nothing inside the body or the base; the zip band faces out', () => {
  const B = build(SAMPLE);
  assert.equal(B.wrap.rendering, 'prepared');
  assert.equal(B.wrap.drape.status, 'prepared');
  assert.equal(B.wrap.drape.label, 'Prepared drape · sample figure · band A · wearer-left · shallow');
  assert.equal(B.wrap.drape.topSnapCm, 0, 'on the bake figure the top edge does not move');
  // top edge: the innermost layer in each cm of the ring. The pleat folds stand off the zip in 3 mm
  // steps by design and the front end laps the back one at the low point: at most six bins stand off,
  // and those by no more than the lap (1.3 cm)
  const bins = topEdgeBins(B);
  const off = bins.filter((d) => d > DRAPE_CLEARANCE.snapCm);
  assert.ok(bins.length >= 75, `${bins.length} cm of the ring carry the top edge`);
  assert.ok(off.length <= 6, `${off.length} bins further than 0.3 cm: ${off.map((d) => d.toFixed(2))}`);
  assert.ok(Math.max(...bins) <= 1.3, `furthest ${Math.max(...bins).toFixed(2)} cm`);
  const sorted = [...bins].sort((a, b) => a - b);
  assert.ok(sorted[Math.floor(sorted.length / 2)] <= 0.25, `median ${sorted[Math.floor(sorted.length / 2)].toFixed(2)} cm`);
  // no penetration
  const c = clearances(B);
  assert.equal(c.inBody, 0, `${c.inBody} vertices inside the body`);
  assert.equal(c.inBase, 0, `${c.inBase} vertices inside the base`);
  assert.ok(c.body >= 0.3, `body clearance ${c.body.toFixed(2)}`);
  assert.ok(c.base >= 0.15, `base clearance ${c.base.toFixed(2)}`);
  // the zip band
  const z = zipBandOut(B);
  assert.ok(z.faces > 300);
  assert.ok(z.share >= 0.95, `zip band normals out ${z.share.toFixed(4)}`);
});

test('bodies within 3 cm of a bake figure (band A and band B): approximated, clear of the body and the base by 0.3 cm', () => {
  for (const [body, key] of [
    [{ height: 172, bust: 85, waist: 63, hip: 91, hipDepth: 20 }, 'A-left-shallow'],
    [{ height: 172, bust: 94, waist: 76, hip: 102, hipDepth: 20 }, 'B-left-shallow'],
  ]) {
    const B = build(body);
    assert.equal(B.wrap.rendering, 'prepared', JSON.stringify(body));
    assert.equal(B.wrap.drape.key, key);
    assert.equal(B.wrap.drape.status, 'approximated');
    assert.equal(B.wrap.drape.label, 'Drape approximated on your measurements');
    assert.ok(B.wrap.drape.maxPushCm <= DRAPE_CLEARANCE.conceptCm);
    const c = clearances(B);
    assert.equal(c.inBody + c.inBase, 0, JSON.stringify(c));
    assert.ok(c.body >= 0.3, `${key}: body clearance ${c.body.toFixed(2)}`);
    assert.ok(c.base >= 0.3, `${key}: base clearance ${c.base.toFixed(2)}`);
    const bins = topEdgeBins(B);
    assert.ok(bins.filter((d) => d > DRAPE_CLEARANCE.snapCm).length <= 6, `${key}: top edge ${bins.filter((d) => d > 0.3).map((d) => d.toFixed(2))}`);
    assert.ok(zipBandOut(B).share >= 0.95);
  }
  // band B's own bake figure is exact
  const E = build(BAKE_B);
  assert.equal(E.wrap.drape.status, 'prepared');
  assert.equal(E.wrap.drape.label, 'Prepared drape · band B figure · wearer-left · shallow');
});

test('a body far from every bake figure: a concept on the sample figure, with the sample figure on offer', () => {
  const B = build({ height: 168, bust: 100, waist: 80, hip: 108, hipDepth: 22 });
  assert.equal(B.wrap.rendering, 'concept');
  assert.equal(B.wrap.drape.label, 'Concept on the sample figure');
  assert.equal(B.wrap.drape.action, 'See it on the sample figure');
  // the page's way back: the sample figure, and with it the prepared drape
  const r = B.page.useSampleFigure();
  assert.ok(!r || r.ok !== false);
  assert.equal(B.page.measurements.bust, 87);
});

test('the deep wrap: the simplified preview (it ships no GLB) and nothing is fetched for it', () => {
  const n = PD.fetchedGLBs().length;
  const B = build(SAMPLE, { fullness: 'deep' });
  assert.equal(B.wrap.rendering, 'simplified');
  assert.equal(B.wrap.drape.label, 'Simplified preview');
  assert.equal(PD.fetchedGLBs().length, n);
  assert.equal(PD.expectedRendering(B.page.previewDrafts().find((d) => d.kind === 'wrap-extension')), 'simplified');
  assert.equal(PD.expectedRendering(build(SAMPLE).page.previewDrafts().find((d) => d.kind === 'wrap-extension')), 'prepared');
});

test('the base and the bodice are drawn the same with the drape on and off', () => {
  const on = build(SAMPLE); const off = build(SAMPLE, { attach: false });
  for (const k of ['base', 'bodice']) {
    assert.equal(on[k].mesh.positions.length, off[k].mesh.positions.length, k);
    let worst = 0; for (let i = 0; i < on[k].mesh.positions.length; i++) worst = Math.max(worst, Math.abs(on[k].mesh.positions[i] - off[k].mesh.positions[i]));
    assert.ok(worst < 1e-6, `${k} moved ${worst}`);
  }
});

test('the rolled edge: group 1, a strip just outside the open ends and the hem, never the top edge', () => {
  const { wrap } = build(SAMPLE);
  const M = wrap.mesh;
  assert.deepEqual(M.groups.map((g) => g.materialIndex), [0, 1]);
  const cloth = groupVerts(M, 0); const edge = groupVerts(M, 1);
  for (const v of edge) assert.ok(!cloth.has(v), 'the edge band has its own vertices');
  assert.ok(Math.max(...edge) < M.vertexCount, 'every index in range');
  assert.ok(edge.size > 300 && edge.size % 2 === 0);
  const tops = [...edge].filter((v) => M.uvs[2 * v + 1] > -1e-3 && M.uvs[2 * v + 1] < 1e-3);
  // the ends meet the top edge at a corner each: only those corners may sit at v = 0
  assert.ok(tops.length <= 8, `${tops.length} edge vertices on the top edge`);
});

test('the clasp from its GLB: the plate stays with the base, the plaque over the flap end; Show joins explodes its nodes', () => {
  const on = build(SAMPLE); const off = build(SAMPLE, { attach: false });
  assert.equal(PD.claspStatus(), 'ready');
  for (const B of [on, off]) {
    const F = B.base.wrapZip.claspFrame;
    assert.ok(F.model, 'the clasp is the GLB');
    assert.equal(F.model.det, -1, 'a left gather is the mirror');
    assert.deepEqual(B.base.explode.parts.map((q) => q.id), ['plate', 'plaque']);
    assert.equal(B.base.explode.parts[1].positions.length, F.model.plaqueExploded.positions.length);
    const post = B.base.wrapZip.post.p; const cl = B.base.trims.clasp.positions;
    let far = 0; for (let i = 0; i < cl.length; i += 3) far = Math.max(far, Math.hypot(cl[i] - post[0], cl[i + 1] - post[1], cl[i + 2] - post[2]));
    assert.ok(far < 6, `the plaque sits at the post (furthest ${far.toFixed(2)} cm)`);
  }
  const lift = (B) => {
    const F = B.base.wrapZip.claspFrame; const z = F.model.frame.z; const a = F.model.plaque.positions; const b = F.model.plaqueExploded.positions;
    let s = 0; for (let i = 0; i < a.length; i += 3) s += (a[i] - b[i]) * z[0] + (a[i + 1] - b[i + 1]) * z[1] + (a[i + 2] - b[i + 2]) * z[2];
    return s / (a.length / 3);
  };
  assert.ok(Math.abs(lift(on) - (0.75 - 0.42)) < 0.01, `lift with the wrap on ${lift(on)}`);
  assert.ok(Math.abs(lift(off)) < 0.01, `lift with the wrap off ${lift(off)}`);
});

test('a drape file that can\'t be read: the simplified preview, labelled', async () => {
  const keep = PD.configure({});
  try {
    PD.configure({ reset: true, autoLoad: false, fetchBytes: async (url) => { if (/\.glb$/.test(url)) throw new Error(`${url}: HTTP 404`); return (await readFile(fileURLToPath(url))).buffer; } });
    assert.equal(await PD.preloadDrape({ band: 'A', side: 'left', fullness: 'shallow' }), false);
    assert.equal(PD.drapeStatus('A-left-shallow'), 'failed');
    assert.equal(await PD.preloadClasp(), false);
    const B = build(SAMPLE);
    assert.equal(B.wrap.rendering, 'simplified');
    assert.equal(B.wrap.drape.status, 'failed');
    assert.equal(B.wrap.drape.label, 'Simplified preview');
    assert.ok(!B.base.wrapZip.claspFrame.model, 'the placeholder clasp stands in');
    assert.deepEqual(B.base.explode.parts.map((q) => q.id), ['plate', 'plaque']);
  } finally {
    PD.configure({ reset: true, autoLoad: keep.autoLoad, fetchBytes: null });
    await PD.preloadDrape({ band: 'A', side: 'left', fullness: 'shallow' });
    await PD.preloadDrape({ band: 'B', side: 'left', fullness: 'shallow' });
    await PD.preloadClasp();
  }
});

test('_headers: the hashed drapes and clasp are immutable for a year; drapes.json is cached briefly', () => {
  const h = fs.readFileSync(path.join(ROOT, 'studio/_headers'), 'utf8');
  const rule = (p) => { const m = h.match(new RegExp(`^${p.replace(/[.*]/g, '\\$&')}\\n((?:[ \\t]+.+\\n?)+)`, 'm')); return m ? m[1] : ''; };
  assert.match(rule('/media/hero/drapes/*'), /Cache-Control: public, max-age=31536000, immutable/);
  assert.match(rule('/media/hero/clasp.*'), /Cache-Control: public, max-age=31536000, immutable/);
  const j = rule('/media/hero/drapes.json');
  assert.match(j, /Cache-Control: public, max-age=(\d+)/);
  assert.ok(Number(j.match(/max-age=(\d+)/)[1]) <= 3600, 'a short cache for the manifest');
  assert.ok(!/immutable/.test(j));
  // every shipped drape and the clasp carry a content hash in their name
  for (const v of MAN.variants.filter((q) => q.url)) assert.match(v.url, /^drapes\/wrap-[AB]-(left|right)-shallow\.[0-9a-f]{8}\.glb$/);
  assert.match(MAN.clasp.url, /^clasp\.[0-9a-f]{8}\.glb$/);
});

// ---------------------------------------------------------------------------
// Chromium
// ---------------------------------------------------------------------------

let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const ORIGIN = 'http://127.0.0.1:8294';
const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.obj': 'text/plain', '.glb': 'model/gltf-binary' };
const HARNESS = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#s{position:relative;width:360px;height:540px}</style><div id="s"></div>
<script type="module">
import { createPreview } from '/js/preview3d.js';
window.PD = await import('/js/prepared-drapes.js');
const M = ${JSON.stringify(SAMPLE)};
window.ctl = createPreview(document.getElementById('s'), { body: ${JSON.stringify(BODY)}, motion: 'still', crossFade: false });
window.drapeEvents = 0; document.addEventListener('szugar:drape', () => { window.drapeEvents++; });
window.cloth = () => window.ctl._three.outfitGroup.children.filter((m) => m.isMesh && /:cloth$/.test(m.name));
window.byUid = (uid) => window.cloth().find((m) => m.userData.uid === uid);
const key = (u) => [u.tint1.value.getHexString(), u.tint2.value.getHexString(), ...u.fin1.value.toArray(), ...u.fin2.value.toArray()].join(',');
window.uni = (m) => key(m.userData.faceMat.userData.faceUniforms);
window.uniEdge = (m) => key(m.userData.edgeMat.userData.faceUniforms);
const outer = (u) => [u.tint1.value.getHexString(), ...u.fin1.value.toArray()].join(',');
window.outerFace = (m) => outer(m.userData.faceMat.userData.faceUniforms);
window.outerEdge = (m) => outer(m.userData.edgeMat.userData.faceUniforms);
window.camKey = () => { const c = window.ctl._three.camera; c.updateMatrixWorld(); return c.matrixWorld.elements.map((v) => v.toFixed(4)).join(','); };
window.posKey = (uid) => { const a = window.byUid(uid).geometry.attributes.position.array; let s = 0; for (let i = 0; i < a.length; i += 7) s += a[i] * ((i % 13) + 1); return a.length + ':' + s.toFixed(3); };
window.rendering = (uid) => { const m = window.ctl._three.outfit && window.ctl._three.outfit.modules.find((q) => q && q.uid === uid); return m ? m.rendering : null; };
window.lode = async () => {
  const { draftOutfit } = await import('/js/garments/index.js');
  const H = await import('/js/hero.js');
  const [bod, base, wrap] = H.LODE_DESIGN.pieces;
  const list = [
    { kind: 'bodice', cut: bod.cut, drape: bod.drape, faces: bod.faces, reversible: false, fit: { mode: 'measure' } },
    { kind: 'skirt-base', cut: base.cut, drape: base.drape, faces: base.faces, reversible: false, fit: { mode: 'band', band: 'A' } },
    { kind: 'wrap-extension', cut: wrap.cut, drape: wrap.drape, faces: wrap.faces, fit: { mode: 'band', band: 'A' } },
  ];
  const o = draftOutfit(list, { measurements: M, fabric: false });
  return o.drafts.map((d, i) => ({ ...d, uid: ['l-bodice', 'l-base', 'l-wrap'][i] }));
};
window.ready = true;
</script>`;

async function serve(context, { block = null } = {}) {
  const STUDIO = path.join(ROOT, 'studio');
  await context.route(/^http:\/\/(127\.0\.0\.1:8294|\[::1\]:808[0-3]|127\.0\.0\.1:808[0-3])\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) { await route.abort('connectionrefused'); return; }
    if (url.pathname === '/__stage.html') { await route.fulfill({ contentType: 'text/html', body: HARNESS }); return; }
    if (block && block.test(url.pathname)) { await route.fulfill({ status: 404, body: '' }); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.join(STUDIO, rel.endsWith('/') ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO)) { await route.fulfill({ status: 404, body: '' }); return; }
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || 'application/octet-stream' }); } catch { await route.fulfill({ status: 404, body: '' }); }
  });
}
async function openHarness(opts) {
  const context = await browser.newContext({ viewport: { width: 380, height: 560 }, deviceScaleFactor: 1 });
  await serve(context, opts);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${ORIGIN}/__stage.html`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return { context, page, errors };
}

test('on the stage: the drape lands with the camera and the other pieces as they were; Reverse turns only the wrap\'s face, its edge band shows only with graphite out', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const first = await page.evaluate(async () => {
      window.ctl.setOutfit(await window.lode());
      return { rendering: window.rendering('l-wrap'), cam: window.camKey(), bod: window.posKey('l-bodice'), base: window.posKey('l-base') };
    });
    // the drape loads after the first build (the simplified wrap meanwhile), then the wrap is redrawn
    await page.waitForFunction(() => window.rendering('l-wrap') === 'prepared', null, { timeout: 60000 });
    const r = await page.evaluate(() => {
      const note = document.querySelector('[data-drape-note]');
      const w = window.byUid('l-wrap');
      const u0 = { wrap: window.uni(w), edge: window.uniEdge(w), outerFace: window.outerFace(w), outerEdge: window.outerEdge(w), base: window.uni(window.byUid('l-base')), bod: window.uni(window.byUid('l-bodice')) };
      const turned = window.ctl.setModuleFace('l-wrap', 'side2');
      const w1 = window.byUid('l-wrap');
      const u1 = { wrap: window.uni(w1), edge: window.uniEdge(w1), outerFace: window.outerFace(w1), outerEdge: window.outerEdge(w1), base: window.uni(window.byUid('l-base')), bod: window.uni(window.byUid('l-bodice')) };
      return {
        cam: window.camKey(), bod: window.posKey('l-bodice'), base: window.posKey('l-base'), events: window.drapeEvents,
        note: note && !note.hidden ? note.textContent : null, status: note && note.dataset.status, sameMesh: w1 === w, groups: w.geometry.groups.map((g) => g.materialIndex),
        u0, u1, turned, fetched: window.PD.fetchedGLBs().map((u) => u.replace(/^.*\/media\/hero\//, '')),
      };
    });
    assert.ok(first.rendering === 'simplified' || first.rendering === 'prepared');
    assert.equal(r.cam, first.cam, 'the camera holds when the drape lands');
    assert.equal(r.bod, first.bod, 'the bodice is not moved');
    assert.equal(r.base, first.base, 'the base is not moved');
    assert.ok(r.events >= 1, 'the page is told (szugar:drape)');
    assert.equal(r.note, 'Prepared drape · sample figure · band A · wearer-left · shallow');
    assert.equal(r.status, 'prepared');
    assert.deepEqual(r.groups.sort(), [0, 1]);
    assert.deepEqual(r.fetched.sort(), ['clasp.5f57ab4a.glb', 'drapes/wrap-A-left-shallow.817d76b9.glb']);
    // Reverse
    assert.equal(r.turned, true);
    assert.ok(r.sameMesh, 'nothing rebuilt on Reverse');
    assert.notEqual(r.u1.wrap, r.u0.wrap, 'the wrap turns to its graphite face');
    assert.equal(r.u1.base, r.u0.base); assert.equal(r.u1.bod, r.u0.bod);
    assert.equal(r.u1.edge, r.u0.edge, 'the edge band keeps side 1');
    // the outer surface (front faces): silver out, the edge band is the face (it does not show);
    // graphite out, the silver edge shows against it
    assert.equal(r.u0.outerEdge, r.u0.outerFace, 'silver out: the edge band reads as the face');
    assert.notEqual(r.u1.outerEdge, r.u1.outerFace, 'graphite out: the silver edge shows');
    assert.equal(r.u1.outerEdge, r.u0.outerFace, 'the edge is the silver face');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('on the stage: a drape that 404s falls back to the simplified preview, labelled', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness({ block: /\/media\/hero\/drapes\/.*\.glb$/ });
  try {
    await page.evaluate(async () => { window.ctl.setOutfit(await window.lode()); });
    await page.waitForFunction(() => window.PD.drapeStatus('A-left-shallow') === 'failed', null, { timeout: 60000 });
    await page.waitForFunction(() => { const n = document.querySelector('[data-drape-note]'); return n && n.dataset.status === 'failed'; }, null, { timeout: 30000 });
    const r = await page.evaluate(() => ({ rendering: window.rendering('l-wrap'), note: document.querySelector('[data-drape-note]').textContent, mesh: !!window.byUid('l-wrap') }));
    assert.equal(r.rendering, 'simplified');
    assert.equal(r.note, 'Simplified preview');
    assert.ok(r.mesh, 'the wrap is still drawn');
    assert.deepEqual(errors.filter((e) => !/404|Failed to load resource/.test(e)), []);
  } finally { await context.close(); }
});

test('the Studio\'s sample: the wrap\'s drape is fetched after the mini is drawn and before Attach, none after; Attach shows it at once with the prepared line', { skip, timeout: 240000 }, async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await serve(context);
  const page = await context.newPage();
  const errors = []; const glbs = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (q) => { const u = new URL(q.url()); if (/\/media\/hero\/.*\.glb$/.test(u.pathname)) glbs.push(u.pathname.replace('/media/hero/', '')); });
  try {
    await page.goto(`${ORIGIN}/#create`);
    await page.waitForFunction(() => document.querySelector('#look-card') && document.querySelector('#look-card').childElementCount > 0, null, { timeout: 30000 });
    // the page's own modules, for the (synchronous) waits below
    await page.evaluate(async () => { window.__App = (await import('./js/app.js')).App; window.__PD = await import('./js/prepared-drapes.js'); });
    await page.waitForFunction(() => !!window.__App.page.previewController, null, { timeout: 60000 });
    assert.deepEqual(glbs, [], 'nothing fetched before the sample');
    await page.click('#brief-sample');
    await page.click('#brief-go');
    await page.waitForFunction(() => window.__App.page.sample.active, null, { timeout: 60000 });
    await page.waitForFunction(() => window.__PD.drapeStatus('A-left-shallow') === 'ready', null, { timeout: 60000 });
    await page.waitForFunction(() => window.__PD.claspStatus() === 'ready', null, { timeout: 60000 });
    const before = glbs.slice();
    assert.deepEqual(before.filter((u) => /^drapes\//.test(u)), ['drapes/wrap-A-left-shallow.817d76b9.glb'], `one drape before Attach: ${before}`);
    assert.ok(before.includes('clasp.5f57ab4a.glb'), 'the clasp with the mini');
    await page.click('#pieces-shelf .shelf-pick >> nth=0');
    await page.click('#pieces-shelf [data-attach]');
    await page.waitForFunction(() => /zipped on/i.test(document.querySelector('#outfit-msg').textContent));
    const r = await page.evaluate(async () => {
      const { App } = await import('./js/app.js');
      const m = App.page.previewController._three.outfit.modules.find((q) => q && q.kind === 'wrap-extension');
      const note = document.querySelector('[data-drape-note]');
      return { rendering: m && m.rendering, msg: document.querySelector('#outfit-msg').textContent, note: note && !note.hidden ? note.textContent : null, drawn: App.page.previewController._three.outfitGroup.children.some((q) => q.isMesh && q.userData.uid === m.uid) };
    });
    assert.equal(r.rendering, 'prepared', 'the drape on Attach, no wait');
    assert.ok(r.drawn, 'the wrap is drawn');
    assert.match(r.msg, /The clasp gathers it at the wearer's left hip/);
    assert.doesNotMatch(r.msg, /Simplified preview/);
    assert.equal(r.note, 'Prepared drape · sample figure · band A · wearer-left · shallow');
    await page.waitForTimeout(500);
    assert.deepEqual(glbs, before, 'nothing fetched after Attach');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
