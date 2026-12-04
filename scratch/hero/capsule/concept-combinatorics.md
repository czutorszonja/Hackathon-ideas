# Eight: a capsule concept, combinatorics angle

**One line:** eight everyday pieces that zip and snap into 23 garments. Every one is fitted and neutral, and you can wear it on the street.

Status: a proposal for the founder to approve. Nothing is built yet. Every piece below maps onto a drafter that exists today, so the capsule needs **no new joins and no new drafters**.

---

## 1. The idea in one picture

Each row is a top. Each column is a bottom. Each cell is the garment you get when you put them together. The number in brackets is how many pieces you wear.

| | — | **Mini** | **Mini + knee panel** | **Mini + midi panel** | **Shorts** | **Shorts + trouser legs** |
|---|---|---|---|---|---|---|
| **—** | | Mini skirt (1) | Knee pencil skirt (2) | Midi skirt (2) | Shorts (1) | Trousers (2) |
| **Square tank** | Tank (1) | Tank mini dress (2) | Tank sheath dress (3) | Tank midi dress (3) | Tank playsuit (2) | Sleeveless jumpsuit (3) |
| **Crew top** | Tee (1) | Tee mini dress (2) | Tee knee dress (3) | Tee midi dress (3) | Tee playsuit (2) | Tee jumpsuit (3) |
| **Crew top + long sleeves** | Long-sleeve top (2) | Long-sleeve mini dress (3) | Long-sleeve knee dress (4) | Long-sleeve midi dress (4) | Long-sleeve playsuit (3) | Long-sleeve jumpsuit (4) |
| ~~Square tank + long sleeves~~ | *Refused: a sleeveless armhole has no sleeve zip* | | | | | |

The count:
- 3 tops, 3 skirts, shorts and trousers: 8 garments worn alone.
- 9 dresses: 3 tops × 3 skirts.
- 6 one-pieces: 3 tops × shorts or trousers.
- **That is 23 garments from 8 pieces.**

Every piece also has two faces, so each garment comes in up to 4 colourways (§3). We don't add the colourways to the 23. The headline stays "8 pieces, 23 garments".

The greyed row matters for the demo. The assistant is asked to put sleeves on the tank and refuses with a reason (`missing-join`), then offers the crew top instead. This is the honest refusal moment BUILD 6A asks for.

**How "dress" and "separates" work.** Any top snaps onto any base with the existing waist lap: four hidden snaps (Fit Standard 0.2 `WAIST_LAP`, written for "a skirt or shorts base"). Snapped, the top and bottom become one garment.
- Unsnapped, the same pair is a top and a skirt, so every dress cell doubles as an outfit of separates.
- On screen the two look the same. We name each cell by its snapped form and don't count the separates twice.
- Styling rule for the pictures: **matching colours read as a dress, contrasting colours read as an outfit.**

---

## 2. The pieces

