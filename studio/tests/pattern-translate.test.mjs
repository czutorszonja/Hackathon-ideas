// Pattern translation for the browser pattern engine (WP-7): the audit's six cases, the translation rules on the
// design spec's final field names, the engine client's consent and refusals (with a fake worker), and the
// hosting rules (vendored files, _headers, worker isolation). The engine itself runs in `npm run test:engine`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { translatePiece, translateLook, tieredSkirtToRecipe, sleeveRings, draftBody, REASONS, ENGINE_LABEL } from '../js/pattern-translate.js';
import { createPatternEngine, pickFiles, readReport, CONSENT_TEXT } from '../js/pattern-engine.js';
import { AUDIT_CASES, AUDIT_BODY, STUDIO_CASES } from '../../scripts/engine-check.mjs';
import { headersProblems } from '../../scripts/set-origins.mjs';
import { JOINS } from '../js/standard.js';

const STUDIO = join(dirname(fileURLToPath(import.meta.url)), '..');
const MTM = { bust: 91, waist: 74, hip: 99, height: 166, hipDepth: 20.5 };

// The engine inputs the audit saved on 2 December (scratch/design-agent/pyodide/out-translate/<case>/input.json).
// Two changes since: body.fit 'oversize' is now 'oversized', so that title says "oversized"; and the cutting note says
// "2 fabrics" (26 Dec 2026).
const SAVED = {
  "bodice-tailored": {"title":"SZUGAR bodice, band C, fitted","measurements":{"body":"women","bust":106,"waist":88,"hip":114,"back_length":41,"hip_depth":21,"arm_length":59,"ease":{"bust":6}},"shaping":"princess","fit":{"side_ease":0.5,"arm_drop":1.5},"length":{"below_waist":21},"front":{"extension":2},"collar":{"type":"stand","h_cb":5,"h_cf":4.5},"sleeve":{"type":"one-piece","length":59,"hem":24,"ease":2.5},"shoulder":{"extend":2,"pad":1.5}},
  "bodice-draped": {"title":"SZUGAR bodice, band C, oversize","measurements":{"body":"women","bust":106,"waist":88,"hip":114,"back_length":41,"hip_depth":21,"arm_length":59,"ease":{"bust":20}},"shaping":"boxy","fit":{"side_ease":4,"arm_drop":5,"neck_drop":18},"length":{"below_waist":21},"front":{"extension":0},"collar":{"type":"none"},"sleeve":{"type":"kimono","length":70,"hem":40,"slope":40,"underarm_drop":18,"gusset":0},"shoulder":{"extend":6}},
  "bodice-waist": {"title":"SZUGAR bodice, band C, relaxed","measurements":{"body":"women","bust":106,"waist":88,"hip":114,"back_length":41,"hip_depth":21,"arm_length":59,"ease":{"bust":14}},"shaping":"boxy","fit":{"side_ease":2,"arm_drop":1.5},"length":{"below_waist":0},"front":{"extension":1.5},"collar":{"type":"funnel","h_cb":8,"h_cf":7,"funnel":4},"sleeve":{"type":"none"}},
  "bodice-crop": {"title":"SZUGAR bodice, band C, relaxed","measurements":{"body":"women","bust":106,"waist":88,"hip":114,"back_length":41,"hip_depth":21,"arm_length":59,"ease":{"bust":14}},"shaping":"boxy","fit":{"side_ease":2,"arm_drop":1.5},"length":{"below_waist":-6},"front":{"extension":1.5},"collar":{"type":"funnel","h_cb":8,"h_cf":7,"funnel":4},"sleeve":{"type":"none"}},
  "sleeve-lantern": {"title":"SZUGAR sleeve extension, band C, join 40 cm","size":"band C","pieces":[{"name":"Sleeve","cut":"2x (pair), 2 fabrics: face 1 + face 2","allowance":1,"allowances":{"5":2},"outline":[{"name":"R0","p":[20,0]},{"name":"R1","p":[22,12]},{"name":"R2","p":[35,24]},{"name":"R3","p":[22,36]},{"name":"R4","p":[10.5,46]},{"name":"R5","p":[10.5,50]},{"name":"L5","p":[-10.5,50]},{"name":"L4","p":[-10.5,46]},{"name":"L3","p":[-22,36]},{"name":"L2","p":[-35,24]},{"name":"L1","p":[-22,12]},{"name":"L0","p":[-20,0]}],"notches":[{"edge":11,"t":0.5}],"grain":[[0,2],[0,48]]}],"seams":[["Sleeve","R0","R1","Sleeve","L0","L1"],["Sleeve","R1","R2","Sleeve","L1","L2"],["Sleeve","R2","R3","Sleeve","L2","L3"],["Sleeve","R3","R4","Sleeve","L3","L4"],["Sleeve","R4","R5","Sleeve","L4","L5"]]},
  "skirt-length-pleated": {"title":"SZUGAR skirt length, band C, join 124 cm","size":"band C","pieces":[{"name":"Join strip","cut":"2x on fold (zip tape carrier)","allowance":1,"fold":[3],"outline":[{"name":"cf_top","p":[0,0]},{"name":"side_top","p":[31,0]},{"name":"side_low","p":[31,4]},{"name":"cf_low","p":[0,4]}]},{"name":"Panel","cut":"2x on fold (front, back), 2 fabrics","allowance":1,"allowances":{"2":2},"fold":[3],"outline":[{"name":"cf_top","p":[0,0]},{"name":"side_top","p":[62,0]},{"name":"side_hem","p":[65,45]},{"name":"cf_hem","p":[0,45]}],"grain":[[20.666666666666668,3],[20.666666666666668,42]]}],"seams":[["Panel","cf_top","side_top","Join strip","cf_low","side_low",{"ease":1,"why":"knife pleats at the join, 2:1"}]]},
};

