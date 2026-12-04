// Fit Standard 0.2 for the capsule (BUILD-CAPSULE §1.3, §1.9 item 4, contract K5): three joins only,
// the skirt-length join 36 cm below the waist (the mini base the founder approved), knee and midi hems
// where they were, and every capsule cut drafts at bands A-F. The four copies of the standard stay
// byte-identical. Replaces standard-wrap.test.mjs (the one-sided join and its extension are gone).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as S from '../js/standard.js';
import { draftModule, draftOutfit, DESIGN_KINDS, KINDS } from '../js/garments/index.js';
import * as D from '../js/design-spec.js';

const md5 = (rel) => createHash('md5').update(readFileSync(new URL(`../../${rel}`, import.meta.url))).digest('hex');
const COPIES = ['standard/szugar-fit-standard.js', 'studio/js/standard.js', 'designers/pipacs/js/standard.js', 'designers/kavics/js/standard.js'];
const topOf = (b) => ({ bust: b.bust[1], waist: b.waist[1], hip: b.hip[1], hipDepth: 20.5, height: 168 });
const DISPLAY = { bust: 87, waist: 65, hip: 93, hipDepth: 20.5, height: 175 }; // the capsule's display figure (§1.2)

// §1.3, copied as literals (C1A's capsule.js is the source of truth for the site; this pins the Standard
// side of the same cuts). crepe(a, b) as in §1.3.
const crepe = (a, b) => ({ side1: { colour: a, finish: 'crepe' }, side2: { colour: b, finish: 'crepe' }, edges: 'clean' });
const CAPSULE = [
  { uid: 'n-tee', kind: 'bodice', cut: { body: { length: 'waist', fit: 'fitted', closure: 'back-zip', waistLap: true }, neck: { style: 'crew' }, shoulder: { style: 'cap' }, hem: { shape: 'level' } }, faces: crepe('pearl', 'black') },
  { uid: 'n-waistcoat', kind: 'bodice', cut: { body: { length: 'waist', fit: 'fitted', closure: 'cf-zip', waistLap: true }, neck: { style: 'v', depthCm: 14, widthCm: 7 }, shoulder: { style: 'none' }, hem: { shape: 'level' } }, faces: crepe('caramel', 'oxblood') },
  { uid: 'n-sleeves', kind: 'sleeve', cut: { sleeve: { length: 'wrist', profile: 'straight', cuff: { type: 'none' } } }, faces: crepe('pearl', 'black') },
  { uid: 'n-elbow', kind: 'sleeve', cut: { sleeve: { length: 'elbow', profile: 'straight', cuff: { type: 'none' } } }, faces: crepe('pearl', 'black') },
  { uid: 'n-bell', kind: 'sleeve', cut: { sleeve: { length: 'three-quarter', profile: 'custom', shape: { elbow: 0.8, wrist: 0.95, hem: 1.2 }, folds: 'flared', cuff: { type: 'none' } } }, faces: crepe('pearl', 'black') },
  { uid: 'n-mini', kind: 'skirt-base', cut: { pleats: { style: 'none' } }, faces: crepe('black', 'caramel') },
  { uid: 'n-knee', kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette: 'pencil', taper: 0.85 }, slits: [{ at: 'cb', heightCm: 15 }] }, faces: crepe('black', 'caramel') },
  { uid: 'n-midi', kind: 'skirt-length', cut: { skirt: { length: 'midi', silhouette: 'a-line' } }, faces: crepe('black', 'caramel') },
  { uid: 'n-shorts', kind: 'shorts-base', cut: {}, faces: crepe('black', 'caramel') },
  { uid: 'n-bermuda', kind: 'trouser-leg', cut: { leg: { length: 'knee', silhouette: 'straight', crease: true } }, faces: crepe('black', 'caramel') },
  { uid: 'n-trouser', kind: 'trouser-leg', cut: { leg: { length: 'ankle', silhouette: 'column', shape: { knee: 0.64, hem: 0.5 }, crease: true } }, faces: crepe('black', 'caramel') },
  { uid: 'n-wide', kind: 'trouser-leg', cut: { leg: { length: 'ankle', silhouette: 'wide', shape: { knee: 0.9, hem: 0.95 }, crease: true } }, faces: crepe('black', 'caramel') },
];
const byUid = (uid) => CAPSULE.find((p) => p.uid === uid);
const draft = (p, m, fit) => draftModule(p.kind, { measurements: m, fit, cut: p.cut, faces: p.faces, drape: 'medium' });

