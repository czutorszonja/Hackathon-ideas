// node render.cjs spec.json  -> renders the shots listed in the spec with the drape viewer.
// spec: { body, bodice, old, wire, wraps: [names], w, h, shots: [{ view, label, file, show: {name: bool}, extra }] }
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = path.resolve(__dirname, '..', spec.outDir || 'renders');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const w = spec.w || 900, h = spec.h || 1100;
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(`http://127.0.0.1:8097/scratch/hero/understand/drape/viewer/index.html?w=${w}&h=${h}&v=${Date.now()}`);
  await page.waitForFunction(() => window.drapeReady);
  const info = await page.evaluate(async (s) => { window.noLoop = true; return window.drape.setup(s); }, spec);
  console.log('setup', JSON.stringify(info));
  for (const sh of spec.shots) {
    await page.evaluate((sh) => { if (sh.show) window.drape.show(sh.show); window.drape.draw(sh.view, sh.label || '', sh.extra || {}); }, sh);
    const file = path.join(OUT, sh.file);
    await page.screenshot({ path: file, type: file.endsWith('.jpg') ? 'jpeg' : 'png', quality: file.endsWith('.jpg') ? 90 : undefined });
    console.log('wrote', file);
  }
  if (errs.length) console.log('page errors:', errs.join('\n'));
  await browser.close();
})();
