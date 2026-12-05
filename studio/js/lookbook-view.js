// The Lookbook view (final plan sections 8 and 9): a full-page dialog that presents the look on
// the figure the way a lookbook would. Full length from the front, large; the back and the side,
// smaller; one detail, large, with a caption that says what it shows and why; and the movement
// as an 8-frame flipbook (about 6 frames a second; one frame and a Play button under reduced
// motion). Every picture comes from the same 3D garments (lookbook-plan.js planShots, then
// preview3d renderShot), so the garment is identical in every shot; one small line says so (the
// signature is on it as a data attribute). The shots are taken editorially: the look's own colour
// field, a dark satin form, the arms lowered (and swung forwards for the side views); a capsule look is
// shot on the clay form and the stage field, with Pieces apart as its detail (lookbook-plan.js
// capsuleShots). Escape or Close shuts it, and focus goes back where it was.
// The shot-choosing guide is SZUGAR's own (Lumina Studio was read for ideas only).
// Browser only (view.js starts it).
import { el, reducedMotion } from "./design-dock.js";
import { planShots, movementFrames, editorialStyle, shotPose } from "./lookbook-plan.js";

const SIZES = { front: [480, 720], back: [320, 480], side: [320, 480], detail: [520, 640], movement: [320, 480] };
const FPS = 6;

/** "sg-91d394afe455547c" -> "sg-91d394af". */
export function shortSignature(sig) { return String(sig || "").slice(0, 11); }

export class LookbookView {
  constructor(page, { onClosed } = {}) {
    this.page = page;
    this.onClosed = onClosed || (() => {});
    this.dialog = null;
    this.timer = 0;
    this.frames = [];
    this.frame = 0;
    this.playing = false;
    this.token = 0;
  }

  get isOpen() { return !!(this.dialog && this.dialog.open); }

  ensure() {
    if (this.dialog) return this.dialog;
    const d = el("dialog", { class: "lookbook", id: "lookbook", "aria-labelledby": "lookbook-h" });
    d.addEventListener("cancel", (e) => { e.preventDefault(); this.close(); });
    d.addEventListener("click", (e) => {
      if (e.target.closest("[data-lb-close]")) { this.close(); return; }
      if (e.target.closest("[data-lb-play]")) this.togglePlay();
    });
    document.body.append(d);
    this.dialog = d;
    return d;
  }

  open() {
    const ctl = this.page.previewController;
    const cur = this.page.currentLook();
    if (!cur) return false;
    const look = cur.look;
    const st = this.page.getState();
    const name = st.look ? st.look.name : look.name;
    const d = this.ensure();
    this.returnTo = document.activeElement && document.activeElement !== document.body ? document.activeElement : null;
    const token = ++this.token;
    const webgl = !!ctl && ctl.isWebGLAvailable !== false && typeof ctl.renderShot === "function";
    const shots = planShots(look);
    const sig = shortSignature(shots[0] && shots[0].signature);
    const byId = Object.fromEntries(shots.map((s) => [s.id, s]));
    this.stopPlay();
    this.frames = [];
    this.frame = 0;
    const fig = (id, cls, extra) => {
      const s = byId[id];
      const [w, h] = SIZES[id];
      return el("figure", { class: `lb-shot lb-${id} ${cls || ""}`.trim(), dataset: { shot: id } },
        el("div", { class: "lb-frame", style: `aspect-ratio: ${w} / ${h}` }, el("span", { class: "lb-wait", text: "Rendering…" })),
        el("figcaption", {},
          el("span", { class: "lb-label", text: s.label }),
          id === "detail" || id === "movement" ? el("span", { class: "lb-cap", text: s.caption }) : null,
          extra || null));
    };
    const header = el("header", { class: "lb-head" },
      el("p", { class: "lb-kicker", text: "Lookbook" }),
      el("h2", { id: "lookbook-h", text: name }),
      el("button", { type: "button", class: "btn ghost small lb-close", dataset: { lbClose: "1" }, text: "Close" }));
    if (!webgl) {
      d.replaceChildren(header, el("div", { class: "lb-body lb-no3d" },
        el("p", { class: "lb-note", text: look.note || "" }),
        el("p", { class: "hint", text: "The lookbook is drawn from the 3D figure, which this device can't show." })));
    } else {
      const play = el("button", { type: "button", class: "btn ghost small lb-play", dataset: { lbPlay: "1" }, "aria-pressed": "false", disabled: true, text: "Play" });
      d.replaceChildren(header, el("div", { class: "lb-body" },
        el("div", { class: "lb-grid" },
          fig("front", "lb-large"),
          el("div", { class: "lb-pair" }, fig("back"), fig("side")),
          fig("movement", "", play),
          fig("detail", "lb-large"),
          look.note ? el("p", { class: "lb-note", text: look.note }) : null),
        el("p", { class: "lb-sig", dataset: { signature: sig }, text: "Same garment in every shot" })));
    }
    if (!d.open) {
      try { d.showModal(); } catch { d.setAttribute("open", ""); }
    }
    document.documentElement.classList.add("lb-open");
    const close = d.querySelector("[data-lb-close]");
    if (close) close.focus();
    if (webgl) this.renderShots(ctl, shots, byId, token, editorialStyle(look));
    return true;
  }

