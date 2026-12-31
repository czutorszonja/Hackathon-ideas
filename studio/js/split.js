// The studio's divider. Drag it, or press the arrow keys on it, to give the mannequin or the chat
// more room: left and right on a wide screen or a phone held sideways, up and down on an upright
// phone, where the chat is under the mannequin. A double click puts it back. The choice stays in this browser. The limits are in
// css/fitting.css (--chat, --sheet-height), so nothing here can hide either side.
const KEY = "szugar-studio-split";
/** When the mannequin and the chat stand side by side: a wide window, or a phone held sideways (css/fitting.css). */
export const BESIDE = "(min-width: 1024px), (min-width: 900px) and (max-height: 749px), (min-width: 560px) and (max-height: 500px)";
const START = { side: 40, stack: 52 }; // the chat's share of the window, in percent

export function installSplit(doc = document, win = window) {
  const bar = doc.getElementById("studio-split");
  const side = doc.getElementById("assistant");
  if (!bar || !side) return;
  const html = doc.documentElement;
  const wide = win.matchMedia(BESIDE);
  let share = { ...START };
  try { share = { ...START, ...JSON.parse(win.localStorage.getItem(KEY)) }; } catch { /* none saved */ }

  const mode = () => (wide.matches ? "side" : "stack");
  function lay() {
    html.style.setProperty("--chat-set", `${share.side}vw`);
    html.style.setProperty("--sheet-set", `${share.stack}svh`);
    bar.setAttribute("aria-orientation", wide.matches ? "vertical" : "horizontal");
    bar.setAttribute("aria-valuenow", String(Math.round(share[mode()])));
  }
  function set(percent, keep = true) {
    share[mode()] = Math.round(Math.min(80, Math.max(20, percent)) * 10) / 10;
    lay();
    if (keep) { try { win.localStorage.setItem(KEY, JSON.stringify(share)); } catch { /* no storage */ } }
  }
  // the share really drawn, once css has kept it inside its limits
  function drawn() {
    const box = bar.getBoundingClientRect();
    if (!wide.matches) return (1 - (box.top + box.height / 2) / win.innerHeight) * 100;
    // the agents' panel, when it stands to the right of the chat
    const agents = html.dataset.fitting === "studio" && html.hasAttribute("data-agents") && win.innerWidth >= 1200 ? doc.getElementById("workshop").offsetWidth : 0;
    return ((win.innerWidth - (box.left + box.width / 2) - agents) / win.innerWidth) * 100;
  }

  let from = null;
  bar.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    bar.setPointerCapture(e.pointerId);
    from = { at: wide.matches ? e.clientX : e.clientY, share: drawn() };
    html.toggleAttribute("data-splitting", true);
  });
  bar.addEventListener("pointermove", (e) => {
    if (!from) return;
    const moved = wide.matches ? (from.at - e.clientX) / win.innerWidth : (from.at - e.clientY) / win.innerHeight;
    set(from.share + moved * 100, false);
  });
  const drop = () => {
    if (!from) return;
    from = null;
    html.removeAttribute("data-splitting");
    set(drawn());
  };
  bar.addEventListener("pointerup", drop);
  bar.addEventListener("pointercancel", drop);
  bar.addEventListener("dblclick", () => set(START[mode()]));
  bar.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: 3, ArrowUp: 3, ArrowRight: -3, ArrowDown: -3 }[e.key];
    if (e.key === "Home") set(START[mode()]);
    else if (step) set(drawn() + step);
    else return;
    e.preventDefault();
    if (step) set(drawn());
  });
  wide.addEventListener?.("change", lay);
  lay();
}
