// On a phone the stage shrinks while the brief has the keyboard (view.js bindTyping). A press on
// "Try a sample brief" used to blur the brief on mousedown: the stage grew back, the button moved
// away before mouseup, and the click landed on the form, so nothing happened. The press must work,
// and the stage must grow back afterwards.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const ORIGIN = "http://127.0.0.1:8297";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".glb": "model/gltf-binary" };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function serve(context) {
  await context.route(/^http:\/\/(127\.0\.0\.1:8297|\[::1\]:808[0-9])\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== ORIGIN) { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO_DIR)) { await route.fulfill({ status: 404, body: "" }); return; }
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
}

test("phone: with the brief focused, Try a sample brief fills it and the stage grows back", { skip, timeout: 120000 }, async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await serve(context);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  try {
    await page.goto(`${ORIGIN}/?brief#create`); // the brief-first creator (a bare #create opens the sample)
    await page.waitForFunction(() => document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });
    await page.focus("#brief");
    await page.waitForFunction(() => document.documentElement.classList.contains("is-typing"));
    const clicked = [];
    await page.exposeFunction("__clicked", (t) => clicked.push(t));
    await page.evaluate(() => document.addEventListener("click", (e) => window.__clicked(e.target.id || e.target.tagName), true));
    await page.click("#brief-sample");
    await page.waitForFunction(() => document.querySelector("#brief").value.length > 0, null, { timeout: 10000 });
    assert.deepEqual(clicked, ["brief-sample"], "the press lands on the button");
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains("is-typing")), false, "the stage grows back");
    assert.deepEqual(errors, []);
  } finally { await context.close(); }
});
