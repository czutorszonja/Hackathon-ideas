#!/usr/bin/env node
// The cloth each marketplace design needs, for the made-to-order prices (studio/js/prices.js): the metres of
// one side, laid out by the pattern engine on the maker's own cloth at the sample size.
//
//   node scripts/build-cloth-needs.mjs           writes studio/js/cloth-needs.js
//   node scripts/build-cloth-needs.mjs --check   says whether it is up to date (exit 1 if not)
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'studio/js/cloth-needs.js');
globalThis.location ??= { protocol: 'http:', hostname: 'localhost' };
const { StudioPage, shopCutMetres } = await import('../studio/js/app.js');
const { estimateFabric } = await import('../studio/js/garments/index.js');
const { cloth } = await import('../studio/js/swatches.js');
const { catalogue, tryPiece } = await import('../studio/js/collective.js');

const listed = catalogue().filter((i) => !i.set);
const rows = listed.map((item) => {
  const page = new StudioPage({ savedStores: [] });
  if (item.parts[0].kind === 'sleeve') tryPiece(page, 'vow', listed.find((x) => x.id === 'vow').fabric); // sleeves need an armhole
  const on = tryPiece(page, item.id, item.fabric);
  if (!on.ok) throw new Error(`${item.id}: ${on.reason}`);
  // its patterns as they are drafted in the outfit (a sleeve head follows its armhole), laid out on their own
  const drafts = page.derived.drafts.filter((d, i) => new RegExp(`^mk-${item.id}-\\d+$`).test(page.modules[i].uid || ''));
  if (drafts.length !== item.parts.length) throw new Error(`${item.id}: ${drafts.length} of its ${item.parts.length} pieces are on`);
  const lay = estimateFabric({ drafts }, { fabricWidthCm: cloth(item.fabric).width });
  const metres = lay.ok && shopCutMetres(lay.recommendedMetres);
  if (!(metres > 0)) throw new Error(`${item.id}: no cutting layout`);
  return [item.id, metres];
});
const text = `// Written by scripts/build-cloth-needs.mjs; do not edit. Metres of cloth for one side of each design, laid
// out by the pattern engine at the sample size on the maker's own cloth.
export const METRES = {
${rows.map(([id, m]) => `  "${id}": ${m},`).join('\n')}
};
`;
if (process.argv.includes('--check')) {
  if ((await readFile(OUT, 'utf8').catch(() => '')) !== text) { console.error('studio/js/cloth-needs.js is out of date: run node scripts/build-cloth-needs.mjs'); process.exit(1); }
  console.log(`cloth-needs.js is up to date (${rows.length} designs)`);
} else { await writeFile(OUT, text); console.log(`Wrote ${rows.length} designs to studio/js/cloth-needs.js`); }
