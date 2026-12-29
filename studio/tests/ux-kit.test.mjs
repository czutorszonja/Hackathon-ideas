// The ux-kit (js/ux.js) is shared by the SZUGAR sites and must stay byte-identical, like
// standard.js. The studio's copy is the reference; every other site's copy that exists must
// match it. Its CSS block ("ux-kit" in styles.css) reads only the --ux-* tokens.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { handleFallback } from "../fallback/handler.mjs";

const ROOT = new URL("../../", import.meta.url);
const COPIES = ["studio/js/ux.js", "fabric-shop/js/ux.js"];

test("every site's ux.js is byte-identical to the studio's", () => {
  const ref = readFileSync(new URL(COPIES[0], ROOT), "utf8");
  for (const path of COPIES.slice(1)) {
    const url = new URL(path, ROOT);
    if (!existsSync(url)) continue;
    assert.equal(readFileSync(url, "utf8"), ref, `${path} differs from studio/js/ux.js`);
  }
});

test("the kit changes no page state: no App, no fetch, no storage, no agent action", () => {
  const src = readFileSync(new URL(COPIES[0], ROOT), "utf8");
  for (const word of ["App.", "fetch(", "localStorage", "sessionStorage", "indexedDB", "registerActions", "innerHTML"]) {
    assert.ok(!src.includes(word), `ux.js uses ${word}`);
  }
});

