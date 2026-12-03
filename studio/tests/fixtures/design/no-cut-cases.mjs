// The draftModule cases pinned by no-cut-snapshot.json: every kind, every Standard
// option value, at bands A-F and made to measure, with no cut. A cut-free draft must
// stay byte-identical to the drafts before the design spec existed (final plan 3.8).
// Regenerate only on purpose (and say why):
//   node studio/tests/fixtures/design/no-cut-cases.mjs <dir holding js/garments/index.js> > studio/tests/fixtures/design/no-cut-snapshot.json
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

export const M = Object.freeze({ bust: 92, waist: 72, hip: 98, hipDepth: 20.5, height: 165 });
export const BANDS = ['A', 'B', 'C', 'D', 'E', 'F'];
export const OPTION_SETS = {
  'skirt-base': [{}],
  'shorts-base': [{}],
  bodice: [{}, ...['square', 'boat', 'high', 'v'].map((neckline) => ({ neckline }))],
  sleeve: [{}, ...['elbow', 'wrist'].flatMap((length) => ['straight', 'bell', 'bishop', 'puff'].map((shape) => ({ length, shape })))],
  'skirt-length': [{}, ...['knee', 'midi', 'maxi'].flatMap((length) => ['straight', 'a-line', 'flared'].map((shape) => ({ length, shape })))],
  'trouser-leg': [{}, ...['knee', 'ankle'].flatMap((length) => ['straight', 'wide', 'flared', 'balloon'].map((shape) => ({ length, shape })))],
};

export function* cases() {
  for (const [kind, sets] of Object.entries(OPTION_SETS)) {
    for (const options of sets) {
      for (const band of BANDS) yield { id: `${kind}|${band}|${JSON.stringify(options)}`, kind, input: { measurements: { ...M }, fit: { mode: 'band', band }, options: { ...options } } };
      yield { id: `${kind}|measure|${JSON.stringify(options)}`, kind, input: { measurements: { ...M }, options: { ...options } } };
    }
  }
}

export const hashOf = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 24);

export async function snapshot(draftModule) {
  const out = {};
  for (const c of cases()) out[c.id] = hashOf(draftModule(c.kind, c.input));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: node no-cut-cases.mjs <studio dir>'); process.exit(1); }
  const { draftModule } = await import(pathToFileURL(path.resolve(dir, 'js/garments/index.js')).href);
  process.stdout.write(JSON.stringify(await snapshot(draftModule), null, 1) + '\n');
}
