// The marketplace's pictures on every dress size, for studio/media/collective/uk<size>/ (sizes.py lays them out): each design
// on the mannequin in that UK size, as shoot.cjs photographs it on the studio's own. One size for the whole page is a
// visitor's choice ("Shown on"), so every picture is taken beforehand and none has to be drawn while they wait.
// Serve studio/ first, then: STUDIO=http://127.0.0.1:8090/ node sizes.cjs <output folder> <sizes 4,6,8> [id,id]   (what is already in the folder is kept)
const { chromium } = require("playwright"); const fs = require("fs"); const SIZE = 960;
const [, , out, sizes, only = ""] = process.argv;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); p.on("pageerror", (e) => console.log("page error", e.message));
  await p.goto(process.env.STUDIO || "http://localhost:8084/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)()); await p.waitForTimeout(1000);
  await p.evaluate(async () => { const { App, StudioPage } = await import("./js/app.js"); window.__shoot = { App, StudioPage, C: await import("./js/collective.js") }; await App.viewReady; if (!App.page.previewController && !App.view.previewLoading) App.view.startPreview(); });
  await p.waitForFunction(() => window.__shoot.App.page.previewController, null, { timeout: 180000 }); await p.evaluate(() => window.__shoot.App.page.previewController.whenReady());
  const ids = await p.evaluate(() => window.__shoot.C.pieces.filter((x) => x.image !== undefined).map((x) => ({ id: x.id, sheet: x.sheet || "editions", grid: x.grid || 3, image: x.image })));
  for (const uk of sizes.split(",").map(Number)) {
    const dir = `${out}/uk${uk}`; fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(`${dir}/list.json`, JSON.stringify(ids)); const t = Date.now(); let n = 0;
    await p.evaluate((uk) => window.__shoot.App.page.describeBody(`UK ${uk}`), uk);
    for (const { id } of ids.filter((x) => (!only || only.split(",").includes(x.id)) && !fs.existsSync(`${dir}/${x.id}.json`))) {
      const r = await p.evaluate(({ id, uk, size }) => { const { App, StudioPage, C } = window.__shoot, page = new StudioPage(); page.loadSample("capsule", { fitting: true }); page.describeBody(`UK ${uk}`);
        const put = C.tryPiece(page, id, C.lookup(id).fabric); if (!put.ok) return { no: put.reason };
        const uids = page.modules.map((m) => m.uid).filter((u) => u.startsWith(`mk-${id}-`)), at = App.page.previewController.renderPieces(page.previewDrafts(), uids, { size, type: "image/png" });
        return at ? { url: at.url, marks: at.marks, cut: at.cut } : { no: "not drawn" }; }, { id, uk, size: SIZE });
      if (r.no) { console.log(`uk${uk}`, id, r.no); continue; }
      fs.writeFileSync(`${dir}/${id}.png`, Buffer.from(r.url.split(",")[1], "base64")); fs.writeFileSync(`${dir}/${id}.json`, JSON.stringify({ marks: r.marks, cut: r.cut })); n++; }
    console.log(`uk${uk}`, n, "pictures", Math.round((Date.now() - t) / 1000), "s"); }
  await b.close(); })();
