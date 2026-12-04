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
  const { MODULES, KINDS, DESIGN_KINDS } = G;
  // Fit Standard 0.2 adds the wrap extension to MODULE_KINDS; KINDS stays the explicit, frozen list of
  // the six kinds every tool enum is built from, and DESIGN_KINDS adds the wrap
  const SIX = ['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg', 'bodice', 'sleeve'];
  assert.deepEqual([...KINDS], SIX);
  assert.ok(Object.isFrozen(KINDS));
  assert.deepEqual([...DESIGN_KINDS], [...SIX, 'wrap-extension']);
  assert.deepEqual(Object.keys(MODULES).sort(), [...DESIGN_KINDS].sort());
  assert.deepEqual(Object.keys(MODULE_KINDS).sort(), [...DESIGN_KINDS].sort());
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

test('the outfit fit report checks the thigh against the leg join and says plainly what to do', { skip }, async () => {
  const { outfitFitReport, bodyGirths } = await import('../js/garment-mesh.js');
  const { mannequinProfile } = await import('../js/mannequin.js');
  const m = { bust: 108, waist: 86, hip: 112, height: 168, hipDepth: 21 };
  const report = (thigh, fit = C) => {
    const meas = { ...m, thigh };
    const o = G.draftOutfit([{ kind: 'shorts-base' }, { kind: 'trouser-leg', options: { length: 'ankle', shape: 'straight' } }], { measurements: meas, fit });
    assert.equal(o.ok, true, o.reason);
    const prof = mannequinProfile({ ...meas, heightCm: meas.height });
    // on the body the 3D preview shows (as the page asks) and from the tape girths alone
    return [outfitFitReport(o.drafts, bodyGirths(prof, 0), { profile: prof }), outfitFitReport(o.drafts, { ...meas, upperArm: 34 })];
  };
  const J = joinCircumference('trouser-leg', 'C'); // 81 cm
  for (const [shorts, legs] of report(85)) {
    // a thigh bigger than the join never 'fits': it won't fit at all, and the status says so
    assert.equal(legs.status, 'wontfit', legs.message);
    assert.match(legs.message, /won’t fit/);
    assert.match(legs.message, new RegExp(`${J} cm zip is smaller than your thigh`));
    assert.match(legs.message, /Choose band E \(leg join 93 cm\) for the shorts and the legs together, or made to measure\./);
    assert.equal(shorts.status, 'wontfit', shorts.message);
    assert.match(shorts.message, /smaller than your thigh \(85 cm\)/);
  }
  // a thigh the same size as the join: no room at all, so it won't fit, said in the right words,
  // and the shorts and the legs agree
  for (const [shorts, legs] of report(J)) {
    assert.equal(legs.status, 'wontfit', legs.message);
    assert.equal(shorts.status, 'wontfit', shorts.message);
    assert.match(legs.message, new RegExp(`won’t fit: the ${J} cm zip is the same as your thigh`));
    assert.doesNotMatch(legs.message, /smaller than/);
    assert.match(shorts.message, new RegExp(`leg openings are the same as your thigh \\(${J} cm\\), so the legs won’t fit`));
    assert.doesNotMatch(shorts.message, /leave only 0 cm/);
  }
  // within the join but with less than the drafts' 4 cm of ease: tight, next band named
  for (const [, legs] of report(78)) {
    assert.equal(legs.status, 'tight');
    assert.match(legs.message, /leaves only 3 cm round your thigh/);
    assert.match(legs.message, /band D/);
  }
  // an ordinary thigh fits
  for (const [shorts, legs] of report(66)) {
    assert.equal(legs.status, 'fits', legs.message);
    assert.doesNotMatch(shorts.message, /thigh/);
  }
  // made to measure with that thigh moves its join up, so the legs fit
  for (const [, legs] of report(85, { mode: 'measure' })) assert.equal(legs.status, 'fits', legs.message);
});

