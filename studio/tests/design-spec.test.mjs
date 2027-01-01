// Tests for the design spec contract (studio/js/design-spec.js) and draftModule with a cut.
// Run: node --test studio/tests/design-spec.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkSchema, validateData } from '../runtime/actions.js';
import { MODULE_KINDS } from '../js/standard.js';
import { FACE_COLOURS, PRESETS } from '../js/config.js';
import * as D from '../js/design-spec.js';
import { draftModule, draftOutfit } from '../js/garments/index.js';
import { buildFixtures, fixtureFile } from './fixtures/design/build-fixtures.mjs';
import { snapshot } from './fixtures/design/no-cut-cases.mjs';

const FACES = { side1: { print: 'plain', colour: 'graphite' }, side2: { colour: 'black' } };
const BRIEF = { concept: 'A test look.', silhouette: 'A test outline.' };
const design = (pieces, extra = {}) => JSON.stringify({ name: 'Test', brief: BRIEF, note: 'A test note.', pieces, ...extra });
const create = (pieces, ctx = {}, extra = {}) => D.validateDesign('create', 'new', design(pieces, extra), ctx);
const look = (pieces) => {
  const v = D.validateLook(pieces);
  assert.ok(v.ok, v.reason);
  return v;
};
const get = (o, p) => p.split('.').reduce((v, k) => (v == null ? undefined : v[k]), o);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-3, `${msg}: ${a} vs ${b}`);
const fixtures = Object.fromEntries(D.KINDS.map((k) => [k, JSON.parse(readFileSync(fixtureFile(k), 'utf8'))]));
const allFixtures = Object.values(fixtures).flat();

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

test('DESIGN_SCHEMA stays inside the runtime strict subset', () => {
  checkSchema(D.DESIGN_SCHEMA);
  checkSchema(D.CUT_SCHEMA);
  checkSchema(D.PRESET_SCHEMA);
  const walk = (s, path) => {
    for (const k of ['oneOf', 'anyOf', 'allOf', 'not', '$ref']) assert.ok(!(k in s), `${path} uses ${k}`);
    assert.notEqual(s.type, 'null', path);
    if (s.enum) assert.ok(!s.enum.includes(null), `${path} enum has null`);
    if (s.type === 'object') {
      assert.equal(s.additionalProperties, false, `${path} must reject extra fields`);
      for (const [k, v] of Object.entries(s.properties)) walk(v, `${path}.${k}`);
    }
    if (s.type === 'array') walk(s.items, `${path}[]`);
  };
  walk(D.DESIGN_SCHEMA, 'design');
  // CUT has one sub-object per concern
  // (Fit Standard 0.2 adds the skirt base's hemLip)
  assert.deepEqual(Object.keys(D.CUT_SCHEMA.properties), ['body', 'neck', 'shoulder', 'sleeve', 'skirt', 'leg', 'hem', 'asym', 'wrap', 'slits', 'pleats', 'cutouts', 'hemLip']);
  // only name, brief.concept, brief.silhouette, note and pieces[].kind are required
  assert.deepEqual(D.DESIGN_SCHEMA.required, ['name', 'brief', 'note']);
  assert.deepEqual(D.DESIGN_SCHEMA.properties.brief.required, ['concept', 'silhouette']);
  assert.deepEqual(D.DESIGN_SCHEMA.properties.pieces.items.required, ['kind']);
  // custom sleeve = profile custom + shape; deletion = unset
  assert.ok(D.CUT_SCHEMA.properties.sleeve.properties.profile.enum.includes('custom'));
  assert.equal(D.CUT_SCHEMA.properties.sleeve.properties.shape.type, 'object');
  assert.equal(D.DESIGN_SCHEMA.properties.patches.items.properties.unset.type, 'array');
});

test('every vocabulary field carries its level, and its GarmentCode source where it maps', () => {
  for (const [sub, def] of Object.entries(D.VOCAB)) {
    // a list or a scalar cut field (hemLip) is one field, levelled by its own name
    const whole = def.t === 'list' || D.isScalar(sub);
    const fields = whole ? { [sub]: def } : def;
    for (const [f, fd] of Object.entries(fields)) assert.ok(D.FIELD_LEVEL[whole ? sub : `${sub}.${f}`], `${sub}.${f} has a level`);
  }
  for (const f of ['body.length', 'body.fit', 'body.flare', 'neck.style', 'neck.depthCm', 'shoulder.style', 'sleeve.length', 'sleeve.profile', 'sleeve.sides', 'skirt.silhouette', 'skirt.suns', 'leg.silhouette', 'asym.side', 'asym.strapless']) {
    const [sub, name] = f.split('.');
    assert.ok(D.VOCAB[sub][name].gc, `${f} names its GarmentCode parameter`);
  }
});

// ---------------------------------------------------------------------------
// Fixtures: one per READY value
// ---------------------------------------------------------------------------

test('fixtures are up to date with READY (node studio/tests/fixtures/design/build-fixtures.mjs --write)', () => {
  const fresh = buildFixtures();
  for (const kind of D.KINDS) assert.deepEqual(fixtures[kind], JSON.parse(JSON.stringify(fresh[kind])), `ready-${kind}.json`);
  // fixtures cover the six standard kinds (build-fixtures iterates KINDS); the wrap extension's READY
  // values are checked in hero-spec.test.mjs, so its fixtures do not reach the stage tests yet
  const readyCount = D.KINDS.reduce((n, kind) => n + Object.values(D.READY[kind] || {}).reduce((m, v) => m + Object.keys(v).length, 0), 0);
  assert.equal(allFixtures.filter((f) => f.field).length, readyCount);
});

test('validateData accepts every fixture, and every READY value resolves', () => {
  for (const fx of allFixtures) {
    validateData(D.DESIGN_SCHEMA, fx.design, 'design');
    const v = D.validateDesign('create', 'new', JSON.stringify(fx.design), {});
    assert.ok(v.ok, `${fx.id}: ${v.reason}`);
    if (!fx.field) continue;
    const piece = v.look.pieces[fx.expect.pieceIndex];
    assert.equal(piece.kind, fx.kind);
    const resolved = D.resolveCut(fx.kind, piece.cut);
    const [sub, f] = fx.field.split('.');
    const got = D.VOCAB[sub].t === 'list' ? resolved[sub][0][f] : get(resolved, fx.field);
    const want = fx.value === 'true' ? true : fx.value === '*' ? get(fx.design.pieces.find((p) => p.kind === fx.kind).cut, D.VOCAB[sub].t === 'list' ? `${sub}` : fx.field) : fx.value;
    if (D.VOCAB[sub].t === 'list') assert.ok(got !== undefined, fx.id);
    else assert.deepEqual(got, want, fx.id);
    assert.deepEqual(D.design3d(fx.kind, resolved, {}, 'medium'), fx.expect.shape3dDesign, `${fx.id} shape3d.design skeleton`);
    assert.ok(['D', 'E', 'C'].includes(fx.status) && ['A', 'A2', 'S'].includes(fx.phase), fx.id);
  }
});

