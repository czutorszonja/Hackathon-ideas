// Plays the demo on the live site in a real browser window, at a steady pace, and records the
// screen with ffmpeg. The founder explains it in their own voice: live with --mic, or afterwards
// with --add-voice. How to use it: .claude/skills/demo-ready/SKILL.md.
//
//   node scripts/demo/record.mjs --rehearse            play it, record nothing
//   node scripts/demo/record.mjs --out demo.mp4        play it and record the screen
//   node scripts/demo/record.mjs --out demo.mp4 --mic "Microphone (Realtek Audio)"
//   (--still asks the site for less movement: for a computer that draws the 3D slowly)
//   node scripts/demo/record.mjs --add-voice voice.m4a --to demo.mp4 --out final.mp4
//
// Needs playwright-core and ffmpeg-static (npm install --prefix <folder> playwright-core ffmpeg-static;
// give the folder with --tools), and Google Chrome or Microsoft Edge.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";
import { STEPS } from "./steps.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const value = (name, or = null) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : or);
const URL0 = value("url", "https://szugar-studio.pages.dev/");
const OUT = value("out");
const MIC = value("mic");
const SCREEN = value("screen", process.platform === "darwin" ? "1" : process.env.DISPLAY || ":0.0");
const LIMIT = 118; // seconds; judges stop watching at 120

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

async function open() {
  const options = { headless: flag("headless"), args: ["--start-maximized", "--disable-infobars", "--no-first-run", "--no-default-browser-check", ...(value("window") ? [`--window-size=${value("window")}`, "--window-position=0,0"] : [])], ignoreDefaultArgs: ["--enable-automation"] };
  const own = value("browser");
  const tries = own ? [{ executablePath: own }] : [{ channel: "chrome" }, { channel: "msedge" }];
  if (process.env.HTTPS_PROXY && URL0.startsWith("https")) options.proxy = { server: process.env.HTTPS_PROXY };
  let last; for (const t of tries) { try { return await playwright.chromium.launch({ ...options, ...t }); } catch (e) { last = e; } }
  throw new Error(`No Chrome or Edge found. ${String(last && last.message).split("\n")[0]}`);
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
  if (OUT && existsSync(OUT) && !flag("again")) { console.error(`${OUT} is already there. Choose another name, or add --again to replace it.`); process.exit(1); }
  const browser = await open();
  const context = await browser.newContext({ viewport: flag("headless") ? { width: 1440, height: 810 } : null, ...(flag("still") ? { reducedMotion: "reduce" } : {}) });
  await context.addInitScript(POINTER);
  const page = await context.newPage();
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
  const kit = {
    page, wait: (s) => page.waitForTimeout(s * 1000),
    async click(target, where = page) { await target.waitFor({ state: "visible", timeout: 45000 }); await point(where, target); await target.click(); },
    async ask(words) {
      const box = page.locator("#ns-input"); await box.waitFor({ state: "visible", timeout: 20000 }); await point(page, box); await box.click();
      await box.pressSequentially(words, { delay: 32, timeout: 120000 }); await page.waitForTimeout(350); await box.press("Enter");
    },
    allow: () => kit.click(page.locator(".ns-consent-actions button:visible:not([disabled])", { hasText: /^Allow$/ }).last()),
    /** Waits for the last answer to be there and still. */
    async answered(most = 60) {
      let last = "", still = 0; const end = now() + most;
      while (now() < end && still < 4) { await page.waitForTimeout(250); const t = await page.evaluate(() => { const m = [...document.querySelectorAll(".ns-msg, .ns-consent")].filter((x) => x.offsetParent).at(-1); return m && !m.classList.contains("user") && !m.closest(".ns-consent") ? m.innerText : ""; }); if (t && t === last && t.length > 25) still++; else { still = 0; last = t; } }
      if (still < 4) throw new Error("No answer came in the chat in time."); return last;
    },
    async shopWindow() {
      await kit.click(page.locator("#ns-messages button:visible:not([disabled]), dialog[open] button:visible, .ns-msg button:visible:not([disabled]), button:visible:not([disabled])", { hasText: /^Open The Remnant Room$/ }).last());
      for (let i = 0; i < 80 && !shop; i++) await page.waitForTimeout(100);
      if (!shop) throw new Error("The shop's window did not open."); const w = shop; shop = null;
      await w.locator(".basket-window h1").waitFor({ timeout: 20000 }); return w;
    },
    async scrollTo(selector) { await page.evaluate((s) => { const e = document.querySelector(s); if (e) e.scrollIntoView({ behavior: "smooth", block: "start" }); }, selector); },
  };

  const times = [];
  try {
    for (const step of STEPS) {
      const from = now(); console.log(`${clock(from)}  ${step.name}\n      ${step.say}`);
      const said = await step.run(kit); if (step.check && !step.check.test(String(said))) throw new Error(`"${step.name}" did not give the answer it should: ${String(said).slice(0, 200)}`);
      const left = step.seconds - (now() - from); if (left > 0) await kit.wait(left);
      times.push({ name: step.name, say: step.say, from, to: now(), planned: step.seconds });
    }
  } finally {
    const why = rec ? await rec.stop() : ""; await browser.close().catch(() => {}); if (why) console.error(`Recording: ${why}`);
  }
  const total = now(); const slow = times.filter((t) => t.to - t.from > t.planned + 1.5);
  console.log(`\nPlayed in ${clock(total)}.${slow.length ? ` Slower than planned: ${slow.map((t) => `${t.name} (${Math.round(t.to - t.from)} s, planned ${t.planned})`).join("; ")}.` : ""}`);
  if (total > LIMIT) console.log("This is over the two minutes allowed: speed up a waiting part when you add the voice, and say on screen that it is sped up.");
  if (OUT) {
    const base = OUT.replace(/\.\w+$/, "");
    writeFileSync(`${base}.json`, JSON.stringify(times, null, 1));
    console.log(`Saved ${path.resolve(OUT)} and the times of each step beside it (${base}.json).`);
  }
}
(flag("add-voice") ? addVoice() : main()).catch((e) => { console.error(`Stopped: ${e.message}`); process.exit(1); });
