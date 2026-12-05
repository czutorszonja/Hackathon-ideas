# Images: where every committed image comes from

Written by `node scripts/evidence/images-index.mjs` (C5B, CEA); `--check` fails when this file is out of date,
an image has no source below, an evidence image is over 150 KB, or an image matches one of the founder's
reference images. Every image here is the project's own: a render of our 3D stage, a screenshot of our
sites, a contact sheet of those, or a brand file. None is a founder reference photo, none shows one, and
none carries personal details. The reference hashes live only in git-ignored scratch
(`scratch/hero/ref-hashes.txt`) and are checked at every wave close.

**609 images**, 27502.3 KB in all.

## Sources

| Images | Count | Size | Generator or source | How | Made in |
|---|---|---|---|---|---|
| `studio/brand/` | 7 | 732.8 KB | The founder's SZUGAR logo, web versions (wordmark, mark, gold and print marks) | Exported once from the founder's logo file (not in the repository); sha256 in `docs/hero/brand-hashes.txt`, checked at every wave close; never regenerated | `117e15f`, `2af3cb1` (29 Nov 2026) |
| `designers/_template/brand/` | 2 | 67.4 KB | The same mark, copied into the partner template | Copied from `studio/brand/` (hash in `docs/hero/brand-hashes.txt`) | `2af3cb1`, `8b2c80f` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 4 | 134.7 KB | The mark in the partner shops | Written by `node designers/sync.mjs` from `designers/_template/brand/` | sync output |
| `studio/brand/` | 3 | 48.7 KB | Studio favicon, touch icon and the puzzle-piece glyph | Drawn for the site (SVG) and exported from the mark | `2af3cb1`, `13befb8` |
| `designers/kavics/brand/`, `designers/pipacs/brand/` | 2 | 39.4 KB | Partner shop favicons | Drawn for the shops; copied by `designers/sync.mjs` with the site data | `2af3cb1`, `8b2c80f` |
| `fabric-shop/` | 1 | 0.4 KB | The Remnant Room favicon (a spool) | Drawn as SVG | C4B (`bc92af6`) |
| `designers/kavics/brand/pieces/`, `designers/pipacs/brand/pieces/` | 24 | 206.9 KB | `scripts/render-pieces.cjs` | `node scripts/render-pieces.cjs` (the Studio stage on the clay figure; shot list frozen) | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/flat/` | 24 | 92.2 KB | `scripts/render-hero-stills.cjs` (flat lay of the 12 pieces) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/grid/` | 94 | 352.7 KB | `scripts/render-hero-stills.cjs` (the 47-garment grid) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/hero/stills/` | 90 | 1300.5 KB | `scripts/render-hero-stills.cjs` (hero loop and How it works) | `node scripts/render-hero-stills.cjs` | Capsule CF (re-rendered after the judges' fixes) |
| `studio/media/looks/` (6 folders) | 48 | 467.1 KB | `scripts/render-stills.cjs` (the six capsule looks) | `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs` | Capsule CF (re-rendered after the judges' fixes) |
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
| `designers/kavics/brand/pieces/kav-knee-legs-400.webp` | 5.1 KB | `20f483362cfd` |
| `designers/kavics/brand/pieces/kav-knee-legs-800.webp` | 11.8 KB | `429ed249d2b8` |
| `designers/kavics/brand/pieces/kav-knee-length-400.webp` | 5.0 KB | `dfe520c5017b` |
| `designers/kavics/brand/pieces/kav-knee-length-800.webp` | 11.5 KB | `b87c1bdb0a8a` |
| `designers/kavics/brand/pieces/kav-midi-length-400.webp` | 5.2 KB | `7aae17bf3d08` |
| `designers/kavics/brand/pieces/kav-midi-length-800.webp` | 11.8 KB | `0a642077e370` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-400.webp` | 5.2 KB | `4695fbcc53c2` |
| `designers/kavics/brand/pieces/kav-midi-length-camel-800.webp` | 11.8 KB | `ccfd18111683` |
| `designers/kavics/brand/pieces/kav-slim-legs-400.webp` | 5.2 KB | `74f45b7b5684` |
| `designers/kavics/brand/pieces/kav-slim-legs-800.webp` | 11.8 KB | `893ba271c6bb` |
| `designers/kavics/brand/pieces/kav-wide-legs-400.webp` | 4.9 KB | `9681040f64ef` |
| `designers/kavics/brand/pieces/kav-wide-legs-800.webp` | 11.2 KB | `54463cfef712` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-400.webp` | 4.9 KB | `109d17b8ccde` |
| `designers/kavics/brand/pieces/kav-wide-legs-camel-800.webp` | 11.3 KB | `42aebf6e5698` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-400.webp` | 5.6 KB | `cdb3a08de30f` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-800.webp` | 12.3 KB | `b3c95df734aa` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-400.webp` | 5.9 KB | `854166b3eb89` |
| `designers/pipacs/brand/pieces/pip-bell-sleeves-camel-800.webp` | 13.0 KB | `b5d31becc81b` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-400.webp` | 5.6 KB | `03f219dbb9db` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-800.webp` | 12.1 KB | `4e53bc645762` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-400.webp` | 5.8 KB | `032b8285eb67` |
| `designers/pipacs/brand/pieces/pip-elbow-sleeves-camel-800.webp` | 12.6 KB | `c2d6ada69316` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-400.webp` | 5.4 KB | `cec71ee8f31f` |
| `designers/pipacs/brand/pieces/pip-long-sleeves-800.webp` | 11.9 KB | `ceaf50f353a5` |

