// The hero look, Lode (BUILD §2, contracts C2b–C4): the make_design JSON, the mini base's wrap zip,
// entry zip and lip, the wrap panel, "Move the gather", the shelf and refusals, and the round trips.
// hero.js imports display-figure.js (luxe stage, package 1A); without it these tests are skipped.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as S from '../js/standard.js';
import * as D from '../js/design-spec.js';
import { draftModule, draftOutfit } from '../js/garments/index.js';
import { exportOutline } from '../js/garments/wrap.js';
import { moduleFit } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';

const hasFigure = existsSync(new URL('../js/display-figure.js', import.meta.url));
const skip = hasFigure ? false : 'display-figure.js (package 1A) is not in this tree yet';
const H = hasFigure ? await import('../js/hero.js') : null;

const fig = () => H.SAMPLE_FIGURE;
const meas = () => ({ bust: fig().bust, waist: fig().waist, hip: fig().hip, hipDepth: fig().hipDepth, height: fig().heightCm });
const piece = (kind) => H.LODE_DESIGN.pieces.find((p) => p.kind === kind);
const topOf = (b) => ({ waist: b.waist[1], hip: b.hip[1], hipDepth: 20.5, height: 168 });

test('Lode make_design validates with no warnings and no clamps; the covered shoulder is the wearer\'s right', { skip }, () => {
  const v = D.validateDesign('create', 'new', H.LODE_DESIGN_JSON, {});
  assert.ok(v.ok, v.reason);
  assert.deepEqual(v.warnings, []);
  assert.deepEqual(v.clamps, []);
  assert.deepEqual(v.look.pieces.map((p) => [p.kind, p.reversible]), [['bodice', false], ['skirt-base', false], ['wrap-extension', true]]);
  assert.equal(H.SAMPLE_FIGURE, (await_figure()).DISPLAY_FIGURE);
  // asym.side names the bare side: 'left' bares the wearer's left and covers the right
  assert.equal(piece('bodice').cut.asym.side, H.COVERED_RIGHT.asymSide);
  assert.equal(H.COVERED_RIGHT.coveredShoulder, 'right');
  assert.equal(D.hemOffsetCm(90, D.resolveCut('bodice', {}).hem, { side: 'left', hemCm: 10 }) > 0, true, 'asym.side left lowers the wearer\'s left (θ 90)');
  // finishes and edges of §2
  assert.deepEqual(piece('bodice').faces, { side1: { colour: 'silver', finish: 'duchess' }, side2: { colour: 'graphite', finish: 'satin' }, edges: 'clean' });
  assert.deepEqual(piece('wrap-extension').faces.side1, { colour: 'silver', finish: 'lame' });
  assert.equal(H.SAMPLE_BRIEF.length > 0 && !/your left/i.test(Object.values(H.NOTES).filter((n) => typeof n === 'string').join(' ')), true);
});
let figMod = null;
function await_figure() { return figMod; }
test.before(async () => { if (hasFigure) figMod = await import('../js/display-figure.js'); });

