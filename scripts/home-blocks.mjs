// What the homepage shows of the site's own data, so no figure on it is typed by hand.
// scripts/build-collection.mjs writes these blocks into studio/index.html, and
// studio/tests/home-pages.test.mjs checks that the page still says the same.
//
//   order-lay   the cutting layouts of one order, drawn from the pattern engine: the sample outfit
//               after "Zip on the long sleeves and make it a midi." The pearl cloth holds the top and
//               its sleeves, the ink cloth the skirt. Every outline is the real cutting line.
//   order-shop  what the assistant asks The Remnant Room for, and what its catalogue has in stock
//   match       How it works: a top and sleeves by two designers, drawn to one zip. The lines and the
//               centimetres are the pattern engine's, for the sample figure's fit band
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
  if (!at) throw new Error('The homepage draws the neck scarf on the pearl fabric, and it no longer fits there.');
  const svg = facts.lays.map((lay, i) => {
    const l = laySvg(lay, transformCut);
    const extra = i ? '' : `<g class="scarf"><path d="M${at.x} ${at.y}h${w}v${h}h-${w}Z"/><text x="${at.x + w / 2}" y="${at.y + h / 2}">Left over: a neck scarf</text></g>`;
    return `<svg class="cloth cloth-${i ? 'ink' : 'pearl'}" viewBox="-3 -4 ${facts.widthCm + 6} ${r1(Number(l.length) + 8)}" aria-hidden="true" focusable="false"><path class="cut" d="${l.cut}"/><path class="fold" d="${l.folds}"/><path class="grain" d="${l.grain}"/><g class="names">${l.names}</g>${extra}</svg>`;
  });
  return `<div class="order-cloth" role="img" aria-label="Two lengths of fabric with the pattern pieces laid out: the top and long sleeves on pearl, the skirt on ink. A strip between the pieces is marked for a neck scarf.">${svg.join('')}</div>
        <p class="order-cut">The cutter drafts the pattern and lays it out: <b>${facts.metres} m</b> of ${facts.cloth[0].fabric.toLowerCase()}, <b>${money(facts.price)}</b>. Every piece is cut twice, because the clothes turn inside out.</p>`;
}

/** What the assistant asks the second site for, and what that site has. */
export function orderShop(facts) {
  const short = facts.cloth.find((c) => c.stock < c.metres);
  if (short) throw new Error(`The homepage says the shop has every fabric in stock, and it has too little ${short.colour}.`);
  const want = facts.cloth.map((c, i) => `${c.metres}&nbsp;m ${i ? '' : `${c.fabric.toLowerCase()} `}${c.colour.toLowerCase()}`).join(', ');
  return `<div class="order-slip">
            <p class="slip-q">Contact The Remnant Room on your behalf?</p>
            <p class="slip-a">&ldquo;Do you have this deadstock fabric: ${want}?&rdquo;</p>
            <p class="slip-ok"><b>Allow</b><span>Always allow</span><span>Decline</span></p>
          </div>
          <p class="order-note">The assistant asks you first. <a target="_blank" rel="noopener" data-shop-link>The Remnant Room</a> is a second website with an agent of its own.</p>
          <ul class="order-swatches">
            ${facts.cloth.map((c) => `<li class="sw-${c.colour.toLowerCase()}"><i aria-hidden="true"></i><span>${c.colour}<br><b>${c.stock}&nbsp;m</b></span></li>`).join('\n            ')}
          </ul>
          <p class="order-note">The shop has all ${COUNT[facts.cloth.length]} in stock. To buy, it opens its own window and you confirm the bag there.</p>`;
}

/** The two pieces of the match on How it works, the ones the homepage shows apart and together. */
export const MATCH = { top: 'margin', sleeves: 'quill', word: 'waistcoat' };

/**
 * The top as its designer cut it, and the top and the sleeves drafted together (garments/bodice.js standardArmhole).
 *
 * :return: {top, sleeves: the listings, band, ownCm: the armhole of the top by itself, zipCm: the one zip of the pair, drafts}
 */
