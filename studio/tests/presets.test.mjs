// The example looks, the palette and the studio cloth (final plan section 11, critique 12):
//   node --test studio/tests/presets.test.mjs
// Every preset passes the design spec, drafts at band B, has at most one feature the studio does
// not draft as a pattern (E counts as not drafted: band visitors have no measurements), and at most
// one liquid chrome or pearl holo piece. The six front silhouettes are clearly different (pairwise
// IoU below 0.85). ORBIT opens the page; the legacy ids are still accepted.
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

const DESIGNED = ['orbit', 'comet', 'pleat-static', 'meridian', 'half-moon', 'fault-line'];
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

test('PRESETS: the six example looks first, ORBIT at PRESETS[0], the legacy outfits kept', () => {
  assert.equal(PRESETS[0].id, 'orbit');
  assert.deepEqual(designed().map((p) => p.id), DESIGNED);
  assert.deepEqual(PRESETS.filter((p) => p.legacy).map((p) => p.id), LEGACY);
  assert.equal(new Set(PRESETS.map((p) => p.id)).size, PRESETS.length, 'unique ids');
  for (const id of LEGACY) {
    const p = byId(id);
    assert.equal(p.legacy, true, id);
    assert.ok(p.modules.every((m) => !m.cut && !m.faces && m.options), `${id} keeps Standard options only`);
  }
  // the change_outfit enum offers the same ids, legacy included
  for (const p of PRESETS) assert.ok(PRESET_IDS.includes(p.id), `change_outfit offers ${p.id}`);
  const schema = SiteActions.changeOutfitAction().inputSchema.properties.preset;
  for (const id of [...DESIGNED, ...LEGACY]) assert.ok(schema.enum.includes(id), `change_outfit enum has ${id}`);
});

test('every preset passes the design spec; the example looks carry name, note, brief and lookbook', () => {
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
    }
    for (const k of ['concept', 'silhouette', 'front', 'back', 'construction', 'fabric', 'not']) assert.ok(p.brief[k], `${p.id} brief.${k}`);
    assert.ok(p.lookbook && p.lookbook.detail && p.lookbook.movement, `${p.id} lookbook hint`);
    for (const m of p.modules) {
      assert.ok(m.cut && m.faces && m.drape, `${p.id}/${m.kind} has a cut, faces and drape`);
      assert.ok(SIDE1_PRINTS.includes(m.faces.side1.print), `${p.id}/${m.kind} print`);
    }
  }
  // each look is its own design
  const sigs = designed().map((p) => signature(piecesOf(p)));
  assert.equal(new Set(sigs).size, sigs.length);
});

test('every example look drafts at band B, with at most 1 non-D feature (E counted as not drafted)', () => {
  for (const p of designed()) {
    const pieces = piecesOf(p);
    const drafts = pieces.map(draftAtB);
    for (const d of drafts) assert.ok(d.pieces && d.pieces.length > 0, `${p.id}: drafted pieces`);
    const nd = notDrafted(pieces);
    assert.ok(nd.length <= 1, `${p.id}: ${nd.length} features not drafted at band B: ${nd.map((f) => `${f.kind} ${f.label} (${f.status})`).join(', ')}`);
    // the pattern summary a band visitor sees agrees: at most one piece is not fully drafted
    const ps = patternSummary(pieces, { measured: false });
    assert.ok(ps.total - ps.drafted <= 1, `${p.id}: ${ps.text}`);
    // and so do the drafts themselves
    const notFull = drafts.filter((d) => d.patternStatus && d.patternStatus !== 'drafted');
    assert.ok(notFull.length <= 1, `${p.id}: drafts not fully drafted: ${notFull.map((d) => d.patternStatus).join(', ')}`);
  }
  // each look carries exactly the one feature its brief names as a concept (or E)
  assert.match(notDrafted(piecesOf(byId('orbit')))[0].label, /princess/i);
  assert.match(notDrafted(piecesOf(byId('meridian')))[0].label, /mini/i);
  assert.match(notDrafted(piecesOf(byId('pleat-static')))[0].label, /hip/i);
  assert.match(notDrafted(piecesOf(byId('fault-line')))[0].label, /cut-?out/i);
  assert.match(notDrafted(piecesOf(byId('half-moon')))[0].label, /cut-?out/i);
  assert.match(notDrafted(piecesOf(byId('comet')))[0].label, /high-low|back/i);
});