test('READY statuses match the plan for the decisive values', () => {
  const st = (k, f, v) => D.READY[k][f][v].status;
  assert.equal(st('bodice', 'body.length', 'crop'), 'D');
  assert.equal(st('bodice', 'body.length', 'hip'), 'C');
  assert.equal(st('bodice', 'body.lines', 'princess'), 'E');
  assert.equal(st('bodice', 'neck.style', 'halter'), 'C');
  assert.equal(st('bodice', 'body.closure', 'wrap'), 'C');
  assert.equal(st('bodice', 'shoulder.style', 'standing'), 'C');
  // the sleeve profiles moved to D (a drafted pattern): written here by hand, not read from a fixture
  for (const v of ['lantern', 'trumpet', 'sculpted', 'custom']) assert.equal(st('sleeve', 'sleeve.profile', v), 'D', v);
  assert.equal(st('skirt-length', 'skirt.silhouette', 'trumpet'), 'C');
  assert.equal(st('skirt-length', 'skirt.silhouette', 'tiered'), 'E');
  assert.equal(D.READY['skirt-length']['skirt.silhouette'].godet.phase, 'A2');
  assert.equal(D.DEFAULT_SHOULDER, 'set');
  assert.equal(D.resolveCut('bodice', {}).shoulder.style, 'set');
});

// ---------------------------------------------------------------------------
// validateDesign: parse, strip, runtime check
// ---------------------------------------------------------------------------

test('validateDesign: JSON errors, unknown keys, bad enums, ranges, required fields', () => {
  let r = D.validateDesign('create', 'new', '{"name": "x",', {});
  assert.equal(r.ok, false); assert.equal(r.field, 'design'); assert.match(r.reason, /^design is not valid JSON: /);

  r = D.validateDesign('create', 'new', JSON.stringify({ name: 'T', brief: { ...BRIEF, mood: 'x' }, note: 'n', colourway: 'red', pieces: [{ kind: 'bodice', cut: { neck: { style: 'v', colour: 'red' }, sparkle: {} }, faces: FACES }] }), {});
  assert.ok(r.ok, r.reason);
  for (const k of ['design.colourway', 'design.brief.mood', 'design.pieces[0].cut.neck.colour', 'design.pieces[0].cut.sparkle']) assert.ok(r.warnings.some((w) => w.startsWith(`${k} is not a design field`)), k);
  assert.equal(r.look.pieces[0].cut.neck.style, 'v');

  r = create([{ kind: 'bodice', cut: { neck: { style: 'turtle' } } }]);
  assert.equal(r.ok, false);
  assert.equal(r.field, 'design.pieces[0].cut.neck.style');
  assert.match(r.reason, /must be one of: crew, square, boat, high, v, sweetheart, plunge, keyhole, funnel, stand, halter, strapless/);

  r = create([{ kind: 'skirt-base' }, { kind: 'skirt-length', cut: { skirt: { silhouette: 'mermaid' } } }]);
  assert.equal(r.field, 'design.pieces[1].cut.skirt.silhouette');
  assert.match(r.reason, /pencil, straight, a-line, flared, circle, godet, tiered, trumpet/);

  r = create([{ kind: 'bodice', cut: { hem: { shape: 'high-low', backCm: 80 } } }]);
  assert.equal(r.field, 'design.pieces[0].cut.hem.backCm');
  assert.match(r.reason, /from -10 to 65 \(got 80\)/);

  r = create([{ kind: 'gown' }]);
  assert.equal(r.field, 'design.pieces[0].kind');
  assert.match(r.reason, /bodice, sleeve, skirt-base, skirt-length, shorts-base, trouser-leg/);

  r = D.validateDesign('create', 'new', JSON.stringify({ name: 'T', brief: { concept: 'c' }, note: 'n', pieces: [{ kind: 'bodice' }] }));
  assert.deepEqual([r.ok, r.field], [false, 'design.brief.silhouette']);
  assert.match(r.reason, /is required/);

  r = D.validateDesign('create', 'new', JSON.stringify({ name: 'A name that is far too long for the card', brief: BRIEF, note: 'n', pieces: [{ kind: 'bodice' }] }));
  assert.ok(r.ok);
  assert.equal(r.look.name, 'A name that is far too', 'shortened at a whole word');
  assert.ok(r.warnings.some((w) => /design.name was shortened to 24/.test(w)));
  // a long note is shortened at its last full sentence, never mid-word (founder check 1a)
  const longNote = `${'The bodice is cut straight across the bust and ends in a point. '.repeat(6)}Make a toile first; the bodice closes with a back zip.`;
  r = D.validateDesign('create', 'new', JSON.stringify({ name: 'N', brief: BRIEF, note: longNote, pieces: [{ kind: 'bodice' }] }));
  assert.ok(r.ok && r.look.note.length <= 420 && r.look.note.endsWith('ends in a point.'), r.look && r.look.note);
  assert.equal(D.shortenText('short', 10), 'short');

  assert.equal(D.validateDesign('create', 'new', 'x'.repeat(8001)).ok, false);
  assert.equal(D.validateDesign('paint', 'new', design([{ kind: 'bodice' }])).field, 'mode');
  assert.equal(D.validateDesign('edit', 'new', design([{ kind: 'bodice' }]), { current: { pieces: [{ kind: 'bodice' }] } }).field, 'scope');
  assert.equal(create([]).ok, false);
});

test('borrowed entries naming a photo that was not added are dropped with a warning', () => {
  const r = create([{ kind: 'bodice' }], { refsCount: 1 }, { brief: { ...BRIEF, borrowed: [{ from: 'photo1', take: 'the halter', into: 'neck' }, { from: 'photo2', take: 'the sleeve', into: 'sleeve' }] } });
  assert.ok(r.ok);
  assert.deepEqual(r.look.brief.borrowed.map((b) => b.from), ['photo1']);
  assert.ok(r.warnings.some((w) => /photo2/.test(w)));
});

// ---------------------------------------------------------------------------
// Cross-field rules 1-11: one passing and one failing (clamped or refused) case each
// ---------------------------------------------------------------------------

