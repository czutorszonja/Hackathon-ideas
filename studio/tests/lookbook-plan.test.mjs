// Lookbook shot planner (final plan section 9): node --test studio/tests/lookbook-plan.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { planShots, movementFrames, MOVEMENT_FRAMES } from '../js/lookbook-plan.js';
import { signature } from '../js/design-spec.js';
import { PLAN_LOOKS, RULE_LOOKS, exampleLooks } from './helpers/silhouette.mjs';

// The planner's general rules are checked on the six pre-capsule example looks (helpers/silhouette.mjs
// RULE_LOOKS: a high-low back, a godet flare, armlet sleeves, a wrap, a deep back), the cases the rules
// were written for; the site's own looks are now the capsule's (BUILD-CAPSULE §1.7), planned by
// capsuleShots and checked in the tests at the end.
const look = (id, { keepLookbook = false } = {}) => {
  const p = RULE_LOOKS.find((x) => x.id === id);
  const l = { id, pieces: p.pieces, lookbook: p.lookbook };
  return keepLookbook ? l : { pieces: l.pieces };
};
const detailOf = (shots) => shots.find((s) => s.id === 'detail');
const movementOf = (shots) => shots.find((s) => s.id === 'movement');

test('five shots in order: front, back, side, detail, movement (8 frames)', () => {
  for (const l of PLAN_LOOKS) {
    const shots = planShots(l);
    assert.deepEqual(shots.map((s) => s.id), ['front', 'back', 'side', 'detail', 'movement'], l.id);
    assert.equal(shots[0].yawDeg, 0);
    assert.equal(shots[1].yawDeg, 180);
    assert.ok([90, 270].includes(shots[2].yawDeg), `${l.id} side yaw`);
    assert.equal(movementOf(shots).frames, MOVEMENT_FRAMES);
    for (const s of shots) {
      assert.ok(['full', 'three-quarter', 'crop'].includes(s.framing.preset), `${l.id} ${s.id} framing`);
      assert.ok(['studio', 'rim', 'soft'].includes(s.light), `${l.id} ${s.id} light`);
      assert.ok(['still', 'walk', 'turn', 'sway'].includes(s.motion), `${l.id} ${s.id} motion`);
      assert.ok(typeof s.label === 'string' && s.label && typeof s.caption === 'string' && s.caption.length < 140, `${l.id} ${s.id} words`);
      assert.ok(!/!/.test(s.caption), 'no exclamation marks');
    }
    if (detailOf(shots).framing.preset === 'crop') assert.equal(detailOf(shots).light, 'rim', 'crops are rim-lit');
  }
});

test('the rules choose the shot that explains each design', () => {
  // COMET: the back hem falls 60 cm (rule: a high-low back of 20 cm or more) -> seen three-quarter
  // from behind (yaw 135), framed from the waist to below the knee, so the tail is the picture
  const comet = detailOf(planShots(look('comet')));
  assert.equal(comet.detail, 'back');
  assert.equal(comet.framing.preset, 'crop');
  assert.ok(comet.yawDeg === 135 || comet.yawDeg === 225, `three-quarter back: ${comet.yawDeg}`);
  assert.ok(comet.framing.yTopCm <= 104.6 + 12, 'from the waist');
  assert.ok(comet.framing.yBottomCm < 104.6 - 60 && comet.framing.yBottomCm <= 47.3 - 9, 'the frame reaches below the back hem and the knee');
  assert.match(comet.caption, /60 cm/);
  // HALF-MOON: a godet skirt -> the flare, knee to floor
  const halfMoon = detailOf(planShots(look('half-moon')));
  assert.equal(halfMoon.label, 'Flare, knee to floor');
  assert.ok(halfMoon.framing.yBottomCm <= 0 && halfMoon.framing.yTopCm < 70);
  // PLEAT STATIC (pleats and a slit) and FAULT LINE (a wrap and a slit) walk
  assert.equal(movementOf(planShots(look('pleat-static'))).motion, 'walk');
  assert.equal(movementOf(planShots(look('fault-line'))).motion, 'walk');
  // ORBIT: the armlet under a bare shoulder carries the sleeve -> a crop from shoulder to hand
  const orbit = detailOf(planShots(look('orbit')));
  assert.equal(orbit.detail, 'sleeve');
  assert.equal(orbit.framing.preset, 'crop');
  assert.ok(orbit.framing.yTopCm > 135 && orbit.framing.yBottomCm < 80, 'shoulder to hand');
  // FAULT LINE: the wrap in motion, leg forward, waist to floor
  const fault = detailOf(planShots(look('fault-line')));
  assert.equal(fault.detail, 'wrap');
  assert.equal(fault.motion, 'walk');
  assert.ok(fault.framing.yBottomCm <= 0);
  // MERIDIAN: a back neckline 20 cm deep -> read from behind
  assert.equal(detailOf(planShots(look('meridian'))).detail, 'back');
});

