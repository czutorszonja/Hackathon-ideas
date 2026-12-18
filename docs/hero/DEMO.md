# The 90-second demo: SZUGAR capsule, "12 pieces. 47 garments."

**What it shows.** Twelve reversible everyday pieces in matte wool crepe zip and snap into 47 garments.
The judges see one figure change garment by garment: sleeves zip on, a length zips on, two pieces turn
inside out into a dress, the pieces come apart to show the zips, the assistant swaps the skirt for
trousers and then gives them a new shape, and the look is saved and reopened. Then, with a key, one
question crosses to the second site: the assistant asks The Remnant Room for the look's crepe after
the visitor allows it on a card.

- **Where:** the Studio preview `https://feature-hero-puzzleware.szugar-studio.pages.dev/` (its
  partner: the same alias on `szugar-remnant-room`), or locally `http://127.0.0.1:8080/` after
  `bash scratch/servers/start.sh`.
- **Branch / commit:** `feature/hero-puzzleware`. The evidence below was captured on the merged
  two-site tree of the retirement of Pipacs and Kavics (18 Dec 2026); the integration commit "Retire
  Pipacs and Kavics: two sites (Studio + The Remnant Room)" is the one to quote.
- **No AI key is needed.** Without a provider the two assistant beats are answered by the prepared
  example (`studio/samples/capsule-walkthrough.json`) through the same site actions the assistant
  uses; its replies begin "Without an AI key:" and the look's status reads "Sample look · no AI key
  needed". With a key, type the same sentences in **Ask**.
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
| after 1:30 (with a key) | Ask | Type **How much Ink and Pearl crepe do I need, and could The Remnant Room supply it?** A card asks to contact The Remnant Room (its host and the start of the request): **Allow**. | The same look; the reply gives the metres of each colour, The Remnant Room's stock and price, and its link. "Add it to my bag" would open the shop's own window, where the visitor confirms. | "The Studio's assistant asks a second site, the fabric shop, only after I allow it." |

Extras for questions: **See all 47** on Home (tap a cell to see its pieces); How it works (zip on, snap
together, new shape, turn inside out, grows with you); "put on the waistcoat", then "put the sleeves on
the waistcoat" for the honest refusal ("The waistcoat has no sleeve zip. The crew top does.");
**Make this look** → **Find cloth at The Remnant Room** to see the capsule's crepe in the shop and
come back with the look intact; **Change cloth** → **Other fabrics** (or ask "make the bell sleeves
in rust viscose") to make any piece in any fabric and colour The Remnant Room stocks, on request;
**Sleeves, lengths and legs** for the capsule's add-ons; **Fit to me** for measurements.

### The assistant turns, call by call (§1.8; at most 8 calls per turn)

| Sentence | Calls (in order) | Garment after |
|---|---|---|
| Swap the skirt for trousers. | `website_get_studio_state` · `website_change_outfit {do:"remove", piece:"n-mini"}` (the midi length comes off with it) · `website_change_outfit {do:"attach", piece:"n-shorts"}` · `website_change_outfit {do:"attach", piece:"n-trouser"}` | Long-sleeve jumpsuit |
| Make these wide-leg trousers. | `website_get_studio_state` · `website_change_outfit {do:"remove", piece:"n-trouser"}` · `website_change_outfit {do:"attach", piece:"n-wide"}` (two calls, so the change is visible) | Long-sleeve wide-leg jumpsuit |
| How much Ink and Pearl crepe do I need, and could The Remnant Room supply it? | `website_get_studio_state` (the metres per face) · `remnant_room {request:"<metres> Ink + <metres> Pearl wool crepe, 150 cm wide: in stock, and the price?"}` after the consent card; The Remnant Room's own agent then runs in this browser and calls its `website_check_stock` once per colour through the shop's bridge · the reply with the metres, the shop's answer and its link | Long-sleeve wide-leg jumpsuit (unchanged) |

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
  name). After the reopen step a third turn asks The Remnant Room for the cloth: the consent card is
  allowed by the script, The Remnant Room's network runs in the page as the Studio's partner, and the
  same scripted model answers its requests too (marked `(remnant_room)`). Every model request is listed
  in `demo/scripted/model-calls-<size>.md`.

| Run | Size | End to end, with screenshots | End to end, timing run (no screenshots) | Every label as §1.8 | Reopened = saved | Console and page errors | Sideways scroll | Model requests |
|---|---|---|---|---|---|---|---|---|
| No key (prepared example) | 1440 | 143.4 s | 114.7 s | yes, 14 of 14 | yes | 0 | none | 0 (no provider) |
| No key (prepared example) | 390 | 94.8 s | 91.9 s | yes, 14 of 14 | yes | 0 | none | 0 (no provider) |
| Scripted model | 1440 | 149.2 s to the reopen, 204.4 s with the cloth turn | 133.5 s to the reopen, 186.1 s with the cloth turn | yes, 15 of 15 | yes | 0 | none | 16 (12 Studio + 4 The Remnant Room) |
| Scripted model | 390 | 114.0 s to the reopen, 142.9 s with the cloth turn | 91.8 s to the reopen, 116.8 s with the cloth turn | yes, 15 of 15 | yes | 0 | none | 16 (12 Studio + 4 The Remnant Room) |

