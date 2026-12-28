// The workshop (js/workshop.js): the agents at work as pixel robots beside the chat, and Your AI
// setups (ai.html, js/ai-setup.js) with the chat's AI menu (ask-panel.js addModelPicker).
// The picture follows the runtime's trace: an agent span for the cutting room or The Remnant
// Room joins the assistant and that agent with a tin-can line; site actions put the robot that
// runs them to its job; the no-key walkthrough's steps play the same jobs. Run from the
// repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { handleFallback } from "../fallback/handler.mjs";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const W = await import("../js/workshop.js");
const { Director, beatForTool, robotForAgent, drawScene } = W;

function clock() {
  let t = 1000;
  return { now: () => t, add: (ms) => { t += ms; } };
}

test("site actions put the right robot to the right job", () => {
  assert.deepEqual(beatForTool("website_change_outfit"), { who: "stylist", act: "drape" });
  assert.deepEqual(beatForTool("website_restyle"), { who: "stylist", act: "swatch" });
  assert.deepEqual(beatForTool("website_draft_pattern"), { who: "cutter", act: "cut" });
  assert.deepEqual(beatForTool("website_estimate_outfit"), { who: "cutter", act: "measure" });
  assert.deepEqual(beatForTool("website_search_fabrics"), { who: "shop", act: "browse" });
  assert.deepEqual(beatForTool("website_suggest_offcut_makes"), { who: "shop", act: "sew" });
  assert.deepEqual(beatForTool("website_add_to_basket"), { who: "shop", act: "wrap" });
  // the cutting room reading the outfit reads it; it does not dress the figure
  assert.deepEqual(beatForTool("website_get_studio_state", "cutter"), { who: "cutter", act: "read" });
  assert.equal(beatForTool("szugar_cutting_room"), null, "an agent asked as a tool shows as a call");
  assert.equal(robotForAgent({ agent: "szugar_studio_assistant", network: "szugar_studio" }), "stylist");
  assert.equal(robotForAgent({ agent: "szugar_cutting_room", network: "szugar_studio" }), "cutter");
  assert.deepEqual(beatForTool("website_find_seamstress"), { who: "fitter", act: "find" });
  assert.deepEqual(beatForTool("website_book_fitting"), { who: "fitter", act: "book" });
  assert.deepEqual(beatForTool("website_get_studio_state", "fitter"), { who: "fitter", act: "read" });
  assert.equal(robotForAgent({ agent: "szugar_fitting_room", network: "szugar_studio" }), "fitter");
  assert.equal(robotForAgent({ agent: "remnant_room_assistant", network: "remnant_room" }), "shop");
});

test("on a phone the home page shows the whole workshop, all four robots, from edge to edge", () => {
  for (const [width, dpr] of [[320, 2], [360, 2], [360, 3], [375, 2], [390, 3], [412, 2.625], [430, 3], [390, 1], [600, 2], [768, 2], [999, 1]]) {
    const { scale, wide } = W.roomFit(width, dpr), left = -Math.floor((wide - W.W) * 0.55), at = `${width} px at ${dpr}x`; // left: as paper-doll.js layout() places it
    assert.ok(wide * scale >= width - 0.01, `${at}: the picture reaches both edges`);
    assert.ok((W.W - left) * scale <= width + 0.01, `${at}: the workshop's right side is in view (${(W.W - left) * scale})`);
    assert.ok(left <= 0 && W.W * scale >= width * 0.75, `${at}: the workshop fills the picture`);
  }
});

test("every action the two sites' agents may call has a job in the picture", () => {
  const names = new Set();
  for (const f of ["site-actions.js", "../fabric-shop/site-actions.js", "../fabric-shop/bridge/bridge-actions.js"]) {
    for (const m of readFileSync(path.join(STUDIO, f), "utf8").matchAll(/name: *"([a-z_]+)"/g)) names.add(m[1]);
  }
  assert.ok(names.size >= 15, `found ${names.size} actions`);
  for (const n of names) assert.ok(beatForTool(`website_${n}`), `${n} has no job in the workshop`);
});

