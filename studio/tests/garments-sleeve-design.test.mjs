// Designed sleeves (the design spec cut on kind 'sleeve'): the generic ring-profile drafter.
// Every D value at bands A, C and F and for three made-to-measure bodies; the top edge is the join
// J; each ring's flat width matches it within 2%; the 23 cm hand opening or a wrist split; lengths;
// thumb loop, cuff band, puff join band; one-sided sleeves cut 1 with join count 1.
// run: node --test studio/tests/garments-sleeve-design.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draftModule, patternToSVG, estimateFabric, layoutToSVG } from '../js/garments/index.js';
import { SINGLE_CUT_TEXT, SLEEVE_DEFAULTS, SLEEVE_DESIGN } from '../js/garments/sleeve.js';
import { labelProblems } from '../js/garments/labels.js';
import { SLEEVE_SHAPES } from '../js/design-spec.js';

const M = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20.5 };
const BODIES = [M, { bust: 130, waist: 112, hip: 140, height: 155, hipDepth: 20 }, { bust: 80, waist: 60, hip: 88, height: 185, hipDepth: 22, wrist: 14, elbow: 22 }];
const FITS = [...['A', 'C', 'F'].map((band) => ({ fit: { mode: 'band', band }, m: M, tag: `band ${band}` })), ...BODIES.map((m, i) => ({ fit: { mode: 'measure' }, m, tag: `made to measure #${i + 1}` }))];
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/design/ready-sleeve.json', import.meta.url), 'utf8'));
const draft = (cut, fit = { mode: 'band', band: 'B' }, m = M) => {
  const r = draftModule('sleeve', { measurements: m, fit, cut });
  assert.ok(r.ok, `sleeve ${JSON.stringify(cut)} ${JSON.stringify(fit)}: ${r.reason}`);
  return r.draft;
};
const keys = (v) => (Array.isArray(v) ? (v[0] ? keys(v[0]) : []) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, keys(v[k])]) : []);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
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
function edgePts(p, name) {
  const r = p.edges[name];
  if (!r) return null;
  const n = p.outline.length, out = [];
  for (let i = r[0]; ; i = (i + 1) % n) { out.push(p.outline[i]); if (i === r[1]) break; }
  return out;
}
const plen = (pts) => pts.reduce((a, q, i) => (i ? a + dist(pts[i - 1], q) : 0), 0);
function spanAt(poly, y) {
  const xs = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1]));
  }
  xs.sort((p, q) => p - q);
  return xs.length >= 2 ? xs[xs.length - 1] - xs[0] : 0;
}
const body = (d) => d.pieces.find((p) => /^sleeve/.test(p.id));

test('every D value of the sleeve drafts at bands A, C and F and for 3 made-to-measure bodies: clean, labelled, top = J, honest status', () => {
  for (const fx of fixtures) for (const { fit, m, tag } of FITS) {
    const d = draft(fx.expect.cut, fit, m), id = `${fx.id} ${tag}`;
    assert.ok(Array.isArray(d.designPending), `${id}: the drafter reads the design`);
    if (fx.status === 'D') {
      assert.deepEqual(d.designPending, [], id);
      assert.ok(d.conceptFeatures.every((f) => f.status !== 'C'), `${id}: ${JSON.stringify(d.conceptFeatures)}`);
    }
    assert.deepEqual(keys(d.shape3d.design), keys(fx.expect.shape3dDesign), `${id}: shape3d.design skeleton`);
    const J = d.joins[0].circumferenceCm;
    const topPiece = d.pieces.find((p) => p.edges.join);
    assert.ok(Math.abs(plen(edgePts(topPiece, 'join')) - J) < 0.01, `${id}: the sleeve top is the join (${plen(edgePts(topPiece, 'join'))} / ${J})`);
    for (const p of d.pieces) {
      assert.equal(selfCrossing(p.outline), null, `${id} ${p.id}: the stitching line crosses itself`);
      assert.equal(selfCrossing(p.cutLine), null, `${id} ${p.id}: the cut line crosses itself`);
      assert.deepEqual(labelProblems(p), [], `${id} ${p.id}: labels`);
    }
    assert.ok(!patternToSVG(d).includes('NaN'), `${id}: SVG`);
  }
});

