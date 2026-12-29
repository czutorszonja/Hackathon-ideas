// The studio (Create) in a real browser: the home's call to action, Try the sample, opens the sleeveless
// top + mini in one click with the chat beside the figure; Create opens on an empty mannequin with the
// chat; the §1.8 demo route as the assistant carries it out, at 1440 and 390 (attach long sleeves and
// the midi length, reverse to the dress, Pieces apart, remove the mini with its length, shorts and
// legs, swap to wide legs, save and open), with the right garment label at each step, the figure in
// view, the other pieces' faces as they were and the camera where it was; Back from Size returns
// to the same look; and the home loads none of the Studio's code (js/app.js and what it imports)
// before the page's load event. (The By hand side, with its brief box and piece rows, was taken out
// on 25 Dec 2026 at the founder's request: the chat does all of it.)
// Skipped where Playwright or its Chromium is not installed.
// Run from the repository root: node --test studio/tests/creator-browser.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { handleFallback } from "../fallback/handler.mjs";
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
    // the Studio's no-key script, as Cloudflare serves it: without a key the chat is ready to type in
    if (url.pathname.startsWith("/fallback/v1/")) {
      const q = route.request(), out = await handleFallback(new Request(url, { method: q.method(), headers: q.headers(), body: q.postDataBuffer() || undefined }));
      await route.fulfill({ status: out.status, headers: Object.fromEntries(out.headers), body: await out.text() });
      return;
    }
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

test("the home's call to action, Try the sample, opens the capsule in Create in one click: Sleeveless top + mini, the figure and its pieces in view", { skip }, async () => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "");
    assert.equal((await page.textContent(".hero-actions .btn.primary")).trim(), "Try the sample");
    await page.click(".hero-actions .btn.primary");
    await page.waitForSelector("html[data-fitting='studio'] #assistant[data-open]");
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "create" && document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });
    assert.equal(await page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().look.name; }), "Sleeveless top + mini", "the sample opens on Sleeveless top + mini");
    const vh = await viewportH(page);
    const st = await box(page, ".ws-stage");
    assert.ok(st.top >= 0 && st.top < vh && st.h > 0, `the figure is in view (${JSON.stringify(st)})`);
    // the chat is ready beside it (on a phone, under it), and no phone keyboard covers the figure
    await page.waitForSelector("#ns-input");
    const say = await box(page, "#ns-input");
    assert.ok(say.h > 0 && say.top >= 0 && say.bottom <= vh + 1, `the message box is in view (${JSON.stringify(say)})`);
    if (viewport === PHONE) assert.notEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), "ns-input");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("Create opens the studio with an empty mannequin and the chat beside it: a bare #create address, and the nav's Create link", { skip }, async () => {
  for (const how of ["bare", "nav", "nav after Home"]) {
    const context = await newContext({ viewport: DESK });
    const { page, errors } = await open(context, how === "bare" ? "#create" : "");
    if (how === "nav after Home") await page.click('a[data-nav="market"]');
    if (how !== "bare") await page.click('a[data-nav="create"]');
    await page.waitForSelector("html[data-current-view='create'][data-fitting='studio'][data-bare]", { timeout: 30000 });
    assert.deepEqual(await page.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; return [App.page.modules.length, App.page.available.length >= 12]; }), [0, true], `${how}: nothing on, every piece waiting`);
    await page.waitForSelector("#assistant #ns-input", { state: "visible", timeout: 10000 }); // the chat loads after the studio
    assert.equal(await page.isVisible("#assistant #ns-input"), true, how);
    // the figure is the larger part, and nothing covers it but the view buttons
    const stage = await box(page, ".ws-stage"); const chat = await box(page, "#assistant");
    assert.ok(stage.right <= chat.left + 1 && stage.w >= 480 && stage.h >= 700, `${how}: ${JSON.stringify({ stage, chat })}`);
    // two tabs: the chat and its history; nothing asks to be done by hand
    assert.deepEqual((await page.locator(".studio-tabs a").allTextContents()).map((x) => x.trim()), ["Chat", "History"], how);
    assert.doesNotMatch(await page.innerText("#create"), /by hand|attach/i, how);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("an empty mannequin takes any piece: a zip-on piece brings the base it zips onto, in quiet colours", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#create");
  await page.waitForSelector("html[data-bare]");
  const attach = (piece) => page.evaluate(async (p) => { const { App } = await import("./js/app.js"); const r = App.page.assemble({ do: "attach", piece: p }); return [r.ok, r.changed]; }, piece);
  assert.deepEqual(await attach("Long sleeves"), [true, ["n-tee", "n-sleeves"]]);
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-bare")), false);
  const colours = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return [...new Set([...App.page.modules, ...App.page.available].map((m) => m.faces.side1.colour))]; });
  assert.ok(!colours.some((c) => /pink|tangerine|lemon/.test(c)), `quiet colours: ${colours}`);
  assert.deepEqual(errors, []);
  await context.close();
});