test("a live turn: the tin-can line rings, the robots work, then hang up", () => {
  const c = clock();
  const d = new Director({ now: c.now });
  d.onTrace({ phase: "start", kind: "run", id: "r" });
  assert.equal(d.thinking, "stylist");
  d.onTrace({ phase: "start", kind: "agent", id: "a1", agent: "szugar_studio_assistant", network: "szugar_studio" });
  d.onTrace({ phase: "start", kind: "tool", id: "t1", parent: "a1", tool: "website_change_outfit" });
  assert.equal(d.robots.stylist.act, "drape");
  assert.match(d.line, /Assistant: dressing the figure/);
  d.onTrace({ phase: "start", kind: "agent", id: "a2", agent: "szugar_cutting_room", network: "szugar_studio" });
  assert.ok(d.calls.has("cutter+stylist"), "the assistant rings the cutting room");
  assert.match(d.line, /rings the cutting room/);
  d.onTrace({ phase: "start", kind: "model_call", id: "m1", parent: "a2" });
  assert.equal(d.thinking, "cutter", "the agent whose model is called thinks");
  d.onTrace({ phase: "start", kind: "tool", id: "t2", parent: "a2", tool: "website_draft_pattern" });
  assert.equal(d.robots.cutter.act, "cut");
  d.onTrace({ phase: "end", kind: "agent", id: "a2", agent: "szugar_cutting_room", network: "szugar_studio", status: "ok" });
  assert.ok(!d.calls.has("cutter+stylist"), "it hangs up when the cutting room is done");
  d.onTrace({ phase: "start", kind: "remote_call", id: "rc", peerOrigin: "szugar-remnant-room.pages.dev" });
  assert.ok(d.calls.has("shop+stylist"), "the line runs to the other website");
  d.onTrace({ phase: "start", kind: "agent", id: "a3", agent: "remnant_room_assistant", network: "remnant_room" });
  d.onTrace({ phase: "start", kind: "tool", id: "t3", parent: "a3", tool: "website_suggest_offcut_makes" });
  assert.equal(d.robots.shop.act, "sew");
  assert.deepEqual(d.labels().map((l) => l.name), ["Assistant", "Fitting room", "Cutting room", "The Remnant Room"]);
  d.onTrace({ phase: "end", kind: "remote_call", id: "rc", status: "ok" });
  d.onTrace({ phase: "start", kind: "agent", id: "a4", agent: "szugar_fitting_room", network: "szugar_studio" });
  assert.ok(d.calls.has("fitter+stylist"), "the assistant rings the fitting room");
  assert.match(d.line, /rings the fitting room/);
  d.onTrace({ phase: "start", kind: "tool", id: "t4", parent: "a4", tool: "website_book_fitting" });
  assert.match(d.line, /Fitting room: booking the fitting/);
  d.onTrace({ phase: "end", kind: "agent", id: "a4", agent: "szugar_fitting_room", network: "szugar_studio", status: "ok" });
  d.onTrace({ phase: "end", kind: "run", id: "r", status: "ok" });
  assert.equal(d.calls.size, 0);
  assert.equal(d.thinking, null);
  assert.ok(d.log.length >= 4 && d.log.length <= 12, "a short log of what happened");
  // jobs end after their time, and the robots walk back
  c.add(5000);
  for (let i = 0; i < 30; i++) d.tick(160);
  assert.match(d.line, /^Done/, "said once the last job has been shown");
  for (const r of Object.values(d.robots)) { assert.equal(r.act, "idle"); assert.equal(r.x, r.tx); }
});

test("a declined Remnant Room call stays quiet and says so", () => {
  const d = new Director({ now: clock().now });
  d.onTrace({ phase: "start", kind: "remote_call", id: "rc" });
  d.onTrace({ phase: "note", kind: "consent", decision: "declined" });
  assert.equal(d.calls.size, 0);
  assert.match(d.line, /You said no/);
});

test("the no-key walkthrough's steps play as jobs, one after another", () => {
  const plan = Director.plan([{ tool: "change_outfit", ok: true }, { tool: "get_studio_state", ok: true }, { tool: "nothing_known" }], 900);
  assert.deepEqual(plan.map((p) => [p.at, p.beat.who, p.beat.act]), [[0, "stylist", "drape"], [900, "stylist", "read"]]);
});

test("the picture is drawn inside its 192 x 88 canvas using the workshop palette", () => {
  const d = new Director({ now: clock().now });
  d.ring("stylist", "shop");
  d.ring("stylist", "cutter");
  d.beat({ who: "fitter", act: "find" });
  d.thinking = "shop";
  d.beat({ who: "cutter", act: "cut" });
  d.beat({ who: "shop", act: "wrap" });
  let rects = 0;
  const colours = new Set();
  const ctx = {
    set fillStyle(v) { colours.add(v); },
    fillRect(x, y, w, h) {
      rects++;
      assert.ok(Number.isInteger(x) && Number.isInteger(y), "whole pixels");
      assert.ok(x >= -1 && y >= -1 && x + w <= W.W + 8 && y + h <= W.H + 1, `inside the canvas: ${x},${y},${w},${h}`);
    },
  };
  for (let f = 0; f < 24; f++) drawScene(ctx, d, f);
  assert.ok(rects > 500);
  assert.deepEqual([...colours].sort(), [...W.SHADES].sort());
});

test("Your AI setups: a setup is checked, named after its provider, and described", async () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  globalThis.sessionStorage = { getItem: (k) => store.get(`s:${k}`) ?? null, setItem: (k, v) => store.set(`s:${k}`, String(v)), removeItem: (k) => store.delete(`s:${k}`) };
  try {
    const A = await import("../js/ai-setup.js");
    const byok = await import("../runtime/byok.js");
    const list = A.providers();
    assert.equal(list[0].name, "Otari", "Otari stays the first and default provider");
    assert.match(A.draftFrom({ provider: "Otari", model: "", key: "" }, list).error, /key/);
    assert.match(A.draftFrom({ provider: "other", router: "ftp://x", model: "m", key: "k" }, list).error, /https/);
    const d = A.draftFrom({ provider: "Anthropic", model: "claude-sonnet-4-6", key: " k1 " }, list);
    assert.equal(d.key, "k1");
    assert.equal(d.name, "Anthropic");
    assert.equal(A.describe(d, list), "Anthropic · claude-sonnet-4-6");
    const { profile } = byok.upsertByokProfile(d, { select: false });
    A.useSetup(profile);
    assert.equal(byok.loadByokStore().selectedId, profile.id);
    assert.deepEqual(byok.loadTabByokSetup(), { key: "k1", router: d.router, model: "claude-sonnet-4-6" }, "this tab uses it at once");
    const other = A.draftFrom({ provider: "other", router: "https://llm.example.com/v1", model: "m1", key: "k2" }, list);
    assert.equal(A.describe(other, list), "llm.example.com · m1");
  } finally {
    delete globalThis.localStorage;
    delete globalThis.sessionStorage;
  }
});

