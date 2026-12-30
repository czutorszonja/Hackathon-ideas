# The redesign checked with real tasks (BRIEF-UX §7)

Checked at 390 x 844 (phone: `isMobile`, touch) and 1440 x 900 in Chromium, from a fresh visit (a new
browser context each time), on the C5 tree (C5A renders + C5B) and again on the CF tree, with the four sites (as they
were then) at their local origins. Re-captured by CEA on the Capsule CF tree (`b374bde`, the judges' fixes) with the same
scripts; every image under `docs/hero/{demo,screens,puzzle,ux}` is from that run. Scripts: `scripts/evidence/capsule-evidence.cjs` (tasks 3-5, keyboard, first screens),
`scripts/evidence/capsule-route.cjs` (tasks 1-2, the whole demo), `scripts/evidence/sheets.cjs`
(before / after pairs). The same flows are asserted in the test suite (`studio/tests/creator-browser`,
`demo-route`, `view-browser`, `ux-kit` and the Remnant Room tests).

**Retirement (13 Dec 2026).** The partner shops SZUGAR × Pipacs and SZUGAR × Kavics were retired, so task 5
(which reached a piece in a shop now retired; its arrival stills were removed) is now a Remnant Room
task, and the before/after pairs no longer include a partner shop. The new task 5, the first
screens and the pairs are re-captured on the two-site tree at the retirement's integration; until then
the results below for task 5 are from a run of `capsule-evidence.cjs --only task5` on the retirement
branch before integration (same checks, not committed as images).

Results: **all six tasks pass at both sizes**, with no console or page error and no
sideways scroll (`docs/hero/evidence/evidence.json`: task 3 `worn` after each step, task 4 and task 5
`sameLook: true`, task 5 `shopClosed: true`; tasks 1 and 2 are steps of the route, `docs/hero/DEMO.md`).

| # | Task (BRIEF-UX §7, as written for the capsule) | Clicks from a fresh visit | Result | Evidence (`docs/hero/…`, each at 1440 and 390) |
|---|---|---|---|---|
| 1 | Find "Create a look" on the first Studio screen and reach the brief in one action | Home → **Try the sample** (first screen, both sizes; **Create** in the header too) | One tap opens Create on Tee + mini with the figure, its pieces and the brief ("Describe a change"); at 1440 the brief is in the first view, at 390 one scroll below the pieces | `screens/studio-home-first-*.jpg`, `demo/nokey/02-tee-mini-*.jpg` |
| 2 | Start the sample demo and change the outfit without a help section or measurements | Try the sample → shelf **Long sleeves → Attach** | The label changes to "Long-sleeve top + mini"; no measurement or help step on the way | `demo/nokey/03-long-sleeves-*.jpg` |
| 3 | Attach a piece, reverse only that piece, remove it, the garment in view (was "the wrap"; the capsule has no wrap) | Shelf **Bell sleeves → Attach** → Pieces in this look **Bell sleeves → Reverse** → **Remove** | Bell-sleeve top + mini; only the sleeves turn Pearl → Ink (top and mini unchanged); Tee + mini again, the sleeves waiting under Can attach; the figure stays in view at both sizes | `ux/task3-{1-attach,2-reverse-only-sleeves,3-remove}-*.jpg` |
| 4 | Find measurements and patterns from the creator, then return to the same look | **Fit to me** → **Back to the look** → **Make this look** → **Back to the look** | The measurement form and the pattern panel open as panels of Create; Back returns to the same pieces and faces | `ux/task4-{fit,make,back}-*.jpg` |
| 5 | Find the cloth for the look at The Remnant Room and return to the Studio with the outfit intact | **Make this look** → **Find cloth at The Remnant Room** (new tab) → the capsule's wool crepe card → close the shop tab → **Back to the look** | The shop opens on its fabrics; the Wool crepe card says what one face of each piece cuts (0.9 m: one crew top, …) and links back to the Studio; after the tab closes the Studio still shows Tee + mini (`sameLook: true`, `shopClosed: true`), no console error, no sideways scroll | `ux/task5-{studio,shop-arrival,back}-*.jpg` |
| 6 | Find a fabric and its price in The Remnant Room without going through policy content | Open The Remnant Room | The first screen lists fabrics with prices (Wool crepe £28.00 / m, what each length cuts); no policy page on the way | `screens/remnant-room-first-*.jpg` |

**Keyboard, focus and Back.** From the top of Studio Home, Tab reaches Skip to content, Studio, Create,
How it works, Collection, Ask, Pause (the hero loop) and **Try the sample**, with the Ink focus ring
visible (`ux/focus-try-the-sample-1440.jpg`). Create's Tab order (brief, Add photos, Create look, the
figure's controls, Pieces in this look) and Back from Fit to me are asserted in
`studio/tests/creator-browser.test.mjs`; every panel has a **Back to the look** button and the browser
Back returns to Create with the same look (task 4).

**Before and after, same sizes** (BRIEF-UX: Studio homepage, creator and the shop, The Remnant Room;
the designer shop pair went with the retired Pipacs site): `ux/pairs/{studio-home,studio-create,remnant-room}-{1440,390}.jpg`. Before = the wave-0
screenshots of main (`docs/hero/before/`, 3 Dec 2026); after = the CF-tree screenshots.

**The short demo's exact clicks:** `docs/hero/DEMO.md`. **What was removed, moved or renamed:**
`docs/hero/CHANGES.md`. **What could not be verified:** `docs/hero/VERIFY.md`.

## Seen while capturing (status on the CF tree)

The C5 capture listed eleven garment and page details. The judges' fixes (Capsule CF) closed some;
the CF-tree frames show where each stands. CEA owns no site or garment file, so the open ones are for
the next pass.

| # | Seen at C5 | On the CF tree | Frames |
|---|---|---|---|
| 1 | Zip tape zigzag at the long-sleeve shoulder joins; open zip loops read as wire in Pieces apart | **Partly.** The zigzag is gone (clean cap join ring), but with the sleeves selected the join reads as a dark line on Pearl rather than a fine tonal tape, and in Pieces apart the two open rings at each shoulder still read a little like wire | `demo/nokey/03-long-sleeves-1440.jpg`, `puzzle/pieces-apart-1440.jpg` |
| 2 | "Long sleeves attaches here" | **Fixed.** Pairs say "attach" ("Long sleeves attach here", "Knee legs attach here"), single pieces "attaches" | `demo/nokey/02-tee-mini-1440.jpg`, `demo/scripted/10-wide-step1-legs-off-1440.jpg` |
| 3 | At 390 the stage frames head to mid-thigh, so the midi and wide legs barely show; Pieces apart at 1440 cuts off the midi | **Open.** Same at 390; at 1440 the midi hem and the wide-leg hems also fall below the stage (cut at the shin). The camera does not step back for longer lowers | `demo/nokey/04-midi-390.jpg`, `11-wide-jumpsuit-{1440,390}.jpg`, `puzzle/pieces-apart-1440.jpg` |
| 4 | The green note "Tee + mini: …" stays after the look changes | **Fixed.** The note clears on every outfit change | `demo/nokey/10-ask-wide-two-steps-1440.jpg` |
| 5 | "N of 47 found" counts per tab ("0 of 47" on a fresh tab) | **Partly.** The worn set counts on load (a fresh tab with Tee + mini reads "1 of 47 found"), but the count still starts again in each tab ("2 of 47" on the reopened look) | `demo/nokey/13-your-looks-390.jpg`, `14-reopened-1440.jpg` |
| 6 | "Waistcoat in place of Crew top" does not say the sleeves came off | **Fixed.** "Waistcoat on in place of the crew top. Long sleeves came off and wait under Can attach: the waistcoat has no sleeve zip." | `puzzle/refusal-sleeves-on-waistcoat-*.jpg`, `evidence/evidence.json` |
| 7 | A thin dark line at the Camel mini's hem (the Ink face's edge) | **Open.** Still visible on the front view, with small square corners at the side seams | `puzzle/reverse-colour-only.jpg` (middle) |
| 8 | Pearl crepe reads like plaster in close-ups | **Better.** The finer crepe relief reads as cloth in the waist-tab and lacing close-ups | `puzzle/waist-tabs.jpg`, `puzzle/side-lacing.jpg` |
| 9 | The Oxblood crepe card reads saturated red | **Open.** The Remnant Room's Oxblood card is still a bright red beside the burgundy-brown on the figure | `screens/remnant-room-first-1440.jpg` |
| 10 | A reopened saved look is subtitled "Ready-made look · Sample figure" | **Open.** Unchanged | `demo/nokey/14-reopened-{1440,390}.jpg` |
| 11 | Saving by typing at 390 scrolls the figure away | **As designed.** The Save look button keeps the figure in view (the scripted run uses it) | `demo/nokey/12-saved-390.jpg`, `demo/scripted/13-saved-390.jpg` |
