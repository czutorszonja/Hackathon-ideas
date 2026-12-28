// The chat as the only way to design (25 Dec 2026): History keeps every chat with its design
// (js/history.js), pictures and voice go into the message box (js/chat-tools.js, js/picture-note.js),
// and one size runs through the whole site (js/shown-size.js, the marketplace's "Shown on" list).
// The browser part runs the site with its own no-key script, as a visitor without a key meets it.
// Run from the repository root: node --test studio/tests/chat-history.test.mjs
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { handleFallback } from "../fallback/handler.mjs";
import { armsOut } from "../js/apart.js";
import { HistoryStore, MAX_CHATS, readTurn, titleOf, whenOf } from "../js/history.js";
import { ChatTools, heard, speechLanguage } from "../js/chat-tools.js";
import { PICTURE_BY_WORDS, PICTURE_NO_KEY, hasPictureNote, pictureNote, withoutPictureNote } from "../js/picture-note.js";
import { CHART, isShaped, shownSize, sizeOption } from "../js/shown-size.js";
import { SIZE_MARKS } from "../js/size-marks.js";
import { MARKS } from "../js/piece-marks.js";
import { pieces } from "../js/collective-data.js";
import { StudioPage } from "../js/app.js";
import { lookup, tryPiece } from "../js/collective.js";
import { buildOutfit } from "../js/garment-mesh.js";
import { spanOf } from "../js/grade.js";
import { mannequinProfile } from "../js/mannequin.js";

const STUDIO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ---------- what is kept ----------
/** localStorage with room for `room` characters. */
function storage(room = Infinity) {
  const m = new Map();
  return {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null, removeItem: (k) => { m.delete(k); },
    setItem: (k, v) => { const used = [...m].reduce((n, [a, b]) => n + (a === k ? 0 : b.length), 0); if (used + v.length > room) throw new Error("QuotaExceededError"); m.set(k, v); },
  };
}
const entry = (id, at, extra = {}) => ({ id, at, turns: [], ...extra });

test("history: entries come newest first, the oldest make way at the limit and when the browser is full", () => {
  const s = new HistoryStore(storage());
  for (let i = 0; i < MAX_CHATS + 3; i += 1) assert.equal(s.save(entry(`c${i}`, i)), true);
  assert.equal(s.all().length, MAX_CHATS);
  assert.equal(s.all()[0].id, `c${MAX_CHATS + 2}`);
  assert.equal(s.get("c0"), null, "the oldest is gone");
  s.remove("c5");
  assert.equal(s.get("c5"), null);
  const small = new HistoryStore(storage(700));
  for (let i = 0; i < 4; i += 1) assert.equal(small.save(entry(`f${i}`, i, { look: "x".repeat(200) })), true, `f${i} finds room`);
  assert.ok(small.all().length < 4 && small.get("f3"), "older ones made room for the newest");
  assert.equal(small.save(entry("big", 9, { look: "x".repeat(900) })), false, "one too big for the browser is said so");
  assert.deepEqual(new HistoryStore(null).all(), [], "no storage, no history, no error");
  const torn = storage(); torn.setItem("szugar-chat-v1:bad", "{not json"); torn.setItem("other", "1");
  assert.deepEqual(new HistoryStore(torn).all(), []);
});

test("history: a turn shows the words and the card, never the machinery; the title is the visitor's first words", () => {
  assert.equal(readTurn({ role: "user", content: "Browser action receipts (1): …" }), null);
  const card = readTurn({ role: "assistant", content: 'Here it is.\n\nCRUSE presentation turn: t1\n```cruse-ui\n{"components":[{"kind":"choice"}]}\n```' });
  assert.deepEqual(card, { who: "bot", text: "Here it is.", card: { components: [{ kind: "choice" }] } });
  assert.deepEqual(readTurn({ role: "user", content: 'Allow\n\nCRUSE interaction: {"a":1}' }), { who: "user", text: "Allow", card: null });
  assert.equal(readTurn({ role: "user", content: `Like this ${pictureNote([1])}` }).text, "Like this");
  assert.equal(titleOf([{ role: "assistant", content: "Hello" }, { role: "user", content: "A  warm\nwinter dress" }]), "A warm winter dress");
  const long = titleOf([{ role: "user", content: "I like colourful clothes that make me feel like a sun goddess, but it is winter, so warm" }]);
  assert.ok(long.length <= 71 && /\S…$/.test(long), long);
  assert.equal(titleOf([], "Flared skirt"), "Flared skirt");
  assert.equal(titleOf([]), "New chat");
  const now = new Date(2026, 11, 25, 15, 0).getTime();
  assert.equal(whenOf(new Date(2026, 11, 25, 9, 5).getTime(), now), "Today, 09:05");
  assert.equal(whenOf(new Date(2026, 11, 24, 23, 59).getTime(), now), "Yesterday, 23:59");
  assert.match(whenOf(new Date(2026, 11, 3, 8, 0).getTime(), now), /^3 Dec, 08:00$/);
});

