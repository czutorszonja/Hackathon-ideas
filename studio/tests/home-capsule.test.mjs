// The Studio's Home for the SZUGAR capsule (BUILD-CAPSULE §1.1, §1.4, §1.5, §2, §4 C3A), checked in node:
// the headline and its sub-line; the 6 x 8 garment grid (corner "12 pieces", 5 tops down the side,
// 7 lowers across the top, 35 inner cells, each named by the §1.5 rule and carrying its pieces); the flat
// lay of the twelve pieces (on How it works); every still Home and How it works name exists, is listed in
// media/hero/stills/stills.json with its real size and is within its byte budget; no Lode, clasp, wrap
// or Orbit words on Home or the collection; Home loads none of the Studio's modules; the hero loop's and
// the grid panel's pure helpers in js/views.js.
// Run from the repository root: node --test studio/tests/home-capsule.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as C from '../js/capsule.js';
import { buildHome, COLOUR_WORDS } from '../../scripts/build-collection.mjs';
import { LOOP, nextStep, parsePieces, TITLES } from '../js/views.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const STUDIO = path.join(ROOT, 'studio');
const HERO_DIR = path.join(STUDIO, 'media/hero/stills');
const HERO = JSON.parse(readFileSync(path.join(HERO_DIR, 'stills.json'), 'utf8'));
const HTML = readFileSync(path.join(STUDIO, 'index.html'), 'utf8');
const KB = 1024;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const section = (re) => { const m = re.exec(HTML); assert.ok(m, `index.html has ${re}`); return m[0]; };
const HOME = section(/<div class="view view-home" id="home"[\s\S]*?\n {4}<\/div>\n/);
const COLLECTION = readFileSync(path.join(STUDIO, 'collection/index.html'), 'utf8');
const HOW = section(/<div class="view view-how" id="how"[\s\S]*?\n {4}<\/div>\n/);
const HERO_NAMES = ['tee-mini', 'sleeves-on', 'midi-on', 'midi-dress', 'apart', 'long-jumpsuit', 'swap-legs', 'jumpsuit', 'evening'];
const HOW_NAMES = ['how-zip-on', 'how-snap', 'how-new-shape', 'how-reverse', 'how-tabs', 'how-lacing'];
// BUILD-CAPSULE §2: a 1200 px still at most 150 KB, a 400 px one at most 30 KB; the grid and flat lay smaller
const BUDGET = { still: { 1200: 150 * KB, 780: 80 * KB, 400: 30 * KB }, grid: { 320: 18 * KB, 160: 7 * KB }, flat: { 480: 30 * KB, 240: 12 * KB } };

/** Width and height of a WebP file from its header (VP8, VP8L or VP8X). */
function webpSize(buf) {
  assert.equal(buf.subarray(0, 4).toString(), 'RIFF'); assert.equal(buf.subarray(8, 12).toString(), 'WEBP');
  const kind = buf.subarray(12, 16).toString();
  if (kind === 'VP8X') return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3) };
  if (kind === 'VP8L') { const b = buf.readUInt32LE(21); return { w: 1 + (b & 0x3fff), h: 1 + ((b >> 14) & 0x3fff) }; }
  return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff };
}
/** Visible words of a piece of markup: its text plus the attributes a visitor or a screen reader meets. */
function words(html) {
  const attrs = [...html.matchAll(/\s(?:alt|aria-label|title|data-label|data-name|data-pieces|content)="([^"]*)"/g)].map((m) => m[1]);
  const text = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ');
  return `${text} ${attrs.join(' ')}`.replace(/\s+/g, ' ');
}
const BANNED = /(^|[^a-z])lode([^a-z]|$)|clasp|\bwraps?\b|\borbit\b/i;

