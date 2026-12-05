# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27832.1 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 212.3 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 91.2 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 363.3 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1603.2 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 479.2 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.3 KB | `b13f6a78a89c` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 12.2 KB | `0da544df7904` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.1 KB | `19163c08b1b6` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.7 KB | `56138674fccb` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.4 KB | `884198f71b1a` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 12.2 KB | `6303928abc8b` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.3 KB | `fba3adb54dd7` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 12.2 KB | `d64415a1f2cc` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.2 KB | `d2d7d1db88d5` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.9 KB | `718de7170ed6` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 5.0 KB | `45834d8595e8` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.6 KB | `1745beb14ae4` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 5.0 KB | `90ad04cec0a0` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.7 KB | `cc29d47dc736` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.7 KB | `81c86f6f0901` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.7 KB | `8b09f2d41680` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 6.0 KB | `7251b3260e8c` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.5 KB | `a79274397807` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.7 KB | `45076cbc9c5c` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.4 KB | `0118c8254513` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.9 KB | `113fb81dab15` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.9 KB | `cb57c4382172` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.5 KB | `b11c2ad8521d` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 12.3 KB | `8ac8e133161d` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `d939e61f52a3` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.5 KB | `51c7b527c2f9` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `4b6e336e8946` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.4 KB | `a6a3971abea8` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `e42139500425` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 6.3 KB | `796858cf4956` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 0.7 KB | `bb350844a600` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 1.4 KB | `ff6eb6adea10` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.4 KB | `fd1bb61e6377` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.7 KB | `c2941659e46b` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.7 KB | `15199e0d843c` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 3.6 KB | `94cb93486b6d` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.8 KB | `7b41f29a9bf9` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.8 KB | `e2807115e78f` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.4 KB | `36d041b63909` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.8 KB | `e6a6f996f775` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.9 KB | `a90c67ad4bfe` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.7 KB | `ae272eef1435` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 2.7 KB | `c8bfc91e75a3` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 5.3 KB | `acdb3846da94` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.8 KB | `6bba06d36492` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `e12deda30695` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `9d3434b8e22a` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `b6bd03ade023` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.5 KB | `7db2db6bce2a` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.3 KB | `96e8e726a17f` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `a2233b4d07e7` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.1 KB | `e4e2fe30a04a` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.5 KB | `57a00ef07212` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.3 KB | `ba7c5da2f3bc` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.4 KB | `01c36a2e8723` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.3 KB | `7a0204e24328` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.4 KB | `f158ce10833a` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.2 KB | `1349255a1fbb` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `19a47478532f` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.2 KB | `ef61eecdc19f` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.3 KB | `f61ef2f0b48a` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 5.1 KB | `62fee46dc368` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.4 KB | `fb448bd92c55` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.3 KB | `62d3685c158a` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `14d75d3a3b9c` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `d776ab08ce7c` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `7f65e82d022c` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.2 KB | `3398a1259b88` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.6 KB | `ed7df41856a6` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.5 KB | `3df478ffcd50` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `078e447a1358` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `179f65fd141f` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `387342776df2` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `e5c13436a485` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `6df9408271ac` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.3 KB | `5fec52929c7b` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.5 KB | `a425c52b3a0f` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.2 KB | `7a03bb3af717` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.6 KB | `e3a8f6a34e6b` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 5.5 KB | `8bacc1ed19f3` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.5 KB | `f555673dcb39` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.5 KB | `43714d5e77d8` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.3 KB | `48cf763747fc` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.2 KB | `04b6fae29d8a` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.5 KB | `75a944c17cd5` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.4 KB | `7be11971ad64` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.5 KB | `d3afe1581bf1` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.3 KB | `8dd3431a10bf` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.5 KB | `a588cce5f78c` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.3 KB | `76033b7070a0` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `28cd7ce3e759` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.3 KB | `3e4665e7b25d` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `ca7809883b2a` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.2 KB | `c45ba5cce0a4` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.5 KB | `67ca506119be` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 5.4 KB | `9f7bc2c5e93d` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.6 KB | `1edf8e47f8cb` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.6 KB | `03f08f239f74` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.4 KB | `0ca3e1601fbe` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.4 KB | `4b67a52a5aff` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.6 KB | `f7d5085a7b06` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.5 KB | `a4da3272b4f2` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.5 KB | `cf379a7e924e` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.5 KB | `41e0a13d83b7` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `ab5e28914f7d` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.5 KB | `7cec10d03f16` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.5 KB | `343550b2c1c0` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `ec49040468ec` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `57d74fc526e2` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `fe8bfe84b9bf` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.5 KB | `31225206b11d` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 5.5 KB | `d03e1b449582` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.5 KB | `a2a1d319d2bb` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.4 KB | `058e06e54f20` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.4 KB | `1cab71df53c7` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.2 KB | `b0dfd08d3190` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.5 KB | `117135b85375` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.5 KB | `1dc5c778c1c3` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.4 KB | `54e88b4f3d50` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.4 KB | `c1b5d1655082` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.4 KB | `131a02e91119` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.4 KB | `d1f237003608` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.4 KB | `b653dd0bd477` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.4 KB | `1f0ab0cca628` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.4 KB | `9cc94165c88e` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `cbeb35d23870` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.4 KB | `17a182857325` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.3 KB | `1dc7b5bdcd41` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.4 KB | `7117bc48a77d` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.1 KB | `1083c73a4d6e` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `143a27de59d8` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 4.9 KB | `50c06068cffa` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.4 KB | `a6b3339bf929` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 5.2 KB | `771d482d7005` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.3 KB | `afd038b7fd70` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.1 KB | `c0063b96979e` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.4 KB | `b9a4936a2319` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 5.0 KB | `c737315a4dd6` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `35745db90400` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `955a23140d31` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.2 KB | `0bca82709565` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.9 KB | `9a59777525a9` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 14.1 KB | `e29b63f26ed5` |
| `studio/media/hero/stills/apart-1200.webp` | 24.3 KB | `27f5355bcd2d` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `70d104fc632b` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `ed9f144046c3` |
| `studio/media/hero/stills/apart-780.avif` | 8.3 KB | `25cb86588541` |
| `studio/media/hero/stills/apart-780.webp` | 13.2 KB | `3113b4933ede` |
| `studio/media/hero/stills/evening-1200.avif` | 13.4 KB | `b134fc436030` |
| `studio/media/hero/stills/evening-1200.webp` | 22.7 KB | `9f7faed093b1` |
| `studio/media/hero/stills/evening-400.avif` | 4.0 KB | `51868eb2430c` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `b971f7af856f` |
| `studio/media/hero/stills/evening-780.avif` | 8.2 KB | `bf015f817900` |
| `studio/media/hero/stills/evening-780.webp` | 12.9 KB | `e7aeb8115b55` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 81.8 KB | `cc5c0d32b9ca` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 122.0 KB | `e6595d60f269` |
| `studio/media/hero/stills/how-lacing-400.avif` | 5.1 KB | `28dac9a4c85c` |
| `studio/media/hero/stills/how-lacing-400.webp` | 7.6 KB | `a76e06b7110a` |
| `studio/media/hero/stills/how-lacing-780.avif` | 24.5 KB | `54fbc214f676` |
| `studio/media/hero/stills/how-lacing-780.webp` | 47.5 KB | `4efcc690e96e` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.7 KB | `a96e56506d4a` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 24.8 KB | `1fe56480ab82` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.1 KB | `358fa939668f` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `3d909cf23ddf` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.6 KB | `a951eb2076b2` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.9 KB | `b7fd8b7c1d9b` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.5 KB | `268d082fe8d4` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.4 KB | `6baa015e30f8` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.2 KB | `d183e34bd7ae` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.5 KB | `6e87aa7357a7` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.7 KB | `6a5d2e00299a` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.8 KB | `b13ed6f40762` |
| `studio/media/hero/stills/how-snap-1200.avif` | 21.9 KB | `d36f2f1e1c11` |
| `studio/media/hero/stills/how-snap-1200.webp` | 34.0 KB | `d03a0518164b` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.5 KB | `1b6676618d39` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.1 KB | `2cb3b9ce7050` |
| `studio/media/hero/stills/how-snap-780.avif` | 13.2 KB | `548f4aa22bce` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.7 KB | `c3ff1a348a64` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 82.2 KB | `5a67c4cbef2f` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 138.3 KB | `d9cfa4619998` |
| `studio/media/hero/stills/how-tabs-400.avif` | 4.0 KB | `86744abc8a8d` |
| `studio/media/hero/stills/how-tabs-400.webp` | 6.3 KB | `3dfc2793c6d0` |
| `studio/media/hero/stills/how-tabs-780.avif` | 25.4 KB | `3383fdf2401a` |
| `studio/media/hero/stills/how-tabs-780.webp` | 52.4 KB | `6a343b2ff35e` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 19.7 KB | `430a69382b93` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 33.0 KB | `d9d33eb1ee2c` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.7 KB | `6002c8a47ce7` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 6.2 KB | `bff9b52857ad` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 10.4 KB | `82bd0d379df1` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 14.7 KB | `bf760fb26df0` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.7 KB | `de542fd051ca` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 24.5 KB | `9d32ba406e9a` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.1 KB | `75916afd4d30` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.9 KB | `5d1341abeba2` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.6 KB | `b6d9ac701077` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.8 KB | `6829250956d1` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.9 KB | `268cfe9b6081` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.1 KB | `052c00d29577` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.3 KB | `f8b1d37abb39` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `428ca14000dd` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.0 KB | `284a081a97e2` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.8 KB | `63fdff08aead` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 15.2 KB | `a8c85d883e2e` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 24.6 KB | `73336309c825` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.5 KB | `ca9bc26c0e18` |
| `studio/media/hero/stills/midi-dress-400.webp` | 6.2 KB | `8c95e84c230c` |
| `studio/media/hero/stills/midi-dress-780.avif` | 9.3 KB | `4871892d0de9` |
| `studio/media/hero/stills/midi-dress-780.webp` | 14.2 KB | `30aed8a166e2` |
| `studio/media/hero/stills/midi-on-1200.avif` | 15.4 KB | `0e4fd485e4b2` |
| `studio/media/hero/stills/midi-on-1200.webp` | 24.2 KB | `7d444c19cdd0` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.5 KB | `8ddd8db053a6` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.9 KB | `2f8f0604d112` |
| `studio/media/hero/stills/midi-on-780.avif` | 9.3 KB | `51e9a8405835` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.6 KB | `199315421613` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 15.4 KB | `423045f1bcd3` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 24.5 KB | `31c7996a3264` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.4 KB | `2e492452f6cd` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `af083522dcde` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 9.1 KB | `4b269f73ce12` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.7 KB | `1705e9272360` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.7 KB | `c8cebedf2f84` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.9 KB | `051f2d83b54b` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.3 KB | `ab99f1941fd9` |
| `studio/media/hero/stills/swap-legs-400.webp` | 6.0 KB | `7a3e1ca10876` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.9 KB | `db6f106a2cf8` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.6 KB | `4fa45fdbb6ff` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 14.5 KB | `ca2609c2900c` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.9 KB | `b24702982271` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.2 KB | `c5118177833e` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `e5aab051b095` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.7 KB | `9ff8d44f8066` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.6 KB | `f38c6b3f0430` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.9 KB | `cb944b3b5d05` |
| `studio/media/looks/bermudas/back-800.webp` | 14.7 KB | `f609d929486a` |
| `studio/media/looks/bermudas/detail-400.webp` | 5.0 KB | `091d5106f6eb` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.8 KB | `312512252d61` |
| `studio/media/looks/bermudas/front-400.webp` | 6.3 KB | `5037cb4865b5` |
| `studio/media/looks/bermudas/front-800.webp` | 15.8 KB | `48bb3b83fd9f` |
| `studio/media/looks/bermudas/side-400.webp` | 6.5 KB | `805b41e7909b` |
| `studio/media/looks/bermudas/side-800.webp` | 15.6 KB | `db366763f62b` |
| `studio/media/looks/evening/back-400.webp` | 5.8 KB | `e82e03d3c3fa` |
| `studio/media/looks/evening/back-800.webp` | 14.0 KB | `9462a1a9851d` |
| `studio/media/looks/evening/detail-400.webp` | 3.6 KB | `cf18cd564c05` |
| `studio/media/looks/evening/detail-800.webp` | 9.5 KB | `7426a87eac59` |
| `studio/media/looks/evening/front-400.webp` | 6.1 KB | `89c57dcfa3db` |
| `studio/media/looks/evening/front-800.webp` | 14.4 KB | `e500cf9fc37d` |
| `studio/media/looks/evening/side-400.webp` | 6.2 KB | `47a3d3ee8f6c` |
| `studio/media/looks/evening/side-800.webp` | 14.6 KB | `c2ce7e736de7` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.6 KB | `e81c1fb1229d` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.9 KB | `2a6458da3178` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `b4bc8327806b` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.6 KB | `b1b56bd61fc7` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.3 KB | `00eea6d60862` |
| `studio/media/looks/jumpsuit/front-800.webp` | 15.4 KB | `38b7ef5d8848` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.2 KB | `1bee864a77ee` |
| `studio/media/looks/jumpsuit/side-800.webp` | 15.3 KB | `ac782fd935a3` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.3 KB | `e39ea30cfcf5` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.7 KB | `37ae46e0cb5a` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.5 KB | `f3a1c2e54820` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `fcac33d227be` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.7 KB | `2723af65208b` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.9 KB | `f1ece677fda9` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.7 KB | `c96198a6ddf9` |
| `studio/media/looks/midi-dress/side-800.webp` | 16.0 KB | `ca64e61aaf47` |
| `studio/media/looks/tee-mini/back-400.webp` | 6.0 KB | `5eaf0dba531f` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.6 KB | `b63d008815db` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `c60202b07971` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.0 KB | `96b31465395c` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.3 KB | `f03289b98364` |
| `studio/media/looks/tee-mini/front-800.webp` | 15.1 KB | `7e2872183e0b` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.4 KB | `cfe74139cfbf` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.3 KB | `e2d7ff3ac499` |
| `studio/media/looks/trousers/back-400.webp` | 5.8 KB | `e2e70352abbf` |
| `studio/media/looks/trousers/back-800.webp` | 14.4 KB | `bc0603ef332d` |
| `studio/media/looks/trousers/detail-400.webp` | 5.0 KB | `f907dd0e1e0f` |
| `studio/media/looks/trousers/detail-800.webp` | 12.6 KB | `afb337a089cd` |
| `studio/media/looks/trousers/front-400.webp` | 6.0 KB | `19071b4b77b7` |
| `studio/media/looks/trousers/front-800.webp` | 14.7 KB | `b2bb9779ec5f` |
| `studio/media/looks/trousers/side-400.webp` | 6.0 KB | `3444e0f8c67c` |
| `studio/media/looks/trousers/side-800.webp` | 14.7 KB | `48fe40840f02` |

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
