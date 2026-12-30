// The drape library is an offline tool (BUILD-CAPSULE §1.9 #9, package C1C): Blender stays off the
// sites. Every script in scripts/drape-library parses (node --check), none reads the retired drape
// code or data (hero.js, wrap.js, drapes.json), no site file references the library, the method-B
// scripts are copied without caches, renders, logs or machine paths, and the old drape outputs are
// gone. The export runs on the Studio's own capsule code.
// Run from the repository root: node --test scripts/tests/drape-library.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIB = path.join(ROOT, 'scripts/drape-library');
const SIM = path.join(LIB, 'capsule-sim');
const TEXT = /\.(m?js|cjs|json|html?|css|md|txt|hocon|toml|ya?ml|py|sh|svg|webmanifest)$|(^|\/)_headers$|(^|\/)_redirects$/;

/** Every file under dir (relative to ROOT), skipping node_modules and .git. */
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name === '.git') continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else out.push(path.relative(ROOT, p));
  }
  return out;
}
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const libFiles = () => walk(LIB);

test('every .mjs and .cjs in the drape library passes node --check', () => {
  const scripts = libFiles().filter((f) => /\.(mjs|cjs)$/.test(f));
  assert.ok(scripts.length >= 4, `${scripts.length} scripts: ${scripts.join(', ')}`);
  for (const f of ['scripts/drape-library/export-body.mjs', 'scripts/drape-library/quantize.mjs', 'scripts/drape-library/capsule-sim/export-scene.cjs', 'scripts/drape-library/capsule-sim/probe-scene.cjs']) {
    assert.ok(scripts.includes(f), `${f} is there`);
  }
  for (const f of scripts) {
    const r = spawnSync(process.execPath, ['--check', path.join(ROOT, f)], { encoding: 'utf8' });
    assert.equal(r.status, 0, `${f}: ${r.stderr}`);
  }
});

test('no library script imports hero.js, wrap.js or drapes.json, or names the retired drape work', () => {
  for (const f of libFiles().filter((x) => TEXT.test(x))) {
    const src = read(f);
    for (const bad of ['hero.js', 'wrap.js', 'drapes.json', 'prepared-drapes', 'scripts/drape/']) {
      assert.ok(!src.includes(bad), `${f} mentions ${bad}`);
    }
    assert.doesNotMatch(src, /(^|[^a-z])lode([^a-z]|$)|LODE_|wrap-extension|wrap-zip|wrapZip|clasp/i, `${f} carries a retired name`);
  }
  // the export is built from the capsule's own data and the stage's own builders
  const exp = read('scripts/drape-library/export-body.mjs');
  assert.match(exp, /from '\.\.\/\.\.\/studio\/js\/capsule\.js'/);
  assert.match(exp, /from '\.\.\/\.\.\/studio\/js\/garment-mesh\.js'/);
  assert.match(exp, /from '\.\.\/\.\.\/studio\/js\/mannequin\.js'/);
});

test('no site file references the drape library', () => {
  const hits = [];
  for (const dir of ['studio', 'fabric-shop']) {
    for (const f of walk(path.join(ROOT, dir)).filter((x) => TEXT.test(x))) {
      if (read(f).includes('drape-library')) hits.push(f);
    }
  }
  assert.deepEqual(hits, []);
});

test('capsule-sim holds the method-B scripts only: no caches, renders, logs, debug files or machine paths', () => {
  const want = ['compose.py', 'export-scene.cjs', 'garment.py', 'glb.py', 'lowers.py', 'meshslice.py', 'plot_pieces.py', 'preview.py', 'probe-scene.cjs', 'render.py', 'sim.py', 'sleeves.py'];
  assert.deepEqual(fs.readdirSync(SIM).sort(), want);
  for (const f of libFiles()) {
    assert.doesNotMatch(f, /(__pycache__|\/cache\/|\/renders?\/|\/logs?\/|\/export\/|\/scenes\/|\/dbg|\.(npz|glb|obj|png|jpe?g|log|blend)$)/, `${f} should not be committed`);
    if (!TEXT.test(f)) continue;
    const src = read(f);
    assert.doesNotMatch(src, /\/home\/|\/tmp\/claude|\/Users\/|[A-Z]:\\\\/, `${f} has a machine-specific absolute path`);
    assert.doesNotMatch(src, /process\.env\.WT\b/, `${f} needs a worktree variable`);
  }
});

