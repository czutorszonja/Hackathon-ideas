// The assistant has three places, one conversation. In Create it stands beside the mannequin (the
// studio). On every other page it is a small pop-up chat over the page. #chat gives it the whole page.
// Moving between them never serialises a conversation or credentials, starts a new model session or
// replaces a design: the same #assistant is only laid out again (html[data-fitting]).
import { installSplit } from "./split.js";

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
  installSplit();
  const html = document.documentElement;
  const sheet = document.getElementById("assistant");
  if (!sheet || !document.getElementById("preview") || !sheet.hasAttribute("data-ux-sheet")) return;
  const look = document.getElementById("chat-look");
  const focus = document.getElementById("focus-chat");
  const goBack = document.getElementById("return-fitting");
  const isChat = () => html.dataset.currentView === "chat";
  const isStudio = () => html.dataset.studio === "chat";
  const isOpen = () => sheet.hasAttribute("data-open");
  const phone = () => matchMedia("(max-width: 1023px)").matches;
  let subscription = null;
  let enteredFromSheet = false;
  let goingHome = false;
  let leaving = false;
  let leading = false;
  let lastScroll = 0;
  let generation = 0;
  let onStage = null; // what the mannequin wore when the pop-up last looked
  let found = false; // designs were found in this turn: they are on the marketplace page

  function describe(page) {
    html.toggleAttribute("data-bare", !page.modules.length);
    const text = page.outfitName() ? "On the mannequin: " + page.outfitName() + "." : "The mannequin is empty.";
    if (text !== look.textContent) look.textContent = text;
  }

  async function connect(token) {
    const module = await bootApp();
    const app = module?.App;
    const view = await app?.viewReady;
    if (generation !== token || !isOpen()) return;
    if (!app || !view) { look.textContent = "The studio could not load."; return; }
    // A returning visitor's saved work or an agent edit takes precedence over the first look.
    view.openFirst();
    describe(app.page);
    subscription?.();
    onStage = worn(app.page);
    subscription = app.page.onChange(() => {
      describe(app.page);
      const now = worn(app.page);
      if (now === onStage) return;
      onStage = now;
      // a pop-up that starts dressing the mannequin moves to the studio, where the visitor sees it done
      if (html.dataset.fitting === "pop") go("#create");
    });
  }
  const worn = (page) => JSON.stringify(page.modules.map((m) => [m.uid, m.faceOut, m.faces]));

  /** Another page of the site around the same open chat (set_preview's page, and the two rules above). */
  function go(hash) {
    found = false;
    if (location.hash === hash) return;
    leading = true;
    location.hash = hash;
  }
  window.addEventListener("szugar:go", (e) => go(e.detail.hash));
  // a search from the pop-up on another page: once the answer is there, the marketplace shows the same designs
  window.addEventListener("szugar:matches", () => { found = html.dataset.fitting === "pop" && html.dataset.currentView !== "market"; });
  document.addEventListener("ask:turn", (e) => { if (!e.detail.active && found) go("#market"); });

  function lay(open) {
    if (open) html.dataset.fitting = isChat() ? "page" : isStudio() ? "studio" : "pop";
    else delete html.dataset.fitting;
  }
  function show(open) {
    generation++;
    subscription?.();
    subscription = null;
    lay(open);
    if (open) connect(generation).catch(() => { look.textContent = "The studio could not load."; });
  }
  function close() {
    leaving = true;
    window.UX.ask.back();
    leaving = false;
  }
  const whenUX = (go) => { if (window.UX) go(); else document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0), { once: true }); };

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
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (isOpen() && isChat()) goingHome = true;
  });
  document.addEventListener("ux:ask", (e) => {
    // Ask while a panel stands in the chat's place brings the chat back
    if (e.detail.open && html.dataset.studio === "side") { location.hash = "#create"; return; }
    show(e.detail.open);
    if (e.detail.open || leaving) return;
    if (isChat()) returnToFitting();
    // in the studio the chat is part of the room: Esc or the Ask button leaves it there
    else if (isStudio()) window.UX.ask.go();
  });
  window.addEventListener("szugar:view", ({ detail }) => {
    const leavingChat = detail.previous.view === "chat";
    if (leavingChat && goingHome) {
      enteredFromSheet = goingHome = false;
      close();
      return;
    }
    if (isChat() || isStudio() || leavingChat) {
      whenUX(() => {
        if (!isChat() && !isStudio() && !leavingChat) return; // gone again before the page was ready
        const was = html.dataset.fitting;
        // (on a phone the message box is not focused: its keyboard would cover the mannequin)
        if (isOpen()) { if (was) lay(true); else show(true); } else window.UX.ask.go(null, { focus: !(isStudio() && phone()) });
        sheet.scrollTop = 0;
        if (leavingChat) {
          if (enteredFromSheet) window.scrollTo({ top: lastScroll, behavior: "instant" });
          enteredFromSheet = false;
        }
        // Keep the draft and the same focused input when the layout changes.
        requestAnimationFrame(() => {
          if (!isOpen()) return;
          window.SZUGAR_ASK?._panel.scrollReply(); // the latest answer stays in view
          // opened by its address: nothing takes the focus. On a phone: no keyboard over the mannequin
          if (isStudio() && (phone() || !detail.previous.view)) return;
          // back from Size or the pattern: panels.js returns the focus to the button that opened it
          if (isStudio() && ["fit", "make"].includes(detail.previous.panel)) return;
          const input = document.getElementById("ns-input");
          if (input && !input.disabled) input.focus({ preventScroll: true });
          else (isChat() ? goBack : focus).focus({ preventScroll: true });
        });
      });
    } else if (isOpen() && detail.panel) close();
    else if (isOpen() && detail.previous.view && detail.view !== detail.previous.view) {
      // The pop-up stays over the next page. The studio's chat belongs to the studio, so it closes
      // when the visitor walks out; so does the pop-up on a phone. When the agent leads, it comes along.
      if (!leading && (phone() || html.dataset.fitting === "studio")) close(); else lay(true);
    }
    leading = false;
  });
  if (isOpen()) show(true);
}
