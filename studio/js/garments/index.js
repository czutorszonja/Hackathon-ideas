// garments/index.js — the SZUGAR module registry and outfit builder.
//
//   MODULES                      kinds, roles, options, defaults (from the Fit Standard)
//   draftModule(kind, input)     -> {ok:true, draft} | {ok:false, reason, field}; never throws
//   draftOutfit(modules, ctx)    -> drafts + join checks + missing pieces + two-face fabric + leftovers
//   patternToSVG / patternToPrintTiles / estimateFabric / layoutToSVG for a draft OR an outfit
//
// input = {measurements (cm), fit:{mode:'band', band} | {mode:'measure'}, options, allowances, cut?, drape?}
// fit missing -> made to measure (the draft's notes say so). allowances: seam 0.5–3 cm, hem 1–8 cm.
//
// With a cut (the design spec, ../design-spec.js): the cut is checked and resolved, the
// Standard options are derived from it (MODULE_KINDS stays untouched), and the drafter
// receives `design` (the resolved cut) and `drape` beside the options. The draft then
// carries cut, patternStatus ('drafted' | 'engine' | 'concept'), conceptFeatures
// [{key, label, status}] and shape3d.design. A concept feature drafts the nearest base
// pattern and is listed, never passed off as sewable. A drafter that reads `design`
// returns draft.designPending: the feature keys (or fields) it cannot draft yet, [] when
// it drafts them all; those count as concept. A drafter that returns no designPending
// has not read the design, so every feature of the cut counts as concept.
// With no cut, the draft is byte for byte what it was before the design spec.
//
// Made-to-measure join band. The contract (the Fit Standard, standard.js bandFor): "its
// joins keep the standard circumference of the band your measurements fall in", a band
// top counting as inside the band. Which measurement counts depends on where the join is:
//   skirt base and skirt lengths: the band your hip falls in (common.js madeToMeasureJoinBand),
//     since that join hangs from the hip; so the skirt flares no more than it must;
//   shorts base and trouser legs: the same, moved up if your thigh needs a bigger leg join;
//   bodice and sleeves: the band the wearer's bust falls in, moved up if the upper arm needs a
//     bigger sleeve join (sleeve.js resolveUpperInput), since the sleeve join goes round the arm.
// draft.band always names that join band.
// Pure ES module. Units: cm.

import { standard as S, refuse, fmt, layoutLeftovers, charityIdea, COMMON_DEFAULTS, normaliseAllowances,
  patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG, piecesOf, draftsOf } from './common.js';
import { draftSkirtBase, draftSkirtLength, SKIRT_LENGTH_DEFAULT_OPTIONS } from './skirt.js';
import { draftShortsBase, draftTrouserLeg, TROUSER_LEG_DEFAULT_OPTIONS } from './shorts.js';
import { draftBodice } from './bodice.js';
import { draftSleeve } from './sleeve.js';
import { miniDraft, separateCrown } from './mini.js';
import { validateCut, resolveCut, deriveOptions, design3d, pieceStatus, DRAPES } from '../design-spec.js';

export { patternToSVG, patternToPrintTiles, estimateFabric, layoutToSVG, piecesOf, draftsOf };

