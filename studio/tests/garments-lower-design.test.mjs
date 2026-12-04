// Designed lower pieces (the design spec cut on skirt base, skirt length and trouser legs):
// every D value at bands A, C and F and for three made-to-measure bodies; pleats closed at J;
// pencil and tapered rings at or under J with their slit or zip; floor clearance; side seams;
// CF and CB lengths against shape3d; the wrap, the diagonal hem and godets.
// run: node --test studio/tests/garments-lower-design.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draftModule, estimateFabric, layoutToSVG, patternToSVG } from '../js/garments/index.js';
import { edgeLength, finishedEdgeLength, SINGLE_CUT_TEXT } from '../js/garments/common.js';
import { labelProblems } from '../js/garments/labels.js';
import { legGirthAt, SHORTS_DEFAULTS } from '../js/garments/shorts.js';
import { SKIRT_DEFAULTS } from '../js/garments/skirt.js';
import { hemOffsetCm, resolveCut } from '../js/design-spec.js';
import { joinCircumference, DERIVED, FIT_BANDS } from '../js/standard.js';

const M = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20.5 };
const BODIES = [M, { bust: 130, waist: 112, hip: 140, height: 155, hipDepth: 20 }, { bust: 80, waist: 60, hip: 88, height: 185, hipDepth: 22 }];
const FITS = [...['A', 'C', 'F'].map((band) => ({ fit: { mode: 'band', band }, m: M, tag: `band ${band}` })), ...BODIES.map((m, i) => ({ fit: { mode: 'measure' }, m, tag: `made to measure #${i + 1}` }))];
const fixtures = (kind) => JSON.parse(readFileSync(new URL(`./fixtures/design/ready-${kind}.json`, import.meta.url), 'utf8'));
const draft = (kind, cut, fit = { mode: 'band', band: 'B' }, m = M) => {
  const r = draftModule(kind, { measurements: m, fit, cut });
  assert.ok(r.ok, `${kind} ${JSON.stringify(cut)} ${JSON.stringify(fit)}: ${r.reason}`);
  return r.draft;
};
const keys = (v) => (Array.isArray(v) ? (v[0] ? keys(v[0]) : []) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, keys(v[k])]) : []);
const segX = (a, b, c, d) => {
  const r = [b[0] - a[0], b[1] - a[1]], q = [d[0] - c[0], d[1] - c[1]], den = r[0] * q[1] - r[1] * q[0];
  if (Math.abs(den) < 1e-12) return false;
  const t = ((c[0] - a[0]) * q[1] - (c[1] - a[1]) * q[0]) / den, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / den;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9;
};
function selfCrossing(pts) {
  const n = pts.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segX(pts[i], pts[(i + 1) % n], pts[j], pts[(j + 1) % n])) return [i, j];
  }
  return null;
}
/** Corner angle at the start of an edge run (where the previous tag ends). */
function cornerAt(p, fromTag, toTag) {
  const o = p.outline, t = p.edgeTags, n = o.length;
  for (let i = 0; i < n; i++) {
    if (t[(i - 1 + n) % n] !== fromTag || t[i] !== toTag) continue;
    const a = o[(i - 1 + n) % n], b = o[i], c = o[(i + 1) % n];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
  }
  return null;
}
const piece = (d, id) => d.pieces.find((p) => p.id === `${d.kind}/${id}`);

