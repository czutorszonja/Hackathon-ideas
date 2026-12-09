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
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 207.5 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.9 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.9 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1302.7 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.2 KB | `dfe4fe78bc67` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `ff2246743971` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `385b7efaa319` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.5 KB | `650d9aafb0cd` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `10a0f2e4dd11` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `6e507965b108` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `b3f589d54086` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `7860adfc1c94` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.2 KB | `4648c5c86b09` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `ef27c012c2f8` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.9 KB | `bd3a08991b43` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `c18b57aabca3` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.9 KB | `94017a5c232a` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `555f9afcd47c` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `207e6f9021bd` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.5 KB | `7c26171075a5` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `fd47ae8b2e57` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.2 KB | `17c04484f47a` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `9aa0fe2cfddb` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.2 KB | `d0ad7a996036` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.9 KB | `d7832bd132cf` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.7 KB | `20c15234b50a` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `726e3773c5d7` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 12.0 KB | `e6b712fabdd8` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `8002e12ab7c4` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.3 KB | `431369331987` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `f66f0da54c25` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `2b10e3d549e5` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `cd0e4cfa3162` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.8 KB | `f003ecc9abbc` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `95b4fe99a596` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `895520254518` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `c496dcbd0b9c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `f4bd304eb2cf` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `20837ba2b847` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.0 KB | `bcd79dcdb182` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.2 KB | `067ff75f7044` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.5 KB | `f0d4343b4082` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `be08ae6cd260` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.9 KB | `4c159e7e0875` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `2738433c1846` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `76b6e46a7c9a` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `3ba953b655b9` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.9 KB | `3b558cd36324` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `71150d75b8b4` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `f045b12bb8be` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `a13ff5f812a1` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `647957b4f6ad` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `b51078bc1394` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `e20e15cb4087` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `e7af68e7ce98` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.1 KB | `ea9c94822ed4` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `601973f3141c` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `9ae03a312280` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `e25a40d88c14` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `23a4cc40213d` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `a4eb9985822a` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.2 KB | `c3d0a8482161` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `1bdeab12314e` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `c4f1f9154dd3` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `28f626972e0f` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `3ec0610e19bc` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `90f1a4429786` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `3a8451cf2edb` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `f356bc78d0de` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.3 KB | `7970a727684a` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.6 KB | `556a38a29367` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `4513db07f7da` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `0a49881b71e1` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `016b214ea6b1` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `e3445cac00fd` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `1fba4cbcc67b` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `6fdbc2c6528a` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `c5fb1caa56b6` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `2daf64398533` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `5f2c637552df` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `44721d1942d8` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `f125c802fac5` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `434c78c379ce` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `3f4d7eab008b` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `e7fa24497164` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `bbc2f62e5ee9` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `63629c42c635` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `932a7caa2e42` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `454b899ae09d` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `fb2ddee8d25b` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `b30769f583f5` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `9b2478b50b16` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.5 KB | `cd6fe088c91c` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `78369639b7a9` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `2f63e8858da8` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `ad6414762e67` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `d95ef95e2108` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `848272ab9c89` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `baef205193f8` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `36694c3fdd52` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `851519b3d08f` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `eb2b3e7d86c8` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `7ed5e521f858` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `266e2db4a0b0` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `ab095a0a9a97` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `7af5725b682f` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `cd434bbd6eff` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `2721bf825faa` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `096326208a47` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `f7ed6ba29363` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `534c273f79f8` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `103f80ac7f6b` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `63bfe581a8a8` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `834af037b80f` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `5b46f557ca8b` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `3b4ba8f27c4d` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `b9cb3b2ca0c2` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `2d4207efd203` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `b19d940d59c9` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `e7ede5db023e` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `3d98076db717` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `51c91ca85343` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `4ecf7cf1cdd1` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `b9431e1449e1` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `3fa0006b01ee` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `eaf2028f61cb` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `bb6637cf91c3` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `85af9cd0d9b3` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `6a8274197d4b` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `ed0d05666b93` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `ba0edcd45540` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `273ff3674b4f` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `115c6efbc658` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.9 KB | `e1af6c867212` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `5d6b358cc58d` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `2841acf57caa` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `277d319ba6f0` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `c1e6d3e4fadb` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `7cf80cb96826` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `0dc7495b7a70` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `682dee9a171b` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.1 KB | `e8e69dee997e` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `b2fe149b93fe` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `2e4ff4a9b7cd` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.9 KB | `fdd574a0dc7f` |
| `studio/media/hero/stills/apart-1200.webp` | 24.1 KB | `7700f8d6a806` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `6e095bfb4b82` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `7a67bd2ff4bc` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `8773a8f31e1f` |
| `studio/media/hero/stills/apart-780.webp` | 13.0 KB | `2684593fb121` |
| `studio/media/hero/stills/evening-1200.avif` | 13.1 KB | `0c08e84f608b` |
| `studio/media/hero/stills/evening-1200.webp` | 22.3 KB | `7d8457ef798b` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `42582d4eebb3` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `1c1ff8a40e41` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `6ce5d8ec64ac` |
| `studio/media/hero/stills/evening-780.webp` | 12.7 KB | `f1d463a42ed7` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.8 KB | `c2a3bfe51a19` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 68.1 KB | `a8f83ca94460` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.8 KB | `865b021e1a52` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `eaffeadef7e6` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.9 KB | `a6458977862d` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.7 KB | `b366dc0c41df` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.0 KB | `6269426ce23a` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.6 KB | `f6a157da1484` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `499a58bd3076` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `d1e98fc86657` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `604b0bb67a64` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.4 KB | `b2663c774b38` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.1 KB | `aef106cb43f9` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.0 KB | `048964e7f47c` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.1 KB | `73a736920afa` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `e657623a843e` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.3 KB | `ec5a291a6023` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `cb2f385ba92d` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.9 KB | `3a85181d4b28` |
| `studio/media/hero/stills/how-snap-1200.webp` | 33.1 KB | `ee88c5d8ac62` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `20795e513ccb` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `ecb497b90bb8` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.7 KB | `5f9bc8559ceb` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.3 KB | `d80b64207bcc` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `57ed30903c95` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `7f5e4ec63e00` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `1ada9ac4fe27` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `18147ada39e9` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `9a5574b6de53` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `95a02f2e00d2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.1 KB | `18d202ff4da6` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.7 KB | `5b042a2fe0c0` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.5 KB | `d54f960a733f` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.0 KB | `2e7a3e94fc7a` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.6 KB | `cbe29964228f` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.8 KB | `520ec4e04694` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.3 KB | `3c4ef86566bf` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.7 KB | `c5443b451c66` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `e73c1605f483` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `28844b604942` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `12dc0211cd7c` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.4 KB | `139ef1ced52d` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.8 KB | `0ea61b5e3c2e` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `ccaf3c94bb5b` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `8b308ec5667c` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `c82abfc6c93c` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.0 KB | `a283836a5a02` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.8 KB | `99b0ee178bf6` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.5 KB | `dcd2d71735dd` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `344f135bf71d` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `77810c778a61` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `115ed80b8bb8` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `c972b0513505` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.7 KB | `8523efa0b92f` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.4 KB | `40e9bc456c53` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.0 KB | `18b195a54582` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `e9ca9a2ba554` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `0c0f0d36cb6e` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.7 KB | `448342544c44` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `bf3e3a910c01` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.7 KB | `855f2b58fa2a` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `fcd5ce7399e1` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.2 KB | `f102d8a6a992` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `e8ee490d3f5c` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `23e1691e677a` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.4 KB | `3fd5c21d1929` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.4 KB | `b6d531fcbc19` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.5 KB | `66824f5b55bd` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `0e26bb2ae045` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `23034f8ff34c` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `c1c87adbedbb` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.4 KB | `8f20623a7fa8` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.8 KB | `0b922542a2b6` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.3 KB | `8f532750e7d1` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `117ced160402` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `c51afe4589c1` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `0c7ba73b9df5` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `35e115bed801` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `f4d892b5e982` |
| `studio/media/looks/bermudas/back-800.webp` | 14.0 KB | `6e5abdee26c7` |
| `studio/media/looks/bermudas/detail-400.webp` | 5.0 KB | `1c28d21a672e` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.6 KB | `d0aea0b42edd` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `d4b42d3d88a8` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `0b7166ffdfa1` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `c956c66fa080` |
| `studio/media/looks/bermudas/side-800.webp` | 15.2 KB | `ef9fd0602ab4` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `1a7509ad0cb3` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `c63254e7d698` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `ca7a77422e80` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `5749b8a07f3b` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `cdf292cabc7f` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `f66bd56185d0` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `8f01e83c0348` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `efe895208afc` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `c9bfa3c1c15a` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.1 KB | `fee0b7c8365b` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `2ce960947505` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `7b3b24efd994` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `e7516cee9573` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `17743976bec5` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `34b82fe74858` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.9 KB | `6634ca8cee92` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.0 KB | `a5c36d50bce2` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `20e9da63ec23` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `cc03cae45e76` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `d10a7ead6f46` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.5 KB | `b915ccf70abb` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.3 KB | `19bb499d7e10` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `f78a48d26ae0` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.5 KB | `f3cf610a018b` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `eada7be09c70` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `18da7d535e4f` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `1fcb77181caf` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.2 KB | `7c350ad6ac74` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `5f7b751fd803` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `db8f0daf2ee9` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `dbe25ca22473` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.9 KB | `ecfc40e9073c` |
| `studio/media/looks/trousers/back-400.webp` | 5.5 KB | `79bb2f91be8f` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `ad444972a1b3` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `e099f32e07c6` |
| `studio/media/looks/trousers/detail-800.webp` | 12.9 KB | `9551c7e682aa` |
| `studio/media/looks/trousers/front-400.webp` | 6.0 KB | `ab893f0083d7` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `27581011cd90` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `f16c34c2b599` |
| `studio/media/looks/trousers/side-800.webp` | 14.5 KB | `154cd58266de` |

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
