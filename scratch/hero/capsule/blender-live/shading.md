# Why the Studio looks plasticky, and how to make it look Blender-made (shading only)

4 Dec 2026. Scope: surface, light and camera, **independent of geometry**. The shape side
(Blender-draped pieces, a live drape service) is in `integration.md` and `hosting.md` next to
this file; §2.6 of `integration.md` lists look parity in four bullets, and this document is the
full plan behind those bullets.

Read for this: `studio/js/preview3d.js` (renderer, lights, the two-faced cloth material),
`luxe-materials.js` (relief tiles), `luxe-studio.js` (softbox PMREM room, backdrop),
`chrome-prints.js` (finish table), `finishes.js`, `display-figure.js`, `mannequin.js`,
`prepared-drapes.js` (the GLB loader), `scripts/drape/render_qa.py` (the Blender rig), and the
proofs in `scratch/hero/capsule/proofs/` (p2, p4 and details.jpg most closely).

---

## 0. In plain words

The Studio already has more of the right parts than it shows. It uses physical materials with
sheen, a soft studio reflection room, filmic tone mapping and a soft floor shadow. It still
reads as plastic because **every surface is perfectly even**:

- The folds and seams have no shadow, so a skirt looks like a smooth sprayed shell.
- The fabric texture that does exist is too fine to show at full-figure size, so it averages away
  to nothing.
- Every edge is as thin as paper.
- The colour and shine are the same everywhere on the cloth.

Blender looks expensive for the same reasons in reverse. Light gets trapped in folds and under
hems (ambient occlusion). The cloth has small waves and creases, and the weave catches the light
at the edges of the figure (sheen). The lights are big and soft.

All of that can be brought into the browser. Three things matter most:

1. **Shadow in the folds and under the layers.** Blender bakes it into each piece. For pieces
   built live in the page, the code can work it out from how far the cloth stands off the body.
2. **Fabric maps at real size.** That means a normal map and a roughness map for wool crepe, plus
   a very soft "hand" wave over the whole cloth.
3. **One higher-quality still frame once the visitor stops dragging.** The 3D view already draws
   only when something changes. When the view comes to rest it can draw one frame with full
   screen-space shadowing, softer shadows and smoother edges. Phones get that too, because it
   costs nothing while the visitor is dragging.

Done together, a design the visitor makes in the page should look like the Blender render of
the same design. The silhouette is the exception: that comes from the drape work.

---

## 1. Diagnosis: why it reads as plastic (concrete, from the code and the proofs)

Ordered by how much each one contributes to the look in the proofs.

### 1.1 No occlusion anywhere on cloth or figure (the biggest cause)
- No `aoMap`, no SSAO/GTAO, and no baked or vertex AO anywhere in the code
  (`grep aoMap studio/js` returns nothing).
- The PMREM room (`luxe-studio.js softboxEnvironment`) lights every texel as if it stood in open
  space: the inside of an armhole, the gap between the legs under a skirt, the band under a top's
  hem lap, and the underside of the sleeves all get full ambient light. The only darkening comes
  from the one key light's shadow map and from the Lambert falloff, which gives the smooth,
  even gradients in p2 and p4.
- The cloth shader patch even does `iblIrradiance *= 0.7` for every non-metal
  (preview3d.js, `lights_fragment_maps` replace, about l.1140). That dims the whole garment
  uniformly when only the occluded parts should go darker. It is a crude global stand-in for AO
  and it flattens the form further.
- Seams and join lines are drawn as 14–20 % black `MeshBasicMaterial` tubes (`trimMats.seam`,
  `zipLine`). They read as pencil lines (details.jpg, P3 and P5), not as a seam valley.

### 1.2 The micro relief is below the pixel size, so it vanishes
- The fabric relief is a **bump map** (height + screen-space derivatives), not a normal map
  (`bumpMap: weaveTex`, `bumpScale 0.08`; crepe tile `crepeMicro` 256 px over **4 cm**, i.e. 64
  texels/cm).
- At the full-figure framing (`CAMERA_PRESETS.full`, about 200 cm of figure in a 700–1000 px tall
  canvas), the screen samples **~4–7 px per cm**. The tile is minified 10–16× and the mip chain
  averages it to flat grey. `dFdx/dFdy` of a flat height is zero, so the bump does nothing at the
  sizes people actually look at. Up close it turns into crawl and noise. This is why the earlier
  code had to halve it on dark plains ("lumpy noise").
