// check.mjs — does the shipped bake still match the studio code? (BUILD §1 #10, §7 3A accept)
//
//   node scripts/drape/check.mjs [studio/media/hero/drapes.json]
//
// Re-exports the body, bodice and mini bases of bands A and B from the current studio code (in
// memory) and compares their hashes with the manifest's; checks that every shipped file exists and
// matches its sha256. Exit 1 on any difference. The simulation itself is not re-run (it is not
// bit-reproducible across machines); the hashes prove the drapes were baked on today's colliders.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { exportBand } from './export-body.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/** [{what, ok, detail}] */
export function checkBake(manifestPath = path.join(ROOT, 'studio/media/hero/drapes.json')) {
  const out = [];
  const man = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const dir = path.dirname(manifestPath);
  for (const band of Object.keys(man.bands)) {
    const ex = exportBand(band, { checkSample: true });
    const h = ex.info.hashes;
    out.push({ what: `band ${band} body`, ok: h.body === man.hashes.body[band], detail: h.body.slice(0, 12) });
    out.push({ what: `band ${band} bodice`, ok: h.bodice === man.hashes.bodice[band], detail: h.bodice.slice(0, 12) });
    for (const side of ['left', 'right']) out.push({ what: `band ${band} base ${side}`, ok: h.base[side] === man.hashes.base[band][side], detail: h.base[side].slice(0, 12) });
  }
  const files = [...man.variants.filter((v) => v.url).map((v) => [v.key, v.url, v.sha256, v.bytes]), ...(man.clasp ? [['clasp', man.clasp.url, man.clasp.sha256, man.clasp.bytes]] : [])];
  for (const [what, url, sha, bytes] of files) {
    const p = path.join(dir, url);
    if (!fs.existsSync(p)) { out.push({ what: `${what} file`, ok: false, detail: `missing ${url}` }); continue; }
    const b = fs.readFileSync(p);
    const s = crypto.createHash('sha256').update(b).digest('hex');
    out.push({ what: `${what} file`, ok: s === sha && b.length === bytes && url.includes(sha.slice(0, 8)), detail: url });
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = checkBake(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  for (const r of res) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.what} ${r.detail}`);
  const bad = res.filter((r) => !r.ok).length;
  console.log(bad ? `${bad} check(s) failed: re-run the bake (bash scripts/drape/run.sh)` : 'the shipped bake matches the studio code');
  process.exit(bad ? 1 : 0);
}
