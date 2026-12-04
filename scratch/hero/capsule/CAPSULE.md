# SZUGAR Nine: the capsule that replaces Lode

Status: synthesis for founder approval (4 Dec 2026). Nothing here is built yet. Proofs come first (§6); nothing rolls out to Home, the partner sites or the Remnant Room until she signs off.

Sources: concept-combinatorics.md (Eight), concept-wardrobe.md (Core), concept-buildable.md (Everyday ten), the three judge verdicts, scout-capabilities.md and scout-lode-deps.md. The judges split 1-1-1 (Core, Everyday ten, Eight). This takes the shared ground of all three verdicts: **Eight's spine** (fewest pieces, tops-by-lowers matrix, one assistant turn per look), **Core's wardrobe and taste** (waistcoat, knee legs/bermudas, black-ivory-camel warmth, crepe throughout), and **Everyday ten's build safety** (existing colour ids, `?sample=capsule` first, live garment name). Every mustFix from the three verdicts is closed; §7 lists where.

Facts checked in code for this synthesis (main tree, read only):
- `max_steps` counts **model calls**, not tool calls (`runtime/runner.js` l.573; the langchain loop runs one model call per step, and each step can carry several tool calls). The step counts below still count one tool call per step, so they are safe even if the model never batches.
- `swapPiece` (`app.js` l.2273-2290) swaps one piece and leaves extensions in place. Swapping a base that has extensions zipped on is not a clean move, so the scripts **remove** a base (which takes its extensions to the shelf) and then attach the new one. They never swap a sleeved top or a lengthened skirt base.
- `caramel` #E4BF8E is pinned in one test only: `studio/tests/presets.test.mjs` l.62. The Remnant Room's "caramel cotton" is its own catalogue entry and does not read Studio's `FACE_COLOURS`. Changing the hex in place costs one test line and leaves the id, the enum and the colour count unchanged.
- Lightness (CIE L*): camel #A47B52 = 55, pale stone #8E8882 = 57, pale clay #A68A72 = 59, pearl = 90, black = 8, oxblood = 18. The pale stone and pale clay are the same value as camel, so a camel piece would melt into the figure. **Decision (proof round 2): the mannequin is a warm mid clay, #7E6A5E (L* 46).** It is medium-toned, sits clearly apart from all four garment colours, and stays warm. The deeper grey stone #76706A (L* 48) proposed earlier read grey, cold and lifeless next to camel in the tone check, so it is dropped. `MANNEQUIN_COLOR`, `FORM_TONES.plaster` and `FIGURE_SURFACES.standard.color` are all #7E6A5E.
- The waist lap renders over any lower piece (`garment-mesh.js` l.3225-3246, `hasLower = !!ctx.lowerWaist`), so tops over the shorts base should render. Proof P5 checks this before the one-pieces are counted.

---

## 1. The capsule

**Name:** Nine (in copy: "SZUGAR Nine", or "the Nine").

**One-line idea:** Nine reversible everyday pieces that zip and snap into 27 different garments: tops, skirts, shorts, bermudas, trousers, dresses, playsuits and jumpsuits. Every piece turns inside out to a second colour.

**Headline:** "9 pieces. 27 garments." Each of the 27 is a different **set of pieces**. Colourways are a secondary note ("each in two colours") and are never counted as garments. If proof P5 shows the waist lap over the shorts failing, the nine one-pieces drop out and the headline becomes "9 pieces. 18 garments."

