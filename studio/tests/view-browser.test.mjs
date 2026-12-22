// The page view in a real browser (Playwright's Chromium): a refused fit puts the controls
// back, focus goes somewhere sensible when the control the visitor pressed goes away, the
// Cloth control offers every Remnant Room fabric, typed figures survive a units switch and other changes,
// the pattern picker follows its piece, empty states say the outfit is empty, Start again
// can be undone, and a used scan file is kept per tab until forgotten. Nothing here pins a ready-made
// look: the default is read from config.js PRESETS[0], the chips are the presets not marked legacy,
// and tests that need the old Standard outfit put the legacy cargo set on through App.page
// (critique 14).
// Skipped where Playwright or its Chromium is not installed.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { PRESETS, SITE } from "../js/config.js";
import { FABRIC_OPTIONS } from "../js/fabric-options.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// The Studio is served from the test's own route handler, so no port is needed and none can clash.
const SITES = {
  "http://127.0.0.1:8299": path.join(ROOT, "studio"),
};
const STUDIO = "http://127.0.0.1:8299/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

// offline: origins whose requests are refused, as from a site that is down (the test may change it)
async function newContext({ viewport = { width: 1280, height: 900 }, offline = new Set() } = {}) {
  const context = await browser.newContext({ viewport });
  await context.route(/^http:\/\/127\.0\.0\.1:8299\//, async (route) => {
    const url = new URL(route.request().url());
    if (offline.has(url.origin)) { await route.abort("connectionrefused"); return; }
    const root = SITES[url.origin];
    // the action bridge to other sites is not needed here
    if (url.origin === "http://127.0.0.1:8299" && url.pathname === "/runtime/action-transport.js") {
      await route.fulfill({ contentType: "text/javascript", body: "export class ActionBridgeClient { constructor() { throw new Error('no bridge in this test'); } }" });
      return;
    }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(root, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(root)) { await route.fulfill({ status: 404, body: "" }); return; }
    try {
      await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream", headers: { "access-control-allow-origin": "*" } });
    } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return context;
}

// BUILD 2C: one workspace (#create) with three panels (#fit, #make, #compatible) by address; the
// Studio's code (js/app.js) is imported by the router once a workspace address is opened
async function openStudio(context, hash = "#by-hand") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${STUDIO}${hash}`);
  await page.waitForFunction(() => document.querySelector("#outfit-list li"));
  return { page, errors };
}
/** Open a view or panel by its address, as a link would. */
async function go(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  const name = hash.slice(1);
  await page.waitForFunction((n) => { const d = document.documentElement.dataset; return n === "by-hand" ? d.studio === "hand" && !d.currentPanel : d.currentPanel === n || (!d.currentPanel && d.currentView === n); }, name);
}
/** Pieces in this look: a row's tools (Remove, Swap…) show once that piece is picked. */
async function pickRow(page, i) {
  const pick = `#outfit-list [data-pick="${i}"]`;
  if ((await page.getAttribute(pick, "aria-pressed")) !== "true") await page.click(pick);
}
const pickCount = (page) => page.locator("#outfit-list [data-pick]").count();
async function removeRow(page, i, { keyboard = true } = {}) {
  await pickRow(page, i);
  if (keyboard) { await page.focus(`#outfit-list [data-remove="${i}"]`); await page.keyboard.press("Enter"); } else await page.click(`#outfit-list [data-remove="${i}"]`);
}

