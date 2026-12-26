// Translates a SZUGAR piece (kind + cut, design spec v2 field names) into inputs for the
// pattern-making engine (Pattern Making Skill, A. Delmas, MIT), which runs in the browser
// under Pyodide (pattern-worker.js):
//   - bodices become whole-garment specs (`pattern.py garment`);
//   - sleeves and skirt lengths, SZUGAR's zip-on extensions, become piece recipes (`pattern.py piece`);
//   - tiered skirt lengths use the engine's tier recipe (a band carrying gathered tiers, ease stated per seam).
// Each translated piece reports how it is drafted: "engine-drafted" (the studio's own pattern cannot draft
// a feature yet; the engine does, from the visitor's measurements) or "studio-drafted, engine-checked"
// (the studio drafts it; the engine drafts the equivalent single-layer piece and checks its seams).
// Pure module: no DOM, no network.
import { FIT_BANDS, JOINS, DERIVED, bandFor, madeToMeasureGirths } from './standard.js';
import { resolveCut, design3d, pieceStatus, SLEEVE_SHAPES } from './design-spec.js';

const r1 = (x) => Math.round(x * 10) / 10;

export const ENGINE_LABEL = 'Single-layer made-to-measure draft from the pattern-making engine: cut it twice for the two faces; the SZUGAR zip join, lacing and tabs are not included. Make a toile first.';

/** Plain reasons the engine path refuses with (the agent repeats them to the visitor). */
export const REASONS = Object.freeze({
  measurements: 'Enter your measurements first',
  studioOnly: 'This piece is fully drafted by the studio; download it in Patterns',
  unsupported: 'The engine cannot draft halter, strapless, one-shoulder or asymmetric hems yet',
  hemShape: 'The engine drafts level hems only; this piece\'s shaped hem is a 3D concept or in the studio\'s own pattern',
  wrap: 'The engine cannot draft wraps yet; the wrap is in the studio\'s own pattern or shown as a 3D concept',
  circle: 'The engine path does not draft circle skirts; the studio\'s own pattern covers them',
  declined: 'You chose not to download the pattern engine',
});

const REQUIRED = ['bust', 'waist', 'hip', 'hipDepth', 'height'];

/**
 * The body a pattern is drafted at.
 *  fit {mode:'measure'} (the default): the visitor's girths + half the adjust range (the Fit Standard's made to measure);
 *  fit {mode:'band', band:'auto'|'A'..'F'}: the top of the band.
 * Joins always use a band's join circumference, so drafted pieces still zip onto the Standard's joins.
 */
export function draftBody(m, fit = { mode: 'measure' }) {
  const full = { ...m };
  const auto = bandFor(m);
  const bandId = fit.mode === 'band' && fit.band && fit.band !== 'auto' ? fit.band : auto.ok ? auto.band : 'F';
  const band = FIT_BANDS.find((x) => x.id === bandId) || FIT_BANDS[FIT_BANDS.length - 1];
  if (fit.mode === 'band') return { ...full, bust: band.bust[1], waist: band.waist[1], hip: band.hip[1], band, label: `band ${band.id}` };
  return { ...full, ...madeToMeasureGirths(m), band, label: 'made to measure' };
}

/** Studio measurement names -> the engine's measurement names (cm). */
export function engineMeasurements(body) {
  const o = { body: 'women', bust: body.bust, waist: body.waist, hip: body.hip };
  if (body.backLength) o.back_length = body.backLength; else if (body.height) o.back_length = r1(DERIVED.backLength(body));
  if (body.hipDepth) o.hip_depth = body.hipDepth;
  if (body.armLength) o.arm_length = body.armLength; else if (body.height) o.arm_length = r1(DERIVED.armLength(body));
  return o;
}

/** body.fit -> the engine's ease (full round), shaping and side ease (per quarter). */
export const FIT_TO_ENGINE = Object.freeze({
  bodycon: Object.freeze({ ease: 2, shaping: 'princess', side_ease: 0 }),
  fitted: Object.freeze({ ease: 6, shaping: 'princess', side_ease: 0.5 }),
  relaxed: Object.freeze({ ease: 14, shaping: 'boxy', side_ease: 2 }),
  oversized: Object.freeze({ ease: 20, shaping: 'boxy', side_ease: 4, extend: 6, arm_drop: 5 }),
});

