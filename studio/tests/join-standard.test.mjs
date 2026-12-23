// The join interface (Fit Standard JOIN_INTERFACE) and the claims a piece earns for its join
// (js/join-facts.js): every capsule piece, every atelier piece and every marketplace listing with a
// drafted pattern must measure its join edge back to the standard, so that a piece from one maker zips
// onto a base from another; and the words never claim more than the pattern has earned.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../js/standard.js';
import { CAPSULE_PIECES } from '../js/capsule.js';
import { draftModule } from '../js/garments/index.js';
import { pieces } from '../js/collective-data.js';
import { edgeCm, patternJoinCm, joinContract, joinSideFacts, pairFacts, claimLine, CLAIM_WORDS, NOT_SEWN } from '../js/join-facts.js';
import { StudioPage } from '../js/app.js';
import { browse, constructionOf } from '../js/collective.js';

const M = { heightCm: 175, height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BIG = { heightCm: 168, height: 168, bust: 104, waist: 88, hip: 112, hipDepth: 21, thigh: 68, upperArm: 34 };
const BANDS = S.FIT_BANDS.map((b) => b.id);
const JOINED = ['skirt-length', 'trouser-leg', 'sleeve'];

const draftOf = (p, fit, m = M) => {
  const r = draftModule(p.kind, { cut: p.cut, drape: p.drape, measurements: m, fit });
  assert.equal(r.ok, true, `${p.uid || p.id}: ${r.reason || r.error}`);
  return r.draft;
};
const cap = (uid, band = 'B') => draftOf(CAPSULE_PIECES.find((q) => q.uid === uid), { mode: 'band', band });

test('the join interface is data in the standard, identical in both copies, with the three claims', () => {
  const I = S.JOIN_INTERFACE;
  assert.deepEqual(Object.keys(I), ['common', ...JOINED]);
  assert.equal(I.common.toleranceCm, 0.5);
  assert.equal(I.common.seamAllowanceCm, 1);
  assert.deepEqual(I.common.notches, ['zip start', 'quarter points']);
  for (const j of JOINED) {
    assert.ok(I[j].lapCm > 0 && I[j].lapCm <= 4, j);
    assert.match(S.JOINS[j].fastening, new RegExp(I[j].start.replace(/ /g, ' ')), `${j}: the zip starts where the join says`);
  }
  // the skirt base's lip lies within the hem lip the module kind allows
  assert.ok(I['skirt-length'].lapCm <= S.MODULE_KINDS['skirt-base'].hemLipCm[1]);
  assert.deepEqual(S.JOIN_CLAIMS, ['measured', 'drafted', 'simulated']);
  assert.deepEqual(Object.keys(CLAIM_WORDS), S.JOIN_CLAIMS);
  const std = readFileSync(new URL('../../standard/szugar-fit-standard.js', import.meta.url), 'utf8');
  assert.equal(readFileSync(new URL('../js/standard.js', import.meta.url), 'utf8'), std);
  assert.match(std, /JOIN_INTERFACE/);
  for (const j of JOINED) for (const b of BANDS) {
    const c = joinContract(j, b);
    assert.equal(c.circumferenceCm, S.joinCircumference(j, b));
    assert.equal(c.zipLengthCm, c.circumferenceCm, 'both zip halves are the join circumference');
  }
  assert.equal(joinContract('waist', 'B'), null);
});

test('every capsule piece measures its join edge to the standard in every band and made to measure', () => {
  let joins = 0;
  for (const p of CAPSULE_PIECES) {
    for (const b of BANDS) {
      const d = draftOf(p, { mode: 'band', band: b });
      for (const j of d.joins) {
        const f = joinSideFacts(d, j.join);
        assert.equal(f.claim, 'measured', `${p.uid} ${b} ${j.join}: ${f.statement}`);
        assert.ok(Math.abs(f.offCm) <= 0.05, `${p.uid} ${b}: ${f.offCm} cm off`);
        assert.equal(f.band, b);
        assert.equal(f.zipLengthCm, S.joinCircumference(j.join, b));
        joins++;
      }
    }
    for (const m of [M, BIG]) {
      const d = draftOf(p, { mode: 'measure' }, m);
      for (const j of d.joins) {
        const f = joinSideFacts(d, j.join);
        assert.equal(f.claim, 'measured', `${p.uid} made to measure ${j.join}: ${f.statement}`);
        assert.ok(Math.abs(f.offCm) <= 0.05, `${p.uid} made to measure: ${f.offCm} cm off`);
      }
    }
  }
  assert.equal(joins, 11 * BANDS.length, 'eleven capsule pieces carry a join; the waistcoat has none');
  assert.deepEqual(cap('n-waistcoat').joins, []);
  assert.equal(joinSideFacts(cap('n-waistcoat'), 'sleeve'), null);
});

test('the measure reads both drafters’ conventions: tagged segments and named index ranges', () => {
  // the shorts tag each outline segment; the shorts' leg join is front + back, per leg
  const sh = cap('n-shorts');
  const front = sh.pieces.find((pc) => pc.id === 'shorts-base/front'), back = sh.pieces.find((pc) => pc.id === 'shorts-base/back');
  assert.ok(Math.abs(edgeCm(front, 'join') - sh.joins[0].frontCm) < 0.01);
  assert.ok(Math.abs(edgeCm(back, 'join') - sh.joins[0].backCm) < 0.01);
  assert.ok(Math.abs(patternJoinCm(sh, 'trouser-leg') - 75) < 0.01);
  // the sleeve names index ranges into its outline; one sleeve's top edge is the whole join
  const sl = cap('n-bell');
  const piece = sl.pieces.find((pc) => pc.edges && pc.edges.join);
  assert.ok(piece, 'the sleeve piece names its join edge');
  assert.ok(Math.abs(edgeCm(piece, 'join') - 37) < 0.05);
  // the bodice's cap sleeve carries the sleeve join; cut 2, two joins
  const tee = cap('n-tee');
  assert.equal(tee.joins[0].count, 2);
  assert.ok(Math.abs(patternJoinCm(tee, 'sleeve') - 37) < 0.05);
  // a piece cut on the fold counts twice: the mini's front
  const mini = cap('n-mini');
  const mf = mini.pieces.find((pc) => pc.id === 'skirt-base/front');
  assert.equal(mf.onFold, true);
  assert.ok(Math.abs(2 * edgeCm(mf, 'join') + 2 * edgeCm(mini.pieces.find((pc) => pc.id === 'skirt-base/back'), 'join') - 114) < 0.01);
  assert.equal(edgeCm({ outline: [[0, 0], [1, 0]], edges: { hem: [0, 1] } }, 'join'), 0);
  assert.equal(patternJoinCm({ joins: [{ join: 'sleeve' }], pieces: [{ outline: [[0, 0]], edges: {} }] }, 'sleeve'), null);
});

test('every marketplace listing with a drafted pattern earns "pattern measured"; a gathered top is drawn up to the zip', () => {
  const tally = { measured: 0, drafted: 0, simulated: 0 };
  const off = [];
  for (const item of pieces) for (const part of item.parts) {
    const r = draftModule(part.kind, { cut: part.cut, drape: item.drape, measurements: M, fit: { mode: 'band', band: 'B' } });
    assert.equal(r.ok, true, `${item.id}: ${r.reason || r.error}`);
    for (const j of r.draft.joins) {
      const f = joinSideFacts(r.draft, j.join);
      tally[f.claim]++;
      if (f.claim !== 'measured') off.push(`${item.id} ${part.kind}: ${f.statement}`);
      if (r.draft.patternStatus === 'concept') assert.equal(f.claim, 'simulated', item.id);
    }
  }
  assert.deepEqual(off, [], 'no listing is off the standard');
  assert.ok(tally.measured >= 80, JSON.stringify(tally));
  // the curtain's gathered top: cut 1.5 times the join, gathered into it; the balloon leg gathers its hem, not its join
  const curtain = pieces.find((p) => p.id === 'curtain');
  const curtainLength = curtain.parts.find((x) => x.kind === 'skirt-length');
  const cd = draftModule('skirt-length', { cut: curtainLength.cut, drape: curtain.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  assert.equal(cd.summary.gatherRatio, 1.5);
  assert.equal(cd.summary.gatheredEdge, 'join');
  const cut = cd.pieces.reduce((t, pc) => t + edgeCm(pc, 'join') * (pc.onFold ? 2 : 1) * pc.copies, 0);
  assert.ok(Math.abs(cut - 1.5 * 114) < 0.1, `cut ${cut}`);
  assert.ok(Math.abs(patternJoinCm(cd, 'skirt-length') - 114) < 0.05);
  const orb = pieces.find((p) => p.id === 'orb');
  const od = draftModule('trouser-leg', { cut: orb.parts[0].cut, drape: orb.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  assert.equal(od.summary.gatherRatio, 1.5);
  assert.notEqual(od.summary.gatheredEdge, 'join');
  assert.ok(Math.abs(patternJoinCm(od, 'trouser-leg') - 75) < 0.05);
});

test('a 3D concept earns only "simulated", and a measured edge off the standard is said, not hidden', () => {
  const concept = { kind: 'skirt-length', band: 'B', patternStatus: 'concept', pieces: [], joins: [{ join: 'skirt-length', side: 'attaches', band: 'B', circumferenceCm: 114 }] };
  const f = joinSideFacts(concept, 'skirt-length');
  assert.equal(f.claim, 'simulated');
  assert.equal(f.measuredCm, null);
  assert.match(f.statement, /preview only/);
  assert.match(f.statement, /nothing about its skirt length join is validated/);
  const wrong = { ...cap('n-knee'), pieces: cap('n-knee').pieces.map((pc) => ({ ...pc, copies: pc.onFold ? 1 : 3 })) };
  const w = joinSideFacts(wrong, 'skirt-length');
  assert.equal(w.claim, 'drafted');
  assert.match(w.warning, /over the standard/);
  assert.match(w.statement, /measures 142 cm, 28 cm over the standard/);
  const line = claimLine(joinSideFacts(cap('n-midi'), 'skirt-length'));
  assert.equal(line, 'pattern measured · zips onto a band-B skirt length join, 114 cm');
  assert.equal(claimLine(joinSideFacts(cap('n-tee'), 'sleeve')), 'pattern measured · sleeve join provided, 37 cm');
});

test('pairs: capsule looks and the atelier legs meet on the shorts; another band does not; the words never claim a toile', () => {
  for (const [a, b] of [['n-mini', 'n-knee'], ['n-mini', 'n-midi'], ['n-tee', 'n-sleeves'], ['n-tee', 'n-elbow'], ['n-tee', 'n-bell'], ['n-shorts', 'n-bermuda'], ['n-shorts', 'n-trouser'], ['n-shorts', 'n-wide']]) {
    for (const band of BANDS) {
      const pf = pairFacts(cap(a, band), cap(b, band));
      assert.equal(pf.ok, true, `${a}+${b} ${band}: ${pf.reason}`);
      assert.equal(pf.claim, 'measured');
      assert.equal(pf.gapCm, 0);
      assert.ok(pf.statement.endsWith(NOT_SEWN), pf.statement);
      assert.doesNotMatch(pf.statement, /sewn and tested\./, 'the only mention of sewing says it has not been');
    }
  }
  const atlas = pieces.find((p) => p.id === 'atlas');
  const shorts = draftModule('shorts-base', { cut: atlas.parts[0].cut, drape: atlas.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  for (const id of ['meridian', 'tide', 'orb']) {
    const it = pieces.find((p) => p.id === id);
    const leg = draftModule('trouser-leg', { cut: it.parts[0].cut, drape: it.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
    const pf = pairFacts(shorts, leg);
    assert.equal(pf.ok, true, `${id}: ${pf.reason}`);
    assert.match(pf.statement, /^Trouser leg join, band B: one 75 cm reversible separating zip, no\. 5, starting at the inside leg seam\. Both patterns are drafted here/);
    assert.match(pf.statement, /2 cm lip laps the zip/);
  }
  const mixed = pairFacts(cap('n-shorts', 'B'), cap('n-wide', 'C'));
  assert.equal(mixed.ok, false);
  assert.equal(mixed.gapCm, 6);
  assert.match(mixed.reason, /differ by 6 cm \(bands B and C: 75 and 81 cm\): the zip halves would not meet/);
  assert.equal(pairFacts(cap('n-waistcoat'), cap('n-bell')).ok, false);
  assert.match(pairFacts(cap('n-waistcoat'), cap('n-bell')).reason, /no sleeve join/);
  assert.equal(pairFacts(cap('n-tee'), cap('n-mini')).ok, false, 'a base attaches to nothing');
});

test('the studio rows carry the claims: pieces in the look, the state joins and the marketplace rows', () => {
  const p = new StudioPage();
  assert.equal(p.loadSample('capsule', { fitting: true }).ok, true);
  assert.equal(p.assemble({ do: 'attach', piece: 'n-midi' }).ok, true);
  assert.equal(p.assemble({ do: 'attach', piece: 'n-bell' }).ok, true);
  const rows = p.piecesInLook();
  const tee = rows.find((r) => r.uid === 'n-tee'), midi = rows.find((r) => r.uid === 'n-midi'), bell = rows.find((r) => r.uid === 'n-bell');
  assert.deepEqual(tee.joins.map((j) => Object.keys(j)), [['id', 'label', 'where', 'attachedTo']], 'the join rows keep their shape');
  assert.equal(tee.construction.length, 1);
  assert.equal(tee.construction[0].claim, 'measured');
  assert.equal(tee.construction[0].side, 'provides');
  assert.equal(tee.construction[0].claimWords, 'pattern measured');
  assert.ok(tee.construction[0].zipLengthCm > 30);
  assert.equal(tee.pairing, undefined, 'a base pairs with nothing');
  assert.equal(midi.construction[0].side, 'attaches');
  assert.equal(midi.construction[0].start, 'left side seam');
  assert.equal(midi.construction[0].lapCm, 2.5);
  assert.equal(midi.pairing.ok, true);
  assert.equal(midi.pairing.with, 'n-mini');
  assert.equal(midi.pairing.claim, 'measured');
  assert.ok(midi.pairing.says.endsWith(NOT_SEWN));
  assert.equal(bell.pairing.with, 'n-tee');
  assert.equal(bell.pairing.ok, true);
  // the fitting top is detachable: its sleeve head travels with the sleeve and zips at the armhole, and the
  // words say so, with the armhole, the crown and the ease, and that it is a prototype for a toile
  assert.match(tee.construction[0].says, /measures 37 cm on the stitching line/);
  assert.match(tee.construction[0].says, /zips off at the armhole with the sleeve: armhole 40 cm, crown 41\.5 cm \(1\.5 cm of ease/);
  assert.match(tee.construction[0].says, /fitting prototype/);
  assert.match(bell.construction[0].says, /carries the top’s sleeve head: crown 41\.5 cm onto the 40 cm armhole/);
  assert.match(bell.pairing.says, /armhole 40 cm, crown 41\.5 cm, 1\.5 cm of ease\. Not sewn and tested/);
  const state = p.getState();
  for (const m of state.outfit.modules) for (const j of m.joins) assert.equal(j.claim, 'measured', `${m.name} ${j.join}`);
  assert.match(state.pageFacts.joinInterface, /both zip halves are the band's join circumference/);
  assert.match(state.pageFacts.joinInterface, /skirt base 2\.5 cm, shorts and bodice 2 cm/);
  assert.match(state.pageFacts.joinClaims, /'pattern measured'.*'pattern drafted'.*'3D concept'/);
  assert.match(state.pageFacts.joinClaims, /No claim says a join has been sewn and worn/);
  // the marketplace: a leg drafted at the band of the shorts worn, a top's own sleeve joins, nothing for a sleeveless top
  const q = new StudioPage();
  assert.equal(q.loadSample('capsule', { fitting: true }).ok, true);
  assert.equal(q.assemble({ do: 'swap', piece: 'n-mini', with: 'n-shorts' }).ok, true); // the fitting sample starts in the mini
  const legs = browse(q, 'legs');
  assert.ok(legs.matches.length >= 1);
  for (const m of legs.matches) assert.match(m.construction, /^pattern measured · zips onto a band-[A-F] trouser leg join, \d+ cm$/, m.name);
  const orb = pieces.find((x) => x.id === 'orb');
  assert.match(constructionOf(orb, q), /^pattern measured · zips onto a band-[A-F] trouser leg join/);
  const vesper = pieces.find((x) => x.id === 'vesper');
  assert.match(constructionOf(vesper, q), /^pattern measured · zips onto a band-[A-F] sleeve join, \d+ cm$/);
  const sleeveless = pieces.find((x) => x.parts.length === 1 && x.parts[0].kind === 'bodice' && (x.parts[0].cut?.shoulder?.style === 'none' || ['halter', 'strapless'].includes(x.parts[0].cut?.neck?.style)));
  if (sleeveless) assert.equal(constructionOf(sleeveless, q), '');
});
