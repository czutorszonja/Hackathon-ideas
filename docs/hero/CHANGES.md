# Hero build: changes and deleted tests

The record of what the hero build changed on the four sites, and of every test it deleted. Tests are
deleted only with the feature they checked (BUILD-CAPSULE §2); each wave close appends the list from
the package handoff notes here. This file is history: it names retired features so that a reviewer
can see where they went.


## Paper-doll Studio review (21 Dec 2026)

- “Try the midi” zips the length onto the mini. “Fit the waistcoat looser” explains the
  limitation and leaves the outfit alone. Named fittings now require an exact catalogue
  name or ID. Numbered results still work. Only public catalogue data is shared with the
  worker. Uploads and Demo sales stay in the browser.
- Home puts Ask, Try the sample and What the agents do together. Phone visitors can
  swipe through the pieces and five steps. All four requested WebPs are under 150 KB.
  Pattern labels reuse measurements while moving. All 72 comparison drafts were identical.
- Shared files under `studio/` are `index.html`, `ai.html` (restored the no-setup explanation),
  `fallback/script-model.mjs`, `fallback/handler.mjs` (reject credential fields on chat
  and model discovery), `js/garments/labels.js`, `szugar_studio.hocon` and its built network.
  Added coverage in `tests/{agentified,fallback,workshop}.test.mjs`. No new tools or
  options. The instructions now describe the existing `get_studio_state.browse`,
  `change_outfit` with `do="try"` and `set_cloth.palette`. No runtime or deployment changes.
- Claude, check the starter-kit version before merging. Both bundled runtimes match
  `cognizant-ai-labs/agentic-web@eb7a0986`. Its `build_network.mjs --check` passes with the
  existing partner_rules warning. The newer checker at `59efd729` rejects the original
  branch too. It expects website tools listed on individual agents.
- `npm test` passed (830 passed, 86 browser skips, one optional Fashionpedia skip).
  Separate Chromium runs passed both home sizes, style and overflow checks, the workshop
  beside Ask, real no-key routing and fitting a design through PDF export. The Ask sheet,
  paper-doll click and workspace controls passed without WebGL after timing issues.
  Claude, please rerun the browser suite with hardware acceleration before merging.
  The §1.8 walkthrough timed out clicking Midi length on software WebGL. Assembly, undo
  and all 47 save/reopen checks passed separately. No test limits were changed.

## Offcuts to accessories, across the two sites (20 Dec 2026)

The Studio's cutting layout now lists its separate offcuts (up to five per lay, largest first,
`fabric.leftovers.offcutsCm` in the studio state). The Remnant Room gains a read,
`suggest_offcut_makes` (`fabric-shop/js/offcuts.js`), on its page and shared with every site
through its bridge: it checks nine small makes (tote, fruit bag, tie belt, scarf, pocket square,
headband, zip purse, hair bow, scrunchie) against the offcuts and returns those that fit, with a cut
list, notions and how to sew, plus its charity trims for scraps. The Studio's assistant sends the
offcuts to The Remnant Room (after the consent card), whose assistant calls the read. No test was
deleted.

## The Remnant Room and the offcuts in view; real cloth pictures (20 Dec 2026)

The Studio home gains a fifth step, "Nothing goes to waste", and links to The Remnant Room in
step 3, beside the agent files and in the footer (their address comes from `config.js`). The
"Cutting layout and leftovers" panel opens by default, and the Ask panel has a fourth chip, "What
can I make from the leftovers?", which the no-key walkthrough answers from the cloth estimate. The
Remnant Room's cards now show photographed cloth: Poly Haven fabric scans (CC0) relit and baked in
each stocked colour by `scripts/bake-cloth.py` (46 pictures, about 24 KB each); the CSS swatches
stay as the fallback. No test was deleted.

## The home says what the agents do (20 Dec 2026)

For the submission, the home leads with the agentic web brief. The hero gains an eyebrow ("An open
agentic website"), a line on what the assistant does and four chips; its second action is now
**What the agents do** (`#agents`), a new four-step section with an **Ask the assistant** button and
links to `agent-manifest.json` and the network JSON. Removed from the home: the 47-garment grid
(it stays on `collection/index.html`), the featured jumpsuit and the Collection nav link.
`build-collection.mjs` now writes only the pieces block into the home. No test was deleted; the home
tests in `design-ui`, `home-capsule` and `collection` were rewritten for the new layout.

## Two agents and private-context rules (19 Dec 2026)

To meet the spec's §6 interoperability checks (a two-agent network that calls an internal agent),
the Studio network gains an internal agent, `szugar_cutting_room`, for patterns and cloth. The front
agent hands those questions to it with one new "How to work" line; the intro and the body-change
line lost a few words to keep the instructions under their cap (4,942 of 4,950). The first model
call grows by the new tool (+450 characters, 15,460 of 16,000). Both networks now carry explicit
`allow` rules for private context (`sly_data`) that name no field, so nothing private passes to
or from a partner. No test was deleted; `agentified.test.mjs` gains two tests and its ledger a row.

## Summary: the capsule replaces Lode (4–5 Dec 2026)

On 4 Dec 2026 the founder replaced the hero look, Lode (a silver one-shoulder bodice and mini with a
chrome wrap, a wrap zip and a clasp, draped in Blender), with the **SZUGAR capsule: "12 pieces. 47
garments."** Twelve reversible everyday pieces in matte wool crepe (Ink, Pearl, Camel; Oxblood only
inside the waistcoat) zip and snap into 47 garments (5 top states + 7 lower states + 35 pairs). She
compared two ways of drawing them (method A, the browser "tailor-hang"; method B, a Blender cloth
bake) and chose the browser method: no Blender on the sites and no paid server. The Blender scripts
stay as an offline tool in `scripts/drape-library/`.

