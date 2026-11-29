// Tests for the SZUGAR lower-body garment modules — run: node --test studio/tests/garments-lower.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSkirtBase, draftSkirtLength, SKIRT_DEFAULTS } from '../js/garments/skirt.js';
import { draftShortsBase, draftTrouserLeg, SHORTS_DEFAULTS } from '../js/garments/shorts.js';
import { edgeLength, patternToSVG, patternToPrintTiles, estimateFabric, madeToMeasureJoinBand, COMMON_DEFAULTS } from '../js/garments/common.js';
import { FIT_BANDS, MODULE_KINDS, joinCircumference, ADJUST_RANGE_CM, DERIVED } from '../js/standard.js';

const M = { bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 };
const FITS = [{ mode: 'band', band: 'A' }, { mode: 'band', band: 'C' }, { mode: 'band', band: 'F' }, { mode: 'measure' }];
const ALL_BANDS = FIT_BANDS.map((b) => ({ mode: 'band', band: b.id }));
const fitName = (f) => (f.mode === 'band' ? `band ${f.band}` : 'made to measure');

const DRAFT = {
  'skirt-base': draftSkirtBase, 'skirt-length': draftSkirtLength,
  'shorts-base': draftShortsBase, 'trouser-leg': draftTrouserLeg,
};
function optionSets(kind) {
  const k = MODULE_KINDS[kind];
  if (!k.lengths) return [{}];
  const out = [];
  for (const length of k.lengths) for (const shape of k.shapes) out.push({ length, shape });
  return out;
}
const ok = (kind, fit, options = {}, measurements = M) => {
  const r = DRAFT[kind]({ measurements, fit, options, allowances: { seamAllowanceCm: 1.5, hemAllowanceCm: 3 } });
  assert.equal(r.ok, true, `${kind} ${fitName(fit)} ${JSON.stringify(options)}: ${r.reason}`);
  return r.draft;
};
const piece = (d, suffix) => d.pieces.find((p) => p.id.endsWith('/' + suffix));
const band = (id) => FIT_BANDS.find((b) => b.id === id);
const pointInPoly = (p, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
};
const SA = 1.5;
// The split waistband: front band (lap to lap) + left and right back bands, each
// drawn with its length down the page; returns their finished lengths.
const waistbandLengths = (d) => ['waistband-front', 'waistband-back-left', 'waistband-back-right'].map((id) => {
  const p = piece(d, id);
  assert.ok(p, id);
  assert.ok(Math.abs(p.bbox.width - 2 * SA - COMMON_DEFAULTS.waistband.widthCm) < 0.01, `${id} width`);
  return p.bbox.height - 2 * SA;
});

test('every lower kind x option x band A, C, F and made to measure drafts a complete reversible module', () => {
  for (const kind of Object.keys(DRAFT)) {
    for (const options of optionSets(kind)) {
      for (const fit of FITS) {
        const d = ok(kind, fit, options);
        assert.equal(d.kind, kind);
        assert.equal(d.reversible, true);
        assert.equal(d.fitMode, fit.mode);
        assert.match(d.band, /^[A-F]$/);
        if (fit.mode === 'band') assert.equal(d.band, fit.band);
        assert.ok(d.pieces.length >= 2);
        for (const p of d.pieces) {
          assert.equal(p.fabric, 'both', p.id);
          assert.match(p.cut, /in each fabric/, p.id);
          assert.ok(p.copies >= 1 && Number.isInteger(p.copies));
          assert.ok(p.outline.length >= 4 && p.cutLine.length >= 4);
          assert.ok(p.bbox.width > 0 && p.bbox.height > 0);
          assert.ok(p.grainline && p.grainline.from && p.grainline.to);
          for (const pt of p.cutLine) assert.ok(Number.isFinite(pt[0]) && Number.isFinite(pt[1]));
          assert.ok(p.labels.length > 0);
        }
        assert.ok(d.shape3d && d.shape3d.type, 'shape3d');
        assert.ok(Array.isArray(d.notes) && d.notes.length > 0);
        assert.ok(Array.isArray(d.warnings));
        assert.ok(d.summary && typeof d.summary === 'object');
      }
    }
  }
});

