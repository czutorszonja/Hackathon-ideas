# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27503.6 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 207.0 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.9 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 353.0 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1302.0 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 467.0 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
| `docs/hero/baseline/` | 4 | 75.3 KB | `scripts/evidence/render-baseline.cjs` | Main's nearest look before the hero build, rendered at `31b6157` with `scripts/evidence/shots.json` | wave 0 `9dda4b1` |
| `docs/hero/before/` | 101 | 6762.8 KB | Playwright screenshots of the four local sites on main (`31b6157`) before the redesign | Taken for the UX plan (session scratch `scratch/hero/ux/before/`), copied by 0A | wave 0 `9dda4b1` |
| `docs/hero/demo/` | 4 | 552.4 KB | `scripts/evidence/sheets.cjs` (contact strip of the route frames) | `node scripts/evidence/sheets.cjs --only strips` | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/demo/nokey/` | 28 | 1628.5 KB | `scripts/evidence/capsule-route.cjs --mode nokey` | Screenshots of the Studio served from the CEA worktree (= the Capsule CF tree + docs), the prepared example answering | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/demo/scripted/` | 30 | 1794.5 KB | `scripts/evidence/capsule-route.cjs --mode scripted` | Screenshots of the Studio, its assistant runtime answered by the scripted model | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/ux/pairs/` | 8 | 719.4 KB | `scripts/evidence/sheets.cjs` (before / after pairs) | `node scripts/evidence/sheets.cjs --only pairs` (before = `docs/hero/before/`, after = this package's screenshots) | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/puzzle/`, `docs/hero/screens/`, `docs/hero/ux/` | 48 | 2610.9 KB | `scripts/evidence/capsule-evidence.cjs` | Screenshots and stage stills (`renderShot`) of the four sites served from the CEA worktree (= the Capsule CF tree) | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/timeline/` | 87 | 9915.8 KB | Screenshots, stills and composites of the sites at each stage | Captioned in `docs/DEVELOPMENT_TIMELINE.md`; dated by their file names (file times on the build machine) | commits 15-28 on main (stage 15 adds none: its images are in docs/hero/) |

## Every file

Listed per file except the wave-0 before screenshots and the timeline images, whose folders are listed above
and whose files are captioned where they are used (`docs/hero/UX-TASKS.md` pairs, `docs/DEVELOPMENT_TIMELINE.md`).

### Brand marks: The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/brand/szugar-mark-gold.webp` | 46.1 KB | `36038a263f2b` |
| `studio/brand/szugar-mark-print.webp` | 52.4 KB | `d1e41128030b` |
| `studio/brand/szugar-mark.svg` | 41.6 KB | `dd4c3731c7da` |
| `studio/brand/szugar-wordmark-700.png` | 236.0 KB | `730c6e16e663` |
| `studio/brand/szugar-wordmark-700.webp` | 71.6 KB | `30e27dde5340` |
| `studio/brand/szugar-wordmark.svg` | 69.4 KB | `d737ebce3084` |
| `studio/brand/szugar-wordmark.webp` | 215.7 KB | `272486776825` |

### Brand marks: The same mark, copied into the partner template

| File | Size | sha256 (first 12) |
|---|---|---|
| `designers/_template/brand/szugar-mark-inline.webp` | 21.2 KB | `783794ef5bfd` |
| `designers/_template/brand/szugar-mark.webp` | 46.1 KB | `36038a263f2b` |

### Brand marks: The mark in the partner shops

| File | Size | sha256 (first 12) |
|---|---|---|
| `designers/kavics/brand/szugar-mark-inline.webp` | 21.2 KB | `783794ef5bfd` |
| `designers/kavics/brand/szugar-mark.webp` | 46.1 KB | `36038a263f2b` |
| `designers/pipacs/brand/szugar-mark-inline.webp` | 21.2 KB | `783794ef5bfd` |
| `designers/pipacs/brand/szugar-mark.webp` | 46.1 KB | `36038a263f2b` |

