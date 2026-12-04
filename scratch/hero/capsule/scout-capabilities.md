# SZUGAR Studio: what the garment system can draw and assemble today (capsule scout)

Scouted 4 Dec 2026 on branch feature/hero-puzzleware at a1181d7 (Wave 3). Read only; nothing in the
main tree was changed. Probes were run in Node against `studio/js/garments/index.js` with the
display figure (bust 87, waist 65, hip 93, hipDepth 20, height 175). Probe scripts were scratch
files and are not kept here.

Status codes used below come from `studio/js/design-spec.js` READY:
**D** = drafted as a real pattern by the studio JS; **E** = drafted by the pattern engine once
measurements are entered; **C** = 3D concept only (rendered and labelled, pattern falls back to the
nearest base). "Easy / medium / hard" is the effort to change or add it.

---

## 0. Bottom line for a capsule

The system is already a capsule engine. It has **3 bases** (bodice, skirt base, shorts base) and
**3 zip-on extension kinds** (sleeves, skirt lengths, trouser legs). They join at **3 standard
zip lines** (sleeve, skirt length, trouser leg), plus the optional Lode wrap zip and the bodice
**waist lap** (snaps). Every piece is reversible by default (two faces), and the attach, remove,
swap, reverse, undo, save and open verbs exist for both the page buttons and the assistant.
Everyday shapes (crew, V, boat or square tee; straight long sleeve; knee pencil; A-line midi;
straight or column trousers; shorts) are all status **D**, and they render far more cleanly than the
sculpted presets did.

A probe of 20 everyday pieces (below) all drafted with no concept features, except a hip-length
top (C). The joins check out: band B sleeve 37 cm; band A skirt 104 cm; band A trouser leg 69 cm.

A capsule that works today with **zero code** (only make_design JSON and a shelf):

| Piece | Kind and cut | Status |
|---|---|---|
| Fitted tee (short cap sleeve built in) | bodice `{body:{length:'waist',fit:'fitted',closure:'back-zip'}, neck:{style:'crew'}, shoulder:{style:'set'}}` | D |
| Long sleeves | sleeve `{sleeve:{length:'wrist',profile:'straight'}}` | D |
| Elbow or three-quarter sleeves | sleeve `{sleeve:{length:'elbow' or 'three-quarter',profile:'straight'}}` | D |
| Tank (separate top, swaps into the top slot) | bodice `{..., neck:{style:'square'}, shoulder:{style:'none'}}`; it has no sleeve join | D |
| Mini (skirt base alone, 30 cm) | skirt-base `{}` or with `pleats` / `slits` | D |
| Knee pencil length | skirt-length `{skirt:{length:'knee',silhouette:'pencil'}}` | D |
| Midi A-line / maxi straight lengths | skirt-length `{skirt:{length:'midi',silhouette:'a-line'}}` etc. | D |
| Shorts (base alone; leg opening 6 cm below the crotch) | shorts-base `{}` | D |
| Knee legs (bermuda) / ankle straight legs (trousers) | trouser-leg `{leg:{length:'knee' or 'ankle',silhouette:'straight',crease:true}}` | D |
| "Dress" | bodice with `body.waistLap:true` (waist length) + skirt base + length in the same colour | D/A2 |

So 2 tops + 2 sleeve pairs + 1 skirt base + 2 lengths + 1 shorts base + 2 leg pairs = **10
pieces**. Those give at least 3 top states x (mini, knee, midi, shorts, bermuda, trousers) x 2 faces,
plus dresses. Example: 1 tee + 2 sleeve sets = tee / elbow-sleeve top / long-sleeve top;
1 skirt base + 2 lengths = 3 skirts; 1 shorts base + 2 legs = 3 bottoms.

Hard limits that shape the concept:
1. **There is no tank-to-tee by zip.** The sleeve join exists only on a bodice with a cap or set
   shoulder (it ends 10 cm below the shoulder point), or on armlets. A sleeveless bodice has no join.
   The working move is tee + zip-on sleeves; a tank is a separate top.
2. **There is only one shorts length** (6 cm inseam, fixed by the standard). Longer shorts = knee legs.
3. **The skirt base is always a 30 cm mini.** Longer skirts are always base + length, with a visible
   seam at 30 cm below the waist. Luxe display hides the zip and band, but the silhouette shows it.