- Nothing replaces the lost detail at distance. In real cloth, the micro-facets you cannot
  resolve **widen the highlight** (higher effective roughness) and give a slightly **mottled
  tone**. Here they simply disappear and leave a CG-perfect surface.

### 1.3 No middle-scale irregularity ("the hand" of the cloth)
- Real wool crepe on a body has soft undulations every 3–15 cm. They come from ease, the cloth's
  own memory, pressing and the weight of the cloth between seams. The procedural meshes are
  mathematically smooth rings (`gridNormals` over 128/64/48 columns), and the Laplacian
  `smoothNormals` makes them smoother still for satin and leather.
- Albedo is one flat tint per face (`tint1/tint2`, `map: whiteTex` for luxe fabrics). Real
  wool shows ±2–4 % tonal mottle and a faint direction to the grain.

### 1.4 Dark cloth loses its Fresnel and sheen, so it looks like rubber
- Crepe is `spec: 0.35` → `material.specularColor *= 0.35` → F0 ≈ 0.014. Wool fibre is
  about IOR 1.55, which gives F0 ≈ 0.046. At roughness 0.88 and with that low F0, **Ink crepe
  has almost no grazing-angle lift**. The Ink dress in p2 reads as a matte black hole with a
  vinyl gradient instead of black wool.
- The sheen colour is scaled down by the face's luminance in the opposite direction from what
  dark cloth needs: `sheenOf` lifts the pale faces and leaves dark ones at about 0.12. Black wool's
  visible signature is exactly that sheen rim.

### 1.5 Edges are zero-thickness
- Every hem, neckline, armhole and slit is a single open surface. In details.jpg the P2 slit
  edges and the P1 neckline read like cut paper or moulded plastic. Real cloth shows a **turned
  edge**: a 0.2–0.4 cm rounded rim with a highlight on top and a shadow under it.

### 1.6 Light: sharp delta lights, room partly undone, no light softness on shadows
- The key, rim and fill are `DirectionalLight`s, which are point-sharp. The soft look comes only
  from the PMREM room. That is fine for spec on rough cloth, but the key's **shadow** is a
  uniform PCF blur (`radius 12/5`). Real area light gives a contact-hardening shadow: crisp where
  the skirt touches the leg, soft further away.
- `key.shadow.blurSamples = 16` has no effect: it applies only to `VSMShadowMap`, and the
  renderer uses `PCFShadowMap`.
- The `HemisphereLight` (0.1–0.3) adds more unshadowed, unoccluded fill.

