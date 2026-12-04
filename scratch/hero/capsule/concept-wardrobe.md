# Core: ten pieces, twelve garments

A concept for the SZUGAR demo capsule, written 4 Dec 2026 after the founder's new direction:
everyday clothes, neat and coordinated, which show "a few puzzle pieces make many garments" in seconds.

**One line:** ten quiet-luxury pieces in black, ivory and camel. They zip and snap together into
twelve everyday garments: a tee, a long-sleeve top, a waistcoat, three skirts, shorts, bermudas,
trousers, a dress, a playsuit and a jumpsuit. Every piece reverses to a second colour.

Every piece below is drafted today by an existing drafter, with status D. There is no new geometry,
no new join, no chrome or metallic and no sculpted shape. What the build needs is mostly data: a
`capsule.js`, a shelf, two colour ids and a naming rule.

---

## 1. The idea in one picture

```
TOP SYSTEM                    SKIRT SYSTEM                 TROUSER SYSTEM
Fitted tee ─┬─ alone ......... tee      Mini ─┬─ alone ....... mini       Shorts ─┬─ alone ........ shorts
            ├─ + Elbow sleeves  top           ├─ + Knee length  pencil            ├─ + Knee legs ... bermudas
            └─ + Long sleeves   long-sleeve   └─ + Midi length  midi              └─ + Ankle legs .. trousers
Waistcoat ─── alone ........... waistcoat

ONE-PIECES: any top snaps onto any waistband (4 hidden snaps, Fit Standard WAIST_LAP)
  top + skirt in one colour   = dress
  top + shorts in one colour  = playsuit
  top + trousers in one colour = jumpsuit
```

The headline numbers are 10 pieces, 12 garment types and 2 faces each. Counted as combinations,
that is 4 top states x 6 bottom states = 24 separates outfits, and the same 24 snapped into
one-pieces, before reversing anything.

---

## 2. Palette and fabric

There are three rich neutrals and one accent. The accent appears on a single face of a single piece.

| Name | Hex | Role | Today's id |
|---|---|---|---|
| Black | `#16181C` | neutral | `black` (exists) |
| Ivory | `#EEE7DB` | neutral | **wire in** from `luxe-materials.js LUXE_COLOURS`; fallback `pearl` `#E6E3DE` |
| Camel | `#B08657` | neutral | **wire in** from `LUXE_COLOURS`; fallback `caramel` `#E4BF8E`, which reads paler and yellower and is not ideal |
| Oxblood | `#581213` | **the one accent**, only on the waistcoat's reverse | `oxblood` (exists) |

There are two ways to add ivory and camel:
- **Preferred, with no test change and no agent budget change:** retire two chrome-era ids that the
  capsule never uses, and reuse their slots. `ice` becomes `ivory` and `lilac` becomes `camel` in
  `config.js FACE_COLOURS`. The count stays at 11, so `tests/presets.test.mjs:69` and
  `tests/agentified.test.mjs:589` still pass, and the `COLOUR_IDS` enum stays the same length. Only
  the partner catalogues use ice and lilac, and they are being re-cut anyway.
- Alternatively, append both colours and update the two count tests. That costs a few tokens of the
  361 margin.

Fabrics, using today's finishes (`finishes.js`):

| Fabric (editorial) | Finish used | Drape | Pieces |
|---|---|---|---|
| Fine knit look | `matte` (plain) | medium | Fitted tee, both sleeve pairs |
| Fine wool crepe | `crepe` | medium (skirts, waistcoat), crisp (trousers) | everything else |

- All pieces use `faces.edges: 'clean'`, so no contrast strip shows, and `print: 'plain'`.
- Side 2 is always `matte` or `crepe`, both of which side 2 allows.
- The pieces deliberately carry no satin, leather or lamé. One matte family and one crepe family
  keep the capsule reading as one wardrobe, and make a same-colour top and skirt read as a dress.
- The knit is honest only as a look. The tee is a woven close-fitting bodice in a matte finish.
  A real `jersey` finish is a medium follow-up (see section 7).

**Mannequin:** use **stone `#8E8882`**, not the taupe/clay `#9C8370`–`#A68A72` the scout suggested.
A clay figure is almost the same value as camel, so the camel pieces would melt into it. Stone is
medium-toned, and black, ivory and camel all separate from it. Set it in
`preview3d.js MANNEQUIN_COLOR`, `lookbook-plan.js FORM_TONES.plaster` and
`display-figure.js FIGURE_SURFACES.standard.color`, and drop the espresso swap. The figure keeps its
medium build: 175 cm, 87/65/93.