test('the six audit cases build the saved engine inputs, on the final field names', () => {
  assert.equal(AUDIT_CASES.length, 6);
  for (const c of AUDIT_CASES) {
    const want = JSON.parse(JSON.stringify(SAVED[c.name]).replace('band C, oversize"', 'band C, oversized"'));
    assert.equal(JSON.stringify(c.build()), JSON.stringify(want), c.name);
  }
});

test('measurements are required; bases and trouser legs stay with the studio', () => {
  assert.deepEqual(translatePiece('sleeve', { sleeve: { profile: 'lantern' } }, { measurements: { bust: 90 } }), { ok: false, kind: 'sleeve', reason: REASONS.measurements });
  for (const kind of ['skirt-base', 'shorts-base', 'trouser-leg']) assert.equal(translatePiece(kind, {}, { measurements: MTM }).reason, REASONS.studioOnly);
});

test('engine features are engine-drafted; fully drafted pieces are studio-drafted, engine-checked', () => {
  const m = { measurements: MTM };
  // the studio's ring drafter drafts every sleeve profile (READY D), so the engine only checks them
  assert.equal(translatePiece('sleeve', { sleeve: { profile: 'lantern' } }, m).method, 'studio-drafted, engine-checked');
  assert.equal(translatePiece('sleeve', { sleeve: { profile: 'bell' } }, m).method, 'studio-drafted, engine-checked');
  assert.equal(translatePiece('bodice', { body: { lines: 'princess' } }, m).method, 'engine-drafted');
  assert.equal(translatePiece('bodice', { neck: { style: 'boat' } }, m).method, 'studio-drafted, engine-checked');
  assert.equal(translatePiece('skirt-length', { skirt: { silhouette: 'tiered' } }, m).method, 'engine-drafted');
  assert.equal(translatePiece('skirt-length', { skirt: { silhouette: 'pencil' } }, m).method, 'studio-drafted, engine-checked');
  const r = translatePiece('bodice', { body: { lines: 'princess' } }, m);
  assert.equal(r.label, ENGINE_LABEL);
  assert.match(ENGINE_LABEL, /cut it twice for the two faces/);
  assert.match(ENGINE_LABEL, /zip join, lacing and tabs are not included/);
});

