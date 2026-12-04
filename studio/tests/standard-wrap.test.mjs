// Fit Standard 0.2: the wrap zip (BUILD §3). The formula is checked against the line drafted on the
// SZUGAR skirt base at the top of every band, the halves are equal, the join is one-sided, and the
// four copies of the standard are byte-identical.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as S from '../js/standard.js';
import { draftModule } from '../js/garments/index.js';

const md5 = (rel) => createHash('md5').update(readFileSync(new URL(`../../${rel}`, import.meta.url))).digest('hex');
const topOf = (b) => ({ waist: b.waist[1], hip: b.hip[1], hipDepth: 20.5, height: 168 });

test('the four copies of the standard are identical and say 0.2', () => {
  const files = ['standard/szugar-fit-standard.js', 'studio/js/standard.js', 'designers/pipacs/js/standard.js', 'designers/kavics/js/standard.js'];
  assert.equal(new Set(files.map(md5)).size, 1);
  assert.equal(S.STANDARD_VERSION, '0.2');
});

test('JOINS["wrap-zip"], the wrap kind, the lip and the waist lap are §3 exactly', () => {
  const J = S.JOINS['wrap-zip'];
  assert.equal(J.name, 'Wrap zip');
  assert.equal(J.sided, true);
  assert.equal(J.halves, 2);
  assert.equal(J.hipDropCm, 3);
  assert.equal(J.waistDropCm, 7.5);
  assert.equal(J.lowPointDegFromSideSeam, 22);
  assert.equal(J.highPoint, 'opposite');
  assert.match(J.fastening, /two separating zips/);
  assert.match(J.fastening, /1\.2 cm piped flap/);
  assert.deepEqual(S.MODULE_KINDS['skirt-base'].optionalJoins, ['wrap-zip']);
  assert.deepEqual(S.MODULE_KINDS['skirt-base'].hemLipCm, [0, 4]);
  assert.deepEqual(S.MODULE_KINDS['wrap-extension'], { role: 'extension', attachesAt: 'wrap-zip', sides: ['left', 'right'] });
  assert.equal(S.WAIST_LAP.snaps, 4);
  assert.equal(S.WAIST_LAP.depthCm, 1.5);
  assert.deepEqual(S.WAIST_LAP.at, ['CF', 'CB', 'front princess ×2']);
  // the skirt-length join is unchanged (collective skirt lengths still mate)
  assert.deepEqual(S.FIT_BANDS.map((b) => S.joinCircumference('skirt-length', b.id)), [104, 114, 124, 134, 144, 154]);
});

test('canJoin: sided joins need the same hip; existing joins unchanged; carriesJoin knows the optional join', () => {
  assert.deepEqual(S.canJoin({ join: 'wrap-zip', band: 'A', side: 'left' }, { join: 'wrap-zip', band: 'A', side: 'right' }), { ok: false, code: 'side', reason: "Wrap zip on the wearer's left and right hips differ." });
  assert.equal(S.canJoin({ join: 'wrap-zip', band: 'A', side: 'left' }, { join: 'wrap-zip', band: 'B', side: 'left' }).code, 'band');
  assert.equal(S.canJoin({ join: 'wrap-zip', band: 'A', side: 'left' }, { join: 'wrap-zip', band: 'A', side: 'left' }).ok, true);
  assert.equal(S.canJoin({ join: 'skirt-length', band: 'A' }, { join: 'trouser-leg', band: 'A' }).code, 'place');
  assert.equal(S.canJoin({ join: 'skirt-length', band: 'C' }, { join: 'skirt-length', band: 'C' }).ok, true);
  assert.equal(S.carriesJoin('skirt-base', 'wrap-zip'), false);
  assert.equal(S.carriesJoin('skirt-base', 'wrap-zip', ['wrap-zip']), true);
  assert.equal(S.carriesJoin('wrap-extension', 'wrap-zip'), true);
  assert.equal(S.carriesJoin('skirt-base', 'skirt-length'), true);
});

test('the formula is within 0.5 cm of the line drafted at the top of every band, halves equal within 0.3 cm', () => {
  for (const b of S.FIT_BANDS) {
    const Z = S.joinCircumference('wrap-zip', b.id);
    assert.equal(Z * 2, Math.round(Z * 2), `${b.id}: rounded to 0.5 cm`);
    for (const side of ['left', 'right']) {
      const r = draftModule('skirt-base', { measurements: topOf(b), fit: { mode: 'band', band: b.id }, cut: { wrapZip: side } });
      assert.ok(r.ok, `${b.id} ${side}: ${r.reason}`);
      const w = r.draft.shape3d.wrapZip;
      assert.ok(Math.abs(w.naturalCm - Z) <= 0.5, `band ${b.id}: drafted ${w.naturalCm} cm, formula ${Z} cm`);
      assert.equal(w.lengthCm, Z);
      assert.ok(Math.abs(w.halves.front.lengthCm - w.halves.back.lengthCm) <= 0.3, `${b.id} halves ${w.halves.front.lengthCm} / ${w.halves.back.lengthCm}`);
      assert.ok(Math.abs(w.halves.front.lengthCm + w.halves.back.lengthCm - Z) <= 0.05, `${b.id}: the halves make the zip`);
      assert.equal(w.high.dCm, 7.5);
      assert.ok(Math.abs(w.low.dCm - (20.5 + 3)) <= 0.5, `${b.id}: low point ${w.low.dCm} cm, hip + 3 = 23.5`);
      assert.equal(w.low.angleDeg, side === 'left' ? 68 : 292);
      assert.equal(w.high.angleDeg, side === 'left' ? 248 : 112);
      const wrap = r.draft.joins.find((j) => j.join === 'wrap-zip');
      assert.deepEqual([wrap.side, wrap.hip, wrap.circumferenceCm], ['provides', side, Z]);
      // the skirt-length join stays the first join the base provides
      assert.equal(r.draft.joins[0].join, 'skirt-length');
    }
  }
});

test('a base without a wrap zip provides none, and its draft is unchanged by the standard', () => {
  const b = S.FIT_BANDS[0];
  const plain = draftModule('skirt-base', { measurements: topOf(b), fit: { mode: 'band', band: 'A' } });
  assert.deepEqual(plain.draft.joins.map((j) => j.join), ['skirt-length']);
  assert.equal(plain.draft.shape3d.wrapZip, undefined);
  assert.equal(plain.draft.reversible, true);
});
