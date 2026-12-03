// Designed bodices (the design spec cut on kind 'bodice'): every D value at bands A, C and F and for
// three made-to-measure bodies; clean outlines and labels; trued corners; side seams matched on each
// side; CF and CB hem lengths against shape3d.design; the lacing kept at 6 cm or more; the set-in
// crown; the cap, armlet and join; one-shoulder and diagonal-hem bodices cut 1.
// run: node --test studio/tests/garments-bodice-design.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { draftModule, draftOutfit, estimateFabric, layoutToSVG, patternToSVG } from '../js/garments/index.js';
import { SINGLE_CUT_TEXT as COMMON_SINGLE } from '../js/garments/common.js';
import { SINGLE_CUT_TEXT } from '../js/garments/sleeve.js';
import { DESIGN } from '../js/garments/bodice.js';
import { labelProblems } from '../js/garments/labels.js';
import { hemOffsetCm, resolveCut } from '../js/design-spec.js';
import { joinCircumference } from '../js/standard.js';

const M = { bust: 92, waist: 72, hip: 98, height: 165, hipDepth: 20.5 };
const BODIES = [M, { bust: 130, waist: 112, hip: 140, height: 155, hipDepth: 20 }, { bust: 80, waist: 60, hip: 88, height: 185, hipDepth: 22 }];
const FITS = [...['A', 'C', 'F'].map((band) => ({ fit: { mode: 'band', band }, m: M, tag: `band ${band}` })), ...BODIES.map((m, i) => ({ fit: { mode: 'measure' }, m, tag: `made to measure #${i + 1}` }))];
const fixtures = JSON.parse(readFileSync(new URL('./fixtures/design/ready-bodice.json', import.meta.url), 'utf8'));
const draft = (cut, fit = { mode: 'band', band: 'B' }, m = M) => {
  const r = draftModule('bodice', { measurements: m, fit, cut });
  assert.ok(r.ok, `bodice ${JSON.stringify(cut)} ${JSON.stringify(fit)}: ${r.reason}`);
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
/** Polyline of a named edge (buildPiece ranges, wrapping). */
function edgePts(p, name) {
  const r = p.edges[name];
  if (!r) return null;
  const n = p.outline.length, out = [];
  for (let i = r[0]; ; i = (i + 1) % n) { out.push(p.outline[i]); if (i === r[1]) break; }
  return out;
}
const plen = (pts) => pts.reduce((a, q, i) => (i ? a + dist(pts[i - 1], q) : 0), 0);
/** Interior angle (degrees) at the point where edge `a` ends and edge `b` starts. */
function cornerDeg(p, a0, b0) {
  // the corner between two edges, whichever order they run in round the outline
  const meets = dist(edgePts(p, a0).slice(-1)[0], edgePts(p, b0)[0]) < 1e-6;
  const [a, b] = meets ? [a0, b0] : [b0, a0];
  const A = edgePts(p, a), B = edgePts(p, b);
  const C = B[0], u = [A[A.length - 2][0] - C[0], A[A.length - 2][1] - C[1]], v = [B[1][0] - C[0], B[1][1] - C[1]];
  return (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI;
}
const piece = (d, id) => d.pieces.find((p) => p.id === id);
/** The front and back pieces carrying one body side's side seam and hem: [{piece, side, hem}]. */
function sideCarriers(d, body) {
  const out = [];
  for (const kind of ['front', 'back']) {
    const whole = piece(d, kind);
    if (whole && whole.edges[`side-${body}`]) out.push({ kind, p: whole, side: `side-${body}`, hem: `hem-${body}` });
    else if (whole && whole.edges.side) out.push({ kind, p: whole, side: 'side', hem: 'hem' });
    else { const h = piece(d, `${kind}-${body}`); if (h) out.push({ kind, p: h, side: 'side', hem: 'hem' }); }
  }
  return out;
}
const SIDE_THETA = { left: 90, right: 270 };

test('every D value of the bodice drafts at bands A, C and F and for 3 made-to-measure bodies: clean, labelled, honest status', () => {
  for (const fx of fixtures) {
    for (const { fit, m, tag } of FITS) {
      const d = draft(fx.expect.cut, fit, m), id = `${fx.id} ${tag}`;
      assert.ok(Array.isArray(d.designPending), `${id}: the drafter reads the design`);
      // a high-low or curved back deeper than hipDepth - 2 is a 3D concept (critique 10): the fixture's
      // default back (20 cm) is past that line for a 20.5 cm hip depth
      const pastHip = ['hem.shape', 'hem.backCm'].includes(fx.field) && ['high-low', 'curve'].includes(resolveCut('bodice', fx.expect.cut).hem.shape) && resolveCut('bodice', fx.expect.cut).hem.backCm > (m.hipDepth || 20.5) - 2;
      if (fx.status === 'D' && !pastHip) {
        assert.deepEqual(d.designPending, [], `${id}: nothing pending`);
        assert.ok(d.conceptFeatures.every((f) => f.status !== 'C' || !String(f.key).startsWith(fx.field)), `${id}: ${JSON.stringify(d.conceptFeatures)}`);
      }
      assert.deepEqual(keys(d.shape3d.design), keys(fx.expect.shape3dDesign), `${id}: shape3d.design skeleton`);
      for (const p of d.pieces) {
        assert.equal(selfCrossing(p.outline), null, `${id} ${p.id}: the stitching line crosses itself`);
        assert.equal(selfCrossing(p.cutLine), null, `${id} ${p.id}: the cut line crosses itself`);
        assert.deepEqual(labelProblems(p), [], `${id} ${p.id}: labels`);
        assert.ok(p.outline.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)), `${id} ${p.id}: finite`);
      }
      assert.ok(!patternToSVG(d).includes('NaN'), `${id}: SVG`);
    }
  }
});