test('rule 1: a sleeveless top with sleeves gets a shoulder they zip in to; bare shoulders get armlets', () => {
  const pass = look([{ kind: 'bodice', cut: { shoulder: { style: 'none', armlets: true } } }, { kind: 'sleeve' }]);
  assert.ok(!pass.clamps.some((c) => /armlets/.test(c)));
  const gown = look([{ kind: 'bodice', cut: { neck: { style: 'v' }, shoulder: { style: 'none' } } }, { kind: 'sleeve' }]);
  assert.equal(gown.pieces[0].cut.shoulder.style, 'set');
  assert.ok(!gown.pieces[0].cut.shoulder.armlets && gown.clamps.some((c) => /shoulder\.style set to set/.test(c)), gown.clamps.join(' | '));
  for (const cut of [{ neck: { style: 'halter' } }, { neck: { style: 'strapless' } }]) {
    const fail = look([{ kind: 'bodice', cut }, { kind: 'sleeve' }]);
    assert.equal(fail.pieces[0].cut.shoulder.armlets, true, JSON.stringify(cut));
    assert.ok(fail.clamps.some((c) => /armlets set to true/.test(c)));
  }
  // no sleeves: nothing to carry
  assert.ok(!look([{ kind: 'bodice', cut: { shoulder: { style: 'none' } } }]).clamps.some((c) => /armlets/.test(c)));
});

test('rule 5 respects a kept base: "keep my shorts, design the legs" adds no second shorts base', () => {
  const mods = [{ index: 0, kind: 'bodice' }, { index: 1, kind: 'shorts-base' }];
  const legs = [{ kind: 'trouser-leg', cut: {} }];
  const kept = create(legs, { currentModules: mods }, { keep: [1] });
  assert.ok(kept.ok, kept.reason);
  assert.deepEqual(kept.look.pieces.map((p) => p.kind), ['trouser-leg']);
  assert.ok(!kept.warnings.some((w) => /was added/.test(w)), kept.warnings.join(' | '));
  const alone = create(legs, { currentModules: mods });
  assert.ok(alone.ok, alone.reason);
  assert.deepEqual(alone.look.pieces.map((p) => p.kind), ['shorts-base', 'trouser-leg']);
  assert.ok(alone.warnings.some((w) => /shorts base was added/i.test(w)), alone.warnings.join(' | '));
});

test('rule 2: one shoulder keeps the sleeve on the covered side unless armlets', () => {
  const one = { asym: { side: 'right', strapless: true } };
  const pass = look([{ kind: 'bodice', cut: one }, { kind: 'sleeve', cut: { sleeve: { sides: 'left' } } }]);
  assert.ok(!pass.clamps.some((c) => /armlets|sides/.test(c)));
  const fail = look([{ kind: 'bodice', cut: one }, { kind: 'sleeve' }]);
  assert.equal(fail.pieces[1].cut.sleeve.sides, 'left');
  assert.ok(fail.clamps.some((c) => /sides set to left/.test(c)));
  const bareSleeve = look([{ kind: 'bodice', cut: one }, { kind: 'sleeve', cut: { sleeve: { sides: 'right' } } }]);
  assert.equal(bareSleeve.pieces[0].cut.shoulder.armlets, true);
  const withArmlets = look([{ kind: 'bodice', cut: { ...one, shoulder: { armlets: true } } }, { kind: 'sleeve' }]);
  assert.equal(withArmlets.pieces[1].cut.sleeve, undefined);
});

test('rule 3: a pencil skirt gets a slit', () => {
  const pass = look([{ kind: 'skirt-base' }, { kind: 'skirt-length', cut: { skirt: { silhouette: 'pencil' }, slits: [{ at: 'left-front', heightCm: 30 }] } }]);
  assert.equal(pass.clamps.length, 0);
  const fail = look([{ kind: 'skirt-base' }, { kind: 'skirt-length', cut: { skirt: { silhouette: 'pencil' } } }]);
  assert.deepEqual(fail.pieces[1].cut.slits, [{ at: 'cb', heightCm: 18 }]);
});

test('rule 4: the front hem stays no higher than underbust + 2 and the lacing keeps 6 cm', () => {
  const pass = look([{ kind: 'bodice', cut: { body: { length: 'crop' }, hem: { shape: 'high-low', frontCm: -3, backCm: 15 } } }]);
  assert.equal(pass.clamps.length, 0);
  const fail = look([{ kind: 'bodice', cut: { body: { length: 'crop' }, hem: { shape: 'high-low', frontCm: -15, backCm: 15 } } }]);
  const c = D.resolveCut('bodice', fail.pieces[0].cut);
  const backLength = 0.245 * 165;
  assert.ok(-6 + D.hemOffsetCm(0, c.hem, c.asym) >= -0.28 * backLength - 2 - 0.06, `front hem ${-6 + D.hemOffsetCm(0, c.hem, c.asym)}`);
  assert.ok(fail.clamps.some((x) => /underbust/.test(x)));
  const diag = look([{ kind: 'bodice', cut: { body: { length: 'crop' }, asym: { side: 'left', hemCm: -20 } } }]);
  const d = D.resolveCut('bodice', diag.pieces[0].cut);
  assert.ok(d.asym.hemCm > -20 && -6 + D.hemOffsetCm(90, d.hem, d.asym) >= -0.48 * backLength + 6 - 0.06);
});

test('rule 5: an extension without its base gets the base in the same faces', () => {
  const pass = look([{ kind: 'shorts-base' }, { kind: 'trouser-leg' }]);
  assert.equal(pass.warnings.length, 0);
  const faces = { side1: { print: 'holo', colour: 'lilac' }, side2: { colour: 'ice' } };
  const fail = look([{ kind: 'skirt-length', faces }]);
  assert.deepEqual(fail.pieces.map((p) => p.kind), ['skirt-base', 'skirt-length']);
  assert.deepEqual(fail.pieces[0].faces, faces);
  assert.deepEqual(look([{ kind: 'trouser-leg' }]).pieces.map((p) => p.kind), ['shorts-base', 'trouser-leg']);
});

test('rule 6: one module per kind; one sleeve module with sides', () => {
  assert.ok(look([{ kind: 'bodice' }, { kind: 'sleeve', cut: { sleeve: { sides: 'left' } } }]).ok);
  const fail = D.validateLook([{ kind: 'bodice' }, { kind: 'sleeve' }, { kind: 'sleeve' }]);
  assert.equal(fail.ok, false);
  assert.equal(fail.field, 'design.pieces[2].kind');
  assert.match(fail.reason, /sleeve.sides left or right/);
  assert.equal(D.validateLook([{ kind: 'trouser-leg' }, { kind: 'shorts-base' }, { kind: 'trouser-leg' }]).ok, false);
  assert.equal(D.design3d('sleeve', D.resolveCut('sleeve', { sleeve: { sides: 'left' } })).joinCount, 1);
});