### 1.7 The mannequin also reads as vinyl
- The proofs show a tan, evenly glossy form (roughness 0.58, sheen 0.35 white, no micro detail,
  no AO in the armpits or under the bust). It is the largest single area in the frame after the
  backdrop. A uniform, slightly glossy figure makes the cloth next to it read as uniform too.
  Keep the medium tone (per the founder's mannequin note in memory) and change only the surface.

### 1.8 Things that are already right (keep them)
- `NeutralToneMapping` (Khronos PBR Neutral). It was a deliberate choice after AgX greyed the
  neutrals and ACES bleached the pales, and it is correct for a fashion palette. **Keep it.**
- Physical material with sheen, anisotropy along the grain for satin, and the two-faced cloth
  shader (one draw for both faces).
- The PMREM softbox room. Its panels already model Blender-style area lights in the reflections.
- Render on demand. The stage redraws only when `dirty` (`running`/`tick`, about l.2016–2067).
  This is what makes "quality on rest" (§3.6) affordable on phones.
- MSAA through `antialias: true`, and DPR capped at 1.5 on phones and 2 on desktop.

### 1.9 Blender and the web disagree on colour today
- `scripts/drape/render_qa.py` sets `view_transform = 'Standard'`, and the web uses Khronos PBR
  Neutral. The Blender proof and the web stage can never match until both use the same view
  transform. Blender 4.2+ ships "Khronos PBR Neutral" as a view transform, and 5.3 has it.

---

## 2. Target: what "EEVEE quality in the browser" means here

Measurable, on the capsule proof shots (front, three-quarter, back; Ink, Camel, Pearl and
Oxblood crepe):

| Cue | Today | Target |
|---|---|---|
| Fold, armpit, under-hem and between-legs darkening | none | 15–35 % darker in occluded areas (matches the Cycles AO bake within ±8 % luminance on a cloth mask) |
| Grazing-angle rim on Ink crepe | ~0 | a visible soft lift of 6–12 % L* at the silhouette |
| Tonal variation across a flat panel | 0 % | 2–4 % (crepe mottle and hand) |
| Edge read at hems and necklines | paper edge | a 2–4 px rolled rim at full-figure framing |
| Shadow under the hem lap and skirt on legs | uniform blur | contact-hardening (sharp at contact, soft at 10 cm) |
| Colour match web vs Blender (same scene) | not comparable | ΔE2000 ≤ 3 median on cloth pixels |

---

## 3. The plan (three.js r170, the vendored copy)

### 3.1 Fabric microstructure: normal + roughness tiles, generated in the page, at true scale

Replace the bump path for fabrics with **normal maps** derived from the same height tiles
(`luxe-materials.js` already draws them). Normal maps mipmap correctly. Bump derivatives do not.

- **Generate in the page, no downloads.** A Sobel pass over each existing grey height canvas
  gives an RGB tangent-space normal tile. Write it next to `drawFabricRelief` as
  `drawFabricNormal(id)` → `{ normal (canvas), rough (canvas), periodCm }`. Costs: crepe 256² is
  about 3 ms once, cached like today's tiles.
- **Three tiles per finish, all tiling, all in UV0 (pattern cm):**
  1. `micro` normal: crepe 256² over **1.5 cm** (twisted-yarn pebble). The 4 cm period today is
     too coarse for crepe and too fine to see. Satin 128² over 1 cm, floats along v.
  2. `hand` normal: **one shared 128² tile over 30 cm**, very low amplitude (slopes ≤ 3°),
     soft value noise stretched 1.5× along the grain. This is the single cheapest fix for the
     "sprayed shell" look on procedural meshes, because it breaks the mathematically perfect
     curvature without changing the silhouette. Sample it in the same shader and add it to the
     micro normal (UDN blend).
  3. `rough` tile: crepe roughness 0.80–0.94 with the micro relief (valleys rougher), packed in
     G. Put an **albedo mottle** in R (0.97–1.03) and multiply it into `diffuseColor`. 128² over
     4 cm.
- **Specular anti-aliasing (Toksvig).** When the micro normal minifies, fold the lost variance
  into roughness instead of losing it. That is what makes distant wool read as soft instead of
  plastic. Add six lines in the existing `onBeforeCompile`:
  ```glsl
  vec3 nRaw = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;   // mip-averaged, not normalised
  float nl = clamp( length( nRaw ), 0.001, 1.0 );
  float a2 = roughnessFactor * roughnessFactor;
  float s = 2.0 / max( a2 * a2, 1e-4 ) ;                               // Blinn exponent from GGX alpha
  float ft = nl / ( nl + s * ( 1.0 - nl ) );
  roughnessFactor = clamp( sqrt( sqrt( 2.0 / ( ft * s ) ) ), roughnessFactor, 1.0 );
  ```
  three.js already adds geometric specular AA (`geometryRoughness` in `lights_physical_fragment`),
  so this covers the texture part.
- **Texture settings:** `RepeatWrapping`, `generateMipmaps`, `anisotropy =
  renderer.capabilities.getMaxAnisotropy()` capped at 8 (4 on phones). Grazing views of a skirt
  need it. `normalScale` per finish: crepe (0.6, 0.6), satin (0.15, 0.15), leather (0.5, 0.5).
- **Inner face:** the existing `bumpK2` idea carries over as `normalK2`. three already flips the
  normal for back faces (`faceDirection`), so double-sided works.
- **Shiny finishes** keep `SHINY` → normalScale 0 (no change in behaviour).

### 3.2 Material calibration for the capsule cloths

These are starting values. Tune them on the parity test (§6) against a Blender Principled BSDF
with the same inputs.

| Finish | roughness (base / range) | specularIntensity | sheen | sheenRoughness | sheenColor | other |
|---|---|---|---|---|---|---|
| **Wool crepe** (all Nine faces) | 0.86 / 0.80–0.94 tile | **0.9** (F0 ≈ 0.036, IOR ~1.5) | **0.6–0.8** | **0.55** | `mix(albedo, white, 0.35)`, **not** reduced for dark faces; dark faces ×1.15 | Toksvig on; hand + micro normal |
| Satin (Oxblood option) | 0.28 | 1.0 | 0.35 | 0.3 | `mix(albedo, white, 0.5)` | anisotropy 0.8 along the grain (as today) |
| Mannequin (medium tone, kept) | 0.72 | 0.5 | 0.25 | 0.8 | `#fff4ea` | 0.3 cm gesso micro normal, scale 0.25; vertex AO (§3.3) |

Also:
- **Remove `iblIrradiance *= 0.7`.** AO replaces it. Raise `material.specularColor *= extF.z` for
  crepe from 0.35 to 0.9 (the table).
- **Remove the `HemisphereLight`** (or keep it at ≤ 0.05). It is unoccludable fill that AO cannot
  touch.
- **A soft wrap on the diffuse for cloth only** (optional, after the parity test): 0.15 wrap
  (`(dot(N,L)+w)/(1+w)²`) in `RE_Direct_Physical`. Cloth scatters inside the fibres, and Blender's
  Principled sheen plus "Diffuse Roughness" (4.x+) does the same.

### 3.3 Ambient occlusion: three sources, combined

AO is the largest single gain, so it gets three layers with different costs:

**(a) Baked AO in Blender GLBs (prebaked library and live drapes): cost 0 at runtime.**
See §4. The piece is baked in context (body plus the base under it as occluders), so it has
fold, armpit, under-lap and between-leg occlusion at Cycles quality. Applied as `aoMap` on UV1
with `aoMapIntensity 1.0`. three applies `aoMap` to the indirect diffuse and, through
`computeSpecularOcclusion`, to the indirect specular.

**(b) Analytic "clearance AO" for procedural pieces, computed in JS at build time: cost 0 at
runtime.**
`garment-mesh.js` already knows, for every cloth vertex, its radial solution against the body
(the ring solver: `ringCtx`, `bodiceRadius`, and the clearance that `outfitFitReport` measures).
From that:
- `d_body` = cloth radius − body radius at that ring and angle → `ao1 = mix(0.62, 1.0,
  smoothstep(0.2, 4.0 cm, d_body))` on the **inner** face, plus a weaker
  `mix(0.85, 1, smoothstep(0, 6, d_body))` on the outer face near a body concavity (under the
  bust, the small of the back).
- **Under-lap**: for a base piece, the vertices within 0–4 cm below an overlying piece's hem ring
  (the waist lap, the skirt-length join) get `mix(0.6, 1.0, smoothstep(0, 4 cm, dist))`.
- **Cavity** from the mesh itself: per vertex, the mean of `dot(n_i, normalize(p_j − p_i))` over
  the ring neighbours (concave → darker), clamped to 0.85–1.0. This is what makes slits, pleats
  and the inside of sleeves read.
- **Seam valleys**: vertices within 0.4 cm of a seam column (`SEAMS[*].cols`, the split columns)
  get 0.85 AO plus a 4° normal tilt into the seam. This replaces the black `seam` and `zipLine`
  tube overlays in luxe display; keep the tubes for workshop display only.
- Write the result as a `color` attribute (1 byte × 3 is enough, or a custom `ao` float) and
  multiply it into indirect diffuse and specular in the cloth shader's `aomap_fragment` slot. The
  same attribute on the **mannequin**: darken the figure within 2 cm outside each neckline,
  armhole and hem ring (distance to the ring polylines that `refreshJoinLines` already builds),
  plus a fixed baked cavity term for the armpits and under-bust (computed once per body, in
  `mannequin.js`).
- Cost: one pass over ~20–60k vertices per rebuild, about 2–5 ms on a phone, inside the existing
  `buildOutfit` budget.

**(c) Screen-space GTAO on rest frames (desktop: also while moving).**
Vendor `GTAOPass` from three r170 (`examples/jsm/postprocessing/GTAOPass.js` with
`shaders/GTAOShader.js`, `PoissonDenoiseShader.js`, `math/SimplexNoise.js`). It catches what (a)
and (b) cannot: arm on torso, garment on garment from any angle, and the feet on the floor. Use
half resolution, radius 6 cm (scene units are cm), distance falloff 1.0, thickness 2 cm, and
blend it multiplicatively with the baked or vertex AO by giving GTAO a lower intensity (0.6)
where an `aoMap` or vertex AO exists. N8AO is a good alternative, but it is a third-party
dependency; GTAOPass ships with three.

### 3.4 Light: one rig shared with Blender

- **Export the Blender studio rig as the web environment.** Render `render_qa.py`'s world plus area
  lights to an equirectangular **HDR, 512×256 RGBE (~0.3 MB) or 1024×512 for desktop** (Cycles,
  `bpy.ops.render.render` with a panoramic equirect camera at the figure's chest). Load it with
  `RGBELoader` (vendor it, ~6 KB) → `PMREMGenerator.fromEquirectangular`. Keep
  `softboxEnvironment` as the fallback and the offline/no-fetch path. It is close to this
  already, so the switch is a parity improvement, not a rescue.
- **Directional key stays as the shadow caster.** Its intensity is matched so that key plus
  environment equal the Blender rig's luminance on a grey card (calibrate once with a
  `MeshStandardMaterial` 18 % grey sphere in both).
- **Remove the hemisphere fill**, as noted in §3.2.
- **Soft shadows:**
  - Moving frames: keep `PCFShadowMap` with `radius` (delete the dead `blurSamples` line). Phones:
    1024² map, radius 4. Desktop: 2048², radius 8. Tighten the shadow frustum to the figure's
    bounds, which it nearly is already.
  - Rest frames: **accumulated area-light shadows**. Over N = 16 accumulated frames (§3.6), jitter
    the key's position on a 40 cm disc (matching the Blender key's area size) and average. That is
    a true area-light penumbra with contact hardening, without PCSS shader surgery. If
    accumulation is not wanted, the three `webgl_shadowmap_pcss` patch on `shadowmap_pars_fragment`
    is the alternative.
