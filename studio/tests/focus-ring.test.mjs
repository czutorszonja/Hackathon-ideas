// Focus rings on both sites (polish, 18 Dec 2026): node --test studio/tests/focus-ring.test.mjs
// A heading the page focuses by script (tabindex="-1": the Studio's "History"
// panel heading, The Remnant Room basket window's "Add this fabric to your bag?") is where reading
// starts, not a control: it shows no ring and no halo, even after keyboard use (when Chromium's
// :focus-visible matches it). Keyboard focus on a control keeps a clear 2 px ring (WCAG 2.4.7).
// Real Chromium, skipped where Playwright or its Chromium is not installed.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SITES = { "http://127.0.0.1:8298": path.join(ROOT, "studio"), "http://127.0.0.1:8297": path.join(ROOT, "fabric-shop") };
const STUDIO = "http://127.0.0.1:8298/";
const SHOP = "http://127.0.0.1:8297";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };
// the basket window as the shop's action bridge opens it: its own module on a bare page of the shop
const BASKET = `<!doctype html><meta charset="utf-8"><title>bridge</title><body><script type="module">
import { BasketWindow } from "/bridge/basket-window.js";
window.answer = BasketWindow.start({ fabricId: "viscose-challis", colourId: "rust", metres: 0.5 }, { callerOrigin: "http://127.0.0.1:8080" });
window.started = true;
</script></body>`;
const PHONE = { width: 390, height: 844 };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function newContext(viewport) {
  const context = await browser.newContext({ viewport });
  await context.route(/^http:\/\/127\.0\.0\.1:829[78]\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === SHOP && url.pathname === "/__basket.html") { await route.fulfill({ contentType: "text/html", body: BASKET }); return; }
    if (url.pathname === "/runtime/action-transport.js") {
      await route.fulfill({ contentType: "text/javascript", body: "export class ActionBridgeClient { constructor() { throw new Error('no bridge in this test'); } }" });
      return;
    }
    const root = SITES[url.origin];
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(root, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(root)) { await route.fulfill({ status: 404, body: "" }); return; }
    try {
      await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" });
    } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return context;
}

/** The focused element: its id, whether :focus-visible matches, and the ring it draws. */
const focused = (page) => page.evaluate(() => {
  const el = document.activeElement;
  const cs = getComputedStyle(el);
  return {
    id: el.id, tag: el.tagName, text: (el.textContent || "").trim().slice(0, 60), tabindex: el.getAttribute("tabindex"),
    visible: el.matches(":focus-visible"),
    outline: cs.outlineStyle === "none" ? 0 : parseFloat(cs.outlineWidth) || 0, outlineStyle: cs.outlineStyle, boxShadow: cs.boxShadow,
  };
});
const noRing = (f, what) => {
  assert.equal(f.outline, 0, `${what}: no outline (${f.outlineStyle} ${f.outline}px)`);
  assert.equal(f.boxShadow, "none", `${what}: no halo (${f.boxShadow})`);
};
const clearRing = (f, what) => {
  assert.ok(f.visible, `${what} matches :focus-visible`);
  assert.notEqual(f.outlineStyle, "none", `${what}: a ring`);
  assert.ok(f.outline >= 2, `${what}: the ring is ${f.outline}px`);
};

test("the Studio: the panel heading focused by script shows no ring; Tab to a control shows a clear one", { skip, timeout: 120000 }, async () => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    const context = await newContext(viewport);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${STUDIO}#create`);
    await page.waitForFunction(() => document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount, null, { timeout: 30000 });
    // open the panel from the keyboard: the case where a script-focused heading matches :focus-visible
    await page.locator('.studio-tabs a[data-studio-tab="history"]').focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "history-h", null, { timeout: 20000 });
    await page.waitForTimeout(100);
    const h = await focused(page);
    assert.equal(h.text, "Sleeves, lengths and legs");
    assert.equal(h.tabindex, "-1");
    assert.ok(h.visible, "after keyboard use the heading matches :focus-visible (the case the rule is for)");
    noRing(h, `${viewport.width}: the panel heading`);
    await page.keyboard.press("Tab");
    const c = await focused(page);
    assert.ok(/^(A|BUTTON|INPUT|SELECT|SUMMARY|TEXTAREA)$/.test(c.tag), `Tab reaches a control: ${c.tag} ${c.text}`);
    clearRing(c, `${viewport.width}: ${c.tag} "${c.text}"`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("The Remnant Room's basket window: its question has focus without a ring; Tab to Add shows a clear one", { skip, timeout: 120000 }, async () => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    const context = await newContext(viewport);
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${SHOP}/__basket.html`);
    await page.waitForFunction(() => window.started === true && document.activeElement && document.activeElement.tagName === "H1", null, { timeout: 20000 });
    // the window's stylesheets are in
    await page.waitForFunction(() => [...document.styleSheets].filter((s) => s.href && /(base|styles)\.css$/.test(s.href)).length === 2);
    await page.keyboard.press("Shift"); // keyboard use first: the heading matches :focus-visible either way
    const h = await focused(page);
    assert.equal(h.text, "Add this fabric to your bag?");
    assert.equal(h.tabindex, "-1");
    noRing(h, `${viewport.width}: the basket window's question`);
    await page.keyboard.press("Tab");
    const c = await focused(page);
    assert.equal(c.tag, "BUTTON", `Tab reaches the window's first button: ${c.text}`);
    clearRing(c, `${viewport.width}: "${c.text}"`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});
