# Hero build: changes and deleted tests

Tests are deleted only with the feature they checked (BUILD-CAPSULE §2). Each wave close appends
the list from the package handoff notes here.

## Capsule C1: Method A in, Lode out (4 Dec 2026)

The capsule (12 pieces, 47 garments, method A "tailor-hang" stage) replaces Lode. The Lode wrap,
its wrap zip, the clasp, the baked Blender drapes and the Lode sample are gone, so the tests that
checked only them are deleted. Their still-valid checks moved into the new tests named below.

| Package | Deleted test file | Tests | Reason |
|---|---|---|---|
| C1A | `studio/tests/hero-mesh.test.mjs` | 7 | Lode bodice, the mini base's split-ring wrap zip, the procedural wrap and `registerBuilder` swapping the wrap: the Lode meshes are deleted (`hero.js`). Capsule geometry is covered by `capsule.test.mjs`, `stage-api`, `preview3d`. |
| C1A | `studio/tests/hero-spec.test.mjs` | 9 | The Lode `make_design` spec, wrap cone, gather sides and wrap refusals: the wrap kind is gone from the vocabulary. |
| C1A | `studio/tests/prepared-drape.test.mjs` | 14 | The prepared Blender wrap drapes, the clasp GLB and their `_headers` cache rules: `prepared-drapes.js`, the GLBs and `drapes.json` are deleted (no Blender on the site). |
| C1B | `studio/tests/standard-wrap.test.mjs` | 5 | `JOINS['wrap-zip']`, `WRAP_ZIP_FORMULA` and the sided `canJoin` branch are removed from the four `standard.js` copies. The md5, "0.2", lip, waist-lap and `canJoin` checks moved into the new `standard-capsule.test.mjs` (7 tests). |
| C1C | `scripts/tests/drape-hash.test.mjs` | 2 | Re-export hashes of the Lode drapes: the drape outputs and their manifest are deleted. |
| C1C | `scripts/tests/drape-manifest.test.mjs` | 4 | The Lode drape manifest, shipped GLBs and QA gates: deleted with the outputs. The offline library is checked by the new `scripts/tests/drape-library.test.mjs` (7 tests). |

Deleted: 41 tests in 6 files. Added: `capsule.test.mjs`, `standard-capsule.test.mjs`,
`drape-library.test.mjs`; the assembly, assemble-actions, sample-walkthrough, pieces-panel and
creator-browser tests were rewritten on capsule fixtures with more assertions than before.

Behaviour changes:
- Fit Standard: three joins only (skirt length at 36 cm below the waist, trouser leg, sleeve); the
  wrap zip, the wrap-extension kind and the skirt base's optional join are gone (all four copies).
- The 3D skirt join reads the Standard (`JOINS['skirt-length'].distanceBelowWaistCm`).
- Swapping a top for one without a sleeve zip (crew top to waistcoat) takes the sleeves off to
  Can attach and says so; a restored or opened look keeps every shelf piece (up to 16).
- `scripts/drape/` became the offline-only `scripts/drape-library/` (never loaded by a site).
