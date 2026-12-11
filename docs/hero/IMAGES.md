# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27496.9 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 206.8 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.6 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.5 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1298.0 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 465.1 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `aff90107ebe2` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.9 KB | `2b5eaf8a5ff5` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `5cdb59d65cce` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.4 KB | `869db1b06513` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `d33470adea1e` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `38f58352a581` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `83c9e9e754e7` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `9136baafcd88` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.1 KB | `d5adad65a88f` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `5fee1e0623ce` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.8 KB | `4066214b64c8` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `6cd376b32e07` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.8 KB | `dd684363e35e` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `f87b74303255` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `8e66e4473ed8` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.4 KB | `4025b913b70c` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `be8fb9d8729b` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.1 KB | `d33dff745636` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `0eb335d0c5a6` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.1 KB | `d680d1c62f92` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `bdda2962262f` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.7 KB | `b93d0fc359c1` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `1744a028979b` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 11.9 KB | `f5ba45eb6c1c` |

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
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `ad9fe91a2cf4` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `ec1f1718647c` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `1375f505f930` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `00418a6a1696` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `bbae1387a3fb` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `3cec0cff119c` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `37afd76cdb04` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `b35330eab64e` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `514073dd15aa` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `db385ff7429e` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `eb012fd99514` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `410e00179ac2` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `efb1179965ee` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `8848b27b160b` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `6d43d47db904` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `2fb3116bde7c` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `fbcb225900cd` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `eaa10914ea6c` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `01a1e0c4e0af` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `58b4ab17d875` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.6 KB | `80e4672184f9` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `4255eab9312a` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `71b85e0d196e` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `0dc2548b3b09` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `065276558971` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `093552c8ee7e` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `4845159fee95` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `9fd3ff8fefb4` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `9d035ac3e985` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `f0c9a7d34586` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `cadd2339aa99` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.9 KB | `e7024a31ae32` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `b637d57fe446` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `201364281d53` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `26149df7c407` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `aca7796dde6f` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `7bcb70fe0366` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.1 KB | `c955a62f3ce2` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `5b9cbab299e5` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `a146db75f841` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `14c207f3c1f7` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `d22964f0ef60` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `e7b22e36d4d6` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `dacb42aa9424` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `bc52dcf3c052` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `345c6e525987` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `5af569e4cce1` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `d178fd46e600` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `e586c779ab80` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `ca7296bf9169` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `8d5b67cdb704` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `5aeef3322378` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `de2fbda97e26` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `e7771866d8be` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `fef6c992c5be` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `97d931bd61a9` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `3f307911fb51` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.3 KB | `038d5008a145` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `7c33aee66dcc` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `21643e837d11` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.3 KB | `ffcf401a5b87` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `3d7cf9dd2fce` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `502c2159120b` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `f65ce6606473` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `1afb57e6d345` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `a9ef556fa6b2` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `c97c1c5ade5e` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.2 KB | `4c2abd6cd42e` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `c867e329200a` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `2a9e22e9711a` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `7d7536664e8f` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `512f915a5f17` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `00558bdbd49c` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.3 KB | `898a9e97527e` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `5db565fe84de` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `96d4323541df` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.3 KB | `54c3a975cc2c` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `03cfd147e2f2` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `f1c529e4f38d` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.1 KB | `3fbb59dc9e53` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `c434060d958b` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `90e67efe7f00` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `2cb2fbfcd10f` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `ced2393f546b` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `9e9b788d86f1` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `95a2237e5e91` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `161e83773740` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `7ac22e5412de` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `6f594ab33e15` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `fc953c2389e1` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `f26bb4d0c67c` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `b11ff5910c8b` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `2923137acbc5` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `11c7d1877737` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.8 KB | `626e799b3731` |
| `studio/media/hero/stills/apart-1200.webp` | 24.0 KB | `74067f9ac670` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `b2e6b4c3c2a3` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `943fe21cca74` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `1369a6786602` |
| `studio/media/hero/stills/apart-780.webp` | 12.9 KB | `2415ca03a156` |
| `studio/media/hero/stills/evening-1200.avif` | 13.1 KB | `5db6f70818f3` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `2bd68c2173c4` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `0a43e568de6d` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `44053442da10` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `3198dd28fab5` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `02b88b54e3ca` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.5 KB | `415f7e098b69` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.6 KB | `5d212ece92c0` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.6 KB | `e70659eec705` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `ad95e3a12843` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.8 KB | `410347008c5e` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.4 KB | `9aa4ec3d015d` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.0 KB | `276b922ed057` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.8 KB | `0b880f3b4874` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `88e58666b039` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `b032969dd337` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `ea1609dd15a2` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.3 KB | `c99312742e5c` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.0 KB | `e99f2ff12371` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.0 KB | `39aac580491d` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.1 KB | `35654387e93c` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `e06fd9547178` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.3 KB | `1f7c796ce074` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `0fbaa9ee761b` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.7 KB | `32294492a4e8` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.9 KB | `eb4f6bdaa4f2` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.3 KB | `60d7149e8363` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.9 KB | `c063bb6f8ce5` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.6 KB | `2ca5208dcfee` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.1 KB | `cf563ce70e60` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.1 KB | `4d47683e20b9` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `6c4a728a65d1` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `84b93719c7d4` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `fa104e310ef6` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `b8f51a2e85f4` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `18bdf34b51e2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.0 KB | `2ff178370004` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 25.4 KB | `39151f8e659d` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.5 KB | `8be631d89ff1` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `eeedeacf18ed` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.4 KB | `dfcd17908fa9` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.6 KB | `8b78343f156c` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.2 KB | `643bb0f3f286` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.8 KB | `4b9106e05658` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `495f24ffb662` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `a94e668979bb` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `d7ffc30cfd7d` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.3 KB | `d23287af1bb3` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.7 KB | `65cada241590` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `f096db51cff7` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `cb3e5381c650` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `85f075cf55dd` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.9 KB | `17c02f206b00` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.7 KB | `8a7961e91ead` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.5 KB | `e693d57c817d` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.7 KB | `cf5ba0e3e4e6` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `c2988ff0ea7a` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `05575a0b72da` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.7 KB | `680816d026c4` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `4bd3989a5131` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `bae3b7be13ba` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.0 KB | `a61a648be2df` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `bfbbb3c5da2f` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `e36a7b2b4d88` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.7 KB | `5265483bcb1f` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `ca869da3dc80` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.5 KB | `8eb1ff316cdb` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `f8dadf016c09` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `305607228b26` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `c662f5e18736` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `4df2294bafb6` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.4 KB | `f6993d0953e1` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.4 KB | `d20f9bf533d3` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.3 KB | `7c1b1096058a` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `e1d1279ec6d6` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `f7a81303b9ff` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.6 KB | `f58cf6a099e5` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `b55bd3127da2` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.7 KB | `010fe93a484a` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.3 KB | `cd768c26cb23` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `e8285369709f` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `1ec6cb7666ef` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `6c5ac54c7290` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `af5cea3a7e83` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.6 KB | `77beff36467a` |
| `studio/media/looks/bermudas/back-800.webp` | 13.9 KB | `84557a2d31d8` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.8 KB | `756d5bba6ff6` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.4 KB | `84107627c940` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `396ab80b74af` |
| `studio/media/looks/bermudas/front-800.webp` | 14.8 KB | `378ade6d942a` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `1335f2a8d981` |
| `studio/media/looks/bermudas/side-800.webp` | 15.1 KB | `d0628be5c100` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `fd70f9c5563e` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `102f3a46ebe1` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `9f2009a4ad29` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `99eb024c566a` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `403d92360aac` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `912149cb9450` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `db2730c30875` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `958f67c8109b` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `7b35f77a77cf` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `c81b5229d96d` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `b161f0a8e95a` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.5 KB | `04602beb7f58` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `a1b7acc2c7f8` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `044a048903f8` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `d3a5ba900ad4` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.8 KB | `a5f364891612` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `7684c617ce2f` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `138294636fe1` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `7673630481d6` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `b13c62f6e3bc` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `5c622b2b0942` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.0 KB | `e4d744b42029` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `9417d8922e31` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.5 KB | `411999121364` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.8 KB | `81a5e56c3f3c` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `25f92df15c1d` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `bdd3446cb536` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `df4b0c55561e` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `e6d8c340c165` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.6 KB | `33f45746e9c3` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `195e3ce8e91c` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.9 KB | `5ecb6e8307b3` |
| `studio/media/looks/trousers/back-400.webp` | 5.5 KB | `91cc6cd3250f` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `a23f7e59d1f9` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `f7f8ef578d28` |
| `studio/media/looks/trousers/detail-800.webp` | 12.7 KB | `0a26d18b1213` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `284ffda92e78` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `47c9d95d0db7` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `6a7cef822e06` |
| `studio/media/looks/trousers/side-800.webp` | 14.4 KB | `641b45c88b68` |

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
