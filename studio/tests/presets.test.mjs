// The example looks, the palette and the studio cloth (final plan section 11, critique 12):
//   node --test studio/tests/presets.test.mjs
// The example looks are the capsule's six (BUILD-CAPSULE §1.7, capsule.js CAPSULE_LOOKS): every preset
// passes the design spec and drafts at band B with every piece fully drafted, each look is exactly its
// capsule pieces in the faces §1.7 names, matte crepe only (no chrome or holo). The six front silhouettes
// are clearly different (pairwise IoU below 0.85). The page opens on tee-mini; the legacy ids are still
// accepted. FACE_COLOURS keeps its 11 colours (§1.2: no colour id added, removed or repurposed).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FACE_COLOURS, PRESETS, STUDIO_FACES, STARTER_MEASUREMENTS, SIDE1_PRINTS } from '../js/config.js';
import { validatePreset, patternSummary, pieceStatus, COLOUR_IDS, signature } from '../js/design-spec.js';
import { draftModule } from '../js/garments/index.js';
import { buildOutfit } from '../js/garment-mesh.js';
import { mannequinProfile } from '../js/mannequin.js';
import { StudioPage, presetFaces, presetState } from '../js/app.js';
import { SiteActions, PRESET_IDS } from '../site-actions.js';
import { rasterise, iou } from './helpers/silhouette.mjs';
import { CAPSULE_LOOKS, CAPSULE_PIECES, lookById } from '../js/capsule.js';
import { capsuleUids } from '../js/lookbook-plan.js';

const DESIGNED = ['tee-mini', 'midi-dress', 'evening', 'trousers', 'jumpsuit', 'bermudas'];
const LEGACY = ['cargo-set', 'column', 'wide-legs'];
const designed = () => PRESETS.filter((p) => !p.legacy);
const byId = (id) => PRESETS.find((p) => p.id === id);
const FIT_B = { mode: 'band', band: 'B' };
const M = { ...STARTER_MEASUREMENTS };
const BODY = { heightCm: M.height, bust: M.bust, waist: M.waist, hip: M.hip, hipDepth: M.hipDepth };

/** The pieces a preset puts on the figure: validatePreset normalises them (bases added, armlets). */
function piecesOf(preset) {
  const v = validatePreset(preset);
  assert.ok(v.ok, `${preset.id}: ${v.reason}`);
  return v.pieces;
}

/** One feature per design decision: hem.shape and hem.backCm are one hem; cutouts.at and .sizeCm one cut-out. */
const GROUPED = new Set(['hem', 'cutouts', 'asym', 'wrap', 'slits', 'pleats']);
function featureGroup(field) {
  const parts = field.split('.');
  return GROUPED.has(parts[0]) ? parts[0] : parts.slice(0, 2).join('.');
}
/** Features of a look the studio does not draft at band B (C, and E without measurements). */
function notDrafted(pieces) {
  const out = new Map();
  pieces.forEach((p, i) => {
    for (const f of pieceStatus(p.kind, p.cut || {}).features) {
      if (f.status === 'D') continue;
      const key = `${i}:${featureGroup(f.field)}`;
      if (!out.has(key)) out.set(key, { kind: p.kind, status: f.status, label: f.label });
    }
  });
  return [...out.values()];
}

const SHINY = new Set(['chrome', 'holo']);
const shinyPieces = (pieces) => pieces.filter((p) => p.faces && SHINY.has(p.faces.side1.print));

function draftAtB(p) {
  const r = draftModule(p.kind, { fit: FIT_B, measurements: M, cut: p.cut || {}, drape: p.drape });
  assert.ok(r.ok, `${p.kind}: ${r.reason}`);
  return r.draft;
}

