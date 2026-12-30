import { createRequire } from "node:module"; export const pw = createRequire(import.meta.url)("playwright-core");
export async function start(url) { const b = await pw.chromium.launch({ channel: "chrome", headless: true, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
  const p = await (await b.newContext({ viewport: { width: 1440, height: 810 } })).newPage(); p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(url); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 }); await p.waitForTimeout(2000); await p.locator('.site-nav a[href="#create"]').first().click(); await p.waitForTimeout(2500);
  await p.evaluate(async () => { window.__A = (await import("/js/app.js")).App; }); return { b, p }; }
const V = { fabric: "cotton-velvet", colour: "midnight" };
export const F = { side1: V, side2: { colour: "black" } };
export const design = (p, mode, scope, d) => p.evaluate(([m, s, d]) => { const r = window.__A.page.makeDesign({ mode: m, scope: s, design: JSON.stringify(d) }); return JSON.stringify(r).slice(0, 500); }, [mode, scope, d]);
export const VINE = { work: "embroidery", motif: "vine", colour: "gold", size: "medium" };
export const BRIEF = { concept: "Evening", silhouette: "Fitted", front: "", back: "", construction: "", fabric: "", not: "", borrowed: [] };
const G = (place) => ({ ...F, decor: [{ ...VINE, place }] });
export const TOP = { kind: "bodice", cut: { neck: { style: "v", depthCm: 20 } }, faces: G("neckline") }, MINI = { kind: "skirt-base", cut: {}, faces: F }, LONG = { kind: "skirt-length", cut: { skirt: { length: "floor", silhouette: "pencil" }, slits: [{ at: "cf", heightCm: 50 }] }, faces: G("hem") }, BELL = { kind: "sleeve", cut: { sleeve: { profile: "bell", folds: "flared", length: "wrist" } }, faces: G("hem") };
