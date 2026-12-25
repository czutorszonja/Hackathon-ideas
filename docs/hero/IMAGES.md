# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Most images are renders of our 3D stage or screenshots of our
sites; the rest are brand files, CC0 fabric photographs, and the illustrations
listed below. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**751 images**, 33342.1 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `studio/media/hero/stills/flat/` | 26 | 101.7 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/grid/` | 94 | 403.1 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/hero/stills/` | 90 | 1607.3 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF, taken again in December on the measured figure |
| `studio/media/collective/` | 14 | 1913.1 KB | `scripts/collective-photos/` (every marketplace pattern, on the mannequin and on hangers) | `node scripts/collective-photos/shoot.cjs <folder>`, then `python3 scripts/collective-photos/sheets.py <folder>` | the commit that adds them |
| `fabric-shop/media/offcuts/`, `studio/media/offcuts/` | 54 | 706.1 KB | `scripts/accessories/shoot.cjs` (the nine small makes: cut, sewn, done; the same files on both sites) | Drawn by the Studio's own `renderAccessory`; the soft shapes were settled once by `scripts/accessories/settle.mjs` | added in December |
| `fabric-shop/media/paper/`, `studio/media/paper/` | 6 | 273.9 KB | Illustrations for the paper doll on Home | Added with the paper-doll Home page | Codex branch, merged in December |
| `studio/media/paper/` | 42 | 1239.8 KB | `scripts/render-hero-stills.cjs` (the film's frames and every other top with every lower, cut out) | `node scripts/render-hero-stills.cjs --only hero,paper` (always together: they mask the film) | the commit that adds them |
| `studio/media/cloth/` | 6 | 824.1 KB | `scripts/bake-surfaces.py` from CC0 scans on Poly Haven | Only the relief and the light and dark of each cloth; listed in `studio/media/cloth/CREDITS.md` | added in December |
| `fabric-shop/media/cloth/` | 52 | 1069.3 KB | `scripts/bake-cloth.py` from CC0 scans on Poly Haven | Cropped, lit and recoloured; listed in `fabric-shop/media/cloth/CREDITS.md` | added in December |
| `studio/media/looks/` (6 folders) | 48 | 512.2 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF, taken again in December on the measured figure |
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
| `studio/media/hero/stills/flat/n-bell-240.webp` | 3.9 KB | `0f2f977ee4f7` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.1 KB | `bd56673ff61e` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.4 KB | `6e0899da500e` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `6bf7f9951b48` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.7 KB | `4436b32c158a` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.9 KB | `a3248a7302a1` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `19e19446a6b0` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.8 KB | `8c4f47dd2041` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `994127ca49f2` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 3.8 KB | `bd59988dd4b7` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 2.0 KB | `30a1e1f3d49d` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.9 KB | `c4507cb7b4da` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `952624a996b5` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.4 KB | `ff031e5d61d5` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.3 KB | `ee615b2d2336` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.4 KB | `9cafd04643a8` |
| `studio/media/hero/stills/flat/n-sleeves-ink-240.webp` | 3.7 KB | `cba5cbbe6f38` |
| `studio/media/hero/stills/flat/n-sleeves-ink-480.webp` | 7.9 KB | `ac490a695234` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.7 KB | `4fffbb7abbdb` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.6 KB | `24dd469b9ee3` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.0 KB | `651527e6267c` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.7 KB | `ca5e0420f3fb` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `d19533dbe0f6` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.6 KB | `527b798e8666` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.2 KB | `1ff25371ab98` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.3 KB | `755910e94e12` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.7 KB | `ebf8ff15011f` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 6.2 KB | `60af721a2b98` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.6 KB | `91f9350d181b` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.8 KB | `a73192c18116` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.6 KB | `cb091595e126` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.8 KB | `9d0e38e74afc` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.6 KB | `000280d0fa0b` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.9 KB | `f14fd10d3284` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.6 KB | `348f148bf8cd` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.9 KB | `8e4f085a55f6` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.7 KB | `cb0508de8713` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.7 KB | `fa7a1e46177d` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.4 KB | `608c9e6645c1` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 5.4 KB | `47851daa8f76` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.5 KB | `4f046d7911ba` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 6.3 KB | `fc38701f1a23` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.9 KB | `cbbd3a0f2267` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 6.5 KB | `021a08f007ef` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.8 KB | `26b58cac3c18` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 6.0 KB | `061f21435c54` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.9 KB | `a970db57eb8f` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 6.0 KB | `ad1a3feb7b14` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.9 KB | `38fcc23e4915` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 6.2 KB | `b2a9b60094a0` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.9 KB | `d01d55533d0e` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 6.1 KB | `0f0dd8153a27` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.8 KB | `975b6369c38b` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.9 KB | `145f855b119b` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.6 KB | `165774064d8b` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.5 KB | `bbc711dcb2f4` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.3 KB | `2df5f9f8aafd` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 5.9 KB | `5403189a044e` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.8 KB | `3556a063d5c9` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 6.2 KB | `38a403bc9b54` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.7 KB | `0292ce5099d3` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.8 KB | `024aea5fea2d` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.7 KB | `16596e2cd58e` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.8 KB | `5bcf900b3b10` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.7 KB | `c220ee690ae9` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 6.0 KB | `e9d9adbae138` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.7 KB | `ed925b1aa89f` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.9 KB | `be2c2ff30dd0` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.7 KB | `7d4178007892` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.8 KB | `e44f766621f4` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.5 KB | `a4f7378e34ae` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.4 KB | `9a55d248fa75` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.4 KB | `0a7b62292e88` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 6.1 KB | `cf1ab2140789` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.8 KB | `f030fba63bf5` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 6.4 KB | `5fd9da505898` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.8 KB | `f8102a45115a` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 6.0 KB | `63b155875c88` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.8 KB | `c8da829c7105` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 6.1 KB | `e37c258863bb` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.8 KB | `3624a56fac32` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 6.2 KB | `a7ba0bf3853a` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.8 KB | `4b14731a12d6` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 6.2 KB | `07c5998ecd88` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.8 KB | `2a3ed518dddf` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.9 KB | `b656e2d25f6c` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.6 KB | `f78836ce360e` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.5 KB | `637029d9307f` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.4 KB | `eaa8a51688cb` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 6.1 KB | `771a1631ae6d` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.5 KB | `cfddc515e0b6` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 6.2 KB | `b080f5b61f1c` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.5 KB | `41651dd09c0a` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.8 KB | `39e1417f95ae` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.5 KB | `68bc3037c35f` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.7 KB | `d743245233b5` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.5 KB | `bf85ccb4ec07` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 6.1 KB | `fa967cdf860e` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.5 KB | `c44b31a0671d` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.9 KB | `8b7fa8edc10c` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.5 KB | `15e25bddee50` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.6 KB | `9dd75b8eb1da` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.4 KB | `e29683f33d85` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.3 KB | `48908b29a9b9` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.6 KB | `e1930a4172c2` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 6.6 KB | `c7ac905db268` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.6 KB | `59833c50058d` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 6.4 KB | `276a5fc238e9` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.5 KB | `9967b1941d71` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 6.1 KB | `bf09b4de2c64` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.5 KB | `435b16b695eb` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 5.9 KB | `e20817c4a699` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.5 KB | `465f659aee9f` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 6.3 KB | `871ad9e36306` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.5 KB | `80d8a69e3ac3` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 6.0 KB | `0182e9a20809` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.4 KB | `fa1f1e8d2392` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.9 KB | `678a0b10d091` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.3 KB | `544f08f9280f` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 5.5 KB | `f8722fe2661c` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.9 KB | `3792d391c15e` |
| `studio/media/hero/stills/apart-1200.webp` | 23.2 KB | `9d93a45f0997` |
| `studio/media/hero/stills/apart-400.avif` | 4.2 KB | `d699c26bce0f` |
| `studio/media/hero/stills/apart-400.webp` | 5.9 KB | `bc4ce3e81026` |
| `studio/media/hero/stills/apart-780.avif` | 8.4 KB | `7d4e0ee11811` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `dab2f67e35d0` |
| `studio/media/hero/stills/evening-1200.avif` | 20.6 KB | `28659a27dfde` |
| `studio/media/hero/stills/evening-1200.webp` | 27.8 KB | `05557593ccd6` |
| `studio/media/hero/stills/evening-400.avif` | 5.0 KB | `8fd503371bd1` |
| `studio/media/hero/stills/evening-400.webp` | 6.2 KB | `df2cf6c59802` |
| `studio/media/hero/stills/evening-780.avif` | 11.9 KB | `1b330ddc49fd` |
| `studio/media/hero/stills/evening-780.webp` | 15.7 KB | `981383c67c62` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 55.0 KB | `e64f7b859b38` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 117.7 KB | `75ab529b403a` |
| `studio/media/hero/stills/how-lacing-400.avif` | 7.9 KB | `6e2b62c8f5cb` |
| `studio/media/hero/stills/how-lacing-400.webp` | 10.6 KB | `b5171c08e032` |
| `studio/media/hero/stills/how-lacing-780.avif` | 25.0 KB | `b13f89dce554` |
| `studio/media/hero/stills/how-lacing-780.webp` | 49.5 KB | `199a77fd7086` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 15.2 KB | `b72799d2d3a5` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 22.3 KB | `28e5b8de212f` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.1 KB | `9d3530d1b57c` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.2 KB | `c0e5effc7432` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.9 KB | `7a7d47a90415` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 12.1 KB | `ea07365a4678` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 33.2 KB | `8616d15d91c1` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 43.0 KB | `51201d18712d` |
| `studio/media/hero/stills/how-reverse-400.avif` | 7.9 KB | `c74f6ab4739b` |
| `studio/media/hero/stills/how-reverse-400.webp` | 9.9 KB | `9163c9f207c2` |
| `studio/media/hero/stills/how-reverse-780.avif` | 19.1 KB | `692fe79eb0d1` |
| `studio/media/hero/stills/how-reverse-780.webp` | 24.4 KB | `1e7b75d2d424` |
| `studio/media/hero/stills/how-snap-1200.avif` | 36.2 KB | `ed240218ec54` |
| `studio/media/hero/stills/how-snap-1200.webp` | 47.4 KB | `22e72bd586c1` |
| `studio/media/hero/stills/how-snap-400.avif` | 8.3 KB | `1e4cf7b04121` |
| `studio/media/hero/stills/how-snap-400.webp` | 10.5 KB | `5e6659243be4` |
| `studio/media/hero/stills/how-snap-780.avif` | 20.6 KB | `4f872757a2ab` |
| `studio/media/hero/stills/how-snap-780.webp` | 26.5 KB | `d3175104e5b4` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 41.5 KB | `e9c6f11ee116` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.3 KB | `9d649e79aeda` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.5 KB | `33d5046c3e0d` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.6 KB | `d7e466c81f4a` |
| `studio/media/hero/stills/how-tabs-780.avif` | 13.4 KB | `2332c498d21a` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.9 KB | `b44aeecbec1b` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 19.7 KB | `07e83df51cc7` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 30.0 KB | `c20d7f1d922c` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 5.0 KB | `06b5b056dd35` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.5 KB | `e2009fff3673` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 11.0 KB | `31e365ab33b7` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 16.0 KB | `7b44e2bef6ad` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 18.3 KB | `6f7fea944ed5` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 25.5 KB | `ba8085eb7abb` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.5 KB | `030bb9cc22d3` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `e0b42f81e6b9` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 10.7 KB | `528a80c491f7` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 14.3 KB | `2f76c2adb386` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 16.1 KB | `48f73ea493f4` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.5 KB | `46957fd27093` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.6 KB | `c738007d305f` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.3 KB | `e899a618ba7c` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.7 KB | `69520ce244bd` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 14.1 KB | `c074a510bc49` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 17.7 KB | `a50a9cacc01b` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 26.2 KB | `cd9123f088a3` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.8 KB | `a3ee6cbb9669` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.4 KB | `a6a34a194f70` |
| `studio/media/hero/stills/midi-dress-780.avif` | 10.4 KB | `30f43cb19353` |
| `studio/media/hero/stills/midi-dress-780.webp` | 14.8 KB | `a51f3990c80a` |
| `studio/media/hero/stills/midi-on-1200.avif` | 16.5 KB | `17b83ce2d423` |
| `studio/media/hero/stills/midi-on-1200.webp` | 24.2 KB | `fc863b23177a` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.4 KB | `c06a464861d0` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.7 KB | `ea7643ea6986` |
| `studio/media/hero/stills/midi-on-780.avif` | 9.7 KB | `8cc4d489f231` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.8 KB | `c7481285ea54` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 19.9 KB | `55fe642cad75` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 28.2 KB | `0709f64afd70` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.9 KB | `fa318884a259` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 6.1 KB | `43c4245da57a` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 11.3 KB | `beb38db96568` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 15.5 KB | `e9ec198419d6` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 15.2 KB | `f0cf99ea3b11` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.2 KB | `fd3f9fba87d4` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.4 KB | `94285fb8c773` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `3123a3fbfc29` |
| `studio/media/hero/stills/swap-legs-780.avif` | 9.2 KB | `7a54454d64aa` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.1 KB | `72d3dbb50289` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 22.1 KB | `e8495539e39c` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 29.7 KB | `f7f917e6b43e` |
| `studio/media/hero/stills/tee-mini-400.avif` | 5.1 KB | `c8a4bc5f1e7f` |
| `studio/media/hero/stills/tee-mini-400.webp` | 6.3 KB | `daa05bbf5bdc` |
| `studio/media/hero/stills/tee-mini-780.avif` | 12.5 KB | `b557620c70df` |
| `studio/media/hero/stills/tee-mini-780.webp` | 16.5 KB | `da9d43ee9dc5` |

### Marketplace garments: scripts/collective-photos/ (every marketplace pattern, on the mannequin and on hangers)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/collective/archive-fitted.webp` | 342.2 KB | `09993e2b0813` |
| `studio/media/collective/archive-hung.webp` | 217.1 KB | `1de7290beaa1` |
| `studio/media/collective/atelier-fitted.webp` | 42.4 KB | `fb83c18a2f70` |
| `studio/media/collective/atelier-hung.webp` | 24.6 KB | `d54183c894e8` |
| `studio/media/collective/daylight-fitted.webp` | 309.8 KB | `e4c10cea87dd` |
| `studio/media/collective/daylight-hung.webp` | 177.6 KB | `b379db3158bb` |
| `studio/media/collective/editions-fitted.webp` | 161.2 KB | `f1db84f74647` |
| `studio/media/collective/editions-hung.webp` | 93.9 KB | `e9bbb32f48a5` |
| `studio/media/collective/salon-fitted.webp` | 132.4 KB | `a2208bdf24fd` |
| `studio/media/collective/salon-hung.webp` | 72.1 KB | `4204b517d62e` |
| `studio/media/collective/transit-fitted.webp` | 149.9 KB | `b2a5012e9d4e` |
| `studio/media/collective/transit-hung.webp` | 87.3 KB | `e9e5a82fd704` |
| `studio/media/collective/twelve-fitted.webp` | 69.5 KB | `19f6ad52322c` |
| `studio/media/collective/twelve-hung.webp` | 33.0 KB | `11a24166593f` |

### Things made from offcuts: scripts/accessories/shoot.cjs (the nine small makes: cut, sewn, done; the same files on both sites)

| File | Size | sha256 (first 12) |
|---|---|---|
| `fabric-shop/media/offcuts/bow-cut.webp` | 15.2 KB | `bbfb3d0fb4f5` |
| `fabric-shop/media/offcuts/bow-sew.webp` | 13.6 KB | `323c8be3bfef` |
| `fabric-shop/media/offcuts/bow.webp` | 15.2 KB | `6da1aaa6e926` |
| `fabric-shop/media/offcuts/fruit-bag-cut.webp` | 8.9 KB | `01b4743d3b64` |
| `fabric-shop/media/offcuts/fruit-bag-sew.webp` | 10.1 KB | `8f8a506a9b1e` |
| `fabric-shop/media/offcuts/fruit-bag.webp` | 15.3 KB | `c5131d398d32` |
| `fabric-shop/media/offcuts/headband-cut.webp` | 15.4 KB | `4bf6915a36da` |
| `fabric-shop/media/offcuts/headband-sew.webp` | 13.8 KB | `23468feb8540` |
| `fabric-shop/media/offcuts/headband.webp` | 14.2 KB | `60da8e342051` |
| `fabric-shop/media/offcuts/pocket-square-cut.webp` | 12.1 KB | `1f0646dcc26f` |
| `fabric-shop/media/offcuts/pocket-square-sew.webp` | 14.4 KB | `32336b5c3bfd` |
| `fabric-shop/media/offcuts/pocket-square.webp` | 11.8 KB | `f451bb2c01dd` |
| `fabric-shop/media/offcuts/purse-cut.webp` | 13.9 KB | `2081ebe20c5d` |
| `fabric-shop/media/offcuts/purse-sew.webp` | 15.0 KB | `d5d628196001` |
| `fabric-shop/media/offcuts/purse.webp` | 13.2 KB | `9339842c885b` |
| `fabric-shop/media/offcuts/sash-cut.webp` | 13.1 KB | `4108709520d8` |
| `fabric-shop/media/offcuts/sash-sew.webp` | 10.5 KB | `8d3d82b90743` |
| `fabric-shop/media/offcuts/sash.webp` | 15.4 KB | `c9b418d5718f` |
| `fabric-shop/media/offcuts/scarf-cut.webp` | 11.7 KB | `d1a2d6328183` |
| `fabric-shop/media/offcuts/scarf-sew.webp` | 11.6 KB | `4ce5c8811096` |
| `fabric-shop/media/offcuts/scarf.webp` | 15.8 KB | `edefc5ff8879` |
| `fabric-shop/media/offcuts/scrunchie-cut.webp` | 13.8 KB | `626b9840b128` |
| `fabric-shop/media/offcuts/scrunchie-sew.webp` | 10.4 KB | `815e7a7c5bf8` |
| `fabric-shop/media/offcuts/scrunchie.webp` | 15.0 KB | `8d8161a12e3e` |
| `fabric-shop/media/offcuts/tote-cut.webp` | 11.5 KB | `f12e0e7d3102` |
| `fabric-shop/media/offcuts/tote-sew.webp` | 10.1 KB | `04e437f51966` |
| `fabric-shop/media/offcuts/tote.webp` | 12.2 KB | `725b16c17a40` |
| `studio/media/offcuts/bow-cut.webp` | 15.2 KB | `bbfb3d0fb4f5` |
| `studio/media/offcuts/bow-sew.webp` | 13.6 KB | `323c8be3bfef` |
| `studio/media/offcuts/bow.webp` | 15.2 KB | `6da1aaa6e926` |
| `studio/media/offcuts/fruit-bag-cut.webp` | 8.9 KB | `01b4743d3b64` |
| `studio/media/offcuts/fruit-bag-sew.webp` | 10.1 KB | `8f8a506a9b1e` |
| `studio/media/offcuts/fruit-bag.webp` | 15.3 KB | `c5131d398d32` |
| `studio/media/offcuts/headband-cut.webp` | 15.4 KB | `4bf6915a36da` |
| `studio/media/offcuts/headband-sew.webp` | 13.8 KB | `23468feb8540` |
| `studio/media/offcuts/headband.webp` | 14.2 KB | `60da8e342051` |
| `studio/media/offcuts/pocket-square-cut.webp` | 12.1 KB | `1f0646dcc26f` |
| `studio/media/offcuts/pocket-square-sew.webp` | 14.4 KB | `32336b5c3bfd` |
| `studio/media/offcuts/pocket-square.webp` | 11.8 KB | `f451bb2c01dd` |
| `studio/media/offcuts/purse-cut.webp` | 13.9 KB | `2081ebe20c5d` |
| `studio/media/offcuts/purse-sew.webp` | 15.0 KB | `d5d628196001` |
| `studio/media/offcuts/purse.webp` | 13.2 KB | `9339842c885b` |
| `studio/media/offcuts/sash-cut.webp` | 13.1 KB | `4108709520d8` |
| `studio/media/offcuts/sash-sew.webp` | 10.5 KB | `8d3d82b90743` |
| `studio/media/offcuts/sash.webp` | 15.4 KB | `c9b418d5718f` |
| `studio/media/offcuts/scarf-cut.webp` | 11.7 KB | `d1a2d6328183` |
| `studio/media/offcuts/scarf-sew.webp` | 11.6 KB | `4ce5c8811096` |
| `studio/media/offcuts/scarf.webp` | 15.8 KB | `edefc5ff8879` |
| `studio/media/offcuts/scrunchie-cut.webp` | 13.8 KB | `626b9840b128` |
| `studio/media/offcuts/scrunchie-sew.webp` | 10.4 KB | `815e7a7c5bf8` |
| `studio/media/offcuts/scrunchie.webp` | 15.0 KB | `8d8161a12e3e` |
| `studio/media/offcuts/tote-cut.webp` | 11.5 KB | `f12e0e7d3102` |
| `studio/media/offcuts/tote-sew.webp` | 10.1 KB | `04e437f51966` |
| `studio/media/offcuts/tote.webp` | 12.2 KB | `725b16c17a40` |

### Paper-doll setting: Illustrations for the paper doll on Home

| File | Size | sha256 (first 12) |
|---|---|---|
| `fabric-shop/media/paper/robot.svg` | 0.3 KB | `f499fe5468bf` |
| `studio/media/paper/cuttingtable-small.webp` | 19.6 KB | `e43939ea5429` |
| `studio/media/paper/cuttingtable.webp` | 96.4 KB | `c54ce91f45ef` |
| `studio/media/paper/robot.svg` | 0.3 KB | `f499fe5468bf` |
| `studio/media/paper/snaps-small.webp` | 20.4 KB | `19751dcaca79` |
| `studio/media/paper/snaps.webp` | 136.8 KB | `baf8a9ffec44` |

### Paper-doll clothes: scripts/render-hero-stills.cjs (the film's frames and every other top with every lower, cut out)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/paper/apart.webp` | 23.7 KB | `5f3cefa5a497` |
| `studio/media/paper/black-gold.webp` | 27.6 KB | `0cfb17486ef0` |
| `studio/media/paper/black-mini.webp` | 33.8 KB | `98e8073cad6a` |
| `studio/media/paper/black-pencil.webp` | 30.6 KB | `6a46c88d2755` |
| `studio/media/paper/black-wide.webp` | 25.6 KB | `2b1f4a69929a` |
| `studio/media/paper/camel-midi.webp` | 32.7 KB | `ff61fbfbf29c` |
| `studio/media/paper/camel-mini.webp` | 37.6 KB | `9548296c36b3` |
| `studio/media/paper/camel-pencil.webp` | 34.1 KB | `499fbe04883e` |
| `studio/media/paper/camel-slim.webp` | 31.0 KB | `4f92db3a0937` |
| `studio/media/paper/camel-wide.webp` | 29.4 KB | `fefd776be02f` |
| `studio/media/paper/evening.webp` | 33.5 KB | `cee8ce137b00` |
| `studio/media/paper/form.svg` | 0.4 KB | `8036ed11fba1` |
| `studio/media/paper/hanger.svg` | 0.3 KB | `eeafc5dfd510` |
| `studio/media/paper/ink-gold.webp` | 30.2 KB | `38a50a4969fc` |
| `studio/media/paper/ink-midi.webp` | 31.2 KB | `cfc4721c417c` |
| `studio/media/paper/ink-mini.webp` | 36.2 KB | `7f0db83beebd` |
| `studio/media/paper/ink-pencil.webp` | 33.0 KB | `f48dcc3ecca6` |
| `studio/media/paper/ink-slim.webp` | 29.8 KB | `5ab252381a72` |
| `studio/media/paper/ink-wide.webp` | 27.9 KB | `fce26d1d0515` |
| `studio/media/paper/jumpsuit.webp` | 31.1 KB | `ea9e2aa80259` |
| `studio/media/paper/long-gold.webp` | 28.7 KB | `d458dfe8af23` |
| `studio/media/paper/long-jumpsuit.webp` | 27.2 KB | `547f273330fd` |
| `studio/media/paper/long-midi.webp` | 30.5 KB | `d35d49e6d334` |
| `studio/media/paper/long-mini.webp` | 35.2 KB | `cd0e56315d09` |
| `studio/media/paper/long-pencil.webp` | 32.0 KB | `4384f7390234` |
| `studio/media/paper/long-slim.webp` | 28.6 KB | `a95439ad27dd` |
| `studio/media/paper/long-wide.webp` | 27.0 KB | `1e6d70772b0a` |
| `studio/media/paper/midi-dress.webp` | 29.2 KB | `f5208e7e0504` |
| `studio/media/paper/midi-on.webp` | 30.6 KB | `4e5d4b208671` |
| `studio/media/paper/sleeves-on.webp` | 35.7 KB | `eb5e9bc638b1` |
| `studio/media/paper/swap-legs.webp` | 24.5 KB | `00f249dbc1b9` |
| `studio/media/paper/tee-gold.webp` | 30.3 KB | `3c051cf7c3be` |
| `studio/media/paper/tee-midi.webp` | 32.0 KB | `1a1a683e5c58` |
| `studio/media/paper/tee-mini.webp` | 36.7 KB | `44e79a9d22d2` |
| `studio/media/paper/tee-pencil.webp` | 33.4 KB | `6d6d7c6aea43` |
| `studio/media/paper/tee-slim.webp` | 30.3 KB | `f1a3a6ff62b9` |
| `studio/media/paper/tee-wide.webp` | 28.5 KB | `5c6612a9de2e` |
| `studio/media/paper/wine-gold.webp` | 30.6 KB | `a5f564b7c59f` |
| `studio/media/paper/wine-midi.webp` | 32.4 KB | `8576b93074ed` |
| `studio/media/paper/wine-mini.webp` | 37.1 KB | `371af4241708` |
| `studio/media/paper/wine-slim.webp` | 30.5 KB | `4074f62c8884` |
| `studio/media/paper/wine-wide.webp` | 28.8 KB | `99bcb0493ec1` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.9 KB | `6703cf184aa2` |
| `studio/media/looks/bermudas/back-800.webp` | 15.8 KB | `ac70e53bc0a6` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.7 KB | `360f50ee2131` |
| `studio/media/looks/bermudas/detail-800.webp` | 11.5 KB | `7d45b97906dd` |
| `studio/media/looks/bermudas/front-400.webp` | 6.6 KB | `a814a9ae80d3` |
| `studio/media/looks/bermudas/front-800.webp` | 17.1 KB | `aca1069b3b1c` |
| `studio/media/looks/bermudas/side-400.webp` | 6.3 KB | `ebf56a003ded` |
| `studio/media/looks/bermudas/side-800.webp` | 16.7 KB | `e63225b33004` |
| `studio/media/looks/evening/back-400.webp` | 6.5 KB | `f137b46a046a` |
| `studio/media/looks/evening/back-800.webp` | 17.1 KB | `2fadf518b495` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `215768a1a1f5` |
| `studio/media/looks/evening/detail-800.webp` | 8.8 KB | `bd5810a8cd76` |
| `studio/media/looks/evening/front-400.webp` | 6.9 KB | `fc6e219e108a` |
| `studio/media/looks/evening/front-800.webp` | 18.4 KB | `98cc031948dc` |
| `studio/media/looks/evening/side-400.webp` | 6.6 KB | `ad7d91ff4781` |
| `studio/media/looks/evening/side-800.webp` | 18.4 KB | `357bc0a73e7c` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.7 KB | `d887a4c018aa` |
| `studio/media/looks/jumpsuit/back-800.webp` | 14.6 KB | `8809f6219504` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.3 KB | `f0016dc90c4d` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 10.7 KB | `9149ee19ac4b` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.3 KB | `6259acc9ce30` |
| `studio/media/looks/jumpsuit/front-800.webp` | 16.6 KB | `1de854c5a9de` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `59d6704c1109` |
| `studio/media/looks/jumpsuit/side-800.webp` | 16.3 KB | `b0cf084f6ac9` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.6 KB | `5452e21d6a20` |
| `studio/media/looks/midi-dress/back-800.webp` | 15.8 KB | `0ba8bcd3edf4` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.9 KB | `da909eeb66b8` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.2 KB | `5e2b5aad26ff` |
| `studio/media/looks/midi-dress/front-400.webp` | 7.0 KB | `5e4daa5209b0` |
| `studio/media/looks/midi-dress/front-800.webp` | 17.1 KB | `765de5b141f5` |
| `studio/media/looks/midi-dress/side-400.webp` | 7.0 KB | `5897d36c6964` |
| `studio/media/looks/midi-dress/side-800.webp` | 18.0 KB | `15dd284499aa` |
| `studio/media/looks/tee-mini/back-400.webp` | 6.6 KB | `b77799ee8e17` |
| `studio/media/looks/tee-mini/back-800.webp` | 17.9 KB | `4728ebc8dc60` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.1 KB | `9bf27890b212` |
| `studio/media/looks/tee-mini/detail-800.webp` | 8.0 KB | `16f8a7b7e70c` |
| `studio/media/looks/tee-mini/front-400.webp` | 7.1 KB | `f958080ff57a` |
| `studio/media/looks/tee-mini/front-800.webp` | 19.4 KB | `0edc8071b0fe` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.9 KB | `b0edcf04075b` |
| `studio/media/looks/tee-mini/side-800.webp` | 19.1 KB | `d56f4a221756` |
| `studio/media/looks/trousers/back-400.webp` | 5.8 KB | `5d9e20424e5b` |
| `studio/media/looks/trousers/back-800.webp` | 14.1 KB | `f17b1f469454` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `f77fd6cdd2fb` |
| `studio/media/looks/trousers/detail-800.webp` | 12.0 KB | `27ffaf4aca3a` |
| `studio/media/looks/trousers/front-400.webp` | 6.1 KB | `ce661982828f` |
| `studio/media/looks/trousers/front-800.webp` | 15.2 KB | `93114854f9b9` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `388b42a37a28` |
| `studio/media/looks/trousers/side-800.webp` | 14.8 KB | `6baafb0014aa` |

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
