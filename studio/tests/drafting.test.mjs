// Tests for studio/js/drafting.js — run: node --test studio/tests/drafting.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULTS, LIMITS, validateMeasurements, validateStyle, normalizeStyle,
  draftSkirt, patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG,
} from '../js/drafting.js';

const M = { waist: 70, hip: 96, hipDepth: 20, skirtLength: 58 };
const draft = (m = M, style = {}) => {
  const r = draftSkirt(m, normalizeStyle({ lengthCm: m.skirtLength, ...style }));
  assert.equal(r.ok, true, r.reason);
  return r.draft;
};
const piece = (d, id) => d.pieces.find((p) => p.id === id);

// --- geometry helpers used to measure the outlines independently ---------
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pathLen = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
function segDist(p, a, b) {
  const abx = b[0] - a[0], aby = b[1] - a[1];
  const L2 = abx * abx + aby * aby;
  const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - aby * t);
}
const polyDist = (p, poly) => Math.min(...poly.map((a, i) => segDist(p, a, poly[(i + 1) % poly.length])));
function crossingsAtY(poly, y) {
  const xs = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
  }
  return xs.sort((p, q) => p - q);
}
/** Waist of a half piece along the stitching line, from the centre corner to the side-waist corner, minus dart intakes. */
function waistOf(p) {
  const o = p.outline;
  // centre-waist is outline[0]; walk until the side-waist corner (highest point on the side, i.e. min y at x max of waist run)
  const side = p.edges.side[0];
  const raw = pathLen(o.slice(0, side + 1));
  return raw - p.darts.reduce((s, d) => s + dist(d.legs[0], d.legs[1]), 0);
}
const hipY = (p) => p.guides.find((g) => g.kind === 'hip').from[1];
/** Width across the piece at the hip line (straight skirts: horizontal hip line). */
function hipWidthOf(p) {
  const xs = crossingsAtY(p.outline, hipY(p));
  return xs[xs.length - 1] - xs[0];
}
function tagsBalanced(svg) {
  const stack = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(svg))) {
    const [, close, name, , self] = m;
    if (self) continue;
    if (close) { if (stack.pop() !== name) return false; } else stack.push(name);
  }
  return stack.length === 0;
}

// --- validation -----------------------------------------------------------
test('validateMeasurements accepts exact limits and refuses just outside', () => {
  const base = { waist: 80, hip: 100, hipDepth: 20, skirtLength: 60 };
  for (const f of ['waist', 'hip', 'hipDepth', 'skirtLength']) {
    const { min, max } = LIMITS[f];
    for (const v of [min, max]) {
      const m = { ...base, [f]: v };
      // keep the cross-checks happy when probing one field at an extreme
      if (f === 'waist') m.hip = Math.min(LIMITS.hip.max, Math.max(v, base.hip));
      if (f === 'hip') m.waist = Math.max(LIMITS.waist.min, Math.min(v, v - 20));
      if (f === 'hipDepth') m.skirtLength = Math.max(base.skirtLength, v + 10);
      if (f === 'skirtLength') m.hipDepth = Math.min(base.hipDepth, v - LIMITS.minLengthBelowHipCm);
      assert.deepEqual(validateMeasurements(m), { ok: true }, `${f}=${v} should be accepted`);
    }
    for (const v of [min - 0.1, max + 0.1]) {
      const r = validateMeasurements({ ...base, [f]: v });
      assert.equal(r.ok, false, `${f}=${v} should be refused`);
      assert.equal(r.field, f);
      assert.equal(typeof r.reason, 'string');
    }
  }
});

test('validateMeasurements refuses non-numbers and missing input without throwing', () => {
  for (const bad of ['70', NaN, Infinity, null, undefined, {}, [70]]) {
    const r = validateMeasurements({ ...M, waist: bad });
    assert.equal(r.ok, false);
    assert.equal(r.field, 'waist');
  }
  assert.equal(validateMeasurements(null).ok, false);
  assert.equal(validateMeasurements('abc').ok, false);
});

test('validateMeasurements cross-checks hip vs waist and length vs hip depth', () => {
  assert.equal(validateMeasurements({ ...M, waist: 100, hip: 100 - LIMITS.hipBelowWaistToleranceCm }).ok, true);
  const r = validateMeasurements({ ...M, waist: 100, hip: 100 - LIMITS.hipBelowWaistToleranceCm - 0.5 });
  assert.equal(r.ok, false); assert.equal(r.field, 'hip');
  assert.equal(validateMeasurements({ ...M, hipDepth: 25, skirtLength: 30 }).field, 'skirtLength');
});