test('the side view turns towards the asymmetric or open side', () => {
  assert.equal(planShots(look('half-moon'))[2].yawDeg, 270, 'the bare right shoulder');
  assert.equal(planShots(look('fault-line'))[2].yawDeg, 90, 'the wrap opens over the left front');
  const plain = { pieces: [{ kind: 'bodice', cut: {} }, { kind: 'skirt-base', cut: {} }] };
  assert.equal(planShots(plain)[2].yawDeg, 90);
  assert.equal(detailOf(planShots(plain)).detail, 'waist', 'nothing else to show: the waist line');
  assert.equal(movementOf(planShots(plain)).motion, 'turn');
  const fluid = { pieces: [{ kind: 'bodice', drape: 'fluid', cut: {} }] };
  assert.equal(movementOf(planShots(fluid)).motion, 'sway', 'a fluid look with no openings sways');
});

test('the look can choose its own detail and movement', () => {
  const l = { ...look('orbit'), lookbook: { detail: 'hem', movement: 'turn' } };
  const shots = planShots(l);
  assert.equal(detailOf(shots).detail, 'hem');
  assert.equal(movementOf(shots).motion, 'turn');
  assert.equal(detailOf(planShots({ ...look('orbit'), lookbook: { detail: 'auto', movement: 'auto' } })).detail, 'sleeve');
  assert.equal(detailOf(planShots(look('comet', { keepLookbook: true }))).detail, 'back');
});

test('every shot of one look carries the same signature and faces', async () => {
  for (const l of [...PLAN_LOOKS, ...(await exampleLooks())]) {
    const shots = planShots(l);
    const sig = shots[0].signature;
    assert.ok(typeof sig === 'string' && sig.length > 4, `${l.id} signature`);
    assert.equal(sig, signature(l.pieces.map((p) => ({ kind: p.kind, cut: p.cut || {}, drape: p.drape || 'medium' }))), `${l.id} matches the design spec signature`);
    for (const s of shots) {
      assert.equal(s.signature, sig, `${l.id} ${s.id}`);
      assert.deepEqual(s.faces, shots[0].faces, `${l.id} ${s.id} faces`);
    }
  }
  const sigs = new Set(PLAN_LOOKS.map((l) => planShots(l)[0].signature));
  assert.equal(sigs.size, PLAN_LOOKS.length, 'each look has its own signature');
  // a page look that carries its signature keeps it
  assert.equal(planShots({ ...look('orbit'), signature: 'sg-test' })[3].signature, 'sg-test');
});

test('movement frames: eight phases of one cycle, same garment', () => {
  const m = movementOf(planShots(look('fault-line')));
  const fr = movementFrames(m);
  assert.equal(fr.length, 8);
  assert.deepEqual(fr.map((f) => f.phase), [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875]);
  for (const f of fr) { assert.equal(f.motion, 'walk'); assert.equal(f.signature, m.signature); }
});

test('bad input never throws', () => {
  for (const bad of [null, undefined, {}, { pieces: null }, { pieces: [null, 3, { kind: 'bodice', cut: 'x' }] }, { modules: [{ kind: 'sleeve' }] }]) {
    const shots = planShots(bad);
    assert.equal(shots.length, 5);
  }
});