const K = S.MODULE_KINDS;
export const MODULES = Object.freeze({
  'skirt-base': Object.freeze({ label: 'Skirt base', role: K['skirt-base'].role, options: Object.freeze({}), defaults: Object.freeze({}) }),
  'skirt-length': Object.freeze({ label: 'Skirt length', role: K['skirt-length'].role, options: Object.freeze({ length: K['skirt-length'].lengths, shape: K['skirt-length'].shapes }), defaults: SKIRT_LENGTH_DEFAULT_OPTIONS }),
  'shorts-base': Object.freeze({ label: 'Shorts base', role: K['shorts-base'].role, options: Object.freeze({}), defaults: Object.freeze({}) }),
  'trouser-leg': Object.freeze({ label: 'Trouser legs', role: K['trouser-leg'].role, options: Object.freeze({ length: K['trouser-leg'].lengths, shape: K['trouser-leg'].shapes }), defaults: TROUSER_LEG_DEFAULT_OPTIONS }),
  'bodice': Object.freeze({ label: 'Bodice', role: K.bodice.role, options: Object.freeze({ neckline: K.bodice.necklines }), defaults: Object.freeze({ neckline: 'square' }) }),
  'sleeve': Object.freeze({ label: 'Sleeves', role: K.sleeve.role, options: Object.freeze({ length: K.sleeve.lengths, shape: K.sleeve.shapes }), defaults: Object.freeze({ length: 'wrist', shape: 'bishop' }) }),
});
// The six Standard kinds, an explicit list (the agent's outfit tools and the presets use it, so
// registering a new module never grows their enums). DESIGN_KINDS, the kinds a design may carry,
// is the same six.
export const KINDS = Object.freeze(['skirt-base', 'skirt-length', 'shorts-base', 'trouser-leg', 'bodice', 'sleeve']);
export const DESIGN_KINDS = KINDS;

const DRAFTERS = {
  'skirt-base': draftSkirtBase, 'skirt-length': draftSkirtLength,
  'shorts-base': draftShortsBase, 'trouser-leg': draftTrouserLeg,
  'bodice': draftBodice, 'sleeve': draftSleeve,
};

// Plain-English gaps when an extension has no base to attach to.
const MISSING = {
  'skirt-length': 'A skirt length needs a skirt base to zip onto.',
  'trouser-leg': 'Trouser legs need a shorts base to zip onto.',
  'sleeve': 'Sleeves need a bodice to zip onto.',
};

const NO_FIT_NOTE = 'No fit was chosen, so this is drafted made to measure from your measurements.';

