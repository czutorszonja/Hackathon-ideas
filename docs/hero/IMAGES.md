# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27525.8 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 210.9 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 90.7 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 356.8 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1312.3 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 472.3 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.3 KB | `230a33ac268c` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 12.0 KB | `422b9ff90e1c` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.1 KB | `4b6aec7b7882` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.7 KB | `f60ebb36920d` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.3 KB | `fa1fac9042e3` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 12.1 KB | `ae0ab4d9a552` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.3 KB | `a9ce8c4df846` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 12.1 KB | `087e2cb2be4b` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.3 KB | `5de82983edc2` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 12.0 KB | `2a596eb6b479` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 5.0 KB | `b080c829dcdf` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.3 KB | `c3bb0505112e` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 5.0 KB | `9f7461e71e21` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.5 KB | `6c59e4e77aa7` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.7 KB | `683a4c29249c` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.6 KB | `947f6977a140` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 6.0 KB | `889ed4694e00` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.4 KB | `120be892e5f8` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `335f04b63a03` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.3 KB | `fd8a9532b504` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.9 KB | `6a715427f1da` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.8 KB | `1d20da3d70c0` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.5 KB | `39da2cecb4cf` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 12.1 KB | `c2960f9bb349` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `a859392b9afc` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.5 KB | `99c43d485229` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `4b6e336e8946` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.4 KB | `a6a3971abea8` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `ffa84920b140` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.2 KB | `e170238b4ff8` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 0.7 KB | `bb350844a600` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.4 KB | `ff6eb6adea10` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.1 KB | `274726d772a2` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.0 KB | `d9237895f10f` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.7 KB | `15199e0d843c` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.6 KB | `94cb93486b6d` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `7b41f29a9bf9` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.8 KB | `e2807115e78f` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `7ca14170e555` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.7 KB | `97ad5e2b7549` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `29f32cc8fcb9` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.7 KB | `332c3cee5d3a` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.1 KB | `c0ab4305edcb` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.7 KB | `1faffcad8fa8` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `ed2d2bd6d63a` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `7f17d7e1d651` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `d27d78932707` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.0 KB | `b76df19b0ed7` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `50d3578bc03a` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `83fe94c96d18` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `646c525d96f4` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `266b9b021ea9` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `ab00ac497d89` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.1 KB | `1f52281a289e` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.4 KB | `8f3bc661d0fa` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.2 KB | `b09b0b42fd0a` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.4 KB | `6b50b21c59d7` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `3a305c026834` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `c037c8a04836` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.2 KB | `b9c3e58bc094` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `d78bb01e8ab0` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 5.0 KB | `bf2baf73f24f` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `91a51e4dde16` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.1 KB | `978f4c174b8b` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `d172015107d6` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `72896b79f924` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `38739e73e9a3` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `389a414aa105` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `19c239854178` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `d0a0f90d4c4e` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `d297a451d137` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `855758b01714` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `36cd2bf7a466` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `0075c75569f0` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `6bca8eb07763` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `a2b7ce5219c7` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `1dee9b59ea54` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.2 KB | `6ce624feab03` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `1d910146fa27` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.9 KB | `12c6f2f80fa6` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.5 KB | `4d3e95bde1f3` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `622f25d955d8` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `36991b9118f4` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.2 KB | `3b4288bfa46c` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `fd00fe2dbd20` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.3 KB | `e8c7a407bb59` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `764bd16c999a` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.3 KB | `150ca69ce8da` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `33cdde03478e` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.3 KB | `f14aa54bcbb8` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `f6e14271fba6` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.3 KB | `7e6ae16295cb` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.4 KB | `aa7ccb0f4715` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.1 KB | `6b9856cd8ada` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `84ddd1fa580d` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 5.0 KB | `38787593b133` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `1ed492e45e80` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.6 KB | `85cccd8d2bd5` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `979d4db63cbb` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `510945d61d1a` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `b52d55614fa8` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.4 KB | `5c89c06b0f7b` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `d9706a7d3125` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.5 KB | `5ba02379277c` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.6 KB | `20ae933df272` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `bb44b47ff996` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `6aaaaa0428c6` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `48257f7138d9` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `6a2a5d733a25` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `097f78310160` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.3 KB | `5c98fa38ee12` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 5.0 KB | `e41c208eea83` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `38bef8a9310d` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `a19a3479e01c` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.4 KB | `a0f58921a717` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `6edc135b863f` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.4 KB | `63db6374bbdf` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `0d41225fef3b` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.4 KB | `f4ceecd661c1` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.3 KB | `bb4e88cb34a6` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `a006994222e3` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.3 KB | `5f1c59a06717` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `784030480951` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.4 KB | `f06993c3dc19` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `741293fbe3d6` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `4a82c402494c` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `51a548e700bd` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.3 KB | `54214a1eae3b` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `515ed823658e` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `5a84092179f9` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `2e097d90e4ab` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.9 KB | `955d8bb37d8d` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `18c9b9cd3f16` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `1cd90bded4c4` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.3 KB | `354fa6d56d33` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `750ae3842f1d` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.3 KB | `f90dc5d106ac` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `891601cc8dd7` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `0bb0f893fdc7` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.1 KB | `0a9274c7c1cc` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `63847fdf6e39` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `12625584a69f` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 14.0 KB | `f1f1723481fb` |
| `studio/media/hero/stills/apart-1200.webp` | 24.4 KB | `8c326efb42ab` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `9576f43eb3db` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `afa190014ece` |
| `studio/media/hero/stills/apart-780.avif` | 8.3 KB | `7be113402da5` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `224615217d52` |
| `studio/media/hero/stills/evening-1200.avif` | 13.3 KB | `2b4f46590f5b` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `9dd31afcbb21` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `95c4c1e149ad` |
| `studio/media/hero/stills/evening-400.webp` | 5.5 KB | `46477129bbe6` |
| `studio/media/hero/stills/evening-780.avif` | 8.1 KB | `b1dd64e45995` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `72f15663bd55` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 35.6 KB | `ce62438d33c3` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 68.3 KB | `76777e3d5aab` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `2a9f8b2b913e` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.5 KB | `da27c9fbca80` |
| `studio/media/hero/stills/how-lacing-780.avif` | 13.1 KB | `4b5db068233f` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.5 KB | `7099880edd85` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.1 KB | `7c35e61ddf89` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.7 KB | `3ab605e30781` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.1 KB | `3c1cc2c77df2` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `07c84d57a403` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `5b103350b6cb` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.5 KB | `4a72775d500a` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.4 KB | `6323e7dcda78` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.0 KB | `f94202bd605d` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.2 KB | `ee304e862f6b` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `061fab00c7c7` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.5 KB | `575c915e4fec` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.6 KB | `ef3ab7182c35` |
| `studio/media/hero/stills/how-snap-1200.avif` | 21.3 KB | `a66946191652` |
| `studio/media/hero/stills/how-snap-1200.webp` | 33.1 KB | `a2e329400beb` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `63c3783285bf` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.9 KB | `327435bf609c` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.9 KB | `cc163596b1ef` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.2 KB | `b9861bb94957` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.1 KB | `5ed48b1f6fdc` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 90.5 KB | `78441a87f3a8` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `79742fcfa38e` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `896fc1059890` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.6 KB | `4d5740a829c1` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.3 KB | `42a2c34f982e` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.6 KB | `5b0c466e0299` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 26.1 KB | `479f915b7516` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.6 KB | `031fdee0cff8` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.1 KB | `2f70f4f2d609` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.9 KB | `3b39134dd01e` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 14.0 KB | `a1f9d1e7cc7a` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.5 KB | `c6cd1479227d` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 24.0 KB | `678ad1e5cd06` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.1 KB | `17809db4d5f9` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `7e0d77d6bacd` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.6 KB | `8b48d9f2c0e4` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.6 KB | `6e4694e62be5` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 15.0 KB | `f1f0eec127ea` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.2 KB | `978fd59f919e` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.3 KB | `cd5c29ec54ab` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `8104e6fc530a` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.1 KB | `cbc7295d9c12` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.9 KB | `5248532c0af0` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.8 KB | `f04535be0b7b` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 24.2 KB | `1629fc8bc58e` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.4 KB | `1c71b31a1618` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `7076f2829504` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.9 KB | `2d03b4b2f55a` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.8 KB | `649a335cb49f` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.7 KB | `9d4bc8d1776e` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.3 KB | `152d8d2b9e14` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.3 KB | `1bb885c5a32f` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.8 KB | `d87852ac4a1b` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.9 KB | `290c003d6797` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.1 KB | `75a59b64bb6c` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 15.0 KB | `6510a5a7b1ef` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 24.0 KB | `0bae400ee97b` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `2dd1f85cb892` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `9226587038df` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.9 KB | `53057790cb46` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.6 KB | `eedb8f5aa437` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.6 KB | `d4363362c185` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.8 KB | `304b87bd44d9` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `ff834a2a61bf` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `c3ba59f0abe4` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.8 KB | `15a5d8183e82` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.6 KB | `fc1b4d730fae` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 14.0 KB | `e0c722af5282` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.3 KB | `f5311a489196` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.0 KB | `c673736fe66b` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `51b684020c76` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `e635fec5a20a` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `50f7f1ba1dd6` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `783393de45ba` |
| `studio/media/looks/bermudas/back-800.webp` | 14.2 KB | `ea9590b492fb` |
| `studio/media/looks/bermudas/detail-400.webp` | 5.0 KB | `eed202317a85` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.9 KB | `7bdcf53b034e` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `c92ececb681f` |
| `studio/media/looks/bermudas/front-800.webp` | 15.4 KB | `1c064d1bdd63` |
| `studio/media/looks/bermudas/side-400.webp` | 6.4 KB | `fa80e1a7f4bf` |
| `studio/media/looks/bermudas/side-800.webp` | 15.5 KB | `6f9688d229cd` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `e1c33c068d53` |
| `studio/media/looks/evening/back-800.webp` | 13.7 KB | `dd06d98d4904` |
| `studio/media/looks/evening/detail-400.webp` | 3.6 KB | `4d62227b4ffd` |
| `studio/media/looks/evening/detail-800.webp` | 9.6 KB | `6249ca67044a` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `7a3891b67713` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `e1e5be546275` |
| `studio/media/looks/evening/side-400.webp` | 6.1 KB | `e241b3029fe5` |
| `studio/media/looks/evening/side-800.webp` | 14.5 KB | `2f13f47d5102` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `58611afb8f39` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.3 KB | `0fcb96ec3b85` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `154b6c5802e6` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `c976731f5e24` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `cb5f360ebf06` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.9 KB | `c3ecd5258769` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.2 KB | `4e425da98eee` |
| `studio/media/looks/jumpsuit/side-800.webp` | 15.0 KB | `47c94bf77fd1` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.1 KB | `40ac89861e94` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.3 KB | `f0825ce84a97` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `dc7f85fb797b` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `eff168058a04` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `22f953080d90` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.4 KB | `1e33a201fa19` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.7 KB | `ec9468a1e10f` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.9 KB | `531e7bc15697` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `333f202f81a6` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.2 KB | `de31e5169c78` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `bec4b0131ffd` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `4c810252e3bd` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `ba84301e73fb` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `f6b3defc1ac8` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.3 KB | `0622784881d5` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.4 KB | `c6fb552c33f2` |
| `studio/media/looks/trousers/back-400.webp` | 5.7 KB | `48a598639f81` |
| `studio/media/looks/trousers/back-800.webp` | 14.1 KB | `12640da52f86` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `5fb7dd08cbc5` |
| `studio/media/looks/trousers/detail-800.webp` | 13.0 KB | `5e3cf6c70813` |
| `studio/media/looks/trousers/front-400.webp` | 6.0 KB | `332c6b68abf6` |
| `studio/media/looks/trousers/front-800.webp` | 14.5 KB | `0a3baa478fa4` |
| `studio/media/looks/trousers/side-400.webp` | 6.1 KB | `41688712b44f` |
| `studio/media/looks/trousers/side-800.webp` | 14.9 KB | `495d57e3f921` |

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
