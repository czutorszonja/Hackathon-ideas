// The cloth model: how a Remnant Room cloth hangs, from the shop's own facts.
//
// Every garment is drawn by the same builders (garment-mesh.js, tailor-hang.js, the marketplace
// fullness in decor-kit.js). Until this module the only signal that shaped the hang was a design's
// `drape` word (crisp | medium | fluid), and only on designed pieces: the capsule pieces, and any
// piece a visitor put into another cloth, hung the same in rigid denim and in silk crepe de chine.
//
// clothOf(fabricId, designDrape, madeIn) turns the catalogue's weight (gsm), drape class, stretch
// and finish into:
//
//   drape  the class the builders follow (crisp holds an even ring off the body; fluid hangs close
//          and breaks into folds; medium between);
//   k      factors against the cloth the piece was designed in (1 = as designed), bounded so they
//          refine the class rather than override it:
//            foldCount  a light, supple cloth breaks into more, finer folds; a heavy, stiff one
//                       into fewer, broader ones
//            foldDepth  how much of the surplus cloth the folds take up (the rest stands out)
//            flareHold  how far a flared hem stands away from the body
//            puffHold   how much of a gathered volume (puff, bishop, balloon) stands
//            creaseHold whether a pressed crease holds (dry crisp wovens) or falls out (knits,
//                       pile, fluid cloth)
//            sag        the hem's sag between its supports
//            motion     how much the cloth swings
//
// The rule: a piece is drawn as its maker designed it in the maker's cloth; another cloth moves
// the hang by the difference between the two cloths. So:
//   - a studio colour (the capsule's wool crepe) or the capsule crepes, on a piece designed in
//     that crepe (the capsule, a visitor's own design, an in-house design made in it): the design's
//     own drape word and no factors, drawn exactly as designed;
//   - the capsule crepe on a design its maker made in another cloth: the crepe is a cloth like any
//     other there (the catalogue's 240 gsm wool crepe), moved from the maker's cloth;
//   - a marketplace design in its maker's cloth: its own drape word, factors 1: as designed;
//   - the same design, or a capsule piece, in another cloth: the class moves by the class
//     difference (a crisp design in a fluid cloth two classes softer hangs fluid; the capsule,
//     designed in a medium cloth, follows the chosen cloth's class), and the factors are the ratio
//     of the two cloths' hands within their classes.
//
// The numbers are a hand model, not a simulation: the bending stiffness of a woven rises with its
// weight and falls with its suppleness and stretch; fold count goes with the inverse square root
// of stiffness; flare and puff go with stiffness and against weight; sag and motion with
// suppleness. They are chosen so each catalogue cloth reads as itself beside the others. Nothing
// here claims a measured bending length: the hand is named in the state as "modelled".

import { FABRIC_OPTIONS } from './fabric-options.js';

const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/** The capsule's own crepes behave as the studio palette does: the reference, no factors. */
export const CAPSULE_CLOTH = Object.freeze(['wool-crepe', 'oxblood-crepe']);
export const DRAPES = Object.freeze(['fluid', 'medium', 'crisp']);
const idx = (d) => Math.max(0, DRAPES.indexOf(d));
const classOf = (d) => (DRAPES.includes(d) ? d : 'medium');

const BASE_GSM = 240;
/** Bending stiffness of each drape class at the capsule's weight (0..1). */
const CLASS_STIFF = Object.freeze({ crisp: 0.75, medium: 0.5, fluid: 0.2 });
/** The reference cloth of each class: a mid-weight member of it in the catalogue. */
const CLASS_REF_GSM = Object.freeze({ crisp: 230, medium: 240, fluid: 130 });

const ONE = Object.freeze({ foldCount: 1, foldDepth: 1, flareHold: 1, puffHold: 1, creaseHold: 1, sag: 1, motion: 1 });
const BOUNDS = Object.freeze({ foldCount: [0.6, 1.6], foldDepth: [0.6, 1.5], flareHold: [0.6, 1.5], puffHold: [0.5, 1.5], creaseHold: [0.2, 1.25], sag: [0.6, 1.6], motion: [0.5, 1.7] });

