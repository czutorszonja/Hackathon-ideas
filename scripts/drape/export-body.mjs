// export-body.mjs — export what the Lode wrap drape is baked against, from the Studio's own code
// (BUILD §7 3A step 1). Nothing here is a copy of studio numbers: the body is the Studio's mannequin,
// the bodice and the mini base are built by garment-mesh.js exactly as the stage builds them
// (display 'luxe', the stage's girths), the wrap-zip half rings and the clasp post come from the
// built base, and the panel outline comes from garments/wrap.js exportOutline().
//
//   node scripts/drape/export-body.mjs --band A|B --out <dir>
//
// Writes, per band: mannequin.obj (A-pose, arms 30°, feet at y 0, the 7 cm heel pose; the loader
// lifts the figure by heelCm), bodice.obj, base-left.obj / base-right.obj (the base as drawn, flap
// included, for renders) and base-left-collider.obj / base-right-collider.obj (the base without its
// piped flap and tongue: the wrap's top edge lies under the flap), and info.json (body, profile,
// zip halves, post, outlines of the four variants, hashes). Coordinates: cm, Y up, facing +Z,
// x > 0 = the wearer's left.
//
// It fails when the luxe and workshop base surfaces differ by more than 0.01 cm (the bake must
// not depend on the display) or when the Studio's sample base differs from the one exported.
//
// Band A body = the display figure (the sample figure). Band B body = bandTopBody("B"): the top of
// band B in the standard's FIT_BANDS (bust, waist, hip at the band's upper limit), height 175 and
// hipDepth 20 like the display figure. The standard exports no such function; it is defined here.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { StudioPage } from '../../studio/js/app.js';
import { buildOutfit, bodyGirths } from '../../studio/js/garment-mesh.js';
import { makeMannequin, mannequinProfile } from '../../studio/js/mannequin.js';
import { DISPLAY_FIGURE } from '../../studio/js/display-figure.js';
import { LODE_DESIGN, SAMPLE_FIGURE } from '../../studio/js/hero.js';
import { exportOutline } from '../../studio/js/garments/wrap.js';
import { FIT_BANDS } from '../../studio/js/standard.js';

export const HEEL_CM = 7; // preview3d DISPLAY_HEEL_CM: the display figure stands on a 7 cm heel
export const SIDES = ['left', 'right'];
export const FULLNESS = ['shallow', 'deep'];
export const BASE_TOLERANCE_CM = 0.01;

/** The top of a band (FIT_BANDS upper limits), height and hipDepth of the display figure. */
export function bandTopBody(bandId) {
  const b = FIT_BANDS.find((x) => x.id === bandId);
  if (!b) throw new Error(`no band ${bandId}`);
  return { height: DISPLAY_FIGURE.heightCm, bust: b.bust[1], waist: b.waist[1], hip: b.hip[1], hipDepth: DISPLAY_FIGURE.hipDepth };
}

/** The body each band's drapes are baked on. */
export function bakeBody(band) {
  if (band === 'A') return { height: SAMPLE_FIGURE.heightCm, bust: SAMPLE_FIGURE.bust, waist: SAMPLE_FIGURE.waist, hip: SAMPLE_FIGURE.hip, hipDepth: SAMPLE_FIGURE.hipDepth };
  if (band === 'B') return bandTopBody('B');
  throw new Error(`bake bands are A and B, not ${band}`);
}

const r = (v, n = 4) => Number(v.toFixed(n));

/** OBJ text (positions rounded to 0.001 cm: the hash ignores floating-point noise below that). */
export function objText(name, positions, indices) {
  const L = [`# ${name} (SZUGAR studio, cm, Y up, +Z front, x>0 wearer-left)`, `o ${name}`];
  for (let i = 0; i < positions.length; i += 3) L.push(`v ${positions[i].toFixed(3)} ${positions[i + 1].toFixed(3)} ${positions[i + 2].toFixed(3)}`);
  for (let i = 0; i < indices.length; i += 3) L.push(`f ${indices[i] + 1} ${indices[i + 1] + 1} ${indices[i + 2] + 1}`);
  return L.join('\n') + '\n';
}
export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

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

/** A Studio page with the Lode look made (bodice, mini base with its wrap zip on `side`, and a wrap). */
function lodePage(body, side, fullness) {
  const page = new StudioPage();
  const sm = page.setMeasurements(body);
  if (sm && sm.ok === false) throw new Error(`measurements refused: ${sm.reason}`);
  const design = JSON.parse(JSON.stringify(LODE_DESIGN));
  design.pieces[1].cut = { ...design.pieces[1].cut, wrapZip: side };
  design.pieces[2].cut = { ...design.pieces[2].cut, gather: { side, fullness } };
  const res = page.makeDesign({ mode: 'create', scope: 'new', design: JSON.stringify(design) });
  if (!res.ok) throw new Error(`makeDesign failed: ${res.reason}`);
  return page;
}

