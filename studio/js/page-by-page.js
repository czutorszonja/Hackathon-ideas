// The homepage on a desktop window is a row of full pages. When a turn of the wheel or a swipe on a
// trackpad comes to rest between two of them, the window goes on to the one it was heading for.
// CSS scroll snapping was tried first: in Chromium a single notch of the wheel springs back to
// where it started, so a slow scroller could never leave the page. Nothing here blocks an event:
// the arrow keys, the scroll bar, links and find-in-page move the window as they always do.
//
// A trackpad keeps sending small wheel events after the fingers lift, and its last ones can point
// the other way. Read one at a time they made the window start for a page, stop, and start again,
// or turn back (the founder, 24 Dec 2026: "lagging and then scrolling me up and down"). So the
// heading is the sum of a whole gesture, and the window is only moved once the wheel has been
// quiet for a moment.

/** Under this many pixels past a page's edge, the window goes back to it. */
const NUDGE = 40;
/** The wheel must be quiet this long (ms) before the window is moved: a trackpad's glide is over. */
const QUIET = 180;
/** A pause this long (ms) between wheel events starts a new gesture. */
const GESTURE = 320;

/**
 * The heading of a gesture: the sign of everything the wheel has turned since it began, so a stray
 * event the other way at the end of a glide does not turn the page back.
 *
 * :param sum: what the gesture has turned so far
 * :param deltaY: this event
 * :param gap: ms since the event before
 * :return: [the new sum, its direction]
 */
export function heading(sum, deltaY, gap) {
  const next = (gap > GESTURE ? 0 : sum) + deltaY;
  return [next, Math.sign(next)];
}

/**
 * Where the window should come to rest.
 *
 * :param y: where it stopped
 * :param stops: the pages' own scroll positions, ascending; the last is the bottom of the document
 * :param dir: 1 when it was going down, -1 up
 * :return: a stop, or null when it is already on one
 */
export function restAt(y, stops, dir) {
  if (!stops.length || stops.some((s) => Math.abs(s - y) < 2)) return null;
  const after = stops.findIndex((s) => s > y);
  if (after < 1) return after === 0 ? stops[0] : stops[stops.length - 1];
  const above = stops[after - 1], below = stops[after];
  if (dir > 0) return y - above < NUDGE ? above : below;
  return below - y < NUDGE ? below : above;
}

export function pageByPage(home, { win = window } = {}) {
  const doc = win.document;
  const full = win.matchMedia("(min-width: 1000px) and (min-height: 600px)");
  const still = win.matchMedia("(prefers-reduced-motion: reduce)");
  let dir = 0, turned = 0, timer = 0, sum = 0;
  const stops = () => {
    const bar = parseFloat(win.getComputedStyle(doc.querySelector(".masthead")).height) || 0;
    const end = doc.documentElement.scrollHeight - win.innerHeight;
    const tops = [...home.children].filter((el) => el.tagName === "SECTION").map((el, i) => Math.round(el.getBoundingClientRect().top + win.scrollY - (i ? bar : 0)));
    return [...tops.filter((t) => t < end - 1), end];
  };
  const settle = () => {
    if (!dir || home.hidden || !full.matches || still.matches) return;
    // the wheel is still turning (a glide's tail moves the page by less than a pixel): wait for it
    const quiet = win.performance.now() - turned;
    if (quiet < QUIET) { clearTimeout(timer); timer = setTimeout(settle, QUIET - quiet + 10); return; }
    const to = restAt(win.scrollY, stops(), dir);
    dir = 0;
    if (to !== null) win.scrollTo({ top: to, behavior: "smooth" });
  };
  win.addEventListener("wheel", (e) => {
    if (e.ctrlKey || !e.deltaY) return; // a pinch
    const now = win.performance.now();
    [sum, dir] = heading(sum, e.deltaY, now - turned);
    turned = now;
  }, { passive: true });
  // Page Down and Space turn a page too; any other key, or a press, leaves the window where it is put
  win.addEventListener("keydown", (e) => {
    dir = { PageDown: 1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key] || 0;
    sum = 0;
    turned = win.performance.now() - QUIET; // a key is one press: nothing to wait for
  });
  win.addEventListener("pointerdown", () => { dir = 0; sum = 0; }, { passive: true });
  win.addEventListener("scroll", () => {
    clearTimeout(timer);
    // measured from when this page heard the wheel, not from when it turned: it may be busy starting up
    if (dir && win.performance.now() - turned < 1500) timer = setTimeout(settle, 150);
  }, { passive: true });
}