test('side seams match on each side (both sides separately on asymmetric pieces); the hem is trued across them and at a fold', () => {
  const cuts = [{}, { body: { length: 'crop' } }, { body: { length: 'underbust' }, hem: { shape: 'curve', backCm: 4 } }, { hem: { shape: 'high-low', backCm: 16 } },
    { hem: { shape: 'curve', backCm: 10, frontCm: -3 } }, { body: { length: 'crop' }, hem: { shape: 'point', dropCm: 6 } }, { hem: { frontCm: 8 } },
    { asym: { side: 'left', hemCm: 12 } }, { asym: { side: 'right', hemCm: 8 }, body: { closure: 'back-zip' } }, { asym: { side: 'right', strapless: true }, body: { length: 'crop' } },
    { body: { fit: 'oversized', flare: 1.3 } }, { body: { fit: 'relaxed', length: 'crop', flare: 0.85 } }, { body: { fit: 'bodycon' }, hem: { shape: 'point', dropCm: 10, pointDeg: 180 } }];
  for (const cut of cuts) for (const { fit, m, tag } of FITS) {
    const d = draft(cut, fit, m), id = `${JSON.stringify(cut)} ${tag}`;
    const pointSide = (cut.hem && cut.hem.shape === 'point') ? null : true;
    for (const body of ['left', 'right']) {
      const [f, b] = sideCarriers(d, body);
      assert.ok(f && b, `${id}: ${body} side found`);
      const lf = plen(edgePts(f.p, f.side)), lb = plen(edgePts(b.p, b.side));
      assert.ok(Math.abs(lf - lb) < 0.1, `${id}: ${body} side seams ${lf} / ${lb}`);
      if (pointSide) {
        const sum = cornerDeg(f.p, f.side, f.hem) + cornerDeg(b.p, b.side, b.hem);
        assert.ok(Math.abs(sum - 180) < 3, `${id}: ${body} side and hem trued (front + back = ${sum.toFixed(1)}°)`);
      }
    }
    // a symmetric hem leaves a fold square
    const back = piece(d, 'back');
    if (back && back.edges.centre && back.onFold && !(cut.hem && cut.hem.shape === 'point')) {
      const a = cornerDeg(back, 'hem', 'centre');
      assert.ok(Math.abs(a - 90) < 2, `${id}: CB fold corner ${a}`);
    }
    // darts the hem crosses keep equal legs
    for (const p of d.pieces) for (const dt of p.darts.filter((x) => x.edge === 'hem')) {
      assert.ok(Math.abs(dist(dt.apex, dt.legs[0]) - dist(dt.apex, dt.legs[1])) < 0.1, `${id} ${p.id}: dart legs ${dist(dt.apex, dt.legs[0])} / ${dist(dt.apex, dt.legs[1])}`);
    }
  }
});

