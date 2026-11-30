// garments/index.js — the SZUGAR module registry and outfit builder.
//
//   MODULES                      kinds, roles, options, defaults (from the Fit Standard)
//   draftModule(kind, input)     -> {ok:true, draft} | {ok:false, reason, field}; never throws
//   draftOutfit(modules, ctx)    -> drafts + join checks + missing pieces + two-face fabric + leftovers
//   patternToSVG / patternToPrintTiles / estimateFabric / layoutToSVG for a draft OR an outfit
//
// input = {measurements (cm), fit:{mode:'band', band} | {mode:'measure'}, options, allowances}
// fit missing -> made to measure (the draft's notes say so). allowances: seam 0.5–3 cm, hem 1–8 cm.
//
// Made-to-measure join band. The contract (designers' sites, standard.js bandFor): "its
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
export const KINDS = Object.freeze(Object.keys(MODULES));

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
    if (!spec) return refuse('kind', `Unknown piece "${typeof kind === 'symbol' ? kind.toString() : String(kind)}". Choose one of: ${KINDS.join(', ')}.`);
    const inp = input && typeof input === 'object' ? input : {};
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

/**
 * Draft an outfit. modules = [{kind, options, fit?}] (fit overrides ctx.fit for
 * that module). ctx = {measurements, fit, allowances, fabricWidthCm, directional}; with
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
      if (!mod || typeof mod !== 'object' || typeof mod.kind !== 'string' || !Object.hasOwn(MODULES, mod.kind)) return { ...refuse(`modules[${i}].kind`, `Unknown piece "${mod && typeof mod === 'object' ? String(mod.kind) : String(mod)}". Choose one of: ${KINDS.join(', ')}.`), module: i };
      const r = draftModule(mod.kind, { measurements: c.measurements, fit: mod.fit || c.fit, options: mod.options, allowances: c.allowances });
      if (!r.ok) {
        const label = MODULES[mod.kind].label;
        // module refusals often name the piece already ("Skirt length: length must be…")
        const reason = String(r.reason).startsWith(`${label}:`) || String(r.reason).startsWith(`A ${label.toLowerCase()}`) ? r.reason : `${label}: ${r.reason}`;
        return { ok: false, reason, field: r.field, module: i, kind: mod.kind };
      }
      drafts.push(r.draft);
    }
    const joinChecks = [], missing = [], warnings = [], notes = [];
    if (c.fit == null && modules.some((m) => m.fit == null)) notes.push('No fit was chosen, so the outfit is drafted made to measure from your measurements. Choose a band (A–F) to draft it at the top of a band instead.');
    for (const d of drafts) {
      for (const j of d.joins || []) {
        if (j.side !== 'attaches') continue;
        const providers = drafts.filter((p) => p !== d && (p.joins || []).some((q) => q.side === 'provides' && q.join === j.join));
        if (!providers.length) { missing.push(MISSING[j.join] || `${d.label} needs a base to attach to.`); continue; }
        const p = providers[0];
        const pj = p.joins.find((q) => q.side === 'provides' && q.join === j.join);
        const cj = S.canJoin({ join: j.join, band: p.band }, { join: j.join, band: d.band });
        const same = pj.circumferenceCm === j.circumferenceCm;
        const ok = cj.ok && same;
        const reason = ok
          ? `${p.label} and ${d.label.toLowerCase()} join at ${fmt(j.circumferenceCm)} cm (band ${d.band}).`
          : `${p.label} (band ${p.band}, ${fmt(pj.circumferenceCm)} cm) and ${d.label.toLowerCase()} (band ${d.band}, ${fmt(j.circumferenceCm)} cm) will not zip together: ${cj.ok ? 'the join circumferences differ.' : cj.reason}`;
        joinChecks.push({ a: p.kind, b: d.kind, join: j.join, ok, reason, circumferenceCm: { a: pj.circumferenceCm, b: j.circumferenceCm } });
        if (!ok) warnings.push(reason);
      }
    }
    for (const join of ['skirt-length', 'trouser-leg', 'sleeve']) {
      const ext = drafts.filter((d) => (d.joins || []).some((q) => q.side === 'attaches' && q.join === join));
      if (ext.length > 1) notes.push(`${ext.length} pieces attach at the ${S.JOINS[join].name.toLowerCase()}; you wear one at a time and swap them.`);
    }
    // Fabric for both faces: side 1 (print, may be directional) and side 2 (plain).
    if (c.fabric === false) return { ok: true, drafts, joinChecks, joinsOk: joinChecks.every((j) => j.ok), missing, fabric: null, leftovers: null, warnings, notes };
    const outfit = { drafts };
    const fw = c.fabricWidthCm === undefined ? COMMON_DEFAULTS.fabric.widthCm : c.fabricWidthCm;
    const directional = !!c.directional;
    const f1 = estimateFabric(outfit, { fabricWidthCm: fw, directional });
    const f2 = f1.ok ? estimateFabric(outfit, { fabricWidthCm: fw, directional: false }) : f1;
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
    return { ok: true, drafts, joinChecks, joinsOk: joinChecks.every((j) => j.ok), missing, fabric, leftovers, warnings, notes };
  } catch (err) {
    return { ok: false, reason: `The outfit could not be drafted (${err && err.message ? err.message : 'internal error'}).`, field: null };
  }
}