| # | Piece | What it is | Joins | Drafter mapping (honest) | Cost |
|---|---|---|---|---|---|
| P1 | **Crew top** | Fitted, waist-length crew-neck top. The 10 cm set-shoulder cap is its short sleeve, so alone it reads as a neat tee. Hidden back zip; hem laps the waistband. | Sleeve zip at both shoulder caps (no. 3, band B 37 cm); waist lap (4 snaps) onto any base | `bodice` · `draftBodice` · cut `{ body:{length:'waist', fit:'fitted', closure:'back-zip', waistLap:true}, neck:{style:'crew'}, shoulder:{style:'set'} }`. All D. | easy |
| P2 | **Square tank** | Fitted, waist-length, sleeveless, with a square neck and a hidden back zip. Its second face is the capsule's one accent. | Waist lap onto any base. **No sleeve join.** | `bodice` · cut `{ body:{length:'waist', fit:'fitted', closure:'back-zip', waistLap:true}, neck:{style:'square', depthCm:8, widthCm:9}, shoulder:{style:'none'} }`. All D. | easy |
| P3 | **Long sleeves** | One pair of plain, straight, wrist-length sleeves. | Sleeve zip, onto the crew top only | `sleeve-extension` · `draftSleeve` · cut `{ sleeve:{length:'wrist', profile:'straight', cuff:{type:'none'}} }`. You must set `straight`, because the default is bishop. | easy |
| P4 | **Mini** | The skirt base: a clean, plain mini from the waist to 30 cm below it, with waist-tab adjusters. Worn alone it is a mini skirt; it also anchors both skirt panels. | Skirt-length zip at its hem (no. 5; auto band A 104 cm); receives the waist lap | `skirt-base` · `draftSkirtBase` · cut `{ pleats:{style:'none'} }`. The length is fixed at 30 cm. D. | easy |
| P5 | **Knee panel** | Zips onto the mini's hem and tapers in to a knee-length pencil skirt, with a 15 cm back slit. | Skirt-length zip | `skirt-length` · `draftSkirtLength` · cut `{ skirt:{length:'knee', silhouette:'pencil', taper:0.85}, slits:[{at:'cb', heightCm:15}] }`. D. | easy |
| P6 | **Midi panel** | Zips onto the mini's hem to make a straight midi skirt, with a 20 cm back slit for walking. | Skirt-length zip | `skirt-length` · cut `{ skirt:{length:'midi', silhouette:'straight'}, slits:[{at:'cb', heightCm:20}] }`. D. | easy |
| P7 | **Shorts** | The shorts base: a tailored short with a waistband, waist-tab adjusters, and leg openings 6 cm below the crotch. | Trouser-leg zip at each leg opening (no. 5; auto band A 69 cm); receives the waist lap | `shorts-base` · `draftShortsBase` · no cut fields. D. | easy |
| P8 | **Trouser legs** | A pair of straight, ankle-length legs with a pressed crease. On the shorts they make trousers. | Trouser-leg zip | `trouser-leg` · `draftTrouserLeg` · cut `{ leg:{length:'ankle', silhouette:'straight', crease:true} }`. You must set `straight`, because the default is wide. D. | easy |

All 8 are drafted (D) on the display figure. They match the scout's Node probe set: crew/cap tee, tank, straight sleeves, plain base, knee pencil, midi, shorts and ankle legs. None needs a C (concept-only) feature. The most pieces worn at once is 4, well under `MAX_MODULES` 8.

**Optional 9th piece:** **Knee legs** (`trouser-leg`, `{length:'knee', silhouette:'straight'}`). It adds 4 garments: tailored knee shorts, plus a knee-length playsuit for each top. That makes 9 pieces and 27 garments. Hold it back unless the founder finds the 6 cm shorts too short (see Risks).

---

## 3. Palette and fabrics

There are three rich neutrals and **one accent**, with no metallics and no prints.

| Name | Today's id (zero code) | Hex today | Better hex (easy upgrade) |
|---|---|---|---|
| **Ink** | `black` | #16181C | (keep) |
| **Bone** | `pearl` | #E6E3DE | #EEE7DB ivory or #DDD3C3 bone, from `LUXE_COLOURS` |
| **Camel** | `caramel` | #E4BF8E | #B08657 camel, from `LUXE_COLOURS` |
| **Oxblood** (the one accent) | `oxblood` | #581213 | (keep) |

Faces per piece. Side 1 is the outside face as shipped. All edges are `faces.edges:'clean'`.

| Piece | Side 1 | Side 2 | Drape |
|---|---|---|---|
| Crew top, Long sleeves | Bone, `finish:'matte'` (heavy cotton) | Ink, matte | medium |
| Square tank | Bone, matte (day face) | **Oxblood, `satin` (evening face)**: the only accent in the capsule | medium |
| Mini, Knee panel, Midi panel, Shorts, Trouser legs | Ink, `finish:'crepe'` (fine wool crepe) | Camel, crepe | medium |

The tops pair one light colour with one dark colour, and so do the bottoms. That gives four tonal readings with no extra pieces:
- **all Ink**: reverse the top. This is the evening column.
- **Bone over Camel**: reverse the bottoms. This is soft daywear.
- **Bone over Ink**: as shipped. This is the classic.
- **Ink over Camel**.

