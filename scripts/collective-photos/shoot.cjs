// Step 1 of 2 for studio/media/collective/*-fitted.webp: photographs every marketplace design on the Studio's own figure.
// Serve studio/ on port 8084 first, then: node shoot.cjs <output folder> <part> <parts> [id,id]   (three parts side by side: about two minutes)
// Step 2: python3 sheets.py <output folder>
const { chromium } = require("playwright"); const fs = require("fs");
const [, , out, part = "0", parts = "1", only = ""] = process.argv;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on("console", (m) => { if (/ok":false/.test(m.text())) console.log(m.text()); }); p.on("pageerror", (e) => console.log("ERR", e.message));
  await p.goto(process.env.STUDIO || "http://localhost:8084/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)()); await p.waitForFunction(async () => { const { App } = await import("./js/app.js"); return App.page && App.page.previewController && App.page.previewController.snapshot; }, null, { timeout: 60000 });
  const ids = await p.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; const C = await import("./js/collective.js"); return C.pieces.filter((x) => x.image !== undefined).map((x) => ({ id: x.id, sheet: x.sheet || "editions", grid: x.grid || 3, image: x.image, kind: x.parts[0].kind, length: x.parts.length > 1 ? (x.parts[1].cut.skirt || x.parts[1].cut.leg || {}).length || "long" : (x.parts[0].cut && (x.parts[0].cut.leg || x.parts[0].cut.skirt) || {}).length || "" })); });
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/list.json`, JSON.stringify(ids));
  const mine = ids.map((x) => x.id).filter((id, i) => (only ? only.split(",").includes(id) : i % +parts === +part)); if (!only && part === "0") console.log(ids.length, "designs");
  for (const id of mine) { const t = Date.now();
    const r = await p.evaluate(async (id) => { const { App } = await import("./js/app.js"); const C = await import("./js/collective.js"); const page = App.page, item = C.lookup(id), k = item.parts[0].kind;
      const grey = { side1: { fabric: "ponte-roma", colour: "grey-marl" }, side2: { fabric: "ponte-roma", colour: "grey-marl" } };
      page.loadSample("capsule", { fitting: true });
      for (let i = 0; i < page.modules.length; i++) { const r = page.setCloth(i, grey); if (r && r.ok === false) console.log(JSON.stringify(r).slice(0, 200)); } // everything else on the figure is plain grey
      const out = C.tryPiece(page, id, item.fabric); if (!out.ok) return { id, no: out.reason }; // (a listing shows its maker's cloth, whatever the figure wears: the stylist would match a sleeve to the grey top)
      for (let i = 0; i < page.modules.length; i++) if (!page.modules[i].uid.startsWith("mk-" + id + "-")) page.setCloth(i, grey); // a base that came on with the piece is grey too
      // (a new piece slides on: wait until everything on the figure has been at rest for half a second)
      const rest = () => { const c = page.previewController; return !!(c && c._three && c._three.outfitGroup.children.every((o) => o.position.length() < 0.001)); };
      for (let still = 0, n = 0; still < 5 && n < 100; n++) { await new Promise((r) => setTimeout(r, 100)); if (page.previewController) await page.previewController.whenReady(); still = rest() ? still + 1 : 0; }
      await new Promise((r) => setTimeout(r, 900)); const url = page.previewController.snapshot({ yaws: [22], w: 1440, h: 2400, preset: "full", type: "image/png" })[0];
      return { id, k, url, worn: page.modules.map((m) => `${m.name}=${(m.faces[m.faceOut] || {}).colour}`).join(" + ") }; }, id);
    if (r.url) fs.writeFileSync(`${out}/${id}.png`, Buffer.from(r.url.split(",")[1], "base64")); console.log(id, r.k || "", r.no || r.worn, Date.now() - t, "ms"); }
  await b.close(); })();
