#!/usr/bin/env node
// The static collection pages and the capsule blocks of the Studio's Home (BUILD-CAPSULE §1.4-§1.7,
// §4 C3A). Made from config.js PRESETS (the capsule's six looks), capsule.js (the twelve pieces, the
// 47 garments and their names), studio/media/looks/stills.json (scripts/render-stills.cjs),
// studio/media/hero/stills/stills.json (scripts/render-hero-stills.cjs) and
// scripts/collection-template.html.
//   studio/collection/index.html   H1 "Collection", one card per look (its picture, its garment name,
//                                  "Try this look"), then the 6 x 8 grid of the 47 garments
//   studio/collection/<id>.html    the whole garment first, then the back and the three-quarter view,
//                                  "The pieces" (the Pieces apart still, one sentence, a chip per piece
//                                  with the face it shows), "Also makes" (every other garment these
//                                  pieces make), "Try this look", "All looks" and a closed "How it was
//                                  designed" (note, brief, Fashionpedia terms, pattern line)
//   studio/index.html              the blocks between <!-- name:start --> and <!-- name:end -->: the flat lay of
//                                  the twelve pieces on How it works, and on the home the order's cloth, the
//                                  shop's stock, the marketplace wall and the basics (home-blocks.mjs)
// Ivory, DM Sans (css/base.css) and the Studio's header; the collection pages have no script at all.
//
//   node scripts/build-collection.mjs           write the pages and the Home blocks
//   node scripts/build-collection.mjs --check   fail if a page or a Home block on disk differs from the build
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { basics, orderFacts, orderLay, orderShop, wall } from './home-blocks.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STUDIO = join(ROOT, 'studio');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BRIEF = [['concept', 'Concept'], ['silhouette', 'Silhouette'], ['front', 'Front'], ['back', 'Back'], ['construction', 'Construction'], ['fabric', 'Fabric'], ['not', 'Not']];
/** Look names in sentence case: "EVENING" -> "Evening"; a name already in sentence case stays as it is. */
export const sentenceName = (name) => { const s = String(name); if (s !== s.toUpperCase()) return s.charAt(0).toUpperCase() + s.slice(1); const l = s.toLowerCase(); return l.charAt(0).toUpperCase() + l.slice(1); };
/** The colour words of the capsule (BUILD-CAPSULE §1.2): ids as config.js FACE_COLOURS keeps them. */
export const COLOUR_WORDS = Object.freeze({ pearl: 'Pearl', black: 'Ink', caramel: 'Camel', oxblood: 'Oxblood' });
/** The one construction sentence per look, shown with its Pieces apart still under "The pieces". */
export const DETAIL = Object.freeze({
  'tee-mini': ['The pieces', 'Two pieces: the crew top laps over the mini and snaps at the waist; the mini carries the zip for a longer length.'],
  'midi-dress': ['The pieces', 'Four pieces in one colour: the sleeves zip onto the cap, the midi length zips onto the mini 36 cm below the waist.'],
  evening: ['The pieces', 'Three pieces: the waistcoat turned to its Oxblood face, and the knee length zipped onto the mini.'],
  trousers: ['The pieces', 'Four pieces: elbow sleeves on the crew top, and the slim ankle legs zipped onto the shorts 6 cm below the crotch.'],
  jumpsuit: ['The pieces', 'Three pieces, all on their Camel face: the waistcoat over the shorts, with the wide legs zipped on.'],
  bermudas: ['The pieces', 'Four pieces: the bell sleeves zip onto the cap, the knee legs onto the shorts.'],
});
/** Where each piece zips (the flat lay's line under its name). */
export const ZIP_LINE = Object.freeze({
  'n-tee': 'Sleeves zip on at the cap', 'n-waistcoat': 'No sleeve zip: worn as it is',
  'n-sleeves': 'Zip onto the crew top at the cap', 'n-elbow': 'Zip onto the crew top at the cap', 'n-bell': 'Zip onto the crew top at the cap',
  'n-mini': 'A length zips on 36 cm below the waist', 'n-knee': 'Zips onto the mini', 'n-midi': 'Zips onto the mini',
  'n-shorts': 'Legs zip on 6 cm below the crotch', 'n-bermuda': 'Zip onto the shorts', 'n-trouser': 'Zip onto the shorts', 'n-wide': 'Zip onto the shorts',
});

