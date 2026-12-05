# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27505.0 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 208.5 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 92.4 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.4 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1299.5 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 469.2 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `19788c332801` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `231f7b73b752` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `348b1a69a627` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.4 KB | `45d5b6908825` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `341454d68fc3` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `599be529d095` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `5fa798678de3` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 12.0 KB | `36868b8ad927` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.1 KB | `373e1afae910` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.7 KB | `ce183c8884ec` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.8 KB | `3c7fff3555fa` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `f725f9c567f4` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `bac2fd03672f` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.1 KB | `8b76e787692a` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.8 KB | `618b2fe60cd8` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.6 KB | `a3cfbd51b343` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 6.0 KB | `4958f9a236dd` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.3 KB | `f42530ae86a8` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `6ae1f17753bf` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.4 KB | `9a00ff7af301` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 6.0 KB | `83aa988e20a8` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.8 KB | `ac1a9155806d` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.5 KB | `d16d8cc658f5` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 12.2 KB | `8bfb2a0e3ce2` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 3.9 KB | `339f0183adfb` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.5 KB | `967e5204f088` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `f66f0da54c25` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `2b10e3d549e5` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `cf4ab689e5cf` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.0 KB | `89546124d397` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `95b4fe99a596` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `895520254518` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `c496dcbd0b9c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `f4bd304eb2cf` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 2.0 KB | `a844755f0d99` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.1 KB | `52702d363adf` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.3 KB | `e53df5ac2393` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.6 KB | `650e302bdcfa` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `225d8ee0e68a` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.9 KB | `21800af870ab` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `e1ea37ac58b0` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `2e9dec13e8ec` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `10ee892393a1` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `3437d8abca62` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `71150d75b8b4` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `f045b12bb8be` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `89d16b488492` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `52f2e5d0a69b` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `c857aed5c5b2` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `0d4746ad6c62` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `d672f77f5745` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `b31d3c621842` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `92a3556f101a` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `9451df54d794` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `18e25567cb19` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.0 KB | `3ba454cfecec` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `7cdf13cd96a8` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `fc21a726fcfb` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `e675f9d7e42e` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `d0e42d65eacb` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `959c4710e74a` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `16cf16825f68` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `6766ff3b8fde` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `3f45260076a3` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `a637964116ec` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `706ba04968f1` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `a68c7041bb17` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `1e7a204ceb74` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.5 KB | `ead2ebbc6690` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `c5edc089cc46` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.5 KB | `98de5e6c59dd` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `24a4c2ee7312` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `f4459219f7b2` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `1a3e86b209c7` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `d29b22c57d28` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `cdfe5f85ef98` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.2 KB | `3a4ebed17446` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `e88dcaa10fd9` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `ee94aa161985` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `18f2bf1163d0` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.3 KB | `64113d52f3d6` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `ab1714e2c581` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.3 KB | `1152eea361aa` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `1524dfa681cd` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `650624aecf15` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `660284810f25` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `481f49618a4b` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `1c69da9a938e` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `4613b03afe92` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `34f415d12fa7` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `92769899966c` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `e26f0a6f04a9` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `39bb557b3f29` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `d69bdd12fc54` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `363cf23f40c3` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `1f80f000ac1b` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `3e28b06073b9` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `f927c078132a` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `f3b8b56be156` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `3b8167321d4c` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `6b16ddddd048` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `2b1fe222ce88` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `c306959967ca` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `2bac223aa6c4` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `b016b997db3b` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.3 KB | `e8e92274311e` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `70764519681d` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `7a2f65ffe994` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.3 KB | `2dae949231e5` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `1f4dbd41f54e` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `d346b885ddf8` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `d5a500622fd0` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `00d755c5be4c` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.2 KB | `e4d816914f34` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `85bdd781d07f` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `6f99d43163ed` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `0c5ce6ffcfd2` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `5f6a3e708a74` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `cf8762ba594f` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.3 KB | `7862505a9559` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `9a4f9ee1fb5a` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `14c23d456c26` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `f43ebaacf126` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.0 KB | `19f87af779d7` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `fae7d65bceda` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `9f13a9c261ad` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `2d09a4b16c7c` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `105d49c7d5a3` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `69e8c21c8c4e` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `b51444b80b84` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `f35a66e651d6` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `103c247e41fe` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `59401bc0d7cb` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `97cba8f03247` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `6ab8a845def4` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `42233efb4e86` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `740796886f9d` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `4c1cb449c2f7` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `a4a2cc11b7ba` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.6 KB | `1778764baeed` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.9 KB | `0ddf0c8bb7d2` |
| `studio/media/hero/stills/apart-1200.webp` | 24.2 KB | `b534695d2c49` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `9e6585c81783` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `b7adec84519e` |
| `studio/media/hero/stills/apart-780.avif` | 8.2 KB | `e8c9f27f3a8c` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `093456217a4c` |
| `studio/media/hero/stills/evening-1200.avif` | 13.3 KB | `a6fad84e0012` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `f8ed89dcb8a3` |
| `studio/media/hero/stills/evening-400.avif` | 4.0 KB | `10a88a915811` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `ff2daa803c9c` |
| `studio/media/hero/stills/evening-780.avif` | 8.1 KB | `26d321428e28` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `8ef135353395` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.4 KB | `3e5f65597bd9` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.6 KB | `a8f78c26c821` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `f94769db30c1` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.2 KB | `973a2d71001f` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.9 KB | `48348e924a59` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.5 KB | `8645dd65b78f` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 13.9 KB | `ce17192cd096` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.6 KB | `65b3d5629422` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `005d8f26d002` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.6 KB | `c7ccfa85c1b2` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.3 KB | `76136f7b5ffc` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.3 KB | `c19badb3c255` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.3 KB | `b0a47ddfae24` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `01c540473417` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.2 KB | `5f18c78350f5` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `7d82453e0647` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.5 KB | `263eadfc5cbc` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.6 KB | `07b8cb610907` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.8 KB | `5eeff3a8d618` |
| `studio/media/hero/stills/how-snap-1200.webp` | 33.1 KB | `1087cb197268` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `182450b38b8c` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `4d804b2811d3` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.9 KB | `e8b1c7398bae` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.2 KB | `0bfec50d5920` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.3 KB | `7f9bb060c016` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 90.4 KB | `fa210511f81f` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `d60c4389ae26` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `3f2b4d7a80dd` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.7 KB | `527d376d2653` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.3 KB | `77b745b5b330` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 16.8 KB | `c815e07fbbaa` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.4 KB | `e7f3b47b7fa9` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.5 KB | `c9ce32a31cd3` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `479a25eeb427` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.5 KB | `3f6a85abb1de` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.7 KB | `e74eba2383b4` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.2 KB | `0f68b74d2e20` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.6 KB | `dd87c0ae18e0` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `8bd4b3556484` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `9791bfbc850f` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `abba283620e1` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.4 KB | `1d4a91bb40d9` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.6 KB | `7550f573a71e` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.9 KB | `5605f3975008` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `d010a7142363` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `8dad09e7845e` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.9 KB | `2407e6bbd6ba` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.7 KB | `8d4321888a3d` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.5 KB | `e9c7ef84d67e` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.9 KB | `b38c6313cb42` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `72a0207d5290` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `fbceeeeb7f78` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `423c5ece8877` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.7 KB | `1a389cc7e5bd` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.4 KB | `9427136d77bc` |
| `studio/media/hero/stills/midi-on-1200.webp` | 22.9 KB | `de6c79cc8a45` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.3 KB | `2606611f3cac` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `5819c5e15f99` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.8 KB | `8dfff86c4be1` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `55bf73a92379` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.7 KB | `21fde52e455d` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `6166537f8a73` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `6b779557ae54` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `d105f1daf49e` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.9 KB | `70a9ccc65a4b` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.6 KB | `100b28d66254` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.4 KB | `3bccfe7420a7` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.4 KB | `8f8777bbb175` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `a77d185dcc0e` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `d7cce8589b37` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `bb140b474a51` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `e43150d2ad70` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.8 KB | `7162c2d561fa` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.2 KB | `8c01bc2f2248` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `3bca15aaa5fa` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `cdd61bf2106d` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.5 KB | `61dde0dcdf2e` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `9234986da122` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `d19662a73a1e` |
| `studio/media/looks/bermudas/back-800.webp` | 14.2 KB | `fe65f16ea5c4` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `4c4c6856d2ef` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.7 KB | `4fba94883381` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `742d303d1721` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `6410d89b7121` |
| `studio/media/looks/bermudas/side-400.webp` | 6.3 KB | `004404022164` |
| `studio/media/looks/bermudas/side-800.webp` | 15.3 KB | `b164f2078e4c` |
| `studio/media/looks/evening/back-400.webp` | 5.7 KB | `4db3899294a3` |
| `studio/media/looks/evening/back-800.webp` | 13.9 KB | `6f0dd978cbe8` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `6ed72df4703c` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `0a27ab99205f` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `a90705b4a03c` |
| `studio/media/looks/evening/front-800.webp` | 14.2 KB | `b9519366852b` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `3fb999db4275` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `50a11ba47b47` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `c6a8ff67b4f2` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.6 KB | `d1ac09654ed3` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `260464dcc321` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.4 KB | `dcb2df31a9d7` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.0 KB | `eb6181d415a9` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `154feab24d4b` |
| `studio/media/looks/jumpsuit/side-400.webp` | 5.9 KB | `ad164e63a467` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.8 KB | `f6193673fee3` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.0 KB | `18e19af9b399` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.3 KB | `a099d57badbf` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `2d69b7849b37` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.2 KB | `a6828874eff6` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `1c28c8b6eaa5` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.1 KB | `54c0dc8529f9` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.6 KB | `aee0c9ceff35` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.8 KB | `e14ee974ca3f` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `0fb7df8bd8d1` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.3 KB | `eab376cb1774` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `2d65388d6c67` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.0 KB | `a1bed2b8d347` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `0bbe0e35e02a` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.8 KB | `498ae4fc2583` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `6134f868ce53` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.0 KB | `70cd9984e404` |
| `studio/media/looks/trousers/back-400.webp` | 5.7 KB | `e635b1866dea` |
| `studio/media/looks/trousers/back-800.webp` | 14.0 KB | `1c4f4c2bc6f4` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `43795857ed7f` |
| `studio/media/looks/trousers/detail-800.webp` | 12.9 KB | `effeb95dd56c` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `81abc763b43f` |
| `studio/media/looks/trousers/front-800.webp` | 14.6 KB | `cebd9e05f717` |
| `studio/media/looks/trousers/side-400.webp` | 5.8 KB | `53247cda8698` |
| `studio/media/looks/trousers/side-800.webp` | 14.3 KB | `482d4564ef2a` |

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