test('every D value of the lower pieces drafts at bands A, C and F and for 3 made-to-measure bodies: clean, labelled, exact joins, honest status', () => {
  for (const kind of ['skirt-base', 'skirt-length', 'trouser-leg', 'shorts-base']) {
    for (const fx of fixtures(kind)) {
      for (const { fit, m, tag } of FITS) {
        const d = draft(kind, fx.expect.cut, fit, m), id = `${fx.id} ${tag}`;
        assert.ok(Array.isArray(d.designPending), `${id}: the drafter reads the design`);
        if (fx.status === 'D') {
          // the one D value that stays a labelled 3D concept: a left-over-right wrap (the join zip
          // starts at the left side seam, so a flap can only lie over the left front)
          assert.deepEqual(d.designPending, fx.id === 'skirt-length|wrap.side=left' ? ['wrap.side=left'] : [], `${id}: nothing pending`);
          // a concept left is one the vocabulary itself marks C (a fixture may pair the value with one)
          assert.ok(d.conceptFeatures.every((f) => f.status !== 'C' || !String(f.key).startsWith(fx.field) || d.designPending.includes(f.key)), `${id}: ${JSON.stringify(d.conceptFeatures)}`);
        }
        assert.deepEqual(keys(d.shape3d.design), keys(fx.expect.shape3dDesign), `${id}: shape3d.design skeleton`);
        const J = d.joins[0].circumferenceCm;
        if (kind === 'skirt-base') assert.ok(Math.abs(d.summary.joinMeasuredCm - J) < 0.01, `${id}: join ${d.summary.joinMeasuredCm}`);
        if (kind === 'skirt-length' || kind === 'trouser-leg') assert.ok(Math.abs(d.summary.joinMeasuredCm - J) < 0.02, `${id}: join ${d.summary.joinMeasuredCm} of ${J}`);
        if (kind === 'shorts-base') assert.ok(Math.abs(d.summary.legJoinMeasuredCm - J) < 0.01);
        for (const p of d.pieces) {
          assert.equal(selfCrossing(p.outline), null, `${id} ${p.id}: the stitching line crosses itself`);
          assert.deepEqual(labelProblems(p), [], `${id} ${p.id}: labels`);
          assert.ok(p.outline.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), `${id} ${p.id}: finite`);
        }
        const svg = patternToSVG(d);
        assert.ok(!svg.includes('NaN'), `${id}: SVG`);
      }
    }
  }
});

test('skirt base pleats: with the pleats closed the join is exactly J and the waist is the plain base\'s; knife and box, bands A-F', () => {
  for (const band of FIT_BANDS.map((b) => b.id)) {
    const fit = { mode: 'band', band }, J = joinCircumference('skirt-length', band);
    const plain = draft('skirt-base', {}, fit);
    for (const style of ['knife', 'box']) {
      const d = draft('skirt-base', { pleats: { style, count: style === 'box' ? 16 : 28, depthCm: 1.4, stitchedCm: 8 } }, fit);
      const [f, b] = ['front', 'back'].map((k) => piece(d, k));
      const closed = 2 * (finishedEdgeLength(f, 'join') + finishedEdgeLength(b, 'join'));
      assert.ok(Math.abs(closed - J) < 0.005, `${style} band ${band}: join closed ${closed} vs ${J}`);
      assert.ok(Math.abs(d.summary.joinMeasuredCm - J) < 0.01);
      const open = 2 * (edgeLength(f, 'join') + edgeLength(b, 'join'));
      const intake = (style === 'box' ? 4 : 2) * 1.4;
      assert.ok(Math.abs(open - closed - d.summary.pleats.count * intake) < 0.005, `${style}: the strips are let in`);
      assert.ok(d.summary.pleats.count >= (style === 'box' ? 10 : 20), `${style} band ${band}: ${d.summary.pleats.count} pleats`);
      assert.ok(Math.abs(d.summary.waistCm - plain.summary.waistCm) < 0.01, `${style} band ${band}: waist ${d.summary.waistCm} vs ${plain.summary.waistCm}`);
      assert.ok(f.pleats.every((p) => p.intakeCm === intake && p.edges.includes('join')));
      assert.equal(d.shape3d.design.pleats.style, style);
      assert.ok(d.notes.some((n) => /pleats closed/.test(n)));
    }
  }
});