### Studio icons: Studio favicon, touch icon and the puzzle-piece glyph

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/brand/apple-touch-icon.png` | 41.0 KB | `ff54669acba4` |
| `studio/brand/favicon-64.png` | 7.4 KB | `91174df6cb6e` |
| `studio/brand/puzzle-piece.svg` | 0.3 KB | `eaec76e96217` |

### Partner icons: Partner shop favicons

| File | Size | sha256 (first 12) |
|---|---|---|
| `designers/kavics/brand/favicon.png` | 19.7 KB | `de1044a6394f` |
| `designers/pipacs/brand/favicon.png` | 19.7 KB | `3fbd879f2c99` |

### Partner icons: The Remnant Room favicon (a spool)

| File | Size | sha256 (first 12) |
|---|---|---|
| `fabric-shop/favicon.svg` | 0.4 KB | `d06beaa9b405` |

### Partner piece renders: scripts/render-pieces.cjs

| File | Size | sha256 (first 12) |
|---|---|---|
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `01fc1265df60` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `6063ed4038cf` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `4474a7d18871` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.5 KB | `9e96a580fdcf` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `f4bc184a772b` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `e7680041811b` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `a251ce8f5262` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `693cc23d14ee` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.1 KB | `526719e36455` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `cc52da0146fb` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.9 KB | `a62abaa796d3` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `390d88d10f92` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `e679e0049854` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `ae5ec7dd4b00` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `f2a294e42a42` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.4 KB | `921420ffad88` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `303dc71fb91e` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.1 KB | `350d46a0546a` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `794cd16ef1b2` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.1 KB | `b95f95ffc261` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `0ffed6a283a2` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.7 KB | `6c12af3d5093` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `3cdd77e9e94d` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 11.9 KB | `f532a1aeeeef` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `50db22e94b50` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.3 KB | `7bfabcf067d3` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `f66f0da54c25` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `2b10e3d549e5` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `cd0e4cfa3162` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.8 KB | `be5f406ad0e3` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `95b4fe99a596` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `895520254518` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `c496dcbd0b9c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `f4bd304eb2cf` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `20837ba2b847` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.0 KB | `bcd79dcdb182` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.2 KB | `cedc01a24e49` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.5 KB | `3da12ca9f0ab` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `91b618f73794` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.9 KB | `179f9a369398` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `2738433c1846` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `76b6e46a7c9a` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `3ba953b655b9` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.9 KB | `3b558cd36324` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `71150d75b8b4` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `f045b12bb8be` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `be723d9d0f09` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `bb4674f7fd06` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `5074546c312d` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `c958672d1b39` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `2bdc6e44d8b3` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `4a20a48b7baf` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `6573855694e1` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `d17fa5cf899e` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `3008b9f3dafc` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `49d5381985d0` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `35ad0cf4f554` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `75ab50214b9f` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `92aa3e9bf3da` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `f7784b48cd8f` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `a744348c631c` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `e9cecd9c77fb` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `c3fc6f2a2489` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `07ed1c2a684c` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `6ed5814d481b` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `c6eadebc17db` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `24de2085e82a` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `e5df49cb0452` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `08fb9f507769` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `b4fcd710a760` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `9f02299e9d93` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `49347b635503` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `1e82f19faaed` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `5465c99eff38` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.5 KB | `13fb2160ee5c` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.1 KB | `dd4238e86c58` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `e15cf8fd20d2` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `71e9d93d6210` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `42da77a4a792` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `276d7f413f77` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `a1249bcaf4aa` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `1ddcc8061795` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `49b8c959e5d2` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `a7f739f2579a` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `ef7278fdada5` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `4beed15fc96f` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `d7df75fffba9` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.1 KB | `70c9976dbdfe` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.5 KB | `7d825f24a339` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `ef62bc144349` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `82f4dde49d14` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `6c7cb79bb1ef` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `0c1894d0a8d5` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 5.0 KB | `cfb596de92d5` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `acdd9c7609cd` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.4 KB | `6ede7aaf5b16` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `c7ad389499ac` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `a3b6a8623ab4` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `1eee790aa62f` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `0e964c5a74bf` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `664ce3c9a53a` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `f294f273d83e` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `eac1c68d800f` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.3 KB | `c538a2785b97` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `c476b8f7cee3` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `e1edd4c8dbf7` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `c7d1a10b17ab` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `715a5cf3ad06` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `15bc9c6c1411` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `e49dbfe925b8` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `cc3a907648f2` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `11088d38ad47` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `48ddf922ec9e` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `45b5b92b6916` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `925500dbc77f` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `de7f1a8b4333` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `d38ce8cae0f5` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `ffb4677ea6d5` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `e2c82a239624` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `9b069de48d81` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `e689f9770d26` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `97fc4092d002` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `68ace17100c2` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `5cb07ce407ed` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `cfa876f58c4d` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `0d34a96936ed` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `73e353ddde3e` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `5d50ac25deef` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `4996bb065cb7` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `f667d4a6da21` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `9926bcf282ca` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `97ba115701d6` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `cbc9015f088a` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `9f99d19627e8` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `e89f2cb6fed4` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `0668caa5cc5c` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `1d8cc78f1876` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `c63c6bfd7417` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `a7aefd17d630` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.6 KB | `b63b8dfcc74a` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.8 KB | `b8760a7ccf19` |
| `studio/media/hero/stills/apart-1200.webp` | 24.1 KB | `a79f623ab7b7` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `fc051eff1d4a` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `fb7a6b830601` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `858c10dac95e` |
| `studio/media/hero/stills/apart-780.webp` | 13.0 KB | `d6cc6e7933fa` |
| `studio/media/hero/stills/evening-1200.avif` | 13.1 KB | `fa607a181978` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `ba845a71da8c` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `775b7d27452f` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `b6f6037283e8` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `64a6a6677365` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `4b124e92f545` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.8 KB | `9f27afdb78ff` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 68.2 KB | `b334b9ab5599` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.8 KB | `ad5ca4c508f2` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.5 KB | `52d8ba2905ae` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.9 KB | `f394e8e5a52f` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.7 KB | `b4acee3cb78f` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.0 KB | `dbbcbafd1f25` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.6 KB | `bd6c3fc8e0b5` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `65fe7569cd02` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `09fbab427492` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `6d803803355f` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.4 KB | `62415ad9e7a8` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.0 KB | `6dee6e32397d` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `fa632eb38b6d` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.0 KB | `93decdd1d3c2` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `43e5e3f955d3` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.3 KB | `fea13e1daa70` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `0853684d3bde` |
| `studio/media/hero/stills/how-snap-1200.avif` | 21.0 KB | `19a1947f8fa8` |
| `studio/media/hero/stills/how-snap-1200.webp` | 33.1 KB | `2c694c439ef4` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `167445c36d26` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `b518636e4c65` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.7 KB | `fb8c48182e3c` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.2 KB | `c131bd83d31d` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `57ed30903c95` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `7f5e4ec63e00` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `1ada9ac4fe27` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `18147ada39e9` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `9a5574b6de53` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `95a02f2e00d2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.1 KB | `00ec2ee1868f` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.7 KB | `24249d12024f` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.5 KB | `fafe8f2cdaa6` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `22613a947f87` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.6 KB | `035df12a566b` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.8 KB | `dd15d3da5043` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.2 KB | `ddcf7f13df72` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.6 KB | `2676a1a60206` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `0360a03a905f` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `b1d1aadbd4f3` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `3feb00494690` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.4 KB | `ec5b160c8861` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.7 KB | `64f71829a104` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.9 KB | `9234c65004f2` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `79fe447bc2e3` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `ff39f27ea67d` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.0 KB | `15bb1fab03e7` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.8 KB | `98955e38b518` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.5 KB | `70a50a980d17` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `53c33c617e9b` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `9e4c4fc07c33` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `c0137794480b` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `e6c7cb26505a` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `263316fe09d3` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.4 KB | `97d176e4ca26` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.0 KB | `64c410564473` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `8886126e4186` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `0edbcf0e06f0` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.6 KB | `d59ea52afd3c` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `05237c98b1f1` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.6 KB | `5ef3c9f53f2f` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.7 KB | `d916d65d7afa` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `1025c3fe4ac2` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `397772a16fa6` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `5f6786d6c12f` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.5 KB | `1be7bd432e26` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.3 KB | `8e5d82f275f5` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.4 KB | `517d75ca5028` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `a36175088c23` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `3ed41fd70656` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `ba78d8d97d54` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `2bbf005147b9` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.7 KB | `5ae97b57bb1a` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.3 KB | `9ee2877191eb` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `ddbde3b4bd3e` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `ed05ca39532f` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `95db526dac0a` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `5c1f262ceb4c` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `3cc9bcb10a59` |
| `studio/media/looks/bermudas/back-800.webp` | 13.9 KB | `030214e18476` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `2ba1197bf789` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.5 KB | `d67a3c075efd` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `7d0a23153eb1` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `5246bb45e538` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `cb3fde22fe41` |
| `studio/media/looks/bermudas/side-800.webp` | 15.2 KB | `acc63151f1b5` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `38da6ab251c6` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `f568d187efb2` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `ca7a77422e80` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `5749b8a07f3b` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `f952716bdb74` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `e28006edf33d` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `b98c39661515` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `b83b291691f6` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `43065c7eed97` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `0260da39459a` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `2ce960947505` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `7b3b24efd994` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `f4a0bcf24225` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `73246d3e2d61` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `0893fb878eb5` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.9 KB | `fc01e554a537` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.0 KB | `6c8335bce063` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `1292e09d4602` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `680fe82b2539` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `d07e92640d40` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.5 KB | `b14b183dac5e` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.3 KB | `c0f65d3ad66a` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `668375d70f3b` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.5 KB | `e2ed4fe5abde` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `76ed98e992d2` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `b4ea477ace98` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `d0cc9ef35db0` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.2 KB | `dcfe8db2df36` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `a3949f303f08` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.8 KB | `5084b954182c` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `341b974d97fd` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.9 KB | `88de66d94b5e` |
| `studio/media/looks/trousers/back-400.webp` | 5.5 KB | `05f3d49461f6` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `e1db9258a27c` |
| `studio/media/looks/trousers/detail-400.webp` | 5.2 KB | `ca4dde51305c` |
| `studio/media/looks/trousers/detail-800.webp` | 12.8 KB | `ab8707ba1eb7` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `162464c05109` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `7fac247cdc66` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `3eba60264cdc` |
| `studio/media/looks/trousers/side-800.webp` | 14.5 KB | `8cb7cfbd542f` |

### Wave-0 baseline: scripts/evidence/render-baseline.cjs

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/baseline/baseline-back.jpg` | 21.5 KB | `47dc6c6e01c7` |
| `docs/hero/baseline/baseline-front.jpg` | 16.7 KB | `f7e9a1ca2814` |
| `docs/hero/baseline/baseline-hip.jpg` | 19.5 KB | `bf8574fd811d` |
| `docs/hero/baseline/baseline-three.jpg` | 17.6 KB | `8ce2efa68f6d` |

