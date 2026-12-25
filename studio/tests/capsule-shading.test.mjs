// Capsule shading (BUILD C2B, shading.md §3, §5, §7 steps 1-3): node --test studio/tests/capsule-shading.test.mjs
// In Node: the fabric normal tiles (Sobel over the height tiles; the hand tile at most 3 degrees),
// the crepe calibration (specular 0.9, sheen kept on dark faces), the low hemisphere fill, the
// stage albedo, the K7 aoShade reader, the contact ring shade and the mannequin's cavity AO.
// In Chromium (skipped where Playwright or its Chromium is not installed): a crepe face draws
// through the normal-map path with Toksvig on, a module with aoShade compiles SZ_AO, one without
// does not (a missing attribute is 1), and the figure carries its AO and gesso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  sobelNormal, maxSobelSlope, handHeights, handNormalBytes, HAND_MAX_SLOPE_DEG, NORMAL_FABRICS,
  fabricNormalBytes, crepeMicroHeights, crepeRoughMottle,
} from '../js/luxe-materials.js';
import {
  STAGE_ALBEDO, CLOTH_CALIBRATION, LIGHT_PRESETS, finishLight, aoShadeOf, ringShadeInto, openEdgeVertices,
  zipToneK, ZIP_TONE_L, stageFinish,
} from '../js/preview3d.js';
import { FABRIC_FINISH_STAGE } from '../js/app.js';
import { FABRIC_OPTIONS } from '../js/fabric-options.js';
import { FINISHES } from '../js/chrome-prints.js';
import { makeMannequin } from '../js/mannequin.js';
import { FIGURE_SURFACES } from '../js/display-figure.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

// ---------------------------------------------------------------------------
// Node
// ---------------------------------------------------------------------------

const unpack = (b, i) => [b[i] / 255 * 2 - 1, b[i + 1] / 255 * 2 - 1, b[i + 2] / 255 * 2 - 1];
const slopeDeg = (n) => Math.atan2(Math.hypot(n[0], n[1]), n[2]) * 180 / Math.PI;

test('sobelNormal: a flat field is straight up; a ramp tilts against its rise; output is RGBA', () => {
  const S = 8;
  const flat = new Float32Array(S * S).fill(0.5);
  const f = sobelNormal(flat, S, 1);
  assert.equal(f.length, S * S * 4);
  for (let i = 0; i < f.length; i += 4) assert.deepEqual([f[i], f[i + 1], f[i + 2], f[i + 3]], [128, 128, 255, 255]);
  // a ramp along u (periodic, so take an inner pixel): the normal leans to -u
  const ramp = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) ramp[y * S + x] = x;
  const r = sobelNormal(ramp, S, 0.1);
  const n = unpack(r, (3 * S + 3) * 4);
  assert.ok(n[0] < -0.05 && Math.abs(n[1]) < 0.01 && n[2] > 0.9, `ramp normal ${n}`);
  assert.ok(Math.abs(maxSobelSlope(flat, S)) < 1e-12);
});

test('the hand tile: 128 px, slopes at most 3 degrees (HAND_MAX_SLOPE_DEG), cells longer down the grain', () => {
  assert.ok(HAND_MAX_SLOPE_DEG <= 3);
  const b = handNormalBytes();
  assert.equal(b.length, 128 * 128 * 4);
  let max = 0; let sx = 0; let sy = 0;
  for (let i = 0; i < b.length; i += 4) { const n = unpack(b, i); max = Math.max(max, slopeDeg(n)); sx += n[0] * n[0]; sy += n[1] * n[1]; }
  // byte rounding adds at most about half a degree
  assert.ok(max <= 3, `steepest hand slope ${max.toFixed(2)} deg`);
  assert.ok(max >= 1, 'the hand is there at all');
  // stretched along v: the relief changes faster across the grain (u) than along it
  assert.ok(sx > sy, `u slopes ${sx.toFixed(3)} > v slopes ${sy.toFixed(3)}`);
  const h = handHeights(128);
  assert.equal(h.length, 128 * 128);
});

