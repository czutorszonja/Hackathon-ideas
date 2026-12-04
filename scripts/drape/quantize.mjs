// quantize.mjs — the baked GLBs as shipped (BUILD §7 3A step 4): weld, KHR_mesh_quantization
// (positions 14-bit, normals 8-bit, UVs 12-bit; no Draco, three's GLTFLoader reads it natively),
// content-hashed names.
//
//   NODE_PATH=scratch/drape-tools/node_modules node scripts/drape/quantize.mjs <drape-work> <studio/media/hero>
//
// Reads <work>/{A,B}/out/wrap-<key>.glb and <work>/clasp.glb; writes
// <media>/drapes/wrap-<key>.<sha8>.glb and <media>/clasp.<sha8>.glb (older hashed copies of the same
// names are removed) and <work>/quantized.json for manifest.mjs.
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
if (!work || !media) { console.error('usage: quantize.mjs <drape-work> <studio/media/hero>'); process.exit(1); }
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

const out = { wraps: {}, clasp: null };
for (const band of ['A', 'B']) {
  const d = path.join(work, band, 'out');
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter((x) => /^wrap-[AB]-(left|right)-(shallow|deep)\.glb$/.test(x)).sort()) {
    const key = f.slice(5, -4);
    const inp = path.join(d, f);
    const buf = await pack(inp, { quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12 });
    const r = put(path.join(media, 'drapes'), `wrap-${key}`, buf);
    out.wraps[key] = { ...r, url: `drapes/${r.file}`, rawBytes: fs.statSync(inp).size };
    console.log(key, fs.statSync(inp).size, '->', r.bytes, r.file);
  }
}
const cl = path.join(work, 'clasp.glb');
if (fs.existsSync(cl)) {
  const buf = await pack(cl, { quantizePosition: 14, quantizeNormal: 8 });
  const r = put(media, 'clasp', buf);
  out.clasp = { ...r, url: r.file, rawBytes: fs.statSync(cl).size };
  console.log('clasp', fs.statSync(cl).size, '->', r.bytes, r.file);
}
fs.writeFileSync(path.join(work, 'quantized.json'), JSON.stringify(out, null, 1));