The tank's Oxblood face goes over Ink or Camel. The tank cannot take sleeves, so turning it Oxblood never leaves a mismatched sleeve.

Fabrics we can't render today: there is no jersey or poplin tile, so `matte` stands in for cotton. A real woven crew top in heavy cotton is honest and still reads as a tee.

**Colour wiring.** The zero-code version uses existing ids. For the warmer Camel and Bone, replace unused ids rather than add new ones, so the count stays at the test-locked 11. For example, `ember` could become `camel` and `ice` could become `bone`. Either way, the tests that name those ids and the agent enum need a pass.

---

## 4. Hero moment (10 seconds)

The page opens on a flat row of the 8 pieces, each a clean pattern silhouette on bone, under the line **"8 pieces."** The medium-toned figure stands centre in the Crew top alone, with a counter reading **"Garments: 1 · Tee"**.

Then, one beat per second:
1. Long sleeves zip on, with a short highlight at the shoulder join. The counter reads "Long-sleeve top".
2. The Mini snaps under it, with a highlight at the waistband: "Long-sleeve mini dress".
3. The Midi panel zips on at the hem: "Long-sleeve midi dress".
4. The top reverses to Ink: the "all Ink" column.
5. The base swaps to Shorts: "Long-sleeve playsuit".
6. The Trouser legs zip on: "Long-sleeve jumpsuit".

Under the figure, the 4 × 6 matrix fills in cell by cell with tiny thumbnails. It ends on **"8 pieces. 23 garments."**

This uses only the existing stage calls: `highlight`, `showJoins`, the generic `join:<id>` anchors, `setModuleFace` and `snapshot`.

---

## 5. Demo route (90 seconds)

1. **0–15 s, Home.** The hero loop above plays, then rests on the matrix. Click the cell "Tee midi dress". It opens Create with that look via `?sample=capsule&look=tee-midi-dress`.
2. **15–40 s, Creator, by hand.** The rack shows the other 5 pieces under *Can attach*.
   - Remove the Midi panel. It is now a mini dress, and the panel goes back to the rack.
   - Attach the Knee panel. It is now a knee dress.
   - Reverse the crew top. It is all Ink, and the status line reads "Same piece, second face".
   - Tap *Show joins*. The zip lines at the shoulders, waist and hem light up.
3. **40–80 s, Ask (the agentic showpiece).** The visitor types: *"Dinner tonight, a flight tomorrow. Make both from my eight pieces."*
   - The assistant calls `website_get_studio_state`. It reads the 8 pieces and plans out loud, one line per look.
   - **Dinner:**
     - `change_outfit swap` the crew top for the Square tank.
     - `reverse` the tank to Oxblood.
     - `swap` the Mini for the Shorts, so the Knee panel goes back to the rack.
     - `attach` the Trouser legs.
     - `save` it as "Dinner": an Oxblood sleeveless jumpsuit with Ink legs.
     - That is 5 steps; the figure animates each one.
   - **Flight:**
     - `swap` the tank for the Crew top. It is still Ink; reverse it to Bone.
     - `attach` the Long sleeves.
     - `reverse` the Shorts and the Trouser legs to Camel.
     - `save` it as "Flight": a Bone long-sleeve top over Camel trousers, worn unsnapped as separates.
     - That is 6 steps, so each turn stays under the 12-step `max_steps`.
   - The visitor pushes back: *"Put the long sleeves on the tank instead."* The assistant gets a refusal (`missing-join`) and says in plain words: "The tank has no sleeve zip. The crew top takes these sleeves. Swap it in?"
4. **80–90 s, Your looks.** "Dinner" and "Flight" reopen from saved looks. An end card shows the matrix with the cells this visit used lit up.

Everything above runs on the existing `page.assemble` verbs (attach, remove, swap, reverse, save, open) and the no-key walkthrough engine. There is no "wear outfit X" verb, so the assistant chains its calls. That is a feature here: the viewer watches each step.

---

## 6. What the build takes

