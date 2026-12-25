// Step 1 of 2 for studio/media/collective/*-fitted.webp and *-hung.webp: photographs every marketplace design twice, on the
// mannequin with what zips off coming off (studio/js/apart.js) and each piece on a hanger of its own (studio/js/hanger.js):
// the same two pictures the marketplace draws live when a visitor asks for another cloth.
// Serve studio/ on port 8084 first, then: node shoot.cjs <output folder> <part> <parts> [id,id]   (two parts side by side: about six minutes)
// Step 2: python3 sheets.py <output folder>
const { chromium } = require("playwright"); const fs = require("fs"); const SIZE = 1200;
const [, , out, part = "0", parts = "1", only = ""] = process.argv;
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 700 } }); p.on("pageerror", (e) => console.log("page error", e.message));
  await p.goto(process.env.STUDIO || "http://localhost:8084/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)()); await p.waitForTimeout(1000);
  await p.evaluate(async () => { const { App, StudioPage } = await import("./js/app.js"); window.__shoot = { App, StudioPage, C: await import("./js/collective.js") }; await App.viewReady; if (!App.page.previewController && !App.view.previewLoading) App.view.startPreview(); });
  await p.waitForFunction(() => window.__shoot.App.page.previewController, null, { timeout: 180000 }); await p.evaluate(() => window.__shoot.App.page.previewController.whenReady());
  const ids = await p.evaluate(() => window.__shoot.C.pieces.filter((x) => x.image !== undefined).map((x) => ({ id: x.id, sheet: x.sheet || "editions", grid: x.grid || 3, image: x.image })));
  fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(`${out}/list.json`, JSON.stringify(ids));
  const mine = ids.map((x) => x.id).filter((id, i) => (only ? only.split(",").includes(id) : i % +parts === +part));
  for (const id of mine) { const t = Date.now();
    const r = await p.evaluate(({ id, size }) => { const { App, StudioPage, C } = window.__shoot, item = C.lookup(id), page = new StudioPage(); page.loadSample("capsule", { fitting: true });
      const put = C.tryPiece(page, id, item.fabric); if (!put.ok) return { no: put.reason }; // (its maker's cloth, whatever is worn)
      const uids = page.modules.map((m) => m.uid).filter((u) => u.startsWith(`mk-${id}-`)), ctl = App.page.previewController, o = { size, type: "image/png" };
      return { uids, fitted: ctl.renderPieces(page.previewDrafts(), uids, o), hung: ctl.renderHung(page.previewDrafts(), uids, o) }; }, { id, size: SIZE });
    // (where the numbers of its pieces go, for sheets.py)
    if (!r.no) { for (const k of ["fitted", "hung"]) fs.writeFileSync(`${out}/${id}-${k}.png`, Buffer.from(r[k].url.split(",")[1], "base64")); fs.writeFileSync(`${out}/${id}.json`, JSON.stringify({ worn: { marks: r.fitted.marks, cut: r.fitted.cut }, hung: { marks: r.hung.marks, cut: r.hung.cut } })); }
    console.log(id, r.no || r.uids.length, Date.now() - t, "ms"); }
  await b.close(); })();