function bodiceBelowWaist(length, mm, body) {
  switch (length) {
    case 'crop': return -6;
    case 'underbust': return r1(-0.28 * mm.back_length);
    case 'hip': return mm.hip_depth ?? 20;
    case 'tunic': return (mm.hip_depth ?? 20) + 12;
    case 'mini': return 30;
    default: return 0;
  }
}

/**
 * Bodice (a base) -> whole-garment spec. `cut` uses the design spec's names (it is resolved here).
 * `sleeve` is an engine sleeve object, or null for SZUGAR's cap bodice (the sleeve zips on below).
 * Returns {spec, gaps, refused?}; gaps lists what the engine draft leaves out.
 */
export function bodiceToGarmentSpec(m, fit, cut = {}, sleeve = null) {
  const c = resolveCut('bodice', cut);
  const body = draftBody(m, fit), mm = engineMeasurements(body), e = FIT_TO_ENGINE[c.body.fit] || FIT_TO_ENGINE.fitted, gaps = [];
  const spec = {
    title: `SZUGAR bodice, ${body.label}, ${c.body.fit}`,
    measurements: { ...mm, ease: { bust: e.ease } },
    shaping: c.body.lines !== 'none' ? 'princess' : e.shaping,
    fit: { side_ease: e.side_ease, arm_drop: e.arm_drop ?? 1.5 },
    length: { below_waist: bodiceBelowWaist(c.body.length, mm, body) },
    front: { extension: c.body.closure === 'wrap' && c.wrap ? c.wrap.overlapCm : 0 },
    collar: { type: 'none' },
    sleeve: sleeve || { type: 'none' },
  };
  if (spec.shaping === 'princess' && spec.length.below_waist < 0) { // the engine's princess panels cross themselves above the waist
    gaps.push(`princess lines are drafted to the waist; cut the panels ${-spec.length.below_waist} cm shorter, at the crop line`);
    spec.length.below_waist = 0;
  }
  if (e.extend) spec.shoulder = { extend: e.extend };
  if (c.shoulder.style === 'sharp') spec.shoulder = { extend: 2, pad: 1.5 };
  if (c.shoulder.style === 'standing') { spec.shoulder = { extend: 1, pad: 2 }; gaps.push('standing shoulder: drafted as a padded, extended shoulder; the raised ridge is shaped in the toile'); }
  if (c.shoulder.style === 'pleated') gaps.push('pleated shoulder: the pleats at the sleeve join are not in the engine draft');
  const ns = c.neck.style;
  if (ns === 'funnel') spec.collar = { type: 'funnel', h_cb: r1(c.neck.heightCm + 2), h_cf: r1(c.neck.heightCm + 1), funnel: 4 };
  if (ns === 'high' || ns === 'stand') spec.collar = { type: 'stand', h_cb: Math.max(5, r1(c.neck.heightCm + 1)), h_cf: Math.max(4.5, r1(c.neck.heightCm + 0.5)) }; // stands under ~5 cm trip the engine's 4 cm narrow-passage check
  if (ns === 'v' || ns === 'plunge') spec.fit.neck_drop = c.neck.depthCm;
  if (ns === 'boat') spec.fit.neck_widen = 6;
  if (['square', 'sweetheart', 'keyhole'].includes(ns)) gaps.push(`${ns} neck: the engine draws a round neck; trace the ${ns} line from the studio pattern`);
  if (spec.collar.type !== 'none' && !spec.front.extension) { // the engine sews collars to a centre-front opening; 0 asserts
    spec.front.extension = 1.5; gaps.push('the collar needs a centre-front opening in the engine: 1.5 cm extension, closed with the zip or snaps');
  }
  if (c.body.closure === 'wrap') gaps.push('wrap front: drafted as a front extension of the overlap; the surplice line is a 3D concept');
  if (c.body.flare > 1.05) gaps.push('hem flare on a bodice: spread the side seams at the hem as in the studio pattern');
  if (c.cutouts.length) gaps.push('cut-outs are a 3D concept and are not drafted');
  gaps.push('SZUGAR side-lacing adjuster and 10 cm sleeve-join zip: added as pieces (eyelet strip, underlay) from the studio pattern');
  return { spec, gaps };
}

