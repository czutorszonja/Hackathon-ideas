# Capsule UX judge: all four sites, the 90-second route and the no-key walkthrough

Date: 5 Dec 2026. Tree: `feature/hero-puzzleware` at `1f618fa` (C5), main tree served by the long-running
servers (8080 Studio, 8081 Remnant Room, [::1]:8082 Pipacs, [::1]:8083 Kavics through the proxy 8119, which
was down and had to be restarted with `node scratch/integrate/proxy.cjs 8119`). Chromium with SwiftShader,
1440 x 900 and 390 x 844 (isMobile, touch). No tracked file was edited.

Screenshots: `scratch/hero/judge/capsule-ux/` (site folds and full pages, creator states, zooms, keyboard,
Ask, collection) and `capsule-ux/route/nokey/` (the §1.8 route, 14 frames at each size, from
`scripts/evidence/capsule-route.cjs --mode nokey --live --no-pace --out scratch/hero/judge/capsule-ux/route`).

## Score: 7 / 10

The idea is clear on Home within 10 seconds: the headline "12 pieces. 47 garments.", the sub-line (zip,
snap, inside out), the hero loop caption ("Long sleeves zip on 2 / 9") and the 6 x 8 grid directly below,
then the 12 flat pieces and the five steps. The creator's mechanics are strong: the counter "2 of 12 pieces
worn · 1 of 47 found", the shelf grouped by join (Tops / Sleeves / Skirt lengths / Shorts and legs), Attach
and Swap, the garment label that renames itself (Tee + mini -> Long-sleeve midi dress), Pieces apart with
labels, and the honest refusal for sleeves on the waistcoat. The route ran clean at both sizes: 14 of 14
labels, reopened = saved, 0 console errors, no sideways scroll (1440 109.9 s and 390 66.8 s without pacing).
The partner shops and the Remnant Room now tell one story (sleeves, legs and lengths, capsule crepe).

What keeps it from 9: on the 1440 stage the visual polish breaks exactly at the demo beats. A black
stepped cord is drawn round the cap of a selected sleeve (it floats off the arm in Pieces apart). The camera
does not reframe when a length or legs go on, so at 1440 the midi hem and the wide legs are cut off at the
knee: the "lengthen the skirt" and "make these wide-leg trousers" beats cannot be seen on desktop. A
selected Ink piece turns grey, so a new length reads as a different colour. The green note under the brief
says "Tee + mini ..." for the whole demo. The Create link in the nav opens a different creator (no shelf,
no counter, no Show joins, a "black linen day dress" prompt). "Sizable" is only words in the creator.

Remnants: none in any page, image, shop data, assistant instructions or greeting (Lode gate grep clean;
links in README, docs and pages all resolve). Left behind: the Studio knowledge base still teaches chrome,
holo and silver colour stories that the assistant can retrieve; history docs (DEVELOPMENT_TIMELINE,
CHANGES, brand "retired" list, docs/hero/before, docs/timeline images) mention Lode and chrome as history,
which is fine.

## Prioritised fixes (impact first)

### A. Breaks a demo beat or misdescribes the screen

1. **The camera never reframes for longer lowers at 1440.** `studio/js/preview3d.js frameCamera` (about
   line 1087): the first framing takes `bottom` from the mini's hem (`outfit.bounds.minY - 8`), and
   `holdCamera` ("a restyle never moves the camera") then keeps it when the midi, knee length or legs go on.
   At 1440 the midi hem and the wide legs end at the toolbar, so slim -> wide is invisible
   (`route/nokey/06-dress-1440.jpg`, `11-wide-jumpsuit-1440.jpg`; 390 is fine). Fix: for capsule looks
   always frame head to feet (`bottom = -3`), or let a hold reframe when `outfit.bounds.minY` falls below the
   frame. Also keep the floor clear of the toolbar (pad the bottom by its height).
