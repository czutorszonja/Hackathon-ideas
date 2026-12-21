// The two Ask layouts share the same chat, agent runtime and Create mannequin.
// #chat is a route in this document. Changing layouts never serialises a conversation
// or credentials, starts a new model session, or replaces an existing design.
const tops = {
  tee: ["tee"], ink: ["tee"], long: ["tee", "sleeves"], black: ["tee", "sleeves"],
  camel: ["waistcoat"], wine: ["waistcoat"],
};
const bottoms = {
  mini: ["mini"], midi: ["mini", "midi"], pencil: ["mini", "knee"],
  slim: ["shorts", "trouser"], wide: ["shorts", "wide"], gold: ["shorts", "wide"],
};

/** Translate the two paper cut-outs to the real capsule's piece IDs and reversible faces. */
export function paperWear(name) {
  const [top, bottom] = String(name || "").split("-");
  if (!Object.hasOwn(tops, top) || !Object.hasOwn(bottoms, bottom)) return null;
  const wear = (names, reverse) => names.map((piece) => ({
    uid: "n-" + piece, face: reverse ? "side2" : "side1",
  }));
  return [...wear(tops[top], ["ink", "black", "wine"].includes(top)), ...wear(bottoms[bottom], bottom === "gold")];
}

export function installFitting(bootApp) {
  const html = document.documentElement;
  const sheet = document.getElementById("assistant");
  const fitting = document.getElementById("live-fitting");
  const stage = document.getElementById("preview");
  if (!sheet || !fitting || !stage || !sheet.hasAttribute("data-ux-sheet")) return;
  const place = document.createComment("Create mannequin");
  stage.before(place);
  const slot = document.getElementById("fitting-stage");
  const label = document.getElementById("fitting-look");
  const summary = sheet.querySelector(".chat-garment");
  const heading = document.getElementById("assistant-heading");
  const focus = document.getElementById("focus-chat");
  const goBack = document.getElementById("return-fitting");
  const isChat = () => html.dataset.currentView === "chat";
  const isOpen = () => sheet.hasAttribute("data-open");
  const originals = [...document.querySelectorAll("main > [data-view], body > .footer")];
  const inactive = new Set();
  let subscription = null;
  let enteredFromSheet = false;
  let goingHome = false;
  let lastScroll = 0;
  let generation = 0;

  function describe(page) {
    const editions = [...new Set(page.modules.filter(m=>m.uid?.startsWith("mk-")).map(m=>m.name.split(" · ")[0]))];
    const outfit = editions.length ? editions.join(" + ") : page.garmentLabel().label || page.getState().look?.name || "Your look";
    if (outfit !== label.textContent) {
      label.textContent = outfit;
      summary.textContent = "On the mannequin · " + outfit;
    }
  }

  async function connect(token) {
    const module = await bootApp();
    const app = module?.App;
    const view = await app?.viewReady;
    if (generation !== token || !isOpen()) return;
    if (!app || !view) {
      label.textContent = "The fitting could not load.";
      return;
    }
    const page = app.page;
    // A returning visitor's saved work or an agent edit takes precedence over a paper sample.
    const wear = paperWear(document.getElementById("hero-loop")?.dataset.paperLook);
    if (view.fresh) {
      page.loadSample("capsule", wear && html.dataset.currentView === "home" ? { wear } : {fitting:true});
    }
    describe(page);
    subscription = page.onChange(() => describe(page));
  }

  function show(open) {
    generation++;
    html.toggleAttribute("data-fitting", open);
    subscription?.();
    subscription = null;
    if (open) {
      // Move the existing stage once. Its ResizeObserver, WebGL canvas and controls stay attached.
      if (stage.parentNode !== slot) slot.append(stage);
      fitting.hidden = isChat();
      for (const el of originals) {
        if (!el.inert) { inactive.add(el); el.inert = true; }
      }
      connect(generation).catch(() => { label.textContent = "The fitting could not load."; });
    } else {
      place.after(stage);
      fitting.hidden = true;
      for (const el of inactive) el.inert = false;
      inactive.clear();
    }
  }

  function returnToFitting() {
    if (enteredFromSheet) history.back();
    else location.replace("#create");
  }
  focus.addEventListener("click", (e) => {
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
    enteredFromSheet = true;
    lastScroll = window.scrollY;
  });
  goBack.addEventListener("click", returnToFitting);
  document.querySelector(".masthead .brand")?.addEventListener("click", (e) => {
    if (!isOpen() || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (isChat()) goingHome = true;
    else window.UX.ask.back();
  });
  for (const link of document.querySelectorAll("#fitting-edit, [data-fit-exit]")) link.addEventListener("click", (e) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) window.UX.ask.back();
  });
  document.addEventListener("ux:ask", (e) => {
    show(e.detail.open);
    if (!e.detail.open && isChat()) returnToFitting();
  });
  window.addEventListener("szugar:view", ({ detail }) => {
    const leavingChat = detail.previous.view === "chat";
    heading.textContent = isChat() ? "Ask the studio" : "Ask";
    if (leavingChat && goingHome) {
      enteredFromSheet = goingHome = false;
      window.UX.ask.back();
      return;
    }
    if (isChat() || leavingChat) {
      const open = () => {
        if (!isOpen()) window.UX.ask.go();
        fitting.hidden = isChat();
        sheet.scrollTop = 0;
        if (leavingChat) {
          if (enteredFromSheet) window.scrollTo({ top: lastScroll, behavior: "instant" });
          enteredFromSheet = false;
        }
        // Keep the draft and the same focused input when the layout changes.
        requestAnimationFrame(() => {
          if (!isOpen()) return;
          const input = document.getElementById("ns-input");
          if (input && !input.disabled) input.focus({ preventScroll: true });
          else (isChat() ? goBack : focus).focus({ preventScroll: true });
        });
      };
      if (window.UX) open();
      else document.addEventListener("DOMContentLoaded", open, { once: true });
    } else if (isOpen() && detail.previous.view && detail.view !== detail.previous.view) {
      window.UX.ask.back();
    }
  });
  if (isOpen()) show(true);
}