test('skirt base slits: per side, clamped on the 36 cm base, notched on a seam or drawn as a slit line', () => {
  const d = draft('skirt-base', { slits: [{ at: 'left', heightCm: 25 }, { at: 'right-front', heightCm: 9 }] });
  assert.ok(d.summary.slits[0].heightCm < 25 && d.warnings.some((w) => /left side slit/.test(w)));
  const f = piece(d, 'front');
  assert.ok(f.guides.some((g) => /right-front slit 9 cm · right side only/.test(g.label)));
  assert.ok(f.marks.some((mk) => mk.type === 'slit'));
  const cb = draft('skirt-base', { slits: [{ at: 'cb', heightCm: 10 }] });
  assert.ok(piece(cb, 'back').guides.some((g) => /centre-back slit 10 cm/.test(g.label)));
});

test('pencil skirts and tapered legs: every ring at or under J, with the slit or ankle zip the shape needs; legs never closer than the ankle girth + 6 cm', () => {
  for (const band of ['A', 'C', 'F']) {
    const fit = { mode: 'band', band };
    for (const taper of [0.75, 0.82, 0.95]) for (const length of ['knee', 'midi', 'maxi', 'floor']) {
      const d = draft('skirt-length', { skirt: { silhouette: 'pencil', taper, length } }, fit);
      const J = joinCircumference('skirt-length', band);
      assert.ok(d.shape3d.rings.every((r) => r.circ <= J + 1e-6), `pencil ${taper} ${length} band ${band}`);
      assert.ok(d.shape3d.design.rings.every((r) => r.circ <= J + 0.05));
      assert.ok(Math.abs(d.summary.hemCm - taper * J) < 0.05, `hem ${d.summary.hemCm}`);
      // the walking slit: pencilSlitCm, or as deep as the length allows below the 36 cm join (a short knee length)
      const room = Math.round((d.summary.lengthsCm.cb - SKIRT_DEFAULTS.length.slitTopBelowJoinCm) * 10) / 10;
      assert.deepEqual(d.summary.slits, [{ at: 'cb', heightCm: Math.min(SKIRT_DEFAULTS.length.pencilSlitCm, room) }]);
      if (room >= SKIRT_DEFAULTS.length.pencilSlitCm) assert.ok(!d.warnings.some((w) => /slit/.test(w)), 'the full walking slit needs no warning');
      assert.ok(piece(d, 'back').copies === 2 && !piece(d, 'back').onFold, 'the CB is a seam, opened for the slit');
    }
    const J = joinCircumference('trouser-leg', band);
    const thigh = DERIVED.thigh({ hip: FIT_BANDS.find((b) => b.id === band).hip[1] });
    for (const length of ['knee', 'cropped', 'ankle', 'floor']) {
      const d = draft('trouser-leg', { leg: { silhouette: 'tapered', length } }, fit);
      assert.ok(d.shape3d.rings.every((r) => r.circ <= J + 1e-6), `tapered ${length} band ${band}`);
      const L = d.summary.lengthCm;
      assert.ok(d.summary.hemCm >= legGirthAt(L, thigh) + SHORTS_DEFAULTS.leg.minRoundLegCm - 0.05, `tapered ${length} band ${band}: hem ${d.summary.hemCm}`);
      assert.equal(d.summary.ankleZipCm > 0, d.summary.hemCm < 36);
    }
    // a hem under 36 cm gets its ankle zip
    const z = draft('trouser-leg', { leg: { silhouette: 'tapered', shape: { knee: 0.6, hem: 0.5 } } }, { mode: 'band', band: 'A' });
    assert.ok(z.summary.hemCm < 36 && z.summary.ankleZipCm === SHORTS_DEFAULTS.leg.ankleZipCm && z.shape3d.design.ankleZip === true);
    assert.ok(z.pieces.filter((p) => /front|back/.test(p.id)).every((p) => p.marks.some((mk) => mk.type === 'zip')));
  }
});

