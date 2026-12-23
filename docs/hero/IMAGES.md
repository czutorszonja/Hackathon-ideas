# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Most images are renders of our 3D stage or screenshots of our
sites; the rest are brand files, CC0 fabric photographs, and the illustrations and AI-generated style ideas
listed below. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**688 images**, 32048.4 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `studio/media/hero/stills/flat/` | 24 | 90.8 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/grid/` | 94 | 348.0 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/` | 90 | 1292.7 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/collective/` | 5 | 564.7 KB | `scripts/collective-photos/` (every marketplace pattern on the Studio's figure) | `node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>` | the commit that adds them |
| `studio/media/collective/` | 5 | 675.9 KB | AI-generated pictures, labelled as such on the site | Added with the marketplace designs; prints and trims in them are not part of the patterns | `b8dc13c`, `f0efbcf` |
| `studio/media/paper/` | 45 | 2027.8 KB | Illustrations for the paper doll on Home | Added with the paper-doll Home page | Codex branch, merged in December |
| `studio/media/cloth/` | 6 | 824.1 KB | `scripts/bake-surfaces.py` from CC0 scans on Poly Haven | Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md` | added in December |
| `fabric-shop/media/cloth/` | 52 | 1069.3 KB | `scripts/bake-cloth.py` from CC0 scans on Poly Haven | Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md` | added in December |
| `studio/media/looks/` (6 folders) | 48 | 463.4 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF, taken again in December on the measured figure |
| `docs/hero/baseline/` | 4 | 75.3 KB | `scripts/evidence/render-baseline.cjs` | Main's nearest look before the hero build, rendered at `31b6157` with `scripts/evidence/shots.json` | wave 0 `9dda4b1` |
| `docs/hero/before/` | 101 | 6762.8 KB | Playwright screenshots of the four local sites on main (`31b6157`) before the redesign | Taken for the UX plan (session scratch `scratch/hero/ux/before/`), copied by 0A | wave 0 `9dda4b1` |
| `docs/hero/demo/` | 4 | 569.1 KB | `scripts/evidence/sheets.cjs` (contact strip of the route frames) | `node scripts/evidence/sheets.cjs --only strips` | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/demo/nokey/` | 28 | 1604.2 KB | `scripts/evidence/capsule-route.cjs --mode nokey` | Screenshots of the Studio served from the CEA worktree (= the Capsule CF tree + docs), the prepared example answering | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/demo/scripted/` | 34 | 2084.9 KB | `scripts/evidence/capsule-route.cjs --mode scripted` | Screenshots of the Studio, its assistant runtime answered by the scripted model | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/ux/pairs/` | 6 | 531.0 KB | `scripts/evidence/sheets.cjs` (before / after pairs) | `node scripts/evidence/sheets.cjs --only pairs` (before = `docs/hero/before/`, after = this package's screenshots) | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
| `docs/hero/puzzle/`, `docs/hero/screens/`, `docs/hero/ux/` | 44 | 2366.7 KB | `scripts/evidence/capsule-evidence.cjs` | Screenshots and stage stills (`renderShot`) of the sites served from the capture worktree (CEA: the Capsule CF tree) | C5B harness; re-captured by CEA on the Capsule CF tree (`b374bde`) |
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

### Studio icons: Studio favicon, touch icon and the puzzle-piece glyph

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/brand/apple-touch-icon.png` | 41.0 KB | `ff54669acba4` |
| `studio/brand/favicon-64.png` | 7.4 KB | `91174df6cb6e` |
| `studio/brand/puzzle-piece.svg` | 0.3 KB | `eaec76e96217` |

### Shop icon: The Remnant Room favicon (a spool)

| File | Size | sha256 (first 12) |
|---|---|---|
| `fabric-shop/favicon.svg` | 0.4 KB | `d06beaa9b405` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `501a96ca9f70` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.1 KB | `76b0bc688e95` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `d16c82e7d4d9` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.4 KB | `b4b6a35e41b9` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `40f82a7cf5ab` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.0 KB | `568812302764` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `0adf6f0e4be9` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `17ba5509c8e0` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 1.9 KB | `311ee6fcadc1` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 3.9 KB | `bd90800468e6` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `cd0d0a6c33e0` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.9 KB | `cea0d2f9354e` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `6b4d3e554576` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.7 KB | `e41ef71d5501` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `f34bcbaaf94e` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.4 KB | `575377f6d764` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `bdbff0325f67` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.4 KB | `2d1928449e41` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.1 KB | `5b6d9ee730d6` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.9 KB | `ad30ba2a11fb` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `500c8af7b6ce` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.6 KB | `13ae15ba07da` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.3 KB | `30b32685c8bd` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.3 KB | `9bf581031cf5` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `110e5c0583c5` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.3 KB | `be8c6e9fd9bf` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `9960d9c3f01b` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.1 KB | `dc860fd461e9` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `1e465973c3a6` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.1 KB | `02fba11e74ae` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `333d356407a3` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.2 KB | `7415ef6fe680` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `3f98966db484` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `bf9916785227` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `a39c9dc5a30c` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `b26507f4b8c2` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `33e96f867de1` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `05052881f353` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.2 KB | `98e07ca3fa11` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `fe7123d488e8` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `cf48a3ef3c93` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `3f3a48903d91` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `755cd9ee2ff3` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `a2fc7e7902f8` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `cf1cf71e2cf3` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `159b8354fdaf` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.5 KB | `3e6ef7fa347d` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `0319250f68f8` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `adef08c8aba1` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `852ea0e84483` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.6 KB | `84d2d4f0f832` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `c8744dfa15e1` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `e9612e1355c3` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.1 KB | `f25e4a075b68` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `8691379da640` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `e791f376325a` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `6551e96382e9` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `e019c6b2ad15` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `1f12bc4a4176` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.2 KB | `1b822d6dded6` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `14f70bf2e80a` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `54b86ed002c8` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `fc7a0906a4e8` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.3 KB | `64e58e748bd6` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `32e32f603f07` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `bf8a89041ec3` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `01958c77d4ee` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.3 KB | `3327ddb0c868` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `deb980734aa1` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `20b78f0fe46f` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `58c4156c20a3` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `97d23419f4f9` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `9f327cda988f` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `b2116b2e7d20` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `fbe224fc416f` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `80eaa4cd3c13` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `bc25af8d091b` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `1f5115b4006f` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `e75f31237602` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.3 KB | `5caf3f1c8869` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `bdab6035a904` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.3 KB | `ee51b49bb6f2` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `9a67692570a5` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `dc6e92f7dd6f` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.3 KB | `53b4c1099f25` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `4fc13a680195` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `8ac303a183e2` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `9ac78a6c1e8f` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.3 KB | `1b26470d7b32` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `b6d24f66fc30` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `b7b1f251a478` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `334c77910f0d` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `b5d68912d17a` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `2fe78befc6da` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `3fc70a608c6d` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `101fa558c227` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `f9eb0ba65359` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `7235e6f06efd` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `f2146b89bf22` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `7ffd508d4eb7` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `ff400d606d03` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 4.9 KB | `59cbc4c513e6` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `5621aa14d97a` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.1 KB | `2ccde16ea511` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.1 KB | `495316126710` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 4.7 KB | `8ff9e11615a7` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.0 KB | `8b91ce2a6ef6` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.6 KB | `0af77103c78e` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.0 KB | `b79738d3cce2` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.6 KB | `705c0c573adc` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.0 KB | `6f5061c0267b` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 4.7 KB | `def7bfd65949` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.0 KB | `92222127a390` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.5 KB | `5ecc0b432c94` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.0 KB | `1d872a2f07a2` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 4.5 KB | `1bc73de4c985` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 1.9 KB | `53c2e38846fa` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.3 KB | `7029df7fe2e2` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.5 KB | `9d291cd0d3d1` |
| `studio/media/hero/stills/apart-1200.webp` | 23.5 KB | `05cd7a69e433` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `37d57cb95826` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `6fab720f8193` |
| `studio/media/hero/stills/apart-780.avif` | 8.0 KB | `252d13edd02c` |
| `studio/media/hero/stills/apart-780.webp` | 13.0 KB | `695dab6bf28d` |
| `studio/media/hero/stills/evening-1200.avif` | 13.0 KB | `1ab460040abc` |
| `studio/media/hero/stills/evening-1200.webp` | 22.3 KB | `27b66ab58787` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `8e7161957898` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `7f7450408c8c` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `3c68822eced7` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `349aab9eb701` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 33.8 KB | `64ba669665c1` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.4 KB | `02edb8c0b923` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `cf36e252d59c` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `3c8a8c656f7f` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.8 KB | `b442e4773832` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.9 KB | `b392dd24975a` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.1 KB | `a27fdb85185d` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.6 KB | `0ba8615474a5` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `1f96e916ae70` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `00aba5ab3b53` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.3 KB | `3a23c6e744d4` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.5 KB | `0cdb418505e4` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 19.9 KB | `8db00205c548` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 31.7 KB | `42b860cbc09c` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.0 KB | `2d12bd61ea7f` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `feb49c799635` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.3 KB | `ea1f1c1cfe65` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `e073cf1e13a3` |
| `studio/media/hero/stills/how-snap-1200.avif` | 21.0 KB | `e0e91a76a7e9` |
| `studio/media/hero/stills/how-snap-1200.webp` | 33.2 KB | `b544f0dc0d53` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.3 KB | `c74649e505d6` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `d8f511c6e598` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.9 KB | `62e3da78d0aa` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.4 KB | `0237146fd620` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `8198675b4031` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 89.9 KB | `460b952057f3` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.5 KB | `55725810be44` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.5 KB | `387d7c9f7881` |
| `studio/media/hero/stills/how-tabs-780.avif` | 13.1 KB | `7cf2b90870fc` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.5 KB | `535191011cab` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 16.5 KB | `51a3cfff3866` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 24.8 KB | `aa220d45e775` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.3 KB | `0cf258e26852` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.7 KB | `aade105f4c1d` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.1 KB | `667bb5d54263` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.4 KB | `19d6f22454c5` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 13.9 KB | `5a9b75f03895` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.3 KB | `76ccf60300fe` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `a2b7ed9d3395` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.6 KB | `f8e16ffc35d0` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.4 KB | `acb4cdbb5e3c` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.2 KB | `5b480f39d0c1` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.5 KB | `8cdca71ac19c` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.7 KB | `d7e165db6959` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `4ca8b0dd7a62` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 5.9 KB | `0ce8c859e78e` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.7 KB | `98ed7d6688a5` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.6 KB | `63160025e61a` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.4 KB | `ea6e326a4d58` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `7aee2414c5fb` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `10063a6cea78` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `f353eff3e641` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.6 KB | `72b170a11c88` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `6a24af34968d` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.5 KB | `cdf227a0a2dc` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.1 KB | `d13a71ba48ad` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `c82f68e336a4` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `c4ea38b08496` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.6 KB | `c5c9aca635a0` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `915b3fcab4d4` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.6 KB | `a1564ab05c75` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `ec68d5f3d9e3` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `c838922aeb48` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `ed38855af214` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `3b38ea831cdc` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.5 KB | `82530ca94cb3` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.4 KB | `f9beac3e2aa5` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.3 KB | `6c8211d459f8` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `572328090c93` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `170f44cb15bf` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `657b75e237c4` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `070e243f9e9f` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.7 KB | `5acb617af52e` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.4 KB | `a4a040376439` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `baeb8125cb12` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.9 KB | `1e863c964acf` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.5 KB | `371d7d014dc8` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.7 KB | `5fdfec210da9` |

### Marketplace garments: scripts/collective-photos/ (every marketplace pattern on the Studio's figure)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive-fitted.webp` | 199.2 KB | `f48b4b38671f` |
| `studio/media/collective/daylight-fitted.webp` | 150.1 KB | `e8c6e12e5d21` |
| `studio/media/collective/editions-fitted.webp` | 69.1 KB | `c521cbab5bb5` |
| `studio/media/collective/salon-fitted.webp` | 67.1 KB | `9b383e230ca8` |
| `studio/media/collective/transit-fitted.webp` | 79.3 KB | `0e98ac13ccae` |

### Marketplace style ideas: AI-generated pictures, labelled as such on the site

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive.webp` | 144.3 KB | `772d3c0e35be` |
| `studio/media/collective/daylight.webp` | 140.8 KB | `177ed9d422a6` |
| `studio/media/collective/editions.webp` | 140.7 KB | `f54ab23be2af` |
| `studio/media/collective/salon.webp` | 111.3 KB | `0b1e0d1a1303` |
| `studio/media/collective/transit.webp` | 138.9 KB | `32931aafa21a` |

### Paper-doll clothes: Illustrations for the paper doll on Home

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/paper/apart.webp` | 38.5 KB | `de1461011357` |
| `studio/media/paper/black-gold.webp` | 45.3 KB | `3afc290492b0` |
| `studio/media/paper/black-mini.webp` | 44.0 KB | `34f657821112` |
| `studio/media/paper/black-pencil.webp` | 42.3 KB | `17ee98673830` |
| `studio/media/paper/black-wide.webp` | 41.0 KB | `bb3328326416` |
| `studio/media/paper/camel-midi.webp` | 44.5 KB | `5ecf55abbc93` |
| `studio/media/paper/camel-mini.webp` | 45.7 KB | `09134c49b082` |
| `studio/media/paper/camel-pencil.webp` | 43.9 KB | `217cd4812b35` |
| `studio/media/paper/camel-slim.webp` | 43.8 KB | `19dc5c189c45` |
| `studio/media/paper/camel-wide.webp` | 42.3 KB | `ef85e985ed65` |
| `studio/media/paper/cuttingtable-small.webp` | 19.6 KB | `e43939ea5429` |
| `studio/media/paper/cuttingtable.webp` | 96.4 KB | `c54ce91f45ef` |
| `studio/media/paper/evening.webp` | 42.9 KB | `689dc821a15b` |
| `studio/media/paper/ink-gold.webp` | 45.3 KB | `cb554002d946` |
| `studio/media/paper/ink-midi.webp` | 43.5 KB | `ce70982d6625` |
| `studio/media/paper/ink-mini.webp` | 44.2 KB | `368f58a7966e` |
| `studio/media/paper/ink-pencil.webp` | 42.4 KB | `e78fa4b27131` |
| `studio/media/paper/ink-slim.webp` | 42.6 KB | `bc0c89e10458` |
| `studio/media/paper/ink-wide.webp` | 41.1 KB | `f867070e7522` |
| `studio/media/paper/jumpsuit.webp` | 47.2 KB | `1e7f87d02ab3` |
| `studio/media/paper/long-gold.webp` | 47.2 KB | `53800560f52c` |
| `studio/media/paper/long-jumpsuit.webp` | 42.5 KB | `e0281080fc51` |
| `studio/media/paper/long-midi.webp` | 45.4 KB | `13fe4d9ff1a2` |
| `studio/media/paper/long-mini.webp` | 45.9 KB | `ced230fa5611` |
| `studio/media/paper/long-pencil.webp` | 44.2 KB | `1f062a93978a` |
| `studio/media/paper/long-slim.webp` | 44.3 KB | `a877aa782607` |
| `studio/media/paper/long-wide.webp` | 42.8 KB | `5f6dea62d839` |
| `studio/media/paper/midi-dress.webp` | 43.5 KB | `9ab06a2bebda` |
| `studio/media/paper/midi-on.webp` | 46.2 KB | `7a13c4808db8` |
| `studio/media/paper/robot.svg` | 0.3 KB | `f499fe5468bf` |
| `studio/media/paper/sleeves-on.webp` | 47.5 KB | `9514d733e39a` |
| `studio/media/paper/snaps-small.webp` | 20.4 KB | `19751dcaca79` |
| `studio/media/paper/snaps.webp` | 136.8 KB | `baf8a9ffec44` |
| `studio/media/paper/swap-legs.webp` | 42.9 KB | `725fc39a7804` |
| `studio/media/paper/tee-gold.webp` | 45.9 KB | `bccc47d21ad1` |
| `studio/media/paper/tee-midi.webp` | 44.2 KB | `97ddb9129f92` |
| `studio/media/paper/tee-mini.webp` | 44.9 KB | `137a5ab608ef` |
| `studio/media/paper/tee-pencil.webp` | 43.2 KB | `b1b73e786423` |
| `studio/media/paper/tee-slim.webp` | 43.3 KB | `0bac3276a812` |
| `studio/media/paper/tee-wide.webp` | 41.7 KB | `60835e00cd39` |
| `studio/media/paper/wine-gold.webp` | 45.5 KB | `7ce113e10e94` |
| `studio/media/paper/wine-midi.webp` | 43.8 KB | `5d625df1229e` |
| `studio/media/paper/wine-mini.webp` | 44.7 KB | `7f3fca84014b` |
| `studio/media/paper/wine-slim.webp` | 42.9 KB | `54ddde059eb4` |
| `studio/media/paper/wine-wide.webp` | 41.5 KB | `2573a712017a` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.6 KB | `5a570c2a6893` |
| `studio/media/looks/bermudas/back-800.webp` | 13.7 KB | `0d6602330d71` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.8 KB | `625ef44031fc` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.2 KB | `d616c178dee0` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `ddd1f8b975ea` |
| `studio/media/looks/bermudas/front-800.webp` | 14.9 KB | `d7e15355884b` |
| `studio/media/looks/bermudas/side-400.webp` | 6.1 KB | `7ba05a7627a6` |
| `studio/media/looks/bermudas/side-800.webp` | 15.1 KB | `c1a8a6818742` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `fdb2140e1377` |
| `studio/media/looks/evening/back-800.webp` | 13.2 KB | `c42b5eb589c3` |
| `studio/media/looks/evening/detail-400.webp` | 3.6 KB | `18c1274189b0` |
| `studio/media/looks/evening/detail-800.webp` | 9.5 KB | `9397acba61fa` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `1f5ee8bf05a2` |
| `studio/media/looks/evening/front-800.webp` | 14.5 KB | `89a6955217f2` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `069a83e0ca5d` |
| `studio/media/looks/evening/side-800.webp` | 14.1 KB | `bc31a26ad67f` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.3 KB | `92bbca00c9f2` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.1 KB | `bf304619d032` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.3 KB | `977916c0a2e0` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.4 KB | `88e07e8b7480` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `ee6cab77453f` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.7 KB | `b5719bb921f4` |
| `studio/media/looks/jumpsuit/side-400.webp` | 5.9 KB | `9c49bd0714d5` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.6 KB | `38a5f4011066` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `960e86781e1d` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.0 KB | `22e5acf5295c` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `1dcd353476c4` |
| `studio/media/looks/midi-dress/detail-800.webp` | 14.7 KB | `419f4e8344be` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.5 KB | `5a813e41722c` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.4 KB | `617bbec70bc2` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `f76368ba4230` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.3 KB | `41b5a0e4e3ce` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `d9695e277f3f` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.2 KB | `685b2e37840e` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `290f25a00b8c` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.0 KB | `c0a45817de57` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `7f6d5b1eb300` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.8 KB | `79a3431244a5` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.3 KB | `8a78e7f4ec7a` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.1 KB | `27a7ca1dc659` |
| `studio/media/looks/trousers/back-400.webp` | 5.5 KB | `47d21856dd98` |
| `studio/media/looks/trousers/back-800.webp` | 13.5 KB | `f05c0e5ea905` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `7dc9166acedc` |
| `studio/media/looks/trousers/detail-800.webp` | 12.5 KB | `ea5cd52d12ff` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `dc504968573c` |
| `studio/media/looks/trousers/front-800.webp` | 14.5 KB | `162d4d8141ce` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `b1d0bc9779da` |
| `studio/media/looks/trousers/side-800.webp` | 14.4 KB | `cd932b6c848d` |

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
| `docs/hero/demo/nokey-strip-1440.jpg` | 133.2 KB | `bed9c869c7f7` |
| `docs/hero/demo/nokey-strip-390.jpg` | 149.6 KB | `e7dbf29c8871` |
| `docs/hero/demo/scripted-strip-1440.jpg` | 143.3 KB | `ac9b5c3fe30a` |
| `docs/hero/demo/scripted-strip-390.jpg` | 143.1 KB | `7eb58bf07def` |

### Demo route: scripts/evidence/capsule-route.cjs --mode nokey

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/nokey/01-home-1440.jpg` | 57.9 KB | `ca885d294395` |
| `docs/hero/demo/nokey/01-home-390.jpg` | 32.2 KB | `4c17ad4df9c3` |
| `docs/hero/demo/nokey/02-tee-mini-1440.jpg` | 83.6 KB | `34481bec5a20` |
| `docs/hero/demo/nokey/02-tee-mini-390.jpg` | 36.2 KB | `756d760544f0` |
| `docs/hero/demo/nokey/03-long-sleeves-1440.jpg` | 82.6 KB | `9ac069d5b1b7` |
| `docs/hero/demo/nokey/03-long-sleeves-390.jpg` | 37.1 KB | `e267b115d9cf` |
| `docs/hero/demo/nokey/04-midi-1440.jpg` | 81.0 KB | `3f5e6feb0b33` |
| `docs/hero/demo/nokey/04-midi-390.jpg` | 36.7 KB | `c1803208eb6c` |
| `docs/hero/demo/nokey/05-reverse-top-1440.jpg` | 81.9 KB | `3537de4eb880` |
| `docs/hero/demo/nokey/05-reverse-top-390.jpg` | 36.8 KB | `eace6377a3b8` |
| `docs/hero/demo/nokey/06-dress-1440.jpg` | 82.1 KB | `5f055b59bde5` |
| `docs/hero/demo/nokey/06-dress-390.jpg` | 36.6 KB | `d513c8281d4d` |
| `docs/hero/demo/nokey/07-pieces-apart-1440.jpg` | 84.4 KB | `6be8efa69e3d` |
| `docs/hero/demo/nokey/07-pieces-apart-390.jpg` | 38.6 KB | `0755fec64d47` |
| `docs/hero/demo/nokey/08-ask-swap-reply-1440.jpg` | 76.1 KB | `79c5a4d44ef1` |
| `docs/hero/demo/nokey/08-ask-swap-reply-390.jpg` | 37.9 KB | `5b8827b420f6` |
| `docs/hero/demo/nokey/09-long-jumpsuit-1440.jpg` | 76.1 KB | `7f3779f6cf8b` |
| `docs/hero/demo/nokey/09-long-jumpsuit-390.jpg` | 33.6 KB | `c19d8d49476a` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-1440.jpg` | 75.5 KB | `30982658319a` |
| `docs/hero/demo/nokey/10-ask-wide-two-steps-390.jpg` | 40.8 KB | `b019e732b74b` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-1440.jpg` | 75.7 KB | `ee9a3ffdb7a3` |
| `docs/hero/demo/nokey/11-wide-jumpsuit-390.jpg` | 37.0 KB | `ecd0eb73bb79` |
| `docs/hero/demo/nokey/12-saved-1440.jpg` | 72.3 KB | `8570338d6f23` |
| `docs/hero/demo/nokey/12-saved-390.jpg` | 35.6 KB | `2f908385cb36` |
| `docs/hero/demo/nokey/13-your-looks-1440.jpg` | 86.8 KB | `d04656999599` |
| `docs/hero/demo/nokey/13-your-looks-390.jpg` | 35.2 KB | `3990c2226a6a` |
| `docs/hero/demo/nokey/14-reopened-1440.jpg` | 78.5 KB | `70fb8360721a` |
| `docs/hero/demo/nokey/14-reopened-390.jpg` | 35.5 KB | `0e95ca00377d` |

### Demo route: scripts/evidence/capsule-route.cjs --mode scripted

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/demo/scripted/01-home-1440.jpg` | 57.9 KB | `ca885d294395` |
| `docs/hero/demo/scripted/01-home-390.jpg` | 32.2 KB | `4c17ad4df9c3` |
| `docs/hero/demo/scripted/02-tee-mini-1440.jpg` | 83.6 KB | `3b5b0992ed9b` |
| `docs/hero/demo/scripted/02-tee-mini-390.jpg` | 36.2 KB | `a5d9941169e7` |
| `docs/hero/demo/scripted/03-long-sleeves-1440.jpg` | 82.7 KB | `d15b71f5ae96` |
| `docs/hero/demo/scripted/03-long-sleeves-390.jpg` | 37.0 KB | `5f0ab63f59e5` |
| `docs/hero/demo/scripted/04-midi-1440.jpg` | 80.9 KB | `208733b3fc43` |
| `docs/hero/demo/scripted/04-midi-390.jpg` | 36.8 KB | `700e4e62074e` |
| `docs/hero/demo/scripted/05-reverse-top-1440.jpg` | 81.9 KB | `ec58b9e452e9` |
| `docs/hero/demo/scripted/05-reverse-top-390.jpg` | 36.8 KB | `90a51e786d10` |
| `docs/hero/demo/scripted/06-dress-1440.jpg` | 82.2 KB | `b4fa881903da` |
| `docs/hero/demo/scripted/06-dress-390.jpg` | 36.6 KB | `729a51f590a0` |
| `docs/hero/demo/scripted/07-pieces-apart-1440.jpg` | 84.3 KB | `9813e7ba315d` |
| `docs/hero/demo/scripted/07-pieces-apart-390.jpg` | 38.6 KB | `14bfcc738b1f` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-1440.jpg` | 97.7 KB | `3ca9f2988fdb` |
| `docs/hero/demo/scripted/08-ask-swap-sheet-390.jpg` | 41.9 KB | `4bc97b3c8734` |
| `docs/hero/demo/scripted/09-long-jumpsuit-1440.jpg` | 78.9 KB | `797c2356001b` |
| `docs/hero/demo/scripted/09-long-jumpsuit-390.jpg` | 34.0 KB | `629c7783aac6` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-1440.jpg` | 97.8 KB | `9aa5a8ff9fe7` |
| `docs/hero/demo/scripted/10-wide-step1-legs-off-390.jpg` | 41.6 KB | `31005bc8ca77` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-1440.jpg` | 94.8 KB | `72122864c844` |
| `docs/hero/demo/scripted/11-ask-wide-sheet-390.jpg` | 39.3 KB | `1682a12017b9` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-1440.jpg` | 79.8 KB | `df520e01e180` |
| `docs/hero/demo/scripted/12-wide-jumpsuit-390.jpg` | 37.7 KB | `310f956ed685` |
| `docs/hero/demo/scripted/13-saved-1440.jpg` | 79.9 KB | `d3f7229962ed` |
| `docs/hero/demo/scripted/13-saved-390.jpg` | 36.1 KB | `8695309fa837` |
| `docs/hero/demo/scripted/14-your-looks-1440.jpg` | 87.9 KB | `1ae158b34ad8` |
| `docs/hero/demo/scripted/14-your-looks-390.jpg` | 36.3 KB | `63de94db3668` |
| `docs/hero/demo/scripted/15-reopened-1440.jpg` | 78.6 KB | `c6fa70ba9aff` |
| `docs/hero/demo/scripted/15-reopened-390.jpg` | 35.5 KB | `283d9bf88bf1` |
| `docs/hero/demo/scripted/16-ask-cloth-consent-1440.jpg` | 92.7 KB | `b3c8fd53125c` |
| `docs/hero/demo/scripted/16-ask-cloth-consent-390.jpg` | 43.7 KB | `dab34875c489` |
| `docs/hero/demo/scripted/17-ask-cloth-reply-1440.jpg` | 97.9 KB | `9bd98cc82464` |
| `docs/hero/demo/scripted/17-ask-cloth-reply-390.jpg` | 45.1 KB | `e4482b1f9322` |

### UX evidence: scripts/evidence/sheets.cjs (before / after pairs)

| File | Size | sha256 (first 12) |
|---|---|---|
| `docs/hero/ux/pairs/remnant-room-1440.jpg` | 98.6 KB | `bb5dbcbf6739` |
| `docs/hero/ux/pairs/remnant-room-390.jpg` | 102.6 KB | `46686ab75cde` |
| `docs/hero/ux/pairs/studio-create-1440.jpg` | 82.6 KB | `e8cc8c1ebc54` |
| `docs/hero/ux/pairs/studio-create-390.jpg` | 87.0 KB | `b8ced0fe409d` |
| `docs/hero/ux/pairs/studio-home-1440.jpg` | 83.7 KB | `835146da20f5` |
| `docs/hero/ux/pairs/studio-home-390.jpg` | 76.4 KB | `206802faf9cb` |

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
| `docs/hero/screens/remnant-room-first-1440.jpg` | 106.0 KB | `061ad9a47e87` |
| `docs/hero/screens/remnant-room-first-390.jpg` | 43.8 KB | `b75384586da9` |
| `docs/hero/screens/studio-home-first-1440.jpg` | 57.9 KB | `ca885d294395` |
| `docs/hero/screens/studio-home-first-390.jpg` | 32.2 KB | `63c284e51c94` |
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
| `docs/hero/ux/task5-back-1440.jpg` | 83.7 KB | `557d84b330a8` |
| `docs/hero/ux/task5-back-390.jpg` | 36.2 KB | `cb985f60f2b9` |
| `docs/hero/ux/task5-shop-arrival-1440.jpg` | 96.1 KB | `37fa0400ad5c` |
| `docs/hero/ux/task5-shop-arrival-390.jpg` | 37.2 KB | `cf30725317e3` |
| `docs/hero/ux/task5-studio-1440.jpg` | 79.1 KB | `ed63a1dea15c` |
| `docs/hero/ux/task5-studio-390.jpg` | 42.4 KB | `3ce98bc2a3a9` |