4. **There is no true waist zip between top and skirt.** A "dress" is a bodice lapping the waistband
   with 4 snaps.
5. **The tops are woven, close-fitting bodices** with side lacing and a CF or back zip. A "tee" is a
   woven fitted top in a knit-looking finish, not a jersey pattern.

---

## 1. Garment types and parameters per drafter

Registry: `studio/js/garments/index.js` `MODULES`, `KINDS` (6 Standard kinds), `DESIGN_KINDS`
(+ `wrap-extension`), `DRAFTERS`, `draftModule(kind, input)`, `draftOutfit(modules, ctx)`.
There are two input paths:
- **Standard options** (legacy, and the `change_outfit add/update` verbs): bodice `neckline`
  square|boat|high|v; sleeve `length` elbow|wrist, `shape` straight|bell|bishop|puff; skirt-length
  `length` knee|midi|maxi, `shape` straight|a-line|flared; trouser-leg `length` knee|ankle,
  `shape` straight|wide|flared|balloon; the bases take no options.
- **Design cut** (make_design, the richer path): `design-spec.js` `VOCAB`, `CUT_FIELDS`, `READY`,
  `resolveCut`, `deriveOptions`.

### Bodice: `garments/bodice.js` `draftBodice` (block: Aldrich close-fitting bodice)
Cut fields: body, neck, shoulder, hem, asym, wrap, cutouts.
- `body.length`: crop D, underbust D, waist D (default), **hip C, tunic C, mini C**.
  bodice.js drafts double-ended darts to the hip, but READY still marks hip and longer as C
  "until a toile is checked".
- `body.fit` (all D): bodycon (ease bust 4 / waist 3 / hip 4), **fitted** (8/5/6, default), relaxed
  (14/14/12, boxiness 0.3), oversized (24/30/24, boxiness 0.6, armhole drop 2). For founder taste use
  bodycon or fitted only (`BODY_EASE`).
- `body.flare` 0.8 to 1.5 (D). `body.closure`: cf-zip D (default), back-zip D, wrap C.
  `body.lines`: none D, princess E, princess-panel E. `body.waistLap` true D/A2 (waist length only).
- `neck.style`: crew, square (default), boat, high, v, sweetheart, plunge, keyhole, funnel, stand
  are D; halter and strapless are C. Numbers: depthCm 0 to 30, backDepthCm 0 to 24, widthCm 0 to 12,
  heightCm 2 to 10 (collars), curve -1 to 1 (all D; per-style defaults in `NECK_DEFAULTS`).
- `shoulder.style`: set (default; a real lowered crown plus the 10 cm cap to the sleeve join) D,
  cap D, flat D, **none (sleeveless) D**; sharp, standing and pleated are C. `shoulder.armlets` true D
  (a band round the upper arm carrying the sleeve zip on a bare shoulder).
- `hem.shape`: level, curve, high-low and point are D; handkerchief is C. Also frontCm, backCm,
  dropCm, pointDeg.
- `asym.side` left/right, `asym.strapless` (one shoulder), hemCm, neckDropCm: all D/A2.
- `wrap.*`: C. `cutouts`: C.
- Adjuster: **side lacing** (10 cm range), concealed in luxe display. Joins: provides `sleeve`
  (count = cap sides + armlet sides); a sleeveless bodice provides none (`bodice.js` ~l.1660).
- `reversible:false` gives a one-faced, lined piece (the Lode bodice); `faces.edges` clean|contrast.

### Sleeve: `garments/sleeve.js` `draftSleeve` (one-piece sleeve from the join down)
- `sleeve.length`: elbow, three-quarter, wrist (default), hand (with thumb loop): all D. There is
  **no short or above-elbow length**; the bodice's own 10 cm cap is the "short sleeve".
- `sleeve.profile`: straight, bell, bishop (default), puff, lantern, gauntlet, trumpet, sculpted,
  custom: all D. Volume as multiples of the join J (`SLEEVE_SHAPES`): straight elbow 0.8 / wrist 0.62
  / hem 0.62. `sleeve.shape {elbow, wrist, hem}` overrides (0.55 to 2.4).
- `folds` smooth/flared/gathered/pleated D. `cuff.type`: none D, band D, flare C. `sides`
  both/left/right D (one sleeve). The design default is bishop: **always set profile 'straight'**
  for a capsule.

