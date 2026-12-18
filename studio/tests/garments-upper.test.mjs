// Tests for the upper-body pattern engine: studio/js/garments/bodice.js and sleeve.js
// Run: node --test studio/tests/garments-upper.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftBodice, DEFAULTS as BODICE } from '../js/garments/bodice.js';
import { draftSleeve, sleeveJoinLine, SLEEVE_DEFAULTS, SLEEVE_OPTION_DEFAULTS, armNeedsCm } from '../js/garments/sleeve.js';
import { FIT_BANDS, joinCircumference } from '../js/standard.js';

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
const near = (a, b) => dist(a, b) < 2e-3;
/** Finished (darts closed) waist of a piece: the waist edge without the dart opening / dart cap. */
function finishedWaist(p) {
  const pts = edgePts(p, 'waist');
  let total = pathLen(pts);
  for (const d of p.darts) {
    const i = pts.findIndex((q) => near(q, d.legs[0])), j = pts.findIndex((q) => near(q, d.legs[1]));
    assert.ok(i >= 0 && j >= 0, `${p.id} dart legs lie on the waist`);
    total -= pathLen(pts.slice(Math.min(i, j), Math.max(i, j) + 1));
  }
  return total;
}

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
      else assert.equal(d.band, FIT_BANDS.find((x) => M.bust <= x.bust[1]).id); // the join follows the bust (and arm), not the waist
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
        assert.deepEqual(s.joins, [{ join: 'sleeve', side: 'attaches', circumferenceCm: J, zipLengthCm: J, count: 2 }]);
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

