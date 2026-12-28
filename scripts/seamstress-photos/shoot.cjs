// Step 1 of 2 for studio/media/seamstresses/: photographs the looks in plan.mjs with the studio's own camera, as cut-outs:
// on a dress stand (no head; arms only inside sleeves) for each seamstress's own room, or on the full figure for the
// catwalk, the stage and the shoots. Serve studio/ on port 8090 first, then:
//   node shoot.cjs <folder for the cut-outs> <part> <parts> [ada,vex]     (two parts side by side: about 20 minutes)
// Step 2: python3 compose.py <the same folder> <folder of the rooms> [ada vex]
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const [, , out, part = "0", parts = "1", only = ""] = process.argv;
(async () => {
  const { shots } = await import(path.join(__dirname, "plan.mjs"));
  const mine = shots().filter((s) => !only || only.split(",").includes(s.who)).filter((s, i) => i % +parts === +part && !fs.existsSync(`${out}/${s.key}.png`));
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1000, height: 700 } });
  p.on("pageerror", (e) => console.log("page error", e.message));
  await p.goto(process.env.STUDIO || "http://127.0.0.1:8090/#create"); await p.waitForFunction(() => window.SZUGAR_ASK, null, { timeout: 60000 });
  await p.evaluate(async () => { const { App, StudioPage } = await import("./js/app.js"); window.__s = { App, StudioPage, C: await import("./js/collective.js"), A: await import("./js/apart.js") }; await App.viewReady; });
  await p.waitForFunction(() => window.__s.App.page.previewController, null, { timeout: 120000 }); await p.evaluate(() => window.__s.App.page.previewController.whenReady());
  await p.evaluate(() => {
    // a dress stand: the figure cut flat at the neck, and without the arms no sleeve covers
    const { App, A } = window.__s, mesh = App.page.previewController._three.mannequin, cuts = new WeakMap(), NECK = 154.5;
    let g = mesh.geometry; window.__stand = null;
    const cut = (geo) => {
      const how = window.__stand; if (!how || !geo || !geo.userData.parts) return geo;
      const had = cuts.get(geo); if (had && had.how === how) return had.g;
      const c = A.bodyWithout(geo, how === "bare" ? ["armR", "armL", "thumbR", "thumbL"] : [], (n, x, y) => y > NECK + 9), P = c.attributes.position = c.attributes.position.clone(), N = c.attributes.normal = c.attributes.normal.clone();
      // the head comes down onto the cut as a flat lid
      let cx = 0, cz = 0, n = 0, r = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - NECK) < 0.7 && Math.abs(P.getX(i)) < 9) { cx += P.getX(i); cz += P.getZ(i); n++; }
      cx /= n; cz /= n; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - NECK) < 0.7 && Math.abs(P.getX(i)) < 9) r = Math.max(r, Math.hypot(P.getX(i) - cx, P.getZ(i) - cz));
      for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y <= NECK) continue; const x = P.getX(i) - cx, z = P.getZ(i) - cz, d = Math.hypot(x, z) || 1, k = (Math.min(d, r) / d) * Math.max(0, 1 - (y - NECK) / 8); P.setXYZ(i, cx + x * k, NECK, cz + z * k); N.setXYZ(i, 0, 1, 0); }
      cuts.set(geo, { how, g: c }); return c;
    };
    Object.defineProperty(mesh, "geometry", { configurable: true, get: () => cut(g), set: (v) => { g = v; } });
  });
  for (const s of mine) {
    const t = Date.now();
    const r = await p.evaluate(async (s) => {
      const { App, StudioPage, C } = window.__s, page = new StudioPage(); page.startBare(); const no = [];
      for (const [id, key] of s.wear) { const r = C.tryPiece(page, id, key || C.lookup(id).fabric); if (!r.ok) no.push(`${id}: ${r.reason}`); }
      const drafts = page.previewDrafts(), sleeves = page.modules.some((m) => m.kind === "sleeve");
      window.__stand = s.stand ? (sleeves ? "arms" : "bare") : null;
      const shot = { yawDeg: s.yaw || 0, framing: { preset: "full", yTopCm: s.top, yBottomCm: s.bottom, halfWidthCm: s.half }, light: "studio", motion: "still", phase: 0 };
      // sewn once, photographed on white and then on black (the wall turns black when the camera asks for the second shot)
      const wall = ["#ffffff", "#ffffff"], second = Object.defineProperty({ ...shot }, "yawDeg", { enumerable: true, get() { wall.fill("#000000"); return shot.yawDeg; } });
      const [onWhite, onBlack] = App.page.previewController.renderLookShots(drafts, [shot, second], { w: s.w, h: s.h, type: "image/png", supersample: 2, field: wall, flat: true, noFloor: true, keepUids: true, mannequinTone: s.tone, pose: { armAngleDeg: s.arm || 12 } });
      const load = async (url) => { const i = new Image(); i.src = url; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); return [c, g, g.getImageData(0, 0, c.width, c.height)]; };
      const [, , W] = await load(onWhite), [c, g, B] = await load(onBlack), w = W.data, k = B.data;
      window.__stand = null;
      // what shows on white and not on black is the wall behind
      for (let i = 0; i < k.length; i += 4) { const a = 255 - Math.max(0, Math.min(255, ((w[i] - k[i]) + (w[i + 1] - k[i + 1]) + (w[i + 2] - k[i + 2])) / 3)); if (a > 0) for (let j = 0; j < 3; j++) k[i + j] = Math.min(255, (k[i + j] * 255) / a); k[i + 3] = a; }
      g.putImageData(B, 0, 0); return { url: c.toDataURL("image/png"), no };
    }, s);
    fs.writeFileSync(`${out}/${s.key}.png`, Buffer.from(r.url.split(",")[1], "base64")); console.log(s.key, Date.now() - t, "ms", r.no.join("; "));
  }
  await b.close();
})();
