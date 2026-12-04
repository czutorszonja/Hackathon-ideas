// probe-scene.cjs: list what the stage draws for one capsule look (mesh names, parents, vertex counts)
// before an export, so export-scene.cjs knows which meshes to take. Offline only (../README.md).
//   node scripts/drape-library/capsule-sim/probe-scene.cjs --url http://127.0.0.1:<port>/studio/ [--look tee-mini]
const { chromium } = require('playwright');
const path = require('path');
const { openStudio } = require(path.resolve(__dirname, '../../capsule-shots.cjs'));
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const browser = await chromium.launch();
  const { page } = await openStudio(browser, arg('--url', 'http://127.0.0.1:9197/studio/'));
  const info = await page.evaluate(async (look) => {
    const { App } = await import('./js/app.js');
    const P = App.page; const r = P.loadSample('capsule', { look }); if (!r.ok) throw new Error(r.reason);
    await new Promise((res) => setTimeout(res, 800));
    const T = P.previewController._three;
    const out = { keys: Object.keys(T), meas: P.measurements, names: [] };
    T.scene.traverse((o) => { if (o.isMesh && o.visible) out.names.push([o.name, o.parent && o.parent.name, o.geometry.attributes.position.count]); });
    return out;
  }, arg('--look', 'tee-mini'));
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
