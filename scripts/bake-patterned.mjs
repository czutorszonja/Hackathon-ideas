// Draw the embroidery or the print on the pictures of The Remnant Room's patterned fabrics
// (fabric-shop/js/catalog.js, a colour with `pattern`), with the engine the Studio's mannequin uses
// (studio/js/needlework.js). Run it after scripts/bake-cloth.py, which bakes the plain fabric under it:
//
//   python3 scripts/bake-cloth.py && node scripts/bake-patterned.mjs [--tools DIR] [--browser FILE]
//
// Needs Playwright (--tools: the folder that has node_modules/playwright; default: beside this repository).
import http from "node:http";
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FABRICS } from "../fabric-shop/js/catalog.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const { chromium } = createRequire(path.join(path.resolve(arg("--tools") || ROOT), "x.js"))("playwright");
const TYPES = { ".js": "text/javascript", ".webp": "image/webp", ".html": "text/html" };
const server = http.createServer((q, r) => { const p = path.normalize(decodeURIComponent(new URL(q.url, "http://x").pathname)); try { const b = p === "/" ? "<!doctype html>" : readFileSync(path.join(ROOT, p)); r.writeHead(200, { "content-type": TYPES[path.extname(p)] || "text/html" }); r.end(b); } catch { r.writeHead(404); r.end(); } });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const browser = await chromium.launch(arg("--browser") ? { executablePath: arg("--browser") } : {});
try {
  const page = await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  let n = 0;
  for (const f of FABRICS) for (const c of f.colours.filter((x) => x.pattern)) {
    const file = path.join("fabric-shop", "media", "cloth", `${f.id}--${c.id}.webp`);
    const url = await page.evaluate(async ({ file, hex, pattern }) => {
      const { flatwork } = await import("/studio/js/needlework.js"), { flatPanel } = await import("/studio/js/artwork.js");
      // 16 cm of the fabric, cut out of a length 32 cm wide
      const S = 640, cm = 16, px = S / cm, O = [[0, 0], [32, 0], [32, 32], [0, 32]], panel = flatPanel("skirt-length", { id: "front", outline: O, cutLine: O, copies: 1, darts: [] }, { bleed: true });
      const img = new Image(); img.src = `/${file}`; await img.decode();
      const at = (s) => { const k = document.createElement("canvas"); k.width = k.height = s; const g = k.getContext("2d"); g.imageSmoothingQuality = "high"; return [k, g]; }, [big, g] = at(S), [small, h] = at(320); g.drawImage(img, 0, 0, S, S);
      const [w] = flatwork(panel, [{ ...pattern, place: "all-over" }], { base: hex, px }); g.shadowColor = pattern.work === "print" ? "transparent" : "rgba(0,0,0,.45)"; g.shadowBlur = 5; g.shadowOffsetX = 2; g.shadowOffsetY = 3;
      g.drawImage(w.canvas, -(9 - panel.box[0]) * px, -(8 - panel.box[1]) * px); if (pattern.work === "print") { g.globalAlpha = 0.35; g.globalCompositeOperation = "soft-light"; g.drawImage(img, 0, 0, S, S); }
      h.drawImage(big, 0, 0, 320, 320); return small.toDataURL("image/webp", 0.78);
    }, { file: file.split(path.sep).join("/"), hex: c.hex, pattern: c.pattern });
    writeFileSync(path.join(ROOT, file), Buffer.from(url.split(",")[1], "base64")); n++;
  }
  console.log(`${n} patterned fabric pictures`);
} finally { await browser.close(); server.close(); }