export function stiffnessOf(drape, gsm, stretch = false) {
  const base = CLASS_STIFF[classOf(drape)];
  // weight stiffens a supple cloth less than a dry one; a knit or a stretch weave gives
  const perOctave = drape === 'fluid' ? 0.12 : 0.25;
  let s = base + perOctave * Math.log2(Math.max(40, gsm) / BASE_GSM);
  if (stretch) s -= 0.08;
  return clamp(s, 0.08, 1);
}

/** The raw hand functions (unnormalised); factors are ratios of these. */
function hand(S, W) {
  return {
    foldCount: Math.sqrt(1 / S) * Math.pow(W, -0.15),
    foldDepth: 1 + 0.6 * (0.5 - S) / 0.5,
    flareHold: Math.pow(S, 0.6) * Math.pow(W, -0.2),
    puffHold: Math.pow(S, 0.8) * Math.pow(W, -0.35),
    sag: Math.sqrt(W) * Math.pow(1 / S, 0.4),
    motion: Math.sqrt(1 / S) * Math.pow(W, -0.4),
  };
}

function creaseHoldOf(f) {
  if (!f) return 1;
  if (f.finish === 'velvet') return 0.3;      // pile never takes a press
  if (f.drape === 'fluid') return 0.25;       // falls out of a fluid cloth
  if (f.stretch) return 0.4;                  // knits and stretch weaves relax it
  return f.drape === 'crisp' ? 1.15 : 1;      // dry crisp wovens hold the sharpest crease
}

/** A cloth's hand as a ratio to its class's reference cloth (1 = the reference). */
function residual(f) {
  if (!f) return { ...ONE };
  const drape = classOf(f.drape);
  const gsm = Number(f.weightGsm) || BASE_GSM;
  const own = hand(stiffnessOf(drape, gsm, !!f.stretch), gsm / BASE_GSM);
  const ref = hand(stiffnessOf(drape, CLASS_REF_GSM[drape], false), CLASS_REF_GSM[drape] / BASE_GSM);
  const r = {};
  for (const key of Object.keys(own)) r[key] = own[key] / ref[key];
  r.creaseHold = creaseHoldOf(f);
  return r;
}

/** A cloth's own hand against the capsule crepe (1 = the crepe): what the hand words describe. */
function ownHand(f) {
  const drape = classOf(f.drape);
  const gsm = Number(f.weightGsm) || BASE_GSM;
  const own = hand(stiffnessOf(drape, gsm, !!f.stretch), gsm / BASE_GSM);
  const ref = hand(CLASS_STIFF.medium, 1);
  const r = {};
  for (const key of Object.keys(own)) r[key] = own[key] / ref[key];
  return r;
}

const byId = new Map(FABRIC_OPTIONS.map((f) => [f.id, f]));

/** The shop's record of a cloth, or null. */
export function fabricRecord(fabricId) { return (fabricId && byId.get(fabricId)) || null; }
/** The catalogue record of a cloth that is not the capsule's crepe, else null. */
const shopRecord = (id) => { const f = fabricRecord(id); return f && !CAPSULE_CLOTH.includes(f.id) ? f : null; };

/** Weight band in the shop's words. */
export function weightBand(gsm) { return gsm < 160 ? 'light' : gsm > 260 ? 'heavy' : 'medium weight'; }

/**
 * clothOf(fabricId, designDrape, madeIn, kind) -> { id, shop, moved, drape, gsm, stiffness, weight, k, hand }
 * fabricId:    the Remnant Room cloth on the outer face, or null (a studio colour: the capsule's crepe).
 * designDrape: the design's own drape word (the hang in the cloth it was designed in).
 * madeIn:      the cloth the design was made in (a marketplace design's maker's cloth), or null: the
 *              capsule's crepe (the capsule and a visitor's own designs).
 * kind:        the piece's kind, for the hand words only (a bodice shows no folds, gathers or swing).
 * shop says the face is a Remnant Room cloth other than the capsule crepes (the renderer's scanned
 * materials); moved says the hang differs from the design's own.
 */