test('the four copies of the standard are identical and say 0.2', () => {
  assert.equal(new Set(COPIES.map(md5)).size, 1);
  assert.equal(S.STANDARD_VERSION, '0.2');
});

test('only three joins exist; the skirt-length join is 36 cm below the waist with an unchanged circumference', () => {
  assert.deepEqual(Object.keys(S.JOINS), ['skirt-length', 'trouser-leg', 'sleeve']);
  const SL = S.JOINS['skirt-length'];
  assert.equal(SL.distanceBelowWaistCm, 36);
  assert.match(SL.where, /36 cm below the waistline \(the skirt base is a mini\)/);
  // hip[1] + 10, so the band rings are what they were
  assert.deepEqual(S.FIT_BANDS.map((b) => S.joinCircumference('skirt-length', b.id)), [104, 114, 124, 134, 144, 154]);
  assert.deepEqual(S.FIT_BANDS.map((b) => S.joinCircumference('trouser-leg', b.id)), S.FIT_BANDS.map((b) => Math.round(S.DERIVED.thigh({ hip: b.hip[1] }) + 12)));
  assert.deepEqual(S.FIT_BANDS.map((b) => S.joinCircumference('sleeve', b.id)), [34, 37, 40, 43, 47, 50]);
  assert.equal(S.JOINS['trouser-leg'].distanceBelowCrotchCm, 6);
  assert.equal(S.JOINS.sleeve.distanceBelowShoulderCm, 10);
  for (const j of Object.values(S.JOINS)) assert.equal(j.sided, undefined, `${j.name} is all round, never one-sided`);
  assert.equal(S.joinCircumference('no-such-join', 'A'), null);
});

test('six module kinds, no optional joins; the waist lap, adjusters and lip hem stay', () => {
  assert.deepEqual(Object.keys(S.MODULE_KINDS).sort(), [...KINDS].sort());
  assert.deepEqual([...DESIGN_KINDS], [...KINDS]);
  assert.deepEqual([...D.DESIGN_KINDS].sort(), [...KINDS].sort());
  for (const [kind, spec] of Object.entries(S.MODULE_KINDS)) {
    assert.equal(spec.optionalJoins, undefined, kind);
    for (const j of [...(spec.joins || []), ...(spec.attachesAt ? [spec.attachesAt] : [])]) assert.ok(S.JOINS[j], `${kind} names a join that exists (${j})`);
  }
  assert.deepEqual(S.MODULE_KINDS['skirt-base'], { role: 'base', joins: ['skirt-length'], adjusters: ['waist-tabs'], hemLipCm: [0, 4] });
  assert.deepEqual(Object.keys(S.ADJUSTERS), ['waist-tabs', 'side-lacing']);
  assert.equal(S.ADJUSTERS['waist-tabs'].takesInCm, 10);
  assert.equal(S.ADJUSTERS['side-lacing'].takesInCm, 10);
  assert.equal(S.WAIST_LAP.snaps, 4);
  assert.equal(S.WAIST_LAP.depthCm, 1.5);
  assert.deepEqual(S.WAIST_LAP.at, ['CF', 'CB', 'front princess ×2']);
  assert.equal(S.FIT_BANDS.length, 6);
  // the design vocabulary: the six kinds' fields only; the skirt base keeps pleats, slits and the lip hem
  assert.deepEqual(Object.keys(D.CUT_FIELDS).sort(), [...KINDS].sort());
  assert.deepEqual([...D.CUT_FIELDS['skirt-base']], ['pleats', 'slits', 'hemLip']);
  assert.ok(D.CUT_SCHEMA.properties.hemLip, 'the lip hem stays');
});