### Skirt base: `garments/skirt.js` `draftSkirtBase`
- Fixed: waist to 30 cm below the waist (the mini). The join circumference = top of the band's hip
  + 10 cm, so it flares a little below the hip. Waistband 3.5 cm with side button-tab adjusters over
  deep side vents.
- Cut: `pleats` (none/knife/box, count 12 to 36, depthCm 0 to 2.5, stitchedCm 6 to 15) D;
  `slits` (cf, cb, left, right, left-front, right-front; heightCm 8 to 60; max 2) D; `wrapZip`
  left/right D/A2; `hemLip` D/A2.

### Skirt length: `skirt.js` `draftSkirtLength`
- `skirt.length`: knee, midi (default), maxi, floor (D); extraCm -8 to 8.
- `skirt.silhouette`: pencil, straight, a-line (default), flared and circle are D; godet D/A2;
  tiered E; trumpet C. Also taper 0.75 to 0.95 (pencil) and suns 0.5 to 1.9.
- Also hem shapes, asym hem, wrap overlap (D/A2) and slits (D).

### Shorts base: `garments/shorts.js` `draftShortsBase` (Aldrich classic trouser block cut at the join)
- **No cut fields** (`CUT_FIELDS['shorts-base'] = []`). One length: 6 cm below the crotch. Waistband
  with button tabs; a CB zip only if the vents cannot pass the hip. The leg opening equals the band's
  trouser-leg join (A 69, B 75 cm).

### Trouser leg: `shorts.js` `draftTrouserLeg`
- `leg.length`: knee, cropped, ankle (default), floor: all D.
- `leg.silhouette`: straight, wide (default), flared, balloon, tapered, column: all D
  (`LEG_SHAPES`: straight knee 0.8 / hem 0.75 of J; column 0.68 / 0.66; tapered 0.72 / 0.55).
- `leg.shape {knee, hem}` 0.5 to 2.4, `crease` D, `hemSplit` 0 to 12 D, `cuff` none/band D.
  The design default is wide: **always set straight, column or tapered** for a capsule.

### Wrap extension: `garments/wrap.js` `draftWrap` (the Lode wrap; Fit Standard 0.2)
- gather.side left/right, fullness shallow/deep, clasp branch/none. Prepared Blender drapes only for
  the sample figure. Not needed for an everyday capsule.

### Probe results (band B upper / auto lower, cut path)
All of these are `patternStatus: drafted` with 0 concept features: crew tee (set), cap tee, tank (no
join), tank with armlets, V-neck waist-lap top, boat relaxed top, straight wrist / elbow /
three-quarter sleeves, skirt base, knife-pleat base, knee pencil, midi A-line, maxi straight with a
CB slit, shorts, knee straight legs, ankle straight legs with crease, cropped column legs, floor wide
legs. The **hip-length top** came back `concept` (body.length=hip:C).
Warning seen: in band B the bodice warns that the figure's 65 cm waist is more than 10 cm under the
band's top (78), so it stays loose even fully laced. This is one root of the "boxy" read. Use
**made to measure** (`set_fit {mode:'measure'}`), or the default auto bands. Auto gives upper B,
lower A: the skirt join is then 104 cm, not 114.

---

## 2. Joins, pieces, attach / remove / swap / reverse, assistant calls

### Joins (`studio/js/standard.js` `JOINS`, v0.2; circumference per band A to F)
| Join | Where | Circ. A/B/C/D/E/F (cm) | Hardware |
|---|---|---|---|
| `skirt-length` | horizontal, 30 cm below the waist (base is a mini) | 104/114/124/134/144/154 | reversible separating zip no. 5 |
| `trouser-leg` | horizontal, 6 cm below the crotch (base is a short) | 69/75/81/87/93/99 | zip no. 5 from the inside leg |
| `sleeve` | round the arm 10 cm below the shoulder point (bodice cap) | 34/37/40/43/47/50 | zip no. 3 from the underarm |
| `wrap-zip` | optional curved line on the skirt base (sided) | 101/110.5/120/... | two 2-faced zips |
| `WAIST_LAP` (not in JOINS) | bodice hem laps the waistband by 1 cm | n/a | 4 hidden no. 2 snaps (CF, CB, princess x2) |

There is **no** join at the bodice hem, the neck/collar, the armhole of a sleeveless top, or the
trouser hem.

