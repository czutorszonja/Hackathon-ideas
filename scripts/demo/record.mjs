// Plays the demo on the live site in a real browser window, at a steady pace, and records the
// screen with ffmpeg. The founder explains it in their own voice: live with --mic, or afterwards
// with --add-voice. How to use it: .claude/skills/demo-ready/SKILL.md.
//
//   node scripts/demo/record.mjs --rehearse            play it, record nothing
//   node scripts/demo/record.mjs --out demo.mp4        play it and record the screen
//   node scripts/demo/record.mjs --out demo.mp4 --mic "Microphone (Realtek Audio)"
//   (--still asks the site for less movement once the Home film and the robots have played: for a computer that draws the 3D slowly)
//   node scripts/demo/record.mjs --add-voice voice.m4a --to demo.mp4 --out final.mp4
//
// Every take opens a clean browser, so it does not know the AI key you saved in your own one. To
// film with your own AI, keep a separate browser for the demo and give it your key once:
//   node scripts/demo/record.mjs --set-up              opens it on AI setup; you type the key yourself
//   node scripts/demo/record.mjs --with-my-ai --rehearse
//   node scripts/demo/record.mjs --with-my-ai --out demo.mp4
// The key stays in that browser's folder (--profile <folder>, or szugar-demo-browser in your home
// folder). This program never reads it: it only looks whether a setup is saved, and its model's name.
// In every take without --mic, long waits are marked "sped up" on the picture and then shortened, into
// demo-short.mp4.
//
// What is said is the founder's own and stays out of this public project: --words <file> prints it step
// by step and says when a line is too long for its step (words.mjs). --end-note "<a line>" puts a line
// on the last picture, such as where to write to; --no-notes leaves the short captions out.
//
// Needs playwright-core and ffmpeg-static (npm install --prefix <folder> playwright-core ffmpeg-static;
// give the folder with --tools), and Google Chrome or Microsoft Edge.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STEPS } from "./steps.mjs";
import { wordsFor } from "./words.mjs";
import { MIN_WAIT, durationOf, savedBy, shorten, whenShort } from "./shorten.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, or = null) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : or);
const URL0 = value("url", "https://szugar-studio.pages.dev/");
const OUT = value("out");
const MIC = value("mic");
const SHORT = OUT && OUT.replace(/(\.\w+)?$/, "-short.mp4"); // the take with its waits shortened
const SCREEN = value("screen", process.platform === "darwin" ? "1" : process.env.DISPLAY || ":0.0");
const LIMIT = 118; // seconds; judges stop watching at 120
const MY_AI = flag("with-my-ai");
const CUT = !MIC; // waits are marked on the picture and shortened afterwards, unless the voice is recorded with it
const PROFILE = path.resolve(value("profile", path.join(homedir(), "szugar-demo-browser")));
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const KEEP = ["nsweb-byok-profiles-v1", "szugar-ai-efforts-v1"]; // the saved AI setups (runtime/byok.js, js/provider-bridge.js)

const inRepo = path.relative(REPO, PROFILE);
if ((MY_AI || flag("set-up")) && !inRepo.startsWith("..") && !path.isAbsolute(inRepo)) { console.error("Keep the demo browser outside the project folder: it holds your key."); process.exit(1); }

const tools = createRequire(path.join(path.resolve(value("tools", ".")), "package.json"));
const need = (name) => { try { return tools(name); } catch { return null; } };
const playwright = need("playwright-core") || need("playwright");
if (!playwright && !flag("add-voice")) { console.error("playwright-core is missing. Install it in a folder and give that folder with --tools."); process.exit(1); }
const FFMPEG = value("ffmpeg") || need("ffmpeg-static") || "ffmpeg";

