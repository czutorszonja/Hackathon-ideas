// "From the leftovers" on the Create page: the small things this look's own offcuts are big enough for (offcut-makes.js), each
// in its picture, one press to make it. What is made shows how it is made (cut, sewn, done) with its cutting list; the ones that
// are worn go on the mannequin. The pictures are of the visitor's own cloth, drawn off the stage one at a time while the page
// is quiet (preview3d renderAccessory); until one is drawn, or where the 3D stage cannot draw, the stored picture stands in.
import { SITE } from "./config.js";
import { shownColour } from "./copy.js";

const STEPS = [["cut", "Cut"], ["sew", "Sewn"], ["done", "Done"]];
const node = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k === "text") n.textContent = v; else if (k === "class") n.className = v; else if (typeof v === "function") n.addEventListener(k, v); else if (v !== null && v !== undefined && v !== false) n.setAttribute(k, v === true ? "" : v);
  n.append(...kids.filter((x) => x !== null && x !== undefined)); return n;
};
const stored = (id, step) => `./media/offcuts/${id}${step === "done" ? "" : `-${step}`}.webp`;

export class SmallMakes {
  /** ctl(): the 3D preview, or null. onResult(result, button): what page.assemble answered, for the page's message line. */
  constructor(page, host, { ctl = () => null, onResult = () => {} } = {}) {
    this.page = page; this.host = host; this.ctl = ctl; this.onResult = onResult;
    this.drawn = new Map(); this.queue = []; this.drawing = false; this.touched = -Infinity; this.key = "";
    for (const type of ["pointerdown", "keydown", "wheel", "touchmove"]) window.addEventListener(type, () => { this.touched = performance.now(); }, { passive: true, capture: true });
    this.near = typeof IntersectionObserver === "function" ? new IntersectionObserver((seen) => {
      for (const e of seen) if (e.isIntersecting) { this.near.unobserve(e.target); const job = this.waiting.get(e.target); if (job) this.enqueue(job); }
    }, { rootMargin: "120px" }) : null;
    this.waiting = new WeakMap();
    // the ones an answer in the chat offers get the same pictures
    const chat = document.getElementById("agent-app");
    if (chat && typeof MutationObserver === "function") new MutationObserver(() => this.picturesInChat(chat)).observe(chat, { childList: true, subtree: true });
  }

  picturesInChat(chat) {
    const open = [...chat.querySelectorAll(".ns-w-choice:not([data-pictured])")]; if (!open.length) return;
    const { made, canMake } = this.page.offcutMakes(), all = [...canMake, ...made];
    for (const b of open) {
      const name = b.querySelector(".ns-w-ctitle")?.textContent.trim(), m = name && all.find((x) => x.name === name);
      if (m) { b.dataset.pictured = ""; b.prepend(this.picture(m, "done")); }
    }
  }

  /** show: there is a look on the figure. Before that the page only asks for one (and shows what was made already). */
  render(show = true) {
    const { made, canMake } = this.page.offcutMakes();
    if (!show && !made.length) { this.key = ""; this.host.hidden = true; return; }
    const key = JSON.stringify([made.map((m) => [m.id, m.key, m.fits]), canMake.map((m) => [m.id, m.key])]);
    if (key === this.key) return;
    this.key = key; this.host.hidden = !made.length && !canMake.length;
    const back = document.activeElement && this.host.contains(document.activeElement) ? document.activeElement.dataset.make : null;
    this.host.replaceChildren(...[
      node("h3", { class: "pieces-h", id: "small-makes-h", text: "From the leftovers" }),
      canMake.length ? node("p", { class: "sm-line", text: made.length ? "There is still enough cloth left for one of these." : `What is left of your cloth is enough for ${canMake.length > 1 ? "any of these" : "this"}.` }) : null,
      ...made.map((m) => this.madeCard(m)),
      canMake.length ? node("ul", { class: "sm-grid" }, ...canMake.map((m) => this.card(m))) : null,
    ].filter(Boolean));
    if (back) (this.host.querySelector(`[data-make="${back}"]`) || this.host.querySelector("button"))?.focus({ preventScroll: true });
  }