- **Contact shadow under the feet:** keep the radial texture plus `ShadowMaterial`. GTAO on rest
  frames adds the real foot contact.

### 3.5 Tone mapping, colour and anti-aliasing

- **Keep `NeutralToneMapping`**, exposure 1.0. Change Blender instead: in `render_qa.py` and every
  bake or render script, set `sc.view_settings.view_transform = 'Khronos PBR Neutral'` (it was
  `'Standard'`) and `look = 'None'`, so the Blender photo and the web stage share one curve.
  Albedo hexes stay sRGB (three converts them to linear), and Blender gets the same values through
  its `srgb()` helper.
- **With post-processing:** render into `WebGLRenderTarget(w, h, { type: HalfFloatType, samples:
  4 })` (WebGL2 MSAA survives the composer), then `RenderPass` → `GTAOPass` → `OutputPass`. The
  `OutputPass` does the tone mapping and sRGB. Set `renderer.toneMapping` and leave it to
  `OutputPass`; do not tone-map twice.
- **AA tiers:** MSAA 4× everywhere (as now). On low-tier phones without post, keep the default
  framebuffer MSAA and no composer. On rest frames, accumulation with sub-pixel camera jitter
  (`TAARenderPass`-style, or own code using `camera.setViewOffset`) gives 16× supersampling for
  free. FXAA is only needed if a phone must run the composer without MSAA.

