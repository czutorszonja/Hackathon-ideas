# The redesign checked with real tasks (BRIEF-UX §7)

Checked at 390 x 844 (phone: `isMobile`, touch) and 1440 x 900 in Chromium, from a fresh visit (a new
browser context each time), on the C5 tree (C5A renders + C5B), with the four sites at their local
origins. Scripts: `scripts/evidence/capsule-evidence.cjs` (tasks 3-5, keyboard, first screens),
`scripts/evidence/capsule-route.cjs` (tasks 1-2, the whole demo), `scripts/evidence/sheets.cjs`
(before / after pairs). The same flows are asserted in the test suite (`studio/tests/creator-browser`,
`demo-route`, `view-browser`, `ux-kit`, the partner and Remnant Room tests).

Results: **all six tasks pass at both sizes**, with no console or page error and no
sideways scroll (`docs/hero/evidence/evidence.json`: task 3 `worn` after each step, task 4 and task 5
`sameLook: true`, task 5 `shopClosed: true`; tasks 1 and 2 are steps of the route, `docs/hero/DEMO.md`).

| # | Task (BRIEF-UX §7, as written for the capsule) | Clicks from a fresh visit | Result | Evidence (`docs/hero/…`, each at 1440 and 390) |
|---|---|---|---|---|
| 1 | Find "Create a look" on the first Studio screen and reach the brief in one action | Home → **Try the sample** (first screen, both sizes; **Create** in the header too) | One tap opens Create on Tee + mini with the figure, its pieces and the brief ("Describe a change"); at 1440 the brief is in the first view, at 390 one scroll below the pieces | `screens/studio-home-first-*.jpg`, `demo/nokey/02-tee-mini-*.jpg` |
| 2 | Start the sample demo and change the outfit without a help section or measurements | Try the sample → shelf **Long sleeves → Attach** | The label changes to "Long-sleeve top + mini"; no measurement or help step on the way | `demo/nokey/03-long-sleeves-*.jpg` |
| 3 | Attach a piece, reverse only that piece, remove it, the garment in view (was "the wrap"; the capsule has no wrap) | Shelf **Bell sleeves → Attach** → Pieces in this look **Bell sleeves → Reverse** → **Remove** | Bell-sleeve top + mini; only the sleeves turn Pearl → Ink (top and mini unchanged); Tee + mini again, the sleeves waiting under Can attach; the figure stays in view at both sizes | `ux/task3-{1-attach,2-reverse-only-sleeves,3-remove}-*.jpg` |
| 4 | Find measurements and patterns from the creator, then return to the same look | **Fit to me** → **Back to the look** → **Make this look** → **Back to the look** | The measurement form and the pattern panel open as panels of Create; Back returns to the same pieces and faces | `ux/task4-{fit,make,back}-*.jpg` |
| 5 | Reach a compatible designer piece and return to the Studio with the outfit intact | Select the crew top → **Find compatible pieces** → **Show pieces from the collective** → **See at Pipacs** (new tab) → **Back to my look** → **Back to the look** | Pipacs opens with "From your Studio look · made to measure" and Back to my look; Back closes the shop tab and the Studio still shows the same look | `ux/task5-{studio,pipacs-arrival,back}-*.jpg` |
| 6 | Find a fabric and its price in The Remnant Room without going through policy content | Open The Remnant Room | The first screen lists fabrics with prices (Wool crepe £28.00 / m, what each length cuts); no policy page on the way | `screens/remnant-room-first-*.jpg` |

**Keyboard, focus and Back.** From the top of Studio Home, Tab reaches Skip to content, Studio, Create,
How it works, Collection, Ask, Pause (the hero loop) and **Try the sample**, with the Ink focus ring
visible (`ux/focus-try-the-sample-1440.jpg`). Create's Tab order (brief, Add photos, Create look, the
figure's controls, Pieces in this look) and Back from Fit to me are asserted in
`studio/tests/creator-browser.test.mjs`; every panel has a **Back to the look** button and the browser
Back returns to Create with the same look (task 4).

**Before and after, same sizes** (BRIEF-UX: Studio homepage, creator, one designer shop, The Remnant
Room): `ux/pairs/{studio-home,studio-create,pipacs,remnant-room}-{1440,390}.jpg`. Before = the wave-0
screenshots of main (`docs/hero/before/`, 3 Dec 2026); after = this package's screenshots.

**The short demo's exact clicks:** `docs/hero/DEMO.md`. **What was removed, moved or renamed:**
`docs/hero/CHANGES.md`. **What could not be verified:** `docs/hero/VERIFY.md`.

## Seen while capturing (for the next pass; not fixed here, C5B owns no site file)

Garment and page details seen in the frames above; C5B owns no site or garment file, so these are
for the next pass.

1. **Shoulder join on the long sleeves.** At the sleeve zip on both shoulders the drawn zip tape
   forms a small zigzag that stands off the cloth (front view, 1440: `demo/nokey/03-long-sleeves`,
   `10-ask-wide-two-steps`; worst in `puzzle/pieces-apart`, where the open zip loops read as wire).
2. **"Long sleeves attaches here" / "Knee legs attaches here".** The stage hotspot uses "attaches"
   with plural piece names (`demo/scripted/10-wide-step1-legs-off-1440.jpg`, `ux/task3-*`). "attach"
   or "Zip long sleeves on here" would read right.
3. **Phone framing of lengths and legs.** At 390 the Create stage frames the figure from head to
   mid-thigh, so the midi length and the wide legs, the two "new shape" beats, barely show
   (`demo/*/04-midi-390.jpg`, `11-wide-jumpsuit-390.jpg`). Pieces apart at 1440 also cuts off the
   lower half of the midi length (`puzzle/pieces-apart-1440.jpg`).
4. **A stale note.** The green note "Tee + mini: a Pearl crew top over an Ink mini…" stays under the
   brief after the look has changed (still there on the dress, `demo/nokey/07-pieces-apart-1440.jpg`).
5. **The found counter.** "N of 47 found" counts per tab, so a fresh tab wearing Tee + mini reads
   "0 of 47 found" (`demo/nokey/13-your-looks-390.jpg`) and a reopened look "1 of 47 found".
6. **The waistcoat reply.** "Waistcoat in place of Crew top" does not say that the sleeves came off
   with the crew top (refusal run, `puzzle/refusal-*`; known from C4).
7. **The Camel mini's hem.** On the Camel face a thin dark line shows at the hem: the Ink face's
   edge (`puzzle/reverse-colour-only.jpg`, middle).
8. **Pearl crepe up close.** The Pearl face's fine surface reads as rough plaster in close-ups
   (`puzzle/waist-tabs.jpg`, `puzzle/side-lacing.jpg`); at full length it is fine.
9. **The Oxblood swatch.** On The Remnant Room's first screen the Oxblood crepe card reads as a
   saturated red rather than oxblood (`screens/remnant-room-first-1440.jpg`).
10. **Reopened subtitle.** A reopened saved look is subtitled "Ready-made look · Sample figure"
    (`demo/nokey/14-reopened-390.jpg`), not as a saved look.
11. **Saving on a phone.** Typing "save it as Weekend" at 390 means scrolling down to Describe a
    change, so the moment of saving shows no garment (`demo/nokey/12-saved-390.jpg`); the Save look
    button keeps the figure in view (`demo/scripted/13-saved-390.jpg`).