test('refusals are plain and honest', () => {
  const m = { measurements: MTM };
  assert.equal(translatePiece('bodice', { neck: { style: 'halter' } }, m).reason, REASONS.unsupported);
  assert.equal(translatePiece('bodice', { neck: { style: 'strapless' } }, m).reason, REASONS.unsupported);
  assert.equal(translatePiece('bodice', { asym: { side: 'right', strapless: true } }, m).reason, REASONS.unsupported);
  assert.equal(translatePiece('skirt-length', { asym: { side: 'left', hemCm: 20 } }, m).reason, REASONS.unsupported);
  assert.equal(translatePiece('skirt-length', { wrap: { overlapCm: 18, side: 'left' } }, m).reason, REASONS.wrap);
  assert.equal(translatePiece('bodice', { hem: { shape: 'high-low', backCm: 30 } }, m).reason, REASONS.hemShape);
  assert.equal(translatePiece('skirt-length', { skirt: { silhouette: 'circle' } }, m).reason, REASONS.circle);
  assert.equal(REASONS.declined, 'You chose not to download the pattern engine');
  assert.equal(REASONS.unsupported, 'The engine cannot draft halter, strapless, one-shoulder or asymmetric hems yet');
});

test('sleeves start at the Standard sleeve join and follow the cut profile', () => {
  const body = draftBody(MTM, { mode: 'measure' });
  const J = JOINS.sleeve.circumferenceForBand(body.band);
  const t = translatePiece('sleeve', { sleeve: { profile: 'custom', shape: { elbow: 1.0, wrist: 1.6, hem: 2.0 } } }, { measurements: MTM });
  const out = t.jobs[0].input.pieces[0].outline;
  assert.equal(out[0].p[0] * 2, J, 'the top edge is the join');
  const rings = sleeveRings({ sleeve: { profile: 'custom', shape: { elbow: 1.0, wrist: 1.6, hem: 2.0 } } }, body, J);
  assert.equal(rings.at(-1).circ, Math.round(J * 2.0 * 10) / 10);
  assert.equal(rings.length, 4);
  assert.ok(rings.every((r, i) => i === 0 || r.d > rings[i - 1].d), 'rings go down the arm');
  assert.equal(t.jobs[0].input.seams.length, rings.length - 1);
});

test('tiered skirt lengths use the tier recipe: a band at the join, gathered tiers with stated ease', () => {
  const r = tieredSkirtToRecipe(AUDIT_BODY, { mode: 'band', band: 'auto' }, { lengthCm: 60, count: 3, ruffle: 1.5 });
  const names = r.pieces.map((p) => p.name);
  assert.deepEqual(names, ['Join strip', 'Band', 'Tier 1', 'Tier 2', 'Tier 3']);
  const J = JOINS['skirt-length'].circumferenceForBand(draftBody(AUDIT_BODY, { mode: 'band', band: 'auto' }).band);
  assert.equal(r.pieces[0].outline[1].p[0], Math.round((J / 4) * 10) / 10);
  for (const s of r.seams.slice(1)) assert.ok(Math.abs(s[6].ease - 0.5) < 0.06 && /gathered tier/.test(s[6].why), JSON.stringify(s));
  const height = r.pieces.slice(1).reduce((n, p) => n + p.outline[2].p[1], 0);
  assert.ok(Math.abs(height - 60) < 0.5, `tiers add up to the length (${height})`);
  const t = translatePiece('skirt-length', { skirt: { silhouette: 'tiered', tiers: { count: 4, ruffle: 2 } } }, { measurements: MTM });
  assert.equal(t.jobs[0].input.pieces.filter((p) => /^Tier/.test(p.name)).length, 4);
});

test('pencil and trumpet skirt lengths get a knee point; pleated folds state 2:1 ease at the join', () => {
  const p = translatePiece('skirt-length', { skirt: { silhouette: 'pencil', length: 'maxi' } }, { measurements: MTM }).jobs[0].input;
  const panel = p.pieces.find((x) => x.name === 'Panel');
  assert.ok(panel.outline.some((pt) => pt.name === 'side_knee'));
  assert.deepEqual(panel.fold, [panel.outline.length - 1]);
  const q = translatePiece('skirt-length', { skirt: { silhouette: 'a-line', folds: 'pleated' } }, { measurements: MTM }).jobs[0].input;
  assert.equal(q.seams[0][6].ease, 1);
});

