// The stage API (BUILD C1): node --test studio/tests/stage-api.test.mjs
// Pure helpers in Node (module ids, geometry keys, edge-band groups, join polylines, anchors,
// finish ids, the soft side light and the stage field); then the real preview in Chromium
// (skipped where Playwright or its Chromium is not installed): setOutfit keeps the camera and
// the untouched pieces' buffers, setModuleFace changes one piece's uniforms only, the display
// toggles at runtime, matte reads about L* 50 under the soft side light, highlight, showJoins,
// anchors, onPick and snapshot(shot); the capsule pieces' faces and zips; the K8 verbs (C2B:
// explodeLook, setOutfit({animate}), renderShot({closeup, apart})) on the API, safe without data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  moduleIds, geometryKey, meshGroups, ringPolylines, moduleAnchors, stageFinish,
  LIGHT_PRESETS, STAGE_FIELD, STAGE_SHOTS, MATTE_HEX,
} from '../js/preview3d.js';
import { DISPLAY_FIGURE } from '../js/display-figure.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

test('moduleIds: a draft uid names its module; else <kind>#<n> in draft order', () => {
  const ids = moduleIds([{ kind: 'bodice' }, { kind: 'skirt-base' }, { kind: 'skirt-length' }, { kind: 'skirt-length' }],
    [{ uid: 'b1' }, {}, { uid: 7 }, {}]);
  assert.deepEqual(ids, [
    { uid: 'b1', explicit: true }, { uid: 'skirt-base#0', explicit: false },
    { uid: '7', explicit: true }, { uid: 'skirt-length#1', explicit: false },
  ]);
  assert.deepEqual(moduleIds([]), []);
});

test('geometryKey: equal for the same cloth, different when a position, a triangle or a group moves', () => {
  const mesh = () => ({ positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0]), indices: new Uint32Array([0, 1, 2, 1, 3, 2]) });
  const a = mesh(); const b = mesh();
  assert.equal(geometryKey(a), geometryKey(b));
  b.positions[4] = 0.01;
  assert.notEqual(geometryKey(a), geometryKey(b));
  const c = mesh(); c.edgeBand = { start: 3, count: 3 };
  assert.notEqual(geometryKey(a), geometryKey(c));
  assert.equal(geometryKey(null), '');
});

test('meshGroups: group 1 is the edge band; gaps are cloth (group 0); no band means no groups', () => {
  const m = { indices: new Uint32Array(18) };
  assert.equal(meshGroups(m), null);
  assert.equal(meshGroups({ ...m, groups: [{ start: 0, count: 18, materialIndex: 0 }] }), null);
  assert.deepEqual(meshGroups({ ...m, edgeBand: { start: 6, count: 6 } }), [
    { start: 0, count: 6, materialIndex: 0 }, { start: 6, count: 6, materialIndex: 1 }, { start: 12, count: 6, materialIndex: 0 },
  ]);
  // whole triangles only, clipped to the index buffer
  assert.deepEqual(meshGroups({ ...m, groups: [{ start: 13, count: 40, materialIndex: 1 }] }), [
    { start: 0, count: 12, materialIndex: 0 }, { start: 12, count: 6, materialIndex: 1 },
  ]);
});

test('ringPolylines and moduleAnchors read closed rows, split half rings and named anchors', () => {
  const row = new Float64Array([1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, -1]);
  const closed = ringPolylines({ row });
  assert.equal(closed.length, 1); assert.equal(closed[0].closed, true); assert.equal(closed[0].points.length, 4);
  const split = ringPolylines({ front: [[0, 1, 2], [1, 1, 2]], back: [[0, 1, -2], [1, 1, -2]] });
  assert.deepEqual(split.map((p) => [p.id, p.closed, p.points.length]), [['front', false, 2], ['back', false, 2]]);
  assert.deepEqual(ringPolylines(null), []);
  const a = moduleAnchors({ mesh: { anchors: { 'zip-pull': { point: [10, 90, 5], normal: [1, 0, 0] }, bad: { point: [NaN, 0, 0] } } } });
  assert.deepEqual(a, [{ id: 'zip-pull', point: [10, 90, 5], normal: [1, 0, 0] }]);
  assert.deepEqual(moduleAnchors({ anchors: [{ id: 'hem-low', point: [1, 2, 3] }] }), [{ id: 'hem-low', point: [1, 2, 3], normal: null }]);
});

