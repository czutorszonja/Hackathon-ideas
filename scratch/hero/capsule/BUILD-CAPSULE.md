# SZUGAR capsule: the locked build (replaces Lode on all four sites)

Status: **locked 4 Dec 2026** from the founder's final decisions of the same day. She is offline; obvious
decisions are taken here and logged in §1.9 instead of asked. This file is what agents build from.
Where it disagrees with `CAPSULE.md` (the bigger 18-piece / 90-garment synthesis), **this file wins**.
Where it is silent, `CAPSULE.md` wins on garment detail and copy tone, and `../BUILD.md` wins on
process (§0 invariants, §9 worktrees and push cadence).

Integration branch `feature/hero-puzzleware`, wave-4 head `afe8661`. Method A (browser,
"tailor-hang") lives on `capsule/hang` `9ea6a79`, which contains `capsule/proofs` (`7249265`,
`239b186`, `bcf2fef`), all branched from `a1181d7`. `git merge-tree afe8661 9ea6a79` shows **one**
conflict (the import block at the top of `studio/js/app.js`: wave 4's `prepared-drapes.js` import
against method A's `capsule.js` import); `garment-mesh.js`, `preview3d.js`, `lookbook-plan.js` and
`view.js` auto-merge.

Founder taste for this build (memory notes, read only): cool and expensive, never baggy, boxy or
folk; since 4 Dec a neat everyday mix-and-match capsule instead of chrome; medium figure. Garments
must look like **method A** in `method/compare.jpg` (with "a bit more colour", "the skirt has more
flow"), **not** like the round-3 proofs (no centre pouch, no seat cling, no thigh prints).

---

## 1. Locked scope

### 1.1 The idea in one line

Twelve reversible everyday pieces in matte wool crepe that zip and snap into 47 garments. Headline:
**"12 pieces. 47 garments."** Sub-line: "Everyday pieces that zip and snap together. Take off a
length, zip on a new shape. Every piece turns inside out to a second colour."

### 1.2 Palette and material

| Name on site | Id in `FACE_COLOURS` | Swatch hex | Where |
|---|---|---|---|
| Ink | `black` (existing) | #16181C | dark face of every piece except the waistcoat |
| Pearl | `pearl` (existing) | #E6E3DE | light face of the crew top and all sleeves |
| Camel | `caramel` (id kept; name "Camel", hex #A47B52, `light:false`, already on `capsule/proofs`) | #A47B52 | warm face of the skirt, trousers and the waistcoat |
| Oxblood | `oxblood` (existing) | #581213 | **only** the reverse of the waistcoat |

- No colour id is added, removed or repurposed: `FACE_COLOURS.length === 11` stays, `COLOUR_IDS`
  and the agent enums do not change.
- Every face: `finish:'crepe'`, `edges:'clean'`, `drape:'medium'`, `reversible:true`, print plain.
- On the stage the swatches are drawn through `STAGE_ALBEDO` (`preview3d.js`, method A). C2B makes
  them **slightly richer** than method A (she preferred A's colour to Blender's faded look): Camel
  browner and a touch more saturated (never mustard), Ink deep but with readable folds, Pearl clean
  (not cream, not chalk), Oxblood a deep burgundy-brown.
- Mannequin: warm mid clay **#7E6A5E** (`MANNEQUIN_COLOR`, `FORM_TONES.plaster`,
  `FIGURE_SURFACES.standard.color`; already on `capsule/proofs`). Medium build: the display figure
  175 / 87 / 65 / 93 with the capsule's 30 cm upper arm (`CAPSULE_FIGURE`). Hand tips in the clay
  tone (no black fingertips; done in `bcf2fef`, keep it).
- Demos, stills and proofs use **Finished** material mode.

### 1.3 The twelve pieces (exact cut JSON)

All pieces use the six existing kinds and only status-D fields: no new kind, join, verb, enum or
drafter. Rules carried from CAPSULE §1.2: never `sleeve.shape` unless `profile:'custom'`; never a
`leg.shape` above the straight multiples (0.8 / 0.75) **except** the wide legs at exactly the values
below; `profile` and leg `silhouette` always explicit. The uids are stable (shelf, walkthrough, saved
looks, tests). Face helper: `crepe(a, b)` = `{side1:{colour:a,finish:'crepe'}, side2:{colour:b,finish:'crepe'}, edges:'clean'}`.

| # | uid | Shelf name | Chip | Kind | Exact cut | Faces (side1 / side2) |
|---|---|---|---|---|---|---|
| P1 | `n-tee` | Crew top | Crew · cap | `bodice` | `{body:{length:'waist',fit:'fitted',closure:'back-zip',waistLap:true}, neck:{style:'crew'}, shoulder:{style:'cap'}, hem:{shape:'level'}}` | Pearl / Ink |
| P2 | `n-waistcoat` | Waistcoat | V · sleeveless | `bodice` | `{body:{length:'waist',fit:'fitted',closure:'cf-zip',waistLap:true}, neck:{style:'v',depthCm:14,widthCm:7}, shoulder:{style:'none'}, hem:{shape:'level'}}` (the proof cut's raised armhole, 2-3 cm below the armpit, stays) | Camel / Oxblood |
| S1 | `n-sleeves` | Long sleeves | Wrist · straight | `sleeve` | `{sleeve:{length:'wrist',profile:'straight',cuff:{type:'none'}}}` (the drafter adds its 10 cm snap wrist split; expected clamp note) | Pearl / Ink |
| S2 | `n-elbow` | Elbow sleeves | Elbow · straight | `sleeve` | `{sleeve:{length:'elbow',profile:'straight',cuff:{type:'none'}}}` | Pearl / Ink |
| S3 | `n-bell` | Bell sleeves | Three-quarter · bell | `sleeve` | `{sleeve:{length:'three-quarter',profile:'custom',shape:{elbow:0.8,wrist:0.95,hem:1.2},folds:'flared',cuff:{type:'none'}}}` | Pearl / Ink |
| K0 | `n-mini` | Mini | Mini · base | `skirt-base` | `{pleats:{style:'none'}}` (no slits, no hemLip; `wrapZip` no longer exists after C1B) | Ink / Camel |
| K1 | `n-knee` | Knee length | Knee · pencil | `skirt-length` | `{skirt:{length:'knee',silhouette:'pencil',taper:0.85}, slits:[{at:'cb',heightCm:15}]}` | Ink / Camel |
| K2 | `n-midi` | Midi length | Midi · A-line | `skirt-length` | `{skirt:{length:'midi',silhouette:'a-line'}}` (vocabulary A-line: hem 1.35 × the join, never `flared` 1.75 or `circle`; no slit, it walks freely) | Ink / Camel |
| T0 | `n-shorts` | Shorts | Shorts · base | `shorts-base` | `{}` | Ink / Camel |
| L1 | `n-bermuda` | Knee legs | Knee · straight | `trouser-leg` | `{leg:{length:'knee',silhouette:'straight',crease:true}}` | Ink / Camel |
| L2 | `n-trouser` | Slim ankle legs | Ankle · slim | `trouser-leg` | `{leg:{length:'ankle',silhouette:'column',shape:{knee:0.64,hem:0.5},crease:true}}` | Ink / Camel |
| L3 | `n-wide` | Wide legs | Ankle · wide | `trouser-leg` | `{leg:{length:'ankle',silhouette:'wide',shape:{knee:0.9,hem:0.95},crease:true}}` (tamed: about 62 / 65.5 cm round at J 69, never the vocabulary wide 1.05 / 1.1 palazzo) | Ink / Camel |

Notes.
- **Changes from method A's `capsule.js`:** the bell is no longer `profile:'bell'` (the drafter
  default flares 1.6 × at the cuff, the "a bit flouncy" rim in the comparison); it is the softened
  `custom` cut above, which is close at the elbow and spreads from it. The midi is A-line, not the
  straight column. The uids `n-sleeves-elbow` / `n-sleeves-bell` become `n-elbow` / `n-bell`.
  The square tank and the satin waistcoat (`SQUARE_TANK`, `WAISTCOAT_SATIN`) are dropped.
- **Tuning window (C2A only):** if the stage shows a flounce or a dead tube, C2A may move the bell
  to `elbow` 0.78-0.85 and `hem` 1.15-1.30 and the wide leg to `knee` 0.86-0.92 / `hem` 0.92-1.0.
  It records the final numbers here and in `capsule.test.mjs`; nothing outside the window.
- **Skirt join at 36 cm (decided, C1B):** the mini the founder approved in method A is drawn to
  36 cm below the waist. `JOINS['skirt-length'].distanceBelowWaistCm` becomes **36** (from 30) in the
  four `standard.js` copies, in the same change that removes `wrap-zip`, so the pattern matches the
  picture. The join circumference formula (`hip[1] + 10`) does not depend on the distance, so band
  rings are unchanged. Length hems stay at their absolute positions (knee, midi).
- **Fit:** the capsule sample is made to measure on the display figure (`fit:{mode:'measure'}`), so
  joins and the bodice waist follow the body. Fallback auto band A; never force band B.
- **Trousers:** slimmer through hip and thigh, waistband at the natural waist (method A's tailoring
  already does this; every leg inherits it from the shorts base).

### 1.4 Counting: 47 garments

A garment is a **distinct set of pieces**. Colourways and reversals are never counted.

- **T** (top states) = crew top alone, crew top + long, crew top + elbow, crew top + bell,
  waistcoat = **5**. One sleeve pair at a time (`occupied`); the waistcoat has no sleeve join
  (`missing-join`).
- **L** (lower states) = mini, mini + knee, mini + midi, shorts, shorts + knee legs, shorts + slim
  ankle legs, shorts + wide legs = **7**. One length or one pair of legs at a time; one lower at a time.
- **Garments = T + L + T × L = 5 + 7 + 35 = 47** (equivalently (T + 1)(L + 1) − 1 = 6 × 8 − 1).
- `capsule.js garmentCount()` computes it from the piece table; `capsule.test.mjs` enumerates the
  47 sets, checks they are unique, buildable with `canAttach`, and equal to the formula.

### 1.5 Naming rule (one function, `copy.js lookName`)

A top worn with a lower is a dress, playsuit or jumpsuit **only when every worn piece shows the same
face colour** (crew rows match on Ink; the waistcoat row matches on Camel). Otherwise the label is
"Top + lower": the **same garment row** worn as separates, not counted again.

| | top alone | separates word | one-piece word |
|---|---|---|---|
| Crew top | Tee | Tee | Tee |
| + Long sleeves | Long-sleeve top | Long-sleeve top | Long-sleeve |
| + Elbow sleeves | Elbow-sleeve top | Elbow-sleeve top | Elbow-sleeve |
| + Bell sleeves | Bell-sleeve top | Bell-sleeve top | Bell-sleeve |
| Waistcoat | Waistcoat | Waistcoat | Waistcoat (dresses) / Sleeveless (playsuits, jumpsuits) |

| Lower state | alone | in "Top + lower" | one-piece name (matched) |
|---|---|---|---|
| Mini | Mini skirt | mini | {w} mini dress |
| Mini + knee | Pencil skirt | pencil skirt | {w} pencil dress |
| Mini + midi | A-line midi skirt | midi skirt | {w} midi dress |
| Shorts | Shorts | shorts | {w} playsuit |
| Shorts + knee legs | Bermudas | bermudas | {w} bermuda playsuit |
| Shorts + slim ankle legs | Slim trousers | slim trousers | {w} jumpsuit |
| Shorts + wide legs | Wide-leg trousers | wide-leg trousers | {w} wide-leg jumpsuit |

Examples: "Tee + mini" (the opening look), "Long-sleeve midi dress", "Waistcoat pencil dress",
"Sleeveless wide-leg jumpsuit", "Long-sleeve top + wide-leg trousers". Counter:
"N of 12 pieces worn · M of 47 found" (M = distinct sets made this visit, kept in session storage
with try/catch, counted from `garmentKey(worn uids)`).

### 1.6 Show the puzzle and sizable (built in C2)

1. **Thin visible tonal zip tape at every join, never hidden:** sleeve join (10 cm below the shoulder
   point on the cap), skirt-length join (36 cm), trouser-leg join (6 cm below the crotch). A 0.6 cm
   ring on the join ring in the face colour, about 6 L* darker on Pearl and Camel and lighter on Ink,
   fine teeth by normal only (no metal shine), and a small flat self-covered pull at the underarm,
   the left side seam and the inside leg. The waist lap shows as a faint stitch line (snaps, not a
   zip). Luxe display still hides the hardware (metal teeth, join bands, lacing cord).
2. **Pieces apart** (exploded view): a Create toolbar button beside **Show joins**, plus one hero still
   and one still per look page. Sleeves 6 cm out along the arm, lengths and legs 8 cm down, the top
   4 cm up off the waistband, 0.6 s, zip tapes lit, a label per piece ("Wide legs · Ink"). Tap again
   to close; it restores exactly.
3. **Attach / remove / swap moments:** attach slides the piece in 10 cm along its join axis with one
   highlight round the zip (0.5 s); remove is the reverse; swap is remove then attach (1.2 s). The
   assistant uses remove + attach (two calls) so the change is visible. `prefers-reduced-motion`:
   no slide, highlight only.
4. **Waist adjuster tabs visible** on the mini and the shorts base (`ADJUSTERS['waist-tabs']`, already
   in the Standard and both drafters; `garment-mesh.js addWaistTabs`): a tonal tab in the face cloth
   with two self-covered buttons, reaching below a top's waist lap so it still reads with a top on.
   Copy: "Grows with you: each side takes in or lets out 5 cm."
5. **Side lacing on the tops visible in a close-up** (`ADJUSTERS['side-lacing']`): concealed in the
   full shots, shown (tonal cord and eyelets) only in the close-up shot (`renderShot` option
   `lacing:true`), open and closed.
6. Not claimed: easing darts or fold-and-fasten side seams (not drafted).

### 1.7 Six collection looks (replace ORBIT, COMET, PLEAT STATIC, MERIDIAN, HALF-MOON, FAULT LINE)

Defined once in `capsule.js CAPSULE_LOOKS` (C2C), read by `config.js PRESETS` (C3A) and
`site-actions.js DESIGNED_PRESETS` (C3B). Together they use all 12 pieces and show the Oxblood face once.

| id | Look (label by §1.5) | Pieces and faces |
|---|---|---|
| `tee-mini` | Tee + mini | crew top Pearl; mini Ink (**the page opens on it**) |
| `midi-dress` | Long-sleeve midi dress | crew top, long sleeves, mini, midi, all Ink |
| `evening` | Waistcoat + pencil skirt | waistcoat **Oxblood**; mini and knee length Ink |
| `trousers` | Elbow-sleeve top + slim trousers | crew top and elbow sleeves Pearl; shorts and slim ankle legs Ink |
| `jumpsuit` | Sleeveless wide-leg jumpsuit | waistcoat, shorts and wide legs, all Camel |
| `bermudas` | Bell-sleeve top + bermudas | crew top and bell sleeves Pearl; shorts and knee legs Camel |

### 1.8 The 90-second demo and the no-key walkthrough

| Time | Where | What happens | Label |
|---|---|---|---|
| 0-8 s | Home | Hero loop (9 stills, §4 C3A), headline "12 pieces. 47 garments.", the 6 × 8 garment grid. Tap **Try the sample** (`?sample=capsule`; `?sample=1` and `?sample=hero` stay aliases). | |
| 8-14 s | Create | Figure wears the Pearl crew top over the Ink mini. Shelf rows: Tops, Sleeves, Skirt lengths, Shorts and legs. Zip tapes visible. | Tee + mini |
| 14-20 s | Create | **Attach Long sleeves** (slide in, zip highlight). | Long-sleeve top + mini |
| 20-26 s | Create | **Attach Midi length** (lengthen the skirt). | Long-sleeve top + midi skirt |
| 26-33 s | Create | **Reverse** the crew top, then the sleeves, to Ink. The dress cell lights. | Long-sleeve midi dress |
| 33-38 s | Create | **Pieces apart**, then close. | 4 pieces |
| 38-55 s | Ask | "Swap the skirt for trousers." → `website_get_studio_state`, `change_outfit remove n-mini` (the midi length goes with it), `attach n-shorts`, `attach n-trouser` (4 calls). | Long-sleeve jumpsuit |
| 55-72 s | Ask | **"Make these wide-leg trousers."** → `website_get_studio_state`, `change_outfit remove n-trouser`, `change_outfit attach n-wide` (3 calls, separate so the change is visible). Reply: "Same shorts, new legs: I unzipped the slim ankle legs and zipped on the wide legs." | Long-sleeve wide-leg jumpsuit |
| 72-82 s | Create | **Save look** ("Weekend"). | |
| 82-90 s | Your looks | Open **Your looks**, reopen "Weekend": the same pieces and faces return. | |

- The **no-key walkthrough** (`studio/samples/capsule-walkthrough.json`, "Prepared example") answers
  the same sentences in the same calls: "add the long sleeves", "make it a midi", "reverse the top"
  (reverses the crew top and its sleeves), "swap the skirt for trousers", "make these wide-leg
  trousers", "save it as Weekend", "open Weekend", "undo", plus the honest refusal "put the sleeves
  on the waistcoat" (`missing-join`; guarded by `worn:n-waistcoat`) and generic attach / remove /
  reverse by piece name.
- Every assistant turn is at most 8 tool calls (safe under `max_steps` 12, which counts model calls).

### 1.9 Decisions taken here (founder offline; obvious, logged)

1. Uids `n-elbow`, `n-bell`, `n-wide` (short, like the CAPSULE.md uids); method A's `n-sleeves-*`
   renamed in C1A.
2. Midi = A-line (founder scope); the straight column midi is gone. The A-line uses the vocabulary
   A-line, no slit.
3. Bell = softened `custom` profile (CAPSULE §1.3 S2, probed clean in `sleeve-probe.jpg`), not the
   drafter `bell` default.
4. Skirt join 36 cm adopted into the Standard (§1.3). `STANDARD_VERSION` stays **"0.2"**: 0.2 has
   never shipped on `main` (main is 0.1), so 0.2 is simply defined without `wrap-zip`.
5. The method-A tailoring ("proof cut", `garment-mesh.js setProofCut`) becomes the **capsule draw
   path**: on whenever every worn module is a capsule piece (sample, presets, saved capsule looks,
   assistant changes). Looks a visitor designs with the design agent keep the standard draw path.
   The function keeps its name (no churn); comments say "capsule cut".
6. Chrome prints and finishes stay in the designer vocabulary (they are not Lode, and removing them
   changes enums and tests); no capsule look, partner piece or Remnant Room fabric uses them.
7. Pipacs stocks the capsule's three sleeve pairs (Pearl / Ink) plus partner colourways Camel / Ink
   of the elbow and bell sleeves; Kavics stocks the three leg pairs and the two skirt lengths
   (Ink / Camel) plus partner colourways Camel / Pearl of the wide legs and the midi. Partner
   colourways are never counted in the 47.
8. Shading: shading.md §7 steps 1-3 only (normal tiles, calibration, vertex AO). No GTAO, composer,
   accumulation or new vendored file (phone budget, no new dependency). Rolled-edge strips only where
   C2A needs them for the wrist rim.
9. The Blender pipeline is an **offline tool only** (`scripts/drape-library/`); nothing on the sites
   loads a drape or a GLB from it.
10. The hero demo saves by hand (Save look), not by the assistant, so the assistant turn stays the
    clear "new shape" beat.

---

## 2. Process

- **§0 invariants of `../BUILD.md` hold**, with these exact values: the four `standard.js` copies
  identical (`standard/szugar-fit-standard.js`, `studio/js/standard.js`,
  `designers/{pipacs,kavics}/js/standard.js`); the **five** `ux.js` copies identical; the **five**
  `base.css` copies identical (`studio/css`, `designers/{_template,pipacs,kavics}/css`,
  `fabric-shop/css`); `deploy/active-origins.json` keeps `"profile": "local"`; no `runtime/` edit;
  Studio instructions ≤ 4,940 characters (test cap 4,950; < 5,000 hard), first model call ≤ 15,700
  (`CALL_BUDGET` 16,000, margin ≥ 300; today instructions 4,899, first call 15,607, margin 393);
  partner hocon instructions < 5,000 each (Pipacs 4,965, Kavics 4,963 today: only shrink them);
  no founder image and no sha256 from `scratch/hero/ref-hashes.txt` in the tree; wordmark files
  unchanged (`docs/hero/brand-hashes.txt`); no personal details from her documents; no credentials.
- **Tests honest.** Baseline wave 4: 853 tests, 852 pass, 1 skipped (FASHIONPEDIA_JSON). A test is
  updated only where behaviour or copy legitimately changes; a Lode-only test is deleted only in the
  package that deletes the Lode feature, and listed (file, test names, count, reason) in that
  package's handoff note; the wave close appends the list to `docs/hero/CHANGES.md`. Every wave ends
  with all tests passing except that one skip.
- **Isolation.** Each package works in `git worktree add $SCRATCH/wt/<pkg> -b capsule/<pkg> <base>`,
  commits only there, never pushes. **Wave base** = the previous wave commit, except C1 (§3).
- **Browser tests.** Tests that use `http://127.0.0.1:8080-8083` hit the long-running servers
  (`bash /home/user/hackathon-ideas/scratch/servers/start.sh`) that serve the **main tree**. Inside a
  worktree: run non-browser tests directly (`node --test <files>`); for browser checks serve the
  worktree on a spare port **9190-9199 (never 9181)** and run a scratch copy of the test with `BASE`
  rewritten. The `[::1]` sites go through the port proxy `http://127.0.0.1:8119`. At wave close the
  integration tree *is* the main tree, so the normal browser tests run as written.
- **Screenshots:** Playwright, deviceScaleFactor 1, 1440×900 and 390×844 (`isMobile`, touch); every
  image is looked at before it is reported. Images: committed stills WebP/AVIF from the existing
  generators (WebP q ≈ 75), evidence and docs JPEG q70-80; a 1200 px still ≤ 150 KB, a 400 px still
  ≤ 30 KB, Home first view ≤ 450 KB of images.
- **Handoff note.** Each package ends with `$SCRATCH/handoff/<pkg>.md`: files changed, tests
  added / changed / deleted (with counts and reasons), measurements (budgets, perf), screenshots
  taken (paths), known gaps. The integrator reads all of them before the close.
- **Founder checkpoints (non-blocking; she is offline):** after C2 the check sheet
  (`scratch/hero/capsule/check/index.html`); after C3 Home, Create and one partner page at both
  sizes; after C5 the demo video frames. Feedback, when it comes, goes to the next open wave.
- Commit messages end with the session's attribution lines (system reminder). One commit per wave
  (`Capsule C<n>: <packages>`), then `git push origin feature/hero-puzzleware` (BUILD §9 cadence;
  pushes that touch the sites deploy branch previews only).

---

## 3. Waves

| Wave | Packages (parallel, ≤ 3; the machine has 4 CPUs) | Gate |
|---|---|---|
| **C1** Method A in, Lode out | C1A Merge method A; stage and page de-Lode; capsule data locked · C1B Fit Standard and drafting de-Lode (all four `standard.js`) · C1C Blender offline library; assembly, walkthrough and shelf de-Lode | suite green; no Lode code path left (grep gate §5) |
| **C2** Garments that look like method A, fixed | C2A Garment geometry and the puzzle on the cloth · C2B Stage shading, figure, explode and motion · C2C The puzzle in the page (naming, shelf rows, Pieces apart, check-sheet renderer) | suite green; check sheet rendered and reviewed against §4 C2 acceptance |
| **C3** Site content | C3A Studio Home, How it works, Collection, stills · C3B Assistant, walkthrough, knowledge · C3C Pipacs, Kavics and the Remnant Room | demo route §1.8 runs end to end without a key; budgets hold |
| **C4** Tune, words and brand | C4A Garment and stage tune from the C3 review · C4B Copy and UX fix-up · C4C Brand guide and docs | suite green; `docs/brand.md` checker passes |
| **C5** Final renders and evidence | C5A Final stills and piece renders · C5B Screenshots, demo evidence and docs (captures after C5A lands) | evidence map signed; final push |

**C1 base exception.** C1A's **first step** is the merge of `capsule/hang` onto `afe8661`
(conflict resolved, tests green, one merge commit **M1**). The integrator records M1's sha; **C1B and
C1C branch from M1**, so all three see `capsule.js`, `tailor-hang.js` and the camel / clay changes.
At the C1 close the integrator merges `capsule/C1A` first, then C1B and C1C (their M1 content is
identical, so it merges clean), or applies `git diff M1 capsule/C1B | git apply --3way`.

### 3.1 Ownership matrix

Rule: within a wave each path belongs to exactly one package; everything unlisted is **frozen** for
that wave (others may run its tests read-only). `js/` = `studio/js/`, `tests/` = `studio/tests/`.
"close" = done by the integrator at the wave close only. A test file listed for a package may be
edited only by that package in that wave.

**Wave C1 (base afe8661; C1B/C1C from M1)**

| Package | Owns |
|---|---|
| C1A | the merge of `capsule/hang` (every path in `git diff --name-only a1181d7 9ea6a79`): `js/{capsule,tailor-hang,garment-mesh,preview3d,mannequin,display-figure,lookbook-plan,config}.js`, `js/app.js`, `js/view.js`, `scripts/{capsule-contact-sheet.py,capsule-shots.cjs,render-capsule-proofs.cjs,render-method-a.cjs}`; plus `js/copy.js`, `js/hero.js` (delete), `js/prepared-drapes.js` (delete), `studio/_headers` (drape cache rules only), `studio/index.html` (the `#see-clasp` button only), `scripts/tests/set-origins.test.mjs` (only if its `_headers` check needs the drape rule removed); tests `tests/{presets,stage-api,preview3d,preview3d-design,luxe-geometry,lookbook-plan,page-fixes,page-rules,design-page,saved-looks,copy-sweep,design-ui,view-browser}.test.mjs`, `tests/hero-mesh.test.mjs` (delete), `tests/hero-spec.test.mjs` (delete), `tests/prepared-drape.test.mjs` (delete), `tests/capsule.test.mjs*` |
| C1B | the four `standard.js` copies; `js/garments/{wrap.js (delete),skirt.js,index.js}`, `js/design-spec.js`, `js/drafting.js` (only if a wrap reference is there); `tests/fixtures/design/*` (regenerated with the drafter); tests `tests/{design-spec,garments-lower,garments-lower-design,garments-outfit,garments-bodice-design,gather-fit,drafting,design-agent}.test.mjs`, `tests/standard-wrap.test.mjs` (delete), `tests/standard-capsule.test.mjs*`; `designers/_template/tests/shop.cases.mjs` (wrap-extension lines only); runs `node designers/sync.mjs` (generated partner copies) and the partner `build_network --check` |
| C1C | `scripts/drape/**` → `scripts/drape-library/**` (git mv of the reusable scripts; delete the rest), `scripts/drape-library/capsule-sim/*` (copied from `scratch/hero/capsule/method/blender/`), `scripts/tests/drape-hash.test.mjs` (delete), `scripts/tests/drape-manifest.test.mjs` (delete), `scripts/tests/drape-library.test.mjs*`, `studio/media/hero/drapes/**` (delete), `studio/media/hero/drapes.json` (delete), `studio/media/hero/clasp.*.glb` (delete), `docs/hero/drape/**` (delete), `docs/hero/refs/{branch-object,hip-drape-study}.png` (delete); `js/assembly.js`, `js/sample-walkthrough.js`, `js/design-dock.js`, `js/pieces-panel.js`, `studio/samples/hero-walkthrough.json` (delete), `studio/samples/capsule-walkthrough.json*`; tests `tests/{assembly,assemble-actions,sample-walkthrough,pieces-panel,creator-browser}.test.mjs` |
| close | `docs/hero/CHANGES.md` (deleted-test lists), `scratch/hero/waves.md` |

**Wave C2 (base = C1 commit)**

| Package | Owns |
|---|---|
| C2A | `js/garment-mesh.js`, `js/tailor-hang.js`, `js/skirt-mesh.js`, `js/mesh-cuts.js`; tests `tests/{luxe-geometry,strapless-sweetheart}.test.mjs`, `tests/capsule-geometry.test.mjs*`, `tests/tailor-hang.test.mjs*` |
| C2B | `js/preview3d.js`, `js/luxe-materials.js`, `js/luxe-studio.js`, `js/chrome-prints.js` (`fabricTextures` / texture plumbing only), `js/finishes.js`, `js/mannequin.js`, `js/display-figure.js`; tests `tests/{preview3d,preview3d-design,stage-api}.test.mjs`, `tests/capsule-shading.test.mjs*`, `tests/explode.test.mjs*` |
| C2C | `js/capsule.js`, `js/app.js`, `js/copy.js`, `js/assembly.js`, `js/view.js`, `js/pieces-panel.js`, `studio/css/create.css`, `studio/index.html` (Create toolbar and stage-label markup only); `scripts/{render-capsule-proofs.cjs,capsule-shots.cjs,capsule-contact-sheet.py,render-method-a.cjs (delete)}`; tests `tests/{capsule,assembly,saved-looks,pieces-panel,creator-browser,view-browser,page-rules,copy-sweep,assemble-actions}.test.mjs`, `tests/naming.test.mjs*` |
| close | renders the check sheet with C2C's script into git-ignored `scratch/hero/capsule/check/` |

**Wave C3 (base = C2 commit)**

| Package | Owns |
|---|---|
| C3A | `studio/index.html`, `studio/styles.css`, `studio/css/{home,create,editorial}.css`, `js/views.js`, `js/config.js` (`PRESETS`, `STUDIO_FACES`, sample notes), `js/lookbook-plan.js`, `js/look-card.js`, `js/lookbook-view.js`, `scripts/{build-collection.mjs,collection-template.html,render-stills.cjs,render-hero-stills.cjs}`, `studio/collection/**`, `studio/media/looks/**`, `studio/media/hero/stills/**`; tests `tests/{presets,collection,lookbook-plan,design-ui,views,view-browser,design-page,preview3d-design,page-fixes}.test.mjs`, `tests/helpers/silhouette.mjs`, `tests/home-capsule.test.mjs*` |
| C3B | `studio/site-actions.js`, `studio/szugar_studio.hocon`, `studio/szugar_studio.network.json`, `studio/agent-manifest.json`, `studio/agent-mcp.json` (if regenerated), `studio/.well-known/*`, `studio/bridge/{agent-manifest.json,action-bridge.html}`, `js/design-notes.js`, `js/sample-walkthrough.js`, `studio/samples/capsule-walkthrough.json`, `studio/skills/**`; tests `tests/{agentified,design-agent,skills-pack,assemble-actions,sample-walkthrough}.test.mjs`, `tests/demo-route.test.mjs*` |
| C3C | `designers/**` except the `ux.js`, `css/base.css`, `fonts/`, `runtime/` and `standard.js` copies (edits go to `designers/_template/**` and per-site data; `designers/{pipacs,kavics}/*` regenerated by sync); `scripts/render-pieces.cjs`; `fabric-shop/**` except `js/ux.js`, `css/base.css`, `fonts/`, `runtime/`; tests `designers/_template/tests/*`, `fabric-shop/tests/*`; runs sync |

**Wave C4 (base = C3 commit)**

| Package | Owns |
|---|---|
| C4A | `js/{garment-mesh,tailor-hang,skirt-mesh,mesh-cuts,preview3d,luxe-materials,luxe-studio,finishes,mannequin,display-figure}.js`; tests of those files (as C2A + C2B) |
| C4B | `studio/index.html`, `studio/styles.css`, `studio/css/*` (the five `base.css` only together, identical), `js/{app,copy,assembly,view,views,design-dock,look-card,pieces-panel,panels,ask-panel,options-strip,lookbook-view,config}.js` (visible strings and UX fixes; `config.js` notes only), `studio/site.js`, the five `ux.js` copies (only together, identical), `scripts/{collection-template.html,build-collection.mjs}`, `studio/collection/**` (regenerated), `designers/_template/**` and `fabric-shop/**` sources (not runtime, not standard.js); tests `tests/{design-ui,view-browser,views,creator-browser,pieces-panel,collection,base-css,ux-kit,assembly,saved-looks,page-fixes,page-rules,copy-sweep,naming}.test.mjs`, `scripts/tests/style-rules.test.mjs*`, `designers/_template/tests/*`, `fabric-shop/tests/*`; runs sync and build-collection |
| C4C | `docs/brand.md`, `README.md`, `PLAN.md`, `studio/README.md`, `designers/_template/README.md` (template copy only), `fabric-shop/README.md`, `docs/hero/CHANGES.md` |

**Wave C5 (base = C4 commit; C5B rebases on C5A before capturing)**

| Package | Owns |
|---|---|
| C5A | `studio/media/hero/stills/**`, `studio/media/looks/**`, `studio/collection/**` (regenerated only), `designers/{_template,pipacs,kavics}/brand/pieces/**`, `fabric-shop/img/**` (swatches, if re-rendered); generator scripts `scripts/{render-hero-stills.cjs,render-stills.cjs,render-pieces.cjs,build-collection.mjs}` (bug fixes only, shot lists frozen) |
| C5B | `scripts/evidence/**`, `docs/hero/**` (except `brand-hashes.txt`; incl. `IMAGES.md*`, `DEMO.md*`, `UX-TASKS.md`, `CHANGES.md`, evidence images), `docs/timeline/*`, `docs/DEVELOPMENT_TIMELINE.md`, `scratch/hero/ux/VERIFY.md` |

**Never edited by anyone:** any `runtime/`, any `vendor/`, `deploy/active-origins.json`,
`deploy/origins.json`, `scripts/set-origins.mjs`, `scripts/skill-dir.mjs`, the wordmark and mark
files, `docs/hero/brand-hashes.txt`, `studio/samples/sample-body.obj`.

### 3.2 Contracts between concurrent packages

**C1**
- **K1 capsule.js exports (C1A produces; C1B, C1C, later waves consume):**
  `CAPSULE_PIECES` (the 12 of §1.3: `{uid, name, chip, kind, cut, faces, drape:'medium', reversible:true, group}`
  with `group` ∈ `top|sleeve|skirt-base|skirt-length|shorts-base|trouser-leg`), `CAPSULE_START`
  (`['n-tee','n-mini']`), `pieceByUid(uid)`, `TOP_STATES` (5), `LOWER_STATES` (7),
  `CAPSULE_GARMENTS` (47 `{key, pieces, type}`), `garmentKey(uids)`, `garmentCount()` (= 47),
  `CAPSULE_FIGURE`, `SAMPLE_FIGURE` and `BRIEF_PLACEHOLDER` (moved from hero.js), `SAMPLE_BRIEF`,
  `LOOK_LINE`, `HEADLINE` ("12 pieces. 47 garments."), `CHECK_OUTFITS` (the method-A proof outfits
  renamed; used by the render scripts). `NINE_*` names are removed. M1 already has `SAMPLE_BRIEF`.
- **K2 hero.js is deleted by C1A.** Every importer outside C1A switches by contract: `design-dock.js`
  (C1C) imports `SAMPLE_BRIEF` from `./capsule.js` (present at M1); `sample-walkthrough.js` (C1C)
  imports nothing from hero.js. `copy.js` (C1A) defines the sample notes itself and exports them as
  `SAMPLE_NOTES`; `view.js` / `app.js` (C1A) read them from `copy.js`.
- **K3 copy.js keeps its exports.** C1A changes wording only and keeps every export name and
  signature that `assembly.js`, `pieces-panel.js`, `sample-walkthrough.js` and `design-dock.js` import
  at M1 (Lode-only keys such as `REFUSE.side` / `REFUSE.renderer` stay, reworded neutrally, until
  C2C removes their callers).
- **K4 page API (C1A):** `page.loadSample("capsule", {wear?, look?})` is the one capsule entry;
  `"hero"`, `"1"` and `""` alias to it; `loadSample` returns `{ok, look, changed, message, kind:"styling"}`;
  `page.assemble` verbs and refusal codes unchanged (BUILD C6) except that no Lode code path exists.
- **K5 Standard (C1B):** `JOINS` = `skirt-length` (36 cm), `trouser-leg`, `sleeve`; `WAIST_LAP`,
  `ADJUSTERS`, `FIT_BANDS`, `MODULE_KINDS` (six kinds; `skirt-base` loses `optionalJoins`);
  `canJoin` loses its sided branch; `STANDARD_VERSION` "0.2". garment-mesh must read the skirt join
  distance from `S.JOINS['skirt-length'].distanceBelowWaistCm` (C2A removes method A's duplicate
  `SKIRT_JOIN_PROOF_CM`; in C1 both say 36).
- **K6 scope of package test runs in C1:** C1B and C1C prove their own tests green in their
  worktrees; tests owned by another package may fail there only because of that package's pending
  deletion (e.g. hero-mesh in C1B's worktree). The full suite is the gate at the close.

**C2**
- **K7 garment module output (C2A → C2B, C2C):** each built capsule module carries
  `explode: {axis:[x,y,z] (unit, world), distCm}` (sleeves 6 along the arm, lengths and legs 8 down,
  the top 4 up, bases 0), `zipTapes: [{join, mesh}]` (zip-tape meshes, tagged
  `userData.zipTape = joinId`, ready for a highlight), `labelAnchor: [x,y,z]`, and every cloth
  geometry a float attribute **`aoShade`** in [0.55, 1] (1 = unoccluded). Build options read from
  `ctx`: `ctx.capsule` (the capsule draw path), `ctx.lacing` (`'hide'|'show'`), `ctx.tabs`
  (`'show'`). Nothing else changes in `buildOutfit`'s signature.
- **K8 stage (C2B → C2C, C3A, C5A):** `ctl.explodeLook(on, {labels:true}) → Promise<[{uid, label, x, y}]>`
  (0.6 s; restores exact transforms; no-op without `explode` data);
  `ctl.setOutfit(drafts, {animate:{attach:[uid], remove:[uid]}})` (slide 10 cm along `explode.axis`,
  zip highlight 0.5 s; swap = remove then attach in 1.2 s; reduced motion: highlight only);
  `renderShot(shot, {apart:true, lacing:true, closeup:'waist-left'|'side-lacing'})`. Missing data
  never throws.
- **K9 page (C2C → C3A, C3B):** `CAPSULE_LOOKS` (the six of §1.7, `{id, name, wear:[{uid, face}]}`)
  in `capsule.js`; `page.usePreset(id)` for a `CAPSULE_LOOKS` id calls `loadSample('capsule', {wear})`;
  `C.lookName(worn) → {label, cell:{top, lower}, matched}`; `page.counter() → {worn, found, pieces:12, garments:47}`;
  the capsule draw path is on whenever every worn module is a capsule piece.

**C3**
- **K10 look ids and enum (C3A ↔ C3B):** `PRESETS` ids = `DESIGNED_PRESETS` ids = the six in §1.7, in
  that order; C3B re-measures the budget with them.
- **K11 walkthrough sentences (C3B → C3A, C5B):** the exact sentences of §1.8 are the Home "Try"
  hints and the evidence script lines.
- **K12 partner tags (C3C):** "Fits the SZUGAR capsule: zips onto your crew top's cap" (sleeves),
  "…onto your shorts" (legs), "…onto your mini" (lengths). Partner cuts are copied exactly from §1.3.

**C5**
- **K13** C5A commits all renders first; C5B prepares its scripts in parallel, then rebases on
  `capsule/C5A` and captures. Still filenames are frozen from C3A, so no HTML changes in C5.

---

## 4. Packages

Common acceptance for every package: its owned tests green in its worktree (`node --test <files>`),
browser checks on a spare port 9190-9199, no file outside its row edited, the handoff note written,
screenshots looked at. Garments are judged against `method/compare.jpg` column A: the same clean
tailoring (pressed legs, clean fork, clean pencil, flush sleeve head), never the round-3 faults
(centre pouch, seat cling, thigh prints, clefts).

### Wave C1: Method A in, Lode out

**C1A Merge method A; stage and page de-Lode; capsule data locked.**
1. Step 1 (alone, first): in a worktree on `afe8661`, `git merge --no-ff 9ea6a79` (brings `bcf2fef`
   and its parents). Resolve the `app.js` import conflict by keeping both lines for now. Run
   `npm run test:studio`; fix only merge fallout. Commit M1 and tell the integrator its sha.
2. Delete `hero.js`, `prepared-drapes.js` and the Lode code paths in the files this package owns:
   `garment-mesh.js` (`wrapZipOnBase`, the clasp plate, `addVeinClasp`, the skirt-base wrap hookup,
   wrap-zip girths, `wrapFit`, `buildWrapProcedural`, the `wrap-extension` default builder, the wrap
   logic in `wornDrafts` / `fitContexts`, `mctx.wrapBase`, clasp in `luxeFinish`; keep
   `registerBuilder`, rolled edges, 1B geometry and the generic anchors / explode fields),
   `preview3d.js` (`WRAP_STILL`, clasp materials and `MATTE_TRIMS` entry, the drape loader and
   `preloadClasp`, the wrap branch of `showJoins`' explode), `app.js` (Lode imports, wrap entries in
   `BASE_OF` / `SLOT_OF`, the `canAttachHere` wrap filter, `renderingFor` wrap, Lode detail in
   `piecesInLook`, the `editPiece` gather branch, the Lode sample), `view.js` (See the clasp,
   `claspRow`, the wrap hotspot → the generic `join:<id>` anchor of any OK shelf piece, Compare
   labels "Before / After"), `copy.js` (wrap wording; K3), `lookbook-plan.js` (the 4A Lode lookbook),
   `_headers` (drape rules), `index.html` (`#see-clasp`).
3. `capsule.js` to K1 and §1.3 exactly (rename uids, A-line midi, softened bell, wide legs; drop the
   tank and the satin waistcoat). `loadSample("capsule")` is the default sample (K4).
4. Tests: delete `hero-mesh`, `hero-spec`, `prepared-drape` (list them); rewrite the Lode cases in the
   owned tests on capsule fixtures; new `capsule.test.mjs`: 12 pieces draft `ok` with status D and no
   concept features; only the bell has a `sleeve.shape` and only with `profile:'custom'`; only the slim
   and wide legs carry `leg.shape`, at exactly §1.3; 47 unique sets equal `garmentCount()`; every set
   buildable by `canAttach`; sleeves on the waistcoat → `missing-join`; a second sleeve pair, length or
   leg pair → `occupied`; legs on the mini / a length on the shorts refused.
- Acceptance: `?sample=capsule` (and `?sample=hero`) opens Tee + mini at 1440 and 390 with no console
  errors; attach long sleeves, reverse, remove work; `grep -rnE 'hero\.js|prepared-drapes|wrap-extension|wrap-zip|clasp|LODE_' studio/js`
  finds nothing in C1A's files.

**C1B Fit Standard and drafting de-Lode (all four `standard.js` copies in one commit).**
- In all four copies at once: drop `JOINS['wrap-zip']`, `WRAP_ZIP_FORMULA`, `skirt-base.optionalJoins`,
  `MODULE_KINDS['wrap-extension']` and the sided branch of `canJoin`; set
  `JOINS['skirt-length'].distanceBelowWaistCm` to 36 with its `where` text ("36 cm below the
  waistline (the skirt base is a mini)"); keep `WAIST_LAP`, `ADJUSTERS`, bands, `STANDARD_VERSION`
  "0.2". md5 of the four copies = 1 value.
- Drafting: delete `garments/wrap.js`; in `skirt.js` delete `WRAP_ZIP_DEFAULTS`, `wrapZipLine`,
  `lodeBase` and the mirroring, **keep the gather fix** (`gather-fit.test`) and the optional lip hem;
  `garments/index.js` drops the wrap module, `draftWrap`, `DESIGN_KINDS` wrap, `MISSING['wrap-zip']`
  and the wrap-zip branch, keeps the frozen six `KINDS`; `design-spec.js` drops the wrap-extension
  vocabulary, `wrapZip` / `hemLip` clamps tied to the wrap and the `BORROW_INTO` clasp hardware.
  The mini and lengths draft from the 36 cm join (lengths keep absolute hems).
- Regenerate `tests/fixtures/design/*` with the drafter; update tests that pin 30 cm or wrap lines;
  delete `standard-wrap.test.mjs` (list it); new `standard-capsule.test.mjs`: three joins only; the
  mini's drafted length is 36 cm; knee and midi hems unchanged in absolute position; every capsule
  cut (§1.3, copied as literals) drafts at bands A-F.
- `node designers/sync.mjs`; the partner Fit Standard pages lose the wrap-zip row; the partner
  `shop.cases.mjs` wrap-extension lines become a kind the shops do not sell (e.g. a made-up kind
  string) without weakening the assertion. Run the four `build_network --check`.
- Acceptance: owned tests green; `grep -rn 'wrap' standard/ studio/js/standard.js studio/js/garments studio/js/design-spec.js`
  shows no wrap-zip / wrap-extension; partner pages render the three joins.

**C1C Blender offline library; assembly, walkthrough and shelf de-Lode.**
- `git mv` the reusable scripts to `scripts/drape-library/` (`export-body.mjs`, `quantize.mjs`,
  `render_qa.py`, `render-qa.sh`, `sheet.py`, `package.json`, `package-lock.json`); rewrite
  `export-body.mjs` to export the display figure plus a named capsule piece from `capsule.js` (no
  hero.js, no wrap.js). Delete `drape_wrap.py`, `make_clasp.py`, `make_refs.py`, `manifest.mjs`,
  `check.mjs`, `run.sh`, `cfg/`. Copy method B's scripts from
  `scratch/hero/capsule/method/blender/` (`garment.py`, `lowers.py`, `sleeves.py`, `sim.py`,
  `render.py`, `compose.py`, `glb.py`, `meshslice.py`, `preview.py`, `plot_pieces.py`,
  `export-scene.cjs`, `probe-scene.cjs`) into `scripts/drape-library/capsule-sim/` without caches,
  renders, logs or `dbg*` files, with machine-specific absolute paths made relative.
  `scripts/drape-library/README.md`: offline only, never loaded by a site, how to run.
- Delete the Lode outputs: `studio/media/hero/drapes/`, `drapes.json`, `clasp.*.glb`,
  `docs/hero/drape/`, `docs/hero/refs/{branch-object,hip-drape-study}.png`, `drape-hash` and
  `drape-manifest` tests (list them). New `scripts/tests/drape-library.test.mjs`: every `.mjs`/`.cjs`
  there passes `node --check`, none imports `hero.js`, `wrap.js` or `drapes.json`, and nothing under
  `studio/`, `designers/` or `fabric-shop/` references `drape-library`.
- `assembly.js`: remove `wrapSide` / `zipSide`, the `side` check, the wrap-vs-length `renderer` rule
  and `baseName:"mini"`; keep the check order, `BASE_OF` / `JOIN_OF`, VERBS and CODES.
  `sample-walkthrough.js`: delete the wrap helpers and the gather handler; add generic `if` guards
  (`worn:<uid>`, `face:<uid>=side1`) and handlers `attachNamed`, `removeNamed`, `reverseNamed`.
  `capsule-walkthrough.json` skeleton (undo, save, open, attach, remove, reverse) replaces
  `hero-walkthrough.json`. `design-dock.js` loads the capsule sample (K2). `pieces-panel.js`: drop the
  wrap reselect.
- Rewrite assembly, assemble-actions, sample-walkthrough, pieces-panel and creator-browser on capsule
  fixtures (attach long sleeves, swap a length, remove the mini takes its length, reverse, save /
  open). Same or more assertions as before.
- Acceptance: owned tests green (creator-browser on a 919x port copy); `grep -rn 'Lode\|wrap\|gather' studio/js/{assembly,sample-walkthrough,design-dock,pieces-panel}.js` clean
  of Lode meaning.

### Wave C2: Garments that look like method A, fixed

**C2A Garment geometry and the puzzle on the cloth** (`garment-mesh.js`, `tailor-hang.js`, capsule
draw path only; every other garment draws as before and its tests pass unchanged).
1. **Mini:** slight A-line from the high hip (hem round = drafted base hem, never a cylinder), soft
   hem: a rolled edge plus a gentle low wave (≤ 0.6 cm), no box corners at the side seams; no boxy
   read from the three-quarter view.
2. **A-line midi:** hangs from the 36 cm join to the drafted A-line hem circumference with 5-7 soft
   flutes (≤ 1.5 cm), swinging clear of the legs, hem level within 1.5 cm, no knee print. "More flow"
   than the method-A pencil, never a skater flare.
3. **Wide legs:** tubes from the leg join following the drafted rings, falling almost straight from
   the hip, pressed front crease, the hem just breaking on the shoe; no palazzo, no inner-thigh cling;
   the fork as method A.
4. **Sleeves:** the bell spreads from the elbow along the custom rings, level hem, no flipped rim;
   remove the vertical dark shading line down the sleeves (weld normals across the underarm seam
   column); remove the light inner rim at the long-sleeve wrist (turn the cuff edge inward in the
   face colour / self-lined rolled edge); round the square shoulder by lowering and rounding the cap /
   crown peak so the sleeve head follows the deltoid (C2B softens the figure's deltoid; judged together
   at the close).
5. Read the skirt join from the Standard (K5) and delete `SKIRT_JOIN_PROOF_CM` and the length trim.
6. **Puzzle on the cloth (§1.6):** tonal zip tape + pull at every join, the waist-lap stitch line,
   visible waist tabs on the mini and shorts base, lacing drawn only with `ctx.lacing:'show'`, the
   `explode` / `zipTapes` / `labelAnchor` outputs (K7).
7. **Soft AO:** the `aoShade` attribute (K7) from clearance, under-lap below hems and the waist lap,
   cavity and seam valleys (shading.md §3.3 b), one pass per rebuild, ≤ 5 ms on the 390 profile.
- Tests: `capsule-geometry.test.mjs` (one zip tape per worn join, none hidden in luxe; tabs present
  in luxe for the capsule; lacing hidden unless `show`; `explode` axes per kind; `aoShade` in range
  on every cloth geometry; bell radius grows monotonically from elbow to hem; mini hem round ≥ hip +
  6 cm; wide-leg hem round within 3 % of the drafted ring); `tailor-hang.test.mjs` (no vertex inside
  the body; trousers fork below the body by method A's 2.75 cm; no self-intersection at the
  waistband). Front, three-quarter, side and back of every outfit in `CHECK_OUTFITS` reviewed
  against compare.jpg column A.

**C2B Stage shading, figure, explode and motion** (`preview3d.js`, `luxe-materials.js`, `mannequin.js`, …).
1. shading.md §7 step 1: drop `iblIrradiance *= 0.7`, crepe specular 0.35 → 0.9, sheen not reduced
   on dark faces, hemisphere fill ≤ 0.05, delete the dead `blurSamples`.
2. Step 2: `drawFabricNormal` (Sobel of the existing height tiles): crepe **micro normal** 256² over
   1.5 cm, the shared **hand / fold normal** 128² over 30 cm (slopes ≤ 3°, stretched along the grain),
   a rough + mottle tile; `makeFaceMaterial` normal-map path (UDN blend), Toksvig roughness, mottle,
   anisotropy ≤ 8 desktop / 4 phone; no smoothNormals change that would undo method A's welded normals.
3. Step 3 (shader side): multiply `aoShade` into indirect diffuse and specular; mannequin cavity AO
   (armpits, under-bust) and ring darkening at necklines, armholes and hems; a faint gesso normal.
4. Colour: `STAGE_ALBEDO` slightly richer (§1.2); Pearl clean, Ink folds visible, Camel browner, not
   mustard, Oxblood burgundy-brown. Mannequin #7E6A5E kept, deltoid softened (rounder shoulder point),
   clay fingertips kept.
5. `explodeLook`, the attach / remove / swap animation and the `renderShot` options (K8).
6. Budget: with the heaviest capsule look (crew top + bell + mini + midi), mid tier at 390×844:
   ≤ 150k triangles, ≤ 60 draw calls, texture memory ≤ 32 MB; no new vendored file, no GTAO / composer.
- Tests: `capsule-shading.test.mjs` (normal-map path on crepe, Toksvig define present, `aoShade` read,
  albedo table values), `explode.test.mjs` (each module moves along its axis by its distance and
  returns exactly; no-op without data), stage-api updated; a scratch perf script records
  `renderer.info` at both sizes in the handoff.

**C2C The puzzle in the page.**
- `capsule.js`: `CAPSULE_LOOKS` (§1.7), garment words and the name tables (§1.5), shelf groups.
- `copy.js lookName` and the counter (§1.5); generic `occupied` ("The {base} already has {ext}
  zipped on. Swap it instead."), `missing-join` ("The waistcoat has no sleeve zip. The crew top does."),
  status lines "Same piece, second face.", "Same shorts, new legs.", "Same mini, new length.", and the
  waist-tab line; remove the Lode-only keys and their callers (K3 ends here).
- `assembly.js`: removing a base takes its extensions to the shelf; swap only same-kind extensions.
- `pieces-panel.js` + `create.css`: grouped rows (Tops, Sleeves, Skirt lengths, Shorts and legs) with
  chips; Attach, Swap when one of that kind is worn, folded "Needs the crew top / the mini / the
  shorts" otherwise.
- `view.js` + `index.html` toolbar: **Pieces apart** beside Show joins (calls `explodeLook`, shows
  labels; hidden if the stage lacks it); the live garment label and counter above the figure; attach
  / remove / swap pass `animate` to `setOutfit` (K8).
- `app.js`: `usePreset` routing and the capsule draw path rule (K9); `page.counter()`.
- Check-sheet renderer: `render-capsule-proofs.cjs` + `capsule-contact-sheet.py` render, into
  `scratch/hero/capsule/check/`, the 12 flats, every look of §1.7 (front, three-quarter, side,
  back), the 6 × 8 grid of 47 thumbnails, a pieces-apart still, a mid-swap still (slim ankle legs off,
  wide legs on), the waist-tab close-up on buttons 1-3 and the side lacing open / closed; delete
  `render-method-a.cjs` after folding its shots in.
- Tests: `naming.test.mjs` (Tee + mini; all-Ink long sleeves + mini + midi = Long-sleeve midi dress;
  one reversed piece drops back to separates; Sleeveless wide-leg jumpsuit; each sleeve word), capsule
  (looks valid, use all 12 pieces, Oxblood once), pieces-panel (Swap not Attach when a pair is worn),
  saved-looks (save / reopen a capsule look exactly), creator-browser (the §1.8 hand steps).

### Wave C3: Site content

**C3A Studio Home, How it works, Collection, stills.**
- Home: H1 "12 pieces. 47 garments.", sub-line §1.1, **Try the sample** (`?sample=capsule#create`) and
  **See all 47** (the grid); the hero loop of 9 stills (1 Tee + mini · 2 long sleeves zip on · 3 midi
  zips on · 4 reversed to Ink: Long-sleeve midi dress · 5 pieces apart · 6 shorts + slim ankle legs:
  Long-sleeve jumpsuit · 7 mid-swap to wide legs · 8 Sleeveless wide-leg jumpsuit in Camel ·
  9 Oxblood waistcoat + pencil skirt) ending on the headline; the 6 × 8 garment grid (corner "12
  pieces", tops down, lowers across, 35 inner cells named by §1.5) with tap-to-show pieces; the flat
  lay of the 12 pieces with zip edges; featured card = `jumpsuit`. Delete every `lode-*` still and the
  Lode preload / hero picture.
- How it works: five frames, each a still with visible zip tapes: Zip on (sleeves onto the cap) ·
  Snap together (top over the mini: a dress when the colours match) · New shape (slim legs off, wide
  legs on) · Turn it inside out · Grows with you (waist tab close-up; lacing close-up beside it).
- Collection: `PRESETS` = the six looks (K10), the page opens on `tee-mini`; `build-collection.mjs`
  rebuilds `studio/collection/` (index with the grid + six look pages with "The pieces" chips and
  "Also makes"); delete the old six pages and `media/looks/<old>`; render `media/looks/<id>/*` and the
  Home stills with C2's geometry (`render-stills.cjs`, `render-hero-stills.cjs`; filenames frozen
  for C5A); capsule lookbook in `lookbook-plan.js`; `STUDIO_FACES` and look-card casing.
- Tests: rewrite ORBIT / Lode cases (presets "opens on tee-mini"; `FACE_COLOURS` = 11 stays),
  collection, lookbook-plan, design-ui, views, view-browser, preview3d-design, design-page; new
  `home-capsule.test.mjs` (headline, 47 = 5 + 7 + 35 cells, every still exists and is within the
  size budget, no `lode` / `clasp` / `wrap` / `Orbit` strings on Home or the collection).

**C3B Assistant, walkthrough, knowledge.**
- `DESIGNED_PRESETS` = the six ids (K10). Hocon: replace the "asymmetric wrap maxi with one bare
  shoulder" example with "Swap my skirt for trousers, then make them wide-leg." and every Lode / wrap /
  clasp line one for one with shorter capsule wording; no new verb or enum. Studio instructions
  ≤ 4,940 and first call ≤ 15,700 (re-measure; record both).
- `design-notes.js` puzzleware guide and `skills/knowledge/26-puzzleware.md` rewritten around the
  capsule: three systems and their joins; one sleeve pair / length / leg pair at a time; remove a base
  to take its extensions; the waistcoat takes no sleeves; the naming rule; take off a length, zip on a
  new shape with remove + attach so the change shows. `PUZZLEWARE` regex drops lode, clasp, gather,
  deepen; adds capsule, waistcoat, bermuda, jumpsuit, wide-leg, a-line, sleeves. `topics.json`,
  `npm run build:skills`, `build_network --check`.
- Walkthrough: complete `capsule-walkthrough.json` and handlers for the §1.8 sentences (`sleeveStyle`,
  `lengthStyle`, `skirtToTrousers`, `legStyle`, `matchFaces`), the refusal guarded by
  `worn:n-waistcoat`.
- Tests: sample-walkthrough (each §1.8 sentence hits its intent and produces exactly the calls in
  §1.8; the route ends with "Weekend" saved and reopened), assemble-actions (the two assistant turns
  through `change_outfit`), agentified / design-agent / skills-pack updated, new `demo-route.test.mjs`
  (the full no-key route from Tee + mini to Long-sleeve wide-leg jumpsuit, labels at each step).

**C3C Pipacs, Kavics and the Remnant Room.**
- Through `designers/_template` + per-site data + `node designers/sync.mjs`: both shops become
  independent makers of capsule add-ons cut to the Fit Standard; remove the chrome / thorn / holo /
  mercury pieces, gauntlets, parachute, bell-bottoms and signal / lilac / ice reverses.
  **Pipacs** sells the sleeves: Long, Elbow and Bell in Pearl / Ink (cuts exactly §1.3) plus Camel /
  Ink Elbow and Bell colourways. **Kavics** sells the legs and lengths: Knee legs, Slim ankle legs,
  Wide legs, Knee length, Midi length in Ink / Camel plus Camel / Pearl Wide legs and Midi colourways.
  Tags per K12. Re-render `brand/pieces` with `render-pieces.cjs` on the clay figure; rewrite
  `catalogue.json`, `shop.cases`, partner hocon wording (instructions only shrink; < 5,000).
  A `shop.cases` entry checks that a Pipacs sleeve attaches to the crew top and a Kavics leg pair to
  the shorts in the Studio (`canAttach`).
- **Remnant Room** (`fabric-shop/js/catalog.js`, `index.html`): wool crepe in Ink, Pearl and Camel and
  an Oxblood crepe remnant for the waistcoat reverse; each card says what it cuts ("1.4 m: one crew
  top", legs, lengths), the metres computed once from the drafted patterns (`estimateFabric`) by a
  scratch script and pasted as data; remove holo PU, chrome-foil satin, "Liquid chrome" and the
  `chip-lame swatch--chrome`.
- Tests: partner shop cases and the fabric-shop tests updated for the new catalogue; no `chrome`,
  `holo`, `lode` strings in either site's sources (runtime excluded).

### Wave C4: Tune, words and brand

**C4A Garment and stage tune.** Fix what the C3 close review found on the check sheet and the live
pages (`$SCRATCH/review-C3.md`, written by the integrator): zip tape tone (a fine seam, not a stripe),
skirt seam at 36 cm, slit flash at the knee length, the bell inside on the live (not self-lined)
stage, the wide legs' fall, camel against the figure, shoulder roundness, phone perf. No new
features. Tests of the owned files stay green; before / after pairs in the handoff.

**C4B Copy and UX fix-up.** One pass over every visible string on the four sites for the capsule
(Studio, partner template, Remnant Room): no Lode, chrome, wrap, clasp or Orbit wording; the
`--silver` selection ring becomes an Ink ring and the `--chrome` alias goes (the five `base.css` only
if needed, identically); the known UX items from `waves.md` that still apply (Matte mode showing the
reverse, CSS uppercase rules, "Less" ::before, studio back link `?look=`, old font files). New
`scripts/tests/style-rules.test.mjs` for the rules it adds. Run sync and build-collection.

**C4C Brand guide and docs.** Rewrite `docs/brand.md` around the capsule (palette with swatch and
stage hexes, the clay mannequin, matte crepe, zip-tape and pieces-apart rules, photography: Finished
mode, clay figure, warm ivory field, JPEG q70-80), without chrome emphasis, keeping the wordmark hash
table and the 4C name checker green; README, PLAN, studio and partner READMEs; `docs/hero/CHANGES.md`
consolidated (deleted tests, renamed copy, the wrap-zip removal, the 36 cm join).

### Wave C5: Final renders and evidence

**C5A Final stills and piece renders.** Re-run, on the C4 tree, `render-hero-stills.cjs`,
`render-stills.cjs`, `build-collection.mjs` and `render-pieces.cjs`; same filenames, sizes within the
§2 budget; every image looked at; every committed image checked against `ref-hashes.txt`; provenance
lines for `IMAGES.md` in the handoff.

**C5B Screenshots, demo evidence and docs.** After C5A lands (K13): the 90-second route (§1.8) at
1440×900 and 390×844 frame by frame, the no-key walkthrough run, the assistant turns through the relay
harness or the scripted model, the four sites' first screens, the grid, pieces apart, the mid-swap,
the waist-tab and lacing close-ups, save / reopen, the `missing-join` refusal; `docs/hero/DEMO.md`
(script and timings), `IMAGES.md`, `UX-TASKS.md`, final `CHANGES.md` entries, timeline entry.

---

## 5. Wave close (run by the integrating session after every wave; adapted from BUILD §8)

`$SCRATCH` is the session scratchpad (never inside the repo). Run on the integration tree after the
package branches are merged (squash, or `git apply --3way` of each package's diff against its base),
before the wave commit.

```sh
cd /home/user/hackathon-ideas
node designers/sync.mjs                                   # C1, C3, C4 (template or standard changed); must leave runtime/ alone
md5sum standard/szugar-fit-standard.js studio/js/standard.js designers/{pipacs,kavics}/js/standard.js | awk '{print $1}' | sort -u | wc -l   # 1
md5sum studio/js/ux.js designers/{_template,pipacs,kavics}/js/ux.js fabric-shop/js/ux.js | awk '{print $1}' | sort -u | wc -l                # 1
md5sum studio/css/base.css designers/{_template,pipacs,kavics}/css/base.css fabric-shop/css/base.css | awk '{print $1}' | sort -u | wc -l  # 1
grep -q '"profile": "local"' deploy/active-origins.json && echo local-ok
git status --porcelain -uall | cut -c4- | sort > $SCRATCH/wave-files.txt
grep '/runtime/' $SCRATCH/wave-files.txt ; echo "runtime-untouched if nothing above"
sha256sum -c docs/hero/brand-hashes.txt                   # wordmark starts d737ebce308470fd
B=/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/build_network.mjs
node $B studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node $B designers/pipacs/pipacs.hocon --manifest designers/pipacs/agent-manifest.json --check
node $B designers/kavics/kavics.hocon --manifest designers/kavics/agent-manifest.json --check
node $B fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
node scripts/build-skills.mjs --check
node scripts/build-collection.mjs --check 2>/dev/null || true   # where the generator offers --check
npm test 2>&1 | tail -12                                  # fail 0; skipped 1; total >= previous wave minus listed deletions
# founder images: none of the changed or new images may match a reference hash
grep -v '^#' scratch/hero/ref-hashes.txt | cut -d' ' -f1 | grep -v '^$' > $SCRATCH/ref.txt
test -s $SCRATCH/ref.txt || echo "STOP: ref list empty"
grep -iE '\.(png|jpe?g|webp|avif|gif|heic)$' $SCRATCH/wave-files.txt | xargs -r sha256sum | grep -F -f $SCRATCH/ref.txt && echo "STOP: founder image in the tree"
# Lode gate (from C1 on): no Lode code or copy outside history docs and scratch
git grep -nIiE '(^|[^a-z])lode([^a-z]|$)|LODE_|wrap-extension|wrap-zip|wrapZip|clasp|prepared-drapes|drapes\.json|hero-walkthrough' -- studio designers fabric-shop standard scripts ':!**/runtime/**' ':!**/vendor/**'
# ("explode" / explodeLook must not trip it: the pattern needs a non-letter before "lode")
# C1 and C2 allow only Home's Lode copy (hero picture, preload, how-it-works strip), the lode-* stills, stills.json, the old collection pages/media and the hocon example line
# (replaced by C3A); from the C3 close the gate must print nothing
# image budget (C3, C5): list new or changed images over the §2 limits
grep -iE '\.(jpe?g|webp|avif)$' $SCRATCH/wave-files.txt | xargs -r ls -l | awk '$5 > 153600 {print "OVER:", $9, $5}'
# ownership: every line of wave-files.txt must be a path this wave's matrix (§3.1) assigns, or a sync / generator output
```

Then:
1. **Budgets:** record the Studio instructions length and the first-call size from the agentified test
   output (≤ 4,940; ≤ 15,700) and the partner instruction lengths (< 5,000).
2. **Capsule checks:** `node --test studio/tests/capsule.test.mjs` reports 12 pieces and 47 garments.
3. **Smoke (C1 on):** with the servers on the main tree (`bash scratch/servers/start.sh`), at 1440 and
   390: Home → Try the sample → Tee + mini → attach long sleeves → attach midi → reverse top and
   sleeves → Pieces apart (from C2) → remove → save → Your looks → reopen; no console errors, no
   sideways scroll; screenshots to `$SCRATCH/C<n>/`.
4. **Check sheet (C2 on):** run C2C's renderer into `scratch/hero/capsule/check/`; look at every
   image against `method/compare.jpg` column A and §1.6; write `$SCRATCH/review-C<n>.md` (what passes,
   what C4A must fix).
5. If a test fails, the package that owns the failing test or the code that broke it fixes it before
   the commit; no test is weakened or deleted to pass. Deleted Lode tests from the handoff notes are
   appended to `docs/hero/CHANGES.md`.
6. Commit `Capsule C<n>: <packages>` with the attribution lines, append a line to
   `scratch/hero/waves.md` (sha, packages, test counts, deploy run, merge notes, invariants, known
   gaps), push `feature/hero-puzzleware`, open the Studio preview once and run the sample route.
7. Remove the wave's worktrees.

---

## 6. What does not change

The UX redesign (DM Sans, warm ivory `#F6F2EA`, router `#home/#create/#how`, one-workspace Create,
panels, look card, lazy boot, phone layout), the Ask sheet and the five `ux.js`, the assembly and
saved-looks engine (`page.assemble`, VERBS, `szugar.saved.v1`, undo, per-piece `faceOut`), the
`change_outfit` wearing verbs, the C1 stage API, luxe materials and finishes, the Fit Standard's six
kinds, `WAIST_LAP`, adjusters and bands, the gather fix, the partner template mechanics and
`sync.mjs`, the Remnant Room 3E UX, deploy.yml / DEPLOY.md and the four-site previews, the evidence
harness.
