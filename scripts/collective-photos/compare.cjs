// Style idea beside the real garment at two turns: node compare.cjs <studio address> <out.jpg> id,id,...   (keep the output outside the repository)
const { chromium } = require("playwright"); const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [, , BASE, OUT, IDS] = process.argv; const RAW = path.join(path.dirname(OUT), path.basename(OUT, ".jpg") + "-raw"); fs.mkdirSync(RAW, { recursive: true });
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on("console", (m) => { if (/error|warn/i.test(m.type())) console.log(m.type(), m.text().slice(0, 700)); }); p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(BASE + "/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 }); await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)());
  await p.waitForFunction(async () => { const { App } = await import("./js/app.js"); return App.page && App.page.previewController && App.page.previewController.snapshot; }, null, { timeout: 60000 }); await p.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; });
  const list = [];
  for (const id of IDS.split(",")) { const t = Date.now(); const r = await p.evaluate(async (id) => { const { App } = await import("./js/app.js"); const C = await import("./js/collective.js"); const page = App.page, item = C.lookup(id); if (!item) return { no: "no such design" };
      const g = { side1: { fabric: "ponte-roma", colour: "grey-marl" }, side2: { fabric: "ponte-roma", colour: "grey-marl" } }; page.loadSample("capsule", { fitting: true }); for (let i = 0; i < page.modules.length; i++) page.setCloth(i, g);
      const o = C.tryPiece(page, id); if (!o.ok) return { no: o.reason }; await new Promise((r) => setTimeout(r, 1500));
      return { d: { id, sheet: item.sheet || "editions", grid: item.grid || 3, image: item.image, kind: item.parts[0].kind, length: item.parts.length > 1 ? "long" : "" }, urls: page.previewController.snapshot({ yaws: [0, 28], w: 800, h: 1340, preset: "full", type: "image/png" }) }; }, id);
    if (r.no) { console.log(id, r.no); continue; } r.urls.forEach((u, i) => fs.writeFileSync(`${RAW}/${id}-${i}.png`, Buffer.from(u.split(",")[1], "base64"))); list.push(r.d); console.log(id, Date.now() - t, "ms"); }
  await b.close(); fs.writeFileSync(RAW + "/list.json", JSON.stringify(list)); execFileSync("python3", [__dirname + "/compare.py", RAW, OUT], { stdio: "inherit" }); })();