These runs are on the merged two-site tree (18 Dec 2026, the retirement of Pipacs and Kavics).

**Against the 90-second clock.** At 390 x 844 the no-key route keeps to the §1.8 clock: its timing run
ends at 91.9 s, and the scripted timing run reaches the reopen at 91.8 s, before the cloth turn that
follows the route. At 1440 x 900 the same runs end at 114.7 s (no key) and reach the reopen at 133.5 s
(scripted): software WebGL (SwiftShader) draws a stage of about 980 x 835 pixels there against about
390 x 420 on the phone, so each change takes longer to settle, and the delay adds up. On a real GPU the
1440 steps settle as fast as the 390 ones; that could not be measured here (`docs/hero/VERIFY.md` item
2). The paced runs with screenshots take longer again because a screenshot of the live stage costs
seconds in software rendering.

**Console.** No console error and no page error in any run. The scripted runs also log six 404s,
all to the stand-in provider, not to a site: `https://relay.invalid/v1/models` and
`https://relay.invalid/agent-manifest.json`, three times each (the Studio's runtime and The Remnant
Room's network both ask). The assistant runtime asks a provider for its model list and whether it is
an agent relay; the scripted model answers only chat completions. The no-key runs log no 404 at all.

**The scripted turns** (both sizes): turn 1 made 5 model requests (4 tool calls, then the reply),
turn 2 made 4 (3 tool calls, then the reply), turn 3 made 3 on the Studio's side
(`website_get_studio_state`, the `remnant_room` call, then the reply) and 4 on The Remnant Room's
(three `website_check_stock` calls, one per colour, then its answer), within the 8-call limit; every
tool result was `succeeded`. Each Studio request carried the Studio's real instructions (6,971
characters) and its 12 tools (11 website tools and `remnant_room`); The Remnant Room's requests
carried its own instructions (6,030 characters) and 4 tools. The full requests grew to about 66,500
characters by the fifth request of turn 1, because each `website_get_studio_state` and
`website_change_outfit` result is carried forward in the conversation. The first call, prompt and
tools, is 14,989 characters of the 16,000 budget (`studio/tests/agentified.test.mjs`). Between the
two calls of turn 2 the figure shows **Long-sleeve playsuit** (slim legs off, shorts on), captured as
frame 10 (both sizes). Turn 3's consent card reads "Contact The Remnant Room on your behalf?" and is
allowed; the reply gives the metres of each colour, The Remnant Room's stock and price, and the shop
link.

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
| Ask The Remnant Room (scripted only, after the route) | The consent card names The Remnant Room and is allowed; The Remnant Room's agent answers (at least two of its model requests); the reply shown in the chat holds the shop link (`pageFacts.fabricShop.url`) | none | `16-ask-cloth-consent, 17-ask-cloth-reply` |

Every frame exists at `-1440.jpg` and `-390.jpg`. The labels, replies, pieces worn and timings of each run are in `route-<size>.json` beside the frames.

Every frame, strip and timing here is from the runs on the merged two-site tree (18 Dec 2026); the stage is given
one drawing frame after it scrolls back into view on a phone, so no frame shows an empty stage.

### Other evidence (BUILD-CAPSULE §4 C5B item 2)

| What | Files |
|---|---|
| First screens of the two sites | `screens/{studio-home,remnant-room}-first-{1440,390}.jpg` |
| Cloth for the look at The Remnant Room, and back (task 5) | `ux/task5-{studio,shop-arrival,back}-{1440,390}.jpg` |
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
| Colour-only reverse (the mini, Ink to Camel) | stage mesh hash `f5f42ed7` before and after (the same geometry); outline difference 5 of 46,418 garment pixels (0.01%, edge anti-aliasing) |
| Pieces apart | label "4 pieces", tags Crew top · Ink, Long sleeves · Ink, Mini · Ink, Midi length · Ink (both sizes) |
| Mid-swap | stage clock held 850 ms into the 1.2 s swap; after: "Same shorts, new legs. Wide legs in place of the slim ankle legs, at the same zip." |
| Missing-join refusal | "put on the waistcoat" answers "Waistcoat on in place of the crew top. Long sleeves came off and wait under Can attach: the waistcoat has no sleeve zip."; then "put the sleeves on the waistcoat" gives "The waistcoat has no sleeve zip. The crew top does."; the look stays Waistcoat + mini; the shelf's Sleeves row reads "Needs the crew top · 3" |
| Grid of 47 | 5 tops down the side, 7 lowers across the top, 35 pairs; one tapped cell (Tee mini dress) lists Crew top · Ink and Mini · Ink |
| First screens | no console or page error and no sideways scroll on either site at either size |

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

The scripts serve the two sites from the checkout itself (Playwright routes, no ports); `--live` uses
the long-running servers instead (`scratch/servers/start.sh`: the Studio on 127.0.0.1:8080, The
Remnant Room on localhost:8081).