### 3.6 "Quality on rest": the frame people actually judge

The stage already stops drawing when nothing changes. Use that:

1. **While interacting** (drag, zoom, pieces animating, cross-fade, `walk`): the moving tier
   (§5). Vertex AO, baked AO, normal maps, PCF shadow; GTAO only on desktop.
2. **About 150 ms after the last input** (or after `setOutfit` lands): start an accumulation run.
   Each frame jitters the camera by a sub-pixel offset (Halton 2,3) and the key light on its disc,
   renders with GTAO at full resolution, and adds into a float accumulation target. The running
   average is shown, so it refines visibly in about 0.25 s at 60 fps. Stop after 16 frames (8 on
   low-tier phones), then show the stored frame until the next change.
3. Any input cancels the run immediately (the first moving frame replaces it).

This is what Sketchfab and the Blender viewport do, and it means phones get the full look for
the still they screenshot, at no ongoing cost. `snapshot()` and the Lookbook stills
(`render-stills.cjs`) use the same path with N = 64.

### 3.7 Edges with thickness (shading-adjacent, cheap)

- **Procedural pieces:** at every open boundary (hem, neckline, armhole, slit), add a thin rolled
  strip: 3 vertices across a half-round of radius 0.15–0.25 cm, following the boundary ring and
  turned inward, in the same two-faced material. It adds about 2 × boundary length / 0.5 cm
  triangles (a midi hem of 100 cm adds about 1.2k triangles). `garment-mesh` already tracks the
  boundary rows. Pair it with the vertex AO under-rim darkening.