### Home stills: scripts/render-hero-stills.cjs (flat lay of the 12 pieces)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/flat/n-bell-240.webp` | 4.0 KB | `d5bc843a2230` |
| `studio/media/hero/stills/flat/n-bell-480.webp` | 8.5 KB | `33a4c885b4e7` |
| `studio/media/hero/stills/flat/n-bermuda-240.webp` | 1.3 KB | `f66f0da54c25` |
| `studio/media/hero/stills/flat/n-bermuda-480.webp` | 2.5 KB | `2b10e3d549e5` |
| `studio/media/hero/stills/flat/n-elbow-240.webp` | 2.8 KB | `bca010bc2c62` |
| `studio/media/hero/stills/flat/n-elbow-480.webp` | 5.9 KB | `8bae1bb58b4c` |
| `studio/media/hero/stills/flat/n-knee-240.webp` | 1.0 KB | `95b4fe99a596` |
| `studio/media/hero/stills/flat/n-knee-480.webp` | 2.0 KB | `895520254518` |
| `studio/media/hero/stills/flat/n-midi-240.webp` | 2.0 KB | `c496dcbd0b9c` |
| `studio/media/hero/stills/flat/n-midi-480.webp` | 4.1 KB | `f4bd304eb2cf` |
| `studio/media/hero/stills/flat/n-mini-240.webp` | 1.9 KB | `20837ba2b847` |
| `studio/media/hero/stills/flat/n-mini-480.webp` | 4.0 KB | `bcd79dcdb182` |
| `studio/media/hero/stills/flat/n-shorts-240.webp` | 1.9 KB | `17338fe6ac11` |
| `studio/media/hero/stills/flat/n-shorts-480.webp` | 3.9 KB | `6b0558b00680` |
| `studio/media/hero/stills/flat/n-sleeves-240.webp` | 4.3 KB | `3411473b2b59` |
| `studio/media/hero/stills/flat/n-sleeves-480.webp` | 9.5 KB | `b8adc36e7381` |
| `studio/media/hero/stills/flat/n-tee-240.webp` | 2.8 KB | `3d0f1f5a89c2` |
| `studio/media/hero/stills/flat/n-tee-480.webp` | 5.8 KB | `295851aa2a65` |
| `studio/media/hero/stills/flat/n-trouser-240.webp` | 3.2 KB | `119ccfc1d8cf` |
| `studio/media/hero/stills/flat/n-trouser-480.webp` | 6.0 KB | `80526c794fa4` |
| `studio/media/hero/stills/flat/n-waistcoat-240.webp` | 2.9 KB | `c90997d377ad` |
| `studio/media/hero/stills/flat/n-waistcoat-480.webp` | 5.8 KB | `2b21ccf1f24c` |
| `studio/media/hero/stills/flat/n-wide-240.webp` | 2.1 KB | `71150d75b8b4` |
| `studio/media/hero/stills/flat/n-wide-480.webp` | 4.1 KB | `f045b12bb8be` |

