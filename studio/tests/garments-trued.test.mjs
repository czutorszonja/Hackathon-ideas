// Pattern-cutter checks across every module — run: node --test studio/tests/garments-trued.test.mjs
// Hems and zip edges trued square to the seams, dart caps, clean cut lines, grain that agrees
// with the cutting layout, labels clear of the lines, believable legs, split front darts,
// gentle turns below the zip, and plain fit wording.
import test from 'node:test';
import assert from 'node:assert/strict';
import { draftModule, KINDS, MODULES } from '../js/garments/index.js';
import { SHORTS_DEFAULTS, joinArc } from '../js/garments/shorts.js';
import { geom, SLEEVE_DEFAULTS } from '../js/garments/sleeve.js';
import { labelProblems } from '../js/garments/labels.js';
import { edgeLength, finishedEdgeLength } from '../js/garments/common.js';
import { FIT_BANDS, joinCircumference } from '../js/standard.js';
import { readFileSync } from 'node:fs';

const M = { bust: 92, waist: 72, hip: 98, height: 168, hipDepth: 21 };
const BODIES = [M, { bust: 130, waist: 112, hip: 140, height: 155, hipDepth: 20 }, { bust: 80, waist: 60, hip: 88, height: 185, hipDepth: 22 }];
const FITS = [{ mode: 'band', band: 'A' }, { mode: 'band', band: 'C' }, { mode: 'band', band: 'F' }, { mode: 'measure' }];
const fitName = (f) => (f.mode === 'band' ? `band ${f.band}` : 'made to measure');
function optionSets(kind) {
  let out = [{}];
  for (const [k, vals] of Object.entries(MODULES[kind].options)) out = out.flatMap((o) => vals.map((v) => ({ ...o, [k]: v })));
  return out;
}
const draft = (kind, fit, options, m = M) => {
  const r = draftModule(kind, { measurements: m, fit, options });
  assert.equal(r.ok, true, `${kind} ${fitName(fit)} ${JSON.stringify(options)}: ${r.reason}`);
  return r.draft;
};
/** Corners where one named edge meets another: [{from, to, deg}]. */
function corners(p) {
  const o = p.outline, n = o.length, tags = p.edgeTags || tagsFromEdges(p), out = [];
  for (let i = 0; i < n; i++) {
    const tp = tags[(i - 1 + n) % n], tn = tags[i];
    if (tp === tn) continue;
    const a = o[(i - 1 + n) % n], b = o[i], c = o[(i + 1) % n];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    out.push({ from: tp, to: tn, deg: (Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180) / Math.PI });
  }
  return out;
}
function tagsFromEdges(p) {
  const n = p.outline.length, t = new Array(n).fill(null);
  for (const [name, [a, b]] of Object.entries(p.edges)) { let i = a, g = 0; while (i !== b && g++ <= n) { t[i] = name; i = (i + 1) % n; } }
  return t;
}
const edgePts = (p, e) => { const [a, b] = p.edges[e], n = p.outline.length, out = []; let i = a; for (;;) { out.push(p.outline[i]); if (i === b) break; i = (i + 1) % n; } return out; };
/** Smallest radius of a polyline's three-point circles. */
function minRadius(pts) {
  let m = Infinity;
  for (let k = 1; k < pts.length - 1; k++) {
    const [A, B, C] = [pts[k - 1], pts[k], pts[k + 1]];
    const ab = Math.hypot(B[0] - A[0], B[1] - A[1]), bc = Math.hypot(C[0] - B[0], C[1] - B[1]), ca = Math.hypot(A[0] - C[0], A[1] - C[1]);
    const a2 = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]));
    if (a2 > 1e-9) m = Math.min(m, (ab * bc * ca) / (2 * a2));
  }
  return m;
}

