// The prepared-drapes manifest, contract C9 (BUILD §5, package 3A): schema, the shipped files and
// their hashes, and every QA gate of §7 3A recorded and met by each variant marked "prepared".
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(ROOT, 'studio/media/hero');
const MAN = path.join(DIR, 'drapes.json');
const man = JSON.parse(fs.readFileSync(MAN, 'utf8'));
const KEYS = [];
for (const b of ['A', 'B']) for (const s of ['left', 'right']) for (const f of ['shallow', 'deep']) KEYS.push(`${b}-${s}-${f}`);

/** The JSON chunk of a GLB. */
function glbJson(file) {
  const b = fs.readFileSync(file);
  assert.equal(b.readUInt32LE(0), 0x46546c67, `${path.basename(file)} is a GLB`);
  assert.equal(b.readUInt32LE(4), 2);
  const len = b.readUInt32LE(12);
  assert.equal(b.readUInt32LE(16), 0x4e4f534a);
  return JSON.parse(b.subarray(20, 20 + len).toString('utf8'));
}

test('manifest schema (C9): version, units, transform, hashes, bands, eight variants, clasp', () => {
  assert.equal(man.version, 1);
  assert.equal(man.units, 'm');
  assert.deepEqual(man.transform, { scale: 100, heelCm: 7 });
  assert.match(man.sourceCommit, /^[0-9a-f]{40}$/);
  assert.equal(man.studioDirty, false, 'baked from committed studio code');
  for (const k of ['body', 'bodice', 'base']) assert.ok(man.hashes[k] && man.hashes[k].A && man.hashes[k].B, `hashes.${k}`);
  for (const b of ['A', 'B']) {
    for (const s of ['left', 'right']) assert.match(man.hashes.base[b][s], /^[0-9a-f]{64}$/);
    const f = man.bands[b].figure;
    assert.ok(f && f.height === 175 && f.hipDepth === 20, `band ${b} figure`);
  }
  assert.deepEqual(man.bands.A.figure, { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 });
  assert.deepEqual(man.bands.B.figure, { height: 175, bust: 96, waist: 78, hip: 104, hipDepth: 20 });
  assert.deepEqual(man.variants.map((v) => v.key).sort(), KEYS.slice().sort());
  for (const v of man.variants) {
    assert.ok(['prepared', 'simplified', 'concept'].includes(v.rendering), `${v.key} rendering`);
    assert.equal(v.key, `${v.band}-${v.side}-${v.fullness}`);
  }
  assert.ok(man.clasp && man.clasp.url && Array.isArray(man.clasp.nodes));
  assert.deepEqual(man.clasp.nodes, ['plate', 'plaque']);
});

test('shipped files: they exist, match bytes and sha256, carry the sha in their name, and nothing else is in drapes/', () => {
  const listed = new Set();
  for (const v of man.variants.filter((x) => x.url)) {
    const p = path.join(DIR, v.url); listed.add(path.basename(p));
    assert.ok(fs.existsSync(p), v.url);
    const b = fs.readFileSync(p);
    assert.equal(b.length, v.bytes);
    assert.equal(crypto.createHash('sha256').update(b).digest('hex'), v.sha256);
    assert.match(v.url, new RegExp(`^drapes/wrap-${v.key}\\.${v.sha256.slice(0, 8)}\\.glb$`));
    assert.ok(v.bytes <= 200000, `${v.key}: ${v.bytes} bytes`);
  }
  for (const f of fs.readdirSync(path.join(DIR, 'drapes'))) assert.ok(listed.has(f), `unlisted file drapes/${f}`);
  const c = fs.readFileSync(path.join(DIR, man.clasp.url));
  assert.equal(crypto.createHash('sha256').update(c).digest('hex'), man.clasp.sha256);
  assert.match(man.clasp.url, new RegExp(`^clasp\\.${man.clasp.sha256.slice(0, 8)}\\.glb$`));
  assert.ok(c.length >= 2000 && c.length <= 15000, `clasp ${c.length} bytes`);
});

