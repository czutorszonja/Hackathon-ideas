// Tests for the SZUGAR module registry and outfit builder — run: node --test studio/tests/garments-outfit.test.mjs
// index.js imports the upper-body modules (bodice.js, sleeve.js) written separately;
// if they are not there yet these tests are skipped rather than failing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MODULE_KINDS, joinCircumference } from '../js/standard.js';

let G = null, why = '';
try {
  G = await import('../js/garments/index.js');
} catch (err) {
  if (err && err.code === 'ERR_MODULE_NOT_FOUND' && /(bodice|sleeve)\.js/.test(String(err.message))) why = `upper-body module missing: ${err.message}`;
  else throw err;
}
const skip = G ? false : why;

const M = { bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 };
const C = { mode: 'band', band: 'C' };

test('MODULES lists the six standard kinds with their options and defaults', { skip }, () => {
  const { MODULES, KINDS } = G;
  assert.deepEqual(Object.keys(MODULES).sort(), Object.keys(MODULE_KINDS).sort());
  assert.deepEqual([...KINDS].sort(), Object.keys(MODULE_KINDS).sort());
  for (const [kind, spec] of Object.entries(MODULES)) {
    assert.equal(spec.role, MODULE_KINDS[kind].role);
    assert.equal(typeof spec.label, 'string');
    for (const [name, allowed] of Object.entries(spec.options)) assert.ok(allowed.includes(spec.defaults[name]), `${kind}.${name}`);
  }
  assert.deepEqual(MODULES['skirt-length'].options, { length: MODULE_KINDS['skirt-length'].lengths, shape: MODULE_KINDS['skirt-length'].shapes });
  assert.deepEqual(MODULES['trouser-leg'].options, { length: MODULE_KINDS['trouser-leg'].lengths, shape: MODULE_KINDS['trouser-leg'].shapes });
  assert.deepEqual(MODULES.bodice.options, { neckline: MODULE_KINDS.bodice.necklines });
  assert.deepEqual(MODULES.sleeve.options, { length: MODULE_KINDS.sleeve.lengths, shape: MODULE_KINDS.sleeve.shapes });
});

test('draftModule routes every lower kind, fills default options and never throws', { skip }, () => {
  const { draftModule } = G;
  for (const kind of ['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg']) {
    const r = draftModule(kind, { measurements: M, fit: C });
    assert.equal(r.ok, true, r.reason);
    assert.equal(r.draft.kind, kind);
  }
  assert.deepEqual(draftModule('skirt-length', { measurements: M, fit: C }).draft.options, { length: 'midi', shape: 'a-line' });
  for (const [kind, input] of [['cape', {}], ['skirt-length', { measurements: M, options: { length: 'mini' } }], ['skirt-base', { measurements: M, options: { length: 'knee' } }],
    ['shorts-base', null], ['trouser-leg', 'x'], [undefined, undefined], ['skirt-base', { measurements: M, fit: { mode: 'band', band: 'G' } }]]) {
    let r;
    assert.doesNotThrow(() => { r = draftModule(kind, input); });
    assert.equal(r.ok, false, `${kind} ${JSON.stringify(input)}`);
    assert.equal(typeof r.reason, 'string');
  }
  for (const kind of ['bodice', 'sleeve']) assert.doesNotThrow(() => draftModule(kind, { measurements: M, fit: C }));
});