/** Distances along the arm (cm below the sleeve join) and ring circumferences for a sleeve cut. */
export function sleeveRings(cut, body, J) {
  const c = resolveCut('sleeve', cut);
  const arm = body.armLength || r1(DERIVED.armLength(body));
  const dElbow = r1(0.56 * arm - 10), dWrist = r1(arm - 10);
  const sh = c.sleeve.profile === 'custom' ? c.sleeve.shape : { ...SLEEVE_SHAPES[c.sleeve.profile], ...(c.sleeve.shape || {}) };
  const ring = (d, k) => ({ d, circ: r1(J * k) });
  let rings;
  switch (c.sleeve.length) {
    case 'elbow': rings = [ring(0, 1), ring(dElbow, sh.hem)]; break;
    case 'three-quarter': rings = [ring(0, 1), ring(dElbow, sh.elbow), ring(r1((dElbow + dWrist) / 2), sh.hem)]; break;
    case 'hand': rings = [ring(0, 1), ring(dElbow, sh.elbow), ring(r1(dWrist - 4), sh.wrist), ring(r1(dWrist + 6), sh.hem)]; break;
    default: rings = [ring(0, 1), ring(dElbow, sh.elbow), ring(r1(dWrist - 4), sh.wrist), ring(dWrist, sh.hem)];
  }
  return rings;
}

/**
 * Sleeve extension (zips on 10 cm below the shoulder point) from a ring profile:
 * rings [{d: cm below the join, circ: full round cm}]. One flat piece, underarm seam left edge to right edge,
 * segment by segment (each pair is equal by symmetry, so the engine's 1 mm rule holds).
 */
export function sleeveToRecipe(m, fit, rings) {
  const body = draftBody(m, fit);
  const join = JOINS.sleeve.circumferenceForBand(body.band);
  const rs = rings.map((r, i) => (i === 0 ? { ...r, circ: join } : r)); // the top must match the zip join
  const L = rs.map((r, i) => ({ name: `L${i}`, p: [r1(-r.circ / 2), r.d] }));
  const R = rs.map((r, i) => ({ name: `R${i}`, p: [r1(r.circ / 2), r.d] }));
  const outline = [...R, ...L.slice().reverse()];
  const seams = [];
  for (let i = 0; i < rs.length - 1; i++) seams.push(['Sleeve', `R${i}`, `R${i + 1}`, 'Sleeve', `L${i}`, `L${i + 1}`]);
  const hemIdx = R.length - 1;
  return {
    title: `SZUGAR sleeve extension, ${body.label}, join ${join} cm`,
    size: body.label,
    pieces: [{ name: 'Sleeve', cut: '2x (pair), 2 fabrics: face 1 + face 2', allowance: 1, allowances: { [hemIdx]: 2 },
      outline, notches: [{ edge: outline.length - 1, t: 0.5 }], grain: [[0, 2], [0, rs.at(-1).d - 2]] }],
    seams,
  };
}

function joinStrip(q) {
  return { name: 'Join strip', cut: '2x on fold (zip tape carrier)', allowance: 1, fold: [3],
    outline: [{ name: 'cf_top', p: [0, 0] }, { name: 'side_top', p: [q, 0] }, { name: 'side_low', p: [q, 4] }, { name: 'cf_low', p: [0, 4] }] };
}

/**
 * Skirt-length extension: a half panel on the fold from the join (30 cm below the waist) down to the hem,
 * optional pleats or gathers at the join (ratio, stated as ease). `kneeCirc` adds a knee point (pencil, trumpet).
 */
export function skirtLengthToRecipe(m, fit, { lengthCm, hemCirc, pleatRatio = 1, kneeCirc = null, kneeCm = null, why = null }) {
  const body = draftBody(m, fit);
  const join = JOINS['skirt-length'].circumferenceForBand(body.band);
  const q = r1(join / 4), top = r1((join / 4) * pleatRatio), hem = r1(Math.max(hemCirc / 4, kneeCirc ? 0 : top));
  const outline = [{ name: 'cf_top', p: [0, 0] }, { name: 'side_top', p: [top, 0] }];
  if (kneeCirc) outline.push({ name: 'side_knee', p: [r1(kneeCirc / 4), kneeCm] });
  outline.push({ name: 'side_hem', p: [hem, lengthCm] }, { name: 'cf_hem', p: [0, lengthCm] });
  const hemEdge = outline.length - 2, foldEdge = outline.length - 1;
  return {
    title: `SZUGAR skirt length, ${body.label}, join ${join} cm`,
    size: body.label,
    pieces: [
      joinStrip(q),
      { name: 'Panel', cut: '2x on fold (front, back), 2 fabrics', allowance: 1, allowances: { [hemEdge]: 2 }, fold: [foldEdge],
        outline, grain: [[top / 3, 3], [top / 3, lengthCm - 3]] },
    ],
    seams: [['Panel', 'cf_top', 'side_top', 'Join strip', 'cf_low', 'side_low',
      ...(pleatRatio > 1 ? [{ ease: r1(pleatRatio - 1), why: why || `knife pleats at the join, ${pleatRatio}:1` }] : [])]],
  };
}