| Wave | Packages | Tests after the wave |
|---|---|---|
| Wave 4 (`afe8661`, the last Lode wave) | 4A prepared drape, 4B copy sweep, 4C brand guide | 853 (852 pass, 1 skipped) |
| Capsule C1 (`9b7e728`) | C1A method A merge, stage and page de-Lode · C1B Fit Standard and drafting de-Lode · C1C Blender offline library, assembly and walkthrough de-Lode | 839 (838 pass, 1 skipped); 41 deleted, see below |
| Capsule C2 (`1e5eb8a`) | C2A capsule geometry and the puzzle on the cloth · C2B matte crepe shading, figure, Pieces apart · C2C the puzzle in the page | 882 (881 pass, 1 skipped) |
| Capsule C3 (`94e9ffe`) | C3A Home, How it works, Collection, stills · C3B assistant, walkthrough, knowledge · C3C Pipacs, Kavics, The Remnant Room | 906 (905 pass, 1 skipped) |
| Capsule C4 | C4A garment and stage tune · C4B copy and UX pass · C4C brand guide and docs | 925 (924 pass, 1 skipped) |
| Capsule C5 (`1f618fa`) | C5A final stills and piece renders (`760cd22`) · C5B screenshots, demo evidence and docs | 925 (924 pass, 1 skipped); no test added or deleted |
| Capsule CF (`b374bde`) | CFA garment and stage fixes · CFB UX and copy fixes (from the two judges' reviews) | 926 (925 pass, 1 skipped); no test deleted |
| Capsule CE | CEA evidence, docs and the founder summary (re-captured on the CF tree) | no test added, changed or deleted |
| Retirement (13-18 Dec 2026) | Pipacs and Kavics retired: Studio page and state, Studio assistant and network, hosting, shared copies, The Remnant Room, docs, evidence (see below) | 851 (850 pass, 1 skipped), from 986: 138 designer tests and 9 collective tests deleted, 12 added; see below |

The one skipped test needs a local Fashionpedia file (`FASHIONPEDIA_JSON`).

## Deleted tests

Only wave C1 deleted test files (C5 and CE deleted and added none; CF deleted none). The Lode wrap, its wrap zip, the clasp, the baked Blender drapes and
the Lode sample were deleted in C1, so the tests that checked only them went with them; their
still-valid checks moved into the new tests named below. Waves C2, C3 and C4 deleted no
test (C2C deleted the script `scripts/render-method-a.cjs`, folded into the check-sheet renderer;
it had no test). Every other Lode case in a kept file was rewritten on capsule fixtures, never
dropped: for example the design-ui "Lode lookbook (4A)" case became "the capsule lookbook".

| Package | Deleted test file | Tests | Reason |
|---|---|---|---|
| C1A | `studio/tests/hero-mesh.test.mjs` | 7 | Lode bodice, the mini base's split-ring wrap zip, the procedural wrap and `registerBuilder` swapping the wrap: the Lode meshes are deleted (`hero.js`). Capsule geometry is covered by `capsule.test.mjs`, `stage-api`, `preview3d`. |
| C1A | `studio/tests/hero-spec.test.mjs` | 9 | The Lode `make_design` spec, wrap cone, gather sides and wrap refusals: the wrap kind is gone from the vocabulary. |
| C1A | `studio/tests/prepared-drape.test.mjs` | 14 | The prepared Blender wrap drapes, the clasp GLB and their `_headers` cache rules: `prepared-drapes.js`, the GLBs and `drapes.json` are deleted (no Blender on the site). |
| C1B | `studio/tests/standard-wrap.test.mjs` | 5 | `JOINS['wrap-zip']`, `WRAP_ZIP_FORMULA` and the sided `canJoin` branch are removed from the four `standard.js` copies. The md5, "0.2", lip, waist-lap and `canJoin` checks moved into the new `standard-capsule.test.mjs` (7 tests). |
| C1C | `scripts/tests/drape-hash.test.mjs` | 2 | Re-export hashes of the Lode drapes: the drape outputs and their manifest are deleted. |
| C1C | `scripts/tests/drape-manifest.test.mjs` | 4 | The Lode drape manifest, shipped GLBs and QA gates: deleted with the outputs. The offline library is checked by the new `scripts/tests/drape-library.test.mjs` (7 tests). |

Deleted: **41 tests in 6 files**, all in C1. Added in C1: `capsule.test.mjs`,
`standard-capsule.test.mjs`, `drape-library.test.mjs`; the assembly, assemble-actions,
sample-walkthrough, pieces-panel and creator-browser tests were rewritten on capsule fixtures with
more assertions than before (assembly 119 → 157 asserts, assemble-actions 65 → 82,
sample-walkthrough 99 → 150, pieces-panel 70 → 81, creator-browser 56 → 65). Added later:
`capsule-geometry`, `tailor-hang`, `capsule-shading`, `explode`, `naming` (C2), `home-capsule`,
`demo-route` (C3), `scripts/tests/style-rules.test.mjs` (C4B).

## Fit Standard 0.2: the wrap zip removed, the skirt join at 36 cm

In one change to all four copies (`standard/szugar-fit-standard.js`, `studio/js/standard.js`,
`designers/{pipacs,kavics}/js/standard.js`, still byte-identical), C1B:

- removed `JOINS['wrap-zip']`, `WRAP_ZIP_FORMULA`, the `wrap-extension` module kind, the skirt
  base's `optionalJoins` and the sided branch of `canJoin`. The Standard has **three joins**: skirt
  length, trouser leg and sleeve. Wave 1 had added `wrap-zip` to the partner shops' join enum (it is
  read from the Standard's `JOINS`); that enum has the three joins again, and the partner Fit
  Standard pages show three rows.
- moved the **skirt-length join to 36 cm** below the waistline (from 30), with the line "Horizontal,
  36 cm below the waistline (the skirt base is a mini).", so the pattern matches the mini the
  founder approved in method A. The join circumference (hip + 10 cm) does not depend on the
  distance, so band rings are unchanged; the knee and midi lengths keep their hems at the same
  height and size (`SKIRT_DEFAULTS.length.flareFromCm` 30). The 3D skirt join reads the Standard
  (`JOINS['skirt-length'].distanceBelowWaistCm`); the duplicate constant in `garment-mesh.js` is gone.
- kept `WAIST_LAP`, `ADJUSTERS` (waist tabs, side lacing), the fit bands, the six kinds and
  `STANDARD_VERSION` **"0.2"**: 0.2 never shipped on `main` (which has 0.1), so 0.2 is simply defined
  without the wrap zip. Partner catalogues say `standardVersion: "0.2"`.
- deleted the wrap drafter (`studio/js/garments/wrap.js`) and the wrap-zip line of the skirt
  drafter, keeping the gather fix and the optional lip hem; regenerated the design fixtures.

## Renamed and removed copy

**Wave 4 (4B, still in place):** the Ask heading and its one-line intro, the privacy line ("Photos
stay in this tab. Saved looks stay in this browser."), the empty states, the pattern line ("Patterns
ready for 3 of 4 pieces"), the "Ready-made look" status for a look built from a preset, the bag
wording, the partner fit line and assistant names, and the renamed creator controls.

**The capsule (C1–C4):**

| Before | Now | Where |
|---|---|---|
| The Lode hero line, "Create a look" and "Try a sample brief" on Home | "12 pieces. 47 garments.", "Try the sample", "See all 47" | Studio Home (C3A); "Try a sample brief" stays in the creator's brief |
| "Same wrap, second face" | "Same piece, second face."; and "Same mini, new length.", "Same shorts, new legs.", "Same top, new sleeves." | `studio/js/copy.js` (C2C) |
| "See the clasp", the clasp row, "Fullness: Shallow · Deep", the wrap hotspot | removed; the hotspot is the generic join anchor of a shelf piece | Studio stage and Pieces (C1A) |
| Compare labels naming Lode states | "Before" / "After" | Compare (C1A) |
| The wrap and side refusals | "The waistcoat has no sleeve zip. The crew top does."; "The mini is already on. Swap it instead." (names the pieces) | `REFUSE` in `copy.js` (C2C) |
| The look name fixed at the sample's name | the worn garment's name by the naming rule ("Tee + mini", "Long-sleeve midi dress", "Top + lower"), and the counter "N of 12 pieces worn · M of 47 found" | `lookName`, `COUNTER` (C2C) |
| "Black face", "0.8 m of Black" | "Ink face", "0.8 m of Ink" (the agent's colour id stays `black`) | `shownColour` in `copy.js` (C4B) |
| "Prepared example" kept after a collection look was opened | "Collection look" until the look is changed | look card status (C4B) |
| "Chrome column" (a legacy preset) | "Column maxi" | `config.js` (C4B) |
| "statement" face wording (side labels, the reversible fact, the Remnant Room's pairs) | plain faces; pairs read out / in | Studio (C4B), The Remnant Room (C3C) |
| Orbit as the featured look; the six looks Orbit, Comet, Pleat static, Meridian, Half-moon, Fault line | the Sleeveless wide-leg jumpsuit; the six capsule looks Tee + mini, Long-sleeve midi dress, Waistcoat + pencil skirt, Elbow-sleeve top + slim trousers, Sleeveless wide-leg jumpsuit, Bell-sleeve top + bermudas | Home, `PRESETS`, `studio/collection/` (C3A) |
| The assistant's "asymmetric wrap maxi with one bare shoulder" example | "Swap my skirt for trousers, then make them wide-leg." | `studio/szugar_studio.hocon` (C3B) |
| The partner print filter, "Zips onto any …" shown beside the capsule tag | the Colour filter; the capsule tag ("Fits the SZUGAR capsule: zips onto your crew top's cap") until a band is chosen | partner template (C3C, C4B) |
| "silver" selection ring, `--chrome`, `--gold`, `--holo-line` | the Ink `--ring` (`--ring-halo` for its gap); the others deleted | the five `base.css` copies and `studio/styles.css` (C4B) |

## The partner catalogue re-cut (C3C)

Both designer shops became independent makers of capsule add-ons, cut exactly as the capsule's
pieces (`cut` in each `js/catalogue.js`, checked against `studio/js/capsule.js`), in the capsule's
matte wool crepe; partner colourways are never counted in the 47.

- **SZUGAR × Pipacs**: 5 pieces, the sleeves: long, elbow and bell in Pearl / Ink, plus Camel / Ink
  elbow and bell sleeves.
- **SZUGAR × Kavics**: 7 pieces, the legs and lengths: knee legs, slim ankle legs, wide legs, knee
  length and midi length in Ink / Camel, plus Camel / Pearl wide legs and midi length.
- Removed from both: the liquid thorn, liquid chrome, mercury and pearl holo pieces, the gauntlets,
  the parachute pieces, the bell-bottoms, the signal / lilac / ice reverses, and the four
  pre-rendered print swatch images. Each card now shows the piece on the Studio's clay figure
  (`brand/pieces/`, 24 WebP files from the rewritten `scripts/render-pieces.cjs`).
- Partner instructions shrank: Pipacs 4,965 → 4,896 characters, Kavics 4,963 → 4,913.
- **The Remnant Room**: 25 fabrics → 15. First come `wool-crepe` (Ink, Pearl, Camel, 240 gsm) and
  `oxblood-crepe` (a 1.2 m Oxblood remnant of the same cloth), each card saying what one face cuts,
  from `CAPSULE_CUTS` (metres from the drafted patterns: crew top 0.9, waistcoat 0.9, long sleeves
  0.7, elbow 0.5, bell 0.6, mini 1.0, knee length 0.5, midi 1.1, shorts 1.0, knee legs 0.7, slim
  and wide legs 1.5). The reversible pairs are the capsule's face pairs (Pearl–Ink, Ink–Camel,
  Camel–Oxblood). Removed: `holo-pu`, `reflect-twill`, `silver-mesh`, `mercury-satin`,
  `iris-organza`, `clear-tpu`, `thorn-foil`, `liquid-lame`, `matte-satin` and `satin-twill`, with
  their swatches and the two thorn swatch images. Instructions
  3,927 → 3,916 characters.

## Other behaviour changes

- **C1.** Swapping a top for one without a sleeve zip (crew top to waistcoat) takes the sleeves off
  to Can attach and says so; a restored or opened look keeps every shelf piece (up to 16).
  `scripts/drape/` became the offline-only `scripts/drape-library/` (never loaded by a site; the Lode
  drapes, the clasp model, `drapes.json` and `docs/hero/drape/` are deleted). `?sample=capsule` is
  the sample; `?sample=hero` and `?sample=1` are aliases.
- **C2.** The capsule draw path (method A's tailoring) is on whenever every worn piece is a capsule
  piece. Every join carries a thin tonal zip tape and pull; the mini and the shorts show their waist
  tabs; the side lacing shows only in its close-up. **Pieces apart** opens the look on the stage
  (sleeves 6 cm out, lengths and legs 8 cm down, the top 4 cm up). Attach, remove and swap slide the
  piece along its join with a zip highlight (highlight only under reduced motion). Matte crepe
  shading (micro and fold normals, soft ambient occlusion), the warm clay figure (#7E6A5E) with a
  rounder shoulder, and richer stage colours. Shelf rows: Tops, Sleeves, Skirt lengths, Shorts and
  legs, with Attach, Swap or "Needs the …". Removing a base takes its extensions with it.
- **C3.** Home, How it works and the collection are the capsule's (nine-still hero loop, the 47
  garments as a chart, the flat lay of the twelve pieces); the old six look pages, their stills and
  every Lode still are deleted. The assistant's preset enum is the six capsule ids (plus three
  legacy outfits); a new shape is remove then attach, in separate calls; Studio instructions 4,928
  characters, first call 15,636 (margin 364). The no-key walkthrough
  (`studio/samples/capsule-walkthrough.json`) answers the demo's sentences, including the honest
  refusal "put the sleeves on the waistcoat".
- **C4A.** Wide and knee legs part from the fork as two pressed tubes (the wide hem falls inside the
  hip, from the thigh); the capsule figure and bodice sit on a round shoulder line; zip tapes are
  drawn 6 L* off their face (darker on Pearl and Camel, lighter on Ink and Oxblood); stage Camel
  `#A28467`, Oxblood `#432628`; waist tabs follow buttons 1-3, the lacing opens with the fit gap;
  in Pieces apart each sleeve parts along its own arm. The capsule test "the wide legs meet flat at
  the centre" now asserts the parted legs instead (behaviour changed on purpose).
- **C4B.** A bare `#create` opens Tee + mini on the capsule draw path; a Reverse while Matte is on
  switches to Finished and says why; the partner back link drops `?look=` once a face differs; no
  uppercase rules or positive tracking in any stylesheet; only DM Sans in the `fonts/` folders.

## Wave C5: final renders and the evidence (5 Dec 2026)

- **C5A** re-rendered, on the C4 tree, every still the sites show, with the same file names and sizes
  within the budget: the Home hero loop, How it works, the 47-garment grid and the flat lay
  (`scripts/render-hero-stills.cjs`), the six collection looks (`scripts/render-stills.cjs`,
  `scripts/build-collection.mjs`) and the 24 partner piece images (`scripts/render-pieces.cjs`). No
  page, test or copy changed; the Kavics wide and knee legs now show C4A's parted legs.
- **C5B** added the evidence harness in `scripts/evidence/`: `capsule-route.cjs` (the §1.8 route on
  its clock at 1440 and 390, once with the prepared example and once through the live assistant
  runtime with a scripted model), `capsule-evidence.cjs` (first screens, the grid, Pieces apart, the
  mid-swap, the waist-tab and side-lacing close-ups, the missing-join refusal, a colour-only reverse
  with its mesh hash and outline difference, and the BRIEF-UX tasks), `sheets.cjs` (contact strips and
  before / after pairs), `images-index.mjs` (`docs/hero/IMAGES.md` and its check) and `lib.cjs`
  (serving the four sites from a checkout through Playwright routes). The evidence and the documents
  are in `docs/hero/`: `DEMO.md`, `UX-TASKS.md`, `VERIFY.md`, `IMAGES.md`, `demo/`, `screens/`,
  `puzzle/`, `ux/`, `evidence/evidence.json`.
- **Removed wording in the evidence scripts:** the 0A comparison spec (`scripts/evidence/shots.json`,
  `render-baseline.cjs`) no longer names the retired hero look (history only; the baseline renders
  in `docs/hero/baseline/` are kept and listed in `IMAGES.md`).
- **Not changed in C5:** no site file, no test, no copy, no `standard.js`, `ux.js` or `base.css` copy,
  no `runtime/` file, `deploy/active-origins.json` still `"profile": "local"`.

## Capsule fixes CFB: UX and copy (5 Dec 2026)

The UX judge's copy and page fixes (the stage, garment and still fixes are CFA's). No test deleted.

- **Renamed copy:** status "Prepared example · Sample figure" → "Sample look · no AI key needed";
  the walkthrough's reply prefix "Prepared example: " → "Without an AI key: " (the intent file's
  `label` stays "Prepared example"); Matte / Finished → **Clay / Colour** (the `data-material`
  values are unchanged); "They wait under Can attach" → "Find them under Can attach"; the edit
  placeholder "make it black" → "add the long sleeves"; the step "Read the pieces on the figure…" →
  "Checked what you are wearing."; hotspot "attaches" → "attach" for pairs; colours in replies
  capitalised (Ink, Pearl, Camel, Oxblood); swap lines keep "at the same zip" for lengths and legs
  only, and a top swapped over sleeves says "the waistcoat has no sleeve zip".
- **Page:** Pieces in this look comes before the brief at every width; the shelf keeps the capsule's
  order after a remove; the counter counts the worn set on load; the green note under the brief
  clears on every outfit change; the nav's Create link on a first visit opens the capsule sample
  (a bare `#create` address keeps the brief-first creator); a **Grows with you** stage button shows
  the adjusters close up, taken in and let out, with a side-lacing close-up; the hotspot shows in
  the front view only, runs its label away from the arm and from the stage buttons, and is a dot
  with "Zips on here" on a phone; Home has a four-idea strip under its sub-line; the phone grid
  names its rows and columns and scrolls inside its box; Ask has three suggestion chips and, on a
  phone, New chat on its own row above a full-width input; The Remnant Room names the capsule under
  its h1 and links its crepe cuts to the Studio.
- **Tests changed (copy or behaviour changed, nothing weakened):** `assembly`, `capsule`,
  `copy-sweep`, `creator-browser` (the brief now follows the pieces at 1440; a new test for the nav's
  Create link), `demo-route`, `pieces-panel`, `sample-walkthrough`, `view-browser`.
- **Applied at the CF close** (files outside CFB): the Ask greeting in `studio/site.js` now leads
  with the puzzle ("zip pieces on and off… such as “make these wide-leg trousers”"), the grid corner
  reads "Top ↓ · Lower →" and each collection card carries a "4 pieces · all Ink" line
  (`scripts/build-collection.mjs`, pages rebuilt), the `readState` line in
  `studio/samples/capsule-walkthrough.json`; tests `collection`, `copy-sweep`, `home-capsule`
  follow the new copy. Still open: the Studio knowledge base's chrome colour stories
  (`studio/skills/knowledge/`).

## Capsule fixes CFA: garments and stage (5 Dec 2026)

The garment judge's fixes on the stage, re-rendered into every still. No test deleted.

- **Colour and cloth:** stage albedo Ink #1D1F23, Camel #A47E5A, Pearl #E8EAEA; finer crepe relief
  (normalScale 0.22, micro pattern every 0.9 cm); the zip tape tone lighter on light faces; the
  waist tabs and lacing cord toned like the tape; stitch ticks removed on the capsule.
- **Shape:** shoulder notch closed and a clean sleeve-cap join ring; elbow and long sleeves fitted
  and tapered to the arm; bell hem roll; a rounder, fuller mini (hip ×1.12), a midi with 7 soft
  flutes, a pencil tapered from the hip, longer bermudas (hem at knee + 13 cm), slimmer ankle legs,
  a smoother seat; shading in hem rolls, at the back fork and on the inside face.
- **Figure and stage:** hands a little larger, under-jaw shading on the front only, closed pump heel
  (the pale heel blotch), skin mottle halved, the neckline contact shade kept off the head; the
  hover highlight capped at +8 L* on dark faces (the grey "ghost leg" after a swap was this
  highlight).
- **Images:** 258 Home, How it works, grid, flat-lay and look stills re-rendered (same names; the
  flat cut-outs lose their teal edge); Pipacs and Kavics piece cards re-rendered at the close.
- **Test changed:** `capsule-shading` (the new colour table, the 0.9 cm micro pattern, the skirt
  base's toned tabs).

## Capsule CE: the evidence on the fixed sites (5 Dec 2026)

- **CEA** re-ran the C5B evidence harness on the CF tree, so every frame and still in `docs/hero/demo/`,
  `screens/`, `puzzle/` and `ux/` shows the judges' fixes (Ink #1D1F23, Camel #A47E5A, the rounder
  mini, the fluted midi, "Sample look · no AI key needed", Clay / Colour, Grows with you); the timing
  runs, contact strips, before / after pairs, `evidence/evidence.json` and `IMAGES.md` were rebuilt.
  `DEMO.md`, `UX-TASKS.md` (the C5 "seen while capturing" list with its status on the CF tree) and
  `VERIFY.md` follow the new numbers and copy.
- **Fit Standard (unchanged since C1B, restated):** the wrap zip is removed from all four
  `standard.js` copies (`JOINS['wrap-zip']`, `WRAP_ZIP_FORMULA`, the `wrap-extension` kind and the
  sided `canJoin`), which stay byte-identical; three joins remain (sleeve, skirt length at 36 cm,
  trouser leg); `STANDARD_VERSION` "0.2". The details are in the section above.
- **Docs:** `docs/brand.md` names the CF labels (Clay · Colour, Grows with you, "Sample look · no AI
  key needed") and the CF stage hexes (Ink #1D1F23, Pearl #E8EAEA, Camel #A47E5A); `studio/README.md`
  names the same stage buttons; `docs/DEVELOPMENT_TIMELINE.md` stage 15 adds CF and CE.
- **Scripts:** `scripts/evidence/lib.cjs` takes a `dsf` (deviceScaleFactor) option, default 1; the new
  `scripts/evidence/final-sheet.cjs` makes the founder's contact sheet at deviceScaleFactor 2 into
  git-ignored scratch (`scratch/hero/capsule/progress/`). Committed evidence stays at
  deviceScaleFactor 1.
- **Not changed in CE:** no site file, no test, no `standard.js`, `ux.js` or `base.css` copy, no
  `runtime/` file; `deploy/active-origins.json` still `"profile": "local"`.

## Close-up 4 and fabric keep: the back side line, a chosen fabric that stays (18 Dec 2026)

Two attempts from round 4 were merged (BK, FAB). A third, CA (the Ink cap's box shape), was turned
down by its reviewer: the cap still read as a cylinder from the side, and in Pieces apart the cloth
drew away from the join ring, leaving a second edge and a grey flap. CA is not in this change.

- **The crew top's back side line (BK):** in the editorial pose (arm 9 degrees), the back of the crew
  top was drafted ring by ring at the trunk's girth plus the ease, so it took the trunk's own profile.
  From the back three-quarters (yaw 145 / 215) the line next to the arm pinched in under the armpit and
  then turned out at a corner a hand lower. Each back column's radius is now faired down its height
  between the armpit and 4 cm below the bust (`swFairBack` in `garment-mesh.js`), so the line runs from
  the armpit to the waist as one curve, and the centre-back seam and the side view's back profile are
  smoother. The cloth does not cling: the closest point to the trunk moved from 0.525 to 0.523 cm.
  Front columns are untouched. The fairing is gated off in the stage's A-pose (30 degrees), so the
  stage did not change.
- **A shop fabric chosen for a piece now stays (FAB):** a look's pieces held only palette colours, so
  any edit that rebuilt the pieces from the design quietly swapped a Remnant Room fabric for the nearest
  palette crepe. Rust viscose challis became "Signal red", for example, and its width, metres, price and
  shop line went with it. The affected edits were a length or sleeve change, the assistant's
  `make_design`, a look put back from the history, and a saved look reopened. A look now keeps a `cloth`
  list next to its pieces (`looks.js`), and `app.js` puts each fabric back on any face the design left
  as it was. A deliberate change still replaces the fabric: another fabric, a palette swatch, reset, or
  a design that recolours that face. Palette-only looks are unchanged, and so are the assistant's
  payloads.
- **Checked on renders:** the merged build was rendered like-for-like against the live site
  (`c45817d`): 444 guard views and 166 item views in each pose. Every render is byte-identical to BK's
  reviewed branch, so the two changes do not interact. The 30 degree stage is pixel-identical to live.
  In the 9 degree pose, 236 guard views and every item view change, along the bodice's back and far
  edge (88 of the guard views by at most 8 levels in 255).
- **Tests:** new `closeup4-back-side-line.test.mjs` (3) and `fabric-keeps.test.mjs` (7), and one
  browser case in `view-browser.test.mjs` (a fabric chosen in the Cloth control survives an assistant
  design edit and a reload). No test deleted or weakened. `npm test`: 868 tests, 867 pass, 0 fail, 1
  skipped.
- **Images:** the hero stills, How it works, the 47 grid, flats and the six looks were re-rendered.
  They are byte-identical, because they are shot in the stage pose. `docs/hero/demo/nokey` was re-run
  at 1440 and 390, and `docs/hero/IMAGES.md` was regenerated.

## Polish: soft lustre, shop widths and cuts, focus rings (18 Dec 2026)

- **Sheen fabrics draw as soft lustre:** viscose challis and silk drew on the stage's `sheen` finish
  (anisotropic, low roughness), so they looked glossy and plastic. They now use a new `lustre` finish
  (roughness 0.72, a soft sheen, no anisotropy) on the crepe micro-normal path. Velvet stays matte
  and dark with a soft rim, and denim and drill stay matte; crepe and velvet pixels did not change.
  Tested in `capsule-shading.test.mjs`.
- **Each fabric's own width:** a face in a shop fabric is laid at that fabric's width (for example
  silk and velvet at 112 cm, viscose at 140 cm). The metres, the price, the shop line ("side 1,
  140 cm wide; the others 150 cm wide") and `setCloth`'s `perFace.widthCm` follow that width.
  Capsule crepe still uses 150 cm, and the opening look's figures (2.8 m, £78.40) are unchanged.
- **Shop cuts:** each fabric face is rounded up to The Remnant Room's minimum cut (0.5 m), then to
  its cut step (0.1 m), so every line passes the shop's `checkStock` unchanged. The rule is generated
  into `studio/js/fabric-options.js` as `SHOP_CUTTING` by `scripts/build-fabric-options.mjs`.
- **Focus rings:** headings and `main` that script focuses (`tabindex="-1"`) show no ring on either
  site, including the basket window's heading (`fabric-shop/bridge/basket-window.js`, not under
  `runtime/`). Keyboard focus on controls keeps its ring. Tested in `focus-ring.test.mjs` at 1440 and
  390.
- **Test made deterministic:** in `explode.test.mjs`, "no zip light left once the moves end" now
  holds the preview clock and steps it past the move, rather than waiting a fixed 900 ms. Under CPU
  load the old version failed. The test now also checks that the attached piece is lit while it
  lands.
- **Evidence:** `docs/hero/demo/nokey` and `docs/hero/demo/scripted` were re-run at 1440 and 390;
  the crepe answers are unchanged. `docs/hero/IMAGES.md` was regenerated.

## Retirement of Pipacs and Kavics (13 Dec 2026)

On 13 Dec 2026 the founder retired the two partner shops, SZUGAR × Pipacs (`designers/pipacs/`) and
SZUGAR × Kavics (`designers/kavics/`). Two sites stay: SZUGAR Studio and The Remnant Room. The work was
done from 18 Dec 2026 in seven packages and merged in one integration commit.

- **The idea in one line, now:** SZUGAR Studio measures you, finds your fit band or drafts
  made-to-measure patterns, and builds an outfit from a 12-piece reversible capsule whose sleeves,
  lengths and legs zip on; its assistant works with a second agentic site, The Remnant Room, which
  supplies deadstock crepe cut to the Studio's patterns, through consent-gated calls and the shop's
  own basket window. The Fit Standard stays public, so any maker can cut to it.
- **Nothing new to make:** every piece the partners sold was already one of the capsule's twelve
  (long, elbow and bell sleeves; knee and midi lengths; knee, slim and wide legs). The panel at
  `#compatible`, "Find compatible pieces", is now **Sleeves, lengths and legs** (the hash is kept);
  the collective section and the footer's partner links are gone.
- **Every fabric and colour on request** (the founder's answer, 13 Dec 2026): any capsule piece can
  be made in any fabric and colour The Remnant Room stocks, on either face, from **Change cloth** →
  **Other fabrics** or in words to the assistant. Kept simple: the colour's hex and one of four
  finishes in 3D, metres and price from the shop's list (`studio/js/fabric-options.js`, generated
  from the shop's catalogue), an out-of-stock colour shown "on request". The partner colourways
  (Camel / Ink sleeves, Camel / Pearl legs and midi) are covered by this.
- **Saved looks:** a saved look holding a Pipacs or Kavics piece opens with the matching capsule
  piece (keeping its colours where they are capsule colours); a piece with no match is left out
  and named.
- **The assistant:** one partner, `remnant_room`; the Studio's bridge shares `estimate_outfit` with
  The Remnant Room's origin only.
- **Hosting:** two Pages projects deploy on push. The old addresses `szugar-pipacs.pages.dev` and
  `szugar-kavics.pages.dev` get a 302 to the Studio's "Sleeves, lengths and legs" panel from
  `deploy/retired/site/`, deployed by hand with `.github/workflows/retire-partners.yml`
  (`deploy/retired/README.md`). Deleting the two projects is a separate decision.
- **Evidence:** task 5 of the UX tasks is now "find the cloth for the look at The Remnant Room and
  come back" (`ux/task5-{studio,shop-arrival,back}-*`); the scripted demo run adds a third assistant
  turn that asks The Remnant Room for the look's crepe through the consent card; the first screens,
  the before/after pairs and the founder's contact sheet show two sites. Removed stills:
  `screens/{pipacs,kavics}-first-{1440,390}.jpg`, `ux/task5-pipacs-arrival-{1440,390}.jpg`,
  `ux/pairs/pipacs-{1440,390}.jpg`. `scripts/render-pieces.cjs` (it drew only the partner piece
  cards) is deleted.
- **Pinned drafts:** the made-to-measure note now says "so the capsule's other pieces still zip on",
  so 2 of the 245 hashes in `studio/tests/fixtures/design/no-cut-snapshot.json` (skirt-base and
  shorts-base, made to measure) were regenerated on purpose with `no-cut-cases.mjs`; the others are
  unchanged.
- **History kept:** `docs/DEVELOPMENT_TIMELINE.md`, `docs/timeline/`, `docs/hero/before/` and the
  entries below keep their wording and their pictures of four sites.

Deleted tests (each with the feature it checked; counts from the package handoff notes):

| File | Tests | Why |
|---|---|---|
| `designers/pipacs/tests/*.test.mjs` | 69 | the site is retired (deleted with `designers/`) |
| `designers/kavics/tests/*.test.mjs` | 69 | the site is retired (deleted with `designers/`) |
| `designers/_template/tests/*` | not in `npm test` | the template goes with `designers/` |
| `studio/tests/page-rules.test.mjs` | 2 | catalogue normalising; the collective offer per band |
| `studio/tests/view-browser.test.mjs` | 2 | the collective's focus and message; retrying one designer |
| `studio/tests/pieces-panel.test.mjs` | 2 | `partnerLink`; the way back from a designer shop with `?look=` |
| `studio/tests/copy-sweep.test.mjs` | 1 | the designer card's `fitsLine` |
| `studio/tests/base-css.test.mjs` | 1 | `designers/sync.mjs` copies `css/` into each designer site |
| `studio/tests/agentified.test.mjs` | 1 | `testCollectivePiece` (with it the catalogue fixture and the collective `change_outfit` refusal row) |

Added tests (12, from the same notes): the saved-look migration and `setCloth` with a Remnant Room
fabric (`page-rules`, 4), the renamed panel, one footer cloth link and the Cloth control listing every
stocked fabric (`view-browser`, 2), the fabric list kept in step with the shop (`fabric-options`, new,
3), `set_cloth` with any Remnant Room fabric and colour (`agentified`, 1), every stocked colour can go
in the bag and an out-of-stock one is on request (`fabric-shop/tests/shop`, 1), and the retired
projects' redirect and a `pipacs` key refused (`set-origins`, 1).

## Close-up 3, repair 2: the hairline on the sleeve cards (11 Dec 2026)

The second verifier pass on repair 1 (`742365b`) found one thing worse than the live site
(`bb86c66`): on the Pipacs sleeve cards (the crew top in the photo pose, yaw 0), a light vertical
hairline 20-25 px long at 800 px on the wearer-right front of the cap, just below the shoulder line,
on Ink and on Pearl (skin-tinted), where the live site has a 2 px dot. Fixed at the root and checked
on like-for-like renders (rows bb86c66 | 742365b | this; 402 stage and 402 editorial shots against
`742365b`).

- **Cause:** not a crack. The cloth there is whole (no open edge within 40 px, every sample covered
  when drawn alone) and lies 0.4-0.9 cm over the skin. Every still and card is drawn by Chromium's
  software rasteriser (SwiftShader) with 4x multisampling, which takes each sample's depth from the
  pixel's centre. On the steep top of the shoulder, a skin triangle's plane, carried to the centre,
  came out nearer than the cloth for one sample in four down one pixel column, so the skin showed
  through as a hairline (on the GPU's own per-sample depth, and drawn without multisampling or at
  twice the size, nothing shows). The live site's dot and the faint dotted line down the front cap
  seam in the 9 degree close-ups were the same thing. It does not depend on the depth range (the
  camera's near plane from 5 to 100 cm changes nothing) or on draw order.
- **Fix:** the figure's depth is pushed back by one pixel of its own depth slope
  (`polygonOffsetFactor` 1, no constant units; `FIG_DEPTH_SLOPE` in `preview3d.js`, set with the
  figure's shader so the gallery figure keeps it). Measured: the hairline goes from 0.5 (the samples
  lie 0.375 px off the centre); 1 leaves a margin. Cloth over cloth is untouched; only where the cloth
  and the skin lie within a pixel's depth of each other can the order change, to the cloth. On the
  cards the live site's dot and the small dark nub at the shoulder line go too.
- **Kept:** the 30 degree underarm (crew alone and sleeved, f0, m15, f20, f35, front55, back120,
  back145) and the Pieces-apart side line are the same as `742365b` (Pieces apart pixel-identical;
  the junction close-ups differ in at most 18 pixels, the torso shots in at most 39, all along the
  arm's outline); the 9 degree underarm, side line and
  zip-tape edge, the back sliver, the pump, the waistcoat armhole and the bare shoulder differ only
  along the arm's and shoulder's outline over cloth, by one pixel.
- **Tests:** new `closeup3-repair2.test.mjs` (4): the figure's material carries the depth slope, and
  in the card pose (Ink crew + mini, Pearl crew + mini, Ink crew + Pearl long sleeves) no vertical
  hairline over 3 px in the box round the wearer-right front cap. All four fail on `742365b` (runs of
  7-8 px). No test deleted or weakened.
- **Images:** hero stills, How it works, the 47 grid, flats, the six looks and the Pipacs / Kavics
  piece cards re-rendered under the same names; `stills.json` byte counts and `IMAGES.md` refreshed.

## Close-up 3, repair 1: underarm slot, front cap seam and back sliver (10 Dec 2026)

The first verifier pass on close-up 3 (`9eb124b`) found three things worse than the live site
(`bb86c66`). Each is fixed at the root and checked on like-for-like renders (rows bb86c66 | 9eb124b |
this, 402 stage and 402 editorial shots).

- **Slot and dark wedge under the sleeve's zip (30 degrees, every sleeved wear, front and -15):**
  two things. The sleeve join's pull (1.5 cm, hung at the underarm seam) hung into the gap between
  the arm and the trunk below the tape, and from the front showed as a dark wedge (its back face)
  with a light rim. And the bodice's side under the arm, kept to the trunk since round 1 (against
  the folds and tabs at the armhole) and eased into the drafted bodice over 6 cm (against the
  Pieces-apart V-kink), stood in from the sleeve, so a slot of background opened from right under
  the tape where the live site's bodice met the sleeve. The sleeve join's pull is now 0.9 cm (it ends
  on the tape's own underarm), and with a sleeve zipped on, in the A-pose, the bodice's side reaches
  out to the sleeve over 6 cm below the armpit: each vertex near the arm moves across towards it by
  0.9 of its distance past 0.6 cm off the arm, fading out smoothly down the band and away from the
  arm. Still on the trunk's side of the crease: no fold, no tab at the armhole, no corner in the side
  line in Pieces apart. Crew alone and the photo pose are unchanged.
- **Grey hairline down the front cap seam (9 degrees, Pearl, front three-quarter; a tick on the
  Tee + mini hero still):** round 1 rounded the shoulder more sharply over the front and back of the
  arm (4.5 cm instead of 5.5) for the drawn figure and for the shoulder field the crew top is wrapped
  onto. On the sharper field the cap's edge (0.06 cm over the bodice) and the bodice under it crossed
  between their chords and the bodice's cut edge showed through for 2 cm down the seam. The field
  keeps the live site's 5.5 cm (`SHOULDER_FIELD_RZ`); the drawn figure keeps 4.5. That alone left a
  shorter grey tick at the top of both front cap seams (and a grey streak in the 5 cm shoulder-top
  close-ups): the held cap vertices relax towards their neighbours (round 1, against the shards in
  the crease), the root ring's among them, and the lid that closes the root ring is built from it
  after that. Relaxed 0.5-1.8 cm down the shoulder, the root ring took the lid's rim out of the region
  the cut takes off; 28 lid vertices 1-2.5 cm inside the shoulder were kept on each cap and the cap's
  cut edge ran down to them under the bodice. The root ring is no longer relaxed (the rings below it
  still are). The A-pose cap is unchanged (its triangles are identical).
- **Dark sliver past a Pearl sleeve's back edge (9 degrees, back, Ink crew and Pearl elbow):** round
  1's close join (0.5 to 0.62 cm of ease where the sleeve zips onto the cap, against 1.21 on the live
  site) slimmed the sleeve's first 10 cm, which blend to the cap's join row, and the Ink bodice showed
  past the sleeve's back edge. With a sleeve zipped on, in the photo pose, the join has the live site's
  ease again, easing to the close join by the A-pose; crew alone keeps the close join in both poses.
  The zip tape's top edge in the mixed wears stays as straight as on the live site or straighter.
- **Kept:** the 30 degree underarm with crew alone (no skin, gash or flap at any yaw), the curled
  pump tab, the Pieces-apart side line (no V-kink, no dark tab), the 9 degree underarm and side line,
  the waistcoat armhole, the bare shoulder, the back pinhole.
- **Tests:** new `closeup3-repair1.test.mjs` (9): the sleeve join's pull ends within 1.25 cm of the
  tape (sleeved, 9 and 30 degrees), the join's ease (the live site's with a sleeve on in the photo
  pose, the close join otherwise), the shoulder field's rounding against the drawn figure's, the
  bodice's side reaching out to the sleeve in the A-pose (crew alone and the photo pose unchanged),
  and no kept cap vertex under the bodice over the shoulder (9 and 30 degrees); the first seven and
  the 30 degree one fail on `9eb124b`, the 9 degree one on this repair without the root-ring change.
  `closeup3-underarm-lap.test.mjs`: the 9 degree mixed-wear check now looks at the regular columns
  short of 100 degrees (the wider photo-pose join moves the corner where the armhole cut meets the
  zip in from 120), and allows the row to rise smoothly to 0.07 cm off the sleeve's top there: the
  row is now the live site's to 0.002 cm, so this check no longer tells `fdd567b` apart; two new
  checks keep the CU3 no-step guard on the close join at 20 and 30 degrees (both fail on `fdd567b`).
  No test deleted.
- **Images:** hero stills, How it works, the 47 grid, flats, the six looks and the Pipacs / Kavics
  piece cards re-rendered under the same names; `stills.json` byte counts and `IMAGES.md` refreshed.

## Close-up CU3: underarm lap and zip tape (10 Dec 2026)

The third verifier pass found two things on repair 2 (`fdd567b`) worse than the live site
(`bb86c66`). Both date from close-up round 1 (`fce2501`) and are fixed at the root, checked on
like-for-like renders (rows bb86c66 | fdd567b | this, 186 stage and 82 editorial shots).

- **Skin between the cap and the bodice (30 degrees, front three-quarter):** since round 1 the crew
  bodice under the arm keeps to the trunk alone in the A-pose, so its armhole edge ends in the
  crease where the arm meets the body, on the arm's skin. The crew cap (and the zipped sleeve's
  cap) still followed the joined shoulder surface, whose crease corner stands off the arm, so its
  edge did not come down to the bodice's: the arm showed between them from the front three-quarter
  views. The cap now follows the same surface as the bodice under the arm: in the band where the
  bodice keeps to the trunk, each cap ray (one per column round the armhole) blends from the joined
  surface to the arm alone, with one weight for the whole ray so the seam above does not move. Its
  underarm cut is measured against the bodice's own surface. The cap laps the bodice with no skin
  at any yaw and no tab. With the arm hanging close (9 degrees) the blend is off and nothing
  changes.
- **Step in the zip tape's top edge (9 degrees, mixed colours):** the cap's column smoothing (round
  1) moved the free columns but not the held ones, so the cap's last rows over the zip stood
  unevenly off the sleeve's top (0.035 cm against 0.010 cm in neighbouring columns) and the two
  surfaces fought for depth: a 1-2 px notch in the tape where the cap hem meets it. The smoothing
  now fades out over the cap's last 1 cm, so the hem rows keep their drafted standoff and the tape
  edge is straight as on the live site.
- **Zip teeth (every tape):** the teeth were a ripple sin(2 pi s / 0.28 cm) of the tape's normal,
  sampled every 0.14 cm, i.e. at almost exactly two samples a tooth. What showed was an alias beat
  whose phase hung on the ring's length, so the underarm lap (the 30 degree sleeve ring 236 samples
  at 0.14329 cm instead of 237 at 0.14311 cm) made the teeth fade out over most of the sleeve tape:
  a plain ridge in the 30 degree junction and back-145 close-ups. Now the tilt alternates sample by
  sample at one even strength (0.75 of the old peak; an even sample count closes it round the ring),
  so every tape shows the same fine teeth at any length and arm angle. Same vertex count, no
  build-time cost. Nothing but the tapes changes (138 of 186 stage and 65 of 82 editorial close-ups
  pixel-identical to the merged underarm fix alone; the rest differ on the tape only).
- **Kept:** the 30 degree back-underarm flap and front-55 gash fixes, the Ink cap hem, the wrist
  rim, the pump, the 30 degree Pieces-apart side line (no V-kink, no dark tab), the 9 degree side
  line, no 9 degree pinhole, the bare shoulder.
- **Tests:** new `closeup3-underarm-lap.test.mjs`: ray-cast arm skin under the cap at 30 degrees
  from yaws 0, +-15 and +-20 must be hidden (crew, crew and long sleeves, Ink crew and Pearl
  elbow sleeves), and at 9 degrees the cap's hem row must stand evenly off the sleeve's top. All
  four fail on `fdd567b`. New `closeup3-zip-teeth.test.mjs` (2): every zip tape (sleeve, skirt
  length, trouser legs) at 30 and 9 degrees has teeth along its whole length, alternating sample by
  sample, no harsher than the old peak; both fail on `fdd567b` and `bb86c66`. No test deleted or
  weakened.
- **Images:** hero stills, How it works, the 47 grid, flats, the six looks and the Pipacs / Kavics
  piece cards re-rendered under the same names; `stills.json` byte counts and `IMAGES.md`
  refreshed.

## Close-up 2, repair 2: Pieces-apart side line and shoulder pinhole (10 Dec 2026)

The second verifier pass found two things on repair 1 (`cf18368`) worse than the live site
(`bb86c66`). Both are fixed at the root, checked on like-for-like renders (rows bb86c66 | cf18368 |
repair, stage and editorial poses); nothing else changes.

- **V-kink in the side line (30 degrees, Pieces apart):** with the arm 30 degrees out the crew
  bodice under the arm keeps to the trunk alone (round 1), and below the armpit it eased back into
  the drafted bodice over only 2.5 cm while the relax passes pulled the eased rows on to the trunk
  all the same. The side line ran in under the armhole and turned back out at a corner about 3 cm
  lower, which shows when the figure steps out of the pieces. In the A-pose the ease-back band is
  now 6 cm, and below the armpit the relax passes keep each row's own blend between the trunk and
  the drafted bodice. From the armpit up the passes are unchanged, so the cloth under the cap's
  edge is where it was. With the arm hanging close (the editorial pose, 9 degrees) nothing changes.
- **Speck behind the shoulder (editorial pose):** the armhole seam's cut function rose over zero at
  a single vertex inside the cloth behind the shoulder, which cut a pinhole of 0.2-0.3 cm in the
  crew bodice. On the live site the cap's lap covered it; once the cap's cut edge was smoothed (CU2)
  the skin showed through as a dark speck on Pearl (a light one on Ink). The crew bodice's clip now
  keeps such pinholes closed (`keepPinholes`: at most 4 joined vertices over the cut, none on the
  part's own edge). At 9 degrees these two vertices are the only change to the mesh.
- **Kept:** every repair-1 and round-1 win (the 9 degree side line, the 30 degree flap and gash
  fixes, the shoulder-top seam, the Ink cap hem, the wrist, the pump, the bare shoulder).
- **Tests:** new `closeup2-repair2.test.mjs`. It checks for one smooth side line under the armhole at
  30 degrees with no pinch, checks that the 9 degree side line is as before, and checks for no
  pinholes in the crew bodice (three figures, 9, 15 and 30 degrees). The V-kink and pinhole tests
  fail on `cf18368`. No test deleted or weakened.
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).

## Close-up 2, repair 1: back slash, shoulder-top notch and armpit smudge (10 Dec 2026)

The verifier found three things on CU2 (`93c2c5f`) worse than the live site (`bb86c66`). Each was
bisected on like-for-like renders (rows bb86c66 | 93c2c5f | repair, both poses) and fixed at its root;
nothing else changes.

- **Back armhole slash (9 degrees) and shoulder-top notch (both poses):** both came from round 1's
  dip under the cap's seam allowance (the crew bodice eased in to 0.3 cm under the cap's cut edge),
  not from PO's seam smoothing (switching that off left the slash in place). The 0.18 cm step under
  the cap's edge read as a dark notch where the seam crosses the top of the shoulder (3-4x the live
  site's), and with the arm hanging (no relax passes) it opened a thin dark slash on the back armhole
  seam. The dip is removed: the bodice lies at its 0.42 cm ease round the whole armhole, as on the live
  site. The notch is back to the live site's size, the slash is gone, and PO's smoother seam curve stays.
- **Pearl armpit smudge (30 degrees):** the crew bodice's normals in the armpit were turned to the
  shoulder field's gradient wherever they faced into it; below the armpit the stage-pose bodice keeps
  to the trunk alone, where that gradient points across the crease, so the cloth beside the arm
  shaded as a dark grey smudge with a dark tick (front three-quarter, the How it works "Zip on" still,
  the Tee + mini side and detail looks). The bodice's normals now follow its own faces
  (`faceNormalsFix` without the field); the cap keeps its fix. No bright gash and no back flap
  return: the trunk-only bodice and the held cap rays are unchanged.
- **Kept:** the 9 degree side line (gate), the bare shoulder, the 30 degree flap and gash fixes, the
  Ink cap hem, the wrist and the pump are unchanged.
- **Tests:** new `closeup2-repair.test.mjs` (no vertices at the dip's 0.3 cm round the upper armhole;
  the crew top's armpit normals within ~70 degrees of their faces, both poses; all four fail on
  `93c2c5f`). npm test: 955 tests, 954 pass, 0 fail, 1 skipped. No test deleted or weakened.
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).

