// Lookbook shot planner (final plan section 9): which five pictures explain a design.
// Pure module (no DOM): planShots(look) returns the shots, preview3d.renderShot draws
// them. Every shot of one look carries the same signature and faces, so the garment is
// identical in every picture; only the camera, the light and the pose change.
//
// Shot: { id, label, caption, yawDeg, framing: { preset: full | three-quarter | crop,
//   yTopCm, yBottomCm, centreThDeg, centreRadiusCm, halfWidthCm, refHeightCm },
//   light: studio | rim | soft, motion: still | walk | turn | sway, phase (0..1 of the
//   motion's cycle), frames?, signature, faces }.
// Yaw is the camera's place round the figure in the design spec's angles: 0 in front,
// 90 at the wearer's left, 180 behind, 270 at her right. Heights are in cm on a 166 cm
// reference body (refHeightCm); preview3d scales them to the body on the stage.
//
// The shot-choosing guide is our own (SZUGAR practice), written for this studio.

import { resolveCut, signature as lookSignature } from './design-spec.js';
import { FACE_COLOURS } from './config.js';
import { LUXE_COLOURS } from './luxe-materials.js';
import { CAPSULE_PIECES } from './capsule.js';

const REF = Object.freeze({
  heightCm: 166, waistY: 104.6, hipY: 84.6, crotchY: 78.4, bustY: 119.9, armpitY: 124.8,
  shoulderY: 132.1, neckY: 139.1, kneeY: 47.3, handY: 71, wristY: 78,
});
export const MOVEMENT_FRAMES = 8;
export const DETAILS = Object.freeze(['neck', 'shoulder', 'sleeve', 'waist', 'hem', 'back', 'slit', 'pleats', 'wrap', 'leg']);

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const r1 = (v) => Math.round(v * 10) / 10;

/** The pieces of a look (page looks carry `pieces`, presets `modules`), each with its resolved cut. */
function piecesOf(look) {
  const list = isObj(look) ? (Array.isArray(look.pieces) ? look.pieces : Array.isArray(look.modules) ? look.modules : []) : [];
  return list.filter((p) => isObj(p) && typeof p.kind === 'string').map((p) => {
    let cut = {};
    try { cut = resolveCut(p.kind, isObj(p.cut) ? p.cut : {}); } catch { cut = {}; }
    return { kind: p.kind, cut, raw: isObj(p.cut) ? p.cut : {}, drape: p.drape || 'medium', faces: p.faces || null };
  });
}

/** What the look is made of, in the terms the rules read. */
function featuresOf(pieces) {
  const by = (k) => pieces.find((p) => p.kind === k) || null;
  const bodice = by('bodice'); const sleeve = by('sleeve'); const base = by('skirt-base');
  const length = by('skirt-length'); const legs = by('trouser-leg');
  const b = bodice ? bodice.cut : null;
  const sl = sleeve ? sleeve.cut.sleeve : null;
  const sk = length ? length.cut : null;
  const hemBack = b && ['high-low', 'curve'].includes(b.hem.shape) ? num(b.hem.backCm, 0) : 0;
  const skirtBack = sk && ['high-low', 'curve'].includes(sk.hem.shape) ? num(sk.hem.backCm, 0) : 0;
  const slits = [...(base ? base.cut.slits || [] : []), ...(sk ? sk.slits || [] : [])];
  const oneShoulder = !!(b && b.asym.side !== 'none' && b.asym.strapless);
  return {
    bodice, sleeve, base, length, legs, b, sl, sk,
    backDepth: b ? num(b.neck.backDepthCm, 0) : 0,
    hemBack: Math.max(hemBack, skirtBack),
    neckStyle: b ? b.neck.style : null,
    neckCurve: b ? Math.abs(num(b.neck.curve, 0)) > 0.05 : false,
    armlets: !!(b && b.shoulder.armlets),
    sleeveShaped: !!(sl && (sl.profile !== 'straight' || (sl.cuff && sl.cuff.type !== 'none'))),
    pleats: !!(base && base.cut.pleats && base.cut.pleats.style !== 'none'),
    slits, wrap: !!(sk && sk.wrap),
    cutouts: b ? b.cutouts || [] : [],
    asymBodice: !!(b && b.asym.side !== 'none'),
    asymSkirt: !!(sk && sk.asym.side !== 'none'),
    oneShoulder,
    fluid: pieces.some((p) => p.drape === 'fluid'),
  };
}

