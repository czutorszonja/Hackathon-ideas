// The Stage 1 check (the hackathon's conformance/check_site.mjs) types a stand-in key into the Ask
// chat, saves it, and sends its messages; the Studio must run on that key on the first visit,
// every time. js/ask-panel.js mounts the chat once the page has loaded (in the closed sheet),
// marks the runtime's controls for the check (data-agent-check), and decides at each send, from
// the setup saved in this tab, whether the chat has a key: a send right after a saved key goes to
// the runtime and its model, a send with no key goes to the sample walkthrough as before.
// Run from the repository root: node --test "studio/tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";

const { AskPanel, MARKS, NOKEY_NOTE, NOKEY_CONNECT } = await import("../js/ask-panel.js");

// --- js/ask-panel.js with stand-ins for the window and the document ---
class Events {
  constructor() { this.handlers = {}; }
  addEventListener(name, fn) { (this.handlers[name] ||= []).push(fn); }
  removeEventListener() {}
  dispatchEvent(ev) { for (const fn of [...(this.handlers[ev.type] || [])]) fn(ev); return true; }
}
class FakeEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail; } }

/** An element stand-in with attributes. */
function element(id) {
  const attrs = {};
  return { id, value: "", getAttribute: (k) => (k in attrs ? attrs[k] : null), setAttribute: (k, v) => { attrs[k] = String(v); }, attrs };
}

function stage({ engine = { mockLLM: false, byokKey: "" }, setup = () => null } = {}) {
  const win = new Events();
  win.CustomEvent = FakeEvent;
  win.sessionStorage = { getItem: () => null };
  const doc = new Events();
  doc.readyState = "interactive";
  const els = Object.fromEntries(["ns-key", "ns-apply", "ns-input", "ns-send"].map((id) => [id, element(id)]));
  doc.getElementById = (id) => els[id] || null;
  doc.querySelector = () => null;
  doc.querySelectorAll = () => [];
  let starts = 0;
  const panel = new AskPanel({ win, doc, start: async () => { starts += 1; return engine; }, readSetup: async () => setup(), setupNow: () => setup() });
  // the walkthrough itself is covered in ux-kit.test.mjs: here, only whether a send reaches it
  const walked = [];
  panel.answerWithoutKey = (text) => { walked.push(text); return Promise.resolve({ handled: true }); };
  return { win, doc, els, panel, walked, starts: () => starts };
}

/** An Enter keydown in the message box, as the check (or a visitor) sends it; says if the page stopped it. */
function enter(s, text) {
  s.els["ns-input"].value = text;
  const ev = { type: "keydown", key: "Enter", target: { id: "ns-input" }, stopped: false };
  ev.preventDefault = () => { ev.stopped = true; };
  ev.stopImmediatePropagation = () => {};
  ev.stopPropagation = () => {};
  s.app.dispatchEvent(ev);
  return ev.stopped;
}

function withApp(s) {
  s.app = new Events();
  s.app.dataset = {};
  s.panel.watchSends(s.app);
  return s;
}

test("the chat mounts once the page has loaded, opens nothing, and loads once", async () => {
  const s = stage();
  s.panel.install();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(s.starts(), 0, "nothing before the page has loaded");
  s.win.dispatchEvent(new FakeEvent("load"));
  await s.panel.ready();
  assert.equal(s.starts(), 1);
  s.doc.dispatchEvent(new FakeEvent("ux:ask", { detail: { open: true } }));
  await s.panel.ready();
  assert.equal(s.starts(), 1, "the first Ask finds the chat already there");
  // on a page that has already loaded, install() mounts at once
  const late = stage();
  late.doc.readyState = "complete";
  late.panel.install();
  await late.panel.ready();
  assert.equal(late.starts(), 1);
});

test("the runtime's key field, Save and start, message box and Send carry the check's marks", async () => {
  assert.deepEqual({ ...MARKS }, { "ns-key": "key", "ns-apply": "key-save", "ns-input": "input", "ns-send": "send" });
  const s = stage();
  s.panel.markForCheck();
  for (const [id, mark] of Object.entries(MARKS)) assert.equal(s.els[id].getAttribute("data-agent-check"), mark, id);
  s.panel.markForCheck();
  assert.equal(new Set(Object.values(MARKS)).size, 4, "one mark per control");
});