test('trouser legs and the shorts base: every hem and zip edge is trued square (90° ± 2°) at both seams, lengths exact', () => {
  for (const height of [152, 168, 188]) for (const fit of FITS) {
    const m = { ...M, height };
    const sh = draft('shorts-base', fit, {}, m);
    const J = joinCircumference('trouser-leg', sh.band);
    for (const k of ['front', 'back']) {
      const p = sh.pieces.find((q) => q.id.endsWith('/' + k));
      for (const c of corners(p).filter((x) => x.from === 'join' || x.to === 'join')) assert.ok(Math.abs(c.deg - 90) <= 2, `shorts ${k} ${fitName(fit)} h${height} ${c.from}/${c.to} ${c.deg.toFixed(1)}°`);
    }
    assert.ok(Math.abs(sh.summary.legJoinMeasuredCm - J) < 0.01, `shorts leg opening ${sh.summary.legJoinMeasuredCm}`);
    for (const options of optionSets('trouser-leg')) {
      const d = draft('trouser-leg', fit, options, m), tag = `${JSON.stringify(options)} ${fitName(fit)} h${height}`;
      const [f, b] = ['front', 'back'].map((k) => d.pieces.find((q) => q.id === `trouser-leg/${k}`));
      for (const p of [f, b]) {
        for (const c of corners(p)) assert.ok(Math.abs(c.deg - 90) <= 2, `${tag} ${p.id} ${c.from}/${c.to} ${c.deg.toFixed(1)}°`);
      }
      // the zip edge keeps the standard's split exactly, and is the same arc as the shorts' leg opening
      const Fj = J * SHORTS_DEFAULTS.base.legFrontShare;
      assert.ok(Math.abs(edgeLength(f, 'join') - Fj) < 1e-3 && Math.abs(edgeLength(b, 'join') - (J - Fj)) < 1e-3, `${tag} zip edge`);
      assert.ok(Math.abs(d.summary.joinMeasuredCm - J) < 0.01);
      // the hem keeps its round measure (front + back, both legs' pieces)
      const hemE = options.shape === 'balloon' ? 'gather' : 'hem';
      const hem = 2 * (edgeLength(f, hemE) + edgeLength(b, hemE)) / 2;
      const want = options.shape === 'balloon' ? d.summary.gatheredEdgeCm : d.summary.hemCm;
      assert.ok(Math.abs(hem - want) < 0.05, `${tag} hem ${hem.toFixed(2)} vs ${want}`);
      // front and back seams still trued to the same length
      for (const e of ['side', 'inseam']) assert.ok(Math.abs(edgeLength(f, e) - edgeLength(b, e)) < 0.05, `${tag} ${e}`);
    }
  }
  // the arc itself: a shallow curve, square to seams sloping in at the zip angle, exactly its length
  const a = joinArc(37.26);
  assert.ok(Math.abs(geom.polyLen(a.pts) - 37.26) < 1e-9 && a.sag > 0.5 && a.sag < 2.5, `sag ${a.sag}`);
});

test('every sleeve and the puff: the underarm seam meets the top edge and the hem at 90° ± 2°, in every band', () => {
  for (const m of BODIES) for (const fit of FITS) for (const options of optionSets('sleeve')) {
    const d = draft('sleeve', fit, options, m);
    for (const p of d.pieces.filter((q) => q.edges['underarm-front'])) {
      for (const c of corners(p)) {
        if (!/underarm/.test(c.from + c.to)) continue;
        assert.ok(Math.abs(c.deg - 90) <= 2, `${JSON.stringify(options)} ${fitName(fit)} bust ${m.bust} ${p.id} ${c.from}/${c.to}: ${c.deg.toFixed(1)}°`);
      }
    }
  }
});

/** Point at arc length s along a polyline. */
function along(o, s) {
  let acc = 0;
  for (let i = 1; i < o.length; i++) {
    const d = Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]);
    if (acc + d >= s) { const t = (s - acc) / d; return [o[i - 1][0] + (o[i][0] - o[i - 1][0]) * t, o[i - 1][1] + (o[i][1] - o[i - 1][1]) * t]; }
    acc += d;
  }
  return o[o.length - 1];
}
const polyLength = (o) => o.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - o[i][0], q[1] - o[i][1]), 0);
/** Signed curvature of a polyline resampled every `step` cm. */
function curvatures(o, step = 0.5) {
  const H = polyLength(o), pts = [], k = [];
  for (let s = 0; s <= H + 1e-9; s += step) pts.push(along(o, s));
  for (let i = 1; i < pts.length - 1; i++) {
    const [A, B, C] = [pts[i - 1], pts[i], pts[i + 1]];
    const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    k.push((2 * cr) / (Math.hypot(B[0] - A[0], B[1] - A[1]) * Math.hypot(C[0] - B[0], C[1] - B[1]) * Math.hypot(A[0] - C[0], A[1] - C[1])));
  }
  return k;
}