test('made to measure uses its band\'s join so the capsule sleeves still fit', () => {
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
      const waistOf = finishedWaist;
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

test('front/back laced side edges match, with paired eyelets 2.5 cm apart; back shoulder = front + its ease', () => {
  for (const b of [...BANDS, 'mtm']) {
    for (const nl of NECKS) {
      const d = bodice(b, nl);
      const f = piece(d, 'front'), k = piece(d, 'back');
      assert.ok(Math.abs(edgeLen(f, 'side') - edgeLen(k, 'side')) < 1e-3, `${b} ${nl} sides`);
      assert.ok(Math.abs(edgeLen(k, 'shoulder') - edgeLen(f, 'shoulder') - BODICE.backShoulderEaseCm) < 1e-3, `${b} ${nl} shoulders`);
      assert.ok(BODICE.backShoulderEaseCm > 0 && BODICE.backShoulderEaseCm <= 1.2);
      assert.ok(Math.abs(edgeLen(f, 'shoulder') - d.summary.shoulderSeamCm) < 0.06);
      assert.equal(f.eyelets.length, k.eyelets.length);
      assert.ok(f.eyelets.length >= 4);
      for (const p of [f, k]) {
        for (let i = 1; i < p.eyelets.length; i++) assert.ok(Math.abs(dist(p.eyelets[i - 1], p.eyelets[i]) - 2.5) < 1e-3);
        const side = edgePts(p, 'side');
        for (const e of p.eyelets) assert.ok(Math.abs(segDist(e, side[0], side[side.length - 1]) - BODICE.lacing.eyeletInsetCm) < 1e-3);
      }
      // underlay as long as the laced edge, reaching across the 5 cm gap and 2.5 cm under the front
      const u = piece(d, 'underlay');
      assert.ok(Math.abs(u.bbox.height - 2 * 1.5 - edgeLen(f, 'side')) < 1e-3);
      assert.ok(Math.abs(edgeLen(u, 'top') - BODICE.lacing.underlayBeyondCm) < 1e-3);
      assert.ok(Math.abs(edgeLen(u, 'caught-edge') - edgeLen(k, 'side')) < 1e-3);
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

// ---------------------------------------------------------------------------
// Fix round 1 (independent review): flare construction, print marks, reversible
// underlay, upper arm, neck ease, square neck, cut lines, limits, speed.
// ---------------------------------------------------------------------------
const crossings = (pts) => {
  const X = (a, b, c, d) => { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  let k = 0;
  for (let i = 0; i < pts.length; i++) for (let j = i + 2; j < pts.length; j++) {
    if (i === 0 && j === pts.length - 1) continue;
    if (X(pts[i], pts[(i + 1) % pts.length], pts[j], pts[(j + 1) % pts.length])) k++;
  }
  return k;
};
const angleDeg = (u, v) => Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))))) * 180 / Math.PI;

test('bell and bishop are slashed and spread: underarm seam keeps the plain sleeve\'s length (less at most 3 cm for the bias drop), hem squares the seam, numbers match the paper', () => {
  for (const height of [150, 165, 185]) {
    const m = { bust: 92, waist: 72, hip: 98, height };
    for (const band of FIT_BANDS.map((b) => b.id)) {
      for (const length of LENGTHS) {
        const plain = sleeve(band, 'straight', length, m).pieces[0];
        const plainSeam = edgeLen(plain, 'underarm-front');
        for (const shape of ['bell', 'bishop']) {
          const s = sleeve(band, shape, length, m), p = piece(s, 'sleeve');
          const seam = edgeLen(p, 'underarm-front'), back = edgeLen(p, 'underarm-back');
          // a level hem on the arm: the underarm is the join's rise shorter than the top of the arm
          // (the tapered plain sleeve is a little longer still, its hem being squared to converging seams)
          const cuff = shape === 'bishop' ? SLEEVE_DEFAULTS.bishop.cuffCm[length] : 0;
          const level = s.summary.lengthCm - cuff - s.summary.joinRiseCm;
          assert.ok(Math.abs(seam - back) < 1e-3);
          // truing the hem may raise the seam end for the bias drop: at most 3 cm, a fifth of the seam, and said so
          const lift = s.summary.underarmShorterCm;
          const D = SLEEVE_DEFAULTS.flare;
          assert.ok(lift >= 0 && lift <= D.maxLiftCm + 0.05, `${height} ${band} ${shape} ${length}: lift ${lift}`);
          assert.ok(seam > level - 1 - lift && seam > 0.8 * (plainSeam - cuff) - lift, `${height} ${band} ${shape} ${length}: underarm seam ${seam.toFixed(1)} vs level ${level.toFixed(1)}, plain ${(plainSeam - cuff).toFixed(1)}`);
          if (lift >= 0.05) assert.ok(s.notes.some((n) => n.includes(`underarm seam is ${lift} cm shorter than a plain sleeve's`)), s.notes.join(' | '));
          assert.equal(crossings(p.outline), 0, `${height} ${band} ${shape} ${length} outline crosses itself`);
          assert.equal(crossings(p.cutLine), 0, `${height} ${band} ${shape} ${length} cut line crosses itself`);
          // the hem really is what the summary, the notes and the 3D view say
          const hem = edgeLen(p, 'hem');
          const said = shape === 'bell' ? s.summary.hemCircumferenceCm : s.summary.gatheredHemCm;
          assert.ok(Math.abs(hem - said) < 0.06, `${height} ${band} ${shape} ${length}: hem ${hem} vs summary ${said}`);
          if (shape === 'bell') assert.ok(Math.abs(s.shape3d.rings[s.shape3d.rings.length - 1].circ - hem) < 0.06);
          // the hem leaves both underarm seams at (nearly) a right angle, so it is smooth once sewn
          const hp = edgePts(p, 'hem'), sf = edgePts(p, 'underarm-front'), sb = edgePts(p, 'underarm-back');
          const aF = angleDeg([sf[sf.length - 2][0] - sf[sf.length - 1][0], sf[sf.length - 2][1] - sf[sf.length - 1][1]], [hp[1][0] - hp[0][0], hp[1][1] - hp[0][1]]);
          const aB = angleDeg([sb[1][0] - sb[0][0], sb[1][1] - sb[0][1]], [hp[hp.length - 2][0] - hp[hp.length - 1][0], hp[hp.length - 2][1] - hp[hp.length - 1][1]]);
          assert.ok(Math.abs(aF - 90) < 4 && Math.abs(aB - 90) < 4, `${height} ${band} ${shape} ${length}: hem meets seams at ${aF.toFixed(1)}° / ${aB.toFixed(1)}°`);
          // the top is still exactly the join curve
          assert.ok(Math.abs(edgeLen(p, 'join') - joinCircumference('sleeve', band)) < 1e-3);
        }
      }
    }
  }
  // the bell reaches its target hem (1.6 × / 1.9 × the join) for an ordinary arm
  const b = sleeve('F', 'bell', 'elbow', { bust: 92, waist: 72, hip: 98, height: 165 });
  assert.ok(Math.abs(b.summary.hemCircumferenceCm - SLEEVE_DEFAULTS.bell.elbowHemFactor * joinCircumference('sleeve', 'F')) < 0.06);
  // bishop blouse is longest behind the elbow (the back half), not at the top of the arm
  const bi = piece(sleeve('C', 'bishop', 'wrist'), 'sleeve'), hem = edgePts(bi, 'hem'); // front → back
  const base = hem.map((q, i) => q[1]);
  const iMax = base.indexOf(Math.max(...base));
  assert.ok(iMax > hem.length * 0.5, 'blouse peaks in the back half');
});

test('every piece of every variant has a clean cut line: no loops, never closer than the seam allowance', () => {
  const drafts = [];
  for (const b of [...FIT_BANDS.map((x) => x.id), 'mtm']) {
    for (const nl of NECKS) drafts.push(bodice(b, nl));
    for (const shape of SHAPES) for (const length of LENGTHS) drafts.push(sleeve(b, shape, length));
  }
  for (const d of drafts) {
    for (const p of d.pieces) {
      assert.equal(crossings(p.outline), 0, `${d.label} ${p.id} outline`);
      assert.equal(crossings(p.cutLine), 0, `${d.label} ${p.id} cut line loops`);
      const minSA = Math.min(...p.segmentAllowances);
      for (const q of p.cutLine) assert.ok(polyDist(q, p.outline) > minSA - 0.06 || minSA === 0, `${d.label} ${p.id} cut line too close`);
      if (minSA > 0) for (const q of p.cutLine) assert.ok(polyDist(q, p.outline) > minSA - 0.06, `${d.label} ${p.id} cut point inside the allowance`);
    }
  }
});

test('the printed pattern carries every eyelet and the bust point', async () => {
  const { pieceSVG } = await import('../js/garments/common.js');
  for (const b of [...BANDS, 'mtm']) {
    const d = bodice(b, 'square');
    for (const id of ['front', 'back']) {
      const p = piece(d, id);
      const ey = p.marks.filter((m) => m.type === 'eyelet');
      assert.equal(ey.length, p.eyelets.length);
      ey.forEach((m, i) => assert.deepEqual(m.at, p.eyelets[i]));
      const svg = pieceSVG(p);
      assert.equal((svg.match(/r="0\.35"/g) || []).length, p.eyelets.length, `${b} ${id}: every eyelet drawn`);
    }
    const f = piece(d, 'front');
    const bp = f.marks.find((m) => m.type === 'bust-point');
    assert.ok(bp && /bust point/i.test(bp.label));
    assert.ok(pieceSVG(f).includes('Bust point'));
  }
});

test('the lacing underlay works on both faces: caught in the back edge seam, never over the eyelets', () => {
  const d = bodice('C', 'square');
  const all = d.notes.join(' ');
  assert.match(all, /catch the open long edge in the back's laced-edge seam/);
  assert.match(all, /print shows through the gap on side 1, plain on side 2/);
  assert.match(all, /never covers the back's eyelets/);
  assert.ok(!('underlayStitchCm' in BODICE.lacing));
  // allowances inside the laced edge are graded so the eyelets clear them
  assert.ok(BODICE.lacing.gradeInEdgeCm + 0.4 <= BODICE.lacing.eyeletInsetCm);
});

test('the wearer\'s upper arm is checked against the band\'s sleeve join (made to measure too); sleeves never get bodice girth warnings', () => {
  const big = { bust: 92, waist: 72, hip: 98, height: 165, upperArm: 44 };
  // a band garment keeps its band's join and warns, naming the band whose join would fit
  for (const fit of [{ mode: 'band', band: 'C' }]) {
    const d = draftBodice({ measurements: big, fit, options: { neckline: 'high' } }).draft;
    const s = draftSleeve({ measurements: big, fit, options: { shape: 'straight', length: 'wrist' } }).draft;
    for (const x of [d, s]) {
      const w = x.warnings.find((t) => /upper arm/.test(t));
      assert.ok(w, `${fit.mode} ${x.kind} warns about the upper arm`);
      assert.match(w, /band F/); // 44 + 4 cm ease needs 48 cm: band F's 49 cm join
    }
  }
  // made to measure moves its join up to the band whose join passes round the arm, and says so
  {
    const d = draftBodice({ measurements: big, fit: { mode: 'measure' }, options: { neckline: 'high' } }).draft;
    const s = draftSleeve({ measurements: big, fit: { mode: 'measure' }, options: { shape: 'straight', length: 'wrist' } }).draft;
    for (const x of [d, s]) {
      assert.equal(x.band, 'F');
      assert.equal(x.joins[0].circumferenceCm, joinCircumference('sleeve', 'F'));
      assert.ok(x.notes.some((t) => /upper arm/.test(t) && /band F join/.test(t)), `${x.kind} explains the join`);
      assert.equal(x.warnings.filter((t) => /tight round the arm/.test(t)).length, 0);
    }
  }
  // an ordinary arm in its own band: no arm warning
  const ok = sleeve('C', 'straight', 'wrist', { bust: 100, waist: 82, hip: 108, height: 166, hipDepth: 21 });
  assert.equal(ok.warnings.filter((t) => /upper arm/.test(t)).length, 0);
  // the sleeve never repeats the bodice's bust/waist warnings
  const s = sleeve('A', 'bell', 'elbow'); // a 100 cm bust in band A
  assert.equal(s.warnings.filter((t) => /bodice would|laced fully closed|^Your (bust|waist)/.test(t)).length, 0);
  assert.ok(bodice('A', 'high').warnings.some((t) => /above band A/.test(t)));
});

test('the high neck finishes at least 1 cm bigger than the neck; every neckline does', () => {
  for (const b of [...FIT_BANDS.map((x) => x.id), 'mtm']) {
    for (const nl of NECKS) {
      const d = bodice(b, nl);
      const len = 2 * (edgeLen(piece(d, 'front'), 'neck') + edgeLen(piece(d, 'back'), 'neck'));
      assert.ok(Math.abs(len - d.summary.necklineCm) < 0.06);
      assert.ok(len >= d.summary.neckCm + BODICE.necklines.minNeckEaseCm, `${b} ${nl}: neckline ${len.toFixed(1)} vs neck ${d.summary.neckCm}`);
    }
  }
});

test('necklines cross the shoulder seam smoothly (front + back angles ≈ 180°, no point)', () => {
  for (const b of [...FIT_BANDS.map((x) => x.id), 'mtm']) {
    for (const nl of NECKS) {
      const d = bodice(b, nl);
      const at = (p) => {
        const neck = edgePts(p, 'neck'), sh = edgePts(p, 'shoulder');
        const np = neck[neck.length - 1];
        return angleDeg([neck[neck.length - 2][0] - np[0], neck[neck.length - 2][1] - np[1]], [sh[1][0] - np[0], sh[1][1] - np[1]]);
      };
      const sum = at(piece(d, 'front')) + at(piece(d, 'back'));
      assert.ok(Math.abs(sum - 180) < 3, `${b} ${nl}: ${sum.toFixed(1)}°`);
    }
  }
});

test('made to measure moves the sleeve join up with the arm and never back down; an arm past band F is refused', () => {
  const m = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20 };
  let last = 0;
  for (let ua = 26; ua <= 60; ua += 0.5) {
    const r = draftSleeve({ measurements: { ...m, upperArm: ua }, fit: { mode: 'measure' }, options: { shape: 'straight', length: 'wrist' } });
    const b = draftBodice({ measurements: { ...m, upperArm: ua }, fit: { mode: 'measure' }, options: { neckline: 'square' } });
    assert.equal(r.ok, b.ok, `upper arm ${ua}: sleeve and bodice agree`);
    if (!r.ok) { assert.equal(r.field, 'measurements.upperArm'); last = Infinity; continue; }
    assert.ok(last !== Infinity, `upper arm ${ua} drafted after a smaller arm was refused`);
    const J = joinCircumference('sleeve', r.draft.band);
    assert.ok(J >= last, `upper arm ${ua}: join ${J} smaller than ${last}`);
    assert.ok(J >= armNeedsCm(ua) - 1e-9, `upper arm ${ua}: join ${J} under ${armNeedsCm(ua)}`);
    last = J;
  }
});

test('elbow and wrist are range-checked and gathers never run backwards', () => {
  const m = { bust: 92, waist: 72, hip: 98, height: 165 };
  const mtm = (extra, options) => draftSleeve({ measurements: { ...m, ...extra }, fit: { mode: 'measure' }, options });
  assert.equal(mtm({ elbow: 80 }, { shape: 'bishop', length: 'elbow' }).field, 'measurements.elbow');
  assert.equal(mtm({ wrist: 60 }, { shape: 'puff', length: 'wrist' }).field, 'measurements.wrist');
  assert.equal(mtm({ elbow: 20, wrist: 24 }, { shape: 'puff', length: 'wrist' }).field, 'measurements.wrist');
  assert.equal(mtm({ upperArm: 28, elbow: 30 }, { shape: 'puff', length: 'wrist' }).field, 'measurements.elbow');
  for (const extra of [{}, { elbow: 40, upperArm: 44 }, { wrist: 30, elbow: 40, upperArm: 44 }, { elbow: 16, wrist: 11 }]) {
    for (const length of LENGTHS) {
      const bi = mtm(extra, { shape: 'bishop', length });
      assert.equal(bi.ok, true, bi.reason);
      assert.ok(bi.draft.summary.gatheredHemCm >= SLEEVE_DEFAULTS.bishop.minGatherRatio * bi.draft.summary.cuffCm - 0.1);
      const pf = mtm(extra, { shape: 'puff', length }).draft;
      assert.ok(pf.summary.gatheredHemCm > pf.summary.hemBandCm && pf.summary.gatheredTopCm > joinCircumference('sleeve', pf.band));
    }
  }
});

test('the puff top follows the join band\'s curve (its ends drop the band\'s rise plus the crown lift)', () => {
  const s = sleeve('C', 'puff', 'wrist'), p = piece(s, 'sleeve'), top = edgePts(p, 'gathers-top');
  const drop = top[0][1] - Math.min(...top.map((q) => q[1]));
  assert.ok(Math.abs(drop - (SLEEVE_DEFAULTS.join.riseCm + SLEEVE_DEFAULTS.puff.crownLiftCm)) < 1e-3);
});

test('drafting stays fast enough for live redraws in every band', () => {
  // The fastest of several runs: under a parallel test run other work can stall any one
  // run, but not every one, so this measures the drafting and not the machine's load.
  for (const b of FIT_BANDS.map((x) => x.id)) {
    bodice(b, 'high');
    let best = Infinity;
    for (let i = 0; i < 7; i++) {
      const t0 = performance.now();
      bodice(b, 'high');
      best = Math.min(best, performance.now() - t0);
    }
    assert.ok(best < 40, `band ${b} bodice takes ${best.toFixed(0)} ms`);
  }
});

// ---------------------------------------------------------------------------
// Fix round 2 (independent review): front/back armhole balance and front length
// as the band grows, the large-band frame (shoulder point, neck size), made to
// measure with the waist at or above the bust, trued waists, cut lines across
// varied bodies, the wrist bell, default options.
// ---------------------------------------------------------------------------
const ALL = FIT_BANDS.map((x) => x.id);
const spAngles = (d) => {
  const at = (p) => {
    const sh = edgePts(p, 'shoulder'), arm = edgePts(p, 'armhole-upper'), sp = sh[sh.length - 1];
    return angleDeg([sh[sh.length - 2][0] - sp[0], sh[sh.length - 2][1] - sp[1]], [arm[1][0] - sp[0], arm[1][1] - sp[1]]);
  };
  return [at(piece(d, 'front')), at(piece(d, 'back'))];
};
/** Seeded random bodies, from small to large, apple-shaped and long-waisted included. */
function bodies(n, seed = 7) {
  let x = seed;
  const rnd = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; };
  const out = [];
  for (let i = 0; i < n; i++) {
    const bust = 72 + rnd() * 70, waist = Math.max(48, bust - 30 + rnd() * 45), height = 145 + rnd() * 50;
    const m = { bust, waist, hip: bust + rnd() * 15, height, hipDepth: 20 };
    if (rnd() < 0.4) m.upperArm = Math.max(20, 0.31 * bust + 1 + (rnd() - 0.5) * 14);
    if (rnd() < 0.3) m.backLength = 36 + rnd() * 9;
    out.push({ m, fit: rnd() < 0.5 ? { mode: 'measure' } : { mode: 'band', band: ALL[Math.floor(rnd() * 6)] } });
  }
  return out;
}

test('front and back armholes stay balanced as the band grows; the front is longer over the bust', () => {
  const m = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20 };
  let prev = null;
  for (const b of ALL) {
    const d = bodice(b, 'high', m), f = piece(d, 'front'), k = piece(d, 'back');
    // block armholes: the sewn (upper) part + the block's lower part, which ends at the notch distance
    const front = edgeLen(f, 'armhole-upper') + BODICE.notchFromUnderarmCm.front;
    const back = edgeLen(k, 'armhole-upper') + BODICE.notchFromUnderarmCm.back;
    assert.ok(front / back > 0.88 && front / back <= 1.0, `band ${b}: front ${front.toFixed(1)} vs back ${back.toFixed(1)}`);
    assert.ok(Math.abs(front + back - d.summary.armholeCm) < 0.1);
    // shoulder point to underarm (chord), front and back
    const chord = (p) => dist(edgePts(p, 'shoulder')[1], edgePts(p, 'side')[0]);
    // front length over the bust: neck point → bust point → waist (down the dart's centre-side leg)
    const np = edgePts(f, 'shoulder')[0], bp = f.markers.find((x) => x.kind === 'bust-point').at, leg = f.darts[0].legs[0];
    const frontLen = dist(np, bp) + dist(bp, leg);
    const kn = edgePts(k, 'shoulder')[0], waistY = edgePts(k, 'centre')[0][1];
    const backLen = waistY - kn[1];
    assert.ok(frontLen - backLen >= 1, `band ${b}: front ${frontLen.toFixed(1)} vs back ${backLen.toFixed(1)} neck point to waist`);
    const now = { front, back, cf: chord(f), cb: chord(k), extra: frontLen - backLen };
    if (prev) {
      assert.ok(now.front > prev.front + 0.5 && now.back > prev.back + 0.5, `band ${b}: armholes grow`);
      assert.ok(now.cf > prev.cf + 0.3 && now.cb > prev.cb + 0.3, `band ${b}: chords grow`);
      assert.ok(now.extra >= prev.extra - 1e-6, `band ${b}: the bust provision grows`);
    }
    prev = now;
  }
});

test('the armhole leaves the shoulder square on front and back (no point at the shoulder seam), in every band and for varied bodies', () => {
  const cases = [...ALL.map((b) => [b, M]), ['mtm', M], ...bodies(40).map(({ m, fit }) => [fit, m])];
  for (const [fit, m] of cases) {
    const r = draftBodice({ measurements: m, fit: typeof fit === 'string' ? (fit === 'mtm' ? { mode: 'measure' } : { mode: 'band', band: fit }) : fit, options: { neckline: 'square' } });
    if (!r.ok) continue;
    const [aF, aB] = spAngles(r.draft);
    assert.ok(Math.abs(aF + aB - 180) < 4, `${JSON.stringify(fit)} ${JSON.stringify(m)}: ${aF.toFixed(1)} + ${aB.toFixed(1)}`);
    assert.ok(Math.abs(aF - 90) < 4 && Math.abs(aB - 90) < 4);
  }
});

test('large bands keep a body-sized neck: high neck about the neck size, boat stays shallow', () => {
  const s = Object.fromEntries(ALL.map((b) => [b, { high: bodice(b, 'high').summary, boat: bodice(b, 'boat').summary }]));
  for (const b of ALL) {
    // the frame neck follows Aldrich's grade (37 cm at bust 88, +0.25 cm per cm of bust)
    const top = FIT_BANDS.find((x) => x.id === b).bust[1];
    assert.ok(Math.abs(s[b].high.neckCm - (37 + 0.25 * (top - 88))) < 0.06);
    assert.ok(s[b].high.necklineCm <= s[b].high.neckCm + 3, `band ${b} high neck ${s[b].high.necklineCm} on a ${s[b].high.neckCm} neck`);
    assert.ok(s[b].boat.necklineDepthCm < 4, `band ${b} boat depth ${s[b].boat.necklineDepthCm}`);
  }
  assert.ok(s.F.high.necklineCm < 52 && s.F.high.necklineWidthCm < 20);
  assert.ok(s.F.boat.necklineDepthCm < 1.5 * s.A.boat.necklineDepthCm);
});

test('made to measure with the waist at or above the bust: the join follows the bust, the cap keeps a real crown, nothing is refused', () => {
  for (const m of [
    { bust: 95, waist: 104, hip: 100, height: 165, hipDepth: 20 },
    { bust: 88, waist: 105, hip: 100, height: 183, hipDepth: 20 },
    { bust: 93.8, waist: 111.3, hip: 100, height: 147, hipDepth: 20 },
    { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20 },
  ]) {
    const r = draftBodice({ measurements: m, fit: { mode: 'measure' }, options: { neckline: 'high' } });
    assert.equal(r.ok, true, `${JSON.stringify(m)}: ${r.reason}`);
    // the waist plays no part: the same bust with an ordinary waist gets the same join
    const d = r.draft, want = draftBodice({ measurements: { ...m, waist: m.bust - 20 }, fit: { mode: 'measure' }, options: { neckline: 'high' } }).draft.band;
    assert.ok(FIT_BANDS.findIndex((x) => x.id === want) >= FIT_BANDS.findIndex((x) => m.bust <= x.bust[1]), 'never below the bust\'s band');
    assert.equal(d.band, want, `${m.bust}/${m.waist}: band ${d.band}`);
    const s = draftSleeve({ measurements: m, fit: { mode: 'measure' }, options: { shape: 'straight', length: 'wrist' } }).draft;
    assert.equal(s.band, d.band);
    const cap = piece(d, 'cap-sleeve');
    const crownH = edgePts(cap, 'crown-back-lower')[0][1] - Math.min(...cap.outline.map((q) => q[1]));
    assert.ok(crownH >= BODICE.capSleeve.minCrownCm - 0.01, `${m.bust}/${m.waist}: cap crown ${crownH.toFixed(1)} cm`);
    // the join has sensible ease round the (estimated) arm: neither tight nor a wing
    const ease = d.summary.sleeveJoinCm - (0.31 * m.bust + 1);
    assert.ok(ease >= SLEEVE_DEFAULTS.join.minArmEaseCm && ease <= SLEEVE_DEFAULTS.join.roomyArmEaseCm, `${m.bust}/${m.waist}: ease ${ease.toFixed(1)}`);
  }
  // a big arm on a small bust: the join moves up, the cap narrows at the armhole and flares to it, and says so
  const r = draftBodice({ measurements: { bust: 80, waist: 66, hip: 88, height: 165, hipDepth: 20, upperArm: 40 }, fit: { mode: 'measure' }, options: { neckline: 'high' } });
  assert.equal(r.ok, true, r.reason);
  assert.ok(r.draft.warnings.some((w) => /generous for this armhole/.test(w)));
  // a slim measured arm in a big join is told the sleeve will stand away
  const roomy = draftSleeve({ measurements: { bust: 120, waist: 100, hip: 124, height: 165, hipDepth: 20, upperArm: 26 }, fit: { mode: 'band', band: 'D' }, options: { shape: 'straight', length: 'wrist' } }).draft;
  assert.ok(roomy.warnings.some((w) => /stand away from the arm/.test(w)));
});

test('waists are trued with the darts closed: equal legs, a dart cap, no point at the dart', () => {
  for (const b of [...ALL, 'mtm']) {
    for (const m of [M, { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20 }]) {
      const d = bodice(b, 'v', m);
      for (const id of ['front', 'back']) {
        const p = piece(d, id);
        for (const dt of p.darts) {
          const [L, R] = dt.legs, A = dt.apex;
          assert.ok(Math.abs(dist(A, L) - dist(A, R)) < 2e-3, `${b} ${id}: equal legs`);
          const pts = edgePts(p, 'waist'); // side → centre
          const iR = pts.findIndex((q) => near(q, R)), iL = pts.findIndex((q) => near(q, L));
          assert.ok(iR >= 0 && iL > iR + 1, `${b} ${id}: dart cap between the legs`);
          // fold the dart (rotate the side part about the point so R lands on L): the waist runs straight on
          const ang = Math.atan2(L[1] - A[1], L[0] - A[0]) - Math.atan2(R[1] - A[1], R[0] - A[0]);
          const rot = (q) => { const c = Math.cos(ang), s = Math.sin(ang), x = q[0] - A[0], y = q[1] - A[1]; return [A[0] + x * c - y * s, A[1] + x * s + y * c]; };
          const sideNext = rot(pts[iR - 1]), cfNext = pts[iL + 1];
          const turn = 180 - angleDeg([sideNext[0] - L[0], sideNext[1] - L[1]], [cfNext[0] - L[0], cfNext[1] - L[1]]);
          assert.ok(turn < 3, `${b} ${id}: waist turns ${turn.toFixed(1)}° at the closed dart`);
        }
      }
      assert.ok(Math.abs(d.summary.waistCm - d.summary.waistClosedCm - 10) < 0.06);
    }
  }
});

test('varied bodies: every draft is clean (no loops in any outline or cut line) or refused with a reason', () => {
  for (const { m, fit } of bodies(60, 11)) {
    for (const nl of NECKS) {
      const r = draftBodice({ measurements: m, fit, options: { neckline: nl } });
      if (!r.ok) { assert.ok(r.reason.length > 10 && 'field' in r); continue; }
      for (const p of r.draft.pieces) {
        assert.equal(crossings(p.outline), 0, `${JSON.stringify(m)} ${nl} ${p.id} outline`);
        assert.equal(crossings(p.cutLine), 0, `${JSON.stringify(m)} ${nl} ${p.id} cut line`);
      }
    }
    for (const shape of SHAPES) {
      const r = draftSleeve({ measurements: m, fit, options: { shape, length: 'wrist' } });
      // made to measure refuses an arm no band's join passes round (as a lower base beyond band F)
      if (!r.ok && fit.mode === 'measure' && /largest join/.test(r.reason)) continue;
      assert.equal(r.ok, true, r.reason);
      for (const p of r.draft.pieces) assert.equal(crossings(p.cutLine), 0, `${JSON.stringify(m)} ${shape} ${p.id} cut line`);
    }
  }
});

test('the wrist bell keeps the same character in every band (spread capped); defaults agree with the module registry', async () => {
  const m = { bust: 92, waist: 72, hip: 98, height: 165 };
  for (const b of ALL) {
    const s = sleeve(b, 'bell', 'wrist', m);
    assert.ok(s.summary.spreadDeg <= SLEEVE_DEFAULTS.bell.wristMaxSpreadDeg + 0.05, `band ${b}: ${s.summary.spreadDeg}°`);
    assert.ok(s.summary.hemCircumferenceCm <= SLEEVE_DEFAULTS.bell.wristHemFactor * joinCircumference('sleeve', b) + 0.1);
  }
  assert.ok(sleeve('F', 'bell', 'wrist', m).summary.spreadDeg - sleeve('A', 'bell', 'wrist', m).summary.spreadDeg < 5);
  const { MODULES } = await import('../js/garments/index.js');
  assert.deepEqual({ ...SLEEVE_OPTION_DEFAULTS }, { ...MODULES.sleeve.defaults });
  const plain = draftSleeve({ measurements: M, fit: { mode: 'band', band: 'C' } });
  assert.equal(plain.draft.options.shape, MODULES.sleeve.defaults.shape);
  assert.equal(plain.draft.options.length, MODULES.sleeve.defaults.length);
});

// ---------------------------------------------------------------------------
// Fix round 3: zip edges square to the underarm seams, bust point height, open underarm.
// ---------------------------------------------------------------------------
/** Inside angle (degrees) at the corner where edge `a` ends and edge `b` starts, from the outline's own segments. */
function cornerDeg(p, a, b) {
  const A = edgePts(p, a), B = edgePts(p, b), c = A[A.length - 1];
  assert.ok(near(c, B[0]), `${p.id}: ${a} ends where ${b} starts`);
  return angleDeg([A[A.length - 2][0] - c[0], A[A.length - 2][1] - c[1]], [B[1][0] - c[0], B[1][1] - c[1]]);
}

test('zip edges meet the underarm seams at 90° (± 2°) on the cap and on every sleeve, and keep the join length', () => {
  const bodies = [M, { bust: 80, waist: 62, hip: 88, height: 155 }, { bust: 130, waist: 112, hip: 140, height: 178 }, { bust: 92, waist: 96, hip: 100, height: 162, upperArm: 30 }];
  for (const m of bodies) {
    for (const fit of [...FIT_BANDS.map((b) => b.id), 'mtm']) {
      const d = bodice(fit, 'high', m), J = joinCircumference('sleeve', d.band);
      const cap = piece(d, 'cap-sleeve');
      const at = (p, a, b) => { const x = cornerDeg(p, a, b); assert.ok(Math.abs(x - 90) <= 2, `${m.bust} ${fit} ${p.id} ${a}/${b}: ${x.toFixed(1)}°`); };
      at(cap, 'underarm-front', 'join'); at(cap, 'join', 'underarm-back');
      // the cap's seam also leaves the (level) crown end square, so the open underarm edge has no real point at
      // the seam (the crown's last sampled segment is a few degrees off level, hence the looser check)
      for (const x of [cornerDeg(cap, 'crown-front-lower', 'underarm-front'), cornerDeg(cap, 'underarm-back', 'crown-back-lower')]) assert.ok(Math.abs(x - 90) <= 5, `${m.bust} ${fit} crown/seam ${x.toFixed(1)}°`);
      assert.ok(Math.abs(edgeLen(cap, 'join') - J) < 1e-3);
      assert.ok(Math.abs(edgeLen(cap, 'underarm-front') - edgeLen(cap, 'underarm-back')) < 1e-3);
      for (const shape of SHAPES) {
        for (const length of LENGTHS) {
          const s = sleeve(fit, shape, length, m);
          assert.equal(s.band, d.band);
          const top = s.pieces.find((p) => p.edges.join);
          at(top, 'join', 'underarm-front'); at(top, 'underarm-back', 'join');
          assert.ok(Math.abs(edgeLen(top, 'join') - J) < 1e-3);
          assert.ok(Math.abs(edgeLen(top, 'underarm-front') - edgeLen(top, 'underarm-back')) < 1e-3);
        }
      }
    }
  }
});

test('bust point: Aldrich\'s 25.5 cm below the front neck point at bust 88, within 1 cm of her grading in every band', () => {
  const W = BODICE.necklines.high.widenCm;
  const npToBp = (d) => {
    const f = piece(d, 'front'), sh = edgePts(f, 'shoulder'), bp = f.markers.find((x) => x.kind === 'bust-point').at;
    const u = [(sh[1][0] - sh[0][0]) / dist(sh[0], sh[1]), (sh[1][1] - sh[0][1]) / dist(sh[0], sh[1])];
    const np = [sh[0][0] - u[0] * W, sh[0][1] - u[1] * W]; // block neck point (the high neck is widened along the shoulder)
    return bp[1] - np[1];
  };
  const aldrich = (bust) => 1.5 + 21 + 0.5 + 2.5 + 0.1 * (bust - 88); // 0–1, armscye depth, + 0.5, bust point 2.5 below; +0.5 cm a size
  const size12 = npToBp(bodice('mtm', 'high', { bust: 88, waist: 70, hip: 96, height: 166 }));
  assert.ok(Math.abs(size12 - aldrich(88)) < 0.3, `bust 88: ${size12.toFixed(2)} cm`);
  for (const b of FIT_BANDS) {
    const x = npToBp(bodice(b.id, 'high'));
    assert.ok(Math.abs(x - aldrich(b.bust[1])) < 1, `band ${b.id}: neck point to bust point ${x.toFixed(2)} cm, Aldrich ${aldrich(b.bust[1]).toFixed(2)}`);
  }
});

test('the open underarm is described honestly, with the real lengths', () => {
  for (const b of [...BANDS, 'mtm']) {
    const d = bodice(b, 'square');
    const f = piece(d, 'front'), k = piece(d, 'back'), cap = piece(d, 'cap-sleeve');
    const bodiceOpen = edgeLen(f, 'armhole-lower') + edgeLen(k, 'armhole-lower');
    const capOpen = edgeLen(cap, 'crown-front-lower') + edgeLen(cap, 'crown-back-lower');
    assert.ok(Math.abs(d.summary.openUnderarmBodiceCm - bodiceOpen) < 0.06);
    assert.ok(Math.abs(d.summary.openUnderarmCapCm - capOpen) < 0.06);
    const note = d.notes.find((t) => /What the open underarm means/.test(t));
    assert.ok(note, `${b}: open underarm note`);
    assert.ok(note.includes(`${Math.round(bodiceOpen * 10) / 10} cm of the bodice armhole`), note);
    assert.ok(note.includes(`${Math.round(capOpen * 10) / 10} cm of the cap edge`), note);
    assert.match(note, /real opening under the arm/);
    assert.ok(!d.notes.some((t) => /gape a little/.test(t)), 'no soft-pedalling');
    // the zip's end sits where the cap's underarm seam says
    const zipNote = d.notes.find((t) => /zip's end sits/.test(t));
    assert.ok(zipNote.includes(`${Math.round(edgeLen(cap, 'underarm-front') * 10) / 10} cm below the armpit`), zipNote);
  }
});