test('canJoin: same join and band only; codes place and band; carriesJoin', () => {
  assert.deepEqual(S.canJoin({ join: 'skirt-length', band: 'C' }, { join: 'skirt-length', band: 'C' }), { ok: true, circumferenceCm: 124 });
  assert.equal(S.canJoin({ join: 'skirt-length', band: 'A' }, { join: 'trouser-leg', band: 'A' }).code, 'place');
  const band = S.canJoin({ join: 'sleeve', band: 'A' }, { join: 'sleeve', band: 'B' });
  assert.equal(band.code, 'band');
  assert.match(band.reason, /34 vs 37 cm/);
  // a side no longer matters: there is no sided join
  assert.equal(S.canJoin({ join: 'skirt-length', band: 'B', side: 'left' }, { join: 'skirt-length', band: 'B', side: 'right' }).ok, true);
  assert.equal(S.canJoin(null, { join: 'sleeve', band: 'A' }).ok, false);
  assert.equal(S.carriesJoin('skirt-base', 'skirt-length'), true);
  assert.equal(S.carriesJoin('skirt-length', 'skirt-length'), true);
  assert.equal(S.carriesJoin('bodice', 'skirt-length'), false);
  assert.equal(S.carriesJoin('shorts-base', 'trouser-leg'), true);
  assert.equal(S.carriesJoin('nothing', 'sleeve'), false);
});

test('the mini drafts to the 36 cm join at every band and made to measure', () => {
  for (const [m, fit] of [...S.FIT_BANDS.map((b) => [topOf(b), { mode: 'band', band: b.id }]), [DISPLAY, { mode: 'measure' }]]) {
    const r = draft(byUid('n-mini'), m, fit);
    assert.ok(r.ok, r.reason);
    const d = r.draft;
    assert.equal(d.summary.lengthCm, 36, `${fit.band || 'measure'}: the mini is 36 cm`);
    assert.deepEqual(d.shape3d.rings.map((q) => q.d), [0, m.hipDepth, 36]);
    assert.equal(d.shape3d.rings[2].circ, S.joinCircumference('skirt-length', d.band));
    assert.deepEqual(d.joins.map((j) => [j.join, j.side, j.circumferenceCm]), [['skirt-length', 'provides', S.joinCircumference('skirt-length', d.band)]]);
    assert.equal(d.reversible, true);
    assert.ok(d.adjusters.some((a) => a.id === 'waist-tabs'), 'the waist tabs');
    assert.ok(d.notes.some((n) => /36 cm below/.test(n)), 'the notes give the 36 cm join');
  }
  // the lip hem still runs on past the join
  const lip = draftModule('skirt-base', { measurements: DISPLAY, fit: { mode: 'band', band: 'A' }, cut: { hemLip: true } });
  assert.ok(lip.ok, lip.reason);
  assert.equal(lip.draft.summary.finishedLengthCm, 40);
  assert.equal(lip.draft.shape3d.hemLipCm, 4);
});

// The knee and midi hems as drafted with the 30 cm join (before this change), copied as literals:
// [finished length from the waist, hem circumference] per body. The join moved, the hems did not.
const HEMS = {
  display: { knee: [60.37, 88.4], midi: [77, 146.3] },
  A: { knee: [57.96, 88.4], midi: [73.92, 143.53] },
  B: { knee: [57.96, 96.9], midi: [73.92, 153.53] },
  C: { knee: [57.96, 105.4], midi: [73.92, 163.53] },
  D: { knee: [57.96, 113.9], midi: [73.92, 173.53] },
  E: { knee: [57.96, 122.4], midi: [73.92, 183.53] },
  F: { knee: [57.96, 130.9], midi: [73.92, 193.53] },
};