test('join circumferences equal the standard exactly, on provider and extension, for every band', () => {
  for (const fit of [...ALL_BANDS, { mode: 'measure' }]) {
    const sb = ok('skirt-base', fit), sh = ok('shorts-base', fit);
    const J1 = joinCircumference('skirt-length', sb.band), J2 = joinCircumference('trouser-leg', sh.band);
    assert.deepEqual(sb.joins.map((j) => [j.join, j.side, j.circumferenceCm, j.zipLengthCm]), [['skirt-length', 'provides', J1, J1]]);
    assert.deepEqual(sh.joins.map((j) => [j.join, j.side, j.circumferenceCm, j.zipLengthCm]), [['trouser-leg', 'provides', J2, J2]]);
    // measured on the stitching lines
    const sbEdge = 2 * edgeLength(piece(sb, 'front'), 'join') + 2 * edgeLength(piece(sb, 'back'), 'join');
    assert.ok(Math.abs(sbEdge - J1) < 0.01, `skirt base join ${sbEdge} vs ${J1}`);
    const shEdge = edgeLength(piece(sh, 'front'), 'join') + edgeLength(piece(sh, 'back'), 'join');
    assert.ok(Math.abs(shEdge - J2) < 0.01, `shorts leg opening ${shEdge} vs ${J2}`);
    for (const options of optionSets('skirt-length')) {
      const sl = ok('skirt-length', fit, options);
      assert.equal(sl.band, sb.band);
      assert.equal(sl.joins[0].side, 'attaches');
      assert.equal(sl.joins[0].circumferenceCm, J1);
      const top = 2 * (edgeLength(piece(sl, 'front'), 'join') + edgeLength(piece(sl, 'back'), 'join'));
      assert.ok(Math.abs(top - J1) < 0.01, `skirt length top ${top} vs ${J1} ${JSON.stringify(options)}`);
      // each half piece is a quarter: side seams line up with the base
      assert.ok(Math.abs(edgeLength(piece(sl, 'front'), 'join') - edgeLength(piece(sb, 'front'), 'join')) < 0.01);
    }
    for (const options of optionSets('trouser-leg')) {
      const tl = ok('trouser-leg', fit, options);
      assert.equal(tl.joins[0].circumferenceCm, J2);
      const top = edgeLength(piece(tl, 'front'), 'join') + edgeLength(piece(tl, 'back'), 'join');
      assert.ok(Math.abs(top - J2) < 0.01, `trouser leg top ${top} vs ${J2}`);
      // front/back split matches the shorts so side seams and inside legs line up
      assert.ok(Math.abs(edgeLength(piece(tl, 'front'), 'join') - edgeLength(piece(sh, 'front'), 'join')) < 0.01);
    }
  }
});

test('finished waist and hip at the top of the band = band top + ease; made to measure = girth + 5 + ease', () => {
  const sbE = SKIRT_DEFAULTS.base, shE = SHORTS_DEFAULTS.base;
  for (const fit of ALL_BANDS) {
    const b = band(fit.band);
    const sb = ok('skirt-base', fit), sh = ok('shorts-base', fit);
    assert.ok(Math.abs(sb.summary.waistCm - (b.waist[1] + sbE.waistEaseCm)) < 0.05, `skirt waist ${sb.summary.waistCm}`);
    assert.ok(Math.abs(sb.summary.hipCm - (b.hip[1] + sbE.hipEaseCm)) < 0.05, `skirt hip ${sb.summary.hipCm}`);
    assert.ok(Math.abs(sh.summary.waistCm - (b.waist[1] + shE.waistEaseCm)) < 0.05, `shorts waist ${sh.summary.waistCm}`);
    assert.ok(Math.abs(sh.summary.hipCm - (b.hip[1] + shE.hipEaseCm)) < 0.05, `shorts hip ${sh.summary.hipCm}`);
    assert.deepEqual(sb.draftGirths, { waist: b.waist[1], hip: b.hip[1] });
    // the three waistband pieces carry the finished waist + a lap at each side vent + the CB underlap
    for (const d of [sb, sh]) {
      const total = waistbandLengths(d).reduce((a, b) => a + b, 0);
      const lap = d.adjusters[0].lapCm;
      assert.ok(Math.abs(total - (d.summary.waistCm + 2 * lap + COMMON_DEFAULTS.waistband.underlapCm)) < 0.05, `${d.kind} waistband ${total}`);
      assert.ok(Math.abs(d.summary.waistbandLengthCm - total) < 0.05);
    }
  }
  const mtm = ok('skirt-base', { mode: 'measure' });
  assert.ok(Math.abs(mtm.summary.waistCm - (M.waist + ADJUST_RANGE_CM / 2 + sbE.waistEaseCm)) < 0.05);
  assert.ok(Math.abs(mtm.summary.hipCm - (M.hip + ADJUST_RANGE_CM / 2 + sbE.hipEaseCm)) < 0.05);
  assert.equal(mtm.band, 'B'); // hip 98 + 5 = 103 -> nearest top-of-band hip 104 -> band B joins
});