const SIDE_YAW = { left: 90, right: 270 };
/** The side view looks at the asymmetric or open side when there is one. */
function sideYawOf(F) {
  if (F.oneShoulder) return SIDE_YAW[F.b.asym.side];
  // a wrap's open edge: side 'right' laps over the wearer's left front (garments/skirt.js)
  if (F.wrap) return F.sk.wrap.side === 'left' ? 270 : 90;
  if (F.asymSkirt) return SIDE_YAW[F.sk.asym.side];
  if (F.asymBodice) return SIDE_YAW[F.b.asym.side];
  const s = F.slits.find((x) => /left|right/.test(x.at));
  if (s) return /left/.test(s.at) ? 90 : 270;
  if (F.sl && (F.sl.sides === 'left' || F.sl.sides === 'right')) return SIDE_YAW[F.sl.sides];
  return 90;
}
const towards = (sideYaw, off) => (sideYaw === 270 ? 360 - off : off);
const toward180 = (sideYaw, off) => (sideYaw === 270 ? 180 + off : 180 - off);

function framing(preset, extra = {}) { return { preset, refHeightCm: REF.heightCm, centreThDeg: 0, centreRadiusCm: 0, ...extra }; }

/** The detail shot: the explicit choice, else the first rule that applies. */
function detailShot(F, sideYaw, choice) {
  const yawS = (off) => towards(sideYaw, off);
  const make = (detail, label, caption, shot) => ({ id: 'detail', detail, label, caption, light: 'rim', motion: 'still', phase: 0, ...shot });
  const sleeveSide = F.sl && F.sl.sides === 'right' ? 270 : F.sl && F.sl.sides === 'left' ? 90 : sideYaw;
  const hand = F.sl && F.sl.length === 'hand' ? REF.handY - 6 : F.sl && F.sl.length === 'elbow' ? REF.waistY - 4 : REF.wristY - 6;
  const R = {
    // a long back is read from the side, so the short front and the long back show in one picture;
    // a deep back neckline is read from behind
    back: () => (F.hemBack >= 20
      ? make('back', 'Back, three-quarter', `The back falls ${Math.round(F.hemBack)} cm below the front: the point of this design.`,
        { yawDeg: toward180(sideYaw, 45), framing: framing('crop', { yTopCm: REF.waistY + 10, yBottomCm: Math.max(-1, Math.min(REF.kneeY - 10, REF.waistY - F.hemBack - 6)), halfWidthCm: 32 }) })
      : make('back', 'Back, three-quarter', `The back neckline drops ${Math.round(F.backDepth)} cm: the design is read from behind.`,
        { yawDeg: toward180(sideYaw, 35), framing: framing('full') })),
    sleeve: () => make('sleeve', 'Sleeve, shoulder to hand', F.armlets
      ? 'The sleeve hangs from an armlet below a bare shoulder: the gap is the construction.'
      : `The ${F.sl ? F.sl.profile : ''} sleeve carries the volume of the look.`.replace('  ', ' '),
    { yawDeg: sleeveSide === 270 ? 300 : 60, framing: framing('crop', { yTopCm: REF.neckY + 4, yBottomCm: hand, centreThDeg: sleeveSide, centreRadiusCm: 20, halfWidthCm: 24 }) }),
    neck: () => make('neck', 'Neck', F.neckStyle === 'halter' ? 'The halter leaves the shoulders bare and ties the front to the neck.' : F.neckStyle === 'keyhole' ? 'A keyhole opens below the high neck.' : F.neckStyle === 'funnel' || F.neckStyle === 'stand' ? `The ${F.neckStyle === 'funnel' ? 'funnel' : 'stand'} collar rises from the neckline in one piece with it.` : 'The neckline is cut on a curve.',
      { yawDeg: yawS(25), framing: framing('crop', { yTopCm: REF.neckY + 12, yBottomCm: REF.bustY - 8, halfWidthCm: 20 }) }),
    pleats: () => make('pleats', 'Pleats at mid-stride', 'The pleats open as she walks and close again at rest.',
      { yawDeg: yawS(25), motion: 'walk', phase: 0.3, framing: framing('crop', { yTopCm: REF.waistY + 8, yBottomCm: REF.waistY - 40, halfWidthCm: 30 }) }),
    wrap: () => make('wrap', 'Wrap in motion', F.wrap && F.sk.wrap.showReverse !== false ? 'The wrap opens over the leg and shows its reverse face.' : 'The wrap opens over the leg as she steps.',
      { yawDeg: yawS(30), motion: 'walk', phase: 0.25, framing: framing('crop', { yTopCm: REF.waistY + 6, yBottomCm: -1, halfWidthCm: 34 }) }),
    slit: () => make('slit', 'Slit in motion', 'The slit opens as the leg comes forward; the reverse face shows inside it.',
      { yawDeg: yawS(30), motion: 'walk', phase: 0.25, framing: framing('crop', { yTopCm: REF.waistY + 6, yBottomCm: -1, halfWidthCm: 34 }) }),
    cutout: () => {
      const c = F.cutouts[0] || {};
      const y = c.at === 'waist-pair' ? REF.waistY + 4 : c.at === 'underbust' ? REF.bustY - 7 : c.at === 'back' ? REF.bustY : REF.bustY + 3;
      return make('cutout', 'Cut-out', 'The cut-out opens the cloth where the body turns; its edge shows the reverse face.',
        { yawDeg: c.at === 'back' ? 180 : yawS(15), framing: framing('crop', { yTopCm: y + 16, yBottomCm: y - 14, halfWidthCm: 20 }) });
    },
    hem: () => {
      if (F.sk && ['godet', 'flared', 'trumpet', 'circle'].includes(F.sk.skirt.silhouette)) return R.flare();
      const skirt = F.asymSkirt || (F.sk && F.sk.hem.shape !== 'level');
      return make('hem', 'Hem, three-quarter', skirt ? 'The hem runs on a diagonal round the body: one side falls longer.' : 'The hem is cut on a diagonal across the body.',
        { yawDeg: yawS(35), framing: framing('crop', skirt ? { yTopCm: REF.hipY, yBottomCm: -1, halfWidthCm: 34 } : { yTopCm: REF.waistY + 18, yBottomCm: REF.waistY - 20, halfWidthCm: 26 }) });
    },
    waist: () => make('waist', 'Waist', 'Where the pieces join: the zip line and the adjusters.',
      { yawDeg: yawS(20), framing: framing('crop', { yTopCm: REF.waistY + 18, yBottomCm: REF.waistY - 18, halfWidthCm: 26 }) }),
    shoulder: () => make('shoulder', 'Shoulder', F.oneShoulder ? 'One shoulder is bare: the top edge runs on a diagonal to under the other arm.' : 'The shoulder is shaped on its own; the sleeve starts below it.',
      { yawDeg: yawS(55), framing: framing('crop', { yTopCm: REF.neckY + 8, yBottomCm: REF.bustY - 6, centreThDeg: sideYaw, centreRadiusCm: 10, halfWidthCm: 20 }) }),
    flare: () => make('hem', 'Flare, knee to floor', F.sk && F.sk.skirt.silhouette === 'godet' ? 'The godets open below the knee: the flare that explains the design.' : 'The skirt opens below the knee: the flare that explains the design.',
      { yawDeg: yawS(20), framing: framing('crop', { yTopCm: REF.kneeY + 14, yBottomCm: -1, halfWidthCm: 34 }) }),
    leg: () => make('leg', 'Leg', F.legs ? 'The leg is cut as a column: the crease and the hem split carry it.' : 'The line of the leg.',
      { yawDeg: yawS(30), framing: framing('crop', { yTopCm: REF.kneeY + 20, yBottomCm: -1, halfWidthCm: 26 }) }),
  };
  const asked = { neck: 'neck', shoulder: 'shoulder', sleeve: 'sleeve', waist: 'waist', hem: 'hem', back: 'back', slit: 'slit', pleats: 'pleats', wrap: 'wrap', leg: 'leg' }[choice];
  if (asked) return R[asked]();
  // the rules, in order (section 9; a detached sleeve on an armlet and a wrap come before
  // the neck and sleeve shapes because they are the constructions that explain the design)
  if (F.backDepth >= 12 || F.hemBack >= 20) return R.back();
  if (F.sk && ['godet', 'flared', 'trumpet', 'circle'].includes(F.sk.skirt.silhouette)) return R.flare();
  if (F.armlets && F.sleeve) return R.sleeve();
  if (F.wrap) return R.wrap();
  if (['funnel', 'stand', 'halter', 'keyhole'].includes(F.neckStyle) || F.neckCurve) return R.neck();
  if (F.armlets || F.sleeveShaped) return R.sleeve();
  if (F.pleats) return R.pleats();
  if (F.slits.length) return R.slit();
  if (F.cutouts.length) return R.cutout();
  if (F.asymBodice || F.asymSkirt) return R.hem();
  return R.waist();
}

