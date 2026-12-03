#!/usr/bin/env node
// The static collection pages (final plan section 10.1): studio/collection/index.html (an opening
// look and one chapter per example look) and studio/collection/<id>.html (front, back, side,
// detail and movement stills, the designer's note, the brief, the Fashionpedia terms, the pattern
// status and "Open in the studio"). Made from config.js PRESETS, studio/media/looks/stills.json
// (scripts/render-stills.cjs) and scripts/collection-template.html. The pages load no agent
// runtime and work without JavaScript; js/editorial.js only adds the reveal motion.
//
//   node scripts/build-collection.mjs           write the pages
//   node scripts/build-collection.mjs --check   fail if a page on disk differs from the build
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const STUDIO = join(ROOT, 'studio');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const n2 = (n) => String(n).padStart(2, '0');
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
const BRIEF = [['concept', 'Concept'], ['silhouette', 'Silhouette'], ['front', 'Front'], ['back', 'Back'], ['construction', 'Construction'], ['fabric', 'Fabric'], ['not', 'Not']];
const MOVE_CAPTION = { walk: 'Mid-stride: how the cloth moves with the leg.', sway: 'The fluid cloth swings, caught mid-swing.', turn: 'Mid-turn, seen three-quarter from behind.' };

/** Every page of the collection: Map of path (relative to studio/collection) to HTML. */
export async function buildCollection({ root = ROOT } = {}) {
  const studio = join(root, 'studio');
  const { PRESETS } = await import(pathToFileURL(join(studio, 'js/config.js')).href);
  const { fashionpediaTerms, patternSummary } = await import(pathToFileURL(join(studio, 'js/design-spec.js')).href);
  const S = JSON.parse(readFileSync(join(studio, 'media/looks/stills.json'), 'utf8'));
  const tpl = readFileSync(join(root, 'scripts/collection-template.html'), 'utf8');
  const looks = PRESETS.filter((p) => !p.legacy);
  const still = (id, shot, w) => {
    const s = S.stills.find((x) => x.id === id && x.shot === shot && x.w === w);
    if (!s) throw new Error(`stills.json has no ${id}/${shot}-${w}: run node scripts/render-stills.cjs`);
    return s;
  };
  const src = (id, shot, w) => `../media/looks/${id}/${shot}-${w}.webp`;
  const field = (id) => { const f = S.fields[id] || S.fields.moves; return `--f1:${f[0]};--f2:${f[1]}`; };
  const img = (id, shot, sizes, { eager = false } = {}) => {
    const a = still(id, shot, 400);
    return `<img src="${src(id, shot, 400)}" srcset="${src(id, shot, 400)} 400w, ${src(id, shot, 800)} 800w" sizes="${sizes}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  };
  const preload = (id, sizes) => `<link rel="preload" as="image" type="image/webp" href="${src(id, 'front', 400)}" imagesrcset="${src(id, 'front', 400)} 400w, ${src(id, 'front', 800)} 800w" imagesizes="${sizes}" fetchpriority="high">`;
  const page = ({ title, description, main, pre, here }) => tpl
    .replace('{{title}}', esc(title)).replace('{{description}}', esc(description)).replace('{{preload}}', pre)
    .replace('{{navCollection}}', here ? ' aria-current="page"' : '').replace('{{main}}', main);
  const OPEN_SIZES = '(min-width: 900px) 520px, calc(100vw - 32px)';
  const pages = new Map();

  // ---- the index: an opening look, then one chapter per look ----
  const first = looks[0];
  let main = `    <section class="ed-open ed-in" aria-labelledby="open-h">
      <figure class="ed-fig"><div class="ed-frame" style="${field(first.id)}">${img(first.id, 'front', OPEN_SIZES, { eager: true })}</div>
        <figcaption class="ed-caption"><b>${esc(first.name)}</b>${esc(first.brief.concept)}</figcaption></figure>
      <div>
        <p class="ed-kicker"><span>The collection</span><span>${n2(looks.length)} looks</span></p>
        <h1 class="ed-title" id="open-h">${WORDS[looks.length] || looks.length} looks in Puzzleware.</h1>
        <p class="ed-note">Each look is shown whole first, then by the one detail that explains it. Every piece zips onto the next and turns inside out to its plain side, so one look leads to the next.</p>
        <ul class="ed-links"><li><a href="#${first.id}">Start with ${esc(first.name)}</a></li><li><a href="../#preview">Design your own</a></li></ul>
      </div>
    </section>\n`;
  looks.forEach((p, i) => {
    const d = still(p.id, 'detail', 400);
    const nx = looks[i + 1];
    const next = nx ? [`#${nx.id}`, 'Next look', nx.name] : ['../#preview', 'Next', 'Design your own'];
    main += `    <article class="ed-chapter ed-reveal" id="${p.id}" data-tone="${i % 2 ? 'field' : 'dark'}" style="${field(p.id)}" aria-labelledby="h-${p.id}"><div class="ed-in">
      <div class="ed-grid">
        <div class="ed-text"><p class="ed-num" style="--i:0"><span>Look ${n2(i + 1)}</span><span>${p.modules.length} pieces</span></p>
          <h2 class="ed-name" id="h-${p.id}" style="--i:1">${esc(p.name)}</h2><p class="ed-concept" style="--i:2">${esc(p.brief.concept)}</p><p class="ed-note" style="--i:3">${esc(p.note)}</p>
          <ul class="ed-links" style="--i:4"><li><a href="${p.id}.html">See the look</a></li><li><a href="../?look=${p.id}#preview">Open in the studio</a></li></ul></div>
        <figure class="ed-fig ed-whole" style="--i:1"><a href="${p.id}.html" aria-label="${esc(p.name)}: see the look"><div class="ed-frame">${img(p.id, 'front', '(min-width: 900px) 30vw, 64vw')}</div></a></figure>
        <figure class="ed-fig ed-detail" style="--i:3"><div class="ed-frame">${img(p.id, 'detail', '(min-width: 900px) 52vw, calc(100vw - 32px)')}</div>
          <figcaption class="ed-caption" style="--i:5"><b>${esc(d.label)}</b>${esc(d.caption)}</figcaption></figure>
      </div>
      <a class="ed-next" href="${next[0]}"><span>${next[1]}</span><span>${esc(next[2])}</span></a>
    </div></article>\n`;
  });
  pages.set('index.html', page({
    title: `The collection: ${(WORDS[looks.length] || looks.length).toString().toLowerCase()} looks in Puzzleware | SZUGAR Studio`,
    description: `${looks.length} SZUGAR looks in modular, reversible Puzzleware, each shown whole and then by the detail that explains it: ${looks.map((p) => p.name).join(', ')}.`,
    main: main.replace(/\n$/, ''), pre: preload(first.id, OPEN_SIZES), here: true,
  }));

  // ---- one page per look ----
  looks.forEach((p, i) => {
    const nx = looks[(i + 1) % looks.length];
    const side = still(p.id, 'side', 400); const det = still(p.id, 'detail', 400); const mv = still(p.id, 'movement', 400);
    const terms = fashionpediaTerms(p);
    const pattern = patternSummary(p.modules).text;
    const brief = BRIEF.filter(([k]) => p.brief[k]).map(([k, label]) => `<dt>${label}</dt><dd>${esc(p.brief[k])}</dd>`).join('');
    const fig = (cls, shot, sizes, label, caption) => `<figure class="ed-fig ${cls} ed-reveal"><div class="ed-frame">${img(p.id, shot, sizes)}</div><figcaption class="ed-caption"><b>${esc(label)}</b>${esc(caption)}</figcaption></figure>`;
    const m = `    <section class="ed-open ed-in" aria-labelledby="h-${p.id}" style="${field(p.id)}">
      <figure class="ed-fig"><div class="ed-frame">${img(p.id, 'front', OPEN_SIZES, { eager: true })}</div>
        <figcaption class="ed-caption"><b>Front</b>The whole silhouette.</figcaption></figure>
      <div>
        <p class="ed-kicker"><span>Look ${n2(i + 1)} of ${n2(looks.length)}</span><span>${p.modules.length} pieces</span></p>
        <h1 class="ed-name" id="h-${p.id}">${esc(p.name)}</h1>
        <p class="ed-concept">${esc(p.brief.concept)}</p>
        <p class="ed-note">${esc(p.note)}</p>
        <a class="ed-cta" href="../?look=${p.id}#preview">Open in the studio</a>
        <ul class="ed-links"><li><a href="./#${p.id}">All looks</a></li></ul>
      </div>
    </section>
    <section class="ed-band" aria-label="${esc(p.name)} from every side" style="${field(p.id)}"><div class="ed-in ed-views">
      ${fig('ed-v-back', 'back', '(min-width: 900px) 22vw, 45vw', 'Back', 'The whole silhouette from behind.')}
      ${fig('ed-v-side', 'side', '(min-width: 900px) 22vw, 45vw', 'Side', side.caption)}
      ${fig('ed-v-detail ed-wide', 'detail', '(min-width: 900px) 46vw, calc(100vw - 32px)', det.label, det.caption)}
      ${fig('ed-v-move', 'movement', '(min-width: 900px) 22vw, 45vw', mv.label, MOVE_CAPTION[mv.motion] || mv.caption)}
      <p class="ed-caption ed-v-note">The same garment in every picture: one cut and one cloth; only the camera and the pose change.</p>
    </div></section>
    <section class="ed-band" aria-labelledby="brief-${p.id}"><div class="ed-in ed-facts">
      <div><h2 class="ed-h" id="brief-${p.id}">The brief</h2><dl class="ed-brief">${brief}</dl></div>
      <div class="ed-side">
        <h2 class="ed-h">Fashionpedia terms</h2><ul class="ed-terms">${terms.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <h2 class="ed-h" style="margin-top:26px">Pattern</h2><p>${esc(pattern)}</p>
        <a class="ed-cta" href="../?look=${p.id}#preview">Open in the studio</a>
      </div>
    </div></section>
    <nav class="ed-in" aria-label="Next look"><a class="ed-next" href="${nx.id}.html"><span>Next look</span><span>${esc(nx.name)}</span></a></nav>`;
    pages.set(`${p.id}.html`, page({
      title: `${p.name} | SZUGAR collection`,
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
