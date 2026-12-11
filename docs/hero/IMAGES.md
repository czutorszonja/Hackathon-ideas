# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27496.3 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 206.5 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.6 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.7 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1297.2 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 465.5 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `9b7854b25dab` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `0d9fb3217f78` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `253d693a1692` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.4 KB | `38370df0054a` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `5630bc3b7351` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `1abf7652fff8` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.1 KB | `1f230279bcdb` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `5e83b90f5d0e` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.1 KB | `4ed28b79fc31` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `3c54923d72f8` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.9 KB | `f84a8795421f` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `285dab05c727` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `3f4f40b8134e` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `3454518805bd` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `be60b9df062e` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.3 KB | `94ef69f28712` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `9abbf6e30f4d` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.1 KB | `59fd14db7a7d` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `f44530ad6292` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.1 KB | `7a64db97cdae` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `e17e5d5afc27` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.7 KB | `1fb7dcc7e0e5` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.3 KB | `7f7522367d31` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 11.8 KB | `2a86501a8f42` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `15b549378acf` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.3 KB | `3be50e39adaf` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `9496f2b076b5` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `04fe5cb7bb6a` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `c1e8af4cca22` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.9 KB | `f376ea9f684c` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `a1e33fd20bf5` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `713b34379528` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `d58ae391f79c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `1aa0db5830e8` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `20837ba2b847` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.0 KB | `bcd79dcdb182` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.2 KB | `3eea818acb8a` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.4 KB | `71d6b0a572b6` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `1a61003c9426` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.7 KB | `7b5696dfc227` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `257072b033e2` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `290a4843a34e` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `3ba953b655b9` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.9 KB | `3b558cd36324` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `bbc55f517a19` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `87377f45e944` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `f39dfbfbb13d` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `ea6f0796b18b` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `656f348ffb5f` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `814b3309edf4` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `e13da9fb83cb` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `339d91741575` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `47d950b64c0d` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `689c02edae21` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `2d04375eda12` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `511e5b9e3bcd` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `71cf35d4bf26` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `dce2d4521d43` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `1c41dd9c5607` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `cc47fbc84b62` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `76a5985d854d` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `3bbc78fd4b47` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `52c898f12114` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `d6ea1462117f` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `3a1735542135` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `9ca0efa2f015` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.6 KB | `d8c79b497184` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `1b0c82cc99c7` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `1383fae6b5a6` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `e8eb74646aac` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `7dc6220afc16` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `9ad70aa3e7bd` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `44068e8e74c4` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `878c1af22a33` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `c0bbb558df2b` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.1 KB | `3de630f0068b` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `0f61149eb704` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.9 KB | `f0664a445fc4` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `ca6fa64a5c9c` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `1a9c26186956` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `72f94182ecc5` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `81ea8e871779` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `be24eed10342` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.1 KB | `ecb4adb9e1a9` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `558839efea91` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `854594225853` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `a07a191f532b` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.1 KB | `1c9628312de0` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.5 KB | `e054b0f0d780` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `0b9303b13738` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `4b6f84d2302e` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `102b973279ce` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `bd77186e05b3` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `3fc37a9ab716` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `4520f9eecb34` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `2bc999c82fc3` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `a5b23659d6fe` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `80127f24dedc` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `e7e6a35af61a` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `b25a34d7dcc3` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `233b0a2038e4` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `1d785c555ad3` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `2d77ef5a2355` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `701d77cd1cc2` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `2dc34e0969ea` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `93cabaaa1cf4` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.3 KB | `7f6c7bd96b16` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `70c6811772c5` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `3e079cde2485` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `606199b870c5` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `09c7ff8b0e8d` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `a26fda7e223b` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `5d2d58cd6643` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.2 KB | `1195212b9a8a` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `0a5a0331e4db` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `4ba16c3d5f20` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `f415e5b64baa` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `19669d6d57a7` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `202af5103184` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `6f157998a59d` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `2f2f8964d140` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `1f0e449c76a3` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `20c4d713cb12` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `8e730d70659c` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `7297a772662b` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `0972ec744ac6` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `576521260fd9` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `189c834fea07` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `d58cafe67c5a` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `26cecd93e31f` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `17dd66a92f00` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `efb168e9fa6c` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `9140bf3b4b80` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `df054df88e75` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `00b45102174d` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.8 KB | `d96578f648c5` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `91b2ab85a8e7` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.1 KB | `b9e7fad10ca6` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `64bfcacc928b` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `d19df1d18efb` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.8 KB | `626e799b3731` |
| `studio/media/hero/stills/apart-1200.webp` | 24.0 KB | `74067f9ac670` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `b2e6b4c3c2a3` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `943fe21cca74` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `1369a6786602` |
| `studio/media/hero/stills/apart-780.webp` | 12.9 KB | `2415ca03a156` |
| `studio/media/hero/stills/evening-1200.avif` | 13.0 KB | `66cb779dc789` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `2f012e02572a` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `072c1fdf3f8e` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `59120c73cdaf` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `00cb51265b0a` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `9ac8ea641b97` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.5 KB | `78c51c382f55` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.6 KB | `d74a22eb0c4d` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.6 KB | `9f11daf11b7b` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `ad95e3a12843` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.8 KB | `eb6a62330dc1` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.4 KB | `9eac7a1199b3` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.0 KB | `cade22c28859` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.7 KB | `074641f5af41` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 3.9 KB | `3817a07311b8` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `b9b33b030e80` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `371edad75e2f` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.3 KB | `eec2b5efb777` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.0 KB | `641cb2744346` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.0 KB | `1ad0b8848eb0` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.1 KB | `68ede36029a6` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `b037a87912b5` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.4 KB | `6d5973294919` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `4e547dbfa7f0` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.7 KB | `74ea77dfbb60` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.9 KB | `8fe5d906e64f` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.3 KB | `57101f713c5e` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `c90dccb60845` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.6 KB | `6eef471bb2cd` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.1 KB | `7a2e1adb8de4` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `4e7ae620216f` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `04f52653c718` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `1ada9ac4fe27` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `18147ada39e9` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `d77f51f8a351` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `18bdf34b51e2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.0 KB | `dfa171576e45` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.5 KB | `5f2206d83963` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.4 KB | `3d2b54045d5b` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.8 KB | `5418fbfe9c6a` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.4 KB | `387034cb3cb3` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.6 KB | `59c4ae6cc457` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.2 KB | `af6289916859` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.7 KB | `657eff798320` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `dc03818873fd` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `b185f42ac205` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.4 KB | `8c4d90cc573a` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.3 KB | `14260d2e8877` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.6 KB | `8017a23df20c` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `8f3aff9b8a35` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `58b252bcdcaa` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `a564bad1cb26` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.8 KB | `324f47fe0ec4` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.7 KB | `6de5297e7f29` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.4 KB | `b5d6863a74f5` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.7 KB | `755f4c8f85a6` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `13f38b66ee1f` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `950b7f734b58` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.7 KB | `833e7f1f2919` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `94470be61b76` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `291398362bb8` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.1 KB | `af89627018ac` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `29d2abda5361` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `749ee4aef4f4` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.6 KB | `139c4d7fdcf6` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `8542d7e5ccfb` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.6 KB | `d7dce5b9dd47` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `b0b2ec6f22ac` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `cf01982cf773` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `1e6e1906661d` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `e89ed0997adc` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.4 KB | `d9443869c2e8` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.4 KB | `d335744b0248` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.3 KB | `5308919edefb` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.1 KB | `bfb0c572f902` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `ece503c7ee2b` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.6 KB | `1ad930483730` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `84003dee9cd3` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.7 KB | `d6ff82c0618b` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.2 KB | `6503b2ab87f6` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `c1b1cbac0192` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `bcfa562e3527` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `1115ddbd3016` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `7d1f93ff44dd` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.6 KB | `32f7d558d32b` |
| `studio/media/looks/bermudas/back-800.webp` | 13.8 KB | `9091d655d3f6` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.8 KB | `756d5bba6ff6` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.4 KB | `84107627c940` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `1a8c7f24caff` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `29eee9221b21` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `c277cb2044a4` |
| `studio/media/looks/bermudas/side-800.webp` | 15.1 KB | `2850f432c550` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `ef6ca8bfb866` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `1155674192c9` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `9f2009a4ad29` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `99eb024c566a` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `8dccbd0ab8ee` |
| `studio/media/looks/evening/front-800.webp` | 14.2 KB | `cd2b4e1bbdc8` |
| `studio/media/looks/evening/side-400.webp` | 5.9 KB | `e33908456964` |
| `studio/media/looks/evening/side-800.webp` | 14.3 KB | `dbb1a53c62da` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `8b82f7d44b63` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `86bb880e93e6` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `b161f0a8e95a` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `04602beb7f58` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `1142492aa761` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `996b421ec3bb` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `82cb750e61a3` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.8 KB | `5058e98f4db8` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `adb9083632c3` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `6c8a6c559763` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `7673630481d6` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `b13c62f6e3bc` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `15a73adbe1f0` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.0 KB | `bd262c5ab4e3` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `b7f289d40a34` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.5 KB | `7bf1e1442c30` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `460343703a1c` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `f29b82cb8430` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `bdd3446cb536` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `df4b0c55561e` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `84276f56c6ca` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `94437a46f1b0` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `24b57804b556` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.9 KB | `6bb3c57718ac` |
| `studio/media/looks/trousers/back-400.webp` | 5.6 KB | `db0a10fd5b7b` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `e9a016b34a79` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `f7f8ef578d28` |
| `studio/media/looks/trousers/detail-800.webp` | 12.7 KB | `0a26d18b1213` |
| `studio/media/looks/trousers/front-400.webp` | 6.0 KB | `92fad35d39e1` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `773814759296` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `de3f55843aef` |
| `studio/media/looks/trousers/side-800.webp` | 14.5 KB | `2390cce783f6` |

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
