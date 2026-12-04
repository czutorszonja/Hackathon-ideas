// manifest.mjs — studio/media/hero/drapes.json, contract C9 (BUILD §5), from the bake's outputs.
//
//   node scripts/drape/manifest.mjs <drape-work> studio/media/hero/drapes.json
//
// Reads <work>/{A,B}/info.json (export-body.mjs), <work>/{A,B}/out/<key>.json (drape_wrap.py) and
// <work>/quantized.json (quantize.mjs). A variant whose QA gates failed is listed with rendering
// "simplified" (the Studio then shows the procedural wrap with the "Simplified preview" line) and its
// GLB is not shipped; one that passed is "prepared". Adds the cross-variant gate: the deep front silhouette at least 6%
// larger than the shallow one (same camera), per band and side.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const [work, outFile] = process.argv.slice(2);
if (!work || !outFile) { console.error('usage: manifest.mjs <drape-work> <drapes.json>'); process.exit(1); }
const J = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const q = J(path.join(work, 'quantized.json'));
const git = (...a) => { try { return execFileSync('git', a, { cwd: here, encoding: 'utf8' }).trim(); } catch { return null; } };
// the commit of the studio code the bake was exported from (the last commit that touched studio/)
const sourceCommit = git('log', '-1', '--format=%H', '--', '../../studio');
const studioDirty = !!git('status', '--porcelain', '--', '../../studio/js');

const bands = {}; const hashes = { body: {}, bodice: {}, base: {} };
const variants = [];
for (const band of ['A', 'B']) {
  const ip = path.join(work, band, 'info.json');
  if (!fs.existsSync(ip)) continue;
  const info = J(ip);
  bands[band] = { figure: info.body, liftCm: info.liftCm, profile: info.profile, bodiceFit: info.bases.left.fit.bodice };
  hashes.body[band] = info.hashes.body; hashes.bodice[band] = info.hashes.bodice;
  hashes.base[band] = { ...info.hashes.base };
  for (const side of ['left', 'right']) for (const fullness of ['shallow', 'deep']) {
    const key = `${band}-${side}-${fullness}`;
    const rp = path.join(work, band, 'out', `${key}.json`);
    const glb = q.wraps[key];
    if (!fs.existsSync(rp) || !glb) { variants.push({ key, band, side, fullness, rendering: 'concept', reason: 'not baked' }); continue; }
    const r = J(rp);
    const B = info.bases[side];
    variants.push({
      key, band, side, fullness, url: glb.url, bytes: glb.bytes, sha256: glb.sha256,
      zip: { lengthCm: r.zip.lengthCm, halves: r.zip.halves, lowY: r.zip.lowY, highY: r.zip.highY, claspDeg: r.zip.claspDeg },
      topEdge: 'uv.v==0', uvScaleCm: r.uvScaleCm,
      post: { pos: B.post.pos, normal: B.post.normal, aboveLowCm: B.post.aboveLowCm },
      lengths: r.lengths, patternLengths: r.patternLengths,
      pleats: r.pattern.pleats, pickupCm: r.pattern.pickupCm, topCutCm: r.pattern.topCutCm, flareDeg: r.pattern.flareDeg,
      qa: { ...r.qa, gateFailures: r.gateFailures.slice() }, sim: { ...r.sim, mesh: r.mesh }, timing: r.timing,
      rendering: r.gateFailures.length ? 'simplified' : 'prepared',
    });
  }
}
// shallow vs deep: front silhouette area, same camera
for (const v of variants) {
  if (v.fullness !== 'deep' || !v.qa) continue;
  const s = variants.find((x) => x.band === v.band && x.side === v.side && x.fullness === 'shallow');
  if (!s || !s.qa) continue;
  const pct = Math.round(((v.qa.frontAreaCm2 - s.qa.frontAreaCm2) / s.qa.frontAreaCm2) * 1000) / 10;
  v.qa.deepVsShallowAreaPct = pct;
  if (pct < 6) { v.qa.gateFailures.push(`deep front silhouette only ${pct}% larger than shallow (< 6%)`); v.rendering = 'simplified'; }
}
// only the passing variants ship (BUILD §7 3A timebox): a simplified one keeps its QA record, but its
// GLB is not listed and is removed from drapes/ (its raw bake stays in <work>/<band>/out for the sheets)
for (const v of variants) {
  if (v.rendering === 'prepared' || !v.url) continue;
  const f = path.join(path.dirname(outFile), v.url);
  if (fs.existsSync(f)) fs.unlinkSync(f);
  v.bakedSha256 = v.sha256; delete v.url; delete v.bytes; delete v.sha256;
}
const man = {
  version: 1,
  what: 'Prepared drapes of the Lode wrap: offline Blender cloth (bpy 5.3) on the Studio\'s own mannequin, bodice and mini base. Settings tuned by eye on the QA sheets, not measured from a fabric.',
  sourceCommit, studioDirty,
  units: 'm', unitsNote: 'GLB positions in metres (scale x100 to studio cm); every other length here is in cm; Y up, facing +Z, x > 0 = wearer-left; feet at y 0 (the loader lifts the figure and the drape by heelCm)',
  transform: { scale: 100, heelCm: 7 },
  hashes,
  bands,
  variants,
  clasp: q.clasp ? { url: q.clasp.url, bytes: q.clasp.bytes, sha256: q.clasp.sha256, nodes: ['plate', 'plaque'],
    frame: 'origin at the post foot on the base cloth (post.pos); +Z out along post.normal; +Y up; +X along the curved seam towards the front. On a wearer-right gather that is a plain rotation; on a wearer-left gather it is a mirror (determinant -1: scale X by -1), so the branches always run forwards. The plaque node is lifted along +Z by 0.75 cm over the wrap tabs when the wrap is on, 0.42 cm over the flap end when it is off; the plate is not lifted',
    sizeCm: { plaque: [5.5, 3.3], thickness: [0.25, 0.6] } } : null,
};
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(man, null, 1) + '\n');
console.log(`wrote ${outFile}: ${variants.length} variants (${variants.filter((v) => v.rendering === 'prepared').length} prepared), source ${sourceCommit}${studioDirty ? ' (studio/js dirty!)' : ''}`);