test('bell and bishop hems are trued like a pattern cutter draws them: square to the seam over 2–3 cm, no hook, no wave', () => {
  const bodies = [...BODIES, { bust: 120, waist: 104, hip: 132, height: 152, hipDepth: 19 }, { bust: 130, waist: 100, hip: 120, height: 165, hipDepth: 21, upperArm: 24 }];
  for (const m of bodies) for (const fit of FITS) for (const shape of ['bell', 'bishop']) for (const length of ['elbow', 'wrist']) {
    const d = draft('sleeve', fit, { shape, length }, m), p = d.pieces.find((q) => q.id.endsWith('sleeve'));
    const tag = `${shape} ${length} ${fitName(fit)} bust ${m.bust} height ${m.height}`;
    const hem = edgePts(p, 'hem'), front = edgePts(p, 'underarm-front'), back = edgePts(p, 'underarm-back');
    // the two underarm seams are sewn together: the same length
    assert.ok(Math.abs(polyLength(front) - polyLength(back)) < 0.02, `${tag}: seams ${polyLength(front).toFixed(2)} / ${polyLength(back).toFixed(2)}`);
    // measured along the hem, not just its first step: the chord to 1, 2 and 3 cm along stays square to the seam
    for (const [h, seam] of [[hem, front.slice().reverse()], [hem.slice().reverse(), back]]) {
      const b = h[0], up = along(seam[0][0] === b[0] && seam[0][1] === b[1] ? seam : seam.slice().reverse(), 3), sd = [up[0] - b[0], up[1] - b[1]];
      for (const [c, tol] of [[1, 2], [2, 2], [3, 3]]) {
        const q = along(h, c), v = [q[0] - b[0], q[1] - b[1]];
        const deg = (Math.acos((v[0] * sd[0] + v[1] * sd[1]) / Math.hypot(...v) / Math.hypot(...sd)) * 180) / Math.PI;
        assert.ok(Math.abs(deg - 90) <= tol, `${tag}: hem ${c} cm from the seam is ${deg.toFixed(1)}° to it`);
      }
    }
    const k = curvatures(hem);
    // no hook: within 15 cm of either seam the hem bends no tighter than an 8 cm radius
    const near = [...k.slice(0, 30), ...k.slice(-30)];
    assert.ok(near.every((v) => Math.abs(v) <= 1 / 8), `${tag}: tightest bend near the seam ${(1 / Math.max(...near.map(Math.abs))).toFixed(1)} cm radius`);
    // no wave: a bell hem bends one way only (a bishop's blouse is a deliberate dip behind the elbow)
    if (shape === 'bell') {
      const signs = new Set(k.filter((v) => Math.abs(v) > 1 / 400).map(Math.sign));
      assert.equal(signs.size, 1, `${tag}: bell hem bends both ways`);
    }
  }
});

