const { chromium } = require('playwright');
const { openStudio } = require(process.env.WT + '/scripts/capsule-shots.cjs');
(async () => {
  const browser = await chromium.launch();
  const { page, errors } = await openStudio(browser, 'http://127.0.0.1:9197/studio/');
  const info = await page.evaluate(async () => {
    const { App } = await import('./js/app.js');
    const P = App.page; P.loadSample('capsule', { outfit: 'p5b-long-sleeve-top-trousers' });
    await new Promise((r) => setTimeout(r, 800));
    const T = P.previewController._three;
    const out = { keys: Object.keys(T), meas: P.measurements, names: [] };
    T.scene.traverse((o) => { if (o.isMesh && o.visible) out.names.push([o.name, o.parent && o.parent.name, o.geometry.attributes.position.count]); });
    return out;
  });
  console.log(JSON.stringify(info, null, 1));
  await browser.close();
})();