test("the studio loads the kit, and every interactive id the page had is still in index.html", () => {
  const html = readFileSync(new URL("studio/index.html", ROOT), "utf8");
  assert.ok(html.includes('<script src="js/ux.js" defer></script>'));
  for (const id of ["measure-form", "m-bust", "m-upperArm", "forget-work", "undo-forget", "fit-form", "fit-band", "fit-groups", "history", "history-list", "history-new", "look-card",
    "cloth-form", "cloth-print", "cloth-piece", "cloth-fabric-side1", "cloth-fabric-side2", "cloth-msg", "join-list", "stage", "preview-form", "p-change", "p-change-reset",
    "p-rotate", "fit-statuses", "fit-summary-live", "pattern-pick", "dl-svg", "print-tiles", "paper", "kit-list", "f-width", "f-directional", "layout-pick",
    "fabric-faces", "layout-view", "leftovers", "fabric-notes", "shop-link", "assistant", "assistant-status", "agent-app", "cloth-links", "privacy-note", "studio-scope"]) {
    assert.ok(html.includes(`id="${id}"`), `index.html lost #${id}`);
  }
  // the Studio has no bottom action bar (BUILD §1 #18); where a page keeps one, it comes after
  // <main>, so the focus order is header, main, then the bar
  if (html.includes('id="action-bar"')) assert.ok(html.indexOf('id="action-bar"') > html.indexOf("</main>"));
  assert.ok(!html.includes('id="bar-steps"') || html.includes('id="action-bar"'), "no Steps button without its bar");
  // the kit's CSS reads only its own tokens
  const css = readFileSync(new URL("studio/styles.css", ROOT), "utf8");
  const kit = css.slice(css.indexOf("ux-kit (shared"), css.indexOf("/* ux-kit end */"));
  assert.ok(kit.length > 1000);
  for (const v of kit.match(/var\(--[\w-]+/g)) assert.match(v, /var\(--(ux-[\w-]+|head-h|bar-h)$/, v);
});

// ---------------------------------------------------------------------------
// Ask (BUILD 2D, contract C10): one sheet, opened by ux.js, the runtime mounted closed once the page has loaded
// ---------------------------------------------------------------------------
const KIT_FILES = ["studio/styles.css", "fabric-shop/styles.css"];
const SHEET_START = "/* ux-kit Ask sheet";
const SHEET_END = "/* ux-kit Ask sheet end */\n";
const kitBlock = (css) => css.slice(css.indexOf("ux-kit (shared"), css.indexOf("/* ux-kit end */"));
const sheetOf = (css) => {
  const a = css.indexOf(SHEET_START);
  const b = css.indexOf(SHEET_END);
  return a >= 0 && b > a ? css.slice(a, b + SHEET_END.length) : "";
};

test("the Ask sheet rules are one block: in the partner ux-kit blocks and in the Studio's css/ask.css", () => {
  const ask = readFileSync(new URL("studio/css/ask.css", ROOT), "utf8");
  const sheet = sheetOf(ask);
  assert.ok(sheet.length > 1500, "studio/css/ask.css holds the ux-kit Ask sheet block");
  const studioKit = kitBlock(readFileSync(new URL(KIT_FILES[0], ROOT), "utf8"));
  for (const path of KIT_FILES.slice(1)) {
    const kit = kitBlock(readFileSync(new URL(path, ROOT), "utf8"));
    assert.equal(sheetOf(kit), sheet, `${path}: the Ask sheet block differs from studio/css/ask.css`);
    // with the sheet block taken out, the partner block is the Studio's ux-kit block
    const rest = kit.replace(sheet, "");
    const studioRest = studioKit.replace(sheetOf(studioKit), "");
    assert.equal(rest, studioRest, `${path}: the rest of the ux-kit block differs from the Studio's`);
  }
  // the block reads only the kit's tokens, and never sets capitals, tracking or monospace
  for (const v of sheet.match(/var\(--[\w-]+/g)) assert.match(v, /var\(--(ux-[\w-]+|head-h|bar-h)$/, v);
  assert.doesNotMatch(sheet, /text-transform:\s*uppercase|letter-spacing:\s*\.?\d*[1-9]|font-family:[^;]*monospace/);
  // the runtime's own capitals, tracking and monospace (runtime/ui.js, never edited) are overridden
  for (const sel of [".ns-agents h3", ".ns-modal-card h5", ".ns-graph h3", ".ns-log h3"]) assert.ok(sheet.includes(sel), sel);
  for (const sel of [".ns-consent-sub", ".ns-breadcrumb", ".ns-node", ".ns-tbox", ".ns-row"]) assert.ok(sheet.includes(sel), sel);
  assert.match(sheet, /text-transform: none; letter-spacing: normal;/);
  // a side panel from 1024 px, a bottom sheet of 70svh below
  assert.match(sheet, /height: 70svh;/);
  assert.match(sheet, /@media \(min-width: 1024px\) \{\s*\.ux-sheet\[data-open\] \{ inset: var\(--head-h\) 0 0 auto; width: 400px;/);
});

test("ux.js opens a [data-ux-sheet] assistant as a sheet and falls back to the scroll elsewhere", () => {
  const src = readFileSync(new URL(COPIES[0], ROOT), "utf8");
  assert.match(src, /hasAttribute\("data-ux-sheet"\)/);
  assert.match(src, /new CustomEvent\("ux:ask", \{ detail: \{ open \} \}\)/);
  assert.match(src, /e\.key !== "Escape"/);
  assert.match(src, /connectLine: "Connect an AI provider to send this\."/);
  // the scroll path for pages without the sheet is still there
  assert.match(src, /window\.scrollTo\(\{ top: y, behavior: behaviour\(\) \}\)/);
});

// --- js/ask-panel.js with stand-ins for the window and the document ---
const { AskPanel, needsKey, signInWaiting, setupHasKey, CONNECT_LINE, SIGN_IN_ITEMS, NOKEY_NOTE, NOKEY_CONNECT, NOKEY_UNKNOWN, TRY_LINES } = await import("../js/ask-panel.js");

class Events {
  constructor() { this.handlers = {}; }
  addEventListener(name, fn) { (this.handlers[name] ||= []).push(fn); }
  removeEventListener() {}
  dispatchEvent(ev) { for (const fn of this.handlers[ev.type] || []) fn(ev); return true; }
}
class FakeEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }

function stage({ setup = null, signIn = false, engine = { mockLLM: false, byokKey: "" } } = {}) {
  const win = new Events();
  win.CustomEvent = FakeEvent;
  win.sessionStorage = { getItem: (k) => (signIn && k === SIGN_IN_ITEMS[0] ? "{}" : null) };
  const opened = [];
  win.UX = { ask: { go: () => opened.push("go"), back: () => opened.push("back"), isOpen: () => opened.at(-1) === "go", connectLine: "" } };
  const doc = new Events();
  doc.readyState = "interactive";
  const sent = [];
  const input = { value: "", disabled: false, closest: () => ({ dataset: { turnActive: "false" } }) };
  const button = { disabled: false, click: () => sent.push(input.value) };
  doc.getElementById = (id) => ({ "ns-input": input, "ns-send": button }[id] || null);
  doc.querySelector = () => null;
  doc.querySelectorAll = () => [];
  let starts = 0;
  const panel = new AskPanel({ win, doc, start: async () => { starts += 1; return engine; }, readSetup: async () => setup });
  return { win, doc, panel, opened, sent, input, starts: () => starts };
}

test("ask-panel: the runtime loads on the first Ask (or once the page has loaded), once", async () => {
  const s = stage();
  s.panel.install();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(s.starts(), 0, "installing loads nothing before the page has loaded");
  assert.equal(s.win.UX.ask.connectLine, CONNECT_LINE);
  s.doc.dispatchEvent(new FakeEvent("ux:ask", { detail: { open: true } }));
  s.doc.dispatchEvent(new FakeEvent("ux:ask", { detail: { open: true } }));
  await s.panel.ready();
  assert.equal(s.starts(), 1);
  // closing does not load anything more
  s.doc.dispatchEvent(new FakeEvent("ux:ask", { detail: { open: false } }));
  assert.equal(s.starts(), 1);
});

test("ask-panel: back from a provider sign-in, the assistant loads at once and Ask opens", async () => {
  const s = stage({ signIn: true });
  s.panel.install();
  await s.panel.ready();
  assert.equal(s.starts(), 1);
  assert.deepEqual(s.opened, ["go"]);
  assert.equal(signInWaiting({ getItem: () => null }), false);
  assert.equal(signInWaiting({ getItem() { throw new Error("blocked"); } }), false);
});

test("ask-panel: a live send without a provider opens the settings; with one it sends the text", async () => {
  const none = stage();
  assert.equal(await none.panel.hasProvider(), false);
  assert.deepEqual(await none.panel.send("  "), { ok: false, reason: "empty" });
  const refused = await none.panel.send("A black linen day dress");
  assert.deepEqual(refused, { ok: false, reason: "needs-key" });
  assert.deepEqual(none.sent, [], "nothing is sent without a provider");
  assert.ok(none.opened.includes("go"), "Ask opens at its settings");

  const keyed = stage({ engine: { byokKey: "sk-test" } });
  const result = await keyed.panel.send("A black linen day dress", { open: true });
  assert.equal(result.ok, true);
  assert.deepEqual(keyed.sent, ["A black linen day dress"]);
  assert.equal(await keyed.panel.hasProvider(), true);
  const reply = await result.done;
  assert.deepEqual(reply, { text: "", error: false });

  // a turn already running: the brief is not pushed into it
  const busy = stage({ engine: { byokKey: "sk-test" } });
  busy.input.closest = () => ({ dataset: { turnActive: "true" } });
  assert.deepEqual(await busy.panel.send("Shorter"), { ok: false, reason: "busy" });
  assert.equal(needsKey({ mockLLM: true }), false);
  assert.equal(needsKey({ publisherFundedLLM: true }), false);
  assert.equal(needsKey({ byokKey: "demo" }), true);
  assert.equal(needsKey(null), true);
});

test("ask-panel: a runtime that fails to load leaves the page working and says so to callers", async () => {
  const s = stage();
  s.panel.startRuntime = async () => { throw new Error("no runtime"); };
  const quiet = console.error;
  console.error = () => {};
  try {
    assert.equal(await s.panel.ready(), null);
    assert.deepEqual(await s.panel.send("Hello"), { ok: false, reason: "failed" });
  } finally {
    console.error = quiet;
  }
});

// --- the Ask sheet in a real browser (Playwright's Chromium; skipped where it is not installed) ---
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ORIGINS = { "http://127.0.0.1:8297": path.join(REPO, "studio"), "http://127.0.0.1:8296": path.join(REPO, "fabric-shop") };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".obj": "text/plain", ".hocon": "text/plain", ".md": "text/markdown" };
let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const noBrowser = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

/**
 * The Remnant Room carries data-ux-sheet since wave 3; `?nosheet` serves its page with the
 * attribute removed, so the scroll path for pages without the sheet keeps its coverage.
 */
function withoutSheet(html) {
  return html.replace(/(<section id="assistant"[^>]*?) data-ux-sheet(="")?/, "$1");
}

async function askContext(opts) {
  const context = await browser.newContext(opts);
  const requests = [];
  await context.route(/^https?:\/\//, async (route) => {
    const url = new URL(route.request().url());
    const root = ORIGINS[url.origin];
    if (!root) { await route.abort("connectionrefused"); return; }
    requests.push(url.pathname);
    // the Studio's no-key script (llm_router.base_url /fallback/v1), as Cloudflare serves it
    if (url.pathname.startsWith("/fallback/v1/")) {
      const req = route.request();
      const res = await handleFallback(new Request(url, { method: req.method(), headers: req.headers(), body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postData() }));
      await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
      return;
    }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(root, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(root)) { await route.fulfill({ status: 404, body: "" }); return; }
    try {
      let body = await readFile(file);
      if (root.endsWith("fabric-shop") && rel === "index.html" && url.searchParams.has("nosheet")) body = withoutSheet(body.toString("utf8"));
      await route.fulfill({ body, contentType: TYPES[path.extname(file)] || "application/octet-stream" });
    } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return { context, requests };
}

/** Every element inside the open sheet: no capitals, no positive tracking, no monospace. */
async function sheetStyleFaults(page) {
  return page.evaluate(() => {
    const faults = [];
    for (const el of document.querySelectorAll("#assistant, #assistant *")) {
      const cs = getComputedStyle(el);
      const ls = parseFloat(cs.letterSpacing);
      if (cs.textTransform === "uppercase") faults.push(`${el.tagName}.${el.className} uppercase`);
      if (Number.isFinite(ls) && ls > 0.01) faults.push(`${el.tagName}.${el.className} letter-spacing ${cs.letterSpacing}`);
      if (/mono/i.test(cs.fontFamily)) faults.push(`${el.tagName}.${el.className} ${cs.fontFamily}`);
    }
    return faults;
  });
}

/**
 * Text and controls in the open sheet drawn over one another (what the sheet scrolls out of view, or
 * under its top band, does not count). Returns "a X b" lines.
 */
async function sheetOverlaps(page) {
  return page.evaluate(() => {
    const sheet = document.getElementById("assistant");
    const sr = sheet.getBoundingClientRect();
    const band = sheet.hasAttribute("data-scrolled") || sheet.hasAttribute("data-peek") ? sr.top + parseFloat(getComputedStyle(sheet, "::before").height) - parseFloat(getComputedStyle(sheet).paddingTop) : -Infinity;
    const shown = [...sheet.querySelectorAll("h2, p, li, summary, button, label, select, input, a, .ns-msg, small")].map((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || el.closest("[hidden]") || el.closest("details:not([open]) > :not(summary)")) return null;
      const box = { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (!/(auto|hidden|scroll|clip)/.test(cs.overflow + cs.overflowY)) continue;
        const ar = a.getBoundingClientRect();
        box.top = Math.max(box.top, ar.top); box.bottom = Math.min(box.bottom, ar.bottom); box.left = Math.max(box.left, ar.left); box.right = Math.min(box.right, ar.right);
      }
      if (!el.classList.contains("ux-sheet-close")) box.top = Math.max(box.top, band);
      return box.bottom - box.top > 2 && box.right - box.left > 2 ? { el, box } : null;
    }).filter(Boolean);
    const out = [];
    for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) {
      const a = shown[i]; const b = shown[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left);
      const h = Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top);
      if (w > 3 && h > 3) out.push(`${a.el.tagName} "${(a.el.textContent || "").trim().slice(0, 24)}" X ${b.el.tagName} "${(b.el.textContent || "").trim().slice(0, 24)}"`);
    }
    return out;
  });
}

for (const [label, opts] of [["desktop 1440", { viewport: { width: 1440, height: 900 } }], ["phone 390", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  test(`Ask (${label}): one sheet, the chat first, mounted closed once the page has loaded, Esc puts focus back`, { skip: noBrowser, timeout: 90000 }, async () => {
    const { context, requests } = await askContext(opts);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("http://127.0.0.1:8297/", { waitUntil: "load" });
    // the runtime mounts once the page has loaded, into the closed sheet (stage1-key.test.mjs):
    // nothing shows and focus stays where it was
    await page.waitForSelector("#ns-input", { state: "attached", timeout: 30000 });
    assert.equal(await page.locator("#assistant").isVisible(), false, "Ask starts closed");
    assert.equal(await page.evaluate(() => document.activeElement === document.body), true, "mounting moved no focus");

    // the header's Ask (or, before the creator markup, the first Ask on screen)
    const opener = page.locator("[data-ux-ask][aria-controls='assistant']:visible, [data-ux-ask]:visible").first();
    await opener.evaluate((el) => el.setAttribute("data-test-opener", ""));
    await opener.click();
    await page.waitForSelector("#assistant[data-open]");
    const box = await page.locator("#assistant").boundingBox();
    const vp = page.viewportSize();
    if (vp.width >= 1024) {
      // a pop-up card in the corner of the page (css/fitting.css)
      assert.ok(box.width >= 380 && box.width <= 440 && box.x + box.width <= vp.width && box.x > vp.width / 2 && box.y > 0 && box.y + box.height <= vp.height, `pop-up ${JSON.stringify(box)}`);
    } else {
      assert.ok(Math.abs(box.height - vp.height * 0.7) <= 2 && Math.abs(box.y + box.height - vp.height) <= 1, `bottom sheet ${JSON.stringify(box)}`);
    }
    // the chat is there at once; focus goes into the chat input
    await page.waitForSelector("#ns-input", { timeout: 30000 });
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "ns-input", null, { timeout: 10000 });
    assert.ok(requests.some((p) => p.endsWith("/runtime/ui.js")), "the runtime UI loaded");
    // the chat first: provider settings closed, the agent cards and developer items in "Connected sites" inside them
    assert.equal(await page.evaluate(() => document.querySelector("#agent-app details.ns-settings").open), false);
    const arranged = await page.evaluate(() => {
      const box = document.querySelector("#assistant .assistant-more .ask-connected, #agent-app details.ns-settings .ask-connected");
      return box && {
        summary: box.querySelector("summary").textContent,
        open: box.open,
        cards: Boolean(box.querySelector("#ns-anodes")),
        dev: Boolean(box.querySelector("#ns-devtoggle")),
        actions: Boolean(box.querySelector(".ns-action-status")),
      };
    });
    assert.deepEqual(arranged, { summary: "Connected sites", open: false, cards: true, dev: true, actions: true });
    assert.deepEqual(await sheetStyleFaults(page), []);

    // no provider: the real agents run, with this site's no-key script choosing each step
    // (fallback/script-model.mjs): from Home the sample look goes on first, then the sleeves
    assert.match(await page.textContent("#ns-in-use"), /no-key script/);
    await page.fill("#ns-input", "Add the long sleeves");
    await page.press("#ns-input", "Enter");
    await page.waitForFunction(() => /Long sleeves zipped on/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 20000 });
    assert.match(await page.textContent("#ns-msgs .ns-msg.bot:last-child"), /No AI key, so a small script on this site chose these steps/);
    assert.ok(requests.some((p) => p === "/fallback/v1/chat/completions"), "the runtime called the no-key script");
    assert.equal(await page.evaluate(() => document.querySelector("#agent-app details.ns-settings").open), false);
    assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.modules.some((m) => m.uid === "n-sleeves")), true, "the sleeves are on the figure");
    // a question about the clothes gets its answer, from the cloth on the figure
    await page.fill("#ns-input", "Is it machine washable? Tell me about the fabric.");
    await page.click("#ns-send");
    await page.waitForFunction(() => /For the outfit on the figure:[^]*Machine wash/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 20000 });
    // something that is not clothes: one line says so
    await page.fill("#ns-input", "Compose a sonnet about Saturn.");
    await page.click("#ns-send");
    await page.waitForFunction(() => /only does clothes/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 20000 });
    // any other sentence: the script says what it can do
    await page.fill("#ns-input", "The moon is upside down.");
    await page.click("#ns-send");
    await page.waitForFunction(() => /Without an AI key I can follow/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 20000 });
    assert.equal(await page.inputValue("#ns-input"), "", "the sentence moved into the chat");
    assert.deepEqual(await sheetStyleFaults(page), []);
    assert.deepEqual(await sheetOverlaps(page), [], "nothing in the sheet is drawn over anything else");
    // the suggestions stand at the start of a chat only: New chat starts over with an empty mannequin (this chat
    // and its outfit are in History), and the sample from Home brings the suggestions for a dressed one
    assert.equal(await page.locator("#agent-app .ask-try__chip:visible").count(), 0, "no suggestions while talking");
    await page.click("#ns-newchat");
    await page.waitForFunction(async () => !(await import("./js/app.js")).App.page.modules.length && document.querySelectorAll("#ns-msgs .ns-msg.user").length === 0);
    assert.equal(await page.locator("#agent-app .ask-try__chip:visible").count(), 4);
    await page.evaluate(() => { location.hash = "#home"; });
    await page.locator("text=Try the sample").first().click();
    await page.waitForFunction(async () => document.documentElement.dataset.fitting === "studio" && (await import("./js/app.js")).App.page.modules.length > 0, null, { timeout: 20000 });
    // a sample chip with no key sends at once: the wide legs go on
    await page.click(`#agent-app .ask-try__chip:text-is("${TRY_LINES[2]}")`);
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.some((m) => m.uid === "n-wide"), null, { timeout: 20000 });
    assert.deepEqual(await sheetOverlaps(page), []);

    // dressing the mannequin moved the visitor to Create, where the chat is part of the page and
    // Esc leaves it there; back on Home it is the pop-up again
    assert.equal(await page.evaluate(() => document.documentElement.dataset.fitting), "studio");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#ns-input").isVisible(), true, "the studio keeps its chat");
    await page.evaluate(() => { location.hash = "#home"; });
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "home");
    await opener.evaluate((el) => el.setAttribute("data-test-opener", "")); // (the sample is its own page load)
    if (!(await page.locator("#assistant").isVisible())) await opener.click();
    await page.waitForSelector("#assistant[data-open]");
    await page.focus("#ns-input");
    // Esc closes it and focus goes back to the opener
    await page.keyboard.press("Escape");
    await page.waitForSelector("#assistant:not([data-open])", { state: "attached" });
    assert.equal(await page.locator("#assistant").isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.hasAttribute("data-test-opener")), true);
    // the Ask button again opens, and once more closes
    await opener.click();
    await page.waitForSelector("#assistant[data-open]");
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "ns-input");
    // (the header's Ask stays on screen beside the sheet; the old phone bar's Ask did not)
    const askShown = page.locator("[data-ux-ask]:visible");
    if (await askShown.count()) await askShown.first().click();
    else await page.click("#assistant .ux-sheet-close");
    await page.waitForSelector("#assistant:not([data-open])", { state: "attached" });
    // and its own Close button
    await opener.click();
    await page.click("#assistant .ux-sheet-close");
    await page.waitForSelector("#assistant:not([data-open])", { state: "attached" });
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test("Ask on a page without the sheet (a Remnant Room copy with data-ux-sheet removed) still scrolls to the chat", { skip: noBrowser, timeout: 90000 }, async () => {
  const { context } = await askContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:8296/?nosheet", { waitUntil: "load" });
  assert.equal(await page.evaluate(() => document.querySelector("#assistant").hasAttribute("data-ux-sheet")), false);
  // under a loaded machine the shop's own start-up can still be moving focus: wait for the kit and
  // the assistant's mount, and record every focus move rather than sampling the last one
  await page.waitForFunction(() => window.UX && document.querySelector("#assistant.is-mounted, #assistant-status"));
  await page.waitForFunction(() => document.querySelector("#assistant.is-mounted") || /could not load/.test(document.querySelector("#assistant-status").textContent), null, { timeout: 45000 }).catch(() => {});
  await page.evaluate(() => {
    window.asked = [];
    window.focusedInAsk = false;
    document.addEventListener("ux:ask", (e) => window.asked.push(e.detail.open));
    document.addEventListener("focusin", (e) => { if (e.target.closest && e.target.closest("#assistant")) window.focusedInAsk = true; });
  });
  await page.locator("[data-ux-ask]:visible").first().click();
  await page.waitForFunction(() => window.focusedInAsk, null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => document.querySelector("#assistant").hasAttribute("data-open")), false);
  assert.deepEqual(await page.evaluate(() => window.asked), [true]);
  await context.close();
});