test('CF and CB hem lengths equal shape3d.design within 0.5 cm (measured against the same bodice with a level waist hem)', () => {
  const cuts = [{ body: { length: 'crop' } }, { body: { length: 'underbust' } }, { hem: { shape: 'high-low', backCm: 16, frontCm: -2 } }, { hem: { shape: 'curve', backCm: 12 } },
    { body: { length: 'crop' }, hem: { shape: 'point', dropCm: 6 } }, { hem: { shape: 'point', dropCm: 12, pointDeg: 180 } }, { hem: { frontCm: 10 } },
    { asym: { side: 'left', hemCm: 12 } }, { asym: { side: 'right', hemCm: -6 }, body: { length: 'waist' } }];
  for (const closure of ['cf-zip', 'back-zip']) for (const cut0 of cuts) for (const { fit, m, tag } of FITS) {
    const cut = { ...cut0, body: { ...(cut0.body || {}), closure } };
    const base = { ...cut, body: { ...cut.body, length: 'waist' }, hem: { shape: 'level' }, asym: { side: 'none' } };
    const d = draft(cut, fit, m), d0 = draft(base, fit, m), id = `${JSON.stringify(cut)} ${tag}`;
    const s3 = d.shape3d.design, res = resolveCut('bodice', cut);
    const centreLen = (dd, id2) => { const p = piece(dd, id2); const c = edgePts(p, 'centre'); return c ? c[0][1] : null; };
    const zipKind = closure === 'cf-zip' ? 'front' : 'back';
    for (const [pid, th] of [[zipKind, zipKind === 'front' ? 0 : 180], [`${zipKind}-left`, zipKind === 'front' ? 0 : 180], [`${zipKind}-right`, zipKind === 'front' ? 0 : 180]]) {
      const p = piece(d, pid);
      if (!p) continue;
      const p0 = piece(d0, zipKind);
      const len = plen(edgePts(p, 'centre')), len0 = plen(edgePts(p0, 'centre'));
      const want = s3.lengthCm + hemOffsetCm(th, res.hem, res.asym);
      assert.ok(Math.abs(len - len0 - want) < 0.5, `${id} ${pid}: centre ${len - len0} cm against ${want}`);
    }
    const foldKind = closure === 'cf-zip' ? 'back' : 'front';
    const fp = piece(d, foldKind);
    if (fp && fp.edges.centre) {
      const want = s3.lengthCm + hemOffsetCm(foldKind === 'front' ? 0 : 180, res.hem, res.asym);
      const len = plen(edgePts(fp, 'centre')), len0 = plen(edgePts(piece(d0, foldKind), 'centre'));
      assert.ok(Math.abs(len - len0 - want) < 0.5, `${id} ${foldKind} fold: ${len - len0} against ${want}`);
    }
    assert.ok(Math.abs(d.shape3d.lengthsCm.cf - (s3.lengthCm + hemOffsetCm(0, res.hem, res.asym))) < 0.5 || d.shape3d.lengthsCm.cf > s3.lengthCm, `${id}: lengthsCm.cf`);
    void centreLen;
  }
});

test('crops keep the side lacing at 6 cm or more, with eyelets along it', () => {
  for (const cut of [{ body: { length: 'underbust' } }, { body: { length: 'underbust' }, hem: { shape: 'curve', backCm: 0, frontCm: -4 } }, { body: { length: 'crop' }, hem: { shape: 'curve', frontCm: -8, backCm: -8 } }]) {
    for (const { fit, m, tag } of FITS) {
      const d = draft(cut, fit, m);
      for (const body of ['left', 'right']) for (const c of sideCarriers(d, body)) {
        const L = plen(edgePts(c.p, c.side));
        assert.ok(L >= DESIGN.minLacingCm - 0.05, `${JSON.stringify(cut)} ${tag}: lacing ${L}`);
      }
      assert.ok(d.adjusters[0].positions >= 2, 'eyelets');
    }
  }
});