test('made to measure picks its join band from the hip alone, so bases stay skirt and trouser blocks', () => {
  // bodies whose waist and hip fall in different bands (apple, ordinary UK 10/12, pear)
  const bodies = [
    { waist: 76, hip: 96 }, { waist: 88, hip: 100 }, { waist: 98, hip: 100 }, { waist: 64, hip: 112 },
    { waist: 104, hip: 108 }, { waist: 60, hip: 88 }, { waist: 112, hip: 138 },
  ];
  for (const b of bodies) {
    const m = { ...M, ...b };
    const hipG = b.hip + ADJUST_RANGE_CM / 2;
    const expectBand = madeToMeasureJoinBand(hipG).band;
    const sb = ok('skirt-base', { mode: 'measure' }, {}, m);
    assert.equal(sb.band, expectBand, `skirt base band for ${JSON.stringify(b)}`);
    // the join is the nearest standard one to the finished hip: 1–11 cm bigger
    const over = sb.summary.joinCm - sb.summary.hipCm;
    assert.ok(over >= 1 - 1e-9 && over <= 11 + 1e-9, `join - hip ${over} for ${JSON.stringify(b)}`);
    assert.ok(sb.summary.sideFlareFrontCm <= 3.5 && sb.summary.sideFlareBackCm <= 3.5, `flare ${sb.summary.sideFlareFrontCm}/${sb.summary.sideFlareBackCm} for ${JSON.stringify(b)}`);
    assert.ok(!sb.warnings.some((w) => /flare/.test(w)), sb.warnings.join(' | '));
    const sh = ok('shorts-base', { mode: 'measure' }, {}, m);
    assert.equal(sh.band, expectBand);
    const thigh = DERIVED.thigh(m);
    const ease = sh.summary.legJoinCm - thigh;
    assert.ok(ease >= 4 && ease <= 20, `thigh ease ${ease} for ${JSON.stringify(b)}`);
    // extensions drafted made to measure for the same body use the same band
    assert.equal(ok('trouser-leg', { mode: 'measure' }, {}, m).band, expectBand);
    assert.equal(ok('skirt-length', { mode: 'measure' }, {}, m).band, expectBand);
  }
  // beyond band F: refused with a reason that does not tell you to choose made to measure
  const big = draftSkirtBase({ measurements: { ...M, waist: 120, hip: 150 }, fit: { mode: 'measure' } });
  assert.equal(big.ok, false);
  assert.doesNotMatch(big.reason, /Choose made to measure/);
  assert.match(big.reason, /band F/);
});

test('the hip has no adjuster, and the notes say so honestly', () => {
  for (const kind of ['skirt-base', 'shorts-base']) {
    const top = ok(kind, { mode: 'band', band: 'C' }, {}, { ...M, waist: 86, hip: 113 });
    assert.ok(top.notes.some((n) => /hip has no adjuster/.test(n)), top.notes.join(' | '));
    assert.ok(top.notes.some((n) => /waist tabs adjust the waist only/i.test(n)));
    // near the bottom of the band the hip sits relaxed: say so
    const low = ok(kind, { mode: 'band', band: 'C' }, {}, { ...M, waist: 80, hip: 105 });
    assert.ok([...low.notes, ...low.warnings].some((n) => /nothing takes the hip in/.test(n)));
    // made to measure: the hip is cut close (girth + 5) and called room to grow
    const mtm = ok(kind, { mode: 'measure' });
    assert.ok(mtm.notes.some((n) => /hip is not adjustable/.test(n)));
  }
});

