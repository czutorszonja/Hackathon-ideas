# Blender connected to the Studio: the drape service

Status: design for founder approval, 4 Dec 2026. Nothing is built yet. This file is the only thing written for this task.
Deadline: Cognizant Open Agentic Web Challenge, 11 Jan 2027, about 5 weeks away.

The ask, in the founder's words: *"connect somehow the Blender Studio to the real-time modeling. So not only the clothes that I made in the Blender Studio looks good, but a user can actually create something that they can see that it's good."*

---

## 0. The answer in plain words

**Yes, it can be done, in three layers. One thing must be said honestly first.** Blender's cloth simulation cannot run every frame while a visitor drags a slider. A real drape takes from tens of seconds to a few minutes of computing. The way to make it *feel* live:

1. **Instant layer: the pieces are Blender-made before anyone visits.** Every catalogue piece (the Nine, each sleeve style and length) is draped in Blender ahead of time on each standard figure, with baked folds and shadows. The browser zips these pieces together at the standard join lines, as it does now with the plastic meshes. Attach, remove, swap, reverse and lengths are all instant and all look Blender-made. **Most of what visitors do lands here.**
2. **Live layer: anything new is draped in Blender on request.** A visitor (or the assistant) can make a cut that has never been draped. The browser then shows today's quick preview at once, with a "Draping in Blender…" chip. In the background it sends the pattern to a **drape service**, a small server running the same Blender 5.3 scripts. About a minute later the real drape fades in. Each result is stored under a fingerprint of the pattern, so the same design is instant the next time, for anyone. With no service connected, the page shows the nearest prepared piece and says so.
3. **Agentic layer: the assistant can ask Blender for a studio photo.** It does this through one small option on an existing tool (budget numbers in §5). The drape service is also a public agent in its own right, with a manifest and MCP tools. Other agents, the partner designers' sites among them, can call it. That covers the agent-to-agent story for the judges.

**What makes the web look "plasticky" is only partly the shape.** The rest is surface and light. Baked ambient occlusion (soft shadow in the folds), a fold normal map, fabric detail maps at true scale, and the Blender studio light used as the web light together close most of the gap (§2.6). The Blender **photo** (Cycles render) is the one place the visitor sees exactly what Blender sees. It goes in the Lookbook.

Decisions the founder needs to make are in §9.

---

## 1. What exists today (read in the code)

