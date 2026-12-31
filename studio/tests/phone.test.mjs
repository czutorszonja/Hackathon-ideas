// The site on a phone, upright and held sideways (28 Dec 2026, founder's request): on every page nothing
// runs off the side; on the Create page the mannequin stays in view beside or above the chat, and the
// message box and Send are inside the screen; the robots' workshop on the home page is seen whole.
// Run from the repository root: node --test studio/tests/phone.test.mjs
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import * as W from "../js/workshop.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = "http://127.0.0.1:8297/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2" };
/* the widths where the whole menu just fits: small tablets and large phones held sideways */
const NARROW_MENU = [[820, 1180], [874, 402], [915, 412], [960, 600]];
const SIDEWAYS = [[844, 390], [667, 331], [932, 430], [568, 320]];
const UPRIGHT = [[390, 844], [390, 664], [360, 560], [412, 732]];

let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

async function open(dir, hash, [width, height]) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, reducedMotion: "reduce" });
  await context.route(/^http:\/\/127\.0\.0\.1:8297\//, async (route) => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(ROOT, dir, rel);
    try { await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" }); } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  const page = await context.newPage();
  await page.goto(BASE + hash);
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}
const box = (page, sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; }, sel);
const over = (page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const inside = (b, [w, h], at) => assert.ok(b.width > 0 && b.left >= -1 && b.top >= -1 && b.right <= w + 1 && b.bottom <= h + 1, `${at}: inside the screen (${JSON.stringify(b)})`);

/** The mannequin's place on the Create page, clear of whatever lies beside or under it. */
async function figureClear(page, size, panel, at) {
  const stage = await box(page, ".ws-stage"), side = await box(page, panel);
  if (size[0] > size[1]) {
    assert.ok(stage.width >= 220 && stage.height >= size[1] - 60, `${at}: the mannequin has the left side (${stage.width} by ${stage.height})`);
    assert.ok(stage.right <= side.left + 1, `${at}: ${panel} starts where the mannequin's side ends (${stage.right}, ${side.left})`);
  } else {
    assert.ok(stage.height >= 125, `${at}: the mannequin has room above (${stage.height})`);
    assert.ok(stage.bottom <= side.top + 2, `${at}: ${panel} starts under the mannequin (${stage.bottom}, ${side.top})`);
  }
}

for (const [way, sizes] of [["sideways", SIDEWAYS], ["upright", UPRIGHT]]) {
  test(`Create on a phone held ${way}: the mannequin and the chat are both in view, with the message box and Send`, { skip, timeout: 120000 }, async () => {
    for (const size of sizes) {
      const at = size.join("x"), { context, page } = await open("studio", "#create", size);
      await page.waitForSelector("#assistant.is-mounted #ns-send", { state: "visible", timeout: 30000 });
      await page.waitForSelector("#look-card > *", { state: "attached", timeout: 30000 });
      assert.ok(await over(page) <= 0, `${at}: nothing off the side`);
      for (const sel of ["#ns-input", "#ns-send"]) inside(await box(page, sel), size, `${at} ${sel}`);
      await figureClear(page, size, "#assistant", at);
      for (const panel of ["history", "make", "fit"]) {
        await page.evaluate((h) => { location.hash = h; }, `#${panel}`);
        await page.waitForFunction((n) => document.documentElement.dataset.currentPanel === n, panel);
        await figureClear(page, size, `.ws-panel#${panel}`, `${at} ${panel}`);
      }
      await context.close();
    }
  });
}

test("Create in a low window (a zoomed-in browser on a small laptop): the chat is under or beside the mannequin, never over it", { skip, timeout: 90000 }, async () => {
  for (const size of [[600, 700], [768, 640], [899, 749], [900, 560], [1000, 700], [1023, 749], [1000, 751]]) {
    const at = size.join("x"), { context, page } = await open("studio", "#create", size), beside = size[0] >= 900 && size[1] <= 749;
    await page.waitForSelector("#assistant.is-mounted #ns-send", { state: "visible", timeout: 30000 });
    await page.waitForTimeout(300);
    const stage = await box(page, ".ws-stage"), chat = await box(page, "#assistant"), split = await box(page, "#studio-split");
    if (beside) {
      assert.ok(stage.width >= 400 && stage.height >= size[1] - 90, `${at}: the mannequin has the left side (${stage.width} by ${stage.height})`);
      assert.ok(stage.right <= chat.left + 1, `${at}: the chat starts where the mannequin's side ends (${stage.right}, ${chat.left})`);
      assert.ok(Math.abs((split.left + split.right) / 2 - chat.left) <= 3, `${at}: the divider lies between them (${split.left} to ${split.right}, ${chat.left})`);
    } else {
      assert.ok(stage.height >= 125 && stage.bottom <= chat.top + 5, `${at}: the mannequin has room above the chat (${stage.height} high, to ${stage.bottom}; the chat from ${chat.top})`);
      assert.ok(Math.abs((split.top + split.bottom) / 2 - chat.top) <= 3, `${at}: the divider lies on the line between them (${split.top} to ${split.bottom}, ${chat.top})`);
    }
    inside(await box(page, "#ns-input"), size, `${at}: the message box`);
    inside(await box(page, "#ns-send"), size, `${at}: Send`);
    await context.close();
  }
});

test("Change colour on a phone leaves the outfit you are colouring in view", { skip, timeout: 90000 }, async () => {
  for (const size of [[844, 390], [390, 664], [390, 844]]) {
    const at = size.join("x"), { context, page } = await open("studio", "?sample=capsule#create", size);
    await page.waitForSelector("#fit-colour-open", { state: "visible", timeout: 30000 });
    await page.evaluate(() => document.getElementById("fit-colour").showPopover());
    await figureClear(page, size, "#fit-colour", at);
    inside(await box(page, "#fit-colour"), size, `${at} colours`);
    await context.close();
  }
});

test("the workshop beside its words: roomFit keeps all four robots inside a width and a height", () => {
  for (const [width, height, dpr] of [[504, 298, 3], [415, 240, 2], [307, 237, 2], [360, 200, 2], [700, 260, 1]]) {
    const { scale, wide } = W.roomFit(width, dpr, height), left = -Math.floor((wide - W.W) * 0.55), at = `${width} by ${height} at ${dpr}x`;
    assert.ok(wide * scale >= width - 0.01, `${at}: the picture reaches both edges`);
    assert.ok((W.W - left) * scale <= width + 0.01, `${at}: the shopkeeper on the right is in view`);
    assert.ok(W.ROOM_HIGH * scale <= height + 0.01, `${at}: the floor and the lamps are in view`);
  }
});

test("Home on a phone held sideways: a screen for the story and the makers, the whole workshop, nothing off the side", { skip, timeout: 90000 }, async () => {
  for (const size of SIDEWAYS) {
    const at = size.join("x"), { context, page } = await open("studio", "", size);
    await page.waitForSelector("#doll[aria-label^='Dress this look']");
    await page.waitForSelector("#room canvas, canvas#room", { state: "attached" });
    assert.ok(await over(page) <= 0, `${at}: nothing off the side`);
    const doll = await box(page, "#doll");
    assert.ok(doll.top >= 0 && doll.bottom <= Math.max(size[1], 318) + 1, `${at}: the paper doll is whole (${doll.top} to ${doll.bottom})`);
    for (const name of ["spread-story", "spread-makers"]) {
      const s = await box(page, `#home > .${name}`);
      assert.ok(s.height <= size[1] + 8, `${at} ${name}: fits one screen (${s.height})`);
    }
    const maker = await box(page, "#home > .spread-makers"), room = await box(page, ".room-view");
    assert.ok(room.right <= size[0] + 1 && room.bottom <= maker.bottom + 1 && room.height >= size[1] * 0.55, `${at}: the workshop is inside its section (${JSON.stringify(room)})`);
    await context.close();
  }
});

test("the menu never squeezes the brand's name out", { skip, timeout: 60000 }, async () => {
  for (const size of NARROW_MENU) for (const where of ["#home", "ai.html"]) {
    const { context, page } = await open("studio", where, size), at = `${size.join("x")} ${where}`;
    assert.ok((await box(page, ".masthead .wordmark")).width >= 66, `${at}: the name is whole`);
    assert.ok(await over(page) <= 0, `${at}: nothing off the side`);
    await context.close();
  }
});

test("the other pages and The Remnant Room fit a phone both ways", { skip, timeout: 120000 }, async () => {
  for (const size of [[844, 390], [568, 320], [390, 664], [360, 560]]) {
    for (const [dir, where] of [["studio", "#marketplace"], ["studio", "#seamstresses"], ["studio", "#how"], ["studio", "ai.html"], ["fabric-shop", ""]]) {
      const { context, page } = await open(dir, where, size);
      await page.waitForTimeout(250);
      assert.ok(await over(page) <= 0, `${size.join("x")} ${dir}/${where}: nothing off the side`);
      if (dir === "studio") assert.ok((await box(page, ".masthead .wordmark")).width >= 66, `${size.join("x")} ${where}: the brand's name is not squeezed out by the menu`);
      await context.close();
    }
  }
  const { context, page } = await open("fabric-shop", "", [844, 390]);
  await page.locator("[data-ux-ask]:visible").first().click();
  await page.waitForSelector("#assistant.is-mounted #ns-send", { state: "visible", timeout: 30000 });
  for (const sel of ["#ns-input", "#ns-send"]) inside(await box(page, sel), [844, 390], `the shop's ${sel}`);
  await context.close();
  // without an AI key the first message opens the AI settings: under the chat, never on top of it
  for (const size of [[844, 390], [390, 844], [820, 1180]]) {
    const { context, page } = await open("fabric-shop", "", size);
    await page.locator("[data-ux-ask]:visible").first().click();
    await page.waitForSelector("#assistant.is-mounted #ns-send", { state: "visible", timeout: 30000 });
    await page.fill("#ns-input", "Do you have red velvet?");
    await page.locator("#ns-send").click();
    await page.waitForTimeout(600);
    const [talk, next] = await page.evaluate(() => { const chat = document.querySelector('#agent-app [data-ns-slot="chat"]'), kids = [...document.querySelector("#agent-app").children], i = kids.findIndex((k) => k.contains(chat)); return [chat.getBoundingClientRect(), kids[i + 1].getBoundingClientRect()].map((r) => [r.top, r.bottom]); });
    assert.ok(talk[1] - talk[0] >= 150, `${size.join("x")}: the talk keeps its room (${talk})`);
    assert.ok(next[0] >= talk[1] - 1, `${size.join("x")}: the AI settings start under the talk (${talk}, ${next})`);
    await context.close();
  }
});