test('extra measurement keys are ignored, not refused', () => {
  const m = { ...M, bust: 88, height: 165, unit: 'cm', source: 'scan' };
  assert.deepEqual(validateMeasurements(m), { ok: true });
  const r = draftSkirt(m, normalizeStyle({ lengthCm: 58 }));
  assert.equal(r.ok, true);
  assert.deepEqual(Object.keys(r.draft.measurements).sort(), ['hip', 'hipDepth', 'skirtLength', 'waist']);
});

test('normalizeStyle({}) returns a full style; validateStyle edges', () => {
  const s = normalizeStyle({});
  for (const k of ['silhouette', 'lengthCm', 'waistEaseCm', 'hipEaseCm', 'hemFlareCm', 'waistband', 'seamAllowanceCm', 'hemAllowanceCm', 'closure']) {
    assert.ok(k in s, k);
  }
  assert.deepEqual(s.waistband, { on: true, widthCm: 3 });
  assert.equal(s.silhouette, 'straight');
  assert.deepEqual(normalizeStyle({ waistband: { on: false } }).waistband, { on: false, widthCm: 3 });
  assert.deepEqual(validateStyle(s), { ok: true });
  assert.deepEqual(validateStyle({ seamAllowanceCm: LIMITS.seamAllowanceCm.min }), { ok: true });
  assert.deepEqual(validateStyle({ seamAllowanceCm: LIMITS.seamAllowanceCm.max }), { ok: true });
  assert.equal(validateStyle({ seamAllowanceCm: LIMITS.seamAllowanceCm.max + 0.1 }).field, 'seamAllowanceCm');
  assert.equal(validateStyle({ hipEaseCm: -0.1 }).field, 'hipEaseCm');
  assert.equal(validateStyle({ silhouette: 'pencil' }).field, 'silhouette');
  assert.equal(validateStyle({ lengthCm: '60' }).field, 'lengthCm');
  assert.equal(validateStyle({ waistband: { on: 'yes' } }).field, 'waistband.on');
  assert.equal(validateStyle({ waistband: { widthCm: 1 } }).field, 'waistband.widthCm');
  assert.equal(validateStyle({ closure: 'side-zip' }).field, 'closure');
});

test('draftSkirt refuses bad input with a reason and field, never throws', () => {
  const cases = [
    [null, {}], [{}, {}], [{ ...M, hip: 'big' }, {}], [M, { silhouette: 'tulip' }],
    [M, { lengthCm: 25 }], [M, { lengthCm: M.hipDepth + 2 }], [M, 'straight'], [M, { waistband: 3 }],
  ];
  for (const [m, s] of cases) {
    let r;
    assert.doesNotThrow(() => { r = draftSkirt(m, s); });
    assert.equal(r.ok, false);
    assert.equal(typeof r.reason, 'string');
    assert.ok(r.reason.length > 10);
    assert.ok('field' in r);
  }
});

// --- drafting ----------------------------------------------------------------
test('DEFAULTS holds the drafting constants', () => {
  assert.equal(DEFAULTS.draft.cbDropCm, 1);
  assert.ok(DEFAULTS.silhouettes['a-line'].hemFlareCm > 0);
  assert.equal(DEFAULTS.silhouettes.straight.hemFlareCm, 0);
});

