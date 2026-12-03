// Export the studio's own display mannequin, skirt base and current wrap skirt-length to OBJ,
// plus the skirt base's hem join ring (the zip line) as JSON. Body coordinates: cm, Y up,
// feet at y = 0 (heel lift NOT applied), facing +Z, x > 0 = wearer's left.
// node export-body.mjs [height bust waist hip hipDepth] [tag]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { StudioPage } from '../../../../../studio/js/app.js';
import { ReferenceStore } from '../../../../../studio/js/references.js';
import { buildOutfit as buildLuxe } from '../../../../luxe/studio/js/garment-mesh.js';
import { buildOutfit as buildMain } from '../../../../../studio/js/garment-mesh.js';
const buildOutfit = process.env.ENGINE === 'main' ? buildMain : buildLuxe;
import { makeMannequin, mannequinProfile } from '../../../../luxe/studio/js/mannequin.js';
import { DISPLAY_FIGURE } from '../../../../luxe/studio/js/display-figure.js';
import { completeMeasurements } from '../../../../../studio/js/standard.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, '..', 'mesh');
const a = process.argv.slice(2);
const body = a.length >= 5
  ? { height: +a[0], bust: +a[1], waist: +a[2], hip: +a[3], hipDepth: +a[4] }
  : { height: DISPLAY_FIGURE.heightCm, bust: DISPLAY_FIGURE.bust, waist: DISPLAY_FIGURE.waist, hip: DISPLAY_FIGURE.hip, hipDepth: DISPLAY_FIGURE.hipDepth };
const tag = (process.env.TAGSUFFIX ? '' : '') + (a[5] || `b${body.height}-${body.bust}-${body.waist}-${body.hip}`);
const HEEL = 7; // preview3d DISPLAY_HEEL_CM

function writeObj(file, positions, indices, name) {
  const L = [`# ${name}`, `o ${name}`];
  for (let i = 0; i < positions.length; i += 3) L.push(`v ${positions[i].toFixed(4)} ${positions[i + 1].toFixed(4)} ${positions[i + 2].toFixed(4)}`);
  for (let i = 0; i < indices.length; i += 3) L.push(`f ${indices[i] + 1} ${indices[i + 1] + 1} ${indices[i + 2] + 1}`);
  fs.writeFileSync(file, L.join('\n') + '\n');
}

const page = new StudioPage({ references: new ReferenceStore({ storage: null }) });
const sm = page.setMeasurements(body);
if (sm && sm.ok === false) { console.error('measurements refused', JSON.stringify(sm).slice(0, 300)); process.exit(1); }
const design = { name: 'DRAPE-PROBE', note: 'n.', brief: { concept: 'c', silhouette: 's' }, pieces: [
  { kind: 'bodice', cut: { body: { length: 'waist', fit: 'bodycon' }, neck: { style: 'strapless' }, asym: { side: 'right', strapless: true } }, drape: 'crisp' },
  { kind: 'skirt-base', cut: {} },
  { kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette: process.env.SIL || 'straight', ...(process.env.FOLDS === 'default' ? {} : { folds: process.env.FOLDS || 'gathered' }) }, wrap: { overlapCm: 20, side: 'right' }, asym: { side: 'left', hemCm: 20 } }, drape: 'fluid' }] };
const r = page.makeDesign({ mode: 'create', scope: 'new', design: JSON.stringify(design) });
if (!r.ok) { console.error('makeDesign failed', JSON.stringify(r).slice(0, 400)); process.exit(1); }
const m = completeMeasurements(page.measurements).measurements;
const params = { ...m, heightCm: m.height, heelCm: HEEL };
const prof = mannequinProfile(params);
const geo = makeMannequin(params);
const P = geo.attributes.position.array; const I = geo.index.array;
writeObj(path.join(OUT, `mannequin-${tag}.obj`), P, I, 'mannequin');
const res = buildOutfit(page.previewDrafts(), prof, process.env.DISPLAY === 'plain' ? {} : { display: 'luxe' });
const info = { body, measurements: m, heelCm: HEEL, liftCm: geo.userData.liftCm, profile: geo.userData.profile, parts: geo.userData.parts.map((p) => p.name), modules: [] };
for (const mod of res.modules) {
  const mp = mod.mesh.positions; const n = mp.length / 3;
  let minY = Infinity; let maxY = -Infinity;
  for (let i = 0; i < n; i++) { minY = Math.min(minY, mp[3 * i + 1]); maxY = Math.max(maxY, mp[3 * i + 1]); }
  const fname = `${mod.kind}-${tag}.obj`;
  writeObj(path.join(OUT, fname), mp, mod.mesh.indices, mod.kind);
  const e = { kind: mod.kind, file: fname, verts: n, tris: mod.mesh.indices.length / 3, minY, maxY, fit: mod.fit && mod.fit.status, says: (mod.fit && mod.fit.message || '').slice(0, 220) };
  if (mod.joinRings) {
    e.joinRings = {};
    for (const [k, jr] of Object.entries(mod.joinRings)) {
      const row = Array.from(jr.row || []);
      let per = 0; const c = row.length / 3;
      for (let j = 0; j < c; j++) { const q = (j + 1) % c; per += Math.hypot(row[3 * q] - row[3 * j], row[3 * q + 2] - row[3 * j + 2]); }
      e.joinRings[k] = { y: jr.y, circ: jr.circ, drawnPerimeter: per, row };
    }
  }
  info.modules.push(e);
  console.log(mod.kind, n, 'verts', 'y', minY.toFixed(1), maxY.toFixed(1), e.fit, e.joinRings ? Object.entries(e.joinRings).map(([k, v]) => `${k}: y ${(v.y ?? NaN).toFixed(1)} circ ${v.circ} drawn ${v.drawnPerimeter.toFixed(1)} pts ${v.row.length / 3}`).join('; ') : '');
}
// girth samples of the body around the skirt zone (for later scaling notes)
info.girths = {};
for (let y = Math.round(prof.waistY); y >= Math.round(prof.kneeY); y -= 4) info.girths[y] = +prof.sampleGirth(y).toFixed(1);
fs.writeFileSync(path.join(OUT, `info-${tag}.json`), JSON.stringify(info, null, 1));
console.log('profile', JSON.stringify(geo.userData.profile), 'lift', geo.userData.liftCm);
