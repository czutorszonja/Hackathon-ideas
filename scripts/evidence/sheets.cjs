#!/usr/bin/env node
// Contact sheets from evidence images already on disk (no site is opened): the page is an HTML grid in
// DM Sans (the Studio's own font files), screenshotted as JPEG q75 at deviceScaleFactor 1.
//
//   strips  docs/archive/hero/demo/<mode>-strip-<size>.jpg: every frame of a capsule-route.cjs run with its step,
//           the time it was reached and the garment label (from route-<size>.json)
//   pairs   docs/archive/hero/ux/pairs/<screen>-<size>.jpg: the wave-0 "before" screenshot (docs/archive/hero/before, 3 Dec
//           2026) beside the capsule "after" at the same size (BRIEF-UX §7: Studio home, creator and the
//           one shop, The Remnant Room; the partner shops were retired on 13 Dec 2026)
//
//   node scripts/evidence/sheets.cjs [--only strips,pairs] [--out docs/archive/hero]
'use strict';
const fs = require('fs');
const path = require('path');
const L = require('./lib.cjs');

const opt = L.args();
const OUT = path.resolve(opt.out || path.join(L.ROOT, 'docs/archive/hero'));
const ONLY = opt.only ? String(opt.only).split(',') : null;
const want = (k) => !ONLY || ONLY.includes(k);
const FONT = (w) => `data:font/woff2;base64,${fs.readFileSync(path.join(L.ROOT, `studio/fonts/dm-sans-latin-${w}-normal.woff2`)).toString('base64')}`;
const img = (f) => `data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `@font-face{font-family:DM;src:url(${FONT(400)});font-weight:400}@font-face{font-family:DM;src:url(${FONT(500)});font-weight:500}
*{box-sizing:border-box;margin:0}body{background:#F6F2EA;color:#16181C;font:400 13px/1.35 DM,sans-serif;padding:14px}
h1{font:500 18px/1.2 DM,sans-serif;margin:0 0 10px}.grid{display:grid;gap:10px}figure img{display:block;width:100%;border:1px solid #DDD6CA}
figcaption{padding:5px 1px 0}figcaption b{font-weight:500}figcaption span{color:#5E5953}`;

async function sheet(browser, html, file, width) {
  const page = await browser.newPage({ viewport: { width, height: 600 }, deviceScaleFactor: 1 });
  await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // within the 150 KB an evidence image may weigh (BUILD-CAPSULE §2 and the wave-close budget check)
  for (const q of [75, 70, 64, 58, 52, 46, 40]) {
    await page.screenshot({ path: file, type: 'jpeg', quality: q, fullPage: true });
    if (fs.statSync(file).size <= 150 * 1024) break;
  }
  await page.close();
  console.log(path.relative(L.ROOT, file), `${Math.round(fs.statSync(file).size / 1024)} KB`);
}

// Frame names that differ from the step id they show (capsule-route.cjs names frames after what is seen).
const FRAME_STEP = { 'tee-mini': 'try-sample', dress: 'reverse-sleeves', 'pieces-apart': 'apart', 'long-jumpsuit': 'ask-swap', 'wide-jumpsuit': 'ask-wide', saved: 'save', reopened: 'reopen' };
const FRAME_NOTE = { 'wide-step1-legs-off': 'mid-turn, between the two change_outfit calls: Long-sleeve playsuit' };

async function strips(browser) {
  for (const mode of ['nokey', 'scripted']) {
    for (const size of ['1440', '390']) {
      const dir = path.join(OUT, 'demo', mode);
      const jf = path.join(dir, `route-${size}.json`);
      if (!fs.existsSync(jf)) continue;
      const log = JSON.parse(fs.readFileSync(jf, 'utf8'));
      const frames = fs.readdirSync(dir).filter((f) => f.endsWith(`-${size}.jpg`)).sort();
      const stepOf = (f) => {
        const id = f.replace(/^\d+-/, '').replace(`-${size}.jpg`, '');
        if (FRAME_NOTE[id]) return { atS: FRAME_NOTE[id], label: null };
        const sid = FRAME_STEP[id] || id;
        return log.steps.find((s) => sid.startsWith(s.id) || s.id.startsWith(sid)) || null;
      };
      const cols = size === '390' ? 8 : 5;
      const width = size === '390' ? 1400 : 1600;
      const title = `${mode === 'nokey' ? 'No-key run (prepared example)' : 'Scripted-model run (live assistant runtime, canned model answers)'} at ${size} px · ${log.totalS} s end to end · ${log.ok ? 'every label as §1.8 lists' : 'NOT OK'} · ${log.errors.length} console errors`;
      const cells = frames.map((f, i) => {
        const st = stepOf(f);
        const name = f.replace(/^\d+-/, '').replace(`-${size}.jpg`, '').replace(/-/g, ' ');
        return `<figure><img src="${img(path.join(dir, f))}"><figcaption><b>${i + 1}. ${esc(name)}</b><br><span>${st ? `${st.atS}${typeof st.atS === 'number' ? ' s' : ''}${st.label ? ` · ${esc(st.label)}` : ''}` : ''}</span></figcaption></figure>`;
      }).join('');
      await sheet(browser, `<h1>${esc(title)}</h1><div class="grid" style="grid-template-columns:repeat(${cols},1fr)">${cells}</div>`, path.join(OUT, 'demo', `${mode}-strip-${size}.jpg`), width);
    }
  }
}

const PAIRS = [
  ['studio-home', 'before/studio-home-first', 'screens/studio-home-first'],
  ['studio-create', 'before/studio-creator-look', 'demo/nokey/02-tee-mini'],
  ['remnant-room', 'before/remnant-first', 'screens/remnant-room-first'],
];
async function pairs(browser) {
  for (const [name, before, after] of PAIRS) {
    for (const size of ['1440', '390']) {
      const b = path.join(OUT, `${before}-${size}.jpg`); const a = path.join(OUT, `${after}-${size}.jpg`);
      if (!fs.existsSync(b) || !fs.existsSync(a)) { console.log(`skip ${name} ${size}: missing ${fs.existsSync(b) ? a : b}`); continue; }
      const html = `<h1>${esc(name.replace(/-/g, ' '))} at ${size} px: before (wave 0, 3 Dec 2026) and after (the capsule)</h1>
<div class="grid" style="grid-template-columns:1fr 1fr"><figure><img src="${img(b)}"><figcaption><b>Before</b> <span>docs/archive/hero/${esc(before)}-${size}.jpg</span></figcaption></figure>
<figure><img src="${img(a)}"><figcaption><b>After</b> <span>docs/archive/hero/${esc(after)}-${size}.jpg</span></figcaption></figure></div>`;
      await sheet(browser, html, path.join(OUT, 'ux', 'pairs', `${name}-${size}.jpg`), size === '390' ? 840 : 1600);
    }
  }
}

(async () => {
  const browser = await L.launch();
  try {
    if (want('strips')) await strips(browser);
    if (want('pairs')) await pairs(browser);
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
