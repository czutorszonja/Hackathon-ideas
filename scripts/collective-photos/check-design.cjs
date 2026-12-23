// A designer's contact sheet per two-part design (shorts + legs, mini + skirt length): the design worn and its pieces
// apart, with close-ups of the join. Serve studio/ first (python3 serve.py studio 8087), then:
//   STUDIO=http://localhost:8087/ node check-design.cjs <output folder> <id>[,<id>...]     -> <output folder>/<id>.jpg
// Row 1: worn full figure · worn join zone · apart full view. Row 2: the lower piece's top edge · the upper piece's bottom edge.
const { chromium } = require("playwright"); const fs = require("fs");
const [, , out, only = ""] = process.argv;
if (!out || !only) { console.error("usage: node check-design.cjs <output folder> <id>[,<id>...]"); process.exit(2); }
// Where the join lands in the 1440x2400 "full" snapshot at yaw 22 (the capsule figure in heels), measured on the apart
// shot: the base does not move when the pieces part, so its hem row is the worn join line (the join band runs about
// 60 px up from it); the length or legs slide 8 cm down and their top edge lands 75 px lower. The same for every
// length and silhouette: the bases are the same pieces and the explode distance is fixed.
const ZONE = {
  trousers: { joinCm: 72, join: 1376, lowerTop: 1451, upper: "shorts", lower: "legs" },
  skirts: { joinCm: 74.3, join: 1352, lowerTop: 1425, upper: "mini base", lower: "skirt length" } };
const FAMILY = { "shorts-base": "trousers", "skirt-base": "skirts" };
(async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 200)));
  await p.goto(process.env.STUDIO || "http://localhost:8084/"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(() => (window.SZUGAR_ASK.open || window.SZUGAR_ASK.show)()); await p.waitForFunction(async () => { const { App } = await import("./js/app.js"); return App.page && App.page.previewController && App.page.previewController.snapshot; }, null, { timeout: 60000 });
  await p.evaluate(async () => { const { App } = await import("./js/app.js"); await App.viewReady; });
  fs.mkdirSync(out, { recursive: true }); let failed = 0;
  for (const id of only.split(",").map((s) => s.trim()).filter(Boolean)) { const t = Date.now();
    const r = await p.evaluate(async ({ id, ZONE, FAMILY }) => { const { App } = await import("./js/app.js"); const C = await import("./js/collective.js"); const page = App.page, item = C.lookup(id);
      if (!item) return { id, no: "unknown design" };
      const family = item.parts.length > 1 && FAMILY[item.parts[0].kind]; if (!family) return { id, no: "not a two-part skirt or trousers" };
      const grey = { side1: { fabric: "ponte-roma", colour: "grey-marl" }, side2: { fabric: "ponte-roma", colour: "grey-marl" } };
      page.loadSample("capsule", { fitting: true });
      for (let i = 0; i < page.modules.length; i++) page.setCloth(i, grey); // everything else on the figure is plain grey
      const r0 = C.tryPiece(page, id); if (!r0.ok) return { id, no: r0.reason };
      // (the preview controller is recreated after loadSample: look it up lazily; a new piece slides on: wait for rest)
      const ctl = () => page.previewController;
      const rest = () => { const c = ctl(); return !!(c && c._three && c._three.outfitGroup.children.every((o) => o.position.length() < 0.001)); };
      for (let still = 0, n = 0; still < 5 && n < 200; n++) { await new Promise((r) => setTimeout(r, 100)); if (ctl()) await ctl().whenReady(); still = rest() ? still + 1 : 0; }
      for (let n = 0; n < 100 && !ctl(); n++) await new Promise((r) => setTimeout(r, 100));
      if (!ctl()) return { id, no: "no preview controller" };
      await new Promise((r) => setTimeout(r, 900));
      const shot = () => ctl().snapshot({ yaws: [22], w: 1440, h: 2400, preset: "full", type: "image/png" })[0];
      const worn = shot();
      await ctl().explodeLook(true, { labels: false }); await new Promise((r) => setTimeout(r, 2600));
      const apart = shot();
      await ctl().explodeLook(false); await new Promise((r) => setTimeout(r, 400));
      // the sheet: close-ups cut 1:1 from the two snapshots, the full views at 1/4, a caption under each tile
      const load = (url) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error("snapshot did not decode")); im.src = url; });
      const [W, A] = await Promise.all([load(worn), load(apart)]);
      const z = ZONE[family], j = z.join, lt = z.lowerTop;
      const tiles = [ // [image, crop box in snapshot px, x, y, w, h on the sheet, caption]
        [W, [0, 0, 1440, 2400], 20, 20, 360, 600, `${id} · ${item.name} · worn, yaw 22`],
        [W, [220, j - 300, 1220, j + 300], 400, 20, 1000, 600, `worn · the join (${family}: y ${z.joinCm} cm) · 1:1`],
        [A, [0, 0, 1440, 2400], 1420, 20, 360, 600, "apart · figure hidden, pieces exploded"],
        [A, [285, lt - 180, 1155, lt + 420], 20, 674, 870, 600, `apart · ${z.lower}: top edge · 1:1`],
        [A, [285, j - 420, 1155, j + 180], 910, 674, 870, 600, `apart · ${z.upper}: bottom edge · 1:1`]];
      const cv = document.createElement("canvas"); cv.width = 1800; cv.height = 1328; const g = cv.getContext("2d");
      g.fillStyle = "#ece8e1"; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      g.fillStyle = "#2a2724"; g.font = "20px sans-serif"; g.textBaseline = "top";
      for (const [im, [x0, y0, x1, y1], x, y, w, h, caption] of tiles) { g.drawImage(im, x0, y0, x1 - x0, y1 - y0, x, y, w, h); g.fillText(caption, x, y + h + 8); }
      return { id, family, url: cv.toDataURL("image/jpeg", 0.9) }; }, { id, ZONE, FAMILY }).catch((e) => ({ id, no: e.message.slice(0, 200) }));
    if (r.url) fs.writeFileSync(`${out}/${id}.jpg`, Buffer.from(r.url.split(",")[1], "base64")); else failed++;
    console.log(id, r.no ? `FAILED: ${r.no}` : `${r.family} -> ${out}/${id}.jpg`, Date.now() - t, "ms"); }
  await b.close(); process.exit(failed ? 1 : 0); })();
