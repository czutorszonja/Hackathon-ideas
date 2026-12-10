# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27498.2 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 206.4 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.6 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.7 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1298.2 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 466.4 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `aa483307c1cb` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `02e6fa90acfd` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `74b3f9a1b405` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.5 KB | `ec374500ceea` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `5c3bb045dfca` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `67c6c923b01a` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.1 KB | `988ad5be8c93` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `619b647f53e3` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.1 KB | `04ba5ccac094` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `f43ae13f832e` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.8 KB | `2697bce1f160` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `0c661ec73fc5` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `a0806cb4796a` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `b9cc8840063e` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `88162d0db0a1` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.4 KB | `b52e9f91fe0c` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `e8760d40ce07` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.0 KB | `2e85343ec195` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.5 KB | `beb469fdae6f` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.1 KB | `529ab1eb5241` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `d6d5a5b2b637` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.7 KB | `a0d3687b0aea` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.3 KB | `2be646bf922e` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 11.9 KB | `65f9bfdcae2b` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `2d6ca6c91d9d` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.3 KB | `b63f26f3272a` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `9496f2b076b5` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `04fe5cb7bb6a` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `9e5e23b4010f` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.9 KB | `2ee0d468ce4c` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `a1e33fd20bf5` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `713b34379528` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `d58ae391f79c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `1aa0db5830e8` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `20837ba2b847` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.0 KB | `bcd79dcdb182` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.2 KB | `6d29978ac740` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.4 KB | `f0ab4174aba8` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `66b033bc7566` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.7 KB | `3efa50504115` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `257072b033e2` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `290a4843a34e` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `3ba953b655b9` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.9 KB | `3b558cd36324` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `bbc55f517a19` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `87377f45e944` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `356f9e8c0bd2` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `228a9f132264` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `39811f860987` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `701ef4e6f3b0` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `3a31fd570e35` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `6afe9a617c49` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `242ec4ae55dd` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `9aadc6a6db8c` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `e03fa2e2e24f` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `2f41a2706285` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `feca4c9b6c53` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `2988d4be4a8a` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `74f30bfc4a45` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `9c4ae2d8085c` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `a444ea49d2d8` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `a2caa8d9c8d1` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `d2a8c66a7f85` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `7d6cdbf7cd85` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `c83066367404` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `dc814380b59e` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `981f632e2ea3` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `204929308c5b` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `b952fa10daaf` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `d4de06feef0f` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `bc751d42fc03` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `041c1f2787d3` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `48212c3b5d00` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `04dff3c19451` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `bacf49ff9579` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.1 KB | `6bc6d31158ec` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `0f8d4c8003f1` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `0ba85cfd1335` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `1fd1c06cabf3` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `e86cb94ba23b` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `bc764c2d2b25` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `20674b0c49f9` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `d37a73312aa1` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.1 KB | `e399d4d92598` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `35a3c5b0a5bd` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `948241a80113` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `1d91aeac1319` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `2eb6912c1e9c` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.5 KB | `2f4ec278c789` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `6b901c2a8a5f` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `86040e9b7a74` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `3c04952e7424` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `7735274ab845` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `c25d9dea9117` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `dbafcaeab871` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `4ea1fd97a8ac` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `5ba706cac2bd` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `ca9b34dbd46c` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `e3569f25efa3` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `2634ead5fa37` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `b751e35ab576` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `11ac84f6ec1c` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `7b18ced05c91` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `fe30edf6cfae` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `1a883f271950` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `a1e45fbcce8e` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `128cbe2bc73a` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `0681bf60354b` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `ebdea5cb6d60` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `b78f2ca0e659` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `cc3a907648f2` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `11088d38ad47` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `48ddf922ec9e` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `288328831562` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `d06bd9354c53` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.3 KB | `d40eae477c53` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `d38ce8cae0f5` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `ffb4677ea6d5` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `002fb87c3b7f` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `9d9cb8501f07` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `7309af05a169` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `2440aa6ed8d2` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `b6fe0e0069fe` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `aaa370b75c1b` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `cfa876f58c4d` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `0d34a96936ed` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `73e353ddde3e` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `5d50ac25deef` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `e1409be0ad16` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `6285acb0d7d5` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `7d1b24a9e73f` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `bf5f707a5c89` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `cbc9015f088a` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `9f99d19627e8` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `ae91c7f4a10e` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `a0a881266464` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `c728595b3a65` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.1 KB | `5e6e07565b31` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `4a8f8f3295ba` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `70a849a3cf83` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.7 KB | `08686a9554d5` |
| `studio/media/hero/stills/apart-1200.webp` | 24.0 KB | `8092f4f24d86` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `80b5ce6f024f` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `ad82063f57d7` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `55dc23d6ff85` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `07a00d5b949b` |
| `studio/media/hero/stills/evening-1200.avif` | 13.1 KB | `826328f3d2e0` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `0b5a47bc760f` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `3e2bae030e82` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `1a8c10b066f6` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `b7f4632618b4` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `d40f563d33e8` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.5 KB | `c56a97e1441e` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.6 KB | `ed170f3506a6` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.6 KB | `fbdceb6faadf` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `0ef002819ad4` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.8 KB | `4a12dec14c8b` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.4 KB | `2ee92a83e1e7` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.0 KB | `cade22c28859` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.7 KB | `074641f5af41` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 3.9 KB | `3817a07311b8` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `b9b33b030e80` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `371edad75e2f` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.3 KB | `eec2b5efb777` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.1 KB | `d48d4ca5d6f8` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `6a4f95dbdb83` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.0 KB | `599b2d62f68f` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `d5594849bcd9` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.4 KB | `dedbc8421a6f` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `ac7083b2bcfd` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.7 KB | `8272ad99e13b` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.9 KB | `3f29635cc318` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.3 KB | `6686ed0504ca` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `c098b1719881` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.7 KB | `e1bbf8c751f2` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.1 KB | `2d41d5eb420b` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `4e7ae620216f` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `04f52653c718` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `1ada9ac4fe27` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `18147ada39e9` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `d77f51f8a351` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `18bdf34b51e2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 16.9 KB | `b797cf1c352d` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.6 KB | `ec227ed9b04d` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.4 KB | `1751bd9015bc` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `084c79e14765` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.5 KB | `0ea039734ac6` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.7 KB | `908d66196bd4` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.2 KB | `3ae8d001188d` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.6 KB | `011afbf109ed` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `0733f673365f` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `ef11aff8122f` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.4 KB | `ca19d5171d5c` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.4 KB | `2b344e273644` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.6 KB | `63c083ee7e63` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `809394443243` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.3 KB | `276bec37ac2d` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `46064be1655b` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.9 KB | `19797e15b550` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.7 KB | `388f33ec3b71` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.5 KB | `6c05ea3bdd28` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.7 KB | `f89945cbac68` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `1babbc6f6ad9` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `58dfa5965d67` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `6203fe6efdc3` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `1a5fe38338cb` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `0c9dd73a44a3` |
| `studio/media/hero/stills/midi-on-1200.webp` | 22.9 KB | `f9fc40d90d93` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `e283ff4383c5` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `53810a87d02c` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.6 KB | `1a8f70220d43` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `feb889456288` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.5 KB | `c92f06a62370` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.7 KB | `153ca094e4e6` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.2 KB | `39ce4bcb0758` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `9c24fd5d5dc9` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.7 KB | `9446ae2c5c5c` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.5 KB | `debe0ab51761` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.3 KB | `9183f94d90f3` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.3 KB | `9608a00f22f5` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `ca5931b51b13` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `c252b8f481c8` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `6b2befe19aa4` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `2304db5d321d` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.7 KB | `13a60193d931` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.2 KB | `c64e198b9500` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `72bf547beec4` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `ed4cd13a1281` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `457f544cf3de` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `f0b3ae4c2853` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.6 KB | `09b00c160036` |
| `studio/media/looks/bermudas/back-800.webp` | 13.9 KB | `47e8e3c92779` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `e3ffe280c3e9` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.5 KB | `58efe11e06e9` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `e8a05b9d9b69` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `4d4189ae6ae6` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `058d598b71d7` |
| `studio/media/looks/bermudas/side-800.webp` | 15.2 KB | `a3c3078b70e3` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `908a33271371` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `471d87f300f9` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `9f2009a4ad29` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `99eb024c566a` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `91df5ae83696` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `b278be47bbe6` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `8e9ef5aacf11` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `7989d7595b20` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `fc14fdf5ee51` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `d5a052812abf` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `b161f0a8e95a` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `04602beb7f58` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `0477e1e43153` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.9 KB | `ed0c05a6fc66` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.1 KB | `b49437dcc9b1` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.9 KB | `25c390192a89` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `588811a6260d` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `120ecef379c0` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `84ee5e312d56` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `d21a42a932ff` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `f4afd127bbcf` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.1 KB | `87628074c639` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `51ec2a76eea5` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.4 KB | `e07ef56d21e4` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `42fd22e152fe` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `d33bd4015d88` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `02a30bdb37be` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `25c68c7633d5` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `e681b8cf7849` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `79a1bb28234c` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.3 KB | `4df1321acbc4` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.1 KB | `ab18c9fe2e5c` |
| `studio/media/looks/trousers/back-400.webp` | 5.6 KB | `ee52ec66de15` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `a35c306373d2` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `9a2bf18b6dfa` |
| `studio/media/looks/trousers/detail-800.webp` | 12.8 KB | `918a3514b52a` |
| `studio/media/looks/trousers/front-400.webp` | 6.0 KB | `652e46a7860b` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `4d84ac1d382b` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `cb0afe850b09` |
| `studio/media/looks/trousers/side-800.webp` | 14.4 KB | `d10c33cb6a75` |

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