test('column legs, crease, hem split and cuff band: the front splits on its crease, joins stay exact', () => {
  for (const { fit, m, tag } of FITS) {
    const d = draft('trouser-leg', { leg: { silhouette: 'column', length: 'floor', crease: true, hemSplit: 6, cuff: 'band' } }, fit, m);
    const ids = d.pieces.map((p) => p.id.split('/')[1]);
    assert.deepEqual(ids, ['front-outer', 'front-inner', 'back', 'cuff'], tag);
    const [o, i] = [piece(d, 'front-outer'), piece(d, 'front-inner')];
    assert.ok(Math.abs(edgeLength(o, 'crease') - edgeLength(i, 'crease')) < 1e-3, `${tag}: crease seams match`);
    assert.ok(Math.abs(edgeLength(o, 'side') - edgeLength(i, 'inseam')) < 1e-3);
    assert.equal(d.summary.hemSplitAt, 'crease');
    const cuff = piece(d, 'cuff');
    assert.ok(Math.abs(edgeLength(cuff, 'hemSeam') - d.summary.hemCm) < 0.01, `${tag}: the cuff fits the hem`);
    assert.ok(Math.abs(d.summary.hemAboveFloorCm - SHORTS_DEFAULTS.leg.floorClearCm) < 1e-6);
    assert.ok(d.shape3d.design.crease && d.shape3d.design.hemSplit === 6 && d.shape3d.design.cuff === 'band');
  }
});

test('a floor skirt clears the floor by 1-3 cm at a height of 165 cm; side seams match within 1 mm', () => {
  const d = draft('skirt-length', { skirt: { length: 'floor', silhouette: 'a-line' } });
  assert.ok(d.summary.floorClearCm >= 1 && d.summary.floorClearCm <= 3, `clear ${d.summary.floorClearCm}`);
  assert.ok(d.notes.some((n) => /clears the floor by 2 cm/.test(n)));
  // extraCm cannot push it onto the floor
  const e = draft('skirt-length', { skirt: { length: 'floor', extraCm: 8 } });
  assert.ok(e.summary.floorClearCm >= 1 - 1e-6 && e.warnings.length);
  for (const fx of fixtures('skirt-length')) {
    for (const { fit, m, tag } of FITS) {
      const dd = draft('skirt-length', fx.expect.cut, fit, m);
      const len = (tag2) => dd.pieces.filter((p) => p.edgeTags.includes(tag2)).map((p) => edgeLength(p, tag2));
      if (dd.pieces.some((p) => p.edgeTags.includes('side'))) {
        const s = len('side');
        assert.ok(Math.max(...s) - Math.min(...s) < 0.1, `${fx.id} ${tag}: side seams ${s}`);
      }
      for (const t of ['sideL', 'sideR']) {
        const s = len(t);
        if (s.length > 1) assert.ok(Math.max(...s) - Math.min(...s) < 0.1, `${fx.id} ${tag}: ${t} ${s}`);
      }
      // the hem runs on smoothly across every side seam: front and back corners add to 180°
      for (const t of ['side', 'sideL', 'sideR']) {
        const angles = dd.pieces.map((p) => cornerAt(p, t, 'hem') ?? cornerAt(p, 'hem', t)).filter((a) => a != null);
        if (angles.length === 2) assert.ok(Math.abs(angles[0] + angles[1] - 180) < 2, `${fx.id} ${tag}: hem at the ${t} seam ${angles}`);
      }
    }
  }
});

test('CF and CB lengths of a skirt length equal shape3d and the hem function within 0.5 cm', () => {
  for (const fx of fixtures('skirt-length').filter((f) => f.status === 'D')) {
    const d = draft('skirt-length', fx.expect.cut);
    const r = resolveCut('skirt-length', fx.expect.cut);
    const hem = r.hem.shape === 'handkerchief' ? { ...r.hem, shape: 'level' } : r.hem;
    for (const [k, th] of [['cf', 0], ['cb', 180]]) {
      const want = d.summary.lengthCm + Math.max(hemOffsetCm(th, hem, r.asym.side === 'none' ? null : r.asym), 8 - d.summary.lengthCm);
      assert.ok(Math.abs(d.shape3d.lengthsCm[k] - want) < 0.5, `${fx.id} ${k}: ${d.shape3d.lengthsCm[k]} vs ${want}`);
    }
    // measured on the pattern: the fold or centre edge of a symmetric front is the CF length
    const f = d.pieces.find((p) => /\/front$/.test(p.id) && p.edgeTags.includes('centre'));
    if (f && d.summary.wrap === undefined) assert.ok(Math.abs(edgeLength(f, 'centre') - d.shape3d.lengthsCm.cf) < 0.5, `${fx.id}: CF edge ${edgeLength(f, 'centre')}`);
  }
});

