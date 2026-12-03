// Founder check 3 (relay run, 3 Dec): "the neckline from photo 2" was a strapless top edge with a
// peak over each bust and a dip at centre front. The 3D drew every strapless edge straight across,
// so the borrowed neckline did not show. A strapless neck with curve 0.6 to 1 is now a sweetheart
// edge in 3D, and its Fashionpedia term says so.
import test from 'node:test';
import assert from 'node:assert/strict';
import { designNeck } from '../js/mesh-cuts.js';
import * as D from '../js/design-spec.js';

const fit = { s: 1, bustY: 119, neckBaseY: 140 };
// the top edge height at (x, front): the y where f changes sign
const edgeAt = (neck, x, z = 10) => {
  let lo = 100; let hi = 145;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (neck.f(x, m, z) > 0) hi = m; else lo = m; }
  return (lo + hi) / 2;
};

test('strapless curve 0.8: peaks over the bust rise above the edge at centre front; the back stays straight', () => {
  const flat = designNeck(fit, { style: 'strapless' });
  const sweet = designNeck(fit, { style: 'strapless', curve: 0.8 });
  assert.equal(sweet.topEdge, 'strapless');
  const cf = edgeAt(sweet, 0); const peak = edgeAt(sweet, 8.5);
  assert.ok(peak - cf >= 5, `peak ${peak.toFixed(1)} vs CF ${cf.toFixed(1)}`);
  assert.ok(Math.abs(edgeAt(flat, 0) - edgeAt(flat, 8.5)) < 0.2, 'curve 0 stays straight across');
  assert.ok(Math.abs(edgeAt(sweet, 0, -10) - edgeAt(flat, 0, -10)) < 1e-6, 'the back edge is unchanged');
});

test('a sweetheart strapless edge is named sweetheart (neckline); a straight one straight across (neck)', () => {
  const look = (curve) => [{ kind: 'bodice', cut: { neck: { style: 'strapless', ...(curve == null ? {} : { curve }) }, shoulder: { style: 'none', armlets: true } } }];
  assert.ok(D.fashionpediaTerms(look(0.8)).includes('sweetheart (neckline)'));
  assert.ok(!D.fashionpediaTerms(look(0.8)).includes('straight across (neck)'));
  assert.ok(D.fashionpediaTerms(look()).includes('straight across (neck)'));
  assert.ok(D.VOCAB_TEXT.includes('peaked strapless=strapless curve'));
});