test('set emits capRootCirc and capHeightCm; its crown seam equals the armhole plus ease within 3 mm; the cap meets the join exactly', () => {
  for (const { fit, m, tag } of FITS) {
    const d = draft({ shoulder: { style: 'set' } }, fit, m), J = d.joins[0].circumferenceCm;
    const sh = d.shape3d.design.shoulder;
    assert.ok(typeof sh.capRootCirc === 'number' && sh.capRootCirc > 20, `${tag}: capRootCirc ${sh.capRootCirc}`);
    assert.ok(typeof sh.capHeightCm === 'number' && sh.capHeightCm > 3, `${tag}: capHeightCm ${sh.capHeightCm}`);
    const cap = d.pieces.find((p) => p.id.startsWith('cap-sleeve'));
    const crown = ['crown-back-lower', 'crown-back-upper', 'crown-front-upper', 'crown-front-lower'].reduce((a, e) => a + plen(edgePts(cap, e)), 0);
    const fr = piece(d, 'front'), bk = piece(d, 'back');
    const arm = ['armhole-upper', 'armhole-lower'].reduce((a, e) => a + plen(edgePts(fr, e)) + plen(edgePts(bk, e)), 0);
    assert.ok(Math.abs(crown - arm - DESIGN.set.crownEaseCm) < 0.3, `${tag}: crown ${crown} = armhole ${arm} + ${DESIGN.set.crownEaseCm}`);
    assert.ok(Math.abs(sh.capRootCirc - crown) < 0.11, `${tag}: capRootCirc is the drafted crown`);
    assert.ok(Math.abs(plen(edgePts(cap, 'join')) - J) < 0.01, `${tag}: cap hem = join`);
    assert.ok(cap.eyelets.length >= 4, `${tag}: the set cap's underarm seam is laced`);
  }
});

test('every shoulder with a sleeve join meets J exactly; armlets carry the join; sleeveless has none', () => {
  for (const { fit, m, tag } of FITS) {
    const J = joinCircumference('sleeve', draft({}, fit, m).band);
    for (const style of ['cap', 'set', 'flat']) {
      const d = draft({ shoulder: { style } }, fit, m);
      assert.equal(d.joins[0].count, 2, `${style} ${tag}`);
      const cap = d.pieces.find((p) => p.id.startsWith('cap-sleeve'));
      assert.ok(Math.abs(plen(edgePts(cap, 'join')) - J) < 0.01, `${style} ${tag}: join ${plen(edgePts(cap, 'join'))}`);
    }
    const none = draft({ shoulder: { style: 'none' } }, fit, m);
    assert.deepEqual(none.joins, [], `sleeveless ${tag}`);
    assert.ok(piece(none, 'front').edges.armhole && !none.pieces.some((p) => p.id.startsWith('cap')), `sleeveless ${tag}: one bagged armhole`);
    const arm = draft({ shoulder: { style: 'none', armlets: true } }, fit, m);
    assert.equal(arm.joins[0].count, 2);
    const band = piece(arm, 'armlet');
    assert.ok(Math.abs(plen(edgePts(band, 'join')) - J) < 0.01, `armlet ${tag}: zip edge ${plen(edgePts(band, 'join'))} = J ${J}`);
    assert.ok(piece(arm, 'armlet-strap') && piece(arm, 'armlet-tab'));
  }
});