test('rule 7: a hand opening under 23 cm gets a split', () => {
  const pass = D.validateLook([{ kind: 'bodice' }, { kind: 'sleeve', cut: { sleeve: { profile: 'bell' } } }], { band: 'A' });
  assert.ok(!pass.clamps.some((c) => /wrist split/.test(c)));
  const fail = D.validateLook([{ kind: 'bodice' }, { kind: 'sleeve', cut: { sleeve: { profile: 'straight' } } }], { band: 'A' });
  assert.ok(fail.clamps.some((c) => /10 cm wrist split/.test(c)));
  assert.equal(D.design3d('sleeve', D.resolveCut('sleeve', { sleeve: { profile: 'straight' } }), { J: 34 }).wristSplitCm, 10);
  assert.equal(D.design3d('sleeve', D.resolveCut('sleeve', { sleeve: { profile: 'bell' } }), { J: 34 }).wristSplitCm, 0);
});

test('rule 8: a create with the same outline as the previous look or a preset warns sameOutline', () => {
  const pieces = [{ kind: 'bodice', cut: { neck: { style: 'v' } } }];
  const first = create(pieces);
  assert.ok(first.ok && !first.sameOutline);
  const again = create(pieces.map((p) => ({ ...p, faces: FACES })), { current: first.look });
  assert.ok(again.ok);
  assert.equal(again.sameOutline, true);
  assert.ok(again.warnings.some((w) => w.startsWith('sameOutline')));
  assert.equal(create(pieces, { presetSignatures: [first.look.signature] }).sameOutline, true);
  assert.ok(!create([{ kind: 'bodice', cut: { neck: { style: 'halter' } } }], { current: first.look }).sameOutline);
});

test('rule 9: colours come from the studio palette', () => {
  const ok = D.validateLook([{ kind: 'bodice', faces: { side1: { print: 'chrome', colour: FACE_COLOURS[0].id }, side2: { colour: 'black' } } }]);
  assert.ok(ok.ok);
  const bad = D.validateLook([{ kind: 'bodice', faces: { side1: { print: 'plain', colour: 'purple' } } }]);
  assert.equal(bad.ok, false);
  assert.equal(bad.field, 'design.pieces[0].faces.side1.colour');
  assert.match(bad.reason, new RegExp(FACE_COLOURS.map((c) => c.id).join(', ')));
  const notYet = D.COLOUR_IDS.find((id) => !FACE_COLOURS.some((c) => c.id === id));
  if (notYet) assert.equal(create([{ kind: 'bodice', faces: { side1: { print: 'plain', colour: notYet }, side2: { colour: 'black' } } }]).ok, false);
});

test('rule 10: a sub-object that does not apply to the kind is refused with the allowed ones', () => {
  assert.ok(look([{ kind: 'bodice', cut: { neck: { style: 'boat' } } }]).ok);
  const r = create([{ kind: 'bodice', cut: { leg: { silhouette: 'wide' } } }]);
  assert.equal(r.ok, false);
  assert.equal(r.field, 'design.pieces[0].cut.leg');
  assert.match(r.reason, /takes: body, neck, shoulder, hem, asym, wrap, cutouts/);
  assert.match(create([{ kind: 'shorts-base', cut: { pleats: { style: 'box' } } }]).reason, /no cut settings/);
});

test('rule 11: wrap and asym on a skirt length name compatible sides', () => {
  const pass = look([{ kind: 'skirt-base' }, { kind: 'skirt-length', cut: { wrap: { side: 'right' }, asym: { side: 'left', hemCm: 30 } } }]);
  assert.equal(pass.warnings.length, 0);
  const fail = look([{ kind: 'skirt-base' }, { kind: 'skirt-length', cut: { wrap: { side: 'right' }, asym: { side: 'right', hemCm: 30 } } }]);
  assert.equal(fail.pieces[1].cut.asym.side, 'left');
  assert.ok(fail.warnings.some((w) => /open edge/.test(w)));
});

// ---------------------------------------------------------------------------
// Hems
// ---------------------------------------------------------------------------

test('hemOffsetCm is pinned at 0, 90, 180 and 350 degrees for every shape, with and without asym', () => {
  const H = (shape) => ({ shape, frontCm: -4, backCm: 40, dropCm: 10, pointDeg: 10 });
  const want = {
    level: [0, 0, 0, 0],
    'high-low': [-4, -4 + 44 * 0.5 ** 1.5, 40, -3.970871],
    curve: [-4, 16, 40, -3.726078],
    point: [10 * (1 - 10 / 35), 0, 0, 10 * (1 - 20 / 35)],
    handkerchief: [10, 10, 10, 8.830222],
  };
  const angles = [0, 90, 180, 350];
  for (const [shape, vals] of Object.entries(want)) {
    angles.forEach((t, i) => near(D.hemOffsetCm(t, H(shape)), vals[i], `${shape} at ${t}`));
    // asym: the named side is lower by hemCm, the other side unchanged, CF and CB halfway
    const L = { side: 'left', hemCm: 20 }, R = { side: 'right', hemCm: 20 };
    near(D.hemOffsetCm(0, H(shape), L), vals[0] + 10, `${shape} asym CF`);
    near(D.hemOffsetCm(90, H(shape), L), vals[1] + 20, `${shape} asym left at 90`);
    near(D.hemOffsetCm(180, H(shape), L), vals[2] + 10, `${shape} asym CB`);
    near(D.hemOffsetCm(350, H(shape), L), vals[3] + 20 * (1 + Math.sin(350 * Math.PI / 180)) / 2, `${shape} asym at 350`);
    near(D.hemOffsetCm(90, H(shape), R), vals[1], `${shape} asym right leaves the left unchanged`);
    near(D.hemOffsetCm(270, H(shape), R) - D.hemOffsetCm(270, H(shape)), 20, `${shape} asym right lower by hemCm`);
    near(D.hemOffsetCm(90, H(shape), { side: 'none', hemCm: 20 }), vals[1], `${shape} asym none`);
  }
  // high-low reaches backCm at CB (critique 20), and the point wraps round 0/360
  near(D.hemOffsetCm(180, { shape: 'high-low', frontCm: 5, backCm: 58 }), 58, 'CB is backCm');
  near(D.hemOffsetCm(10, { shape: 'point', dropCm: 10, pointDeg: 350 }), 10 * (1 - 20 / 35), 'shortest angle');
  near(D.hemOffsetCm(-10, { shape: 'point', dropCm: 10, pointDeg: 0 }), 10 * (1 - 10 / 35), 'negative angle');
});

