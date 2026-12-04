// The one-workspace creator in a real browser (BUILD 2C acceptance, UX-PLAN §2.2-2.3): the home's call
// to action reaches the brief in one click; at 390 px the figure, the brief and "Create look" are in
// the first view, and with a 500 px tall viewport and the brief focused "Create look" stays visible;
// the first-view budget and the Tab order; the prepared example's route on the capsule (attach long
// sleeves, reverse, swap a length, remove the mini with its length, save and open) keeps the figure in
// view, the other pieces' faces as they were and the camera where it was; Back from Fit
// to me returns to the same look; a failed request keeps the brief; and the home loads none of the
// Studio's code (js/app.js and what it imports) before the page's load event.
// The prepared example needs the page's assembly API (BUILD C6); without it that test is skipped.
// Skipped where Playwright or its Chromium is not installed.
// Run from the repository root: node --test studio/tests/creator-browser.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const STUDIO = "http://127.0.0.1:8295/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".obj": "text/plain", ".glb": "model/gltf-binary" };
const PHONE = { width: 390, height: 844 };
const DESK = { width: 1440, height: 900 };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function newContext({ viewport = DESK } = {}) {
  const context = await browser.newContext({ viewport });
  await context.route(/^http:\/\/(127\.0\.0\.1:8295|\[::1\]:808[23])\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== "http://127.0.0.1:8295") { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO_DIR)) { await route.fulfill({ status: 404, body: "" }); return; }
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return context;
}