## Close-up CU2: underarm side line, shoulder and pump (10 Dec 2026)

Round 1 (CU) fixed the 30 degree stage underarm but put a bulge and V-kink in the 9 degree side line
(the photo pose and the Pipacs sleeve cards). Two regression fixes were judged side by side on a fresh
like-for-like set (108 views, both poses, plus the Pipacs cards) against the live site and round 1;
RB won, PO (cap seam polish, built on RB) and PF (pump) were merged on top.

- **Underarm side line (RB):** the bisect found round 1's trunk-only bodice projection alone caused
  the 9 degree kink: with the arm hanging close the bodice kept to the trunk and stood out past the
  arm. It now comes in by the posed arm angle (`swStageGate`: none at 12 degrees or less, full from
  22): at 9 degrees the bodice lies on the joined shoulder field as on the live site, so the side
  line follows the bust curve again and the Pipacs long, elbow and Camel elbow cards show the
  straight bodice-to-sleeve edge; at 30 degrees round 1's fixes (no back flap, no front gash) stay.
- **Bare shoulder (RB):** the zig-zag shard on the deltoid was the trunk and arm skins lying on the
  same surface and z-fighting; the trunk now lies 0.06 cm under the shoulder field
  (`SHOULDER_TRUNK_UNDER_CM`), the arm on it. `SHOULDER_RZ` and the garment field are unchanged.