/** What ffmpeg reads on this computer: the screen, and the microphone when one is named. */
function inputs() {
  const rate = ["-framerate", "30", "-thread_queue_size", "1024"];
  if (process.platform === "win32") return [...rate, "-f", "gdigrab", "-draw_mouse", "0", "-i", "desktop", ...(MIC ? ["-thread_queue_size", "1024", "-f", "dshow", "-i", `audio=${MIC}`] : [])];
  if (process.platform === "darwin") return [...rate, "-f", "avfoundation", "-capture_cursor", "0", "-i", `${SCREEN}:${MIC || "none"}`];
  return [...rate, "-f", "x11grab", "-draw_mouse", "0", ...(value("size") ? ["-video_size", value("size")] : []), "-i", SCREEN, ...(MIC ? ["-f", "pulse", "-i", MIC] : [])];
}

function startRecording(file) {
  const p = spawn(FFMPEG, ["-y", "-hide_banner", "-loglevel", "warning", ...inputs(), "-vf", "scale=-2:'min(1080,ih)',format=yuv420p", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", ...(MIC ? ["-c:a", "aac", "-b:a", "192k"] : []), "-movflags", "+faststart", file], { stdio: ["pipe", "inherit", "pipe"] });
  let said = ""; p.stderr.on("data", (d) => { said += d; });
  const ended = new Promise((done) => { p.on("error", (e) => done(`ffmpeg did not start: ${e.message}`)); p.on("exit", (code) => done(code === 0 || code === 255 ? "" : said.trim().slice(-600) || `ffmpeg stopped with code ${code}`)); });
  return { ended, stop: () => { p.stdin.write("q"); return ended; } };
}

/** A pointer the recording can see: the real one is not drawn when a script moves it. */
const POINTER = () => {
  if (window.top !== window) return;
  const make = () => {
    const dot = document.createElement("div"); dot.setAttribute("aria-hidden", "true");
    dot.style.cssText = "position:fixed;left:-60px;top:-60px;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;background:rgba(97,36,44,.32);border:2px solid #61242c;box-shadow:0 0 0 2px rgba(255,255,255,.75);z-index:2147483647;pointer-events:none;transition:transform .15s";
    document.documentElement.append(dot);
    addEventListener("mousemove", (e) => { dot.style.left = `${e.clientX}px`; dot.style.top = `${e.clientY}px`; }, true);
    addEventListener("mousedown", () => { dot.style.transform = "scale(.6)"; }, true);
    addEventListener("mouseup", () => { dot.style.transform = ""; }, true);
  };
  if (document.documentElement && document.body) make(); else addEventListener("DOMContentLoaded", make, { once: true });
};

/** Says on the picture that a wait is sped up: it is there for exactly the part that shorten.mjs plays faster. */
const MARK = (words) => {
  let m = document.getElementById("demo-sped-up");
  if (!words) { if (m) m.remove(); return; }
  if (m) return;
  m = document.createElement("div"); m.id = "demo-sped-up"; m.setAttribute("aria-hidden", "true"); m.textContent = words;
  m.style.cssText = "position:fixed;left:50%;bottom:28px;transform:translateX(-50%);padding:10px 20px;border-radius:999px;background:#61242c;color:#fffaf0;font:600 17px/1.3 system-ui,sans-serif;box-shadow:0 4px 18px rgba(0,0,0,.25);z-index:2147483646;pointer-events:none";
  document.documentElement.append(m);
};

/** A short caption in the empty part of the site's top bar, for a judge who watches without sound; "" takes it away. */
const NOTE = ([words, last]) => {
  let n = document.getElementById("demo-note");
  if (!words) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement("div"); n.id = "demo-note"; n.setAttribute("aria-hidden", "true"); document.documentElement.append(n); }
  n.textContent = words;
  const box = (q) => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); }, brand = box(".brand"), first = box(".site-nav a");
  const left = brand ? brand.right + 24 : 24, room = first && first.left > left + 200 ? first.left - left - 20 : 360, mid = brand ? brand.top + brand.height / 2 : 40;
  n.style.cssText = `position:fixed;z-index:2147483645;pointer-events:none;color:#fffaf0;background:#61242c;font:600 17px/1.3 "DM Sans",system-ui,sans-serif;`
    + (last ? "left:50%;bottom:40px;transform:translateX(-50%);padding:14px 24px;font-size:22px" : `left:${left}px;top:${mid}px;transform:translateY(-50%);max-width:${room}px;padding:8px 14px`);
};

