# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Most images are renders of our 3D stage or screenshots of our
sites; the rest are brand files, CC0 fabric photographs, and the illustrations
listed below. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**687 images**, 30725.7 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `studio/media/hero/stills/flat/` | 26 | 101.4 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/grid/` | 94 | 349.7 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/` | 90 | 1282.0 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/collective/` | 7 | 618.0 KB | `scripts/collective-photos/` (every marketplace pattern on the Studio's figure) | `node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>` | the commit that adds them |
| `studio/media/paper/` | 5 | 273.6 KB | Illustrations for the paper doll on Home | Added with the paper-doll Home page | Codex branch, merged in December |
| `studio/media/paper/` | 40 | 1057.3 KB | `scripts/render-hero-stills.cjs` (the film's frames and every other top with every lower, cut out) | `node scripts/render-hero-stills.cjs --only hero,paper` (always together: they mask the film) | the commit that adds them |
| `studio/media/cloth/` | 6 | 824.1 KB | `scripts/bake-surfaces.py` from CC0 scans on Poly Haven | Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md` | added in December |
| `fabric-shop/media/cloth/` | 52 | 1069.3 KB | `scripts/bake-cloth.py` from CC0 scans on Poly Haven | Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md` | added in December |
| `studio/media/looks/` (6 folders) | 48 | 458.6 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF, taken again in December on the measured figure |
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
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `c9644fb3f3c7` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.1 KB | `18ed90ecbe24` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `b53ccb39ec9a` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `26f56bc20f66` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `48b60dd08391` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.0 KB | `897c853d15a2` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `539b19e7732d` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.9 KB | `fb9f31aa7468` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `cde58e3fd878` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 3.8 KB | `f0761a26825b` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `45f832d11778` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.8 KB | `8be2c536c615` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `6d4d5dc79380` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.5 KB | `2c08c2810bec` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `57e32acf9b69` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.4 KB | `b41f5799c92f` |
| `studio/media/hero/stills/flat/n-sleeves-ink-240.webp` | 3.7 KB | `fb48c7eea099` |
| `studio/media/hero/stills/flat/n-sleeves-ink-480.webp` | 8.0 KB | `d2b34cafa321` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.7 KB | `4b8dc3f6f446` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.6 KB | `4beb7e443a5e` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.0 KB | `e1e8060bce0d` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.6 KB | `66dc1f878e57` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `cbee299ae78a` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.7 KB | `2d90d65b04dd` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.2 KB | `7a991720b9a9` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `06b2a9922c60` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `1b1a71c6edfe` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `da9fad3c7746` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `2ad412250a25` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 4.9 KB | `192c8aefffe0` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `2664575f1717` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `d9c8a73ce77f` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `fd06466209bf` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `bb77636e7cd4` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `2d68aabdcaaa` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `c12a460f859e` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `178a56e42ee1` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.0 KB | `1d073a46e78c` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `d931f37e16c7` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.8 KB | `741df37e14c4` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.2 KB | `58beb63f63f9` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 4.9 KB | `bfe1a760e0a9` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `d884fbd8e148` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `8b5f005de38b` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `a5b606953c58` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `2e5a145408e3` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `63856e662b49` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.2 KB | `f3d561d21a18` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.5 KB | `5f61b47f6254` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `52f2f0578dba` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `7c3c7d264ca5` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `45c642157f73` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `491b3eaf5bea` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `79a2d43c190c` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `a1fa288ae9e2` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `a8504184a7d3` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `3b0c28481a26` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `65c7d790b1a0` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.5 KB | `05772a77d9a0` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `a5e092579cdb` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `a646c967d996` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.0 KB | `3e05145bd7e7` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `84b2b97b48fc` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `23a2972360f9` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `62a97d2a40f7` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.1 KB | `c834153fa933` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `6d45d3d5c7c1` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `d9ccb0495b04` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `07177840e80c` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.1 KB | `e03d67175129` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `31a614a8b0fe` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 4.9 KB | `375da012a76d` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `5e315302a8d3` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.8 KB | `14928aef7a15` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `c220272a4087` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.4 KB | `6d43c6979441` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `d136037af714` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `547a4a356282` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `f70149826611` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `58d5dcea4bb6` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `f64940735da1` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.3 KB | `48a57eee7f1c` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `843c9d220361` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.3 KB | `21bf56811a93` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `5956fc00044b` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.3 KB | `b09ee61d5544` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `4166c396eb00` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `86fef2b16c2b` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `2e76bf2ceb63` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.8 KB | `69ab4f2fa775` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `1e4fa7e81897` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.2 KB | `1c324c42f10f` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `e173af93bda3` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `1ea27435a764` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `0ba729c34694` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `06f8e44b828b` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `7fcd8a38a3c7` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `80db335187ed` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `4f9f1d94ec3a` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `d800bf4b9176` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `cd3334de51a1` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.2 KB | `ffc5cbc313cd` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `caa2f0f47e53` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.0 KB | `860c6bb19a9b` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `fc4f2550dd58` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.1 KB | `80fd324b1af0` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.2 KB | `4cf3724b73bd` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `b97e630b87d4` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `8d773b371262` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.9 KB | `359bf74faed1` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `193b4f8f8edd` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `8f8ebd6a84a6` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `80598ef3a52a` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `88eec2a500da` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `cc4d5de04b55` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `2f5bd38a3c6c` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `569380934569` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `e16a1e17cf90` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `9a3f6a7b4b83` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `674fe2103119` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.3 KB | `ff2f75aadb5f` |
| `studio/media/hero/stills/apart-1200.webp` | 23.5 KB | `88c6a58f12ea` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `d5977497cfd1` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `64d5fb86a257` |
| `studio/media/hero/stills/apart-780.avif` | 8.0 KB | `27a9900196af` |
| `studio/media/hero/stills/apart-780.webp` | 12.9 KB | `99de9c5979b0` |
| `studio/media/hero/stills/evening-1200.avif` | 12.9 KB | `914e40ed2986` |
| `studio/media/hero/stills/evening-1200.webp` | 22.2 KB | `0589ea65fa9e` |
| `studio/media/hero/stills/evening-400.avif` | 3.8 KB | `f0911fb07e76` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `14a35247cc7c` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `47511f29d072` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `e279b3fc349d` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.2 KB | `206e287dccff` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 66.2 KB | `b601313fc823` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `ea731e792f69` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `68e791846e9d` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.5 KB | `4dce0c9ebece` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.1 KB | `94f766b784f9` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 13.6 KB | `882a6e1c1079` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.4 KB | `1143ab468bc0` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 3.9 KB | `3d75b463b66b` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.7 KB | `8272e54b6e0b` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.1 KB | `f78156203d82` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.2 KB | `95a64dc42e2d` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 19.5 KB | `2467c454f562` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 31.5 KB | `fbfe8623143f` |
| `studio/media/hero/stills/how-reverse-400.avif` | 5.9 KB | `ec519f4e7a08` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `869558887458` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.1 KB | `1bf75cd63ba1` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.3 KB | `7f673f4bdb21` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.5 KB | `12f777d013aa` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.4 KB | `e0d181d7b6ef` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.2 KB | `9c60108a9084` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.9 KB | `85ece85e3ef6` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.5 KB | `918cc1b623a8` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.1 KB | `df332fb08863` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 40.4 KB | `213c63cd5a41` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 93.7 KB | `13baacc5b025` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.4 KB | `00f1098ca079` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.5 KB | `f3228ec84ad2` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.9 KB | `6e5222ab45c4` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.8 KB | `cdf9b471a00c` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 15.7 KB | `5879ff1283f2` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 24.5 KB | `a16af0f536d5` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.3 KB | `262c0dd9b566` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `451a3dfb0337` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 8.9 KB | `de78002c3d94` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.1 KB | `fe510edd4841` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 13.7 KB | `5d51498a44e1` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.3 KB | `6e010bf08efe` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 3.9 KB | `81ae2a617b7c` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.6 KB | `9c1b80f586cf` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.2 KB | `1e917c2e3bf5` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.1 KB | `b36d442938c6` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.2 KB | `439a1d5240b2` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.5 KB | `1c9c2b076768` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.0 KB | `b2dc4e7d3198` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 5.9 KB | `571a3d71f2c8` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.6 KB | `70d54788de51` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.4 KB | `a42edd41a136` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.3 KB | `0b4304cca3a2` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.6 KB | `6477e87284e9` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.1 KB | `7d769a6525f8` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `402b54cb7a83` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.6 KB | `1d2c4fdb5e3c` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.5 KB | `9c6cdd5b9f46` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `da646450e2cc` |
| `studio/media/hero/stills/midi-on-1200.webp` | 22.9 KB | `e09ea0a3832d` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `177dfc7f2987` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `2187ebdc47c2` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.5 KB | `c4e2c2db055a` |
| `studio/media/hero/stills/midi-on-780.webp` | 12.9 KB | `c715494fbaf4` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.2 KB | `78bac8bf56fa` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.2 KB | `b67c210e5cc3` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.2 KB | `02078c518a76` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `bbe06d321238` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.5 KB | `a91a6a4a2982` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.2 KB | `bd14f54a37b9` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.0 KB | `94c472cc35f7` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.1 KB | `07b6cc660d64` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.1 KB | `4645fcdf587f` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `5b49f328f834` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.6 KB | `cbdaa0b26cc0` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.1 KB | `eecf68892881` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.6 KB | `f6bb62288d5a` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.0 KB | `fd4564dbe43f` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.0 KB | `24317cba22dc` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `7c47cc1399f4` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.3 KB | `00df04d19dc6` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.2 KB | `88c6277b7c92` |

### Marketplace garments: scripts/collective-photos/ (every marketplace pattern on the Studio's figure)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive-fitted.webp` | 199.6 KB | `d5912649578f` |
| `studio/media/collective/atelier-fitted.webp` | 20.9 KB | `5d24c40fd6c0` |
| `studio/media/collective/daylight-fitted.webp` | 152.1 KB | `522f0c3f3d7c` |
| `studio/media/collective/editions-fitted.webp` | 70.1 KB | `a4c8289a5788` |
| `studio/media/collective/salon-fitted.webp` | 67.3 KB | `61ffeec77282` |
| `studio/media/collective/transit-fitted.webp` | 78.7 KB | `49496a25ad7e` |
| `studio/media/collective/twelve-fitted.webp` | 29.3 KB | `54e444bbf14a` |