---

## 3. The ten pieces

| # | id | Name | Kind | Faces (side 1, then side 2) |
|---|---|---|---|---|
| 1 | `tee` | Fitted tee | bodice | black matte, then ivory matte |
| 2 | `long-sleeves` | Long sleeves | sleeve | black matte, then ivory matte |
| 3 | `elbow-sleeves` | Elbow sleeves | sleeve | black matte, then ivory matte |
| 4 | `waistcoat` | Waistcoat | bodice | camel crepe, then **oxblood** crepe |
| 5 | `mini` | Mini | skirt-base | black crepe, then camel crepe |
| 6 | `knee-length` | Knee length | skirt-length | black crepe, then camel crepe |
| 7 | `midi-length` | Midi length | skirt-length | black crepe, then camel crepe |
| 8 | `shorts` | Shorts | shorts-base | ivory crepe, then black crepe |
| 9 | `ankle-legs` | Ankle legs | trouser-leg | ivory crepe, then black crepe |
| 10 | `knee-legs` | Knee legs | trouser-leg | ivory crepe, then black crepe |

The faces follow a rule that keeps every combination coordinated:
- The tops are black or ivory.
- The skirts are black or camel.
- The trousers are ivory or black.
- The waistcoat is camel, or oxblood for evening.
- Each system shares a colour with the others, so matching one-pieces always exist: a black dress,
  a camel dress, a black or ivory jumpsuit, and a black or ivory playsuit.

### Exact cuts (make_design pieces, all status D)

Every piece takes `faces.edges: 'clean'` and `reversible: true`.

1. **Fitted tee**: `bodice`
   - Cut: `{ body: { length: 'waist', fit: 'fitted', closure: 'back-zip', waistLap: true }, neck: { style: 'crew' }, shoulder: { style: 'set' }, hem: { shape: 'level' } }`.
     Drape: `medium`.
   - The set shoulder's 10 cm cap is the short sleeve, and its hem carries the sleeve zip
     (no. 3, 37 cm in band B).
   - `waistLap` lets it snap onto any waistband for one-pieces. Worn as separates, it simply sits
     1 cm over the band, like a neat tuck.
2. **Long sleeves**: `sleeve`, `{ sleeve: { length: 'wrist', profile: 'straight', shape: { elbow: 0.92, wrist: 0.88 } } }`.
   - Always set `straight`; the default is bishop.
3. **Elbow sleeves**: `sleeve`, `{ sleeve: { length: 'elbow', profile: 'straight', shape: { elbow: 0.92 } } }`.
4. **Waistcoat**: `bodice`
   - Cut: `{ body: { length: 'waist', fit: 'fitted', closure: 'cf-zip', waistLap: true }, neck: { style: 'v', depthCm: 20, widthCm: 7 }, shoulder: { style: 'none' }, hem: { shape: 'level' } }`.
     Drape: `medium`.
   - Sleeveless, with no sleeve join. Its V and front zip read as a sharp waistcoat.
   - Proof option: `hem: { shape: 'point', dropCm: 4 }` for a waistcoat point. Check it with the
     waist lap in a proof before adopting it.
5. **Mini**: `skirt-base`, `{}`. No pleats and no slits; drape `medium`.
   - A 30 cm mini, joined to the lengths by the skirt-length zip (no. 5).
6. **Knee length**: `skirt-length`, `{ skirt: { length: 'knee', silhouette: 'pencil', taper: 0.82 }, slits: [{ at: 'cb', heightCm: 16 }] }`.
   - Base and knee length together make a pencil skirt.
7. **Midi length**: `skirt-length`, `{ skirt: { length: 'midi', silhouette: 'straight' }, slits: [{ at: 'left-front', heightCm: 28 }] }`.
   - Base and midi length together make a column midi with a front slit. A straight cut was chosen
     over an A-line because the base already flares slightly to its join.
8. **Shorts**: `shorts-base`, `{}`. It has no cut fields. Drape `crisp`.
   - Tailored shorts with a 6 cm inseam, joined to the legs by the trouser-leg zip (no. 5).
9. **Ankle legs**: `trouser-leg`, `{ leg: { length: 'ankle', silhouette: 'straight', crease: true, shape: { knee: 0.9, hem: 0.85 } } }`.
   - Shorts and ankle legs together make pressed straight trousers.
10. **Knee legs**: `trouser-leg`, `{ leg: { length: 'knee', silhouette: 'straight', crease: true, shape: { knee: 0.9 } } }`.
    - Shorts and knee legs together make tailored bermudas.

