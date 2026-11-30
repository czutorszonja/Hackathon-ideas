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
