// One fixture per READY value (final plan 3.8, WP-0): a whole design (as the agent
// would write it) that sets that value, its target status and phase, and the
// shape3d.design skeleton the drafters must emit for that piece (design3d with no
// drafted sizes: size-dependent numbers are null or ratios of the join J).
//
// The drafters (WP-1, WP-2) and the renderer (WP-3) test against these files; the
// design-spec test checks they are up to date. Regenerate after a vocabulary change:
//   node studio/tests/fixtures/design/build-fixtures.mjs --write
import { writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { READY, VOCAB, KINDS, resolveCut, design3d, validateDesign, symmetricCut } from '../../../js/design-spec.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// The context a field needs before its value means anything.
const CONTEXT = {
  bodice: {
    'body.closure=wrap': { wrap: { side: 'right' } },
    'shoulder.standCm': { shoulder: { style: 'standing' } },
    'hem.frontCm': { hem: { shape: 'high-low', backCm: 15 } },
    'hem.backCm': { hem: { shape: 'high-low' } },
    'hem.dropCm': { hem: { shape: 'point' } },
    'hem.pointDeg': { hem: { shape: 'point', dropCm: 8 } },
    'asym.strapless': { asym: { side: 'right' } },
    'asym.hemCm': { asym: { side: 'left' } },
    'asym.neckDropCm': { asym: { side: 'left' } },
    'neck.heightCm': { neck: { style: 'funnel' } },
    'wrap.*': { body: { closure: 'wrap' } },
  },
  sleeve: {
    'sleeve.shape': { sleeve: { profile: 'custom' } },
    'sleeve.cuff.lenCm': { sleeve: { cuff: { type: 'band' } } },
    'sleeve.cuff.flare': { sleeve: { cuff: { type: 'flare' } } },
  },
  'skirt-base': {
    'pleats.count': { pleats: { style: 'knife' } }, 'pleats.depthCm': { pleats: { style: 'knife' } }, 'pleats.stitchedCm': { pleats: { style: 'knife' } },
  },
  'skirt-length': {
    'skirt.taper': { skirt: { silhouette: 'pencil' } },
    'skirt.suns': { skirt: { silhouette: 'circle' } },
    'skirt.godets': { skirt: { silhouette: 'godet' } },
    'skirt.tiers': { skirt: { silhouette: 'tiered' } },
    'hem.frontCm': { hem: { shape: 'high-low', backCm: 30 } },
    'hem.backCm': { hem: { shape: 'high-low' } },
    'hem.dropCm': { hem: { shape: 'handkerchief' } },
    'hem.pointDeg': { hem: { shape: 'point', dropCm: 12 } },
    'asym.hemCm': { asym: { side: 'left' } },
    'wrap.*': {},
  },
  'trouser-leg': {},
  'shorts-base': {},
};

// Sample numbers for '*' values (inside the range, away from the default).
const SAMPLE = {
  'body.flare': 1.3, 'neck.depthCm': 12, 'neck.backDepthCm': 10, 'neck.widthCm': 10, 'neck.heightCm': 8, 'neck.curve': 0.6,
  'shoulder.standCm': 7, 'hem.frontCm': -3, 'hem.backCm': 15, 'hem.dropCm': 9, 'hem.pointDeg': 30,
  'asym.hemCm': 12, 'asym.neckDropCm': 8, 'wrap.overlapCm': 22, 'cutouts.sizeCm': 9,
  'sleeve.shape': { elbow: 1.8, wrist: 0.7, hem: 1.4 }, 'sleeve.cuff.lenCm': 10, 'sleeve.cuff.flare': 1.7,
  'pleats.count': 20, 'pleats.depthCm': 2, 'pleats.stitchedCm': 12, 'slits.heightCm': 20,
  'skirt.extraCm': 5, 'skirt.taper': 0.78, 'skirt.suns': 1.5, 'skirt.godets': { count: 8, widthCm: 24, depthCm: 35 }, 'skirt.tiers': { count: 4, ruffle: 1.6 },
  'leg.shape': { knee: 0.9, hem: 1.6 }, 'leg.hemSplit': 8,
};
const SKIRT_LENGTH_SAMPLE = { 'hem.backCm': 45, 'hem.dropCm': 20, 'asym.hemCm': 30, 'slits.heightCm': 40 };

const COMPANION = { sleeve: 'bodice', 'skirt-length': 'skirt-base', 'trouser-leg': 'shorts-base' };
const FACES = { side1: { print: 'plain', colour: 'graphite' }, side2: { colour: 'black' } };

const merge = (a, b) => {
  const out = structuredClone(a);
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' ? merge(out[k], v) : structuredClone(v);
  return out;
};
function setIn(o, dotted, v) {
  const ks = dotted.split('.');
  let t = o;
  for (const k of ks.slice(0, -1)) { t[k] = t[k] || {}; t = t[k]; }
  t[ks[ks.length - 1]] = v;
}

function cutFor(kind, field, value) {
  const [sub, f] = field.split('.');
  const ctx = CONTEXT[kind];
  let cut = structuredClone(ctx[`${field}=${value}`] || ctx[field] || (sub === 'wrap' ? ctx['wrap.*'] : null) || {});
  const isList = VOCAB[sub].t === 'list';
  let v = value;
  if (value === '*') v = (kind === 'skirt-length' && SKIRT_LENGTH_SAMPLE[field] !== undefined) ? SKIRT_LENGTH_SAMPLE[field] : SAMPLE[field];
  else if (value === 'true') v = true;
  if (v === undefined) throw new Error(`no sample for ${kind} ${field}`);
  if (isList) {
    const item = { ...Object.fromEntries(Object.entries(VOCAB[sub].fields).map(([k, fd]) => [k, fd.def])), [f]: v };
    cut[sub] = [item];
  } else cut = merge(cut, (() => { const o = {}; setIn(o, field, v); return o; })());
  return cut;
}

export function buildFixtures() {
  const out = {};
  for (const kind of KINDS) {
    const list = [];
    for (const [field, values] of Object.entries(READY[kind])) {
      for (const [value, st] of Object.entries(values)) {
        const cut = cutFor(kind, field, value);
        const pieces = [];
        if (COMPANION[kind]) pieces.push({ kind: COMPANION[kind], faces: FACES });
        pieces.push({ kind, cut, faces: FACES });
        // the fixtures cover every vocabulary value, the one-sided ones included (saved and third-party
        // looks may carry them, and a visitor may ask for one by name): those are deliberate, so they
        // carry design.asymmetric and the validator keeps them, as it would for the visitor
        const oneSided = symmetricCut(kind, cut).levelled.length > 0;
        const design = {
          name: `Fixture ${kind}`.slice(0, 24),
          brief: { concept: `Fixture for ${kind} ${field} ${value}.`, silhouette: 'A test outline for the design spec contract.' },
          note: 'Fixture design. It sets one vocabulary value so the drafters and the renderer can be tested against it.',
          ...(oneSided ? { asymmetric: true } : {}),
          pieces,
        };
        const v = validateDesign('create', 'new', JSON.stringify(design), {});
        if (!v.ok) throw new Error(`fixture ${kind} ${field}=${value} does not validate: ${v.field}: ${v.reason}`);
        const index = v.look.pieces.findIndex((p) => p.kind === kind);
        const piece = v.look.pieces[index];
        list.push({
          id: `${kind}|${field}=${value}`, kind, field, value, status: st.status, phase: st.phase,
          design,
          expect: { pieceIndex: index, cut: piece.cut, resolved: resolveCut(kind, piece.cut), shape3dDesign: design3d(kind, resolveCut(kind, piece.cut), {}, 'medium') },
        });
      }
    }
    if (kind === 'shorts-base') {
      // the Standard fixes the shorts base but for its lap hem: one fixture with the plain cut
      const design = { name: 'Fixture shorts-base', brief: { concept: 'Fixture for the shorts base.', silhouette: 'A test outline for the design spec contract.' }, note: 'Fixture design. The shorts base has one cut field, its lap hem.', pieces: [{ kind, cut: {}, faces: FACES }] };
      const v = validateDesign('create', 'new', JSON.stringify(design), {});
      if (!v.ok) throw new Error(`fixture shorts-base does not validate: ${v.reason}`);
      list.push({ id: 'shorts-base|(no cut)', kind, field: null, value: null, status: 'D', phase: 'A', design, expect: { pieceIndex: 0, cut: {}, resolved: resolveCut(kind, {}), shape3dDesign: design3d(kind, resolveCut(kind, {}), {}, 'medium') } });
    }
    out[kind] = list;
  }
  return out;
}

export const fixtureFile = (kind) => path.join(HERE, `ready-${kind}.json`);

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const all = buildFixtures();
  if (process.argv.includes('--write')) {
    for (const [kind, list] of Object.entries(all)) writeFileSync(fixtureFile(kind), JSON.stringify(list, null, 1) + '\n');
    console.log(Object.entries(all).map(([k, l]) => `${k}: ${l.length}`).join(', '));
  } else console.log(JSON.stringify(Object.fromEntries(Object.entries(all).map(([k, l]) => [k, l.length]))));
}