test('at most 1 liquid chrome or pearl holo piece per look', () => {
  for (const p of designed()) {
    const shiny = shinyPieces(piecesOf(p));
    assert.ok(shiny.length <= 1, `${p.id}: ${shiny.map((x) => x.kind).join(', ')}`);
  }
});

test('the critique-12 corrections and the geometry review hold', () => {
  const kindOf = (id, kind) => byId(id).modules.find((m) => m.kind === kind);
  // ORBIT: the sleeves are plain graphite gauntlets (the chrome bodice is the one shiny piece), over
  // a black floor pencil split at the front and longer on the left
  assert.deepEqual(kindOf('orbit', 'sleeve').faces.side1, { print: 'plain', colour: 'graphite' });
  assert.equal(kindOf('orbit', 'sleeve').cut.sleeve.profile, 'gauntlet');
  assert.equal(kindOf('orbit', 'skirt-length').cut.skirt.length, 'floor');
  assert.equal(kindOf('orbit', 'skirt-length').cut.asym.side, 'left');
  // PLEAT STATIC: no princess panel
  assert.ok(!['princess', 'princess-panel'].includes(kindOf('pleat-static', 'bodice').cut.body?.lines));
  // MERIDIAN: no chrome anywhere and a mini-length column over the skirt (no midriff)
  assert.ok(byId('meridian').modules.every((m) => m.faces.side1.print === 'plain'));
  assert.equal(kindOf('meridian', 'bodice').cut.body.length, 'mini');
  // HALF-MOON: the godet maxi
  assert.equal(kindOf('half-moon', 'skirt-length').cut.skirt.silhouette, 'godet');
  // the set: at most 2 of 6 looks show a midriff (a crop or underbust bodice over a lower piece),
  // at least 2 use a mini or hip-length bodice, and ember (the accent) covers no whole piece
  const body = (p) => (p.modules.find((m) => m.kind === 'bodice') || {}).cut?.body?.length || 'waist';
  assert.ok(designed().filter((p) => ['crop', 'underbust'].includes(body(p))).length <= 2, 'midriff looks');
  assert.ok(designed().filter((p) => ['mini', 'hip'].includes(body(p))).length >= 2, 'mini or hip-length looks');
  for (const p of designed()) assert.ok(p.modules.every((m) => m.faces.side1.colour !== 'ember'), `${p.id}: no ember piece`);
  // no look leans on the shapes that render as puff (sharp or standing shoulders, sculpted sleeves, tiers)
  for (const p of designed()) for (const m of p.modules) {
    assert.ok(!['sharp', 'standing'].includes(m.cut.shoulder?.style), `${p.id}: ${m.cut.shoulder?.style}`);
    assert.ok(m.cut.sleeve?.profile !== 'sculpted' && m.cut.skirt?.silhouette !== 'tiered', p.id);
  }
  // FAULT LINE: side 2 of the skirt is pearl (a matte plain)
  assert.equal(kindOf('fault-line', 'skirt-length').faces.side2.colour, 'pearl');
  assert.equal(kindOf('fault-line', 'skirt-base').faces.side2.colour, 'pearl');
  // COMET: the back falls behind the knee (critique 9)
  assert.ok(kindOf('comet', 'bodice').cut.hem.backCm >= 50);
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

test('the page opens on ORBIT; every preset id, legacy included, is accepted by usePreset', () => {
  const page = new StudioPage();
  const s = page.getState();
  assert.equal(s.look && s.look.name, 'ORBIT');
  assert.deepEqual(page.modules.map((m) => m.kind), presetState(byId('orbit')).modules.map((m) => m.kind));
  assert.deepEqual(page.faces, STUDIO_FACES.orbit);
  for (const p of PRESETS) {
    const r = page.usePreset(p.id);
    assert.ok(r.ok, `${p.id}: ${r.reason}`);
    const st = page.getState();
    if (p.legacy) assert.equal(st.look, null, `${p.id} stays a legacy outfit`);
    else assert.equal(st.look.name, p.name, p.id);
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