test("Ask on The Remnant Room opens its assistant as the sheet", { skip: noBrowser, timeout: 90000 }, async () => {
  const { context } = await askContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:8296/", { waitUntil: "load" });
  await page.waitForFunction(() => window.UX && document.querySelector("#assistant.is-mounted, #assistant-status"));
  await page.waitForFunction(() => document.querySelector("#assistant.is-mounted") || /could not load/.test(document.querySelector("#assistant-status").textContent), null, { timeout: 45000 }).catch(() => {});
  await page.evaluate(() => {
    window.asked = [];
    window.focusedInAsk = false;
    document.addEventListener("ux:ask", (e) => window.asked.push(e.detail.open));
    document.addEventListener("focusin", (e) => { if (e.target.closest && e.target.closest("#assistant")) window.focusedInAsk = true; });
  });
  await page.locator("[data-ux-ask]:visible").first().click();
  await page.waitForFunction(() => window.focusedInAsk, null, { timeout: 15000 });
  assert.equal(await page.evaluate(() => document.querySelector("#assistant").hasAttribute("data-open")), true);
  assert.deepEqual(await page.evaluate(() => window.asked), [true]);
  await context.close();
});

// founder's laptop, 29 December 2026: "**[The Remnant Room](https://...)**" showed its brackets and its address
for (const origin of Object.keys(ORIGINS)) {
  test(`a link inside bold or italic words in an answer is a link (${origin})`, { skip: noBrowser, timeout: 90000 }, async () => {
    const { context } = await askContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`${origin}/`, { waitUntil: "load" });
    await page.waitForFunction(() => window.UX && document.querySelector("#ns-msgs[tabindex]"), null, { timeout: 45000 });
    const shown = await page.evaluate(async () => {
      const { renderMarkdown } = await import("/runtime/cruse-render.js"), box = document.querySelector("#ns-msgs"), said = [];
      for (const text of [
        "Buy it at **[The Remnant Room](https://szugar-remnant-room.pages.dev/)**.",
        "**Look at [one](https://a.example/x) and [two](https://b.example/) today** and *[three](mailto:a@b.example)*",
        "- [**The Remnant Room**](https://szugar-remnant-room.pages.dev/) has it",
        "**[bad](javascript:alert(1))** **[<img src=x onerror=alert(1)>](https://c.example/)**",
        "**Plain bold [with brackets] (and more)** and [a plain link](https://d.example/)",
      ]) {
        const b = document.createElement("div"); b.className = "ns-msg bot"; box.append(b); renderMarkdown(b, text);
        await new Promise((r) => setTimeout(r, 30));
        said.push({ text: b.textContent, links: [...b.querySelectorAll("a")].map((a) => [a.textContent, a.href, a.target, a.rel]), bold: b.querySelectorAll("strong").length, img: b.querySelectorAll("img").length });
      }
      return said;
    });
    const to = (words, href) => [words, href, "_blank", "noopener noreferrer"], shop = to("The Remnant Room", "https://szugar-remnant-room.pages.dev/");
    assert.deepEqual(shown[0], { text: "Buy it at The Remnant Room.", links: [shop], bold: 1, img: 0 });
    assert.deepEqual(shown[1], { text: "Look at one and two today and three", links: [to("one", "https://a.example/x"), to("two", "https://b.example/"), to("three", "mailto:a@b.example")], bold: 1, img: 0 });
    assert.deepEqual(shown[2], { text: "The Remnant Room has it", links: [shop], bold: 1, img: 0 });
    // never a script address, and words are only ever words
    assert.deepEqual(shown[3].links, [to("<img src=x onerror=alert(1)>", "https://c.example/")]); assert.equal(shown[3].img, 0);
    assert.deepEqual(shown[4], { text: "Plain bold [with brackets] (and more) and a plain link", links: [to("a plain link", "https://d.example/")], bold: 1, img: 0 });
    await context.close();
  });
}