/**
 * The engine's tier recipe for a tiered skirt length: a plain band at the join, then `count` tiers, each
 * gathered onto the one above at `ruffle`:1 (stated as ease, so the 1 mm seam rule holds), on the fold.
 */
export function tieredSkirtToRecipe(m, fit, { lengthCm, count = 3, ruffle = 1.4 }) {
  const body = draftBody(m, fit);
  const join = JOINS['skirt-length'].circumferenceForBand(body.band);
  const q = r1(join / 4);
  const bandH = Math.min(12, r1(lengthCm * 0.2));
  const tierH = r1((lengthCm - bandH) / count);
  const pieces = [joinStrip(q), { name: 'Band', cut: '2x on fold (front, back), 2 fabrics', allowance: 1, fold: [3],
    outline: [{ name: 'cf_top', p: [0, 0] }, { name: 'side_top', p: [q, 0] }, { name: 'side_low', p: [q, bandH] }, { name: 'cf_low', p: [0, bandH] }],
    grain: [[q / 3, 1], [q / 3, Math.max(2, bandH - 1)]] }];
  const seams = [['Band', 'cf_top', 'side_top', 'Join strip', 'cf_low', 'side_low']];
  let above = { piece: 'Band', a: 'cf_low', b: 'side_low', w: q };
  for (let i = 1; i <= count; i++) {
    const w = r1(above.w * ruffle);
    const name = `Tier ${i}`;
    const last = i === count;
    pieces.push({ name, cut: '2x on fold (front, back), 2 fabrics', allowance: 1, ...(last ? { allowances: { 2: 2 } } : {}), fold: [3],
      outline: [{ name: 'cf_top', p: [0, 0] }, { name: 'side_top', p: [w, 0] }, { name: 'side_low', p: [w, tierH] }, { name: 'cf_low', p: [0, tierH] }],
      grain: [[w / 3, 2], [w / 3, tierH - 2]] });
    seams.push([name, 'cf_top', 'side_top', above.piece, above.a, above.b, { ease: r1(w / above.w - 1), why: `gathered tier, ratio ${ruffle}` }]);
    above = { piece: name, a: 'cf_low', b: 'side_low', w };
  }
  return { title: `SZUGAR tiered skirt length, ${body.label}, join ${join} cm, ${count} tiers`, size: body.label, pieces, seams };
}

/** Length of a skirt-length extension from its join (30 cm below the waist) to the hem, from the wearer's height. */
export function skirtLengthCm(cut, body) {
  const c = resolveCut('skirt-length', cut);
  const h = body.height || 168;
  const waistH = 0.62 * h;
  const level = { knee: 0.28 * h, midi: 0.17 * h, maxi: 0.048 * h, floor: 0.048 * h }[c.skirt.length];
  return Math.round(waistH - level - 30 + c.skirt.extraCm + (c.skirt.length === 'floor' ? 6 : 0));
}

function hasAsymOrShapedHem(c) {
  if (c.asym && c.asym.side !== 'none' && (c.asym.strapless || c.asym.hemCm || c.asym.neckDropCm)) return 'unsupported';
  if (c.hem && c.hem.shape !== 'level') return 'hemShape';
  return null;
}

/**
 * One piece -> engine jobs.
 * ctx: {measurements, fit: {mode:'measure'}|{mode:'band', band}, check: true to translate a fully studio-drafted piece too}.
 * Returns {ok:true, kind, method, engineFeatures, jobs:[{name, cmd, input}], gaps, label} or {ok:false, kind, reason}.
 */
