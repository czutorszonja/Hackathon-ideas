// Tests for the SZUGAR lower-body garment modules — run: node --test studio/tests/garments-lower.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftSkirtBase, draftSkirtLength, SKIRT_DEFAULTS } from '../js/garments/skirt.js';
import { draftShortsBase, draftTrouserLeg, SHORTS_DEFAULTS, ZIP_SLOPE_DEG } from '../js/garments/shorts.js';
import { edgeLength, patternToSVG, patternToPrintTiles, estimateFabric, madeToMeasureJoinBand, COMMON_DEFAULTS, widthAtY } from '../js/garments/common.js';
import { FIT_BANDS, MODULE_KINDS, joinCircumference, ADJUST_RANGE_CM, DERIVED, bandFor } from '../js/standard.js';
import { readFileSync } from 'node:fs';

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
// The split waistband: front band (lap to lap) + one back band (or left and right
// back bands at a CB zip), each drawn with its length down the page; returns
// their finished lengths.
const waistbandIds = (d) => (d.adjusters[0].cbZip ? ['waistband-front', 'waistband-back-left', 'waistband-back-right'] : ['waistband-front', 'waistband-back']);
const waistbandLengths = (d) => waistbandIds(d).map((id) => {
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
    // the waistband pieces carry the finished waist + a lap at each side vent (+ the CB underlap with a CB zip)
    for (const d of [sb, sh]) {
      const total = waistbandLengths(d).reduce((a, b) => a + b, 0);
      const lap = d.adjusters[0].lapCm;
      const U = d.adjusters[0].cbZip ? COMMON_DEFAULTS.waistband.underlapCm : 0;
      assert.ok(Math.abs(total - (d.summary.waistCm + 2 * lap + U)) < 0.05, `${d.kind} waistband ${total}`);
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

test('made-to-measure join band follows the contract: the band your hip falls in, a band top included', () => {
  // the rule the designers' sites state and standard.js bandFor applies (top of band inclusive)
  for (let hip = 70; hip <= 144; hip += 0.5) {
    assert.equal(madeToMeasureJoinBand(hip + ADJUST_RANGE_CM / 2).band, bandFor({ hip }).ok ? bandFor({ hip }).band : 'A', `hip ${hip}`);
  }
  for (const b of FIT_BANDS) {
    // a hip exactly at a band top is in that band, so the skirt flares no more than it must
    const m = { ...M, hip: b.hip[1], waist: Math.min(b.hip[1] - 20, 110) };
    for (const kind of ['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg']) assert.equal(ok(kind, { mode: 'measure' }, {}, m).band, b.id, `${kind} hip ${b.hip[1]}`);
    const sb = ok('skirt-base', { mode: 'measure' }, {}, m);
    const band = ok('skirt-base', { mode: 'band', band: b.id }, {}, m);
    assert.ok(sb.summary.sideFlareFrontCm <= band.summary.sideFlareFrontCm + 0.05, `band ${b.id} top: made to measure flares ${sb.summary.sideFlareFrontCm} vs band ${band.summary.sideFlareFrontCm}`);
    // just above the top: the next band
    const next = FIT_BANDS[FIT_BANDS.indexOf(b) + 1];
    if (next) assert.equal(ok('skirt-base', { mode: 'measure' }, {}, { ...m, hip: b.hip[1] + 0.1 }).band, next.id);
  }
  assert.equal(madeToMeasureJoinBand(144 + ADJUST_RANGE_CM / 2).band, 'F');
  assert.equal(madeToMeasureJoinBand(144.1 + ADJUST_RANGE_CM / 2).ok, false);
  // the standard's own comment says the top is included, as bandFor does
  const std = readFileSync(new URL('../../standard/szugar-fit-standard.js', import.meta.url), 'utf8');
  assert.doesNotMatch(std, /\[min, max\)/);
  assert.match(std, /top included/);
  for (const copy of ['../js/standard.js', '../../designers/pipacs/js/standard.js', '../../designers/kavics/js/standard.js']) {
    assert.equal(readFileSync(new URL(copy, import.meta.url), 'utf8'), std, `${copy} is a byte-identical copy`);
  }
});

test('made-to-measure shorts and trouser legs move up a band when the thigh needs a bigger leg join; skirts do not', () => {
  // hip in band B (join 75 cm); the thigh needs 76 + 3 (it grows with the 5 cm room to grow) + 4 = 83 cm: band D (87)
  const m = { ...M, hip: 100, thigh: 76 };
  const sh = ok('shorts-base', { mode: 'measure' }, {}, m);
  const tl = ok('trouser-leg', { mode: 'measure' }, {}, m);
  assert.equal(sh.band, 'D');
  assert.equal(tl.band, 'D');
  assert.ok(sh.summary.legJoinCm - 76 - 3 >= 4);
  assert.ok(sh.notes.some((n) => /clear your thigh with room to grow/.test(n)), sh.notes.join(' | '));
  assert.ok(sh.notes.some((n) => /clear your thigh/.test(n)), sh.notes.join(' | '));
  assert.ok(tl.notes.some((n) => /clears your thigh/.test(n)), tl.notes.join(' | '));
  assert.ok(!sh.warnings.some((w) => /thigh/.test(w)));
  assert.equal(ok('skirt-base', { mode: 'measure' }, {}, m).band, 'B');
  assert.equal(ok('skirt-length', { mode: 'measure' }, {}, m).band, 'B');
  // an ordinary thigh keeps the hip's band
  assert.equal(ok('shorts-base', { mode: 'measure' }, {}, { ...m, thigh: 62 }).band, 'B');
});

test('made to measure keeps its 5 cm room to grow round a full thigh too, and says so honestly where band F cannot', async () => {
  const { mannequinProfile } = await import('../js/mannequin.js');
  const { bodyGirths, changedGirths, outfitFitReport } = await import('../js/garment-mesh.js');
  const { FIT_BANDS: BANDS } = await import('../js/standard.js');
  const { draftModule } = await import('../js/garments/index.js');
  for (const ratio of [0.62, 0.66, 0.7]) for (const height of [150, 180]) for (let hip = 84; hip <= 144; hip += 4) {
    const m = { height, bust: hip - 6, waist: hip - 26, hip, hipDepth: Math.round(height * 0.12), thigh: Math.round(hip * ratio * 10) / 10 };
    const base = draftModule('shorts-base', { measurements: m, fit: { mode: 'measure' } });
    if (!base.ok) continue;
    const legs = ok('trouser-leg', { mode: 'measure' }, { length: 'ankle', shape: 'wide' }, m);
    const prof = mannequinProfile({ heightCm: height, ...m }), g0 = bodyGirths(prof);
    const tag = `height ${height} hip ${hip} thigh ${m.thigh} band ${base.draft.band}`;
    const room = base.draft.warnings.find((w) => /room round your thigh/.test(w));
    if (base.draft.band !== BANDS[BANDS.length - 1].id) {
      // a bigger band exists, so the join is chosen to clear the grown thigh: fits at 0 and +5 cm, no warning
      assert.equal(room, undefined, `${tag}: ${room}`);
      for (const d of [0, 5]) {
        const rep = outfitFitReport([base.draft, legs], changedGirths(g0, d), { profile: prof, deltaCm: d });
        assert.ok(rep.every((r) => r.status === 'fits'), `${tag} +${d}: ${rep.map((r) => r.message).join(' | ')}`);
      }
    } else if (room) {
      // band F's leg join is the largest: the drafts say how much growth it does leave, in both modules
      assert.match(room, /grow only about [\d.]+ cm, not the full 5 cm/);
      assert.ok(legs.warnings.some((w) => /room round your thigh/.test(w)), tag);
    }
  }
  // the 3D advice never tells a made-to-measure visitor to re-draft into the band they already have
  const m = { height: 165, bust: 135, waist: 115, hip: 141, hipDepth: 20, thigh: 93.1 };
  const base = ok('shorts-base', { mode: 'measure' }, {}, m), legs = ok('trouser-leg', { mode: 'measure' }, {}, m);
  const prof = mannequinProfile({ heightCm: 165, ...m });
  const rep = outfitFitReport([base, legs], changedGirths(bodyGirths(prof), 5), { profile: prof, deltaCm: 5 });
  for (const r of rep) assert.doesNotMatch(r.message, /moves up to band F/, r.message);
});

test('a thigh bigger than the leg join is told plainly: won\'t fit, and which band or made to measure will', () => {
  const m = { ...M, hip: 112, waist: 86, thigh: 85 }; // band C join 81 cm
  for (const kind of ['shorts-base', 'trouser-leg']) {
    const d = ok(kind, { mode: 'band', band: 'C' }, {}, m);
    const w = d.warnings.find((x) => /thigh/.test(x));
    assert.ok(w, kind);
    assert.match(w, /smaller than your thigh \(85 cm\)/);
    assert.match(w, /won't fit/);
    assert.match(w, /Choose band E \(leg join 93 cm\) for the shorts and the legs together, or made to measure/);
  }
  // a thigh the same as the join: no room, so it won't fit (not 'leaves only 0 cm'), in both modules
  for (const kind of ['shorts-base', 'trouser-leg']) {
    const w = ok(kind, { mode: 'band', band: 'C' }, {}, { ...m, thigh: 81 }).warnings.find((x) => /thigh/.test(x));
    assert.match(w, /81 cm round, the same as your thigh \(81 cm\)/);
    assert.match(w, /won't fit/);
    assert.doesNotMatch(w, /leaves only 0 cm|smaller than/);
  }
  const snug = ok('trouser-leg', { mode: 'band', band: 'C' }, {}, { ...m, thigh: 78 }).warnings.find((x) => /thigh/.test(x));
  assert.match(snug, /leaves only 3 cm/);
  assert.match(snug, /band D/);
  // beyond band F's leg join: no band to suggest, said so
  const huge = ok('trouser-leg', { mode: 'band', band: 'F' }, {}, { ...m, hip: 140, waist: 110, thigh: 98 }).warnings.find((x) => /thigh/.test(x));
  assert.match(huge, /No band has a bigger leg join than band F/);
});

test('the hip has no adjuster (the join below it is fixed), and the notes and data say so honestly', () => {
  for (const kind of ['skirt-base', 'shorts-base']) {
    const top = ok(kind, { mode: 'band', band: 'C' }, {}, { ...M, waist: 86, hip: 113 });
    assert.ok(top.notes.some((n) => /hip has no adjuster/.test(n)), top.notes.join(' | '));
    assert.ok(top.notes.some((n) => /waist tabs adjust the waist .*the hip itself is cut as drafted/i.test(n)));
    const reach = top.adjusters[0].reach;
    assert.equal(reach.waistCm, 10); assert.equal(reach.hipCm, 0);
    assert.ok(reach.highHipCm > 0 && reach.highHipBelowWaistCm < top.summary.hipDepthCm);
    assert.deepEqual(top.summary.hipEaseCm, { atBandTop: 4, atBandBottom: 14 });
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
      // front band: one link button per side; ticks show the back band end at the 2.5 and 5 cm settings
      const wf = piece(d, 'waistband-front');
      const sides = wf.notches.map((n) => n[1]).filter((y, i, arr) => arr.indexOf(y) === i).sort((x, y) => x - y); // R side, CF, L side
      const btn = wf.marks.filter((m) => m.type === 'button').map((m) => m.at[1]).sort((x, y) => x - y);
      assert.equal(btn.length, 2);
      const pos = wf.marks.filter((m) => m.type === 'position').map((m) => m.at[1]).sort((x, y) => x - y);
      assert.equal(pos.length, 4);
      for (const [y, ref] of [[pos[0], sides[0] + 2.5], [pos[1], sides[0] + 5], [pos[2], sides[2] - 5], [pos[3], sides[2] - 2.5]]) assert.ok(Math.abs(y - ref) < 1e-6);
      // the tab: 3 buttonholes 2.5 cm apart; farthest hole reaches the button with no take-in, nearest at 5 cm take-in
      const tab = piece(d, 'tab');
      assert.equal(tab.copies, 2);
      const holes = tab.marks.filter((m) => m.type === 'buttonhole').map((m) => m.at[1]).sort((x, y) => x - y);
      assert.equal(holes.length, 3);
      assert.ok(Math.abs(holes[1] - holes[0] - 2.5) < 1e-6 && Math.abs(holes[2] - holes[1] - 2.5) < 1e-6);
      const seamIn = tab.notches[0][1];
      assert.ok(Math.abs((holes[2] - seamIn) - (btn[0] - sides[0])) < 1e-6, 'farthest hole meets the button at 0 take-in');
      assert.ok(Math.abs((holes[0] - seamIn) + 5 - (btn[0] - sides[0])) < 1e-6, 'nearest hole meets it at 5 cm take-in');
      // the button is never under the lapped back band (5 cm) plus the band-end allowance of the tab
      assert.ok(btn[0] - sides[0] > 5 + 1.5);
      // the back: tabs caught in its side ends
      const backs = waistbandIds(d).slice(1).map((id) => piece(d, id));
      assert.equal(backs.reduce((n, p) => n + p.marks.filter((m) => m.type === 'tab').length, 0), 2);
      if (a.cbZip) {
        assert.equal(piece(d, 'waistband-back-left').marks.filter((m) => m.type === 'buttonhole').length, 1);
        assert.equal(piece(d, 'waistband-back-right').marks.filter((m) => m.type === 'button').length, 1);
      }
      assert.ok(Math.abs(d.summary.waistSmallestCm - (d.summary.waistCm - 10)) < 0.01);
      // the side vents that let the waist lap: deep (a long side dart, not a beak), foot above the hip line
      assert.ok(a.ventDepthCm >= Math.min(14, d.summary.hipDepthCm - 3) - 1e-9 && a.ventDepthCm <= d.summary.hipDepthCm - 3 + 1e-9, `vent ${a.ventDepthCm}`);
      // the front piece shows where the lapped back vent edge lies at 2.5 and 5 cm take-in
      const fg = piece(d, 'front').guides.filter((g) => g.takeInCm);
      assert.deepEqual(fg.map((g) => g.takeInCm), [2.5, 5]);
      // the front lap's top is level with the side-waist point, not above it
      const fp = piece(d, 'front'), [l0] = fp.edges.lapTop;
      assert.ok(Math.abs(fp.outline[l0][1] - fp.outline[l0 + 1][1]) < 1e-3, 'lap top level');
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
    // inside legs: 6 cm to a rigid zip, nothing to ease over, so no fork drop: equal lengths
    assert.equal(SHORTS_DEFAULTS.base.backForkDropCm, 0);
    const dIn = edgeLength(piece(sh, 'front'), 'inseam') - edgeLength(piece(sh, 'back'), 'inseam');
    assert.ok(Math.abs(dIn) <= 0.05, `inside legs differ by ${dIn}`);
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
  assert.deepEqual(sb.rings.map((r) => r.d), [0, M.hipDepth, 36]); // the skirt-length join, 36 cm below the waist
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
    { measurements: { ...M, hipDepth: 33 }, fit: { mode: 'band', band: 'C' } },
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
      const skirtOnly = input && input.measurements && input.measurements.hipDepth === 33;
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
  assert.ok(svg.includes('SHORTS FRONT') && svg.includes('FRONT BAND') && svg.includes('BACK BAND'));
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
    // cocoon: volume cut into the panel (widest half-way down), gathered gently into the band
    assert.ok(Math.abs(s.widestCm - G.maxFactor.ankle * s.joinCm) < 0.01);
    assert.ok(s.gatherRatio >= 1.3 && s.gatherRatio <= 1.6, `gather ratio ${s.gatherRatio}`);
    const lower = edgeLength(piece(ank, 'front'), 'gather') + edgeLength(piece(ank, 'back'), 'gather');
    assert.ok(Math.abs(lower - s.gatheredEdgeCm) < 0.3, `gathered edge ${lower} vs ${s.gatheredEdgeCm}`);
    const fp = piece(ank, 'front'), bp = piece(ank, 'back');
    const top = fp.outline[fp.edges.join[0]][1];
    const widest = Math.max(...[0.3, 0.4, 0.5, 0.6].map((t) => widthAtY(fp.outline, top + t * (fp.bbox.height - 2 * SA)) + widthAtY(bp.outline, top + t * (bp.bbox.height - 2 * SA))));
    assert.ok(widest > s.joinCm + 15 && widest > lower + 15, `the panel swells (${widest}) above the join (${s.joinCm}) and its lower edge (${lower})`);
    const b = piece(ank, 'band');
    assert.equal(s.slitCm, G.slitCm);
    assert.ok(Math.abs(b.bbox.height - 2 * SA - (s.bandCm + G.bandUnderlapCm)) < 0.01, 'band = circumference + underlap');
    assert.equal(b.marks.filter((m) => m.type === 'button').length, 1);
    assert.equal(b.marks.filter((m) => m.type === 'buttonhole').length, 1);
    // 3D: widest at the swell, then in to the band
    const maxRing = Math.max(...ank.shape3d.rings.map((r) => r.circ));
    assert.ok(Math.abs(maxRing - s.widestCm) < 0.01);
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
    // an ankle hem sits just above the top of the foot: 0.065 x height, scaled with a measured waist-to-floor
    assert.ok(Math.abs(a.hemFromWaistCm - (wtf - G.ankleHemAboveFloorFromHeight * wtf / G.waistToFloorFromHeight)) < 0.01);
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

test('shorts and trouser legs are one trouser cut at the zip: both cross the join at the zip angle, no corner, no vase', () => {
  const degOf = (a, b) => Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI; // signed, from vertical (+ = to larger x going down)
  const segsOf = (p, e) => { const o = p.outline, n = o.length, out = []; for (let i = 0; i < n; i++) if (p.edgeTags[i] === e) out.push([o[i], o[(i + 1) % n]]); return out; };
  // a seam's segments ordered top to bottom, each [upper, lower]
  const down = (p, e) => segsOf(p, e).map(([a, b]) => (a[1] <= b[1] ? [a, b] : [b, a])).sort((s, t) => s[0][1] - t[0][1]);
  // angle toward the crease (grainline x), + = in toward the crease going down
  const inward = (p, [a, b]) => { const gx = p.grainline.from[0]; return degOf(a, b) * (a[0] > gx ? -1 : 1); };
  const Z = ZIP_SLOPE_DEG;
  const heights = [152, 168, 188];
  for (const fit of FITS) for (const height of heights) {
    const m = { ...M, height };
    const sh = ok('shorts-base', fit, {}, m);
    assert.equal(sh.summary.zipSlopeDeg, Z);
    const shortsEnd = {};
    for (const k of ['front', 'back']) {
      const p = piece(sh, k);
      const side = down(p, 'side'), ins = down(p, 'inseam');
      shortsEnd[k] = { side: inward(p, side[side.length - 1]), inseam: inward(p, ins[ins.length - 1]) };
      // zip-off trousers: the shorts already slope in toward the knee at the join
      for (const e of ['side', 'inseam']) assert.ok(Math.abs(shortsEnd[k][e] - Z) < 0.3, `shorts ${k} ${e} reaches the join at ${shortsEnd[k][e].toFixed(2)}°, not ${Z}°`);
      // the shorts' side seam is smooth from the hip down (no corner)
      for (let i = 1; i < side.length; i++) {
        if (side[i][0][1] < sh.summary.hipDepthCm) continue;
        assert.ok(Math.abs(degOf(...side[i]) - degOf(...side[i - 1])) < 5, `shorts ${k} side seam corner at ${side[i][0].map((v) => v.toFixed(1))}`);
      }
    }
    // and it barely swells past the join point below the hip
    assert.ok(sh.summary.sideBulgeCm < 0.6, `side seam bulge ${sh.summary.sideBulgeCm}`);
    for (const options of optionSets('trouser-leg')) {
      const tl = ok('trouser-leg', fit, options, m);
      const tag = `${JSON.stringify(options)} ${fitName(fit)} h${height}`;
      for (const k of ['front', 'back']) {
        const p = piece(tl, k);
        const side = down(p, 'side'), ins = down(p, 'inseam');
        // no corner at the zip: the leg leaves on the shorts' line
        assert.ok(Math.abs(inward(p, side[0]) - shortsEnd[k].side) < 1, `${tag} ${k}: side seam turns ${(inward(p, side[0]) - shortsEnd[k].side).toFixed(2)}° at the zip`);
        assert.ok(Math.abs(inward(p, ins[0]) - shortsEnd[k].inseam) < 1, `${tag} ${k}: inside leg turns ${(inward(p, ins[0]) - shortsEnd[k].inseam).toFixed(2)}° at the zip`);
        // smooth all the way down: no corner anywhere (turns under 6° between ≤ 0.8 cm segments,
        // a curve no tighter than about 8 cm radius, even round the knee of a short flared leg)
        for (let i = 1; i < side.length; i++) {
          const turn = Math.abs(degOf(...side[i]) - degOf(...side[i - 1]));
          assert.ok(turn < 6, `${tag} ${k}: side seam turns ${turn.toFixed(1)}° at ${side[i][0].map((v) => v.toFixed(1))}`);
        }
        // no funnel: a straight or wide leg never slopes more than 35° (F, 152 cm tall, is the steepest)
        if (options.shape === 'straight' || options.shape === 'wide') {
          for (const s of side) assert.ok(Math.abs(degOf(...s)) < 35, `${tag} ${k}: side seam slopes ${degOf(...s).toFixed(1)}°`);
        }
      }
      assert.ok(tl.summary.zipTurnDeg <= 0.5, `${tag}: ${tl.summary.zipTurnDeg}° at the zip`);
      // front and back seams trued: same length
      const len = (p, e) => segsOf(p, e).reduce((a, [u, v]) => a + Math.hypot(v[0] - u[0], v[1] - u[1]), 0);
      for (const e of ['side', 'inseam']) assert.ok(Math.abs(len(piece(tl, 'front'), e) - len(piece(tl, 'back'), e)) < 0.05, `${tag} ${e} trued`);
      const legNote = tl.notes.find((n) => /no corner at the zip/.test(n));
      assert.ok(legNote, tag);
      // the note says which way the leg goes: never 'narrows' for a leg that only widens
      if (options.shape === 'flared' && options.length === 'knee') assert.ok(/widens/.test(legNote) && !/narrows/.test(legNote), `${tag}: ${legNote}`);
      if (options.shape === 'straight' && options.length === 'knee') assert.ok(/narrows/.test(legNote), `${tag}: ${legNote}`);
    }
  }
  for (const fit of FITS) {
    // a full-length leg is shaped on Aldrich's knee line: half-way from the crotch line to the floor, less 5 cm
    const st = ok('trouser-leg', fit, { length: 'ankle', shape: 'straight' });
    const crotch = st.summary.hemFromWaistCm - st.summary.lengthCm - SHORTS_DEFAULTS.base.inseamCm;
    const wtf = SHORTS_DEFAULTS.leg.waistToFloorFromHeight * M.height;
    assert.ok(Math.abs(st.summary.kneeLineCm - (crotch + (wtf - crotch) / 2 - 5 - (crotch + 6))) < 0.05, `knee line ${st.summary.kneeLineCm}`);
    // a straight leg is straight below the knee: hem 2 cm narrower than the knee
    assert.ok(Math.abs(st.summary.kneeCm - st.summary.hemCm - 2) < 0.01, `straight knee ${st.summary.kneeCm} hem ${st.summary.hemCm}`);
    // a knee-length straight leg narrows gently: hem 0.8 x the join, not a funnel in the big bands
    const kn = ok('trouser-leg', fit, { length: 'knee', shape: 'straight' });
    assert.ok(Math.abs(kn.summary.hemCm - 0.8 * kn.summary.joinCm) < 0.01, `knee hem ${kn.summary.hemCm}`);
  }
  // the old notes are gone
  assert.ok(!ok('shorts-base', FITS[1]).notes.some((n) => /end square to the join/.test(n)));
});
test('skirt base: front and back flare alike below the hip; the join is split like the hip line', () => {
  const x = SKIRT_DEFAULTS.base.joinFrontExtraCm;
  for (const fit of [...ALL_BANDS, { mode: 'measure' }]) {
    const sb = ok('skirt-base', fit), J = sb.summary.joinCm;
    assert.ok(Math.abs(sb.summary.sideFlareFrontCm - sb.summary.sideFlareBackCm) < 0.05, `flare ${sb.summary.sideFlareFrontCm}/${sb.summary.sideFlareBackCm}`);
    assert.ok(Math.abs(edgeLength(piece(sb, 'front'), 'join') - (J / 4 + x)) < 0.01);
    assert.ok(Math.abs(edgeLength(piece(sb, 'back'), 'join') - (J / 4 - x)) < 0.01);
    assert.ok(Math.abs(sb.joins[0].frontCm - (J / 2 + 2 * x)) < 0.01 && Math.abs(sb.joins[0].backCm - (J / 2 - 2 * x)) < 0.01);
    for (const options of optionSets('skirt-length')) {
      const sl = ok('skirt-length', fit, options);
      for (const k of ['front', 'back']) assert.ok(Math.abs(edgeLength(piece(sl, k), 'join') - edgeLength(piece(sb, k), 'join')) < 0.01, `${k} ${JSON.stringify(options)}`);
      assert.deepEqual([sl.joins[0].frontCm, sl.joins[0].backCm], [sb.joins[0].frontCm, sb.joins[0].backCm]);
    }
  }
});

test('no CB zip when the side vents pass the hip; a short CB zip when they cannot', () => {
  for (const kind of ['skirt-base', 'shorts-base']) {
    for (const fit of FITS) {
      const d = ok(kind, fit);
      assert.equal(d.adjusters[0].cbZip, false, `${kind} ${fitName(fit)} pull-on ${d.summary.pullOnCm}`);
      assert.equal(d.summary.cbZipCm, 0);
      const bodyHip = fit.mode === 'band' ? band(fit.band).hip[1] : M.hip;
      assert.ok(d.summary.pullOnCm >= bodyHip + COMMON_DEFAULTS.vent.pullOnEaseCm);
      assert.ok(piece(d, 'waistband-back') && !piece(d, 'waistband-back-left'));
      assert.ok(d.notes.some((n) => /No CB zip/.test(n)));
    }
  }
  // a deep hip line: the vent foot is far above it and too small to pass the hip
  const deep = ok('skirt-base', FITS[1], {}, { ...M, hipDepth: 26 });
  assert.equal(deep.adjusters[0].cbZip, true);
  assert.ok(deep.summary.cbZipCm > 10);
  assert.ok(piece(deep, 'waistband-back-left') && piece(deep, 'waistband-back-right'));
  assert.ok(deep.notes.some((n) => /CB zip:/.test(n)));
});

test('edge ranges name one contiguous run of segments each', () => {
  const kinds = { 'skirt-base': [{}], 'shorts-base': [{}], 'skirt-length': optionSets('skirt-length'), 'trouser-leg': optionSets('trouser-leg') };
  for (const [kind, sets] of Object.entries(kinds)) for (const options of sets) {
    for (const p of ok(kind, FITS[1], options).pieces) {
      for (const [e, [a, b]] of Object.entries(p.edges)) {
        assert.ok(a < b && b <= p.outline.length, `${p.id} ${e}`);
        for (let i = 0; i < p.edgeTags.length; i++) assert.equal(p.edgeTags[i] === e, i >= a && i < b, `${p.id} edge ${e} segment ${i}`);
      }
      assert.deepEqual(Object.keys(p.edges).sort(), [...new Set(p.edgeTags)].sort());
    }
  }
});
