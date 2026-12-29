// Home only. These paper fittings are local illustrations, separate from a saved Create look.
// The original film still owns frame timing, lazy loading, focus and visibility.
import { Director, ROOM_HIGH, W, drawAround, drawScene, roomFit } from "./workshop.js";
import { pageByPage } from "./page-by-page.js";
const home = document.getElementById("home");
const $ = (s, r = home) => r.querySelector(s),
  $$ = (s, r = home) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
export function bindPaperDoll(desk, freeze) {
  const doll = $(".doll"),
    playback = $(".loop-toggle", desk);
  const frames = $$(".loop-frame", desk);
  const heading = document.querySelector(".masthead");
  const scrollHeader = () => heading.classList.toggle("on-paper", window.scrollY > 5);
  scrollHeader();
  window.addEventListener("scroll", scrollHeader, { passive: true });
  setupMakers();
  pageByPage(home);
  const setRadius = () => {
    const unit = parseFloat(getComputedStyle(desk).fontSize);
    $("#die feMorphology").setAttribute("radius", String(unit * 0.51));
    $("#sticker feMorphology").setAttribute("radius", String(unit * 0.41));
  };
  setRadius();
  window.addEventListener("resize", setRadius);
  // Each pair is the starting outfit for a film frame. The final card restarts from tee + mini.
  const looks = [
    ["tee", "mini"],
    ["long", "mini"],
    ["long", "midi"],
    ["black", "midi"],
    ["black", "midi"],
    ["black", "slim"],
    ["black", "wide"],
    ["camel", "gold"],
    ["wine", "pencil"],
    ["tee", "mini"],
  ];
  // Reuse the silhouette for looks already in the film.
  const alias = {
    "black-midi": "midi-dress",
    "black-slim": "long-jumpsuit",
    "wine-pencil": "evening",
    "camel-gold": "jumpsuit",
  };
  const tops = {
    tee: "Pearl top",
    ink: "Black top",
    long: "Pearl top with sleeves",
    black: "Black top with sleeves",
    wine: "Burgundy waistcoat",
    camel: "Camel waistcoat",
  };
  const skirts = {
    mini: "mini skirt",
    midi: "midi skirt",
    slim: "slim trousers",
    wide: "wide trousers",
    gold: "camel trousers",
    pencil: "pencil skirt",
  };
  const options = $$(".piece"),
    undo = $(".undo"),
    reset = $(".reset");
  const manual = $("#manual"),
    speech = $("#paper-status"),
    reason = $(".paper-reason"); // why a cut-out does not go on, on the paper for all to see

  let index = 0,
    model = looks[0].slice(),
    dressing = false,
    changes = [],
    drag = null,
    moving = null;
  function currentFile() {
    const key = model.join("-");
    return alias[key] || key;
  }
  function say(s, shown = false) {
    speech.textContent = s;
    reason.hidden = !shown;
    reason.textContent = shown ? s : "";
  }
  function fitted(part) {
    const [top, bottom] = model;
    return {
      waist: ["wine", "camel"].includes(top),
      sleeve: ["black", "long"].includes(top),
      midi: bottom === "midi",
      legs: ["wide", "gold"].includes(bottom),
    }[part];
  }
  function buttons() {
    $(".tools").hidden = !dressing;
    desk.classList.toggle("fitting", dressing);
    // Only a look the visitor deliberately dressed is a candidate for the first 3D fitting.
    if (dressing) desk.dataset.paperLook = model.join("-");
    else delete desk.dataset.paperLook;
    doll.setAttribute(
      "aria-label",
      dressing
        ? "Turn the top inside out"
        : index === frames.length
          ? "Start dressing the mannequin"
          : "Dress this look. " + frames[index].dataset.label,
    );
    undo.disabled = changes.length === 0;
    reset.disabled = currentFile() === "tee-mini";
    for (const item of options) {
      const active = dressing && fitted(item.dataset.part); // (in the film nothing is the visitor's to take off yet)
      item.setAttribute("aria-pressed", String(active));
      item.title = (active ? "Remove " : "Try ") + $(".name", item).textContent.toLowerCase();
    }
    // While the film plays the sleeves cut-out never changes: the eye belongs to the mannequin. Once the visitor
    // dresses it, the cut-out is the pair that would go on (the colour of the top that is worn), and on a
    // waistcoat, which has no sleeve zips, it steps back.
    const sleeves = $(".piece.sleeve"),
      sleeveImg = $(".actual img", sleeves);
    const want = sleeveImg.dataset[dressing && ["ink", "black"].includes(model[0]) ? "ink" : "pearl"];
    if (want && !sleeveImg.getAttribute("src").endsWith(want)) sleeveImg.setAttribute("src", want);
    sleeves.classList.toggle("no-zip", dressing && fitted("waist"));
    if (fitted("waist")) sleeves.title = "The waistcoat has no sleeve zips";
  }

  function showLook(at) {
    index = at;
    desk.classList.toggle("split", index === 4);
    model = looks[index].slice();
    buttons();
  }
  function paintDoll(note = "") {
    dressing = true;
    desk.classList.remove("split");
    const img = new Image();
    img.className = "sprite visible";
    const description = tops[model[0]] + " and " + skirts[model[1]];
    img.alt = description;
    img.src = "media/paper/" + currentFile() + ".webp";
    manual.replaceChildren(img);
    const tabs = $("#tabs");
    if (!reduce.matches) tabs.replaceWith(tabs.cloneNode(true));
    say(description + "." + note + " The film has stopped.");
    buttons();
  }
  function update(next, note = "") {
    if (next.join("-") !== model.join("-")) changes.push(model.slice());
    if (changes.length > 40) changes.shift();
    model = next;
    paintDoll(note);
  }
  /** Sleeves cannot go onto a waistcoat: it has no sleeve zips. True when the drop was refused. */
  function refused(part) {
    if (part !== "sleeve" || !fitted("waist")) return false;
    say("The waistcoat has no sleeve zips. Tap the waistcoat to take it off, then try the sleeves.", true);
    return true;
  }
  /** The look with the very garment on the cut-out: camel waistcoat, black midi, black wide legs, sleeves like the top. */
  function wearing(part) {
    const [top, bottom] = model;
    if (part === "waist") return ["camel", bottom];
    if (part === "sleeve") return [{ tee: "long", ink: "black" }[top] || top, bottom];
    return [top, part === "midi" ? "midi" : "wide"];
  }
  /** `on`: the cut-out goes on, always (a drag, or a film look nobody has dressed yet). A second tap takes it off. */
  function choose(part, on) {
    let next = wearing(part),
      note = "";
    if (!on && fitted(part)) {
      const [top, bottom] = model;
      next = part === "waist" ? ["tee", bottom] : part === "sleeve" ? [{ long: "tee", black: "ink" }[top], bottom] : [top, "mini"];
    } else if (part === "waist" && fitted("sleeve")) note = " The sleeves came off with the top: a waistcoat has no sleeve zips."; // (a top of its own)
    update(next, note);
  }
  function turn() {
    const top = { tee: "ink", ink: "tee", black: "long", long: "black", camel: "wine", wine: "camel" }[model[0]];
    update([top, model[1]]);
  }
  function clearFly() {
    moving?.remove();
    moving = null;
    desk.classList.remove("drop");
  }
  function newFly(button, x, y) {
    clearFly();
    const fly = document.createElement("span"),
      size = parseFloat(getComputedStyle(desk).fontSize);
    fly.className = "fly " + button.dataset.part;
    fly.setAttribute("aria-hidden", "true");
    const part = $(".actual", button);
    const width = parseFloat(getComputedStyle(part).width);
    Object.assign(fly.style, {
      fontSize: size + "px",
      width: width + "px",
      height: (width * 322) / 480 + "px",
      left: x + "px",
      top: y + "px",
    });
    fly.appendChild(part.cloneNode(true));
    home.appendChild(fly);
    moving = fly;
    return fly;
  }
  function affect(button, fly) {
    const part = button.dataset.part,
      on = !!fly || !dressing;
    freeze();
    if (refused(part)) {
      clearFly();
      if (!reduce.matches && typeof button.animate === "function")
        button.animate([{ translate: "0 0" }, { translate: "-0.3em 0" }, { translate: "0.3em 0" }, { translate: "0 0" }], { duration: 340, easing: "ease-in-out" });
      return;
    }
    if (!reduce.matches && (on ? wearing(part).join() !== model.join() : !fitted(part)) && typeof button.animate === "function") {
      if (!fly) {
        const r = $(".actual", button).getBoundingClientRect();
        fly = newFly(button, r.x + r.width / 2, r.y + r.height / 2);
      }
      const rect = fly.getBoundingClientRect(),
        to = doll.getBoundingClientRect();
      const pivot = { sleeve: 0.37, waist: 0.31, midi: 0.648, legs: 0.78 }[part];
      const dx = to.x + to.width * 0.5 - rect.x - rect.width * 0.5,
        dy = to.y + to.height * pivot - rect.y - rect.height * 0.5;
      const start = "translate(-50%,-50%)",
        end = start + " translate(" + dx + "px," + dy + "px)";
      fly.getBoundingClientRect();
      fly.classList.add("attached");
      const drift = fly.animate(
        [
          { transform: start, opacity: 1 },
          { transform: end + " scale(1.12)", opacity: 0.95, offset: 0.71 },
          { transform: end + " scale(.97)", opacity: 0 },
        ],
        { duration: 420, easing: "cubic-bezier(.15,.55,.31,1)", fill: "forwards" },
      );
      drift.onfinish = () => {
        fly.remove();
        if (moving === fly) moving = null;
      };
    } else clearFly();
    choose(part, on);
  }
  function dropEnd(e, abort) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const state = drag;
    drag = null;
    desk.classList.remove("drop");
    state.btn.classList.remove("held");
    if (abort) {
      state.btn.wasDrag = true;
      clearFly();
      return;
    }
    if (state.ghost && state.hit) affect(state.btn, state.ghost);
    else if (state.ghost) clearFly();
  }
  for (const btn of options) {
    btn.addEventListener("click", (e) => {
      if (btn.wasDrag && e.detail > 0) {
        btn.wasDrag = false;
        return;
      }
      affect(btn);
    });
    btn.addEventListener("pointerdown", (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      freeze();
      clearFly();
      btn.wasDrag = false;
      btn.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, btn };
    });
    btn.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId || btn !== drag.btn) return;
      if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
      if (!drag.ghost) {
        drag.ghost = newFly(btn, e.clientX, e.clientY);
        btn.classList.add("held");
        btn.wasDrag = true;
      }
      Object.assign(drag.ghost.style, { left: e.clientX + "px", top: e.clientY + "px" });
      let r = doll.getBoundingClientRect(),
        u = (e.clientX - r.left) / r.width,
        v = (e.clientY - r.top) / r.height;
      drag.hit = v >= 0.02 && v <= 1.03 && Math.abs(0.5 - u) < (v > 0.26 && v < 0.6 ? 0.4 : 0.24);
      desk.classList.toggle("drop", drag.hit);
    });
    btn.addEventListener("pointerup", (e) => dropEnd(e, false));
    for (const action of ["lostpointercapture", "pointercancel"])
      btn.addEventListener(action, (e) => dropEnd(e, true));
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") dropEnd(null, true);
  });

  doll.addEventListener("click", () => {
    freeze();
    if (dressing) turn();
    else paintDoll();
  });
  $(".reverse").addEventListener("click", turn);
  undo.addEventListener("click", () => {
    if (changes.length) {
      model = changes.pop();
      paintDoll();
    }
  });
  reset.addEventListener("click", () => update(["tee", "mini"]));

  playback.addEventListener("click", () => {
    clearFly();
    // nothing is left to report once the film plays again: a fitting, or a refusal made while it ran
    say("");
    if (dressing) {
      dressing = false;
      changes = [];
      showLook(index);
    }
  });
  reduce.addEventListener("change", () => {
    if (reduce.matches) freeze();
  });
  return showLook;
}

