# Lode dependency map (scout, 4 Dec 2026)

Scope: `feature/hero-puzzleware` at `a1181d7` (Wave 3), commits `9dda4b1..a1181d7` (waves 1-3), plus
waves 4-6 of `scratch/hero/BUILD.md` not yet built. Working tree was clean when read. Read only; nothing
in the repo was changed.

Why it matters: the founder dropped the chrome/futuristic hero ("Lode": silver one-shoulder bodice,
silver mini base with a curved split-ring wrap zip, a reversible silver/graphite wrap gathered at one
hip under a branching "Vein" clasp, Blender drapes). She now wants a neat everyday capsule wardrobe:
a few puzzle pieces that assemble into many garments.

**Main finding.** The six-kind Fit Standard that was already there before Lode *is* the capsule:
`bodice` + `sleeve` (tank / tee / long sleeve), `skirt-base` + `skirt-length` (mini / knee / midi / maxi),
`shorts-base` + `trouser-leg` (shorts / knee / ankle trousers), and `WAIST_LAP` (v0.2) for top + skirt =
dress. Lode added one extra kind (`wrap-extension`) and one extra join (`wrap-zip`). Nearly all of the
Lode-specific code sits around that kind and join. The assembly engine, saved looks, the
one-workspace creator, Ask, the partner sites and the tokens are kind-generic. A few call sites
hard-code `"wrap-extension"`, and they need to be made general.

Legend: **REPLACE** = Lode-only; delete, or swap for capsule content. **ADAPT** = generic
mechanism with Lode wording, data or special cases that must be made general. **KEEP** = keeps its
value with any hero.

---

## 1. REPLACE (Lode-only)

### 1.1 Lode data and drafting
| File | What is Lode in it |
|---|---|
| `studio/js/hero.js` (116 lines, new in 1C) | All of it: `COVERED_RIGHT`, `LODE_DESIGN`/`_JSON`, `LODE_MINI_DESIGN`, `LODE_PIECES` (bodice, mini base, wrap, Vein clasp), `LODE_SHELF` (wrap, wrap deep, wrap right hip), `SAMPLE_BRIEF`, `LOOK_LINE`, `NOTES` (afterCreate, afterAttach, claspJoins, gatherMoved, deepest, patternsOnly...), `LODE_EDITS` (moveGather, deepen), `drapeKey()`. The C4 *shape* (design JSON + pieces + shelf + sample brief + notes) is the template for a `capsule.js`. `BRIEF_PLACEHOLDER` and `SAMPLE_FIGURE` are generic: move them. |
| `studio/js/garments/wrap.js` (250, new) | `draftWrap`: cone panel with 7° flare, pleat zone, pick-ups, `exportOutline()`. |
| `studio/js/garments/skirt.js` | `WRAP_ZIP_DEFAULTS` (~l.196-210: entry zip 19 cm, flap 1.2, post 2.5, tongue), `wrapZipLine()` (~l.243), `lodeBase()` (~l.359-530: base cut along the zip line, flap, tongue, post, eyelet marks), the mirroring. **Keep** the l.969 gather fix (`gather-fit.test`) and possibly the lip hem (`hemLipCm`) as a "finished mini hem". |
| `studio/js/garments/index.js` | `MODULES['wrap-extension']`, the `draftWrap` registration, `DESIGN_KINDS` adding the wrap, `MISSING['wrap-zip']` ("Add the Lode mini base first"), the wrap-zip branch of the join check (~l.182-201). **Keep** `KINDS` as an explicit frozen list of six (the budget guard). |
| `standard/szugar-fit-standard.js` + 3 byte-identical copies (`studio/js/standard.js`, `designers/{pipacs,kavics}/js/standard.js`) | `JOINS["wrap-zip"]` (sided, halves, split-ring `fastening` text), `skirt-base.optionalJoins:["wrap-zip"]`, `MODULE_KINDS["wrap-extension"]`, the sided-join branch in `canJoin` (code `side`). The `fastening` string is published on the partner Fit Standard pages via `renderStandard()`, and the partner join enum gained "wrap-zip" (+11 chars). **Keep** `WAIST_LAP` (the dress join), `ADJUSTERS`, bands, the other joins and `STANDARD_VERSION` (bump if the wrap is dropped). |
| `studio/js/design-spec.js` (34 hits) | Vocabulary: kind `wrap-extension` with `CUT_FIELDS ["gather","clasp"]` (gather.side/fullness, clasp branch/none), skirt-base cut `wrapZip`/`hemLip` and the clamp message, `BORROW_INTO` hardware/drape (clasp). **Keep** `finish`, `edges: clean/contrast`, `reversible`, `unsupportedWarning` and `COLOUR_IDS`. |
| `studio/tests/fixtures/design/ready-skirt-base.json` | Has wrapZip/clasp lines (28 hits), regenerated with the drafter. |
| `scratch/hero/patterns/{base,wrap}-band-{A..F}.svg` | Lode base and wrap patterns (scratch only). |