- **Cap seam line (PO):** the crew cap's cut edge over the bodice is smoothed through turns up to
  80 degrees (20 passes) except within 1.5 cm of the zip ring: the row-high step at the top of the
  front seam (photo pose) and the angular step at the back of the armhole (stage, back
  three-quarter) read as one curve. RA's armpit-clearance pass was tried gated to the stage pose and
  not kept (no visible change to the Pearl armpit shadow).
- **Pump (PF):** the counter's top corners are rounded onto the ankle and the back has 14 rows (was
  8), so the near top line ends without a ledge and the far shoe's counter, seen over the near heel
  in a two-foot side view (camera parallax), shows as a thin crescent about half the old size; the
  stiletto runs 1.3 cm up into the heel, so no step shows where the counter meets it.
- **Still open:** the Ink side cap still reads boxy with square lower corners (lower hem ease was
  tried and pokes the arm through); the slight tonal step between cap and bodice at the front seam is
  lighting; a sliver of the far counter remains in the two-foot side close-up.
- **Tests:** new `underarm-gate.test.mjs` (gate values, 9 vs 30 degree bodice under the arm, trunk
  under the arm skin over the deltoid) and `cap-seam-edge.test.mjs` (summed seam turns round the
  armhole in both poses); `pump.test.mjs` gains 4 (left/right mirror, top line turn steps, side-view
  standoff, stiletto top inside the shoe). No test deleted or weakened; `npm test` 951 tests, 950
  pass, 1 skipped (was 941).
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).
- **Evidence:** `scripts/evidence/final-sheet.cjs` takes its header date from `SHEET_DATE` (or
  `--date`), else the build date.