function movementShot(F, choice) {
  let motion = { walk: 'walk', sway: 'sway', turn: 'turn' }[choice];
  if (!motion) motion = F.slits.length || F.pleats || F.wrap ? 'walk' : F.fluid ? 'sway' : 'turn';
  const label = { walk: 'Walking', sway: 'Moving', turn: 'Turning' }[motion];
  const caption = { walk: 'Eight steps of a walk: how the cloth moves with the leg.', sway: 'The fluid cloth swings and settles.', turn: 'A full turn: front, side, back and the other side.' }[motion];
  return { id: 'movement', label, caption, yawDeg: motion === 'turn' ? 0 : 20, framing: framing('full'), light: 'studio', motion, phase: 0, frames: MOVEMENT_FRAMES };
}

// ---- the capsule lookbook (BUILD-CAPSULE §1.6, §1.7; package C3A) ----

const canonCut = (v) => (Array.isArray(v) ? `[${v.map(canonCut).join(',')}]` : isObj(v) ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonCut(v[k])}`).join(',')}}` : JSON.stringify(v));
const CAPSULE_KEYS = new Map(CAPSULE_PIECES.map((p) => [`${p.kind}|${canonCut(p.cut)}`, p.uid]));

/**
 * The capsule pieces a look is made of (uids, in the look's order), or null when any piece is not
 * one of the twelve (the kind and the exact cut of capsule.js CAPSULE_PIECES).
 */