test('a wrap skirt length is one piece cut 1: zip edge J, overlap overlapCm (within 2 mm), laid once, the reverse along its edge', () => {
  for (const { fit, m, tag } of FITS) {
    for (const overlapCm of [10, 20, 25]) {
      const d = draft('skirt-length', { skirt: { length: 'midi', silhouette: 'straight' }, wrap: { overlapCm, side: 'right' }, asym: { side: 'left', hemCm: 20 }, slits: [{ at: 'left-front', heightCm: 40 }] }, fit, m);
      const J = d.joins[0].circumferenceCm;
      const w = piece(d, 'wrap');
      assert.ok(w && w.cutSingle && w.copies === 1 && !w.onFold && w.cut === SINGLE_CUT_TEXT, tag);
      assert.ok(Math.abs(edgeLength(w, 'join') - J) < 0.2, `${tag}: zip edge ${edgeLength(w, 'join')}`);
      assert.ok(Math.abs(edgeLength(w, 'overlapTop') - overlapCm) < 0.2, `${tag}: overlap ${edgeLength(w, 'overlapTop')}`);
      assert.ok(Math.abs(edgeLength(w, 'turnBackTop') - SKIRT_DEFAULTS.length.wrapTurnBackCm) < 0.2);
      assert.ok(w.guides.some((g) => /side 2 shows/.test(g.label)));
      assert.equal(w.marks.filter((mk) => mk.type === 'snap').length, 4);
      assert.ok(piece(d, 'ring-tab'));
      assert.deepEqual(d.designPending, []);
      assert.equal(d.patternStatus, 'drafted');
      assert.ok(d.summary.wrap.freeEdgeDeg > 0 && d.summary.wrap.freeEdgeDeg < 90);
      for (const face of ['side1', 'side2']) {
        const f = estimateFabric(d, { fabricWidthCm: 140, face });
        assert.ok(f.ok, f.reason);
        const placed = f.layout.filter((l) => l.pieceId === 'skirt-length/wrap');
        assert.equal(placed.length, 1);
        assert.equal(placed[0].copies, 1);
        assert.equal(placed[0].flipped, face === 'side2');
        assert.match(layoutToSVG(d, f), /cut 1/);
      }
    }
  }
  // ties instead of snaps; a left-on-top wrap and a wrap on a circle skirt are labelled concepts
  const t = draft('skirt-length', { skirt: { silhouette: 'a-line' }, wrap: { fasten: 'tie' } });
  assert.ok(piece(t, 'tie') && piece(t, 'tie').copies === 2);
  const l = draft('skirt-length', { skirt: { silhouette: 'a-line' }, wrap: { side: 'left' } });
  assert.ok(l.designPending.includes('wrap.side=left') && l.patternStatus === 'concept' && piece(l, 'wrap'));
  const c = draft('skirt-length', { skirt: { silhouette: 'circle' }, wrap: {} });
  assert.ok(c.designPending.includes('wrap') && !piece(c, 'wrap') && c.patternStatus === 'concept');
});