/** Draft one module. Never throws. */
export function draftModule(kind, input = {}) {
  try {
    const spec = typeof kind === 'string' && Object.hasOwn(MODULES, kind) ? MODULES[kind] : null;
    if (!spec) return refuse('kind', `Unknown piece "${typeof kind === 'symbol' ? kind.toString() : String(kind)}". Choose one of: ${DESIGN_KINDS.join(', ')}.`);
    const inp = input && typeof input === 'object' ? input : {};
    if (inp.cut != null) return draftDesigned(kind, spec, inp);
    if (inp.options != null && typeof inp.options !== 'object') return refuse('options', 'Options are not in the expected form.');
    const given = inp.options || {};
    for (const k of Object.keys(given)) if (!Object.hasOwn(spec.options, k)) return refuse(`options.${k}`, `A ${spec.label.toLowerCase()} has no "${k}" option.`);
    const options = { ...spec.defaults, ...given };
    for (const [k, allowed] of Object.entries(spec.options)) {
      if (!allowed.includes(options[k])) return refuse(`options.${k}`, `${spec.label}: ${k} must be one of ${allowed.join(', ')}.`);
    }
    // One rule for every kind: allowances are checked the same way (seam 0.5–3 cm, hem 1–8 cm),
    // and with no fit chosen a piece is drafted made to measure and its notes say so.
    const al = normaliseAllowances(inp.allowances);
    if (!al.ok) return al;
    const noFit = inp.fit == null;
    const fit = noFit ? { mode: 'measure' } : inp.fit;
    const r = DRAFTERS[kind]({ measurements: inp.measurements, fit, options, allowances: { seamAllowanceCm: al.seamAllowanceCm, hemAllowanceCm: al.hemAllowanceCm } });
    if (!r || typeof r !== 'object') return refuse(null, `The ${spec.label.toLowerCase()} could not be drafted.`);
    if (r.ok && noFit && r.draft) {
      r.draft.notes = [NO_FIT_NOTE, ...(Array.isArray(r.draft.notes) ? r.draft.notes : [])];
    }
    return r;
  } catch (err) {
    return { ok: false, reason: `The pattern could not be drafted (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}

// the top a sleeve drafted without one is cut for
const BLOCK = Object.freeze({shoulder:{style:'set'}, neck:{style:'crew'}, body:{fit:'fitted',length:'waist',closure:'back-zip',waistLap:true}});

/** draftModule with a cut: resolve it, derive the options, pass the design to the drafter. */
function draftDesigned(kind, spec, inp) {
  const vc = validateCut(kind, inp.cut, 'cut');
  if (!vc.ok) return refuse(vc.field, vc.reason);
  if (inp.drape != null && !DRAPES.includes(inp.drape)) return refuse('drape', `Drape must be one of ${DRAPES.join(', ')}.`);
  const drape = inp.drape || 'medium';
  const design = resolveCut(kind, vc.cut);
  const options = { ...spec.defaults, ...deriveOptions(kind, vc.cut) };
  const al = normaliseAllowances(inp.allowances);
  if (!al.ok) return al;
  const noFit = inp.fit == null;
  const fit = noFit ? { mode: 'measure' } : inp.fit;
  let r;
  if (kind === 'sleeve' && design.sleeve.length === 'mini') {
    // A standalone pattern uses the same block as the starting bodice. In an
    // outfit the actual bodice below supplies the crown, including its ease.
    const block = inp.bodice || draftModule('bodice', {
      measurements:inp.measurements, fit, allowances:inp.allowances,
      detachable:true, cut:BLOCK
    }).draft;
    r = block ? miniDraft(block) : refuse('sleeve','This bodice cannot take mini sleeves.');
  } else {
    // faces (Fit Standard 0.2): only the face options a drafter shapes the pattern by (edges); reversible false = one face
    const faces = inp.faces && typeof inp.faces === 'object' ? inp.faces : null;
    r = DRAFTERS[kind]({ measurements: inp.measurements, fit, options, allowances: { seamAllowanceCm: al.seamAllowanceCm, hemAllowanceCm: al.hemAllowanceCm }, design, drape, ...(inp.detachable === true ? { detachable: true } : {}), ...(faces ? { faces } : {}), ...(inp.reversible === false ? { reversible: false } : {}) });
  }
  if (!r || typeof r !== 'object') return refuse(null, `The ${spec.label.toLowerCase()} could not be drafted.`);
  if (!r.ok || !r.draft) return r;
  const d = r.draft;
  const aware = Array.isArray(d.designPending);
  const pending = aware ? d.designPending : Object.keys(design).flatMap((sub) => [sub]);
  const m = inp.measurements && typeof inp.measurements === 'object' ? inp.measurements : {};
  const st = pieceStatus(kind, vc.cut, { measurements: m, pending });
  const s3 = d.shape3d && typeof d.shape3d === 'object' ? d.shape3d : null;
  if (s3 && !s3.design) {
    const attach = (d.joins || []).find((j) => j.side === 'attaches') || (d.joins || []).find((j) => j.side === 'provides');
    s3.design = design3d(kind, design, {
      J: kind === 'bodice' ? s3.sleeveJoinCirc : attach && attach.circumferenceCm,
      backLengthCm: s3.backLengthCm, hipDepth: m.hipDepth, height: m.height, hip: m.hip, band: d.band,
    }, drape);
  }
  d.cut = design;
  d.drape = drape;
  d.patternStatus = st.status;
  d.conceptFeatures = [...st.concept, ...st.engine].map((f) => ({ key: f.key, label: f.label, status: f.status }));
  const notes = [];
  if (st.concept.length) notes.push(`3D concept for now, drafted here as the nearest base pattern: ${st.concept.map((f) => f.label).join(', ')}.`);
  if (st.engine.length) notes.push(`The pattern engine drafts ${st.engine.map((f) => f.label).join(', ')} from your measurements; this is the nearest studio pattern.`);
  d.notes = [...(noFit ? [NO_FIT_NOTE] : []), ...notes, ...(Array.isArray(d.notes) ? d.notes : [])];
  return r;
}

/**
 * Draft an outfit. modules = [{kind, options, fit?, cut?, drape?}] (fit overrides ctx.fit for
 * that module; a cut is drafted as in draftModule). ctx = {measurements, fit, allowances, fabricWidthCm, directional}; with
 * ctx.fabric false the whole-outfit fabric and leftovers are skipped (null).
 * ok is false only when a module cannot be drafted; failed joins are reported in
 * joinChecks (joinsOk false) and warnings, and gaps in `missing`.
 */
export function draftOutfit(modules, ctx = {}) {
  try {
    if (!Array.isArray(modules) || !modules.length) return refuse('modules', 'Choose at least one piece for the outfit.');
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    const drafts = [];
    for (let i = 0; i < modules.length; i++) {
      const mod = modules[i];
      if (!mod || typeof mod !== 'object' || typeof mod.kind !== 'string' || !Object.hasOwn(MODULES, mod.kind)) return { ...refuse(`modules[${i}].kind`, `Unknown piece "${mod && typeof mod === 'object' ? String(mod.kind) : String(mod)}". Choose one of: ${DESIGN_KINDS.join(', ')}.`), module: i };
      const r = mod.cut == null
        ? draftModule(mod.kind, { measurements: c.measurements, fit: mod.fit || c.fit, options: mod.options, allowances: c.allowances })
        : draftModule(mod.kind, { measurements: c.measurements, fit: mod.fit || c.fit, cut: mod.cut, drape: mod.drape, allowances: c.allowances, ...(mod.detachable ? { detachable: true } : {}), ...(mod.faces ? { faces: mod.faces } : {}), ...(mod.reversible === false ? { reversible: false } : {}),
            ...(mod.kind==='sleeve' && mod.cut.sleeve?.length==='mini' ? {bodice:drafts.findLast(d=>d.kind==='bodice')} : {}) });
      if (!r.ok) {
        const label = MODULES[mod.kind].label;
        // module refusals often name the piece already ("Skirt length: length must be…")
        const reason = String(r.reason).startsWith(`${label}:`) || String(r.reason).startsWith(`A ${label.toLowerCase()}`) ? r.reason : `${label}: ${r.reason}`;
        return { ok: false, reason, field: r.field, module: i, kind: mod.kind };
      }
      drafts.push(r.draft);
    }
    const top = drafts.findLastIndex(d=>d.kind==='bodice');
    const sleeves = drafts.filter(d=>d.kind==='sleeve');
    if (top>=0 && (modules[top].detachable || sleeves.some(d=>d.shape3d.mini))) separateCrown(drafts[top],sleeves);
    // sleeves on their own are drafted with the head they will have: the armhole of this wearer's tops is one length (js/standard.js ARMHOLE)
    else if (top<0 && sleeves.length && modules.some(m=>m.kind==='sleeve' && m.detachable)) {
      const first=modules.find(m=>m.kind==='sleeve');
      const block=draftModule('bodice',{measurements:c.measurements,fit:first.fit || c.fit,allowances:c.allowances,detachable:true,cut:BLOCK});
      if (block.ok) separateCrown(block.draft,sleeves);
    }
    const joinChecks = [], missing = [], missingCodes = [], warnings = [], notes = [];
    if (c.fit == null && modules.some((m) => m.fit == null)) notes.push('No fit was chosen, so the outfit is drafted made to measure from your measurements. Choose a band (A–F) to draft it at the top of a band instead.');
    for (const d of drafts) {
      for (const j of d.joins || []) {
        if (j.side !== 'attaches') continue;
        const providers = drafts.filter((p) => p !== d && (p.joins || []).some((q) => q.side === 'provides' && q.join === j.join));
        if (!providers.length) {
          // an extension with no base to zip onto (code slot)
          const why = MISSING[j.join] || `${d.label} needs a base to attach to.`;
          missing.push(why);
          missingCodes.push({ kind: d.kind, join: j.join, code: 'slot', reason: why });
          continue;
        }
        const p = providers[0];
        const pj = p.joins.find((q) => q.side === 'provides' && q.join === j.join);
        const cj = S.canJoin({ join: j.join, band: p.band }, { join: j.join, band: d.band });
        const same = pj.circumferenceCm === j.circumferenceCm;
        const ok = cj.ok && same;
        const reason = ok
          ? j.join === 'sleeve' && p.shape3d.detachable && j.zipLengthCm ? `${p.label} and ${d.label.toLowerCase()} join at the armhole, ${fmt(j.zipLengthCm)} cm (band ${d.band}).`
          : `${p.label} and ${d.label.toLowerCase()} join at ${fmt(j.circumferenceCm)} cm (band ${d.band}).`
          : `${p.label} (band ${p.band}, ${fmt(pj.circumferenceCm)} cm) and ${d.label.toLowerCase()} (band ${d.band}, ${fmt(j.circumferenceCm)} cm) will not zip together: ${cj.ok ? 'the join circumferences differ.' : cj.reason}`;
        joinChecks.push({ a: p.kind, b: d.kind, join: j.join, ok, reason, ...(ok ? {} : { code: cj.ok ? 'band' : cj.code }), circumferenceCm: { a: pj.circumferenceCm, b: j.circumferenceCm } });
        if (!ok) warnings.push(reason);
      }
    }
    for (const join of ['skirt-length', 'trouser-leg', 'sleeve']) {
      const ext = drafts.filter((d) => (d.joins || []).some((q) => q.side === 'attaches' && q.join === join));
      if (ext.length > 1) notes.push(`${ext.length} pieces attach at the ${S.JOINS[join].name.toLowerCase()}; you wear one at a time and swap them.`);
    }
    // Fabric for both faces: side 1 (print, may be directional) and side 2 (plain).
    if (c.fabric === false) return { ok: true, drafts, joinChecks, joinsOk: joinChecks.every((j) => j.ok), missing, ...(missingCodes.length ? { missingCodes } : {}), fabric: null, leftovers: null, warnings, notes };
    const outfit = { drafts };
    const fw = c.fabricWidthCm === undefined ? COMMON_DEFAULTS.fabric.widthCm : c.fabricWidthCm;
    const directional = !!c.directional;
    const f1 = estimateFabric(outfit, { fabricWidthCm: fw, directional, face: 'side1' });
    const f2 = f1.ok ? estimateFabric(outfit, { fabricWidthCm: fw, directional: false, face: 'side2' }) : f1;
    let fabric, leftovers = null;
    if (!f1.ok) {
      fabric = { ok: false, reason: f1.reason, field: f1.field };
    } else {
      fabric = {
        ok: true, fabricWidthCm: fw,
        lengthCm: Math.round((f1.lengthCm + f2.lengthCm) * 10) / 10,
        recommendedMetres: Math.round((f1.recommendedMetres + f2.recommendedMetres) * 10) / 10,
        perFace: {
          side1: { name: 'Side 1 (print)', ...f1 },
          side2: { name: 'Side 2 (plain)', ...f2 },
        },
        notes: [
          `Every piece is cut in both fabrics: ${fmt(f1.recommendedMetres)} m of the side-1 print and ${fmt(f2.recommendedMetres)} m of the side-2 plain, ${fmt(fw)} cm wide.`,
          ...(directional ? ['The print is directional, so side-1 pieces all point the same way; the plain side may be turned to save fabric.'] : []),
        ],
      };
      const l1 = layoutLeftovers(outfit, f1), l2 = layoutLeftovers(outfit, f2);
      if (l1) l1.faceName = 'the side-1 print';
      if (l2) l2.faceName = 'the side-2 plain';
      const best = [l1, l2].filter(Boolean).sort((a, b) => b.largestRectCm[0] * b.largestRectCm[1] - a.largestRectCm[0] * a.largestRectCm[1])[0];
      const idea = charityIdea(l1, l2);
      leftovers = {
        areaCm2: (l1 ? l1.areaCm2 : 0) + (l2 ? l2.areaCm2 : 0),
        largestRectCm: best ? best.largestRectCm : [0, 0],
        layers: best ? best.copies : 1,
        perFace: { side1: l1, side2: l2 },
        charityIdea: idea.text, charityItem: idea.id,
      };
    }
    return { ok: true, drafts, joinChecks, joinsOk: joinChecks.every((j) => j.ok), missing, ...(missingCodes.length ? { missingCodes } : {}), fabric, leftovers, warnings, notes };
  } catch (err) {
    return { ok: false, reason: `The outfit could not be drafted (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