**Fit for every proof:** use the auto bands (upper B, lower A: 104 / 69) or made to measure
(`set_fit { mode: 'measure' }`). Never force band B. In band B the bodice waist stays loose, and the
shorts and skirt joins read full; that is the root of the old "boxy" look. Never use `relaxed` or
`oversized`.

---

## 4. Twelve garments (and eight looks to show)

Garment types and how each is made:

| Garment | Pieces |
|---|---|
| Tee | tee |
| Long-sleeve top | tee + long sleeves |
| Waistcoat | waistcoat |
| Mini skirt | mini |
| Pencil skirt | mini + knee length |
| Midi skirt | mini + midi length |
| Shorts | shorts |
| Bermudas | shorts + knee legs |
| Trousers | shorts + ankle legs |
| Dress | tee or waistcoat + any skirt state, one colour, snapped |
| Playsuit | tee + shorts, one colour, snapped |
| Jumpsuit | tee (+ sleeves) + shorts + ankle legs, one colour, snapped |

There is a thirteenth garment as a bonus: tee + elbow sleeves makes an elbow-sleeve top.

Eight looks for the shelf and the lookbook:

| Look | Garment | Pieces (face out) |
|---|---|---|
| Tee and mini | separates | tee (black) + mini (camel) |
| Long sleeve and trousers | separates | tee + long sleeves (ivory) + shorts + ankle legs (black, reversed) |
| Waistcoat and bermudas | separates | waistcoat (camel) + shorts + knee legs (ivory) |
| Black midi dress | dress | tee + elbow sleeves (black) + mini + midi length (black) |
| Camel pencil dress | sleeveless dress | waistcoat (camel) + mini + knee length (camel, reversed) |
| Black playsuit | playsuit | tee (black) + shorts (black, reversed) |
| Ivory jumpsuit | jumpsuit | tee + long sleeves (ivory, reversed) + shorts + ankle legs (ivory) |
| Oxblood evening | separates | waistcoat (oxblood, reversed) + mini + midi length (black) |

---

## 5. Hero moment (the 10 seconds that make it click)

**One figure, eight garments in ten seconds.** The home hero is a single stone mannequin on the luxe
stage, with the shelf of ten pieces laid flat beside it like a flat-lay. On a loop, about 1.2 s per
step, one piece moves from the shelf onto the figure, or back. Each step is labelled with the
garment it has just made, and a counter reads "4 of 10 pieces worn".

The loop runs: tee + mini → + long sleeves (*long-sleeve top*) → mini zips to midi (*midi skirt*) →
skirt swaps to shorts (*shorts*) → ankle legs zip on (*trousers*) → trousers reverse to black →
everything snaps into one colour (*jumpsuit*).

Under it sits a quiet grid: ten piece thumbnails on the left, and twelve garment thumbnails lighting
up as the loop passes them. It is built from re-rendered stills, `scripts/render-hero-stills.cjs`
with a new shot list, so the home page stays light.

---

## 6. 90-second demo route

1. **Home (0–15 s).** The hero loop plays, under the headline "Ten pieces. Twelve garments." Click
   **Open the capsule**, which goes to `?sample=capsule`.
2. **Creator (15–45 s).** The shelf is pre-filled with all ten pieces. The figure wears tee (black)
   and mini (camel).
   - Click **Long sleeves → Attach**. The long-sleeve top zips on, and the join line glows for a
     moment through `showJoins`.
   - Click **Midi length → Attach**. The skirt becomes a midi.
   - Click **Mini → Swap for Shorts**. The midi length goes back to the shelf with it, because a
     remove takes everything zipped to the base.
   - Click **Ankle legs → Attach**. It is now trousers. Click **Reverse** on the trousers: ivory
     becomes black.
   - Five verbs, and the same ten pieces make four different outfits.
3. **Assistant (45–85 s).** Open the Ask panel and type:
   > "Dinner tonight, then a flight tomorrow. Make me a dress from what I have, then something to
   > travel in."

   For the dress, the assistant chains `change_outfit` calls through `page.assemble`, narrating each
   step:
   - `swap shorts → mini` (the legs go back to the shelf)
   - `attach midi-length`
   - `reverse mini` and `reverse midi-length` to black, matching the black tee
   - `swap long-sleeves → elbow-sleeves`
   - `save "Dinner"`

   This gives a black midi dress.

   For the flight:
   - `swap mini → shorts`
   - `attach ankle-legs`
   - `reverse tee` and `reverse shorts`/`legs` so all three are ivory
   - `swap elbow-sleeves → long-sleeves`
   - `save "Travel"`

   This gives an ivory jumpsuit. That is about 11 steps for both, within the hocon's
   `max_steps` 12.
