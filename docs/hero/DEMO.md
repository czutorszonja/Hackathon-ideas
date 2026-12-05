# The 90-second demo: SZUGAR capsule, "12 pieces. 47 garments."

**What it shows.** Twelve reversible everyday pieces in matte wool crepe zip and snap into 47 garments.
The judges see one figure change garment by garment: sleeves zip on, a length zips on, two pieces turn
inside out into a dress, the pieces come apart to show the zips, the assistant swaps the skirt for
trousers and then gives them a new shape, and the look is saved and reopened.

- **Where:** the Studio preview `https://feature-hero-puzzleware.szugar-studio.pages.dev/` (partners:
  the same alias on `szugar-pipacs`, `szugar-kavics`, `szugar-remnant-room`), or locally
  `http://127.0.0.1:8080/` after `bash scratch/servers/start.sh`.
- **Branch / commit:** `feature/hero-puzzleware`, wave C5 (C5A renders `760cd22` + C5B evidence and
  docs; the integrator's wave commit is the one to quote).
- **No AI key is needed.** Without a provider the two assistant beats are answered by the prepared
  example (`studio/samples/capsule-walkthrough.json`), labelled "Prepared example", through the same
  site actions the assistant uses. With a key, type the same sentences in **Ask**.
- **Plan:** `scratch/hero/capsule/BUILD-CAPSULE.md` §1.8 (this script follows it exactly).

## The script (§1.8): clicks, exact sentences, and what to say

Say the line in the right-hand column while the step happens. Clicks are the same at 1440 and on a
phone (on a phone the shelf and the pieces sit under the figure: scroll down to them, then back up).

| Time | Where | Do this | The figure shows (label above it) | Say |
|---|---|---|---|---|
| 0:00-0:08 | Home | Let the hero loop run a moment, then tap **Try the sample**. | Hero loop, headline "12 pieces. 47 garments.", the grid of 47 below | "Twelve pieces. Forty-seven garments. Everything zips and snaps together, and every piece turns inside out." |
| 0:08-0:14 | Create | Nothing: point at the figure and the shelf rows (Tops, Sleeves, Skirt lengths, Shorts and legs). | **Tee + mini**: the Pearl crew top over the Ink mini, thin tonal zips at the joins | "This is two pieces: a crew top and a mini." |
| 0:14-0:20 | Create | Shelf, **Sleeves** row: **Long sleeves → Attach**. | **Long-sleeve top + mini**: the sleeves slide in and the zip lights | "Sleeves zip onto the cap of the top." |
| 0:20-0:26 | Create | Shelf, **Skirt lengths** row: **Midi length → Attach**. | **Long-sleeve top + midi skirt** | "A length zips onto the hem of the mini." |
| 0:26-0:33 | Create | **Pieces in this look**: tap **Crew top → Reverse**, then **Long sleeves → Reverse**. | **Long-sleeve midi dress**: all four pieces Ink, so the top and skirt read as one dress | "Same pieces, second face. When every piece shows the same colour it's a dress." |
| 0:33-0:38 | Create | **Pieces apart** (over the figure), then **Pieces apart** again to close. | **4 pieces**, each labelled (Crew top · Ink, Long sleeves · Ink, Mini · Ink, Midi length · Ink) | "Four pieces, four zips." |
| 0:38-0:55 | Ask | Open **Ask** (top right) and type **Swap the skirt for trousers.** Without a key, type `swap the skirt for trousers` in **Describe a change** and press **Edit this look**. | **Long-sleeve jumpsuit**: the mini and its length come off, the shorts and slim ankle legs go on | "The assistant uses the same zips: skirt off, shorts and legs on." |
| 0:55-1:12 | Ask | Type **Make these wide-leg trousers.** (no key: `make these wide-leg trousers`). | First the slim legs come off (**Long-sleeve playsuit**), then the wide legs zip on: **Long-sleeve wide-leg jumpsuit**. Reply: "Same shorts, new legs: I unzipped the slim ankle legs and zipped on the wide legs." | "Take off a length, zip on a new shape." |
| 1:12-1:22 | Create | **Save look** (under Pieces in this look). To give it the name Weekend, type `save it as Weekend` in Describe a change instead. | The look is saved in this browser | "Save it." |
| 1:22-1:30 | Your looks | **Your looks** (beside the look name), then the saved look. | The same four pieces and faces return: **Long-sleeve wide-leg jumpsuit** | "And it comes back exactly as it was." |

Extras for questions: **See all 47** on Home (tap a cell to see its pieces); How it works (zip on, snap
together, new shape, turn inside out, grows with you); "put on the waistcoat", then "put the sleeves on
the waistcoat" for the honest refusal ("The waistcoat has no sleeve zip. The crew top does.");
**Find compatible pieces** on a selected piece to reach Pipacs or Kavics and come back with the look
intact; **Fit to me** and **Make this look** for measurements and patterns.

### The assistant turns, call by call (§1.8; at most 8 calls per turn)

| Sentence | Calls (in order) | Garment after |
|---|---|---|
| Swap the skirt for trousers. | `website_get_studio_state` · `website_change_outfit {do:"remove", piece:"n-mini"}` (the midi length comes off with it) · `website_change_outfit {do:"attach", piece:"n-shorts"}` · `website_change_outfit {do:"attach", piece:"n-trouser"}` | Long-sleeve jumpsuit |
| Make these wide-leg trousers. | `website_get_studio_state` · `website_change_outfit {do:"remove", piece:"n-trouser"}` · `website_change_outfit {do:"attach", piece:"n-wide"}` (two calls, so the change is visible) | Long-sleeve wide-leg jumpsuit |

## Evidence: the route run twice, at both sizes

`scripts/evidence/capsule-route.cjs` drives the real pages in Chromium at 1440 x 900 and 390 x 844
(phone: `isMobile`, touch), deviceScaleFactor 1, on the §1.8 clock, and checks the garment label at
every step, the saved look on reopening, console errors and sideways scroll.

- **No-key run** (`--mode nokey`): the two assistant sentences are typed into Describe a change and
  answered by the **prepared example**; the look is saved by typing `save it as Weekend`.
- **Scripted-model run** (`--mode scripted`): the sentences go through **Ask** to the Studio's real
  assistant runtime (its real instructions and tool schemas; the page runs every tool). The provider is
  a **scripted model** (`https://relay.invalid`, answered inside the script, never contacted): each
  model request is answered with the next call of the plan above. That shows the site side of a live
  turn, not a model's choice. The look is saved with the **Save look** button (it takes the garment's
  name). Every model request is listed in `demo/scripted/model-calls-<size>.md`.

