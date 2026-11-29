// Tests for the upper-body pattern engine: studio/js/garments/bodice.js and sleeve.js
// Run: node --test studio/tests/garments-upper.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftBodice, DEFAULTS as BODICE } from '../js/garments/bodice.js';
import { draftSleeve, sleeveJoinLine, SLEEVE_DEFAULTS } from '../js/garments/sleeve.js';
import { FIT_BANDS, joinCircumference, bandFor, madeToMeasureGirths } from '../js/standard.js';

const M = { bust: 100, waist: 82, hip: 108, height: 166, hipDepth: 21 };
const BANDS = ['A', 'C', 'F'];
const NECKS = ['square', 'boat', 'high', 'v'];
const SHAPES = ['straight', 'bell', 'bishop', 'puff'];
const LENGTHS = ['elbow', 'wrist'];

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const pathLen = (pts) => pts.slice(1).reduce((s, p, i) => s + dist(pts[i], p), 0);
/** Outline points of a named edge (forwards from i0 to i1, wrapping). */
function edgePts(piece, name) {
  const r = piece.edges[name];
  assert.ok(r, `${piece.id} has edge ${name}`);
  const [i0, i1] = r, N = piece.outline.length, out = [piece.outline[i0]];
  for (let i = i0; i !== i1;) { i = (i + 1) % N; out.push(piece.outline[i]); }
  return out;
}
const edgeLen = (piece, name) => pathLen(edgePts(piece, name));
function segDist(p, a, b) {
  const abx = b[0] - a[0], aby = b[1] - a[1], L2 = abx * abx + aby * aby;
  const t = L2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / L2)) : 0;
  return Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - aby * t);
}
const polyDist = (p, poly) => Math.min(...poly.map((a, i) => segDist(p, a, poly[(i + 1) % poly.length])));
const signedArea = (pts) => pts.reduce((s, a, i) => { const b = pts[(i + 1) % pts.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const piece = (d, id) => d.pieces.find((p) => p.id === id);

const bodice = (band, neckline, m = M) => {
  const r = draftBodice({ measurements: m, fit: band === 'mtm' ? { mode: 'measure' } : { mode: 'band', band }, options: { neckline } });
  assert.equal(r.ok, true, r.reason);
  return r.draft;
};
const sleeve = (band, shape, length, m = M) => {
  const r = draftSleeve({ measurements: m, fit: band === 'mtm' ? { mode: 'measure' } : { mode: 'band', band }, options: { shape, length } });
  assert.equal(r.ok, true, r.reason);
  return r.draft;
};

function checkPieceShape(p) {
  for (const k of ['id', 'name', 'cut', 'copies', 'onFold', 'outline', 'cutLine', 'darts', 'grainline', 'notches', 'labels', 'bbox']) assert.ok(k in p, `${p.id}.${k}`);
  assert.equal(p.fabric, 'both');
  assert.match(p.cut, /in each fabric/);
  assert.ok(signedArea(p.outline) > 0, `${p.id} outline clockwise`);
  for (const q of [...p.outline, ...p.cutLine]) assert.ok(Number.isFinite(q[0]) && Number.isFinite(q[1]));
  assert.ok(p.bbox.width > 0 && p.bbox.height > 0);
  // cut line lies outside the stitch line
  for (const q of p.outline) assert.ok(polyDist(q, p.cutLine) <= 4.01);
}

test('bodice drafts every neckline in bands A, C, F and made to measure', () => {
  for (const nl of NECKS) {
    for (const b of [...BANDS, 'mtm']) {
      const d = bodice(b, nl);
      assert.equal(d.kind, 'bodice');
      assert.equal(d.reversible, true);
      assert.equal(d.options.neckline, nl);
      assert.equal(d.fitMode, b === 'mtm' ? 'measure' : 'band');
      if (b !== 'mtm') assert.equal(d.band, b);
      else assert.equal(d.band, bandFor(madeToMeasureGirths({ bust: M.bust, waist: M.waist })).band);
      assert.deepEqual(d.pieces.map((p) => p.id).sort(), ['back', 'cap-sleeve', 'front', 'underlay']);
      d.pieces.forEach(checkPieceShape);
      assert.equal(piece(d, 'back').onFold, true);
      assert.equal(piece(d, 'back').cut, 'Cut 1 on fold in each fabric');
      assert.equal(piece(d, 'front').copies, 2);
      assert.equal(d.shape3d.type, 'bodice');
      assert.equal(d.shape3d.anchor, 'waist');
      assert.equal(d.shape3d.neckline, nl);
      assert.equal(d.shape3d.capSleeveCm, 10);
      assert.equal(d.shape3d.lacing, true);
      for (const k of ['bustCirc', 'waistCirc', 'backLengthCm', 'necklineDepthCm', 'necklineWidthCm', 'sleeveJoinCirc']) assert.ok(Number.isFinite(d.shape3d[k]) && d.shape3d[k] > 0, k);
      assert.ok(d.notes.length > 5);
    }
  }
});

test('necklines differ as drafted: V deepest, boat widest and shallowest, square deeper than high', () => {
  for (const b of BANDS) {
    const s = Object.fromEntries(NECKS.map((n) => [n, bodice(b, n).summary]));
    assert.ok(s.v.necklineDepthCm > s.square.necklineDepthCm);
    assert.ok(s.square.necklineDepthCm > s.high.necklineDepthCm);
    assert.ok(s.boat.necklineDepthCm < s.high.necklineDepthCm);
    assert.ok(s.boat.necklineWidthCm > s.square.necklineWidthCm && s.square.necklineWidthCm > s.high.necklineWidthCm);
    // the CF zip runs from the neckline to the waist
    for (const n of NECKS) assert.ok(Math.abs(s[n].cfZipCm - edgeLen(piece(bodice(b, n), 'front'), 'centre')) < 0.06);
  }
});

test('cap-sleeve hem == sleeve top == standard join circumference, for every band', () => {
  for (const band of FIT_BANDS) {
    const J = joinCircumference('sleeve', band.id);
    const d = bodice(band.id, 'square');
    const cap = piece(d, 'cap-sleeve');
    assert.ok(Math.abs(edgeLen(cap, 'join') - J) < 1e-3, `band ${band.id} cap hem ${edgeLen(cap, 'join')} vs ${J}`);
    assert.deepEqual(d.joins, [{ join: 'sleeve', side: 'provides', circumferenceCm: J, zipLengthCm: J, count: 2 }]);
    assert.equal(d.shape3d.sleeveJoinCirc, J);
    for (const shape of SHAPES) {
      for (const length of LENGTHS) {
        const s = sleeve(band.id, shape, length);
        const top = s.pieces.find((p) => p.edges.join);
        assert.ok(Math.abs(edgeLen(top, 'join') - J) < 1e-3, `${band.id} ${shape} ${length} top`);
        assert.equal(s.band, band.id);
        assert.deepEqual(s.joins, [{ join: 'sleeve', side: 'attaches', circumferenceCm: J, zipLengthCm: J }]);
        assert.equal(s.shape3d.rings[0].d, 0);
        assert.equal(s.shape3d.rings[0].circ, J);
      }
    }
    // the cap hem and the sleeve top are the same curve (same chord and rise), so the zip tapes match
    const capHem = edgePts(cap, 'join'), top = edgePts(sleeve(band.id, 'straight', 'wrist').pieces[0], 'join');
    assert.ok(Math.abs(dist(capHem[0], capHem[capHem.length - 1]) - dist(top[0], top[top.length - 1])) < 1e-3);
  }
  const jl = sleeveJoinLine(40);
  assert.ok(Math.abs(jl.lengthCm - 40) < 1e-6);
  assert.equal(jl.riseCm, SLEEVE_DEFAULTS.join.riseCm);
});

test('made to measure uses its band\'s join so collective sleeves still fit', () => {
  const m = { bust: 92, waist: 70, hip: 98, height: 160, hipDepth: 20 };
  const d = bodice('mtm', 'v', m), s = sleeve('mtm', 'puff', 'elbow', m);
  assert.equal(d.band, s.band);
  assert.equal(d.joins[0].circumferenceCm, joinCircumference('sleeve', d.band));
  assert.ok(Math.abs(edgeLen(piece(d, 'cap-sleeve'), 'join') - edgeLen(s.pieces.find((p) => p.edges.join), 'join')) < 1e-3);
  // drafted at measurement + 5 cm, plus ease; worn at the middle of the lacing
  assert.ok(Math.abs(d.summary.bustCm - (m.bust + 5 + BODICE.ease.bustCm)) < 0.11);
  assert.ok(Math.abs(d.summary.waistCm - (m.waist + 5 + BODICE.ease.waistCm)) < 0.11);
});

test('finished bust/waist at the top of the band = band top + ease (laced fully open); closed = 10 cm less', () => {
  for (const b of FIT_BANDS) {
    for (const nl of NECKS) {
      const d = bodice(b.id, nl);
      const f = piece(d, 'front'), k = piece(d, 'back');
      // measure the pattern itself (closed state): bust guides and the waist edges minus darts
      const bustGuide = (p) => pathLen(p.guides.find((g) => g.kind === 'bust').points);
      const closedBust = 2 * (bustGuide(f) + bustGuide(k));
      const waistOf = (p) => edgeLen(p, 'waist') - p.darts.reduce((s, x) => s + x.intakeCm, 0);
      const closedWaist = 2 * (waistOf(f) + waistOf(k));
      const takeIn = 10;
      assert.ok(Math.abs(closedBust + takeIn - (b.bust[1] + BODICE.ease.bustCm)) < 0.05, `band ${b.id} bust ${closedBust + takeIn}`);
      assert.ok(Math.abs(closedWaist + takeIn - (b.waist[1] + BODICE.ease.waistCm)) < 0.05, `band ${b.id} waist ${closedWaist + takeIn}`);
      assert.ok(Math.abs(d.summary.bustCm - (b.bust[1] + BODICE.ease.bustCm)) < 0.06);
      assert.ok(Math.abs(d.summary.bustClosedCm - (b.bust[1] + BODICE.ease.bustCm - 10)) < 0.06);
      assert.ok(Math.abs(d.summary.waistCm - (b.waist[1] + BODICE.ease.waistCm)) < 0.06);
      // the guide endpoints really sit on the outline
      for (const p of [f, k]) {
        const pts = p.guides.find((g) => g.kind === 'bust').points;
        assert.ok(polyDist(pts[0], p.outline) < 1e-3 && polyDist(pts[pts.length - 1], p.outline) < 1e-3);
      }
      assert.deepEqual(d.adjusters.map((a) => [a.id, a.takesInCm, a.spacingCm, a.maxGapPerSideCm]), [['side-lacing', 10, 2.5, 5]]);
    }
  }
});

test('front/back laced side edges match, with paired eyelets 2.5 cm apart; shoulder seams match', () => {
  for (const b of [...BANDS, 'mtm']) {
    for (const nl of NECKS) {
      const d = bodice(b, nl);
      const f = piece(d, 'front'), k = piece(d, 'back');
      assert.ok(Math.abs(edgeLen(f, 'side') - edgeLen(k, 'side')) < 1e-3, `${b} ${nl} sides`);
      assert.ok(Math.abs(edgeLen(f, 'shoulder') - edgeLen(k, 'shoulder')) < 1e-3, `${b} ${nl} shoulders`);
      assert.ok(Math.abs(edgeLen(f, 'shoulder') - d.summary.shoulderSeamCm) < 0.06);
      assert.equal(f.eyelets.length, k.eyelets.length);
      assert.ok(f.eyelets.length >= 4);
      for (const p of [f, k]) {
        for (let i = 1; i < p.eyelets.length; i++) assert.ok(Math.abs(dist(p.eyelets[i - 1], p.eyelets[i]) - 2.5) < 1e-3);
        const side = edgePts(p, 'side');
        for (const e of p.eyelets) assert.ok(Math.abs(segDist(e, side[0], side[side.length - 1]) - BODICE.lacing.eyeletInsetCm) < 1e-3);
      }
      // underlay as long as the laced edge
      assert.ok(Math.abs(piece(d, 'underlay').bbox.height - 2 * 1.5 - edgeLen(f, 'side')) < 1e-3);
    }
  }
});

test('cap sleeve: 10 cm long, sewn crown = upper armholes + ease, underarm seams match and stay below the armpit', () => {
  for (const b of [...FIT_BANDS.map((x) => x.id), 'mtm']) {
    const d = bodice(b, 'high');
    const cap = piece(d, 'cap-sleeve'), f = piece(d, 'front'), k = piece(d, 'back');
    const sewnCrown = edgeLen(cap, 'crown-back-upper') + edgeLen(cap, 'crown-front-upper');
    const upperArm = edgeLen(f, 'armhole-upper') + edgeLen(k, 'armhole-upper');
    assert.ok(Math.abs(sewnCrown - upperArm - BODICE.capSleeve.crownEaseCm) < 0.02, `${b} crown ease ${sewnCrown - upperArm}`);
    assert.ok(Math.abs(edgeLen(cap, 'underarm-front') - edgeLen(cap, 'underarm-back')) < 1e-3);
    assert.ok(edgeLen(cap, 'underarm-front') >= BODICE.capSleeve.minUnderarmSeamCm - 0.01);
    // crown top to hem centre = 10 cm (the join is 10 cm below the shoulder point)
    const crownTopY = Math.min(...cap.outline.map((q) => q[1]));
    const hem = edgePts(cap, 'join');
    const hemTopY = Math.min(...hem.map((q) => q[1]));
    assert.ok(Math.abs(hemTopY - crownTopY - 10) < 1e-3);
    assert.equal(d.summary.capSleeveCm, 10);
  }
});

test('sleeve lengths are plausible for the height; every shape and length drafts', () => {
  for (const height of [150, 166, 185]) {
    const m = { ...M, height };
    for (const shape of SHAPES) {
      const w = sleeve('C', shape, 'wrist', m), e = sleeve('C', shape, 'elbow', m);
      const wTotal = w.summary.fromShoulderCm, eTotal = e.summary.fromShoulderCm;
      assert.ok(wTotal > 0.33 * height && wTotal < 0.39 * height, `wrist ${wTotal} for ${height}`);
      assert.ok(eTotal > 0.18 * height && eTotal < 0.24 * height, `elbow ${eTotal} for ${height}`);
      assert.ok(Math.abs(w.shape3d.rings[w.shape3d.rings.length - 1].d - w.summary.lengthCm) < 0.11);
      assert.equal(w.shape3d.type, 'sleeve');
      assert.equal(w.shape3d.anchor, 'join:sleeve');
      assert.equal(w.shape3d.shape, shape);
      for (const p of [...w.pieces, ...e.pieces]) checkPieceShape(p);
      // rings go down the arm
      for (const s of [w, e]) for (let i = 1; i < s.shape3d.rings.length; i++) assert.ok(s.shape3d.rings[i].d >= s.shape3d.rings[i - 1].d);
      // underarm seams of the main piece match
      const main = w.pieces.find((p) => p.id === 'sleeve');
      assert.ok(Math.abs(edgeLen(main, 'underarm-front') - edgeLen(main, 'underarm-back')) < 1e-3);
      // the hand gets through every hem / cuff
      assert.ok(w.summary.hemCircumferenceCm >= SLEEVE_DEFAULTS.handPassCm - 0.05);
    }
  }
  // shape-specific pieces
  assert.deepEqual(sleeve('C', 'bishop', 'wrist').pieces.map((p) => p.id), ['sleeve', 'cuff']);
  assert.deepEqual(sleeve('C', 'puff', 'elbow').pieces.map((p) => p.id), ['join-band', 'sleeve', 'hem-band']);
  const bell = sleeve('C', 'bell', 'wrist'), straight = sleeve('C', 'straight', 'wrist');
  assert.ok(bell.summary.hemCircumferenceCm > 1.5 * straight.summary.hemCircumferenceCm);
  assert.ok(straight.summary.hemCircumferenceCm <= straight.summary.topCircumferenceCm);
  const straightMain = straight.pieces[0];
  assert.ok(Math.abs(edgeLen(straightMain, 'hem') - straight.summary.hemCircumferenceCm) < 0.06);
});

test('refusals never throw and name the field', () => {
  const bad = [
    undefined, null, 42, 'x', {}, { measurements: null }, { measurements: {} },
    { measurements: { ...M, bust: 'big' }, fit: { mode: 'band', band: 'C' } },
    { measurements: { ...M, bust: 20 }, fit: { mode: 'band', band: 'C' } },
    { measurements: { ...M, height: NaN }, fit: { mode: 'band', band: 'C' } },
    { measurements: M },
    { measurements: M, fit: { mode: 'band', band: 'Z' } },
    { measurements: M, fit: { mode: 'size' } },
    { measurements: M, fit: { mode: 'band', band: 'C' }, options: { neckline: 'sweetheart', length: 'shoulder', shape: 'raglan' } },
    { measurements: M, fit: { mode: 'band', band: 'C' }, allowances: { seamAllowanceCm: -1 } },
    { measurements: { ...M, backLength: 31, bust: 190, waist: 60 }, fit: { mode: 'measure' } },
  ];
  for (const input of bad) {
    for (const f of [draftBodice, draftSleeve]) {
      let r;
      assert.doesNotThrow(() => { r = f(input); });
      assert.equal(typeof r, 'object');
      if (r.ok === false) { assert.equal(typeof r.reason, 'string'); assert.ok(r.reason.length > 10); assert.ok('field' in r); }
    }
  }
  assert.equal(draftBodice({ measurements: M, fit: { mode: 'band', band: 'C' }, options: { neckline: 'sweetheart' } }).field, 'options.neckline');
  assert.equal(draftSleeve({ measurements: M, fit: { mode: 'band', band: 'C' }, options: { shape: 'raglan' } }).field, 'options.shape');
  assert.equal(draftSleeve({ measurements: M, fit: { mode: 'band', band: 'C' }, options: { length: 'cap' } }).field, 'options.length');
  assert.equal(draftBodice({ measurements: M, fit: { mode: 'band', band: 'Z' } }).field, 'fit.band');
  assert.equal(draftBodice({ measurements: { ...M, bust: undefined } , fit: { mode: 'band', band: 'C' } }).field, 'measurements.bust');
});

test('band warnings are honest: a body outside the band is told which way to go', () => {
  const d = bodice('A', 'high'); // 100 cm bust in band A (up to 86)
  assert.ok(d.warnings.some((w) => /above band A/.test(w)));
  const d2 = bodice('C', 'high'); // inside band C
  assert.equal(d2.warnings.filter((w) => /band C/.test(w)).length, 0);
});

test('reversible cutting text and lacing notes are present', () => {
  const d = bodice('C', 'square');
  const all = d.notes.join(' ');
  assert.match(all, /MEET when worn by the smallest/);
  assert.match(all, /GAP 5 cm per side at the largest/);
  assert.match(all, /reversible separating zip/);
  assert.match(all, /open underarm/);
  for (const p of d.pieces) assert.match(p.cut, /each fabric/);
});