// the ready-made looks shown as chips (view.js chipPresets), and the legacy ones hidden
const CHIPS = PRESETS.filter((p) => !p.legacy).length ? PRESETS.filter((p) => !p.legacy) : PRESETS;
const LEGACY = PRESETS.filter((p) => p.legacy && CHIPS.length < PRESETS.length);
/** Put a ready-made outfit on as the assistant would (legacy ones have no chip). */
const usePreset = (page, id) => page.evaluate(async (id) => { const { App } = await import("./js/app.js"); return App.page.usePreset(id).ok; }, id);
/** A visible chip that is not the outfit in use. */
const otherChip = (page) => page.locator("#presets [data-preset][aria-pressed=false]").first();
const active = (page) => page.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.dataset.fk || document.activeElement.tagName));
const appState = (page) => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.getState(); });
const scanKeys = (page) => page.evaluate(() => new Promise((resolve) => {
  const req = indexedDB.open("szugar-studio", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("scan");
  req.onsuccess = () => { const db = req.result; const q = db.transaction("scan").objectStore("scan").getAllKeys(); q.onsuccess = () => { resolve(q.result); db.close(); }; };
  req.onerror = () => resolve(null);
}));

test("a refused fit puts the controls back on the fit in force and says why", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await openStudio(context, "#fit");
  await page.click(".more-measures summary");
  for (const [id, v] of [["#m-upperArm", "46"], ["#m-bust", "100"], ["#m-waist", "80"], ["#m-hip", "108"]]) await page.fill(id, v);
  await page.click("#measure-form button[type=submit]");
  await page.click("input[name=fitMode][value=measure] + span");
  assert.equal(await page.isChecked("input[name=fitMode][value=band]"), true);
  assert.equal(await page.isChecked("input[name=fitMode][value=measure]"), false);
  assert.equal(await page.isDisabled("#fit-band"), false);
  assert.match(await page.textContent("#fit-msg"), /sleeve join .* Nothing changed: your fit band is C\.$/);
  assert.equal((await appState(page)).fit.mode, "band");
  // the headline is not a live region (the form's message says the fit once)
  assert.equal(await page.getAttribute("#fit-headline", "aria-live"), null);
  await page.selectOption("#fit-band", "D");
  assert.equal(await page.textContent("#fit-msg"), "Your fit band is D.");
  // a refusal goes once the measurements change, so its figures never go stale
  await page.selectOption("#fit-band", "auto");
  await page.click("input[name=fitMode][value=measure] + span");
  assert.match(await page.textContent("#fit-msg"), /upper arm \(46 cm\)/);
  await page.fill("#m-upperArm", "30");
  await page.click("#measure-form button[type=submit]");
  assert.equal(await page.textContent("#fit-msg"), "");
  assert.deepEqual(errors, []);
  await context.close();
});

test("every form message is readable on its own background, neutral, ok or bad (WCAG AA 4.5:1)", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context);
  const low = await page.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) || []).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const bg = (n) => { for (; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0.9) return c.slice(0, 3); } return [255, 255, 255]; };
    const out = [];
    for (const m of document.querySelectorAll(".form-msg")) {
      const was = m.className;
      for (const kind of ["", "ok", "bad"]) {
        m.className = `form-msg${kind ? ` ${kind}` : ""}`;
        const a = lum(rgb(getComputedStyle(m).color)), b = lum(bg(m));
        const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        if (ratio < 4.5) out.push(`${m.id || m.parentElement.id} ${kind || "neutral"}: ${ratio.toFixed(2)}`);
      }
      m.className = was;
    }
    return out;
  });
  assert.deepEqual(low, []);
  await context.close();
});

test("removing pieces keeps focus: the next piece in the list, then the brief", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context);
  assert.equal(await usePreset(page, "cargo-set"), true); // four pieces
  const uid = (i) => page.getAttribute(`#outfit-list [data-pick="${i}"]`, "data-uid");
  // focus on the piece now at that place in the list, or the one before it when the last went
  const focusAt = async (i) => { const n = await pickCount(page); assert.ok(n > 0); assert.equal(await active(page), `pick-${await uid(Math.min(i, n - 1))}`); };
  // Pieces in this look (BUILD 2C): a piece is picked, then removed
  const n0 = await pickCount(page);
  await removeRow(page, n0 - 1); // the last piece
  await focusAt(n0 - 1);
  // the first piece (with the assembly rules, pieces joined to it go too and wait under Can attach)
  await removeRow(page, 0);
  if (await pickCount(page)) await focusAt(0);
  while (await pickCount(page)) await removeRow(page, 0);
  // nothing left to pick: the brief, where the next look starts
  assert.equal(await active(page), "brief");
  assert.match(await page.textContent("#outfit-msg"), /No pieces yet\. Describe a look or try a sample brief\.$/);
  // empty states say the outfit is empty
  assert.equal(await page.textContent("#pattern-empty"), "No pieces yet, so there is no pattern. Describe a look or try a sample brief.");
  assert.equal(await page.textContent("#kit-list"), "Nothing to make yet: your outfit is empty.");
  await context.close();
});