**Sleeve collection (founder's request, 4 Dec; §1.3).** Three more pairs of sleeves zip onto the crew top's cap, beside the Long sleeves: elbow, three-quarter bell and wrist bishop. The Nine stays the hero. The sleeves are its first add-on: **"Add the sleeve collection: 3 more pieces, 21 more garments, 48 in all."** Every sleeve adds exactly 7 garments (the top alone, 3 dresses, 3 one-pieces). Headline options are in §1.3.

### 1.1 Palette

Three rich neutrals and one accent. There are no metallics, no prints and no chrome. Every piece is fine wool crepe on both faces, so a top and lower in the same colour read as one garment. The one exception is the waistcoat's oxblood face; see the note under the table.

| Name on site | Id in `FACE_COLOURS` | Hex | L* | Role |
|---|---|---|---|---|
| Ink | `black` (existing) | #16181C | 8 | the dark face of every system |
| Pearl | `pearl` (existing) | #E6E3DE | 90 | the light face of the tops |
| Camel | `caramel` (id kept; hex and name changed **in place**) | #A47B52 (was #E4BF8E; #B08657 rendered orange-mustard on the stage) | 55 | the warm face of the lowers and the waistcoat |
| Oxblood | `oxblood` (existing) | #581213 | 18 | **the one accent**, only on the reverse of the waistcoat |

- No id is added, retired or repurposed. Ember, ice and lilac stay as they are, so `FACE_COLOURS` = 11, `COLOUR_IDS` and the agent budget do not change. The only test edit is `presets.test.mjs` l.62 (`caramel: ['#A47B52','brown']`). Also set `light: false` on caramel in `config.js` l.61 so text drawn on it flips to light.
- Optional at proof: warm Pearl toward ivory #EEE7DB with another in-place hex change. Proof sheet P1 shows both swatches.
- Every pair of faces is a clear light/dark flip (Pearl 90 / Ink 8; Ink 8 / Camel 59; Camel 59 / Oxblood 18). Every reverse therefore shows on screen, and nothing is graphite against black.
- All pieces: `print:'plain'`, `edges:'clean'`, `drape:'medium'`, `reversible:true`.
- Demos and proofs run in **Finished** material mode. In Matte mode a reverse shows no change.
- **Stage albedo (proof round 2).** The swatch hexes stay as above. The stage draws four of them with a calibrated albedo so the rendered cloth reads as its swatch under the studio light (`preview3d.js` `STAGE_ALBEDO`): Ink #16181C → #36373C (folds and seams read, not a flat black), Oxblood #581213 → #602F34 (renders as burgundy-brown, about #511618 on screen, not cherry), Camel #A47B52 → #AE8B6A (a browner camel, not mustard), Pearl #E6E3DE → #F1F4F6 (a cooler pearl, not cream).
- **The proof cut (proof round 2).** The proof-only geometry (flush cap shoulder, smooth cut-in armhole, fitted trouser seat and bridged crotch, ankle hem at the ankle bone, the waistcoat's CF zip line, the 36 cm mini join) and the stage albedo are drawn only while the capsule sample is loaded (`garment-mesh.js setProofCut`, set by `app.js loadSample`). Every other garment draws exactly as before, and the studio tests pass unchanged.
- **Proof renders are self-lined** (`renderShot` option `selfLined`): the inside of a piece is drawn in the face that is out, so the reverse never shows as a sliver at a hem, cuff or armhole. It shows only when the piece is turned.

**Matching faces.** Each top can match each lower on one face:
- Crew top (with or without sleeves) and any lower: Ink.
- Waistcoat and any lower: Camel.

That is why all 18 top-plus-lower cells can be shown as true one-pieces.

### 1.2 The nine pieces

All pieces use the six existing kinds, and every cut field is status D. No new join, drafter, kind or verb is needed. In the cut JSON, **never** pass `sleeve.shape` with a non-custom profile, because the normaliser silently discards it. **Never** pass a `leg.shape` above the straight values (0.8/0.75), because design-spec honours it and the leg goes baggy. Set `profile:'straight'` and the leg `silhouette` explicitly every time, because the defaults are bishop and wide.

Stable uids, for the shelf, the walkthrough and saved looks: `n-tee, n-waistcoat, n-sleeves, n-mini, n-knee, n-midi, n-shorts, n-bermuda, n-trouser`. The sleeve collection (§1.3) adds `n-elbow, n-bell, n-bishop` (and `n-puff` only if the founder approves it at P7).

| # | uid | Name | Description | Fabric (side 1 / side 2) | Colour (side1 / side2) | Joins | Kind + exact cut |
|---|---|---|---|---|---|---|---|
| P1 | n-tee | **Crew top** | Fitted, waist-length crew-neck top with a hidden back zip. The 10 cm cap (shoulder style `cap`: a `set` shoulder with no sleeve renders as a bare armhole) is its short sleeve, laid flush with the shoulder line (no lift), so alone it reads as a neat tee. The cap carries the sleeve zip, and the hem laps any waistband. | wool crepe / wool crepe (`finish:'crepe'` both) | Pearl / Ink | Gives the sleeve join (no. 3 zip, 10 cm below the shoulder point). Waist lap: 4 hidden snaps over the skirt or shorts waistband. | `bodice` `{body:{length:'waist',fit:'fitted',closure:'back-zip',waistLap:true}, neck:{style:'crew'}, shoulder:{style:'cap'}, hem:{shape:'level'}}` |
| P2 | n-waistcoat | **Waistcoat** | Fitted, sleeveless, waist-length waistcoat with a 14 cm V (it stops above the bust line, so it reads as an everyday waistcoat, not an evening top) and a fine centre-front zip line. It is the expensive everyday piece. It has no sleeve join, by design, and the demo uses that for its honest refusal. | wool crepe / satin (`crepe` / `satin`; satin vs crepe decided at proof P4) | Camel / **Oxblood** | Waist lap only | `bodice` `{body:{length:'waist',fit:'fitted',closure:'cf-zip',waistLap:true}, neck:{style:'v',depthCm:14,widthCm:7}, shoulder:{style:'none'}, hem:{shape:'level'}}`. Proof alternative (P4b): square tank `neck:{style:'square',depthCm:8,widthCm:9}, closure:'back-zip'`; the founder picks one. |
| P3 | n-sleeves | **Long sleeves** | One pair of plain, straight, wrist-length sleeves. They zip onto the crew top's cap. | crepe / crepe | Pearl / Ink | Takes the sleeve join (crew top only) | `sleeve` `{sleeve:{length:'wrist',profile:'straight',cuff:{type:'none'}}}` (no shape override) |
| P4 | n-mini | **Mini** | The skirt base: a clean mini from the waist to 36 cm below it (mid-thigh; **proposed** Fit Standard change from 30 cm, see P1), with a waistband. Alone it is a mini skirt; both skirt lengths zip onto its hem. | crepe / crepe | Ink / Camel | Gives the skirt-length join (no. 5, auto band A 104 cm). Receives the waist lap. | `skirt-base` `{pleats:{style:'none'}}` (no slits, no wrapZip, no hemLip) |
| P5 | n-knee | **Knee length** | Zips onto the mini's hem and tapers in to a knee pencil skirt, with a 15 cm back slit. | crepe / crepe | Ink / Camel | Takes the skirt-length join | `skirt-length` `{skirt:{length:'knee',silhouette:'pencil',taper:0.85}, slits:[{at:'cb',heightCm:15}]}` |
| P6 | n-midi | **Midi length** | Zips onto the mini's hem to make a straight column midi, with a short 16 cm back slit (centre back, kept short so the other face barely flashes). | crepe / crepe | Ink / Camel | Takes the skirt-length join | `skirt-length` `{skirt:{length:'midi',silhouette:'straight'}, slits:[{at:'cb',heightCm:16}]}` |
| P7 | n-shorts | **Shorts** | The trouser base: tailored short shorts with a waistband. Both pairs of legs zip on at the leg openings, 6 cm below the crotch. Never the lead image on its own. | crepe / crepe | Ink / Camel | Gives the trouser-leg join (no. 5, auto band A 69 cm). Receives the waist lap. | `shorts-base` (no cut fields) |
| P8 | n-bermuda | **Knee legs** | Straight, pressed knee-length legs. On the shorts they make tailored bermudas, which turns the very short base into an everyday system. | crepe / crepe | Ink / Camel | Takes the trouser-leg join | `trouser-leg` `{leg:{length:'knee',silhouette:'straight',crease:true}}` (no shape override) |
| P9 | n-trouser | **Ankle legs** | Slim, pressed ankle-length legs (column, tapered to a 0.5 × join hem, about 34.5 cm). On the shorts they make tailored trousers. The hem falls to the ankle bone. | crepe / crepe | Ink / Camel | Takes the trouser-leg join | `trouser-leg` `{leg:{length:'ankle',silhouette:'column',shape:{knee:0.64,hem:0.5},crease:true}}` |

Systems at a glance: **tops** (P1 and P3 in Pearl/Ink, P2 in Camel/Oxblood); **skirt** (P4-P6 in Ink/Camel); **trousers** (P7-P9 in Ink/Camel). With the sleeve collection: **sleeves** (P3 plus S1-S3 in §1.3, all Pearl/Ink, all zip onto P1's cap; one pair at a time).

**Fit (mustFix: never boxy).** The capsule sample opens in made to measure on the display figure (`SAMPLE_FIGURE`; the same mode `set_fit` sets), so every join and the bodice waist follow the body.
- If made to measure cannot be the default, use **auto bands** (lower band A: skirt 104 / leg 69). **Never force band B.** In band B the skirt is 114 cm against a 93 cm hip and the bodice waist stays loose even fully laced.
- Proof P1 must show no "waist loose" warning on either top.
- Luxe display hides the zips, bands and lacing (`garment-mesh.js buildOutfit ctx.luxe`). Proof P2 checks the skirt seam (36 cm below the waist, proposed) for a silhouette break.

### 1.3 Sleeve collection

The founder asked (4 Dec): "can you also make the detachable sleeves in different styles and lengths to add to the collection?" This is the DoFF idea from her first collection (a bodice with detachable sleeves), done as a set. **Four pairs of sleeves share one zip**, the no. 3 sleeve join on the crew top's 10 cm cap. You wear one pair at a time and swap them in seconds. Each pair is reversible Pearl/Ink like the crew top, so each one matches the top on both faces.

**What the drafter offers, and what was kept.** `sleeve.js` / `design-spec.js` (proof worktree, commit bcf2fef): lengths elbow, three-quarter, wrist and hand (thumb loop); profiles straight, bell, bishop, puff, lantern, gauntlet, trumpet, sculpted and custom; cuff none or band (flare is concept, C); sides both, left or right. All of these are status D. Every candidate was rendered on the round-3 proof stage (warm clay figure, luxe, Finished, made to measure, self-lined), on the Pearl crew top over the Ink mini, from the front and the three-quarter view. The probe sheet is `scratch/hero/capsule/method/sleeve-probe.jpg`, made from a scratch copy, so the worktree is untouched. What it showed:
- **Clean:** straight at elbow, three-quarter and wrist.
- **Too much at the drafter defaults:** bell (hem 1.6 × the join; at three-quarter length it ends in a flipped-out flounce rim), bishop (a balloon), puff (a balloon at the elbow), and trumpet and sculpted (a flounce at the hand). These are costume volumes. Lantern and gauntlet are in the same family, so they are not in the collection.
- **Refined when softened:** the same bell and bishop as `profile:'custom'` with smaller rings (cuts below). `pieceStatus` returns `drafted`, all D, with no clamps. The custom shape is the **only** legal way to pass `sleeve.shape` (§1.2 rule), and `deriveOptions` still maps them to the standard options bell and bishop (nearest profile).
- **Not in the collection:** the hand length (the thumb loop reads sporty, not expensive) and one sleeve (`sides:'left'|'right'` reads as costume on an everyday top).

**The pieces.** All are fine wool crepe on both faces, `drape:'medium'`, `edges:'clean'`, `reversible:true`, and take the sleeve join (crew top only).

| # | uid | Name (shelf) | Description | Colour (side 1 / side 2) | Kind + exact cut | Garment word |
|---|---|---|---|---|---|---|
| P3 | n-sleeves | **Long sleeves** (in the Nine) | Plain straight wrist sleeves | Pearl / Ink | `sleeve` `{sleeve:{length:'wrist',profile:'straight',cuff:{type:'none'}}}` (as §1.2; a 10 cm snap wrist split is added, because the hem is 22.9 cm round) | Long-sleeve |
| S1 | n-elbow | **Elbow sleeves** | Straight sleeves ending 1 cm below the elbow. The everyday tee-to-blouse move. | Pearl / Ink | `sleeve` `{sleeve:{length:'elbow',profile:'straight',cuff:{type:'none'}}}` | Elbow-sleeve |
| S2 | n-bell | **Bell sleeves** | Three-quarter length (halfway from the elbow to the wrist), close to the elbow, then a soft bell. A gentle flare, not a flounce. | Pearl / Ink | `sleeve` `{sleeve:{length:'three-quarter',profile:'custom',shape:{elbow:0.8,wrist:0.95,hem:1.2},folds:'flared',cuff:{type:'none'}}}` | Bell-sleeve |
| S3 | n-bishop | **Bishop sleeves** | Wrist length, softly full below the elbow and gathered into a 6 cm band cuff. The polished-blouse sleeve. | Pearl / Ink | `sleeve` `{sleeve:{length:'wrist',profile:'custom',shape:{elbow:0.88,wrist:1.05,hem:0.62},folds:'gathered',cuff:{type:'band',lenCm:6}}}` (wrist split added) | Bishop-sleeve |
| (S4) | n-puff | **Soft puff sleeves**: optional, only if the founder approves at P7 | Elbow length, a small gathered fullness, and a 4 cm elbow band | Pearl / Ink | `sleeve` `{sleeve:{length:'elbow',profile:'custom',shape:{elbow:1.0,wrist:0.75,hem:0.72},folds:'gathered',cuff:{type:'band',lenCm:4}}}` | Puff-sleeve |

- **Why all Pearl/Ink.** Each sleeve has the crew top's two faces, so every sleeved top matches itself on either face, and every dress or one-piece can be shown on Ink (§1.1 Matching faces). That keeps the count honest (below). It also keeps the palette at three neutrals: no camel or oxblood sleeves on a pearl top. Other colourways are a partner matter (§4.3) and are never counted.
- **Known render notes.** In the live studio, which is not self-lined, the inside of a bell shows the other face at the flare, just as a real reversible bell would. P7 shows both versions so the founder can judge it. The custom profile's look-card word is "sculpted sleeve" (`design-spec.js` `words.custom`), so capsule copy always uses the piece's **garment word** above. That word is a data field in `capsule.js`, not an enum.

**Which tops take them.**
- **Crew top: all four.** This is the only top in the Nine with the sleeve join.
- **Waistcoat: no.** It could carry armlets (`shoulder.armlets:true`, a 5 cm band round the upper arm that carries the zip), but the probe (bottom right of the sheet) shows bare bands, cap tabs at the shoulder and a visible zip line on the arm. That breaks the waistcoat's clean V and looks like hardware, not an expensive everyday piece. It would also cost the demo's honest refusal (§3.2 Turn B). The waistcoat stays sleeveless and refuses every sleeve with `missing-join`. The square tank is the same.
- **Partner tops** cut with a cap shoulder (Pipacs's boat-neck tee, §4.3) take the whole collection. That is the open standard at work.

**Count and headline (counting rule unchanged: different sets of pieces only).**
- Top states: crew top alone, crew top + each of the 4 sleeves, waistcoat = **6** (7 with S4).
- Garments = 6 tops alone + 6 lowers alone + 6 × 6 top-plus-lower sets = **48** (12 pieces). With S4: 13 pieces, 55 garments.
- Each sleeve adds 7 rows: the sleeved top, 3 dresses (mini, pencil, midi) and 3 one-pieces (playsuit, bermuda playsuit, jumpsuit). All are distinct piece sets, and all can be shown tonal on Ink.
- Not counted: two sleeve pairs at once (one sleeve module per bodice: the attach is refused as `occupied`), any sleeve on the waistcoat (`missing-join`), and colourways or reversals.
- P5 fallback (no one-pieces): 6 + 6 + 6 × 3 = **30** with the collection (18 for the Nine alone).
- Headline options:
  1. **Recommended:** keep **"9 pieces. 27 garments."** as the hero, with the add-on line "Add the sleeve collection: 3 more pieces, 21 more garments, 48 in all." The brand name stays the Nine, and the add-on shows the system growing.
  2. "12 pieces. 48 garments." It is a bigger number but loses "Nine". Use it only if the founder prefers the number to the name.
  3. Supporting beat (How it works, collection page): **"Every sleeve adds 7 garments."**

**How the sleeves appear.**
- **Studio shelf (Create).** Under "Can attach", the sleeves sit in their own **Sleeves** row: a flat icon per pair and a chip such as "Elbow · straight", "Three-quarter · bell", "Wrist · cuffed". When the crew top has no sleeves, each pair shows **Attach**. When one pair is worn, the others show **Swap** (`change_outfit swap`, same kind, so an extension swap is clean: nothing zips onto a sleeve). When the waistcoat is worn, the row is folded under "Needs the crew top" and offers no button, as Long sleeves is today. The counter becomes "N of 12 pieces worn · M of 48 found" once the collection is on the shelf. The live label uses the garment word: "Bell-sleeve top + midi skirt", or "Bishop-sleeve pencil dress" when every face is Ink.
- **Home.** The hero loop stays seven frames on the Nine. Under the grid, a "+ Sleeve collection" switch adds three top rows: the grid grows from 4 × 7 to **7 × 7** (the corner and 48 garments), and the counter ticks 27 → 48. A small strip shows the four sleeves flat with "One zip. Four sleeves."
- **Collection.** A new page `studio/collection/sleeves/` shows the four pairs on the Pearl crew top (front and three-quarter), then the 7 garments each one makes. The look pages' "Also makes" lists the sleeve variants of their sets. One optional preset, `bell-top` ("Bell-sleeve top + midi skirt": crew top and bell sleeves Pearl, mini and midi Ink), is added only if the `DESIGNED_PRESETS` budget keeps the first-call margin at 300 or more after C2C re-measures it. Otherwise the sleeves live on the collection page only.
- **Assistant.**
  - "Swap to bell sleeves" (or elbow, bishop, long, cuffed) is a 2-call turn: `website_get_studio_state`, then `change_outfit {do:'swap', piece:<worn sleeve>, with:'n-bell'}`, or `attach` if no sleeve is worn.
  - With the waistcoat on, the same words get the `missing-join` refusal and the offer to swap in the crew top.
  - The assistant learns the sleeve names from the shelf in `get_studio_state`. So **the hocon instructions do not change** (4,931 of 4,940), and there is no new verb or enum.
  - The no-key walkthrough gets one intent, `sleeve-style` (§3.3). The 90-second route is unchanged; Turn D (§3.2) is optional.
- **Partner sites.** **Pipacs stocks the sleeve collection**: the same four pairs, tagged "Fits the Nine: zips onto your crew top's cap". It adds its own colourways (Camel/Ink elbow sleeves, Camel/Ink bell sleeves), which are partner colourways and are never counted. Its cap-shoulder boat-neck tee takes all of them. This shows that a sleeve from one shop fits a top from another.
- **Remnant Room.** The Pearl and Ink crepe cards add "cuts one pair of sleeves" lines. A remnant length is measured from the drafted pattern at C3C, not guessed here.

---

## 2. The outfit matrix: 27 garments

Columns are pieces. Each row is a unique set of pieces.

**Naming rule** (one function, `copy.js lookName`, used by the page label, the counter, saved looks and the assistant):
- A top worn with a lower is called a dress, playsuit or jumpsuit **only when every worn piece shows the same face colour**. The waist lap is not a visible step, so matching colour is what makes the snap read as one garment.
- Otherwise the label reads "Top + lower". This is the **same garment row** worn as separates and is not counted again.

| # | Garment (plain name) | Type | P1 Crew | P2 Waist-coat | P3 Sleeves | P4 Mini | P5 Knee | P6 Midi | P7 Shorts | P8 Knee legs | P9 Ankle legs | Matched face |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Tee | top | ● | | | | | | | | | Pearl or Ink |
| 2 | Long-sleeve top | top | ● | | ● | | | | | | | Pearl or Ink |
| 3 | Waistcoat | top | | ● | | | | | | | | Camel or Oxblood |
| 4 | Mini skirt | skirt | | | | ● | | | | | | Ink or Camel |
| 5 | Pencil skirt | skirt | | | | ● | ● | | | | | Ink or Camel |
| 6 | Midi skirt | skirt | | | | ● | | ● | | | | Ink or Camel |
| 7 | Shorts | shorts | | | | | | | ● | | | Ink or Camel |
| 8 | Bermudas | shorts | | | | | | | ● | ● | | Ink or Camel |
| 9 | Trousers | trousers | | | | | | | ● | | ● | Ink or Camel |
| 10 | Tee mini dress | dress | ● | | | ● | | | | | | Ink |
| 11 | Tee pencil dress | dress | ● | | | ● | ● | | | | | Ink |
| 12 | Tee midi dress | dress | ● | | | ● | | ● | | | | Ink |
| 13 | Long-sleeve mini dress | dress | ● | | ● | ● | | | | | | Ink |
| 14 | Long-sleeve pencil dress | dress | ● | | ● | ● | ● | | | | | Ink (the little black dress) |
| 15 | Long-sleeve midi dress | dress | ● | | ● | ● | | ● | | | | Ink |
| 16 | Waistcoat mini dress | dress | | ● | | ● | | | | | | Camel |
| 17 | Waistcoat pencil dress | dress | | ● | | ● | ● | | | | | Camel |
| 18 | Waistcoat midi dress | dress | | ● | | ● | | ● | | | | Camel |
| 19 | Playsuit | one-piece | ● | | | | | | ● | | | Ink |
| 20 | Bermuda playsuit | one-piece | ● | | | | | | ● | ● | | Ink |
| 21 | Short-sleeve jumpsuit | one-piece | ● | | | | | | ● | | ● | Ink |
| 22 | Long-sleeve playsuit | one-piece | ● | | ● | | | | ● | | | Ink |
| 23 | Long-sleeve bermuda playsuit | one-piece | ● | | ● | | | | ● | ● | | Ink |
| 24 | Long-sleeve jumpsuit | one-piece | ● | | ● | | | | ● | | ● | Ink |
| 25 | Sleeveless playsuit | one-piece | | ● | | | | | ● | | | Camel |
| 26 | Sleeveless bermuda playsuit | one-piece | | ● | | | | | ● | ● | | Camel |
| 27 | Sleeveless jumpsuit | one-piece | | ● | | | | | ● | | ● | Camel |

Count check: 3 tops + 6 lowers + 3×3 dresses + 3×3 one-pieces = 27, and every row has a distinct set of pieces. Not possible, so not in the matrix: sleeves on the waistcoat (no sleeve join, which is the demo's refusal), both skirt lengths at once, and both pairs of legs at once.

**With the sleeve collection (§1.3): 48.** Rows 28-48 repeat rows 2, 13-15 and 22-24 with S1, S2 or S3 in place of P3. Each sleeve gives 7 rows, and the matched face is Pearl or Ink for the top alone, otherwise Ink:

| Rows | Sleeve | Top alone | Dresses (mini / pencil / midi) | One-pieces (playsuit / bermuda playsuit / jumpsuit) |
|---|---|---|---|---|
| 28-34 | S1 Elbow sleeves | Elbow-sleeve top | Elbow-sleeve mini / pencil / midi dress | Elbow-sleeve playsuit / bermuda playsuit / jumpsuit |
| 35-41 | S2 Bell sleeves | Bell-sleeve top | Bell-sleeve mini / pencil / midi dress | Bell-sleeve playsuit / bermuda playsuit / jumpsuit |
| 42-48 | S3 Bishop sleeves | Bishop-sleeve top | Bishop-sleeve mini / pencil / midi dress | Bishop-sleeve playsuit / bermuda playsuit / jumpsuit |
| (49-55) | (S4 Soft puff, if approved) | Puff-sleeve top | Puff-sleeve mini / pencil / midi dress | Puff-sleeve playsuit / bermuda playsuit / jumpsuit |

Count check with the collection: 6 tops + 6 lowers + 6×3 dresses + 6×3 one-pieces = 48, all distinct piece sets. Two sleeve pairs at once are not possible (`occupied`), so they are not counted. In `capsule.js`, `NINE_GARMENTS` keeps the 27 rows, and `SLEEVE_GARMENTS` holds rows 28-48, so the Nine's headline count never depends on the add-on.

**Named outfits** (separates and colour stories used in the demo, collection and proofs; each one is a row above):
- **Tee + mini**: row 10's pieces as separates. Pearl tee over an Ink mini. The page opens on this.
- **Long-sleeve top + trousers** ("Flight"): row 24's pieces as separates. Pearl top over Ink trousers.
- **Waistcoat pencil dress** ("Dinner"): row 17, all Camel.
- **Long-sleeve midi dress**: row 15, all Ink.
- **Sleeveless jumpsuit**: row 27, all Camel.
- **Oxblood evening**: row 18's pieces as separates. Waistcoat reversed to Oxblood over an Ink midi skirt. This is the only place the accent appears.
- **Waistcoat + bermudas**: row 26's pieces as separates. Camel waistcoat over Ink bermudas.
- Sleeve collection: **Bell-sleeve top + midi skirt** (row 38's pieces as separates: Pearl top and bell sleeves over an Ink mini and midi); **Bishop-sleeve pencil dress** (row 44, all Ink); **Elbow-sleeve top + bermudas** (row 33's pieces as separates: Pearl over Ink).

---

## 3. Hero moment, 90-second demo and the no-key walkthrough

### 3.1 Hero moment (Home)

A single figure in the warm clay tone stands on the luxe stage. Beside it the nine pieces lie flat in a row under "9 pieces." Under the figure is the **garment grid** (4 rows × 7 columns):
- the corner cell reads "9 pieces";
- the header row is the six lowers alone;
- the header column is the three tops alone;
- the 18 inner cells are the dresses and one-pieces.

The loop plays seven frames, about 1.2 s each. Each frame shows the live garment name and lights its grid cell, and every dress or one-piece frame is tonal (mustFix: no "dress" label over contrasting colours):

| Frame | What happens | Label | Cell |
|---|---|---|---|
| 1 | Pearl crew top, Ink mini | Tee + mini | Tee, Mini skirt |
| 2 | Long sleeves zip on (shoulder join glows) | Long-sleeve top + mini | Long-sleeve top |
| 3 | Top and sleeves turn inside out to Ink | Long-sleeve mini dress | row 13 |
| 4 | Midi length zips on at the hem | Long-sleeve midi dress | row 15 |
| 5 | Skirt off, Ink trousers on | Long-sleeve jumpsuit | row 24 |
| 6 | Sleeves off; top swapped for the Camel waistcoat; trousers reversed to Camel | Sleeveless jumpsuit | row 27 |
| 7 | Trousers off; Camel mini and knee length on | Waistcoat pencil dress | row 17 |

It ends on "9 pieces. 27 garments." with the counter "4 of 9 pieces worn". The frames are pre-rendered stills (`scripts/render-hero-stills.cjs`, new shot list), so Home stays light, and live 3D appears only in Create. The very short shorts never appear alone in the loop.

### 3.2 The 90-second demo route

**0-12 s, Home.** The loop plays once.
- Hovering or tapping a grid cell shows its pieces as a chip row. There are no hover lines, because judges watching a video will not hover.
- Click **Build a look**, which opens `?sample=capsule`.

**12-40 s, Create, by hand.** The figure wears Tee + mini. The other seven pieces are under **Can attach**; Long sleeves on the waistcoat is not offered, because there is no waistcoat on the figure. The label above the figure reads "Tee + mini", and the counter "2 of 9 pieces worn · 2 garments found".
1. **Attach Long sleeves.** The shoulder join pulses (`highlight` + `join:sleeve` anchor). Label: "Long-sleeve top + mini".
2. **Attach Midi length.** Label: "Long-sleeve top + midi skirt".
3. **Reverse the crew top, then the sleeves**, to Ink. The status reads "Same piece, second face." Label: **"Long-sleeve midi dress"**, and the dress cell lights.
4. **Reverse the midi length** to Camel. The label drops back to "Long-sleeve top + midi skirt", and the status reads "A dress needs one colour." This is the honesty beat.
5. **Undo.** The dress returns. Tap **Show joins**.

**40-78 s, Ask.** This is the agentic showpiece, run as **one turn per look**. Each turn is at most 8 tool calls, which is safe under `max_steps` 12 even if the model runs one tool per model call. Each call appears in the relay trail as it happens.

*Turn A.* "Dinner tonight. Make me something sleeveless from my pieces."

| # | Call | Effect |
|---|---|---|
| 1 | `website_get_studio_state` | sees the Ink long-sleeve midi dress and the shelf |
| 2 | `change_outfit {do:'remove', piece:'n-sleeves'}` | sleeves go to the shelf; the waistcoat has no sleeve join |
| 3 | `change_outfit {do:'swap', piece:'n-tee', with:'n-waistcoat'}` | Camel waistcoat on |
| 4 | `change_outfit {do:'swap', piece:'n-midi', with:'n-knee'}` | an extension swap (same kind): knee length on |
| 5 | `change_outfit {do:'reverse', piece:'n-mini'}` | Camel |
| 6 | `change_outfit {do:'reverse', piece:'n-knee'}` | Camel |
| 7 | `change_outfit {do:'save', name:'Dinner'}` | |

The figure now wears the **Waistcoat pencil dress**, all Camel.

*Turn B, the refusal.* "Can it have the long sleeves?"
1. `get_studio_state`.
2. `change_outfit {do:'attach', piece:'n-sleeves'}` is refused with code `missing-join`.
3. The reply: "The waistcoat has no sleeve zip. The crew top does. Want me to swap it in?"

*Turn C.* "No, keep it. Now something easy for a flight tomorrow."

| # | Call | Effect |
|---|---|---|
| 1 | `website_get_studio_state` | |
| 2 | `change_outfit {do:'swap', piece:'n-waistcoat', with:'n-tee'}` | the crew top arrives on its default face, Pearl |
| 3 | `change_outfit {do:'attach', piece:'n-sleeves'}` | Pearl |
| 4 | `change_outfit {do:'remove', piece:'n-mini'}` | the knee length goes to the shelf with it |
| 5 | `change_outfit {do:'attach', piece:'n-shorts'}` | Ink |
| 6 | `change_outfit {do:'attach', piece:'n-trouser'}` | Ink |
| 7 | `change_outfit {do:'save', name:'Flight'}` | |

The figure now wears **Long-sleeve top + trousers** (Pearl over Ink, separates), so the label shows the naming rule a second time.

*Turn D (optional, sleeve collection; it fits only if a beat is trimmed, otherwise it goes in the long video).* "Swap to bell sleeves."
1. `website_get_studio_state`.
2. `change_outfit {do:'swap', piece:'n-sleeves', with:'n-bell'}`.
3. The reply: "Bell sleeves on, on the same zip. Bell-sleeve top + trousers."

That is 2 calls. Asked with the waistcoat on, the same sentence gets the `missing-join` refusal from Turn B.

**78-90 s, Your looks.**
1. **Open Dinner**: the camel dress returns exactly as saved.
2. **Open Flight**.
3. The end card shows the garment grid, with the cells this visit made lit: "You made 6 of 27."

Everything runs on the existing `page.assemble` verbs, the C1 stage calls (`highlight`, `showJoins`, `join:<id>` anchors, `setModuleFace`, `snapshot`) and the walkthrough engine. There is no new verb or enum.

### 3.3 No-key sample walkthrough

New file `studio/samples/capsule-walkthrough.json`, in the same format as `hero-walkthrough.json` (version 1, label "Prepared example"). Intents are matched in order against the lower-cased sentence. Pieces are referred to by the stable uids in §1.2.

```jsonc
{ "version": 1, "label": "Prepared example", "intents": [
  // kept from hero-walkthrough, reworded only
  { "id": "undo",  "kind": "styling", "match": ["^(please )?(undo|go back|take (that|it) back)\\b"] },
  { "id": "save",  "kind": "styling", "match": ["\\bsave\\b"], "calls": [{ "tool": "change_outfit", "args": { "do": "save", "name": "{name}" } }],
    "reply": "Saved as {saved}. Reopen it from Your looks, or say \"open {saved}\"." },
  { "id": "open",  "kind": "styling", "match": ["^(please )?(re)?open\\b"], "calls": [{ "tool": "change_outfit", "args": { "do": "open", "name": "{name}" } }],
    "reply": "Opened {opened}: its pieces, faces and what is zipped on, as saved." },
  // capsule intents (order matters: refusal before generic attach)
  { "id": "sleeves-on-waistcoat", "kind": "styling", "match": ["\\bsleeves?\\b.*\\b(waistcoat|it)\\b", "\\b(waistcoat)\\b.*\\bsleeves?\\b"],
    "calls": [{ "tool": "change_outfit", "args": { "do": "attach", "piece": "n-sleeves" } }],
    "reply": "{refusal} The crew top has the sleeve zip. Say \"swap in the crew top\" and I will." },
  // sleeve collection (§1.3): swap the worn pair for the named one, or attach it; refused on the waistcoat
  { "id": "sleeve-style", "kind": "styling", "match": ["\\b(elbow|bell|bishop|cuffed|long|puff)[- ]sleeves?\\b"],
    "calls": "{sleeveStyle}",  // handler: worn sleeve -> swap {piece: worn, with: named}; none worn -> attach named; no sleeve join -> attach (refused, missing-join)
    "reply": "{sleeveName} on, on the same zip at the crew top's cap. {label}. {refusals}" },
  { "id": "dinner", "kind": "styling", "match": ["\\b(dinner|evening|sleeveless)\\b"],
    "calls": [
      { "tool": "change_outfit", "args": { "do": "remove",  "piece": "n-sleeves" }, "if": "worn:n-sleeves" },
      { "tool": "change_outfit", "args": { "do": "swap",    "piece": "{top}", "with": "n-waistcoat" } },
      { "tool": "change_outfit", "args": { "do": "swap",    "piece": "{length}", "with": "n-knee" }, "if": "worn:skirt-length" },
      { "tool": "change_outfit", "args": { "do": "reverse", "piece": "n-mini" }, "if": "face:n-mini=side1" },
      { "tool": "change_outfit", "args": { "do": "reverse", "piece": "n-knee" }, "if": "face:n-knee=side1" },
      { "tool": "change_outfit", "args": { "do": "save",    "name": "Dinner" } } ],
    "reply": "Waistcoat pencil dress, all camel: the waistcoat snaps over the mini's waistband and the knee length zips on at its hem. Saved as Dinner." },
  { "id": "flight", "kind": "styling", "match": ["\\b(flight|travel|plane|airport)\\b"],
    "calls": [
      { "tool": "change_outfit", "args": { "do": "swap",   "piece": "n-waistcoat", "with": "n-tee" }, "if": "worn:n-waistcoat" },
      { "tool": "change_outfit", "args": { "do": "attach", "piece": "n-sleeves" } },
      { "tool": "change_outfit", "args": { "do": "remove", "piece": "n-mini" }, "if": "worn:n-mini" },
      { "tool": "change_outfit", "args": { "do": "attach", "piece": "n-shorts" } },
      { "tool": "change_outfit", "args": { "do": "attach", "piece": "n-trouser" } },
      { "tool": "change_outfit", "args": { "do": "save",   "name": "Flight" } } ],
    "reply": "Pearl long-sleeve top over ink trousers: sleeves zipped on, the legs zipped to the shorts. Saved as Flight." },
  { "id": "make-dress", "kind": "styling", "match": ["\\b(make it|turn it into) (a|one) (dress|jumpsuit|playsuit|piece)\\b", "\\bmatch\\b"],
    "calls": "{matchFaces}",  // handler: reverse each worn piece that is off the top's matching face (Ink for crew, Camel for waistcoat)
    "reply": "All one colour now, so the top and the {lower} read as one {garment}." },
  { "id": "all-colour", "kind": "styling", "match": ["\\ball (ink|black|camel|pearl)\\b"], "calls": "{reverseTo}",
    "reply": "{changed} turned to {colour}. {refusals}" },
  { "id": "swap-in-crew", "kind": "styling", "match": ["\\bswap (in )?the crew top\\b"],
    "calls": [{ "tool": "change_outfit", "args": { "do": "swap", "piece": "n-waistcoat", "with": "n-tee" } }],
    "reply": "Crew top on. Its cap carries the sleeve zip, so the long sleeves fit now." },
  { "id": "attach",  "kind": "styling", "match": ["\\b(add|zip on|attach|put on)\\b"],      "calls": "{attachNamed}" },
  { "id": "remove",  "kind": "styling", "match": ["\\b(remove|take off|unzip)\\b"],         "calls": "{removeNamed}" },
  { "id": "reverse", "kind": "styling", "match": ["\\b(reverse|inside out|other side|flip)\\b"], "calls": "{reverseNamed}" }
]}
```

- `if` guards and the `{matchFaces}`/`{reverseTo}`/`{attachNamed}` handlers are new, generic helpers in `sample-walkthrough.js`. They replace the Lode-only `wornWrap/wrapSide/shelfWrap/ensureWrap/gather` helpers.
- Piece names are resolved by `findPiece` (uid or name).
- Sleeve collection: the `sleeves-on-waistcoat` intent gets the guard `"if": "worn:n-waistcoat"` and attaches the **named** sleeve (`{sleeveNamed}`, default `n-sleeves`). Without the guard, "put the bell sleeves on it" with the crew top worn would be refused by mistake. `{sleeveStyle}` is one more generic handler beside `{attachNamed}`.
- If the guard syntax is too much for the engine, a fixed script for the demo's start state is acceptable. The judged route starts from a known state.
- Every reply is labelled "Prepared example".

---

## 4. Site-level changes

### 4.1 Studio Home (`studio/index.html`)

| Today (Lode / Chrome line) | Becomes |
|---|---|
| Lode preload (l.14); hero picture and alt (l.51-56) | Hero still loop (§3.1, 7 frames, AVIF/WebP plus a poster) with the garment grid beneath. Alt: "One figure: the same nine pieces become a tee and mini, a long-sleeve midi dress, a jumpsuit and a camel waistcoat dress." |
| H1 and actions (generic; id `?sample=hero`) | H1 "9 pieces. 27 garments." Sub: "Everyday pieces that zip and snap together. Each one turns inside out to a second colour." Buttons: **Build a look** (`?sample=capsule`; `?sample=1` stays an alias) · **See all 27** (opens the grid). |
| How-it-works strip (l.75-77) and #how frames (l.493-497) "Mini · Zip on the wrap · Same wrap, second face" | Four frames: **Zip on** (sleeves onto the tee's cap) · **Snap together** (top over the mini's waistband: a dress, when the colours match) · **Swap** (mini off, trousers on) · **Turn it inside out** (Ink to Camel). |
| `#see-clasp` / `#show-joins` (l.133) | Keep **Show joins**; delete See the clasp. |
| Featured card "Orbit … silver crop … gauntlets" (l.82-85) | Featured card: "Waistcoat pencil dress: waistcoat + mini + knee length, all camel." |

### 4.2 Collection (replaces ORBIT, COMET, PLEAT STATIC, MERIDIAN, HALF-MOON, FAULT LINE and the legacy cargo-set, column and wide-legs)

`config.js PRESETS` becomes six capsule looks, and the page opens on the first. The ids are kept short so the `DESIGNED_PRESETS → PRESET_IDS` enum stays near its current length (old ids ≈ 45 characters, new ≈ 47); re-measure the margin.

| id | Look | Pieces and faces |
|---|---|---|
| `tee-mini` | Tee + mini | crew top Pearl, mini Ink |
| `midi-dress` | Long-sleeve midi dress | crew top, sleeves, mini and midi, all Ink |
| `pencil-dress` | Waistcoat pencil dress | waistcoat, mini and knee, all Camel |
| `trousers` | Long-sleeve top + trousers | crew top and sleeves Pearl; shorts and ankle legs Ink |
| `jumpsuit` | Sleeveless jumpsuit | waistcoat, shorts and ankle legs, all Camel |
| `evening` | Oxblood evening | waistcoat Oxblood; mini and midi Ink |

- `studio/collection/` is rebuilt by `build-collection.mjs`: an index page with the 27-garment grid, then one page per look with "The pieces" (chips) and "Also makes" (the grid cells that share its pieces).
- `studio/media/looks/<id>/*` are re-rendered on the new figure. The 3 Dec stills are deleted.
- `STUDIO_FACES`, the `view.js` chips and the look card are updated with the same data.

### 4.3 Partner sites (Pipacs, Kavics) through `designers/_template` + `node designers/sync.mjs`

Both become **independent designers who cut extra pieces to the same Fit Standard**. Each piece carries a tag such as "Fits the Nine: zips onto your mini". This proves the open standard: pieces from other shops attach in SZUGAR Studio. All pieces are neutral, fitted and plain; they replace the "Liquid chrome/thorn", "Pearl holo" and "Mercury" prints, the gauntlet, parachute and bell shapes, and the signal, lilac and ice reverses.

- **Pipacs (tops):**
  - Square tank: Ink / Oxblood. If the founder chooses the waistcoat for the Nine, the tank lives here; it has no sleeve join, so it refuses sleeves.
  - **The sleeve collection** (§1.3): Long, Elbow, Bell and Bishop sleeves in Pearl / Ink, the same pieces as the Studio shelf, plus Pipacs colourways Camel / Ink elbow and bell sleeves (colourways, never counted). The elbow sleeves listed here before are now S1.
  - Funnel-neck long-sleeve top: Pearl / Ink, bodice `neck:{style:'funnel'}`.
  - Boat-neck tee: Ink / Camel, cut with `shoulder:{style:'cap'}`, so it carries the sleeve join and takes the whole sleeve collection.
- **Kavics (lowers):**
  - Maxi length: straight, Ink / Camel.
  - Pleated mini base: knife pleats, Ink / Camel.
  - Cropped column legs: Ink / Pearl.
  - Floor column legs: Camel / Ink.
- Data only. Cut JSON uses the same rules as §1.2: no shape overrides, straight or column legs, straight sleeves (the sleeve collection's two `custom` cuts in §1.3 are the only exception, copied exactly). `catalogue.json`, `brand/pieces` renders via `render-pieces.cjs`, and `shop.cases` are rewritten.
- The partner Fit Standard pages lose the wrap-zip row when the standard drops it (§5, C3B).

### 4.4 The Remnant Room (`fabric-shop/`)

It sells the fabrics to make or remake the Nine.
- **Wool crepe** in Ink, Camel and Pearl.
- **Oxblood duchess or satin**, a small remnant for the waistcoat reverse.
- **Pearl cotton poplin** and **Ink jersey**, which are what a partner piece or a knit version would use.
- Each remnant card says which of the nine pieces it cuts ("1.4 m: one crew top").
- Retire holo PU, chrome-foil satin and "Liquid chrome" in `js/catalog.js`, and the `chip-lame swatch--chrome` in `index.html`.
- The shop's own `caramel-cotton` (#e4bf8e) may stay as a cotton colour, or be renamed. It is independent of Studio's camel, and `fabric-shop/tests/shop.test.mjs` l.73 only pins it if it is kept.

### 4.5 Copy and assistant instructions

- **`copy.js`:**
  - `lookName` implements the naming rule (§2): top state + lower state, joined names only on matching faces.
  - It also builds the counter "N of 9 pieces worn · M of 27 found".
  - `REFUSE` strings lose the wrap and Lode wording. New strings: `missing-join` reads "The {top} has no sleeve zip. The crew top does."; `occupied` reads "The mini already has a length zipped on. Swap it instead."
  - Sleeve collection: `occupied` becomes generic ("The {base} already has {ext} zipped on. Swap it instead.", so it also covers "The crew top already has sleeves zipped on"). `lookName` takes the worn sleeve's garment word (Long-, Elbow-, Bell-, Bishop-sleeve). The counter reads "of 12 / of 48" once the collection is on the shelf.
  - Also update `SAMPLE.help` ("Try: make it a dress · dinner · something for a flight · put the sleeves on the waistcoat"), `joinWhere` (drop wrap-zip), and NOTES (from `capsule.js`).
- **`szugar_studio.hocon` (instructions now 4,931 of a 4,940 cap; the hard limit is under 5,000):**
  - Replace the example prompt "Design an asymmetric wrap maxi with one bare shoulder, from my reference photos." (83 characters) with "Make a dress for dinner from my nine pieces, then something to fly in." (70).
  - Replace any Lode or wrap wording one for one with shorter capsule wording.
  - Add no new verb or enum. Re-run the budget check (first-call margin ≥ 300, today 361) after the preset enum change.
- **`design-notes.js` puzzleware guide and `knowledge/26-puzzleware.md`:** rewrite around the Nine.
  - The three systems and their joins.
  - The naming rule (a dress only when the colours match).
  - Remove a base to take its extensions with it.
  - The waistcoat takes no sleeves.
  - Keep the styling-vs-design, side-conversion, one-face and photo-role rules.
  - The `PUZZLEWARE` regex drops lode, clasp, gather and deepen, and adds capsule, nine, dress-from, waistcoat, bermuda and jumpsuit.
- **Brand docs:** `docs/brand.md` (34 chrome or silver hits), README and PLAN are rewritten in C4 without the chrome emphasis. In `create.css`/`styles.css`, the selection ring `--silver` becomes an Ink ring, and the `--chrome` alias is removed.

---

## 5. Build plan (BUILD.md style)

The §0 invariants from BUILD.md still apply. Every package touches only the files it owns. At each wave close:
- the four `standard.js` copies, five `ux.js` copies and three `base.css` copies stay byte-identical (md5);
- `node designers/sync.mjs` runs after any template or standard edit;
- no `runtime/` edits;
- no founder images (`scratch/hero/ref-hashes.txt`);
- no credentials;
- the full test suite stays green.

**Wave overview**

| Wave | Packages (parallel inside a wave) | Gate |
|---|---|---|
| C0 | C0A Retire the drape lock | the suite is green without the drapes |
| C1 | C1A Capsule data + sample · C1B Stage tone, camel, fit defaults · then C1C Proof renders | **STOP: founder approval of the §6 proofs** |
| C2 | C2A Naming, assembly de-Lode · C2B Home, How it works, collection, presets · C2C Assistant, walkthrough, knowledge | demo route §3.2 runs end to end without a key |
| C3 | C3A Delete Lode · C3B Fit Standard drops wrap-zip (all four copies) + partner re-cut · C3C Remnant Room | suite green; md5 copies identical; no `lode|wrap-extension|clasp` grep hits outside history docs |
| C4 | C4A Garment and stage tuning (old 5A) · C4B UX fix-up and brand guide (old 5B + 4C) · C4C Evidence (old 6A) | evidence map signed |

**Sleeve collection (§1.3): no new wave and no new package.** It folds into C1A, C1C, C2A, C2B, C2C, C3B and C3C below (each marked "Sleeves:"). It adds no new kind, join, verb, enum or drafter, and makes no `standard.js` or hocon change. It goes through the same C1C stop: the founder approves P7 before any sleeve reaches Home, the collection or Pipacs.

Old BUILD waves: **4A** (prepared drape + Lode lookbook) is dropped and replaced by C1C/C2B. **4B** copy sweep is folded into C2A/C2C. **4C** brand guide goes to C4B. **5A, 5B and 6A** are retargeted as C4A-C4C.

### Ownership matrix

| File / area | C0A | C1A | C1B | C1C | C2A | C2B | C2C | C3A | C3B | C3C | C4 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `scripts/drape/*`, `studio/media/hero/drapes.json` + wrap and clasp GLBs, `docs/hero/drape/*`, `scripts/tests/drape-hash`, `drape-manifest` | **delete** | | | | | | | | | | |
| `studio/js/capsule.js` (new; with `SLEEVE_PIECES`, `SLEEVE_GARMENTS`) | | **own** | | | read | read | read | | | | A |
| `studio/collection/sleeves/` (new, sleeve collection page) | | | | | | **own** | | | | | C |
| `studio/js/app.js` (`loadSample('capsule')`, imports, wrap entries in `BASE_OF`/`SLOT_OF`, `canAttachHere` wrap filter, `piecesInLook` hero detail) | | own (sample route only) | | | **own** (de-Lode) | | | own (drop hero import) | | | |
| `studio/js/preview3d.js` l.19 `MANNEQUIN_COLOR` | | | **own** | | | | | own (`WRAP_STILL`, clasp material) | | | A |
| `studio/js/lookbook-plan.js` (`FORM_TONES.plaster`, capsule lookbook) | | | own (tone) | | | **own** (plan) | | | | | |
| `studio/js/display-figure.js` (`FIGURE_SURFACES.standard.color`) | | | **own** | | | | | | | | A (geometry, only if the founder asks) |
| `studio/js/config.js` (caramel hex/name/light; `PRESETS`; `STUDIO_FACES`) | | | own (caramel) | | | **own** (presets) | | | | | |
| `studio/scripts/render-stills.cjs`, `render-hero-stills.cjs` (shot lists) | | | | **own** | | own | | | | | C |
| `studio/js/copy.js` | | | | | **own** | | read | | | | B |
| `studio/js/assembly.js` (drop `wrapSide/zipSide`, side branch, wrap renderer rule, baseName "mini") | | | | | **own** | | | | | | |
| `studio/js/view.js`, `pieces-panel.js`, `design-dock.js` | | | | | **own** | | | | | | B |
| `studio/index.html`, `studio/collection/*`, `build-collection.mjs`, `studio/media/looks/*`, `studio/media/hero/stills/*` | | | | | | **own** | | | | | C |
| `studio/js/site-actions.js` (`DESIGNED_PRESETS`), `szugar_studio.hocon`, `design-notes.js`, `knowledge/26-puzzleware.md` | | | | | | | **own** | | | | |
| `studio/samples/capsule-walkthrough.json` (new), `sample-walkthrough.js`; `hero-walkthrough.json` (delete) | | skeleton | | | | | **own** | delete hero json | | | |
| `studio/js/hero.js`, `garments/wrap.js`, `skirt.js` (`lodeBase`, `WRAP_ZIP_DEFAULTS`, `wrapZipLine`; **keep** the l.969 gather fix), `garments/index.js` (wrap entries), `design-spec.js` (wrap vocabulary), `garment-mesh.js` (wrap/clasp builders), `chrome-prints.js` (retire prints, keep finishes) | | | | | | | | **own** | | | |
| `standard.js` ×4 (studio + 3 copies) | | | | | | | | | **own** (+ sync.mjs) | | |
| `designers/_template/*`, `designers/*/catalogue.json`, `brand/pieces` | | | | | | | | | **own** | | |
| `fabric-shop/js/catalog.js`, `fabric-shop/index.html`, `fabric-shop/tests/*` | | | | | | | | | | **own** | |
| `docs/brand.md`, README, PLAN, create.css/styles.css tokens | | | | | | | | | | | B |

### Packages

**C0A Retire the drape lock (first, alone).**
- Delete the 3A Blender pipeline and its outputs: `scripts/drape/*`, `drapes.json`, the four `wrap-*-shallow` GLBs, `clasp.5f57ab4a.glb`, `docs/hero/drape/*`, `docs/hero/refs/{branch-object,hip-drape-study}.png`, and the `drape-hash` and `drape-manifest` tests.
- Remove the drape loader's call sites in `preview3d.js` behind a guard that tolerates the missing `drapes.json`, so the Lode sample still opens until C3A.
- Reason: `drape-hash` fails on any change to the mannequin, bodice or base, so it must go before C1B touches the figure.
- The Blender pipeline is **not kept**. Fitted procedural pieces render cleanly in luxe display, and the capsule has no draped piece. Git history keeps it if a future draped piece ever needs it.
- Tests: delete those two; the rest stay green.

**C1A Capsule data and sample (behind `?sample=capsule`; ORBIT stays the default page).**
- New `studio/js/capsule.js`, modelled on hero.js's C4 shape:
  - `NINE_PIECES`: the nine definitions in §1.2, with uid, name, kind, cut, faces, drape and `reversible:true`.
  - `NINE_START`: crew top Pearl + mini Ink.
  - `NINE_SHELF`: the other seven.
  - `NINE_GARMENTS`: the 27 rows of §2, as piece-uid sets with their matching face.
  - `SAMPLE_BRIEF`: "A fitted pearl crew top that zips into long sleeves, and an ink mini that zips down to a midi."
  - `LOOK_LINE` and `NOTES`.
- `BRIEF_PLACEHOLDER` and `SAMPLE_FIGURE` move here from hero.js; hero.js re-exports them until C3A.
- `app.js`: `loadSample('capsule')` uses the capsule data plus made to measure (or auto bands, §1.2).
- Known bug carried from Wave 3: a recut drops `reversible:false`. It does not affect the Nine, because every piece is reversible, but C2A fixes it.
- Tests: new `tests/capsule.test.mjs`.
  - Every piece drafts with `ok` and no concept-only (C) features.
  - The 27 sets are unique.
  - Every set is buildable with `canAttach`.
  - Sleeves on the waistcoat give `missing-join`.
  - Joins at auto bands come to 104/69/37.
  - No cut contains a `sleeve.shape` with a non-custom profile, or a `leg.shape` above 0.8/0.75.
- Sleeves: `capsule.js` adds `SLEEVE_PIECES` (S1-S3 with the exact cuts in §1.3, plus S4 behind a flag until P7), `SLEEVE_GARMENTS` (rows 28-48 of §2) and a `garmentWord` per sleeve. `pieceByUid` finds them. `loadCapsule` puts them on the shelf after the Nine (with `opts.sleeves !== false`). Tests:
  - Each sleeve drafts with `ok` and `drafted` status (all D, no clamps beyond the wrist split).
  - The 48 sets are unique.
  - Swapping any worn sleeve for any other is accepted.
  - Attaching a second pair gives `occupied`; any sleeve on the waistcoat gives `missing-join`.
  - Only S2-S4 carry a `sleeve.shape`, and only with `profile:'custom'`.

**C1B Stage tone, camel and fit defaults.**
- Set `MANNEQUIN_COLOR = '#7E6A5E'` (`preview3d.js` l.19), `FORM_TONES.plaster = '#7E6A5E'` (`lookbook-plan.js` l.231; drop the espresso form for pale tops), and `FIGURE_SURFACES.standard.color = '#7E6A5E'` (`display-figure.js`): the warm mid clay decided at proof round 2. No test pins these values.
- caramel → `{name:'Camel', hex:'#A47B52', light:false}` (`config.js` l.61), and `presets.test.mjs` l.62 is updated to match.
- Body geometry (175 / 87 / 65 / 93, UK 8-10) is **not** changed in C1, but the capsule sample figure takes a 30 cm upper arm (`capsule.js CAPSULE_FIGURE`; the default from the bust is 28) and the display hand is fuller and 1.5 cm longer (`mannequin.js`). Proof P6 shows the build beside a fuller medium build (89 / 69 / 96, upper arm 31, `CAPSULE_FULLER`) for the founder to choose.
- Tests: presets (one line).

**C1C Proof renders.**
- `render-stills.cjs` gets a `--set capsule-proof` shot list (§6). Run it against Studio on :8080 in Finished material mode.
- Output goes to `scratch/hero/capsule/proofs/`, which is git-ignored, plus a contact sheet `proofs/index.html`.
- Sleeves: add the P7 shots (§6) and the sleeve flats for `pieces.jpg`. `capsule-contact-sheet.py` gets a P7 sheet. The probe `method/sleeve-probe.jpg` is the starting point and is not a proof.
- **Stop. Show the founder. Nothing in C2 starts before her yes**, or before her chosen changes have been folded back into `capsule.js`.

**C2A Naming rule and assembly de-Lode.**
- `copy.js lookName` and the counter (§2, §4.5), and the REFUSE and SAMPLE strings.
- `assembly.js`: remove `wrapSide/zipSide`, the side check, the wrap-vs-length renderer rule and baseName "mini". Keep the check order, `BASE_OF/JOIN_OF`, VERBS and CODES.
- `app.js`: drop the wrap entries in `BASE_OF/SLOT_OF`, the `canAttachHere` wrap filter (l.289-306), wrap-only edits in `piecesInLook`, and the `editPiece` gather branch.
- `view.js`: the hotspot uses generic `join:<id>` anchors. The Compare labels become "Before / After" and "Side 1 / Side 2". Delete the See-the-clasp chip, `claspRow` and its notes.
- `pieces-panel.js` l.315: remove the wrap reselect. `design-dock.js` loads the capsule sample.
- Tests rewritten on capsule fixtures (they were Lode fixtures): assembly (10), saved-looks, assemble-actions, pieces-panel, stage-api (wrap cases removed), creator-browser sample route, design-ui/collection Lode cases.
- New test: naming-rule cases (Tee + mini; matched becomes dress; one reversed piece drops back to separates).
- Sleeves: `lookName` takes the sleeve's garment word; `occupied` becomes generic; `pieces-panel.js` gets the Sleeves row (Attach, Swap when a pair is worn, folded under "Needs the crew top" on the waistcoat); the counter reads "of 12 / of 48". Tests: naming with each sleeve ("Bell-sleeve top + midi skirt", "Bishop-sleeve pencil dress"); the shelf shows Swap, not Attach, when a pair is worn.

**C2B Home, How it works, collection, presets.**
- §4.1 and §4.2: `index.html`, `render-hero-stills.cjs` (the 7-frame loop + poster), `build-collection.mjs`, `studio/collection/*`, `media/looks/*` (all re-rendered), and `PRESETS` replaced with the six looks. The page now opens on `tee-mini`.
- The capsule lookbook goes in `lookbook-plan.js`.
- Sleeves: the Home "+ Sleeve collection" switch (the grid goes from 4 × 7 to 7 × 7; 27 → 48) and the "One zip. Four sleeves." strip; `studio/collection/sleeves/` in `build-collection.mjs`; the sleeve variants in "Also makes"; and the optional `bell-top` preset only if C2C's re-measure keeps the margin at 300 or more. Tests: collection (sleeve page), presets (7 ids if `bell-top` goes in).
- Tests: presets (29 refs; "opens on ORBIT" becomes "opens on tee-mini"; the `FACE_COLOURS` = 11 assertion **stays true**), lookbook-plan (27), preview3d-design (25), design-page (21), collection (11), pieces-panel (7), design-agent (5), design-spec (4), views (3), design-ui (2), agentified (1), `tests/helpers/silhouette.mjs`.

**C2C Assistant, walkthrough, knowledge.**
- Change the hocon example and wording (§4.5) and `DESIGNED_PRESETS` (the six ids). Rewrite `design-notes.js` and `knowledge/26-puzzleware.md`.
- Complete `capsule-walkthrough.json`. In `sample-walkthrough.js`, replace the wrap helpers with the generic `if` guards and the `matchFaces / reverseTo / attachNamed / removeNamed / reverseNamed` handlers.
- Tests: sample-walkthrough (the §3.2 turns A, B and C run without a key and end in the saved looks Dinner and Flight); skills-pack topic count; the agent budget test (instructions ≤ 4,940, first-call margin ≥ 300).
- Sleeves: the `sleeve-style` intent and the `{sleeveStyle}`/`{sleeveNamed}` handlers; the `worn:n-waistcoat` guard on the refusal intent; one line in `design-notes.js` and `knowledge/26-puzzleware.md` ("four sleeves share the crew top's zip; one pair at a time; swap one for another"). **No hocon change**: the shelf in `get_studio_state` names the sleeves. Tests: Turn D ("swap to bell sleeves") runs without a key in 2 calls; the same words with the waistcoat on give `missing-join`.

**C3A Delete Lode.**
- Delete:
  - `hero.js`, `garments/wrap.js`
  - in `skirt.js`: `lodeBase`, `WRAP_ZIP_DEFAULTS`, `wrapZipLine`. **Keep** the l.969 gather fix; the lip hem may stay as an option.
  - in `garments/index.js`: the wrap MODULES entry, `draftWrap`, `DESIGN_KINDS` wrap, `MISSING['wrap-zip']` and the wrap-zip branch. Keep the frozen `KINDS`.
  - in `design-spec.js`: the wrap-extension vocabulary, `wrapZip`/`hemLip` and the `BORROW_INTO` hardware.
  - in `garment-mesh.js`: `wrapZipOnBase`, `addVeinClasp`, the clasp plate, `wrapFit`, `buildWrapProcedural`, the wrap builder and `mctx.wrapBase`. Keep `registerBuilder`, the clean rolled edges and the 1B luxe geometry.
  - in `preview3d.js`: `WRAP_STILL` and the clasp materials.
  - in `chrome-prints.js`: the thorn, flow, chrome and holo prints. Keep the finish machinery.
  - the Lode stills (`studio/media/hero/stills/lode-*`, 24 files + `stills.json` entries), `hero-walkthrough.json`, and `scratch/hero/patterns/{base,wrap}-band-*.svg`.
- Tests: delete hero-spec (9), hero-mesh (7) and standard-wrap (5). Prune design-spec, luxe-geometry and garments-outfit of wrap cases.

**C3B Fit Standard and partners.**
- Drop `JOINS['wrap-zip']`, the skirt-base `optionalJoins`, `MODULE_KINDS['wrap-extension']` and the `canJoin` side branch from **all four** `standard.js` copies in one commit. Keep `WAIST_LAP`, `ADJUSTERS` and the bands. Run `sync.mjs` and the md5 check.
- Re-cut Pipacs and Kavics (§4.3): `_template`, `catalogue.json`, `render-pieces.cjs` renders, `shop.cases`.
- Sleeves: the Pipacs catalogue lists the sleeve collection plus its two Camel/Ink colourways, and the boat-neck tee takes the cap shoulder. A `shop.cases` entry checks that a Pipacs sleeve attaches to the Nine's crew top in Studio.

**C3C Remnant Room.** §4.4 changes in `catalog.js` and `index.html`, plus its tests. Sleeves: "cuts one pair of sleeves" lines on the Pearl and Ink crepe cards, with lengths taken from the drafted patterns.

**C4A Tuning.** Tune the garments and stage on the capsule pieces:
- the bodice waist at made to measure;
- the skirt seam (36 cm below the waist, proposed);
- slit flash;
- camel against the figure;
- the sleeves: the bell's inside at the flare in the live (not self-lined) stage, and the bishop's gather at the cuff.

If the founder asked for a fuller build at P6, change the `display-figure.js` geometry here (for example 89 / 69 / 96). That touches luxe-geometry and the 7 starter-dependent tests.

Optional, medium cost:
- a jersey finish for the tee;
- a `short` sleeve length (both proof-gated).

**C4B UX and brand.** Old 5B (style rules, font cleanup), the `docs/brand.md`, README and PLAN rewrite without chrome, and the token change from `--silver` to an Ink ring.

**C4C Evidence.** Old 6A. Keep UX-TASKS, CHANGES, IMAGES and DEMO. The Lode §11 rows are replaced by:
- the pieces-to-garments grid (27 cells rendered);
- the hand assembly sequence;
- the naming-rule beat;
- save and reopen;
- the `missing-join` refusal;
- a colour-only edit;
- the assistant relay for turns A, B and C.

**KEEP unchanged** (from the dependency map):
- **Engine and UX:** the UX redesign (router, one-workspace Create, panels, pieces rows, look card, lazy boot, phone layout); the Ask sheet and five `ux.js`; the assembly and saved-looks engine (VERBS, `szugar.saved.v1`, undo, `page.assemble`, per-piece `faceOut`); the `change_outfit` wearing verbs; the preview3d C1 stage API; luxe stage, materials and finishes; the 1B geometry; the Fit Standard's six kinds, `WAIST_LAP`, adjusters and bands; the gather fix.
- **Sites and pipeline:** the partner template mechanics and `sync.mjs`; the Remnant Room 3E UX; the three `base.css`, DM Sans and the ivory tokens; deploy.yml and DEPLOY.md; the evidence harness; BUILD §0 and §8-§10.

---

## 6. Proof plan (approval first)

Render on the warm clay figure (#7E6A5E) in Finished material mode, luxe display, made to measure (or auto band A), clean edges, self-lined. For each look: front, front three-quarter and back; detail crops for P1 (shoulder), P2 (back slit and skirt seam), P3 (centre-front zip) and P5 (waist lap over the shorts, from the back).

| Proof | Outfit | Pieces and faces | What the founder judges |
|---|---|---|---|
| P1 | **Tee + mini** (the opening look) | crew top Pearl + mini Ink. Inset: Pearl vs ivory #EEE7DB swatch. | the neat fitted top (no loose waist, no boxiness); Pearl or ivory; the figure tone |
| P2 | **Long-sleeve midi dress** | crew top, sleeves, mini and midi, all Ink | that a lapped top over a skirt reads as one dress; the skirt seam; slit flash |
| P3 | **Waistcoat pencil dress** ("Dinner") | waistcoat, mini and knee length, all Camel | camel #A47B52 against the clay figure; the expensive everyday read |
| P4 | **Oxblood evening** | waistcoat reversed to Oxblood + Ink mini and midi. P4a satin face, P4b crepe face, plus a P4b-alt square tank in the same colours. | the one accent; satin or crepe; **waistcoat or square tank** |
| P5 | **Sleeveless jumpsuit**, plus a small **Long-sleeve top + trousers** | waistcoat, shorts and ankle legs, all Camel; crew top and sleeves Pearl + shorts and legs Ink | that the waist lap over the shorts renders (this gates the 9 one-pieces and the "27" headline); the slim column trousers |
| P6 | **Garment grid contact sheet** + figure check | 27 small thumbnails in the §3.1 layout, plus one P1 frame on the current build beside a fuller medium build if `?figure=` allows it | the "few pieces, many garments" read at a glance; whether the figure should go a size fuller (C4A) |
| P7 | **Sleeve collection** (§1.3) | The Pearl crew top over the Ink mini with each pair (Long, Elbow, Bell, Bishop, and Soft puff as the optional fifth), from the front, three-quarter and back; **Bell-sleeve midi dress** and **Bishop-sleeve pencil dress**, all Ink; the Pearl bell self-lined beside the live stage (inside showing Ink); and the 7 × 7 grid | that each sleeve stays everyday and expensive (no costume volume); whether Soft puff joins; whether the bell's Ink inside is acceptable; the 48-garment grid read |

Questions for the founder with the proofs, all yes/no or pick-one:
1. Waistcoat or square tank as the sleeveless top?
2. Oxblood face in satin or crepe?
3. Pearl or ivory?
4. Is the figure the right build and tone?
5. Lead the grid with all 27, or with the 18 dresses and one-pieces?
6. Sleeve collection: Elbow, Bell and Bishop as proposed? Add Soft puff (13 pieces, 55 garments) or not?
7. Headline: keep "9 pieces. 27 garments." with the sleeve add-on line (recommended), or lead with "12 pieces. 48 garments."?

---

## 7. Where each mustFix is closed

| mustFix (judge) | Closed in |
|---|---|
| Assistant within `max_steps`; one turn per look; refusal as its own turn (J1, J2, J3) | §3.2: turns A (7 calls), B (2), C (7). `max_steps` counts model calls, so these counts are a ceiling. |
| Honest count; every garment a unique piece set; colourways not counted (J1, J3) | §2: 27 unique sets, the naming rule, and the fallback headline of 18 |
| Not boxy: made to measure or auto band A, never band B; waist not loose; lacing and zips hidden; seam checked (J1, J2, J3) | §1.2 Fit, C1A, P1 and P2 |
| Never lead with the short shorts alone (J1) | §3.1 loop and §4.2 looks: the shorts never appear alone. Bermudas added (P8). |
| Slits and hems flashing side 2 (J1, J3) | CB slits of 15 and 16 cm, `edges:'clean'`, checked at P2 |
| Colour ids: no repurposing of ice, lilac or ember; `FACE_COLOURS` = 11 (J1, J2, J3) | §1.1: caramel's hex and name changed in place; one test line |
| Camel vs mannequin vs ivory (J1) | Decided at proof round 2: the mannequin is warm clay #7E6A5E (L* 46) against camel 55 and pearl 90; the stone/clay tone check is on figure-check.jpg |
| No `leg.shape`/`sleeve.shape` traps; explicit straight and column (J2) | §1.2 rules and the C1A test |
| Visible reversals; Finished mode only (J2, J3) | §1.1: every pair is a light/dark flip; Finished mode in the demo and proofs |
| Delete drape-hash before figure changes; `?sample=capsule` first; ORBIT and 11-colour locks later (J2) | C0A, then C1, then C2B |
| No new verb or enum; hocon example of equal or shorter length (J1, J2) | §4.5: 83 → 70 characters; budget re-measured in C2C |
| Keep `standard.js` identical; no waist join (J2). **Open at proof round 2:** the 36 cm mini moves the skirt-length join (`JOINS['skirt-length'].distanceBelowWaistCm` 30 → 36). The proofs draw it through the **proof cut** only (`garment-mesh.js setProofCut`, on for the capsule sample: the 3D join at 36 cm, the lengths trimmed so their hems stay as drafted); `standard.js` and the 2D drafts still say 30. If the founder approves it, all four Fit Standard copies change in one commit (C3B), otherwise the mini stays at 30 cm | Dresses read through matching faces and `lookName`. C3B removes wrap-zip from all four copies in one commit. |
| Waist lap over the shorts verified before counting the one-pieces (J3) | P5 gates the 9 one-pieces (and the 12 sleeve-collection one-pieces: fallback 30) |
| Sleeve collection counted honestly; no costume volume (founder, 4 Dec) | §1.3 and §2: each sleeve adds 7 distinct piece sets, all Pearl/Ink so every dress and one-piece can be shown tonal; two pairs at once and sleeves on the waistcoat not counted; the drafter-default bell, bishop, puff, trumpet and sculpted rejected on the probe; P7 gates it |
| Approval first (J1, J2, J3) | C1C stop and §6 |