## Close-up CU: underarm, cap, pump and wrist (9 Dec 2026)

Three close-up attempts judged side by side (base | UA | UB, 74 shots each, stage and still pose);
UA taken as the underarm and cap winner, PW (pump and wrist) merged, one graft from UB.

- **Underarm (UA):** the crew top's bodice keeps to the trunk below the armpit (`swProjectBodice`:
  the shoulder field blended into the trunk alone over 2.5 cm), relaxes in the armpit's hollow and
  eases in under the cap's seam allowance; a cap ray that runs on past the seam is held just past the
  cut line and relaxed over the surface; the cut drops triangles that face into the figure. In the
  30 degree stage pose the stepped flap at the back underarm (long, elbow and mixed sleeves), the
  front gash and the Pearl / Ink back hem-corner shard are gone, and the front cap seam reads as one
  soft line.
- **Cap (UA):** each cap column is smoothed down the arm from the seam to the zip (never nearer the
  figure than 0.5 cm), the sleeve join ease is 0.5-0.62 cm, and the figure's round shoulder line is
  shallower front to back (`SHOULDER_RZ` 4.5 cm, was 5.5): the Ink side cap reads rounder, less of a
  squared box.
- **Cap grain (UB graft):** the cap's v is its own length down each column (`arcLengthV`, measured on
  the final positions after UA's smoothing), not the arm parameter, so the crepe keeps its scale over
  the turn of the shoulder (the dark band across the Ink side cap). UB's column redraw, tube clamp and
  rounded seam turn were not taken: they added a stepped notch down the front armhole seam and bright
  slivers at the armpit.