test("typed figures survive a units switch and other changes, and save exactly", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context, "#fit");
  await page.fill("#m-bust", "101");
  await page.check("input[name=units][value=in]", { force: true });
  assert.equal(await page.inputValue("#m-bust"), "39.8");
  // the starter body's 65 cm waist (the display figure) in inches
  assert.equal(await page.inputValue("#m-waist"), "25.6");
  await page.check("input[name=units][value=cm]", { force: true });
  assert.equal(await page.inputValue("#m-bust"), "101");
  assert.equal(await page.inputValue("#m-waist"), "65");
  // a change elsewhere on the page leaves a typed, unsaved figure alone
  await page.fill("#m-hip", "103");
  await go(page, "#compatible");
  await otherChip(page).click();
  await go(page, "#fit");
  assert.equal(await page.inputValue("#m-hip"), "103");
  await page.check("input[name=units][value=in]", { force: true });
  await page.click("#measure-form button[type=submit]");
  const m = (await appState(page)).measurements;
  assert.equal(m.bust, 101);
  assert.equal(m.hip, 103);
  assert.equal(m.waist, 65);
  await context.close();
});

test("a box the visitor is only in follows a change; a saved figure shows as saved", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context, "#fit");
  await page.focus("#m-waist");
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setMeasurements({ waist: 84 }); });
  assert.equal(await page.inputValue("#m-waist"), "84");
  await page.click("#measure-form button[type=submit]");
  assert.equal((await appState(page)).measurements.waist, 84);
  // a figure being typed stays while the assistant changes another
  await page.fill("#m-hip", "101");
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setMeasurements({ bust: 95 }); });
  assert.equal(await page.inputValue("#m-hip"), "101");
  assert.equal(await page.inputValue("#m-bust"), "95");
  // 93.37 saves as 93.4, and the box says so
  await page.fill("#m-bust", "93.37");
  await page.press("#m-bust", "Enter");
  assert.equal((await appState(page)).measurements.bust, 93.4);
  assert.equal(await page.inputValue("#m-bust"), "93.4");
  await context.close();
});

test("the pattern picker follows its piece when another is removed", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context);
  assert.equal(await usePreset(page, "cargo-set"), true);
  await go(page, "#make");
  await page.selectOption("#pattern-pick", "3");
  await go(page, "#by-hand");
  await removeRow(page, 1, { keyboard: false }); // the sleeves: nothing is joined to them
  await go(page, "#make");
  assert.equal(await page.inputValue("#pattern-pick"), "2");
  assert.match(await page.textContent("#pattern-summary"), /^Trouser legs \(ankle, balloon\)/);
  await go(page, "#by-hand");
  await removeRow(page, 2, { keyboard: false }); // the picked piece itself
  assert.equal(await page.inputValue("#pattern-pick"), "all");
  await context.close();
});

test("Start again clears the work and Undo brings it back, until something else changes", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context);
  const opening = (await appState(page)).outfit.modules.map((x) => x.kind);
  await go(page, "#fit");
  await page.fill("#m-bust", "104");
  await page.click("#measure-form button[type=submit]");
  await go(page, "#compatible");
  const chip = otherChip(page);
  const chosen = await chip.getAttribute("data-preset");
  await chip.click();
  await go(page, "#fit");
  const chosenKinds = (await appState(page)).outfit.modules.map((x) => x.kind);
  assert.ok(chosen);
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ bodyChangeCm: 6 }); });
  await page.waitForFunction(() => document.querySelector("#fit-summary-live").textContent);
  const summary = await page.textContent("#fit-summary-live");
  await page.click("#forget-work");
  await page.waitForFunction(() => !document.querySelector("#undo-forget").hidden);
  // Start again is said by its own message, not also by the slider's summary
  await page.waitForTimeout(900);
  assert.equal(await page.textContent("#fit-summary-live"), summary);
  let st = await appState(page);
  assert.equal(st.measurements.bust, 87); // the starter body (the display figure)
  assert.deepEqual(st.outfit.modules.map((x) => x.kind), opening, "back to the opening look (PRESETS[0])");
  assert.equal(await page.inputValue("#m-bust"), "87");
  assert.match(await page.textContent("#measure-msg"), /^Started again/);
  await page.click("#undo-forget");
  await page.waitForFunction(() => document.querySelector("#undo-forget").hidden);
  st = await appState(page);
  assert.equal(st.measurements.bust, 104);
  assert.deepEqual(st.outfit.modules.map((x) => x.kind), chosenKinds);
  assert.equal(await active(page), "forget-work");
  await page.click("#forget-work");
  await page.waitForFunction(() => !document.querySelector("#undo-forget").hidden);
  await go(page, "#compatible");
  await otherChip(page).click();
  assert.equal(await page.isHidden("#undo-forget"), true);
  await context.close();
});