export async function matchFacts({ root }) {
  globalThis.location ??= { protocol: 'http:', hostname: 'localhost' };
  const { draftOutfit } = await load(root, 'studio/js/garments/index.js');
  const { pieces } = await load(root, 'studio/js/collective-data.js');
  const { bandFor } = await load(root, 'studio/js/standard.js');
  const { pairFacts } = await load(root, 'studio/js/join-facts.js');
  const { StudioPage } = await load(root, 'studio/js/app.js');
  const { ReferenceStore } = await load(root, 'studio/js/references.js');
  const { measurements } = new StudioPage({ references: new ReferenceStore({ storage: null }), savedStores: [] });
  const { bust, waist } = measurements;
  const { band } = bandFor({ bust, waist });
  const [top, sleeves] = [MATCH.top, MATCH.sleeves].map((id) => pieces.find((p) => p.id === id));
  const spec = (item, detachable) => ({ kind: item.parts[0].kind, cut: item.parts[0].cut, drape: item.drape, fit: { mode: 'band', band }, ...(detachable ? { detachable: true } : {}) });
  const draft = (list) => { const r = draftOutfit(list, { measurements, fabric: false }); if (!r.ok) throw new Error(`How it works cannot draw its match: ${r.reason}`); return r.drafts; };
  const [alone] = draft([spec(top, false)]);
  const drafts = draft([spec(top, true), spec(sleeves, true)]);
  if (!pairFacts(...drafts).ok) throw new Error('How it works shows two pieces that fit each other, and they no longer do.');
  return { top, sleeves, band, ownCm: alone.summary.armholeSewnCm, zipCm: drafts[1].joins[0].zipLengthCm, drafts };
}

/** The top's front and back beside one sleeve, flat, with the edges that zip together in red. */
export function matchBlock({ top, sleeves, ownCm, zipCm, drafts }) {
  const cuts = []; const red = []; const names = [];
  const shown = [[drafts[0], 'back', 'Back'], [drafts[0], 'front', 'Front'], [drafts[1], 'sleeve', 'Sleeve']];
  let x = 2; let tall = 0;
  for (const [d, id, name] of shown) {
    const p = d.pieces.find((q) => q.id === id);
    const xs = p.outline.map((q) => q[0]); const ys = p.outline.map((q) => q[1]);
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)]; const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
    const r2 = (n) => String(Math.round(n * 100) / 100); // a large drawing: its curves show every corner
    const line = (pts) => `M${thin(pts, 0.02).map(([a, b]) => `${r2(a - x0 + x)} ${r2(b - y0 + 2)}`).join('L')}`;
    const half = Math.floor(p.outline.length / 2);
    cuts.push(`${line(p.outline.slice(0, half + 1))}${line([...p.outline.slice(half), p.outline[0]]).replace('M', 'L')}Z`);
    // an edge is the first and last point of its run round the outline
    const run = ([a, b]) => (a <= b ? p.outline.slice(a, b + 1) : [...p.outline.slice(a), ...p.outline.slice(0, b + 1)]);
    for (const [edge, ends] of Object.entries(p.edges)) if (/^(?:armhole|crown)/.test(edge)) red.push(line(run(ends)));
    names.push(`<text x="${r1(x + w / 2)}" y="${r1(2 + h * 0.62)}">${name}</text>`);
    x += w + 7; tall = Math.max(tall, h);
  }
  const [maker, arms] = [top, sleeves].map((p) => p.maker);
  return `<svg class="match-lines" viewBox="0 0 ${r1(x - 5)} ${r1(tall + 4)}" role="img" aria-label="Pattern pieces: the back and front of a ${MATCH.word} by ${maker} and a sleeve by ${arms}. The edges that zip together, the armhole and the top of the sleeve, are drawn in red."><path class="cut" d="${cuts.join('')}"/><path class="meet" d="${red.join('')}"/>${names.join('')}</svg>
        <div class="match-words">
          <h2 id="match-h">Drawn to match</h2>
          <p>A ${MATCH.word} by ${maker}, sleeves by ${arms}. They were never made for each other.</p>
          <p>Choose them together and the agent redraws the patterns. The armhole was <b>${r1(ownCm)}&nbsp;cm</b> round. Now one <b>${r1(zipCm)}&nbsp;cm</b> zip runs along the red lines on both.</p>
          <p>Your own designs are matched the same way, and so are skirt lengths and trouser legs.</p>
        </div>`;
}
