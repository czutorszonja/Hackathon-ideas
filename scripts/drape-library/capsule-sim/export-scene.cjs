// export-scene.cjs: export, from the Studio's own code, what the Blender cloth bake (method B, offline
// only: ../README.md) bakes against: the proof mannequin (figure + shoes, as posed for a still front shot), the studio's
// garment meshes of each test outfit (reference only) and the 2D pattern drafts (piece outlines,
// edges, darts, notches) of every test piece, plus two extra sleeve drafts (elbow straight, wrist bell).
//   node scripts/drape-library/capsule-sim/export-scene.cjs --url http://127.0.0.1:<port>/studio/ --out export/
// (serve the repository root on <port>; the helpers come from scripts/capsule-shots.cjs in this tree)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const { openStudio, FULL } = require(path.resolve(__dirname, '../../capsule-shots.cjs'));
const OUT = path.resolve(arg('--out', 'export')); fs.mkdirSync(OUT, { recursive: true });
const OUTFITS = {
  O1: [{ uid: 'n-tee', face: 'side1' }, { uid: 'n-sleeves', face: 'side1' }, { uid: 'n-shorts', face: 'side1' }, { uid: 'n-trouser', face: 'side1' }],
  O2: [{ uid: 'n-waistcoat', face: 'side1' }, { uid: 'n-mini', face: 'side2' }, { uid: 'n-knee', face: 'side2' }],
  O3: [{ uid: 'n-tee', face: 'side1' }, { uid: 'n-mini', face: 'side1' }],
};
(async () => {
  const browser = await chromium.launch();
  const { page, errors } = await openStudio(browser, arg('--url', 'http://127.0.0.1:9197/studio/'));
  for (const [key, wear] of Object.entries(OUTFITS)) {
    const data = await page.evaluate(async ({ wear, full, key }) => {
      const { App } = await import('./js/app.js');
      const { shotPose } = await import('./js/lookbook-plan.js');
      const P = App.page; const r = P.loadSample('capsule', { wear }); if (!r.ok) throw new Error(r.reason);
      await new Promise((res) => setTimeout(res, 900));
      const ctl = P.previewController; const T = ctl._three;
      ctl.setPose(shotPose({ yawDeg: 0, framing: full, light: 'studio', motion: 'still', phase: 0 }));
      await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(res, 300))));
      T.scene.updateMatrixWorld(true);
      const meshes = [];
      const THREE = await import('./vendor/three/three.module.js');
      const v = new THREE.Vector3();
      T.scene.traverse((o) => {
        if (!o.isMesh || !o.visible) return;
        let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
        const par = o.parent ? o.parent.name : '';
        const take = par === 'figure' || par === 'figure-extras' || /:cloth$/.test(o.name);
        if (!take) return;
        const g = o.geometry; const pa = g.attributes.position; const pos = new Array(pa.count * 3);
        for (let i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld);
          pos[i * 3] = +v.x.toFixed(3); pos[i * 3 + 1] = +v.y.toFixed(3); pos[i * 3 + 2] = +v.z.toFixed(3);
        }
        const idx = g.index ? Array.from(g.index.array) : Array.from({ length: pa.count }, (_, i) => i);
        meshes.push({ name: o.name || par, parent: par, skinned: !!o.isSkinnedMesh, side: o.material && o.material.side, pos, idx });
      });
      ctl.setPose(null);
      const strip = (d) => ({ kind: d.kind, uid: d.uid, band: d.band, faceOut: d.faceOut, summary: d.summary, shape3d: d.shape3d, cut: d.cut,
        joins: d.joins, pieces: d.pieces.map((p) => ({ id: p.id, name: p.name, copies: p.copies, onFold: p.onFold, fabric: p.fabric, cut: p.cut,
          outline: p.outline, cutLine: p.cutLine, darts: p.darts, notches: p.notches, edges: p.edges, grainline: p.grainline, markers: p.markers, bbox: p.bbox })) });
      const drafts = JSON.parse(JSON.stringify(P.previewDrafts().map(strip)));
      let extra = null;
      if (key === 'O3') {
        const G = await import('./js/garments/index.js');
        const mk = (cut) => { const res = G.draftModule('sleeve', { measurements: { ...P.measurements }, fit: { mode: 'measure' }, cut }); if (!res.ok) throw new Error(res.reason); return JSON.parse(JSON.stringify(strip({ ...res.draft, uid: 'x', faceOut: 'side1' }))); };
        extra = {
          elbowStraight: mk({ sleeve: { length: 'elbow', profile: 'straight', cuff: { type: 'none' } } }),
          wristBell: mk({ sleeve: { length: 'wrist', profile: 'bell', cuff: { type: 'none' } } }),
          elbowBell: mk({ sleeve: { length: 'elbow', profile: 'bell', cuff: { type: 'none' } } }),
          wristStraight: mk({ sleeve: { length: 'wrist', profile: 'straight', cuff: { type: 'none' } } }),
        };
      }
      return { key, wear, measurements: P.measurements, meshes, drafts, extra };
    }, { wear, full: FULL, key });
    fs.writeFileSync(path.join(OUT, `${key}.json`), JSON.stringify(data));
    console.log(key, data.meshes.map((m) => `${m.name}(${m.pos.length / 3}${m.skinned ? ',skinned' : ''})`).join(' '), '| drafts', data.drafts.map((d) => `${d.kind}[${d.pieces.map((p) => p.id).join(',')}]`).join(' '));
  }
  await browser.close();
  if (errors.length) console.error('page errors:', errors.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