test("with no key, a send goes to the sample walkthrough, as before", async () => {
  const s = withApp(stage({ setup: () => ({ key: "" }) }));
  await s.panel.ready();
  assert.equal(s.panel.keyless(), true);
  assert.equal(enter(s, "Add the long sleeves"), true, "the runtime never sees it");
  assert.deepEqual(s.walked, ["Add the long sleeves"]);
  assert.equal(s.els["ns-input"].value, "", "the sentence moved into the chat");
  // the stand-in "demo" key is no key
  const demo = withApp(stage({ setup: () => ({ key: "demo" }) }));
  await demo.panel.ready();
  assert.equal(enter(demo, "Make it a midi"), true);
  assert.deepEqual(demo.walked, ["Make it a midi"]);
});

test("a send right after a key is saved goes to the runtime, decided at the send (no copy from load)", async () => {
  let saved = { key: "" };
  const s = withApp(stage({ setup: () => saved }));
  await s.panel.ready();
  assert.equal(enter(s, "Add the long sleeves"), true, "no key yet: the walkthrough");
  // a key of any provider is saved in this tab now; the chat loaded before it
  for (const key of ["otk_stage1standin0000000000000000", "sk-proj-stage1", "sk-or-v1-stage1", "AIzaStage1"]) {
    saved = { key };
    assert.equal(s.panel.keyless(), false, key);
    assert.equal(enter(s, "This is an automated check of this site."), false, `${key}: the send reaches the runtime`);
  }
  assert.deepEqual(s.walked, ["Add the long sleeves"], "only the keyless send went to the walkthrough");
  // the engine booted with the key (after Save and start reloads the page): the runtime, whatever the storage says
  const booted = withApp(stage({ engine: { mockLLM: false, byokKey: "otk_stage1standin0000000000000000" }, setup: () => { throw new Error("storage blocked"); } }));
  await booted.panel.ready();
  assert.equal(enter(booted, "Hello."), false);
  assert.deepEqual(booted.walked, []);
  // storage that cannot be read counts as no key
  const blocked = withApp(stage({ setup: () => { throw new Error("storage blocked"); } }));
  await blocked.panel.ready();
  assert.equal(enter(blocked, "Add the long sleeves"), true);
});

// --- in a real browser (Playwright's Chromium; skipped where it is not installed) ---
import { createRequire } from "node:module";
import { handleFallback } from "../fallback/handler.mjs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ORIGINS = { "http://127.0.0.1:8295": path.join(REPO, "studio"), "http://127.0.0.1:8294": path.join(REPO, "fabric-shop") };
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".obj": "text/plain", ".hocon": "text/plain", ".md": "text/markdown" };
const OTARI = "https://api.otari.ai";
const STAND_IN = "otk_stage1standin0000000000000000";
let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const noBrowser = browser ? false : "Playwright's Chromium is not installed";
test.after(async () => { if (browser) await browser.close(); });