### 1.2 Lode geometry and stage glue
| File | Lode-only parts |
|---|---|
| `studio/js/garment-mesh.js` (5,420 lines, 52 hits) | `wrapZipOnBase()` (~l.1591-1707: split-ring `joinRings['wrap-zip']`, the `wrap-zip-flap`/`-tongue` parts, anchors `wrap-zip-low`/`clasp-post`, claspFrame, explode), the clasp post plate (~l.1710), `addVeinClasp()` (~l.1724), the skirt-base hookup (~l.1912-1950: WZ, entry-zip stitch, `trims.clasp`, `wrapZip`/`anchors`/`explode` outputs), the wrap-zip girths (~l.1814), `wrapFit()` (~l.1119/1162), `buildWrapProcedural()` + eyelet tabs (~l.3834-3970), `DEFAULT_KIND_BUILDERS['wrap-extension']`, `wornDrafts` wrap logic (~l.4063-4074), the wrap branch of `fitContexts` (~l.4188), `mctx.wrapBase` (~l.5121), and keeping `clasp` in `luxeFinish` (~l.4377). **Keep**: `registerBuilder()` (a generic hook), the clean rolled edge, the lip hem, the one-shoulder topEdge (from the earlier design-agent round), all 1B luxe geometry, and the anchors/explode *fields* as a mechanism. |
| `studio/js/preview3d.js` | `WRAP_STILL` and the motion lock while a wrap is worn (~l.112, 1379-1381), the `clasp` mirror material (~l.818-819), `clasp` in `MATTE_TRIMS`, the one-faced comment. **Keep** the whole C1 stage API (setPreview display/material/light/shot, setModuleFace, highlight, showJoins, generic `join:<id>` anchors at ~l.1640-1664, onPick, snapshot, the uid-diffed setOutfit). |

### 1.3 Blender drape pipeline and assets (3A, all Lode)
- `scripts/drape/*`: `drape_wrap.py` (583), `make_clasp.py`, `make_refs.py`, `export-body.mjs`, `manifest.mjs`, `quantize.mjs`, `check.mjs`, `render_qa.py`, `render-qa.sh`, `run.sh`, `sheet.py`, `cfg/{left,right}-{shallow,deep}.json`, `package.json`/`package-lock.json`.
- `studio/media/hero/drapes.json` (1,426 lines, C9 manifest), `studio/media/hero/drapes/wrap-{A,B}-{left,right}-shallow.*.glb` (4 × ~122 KB), `studio/media/hero/clasp.5f57ab4a.glb`.
- `scripts/tests/drape-hash.test.mjs` and `drape-manifest.test.mjs`. **Blocker:** drape-hash fails on *any* change to the mannequin, the bodice or the mini base. It has to go before the figure is made medium-build or the garments are retuned.
- `docs/hero/drape/*` (README, contact/sheet/finished/reversed/mini/shallow-deep jpgs, contact-stats.json).
- `docs/hero/refs/branch-object.png` and `hip-drape-study.png`: project-owned Blender references made for the photo-role cases (branching clasp, hip drape), Lode-themed.

### 1.4 Home stills and Lode copy on pages
- `studio/media/hero/stills/lode-{wrap-front,mini,wrap,reversed}-{400,780,1200}.{avif,webp}` (24 files) + `stills.json`; the generator is `scripts/render-hero-stills.cjs` (3C, 20 Lode hits). The renderer is reusable but its shot list is Lode.
- `studio/index.html`: the l.14 preload of `lode-wrap-front`; the home hero picture + alt text (l.51-56); the How-it-works teaser strip (l.75-77) and the `#how` view frames (l.493-497), both "Mini · Zip on the wrap · Same wrap, second face"; `#see-clasp` and `#show-joins` toolbar buttons (l.133). The H1 "Design a look. Change how it's worn." and the `?sample=hero#create` actions are generic (rename `hero` → e.g. `capsule`, keeping `?sample=1` as the alias).
- `studio/css/home.css`: layout generic; comment "so silver never sits on ivory".

