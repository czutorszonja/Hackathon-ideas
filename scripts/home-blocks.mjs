// What the homepage shows of the site's own data, so no figure on it is typed by hand.
// scripts/build-collection.mjs writes these blocks into studio/index.html, and
// studio/tests/home-pages.test.mjs checks that the page still says the same.
//
//   order-lay   the cutting layouts of one order, drawn from the pattern engine: the sample outfit
//               after "Zip on the long sleeves and make it a midi." The pearl cloth holds the top and
//               its sleeves, the ink cloth the skirt. Every outline is the real cutting line.
//   order-shop  what the assistant asks The Remnant Room for, and what its catalogue has in stock
//   wall        how many designs and makers the marketplace has, and photographs of some of them
//   basics      the capsule's twelve pieces as cut-outs
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const load = (root, file) => import(pathToFileURL(join(root, file)).href);
const r1 = (n) => String(Math.round(n * 10) / 10);

/** The order the homepage follows, as the visitor writes it. */
export const ORDER = 'Zip on the long sleeves and make it a midi.';
/** The pieces that request zips on (fallback/script-model.mjs makes the same two calls). */
const ZIPPED = ['n-sleeves', 'n-midi'];

/**
 * The order's figures from the studio's own page logic and The Remnant Room's catalogue.
 *
 * :return: {pieces, cloth: [{colour, metres, price, stock}], metres, price, widthCm, offcutsCm, makes,
 *   lays: [{idx, est, drafts}]}
 */
export async function orderFacts({ root }) {
  globalThis.location ??= { protocol: 'http:', hostname: 'localhost' };
  const { StudioPage } = await load(root, 'studio/js/app.js');
  const { ReferenceStore } = await load(root, 'studio/js/references.js');
  const { FABRICS } = await load(root, 'fabric-shop/js/catalog.js');
  const { suggestOffcutMakes } = await load(root, 'fabric-shop/js/offcuts.js');
  const page = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  page.loadSample('capsule');
  for (const piece of ZIPPED) {
    const r = page.assemble({ do: 'attach', piece });
    if (!r.ok) throw new Error(`The homepage's order cannot be made: ${r.reason}`);
  }
  const { fabric } = page.getState();
  const cloth = new Map();
  for (const f of fabric.perFace) {
    const sold = FABRICS.find((x) => x.id === f.fabric);
    const colour = sold.colours.find((c) => c.id === f.colour);
    const row = cloth.get(colour.name) || { colour: colour.name, fabric: sold.name, metres: 0, price: 0, stock: colour.stockMetres };
    row.metres = Math.round((row.metres + f.metres) * 10) / 10;
    row.price = Math.round((row.price + f.priceGBP) * 100) / 100;
    cloth.set(colour.name, row);
  }
  const offcutsCm = fabric.leftovers.offcutsCm;
  const makes = suggestOffcutMakes({ offcuts: offcutsCm.map(([widthCm, lengthCm]) => ({ widthCm, lengthCm })) }).makes;
  const { drafts, fabric: fab } = page.derived;
  return {
    pieces: page.modules.map((m) => page.nameOf(m)), cloth: [...cloth.values()], metres: fabric.totalMetres, price: fabric.totalPriceGBP,
    widthCm: fabric.widthCm, offcutsCm, makes,
    lays: fab.layouts.map((l) => ({ est: l.est, drafts: l.idx.map((i) => drafts[i]) })),
  };
}

/** Fewer points for the same line: Ramer, Douglas and Peucker, to a tolerance in cm. */
function thin(pts, tol) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0]; const [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1e-9;
  let far = 0; let at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [x, y] = pts[i];
    const d = Math.hypot(bx - ax, by - ay) < 1e-6 ? Math.hypot(x - ax, y - ay) : Math.abs((by - ay) * x - (bx - ax) * y + bx * ay - by * ax) / len;
    if (d > far) { far = d; at = i; }
  }
  if (far <= tol) return [pts[0], pts[pts.length - 1]];
  return [...thin(pts.slice(0, at + 1), tol), ...thin(pts.slice(at), tol).slice(1)];
}

const NAMES = {
  'bodice/front': 'Top front', 'bodice/back': 'Back', 'bodice/cap-sleeve': 'Cap', 'sleeve/sleeve': 'Long sleeve', 'bodice/underlay': '',
  'skirt-base/front': 'Mini front', 'skirt-base/back': 'Mini back', 'skirt-length/front': 'Midi front', 'skirt-length/back': 'Midi back',
};

