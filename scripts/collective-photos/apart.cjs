// The second listing photo of every two-part design: its pieces unzipped on the stage (Pieces apart, figure hidden).
// Serve studio/ first, then: node apart.cjs <output folder> [id,id]   Step 2: python3 apart-sheet.py <output folder>
const { chromium } = require("playwright"); const fs = require("fs");
const [, , out, only = ""] = process.argv;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 200)));
  await p.goto(process.env.STUDIO || "http://localhost:8084/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)()); await p.waitForFunction(async () => { const { App } = await import("./js/app.js"); return App.page && App.page.previewController && App.page.previewController.snapshot; }, null, { timeout: 60000 });
  const ids = await p.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; const C = await import("./js/collective.js"); return C.pieces.filter((x) => x.parts.length > 1).map((x) => { const c = x.parts.at(-1).cut || {}; return { id: x.id, length: (c.leg || c.skirt || {}).length || "knee" }; }); });
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/list.json`, JSON.stringify(ids));
  for (const id of (only ? only.split(",") : ids.map((x) => x.id))) { const t = Date.now();
    const r = await p.evaluate(async (id) => { const { App } = await import("./js/app.js"); const C = await import("./js/collective.js"); const page = App.page, item = C.lookup(id);
      const grey = { side1: { fabric: "ponte-roma", colour: "grey-marl" }, side2: { fabric: "ponte-roma", colour: "grey-marl" } };
      page.loadSample("capsule", { fitting: true });
      for (let i = 0; i < page.modules.length; i++) page.setCloth(i, grey);
      const r0 = C.tryPiece(page, id); if (!r0.ok) return { id, no: r0.reason };
      const ctl = () => page.previewController;
      const rest = () => { const c = ctl(); return !!(c && c._three && c._three.outfitGroup.children.every((o) => o.position.length() < 0.001)); };
      for (let still = 0, n = 0; still < 5 && n < 200; n++) { await new Promise((r) => setTimeout(r, 100)); if (ctl()) await ctl().whenReady(); still = rest() ? still + 1 : 0; }
      for (let n = 0; n < 100 && !ctl(); n++) await new Promise((r) => setTimeout(r, 100));
      if (!ctl()) return { id, no: "no preview controller" };
      await ctl().explodeLook(true, { labels: false }); await new Promise((r) => setTimeout(r, 2600));
      const url = ctl().snapshot({ yaws: [22], w: 1440, h: 2400, preset: "full", type: "image/png" })[0];
      await ctl().explodeLook(false); await new Promise((r) => setTimeout(r, 400));
      return { id, kind: item.parts[0].kind, url }; }, id);
    if (r.url) fs.writeFileSync(`${out}/${id}.png`, Buffer.from(r.url.split(",")[1], "base64")); console.log(id, r.no || r.kind, Date.now() - t, "ms"); }
  await b.close(); })();