export function clothOf(fabricId, designDrape = null, madeIn = null, kind = null) {
  const design = classOf(designDrape);
  const m = shopRecord(madeIn);
  let f = shopRecord(fabricId);
  const shop = !!f;
  if (!f) {
    const rec = fabricRecord(fabricId);
    // the capsule crepe on a design made in another cloth is a cloth like any other: the catalogue's crepe
    if (m) f = rec || fabricRecord(CAPSULE_CLOTH[0]);
    if (!f) {
      const gsm = rec ? rec.weightGsm : BASE_GSM;
      return { id: rec ? rec.id : null, shop: false, moved: false, drape: design, gsm, stiffness: stiffnessOf(design, gsm), weight: gsm / BASE_GSM, k: ONE, hand: null };
    }
  }
  const gsm = Number(f.weightGsm) || BASE_GSM;
  if (m && m.id === f.id) {
    return { id: f.id, shop, moved: false, drape: design, gsm, stiffness: stiffnessOf(f.drape, gsm, !!f.stretch), weight: gsm / BASE_GSM, k: ONE, hand: handWords(f, design, kind) };
  }
  // the class moves by the difference between the chosen cloth and the one the piece was made in;
  // a knit or a pile cloth is never crisper than itself, whatever the design asks
  let di = clamp(idx(design) + idx(classOf(f.drape)) - (m ? idx(classOf(m.drape)) : 1), 0, 2);
  if (f.stretch || f.finish === 'velvet') di = Math.min(di, idx(classOf(f.drape)));
  const drape = DRAPES[di];
  const own = residual(f); const base = residual(m);
  const k = {};
  for (const key of Object.keys(BOUNDS)) k[key] = clamp(own[key] / base[key], BOUNDS[key][0], BOUNDS[key][1]);
  return { id: shop ? f.id : (fabricRecord(fabricId) ? f.id : null), shop, moved: true, drape, gsm, stiffness: stiffnessOf(f.drape, gsm, !!f.stretch), weight: gsm / BASE_GSM, k: Object.freeze(k), hand: handWords(f, drape, kind) };
}

/**
 * One phrase on how the cloth behaves on this piece, for the page and the agents. The class word
 * and the first phrase follow the hang the stage draws (the moved class); the rest is the cloth's
 * own hand against the capsule crepe, so it is true of the cloth whoever's design it is on (the
 * factors k are ratios to the maker's cloth: they shape the mesh, they are not said). A bodice is
 * drawn by its class alone, so its words promise no folds, gathers or swing.
 */
function handWords(f, drape, kind = null) {
  const band = weightBand(Number(f.weightGsm) || BASE_GSM);
  const feel = drape === 'medium' ? 'soft but stable' : drape;
  if (kind === 'bodice') {
    const sits = drape === 'fluid' ? 'lies close to the body' : drape === 'crisp' ? 'holds its shape on the body' : 'sits clean on the body';
    return `${band} and ${feel}: ${sits}`;
  }
  const falls = drape === 'fluid' ? 'hangs close to the body in soft folds' : drape === 'crisp' ? 'stands away from the body and holds its shape' : 'holds a clean line with soft folds';
  const a = ownHand(f);
  const bits = [];
  if (a.foldCount >= 1.25) bits.push('fine ripples');
  else if (a.foldCount <= 0.8) bits.push('a few broad folds');
  if (a.puffHold >= 1.2 && drape !== 'fluid') bits.push('gathers stand full');
  else if (a.puffHold <= 0.7 && drape !== 'crisp') bits.push('gathers fall soft');
  if (a.motion >= 1.3) bits.push(classOf(f.drape) === 'crisp' ? 'moves easily' : 'swings as you move');
  else if (a.motion <= 0.7) bits.push('barely moves');
  const crease = creaseHoldOf(f);
  if (crease < 0.45) bits.push('will not hold a pressed crease');
  else if (crease > 1.05) bits.push('takes a sharp crease');
  return `${band} and ${feel}: ${falls}${bits.length ? `, ${bits.join(', ')}` : ''}`;
}

/** The cloth on a face spec ({fabric}) with the design's drape, the maker's cloth and the piece's kind. */
export function clothOfFace(face, designDrape = null, madeIn = null, kind = null) {
  return clothOf(face && typeof face.fabric === 'string' ? face.fabric : null, designDrape, madeIn, kind);
}