- **Pump (PW):** the counter's top closes onto the Achilles (`PUMP_TOP_PAD` 0.06 cm over its top
  0.8 cm), its back profile is smoothed by height, and the heel section behind the ankle is slimmer:
  no curled double tab or pale bump over the heel in a side view. At the close the stiletto moved in
  with the heel (its centre 1.9 cm behind the ankle, was 2.5), so its top no longer stands out behind
  the counter as a ledge.
- **Wrist (PW):** the sleeve's turned hem facing and the inner half of its round shade as the inside
  (faceSwap), and the round is finer (0.13 cm): no light ring inside the long sleeve's wrist.
- **Build time:** the bodice's trunk-only projection now evaluates the trunk once per step (same
  result, about 5 % faster); trimming UA's relaxation passes was measured and not taken (no real gain,
  and it moved the cut edges).
- **Tests:** `pump.test.mjs` gains the counter-top gap to the Achilles (0-0.6 cm, three bodies); new
  `wrist-hem.test.mjs` (the hem facing's faceSwap and the turned edge's normal, three sleeve looks).
  No test deleted or weakened.
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).

## Polish PS: Ask without a key, still-pose shoulder, mini and pump (5 Dec 2026)

Three judged attempts squashed onto PN (SQ, SHA, MP); SHB (one arm pose for stage and stills) was
not taken, because it would undo SHA's still-pose fix and change every shipped still's stance.