async function capsuleData(root) {
  const studio = join(root, 'studio');
  const C = await import(pathToFileURL(join(studio, 'js/capsule.js')).href);
  const { PRESETS } = await import(pathToFileURL(join(studio, 'js/config.js')).href);
  return { C, PRESETS };
}

/** A worn list's pieces as "Name · Colour" words. */
const pieceWords = (C, wear) => wear.map((w) => { const p = C.pieceByUid(w.uid); return { uid: w.uid, name: p.name, colour: COLOUR_WORDS[p.faces[w.face === 'side2' ? 'side2' : 'side1'].colour] }; });

/**
 * The 6 x 8 garment grid (BUILD-CAPSULE §1.4, §1.5): corner "Top ↓ · Lower →" (UX item 18), the five top states down the
 * side, the seven lower states across the top, the 35 garments that are a top with a lower inside,
 * each cell its garment's name (one colour: a dress, playsuit or jumpsuit) and its picture. prefix is
 * the path back to studio/ ('' on Home, '../' in the collection). Each cell is a button carrying its
 * pieces (data-pieces) for Home's "tap to show the pieces" (js/views.js). The collection has no script,
 * so there (interactive: false) a cell is a plain picture and its name, not a button.
 */
export function gridMarkup(C, { prefix = '', interactive = true } = {}) {
  const thumb = (id) => `<img src="${prefix}media/hero/stills/grid/${id}-160.webp" srcset="${prefix}media/hero/stills/grid/${id}-160.webp 160w, ${prefix}media/hero/stills/grid/${id}-320.webp 320w" sizes="(min-width: 820px) 120px, 12vw" width="160" height="240" loading="lazy" decoding="async" alt="">`;
  const cell = (t, l) => {
    const id = `${t == null ? 'x' : t}-${l == null ? 'x' : l}`;
    const name = C.gridName(t, l);
    const pieces = pieceWords(C, C.gridWear(t, l)).map((p) => `${p.name} · ${p.colour}`).join('|');
    if (!interactive) return `<span class="g47-cell" data-cell="${id}" data-name="${esc(name)}">${thumb(id)}<span class="g47-name">${esc(name)}</span></span>`;
    return `<button type="button" class="g47-cell" data-cell="${id}" data-name="${esc(name)}" data-pieces="${esc(pieces)}">${thumb(id)}<span class="g47-name">${esc(name)}</span></button>`;
  };
  const head = C.GRID_LOWERS.map((_, l) => `<th scope="col">${cell(null, l)}</th>`).join('');
  const rows = C.GRID_TOPS.map((_, t) => `      <tr><th scope="row">${cell(t, null)}</th>${C.GRID_LOWERS.map((__, l) => `<td>${cell(t, l)}</td>`).join('')}</tr>`).join('\n');
  // (FU1A/FU1B) the grid shows each piece alone in its first or second colour; the line that says
  // so (capsule.js GRID_REVERSE_LINE) sits under the heading: Home's home-head, the collection's lede
  return `<div class="g47-wrap">
    <table class="g47">
      <caption class="sr-only">The 47 garments: tops down the side, lowers across the top; each inside cell is the top worn with the lower in one colour.</caption>
      <thead><tr><th scope="col" class="g47-corner"><span>Top ↓ · Lower →</span></th>${head}</tr></thead>
      <tbody>
${rows}
      </tbody>
    </table>
    </div>`;
}