test("a used scan is kept per tab: a second tab keeps it, Forget my scan deletes it, a closed tab's goes on the next visit", { skip, timeout: 120000 }, async () => {
  const context = await newContext();
  const { page, errors } = await openStudio(context, "#fit");
  await page.click("#tab-scan");
  await page.click("#scan-sample");
  await page.waitForFunction(() => !document.querySelector("#scan-result").hidden, null, { timeout: 60000 });
  await page.click("#scan-use");
  await page.waitForFunction(async () => {
    const keys = await new Promise((r) => { const q = indexedDB.open("szugar-studio", 1); q.onsuccess = () => { const g = q.result.transaction("scan").objectStore("scan").getAllKeys(); g.onsuccess = () => { r(g.result); q.result.close(); }; }; });
    return keys.length === 1;
  });
  const [mine] = await scanKeys(page);
  assert.match(String(mine), /^tab:/);
  // a second tab of the studio leaves the first tab's scan alone
  const second = await openStudio(context);
  await second.page.waitForTimeout(500);
  assert.deepEqual(await scanKeys(page), [mine]);
  await second.page.close();
  // Forget my scan
  await page.click("#scan-forget");
  await page.waitForFunction(() => document.querySelector("#scan-msg").textContent.startsWith("Your scan is forgotten"));
  assert.deepEqual(await scanKeys(page), []);
  assert.equal((await appState(page)).scan.status, "none");
  assert.equal(await active(page), "scan-file");
  // use it again, close the tab: the next visit deletes it
  await page.click("#scan-sample");
  await page.waitForFunction(() => !document.querySelector("#scan-result").hidden, null, { timeout: 60000 });
  await page.click("#scan-use");
  await page.waitForTimeout(500);
  assert.equal((await scanKeys(page)).length, 1);
  await page.close();
  const third = await openStudio(context);
  await third.page.waitForTimeout(500);
  assert.deepEqual(await scanKeys(third.page), []);
  assert.deepEqual(errors, []);
  await context.close();
});

test("the privacy note says how long a used scan file is kept", async () => {
  const html = await readFile(path.join(ROOT, "studio/index.html"), "utf8");
  const note = /<p class="privacy-note" id="privacy-note">([^<]*)<\/p>/.exec(html)[1];
  assert.match(note, /kept in this browser tab only, until you close it\. A scan file you use stays on this device until you press Forget my scan or Start again/);
  assert.match(html, /id="scan-forget">Forget my scan</);
  assert.doesNotMatch(html, /id="fabric-live"/, "the fabric totals are said once, in the fabric form's message");
});

test("a piece that needs a base the outfit lacks is named in the 3D panel, not left out", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context);
  await page.evaluate(async () => {
    const { App } = await import("./js/app.js"); const P = App.page;
    for (const m of P.getState().outfit.modules.slice()) P.removeModule(0);
    P.addModule({ kind: "shorts-base" }); P.addModule({ kind: "skirt-length", options: { length: "maxi", shape: "straight" } });
  });
  await page.waitForFunction(() => /Not worn/.test(document.querySelector("#fit-statuses").textContent));
  assert.match(await page.textContent("#fit-statuses"), /Not worn: skirt length \(maxi, straight\), which needs a skirt base\./);
  assert.match(await page.getAttribute("#stage", "aria-label"), /Not worn: skirt length \(maxi, straight\), which needs a skirt base\./);
  await context.close();
});

const PHONE = { width: 390, height: 844 };