test('a capsule look (no Lode lookbook any more): the five shots, one signature, the same pieces as the stage; a shot that names its pose keeps it', async () => {
  const { CHECK_OUTFITS, outfitPieces } = await import('../js/capsule.js');
  const { shotPose } = await import('../js/lookbook-plan.js');
  const { ARM_ANGLE_DEG } = await import('../js/mannequin.js');
  for (const id of ['tee-mini', 'midi-dress', 'jumpsuit']) {
    const pieces = outfitPieces(CHECK_OUTFITS.find((o) => o.id === id));
    const shots = planShots({ pieces });
    assert.deepEqual(shots.map((s) => s.id), ['front', 'back', 'side', 'detail', 'movement'], id);
    assert.equal(shots[0].label, 'Front', `${id}: the standard shots, not a clasp lookbook`);
    assert.ok(shots.every((s) => !/clasp|wrap/i.test(`${s.label} ${s.caption}`)), `${id}: no clasp or wrap words`);
    assert.ok(shots.every((s) => !(s.framing && s.framing.anchor)), `${id}: no anchor framing`);
    for (const s of shots) assert.equal(s.faces.length, pieces.length, 'the same pieces as the stage');
    assert.equal(new Set(shots.map((s) => s.signature)).size, 1);
    assert.equal(shots[4].frames, MOVEMENT_FRAMES);
  }
  // the editorial pose by default; a shot that names its own pose (the stage's) keeps it
  assert.notDeepEqual(shotPose({ id: 'front', yawDeg: 0 }), { armAngleDeg: ARM_ANGLE_DEG, armFwdDeg: 0 });
  assert.deepEqual(shotPose({ id: 'front', yawDeg: 0, pose: { armAngleDeg: ARM_ANGLE_DEG, armFwdDeg: 0 } }), { armAngleDeg: ARM_ANGLE_DEG, armFwdDeg: 0 });
  // (PS, from SHB) any pose a shot names is kept as given, also on a side view
  assert.deepEqual(shotPose({ id: 'side', yawDeg: 90, pose: { armAngleDeg: 22, armFwdDeg: 0 } }), { armAngleDeg: 22, armFwdDeg: 0 });
});

test('the six capsule looks (config.js PRESETS): front, back, three-quarter, Pieces apart and a walk or turn, on the stage field and the clay figure', async () => {
  const { PRESETS } = await import('../js/config.js');
  const { capsuleUids, editorialStyle, CAPSULE_FIELD, FORM_TONES } = await import('../js/lookbook-plan.js');
  const six = PRESETS.filter((p) => !p.legacy);
  assert.equal(six.length, 6);
  for (const p of six) {
    const uids = capsuleUids(p);
    assert.ok(uids && uids.length === p.modules.length, `${p.id}: every module is a capsule piece`);
    const shots = planShots(p);
    assert.deepEqual(shots.map((s) => s.id), ['front', 'back', 'side', 'detail', 'movement'], p.id);
    assert.deepEqual(shots.map((s) => s.label).slice(0, 4), ['Front', 'Back', 'Three-quarter', 'Pieces apart'], p.id);
    assert.equal(shots[2].yawDeg, 35, `${p.id}: three-quarter`);
    const d = detailOf(shots);
    assert.equal(d.apart, true, `${p.id}: the detail is the pieces unzipped`);
    assert.match(d.caption, new RegExp(`The same ${uids.length} pieces unzipped`), p.id);
    const legs = uids.some((u) => ['n-midi', 'n-knee', 'n-trouser', 'n-wide'].includes(u));
    assert.equal(movementOf(shots).motion, legs ? 'walk' : 'turn', p.id);
    assert.equal(new Set(shots.map((s) => s.signature)).size, 1, `${p.id}: one signature`);
    for (const s of shots) assert.ok(!/clasp|wrap|lode|orbit/i.test(`${s.label} ${s.caption}`), `${p.id} ${s.id}: no Lode or ORBIT words`);
    const style = editorialStyle(p);
    assert.deepEqual(style.field, CAPSULE_FIELD, `${p.id}: the stage field`);
    assert.equal(style.mannequinTone, FORM_TONES.plaster, `${p.id}: the clay figure`);
  }
  assert.deepEqual(CAPSULE_FIELD, ['#CFC9BF', '#B9B2A7'], 'base.css --stage and --stage-2');
  assert.equal(FORM_TONES.plaster, '#7E6A5E', 'the medium clay mannequin (BUILD-CAPSULE §1.2)');
  // a look with a piece outside the capsule is planned by the general rules
  assert.equal(capsuleUids({ modules: [{ kind: 'bodice', cut: { body: { length: 'crop' } } }] }), null);
});