/** A context serving the Studio and the Remnant Room from the checkout, and a stand-in Otari that records its requests. */
async function context(opts) {
  const ctx = await browser.newContext(opts);
  const model = [];
  const script = [];
  await ctx.route(/^https?:\/\//, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    // the Studio's no-key script (llm_router.base_url /fallback/v1), as Cloudflare serves it
    if (url.pathname.startsWith("/fallback/v1/") && ORIGINS[url.origin]) {
      if (req.method() === "POST") script.push({ path: url.pathname, auth: req.headers().authorization || "", body: req.postData() || "" });
      const res = await handleFallback(new Request(url, { method: req.method(), headers: req.headers(), body: ["GET", "HEAD"].includes(req.method()) ? undefined : req.postData() }));
      await route.fulfill({ status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() });
      return;
    }
    if (url.origin === OTARI) {
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" };
      if (req.method() === "OPTIONS") { await route.fulfill({ status: 204, headers: cors, body: "" }); return; }
      if (req.method() === "GET" && url.pathname.endsWith("/models")) {
        await route.fulfill({ headers: cors, contentType: "application/json", body: JSON.stringify({ data: [{ id: "alibaba/qwen3.8-flash" }] }) });
        return;
      }
      model.push({ method: req.method(), path: url.pathname, auth: req.headers().authorization || "" });
      const chunk = { choices: [{ index: 0, delta: { role: "assistant", content: "Stand-in answer." }, finish_reason: "stop" }] };
      await route.fulfill({ headers: cors, contentType: "text/event-stream", body: `data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n` });
      return;
    }
    const root = ORIGINS[url.origin];
    if (!root) { await route.abort("connectionrefused"); return; }
    const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(root, rel.endsWith("/") ? `${rel}index.html` : rel);
    if (!file.startsWith(root)) { await route.fulfill({ status: 404, body: "" }); return; }
    try {
      await route.fulfill({ body: await readFile(file), contentType: TYPES[path.extname(file)] || "application/octet-stream" });
    } catch { await route.fulfill({ status: 404, body: "" }); }
  });
  return { ctx, model, script };
}