test('bases carry side button-tab adjusters drawn on the waistband', () => {
  for (const kind of ['skirt-base', 'shorts-base']) {
    for (const fit of FITS) {
      const d = ok(kind, fit);
      assert.equal(d.adjusters.length, 1);
      const a = d.adjusters[0];
      assert.equal(a.id, 'waist-tabs');
      assert.equal(a.takesInCm, 10);
      assert.equal(a.positions, 3);
      assert.equal(a.spacingCm, 2.5);
      // front band: 3 tab button positions at each side, 2.5 cm apart
      const wf = piece(d, 'waistband-front');
      const btn = wf.marks.filter((m) => m.type === 'button').map((m) => m.at[1]).sort((x, y) => x - y);
      assert.equal(btn.length, 6);
      for (const [i, j] of [[0, 1], [1, 2], [3, 4], [4, 5]]) assert.ok(Math.abs(btn[j] - btn[i] - 2.5) < 1e-6);
      // each back band carries a tab at its side end; CB buttonhole on the left, button on the right underlap
      const bl = piece(d, 'waistband-back-left'), br = piece(d, 'waistband-back-right');
      assert.equal(bl.marks.filter((m) => m.type === 'tab').length + br.marks.filter((m) => m.type === 'tab').length, 2);
      assert.equal(bl.marks.filter((m) => m.type === 'buttonhole').length, 1);
      assert.equal(br.marks.filter((m) => m.type === 'button').length, 1);
      const tab = piece(d, 'tab');
      assert.equal(tab.copies, 2);
      assert.equal(tab.marks.filter((m) => m.type === 'buttonhole').length, 1);
      assert.ok(Math.abs(d.summary.waistSmallestCm - (d.summary.waistCm - 10)) < 0.01);
      // the side vents that let the waist lap: open edges on both pieces, a lap on the front
      assert.ok(a.ventDepthCm >= 6 && a.ventDepthCm <= d.summary.hipDepthCm - 3 + 1e-9);
      assert.ok(piece(d, 'front').edges.vent && piece(d, 'back').edges.vent && piece(d, 'front').edges.lapTop);
      assert.ok(Math.abs(edgeLength(piece(d, 'back'), 'vent') - a.ventDepthCm) < 0.05);
      assert.match(a.construction, /split at the side seams/);
    }
  }
  for (const kind of ['skirt-length', 'trouser-leg']) assert.deepEqual(ok(kind, FITS[1]).adjusters, []);
});

test('side seams (and inside legs) of front and back match in length within 0.3 cm', () => {
  for (const fit of FITS) {
    const sb = ok('skirt-base', fit);
    assert.ok(Math.abs(edgeLength(piece(sb, 'front'), 'side') - edgeLength(piece(sb, 'back'), 'side')) <= 0.3);
    // side seams: measured down the closed seam (vent edge + side), front lap excluded
    const sideOf = (p, isFront) => edgeLength(p, 'side') + (isFront ? 0 : edgeLength(p, 'vent'));
    const ventDepth = sb.adjusters[0].ventDepthCm;
    assert.ok(Math.abs(sideOf(piece(sb, 'front'), true) + ventDepth - sideOf(piece(sb, 'back'), false)) <= 0.3, 'skirt base side seams');
    const sh = ok('shorts-base', fit);
    const vd2 = sh.adjusters[0].ventDepthCm;
    assert.ok(Math.abs(sideOf(piece(sh, 'front'), true) + vd2 - sideOf(piece(sh, 'back'), false)) <= 0.3, 'shorts side seams');
    // inside legs: the back fork is dropped (Aldrich), so the back inside leg is that much shorter and is eased on
    const drop = SHORTS_DEFAULTS.base.backForkDropCm;
    const dIn = edgeLength(piece(sh, 'front'), 'inseam') - edgeLength(piece(sh, 'back'), 'inseam');
    assert.ok(drop >= 0.5 && drop <= 1);
    assert.ok(Math.abs(dIn - drop) <= 0.15, `inside legs differ by ${dIn}, fork drop ${drop}`);
    for (const options of optionSets('skirt-length')) {
      const sl = ok('skirt-length', fit, options);
      assert.ok(Math.abs(edgeLength(piece(sl, 'front'), 'side') - edgeLength(piece(sl, 'back'), 'side')) <= 0.3);
    }
    for (const options of optionSets('trouser-leg')) {
      const tl = ok('trouser-leg', fit, options);
      for (const e of ['side', 'inseam']) {
        assert.ok(Math.abs(edgeLength(piece(tl, 'front'), e) - edgeLength(piece(tl, 'back'), e)) <= 0.3, `${e} ${JSON.stringify(options)}`);
      }
    }
  }
});