test('finish ids map to the luxe materials by name; matte and unknown ids are the matte face', () => {
  for (const id of ['lame', 'satin', 'duchess', 'crepe', 'leather']) assert.equal(stageFinish(id), id);
  assert.equal(stageFinish('matte'), 'plain');
  assert.equal(stageFinish('velvet'), 'plain');
  assert.equal(stageFinish(undefined), 'plain');
});

test('soft side light, stage field, shots and matte grey are as C1 says', () => {
  const L = LIGHT_PRESETS['soft-side'];
  assert.ok(L, 'soft-side preset');
  assert.ok(L.keyAzDeg >= 45 && L.keyAzDeg <= 60, 'key 45-60 degrees round from the front, camera-right (wearer-left)');
  assert.ok(L.keyElDeg >= 30, 'a high key');
  assert.ok(L.fill <= 0.35, 'fill at most 0.35');
  for (const name of ['studio', 'rim', 'soft']) assert.ok(LIGHT_PRESETS[name], `${name} kept`);
  assert.deepEqual([...STAGE_FIELD], ['#F3ECE0', '#E3D8C7']);
  assert.deepEqual([...STAGE_SHOTS], ['front', 'three', 'side', 'back', 'closeup']);
  assert.match(MATTE_HEX, /^#[0-9A-F]{6}$/i);
  assert.deepEqual([DISPLAY_FIGURE.heightCm, DISPLAY_FIGURE.bust, DISPLAY_FIGURE.waist, DISPLAY_FIGURE.hip, DISPLAY_FIGURE.hipDepth], [175, 87, 65, 93, 20]);
});

// ---------------------------------------------------------------------------
// The real preview in Chromium
// ---------------------------------------------------------------------------

let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const ORIGIN = 'http://127.0.0.1:8298';
const HARNESS = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#s{width:360px;height:540px}</style><div id="s"></div>
<script type="module">
import { createPreview } from '/js/preview3d.js';
import { draftModule } from '/js/garments/index.js';
const M = ${JSON.stringify(M)};
window.D = (p, uid) => { const r = draftModule(p.kind, { measurements: M, fit: { mode: 'band', band: 'B' }, cut: p.cut || {}, drape: p.drape }); if (r.draft && uid) r.draft.uid = uid; if (r.draft && p.faces) r.draft.faces = p.faces; return r.draft; };
window.ctl = createPreview(document.getElementById('s'), { body: ${JSON.stringify(BODY)}, motion: 'still', crossFade: false });
window.cloth = () => window.ctl._three.outfitGroup.children.filter((m) => m.isMesh && /:cloth$/.test(m.name));
window.byUid = (uid) => window.cloth().find((m) => m.userData.uid === uid);
window.uni = (m) => { const u = m.userData.faceMat.userData.faceUniforms; return [u.tint1.value.getHexString(), u.tint2.value.getHexString(), ...u.fin1.value.toArray(), ...u.fin2.value.toArray()].join(','); };
window.camKey = () => { const c = window.ctl._three.camera; c.updateMatrixWorld(); return c.matrixWorld.elements.map((v) => v.toFixed(4)).join(','); };
window.lstar = async (url, box) => {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(box.x, box.y, box.w, box.h).data;
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  let s = 0; let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const Y = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
    s += Y > 0.008856 ? 116 * Math.cbrt(Y) - 16 : 903.3 * Y; n++;
  }
  return s / n;
};
// the capsule (C1A): any set of capsule pieces, made to measure on the display figure, drawn with the capsule cut
window.capsule = async (uids) => {
  const { draftOutfit } = await import('/js/garments/index.js');
  const { pieceByUid } = await import('/js/capsule.js');
  const { setProofCut } = await import('/js/garment-mesh.js');
  setProofCut(true);
  const list = uids.map((u) => { const p = pieceByUid(u); return { kind: p.kind, cut: p.cut, drape: p.drape, faces: p.faces, reversible: true, fit: { mode: 'measure' } }; });
  const o = draftOutfit(list, { measurements: { ...M, upperArm: 30 }, fabric: false });
  return o.drafts.map((d, i) => ({ ...d, uid: uids[i] }));
};
window.ready = true;
</script>`;

async function openHarness() {
  const context = await browser.newContext({ viewport: { width: 380, height: 560 }, deviceScaleFactor: 1 });
  await context.route(new RegExp(`^${ORIGIN.replace(/[.:/]/g, '\\$&')}/`), async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/__stage.html') { await route.fulfill({ contentType: 'text/html', body: HARNESS }); return; }
    const file = path.join(ROOT, 'studio', decodeURIComponent(url.pathname));
    if (!file.startsWith(path.join(ROOT, 'studio'))) { await route.fulfill({ status: 404, body: '' }); return; }
    try {
      const type = file.endsWith('.js') ? 'text/javascript' : file.endsWith('.json') ? 'application/json' : 'application/octet-stream';
      await route.fulfill({ body: await readFile(file), contentType: type });
    } catch { await route.fulfill({ status: 404, body: '' }); }
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${ORIGIN}/__stage.html`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return { context, page, errors };
}