### Home stills: scripts/render-hero-stills.cjs (the 47-garment grid)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/grid/0-0-160.webp` | 2.4 KB | `02383d464b04` |
| `studio/media/hero/stills/grid/0-0-320.webp` | 5.2 KB | `bb8a702511b0` |
| `studio/media/hero/stills/grid/0-1-160.webp` | 2.3 KB | `dfbd4e5fe913` |
| `studio/media/hero/stills/grid/0-1-320.webp` | 5.0 KB | `1d0b6e56198a` |
| `studio/media/hero/stills/grid/0-2-160.webp` | 2.3 KB | `3f8f48adf3b3` |
| `studio/media/hero/stills/grid/0-2-320.webp` | 5.0 KB | `9dabe281caa9` |
| `studio/media/hero/stills/grid/0-3-160.webp` | 2.3 KB | `d36cc99e99a9` |
| `studio/media/hero/stills/grid/0-3-320.webp` | 5.1 KB | `83b54b366f69` |
| `studio/media/hero/stills/grid/0-4-160.webp` | 2.3 KB | `65e58c1da379` |
| `studio/media/hero/stills/grid/0-4-320.webp` | 5.1 KB | `d90d6d11cc41` |
| `studio/media/hero/stills/grid/0-5-160.webp` | 2.3 KB | `425f7fefc842` |
| `studio/media/hero/stills/grid/0-5-320.webp` | 5.1 KB | `59d40167f4c9` |
| `studio/media/hero/stills/grid/0-6-160.webp` | 2.2 KB | `8c8f82d94ab4` |
| `studio/media/hero/stills/grid/0-6-320.webp` | 4.9 KB | `b475370ae405` |
| `studio/media/hero/stills/grid/0-x-160.webp` | 2.3 KB | `3307319a7eba` |
| `studio/media/hero/stills/grid/0-x-320.webp` | 5.0 KB | `b0ad0d829914` |
| `studio/media/hero/stills/grid/1-0-160.webp` | 2.6 KB | `ca000ac8f930` |
| `studio/media/hero/stills/grid/1-0-320.webp` | 5.5 KB | `b0cc1e364ccd` |
| `studio/media/hero/stills/grid/1-1-160.webp` | 2.5 KB | `33521311cb8a` |
| `studio/media/hero/stills/grid/1-1-320.webp` | 5.3 KB | `184e9459315c` |
| `studio/media/hero/stills/grid/1-2-160.webp` | 2.5 KB | `92db1149c4e6` |
| `studio/media/hero/stills/grid/1-2-320.webp` | 5.3 KB | `9affa3972423` |
| `studio/media/hero/stills/grid/1-3-160.webp` | 2.6 KB | `3506b2eb65bd` |
| `studio/media/hero/stills/grid/1-3-320.webp` | 5.4 KB | `027be13443b4` |
| `studio/media/hero/stills/grid/1-4-160.webp` | 2.6 KB | `72ddb484a6b0` |
| `studio/media/hero/stills/grid/1-4-320.webp` | 5.3 KB | `6a0098291bbd` |
| `studio/media/hero/stills/grid/1-5-160.webp` | 2.5 KB | `2784715ebca9` |
| `studio/media/hero/stills/grid/1-5-320.webp` | 5.4 KB | `f12fc64e192d` |
| `studio/media/hero/stills/grid/1-6-160.webp` | 2.4 KB | `0503d213e714` |
| `studio/media/hero/stills/grid/1-6-320.webp` | 5.0 KB | `c7156f502866` |
| `studio/media/hero/stills/grid/1-x-160.webp` | 2.1 KB | `ed72276468d2` |
| `studio/media/hero/stills/grid/1-x-320.webp` | 4.8 KB | `e7b76ec7a8cc` |
| `studio/media/hero/stills/grid/2-0-160.webp` | 2.4 KB | `2faac3aac5db` |
| `studio/media/hero/stills/grid/2-0-320.webp` | 5.4 KB | `de95bd5af714` |
| `studio/media/hero/stills/grid/2-1-160.webp` | 2.3 KB | `f0a1a6c65f70` |
| `studio/media/hero/stills/grid/2-1-320.webp` | 5.1 KB | `60296d9aa5e4` |
| `studio/media/hero/stills/grid/2-2-160.webp` | 2.3 KB | `32c4ceb6c50f` |
| `studio/media/hero/stills/grid/2-2-320.webp` | 5.2 KB | `eab427ab078e` |
| `studio/media/hero/stills/grid/2-3-160.webp` | 2.4 KB | `9519faaf27f3` |
| `studio/media/hero/stills/grid/2-3-320.webp` | 5.3 KB | `59b584fc8145` |
| `studio/media/hero/stills/grid/2-4-160.webp` | 2.4 KB | `ec9913a2dd8e` |
| `studio/media/hero/stills/grid/2-4-320.webp` | 5.2 KB | `b52d862fdd81` |
| `studio/media/hero/stills/grid/2-5-160.webp` | 2.4 KB | `cdd1c65714b0` |
| `studio/media/hero/stills/grid/2-5-320.webp` | 5.3 KB | `bfab8b0b7f5e` |
| `studio/media/hero/stills/grid/2-6-160.webp` | 2.3 KB | `466b45aef5c0` |
| `studio/media/hero/stills/grid/2-6-320.webp` | 5.0 KB | `db1910d80b79` |
| `studio/media/hero/stills/grid/2-x-160.webp` | 2.2 KB | `0ac20e78af6b` |
| `studio/media/hero/stills/grid/2-x-320.webp` | 4.9 KB | `0ac5682ad7b4` |
| `studio/media/hero/stills/grid/3-0-160.webp` | 2.5 KB | `ca649390bd3f` |
| `studio/media/hero/stills/grid/3-0-320.webp` | 5.5 KB | `8d8dbcdf3feb` |
| `studio/media/hero/stills/grid/3-1-160.webp` | 2.5 KB | `8361d0a63742` |
| `studio/media/hero/stills/grid/3-1-320.webp` | 5.3 KB | `a4229776f4c8` |
| `studio/media/hero/stills/grid/3-2-160.webp` | 2.4 KB | `3e1b26fc92b8` |
| `studio/media/hero/stills/grid/3-2-320.webp` | 5.3 KB | `0492ee348991` |
| `studio/media/hero/stills/grid/3-3-160.webp` | 2.4 KB | `01db627e46b4` |
| `studio/media/hero/stills/grid/3-3-320.webp` | 5.4 KB | `378bc649c074` |
| `studio/media/hero/stills/grid/3-4-160.webp` | 2.5 KB | `9952802d4bc2` |
| `studio/media/hero/stills/grid/3-4-320.webp` | 5.4 KB | `ad332fd82f2b` |
| `studio/media/hero/stills/grid/3-5-160.webp` | 2.6 KB | `3cc9eb9e580a` |
| `studio/media/hero/stills/grid/3-5-320.webp` | 5.4 KB | `8b10fcfb7275` |
| `studio/media/hero/stills/grid/3-6-160.webp` | 2.4 KB | `dbb84e11d5ce` |
| `studio/media/hero/stills/grid/3-6-320.webp` | 5.2 KB | `fc7ce6e28de5` |
| `studio/media/hero/stills/grid/3-x-160.webp` | 2.2 KB | `601d4c1daf15` |
| `studio/media/hero/stills/grid/3-x-320.webp` | 4.9 KB | `ea9b3c9a9604` |
| `studio/media/hero/stills/grid/4-0-160.webp` | 2.4 KB | `624753e2d94a` |
| `studio/media/hero/stills/grid/4-0-320.webp` | 5.3 KB | `9dcd7a9912c3` |
| `studio/media/hero/stills/grid/4-1-160.webp` | 2.3 KB | `fc6dc42ba1ff` |
| `studio/media/hero/stills/grid/4-1-320.webp` | 5.1 KB | `1478e6bcd445` |
| `studio/media/hero/stills/grid/4-2-160.webp` | 2.3 KB | `bec138775838` |
| `studio/media/hero/stills/grid/4-2-320.webp` | 5.2 KB | `adcc6df4c68e` |
| `studio/media/hero/stills/grid/4-3-160.webp` | 2.3 KB | `766055cb065f` |
| `studio/media/hero/stills/grid/4-3-320.webp` | 5.2 KB | `08c577f49f30` |
| `studio/media/hero/stills/grid/4-4-160.webp` | 2.3 KB | `fab24dc7812d` |
| `studio/media/hero/stills/grid/4-4-320.webp` | 5.3 KB | `3f44463312ab` |
| `studio/media/hero/stills/grid/4-5-160.webp` | 2.3 KB | `b97da2c67dd8` |
| `studio/media/hero/stills/grid/4-5-320.webp` | 5.3 KB | `412d9221855c` |
| `studio/media/hero/stills/grid/4-6-160.webp` | 2.2 KB | `fb4eb5b8516c` |
| `studio/media/hero/stills/grid/4-6-320.webp` | 5.1 KB | `51d72cfc8872` |
| `studio/media/hero/stills/grid/4-x-160.webp` | 2.3 KB | `95c394293a6e` |
| `studio/media/hero/stills/grid/4-x-320.webp` | 5.2 KB | `e6dc2861dc14` |
| `studio/media/hero/stills/grid/x-0-160.webp` | 2.3 KB | `37965aea3ccc` |
| `studio/media/hero/stills/grid/x-0-320.webp` | 5.0 KB | `f7c4e356a79d` |
| `studio/media/hero/stills/grid/x-1-160.webp` | 2.2 KB | `3640a6be1f89` |
| `studio/media/hero/stills/grid/x-1-320.webp` | 5.0 KB | `b30cf6fb111c` |
| `studio/media/hero/stills/grid/x-2-160.webp` | 2.2 KB | `bbecfa79164f` |
| `studio/media/hero/stills/grid/x-2-320.webp` | 4.9 KB | `014cb7006610` |
| `studio/media/hero/stills/grid/x-3-160.webp` | 2.2 KB | `ec727fd03800` |
| `studio/media/hero/stills/grid/x-3-320.webp` | 5.0 KB | `15cdaf24f1ec` |
| `studio/media/hero/stills/grid/x-4-160.webp` | 2.2 KB | `33423c170e73` |
| `studio/media/hero/stills/grid/x-4-320.webp` | 4.9 KB | `42d038cc1697` |
| `studio/media/hero/stills/grid/x-5-160.webp` | 2.3 KB | `899387f9c8ee` |
| `studio/media/hero/stills/grid/x-5-320.webp` | 5.0 KB | `3c5bc38f1b67` |
| `studio/media/hero/stills/grid/x-6-160.webp` | 2.1 KB | `c15370799ecb` |
| `studio/media/hero/stills/grid/x-6-320.webp` | 4.7 KB | `41aebd73cbe5` |