test('each ring\'s flat width matches the ring the 3D draws within 2%; the hem is 23 cm or more, or split', () => {
  const profiles = ['straight', 'bell', 'bishop', 'puff', 'gauntlet', 'lantern', 'trumpet', 'sculpted'];
  const lengths = ['elbow', 'three-quarter', 'wrist', 'hand'];
  for (const profile of profiles) for (const length of lengths) for (const { fit, m, tag } of FITS) {
    const d = draft({ sleeve: { profile, length } }, fit, m), id = `${profile} ${length} ${tag}`;
    const s3 = d.shape3d.design, sb = body(d);
    const top = edgePts(sb, sb.edges.join ? 'join' : 'gathers-top');
    const y0 = Math.min(...top.map((q) => q[1]));
    for (const rg of d.summary.ringsCm.filter((x) => x.at === 'elbow' || x.at === 'wrist')) {
      const w = spanAt(sb.outline, y0 + rg.d);
      assert.ok(Math.abs(w - rg.circ) <= 0.02 * rg.circ, `${id}: ${rg.at} ring ${rg.circ} cm, flat width ${w.toFixed(2)}`);
      const r3 = s3.rings.find((x) => x.at === rg.at);
      assert.ok(r3 && Math.abs(r3.circ - rg.circ) < 0.06, `${id}: 3D ring ${rg.at}`);
    }
    const hem = d.summary.hemCircumferenceCm;
    const band = d.pieces.find((p) => /^(cuff|thumb)/.test(p.id) && p.id.startsWith('cuff'));
    if (band) assert.ok(Math.abs(Math.max(...band.outline.map((q) => q[1])) - Math.min(...band.outline.map((q) => q[1])) - hem - (s3.wristSplitCm ? SLEEVE_DESIGN.wristSplit.underlapCm : 0)) < 0.06, `${id}: band = hem ring`);
    else assert.ok(Math.abs(plen(edgePts(sb, 'hem')) - hem) < 0.1, `${id}: hem edge ${plen(edgePts(sb, 'hem'))} = ring ${hem}`);
    if (length !== 'elbow') assert.ok(hem >= SLEEVE_DEFAULTS.handPassCm - 1e-6 || s3.wristSplitCm === 10, `${id}: hand opening ${hem}, split ${s3.wristSplitCm}`);
  }
});

test('lengths: elbow < three-quarter < wrist < hand (wrist + 6 cm with a thumb loop)', () => {
  for (const { fit, m, tag } of FITS) {
    const L = Object.fromEntries(['elbow', 'three-quarter', 'wrist', 'hand'].map((length) => [length, draft({ sleeve: { length, profile: 'straight' } }, fit, m)]));
    assert.ok(L.elbow.summary.lengthCm < L['three-quarter'].summary.lengthCm && L['three-quarter'].summary.lengthCm < L.wrist.summary.lengthCm, tag);
    assert.ok(Math.abs(L.hand.summary.lengthCm - L.wrist.summary.lengthCm - SLEEVE_DESIGN.handExtraCm) < 0.11, tag);
    assert.ok(L.hand.pieces.some((p) => p.id === 'thumb-loop') && L.hand.shape3d.design.thumbLoop, tag);
  }
});