| Piece | Where | What it gives this plan |
|---|---|---|
| Prepared Blender drapes for one piece (the Lode wrap) | `studio/js/prepared-drapes.js`, `studio/media/hero/drapes.json`, `scripts/drape/*`, `docs/hero/drape/README.md` | A working pattern to generalise: manifest → lazy GLB load with the vendored GLTFLoader → dequantise once → cache by key → `registerBuilder` → honest labels (`prepared`, `approximated`, `simplified`, `loading`) → `onDrapeChange` → the stage rebuilds. It fits a body that is not the bake figure by moving the drape with the join ring (`bakeRing`, `buildWrapFromDrape` with `ringBake`). Its matching is exact (≤ 0.25 cm), near (≤ 3 cm) or other (`bodyMatch`). |
| The bake pipeline | `scripts/drape/run.sh`, `export-body.mjs` (figure and colliders exported **from the studio's own JS**), `drape_wrap.py` (bpy cloth, rest shape key, pins that slide into place, settle), `quantize.mjs` (KHR_mesh_quantization, content-hashed names), `manifest.mjs`, `check.mjs`, `render_qa.py` (Cycles rig) | Everything the library bake and the live worker need, apart from the step from pattern to panels to sewing (method B, below). Measured: **2.5–3.5 min per variant** at quality 12, 140 frames, about 8.5k triangles, 4 shared cores. Shipped GLBs are **about 120 KB** each. |
| The outfit builder | `studio/js/garment-mesh.js` `buildOutfit` (l.5329). `BUILDERS` covers the six Standard kinds. `KIND_BUILDERS`/`registerBuilder` (l.3985) are used **only for kinds outside** `BUILT_KINDS` (`typeOf`, l.4322) | Today a prepared drape can only replace the wrap. A new hook is needed so that baked meshes can stand in for the six built kinds (§2.4). |
| The pattern drafts | `studio/js/garments/*.js` via `draftModule` → `draft.pieces[]` with `outline` (cm), named `edges` (for example bodice front: `neck, shoulder, armhole-upper, armhole-lower, side, hem, centre`), `onFold`, `copies`, `darts`, `notches`, `grainline`, plus `draft.joins` (for example `{join:'sleeve', circumferenceCm:37}`) | This is the pattern the live layer sends. **There is no explicit seam-pair table today.** Seams can be read from the edge names, which is the job of the new `drape-pattern.js` and is what method B is working out. |
| Fit Standard | `studio/js/standard.js`: `JOINS` with a **fixed circumference per band** (skirt-length, trouser-leg, sleeve, wrap-zip) and `WAIST_LAP`; `MODULE_KINDS.sleeve.lengths = [elbow, wrist]`, `shapes = [straight, bell, bishop, puff]` | Because the join ring is the same for every piece in a band, separately baked pieces **meet exactly** at the zip line. The combinations do not have to be baked, only the pieces. |
| Assembly | `app.js` `assemble` → `attachPiece / removePiece / swapPiece / reversePiece / undoAssembly / saveLook / openLook` → `commitAssembly` → `compute` → stage; `preloadShelfDrapes()` (l.2246) already preloads the drapes that "Can attach" would show | This plan generalises `preloadShelfDrapes` to every piece in the library. |
| The agent | `site-actions.js` (10 page tools), `szugar_studio.hocon`, `agent-manifest.json` (`actions.agentTools`), `tests/agentified.test.mjs` budget ledger | **Measured today:** the first model call is **15,607 of 16,000 characters**, with a margin of 393 against the required 300. That leaves **93 characters** for new tool text. The instructions are **4,899 of 4,950**, leaving **51** (`CALL_BUDGET`, `BUDGET_MARGIN`, `INSTRUCTIONS_CAP`). |
| The runtime can call hosted MCP servers | `studio/runtime/runner.js` l.167/410 and `runtime/mcp.js` (do not edit; read only) | An agent's `tools` entry may be an MCP server URL. Its tools appear as `mcp_<name>`, behind a consent card when the server is third-party and with **no card when it is same-site**. This is the native path for a "Studio agent calls Blender agent" design (§5, option B). |
| Hosting | Cloudflare Pages, static (`deploy/DEPLOY.md`, `.github/workflows/deploy.yml`, `scripts/set-origins.mjs` per profile in `deploy/origins.json`); `studio/_headers` already marks `media/hero/drapes/*` immutable | There is no backend. The drape service is a **new, separate** part (§3.4). Pages stays static. |
| Method B (parallel, in progress, not touched) | `scratch/hero/capsule/method/blender/`: `export-scene.cjs` exports the proof mannequin, the reference garment meshes and **every test piece's 2D draft** (outfits O1–O3, plus elbow/wrist straight and bell sleeves) to `export/O{1,2,3}.json`. `plot_pieces.py` plots the panels with named edges. No sim logs or renders yet | Its winning recipe from 2D panels to a draped garment becomes the core of `services/drape/worker/job.py`. This plan does not depend on which method wins. The service contract stays the same either way. |

A quick timing check run for this plan (bpy 5.3, 4 cores, other jobs running, load about 3–4). It used the existing `blender-live/bench/bench.py` read-only, with no files changed:
- A cloth of 3,600 vertices, 80 frames, simple collider, no self-collision: **16.7 s** (0.21 s/frame).
- A cloth of 1,600 vertices, 60 frames: 5.2 s. A Cycles still at 512², 64 samples, denoised, simple scene: **6.2 s**.

A real garment on the mannequin, with sewing and self-collision, is several times slower. The Lode bake took 2.5–3.5 min. **Estimate for a "preview" quality live drape** (about 4–5k vertices, quality 6, 90 frames, self-collision off except on pleats): **40–90 s per piece**. A full-figure studio still at 768×1024, 64 spp: **20–45 s**. Both must be measured in the end-to-end run (§7.3).

---

## 2. Layer 1, instant: the prebaked library

### 2.1 What is baked

**Rule: bake pieces, not garments.** The 27 garments of the Nine are combinations. Each piece is baked once per figure, in its standard context, and the pieces meet at the standard join rings.

| Group | Pieces | Baked in context |
|---|---|---|
| Tops (bases) | n-tee (crew top with cap), n-waistcoat | On the figure. The hem laps a **waistband proxy collider**: skirt and shorts waistbands sit at the same waist line, so one bake serves both. The cap's sleeve-join ring is pinned to the band's canonical ring. |
| Sleeves | **12 = 4 profiles (straight, bell, bishop, puff) × 3 lengths (elbow, three-quarter, wrist)**. The Standard has elbow and wrist today, which gives **8**. Three-quarter needs a Standard change, and the design spec already knows `three-quarter`. n-sleeves is "wrist, straight", one of these | On the arm. The top ring is pinned to the canonical sleeve-join ring and a tee-cap proxy is the collider. **One GLB holds the pair.** The right sleeve is the left mirrored at load if the figure is symmetric; that should be checked once on the export, in which case one side is baked and half the bake time is saved. |
| Skirt base | n-mini | Alone. The hem ring is pinned to the canonical skirt-length ring (36 cm below the waist, proposed in CAPSULE §1.2). |
| Skirt lengths | n-knee, n-midi | Hanging from the mini, which is the collider. The top ring is pinned to the same canonical ring. |
| Shorts base | n-shorts | Alone. The leg rings are pinned to the canonical trouser-leg ring. |
| Legs | n-bermuda, n-trouser | Hanging from the shorts. Top rings pinned. |

**That is 8 + 12 = 20 pieces** (16 if the sleeves stay at the Standard's two lengths).

**Figures:** the band-top figures A–F, the way `export-body.mjs` builds band B (`bandTopBody`). Band A is the display or sample figure (175 / 87 / 65 / 93 / 20), so the page's opening look is exact. **Phase 1, by 18 Dec: A, B and C** (UK 4–14). Phase 2, if time allows: D, E and F.

**Faces (reversible) do not multiply files.** Both faces share one geometry: turning a piece inside out shows the other face of the same cloth, with the seam allowances inside. The GLB carries the geometry, pattern UVs in true cm, and the baked AO and fold normal maps. The face colour and finish come from the studio's materials (`luxe-materials.js`, the stage albedo of CAPSULE §1.1) and are swapped at runtime. `reversePiece` stays a material swap and stays instant.

**Pose:** the stage's still pose (the A-pose the bakes already use). The cloth gets the body's skin weights through Blender's Data Transfer, so "sway" and "walk" move it roughly with the figure. Hero shots use "still". Motion is a known approximation and is labelled as one.

### 2.2 Files and size

| | Phase 1 (A–C) | Full (A–F) |
|---|---|---|
| GLB files | 20 × 3 = **60** (48 with 8 sleeves) | 20 × 6 = **120** (96) |
| Per file | mesh 6–9k triangles, KHR_mesh_quantization as today (90–130 KB) + AO 512² JPEG (~25 KB) + fold normal 512² WebP (~60 KB, EXT_texture_webp, which GLTFLoader reads natively) ≈ **~200 KB** (sleeve pair ~180, midi ~230) | same |
| Total on the host | **~12 MB** | **~24 MB** |
| What one visitor downloads | Opening look (tee + mini): **~0.4 MB**. The shelf for their band, preloaded at idle: **~3–4 MB**, only pieces under "Can attach" | same |
| Index | `studio/media/drapes/library.json` (~25 KB): key → url, bytes, sha256, piece uid, band, ring indices, QA gates | |
| Bake time | ~3.5 min each at final quality, 2 at once on 4 cores: **~2 h** (60 files) | ~4 h |

Cloudflare Pages allows 25 MiB per file and 20,000 files, so this is well inside both. No meshopt or Draco, because no decoder is vendored. KHR_mesh_quantization plus WebP keeps the loader as it is.

### 2.3 How it loads

- `library.json` loads with the page, but only after the stage first draws (requestIdleCallback), with `Cache-Control: max-age=300, must-revalidate` like `drapes.json`.
- GLBs have **content-hashed names** and `Cache-Control: public, max-age=31536000, immutable` (a new `_headers` block for `/media/drapes/*`). A repeat visit costs nothing.
- **Load order:** the worn pieces first (stage shows a simplified mesh with "Loading the prepared drape…" until they land, which is today's wrap behaviour). Then the shelf pieces that `canAttach` accepts, at idle. Nothing else. This generalises `preloadShelfDrapes`.
- Decoding happens once per key into plain arrays (`dequantise`, as now), held in a Map. An LRU cap of 24 pieces (~40 MB of arrays at most) keeps phones safe.
- The builder **never waits**. That is today's contract: `buildOutfit` is synchronous and a GLB that lands triggers `onDrapeChange` → rebuild, with the cross-fade the stage already has.

### 2.4 Assembly at the zip lines: the garment-mesh hook

There is one small, surgical change in `garment-mesh.js` `buildOutfit`. **Keep the procedural build**, because it computes fit, join rings, `bodiceRadius`, waist rows and the inputs the next piece needs. Then let a registered override **swap the drawn parts**:

```js
// garment-mesh.js, next to registerBuilder
let DRAPE_OVERRIDE = null;
export function registerDrapeOverride(fn) { const prev = DRAPE_OVERRIDE; DRAPE_OVERRIDE = typeof fn === 'function' ? fn : null; return prev; }

// in buildOutfit, right after `else res = BUILDERS[type](d, fit, mctx);` (l.5446)
if (DRAPE_OVERRIDE && res && type !== 'ext') {
  let o = null; try { o = DRAPE_OVERRIDE(d, fit, mctx, res); } catch (e) { o = null; }
  if (o && Array.isArray(o.parts) && o.parts.length) res = { ...res, parts: o.parts, normalsReady: true, rendering: o.rendering, drape: o.drape };
}
```

`drape-library.js` registers the override. It returns null (procedural stays) unless a baked or live drape for this draft's key is loaded. Join rings, fit reports, lacing, labels and the motion span all stay procedural. Only the visible surface changes. That keeps every existing test meaningful.

**Seam match at a zip line.** Every bake pins its join ring to the band's **canonical ring**. That ring has N = 64 points, starts at the seam named by `JOINS[*].fastening` ("starting at the left side seam", "the inside leg seam", "the underarm seam") and has the band's standard circumference. A base's join ring and an extension's top ring therefore share vertex positions in the bake. At runtime, both rings are snapped to the **procedural** join ring the outfit was built with (`res.joinRings`). The same per-vertex move is fed down the cloth with a smooth falloff over 4 cm, as `buildWrapFromDrape` already does (`DRAPE_CLEARANCE.snapCm 0.3`). Gate: ring mismatch ≤ 0.3 cm, and no visible step.

### 2.5 Made to measure → nearest baked figure, plus a small runtime fit

1. **Nearest figure:** a body's band (`bandFor`) gives the bake figure. `bodyMatch` already returns exact (≤ 0.25 cm), near (≤ 3 cm) or other.
2. **Runtime fit (a body bind, not a re-drape).** In the bake, each cloth vertex stores where it sits against the mannequin. The mannequin is parametric with fixed rings (`mannequin.js` `mannequinProfile`, `TORSO_SEGMENTS`), so this is a **landmark-cylindrical bind**: body region, normalised height between landmarks (waist, hip, knee, crotch, shoulder point, elbow, wrist), angle θ, and radial offset d. At runtime the visitor's mannequin is evaluated at the same (region, t, θ) and the vertex is put at surface + d·normal. Then two clamps:
   - clearance of at least 0.3 cm from the body and 0.15 cm from a base (`DRAPE_CLEARANCE`);
   - join rings snapped (§2.4).
   Lengths follow the landmarks, so a taller visitor's midi stays a midi.
3. **Labels:**
   - exact → "Blender drape · band B figure";
   - near, or other within 6 cm → "Blender drape, fitted to your measurements" (`approximated`);
   - beyond 6 cm on any girth, or a made-to-measure draft whose pattern differs from the band draft → the approximated drape is shown **and a live drape is offered or started** (§3), so the visitor sees their own garment.
   The 6 cm threshold is a proposal and should be tuned on the QA sheets.
4. The bind is stored in the GLB as one extra vertex attribute set (`_BIND`: region and t, θ, d as 4 × uint16, about +8 bytes per vertex, ~40 KB per file). The size table above includes it.

### 2.6 Making the browser itself look less plastic (look parity)

Shape alone does not remove "plasticky". These changes are cheap and serve all three layers:
- **Baked AO and fold normal map per piece** (in the GLB). `preview3d.js` sets `aoMap` and `normalMap` on the piece material for baked parts.
- **Fabric detail at true scale:** small tiling maps for crepe and satin (roughness plus normal, 256², ~30 KB each) laid by the pattern-cm UVs (`uvScaleCm`, as the Lode manifest proposes), with sheen on crepe and anisotropy on satin.
- **Same light as Blender:** render the `render_qa.py` studio rig to a small HDR environment (equirectangular, 512×256 RGBE, ~0.3 MB). Use it as `scene.environment`, alongside the existing `NeutralToneMapping` (`preview3d.js` l.680).
- Soft contact shadow under the figure.

---

## 3. Layer 2, live: the drape service

### 3.1 The flow

```
visitor or assistant makes a new cut (creator, make_design, update)
  │
  ├─ page commits the design as today → stage draws the procedural preview at once
  │      chip: "Draping in Blender…"  (only if a service is configured and the visitor agreed once)
  │
  ├─ drape-pattern.js: draft → DrapeRequest (panels, seams, joins, fabric, figure)
  ├─ drape-key.js: key = sha256(canonical request)
  │
  ├─ GET  {service}/v1/drapes/{key}.json     ← CDN-cacheable: a hit is instant, for anyone
  │      hit  → fetch GLB → drape-library adds it under this key → stage cross-fades
  │      miss ↓
  ├─ POST {service}/v1/drapes                 (Turnstile token, JSON ≤ 256 KB)
  │      200 {status:"done"}   (another visitor finished it meanwhile)
  │      202 {job, status:"queued", position, etaS, events, poll}
  │
  ├─ SSE {service}/v1/jobs/{job}/events       (fallback: poll every 2 s, ×1.5 back-off, cap 10 s)
  │      queued → simulating {frame, of} → baking → exporting → done {glb, meta}
  │
  ├─ done   → load GLB → stage cross-fades → chip: "Blender drape" (or "… fitted to your measurements")
  ├─ failed / 429 / 503 / timeout (180 s) / no service
  │         → keep the nearest prepared piece if the cut's options match a library piece, else keep the preview
  │           chip: "Blender is busy, prepared piece shown" / "Blender drape not available, preview shown"
  └─ the design changes meanwhile → AbortController; a late result is kept in the cache, not shown
```

**Debounce.** Creator sliders change the draft continuously. A drape request goes out only **1.5 s after the last change** and only for the selected look. `makeDesign` and `updateModule` commits send at once.

**Which pieces are sent.** Only pieces with no library or cache hit, at most 4 per request. Pieces already drawn from the library go as **context references** (their keys), and the worker loads those meshes as colliders. A new skirt length is draped against the real baked mini, not a proxy.

**Consent and privacy.** Today the page promises that the pattern engine sends measurements nowhere (`pattern-engine.js` `CONSENT_TEXT`). The drape service is a separate, explicit choice. A one-time card, per page session, says:

> "Drape in Blender? Your pattern and your measurements, rounded to 0.5 cm, go to the SZUGAR drape service. Your name, photos and scans are never sent. Without this, the page drapes it on the nearest standard figure (only the band letter is sent)."

- **Declined:** the request carries `figure: {band: "B"}` only. Live drapes still work, on the band figure.
- **Agreed:** measurements are rounded to 0.5 cm. **The draft for the drape is made at the rounded measurements**, which raises cache hits and coarsens the data.

### 3.2 The content key (the cache)

`studio/js/drape-key.js` is pure, runs in the browser and Node, and is imported by the gateway as the same file:
- `canonical(req)`: sorted keys; numbers rounded (panel points 0.1 cm, measurements 0.5 cm, fabric numbers 2 decimals); arrays kept in order; strings trimmed.
- `key = hex(sha256("szugar-drape/1\n" + engine + "\n" + canonical(req)))`, where `engine = "blender-5.3.x/drape-<scripts git sha8>/<quality>"`. A new version of the bake scripts gives new keys, so stale drapes are never served.
- The browser computes the key so it can try a **plain GET first** (cached at the edge). The gateway recomputes the key from the body and refuses a mismatch.
- **The prebaked library uses exactly the same keys.** `scripts/drape-library/bake.mjs` builds DrapeRequests for catalogue × figures and runs the same worker offline. The library *is* a pre-warmed cache, shipped as static files: one pipeline with two ways in.

Storage: R2 (or any object store) under `drapes/{key}.glb`, `drapes/{key}.json` (meta: QA gates, timings, labels) and `renders/{key}-{shot}.webp`. Catalogue keys are kept forever. Made-to-measure keys expire after 30 days (an R2 lifecycle rule). Keys contain no personal data, and because they hash the measurements they cannot be guessed.

### 3.3 API schema

Base: `{service}/v1`, where `{service}` comes from config (§4). JSON only, CORS limited to the studio's origins from `deploy/origins.json` (live plus branch previews).

**DrapeRequest** (`services/drape/schema/drape-request.schema.json`):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://szugar.example/schema/drape-request-1.json",
  "type": "object", "additionalProperties": false,
  "required": ["schema", "figure", "pieces", "quality"],
  "properties": {
    "schema": { "const": "szugar-drape/1" },
    "quality": { "enum": ["preview", "final"] },
    "pose": { "enum": ["still"], "default": "still" },
    "figure": {
      "oneOf": [
        { "type": "object", "additionalProperties": false, "required": ["band"],
          "properties": { "band": { "enum": ["A","B","C","D","E","F"] } } },
        { "type": "object", "additionalProperties": false, "required": ["bust","waist","hip","hipDepth","height"],
          "properties": {
            "bust": {"type":"number","minimum":60,"maximum":180,"multipleOf":0.5},
            "waist": {"type":"number","minimum":45,"maximum":165,"multipleOf":0.5},
            "hip": {"type":"number","minimum":65,"maximum":180,"multipleOf":0.5},
            "hipDepth": {"type":"number","minimum":12,"maximum":32,"multipleOf":0.5},
            "height": {"type":"number","minimum":130,"maximum":210,"multipleOf":0.5},
            "upperArm": {"type":"number","minimum":18,"maximum":60,"multipleOf":0.5},
            "thigh": {"type":"number","minimum":35,"maximum":110,"multipleOf":0.5},
            "backLength": {"type":"number","minimum":32,"maximum":55,"multipleOf":0.5},
            "armLength": {"type":"number","minimum":40,"maximum":80,"multipleOf":0.5} } }
      ]
    },
    "context": { "type": "array", "maxItems": 6,
      "items": { "type": "string", "pattern": "^[0-9a-f]{64}$" },
      "description": "Keys of pieces already worn (library or cache); loaded as colliders." },
    "pieces": { "type": "array", "minItems": 1, "maxItems": 4, "items": { "$ref": "#/$defs/piece" } }
  },
  "$defs": {
    "piece": {
      "type": "object", "additionalProperties": false,
      "required": ["kind", "band", "panels", "seams", "joins", "fabric"],
      "properties": {
        "kind": { "enum": ["skirt-base","skirt-length","shorts-base","trouser-leg","bodice","sleeve","wrap-extension"] },
        "uid": { "type": "string", "maxLength": 40 },
        "band": { "enum": ["A","B","C","D","E","F"] },
        "panels": { "type": "array", "minItems": 1, "maxItems": 16, "items": { "$ref": "#/$defs/panel" } },
        "seams": { "type": "array", "maxItems": 80, "items": { "$ref": "#/$defs/seam" } },
        "joins": { "type": "array", "maxItems": 4, "items": {
          "type": "object", "additionalProperties": false, "required": ["join","role","edges"],
          "properties": {
            "join": { "enum": ["skirt-length","trouser-leg","sleeve","wrap-zip","waist-lap"] },
            "role": { "enum": ["provides","attaches"] },
            "side": { "enum": ["left","right"] },
            "edges": { "type": "array", "maxItems": 8, "items": { "$ref": "#/$defs/edgeRef" } } } } },
        "fabric": { "type": "object", "additionalProperties": false, "required": ["preset"],
          "properties": {
            "preset": { "enum": ["crepe","satin","duchess","jersey","denim","lame"] },
            "drape": { "enum": ["crisp","medium","fluid"] },
            "layers": { "enum": [1, 2], "default": 2, "description": "2 = reversible, bagged out" } } },
        "pleats": { "type": "array", "maxItems": 24, "items": { "type": "object" } }
      }
    },
    "panel": {
      "type": "object", "additionalProperties": false, "required": ["id","outline","edges"],
      "properties": {
        "id": { "type": "string", "pattern": "^[a-z0-9-]{1,32}$" },
        "copies": { "type": "integer", "minimum": 1, "maximum": 4 },
        "onFold": { "type": "boolean" },
        "mirror": { "type": "boolean" },
        "outline": { "type": "array", "minItems": 3, "maxItems": 600,
          "items": { "type": "array", "prefixItems": [{"type":"number","minimum":-5,"maximum":250},{"type":"number","minimum":-5,"maximum":250}], "minItems": 2, "maxItems": 2 } },
        "edges": { "type": "object", "maxProperties": 24,
          "additionalProperties": { "type": "array", "prefixItems": [{"type":"integer","minimum":0},{"type":"integer","minimum":0}], "minItems": 2, "maxItems": 2 } },
        "darts": { "type": "array", "maxItems": 12 },
        "grainline": { "type": "array" },
        "placement": { "enum": ["front","back","left","right","sleeve-left","sleeve-right","band"] }
      }
    },
    "edgeRef": { "type": "object", "additionalProperties": false, "required": ["panel","edge"],
      "properties": { "panel": {"type":"string"}, "edge": {"type":"string"}, "copy": {"type":"integer","minimum":0,"maximum":3} } },
    "seam": { "type": "object", "additionalProperties": false, "required": ["a","b"],
      "properties": { "a": {"$ref":"#/$defs/edgeRef"}, "b": {"$ref":"#/$defs/edgeRef"}, "reverse": {"type":"boolean"} } }
  }
}
```

`panels` are `draft.pieces[]` as the drafters make them (outline in cm, named `edges` as index ranges, `onFold`, `copies`, `darts`), so `drape-pattern.js` mostly copies and trims. `seams` are new. `drape-pattern.js` fills them from a per-kind `SEAM_RULES` table over edge names, for example bodice `front.side ↔ back.side`, `front.shoulder ↔ back.shoulder`, a fold at `centre`; sleeve `underarm-front ↔ underarm-back`. Method B decides the exact table. A test checks that every edge is either seamed, a hem or neckline, or a join.

**Responses:**

```json
// 200 — done (cache hit or finished)
{ "status": "done", "key": "9f…64", "glb": "https://…/drapes/9f….glb", "bytes": 214332,
  "meta": { "engine": "blender-5.3.0/drape-1a2b3c4d/preview", "simMs": 61234, "verts": 4810,
            "qa": { "insideBody": 0, "minClearanceCm": 0.41, "p95Stretch": 1.018, "ringMismatchCm": 0.12 },
            "label": "Blender drape" } }

// 202 — queued
{ "status": "queued", "key": "9f…", "job": "j_01HZ…", "position": 2, "etaS": 95,
  "events": "/v1/jobs/j_01HZ…/events", "poll": "/v1/jobs/j_01HZ…" }

// SSE events (text/event-stream); the same objects come from GET poll
event: progress   data: {"stage":"simulating","frame":40,"of":90}
event: progress   data: {"stage":"baking"}
event: done       data: { …same as 200… }
event: failed     data: {"code":"sim_unstable","reason":"The cloth did not settle; try a smaller change."}

// errors (always JSON, never a stack trace)
400 {"code":"invalid","field":"pieces[0].panels[2].outline","reason":"601 points; at most 600."}
403 {"code":"origin"}   409 {"code":"key_mismatch"}   413 {"code":"too_large","limitBytes":262144}
429 {"code":"rate_limited","retryAfterS":600}   503 {"code":"busy","retryAfterS":60}
```

**Render** (the Blender studio photo): `POST /v1/renders {key, context, shot: "front"|"three"|"back", size: 768|1024, faces: {...}}` → the same 200/202/SSE shapes → `{status:"done", image: ".../renders/{key}-{shot}.webp"}`. Cycles CPU, 64 spp, denoised, the `render_qa.py` rig and stage field, face materials from the request. **Separate quota** (§6).

### 3.4 Where the service runs

The service is not part of Pages, because Blender cannot run in a Worker. Two parts:

1. **Gateway: a Cloudflare Worker** (`services/drape/gateway/`, its own `wrangler.jsonc`). It handles CORS, schema validation, the Turnstile check, rate limits, the R2 cache (GET hits are served from R2 through the edge cache), the job table, SSE, and forwarding misses to the worker with a **server-side shared secret**. It is pure JS and imports `drape-key.js` and the JSON schema.
2. **Worker: Python 3 with bpy 5.3** (`services/drape/worker/`). It runs a queue with concurrency 1 per 4 cores, and **each job runs in a fresh subprocess** (`python -I job.py job.json outdir`) with CPU and memory rlimits and a 240 s timeout. That avoids bpy state leaking between jobs. It uses Node only to export the figure from the studio's own JS (`export-body.mjs`, generalised to take measurements) and to quantize (`quantize.mjs`).

Hosting choices for the worker. The founder picks one (§9):
- **Hackathon demo, cheapest:** the founder's own computer, or this dev box, behind a tunnel to the gateway. It is free, and it only works while that machine is on. The gateway's fallback covers the hours it is off.
- **Always on:** a small VM with 4–8 vCPU, around €10–30 per month at common providers. The Docker image is under 1 GB (the bpy wheel plus Node).
- **Scale to zero:** Cloudflare Containers or a similar container host running the same image. **Its current limits, cold-start time and pricing must be checked before choosing.** This plan does not rely on them.

---

## 4. Exact files to add and change

### Studio (client)

| File | Change |
|---|---|
| `studio/js/drape-key.js` | **New.** `canonical(req)`, `drapeKey(req, engine)`, rounding rules. Pure, with no DOM. |
| `studio/js/drape-pattern.js` | **New.** `requestFor(drafts, {figure, consent, quality, contextKeys})` → DrapeRequest. `SEAM_RULES` per kind. Fabric preset from the piece's faces and finish and `drape`. Refuses before sending if any limit in §3.3 is broken. |
| `studio/js/drape-core.js` | **New**, taken out of `prepared-drapes.js`: `bytesOf`, `parseGLB`, `dequantise` (plus the `_BIND`, AO and normal-map texture handles), listeners, an LRU cache. `prepared-drapes.js` keeps its exported API and imports these, so its tests stay green. |
| `studio/js/drape-library.js` | **New.** Loads `media/drapes/library.json`, `libraryKeyFor(draft, band)`, `preloadPieces(specs)`, the `registerDrapeOverride` builder (§2.4), the body bind and ring snap (§2.5), labels, `addDrape(key, glbBytes)` for live results. |
| `studio/js/drape-service.js` | **New.** `createDrapeService({url, turnstile, fetch, EventSource, now})` → `request(req)` returns `{key, status, cancel, onProgress}`: GET first, then POST, SSE or poll, timeout 180 s, a Retry-After back-off, AbortController. `render({key, shot})`. **With no url it makes no network calls at all.** |
| `studio/js/garment-mesh.js` | Add `registerDrapeOverride` and the 4-line hook in `buildOutfit` (§2.4). Generalise `buildWrapFromDrape`'s ring move into `snapToRings(parts, ringsBake, ringsNow, falloffCm)` for reuse. |
| `studio/js/app.js` | (a) `drapeController`: after `commit` of `makeDesign`, `updateModule`, `setMeasurements` and `setFitMode`, debounce and then request. (b) `getState()` adds per piece `blender: {status, label, etaS?}` (short strings) and `render: {status, image?}`. (c) Generalise `preloadShelfDrapes()` to library pieces. (d) `renderingFor` reads library and live status. (e) `requestStudioRender(shot)`. (f) Show or ask for consent once. |
| `studio/js/config.js` | `export const DRAPE_SERVICE = { url: null, turnstileSiteKey: null, agentCard: null };` (replaced per profile by set-origins). A dev override `?drape=http://127.0.0.1:8790` is honoured **only when the page's own origin is localhost**. |
| `studio/js/copy.js` | Labels: "Draping in Blender…", "Blender drape", "Blender drape, fitted to your measurements", "Blender is busy, prepared piece shown", "Blender drape not available, preview shown"; the consent text (§3.1); render states. |
| `studio/js/preview3d.js` | `aoMap`, `normalMap` and fabric detail maps on baked parts; the HDR environment; cross-fade on swap (it exists); the chip slot. |
| `studio/js/view.js`, `studio/js/lookbook-view.js` | The chip on the stage. "Blender photo" tiles in the Lookbook, with a "rendering…" placeholder. |
| `studio/site-actions.js` | `set_preview` gains `render: boolean` (Option A, §5): **+68 characters**. The `render` branch calls `page.requestStudioRender(shot)` and returns at once, `{ok, render:{status:"queued", etaS}}`, so the turn never blocks. |
| `studio/szugar_studio.hocon` → `szugar_studio.network.json` | **Option A: no change** (0 instruction characters). Option B: add the MCP URL to `tools` (§5). |
| `studio/agent-manifest.json` | Option A: no change. Option B: add the drape origin to `allowed_peers` (`_assertAllowedPeer` gates MCP like peers), unless it is served same-site. |
| `studio/_headers` | `/media/drapes/*` immutable; `/media/drapes/library.json` max-age 300, must-revalidate; `/media/env/*` immutable. |
| `studio/media/drapes/` | **New.** 60 (later 120) `{uid}-{band}.{sha8}.glb` plus `library.json`. `studio/media/env/studio.{sha8}.hdr`. |
| `studio/README.md` | A "Blender drapes" section and the new budget ledger row. |
| `studio/tests/*` | See §7. |

### Service, scripts, deploy

| File | Change |
|---|---|
| `services/drape/README.md` | Run locally, deploy, limits, privacy. |
| `services/drape/schema/drape-request.schema.json`, `drape-response.schema.json` | §3.3. Shared by the gateway, the worker and the tests. |
| `services/drape/gateway/src/index.js`, `wrangler.jsonc`, `test/gateway.test.mjs` | The Worker. Bindings: R2 `DRAPES`, a Rate Limiting binding or a Durable Object counter, a Durable Object `Jobs`. Secrets set by the founder in Cloudflare (`WORKER_SHARED_SECRET`, `TURNSTILE_SECRET`), **never in the repo or the client**. |
| `services/drape/worker/server.py` | stdlib `ThreadingHTTPServer`: `/v1/drapes`, `/v1/jobs/{id}`, `/v1/jobs/{id}/events` (SSE), `/v1/renders`, `/healthz`, `/.well-known/agent-card.json`, `/mcp`. In local mode it serves the gateway's API itself, so the end-to-end test needs no Cloudflare. |
| `services/drape/worker/job.py` | bpy: figure import → panels (triangulate at ~1.2 cm, UV = pattern cm) → placement around the body → sewing springs from `seams` → join-ring pins on the canonical ring (shape-key slide as in `drape_wrap.py`) → sim → QA gates (reusing `drape_wrap.py qa()`) → weight transfer → AO and normal bake (Cycles) → GLB. **Method B's recipe goes here.** |
| `services/drape/worker/render.py` | Cycles stills (from `scripts/drape/render_qa.py`). |
| `services/drape/worker/mcp.py` | MCP tools: `drape_pattern`, `drape_status`, `render_look`, `list_library`. |
| `services/drape/worker/Dockerfile`, `run-local.sh` | The image and the local runner. |
| `scripts/drape/export-body.mjs` | Accept `--measurements '{...}'` and `--band` for A–F, beside `--band A|B`. |
| `scripts/drape-library/bake.mjs`, `check.mjs` | Catalogue × figures → DrapeRequests → the local worker → `studio/media/drapes/` plus `library.json`. `--check` re-verifies keys, sha256 and the QA gates. |
| `deploy/origins.json` + `scripts/set-origins.mjs` + `scripts/tests/set-origins.test.mjs` | A `drape` entry per profile (`local: http://127.0.0.1:8790`, `cloudflare: https://szugar-drape.<account>.workers.dev`), written into `config.js` `DRAPE_SERVICE.url`. The "no local address left" check must allow the drape URL in the local profile only. |
| `.github/workflows/deploy.yml` | A **second job**, `deploy-drape-gateway`: `wrangler deploy` in `services/drape/gateway`, only when `services/drape/gateway/**` changes. Its token needs Workers Scripts, R2 and Durable Objects edit rights. **The founder updates the token in Cloudflare and GitHub; no keys pass through chat.** |

---

## 5. Layer 3, agentic

### 5.1 The budget, measured

`node --test --test-name-pattern="budget ledger" studio/tests/agentified.test.mjs` today gives a **total of 15,607 and a margin of 393** (300 required) → **93 characters free**. Instructions are **4,899 of 4,950** → **51 free**. Tool sizes were measured with the runtime's own `schemaFor` shape (the `draft_pattern` calibration matches the ledger exactly at 411):

| Option | What | Call size | Instructions | Fits? |
|---|---|---|---|---|
| **A (recommended for v1)** | **No new tool.** Drapes start by themselves after a design (page code, not the model). `set_preview` gains `render` (boolean): description "…, render true for a Blender studio photo" | **+68 → 15,675, margin 325** | +0 | **Yes** |
| A′ | As A, plus one instruction line "Blender drapes and photos take about a minute; say so." | +68, plus ~55 in the prompt → margin ~270 | +55 → 4,954 | **No**: over the instruction cap and the margin. Unneeded anyway, because the tool result says it. |
| B | A dedicated `drape_in_blender {index?, render?}` tool | +377 → 15,985 | +0 | **No**, unless about 290 characters are cut elsewhere. Folding `set_fabric` (416) into `set_cloth` saves about 200 net, still short. |
| C (judge-facing upgrade) | The drape service's **MCP endpoint** in the front agent's `tools` (runtime-native, appears as `mcp_drape`). The server lists **one** terse tool, `drape {ref, render?}`, about 230 characters. `ref` is the piece's `blender.ref` from `get_studio_state` | +~231 → ~15,838 | +0 | **No**, unless about 140 characters are cut. The founder would have to approve that cut. Served **same-site** (a Pages `_worker.js` route `/mcp/drape` proxying to the gateway), it shows no consent card, because the runtime skips cards for same-site services. |

**Option A in full.** `make_design` and `change_outfit` results, which are not part of the first call, already return the state. The state now carries `blender: {status: "draping", etaS: 60}` per piece. The model reports it under the existing grounding rule ("Report the values in the result"). `set_preview {render: true, shot: "three"}` queues a Blender photo and returns `{render: {status: "queued", etaS: 40}}` at once. When the photo lands, the Lookbook shows it. The call budget (`max_steps` 12) is untouched: one tool call at most, and no polling by the model.

### 5.2 Agent to agent, for the Open Agentic Web judges

The drape service is a **public agent with a manifest**, not a hidden backend:
- `GET {service}/.well-known/agent-card.json` (A2A-style card): name "SZUGAR Drape Agent", what it does, skills `drape_pattern`, `render_look`, `drape_status`, `list_library`, the input schema URLs, rate limits, privacy statement, **auth: none (public, rate-limited)**, and the contact page from `links.json`.
- `POST {service}/mcp`: streamable HTTP MCP (protocol 2025-06-18, the version `runtime/mcp.js` speaks) exposing the same skills. Any agent can drape a pattern written in the SZUGAR Fit Standard. **The partner designer sites** (Pipacs, Kavics) can drape their collective pieces through it. That is the franchise idea from the brand plan, working between agents: every designer's piece gets the same Blender drape and zips onto the same rings.
- **The trace a judge sees**, for "Show it as a studio photo": `website_set_preview {render: true}` → page → **SZUGAR Drape Agent** `render_look` → `{status: queued}` → the photo appears in the Lookbook. With option C the Studio agent calls `mcp_drape` itself, which shows as a direct agent-to-agent hop in the runtime's trace view.
- The Studio's `agent-mcp.json` today says that a public MCP facade "requires an application host". The gateway *is* such a host, so the Studio's own MCP facade could later be served there. That is optional and out of scope for v1.

---

## 6. Security and abuse

- **No keys in the client.** The visitor's model key stays between the browser and their router, as now. The drape service never sees it. Service secrets (the worker shared secret, the Turnstile secret, R2) live only in Worker secrets. The browser holds the **public** Turnstile site key and the service URL, nothing else.
- **Who may call.**
  - Browsers: CORS allowlist from `deploy/origins.json` (live plus `*.szugar-studio.pages.dev` previews), plus an invisible Turnstile token on every POST.
  - Agents through the agent card or MCP: anonymous, with a stricter quota, and catalogue or library reads free.
- **Rate limits** (proposals):
  - New drapes: 6 per IP per hour and 20 per IP per day.
  - Renders: 4 per IP per hour.
  - A global daily cap of **300 sims** as a cost kill switch. Over the cap the service answers `503 busy` and the page falls back.
  - Queue depth at most 20. GETs of existing keys are unlimited, because they are edge-cached.
- **Size and shape limits** are enforced in the browser *and* again at the gateway: body ≤ 256 KB; at most 4 pieces, 16 panels per piece, 600 points per outline, 80 seams, 6 context keys; every number finite and in range; `additionalProperties: false` everywhere; strings by pattern; no URLs, paths or code accepted from clients.
- **The worker builds scenes from data only.** It never `eval`s and never loads a client file. Each job runs in a subprocess with CPU 240 s, memory 3 GB, no network (enforced by the container), and a temporary directory deleted afterwards. The output GLB must be ≤ 2 MB, and is checked again by parsing.
- **Privacy:**
  - Measurements are sent only after consent, rounded to 0.5 cm.
  - Nothing that identifies the visitor is sent.
  - IPs live only in the rate-limit window (one day).
  - Made-to-measure drapes expire after 30 days.
  - The consent text says exactly this.
  - In line with the founder's CYP essay, the assistant does not push this feature. It offers it when it helps.

---

## 7. Test plan

### 7.1 Unit tests (node --test, no network, no Blender)

| Test file | What it proves |
|---|---|
| `studio/tests/drape-key.test.mjs` | Same request with keys in another order → same key. A change of 0.04 cm in a point → same key (rounding); 0.6 cm → different. The engine string is part of the key. Library and live keys agree on a fixture. The browser (WebCrypto) and Node give the same digest. |
| `studio/tests/drape-pattern.test.mjs` | For each of the 9 capsule pieces and the 12 sleeves: the request validates against the JSON schema; every edge is seamed, open (hem, neck) or a join; join ring lengths equal `JOINS[*].circumferenceForBand` ± 0.5 cm; consent declined → `figure` is `{band}` only and **no measurement key appears anywhere in the body**; limits are refused before sending. |
| `studio/tests/drape-service.test.mjs` | A **FakeDrapeService** (an in-process HTTP server on 127.0.0.1:0, serving canned GLBs from `tests/fixtures/drapes/`) covers these cases: GET hit → no POST; miss → 202 → SSE progress → done → `addDrape` called once; no EventSource → polling with back-off; timeout at 180 s (fake clock) → fallback label; 429 with Retry-After → no retry before it; 503 → fallback; a corrupt GLB → fallback with a console warning only; design changes mid-job → aborted, the late result cached but not shown; **no url configured → `fetch` never called** (asserted with a spy). |
| `studio/tests/drape-library.test.mjs` | A fixture library.json plus 2 GLBs: the override returns null until loaded, then the parts; join rings snap ≤ 0.3 cm; the body bind on the bake figure is the identity (≤ 0.01 cm); on a +4 cm body, clearance ≥ 0.3 cm and no vertex inside; reverse swaps the material only (geometry unchanged); shelf preload asks only for the pieces `canAttach` accepts; the LRU evicts. |
| `studio/tests/prepared-drape.test.mjs` (existing) | Unchanged and green after the `drape-core.js` extraction. |
| `studio/tests/agentified.test.mjs` | New ledger row `["set_preview render (Blender photo)", 68]`; margin ≥ 300 and instructions ≤ 4,950 still asserted; `set_preview {render:true}` returns `queued` without waiting; the scripted model reads `blender.status` from a `make_design` result. |
| `studio/tests/assemble-actions.test.mjs` (extend) | attach, swap, reverse, undo with library pieces loaded: same results and messages as today, `rendering: "blender"`. |
| `services/drape/gateway/test/gateway.test.mjs` | `handle(request, env)` with fake R2, rate-limit and Turnstile objects: CORS refusal, schema refusals (each limit), key mismatch 409, hit served from R2, miss forwarded with the shared secret, quota 429, global cap 503. |
| `services/drape/worker/test_panels.py` (bpy venv) | Triangulation keeps the outline within 0.05 cm; sewing pairs have equal lengths ± 1 %; ring pins land on the canonical ring. |
| `scripts/tests/set-origins.test.mjs` (extend) | `drape` is written per profile; the local drape URL is allowed only in the local profile. |

### 7.2 Gates for every baked or live drape (from the Lode bake)

No vertex inside the body or base. Clearance ≥ 0.3 cm (body) and ≥ 0.15 cm (base). p95 stretch ≤ 1.02 below the seam band and ≤ 1.12 in it. Join-ring mismatch ≤ 0.3 cm. Triangles 4–9k. GLB ≤ 400 KB. A preview-quality sim ≤ 120 s per piece on 4 cores. A live result that fails a gate is **not shown**; the fallback stands and the failure is logged.

### 7.3 One real end-to-end run, locally

```bash
# 1. the worker (serves the gateway API itself in local mode)
/home/user/hackathon-ideas/scratch/bpy-venv/bin/python -I services/drape/worker/server.py \
  --port 8790 --cache scratch/drape-live-cache --cors http://127.0.0.1:8080 --local
# 2. the studio, as the README serves it
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
# 3. the browser run (Playwright, like scripts/render-*.cjs)
node scripts/drape-e2e.cjs --url "http://127.0.0.1:8080/?sample=capsule&drape=http://127.0.0.1:8790"
```

`drape-e2e.cjs` steps:
1. Load the capsule sample, tee and mini. Assert both pieces come from the **library** (no POST, `rendering: "blender"`), with a screenshot.
2. Make a new cut through the page API, as the assistant would: `makeDesign` edit, midi length → `skirt.length: "maxi"`, `silhouette: "a-line"`. Assert the chip reads "Draping in Blender…" within 0.5 s and the procedural preview is visible.
3. Wait for SSE `done` (≤ 240 s). Assert the GLB was fetched, the gates are in `meta.qa`, the piece's rendering is `blender`, and the ring mismatch is ≤ 0.3 cm. Take a before/after screenshot.
4. Reload and repeat step 2. Assert a **cache hit**: a GET 200, no POST, and the drape shown in < 1 s.
5. `set_preview {render: true, shot: "three"}` through `SiteActions.tools(page)`. Assert it returns `queued` at once and a WebP lands in the Lookbook within 90 s.
6. Stop the worker and make another cut. Assert the fallback label and that the page still works.
7. Record the timings in `scratch/hero/capsule/blender-live/e2e-<date>.json`, with screenshots beside it.

---

## 8. Build order (5 weeks to 11 Jan)

| Week | Work | Shows |
|---|---|---|
| 1, 4–11 Dec | Method B result in. `drape-key`, `drape-pattern` (+ tests), `drape-core` extraction, the garment-mesh hook, `drape-library`. Bake the capsule (8 pieces + 8 sleeves) on **band A only**. | The sample figure wears **Blender-made pieces**, assembled live. This is the first answer to "plasticky". |
| 2, 12–18 Dec | `services/drape/worker` (server, job, render), `drape-service.js` with the fake-service tests, the local end-to-end run. Bands B and C. Look parity (AO, normals, HDR). | A new cut drapes in Blender about a minute later, locally. |
| 3, 19–25 Dec | Body bind (made to measure), `set_preview render`, Lookbook photos, consent card, labels. Three-quarter sleeves if approved. | Made to measure looks right. The assistant asks Blender for a photo. |
| 4, 26 Dec–1 Jan | Gateway Worker + R2 + rate limits + Turnstile; the worker hosted (founder's choice); the agent card + MCP; the deploy job. | Live on the real site. Other agents can call the Drape Agent. |
| 5, 2–8 Jan | Bands D–F if time allows. Option C only if a cut is approved. Polish, demo video. Freeze 9 Jan. | The submission. |

Risks:
- Method B may not drape every piece cleanly. **Mitigation:** the library can be baked with per-kind scripts in the style of `drape_wrap.py` even if the general recipe is late, and the live layer then covers only kinds that pass the gates.
- The worker host is down during judging. **Mitigation:** the library covers the whole catalogue, and the fallback is honest.
- Sim time over 2 min. **Mitigation:** preview quality, then a final-quality refinement in the background.

---

## 9. Decisions for the founder

1. **Where Blender runs for the live layer:** your own computer or this dev box behind a tunnel (free, only while it is on); a small always-on server (about €10–30 a month); or a scale-to-zero container host (check limits and price first).
2. **Measurements leaving the browser:** is the consent card in §3.1 acceptable? Without consent, live drapes use the nearest standard figure.
3. **Sleeve collection:** 8 sleeves (elbow and wrist, the Standard today) or 12 (adding three-quarter, a Fit Standard change)?
4. **Agent tool:** option A (fits the budget today, no cuts), or option C (the Studio agent calls the Blender agent directly over MCP), which needs about 140 characters cut from the existing tools. You would choose the cut.
5. **Figures for the hackathon:** bands A–C (UK 4–14) first, D–F if time allows. Do you agree?
6. **A daily cost cap** for the live service (proposed: 300 drapes a day, then fall back).