/** The flat lay: the twelve pieces at one scale, side 1 out, each with its name, chip, faces and zip. */
export function flatMarkup(C, { prefix = '', h = 157 } = {}) {
  const items = C.CAPSULE_PIECES.map((p) => {
    const f = (s) => COLOUR_WORDS[p.faces[s].colour];
    return `      <li class="flat-piece" data-uid="${p.uid}"><img src="${prefix}media/hero/stills/flat/${p.uid}-240.webp" srcset="${prefix}media/hero/stills/flat/${p.uid}-240.webp 240w, ${prefix}media/hero/stills/flat/${p.uid}-480.webp 480w" sizes="(min-width: 820px) 200px, 30vw" width="240" height="${h}" loading="lazy" decoding="async" alt="${esc(`${p.name}, laid flat, ${f('side1')} face out`)}"><p class="flat-name">${esc(p.name)}</p><p class="flat-meta">${esc(p.chip)} · ${f('side1')} / ${f('side2')}</p><p class="flat-zip">${esc(ZIP_LINE[p.uid])}</p></li>`;
  }).join('\n');
  return `<ul class="flat">
${items}
    </ul>`;
}

/** Every garment a look's pieces make, other than the look itself, named in the look's faces. */
export function alsoMakes(C, look) {
  const uids = look.wear.map((w) => w.uid);
  const own = C.garmentKey(uids);
  return C.CAPSULE_GARMENTS.filter((g) => g.pieces.every((u) => uids.includes(u)) && g.key !== own)
    .map((g) => C.garmentName(g.pieces.map((u) => look.wear.find((w) => w.uid === u))).label);
}

/** Replace the block between <!-- name:start --> and <!-- name:end --> (markers kept). */
export function putBlock(html, name, body) {
  const a = `<!-- ${name}:start -->`; const b = `<!-- ${name}:end -->`;
  const i = html.indexOf(a); const j = html.indexOf(b);
  if (i < 0 || j < i) throw new Error(`studio/index.html has no ${a} ... ${b} block`);
  return `${html.slice(0, i + a.length)}\n    ${body}\n    ${html.slice(j)}`;
}

