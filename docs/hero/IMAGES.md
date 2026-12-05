# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 28202.2 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 220.3 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | C5A `760cd22` |
| `studio/media/hero/stills/flat/` | 24 | 112.3 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | C5A `760cd22` |
| `studio/media/hero/stills/grid/` | 94 | 360.1 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | C5A `760cd22` |
| `studio/media/hero/stills/` | 90 | 1998.0 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | C5A `760cd22` |
| `studio/media/looks/` (6 folders) | 48 | 480.4 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | C5A `760cd22` |
| `docs/hero/baseline/` | 4 | 75.3 KB | `scripts/evidence/render-baseline.cjs` | Main's nearest look before the hero build, rendered at `31b6157` with `scripts/evidence/shots.json` | wave 0 `9dda4b1` |
| `docs/hero/before/` | 101 | 6762.8 KB | Playwright screenshots of the four local sites on main (`31b6157`) before the redesign | Taken for the UX plan (session scratch `scratch/hero/ux/before/`), copied by 0A | wave 0 `9dda4b1` |
| `docs/hero/demo/` | 4 | 557.6 KB | `scripts/evidence/sheets.cjs` (contact strip of the route frames) | `node scripts/evidence/sheets.cjs --only strips` | C5B (this package) |
| `docs/hero/demo/nokey/` | 28 | 1558.2 KB | `scripts/evidence/capsule-route.cjs --mode nokey` | Screenshots of the Studio served from the C5B worktree (= C5A tree + docs), the prepared example answering | C5B (this package) |
| `docs/hero/demo/scripted/` | 30 | 1730.3 KB | `scripts/evidence/capsule-route.cjs --mode scripted` | Screenshots of the Studio, its assistant runtime answered by the scripted model | C5B (this package) |
| `docs/hero/ux/pairs/` | 8 | 701.5 KB | `scripts/evidence/sheets.cjs` (before / after pairs) | `node scripts/evidence/sheets.cjs --only pairs` (before = `docs/hero/before/`, after = this package's screenshots) | C5B (this package) |
| `docs/hero/puzzle/`, `docs/hero/screens/`, `docs/hero/ux/` | 48 | 2706.3 KB | `scripts/evidence/capsule-evidence.cjs` | Screenshots and stage stills (`renderShot`) of the four sites served from the C5B worktree | C5B (this package) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.2 KB | `66a08e4b2434` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 12.3 KB | `12246700935c` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `cbea921f3515` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.6 KB | `7749bcc408b4` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `18fe8e54af9b` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.9 KB | `95d6b9bf42dd` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `ed74a5ebdfd1` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.9 KB | `c4e223308b5d` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.0 KB | `1ef653ed7fac` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `ad7ddfd48b76` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 5.0 KB | `129cb74d55c4` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.5 KB | `ed095a6a8b8d` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.9 KB | `a1bffb5f97ac` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.5 KB | `f55bee8a0a88` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `d1c614985a1a` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 15.1 KB | `569f4d8e3886` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `3076f4ec9010` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 15.1 KB | `36465b1c8c66` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.7 KB | `1cb874cd2600` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 14.6 KB | `d38e12353c0e` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.7 KB | `077194435782` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 14.3 KB | `033298b392fa` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `e0d0208a7cc8` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 14.9 KB | `cb725da1acab` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.7 KB | `1f9dc4b704b9` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 10.3 KB | `a21f61c40de8` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.7 KB | `b0cafee91e5a` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 3.3 KB | `6ff904e0db49` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 3.5 KB | `5beb070d12b6` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 7.8 KB | `3912142a5008` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.1 KB | `275a7ead47da` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.4 KB | `d50ba192ab0f` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.5 KB | `d03cdc7c6517` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 5.5 KB | `b01540b5472a` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 2.1 KB | `5142d009c166` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.7 KB | `f76bbb6ef0c9` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 2.3 KB | `91593f905f2f` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 5.0 KB | `4480ab3c7cdd` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 5.3 KB | `0318c671bc17` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 11.7 KB | `3b7698904927` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 3.5 KB | `53b29b12e49c` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 7.2 KB | `36c99e24aa84` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.0 KB | `170d02ba515e` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.6 KB | `f1a6cc2c6e48` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 3.0 KB | `0b0880a21500` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 6.1 KB | `4918af1b604b` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.8 KB | `1f851c0cd6ae` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 6.1 KB | `b4248264d2b7` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `45695be3cd1e` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.3 KB | `a018190e5f80` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `fe33978a6971` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.1 KB | `adfa594b1893` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.4 KB | `318c05262996` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.3 KB | `5bc0d180ad1d` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.4 KB | `212163629fd3` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.3 KB | `81e097251420` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.4 KB | `af7976ea1bc4` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.2 KB | `1f4af28d7bff` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `23cc1262a434` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.0 KB | `f738c7248b3b` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.3 KB | `0194fc7b1d29` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 5.0 KB | `594c6a7c68d3` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.4 KB | `3eee63df1923` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.3 KB | `235114a2880b` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `e54a068644a7` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `07e525b2e492` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `68412c6df5db` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `fea7089e8b42` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `1973e4d048a0` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.4 KB | `9d5e9540445b` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `81d2c5e2e4a3` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.5 KB | `97a90e83ecc3` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `b090ac20ccea` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `d37ea77e2afb` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `ff9c1f12c5fc` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `d7c5769047f6` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `e5df73c7c8d0` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.2 KB | `33cd1da926a4` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.6 KB | `cdb3b833e54e` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 5.5 KB | `e156dcc90917` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.5 KB | `054b500cab80` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `e49c8f21e1ab` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `240684509ab1` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.2 KB | `bfa09f927812` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `a2727fa25abb` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.4 KB | `2af2d2fdcc5b` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.5 KB | `5b3586e9fce9` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.4 KB | `b2f859092920` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `cd9987e06f2f` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.4 KB | `204dd33fc1f2` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `9c8644c2e299` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.3 KB | `9a1da42b7ffc` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `69f1d3e369a4` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.2 KB | `124f8119cb0a` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.5 KB | `55c23db8f6d1` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 5.5 KB | `19cade806023` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `c7df2263395b` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `9374fd4e5804` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `fdce939607a0` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `a8dfaff38ce5` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `0dec2514fe21` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.5 KB | `815123ae8411` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `5620cc88dd6e` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.5 KB | `f017e74e7123` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `409c1d34ff5c` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `24dea3b3cbc3` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.4 KB | `89f93c72c4fb` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `e360595c51f0` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `21393f8d3d49` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `fba44745cace` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.5 KB | `1a10a9fdcca0` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 5.5 KB | `9330bb26d57d` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `62e6dbe9ed8f` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.4 KB | `d1b7068351ef` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `3c293ee30bfe` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.2 KB | `6c95e5b80c4b` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.4 KB | `0e599197ac7a` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `255cb49dd577` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.4 KB | `c5f8cbb228e5` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.4 KB | `c53a0f2673fa` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `bfbe6a8be2df` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.4 KB | `1228a94955a7` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `a3acfc72fdc1` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.2 KB | `564e71a453a3` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `2165bd3a5b9a` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `cb4af771bfea` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.4 KB | `a0b1a387cfb4` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.3 KB | `e586364e6ad4` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `57d4f07fb642` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.1 KB | `711a3d637493` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `4e916e893da6` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.9 KB | `1268e0b37afd` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.3 KB | `0880950952ed` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 5.1 KB | `18f34629b865` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.3 KB | `963886901b47` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `18a465e2dc50` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.3 KB | `c6616ab5f1ad` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 5.0 KB | `207ecedf53b9` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.2 KB | `0837fa9ef36d` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 4.9 KB | `25038585f832` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.2 KB | `65b231e11049` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.8 KB | `1f9a43469a33` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 14.2 KB | `dec4e98dbb1c` |
| `studio/media/hero/stills/apart-1200.webp` | 24.3 KB | `ea054f8b52b5` |
| `studio/media/hero/stills/apart-400.avif` | 3.8 KB | `d7f34c30699d` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `2ee432c1ab18` |
| `studio/media/hero/stills/apart-780.avif` | 8.2 KB | `9bc19910ca1b` |
| `studio/media/hero/stills/apart-780.webp` | 12.9 KB | `9a391d41d085` |
| `studio/media/hero/stills/evening-1200.avif` | 13.5 KB | `6b09ac733a42` |
| `studio/media/hero/stills/evening-1200.webp` | 22.7 KB | `9e6361c95f34` |
| `studio/media/hero/stills/evening-400.avif` | 4.0 KB | `1bec0895f94a` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `937dc6bfae66` |
| `studio/media/hero/stills/evening-780.avif` | 8.2 KB | `57e28b830e75` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `05a1c0180e99` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 135.9 KB | `737916cb68f4` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 139.2 KB | `a5d7eff9ef14` |
| `studio/media/hero/stills/how-lacing-400.avif` | 14.5 KB | `a0cb367eec3d` |
| `studio/media/hero/stills/how-lacing-400.webp` | 20.7 KB | `e09a7e7e2d72` |
| `studio/media/hero/stills/how-lacing-780.avif` | 62.5 KB | `b5a5390c3e58` |
| `studio/media/hero/stills/how-lacing-780.webp` | 64.3 KB | `0916891d61bf` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 17.1 KB | `a44d30a9d7ca` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 30.7 KB | `1844760fa470` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.1 KB | `e4d858bea217` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.9 KB | `bfedbe1100ae` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.7 KB | `395fcd4d3593` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 14.0 KB | `2d27992afda6` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.7 KB | `b705e6ddeb6d` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `10917aca2383` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.1 KB | `569f790bdd1c` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `9a3189d75e4d` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.5 KB | `133f8c3f2a01` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `b930db75734b` |
| `studio/media/hero/stills/how-snap-1200.avif` | 22.2 KB | `353121b38c58` |
| `studio/media/hero/stills/how-snap-1200.webp` | 34.0 KB | `67c191be8cff` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `4f200bf10030` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.9 KB | `9e079c3849b7` |
| `studio/media/hero/stills/how-snap-780.avif` | 13.2 KB | `03282edf9f60` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.5 KB | `e99bd068b3ef` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 135.2 KB | `2a93782358d2` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 115.0 KB | `43618ad3904e` |
| `studio/media/hero/stills/how-tabs-400.avif` | 16.0 KB | `1c635b41b3bc` |
| `studio/media/hero/stills/how-tabs-400.webp` | 25.5 KB | `06e1ad6daf23` |
| `studio/media/hero/stills/how-tabs-780.avif` | 71.9 KB | `767ce0b05e0b` |
| `studio/media/hero/stills/how-tabs-780.webp` | 76.8 KB | `aa56f9b72a1d` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 54.9 KB | `a3a1edd68f32` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 83.2 KB | `7b01c585d912` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 5.0 KB | `3abe5a382ae2` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.6 KB | `69392aa17161` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 16.0 KB | `a8b42de81a2b` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 25.6 KB | `619ee6478e54` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 15.5 KB | `dfddde9a7e85` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 25.4 KB | `1136c8f9aec1` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.1 KB | `05869000cf8b` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.8 KB | `7a88024a140e` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.7 KB | `f72e8cc6e55b` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.8 KB | `1e65fc726bbd` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 15.3 KB | `d20720fdd11a` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `e80db3015cc2` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `6e224be462cf` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 5.8 KB | `2cdbf6fdb84e` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.0 KB | `489e8c238b3b` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.5 KB | `396c7b243ffd` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 15.2 KB | `a61ca60cd212` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 24.4 KB | `08081c6ed5fb` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.4 KB | `2808cdf4ee39` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `27cdfdb9d9bc` |
| `studio/media/hero/stills/midi-dress-780.avif` | 9.1 KB | `d011c9279d9c` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.8 KB | `77d3510cab95` |
| `studio/media/hero/stills/midi-on-1200.avif` | 16.0 KB | `b498a01344e6` |
| `studio/media/hero/stills/midi-on-1200.webp` | 24.6 KB | `b988aa2a79eb` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.3 KB | `81f4f5cc70e4` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.7 KB | `42080d95286d` |
| `studio/media/hero/stills/midi-on-780.avif` | 9.0 KB | `a1809981b272` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.6 KB | `0de79553488d` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 16.2 KB | `46037b75dc8b` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 25.3 KB | `3ca923e100eb` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `f74553374d80` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `9c8d6133c3d9` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 9.2 KB | `7f53913f078e` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 14.3 KB | `31bcf2987f90` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 15.3 KB | `feef462b32e3` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 24.1 KB | `3599e5208c66` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.3 KB | `203c7d3cdfc6` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `dad078daf92a` |
| `studio/media/hero/stills/swap-legs-780.avif` | 9.0 KB | `a244d0565ff5` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.5 KB | `d5aeaa073ce3` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 14.8 KB | `f7c71d71cb3e` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 24.5 KB | `3cddbc99555c` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.2 KB | `105253f86f5c` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `dfeb5217fd8e` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.7 KB | `fbca23a2d2d1` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.8 KB | `b3f02bab3da6` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.9 KB | `75172397ba52` |
| `studio/media/looks/bermudas/back-800.webp` | 14.9 KB | `16bc49313979` |
| `studio/media/looks/bermudas/detail-400.webp` | 5.0 KB | `9af317732ec6` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.8 KB | `6a8f7895f6bb` |
| `studio/media/looks/bermudas/front-400.webp` | 6.3 KB | `95e7c68d88f9` |
| `studio/media/looks/bermudas/front-800.webp` | 15.7 KB | `318ae4f0da7c` |
| `studio/media/looks/bermudas/side-400.webp` | 6.5 KB | `12f464c4be31` |
| `studio/media/looks/bermudas/side-800.webp` | 15.9 KB | `2396d2884621` |
| `studio/media/looks/evening/back-400.webp` | 5.9 KB | `99ce5ea7ff4a` |
| `studio/media/looks/evening/back-800.webp` | 14.2 KB | `e7c91779fe2f` |
| `studio/media/looks/evening/detail-400.webp` | 3.5 KB | `45dc58ba7ac7` |
| `studio/media/looks/evening/detail-800.webp` | 9.5 KB | `55883a54bf88` |
| `studio/media/looks/evening/front-400.webp` | 6.1 KB | `23d4404e3cc8` |
| `studio/media/looks/evening/front-800.webp` | 14.5 KB | `b6101bc1ee85` |
| `studio/media/looks/evening/side-400.webp` | 6.1 KB | `fc88126f7d26` |
| `studio/media/looks/evening/side-800.webp` | 14.5 KB | `a2d913b6719d` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.6 KB | `0eaa8a6e3b92` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.9 KB | `c2dc59004e7f` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.3 KB | `4f6c9df28b71` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.3 KB | `fb33cec88f07` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.2 KB | `0ad049eb1762` |
| `studio/media/looks/jumpsuit/front-800.webp` | 15.6 KB | `c5113a4e7e56` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.3 KB | `8961023f7ec2` |
| `studio/media/looks/jumpsuit/side-800.webp` | 15.5 KB | `a9e1cdfb3d4d` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.3 KB | `dd105ee0e626` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.9 KB | `908786664441` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.5 KB | `121d2dd2ad82` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.4 KB | `8215f3edbee2` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.6 KB | `823875348b10` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.5 KB | `e89018319832` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.7 KB | `227084acbf37` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.8 KB | `924e11435cfd` |
| `studio/media/looks/tee-mini/back-400.webp` | 6.1 KB | `54ce5c8c1da7` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.9 KB | `02290ee3f972` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `8087124897de` |
| `studio/media/looks/tee-mini/detail-800.webp` | 8.9 KB | `05e67b5899e7` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.3 KB | `cb25e315f782` |
| `studio/media/looks/tee-mini/front-800.webp` | 15.2 KB | `49adda4fd37e` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.4 KB | `4f0bd5b3980f` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.6 KB | `43ac5212a9c3` |
| `studio/media/looks/trousers/back-400.webp` | 5.8 KB | `c7d2f26c961b` |
| `studio/media/looks/trousers/back-800.webp` | 14.2 KB | `39adef49f930` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `c52ce271c103` |
| `studio/media/looks/trousers/detail-800.webp` | 12.8 KB | `be009fba32d8` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `1b30736f570a` |
| `studio/media/looks/trousers/front-800.webp` | 14.9 KB | `5d88cd6f9b30` |
| `studio/media/looks/trousers/side-400.webp` | 6.2 KB | `a41a03b9e7ed` |
| `studio/media/looks/trousers/side-800.webp` | 15.1 KB | `85f6a83d5eda` |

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
| `docs/hero/demo/nokey-strip-1440.jpg` | 133.1 KB | `2ba14632afdb` |
| `docs/hero/demo/nokey-strip-390.jpg` | 136.1 KB | `82fdaaa4498c` |
| `docs/hero/demo/scripted-strip-1440.jpg` | 146.8 KB | `b43163a76792` |
| `docs/hero/demo/scripted-strip-390.jpg` | 141.5 KB | `145dec35355d` |

### Demo route: scripts/evidence/capsule-route.cjs --mode nokey

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/nokey/01-home-1440.jpg` | 50.8 KB | `f33a37431f08` |
| `docs/hero/demo/nokey/01-home-390.jpg` | 30.0 KB | `4d344c478fc6` |
| `docs/hero/demo/nokey/02-tee-mini-1440.jpg` | 75.8 KB | `7a9091f9687a` |
| `docs/hero/demo/nokey/02-tee-mini-390.jpg` | 36.9 KB | `3f4484f6f531` |
| `docs/hero/demo/nokey/03-long-sleeves-1440.jpg` | 77.5 KB | `284e2024b9a9` |
| `docs/hero/demo/nokey/03-long-sleeves-390.jpg` | 38.2 KB | `7c5fb80c4105` |
| `docs/hero/demo/nokey/04-midi-1440.jpg` | 78.1 KB | `ee1edbe19230` |
| `docs/hero/demo/nokey/04-midi-390.jpg` | 35.5 KB | `98ddd282f006` |
| `docs/hero/demo/nokey/05-reverse-top-1440.jpg` | 75.4 KB | `7e018af3e672` |
| `docs/hero/demo/nokey/05-reverse-top-390.jpg` | 35.9 KB | `028b99c1282e` |
| `docs/hero/demo/nokey/06-dress-1440.jpg` | 73.4 KB | `930a730366c6` |
| `docs/hero/demo/nokey/06-dress-390.jpg` | 36.1 KB | `7b7cfff353f3` |
| `docs/hero/demo/nokey/07-pieces-apart-1440.jpg` | 79.3 KB | `7b39774920cf` |
| `docs/hero/demo/nokey/07-pieces-apart-390.jpg` | 39.6 KB | `e69949e11284` |
| `docs/hero/demo/nokey/08-ask-swap-reply-1440.jpg` | 80.5 KB | `9bd7d0c60e6c` |
| `docs/hero/demo/nokey/08-ask-swap-reply-390.jpg` | 40.5 KB | `bae48e3f0b94` |
| `docs/hero/demo/nokey/09-long-jumpsuit-1440.jpg` | 80.5 KB | `abb1c74895e6` |
| `docs/hero/demo/nokey/09-long-jumpsuit-390.jpg` | 33.9 KB | `95fee366d23a` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-1440.jpg` | 79.4 KB | `9e45416dc53c` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-390.jpg` | 45.7 KB | `bd5f4d421baa` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-1440.jpg` | 79.3 KB | `4704ea90f07a` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-390.jpg` | 35.6 KB | `3d2101d2e7f3` |
| `docs/hero/demo/nokey/12-saved-1440.jpg` | 75.1 KB | `c72d812d11d3` |
| `docs/hero/demo/nokey/12-saved-390.jpg` | 31.2 KB | `9e2a47b0ef94` |
| `docs/hero/demo/nokey/13-your-looks-1440.jpg` | 72.1 KB | `d85b31f8a9a0` |
| `docs/hero/demo/nokey/13-your-looks-390.jpg` | 31.6 KB | `7978c5675d80` |
| `docs/hero/demo/nokey/14-reopened-1440.jpg` | 75.4 KB | `fef520f19978` |
| `docs/hero/demo/nokey/14-reopened-390.jpg` | 34.8 KB | `a959a588ac6c` |

### Demo route: scripts/evidence/capsule-route.cjs --mode scripted

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/scripted/01-home-1440.jpg` | 50.8 KB | `f33a37431f08` |
| `docs/hero/demo/scripted/01-home-390.jpg` | 30.0 KB | `7055914cee63` |
| `docs/hero/demo/scripted/02-tee-mini-1440.jpg` | 75.8 KB | `631ca4bac4c7` |
| `docs/hero/demo/scripted/02-tee-mini-390.jpg` | 36.9 KB | `c64a2ad816c5` |
| `docs/hero/demo/scripted/03-long-sleeves-1440.jpg` | 77.5 KB | `3dc100063b27` |
| `docs/hero/demo/scripted/03-long-sleeves-390.jpg` | 38.2 KB | `d7afd1b9b405` |
| `docs/hero/demo/scripted/04-midi-1440.jpg` | 78.1 KB | `e474d34459e2` |
| `docs/hero/demo/scripted/04-midi-390.jpg` | 35.5 KB | `db969753b74b` |
| `docs/hero/demo/scripted/05-reverse-top-1440.jpg` | 75.4 KB | `aa4ecd4be0dc` |
| `docs/hero/demo/scripted/05-reverse-top-390.jpg` | 35.9 KB | `f910697b1950` |
| `docs/hero/demo/scripted/06-dress-1440.jpg` | 73.4 KB | `2a56690e8d7a` |
| `docs/hero/demo/scripted/06-dress-390.jpg` | 36.1 KB | `4ac9966667f0` |
| `docs/hero/demo/scripted/07-pieces-apart-1440.jpg` | 79.3 KB | `2ab0d24ceacc` |
| `docs/hero/demo/scripted/07-pieces-apart-390.jpg` | 39.6 KB | `e04c4e98dae1` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-1440.jpg` | 90.1 KB | `3b89f2d0cae1` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-390.jpg` | 43.9 KB | `7060f339e934` |
| `docs/hero/demo/scripted/09-long-jumpsuit-1440.jpg` | 76.5 KB | `7d54ddc91683` |
| `docs/hero/demo/scripted/09-long-jumpsuit-390.jpg` | 34.6 KB | `203715b9748b` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-1440.jpg` | 96.9 KB | `737a7f8c234a` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-390.jpg` | 41.3 KB | `95a12b0b5583` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-1440.jpg` | 96.3 KB | `e2252cf779b9` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-390.jpg` | 42.0 KB | `900b1000956b` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-1440.jpg` | 77.6 KB | `14597f3f59a5` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-390.jpg` | 36.7 KB | `94815074ac47` |
| `docs/hero/demo/scripted/13-saved-1440.jpg` | 78.9 KB | `bfbd69ad1cdc` |
| `docs/hero/demo/scripted/13-saved-390.jpg` | 36.1 KB | `5e08063ffea1` |
| `docs/hero/demo/scripted/14-your-looks-1440.jpg` | 72.7 KB | `0b10b5a001d9` |
| `docs/hero/demo/scripted/14-your-looks-390.jpg` | 32.6 KB | `96a987931767` |
| `docs/hero/demo/scripted/15-reopened-1440.jpg` | 76.5 KB | `899f96b887ca` |
| `docs/hero/demo/scripted/15-reopened-390.jpg` | 34.8 KB | `bf1aa2664d34` |

### UX evidence: scripts/evidence/sheets.cjs (before / after pairs)

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/ux/pairs/pipacs-1440.jpg` | 96.9 KB | `62c41465c8b4` |
| `docs/hero/ux/pairs/pipacs-390.jpg` | 83.5 KB | `9c887810dd34` |
| `docs/hero/ux/pairs/remnant-room-1440.jpg` | 97.1 KB | `4acd6abcaf23` |
| `docs/hero/ux/pairs/remnant-room-390.jpg` | 99.1 KB | `15a71d821fb9` |
| `docs/hero/ux/pairs/studio-create-1440.jpg` | 80.0 KB | `d3694ac6c0ae` |
| `docs/hero/ux/pairs/studio-create-390.jpg` | 88.4 KB | `6e3abfb4a010` |
| `docs/hero/ux/pairs/studio-home-1440.jpg` | 81.6 KB | `8e817efd4b97` |
| `docs/hero/ux/pairs/studio-home-390.jpg` | 74.8 KB | `a3ccea0c4616` |

### Evidence stills: scripts/evidence/capsule-evidence.cjs

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/puzzle/after-swap-1440.jpg` | 33.0 KB | `2df920584e52` |
| `docs/hero/puzzle/after-swap-390.jpg` | 15.9 KB | `7e82f20f3ce5` |
| `docs/hero/puzzle/mid-swap-1440.jpg` | 33.7 KB | `b13b243469bd` |
| `docs/hero/puzzle/mid-swap-390.jpg` | 16.0 KB | `346449b08974` |
| `docs/hero/puzzle/pieces-apart-1440.jpg` | 37.2 KB | `c8d94dd097bf` |
| `docs/hero/puzzle/pieces-apart-390.jpg` | 19.0 KB | `3baaabd2f6d2` |
| `docs/hero/puzzle/refusal-shelf-1440.jpg` | 79.2 KB | `187b6a7ef3e7` |
| `docs/hero/puzzle/refusal-shelf-390.jpg` | 36.9 KB | `e9e04c1e10a3` |
| `docs/hero/puzzle/refusal-sleeves-on-waistcoat-1440.jpg` | 73.3 KB | `d95a1247c36a` |
| `docs/hero/puzzle/refusal-sleeves-on-waistcoat-390.jpg` | 37.5 KB | `52fad3f6ea80` |
| `docs/hero/puzzle/reverse-colour-only.jpg` | 57.3 KB | `a2fa49a72c07` |
| `docs/hero/puzzle/side-lacing-laced-in.jpg` | 47.1 KB | `faf79bf641c6` |
| `docs/hero/puzzle/side-lacing-let-out.jpg` | 47.4 KB | `2e67d6bf2d0c` |
| `docs/hero/puzzle/side-lacing.jpg` | 67.8 KB | `668116c111c8` |
| `docs/hero/puzzle/waist-tab-mini.jpg` | 48.7 KB | `2d6006cc1b98` |
| `docs/hero/puzzle/waist-tab-shorts.jpg` | 43.0 KB | `746f83570cd6` |
| `docs/hero/puzzle/waist-tabs.jpg` | 66.5 KB | `e9a37951a64f` |
| `docs/hero/screens/garment-grid-1440.jpg` | 143.2 KB | `8c8ec82e99a9` |
| `docs/hero/screens/garment-grid-390.jpg` | 42.6 KB | `63f8583043b4` |
| `docs/hero/screens/garment-grid-tap-1440.jpg` | 121.3 KB | `0c926bba4a3b` |
| `docs/hero/screens/garment-grid-tap-390.jpg` | 49.8 KB | `c0b7d9d1215e` |
| `docs/hero/screens/kavics-first-1440.jpg` | 89.2 KB | `30ffaf783681` |
| `docs/hero/screens/kavics-first-390.jpg` | 29.2 KB | `699b381bde14` |
| `docs/hero/screens/pipacs-first-1440.jpg` | 89.2 KB | `5bc099085c40` |
| `docs/hero/screens/pipacs-first-390.jpg` | 28.6 KB | `47427135ad0c` |
| `docs/hero/screens/remnant-room-first-1440.jpg` | 101.0 KB | `b1e926a7c0af` |
| `docs/hero/screens/remnant-room-first-390.jpg` | 39.3 KB | `bf4f1b91f1ec` |
| `docs/hero/screens/studio-home-first-1440.jpg` | 50.8 KB | `f33a37431f08` |
| `docs/hero/screens/studio-home-first-390.jpg` | 30.0 KB | `7055914cee63` |
| `docs/hero/ux/focus-try-the-sample-1440.jpg` | 51.5 KB | `3ba180769001` |
| `docs/hero/ux/task3-1-attach-1440.jpg` | 85.9 KB | `71430580fc03` |
| `docs/hero/ux/task3-1-attach-390.jpg` | 38.2 KB | `aa03b7404c3d` |
| `docs/hero/ux/task3-2-reverse-only-sleeves-1440.jpg` | 86.3 KB | `b2558ac96857` |
| `docs/hero/ux/task3-2-reverse-only-sleeves-390.jpg` | 38.2 KB | `03fef6c35f0c` |
| `docs/hero/ux/task3-3-remove-1440.jpg` | 85.4 KB | `a088db4c300a` |
| `docs/hero/ux/task3-3-remove-390.jpg` | 37.0 KB | `6e88100883ae` |
| `docs/hero/ux/task4-back-1440.jpg` | 75.8 KB | `c198acebfa07` |
| `docs/hero/ux/task4-back-390.jpg` | 36.9 KB | `085293ccbfa2` |
| `docs/hero/ux/task4-fit-1440.jpg` | 70.3 KB | `a758295c1a18` |
| `docs/hero/ux/task4-fit-390.jpg` | 36.3 KB | `a9e456bd6ac0` |
| `docs/hero/ux/task4-make-1440.jpg` | 78.6 KB | `458be16d4935` |
| `docs/hero/ux/task4-make-390.jpg` | 37.7 KB | `a36aa2cb7737` |
| `docs/hero/ux/task5-back-1440.jpg` | 77.1 KB | `6b28b8a35c96` |
| `docs/hero/ux/task5-back-390.jpg` | 37.1 KB | `c0255cceabb4` |
| `docs/hero/ux/task5-pipacs-arrival-1440.jpg` | 102.1 KB | `6c0f49f07aad` |
| `docs/hero/ux/task5-pipacs-arrival-390.jpg` | 29.9 KB | `a80a99c7bc20` |
| `docs/hero/ux/task5-studio-1440.jpg` | 84.0 KB | `d592770b1dc8` |
| `docs/hero/ux/task5-studio-390.jpg` | 44.2 KB | `d18afa735e20` |