test('the cutting layout packs real outlines: no overlaps, fold pieces on the fold, shorter than box packing, honest offcuts', { skip }, async () => {
  const { _internals: D, estimateFabric: boxPack } = await import('../js/drafting.js');
  const { layoutLeftovers, COMMON_DEFAULTS } = await import('../js/garments/common.js');
  const pip = (p, poly) => { let inside = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside; } return inside; };
  const area = (q) => Math.abs(q.reduce((s, p, i) => { const r = q[(i + 1) % q.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0)) / 2;
  const full = [{ kind: 'skirt-base' }, { kind: 'skirt-length', options: { length: 'midi', shape: 'a-line' } }, { kind: 'shorts-base' }, { kind: 'trouser-leg', options: { length: 'ankle', shape: 'straight' } }, { kind: 'bodice' }, { kind: 'sleeve' }];
  const cases = [[full, 'C', 140], [full.slice(0, 2), 'C', 150], [full.slice(2, 4), 'A', 112], [full.slice(0, 2).concat(full.slice(4)), 'F', 150]];
  for (const [mods, band, fw] of cases) {
    const o = { drafts: mods.map((m) => G.draftModule(m.kind, { measurements: M, fit: { mode: 'band', band }, options: m.options }).draft) };
    const pieces = G.piecesOf(o), byId = Object.fromEntries(pieces.map((p) => [p.id, p]));
    const flat = G.estimateFabric(o, { fabricWidthCm: fw, directional: false });
    const oneWay = G.estimateFabric(o, { fabricWidthCm: fw, directional: true });
    assert.ok(flat.ok && oneWay.ok);
    assert.ok(flat.lengthCm <= oneWay.lengthCm + 1e-6, 'cloth that may be turned never needs more');
    for (const [f, directional] of [[flat, false], [oneWay, true]]) {
      const tag = `${mods.map((m) => m.kind).join('+')} band ${band} ${fw} cm${directional ? ' one-way' : ''}`;
      const box = boxPack({ pieces }, { fabricWidthCm: fw, directional });
      assert.ok(f.lengthCm <= box.lengthCm + 1e-6, `${tag}: ${f.lengthCm} vs box packing ${box.lengthCm}`);
      if (mods === full) assert.ok(f.lengthCm < 0.95 * box.lengthCm, `${tag}: packs at least 5% tighter than boxes (${f.lengthCm} vs ${box.lengthCm})`);
      if (directional) assert.ok(f.layout.every((pl) => !pl.rotated), `${tag}: nothing turned on a one-way print`);
      // every piece cut as often as it is needed
      for (const p of pieces) {
        const n = f.layout.filter((pl) => pl.pieceId === p.id).reduce((s, pl) => s + (pl.opened ? 2 : pl.copies), 0);
        assert.ok(n >= (p.onFold && !f.folded ? 2 * p.copies : p.copies), `${tag}: ${p.id} cut ${n}×`);
        if (p.onFold && f.folded) for (const pl of f.layout.filter((q) => q.pieceId === p.id)) assert.ok(pl.x === 0 && !pl.rotated, `${tag}: ${p.id} sits on the fold`);
      }
      const polys = f.layout.map((pl) => D.transformCut(byId[pl.pieceId], pl).polys.map((q) => q.map(([x, y]) => [x + pl.x, y + pl.y])));
      let used = 0;
      for (const ps of polys) for (const q of ps) {
        used += area(q);
        for (const [x, y] of q) assert.ok(x > -1e-6 && x < f.foldedWidthCm + 1e-6 && y > -1e-6 && y < f.lengthCm + 1e-6, `${tag}: inside the cloth`);
      }
      const boxes = polys.map((ps) => { const pts = ps.flat(); return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]; });
      // no two pieces overlap (sampled every 0.5 cm); occ = sampled cells covered by a piece
      const nx = Math.floor(f.foldedWidthCm / 0.5), ny = Math.floor(f.lengthCm / 0.5);
      const ps2 = Array.from({ length: nx + 1 }, () => new Int32Array(ny + 1));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const x = i * 0.5 + 0.13, y = j * 0.5 + 0.17;
        let n = 0;
        for (let k = 0; k < polys.length; k++) { const b = boxes[k]; if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue; if (polys[k].some((q) => pip([x, y], q))) n++; }
        assert.ok(n <= 1, `${tag}: pieces overlap at ${x.toFixed(2)}, ${y.toFixed(2)}`);
        ps2[i + 1][j + 1] = (n ? 1 : 0) + ps2[i][j + 1] + ps2[i + 1][j] - ps2[i][j];
      }
      const fitsAt = (W, H) => {
        const cw = Math.ceil(W / 0.5), ch = Math.ceil(H / 0.5);
        for (let i = 0; i + cw <= nx; i++) for (let j = 0; j + ch <= ny; j++) if (ps2[i + cw][j + ch] - ps2[i][j + ch] - ps2[i + cw][j] + ps2[i][j] === 0) return true;
        return false;
      };
      assert.ok(used / (f.foldedWidthCm * f.lengthCm) > 0.6, `${tag}: ${(100 * used / (f.foldedWidthCm * f.lengthCm)).toFixed(0)}% of the lay is pieces`);
      // honest metres: the lay rounded up to 10 cm plus 10 cm for straightening, nothing more
      assert.ok(Math.abs(f.recommendedMetres - (Math.ceil(f.lengthCm / 10 - 1e-9) / 10 + 0.1)) < 1e-9, `${tag}: ${f.recommendedMetres} m for ${f.lengthCm} cm`);
      // offcuts are what the lay really leaves: its area less the pieces
      const lo = layoutLeftovers(o, f);
      assert.ok(Math.abs(lo.areaCm2 - (f.folded ? 2 : 1) * (f.foldedWidthCm * f.lengthCm - used)) < 5, `${tag}: offcut area ${lo.areaCm2}`);
      // a make is only offered if a rectangle of its size is really empty in the lay
      for (const it of COMMON_DEFAULTS.charity) if (lo.items[it.id] === 'one') {
        const [w, h] = it.one;
        assert.ok(fitsAt(w, h) || fitsAt(h, w), `${tag}: ${it.id} offered but no ${w} × ${h} cm offcut`);
      }
    }
  }
  const o = G.draftOutfit(full, { measurements: M, fit: C, fabricWidthCm: 140 });
  // the charity note says how the lay was packed and how much cloth it really uses: no overclaim
  const lo1 = o.leftovers.perFace.side1;
  assert.equal(o.fabric.perFace.side1.packedBy, 'outline');
  assert.equal(lo1.packedBy, 'outline');
  assert.ok(lo1.usePct > 50 && lo1.usePct < 100, `${lo1.usePct}%`);
  // the share is of the cloth you buy (the lay rounded up, plus the allowance), not of the lay itself
  for (const [face, lo] of [['side1', lo1], ['side2', o.leftovers.perFace.side2]]) {
    const f = o.fabric.perFace[face];
    assert.equal(lo.boughtMetres, f.recommendedMetres);
    assert.ok(lo.usePctOfBought < lo.usePct, `${face}: ${lo.usePctOfBought}% of the cloth bought, ${lo.usePct}% of the lay`);
    assert.ok(Math.abs(lo.usePctOfBought - lo.usePct * f.lengthCm / (100 * f.recommendedMetres)) <= 1, `${face}: ${lo.usePctOfBought}%`);
  }
  assert.match(o.leftovers.charityIdea, new RegExp(`packed by their outlines and use about (${lo1.usePctOfBought}% of the ${lo1.boughtMetres}|${o.leftovers.perFace.side2.usePctOfBought}% of the ${o.leftovers.perFace.side2.boughtMetres}) m (of each fabric|of the side-1 print|of the side-2 plain) you buy`));
  assert.doesNotMatch(o.leftovers.charityIdea, /as tightly as/);
  // when drafting.js's box packing wins, it says so
  const { charityIdea } = await import('../js/garments/common.js');
  const boxIdea = charityIdea({ packedBy: 'box', usePct: 58, usePctOfBought: 52, boughtMetres: 1.6, largestRectCm: [40, 50], items: { purse: 'one' } });
  assert.match(boxIdea.text, /laid out as rectangles, in rows and use about 52% of the 1.6 m you buy/);
  // a reversible lay (cut once in each fabric) says the metres are of each fabric
  const lay = (m, extra = {}) => ({ packedBy: 'outline', usePct: 60, usePctOfBought: 59, boughtMetres: m, largestRectCm: [10, 10], items: {}, ...extra });
  assert.match(charityIdea(lay(1.5), lay(1.5)).text, /use about 59% of the 1\.5 m of each fabric you buy/);
  assert.match(charityIdea(lay(1.5, { faceName: 'the side-1 print' }), lay(1.6, { usePct: 50 })).text, /59% of the 1\.5 m of the side-1 print you buy/);
  // the make is named once, with its finished size and the size to cut, each said once
  assert.match(boxIdea.text, /big enough for a small zip purse, about 13 × 16 cm finished: cut one 16 × 36 cm piece\. It holds coins and cards\./);
  for (const size of ['13 × 16', '16 × 36']) assert.equal(boxIdea.text.split(size).length, 2, size);
  const scraps = charityIdea({ packedBy: 'outline', usePct: 81, largestRectCm: [10, 12], items: {} });
  assert.equal(scraps.id, 'scraps');
  assert.match(scraps.text, /packed by their outlines and use about 81% of the cloth.*only about 10 × 12 cm/);
});