// The captioned sample never calls an agent. The Ask panel uses its own live trace.
function setupMakers() {
  const pane = $("#room");
  const ctx = pane.getContext("2d");
  if (!ctx) return;
  const page = pane.closest("section"),
    fullPage = matchMedia("(min-width: 1000px)"),
    around = document.createElement("canvas");
  // On a full page the picture is the page: one grid pixel is a whole number of screen pixels, and
  // the workshop's surroundings grow to the edges. On a phone the whole workshop fits the width of the
  // screen, all four robots in it (founder's note, 28 Dec: it was cut off); held sideways it fills the
  // space beside the words (css/phone.css takes it out of the flow there).
  let view = { left: 0, top: 0, wide: W, high: 88 },
    scale = 1;
  function layout() {
    const full = fullPage.matches,
      box = full ? page : pane.parentElement,
      w = box.clientWidth,
      beside = !full && getComputedStyle(pane).position === "absolute",
      h = full ? page.clientHeight : beside ? Math.max(box.clientHeight, ROOM_HIGH) : 0;
    if (!w) return;
    const whole = roomFit(w, devicePixelRatio, h || Infinity);
    scale = full ? Math.max(3, Math.floor(Math.min(h / 128, w / 236))) : whole.scale;
    const wide = full ? Math.ceil(w / scale) : whole.wide,
      high = h ? Math.ceil(h / scale) : ROOM_HIGH;
    // the stylist's side has the clothes rail, the shop's side its rolls of cloth
    view = { left: -Math.floor((wide - W) * 0.55), top: (full ? 93 : 88) - high, wide, high };
    pane.width = around.width = wide;
    pane.height = around.height = high;
    pane.style.width = wide * scale + "px";
    pane.style.height = high * scale + "px";
    const back = around.getContext("2d");
    back.translate(-view.left, -view.top);
    drawAround(back, view);
    page.style.setProperty("--px", scale + "px");
    page.style.setProperty("--left", view.left);
    page.style.setProperty("--top", view.top);
    draw();
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(around, 0, 0);
    ctx.translate(-view.left, -view.top);
    drawScene(ctx, game, frame);
  }
  /** Mark the maker at work in the list. */
  function light(who) {
    for (const b of $$("[data-agent]")) b.classList.toggle("at-work", b.dataset.agent === who);
  }
  const toggle = $("#playroom"),
    game = new Director({ now: () => clock, hold: 3400 });
  let clock = 0,
    frame = 10,
    freeze = reduce.matches,
    step = 0,
    running = false,
    interval;
  const sample = [
    ["stylist", "drape", "The stylist adds the sleeves."],
    ["stylist", "swatch", "The stylist checks the colour."],
    ["stylist", "cutter", "The stylist calls the cutting room."],
    ["cutter", "measure", "The cutter measures the fabric."],
    ["cutter", "cut", "The cutter lays out the pattern."],
    ["cutter", "shop", "The cutter asks the shop about fabric."],
    ["shop", "browse", "The shopkeeper checks the fabric rolls."],
    ["shop", "sew", "The shopkeeper matches the offcuts."],
    ["shop", "wrap", "The shopkeeper wraps the fabric."],
    ["shop", "stylist", "The shopkeeper replies to the stylist."],
    ["stylist", "fitter", "The stylist asks the fitter who can sew it."],
    ["fitter", "find", "The fitter finds the closest seamstress."],
    ["fitter", "book", "The fitter books the fitting, after your yes."],
  ];
  function setJob(i) {
    for (const { a, b } of [...game.calls.values()]) game.hangUp(a, b);
    for (const who of Object.keys(game.robots)) game.beat({ who, act: "idle" });
    const [who, action, line] = sample[i];
    if (game.robots[action]) game.ring(who, action, line);
    else game.beat({ who, act: action, line });
    $(".task").textContent = line;
    light(who);
  }
  function stepRoom() {
    clock += 160;
    frame++;
    step++;
    if (step === 20) {
      step = 0;
      curr = (curr + 1) % sample.length;
      setJob(curr);
    }
    game.tick(160);
    draw();
  }
  function roomState() {
    clearInterval(interval);
    $("span", toggle).textContent = freeze ? "Play demo" : "Pause demo";
    toggle.classList.toggle("stopped", freeze);
    if (running && !freeze && !document.hidden) interval = setInterval(stepRoom, 160);
  }
  let curr = 0;
  setJob(0);
  game.tick(480);
  layout();
  if (typeof ResizeObserver === "function") new ResizeObserver(layout).observe(page);
  toggle.addEventListener("click", () => {
    freeze = !freeze;
    roomState();
  });
  $$("[data-agent]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const group = { stylist: [0, 1, 2], cutter: [3, 4, 5], shop: [6, 7, 8, 9], fitter: [11, 12, 10] }[btn.dataset.agent];
      curr = group[(group.indexOf(curr) + 1) % group.length];
      setJob(curr);
      step = 0;
      if (freeze) game.tick(600);
      draw();
      roomState();
    }),
  );
  if (typeof IntersectionObserver === "function")
    new IntersectionObserver((es) => {
      running = es[0].isIntersecting;
      roomState();
    }).observe(pane);
  else {
    running = true;
    roomState();
  }
  document.addEventListener("visibilitychange", roomState);
  document.addEventListener("ux:ask", roomState);
  reduce.addEventListener("change", () => {
    if (reduce.matches) {
      freeze = true;
      roomState();
    }
  });
}