/** Every page of the collection: Map of path (relative to studio/collection) to HTML; plus home: the Home blocks. */
export async function buildCollection({ root = ROOT } = {}) {
  const studio = join(root, 'studio');
  const { C, PRESETS } = await capsuleData(root);
  const { fashionpediaTerms, patternSummary } = await import(pathToFileURL(join(studio, 'js/design-spec.js')).href);
  const { patternLine } = await import(pathToFileURL(join(studio, 'js/copy.js')).href);
  const S = JSON.parse(readFileSync(join(studio, 'media/looks/stills.json'), 'utf8'));
  const tpl = readFileSync(join(root, 'scripts/collection-template.html'), 'utf8');
  const looks = PRESETS.filter((p) => !p.legacy).map((p) => ({ ...p, look: C.lookById(p.id) }));
  for (const p of looks) {
    if (!p.look) throw new Error(`config.js PRESETS has ${p.id}, which is not a capsule.js CAPSULE_LOOKS id`);
    if (!DETAIL[p.id]) throw new Error(`build-collection.mjs DETAIL has no sentence for ${p.id}`);
  }
  const still = (id, shot, w) => {
    const s = S.stills.find((x) => x.id === id && x.shot === shot && x.w === w);
    if (!s) throw new Error(`stills.json has no ${id}/${shot}-${w}: run node scripts/render-stills.cjs`);
    return s;
  };
  const src = (id, shot, w) => `../media/looks/${id}/${shot}-${w}.webp`;
  const img = (id, shot, sizes, { eager = false, alt = null } = {}) => {
    const a = still(id, shot, 400);
    return `<img src="${src(id, shot, 400)}" srcset="${src(id, shot, 400)} 400w, ${src(id, shot, 800)} 800w" sizes="${sizes}" width="${a.w}" height="${a.h}" alt="${esc(alt ?? a.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  };
  const preload = (id, sizes) => `<link rel="preload" as="image" type="image/webp" href="${src(id, 'front', 400)}" imagesrcset="${src(id, 'front', 400)} 400w, ${src(id, 'front', 800)} 800w" imagesizes="${sizes}" fetchpriority="high">`;
  const page = ({ title, description, main, pre, here }) => tpl
    .replace('{{title}}', esc(title)).replace('{{description}}', esc(description)).replace('{{preload}}', pre)
    .replaceAll('{{navCollection}}', here ? ' aria-current="page"' : '').replace('{{main}}', main);
  const CARD_SIZES = '(min-width: 1100px) 340px, (min-width: 700px) 30vw, calc(50vw - 24px)';
  const OPEN_SIZES = '(min-width: 820px) 440px, calc(100vw - 32px)';
  const pages = new Map();

  // ---- the index: six cards, then the grid of the 47 ----
  const cards = looks.map((p, i) => {
    const name = p.look.name;
    const words = pieceWords(C, p.look.wear);
    const colours = [...new Set(words.map((x) => x.colour))];
    const meta = `${words.length} pieces · ${colours.length === 1 ? `all ${colours[0]}` : colours.join(' and ')}`;
    return `      <li class="ed-card">
        <a class="ed-card-img" href="${p.id}.html">${img(p.id, 'front', CARD_SIZES, { eager: i < 2 })}</a>
        <h2 class="ed-card-name"><a href="${p.id}.html">${esc(name)}</a></h2>
        <p class="ed-card-meta">${esc(meta)}</p>
        <a class="ed-try" href="../?look=${p.id}#create" aria-label="Try ${esc(name)} on the figure">Try this look</a>
      </li>`;
  }).join('\n');
  pages.set('index.html', page({
    title: 'Collection | SZUGAR Studio',
    description: `${C.HEADLINE} Six looks from the SZUGAR capsule: ${looks.map((p) => p.look.name).join(', ')}. Open one to see its pieces, or try it on the figure.`,
    main: `    <section class="ed-in ed-index" aria-labelledby="coll-h">
      <h1 id="coll-h">Collection</h1>
      <p class="ed-lede">${esc(C.LOOK_LINE)}</p>
      <ul class="ed-grid">
${cards}
      </ul>
    </section>
    <section class="ed-in ed-all47" aria-labelledby="all-h">
      <h2 id="all-h">${esc(C.HEADLINE)}</h2>
      <p class="ed-lede">Tops down the side, lowers across the top. A top with a lower is a dress, playsuit or jumpsuit when every piece shows the same colour.</p>
      <p class="ed-lede ed-reverse">${esc(C.GRID_REVERSE_LINE)}</p>
    ${gridMarkup(C, { prefix: '../', interactive: false })}
    </section>`,
    pre: preload(looks[0].id, CARD_SIZES), here: true,
  }));

  // ---- one page per look ----
  looks.forEach((p, i) => {
    const name = p.look.name;
    const nx = looks[(i + 1) % looks.length];
    const [detailH, detailLine] = DETAIL[p.id];
    const terms = fashionpediaTerms(p);
    const pattern = patternLine(patternSummary(p.modules).text);
    const brief = BRIEF.filter(([k]) => p.brief[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(p.brief[k])}</dd>`).join('');
    const chips = pieceWords(C, p.look.wear).map((x) => `<li><span class="ed-dot ed-dot--${x.colour.toLowerCase()}" aria-hidden="true"></span>${esc(x.name)} · ${esc(x.colour)}</li>`).join('');
    const makes = alsoMakes(C, p.look);
    const n = p.look.wear.length;
    const view = (shot, label, sizes) => `<figure class="ed-view">${img(p.id, shot, sizes)}<figcaption>${label}</figcaption></figure>`;
    const m = `    <section class="ed-in ed-look" aria-labelledby="h-${p.id}">
      <figure class="ed-whole">${img(p.id, 'front', OPEN_SIZES, { eager: true })}<figcaption>Front</figcaption></figure>
      <div class="ed-look-copy">
        <h1 id="h-${p.id}">${esc(name)}</h1>
        <p class="ed-concept">${esc(p.note)}</p>
        <div class="ed-actions"><a class="btn primary" href="../?look=${p.id}#create">Try this look</a><a class="ed-all" href="./">All looks</a></div>
      </div>
    </section>
    <section class="ed-in ed-views" aria-label="${esc(name)} from the back and three-quarter">
      ${view('back', 'Back', '(min-width: 820px) 300px, calc(50vw - 24px)')}
      ${view('side', 'Three-quarter', '(min-width: 820px) 300px, calc(50vw - 24px)')}
    </section>
    <section class="ed-in ed-detail" aria-labelledby="d-${p.id}">
      <figure class="ed-close">${img(p.id, 'detail', '(min-width: 820px) 460px, calc(100vw - 32px)')}<figcaption>Pieces apart</figcaption></figure>
      <div>
        <h2 id="d-${p.id}">${esc(detailH)}</h2>
        <p>${esc(detailLine)}</p>
        <ul class="ed-chips" aria-label="The pieces of ${esc(name)}">${chips}</ul>
        <h2 class="ed-makes-h" id="m-${p.id}">Also makes</h2>
        <p class="ed-makes-line">The same ${n} pieces make ${makes.length} more garments:</p>
        <ul class="ed-makes" aria-labelledby="m-${p.id}">${makes.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      </div>
    </section>
    <section class="ed-in">
      <details class="ed-designed">
        <summary>How it was designed</summary>
        <p>${esc(p.note)}</p>
        <dl class="ed-brief">${brief}</dl>
        <h3>Fashionpedia terms</h3><ul class="ed-terms">${terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <h3>Patterns</h3><p>${esc(pattern)}</p>
      </details>
    </section>
    <nav class="ed-in ed-next" aria-label="Next look"><a href="${nx.id}.html">Next look: ${esc(nx.look.name)}</a></nav>`;
    pages.set(`${p.id}.html`, page({
      title: `${name} | SZUGAR collection`,
      description: p.note.split('. ')[0].replace(/\.?$/, '.'),
      main: m, pre: preload(p.id, OPEN_SIZES), here: false,
    }));
  });
  return pages;
}