test('the outfit drafts on the display figure: bodice and base fit, base hem at least 6 cm below the crotch', { skip }, () => {
  const m = meas();
  const [bod, base, wrap] = H.LODE_DESIGN.pieces;
  const o = draftOutfit([
    { kind: 'bodice', cut: bod.cut, drape: bod.drape, faces: bod.faces, reversible: false, fit: { mode: 'measure' } },
    { kind: 'skirt-base', cut: base.cut, drape: base.drape, faces: base.faces, reversible: false, fit: { mode: 'band', band: 'A' } },
    { kind: 'wrap-extension', cut: wrap.cut, drape: wrap.drape, faces: wrap.faces, fit: { mode: 'band', band: 'A' } },
  ], { measurements: m, fabric: false });
  assert.ok(o.ok, o.reason);
  assert.ok(o.joinsOk, JSON.stringify(o.joinChecks));
  assert.deepEqual(o.missing, []);
  const [bd, bs, wr] = o.drafts;
  assert.equal(moduleFit(bd, m).status, 'fits', moduleFit(bd, m).message);
  assert.equal(moduleFit(bs, m).status, 'fits', moduleFit(bs, m).message);
  assert.deepEqual([bd.reversible, bs.reversible, wr.reversible], [false, false, true]);
  // bodice: clean edge, the waist lap (hem at waist - 4.5), four snaps, lacing at both sides
  assert.equal(bd.shape3d.edges, 'clean');
  assert.deepEqual([bd.shape3d.lap.cm, bd.shape3d.lap.snaps], [4.5, 4]);
  assert.equal(bd.shape3d.design.lengthCm, 4.5);
  assert.deepEqual(bd.adjusters[0].at, ['left', 'right']);
  // base: lip hem 4 cm, finished 34 cm, hem at least 6 cm below the crotch of the display figure
  assert.equal(bs.shape3d.hemLipCm, 4);
  assert.equal(bs.summary.finishedLengthCm, 34);
  const p = mannequinProfile(fig());
  const crotchBelowWaist = p.waistY - p.crotchY;
  assert.ok(bs.summary.finishedLengthCm - crotchBelowWaist >= 6, `hem ${bs.summary.finishedLengthCm} cm, crotch ${crotchBelowWaist.toFixed(2)} cm below the waist`);
  // C2b exports
  const w = bs.shape3d.wrapZip;
  for (const k of ['side', 'low', 'high', 'halves', 'flapCm', 'post']) assert.ok(k in w, k);
  assert.equal(w.flapCm, 1.2);
  assert.ok(w.post.aboveLowCm >= 2);
  assert.equal(bs.shape3d.entryZip.side, 'left');
  assert.deepEqual(bs.shape3d.adjusters, [{ side: 'left', offsetBackCm: 3 }, { side: 'right', offsetBackCm: 0 }]);
  assert.ok(bs.pieces.some((x) => x.id === 'skirt-base/flap') && bs.pieces.some((x) => x.id === 'skirt-base/tongue'));
});

test('for both gather sides: entry zip ends at least 3 cm above the wrap zip at that seam, halves equal, the base mirrors', { skip }, () => {
  const bodies = [[meas(), { mode: 'band', band: 'A' }], ...S.FIT_BANDS.map((b) => [topOf(b), { mode: 'band', band: b.id }]), [{ waist: 62, hip: 86, hipDepth: 18, height: 160 }, { mode: 'measure' }], [{ waist: 80, hip: 108, hipDepth: 23, height: 175 }, { mode: 'measure' }]];
  for (const [m, fit] of bodies) {
    const by = {};
    for (const side of ['left', 'right']) {
      const r = draftModule('skirt-base', { measurements: m, fit, cut: { wrapZip: side, hemLip: true } });
      assert.ok(r.ok, r.reason);
      const { wrapZip: w, entryZip: e } = r.draft.shape3d;
      assert.equal(e.side, side);
      assert.ok(w.atSeams.gatherCm - e.endDCm >= 3 - 1e-9, `${fit.band || 'mtm'} ${side}: zip ends ${e.endDCm}, line ${w.atSeams.gatherCm}`);
      assert.ok(e.lengthCm <= 19);
      assert.ok(Math.abs(w.halves.front.lengthCm - w.halves.back.lengthCm) <= 0.3);
      assert.ok(w.post.dCm <= w.low.dCm - 2);
      by[side] = r.draft;
    }
    // mirrored as a whole: same numbers, angles mirrored, piece sides swapped
    const L = by.left.shape3d.wrapZip, R = by.right.shape3d.wrapZip;
    assert.equal(L.low.dCm, R.low.dCm);
    assert.equal((L.low.angleDeg + R.low.angleDeg) % 360, 0);
    assert.deepEqual(by.left.shape3d.entryZip.lengthCm, by.right.shape3d.entryZip.lengthCm);
    const area = (d, id) => d.pieces.find((x) => x.id === id).bbox;
    assert.deepEqual(area(by.left, 'skirt-base/back-left-upper'), area(by.right, 'skirt-base/back-right-upper'));
  }
});