// ---------- pictures and voice ----------
test("pictures: only a note goes with the message, and it never shows", () => {
  assert.equal(pictureNote([]), "");
  assert.equal(pictureNote([2]), "(With my reference picture 2.)");
  assert.equal(pictureNote([1, 2, 3]), "(With my reference pictures 1, 2 and 3.)");
  for (const n of [[1], [1, 2], [1, 2, 3]]) { const t = `This neckline, shorter ${pictureNote(n)}`; assert.ok(hasPictureNote(t)); assert.equal(withoutPictureNote(t), "This neckline, shorter"); }
  assert.equal(hasPictureNote("a dress (with pockets)"), false);
  assert.doesNotMatch(readFileSync(path.join(STUDIO, "js/chat-tools.js"), "utf8"), /fetch\(|XMLHttpRequest|sendBeacon/, "the chat's tools send nothing anywhere");
});

test("voice: settled and changing words are told apart; English first, else the visitor's language", () => {
  const r = (transcript, isFinal) => Object.assign([{ transcript }], { isFinal });
  assert.deepEqual(heard([r("a navy dress", true), r(" with puff", false)]), { done: "a navy dress", now: "with puff" });
  assert.equal(speechLanguage({ languages: ["hu-HU", "en-US"], language: "hu-HU" }), "en-US");
  assert.equal(speechLanguage({ languages: ["hu-HU"], language: "hu-HU" }), "hu-HU");
  assert.equal(speechLanguage({}), "en-GB");
});

test("the visitor's own AI cannot read pictures: said once in the chat; without a key the answer itself says it", () => {
  const page = { references: { vision: "unknown", refusedKey: null } };
  const tools = Object.assign(Object.create(ChatTools.prototype), { page, seen: undefined, said: [], say(t) { this.said.push(t); } });
  const now = (vision, refusedKey = null) => { page.references = { vision, refusedKey }; tools.sayVision(); };
  now("unsupported"); assert.deepEqual(tools.said, []);
  now("ok"); now("unsupported", "k"); now("unsupported", "k");
  assert.deepEqual(tools.said, ["The AI model you chose cannot read pictures. Pick another one under the message box, or say what you like in them."]);
  now("error"); assert.match(tools.said[1], /^Your AI could not read the pictures just now\./);
});

// ---------- one size for every picture ----------
test("the pictures' size: the studio's mannequin, a said size (rounded up between two), or the nearest by measure", () => {
  const on = (say) => { const p = new StudioPage(); if (say) assert.equal(p.describeBody(say).ok, true, say); return [shownSize(p), isShaped(p)]; };
  assert.deepEqual(CHART, [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26]);
  assert.deepEqual(on(""), [null, false]);
  assert.deepEqual(on("UK 14"), [14, false]);
  assert.deepEqual(on("US 10"), [14, false]);
  assert.deepEqual(on("UK 13"), [14, false]);
  assert.deepEqual(on("UK 14, pear shape"), [14, true], "a shape is drawn when a design is opened");
  assert.equal(on("bust 100, waist 82, hips 108")[1], true);
  assert.equal(sizeOption(14), "UK 14 · US 10 · EU 42");
  assert.equal(shownSize(null), null);
});

test("every design has its picture on every size, with the numbers of a two-piece design in place", () => {
  const sheets = [...new Set(pieces.map((d) => d.sheet || "editions"))];
  const pairs = pieces.filter((d) => MARKS[d.id]?.worn?.marks?.length > 1).map((d) => d.id).sort();
  assert.ok(pairs.length > 5);
  for (const uk of CHART) {
    let size = 0;
    for (const sheet of sheets) {
      const file = path.join(STUDIO, `media/collective/uk${uk}/${sheet}.webp`);
      assert.ok(existsSync(file), file);
      size += statSync(file).size;
    }
    assert.ok(size < 2.5e6, `UK ${uk}: ${Math.round(size / 1024)} KB`);
    assert.deepEqual(Object.keys(SIZE_MARKS[uk]).sort(), pairs, `UK ${uk}`);
    for (const m of Object.values(SIZE_MARKS[uk])) for (const v of m.marks.flat()) assert.ok(v > 0 && v < 1);
  }
});

test("a sleeve keeps its length in the pictures on every size: the arms stand far enough out for a full one to hang between arm and hip", () => {
  assert.equal(armsOut(93), 20); // the studio's mannequin
  assert.equal(armsOut(150), 30); // as on the stage
  for (const id of ["vault", "citron", "cherry"]) for (const say of ["UK 14", "UK 18", "UK 22", "UK 26", "UK 26, pear shape"]) {
    const p = new StudioPage(); p.loadSample("capsule", { fitting: true }); assert.equal(p.describeBody(say).ok, true);
    assert.equal(tryPiece(p, id, lookup(id).fabric).ok, true);
    const body = { ...p.measurements, heightCm: p.measurements.height, ...p.figure };
    const long = (pose) => { const profile = mannequinProfile({ ...body, ...pose }); return spanOf(buildOutfit(p.previewDrafts(), profile, { display: "luxe" }).modules.find((m) => m.kind === "sleeve"))[0]; };
    const stage = long({}), shot = long({ armAngleDeg: armsOut(body.hip), armFwdDeg: 0 });
    assert.ok(Math.abs(shot - stage) < 0.6, `${id}, ${say}: ${stage.toFixed(1)} cm on the stage, ${shot.toFixed(1)} cm in the picture`);
  }
});

// ---------- in a browser ----------
let chromium = null;
try { chromium = createRequire(import.meta.url)("playwright").chromium; } catch { /* not installed */ }
let browser = null;
if (chromium) { try { browser = await chromium.launch(); } catch { browser = null; } }
const skip = browser ? false : "Playwright's Chromium is not installed";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".avif": "image/avif", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const asked = []; // what reached the site's own script
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const chunks = []; for await (const c of req) chunks.push(c);
  if (url.pathname.startsWith("/fallback/v1/")) {
    asked.push(Buffer.concat(chunks).toString());
    const out = await handleFallback(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
    res.writeHead(out.status, { "content-type": out.headers.get("content-type") || "application/json" }); res.end(Buffer.from(await out.arrayBuffer())); return;
  }
  const file = path.join(STUDIO, decodeURIComponent(url.pathname === "/" ? "/index.html" : url.pathname));
  if (!file.startsWith(STUDIO) || !existsSync(file) || !statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" }); res.end(readFileSync(file));
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
test.after(async () => { if (browser) await browser.close(); server.close(); });

async function open(where = "#create", viewport = { width: 1280, height: 860 }) {
  const context = await browser.newContext({ viewport, reducedMotion: "reduce" });
  await context.addInitScript(() => {
    window.SpeechRecognition = class { start() { window.__rec = this; } stop() { this.onend && this.onend(); } };
  });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + where);
  return { context, page, errors };
}
const chatReady = (page) => page.waitForFunction(() => window.SZUGAR_ASK?._panel.engine && document.querySelector("#ask-tools"), null, { timeout: 40000 });
async function say(page, words) {
  await page.fill("#ns-input", words);
  await page.click("#ns-send");
  await answered(page);
}
async function answered(page) {
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive === "true", null, { timeout: 8000 }).catch(() => {});
  await page.waitForFunction(() => document.querySelector(".ns-inputbar")?.dataset.turnActive !== "true", null, { timeout: 60000 });
}
const worn = (page) => page.evaluate(async () => { const { App } = await import("./js/app.js"); return App.page.modules.map((m) => m.kind); });
const users = (page) => page.locator("#ns-msgs .ns-msg.user").allTextContents();

test("a chat and its design outlive a visit to the marketplace and a reload; History opens, continues and deletes them", { skip, timeout: 240000 }, async () => {
  const { context, page, errors } = await open();
  await chatReady(page);
  await say(page, "I'm UK 14, I like colourful clothes, but it is winter, so I want it to be warm");
  const first = await worn(page);
  assert.ok(first.length > 0, "a size and a wish get a design");
  // away to the marketplace: every picture is on that size; back again: the chat and the design are there
  await page.click('.site-nav a[href="#market"]');
  await page.waitForFunction(() => document.querySelector("#mk-size")?.value === "14" && document.querySelector('.mk-image[data-uk="14"]'), null, { timeout: 30000 });
  await page.goto(`${BASE}?again#create`);
  await chatReady(page);
  await page.waitForFunction(() => document.querySelectorAll("#ns-msgs .ns-msg.user").length === 1, null, { timeout: 20000 });
  assert.deepEqual(await worn(page), first);
  await say(page, "Make it shorter");
  assert.equal((await users(page)).length, 2, "the chat goes on");
  // the founder, 28 Dec: "the chat and the information in the chat blends in too much to the chat box"
  const layers = await page.evaluate(() => {
    const rgb = (e, k) => getComputedStyle(e)[k].match(/[\d.]+/g).slice(0, 3).map(Number), light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const against = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }, one = (s) => document.querySelector(`#ns-msgs ${s}`);
    const under = rgb(document.getElementById("ns-msgs"), "backgroundColor"), bot = one(".ns-msg.bot:not(.ns-consent, .ns-private-note)"), me = one(".ns-msg.user");
    return { answer: against(rgb(bot, "backgroundColor"), under), mine: against(rgb(me, "backgroundColor"), under), answerWords: against(rgb(bot, "color"), rgb(bot, "backgroundColor")), myWords: against(rgb(me, "color"), rgb(me, "backgroundColor")) };
  });
  assert.ok(layers.answer > 1.3 && layers.mine > 5, `answers and messages stand apart from the box behind them: ${JSON.stringify(layers)}`);
  assert.ok(layers.answerWords > 7 && layers.myWords > 7, `and are easy to read: ${JSON.stringify(layers)}`);
  // a new chat: an empty mannequin of the same size
  await page.click('.studio-tabs a[data-studio-tab="history"]');
  await page.click("#history-new");
  await page.waitForFunction(() => location.hash === "#create" && !document.querySelector("#ns-msgs .ns-msg.user"));
  assert.deepEqual(await worn(page), []);
  assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.body.uk), 14);
  await say(page, "Design me a party dress in emerald velvet");
  await page.click('.studio-tabs a[data-studio-tab="history"]');
  await page.waitForFunction(() => document.querySelectorAll("#history-list .hist").length === 2);
  const titles = await page.locator("#history-list .hist b").allTextContents();
  assert.match(titles[0], /^Design me a party dress/); assert.match(titles[1], /^I'm UK 14, I like colourful/);
  // open the first again, and carry on
  await page.click("#history-list .hist:nth-child(2) [data-open-chat]");
  await page.waitForFunction(() => location.hash === "#create" && document.querySelectorAll("#ns-msgs .ns-msg.user").length === 2);
  assert.ok((await worn(page)).length > 0);
  await say(page, "Add long sleeves");
  assert.equal((await users(page)).length, 3);
  assert.ok((await worn(page)).includes("sleeve"));
  // its sewing patterns again
  await page.click('.studio-tabs a[data-studio-tab="history"]');
  await page.click("#history-list .hist.is-now [data-chat-patterns]");
  await page.waitForFunction(() => document.documentElement.dataset.currentPanel === "make");
  // delete the other one, and take that back
  await page.evaluate(() => { location.hash = "#history"; });
  await page.click("#history-list .hist:not(.is-now) [data-delete-chat]");
  await page.waitForFunction(() => document.querySelectorAll("#history-list .hist").length === 1);
  await page.click("[data-undo-delete]");
  await page.waitForFunction(() => document.querySelectorAll("#history-list .hist").length === 2);
  assert.deepEqual(errors, []);
  await context.close();
});