test('high-low and curve backs past hipDepth - 2 are concepts on a bodice; backCm may reach 65', () => {
  const st = (backCm, m) => D.pieceStatus('bodice', { hem: { shape: 'high-low', backCm } }, { measurements: m });
  assert.equal(st(18).status, 'drafted');
  assert.equal(st(19).status, 'concept');
  assert.equal(st(19, { hipDepth: 22 }).status, 'drafted');
  assert.equal(D.pieceStatus('bodice', { hem: { shape: 'curve', backCm: 58 } }).status, 'concept');
  assert.ok(create([{ kind: 'bodice', cut: { hem: { shape: 'high-low', backCm: 65 } } }, { kind: 'shorts-base' }]).ok);
});

// ---------------------------------------------------------------------------
// Edits, signature, levels, options
// ---------------------------------------------------------------------------

const BASE = [
  { kind: 'bodice', cut: { body: { length: 'crop' }, neck: { style: 'funnel', heightCm: 6 } }, faces: FACES },
  { kind: 'sleeve', cut: { sleeve: { profile: 'bell' } }, faces: FACES },
  { kind: 'skirt-base', faces: FACES },
  { kind: 'skirt-length', cut: { skirt: { silhouette: 'pencil', length: 'knee' }, slits: [{ at: 'cb', heightCm: 18 }] }, faces: FACES },
];