/** studio/index.html with its data blocks rebuilt: the flat lay on How it works, and the home's (home-blocks.mjs). */
export async function buildHome({ root = ROOT } = {}) {
  const { C } = await capsuleData(root);
  const html = readFileSync(join(root, 'studio/index.html'), 'utf8');
  const H = JSON.parse(readFileSync(join(root, 'studio/media/hero/stills/stills.json'), 'utf8'));
  const flat = H.stills.find((x) => x.file === 'flat/n-tee' && x.w === 240);
  if (!flat) throw new Error('media/hero/stills/stills.json has no flat lay: run node scripts/render-hero-stills.cjs --only flats');
  const facts = await orderFacts({ root });
  const blocks = {
    'capsule-pieces': flatMarkup(C, { h: flat.h }),
    'order-lay': await orderLay({ root }, facts),
    'order-shop': orderShop(facts),
    wall: await wall({ root }),
    basics: await basics({ root }, flat.h),
  };
  return Object.entries(blocks).reduce((page, [name, body]) => putBlock(page, name, body), html);
}

async function main() {
  const check = process.argv.includes('--check');
  const pages = await buildCollection();
  const dir = join(STUDIO, 'collection');
  let stale = [];
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [name, html] of pages) {
    const file = join(dir, name);
    const now = existsSync(file) ? readFileSync(file, 'utf8') : null;
    if (now === html) continue;
    if (check) stale.push(name); else writeFileSync(file, html);
  }
  const home = await buildHome();
  if (home !== readFileSync(join(STUDIO, 'index.html'), 'utf8')) { if (check) stale.push('../index.html (capsule blocks)'); else writeFileSync(join(STUDIO, 'index.html'), home); }
  const extra = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html') && !pages.has(f)) : [];
  stale = [...stale, ...extra.map((f) => `${f} (not built by this script)`)];
  if (check && stale.length) { console.error(`studio/collection is out of date: ${stale.join(', ')}. Run node scripts/build-collection.mjs`); process.exit(1); }
  if (!check && extra.length) console.warn(`Not built by this script (delete if stale): ${extra.join(', ')}`);
  console.log(check ? `studio/collection and the Home blocks are up to date (${pages.size} pages).` : `Wrote ${pages.size} pages to studio/collection and the Home blocks.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error(e); process.exit(1); });
