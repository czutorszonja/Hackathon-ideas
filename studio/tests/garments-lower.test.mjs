// Tests for the SZUGAR lower-body garment modules — run: node --test studio/tests/garments-lower.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSkirtBase, draftSkirtLength, SKIRT_DEFAULTS } from '../js/garments/skirt.js';
import { draftShortsBase, draftTrouserLeg, SHORTS_DEFAULTS } from '../js/garments/shorts.js';
import { edgeLength, patternToSVG, patternToPrintTiles, estimateFabric } from '../js/garments/common.js';
import { FIT_BANDS, MODULE_KINDS, joinCircumference, ADJUST_RANGE_CM } from '../js/standard.js';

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
    // the waistband carries the finished waist + underlap
    const wb = piece(sb, 'waistband');
    assert.ok(Math.abs(wb.bbox.width - 2 * 1.5 - (sb.summary.waistCm + 3)) < 0.05);
  }
  const mtm = ok('skirt-base', { mode: 'measure' });
  assert.ok(Math.abs(mtm.summary.waistCm - (M.waist + ADJUST_RANGE_CM / 2 + sbE.waistEaseCm)) < 0.05);
  assert.ok(Math.abs(mtm.summary.hipCm - (M.hip + ADJUST_RANGE_CM / 2 + sbE.hipEaseCm)) < 0.05);
  assert.equal(mtm.band, 'B'); // waist 77, hip 103 -> band B joins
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
      const wb = piece(d, 'waistband');
      assert.equal(wb.marks.filter((m) => m.type === 'tab').length, 2);
      // 3 positions each side + the CB button
      assert.equal(wb.marks.filter((m) => m.type === 'button').length, 7);
      const tab = piece(d, 'tab');
      assert.equal(tab.copies, 2);
      assert.equal(tab.marks.filter((m) => m.type === 'buttonhole').length, 1);
      assert.ok(Math.abs(d.summary.waistSmallestCm - (d.summary.waistCm - 10)) < 0.01);
    }
  }
  for (const kind of ['skirt-length', 'trouser-leg']) assert.deepEqual(ok(kind, FITS[1]).adjusters, []);
});

test('side seams (and inside legs) of front and back match in length within 0.3 cm', () => {
  for (const fit of FITS) {
    const sb = ok('skirt-base', fit);
    assert.ok(Math.abs(edgeLength(piece(sb, 'front'), 'side') - edgeLength(piece(sb, 'back'), 'side')) <= 0.3);
    const sh = ok('shorts-base', fit);
    assert.ok(Math.abs(edgeLength(piece(sh, 'front'), 'side') - edgeLength(piece(sh, 'back'), 'side')) <= 0.3);
    assert.ok(Math.abs(edgeLength(piece(sh, 'front'), 'inseam') - edgeLength(piece(sh, 'back'), 'inseam')) <= 0.3);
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
      const skirtOnly = input && input.measurements && input.measurements.hipDepth === 29;
      if (fn === draftSkirtBase || !skirtOnly) {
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
