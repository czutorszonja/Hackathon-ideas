// quantize.mjs — pack baked GLBs small (offline; scripts/drape-library/README.md): weld,
// KHR_mesh_quantization (positions 14-bit, normals 8-bit, UVs 12-bit; no Draco, three's GLTFLoader
// reads it natively), content-hashed names. Nothing on the sites loads what this writes: the GLBs are
// for the bake's own QA renders and comparisons.
//
//   NODE_PATH=<tools>/node_modules node scripts/drape-library/quantize.mjs <in-dir> <out-dir>
//
// Reads every <in-dir>/*.glb; writes <out-dir>/<stem>.<sha8>.glb (older hashed copies of the same
// stem are removed) and <out-dir>/quantized.json ({stem: {file, bytes, sha256, rawBytes}}).
// The tools install outside the repo: npm ci --prefix <tools> (package.json in this folder).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(path.join(process.env.NODE_PATH || process.cwd(), 'x.js'));
const load = async (name) => {
  try { return await import(name); } catch { return import(require.resolve(name, { paths: (process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean) })); }
};
const { NodeIO } = await load('@gltf-transform/core');
const { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { weld, quantize, dedup, prune } = await load('@gltf-transform/functions');

const [work, media] = process.argv.slice(2);
if (!work || !media) { console.error('usage: quantize.mjs <in-dir> <out-dir>'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

async function pack(inp, opts) {
  const doc = await io.read(inp);
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) {
    const uv = p.getAttribute('TEXCOORD_0'); if (!uv) continue;
    const a = uv.getArray(); for (let i = 0; i < a.length; i++) a[i] = Math.min(1, Math.max(0, a[i])); uv.setArray(a);
  }
  await doc.transform(dedup(), weld(), quantize(opts), prune());
  return Buffer.from(await io.writeBinary(doc));
}

function put(dir, stem, buf) {
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) if (new RegExp(`^${stem.replace(/[.-]/g, '\\$&')}\\.[0-9a-f]{8}\\.glb$`).test(f)) fs.unlinkSync(path.join(dir, f));
  const h = sha(buf); const name = `${stem}.${h.slice(0, 8)}.glb`;
  fs.writeFileSync(path.join(dir, name), buf);
  return { file: name, bytes: buf.length, sha256: h };
}

const out = {};
for (const f of fs.readdirSync(work).filter((x) => x.endsWith('.glb')).sort()) {
  const stem = f.slice(0, -4);
  const inp = path.join(work, f);
  const buf = await pack(inp, { quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 });
  const r = put(media, stem, buf);
  out[stem] = { ...r, rawBytes: fs.statSync(inp).size };
  console.log(stem, fs.statSync(inp).size, '->', r.bytes, r.file);
}
fs.mkdirSync(media, { recursive: true });
fs.writeFileSync(path.join(media, 'quantized.json'), JSON.stringify(out, null, 1));
