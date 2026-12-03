// Editorial chapters on the homepage (#chapters) and reveal motion on the collection pages.
// Structure after Editorial Portfolio Chapters (MIT); our own content. Each chapter: the whole
// silhouette, then the detail that explains it (larger, one caption), then the next look. Stills
// and alt text: media/looks/stills.json (scripts/render-stills.cjs). No scroll hijack; the
// reveal runs 560-720 ms and is off under reduced motion.
const ROOT = new URL('../', import.meta.url);
const LOOKS = ['orbit', 'comet', 'fault-line'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function reveal() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('ed-motion');
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.ed-reveal').forEach((n) => io.observe(n));
}

async function build(root) {
  const [{ PRESETS }, S] = await Promise.all([import('./config.js'),
    fetch(new URL('media/looks/stills.json', ROOT)).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))]);
  const get = (id, shot, w) => S.stills.find((s) => s.id === id && s.shot === shot && s.w === w);
  const src = (id, shot, w) => `media/looks/${id}/${shot}-${w}.webp`;
  const img = (id, shot, sizes) => {
    const a = get(id, shot, 400);
    return `<img src="${src(id, shot, 400)}" srcset="${src(id, shot, 400)} 400w, ${src(id, shot, 800)} 800w" sizes="${sizes}" width="${a.w}" height="${a.h}" alt="${esc(a.alt)}" loading="lazy" decoding="async">`;
  };
  const field = (id) => { const f = S.fields[id] || S.fields.moves; return `--f1:${f[0]};--f2:${f[1]}`; };
  const all = PRESETS.filter((p) => !p.legacy);
  const n2 = (n) => String(n).padStart(2, '0');
  let html = `<header class="ed-head ed-in"><p class="ed-kicker"><span>The collection</span><span>${n2(LOOKS.length)} of ${n2(all.length)} looks</span></p>
<h2 class="ed-title">Each look from the whole silhouette to the detail that explains it.</h2></header>`;
  LOOKS.forEach((id, i) => {
    const p = all.find((x) => x.id === id);
    if (!p) return;
    const d = get(id, 'detail', 400);
    const nx = all.find((x) => x.id === LOOKS[i + 1]);
    const next = nx ? [`#ed-${nx.id}`, 'Next look', nx.name] : ['#ed-moves', 'Next', 'Puzzleware in four moves'];
    html += `<article class="ed-chapter ed-reveal" id="ed-${id}" data-tone="${i % 2 ? 'field' : 'dark'}" style="${field(id)}"><div class="ed-in">
<div class="ed-grid"><div class="ed-text"><p class="ed-num" style="--i:0"><span>Look ${n2(all.indexOf(p) + 1)}</span><span>${p.modules.length} pieces</span></p>
<h3 class="ed-name" style="--i:1">${esc(p.name)}</h3><p class="ed-concept" style="--i:2">${esc(p.brief.concept)}</p><p class="ed-note" style="--i:3">${esc(p.note)}</p>
<ul class="ed-links" style="--i:4"><li><a href="collection/${id}.html">See the look</a></li><li><a href="?look=${id}#preview">Open in the studio</a></li></ul></div>
<figure class="ed-fig ed-whole" style="--i:1"><div class="ed-frame">${img(id, 'front', '(min-width: 900px) 30vw, 64vw')}</div></figure>
<figure class="ed-fig ed-detail" style="--i:3"><div class="ed-frame">${img(id, 'detail', '(min-width: 900px) 52vw, calc(100vw - 32px)')}</div>
<figcaption class="ed-caption" style="--i:5"><b>${esc(d.label)}</b>${esc(d.caption)}</figcaption></figure></div>
<a class="ed-next" href="${next[0]}"><span>${next[1]}</span><span>${esc(next[2])}</span></a></div></article>`;
  });
  html += `<section class="ed-moves ed-reveal" id="ed-moves" style="${field('moves')}"><div class="ed-in"><p class="ed-kicker"><span>Puzzleware in four moves</span><span>One outfit, four outfits</span></p>
<h3 class="ed-title">Unzip, zip on, change the length, turn it inside out.</h3><ol>${[1, 2, 3, 4].map((n) => {
    const m = get('moves', String(n), 400);
    return `<li class="ed-fig" style="--i:${n}"><div class="ed-frame">${img('moves', String(n), '(min-width: 900px) 22vw, 45vw')}</div><span class="ed-move-n">${n2(n)}</span><span class="ed-move-t">${esc(m.label)}</span><p class="ed-caption">${esc(m.caption)}</p></li>`;
  }).join('')}</ol></div></section>
<section class="ed-own" id="ed-own"><div class="ed-in"><p class="ed-kicker"><span>Design your own</span><span>Words, photos or both</span></p>
<h2 class="ed-title">Design a garment no one has made yet.</h2>
<p>Describe it, or add up to three photos and say what to take from each. The assistant designs an original Puzzleware piece, shows it on the 3D figure and writes a short note on how it was designed.</p>
<a class="ed-cta" href="#preview">Design a garment</a><ul class="ed-links"><li><a href="collection/">See all ${all.length} looks</a></li></ul></div></section>`;
  // keep the reader where they are if the chapters arrive above them
  const after = root.nextElementSibling;
  const above = root.getBoundingClientRect().top < 0 && after;
  const y0 = above ? after.getBoundingClientRect().top : 0;
  root.innerHTML = html;
  root.dataset.built = 'true';
  if (above) scrollBy(0, after.getBoundingClientRect().top - y0);
}

const mount = document.querySelector('#chapters[data-editorial]');
(mount ? build(mount).catch(() => {}) : Promise.resolve()).then(reveal);