### Pieces / modules
- `MODULE_KINDS` (standard.js) gives each kind's role (base / extension), its joins, attachesAt and
  adjusters. `canJoin(a,b)` checks the same join, side and band. `carriesJoin(kind, join, cutWith)`.
- A page module (`assembly.js` header): `{uid, kind, options, cut?, drape?, faces, faceOut,
  reversible, name?, pieceId?, look?, origin?, band?, source?}`. A design piece (`looks.js
  cleanPiece`): `{kind, cut, faces?, drape?, reversible?}`.
- Slots (`assembly.js` `SLOT_OF`): bodice = top; skirt-base and shorts-base = lower. `BASE_OF`:
  sleeve -> bodice, skirt-length -> skirt-base, trouser-leg -> shorts-base, wrap -> skirt-base.
- `app.js` `MAX_MODULES = 8` worn pieces. The shelf ("Can attach") is `page.available`, with no hard cap.

### Verbs (`assembly.js` VERBS; one rule path `app.js` `page.assemble({do, piece, with, name})`)
- `attach piece`: `canAttach` checks in order slot -> missing-join -> side -> band -> occupied ->
  renderer -> place (refusal codes in `CODES`, words in `copy.js` REFUSE).
- `remove piece`: a base comes off with everything zipped to it; all go to the shelf with cut and
  faces kept.
- `swap piece with`: same kind for an extension, or same slot for a base (top for top, skirt base for
  shorts base works).
- `reverse piece`: flips `faceOut` side1 <-> side2; a `reversible:false` piece refuses (code one-face).
- `undo` (stack of 30, separate from the design history), `save name` / `open name` (localStorage
  `szugar.saved.v1`, max 12).

### Assistant tools (`studio/site-actions.js`; model sees them as `website_<name>`; `szugar_studio.hocon`)
- `get_studio_state` (read), `start_design` (read; returns the guide), `make_design` (create: pieces
  [{kind,cut,faces,drape}] plus keep; edit: patches or option n; options: 2-3 looks), `draft_pattern`,
  `set_measurements`, `set_fit`, `set_cloth` (side1 {print, colour}, side2 {colour}; **no finish
  field**), `set_fabric`, `set_preview` (movement, shot, material finished|matte, body change,
  lookbook).
- `change_outfit {do}`: add {kind, options} (Standard options only, no cut) or {designer, pieceId};
  update {index, options}; preset; attach/reverse/remove {piece}; swap {piece, with}; undo;
  save/open {name}.
- `estimate_outfit` exists for the partner bridge only.
- Hocon: max_steps 12; the instructions already say "Wearing changes ... change_outfit, never a
  redesign".
- **Gap for the showpiece:** there is no single "assemble outfit X from my capsule" verb. The model
  must chain attach, remove and swap calls (each one round trip; 12-step budget). Pre-loading the
  shelf has only one path: `app.js loadSample('hero')` copies Lode pieces from `hero.js LODE_SHELF`.
  A capsule sample needs a `loadSample('capsule')` + `CAPSULE_SHELF` (medium, by analogy). An
  `outfit` verb that takes a list of shelf names would also help (medium).

---

## 3. Materials, colours, finishes

- **Colours** (`config.js` `FACE_COLOURS`, the only ids `design-spec` `COLOUR_IDS` accepts, 11):
  silver #ADB1B6, pearl #E6E3DE, graphite #2E333B, gunmetal #5A616B, ice #BFD6DF, lilac #C7C0D8,
  signal #B3122B, black #16181C, oxblood #581213, ember #E8962E, caramel #E4BF8E.
  Capsule-usable neutrals: pearl, graphite, black, gunmetal, caramel, plus oxblood as the one accent.
  **Missing: ivory, bone, camel, chocolate, navy, stone.** `luxe-materials.js` `LUXE_COLOURS` has
  ivory #EEE7DB, bone #DDD3C3, champagne #D8C29E, camel #B08657, chocolate #3E2A20, oxblood and
  black, but these are **not wired into COLOUR_IDS** (only lookbook-plan falls back to them).
  Adding them = add entries (with a `motifs` array) to FACE_COLOURS. **Tests pin the count at 11**
  (`tests/presets.test.mjs:69`, `tests/agentified.test.mjs:589`). The `sample-walkthrough.js` colour
  words read COLOUR_IDS. Easy.
- **Side-1 prints** (`SIDE1_PRINTS`): thorn, flow, chrome, holo, plain. For a capsule always use
  `print:'plain'`.
