// Shared helpers for the capsule evidence scripts (BUILD-CAPSULE §2, §4 C5B).
//
// The four sites are served to the browser from a working tree by Playwright route interception, at
// the origins the local profile uses (deploy/active-origins.json "local"):
//   http://127.0.0.1:8080  studio/          The Studio
//   http://localhost:8081  fabric-shop/     The Remnant Room
//   http://[::1]:8082      designers/pipacs Pipacs
//   http://[::1]:8083      designers/kavics Kavics
// so links between the sites work and nothing listens on a port. Any other host is refused, except
// the scripted model's https://relay.invalid (capsule-route.cjs). With --live the browser talks to
// the long-running servers instead (scratch/servers/start.sh, the main tree; [::1] through the
// port proxy 127.0.0.1:8119).
//
// Screenshots: deviceScaleFactor 1, 1440 x 900 and 390 x 844 (isMobile, touch), JPEG q75 (opt.dsf 2 for
// the founder's contact sheet, final-sheet.cjs; committed evidence stays at 1).
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const SITES = Object.freeze({
  studio: { origin: 'http://127.0.0.1:8080', dir: 'studio' },
  remnant: { origin: 'http://localhost:8081', dir: 'fabric-shop' },
  pipacs: { origin: 'http://[::1]:8082', dir: 'designers/pipacs' },
  kavics: { origin: 'http://[::1]:8083', dir: 'designers/kavics' },
});
const SIZES = Object.freeze({
  1440: { tag: '1440', viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false },
  390: { tag: '390', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
});
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.woff2': 'font/woff2', '.obj': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
};
const JPEG_Q = 75;
const MAX_BYTES = 150 * 1024;

/** Command-line options: --name value pairs and bare --flags. */
function args(argv = process.argv.slice(2)) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) continue;
    const k = a.slice(2);
    if (i + 1 < argv.length && !argv[i + 1].startsWith('--')) o[k] = argv[++i];
    else o[k] = true;
  }
  return o;
}

async function launch(opt = {}) {
  const a = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (opt.live) a.push('--proxy-server=http://127.0.0.1:8119', '--proxy-bypass-list=<-loopback>');
  return chromium.launch({ args: a });
}

/** The site an URL belongs to, by origin ([::1] normalised), or null. */
function siteOf(url) {
  let u;
  try { u = new URL(url); } catch { return null; }
  for (const s of Object.values(SITES)) if (u.origin === new URL(s.origin).origin) return s;
  return null;
}

/**
 * A browser context at one of SIZES that serves the four sites from `tree` (route interception), or
 * from the live servers with opt.live. opt.extraRoute(route, url) may answer other hosts first
 * (return true when it did). opt.video: a folder for a Playwright recording. opt.dsf: deviceScaleFactor (1).
 */