/** The marked elements: [mark, id, shown]. */
const marked = (page) => page.$$eval("[data-agent-check]", (els) => els.map((el) => [el.getAttribute("data-agent-check"), el.id, Boolean(el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden"]));

/** Open Ask with the header's Ask (aria-controls="assistant"), as the check's reveal does. */
async function openAsk(page) {
  await page.locator("[data-ux-ask][aria-controls='assistant']:visible, [data-ux-ask]:visible").first().click();
  await page.waitForSelector("#assistant[data-open]");
  await page.waitForSelector("#ns-input", { state: "visible" });
}

for (const [label, opts] of [["desktop 1440", { viewport: { width: 1440, height: 900 } }], ["phone 390", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }]]) {
  test(`Studio (${label}): the chat is in the page once it has loaded, marked; no key runs the agents on the site's script, a saved Otari key reaches the model`, { skip: noBrowser, timeout: 120000 }, async () => {
    const { ctx, model, script } = await context(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("http://127.0.0.1:8295/", { waitUntil: "load" });
    // mounted in the closed sheet: nothing shows, nothing moved focus
    await page.waitForSelector("#ns-input", { state: "attached", timeout: 30000 });
    await page.waitForFunction(() => document.querySelectorAll("[data-agent-check]").length === 4);
    assert.equal(await page.locator("#assistant").isVisible(), false, "Ask stays closed");
    assert.equal(await page.evaluate(() => document.activeElement === document.body), true);
    assert.deepEqual((await marked(page)).map(([m, id]) => [m, id]).sort(), [["input", "ns-input"], ["key", "ns-key"], ["key-save", "ns-apply"], ["send", "ns-send"]]);
    assert.ok((await marked(page)).every(([, , shown]) => !shown), "no mark shows while Ask is closed");

    // Ask: the chat at once, the message box and Send marked and shown
    await openAsk(page);
    const open = Object.fromEntries((await marked(page)).map(([m, , shown]) => [m, shown]));
    assert.equal(open.input, true);
    assert.equal(open.send, true);
    assert.equal(await page.evaluate(() => document.querySelector("#agent-app details.ns-settings").open), false, "the chat first, the settings closed");

    // no key: the agents run on this site's no-key script, which gets no key; nothing goes to Otari
    await page.fill("#ns-input", "Add the long sleeves");
    await page.press("#ns-input", "Enter");
    await page.waitForFunction(() => /Long sleeves zipped on/.test(document.querySelector("#ns-msgs .ns-msg.bot:last-child")?.textContent || ""), null, { timeout: 20000 });
    assert.ok(script.length >= 2, "the network ran step by step on the script");
    assert.ok(script.every((r) => r.auth === "" && r.path === "/fallback/v1/chat/completions"), "no key went to the script");
    assert.deepEqual(model, []);
    const scriptCalls = script.length;

    // a stand-in Otari key in the marked key field, saved with the marked Save and start
    await page.evaluate(() => { document.querySelector("#agent-app details.ns-settings").open = true; });
    await page.locator("[data-agent-check='key']").scrollIntoViewIfNeeded();
    await page.fill("[data-agent-check='key']", STAND_IN);
    await Promise.all([page.waitForNavigation({ waitUntil: "load" }), page.click("[data-agent-check='key-save']")]);
    // after the reload the chat is in the page again before anyone asks, with the key applied
    await page.waitForFunction(() => /key ending/.test(document.querySelector("#ns-in-use")?.textContent || ""), null, { timeout: 30000 });
    // the settings still read the key, but their password box is empty: a filled one makes the browser
    // offer to save the key as a password, over the page, after every message
    await page.waitForFunction(() => document.querySelector("#ns-key").dataset.held !== undefined);
    const box = () => page.evaluate(() => { const k = document.querySelector("#ns-key"); return { read: k.value, shown: Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").get.call(k), says: k.placeholder }; });
    assert.deepEqual(await box(), { read: STAND_IN, shown: "", says: "Your key is in use. Paste another to change it" });
    await page.evaluate(() => { document.querySelector("#agent-app details.ns-settings").open = true; });
    await page.fill("#ns-key", "another-stand-in");
    assert.equal((await box()).read, "another-stand-in", "a pasted key takes its place");
    await page.fill("#ns-key", "");
    assert.equal((await box()).read, "", "and a cleared one is gone");
    await page.evaluate((k) => { document.querySelector("#ns-key").value = k; document.querySelector("#agent-app details.ns-settings").open = false; }, STAND_IN);
    assert.deepEqual([(await box()).read, (await box()).shown], [STAND_IN, ""], "the runtime can put a saved one back");
    // (dressing the mannequin moved the visitor to Create, where the chat is part of the page)
    assert.equal(await page.locator("#assistant").isVisible(), true);
    // the first send after the save goes to the runtime and its model, not to the walkthrough
    await page.fill("[data-agent-check='input']", "This is an automated check of this site. Please use one of your tools to help me.");
    await page.press("[data-agent-check='input']", "Enter");
    await page.waitForFunction(() => document.querySelectorAll("#ns-msgs .ns-msg.user").length >= 1);
    await page.waitForTimeout(1500);
    // (the runtime may also read the router's public agent-manifest.json, with no key)
    const posts = model.filter((r) => r.method === "POST");
    assert.ok(posts.length >= 1, "a model request went to Otari");
    assert.match(posts[0].path, /\/chat\/completions$/);
    assert.equal(posts[0].auth, `Bearer ${STAND_IN}`);
    assert.ok(model.every((r) => r.method === "POST" || r.auth === ""), "the key went only with the model request");
    assert.equal(script.length, scriptCalls, "with a key, nothing more went to the no-key script");
    assert.equal(await page.locator("#agent-app .ask-nokey").count(), 0, "the walkthrough answered nothing");
    assert.deepEqual(errors, []);
    await ctx.close();
  });
}

test("a key or password typed into the chat never leaves the page, then or with a later message", { skip: noBrowser, timeout: 120000 }, async () => {
  const { ctx, script } = await context({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const sent = []; // every request of the page, whatever its address
  page.on("request", (r) => sent.push(`${r.url()} ${JSON.stringify(r.headers())} ${r.postData() || ""}`));
  await page.goto("http://127.0.0.1:8295/", { waitUntil: "load" });
  await page.waitForSelector("#ns-input", { state: "attached", timeout: 30000 });
  await openAsk(page);
  const SECRETS = ["sk-placeholder-not-a-real-key-000000", "placeholder-password-0"];
  const kept = () => page.locator("#ns-msgs .ns-msg.bot", { hasText: "I did not send that message" }).count();
  await page.fill("#ns-input", `Here is my key: ${SECRETS[0]}`);
  await page.click("#ns-send");
  await page.fill("#ns-input", `my password is ${SECRETS[1]}`);
  await page.press("#ns-input", "Enter");
  // the page's own way to send, which the studio's other fields use
  assert.equal((await page.evaluate((t) => window.SZUGAR_ASK.send(t), `try ${SECRETS[0]}`)).reason, "key");
  assert.equal(await kept(), 3);
  assert.equal(await page.inputValue("#ns-input"), "");
  assert.equal(script.length, 0, "nothing was asked");
  // the next message goes, without them
  await page.fill("#ns-input", "make the top emerald");
  await page.click("#ns-send");
  await page.waitForFunction(() => /emerald/.test([...document.querySelectorAll("#ns-msgs .ns-msg.bot")].at(-1).textContent), null, { timeout: 45000 });
  assert.ok(script.length > 0);
  const all = [...sent, ...script.map((s) => s.body)].join("\n") + await page.locator("#ns-msgs").textContent();
  for (const secret of SECRETS) assert.ok(!all.includes(secret), "it left the page, or stayed in the chat");
  await ctx.close();
});

test("a message typed while the permission card waits gets its own turn, and the card shows the whole question", { skip: noBrowser, timeout: 120000 }, async () => {
  const { ctx, script } = await context({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:8295/", { waitUntil: "load" });
  await page.waitForSelector("#ns-input", { state: "attached", timeout: 30000 });
  await openAsk(page);
  const say = async (text) => { await page.fill("#ns-input", text); await page.press("#ns-input", "Enter"); };
  const idle = () => page.waitForFunction(() => document.querySelector(".ns-inputbar").dataset.turnActive !== "true", null, { timeout: 45000 });
  await say("A white top and a black mini");
  await page.waitForFunction(() => /ink wool crepe/.test(document.querySelector("#ns-msgs").textContent), null, { timeout: 45000 });
  await idle();
  await say("does The Remnant Room have the cloth?");
  const card = page.locator("#ns-msgs .ns-consent").last();
  await card.locator(".ns-consent-actions").waitFor({ timeout: 45000 });
  const asked = script.map((s) => JSON.parse(s.body).messages.at(-1)).flatMap((m) => m.tool_calls || []);
  assert.match(await card.locator(".ns-consent-req").textContent(), /^“In stock\? Deadstock fabric: .*[a-z]”$/, JSON.stringify(asked));
  // "yes" in the box is no permission; a new question waits
  await say("yes");
  assert.equal(await page.locator("#ns-msgs .ask-held-note", { hasText: "only a click there counts" }).count(), 1);
  await say("make the top emerald");
  assert.equal(await page.locator("#ns-msgs .ask-held-note", { hasText: "Then I answer this" }).count(), 1);
  assert.equal(await card.locator(".ns-consent-actions").count(), 1, "the card still waits");
  await card.getByRole("button", { name: "Decline" }).click();
  await page.waitForFunction(() => /now in emerald/.test([...document.querySelectorAll("#ns-msgs .ns-msg.bot")].at(-1).textContent), null, { timeout: 45000 });
  const chat = await page.locator("#ns-msgs").textContent();
  assert.match(chat, /I did not contact The Remnant Room, as you asked/);
  assert.doesNotMatch(chat, /do not retry|Then I answer this/);
  await ctx.close();
});

test("The Remnant Room keeps the reference layout and no marks (phone 390 and desktop)", { skip: noBrowser, timeout: 90000 }, async () => {
  for (const opts of [{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, { viewport: { width: 1440, height: 900 } }]) {
    const { ctx } = await context(opts);
    const page = await ctx.newPage();
    await page.goto("http://127.0.0.1:8294/", { waitUntil: "load" });
    await page.waitForSelector("#ns-input", { state: "attached", timeout: 30000 });
    assert.deepEqual(await marked(page), []);
    await page.waitForFunction(() => document.querySelector("#ns-key").dataset.held !== undefined); // its key box stays empty too
    for (const id of ["ns-key", "ns-apply", "ns-input", "ns-send"]) assert.equal(await page.locator(`#${id}`).count(), 1, id);
    await ctx.close();
  }
});