test('a diagonal hem drafts on unfolded cut-single pieces, laid once each', () => {
  for (const [silhouette, ids] of [['a-line', ['front', 'back']], ['flared', ['front-right', 'front-left', 'back-left', 'back-right']]]) {
    const d = draft('skirt-length', { skirt: { length: 'midi', silhouette }, asym: { side: 'left', hemCm: 24 } });
    assert.deepEqual(d.pieces.map((p) => p.id.split('/')[1]), ids);
    assert.ok(d.pieces.every((p) => p.cutSingle && p.copies === 1 && !p.onFold));
    assert.ok(Math.abs(d.summary.lengthsCm.left - d.summary.lengthsCm.right - 24) < 1e-6);
    assert.ok(Math.abs(d.summary.lengthsCm.cf - (d.summary.lengthsCm.left + d.summary.lengthsCm.right) / 2) < 1e-6);
    const f = estimateFabric(d, { fabricWidthCm: 140 });
    for (const p of d.pieces) assert.equal(f.layout.filter((x) => x.pieceId === p.id).length, 1, p.id);
    assert.equal(f.folded, false);
    // the long side of the front is the wearer's left: to the right as seen from outside
    const fr = piece(d, ids[0] === 'front' ? 'front' : 'front-left');
    assert.ok(edgeLength(fr, 'sideL') > (fr.edgeTags.includes('sideR') ? edgeLength(fr, 'sideR') : 0));
  }
  // a point hem off the centre is one-sided too
  const pt = draft('skirt-length', { hem: { shape: 'point', dropCm: 15, pointDeg: 90 } });
  assert.ok(pt.pieces.every((p) => p.cutSingle));
});

test('godets: each slit as long as the godet\'s sides, the hem opened by count x width', () => {
  for (const band of ['A', 'C', 'F']) {
    const d = draft('skirt-length', { skirt: { silhouette: 'godet', length: 'midi', godets: { count: 8, widthCm: 20, depthCm: 30 } } }, { mode: 'band', band });
    const g = piece(d, 'godet'), J = joinCircumference('skirt-length', band);
    assert.equal(g.copies, 8);
    assert.ok(Math.abs(edgeLength(g, 'godetL') - 30) < 1e-3 && Math.abs(edgeLength(g, 'godetR') - 30) < 1e-3);
    assert.ok(Math.abs(edgeLength(g, 'hem') - 20) < 0.05);
    assert.ok(Math.abs(d.summary.hemCm - (J + 160)) < 0.05);
    const slitLines = d.pieces.flatMap((p) => p.guides.filter((q) => q.kind === 'line'));
    assert.ok(slitLines.every((q) => Math.abs(Math.hypot(q.to[0] - q.from[0], q.to[1] - q.from[1]) - 30) < 1e-3));
    assert.equal(d.patternStatus, 'drafted');
  }
  const deep = draft('skirt-length', { skirt: { silhouette: 'godet', length: 'knee', godets: { depthCm: 50 } } });
  assert.ok(deep.summary.godets.depthCm < 50 && deep.warnings.some((w) => /godets are/.test(w)));
});

test('concept and engine silhouettes draft the nearest pattern and say so', () => {
  const tr = draft('skirt-length', { skirt: { silhouette: 'trumpet' } });
  assert.equal(tr.summary.draftedAs, 'flared');
  assert.equal(tr.patternStatus, 'concept');
  const ti = draft('skirt-length', { skirt: { silhouette: 'tiered' } });
  assert.equal(ti.patternStatus, 'engine');
  const pl = draft('skirt-length', { skirt: { folds: 'pleated' } });
  assert.ok(pl.designPending.length === 0 && pl.pieces.every((p) => p.pleats && p.pleats.length >= 2));
  assert.ok(Math.abs(pl.summary.joinMeasuredCm - 114) < 0.02, 'the join with the pleats closed');
  const pc = draft('skirt-length', { skirt: { folds: 'pleated', silhouette: 'circle' } });
  assert.ok(pc.designPending.includes('skirt.folds=pleated') && pc.patternStatus === 'concept');
  const ga = draft('skirt-length', { skirt: { folds: 'gathered', silhouette: 'straight' } });
  assert.equal(ga.summary.gatherRatio, 1.5);
  assert.ok(Math.abs(ga.summary.joinMeasuredCm - 114) < 0.02);
});