| Run | Size | End to end, with screenshots | End to end, timing run (no screenshots) | Every label as §1.8 | Reopened = saved | Console and page errors | Sideways scroll | Model requests |
|---|---|---|---|---|---|---|---|---|
| No key (prepared example) | 1440 | 119.6 s | 106.6 s | yes, 14 of 14 | yes | 0 | none | 0 (no provider) |
| No key (prepared example) | 390 | 92.5 s | 91.5 s | yes, 14 of 14 | yes | 0 | none | 0 (no provider) |
| Scripted model | 1440 | 134.7 s | 114 s | yes, 14 of 14 | yes | 0 | none | 9 |
| Scripted model | 390 | 95.9 s | 91.3 s | yes, 14 of 14 | yes | 0 | none | 9 |

**Against the 90-second clock.** At 390 x 844 the route keeps to the §1.8 clock: the timing runs end at
91.5 s (no key) and 91.3 s (scripted), every step within about 6 s of its slot, the assistant turns
within 13 s. At 1440 x 900 the same runs end at 106.6 s and 114 s: software WebGL (SwiftShader) draws a
stage of about 980 x 835 pixels there against about 390 x 420 on the phone, so each change takes
longer to settle (the two Reverse steps end 9 s and 17 s behind their slots, against 1 s at 390), and
the delay adds up. On a real GPU the 1440 steps settle as fast as the 390 ones; that could not be
measured here (`docs/hero/VERIFY.md` item 2). The paced runs with screenshots take longer again
(92.5-134.7 s) because a screenshot of the live stage costs seconds in software rendering.