test('a seam that squares off below the zip turns no tighter than twice the seam allowance', () => {
  for (const m of BODIES) for (const fit of FITS) for (const options of optionSets('sleeve')) {
    const d = draft('sleeve', fit, options, m);
    const p = d.pieces.find((q) => q.id === 'sleeve');
    for (const e of ['underarm-front', 'underarm-back']) {
      const r = minRadius(edgePts(p, e));
      assert.ok(r >= 2 * 1.5 - 0.15, `${JSON.stringify(options)} ${fitName(fit)} bust ${m.bust} ${e}: ${r.toFixed(2)} cm radius`);
    }
  }
  assert.ok(SLEEVE_DEFAULTS.join.minTurnRadiusCm >= 3);
  // the cap sleeve's short underarm seam: an arc (or a gentle S) — never a hook, even for a big bust on a
  // slim arm or a cap much wider at the armhole than at the join
  for (const bust of [78, 86, 92, 110, 130, 136]) for (const upperArm of [undefined, 22, 30, 44]) for (const fit of [{ mode: 'measure' }, { mode: 'band', band: 'A' }, { mode: 'band', band: 'F' }]) {
    const mm = { bust, waist: bust - 20, height: 165, ...(upperArm ? { upperArm } : {}) };
    const r = draftModule('bodice', { measurements: mm, fit });
    if (!r.ok) continue;
    const cap = r.draft.pieces.find((q) => q.id === 'cap-sleeve');
    for (const e of ['underarm-front', 'underarm-back']) {
      const rad = minRadius(edgePts(cap, e));
      assert.ok(rad >= 0.9, `cap ${bust}/${upperArm} ${fitName(fit)} ${e}: ${rad.toFixed(2)} cm radius`);
    }
    for (const c of corners(cap).filter((x) => /underarm/.test(x.from + x.to))) assert.ok(Math.abs(c.deg - 90) <= 4, `cap ${bust}/${upperArm} ${fitName(fit)} ${c.from}/${c.to}: ${c.deg.toFixed(1)}°`);
  }
});

test('skirt-base and shorts waist darts carry dart caps: the waist is a smooth line with each dart closed', () => {
  const rot = (p, c, a) => { const s = Math.sin(a), k = Math.cos(a), dx = p[0] - c[0], dy = p[1] - c[1]; return [c[0] + dx * k - dy * s, c[1] + dx * s + dy * k]; };
  for (const kind of ['skirt-base', 'shorts-base']) for (const m of BODIES) for (const fit of FITS) {
    const d = draft(kind, fit, {}, m);
    for (const p of d.pieces.filter((q) => q.darts.length)) {
      const o = p.outline, n = o.length;
      for (const dt of p.darts) {
        const tag = `${kind} ${fitName(fit)} hip ${m.hip} ${p.id}`;
        assert.ok(dt.cap, `${tag}: no dart cap`);
        const [L, R] = dt.legs, A = dt.apex, C = dt.cap;
        // the cap stands on the dart's centre line, a few mm from the line between the legs
        const Mid = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2], u = [Mid[0] - A[0], Mid[1] - A[1]];
        const off = (u[0] * (C[1] - A[1]) - u[1] * (C[0] - A[0])) / Math.hypot(...u);
        assert.ok(Math.abs(off) < 0.02, `${tag}: cap off the centre line by ${off}`);
        const h = Math.hypot(C[0] - Mid[0], C[1] - Mid[1]);
        assert.ok(h < 0.5 * dt.intakeCm, `${tag}: cap ${h.toFixed(3)} cm high`);
        // (on a waist that slopes more steeply than the dart's half-angle the cap is shallow, even a slight dip)
        // closed (pressed towards the centre): the waist runs on across the dart without a corner
        const iL = o.findIndex((q) => Math.hypot(q[0] - L[0], q[1] - L[1]) < 1e-3), iR = o.findIndex((q) => Math.hypot(q[0] - R[0], q[1] - R[1]) < 1e-3);
        assert.ok(iL >= 0 && iR >= 0, tag);
        const ang = Math.atan2(L[1] - A[1], L[0] - A[0]) - Math.atan2(R[1] - A[1], R[0] - A[0]);
        // the segments either side of the closed dart: no corner where the legs meet (a waist drawn smooth
        // only with the dart open would turn there by the whole dart angle)
        const step = iL > iR ? 1 : -1;
        const before = o[(iL + step + n) % n], after = rot(o[(iR - step + n) % n], A, ang);
        const d1 = Math.atan2(L[1] - before[1], L[0] - before[0]), d2 = Math.atan2(after[1] - L[1], after[0] - L[0]);
        let turn = Math.abs(d2 - d1) * 180 / Math.PI; if (turn > 180) turn = 360 - turn;
        assert.ok(turn < 2.5, `${tag}: the closed waist turns ${turn.toFixed(1)}° at the dart`);
      }
      // the finished waist (darts closed) is still what the summary says
    }
    assert.ok(Math.abs(2 * (finishedEdgeLength(d.pieces[0], 'waist') + finishedEdgeLength(d.pieces[1], 'waist')) - d.summary.waistCm) < 0.02, `${kind} ${fitName(fit)} waist`);
  }
});

