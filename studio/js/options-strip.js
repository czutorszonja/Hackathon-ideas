// The options strip (final plan sections 7 and 8, after Art Direct): 2 or 3 directions side by
// side, in one neutral colour (NEUTRAL_FACES), on the same figure, in the same pose, so what
// differs is the cut, the volume, the proportion or the fabric behaviour. Each card has the
// direction line, a front and a side snapshot and "Develop this", which puts that look on the
// figure in its own faces. One row at every width: on a phone a row that scrolls sideways inside
// itself (cards 78% of the screen wide, one large front still, the side view behind a tap, and the
// difference in a few words under each), never a horizontal page scroll. The snapshots are built off the stage (preview3d
// renderLookShots), so the stage is never changed by them.
// Browser only (view.js starts it).
import { el } from "./dom.js";

const SHOT = (yawDeg) => ({ yawDeg, framing: { preset: "full" }, light: "studio", motion: "still", phase: 0 });

/** The difference a direction makes, in at most five words: its first clause ("flare starts at the knee"). */
export function shortDifference(direction) {
  const first = String(direction || "").split(/[;:,.\u2013\u2014]| - /)[0].trim();
  const words = first.split(/\s+/).filter(Boolean);
  const out = words.slice(0, 5);
  // never end on a joining word ("volume at the wrist on" -> "volume at the wrist")
  while (out.length > 2 && /^(on|at|the|a|an|of|to|with|in|and|or|from|over|under|by)$/i.test(out[out.length - 1])) out.pop();
  return out.join(" ").replace(/^./, (c) => c.toLowerCase());
}

export class OptionsStrip {
  constructor(page, { rebuild } = {}) {
    this.page = page;
    this.rebuild = rebuild;
    this.snaps = new Map(); // `${setId}:${n}` -> [front, side] | null
    this.queue = [];
    this.hiddenSet = null;
  }

  bind() {
    this.box = document.getElementById("options-strip");
    this.body = el("div", { class: "os-body", id: "options-body" });
    this.box.replaceChildren(this.body, el("p", { class: "form-msg", id: "options-msg", role: "status", "aria-live": "polite" }));
    this.box.addEventListener("click", (e) => {
      const side = e.target.closest("[data-side-view]");
      if (side) {
        const card = side.closest(".os-card");
        const on = !card.classList.contains("show-side");
        card.classList.toggle("show-side", on);
        side.setAttribute("aria-pressed", String(on));
        side.textContent = on ? "Front view" : "Side view";
        return;
      }
      const dev = e.target.closest("[data-develop]");
      if (dev) { if (dev.getAttribute("aria-pressed") !== "true") this.develop(Number(dev.dataset.develop)); return; }
      if (e.target.closest("[data-hide-options]")) {
        this.hiddenSet = this.page.optionsSet ? this.page.optionsSet.setId : null;
        this.render(this.page.getState());
        const card = document.getElementById("look-card-h");
        if (card) { card.tabIndex = -1; card.focus(); }
      }
    });
  }

  ctl() { return this.page.previewController; }

  /** Make option n the look on the figure (an edit that develops it), in its own faces. */
  develop(n) {
    const set = this.page.optionsSet;
    const L = set && set.looks[n - 1];
    if (!L) return;
    const design = JSON.stringify({ option: n, name: L.name, brief: L.brief && (L.brief.concept || L.brief.silhouette) ? L.brief : { concept: L.direction || L.name, silhouette: (L.describe || []).join("; ").slice(0, 220) }, note: L.note || L.direction || `${L.name}, developed from the options.` });
    const r = this.page.makeDesign({ mode: "edit", scope: "silhouette", design });
    this.say(r.ok ? `${L.name} is on the figure now, in its own colours.` : r.reason, r.ok ? "ok" : "bad");
  }

  say(text, kind = "") {
    const m = document.getElementById("options-msg");
    if (m) { m.textContent = text; m.className = `form-msg${kind ? ` ${kind}` : ""}`; }
  }