/**
 * The construction word suitability() judges a cloth against, from a part ({kind, cut, drape}) and,
 * where there is one, its draft's summary: 'gathered' when the cut gathers cloth (a gathered skirt
 * length, a balloon leg, a puff or bishop sleeve, any draft with a gather ratio), else the part's
 * own drape word. One helper, so the Studio's rows and the marketplace's rows agree.
 */
export function constructionWord(part = null, summary = null) {
  const cut = (part && part.cut) || {};
  if (summary && summary.gatherRatio > 1) return 'gathered';
  if (cut.skirt && cut.skirt.folds === 'gathered') return 'gathered';
  if (cut.leg && cut.leg.silhouette === 'balloon') return 'gathered';
  if (cut.sleeve && (cut.sleeve.folds === 'gathered' || /gather|puff|bishop|balloon/.test(cut.sleeve.profile || ''))) return 'gathered';
  return (part && part.drape) || 'medium';
}

/**
 * How a cloth suits a construction, in the shop's words (for the stylist and the agents):
 * { fit: 'suits' | 'works' | 'fights', why }. The construction is a design's drape word, or
 * 'gathered' | 'pressed' | 'tailored' | 'fluid' | 'sculpted'. madeIn is the maker's cloth of the
 * design, when it has one: a maker's own cloth is never judged against the maker's own cut.
 */
export function suitability(fabricId, construction, madeIn = null) {
  const f = fabricRecord(fabricId);
  if (!f) return { fit: 'works', why: 'the capsule crepe suits every capsule cut' };
  const own = fabricRecord(madeIn);
  if (own && own.id === f.id) return { fit: 'suits', why: `${f.name} is the designer’s own choice for this cut` };
  if (/lining/.test(f.id)) return { fit: 'fights', why: `${f.name} is a lining fabric: too thin and slippery for an outer face` };
  const d = classOf(f.drape); const heavy = f.weightGsm > 260; const light = f.weightGsm < 160;
  const c = construction;
  if (c === 'crisp' || c === 'sculpted' || c === 'pressed') {
    if (d === 'crisp') return { fit: 'suits', why: `${f.name} is crisp: it holds the line${c === 'pressed' ? ' and takes a crease' : ''}` };
    if (d === 'fluid' || f.finish === 'velvet' || f.stretch) return { fit: 'fights', why: `${f.name} is ${d === 'fluid' ? 'fluid' : f.finish === 'velvet' ? 'a pile fabric' : 'a stretch fabric'}: it will not hold a ${c === 'pressed' ? 'crease' : 'sculpted line'}` };
    return { fit: 'works', why: `${f.name} holds a clean line, softer than a crisp fabric would` };
  }
  if (c === 'fluid') {
    if (d === 'fluid') return { fit: 'suits', why: `${f.name} is fluid: it falls close and moves` };
    if (d === 'crisp') return { fit: 'fights', why: `${f.name} is crisp: it stands away instead of falling` };
    return { fit: 'works', why: `${f.name} falls softly, with more body than a fluid fabric` };
  }
  if (c === 'gathered') {
    if (heavy) return { fit: 'fights', why: `${f.name} is heavy: gathers go bulky` };
    if (light) return { fit: 'suits', why: `${f.name} is light: gathers stay fine` };
    return { fit: 'works', why: `${f.name} gathers with some body` };
  }
  if (c === 'tailored') {
    if (f.stretch) return { fit: 'works', why: `${f.name} is a stretch fabric: a softer tailoring` };
    if (light && d === 'fluid') return { fit: 'fights', why: `${f.name} is light and fluid: tailoring needs more body` };
    return { fit: d === 'fluid' ? 'works' : 'suits', why: `${f.name} has the body tailoring wants` };
  }
  return { fit: 'works', why: `${f.name} works for this cut` };
}

/** Every shop cloth's hand against the capsule crepe, for tests and the catalogue page. */
export function allHands() {
  return FABRIC_OPTIONS.map((f) => ({ id: f.id, name: f.name, ...clothOf(f.id) }));
}