test("\"I'm looking for…\": the same chat goes on over the marketplace, or in the studio while the design is made", { skip, timeout: 180000 }, async () => {
  for (const viewport of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
    const { context, page, errors } = await open("#create", viewport);
    await chatReady(page);
    const pick = async (title) => { await page.locator("#agent-app .ns-w-choice", { hasText: title }).last().click(); await answered(page); };
    const isOpen = () => page.evaluate(() => document.querySelector("#assistant").hasAttribute("data-open"));
    await say(page, "I'm looking for a hippie skirt");
    assert.deepEqual(await worn(page), [], "asked first, nothing made yet");
    await pick("See the marketplace");
    assert.equal(await page.evaluate(() => location.hash), "#market");
    assert.ok(await isOpen(), "the chat stays open over the marketplace");
    assert.equal((await users(page)).length, 2, "the same chat");
    assert.match(await page.locator("#market").innerText(), /Sirocco/, "the page shows the same matches");
    await say(page, "I'm looking for something for a summer wedding");
    await pick("Create my own");
    assert.equal(await page.evaluate(() => location.hash), "#create");
    assert.equal((await users(page)).length, 4, "still the same chat");
    assert.ok((await worn(page)).length > 1, "the design is on the mannequin");
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("pictures dropped into the chat stay in the browser; without a key the assistant says it cannot see them; Speak types", { skip, timeout: 180000 }, async () => {
  const { context, page, errors } = await open();
  await chatReady(page);
  asked.length = 0;
  const still = readFileSync(path.join(STUDIO, "media/hero/stills/tee-mini-400.webp")).toString("base64");
  const drop = await page.evaluateHandle((b64) => { const d = new DataTransfer(); d.items.add(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], "mine.webp", { type: "image/webp" })); return d; }, still);
  // looked at in the same moment: the hint hides 0.3 s after the last dragover, sooner than a busy computer answers
  assert.equal(await page.evaluate((d) => { document.querySelector(".ws-stage").dispatchEvent(new DragEvent("dragover", { bubbles: true, cancelable: true, dataTransfer: d })); return document.querySelector(".ask-drop").checkVisibility(); }, drop), true);
  await page.dispatchEvent(".ws-stage", "drop", { dataTransfer: drop });
  await page.waitForFunction(() => document.querySelectorAll("#ask-tray img").length === 1);
  await page.click("#ns-send");
  await answered(page);
  assert.equal(await page.isHidden("#ask-tray"), true, "it went with the message");
  assert.equal(await page.locator("#ns-msgs .ns-msg.user .ask-sent img").count(), 1, "the bubble shows the picture");
  assert.doesNotMatch((await users(page)).join(" "), /With my reference/);
  assert.ok((await page.textContent("#ns-msgs")).includes(PICTURE_NO_KEY.slice(0, 40)));
  // speaking fills the box and sends nothing by itself
  await page.click("#ask-voice");
  await page.evaluate(() => window.__rec.onresult({ results: [Object.assign([{ transcript: "A navy dress with puff sleeves" }], { isFinal: true })] }));
  assert.equal(await page.inputValue("#ns-input"), "A navy dress with puff sleeves");
  assert.equal(await page.getAttribute("#ask-voice", "aria-pressed"), "true");
  await page.click("#ask-voice");
  assert.equal((await users(page)).length, 1);
  // with a picture and words, the words are designed
  await page.setInputFiles("#ask-picture-file", path.join(STUDIO, "media/hero/stills/tee-mini-780.webp"));
  await page.waitForFunction(() => document.querySelectorAll("#ask-tray img").length === 1);
  await page.click("#ns-send");
  await answered(page);
  assert.ok((await page.textContent("#ns-msgs")).includes(PICTURE_BY_WORDS.slice(0, 40)));
  assert.ok((await worn(page)).length > 0);
  assert.ok(asked.length > 0 && !asked.some((b) => /data:image|base64/.test(b)), "no picture reached the site's script");
  assert.deepEqual(errors, []);
  await context.close();
});

test("the marketplace's \"Shown on\" list puts every picture on one size, on a phone too, and keeps it", { skip, timeout: 180000 }, async () => {
  for (const viewport of [{ width: 1280, height: 860 }, { width: 390, height: 844 }]) {
    const { context, page, errors } = await open("#market", viewport);
    await page.waitForFunction(() => document.querySelectorAll("#mk-size option").length === 13 && document.querySelector(".mk-image[data-view=worn]"), null, { timeout: 30000 });
    assert.equal(await page.inputValue("#mk-size"), "", "the studio's own mannequin first");
    assert.equal(await page.locator(".mk-image[data-uk]").count(), 0);
    await page.selectOption("#mk-size", "18");
    await page.waitForFunction(() => { const all = [...document.querySelectorAll("#mk-grid .mk-image[data-view=worn]")]; return all.length && all.every((n) => n.dataset.uk === "18" && /uk18\//.test(n.style.backgroundImage)); }, null, { timeout: 30000 });
    assert.equal(await page.evaluate(async () => (await import("./js/app.js")).App.page.body.uk), 18, "the figure in Create is the same size");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scroll at ${viewport.width}`);
    // it is still that size in a new tab
    const again = await context.newPage();
    await again.goto(`${BASE}#market`);
    await again.waitForFunction(() => document.querySelector("#mk-size")?.value === "18" && document.querySelector('.mk-image[data-uk="18"]'), null, { timeout: 30000 });
    await again.selectOption("#mk-size", "");
    await again.waitForFunction(() => !document.querySelector(".mk-image[data-uk]"));
    assert.deepEqual(errors, []);
    await context.close();
  }
});

test("the divider's arrow keys give the mannequin or the chat more room, with less movement asked for too", { skip, timeout: 60000 }, async () => {
  const { context, page, errors } = await open("#create", { width: 1440, height: 810 });
  await chatReady(page);
  const bar = page.locator("#studio-split"), at = async () => (await bar.boundingBox()).x, was = await at();
  await bar.press("ArrowRight"); await bar.press("ArrowRight");
  const wide = await at(); assert.ok(wide > was + 60, `the mannequin's side grew: ${was} to ${wide}`);
  await bar.press("ArrowLeft"); assert.ok(await at() < wide - 30, "and back");
  assert.deepEqual(errors, []); await context.close();
});

test("less movement asked for in the middle of a visit: the figure stands still, also after the next change", { skip, timeout: 90000 }, async () => {
  const { context, page, errors } = await open();
  await page.emulateMedia({ reducedMotion: "no-preference" }); await page.reload(); await chatReady(page);
  const motion = () => page.evaluate(async () => (await import("./js/app.js")).App.page.preview.motion);
  assert.notEqual(await motion(), "still", "it moves to begin with");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(async () => (await import("./js/app.js")).App.page.preview.motion === "still", null, { timeout: 8000 });
  await say(page, "wear the crew top"); assert.equal(await motion(), "still");
  assert.deepEqual(errors, []); await context.close();
});

test("the marketplace restyles only the pictures in the window: one scrolled past waits until it is back", { skip, timeout: 120000 }, async () => {
  const { context, page, errors } = await open("#create");
  await chatReady(page); // the stage draws them
  await page.click('.site-nav a[href="#market"]');
  await page.fill("#mk-query", "green sleeves"); await page.press("#mk-query", "Enter");
  await page.waitForFunction(() => document.querySelectorAll("#mk-grid .mk-image").length > 12, null, { timeout: 20000 });
  // straight past the first cards, before any of them is drawn
  await page.evaluate(() => { window.__drawn = []; new MutationObserver((all) => { for (const m of all) if (m.target.classList.contains("is-styled")) { const r = m.target.getBoundingClientRect(); window.__drawn.push(r.bottom > -80 && r.top < innerHeight + 80); } }).observe(document.querySelector("#mk-grid"), { subtree: true, attributes: true, attributeFilter: ["class"] }); });
  for (const share of [0.2, 0.4, 0.6]) { await page.evaluate((x) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * x), share); await page.waitForTimeout(150); }
  await page.waitForFunction(() => window.__drawn.length > 0, null, { timeout: 40000 });
  await page.waitForTimeout(2500);
  const far = await page.evaluate(() => window.__drawn);
  assert.ok(far.every(Boolean), `only pictures in the window were drawn: ${far.filter((x) => !x).length} of ${far.length} were not`);
  const before = far.length;
  await page.evaluate(() => scrollTo(0, 500));
  await page.waitForFunction((n) => window.__drawn.length > n, before, { timeout: 40000 });
  assert.deepEqual(errors, []); await context.close();
});
