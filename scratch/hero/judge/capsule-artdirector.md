# Capsule art-director review (5 Dec 2026, main tree 1f618fa, 127.0.0.1:8080)

Reviewer brief: luxury womenswear art director + pattern cutter. Judged against the founder's taste (cool, expensive yet
everyday, matte refined crepe, fitted never clingy/baggy/boxy, no centre pouch, no seat cling, soft natural hang, medium
mannequin, restrained palette) and against method A (`scratch/hero/capsule/method/compare.jpg`, `A-*.jpg`).

How rendered: `node scripts/render-capsule-proofs.cjs --url http://127.0.0.1:8080/ --only looks,more,apart,swap,tabs,lacing,figure`
(90 shots, no page errors) plus `scripts/capsule-shots.cjs` for reverse pairs, zip/shoulder/crotch/seat close-ups.
Raw PNGs in the scratchpad; small JPEG sheets in `scratch/hero/judge/capsule-artdirector/`:

| Sheet | What |
|---|---|
| look-{tee-mini,midi-dress,evening,trousers,jumpsuit,bermudas}.jpg | the 6 collection looks, front / three-quarter / side / back |
| more-{dinner,flight,elbow,bell,wide-trousers,long-jumpsuit,wide-jumpsuit}.jpg | waistcoat pencil dress, wide-leg trousers, the three sleeves, demo end states |
| vsA-1.jpg, vsA-2.jpg | method A (left of each pair) vs now, three-quarter: O1 flight, O2 dinner, O3a elbow, O3b bell |
| apart-1.jpg, apart-2.jpg | Pieces apart |
| swap.jpg | live stage swap slim legs -> wide legs (0 / 300 / 700 / 1400 ms / after) |
| reverse.jpg | reverse pairs (Pearl tee + Ink mini vs Ink tee + Camel mini; Camel midi; Camel wide legs) |
| zips.jpg, tabs.jpg, lacing.jpg, closeups.jpg | zip tapes (sleeve Pearl/Ink, skirt, leg), waist tabs b1/b3, side lacing open/closed/concealed, shoulder / mini / crotch / seat |
| crop-*.jpg | 2x crops: tee+mini, Ink shoulder, elbow sleeve, bell + bermuda |
| figure-and-sides.jpg | display vs fuller figure, side views, bell back |
| shipped-flats.jpg, shipped-flat-edge.jpg | the committed flat-lay WebPs (alpha on black / on ivory) |

Measured (median cloth pixel, front shots, CIELAB):

| | method A | now |
|---|---|---|
| Camel (pencil) | L 54.9, a 11.3, b 28.2 (C 30.4) | L 57.3, a 8.9, b 24.7 (C 26.2): lighter and ~14 % less chroma |
| Ink (trouser) | L 12.0 | L 12.0 (same; reads charcoal on big skirt panels because of the sheen rim) |
| Pearl | L 75.9, b 2.1 | L 79.3, b 5.6 (a touch creamier) |
| Oxblood | - | L 14.5, a 15.8, b 9.5 (good deep burgundy-brown) |
| Mannequin | - | L 49.8 (good medium clay) |

## Score: 6.5 / 10

Versus method A: **about level, not clearly better.** Better: the bell (now a soft bell from the elbow, no flounce),
matte crepe surface (no plastic sheen), Pieces apart (the best image in the set: reads as a ghost-mannequin lookbook),
waist-tab close-ups (convincing self-covered tab and buttons), lacing close-up, the reversible pair (Ink tee + Camel mini
is the chicest image), Oxblood, mannequin tone, no centre pouch, no front seat cling. Worse than A: **Camel is paler and
duller** (the founder asked for *more* colour), **the shoulder with sleeves on reads as a puffed cap with a ledge**
(A was smoother), the **elbow and long sleeves are wide stiff tubes**, the pencil and mini still read as boxes with
square hem corners, the midi is a stiff cone (no visible flutes: "the skirt has more flow" is not delivered), the
bermudas are a deep box, and a few small artefacts cheapen it (sleeve stitch ticks, pale dotted seams on Ink, dark
"holes" for the waist tabs at full-figure size, a seat cleft at the back crotch, a grey ghost during the swap).

What looks expensive today: tee + mini in the reverse colourway, the waistcoat in both faces, the wide-leg trousers
from the front, Pieces apart, close-ups of tabs and zips. What looks cheap: Ink long-sleeve shoulder close-up, elbow
sleeves at three-quarter, bermudas side view, midi hem.

## Prioritised fixes (file, function, parameter)

P0: the founder will see these in the first 30 s of the demo
1. **Camel back to A's richness.** `preview3d.js STAGE_ALBEDO['#A47B52']` `#A28467` -> about `#A57B53` (target render
   L 54-55, C 30-32, hue ~68; still clear of the clay figure at L 50). Re-run the colour probe above.
2. **Shoulder crown with a sleeve on (puffed cap + ledge).** `garment-mesh.js flushCrown`: `SH_YS` 1.5 -> 0.6,
   `SH_RC` 8 -> 10, `SH_WALL` 6 -> 4.5 (pull the cap wall onto the deltoid); `CAP_OPEN_POW` 1.6 -> 2.2 when
   `ctx` has a sleeve worn, so the cap hugs the arm down to the join and does not bell out over the sleeve head.
   See crop-midi-shoulder.jpg, zips.jpg (zip-sleeve-ink).
