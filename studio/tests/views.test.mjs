// The Studio's router (js/views.js, BUILD 2C step 1, UX-PLAN §1 decisions 1-2): one document, three
// views (#home, #create, #how) and three panels inside Create (#fit, #make, #compatible). Old
// addresses redirect with replaceState (#preview -> #create, #measure -> #fit, #pattern -> #make),
// ?look= lands in Create, Back from Create returns home and Back from a panel returns to the same
// look, Home's Try the sample opens the capsule sample in Create, focus goes to the view's heading, the
// panel's heading on open and its opener on close, aria-current marks the view, document.title names it.
// The resolver runs in node; the rest in Playwright's Chromium (skipped where it is not installed).
// Run from the repository root: node --test studio/tests/views.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { resolveHash, wantsCreate, TITLES } from "../js/views.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const STUDIO = "http://127.0.0.1:8296/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function newContext({ viewport = { width: 1280, height: 900 } } = {}) {
  const context = await browser.newContext({ viewport });
  await context.route(/^http:\/\/(127\.0\.0\.1:8296|\[::1\]:808[23])\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:8296") { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO_DIR)) { await route.fulfill({ status: 404, body: "" }); return; }
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return context;
}

async function open(context, where = "") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${STUDIO}${where}`);
  await page.waitForFunction(() => window.SZUGAR_VIEWS && document.documentElement.dataset.currentView);
  return { page, errors };
}
const shown = (page) => page.evaluate(() => ({
  view: document.documentElement.dataset.currentView || null,
  panel: document.documentElement.dataset.currentPanel || null,
  hash: location.hash,
  search: location.search,
  visible: [...document.querySelectorAll("main [data-view]")].filter((v) => !v.hidden).map((v) => v.dataset.view),
  panels: [...document.querySelectorAll(".ws-panel")].filter((p) => !p.hidden).map((p) => p.id),
  current: [...document.querySelectorAll(".site-nav [aria-current=page]")].map((a) => a.getAttribute("href")),
  title: document.title,
}));
const activeId = (page) => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.textContent.trim().slice(0, 40)));
const lookId = (page) => page.evaluate(async () => { const { App } = await import("./js/app.js"); const c = App.page.currentLook(); return JSON.stringify([c && c.look && c.look.id, App.page.modules.map((m) => m.kind)]); });
const waitApp = (page) => page.waitForFunction(() => document.querySelector("#outfit-list") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });

test("the resolver: views, panels, old addresses and in-page targets", () => {
  assert.deepEqual(resolveHash(""), { view: "home", panel: null, alias: null, ask: false, target: null });
  assert.deepEqual(resolveHash("#create"), { view: "create", panel: null, alias: null, ask: false, target: null });
  assert.deepEqual(resolveHash("#market"), { view: "market", panel: null, alias: null, ask: false, target: null });
  assert.deepEqual(resolveHash("#how"), { view: "how", panel: null, alias: null, ask: false, target: null });
  for (const [from, to] of [["#studio", "#create"], ["#preview", "#create"], ["#outfit", "#create"]]) assert.deepEqual(resolveHash(from), { view: "create", panel: null, alias: to, ask: false, target: null });
  assert.deepEqual(resolveHash("#measure"), { view: "create", panel: "fit", alias: "#fit", ask: false, target: null });
  for (const h of ["#pattern", "#fabric"]) assert.deepEqual(resolveHash(h), { view: "create", panel: "make", alias: "#make", ask: false, target: null });
  assert.deepEqual(resolveHash("#compatible"), { view: "create", panel: "compatible", alias: null, ask: false, target: null });
  assert.equal(resolveHash("#assistant").ask, true);
  assert.deepEqual(resolveHash("#fit-statuses", (id) => (id === "fit-statuses" ? { view: "create", panel: "fit" } : null)), { view: "create", panel: "fit", alias: null, ask: false, target: "fit-statuses" });
  assert.equal(resolveHash("#nowhere").view, "home");
  assert.equal(resolveHash("#%E0%A4%A").view, "home", "a broken escape is home, not an error");
  assert.equal(wantsCreate("?look=jumpsuit"), true);
  assert.equal(wantsCreate("?sample=capsule"), true);
  assert.equal(wantsCreate("?sample=hero"), true);
  assert.equal(wantsCreate("?brief"), true, "the brief-first creator");
  assert.equal(wantsCreate("?q=1"), false);
  assert.match(TITLES.create, /^Create a look · SZUGAR Studio$/);
});

test("#preview opens Create (the address says #create), with aria-current and the title", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context, "#preview");
  const s = await shown(page);
  assert.equal(s.view, "create");
  assert.equal(s.hash, "#create");
  assert.deepEqual(s.visible, ["create"]);
  assert.deepEqual(s.panels, []);
  assert.deepEqual(s.current, ["#create"]);
  assert.equal(s.title, "Create a look · SZUGAR Studio");
  // the old section addresses land in their panel
  await page.evaluate(() => { location.hash = "#measure"; });
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  assert.equal((await shown(page)).hash, "#fit");
  assert.deepEqual((await shown(page)).panels, ["fit"]);
  assert.deepEqual(errors, []);
  await context.close();
});

test("?look=jumpsuit#preview lands in Create with that look, and the address loses the parameter", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context, "?look=jumpsuit#preview");
  await waitApp(page);
  await page.waitForFunction(() => !location.search);
  assert.equal(await page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().look.name; }), "Waistcoat wide-leg jumpsuit");
  const s = await shown(page);
  assert.equal(s.view, "create");
  assert.equal(s.hash, "#create");
  assert.equal(s.search, "");
  assert.deepEqual(errors, []);
  await context.close();
});

test("Back from Create returns home; the home's call to action, Try the sample, opens the capsule sample in one click", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context);
  let s = await shown(page);
  assert.equal(s.view, "home");
  assert.deepEqual(s.visible, ["home"]);
  assert.equal(s.title, "SZUGAR Studio · A few pieces. Endless outfits.");
  assert.equal(await page.textContent(".hero-actions .btn.primary"), "Try the sample");
  await page.click(".hero-actions .btn.primary");
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "create");
  await waitApp(page);
  assert.equal(await page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().look.name; }), "Sleeveless top + mini", "the sample opens on Sleeveless top + mini");
  assert.equal((await shown(page)).hash, "#create");
  await page.goBack();
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "home");
  s = await shown(page);
  assert.deepEqual(s.visible, ["home"]);
  assert.deepEqual(s.current, ["#home"], "the Home link in the menu is marked on the home page");
  // How it works: focus on its heading, aria-current on its link
  await page.click('.site-nav a[href="#how"]');
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "how");
  assert.equal(await activeId(page), "how-h");
  s = await shown(page);
  assert.deepEqual(s.current, ["#how"]);
  assert.equal(s.title, "How it works · SZUGAR Studio");
  // Create from the header: the chat is ready to type in
  await page.click('.site-nav a[href="#create"]');
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "create");
  assert.equal(await activeId(page), "ns-input");
  assert.deepEqual(errors, []);
  await context.close();
});

test("a panel: focus to its heading, Back to the look returns to #by-hand with the same look, Esc closes, focus returns", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await open(context, "#by-hand");
  await waitApp(page);
  const before = await lookId(page);
  // a link that opens the panel (the context row's own link, made visible for the test)
  await page.evaluate(() => { document.querySelector("#ctx-row").hidden = false; });
  await page.focus('#ctx-row a[href="#fit"]');
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  await page.waitForFunction(() => document.activeElement && document.activeElement.id === "fit-panel-h");
  let s = await shown(page);
  assert.deepEqual(s.panels, ["fit"]);
  assert.equal(s.title, "Fit to me · SZUGAR Studio");
  assert.deepEqual(s.visible, ["create"], "the figure stays in view");
  // Back (the browser's) closes it: the same look, focus back on the link that opened it
  await page.goBack();
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel);
  s = await shown(page);
  assert.equal(s.hash, "#by-hand");
  assert.equal(s.view, "create");
  assert.equal(await lookId(page), before);
  await page.waitForFunction(() => document.activeElement && document.activeElement.getAttribute("href") === "#fit");
  // Back to the look (the panel's own button) and Esc
  await page.click('#ctx-row a[href="#make"]');
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "make");
  await page.click("#make [data-panel-back]");
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel);
  assert.equal((await shown(page)).hash, "#by-hand");
  await page.click('#ctx-row a[href="#compatible"]');
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "compatible");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel);
  assert.equal((await shown(page)).hash, "#by-hand");
  assert.equal(await lookId(page), before);
  // a panel opened directly: Back to the look goes to #create
  const direct = await open(context, "#fit");
  await direct.page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  await direct.page.click("#fit [data-panel-back]");
  await direct.page.waitForFunction(() => !document.documentElement.dataset.currentPanel);
  assert.equal((await shown(direct.page)).hash, "#create");
  assert.deepEqual(errors, []);
  assert.deepEqual(direct.errors, []);
  await context.close();
});

test("on a phone the three links fold into Menu, which Esc closes", { skip }, async () => {
  const context = await newContext({ viewport: { width: 390, height: 844 } });
  const { page, errors } = await open(context);
  assert.equal(await page.isVisible("#nav-menu"), true);
  assert.equal(await page.isVisible('.site-nav a[href="#how"]'), false);
  await page.click("#nav-menu");
  assert.equal(await page.getAttribute("#nav-menu", "aria-expanded"), "true");
  assert.equal(await page.isVisible('.site-nav a[href="#how"]'), true);
  await page.keyboard.press("Escape");
  assert.equal(await page.getAttribute("#nav-menu", "aria-expanded"), "false");
  assert.equal(await activeId(page), "nav-menu");
  await page.click("#nav-menu");
  await page.click('.site-nav a[href="#how"]');
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "how");
  assert.equal(await page.getAttribute("#nav-menu", "aria-expanded"), "false");
  const head = await page.evaluate(() => document.querySelector(".masthead").getBoundingClientRect().height);
  assert.ok(head <= 53, `header ${head}px`);
  assert.deepEqual(errors, []);
  await context.close();
});
