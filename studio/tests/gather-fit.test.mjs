// The gathered skirt length fit (BUILD §1, PLAN §6.1 "Fix skirt.js:969"): a gathered length is cut
// longer at the top and gathered into the join, so its top ring is still the join J. It used to report
// its cut top (1.5 J) as its zip, so the fit report said it would not zip onto the base.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/standard.js';
import { draftModule, draftOutfit } from '../js/garments/index.js';
import { moduleFit } from '../js/garment-mesh.js';

const m = { waist: 72, hip: 98, hipDepth: 20.5, height: 165, bust: 92 };

for (const silhouette of ['straight', 'a-line', 'flared']) {
  test(`a gathered ${silhouette} length keeps the join J at its top ring and zips onto the base`, () => {
    for (const band of ['B', 'D']) {
      const J = S.joinCircumference('skirt-length', band);
      const r = draftModule('skirt-length', { measurements: m, fit: { mode: 'band', band }, cut: { skirt: { length: 'knee', silhouette, folds: 'gathered' } } });
      assert.ok(r.ok, r.reason);
      const s3 = r.draft.shape3d;
      assert.equal(s3.rings[0].circ, J, `${band}: top ring is the join`);
      assert.equal(s3.gatherRatio, 1.5, 'the gathered fullness reaches the mesh as gatherRatio');
      assert.equal(r.draft.summary.gatherRatio, 1.5);
      assert.ok(s3.rings[1].circ > J, 'the fullness falls below the join');
      const f = moduleFit(r.draft, m, { hasBase: true, baseJoin: { circ: J, band, kind: 'skirt-base' } });
      assert.notEqual(f.status, 'mismatch', f.message);
      assert.match(f.message, new RegExp(`${J} cm zip`));
      const o = draftOutfit([{ kind: 'skirt-base', fit: { mode: 'band', band } }, { kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette, folds: 'gathered' } }, fit: { mode: 'band', band } }], { measurements: m, fabric: false });
      assert.ok(o.ok && o.joinsOk, JSON.stringify(o.joinChecks));
    }
  });
}

test('a smooth length is unchanged: no gatherRatio, top ring J', () => {
  const r = draftModule('skirt-length', { measurements: m, fit: { mode: 'band', band: 'B' }, cut: { skirt: { length: 'knee', silhouette: 'a-line' } } });
  assert.equal(r.draft.shape3d.rings[0].circ, 114);
  assert.equal(r.draft.shape3d.gatherRatio, undefined);
});