  card(m) {
    return node("li", { class: "sm-card" }, this.picture(m, "done"),
      node("span", { class: "sm-name", text: m.name }), node("span", { class: "sm-of", text: shownColour(m.cloth) }),
      node("button", { type: "button", class: "btn small", "data-make": m.id, "aria-label": `Make the ${m.name.toLowerCase()}`, text: "Make it", click: (e) => this.press("attach", m.id, e.currentTarget) }));
  }

  madeCard(m) {
    const { shop } = this.clothOf(m.key);
    return node("article", { class: "sm-made", "aria-label": m.name },
      node("div", { class: "sm-head" }, node("h4", { text: m.name }), node("span", { class: "sm-of", text: shownColour(m.cloth) }),
        node("button", { type: "button", class: "btn ghost small", "data-make": m.id, text: m.worn ? "Take it off" : "Unmake it", click: (e) => this.press("remove", m.id, e.currentTarget) })),
      m.fits ? null : node("p", { class: "sm-line warn", text: "The offcuts no longer hold it. It needs a little cloth of its own." }),
      node("ol", { class: "sm-steps" }, ...STEPS.map(([step, name]) => node("li", {}, this.picture(m, step), node("span", { text: name })))),
      node("details", { class: "sm-how" }, node("summary", { text: "Cutting list and how to sew it" }),
        node("p", { text: `Cut ${m.cut}, seams included.${m.notions === "none" ? "" : ` You also need ${m.notions}.`}` }), node("p", { text: m.how }), node("p", { text: `Finished size: ${m.finished}.` })),
      SITE.fabricShopUrl && shop ? node("a", { class: "sm-shelf", target: "_blank", rel: "noopener", href: `${SITE.fabricShopUrl}#shelf=${m.id}:${shop.fabric}:${shop.colour}`, text: "Offer it on the offcut shelf ↗" }) : null);
  }

  press(verb, id, button) { this.onResult(this.page.assemble({ do: verb, piece: id }), button); }
  clothOf(key) { return this.page.clothOfMake(key); }

  /** A step's picture: the stored one first, then the visitor's own cloth. */
  picture(m, step) {
    const img = node("img", { src: stored(m.id, step), alt: "", width: 320, height: 320, loading: "lazy", decoding: "async" });
    const box = node("span", { class: "sm-pic" }, img), key = `${m.id}|${step}|${m.key}`;
    if (this.drawn.get(key)) img.src = this.drawn.get(key);
    else if (!this.drawn.has(key)) { const job = { img, key, m, step }; if (this.near) { this.waiting.set(box, job); this.near.observe(box); } else this.enqueue(job); }
    return box;
  }

  enqueue(job) {
    this.queue.push(job); if (this.drawing) return; this.drawing = true;
    const step = () => {
      if (this.queue.length && performance.now() - this.touched < 400) { setTimeout(step, 150); return; } // (a visitor who is doing something comes first)
      const j = this.queue.shift(); if (!j) { this.drawing = false; return; }
      if (j.img.isConnected && !this.drawn.has(j.key)) {
        const ctl = this.ctl(); let shot = null;
        if (ctl && ctl.isWebGLAvailable !== false && typeof ctl.renderAccessory === "function") {
          const { faces, design } = this.clothOf(j.m.key);
          try { shot = ctl.renderAccessory(j.m.id, faces, { size: 320, step: j.step, design, supersample: 1, joined: j.m.joined }); } catch (err) { console.error(err); }
        }
        this.drawn.set(j.key, (shot && shot.url) || null);
      }
      if (j.img.isConnected && this.drawn.get(j.key)) j.img.src = this.drawn.get(j.key);
      setTimeout(step, 40);
    };
    setTimeout(step, 0);
  }
}