test('the crepe micro tile: 256 px over 0.9 cm; rough + mottle tile in [0, 1]; only crepe and soft lustre take the normal path', () => {
  assert.deepEqual([...NORMAL_FABRICS], ['crepe', 'lustre']);
  const t = fabricNormalBytes('crepe');
  assert.equal(t.size, 256); assert.equal(t.periodCm, 0.9);
  assert.equal(t.bytes.length, 256 * 256 * 4);
  assert.equal(fabricNormalBytes('satin'), null);
  assert.equal(crepeMicroHeights(256).length, 256 * 256);
  const { mottle, rough } = crepeRoughMottle(128);
  for (const a of [mottle, rough]) { assert.equal(a.length, 128 * 128); assert.ok(a.every((v) => v >= 0 && v <= 1)); }
  // deterministic: the same tile every load
  assert.deepEqual(Array.from(fabricNormalBytes('crepe').bytes.slice(0, 64)), Array.from(t.bytes.slice(0, 64)));
});

test('crepe calibration: specular 0.9 on the stage, FINISHES table untouched; the other finishes as they were', () => {
  assert.equal(CLOTH_CALIBRATION.crepe.spec, 0.9);
  const c = finishLight('crepe');
  assert.equal(c.spec, 0.9); assert.equal(c.calibrated, true);
  assert.ok(c.normalScale > 0 && c.normalScale <= 1);
  assert.equal(finishLight('satin'), FINISHES.satin, 'satin is not recalibrated');
  assert.equal(finishLight('nonsense'), FINISHES.plain);
});

// (polish, 18 Dec 2026) The Remnant Room's sheen fabrics (viscose challis, silk crepe de chine, cupro,
// cotton sateen) were drawn with the evening satin preset (roughness 0.24, anisotropy 0.82, full
// specular, smoothed normals): rust viscose came out glossy and plastic, with hard streaks. They are
// the stage's soft lustre now: the crepe's cloth, a little smoother, a faint soft highlight.
test('sheen fabrics draw as soft lustre: mostly matte, a faint soft highlight, never a streak; velvet, denim and the crepes as they were', () => {
  assert.equal(FABRIC_FINISH_STAGE.sheen, 'lustre');
  assert.deepEqual({ ...FABRIC_FINISH_STAGE }, { matte: 'crepe', sheen: 'lustre', velvet: 'matte', denim: 'crepe' });
  const crepe = finishLight('crepe');
  const lustre = finishLight('lustre');
  assert.equal(lustre.calibrated, true, 'calibrated beside the crepe (the normal path, Toksvig, mottle)');
  assert.equal(lustre.aniso, 0, 'no anisotropic streak');
  assert.equal(lustre.smooth, false, 'no smoothed, mirror-clean normals');
  assert.equal(lustre.metal, 0); assert.equal(lustre.coat, 0); assert.equal(lustre.irid, 0);
  // close to the matte crepe: a little smoother (a faint highlight), never near the satin's 0.24
  assert.ok(lustre.rough >= 0.65 && lustre.rough < crepe.rough, `lustre roughness ${lustre.rough}`);
  assert.ok(crepe.rough - lustre.rough <= 0.2, 'within 0.2 of the crepe');
  assert.ok(lustre.spec <= 1);
  assert.ok(lustre.sheenRough >= 0.45, 'a soft, broad sheen, not a tight rim');
  assert.ok(lustre.normalScale > 0 && lustre.normalScale < crepe.normalScale, 'a gentler pebble than the crepe');
  // every fabric The Remnant Room stocks draws with a finish that has no streak and no mirror
  for (const f of FABRIC_OPTIONS) {
    const id = FABRIC_FINISH_STAGE[f.finish];
    const L = finishLight(stageFinish(id));
    assert.ok(id && stageFinish(id) === (id === 'matte' ? 'plain' : id), `${f.id}: ${id} is a stage finish`);
    assert.equal(L.aniso, 0, `${f.id}: no anisotropic streak`);
    assert.ok(L.rough >= 0.65, `${f.id}: roughness ${L.rough}`);
    assert.equal(L.smooth, false, `${f.id}: cloth normals`);
    assert.equal(L.metal, 0, f.id);
  }
  // the evening satin a design names keeps its own light
  assert.equal(finishLight('satin'), FINISHES.satin);
  assert.equal(FINISHES.lustre.aniso, 0);
});

