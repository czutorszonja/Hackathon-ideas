#!/usr/bin/env node
// Editorial stills for the homepage chapters and the collection pages (final plan section 10.2).
// Run locally with the studio served at http://127.0.0.1:8080 (scratch/servers/start.sh); not part
// of npm test and not deployed. Our own 3D only: no reference photo is ever loaded.
//
//   node scripts/render-stills.cjs [--only orbit,comet] [--url http://127.0.0.1:8080/]
//
// For every example look in config.js PRESETS it opens /?look=<id>, waits for the stage, takes the
// five shots of lookbook-plan.js planShots (front, back, side, detail, one movement frame) with
// preview3d.renderShot at 800 px wide (deviceScaleFactor 1), downsizes each to 400 px and writes
// WebP at quality 0.72 to studio/media/looks/<id>/<shot>-<w>.webp. It renders the four Puzzleware
// moves from ORBIT's pieces to studio/media/looks/moves/<n>-<w>.webp and writes
// studio/media/looks/stills.json ({id, shot, w, h, bytes, alt, caption}) with alt text written from
// design-spec.js describeCut. Each look is shot on its own muted colour field, the same colour the
// editorial pages put behind it. A still over its byte budget is encoded again at a
// lower quality (recorded as q), never silently left over budget.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'studio', 'media', 'looks');
const arg = (name, d) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : d; };
const BASE = arg('--url', 'http://127.0.0.1:8080/');
const ONLY = (arg('--only', '') || '').split(',').filter(Boolean);
const Q = 0.72;

// Each look is shot editorially (lookbook-plan.js editorialStyle and shotPose): on its own muted
// colour field, on a dark satin form beside pale cloth (a light warm grey form beside a near-black
// top), arms lowered to 13 degrees and swung 20 degrees forwards for the side views. The fields used
// are written to stills.json, where scripts/build-collection.mjs and studio/js/editorial.js read them.
// Byte budgets (section 10.2).
const BUDGET = { opening: { 800: 110 * 1024, 400: 45 * 1024 }, other: { 800: 40 * 1024, 400: 16 * 1024 } };
// Sizes: full-length shots are 2:3; the detail is 4:5, a closer crop shown larger on the page.
const SIZE = { detail: [800, 1000] };
const sizeOf = (shot) => SIZE[shot] || [800, 1200];
// The movement still: the frame that shows most (mid-stride for a walk, three-quarter back mid-turn).
const MOVE_PHASE = { walk: 0.25, sway: 0.25, turn: 0.375 };