test('crotch seams are sensible', () => {
  for (const fit of [...ALL_BANDS, { mode: 'measure' }]) {
    const s = ok('shorts-base', fit).summary;
    assert.ok(s.frontExtensionCm > 3 && s.backExtensionCm > s.frontExtensionCm, 'back crotch extension longer than front');
    assert.ok(s.backCrotchCm > s.frontCrotchCm, 'back crotch seam longer than front');
    assert.ok(s.crotchLengthCm > 2 * s.riseCm + 5 && s.crotchLengthCm < 2 * s.riseCm + 30, `crotch length ${s.crotchLengthCm} for rise ${s.riseCm}`);
    assert.ok(s.riseCm > s.hipDepthCm);
    assert.equal(s.inseamCm, 6);
  }
  // a measured body rise is used as given (+1 cm crotch ease)
  const d = ok('shorts-base', FITS[1], {}, { ...M, bodyRise: 27 });
  assert.equal(d.summary.riseCm, 28);
  assert.equal(d.summary.bodyRiseMeasured, true);
  // pieces: the crotch extension reaches past the centre line
  const sh = ok('shorts-base', FITS[1]);
  const f = piece(sh, 'front');
  assert.ok(f.edges.crotch && f.edges.inseam && f.edges.join && f.edges.side && f.edges.waist);
});

test('lengths and shapes are ordered sensibly', () => {
  const C = FITS[1];
  const sl = (length, shape) => ok('skirt-length', C, { length, shape }).summary;
  assert.ok(sl('knee', 'a-line').totalLengthFromWaistCm < sl('midi', 'a-line').totalLengthFromWaistCm);
  assert.ok(sl('midi', 'a-line').totalLengthFromWaistCm < sl('maxi', 'a-line').totalLengthFromWaistCm);
  assert.ok(sl('midi', 'straight').hemCm < sl('midi', 'a-line').hemCm && sl('midi', 'a-line').hemCm < sl('midi', 'flared').hemCm);
  assert.equal(sl('midi', 'straight').hemCm, sl('midi', 'straight').joinCm);
  assert.ok(sl('maxi', 'straight').slitCm > 0 && sl('knee', 'straight').slitCm === 0);
  assert.equal(ok('skirt-length', C, { length: 'knee', shape: 'a-line' }, { ...M, skirtLength: 62 }).summary.totalLengthFromWaistCm, 62);
  const flared = ok('skirt-length', C, { length: 'maxi', shape: 'flared' });
  assert.equal(piece(flared, 'front').onFold, false); // too wide for the fold: CF seam
  assert.equal(piece(ok('skirt-length', C, { length: 'maxi', shape: 'a-line' }), 'front').onFold, true);
  const tl = (length, shape) => ok('trouser-leg', C, { length, shape });
  assert.ok(tl('knee', 'wide').summary.lengthCm < tl('ankle', 'wide').summary.lengthCm);
  assert.ok(tl('ankle', 'straight').summary.hemCm < tl('ankle', 'flared').summary.hemCm);
  assert.ok(tl('ankle', 'straight').summary.kneeCm < tl('ankle', 'wide').summary.kneeCm);
  const bal = tl('ankle', 'balloon');
  assert.ok(piece(bal, 'band'), 'balloon has an ankle band');
  assert.ok(bal.summary.bandCm < bal.summary.joinCm);
  assert.equal(bal.shape3d.rings[bal.shape3d.rings.length - 1].circ, bal.summary.bandCm);
});

test('shape3d follows the contract', () => {
  const C = FITS[1];
  const sb = ok('skirt-base', C).shape3d;
  assert.equal(sb.type, 'tube'); assert.equal(sb.anchor, 'waist');
  assert.deepEqual(sb.rings.map((r) => r.d), [0, M.hipDepth, 30]);
  assert.equal(sb.rings[2].circ, joinCircumference('skirt-length', 'C'));
  const sl = ok('skirt-length', C, { length: 'midi', shape: 'flared' }).shape3d;
  assert.equal(sl.anchor, 'join:skirt-length'); assert.equal(sl.rings[0].d, 0); assert.equal(sl.rings[0].circ, joinCircumference('skirt-length', 'C'));
  assert.equal(sl.shape, 'flared');
  const sh = ok('shorts-base', C).shape3d;
  for (const k of ['waistCirc', 'hipCirc', 'hipDepth', 'riseCm', 'legJoinCirc']) assert.ok(sh[k] > 0, k);
  assert.equal(sh.type, 'shorts'); assert.equal(sh.inseamCm, 6); assert.equal(sh.legJoinCirc, joinCircumference('trouser-leg', 'C'));
  const tl = ok('trouser-leg', C, { length: 'ankle', shape: 'flared' }).shape3d;
  assert.equal(tl.type, 'leg'); assert.equal(tl.anchor, 'join:trouser-leg'); assert.equal(tl.rings[0].circ, joinCircumference('trouser-leg', 'C'));
});