- **Blender pieces:** `Solidify` with `use_rim_only = True`, thickness 0.25 cm, applied before
  export, so the rim becomes geometry and is included in the AO and normal bake.

### 3.8 Mesh density and normals (only what shading needs)

- The procedural silhouette density (128 skirt, 64 leg, 48 arm columns) is fine. Do not subdivide
  at runtime; the hand normal tile and vertex AO do more for the look than more triangles would.
- Keep `smoothNormals` for satin and leather. **Do not** apply it to crepe; the hand tile handles
  softness there.
- Blender GLBs at 6–9k triangles carry all sub-triangle folds in the **fold normal map**. Ship
  the bake's own smooth vertex normals (the export already has `export_normals=True`) and do not
  recompute them in the page.

---

## 4. How Blender-baked textures flow into the GLBs (and into the page)

### 4.1 Bake recipe per piece (goes into `services/drape/worker/job.py` and the prebake script)

After the cloth simulation and QA gates (as in `scripts/drape/drape_wrap.py`):

1. **High mesh** = the sim result + `Solidify` rim-only 0.25 cm + `Subdivision` level 2 + a
   faint "crepe crush" `Displace`, 0.03 cm, noise texture 0.8 cm. It also gets **seam grooves**:
   a vertex group within 0.4 cm of the seam edges, displaced −0.05 cm.
2. **Low mesh** = the sim result (or a `Decimate`-collapse to 6–9k triangles with
   `use_symmetry` off and the UV seams delimited), the same rim.
3. **UVs:**
   - `UVMap` (TEXCOORD_0) = pattern centimetres, exactly as the drape GLBs ship today (the page
     tiles the fabric maps on it).
   - `Atlas` (TEXCOORD_1) = the pattern panels packed into 0–1 (`bpy.ops.uv.pack_islands`, margin
     4 px at 512², rotation off so the grain stays vertical). The baked maps live here.
4. **Bake (Cycles, CPU is fine):**
   - **AO:** `bake_type='AO'`, 128 samples, distance 8 cm, **with the body and the base piece
     visible as occluders** (selected-to-active is not needed for AO; occluders just need to be in
     the scene). Denoise with the compositor's Denoise node. Margin 8 px. Then 512² → **JPEG q85,
     greyscale, ~20–30 KB**. Sleeves: 512×256.
   - **Fold normal:** `bake_type='NORMAL'`, space TANGENT, selected-to-active high → low, cage
     extrusion 0.3 cm, max ray distance 0.6 cm. 512² → **WebP q90, ~50–70 KB**. Bake on the
     `Atlas` UV with the atlas set as the active UV (Blender's MikkTSpace tangents follow the
     active UV).
   - Optional **cavity/thickness** in the G and B channels of the AO texture (a free channel pack)
     if the parity test shows it is needed.