function savePair(dir, name, urls) {
  fs.mkdirSync(dir, { recursive: true });
  const out = {};
  for (const w of [800, 400]) {
    const buf = Buffer.from(urls[w].split(',')[1], 'base64');
    if (buf.subarray(8, 12).toString() !== 'WEBP') throw new Error(`${name}-${w}: the browser did not write WebP`);
    fs.writeFileSync(path.join(dir, `${name}-${w}.webp`), buf);
    out[w] = buf.length;
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  // a fresh page per look: one WebGL context each, nothing carried over from the last look
  const openPage = async () => {
    const p = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 });
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return p;
  };
  let page = await openPage();

  const looks = await (async () => {
    await page.goto(BASE);
    await page.waitForFunction(() => document.querySelector('#outfit-list li'), null, { timeout: 60000 });
    return page.evaluate(async () => {
      const { PRESETS } = await import('./js/config.js');
      return PRESETS.filter((p) => !p.legacy).map((p) => p.id);
    });
  })();
  const todo = ONLY.length ? looks.filter((id) => ONLY.includes(id) || (id === 'orbit' && ONLY.includes('moves'))) : looks;
  const stills = [];
  const fields = {};
  const prev = fs.existsSync(path.join(OUT, 'stills.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'stills.json'), 'utf8')) : { stills: [] };

  for (const id of todo) {
    await page.close(); page = await openPage();
    await page.goto(`${BASE}?look=${encodeURIComponent(id)}`);
    await page.waitForFunction(() => document.querySelector('#outfit-list li'), null, { timeout: 60000 });
    await page.evaluate(() => document.querySelector('#preview').scrollIntoView());
    // (waitForFunction would take an async predicate's promise as truthy: poll inside the page instead)
    await page.evaluate(async () => {
      const { App } = await import('./js/app.js');
      for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
      if (!App.page.previewController) throw new Error('the 3D stage did not start');
    });
    const res = await page.evaluate(async ({ id, sizes, budget, Q, phases, doLook, doMoves }) => {
      const { App } = await import('./js/app.js');
      const { PRESETS, FACE_COLOURS, PRINT_NAMES } = await import('./js/config.js');
      const { planShots, movementFrames } = await import('./js/lookbook-plan.js');
      const { describeCut } = await import('./js/design-spec.js');
      const THREE = await import('./vendor/three/three.module.js');
      const P = App.page; const ctl = P.previewController;
      await ctl.whenReady();
      P.setPreview({ motion: 'still', outline: false });
      const preset = PRESETS.find((p) => p.id === id);
      if (P.currentLook().look.presetId !== id) throw new Error(`the page did not open ${id}`);

      const { editorialStyle, shotPose } = await import('./js/lookbook-plan.js');
      const style = editorialStyle(preset);
      const lookDrafts = P.lookPreviewDrafts(preset.modules.map((m) => ({ kind: m.kind, cut: m.cut, faces: m.faces, drape: m.drape })));
      if (!lookDrafts.length) throw new Error(`${id}: the pieces did not draft`);

      const colourName = (cid) => (FACE_COLOURS.find((c) => c.id === cid) || { name: cid }).name.toLowerCase();
      const faceWords = (f) => (!f || !f.side1 ? '' : f.side1.print && f.side1.print !== 'plain'
        ? ` in ${PRINT_NAMES[f.side1.print].toLowerCase()} on ${colourName(f.side1.colour)}` : ` in ${colourName(f.side1.colour)}`);
      const plain = (s) => s.replace(/(\S+) \(([^)]+)\)/g, '$1 $2');
      const describe = (mods) => mods.map((m) => plain(describeCut(m.kind, m.cut)) + faceWords(m.faces)).join('; ');

      const encode = (url, w, h, key) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const out = {};
          for (const W of [800, 400]) {
            const c = document.createElement('canvas'); c.width = W; c.height = Math.round((h * W) / w);
            const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
            g.drawImage(img, 0, 0, c.width, c.height);
            let q = Q; let u = c.toDataURL('image/webp', q);
            const lim = budget[key][W];
            while (Math.ceil((u.length - u.indexOf(',') - 1) * 3 / 4) > lim && q > 0.4) { q = Math.round((q - 0.06) * 100) / 100; u = c.toDataURL('image/webp', q); }
            out[W] = u; out[`q${W}`] = q; out[`h${W}`] = c.height;
          }
          resolve(out);
        };
        img.onerror = reject; img.src = url;
      });
      const shoot = async (shot, name, key, drafts) => {
        const [w, h] = sizes[name] || sizes.full;
        const png = ctl.renderLookShots(drafts, [shot], { w, h, type: 'image/png', pose: shotPose(shot), field: style.field, mannequinTone: style.mannequinTone })[0];
        return encode(png, w, h, key);
      };

      const out = [];
      if (doLook) {
        const shots = planShots(preset);
        const desc = describe(preset.modules);
        for (const s of shots) {
          let shot = s;
          if (s.id === 'movement') shot = movementFrames(s).reduce((best, f) => (Math.abs(f.phase - phases[s.motion]) < Math.abs(best.phase - phases[s.motion]) ? f : best));
          // a detail planned at full length (a back three-quarter) is cropped neck to below the knee,
          // same camera angle: the editorial change of scale, with the long hem still in the frame
          if (s.id === 'detail' && s.framing.preset === 'full') shot = { ...s, framing: { ...s.framing, preset: 'crop', yTopCm: 146, yBottomCm: 30, halfWidthCm: 34 } };
          const key = id === PRESETS.filter((p) => !p.legacy)[0].id && s.id === 'front' ? 'opening' : 'other';
          const r = await shoot(shot, s.id, key, lookDrafts);
          const where = { front: 'from the front, full length', back: 'from behind, full length', side: s.yawDeg === 270 ? 'from her right side, full length' : 'from her left side, full length' }[s.id];
          const alt = s.id === 'detail' ? `${preset.name}, detail (${s.label.toLowerCase()}): ${s.caption}`
            : s.id === 'movement' ? `${preset.name} ${s.motion === 'turn' ? 'mid-turn, seen three-quarter from behind' : 'mid-stride'}: ${desc}.`
              : `${preset.name} ${where}: ${desc}.`;
          out.push({ id, shot: s.id, label: s.label, caption: s.caption, motion: s.motion, phase: shot.phase || 0, alt, r });
        }
      }
      if (doMoves) {
        // Puzzleware in four moves, from ORBIT's pieces (the old film's four cues, as stills)
        const base = PRESETS.find((p) => p.id === 'orbit').modules.map((m) => JSON.parse(JSON.stringify(m)));
        const face = (print, colour, side2) => ({ side1: { print, colour }, side2: { colour: side2 } });
        const step1 = base.map((m) => (m.kind === 'sleeve' ? { ...m, cut: { sleeve: { ...m.cut.sleeve, sides: 'left' } } } : m));
        const step2 = base.map((m) => (m.kind === 'sleeve' ? { ...m, cut: { sleeve: { length: 'wrist', profile: 'trumpet' } }, faces: face('plain', 'ice', 'graphite') } : m));
        const step3 = step2.map((m) => (m.kind === 'skirt-length' ? { ...m, cut: { skirt: { length: 'knee', silhouette: 'pencil' } } } : m));
        const step4 = step3.map((m) => (m.kind === 'bodice' ? { ...m, faces: face('plain', 'oxblood', 'silver') } : m));
        const moves = [
          { n: 1, mods: step1, label: 'Unzip a sleeve', caption: 'One gauntlet unzips from its armlet; the armlet stays on.' },
          { n: 2, mods: step2, label: 'Zip on another', caption: 'Ice trumpet sleeves zip onto the same armlets.' },
          { n: 3, mods: step3, label: 'Change the length', caption: 'The floor length comes off; a knee pencil length zips on.' },
          { n: 4, mods: step4, label: 'Turn it inside out', caption: 'The chrome crop turned inside out: its oxblood side.' },
        ];
        const shot = { yawDeg: 15, framing: { preset: 'full', refHeightCm: 166, centreThDeg: 0, centreRadiusCm: 0 }, light: 'studio', motion: 'still', phase: 0 };
        for (const m of moves) {
          const pieces = m.mods.map((x) => ({ kind: x.kind, cut: x.cut, faces: x.faces, drape: x.drape }));
          const drafts = P.lookPreviewDrafts(pieces);
          if (!drafts.length) throw new Error(`move ${m.n}: the pieces did not draft`);
          const r = await shoot(shot, 'moves', 'other', drafts);
          out.push({ id: 'moves', shot: String(m.n), label: m.label, caption: m.caption, alt: `${m.label}. ${m.caption} ORBIT, full length: ${describe(m.mods)}.`, r });
        }
      }
      return { out, field: style.field };
    }, { id, sizes: { full: sizeOf('front'), detail: sizeOf('detail'), moves: sizeOf('moves') }, budget: BUDGET, Q, phases: MOVE_PHASE, doLook: !ONLY.length || ONLY.includes(id), doMoves: id === 'orbit' && (!ONLY.length || ONLY.includes('moves')) });

    fields[id] = res.field;
    if (id === 'orbit') fields.moves = res.field;
    for (const s of res.out) {
      const dir = path.join(OUT, s.id);
      const bytes = savePair(dir, s.shot, s.r);
      for (const w of [800, 400]) {
        stills.push({ id: s.id, shot: s.shot, w, h: s.r[`h${w}`], bytes: bytes[w], q: s.r[`q${w}`], alt: s.alt, label: s.label, caption: s.caption, ...(s.motion ? { motion: s.motion } : {}) });
      }
      console.log(`${s.id}/${s.shot}: 800 ${bytes[800]} B (q ${s.r.q800}), 400 ${bytes[400]} B (q ${s.r.q400})`);
    }
  }
  // keep the entries of looks not rendered this time (--only)
  const done = new Set(stills.map((s) => `${s.id}/${s.shot}/${s.w}`));
  const all = [...stills, ...prev.stills.filter((s) => !done.has(`${s.id}/${s.shot}/${s.w}`))];
  const order = [...looks, 'moves'];
  const shotOrder = ['front', 'back', 'side', 'detail', 'movement', '1', '2', '3', '4'];
  all.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id) || shotOrder.indexOf(a.shot) - shotOrder.indexOf(b.shot) || b.w - a.w);
  const total = all.reduce((s, x) => s + x.bytes, 0);
  const doc = { note: 'Written by scripts/render-stills.cjs from the studio\'s own 3D looks. Do not edit by hand.', quality: Q, fields: { ...(prev.fields || {}), ...fields }, totalBytes: total, stills: all };
  fs.writeFileSync(path.join(OUT, 'stills.json'), `${JSON.stringify(doc, null, 1)}\n`);
  console.log(`stills: ${all.length}, total ${total} B`);
  if (errors.length) { console.error(`page errors:\n${errors.join('\n')}`); process.exitCode = 1; }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