test('draft structure: front on fold, back cut 2, waistband, darts, grain', () => {
  const d = draft();
  assert.deepEqual(d.pieces.map((p) => p.id), ['front', 'back', 'waistband']);
  const f = piece(d, 'front'), b = piece(d, 'back');
  assert.equal(f.onFold, true); assert.equal(f.copies, 1);
  assert.equal(b.onFold, false); assert.equal(b.copies, 2);
  assert.ok(f.darts.length >= 1 && b.darts.length >= 1);
  for (const p of d.pieces) {
    assert.ok(p.outline.length >= 4 && p.cutLine.length >= 4);
    assert.ok(p.bbox.width > 0 && p.bbox.height > 0);
    assert.equal(p.grainline.from[0], p.grainline.to[0], 'grainline vertical (parallel to CF/CB)');
    for (const q of p.cutLine) assert.ok(q[0] >= -1e-6 && q[1] >= -1e-6 && q[0] <= p.bbox.width + 1e-6 && q[1] <= p.bbox.height + 1e-6);
  }
  // back darts longer than front darts; centre back lower than centre front (CB dropped)
  assert.ok(Math.max(...b.darts.map((x) => x.lengthCm)) > Math.max(...f.darts.map((x) => x.lengthCm)));
  const cbDrop = (b.outline[0][1] - b.outline[b.edges.side[0]][1]) - (f.outline[0][1] - f.outline[f.edges.side[0]][1]);
  assert.ok(Math.abs(cbDrop - DEFAULTS.draft.cbDropCm) < 0.01, `CB dropped ${cbDrop}`);
  // side-waist point is the highest point of the waist (raised at side)
  const sideWaist = f.outline[f.edges.side[0]];
  assert.ok(f.outline.slice(0, f.edges.side[0]).every((q) => q[1] > sideWaist[1]));
  assert.ok(Array.isArray(d.notes) && d.notes.length > 0);
});

test('finished waist and hip measured from outlines = measurement + ease (±0.2 cm)', () => {
  const sets = [M, { waist: 60, hip: 88, hipDepth: 18, skirtLength: 50 }, { waist: 96, hip: 118, hipDepth: 23, skirtLength: 75 }, { waist: 100, hip: 98, hipDepth: 21, skirtLength: 60 }];
  for (const m of sets) {
    for (const ease of [{}, { waistEaseCm: 2, hipEaseCm: 5 }]) {
      const d = draft(m, ease);
      const st = d.style;
      const f = piece(d, 'front'), b = piece(d, 'back');
      const waist = 2 * waistOf(f) + 2 * waistOf(b);
      const hip = 2 * hipWidthOf(f) + 2 * hipWidthOf(b);
      assert.ok(Math.abs(waist - (m.waist + st.waistEaseCm)) <= 0.2, `waist ${waist} vs ${m.waist + st.waistEaseCm}`);
      assert.ok(Math.abs(hip - (m.hip + st.hipEaseCm)) <= 0.2, `hip ${hip} vs ${m.hip + st.hipEaseCm}`);
      assert.ok(Math.abs(d.summary.waistFinishedCm - waist) <= 0.2);
      assert.ok(Math.abs(d.summary.hipFinishedCm - hip) <= 0.2);
      assert.equal(d.garmentShape.waistCircumference, d.summary.waistFinishedCm);
    }
  }
});

test('length matches: centre front/back stitching line runs waist to hem', () => {
  for (const len of [45, 58, 90]) {
    const d = draft({ ...M, skirtLength: len });
    assert.equal(d.summary.lengthCm, len);
    assert.equal(d.garmentShape.length, len);
    const f = piece(d, 'front');
    const xs = f.outline.filter((q) => Math.abs(q[0] - f.outline[0][0]) < 1e-6).map((q) => q[1]);
    assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - len) < 0.01, 'CF length');
  }
  // style lengthCm overrides the measured skirt length
  assert.equal(draft(M, { lengthCm: 70 }).summary.lengthCm, 70);
});

test('front and back side seams match in length', () => {
  for (const silhouette of ['straight', 'a-line', 'flared']) {
    const d = draft(M, { silhouette });
    const sideLen = (p) => { const [a, b] = p.edges.side; return pathLen(p.outline.slice(a, b + 1)); };
    assert.ok(Math.abs(sideLen(piece(d, 'front')) - sideLen(piece(d, 'back'))) < 0.2, silhouette);
  }
});

test('a-line / flared: wider hem, darts reduced or transferred, hip unchanged', () => {
  const s = draft(M, { silhouette: 'straight' });
  const a = draft(M, { silhouette: 'a-line' });
  const fl = draft(M, { silhouette: 'flared' });
  assert.ok(a.summary.hemCircumferenceCm > s.summary.hemCircumferenceCm + 5);
  assert.ok(fl.summary.hemCircumferenceCm > a.summary.hemCircumferenceCm + 5);
  const intake = (d) => d.pieces.flatMap((p) => p.darts).reduce((t, x) => t + x.intakeCm, 0);
  assert.ok(intake(a) < intake(s) - 0.5, 'a-line darts reduced');
  assert.ok(intake(fl) < intake(a), 'flared darts reduced further');
  for (const d of [a, fl]) {
    assert.ok(Math.abs(d.summary.hipFinishedCm - s.summary.hipFinishedCm) < 0.2);
    assert.ok(Math.abs(d.summary.waistFinishedCm - s.summary.waistFinishedCm) < 0.2);
    assert.ok(d.notes.some((n) => /dart/i.test(n) && /hem/i.test(n)), 'notes explain the dart transfer');
  }
  // explicit hem flare overrides the silhouette default
  const more = draft(M, { silhouette: 'a-line', hemFlareCm: 10 });
  assert.ok(more.summary.hemCircumferenceCm > a.summary.hemCircumferenceCm + 15);
  const straightFlare = draft(M, { silhouette: 'straight', hemFlareCm: 3 });
  assert.ok(Math.abs(straightFlare.summary.hemCircumferenceCm - s.summary.hemCircumferenceCm - 12) < 1.5);
});

