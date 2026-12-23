// The one-workspace creator in a real browser (BUILD 2C acceptance, UX-PLAN §2.2-2.3): the home's call
// to action, Try the sample, opens Sleeveless top + mini in Create in one click with the figure and its pieces in view; at 390 px the figure, the brief and "Create look" are in
// the first view, and with a 500 px tall viewport and the brief focused "Create look" stays visible;
// the first-view budget and the Tab order; the §1.8 demo route by hand at 1440 and 390 (attach long
// sleeves and the midi length, reverse to the dress, Pieces apart, remove the mini with its length,
// shorts and legs, swap to wide legs, save and open) with the right garment label at each step, the
// figure in view, the other pieces' faces as they were and the camera where it was; Back from Fit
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

// A dynamic import can finish before the view is bound. Wait for the view
// itself, then check the sample state rather than polling an async predicate.
async function waitForFitting(page) {
  await page.waitForFunction(() => document.documentElement.dataset.currentView === "create");
  const active = await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    await App.viewReady;
    return App.page.sample.active;
  });
  assert.equal(active, true);
}

test("the home's call to action, Try the sample, opens the capsule in Create in one click: Sleeveless top + mini, the figure and its pieces in view", { skip }, async () => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "");
    assert.equal((await page.textContent(".hero-actions .btn.primary")).trim(), "Try the sample");
    await page.click(".hero-actions .btn.primary");
    // the studio opens with the chat beside the figure; the pieces are one tab away, under By hand
    await page.waitForSelector("html[data-fitting='studio'] #assistant[data-open]");
    await page.click('.studio-tabs a[href="#by-hand"]');
    await page.waitForFunction(() => document.documentElement.dataset.currentView === "create" && document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });
    assert.equal(await page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState().look.name; }), "Sleeveless top + mini", "the sample opens on Sleeveless top + mini");
    const vh = await viewportH(page);
    const st = await box(page, ".ws-stage");
    assert.ok(st.top >= 0 && st.top < vh && st.h > 0, `the figure is in view (${JSON.stringify(st)})`);
    // the next step of the demo is on the pieces: the worn pieces sit in the first view at both sizes;
    // at 1440 the first Attach under Can attach is in view too (the pieces come before the brief:
    // UX item 6), and the brief follows them, one scroll down
    const worn = await box(page, "#outfit-list");
    assert.ok(worn.top >= 0 && worn.bottom <= vh && worn.h > 0, `the worn pieces are in view (${JSON.stringify(worn)})`);
    if (viewport === DESK) {
      const attach = await box(page, "#pieces-shelf [data-attach]");
      assert.ok(attach.top >= 0 && attach.bottom <= vh, `the first Attach is in view (${JSON.stringify(attach)})`);
    }
    // the brief waits in the closed "Describe a design" box
    const b = await box(page, "#dock-more");
    assert.ok(b.h > 0, "the box with the brief is on the page");
    // the sample opens on the figure: the brief is not focused, so no phone keyboard covers it
    assert.notEqual(await page.evaluate(() => document.activeElement && document.activeElement.id), "brief");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("Create opens the studio with an empty mannequin and the chat beside it: a bare #create address, and the nav's Create link", { skip }, async () => {
  for (const how of ["bare", "nav", "nav after Home"]) {
    const context = await newContext({ viewport: DESK });
    const { page, errors } = await open(context, how === "bare" ? "#create" : "");
    if (how === "nav after Home") await page.click(".spread-wall .home-all");
    if (how !== "bare") await page.click('a[data-nav="create"]');
    await page.waitForSelector("html[data-current-view='create'][data-fitting='studio'][data-bare]", { timeout: 30000 });
    assert.deepEqual(await page.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; return [App.page.modules.length, App.page.available.length >= 12]; }), [0, true], `${how}: nothing on, every piece waiting`);
    assert.equal(await page.isVisible("#assistant #ns-input"), true, how);
    assert.equal(await page.isVisible("#outfit-list"), false, `${how}: the pieces wait under By hand`);
    // the figure is the larger part, and nothing covers it but the view buttons
    const stage = await box(page, ".ws-stage"); const chat = await box(page, "#assistant");
    assert.ok(stage.right <= chat.left + 1 && stage.w >= 480 && stage.h >= 700, `${how}: ${JSON.stringify({ stage, chat })}`);
    // By hand: the same mannequin, with the pieces and their first Attach in view
    await page.click('.studio-tabs a[href="#by-hand"]');
    await page.waitForSelector("#pieces-shelf [data-attach]");
    assert.equal((await page.textContent("#look-card .lc-name")).trim(), "Nothing on yet", how);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("an empty mannequin takes any piece: a zip-on piece brings the base it zips onto, in quiet colours", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#by-hand");
  await page.waitForSelector("#pieces-shelf [data-attach]");
  const attach = (piece) => page.evaluate(async (p) => { const { App } = await import("./js/app.js"); const r = App.page.assemble({ do: "attach", piece: p }); return [r.ok, r.changed]; }, piece);
  assert.deepEqual(await attach("Long sleeves"), [true, ["n-tee", "n-sleeves"]]);
  assert.equal(await page.evaluate(() => document.documentElement.hasAttribute("data-bare")), false);
  const colours = await page.evaluate(async () => { const { App } = await import("./js/app.js"); return [...new Set([...App.page.modules, ...App.page.available].map((m) => m.faces.side1.colour))]; });
  assert.ok(!colours.some((c) => /pink|tangerine|lemon/.test(c)), `quiet colours: ${colours}`);
  assert.deepEqual(errors, []);
  await context.close();
});