test('one-shoulder bodices are drafted whole and cut 1, with no sleeve join on the bare side', () => {
  for (const side of ['left', 'right']) for (const { fit, m, tag } of FITS) {
    const d = draft({ body: { length: 'crop' }, asym: { side, strapless: true } }, fit, m), id = `${side} ${tag}`;
    assert.deepEqual(d.designPending, [], id);
    assert.equal(d.patternStatus, 'drafted', `${id}: ${JSON.stringify(d.conceptFeatures)}`);
    assert.equal(d.joins[0].count, 1, `${id}: one join`);
    const caps = d.pieces.filter((p) => p.id.startsWith('cap-sleeve'));
    assert.equal(caps.length, 1);
    assert.equal(caps[0].cut, SINGLE_CUT_TEXT);
    assert.equal(caps[0].copies, 1);
    for (const kind of ['front', 'back']) {
      const ps = d.pieces.filter((p) => p.id === kind || p.id.startsWith(`${kind}-`));
      for (const p of ps) { assert.ok(p.cutSingle, `${id} ${p.id}: cut 1`); assert.equal(p.cut, SINGLE_CUT_TEXT); }
      const bare = ps.find((p) => p.id === `${kind}-${side}`) || ps.find((p) => p.id === kind);
      const bareTop = bare.edges[`top-${side}`] ? `top-${side}` : 'top';
      assert.ok(bare.edges[bareTop], `${id} ${bare.id}: a diagonal top edge`);
      assert.ok(bare.guides.some((g) => g.kind === 'boning'), `${id} ${bare.id}: boning channel`);
    }
    const withArmlet = draft({ body: { length: 'crop' }, asym: { side, strapless: true }, shoulder: { armlets: true } }, fit, m);
    assert.equal(withArmlet.joins[0].count, 2, `${id}: the armlet adds the bare side's join`);
    assert.ok(piece(withArmlet, `armlet-${side}`).cutSingle);
  }
});

test('a diagonal hem drafts on unfolded cut-1 pieces: the named side is lower, each side matched, an underlay per side', () => {
  for (const { fit, m, tag } of FITS) {
    const d = draft({ asym: { side: 'left', hemCm: 12 } }, fit, m);
    assert.deepEqual(d.designPending, []);
    assert.ok(piece(d, 'front-left').cutSingle && piece(d, 'front-right').cutSingle && piece(d, 'back').cutSingle, tag);
    assert.ok(d.shape3d.lengthsCm.left > d.shape3d.lengthsCm.right + 11.5, `${tag}: ${JSON.stringify(d.shape3d.lengthsCm)}`);
    assert.ok(piece(d, 'underlay-left') && piece(d, 'underlay-right'));
    const f = estimateFabric(d, { fabricWidthCm: 140 });
    assert.ok(f.ok, f.reason);
    assert.match(layoutToSVG(d, f), /cut 1/);
  }
});

test('necks: depth, back depth, width and curve change the drafted neck; funnel and stand get a collar; keyhole opens above the zip', () => {
  const depth = (d) => d.shape3d.necklineDepthCm, width = (d) => d.shape3d.necklineWidthCm;
  for (const { fit, m, tag } of FITS) {
    assert.ok(depth(draft({ neck: { style: 'plunge' } }, fit, m)) > depth(draft({ neck: { style: 'v' } }, fit, m)) + 4, tag);
    assert.ok(depth(draft({ neck: { style: 'v', depthCm: 20 } }, fit, m)) > depth(draft({ neck: { style: 'v', depthCm: 10 } }, fit, m)) + 8, tag);
    assert.ok(width(draft({ neck: { style: 'boat' } }, fit, m)) > width(draft({ neck: { style: 'crew' } }, fit, m)) + 3, tag);
    // the curve bows the neck edge: towards the neck (convex) or away (concave)
    assert.ok(depth(draft({ neck: { style: 'square', curve: -1 } }, fit, m)) > depth(draft({ neck: { style: 'square', curve: 1 } }, fit, m)) + 1, `square curve ${tag}`);
    const midOf = (d) => { const e = edgePts(piece(d, 'front'), 'neck'); return e[Math.floor(e.length / 2)]; };
    for (const style of ['v', 'crew', 'sweetheart', 'boat']) assert.ok(dist(midOf(draft({ neck: { style, curve: 1 } }, fit, m)), midOf(draft({ neck: { style, curve: -1 } }, fit, m))) > 1, `${style} curve ${tag}`);
    assert.ok(draft({ neck: { style: 'crew', backDepthCm: 12 } }, fit, m).summary.backLengthCm < draft({ neck: { style: 'crew' } }, fit, m).summary.backLengthCm - 9, tag);
    for (const style of ['crew', 'square', 'boat', 'high', 'v', 'sweetheart', 'plunge', 'keyhole', 'funnel', 'stand']) {
      const d = draft({ neck: { style } }, fit, m);
      assert.ok(d.summary.necklineCm >= d.summary.neckCm + 1 - 1e-6, `${style} ${tag}: the neck passes over the head`);
    }
    for (const style of ['funnel', 'stand']) {
      const d = draft({ neck: { style, heightCm: 7 } }, fit, m), c = piece(d, 'collar');
      const half = plen(edgePts(piece(d, 'front'), 'neck')) + plen(edgePts(piece(d, 'back'), 'neck'));
      assert.ok(Math.abs(plen(edgePts(c, 'neck')) - half) < 0.05, `${style} ${tag}: collar neck edge ${plen(edgePts(c, 'neck'))} = neckline ${half}`);
      const top = plen(edgePts(c, 'top'));
      assert.ok(style === 'funnel' ? top > half : top <= half + 1e-6, `${style}: top edge ${top}`);
    }
    const k = draft({ neck: { style: 'keyhole' } }, fit, m);
    assert.ok(piece(k, 'front').edges.keyhole, `keyhole ${tag}`);
  }
});