### Demo route: scripts/evidence/sheets.cjs (contact strip of the route frames)

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/nokey-strip-1440.jpg` | 135.3 KB | `3f799d241bb5` |
| `docs/hero/demo/nokey-strip-390.jpg` | 137.0 KB | `9347b0ef683c` |
| `docs/hero/demo/scripted-strip-1440.jpg` | 138.0 KB | `80f0a4aae911` |
| `docs/hero/demo/scripted-strip-390.jpg` | 142.1 KB | `c0481d826dde` |

### Demo route: scripts/evidence/capsule-route.cjs --mode nokey

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/nokey/01-home-1440.jpg` | 58.2 KB | `5dfd7483354a` |
| `docs/hero/demo/nokey/01-home-390.jpg` | 32.3 KB | `901a9a098e09` |
| `docs/hero/demo/nokey/02-tee-mini-1440.jpg` | 85.4 KB | `1fdbf3f1e878` |
| `docs/hero/demo/nokey/02-tee-mini-390.jpg` | 36.5 KB | `786d814491bc` |
| `docs/hero/demo/nokey/03-long-sleeves-1440.jpg` | 82.8 KB | `f63e1cbdd47b` |
| `docs/hero/demo/nokey/03-long-sleeves-390.jpg` | 37.8 KB | `e30c7893cd3f` |
| `docs/hero/demo/nokey/04-midi-1440.jpg` | 79.9 KB | `896851fbe488` |
| `docs/hero/demo/nokey/04-midi-390.jpg` | 36.0 KB | `886955bce470` |
| `docs/hero/demo/nokey/05-reverse-top-1440.jpg` | 81.6 KB | `280bd7f5a699` |
| `docs/hero/demo/nokey/05-reverse-top-390.jpg` | 36.8 KB | `2fe003c40b07` |
| `docs/hero/demo/nokey/06-dress-1440.jpg` | 80.8 KB | `743e28d10fc1` |
| `docs/hero/demo/nokey/06-dress-390.jpg` | 36.9 KB | `d2dd7a840307` |
| `docs/hero/demo/nokey/07-pieces-apart-1440.jpg` | 86.2 KB | `3bfeddf4df83` |
| `docs/hero/demo/nokey/07-pieces-apart-390.jpg` | 40.8 KB | `6da9e2f7a643` |
| `docs/hero/demo/nokey/08-ask-swap-reply-1440.jpg` | 83.4 KB | `762aebcce649` |
| `docs/hero/demo/nokey/08-ask-swap-reply-390.jpg` | 38.7 KB | `727b6217522b` |
| `docs/hero/demo/nokey/09-long-jumpsuit-1440.jpg` | 83.4 KB | `b7c586cef4e9` |
| `docs/hero/demo/nokey/09-long-jumpsuit-390.jpg` | 34.8 KB | `5820bcbbf314` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-1440.jpg` | 81.6 KB | `24ed8b78e6d5` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-390.jpg` | 44.1 KB | `722f0fc5d4c6` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-1440.jpg` | 81.6 KB | `4101e2bc4d47` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-390.jpg` | 36.5 KB | `bdda81af132b` |
| `docs/hero/demo/nokey/12-saved-1440.jpg` | 77.2 KB | `1236465ba7ae` |
| `docs/hero/demo/nokey/12-saved-390.jpg` | 34.9 KB | `9b623840707a` |
| `docs/hero/demo/nokey/13-your-looks-1440.jpg` | 72.9 KB | `fa8ba36f06bd` |
| `docs/hero/demo/nokey/13-your-looks-390.jpg` | 31.6 KB | `f7159e3121fd` |
| `docs/hero/demo/nokey/14-reopened-1440.jpg` | 79.9 KB | `9d3d052e765a` |
| `docs/hero/demo/nokey/14-reopened-390.jpg` | 35.7 KB | `717225331330` |

