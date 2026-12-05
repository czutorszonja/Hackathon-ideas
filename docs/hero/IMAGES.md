# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27513.1 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 209.5 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.9 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.6 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1306.2 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 470.0 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.2 KB | `0ddef55d9942` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.9 KB | `6f384cffd5f3` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.1 KB | `c49fce43b250` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.6 KB | `100d2f9badbc` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `8ca0acd6ef90` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.9 KB | `1cc1fc32a43a` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `49f9de8837f8` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 12.0 KB | `c26e20434c94` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.2 KB | `192c27173f94` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.9 KB | `a16b6d47df31` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.9 KB | `d8c94e33896c` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.3 KB | `e38c93a97964` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `7cb5ee3be661` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.6 KB | `c3cf6275a435` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `3ac9f34a8e01` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.6 KB | `04cadcf27573` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 6.0 KB | `108f5f1d4225` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.4 KB | `872a5a8177cf` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `8272d38df954` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.2 KB | `cfee348835eb` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `d19175d94230` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.8 KB | `200f55822e87` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `a1aaa9ab079b` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 12.0 KB | `8fd3f3e25886` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 3.9 KB | `01c0ffaa6b4d` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.6 KB | `c1c5b376f483` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `165508ca0938` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.4 KB | `774ee6473c80` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `a94931eb1b08` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.2 KB | `774b9ea53f08` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `5b5377862aa5` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `8c7541758bbd` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.1 KB | `f8d3fbaacb2b` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.0 KB | `9d7be6b24cee` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.8 KB | `f33ae3710340` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.7 KB | `e92d66a30a97` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `0604a2348439` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.7 KB | `bb5acb35b90a` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.5 KB | `4d4a4e1e1590` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.7 KB | `e6c59a1e0e47` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.7 KB | `ad7699036d43` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.8 KB | `01fc2d7b58d6` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.1 KB | `51f17276bba4` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.8 KB | `663e36aa4ab4` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `7ec19e9c9dd9` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.9 KB | `c869d95bd28a` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `ebb96c0575e5` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.0 KB | `c7ef033edd76` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `cc8a943b9938` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `5458fd8a1580` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `8b4b64eb707a` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.1 KB | `d4e7bf7c10b2` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `6de7b8c0a7ed` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `0dbf17d4c01a` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `1da65b11eca2` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `9d703f10f5e3` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `1c876e560d01` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `91debec41db6` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `550a797230fe` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `79994d39c0ed` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `2a44d545cd1e` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `b071e8479d7a` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.2 KB | `7edbbc5ddb51` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.1 KB | `b8f8a0608329` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `7a893d6476e0` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `cdc6f1377972` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.4 KB | `f1df5a50389f` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `e17985a325e7` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `c1e89fae8447` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `1ba5d86d73ed` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `0f29a7ed8e5c` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `d9cc73798946` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `4c9a50892839` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `125be38ea4b9` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `4784af5260db` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `478d1152dcf7` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `74f3316fa9c2` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.1 KB | `d78dcbdf234c` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `13fcbeac2f04` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `ad723007e2c5` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `8ec9863ce6de` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `c7f6aa1de2d6` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `7a3439d1115c` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.2 KB | `9c57722e7bea` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `00aeb3f0a237` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `8f9a6d205b08` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `c25a5d10d6ea` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `beece0947502` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `18a0a7a585bc` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `39b69b0969ff` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `b7e9b535770a` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `dafe14ac9b3d` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `078a7ad61977` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.1 KB | `16d1ff45afe7` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `3242be5efb11` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `b122b5182b39` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `f206d00b7a39` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `e61d7b0510c1` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `f73dfb7a27f9` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `00a6c63c54e2` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `a71bd8d76bd3` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `5d1a603556cf` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `67e4276b0e29` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.5 KB | `e502a71feef2` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `9d4f706633ad` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `7d6c814032e2` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `5f12a1134c41` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `4b390c7c8196` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.3 KB | `918626ee512a` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `9d715fde8497` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `eb564c6e0ed0` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `2cc7a963bc54` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `23eff7a17680` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `a650e996a354` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `dbd25005ce39` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `530871cc6992` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `ce2c1a7bd73c` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `0413bf70d548` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `116b12dcb085` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `968005332bc1` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `56cb74bd8152` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `8b597734675a` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `73e2e9b7f0f4` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `2cbeb5467baf` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `2445ef3c9eff` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `cb64bafc365e` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `602e59e99ce6` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `d2000ecc67fa` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.2 KB | `6d12cc68280e` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `bb942763e993` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `4508fa5984ef` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `850431607bbf` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `24136bc8df40` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `9294d5be0c1d` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `b687bfe6e2d6` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `42e9761d07fd` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `11db70eaa0c3` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `138abd63b31d` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.2 KB | `984091e6a75c` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.1 KB | `d3b4f94ebc3f` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `114d30ca06f5` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `3ea551331289` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 14.0 KB | `bedc343cfb6a` |
| `studio/media/hero/stills/apart-1200.webp` | 24.3 KB | `4672dac631f6` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `ec75dbcb2773` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `ff968eadd8e8` |
| `studio/media/hero/stills/apart-780.avif` | 8.2 KB | `ac0b5e23a09d` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `2a10fbadf093` |
| `studio/media/hero/stills/evening-1200.avif` | 13.2 KB | `dc16703d4cd2` |
| `studio/media/hero/stills/evening-1200.webp` | 22.5 KB | `d951750300db` |
| `studio/media/hero/stills/evening-400.avif` | 4.0 KB | `74deef1b699d` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `56ac4516e1df` |
| `studio/media/hero/stills/evening-780.avif` | 8.1 KB | `7a12fa90b5bd` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `1e3bd4bc6ff9` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 35.5 KB | `9c0ad7d59cea` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 68.3 KB | `7f8d4d8878bd` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `eb9a7f17cf98` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.5 KB | `5802857c60bf` |
| `studio/media/hero/stills/how-lacing-780.avif` | 13.1 KB | `12a79739b27e` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.5 KB | `af5abc635a96` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.1 KB | `586464fbd265` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.6 KB | `e406689c13d8` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `b62e295b1bf1` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.7 KB | `2664b1d37a8b` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `4f002c30dee2` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.5 KB | `6916f8c53dea` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.2 KB | `afe643284c54` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `ce21e838de77` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.2 KB | `e8e15186df04` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `046e19934bf3` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.4 KB | `684425e90c7d` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.7 KB | `6ceec3061bdf` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.9 KB | `2bb7032df37d` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.7 KB | `b98c4fe65c54` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.3 KB | `18ab8cbf5ca9` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.8 KB | `07eaee2c903b` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.9 KB | `036c3f710e37` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.2 KB | `b2a55afb618b` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.4 KB | `4ee8db3879ae` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 90.6 KB | `acf75913832f` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `386ec15e6b2c` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `25eac00ee9f4` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.5 KB | `b37e7c8bbb9b` |
| `studio/media/hero/stills/how-tabs-780.webp` | 33.0 KB | `245becd9db8b` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.4 KB | `c05ff9d37afe` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 26.1 KB | `1a34ac12ac74` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.6 KB | `36e4298ca2d1` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.0 KB | `15c1abd7ed3c` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.8 KB | `c9cdce44bd09` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 14.0 KB | `331fd477b263` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.3 KB | `f0f94ee14579` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.8 KB | `5e88b50690b7` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `89a3d44b7360` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `c90998b13db3` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `af2896b7f0fe` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.6 KB | `8a849c319488` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.8 KB | `870ac5342879` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.9 KB | `d32031fb08b9` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.3 KB | `bdbe9a647cdc` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `70e54dbca252` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.9 KB | `9a2048ac7e66` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.7 KB | `72e3051e3e53` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.6 KB | `712bde688ae3` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `5343c6aaa180` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `35f30d212e0f` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `1d5585ef4c45` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `5488ddfe0223` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `1a01bdf9af12` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.5 KB | `004067c272ae` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.1 KB | `744792df61c0` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `eed9b0319d31` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `b669643d7311` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.8 KB | `c25cf4ff4238` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `c9ad52acc389` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.9 KB | `6275c4b4468e` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.8 KB | `bdb499528643` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `4856d65e8834` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `abb923461c02` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.9 KB | `daf0b2282df6` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.5 KB | `10c7cd81b593` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.5 KB | `c2ea1e8986d4` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.5 KB | `03846aa8f2e8` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `9eff041d46ed` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `3486e2fc3e9e` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `48a8b7ae9e28` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.4 KB | `d99af442901e` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 14.0 KB | `3ecdbcf2a3d7` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.1 KB | `d8b962f57731` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.0 KB | `6f60bd90e539` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `a23f834c1140` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `f06d3eeb2fbc` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.2 KB | `b7de8b5dba98` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `a156cab85329` |
| `studio/media/looks/bermudas/back-800.webp` | 14.3 KB | `941048921fa3` |
| `studio/media/looks/bermudas/detail-400.webp` | 5.0 KB | `3d568eef636c` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.7 KB | `07215aad87b3` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `74ccd7e4a245` |
| `studio/media/looks/bermudas/front-800.webp` | 15.2 KB | `bce8e61cc54b` |
| `studio/media/looks/bermudas/side-400.webp` | 6.3 KB | `d96b18175f7d` |
| `studio/media/looks/bermudas/side-800.webp` | 15.3 KB | `6b2be08029ea` |
| `studio/media/looks/evening/back-400.webp` | 5.7 KB | `3b6e14e281a4` |
| `studio/media/looks/evening/back-800.webp` | 13.8 KB | `5255cdf184ce` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `4d5b56957096` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `230e669d988f` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `c94ddbb53e13` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `1e505eff603f` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `88c34498d2a7` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `2d6af70ae7bc` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `7323c97b5714` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `766bf41a18ce` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `3bf326a2efae` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `296cc08bced1` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `83e0aeb52600` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.9 KB | `2ab67f7d319c` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.1 KB | `5fbb9ead91c8` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.9 KB | `e9c9cdc70bfe` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.0 KB | `028066b1e05d` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.2 KB | `753500db6206` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `6c0e66cdea3f` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `be7002f3eea1` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `1f0029450142` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.3 KB | `847590440101` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.6 KB | `1f80be878729` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.6 KB | `64d801107468` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.8 KB | `21b8702d06ea` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.2 KB | `ae2b0bc49b2b` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `9054509df51a` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.0 KB | `bb054df545d2` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `4b708442449b` |
| `studio/media/looks/tee-mini/front-800.webp` | 15.0 KB | `b23bef877061` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.3 KB | `33d9369e4678` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.0 KB | `6c0ab3c4aeb7` |
| `studio/media/looks/trousers/back-400.webp` | 5.7 KB | `74a8f40c4e4c` |
| `studio/media/looks/trousers/back-800.webp` | 14.1 KB | `b344b856f015` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `903e63a7a45b` |
| `studio/media/looks/trousers/detail-800.webp` | 13.0 KB | `cf698600041c` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `24f42c89f55a` |
| `studio/media/looks/trousers/front-800.webp` | 14.3 KB | `e2a3f9987f1a` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `8521952c10ee` |
| `studio/media/looks/trousers/side-800.webp` | 14.6 KB | `8708d95ab4bb` |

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