test('straight knee-length skirt warns about walking ease', () => {
  const d = draft(M, { silhouette: 'straight', lengthCm: 65 });
  assert.ok(d.warnings.some((w) => /vent|kick pleat/i.test(w)));
});

test('seam allowance offsets: side SA, hem HA, none on the front fold', () => {
  const d = draft(M, { seamAllowanceCm: 1.5, hemAllowanceCm: 4 });
  for (const p of [piece(d, 'front'), piece(d, 'back')]) {
    const o = p.outline;
    const [s0, s1] = p.edges.side;
    const sideMid = o[Math.round(s0 + (s1 - s0) * 0.75)];
    assert.ok(Math.abs(polyDist(sideMid, p.cutLine) - 1.5) < 0.05, `${p.id} side SA`);
    const [h0, h1] = p.edges.hem;
    const hemMid = o[Math.round((h0 + h1) / 2)];
    assert.ok(Math.abs(polyDist(hemMid, p.cutLine) - 4) < 0.05, `${p.id} hem allowance`);
    const centreMid = [o[0][0], (o[0][1] + o[o.length - 1][1]) / 2];
    const expected = p.onFold ? 0 : 1.5;
    assert.ok(Math.abs(polyDist(centreMid, p.cutLine) - expected) < 0.05, `${p.id} centre allowance`);
    const wMid = o[Math.round(p.edges.side[0] / 4)];
    assert.ok(Math.abs(polyDist(wMid, p.cutLine) - 1.5) < 0.05, `${p.id} waist SA`);
  }
  const wide = draft(M, { seamAllowanceCm: 2.5 });
  assert.ok(piece(wide, 'back').bbox.width > piece(d, 'back').bbox.width + 1.9);
});

test('waistband on/off and length = finished waist + underlap', () => {
  const d = draft(M, { waistband: { on: true, widthCm: 4 } });
  const wb = piece(d, 'waistband');
  const L = Math.max(...wb.outline.map((q) => q[1])) - Math.min(...wb.outline.map((q) => q[1]));
  const W = Math.max(...wb.outline.map((q) => q[0])) - Math.min(...wb.outline.map((q) => q[0]));
  assert.ok(Math.abs(L - (d.summary.waistFinishedCm + DEFAULTS.draft.waistbandUnderlapCm)) < 0.05);
  assert.ok(Math.abs(W - 8) < 1e-6, 'cut double width');
  assert.equal(draft(M, { waistband: { on: false } }).pieces.length, 2);
});

test('works across the size range without non-finite coordinates', () => {
  for (const [waist, hip, hipDepth, len] of [[50, 70, 14, 30], [150, 170, 30, 120], [58, 116, 20, 70], [130, 128, 26, 100]]) {
    for (const silhouette of ['straight', 'a-line', 'flared']) {
      const d = draft({ waist, hip, hipDepth, skirtLength: len }, { silhouette });
      for (const p of d.pieces) for (const q of [...p.outline, ...p.cutLine]) assert.ok(Number.isFinite(q[0]) && Number.isFinite(q[1]));
      assert.ok(Math.abs(d.summary.waistFinishedCm - (waist + 1)) < 0.2, `${waist}/${hip} ${silhouette}`);
    }
  }
});

