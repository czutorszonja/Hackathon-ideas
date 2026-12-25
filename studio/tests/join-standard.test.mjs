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
import { COMMON_DEFAULTS } from '../js/garments/common.js';
import { pieces } from '../js/collective-data.js';
import { edgeCm, patternJoinCm, joinContract, joinSharesCm, joinSideFacts, pairFacts, claimLine, CLAIM_WORDS, NOT_SEWN } from '../js/join-facts.js';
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
  // the interface states what the drafters cut (review of 23 Dec 2026): their seam allowance, the match
  // points every join edge has, and a lip only where a pattern can cut one
  assert.equal(I.common.seamAllowanceCm, COMMON_DEFAULTS.allowances.seamAllowanceCm);
  assert.equal(I.common.seamAllowanceCm, 1.5);
  assert.deepEqual(I.common.notches, ['zip start at a seam', 'opposite point at a seam, a fold or a notch']);
  for (const j of JOINED) {
    assert.ok(I[j].lapCm >= 0 && I[j].lapCm <= 4, j);
    assert.match(S.JOINS[j].fastening, new RegExp(I[j].start.replace(/ /g, ' ')), `${j}: the zip starts where the join says`);
  }
  // the lips the drafters cut are the lap hems of the two bases (skirt, and since 24 Dec 2026 the shorts), at the
  // depth the module kind allows; the tops draft none, and the interface says so
  assert.equal(I['skirt-length'].lapCm, S.MODULE_KINDS['skirt-base'].hemLipCm[1]);
  assert.equal(I['trouser-leg'].lapCm, S.MODULE_KINDS['shorts-base'].hemLipCm[1]);
  assert.equal(I.sleeve.lapCm, 0);
  assert.match(I['trouser-leg'].lap, /^optional: a shorts base may run on past each leg zip as a lap hem/);
  assert.match(I['skirt-length'].lap, /^optional/);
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
    // the Atlas shorts are cut with a lap hem over the leg zip, and the words say so, at the depth the pattern cuts
    assert.match(pf.statement, /lip laps the zip/);
    assert.equal(pf.base.lapCm, 4);
    // the studio's own shorts have the same lap hem
    assert.equal(pairFacts(cap('n-shorts'), leg).base.lapCm, 4);
    // shorts cut without one (a look saved earlier) say what their pattern has, not what the standard offers
    const plain = pairFacts(draftModule('shorts-base', { cut: {}, measurements: M, fit: { mode: 'band', band: 'B' } }).draft, leg);
    assert.equal(plain.ok, true, plain.reason);
    assert.doesNotMatch(plain.statement, /lip laps the zip/);
    assert.match(plain.statement, /The zip tape lies between the two layers at the base’s hem; this pattern cuts no lip\. Not sewn and tested/);
    assert.equal(plain.base.lapCm, null);
  }
  // the lap is in the paper: both layers of the shorts run 4 cm on past the zip line, and the join edge measures the same
  const flat = draftModule('shorts-base', { cut: {}, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  const deep = (d, id) => { const ys = d.pieces.find((pc) => pc.id === id).outline.map((q) => q[1]); return Math.max(...ys) - Math.min(...ys); };
  for (const id of ['shorts-base/front', 'shorts-base/back']) assert.ok(Math.abs(deep(shorts, id) - deep(flat, id) - 4) < 0.05, `${id} ${deep(shorts, id) - deep(flat, id)}`);
  assert.ok(Math.abs(patternJoinCm(shorts, 'trouser-leg') - patternJoinCm(flat, 'trouser-leg')) < 0.01);
  // a skirt base cut with a lip hem has a lip, at the depth its own pattern cuts, and only then is it said
  const lipped = draftModule('skirt-base', { cut: { hemLip: true }, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  assert.equal(lipped.summary.hemLipCm, 4);
  const lp = pairFacts(lipped, cap('n-knee'));
  assert.equal(lp.ok, true, lp.reason);
  assert.equal(lp.base.lapCm, 4);
  assert.match(lp.statement, /The base’s 4 cm lip laps the zip\. Not sewn and tested/);
  assert.equal(pairFacts(cap('n-mini'), cap('n-knee')).base.lapCm, 4, 'the studio’s own mini is cut with it');
  const plain = pairFacts(draftModule('skirt-base', { cut: {}, measurements: M, fit: { mode: 'band', band: 'B' } }).draft, cap('n-knee'));
  assert.equal(plain.base.lapCm, null);
  assert.match(plain.statement, /this pattern cuts no lip/);
  // a gathered length says its top is gathered into the join: no plain band is claimed
  const curtain = pieces.find((p) => p.id === 'curtain');
  const cl = curtain.parts.find((x) => x.kind === 'skirt-length');
  const gathered = joinSideFacts(draftModule('skirt-length', { cut: cl.cut, drape: curtain.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft, 'skirt-length');
  assert.equal(gathered.gatheredIntoJoin, true);
  assert.match(gathered.statement, /gathered straight into the join, so there is no plain band below the zip/);
  assert.equal(joinSideFacts(cap('n-knee'), 'skirt-length').gatheredIntoJoin, undefined);
  assert.equal(joinContract('skirt-length', 'B').plain, 'recommended');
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
  assert.equal(midi.construction[0].lapCm, null, 'an extension cuts no lip');
  assert.equal(rows.find((r) => r.uid === 'n-mini').construction[0].lapCm, 4, 'the mini’s hem laps the zip');
  assert.equal(midi.pairing.ok, true);
  assert.equal(midi.pairing.with, 'n-mini');
  assert.equal(midi.pairing.claim, 'measured');
  assert.ok(midi.pairing.says.endsWith(NOT_SEWN));
  assert.equal(bell.pairing.with, 'n-tee');
  assert.equal(bell.pairing.ok, true);
  // the fitting top is detachable: its sleeve head travels with the sleeve and zips at the armhole, and the
  // words say so, with the armhole, the crown and the ease, and that it is a prototype for a toile
  assert.match(tee.construction[0].says, /measures 37 cm on the stitching line/);
  assert.match(tee.construction[0].says, /zips off at the armhole with the sleeve: armhole 40 cm, crown 41\.5 cm \(1\.5 cm of ease, as designed for a set-in sleeve head\)/);
  // the fastening to the top is the armhole zip; the 37 cm standard edge is the head's lower edge
  assert.equal(tee.construction[0].at, 'armhole');
  assert.equal(tee.construction[0].zipLengthCm, 40);
  assert.equal(tee.construction[0].joinEdgeCm, 37);
  assert.equal(bell.construction[0].at, 'armhole');
  assert.match(bell.pairing.says, /^Sleeve join, band B: the 37 cm standard edge is the sleeve head’s lower edge, where the sleeve joins its head\./);
  assert.match(bell.pairing.says, /so the zip to the top is at the armhole/);
  assert.doesNotMatch(bell.pairing.says, /one 37 cm reversible separating zip|lip/);
  assert.match(tee.construction[0].says, /fitting prototype/);
  assert.match(bell.construction[0].says, /carries the top’s sleeve head: crown 41\.5 cm onto the 40 cm armhole/);
  assert.match(bell.pairing.says, /armhole 40 cm, crown 41\.5 cm, 1\.5 cm of ease\. Not sewn and tested/);
  const state = p.getState();
  for (const m of state.outfit.modules) for (const j of m.joins) assert.equal(j.claim, 'measured', `${m.name} ${j.join}`);
  assert.match(state.pageFacts.joinInterface, /both zip halves are the band's join circumference/);
  assert.match(state.pageFacts.joinInterface, /1\.5 cm seam allowance/);
  assert.match(state.pageFacts.joinInterface, /a lip over the zip is cut on a mini or shorts made with a lap hem \(4 cm, as the studio's own are; the tops cut none\)/);
  assert.match(state.pageFacts.joinInterface, /a recommendation to makers/);
  assert.doesNotMatch(state.pageFacts.joinInterface, /quarter points|The base laps the zip with a lip/);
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

test('the mini sleeves are the top’s own measured sleeve head, not a 3D concept', () => {
  const p = new StudioPage();
  assert.equal(p.loadSample('capsule', { fitting: true }).ok, true);
  const mini = p.available.find((q) => q.kind === 'sleeve' && /mini/i.test(p.nameOf(q)));
  assert.ok(mini, 'the fitting shelf offers the mini sleeves');
  assert.equal(p.assemble({ do: 'attach', piece: mini.uid }).ok, true);
  const rows = p.piecesInLook();
  const row = rows.find((r) => r.uid === mini.uid);
  const c = row.construction[0];
  assert.equal(c.claim, 'measured', c.says);
  assert.equal(c.measuredCm, 37);
  assert.equal(c.at, 'armhole');
  assert.match(c.says, /^These sleeves are the top’s own sleeve head, drafted with the top: its sleeve join edge measures 37 cm on the stitching line/);
  assert.match(c.says, /It is the top’s sleeve head: crown 41\.5 cm onto the 40 cm armhole \(1\.5 cm of designed ease\), zipped at the armhole\./);
  assert.doesNotMatch(c.says, /3D concept|preview only/);
  assert.equal(row.pairing.ok, true, row.pairing.says);
  assert.equal(row.pairing.claim, 'measured');
  assert.doesNotMatch(row.pairing.says, /3D concept|lip/);
  for (const m of p.getState().outfit.modules) for (const j of m.joins) assert.equal(j.claim, 'measured', `${m.name} ${j.join}`);
});

test('the crown check uses the ease the top was designed with: a head that does not fit its armhole is refused', () => {
  const p = new StudioPage();
  assert.equal(p.loadSample('capsule', { fitting: true }).ok, true);
  assert.equal(p.assemble({ do: 'attach', piece: 'n-bell' }).ok, true);
  const drafts = p.previewDrafts();
  const top = drafts.find((d) => d.kind === 'bodice'), bell = drafts.find((d) => d.kind === 'sleeve');
  assert.equal(top.summary.capMode, 'set');
  assert.equal(top.summary.capCrownEaseCm, 1.5, 'the designed ease travels on the summary');
  assert.equal(bell.summary.crownEaseCm, 1.5);
  const good = pairFacts(top, bell);
  assert.equal(good.ok, true, good.reason);
  assert.ok(Math.abs(good.crownGapCm) <= 0.1, `crown gap ${good.crownGapCm}`);
  assert.equal(good.base.armhole.easeCm, 1.5);
  // the same head on an armhole 4 cm smaller: the check fails and says by how much (it could not, before)
  const tight = { ...top, summary: { ...top.summary, armholeSewnCm: top.summary.armholeSewnCm - 4 } };
  const bad = pairFacts(tight, bell);
  assert.equal(bad.ok, false);
  assert.ok(Math.abs(bad.crownGapCm - 4) <= 0.1, `crown gap ${bad.crownGapCm}`);
  assert.match(bad.reason, /crown \(41\.5 cm\) is 4 cm more than the armhole and its designed ease \(36 \+ 1\.5 cm\)/);
  assert.match(joinSideFacts(tight, 'sleeve').statement, /the crown measures 4 cm over that/);
});

test('a flat shoulder claims no ease: its crown is sewn into the upper armhole and the underarm is open', () => {
  const flat = pieces.filter((it) => it.parts.some((x) => x.kind === 'bodice' && x.cut?.shoulder?.style === 'flat'));
  assert.ok(flat.length >= 3, 'the catalogue has flat-shoulder tops');
  for (const it of flat) {
    const part = it.parts.find((x) => x.kind === 'bodice');
    const d = draftModule('bodice', { cut: part.cut, drape: it.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
    assert.equal(d.summary.capMode, 'flat', it.id);
    assert.equal(d.summary.capCrownEaseCm, undefined, `${it.id}: no designed ease on a flat crown`);
    const detachable = { ...d, shape3d: { ...d.shape3d, detachable: true } };
    const f = joinSideFacts(detachable, 'sleeve');
    assert.equal(f.armhole.setIn, false);
    assert.equal(f.armhole.easeCm, null);
    assert.ok(f.armhole.openCm > 5, `${it.id}: the open underarm edge is ${f.armhole.openCm} cm, and is not called ease`);
    assert.match(f.statement, /upper armhole \d+(\.\d)? cm; its \d+(\.\d)? cm crown is sewn into that upper armhole and the underarm stays open/);
    assert.doesNotMatch(f.statement, /of ease|set-in/);
  }
});

// ---------------------------------------------------------------- where the seams fall (24 Dec 2026)
// Two join edges of one length can still put their seams in different places: the zip closes and the
// far seam of the extension sits off the base's. The interface names the seam opposite the zip start,
// and a pair says whether it is in the same place on both patterns.

test('the interface names the seam opposite the zip start, and none on a one-piece sleeve', () => {
  assert.equal(S.JOIN_INTERFACE['skirt-length'].opposite, 'right side seam');
  assert.equal(S.JOIN_INTERFACE['trouser-leg'].opposite, 'outside leg seam');
  assert.equal(S.JOIN_INTERFACE.sleeve.opposite, null);
  assert.equal(S.JOIN_INTERFACE.common.seamToleranceCm, 0.5);
  const c = joinContract('skirt-length', 'B');
  assert.equal(c.opposite, 'right side seam');
  assert.equal(c.seamToleranceCm, 0.5);
});

test('a pattern says where its opposite seam falls: front and back shares of the join edge', () => {
  const mini = cap('n-mini', 'B'), knee = cap('n-knee', 'B');
  const a = joinSharesCm(mini, 'skirt-length'), b = joinSharesCm(knee, 'skirt-length');
  assert.deepEqual(a, b, 'the base and the length put their side seams in the same place');
  assert.ok(Math.abs(a.frontCm + a.backCm - S.joinCircumference('skirt-length', 'B')) <= 0.01, 'the two shares are the whole join');
  assert.ok(a.frontCm > a.backCm, 'the side seams sit a little behind the side of the body');
  const shorts = cap('n-shorts', 'B'), legs = cap('n-trouser', 'B');
  const s = joinSharesCm(shorts, 'trouser-leg'), l = joinSharesCm(legs, 'trouser-leg');
  assert.deepEqual(s, l, 'one leg of the shorts and one trouser leg: inside and outside seams in the same place');
  assert.ok(Math.abs(s.frontCm + s.backCm - S.joinCircumference('trouser-leg', 'B')) <= 0.01);
  assert.equal(joinSharesCm(cap('n-bell', 'B'), 'sleeve'), null, 'a sleeve is one piece: no seam to place');
  // a gathered length: its shares are as gathered, not as cut
  const curtain = pieces.find((p) => p.id === 'curtain');
  const cd = draftModule('skirt-length', { cut: curtain.parts.at(-1).cut, drape: curtain.drape, measurements: M, fit: { mode: 'band', band: 'B' } }).draft;
  assert.deepEqual(joinSharesCm(cd, 'skirt-length'), a, 'gathered into the join, the curtain length meets the same side seams');
  // the side facts carry it; a concept and a sleeve do not
  const side = joinSideFacts(mini, 'skirt-length');
  assert.equal(side.toOppositeCm, a.frontCm);
  assert.equal(side.backCm, a.backCm);
  assert.equal(joinSideFacts(cap('n-bell', 'B'), 'sleeve').toOppositeCm, undefined);
});

test('a pair says whether the seams meet, and a pair whose seams are apart has not earned "measured"', () => {
  for (const band of BANDS) {
    const skirt = pairFacts(cap('n-mini', band), cap('n-midi', band));
    assert.equal(skirt.seamsMeet, true, `band ${band} mini + midi`);
    assert.equal(skirt.seamGapCm, 0);
    assert.equal(skirt.claim, 'measured');
    const legs = pairFacts(cap('n-shorts', band), cap('n-wide', band));
    assert.equal(legs.seamsMeet, true, `band ${band} shorts + wide legs`);
  }
  const good = pairFacts(cap('n-mini', 'B'), cap('n-knee', 'B'));
  assert.match(good.statement, /The seams meet: from the left side seam to the right side seam is 58 cm on both\./);
  const legs = pairFacts(cap('n-shorts', 'B'), cap('n-trouser', 'B'));
  assert.match(legs.statement, /The seams meet: from the inside leg seam to the outside leg seam is 34\.5 cm on both\./);
  // a sleeve pair: nothing measured there, nothing said
  const sleeve = pairFacts(cap('n-tee', 'B'), cap('n-bell', 'B'));
  assert.equal(sleeve.seamsMeet, undefined);
  assert.doesNotMatch(sleeve.statement, /seams meet|seams do not meet/);
  // a length whose join is the right length with its side seams 2 cm further forward: the zip closes,
  // the seams do not meet, and the pair is no longer "measured"
  const whole = S.joinCircumference('skirt-length', 'B');
  const rect = (w) => [[0, 0], [w, 0], [w, 30], [0, 30]];
  const moved = {
    kind: 'skirt-length', band: 'B', patternStatus: 'drafted', summary: {},
    joins: [{ join: 'skirt-length', side: 'attaches', band: 'B', count: 1 }],
    pieces: [
      { id: 'skirt-length/front', outline: rect(30), edgeTags: ['join', 'side', 'hem', 'fold'], onFold: true },
      { id: 'skirt-length/back', outline: rect((whole - 60) / 2), edgeTags: ['join', 'side', 'hem', 'cb'], copies: 2 },
    ],
  };
  assert.equal(joinSideFacts(moved, 'skirt-length').claim, 'measured', 'its own edge is the standard length');
  const off = pairFacts(cap('n-mini', 'B'), moved);
  assert.equal(off.ok, true, 'the zip halves are one length');
  assert.equal(off.seamsMeet, false);
  assert.equal(off.seamGapCm, 2);
  assert.equal(off.claim, 'drafted');
  assert.match(off.statement, /The zip closes, but the seams do not meet: from the left side seam to the right side seam is 58 cm on the base and 60 cm on the piece, so that seam would sit 2 cm off\./);
  assert.match(off.statement, new RegExp(NOT_SEWN.replace(/[.]/g, '\\.') + '$'));
  // within the seam tolerance it still meets
  const near = { ...moved, pieces: [{ ...moved.pieces[0], outline: rect(29.2) }, { ...moved.pieces[1], outline: rect((whole - 58.4) / 2) }] };
  assert.equal(pairFacts(cap('n-mini', 'B'), near).seamsMeet, true);
});

test('every skirt and leg pair of the capsule and the marketplace meets at its seams, in every band', () => {
  const all = [...CAPSULE_PIECES.map((p) => ({ id: p.uid, kind: p.kind, cut: p.cut, drape: p.drape })),
    ...pieces.flatMap((it) => it.parts.map((part) => ({ id: it.id, kind: part.kind, cut: part.cut, drape: it.drape || part.drape })))];
  let checked = 0;
  for (const band of ['A', 'C', 'F']) {
    const drafts = all.map((p) => ({ ...p, d: draftModule(p.kind, { cut: p.cut, drape: p.drape, measurements: M, fit: { mode: 'band', band } }).draft })).filter((x) => x.d);
    const bases = drafts.filter((x) => (x.d.joins || []).some((j) => j.side === 'provides' && j.join !== 'sleeve'));
    const exts = drafts.filter((x) => (x.d.joins || []).some((j) => j.side === 'attaches' && j.join !== 'sleeve'));
    for (const b of bases) for (const e of exts) {
      const join = e.d.joins.find((j) => j.side === 'attaches').join;
      if (!b.d.joins.some((j) => j.join === join && j.side === 'provides')) continue;
      const f = pairFacts(b.d, e.d);
      if (!f.ok) continue;
      assert.equal(f.seamsMeet, true, `band ${band}: ${b.id} + ${e.id} (${f.base.toOppositeCm} and ${f.ext.toOppositeCm} cm)`);
      checked++;
    }
  }
  assert.ok(checked >= 900, `${checked} pairs checked`);
});

test('the studio row of an extension says whether its seams meet the base', () => {
  const p = new StudioPage(); assert.equal(p.loadSample('capsule', { fitting: true }).ok, true);
  for (const row of p.piecesInLook()) {
    if (!row.pairing) continue;
    const sleeve = row.construction.some((c) => c.join === 'sleeve');
    if (sleeve) assert.equal(row.pairing.seamsMeet, undefined, row.name);
    else { assert.equal(row.pairing.seamsMeet, true, row.name); assert.equal(row.pairing.seamGapCm, 0); }
  }
});

test('a slit never cuts the hem zip in silence: a vent in the lip stops at the zip, and a slit across it is said', () => {
  const base = (cut) => draftOf({ kind: 'skirt-base', cut, uid: 'base' }, { mode: 'band', band: 'B' });
  const mini = cap('n-mini', 'B'), long = draftOf({ kind: 'skirt-length', cut: { skirt: { silhouette: 'straight' } }, uid: 'long' }, { mode: 'band', band: 'B' });
  assert.equal(joinSideFacts(mini, 'skirt-length').cutAcross, undefined);
  // on a lip hem the slit is a vent in the lip: as deep as the lip, whatever was asked, and the join is whole
  for (const at of ['cf', 'cb', 'right', 'left-front']) {
    const d = base({ hemLip: true, slits: [{ at, heightCm: 8 }] });
    assert.deepEqual(d.summary.slits, [{ at, heightCm: d.summary.hemLipCm, inLip: true }], at);
    const lines = d.pieces.flatMap((p) => (p.guides || []).filter((g) => /vent in the lip 4 cm/.test(g.label || '')));
    assert.ok(lines.length >= 1, `${at}: drawn on the pattern`);
    for (const g of lines) assert.equal(Math.round((g.to[1] - g.from[1]) * 100) / 100, d.summary.hemLipCm, `${at}: from the zip to the lip's edge`);
    assert.ok(d.notes.some((n) => /vent 4 cm: it is in the lip only and stops at the hem zip/.test(n)), at);
    const f = joinSideFacts(d, 'skirt-length');
    assert.equal(f.claim, 'measured', at);
    assert.equal(f.cutAcross, undefined, at);
    assert.match(pairFacts(d, long).statement, /The base’s 4 cm lip laps the zip/);
  }
  // on a plain hem it is drafted as asked, and the join says the zip cannot run round it
  const cut = base({ slits: [{ at: 'cb', heightCm: 8 }] }), f = joinSideFacts(cut, 'skirt-length');
  assert.equal(cut.summary.slits[0].inLip, undefined);
  assert.equal(f.cutAcross, 'cb');
  assert.equal(f.claim, 'drafted');
  assert.match(f.warning, /centre-back slit cuts across the hem zip/);
  const pair = pairFacts(cut, long);
  assert.equal(pair.claim, 'drafted');
  assert.match(pair.statement, /on the base its centre-back slit cuts across the hem zip, which opens at the left side seam: a length cannot zip on all the way round/);
  // the left side seam is where the zip opens: a slit there runs up from its two ends
  assert.equal(joinSideFacts(base({ slits: [{ at: 'left', heightCm: 8 }] }), 'skirt-length').claim, 'measured');
});

test('no listed base has a slit across its zip', () => {
  for (const it of pieces) for (const part of it.parts) {
    if (!['skirt-base', 'shorts-base'].includes(part.kind)) continue;
    const d = draftOf({ ...part, uid: it.id }, { mode: 'band', band: 'B' });
    for (const j of d.joins.filter((x) => x.side === 'provides')) assert.equal(joinSideFacts(d, j.join).cutAcross, undefined, it.id);
  }
});
