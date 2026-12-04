#!/usr/bin/env node
// The static collection pages (UX-PLAN §2.6, BUILD §7 3C): studio/collection/index.html (H1
// "Collection" and one card per example look: its picture, its name and "Try this look") and
// studio/collection/<id>.html (the whole silhouette first, then the back and the side, one
// construction heading and sentence beside the close-up that shows it, "Try this look", "All looks",
// and a closed "How it was designed" with the designer's note, the brief, the Fashionpedia terms and
// the pattern line). Ivory, DM Sans (css/base.css) and the Studio's header; no script at all.
// Made from config.js PRESETS, studio/media/looks/stills.json (scripts/render-stills.cjs) and
// scripts/collection-template.html. One explanation per look, on its own page only.
//
//   node scripts/build-collection.mjs           write the pages
//   node scripts/build-collection.mjs --check   fail if a page on disk differs from the build
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STUDIO = join(ROOT, 'studio');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BRIEF = [['concept', 'Concept'], ['silhouette', 'Silhouette'], ['front', 'Front'], ['back', 'Back'], ['construction', 'Construction'], ['fabric', 'Fabric'], ['not', 'Not']];
/** Look names in sentence case: ORBIT -> Orbit, PLEAT STATIC -> Pleat static. */
export const sentenceName = (name) => { const s = String(name).toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
/** The one construction explanation per look: a heading and one sentence, shown beside its close-up. */
export const DETAIL = Object.freeze({
  orbit: ['How this sleeve attaches', 'The sleeve zips onto an armlet, so the shoulder stays bare.'],
  comet: ['How the tail is made', "The top's hem drops 60 cm at the back, and its pearl reverse lines the tail."],
  'pleat-static': ['How the pleats move', 'Sixteen box pleats are stitched down 6 cm, then released, so they open as she walks and show the lilac reverse.'],
  meridian: ['How the column stays unbroken', 'A floor length zips onto the skirt base under a mini top in the same oxblood, so nothing breaks at the waist.'],
  'half-moon': ['How the hem flares', 'Six half-moon godets are set in below the knee, so the skirt stays narrow at the hip and swings only at the hem.'],
  'fault-line': ['How the wrap opens', 'The midi length wraps right over left; where it opens at the left front, its pearl reverse shows.'],
});

/** Every page of the collection: Map of path (relative to studio/collection) to HTML. */
export async function buildCollection({ root = ROOT } = {}) {
  const studio = join(root, 'studio');
  const { PRESETS } = await import(pathToFileURL(join(studio, 'js/config.js')).href);
  const { fashionpediaTerms, patternSummary } = await import(pathToFileURL(join(studio, 'js/design-spec.js')).href);
  const { patternLine } = await import(pathToFileURL(join(studio, 'js/copy.js')).href);
  const S = JSON.parse(readFileSync(join(studio, 'media/looks/stills.json'), 'utf8'));
  const tpl = readFileSync(join(root, 'scripts/collection-template.html'), 'utf8');
  const looks = PRESETS.filter((p) => !p.legacy);
  const still = (id, shot, w) => {
    const s = S.stills.find((x) => x.id === id && x.shot === shot && x.w === w);
    if (!s) throw new Error(`stills.json has no ${id}/${shot}-${w}: run node scripts/render-stills.cjs`);
    return s;
  };
  for (const p of looks) if (!DETAIL[p.id]) throw new Error(`build-collection.mjs DETAIL has no construction sentence for ${p.id}`);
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

  // ---- the index: a heading and six cards ----
  const cards = looks.map((p, i) => {
    const name = sentenceName(p.name);
    return `      <li class="ed-card">
        <a class="ed-card-img" href="${p.id}.html">${img(p.id, 'front', CARD_SIZES, { eager: i < 2 })}</a>
        <h2 class="ed-card-name"><a href="${p.id}.html">${esc(name)}</a></h2>
        <a class="ed-try" href="../?look=${p.id}#create" aria-label="Try ${esc(name)} on the figure">Try this look</a>
      </li>`;
  }).join('\n');
  pages.set('index.html', page({
    title: 'Collection | SZUGAR Studio',
    description: `${looks.length} SZUGAR looks in modular, reversible Puzzleware: ${looks.map((p) => sentenceName(p.name)).join(', ')}. Open one to see how it is made, or try it on the figure.`,
    main: `    <section class="ed-in ed-index" aria-labelledby="coll-h">
      <h1 id="coll-h">Collection</h1>
      <ul class="ed-grid">
${cards}
      </ul>
    </section>`,
    pre: preload(looks[0].id, CARD_SIZES), here: true,
  }));

  // ---- one page per look ----
  looks.forEach((p, i) => {
    const name = sentenceName(p.name);
    const nx = looks[(i + 1) % looks.length];
    const side = still(p.id, 'side', 400);
    const sideLabel = /right side/.test(side.alt) ? 'Right side' : 'Left side';
    const [detailH, detailLine] = DETAIL[p.id];
    const terms = fashionpediaTerms(p);
    const pattern = patternLine(patternSummary(p.modules).text);
    const brief = BRIEF.filter(([k]) => p.brief[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(p.brief[k])}</dd>`).join('');
    const view = (shot, label, sizes) => `<figure class="ed-view">${img(p.id, shot, sizes)}<figcaption>${label}</figcaption></figure>`;
    const m = `    <section class="ed-in ed-look" aria-labelledby="h-${p.id}">
      <figure class="ed-whole">${img(p.id, 'front', OPEN_SIZES, { eager: true })}<figcaption>Front</figcaption></figure>
      <div class="ed-look-copy">
        <h1 id="h-${p.id}">${esc(name)}</h1>
        <p class="ed-concept">${esc(p.brief.concept)}</p>
        <div class="ed-actions"><a class="btn primary" href="../?look=${p.id}#create">Try this look</a><a class="ed-all" href="./">All looks</a></div>
      </div>
    </section>
    <section class="ed-in ed-views" aria-label="${esc(name)} from the back and the side">
      ${view('back', 'Back', '(min-width: 820px) 300px, calc(50vw - 24px)')}
      ${view('side', sideLabel, '(min-width: 820px) 300px, calc(50vw - 24px)')}
    </section>
    <section class="ed-in ed-detail" aria-labelledby="d-${p.id}">
      <figure class="ed-close">${img(p.id, 'detail', '(min-width: 820px) 460px, calc(100vw - 32px)')}</figure>
      <div>
        <h2 id="d-${p.id}">${esc(detailH)}</h2>
        <p>${esc(detailLine)}</p>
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
    <nav class="ed-in ed-next" aria-label="Next look"><a href="${nx.id}.html">Next look: ${esc(sentenceName(nx.name))}</a></nav>`;
    pages.set(`${p.id}.html`, page({
      title: `${name} | SZUGAR collection`,
      description: p.note.split('. ')[0].replace(/\.?$/, '.'),
      main: m, pre: preload(p.id, OPEN_SIZES), here: false,
    }));
  });
  return pages;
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
  const extra = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.html') && !pages.has(f)) : [];
  stale = [...stale, ...extra.map((f) => `${f} (not built by this script)`)];
  if (check && stale.length) { console.error(`studio/collection is out of date: ${stale.join(', ')}. Run node scripts/build-collection.mjs`); process.exit(1); }
  if (!check && extra.length) console.warn(`Not built by this script (delete if stale): ${extra.join(', ')}`);
  console.log(check ? `studio/collection is up to date (${pages.size} pages).` : `Wrote ${pages.size} pages to studio/collection.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) main().catch((e) => { console.error(e); process.exit(1); });