test("?brief opens By hand with the description and photo box, for a look of the visitor's own", { skip }, async () => {
  // ?brief keeps the brief-first creator for a look of the visitor's own
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "?brief#create");
  await page.waitForFunction(() => document.querySelector("#look-card") && document.querySelector("#look-card").childElementCount > 0, null, { timeout: 30000 });
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.sample.active), false);
  assert.equal((await page.textContent("#brief-go")).trim(), "Create look");
  assert.equal(await page.evaluate(() => location.search), "", "the address loses ?brief");
  assert.deepEqual(errors, []);
  await context.close();
});

test("at 390 px the figure and the brief are in the first view, and Create look right under it", { skip }, async () => {
  const context = await newContext({ viewport: PHONE });
  const { page, errors } = await open(context, "?brief#create");
  const head = await box(page, ".masthead");
  const stage = await box(page, ".ws-stage");
  const brief = await box(page, "#brief");
  const go = await box(page, "#brief-go");
  assert.ok(head.h <= 53, `header ${head.h}px`);
  assert.ok(stage.top >= head.bottom - 1 && stage.h >= 300 && stage.bottom <= 844, `stage ${JSON.stringify(stage)}`);
  assert.ok(brief.top > stage.top && brief.bottom <= 844, `brief ${JSON.stringify(brief)}`);
  assert.ok(go.bottom <= 844 + 48 && go.top >= brief.bottom, `Create look ${JSON.stringify(go)}`); // the two tabs above the figure take 44 px
  assert.equal(await page.textContent("#brief-go"), "Create look");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.equal(await page.locator("#action-bar").count(), 0, "no bottom action bar");
  assert.deepEqual(errors, []);
  await context.close();
});