2. **A black stepped cord at the sleeve cap whenever a sleeve is selected or Show joins is on.**
   `preview3d.js refreshJoinLines` draws the selected piece's `joinRings` as a black 0.2 cm tube
   (`joinLineMat`). The sleeve ring has a Z-shaped step and is pushed out 0.3 cm from the **body** axis, not
   the arm, so in Pieces apart it floats as scribbles beside the shoulders (`zoom-shoulder-artifact.jpg`,
   `zoom-apart-shoulder.jpg`, `route/nokey/07-pieces-apart-1440.jpg`). The same step shows as notches in the
   hero still and the How it works "Zip on" picture (`zoom-hero-sleeves-on.jpg`). Fix: smooth or resample
   the cap ring (the step is probably the underarm pull gap: skip it, do not bridge it), push along the ring's
   own centroid normal, draw it in the tonal tape colour (or not at all when a piece is only selected), and
   re-render the `sleeves-on` and how-it-works `zip-on` stills.
3. **A selected Ink piece turns grey.** `preview3d.js refreshHighlight` (`HIGHLIGHT_HEX '#9A938A'`,
   `HIGHLIGHT_K 0.12`) stays on after Attach because focus moves to the new card: the knee length, midi or
   wide legs look lighter than the mini or shorts they zip onto (`c-bell-knee-1440.jpg`,
   `c-waistcoat-wide-1440.jpg`, `route/nokey/04-midi-*.jpg`). It reads as a colour mismatch in a demo about
   matching faces. Fix: highlight on pointer hover only (not after a programmatic focus), scale K by face
   lightness (about 0.03 on Ink), or use the 0.5 s zip highlight and then clear it.
4. **The green note never updates.** `#refs-msg` keeps `SAMPLE_NOTES.afterCreate` ("Tee + mini: a Pearl
   crew top over an Ink mini ...", `studio/js/copy.js:14`, set from `app.js:2629`) through every shelf action,
   so beside a long-sleeve midi dress it still says Tee + mini (`route/nokey/03..07-1440.jpg`). Fix: clear
   `#refs-msg` on any outfit change, or write the shelf's own line there ("Long sleeves zipped on.") and drop
   `#outfit-msg` duplication.
5. **The Create link opens a creator without the puzzle.** `#create` without `?sample=` shows "Ready-made
   look", "Describe your look", the placeholder "a black linen day dress with a square neck", "Try a sample
   brief", and no Pieces / Can attach / counter / Show joins / Pieces apart / Matte-Finished
   (`create-plain-1440.jpg`). Judges who click Create first never see the idea. Fix: make `#create` open the
   capsule sample state (the same as `?sample=capsule`) whenever no look is in the session; keep the design
   brief as the second mode.
6. **At 1440 the right panel leads with the text box, not the pieces.** After Try the sample, "Describe a
   change" + "Add photos" + "Edit this look" + the privacy line sit above "Pieces in this look"; Can attach
   starts at y 730 and only Waistcoat and Long sleeves are visible (`route/nokey/02-tee-mini-1440.jpg`). The
   390 order is already pieces first. Fix: in `studio/css/create.css` (desktop grid of `.ws`) order
   `#pieces` before `#design-dock` at >= 820 px, as on the phone.
7. **"Sizable" cannot be seen in the creator.** The drawer says "Side lacing ... takes in or lets out 5 cm"
   but nothing on the stage shows it: `frameAdjusters` exists in `preview3d.js` (about line 1124) but no
   button reaches it; the "¾" shot is hidden and there is no close-up. Fix: a third stage tool "Grows with
   you" beside Pieces apart that frames the adjusters (lacing shown, tabs lit) and toggles taken in / let out;
   copy "Each side takes in or lets out 5 cm."
8. **Home sub-line names three of the four ideas.** `studio/index.html` hero `<p>` under `#hero-h`: add the
   sizable idea, for example "Everyday pieces that zip and snap together. Take off a length, zip on a new
   shape. Every piece turns inside out to a second colour and lets out 5 cm a side as you change."
   (or a four-chip strip: Zip on · New shape · Inside out · Grows with you).

### B. Copy that does not match the screen

9. Placeholder on the edit brief: `studio/js/design-dock.js:34 placeholderEdit` "For example: make it black"
   -> "For example: add the long sleeves" (the colour is called Ink everywhere else; "make it black" answers
   "now ink outside").
10. Ask greeting: `studio/site.js:24 GREETING` "such as 'make it black', or design a new one" -> lead with the
    puzzle: "Hello. I can zip pieces on and off this look, change a length, or turn a piece inside out, for
    example 'make these wide-leg trousers'. ..." Add three suggestion chips in the Ask sheet (Add long
    sleeves · Make it a midi · Make these wide-leg trousers).