- **Finishes** (`finishes.js` FINISHES -> design-spec FINISHES -> FACES_SCHEMA): matte, lame, satin,
  duchess, crepe, leather. Side 2 is limited to matte|satin|crepe (`SIDE2_FINISHES`). The stage
  material for each is in `chrome-prints.js` `FINISHES` (rough, sheen, aniso, bump). Relief tiles
  are in `luxe-materials.js` `FABRIC_TILES`. `organza` exists on the stage but not in the design
  vocabulary.
- How to get each look today:
  - **Matte fine wool:** `finish:'crepe'` ("a fine wool crepe", rough 0.88, crepe micro-relief
    4 cm), drape `medium`. Works on both faces.
  - **Cotton poplin:** `finish:'matte'` (plain; the stage puts a soft diagonal twill bump at 0.12),
    drape `crisp`. There is no poplin tile. A true poplin (fine weft rib) means a new tile in
    `luxe-materials.js` + an entry in `chrome-prints.js FINISHES/ALL_FINISHES` + `finishes.js
    FINISHES` (easy to medium).
  - **Knit / jersey:** **none.** The nearest is matte or crepe with drape `fluid`. Needs a new
    jersey/rib tile and finish (as above), and ideally a note that the pattern is woven (easy to
    medium for the look; a knit pattern block is hard).
  - **Leather-look:** `finish:'leather'` (pebble grain 9 cm, clear coat 0.2), drape `crisp`; side 1 only.
  - **Satin:** `finish:'satin'` (fluid, anisotropic) or `'duchess'` (crisp, holds shape).
- Faces are set per piece in make_design `faces:{side1:{print,colour,finish}, side2:{colour,finish},
  edges}`. `set_cloth` cannot set a finish, only print and colour. Use `edges:'clean'` for a capsule:
  the default contrast edge shows a fine strip of the other face.

---

## 4. Effort map

**Easy (parameter or data change, no new geometry)**
- Every capsule piece in section 0: cut JSON in a new preset (`config.js PRESETS`, `PRESET_SCHEMA`;
  note `tests/presets.test.mjs` rules) or a capsule data module like `hero.js`.
- Neutral palette: add ivory/bone/camel/chocolate/navy to `FACE_COLOURS` (update the two count tests).
- Mannequin tone (section 6).
- Default fit for the demo: made to measure, or keep the auto bands. Avoid a forced band B on the
  display figure.
- Mark bodice `hip` length as D in `design-spec.js READY` once the toile logic is accepted (a
  one-line policy change; the drafter already drafts it).
- Sleeve and leg defaults (bishop and wide) in `MODULES[...].defaults` / `VOCAB` defaults, if the
  capsule should default to straight.
- Hide the base/length seam: luxe display already conceals zips and bands (`garment-mesh.js
  buildOutfit` `ctx.luxe`).

**Medium (new module or verb from existing drafters)**
- `loadSample('capsule')` + a `CAPSULE_SHELF` with every capsule piece on the shelf (copy the
  `app.js loadSample` / `hero.js LODE_SHELF` pattern; `view.js ?sample=` routing).
- A "short sleeve" length (about 8-12 cm below the join) as a new `sleeve.length` value:
  `design-spec VOCAB.sleeve.length`, `SLEEVE_LENGTH_TO_OPTION`, the `sleeve.js` length resolution,
  READY. Similarly a `leg.length` 'thigh' / 'bermuda' for longer shorts (`shorts.js
  draftTrouserLeg`, `VOCAB.leg.length`, `LEG_LENGTH_TO_OPTION`).
- New finishes: poplin and jersey tiles (`luxe-materials.js`, `chrome-prints.js`, `finishes.js`).
- An assistant "outfit from shelf" verb or a recipe list (`site-actions.js changeOutfit`,
  `assembly.js VERB_FIELDS`, the hocon instructions).
- A one-piece tunic/mini-dress top: bodice `body.length:'mini'` exists as C; promoting it to D
  needs hip-to-thigh drafting in `bodice.js`.
- A cap-only "tee shoulder" without a sleeve join, if the founder wants a tank with no join hardware.