async function open(context, where = "#create") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${STUDIO}${where}`);
  if (where.includes("create") || where.includes("fit")) await page.waitForFunction(() => document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });
  return { page, errors };
}
async function waitStage(page) {
  for (let i = 0; i < 240; i++) {
    if (await page.evaluate(async () => !!(await import("./js/app.js")).App.page.previewController)) return;
    await page.waitForTimeout(250);
  }
  throw new Error("the 3D preview did not start");
}
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, h: r.height, w: r.width }; }, sel);
const viewportH = (page) => page.evaluate(() => (window.visualViewport ? visualViewport.height : innerHeight));
const has2B = (page) => page.evaluate(async () => { const { App } = await import("./js/app.js"); return typeof App.page.assemble === "function" && typeof App.page.loadSample === "function"; });

test("the home's call to action reaches the brief in one click", { skip }, async () => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "");
    await page.click(".hero-actions .btn.primary");
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "brief");
    const b = await box(page, "#brief");
    assert.ok(b.top >= 0 && b.bottom <= (await viewportH(page)), `the brief is in view (${JSON.stringify(b)})`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("at 390 px the figure, the brief and Create look are in the first view", { skip }, async () => {
  const context = await newContext({ viewport: PHONE });
  const { page, errors } = await open(context, "#create");
  const head = await box(page, ".masthead");
  const stage = await box(page, ".ws-stage");
  const brief = await box(page, "#brief");
  const go = await box(page, "#brief-go");
  assert.ok(head.h <= 53, `header ${head.h}px`);
  assert.ok(stage.top >= head.bottom - 1 && stage.h >= 300 && stage.bottom <= 844, `stage ${JSON.stringify(stage)}`);
  assert.ok(brief.top > stage.top && brief.bottom <= 844, `brief ${JSON.stringify(brief)}`);
  assert.ok(go.bottom <= 844 && go.top >= brief.bottom, `Create look ${JSON.stringify(go)}`);
  assert.equal(await page.textContent("#brief-go"), "Create look");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.equal(await page.locator("#action-bar").count(), 0, "no bottom action bar");
  assert.deepEqual(errors, []);
  await context.close();
});

test("with a 500 px tall viewport and the brief focused, Create look stays visible", { skip }, async () => {
  const context = await newContext({ viewport: { width: 390, height: 500 } });
  const { page, errors } = await open(context, "#create");
  await page.focus("#brief");
  await page.keyboard.type("A black linen day dress");
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("is-typing")), true, "the stage shrinks while typing");
  const stage = await box(page, ".ws-stage");
  assert.ok(stage.h <= 0.3 * 500 + 2, `stage ${stage.h}px while typing`);
  const go = await box(page, "#brief-go");
  const vh = await viewportH(page);
  assert.ok(go.top >= 0 && go.bottom <= vh, `Create look at ${go.top}-${go.bottom} of ${vh}`);
  assert.equal(await page.isVisible("#brief-go"), true);
  // leaving the brief gives the figure its height back
  await page.focus("#refs-add");
  assert.equal(await page.evaluate(() => document.documentElement.classList.contains("is-typing")), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test("before a result the workspace holds at most 6 controls besides the figure's toolbar; Tab goes brief, Add photos, Create look", { skip }, async () => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "#create");
    const controls = await page.evaluate(() => [...document.querySelectorAll("#create a[href], #create button, #create input:not([type=hidden]), #create textarea, #create select, #create summary")]
      .filter((n) => !n.closest("#stage-tools") && !n.closest(".ws-panel") && n.offsetParent !== null && n.getClientRects().length && !n.closest("[hidden]") && n.tabIndex >= 0)
      .map((n) => n.id || n.textContent.trim().slice(0, 30)));
    assert.ok(controls.length <= 6, `${controls.length} controls: ${controls.join(" | ")}`);
    await page.focus("#brief");
    const order = ["brief"];
    for (let i = 0; i < 2; i++) { await page.keyboard.press("Tab"); order.push(await page.evaluate(() => document.activeElement.id)); }
    assert.deepEqual(order, ["brief", "refs-add", "brief-go"]);
    // then the figure's controls come before Pieces in this look
    const ids = await page.evaluate(() => [...document.querySelectorAll("#brief-go, #stage-tools [data-shot], #outfit-list")].map((n) => n.id || n.dataset.shot));
    assert.equal(ids[0], "brief-go");
    assert.equal(ids[ids.length - 1], "outfit-list");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the prepared example: attach long sleeves, reverse, swap a length, remove the mini with its length, save and open, the figure in view, the other faces and the camera as they were", { skip, timeout: 240000 }, async (t) => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#create");
  if (!(await has2B(page))) { t.skip("needs the page's assembly API and prepared example (BUILD C6, package 2B)"); await context.close(); return; }
  await waitStage(page);
  await page.click("#brief-sample");
  assert.equal(await page.isVisible("#brief-mode"), true);
  await page.click("#brief-go");
  await page.waitForFunction(async () => (await import("./js/app.js")).App.page.sample.active, null, { timeout: 60000 });
  const afterCreate = await page.evaluate(async () => (await import("./js/copy.js")).SAMPLE_NOTES.afterCreate);
  await page.waitForFunction((want) => document.querySelector("#refs-msg").textContent.trim() === want, afterCreate);
  assert.match(afterCreate, /Tee \+ mini/);
  assert.equal(await page.textContent("#brief-go"), "Edit this look");
  assert.equal(await page.isVisible("#pieces"), true);
  const material = () => page.evaluate(() => { const b = document.querySelector('#finish-seg [aria-pressed="true"]'); return b ? b.dataset.material : null; });
  const material0 = await material();
  assert.ok(material0, "a finish is pressed after Create");
  const cam = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.previewController._three.camera.matrixWorld.elements.map((v) => Math.round(v * 1e4) / 1e4); });
  const faces = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); const st = App.page.getState(); return Object.fromEntries(st.assembly.pieces.map((p) => [p.uid, [p.kind, p.faceOut, JSON.stringify(st.outfit.modules[p.index].faces)]])); });
  const wornUids = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().assembly.pieces.map((p) => p.uid); });
  const stageInView = async () => { const s = await box(page, ".ws-stage"); assert.ok(s.top >= 0 && s.bottom <= 900 + 1 && s.h > 400, `stage ${JSON.stringify(s)}`); };
  const others = (f, uid) => Object.fromEntries(Object.entries(f).filter(([u]) => u !== uid));
  const msg = (re) => page.waitForFunction((src) => new RegExp(src, "i").test(document.querySelector("#outfit-msg").textContent), re.source);
  assert.deepEqual(await wornUids(), ["n-tee", "n-mini"], "Tee + mini on the figure");

  // Attach: the long sleeves under Can attach, then Attach
  let c0 = await cam(); let f0 = await faces();
  await page.click('#pieces-shelf [data-shelf="n-sleeves"]');
  await page.click("#pieces-shelf [data-attach]");
  await msg(/Long sleeves zipped on/);
  assert.deepEqual(await wornUids(), ["n-tee", "n-mini", "n-sleeves"]);
  assert.deepEqual(await cam(), c0, "the camera stays on Attach");
  assert.deepEqual(others(await faces(), "n-sleeves"), f0, "the other pieces keep their faces on Attach");
  await stageInView();
  assert.equal(await material(), material0, "the finish stays through Attach");
  assert.match(await page.textContent('#outfit-list [data-pick][data-uid="n-sleeves"]'), /^Long sleeves · .+ face$/);
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#outfit-list .pc-actions button")].map((b) => b.textContent)), ["Swap", "Reverse", "Remove"]);

  // Reverse the sleeves
  c0 = await cam(); f0 = await faces();
  const faceBefore = f0["n-sleeves"][1];
  await page.click('#outfit-list [data-act="reverse"][data-uid="n-sleeves"]');
  await msg(/second face/);
  const f1 = await faces();
  assert.notEqual(f1["n-sleeves"][1], faceBefore, "the sleeves turned");
  assert.deepEqual(others(f1, "n-sleeves"), others(f0, "n-sleeves"), "the other pieces keep their faces on Reverse");
  assert.deepEqual(await cam(), c0, "the camera stays on Reverse");
  await stageInView();

  // A length on the mini, then swapped for another at the same zip
  await page.click('#pieces-shelf [data-shelf="n-midi"]');
  await page.click("#pieces-shelf [data-attach]");
  await msg(/Midi length zipped on/);
  c0 = await cam(); f0 = await faces();
  await page.click('#outfit-list [data-act="swap"][data-uid="n-midi"]');
  await page.click('#outfit-list [data-choose="n-knee"]');
  await msg(/Knee length/);
  assert.deepEqual(await wornUids(), ["n-tee", "n-mini", "n-sleeves", "n-knee"]);
  assert.deepEqual(others(await faces(), "n-knee"), others(f0, "n-midi"), "the other pieces keep their faces on Swap");
  assert.deepEqual(await cam(), c0, "the camera stays on Swap");
  assert.ok(await page.locator('#pieces-shelf [data-shelf="n-midi"]').count(), "the midi length waits under Can attach");

  // Save the look, then remove the mini: its length comes off with it
  await page.click('#pieces-foot [data-foot="save"]');
  await page.waitForFunction(async () => (await import("./js/app.js")).App.page.savedLooks().length === 1);
  c0 = await cam(); f0 = await faces();
  await page.click('#outfit-list [data-pick][data-uid="n-mini"]');
  await page.click('#outfit-list [data-remove][data-uid="n-mini"]');
  await msg(/Mini is off/);
  assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"], "the knee length came off with the mini");
  assert.deepEqual(await faces(), others(others(f0, "n-mini"), "n-knee"), "the top and sleeves keep their faces on Remove");
  assert.deepEqual(await cam(), c0, "the camera stays on Remove");
  await stageInView();
  for (const uid of ["n-mini", "n-knee"]) assert.ok(await page.locator(`#pieces-shelf [data-shelf="${uid}"]`).count(), `${uid} waits under Can attach`);

  // Open the saved look from Your looks: the four pieces and the reversed sleeves come back
  await page.click('#look-card [data-fk="your-looks"]');
  await page.click("#look-card [data-open-saved] >> nth=0");
  await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 4);
  assert.deepEqual(await wornUids(), ["n-tee", "n-mini", "n-sleeves", "n-knee"]);
  assert.equal((await faces())["n-sleeves"][1], f1["n-sleeves"][1], "the sleeves come back reversed, as saved");
  assert.equal(await material(), material0, "the finish stays through Open");

  // the finish is the visitor's click; Undo puts the look back as it was before Open
  const other = material0 === "finished" ? "matte" : "finished";
  await page.click(`#finish-seg [data-material="${other}"]`);
  assert.equal(await page.getAttribute(`#finish-seg [data-material="${other}"]`, "aria-pressed"), "true");
  await page.click('#pieces-foot [data-foot="undo"]');
  await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 2);
  assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"]);
  assert.deepEqual(errors, []);
  await context.close();
});