/** One cutting layout as SVG: the cloth's width runs across, its length down, one unit a centimetre. */
export function laySvg({ est, drafts }, transformCut) {
  const byId = new Map(drafts.flatMap((d) => d.pieces.flatMap((p) => [[p.id, p], [`${d.kind}/${p.id}`, p]])));
  const cut = []; const folds = []; const grain = []; const names = [];
  for (const pl of est.layout) {
    const p = byId.get(pl.pieceId);
    const t = transformCut(p, { rotated: pl.rotated, flipped: pl.flipped, opened: pl.opened });
    const at = ([x, y]) => [pl.x + x, pl.y + y];
    for (const poly of t.polys) {
      let pts = poly;
      if (pl.opened) {
        // start and end on the fold, so the fold itself is not drawn as a cut
        const w = t.width / 2; const n = pts.length;
        const on = (q) => Math.abs(q[0] - w) < 0.02;
        const start = pts.findIndex((q, i) => on(q) && !on(pts[(i + 1) % n]));
        pts = Array.from({ length: n }, (_, i) => pts[(start + i) % n]);
      } else {
        // begin at a corner far from the middle so the thinning keeps the shape closed
        pts = [...pts, pts[0]];
      }
      const half = Math.floor(pts.length / 2);
      const line = [...thin(pts.slice(0, half + 1), 0.12), ...thin(pts.slice(half), 0.12).slice(1)].map(at);
      cut.push(`M${line.map(([x, y]) => `${r1(x)} ${r1(y)}`).join('L')}${pl.opened ? '' : 'Z'}`);
    }
    if (pl.opened) folds.push(`M${r1(pl.x + t.width / 2)} ${r1(pl.y + 1)}V${r1(pl.y + t.height - 1)}`);
    const [cx, cy] = [pl.x + t.width / 2, pl.y + t.height / 2];
    if (t.height > 40 && t.width > 15) grain.push(`M${r1(cx - (pl.opened ? t.width / 4 : 0))} ${r1(pl.y + t.height * 0.62)}v${r1(t.height * 0.24)}`);
    const name = NAMES[pl.pieceId];
    // names in the second half of a cloth can end up under the cutter's note; the stylesheet hides them there
    if (name) names.push(`<text${cy > est.lengthCm / 2 ? ' class="low"' : ''} x="${r1(cx)}" y="${r1(cy)}">${name}</text>`);
  }
  return { cut: cut.join(''), folds: folds.join(''), grain: grain.join(''), names: names.join(''), length: r1(est.lengthCm) };
}

const money = (n) => `£${n.toFixed(2)}`;
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five'];
/** True when a rectangle on the lay touches no piece: nothing of a piece's outline is inside it, nor it inside a piece. */
function empty({ est, drafts }, transformCut, { x, y, w, h }) {
  const byId = new Map(drafts.flatMap((d) => d.pieces.flatMap((p) => [[p.id, p], [`${d.kind}/${p.id}`, p]])));
  for (const pl of est.layout) {
    const t = transformCut(byId.get(pl.pieceId), { rotated: pl.rotated, flipped: pl.flipped, opened: pl.opened });
    for (const poly of t.polys) {
      const pts = poly.map(([a, b]) => [pl.x + a, pl.y + b]);
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j]; const [bx, by] = pts[i];
        for (let k = 0; k <= 20; k++) { const u = ax + ((bx - ax) * k) / 20; const v = ay + ((by - ay) * k) / 20; if (u > x && u < x + w && v > y && v < y + h) return false; }
        if ((by > y) !== (ay > y) && x < ((ax - bx) * (y - by)) / (ay - by) + bx) inside = !inside;
      }
      if (inside) return false;
    }
  }
  return true;
}

/**
 * The order's cloth: the pearl length with the top and sleeves, the ink length with the skirt, and the
 * neck scarf the shop suggests, drawn where it fits between the pieces. Then the cutter's figures.
 */
export async function orderLay({ root }, facts) {
  const { transformCut } = await load(root, 'studio/js/drafting.js').then((m) => m._internals);
  const scarf = facts.makes.find((m) => m.id === 'scarf');
  const { widthCm: h, lengthCm: w } = scarf.cut[0]; // cut one 12 x 110 cm, laid along the width
  const [pearl] = facts.lays;
  let at = null;
  for (let y = Math.floor(pearl.est.lengthCm - h); y > 0 && !at; y--) for (let x = 2; x + w <= facts.widthCm && !at; x += 2) if (empty(pearl, transformCut, { x, y, w, h })) at = { x, y };
  if (!at) throw new Error('The homepage draws the neck scarf on the pearl cloth, and it no longer fits there.');
  const svg = facts.lays.map((lay, i) => {
    const l = laySvg(lay, transformCut);
    const extra = i ? '' : `<g class="scarf"><path d="M${at.x} ${at.y}h${w}v${h}h-${w}Z"/><text x="${at.x + w / 2}" y="${at.y + h / 2}">Left over: a neck scarf</text></g>`;
    return `<svg class="cloth cloth-${i ? 'ink' : 'pearl'}" viewBox="-3 -4 ${facts.widthCm + 6} ${r1(Number(l.length) + 8)}" aria-hidden="true" focusable="false"><path class="cut" d="${l.cut}"/><path class="fold" d="${l.folds}"/><path class="grain" d="${l.grain}"/><g class="names">${l.names}</g>${extra}</svg>`;
  });
  return `<div class="order-cloth" role="img" aria-label="Two lengths of cloth with the pattern pieces laid out: the top and long sleeves on pearl, the skirt on ink. A strip between the pieces is marked for a neck scarf.">${svg.join('')}</div>
        <p class="order-cut">The cutter drafts the pattern and lays it out: <b>${facts.metres} m</b> of ${facts.cloth[0].fabric.toLowerCase()}, <b>${money(facts.price)}</b>. Every piece is cut twice, because the clothes turn inside out.</p>`;
}

