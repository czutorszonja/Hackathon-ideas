// The pictures of the nine small accessories The Remnant Room makes from offcuts: <id>.webp (done), <id>-cut.webp and
// <id>-sew.webp, the same files in fabric-shop/media/offcuts/ and studio/media/offcuts/. Drawn by the Studio's own renderAccessory.
// Serve studio/ first (python3 -m http.server 8097), then: node scripts/accessories/shoot.cjs [ids|all] [steps]
// for example: node scripts/accessories/shoot.cjs tote,bow done,cut     (about 15 seconds a picture without a graphics card)
const { chromium } = require("playwright"); const fs = require("fs"); const path = require("path");
const SIZE = 480, SHOTS = 28, MOST = 16500, ROOT = path.join(__dirname, "..", ".."), OUT = ["fabric-shop/media/offcuts", "studio/media/offcuts"].map((d) => path.join(ROOT, d));
/** Each in a cloth of the shop that suits it, and good together on one page. */
const CLOTH = { tote: ["cotton-drill", "stone"], "fruit-bag": ["cotton-poplin", "sage"], sash: ["oxblood-crepe", "oxblood"], scarf: ["silk-crepe-de-chine", "dusty-rose"], "pocket-square": ["cotton-poplin", "mustard"], headband: ["cotton-velvet", "emerald"], purse: ["rigid-denim", "indigo"], bow: ["cotton-velvet", "garnet"], scrunchie: ["silk-crepe-de-chine", "champagne"] };
const [, , ids = "all", steps = "done,cut,sew"] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 600, height: 700 } }); p.on("pageerror", (e) => console.log("page error", e.message));
  await p.route("**/accessories-shoot.html", (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><body style="margin:0"><div id="s" style="width:200px;height:260px"></div><script type="module">import { createPreview } from "./js/preview3d.js"; window.ctl = createPreview(document.getElementById("s"), { motion: "still" });</script>` }));
  await p.goto(`${process.env.STUDIO || "http://localhost:8097"}/accessories-shoot.html`); await p.waitForFunction(() => window.ctl, null, { timeout: 60000 });
  for (const dir of OUT) fs.mkdirSync(dir, { recursive: true });
  for (const id of ids === "all" ? Object.keys(CLOTH) : ids.split(",")) for (const step of steps.split(",")) {
    const t = Date.now(), [fabric, colour] = CLOTH[id], ask = { id, step, faces: { side1: { fabric, colour } } };
    await p.evaluate(({ id, step, faces }) => { window.ctl.renderAccessory(id, faces, { size: 32, step, supersample: 1, shots: 1 }); }, ask); await p.waitForTimeout(800); // (the weave of the cloth loads)
    const url = await p.evaluate(async ({ id, step, faces, SIZE, SHOTS, MOST }) => {
      const r = window.ctl.renderAccessory(id, faces, { size: SIZE, step, supersample: 2, shots: SHOTS, type: "image/png" }); if (!r) return null;
      const img = new Image(); img.src = r.url; await img.decode(); const c = document.createElement("canvas"); c.width = c.height = SIZE; c.getContext("2d").drawImage(img, 0, 0);
      let url; for (let q = 0.96; q >= 0.6; q -= 0.03) { url = c.toDataURL("image/webp", q); if ((url.length - 23) * 0.75 <= MOST) break; } return url;
    }, { ...ask, SIZE, SHOTS, MOST });
    if (!url) { console.log(id, step, "not built"); continue; }
    const file = Buffer.from(url.split(",")[1], "base64"); for (const dir of OUT) fs.writeFileSync(path.join(dir, `${id}${step === "done" ? "" : `-${step}`}.webp`), file); console.log(id, step, `${(file.length / 1024).toFixed(1)} KB`, Date.now() - t, "ms");
  }
  await b.close();
})();
