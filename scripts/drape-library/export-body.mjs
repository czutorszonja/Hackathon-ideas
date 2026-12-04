// export-body.mjs — export, from the Studio's own code, what an offline Blender bake drapes against:
// the display figure (the Studio's mannequin, standing on the stage's heel) and one named capsule
// piece (studio/js/capsule.js), built by garment-mesh.js exactly as the stage builds it, with the
// pieces it is worn with and its 2D pattern as the drafter cuts it.
//
// OFFLINE TOOL ONLY (scripts/drape-library/README.md): no site loads anything this writes.
//
//   node scripts/drape-library/export-body.mjs --piece n-midi [--face side1|side2]
//        [--with n-tee,n-mini] [--display luxe|workshop] --out <dir>
//
// --piece   a capsule uid (n-tee, n-waistcoat, n-sleeves, n-elbow, n-bell, n-mini, n-knee, n-midi,
//           n-shorts, n-bermuda, n-trouser, n-wide)
// --with    the other pieces worn (default: the base the piece zips onto plus the opening look's
//           crew top and mini where they fit); every worn piece must be a capsule piece
// --face    the face out on the named piece (default side1)
//
// Writes: mannequin.obj (the display figure, feet at y 0 on the 7 cm heel pose; the loader lifts the
// figure by liftCm), <uid>.obj (the named piece as drawn), worn-<uid>.obj for each other worn piece
// (context and colliders), pattern.json (the named piece's draft: outlines, edges, darts, notches,
// grainlines) and info.json (body, profile, pieces, faces with their swatch hex, hashes).
// Coordinates: cm, Y up, facing +Z, x > 0 = the wearer's left.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { StudioPage } from '../../studio/js/app.js';
import { buildOutfit, bodyGirths, setProofCut } from '../../studio/js/garment-mesh.js';
import { makeMannequin, mannequinProfile } from '../../studio/js/mannequin.js';
import { CAPSULE_PIECES, CAPSULE_START, pieceByUid } from '../../studio/js/capsule.js';
import { FACE_COLOURS } from '../../studio/js/config.js';

export const HEEL_CM = 7; // preview3d DISPLAY_HEEL_CM: the display figure stands on a 7 cm heel
/** The base each extension kind zips onto (assembly.js BASE_OF, by capsule group). */
const BASE_GROUP = { sleeve: 'top', 'skirt-length': 'skirt-base', 'trouser-leg': 'shorts-base' };
const SLOT = { top: 'top', 'skirt-base': 'lower', 'shorts-base': 'lower' };

const r = (v, n = 4) => Number(v.toFixed(n));
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

/** OBJ text (positions rounded to 0.001 cm: a hash then ignores floating-point noise below that). */
export function objText(name, positions, indices) {
  const L = [`# ${name} (SZUGAR studio, cm, Y up, +Z front, x>0 wearer-left)`, `o ${name}`];
  for (let i = 0; i < positions.length; i += 3) L.push(`v ${positions[i].toFixed(3)} ${positions[i + 1].toFixed(3)} ${positions[i + 2].toFixed(3)}`);
  for (let i = 0; i < indices.length; i += 3) L.push(`f ${indices[i] + 1} ${indices[i + 1] + 1} ${indices[i + 2] + 1}`);
  return L.join('\n') + '\n';
}

/** Merge parts ({positions, indices}) into one mesh. */
function merge(parts) {
  let n = 0; const P = []; const I = [];
  for (const p of parts) {
    for (const v of p.positions) P.push(v);
    for (const i of p.indices) I.push(i + n);
    n += p.positions.length / 3;
  }
  return { positions: P, indices: I };
}

/**
 * The pieces worn with `uid`: the explicit list, or the base it zips onto (the crew top for
 * sleeves, the mini for a length, the shorts for legs) plus the opening look's crew top and mini in
 * the slots still free. Returns uids in a stable order, the named piece included.
 */
export function wornWith(uid, withList = null) {
  const piece = pieceByUid(uid);
  if (!piece) throw new Error(`no capsule piece "${uid}" (one of ${CAPSULE_PIECES.map((p) => p.uid).join(', ')})`);
  let uids;
  if (withList && withList.length) uids = [...withList];
  else {
    uids = [];
    const baseGroup = BASE_GROUP[piece.group];
    const base = baseGroup ? CAPSULE_PIECES.find((p) => p.group === baseGroup && (baseGroup !== 'top' || p.uid === 'n-tee')) : null;
    if (base) uids.push(base.uid);
    const slots = new Set([piece, base].filter(Boolean).map((p) => SLOT[p.group]).filter(Boolean));
    for (const s of CAPSULE_START) { const p = pieceByUid(s); if (!slots.has(SLOT[p.group])) { uids.push(s); slots.add(SLOT[p.group]); } }
  }
  for (const u of uids) if (!pieceByUid(u)) throw new Error(`no capsule piece "${u}"`);
  return [...new Set([...uids.filter((u) => u !== uid), uid])];
}

/** The hex of a face colour id (config.js FACE_COLOURS). */
const hexOf = (id) => (FACE_COLOURS.find((c) => c.id === id) || {}).hex || null;