test('the gauntlet keeps the 23 cm hand opening; a narrow custom wrist gets a 10 cm split with snaps', () => {
  for (const { fit, m, tag } of FITS) {
    for (const length of ['wrist', 'hand']) {
      const g = draft({ sleeve: { profile: 'gauntlet', length } }, fit, m);
      assert.ok(g.summary.ringsCm.filter((x) => x.at !== 'join' && x.d > 20).every((x) => x.circ >= 23 - 1e-6), `gauntlet ${length} ${tag}: ${JSON.stringify(g.summary.ringsCm)}`);
      assert.equal(g.shape3d.design.wristSplitCm, 0);
    }
  }
  const c = draft({ sleeve: { profile: 'custom', shape: { elbow: 0.7, wrist: 0.55, hem: 0.55 } } }, { mode: 'band', band: 'A' });
  assert.equal(c.shape3d.design.wristSplitCm, 10);
  const sb = body(c);
  assert.ok(sb.edges['split-front'] && sb.edges['split-back'] && sb.marks.filter((k) => k.type === 'snap').length >= 6);
});

test('cuff band and gathered hems: a band of the hem ring; bishop gathers its volume into it', () => {
  const cb = draft({ sleeve: { profile: 'straight', cuff: { type: 'band', lenCm: 8 } } });
  const cuff = cb.pieces.find((p) => p.id === 'cuff');
  assert.ok(cuff && Math.abs(cuff.bbox.width - 8 - 3) < 0.01, 'an 8 cm cuff band (plus seam allowances)');
  const bi = draft({ sleeve: { profile: 'bishop' } });
  assert.ok(bi.summary.gathered && bi.pieces.some((p) => p.id === 'cuff'));
  const pf = draft({ sleeve: { profile: 'puff' } });
  assert.ok(pf.pieces.some((p) => p.id === 'join-band'), 'puff: gathered into a join band');
});

test('named profiles are presets of the ring drafter: their rings follow design-spec SLEEVE_SHAPES', () => {
  const J = 37;
  for (const profile of ['bell', 'bishop', 'lantern', 'sculpted']) {
    const d = draft({ sleeve: { profile, length: 'wrist' } });
    const el = d.summary.ringsCm.find((x) => x.at === 'elbow');
    assert.ok(Math.abs(el.circ - Math.max(SLEEVE_SHAPES[profile].elbow * J, 0)) <= 0.02 * el.circ, `${profile}: elbow ${el.circ} against ${SLEEVE_SHAPES[profile].elbow * J}`);
  }
  const sc = draft({ sleeve: { profile: 'sculpted' } }), st = draft({ sleeve: { profile: 'straight' } });
  // sculpted is narrow to the wrist and flares stiffly at the hem (the geometry review: no balloon)
  const ring = (d, at) => d.summary.ringsCm.find((x) => x.at === at);
  assert.ok(ring(sc, 'elbow').circ < 1.0 * J && ring(sc, 'hem').circ > 1.4 * J, 'sculpted: close at the elbow, flared at the hem');
  void st;
  const cu = draft({ sleeve: { profile: 'custom', shape: { elbow: 1.9, wrist: 1.2, hem: 0.7 } } });
  assert.ok(Math.abs(cu.summary.ringsCm.find((x) => x.at === 'elbow').circ - 1.9 * J) < 0.02 * 1.9 * J, 'custom numbers drive the rings');
});

test('one-sided sleeves draft one piece, cut 1, with join count 1', () => {
  for (const sides of ['left', 'right']) for (const { fit, m, tag } of FITS) {
    const d = draft({ sleeve: { sides, profile: 'bell' } }, fit, m);
    const sl = d.pieces.filter((p) => /^sleeve/.test(p.id));
    assert.equal(sl.length, 1, tag);
    assert.equal(sl[0].id, `sleeve-${sides}`);
    assert.ok(sl[0].cutSingle && sl[0].copies === 1 && sl[0].cut === SINGLE_CUT_TEXT);
    assert.equal(d.joins[0].count, 1);
    assert.equal(d.shape3d.design.joinCount, 1);
    assert.equal(d.shape3d.design.side, sides);
    const f = estimateFabric(d, { fabricWidthCm: 140 });
    assert.ok(f.ok);
    assert.match(layoutToSVG(d, f), /cut 1/);
  }
  assert.equal(draft({}).joins[0].count, 2);
});