### Home stills: scripts/render-hero-stills.cjs (hero loop and How it works)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/hero/stills/apart-1200.avif` | 13.8 KB | `830995690d94` |
| `studio/media/hero/stills/apart-1200.webp` | 24.2 KB | `174940fb73c1` |
| `studio/media/hero/stills/apart-400.avif` | 3.9 KB | `a5e3ea85ee68` |
| `studio/media/hero/stills/apart-400.webp` | 5.6 KB | `cc9f83b50a3d` |
| `studio/media/hero/stills/apart-780.avif` | 8.1 KB | `9d519c0466be` |
| `studio/media/hero/stills/apart-780.webp` | 13.1 KB | `60a9598a8253` |
| `studio/media/hero/stills/evening-1200.avif` | 13.2 KB | `3d3651775602` |
| `studio/media/hero/stills/evening-1200.webp` | 22.4 KB | `d670c119027d` |
| `studio/media/hero/stills/evening-400.avif` | 3.9 KB | `736f62912f31` |
| `studio/media/hero/stills/evening-400.webp` | 5.6 KB | `833439fd4df4` |
| `studio/media/hero/stills/evening-780.avif` | 8.1 KB | `415b26178732` |
| `studio/media/hero/stills/evening-780.webp` | 12.8 KB | `e1e00e3d62ac` |
| `studio/media/hero/stills/how-lacing-1200.avif` | 34.2 KB | `932aaf54fa83` |
| `studio/media/hero/stills/how-lacing-1200.webp` | 67.5 KB | `6f43da98af72` |
| `studio/media/hero/stills/how-lacing-400.avif` | 4.7 KB | `0e391f003e7e` |
| `studio/media/hero/stills/how-lacing-400.webp` | 6.3 KB | `64c149bd1fd0` |
| `studio/media/hero/stills/how-lacing-780.avif` | 12.9 KB | `a234b72a1277` |
| `studio/media/hero/stills/how-lacing-780.webp` | 23.6 KB | `52af227c4a23` |
| `studio/media/hero/stills/how-new-shape-1200.avif` | 14.1 KB | `35441d746d8b` |
| `studio/media/hero/stills/how-new-shape-1200.webp` | 23.7 KB | `59b6b661c29c` |
| `studio/media/hero/stills/how-new-shape-400.avif` | 4.0 KB | `34ba93dacbcb` |
| `studio/media/hero/stills/how-new-shape-400.webp` | 5.8 KB | `540ef8e7802f` |
| `studio/media/hero/stills/how-new-shape-780.avif` | 8.4 KB | `8a28e2fed9f0` |
| `studio/media/hero/stills/how-new-shape-780.webp` | 13.5 KB | `e65a2a024019` |
| `studio/media/hero/stills/how-reverse-1200.avif` | 20.2 KB | `45f56c6d504b` |
| `studio/media/hero/stills/how-reverse-1200.webp` | 32.1 KB | `0cd78ece4f1e` |
| `studio/media/hero/stills/how-reverse-400.avif` | 6.1 KB | `91f79bdae2c1` |
| `studio/media/hero/stills/how-reverse-400.webp` | 8.4 KB | `46ac74dff4c9` |
| `studio/media/hero/stills/how-reverse-780.avif` | 12.4 KB | `47af7a299b78` |
| `studio/media/hero/stills/how-reverse-780.webp` | 18.5 KB | `e728b1bf6129` |
| `studio/media/hero/stills/how-snap-1200.avif` | 20.8 KB | `47270e1aba3b` |
| `studio/media/hero/stills/how-snap-1200.webp` | 32.9 KB | `ac17af63bef5` |
| `studio/media/hero/stills/how-snap-400.avif` | 6.4 KB | `936fc48515e8` |
| `studio/media/hero/stills/how-snap-400.webp` | 9.0 KB | `4b376f5ea9a3` |
| `studio/media/hero/stills/how-snap-780.avif` | 12.7 KB | `8249b8816ecc` |
| `studio/media/hero/stills/how-snap-780.webp` | 19.2 KB | `f44291a6c59b` |
| `studio/media/hero/stills/how-tabs-1200.avif` | 39.2 KB | `57ed30903c95` |
| `studio/media/hero/stills/how-tabs-1200.webp` | 91.9 KB | `7f5e4ec63e00` |
| `studio/media/hero/stills/how-tabs-400.avif` | 2.6 KB | `1ada9ac4fe27` |
| `studio/media/hero/stills/how-tabs-400.webp` | 3.7 KB | `18147ada39e9` |
| `studio/media/hero/stills/how-tabs-780.avif` | 12.8 KB | `9a5574b6de53` |
| `studio/media/hero/stills/how-tabs-780.webp` | 32.4 KB | `95a02f2e00d2` |
| `studio/media/hero/stills/how-zip-on-1200.avif` | 17.2 KB | `2d9df6c398d9` |
| `studio/media/hero/stills/how-zip-on-1200.webp` | 26.1 KB | `4a83419d6c62` |
| `studio/media/hero/stills/how-zip-on-400.avif` | 4.4 KB | `8c99845f2d09` |
| `studio/media/hero/stills/how-zip-on-400.webp` | 5.9 KB | `1a64125d8b33` |
| `studio/media/hero/stills/how-zip-on-780.avif` | 9.5 KB | `3cbfaafc2272` |
| `studio/media/hero/stills/how-zip-on-780.webp` | 13.7 KB | `0297cc162eea` |
| `studio/media/hero/stills/jumpsuit-1200.avif` | 14.3 KB | `99be2e4b3244` |
| `studio/media/hero/stills/jumpsuit-1200.webp` | 23.7 KB | `8a64430b69f7` |
| `studio/media/hero/stills/jumpsuit-400.avif` | 4.0 KB | `bf8a30830a0c` |
| `studio/media/hero/stills/jumpsuit-400.webp` | 5.7 KB | `dc4e60d97f0f` |
| `studio/media/hero/stills/jumpsuit-780.avif` | 8.5 KB | `12cadca7f0da` |
| `studio/media/hero/stills/jumpsuit-780.webp` | 13.4 KB | `e4e7d6335ace` |
| `studio/media/hero/stills/long-jumpsuit-1200.avif` | 14.7 KB | `da62c30b5b31` |
| `studio/media/hero/stills/long-jumpsuit-1200.webp` | 24.0 KB | `200681bd7275` |
| `studio/media/hero/stills/long-jumpsuit-400.avif` | 4.2 KB | `7c5c86d8ceca` |
| `studio/media/hero/stills/long-jumpsuit-400.webp` | 6.0 KB | `d8a3131a7a89` |
| `studio/media/hero/stills/long-jumpsuit-780.avif` | 9.0 KB | `a396e7c94906` |
| `studio/media/hero/stills/long-jumpsuit-780.webp` | 13.8 KB | `8eb9f11cbba8` |
| `studio/media/hero/stills/midi-dress-1200.avif` | 14.4 KB | `b164992cee27` |
| `studio/media/hero/stills/midi-dress-1200.webp` | 23.8 KB | `5ed2ff26e3fc` |
| `studio/media/hero/stills/midi-dress-400.avif` | 4.3 KB | `4a98d01beb4e` |
| `studio/media/hero/stills/midi-dress-400.webp` | 5.9 KB | `fd2449637184` |
| `studio/media/hero/stills/midi-dress-780.avif` | 8.8 KB | `646029ef0e53` |
| `studio/media/hero/stills/midi-dress-780.webp` | 13.6 KB | `1a7d23651ebd` |
| `studio/media/hero/stills/midi-on-1200.avif` | 14.3 KB | `93357e8f18f0` |
| `studio/media/hero/stills/midi-on-1200.webp` | 22.8 KB | `71e5203e7c34` |
| `studio/media/hero/stills/midi-on-400.avif` | 4.2 KB | `a73ef1b441de` |
| `studio/media/hero/stills/midi-on-400.webp` | 5.6 KB | `687b8f6a4fd1` |
| `studio/media/hero/stills/midi-on-780.avif` | 8.7 KB | `7db59fadc64d` |
| `studio/media/hero/stills/midi-on-780.webp` | 13.0 KB | `cc5aa4f52cf4` |
| `studio/media/hero/stills/sleeves-on-1200.avif` | 14.5 KB | `190516b38d7e` |
| `studio/media/hero/stills/sleeves-on-1200.webp` | 23.6 KB | `ca3daeb72508` |
| `studio/media/hero/stills/sleeves-on-400.avif` | 4.3 KB | `f067aa098800` |
| `studio/media/hero/stills/sleeves-on-400.webp` | 5.8 KB | `978c56ba9c99` |
| `studio/media/hero/stills/sleeves-on-780.avif` | 8.8 KB | `c863e0ab79b2` |
| `studio/media/hero/stills/sleeves-on-780.webp` | 13.4 KB | `55b18038770f` |
| `studio/media/hero/stills/swap-legs-1200.avif` | 14.5 KB | `73ba32b48413` |
| `studio/media/hero/stills/swap-legs-1200.webp` | 23.3 KB | `0af70ae27160` |
| `studio/media/hero/stills/swap-legs-400.avif` | 4.2 KB | `0d9f7c49e22c` |
| `studio/media/hero/stills/swap-legs-400.webp` | 5.8 KB | `42c65df4710c` |
| `studio/media/hero/stills/swap-legs-780.avif` | 8.7 KB | `7744ea4dbef0` |
| `studio/media/hero/stills/swap-legs-780.webp` | 13.3 KB | `49c2dd44e3f2` |
| `studio/media/hero/stills/tee-mini-1200.avif` | 13.8 KB | `2f96e1b6eb04` |
| `studio/media/hero/stills/tee-mini-1200.webp` | 23.2 KB | `93853c4ae04e` |
| `studio/media/hero/stills/tee-mini-400.avif` | 4.1 KB | `fa442ef0cfa7` |
| `studio/media/hero/stills/tee-mini-400.webp` | 5.8 KB | `0134c1d83520` |
| `studio/media/hero/stills/tee-mini-780.avif` | 8.4 KB | `3bb16a853620` |
| `studio/media/hero/stills/tee-mini-780.webp` | 13.3 KB | `766b546272e6` |

