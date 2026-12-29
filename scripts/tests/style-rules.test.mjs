// House style rules across the two sites (BUILD-CAPSULE package C4B): SZUGAR Studio and The
// Remnant Room, plus the "has closed" page the retired partner addresses fall back to.
//  - Body copy is never set in capitals or tracked out by CSS: no text-transform: uppercase and no
//    positive letter-spacing in any site stylesheet or the collection page template.
//  - No metallic tokens: the --silver, --chrome, --holo and --gold custom properties are gone; the
//    selection ring is the capsule's Ink (--ring).
//  - No CSS-generated words such as the old "Less" hint on an open disclosure.
//  - The shared copies stay identical: two css/base.css, two js/ux.js and two standard.js.
//  - Shared DM Sans and two licensed display faces on Studio Home only. Check that
//    every url() a stylesheet loads exists.
// Run from the repository root: node --test scripts/tests/style-rules.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITES = ['studio', 'fabric-shop'];
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

/** Every stylesheet a site owns (not its runtime/ or vendor/), plus the collection template. */
function styleSheets() {
  const out = [];
  for (const site of SITES) {
    for (const rel of [`${site}/styles.css`]) if (exists(rel)) out.push(rel);
    const css = path.join(ROOT, site, 'css');
    if (fs.existsSync(css)) for (const f of fs.readdirSync(css)) if (f.endsWith('.css')) out.push(`${site}/css/${f}`);
  }
  out.push('scripts/collection-template.html');
  return out;
}