3. **No step at the sleeve join.** `garment-mesh.js buildSleeve`: the cap-row blend `1 - smooth01(ds[i] / (7 * fit.s))`
   -> over 10 cm, and clamp the sleeve's first rings so their radius never exceeds the cap join ring's by > 0.2 cm
   (the sleeve currently steps out below the tape).
4. **Neck-point notch on the crew top** (dark slot at the top of the shoulder seam, both faces, zips.jpg).
   `capsuleFinish` -> `weldSplits(m.mesh, m.kind === 'sleeve' ? SEAM_CLOSE_CM : 0)`: weld the bodice too (1.0 cm),
   or close it in the C4A "top seam stays closed" pass after `roundShoulders`.
5. **Elbow sleeves are wide boxy tubes** (crop-elbow-sleeve.jpg). `buildSleeve`: on `PROOF_CUT` with
   `shape === 'straight'`, taper the rings to `max(arm girth at the hem + 5 cm, 0.84 * J)` at the elbow (a new
   `straightOnArm(rings, fit)` beside `bellFromElbow`), or move `n-elbow` in `capsule.js` to
   `profile:'custom', shape:{elbow:0.86}` (needs a BUILD-CAPSULE note: §1.3 allows shape with custom).
6. **Long sleeves: same taper** to `max(wrist girth + 6, 0.64 * J)` at the wrist (the 10 cm snap split covers the hand);
   today they read as stovepipes next to A.
7. **Mini still a box with square hem corners.** `tailor-hang.js aLineTable`: for the mini alone (`!len`) set the hem
   girth `ys[1] = Math.max(Cj, hipG * 1.12)` (about +2 cm per side at the hem; the join ring only matters with a length,
   which is drafted from `Cj`), and `ROUNDER` 0.22 -> 0.35 so the hem section is an ellipse, not a rounded box.
   `MINI_WAVE_CM` 0.28 -> 0.45 (still under the 0.6 cap) so the hem softens.
8. **Midi: a stiff cone, flutes invisible.** `tailor-hang.js` `FLUTE_CM` 1.4 -> 2.4 (the C2A cap of 1.5 is too timid
   at full figure; record the change in BUILD-CAPSULE), `FLUTES` 6 -> 7, and add a hem level wave of ±0.5 cm in phase
   with the flutes (the hem is a dead flat ring). This is the "skirt has more flow" note.
9. **Swap moment shows a grey ghost leg.** `preview3d.js setOutfit` animate path (`setGhostOffset` + `setGlow`, ~l.2271-2290):
   the glow lifts the whole Ink leg to mid grey for 0.5 s (swap.jpg frames 2-4). Restrict the glow to the piece's
   `zipTapes` meshes (K7 already provides them) or cap the glow on dark faces at +8 L*.

P1: fit and silhouette
10. **Pencil skirt reads straight.** `tailor-hang.js tailorSkirt`: `sHem = clamp(hemDraft / hipG, 0.78, 1)` gives ~0.96;
    for `sil === 'pencil'` use `min(that, 0.90)` and start the taper at the fullest hip (`tau` without the 0.15 lead-in),
    and round the hem section (apply the `ROUNDER` ellipse mix to the pencil branch too) so the hem has no box corners.
11. **Bermudas: a deep box in side view, hem stands far off the knee.** `tailor-hang.js` `SHORT_ASPECT` 0.74 -> 0.88
    (less crease-to-crease depth), and cap the hem girth at `knee girth + 9 cm` for `shortLegs`; `OUT_IN_CM` 1.4 -> 2.0
    so the outer hem falls inside the hip line.
12. **Seat cleft at the back crotch** (closeups.jpg seat-wide; mild seat cling). `tailor-hang.js` `DIP_B` 3.0 -> 2.0,
    `CURVE_B` 4.5 -> 5.5, `LEG_BLEND` 5 -> 7; and in `garment-mesh.js aoShade` clamp the between-legs term to >= 0.78
    on the back half, so the cleft is not darkened into a hole.
13. **Slim ankle legs read straight, not slim/pressed.** Check `tailorTrousers` honours the draft's `shape.hem 0.5`
    below the knee (the hull-to-hem straight lines in the "straight lines from the crotch to the hem" loop overwrite it);
    target hem ~ 34-36 cm round, taper starting at the knee.
14. **Shorts base front is a flat plane with square hip corners** at three-quarter (look-jumpsuit, apart-2). Round the
    hip section in `tailorTrousers` the way `aLineTable` does (ellipse mix ~0.3 from the hull) above the fork.
15. **Tee alone: the cap still peaks like a small puff** (look-tee-mini). `buildBodice` `domeR` for head 'cap' 2.2 -> 1.3
    when no sleeve is worn.
16. **Side views: a flat lit plate on the cap crown** (figure-and-sides.jpg, midi-dress side). After `roundShoulders`,
    recompute normals with a smoothing ring wider than one neighbour on the crown (or `CROWN_RZ` 7.5 -> 6).