test('no cut line or stitching line crosses itself (every kind, option, band A–F and made to measure, varied bodies)', () => {
  const fits = [...FIT_BANDS.map((b) => ({ mode: 'band', band: b.id })), { mode: 'measure' }];
  for (const m of BODIES) for (const kind of KINDS) for (const options of optionSets(kind)) for (const fit of fits) {
    const r = draftModule(kind, { measurements: m, fit, options });
    if (!r.ok) continue;
    for (const p of r.draft.pieces) {
      assert.equal(geom.selfCrossings(p.cutLine), 0, `${kind} ${JSON.stringify(options)} ${fitName(fit)} hip ${m.hip} ${p.id}: the cut line loops`);
      assert.equal(geom.selfCrossings(p.outline), 0, `${kind} ${p.id}: the stitching line loops`);
    }
  }
});

test('every printed grainline agrees with the cutting layout: down the page, bands drawn lengthwise', () => {
  for (const kind of KINDS) for (const options of optionSets(kind)) for (const fit of [FITS[0], FITS[2], FITS[3]]) {
    for (const p of draft(kind, fit, options).pieces) {
      const g = p.grainline;
      assert.ok(Math.abs(g.from[0] - g.to[0]) < 1e-6 && Math.abs(g.to[1] - g.from[1]) > 1.5, `${kind} ${p.id} grainline across the layout`);
      if (/cuff|hem-band|\/band|waistband/.test(p.id)) assert.ok(p.bbox.height > p.bbox.width, `${p.id} drawn lengthwise`);
    }
  }
});

test('labels stay inside the stitching line and clear of the grainline, the guides and each other', () => {
  for (const m of BODIES) for (const kind of KINDS) for (const options of optionSets(kind)) for (const fit of FITS) {
    const r = draftModule(kind, { measurements: m, fit, options });
    if (!r.ok) continue;
    for (const p of r.draft.pieces) {
      const probs = labelProblems(p);
      assert.equal(probs.length, 0, `${kind} ${JSON.stringify(options)} ${fitName(fit)} hip ${m.hip} ${p.id}: ${probs.map((x) => `"${p.labels[x.i].text}" ${x.why}`).join('; ')}`);
    }
  }
});

test('legs are believable: straight is a straight leg, flares open from a fitted knee, no shape pinches at the knee', () => {
  const G = SHORTS_DEFAULTS.leg;
  for (const fit of FITS) for (const height of [152, 168, 188]) {
    const m = { ...M, height };
    const st = draft('trouser-leg', fit, { length: 'ankle', shape: 'straight' }, m).summary;
    const J = st.joinCm;
    // a straight trouser: the knee about 0.6 × the join + 4 cm (A 45, C 53, F 63), the hem 2 cm narrower
    assert.ok(Math.abs(st.kneeCm - (0.6 * J + 4)) < 0.01 && st.kneeCm < 0.7 * J, `straight knee ${st.kneeCm} for join ${J}`);
    const fl = draft('trouser-leg', fit, { length: 'ankle', shape: 'flared' }, m).summary;
    assert.ok(fl.kneeCm >= st.kneeCm && fl.hemCm > fl.kneeCm + 15, `flare ${fl.kneeCm} -> ${fl.hemCm}`);
    for (const shape of ['straight', 'wide', 'flared']) {
      const d = draft('trouser-leg', fit, { length: 'ankle', shape }, m);
      for (const p of d.pieces.slice(0, 2)) {
        // the knee corner is a long curve: no tighter than 12 cm radius anywhere below the zip blend
        const side = edgePts(p, 'side'), y0 = Math.min(...side.map((q) => q[1]));
        const r = minRadius(side.filter((q) => q[1] > y0 + G.topBlendCm));
        assert.ok(r > 12, `${shape} ${fitName(fit)} h${height} ${p.id}: the side seam turns at ${r.toFixed(1)} cm radius`);
      }
    }
  }
  // the knee balloon's band lets the knee bend: about the knee + 7 cm
  for (const fit of FITS.slice(0, 3)) {
    const b = draft('trouser-leg', fit, { length: 'knee', shape: 'balloon' });
    assert.ok(b.summary.bandCm >= G.balloon.kneeBand(b.summary.joinCm) - 1e-9, `knee band ${b.summary.bandCm}`);
  }
});