async function newContext(browser, size, opt = {}) {
  const s = SIZES[size];
  if (!s) throw new Error(`unknown size ${size}`);
  const context = await browser.newContext({
    viewport: s.viewport, deviceScaleFactor: opt.dsf || 1, isMobile: s.isMobile, hasTouch: s.hasTouch,
    ...(opt.video ? { recordVideo: { dir: opt.video, size: s.viewport } } : {}),
  });
  const tree = path.resolve(opt.tree || ROOT);
  await context.route(() => true, async (route) => {
    const url = route.request().url();
    if (opt.extraRoute && (await opt.extraRoute(route, url))) return;
    if (/^(data|blob):/.test(url)) return route.continue();
    const site = siteOf(url);
    if (opt.live) { if (site) return route.continue(); return route.abort('blockedbyclient'); }
    if (!site) return route.abort('blockedbyclient');
    const base = path.join(tree, site.dir);
    const rel = decodeURIComponent(new URL(url).pathname).replace(/^\/+/, '');
    let file = path.join(base, rel || 'index.html');
    if (!file.startsWith(base)) return route.fulfill({ status: 403, body: '' });
    try { if (fs.statSync(file).isDirectory()) file = path.join(file, 'index.html'); } catch { /* 404 below */ }
    try {
      const body = fs.readFileSync(file);
      return route.fulfill({ status: 200, body, headers: { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' } });
    } catch {
      return route.fulfill({ status: 404, body: 'not found', headers: { 'Content-Type': 'text/plain' } });
    }
  });
  return context;
}

/** A page that collects console errors and page errors (a 404 for an optional file is listed apart). */
async function newPage(context) {
  const page = await context.newPage();
  const errors = [];
  const missing = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`));
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/Failed to load resource: the server responded with a status of 404/.test(t)) missing.push(t.slice(0, 200));
    else errors.push(`console.error: ${t.slice(0, 300)}`);
  });
  page.on('response', (r) => { if (r.status() === 404) missing.push(`404 ${r.url().slice(0, 160)}`); });
  page.on('requestfailed', (r) => { const f = r.failure(); if (f && /blockedbyclient/i.test(f.errorText || '')) missing.push(`blocked ${r.url().slice(0, 160)}`); });
  return { page, errors, missing };
}

/** A viewport (or element / clipped) screenshot as JPEG q75 at deviceScaleFactor 1. */
async function shot(page, file, o = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // evidence JPEGs stay within the 150 KB a still may weigh (BUILD-CAPSULE §2): q75, then q70
  for (const q of [o.quality || JPEG_Q, 70]) {
    const opts = { path: file, type: 'jpeg', quality: q, ...(o.clip ? { clip: o.clip } : {}), ...(o.fullPage ? { fullPage: true } : {}), animations: 'allow', caret: 'hide' };
    if (o.locator) await o.locator.screenshot(opts);
    else await page.screenshot(opts);
    if (fs.statSync(file).size <= MAX_BYTES) break;
  }
  return file;
}

/** A PNG data URL (renderShot) written as a JPEG through the page's own canvas (no image library needed). */
async function pngToJpeg(page, dataUrl, file, quality = JPEG_Q) {
  const jpg = await page.evaluate(async ({ dataUrl, q }) => {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = dataUrl; });
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/jpeg', q / 100);
  }, { dataUrl, q: quality });
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(jpg.split(',')[1], 'base64'));
  return file;
}

/** Wait until the Studio's 3D stage has started and drawn. */
async function waitStage(page, timeout = 90000) {
  const end = Date.now() + timeout;
  for (;;) {
    const ok = await page.evaluate(async () => {
      try {
        const { App } = await import('./js/app.js');
        const c = App.page && App.page.previewController;
        if (!c) return false;
        if (c.whenReady) await c.whenReady();
        return true;
      } catch { return false; }
    }).catch(() => false);
    if (ok) return;
    if (Date.now() > end) throw new Error('the 3D stage did not start');
    await page.waitForTimeout(250);
  }
}

/** Two animation frames and a pause, so the stage has drawn what changed. */
const settle = (page, ms = 400) => page.evaluate((ms) => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, ms)))), ms);

/** The garment label above the figure (copy.js lookName) and the counter under it. */
const stageLabel = (page) => page.evaluate(() => {
  const n = document.querySelector('#stage-garment'); const c = document.querySelector('#stage-counter');
  return { name: n ? n.textContent.trim() : '', counter: c ? c.textContent.trim() : '' };
});

/** Pieces worn as uid:face, from the page's own state. */
const worn = (page) => page.evaluate(async () => {
  const { App } = await import('./js/app.js');
  return App.page.modules.map((m) => `${m.uid}:${m.faceOut === 'side2' ? 'side2' : 'side1'}`);
});

/** True when the page scrolls sideways. */
const sideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth > 0);

/** The sha256 list of the founder's reference images (git-ignored scratch), or [] where absent. */
function refHashes(tree = ROOT) {
  for (const f of [path.join(tree, 'scratch/hero/ref-hashes.txt'), '/home/user/hackathon-ideas/scratch/hero/ref-hashes.txt']) {
    try {
      return fs.readFileSync(f, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)[0]).filter(Boolean);
    } catch { /* next */ }
  }
  return [];
}

module.exports = { ROOT, SITES, SIZES, JPEG_Q, args, launch, newContext, newPage, shot, pngToJpeg, waitStage, settle, stageLabel, worn, sideways, refHashes };