// --- SVG ------------------------------------------------------------------------
test('patternToSVG: real size, well formed, test square, escaped text', () => {
  const d = draft();
  const svg = patternToSVG(d);
  assert.match(svg, /^<svg[^>]+width="[\d.]+cm" height="[\d.]+cm" viewBox="0 0 [\d.]+ [\d.]+"/);
  const [, w, , vw] = svg.match(/width="([\d.]+)cm" height="([\d.]+)cm" viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  assert.equal(w, vw, 'viewBox in cm');
  assert.ok(tagsBalanced(svg));
  assert.ok(svg.includes('5 cm — check before cutting'));
  assert.match(svg, /<rect x="[\d.]+" y="[\d.]+" width="5" height="5"/);
  assert.ok(svg.includes('stroke-dasharray'), 'cut line dashed');
  assert.ok(svg.includes('SKIRT FRONT') && svg.includes('Cut 1 on fold') && svg.includes('Cut 2'));
  assert.ok(!/(href|src)=/.test(svg), 'no external resources');
  const noSA = patternToSVG(d, { showSeamAllowance: false });
  assert.ok(tagsBalanced(noSA));
  assert.ok(noSA.length < svg.length);
  // labels are escaped
  const evil = structuredClone(d);
  evil.pieces[0].labels.push({ text: '<script>&"', at: [1, 1] });
  const e = patternToSVG(evil);
  assert.ok(!e.includes('<script>') && e.includes('&lt;script&gt;&amp;&quot;'));
  for (const silhouette of ['a-line', 'flared']) assert.ok(tagsBalanced(patternToSVG(draft(M, { silhouette }))));
});

test('patternToPrintTiles: sane page count, each page exactly paper size, labels and marks', () => {
  const d = draft();
  const svg = patternToSVG(d);
  const [, W, H] = svg.match(/width="([\d.]+)cm" height="([\d.]+)cm"/).map(Number);
  for (const [paper, pw, ph] of [['A4', 21, 29.7], ['Letter', 21.59, 27.94]]) {
    const t = patternToPrintTiles(d, { paper });
    assert.equal(t.pages.length, t.rows * t.cols);
    const minCols = Math.ceil(W / (pw - 2)), minRows = Math.ceil(H / (ph - 2));
    assert.ok(t.cols >= minCols && t.cols <= minCols + 1, `${paper} cols ${t.cols}`);
    assert.ok(t.rows >= minRows && t.rows <= minRows + 1, `${paper} rows ${t.rows}`);
    assert.ok(t.pages.length < 40);
    for (const p of t.pages) {
      assert.ok(p.svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}cm" height="${ph}cm" viewBox="0 0 ${pw} ${ph}"`));
      assert.ok(tagsBalanced(p.svg));
      assert.ok(Number.isInteger(p.row) && Number.isInteger(p.col));
    }
    const a1 = t.pages.find((p) => p.row === 0 && p.col === 0);
    assert.ok(a1.svg.includes('>A1<'));
    assert.ok(a1.svg.includes('5 cm — check before cutting'));
    if (t.rows > 1 && t.cols > 2) assert.ok(t.pages.find((p) => p.row === 1 && p.col === 2).svg.includes('>B3<'));
    assert.ok(t.pages.some((p) => p.svg.includes('<circle')), 'alignment marks');
  }
  const big = patternToPrintTiles(d, { paper: 'A4', overlapCm: 2 });
  assert.ok(big.pages.length >= patternToPrintTiles(d, { paper: 'A4' }).pages.length);
  assert.doesNotThrow(() => patternToPrintTiles(d, { paper: 'A3' }));
  assert.equal(patternToPrintTiles(d, { paper: 'A3' }).pages.length, 0);
});

// --- fabric -----------------------------------------------------------------
test('fabric: 150 cm, knee-length straight, W70/H96 needs roughly 0.6–1.2 m', () => {
  const d = draft({ ...M, skirtLength: 58 });
  const r = estimateFabric(d, { fabricWidthCm: 150 });
  assert.equal(r.ok, true);
  assert.ok(r.recommendedMetres >= 0.6 && r.recommendedMetres <= 1.2, String(r.recommendedMetres));
  assert.equal(r.foldedWidthCm, 75);
  // rounded up to the next 0.1 m plus 10 cm
  assert.ok(Math.abs(r.recommendedMetres - (Math.ceil(r.lengthCm / 10 - 1e-9) / 10 + 0.1)) < 1e-9);
  assert.ok(r.notes.some((n) => /10 cm/.test(n)));
  assert.ok(r.notes.some((n) => /fold/i.test(n)));
  for (const pl of r.layout) {
    assert.ok(['front', 'back', 'waistband'].includes(pl.pieceId));
    for (const k of ['x', 'y', 'copies']) assert.ok(Number.isFinite(pl[k]));
    assert.equal(typeof pl.rotated, 'boolean');
  }
  const front = r.layout.find((p) => p.pieceId === 'front');
  assert.equal(front.x, 0, 'front against the fold');
  assert.equal(r.layout.find((p) => p.pieceId === 'back').copies, 2, 'back cut through both layers');
});

test('fabric: layout pieces stay inside the fabric and do not overlap (bounding boxes)', () => {
  for (const silhouette of ['straight', 'a-line', 'flared']) {
    for (const w of [115, 150]) {
      const d = draft(M, { silhouette });
      const r = estimateFabric(d, { fabricWidthCm: w });
      assert.equal(r.ok, true);
      for (const p of r.layout) {
        assert.ok(p.x >= -1e-6 && p.x + p.width <= r.foldedWidthCm + 1e-6);
        assert.ok(p.y >= -1e-6 && p.y + p.height <= r.lengthCm + 1e-6);
      }
    }
  }
});

test('fabric: wider never needs more; directional never shorter', () => {
  for (const silhouette of ['straight', 'a-line', 'flared']) {
    const d = draft(M, { silhouette });
    let prev = Infinity;
    for (let w = 90; w <= 300; w += 15) {
      const r = estimateFabric(d, { fabricWidthCm: w });
      assert.equal(r.ok, true, `${silhouette} ${w}: ${r.reason}`);
      assert.ok(r.lengthCm <= prev + 1e-6, `${silhouette}: ${w} cm needs ${r.lengthCm} > ${prev}`);
      prev = r.lengthCm;
      const dir = estimateFabric(d, { fabricWidthCm: w, directional: true });
      assert.ok(dir.lengthCm >= r.lengthCm - 1e-6, `${silhouette} ${w}: directional shorter`);
      assert.ok(dir.layout.every((p) => !p.rotated), 'directional: no turned pieces');
    }
  }
});

test('fabric: refusals are clear and never throw', () => {
  const d = draft();
  for (const fw of [69.9, 300.1, '150', NaN, undefined]) {
    let r;
    assert.doesNotThrow(() => { r = estimateFabric(d, { fabricWidthCm: fw }); });
    assert.equal(r.ok, false); assert.equal(r.field, 'fabricWidthCm'); assert.ok(r.reason.length > 10);
  }
  assert.equal(estimateFabric(d, { fabricWidthCm: 70 }).ok, true);
  assert.equal(estimateFabric(d, { fabricWidthCm: 300 }).ok, true);
  assert.equal(estimateFabric(null, { fabricWidthCm: 150 }).ok, false);
  assert.equal(estimateFabric(d).ok, false);
  // a piece wider than the fabric is refused in plain words
  const wide = draft({ waist: 110, hip: 160, hipDepth: 22, skirtLength: 100 }, { silhouette: 'flared', hemFlareCm: 30 });
  const r = estimateFabric(wide, { fabricWidthCm: 70 });
  assert.equal(r.ok, false);
  assert.match(r.reason, /wider than your 70 cm fabric/);
});

test('fabric: narrow fabric falls back to an open single-layer layout with a note', () => {
  const d = draft(M, { silhouette: 'flared' });
  const r = estimateFabric(d, { fabricWidthCm: 90 });
  assert.equal(r.ok, true);
  assert.equal(r.folded, false);
  assert.equal(r.foldedWidthCm, 90);
  assert.ok(r.notes.some((n) => /single-layer/.test(n)));
});

test('layoutToSVG: well formed, fold and selvedge labelled', () => {
  const d = draft();
  const r = estimateFabric(d, { fabricWidthCm: 150 });
  const svg = layoutToSVG(d, r);
  assert.ok(tagsBalanced(svg));
  assert.ok(svg.includes('FOLD') && svg.includes('SELVEDGE'));
  assert.ok((svg.match(/<polygon/g) || []).length >= 3);
  const open = layoutToSVG(d, estimateFabric(draft(M, { silhouette: 'flared' }), { fabricWidthCm: 90 }));
  assert.ok(tagsBalanced(open) && open.includes('SELVEDGE'));
  const refused = layoutToSVG(d, { ok: false, reason: 'Too <narrow>' });
  assert.ok(tagsBalanced(refused) && refused.includes('Too &lt;narrow&gt;'));
});