test('mergeEdit merges patches and unset restores defaults', () => {
  const m = D.mergeEdit({ pieces: BASE }, [{ index: 0, cut: { neck: { depthCm: 3 } }, unset: ['neck.heightCm', 'body'] }, { index: 1, drape: 'fluid', faces: { side1: { colour: 'signal' } } }]);
  assert.ok(m.ok);
  const b = D.resolveCut('bodice', m.look.pieces[0].cut);
  assert.equal(b.neck.style, 'funnel');
  assert.equal(b.neck.depthCm, 3);
  assert.equal(b.neck.heightCm, 6); // funnel's own default
  assert.equal(b.body.length, 'waist');
  assert.equal(m.look.pieces[1].drape, 'fluid');
  assert.deepEqual(m.look.pieces[1].faces, { side1: { print: 'plain', colour: 'signal' }, side2: { colour: 'black' } });
  assert.deepEqual(BASE[0].cut.body, { length: 'crop' }, 'input untouched');
  const u = D.mergeEdit({ pieces: [{ kind: 'bodice', cut: { neck: { style: 'v', heightCm: 8 } } }] }, [{ index: 0, unset: ['neck.heightCm', 'neck.bogus'] }]);
  assert.equal(D.resolveCut('bodice', u.look.pieces[0].cut).neck.heightCm, D.resolveCut('bodice', { neck: { style: 'v' } }).neck.heightCm);
  assert.ok(u.warnings.some((w) => /neck.bogus/.test(w)));
  const w = D.mergeEdit({ pieces: [{ kind: 'skirt-length', cut: { wrap: { side: 'left' } } }] }, [{ index: 0, unset: ['wrap'] }]);
  assert.equal(D.resolveCut('skirt-length', w.look.pieces[0].cut).wrap, null);
  assert.equal(D.mergeEdit({ pieces: BASE }, [{ index: 7 }]).ok, false);
  // unset through validateDesign
  const r = D.validateDesign('edit', 'detail', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', patches: [{ index: 0, unset: ['neck.heightCm'] }] }), { current: { pieces: BASE } });
  assert.ok(r.ok, r.reason);
});

test('signature: unchanged by colour, changed by silhouette and by drape', () => {
  const s0 = D.signature(BASE);
  const colour = D.mergeEdit({ pieces: BASE }, [{ index: 0, faces: { side1: { print: 'chrome', colour: 'silver' } } }]).look;
  assert.equal(D.signature(colour), s0);
  assert.equal(D.signature([...BASE].reverse()), s0, 'order does not matter');
  assert.notEqual(D.signature(D.mergeEdit({ pieces: BASE }, [{ index: 3, cut: { skirt: { silhouette: 'circle' } } }]).look), s0);
  assert.notEqual(D.signature(D.mergeEdit({ pieces: BASE }, [{ index: 1, drape: 'fluid' }]).look), s0);
  assert.equal(D.signature([{ kind: 'bodice', cut: {} }]), D.signature([{ kind: 'bodice', cut: { neck: { style: 'square' }, body: { length: 'waist' } } }]), 'explicit defaults are the same outline');
  assert.match(s0, /^sg-[0-9a-f]{16}$/);
});

test('cutLevel and FIELD_LEVEL', () => {
  const lv = (patches) => D.cutLevel(BASE, D.mergeEdit({ pieces: BASE }, patches).look);
  assert.equal(lv([]), 'none');
  assert.equal(lv([{ index: 0, faces: { side2: { colour: 'pearl' } } }]), 'colour');
  assert.equal(lv([{ index: 0, cut: { neck: { depthCm: 4 } } }]), 'detail');
  assert.equal(lv([{ index: 0, cut: { body: { length: 'underbust' } } }]), 'proportion');
  assert.equal(lv([{ index: 1, drape: 'crisp' }]), 'proportion');
  assert.equal(lv([{ index: 0, cut: { neck: { style: 'halter' } } }]), 'silhouette');
  assert.equal(D.cutLevel(BASE, BASE.slice(0, 2)), 'silhouette');
  assert.equal(D.FIELD_LEVEL['neck.style'], 'silhouette');
  assert.equal(D.FIELD_LEVEL['hem.backCm'], 'proportion');
  assert.equal(D.FIELD_LEVEL.slits, 'detail');
});

test('edit scope: a colour-scope patch that changes neck.style is refused with the plain reason', () => {
  const r = D.validateDesign('edit', 'colour', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', patches: [{ index: 0, cut: { neck: { style: 'v' } }, faces: { side1: { colour: 'signal' } } }] }), { current: { pieces: BASE } });
  assert.equal(r.ok, false);
  assert.equal(r.field, 'design.patches[0].cut.neck.style');
  assert.equal(r.reason, 'scope colour keeps the cut; these fields changed: bodice neck.style; use a wider scope or create.');
  const ok = D.validateDesign('edit', 'colour', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', patches: [{ index: 0, faces: { side1: { colour: 'signal' } } }] }), { current: { pieces: BASE } });
  assert.ok(ok.ok, ok.reason);
  assert.equal(ok.look.signature, D.signature(BASE));
  assert.equal(ok.level, 'colour');
  const prop = D.validateDesign('edit', 'proportion', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', patches: [{ index: 3, cut: { skirt: { silhouette: 'flared' } } }] }), { current: { pieces: BASE } });
  assert.equal(prop.ok, false);
  assert.match(prop.reason, /skirt-length skirt.silhouette/);
  const sil = D.validateDesign('edit', 'silhouette', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', patches: [{ index: 3, cut: { skirt: { silhouette: 'flared' } } }] }), { current: { pieces: BASE } });
  assert.ok(sil.ok, sil.reason);
  assert.equal(D.validateDesign('edit', 'colour', design([], { patches: [{ index: 0 }] })).ok, false, 'no current look');
  // develop an option from the last options set
  const dev = D.validateDesign('edit', 'detail', JSON.stringify({ name: 'T', brief: BRIEF, note: 'n', option: 2 }), { current: { pieces: BASE }, options: { looks: [{ pieces: BASE }, { pieces: BASE.slice(0, 2) }] } });
  assert.ok(dev.ok, dev.reason);
  assert.deepEqual(dev.look.pieces.map((p) => p.kind), ['bodice', 'sleeve']);
});

test('validateOptions: colour, detail and invisible differences are refused; visible cut, proportion and drape pass', () => {
  const lookOf = (pieces, name = 'L') => ({ name, direction: 'test', pieces });
  const neutral = BASE.map((p) => ({ ...p, faces: D.NEUTRAL_FACES }));
  const recolour = BASE.map((p) => ({ ...p, faces: { side1: { print: 'chrome', colour: 'silver' }, side2: { colour: 'pearl' } } }));
  let r = D.validateOptions([lookOf(neutral), lookOf(recolour)]);
  assert.equal(r.ok, false);
  assert.match(r.reason, /^options must differ visibly in one colour \(cut, volume, proportion or fabric behaviour: .*\); looks 1 and 2 differ only in: nothing but faces/);
  const detail = D.mergeEdit({ pieces: neutral }, [{ index: 0, cut: { neck: { depthCm: 3 } } }, { index: 3, cut: { slits: [{ at: 'left', heightCm: 30 }] } }]).look.pieces;
  r = D.validateOptions([lookOf(neutral), lookOf(detail)]);
  assert.equal(r.ok, false);
  assert.match(r.reason, /bodice.neck.depthCm/);
  const silhouette = D.mergeEdit({ pieces: neutral }, [{ index: 3, cut: { skirt: { silhouette: 'circle' } } }]).look.pieces;
  const length = D.mergeEdit({ pieces: neutral }, [{ index: 0, cut: { body: { length: 'tunic' } } }]).look.pieces;
  const crisp = D.mergeEdit({ pieces: neutral }, [{ index: 1, drape: 'crisp' }]).look.pieces;
  const drape = D.mergeEdit({ pieces: neutral }, [{ index: 1, drape: 'fluid' }]).look.pieces;
  assert.ok(D.validateOptions([lookOf(neutral), lookOf(silhouette), lookOf(length)]).ok);
  assert.ok(D.validateOptions([lookOf(crisp), lookOf(drape)]).ok, 'crisp against fluid cloth is fabric behaviour');
  assert.equal(D.validateOptions([lookOf(neutral), lookOf(drape)]).ok, false, 'medium against fluid alone looks the same in one colour');
  assert.ok(D.differsBy(neutral, silhouette).some((d) => d.field === 'skirt-length.skirt.silhouette' && d.level === 'silhouette'));
  assert.ok(D.differsBy(neutral, recolour).length === 0, 'faces are ignored');
  // through validateDesign
  const ok = D.validateDesign('options', 'new', JSON.stringify({ name: 'Opts', brief: BRIEF, note: 'n', looks: [lookOf(neutral, 'A'), lookOf(silhouette, 'B')] }));
  assert.ok(ok.ok, ok.reason);
  assert.equal(ok.looks.length, 2);
  assert.notEqual(ok.looks[0].signature, ok.looks[1].signature);
  // the set-level summary may be left out or given in part: it is written from the looks
  // (founder check, options run: a full set was refused for a missing design.brief.silhouette)
  for (const summary of [{}, { name: 'Opts', brief: { concept: 'Two ways' }, note: 'n' }]) {
    const L1 = { ...lookOf(neutral, 'A'), direction: 'Close and straight.' };
    const L2 = { ...lookOf(silhouette, 'B'), direction: 'The skirt goes to a full circle.' };
    const r2 = D.validateDesign('options', 'new', JSON.stringify({ ...summary, looks: [L1, L2] }));
    assert.ok(r2.ok, r2.reason);
    assert.equal(r2.looks.length, 2);
    assert.match(r2.design.brief.silhouette, /^A: Close and straight\. \/ B: The skirt goes to a full circle\.$/);
    assert.ok(r2.design.brief.concept && r2.design.note && r2.design.name);
  }
  assert.equal(D.validateDesign('create', 'new', JSON.stringify({ name: 'X', brief: { concept: 'c' }, note: 'n', pieces: neutral })).field, 'design.brief.silhouette', 'create still needs the full brief');
  // differences that would not show in one colour, on the same model in the same pose (review)
  const top = (cut, drape) => [{ kind: 'bodice', cut, ...(drape ? { drape } : {}) }, { kind: 'shorts-base' }];
  const invisible = [
    [top({ body: { flare: 1.0 } }), top({ body: { flare: 1.01 } }), 'flare 1.0 against 1.01'],
    [top({ body: { flare: 1.0 } }), top({ body: { flare: 1.1 } }), 'flare 1.0 against 1.1'],
    [top({ neck: { style: 'crew', heightCm: 4 } }), top({ neck: { style: 'crew', heightCm: 4.1 } }), 'a collar height a crew neck never draws'],
    [top({ neck: { style: 'crew' } }), top({ neck: { style: 'square' } }), 'crew against square'],
    [top({ hem: { frontCm: 0 } }), top({ hem: { frontCm: 0.1 } }), 'hem frontCm 0 against 0.1'],
    [[{ kind: 'skirt-length', cut: { skirt: { extraCm: 0 } } }], [{ kind: 'skirt-length', cut: { skirt: { extraCm: 0.5 } } }], 'skirt extraCm 0 against 0.5'],
  ];
  for (const [a, b, why] of invisible) {
    const v = D.validateOptions([lookOf(a), lookOf(b)]);
    assert.equal(v.ok, false, why);
    assert.match(v.reason, /would look the same/, why);
    assert.deepEqual(D.visibleDifferences(a, b), [], why);
  }
  const visible = [
    [top({ body: { flare: 1.0 } }), top({ body: { flare: 1.3 } }), 'bodice flare'],
    [top({ neck: { style: 'crew' } }), top({ neck: { style: 'funnel' } }), 'bodice neckline outline'],
    [top({ hem: { shape: 'level' } }), top({ hem: { shape: 'high-low', backCm: 40 } }), 'bodice hem line'],
    [top({ body: { length: 'crop' } }), top({ body: { length: 'hip' } }), 'bodice length'],
    [top({}), top({ asym: { side: 'left', strapless: true } }), 'bodice bare shoulder'],
  ];
  for (const [a, b, reason] of visible) {
    assert.ok(D.validateOptions([lookOf(a), lookOf(b)]).ok, reason);
    assert.ok(D.visibleDifferences(a, b).includes(reason), `${reason}: ${D.visibleDifferences(a, b)}`);
  }
  const bad = D.validateDesign('options', 'new', JSON.stringify({ name: 'Opts', brief: BRIEF, note: 'n', looks: [lookOf(neutral, 'A'), lookOf(recolour, 'B')] }));
  assert.deepEqual([bad.ok, bad.field], [false, 'design.looks[1]']);
});

// ---------------------------------------------------------------------------
// Options, texts, words
// ---------------------------------------------------------------------------

test('deriveOptions is always valid against the unchanged MODULE_KINDS', () => {
  const check = (kind, cut) => {
    const o = D.deriveOptions(kind, cut);
    const K = MODULE_KINDS[kind];
    if (kind === 'bodice') assert.ok(K.necklines.includes(o.neckline), JSON.stringify(cut));
    if (['sleeve', 'skirt-length', 'trouser-leg'].includes(kind)) { assert.ok(K.lengths.includes(o.length), JSON.stringify(cut)); assert.ok(K.shapes.includes(o.shape), JSON.stringify(cut)); }
  };
  for (const fx of allFixtures) for (const p of fx.design.pieces) check(p.kind, p.cut);
  for (const kind of D.KINDS) check(kind, {});
  // every enum value of every field, one at a time
  for (const kind of D.KINDS) for (const sub of D.CUT_FIELDS[kind]) {
    const def = D.VOCAB[sub];
    if (def.t === 'list') continue;
    for (const [f, fd] of Object.entries(def)) if (fd.t === 'enum') for (const v of fd.values) check(kind, { [sub]: { [f]: v } });
  }
  assert.deepEqual(D.deriveOptions('bodice', { neck: { style: 'plunge' } }), { neckline: 'v' });
  assert.deepEqual(D.deriveOptions('bodice', { asym: { side: 'left', strapless: true } }), { neckline: 'boat' });
  assert.deepEqual(D.deriveOptions('sleeve', { sleeve: { length: 'hand', profile: 'gauntlet' } }), { length: 'wrist', shape: 'bell' });
  assert.deepEqual(D.deriveOptions('sleeve', { sleeve: { profile: 'custom', shape: { elbow: 0.85, wrist: 1.25, hem: 1.6 } } }).shape, 'bell');
  assert.deepEqual(D.deriveOptions('skirt-length', { skirt: { length: 'floor', silhouette: 'godet' } }), { length: 'maxi', shape: 'flared' });
  assert.deepEqual(D.deriveOptions('trouser-leg', { leg: { length: 'cropped', silhouette: 'column' } }), { length: 'ankle', shape: 'straight' });
  // the Standard options round-trip through cutFromOptions
  for (const kind of ['bodice', 'sleeve', 'skirt-length', 'trouser-leg']) {
    const K = MODULE_KINDS[kind];
    const combos = kind === 'bodice' ? K.necklines.map((neckline) => ({ neckline })) : K.lengths.flatMap((length) => K.shapes.map((shape) => ({ length, shape })));
    for (const o of combos) assert.deepEqual(D.deriveOptions(kind, D.cutFromOptions(kind, o)), o, `${kind} ${JSON.stringify(o)}`);
  }
});

test('VOCAB_TEXT and JOIN_RULES_TEXT fit their caps and carry the credit', () => {
  // 2,300: the colour ids and the Fashionpedia term line (review); 2,650 since Fit Standard 0.2 added the
  // base's hemLip, the waist lap, the finishes and edges (the capsule dropped the wrap again). The text goes
  // in the start_design result, not the first call, so the first-call budget is unchanged.
  assert.ok(D.VOCAB_TEXT.length <= 2650, `VOCAB_TEXT ${D.VOCAB_TEXT.length}`);
  assert.ok(D.VOCAB_TEXT.endsWith('Parameters adapted from GarmentCode (MIT)'));
  // 500, then 580 for the side-2 finishes (the wrap's base rule has gone again with the wrap)
  assert.ok(D.JOIN_RULES_TEXT.length <= 580, `JOIN_RULES_TEXT ${D.JOIN_RULES_TEXT.length}`);
  for (const w of ['halter*C', 'tiered*E', 'high-low', 'sides [both]|left|right', 'strapless bool', 'godet', 'profile']) assert.ok(D.VOCAB_TEXT.includes(w), w);
  assert.ok(!/!/.test(D.VOCAB_TEXT + D.JOIN_RULES_TEXT), 'no exclamation marks');
});

test('describeCut and fashionpediaTerms speak Fashionpedia', () => {
  const terms = D.fashionpediaTerms({ pieces: [
    { kind: 'bodice', cut: { body: { length: 'crop' }, neck: { style: 'halter' } } },
    { kind: 'sleeve', cut: { sleeve: { profile: 'bell' } } },
    { kind: 'skirt-base' },
    { kind: 'skirt-length', cut: { skirt: { silhouette: 'pencil' }, slits: [{ at: 'cb', heightCm: 18 }] } },
  ] });
  for (const t of ['crop (top)', 'halter (neck)', 'bell (sleeve)', 'pencil', 'slit']) assert.ok(terms.includes(t), t);
  for (const t of terms) assert.ok(D.FASHIONPEDIA_TERMS.includes(t), t);
  for (const fx of allFixtures) {
    for (const t of D.fashionpediaTerms(fx.design)) assert.ok(D.FASHIONPEDIA_TERMS.includes(t), `${fx.id}: ${t}`);
    for (const p of fx.design.pieces) assert.ok(D.describeCut(p.kind, p.cut).length <= 70, D.describeCut(p.kind, p.cut));
  }
  assert.equal(D.describeCut('bodice', { asym: { side: 'right', strapless: true } }), 'square (neckline), one shoulder');
});

test('patternSummary: E counts as not drafted unless measurements are entered', () => {
  const pieces = [
    { kind: 'bodice', cut: { neck: { style: 'halter' } } },
    { kind: 'sleeve', cut: { sleeve: { profile: 'lantern' } } },
    { kind: 'skirt-base' },
    { kind: 'skirt-length', cut: { skirt: { silhouette: 'tiered' } } },
  ];
  const s = D.patternSummary(pieces);
  assert.equal(s.drafted, 2);
  assert.equal(s.total, 4);
  assert.match(s.text, /^Pattern: 2 of 4 pieces drafted; 3D concept for now, with the nearest base pattern drafted: the halter neck; drafted by the pattern engine once you enter your measurements: the tiered skirt\.$/);
  const m = D.patternSummary(pieces, { measured: true });
  assert.equal(m.drafted, 3);
  assert.equal(m.pieces[3].by, 'engine');
  assert.equal(D.patternSummary([{ kind: 'bodice' }]).text, 'Pattern: 1 of 1 piece drafted.');
});

test('presets: the preset shape is checked, legacy presets pass', () => {
  for (const p of PRESETS) assert.ok(D.validatePreset({ ...p, legacy: true }).ok, p.id);
  const orbitLike = {
    id: 'test-look', label: 'Test look', name: 'Test', note: 'Two sentences. Here.', brief: BRIEF,
    modules: [{ kind: 'bodice', cut: { body: { length: 'crop' } }, faces: FACES, drape: 'crisp' }, { kind: 'sleeve', cut: { sleeve: { profile: 'bell' } }, faces: FACES }],
    lookbook: { detail: 'sleeve', movement: 'turn' },
  };
  const v = D.validatePreset(orbitLike);
  assert.ok(v.ok, v.reason);
  assert.equal(D.validatePreset({ ...orbitLike, name: undefined }).ok, false);
  assert.equal(D.validatePreset({ ...orbitLike, modules: [{ kind: 'bodice', cut: { neck: { style: 'cowl' } } }] }).field, 'preset.modules[0].cut.neck.style');
});

// ---------------------------------------------------------------------------
// draftModule with and without a cut
// ---------------------------------------------------------------------------

test('draftModule with no cut is byte-identical to the drafts before the design spec (bands A-F)', async () => {
  const want = JSON.parse(readFileSync(new URL('./fixtures/design/no-cut-snapshot.json', import.meta.url), 'utf8'));
  const got = await snapshot(draftModule);
  assert.deepEqual(Object.keys(got), Object.keys(want));
  for (const k of Object.keys(want)) assert.equal(got[k], want[k], k);
});

test('draftModule with a cut: derived options, resolved design, honest status, shape3d.design', () => {
  const M = { bust: 92, waist: 72, hip: 98, hipDepth: 20.5, height: 165 };
  const keys = (v) => (Array.isArray(v) ? (v[0] ? keys(v[0]) : []) : v && typeof v === 'object' ? Object.keys(v).sort().map((k) => [k, keys(v[k])]) : []);
  for (const fx of allFixtures) {
    const r = draftModule(fx.kind, { measurements: M, fit: { mode: 'band', band: 'B' }, cut: fx.expect.cut });
    assert.ok(r.ok, `${fx.id}: ${r.reason}`);
    assert.deepEqual(r.draft.cut, fx.expect.resolved, fx.id);
    assert.ok(['drafted', 'engine', 'concept'].includes(r.draft.patternStatus), fx.id);
    assert.ok(Array.isArray(r.draft.conceptFeatures), fx.id);
    assert.deepEqual(keys(r.draft.shape3d.design), keys(fx.expect.shape3dDesign), `${fx.id} skeleton`);
  }
  // a drafter that has not read the design yet: every feature is shown as a concept
  const r = draftModule('bodice', { measurements: M, fit: { mode: 'band', band: 'B' }, cut: { body: { length: 'crop' }, neck: { style: 'v' } } });
  assert.equal(r.draft.options.neckline, 'v');
  assert.ok(['concept', 'drafted'].includes(r.draft.patternStatus));
  if (r.draft.designPending === undefined) assert.equal(r.draft.patternStatus, 'concept');
  // refusals
  assert.match(draftModule('bodice', { measurements: M, cut: { leg: {} } }).reason, /takes: body, neck/);
  assert.equal(draftModule('bodice', { measurements: M, cut: { neck: { style: 'x' } } }).field, 'cut.neck.style');
  assert.equal(draftModule('bodice', { measurements: M, cut: {}, drape: 'wet' }).field, 'drape');
  // draftOutfit passes cut and drape through
  const o = draftOutfit([{ kind: 'bodice', cut: { neck: { style: 'halter' } }, drape: 'fluid' }, { kind: 'sleeve', cut: { sleeve: { sides: 'left' } } }], { measurements: M, fit: { mode: 'band', band: 'B' }, fabric: false });
  assert.ok(o.ok, o.reason);
  assert.equal(o.drafts[0].drape, 'fluid');
  assert.equal(o.drafts[0].shape3d.design.neck.bareSide, 'both');
  assert.equal(o.drafts[1].shape3d.design.side, 'left');
});

test('a small model that gets many fields wrong hears about all of them in one refusal', () => {
  // as sent by a 2B model that met one refusal per field and used up its steps
  const cut = { body: { length: 'shorts', fit: 'straight' }, neck: 'square', shoulder: 'flat', sleeve: 'none', skirt: 'none', leg: 'trouser-leg', hem: 'straight', asym: 'none', wrap: 'none', slits: 'none', pleats: 'none', cutouts: 'none', hemLip: 'none' };
  const piece = { kind: 'trouser-leg', cut, faces: { side1: { print: 'plain', colour: 'white' } }, drape: 'straight across' };
  const r = D.validateDesign('create', 'new', JSON.stringify({ name: 'white jeans', brief: 'white jeans', pieces: [piece] }), {});
  assert.equal(r.ok, false);
  for (const say of [/missing: design\.note/, /design\.brief must be an object/, /cut\.leg must be an object/, /side1\.colour must be one of.*"fabric":"cotton-poplin"/, /drape must be one of/]) assert.match(r.reason, say);
  assert.match(r.reason, /^5 things to correct/);
  assert.doesNotMatch(r.reason, /neck|cutouts/, 'what trousers have no use for is not worth a step');
  const fixed = D.validateDesign('create', 'new', JSON.stringify({ name: 'white jeans', brief: BRIEF, note: 'n', pieces: [{ ...piece, cut: { ...cut, leg: { silhouette: 'straight' } }, faces: FACES, drape: 'crisp' }] }), {});
  assert.ok(fixed.ok, fixed.reason);
  assert.ok(fixed.warnings.some((w) => /a trouser leg has no .*neck.* settings; left out/.test(w)));
  // one problem reads as it always did, and a missing piece list is named with the rest
  assert.match(D.validateDesign('create', 'new', JSON.stringify({ name: 'T', brief: BRIEF }), {}).reason, /design\.note\..*design\.pieces/);
});