  /** Neutral front and side snapshots for each option, one option at a time, off the stage. */
  schedule(set) {
    const ctl = this.ctl();
    if (!ctl || ctl.isWebGLAvailable === false || typeof ctl.renderLookShots !== "function") return;
    for (const L of set.looks) {
      const k = `${set.setId}:${L.n}`;
      if (this.snaps.has(k) || this.queue.includes(k)) continue;
      this.queue.push(k);
    }
    if (this.running) return;
    this.running = true;
    const step = () => {
      const k = this.queue.shift();
      if (!k) { this.running = false; return; }
      const [setId, n] = [k.slice(0, k.lastIndexOf(":")), Number(k.slice(k.lastIndexOf(":") + 1))];
      const cur = this.page.optionsSet;
      if (cur && cur.setId === setId) {
        let urls = null;
        try {
          const drafts = this.page.lookPreviewDrafts(n, { neutral: true });
          urls = drafts.length ? ctl.renderLookShots(drafts, [SHOT(0), SHOT(90)], { faces: "neutral", w: 260, h: 390, type: "image/webp" }) : null;
        } catch (err) { console.error(err); }
        this.snaps.set(k, Array.isArray(urls) && urls[0] ? urls : null);
        this.render(this.page.getState());
      }
      setTimeout(step, 30);
    };
    setTimeout(step, 60);
  }

  render(st) {
    if (!this.box) return;
    const set = this.page.optionsSet;
    const show = !!set && set.looks.length > 0 && this.hiddenSet !== set.setId;
    this.box.hidden = !show;
    if (!show) { if (this.rebuild) this.rebuild(this.body, "none", () => []); return; }
    this.schedule(set);
    const webgl = !this.ctl() || this.ctl().isWebGLAvailable !== false;
    const onStage = st.look ? st.look.signature : null;
    // picked: one of these went on the figure since they came (one that was worn already is not a choice yet)
    if (this.came !== set.setId) { this.came = set.setId; this.wornBefore = onStage; }
    this.box.classList.toggle("is-picked", onStage !== this.wornBefore && set.looks.some((L) => L.signature === onStage));
    const key = JSON.stringify([set.setId, set.looks.map((L) => [L.n, L.name, L.direction, this.snaps.has(`${set.setId}:${L.n}`) && !!this.snaps.get(`${set.setId}:${L.n}`), L.signature === onStage]), webgl]);
    const build = () => [
      el("header", { class: "os-head" },
        el("h3", { id: "options-h", text: `${set.looks.length} directions` }),
        el("p", { class: "os-sub", text: "One colour, the same figure and pose: what differs is the cut, the volume and the fabric." }),
        el("button", { type: "button", class: "linklike os-hide", dataset: { hideOptions: "1", fk: "os-hide" }, "aria-label": "Hide the options", text: "Hide" })),
      el("ol", { class: `os-row os-row--${set.looks.length}` }, set.looks.map((L) => {
        const snaps = this.snaps.get(`${set.setId}:${L.n}`);
        const current = L.signature === onStage;
        return el("li", { class: `os-card${current ? " is-current" : ""}` },
          el("div", { class: "os-shots" }, webgl
            ? [0, 1].map((i) => (snaps && snaps[i]
              ? el("img", { src: snaps[i], alt: "", width: 260, height: 390, decoding: "async", class: i ? "os-sideimg" : "os-front" })
              : el("span", { class: "os-wait", "aria-hidden": "true" })))
            : el("p", { class: "os-no3d", text: "No 3D on this device" })),
          webgl ? el("button", { type: "button", class: "linklike os-side", dataset: { sideView: String(L.n), fk: `side-${L.n}` }, "aria-pressed": "false", "aria-label": `Side view of option ${L.n}`, text: "Side view" }) : null,
          el("h4", { class: "os-name" }, el("span", { class: "os-n", "aria-hidden": "true", text: String(L.n) }), L.name),
          el("p", { class: "os-diff", text: shortDifference(L.direction || (L.describe || [])[0]) }),
          el("p", { class: "os-dir", text: L.direction || (L.describe || []).join("; ") }),
          el("button", { type: "button", class: "btn ghost small os-dev", dataset: { develop: L.n, fk: `dev-${L.n}` }, "aria-label": `Develop option ${L.n}, ${L.name}`, "aria-pressed": String(current), text: current ? "On the figure" : "Develop this" }));
      })),
    ];
    if (this.rebuild) this.rebuild(this.body, key, build); else this.body.replaceChildren(...build());
  }
}