test('fit and flare: looser fits and flare widen the hem; oversized drops the armhole', () => {
  const hem = (cut) => draft(cut).summary.hemCm;
  assert.ok(hem({ body: { fit: 'bodycon' } }) < hem({ body: { fit: 'fitted' } }));
  assert.ok(hem({ body: { fit: 'fitted' } }) < hem({ body: { fit: 'relaxed' } }));
  assert.ok(hem({ body: { fit: 'relaxed' } }) < hem({ body: { fit: 'oversized' } }));
  assert.ok(hem({ body: { flare: 1.4 } }) > hem({}) * 1.3);
  assert.ok(hem({ body: { length: 'crop', flare: 1.4 } }) > hem({ body: { length: 'crop' } }) * 1.25);
  assert.ok(hem({ body: { length: 'crop', flare: 0.8, fit: 'oversized' } }) < hem({ body: { length: 'crop', fit: 'oversized' } }) * 0.9);
  const ov = draft({ body: { fit: 'oversized' } }), fi = draft({});
  assert.ok(ov.summary.capCrownCm > fi.summary.capCrownCm, 'oversized: a bigger armhole');
});

test('back zip: the back is a cut pair with a CB zip, the front is cut on the fold', () => {
  const d = draft({ body: { closure: 'back-zip' } });
  assert.ok(piece(d, 'front').onFold && !piece(d, 'back').onFold && piece(d, 'back').copies === 2);
  assert.ok(piece(d, 'back').guides.some((g) => g.kind === 'zip'));
});

test('concept values draft the nearest base and stay labelled (never silent)', () => {
  for (const cut of [{ neck: { style: 'halter' } }, { neck: { style: 'strapless' } }, { shoulder: { style: 'standing' } }, { body: { closure: 'wrap' } }, { cutouts: [{ at: 'slash', sizeCm: 10 }] }, { body: { length: 'tunic' } }, { hem: { shape: 'handkerchief' } }]) {
    const d = draft(cut);
    assert.equal(d.patternStatus, 'concept', JSON.stringify(cut));
    assert.ok(d.conceptFeatures.length >= 1);
    assert.ok(d.notes.some((n) => /3D concept/.test(n)));
  }
  // a one-shoulder top has no neck: a neck asked for with it is listed, never passed off as drafted
  const os = draft({ asym: { side: 'right', strapless: true }, neck: { style: 'v' } });
  assert.equal(os.patternStatus, 'concept');
  assert.ok(os.conceptFeatures.some((f) => f.key === 'neck.style=v'));
  // a back past the hip is drafted, but stays a labelled concept (critique 10)
  const deep = draft({ hem: { shape: 'high-low', backCm: 45 } });
  assert.equal(deep.patternStatus, 'concept');
  assert.ok(deep.conceptFeatures.some((f) => /hem/.test(f.key)));
});

test('one-sided pieces use the shared cutting words; a designed outfit drafts with the sleeves', () => {
  assert.equal(SINGLE_CUT_TEXT, COMMON_SINGLE);
  const o = draftOutfit([{ kind: 'bodice', cut: { asym: { side: 'right', strapless: true } } }, { kind: 'sleeve', cut: { sleeve: { sides: 'left' } } }], { measurements: M, fit: { mode: 'band', band: 'B' } });
  assert.ok(o.ok, o.reason);
  assert.ok(o.joinsOk, JSON.stringify(o.joinChecks));
  assert.ok(o.fabric.ok);
});
