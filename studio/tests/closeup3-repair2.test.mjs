// (CU3 repair 2) The Pipacs sleeve cards (render-pieces.cjs: the crew top in the photo pose, yaw 0,
// 156-76 cm, 800 x 1000, supersample 2) showed a light, skin-tinted vertical hairline 1-2 px wide and
// 7-8 px long on the wearer-right front of the crew top's cap, just below the shoulder line, on Ink
// and on Pearl (742365b; the live site, bb86c66, a 2-3 px dot in the same place). It was not a crack:
// the cloth there is whole and 0.4-0.9 cm over the skin. The stills are drawn multisampled by a
// software rasteriser (SwiftShader) that takes each sample's depth from the pixel's centre, so on the
// steep top of the shoulder a skin triangle's plane, extrapolated to the centre, won one sample of
// four down a pixel column. The figure's depth is now pushed back by one pixel of its own depth
// slope (polygon offset factor 1, FIG_DEPTH_SLOPE in preview3d.js; measured gone from 0.5).
// Served from disk by the test's own route handler (no port). Skipped where Playwright or its
// Chromium is not installed.
// Run from the repository root: node --test studio/tests/closeup3-repair2.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const STUDIO_DIR = path.join(ROOT, "studio");
const ORIGIN = "http://127.0.0.1:8296";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".obj": "text/plain" };

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

let shared = null;
async function studio() {
  if (shared) return shared;
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await context.route(new RegExp(`^${ORIGIN.replace(/[.:/]/g, "\\$&")}/`), async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/runtime/action-transport.js") {
      await route.fulfill({ contentType: "text/javascript", body: "export class ActionBridgeClient { constructor() { throw new Error('no bridge in this test'); } }" });
      return;
    }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(STUDIO_DIR, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(STUDIO_DIR)) { await route.fulfill({ status: 404, body: "" }); return; }
    try {
      await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" });
    } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${ORIGIN}/#create`);
  await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    for (let i = 0; i < 900 && !App.page.previewController; i++) await new Promise((r) => setTimeout(r, 100));
    await App.page.previewController.whenReady();
    App.page.setPreview({ motion: "still", outline: false, display: "luxe", material: "finished", light: "studio" });
  });
  shared = { context, page, errors };
  return shared;
}

/**
 * The card picture of a wear (render-pieces.cjs's sleeve card: photo pose, yaw 0, 156-76 cm, 800 x
 * 1000, supersample 2, self-lined, no teeth) and, in the box round the wearer-right front cap below
 * the shoulder line, the longest vertical run of pixels set apart from their row (9 px median) by more
 * than 4 levels of grey, in the direction the hairline went (lighter on Ink, darker on Pearl).
 */
async function cardRun(page, wear, sign) {
  return page.evaluate(async ({ wear, sign }) => {
    const { App } = await import("./js/app.js");
    const { shotPose } = await import("./js/lookbook-plan.js");
    const ctl = App.page.previewController;
    const r = App.page.loadSample("capsule", { wear });
    if (!r.ok) throw new Error(r.reason);
    const shot = { yawDeg: 0, framing: { preset: "crop", yTopCm: 156, yBottomCm: 76, halfWidthCm: 32, centreThDeg: 0, centreRadiusCm: 0 }, light: "studio", motion: "still", phase: 0 };
    ctl.setPose(shotPose(shot));
    let url;
    try { url = ctl.renderShot(shot, { w: 800, h: 1000, type: "image/png", field: ["#CFC9BF", "#B9B2A7"], supersample: 2, selfLined: true, noTeeth: true }); } finally { ctl.setPose(null); }
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const X0 = 170; const Y0 = 160; const W = 65; const H = 80;
    const d = g.getImageData(X0 - 4, Y0, W + 8, H).data; const RW = W + 8;
    const L = (x, y) => { const i = 4 * (y * RW + x); return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]; };
    let best = 0; let at = null;
    for (let x = 4; x < W + 4; x++) {
      let run = 0;
      for (let y = 0; y < H; y++) {
        const row = []; for (let k = -4; k <= 4; k++) row.push(L(x + k, y));
        row.sort((a, b) => a - b);
        const dev = sign * (L(x, y) - row[4]);
        run = dev > 4 ? run + 1 : 0;
        if (run > best) { best = run; at = [x - 4 + X0, y + Y0]; }
      }
    }
    return { run: best, at };
  }, { wear, sign });
}

test("the figure's depth yields to the cloth by one pixel of its own slope (polygon offset factor >= 0.5, no constant units)", { skip, timeout: 240000 }, async () => {
  const { page, errors } = await studio();
  const m = await page.evaluate(async () => {
    const { App } = await import("./js/app.js");
    const mat = App.page.previewController._three.mannequin.material;
    return { on: mat.polygonOffset, factor: mat.polygonOffsetFactor, units: mat.polygonOffsetUnits };
  });
  assert.equal(m.on, true);
  assert.ok(m.factor >= 0.5 && m.factor <= 2, `factor ${m.factor}`);
  assert.equal(m.units, 0);
  assert.deepEqual(errors, []);
});

for (const [name, wear, sign] of [
  ["Ink crew + mini", [{ uid: "n-tee", face: "side2" }, { uid: "n-mini", face: "side1" }], 1],
  ["Pearl crew + mini", [{ uid: "n-tee", face: "side1" }, { uid: "n-mini", face: "side1" }], -1],
  ["Ink crew + Pearl long sleeves + mini (the Pipacs long-sleeve card)", [{ uid: "n-tee", face: "side2" }, { uid: "n-sleeves", face: "side1" }, { uid: "n-mini", face: "side1" }], 1],
]) {
  test(`card pose, ${name}: no hairline down the wearer-right front cap (vertical run <= 3 px; 742365b 7-8, bb86c66 2-3)`, { skip, timeout: 240000 }, async () => {
    const { page, errors } = await studio();
    const { run, at } = await cardRun(page, wear, sign);
    assert.ok(run <= 3, `a ${run} px vertical hairline at ${at}`);
    assert.deepEqual(errors, []);
  });
}