test('a wide front waist dart is split in two, each pointing at the bust point, the waist unchanged', () => {
  for (const fit of FITS) {
    const d = draft('bodice', fit, { neckline: 'square' });
    const f = d.pieces.find((p) => p.id === 'front');
    assert.equal(f.darts.length, 2, fitName(fit));
    for (const dt of f.darts) {
      const ang = (2 * Math.asin(dt.intakeCm / 2 / dt.lengthCm) * 180) / Math.PI;
      assert.ok(dt.intakeCm < 5.5 && ang < 22, `${fitName(fit)}: a ${dt.intakeCm.toFixed(1)} cm, ${ang.toFixed(0)}° dart`);
      assert.ok(dt.cap, 'trued with a cap');
    }
    assert.ok(d.summary.frontDartsCm.length === 2 && Math.abs(d.summary.frontDartCm - d.summary.frontDartsCm[0] - d.summary.frontDartsCm[1]) < 0.15);
    assert.ok(d.notes.some((n) => /split into two darts/.test(n)));
  }
});

test('the front dart is split on the dart as cut: a short torso\'s steep dart is split too, and no single dart is wider than 7 cm or steeper than 28°', () => {
  for (const height of [150, 152, 160, 168, 188]) for (const bust of [80, 104, 120, 135]) for (const fit of FITS) {
    const r = draftModule('bodice', { measurements: { bust, waist: bust - 20, hip: bust + 6, height }, fit, options: { neckline: 'square' } });
    if (!r.ok) continue;
    for (const dt of r.draft.pieces.find((p) => p.id === 'front').darts) {
      const ang = (2 * Math.asin(dt.intakeCm / 2 / dt.lengthCm) * 180) / Math.PI;
      assert.ok(dt.intakeCm <= 7 && ang <= 28, `${height}/${bust} ${fitName(fit)}: a ${dt.intakeCm.toFixed(1)} cm, ${ang.toFixed(0)}° dart`);
    }
  }
  // the reviewer's case: 152 cm, bust 120, band F (one 7.2 cm, 38° dart before)
  const f = draft('bodice', { mode: 'band', band: 'F' }, { neckline: 'square' }, { bust: 120, waist: 104, hip: 132, height: 152, hipDepth: 19 }).pieces.find((p) => p.id === 'front');
  assert.equal(f.darts.length, 2);
});

test('no stitching line turns back on itself in a spike (side vent laps included), for mixed and edge bodies too', () => {
  const bodies = [M, { bust: 84, waist: 66, hip: 118, height: 160, hipDepth: 20 }, { bust: 140, waist: 125, hip: 140, height: 150, hipDepth: 18 }, { bust: 120, waist: 104, hip: 132, height: 152, hipDepth: 19 }];
  for (const m of bodies) for (const kind of ['skirt-base', 'shorts-base']) for (const fit of FITS) {
    const r = draftModule(kind, { measurements: m, fit });
    if (!r.ok) continue;
    for (const p of r.draft.pieces) {
      const o = p.outline, n = o.length;
      for (let i = 0; i < n; i++) {
        const a = o[(i - 1 + n) % n], b = o[i], c = o[(i + 1) % n];
        const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
        const deg = (Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)))) * 180) / Math.PI;
        assert.ok(deg > 45, `${kind} ${fitName(fit)} waist ${m.waist} hip ${m.hip} ${p.id} point ${i}: ${deg.toFixed(1)}° spike`);
      }
    }
  }
});