export function translatePiece(kind, cut, ctx = {}) {
  const m = ctx.measurements || {};
  const fit = ctx.fit || { mode: 'measure' };
  if (REQUIRED.some((k) => typeof m[k] !== 'number' || !(m[k] > 0))) return { ok: false, kind, reason: REASONS.measurements };
  const st = pieceStatus(kind, cut || {}, { measurements: m });
  const engineFeatures = st.engine.map((f) => f.label);
  const method = engineFeatures.length ? 'engine-drafted' : 'studio-drafted, engine-checked';
  const no = (key) => ({ ok: false, kind, reason: REASONS[key] });
  const body = draftBody(m, fit);
  const base = { ok: true, kind, method, engineFeatures, label: ENGINE_LABEL };
  switch (kind) {
    case 'bodice': {
      const c = resolveCut('bodice', cut);
      if (['halter', 'strapless'].includes(c.neck.style)) return no('unsupported');
      const bad = hasAsymOrShapedHem(c);
      if (bad) return no(bad);
      const { spec, gaps } = bodiceToGarmentSpec(m, fit, cut, null);
      return { ...base, jobs: [{ name: 'bodice', cmd: 'garment', input: spec }], gaps };
    }
    case 'sleeve': {
      const c = resolveCut('sleeve', cut);
      const J = JOINS.sleeve.circumferenceForBand(body.band);
      const rings = sleeveRings(c, body, J);
      const gaps = [];
      if (rings.at(-1).circ < 23 && c.sleeve.length !== 'elbow') gaps.push('the hand opening is under 23 cm: add the 10 cm wrist split with snaps from the studio pattern');
      if (c.sleeve.cuff.type !== 'none') gaps.push(`${c.sleeve.cuff.type === 'band' ? 'cuff band' : 'flared cuff'}: cut from the studio pattern`);
      if (c.sleeve.sides !== 'both') gaps.push(`one sleeve (${c.sleeve.sides}): cut the pair's ${c.sleeve.sides} piece only`);
      if (c.sleeve.length === 'hand') gaps.push('thumb loop: a 1 cm rouleau at the hem, not drafted');
      return { ...base, jobs: [{ name: 'sleeve', cmd: 'piece', input: sleeveToRecipe(m, fit, rings) }], gaps };
    }
    case 'skirt-length': {
      const c = resolveCut('skirt-length', cut);
      if (c.wrap) return no('wrap');
      const bad = hasAsymOrShapedHem(c);
      if (bad) return no(bad);
      if (c.skirt.silhouette === 'circle') return no('circle');
      const lengthCm = skirtLengthCm(c, body);
      const gaps = [];
      if (c.slits.length) gaps.push('slits: mark them from the studio pattern');
      if (c.skirt.silhouette === 'tiered') {
        return { ...base, jobs: [{ name: 'skirt-length', cmd: 'piece', input: tieredSkirtToRecipe(m, fit, { lengthCm, ...c.skirt.tiers }) }], gaps };
      }
      const J = JOINS['skirt-length'].circumferenceForBand(body.band);
      const d3 = design3d('skirt-length', c, { J, band: body.band.id, height: body.height, hip: body.hip, hipDepth: body.hipDepth }, 'medium');
      const hem = d3.rings.at(-1), knee = d3.rings.find((r) => r.at === 'knee');
      const hemCirc = hem.circ;
      const folds = c.skirt.folds;
      const pleatRatio = folds === 'pleated' || folds === 'gathered' ? 2 : 1;
      const opts = { lengthCm, hemCirc, pleatRatio, why: folds === 'gathered' ? 'gathered at the join, 2:1' : null };
      if (knee && pleatRatio === 1) {
        opts.kneeCirc = knee.circ;
        opts.kneeCm = Math.min(lengthCm - 4, Math.max(8, r1(lengthCm * 0.45)));
      }
      if (c.skirt.silhouette === 'godet') gaps.push('godets: drafted here as the equivalent flared panel; cut the inserts from the studio pattern');
      return { ...base, jobs: [{ name: 'skirt-length', cmd: 'piece', input: skirtLengthToRecipe(m, fit, opts) }], gaps };
    }
    default:
      return no('studioOnly');
  }
}

/**
 * The pieces of a look -> what the engine would draft. Pieces that need the engine come first in `engine`;
 * fully studio-drafted pieces are listed in `studio` (and translated for an engine check only with ctx.check).
 * pieces: [{kind, cut}], index: optional single piece.
 */
export function translateLook(pieces, ctx = {}) {
  const list = (Array.isArray(pieces) ? pieces : []).map((p, index) => ({ index, kind: p && p.kind, cut: (p && p.cut) || {} }));
  const chosen = Number.isInteger(ctx.index) ? list.filter((p) => p.index === ctx.index) : list;
  const out = chosen.map((p) => ({ index: p.index, ...translatePiece(p.kind, p.cut, ctx) }));
  return { pieces: out, needsEngine: out.some((p) => p.ok && p.method === 'engine-drafted') };
}
