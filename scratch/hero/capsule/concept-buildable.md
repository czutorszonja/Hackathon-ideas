# Everyday ten: a buildable capsule concept

Angle: the most reliable concept to build and demo. It uses only shapes the drafters already draft as real patterns (status D), renders on the existing luxe stage, and fits in about two build waves. Lode is replaced, and there is no chrome, metallic or sculpted shape.

## The idea in one line

Ten reversible pieces zip and snap together into 13 everyday garments, each in two colours. You see it in seconds because the garment's name changes on screen as each piece goes on.

## Why this capsule

- **It is her own first collection, updated.** DoFF, her first collection (from her reports, via memory), was reversible shorts with detachable legs and a reversible bodice with detachable sleeves. Everyday ten is DoFF made neat, fitted and expensive.
- **The palette comes from her own brand.** Her original brand palette was parchment and oxblood (from memory). Here it is pearl, black and graphite, with oxblood as the only accent. Oxblood only appears when a piece is reversed, so turning a piece inside out is where the colour shows up.
- **There is no new join and no new drafter.** Every piece is cut JSON for an existing drafter, and every attach, swap and reverse runs through the existing `page.assemble` rule path.

## Palette and fabrics

Only existing `FACE_COLOURS` ids are used. That means no test change and no change to the agent budget.

| Role | Name | id | Hex |
|---|---|---|---|
| Light neutral | Pearl | `pearl` | #E6E3DE |
| Dark neutral | Black | `black` | #16181C |
| Mid neutral (trousers) | Graphite | `graphite` | #2E333B |
| The one accent | Oxblood | `oxblood` | #581213 |

How each set reverses:

| Set | Side 1 | Side 2 | Fabric and finish |
|---|---|---|---|
| Tops (crew top and sleeves) | Pearl | Black | Silk-wool crepe, `finish:'crepe'` on both sides |
| Tank and skirt set | Black | Oxblood | Wool crepe, `crepe` on both sides (oxblood is side 2, so it reads as the accent) |
| Trouser set | Graphite | Black | Wool crepe, `crepe` on both sides |

- Every piece uses `print:'plain'`, `faces.edges:'clean'`, `drape:'medium'` and `reversible:true`.
- Pieces in the same set always share faces, so a garment built from several pieces is one colour.
- Satin, leather, lame and every chrome print are deliberately not used. Leather can only be side 1, and satin breaks a set's matte match.

## The ten pieces

The display figure is drafted made to measure (87/65/93, 175 cm), with no fixed band. This keeps the waist from going loose and the lower joins from looking boxy. Every value below is a current VOCAB value with status D in READY.

| id | Name | Drafter and params | Joins | Faces | Build |
|---|---|---|---|---|---|
| `crew-top` | Crew top | `bodice`: `body{length:'waist', fit:'fitted', closure:'back-zip', waistLap:true}`, `neck{style:'crew'}`, `shoulder{style:'set'}` (the 10 cm cap is the short sleeve) | Gives the sleeve join (no. 3 zip, 10 cm below the shoulder point). The waist lap snaps over any skirt or shorts waistband. | Pearl / Black | easy |
| `square-tank` | Square tank | `bodice`: `body{length:'waist', fit:'fitted', closure:'back-zip', waistLap:true}`, `neck{style:'square'}`, `shoulder{style:'none'}` | No sleeve join, on purpose. Waist lap. | Black / Oxblood | easy |
| `long-sleeves` | Long sleeves | `sleeve`: `sleeve{length:'wrist', profile:'straight'}` | Takes the sleeve join | Pearl / Black | easy |
| `elbow-sleeves` | Elbow sleeves | `sleeve`: `sleeve{length:'elbow', profile:'straight'}` | Takes the sleeve join | Pearl / Black | easy |
| `mini-base` | Mini base | `skirt-base`, plain: no pleats, no wrap zip, no lip hem. It is a fixed mini 30 cm below the waist. | Gives the skirt-length join (no. 5 zip). Its waistband takes the lap. | Black / Oxblood | easy |
| `knee-length` | Knee length | `skirt-length`: `skirt{length:'knee', silhouette:'pencil'}`, `slits:[{at:'cb', heightCm:16}]` | Takes the skirt-length join | Black / Oxblood | easy |
| `midi-length` | Midi length | `skirt-length`: `skirt{length:'midi', silhouette:'a-line'}` | Takes the skirt-length join | Black / Oxblood | easy |
| `shorts-base` | Shorts base | `shorts-base`, no cut fields (the leg opening is 6 cm below the crotch) | Gives the trouser-leg join (no. 5 zip). Its waistband takes the lap. | Graphite / Black | easy |
| `knee-legs` | Knee legs | `trouser-leg`: `leg{length:'knee', silhouette:'straight'}` | Takes the trouser-leg join | Graphite / Black | easy |
| `full-legs` | Full legs | `trouser-leg`: `leg{length:'ankle', silhouette:'column', crease:true}` | Takes the trouser-leg join | Graphite / Black | easy |