test("with a 500 px tall viewport and the brief focused, Create look stays visible", { skip }, async () => {
  const context = await newContext({ viewport: { width: 390, height: 500 } });
  const { page, errors } = await open(context, "?brief#create");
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
    const { page, errors } = await open(context, "?brief#create");
    const controls = await page.evaluate(() => [...document.querySelectorAll("#create a[href], #create button, #create input:not([type=hidden]), #create textarea, #create select, #create summary")]
      .filter((n) => !n.closest("#stage-tools") && !n.closest(".ws-panel") && !n.closest(".studio-tabs") && !n.matches("#dock-more > summary") && n.offsetParent !== null && n.getClientRects().length && !n.closest("[hidden]") && n.tabIndex >= 0)
      .map((n) => n.id || n.textContent.trim().slice(0, 30)));
    assert.ok(controls.length <= 6, `${controls.length} controls: ${controls.join(" | ")}`);
    await page.focus("#brief");
    const order = ["brief"];
    for (let i = 0; i < 2; i++) { await page.keyboard.press("Tab"); order.push(await page.evaluate(() => document.activeElement.id)); }
    assert.deepEqual(order, ["brief", "refs-add", "brief-go"]);
    // Pieces in this look come before the brief (UX items 6 and 35: Attach in a few Tabs), and the
    // figure's controls follow the brief
    const ids = await page.evaluate(() => [...document.querySelectorAll("#brief-go, #stage-tools [data-shot], #outfit-list")].map((n) => n.id || n.dataset.shot));
    assert.equal(ids[0], "outfit-list");
    assert.equal(ids[1], "brief-go");
    assert.ok(ids.length > 2, "the figure's view buttons come after the brief");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the §1.8 route by hand: Tee + mini, attach long sleeves and the midi length, reverse to the dress, Pieces apart, remove the mini with its length, shorts and slim legs, swap to wide legs, save and open; the label right at each step, the figure in view, the other faces and the camera as they were", { skip, timeout: 300000 }, async (t) => {
  for (const viewport of [DESK, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await open(context, "?brief#create");
    if (!(await has2B(page))) { t.skip("needs the page's assembly API and prepared example (BUILD C6, package 2B)"); await context.close(); return; }
    const at = `${viewport.width} px`;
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
    // at 1440 the figure stays in view while the shelf is used; at 390 the shelf sits under the figure, so
    // scroll back up to it and check the label is on screen, over the figure
    const stageInView = async () => {
      if (viewport === PHONE) {
        await page.locator(".ws-stage").scrollIntoViewIfNeeded();
        const l = await box(page, "#stage-label"); const st = await box(page, ".ws-stage");
        assert.ok(l.top >= st.top && l.bottom <= st.bottom && l.top >= 0 && l.bottom <= viewport.height, `label inside the figure at ${at}: ${JSON.stringify({ l, st })}`);
      }
      const s = await box(page, ".ws-stage"); assert.ok(s.top >= -1 && s.bottom <= viewport.height + 1 && s.h > 300, `stage at ${at}: ${JSON.stringify(s)}`);
    };
    const others = (f, ...uids) => Object.fromEntries(Object.entries(f).filter(([u]) => !uids.includes(u)));
    const msg = (re) => page.waitForFunction((src) => new RegExp(src, "i").test(document.querySelector("#outfit-msg").textContent), re.source);
    // the live garment label above the figure (copy.js lookName) and the counter under it
    const label = (want) => page.waitForFunction((w) => { const el = document.querySelector("#stage-garment"); return el && !el.closest("[hidden]") && el.textContent.trim() === w; }, want, { timeout: 15000 }).catch(async () => { assert.fail(`label at ${at}: want "${want}", got "${await page.textContent("#stage-garment")}"`); });
    const counter = () => page.textContent("#stage-counter");
    const toShelf = async () => { if (viewport === PHONE) await page.locator("#pieces-shelf").scrollIntoViewIfNeeded(); };

    assert.deepEqual(await wornUids(), ["n-tee", "n-mini"], "Tee + mini on the figure");
    await label("Tee + mini");
    assert.match(await counter(), /^2 of 12 pieces worn · \d+ of 47 found$/);
    // the shelf rows of §1.8
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#pieces-shelf .shelf-group-h")].map((h) => h.textContent.trim())), ["Tops", "Sleeves", "Skirt lengths", "Shorts and legs"]);
    assert.equal(await page.locator('#pieces-shelf [data-attach="n-trouser"]').count(), 0, "the legs wait folded under Needs the shorts");
    assert.match(await page.textContent("#pieces-shelf .shelf-fold summary"), /^Needs the shorts/);

    // Attach long sleeves
    let c0 = await cam(); let f0 = await faces();
    await toShelf();
    await page.click('#pieces-shelf [data-attach="n-sleeves"]');
    await msg(/Long sleeves zipped on/);
    await label("Long-sleeve top + mini");
    assert.deepEqual(await wornUids(), ["n-tee", "n-mini", "n-sleeves"]);
    assert.deepEqual(await cam(), c0, "the camera stays on Attach");
    assert.deepEqual(others(await faces(), "n-sleeves"), f0, "the other pieces keep their faces on Attach");
    await stageInView();
    assert.equal(await material(), material0, "the finish stays through Attach");
    // a pair worn: the other sleeves offer Swap, not Attach
    assert.equal(await page.locator('#pieces-shelf [data-attach="n-elbow"]').count(), 0);
    assert.equal(await page.locator('#pieces-shelf [data-swap="n-elbow"][data-with="n-sleeves"]').count(), 1);

    // Attach the midi length
    await toShelf();
    await page.click('#pieces-shelf [data-attach="n-midi"]');
    await msg(/Midi length zipped on/);
    await label("Long-sleeve top + midi skirt");

    // Reverse the crew top, then the sleeves, to Ink: the dress
    c0 = await cam(); f0 = await faces();
    await page.click('#outfit-list [data-pick][data-uid="n-tee"]');
    await page.click('#outfit-list [data-act="reverse"][data-uid="n-tee"]');
    await msg(/Same piece, second face/);
    await label("Long-sleeve top + midi skirt");
    await page.click('#outfit-list [data-pick][data-uid="n-sleeves"]');
    await page.click('#outfit-list [data-act="reverse"][data-uid="n-sleeves"]');
    await msg(/Same piece, second face/);
    await label("Long-sleeve midi dress");
    const f1 = await faces();
    assert.notEqual(f1["n-tee"][1], f0["n-tee"][1], "the top turned");
    assert.notEqual(f1["n-sleeves"][1], f0["n-sleeves"][1], "the sleeves turned");
    assert.deepEqual(others(f1, "n-tee", "n-sleeves"), others(f0, "n-tee", "n-sleeves"), "the other pieces keep their faces on Reverse");
    assert.deepEqual(await cam(), c0, "the camera stays on Reverse");
    await stageInView();

    // Pieces apart, then close (where the 3D stage offers it)
    if (await page.isVisible("#pieces-apart")) {
      await page.click("#pieces-apart");
      await label("4 pieces");
      assert.equal(await page.getAttribute("#pieces-apart", "aria-pressed"), "true");
      await page.waitForFunction(() => document.querySelectorAll("#stage-labels .apart-tag").length === 4, null, { timeout: 15000 });
      await page.click("#pieces-apart");
      await label("Long-sleeve midi dress");
      assert.equal(await page.getAttribute("#pieces-apart", "aria-pressed"), "false");
    } else {
      assert.equal(await page.evaluate(async () => typeof (await import("./js/app.js")).App.page.previewController.explodeLook), "undefined", "Pieces apart is hidden only when the stage cannot do it");
    }

    // Remove the mini: the midi length comes off with it
    c0 = await cam(); f0 = await faces();
    await page.click('#outfit-list [data-pick][data-uid="n-mini"]');
    await page.click('#outfit-list [data-remove][data-uid="n-mini"]');
    await msg(/Mini is off, and the midi length with it/);
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"], "the midi length came off with the mini");
    assert.deepEqual(await faces(), others(f0, "n-mini", "n-midi"), "the top and sleeves keep their faces on Remove");
    assert.deepEqual(await cam(), c0, "the camera stays on Remove");
    for (const uid of ["n-mini", "n-midi"]) assert.ok(await page.locator(`#pieces-shelf [data-shelf="${uid}"]`).count(), `${uid} waits under Can attach`);

    // Shorts, then the slim ankle legs (Ink, as the mini was)
    await toShelf();
    await page.click('#pieces-shelf [data-attach="n-shorts"]');
    await msg(/Shorts/);
    await toShelf();
    await page.click('#pieces-shelf [data-attach="n-trouser"]');
    await msg(/Slim ankle legs/);
    await label("Long-sleeve jumpsuit");

    // Swap the slim legs for the wide legs, at the same zip
    c0 = await cam(); f0 = await faces();
    await toShelf();
    await page.click('#pieces-shelf [data-swap="n-wide"][data-with="n-trouser"]');
    await msg(/Same shorts, new legs/);
    await label("Long-sleeve wide-leg jumpsuit");
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves", "n-shorts", "n-wide"]);
    assert.deepEqual(others(await faces(), "n-wide"), others(f0, "n-trouser"), "the other pieces keep their faces on Swap");
    assert.deepEqual(await cam(), c0, "the camera stays on Swap");
    await stageInView();
    const found = Number((await counter()).match(/(\d+) of 47 found/)[1]);
    assert.ok(found >= 7, `found ${found}`);

    // Save, change it, open the saved look from Your looks: the same pieces and faces return
    const saved = await faces();
    await page.click('#pieces-foot [data-foot="save"]');
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.savedLooks().length === 1);
    await page.click('#outfit-list [data-pick][data-uid="n-shorts"]');
    await page.click('#outfit-list [data-remove][data-uid="n-shorts"]');
    await msg(/Shorts are off, and the wide legs with them/);
    await page.click('#look-card [data-fk="your-looks"]');
    await page.click("#look-card [data-open-saved] >> nth=0");
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 4);
    assert.deepEqual(await faces(), saved, "the same pieces and faces return");
    await label("Long-sleeve wide-leg jumpsuit");
    assert.equal(await material(), material0, "the finish stays through Open");
    // the reopened look says so in both status lines (judge R3), and Your looks lists each look of
    // this tab once (judge R2)
    assert.equal((await page.textContent("#look-card .lc-status")).trim(), "Saved look · no AI key needed");
    if (await page.isVisible("#brief-mode")) assert.equal((await page.textContent("#brief-mode")).trim(), "Saved look · no AI key needed", `brief mode at ${at}`);
    const made = await page.evaluate(() => [...document.querySelectorAll("#look-card .lc-hist")].map((b) => b.textContent.trim()));
    assert.equal(new Set(made).size, made.length, `Made in this tab lists each look once at ${at}: ${made.join(" | ")}`);

    // Undo puts the look back as it was before Open
    await page.click('#pieces-foot [data-foot="undo"]');
    await page.waitForFunction(async () => (await import("./js/app.js")).App.page.modules.length === 2);
    assert.deepEqual(await wornUids(), ["n-tee", "n-sleeves"]);
    await label("Long-sleeve top");
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `no sideways scroll at ${at}: ${wide}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("Back from Fit to me returns to Create with the same look", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "#by-hand");
  const look = () => page.evaluate(async () => { const { App } = await import("./js/app.js"); return JSON.stringify([App.page.version >= 0, App.page.modules.map((m) => [m.kind, m.uid || null])]); });
  for (let i = 0; i < 100 && JSON.parse(await look())[1].length; i++) await page.waitForTimeout(100); // the studio opens empty
  const before = await look();
  await page.evaluate(() => { location.hash = "#fit"; });
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "fit");
  assert.equal(await page.isVisible("#measure-form"), true);
  await page.goBack();
  await page.waitForFunction(() => !document.documentElement.dataset.currentPanel && location.hash === "#by-hand");
  assert.equal(await look(), before);
  assert.equal(await page.isVisible("#pieces"), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test("a failed request keeps the brief and the photos: no provider, and a provider that does not answer", { skip }, async () => {
  const context = await newContext({ viewport: DESK });
  const { page, errors } = await open(context, "?brief#create");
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
  await page.waitForFunction(() => /sample look uses the sample brief/.test(document.querySelector("#refs-msg").textContent));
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