**Easy (data and constants):**
- `studio/js/capsule.js` follows the shape of `hero.js`. It holds:
  - `CAPSULE_PIECES`: the 8 cuts above, with faces and finishes.
  - `CAPSULE_SHELF`
  - `CAPSULE_LOOKS`: the 23 matrix cells, each a list of piece ids and faces.
  - `SAMPLE_BRIEF`, `LOOK_LINE` and `NOTES`.
- `loadSample('capsule')`.
- New walkthrough intents in `samples/capsule-walkthrough.json`.
- A medium mannequin tone, set in `preview3d.js` `MANNEQUIN_COLOR` and `lookbook-plan.js` `FORM_TONES`.
- Auto bands or made to measure by default.

**Medium:**
- The home matrix component, with the 23 cells, thumbnails and deep links. Re-render the stills with `render-stills.cjs` from `CAPSULE_LOOKS`.
- Wiring the Bone and Camel colours.
- New capsule example prompts in the hocon, within the 4,940-character cap.
- Optionally, show the waist lap as a visible "snap" step. Today a bodice and base just fill the top and lower slots. A highlight on the waistband with a NOTES line is cheap. A true `waist-lap` assembly join touches `standard.js` in four copies, so it is hard. Skip it.

**Not needed:** new joins, new drafters, the wrap or wrap zip, or the Blender drape pipeline. All the Lode pieces can be retired per `scout-lode-deps.md`.

---

## 7. Why it suits the founder

- It is literally her first collection, DoFF, made legible: a reversible bodice with detachable sleeves, and reversible shorts with detachable legs (from her brand notes).
- It answers her 4 Dec ask for "a very neat capsule wardrobe ... a few of these puzzle pieces and you can assemble several different types of garments with them".
- It is fitted throughout: a fitted bodice, a pencil skirt, straight legs. Nothing is baggy, boxy, folk or chrome.
- The palette is three quiet neutrals in wool crepe and cotton. Its one accent, oxblood satin, is hidden inside the tank. It reads as cool and expensive the way a well-cut uniform does.
- She can judge it in one look: the matrix is the whole pitch.

---

## 8. Risks

1. **The shorts are very short.** Their leg openings sit 6 cm below the crotch, and there is no shorts-length option; changing that is a hard drafter change. Mitigations:
   - Lead the visuals with the jumpsuits and trousers, and show the shorts mostly as a base.
   - If she objects, add the optional Knee legs piece (tailored knee shorts).
2. **The lower body reads full in band B.** The skirt base is 114 cm against a 93 cm hip, and the leg join 75 cm against a ~56 cm thigh. In band B the bodice also stays loose at the 65 cm waist even when fully laced. Default to auto bands (104 / 69) or made to measure. Without that, the fitted look turns boxy.
3. **The mini has a fixed 30 cm base and a join line.** Luxe display already hides zips and bands. Re-render the stills: the old ones show a break at the skirt join. Use a pencil taper so the knee panel doesn't flare out from the base.
4. **A dress reads as a dress only when its colours match.** The waist lap is not a visible assembly step. Keep the tonal pairings for the "dress" pictures, and say "snapped at the waist" in the status line.
5. **There is no jersey or poplin.** The crew top renders as a crisp woven shell, which is fine but not a T-shirt drape. A jersey finish is a medium change, if wanted later.
6. **Open hems and slits show side 2.** The Ink lining inside the Bone sleeves shows at the cuffs and the back slit shows Camel. Read that as a deliberate reversible tell, and use clean edges.
7. **Caramel today is pale sand,** too close to Bone. The Camel upgrade is strongly advised before the founder sees proofs.
8. **Test and budget locks.**
   - `FACE_COLOURS` = 11, "opens on ORBIT", and the Lode-fixture tests must be rewritten.
   - Delete `drape-hash` before the mannequin changes.
   - The agent instructions are at 4,931 of 4,940 characters, so the capsule examples must replace the Lode ones, not add to them.
9. **Approval first.** Render the 4 hero cells first, on the medium-toned figure, and show them to the founder before rolling the capsule out to the partner sites and the shop. The 4 cells are the Tee midi dress (Bone over Ink), the all-Ink long-sleeve knee dress, the Oxblood sleeveless jumpsuit and the Bone tee over Camel trousers.