**NEW: none.** The scout's node probe already drafted each of these shapes on the display figure without any concept-only feature: crew/cap tee, tank, waist-lap top, straight sleeves, plain base, knee pencil, midi A-line, shorts, and knee and ankle column legs.

## Pieces to garments (13 types, each in 2 colours)

| # | Garment | Pieces | How it is worn |
|---|---|---|---|
| 1 | Tee | crew-top | The cap is the short sleeve |
| 2 | Elbow-sleeve top | crew-top + elbow-sleeves | Sleeves zip on at the cap |
| 3 | Long-sleeve top | crew-top + long-sleeves | Sleeves zip on at the cap |
| 4 | Tank | square-tank | Sleeveless |
| 5 | Mini skirt | mini-base | The base worn alone |
| 6 | Pencil skirt | mini-base + knee-length | Knee length zips on 30 cm below the waist |
| 7 | Midi skirt | mini-base + midi-length | Midi length zips on at the same line |
| 8 | Shorts | shorts-base | The base worn alone |
| 9 | Bermudas | shorts-base + knee-legs | Legs zip on 6 cm below the crotch |
| 10 | Trousers | shorts-base + full-legs | Pressed column trouser |
| 11 | Tank dress | square-tank + mini-base (+ knee or midi length) | The tank laps the waistband with 4 hidden snaps. Same face, so it is one dress. |
| 12 | Sleeved dress | crew-top (+ sleeves) + mini-base (+ length) | As above. In Black, the long-sleeve knee version is the little black dress. |
| 13 | Jumpsuit | crew-top or square-tank + shorts-base + full-legs | The lap goes over the shorts waistband (the drafter's note says "skirt or shorts waistband") |

The headline for the home page: **"10 pieces. 13 garments. 2 colours each."** Separates alone give 4 tops × 6 bottoms = 24 outfits before counting reversals.

### "Dress" and "jumpsuit", stated honestly

They are two pieces lapped at the waist with snaps, not sewn or zipped into one. They read as one garment because the top and bottom are drafted to meet with the 1 cm lap and are worn on the same face. The page should name them from the pieces worn (see Build, wave 1: `garmentName`) and show the lap in the join view.

## The hero moment (about 10 seconds)

The 3D figure stands in the Black tank and mini (one dress). Beside it, the ten pieces sit as a shelf of flat thumbnails. The assistant then works through the pieces, one step about every 1.2 s:

1. Swap the tank for the crew top: "Tee + mini".
2. Zip on long sleeves (the sleeve join pulses): "Long-sleeve top + mini".
3. Zip on the knee length, then reverse the top to Black: "Long-sleeve dress".
4. Reverse all four pieces: the dress turns Oxblood. Pearl and black become the accent in one tap.

The name above the figure updates at every step, and a counter reads "4 of 10 pieces worn · garment 12 of 13". Few pieces making many garments is visible without reading anything.

## Demo route (90 s)

1. **Home (0-15 s).** The hero is a 4 × 4 grid of re-rendered stills on the medium-tone mannequin. The top row shows the ten pieces flat; the rows below show the garments they make, with lines from pieces to garments on hover. "10 pieces. 13 garments." The call to action is "Build a look", which opens `?sample=capsule`.
2. **Creator by hand (15-40 s).** The look opens on the Black tank and mini (dress), with the other pieces on the "Can attach" shelf.
   - Tap the midi length: it zips on and the name becomes "Tank dress, midi".
   - Tap reverse on the skirt only: the top stays Black and the skirt turns Oxblood. The name drops back to "Tank + midi skirt", because a dress needs one colour.
   - Undo.
3. **Assistant (40-75 s).** In Ask, the user types: "Office tomorrow, dinner after. Use only my pieces."
   - The assistant reads `get_studio_state` and chains `change_outfit` steps: swap tank to crew top, attach long sleeves, swap mini base to shorts base, attach full legs.
   - Result: Pearl long-sleeve top over Graphite trousers.
   - For dinner it removes the sleeves, swaps the full legs back for the skirt set with the knee length, and reverses to Oxblood. Each step appears in the relay trail with its verb.
4. **Refusal and save (75-90 s).** The user asks: "Put the long sleeves on the tank." The assistant refuses with the place code: the tank has no sleeve join, so it offers the crew top instead. The user saves the look ("Dinner"), resets, and reopens it.

## Build plan (2 waves)

### Wave 1: data, figure and proofs (easy; the founder approves before wave 2)

- **`studio/js/capsule.js`** follows the shape of `hero.js`. It holds:
  - `CAPSULE_PIECES`: the ten cut objects above;
  - `CAPSULE_SHELF`;
  - `CAPSULE_LOOKS`: about 8 starter looks, replacing the PRESETS Orbit…Fault line;
  - `SAMPLE_BRIEF`, `NOTES`;
  - `garmentName(worn)`: a pure function from kinds, cut lengths and shared face to the names in the table. This is the one small piece of new logic.
  - Move the generic `BRIEF_PLACEHOLDER` and `SAMPLE_FIGURE` out of `hero.js`.
- **App changes.** `app.js loadSample('capsule')` loads `CAPSULE_SHELF` (copying the `LODE_SHELF` path). Rename `?sample=hero` to `?sample=capsule`, keeping `?sample=1`. Show `garmentName` in the look title (`copy.js lookName`).
- **Defaults.** Sleeve profile and leg silhouette default to `straight`. Made to measure is the default for the display figure.
- **Mannequin to a medium tone, `#A08872` (clay):**
  - `preview3d.js MANNEQUIN_COLOR`
  - `lookbook-plan.js FORM_TONES.plaster`
  - `display-figure.js FIGURE_SURFACES.standard.color`
  - Before any figure or base change, delete `drape-hash` and `drape-manifest` together with the Lode drapes.
- **Proofs.** Re-render the 13 garments in Finished mode with `scripts/render-stills.cjs` to `scratch/hero/capsule/proofs/`, and show them to the founder before rolling anything out.

### Wave 2: Lode removal, copy, partner sites, assistant (medium)

- **Remove the Lode-only code** listed in scout-lode-deps.md: wrap kind, wrap-zip join (all four `standard.js` copies at once, then `node designers/sync.mjs`), `hero.js`, drape pipeline, Lode tests. Rewrite the generic tests on capsule fixtures.
- **Home page** (`index.html`): the pieces-to-garments grid and the how-it-works strip. The three frames become "Tank + mini · Zip on a length · Reverse it".
- **Walkthrough.** Retarget `hero-walkthrough.json` to the route above, reusing the attach, swap, reverse, undo, save, open and remove intents.
- **Assistant.** No new verb. Swap the hocon example prompt for one capsule sentence of the same length; there are only 9 characters of headroom under the 4,940 cap. Twelve steps covers every route above, the longest being 7.
- **Partner sites and shop.** Re-cut the Pipacs and Kavics catalogues as neutral pieces on the same six kinds, through `_template` and `sync.mjs`. The Remnant Room replaces chrome foil and holo with wool crepe and silk-wool crepe.

### Optional, only if time allows

- Make the waist lap a visible assembly step: a `waist-lap` entry in `assembly.js` so "top + skirt = dress" shows as an attach with a highlight.
- Wire `LUXE_COLOURS` ivory and camel into `FACE_COLOURS`. This needs the two count tests changed.

Neither is needed for the demo.

## Risks and how this design avoids them

- **Sleeves cannot go on the tank.** Under the current standard this is true, and the design uses it: the refusal is the demo's place-code moment.
- **The lower body can look full** (114 cm base and 75 cm leg join in band B). Made-to-measure or auto bands bring this down to 104/69, and the pencil and column lengths taper in.
  - The mini base flares slightly toward its join, so alone it reads as a short A-line. That is acceptable, and the midi is A-line on purpose so the flare carries through.
  - Wide, balloon, bell and bishop shapes are all avoided.
- **Reversal is invisible in Matte material mode.** Demo and proofs use Finished mode, and every reversal is a colour change (pearl to black, black to oxblood), not a finish change.
- **The pearl and black tee shows its other face at open edges.** `edges:'clean'` rolls the edges inward, and the hem is hidden under the lap. If the proofs still show black at the neck, make the tops Pearl / Pearl and let the sleeves carry the black.
- **Tops are waist length only**; hip length is still concept-only. With the lap they meet high-waisted bottoms neatly, which is the clean look she asked for.
- **The waist lap over the shorts base has not been seen in 3D yet.** The drafter supports it, but the jumpsuit render is unverified. If it reads badly, drop garment 13 and say "12 garments".
- **The old stills show workshop lacing, zip bands and a heavier figure.** Every image is re-rendered in luxe display on the new figure. No old still is reused.
- **Agent budget.** Instructions are at 4,931 of 4,940 and the first-call margin is 361 against the 300 minimum, so no new tool, verb or enum value is added. Using existing colour ids leaves `COLOUR_IDS` unchanged.
- **Test locks.** "Opens on ORBIT" and the 11-colour count stay locked until the preset tests are rewritten in wave 2. Wave 1 opens the capsule only through `?sample=capsule`.