test('translateLook marks whether the engine is needed and keeps piece indexes', () => {
  const look = [{ kind: 'bodice', cut: { neck: { style: 'boat' } } }, { kind: 'skirt-length', cut: { skirt: { silhouette: 'tiered' } } }, { kind: 'skirt-base', cut: {} }];
  const all = translateLook(look, { measurements: MTM });
  assert.equal(all.needsEngine, true);
  assert.deepEqual(all.pieces.map((p) => p.index), [0, 1, 2]);
  const one = translateLook(look, { measurements: MTM, index: 0 });
  assert.equal(one.needsEngine, false);
  assert.equal(one.pieces.length, 1);
});

test('the engine-check case table covers engine features, checks and refusals', () => {
  assert.ok(STUDIO_CASES.length >= 20);
  const methods = new Set(STUDIO_CASES.map((c) => { const t = translatePiece(c.kind, c.cut, { measurements: c.measurements, fit: c.fit }); return t.ok ? t.method : 'refused'; }));
  assert.deepEqual([...methods].sort(), ['engine-drafted', 'refused', 'studio-drafted, engine-checked']);
  for (const c of STUDIO_CASES.filter((x) => x.expectRefusal)) assert.equal(translatePiece(c.kind, c.cut, { measurements: c.measurements }).reason, c.expectRefusal, c.name);
});

// --- The client, with a fake worker ---------------------------------------------------------------------

class FakeWorker {
  static made = 0;
  constructor(url, opts) { FakeWorker.made++; this.url = String(url); this.opts = opts; this.onmessage = null; }
  postMessage(msg) {
    const reply = (data) => setTimeout(() => this.onmessage && this.onmessage({ data }), 0);
    reply({ id: msg.id, type: 'progress', stage: 'download', loaded: 100, total: 1000 });
    if (msg.input && msg.input.title === 'fail') reply({ id: msg.id, type: 'result', ok: false, code: 99, report: 'AssertionError', files: {}, reason: 'The pattern engine could not draft this piece (AssertionError).' });
    else reply({ id: msg.id, type: 'result', ok: true, code: 0, ms: 5, report: 'Seams: lengths match within 1 mm or declared ease, 2 seams, failures: 0', files: { 'pattern.svg': '<svg/>', 'pattern_x.dxf': 'DXF', 'seams_x.md': '|', 'clo3d/pattern.svg': '<svg/>', 'pieces_x.json': '{}' } });
  }
  terminate() { this.dead = true; }
}

test('declined consent returns the plain reason and starts no worker', async () => {
  FakeWorker.made = 0;
  let asked = null;
  const e = createPatternEngine({ WorkerImpl: FakeWorker, confirm: async (c) => { asked = c; return false; } });
  const r = await e.draft({ pieces: [{ kind: 'bodice', cut: { body: { lines: 'princess' } } }], measurements: MTM });
  assert.deepEqual(r, { ok: false, reason: REASONS.declined });
  assert.equal(FakeWorker.made, 0);
  assert.equal(asked.megabytes, 6);
  assert.equal(asked.text, CONSENT_TEXT);
  assert.match(CONSENT_TEXT, /about 6 MB/);
});