### Demo route: scripts/evidence/capsule-route.cjs --mode scripted

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/scripted/01-home-1440.jpg` | 58.2 KB | `5dfd7483354a` |
| `docs/hero/demo/scripted/01-home-390.jpg` | 32.3 KB | `901a9a098e09` |
| `docs/hero/demo/scripted/02-tee-mini-1440.jpg` | 85.4 KB | `fbba9f1a7e1f` |
| `docs/hero/demo/scripted/02-tee-mini-390.jpg` | 36.5 KB | `36e816182ada` |
| `docs/hero/demo/scripted/03-long-sleeves-1440.jpg` | 82.8 KB | `6c3977394d73` |
| `docs/hero/demo/scripted/03-long-sleeves-390.jpg` | 37.8 KB | `80abe6075561` |
| `docs/hero/demo/scripted/04-midi-1440.jpg` | 79.9 KB | `1634e17d5f12` |
| `docs/hero/demo/scripted/04-midi-390.jpg` | 36.0 KB | `bec6655fda1e` |
| `docs/hero/demo/scripted/05-reverse-top-1440.jpg` | 81.6 KB | `a7d69194dc4e` |
| `docs/hero/demo/scripted/05-reverse-top-390.jpg` | 36.9 KB | `e900c632b2a4` |
| `docs/hero/demo/scripted/06-dress-1440.jpg` | 80.7 KB | `058f41a9462f` |
| `docs/hero/demo/scripted/06-dress-390.jpg` | 37.0 KB | `84d15895bb26` |
| `docs/hero/demo/scripted/07-pieces-apart-1440.jpg` | 86.2 KB | `780289accfe1` |
| `docs/hero/demo/scripted/07-pieces-apart-390.jpg` | 40.8 KB | `62e482f78712` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-1440.jpg` | 97.8 KB | `52469392cbb1` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-390.jpg` | 41.5 KB | `ccef47e3d4f6` |
| `docs/hero/demo/scripted/09-long-jumpsuit-1440.jpg` | 80.7 KB | `9525b91249f5` |
| `docs/hero/demo/scripted/09-long-jumpsuit-390.jpg` | 35.6 KB | `9b978013d4ae` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-1440.jpg` | 96.7 KB | `51150d02de90` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-390.jpg` | 40.4 KB | `8e5de6a6132d` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-1440.jpg` | 94.7 KB | `595e49b705b7` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-390.jpg` | 39.0 KB | `a1b2efa279b2` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-1440.jpg` | 79.5 KB | `075d77114dae` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-390.jpg` | 37.6 KB | `426065603725` |
| `docs/hero/demo/scripted/13-saved-1440.jpg` | 79.9 KB | `75a2ada2b6dd` |
| `docs/hero/demo/scripted/13-saved-390.jpg` | 36.9 KB | `00ed0a864fbd` |
| `docs/hero/demo/scripted/14-your-looks-1440.jpg` | 74.0 KB | `6632301eb184` |
| `docs/hero/demo/scripted/14-your-looks-390.jpg` | 32.6 KB | `df6e6f03cbe9` |
| `docs/hero/demo/scripted/15-reopened-1440.jpg` | 79.9 KB | `424de87beaaf` |
| `docs/hero/demo/scripted/15-reopened-390.jpg` | 35.6 KB | `9df9f449d10b` |

### UX evidence: scripts/evidence/sheets.cjs (before / after pairs)

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/ux/pairs/pipacs-1440.jpg` | 97.7 KB | `c8a29a5c6bad` |
| `docs/hero/ux/pairs/pipacs-390.jpg` | 84.3 KB | `4a25284374db` |
| `docs/hero/ux/pairs/remnant-room-1440.jpg` | 99.4 KB | `f652efb45e8a` |
| `docs/hero/ux/pairs/remnant-room-390.jpg` | 103.5 KB | `95b6d5fdfd45` |
| `docs/hero/ux/pairs/studio-create-1440.jpg` | 83.9 KB | `ff4ff2d038aa` |
| `docs/hero/ux/pairs/studio-create-390.jpg` | 88.6 KB | `94cc2a060275` |
| `docs/hero/ux/pairs/studio-home-1440.jpg` | 84.6 KB | `b24082edd5bc` |
| `docs/hero/ux/pairs/studio-home-390.jpg` | 77.4 KB | `d1d4ae59c607` |