4. **Honest refusal (85–90 s).** The user types "Add the long sleeves to the waistcoat." The
   assistant answers with the standard's place code: the waistcoat has no sleeve join, so it offers
   the tee instead. Then **Open → Dinner** restores the dress in one click.

---

## 7. What to build (effort map)

Most of the effort is in the data. The demo needs no new join, no new drafter and no change to
`standard.js`.

**Easy**

| Item | What to do |
|---|---|
| `studio/js/capsule.js` | Replaces `hero.js`, keeping the C4 shape: `CAPSULE_PIECES` (the ten cuts above), `CAPSULE_SHELF`, `CAPSULE_LOOKS` (the eight looks), `SAMPLE_BRIEF`, `LOOK_LINE` and notes. |
| Colours | `ivory` and `camel` reuse the slots of `ice` and `lilac` (section 2). |
| Mannequin | Stone `#8E8882` in the three places listed in section 2. |
| Defaults | Sleeve and leg defaults become `straight`, so an ad-hoc "add sleeves" is not bishop. |
| One-piece naming | When the worn top has `waistLap` and shares its face-out colour with the worn lower base and all its extensions, the look card and the assistant call it Dress, Playsuit or Jumpsuit. This is a pure function in `copy.js lookName`, and it carries the "snap into one piece" idea without a new join. |

**Medium**

| Item | What to do |
|---|---|
| Capsule sample | `loadSample('capsule')`, `?sample=capsule` routing, and the walkthrough intents (attach, swap, reverse, save, open, refusal) rewritten on capsule pieces. |
| Home hero and stills | The hero loop, and stills of the eight looks plus the pieces-to-garments grid on the stone figure, rendered with `scripts/render-hero-stills.cjs` and `render-stills.cjs`. |
| Hocon | Capsule example prompts, within the 4,940-character instruction cap. |
| `assemble_outfit` verb (optional) | Takes a list of shelf ids plus faces, and expands to attach, swap and reverse through `page.assemble`. It turns the 11 assistant steps into 2, but it costs agent budget, so only add it if the margin allows. |
| `jersey` finish (optional) | For the tee and sleeves, so the knit reads as a knit. |

**Not needed (deliberately avoided)**
- An armhole zip (tank to tee).
- A true waist zip.
- A short sleeve length, because the tee's cap is the short sleeve.
- A longer shorts base, because the knee legs give bermudas.
- A collared shirt or jacket drafter.

---

## 8. Proofs to show the founder before rollout

Show six stills on the stone figure, luxe display, auto bands:
1. All ten pieces, flat-lay style.
2. Tee and mini.
3. Long sleeve and trousers.
4. Black midi dress.
5. Ivory jumpsuit.
6. Oxblood evening.

Ask for approval of the palette, the waistcoat (level or pointed hem) and the trouser width before
touching the partner sites or the Remnant Room.

---

## 9. Risks and honest limits

- **One-pieces are snapped, not zipped.** A dress is a waist-length top lapping the waistband with
  four hidden snaps (WAIST_LAP). It reads as a dress only when the colours match, which is why the
  naming rule and the face plan matter. A visible snap step would need WAIST_LAP to become an
  assembly join, which touches all four `standard.js` copies, so it is out of scope.
- **The 30 cm seam.** Every longer skirt has a base-to-length seam 30 cm below the waist. Luxe
  display hides the zip, but a slight silhouette break can show. Pencil and straight lengths taper
  from the join, which helps; check it in proof 4.
- **Lower-body fullness.** The shorts and skirt joins are generous on the slim display figure, most
  in band B. Auto bands or made to measure are required. If the shorts still read wide, keep them
  in the demo mainly as the base for bermudas and trousers.
- **The tee is a woven bodice** with side lacing and a back zip, shown in a matte finish. It looks
  neat in luxe display, but it is not a knit pattern.
- **The waistcoat cannot take sleeves**, because a sleeveless bodice has no sleeve join. This is
  turned into the honest-refusal beat of the demo, not hidden.
- **Reverse in Matte material mode shows no change**, so demo reversing in Finished mode only.
- **Colour ids:** reusing the `ice` and `lilac` slots changes partner data that still uses them.
  Re-cut those catalogues in the same wave, or append the colours instead.
- **Ripping out Lode** (drape-hash, wrap tests, hero stills) must happen before the mannequin tone
  or figure change. See `scout-lode-deps.md`.