test("a refused scan file leaves the drop zone, and Forget my scan stays in reach of the scan in use", { skip }, async () => {
  for (const viewport of [undefined, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await openStudio(context, "#fit");
    await page.click("#tab-scan");
    // a scan measured and used earlier (its figures are what matter here, not its shape)
    await page.evaluate(async () => {
      const { App } = await import("./js/app.js");
      App.page.holdScanResult({ ok: true, confidence: "good", notes: [], warnings: [], measurements: { bust: 96, waist: 76, hip: 102, hipDepth: 20, height: 168, waistHeight: 104, hipHeight: 84 } });
      App.page.useScanMeasurements();
    });
    await page.setInputFiles("#scan-file", { name: "holiday-photo.txt", mimeType: "text/plain", buffer: Buffer.from("not a scan") });
    assert.equal(await page.textContent("#scan-drop .drop-title"), "holiday-photo.txt");
    await page.click("#scan-form button[type=submit]");
    await page.waitForFunction(() => document.querySelector("#scan-msg").className.includes("bad"));
    assert.match(await page.textContent("#scan-msg"), /^holiday-photo\.txt: We can’t read \.txt file\..* Your earlier scan is still below, as it was\.$/);
    assert.equal(await page.textContent("#scan-drop .drop-title"), "Choose your scan file");
    assert.equal(await page.evaluate(() => document.querySelector("#scan-file").files.length), 0);
    assert.equal(await page.isVisible("#scan-forget"), true);
    await page.click("#scan-forget");
    await page.waitForFunction(() => document.querySelector("#scan-msg").textContent.startsWith("Your scan is forgotten"));
    assert.equal((await appState(page)).scan.status, "none");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the scan says 'Looks good.' only when no figure is marked to check", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context, "#fit");
  await page.click("#tab-scan");
  const hold = (figureConfidence) => page.evaluate(async (fc) => {
    const { App } = await import("./js/app.js");
    App.page.holdScanResult({ ok: true, confidence: "good", figureConfidence: fc, notes: [], warnings: [], measurements: { bust: 92, waist: 74, hip: 100, hipDepth: 20, height: 166, thigh: 58, bodyRise: 27, waistHeight: 104, hipHeight: 84 } });
  }, figureConfidence);
  await hold({ bust: "good", thigh: "check", bodyRise: "check" });
  assert.equal(await page.textContent("#scan-confidence"), "The main figures look good. Check the ones marked “check”: thigh and body rise.");
  assert.equal(await page.getAttribute("#scan-confidence", "class"), "confidence check");
  assert.equal(await page.locator("#scan-figures .fig-flag").count(), 2);
  await hold({ bust: "good", thigh: "good" });
  assert.equal(await page.textContent("#scan-confidence"), "Looks good.");
  await context.close();
});

test("typed figures in boxes the visitor has left survive a change to other measurements", { skip }, async () => {
  const context = await newContext();
  const { page } = await openStudio(context, "#fit");
  await page.fill("#m-hip", "103");
  await page.fill("#m-bust", "99");
  await page.focus("#m-height"); // in neither typed box
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setMeasurements({ waist: 75 }); });
  assert.equal(await page.inputValue("#m-waist"), "75");
  assert.equal(await page.inputValue("#m-hip"), "103");
  assert.equal(await page.inputValue("#m-bust"), "99");
  // a typed box whose own measurement the assistant changed shows the new figure
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setMeasurements({ hip: 104 }); });
  assert.equal(await page.inputValue("#m-hip"), "104");
  assert.equal(await page.inputValue("#m-bust"), "99");
  await page.click("#measure-form button[type=submit]");
  const m = (await appState(page)).measurements;
  assert.deepEqual([m.bust, m.waist, m.hip], [99, 75, 104]);
  await context.close();
});