  /** Render the shots one by one (the dialog is already up), then start the flipbook. */
  renderShots(ctl, shots, byId, token, style = {}) {
    // grouped by pose, so the figure is re-posed at most twice: arms lowered, then swung forwards
    const jobs = [];
    const frames = movementFrames(byId.movement);
    for (const id of ["front", "back"]) jobs.push({ id, shot: byId[id] });
    frames.forEach((f, i) => jobs.push({ id: "movement", shot: f, frame: i }));
    for (const id of ["side", "detail"]) jobs.push({ id, shot: byId[id] });
    jobs.sort((a, b) => shotPose(a.shot).armFwdDeg - shotPose(b.shot).armFwdDeg);
    let posed = null;
    const put = (id, url, alt) => {
      const box = this.dialog.querySelector(`[data-shot="${id}"] .lb-frame`);
      if (!box) return;
      box.replaceChildren(url ? el("img", { src: url, alt, width: SIZES[id][0], height: SIZES[id][1], decoding: "async" }) : el("span", { class: "lb-wait", text: "This view could not be drawn." }));
    };
    const step = () => {
      if (token !== this.token || !this.isOpen) return;
      const job = jobs.shift();
      if (!job) { this.startFlipbook(); return; }
      const [w, h] = SIZES[job.id];
      let url = null;
      try {
        const pose = shotPose(job.shot);
        const key = `${pose.armAngleDeg}/${pose.armFwdDeg}`;
        if (key !== posed && typeof ctl.setPose === "function") { ctl.setPose(pose); posed = key; this.posed = ctl; }
        // a capsule look's detail is Pieces apart (lookbook-plan.js capsuleShots: apart, the zips lit)
        url = ctl.renderShot(job.shot, { w, h, type: "image/webp", quality: 0.84, field: style.field, mannequinTone: style.mannequinTone, ...(job.shot.apart ? { apart: true } : {}) });
      } catch (err) { console.error(err); }
      if (job.id === "movement") {
        this.frames[job.frame] = url;
        if (job.frame === 0) put("movement", url, `${byId.movement.label}: frame 1 of ${frames.length}`);
      } else put(job.id, url, `${byId[job.id].label}: ${byId[job.id].caption}`);
      setTimeout(step, 16);
    };
    setTimeout(step, 30);
  }

  startFlipbook() {
    const play = this.dialog && this.dialog.querySelector("[data-lb-play]");
    if (!play) return;
    play.disabled = this.frames.filter(Boolean).length < 2;
    if (!reducedMotion() && !play.disabled) this.play(true);
  }

  togglePlay() { if (this.playing) this.stopPlay(); else this.play(true); }

  play(on) {
    const img = this.dialog && this.dialog.querySelector('[data-shot="movement"] img');
    const btn = this.dialog && this.dialog.querySelector("[data-lb-play]");
    if (!img || !on) return;
    this.playing = true;
    if (btn) { btn.textContent = "Pause"; btn.setAttribute("aria-pressed", "true"); }
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      const n = this.frames.length;
      if (!n) return;
      this.frame = (this.frame + 1) % n;
      if (this.frames[this.frame]) img.src = this.frames[this.frame];
      img.alt = `Movement: frame ${this.frame + 1} of ${n}`;
    }, Math.round(1000 / FPS));
  }

  stopPlay() {
    clearInterval(this.timer);
    this.timer = 0;
    this.playing = false;
    const btn = this.dialog && this.dialog.querySelector("[data-lb-play]");
    if (btn) { btn.textContent = "Play"; btn.setAttribute("aria-pressed", "false"); }
  }

  /** Close it; focus goes back to the control that opened it (or the look card). */
  close({ fromPage = false } = {}) {
    if (!this.dialog) return;
    this.token += 1;
    this.stopPlay();
    // the workspace keeps its A-pose
    if (this.posed && typeof this.posed.setPose === "function") { try { this.posed.setPose(null); } catch (err) { console.error(err); } }
    this.posed = null;
    if (this.dialog.open) { try { this.dialog.close(); } catch { this.dialog.removeAttribute("open"); } }
    document.documentElement.classList.remove("lb-open");
    const back = this.returnTo && this.returnTo.isConnected ? this.returnTo : document.querySelector("#look-card [data-lookbook]") || document.getElementById("look-card-h");
    if (back) { if (!back.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(back.tagName)) back.tabIndex = -1; back.focus({ preventScroll: true }); }
    this.returnTo = null;
    if (!fromPage) this.onClosed();
  }
}