export function capsuleUids(look) {
  const pieces = piecesOf(look);
  if (!pieces.length) return null;
  const uids = pieces.map((p) => CAPSULE_KEYS.get(`${p.kind}|${canonCut(p.raw)}`) || null);
  return uids.every(Boolean) ? uids : null;
}

/** The capsule's field behind every still: the stage's warm grey (base.css --stage, --stage-2). */
export const CAPSULE_FIELD = Object.freeze(['#F3ECE0', '#E3D8C7']);

/**
 * The capsule lookbook: full length from the front, the back, a three-quarter view, Pieces apart
 * (the shot carries apart: true, for renderShot's {apart}: every piece unzipped and lifted clear, the
 * zip tapes lit) and a walk (skirts and trousers move) or a turn. Same five ids as any look, so the
 * Lookbook view and the stills script read it the same way.
 */
function capsuleShots(uids) {
  const has = (u) => uids.includes(u);
  const n = uids.length;
  const swings = has('n-midi') || has('n-knee') || has('n-trouser') || has('n-wide');
  const motion = swings ? 'walk' : 'turn';
  return [
    { id: 'front', label: 'Front', caption: 'The whole garment from the front.', yawDeg: 0, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    { id: 'back', label: 'Back', caption: 'The whole garment from behind.', yawDeg: 180, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    { id: 'side', label: 'Three-quarter', caption: 'From the front, turned towards her left.', yawDeg: 35, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    { id: 'detail', detail: 'apart', label: 'Pieces apart', caption: `The same ${n} pieces unzipped: a fine tonal zip at every join.`, yawDeg: 20, framing: framing('full'), light: 'studio', motion: 'still', phase: 0, apart: true },
    { id: 'movement', label: motion === 'walk' ? 'Walking' : 'Turning', caption: motion === 'walk' ? 'Eight steps of a walk: how the crepe moves with the leg.' : 'A full turn: front, side, back and the other side.', yawDeg: motion === 'turn' ? 0 : 20, framing: framing('full'), light: 'studio', motion, phase: 0, frames: MOVEMENT_FRAMES },
  ];
}

/**
 * The five shots of a look: front, back, side (towards the asymmetric or open side), the
 * detail that explains the design, and an 8-frame movement. A look made only of capsule pieces is
 * shot as the capsule lookbook (capsuleShots: Pieces apart is its detail).
 * look: { pieces | modules: [{kind, cut, drape, faces}], lookbook?: {detail, movement}, signature? }.
 */
export function planShots(look, opts = {}) {
  const pieces = piecesOf(look);
  const F = featuresOf(pieces);
  const lb = isObj(look && look.lookbook) ? look.lookbook : {};
  const sideYaw = sideYawOf(F);
  let sig = look && typeof look.signature === 'string' ? look.signature : null;
  if (!sig) { try { sig = lookSignature(pieces.map((p) => ({ kind: p.kind, cut: p.raw, drape: p.drape }))); } catch { sig = ''; } }
  const faces = pieces.map((p) => p.faces);
  const capsule = capsuleUids(look);
  if (capsule) return capsuleShots(capsule).map((s) => ({ ...s, signature: sig, faces, capsule }));
  const shots = [
    { id: 'front', label: 'Front', caption: 'The whole silhouette from the front.', yawDeg: 0, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    { id: 'back', label: 'Back', caption: 'The whole silhouette from behind.', yawDeg: 180, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    { id: 'side', label: 'Side', caption: sideYaw === 270 ? 'From her right side.' : 'From her left side.', yawDeg: sideYaw, framing: framing('full'), light: 'studio', motion: 'still', phase: 0 },
    detailShot(F, sideYaw, lb.detail && lb.detail !== 'auto' ? lb.detail : null),
    movementShot(F, lb.movement && lb.movement !== 'auto' ? lb.movement : null),
  ];
  // heights are on the reference body; preview3d scales them to the body on the stage
  void opts;
  return shots.map((s) => ({ ...s, signature: sig, faces }));
}

/** The frames of a movement shot (phase 0, 1/8, ... 7/8), each a shot preview3d.renderShot draws. */
export function movementFrames(shot, n = MOVEMENT_FRAMES) {
  const k = Math.max(1, Math.round(Number(shot && shot.frames) || n));
  return Array.from({ length: k }, (_, i) => ({ ...shot, phase: r1((i / k) * 1000) / 1000, frame: i }));
}

export const LOOKBOOK_REFERENCE_BODY = REF;

// ---- the editorial look of a shot (stills and the Lookbook; the workspace keeps its A-pose) ----

/** Arms 13 degrees from the body; swung 20 degrees forwards where the side seam must show. */
export const EDITORIAL_ARM_DEG = 9;
export const SIDE_FLEX_DEG = 6;
const hexRgb = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lumOf = (h) => { const [r, g, b] = hexRgb(h).map((v) => v / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const AREA = { bodice: 3, 'skirt-length': 4, 'trouser-leg': 4, 'skirt-base': 2, 'shorts-base': 1, sleeve: 2 };

/** A colour id (config.js FACE_COLOURS, else the luxe palette) or a hex -> hex, or null. */
function colourHex(c) {
  if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) return c;
  const hit = FACE_COLOURS.find((x) => x.id === c) || LUXE_COLOURS.find((x) => x.id === c);
  return hit ? hit.hex : null;
}
const METALS = ['chrome', 'holo', 'flow', 'silver', 'gold', 'lame', 'relief', 'thorn'];
const finishOf = (f) => (f && (f.finish || f.material || f.print)) || 'plain';

/** The colour that covers most of a look (side 1 of its pieces, weighted by the area they cover). */
export function dominantColour(look) {
  const w = new Map();
  for (const p of piecesOf(look)) {
    const c = p.faces && p.faces.side1 && p.faces.side1.colour;
    if (c) w.set(c, (w.get(c) || 0) + (AREA[p.kind] || 1));
  }
  let best = null;
  for (const [c, n] of w) if (!best || n > best[1]) best = [c, n];
  return (best && colourHex(best[0])) || '#8A9096';
}

/** The calm studio backdrops, [wall, floor] (the same tones as luxe-studio.js BACKDROPS). */
export const STUDIO_FIELDS = Object.freeze({
  stone: Object.freeze(['#EFE7DA', '#DED2BF']),
  greige: Object.freeze(['#E0D4C1', '#CBBBA2']),
  fog: Object.freeze(['#E6DFD4', '#D3C9BA']),
});
/** Gallery forms: a warm matte plaster, or an espresso satin form under pale cloth. */
export const FORM_TONES = Object.freeze({ plaster: '#AC9D87', espresso: '#3A322D' });

/**
 * How a look is shot editorially: on a calm seamless studio backdrop (pale warm stone; a deeper
 * greige when the look is pale, so ivory and champagne keep their edge; a cool fog when it is
 * mostly metal), on a plaster gallery form, or an espresso form when the top is pale and would
 * melt into plaster. Every field is light enough for the editorial pages' ink text. A capsule look
 * is always on the clay form and the stage field (one family of pictures across the site).
 */
export function editorialStyle(look) {
  // the capsule: always the warm clay form (#7E6A5E, the founder's medium figure) on the stage field
  if (capsuleUids(look)) return { field: CAPSULE_FIELD.slice(), mannequinTone: FORM_TONES.plaster };
  const dom = dominantColour(look);
  const pieces = piecesOf(look);
  const area = (pred) => pieces.filter(pred).reduce((t, p) => t + (AREA[p.kind] || 1), 0);
  const total = area(() => true) || 1;
  const metal = area((p) => METALS.includes(finishOf(p.faces && p.faces.side1))) / total;
  const L = lumOf(dom);
  const field = (metal > 0.45 ? STUDIO_FIELDS.fog : L > 0.5 ? STUDIO_FIELDS.greige : STUDIO_FIELDS.stone).slice();
  // the form shows beside the top (neck, shoulders, arms): its tone is set against the bodice
  const top1 = pieces.find((p) => p.kind === 'bodice');
  const tf = top1 && top1.faces && top1.faces.side1;
  const th = tf ? colourHex(tf.colour) : null;
  const paleTop = th && !METALS.includes(finishOf(tf)) && lumOf(th) > 0.5;
  const mannequinTone = FORM_TONES.plaster; // (one mannequin on every picture: the linen form)
  return { field, mannequinTone };
}

/**
 * The editorial pose for a shot: arms lowered; swung forwards for a side view or a detail from the
 * side or back. A shot that names its own pose has that.
 */
export function shotPose(shot) {
  if (shot && shot.pose && Number.isFinite(Number(shot.pose.armAngleDeg))) return { armAngleDeg: Number(shot.pose.armAngleDeg), armFwdDeg: Number(shot.pose.armFwdDeg) || 0 };
  const yaw = ((Number(shot && shot.yawDeg) || 0) % 360 + 360) % 360;
  const sideish = (yaw >= 50 && yaw <= 310) && Math.abs(yaw - 180) > 20;
  const flex = shot && (shot.id === 'side' || (shot.id === 'detail' && sideish));
  return { armAngleDeg: EDITORIAL_ARM_DEG, armFwdDeg: flex ? SIDE_FLEX_DEG : 0 };
}
