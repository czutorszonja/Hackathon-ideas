# Drape library (offline only)

Tools for draping and rendering SZUGAR capsule pieces with Blender, **on a workstation, by hand**.
They are a reference and QA bench, not part of any site.

- **Never loaded by a site.** Nothing under `studio/`, `designers/` or `fabric-shop/` imports, fetches
  or links anything in this folder, and no GLB, OBJ or image it writes is committed for a site to load.
  `scripts/tests/drape-library.test.mjs` fails if that changes.
- **Why it is offline.** The founder chose the browser method ("method A", the tailor-hang in
  `studio/js/tailor-hang.js`) for the sites on 4 Dec 2026: no Blender on the site and no paid
  server. The Blender cloth bake ("method B") stays here so a piece can still be checked against a
  real cloth simulation, or baked for a comparison sheet.
- **Source of truth.** Every script reads the Studio's own code (`studio/js/capsule.js` for the twelve
  pieces, the drafters for the patterns, `garment-mesh.js` and `mannequin.js` for the stage's meshes).
  Nothing here copies a Studio number.

## What is here

| File | What it does |
|---|---|
| `export-body.mjs` | Exports the display figure (`mannequin.obj`) and one named capsule piece as the stage draws it (`<uid>.obj`), the pieces it is worn with (`worn-<uid>.obj`), its pattern (`pattern.json`) and `info.json` (body, profile, faces with swatch hex, hashes). Node only. |
| `render_qa.py` | Blender Cycles QA renders of an export: matte (neutral grey, soft-side light), contact (red where the piece touches the body, amber close, grey free) and finished (matte wool crepe in the face colour, clay figure). `--drape` renders a baked mesh in place of the Studio's piece, at the same camera. |
| `sheet.py` | Composes transparent renders onto the Studio's stage field as one labelled JPEG row (Pillow). |
| `render-qa.sh` | The three steps above for one piece: `bash scripts/drape-library/render-qa.sh n-midi <work dir> [baked.glb]`. |
| `quantize.mjs` | Packs baked GLBs small (weld, `KHR_mesh_quantization`, content-hashed names) for comparisons. |
| `package.json`, `package-lock.json` | The glTF tools `quantize.mjs` needs, installed **outside the repo**: `npm ci --prefix <tools>`, then `NODE_PATH=<tools>/node_modules`. |
| `capsule-sim/` | Method B: sew a capsule garment from its 2D pattern and drape it with Blender cloth (below). |

### `capsule-sim/` (method B, the Blender cloth bake)

| File | What it does |
|---|---|
| `export-scene.cjs` | From a running Studio (Playwright): the posed mannequin, the stage's garment meshes and the 2D drafts of three test outfits (`O1` crew top + long sleeves + shorts + slim ankle legs, `O2` waistcoat + mini + knee length, `O3` Tee + mini, plus extra sleeve drafts), one JSON each. |
| `probe-scene.cjs` | Lists what the stage draws for one look (mesh names, parents, vertex counts). |
| `garment.py` | 2D pattern panels to a sewn, pre-shaped cloth mesh (pure numpy, used inside Blender). |
| `lowers.py`, `sleeves.py` | The lower pieces (trousers, skirt, mini) and the detachable sleeves as sewn garments from their drafts. |
| `sim.py` | Sews one garment and drapes it on the mannequin (headless Blender cloth); writes `<out>/<name>.npz`. |
| `render.py` | Cycles renders of an outfit from a scene JSON (format in its header). |
| `glb.py` | One baked garment (`.npz`) to a GLB. |
| `preview.py`, `plot_pieces.py`, `meshslice.py` | Quick previews: flat-shaded orthographic views, the pattern pieces, cross-sections. |
| `compose.py` | A contact sheet of the renders. |

## How to run

Needs Node 20+, Python 3 with Pillow and numpy, and a Python that can `import bpy` (the `bpy` wheel
in a virtual environment, or Blender's own Python). Work in a folder **outside** the repository.

```sh
# one piece, the Studio's own mesh: export, render and compose the QA sheets
PY=<python with bpy> bash scripts/drape-library/render-qa.sh n-midi /tmp/qa/n-midi

# method B: export the test outfits from a Studio served on <port> (python3 -m http.server from the repo root)
node scripts/drape-library/capsule-sim/export-scene.cjs --url http://127.0.0.1:<port>/studio/ --out /tmp/sim/export
cd /tmp/sim
<python with bpy> <repo>/scripts/drape-library/capsule-sim/sim.py --export export/O1.json --garment trousers --out cache --frames 90
#   --garment trousers | skirt | mini | sleeve-long | sleeve-elbow | sleeve-bell34
<python with bpy> <repo>/scripts/drape-library/capsule-sim/glb.py cache/trousers.npz trousers.glb
# compare the bake with the Studio's piece at the same camera
PY=<python with bpy> bash <repo>/scripts/drape-library/render-qa.sh n-trouser /tmp/qa/n-trouser /tmp/sim/trousers.glb
```

Caches, renders, logs and exports stay in the work folder; none of them is committed.
