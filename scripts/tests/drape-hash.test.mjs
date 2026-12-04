// The shipped Lode drapes were baked on today's colliders (BUILD §1 #10, package 3A): re-exporting
// the body, the bodice and the mini bases from the current studio code gives the hashes recorded in
// studio/media/hero/drapes.json, and every shipped file matches its sha256. A change to the
// mannequin, the bodice, the mini base or the wrap-zip geometry fails this test until the bake is
// re-run (scripts/drape/run.sh; in wave 5, package 5A).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBake } from '../drape/check.mjs';
import { exportBand, bandTopBody } from '../drape/export-body.mjs';
import { FIT_BANDS } from '../../studio/js/standard.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAN = path.join(ROOT, 'studio/media/hero/drapes.json');

test('re-export from the current studio code gives the manifest\'s body, bodice and base hashes; shipped files match', () => {
  assert.ok(fs.existsSync(MAN), 'studio/media/hero/drapes.json is shipped');
  const res = checkBake(MAN);
  const bad = res.filter((r) => !r.ok);
  assert.equal(bad.length, 0, bad.map((r) => `${r.what}: ${r.detail}`).join('; '));
  const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
  const shipped = man.variants.filter((v) => v.url).length + (man.clasp ? 1 : 0);
  assert.ok(shipped >= 5, `${shipped} shipped files`);
  assert.equal(res.length, 2 * 4 + shipped, `checked ${res.length} items`);
});

test('the export is the stage\'s own build: luxe and workshop bases agree, the sample base is the exported one, band B is the top of band B', () => {
  const B = bandTopBody('B');
  const fb = FIT_BANDS.find((b) => b.id === 'B');
  assert.deepEqual([B.bust, B.waist, B.hip], [fb.bust[1], fb.waist[1], fb.hip[1]]);
  const ex = exportBand('A');   // throws if luxe/workshop differ by > 0.01 cm or the sample base differs
  for (const side of ['left', 'right']) {
    const z = ex.info.bases[side];
    assert.ok(z.luxeWorkshopMaxDiffCm <= 0.01);
    assert.ok(Math.abs(z.halves.front - z.halves.back) <= 0.3, `${side}: halves ${z.halves.front}/${z.halves.back}`);
    assert.ok(z.post.aboveLowCm >= 2, `${side}: post ${z.post.aboveLowCm} cm above the low point`);
  }
  assert.equal(Object.keys(ex.info.outlines).length, 4);
});