test('GLBs: quantized (KHR_mesh_quantization, no Draco), positions, normals and pattern UVs; the clasp has plate and plaque nodes', () => {
  for (const v of man.variants.filter((x) => x.url)) {
    const j = glbJson(path.join(DIR, v.url));
    assert.ok((j.extensionsUsed || []).includes('KHR_mesh_quantization'), `${v.key} quantized`);
    assert.ok(!(j.extensionsUsed || []).includes('KHR_draco_mesh_compression'));
    const prim = j.meshes[0].primitives[0];
    for (const a of ['POSITION', 'NORMAL', 'TEXCOORD_0']) assert.ok(a in prim.attributes, `${v.key} ${a}`);
    const tris = j.accessors[prim.indices].count / 3;
    assert.ok(tris >= 7500 && tris <= 9500, `${v.key}: ${tris} triangles`);
    assert.equal(v.topEdge, 'uv.v==0');
    assert.ok(v.uvScaleCm.u > 100 && v.uvScaleCm.v === 60);
  }
  const cj = glbJson(path.join(DIR, man.clasp.url));
  const names = cj.nodes.map((n) => n.name);
  assert.ok(names.includes('plate') && names.includes('plaque'), names.join(','));
});

test('QA gates of every prepared variant (BUILD §7 3A), recorded in the manifest', () => {
  const prepared = man.variants.filter((v) => v.rendering === 'prepared');
  assert.ok(prepared.length >= 4, `${prepared.length} prepared variants`);
  assert.ok(prepared.some((v) => v.key === 'A-left-shallow'), 'the sample drape (A-left-shallow) is prepared');
  for (const v of prepared) {
    const q = v.qa; const k = v.key;
    assert.deepEqual(q.gateFailures, [], k);
    assert.equal(q.body.inside, 0, `${k}: cloth inside the body`);
    assert.equal(q.base.inside, 0, `${k}: cloth inside the base`);
    assert.ok(q.body.minDistCm >= 0.3, `${k}: body clearance ${q.body.minDistCm}`);
    assert.ok(q.base.minDistCm >= 0.15, `${k}: base clearance ${q.base.minDistCm}`);
    assert.ok(q.stretch.p95BelowSeamBand <= 1.02, `${k}: p95 stretch ${q.stretch.p95BelowSeamBand}`);
    assert.ok(Math.abs(q.attachedEdgeCm - v.zip.lengthCm) <= 1.5, `${k}: attached edge ${q.attachedEdgeCm} vs ${v.zip.lengthCm}`);
    assert.equal(q.aboveBodiceHem, 0, `${k}: above the bodice hem`);
    assert.ok(q.zipBandNormalsOut >= 0.95, `${k}: zip band normals ${q.zipBandNormalsOut}`);
    assert.ok(q.hem.lowerUnderGatherCm >= 12, `${k}: hem only ${q.hem.lowerUnderGatherCm} cm lower under the gather`);
    assert.ok(Math.abs(v.zip.halves[0] - v.zip.halves[1]) <= 0.3, `${k}: zip halves ${v.zip.halves}`);
    assert.ok(Math.abs(v.lengths.front - v.lengths.back) <= 0.5, `${k}: front ${v.lengths.front} vs back ${v.lengths.back}`);
    assert.equal(v.patternLengths.front, v.patternLengths.back);
    assert.ok(v.post.aboveLowCm >= 2, `${k}: post`);
    if (v.fullness === 'deep') assert.ok(q.deepVsShallowAreaPct >= 6, `${k}: deep vs shallow ${q.deepVsShallowAreaPct}%`);
    assert.match(v.sim.tunedBy, /eye/);
  }
  // the timebox: a variant that missed a gate is not shipped; it keeps its QA record and the reason
  for (const v of man.variants.filter((x) => x.rendering !== 'prepared')) {
    assert.ok(!v.url, `${v.key} is ${v.rendering} and must not ship a GLB`);
    assert.ok(v.reason || (v.qa && v.qa.gateFailures.length), `${v.key} is ${v.rendering} with a recorded reason`);
  }
  for (const v of man.variants.filter((x) => x.fullness === 'deep' && x.qa)) assert.equal(typeof v.qa.deepVsShallowAreaPct, 'number', `${v.key}: deep vs shallow measured`);
});