test('a matched outfit passes its join checks and estimates fabric for both faces', { skip }, () => {
  const o = G.draftOutfit([
    { kind: 'skirt-base' }, { kind: 'skirt-length', options: { length: 'maxi', shape: 'flared' } },
    { kind: 'shorts-base' }, { kind: 'trouser-leg', options: { length: 'ankle', shape: 'balloon' } },
  ], { measurements: M, fit: C, fabricWidthCm: 140, directional: true });
  assert.equal(o.ok, true, o.reason);
  assert.equal(o.drafts.length, 4);
  assert.equal(o.joinChecks.length, 2);
  assert.ok(o.joinChecks.every((j) => j.ok), JSON.stringify(o.joinChecks));
  assert.equal(o.joinsOk, true);
  assert.deepEqual(o.joinChecks.map((j) => [j.a, j.b, j.join]), [['skirt-base', 'skirt-length', 'skirt-length'], ['shorts-base', 'trouser-leg', 'trouser-leg']]);
  assert.equal(o.joinChecks[0].circumferenceCm.a, joinCircumference('skirt-length', 'C'));
  assert.deepEqual(o.missing, []);
  const f = o.fabric;
  assert.equal(f.ok, true, f.reason);
  assert.ok(f.perFace.side1.recommendedMetres > 1 && f.perFace.side2.recommendedMetres > 1);
  assert.ok(Math.abs(f.recommendedMetres - (f.perFace.side1.recommendedMetres + f.perFace.side2.recommendedMetres)) < 1e-9);
  assert.ok(f.perFace.side1.lengthCm >= f.perFace.side2.lengthCm - 1e-6, 'a directional print never needs less than the plain side');
  assert.equal(f.perFace.side1.directional, true);
  assert.equal(f.perFace.side2.directional, false);
  assert.ok(o.leftovers.areaCm2 > 0);
  assert.equal(o.leftovers.largestRectCm.length, 2);
  assert.equal(typeof o.leftovers.charityIdea, 'string');
  assert.ok(o.leftovers.charityIdea.length > 20);
  // honest: one rectangle makes an unlined tote (body + straps), never 'a lined tote'
  assert.doesNotMatch(o.leftovers.charityIdea, /\blined tote/i);
  // all pieces render together
  const svg = G.patternToSVG(o);
  for (const t of ['SKIRT BASE FRONT', 'SKIRT LENGTH BACK', 'SHORTS BACK', 'TROUSER LEG FRONT', 'ANKLE BAND']) assert.ok(svg.includes(t), t);
  assert.match(G.layoutToSVG(o, f.perFace.side1), /^<svg/);
  const tiles = G.patternToPrintTiles(o, { paper: 'Letter' });
  assert.equal(tiles.ok, true); assert.ok(tiles.pages.length > 4);
  const ids = G.piecesOf(o).map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'piece ids are unique across the outfit');
});

test('mismatched bands fail the join check; extensions without a base are reported missing', { skip }, () => {
  const o = G.draftOutfit([{ kind: 'skirt-base', fit: { mode: 'band', band: 'B' } }, { kind: 'skirt-length', fit: { mode: 'band', band: 'D' } }], { measurements: M, fit: C });
  assert.equal(o.ok, true);
  assert.equal(o.joinChecks.length, 1);
  assert.equal(o.joinChecks[0].ok, false);
  assert.equal(o.joinsOk, false);
  assert.match(o.joinChecks[0].reason, /band B/);
  assert.ok(o.warnings.length >= 1);
  const lone = G.draftOutfit([{ kind: 'trouser-leg' }, { kind: 'skirt-length' }], { measurements: M, fit: C });
  assert.deepEqual(lone.missing, ['Trouser legs need a shorts base to zip onto.', 'A skirt length needs a skirt base to zip onto.']);
  assert.deepEqual(lone.joinChecks, []);
  const mtm = G.draftOutfit([{ kind: 'shorts-base' }, { kind: 'trouser-leg' }], { measurements: M, fit: { mode: 'measure' } });
  assert.equal(mtm.joinsOk, true, 'made-to-measure base and legs use the same band joins');
});

test('draftOutfit refuses bad input without throwing', { skip }, () => {
  for (const [mods, ctx] of [[[], {}], [null, {}], [[{ kind: 'hat' }], { measurements: M }], [[{ kind: 'skirt-base' }], { measurements: {} }], [[{ kind: 'skirt-base' }], null]]) {
    let r;
    assert.doesNotThrow(() => { r = G.draftOutfit(mods, ctx); });
    assert.equal(r.ok, false);
    assert.equal(typeof r.reason, 'string');
  }
  // names that live on Object.prototype are unknown pieces too, with a plain reason
  for (const kind of ['toString', 'constructor', '__proto__', 'hasOwnProperty']) {
    const r = G.draftModule(kind, { measurements: M, fit: C });
    assert.equal(r.ok, false); assert.equal(r.field, 'kind'); assert.match(r.reason, /^Unknown piece/);
    const o = G.draftOutfit([{ kind }], { measurements: M, fit: C });
    assert.equal(o.ok, false); assert.match(o.reason, /^Unknown piece/);
  }
  assert.equal(G.draftModule('skirt-length', { measurements: M, fit: C, options: { toString: 'x' } }).field, 'options.toString');
  // option refusals are not double-prefixed with the piece name
  const bad = G.draftOutfit([{ kind: 'skirt-base' }, { kind: 'skirt-length', options: { length: 'mini' } }], { measurements: M, fit: C });
  assert.equal(bad.ok, false);
  assert.doesNotMatch(bad.reason, /Skirt length: Skirt length/);
  assert.match(bad.reason, /^Skirt length: length must be one of/);
  const narrow = G.draftOutfit([{ kind: 'skirt-base' }], { measurements: M, fit: C, fabricWidthCm: 20 });
  assert.equal(narrow.ok, true);
  assert.equal(narrow.fabric.ok, false);
});