/** A draft as the bake reads it: kind, cut, joins and each pattern piece's geometry. */
function patternOf(d) {
  return JSON.parse(JSON.stringify({
    kind: d.kind, uid: d.uid, band: d.band, faceOut: d.faceOut, summary: d.summary, shape3d: d.shape3d, cut: d.cut, joins: d.joins,
    pieces: (d.pieces || []).map((p) => ({ id: p.id, name: p.name, copies: p.copies, onFold: p.onFold, fabric: p.fabric, cut: p.cut,
      outline: p.outline, cutLine: p.cutLine, darts: p.darts, notches: p.notches, edges: p.edges, grainline: p.grainline, markers: p.markers, bbox: p.bbox })),
  }));
}

/**
 * Everything one export needs, in memory: { files: {name: text}, info }.
 * opts: { face: 'side1'|'side2', with: [uid], display: 'luxe'|'workshop' }.
 */
export function exportPiece(uid, opts = {}) {
  const face = opts.face === 'side2' ? 'side2' : 'side1';
  const display = opts.display === 'workshop' ? 'workshop' : 'luxe';
  const uids = wornWith(uid, opts.with);
  const page = new StudioPage();
  const res = page.loadSample('capsule', { wear: uids.map((u) => ({ uid: u, face: u === uid ? face : 'side1' })) });
  if (!res || !res.ok) throw new Error(`loadSample: ${res && res.reason}`);
  const drafts = page.previewDrafts();
  const m = page.measurements;
  const params = { ...m, heightCm: m.height, heelCm: HEEL_CM };
  const prof = mannequinProfile(params);
  // the capsule draw path (the method-A tailoring), as the stage draws every all-capsule look
  setProofCut(true);
  let out;
  try { out = buildOutfit(drafts, prof, { display, girths: bodyGirths({ params: prof.params }, 0) }); } finally { setProofCut(false); }
  const uidOf = (mod) => (drafts[mod.draftIndex] || {}).uid;
  const files = {};
  const info = {
    tool: 'scripts/drape-library/export-body.mjs', offline: true, units: 'cm', axes: 'Y up, facing +Z, x > 0 = wearer-left',
    heelCm: HEEL_CM, display, measurements: { ...m }, piece: null, worn: [], hashes: {},
  };
  const geo = makeMannequin(params);
  files['mannequin.obj'] = objText('mannequin', Array.from(geo.attributes.position.array), Array.from(geo.index.array));
  info.liftCm = geo.userData.liftCm || 0;
  info.profile = { heightCm: prof.heightCm, waistY: r(prof.waistY, 3), hipY: r(prof.hipY, 3), kneeY: r(prof.kneeY, 3), crotchY: prof.crotchY != null ? r(prof.crotchY, 3) : null };
  info.hashes.body = sha256(files['mannequin.obj']);
  for (const mod of out.modules) {
    const u = uidOf(mod);
    const p = pieceByUid(u);
    const mesh = merge(mod.parts);
    const name = u === uid ? `${u}.obj` : `worn-${u}.obj`;
    files[name] = objText(u, mesh.positions, mesh.indices);
    const faceOut = u === uid ? face : 'side1';
    const faces = p ? { side1: p.faces.side1.colour, side2: p.faces.side2.colour } : {};
    const row = {
      uid: u, name: p ? p.name : mod.label, kind: mod.kind, file: name, faceOut,
      colour: faces[faceOut] || null, hex: hexOf(faces[faceOut]), faces: Object.fromEntries(Object.entries(faces).map(([k, v]) => [k, { colour: v, hex: hexOf(v) }])),
      topY: r(mod.topY, 3), bottomY: r(mod.bottomY, 3), fit: mod.fit && mod.fit.status, rendering: mod.rendering,
    };
    info.hashes[u] = sha256(files[name]);
    if (u === uid) info.piece = row; else info.worn.push(row);
  }
  if (!info.piece) throw new Error(`${uid} was not drawn (unrendered: ${JSON.stringify(out.unrendered || [])})`);
  const d = drafts.find((x) => x.uid === uid);
  files['pattern.json'] = JSON.stringify(patternOf(d), null, 1);
  return { files, info };
}

function main() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const uid = get('--piece', 'n-tee');
  const withList = get('--with', '') ? get('--with', '').split(',').map((s) => s.trim()).filter(Boolean) : null;
  const out = path.resolve(get('--out', `drape-work/${uid}`));
  fs.mkdirSync(out, { recursive: true });
  const t = Date.now();
  const ex = exportPiece(uid, { face: get('--face', 'side1'), with: withList, display: get('--display', 'luxe') });
  for (const [k, v] of Object.entries(ex.files)) fs.writeFileSync(path.join(out, k), v);
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(ex.info, null, 1));
  const p = ex.info.piece;
  console.log(`${p.name} (${p.uid}, ${p.kind}) ${p.faceOut} ${p.colour} ${p.hex}; worn with ${ex.info.worn.map((w) => w.uid).join(', ') || 'nothing'}; y ${p.bottomY}..${p.topY}; fit ${p.fit}; ${Object.keys(ex.files).length + 1} files in ${Date.now() - t} ms -> ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