11. Hotspot grammar: `studio/js/view.js:1229` `${q.name} attaches here` -> plural for pairs ("Long sleeves
    attach here", "Wide legs attach here"); use `pluralName` from copy.js.
12. Swap line: `copy.js:112` and `samples/capsule-walkthrough.json:355` "Waistcoat in place of Crew top, at
    the same zip" -> tops do not zip in; say "Waistcoat on in place of the crew top." and keep "at the same
    zip" for lengths and legs only. Also lower-case "Crew top" mid-sentence.
13. Plural agreement: "Bell sleeves came off and waits under Can attach: Waistcoat has no zip for it." (the
    swap note built in `app.js` about line 2400) -> "Bell sleeves came off and wait under Can attach: the
    waistcoat has no sleeve zip."
14. Capitalise colour names in the walkthrough: "Waistcoat reversed: oxblood face out. The other pieces are
    unchanged (ink)." and "now ink outside" (`samples/capsule-walkthrough.json` reverse / colour templates)
    -> Oxblood, Ink, as on every card.
15. "Prepared example · Sample figure" (look card status) is builder jargon for a visitor; -> "Sample look ·
    no AI key needed" (and "Prepared example:" reply prefix -> "Without an AI key:").
16. Step list jargon: "1. Read the pieces on the figure and under Can attach." (walkthrough step text) ->
    "Checked what you are wearing." or drop the step from the visible list.
17. `#outfit-msg` "Long sleeves are off. They wait under Can attach." -> "Long sleeves off. Find them under
    Can attach." (shorter, and "wait" personifies).
18. Grid corner label "12 pieces" (`studio/index.html:113`, `collection/index.html:81`, `.g47-corner`) means
    nothing in that cell -> "Alone" (the top row is each lower alone, the left column each top alone), or
    "Top ↓ · Lower →".
19. Counter after a reload/new tab: "2 of 12 pieces worn · 0 of 47 found" while Tee + mini is on the figure
    (`route/nokey/13-your-looks-390.jpg`) -> count the worn set on load (1 of 47).
20. How it works intro "Every zip is a fine tonal tape you can see" is not true on Ink in the full shots
    (the tape is invisible at stage size; `route/nokey/06`, `09`). Either lift the Ink tape a few L* more
    (C2B tone) or say "Every zip is a fine tonal tape: Show joins lights them."
21. Show joins with nothing selected draws only the crew top's cap cord; the mini's 36 cm join, the leg join
    and the waist snaps are not drawn (`c-show-joins-1440.jpg`). Draw every join of the look, matching the
    caption "Every join is a zip: sleeves at the cap, lengths at the mini's hem, legs at the shorts."

### C. Visual quality (the founder's method-A bar)

22. Hero still `media/hero/stills/sleeves-on-*` (loop 2 / 9): the snap wrist splits open into inverted-V
    notches and the cap shows the stepped ring; it reads as torn cuffs (`zoom-hero-sleeves-on.jpg`).
    Re-render with the split closed and the ring fixed (item 2).
23. Ink renders as two different values between hero stills: flat mid-grey in `sleeves-on` vs near black in
    `tee-mini` and the grid (`studio-1440-fold.jpg` vs `studio-1440-full.jpg`). Re-render the loop with one
    exposure / `STAGE_ALBEDO` calibration.
24. Dark speckles on the Pearl crepe (micro-normal tile aliasing) on the top and sleeve
    (`zoom-shoulder-artifact.jpg`): lower the micro-normal strength on light faces or mip-bias the tile.
25. The 47 grid is 35 near-identical black figures (every crew row is Ink so the cells can be called
    dresses). It hides "a bit more colour". Render the separates states in Pearl top over Ink or Camel
    lowers and label them "Top + lower" (as the naming rule allows), or alternate rows Ink / Camel.
26. Flat lay `media/hero/stills/flat/n-knee`, `n-bermuda`, `n-shorts`, `n-mini`: flat black silhouettes with
    no fold, tape or tab; "Knee length" is a black rectangle. Light them like the crew top and waistcoat
    (3D, soft shadow) and show the second face (split swatch or turned-back corner) so "each one turns
    inside out" is visible.
27. Square shoulders remain: the crew top's cap stands proud of the sleeve after attach
    (`route/nokey/03-long-sleeves-1440.jpg`). Soften the cap crown or lower it over the sleeve head.
28. Waistcoat V reads deeper than 14 cm on the stage (to the underbust) (`c-waistcoat-knee-1440.jpg`);
    check `depthCm` in the capsule cut path.
29. "Matte" vs "Finished" toggle: "Matte" turns everything to one greige clay, which clashes with "matte wool
    crepe" on every card. Rename to "Clay" / "Colour" (`studio/index.html:236`, `data-material="matte"`).
30. Pieces apart at 1440 runs the midi length off the bottom and its label under the toolbar
    (`route/nokey/07-pieces-apart-1440.jpg`): zoom out for the exploded frame (same fix as item 1).
31. The hotspot stays on in Side and Back views and floats in the air in Side (`c-side-1440.jpg`). Hide it
    outside Front, or re-project it.

### D. Phone, keyboard and partner sites

32. 390 Ask sheet: the input is about 145 px wide beside Send and New chat ("Type a request..." cut off)
    (`ask-390.jpg`). Put New chat in the sheet header and give the input the full row.
33. 390 creator: the hotspot pill (about 220 px) covers the shoulder it points at (`route/nokey/02-tee-mini-390.jpg`).
    Use a dot plus a short label ("Sleeves zip here") anchored outside the arm.
34. 390 Home grid has no row or column labels at all (tiny thumbnails only): show the labels in the tap
    panel and add the top labels as a sticky first row, or make the phone grid scroll sideways with labels.
35. Keyboard: Home order is fine (Skip link, nav, Ask, Pause, Try the sample at tab 8, all with a 2 px ring);
    the brief textarea reports `outline: none` (check that `.composer:focus-within` draws a visible ring at
    3:1). In the creator, Try the sample -> Attach takes about 20 tabs through the brief and stage tools
    first: add a "Skip to pieces" link or move `#pieces` earlier (item 6).
36. The shelf re-sorts after a remove (Long sleeves moves from first to last in Sleeves,
    `c-after-escape-1440.jpg`). Keep the fixed order Long / Elbow / Bell, Knee / Midi, Knee / Slim / Wide.
37. The Remnant Room intro "Deadstock fabric, cut to your length" does not say why a SZUGAR visitor is there:
    add a line under the h1 in `fabric-shop/index.html` ("Cut your own capsule piece: wool crepe in Ink,
    Pearl and Camel, and an Oxblood remnant."), and link the Wool crepe card's "What it cuts" to the Studio.
38. Collection cards (`studio/collection/index.html`): add the piece count and faces under each look name
    ("4 pieces · all Ink") to repeat the puzzle on the page the judges browse.
39. Studio knowledge base still teaches chrome: `studio/skills/knowledge/15-colour.md` ("ember with chrome",
    "pearl holo", "chrome or holo on at most one piece"), `04-restraint.md`, `12-fabric.md`, `02-read-refs.md`
    and the generated `studio/skills/topics.json`. Rewrite the colour story to the capsule palette (Ink,
    Pearl, Camel, Oxblood; matte crepe) so a live assistant does not suggest chrome. (The vocabulary itself
    may keep chrome per BUILD-CAPSULE §1.9 #6.)
40. Proxy 8119 was not running (`scratch/servers/start.sh` starts it but it had died): restart it before the
    recording, or the [::1] shops fail in a browser.

## What works (keep)

- The route: every §1.8 label, two visible assistant steps for the wide legs, Save look / Your looks
  round trip, 0 errors, no sideways scroll, at both sizes.
- The honest refusal "The waistcoat has no sleeve zip. The crew top does." and the missing-join swap note.
- Pieces apart labels ("Crew top · Ink", "Long sleeves · Ink", ...) and the lit tapes on the skirt rings.
- Pipacs (sleeves on an Ink tee, "Reverses to Ink" with the two-dot swatch) and Kavics (contrasting Camel
  base so the zipped-on piece is obvious) are the clearest pictures of the idea on any site.
- How it works step 4 (Camel and Oxblood waistcoats side by side) and step 5 close-ups (tab, lacing).
- No Lode, silver, chrome, clasp or wrap anywhere a visitor or the assistant sees it.