test("Back from Fit to me returns to Create with the same look", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#create");
  const look = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return JSON.stringify([App.page.version >= 0, App.page.modules.map((m) => [m.kind, m.uid || null])]); });
  const before = await look();
  await page.evaluate(() => { location.hash = "#fit"; });
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  assert.equal(await page.isVisible("#measure-form"), true);
  await page.goBack();
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel && location.hash === "#create");
  assert.equal(await look(), before);
  assert.equal(await page.isVisible("#brief"), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test("a failed request keeps the brief and the photos: no provider, and a provider that does not answer", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#create");
  await page.waitForFunction(async () => !!(await import("./js/app.js")).App.view);
  const brief = "A black linen day dress with a square neck";
  // no provider connected
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.view.dock.transport = { available: async () => false, send: async () => { throw new Error("not called"); } }; });
  await page.fill("#brief", brief);
  await page.click("#brief-go");
  await page.waitForFunction(() => /Live design needs an AI provider/.test(document.querySelector("#refs-msg").textContent));
  assert.equal(await page.textContent("#refs-msg"), "Live design needs an AI provider. Your brief and photos are kept. Try the sample, or connect a provider.");
  assert.equal(await page.inputValue("#brief"), brief);
  assert.equal(await page.isVisible("#brief-connect"), true);
  // a provider that fails
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.view.dock.transport = { available: async () => true, send: async () => { throw new Error("502"); } }; });
  await page.click("#brief-go");
  await page.waitForFunction(() => /didn't answer/.test(document.querySelector("#refs-msg").textContent));
  assert.equal(await page.textContent("#refs-msg"), "The provider didn't answer. Your brief is still here. Try again.");
  assert.equal(await page.inputValue("#brief"), brief);
  // an edited sample brief says so and keeps the edit
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.view.dock.transport = { available: async () => false, send: async () => { throw new Error("not called"); } }; });
  await page.click("#brief-sample");
  await page.waitForFunction(() => document.querySelector("#brief").value.length > 40);
  await page.fill("#brief", "A black wool coat");
  await page.click("#brief-go");
  await page.waitForFunction(() => /prepared example uses the sample brief/.test(document.querySelector("#refs-msg").textContent));
  assert.equal(await page.inputValue("#brief"), "A black wool coat");
  assert.deepEqual(errors.filter((e) => !/502|not called/.test(e)), []);
  await context.close();
});

test("the home loads none of the Studio's code before the page's load event", { skip }, async () => {
  for (const viewport of [PHONE, DESK]) {
    const context = await newContext({ viewport });
    const page = await context.newPage();
    await page.goto(STUDIO, { waitUntil: "load" });
    await page.waitForTimeout(500);
    const early = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const cut = nav.loadEventStart || nav.domComplete || performance.now();
      return performance.getEntriesByType("resource").filter((e) => e.startTime < cut).map((e) => new URL(e.name).pathname);
    });
    const studio = early.filter((p) => /\/js\/(app|view|preview3d|garment-mesh|pieces-panel|design-dock|look-card)\.js$|\/js\/garments\/|three\.module\.js$/.test(p));
    assert.deepEqual(studio, [], `loaded before load: ${studio.join(", ")}`);
    assert.ok(early.some((p) => p.endsWith("/js/views.js")), "the router is part of the home");
    // and the Studio does start afterwards, once the browser is idle
    await page.waitForFunction(async () => !!(await import("./js/app.js")).App.view, null, { timeout: 30000 });
    await context.close();
  }
});