/** The demo's own browser, which keeps the AI key its owner typed there; null folder: a clean one. */
async function open(profile = null) {
  const options = { headless: flag("headless"), args: ["--start-maximized", "--disable-infobars", "--no-first-run", "--no-default-browser-check", ...(value("window") ? [`--window-size=${value("window")}`, "--window-position=0,0"] : [])], ignoreDefaultArgs: ["--enable-automation"] };
  const own = value("browser");
  const tries = own ? [{ executablePath: own }] : [{ channel: "chrome" }, { channel: "msedge" }];
  if (process.env.HTTPS_PROXY && URL0.startsWith("https")) options.proxy = { server: process.env.HTTPS_PROXY };
  const look = { viewport: flag("headless") ? { width: 1440, height: 810 } : null };
  // a new demo browser never offers to save a password: that would cover the picture
  if (profile && !existsSync(profile)) { mkdirSync(path.join(profile, "Default"), { recursive: true }); writeFileSync(path.join(profile, "Default", "Preferences"), JSON.stringify({ credentials_enable_service: false, profile: { password_manager_enabled: false } })); }
  let last;
  for (const t of tries) {
    try {
      if (profile) { const context = await playwright.chromium.launchPersistentContext(profile, { ...options, ...look, ...t }); return { context, close: () => context.close() }; }
      const browser = await playwright.chromium.launch({ ...options, ...t }); return { context: await browser.newContext(look), close: () => browser.close() };
    } catch (e) { last = e; }
  }
  throw new Error(`${profile ? "The demo browser did not open. If its window is still open, close it first." : "No Chrome or Edge found."} ${String(last && last.message).split("\n")[0]}`);
}

/** The model of the AI setup in use in this browser, or "" when none is saved. The key is not read out of the page. */
const setupIn = (page) => page.evaluate((item) => {
  try { const s = JSON.parse(localStorage.getItem(item)); const p = s.profiles.find((x) => x.id === s.selectedId); return p && p.key ? p.model || "a model" : ""; } catch { return ""; }
}, KEEP[0]);

/** Opens the demo browser on AI setup, so its owner can type their key; ends when they close the window. */
async function setUp() {
  const { context, close } = await open(PROFILE);
  const page = context.pages()[0] || await context.newPage(); let model = "";
  console.log("The demo browser is open on AI setup. Paste your key there yourself, choose the model, press \"Save and use it\", then close the window.");
  await page.goto(new URL("ai.html", URL0).href, { timeout: 45000 });
  let open_ = true; context.on("close", () => { open_ = false; });
  while (open_ && context.pages().length) { model = await setupIn(page).catch(() => model); await new Promise((d) => setTimeout(d, 400)); }
  await close().catch(() => {});
  if (!model) throw new Error("No AI setup was saved in the demo browser. Run --set-up again.");
  console.log(`Saved in the demo browser: ${model}. The key stays in ${PROFILE}; delete that folder when the video is done.`);
}

