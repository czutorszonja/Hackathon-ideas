// Lookbook shot planner (final plan section 9): node --test studio/tests/lookbook-plan.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { planShots, movementFrames, MOVEMENT_FRAMES } from '../js/lookbook-plan.js';
import { signature } from '../js/design-spec.js';
import { PLAN_LOOKS, exampleLooks } from './helpers/silhouette.mjs';
import { PRESETS } from '../js/config.js';

// the rules are checked on the six example looks as they are on the site (config.js PRESETS)
const look = (id, { keepLookbook = false } = {}) => {
  const p = PRESETS.find((x) => x.id === id);
  const l = { id, pieces: p.modules, lookbook: p.lookbook };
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

test('the Lode lookbook (4A): full length, back, three-quarter from the clasp side, the clasp close-up and a turn, in the stage\'s pose', async () => {
  const { LODE_DESIGN, LODE_MINI_DESIGN } = await import('../js/hero.js');
  const { shotPose } = await import('../js/lookbook-plan.js');
  const { ARM_ANGLE_DEG } = await import('../js/mannequin.js');
  for (const [design, wrap] of [[LODE_DESIGN, true], [LODE_MINI_DESIGN, false]]) {
    const shots = planShots({ pieces: design.pieces });
    assert.deepEqual(shots.map((s) => s.id), ['front', 'back', 'side', 'detail', 'movement']);
    assert.deepEqual(shots.map((s) => s.label), ['Full length', 'Back', 'Three-quarter', 'The clasp', 'Turning']);
    const side = shots[2]; const detail = shots[3]; const move = shots[4];
    assert.ok(side.yawDeg > 0 && side.yawDeg < 90, `towards the wearer's left (the gather): ${side.yawDeg}`);
    assert.equal(detail.detail, 'clasp');
    assert.equal(detail.framing.anchor, 'clasp-post', 'the close-up is framed on the clasp as built');
    assert.equal(move.motion, 'turn', 'the draped wrap is turned round, never walked');
    assert.equal(move.frames, MOVEMENT_FRAMES);
    for (const s of shots) {
      assert.deepEqual(shotPose(s), { armAngleDeg: ARM_ANGLE_DEG, armFwdDeg: 0 }, `${s.id}: the stage's own pose`);
      assert.equal(s.faces.length, design.pieces.length, 'the same pieces as the stage');
      assert.equal(typeof s.signature, 'string');
    }
    assert.equal(new Set(shots.map((s) => s.signature)).size, 1);
    assert.equal(/wrap/i.test(shots[0].caption), wrap, `front caption: ${shots[0].caption}`);
  }
  // a right-hip clasp turns the three-quarter the other way
  const right = planShots({ pieces: LODE_DESIGN.pieces.map((p) => (p.kind === 'skirt-base' ? { ...p, cut: { ...p.cut, wrapZip: 'right' } } : p.kind === 'wrap-extension' ? { ...p, cut: { ...p.cut, gather: { ...(p.cut.gather || {}), side: 'right' } } } : p)) });
  assert.ok(right[2].yawDeg > 270, `towards the wearer's right: ${right[2].yawDeg}`);
  // other looks keep their own five shots
  assert.equal(planShots({ pieces: [{ kind: 'skirt-base', cut: {} }] })[0].label, 'Front');
});