### 1.5 Assistant content (3B data, Lode)
- `studio/samples/hero-walkthrough.json`: intents `undo, save, open, move-and-deepen, move-gather, swap, deepen, reverse, remove, attach, colour`. Gather/deepen/swap-to-deep/right-hip are Lode-only. Undo, save, open, reverse, remove, attach and colour are reusable with new reply text.
- `studio/js/sample-walkthrough.js`: the wrap helpers `wornWrap`, `wrapSide`, `wrapFullness`, `shelfWrap` (matches "Lode wrap" by name, ~l.83-112), `ensureWrap`/`needsWrap`, the `gather` handler with the `wrapIndex/baseIndex` patches (~l.147-199). The engine (`createSample`, `say`, `fill`, `sideFrom`, `loadData`, the SiteActions.tools drive and the "Prepared example" label) is KEEP.

### 1.6 Lode tests (delete, or rewrite for the capsule)
- Pure Lode: `studio/tests/hero-spec.test.mjs` (9), `hero-mesh.test.mjs` (7), `standard-wrap.test.mjs` (5), `scripts/tests/drape-hash` (2) and `drape-manifest`.
- Generic engine but Lode fixtures, to rewrite on capsule pieces: `assembly.test.mjs` (10 tests, 78 Lode lines, only 3 lines on other kinds), `saved-looks` (6), `assemble-actions` (7), `sample-walkthrough` (10), `pieces-panel` (12), `stage-api` (the wrap anchor/edge-band/clasp cases), `creator-browser` (8; the sample route attach/reverse/remove), `design-ui` and `collection` (the Lode still and home cases), `skills-pack` (topic count 27), `design-spec` (5 wrap lines), `luxe-geometry` (3), `garments-outfit` (1).
- Partner `designers/{_template,pipacs,kavics}/tests/shop.cases.mjs` (2 lines: iterate the shop `KINDS`, expect "0.2").
- Per BUILD §0 #6, every deleted test must be listed in `docs/hero/CHANGES.md` (6A).

