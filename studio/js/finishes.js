// finishes.js — the cloth finishes a design may name on each face (design spec v2, Fit Standard 0.2
// looks). Pure data, no DOM; the design spec, the hero look and the stage read it.
//
// A finish is how the face of the cloth is made and how it moves, never a colour: the colours stay
// config.js FACE_COLOURS. Every id except `matte` names a relief tile in luxe-materials.js
// (FABRIC_FINISHES); `matte` is the plain face with no relief (the workshop look).
//
//   side1 (the outer face) may use any finish;
//   side2 (the plain face) is a plain colour in matte, satin or crepe.
//
// `drape` is the cloth behaviour the finish usually brings (design spec DRAPES): duchess holds
// its shape, lame and satin fall, crepe sits between. A design still names its drape itself.

export const FINISHES = Object.freeze([
  Object.freeze({ id: 'matte', name: 'Matte', drape: 'medium', sheen: 0, words: 'a plain matte face' }),
  Object.freeze({ id: 'lame', name: 'Lamé', drape: 'fluid', sheen: 0.9, metallic: true, words: 'a fluid metallic lamé' }),
  Object.freeze({ id: 'satin', name: 'Satin', drape: 'fluid', sheen: 0.6, words: 'a soft satin' }),
  Object.freeze({ id: 'duchess', name: 'Duchess satin', drape: 'crisp', sheen: 0.55, words: 'a crisp duchess satin that holds its shape' }),
  Object.freeze({ id: 'crepe', name: 'Crepe', drape: 'medium', sheen: 0.1, words: 'a fine wool crepe' }),
  Object.freeze({ id: 'leather', name: 'Leather', drape: 'crisp', sheen: 0.25, words: 'a smooth leather' }),
]);

export const FINISH_IDS = Object.freeze(FINISHES.map((f) => f.id));
export const SIDE2_FINISHES = Object.freeze(['matte', 'satin', 'crepe']);
export const DEFAULT_FINISH = 'matte';

/** The finish record for an id, or null. */
export function finishOf(id) {
  return FINISHES.find((f) => f.id === id) || null;
}

/** A known finish id for a face, else the default; side 2 keeps to SIDE2_FINISHES. */
export function normalizeFinish(id, side = 'side1') {
  const ok = side === 'side2' ? SIDE2_FINISHES : FINISH_IDS;
  return ok.includes(id) ? id : DEFAULT_FINISH;
}