test('the README says the library is offline and never loaded by a site', () => {
  const md = read('scripts/drape-library/README.md');
  assert.match(md, /offline only/i);
  assert.match(md, /Never loaded by a site/);
  for (const f of ['export-body.mjs', 'render_qa.py', 'sheet.py', 'render-qa.sh', 'quantize.mjs', 'capsule-sim/', 'sim.py']) assert.ok(md.includes(f), `README names ${f}`);
});

test('the retired drape outputs and tooling are gone', () => {
  for (const p of ['scripts/drape', 'studio/media/hero/drapes', 'studio/media/hero/drapes.json', 'docs/hero/drape', 'docs/hero/refs/branch-object.png', 'docs/hero/refs/hip-drape-study.png', 'docs/archive/hero/drape', 'docs/archive/hero/refs/branch-object.png', 'docs/archive/hero/refs/hip-drape-study.png', 'studio/samples/hero-walkthrough.json']) {
    assert.ok(!fs.existsSync(path.join(ROOT, p)), `${p} still exists`);
  }
  const media = path.join(ROOT, 'studio/media/hero');
  if (fs.existsSync(media)) assert.deepEqual(fs.readdirSync(media).filter((f) => /^clasp\..*\.glb$/.test(f)), []);
  for (const f of ['drape_wrap.py', 'make_clasp.py', 'make_refs.py', 'manifest.mjs', 'check.mjs', 'run.sh', 'cfg']) {
    assert.ok(!fs.existsSync(path.join(LIB, f)), `${f} was not carried over`);
  }
});

test('export-body exports the display figure and a named capsule piece as the stage builds it', async () => {
  const { exportPiece, wornWith, objText } = await import('../drape-library/export-body.mjs');
  assert.deepEqual(wornWith('n-midi'), ['n-mini', 'n-tee', 'n-midi'], 'a length goes on the mini, under the crew top');
  assert.deepEqual(wornWith('n-sleeves'), ['n-tee', 'n-mini', 'n-sleeves'], 'sleeves go on the crew top');
  assert.deepEqual(wornWith('n-wide'), ['n-shorts', 'n-tee', 'n-wide'], 'legs go on the shorts');
  assert.deepEqual(wornWith('n-waistcoat'), ['n-mini', 'n-waistcoat']);
  assert.deepEqual(wornWith('n-knee', ['n-waistcoat', 'n-mini']), ['n-waistcoat', 'n-mini', 'n-knee']);
  assert.throws(() => wornWith('n-nope'), /no capsule piece "n-nope"/);
  assert.equal(objText('x', [0, 1, 2], [0, 0, 0]), '# x (SZUGAR studio, cm, Y up, +Z front, x>0 wearer-left)\no x\nv 0.000 1.000 2.000\nf 1 1 1\n');
  const ex = exportPiece('n-midi', { face: 'side2' });
  assert.deepEqual(Object.keys(ex.files).sort(), ['mannequin.obj', 'n-midi.obj', 'pattern.json', 'worn-n-mini.obj', 'worn-n-tee.obj']);
  const p = ex.info.piece;
  assert.deepEqual([p.uid, p.name, p.kind, p.faceOut, p.colour], ['n-midi', 'Midi length', 'skirt-length', 'side2', 'caramel']);
  assert.match(p.hex, /^#[0-9A-F]{6}$/i);
  assert.ok(p.bottomY < p.topY, 'the length has a height');
  assert.ok(ex.info.worn.find((w) => w.uid === 'n-mini').bottomY <= p.topY + 1, 'the length hangs from the mini');
  assert.equal(ex.info.offline, true);
  assert.equal(JSON.parse(ex.files['pattern.json']).kind, 'skirt-length');
  assert.ok(ex.files['mannequin.obj'].split('\n').filter((l) => l.startsWith('v ')).length > 1000, 'the figure is the stage mannequin');
});