test("beyond band F: the fit card never says set-aside pieces are drafted, and auto after band F sets them aside", { skip }, async () => {
  for (const viewport of [undefined, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await openStudio(context, "#fit");
    assert.equal(await usePreset(page, "cargo-set"), true);
    for (const [id, v] of [["#m-bust", "140"], ["#m-waist", "122"], ["#m-hip", "150"], ["#m-hipDepth", "22"], ["#m-height", "170"]]) await page.fill(id, v);
    await page.click("#measure-form button[type=submit]");
    assert.match(await page.textContent("#fit-headline"), /nothing in your outfit can be drafted for these measurements yet/);
    assert.doesNotMatch(await page.textContent("#fit-groups"), /drafted made to measure|lets out or takes in/);
    assert.equal(await page.locator("#fit-groups .fit-group").count(), 2);
    await page.selectOption("#fit-band", "F");
    assert.equal((await appState(page)).outfit.modules.length, 4);
    await page.selectOption("#fit-band", "auto");
    const st = await appState(page);
    assert.equal(st.fit.chosenBand, null);
    assert.equal(st.outfit.setAside.length, 4);
    assert.match(await page.textContent("#fit-msg"), /^Your fit follows your measurements again\. .* The studio can't draft a one-off piece yet\.$/);
    assert.equal(await page.getAttribute("#fit-msg", "class"), "form-msg bad");
    assert.equal(await page.inputValue("#fit-band"), "auto");
    assert.match(await page.textContent("#join-list"), /Set aside: Bodice \(high neck\)\. It can't be drafted for you yet, and goes back in by itself once it can\./);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("on a phone, nothing the assistant changes stays out of sight, and Ask is one tap from anywhere", { skip, timeout: 120000 }, async () => {
  const context = await newContext({ viewport: PHONE });
  // the homepage: one primary action on the first screen, fully in view under a short masthead
  const home = await context.newPage();
  await home.goto(STUDIO);
  await home.waitForFunction(() => document.documentElement.dataset.currentView === "home");
  const first = await home.evaluate(() => {
    const cta = document.querySelector(".hero-actions .btn.primary").getBoundingClientRect();
    const filled = [...document.querySelectorAll(".btn.primary")].filter((b) => { const r = b.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0; });
    return { bottom: cta.bottom, filled: filled.length, head: document.querySelector(".masthead").getBoundingClientRect().height };
  });
  assert.ok(first.bottom <= 760, `Start is at ${first.bottom}`);
  assert.equal(first.filled, 1);
  assert.ok(first.head <= 64, `masthead ${first.head}px`);
  await home.close();
  const { page, errors } = await openStudio(context, "#fit");
  // an optional measurement set by the assistant opens "More measurements"
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setMeasurements({ thigh: 57 }); });
  assert.equal(await page.evaluate(() => document.querySelector(".more-measures").open), true);
  // a link to something inside a closed disclosure opens it
  await page.evaluate(() => { const d = document.querySelector("#fit-statuses").closest("details"); if (d) d.open = false; const a = document.createElement("a"); a.href = "#fit-statuses"; a.id = "probe-link"; a.textContent = "x"; document.querySelector("#fit").append(a); });
  await page.click("#probe-link");
  assert.equal(await page.evaluate(() => { const d = document.querySelector("#fit-statuses").closest("details"); return !d || d.open; }), true);
  // the last piece removed: Pieces in this look gives focus to the brief, where a new look starts
  await go(page, "#by-hand");
  assert.equal(await usePreset(page, "cargo-set"), true);
  while (await pickCount(page)) await removeRow(page, 0);
  assert.equal(await active(page), "brief");
  // the stage's buttons and the assistant's set_preview move together
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ motion: "still" }); });
  assert.equal(await page.textContent("#sc-motion"), "Play motion");
  assert.equal(await page.getAttribute("#sc-motion", "aria-pressed"), "true");
  // Ask: one tap from the header, wherever the visitor is
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);
  const ask = await page.evaluate(() => { const r = document.querySelector("#ask-open").getBoundingClientRect(); return { top: r.top, bottom: r.bottom, w: r.width }; });
  assert.ok(ask.w > 0 && ask.top >= 0 && ask.bottom <= 64, JSON.stringify(ask));
  assert.equal(await page.getAttribute("#ask-open", "aria-controls"), "assistant");
  assert.deepEqual(errors, []);
  await context.close();
});

test("a phone screen stays calm: presets say which is in use, Edit follows its piece", { skip, timeout: 60000 }, async () => {
  const context = await newContext({ viewport: PHONE });
  const { page, errors } = await openStudio(context, "#compatible");
  // the ready-made look in use is marked: the default is PRESETS[0], read from config; short
  // labels (a look's name) carry the full label in their accessible name; legacy outfits have no chip
  const first = PRESETS[0];
  const def = `#presets [data-preset="${first.id}"]`;
  assert.equal(await page.getAttribute(def, "aria-pressed"), "true");
  // a look's name in sentence case ("Tee + mini" stays; an all-caps name would not; 4B copy sweep)
  const sentence = (n) => (n === n.toUpperCase() ? n.charAt(0) + n.slice(1).toLowerCase() : n);
  assert.equal(await page.textContent(def), first.name ? sentence(first.name) : first.label);
  if (first.name && first.label && first.label.toLowerCase() !== first.name.toLowerCase()) assert.equal(await page.getAttribute(def, "aria-label"), `${sentence(first.name)}: ${first.label.toLowerCase()}`);
  assert.equal(await page.locator("#presets [data-preset]").count(), CHIPS.length);
  for (const p of LEGACY) assert.equal(await page.locator(`#presets [data-preset="${p.id}"]`).count(), 0, `${p.id} is legacy: no chip`);
  const second = CHIPS[1];
  await page.click(`#presets [data-preset="${second.id}"]`);
  assert.equal(await page.getAttribute(`#presets [data-preset="${second.id}"]`, "aria-pressed"), "true");
  assert.equal(await page.getAttribute(def, "aria-pressed"), "false");
  assert.match(await page.textContent("#outfit-msg"), /^Outfit changed to: .+\.$/);
  // a legacy outfit put on by the assistant presses no chip
  if (LEGACY.length) { await usePreset(page, LEGACY[0].id); assert.equal(await page.locator("#presets [aria-pressed=true]").count(), 0); }
  // the picked piece (its tools open) stays picked when the assistant takes out a row above it
  assert.equal(await usePreset(page, "cargo-set"), true); // four pieces; a look other than the opening one shows Pieces in this look
  await go(page, "#by-hand");
  await page.waitForFunction(() => document.querySelectorAll("#outfit-list [data-pick]").length > 2);
  await page.click('#outfit-list [data-pick="2"]');
  const name = await page.evaluate(() => document.querySelectorAll("#outfit-list .module-name")[2].textContent);
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.removeModule(0); });
  const open = await page.evaluate(() => [...document.querySelectorAll("#outfit-list > li")].filter((li) => { const t = li.querySelector(".module-edit"); return t && !t.hidden; }).map((li) => li.querySelector(".module-name").textContent));
  assert.deepEqual(open, [name]);
  // a movement change by the assistant shows in the View menu
  await page.evaluate(async () => { const { App } = await import("./js/app.js"); App.page.setPreview({ autoRotate: true }); });
  assert.equal(await page.isChecked("#p-rotate"), true);
  assert.deepEqual(errors, []);
  await context.close();
});