test('bodice and sleeve join check when both upper modules draft', { skip }, () => {
  const b = G.draftModule('bodice', { measurements: M, fit: C });
  const s = G.draftModule('sleeve', { measurements: M, fit: C });
  if (!b.ok || !s.ok) return; // upper-body modules are tested in their own files
  const o = G.draftOutfit([{ kind: 'bodice' }, { kind: 'sleeve' }], { measurements: M, fit: C });
  assert.equal(o.ok, true, o.reason);
  assert.ok(o.joinChecks.some((j) => j.join === 'sleeve' && j.ok), JSON.stringify(o.joinChecks));
});

test('two modules of the same kind get their own pieces in the cutting layout and leftovers', { skip }, () => {
  const o = G.draftOutfit([
    { kind: 'skirt-base' },
    { kind: 'skirt-length', options: { length: 'knee', shape: 'straight' } },
    { kind: 'skirt-length', options: { length: 'maxi', shape: 'flared' } },
  ], { measurements: M, fit: C, fabricWidthCm: 140 });
  assert.equal(o.ok, true, o.reason);
  assert.ok(o.notes.some((n) => /wear one at a time/.test(n)));
  const pieces = G.piecesOf(o);
  const ids = pieces.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, ids.join(' '));
  const byId = Object.fromEntries(pieces.map((p) => [p.id, p]));
  for (const face of ['side1', 'side2']) {
    const f = o.fabric.perFace[face];
    const placed = new Set();
    for (const pl of f.layout) {
      const p = byId[pl.pieceId];
      assert.ok(p, `layout names a real piece: ${pl.pieceId}`);
      placed.add(pl.pieceId);
      // the placement has the shape of the piece it names (turned 180° at most, opened if on the fold)
      const w = pl.opened ? 2 * p.bbox.width : p.bbox.width;
      assert.ok(Math.abs(pl.height - p.bbox.height) < 0.01, `${pl.pieceId} height`);
      assert.ok(Math.abs(pl.width - w) < 0.01, `${pl.pieceId} width ${pl.width} vs ${w}`);
      assert.ok(pl.x >= -1e-6 && pl.x + pl.width <= f.foldedWidthCm + 1e-6, `${pl.pieceId} inside the fabric width`);
    }
    for (const id of ids) assert.ok(placed.has(id), `${face}: ${id} is cut`);
  }
  // both skirt lengths are drawn in the pattern
  const svg = G.patternToSVG(o);
  assert.ok(svg.includes('knee · straight') && svg.includes('maxi · flared'));
});

test('lower-body outfits in every band can be cut from 112 cm fabric; bands are cut down the grain', { skip }, () => {
  for (const band of ['A', 'C', 'E', 'F']) {
    const o = G.draftOutfit([
      { kind: 'skirt-base' }, { kind: 'skirt-length', options: { length: 'midi', shape: 'a-line' } },
      { kind: 'shorts-base' }, { kind: 'trouser-leg', options: { length: 'ankle', shape: 'balloon' } },
    ], { measurements: M, fit: { mode: 'band', band }, fabricWidthCm: 112 });
    assert.equal(o.ok, true, o.reason);
    assert.equal(o.fabric.ok, true, `band ${band} on 112 cm: ${o.fabric.reason}`);
    // the cutting layout never turns a piece 90°, so every grainline (all down the page) runs down the fabric
    for (const p of G.piecesOf(o)) assert.ok(Math.abs(p.grainline.from[0] - p.grainline.to[0]) < 1e-6, p.id);
  }
});

test('an outfit drafted without a fit says it fell back to made to measure', { skip }, () => {
  const o = G.draftOutfit([{ kind: 'skirt-base' }], { measurements: M });
  assert.equal(o.ok, true, o.reason);
  assert.equal(o.drafts[0].fitMode, 'measure');
  assert.ok(o.notes.some((n) => /No fit was chosen/.test(n)));
  assert.ok(!G.draftOutfit([{ kind: 'skirt-base' }], { measurements: M, fit: C }).notes.some((n) => /No fit was chosen/.test(n)));
});