test('hemisphere fill at most 0.05 in every light; no shadow blurSamples set', async () => {
  for (const [name, L] of Object.entries(LIGHT_PRESETS)) assert.ok(L.hemi <= 0.05, `${name} hemi ${L.hemi}`);
  const src = await readFile(path.join(ROOT, 'studio/js/preview3d.js'), 'utf8');
  assert.ok(!/blurSamples/.test(src), 'blurSamples deleted');
  assert.ok(!/iblIrradiance \*= 0\.7;/.test(src), 'the 0.7 cut on the room light is gone');
});

test('stage albedo: Ink, Oxblood, Camel and Pearl as calibrated; the figure stays #AC9D87', () => {
  assert.deepEqual({ ...STAGE_ALBEDO }, {
    '#16181C': '#1D1F23', '#581213': '#432628', '#A47B52': '#A47E5A', '#E6E3DE': '#E8EAEA',
  });
  const hsl = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const l = (mx + mn) / 2; const d = mx - mn;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [(h * 60 + 360) % 360, s, l];
  };
  const camel = hsl(STAGE_ALBEDO['#A47B52']);
  assert.ok(camel[0] > 20 && camel[0] < 36 && camel[1] < 0.3, `Camel brown, not mustard: ${camel.map((v) => v.toFixed(2))}`);
  const ox = hsl(STAGE_ALBEDO['#581213']);
  // (C4A) burgundy-brown sits just under red (the CAPSULE swatch #581213 is at 359 degrees): hue
  // within 15 degrees of red either side, never orange-brown (C2 review: it read red-brown)
  assert.ok((ox[0] < 15 || ox[0] > 345) && ox[1] < 0.35 && ox[2] < 0.25, `Oxblood a deep burgundy-brown: ${ox.map((v) => v.toFixed(2))}`);
  assert.ok(ox[0] > 345 || ox[0] < 3, `Oxblood not toward orange: hue ${ox[0].toFixed(1)}`);
  assert.ok(hsl(STAGE_ALBEDO['#16181C'])[2] > hsl('#16181C')[2], 'Ink lifted so its folds read');
  assert.equal(FIGURE_SURFACES.standard.color.toUpperCase(), '#AC9D87');
  // Camel clearly apart from the linen form: at least 9 L* between them, and warmer (b*)
  const fig = lab(FIGURE_SURFACES.standard.color); const cam = lab(STAGE_ALBEDO['#A47B52']);
  assert.ok(Math.abs(cam[0] - fig[0]) >= 9, `Camel L* ${cam[0].toFixed(1)} vs figure ${fig[0].toFixed(1)}`);
  assert.ok(cam[2] - fig[2] >= 4, `Camel b* ${cam[2].toFixed(1)} vs figure ${fig[2].toFixed(1)}`);
});