test("Matte shows one grey, so reversing a piece turns the stage to Finished and says why (C4B)", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await openStudio(context, "?sample=capsule#by-hand");
  const r = await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    App.view.setMaterial("matte");
    const before = App.view.material;
    const res = App.page.assemble({ do: "reverse", piece: App.page.modules[0].uid });
    await new Promise((done) => setTimeout(done, 200));
    return {
      before, ok: res.ok, after: App.view.material,
      caption: document.getElementById("stage-caption").textContent,
      finished: document.querySelector("#finish-seg [data-material=finished]").getAttribute("aria-pressed"),
    };
  });
  assert.equal(r.before, "matte");
  assert.equal(r.ok, true);
  assert.equal(r.after, "finished", "the second face is visible");
  assert.equal(r.finished, "true", "the Finish control says so");
  assert.match(r.caption, /^Colour view: Clay shows every piece in one grey/);
  // a reverse with Finished already on changes nothing about the view
  const again = await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    App.page.assemble({ do: "reverse", piece: App.page.modules[0].uid });
    return App.view.material;
  });
  assert.equal(again, "finished");
  assert.deepEqual(errors, []);
  await context.close();
});

test("an opened collection look says so until it is changed (C4B)", { skip }, async () => {
  const context = await newContext();
  const { page, errors } = await openStudio(context, "#by-hand");
  const r = await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    const ok = (await App.page.usePreset("evening")).ok;
    const opened = App.page.status().mode;
    App.page.assemble({ do: "reverse", piece: App.page.modules[0].uid });
    return { ok, opened, edited: App.page.status().mode };
  });
  assert.equal(r.ok, true);
  assert.equal(r.opened, "Collection look");
  assert.equal(r.edited, "Sample look", "a changed look is no longer the collection's");
  assert.deepEqual(errors, []);
  await context.close();
});