5. **Export** (`bpy.ops.export_scene.gltf`): `export_texcoords=True`, `export_normals=True`,
   `export_tangents=True` with `Atlas` as the active UV, `export_image_format='WEBP'` (the AO
   JPEG can be set through the image node's file format), and a Principled material holding just
   `normalTexture` (texCoord 1) and `occlusionTexture` (texCoord 1). glTF's ORM convention puts
   occlusion in R. Keep `KHR_mesh_quantization` as `quantize.mjs` does today, and the `_BIND`
   attribute from integration.md §2.5. **No colour in the GLB.** The face colour and finish stay
   runtime (reversible faces, swaps).
6. **QA gate (new):** the AO mean on the cloth is between 0.65 and 0.95 (catches a missing
   occluder or an inside-out bake). The normal map's mean is within 0.02 of (0.5, 0.5, 1.0)
   (catches a wrong tangent space).

### 4.2 What the page must change to receive them

`prepared-drapes.js dequantise()` today keeps **only** positions, normals, `uv` and indices, and
drops the GLTF material. To carry the bake:
- Also read `uv1` (three's GLTFLoader names TEXCOORD_1 `uv1`) and `tangent`.
- Keep `gltf` material textures: `mat.aoMap` and `mat.normalMap` (GLTFLoader already builds
  them, with `channel = 1` for texCoord 1). Store them on the cache entry as `{ aoTex, normalTex }`
  with the arrays. Dispose them in the LRU eviction (`drape-core.js` in integration.md §4).
- The stage's two-faced cloth material gets:
  `aoMap = aoTex; aoMap.channel = 1; aoMapIntensity = 1`,
  and for the fold normal, a **second normal map** (the fold map on UV1 plus the fabric micro and
  hand on UV0). three has one `normalMap` slot, so either:
  (i) put the fold map in `normalMap` (channel 1) and add the fabric detail as an extra sampler in
  `onBeforeCompile`, UDN-blended in `normal_fragment_maps`, or
  (ii) put the fabric detail in `normalMap` and blend the fold map. (i) is preferred: tangents
  then come from the GLB's MikkTSpace and match Blender exactly.
- The runtime body bind (integration.md §2.5) moves vertices by a few cm. Tangent-space folds and
  AO move with the surface, so they stay valid. Recompute normals only if the bind stretches more
  than 5 %; otherwise rotate the stored normals.
- Procedural pieces (no GLB) take path §3.3(b): vertex AO plus no fold map. The fabric micro and
  hand tiles are the same on both, so a baked piece next to a procedural piece still matches.

### 4.3 Per-piece budget

| | Size | GPU memory (with mips) |
|---|---|---|
| Mesh, 6–9k triangles, quantised + `_BIND` | 90–130 KB | ~0.5 MB |
| AO 512² JPEG (R) | 20–30 KB | 1.4 MB (RGBA8 upload) |
| Fold normal 512² WebP | 50–70 KB | 1.4 MB |
| **Total per piece** | **~200 KB** | **~3.3 MB** |
| A 5-piece look | ~1 MB | ~17 MB |

The size column matches integration.md §2.2. Fabric tiles (micro, hand, rough for crepe and
satin) are generated in the page: 0 KB downloaded, ~1 MB GPU.

---

## 5. Performance budgets and quality tiers

The tier is chosen once at start (screen size, `pointer: coarse`, `navigator.deviceMemory`,
`hardwareConcurrency`, and a 20-frame warm-up timing of the moving-frame path). It drops a tier
if the moving-frame median goes over budget for 2 s.

| | **Low** (older/budget phones) | **Mid** (typical phone, 2021+) | **High** (desktop, recent iPad/flagship) |
|---|---|---|---|
| Frame budget, moving | ≤ 16 ms GPU at 30 fps target | ≤ 12 ms at 60 fps | ≤ 8 ms at 60 fps |
| DPR | 1.0 | 1.5 (as now) | min(dpr, 2) |
| Triangles (figure + outfit) | ≤ 80k | ≤ 150k | ≤ 300k |
| Draw calls | ≤ 40 | ≤ 60 | ≤ 120 |
| Texture memory | ≤ 16 MB | ≤ 32 MB | ≤ 96 MB |
| Fabric maps | micro + rough (no hand blend) | micro + hand + rough, Toksvig | same + anisotropy 8 |
| AO while moving | baked + vertex | baked + vertex | baked + vertex + GTAO half-res |
| Shadow map | 1024², PCF radius 3 | 1024², radius 4 | 2048², radius 8 |
| Post while moving | none (default framebuffer MSAA) | none | composer, MSAA 4×, GTAO, OutputPass |
| Environment | 256 PMREM (generated softbox) | HDR 512×256 → PMREM | HDR 1024×512 → PMREM |
| **Rest frame** | 8 accumulated frames, GTAO half-res | 16 frames, GTAO full-res, light jitter | 16–32 frames, full |
| Sheen, clearcoat, iridescence | sheen only | as now (compiled per need) | as now |

Notes:
- Sheen, Toksvig and the extra normal sampler add about 10–15 % fragment cost on cloth pixels.
  On mid phones the cloth covers about 25 % of the canvas, so the cost is small.
- GTAO at half resolution at DPR 1.5 on a 400×700 CSS canvas is a 300×525 pass, about 1.5–3 ms on
  a mid phone. That is why it is rest-only there.
- Measure on real devices with the existing Playwright scripts plus a `?perf=1` overlay
  (`renderer.info.render`, rAF timing, and `EXT_disjoint_timer_query_webgl2` where present).
- Shader compile: the extra defines create at most 2 more cloth programs per flag set. Warm them
  with `renderer.compileAsync(scene, camera)` behind the loading veil to avoid a hitch on the
  first reverse or swap.

---

## 6. Proving it: the look-parity test

1. **One scene, two renderers.** `scripts/look-parity.mjs`: export the stage's current figure and
   outfit (as `export-scene.cjs` in method B does) → Blender EEVEE (Next, 5.3) and Cycles with
   the same rig HDR, Khronos PBR Neutral, the same camera (`CAMERA_PRESETS.full`, fov 15) → PNG.
   Run the same shot through Playwright on the stage at rest-frame quality.
2. **Metrics on a cloth mask:** median ΔE2000 ≤ 3, luminance histogram EMD, and AO-region mean
   luminance within ±8 %. Save the side-by-side for the founder (front, three-quarter and back of
   p2 and p4).
3. **Gates in CI (no Blender):** a stored golden PNG per tier from the web stage, compared with
   SSIM ≥ 0.97, so later code changes cannot quietly bring the plastic back.

---

## 7. Build order (fits inside integration.md's 5-week plan; shading is client-only)

| Step | Files | Effort | Visible result |
|---|---|---|---|
| 1 | `render_qa.py` and bake scripts: view transform → Khronos PBR Neutral. `preview3d.js`: drop `iblIrradiance *= 0.7`, crepe spec 0.35 → 0.9, sheen recalibrated (dark faces not reduced), hemisphere → 0, delete `blurSamples`. | 0.5 day | Ink reads as black wool, not rubber; the Blender proof and the web are comparable |
| 2 | `luxe-materials.js`: `drawFabricNormal` (Sobel), hand tile, rough+mottle tile. `chrome-prints.js fabricTextures`: return the normal and rough textures with anisotropy. `preview3d.js makeFaceMaterial`: normalMap path, Toksvig, mottle. | 1.5 days | Cloth surface visible at every zoom, no crawl |
| 3 | `garment-mesh.js`: per-vertex AO attribute (clearance, under-lap, cavity, seam valley). `mannequin.js`: cavity AO + neckline/armhole ring darkening. `preview3d.js`: read it in the cloth and figure shaders; luxe display drops the black seam tubes. | 2 days | Folds, laps and seams read on every procedural piece, phones included |
| 4 | Rolled edges (procedural); Solidify rim in the bakes. | 1 day | Hems and slits stop looking like paper |
| 5 | Vendor `EffectComposer`, `RenderPass`, `OutputPass`, `GTAOPass` and shaders, `RGBELoader` (three 0.170.0, exact files). Rest-frame accumulation with camera and light jitter. Tier detection. | 2.5 days | The still frame looks like EEVEE |
| 6 | Bake AO + fold normal into the GLBs (§4.1); `dequantise` keeps uv1, tangents and textures; the cloth material blends the fold map. | 1.5 days (on top of the drape work) | Blender pieces look baked-in-Blender |
| 7 | HDR rig export + load; look-parity script and goldens. | 1 day | Measured match, regression-proof |

Steps 1–4 need no new dependencies and help every procedural piece the visitor designs live,
before any Blender drape lands. They are the direct answer to "a user can actually create
something that they can see that it's good".

---

## 8. Open points

- The crepe micro period (1.5 cm) and hand amplitude need one look at a real crepe swatch photo
  at 1:1. That is a founder check, 5 minutes.
- Oxblood satin vs crepe (CAPSULE P4) changes only the finish row in §3.2.
- If the founder prefers the softer, lighter "gallery" figure, the AO and surface plan for the
  mannequin applies the same way.
- GTAO's quality is very good on silhouettes but can halo at the figure–backdrop boundary. The
  backdrop does not write depth (`depthWrite: false`), so mask it: GTAO only where depth < far.