// CIE L*a*b* (D65) of an sRGB hex
function lab(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505; const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b; const Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

test('seam tone: a fine line 1-4 L* off every capsule face, darker on Pearl and Camel, lighter on Ink and Oxblood', () => {
  assert.ok(ZIP_TONE_L >= 1 && ZIP_TONE_L <= 4); // a seam in the face's own colour (was a tape 6 L* off it)
  const toHex = (rgbLin) => '#' + rgbLin.map((c) => Math.round(255 * Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');
  const lin = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const want = { '#16181C': +1, '#581213': +1, '#A47B52': -1, '#E6E3DE': -1 };
  for (const [swatch, albedo] of Object.entries(STAGE_ALBEDO)) {
    const k = zipToneK(albedo);
    const tape = toHex(lin(albedo).map((c) => c * k));
    const dL = lab(tape)[0] - lab(albedo)[0];
    assert.ok(Math.abs(dL) >= 1 && Math.abs(dL) <= 4, `${swatch}: seam ${dL.toFixed(1)} L* off the face`);
    assert.equal(Math.sign(dL), want[swatch], `${swatch}: darker on light faces, lighter on dark ones`);
    // the same hue: a seam, not a stripe of another colour
    const a = lab(albedo); const t = lab(tape);
    assert.ok(Math.hypot(t[1] - a[1], t[2] - a[2]) < 4, `${swatch}: tape keeps the face's hue`);
  }
  assert.equal(zipToneK('not a colour'), 1);
});

test('aoShadeOf reads K7 aoShade (array or attribute), clamps to [0, 1]; missing or wrong length is null (counts as 1)', () => {
  const positions = new Float32Array(9);
  assert.deepEqual(Array.from(aoShadeOf({ positions, aoShade: [0.5, 2, -1] })), [0.5, 1, 0]);
  assert.deepEqual(Array.from(aoShadeOf({ positions, attributes: { aoShade: { array: new Float32Array([0.25, 0.75, NaN]) } } })), [0.25, 0.75, 1]);
  assert.equal(aoShadeOf({ positions }), null);
  assert.equal(aoShadeOf({ positions, aoShade: [1, 1] }), null);
  assert.equal(aoShadeOf(null), null);
});

test('ring shade: figure vertices near a garment\'s open edge darken to the floor; far ones stay 1', () => {
  // a quad strip: its open edges are all four vertices; a closed tetrahedron has none
  assert.deepEqual(Array.from(openEdgeVertices([0, 1, 2, 2, 1, 3])).sort(), [0, 1, 2, 3]);
  assert.equal(openEdgeVertices([0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0]).length, 0);
  assert.equal(openEdgeVertices(null).length, 0);
  const fig = new Float32Array([0, 0, 0, 1, 0, 0, 10, 0, 0]);
  const out = new Float32Array(3);
  ringShadeInto(out, fig, [{ positions: new Float32Array([0, 0, 0.1]), verts: [0] }], { reach: 2.6, inner: 0.2, floor: 0.7 });
  assert.ok(Math.abs(out[0] - 0.7) < 1e-6, `at the edge ${out[0]}`);
  assert.ok(out[1] > 0.7 && out[1] < 1, `1 cm off ${out[1]}`);
  assert.equal(out[2], 1);
  ringShadeInto(out, fig, []);
  assert.deepEqual(Array.from(out), [1, 1, 1]);
});

test('the mannequin carries cavity AO in [0.6, 1]: armpits, inner thighs and under the bust darker, the rest open', () => {
  const geo = makeMannequin({});
  const ao = geo.attributes.aoShade;
  assert.ok(ao, 'aoShade attribute');
  const a = ao.array; const P = geo.attributes.position.array; const pr = geo.userData.profile;
  assert.equal(a.length, P.length / 3);
  let min = 1; let open = 0;
  for (let i = 0; i < a.length; i++) { min = Math.min(min, a[i]); if (a[i] > 0.98) open++; assert.ok(a[i] >= 0.6 - 1e-6 && a[i] <= 1 + 1e-6); }
  assert.ok(min < 0.8, `some cavity is dark (${min.toFixed(2)})`);
  assert.ok(open / a.length > 0.7, `most of the form is open (${(open / a.length * 100).toFixed(0)}%)`);
  // nothing above the shoulders but the jaw shade, and no AO at the shins
  let shin = 1; for (let i = 0; i < a.length; i++) { const y = P[3 * i + 1]; if (y < pr.kneeY - 10 && y > 10) shin = Math.min(shin, a[i]); }
  assert.ok(shin > 0.97, `shins open (${shin.toFixed(2)})`);
});

// ---------------------------------------------------------------------------
// Chromium
// ---------------------------------------------------------------------------

let chromium = null;
try { chromium = createRequire(import.meta.url)('playwright').chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

const M = { height: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const BODY = { heightCm: 175, bust: 87, waist: 65, hip: 93, hipDepth: 20 };
const ORIGIN = 'http://127.0.0.1:8297';
// C2A's capsule path gives every module mesh its K7 aoShade; window.capsule(uids, fin, false) builds
// the same pieces off the capsule path (no capsuleFinish). Every finished look carries the shade since
// 24 Dec 2026, on that path too; the missing-attribute case is the workshop display, which draws none
const HARNESS = `<!doctype html><meta charset="utf-8"><style>html,body{margin:0}#s{width:360px;height:540px}</style><div id="s"></div>
<script type="module">
import { createPreview } from '/js/preview3d.js';
const M = ${JSON.stringify(M)};
window.ctl = createPreview(document.getElementById('s'), { body: ${JSON.stringify(BODY)}, motion: 'still', crossFade: false });
window.capsule = async (uids, fin, capsulePath = true) => {
  const { draftOutfit } = await import('/js/garments/index.js');
  const { pieceByUid } = await import('/js/capsule.js');
  const { setProofCut } = await import('/js/garment-mesh.js');
  setProofCut(capsulePath);
  const list = uids.map((u) => { const p = pieceByUid(u); return { kind: p.kind, cut: p.cut, drape: p.drape, reversible: true, fit: { mode: 'measure' } }; });
  const o = draftOutfit(list, { measurements: { ...M, upperArm: 30 }, fabric: false });
  const faces = { side1: { finish: fin, colors: ['#E6E3DE'] }, side2: { finish: fin, colors: ['#16181C'] } };
  return o.drafts.map((d, i) => ({ ...d, uid: uids[i], faces }));
};
window.mats = () => window.ctl._three.outfitGroup.children.filter((m) => m.isMesh && /:cloth$/.test(m.name)).map((m) => {
  const f = m.userData.faceMat;
  return { uid: m.userData.uid, normalMap: !!f.normalMap, bumpMap: !!f.bumpMap, defines: Object.keys(f.defines || {}).sort(), ao: !!m.geometry.attributes.aoShade, zip: !!m.geometry.attributes.zipTone, zipK: f.userData.faceUniforms.zipK.value.toArray(), aniso: f.anisotropy, sheen: f.sheen, name: m.name, key: f.customProgramCacheKey ? f.customProgramCacheKey() : '' };
});
window.ready = true;
</script>`;

async function openHarness() {
  const context = await browser.newContext({ viewport: { width: 380, height: 560 }, deviceScaleFactor: 1 });
  await context.route(new RegExp(`^${ORIGIN.replace(/[.:/]/g, '\\$&')}/`), async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/__shade.html') { await route.fulfill({ contentType: 'text/html', body: HARNESS }); return; }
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
  await page.goto(`${ORIGIN}/__shade.html`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return { context, page, errors };
}

test('crepe and soft lustre draw through the normal-map path with Toksvig; satin keeps its bump; aoShade turns SZ_AO on, its absence off', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setOutfit(await window.capsule(['n-tee', 'n-mini'], 'crepe'));
      await c.whenReady(); c.snapshot();
      const crepe = window.mats();
      c.setOutfit(await window.capsule(['n-tee', 'n-mini'], 'satin'));
      await c.whenReady(); c.snapshot();
      const satin = window.mats();
      c.setOutfit(await window.capsule(['n-tee', 'n-mini'], 'lustre'));
      await c.whenReady(); c.snapshot();
      const lustre = window.mats();
      c.setOutfit(await window.capsule(['n-tee', 'n-knee'], 'crepe', false));
      await c.whenReady(); c.snapshot();
      const offPath = window.mats();
      c.setPreview({ display: 'workshop' });
      await c.whenReady(); c.snapshot();
      const noAO = window.mats();
      c.setPreview({ display: 'luxe' });
      c.setOutfit(await window.capsule(['n-tee', 'n-mini'], 'crepe'));
      await c.whenReady();
      const url = c.snapshot();
      const fig = window.ctl._three.mannequin;
      const figMat = fig.material;
      return { crepe, satin, lustre, offPath, noAO, url: url.slice(0, 22), figAO: !!fig.geometry.attributes.aoShade, figRing: !!fig.geometry.attributes.ringShade, figDefines: Object.keys(figMat.defines || {}).sort(), figColor: figMat.color.getHexString() };
    });
    for (const m of r.crepe) {
      assert.equal(m.normalMap, true, `${m.uid} crepe has the normal map`);
      assert.equal(m.bumpMap, false, `${m.uid} crepe: no bump on top`);
      assert.ok(m.defines.includes('SZ_TOKSVIG') && m.defines.includes('SZ_FABRIC'), `${m.uid} defines ${m.defines}`);
      assert.equal(m.ao, true, `${m.uid} geometry carries C2A's aoShade`);
      assert.ok(m.defines.includes('SZ_AO') && m.defines.includes('SZ_AO_DIRECT'), `${m.uid} defines ${m.defines}`);
    }
    for (const m of r.satin) {
      assert.equal(m.normalMap, false, `${m.uid} satin keeps the bump path`);
      assert.ok(!m.defines.includes('SZ_TOKSVIG'));
    }
    assert.ok(r.lustre.length >= 2, 'the soft lustre outfit drew');
    for (const m of r.lustre) {
      assert.equal(m.normalMap, true, `${m.uid} soft lustre takes the crepe's normal path`);
      assert.ok(m.defines.includes('SZ_TOKSVIG') && m.defines.includes('SZ_FABRIC'), `${m.uid} defines ${m.defines}`);
      assert.equal(m.aniso, 0, `${m.uid}: no anisotropic streak`);
      assert.equal(m.sheen, 1, `${m.uid}: a soft sheen`);
    }
    assert.ok(r.offPath.length >= 2, 'the outfit off the capsule path drew');
    for (const m of r.offPath) {
      assert.equal(m.normalMap, true, `${m.uid} crepe keeps the normal map off the capsule path`);
      assert.equal(m.ao, true, `${m.uid} carries the shade off the capsule path too`);
      assert.ok(m.defines.includes('SZ_AO'), `${m.uid} defines ${m.defines}`);
    }
    assert.ok(r.noAO.length >= 2, 'the workshop outfit drew');
    for (const m of r.noAO) {
      assert.equal(m.normalMap, true, `${m.uid} crepe keeps the normal map in the workshop display`);
      assert.ok(!m.defines.includes('SZ_AO'), `${m.uid}: no aoShade, no SZ_AO (a missing attribute is 1)`);
      assert.equal(m.ao, false);
    }
    assert.match(r.url, /^data:image\/png;base64/);
    assert.ok(r.figAO && r.figRing, 'the figure carries its cavity AO and the contact ring shade');
    assert.ok(r.figDefines.includes('SZ_FIG_AO') && r.figDefines.includes('SZ_GESSO'), `figure defines ${r.figDefines}`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});

test('(C4A) a piece with zip tapes (CFA: or waist tabs) compiles SZ_ZIP with its zipTone; a piece without, or off the capsule path, does not', { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await openHarness();
  try {
    const r = await page.evaluate(async () => {
      const c = window.ctl;
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini', 'n-midi'], 'crepe'));
      await c.whenReady(); c.snapshot();
      const on = window.mats();
      c.setOutfit(await window.capsule(['n-tee', 'n-sleeves', 'n-mini', 'n-midi'], 'crepe', false));
      await c.whenReady(); c.snapshot();
      return { on, off: window.mats() };
    });
    const joined = r.on.filter((m) => /^(sleeve|skirt-length):/.test(m.name));
    assert.equal(joined.length, 2, `the sleeves and the midi length drew: ${r.on.map((m) => m.name)}`);
    for (const m of joined) {
      assert.ok(m.zip && m.defines.includes('SZ_ZIP'), `${m.name}: zipTone and SZ_ZIP (${m.defines})`);
      // Pearl outside: the tape darker (zipToneK), never left at 1
      assert.ok(m.zipK[0] < 1 && m.zipK[0] > 0.7 && m.zipK[1] !== 1, `${m.name}: zipK ${m.zipK}`);
    }
    // (CFA) the waist tabs and their buttons on the mini are toned like the tape (zipTone, SZ_ZIP);
    // the crew top (no tape, no tab, lacing hidden) has none
    for (const m of r.on.filter((x) => /^skirt-base:/.test(x.name))) assert.ok(m.zip && m.defines.includes('SZ_ZIP'), `${m.name}: its waist tabs toned (${m.defines})`);
    for (const m of r.on.filter((x) => !/^(sleeve|skirt-length|skirt-base):/.test(x.name))) assert.ok(!m.zip && !m.defines.includes('SZ_ZIP'), `${m.name}: no tape, no SZ_ZIP`);
    for (const m of r.off) assert.ok(!m.zip && !m.defines.includes('SZ_ZIP'), `${m.name} off the capsule path: no SZ_ZIP`);
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