test('the headline speaks for the whole site; the capsule keeps its own line and count (BUILD-CAPSULE §1.1)', () => {
  assert.equal(C.HEADLINE, '12 pieces. 47 garments.');
  // since 23 Dec 2026 (the founder's note) the home opens on the capsule's own headline again
  const h1 = `<h1 id="hero-h" data-view-heading>${C.HEADLINE.replace(/ (?=\S+$)/, '&nbsp;')}</h1>`;
  const end = `<p class="loop-end" aria-hidden="true">${C.HEADLINE.replace('. ', '.<br>')}</p>`;
  assert.ok(HOME.includes(h1), `the home's H1 is ${h1}`);
  // the count is the headline's alone (the H1 and the film's end card): nothing else on the home repeats it
  assert.doesNotMatch(words(HOME.replace(h1, ' ').replace(end, ' ')), /\b(12|twelve) (pieces|basics)\b|\b47\b/i, 'beyond its headline the home never sounds as if the capsule were all there is');
  // since 20 Dec 2026 the home's sub-line says what the agents do; the §1.1 line leads the collection page
  assert.match(HOME, /<p class="home-eyebrow">An open agentic website<\/p>/);
  assert.ok(HOME.includes('<p class="home-line">Swap the sleeves, <a href="#market" class="mk-home">browse other makers’ pieces</a> or ask the studio to design something.</p>'));
  assert.ok(COLLECTION.includes(`<p class="ed-lede">${C.LOOK_LINE}</p>`), 'the §1.1 line on the collection page');
  assert.equal(C.LOOK_LINE, 'Everyday pieces that zip and snap together. Take off a length, zip on a new shape. Every piece turns inside out to a second colour.');
  assert.equal((HTML.match(/<h1\b/g) || []).length, 3, 'one H1 each on Home, Marketplace and How it works (Create names its view with an h2)');
  assert.ok(HTML.includes(`<title>SZUGAR Studio · ${C.HEADLINE}</title>`), 'the browser title carries the headline');
  assert.equal(TITLES.home, `SZUGAR Studio · ${C.HEADLINE}`, 'the router names Home the same way');
  assert.ok(HTML.includes(`<meta name="description" content="${C.HEADLINE} Swap sleeves, skirt lengths and trouser legs on a 3D figure, `), 'the description leads with it too');
  // the hero loop ends on the headline
  assert.ok(HOME.includes(end), `the loop ends on ${end}`);
});