test('no download is offered for pieces the studio drafts fully, or without measurements', async () => {
  FakeWorker.made = 0;
  let asks = 0;
  const e = createPatternEngine({ WorkerImpl: FakeWorker, confirm: async () => { asks++; return true; } });
  assert.deepEqual(await e.draft({ pieces: [{ kind: 'trouser-leg', cut: {} }], measurements: MTM }), { ok: false, reason: REASONS.studioOnly });
  assert.deepEqual(await e.draft({ pieces: [{ kind: 'sleeve', cut: { sleeve: { profile: 'bell' } } }], measurements: MTM }), { ok: false, reason: REASONS.studioOnly });
  assert.deepEqual(await e.draft({ pieces: [{ kind: 'sleeve', cut: { sleeve: { profile: 'lantern' } } }], measurements: MTM }), { ok: false, reason: REASONS.studioOnly });
  assert.deepEqual(await e.draft({ pieces: [{ kind: 'bodice', cut: { body: { lines: 'princess' } } }], measurements: {} }), { ok: false, reason: REASONS.measurements });
  assert.equal(asks, 0);
  assert.equal(FakeWorker.made, 0);
});

test('consent is asked once; drafts return the asked format and the seam line; a failing job is ok:false', async () => {
  FakeWorker.made = 0;
  let asks = 0;
  const stages = [];
  const e = createPatternEngine({ WorkerImpl: FakeWorker, confirm: async () => { asks++; return true; }, onProgress: (p) => stages.push(p.stage) });
  const look = [{ kind: 'bodice', cut: { body: { lines: 'princess' } } }, { kind: 'sleeve', cut: { sleeve: { profile: 'bell' } } }];
  const a = await e.draft({ pieces: look, measurements: MTM, format: 'svg' });
  assert.equal(a.ok, true);
  assert.equal(a.pieces.length, 1, 'only the engine piece unless check is asked');
  assert.deepEqual(Object.keys(a.pieces[0].files).sort(), ['pattern.svg', 'seams_x.md']);
  assert.match(a.pieces[0].seams, /failures: 0/);
  const b = await e.draft({ pieces: look, measurements: MTM, format: 'both', check: true });
  assert.equal(b.pieces.length, 2);
  assert.equal(b.pieces[1].method, 'studio-drafted, engine-checked');
  assert.ok('pattern_x.dxf' in b.pieces[0].files);
  assert.equal(asks, 1);
  assert.equal(FakeWorker.made, 1);
  assert.equal(new FakeWorker('x').url, 'x');
  const bad = await e.run('garment', { title: 'fail' });
  assert.equal(bad.ok, false);
  assert.match(bad.reason, /could not draft/);
  assert.ok(stages.includes('download') && stages.includes('done'));
  e.dispose();
});

test('pickFiles and readReport', () => {
  assert.deepEqual(Object.keys(pickFiles({ 'pattern.svg': 1, 'a.dxf': 2, 'seams_b.md': 3, 'clo3d/c.svg': 4 }, 'dxf')).sort(), ['a.dxf', 'seams_b.md']);
  const r = readReport('x\n  !! Front: outline crosses itself: 1\nSeams: lengths match within 1 mm or declared ease, 3 seams, failures: 0');
  assert.deepEqual(r.failures, ['!! Front: outline crosses itself: 1']);
  assert.match(r.seams, /3 seams/);
});

// --- Hosting -----------------------------------------------------------------------------------------------

test('vendored Pyodide and the engine are at versioned paths, with their licences', () => {
  for (const f of ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json', 'LICENSE', 'PYTHON-LICENSE']) {
    assert.ok(existsSync(join(STUDIO, 'vendor/pyodide-0.27.7', f)), f);
  }
  assert.match(readFileSync(join(STUDIO, 'vendor/pyodide-0.27.7/LICENSE'), 'utf8'), /^Mozilla Public License Version 2\.0/);
  assert.match(readFileSync(join(STUDIO, 'vendor/pyodide-0.27.7/PYTHON-LICENSE'), 'utf8'), /PYTHON SOFTWARE FOUNDATION LICENSE VERSION 2/);
  for (const f of ['pattern-engine-3d40085.zip', 'LICENSE', 'CREDITS.md']) assert.ok(existsSync(join(STUDIO, 'vendor/pattern-making', f)), f);
  assert.match(readFileSync(join(STUDIO, 'vendor/pattern-making/LICENSE'), 'utf8'), /Copyright \(c\) 2026 Adrien Delmas/);
  const zip = readFileSync(join(STUDIO, 'vendor/pattern-making/pattern-engine-3d40085.zip'));
  const names = [];
  for (let i = zip.length - 22; i >= 0; i--) if (zip.readUInt32LE(i) === 0x06054b50) { // central directory
    let p = zip.readUInt32LE(i + 16);
    for (let n = zip.readUInt16LE(i + 10); n > 0; n--) { const len = zip.readUInt16LE(p + 28); names.push(zip.toString('utf8', p + 46, p + 46 + len)); p += 46 + len + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32); }
    break;
  }
  for (const f of ['scripts/pattern.py', 'scripts/garment.py', 'scripts/library.py', 'scripts/templates.py', 'LICENSE', 'CREDITS.md']) assert.ok(names.includes(f), f);
  assert.ok(names.some((n) => n.startsWith('data/')));
  assert.ok(!names.some((n) => /sheet\.py|digitize|__pycache__/.test(n)), 'only the drafting scripts');
  assert.ok(statSync(join(STUDIO, 'vendor/pyodide-0.27.7/pyodide.asm.wasm')).size < 25 * 1024 * 1024, 'under the 25 MiB per-file limit');
});