test('the knee and midi lengths start at the 36 cm join and keep their hems where they were', () => {
  for (const [id, want] of Object.entries(HEMS)) {
    const b = S.FIT_BANDS.find((x) => x.id === id);
    const m = b ? topOf(b) : DISPLAY, fit = b ? { mode: 'band', band: id } : { mode: 'measure' };
    for (const [name, uid] of [['knee', 'n-knee'], ['midi', 'n-midi']]) {
      const r = draft(byUid(uid), m, fit);
      assert.ok(r.ok, `${id} ${name}: ${r.reason}`);
      const s = r.draft.summary;
      assert.equal(s.totalLengthFromWaistCm, want[name][0], `${id} ${name}: hem height`);
      assert.ok(Math.abs(s.lengthCm - (want[name][0] - 36)) < 0.011, `${id} ${name}: the length runs from the 36 cm join (${s.lengthCm})`);
      assert.equal(s.hemCm, want[name][1], `${id} ${name}: hem circumference`);
      assert.equal(r.draft.shape3d.rings[0].circ, S.joinCircumference('skirt-length', r.draft.band), `${id} ${name}: top ring is the join`);
    }
  }
  // the capsule midi is the vocabulary A-line, 1.35 × the join; the pencil keeps its taper and its 15 cm slit
  const midi = draft(byUid('n-midi'), topOf(S.FIT_BANDS[1]), { mode: 'band', band: 'B' }).draft;
  assert.equal(midi.shape3d.design.rings.at(-1).ratio, 1.35);
  const knee = draft(byUid('n-knee'), DISPLAY, { mode: 'measure' }).draft;
  assert.deepEqual(knee.summary.slits, [{ at: 'cb', heightCm: 15 }]);
  assert.ok(!knee.warnings.some((w) => /slit/.test(w)), 'the 15 cm slit fits the shorter knee length');
});

test('every capsule cut (§1.3) drafts at bands A-F: status D, its join exact, outfits zip together', () => {
  for (const b of S.FIT_BANDS) {
    const m = topOf(b), fit = { mode: 'band', band: b.id };
    for (const p of CAPSULE) {
      const r = draft(p, m, fit);
      assert.ok(r.ok, `${p.uid} band ${b.id}: ${r.reason}`);
      const d = r.draft;
      assert.equal(d.band, b.id, p.uid);
      assert.equal(d.patternStatus, 'drafted', `${p.uid} band ${b.id}: ${JSON.stringify(d.conceptFeatures)}`);
      assert.deepEqual(d.conceptFeatures, [], `${p.uid} band ${b.id}`);
      assert.equal(d.reversible, true, p.uid);
      assert.ok(d.pieces.length > 0, p.uid);
      for (const j of d.joins || []) {
        assert.ok(S.JOINS[j.join], `${p.uid}: ${j.join} is a Standard join`);
        assert.equal(j.circumferenceCm, S.joinCircumference(j.join, b.id), `${p.uid} band ${b.id} ${j.join}`);
      }
      if (p.uid === 'n-waistcoat') assert.deepEqual(d.joins || [], [], 'the waistcoat has no sleeve join');
    }
    // the capsule's garments zip together (one sleeve pair, one length or one pair of legs at a time)
    const sets = [['n-tee', 'n-sleeves'], ['n-tee', 'n-elbow'], ['n-tee', 'n-bell'], ['n-mini', 'n-knee'], ['n-mini', 'n-midi'],
      ['n-shorts', 'n-bermuda'], ['n-shorts', 'n-trouser'], ['n-shorts', 'n-wide'], ['n-tee', 'n-sleeves', 'n-mini', 'n-midi'], ['n-waistcoat', 'n-shorts', 'n-wide']];
    for (const set of sets) {
      const o = draftOutfit(set.map((uid) => { const p = byUid(uid); return { kind: p.kind, cut: p.cut, faces: p.faces, drape: 'medium' }; }), { measurements: m, fit, fabric: false });
      assert.ok(o.ok, `${set} band ${b.id}: ${o.reason}`);
      assert.ok(o.joinsOk, `${set} band ${b.id}: ${JSON.stringify(o.joinChecks)}`);
      assert.deepEqual(o.missing, [], `${set} band ${b.id}`);
      const extensions = set.filter((uid) => S.MODULE_KINDS[byUid(uid).kind].role === 'extension').length;
      assert.equal(o.joinChecks.length, extensions, `${set}: one join check per extension`);
    }
  }
});