// a one-shoulder bodycon bodice over the skirt base, plus a knee skirt length
const ONE = { kind: 'bodice', cut: { body: { length: 'waist', fit: 'bodycon', lines: 'princess', closure: 'back-zip' }, asym: { side: 'right', strapless: true } }, drape: 'medium' };
const BASE = { kind: 'skirt-base', cut: {}, drape: 'medium' };
const LEN = { kind: 'skirt-length', cut: { skirt: { length: 'knee', silhouette: 'straight' } }, drape: 'medium' };

test('setOutfit diffs by uid: removing a piece keeps the camera and the other pieces\' buffers', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate((P) => {
      const c = window.ctl;
      c.setOutfit([window.D(P.ONE, 'u-bodice'), window.D(P.BASE, 'u-base'), window.D(P.LEN, 'u-len')]);
      const cam0 = window.camKey();
      const bod = window.byUid('u-bodice'); const geo0 = bod.geometry; const pos0 = Array.from(geo0.attributes.position.array.slice(0, 600)).join(',');
      const report = c.setOutfit([window.D(P.ONE, 'u-bodice'), window.D(P.BASE, 'u-base')]);
      const cam1 = window.camKey();
      const bod1 = window.byUid('u-bodice');
      const pos1 = Array.from(bod1.geometry.attributes.position.array.slice(0, 600)).join(',');
      // a new look with no piece in common is framed as a new look
      return { cam0, cam1, sameGeo: bod1.geometry === geo0, pos0, pos1, n: window.cloth().length, uids: window.cloth().map((m) => m.userData.uid), report: report.length };
    }, { ONE, BASE, LEN });
    assert.equal(r.cam1, r.cam0, 'camera matrix unchanged');
    assert.ok(r.sameGeo, 'the bodice keeps its geometry');
    assert.equal(r.pos1, r.pos0, 'its position buffer is unchanged');
    assert.deepEqual(r.uids.sort(), ['u-base', 'u-bodice']);
    assert.equal(r.report, 2);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('setModuleFace changes only the target\'s face uniforms, rebuilds nothing; setPreview display toggles at runtime', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate((P) => {
      const c = window.ctl;
      const faces = { side1: { finish: 'lame', colors: ['#C9CCD0'] }, side2: { finish: 'satin', colors: ['#3A3F47'] } };
      c.setOutfit([{ ...window.D(P.ONE, 'u-bodice'), faces }, { ...window.D(P.BASE, 'u-base'), faces }]);
      const before = Object.fromEntries(window.cloth().map((m) => [m.userData.uid, window.uni(m)]));
      const geos = Object.fromEntries(window.cloth().map((m) => [m.userData.uid, m.geometry]));
      const cam0 = window.camKey();
      const ok = c.setModuleFace('u-base', 'side2');
      const after = Object.fromEntries(window.cloth().map((m) => [m.userData.uid, window.uni(m)]));
      const sameGeo = window.cloth().every((m) => geos[m.userData.uid] === m.geometry);
      const bad = c.setModuleFace('nobody', 'side2');
      // display at runtime: workshop shows the adjusters, luxe hides them again; the camera stays
      const trims = () => window.ctl._three.outfitGroup.children.filter((m) => m.isMesh && /^trim:/.test(m.name)).map((m) => m.name).sort().join(' ');
      const t0 = trims();
      const s1 = c.setPreview({ display: 'workshop' });
      const t1 = trims(); const camW = window.camKey(); const builtAs = window.ctl._three.outfit.display;
      const faceKept = window.uni(window.byUid('u-base')) === after['u-base'];
      const s2 = c.setPreview({ display: 'luxe' });
      return { before, after, ok, bad, sameGeo, s1, s2, t0, t1, cam0, camW, faceKept, cam2: window.camKey(), builtAs, builtAs2: window.ctl._three.outfit.display };
    }, { ONE, BASE });
    assert.equal(r.ok, true); assert.equal(r.bad, false);
    assert.notEqual(r.after['u-base'], r.before['u-base'], 'the target turned');
    assert.equal(r.after['u-bodice'], r.before['u-bodice'], 'the other piece is untouched');
    assert.ok(r.sameGeo, 'nothing rebuilt');
    assert.equal(r.s1.display, 'workshop'); assert.equal(r.s2.display, 'luxe');
    assert.equal(r.builtAs, 'workshop', 'the outfit was rebuilt for the workshop display');
    assert.equal(r.builtAs2, 'luxe');
    assert.equal(r.camW, r.cam0, 'the camera stays on a display change');
    assert.equal(r.cam2, r.cam0);
    assert.ok(r.faceKept, 'a reversed piece stays reversed through a rebuild');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('matte under the soft side light: garment about L* 50, at least 20 L* from the field', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async (P) => {
      const c = window.ctl;
      const faces = { side1: { finish: 'lame', colors: ['#C9CCD0'] }, side2: { finish: 'satin', colors: ['#3A3F47'] } };
      c.setOutfit([{ ...window.D(P.ONE, 'u-bodice'), faces }, { ...window.D(P.BASE, 'u-base'), faces }]);
      await c.whenReady();
      const st = c.setPreview({ material: 'matte', light: 'soft-side', shot: 'front' });
      const url = c.snapshot();
      const a = c.anchors();
      const pick = (uid) => a.find((x) => x.uid === uid && x.id === 'piece');
      const patch = (p) => ({ x: Math.round(p.x) - 6, y: Math.round(p.y) - 6, w: 12, h: 12 });
      const base = await window.lstar(url, patch(pick('u-base')));
      const bodice = await window.lstar(url, patch(pick('u-bodice')));
      const field = await window.lstar(url, { x: 4, y: 4, w: 30, h: 30 });
      // trims (hardware) take the matte grey too
      const hw = window.ctl._three.outfitGroup.children.filter((m) => m.isMesh && /^trim:(metal|accent|accentGold|ribbon)$/.test(m.name));
      const hwMatte = hw.every((m) => m.material.color.getHexString() === '8d8984' || m.material.metalness === 0);
      c.setPreview({ material: 'finished' });
      const back = await window.lstar(c.snapshot(), patch(pick('u-base')));
      return { st, base, bodice, field, hwMatte, back };
    }, { ONE, BASE });
    assert.equal(r.st.material, 'matte'); assert.equal(r.st.light, 'soft-side');
    // (the measured points sit on the hip and the chest, which turn away from the side light on the real body)
    assert.ok(Math.abs(r.base - 46) <= 6, `skirt base L* ${r.base.toFixed(1)}`);
    assert.ok(Math.abs(r.bodice - 48) <= 6, `bodice L* ${r.bodice.toFixed(1)}`);
    assert.ok(r.field - Math.max(r.base, r.bodice) >= 20, `field L* ${r.field.toFixed(1)} vs garment`);
    assert.ok(r.hwMatte, 'hardware is matte');
    assert.ok(Math.abs(r.back - r.base) > 1, 'finished again differs from matte');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('highlight, showJoins, anchors, onPick and snapshot(shot)', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async (P) => {
      const c = window.ctl;
      c.setOutfit([window.D(P.ONE, 'u-bodice'), window.D(P.BASE, 'u-base'), window.D(P.LEN, 'u-len')]);
      const cam0 = window.camKey();
      const h = c.highlight('u-base');
      const em = window.byUid('u-base').userData.faceMat.emissive.getHexString();
      const emOther = window.byUid('u-bodice').userData.faceMat.emissive.getHexString();
      c.highlight(null);
      const emOff = window.byUid('u-base').userData.faceMat.emissive.getHexString();
      const joins = c.showJoins('u-base');
      const lines = window.ctl._three.outfitGroup.getObjectByName('joins').children.length;
      c.showJoins(null);
      const linesOff = window.ctl._three.outfitGroup.getObjectByName('joins').children.length;
      const a = c.anchors();
      const camAfter = window.camKey();
      const shots = {};
      for (const s of ['front', 'three', 'side', 'back', 'closeup']) shots[s] = await c.snapshot(s);
      const camShots = window.camKey();
      c.setPreview({ shot: 'closeup' });
      const camClose = window.camKey();
      return { h, em, emOther, emOff, joins, lines, linesOff, a, cam0, camAfter, camShots, camClose,
        shots: Object.fromEntries(Object.entries(shots).map(([k, v]) => [k, v ? v.slice(0, 22) + ':' + v.length : null])),
        distinct: new Set(Object.values(shots)).size };
    }, { ONE, BASE, LEN });
    assert.equal(r.h, 'u-base');
    assert.notEqual(r.em, '000000', 'the highlighted piece glows'); assert.equal(r.emOther, '000000'); assert.equal(r.emOff, '000000');
    assert.ok(r.joins.includes('skirt-length'), `skirt base join rings: ${r.joins}`);
    assert.ok(r.lines > 0); assert.equal(r.linesOff, 0);
    for (const x of r.a) {
      assert.deepEqual(Object.keys(x).sort(), ['id', 'uid', 'visible', 'x', 'y']);
      assert.ok(Number.isFinite(x.x) && Number.isFinite(x.y));
    }
    const piece = (uid) => r.a.find((x) => x.uid === uid && x.id === 'piece');
    for (const u of ['u-bodice', 'u-base', 'u-len']) assert.ok(piece(u) && piece(u).visible, `${u} has a visible piece anchor`);
    assert.ok(piece('u-bodice').y < piece('u-base').y && piece('u-base').y < piece('u-len').y, 'bodice above base above length on screen');
    assert.equal(r.camAfter, r.cam0, 'highlight, joins and anchors never move the camera');
    assert.equal(r.camShots, r.cam0, 'snapshot(shot) leaves the stage view as it was');
    assert.notEqual(r.camClose, r.cam0, 'setPreview({shot}) moves the camera (the visitor asked)');
    for (const [k, v] of Object.entries(r.shots)) assert.match(v, /^data:image\/png;base64,/, `${k} still`);
    assert.equal(r.distinct, 5, 'five different stills');
    // onPick: a click on the skirt length names it; a drag does not
    const box = await page.locator('#s canvas').boundingBox();
    // anchors again, for the camera as it is now (the close-up moved it)
    const len = await page.evaluate(() => { window.ctl.setPreview({ shot: 'front' }); return window.ctl.anchors().find((x) => x.uid === 'u-len' && x.id === 'piece'); });
    assert.ok(len.visible);
    await page.evaluate(() => { window.picked = []; window.ctl.onPick((u) => window.picked.push(u)); });
    await page.mouse.click(box.x + len.x, box.y + len.y);
    await page.mouse.click(box.x + 6, box.y + 6);
    await page.mouse.move(box.x + len.x, box.y + len.y); await page.mouse.down();
    await page.mouse.move(box.x + len.x + 40, box.y + len.y, { steps: 4 }); await page.mouse.up();
    const picked = await page.evaluate(() => window.picked);
    assert.deepEqual(picked, ['u-len', null]);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('the capsule (C1A): every piece reverses; showJoins draws the sleeve and length zips, no hardware explode; no motion lock', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setMotion('sway');
      c.setOutfit(await window.capsule(['n-tee', 'n-mini']));
      const before = { motion: c.motion, lock: c.motionLock };
      const uniMini = window.uni(window.byUid('n-mini'));
      const faceMini = c.setModuleFace('n-mini', 'side2');
      const uniMini2 = window.uni(window.byUid('n-mini'));
      const joinsMini = c.showJoins('n-mini');
      const lines = window.ctl._three.outfitGroup.getObjectByName('joins').children.map((m) => m.name.split(':').slice(0, 2).join(':'));
      c.showJoins(null);
      const linesOff = window.ctl._three.outfitGroup.getObjectByName('joins').children.length;
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini', 'n-knee']));
      const ids = window.cloth().map((m) => m.userData.uid).sort();
      const joinsTee = c.showJoins('n-tee');
      const joinsSleeve = c.showJoins('n-sleeves');
      const joinsKnee = c.showJoins('n-knee');
      c.showJoins(null);
      const anchorIds = c.anchors().filter((a) => a.uid === 'n-tee' || a.uid === 'n-mini').map((a) => `${a.uid}/${a.id}`).sort();
      const faces = {};
      for (const u of ['n-tee', 'n-sleeves', 'n-knee']) { const u0 = window.uni(window.byUid(u)); faces[u] = [c.setModuleFace(u, 'side2'), window.uni(window.byUid(u)) !== u0]; }
      const groups = window.byUid('n-knee').geometry.groups.map((g) => g.materialIndex);
      c.setMotion('walk');
      const walk = { motion: c.motion, lock: c.motionLock };
      c.setOutfit(await window.capsule(['n-waistcoat', 'n-shorts', 'n-wide']));
      const joinsWaistcoat = c.showJoins('n-waistcoat');
      const joinsShorts = c.showJoins('n-shorts');
      c.showJoins(null);
      return { before, uniMini, faceMini, uniMini2, joinsMini, lines, linesOff, ids, joinsTee, joinsSleeve, joinsKnee, anchorIds, faces, groups, walk, joinsWaistcoat, joinsShorts };
    });
    assert.deepEqual(r.before, { motion: 'sway', lock: null }, 'the capsule never holds the stage still');
    assert.equal(r.faceMini, true, 'the mini has two faces');
    assert.notEqual(r.uniMini2, r.uniMini, 'the mini turns to its Camel face');
    assert.deepEqual(r.joinsMini, ['skirt-length'], 'the mini shows its hem zip only: no wrap zip, no clasp, no explode');
    assert.ok(r.lines.length && r.lines.every((n) => n === 'join:skirt-length'), `join cord only: ${r.lines}`);
    assert.equal(r.linesOff, 0);
    assert.deepEqual(r.ids, ['n-knee', 'n-mini', 'n-sleeves', 'n-tee']);
    assert.deepEqual(r.joinsTee, ['sleeve']);
    assert.deepEqual(r.joinsSleeve, ['sleeve']);
    assert.deepEqual(r.joinsKnee, ['skirt-length']);
    assert.deepEqual(r.anchorIds, ['n-mini/join:skirt-length', 'n-mini/piece', 'n-tee/join:sleeve', 'n-tee/piece'], 'the hotspots can point at the zips');
    for (const [u, [ok, changed]] of Object.entries(r.faces)) { assert.equal(ok, true, u); assert.equal(changed, true, `${u} shows its second face`); }
    assert.ok(!r.groups.includes(1), `clean edges: no contrast edge band on the knee length (${r.groups})`);
    assert.deepEqual(r.walk, { motion: 'walk', lock: null });
    assert.deepEqual(r.joinsWaistcoat, [], 'the waistcoat has no sleeve zip');
    assert.deepEqual(r.joinsShorts, ['trouser-leg']);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('K8 (C2B): explodeLook, setOutfit({animate}) and renderShot({closeup}) are on the API and never throw on missing data', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async (P) => {
      const c = window.ctl;
      const api = ['explodeLook', 'setOutfit', 'renderShot'].map((k) => typeof c[k]);
      const empty = await c.explodeLook(true, { labels: true });
      const report = c.setOutfit([window.D(P.ONE, 'u-bodice'), window.D(P.BASE, 'u-base')], { animate: { attach: ['u-bodice', 'u-base', 'nobody'], remove: ['ghost'] } });
      const bad = c.setOutfit([window.D(P.ONE, 'u-bodice'), window.D(P.BASE, 'u-base'), window.D(P.LEN, 'u-len')], { animate: { attach: 'u-len', remove: null } });
      // drafted pieces come apart as well, each with its label, and go back exactly
      const pos0 = window.cloth().map((m) => m.position.toArray().join(',')).join(';');
      const labels = (await c.explodeLook(true, { labels: true })).map((l) => l.uid);
      const pos1 = window.cloth().map((m) => m.position.toArray().join(',')).join(';'); const apart = c.apart;
      await c.explodeLook(false);
      const pos2 = window.cloth().map((m) => m.position.toArray().join(',')).join(';');
      const shot = { yawDeg: 0, framing: 'full', light: 'studio', motion: 'still', phase: 0 };
      const urls = [c.renderShot(shot, { w: 160, h: 160, type: 'image/png', closeup: 'waist-left' }), c.renderShot(shot, { w: 160, h: 160, type: 'image/png', closeup: 'side-lacing' }), c.renderShot(shot, { w: 160, h: 240, type: 'image/png', apart: true })];
      return { api, empty, report: report.length, bad: bad.length, labels, moved: pos0 !== pos1, back: pos0 === pos2, apart, after: c.apart, urls: urls.map((u) => String(u).slice(0, 22)), distinct: new Set(urls).size };
    }, { ONE, BASE, LEN });
    assert.deepEqual(r.api, ['function', 'function', 'function']);
    assert.deepEqual(r.empty, []);
    assert.equal(r.report, 2); assert.equal(r.bad, 3);
    assert.deepEqual(r.labels, ['u-bodice', 'u-base', 'u-len']);
    assert.ok(r.moved, 'the pieces come apart');
    assert.ok(r.back, 'and go back exactly');
    assert.equal(r.apart, true); assert.equal(r.after, false);
    for (const u of r.urls) assert.match(u, /^data:image\/png;base64/);
    assert.equal(r.distinct, 3, 'two close-ups and the full look differ');
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
