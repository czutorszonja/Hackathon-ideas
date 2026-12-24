# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Most images are renders of our 3D stage or screenshots of our
sites; the rest are brand files, CC0 fabric photographs, and the illustrations
listed below. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**687 images**, 30716.2 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `studio/media/hero/stills/flat/` | 26 | 101.3 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/grid/` | 94 | 347.2 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/` | 90 | 1276.4 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/collective/` | 7 | 617.0 KB | `scripts/collective-photos/` (every marketplace pattern on the Studio's figure) | `node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>` | the commit that adds them |
| `studio/media/paper/` | 5 | 273.6 KB | Illustrations for the paper doll on Home | Added with the paper-doll Home page | Codex branch, merged in December |
| `studio/media/paper/` | 40 | 1054.7 KB | `scripts/render-hero-stills.cjs` (the film's frames and every other top with every lower, cut out) | `node scripts/render-hero-stills.cjs --only hero,paper` (always together: they mask the film) | the commit that adds them |
| `studio/media/cloth/` | 6 | 824.1 KB | `scripts/bake-surfaces.py` from CC0 scans on Poly Haven | Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md` | added in December |
| `fabric-shop/media/cloth/` | 52 | 1069.3 KB | `scripts/bake-cloth.py` from CC0 scans on Poly Haven | Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md` | added in December |
| `studio/media/looks/` (6 folders) | 48 | 461.0 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF, taken again in December on the measured figure |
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
| `studio/media/hero/stills/flat/n-bell-240.webp` | 3.9 KB | `cfc87e3f934e` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.1 KB | `52a689e3049f` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `0e66eefd1e45` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.4 KB | `386387082934` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `d9036ab1dda6` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.9 KB | `63ee81ce0ec9` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `edee0389da28` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.9 KB | `25d116b8062a` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `0f102bb1995f` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 3.9 KB | `55fa11a25870` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `b608e0b763c7` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.8 KB | `3de3d4f7a768` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `27678045e1fe` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.7 KB | `6efda0e58a17` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `be74e9e8b199` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.5 KB | `59456693e487` |
| `studio/media/hero/stills/flat/n-sleeves-ink-240.webp` | 3.7 KB | `f365bcd549d6` |
| `studio/media/hero/stills/flat/n-sleeves-ink-480.webp` | 7.9 KB | `17b602615480` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.7 KB | `560578a4c6b7` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.5 KB | `bf3cff795d36` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 2.9 KB | `55e1baf2bdab` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.6 KB | `5422db1ce0a1` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `8761527491a4` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `65d64e2ced3d` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `05960da81492` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 3.9 KB | `c6d72956cfd1` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `fef9e7e8a750` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `e79fa39d366e` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `546210a99796` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `30c937b14323` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `3d3beef7087b` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `ab54d374e116` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `89c24c993ce3` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `625e71814ba5` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.4 KB | `c388a9f49652` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `0941869e4596` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `f68ade551d33` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `a93868418656` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `169d099fbd1a` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.8 KB | `e4ff86d9e5ed` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `aacbb823fdde` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.1 KB | `3500343b3064` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `a1448d136391` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `cc5d4a325791` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `539af7716a7f` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.1 KB | `8250d86ae6bc` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `e6d1295d9234` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.2 KB | `0742374c77a1` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `61921c7f9d2d` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.3 KB | `e41976e285f3` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `4682694564d0` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.2 KB | `79e1400a44c7` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `ff06010e8d6f` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `584ce9baafe6` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `d1ada43b9cc7` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `9e7e63ed683c` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `1f559763269a` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `3e895d47a3c3` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `c92a23e97c22` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `7189aeee168c` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `6a84c3eefd4a` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `2c305afe6edb` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `7381399d1096` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `1754c2c4251b` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `ba2e387f8966` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.2 KB | `ea30831caa8b` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `269bc9a97e7e` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `31b18c075ba4` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `6410fe80d381` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.2 KB | `8d665717ca7f` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `aa20157f4eab` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `7ea7ebea5398` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `a6ad3a348684` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `e37350766c03` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `9770ad399769` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.4 KB | `ca520f42ea34` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `b57f23c27443` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `4745a28aeb53` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `c1badaa48e7c` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `916c35234d2a` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `94179883b7f7` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.3 KB | `0ad7a6553b20` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `d862744c2fe8` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `4a04d835fe0d` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `96e6015fde89` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.3 KB | `477cde91878c` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.3 KB | `650e9677cf28` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.1 KB | `77c34497d1fa` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `4f9527358262` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `483d0d758019` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.3 KB | `9ac9cd31bb7f` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `a4fa73d9d32e` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `6e2b887da6b2` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `8f5d888d6738` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `73626aa72998` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `ff5b95de2656` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `a54970f25697` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `6ef83598d8eb` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `8c67ed7d70dd` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.3 KB | `2e579212916f` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `c25100fc8f1b` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `3f59349fcdbf` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `5e2f077cbbea` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.0 KB | `df4cc76f0d75` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `dbf4e9d0dbf3` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `0350ae291078` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.1 KB | `f2476880bae8` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 4.7 KB | `9ec40de9bce9` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.0 KB | `da03efb2723d` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.6 KB | `fa635bdb349d` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.0 KB | `89f9a2a65e92` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.5 KB | `11266d4a01e7` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.0 KB | `69fbd61a0871` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 4.7 KB | `fefb5a3bfad4` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.0 KB | `268aac4f5d51` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.5 KB | `e471a41d486a` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.0 KB | `15c18abdc79d` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 4.7 KB | `fbb3af595191` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 1.9 KB | `27194705fd59` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.3 KB | `dea758970c05` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.5 KB | `280af9934b7e` |
| `studio/media/hero/stills/apart-1200.webp` | 23.8 KB | `1920639c7c36` |
| `studio/media/hero/stills/apart-400.avif` | 3.8 KB | `ad5ecef54c4b` |
| `studio/media/hero/stills/apart-400.webp` | 5.5 KB | `3ff2a7257e3b` |
| `studio/media/hero/stills/apart-780.avif` | 8.0 KB | `a532ae3c560f` |
| `studio/media/hero/stills/apart-780.webp` | 13.0 KB | `6d0e3dccd6cc` |
| `studio/media/hero/stills/evening-1200.avif` | 12.9 KB | `224bbf31e48f` |
| `studio/media/hero/stills/evening-1200.webp` | 22.2 KB | `360d3188f1e9` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `df74d9dcda80` |
| `studio/media/hero/stills/evening-400.webp` | 5.5 KB | `9396217eef5b` |
| `studio/media/hero/stills/evening-780.avif` | 7.9 KB | `53686496b258` |
| `studio/media/hero/stills/evening-780.webp` | 12.7 KB | `9d8d1c1d890a` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 32.8 KB | `cce4da5b1cd9` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 64.8 KB | `e1004fd7a7bc` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `c9fde97f76cf` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.6 KB | `75dea93b3a1f` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.4 KB | `99536e06ba51` |
| `studio/media/hero/stills/how-lacing-780.webp` | 22.6 KB | `ba0ffff796ed` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 13.8 KB | `b80e14fc35f7` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.4 KB | `390f5c038674` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 3.9 KB | `21601e8d0e84` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `d47d24851bd9` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.1 KB | `3dae34427ce9` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.2 KB | `a6a681b4a818` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 19.6 KB | `418364418c67` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 31.6 KB | `59249fa34eef` |
| `studio/media/hero/stills/how-reverse-400.avif` | 5.9 KB | `95b559941a80` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `d78e1bc860ba` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.0 KB | `a289a5fa56ee` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.4 KB | `edd44fd9cd5c` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.6 KB | `07b5e474af07` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.8 KB | `468a68e7782a` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.2 KB | `17aed08372f4` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `cd0abac9c610` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.6 KB | `2dea30f37033` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.1 KB | `da6a16e18b2d` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 38.7 KB | `7e9b2cf28ba8` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 88.6 KB | `d9391c90487a` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.4 KB | `790461ea57f2` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.6 KB | `9daab6e44452` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.2 KB | `dc8797c0f7ad` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.0 KB | `9d1d3cabfd3e` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 15.9 KB | `32e9e5d40739` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 24.6 KB | `99d3507cf559` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.3 KB | `244127c79f0c` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.7 KB | `8dee8a3bfb33` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.0 KB | `3e0114de4a13` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.3 KB | `a39d6db3b76f` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 13.9 KB | `4e923cff9f53` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.5 KB | `be6fbc835cb5` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 3.9 KB | `79c19c22d8a6` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.6 KB | `a0ae7fcc4235` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.2 KB | `18f5955b547a` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.2 KB | `b847506652bc` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.3 KB | `f0524c8ea18d` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.6 KB | `9c1215d9ebe1` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.1 KB | `5eb54d32ec05` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 5.9 KB | `378982898c9e` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.6 KB | `681f911ac377` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.5 KB | `d7f569f2e3ec` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.3 KB | `7eb0faea8398` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `72cb157a49b0` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.2 KB | `dd77bb1c08a7` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `3e8ecce9570b` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.6 KB | `11c6fc8914dd` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `11555d7ae58e` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `2fe97a9c4af1` |
| `studio/media/hero/stills/midi-on-1200.webp` | 23.0 KB | `e8dbd6bddf08` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `2d475fb1b17b` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `f2ceb6c7114c` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.6 KB | `51790ae1ce15` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `682c49dcc765` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.4 KB | `83d09dfb999f` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.4 KB | `22c836406da5` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.2 KB | `5caef47b3714` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `7650e819c111` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.6 KB | `a14088983255` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.1 KB | `f1917d9a8c8c` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.3 KB | `d11dff274267` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.4 KB | `ab3d68e8d30d` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `bf6e7dd62c1a` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `f6666c17e256` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.6 KB | `0f4392eb18f6` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `1cf786c6fd72` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.8 KB | `e4dbc7ee5b75` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.2 KB | `4487a9008338` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.0 KB | `de4f6553aea8` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `26432fedcdfb` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.3 KB | `acbb6a36ee16` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.2 KB | `b18982fd4f01` |

### Marketplace garments: scripts/collective-photos/ (every marketplace pattern on the Studio's figure)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive-fitted.webp` | 197.9 KB | `1d28c613ebfa` |
| `studio/media/collective/atelier-fitted.webp` | 21.3 KB | `ffae77d633cd` |
| `studio/media/collective/daylight-fitted.webp` | 152.7 KB | `566e396e98a1` |
| `studio/media/collective/editions-fitted.webp` | 69.6 KB | `d43157bfb6d0` |
| `studio/media/collective/salon-fitted.webp` | 67.4 KB | `1c2836ba8cc9` |
| `studio/media/collective/transit-fitted.webp` | 78.3 KB | `58e1bab3c692` |
| `studio/media/collective/twelve-fitted.webp` | 29.7 KB | `f9102c90b8c8` |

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
| `studio/media/paper/apart.webp` | 23.9 KB | `4c424258d119` |
| `studio/media/paper/black-gold.webp` | 26.3 KB | `8a304eed386b` |
| `studio/media/paper/black-mini.webp` | 27.1 KB | `7cb6f03a6e96` |
| `studio/media/paper/black-pencil.webp` | 25.8 KB | `3dbac7b05f7e` |
| `studio/media/paper/black-wide.webp` | 24.2 KB | `7fc7030e5749` |
| `studio/media/paper/camel-midi.webp` | 27.1 KB | `e7c92e0d5ea9` |
| `studio/media/paper/camel-mini.webp` | 28.2 KB | `07bee0bc6e61` |
| `studio/media/paper/camel-pencil.webp` | 26.8 KB | `3465b315402a` |
| `studio/media/paper/camel-slim.webp` | 26.7 KB | `8a79a299638f` |
| `studio/media/paper/camel-wide.webp` | 25.3 KB | `612e693cbed0` |
| `studio/media/paper/evening.webp` | 25.7 KB | `087375c9632f` |
| `studio/media/paper/ink-gold.webp` | 26.2 KB | `c32b53203019` |
| `studio/media/paper/ink-midi.webp` | 26.0 KB | `d9413f9f272b` |
| `studio/media/paper/ink-mini.webp` | 27.1 KB | `4b57b2546488` |
| `studio/media/paper/ink-pencil.webp` | 25.7 KB | `e1b71b8bdb60` |
| `studio/media/paper/ink-slim.webp` | 25.5 KB | `f717f42c1362` |
| `studio/media/paper/ink-wide.webp` | 24.1 KB | `2c4519c3665d` |
| `studio/media/paper/jumpsuit.webp` | 27.2 KB | `b0480c1b1b60` |
| `studio/media/paper/long-gold.webp` | 27.8 KB | `771788e0b535` |
| `studio/media/paper/long-jumpsuit.webp` | 25.5 KB | `943ea7bd110b` |
| `studio/media/paper/long-midi.webp` | 27.7 KB | `39d1a6672595` |
| `studio/media/paper/long-mini.webp` | 28.6 KB | `96ab3e395909` |
| `studio/media/paper/long-pencil.webp` | 27.4 KB | `6377827cf63f` |
| `studio/media/paper/long-slim.webp` | 27.2 KB | `31c7fc01b6db` |
| `studio/media/paper/long-wide.webp` | 25.7 KB | `6e2462d3f4f1` |
| `studio/media/paper/midi-dress.webp` | 26.0 KB | `02b139963ac9` |
| `studio/media/paper/midi-on.webp` | 28.3 KB | `2ec6de875106` |
| `studio/media/paper/sleeves-on.webp` | 29.1 KB | `2a5b7354663f` |
| `studio/media/paper/swap-legs.webp` | 24.6 KB | `8138234673c7` |
| `studio/media/paper/tee-gold.webp` | 26.8 KB | `ab0fafc7c0a2` |
| `studio/media/paper/tee-midi.webp` | 26.7 KB | `ee379579240b` |
| `studio/media/paper/tee-mini.webp` | 27.8 KB | `1d7f53efbd38` |
| `studio/media/paper/tee-pencil.webp` | 26.3 KB | `a047f656d702` |
| `studio/media/paper/tee-slim.webp` | 26.2 KB | `1c5e1084d37e` |
| `studio/media/paper/tee-wide.webp` | 24.7 KB | `86b938dc3a60` |
| `studio/media/paper/wine-gold.webp` | 26.3 KB | `78e4a1ad7b80` |
| `studio/media/paper/wine-midi.webp` | 26.1 KB | `d4b3068b0948` |
| `studio/media/paper/wine-mini.webp` | 27.0 KB | `b4b9a809b11c` |
| `studio/media/paper/wine-slim.webp` | 25.6 KB | `45082070216c` |
| `studio/media/paper/wine-wide.webp` | 24.1 KB | `06492fbf2a42` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.6 KB | `c5a98fd5cebf` |
| `studio/media/looks/bermudas/back-800.webp` | 13.5 KB | `1502f2ea496f` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `22f64915506b` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.2 KB | `a20ba9c0740a` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `e84a4d616c72` |
| `studio/media/looks/bermudas/front-800.webp` | 14.8 KB | `6558dd879662` |
| `studio/media/looks/bermudas/side-400.webp` | 6.1 KB | `8ab8b5447f3d` |
| `studio/media/looks/bermudas/side-800.webp` | 15.1 KB | `5099d066a319` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `6c96d44c52c8` |
| `studio/media/looks/evening/back-800.webp` | 13.3 KB | `3da35db25156` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `33d564fab72b` |
| `studio/media/looks/evening/detail-800.webp` | 9.5 KB | `780f74a66801` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `7127a6fa7fd7` |
| `studio/media/looks/evening/front-800.webp` | 14.4 KB | `cf62d75afc41` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `6fb62af12081` |
| `studio/media/looks/evening/side-800.webp` | 14.3 KB | `6c3a62e1deae` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.3 KB | `23d30f41b74e` |
| `studio/media/looks/jumpsuit/back-800.webp` | 12.9 KB | `f570ade9c9b2` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `bd4572f48ea4` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.4 KB | `b0d05c939084` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.0 KB | `66bc2febe6bb` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.7 KB | `402c66608427` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `f28d001ead06` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.7 KB | `620ced9fade4` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `b27e3deceedc` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.0 KB | `849117577132` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `96adbd8172d0` |
| `studio/media/looks/midi-dress/detail-800.webp` | 14.8 KB | `9a70224c0bb5` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `1373f127160d` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.4 KB | `a831cb9ab543` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `30b218c8569e` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.4 KB | `3e416c51f221` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.8 KB | `c7ebb812f3eb` |
| `studio/media/looks/tee-mini/back-800.webp` | 13.7 KB | `fd97faab8251` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.4 KB | `ef053540de57` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `b948625e3219` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `3fcd4639dde8` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.8 KB | `d172778d1abc` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `de983db346a2` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.8 KB | `f8f091682162` |
| `studio/media/looks/trousers/back-400.webp` | 5.4 KB | `af43334be324` |
| `studio/media/looks/trousers/back-800.webp` | 13.2 KB | `443243854f51` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `079c5e14ce0e` |
| `studio/media/looks/trousers/detail-800.webp` | 12.3 KB | `50f321b8d391` |
| `studio/media/looks/trousers/front-400.webp` | 5.8 KB | `16dc9cd3d8c5` |
| `studio/media/looks/trousers/front-800.webp` | 14.2 KB | `e7ed6bfd4e6f` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `d2e37c7bcdb3` |
| `studio/media/looks/trousers/side-800.webp` | 14.3 KB | `b222154fc0d0` |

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