test('refusals return {ok:false} with a reason and never throw', () => {
  const bad = [
    undefined, null, 'skirt', 42, {},
    { measurements: null },
    { measurements: { waist: 72 } },
    { measurements: { ...M, waist: 'x' } },
    { measurements: { ...M, hip: 400 } },
    { measurements: { ...M, hipDepth: 29 }, fit: { mode: 'band', band: 'C' } },
    { measurements: M, fit: { mode: 'band', band: 'Z' } },
    { measurements: M, fit: { mode: 'tight' } },
    { measurements: M, fit: 'C' },
    { measurements: { ...M, waist: 125, hip: 150 }, fit: { mode: 'measure' } },
    { measurements: M, fit: FITS[1], allowances: { seamAllowanceCm: 9 } },
    { measurements: M, fit: FITS[1], allowances: 'wide' },
  ];
  for (const fn of Object.values(DRAFT)) {
    for (const input of bad) {
      let r;
      assert.doesNotThrow(() => { r = fn(input); });
      // a hip line too close to the skirt join: both skirt modules refuse it (they are worn together)
      const skirtOnly = input && input.measurements && input.measurements.hipDepth === 29;
      if (fn === draftSkirtBase || fn === draftSkirtLength || !skirtOnly) {
        assert.equal(r.ok, false, `${fn.name} ${JSON.stringify(input)}`);
        assert.equal(typeof r.reason, 'string');
        assert.ok(r.reason.length > 10);
      }
    }
  }
  for (const [fn, options] of [[draftSkirtLength, { length: 'mini' }], [draftSkirtLength, { shape: 'tulip' }], [draftTrouserLeg, { length: 'capri' }], [draftTrouserLeg, { colour: 'red' }], [draftSkirtLength, 'long']]) {
    const r = fn({ measurements: M, fit: FITS[1], options });
    assert.equal(r.ok, false); assert.match(r.field, /^options/);
  }
});

test('patterns render to real-size SVG, print tiles and a fabric layout', () => {
  const d = ok('shorts-base', FITS[1]);
  const svg = patternToSVG(d);
  assert.match(svg, /^<svg[^>]*width="[\d.]+cm"/);
  assert.ok(svg.includes('SHORTS FRONT') && svg.includes('WAISTBAND'));
  const t = patternToPrintTiles(d, { paper: 'A4' });
  assert.equal(t.ok, true); assert.equal(t.pages.length, t.rows * t.cols);
  assert.equal(patternToPrintTiles(d, { paper: 'A3' }).ok, false);
  const f = estimateFabric(d, { fabricWidthCm: 140 });
  assert.equal(f.ok, true); assert.ok(f.recommendedMetres > 0.5 && f.recommendedMetres < 3);
});

test('every lower piece has its grainline down the page, as the cutting layout lays it', () => {
  for (const kind of Object.keys(DRAFT)) for (const options of optionSets(kind)) for (const fit of [FITS[0], FITS[2]]) {
    for (const p of ok(kind, fit, options).pieces) {
      const g = p.grainline;
      assert.ok(Math.abs(g.from[0] - g.to[0]) < 1e-6 && Math.abs(g.to[1] - g.from[1]) > 1.5, `${kind} ${p.id} grainline`);
      // waistband and ankle-band pieces are long and narrow: length down the page
      if (/band/.test(p.id)) assert.ok(p.bbox.height > p.bbox.width, `${p.id} drawn lengthwise`);
    }
  }
});

test('trouser-leg labels sit inside the stitching line, even where the leg tapers', () => {
  for (const options of optionSets('trouser-leg')) for (const fit of FITS) {
    const d = ok('trouser-leg', fit, options);
    for (const kind of ['front', 'back']) {
      const p = piece(d, kind);
      for (const l of p.labels.filter((x) => /SIDE SEAM|INSIDE LEG/.test(x.text))) {
        assert.ok(pointInPoly(l.at, p.outline), `${JSON.stringify(options)} ${fitName(fit)} ${kind}: "${l.text}" at ${l.at}`);
      }
    }
  }
});