### 1.7 Evidence and scratch (Lode)
- `scratch/hero/evidence/1A`, `2A` (Lode geometry shots), `scratch/hero/understand/{drape,trace,compare}` (Lode drape studies; `critic.json` is mostly Lode corrections).
- `docs/hero/baseline/*` + `scripts/evidence/shots.json` + `render-baseline.cjs`: the "old baseline" for Lode comparisons (main's loose-draped skirt with a wrap). It is a generic before/after harness: keep it, but pick a capsule-relevant baseline look.

---

## 2. ADAPT (generic mechanism, Lode special cases)

| File / function | What to change |
|---|---|
| `studio/js/assembly.js` `canAttach` | The order slot → missing-join → side → band → occupied → renderer → place is generic, and `BASE_OF`/`JOIN_OF` already map sleeve, skirt-length and trouser-leg. Lode-only: the wrap entries, `wrapSide`/`zipSide`, the `side` and `missing-join` checks, the wrap-vs-skirt-length `renderer` rule, and `baseName: "mini"`. A capsule could add a **waist-lap attach** (bodice + skirt base = dress) as a join op. Today the two bases just sit in slots top/lower, and `WAIST_LAP` is not an assembly join. |
| `studio/js/copy.js` | Generic engine strings, but REFUSE words are wrap-phrased (`slot` "Add the Lode mini base first", `side`, `missing-join`, `band` defaults "wrap zip"/"mini", `occupied`/`renderer` wrap lines, `remove`/`firstReverse` for wrap via `NOTES`), `SAMPLE.help` (attach/reverse wrap, move gather, deepen), `SAMPLE.lookName "Lode"`, `joinWhere('wrap-zip')`, the face naming comment ("Silver face"). Imports `NOTES, SAMPLE_BRIEF` from hero.js. |
| `studio/js/app.js` (2,669) | Imports `LODE_MINI_DESIGN, LODE_DESIGN, LODE_PIECES, LODE_SHELF, SAMPLE_BRIEF, SAMPLE_FIGURE, NOTES`. Wrap special cases: `BASE_OF`/`SLOT_OF` wrap entries (l.59-60), canAttachHere wrap filter (l.289-306), `renderingFor` (wrap = "simplified", l.2230), `piecesInLook` hero detail/hardware via `LODE_PIECES` and wrap-only `edits` (l.2394-2421), `loadSample("hero")` (l.2442-2470: builds Lode mini + 3-wrap shelf), `editPiece` (wrap gather/fullness only, l.2487-2540), snapshot `sample.id === "hero"`, origin "hero". Engine KEEP: `assemble`, `attachPiece/removePiece/swapPiece/reversePiece/undoAssembly/saveLook/openLook`, `availableRows`, `status`, uids, `faceOut`, the assembly undo stack, `page.available` shelf. Known wave-3 bug to carry: app.js recut drops `reversible:false`. |
| `studio/js/view.js` | `renderHotspot` / `placeHotspot` ("Wrap attaches here", `wrap-zip-low`/`join:wrap-zip` anchor, l.1078-1101): generalise to any `ok` shelf piece's `join:<id>` anchor. `afterAssembly` Compare labels "With the wrap"/"Wrap reversed" (l.1114-1121). The See-the-clasp chip, `claspRow`, `notes.claspJoins` and the hero.js NOTES import (l.884-949, 1061-1062). `?sample=hero` (l.244-258). Generic: the toolbar, Matte/Finished, Compare via snapshot, `onCreated` matte-first. |
| `studio/js/pieces-panel.js` | Rows, Can attach, actions and footer are generic. The edit handler reselects the `wrap-extension` (l.315). Example strings say "Lode wrap · Graphite face". |
| `studio/js/design-dock.js` | `loadSample("hero")`, hero.js `SAMPLE_BRIEF` import (l.142, 205, 269). Otherwise generic (brief block, inline Create button, sample/live/no-provider paths). |
| `studio/js/look-card.js`, `looks.js` | Comments only ("Lode mini", one-faced Lode). |
| `studio/site-actions.js` | `change_outfit` wearing verbs, `WEARING_FIELDS`, `set_preview` shot/material: KEEP (kind-generic). `DESIGNED_PRESETS` (the six old looks) feeds the `PRESET_IDS` enum, which is budget-sensitive. Its description text is wrap-agnostic already. |
| `studio/szugar_studio.hocon` (+ `.network.json`, build_network outputs) | l.116 wearing line generic. Example prompt l.16 "asymmetric wrap maxi with one bare shoulder" and the "Designing" lines need capsule examples. Hard limits: instructions ≤ 4,940 (4,931 now), first-call margin ≥ 300 (361 now). |
| `studio/js/design-notes.js` | The `puzzleware` guide text (l.64: gather.side, wrapZip, deepen) and the `PUZZLEWARE` regex (l.95: lode, clasp, gather, deepen) need to become capsule wording (sleeves on/off, lengths, dress = join at waist). The topic mechanism is KEEP. |
| `studio/skills/knowledge/26-puzzleware.md` + `topics.json` | Styling-vs-design rule, side-conversion rule, one-face rule and photo roles are KEEP. The wrap/gather/deepen/Lode lines change. `npm run build:skills`. |
| `studio/js/lookbook-plan.js` | 4A was to add a Lode lookbook (full / back / clasp close-up). Do a capsule lookbook instead. |
| `scripts/render-hero-stills.cjs` | Keep the renderer; replace the Lode shot list with capsule stills (piece flat-lay plus N assembled garments). |
| `designers/{pipacs,kavics}/catalogue.json` + `brand/pieces/*.webp` (rendered by `scripts/render-pieces.cjs`) | Already use only the six capsule kinds, but the data is old Chrome-line style: "Liquid chrome/thorn" prints, "Pearl holo", "Mercury satin", gauntlet/parachute/bell shapes, signal red/lilac/ice reverses. Re-cut them as everyday capsule pieces in neutrals, edit through `designers/_template` + per-site data, then `node designers/sync.mjs`. `theme.css` per site carries the poppy/gold mark fill. |
| `fabric-shop/js/catalog.js` | Generic shop; data includes holo PU, chrome-foil satin, "Liquid chrome", lilac/ice shot silver. Lean it towards everyday cloths (wool crepe, cotton poplin, jersey, denim, satin back crepe). `index.html` l.62 `chip-lame` uses `swatch--chrome`. |
| `studio/js/config.js` FACE_COLOURS (11, test-locked at 11 in `presets.test.mjs:69`; `COLOUR_IDS` in the agent enum) | Silver, ice, lilac, signal and ember carry the Chrome line. A capsule palette can be drawn from existing ids (black, pearl, graphite, gunmetal, caramel, plus oxblood as the one accent), so the enum and ledger stay unchanged. Changing ids or the count costs budget and test edits. `STUDIO_FACES` per look as well. |
| `studio/js/chrome-prints.js` | Prints `thorn, flow, chrome, holo, relief` (old style). The finish machinery (`FINISHES`, `drawFinish`, `finishTextures`) is generic. Hide or retire the futuristic prints from capsule looks. |
| `studio/js/display-figure.js` | `DISPLAY_FIGURE` 175/87/65/93 is slim (about UK 8). The founder wants medium build, not skinny. The `standard` surface `#e6ddcf` is cream, and the founder wants medium-toned (the wave-3 log already flags it for 5A). Changing the figure touches `luxe-geometry`, the 7 starter-dependent tests (§1 #15) and drape-hash (delete that one first). |
| `studio/css/base.css` (3 identical copies), `studio/styles.css`, `css/create.css` | Tokens are generic (ivory ground, ink, DM Sans). `--silver` is used as the selection ring and swatch colour (create.css l.71, 75, 164-165), and `--chrome` is an alias token (styles.css l.25). Rename to a neutral "selected" token if silver should vanish. Stage field `#CFC9BF→#B9B2A7` is generic. |
| `studio/collection/*`, `scripts/build-collection.mjs`, `collection-template.html`, `studio/media/looks/*` | The engine is generic (3C ivory/DM Sans redesign). The content is the six old looks, see §4. |
| `docs/brand.md` (34 chrome/silver hits), `README.md`, `PLAN.md`, `docs/DEVELOPMENT_TIMELINE.md` | 4C/6A rewrite. The timeline stays history. |

---

## 3. KEEP (keeps its value with a capsule hero)

- **UX redesign (BRIEF-UX, still valid):** `studio/js/views.js` (hash router `#home/#create/#how`, panels `#fit/#make/#compatible`, aliases, focus and titles), the one-workspace Create markup in `studio/index.html`, `css/create.css`, `js/panels.js` (Fit to me, Make this look, Find compatible pieces), `js/pieces-panel.js` (generic rows, Can attach with reasons, Undo · Save look · Compare), `js/look-card.js`, the lazy boot of `app.js`, the phone layout (stage 50svh/28svh, no action bar), `steps-bar.js` removal, `js/design-dock.js` brief block.
- **Ask sheet (2D):** the five identical `ux.js` (`studio/js/ux.js`, `designers/{_template,pipacs,kavics}/js/ux.js`, `fabric-shop/js/ux.js`), `js/ask-panel.js` (lazy runtime, `window.SZUGAR_ASK`), `css/ask.css`, `studio/site.js`; `ux-kit.test.mjs`.
- **Assembly / saved looks engine (2B):** `assembly.js` verbs/`VERB_FIELDS`/`CODES`/`readSaved`/`writeSaved` (`szugar.saved.v1`, ≤12, never photos)/`pushUndo`/`attachedTo`/`savedModule`; `keep.js` snapshot (`available`, `faceOut`, undo); `references.js` photo `role`; `page.assemble` and page API C6; per-piece `faceOut` + `setModuleFace`.
- **Agent tools (3B):** `change_outfit` wearing verbs routed through `page.assemble`, `set_preview` shot/material, the budget sheet discipline, the walkthrough engine (no-key prepared example). The agentic-web showpiece ("assistant assembles outfits from pieces") rides on this unchanged.
- **Stage (1A/1B):** `preview3d.js` stage API C1, `luxe-studio.js`, `luxe-materials.js`, `finishes.js` (matte, satin, duchess, crepe, leather...; drop `lame` if unused), `mannequin.js`, the 1B luxe garment geometry and `mesh-cuts.js`, `stage-api` helpers, the Matte/Finished toggle, Compare snapshots.
- **Fit Standard 0.1 kinds + v0.2 `WAIST_LAP`, `ADJUSTERS`, bands, `KINDS` explicit list,** gather fix (`gather-fit.test`).
- **Partner sites (3D):** `designers/_template` (card grid, arrival bar "From your Studio look · band A · Back to my look", C8 `?from=studio&band=&kind=&back=`), `designers/sync.mjs`, `scripts/render-pieces.cjs` (renderer); only catalogue data/renders change.
- **The Remnant Room (3E):** first view, chips, Bag wording, Add both, Ask sheet, `fabric-shop/bridge/*`, hocon; only catalogue data leans everyday.
- **Tokens / DM Sans (1D):** three identical `css/base.css`, DM Sans 400/500/600 + OFL in all `fonts/`, `base-css.test`, flat ivory `#F6F2EA`.
- **Deploy previews (0B):** `.github/workflows/deploy.yml`, `deploy/DEPLOY.md`, per-branch preview origins; `docs/hero/before/*` (UX before shots), `docs/hero/brand-hashes.txt`, `scripts/evidence/*` harness.
- **BUILD process:** §0 invariants (standard/ux identity, runtime untouched, budgets, ref-hash check, brand hashes), §8 wave close, §9 worktrees/checkpoints, §10 preview decision.

---

## 4. The old collection looks (Chrome line) and where they appear

Six designed looks + three legacy option-only outfits, all in `studio/js/config.js` `PRESETS` (l.~99-260):
- **ORBIT** (`orbit`, PRESETS[0], the page opens on it): chrome crop with funnel collar, bare shoulders, graphite gauntlets on armlets, black floor pencil skirt split 55 cm.
- **COMET**: short top with a sculpted tail hem, pearl reverse, black gauntlets, graphite column.
- **PLEAT STATIC**: ice square-neck long top over a holo box-pleated mini, lilac reverse, graphite gauntlets.
- **MERIDIAN**: oxblood high-neck mini column over a floor pencil skirt, open back, 40 cm slit.
- **HALF-MOON**: black diagonal one-shoulder top with an under-bust slot, signal-red maxi with six godets.
- **FAULT LINE**: signal-red wrap midi on a diagonal hem with a pearl reverse, black high-neck top.
- Legacy: `cargo-set`, `column`, `wide-legs` (options only, still accepted by `usePreset`).

Where they appear:
- `studio/site-actions.js` `DESIGNED_PRESETS` → `PRESET_IDS` (the `change_outfit preset` enum, so it counts in the agent call budget).
- `studio/collection/{index,orbit,comet,pleat-static,meridian,half-moon,fault-line}.html` (generated by `scripts/build-collection.mjs`, which has per-look construction lines e.g. l.30 fault-line, and `scripts/collection-template.html`).
- `studio/media/looks/<id>/*` stills + `studio/media/looks/stills.json` (from `scripts/render-stills.cjs`), `media/looks/moves`.
- `studio/index.html` l.82-85: home featured card "Orbit … a silver crop, bare shoulders and gauntlets zipped onto armlets" → `collection/orbit.html`.
- `STUDIO_FACES.orbit` etc. (config), `js/view.js` chips (l.142), `js/look-card.js` name casing.
- Tests: `presets.test` (29 refs: ORBIT at PRESETS[0], page opens on ORBIT l.203, FACE_COLOURS 11), `lookbook-plan` (27), `preview3d-design` (25), `design-page` (21), `collection` (11; detail stills ORBIT sleeve, COMET back hem, FAULT LINE wrap), `pieces-panel` (7), `design-agent` (5), `design-spec` (4), `views` (3), `design-ui` (2), `agentified` (1), `tests/helpers/silhouette.mjs`; partner `shop.cases.mjs`.
- Docs: `docs/brand.md`, `docs/DEVELOPMENT_TIMELINE.md`.
- BUILD §4 says "Collection stays six looks; the featured card is Orbit", and 3C acceptance says "ORBIT's construction is one sentence on orbit.html only".

A capsule could replace PRESETS with N assembled garments from one shared piece set, so the
collection becomes "one capsule, many garments". Keep the count and ids stable, or budget for the
`PRESET_IDS` enum change.

---

## 5. BUILD.md sections, by category

| BUILD section | Category |
|---|---|
| §0 Invariants | KEEP (wording of #13 "no new colour" and budgets still apply) |
| §1 Corrections | Lode-only: #1 split ring, #2 hip pleats, #3 clasp, #4 entry zip, #5 rolled edge to graphite, #6 post-Create note, #9 deepen vs swap, #10 bake vs colliders, #11 home stills need drape, #13 Lode finishes, #16 band-B bakes, #17 one-shoulder bodice. Generic: #7 camera never moves on assembly (KEEP; drop "See the clasp"), #8 honest sample loading, #12 explicit `KINDS`, #14 per-verb fields, #15 starter body = display figure, #18 no phone action bar, #19 four-site previews, #20 asset budgets (drop drape parts), #21, #22 strict schemas, #24, #25 refusal and privacy wording (ADAPT words). |
| §2 Lode (2.1-2.6) | REPLACE entirely (§2.1 wearer-left/right convention: KEEP if any piece is sided) |
| §3 Standard 0.2 | wrap-zip and wrap-extension: REPLACE; WAIST_LAP, hemLip: KEEP/ADAPT |
| §4 Conflicts resolved | Mostly KEEP (views, sample URL, 2-column creator, one assistant, toolbar, per-piece reverse, status labels, `page.assemble` by uid, DM Sans, partner params, ux.js). ADAPT: face labels "Silver/Graphite face" (become colour names), "Shallow · Deep", attach copy, "Lode in collection / featured Orbit". |
| §5 Contracts | C1 KEEP (edge band optional); C2 ADAPT; C2b REPLACE; C3 ADAPT (drop wrap vocab); C4 REPLACE (→ capsule.js); C5 REPLACE wrap parts (keep registerBuilder, generic anchors); C6 KEEP engine, ADAPT words and the `loadSample` id; C7 KEEP engine, REPLACE data; C8 KEEP; C9 REPLACE; C10 KEEP |
| §6 Ownership matrix | process KEEP; Lode rows obsolete |
| Wave 4 | **4A** prepared drape + Lode lookbook + `_headers` for drapes: REPLACE/drop (a capsule lookbook can reuse `lookbook-plan.js`). **4B** copy sweep: KEEP the package, retarget the copy (hero.js/copy.js strings). **4C** brand guide "Studio line": KEEP, but rewrite with no silver/chrome emphasis. |
| Wave 5 | **5A** garment and stage tuning: ADAPT (the capsule pieces' fit and clean lines, the medium-tone, medium-build figure; no re-bake rule once drapes are gone). **5B** UX fix-up, style rules, font cleanup (Unbounded/Space Grotesk/Source Code Pro removal): KEEP. |
| Wave 6 | **6A**: KEEP the UX-TASKS/keyboard/pairs/CHANGES/IMAGES/DEMO docs. REPLACE the Lode evidence rows of §11 (gathered hip comparisons, drape contact, shallow vs deep, clasp lookbook, gather before/after) with capsule evidence: the pieces → garments grid, an assembly sequence (tee → long sleeve → dress → trousers), save/reopen, a refusal (e.g. trouser legs on a skirt base: the `place` code), colour-only edit, the assistant assembling an outfit through the relay. |
| §11 evidence map | ADAPT (BRIEF-UX §7 half KEEP, BRIEF §9 half mostly Lode) |
| §12 90-second demo route | REPLACE (every step is Lode: wrap hotspot, Reverse just the wrap, See the clasp, three-way Compare) |
| §13 Risks | Lode rows (two-faced zip, geometry after bake, drape on visitor bodies, reversal toile) are obsolete; the rest KEEP |
| §14 Founder confirms | Lode-only, obsolete |

---

## 6. Hard constraints a capsule rework must respect
1. Agent budget: studio first call margin 361 (≥ 300 required), instructions 4,931 (≤ 4,940). The `change_outfit` enum, the `PRESET_IDS` enum and `COLOUR_IDS` all count. Prefer reusing ids.
2. `KINDS` stays the explicit six. Removing `wrap-extension` from `DESIGN_KINDS` and the standard shrinks the partner join enum (it frees 11 chars).
3. The four `standard.js` copies stay byte-identical, as do the five `ux.js` and three `base.css` copies. Run `node designers/sync.mjs` after template or standard edits.
4. Delete `drape-hash.test` together with the drapes before touching the figure or base geometry.
5. `FACE_COLOURS.length === 11` and `presets.test` "opens on ORBIT" lock the palette and the first look until they are rewritten.
6. Never edit `runtime/`; no founder images (ref hashes in `scratch/hero/ref-hashes.txt`).