**Console.** No console error and no page error in any run. The scripted runs also log three 404s,
all to the stand-in provider, not to a site: `https://relay.invalid/v1/models` (twice) and
`https://relay.invalid/agent-manifest.json`. The assistant runtime asks a provider for its model list
and whether it is an agent relay; the scripted model answers only chat completions. The no-key runs
log no 404 at all.

**The scripted turns** (both sizes): turn 1 made 5 model requests (4 tool calls, then the reply),
turn 2 made 4 (3 tool calls, then the reply), within the 8-call limit; every tool result was
`succeeded`. Each request carried the Studio's real instructions (6,977 characters) and its 14 tools;
the full requests grew to about 65,000 characters by the fifth request of turn 1, because each
`website_get_studio_state` and `website_change_outfit` result is carried forward in the conversation.
Between the two calls of turn 2 the figure shows **Long-sleeve playsuit** (slim legs off, shorts on),
captured as frame 10.

The reopen step opens the Studio **in a new tab** (a fresh Create, Tee + mini) before Your looks, so
the reopened look comes from the browser's saved looks, not from the tab's own state.

### Every §1.8 step and its frames

Frames are `docs/hero/demo/<run>/<NN>-<step>-<size>.jpg`; the contact strips
`docs/hero/demo/{nokey,scripted}-strip-{1440,390}.jpg` show each run on one page.

| §1.8 step (time) | What is checked | No-key frames | Scripted frames |
|---|---|---|---|
| Home (0:00) | Headline, hero loop, grid below | `01-home` | `01-home` |
| Try the sample (0:06) | Label **Tee + mini** | `02-tee-mini` | `02-tee-mini` |
| Long sleeves (0:14) | **Long-sleeve top + mini**; shelf message "Long sleeves zipped on." | `03-long-sleeves` | `03-long-sleeves` |
| Midi length (0:20) | **Long-sleeve top + midi skirt** | `04-midi` | `04-midi` |
| Reverse top, then sleeves (0:26-0:33) | Top Ink, then **Long-sleeve midi dress**; all four pieces on their Ink face | `05-reverse-top, 06-dress` | `05-reverse-top, 06-dress` |
| Pieces apart, closed (0:33-0:38) | **4 pieces** with the four tags; closed: the dress again | `07-pieces-apart` | `07-pieces-apart` |
| "Swap the skirt for trousers." (0:38) | **Long-sleeve jumpsuit**; reply shown; the steps or calls listed | `08-ask-swap-reply, 09-long-jumpsuit` | `08-ask-swap-sheet, 09-long-jumpsuit` |
| "Make these wide-leg trousers." (0:55) | Two calls, the playsuit between them, then **Long-sleeve wide-leg jumpsuit**; reply "Same shorts, new legs: …" | `10-ask-wide-two-steps, 11-wide-jumpsuit` | `10-wide-step1-legs-off, 11-ask-wide-sheet, 12-wide-jumpsuit` |
| Save (1:12) | No key: "Saved as Weekend."; scripted: **Save look** ("Saved. Reopen it from Your looks.") | `12-saved` | `13-saved` |
| New tab, Your looks (1:18-1:22) | A fresh Create (**Tee + mini**); the saved look listed | `13-your-looks` | `14-your-looks` |
| Reopen (1:22-1:30) | **Long-sleeve wide-leg jumpsuit**, the same four pieces and faces as saved (`sameAsSaved`) | `14-reopened` | `15-reopened` |

Every frame exists at `-1440.jpg` and `-390.jpg`. The labels, replies, pieces worn and timings of each run are in `route-<size>.json` beside the frames.