test('the 47 (on the collection page): corner "Top ↓ · Lower →", 5 tops down, 7 lowers across, 35 inner cells, each named by the §1.5 rule with its pieces', async () => {
  assert.equal(C.GRID_TOPS.length, 5);
  assert.equal(C.GRID_LOWERS.length, 7);
  assert.equal(C.garmentCount(), 47);
  assert.equal(C.CAPSULE_GARMENTS.length, 5 + 7 + 5 * 7);
  // the block on disk is what scripts/build-collection.mjs makes
  assert.equal(await buildHome({ root: ROOT }), HTML, 'index.html capsule blocks are out of date: run node scripts/build-collection.mjs');
  // the 47 left the home on 20 Dec 2026 (it leads with the agents); the collection page keeps them
  assert.doesNotMatch(HOME, /class="g47"|id="garments"/, 'no 47 grid on the home');
  const table = /<table class="g47">[\s\S]*?<\/table>/.exec(COLLECTION)[0];
  assert.match(table, /<thead><tr><th scope="col" class="g47-corner"><span>Top ↓ · Lower →<\/span><\/th>/);
  const thead = /<thead>[\s\S]*?<\/thead>/.exec(table)[0];
  const tbody = /<tbody>[\s\S]*?<\/tbody>/.exec(table)[0];
  const rows = [...tbody.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
  const cells = (html) => [...html.matchAll(/<span class="g47-cell" data-cell="([0-9x]-[0-9x])" data-name="([^"]*)">[\s\S]*?<span class="g47-name">([^<]*)<\/span><\/span>/g)].map((m) => ({ id: m[1], name: m[2], text: m[3] }));
  const lowers = cells(thead);
  assert.equal(lowers.length, 7, '7 lowers across the top');
  assert.equal(rows.length, 5, '5 tops down the side');
  const all = [...lowers];
  lowers.forEach((c, l) => { assert.equal(c.id, `x-${l}`); assert.equal(c.name, esc(C.gridName(null, l))); });
  rows.forEach((r, t) => {
    const th = /<th scope="row">([\s\S]*?)<\/th>/.exec(r)[1];
    const [top] = cells(th);
    assert.equal(top.id, `${t}-x`, `row ${t} starts with its top alone`);
    assert.equal(top.name, esc(C.gridName(t, null)));
    const inner = [...r.matchAll(/<td>([\s\S]*?)<\/td>/g)].flatMap((m) => cells(m[1]));
    assert.equal(inner.length, 7, `row ${t}: 7 inner cells`);
    inner.forEach((c, l) => { assert.equal(c.id, `${t}-${l}`); assert.equal(c.name, esc(C.gridName(t, l))); });
    all.push(top, ...inner);
  });
  assert.equal(all.length, 47, '5 + 7 + 35 cells');
  assert.equal(new Set(all.map((c) => c.name)).size, 47, 'every garment its own name');
  assert.equal(all.filter((c) => /^\d-\d$/.test(c.id)).length, 35, '35 inner cells');
  for (const c of all) {
    assert.equal(c.text, c.name, `${c.id}: the cell names its garment in text`);
    const [t, l] = c.id.split('-').map((x) => (x === 'x' ? null : Number(x)));
    assert.ok(C.gridWear(t, l).every((w) => C.pieceByUid(w.uid) && COLOUR_WORDS[C.pieceByUid(w.uid).faces[w.face].colour]), `${c.id}: its pieces`);
    // a one-colour top and lower is a dress, playsuit or jumpsuit; otherwise the cell is the top or lower alone
    if (t != null && l != null) assert.match(c.name, /dress|playsuit|jumpsuit/, `${c.id}: ${c.name}`);
  }
  assert.ok(all.some((c) => c.name === 'Long-sleeve midi dress') && all.some((c) => c.name === 'Waistcoat wide-leg jumpsuit'), '§1.5 examples');
  assert.match(HOME, /<a class="btn ghost home-all" href="#agents">What the agents do<\/a>/, 'the second action leads to the agents');
});

test('the 47 show the palette: lone tops Pearl (waistcoat Camel), lone lowers Ink/Camel by turn, inside cells one colour, a line on the second colour', () => {
  const colour = (w) => COLOUR_WORDS[C.pieceByUid(w.uid).faces[w.face].colour];
  C.GRID_TOPS.forEach((t, i) => assert.deepEqual([...new Set(C.gridWear(i, null).map(colour))], [t.pieces[0] === 'n-waistcoat' ? 'Camel' : 'Pearl'], `top ${i} alone`));
  C.GRID_LOWERS.forEach((_, l) => assert.deepEqual([...new Set(C.gridWear(null, l).map(colour))], [l % 2 ? 'Camel' : 'Ink'], `lower ${l} alone`));
  C.GRID_TOPS.forEach((t, i) => C.GRID_LOWERS.forEach((__, l) => assert.deepEqual([...new Set(C.gridWear(i, l).map(colour))], [t.pieces[0] === 'n-waistcoat' ? 'Camel' : 'Ink'], `cell ${i}-${l}`)));
  // decision 1: the waistcoat names every one-piece "Waistcoat …"
  const names = C.GRID_LOWERS.map((_, l) => C.gridName(4, l));
  assert.deepEqual(names, ['Waistcoat mini dress', 'Waistcoat pencil dress', 'Waistcoat midi dress', 'Waistcoat playsuit', 'Waistcoat bermuda playsuit', 'Waistcoat jumpsuit', 'Waistcoat wide-leg jumpsuit']);
  assert.ok(!/Sleeveless/.test(HTML), 'no "Sleeveless …" name on Home');
  assert.ok(COLLECTION.includes(`<p class="ed-lede ed-reverse">${C.GRID_REVERSE_LINE}</p>`), 'the second-colour line over the 47 on the collection page');
  assert.equal(C.GRID_REVERSE_LINE, 'Every piece reverses, so each garment also comes in its second colour: Pearl/Ink tops, Ink/Camel lowers, Camel/Oxblood waistcoat.');
});

test('the flat lay on How it works: the twelve basics at one scale, each with its name, faces and zip edge', () => {
  const flat = /<section class="how-pieces wrap" id="basics"[\s\S]*?<\/section>/.exec(HOW)[0];
  assert.match(flat, /<h2 id="pieces-flat-h">The basics<\/h2>/);
  assert.match(HOME, /<a href="#basics">/, 'the home links to it');
  const items = [...flat.matchAll(/<li class="flat-piece" data-uid="([a-z-]+)"><img ([^>]*)><p class="flat-name">([^<]*)<\/p><p class="flat-meta">([^<]*)<\/p><p class="flat-zip">([^<]*)<\/p><\/li>/g)];
  assert.deepEqual(items.map((m) => m[1]), C.CAPSULE_PIECES.map((p) => p.uid), 'the twelve, in the piece table\'s order');
  const heights = new Set();
  for (const [, uid, img, name, meta, zip] of items) {
    const p = C.pieceByUid(uid);
    assert.equal(name, esc(p.name));
    assert.equal(meta, esc(`${p.chip} · ${COLOUR_WORDS[p.faces.side1.colour]} / ${COLOUR_WORDS[p.faces.side2.colour]}`), `${uid}: both faces`);
    assert.ok(zip.length > 8, `${uid}: where it zips`);
    assert.match(img, new RegExp(`src="media/hero/stills/flat/${uid}-240\\.webp"`));
    assert.match(img, /alt="[^"]+, laid flat, (Pearl|Ink|Camel|Oxblood) face out"/);
    heights.add(/height="(\d+)"/.exec(img)[1]);
  }
  assert.equal(heights.size, 1, 'one scale, one canvas');
});

test('every still Home and How it works name exists, is listed with its real size, and is within budget (§2)', () => {
  // the folder holds exactly the frozen filenames (C5A renders them again in place)
  const want = [];
  for (const n of [...HERO_NAMES, ...HOW_NAMES]) for (const w of [400, 780, 1200]) for (const f of ['avif', 'webp']) want.push(`${n}-${w}.${f}`);
  for (const t of ['x', 0, 1, 2, 3, 4]) for (const l of ['x', 0, 1, 2, 3, 4, 5, 6]) if (!(t === 'x' && l === 'x')) for (const w of [160, 320]) want.push(`grid/${t}-${l}-${w}.webp`);
  for (const p of C.CAPSULE_PIECES) for (const w of [240, 480]) want.push(`flat/${p.uid}-${w}.webp`);
  // the sleeves' Ink face, the cut-out Home's paper doll shows while the Ink top is on (scripts/render-hero-stills.cjs FLAT_FACES)
  for (const w of [240, 480]) want.push(`flat/n-sleeves-ink-${w}.webp`);
  const files = readdirSync(HERO_DIR, { recursive: true }).map((f) => f.split(path.sep).join('/')).filter((f) => /\.(webp|avif)$/.test(f));
  assert.deepEqual([...files].sort(), [...want].sort(), 'media/hero/stills holds the capsule stills and nothing else');
  assert.ok(!files.some((f) => /lode/.test(f)), 'no lode-* still');
  assert.deepEqual(HERO.hero, HERO_NAMES, 'the loop, in order');
  assert.deepEqual(HERO.how, HOW_NAMES);
  const listed = HERO.stills.map((s) => `${s.file}-${s.w}.${s.format}`);
  assert.deepEqual([...listed].sort(), [...want].sort(), 'stills.json lists every file');
  let firstFrame = 0;
  for (const s of HERO.stills) {
    const rel = `${s.file}-${s.w}.${s.format}`;
    const buf = readFileSync(path.join(HERO_DIR, rel));
    assert.equal(s.bytes, buf.length, `${rel}: bytes in stills.json`);
    if (s.format === 'webp') assert.deepEqual(webpSize(buf), { w: s.w, h: s.h }, `${rel}: size in stills.json`);
    else assert.equal(buf.subarray(4, 12).toString(), 'ftypavif', `${rel}: an AVIF file`);
    const set = s.file.startsWith('grid/') ? 'grid' : s.file.startsWith('flat/') ? 'flat' : 'still';
    if (set === 'still') { assert.equal(s.h, Math.round((s.w * 5) / 4), `${rel}: 4:5`); assert.ok(s.alt && s.alt.length > 30, `${rel}: alt text`); }
    if (set === 'grid') assert.equal(s.h, s.w * 1.5, `${rel}: 2:3`);
    const limit = BUDGET[set][s.w];
    assert.ok(limit && buf.length <= limit, `${rel}: ${buf.length} B, budget ${limit} B`);
    if (s.file === 'tee-mini' && s.format === 'avif') firstFrame = Math.max(firstFrame, buf.length);
  }
  assert.ok(firstFrame <= 60 * KB, `the first frame, the only picture in the first view: ${firstFrame} B`);
  // every still the markup names (src, srcset, data-src, data-srcset, the preload) exists
  const refs = new Set();
  for (const m of HTML.matchAll(/\s(?:src|srcset|data-src|data-srcset|imagesrcset)="([^"]*)"/g)) {
    for (const part of m[1].split(',')) { const u = part.trim().split(/\s+/)[0]; if (/^media\//.test(u)) refs.add(u); }
  }
  assert.ok(refs.size > 100, `Home names its stills (${refs.size})`);
  for (const u of refs) assert.ok(existsSync(path.join(STUDIO, u)), `${u} exists`);
  // the loop, the frames and the flat lay use the manifest's alt text
  for (const n of [...HERO_NAMES, ...HOW_NAMES]) {
    const s = HERO.stills.find((x) => x.file === n && x.w === 400 && x.format === 'webp');
    assert.ok(HTML.includes(`alt="${esc(s.alt)}"`), `index.html uses the manifest's alt text for ${n}`);
  }
});

test('How it works: five frames with their zips in sight, the waist tab close-up with the lacing beside it', () => {
  const heads = (html, h) => [...html.matchAll(new RegExp(`<${h}(?: class="frame-h")?>(?:<span class="frame-n">(\\d)</span> )?([^<]+)</${h}><p>([^<]+)</p>`, 'g'))].map((m) => [m[1], m[2], m[3]]);
  const strip = /<ol class="how-strip">[\s\S]*?<\/ol>/.exec(HOME)[0];
  for (const [html, h] of [[HOW, 'h2'], [strip, 'h3']]) {
    const f = heads(html, h);
    assert.deepEqual(f.map((x) => x[1]), ['Zip on', 'Snap together', 'New shape', 'Turn it inside out', 'Grows with you']);
    assert.match(f[1][2], /dress/, 'a dress when the colours match');
    assert.match(f[2][2], /slim legs come off.*wide legs zip/);
    assert.match(f[4][2], /^Each side takes in or lets out 5 cm/, '§1.6 item 4');
    const imgs = [...html.matchAll(/<img src="media\/hero\/stills\/([a-z-]+)-400\.webp"/g)].map((m) => m[1]);
    assert.deepEqual(imgs, HOW_NAMES, 'one still per frame, the last frame two close-ups');
    assert.match(html, /<div(?: class="frame-pair")?><picture>[\s\S]*?how-tabs[\s\S]*?<\/picture><picture>[\s\S]*?how-lacing[\s\S]*?<\/picture><\/div>/);
  }
  assert.match(HOW, /<h1 id="how-h" data-view-heading>How it works<\/h1>/);
  assert.match(HOW, /<a class="btn primary" href="\?sample=capsule#create">Try the sample<\/a>/);
});

test('no Lode, clasp, wrap or Orbit words on Home, How it works or the collection', () => {
  for (const [where, html] of [['Home', HOME], ['How it works', HOW]]) {
    const w = words(html);
    assert.doesNotMatch(w, BANNED, `${where}: ${(BANNED.exec(w) || [])[0]}`);
    assert.doesNotMatch(html, /lode-|orbit/i, `${where}: no Lode or ORBIT file`);
  }
  // the head and the Ask panel's examples too
  assert.doesNotMatch(words(/<head>[\s\S]*?<\/head>/.exec(HTML)[0]), BANNED, 'the page head');
  assert.doesNotMatch(HTML, /lode|clasp|orbit/i, 'index.html never names Lode, a clasp or ORBIT');
  for (const s of HERO.stills) assert.doesNotMatch(`${s.alt || ''} ${s.label || ''}`, BANNED, `stills.json ${s.file}`);
  const coll = path.join(STUDIO, 'collection');
  for (const f of readdirSync(coll).filter((x) => x.endsWith('.html'))) {
    const html = readFileSync(path.join(coll, f), 'utf8');
    assert.doesNotMatch(words(html), BANNED, `collection/${f}: ${(BANNED.exec(words(html)) || [])[0]}`);
    assert.doesNotMatch(html, /lode|clasp|orbit/i, `collection/${f}`);
  }
  const looks = JSON.parse(readFileSync(path.join(STUDIO, 'media/looks/stills.json'), 'utf8'));
  for (const s of looks.stills) assert.doesNotMatch(`${s.alt} ${s.caption || ''}`, BANNED, `media/looks ${s.id}/${s.shot}`);
});

test('Home paints from its markup alone: no Studio module, the first frame preloaded, the rest fetched after load', () => {
  const scripts = [...HTML.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(scripts, ['js/views.js', 'site.js', 'js/ux.js']);
  const views = readFileSync(path.join(STUDIO, 'js/views.js'), 'utf8');
  assert.doesNotMatch(views, /^import .*(app|config|capsule|preview3d)\.js/m, 'views.js imports no Studio module at the top (app.js is a lazy import)');
  const preloads = [...HTML.matchAll(/<link rel="preload" as="image"[^>]*>/g)].map((m) => m[0]);
  assert.equal(preloads.length, 1);
  assert.match(preloads[0], /imagesrcset="media\/hero\/stills\/tee-mini-400\.avif 400w, media\/hero\/stills\/tee-mini-780\.avif 780w, media\/hero\/stills\/tee-mini-1200\.avif 1200w"/);
  const loop = /<figure class="home-figure hero-loop"[\s\S]*?<\/figure>/.exec(HOME)[0];
  const eager = [...loop.matchAll(/<img [^>]*>/g)].filter((m) => /\ssrc="/.test(m[0]));
  assert.equal(eager.length, 1, 'only the first frame has a src in the markup');
  // below the first view everything waits
  const below = HOME.slice(HOME.indexOf('</section>'));
  for (const m of below.matchAll(/<img [^>]*>/g)) assert.match(m[0], /loading="lazy"/, m[0].slice(0, 90));
});

test('js/views.js helpers: the loop steps through nine stills and the headline, the grid panel reads a cell', () => {
  assert.ok(LOOP.frameMs >= 1500 && LOOP.frameMs <= 4000, 'about 2.4 s a still');
  assert.ok(LOOP.endMs >= LOOP.frameMs, 'the headline holds a little longer');
  const seen = [0];
  for (let i = 0; i < 10; i++) seen.push(nextStep(seen[seen.length - 1], 9));
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0], 'stills 0-8, the headline (9), then round again');
  assert.equal(nextStep(0, 0), 1);
  assert.deepEqual(parsePieces('Crew top · Pearl|Mini · Ink'), [{ name: 'Crew top', colour: 'Pearl' }, { name: 'Mini', colour: 'Ink' }]);
  assert.deepEqual(parsePieces(''), []);
  assert.deepEqual(parsePieces('Waistcoat'), [{ name: 'Waistcoat', colour: '' }]);
});

test('no founder reference image among the stills (when the reference hash list is present)', (t) => {
  const list = path.join(ROOT, 'scratch/hero/ref-hashes.txt');
  // the wave close checks the same list over every changed image; here it is read when the checkout has it
  if (!existsSync(list)) { t.diagnostic('scratch/hero/ref-hashes.txt is not in this checkout: nothing to compare'); return; }
  const banned = new Set(readFileSync(list, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)[0]));
  const dirs = [HERO_DIR, path.join(STUDIO, 'media/looks')];
  for (const d of dirs) for (const f of readdirSync(d, { recursive: true }).map(String).filter((x) => /\.(webp|avif|png|jpe?g)$/.test(x))) {
    const h = createHash('sha256').update(readFileSync(path.join(d, f))).digest('hex');
    assert.ok(!banned.has(h), `${path.relative(ROOT, path.join(d, f))} is a reference image`);
  }
});