**Hard (new join or new drafter; touches the Fit Standard and every site)**
- Any new join (armhole zip so a tank becomes a tee; bodice-hem join for a true top-to-dress zip;
  collar/hood; trouser-hem). Touches `standard.js JOINS/MODULE_KINDS`, `canJoin`, `assembly.js
  BASE_OF/JOIN_OF/SLOT_OF`, `garments/index.js MISSING`, the drafter that provides it,
  `garment-mesh.js` positioning, the `site-actions` enums, `design-spec CUT_FIELDS/READY`, and the
  identical `standard.js` copies in `designers/_template` (synced by `designers/sync.mjs`; md5
  invariant) plus the partner join enum.
- New garment types: shirt with collar and button stand, jacket or blazer, coat, jumpsuit, knit tee
  block, hood. Each is a new drafter in `garments/` plus a new builder in `garment-mesh.js BUILDERS`
  (or `registerBuilder`).
- A different shorts length at the base (moves the standard trouser-leg join).

---

## 5. Known rendering weaknesses (evidence + waves.md + founder-notes.md)
- **Mannequin reads cream, not medium tone** (founder-notes 5A). The stage form is
  `preview3d.js MANNEQUIN_COLOR '#DCD6CE'` under warm stage light.
- **Silver reads pale grey**; in Matte material mode a Reverse shows no visible change (both faces
  clay) (founder-notes; waves wave 3).
- **Bell sleeve inside renders dark** on the luxe stage (waves wave 1 known gap). The inside of
  open sleeves, hems and slits shows side 2. Keep side 2 close in value for a capsule.
- **The editorial stills in `studio/media/looks/*` are out of date** (3 Dec, before the luxe display
  and the new figure). They show cyan workshop side lacing, visible zip and join bands, a heavier
  figure and a horizontal break at the 30 cm skirt join. Re-render with `scripts/render-stills.cjs`
  (playwright, studio served on :8080) for any capsule proofs.
- **Lower-body volume:** the skirt base flares to the join (band B 114 cm against a 93 cm hip, about
  21 cm ease at 30 cm below the waist). The shorts and trouser upper (75 cm join against about a
  56 cm thigh) read full on the slim display figure, most in band B. Auto bands (lower A: 104 / 69)
  or made to measure reduce this. Pencil, straight and column lengths taper in from the join.
- **Bodice waist loose on the display figure in band B** (waist 65 against band top 78, more than
  the 10 cm lacing range).
- Relaxed and oversized fits add boxiness by design (`BODY_EASE` 0.3 / 0.6). Avoid them.
- Older visible artefacts (workshop display only): cyan lacing, white armlet bands, zip teeth, the
  base/length band. Luxe display conceals these.
- The Lode renders (`scratch/hero/evidence/2A`) show the fitted bodice and skirt base drawing
  **cleanly** in luxe display. That is the best evidence that simple fitted pieces will look neat.
- The wrap uses prepared drapes for the sample figure only (not relevant to a capsule).

---

## 6. Changing the mannequin to a medium tone
- **Stage figure:** `studio/js/preview3d.js` line 19 `MANNEQUIN_COLOR = '#DCD6CE'` (used for
  `mannequinMat` at ~l.748; roughness 0.58, sheen 0.35). Change it to a medium warm tone, for
  example a taupe/clay around `#9C8370` to `#A68A72`, or a mid stone grey `#8E8882`. Check it against
  the backdrop (`luxe-studio.js`) so the figure separates from the wall.
- **Editorial stills and Lookbook:** `studio/js/lookbook-plan.js` l.231 `FORM_TONES = { plaster:
  '#DCD6CE', espresso: '#3A322D' }`; `editorialStyle` picks espresso under pale tops. Set plaster to
  the same medium tone, and maybe drop the espresso swap once the form is mid-tone. The tone is
  applied per shot through `renderShot/renderLookShots(o.mannequinTone)` (`preview3d.js` ~l.2203;
  roughness switches to 0.42 only when luminance is under 0.2).
- **Variant surfaces:** `studio/js/display-figure.js FIGURE_SURFACES.standard.color '#e6ddcf'`
  (used only for `?figure=` variant shots via `applyFigureSurface`). Keep it in step.
- Body shape is already "medium, toned, UK 8-10, 175 cm" (`display-figure.js DISPLAY_FIGURE`,
  `config.js STARTER_MEASUREMENTS` 87/65/93); no geometry change is needed.
- No test pins these hex values (grep of studio/tests, designers, fabric-shop and scripts found none).
  Designer and fabric-shop sites use pre-rendered images, which need re-rendering for consistency.
