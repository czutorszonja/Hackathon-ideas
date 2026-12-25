// The offcut shelf: the small things sewn from what a cut leaves over (makes.js), one of each, in the cloth of its picture. They
// go in the same bag as the cloth. A visitor of the SZUGAR Studio can offer the one their own look's offcuts gave: a link
// (#shelf=scarf:wool-crepe:ink) puts it on the shelf in this browser, as a card with its cloth and no buyer.
import { OFFCUT_MAKES } from "./makes.js";

const KEY = "remnant-room-shelf-v1";
export const makeById = (id) => OFFCUT_MAKES.find((m) => m.id === id) || null;

/** What a #shelf= link offers: {id, fabricId, colourId}, or null when it is not one, or names something unknown. */
export function parseShelfHash(hash, known) {
  const m = /^#shelf=([a-z-]{2,20}):([a-z0-9-]{2,40}):([a-z0-9-]{2,40})$/.exec(String(hash || ""));
  return m && makeById(m[1]) && known(m[2], m[3]) ? { id: m[1], fabricId: m[2], colourId: m[3] } : null;
}

/** The shelf as this browser keeps it: {bag: [id], offered: [{id, fabricId, colourId}]}. No personal details. */
export class ShelfStore {
  constructor(storage) { this.storage = storage; }
  static browser() { try { return globalThis.localStorage ? new ShelfStore(globalThis.localStorage) : null; } catch { return null; } }
  static key() { return KEY; }
  load(known) {
    let d = null; try { d = JSON.parse(this.storage.getItem(KEY) || "null"); } catch { d = null; }
    const list = (x) => (Array.isArray(x) ? x.slice(0, 9) : []);
    return {
      bag: [...new Set(list(d && d.bag).filter((id) => makeById(id)))],
      offered: list(d && d.offered).filter((o) => o && makeById(o.id) && known(String(o.fabricId), String(o.colourId))).map(({ id, fabricId, colourId }) => ({ id, fabricId, colourId })),
    };
  }
  save({ bag, offered }) { try { if (bag.length || offered.length) this.storage.setItem(KEY, JSON.stringify({ bag, offered })); else this.storage.removeItem(KEY); } catch { /* full or blocked: the shelf lives in this page only */ } }
}

/** Draws the shelf. `el` and `swatchEl` are the shop page's own builders. */
export function drawShelf(root, page, { el, swatchEl, say }) {
  const inBag = new Set(page.shelf.bag);
  const offered = page.shelf.offered.map((o) => {
    const { fabric, colour } = page.findColour(o.fabricId, o.colourId), m = makeById(o.id);
    return el("li", { class: "shelf-offer" }, swatchEl(fabric.swatch, colour.hex, "swatch--line", fabric.id, colour.id),
      el("p", {}, el("strong", { text: `Your ${m.short.toLowerCase()}` }), el("span", { text: `${fabric.name}, ${colour.name.toLowerCase()} · from your look in the SZUGAR Studio · £${m.price}` })),
      el("button", { type: "button", class: "btn btn-quiet", "aria-label": `Take your ${m.short.toLowerCase()} off the shelf`, onclick: () => say(page.takeBackOffer(o)) }, "Take it back"));
  });
  const cards = OFFCUT_MAKES.filter((m) => !page.soldMakes.has(m.id)).map((m) => {
    const cloth = page.makeCloth(m);
    return el("li", { class: "shelf-card" },
      el("img", { src: `./media/offcuts/${m.id}.webp`, alt: `${m.short} in ${cloth.toLowerCase()}`, width: "480", height: "480", loading: "lazy", decoding: "async" }),
      el("h3", { text: m.short }), el("p", { class: "shelf-of", text: `${cloth}, ${m.finished}` }),
      el("div", { class: "shelf-buy" }, el("span", { class: "shelf-price", text: `£${m.price}` }),
        el("button", { type: "button", class: inBag.has(m.id) ? "btn btn-quiet is-in" : "btn btn-quiet", "data-make": m.id, "aria-label": inBag.has(m.id) ? `${m.short} is in your bag. Remove it` : `Add the ${m.short.toLowerCase()} to your bag`,
          onclick: () => say(inBag.has(m.id) ? page.removeMake(m.id) : page.addMake(m.id)) }, inBag.has(m.id) ? "In your bag" : "Add to bag")));
  });
  const focused = root.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.make : null;
  root.replaceChildren(...(offered.length ? [el("ul", { class: "shelf-offers" }, ...offered)] : []), el("ul", { class: "shelf-grid" }, ...cards));
  if (focused) root.querySelector(`[data-make="${focused}"]`)?.focus({ preventScroll: true });
}