test('wrap: 7° cone (about 44°), equal drop, front and back lengths equal, pleats and pick-ups as §2.4', { skip }, () => {
  for (const b of S.FIT_BANDS) for (const fullness of ['shallow', 'deep']) {
    const r = draftModule('wrap-extension', { measurements: topOf(b), fit: { mode: 'band', band: b.id }, cut: { gather: { side: 'left', fullness } } });
    assert.ok(r.ok, r.reason);
    const o = exportOutline(r.draft);
    assert.equal(o.zipCm, S.joinCircumference('wrap-zip', b.id));
    assert.ok(Math.abs(o.sectorDeg - 44) < 0.5, `sector ${o.sectorDeg}`);
    assert.ok(Math.abs(o.lengthsCm.front - o.lengthsCm.back) <= 0.5);
    assert.ok(Math.abs(o.dropCm - 60) <= 1);
    assert.equal(o.pleats.length, fullness === 'deep' ? 6 : 4);
    assert.ok(o.pleats.every((p) => p.fromEndCm <= 18), 'pleats inside the 18 cm zone at each end');
    assert.equal(o.pleats.filter((p) => p.end === 'A').length, o.pleats.filter((p) => p.end === 'B').length);
    // the top is the zip plus the pleat intake (4 × 5 or 6 × 5.5 cm); the ratio is about 1.2 (shallow)
    // and 1.33 (deep) in band A and falls in the larger bands, as the intake is the same cloth
    assert.ok(Math.abs(o.topCutCm - o.zipCm - (fullness === 'deep' ? 33 : 20)) <= 0.1, `top ${o.topCutCm} for a ${o.zipCm} cm zip`);
    assert.ok(o.topRatio > 1 && o.topRatio <= (fullness === 'deep' ? 1.36 : 1.23), `top ratio ${o.topRatio}`);
    assert.deepEqual(o.pickups.map((p) => p.belowTopCm), fullness === 'deep' ? [32, 32] : [26, 26]);
    assert.deepEqual(o.pickups.map((p) => p.lifted), [true, false]);
    assert.equal(r.draft.joins[0].join, 'wrap-zip');
    assert.equal(r.draft.joins[0].side, 'attaches');
    assert.equal(r.draft.reversible, true);
  }
});

test('"Move the gather" changes only the gather and the base\'s wrapZip; the base length is unchanged', { skip }, () => {
  const v0 = D.validateDesign('create', 'new', H.LODE_DESIGN_JSON, {});
  const e = H.LODE_EDITS.moveGather('right');
  const v1 = D.validateDesign('edit', e.scope, JSON.stringify({ note: 'Gather moved.', patches: e.patches }), { current: { pieces: v0.look.pieces } });
  assert.ok(v1.ok, v1.reason);
  const [b0, s0, w0] = v0.look.pieces, [b1, s1, w1] = v1.look.pieces;
  assert.deepEqual(b1, b0, 'the bodice (neckline) is kept');
  assert.deepEqual({ ...s1.cut, wrapZip: 'left' }, s0.cut);
  assert.equal(s1.cut.wrapZip, 'right');
  assert.deepEqual(w1.cut, { ...w0.cut, gather: { ...w0.cut.gather, side: 'right' } });
  assert.deepEqual([s1.faces, w1.faces, s1.drape, w1.drape], [s0.faces, w0.faces, s0.drape, w0.drape]);
  // patching only the wrap clamps the base's wrap zip to its side, with a clamp message
  const v2 = D.validateDesign('edit', 'silhouette', JSON.stringify({ note: 'Gather moved.', patches: [e.patches[0]] }), { current: { pieces: v0.look.pieces } });
  assert.ok(v2.ok, v2.reason);
  assert.equal(v2.look.pieces[1].cut.wrapZip, 'right');
  assert.ok(v2.clamps.some((c) => /wrapZip set to right/.test(typeof c === 'string' ? c : JSON.stringify(c))), JSON.stringify(v2.clamps));
  const m = meas();
  const d0 = draftModule('skirt-base', { measurements: m, fit: { mode: 'band', band: 'A' }, cut: s0.cut });
  const d1 = draftModule('skirt-base', { measurements: m, fit: { mode: 'band', band: 'A' }, cut: s1.cut });
  assert.equal(d1.draft.summary.finishedLengthCm, d0.draft.summary.finishedLengthCm);
  assert.equal(d1.draft.summary.lengthCm, d0.draft.summary.lengthCm);
  assert.equal(H.NOTES.gatherMoved('right'), "Gather moved to the wearer's right hip: the wrap is recut and the mini's seam now runs the other way. Neckline kept, so shoulder and gather are both on the right.");
  // deepen: proportion edit, fullness only
  const v3 = D.validateDesign('edit', H.LODE_EDITS.deepen.scope, JSON.stringify({ note: 'Deeper folds.', patches: H.LODE_EDITS.deepen.patches }), { current: { pieces: v0.look.pieces } });
  assert.ok(v3.ok, v3.reason);
  assert.equal(v3.look.pieces[2].cut.gather.fullness, 'deep');
  assert.deepEqual(v3.look.pieces.slice(0, 2), v0.look.pieces.slice(0, 2));
});