- **Ask without an AI key (SQ):** a sentence sent from the Ask chat or a sample chip ("Make these
  wide-leg trousers", typed "add the long sleeves") now runs the same sample walkthrough as the brief
  box (`sampleFor(page)`, one shared instance per page, so undo takes back a whole request). The step
  lines appear one at a time while the stage zips each piece off and on, then the reply, and once per
  conversation a note with a link to the provider settings. A sentence the walkthrough does not know
  gets one plain line and the settings open below it. From Home the sample goes on first and Create is
  shown. On phones the sheet drops to half height during the change so the figure shows. With the
  settings open the chat keeps a fixed height and the sheet scrolls; a band behind the sticky Close
  keeps scrolled text from running through it. A refusal is said once. No key is read or stored.
  At the close the band no longer writes the word "Ask" from CSS (style-rules: no words written by
  CSS); while the phone sheet is at half height the real heading stays on the band beside Close.
- **Shoulder in the still pose (SHA):** the crew top's cap seam parameter is the cap ring plane's own
  t (one smooth family in any arm pose), the ease rises monotonically from the seam to the join, and
  the cap's allowance lies 0.06 cm over the bodice (`SW_EDGE_CM`). In the 9 degree editorial pose the
  stepped crescent, puff and peaked cap corner, the bright gash and the torn underarm flap with long
  sleeves are gone; the stage pose is unchanged.
- **Mini (MP):** worn alone the mini spreads from the hip by `miniSpread` (t^0.7 (1-t)^2.2: tangent at
  the hip, a soft convex A-line, side line bowing 0.30 cm off its chord where MI2's was straight),
  with shallower flutes (0.6 cm), a 3 cm blend into the hip and the hem turned under all round, more at
  the sides (rounded corners in every view, no step at the side seam). Lengths on the mini unchanged.
- **Pump (MP):** a sleek closed pump: the shell is wrapped round the foot and leg skin on a fixed angle
  grid 0.24 cm off it, cut along a smooth top line (`PUMP_RIM` / `pumpRimAt`, soft U throat); the
  counter behind the leg follows the heel's own back line (no balloon, no stacked ridges); slimmer
  stiletto.
- **Tests:** new `pump.test.mjs` (counter width and setback, top-line smoothness, stiletto tip);
  `tailor-hang` MI2 test: "never narrows" now stops 3 cm above the hem (the deliberate turn-under)
  with new bounds on the turn-under (0.05-0.4 cm) and the side-line bow (0.2-0.8 cm); `ux-kit` and
  `sample-walkthrough` cover the no-key chat; `lookbook-plan` gains SHB's assertion that a shot naming
  its own pose keeps it. No test deleted or weakened.
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).

## Panel fixes PN: shoulder and mini (5 Dec 2026)

Two judged winners from a panel of attempts (SH1-SH3 shoulder, MI1-MI2 mini), squashed onto FU2.

- **Shoulder (SH2):** the figure's shoulder is now one smooth surface, a signed distance field
  (`mannequin.js shoulderFieldOf`: trunk and arm joined by a fillet, held inside the round shoulder
  line); the drawn figure is laid onto it (`shoulderFieldPoints`) and the crew top is shrink-wrapped
  onto the same field (`garment-mesh.js` `SW_*`: bodice 0.42 cm over it ending on the armhole seam,
  cap 0.58 cm over it easing to the join, rings that turn smoothly through the joint). The squared
  Ink cap block with the flat lit plate, the side-view step, the Pearl seam ticks and the vertical
  shading line down cap and sleeve (`weldSplitNormals`, shared AO across closed seams) are gone; the
  shoulders slope like a fitted tee. The waistcoat armhole and the bare figure were checked against
  the new field (unchanged / smoother).
- **Underarm below the zip (SH3 lead, integrator):** on a shrink-wrapped crew top the sleeve's first
  rows keep at least `SLEEVE_FIELD_CM` 0.5 off the shoulder field (the clamp to the cap ring + 0.2 cm
  left them 0.05-0.2 cm off the arm), stay `SLEEVE_BODICE_CM` 0.3 outside the bodice's side below the
  armpit (moved in on their own column, spread over neighbours, never nearer than 0.1 cm to the arm)
  and keep their order down the arm. The jagged sliver and the folded shard below the zip are gone
  from the side views and smaller in three-quarter; no sleeve quad folds over any more (SH2 had up to 4 at the underarm of the elbow and bell sleeves).
- **Mini (MI2):** worn alone the mini hangs soft: one cubic side line from the hip (no straight
  cone), six shallow flutes (1.2 cm) growing from the hip, the hem turned under at the sides and lifted
  0.7 cm there (rounded corners, an elliptical hem). With a length on nothing changes (all gated on no
  length); the join ring stays exactly level.
- **Pump (nit):** the foot's heel sits closer under the ankle and lower (`P(-4.3, 3.0, 1.95, 2.1)`,
  `P(-2.4, 4.1, 2.5, 3.25)`), the heel pin moves under it; the closed counter no longer reads as a
  black balloon from behind.