test('the palette has oxblood, ember and caramel, with motifs and families', () => {
  const want = { oxblood: ['#581213', 'red'], ember: ['#E8962E', 'orange'], caramel: ['#A47B52', 'brown'] };
  for (const [id, [hex, family]] of Object.entries(want)) {
    const c = FACE_COLOURS.find((x) => x.id === id);
    assert.ok(c, `${id} is in FACE_COLOURS`);
    assert.equal(c.hex.toUpperCase(), hex);
    assert.equal(c.family, family);
  }
  assert.equal(FACE_COLOURS.length, 11);
  assert.equal(new Set(FACE_COLOURS.map((c) => c.id)).size, FACE_COLOURS.length, 'unique ids');
  for (const c of FACE_COLOURS) {
    assert.match(c.hex, /^#[0-9A-F]{6}$/i, c.id);
    assert.ok(typeof c.name === 'string' && c.name.length, c.id);
    assert.ok(typeof c.family === 'string' && c.family.length, `${c.id} has a family`);
    assert.equal(c.motifs.length, 4, `${c.id}: [line, accent, dark, light]`);
    for (const m of c.motifs) assert.match(m, /^#[0-9A-F]{6}$/i, c.id);
  }
  // the design spec's colour enum and the palette are now the same list: rule 9 accepts every id
  assert.deepEqual([...COLOUR_IDS].sort(), FACE_COLOURS.map((c) => c.id).sort());
});

test('PRESETS: the six capsule looks first, in BUILD-CAPSULE §1.7 order, tee-mini at PRESETS[0], the legacy outfits kept', () => {
  assert.equal(PRESETS[0].id, 'tee-mini', 'the page opens on tee-mini');
  assert.deepEqual(designed().map((p) => p.id), DESIGNED);
  assert.deepEqual(DESIGNED, CAPSULE_LOOKS.map((l) => l.id), 'PRESETS reads capsule.js CAPSULE_LOOKS (K9, K10)');
  assert.deepEqual(PRESETS.filter((p) => p.legacy).map((p) => p.id), LEGACY);
  assert.equal(new Set(PRESETS.map((p) => p.id)).size, PRESETS.length, 'unique ids');
  for (const id of LEGACY) {
    const p = byId(id);
    assert.equal(p.legacy, true, id);
    assert.ok(p.modules.every((m) => !m.cut && !m.faces && m.options), `${id} keeps Standard options only`);
  }
  // the change_outfit enum offers the same ids, legacy included (C3B narrows DESIGNED_PRESETS to the six: K10)
  for (const p of PRESETS) assert.ok(PRESET_IDS.includes(p.id), `change_outfit offers ${p.id}`);
  const schema = SiteActions.changeOutfitAction().inputSchema.properties.preset;
  for (const id of [...DESIGNED, ...LEGACY]) assert.ok(schema.enum.includes(id), `change_outfit enum has ${id}`);
});

test('every preset passes the design spec; the capsule looks carry name, note, brief and lookbook', () => {
  for (const p of PRESETS) {
    const v = validatePreset(p);
    assert.ok(v.ok, `${p.id}: ${v.field} ${v.reason}`);
  }
  for (const p of designed()) {
    assert.ok(p.name && p.name.length <= 24, p.id);
    assert.ok(p.label.length <= 120, `${p.id} label`);
    const sentences = p.note.split(/(?<=[.?])\s+/).filter(Boolean);
    assert.equal(sentences.length, 2, `${p.id}: the designer's note is two sentences`);
    for (const t of [p.label, p.note, ...Object.values(p.brief).filter((x) => typeof x === 'string')]) {
      assert.ok(!t.includes('!'), `${p.id}: no exclamation marks`);
      assert.doesNotMatch(t, /(^|[^a-z])lode([^a-z]|$)|clasp|\bwrap\b|orbit/i, `${p.id}: no Lode or ORBIT words`);
    }
    for (const k of ['concept', 'silhouette', 'front', 'back', 'construction', 'fabric', 'not']) assert.ok(p.brief[k], `${p.id} brief.${k}`);
    assert.ok(p.lookbook && p.lookbook.detail && p.lookbook.movement, `${p.id} lookbook hint`);
    for (const m of p.modules) {
      assert.ok(m.cut && m.faces && m.drape, `${p.id}/${m.kind} has a cut, faces and drape`);
      // capsule faces name no print: plain is the default (BUILD-CAPSULE §1.2, every face plain crepe)
      assert.ok(SIDE1_PRINTS.includes(m.faces.side1.print || 'plain'), `${p.id}/${m.kind} print`);
    }
  }
  // each look is its own design
  const sigs = designed().map((p) => signature(piecesOf(p)));
  assert.equal(new Set(sigs).size, sigs.length);
});

test('each capsule look is exactly its capsule.js pieces, in the faces BUILD-CAPSULE §1.7 names', () => {
  for (const p of designed()) {
    const look = lookById(p.id);
    assert.deepEqual(capsuleUids(p), look.wear.map((w) => w.uid), `${p.id}: the modules are the look's capsule pieces`);
    p.modules.forEach((m, i) => {
      const w = look.wear[i];
      const piece = CAPSULE_PIECES.find((c) => c.uid === w.uid);
      const out = piece.faces[w.face].colour;
      const back = piece.faces[w.face === 'side1' ? 'side2' : 'side1'].colour;
      assert.equal(m.faces.side1.colour, out, `${p.id}/${w.uid} shows ${out}`);
      assert.equal(m.faces.side2.colour, back, `${p.id}/${w.uid} turns to ${back}`);
      assert.equal(m.faces.side1.print || 'plain', 'plain', `${p.id}/${w.uid}: plain`);
      assert.equal(m.faces.side1.finish, 'crepe', `${p.id}/${w.uid}: matte crepe`);
      assert.equal(m.faces.side2.finish, 'crepe', `${p.id}/${w.uid}: crepe on the reverse`);
    });
  }
  const colours = (id) => byId(id).modules.map((m) => m.faces.side1.colour);
  assert.deepEqual(colours('tee-mini'), ['pearl', 'black']);
  assert.deepEqual(colours('midi-dress'), ['black', 'black', 'black', 'black']);
  assert.deepEqual(colours('evening'), ['oxblood', 'black', 'black']);
  assert.deepEqual(colours('trousers'), ['pearl', 'pearl', 'black', 'black']);
  assert.deepEqual(colours('jumpsuit'), ['caramel', 'caramel', 'caramel']);
  assert.deepEqual(colours('bermudas'), ['pearl', 'pearl', 'caramel', 'caramel']);
  // together the six use all twelve pieces and show the Oxblood face once
  const worn = new Set(designed().flatMap((p) => capsuleUids(p)));
  assert.deepEqual([...worn].sort(), CAPSULE_PIECES.map((c) => c.uid).sort());
  assert.equal(designed().flatMap((p) => p.modules).filter((m) => m.faces.side1.colour === 'oxblood').length, 1);
});

test('every capsule look drafts at band B, every piece fully drafted', () => {
  for (const p of designed()) {
    const pieces = piecesOf(p);
    const drafts = pieces.map(draftAtB);
    for (const d of drafts) assert.ok(d.pieces && d.pieces.length > 0, `${p.id}: drafted pieces`);
    const nd = notDrafted(pieces);
    assert.equal(nd.length, 0, `${p.id}: ${nd.length} features not drafted at band B: ${nd.map((f) => `${f.kind} ${f.label} (${f.status})`).join(', ')}`);
    // the pattern summary a band visitor sees agrees
    const ps = patternSummary(pieces, { measured: false });
    assert.equal(ps.total, ps.drafted, `${p.id}: ${ps.text}`);
    const notFull = drafts.filter((d) => d.patternStatus && d.patternStatus !== 'drafted');
    assert.equal(notFull.length, 0, `${p.id}: drafts not fully drafted: ${notFull.map((d) => d.patternStatus).join(', ')}`);
  }
});

test('no liquid chrome or pearl holo in the capsule: matte crepe only', () => {
  for (const p of designed()) {
    const shiny = shinyPieces(piecesOf(p));
    assert.equal(shiny.length, 0, `${p.id}: ${shiny.map((x) => x.kind).join(', ')}`);
  }
});

test('STUDIO_FACES is per preset, with a plain black / oxblood fallback', () => {
  assert.deepEqual(STUDIO_FACES.fallback, { side1: { print: 'plain', colour: 'black' }, side2: { colour: 'oxblood' } });
  assert.equal(STUDIO_FACES.side1, undefined, 'not one choice for every look');
  const ids = new Set(FACE_COLOURS.map((c) => c.id));
  for (const [key, f] of Object.entries(STUDIO_FACES)) {
    assert.ok(key === 'fallback' || byId(key), `${key} names a preset`);
    assert.ok(SIDE1_PRINTS.includes(f.side1.print) && ids.has(f.side1.colour) && ids.has(f.side2.colour), key);
  }
  for (const p of PRESETS) {
    assert.ok(STUDIO_FACES[p.id], `${p.id} has studio cloth`);
    assert.deepEqual(presetFaces(p), STUDIO_FACES[p.id], p.id);
  }
  // the studio cloth of an example look is a plain: a piece added to it never makes a second shiny piece
  for (const p of designed()) assert.equal(STUDIO_FACES[p.id].side1.print, 'plain', p.id);
  assert.deepEqual(presetFaces({ id: 'not-a-preset', modules: [] }), STUDIO_FACES.fallback);
});

test('the page opens on tee-mini; every preset id, legacy included, is accepted by usePreset', () => {
  const page = new StudioPage();
  const s = page.getState();
  assert.equal(s.look && s.look.name, 'Tee + mini');
  assert.deepEqual(page.modules.map((m) => m.kind), presetState(byId('tee-mini')).modules.map((m) => m.kind));
  assert.deepEqual(page.modules.map((m) => m.kind), ['bodice', 'skirt-base'], 'the crew top over the mini');
  assert.deepEqual(page.faces, STUDIO_FACES['tee-mini']);
  for (const p of PRESETS) {
    const r = page.usePreset(p.id);
    assert.ok(r.ok, `${p.id}: ${r.reason}`);
    const st = page.getState();
    if (p.legacy) assert.equal(st.look, null, `${p.id} stays a legacy outfit`);
    else assert.equal(st.look.name, lookById(p.id).name, `${p.id}: named by the §1.5 rule`);
    assert.equal(page.modules.length, piecesOf(p).length, `${p.id} pieces on the figure`);
  }
  assert.equal(page.usePreset('no-such-look').ok, false);
});

test('the six front silhouettes are clearly different (pairwise IoU below 0.85)', (t) => {
  const prof = mannequinProfile(BODY);
  const masks = designed().map((p) => ({ id: p.id, mask: rasterise(buildOutfit(piecesOf(p).map(draftAtB), prof), 'front') }));
  const report = [];
  for (let i = 0; i < masks.length; i++) {
    for (let j = i + 1; j < masks.length; j++) {
      const v = iou(masks[i].mask, masks[j].mask);
      report.push(`${masks[i].id}/${masks[j].id} ${v.toFixed(3)}`);
      assert.ok(v < 0.85, `${masks[i].id} and ${masks[j].id} front IoU ${v.toFixed(3)}`);
    }
  }
  t.diagnostic(report.join('; '));
});