test('refusals: collective bases refuse the wrap (missing-join), the right-hip wrap is refused (side), no base (slot)', { skip }, () => {
  const m = topOf(S.FIT_BANDS[0]), fit = { mode: 'band', band: 'A' };
  for (const site of ['pipacs', 'kavics']) {
    const cat = JSON.parse(readFileSync(new URL(`../../designers/${site}/catalogue.json`, import.meta.url), 'utf8'));
    for (const p of cat.pieces.filter((x) => x.kind === 'skirt-base')) {
      assert.equal(S.carriesJoin('skirt-base', 'wrap-zip', p.cut && p.cut.wrapZip ? ['wrap-zip'] : []), false, p.id);
      const o = draftOutfit([{ kind: 'skirt-base', options: p.options, fit }, { kind: 'wrap-extension', cut: piece('wrap-extension').cut, fit }], { measurements: m, fabric: false });
      assert.ok(o.ok);
      assert.deepEqual(o.missingCodes.map((x) => x.code), ['missing-join'], p.id);
      assert.equal(o.missing[0], 'This skirt base has no wrap zip, so the wrap has nothing to zip onto.');
    }
  }
  const right = H.LODE_SHELF.find((s) => s.name === 'Lode wrap, right hip');
  const o = draftOutfit([{ kind: 'skirt-base', cut: piece('skirt-base').cut, fit }, { kind: 'wrap-extension', cut: right.cut, fit }], { measurements: m, fabric: false });
  assert.equal(o.joinsOk, false);
  assert.equal(o.joinChecks.find((j) => j.join === 'wrap-zip').code, 'side');
  assert.equal(right.code, 'side');
  const deep = H.LODE_SHELF.find((s) => s.name === 'Lode wrap, deep');
  const od = draftOutfit([{ kind: 'skirt-base', cut: piece('skirt-base').cut, fit }, { kind: 'wrap-extension', cut: deep.cut, fit }], { measurements: m, fabric: false });
  assert.ok(od.joinsOk && deep.compatible);
  const none = draftOutfit([{ kind: 'wrap-extension', cut: piece('wrap-extension').cut, fit }], { measurements: m, fabric: false });
  assert.deepEqual(none.missingCodes.map((x) => x.code), ['slot']);
});

test('collective skirt lengths and gathered lengths fit the Lode base (J kept)', { skip }, () => {
  const fit = { mode: 'band', band: 'A' }, m = topOf(S.FIT_BANDS[0]);
  const lengths = [];
  for (const site of ['pipacs', 'kavics']) {
    const cat = JSON.parse(readFileSync(new URL(`../../designers/${site}/catalogue.json`, import.meta.url), 'utf8'));
    lengths.push(...cat.pieces.filter((x) => x.kind === 'skirt-length').map((p) => ({ kind: 'skirt-length', options: p.options, fit })));
  }
  assert.ok(lengths.length >= 2);
  for (const silhouette of ['straight', 'a-line', 'flared']) lengths.push({ kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette, folds: 'gathered' } }, fit });
  for (const L of lengths) {
    const o = draftOutfit([{ kind: 'skirt-base', cut: piece('skirt-base').cut, fit }, L], { measurements: m, fabric: false });
    assert.ok(o.ok && o.joinsOk, JSON.stringify(o.joinChecks));
    const len = o.drafts[1];
    assert.equal(len.shape3d.rings[0].circ, S.joinCircumference('skirt-length', 'A'));
    assert.notEqual(moduleFit(len, { ...m, bust: 84 }, { hasBase: true, baseJoin: { circ: 104, band: 'A', kind: 'skirt-base' } }).status, 'mismatch');
  }
});