test('_headers: immutable versioned paths, the wasm type and the worker CSP; CORS and sandbox rules unchanged', () => {
  const text = readFileSync(join(STUDIO, '_headers'), 'utf8');
  assert.deepEqual(headersProblems(text, { network: 'szugar_studio', extraCors: [] }), []);
  const block = (route) => { const m = text.match(new RegExp(`^${route.replace(/[.*]/g, (c) => `\\${c}`)}\\n((?:[ \\t]+.*\\n?)*)`, 'm')); return m ? m[1] : ''; };
  assert.match(block('/vendor/pyodide-0.27.7/*'), /Cache-Control: public, max-age=31536000, immutable/);
  assert.match(block('/vendor/pattern-making/pattern-engine-3d40085.zip'), /immutable/);
  assert.match(block('/vendor/pyodide-0.27.7/pyodide.asm.wasm'), /Content-Type: application\/wasm/);
  assert.match(block('/js/pattern-worker.js'), /Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'/);
  assert.doesNotMatch(text, /'unsafe-eval'/, 'the browser probe showed no EvalError, so unsafe-eval is not added');
  assert.match(block('/runtime/sandbox-worker.js'), /default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'/);
  for (const f of ['/agent-manifest.json', '/szugar_studio.network.json', '/links.json', '/agent-mcp.json', '/.well-known/nsdeploy.json', '/.well-known/nsdeploy-agent.json']) assert.match(block(f), /Access-Control-Allow-Origin: \*/, f);
});

test('the worker isolates Python: empty jsglobals, js and pyodide_js removed, no mounts, AssertionError caught', () => {
  const src = readFileSync(join(STUDIO, 'js/pattern-worker.js'), 'utf8');
  assert.match(src, /jsglobals: Object\.create\(null\)/);
  assert.match(src, /unregisterJsModule\(name\)/);
  assert.match(src, /\['js', 'pyodide_js'\]/);
  assert.match(src, /sys\.modules\.pop\(_m, None\)/);
  assert.match(src, /except AssertionError:/);
  assert.match(src, /code = 99/);
  assert.doesNotMatch(src, /mountNodeFS|mountNativeFS|NODEFS|loadPackage/);
  assert.match(src, /\.\.\/vendor\/pyodide-0\.27\.7\//);
});

test('nothing on the page loads the engine: no static reference from the page or the modules it imports', () => {
  const html = readFileSync(join(STUDIO, 'index.html'), 'utf8');
  assert.doesNotMatch(html, /pyodide|pattern-worker|pattern-engine|pattern-making/);
  const client = readFileSync(join(STUDIO, 'js/pattern-engine.js'), 'utf8');
  assert.doesNotMatch(client.split('\n').filter((l) => /^import /.test(l)).join('\n'), /pyodide|pattern-worker/, 'the client starts the worker only on demand');
  assert.match(client, /new WorkerImpl\(workerURL, \{ type: 'module'/);
});