### Evidence stills: scripts/evidence/capsule-evidence.cjs

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/puzzle/after-swap-1440.jpg` | 33.7 KB | `bcc43648c85b` |
| `docs/hero/puzzle/after-swap-390.jpg` | 16.8 KB | `2d16789245ec` |
| `docs/hero/puzzle/mid-swap-1440.jpg` | 34.4 KB | `e953c11fdebf` |
| `docs/hero/puzzle/mid-swap-390.jpg` | 16.9 KB | `462bfad273d3` |
| `docs/hero/puzzle/pieces-apart-1440.jpg` | 38.0 KB | `81b6b2f39d02` |
| `docs/hero/puzzle/pieces-apart-390.jpg` | 19.9 KB | `6d109fe409da` |
| `docs/hero/puzzle/refusal-shelf-1440.jpg` | 75.5 KB | `c614ba7c0856` |
| `docs/hero/puzzle/refusal-shelf-390.jpg` | 34.6 KB | `81b4693e2a85` |
| `docs/hero/puzzle/refusal-sleeves-on-waistcoat-1440.jpg` | 69.9 KB | `113d91431bfc` |
| `docs/hero/puzzle/refusal-sleeves-on-waistcoat-390.jpg` | 37.6 KB | `aae0b4c3611d` |
| `docs/hero/puzzle/reverse-colour-only.jpg` | 57.3 KB | `c1df91aa037c` |
| `docs/hero/puzzle/side-lacing-laced-in.jpg` | 25.7 KB | `68aa6db10927` |
| `docs/hero/puzzle/side-lacing-let-out.jpg` | 26.2 KB | `047068ac902a` |
| `docs/hero/puzzle/side-lacing.jpg` | 45.2 KB | `d1eb836ddb52` |
| `docs/hero/puzzle/waist-tab-mini.jpg` | 24.2 KB | `e315d0a45c9a` |
| `docs/hero/puzzle/waist-tab-shorts.jpg` | 22.5 KB | `9b465772a89a` |
| `docs/hero/puzzle/waist-tabs.jpg` | 42.2 KB | `0d081d2d0c8e` |
| `docs/hero/screens/garment-grid-1440.jpg` | 144.5 KB | `65f236cefb91` |
| `docs/hero/screens/garment-grid-390.jpg` | 47.2 KB | `059ab66a5e5f` |
| `docs/hero/screens/garment-grid-tap-1440.jpg` | 122.4 KB | `56f20df7796a` |
| `docs/hero/screens/garment-grid-tap-390.jpg` | 47.9 KB | `eb0c0a38cfff` |
| `docs/hero/screens/kavics-first-1440.jpg` | 89.4 KB | `88d431781e9f` |
| `docs/hero/screens/kavics-first-390.jpg` | 29.3 KB | `b5bbca0cd981` |
| `docs/hero/screens/pipacs-first-1440.jpg` | 89.6 KB | `473cad76596c` |
| `docs/hero/screens/pipacs-first-390.jpg` | 28.8 KB | `3bd39ba79d4e` |
| `docs/hero/screens/remnant-room-first-1440.jpg` | 106.0 KB | `061ad9a47e87` |
| `docs/hero/screens/remnant-room-first-390.jpg` | 43.8 KB | `e69c68b00ef3` |
| `docs/hero/screens/studio-home-first-1440.jpg` | 58.2 KB | `5dfd7483354a` |
| `docs/hero/screens/studio-home-first-390.jpg` | 32.3 KB | `901a9a098e09` |
| `docs/hero/ux/focus-try-the-sample-1440.jpg` | 58.9 KB | `dab0ed29ee62` |
| `docs/hero/ux/task3-1-attach-1440.jpg` | 83.0 KB | `25051723e70f` |
| `docs/hero/ux/task3-1-attach-390.jpg` | 37.9 KB | `b5821fb55b91` |
| `docs/hero/ux/task3-2-reverse-only-sleeves-1440.jpg` | 83.6 KB | `58e2474e66ed` |
| `docs/hero/ux/task3-2-reverse-only-sleeves-390.jpg` | 38.1 KB | `cc1b8f9fe010` |
| `docs/hero/ux/task3-3-remove-1440.jpg` | 85.4 KB | `68f4f5c065cf` |
| `docs/hero/ux/task3-3-remove-390.jpg` | 36.5 KB | `3845d0bf5426` |
| `docs/hero/ux/task4-back-1440.jpg` | 85.4 KB | `b0eed96c1248` |
| `docs/hero/ux/task4-back-390.jpg` | 36.5 KB | `7ef3586f9356` |
| `docs/hero/ux/task4-fit-1440.jpg` | 71.0 KB | `1806a4fbc15f` |
| `docs/hero/ux/task4-fit-390.jpg` | 36.3 KB | `58946eb25cb3` |
| `docs/hero/ux/task4-make-1440.jpg` | 79.3 KB | `a1edff01568f` |
| `docs/hero/ux/task4-make-390.jpg` | 37.6 KB | `ac17971e91b3` |
| `docs/hero/ux/task5-back-1440.jpg` | 83.1 KB | `a3bb91ab8922` |
| `docs/hero/ux/task5-back-390.jpg` | 36.7 KB | `485fb596b8c6` |
| `docs/hero/ux/task5-pipacs-arrival-1440.jpg` | 102.4 KB | `c35348f2dd1a` |
| `docs/hero/ux/task5-pipacs-arrival-390.jpg` | 30.1 KB | `1cc168bf459c` |
| `docs/hero/ux/task5-studio-1440.jpg` | 84.8 KB | `77304210a04c` |
| `docs/hero/ux/task5-studio-390.jpg` | 44.4 KB | `e00823440c08` |