test("pages: Ask loads the workshop, the AI page keeps its words honest", () => {
  const site = readFileSync(path.join(STUDIO, "site.js"), "utf8");
  assert.match(site, /installWorkshop\(\{ win: window, doc: document \}\);\n\s*panel\.install\(\);/, "the workshop listens before Ask installs");
  const ai = readFileSync(path.join(STUDIO, "ai.html"), "utf8");
  assert.match(ai, /Keys are kept in this browser only/);
  assert.match(ai, /never to SZUGAR or The Remnant Room/);
  assert.ok(ai.includes("With no setup, the chat still runs the same agents with a small script on this site that chooses from a few set steps and keeps nothing."));
  assert.doesNotMatch(ai, /localhost|pages\.dev/, "no site address written into the page");
  const home = readFileSync(path.join(STUDIO, "index.html"), "utf8");
  assert.match(home, /<a href="ai\.html">Your AI setups<\/a>/);
  assert.match(home, /watch them at work in the workshop/);
  const js = readFileSync(path.join(STUDIO, "js/workshop.js"), "utf8");
  assert.doesNotMatch(js, /nintendo|game ?boy/i, "an original pixel style, no one else's name");
});

// --- in a browser ---
let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".md": "text/markdown", ".wasm": "application/wasm" };
let server = null; let BASE = "";
if (browser) {
  server = createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
    // the Studio's no-key script (llm_router.base_url /fallback/v1), as Cloudflare serves it
    if (p.startsWith("/fallback/v1/")) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const out = await handleFallback(new Request(new URL(req.url, "http://127.0.0.1"), { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(await out.text());
      return;
    }
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(STUDIO, path.normalize(p));
    if (!file.startsWith(STUDIO) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(readFileSync(file));
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  BASE = `http://127.0.0.1:${server.address().port}/`;
}
test.after(async () => { if (browser) await browser.close(); if (server) server.close(); });

test("browser: the agents' panel opens from the chat, follows the trace, and the AI menu lists saved setups; the divider moves", { skip, timeout: 120000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    // two saved setups, made on Your AI setups
    await page.goto(BASE + "ai.html", { waitUntil: "load" });
    await page.selectOption("#ai-provider", "Anthropic");
    await page.fill("#ai-key", "stand-in-key-one");
    await page.fill("#ai-name", "Claude for design");
    // the model and the effort are lists: nothing to type, nothing to mistype
    assert.equal(await page.$eval("#ai-model", (s) => s.tagName), "SELECT");
    await page.selectOption("#ai-model", "claude-opus-5-6");
    await page.selectOption("#ai-effort", "xhigh");
    await page.click("#ai-save");
    await page.selectOption("#ai-provider", { index: 0 });
    await page.fill("#ai-key", "stand-in-key-two");
    await page.click("#ai-save");
    assert.deepEqual(await page.$$eval(".ai-card h3", (hs) => hs.map((h) => h.textContent.trim())), ["Otari In use", "Claude for design"]);

    await page.goto(BASE + "#create", { waitUntil: "load" });
    await page.waitForSelector("#agents-open:visible", { timeout: 30000 });
    const box = (s) => page.locator(s).boundingBox();
    assert.equal(await page.isVisible("#workshop"), false, "closed until it is asked for");
    // the mannequin has the left, the chat the right, and the divider moves where they meet
    let [stage, side] = await Promise.all([box(".ws-stage"), box("#assistant")]);
    assert.ok(stage.x === 0 && Math.abs(stage.width - side.x) <= 1 && Math.abs(side.x + side.width - 1440) <= 1, "two sides fill the window");
    const bar = await box("#studio-split");
    await page.mouse.move(bar.x + bar.width / 2, 400);
    await page.mouse.down();
    await page.mouse.move(bar.x + bar.width / 2 - 200, 400, { steps: 4 });
    await page.mouse.up();
    const wider = await box("#assistant");
    assert.ok(Math.abs(wider.width - side.width - 200) <= 3, `dragging left gives the chat the room: ${side.width} to ${wider.width}`);
    await page.focus("#studio-split");
    await page.keyboard.press("ArrowRight");
    assert.ok((await box("#assistant")).width < wider.width, "the arrow keys move it too");
    await page.dblclick("#studio-split");
    assert.ok(Math.abs((await box("#assistant")).width - side.width) <= 1, "a double click puts it back");
    // the agents' panel stands to the right of the chat, which keeps its width
    await page.click("#agents-open");
    await page.waitForSelector("#workshop canvas:visible");
    const [pic, chat] = await Promise.all([box("#workshop"), box("#agent-app")]);
    assert.ok(chat.x + chat.width <= pic.x && Math.abs(pic.x + pic.width - 1440) <= 1, "the panel is right of the chat");
    assert.equal(await page.getAttribute("#agents-open", "aria-expanded"), "true");
    const input = await page.locator("#ns-input").boundingBox();
    assert.ok(input && input.y + input.height <= 900, "the message box stays in view");
    // the AI in the message box: the model in use on the button, the other saved setup in its menu
    await page.waitForSelector("#ask-ai-open:visible");
    const inUse = await page.evaluate(() => window.SZUGAR_ASK._panel.engine.modelOverride);
    assert.ok(inUse && (await page.textContent("#ask-ai-open")).toLowerCase().includes(inUse.split("/").pop().split("-")[0]), "the model in use is named");
    await page.click("#ask-ai-open");
    assert.equal(await page.locator('#ask-models [aria-pressed="true"]').count(), 1, "the model in use is chosen");
    const names = await page.$$eval("#ask-models [data-setup]", (os) => os.map((o) => [...o.children].map((n) => n.textContent)));
    assert.deepEqual(names, [["Claude for design", "Claude Opus 5.6"]]);
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#ask-models"), false, "Esc closes the menu");
    assert.equal(await page.isVisible("#ns-input"), true, "and not the chat");
    // a turn on the runtime's own trace
    await page.evaluate(() => {
      const t = window.__nsweb.trace;
      const a = t.start("agent", { agent: "szugar_studio_assistant", network: "szugar_studio" });
      t.start("agent", { parent: a, agent: "szugar_cutting_room", network: "szugar_studio" });
    });
    await page.waitForFunction(() => /rings the cutting room/.test(document.querySelector("#workshop .workshop__line").textContent));
    assert.match(await page.textContent("#workshop .workshop__who"), /Cutting room/);
    assert.match(await page.textContent("#workshop [data-who='stylist']"), /talking to the cutting room/, "who talks to whom");
    // left open, it is open again after a reload; Esc closes it, not the chat, and goes back to its button
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#workshop canvas:visible", { timeout: 30000 });
    await page.focus("#workshop .workshop__close");
    await page.keyboard.press("Escape");
    assert.equal(await page.isVisible("#workshop"), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), "agents-open");
    assert.equal(await page.isVisible("#ns-input"), true);
    // the other setup, from the menu: the page comes back with it, its effort too
    await page.click("#ask-ai-open");
    await page.click('#ask-models [data-setup]:has-text("Claude for design")');
    await page.waitForFunction(() => /^Claude Opus 5\.6, extra high$/.test(document.querySelector("#ask-ai-open")?.textContent || ""), null, { timeout: 30000 });
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

/** A stand-in for Claude's API: its list of models, and answers that name the model asked. */
async function standInClaude(page, seen) {
  const models = [["claude-opus-5-6", "Claude Opus 5.6"], ["claude-sonnet-5-6", "Claude Sonnet 5.6"], ["claude-haiku-5-5", "Claude Haiku 5.5"], ["claude-fable-5-2", "Claude Fable 5.2"], ["claude-opus-5-5", "Claude Opus 5.5"], ["claude-sonnet-4-6", "Claude Sonnet 4.6"]];
  await page.route("https://api.anthropic.com/**", async (route) => {
    const req = route.request(), headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (req.method() === "OPTIONS") { await route.fulfill({ status: 204, headers }); return; }
    if (/\/models/.test(req.url())) { await route.fulfill({ status: 200, headers, contentType: "application/json", body: JSON.stringify({ data: models.map(([id, display_name]) => ({ type: "model", id, display_name })) }) }); return; }
    if (!req.postData()) { await route.fulfill({ status: 404, headers }); return; } // (the runtime looks for an agent site there first)
    const body = JSON.parse(req.postData());
    seen.push(body);
    const text = `Answered by ${body.model}.`;
    const claude = [{ type: "message_start", message: { model: body.model, usage: {} } }, { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }, { type: "content_block_delta", index: 0, delta: { type: "text_delta", text } }, { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: {} }];
    const chunk = (delta, finish_reason) => ({ object: "chat.completion.chunk", model: body.model, choices: [{ index: 0, delta, finish_reason }] });
    const events = /\/messages$/.test(req.url()) ? claude : [chunk({ role: "assistant", content: text }, null), chunk({}, "stop")];
    await route.fulfill({ status: 200, headers, contentType: "text/event-stream", body: `${events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("")}data: [DONE]\n\n` });
  });
}

test("browser: another model answers from the next message on; the talk and the outfit stay, and the key goes only to its provider", { skip, timeout: 120000 }, async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [], seen = [], elsewhere = [];
  const KEY = "sk-ant-api03-stand-in-key";
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => { if (!r.url().startsWith("https://api.anthropic.com/") && (JSON.stringify(r.headers()) + r.url() + (r.postData() || "")).includes(KEY)) elsewhere.push(r.url()); });
  // at a real web address, not this computer's: on localhost the kit also keeps the setups in a cookie, which it never does on a site
  const SITE = "https://szugar-studio.pages.dev/";
  await context.route(`${SITE}**`, async (route) => {
    const req = route.request(), res = await fetch(BASE + req.url().slice(SITE.length), { method: req.method(), headers: { "content-type": req.headers()["content-type"] || "text/plain" }, body: req.postDataBuffer() || undefined });
    await route.fulfill({ status: res.status, headers: { "content-type": res.headers.get("content-type") || "" }, body: Buffer.from(await res.arrayBuffer()) });
  });
  await standInClaude(page, seen);
  const said = () => page.waitForFunction(() => document.querySelector(".ns-inputbar").dataset.turnActive !== "true" && /^Answered by/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 30000 });
  const last = () => page.textContent("#ns-msgs .ns-msg.bot:last-child");
  const ask = async (text) => { const n = seen.length; await page.fill("#ns-input", text); await page.click("#ns-send"); while (seen.length === n) await page.waitForTimeout(50); await said(); };
  try {
    await page.goto(SITE + "ai.html");
    await page.fill("#ai-key", KEY);
    await page.waitForFunction(() => /just now/.test(document.querySelector("#ai-model-help").textContent));
    await page.selectOption("#ai-model", "claude-opus-5-6");
    await page.selectOption("#ai-effort", "xhigh");
    await page.click("#ai-save");
    await page.goto(SITE + "#create");
    await page.waitForSelector("#ask-ai-open:visible", { timeout: 30000 });
    assert.equal(await page.textContent("#ask-ai-open"), "Claude Opus 5.6, extra high");
    await ask("What suits a summer party?");
    assert.match(await last(), /claude-opus-5-6/);
    await page.evaluate(() => { window.__same = true; });
    const outfit = () => page.evaluate(async () => (await import("./js/app.js")).App.page.modules.map((m) => m.uid));
    const before = await outfit();
    // Haiku from here on
    await page.click("#ask-ai-open");
    await page.waitForFunction(() => /More models \(2\)/.test(document.querySelector("#ask-models").textContent));
    assert.deepEqual(await page.$$eval("#ask-models .ask-models__one b", (bs) => bs.map((b) => b.textContent)), ["Claude Opus 5.6", "Claude Sonnet 5.6", "Claude Haiku 5.5", "Claude Fable 5.2"]);
    await page.click('#ask-models .ask-models__one:has-text("Haiku")');
    assert.equal(await page.isVisible("#ask-models"), false);
    assert.equal(await page.textContent("#ask-note"), "Claude Haiku 5.5 answers from your next message on.");
    assert.equal(await page.evaluate(() => document.activeElement.id), "ns-input", "ready to write on");
    await ask("And with sleeves?");
    assert.match(await last(), /claude-haiku-5-5/);
    assert.equal(seen.at(-1).output_config.effort, "xhigh", "the effort goes along when the model takes it");
    assert.match(JSON.stringify(seen.at(-1).messages), /What suits a summer party\?.*And with sleeves\?/, "it knows what was said before");
    assert.equal(await page.locator("#ns-msgs .ns-msg.user").count(), 2, "the talk is still there");
    assert.equal(await page.evaluate(() => window.__same), true, "the page did not reload");
    assert.deepEqual(await outfit(), before);
    // a model from the long list that takes no "extra high": its own setting, and the button says so
    await page.click("#ask-ai-open");
    await page.selectOption('#ask-models select[aria-label="More models"]', "claude-sonnet-4-6");
    assert.equal(await page.textContent("#ask-ai-open"), "Claude Sonnet 4.6");
    await page.click("#ask-ai-open");
    await page.selectOption("#ask-effort", "low");
    assert.equal(await page.textContent("#ask-ai-open"), "Claude Sonnet 4.6, low");
    await page.keyboard.press("Escape");
    await ask("Thank you");
    assert.equal(seen.at(-1).model, "claude-sonnet-4-6");
    assert.equal(seen.at(-1).output_config.effort, "low");
    // the browser closed and opened again: the same setup, key and model (a new tab has no session of its own)
    await page.close();
    const again = await context.newPage();
    await again.goto(SITE + "#create");
    await again.waitForSelector("#ask-ai-open:visible", { timeout: 30000 });
    assert.equal(await again.textContent("#ask-ai-open"), "Claude Sonnet 4.6, low");
    assert.equal(await again.evaluate(() => window.SZUGAR_ASK._panel.engine.byokKey.length), KEY.length);
    assert.deepEqual(elsewhere, [], "the key went to its provider only");
    assert.deepEqual(await context.cookies(), [], "no cookies: a cookie would go to the site's own server");
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test("browser: the chat is calm at every size: nothing cut off or scrolling sideways, one message box, and the talk has the room", { skip, timeout: 180000 }, async () => {
  for (const [width, height, hash] of [[1440, 900, "#create"], [1024, 700, "#create"], [390, 844, "#create"], [1280, 720, "#chat"], [390, 844, "#chat"], [1280, 720, "#home"], [360, 640, "#home"]]) {
    const at = `${hash} at ${width} by ${height}`;
    const page = await browser.newPage({ viewport: { width, height } });
    try {
      await page.goto(BASE + hash);
      await page.waitForFunction(() => window.SZUGAR_ASK?._panel.engine && document.querySelector("#ask-tools"), null, { timeout: 40000 });
      if (hash === "#home") await page.click("#ask-open");
      await page.waitForSelector("#assistant[data-open] #ns-input:visible");
      const look = () => page.evaluate(() => {
        const sheet = document.querySelector("#assistant"), room = sheet.getBoundingClientRect();
        const seen = (n) => n.offsetParent !== null || getComputedStyle(n).position === "fixed";
        const box = (s) => { const n = document.querySelector(s); return n && seen(n) ? n.getBoundingClientRect().toJSON() : null; };
        const parts = [...sheet.querySelectorAll("#agents-open, #ns-newchat, #focus-chat, .ask-try__chip, #ns-input, #ask-picture, #ask-voice, .ask-ai a, .ask-ai button, #ns-send")].filter(seen);
        return {
          out: parts.filter((n) => { const r = n.getBoundingClientRect(); return r.left < room.left - 1 || r.right > room.right + 1 || r.bottom > innerHeight + 1 || n.scrollWidth > n.clientWidth + 1 && n.id !== "ns-input"; }).map((n) => n.id || n.textContent),
          sideways: [sheet, ...sheet.querySelectorAll(".ns-msgs, .ask-try, .ns-inputbar")].filter((n) => seen(n) && n.scrollWidth > n.clientWidth + 1).map((n) => n.className || n.id),
          chips: parts.filter((n) => n.matches(".ask-try__chip")).length, fresh: box("#ns-newchat"), bar: box(".ns-inputbar"), msgs: box("#ns-msgs"), sheet: room.toJSON(),
          inBar: ["#ask-picture", "#ask-voice", ".ask-ai", "#ns-send"].every((s) => document.querySelector(".ns-inputbar").contains(document.querySelector(s))),
        };
      });
      const start = await look();
      assert.deepEqual([start.out, start.sideways], [[], []], at);
      assert.equal(start.chips, 4, `${at}: four things to try`);
      assert.equal(start.fresh, null, `${at}: no New chat before there is a chat`);
      assert.ok(start.inBar, at);
      if (hash === "#home") continue;
      if (await page.isVisible(".assistant-more")) {
        await page.click(".assistant-more > summary");
        const open = await look();
        assert.ok(Math.abs(open.bar.y - start.bar.y) <= 2, `${at}: what it sends opens over the chat, which stays where it is (${start.bar.y} to ${open.bar.y})`);
        await page.keyboard.press("Escape");
        assert.equal(await page.evaluate(() => document.querySelector(".assistant-more").open), false);
      }
      await page.fill("#ns-input", "Make it a midi");
      await page.click("#ns-send");
      await page.waitForFunction(() => document.querySelector(".ns-inputbar").dataset.turnActive !== "true" && document.querySelectorAll("#ns-msgs .ns-msg.bot").length > 1, null, { timeout: 40000 });
      const talk = await look();
      assert.deepEqual([talk.out, talk.sideways], [[], []], `${at}, talking`);
      assert.equal(talk.chips, 0, `${at}: the suggestions make room`);
      assert.ok(talk.fresh, `${at}: New chat is there now`);
      assert.ok(talk.msgs.height >= 0.5 * Math.min(talk.sheet.height, height), `${at}: the talk has ${Math.round(talk.msgs.height)} of ${Math.round(talk.sheet.height)} px`);
    } finally {
      await page.close();
    }
  }
});

test("browser: on a phone a no-key turn runs the real agents and plays in the workshop", { skip, timeout: 120000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    await page.goto(BASE + "#create", { waitUntil: "load" });
    await page.waitForSelector("#agents-open:visible", { timeout: 30000 });
    await page.fill("#ns-input", "Make it a midi");
    await page.click("#ns-send");
    // the panel covers the chat, under the mannequin, and closes again
    await page.click("#agents-open");
    const [panel, side] = await Promise.all([page.locator("#workshop").boundingBox(), page.locator("#assistant").boundingBox()]);
    assert.ok(Math.abs(panel.width - 390) <= 1 && panel.y >= side.y && await page.isVisible("#stage"), "over the chat, under the mannequin");
    await page.waitForFunction(() => /Midi.*zipped on|zipped on.*Midi/i.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 30000 });
    const tools = await page.evaluate(() => window.__nsweb.trace.events.filter((e) => e.phase === "start" && e.kind === "tool").map((e) => e.tool));
    assert.ok(tools.includes("website_change_outfit"), `the real tools ran: ${tools}`);
    await page.waitForFunction(() => /^(Assistant|Done)/.test(document.querySelector("#workshop .workshop__line").textContent), null, { timeout: 10000 });
    await page.click("#workshop .workshop__close");
    assert.equal(await page.isVisible("#ns-input"), true);
  } finally {
    await page.close();
  }
});

test("Home: fitting the paper doll stops the film and Ask opens the real workshop", { skip, timeout: 90000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(BASE + "#home");
    await page.waitForSelector("#doll[aria-label^='Dress this look']");
    await page.waitForSelector("#frames .loop-frame:nth-child(2).is-on");
    await page.click(".rail .midi");
    assert.equal(await page.textContent("#hero-loop .loop-toggle"), "Play film");
    await page.waitForSelector("#hero-loop.fitting #manual img");
    assert.equal(await page.getAttribute(".rail .midi", "aria-pressed"), "true");
    assert.equal(await page.isVisible("#frames"), false);
    await page.click(".paper-table .undo");
    assert.equal(await page.getAttribute(".rail .midi", "aria-pressed"), "false");
    await page.click("#hero-loop .loop-toggle");
    assert.equal(await page.isVisible("#frames"), true);
    await page.click(".hero-actions [data-ux-ask]");
    await page.waitForSelector("#assistant[data-open] #ns-input");
    await page.fill("#ns-input", "Make it a midi");
    await page.click("#ns-send");
    await page.waitForFunction(() => window.__nsweb.trace.events.some((e) => e.phase === "start" && e.tool === "website_change_outfit"));
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test("Home: motion is optional and a phone can reach Ask without scrolling", { skip, timeout: 60000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  try {
    await page.goto(BASE + "#home");
    await page.waitForSelector("#doll[aria-label^='Dress this look']");
    assert.equal(await page.textContent("#hero-loop .loop-toggle"), "Play film");
    // (the little room draws its first frame before it sets this label)
    await page.waitForFunction(() => document.querySelector("#playroom span").textContent === "Play demo", null, { timeout: 20000 });
    const box = await page.locator("#ask-open").boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 360 && box.y + box.height <= 64);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.tap(".rail .waist");
    assert.equal(await page.getAttribute("#manual img", "src"), "media/paper/camel-mini.webp");
    await page.tap(".paper-table .reverse");
    assert.equal(await page.getAttribute("#manual img", "src"), "media/paper/wine-mini.webp");
    await page.tap("#ask-open");
    await page.waitForSelector("#assistant[data-open] #ns-input");
    for (const selector of ["#ns-input", "#ns-send"]) {
      const field = await page.locator(selector).boundingBox();
      assert.ok(field && field.y >= 0 && field.y + field.height <= 740, selector + " is in view");
    }
  } finally {
    await page.close();
  }
});

test("Ask: one conversation as the home page's pop-up, beside the mannequin in Create, and on a full page", { skip, timeout: 120000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(BASE + "#home");
    await page.waitForSelector("#doll[aria-label^='Dress this look']");
    await page.click(".rail .sleeve");
    await page.click("#ask-open");
    // a pop-up over the page: no workshop in it, and the paper doll's look waits in the studio
    await page.waitForSelector("html[data-fitting='pop'] #assistant[data-open] #ns-input");
    assert.equal(await page.isVisible("#workshop"), false);
    await page.waitForFunction(() => /Long-sleeve top \+ mini/.test(document.querySelector("#chat-look").textContent));
    const stage = await page.locator("#stage").elementHandle();
    const chat = await page.locator("#ns-input").elementHandle();
    await page.fill("#ns-input", "Make it a midi");
    await page.click("#ns-send");
    // dressing the mannequin moves the chat to the studio, where it is seen
    await page.waitForSelector("html[data-fitting='studio'][data-current-view='create'] #agents-open");
    await page.waitForFunction(() => /midi skirt/i.test(document.querySelector("#stage-label, #chat-look").textContent) || /midi/i.test(document.querySelector("#chat-look").textContent));
    await page.waitForFunction(() => /zipped on/i.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""));
    const draft = "Which fabric would work best?";
    await page.fill("#ns-input", draft);
    await page.click("#focus-chat");
    await page.waitForSelector("html[data-current-view='chat'] #return-fitting");
    assert.equal(await page.isVisible("#stage"), false);
    assert.equal(await page.isVisible("#workshop"), false);
    assert.match(await page.textContent(".chat-garment"), /midi skirt/i);
    assert.equal(await page.inputValue("#ns-input"), draft);
    await page.click("#return-fitting");
    await page.waitForSelector("html[data-fitting='studio'] #create #stage");
    assert.ok(await chat.evaluate((el) => el === document.getElementById("ns-input")));
    assert.match(await page.textContent("#ns-msgs"), /Make it a midi/);
    assert.equal(await page.inputValue("#ns-input"), draft);
    // History takes the chat's place beside the same figure; the tab back shows the same chat
    await page.click('.studio-tabs a[data-studio-tab="history"]');
    await page.waitForSelector("html[data-current-panel='history'] #history-list .hist.is-now");
    assert.equal(await page.isVisible("#assistant"), false);
    assert.match(await page.textContent("#history-list .hist.is-now b"), /^Make it a midi$/);
    await page.click('.studio-tabs a[data-studio-tab="chat"]');
    assert.equal(await page.inputValue("#ns-input"), draft);
    assert.ok(await stage.evaluate((el) => el === document.querySelector("#create #stage")));
    assert.ok(await page.evaluate(async () => (await import("./js/app.js")).App.page.modules.some((m) => m.uid === "n-midi")));
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
});

test("AI setups link straight to full-page chat or the studio", { skip, timeout: 90000 }, async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  try {
    await page.goto(BASE + "ai.html");
    await page.click('.ai-routes a[href="./#chat"]');
    await page.waitForSelector("#assistant[data-open] #ns-input");
    assert.equal(await page.isVisible("#stage"), false);
    await page.click("#return-fitting");
    await page.waitForSelector("html[data-fitting='studio'] #create #stage");
    await page.goto(BASE + "ai.html");
    await page.click('.ai-routes a[href="./#create"]');
    await page.waitForSelector("html[data-fitting='studio'] #assistant[data-open] #ns-input");
    assert.ok(await page.isVisible("#stage"));
    await page.goto(BASE + "#chat");
    await page.waitForSelector("#return-fitting");
    await page.goBack();
    await page.waitForSelector("html[data-fitting='studio'] #create #stage");
    assert.equal(await page.locator("#agent-app").count(), 1);
  } finally {
    await page.close();
  }
});

test("Collective: Ask finds actual designs, fits one and exports that piece as a tiled PDF", { skip, timeout: 150000 }, async () => {
  const page = await browser.newPage({viewport:{width:1280,height:900}, reducedMotion:"reduce"});
  try {
    await page.goto(BASE+"?sample=capsule#market"); // with the sample on: the mannequin starts empty without it
    await page.waitForSelector("#mk-grid .mk-card");
    assert.equal(await page.locator("#mk-grid .mk-card").count(),69);
    await page.getByRole("button",{name:"Skirt panels",exact:true}).click();
    // a panel sold by itself is shown in its design's own photograph, with the mini stepped back
    const alone=()=>page.locator('.mk-card .mk-image[data-only="1"]').count();
    assert.equal(await alone(),10);
    await page.locator(".mk-card").first().click();
    await page.waitForSelector("#mk-wear:enabled");
    assert.equal(await page.innerText("#mk-wear"),"Zip onto my mini");
    assert.equal(await page.inputValue("#mk-fabric"),"wool-crepe/ink");
    await page.click('#mk-swatches [aria-label^="Original"]');
    assert.equal(await page.inputValue("#mk-fabric"),"cotton-velvet/garnet");
    await page.click('#mk-swatches [aria-label^="Match mini"]');
    assert.equal(await page.inputValue("#mk-fabric"),"wool-crepe/ink");
    await page.selectOption("#mk-fabric","ponte-roma/plum");
    await page.click("#mk-whole");
    assert.equal(await page.inputValue("#mk-fabric"),"ponte-roma/plum");
    assert.equal(await page.locator("#mk-picture svg").count(),0);
    await page.click("#mk-piece .mk-close");
    await page.getByRole("button",{name:"Zip-on legs",exact:true}).click();
    assert.equal(await alone(),10);
    await page.locator(".mk-card").first().click();
    await page.waitForFunction(()=>document.querySelector("#mk-msg").textContent.includes("shorts"));
    assert.equal(await page.isDisabled("#mk-wear"),true);
    await page.click("#mk-piece .mk-close");
    await page.fill("#mk-query","");
    await page.selectOption("#mk-style","Folk & western");
    await page.selectOption("#mk-filter","group:Independent");
    await page.click('[data-slot="sleeves"]');
    assert.deepEqual(await page.locator(".mk-name strong").allTextContents(),["Poppy field sleeves","Rodeo sleeves"]);
    await page.click(".mk-card");
    await page.waitForSelector("#mk-wear:enabled");
    await page.click(".mk-more summary");
    assert.match(await page.innerText("#mk-styling"),/embroidery/);
    await page.click("#mk-piece .mk-close");
    await page.click(".mk-examples button");
    await page.click("#mk-ask");
    await page.waitForFunction(() => document.querySelector("#ns-input")?.value.includes("Gothic"));
    await page.click("#ns-send");
    await page.waitForFunction(() => document.querySelector("#ns-msgs")?.innerText.includes("Nocturne Lane"));
    assert.ok(await page.locator("#agent-app .ns-w-choice[data-pictured]:visible .mk-image").count(), "the found designs, with their pictures");
    assert.doesNotMatch(await page.innerText("#chat-look"),/Vesper/);
    // the studio keeps the chat and has the colours by the mannequin
    await page.click("#see-create");
    await page.waitForSelector("html[data-fitting='studio'] #fit-colour-open:visible");
    await page.click("#fit-colour-open");
    // "All pieces" (the founder's wish, 27 Dec) and the two pieces: one choice dresses them all, one Undo takes it back
    assert.deepEqual([await page.locator("#fit-piece option").count(),await page.locator("#fit-piece option").first().innerText()],[3,"All pieces"]);
    const pieces = (await page.locator("#fit-piece option").evaluateAll((o) => o.map((x) => x.value))).filter((v) => v!=="all"), cloths = async () => { const all = []; for (const v of pieces) { await page.selectOption("#fit-piece",v); all.push(await page.inputValue("#fit-cloth")); } await page.selectOption("#fit-piece","all"); return all; };
    const before = await cloths();
    if (new Set(before).size>1) assert.match(await page.innerText("#fit-colour-status"),/different fabrics\. Choose one for all of them/);
    await page.click('#fit-swatches [data-key="cotton-poplin/navy"]');
    assert.equal(await page.inputValue("#fit-cloth"),"cotton-poplin/navy");
    assert.equal(await page.inputValue("#fit-piece"),"all");
    assert.deepEqual(await cloths(),pieces.map(() => "cotton-poplin/navy"));
    await page.click("#fit-colour-undo");
    assert.deepEqual(await cloths(),before);
    // the browser's own list of earlier messages stays closed over the message box
    assert.equal(await page.getAttribute("#ns-input","autocomplete"),"off");
    await page.selectOption("#fit-piece","n-tee");
    assert.equal(await page.inputValue("#fit-cloth"),"wool-crepe/pearl");
    await page.click('#fit-palettes [data-palette="espresso"]');
    assert.equal(await page.inputValue("#fit-cloth"),"ponte-roma/vanilla");
    assert.equal(await page.getAttribute('#fit-palettes [data-palette="espresso"]',"aria-pressed"),"true");
    await page.click("#fit-colour-undo");
    assert.equal(await page.inputValue("#fit-cloth"),"wool-crepe/pearl");
    await page.click("#fit-colour .fit-colour-head button");
    await page.fill("#ns-input","Try the first one");
    await page.click("#ns-send");
    await page.waitForFunction(() => document.querySelector("#chat-look").textContent.includes("Vesper"));
    await page.click("#fit-colour-open");
    assert.equal(await page.inputValue("#fit-piece"),"mk-vesper-0");
    assert.equal(await page.inputValue("#fit-cloth"),"ponte-roma/plum");
    await page.click('#fit-swatches [data-key="wool-crepe/ink"]');
    assert.equal(await page.inputValue("#fit-cloth"),"wool-crepe/ink");
    await page.click("#fit-colour-undo");
    assert.equal(await page.inputValue("#fit-cloth"),"ponte-roma/plum");
    await page.click("#fit-colour .fit-colour-head button");
    await page.evaluate(() => { location.hash = "#make"; });
    await page.waitForSelector("#dl-pdf:enabled");
    const option = page.locator("#pattern-pick option").filter({hasText:"Vesper"}).first();
    await page.selectOption("#pattern-pick",await option.getAttribute("value"));
    for (const [size,box] of [["A4","595.275"],["Letter","612"]]) {
      await page.selectOption("#paper",size);
      const [download] = await Promise.all([page.waitForEvent("download"),page.click("#dl-pdf")]);
      assert.match(download.suggestedFilename(),/^szugar-sleeve-/);
      assert.ok(download.suggestedFilename().endsWith(size+".pdf"));
      const pdf = readFileSync(await download.path(),"ascii");
      assert.ok(pdf.startsWith("%PDF-1.4"));
      assert.ok(pdf.includes("/MediaBox [0 0 "+box));
      assert.ok((pdf.match(/\/Plan Do/g)||[]).length>1);
      assert.ok(pdf.includes("5 5 re"));
      assert.ok(pdf.trim().endsWith("%%EOF"));
    }
  } finally { await page.close(); }
});