- **Tests:** `tailor-hang` +2 (MI2: the mini alone hangs soft; with a length the hem meets the
  length's top ring) with MI1's exact-join check grafted in (the hem ring under a knee or midi length
  level to < 0.01 cm). No test weakened or deleted.
- **Images:** hero stills, How it works, the 47 grid, flats and the six looks re-rendered under the
  same names; `stills.json` byte counts and `IMAGES.md` refreshed. The Pipacs / Kavics piece cards
  were re-rendered too and came out byte-identical (front views, where neither change shows).
- **Not changed:** no `runtime/` file, no `standard.js`, `ux.js` or `base.css` copy;
  `deploy/active-origins.json` still `"profile": "local"`.

## Fix-up FU2A: garments and stage (5 Dec 2026)

- **Flush shoulder** (G1/G2): over the shoulder the bodice runs up to the cap seam
  (`SEAM_TOP_DY_CM`, `toSeam`), the root settle is gentler (`ROOT_SETTLE_CM` 0.8 + Taubin ring
  smoothing), the round shoulder line is lower (0.15/0.15 cm) and `relaxMoved()` smooths what it
  moves. The puff, peak and step at the cap top are gone in the stage, the stills and the cards.
- **Neck point and seam** (G10/G13): `weldCoincident()` welds the split shoulder seam of the flush
  cap and the rolled neck edge runs up to it; no dark slot at the neck point, no ticks on Pearl.
- **Even head light** (G3): new per-vertex `headLift` mask on the mannequin; the figure shader keeps
  the head's diffuse at least the lit neck's (`FIG_HEAD_MIN` 1.12), so the jaw and the back of the
  head no longer read as a dark hood.
- **Slim pump** (R1): heel counter closer to the heel, shallower back cap, narrower heel.
- **Skirts** (G11): the pencil now really tapers (a `flareAt` fallback of 1 had kept it a column;
  about 99 → 90 cm girth at the hem); the mini hem opens a little more (`MINI_HEM_K` 1.17).
- **Images:** hero stills, How it works, the 47 grid, flats, the six looks and the Pipacs / Kavics
  piece cards re-rendered under the same names. No test changed.

## Fix-up FU2B: UX, copy and naming (5 Dec 2026)

- **Your looks lists each look once** (judge R2): "Made in this tab" folds looks with the same id or
  name into one button (`look-card.js madeInTab`; the current look's when it is one of them), so the
  prepared example made twice no longer shows "Tee + mini" twice.
- **A reopened saved look says so under the brief too** (judge R3): `#brief-mode` takes the page's
  saved-look status ("Saved look · no AI key needed"), as the look card already did.
- **Names keep hyphenated words whole:** the look card title, the stage label and (from 820 px) the
  47's cell names never break "wide- / leg" (`design-dock.js keepWords`, span.nw; the text is
  unchanged). The grid's corner label wraps balanced ("Top ↓ · / Lower →"), "Your looks" stays on one
  line, and a folded shelf row reads "Needs the mini · 2" (the space was lost in the flex summary).
- **Copy:** Pipacs and Kavics prepared questions capitalise the colours ("the Camel elbow sleeves",
  "the Pearl long sleeves", "in Camel", "the Ink slim ankle legs"); `node designers/sync.mjs`
  regenerated their hocon, network and manifest files.
- **Checked, already right on the FU1 tree:** the Waistcoat prefix on every waistcoat one-piece
  (47 garments), the grid palette and its reverse line, the brief placeholder "For example: zip on
  the long sleeves", "Long sleeves attach here", "Ink face out", "Reverses to Ink", one fit line per
  partner card.
- **Test changed:** `creator-browser` (the §1.8 route checks both status lines after Open and that
  "Made in this tab" has no repeated name).
- **Not changed:** no `runtime/` file, no `standard.js`, `ux.js` or `base.css` copy, no image;
  `deploy/active-origins.json` still `"profile": "local"`.

## Fix-up FU1B: UX, copy and naming (5 Dec 2026)

- **Waistcoat names every one-piece.** `capsule.js` `TOP_WORDS['n-waistcoat']` drops "Sleeveless":
  the waistcoat's one-pieces are the Waistcoat mini / pencil / midi dress, Waistcoat playsuit,
  Waistcoat bermuda playsuit, Waistcoat jumpsuit and Waistcoat wide-leg jumpsuit (the jumpsuit look's
  name too). Still 47 garments. The Home grid, the collection, the grid and hero stills and their
  `stills.json` alts, `config.js` notes, the knowledge topics and the tests follow. A worn piece's
  shown colour (a restyled colour such as "make it black") now counts when names are matched.
- **The 47 show the palette.** Lone tops on their first face (Pearl crew tops, Camel waistcoat),
  lone lowers alternate Ink / Camel, every combined cell is one colour; a line under the grid heading
  (`GRID_REVERSE_LINE`) says each piece's second colour. The changed grid stills were re-rendered.
- **Create opens the capsule sample** when the tab has no look of its own (bare `#create`, the nav,
  the collection's Create link); `?brief#create` is the plain brief-first creator. A reopened saved
  look says "Saved look · no AI key needed". The look title is scrolled clear of the sticky nav.
  Pieces: selecting a piece flashes its outline for 0.6 s and shows no join cord; Pieces apart hides
  the join rings.
- **Copy:** the brief placeholder "For example: zip on the long sleeves"; colour names capitalised
  (Remnant Room's "Oxblood dye lot"); knowledge topic 15 states the capsule palette (chrome and holo
  only as vocabulary).
- **Handed to FU1A** (`FU1B-for-A.patch`): `preview3d.js` frames the whole figure on the capsule cut
  even when a restyle holds the camera (midi hems and wide legs stay above the toolbar);
  `build-collection.mjs` puts the reverse line under the collection's 47 (with its test); the hero
  jumpsuit alt in `render-hero-stills.cjs`, the final sheet label and the README say "Waistcoat".
- **Not changed:** no `runtime/` file, no `standard.js`, `ux.js` or `base.css` copy;
  `deploy/active-origins.json` still `"profile": "local"`.

## Fix-up FU1A: garments and stage (5 Dec 2026)

- **Shoulders:** a round, flush cap with no peak, notch or block (lid crown, root tucked under the
  bodice). `gridPart` no longer reads past the last panel at a soft break (that NaN drew the black
  line over the left shoulder and the neck-point notch).
- **Legs:** wide legs are visibly wider than slim (hem front width 16.0 vs 10.0 cm; wide outer hem
  kept inside the hip), slim legs are a pressed tube.
- **Stage:** no dark band at the jaw (head AO floor, soft upward bounce); Pieces apart draws one smooth
  ring per cap and leg hem in its own plane; the pump's heel counter closes; no stitch ticks along the
  top's hem; less micro relief on light faces; the A-line midi hangs in six flutes (seven opened a grey
  slit at the front-right hem).
- All derived images re-rendered under the same names (hero, How it works, the 47 grid, flats, the six
  looks, Pipacs/Kavics cards).
- **FU1 close:** FU1A and FU1B both added `GRID_REVERSE_LINE`; one copy is kept, in `capsule.js`
  (FU1B's wording), shown under the grid heading on Home and as the collection's second lede;
  `gridMarkup` no longer prints its own line. The FU1B handoff patch was applied, and
  `docs/hero/IMAGES.md` regenerated for the new image sizes.