test("older links still open the studio: #by-hand and ?brief go to the chat", { skip }, async () => {
  for (const where of ["#by-hand", "#compatible", "?brief#create"]) {
    const context = await newContext({ viewport: DESK });
    const { page, errors } = await open(context, "");
    await page.goto(`${STUDIO}${where}`);
    await page.waitForSelector("html[data-current-view='create'][data-studio='chat'] #ns-input", { timeout: 30000 });
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("at 390 px the figure and the message box share the first view, nothing scrolls sideways", { skip }, async () => {
  const context = await newContext({ viewport: PHONE });
  const { page, errors } = await open(context, "#create");
  await page.waitForSelector("html[data-fitting='studio'] #assistant[data-open] #ns-input");
  const head = await box(page, ".masthead"); const stage = await box(page, ".ws-stage"); const say = await box(page, "#ns-input");
  assert.ok(head.h <= 53, `header ${head.h}px`);
  assert.ok(stage.top >= head.bottom - 1 && stage.h >= 300, `stage ${JSON.stringify(stage)}`);
  assert.ok(say.h > 0 && say.bottom <= PHONE.height + 1, `message box ${JSON.stringify(say)}`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
  await context.close();
});

test("the §1.8 route as the assistant carries it out: Tee + mini, attach long sleeves and the midi length, reverse to the dress, Pieces apart, remove the mini with its length, shorts and slim legs, swap to wide legs, save and open; the label right at each step, the figure in view, the other faces and the camera as they were", { skip, timeout: 300000 }, async (t) => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "#create");
    const at = `${viewport.width} px`;
    await waitStage(page);
    // what the assistant's tools do (site-actions.js calls the same page.assemble)
    const act = (step) => page.evaluate(async (x) => { const { App } = await import("./js/app.js"); const r = App.page.assemble(x); return { ok: r.ok, message: r.message || r.reason || "" }; }, step);
    const said = async (step, re) => { const r = await act(step); assert.equal(r.ok, true, `${JSON.stringify(step)}: ${r.message}`); assert.match(r.message, re); };
    await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.loadSample("hero"); });
    const material = () => page.evaluate(() => { const b = document.querySelector('#finish-seg [aria-pressed="true"]'); return b ? b.dataset.material : null; });
    const material0 = await material();
    assert.ok(material0, "a finish is pressed");
    const cam = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.previewController._three.camera.matrixWorld.elements.map((v) => Math.round(v * 1e4) / 1e4); });
    const faces = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); const st = App.page.getState(); return Object.fromEntries(st.assembly.pieces.map((p) => [p.uid, [p.kind, p.faceOut, JSON.stringify(st.outfit.modules[p.index].faces)]])); });
    const wornUids = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().assembly.pieces.map((p) => p.uid); });
    const stageInView = async () => {
      const l = await box(page, "#stage-label"); const st = await box(page, ".ws-stage");
      assert.ok(l.top >= st.top && l.bottom <= st.bottom && l.top >= 0 && l.bottom <= viewport.height, `label inside the figure at ${at}: ${JSON.stringify({ l, st })}`);
      const s = await box(page, ".ws-stage"); assert.ok(s.top >= -1 && s.bottom <= viewport.height + 1 && s.h > 300, `stage at ${at}: ${JSON.stringify(s)}`);
    };
    const others = (f, ...uids) => Object.fromEntries(Object.entries(f).filter(([u]) => !uids.includes(u)));
    // the live garment label above the figure (copy.js lookName) and the counter under it
    const label = (want) => page.waitForFunction((w) => { const el = document.querySelector("#stage-garment"); return el && !el.closest("[hidden]") && el.textContent.trim() === w; }, want, { timeout: 15000 }).catch(async () => { assert.fail(`label at ${at}: want "${want}", got "${await page.textContent("#stage-garment")}"`); });
    const counter = () => page.textContent("#stage-counter");

    assert.deepEqual(await wornUids(), ["n-tee", "n-mini"], "Tee + mini on the figure");
    await label("Tee + mini");
    assert.match(await counter(), /^2 of 12 pieces worn · \d+ of 47 found$/);
    // Attach long sleeves
    let c0 = await cam(); let f0 = await faces();
    await said({ do: "attach", piece: "n-sleeves" }, /Long sleeves zipped on/i);
    await label("Long-sleeve top + mini");
    assert.deepEqual(await wornUids(), ["n-tee", "n-mini", "n-sleeves"]);
    assert.deepEqual(await cam(), c0, "the camera stays on Attach");
    assert.deepEqual(others(await faces(), "n-sleeves"), f0, "the other pieces keep their faces on Attach");
    await stageInView();
    assert.equal(await material(), material0, "the finish stays through Attach");

    // Attach the midi length
    await said({ do: "attach", piece: "n-midi" }, /Midi length zipped on/i);
    await label("Long-sleeve top + midi skirt");

    // Reverse the crew top, then the sleeves, to Ink: the dress
    c0 = await cam(); f0 = await faces();
    await said({ do: "reverse", piece: "n-tee" }, /Same piece, second face/i);
    await label("Long-sleeve top + midi skirt");
    await said({ do: "reverse", piece: "n-sleeves" }, /Same piece, second face/i);
    await label("Long-sleeve midi dress");
    const f1 = await faces();
    assert.notEqual(f1["n-tee"][1], f0["n-tee"][1], "the top turned");
    assert.notEqual(f1["n-sleeves"][1], f0["n-sleeves"][1], "the sleeves turned");
    assert.deepEqual(others(f1, "n-tee", "n-sleeves"), others(f0, "n-tee", "n-sleeves"), "the other pieces keep their faces on Reverse");
    assert.deepEqual(await cam(), c0, "the camera stays on Reverse");
    await stageInView();

    // Pieces apart, then close (where the 3D stage offers it)
    const apart = (on) => page.evaluate(() => { document.querySelector("#view-menu").open = true; }).then(() => page.click("#pieces-apart")).then(() => page.waitForFunction((v) => document.querySelector("#pieces-apart").getAttribute("aria-pressed") === v, String(on)));
    // (on a phone the View menu makes room for the chat: turning the figure is by touch)
    if (viewport === DESK) {
    await apart(true);
    await label("4 pieces");
    await page.waitForFunction(() => document.querySelectorAll("#stage-labels .apart-tag").length === 4, null, { timeout: 15000 });
    await apart(false);
    await label("Long-sleeve midi dress");
    await page.evaluate(() => { document.querySelector("#view-menu").open = false; });
    } else assert.equal(await page.isVisible("#view-menu"), false);

    // Remove the mini: the midi length comes off with it
    c0 = await cam(); f0 = await faces();
    await said({ do: "remove", piece: "n-mini" }, /Mini is off, and the midi length with it/i);
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"], "the midi length came off with the mini");
    assert.deepEqual(await faces(), others(f0, "n-mini", "n-midi"), "the top and sleeves keep their faces on Remove");
    assert.deepEqual(await cam(), c0, "the camera stays on Remove");
    assert.deepEqual(await page.evaluate(async () => { const { App } = await import("./js/app.js"); return ["n-mini", "n-midi"].map((u) => App.page.available.some((m) => m.uid === u)); }), [true, true], "both wait to be zipped on again");

    // Shorts, then the slim ankle legs (Ink, as the mini was)
    await said({ do: "attach", piece: "n-shorts" }, /Shorts/i);
    await said({ do: "attach", piece: "n-trouser" }, /Slim ankle legs/i);
    await label("Long-sleeve jumpsuit");

    // Swap the slim legs for the wide legs, at the same zip
    c0 = await cam(); f0 = await faces();
    await said({ do: "swap", piece: "n-trouser", with: "n-wide" }, /Same shorts, new legs/i);
    await label("Long-sleeve wide-leg jumpsuit");
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves", "n-shorts", "n-wide"]);
    assert.deepEqual(others(await faces(), "n-wide"), others(f0, "n-trouser"), "the other pieces keep their faces on Swap");
    assert.deepEqual(await cam(), c0, "the camera stays on Swap");
    await stageInView();
    const found = Number((await counter()).match(/(\d+) of 47 found/)[1]);
    assert.ok(found >= 7, `found ${found}`);

    // Save, change it, open it from History: the same pieces and faces return
    const saved = await faces();
    await said({ do: "save", name: "Weekend" }, /^Saved\. Open it again from History/);
    await said({ do: "remove", piece: "n-shorts" }, /Shorts are off, and the wide legs with them/i);
    await page.click('.studio-tabs a[data-studio-tab="history"]');
    await page.click("#history-names [data-open-named] >> nth=0");
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 4);
    assert.equal(await page.evaluate(() => location.hash), "#create");
    assert.deepEqual(await faces(), saved, "the same pieces and faces return");
    await label("Long-sleeve wide-leg jumpsuit");
    assert.equal(await material(), material0, "the finish stays through Open");
    assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.status().text), "Saved look · no AI key needed");

    // Undo puts the look back as it was before Open
    await said({ do: "undo" }, /./);
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 2);
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"]);
    await label("Long-sleeve top");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `no sideways scroll at ${at}: ${wide}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("Back from Size returns to Create with the same look", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#create");
  const look = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return JSON.stringify([App.page.version >= 0, App.page.modules.map((m) => [m.kind, m.uid || null])]); });
  for (let i = 0; i < 100 && JSON.parse(await look())[1].length; i++) await page.waitForTimeout(100); // the studio opens empty
  const before = await look();
  await page.evaluate(() => { location.hash = "#fit"; });
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  assert.equal(await page.isVisible("#measure-form"), true);
  await page.goBack();
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel && location.hash === "#create");
  assert.equal(await look(), before);
  assert.equal(await page.isVisible("#ns-input"), true);
  assert.deepEqual(errors, []);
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
    const studio = early.filter((p) => /\/js\/(app|view|preview3d|garment-mesh|history|look-card)\.js$|\/js\/garments\/|three\.module\.js$/.test(p));
    assert.deepEqual(studio, [], `loaded before load: ${studio.join(", ")}`);
    assert.ok(early.some((p) => p.endsWith("/js/views.js")), "the router is part of the home");
    // and the Studio does start afterwards, once the browser is idle
    await page.waitForFunction(async () => !!(await import("./js/app.js")).App.view, null, { timeout: 30000 });
    await context.close();
  }
});