/** The stage's build of drafts on a body (preview3d bodyParams + currentGirths). */
function stageBuild(drafts, body, display) {
  const params = { ...body, heightCm: body.height, heelCm: HEEL_CM };
  const prof = mannequinProfile(params);
  return { prof, params, res: buildOutfit(drafts, prof, { display, girths: bodyGirths({ params: prof.params }, 0) }) };
}

function maxDiff(a, b) {
  if (a.length !== b.length) return Infinity;
  let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i]));
  return m;
}

/**
 * Everything the bake needs for one band, in memory: { band, body, files: {name: text}, info }.
 * opts.checkSample (default true) also checks that the Studio's sample (loadSample) builds the same
 * left-side base as the one exported.
 */
export function exportBand(band, opts = {}) {
  const body = bakeBody(band);
  const files = {};
  const info = { band, body, heelCm: HEEL_CM, units: 'cm', axes: 'Y up, facing +Z, x > 0 = wearer-left', bases: {}, outlines: {}, hashes: { base: {}, baseCollider: {} } };
  let bodiceText = null;
  for (const side of SIDES) {
    const page = lodePage(body, side, 'shallow');
    const all = page.previewDrafts();
    const mini = all.filter((d) => d.kind === 'bodice' || d.kind === 'skirt-base');
    if (mini.length !== 2) throw new Error(`expected bodice and base, got ${all.map((d) => d.kind)}`);
    const L = stageBuild(mini, body, 'luxe');
    const W = stageBuild(mini, body, 'workshop');
    const bl = L.res.modules.find((m) => m.kind === 'skirt-base');
    const bw = W.res.modules.find((m) => m.kind === 'skirt-base');
    const surf = (m) => m.parts.find((p) => p.name === 'skirt-base') || m.parts[0];
    const dBase = maxDiff(surf(bl).positions, surf(bw).positions);
    if (!(dBase <= BASE_TOLERANCE_CM)) throw new Error(`band ${band} ${side}: luxe and workshop base surfaces differ by ${dBase} cm (> ${BASE_TOLERANCE_CM})`);
    const baseDraft = mini.find((d) => d.kind === 'skirt-base');
    if (baseDraft.band !== band) throw new Error(`band ${band} body drafts a band ${baseDraft.band} base`);
    if (side === 'left' && opts.checkSample !== false) {
      const sp = new StudioPage(); sp.setMeasurements(body);
      const s = sp.loadSample('hero'); if (!s.ok) throw new Error(`loadSample: ${s.reason}`);
      const sb = stageBuild(sp.previewDrafts(), body, 'luxe').res.modules.find((m) => m.kind === 'skirt-base');
      const dd = maxDiff(sb.mesh.positions, bl.mesh.positions);
      if (!(dd <= 1e-6)) throw new Error(`band ${band}: the Studio sample base differs from the exported base by ${dd} cm`);
    }
    // the base as drawn (flap, tongue) and as a collider (without them); the clasp trim for renders
    const drawn = merge(bl.parts);
    const coll = merge(bl.parts.filter((p) => p.name !== 'wrap-zip-flap' && p.name !== 'wrap-zip-tongue'));
    files[`base-${side}.obj`] = objText(`base-${side}`, drawn.positions, drawn.indices);
    files[`base-${side}-collider.obj`] = objText(`base-${side}-collider`, coll.positions, coll.indices);
    if (bl.trims.clasp) files[`clasp-placeholder-${side}.obj`] = objText(`clasp-placeholder-${side}`, Array.from(bl.trims.clasp.positions), Array.from(bl.trims.clasp.indices));
    info.hashes.base[side] = sha256(files[`base-${side}.obj`]);
    info.hashes.baseCollider[side] = sha256(files[`base-${side}-collider.obj`]);
    // the bodice is the same for both sides (the neckline is kept when the gather moves)
    const bod = L.res.modules.find((m) => m.kind === 'bodice');
    const bt = objText('bodice', Array.from(bod.mesh.positions), Array.from(bod.mesh.indices));
    if (bodiceText == null) bodiceText = bt;
    else if (bt !== bodiceText) throw new Error(`band ${band}: the bodice changed with the gather side`);
    let bodiceHemY = Infinity; for (let i = 1; i < bod.mesh.positions.length; i += 3) bodiceHemY = Math.min(bodiceHemY, bod.mesh.positions[i]);
    // the zip as built: two equal half polylines from the low point (front, back), the ring with
    // normals (from the low point over the front and round the back), the post and anchors
    const WZ = bl.wrapZip; const JR = bl.joinRings['wrap-zip'];
    const ring = WZ.ring.map((q) => ({ p: q.p.map((v) => r(v)), n: q.n.map((v) => r(v)), cloth: (q.cloth || q.p).map((v) => r(v)), s: r(q.s) }));
    let lowY = Infinity; let highY = -Infinity; for (const q of WZ.ring) { lowY = Math.min(lowY, q.p[1]); highY = Math.max(highY, q.p[1]); }
    const low = WZ.ring[0].p;
    info.bases[side] = {
      draftBand: baseDraft.band, zipLengthCm: r(WZ.length, 3), zipLengthStandardCm: baseDraft.shape3d.wrapZip.lengthCm,
      halves: { front: r(WZ.halves.front, 3), back: r(WZ.halves.back, 3) },
      front: JR.front.map((p) => p.map((v) => r(v))), back: JR.back.map((p) => p.map((v) => r(v))), ring, highIndex: WZ.highIndex,
      lowY: r(lowY, 3), highY: r(highY, 3), claspDeg: r((Math.atan2(low[2], low[0]) * 180) / Math.PI, 2),
      post: { pos: WZ.post.p.map((v) => r(v)), normal: WZ.post.n.map((v) => r(v)), aboveLowCm: r(WZ.post.p[1] - low[1], 3) },
      anchors: bl.anchors.map((a) => ({ id: a.id, point: a.point.map((v) => r(v)), normal: a.normal.map((v) => r(v)) })),
      baseBottomY: r(bl.bottomY, 3), baseTopY: r(bl.topY, 3), luxeWorkshopMaxDiffCm: dBase, bodiceHemY: r(bodiceHemY, 3),
      fit: { bodice: bod.fit.status, base: bl.fit.status },
    };
    if (!info.profile) {
      const P = L.prof;
      info.profile = { heightCm: P.heightCm, waistY: r(P.waistY, 3), hipY: r(P.hipY, 3), kneeY: r(P.kneeY, 3), crotchY: P.crotchY != null ? r(P.crotchY, 3) : null };
      const geo = makeMannequin(L.params);
      const mp = Array.from(geo.attributes.position.array); const mi = Array.from(geo.index.array);
      files['mannequin.obj'] = objText('mannequin', mp, mi);
      info.liftCm = geo.userData.liftCm || 0;
      info.measurements = { ...L.prof.params };
    }
    // the four variants' panel outlines (the drafter is the single source)
    for (const fullness of FULLNESS) {
      const pg = fullness === 'shallow' ? page : lodePage(body, side, fullness);
      const wrap = pg.previewDrafts().find((d) => d.kind === 'wrap-extension');
      if (!wrap) throw new Error(`band ${band} ${side} ${fullness}: the wrap is not worn`);
      if (wrap.band !== band) throw new Error(`band ${band}: the wrap is drafted for band ${wrap.band}`);
      const o = exportOutline(wrap);
      info.outlines[`${side}-${fullness}`] = { ...o, band: wrap.band, summary: wrap.summary };
    }
  }
  files['bodice.obj'] = bodiceText;
  info.hashes.body = sha256(files['mannequin.obj']);
  info.hashes.bodice = sha256(bodiceText);
  return { band, body, files, info };
}

function main() {
  const a = process.argv.slice(2);
  const get = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const band = get('--band', 'A');
  const out = path.resolve(get('--out', `scratch/drape-work/${band}`));
  fs.mkdirSync(out, { recursive: true });
  const t = Date.now();
  const ex = exportBand(band);
  for (const [k, v] of Object.entries(ex.files)) fs.writeFileSync(path.join(out, k), v);
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(ex.info, null, 1));
  const z = ex.info.bases.left;
  console.log(`band ${band}: body ${JSON.stringify(ex.body)}; zip ${z.zipLengthCm} cm (standard ${z.zipLengthStandardCm}), halves ${z.halves.front}/${z.halves.back}, y ${z.lowY}..${z.highY}, post +${z.post.aboveLowCm} cm; bodice ${z.fit.bodice}; luxe/workshop base diff ${z.luxeWorkshopMaxDiffCm} cm; ${Object.keys(ex.files).length} files in ${Date.now() - t} ms -> ${out}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
