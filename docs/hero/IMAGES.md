# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Most images are renders of our 3D stage or screenshots of our
sites; the rest are brand files, CC0 fabric photographs, and the illustrations
listed below. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**687 images**, 30725.1 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `studio/media/hero/stills/flat/` | 26 | 101.5 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/grid/` | 94 | 345.7 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/` | 90 | 1284.2 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/collective/` | 7 | 619.8 KB | `scripts/collective-photos/` (every marketplace pattern on the Studio's figure) | `node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>` | the commit that adds them |
| `studio/media/paper/` | 5 | 273.6 KB | Illustrations for the paper doll on Home | Added with the paper-doll Home page | Codex branch, merged in December |
| `studio/media/paper/` | 40 | 1056.2 KB | `scripts/render-hero-stills.cjs` (the film's frames and every other top with every lower, cut out) | `node scripts/render-hero-stills.cjs --only hero,paper` (always together: they mask the film) | the commit that adds them |
| `studio/media/cloth/` | 6 | 824.1 KB | `scripts/bake-surfaces.py` from CC0 scans on Poly Haven | Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md` | added in December |
| `fabric-shop/media/cloth/` | 52 | 1069.3 KB | `scripts/bake-cloth.py` from CC0 scans on Poly Haven | Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md` | added in December |
| `studio/media/looks/` (6 folders) | 48 | 459.1 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF, taken again in December on the measured figure |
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
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `4eba9c3dd89d` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.1 KB | `f576d46e28e8` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `0eab3ae25bf4` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `ecb70345a274` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `98102076924a` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.0 KB | `c55e32b7947f` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `e73d3ef4344a` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.9 KB | `ea51cfe1045a` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `586f78bfaa7a` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 3.9 KB | `443ef85ebce1` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `a2d2502aaa51` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.8 KB | `c1239772f070` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `1711c480197d` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.5 KB | `f9c0b30e11db` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `5980d3a6c773` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.3 KB | `85857d6755f9` |
| `studio/media/hero/stills/flat/n-sleeves-ink-240.webp` | 3.7 KB | `d40a5e2b4982` |
| `studio/media/hero/stills/flat/n-sleeves-ink-480.webp` | 7.9 KB | `ff8021c54c48` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `59cb2f54cf62` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.6 KB | `5bf06e4ec86e` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 2.9 KB | `c691b1115894` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.6 KB | `e7901f7f71de` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `abcaea4d9298` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `3eb8cb420547` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `097cfff18205` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.0 KB | `92f52157ec72` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `fd82960aeee0` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.1 KB | `6170ca2fd830` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `c53b95754b31` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `b3e89df190d8` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `86b53d13215e` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `df606982eb65` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.4 KB | `58f29d2c65e7` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `9b1b2caaef3f` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.4 KB | `44dab627bae3` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.0 KB | `819ef4472a45` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.4 KB | `7cca45b9e936` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.0 KB | `8b1cce2d8947` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `fbaa760ead78` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.8 KB | `c15d4daba476` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.2 KB | `f54f598dd7e2` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `62120998492c` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `855f821ef00f` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.4 KB | `224dd25c23fb` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `7bda4ef5d857` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.1 KB | `64645e123a66` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `f3010fa730d1` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.2 KB | `689fd747b5ca` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `324b2b54fa13` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.2 KB | `2ac3d6adeb17` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `712070948349` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.2 KB | `c7a79ee40e67` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `f1649dfabe72` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.2 KB | `ae413387670c` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `61c6fa844e2a` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `2993cbcfc274` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `340c4e9c8984` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `9c8e45c73615` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `1f955fa124cb` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.3 KB | `93d14cd5bc4a` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.4 KB | `deb4fdf0a75b` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.0 KB | `a89022747f47` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.4 KB | `f9f70f23258d` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.1 KB | `7bc090dee65d` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `1281ee4f67d2` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.1 KB | `4047f5e60402` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `b59d76ddd840` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.1 KB | `b6f93fc00cb0` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `d74ebdc1b97a` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.1 KB | `3d68dfa35163` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `5b8ddfc50636` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 4.9 KB | `f1dbbe47ce62` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `76b300cc9f40` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `505e6431caa8` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `5b26806563bb` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `1aa86df3ae47` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `a0eed14e6435` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.2 KB | `6ff6f4f2fd57` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.5 KB | `9e984240efe1` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `d6fecbda41a3` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `a26ccfc31d7c` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.3 KB | `428d2ba24130` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `8aebefd73740` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.3 KB | `d1b7b3fd685b` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `95d22af27ba1` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.3 KB | `82041cc278e4` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `9fb548803a4d` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.0 KB | `4d667b2fc663` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `cec0c9596441` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `e9ae5545c990` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.3 KB | `f494d311017a` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.2 KB | `2afe2bc66c5b` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `c8607c1bf41b` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `570a76e9bd60` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `afc02786063f` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `0e971d10bfeb` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `f665e6fb4e67` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.1 KB | `5c85f6dbbd71` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `3290d0f2339e` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.2 KB | `a18dc94c3798` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `0a878dce303b` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.2 KB | `04096977f745` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `0db341169eb4` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.0 KB | `ef506d5a8462` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `58944b1f16af` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.0 KB | `3acd4298dc77` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.0 KB | `017a6f8e5c3d` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 4.7 KB | `5ecb3a536906` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.0 KB | `e34bd829813e` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.6 KB | `1a03f5270837` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.0 KB | `744c979b1fed` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.5 KB | `a6a3716a87d2` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.0 KB | `4d1ef8e3b76a` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 4.7 KB | `be34060a92cb` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.0 KB | `748c6c08f8dc` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.5 KB | `069b81ae55ed` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.0 KB | `3bbc9280dd0c` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 4.6 KB | `8003f2bd0446` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 1.9 KB | `b1541ad97a27` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.3 KB | `19834b285e00` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.3 KB | `f598e1009ef2` |
| `studio/media/hero/stills/apart-1200.webp` | 23.6 KB | `aa1086bc670d` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `334a308e9e43` |
| `studio/media/hero/stills/apart-400.webp` | 5.4 KB | `45325cca2d04` |
| `studio/media/hero/stills/apart-780.avif` | 7.9 KB | `d83ca04f01fe` |
| `studio/media/hero/stills/apart-780.webp` | 12.8 KB | `1e999f7ed219` |
| `studio/media/hero/stills/evening-1200.avif` | 12.9 KB | `c0f3fc13135e` |
| `studio/media/hero/stills/evening-1200.webp` | 22.2 KB | `34cd742d61a2` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `55e71e47c525` |
| `studio/media/hero/stills/evening-400.webp` | 5.5 KB | `942c26f65754` |
| `studio/media/hero/stills/evening-780.avif` | 8.0 KB | `498b08fb46ec` |
| `studio/media/hero/stills/evening-780.webp` | 12.7 KB | `95c48b50da48` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.3 KB | `98c7b7de3b12` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 66.1 KB | `39efa0fe3e81` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `423a70a113ea` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.4 KB | `4d0d0b2713fc` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.5 KB | `c01f1cba38ef` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.0 KB | `11f30e2b0c02` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 13.6 KB | `c47888cdace4` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.2 KB | `0f6f3a7b657d` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 3.9 KB | `589ebbd134e4` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.7 KB | `18f0ca970c99` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.2 KB | `f601411cd87d` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.2 KB | `97d1ad7b8c23` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 19.6 KB | `06669f8a45ff` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 31.6 KB | `8ac901174ea8` |
| `studio/media/hero/stills/how-reverse-400.avif` | 5.9 KB | `c975f59f813c` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `89d3f9d339c4` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.1 KB | `6bbbe5c8dbee` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.4 KB | `b7d009503f38` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.6 KB | `37d3d1bb88f9` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.5 KB | `3cab6fd3c1e8` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.2 KB | `c8b707b170c5` |
| `studio/media/hero/stills/how-snap-400.webp` | 8.9 KB | `c71a5fd0488f` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.6 KB | `8587aa2c90cb` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.0 KB | `a42a47e2d1b4` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 40.2 KB | `8e9ea0b5bddf` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 93.7 KB | `0ce512c6d216` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.4 KB | `39c6956ac941` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.5 KB | `658c19cf0d3e` |
| `studio/media/hero/stills/how-tabs-780.avif` | 13.0 KB | `8c1f8c80f53a` |
| `studio/media/hero/stills/how-tabs-780.webp` | 34.4 KB | `22f3463a5213` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 15.7 KB | `be125d1384ee` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 24.4 KB | `1dce1edbabb5` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.3 KB | `16a6c91abf07` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `6e4ef3ad33ce` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.0 KB | `38aaf37fc9bc` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.1 KB | `5e7e8f26eb6b` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 13.8 KB | `27d0245b3cc8` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.4 KB | `31eda6d2fb7d` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `54e50e2cb7d8` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.6 KB | `c758de9f5f9f` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.3 KB | `43b564884633` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.3 KB | `4ae67633f7d5` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.2 KB | `c110b0698ded` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 23.4 KB | `ad31d107498e` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.1 KB | `4f32dd8c655c` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `691e630a16bd` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 8.5 KB | `c9d1116a1c4f` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.4 KB | `c3e67e01e168` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.3 KB | `34c32dfb5323` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.5 KB | `a600e6bb86d8` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.2 KB | `027182b6ff14` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.0 KB | `1e0b06f4528c` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.5 KB | `91a5d9d53aac` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.5 KB | `97114095b180` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.4 KB | `f4e12ecdf643` |
| `studio/media/hero/stills/midi-on-1200.webp` | 22.9 KB | `9488272cbcfa` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `b6bb3599e86b` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `a56a516d7398` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.5 KB | `cec92dcf28ca` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `8e37a5a1ad3a` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.3 KB | `5dab83830c88` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.2 KB | `844cb50cdca7` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.2 KB | `afe49bc22417` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.7 KB | `57456e6ae551` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.6 KB | `9ae5f0a0e2e8` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.2 KB | `4812e0a8655a` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.1 KB | `846fe63fee8c` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.0 KB | `ee98b23a70e4` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.1 KB | `f34196b33c5b` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.9 KB | `cf941ffa48ab` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.5 KB | `e6b6c4cf54b5` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.2 KB | `74c165398bda` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.6 KB | `854bd9fa106c` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.0 KB | `47e946a70aa9` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.0 KB | `b6556c109e6a` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.7 KB | `9348e8877b64` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.3 KB | `0d68921172fe` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.2 KB | `52f87dddea83` |

### Marketplace garments: scripts/collective-photos/ (every marketplace pattern on the Studio's figure)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive-fitted.webp` | 199.3 KB | `ad4d24aca14c` |
| `studio/media/collective/atelier-fitted.webp` | 21.3 KB | `3b32de157f92` |
| `studio/media/collective/daylight-fitted.webp` | 152.7 KB | `45b16ff4da25` |
| `studio/media/collective/editions-fitted.webp` | 70.6 KB | `19284fb55c89` |
| `studio/media/collective/salon-fitted.webp` | 67.4 KB | `88e63ab8e1d5` |
| `studio/media/collective/transit-fitted.webp` | 79.1 KB | `e3ee736cd781` |
| `studio/media/collective/twelve-fitted.webp` | 29.4 KB | `22b27837357f` |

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
| `studio/media/paper/apart.webp` | 23.8 KB | `c58c5a87364f` |
| `studio/media/paper/black-gold.webp` | 26.2 KB | `5cc9595fffb6` |
| `studio/media/paper/black-mini.webp` | 26.8 KB | `e9780a90f163` |
| `studio/media/paper/black-pencil.webp` | 25.7 KB | `5b6677dfacc7` |
| `studio/media/paper/black-wide.webp` | 23.9 KB | `49aaf825c42d` |
| `studio/media/paper/camel-midi.webp` | 27.3 KB | `094198e8477b` |
| `studio/media/paper/camel-mini.webp` | 28.1 KB | `14a39054c1d2` |
| `studio/media/paper/camel-pencil.webp` | 27.1 KB | `d3970cad183e` |
| `studio/media/paper/camel-slim.webp` | 26.7 KB | `d01ae9836ec8` |
| `studio/media/paper/camel-wide.webp` | 25.4 KB | `2caaf323febf` |
| `studio/media/paper/evening.webp` | 26.0 KB | `7957d50075b1` |
| `studio/media/paper/ink-gold.webp` | 26.3 KB | `e0d4c1259690` |
| `studio/media/paper/ink-midi.webp` | 26.1 KB | `3fd798eb1960` |
| `studio/media/paper/ink-mini.webp` | 27.0 KB | `34c7a4a25307` |
| `studio/media/paper/ink-pencil.webp` | 25.9 KB | `f1a493dc36ae` |
| `studio/media/paper/ink-slim.webp` | 25.5 KB | `891bed910d81` |
| `studio/media/paper/ink-wide.webp` | 24.1 KB | `092fdf77cfe8` |
| `studio/media/paper/jumpsuit.webp` | 27.2 KB | `9dd32cdeb04f` |
| `studio/media/paper/long-gold.webp` | 27.7 KB | `90cd851a1dcf` |
| `studio/media/paper/long-jumpsuit.webp` | 25.4 KB | `007c878e4b35` |
| `studio/media/paper/long-midi.webp` | 27.6 KB | `2efb4a572627` |
| `studio/media/paper/long-mini.webp` | 28.5 KB | `90208604d8f4` |
| `studio/media/paper/long-pencil.webp` | 27.4 KB | `444ee44739d7` |
| `studio/media/paper/long-slim.webp` | 27.1 KB | `8d862317ddc7` |
| `studio/media/paper/long-wide.webp` | 25.6 KB | `a2c26ba397be` |
| `studio/media/paper/midi-dress.webp` | 26.0 KB | `e6c8ba7eebf8` |
| `studio/media/paper/midi-on.webp` | 28.1 KB | `771ea1708350` |
| `studio/media/paper/sleeves-on.webp` | 29.4 KB | `11f94acf92ab` |
| `studio/media/paper/swap-legs.webp` | 24.4 KB | `95249a5bba75` |
| `studio/media/paper/tee-gold.webp` | 27.0 KB | `01f19f3838f6` |
| `studio/media/paper/tee-midi.webp` | 26.9 KB | `27de6cd994ea` |
| `studio/media/paper/tee-mini.webp` | 27.8 KB | `8e56c8162e06` |
| `studio/media/paper/tee-pencil.webp` | 26.7 KB | `a369e8047709` |
| `studio/media/paper/tee-slim.webp` | 26.4 KB | `52e5d563e04a` |
| `studio/media/paper/tee-wide.webp` | 25.0 KB | `4a06df27530a` |
| `studio/media/paper/wine-gold.webp` | 26.5 KB | `66e061133465` |
| `studio/media/paper/wine-midi.webp` | 26.3 KB | `7b56667203b2` |
| `studio/media/paper/wine-mini.webp` | 27.1 KB | `fd7d22599799` |
| `studio/media/paper/wine-slim.webp` | 25.6 KB | `a5e3e439af4e` |
| `studio/media/paper/wine-wide.webp` | 24.2 KB | `5079e538e58f` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.5 KB | `ea6ffcdb0006` |
| `studio/media/looks/bermudas/back-800.webp` | 13.5 KB | `87e2a3ec1a81` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `30d72f0ef2fd` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.1 KB | `7fdbcdb6125e` |
| `studio/media/looks/bermudas/front-400.webp` | 6.1 KB | `88b580cfdf69` |
| `studio/media/looks/bermudas/front-800.webp` | 14.8 KB | `267d4eb85f83` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `4d2b79cbe41c` |
| `studio/media/looks/bermudas/side-800.webp` | 15.0 KB | `fab475980c2a` |
| `studio/media/looks/evening/back-400.webp` | 5.6 KB | `bfb79acff621` |
| `studio/media/looks/evening/back-800.webp` | 13.3 KB | `e931a5ed5edf` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `86b655710c59` |
| `studio/media/looks/evening/detail-800.webp` | 9.6 KB | `66c38577d786` |
| `studio/media/looks/evening/front-400.webp` | 5.9 KB | `fc6460a5730e` |
| `studio/media/looks/evening/front-800.webp` | 14.3 KB | `fb734ffdc2b7` |
| `studio/media/looks/evening/side-400.webp` | 5.9 KB | `0f4bd1e52a3f` |
| `studio/media/looks/evening/side-800.webp` | 14.1 KB | `c2f75ecf0935` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.3 KB | `986ab3a78e1f` |
| `studio/media/looks/jumpsuit/back-800.webp` | 12.9 KB | `c5abff75f55a` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.4 KB | `08c7284f2f61` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.3 KB | `52d309d1becd` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.0 KB | `997ab7601d03` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.6 KB | `be5cb547b532` |
| `studio/media/looks/jumpsuit/side-400.webp` | 5.9 KB | `3bf86b74da3e` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.5 KB | `864d2720f237` |
| `studio/media/looks/midi-dress/back-400.webp` | 5.9 KB | `0491e03ef754` |
| `studio/media/looks/midi-dress/back-800.webp` | 13.8 KB | `744e4bc84ac9` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.3 KB | `e2ab15bf2f2a` |
| `studio/media/looks/midi-dress/detail-800.webp` | 14.7 KB | `1d49f3e25b54` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `e91ae4ebde8c` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.2 KB | `b40ab7b25c04` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `b73ccf565ce3` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.1 KB | `9c6b4b529b39` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.7 KB | `d42cc21b90a8` |
| `studio/media/looks/tee-mini/back-800.webp` | 13.7 KB | `9051ce33ee30` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `494df74c5ba7` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.0 KB | `0802d254a572` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `cb74aa809283` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `3cfd74820bde` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `2b379f923ec3` |
| `studio/media/looks/tee-mini/side-800.webp` | 14.6 KB | `da95f86db1e4` |
| `studio/media/looks/trousers/back-400.webp` | 5.4 KB | `50f2ce557d85` |
| `studio/media/looks/trousers/back-800.webp` | 13.2 KB | `2137c3a61c4e` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `90d3d59f1260` |
| `studio/media/looks/trousers/detail-800.webp` | 12.4 KB | `e12fc9caa445` |
| `studio/media/looks/trousers/front-400.webp` | 5.8 KB | `96c4e591c4e1` |
| `studio/media/looks/trousers/front-800.webp` | 14.5 KB | `fc6c4cc123f4` |
| `studio/media/looks/trousers/side-400.webp` | 5.8 KB | `de7b241512df` |
| `studio/media/looks/trousers/side-800.webp` | 14.2 KB | `2d9f27c992b6` |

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