### Collection stills: scripts/render-stills.cjs (the six capsule looks)

| File | Size | sha256 (first 12) |
|---|---|---|
| `studio/media/looks/bermudas/back-400.webp` | 5.7 KB | `be83d61a6fdd` |
| `studio/media/looks/bermudas/back-800.webp` | 13.9 KB | `fa13aa6ad213` |
| `studio/media/looks/bermudas/detail-400.webp` | 4.9 KB | `78585b381aca` |
| `studio/media/looks/bermudas/detail-800.webp` | 12.6 KB | `9ceaf2642c16` |
| `studio/media/looks/bermudas/front-400.webp` | 6.2 KB | `2ad05234b4c9` |
| `studio/media/looks/bermudas/front-800.webp` | 14.8 KB | `df34df11f6b5` |
| `studio/media/looks/bermudas/side-400.webp` | 6.2 KB | `936ae807cc23` |
| `studio/media/looks/bermudas/side-800.webp` | 15.2 KB | `7844251183ec` |
| `studio/media/looks/evening/back-400.webp` | 5.7 KB | `8b94072f1c69` |
| `studio/media/looks/evening/back-800.webp` | 13.4 KB | `7f0ffcf5ea26` |
| `studio/media/looks/evening/detail-400.webp` | 3.7 KB | `6ed72df4703c` |
| `studio/media/looks/evening/detail-800.webp` | 9.8 KB | `0a27ab99205f` |
| `studio/media/looks/evening/front-400.webp` | 6.0 KB | `75284569c3d8` |
| `studio/media/looks/evening/front-800.webp` | 14.1 KB | `210c874f8a68` |
| `studio/media/looks/evening/side-400.webp` | 6.0 KB | `f2a25a838e7d` |
| `studio/media/looks/evening/side-800.webp` | 14.4 KB | `fd01d4c66e0d` |
| `studio/media/looks/jumpsuit/back-400.webp` | 5.4 KB | `219d6f5f58c5` |
| `studio/media/looks/jumpsuit/back-800.webp` | 13.2 KB | `c7f41f8978ca` |
| `studio/media/looks/jumpsuit/detail-400.webp` | 4.5 KB | `260464dcc321` |
| `studio/media/looks/jumpsuit/detail-800.webp` | 11.4 KB | `dcb2df31a9d7` |
| `studio/media/looks/jumpsuit/front-400.webp` | 6.1 KB | `3ce87a1ba8a8` |
| `studio/media/looks/jumpsuit/front-800.webp` | 14.8 KB | `4cfdf2f17ace` |
| `studio/media/looks/jumpsuit/side-400.webp` | 6.0 KB | `9d0481c801b1` |
| `studio/media/looks/jumpsuit/side-800.webp` | 14.8 KB | `52a6c0c363a7` |
| `studio/media/looks/midi-dress/back-400.webp` | 6.0 KB | `cf363dd51eda` |
| `studio/media/looks/midi-dress/back-800.webp` | 14.1 KB | `00e6d0750983` |
| `studio/media/looks/midi-dress/detail-400.webp` | 6.4 KB | `b35dca647c35` |
| `studio/media/looks/midi-dress/detail-800.webp` | 15.1 KB | `54ec5023ec19` |
| `studio/media/looks/midi-dress/front-400.webp` | 6.4 KB | `eedb5349a7d3` |
| `studio/media/looks/midi-dress/front-800.webp` | 15.1 KB | `5302f0e10c86` |
| `studio/media/looks/midi-dress/side-400.webp` | 6.5 KB | `8f6216aa406c` |
| `studio/media/looks/midi-dress/side-800.webp` | 15.6 KB | `6074d9b202e3` |
| `studio/media/looks/tee-mini/back-400.webp` | 5.9 KB | `15f2efc02d9f` |
| `studio/media/looks/tee-mini/back-800.webp` | 14.1 KB | `b3b2fba62cf8` |
| `studio/media/looks/tee-mini/detail-400.webp` | 3.3 KB | `063ca44c501c` |
| `studio/media/looks/tee-mini/detail-800.webp` | 9.1 KB | `939e782cab79` |
| `studio/media/looks/tee-mini/front-400.webp` | 6.2 KB | `3bcef48189b0` |
| `studio/media/looks/tee-mini/front-800.webp` | 14.7 KB | `0e73ea6c024e` |
| `studio/media/looks/tee-mini/side-400.webp` | 6.2 KB | `9f66a457988f` |
| `studio/media/looks/tee-mini/side-800.webp` | 15.2 KB | `dd2881082c80` |
| `studio/media/looks/trousers/back-400.webp` | 5.6 KB | `12be107c015e` |
| `studio/media/looks/trousers/back-800.webp` | 13.8 KB | `4e8772df446b` |
| `studio/media/looks/trousers/detail-400.webp` | 5.1 KB | `e5ae7092fbd0` |
| `studio/media/looks/trousers/detail-800.webp` | 12.9 KB | `4964517e4db8` |
| `studio/media/looks/trousers/front-400.webp` | 5.9 KB | `c09d9d335ca7` |
| `studio/media/looks/trousers/front-800.webp` | 14.4 KB | `e8d27a382642` |
| `studio/media/looks/trousers/side-400.webp` | 5.9 KB | `54c054efe079` |
| `studio/media/looks/trousers/side-800.webp` | 14.4 KB | `59f198203a4c` |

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