test('balloon legs spread to the gathered edge and the ankle band laps and buttons over its slit', () => {
  for (const fit of FITS) {
    const ank = ok('trouser-leg', fit, { length: 'ankle', shape: 'balloon' });
    const s = ank.summary, G = SHORTS_DEFAULTS.leg.balloon;
    assert.ok(Math.abs(s.gatheredEdgeCm - G.hemFactor * s.joinCm) < 0.01);
    const lower = edgeLength(piece(ank, 'front'), 'gather') + edgeLength(piece(ank, 'back'), 'gather');
    assert.ok(Math.abs(lower - s.gatheredEdgeCm) < 0.3, `gathered edge ${lower} vs ${s.gatheredEdgeCm}`);
    assert.ok(lower > s.joinCm + 5, 'the panel widens below the join');
    const b = piece(ank, 'band');
    assert.equal(s.slitCm, G.slitCm);
    assert.ok(Math.abs(b.bbox.height - 2 * SA - (s.bandCm + G.bandUnderlapCm)) < 0.01, 'band = circumference + underlap');
    assert.equal(b.marks.filter((m) => m.type === 'button').length, 1);
    assert.equal(b.marks.filter((m) => m.type === 'buttonhole').length, 1);
    // 3D: the puff is the gathered edge, no wider
    const maxRing = Math.max(...ank.shape3d.rings.map((r) => r.circ));
    assert.ok(Math.abs(maxRing - s.gatheredEdgeCm) < 0.01);
    const knee = ok('trouser-leg', fit, { length: 'knee', shape: 'balloon' });
    const kb = piece(knee, 'band');
    assert.equal(knee.summary.slitCm, 0);
    assert.ok(Math.abs(kb.bbox.height - 2 * SA - knee.summary.bandCm) < 0.01, 'closed knee band has no underlap');
  }
});

test('knee lengths come from one source: a measured waist-to-floor, or height', () => {
  const G = SHORTS_DEFAULTS.leg;
  for (const wtf of [95, 100, 110]) {
    const m = { ...M, waistToFloor: wtf };
    const t = ok('trouser-leg', FITS[1], { length: 'knee', shape: 'straight' }, m).summary;
    assert.ok(Math.abs(t.hemFromWaistCm - (wtf * (1 - G.kneeCentreShareOfWtf) + G.kneeHemBelowKneeCm)) < 0.01, `trouser knee ${t.hemFromWaistCm} for wtf ${wtf}`);
    const a = ok('trouser-leg', FITS[1], { length: 'ankle', shape: 'straight' }, m).summary;
    assert.ok(Math.abs(a.hemFromWaistCm - (wtf - G.ankleHemAboveFloorCm)) < 0.01);
    const k = ok('skirt-length', FITS[1], { length: 'knee', shape: 'a-line' }, m).summary;
    assert.ok(Math.abs(k.totalLengthFromWaistCm - SKIRT_DEFAULTS.length.kneeFromWaistToFloor * wtf) < 0.01, `skirt knee ${k.totalLengthFromWaistCm}`);
  }
  // a short waist-to-floor: refused with a positive, honest distance, never "-0.4 cm"
  const r = draftTrouserLeg({ measurements: { ...M, height: 165, waistToFloor: 80 }, fit: FITS[1], options: { length: 'knee', shape: 'straight' } });
  if (!r.ok) assert.doesNotMatch(r.reason, /-\d/);
  // a measured skirtLength far beyond the knee is not used as the knee length
  const long = ok('skirt-length', FITS[1], { length: 'knee', shape: 'a-line' }, { ...M, skirtLength: 110 });
  assert.ok(long.summary.totalLengthFromWaistCm < 70);
  assert.ok(long.notes.some((n) => /not a knee length/.test(n)));
});

test('trouser legs warn about a snug thigh too, like the shorts base', () => {
  const m = { ...M, thigh: 80 };
  const tl = ok('trouser-leg', FITS[1], { length: 'ankle', shape: 'straight' }, m);
  const sh = ok('shorts-base', FITS[1], {}, m);
  assert.ok(tl.warnings.some((w) => /thigh/.test(w)), tl.warnings.join(' | '));
  assert.ok(sh.warnings.some((w) => /thigh/.test(w)));
  assert.ok(!ok('trouser-leg', FITS[1], { length: 'ankle', shape: 'straight' }).warnings.some((w) => /thigh/.test(w)));
});