test('above a band, the advice names a band that really fits (or says made to measure), never just the next one', () => {
  const tight = (m, band = 'A') => draft('skirt-base', { mode: 'band', band }, {}, { height: 160, hipDepth: 20, bust: 84, ...m }).warnings.filter((w) => /above the top of band/.test(w));
  // hip 118 with a small waist: band B tops out at 104 cm, D is the first that is not tight, and it is loose on the waist
  const [w] = tight({ waist: 66, hip: 118 });
  assert.doesNotMatch(w, /Band B would fit/);
  assert.match(w, /Band D is the smallest band that is not tight, but it would be loose on your waist, so made to measure fits better/);
  // a body just over band A in both: band B fits both
  for (const x of tight({ waist: 70, hip: 100 })) assert.match(x, /Band B would fit\./);
  // over band F: no band, said plainly
  for (const x of tight({ waist: 120, hip: 150 }, 'F')) assert.match(x, /No band goes up to your (waist|hip); band F stops at/);
});

test('words on a bent guide sit on the guide (the front bust line runs through the bust point)', async () => {
  const { guideLabelPlace } = await import('../js/garments/labels.js');
  const d = draft('bodice', { mode: 'band', band: 'F' }, { neckline: 'square' }, { bust: 120, waist: 104, hip: 132, height: 152, hipDepth: 19 });
  const g = d.pieces.find((p) => p.id === 'front').guides.find((q) => q.kind === 'bust');
  assert.ok(g.points.length >= 3, 'the front bust line bends at the bust point');
  const { at } = guideLabelPlace(g.points);
  // the words' anchor is on the polyline itself
  const onLine = g.points.slice(1).some((b, i) => {
    const a = g.points[i], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(at[0] - a[0] - t * dx, at[1] - a[1] - t * dy) < 1e-6;
  });
  assert.ok(onLine, `bust line words at ${at}`);
});

// The designed cuts (review: the trued checks covered only the Standard options). One fit per band and
// made to measure, over every D-status fixture in fixtures/design/ready-*.json. What is checked here
// holds today; the designed sleeve's underarm corners and a shaped skirt hem's side corners are not yet
// trued square (up to about 10° and 45° off): those are listed as open work, not tested.
test('designed cuts: trouser legs, skirt-length joins and sleeve cuffs are trued square at every corner', () => {
  const fits = [{ mode: 'band', band: 'A' }, { mode: 'band', band: 'C' }, { mode: 'band', band: 'F' }, { mode: 'measure' }];
  const checks = {
    'trouser-leg': () => true,
    'skirt-length': (c) => /^(centre|join|side|seam)$/.test(c.from) && /^(centre|join|side|seam)$/.test(c.to),
    sleeve: (c, p) => /cuff|thumb-loop|join-band/.test(p.id),
  };
  let n = 0;
  for (const kind of Object.keys(checks)) {
    const cases = JSON.parse(readFileSync(new URL(`./fixtures/design/ready-${kind}.json`, import.meta.url), 'utf8')).filter((c) => c.status === 'D');
    assert.ok(cases.length > 0, kind);
    for (const c of cases) {
      const piece = c.design.pieces.find((p) => p.kind === kind);
      for (const fit of fits) {
        const r = draftModule(kind, { measurements: M, fit, cut: piece.cut || {}, drape: piece.drape });
        assert.equal(r.ok, true, `${c.id} ${fitName(fit)}: ${r.reason}`);
        for (const p of r.draft.pieces.filter((q) => q.edges)) {
          for (const k of corners(p).filter((x) => checks[kind](x, p))) {
            n += 1;
            assert.ok(Math.abs(k.deg - 90) <= 2, `${c.id} ${fitName(fit)} ${p.id} ${k.from}/${k.to}: ${k.deg.toFixed(1)}°`);
          }
        }
      }
    }
  }
  assert.ok(n > 500, `${n} corners checked`);
});