/** What the assistant asks the second site for, and what that site has. */
export function orderShop(facts) {
  const short = facts.cloth.find((c) => c.stock < c.metres);
  if (short) throw new Error(`The homepage says the shop has every cloth in stock, and it has too little ${short.colour}.`);
  const want = facts.cloth.map((c, i) => `${c.metres}&nbsp;m ${i ? '' : `${c.fabric.toLowerCase()} `}${c.colour.toLowerCase()}`).join(', ');
  return `<div class="order-slip">
            <p class="slip-q">Contact The Remnant Room on your behalf?</p>
            <p class="slip-a">&ldquo;Do you have this deadstock cloth: ${want}?&rdquo;</p>
            <p class="slip-ok"><b>Allow</b><span>Always allow</span><span>Decline</span></p>
          </div>
          <p class="order-note">The assistant asks you first. <a target="_blank" rel="noopener" data-shop-link>The Remnant Room</a> is a second website with an agent of its own.</p>
          <ul class="order-swatches">
            ${facts.cloth.map((c) => `<li class="sw-${c.colour.toLowerCase()}"><i aria-hidden="true"></i><span>${c.colour}<br><b>${c.stock}&nbsp;m</b></span></li>`).join('\n            ')}
          </ul>
          <p class="order-note">The shop has all ${COUNT[facts.cloth.length]} in stock. To buy, it opens its own window and you confirm the bag there.</p>`;
}

/**
 * The photographs on the wall, in reading order, by design id. The studio photographs every design
 * again under the same names, so the wall follows.
 */
export const WALL = [
  'opera', 'match', 'locket', 'citron',
  'flarepath', 'curtain', 'icebreak', 'halo',
  'noir', 'vesper', 'amarena', 'jukebox', 'beacon', 'buoy', 'hibiscus', 'sirocco',
  'yard', 'cherry', 'margin', 'sunspoke', 'gilt', 'tram', 'pas-de-deux', 'riot',
];

/** The wall: how much the marketplace holds, then the photographs, each a link to its design. */
export async function wall({ root }) {
  const { pieces } = await load(root, 'studio/js/collective-data.js');
  const makers = new Set(pieces.map((p) => p.maker)).size;
  const tiles = WALL.map((id) => {
    const p = pieces.find((x) => x.id === id);
    if (!p) throw new Error(`home-blocks.mjs WALL has ${id}, which is not in the marketplace`);
    const cols = p.grid || 3; const col = p.image % cols; const row = Math.floor(p.image / cols);
    const size = cols * 480;
    return `          <li><a href="#market" data-design="${p.id}"><span class="shot" style="--n:${cols};--x:${col};--y:${row}"><img src="media/collective/${p.sheet || 'editions'}-fitted.webp" width="${size}" height="${size}" loading="lazy" decoding="async" alt="${esc(p.name)}, ${esc(p.maker)}"></span><span class="shot-name" aria-hidden="true">${esc(p.name)}</span></a></li>`;
  }).join('\n');
  return `<p class="wall-line">${pieces.length} designs by ${makers} makers, all cut to one fit. Put one maker&rsquo;s sleeves on another&rsquo;s top.</p>
        <ul class="wall-shots">
${tiles}
        </ul>`;
}

/** The capsule's pieces as paper cut-outs, without their details (those are on How it works). */
export async function basics({ root }, h) {
  const C = await load(root, 'studio/js/capsule.js');
  return `<ul class="basics">
${C.CAPSULE_PIECES.map((p) => `          <li><img src="media/hero/stills/flat/${p.uid}-240.webp" width="240" height="${h}" loading="lazy" decoding="async" alt=""><span>${esc(p.name)}</span></li>`).join('\n')}
        </ul>`;
}