17. **Bell: white shards at the far-side hem near the hip** (crop-bell-bermuda.jpg). Probably the hem `inwardRoll`
    facing (INROLL_FACING 1.2) intersecting the arm/hip or z-fighting; reduce `INROLL_FACING` to 0.8 on flared hems
    and push the roll out by `LIMB_GAP`.
18. **Waistcoat V shows a lighter interior through the neck in Pieces apart and three-quarter** (apart-2 evening):
    darken the inner face with `aoShade` (inner face 0.7) when `selfLined`.

P2: the puzzle details (keep visible, make them read as craft, not defects)
19. **Waist tabs on Ink read as two black holes at full-figure size** (crop-tee-mini, look-midi-dress). Tone the tab and
    buttons like the zip tape (`zipToneOn` equivalent: +5 L* on Ink, -4 L* on Camel) and `TAB_H_CM` 1.6 -> 2.0.
20. **Tab nub sticks out past the silhouette at the side seam** (closeups.jpg mini, left edge): `TAB_LIFT_CM` 0.22 ->
    0.12 within 1.5 cm of the seam angle, or start `a0` at -1.5 instead of -2.5.
21. **Pale dotted lines along the bodice side seam and sleeve underseam on Ink** (crop-midi-shoulder.jpg): find the
    trim (likely `buildSleeve trims.stitch` from `addOpeningEdges` when `maxOpen > 0.3`, and the bodice's
    concealed lacing placket stitches) and skip it on `PROOF_CUT && ctx.luxe`, or tone it to the face.
22. **Dark ticks on Pearl sleeves** (crop-elbow-sleeve.jpg, crop-bell-bermuda.jpg): same `trims.stitch` source; drop
    in luxe.
23. **Zip tape**: good as is (thin, tonal, small pull). On the Camel pencil the skirt-length tape slices the skirt into
    two boxes at full-figure size; `ZIP_TONE_L` 6 -> 4 on Camel and Pearl only (keep 6 lighter on Ink).
24. **Rolled hems show a dark band under the hem** of the mini and pencil (crop-tee-mini): lift `aoShade` on the
    `hem-roll` rows to >= 0.85.
25. **Lacing cord on Pearl reads as white X-stitching**: tone the cord 4 L* darker than the face, radius 0.09 -> 0.07.

P2: material and colour
26. **Ink skirts read charcoal-grey** under the key (midi-dress, evening): `preview3d.js CLOTH_CALIBRATION.crepe` keep
    sheen, but for faces with L* < 20 mix the sheen colour toward white 0.2 instead of 0.35 (`sheenOf`), and
    `STAGE_ALBEDO['#16181C']` `#212328` -> `#1D1F23`. Ink should read black wool with a soft rim, not felt.
27. **Crepe micro relief too coarse at close-up** (tabs.jpg, lacing.jpg: reads stucco/suede on Camel, crinkled paper on
    Pearl). `CLOTH_CALIBRATION.crepe.normalScale` 0.35 -> 0.22 and the crepe micro tile period (luxe-materials
    `drawFabricNormal`) 1.5 cm -> 0.9 cm. Full-figure shots keep their matte look via Toksvig.
28. **Pearl slightly creamy** (b* 5.6 vs A's 2.1): `STAGE_ALBEDO['#E6E3DE']` `#E9EAE8` -> `#E8EAEA`.
29. **Mannequin micro mottle blotchy at close-up** (tabs.jpg, lacing.jpg arm): halve the figure's gesso normal / mottle
    amount in `mannequin.js` / the figure material.

P3: figure, stage, stills
30. **Hands read as oversized paddles in side views** (figure-and-sides.jpg). `mannequin.js` hand: the capsule-proofs
    `HK = 1.18` fullness -> 1.06 and the +1.5 cm length -> +0.5.
31. **Back of the head shades like a dark hood** (every back view): limit the figure's `ringShade` / neckline darkening
    to 2 cm above the neckline ring; never on the head.
32. **Heel counters show pale blotches in back views**: check the shoe heel normals / roughness in the shoe builder.
33. **Committed flat-lay WebPs have a faint teal key fringe** (shipped-flat-edge.jpg on ivory): despill in the composer
    (`capsule-contact-sheet.py` / `render-stills.cjs` flat path): pull edge pixels' G/B toward the neighbour's colour
    and erode alpha by 1 px.
34. **Live stage shows the A-pose with wide arms while the stills use the hanging pose**; fine for function, but the
    Studio opening frame would look more editorial in the stills pose (`setPreview` default pose on the capsule sample).

After fixes, re-render: `render-capsule-proofs.cjs --only looks,more,apart,swap` and compare against `vsA-*.jpg`; then
C5A stills must be regenerated (hero, looks, grid, flats) since every shipped image carries items 1-8.

## Notes for memory (no new founder facts learned here)
Nothing new about the founder; all taste references came from the existing memory note `feedback_szugar_visual_style.md`
(cool and expensive, everyday capsule, medium mannequin, preferred browser method for richer colour and skirt flow).