### Paper-doll setting: Illustrations for the paper doll on Home

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/paper/cuttingtable-small.webp` | 19.6 KB | `e43939ea5429` |
| `studio/media/paper/cuttingtable.webp` | 96.4 KB | `c54ce91f45ef` |
| `studio/media/paper/robot.svg` | 0.3 KB | `f499fe5468bf` |
| `studio/media/paper/snaps-small.webp` | 20.4 KB | `19751dcaca79` |
| `studio/media/paper/snaps.webp` | 136.8 KB | `baf8a9ffec44` |

### Paper-doll clothes: scripts/render-hero-stills.cjs (the film's frames and every other top with every lower, cut out)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/paper/apart.webp` | 23.8 KB | `79d300eb1c12` |
| `studio/media/paper/black-gold.webp` | 26.2 KB | `3091001e7a80` |
| `studio/media/paper/black-mini.webp` | 26.9 KB | `da21adce2868` |
| `studio/media/paper/black-pencil.webp` | 25.9 KB | `276724d4ceb6` |
| `studio/media/paper/black-wide.webp` | 24.1 KB | `4347ef909f88` |
| `studio/media/paper/camel-midi.webp` | 27.4 KB | `96390a57a861` |
| `studio/media/paper/camel-mini.webp` | 28.3 KB | `b7f3efe4ad2e` |
| `studio/media/paper/camel-pencil.webp` | 27.2 KB | `235770bb545f` |
| `studio/media/paper/camel-slim.webp` | 27.0 KB | `23ff9a469ff2` |
| `studio/media/paper/camel-wide.webp` | 25.6 KB | `a23f1a446781` |
| `studio/media/paper/evening.webp` | 26.1 KB | `16585e7e7d45` |
| `studio/media/paper/ink-gold.webp` | 26.4 KB | `3e6bab8d7418` |
| `studio/media/paper/ink-midi.webp` | 26.1 KB | `aa3ce32ba656` |
| `studio/media/paper/ink-mini.webp` | 27.0 KB | `09bd48f2ada1` |
| `studio/media/paper/ink-pencil.webp` | 25.9 KB | `13e9d32699f3` |
| `studio/media/paper/ink-slim.webp` | 25.7 KB | `14c353be170c` |
| `studio/media/paper/ink-wide.webp` | 24.2 KB | `4bf37eaa49c4` |
| `studio/media/paper/jumpsuit.webp` | 27.2 KB | `0f81bdd7f671` |
| `studio/media/paper/long-gold.webp` | 27.6 KB | `e32770a324db` |
| `studio/media/paper/long-jumpsuit.webp` | 25.5 KB | `b93c27fb5a65` |
| `studio/media/paper/long-midi.webp` | 27.5 KB | `703df414d409` |
| `studio/media/paper/long-mini.webp` | 28.3 KB | `b0edd649c095` |
| `studio/media/paper/long-pencil.webp` | 27.4 KB | `6a6427b7d9c4` |
| `studio/media/paper/long-slim.webp` | 27.0 KB | `c10cabccbb6c` |
| `studio/media/paper/long-wide.webp` | 25.7 KB | `a0159ca051ba` |
| `studio/media/paper/midi-dress.webp` | 26.0 KB | `ea71fb72c07a` |
| `studio/media/paper/midi-on.webp` | 28.1 KB | `e4ac818f17d4` |
| `studio/media/paper/sleeves-on.webp` | 29.1 KB | `701c2c34b0fa` |
| `studio/media/paper/swap-legs.webp` | 24.6 KB | `f3de8f1fc822` |
| `studio/media/paper/tee-gold.webp` | 27.0 KB | `68e58cdbdb0c` |
| `studio/media/paper/tee-midi.webp` | 26.7 KB | `8267d8b88fc5` |
| `studio/media/paper/tee-mini.webp` | 27.7 KB | `2c302fa15c80` |
| `studio/media/paper/tee-pencil.webp` | 26.7 KB | `364e3867b377` |
| `studio/media/paper/tee-slim.webp` | 26.4 KB | `49969118614c` |
| `studio/media/paper/tee-wide.webp` | 25.0 KB | `9dcb6ad863e8` |
| `studio/media/paper/wine-gold.webp` | 26.4 KB | `650713cb7466` |
| `studio/media/paper/wine-midi.webp` | 26.2 KB | `786b2e36b737` |
| `studio/media/paper/wine-mini.webp` | 27.1 KB | `ef3556661ffb` |
| `studio/media/paper/wine-slim.webp` | 25.9 KB | `09b515ff13d7` |
| `studio/media/paper/wine-wide.webp` | 24.4 KB | `46ad895a3d64` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.5 KB | `934bd85be3f1` |
| `studio/media/looks/bermudas/back-800.webp` | 13.6 KB | `cd4317240e16` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.8 KB | `286437ffe826` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.1 KB | `0752214354fe` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `bdc0c8b246a0` |
| `studio/media/looks/bermudas/front-800.webp` | 14.7 KB | `3a75961d1875` |
| `studio/media/looks/bermudas/side-400.webp` | 6.1 KB | `8a4db9245927` |
| `studio/media/looks/bermudas/side-800.webp` | 15.0 KB | `ce5901219b63` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `8321d8f4a96f` |
| `studio/media/looks/evening/back-800.webp` | 13.2 KB | `0865a3bd1938` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `92a0d7593fdc` |
| `studio/media/looks/evening/detail-800.webp` | 9.5 KB | `3ea1d34aaa27` |
| `studio/media/looks/evening/front-400.webp` | 5.9 KB | `5f4811e5ae34` |
| `studio/media/looks/evening/front-800.webp` | 14.3 KB | `6ab28589bef9` |
| `studio/media/looks/evening/side-400.webp` | 5.9 KB | `7b103313cbb5` |
| `studio/media/looks/evening/side-800.webp` | 14.1 KB | `8b843f242fb4` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.3 KB | `db24824a3d10` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.0 KB | `49878c747c63` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `fdafeb4a8af9` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.2 KB | `cbf6956d73db` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.0 KB | `9a4b88000e92` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.6 KB | `d6a5e12b8b37` |
| `studio/media/looks/jumpsuit/side-400.webp` | 5.9 KB | `8a5b7b06ffb9` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.6 KB | `01c4cf24b12b` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `9e623c1942b2` |
| `studio/media/looks/midi-dress/back-800.webp` | 13.9 KB | `a0f03ca79261` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `2b38ff94b59b` |
| `studio/media/looks/midi-dress/detail-800.webp` | 14.6 KB | `99faf8d25298` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `17f1dd2c901b` |
| `studio/media/looks/midi-dress/front-800.webp` | 14.9 KB | `17b3f148fc3f` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.4 KB | `3216c95d7ea6` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.2 KB | `c70f5564d5bd` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.7 KB | `d0cd81629388` |
| `studio/media/looks/tee-mini/back-800.webp` | 13.7 KB | `f632ba0acedb` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `38407846fffa` |
| `studio/media/looks/tee-mini/detail-800.webp` | 8.9 KB | `27a36c414dab` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `dbee9c8734d8` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.9 KB | `ba126a01cc09` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `c0c7b24296bd` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.6 KB | `5ceec6a4cb4e` |
| `studio/media/looks/trousers/back-400.webp` | 5.4 KB | `ee5e97f565af` |
| `studio/media/looks/trousers/back-800.webp` | 13.2 KB | `6871a14337cf` |
| `studio/media/looks/trousers/detail-400.webp` | 4.9 KB | `d349abf6ec41` |
| `studio/media/looks/trousers/detail-800.webp` | 12.4 KB | `f142dbd32f4a` |
| `studio/media/looks/trousers/front-400.webp` | 5.8 KB | `37198558d5ee` |
| `studio/media/looks/trousers/front-800.webp` | 14.5 KB | `ede342b8e241` |
| `studio/media/looks/trousers/side-400.webp` | 5.8 KB | `0d2c34abb574` |
| `studio/media/looks/trousers/side-800.webp` | 14.3 KB | `eab62b5e299d` |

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