// ---------- retirement of the partner sites (P1, §11) ----------
const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("the Sleeves, lengths and legs panel: its heading, no collective section, one cloth link", { skip }, async () => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await openStudio(context, "#compatible");
    assert.equal((await page.textContent("#compatible-panel-h")).trim(), "Sleeves, lengths and legs");
    assert.equal(await page.title(), "Sleeves, lengths and legs · SZUGAR Studio");
    assert.equal(await page.locator("#collective").count(), 0);
    assert.equal(await page.locator("[data-load-collective]").count(), 0);
    assert.equal(await page.locator("#cloth-links a").count(), 1);
    assert.equal(await page.getAttribute("#cloth-links a", "href"), SITE.fabricShopUrl);
    assert.equal(await noSideScroll(page), true, `no sideways scroll at ${viewport.width}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the Cloth control lists every Remnant Room fabric and colour and puts one on a piece", { skip, timeout: 60000 }, async () => {
  for (const viewport of [{ width: 1440, height: 900 }, PHONE]) {
    const context = await newContext({ viewport });
    const { page, errors } = await openStudio(context, "#make");
    await page.evaluate(() => { document.querySelector("#cloth-more").open = true; });
    // the four capsule swatches stay, per side
    assert.equal(await page.locator("#swatches-side1 [data-colour]").count(), 4);
    assert.equal(await page.locator("#swatches-side2 [data-colour]").count(), 4);
    for (const side of ["side1", "side2"]) {
      const groups = await page.evaluate((id) => [...document.querySelectorAll(`#${id} optgroup`)].map((g) => ({ label: g.label, values: [...g.querySelectorAll("option")].map((o) => [o.value, o.textContent]) })), `cloth-fabric-${side}`);
      assert.equal(groups.length, FABRIC_OPTIONS.length, "every stocked fabric");
      for (const f of FABRIC_OPTIONS) {
        const g = groups.find((x) => x.label.startsWith(f.name));
        assert.ok(g, f.name);
        const price = Number.isInteger(f.pricePerMetre) ? String(f.pricePerMetre) : f.pricePerMetre.toFixed(2);
        assert.equal(g.label, `${f.name} · £${price}/m`);
        assert.deepEqual(g.values.map((v) => v[0]), f.colours.map((c) => `${f.id}:${c.id}`));
        for (const [i, c] of f.colours.entries()) assert.equal(g.values[i][1].endsWith(" (on request)"), !c.inStock, `${f.id} ${c.id}`);
      }
    }
    // a fabric on one piece: the first piece, chosen in the For list
    const uid = await page.evaluate(() => document.querySelector("#cloth-piece option:nth-child(2)").value);
    await page.selectOption("#cloth-piece", uid);
    await page.selectOption("#cloth-fabric-side1", "viscose-challis:rust");
    await page.waitForFunction(() => /Rust viscose challis/.test(document.querySelector("#cloth-names").textContent));
    const st = await appState(page);
    const m = st.outfit.modules.find((x) => x.uid === uid);
    assert.deepEqual(m.cloth.side1, { fabric: "viscose-challis", colour: "rust" });
    assert.equal(await page.inputValue("#cloth-fabric-side1"), "viscose-challis:rust");
    // the shop line names the viscose at The Remnant Room's own 140 cm width, the crepe at 150 cm,
    // and the fabric panel says both widths
    const rust = st.fabric.perFace.find((x) => x.fabric === "viscose-challis");
    assert.equal(rust.widthCm, 140);
    await page.waitForFunction(() => /140 cm wide/.test(document.querySelector("#shop-link").textContent));
    const shopLine = (await page.textContent("#shop-link")).replace(/\s+/g, " ");
    assert.match(shopLine, new RegExp(`${rust.metres.toFixed(1)} m of Rust viscose challis \\(side 1, 140 cm wide\\)`));
    assert.match(shopLine, /; the others 150 cm wide\./);
    assert.doesNotMatch(shopLine, /Pearl \(side 1, 150/, "a 150 cm face does not repeat the width");
    assert.match(await page.textContent("#fabric-faces"), /of 140 and 150 cm wide cloth/);
    // out of stock: allowed, and said
    await page.selectOption("#cloth-fabric-side2", "cotton-poplin:coral");
    await page.waitForFunction(() => /on request/.test(document.querySelector("#cloth-msg").textContent));
    assert.equal(await noSideScroll(page), true, `no sideways scroll at ${viewport.width}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

// round 4, FAB: a design edit used to drop a chosen fabric back to the palette crepe
test("a fabric chosen in the Cloth control stays through the assistant's design edit and a reload", { skip, timeout: 60000 }, async () => {
  const context = await newContext({ viewport: { width: 1440, height: 900 } });
  const { page, errors } = await openStudio(context, "#make");
  await page.evaluate(() => { document.querySelector("#cloth-more").open = true; });
  const uid = await page.evaluate(() => document.querySelector("#cloth-piece option:nth-child(2)").value);
  await page.selectOption("#cloth-piece", uid);
  await page.selectOption("#cloth-fabric-side1", "viscose-challis:rust");
  await page.waitForFunction(() => /140 cm wide/.test(document.querySelector("#shop-link").textContent));
  const edit = await page.evaluate(async () => {
    const { SiteActions } = await import("./site-actions.js");
    const { App } = await import("./js/app.js");
    return SiteActions.tools(App.page).make_design.execute({ mode: "edit", scope: "silhouette", design: JSON.stringify({ note: "Box pleats.", patches: [{ index: 1, cut: { pleats: { style: "box" } } }] }) });
  });
  assert.equal(edit.ok, true, edit.reason);
  const after = await appState(page);
  assert.deepEqual(after.outfit.modules.find((x) => x.uid === uid).cloth.side1, { fabric: "viscose-challis", colour: "rust" });
  await page.waitForFunction(() => /Rust viscose challis \(side 1, 140 cm wide\)/.test(document.querySelector("#shop-link").textContent));
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#outfit-list li"));
  const back = await appState(page);
  assert.deepEqual(back.outfit.modules.find((x) => x.uid === uid).cloth.side1, { fabric: "viscose-challis", colour: "rust" });
  assert.deepEqual(back.fabric.perFace.find((x) => x.fabric === "viscose-challis"), after.fabric.perFace.find((x) => x.fabric === "viscose-challis"));
  assert.deepEqual(errors, []);
  await context.close();
});