/** The CSS text of a file: a stylesheet whole, an HTML page's <style> blocks; comments removed. */
function cssOf(rel) {
  let text = read(rel);
  if (rel.endsWith('.html')) text = [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  return text.replace(/\/\*[\s\S]*?\*\//g, '');
}

const SHEETS = styleSheets();
const PAGES = ['studio/index.html', 'fabric-shop/index.html', 'deploy/retired/site/index.html'];

test('the rule set covers every site stylesheet', () => {
  for (const must of ['studio/styles.css', 'studio/css/base.css', 'studio/css/create.css', 'fabric-shop/styles.css', 'fabric-shop/css/base.css']) {
    assert.ok(SHEETS.includes(must), must);
  }
});

test('no CSS sets copy in capitals or tracks it out', () => {
  const bad = [];
  for (const rel of [...SHEETS, ...PAGES]) {
    const css = cssOf(rel);
    for (const m of css.matchAll(/text-transform\s*:\s*(uppercase|capitalize)/gi)) bad.push(`${rel}: ${m[0]}`);
    for (const m of css.matchAll(/letter-spacing\s*:\s*([^;}\n]+)/gi)) {
      const v = m[1].trim();
      if (/^(normal|inherit|initial|unset|revert)$/.test(v) || /^0*\.?0+(px|em|rem)?$/.test(v) || /^-/.test(v)) continue;
      if (/^var\(/.test(v)) continue;
      bad.push(`${rel}: letter-spacing: ${v}`);
    }
  }
  assert.deepEqual(bad, [], 'body copy stays in sentence case at natural tracking');
});

test('no silver, chrome, holo or gold tokens; the selection ring is Ink', () => {
  const bad = [];
  for (const rel of [...SHEETS, ...PAGES]) {
    const text = rel.endsWith('.html') ? read(rel) : cssOf(rel);
    for (const m of text.matchAll(/--(silver|chrome|holo|gold)[\w-]*/gi)) bad.push(`${rel}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
  const base = read('studio/css/base.css');
  assert.match(base, /--ring:\s*#16181C;/, 'the ring is the capsule Ink');
  assert.match(base, /::selection\s*\{[^}]*var\(--ring\)/);
});

// The one word CSS may still write: the closed privacy line's "Privacy" cue (studio/css/create.css),
// a visual affordance after a summary that already says the whole sentence in the markup.
const CSS_WORDS_ALLOWED = new Set(['studio/css/create.css: Privacy']);
test('no words are written by CSS (the old "Less" hint is gone)', () => {
  const bad = [];
  for (const rel of SHEETS) {
    for (const m of cssOf(rel).matchAll(/content\s*:\s*(["'])([^"']+)\1/g)) {
      if (/[A-Za-z]{2,}/.test(m[2]) && !CSS_WORDS_ALLOWED.has(`${rel}: ${m[2]}`)) bad.push(`${rel}: content: ${m[1]}${m[2]}${m[1]}`);
    }
  }
  assert.deepEqual(bad, []);
  for (const rel of SHEETS) assert.doesNotMatch(cssOf(rel), /content\s*:\s*["'](Less|More)["']/, `${rel}: no open/close word hints`);
});

function md5(rel) { return crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, rel))).digest('hex'); }
function sameCopies(files) {
  for (const f of files) assert.ok(exists(f), `${f} exists`);
  const sums = new Set(files.map(md5));
  assert.equal(sums.size, 1, files.map((f) => `${md5(f)}  ${f}`).join('\n'));
}

test('the two base.css copies are identical', () => sameCopies(SITES.map((s) => `${s}/css/base.css`)));
test('the two ux.js copies are identical', () => sameCopies(SITES.map((s) => `${s}/js/ux.js`)));
test('the two standard.js copies are identical', () => sameCopies(['standard/szugar-fit-standard.js', 'studio/js/standard.js']));

test('shared DM Sans and DM Serif Display, and the one label face of the Studio, each licensed, only', () => {
  for (const site of SITES) {
    const dir = path.join(ROOT, site, 'fonts');
    const files = fs.readdirSync(dir).sort();
    for (const w of ['400', '500', '600']) assert.ok(files.includes(`dm-sans-latin-${w}-normal.woff2`), `${site}: DM Sans ${w}`);
    assert.ok(files.includes('OFL-DMSans.txt'), `${site}: the DM Sans licence`);
    const names = /^label-.+\.woff2$|^OFL-labels\.txt$/; // the seamstresses' name labels: the next test
    const others = files.filter((f) => !/^dm-sans-|^OFL-DMSans\.txt$|^README\.md$/.test(f) && !(site === 'studio' && names.test(f)));
    const display = site === 'studio' ? [
      'OFL-caveat.txt', 'OFL-dm-serif-display.txt',
      'caveat-latin-600-normal.woff2', 'dm-serif-display-latin-400-normal.woff2',
    ] : ['OFL-dm-serif-display.txt', 'dm-serif-display-latin-400-normal.woff2']; // the shop's headings match the Studio's
    assert.deepEqual(others, display, `${site}/fonts has exactly the intended faces and licences`);
    for (const name of display.filter((f) => f.endsWith('.woff2'))) {
      const owners = SHEETS.filter((rel) => rel.startsWith(`${site}/`) && cssOf(rel).includes(name));
      assert.deepEqual(owners, [`${site}/css/look.css`], name);
    }
  }
});

// The founder, 28 Dec: "each profile looks like a separate profile". A name label has a lettering of its own.
test("the seamstresses' name labels: every face is used by a profile, licensed, and only on the Seamstresses page", async () => {
  const { PROFILES } = await import('../../studio/js/seamstress-profiles.js');
  const used = [...new Set(Object.values(PROFILES).map((p) => p.face))].sort();
  const files = fs.readdirSync(path.join(ROOT, 'studio/fonts')).filter((f) => f.startsWith('label-')).sort();
  assert.deepEqual(files, used.map((f) => `label-${f}.woff2`).sort());
  const licences = fs.readFileSync(path.join(ROOT, 'studio/fonts/OFL-labels.txt'), 'utf8');
  for (const name of files) {
    assert.ok(licences.includes(name), `${name}: its licence`);
    assert.deepEqual(SHEETS.filter((rel) => cssOf(rel).includes(name)), ['studio/css/seamstresses.css'], name);
  }
});

test('every url() a site stylesheet loads exists', () => {
  const missing = [];
  for (const rel of SHEETS.filter((r) => r.endsWith('.css'))) {
    for (const m of cssOf(rel).matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const u = m[1];
      if (/^(data:|https?:|#)/.test(u)) continue;
      const target = path.join(path.dirname(path.join(ROOT, rel)), u.split(/[?#]/)[0]);
      if (!fs.existsSync(target)) missing.push(`${rel}: ${u}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('no retired type family is named in a site stylesheet or page', () => {
  const bad = [];
  for (const rel of [...SHEETS, ...PAGES]) {
    for (const m of read(rel).matchAll(/Unbounded|Space Grotesk|Source Code Pro|unbounded-latin|space-grotesk|source-code-pro/g)) bad.push(`${rel}: ${m[0]}`);
  }
  assert.deepEqual(bad, []);
});