At the C5 close two phone frames of the no-key run, `09-long-jumpsuit-390` and `11-wide-jumpsuit-390`, showed an empty stage. The stage stops drawing while it is off screen, and the script took the screenshot in the same instant it scrolled the stage back. Someone scrolling never sees this: the stage draws again on its next frame, about 100 ms later under software rendering. `capsule-route.cjs` now waits for that frame. The two frames were captured again from a no-key run at 390 (same steps, same labels; total 93.9 s; no errors) and the phone strip was rebuilt. The other frames and the timings in `route-390.json` are from the original run.

### Other evidence (BUILD-CAPSULE §4 C5B item 2)

| What | Files |
|---|---|
| First screens of the four sites | `screens/{studio-home,pipacs,kavics,remnant-room}-first-{1440,390}.jpg` |
| The 47-garment grid; one cell tapped | `screens/garment-grid-{1440,390}.jpg`, `screens/garment-grid-tap-{1440,390}.jpg` |
| Pieces apart (the dress, four labels) | `puzzle/pieces-apart-{1440,390}.jpg` |
| The mid-swap (slim legs off, wide legs sliding up to the same shorts; the stage clock held 850 ms into the 1.2 s swap) and the result | `puzzle/mid-swap-{1440,390}.jpg`, `puzzle/after-swap-{1440,390}.jpg` |
| Waist adjuster tabs, close up (mini Camel, shorts Ink) | `puzzle/waist-tabs.jpg` (`waist-tab-{mini,shorts}.jpg`) |
| Side lacing, close up, laced in and let out | `puzzle/side-lacing.jpg` (`side-lacing-{laced-in,let-out}.jpg`) |
| Save and reopen | route frames `saved`, `your-looks`, `reopened` (both runs, both sizes); `route-<size>.json` `sameAsSaved` |
| The missing-join refusal (sleeves on the waistcoat) | `puzzle/refusal-sleeves-on-waistcoat-{1440,390}.jpg`, `puzzle/refusal-shelf-{1440,390}.jpg` (Sleeves: "Needs the crew top") |
| A colour-only reverse keeps the cut | `puzzle/reverse-colour-only.jpg`: before, after, outline difference; numbers below |

| Number | Value |
|---|---|
| Colour-only reverse (the mini, Ink to Camel) | stage mesh hash `4c6ed55f` before and after (the same geometry); outline difference 25 of 45,883 garment pixels (0.05%, edge anti-aliasing) |
| Pieces apart | label "4 pieces", tags Crew top · Ink, Long sleeves · Ink, Mini · Ink, Midi length · Ink (both sizes) |
| Mid-swap | stage clock held 850 ms into the 1.2 s swap; after: "Same shorts, new legs. Wide legs in place of Slim ankle legs, at the same zip." |
| Missing-join refusal | after "put on the waistcoat", "put the sleeves on the waistcoat" gives "The waistcoat has no sleeve zip. The crew top does."; the look stays Waistcoat + mini; the shelf's Sleeves row reads "Needs the crew top · 3" |
| Grid of 47 | 5 tops down the side, 7 lowers across the top, 35 pairs; one tapped cell (Tee mini dress) lists Crew top · Ink and Mini · Ink |
| First screens | no console or page error and no sideways scroll on any of the four sites at either size |

All numbers: `docs/hero/evidence/evidence.json`. Image sources: `docs/hero/IMAGES.md`. What this
evidence cannot show: `docs/hero/VERIFY.md`.

## Re-running it

```sh
node scripts/evidence/capsule-route.cjs --mode nokey        # docs/hero/demo/nokey/
node scripts/evidence/capsule-route.cjs --mode scripted     # docs/hero/demo/scripted/
node scripts/evidence/capsule-route.cjs --mode nokey --no-frames   # timing run, no screenshots
node scripts/evidence/capsule-evidence.cjs                  # screens/, puzzle/, ux/, evidence/evidence.json
node scripts/evidence/sheets.cjs                            # contact strips and before/after pairs
node scripts/evidence/images-index.mjs                      # docs/hero/IMAGES.md (--check to verify)
```

The scripts serve the four sites from the checkout itself (Playwright routes, no ports); `--live` uses
the long-running servers instead (`scratch/servers/start.sh`, with the `[::1]` sites through the
proxy on 127.0.0.1:8119).