/** Starts a take from nothing: earlier chats, designs and bags of the demo browser go, the AI setup stays. */
async function cleanStart(context, page) {
  await page.goto(new URL("ai.html", URL0).href, { timeout: 45000 });
  const model = await setupIn(page);
  if (!model) throw new Error("There is no AI setup in the demo browser yet. Run this once with --set-up and type your key there.");
  const others = await page.evaluate(async (keep) => {
    for (const k of Object.keys(localStorage)) if (!keep.includes(k)) localStorage.removeItem(k);
    sessionStorage.clear();
    const m = await fetch("agent-manifest.json").then((r) => r.text()).catch(() => "");
    return [...new Set((m.match(/https?:\/\/[^"' ]+/g) || []).map((u) => new URL(u).origin))].filter((o) => o !== location.origin);
  }, KEEP);
  const cdp = await context.newCDPSession(page);
  await cdp.send("Storage.clearDataForOrigin", { origin: new URL(URL0).origin, storageTypes: "indexeddb" });
  for (const origin of others) await cdp.send("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage,indexeddb" });
  await cdp.detach();
  console.log(`Playing with your own AI: ${model}.`);
}

/** Puts the founder's voice on a recording; the picture is not changed. */
async function addVoice() {
  for (const f of [value("add-voice"), value("to")]) if (!f || !existsSync(f)) throw new Error(`There is no file ${f}.`);
  if (!OUT || (existsSync(OUT) && !flag("again"))) throw new Error(OUT ? `${OUT} is already there. Choose another name, or add --again to replace it.` : "Give --out <file.mp4>.");
  const code = await new Promise((done) => spawn(FFMPEG, ["-y", "-hide_banner", "-loglevel", "warning", "-i", value("to"), "-i", value("add-voice"), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-16:TP=-1.5,apad", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT], { stdio: ["ignore", "inherit", "inherit"] }).on("exit", done).on("error", () => done(1)));
  if (code !== 0) throw new Error("ffmpeg could not join the voice and the picture.");
  console.log(`Saved ${path.resolve(OUT)}. If the voice was longer than the picture, its end was cut.`);
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

async function main() {
  if (!OUT && !flag("rehearse")) { console.error("Give --out <file.mp4> to record, or --rehearse to only play it."); process.exit(1); }
  const words = value("words"); if (words && !existsSync(words)) throw new Error(`There is no words file ${words}.`);
  const { lines, problems } = words ? wordsFor(STEPS, readFileSync(words, "utf8")) : { lines: STEPS.map(() => ""), problems: [] };
  for (const m of problems) console.log(`Words: ${m}`);
  for (const f of OUT ? [OUT, ...(CUT ? [SHORT] : [])] : []) if (existsSync(f) && !flag("again")) { console.error(`${f} is already there. Choose another name, or add --again to replace it.`); process.exit(1); }
  if (MY_AI && MIC) { console.error("With your own AI the waits are shortened afterwards, so record your voice after the picture (--add-voice)."); process.exit(1); }
  const { context, close } = await open(MY_AI ? PROFILE : null);
  const page = await context.newPage(); // and not the first empty tab, whose address bar has the focus
  for (const other of context.pages()) if (other !== page) await other.close();
  if (MY_AI) await cleanStart(context, page).catch(async (e) => { await close().catch(() => {}); throw e; });
  await context.addInitScript(POINTER);
  let shop = null; page.on("popup", (w) => { shop = w; });
  await page.goto(URL0, { timeout: 45000 });
  await page.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 30000 });
  await page.waitForTimeout(2500); // the figure is on the page before the recording starts

  const rec = OUT ? startRecording(OUT) : null;
  let failed = ""; if (rec) rec.ended.then((m) => { failed = m; });
  await page.waitForTimeout(rec ? 1200 : 0);
  if (failed) throw new Error(failed);
  const T = Date.now(); const now = () => (Date.now() - T) / 1000;

  const point = async (where, target) => { const b = await target.boundingBox(); if (!b) return; await where.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 22 }); await where.waitForTimeout(220); };
  // A wait can be long, most of all with a real model. It is marked on the picture, and shortened after the take.
  const waits = []; let marking = false, inside = null;
  const waiting = async (work) => {
    if (inside) { const from = now(); try { return await work(); } finally { const to = now(); if (to - from > 4) inside.push({ from, to }); } }
    if (!CUT || marking) return work(); // one mark at a time
    let from = null, marked = null; marking = true;
    const timer = setTimeout(() => { marked = page.evaluate(MARK, MY_AI ? "The AI is working. This part is sped up." : "The agents are working. This part is sped up.").then(() => { from = now(); }, () => {}); }, MIN_WAIT * 1000);
    try { return await work(); } finally {
      clearTimeout(timer); marking = false; if (marked) { await marked; const to = now(); await page.evaluate(MARK, "").catch(() => {}); if (from !== null && to - from > 0.6) waits.push({ from: from + 0.15, to: to - 0.15 }); } // only while the mark is surely there
    }
  };
  const busy = () => page.evaluate(() => { const b = document.querySelector("[data-turn-active]"); return Boolean(b && b.dataset.turnActive === "true"); });
  const lastWords = () => page.evaluate(() => { const m = [...document.querySelectorAll(".ns-msg, .ns-consent")].filter((x) => x.offsetParent).at(-1); return m && !m.classList.contains("user") && !m.closest(".ns-consent") ? m.innerText : ""; });
  const MOST = MY_AI ? 180 : 60;

  const kit = {
    page, wait: (s) => page.waitForTimeout(s * 1000),
    async click(target, where = page) { if (target.waitFor) await waiting(() => target.waitFor({ state: "visible", timeout: Math.max(45, MY_AI ? MOST : 0) * 1000 })); await point(where, target); await target.click(); },
    async ask(words) {
      const box = page.locator("#ns-input"); await box.waitFor({ state: "visible", timeout: 20000 }); await point(page, box); await box.click();
      await box.pressSequentially(words, { delay: 32, timeout: 120000 }); await page.waitForTimeout(350); await box.press("Enter");
    },
    /** The visitor's yes: to contact the other website, or (with a button of its own) to what the site asks in a dialog. */
    async allow(yes = page.locator(".ns-consent-actions button:visible:not([disabled])", { hasText: /^Allow$/ }).last()) {
      if (MY_AI) await waiting(async () => {
        const end = now() + MOST; let idle = 0;
        while (now() < end && !(await yes.count())) { await page.waitForTimeout(250); idle = (await busy()) ? 0 : idle + 1; if (idle > 12) throw new Error(`The AI answered without asking for a yes: ${(await lastWords()).slice(0, 200)}`); }
      });
      await kit.click(yes);
    },
    /** Waits for the last answer to be there and still. */
    answered: (most = MOST) => waiting(async () => {
      const yes = page.locator(".ns-consent-actions button:visible:not([disabled])", { hasText: /^Allow$/ }).last();
      let last = "", still = 0; const end = now() + most;
      while (now() < end && still < 4) {
        await page.waitForTimeout(250);
        if (MY_AI && await busy()) { still = 0; if (await yes.count()) await kit.click(yes); continue; } // a model may ask the same website twice
        const t = await lastWords(); if (t && t === last && t.length > (MY_AI ? 1 : 25)) still++; else { still = 0; last = t; }
      }
      if (still < 4) throw new Error("No answer came in the chat in time."); return last;
    }),
    async shopWindow() {
      const open_ = page.locator("#ns-messages button:visible:not([disabled]), dialog[open] button:visible, .ns-msg button:visible:not([disabled]), button:visible:not([disabled])", { hasText: /^Open The Remnant Room$/ }).last();
      await kit.click(open_);
      for (let i = 0; i < 80 && !shop; i++) await page.waitForTimeout(100);
      if (!shop) throw new Error("The shop's window did not open."); const w = shop; shop = null;
      await w.locator(".basket-window h1").waitFor({ timeout: 20000 }); return w;
    },
    /** Puts the pointer aside, so no tooltip stays on the picture. */
    async rest() { const s = await page.evaluate(() => ({ w: innerWidth, h: innerHeight })); await page.mouse.move(s.w * 0.03, s.h * 0.6, { steps: 14 }); },
    /** Scrolls the page down slowly and evenly. */
    glide: (pixels, seconds) => page.evaluate(([px, ms]) => new Promise((done) => { const from = scrollY, t0 = performance.now(); const go = (t) => { const f = Math.min(1, (t - t0) / ms); scrollTo({ top: from + px * f, behavior: "instant" }); if (f < 1) requestAnimationFrame(go); else done(); }; requestAnimationFrame(go); }), [pixels, seconds * 1000]),
    /** A row of actions played a few times faster, with the mark on the picture all through; a long wait in it is shortened as usual. */
    async fast(work, by = 3, words = "This part is sped up.") {
      if (!CUT || marking) return work();
      marking = true; await page.evaluate(MARK, words); inside = []; let at = now() + 0.15;
      try { return await work(); } finally {
        const end = now() - 0.1, long = inside; inside = null;
        for (const w of [...long, { from: end, to: end }]) { if (w.from > at) waits.push({ from: at, to: w.from, by }); if (w.to > w.from) waits.push(w); at = Math.max(at, w.to); }
        await page.evaluate(MARK, "").catch(() => {}); marking = false;
      }
    },
    note: (text, last = false) => (flag("no-notes") && !last ? null : page.evaluate(NOTE, [text, last]).catch(() => {})),
    /** Scrolls one panel to a place inside it, and leaves the page where it is. */
    scrollIn: (box, selector) => page.evaluate(([b, s]) => { const p = document.querySelector(b), e = document.querySelector(s); if (p && e) p.scrollBy({ top: e.getBoundingClientRect().top - p.getBoundingClientRect().top - 12, behavior: "smooth" }); }, [box, selector]),
    async scrollTo(selector) { await page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, selector); },
  };

  const times = []; const read = []; let ended = 0;
  try {
    for (const [i, step] of STEPS.entries()) {
      const from = now(), before = savedBy(waits), line = lines[i]; console.log(`${clock(from - before)}  ${step.name}\n      ${line || (words ? "(quiet)" : step.shows)}`);
      if (flag("still")) await page.emulateMedia({ reducedMotion: step.moves ? "no-preference" : "reduce" });
      await kit.note(step.end ? value("end-note", "") : step.note || "", Boolean(step.end));
      const said = await step.run(kit), fits = !step.check || step.check.test(String(said));
      if (!fits && !MY_AI) throw new Error(`"${step.name}" did not give the answer it should: ${String(said).slice(0, 200)}`);
      if (said) read.push({ name: step.name, fits, said: String(said) });
      const left = step.seconds - (now() - from - (savedBy(waits) - before)); if (left > 0) await kit.wait(left);
      times.push({ name: step.name, say: line, shows: step.shows, from, to: now(), planned: step.seconds });
    }
  } finally {
    ended = now(); const why = rec ? await rec.stop() : ""; await close().catch(() => {}); if (why) console.error(`Recording: ${why}`);
  }
  for (const t of times) { t.from = whenShort(t.from, waits); t.to = whenShort(t.to, waits); }
  const total = whenShort(ended, waits); const slow = times.filter((t) => t.to - t.from > t.planned + 1.5);
  console.log(`\nPlayed in ${clock(total)}${waits.length ? ` with the waits shortened (${clock(ended)} as it happened)` : ""}.${slow.length ? ` Slower than planned: ${slow.map((t) => `${t.name} (${Math.round(t.to - t.from)} s, planned ${t.planned})`).join("; ")}.` : ""}`);
  if (total > LIMIT) console.log(CUT ? "This is over the two minutes allowed: give a step fewer seconds, or leave one out." : "This is over the two minutes allowed: speed up a waiting part when you add the voice, and say on screen that it is sped up.");
  if (MY_AI) console.log(`\nA real AI words its answers its own way, so read them before you keep this take:\n${read.map((a) => `${a.fits ? " " : "?"} ${a.name}: ${a.said.replace(/\s+/g, " ").slice(0, 400)}`).join("\n")}${read.some((a) => !a.fits) ? "\n? = check that this step did what it should." : ""}`);
  if (OUT) {
    const base = OUT.replace(/\.\w+$/, ""); let film = OUT;
    if (waits.length) { film = SHORT; await shorten(FFMPEG, { from: OUT, to: film, waits, offset: (await durationOf(FFMPEG, OUT)) - ended }); }
    writeFileSync(`${base}.json`, JSON.stringify(times, null, 1));
    console.log(`\nSaved ${path.resolve(film)} and the times of each step (${base}.json).${film === OUT ? "" : ` The take as it happened is ${path.resolve(OUT)}.`}`);
  }
}
(flag("add-voice") ? addVoice() : flag("set-up") ? setUp() : main()).catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