test('gather side and fullness round-trip through the spec and the draft snapshot; a colour-only edit keeps cut and drape key', { skip }, () => {
  for (const side of ['left', 'right']) for (const fullness of ['shallow', 'deep']) {
    const design = JSON.parse(H.LODE_DESIGN_JSON);
    design.pieces[2].cut.gather = { side, fullness };
    design.pieces[1].cut.wrapZip = side;
    const v = D.validateDesign('create', 'new', JSON.stringify(design), {});
    assert.ok(v.ok, v.reason);
    const again = D.validateDesign('create', 'new', JSON.stringify({ ...design, pieces: JSON.parse(JSON.stringify(v.look.pieces)) }), {});
    assert.deepEqual(again.look.pieces, v.look.pieces);
    assert.equal(again.look.signature, v.look.signature);
    const w = v.look.pieces[2];
    const r = draftModule('wrap-extension', { measurements: meas(), fit: { mode: 'band', band: 'A' }, cut: w.cut, drape: w.drape });
    const snap = JSON.parse(JSON.stringify(r.draft.shape3d));
    assert.deepEqual(snap.design.gather, { side, fullness });
    assert.deepEqual([snap.side, snap.fullness], [side, fullness]);
    assert.deepEqual([exportOutline(snap).side, exportOutline(snap).fullness], [side, fullness]);
    assert.equal(H.drapeKey('A', w.cut), `A-${side}-${fullness}`);
  }
  const v0 = D.validateDesign('create', 'new', H.LODE_DESIGN_JSON, {});
  const v1 = D.validateDesign('edit', 'colour', JSON.stringify({ note: 'Black wrap.', patches: [{ index: 2, faces: { side1: { colour: 'black', finish: 'lame' } } }] }), { current: { pieces: v0.look.pieces } });
  assert.ok(v1.ok, v1.reason);
  assert.deepEqual(v1.look.pieces.map((p) => p.cut), v0.look.pieces.map((p) => p.cut));
  assert.equal(v1.look.pieces[2].faces.side1.colour, 'black');
  assert.equal(H.drapeKey('A', v1.look.pieces[2].cut), H.drapeKey('A', v0.look.pieces[2].cut));
  assert.equal(v1.look.signature, v0.look.signature);
});

test('C3 vocabulary: the wrap kind, its READY values, finishes, edges; KINDS and COLOUR_IDS unchanged', { skip }, () => {
  assert.deepEqual([...D.KINDS], ['bodice', 'sleeve', 'skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg']); // as at 31b6157
  assert.deepEqual(D.DESIGN_KINDS, [...D.KINDS, 'wrap-extension']);
  assert.deepEqual(D.CUT_FIELDS['wrap-extension'], ['gather', 'clasp']);
  assert.deepEqual(D.COLOUR_IDS, ['silver', 'pearl', 'graphite', 'gunmetal', 'ice', 'lilac', 'signal', 'black', 'oxblood', 'ember', 'caramel']);
  assert.deepEqual(D.FINISHES, ['matte', 'lame', 'satin', 'duchess', 'crepe', 'leather']);
  assert.deepEqual(D.EDGES, ['clean', 'contrast']);
  for (const [f, vals] of Object.entries(D.READY['wrap-extension'])) for (const k of Object.keys(vals)) {
    const cut = f === 'clasp' ? { clasp: k } : { gather: { [f.split('.')[1]]: k } };
    assert.ok(draftModule('wrap-extension', { measurements: meas(), fit: { mode: 'band', band: 'A' }, cut }).ok, `${f}=${k}`);
  }
  // side 2 is a plain face: a lame side 2 is clamped to matte
  const bad = JSON.parse(H.LODE_DESIGN_JSON);
  bad.pieces[2].faces.side2.finish = 'lame';
  const v = D.validateDesign('create', 'new', JSON.stringify(bad), {});
  assert.ok(v.ok);
  assert.equal(v.look.pieces[2].faces.side2.finish, 'matte');
  assert.ok(v.clamps.length >= 1);
  // the cowl and friends are text only
  const cowl = JSON.parse(H.LODE_DESIGN_JSON);
  cowl.brief.front = 'a soft cowl at the front';
  assert.ok(D.validateDesign('create', 'new', JSON.stringify(cowl), {}).warnings.some((w) => w.includes("Shown as text only: the Studio can't draw a cowl yet.")));
});
