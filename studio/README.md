# SZUGAR Studio, agentified

SZUGAR Studio measures you, finds your fit band or drafts made-to-measure patterns, and builds
an outfit from a 12-piece reversible capsule whose sleeves, lengths and legs zip on; its
assistant works with a second agentic site, The Remnant Room, which supplies deadstock crepe cut
to the Studio's patterns, through consent-gated calls and the shop's own basket window.

SZUGAR makes modular, reversible **Puzzleware** that grows with your body: bases (bodice, skirt
base, shorts base) and pieces that zip on (sleeves, skirt lengths, trouser legs), each two full
layers in two colours. Every piece follows the **SZUGAR Fit Standard** (`js/standard.js`, a copy
of `standard/szugar-fit-standard.js`), so the pieces join and fit. The standard is
shared by every maker in the collective; it is not free to reuse (see `LICENSE` at the top of the repository).

## The collective

New fittings in **Ask the studio** and **Create** open with the sleeveless Level bodice
and a mini: a level boat neck and an even hem. Under **Change colour**, choose a
whole outfit or edit individual pieces. Seven curated palettes (Sunset, Espresso, Cherry,
Caramel, Sorbet, Butter and Rosewood), “one colour” and “tonal” style the whole figure in
one undo, outward faces and matching sample attachments included; the mini and its zip-on
panel take the same shade. The new colours are demo lots in the fabric shop.

### The stylist (`js/stylist.js`)

A piece fitted without a word about colour is coordinated with what stays on the figure: a
zip-on panel, leg or sleeve takes the very fabric of the piece it joins (one garment), another
garment goes with the look (one colour, two quiet fabrics, one accent, a shared palette). The
figure's own styling is kept: whatever the visitor chose stays until they change it, a swap
keeps the palette they asked for, and “show the original designer version” (or **Original
design** in the Marketplace) puts a maker's fabric back. Each piece records who chose its fabric
(`chosen`: `maker`, `stylist`, `palette:<id>` or `visitor`). The Marketplace searches by
style, cut and occasion with the colours asked for applied on top: it says when a colour is
the closest the Remnant Room has rather than exact, when a fabric is on request, and what a
change of fabric does to the hang. The catalogue is the only source of fabrics, colours, stock
and prices. docs/brand.md §15 holds the principles.

Choose **Add mini sleeves** or ask “Add the mini
sleeves”, “Swap to long sleeves” or “Make it sleeveless”. The sleeves have their own
colour and reverse face. Their pattern includes the sleeve head, so the bodice can
be cut on its own. The detachable armhole fastening is a prototype and needs a toile.
The original film, its frame selections and previously saved outfits keep their cuts and colours.

**Marketplace** (`#market`) brings the original design collective into the Studio.
There are 69 sample designs across 12 styles. The original nine and the ten in-house additions are in `js/collective-data.js`.
The 50 in `js/editions.js` include 24 designs by ten fictional partner labels and 26 by
sixteen fictional independent designers. Each has a Studio cut and a suggested supplier swatch.
Every design has two photographs in `media/collective/`: on the mannequin, with what zips off coming off (`js/apart.js`;
what is not for sale is dimmed, in the same colour, under a cutting-paper grid and inside a dashed line),
and each piece on a hanger of its own (`js/hanger.js`), with the maker's finish (`js/decor.js`). A two-piece design is
numbered and priced as piece 1, piece 2 or both. Each listing explains which prints, embroidery or trims to
add separately after drafting. **Shown on** puts every picture on one size: each design was also photographed on
every UK size, 4 to 26 (`media/collective/uk<size>/`, made by `scripts/collective-photos/sizes.cjs` and `sizes.py`). It is the
same size as the figure in Create, so a size said in the chat is chosen here too (`js/shown-size.js`). An opened
design is drawn on the visitor's own shape when they have given one.

Try a mix of two designers. Filter **Sleeves → Folk & western → Independent designers**, open
**Ask the studio** and send the suggested brief. Say “Try the first one” to fit Flóra Beke’s
Poppy field sleeves. Ask “Find me a red motorsport top” and choose Gridline’s Apex racing top.
The sleeves stay attached when you swap the top.

To keep a base you already wear, start with the capsule mini. Ask “Keep my mini and show me
a flared skirt panel”, then “Try the first one”. Ask “Show me a knee-length pencil panel”
and try the first match again. The same mini stays on. Use **Undo** to go back one panel or
**Pattern PDF** to download just the panel. With shorts on, try “Show me wide trouser legs”.
The ten panels and ten pairs of legs are the detachable parts of existing designs. The
coloured diagrams show what changes. **Panel only** and **Legs only** keep the current
base and use the same demo licence as the full set. Studio checks the join before fitting.

Panels and legs start in the outward fabric of the mini or shorts when it is a Remnant
Room fabric. Choose **Original** for the maker’s sample, or pick another swatch. On the
mannequin, open **Change colour** and choose the piece to recolour. Try “Make just the
panel purple” and “Match the panel to my mini” in Ask. The reverse keeps its own colour.
The diagrams and mannequin show the fitting. The catalogue photos keep the original styling.

1. Open **Ask** and type “Browse the collective for purple Gothic pieces with a modern metallic edge”.
   Alternatively, open **Marketplace**, choose a style example, click **Ask the studio** and send.
2. Say “Try the first one” and then “Try the second one”. The Vesper bishop sleeves stay on
   when the Axis top replaces the crew top. The existing waistcoat has no sleeve zip, so the
   same sleeves cannot be fitted to it. Open any photo to change fabric and try the piece.
3. Ask “How much fabric do I need?” for the cutting room’s estimate. The fabric picker reads the
   supplier catalogue. Stock enquiries still go through the existing consent flow.
4. Open **Pattern PDF** or **Create → Make this look**. Select a piece or the outfit and A4 or
   US Letter, then **Download PDF**. Print at actual size. Check the 5 cm square before taping
   with the 1 cm overlap. The vector export uses the same geometry as **Print at home**.
5. To show the designer side, choose **Marketplace → List a piece**. Use a piece you designed,
   add your own image, tags, price and description, then publish. A demo licence records
   the pattern price. Fabric is separate. This is a local simulation with no
   payment or access control. Listings and licence receipts are kept in the current browser
   and origin (`szugar.collective.v1` and `szugar.licences.v1`). A listing stores a cut and
   fabric, excluding the maker’s measurement profile, scans, reference photos and chat.

Without a provider key, the scripted agent uses the same page tools for discovery and fitting
as a connected model. Matching uses style synonyms, tags, designer names, garment types and the
supplier’s fabric list. Browsing doesn’t change the outfit. Fitting a match is a separate action
and can be undone. Neither action publishes a listing or records a licence.

## The capsule: 12 pieces, 47 garments

The Studio demonstrates the idea with the SZUGAR capsule (`js/capsule.js`): twelve reversible
everyday pieces in matte wool crepe that zip and snap into 47 garments.

| Group | Pieces (side 1 / side 2) | Joins |
| --- | --- | --- |
| Tops | Crew top (Pearl / Ink), Waistcoat (Camel / Oxblood) | sleeves zip in at the armhole (the plain crew top: onto its cap); the waistcoat has no sleeve zip |
| Sleeves | Long, Elbow, Bell (Pearl / Ink) | at the armhole; on the crew top's cap, 10 cm below the shoulder point |
| Skirt | Mini base, Knee length (pencil), Midi length (A-line) (Ink / Camel) | a length zips on 36 cm below the waist |
| Trousers | Shorts base, Knee legs, Slim ankle legs, Wide legs (Ink / Camel) | legs zip on 6 cm below the crotch |

A garment is a distinct set of pieces: 5 top states (the crew top alone or with one sleeve
pair, and the waistcoat) and 7 lower states give 5 + 7 + 5 × 7 = 47 (`garmentCount()`).
Colourways and reversals are not counted. Any piece can be made in any fabric and colour The
Remnant Room stocks, on either face (**Change fabric** under **Sewing patterns**). A top with a lower is named a dress, playsuit or
jumpsuit only when every worn face matches in colour; otherwise it is "Top + lower"
(`lookName` in `js/copy.js`).

The views (one document, hash views):

1. **Home** (`#home`): "An open agentic website", "A few pieces. Endless outfits.", a loop of nine
   stills from Tee + mini to the Oxblood waistcoat, **Try the sample** (`?sample=capsule#create`;
   `?sample=1` and `?sample=hero` are aliases), then full pages (`css/home-pages.css`; on a desktop
   window `js/page-by-page.js` settles on one at a time): the story, the agents' workshop, **What the
   agents do** (`#agents`: one real order, with an **Ask the assistant** button and links to the
   agent manifest and network JSON), and How it works. The
   order's figures come from the site's own code (`scripts/home-blocks.mjs`). The twelve
   basics laid flat are on **How it works** (`#basics`); the 47 garments as a chart live on
   `collection/` (not linked from the nav).
2. **Create** (`#create`): the figure on its stage with the garment's name, and the chat beside it
   (under it on a phone). Everything is done by asking. The message box also takes up to three
   reference pictures (add, drop or paste) and voice typing (`js/chat-tools.js`). **History**
   (`#history`, `js/history.js`) keeps each chat with the design it made, in this browser only:
   open one to carry on, get its sewing patterns again, or delete it. Every change goes through one
   rule path (`page.assemble`, `js/assembly.js`): one sleeve pair, length or leg pair at a time,
   removing a base takes its pieces with it, and the waistcoat takes no sleeves. On the stage: Front
   · Side · Back, **Pieces apart** (what zips on slides off the mannequin; each piece's tag opens its
   own pattern), **Hide mannequin** and a View menu. Panels open beside the figure:
   **Size** (five tape measurements or a 3D scan from a phone, GLB/OBJ/PLY/STL measured in
   the browser; the fit band A–F per garment group, or made to measure, with the take-in and
   room to grow), **Sewing patterns** (full-size SVG and tiled PDF patterns, print at home on A4/Letter tiles, a
   DIY make list, both faces' metres, the cutting layout, leftovers and a link to The Remnant
   Room's deadstock, and **Change fabric**: the four capsule colours as quick swatches, or **Other
   fabrics**, any fabric and colour The Remnant Room stocks, for one piece or all of them, per
   face; a colour the shop has run out of is marked "on request").
3. **How it works** (`#how`): Zip on · Snap together · New shape · Turn it inside out · Grows
   with you (the waist-tab and side-lacing close-ups).
4. **Collection** (`collection/`): the six capsule looks and the 47 garments, as static pages.
5. **Ask**: the assistant, built into the page as a sheet. It runs in the visitor's browser, on
   the visitor's own LLM key, answers from the studio's real data and calls the studio's own
   functions on `App.page` (`js/app.js`). It changes the outfit the way the buttons do (a new
   shape is a remove then an attach, in separate calls, so the change shows), designs original
   garments from the visitor's words, reference pictures dropped into the chat, or both (see
   [Designing](#designing)), and it can ask The Remnant Room for deadstock fabric. Without
   a key, the same agent network still runs: the manifest's default router
   (`llm_router.base_url` `/fallback/v1`, `publisher_funded`) is a small script on this site
   (`fallback/script-model.mjs`, served by `fallback/worker.mjs` as the Pages `_worker.js`) that
   answers each agent's request as a model would, one step at a time. The tools run for real in
   the browser, the cutting room answers, and The Remnant Room is asked after the visitor allows
   it. The script takes no key (a request with one is refused) and keeps nothing; a visitor's own
   key goes straight from the browser to `llm_router.byok_router` (Otari by default) or the
   provider set up on Your AI setups (`ai.html`). Locally, `node scripts/dev-fallback.mjs 8082`
   serves the Studio with the script. The brief box's sample still plays
   `samples/capsule-walkthrough.json` (`js/sample-walkthrough.js`).

**How the garments are drawn.** In the browser, live, from the drafted patterns: the
"tailor-hang" method (`js/tailor-hang.js`) and the capsule draw path in `js/garment-mesh.js`
(zip tapes, waist tabs, the lacing close-up, the pieces-apart data), on a linen dressmaker's form
(`#7E6A5E`) in matte crepe with a fine normal and soft ambient occlusion (`js/preview3d.js`).
No Blender drape or baked model is loaded, and nothing runs on a server. The Blender scripts are
an offline comparison tool only, kept with the repository's scripts and never loaded by this site
(the root `README.md` says where; a test keeps every site file from referring to them).

Every piece on the stage is drafted here, so every piece is in the patterns and the fabric.
Plain HTML, CSS and JavaScript modules, no build step.

## Run it

From the repository root (`SKILL_DIR` is the agentify-website skill):

```shell
S=$SKILL_DIR/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

Open http://127.0.0.1:8080/. The runtime keeps its key cookie per host name and treats
only `localhost`, `127.0.0.1` and `[::1]` as local, so the two sites use two host names: the
studio (`127.0.0.1`) and the supplier (`localhost`).

Under **Ask the SZUGAR studio**, open **⚙ AI model settings** and add a key. The default is
hosted Otari with `alibaba/qwen3.8-flash`. On local hosts the runtime also keeps the key in
a cookie that any local page can read, so use a key with a low spending limit, and
**Delete setup** when you are done, then close the tab.

### Privacy

The studio uploads nothing, and scan files are measured in the browser. Your figures,
fit, outfit and fabric are kept in this browser tab (`sessionStorage`, by `js/keep.js`), so
following a link away and coming back, or reloading, finds your work as you left it; they
go when the tab is closed, or with **Start again** under the measurements (which you can
undo straight away). A scan file you chose to use is kept on the device in IndexedDB, one
per tab, so a reload can show it again: **Forget my scan** or **Start again** deletes it,
and so does the next visit to the studio after that tab is closed (a Web Lock tells an open
tab from a closed one, so a second tab never deletes the first one's scan). If you use the
assistant, it sends your messages, and the page data it reads (measurements included), to
the LLM provider you choose. Changes it makes run at once, with no dialog, and you can
change them back by asking. One action asks first: `book_fitting`, in the studio's own dialog. Reference pictures
stay in the tab (a message carries only a note that they are there, so the no-key script never gets one); when you ask for a design from them they are shrunk and sent to the same AI
provider to be described in words, and never to SZUGAR or The Remnant Room. With voice typing the
browser turns speech into words, in some browsers with its maker's own service; this site never gets the sound.

### Saved looks from the partner sites

Until 13 Dec 2026 the panel at `#compatible` listed pieces from two partner sites, SZUGAR ×
Pipacs and SZUGAR × Kavics, both now retired. A saved look that still holds one of their
pieces opens with the matching capsule piece (a partner's sleeves, length or legs as the
capsule's own); a piece with no match is left out quietly. The page contacts no other site when it loads.

## Page object (`App.page`, `js/app.js`)

One source of truth with a `version` counter. Operations return the new state, or
`{ok: false, reason, field}` and change nothing; none moves focus.

`loadSample('capsule', {wear?, look?})` (the prepared example), `assemble({do, piece?, with?,
name?})` (attach, swap, reverse, remove, undo, save, open: the same rules as the Pieces
buttons), `counter()` (`{worn, found, pieces: 12, garments: 47}`),
`setMeasurements(partial)`, `setFitMode({mode: 'band'|'measure', band?: 'A'..'F'|null})`,
`addModule({kind, options})`, `updateModule(index, options)`,
`removeModule(index)`, `usePreset(id)`, `setCloth(index|null, {side1?, side2?} | null)` (each
face a capsule colour `{colour}` or a Remnant Room fabric `{fabric, colour}`; an unknown pair is
refused, an out-of-stock colour is accepted and named "on request"; a face in a Remnant Room fabric
is laid at that fabric's own width, and every face the shop sells is bought in its cuts, at least
0.5 m in 0.1 m steps, so `getState().fabric.perFace` gives each face's `metres`, `widthCm` and
`priceGBP` as the shop would cut them), `setFabric({widthCm, directional})` (the width of your own
fabric: the capsule colours and studio prints),
`setPreview({motion, face, bodyChangeCm, autoRotate, outline, lookbook})`, `getState()`, the
read `estimateOutfit({measurements, modules, fit?, fabricWidthCm?})`, and the design calls
`startDesign({mode, request, focus})`, `makeDesign({mode, scope, design})` and
`draftPatternWithEngine({index, format})`. The view (`js/view.js`)
renders the state and calls these; drafting is `js/garments/index.js` (`draftOutfit`).

## What the assistant can do

**Three agents.** The network (`szugar_studio.hocon`) has a front agent, `szugar_studio_assistant`,
which talks to the visitor, and two internal agents: `szugar_cutting_room`, which the front agent
asks about patterns and fabric (spec §6: a two-agent network that calls an internal agent and a
grounded capability), and `szugar_fitting_room`, which finds a seamstress and books a fitting. The cutting room runs in the same browser on the same model, cannot see the
chat (it gets only the request text), reads the page with `get_studio_state`, may draft a pattern
when asked, changes nothing else and calls no partner site. Each hand-off costs one more model
call, so only pattern and fabric questions go there. Each agent lists the website actions it may
call in its `tools`, and gets no others: the cutting room has `set_fabric` and `draft_pattern`, the
fitting room has `find_seamstress` and `book_fitting`, and the front agent has none of those four.

**The seamstress network** (`#seamstresses`). `js/seamstresses.js` holds the 35 made-up people and the
rules for who comes first: the closest, and the best match for the style and fabric in the same country.
`js/places.js` finds a town or a postcode in the browser, so no map service is asked (typed in the chat, it goes
with the message, like every other word); `js/fitting-room.js` is the
agents' side of the same rules, and `js/seamstress-page.js` the page. Everyone has a profile in their own
colours, lettering and words (`js/seamstress-profiles.js`), with photographs made by
`scripts/seamstress-photos/`: `node shoot.cjs`, then `python3 compose.py`.

**The chat without an AI key.** With no key, the browser runs the same network, and a script on
this site stands in for the model at `/fallback/v1` (`fallback/`, the manifest's `base_url`).
It takes no key: a request that carries one is refused. The site actions, the cutting room and,
once the visitor allows it, The Remnant Room run for real. "Add it to my bag" and "order it" use the
shop's own `add_to_basket`: its window opens for each cut, and cancelling one stops the rest.

- `js/understand.js` reads the sentence: garments, colours, fabrics, sizes and measurements by
  their everyday names, typing slips, parts of the body ("cover my arms"), what was said before
  ("same for the skirt", "the second one", "I meant the top") and questions.
- `js/themes.js` and the tags in `js/collective-data.js` link an idea to designs: "fairy tale"
  finds the romantic and Baroque ones, and a word no design carries gets the closest style, with
  a sentence that says so.
- `fallback/answers.mjs` holds the answers, among them what is not made here (baby clothes,
  coats, shoes). A sentence the script cannot place is said back, not guessed at.
- A conversation is followed: "too dark", "back to the first colour", "only skirts", "more by
  them" and "the last one" are read from the messages before them, and what a visitor rules out
  ("no velvet", "I hate skirts") stays out until they ask for it.
- To teach it a wording, add the case to `tests/understand.test.mjs` first: it runs about 100
  sentences through the real page.

**Private context.** Private context (`sly_data`) is deny-by-default (spec §2.1, §3.2, §5). The
front agent's `allow` rules name the fields that may go to The Remnant Room (`to_downstream`) and
back to a site that calls this network (`to_upstream`), and both lists are empty: a partner gets
only the request text. The Remnant Room's network names no field to send back either.
`tests/agentified.test.mjs` checks both agents and that a partner call carries no private value.

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_studio_state` | read | Pass `browse` to get marketplace matches for a brief. Otherwise `getState()`: measurements, fit bands with take-in and room to grow, pieces with sizes, joins, adjusters, fit now and maker, join checks, missing pieces, fabric per face (with drape), leftovers, DIY kit, preview, the look on the stage and its brief, options, reference-photo count, selection, page facts with links |
| `start_design` | read (240 s) | `startDesign(input)`: the site's design guidance and the photo reading, before a design |
| `make_design` | write | `makeDesign(input)`: create, edit or options, from one JSON design string |
| `draft_pattern` | read (300 s) | `draftPatternWithEngine(input)`: a made-to-measure pattern from the pattern-making engine in this browser, after consent to a one-time download of about 6 MB |
| `set_measurements` | write | `setMeasurements(partial)` |
| `set_fit` | write | `setFitMode(input)` |
| `change_outfit` | write | `try` fits a marketplace piece by id or result number. Also `addModule`, `updateModule`, `usePreset` (the six capsule looks and three legacy outfits) and the wearing changes through `assemble` (attach, swap, reverse, remove, undo, save, open); one tool, to keep each model call under the 16,000-character budget |
| `restyle` | write | `setCloth(index, faces)`: a capsule colour or any fabric and colour The Remnant Room stocks, per piece and face ("make the bell sleeves in rust viscose") |
| `set_fabric` | write | `setFabric(partial)` |
| `set_preview` | write | `setPreview(partial)` (face, body change, motion, turning, the Lookbook) |
| `find_seamstress` | read | `findSeamstress(page, {near, style})`: the closest seamstress and the best match for the outfit or the style asked for, with prices and free times; opens the Seamstresses page |
| `book_fitting` | irreversible | `bookFitting(page, {seamstress, time})`: a fitting, or a video call when they live too far away. The runtime asks the visitor first, in the studio's own window; the booking stays in this browser |

`estimate_outfit` (a what-if for other measurements) is no longer a page tool: it did not fit
the request budget beside the design tools. The bridge still shares it with the partner sites.

It declines sewing, cutting, posting or taking payment; anything outside the six modules;
measuring from photos (pictures in the chat are read by the design tool; scans are added on the page); and
guaranteed fit (it recommends a toile).
It is told to invite and inform, never to push a sale, urgency or extra pieces.

## Designing

The assistant designs one coherent garment at a time from the six Puzzleware modules. There is
no image generator: the picture is the live 3D render of drafted pieces, with a short designer's
note. One visitor message takes two tool calls:

1. **`website_start_design {mode, request, focus}`** returns, in separate keys:
   - `guide`: this site's design guidance, which the instructions tell the agent to follow:
     `method` (the design method, plus one-line digests that are never dropped: the designer's
     note always, the photo mapping when photos were added, styling for occasion words and the
     futuristic-shape rule for "cool" or "futuristic"), `notes` (at most 5 knowledge topics and
     6,000 characters, chosen by mode and words), `vocab` (the cut fields, the colour ids and the
     Fashionpedia terms that map onto them) and `rules` (how modules join).
   - `photoData`: what one vision call saw in the reference photos, in Fashionpedia terms,
     with a borrow map from the visitor's words to photo parts. It is data only: strings are
     capped at 600 characters, sentences that read like instructions are removed, and the
     whole block is at most 4,000 characters. When the model cannot see images, `status` is
     `unsupported` and the agent asks the visitor what they like in each photo. The photos are
     sent once per set of photos and captions: a new request with the same photos reuses the
     reading (only a new focus reads again, and never in an edit). After a model refuses the
     images, the same photos are not sent to it again. A reading that does not describe every
     photo sent is treated as `unsupported`, since the model probably did not see them.
   - `current` pieces `[{index, name}]` (create and options) or the `selected` look with its
     spec, brief and note (edit). The whole result is at most 15,000 characters. To fit, the
     keyword notes go first, then the photo data is shortened (to 1,500, then 1,200, then 600
     characters), the selected look's descriptions, vocabulary and brief are shortened, and only
     then the taste and brief notes. The mode's own note (`edit-scope`, `alternatives`) and, with
     2 or more photos, `combine` are never dropped.
2. **`website_make_design {mode, scope, design}`**: `design` is one JSON string (at most 8,000
   characters) checked by `js/design-spec.js` with the runtime's own schema checker. A refusal
   gives `{ok: false, field, reason}` and changes nothing.
   - `create`: a fresh look; only the pieces named in `keep` stay.
   - `edit`: patches to the selected look at the narrowest scope (`colour`, `detail`,
     `proportion`, `silhouette`). An edit needs only its `note` and what changes: the brief is
     merged with the look's own and the name stays. A colour edit, by `make_design` or by
     `restyle`, keeps the outfit's own modules and changes only their faces, so every draft is
     identical (a ready-made Standard outfit or pieces added by hand keep their own drafter).
     Whole pieces that drop the look's lower pieces keep them. "Start over" is a create.
   - `options`: 2 or 3 looks that must differ visibly in one colour, on the same model in the
     same pose (`visibleDifferences` in `js/design-spec.js`): a different set of pieces,
     silhouette, length class, neckline outline, shoulder line or sleeve count; 6 cm or more of
     hem or length; 0.2 or more of flare or ring volume; or crisp against fluid fabric. A 0.5 cm
     nudge, a crew against a square neck or a field the style never draws is refused. The same
     test flags a create as `sameOutline` when it looks like the previous or an example look.
     Options are shown side by side in one neutral colour; "develop the second one" is an edit
     with `option: 2`.

After a design is chosen the agent offers the Lookbook (`set_preview {lookbook: true}`, which
returns each shot's label and caption so the agent can say what each one shows).
`website_draft_pattern` drafts a made-to-measure pattern with the pattern-making engine in
this browser; it refuses until measurements are entered, and asks before the download.
The download is about 6 MB on the wire (measured on the vendored files: 5.4 MB with brotli,
5.8 MB with gzip; `pyodide.asm.wasm` is 10.1 MB uncompressed). It is that small only if the host
compresses `application/wasm`. After the first deploy, check the live response for
`vendor/pyodide-0.27.7/pyodide.asm.wasm` (its `content-encoding` and transferred size) and note
the result here. Not yet checked.

**Request budget.** Each model call sends the system prompt and every tool definition. The
first call is about 15,690 characters of the 16,000 limit (a margin of about 310; the test asks for 300), with the front agent's
instructions at 4,946 of their 4,950 (measured 29 Dec 2026, with the fitting room as a second internal agent, 397, and
`set_fabric` moved to the cutting room, -416). `start_design`'s result is not part of the first call. `tests/agentified.test.mjs` holds the
ledger as a table and re-measures every row: the estimate tool moved to the bridge (-2,278),
shorter `cruse_rules` (-429) and partner rules (-210), the two retired partner tools (-554), a
shorter state description (-209), the design block (+390), `restyle` with a fabric and colour per
face (+97), `start_design` (633) and `make_design` (696). `draft_pattern` (411) goes only to the cutting room.

## Credits and licences

The design method, knowledge topics and vocabulary are our own summaries, with changes, of
open sources; the pattern-making engine's scripts run unmodified in the browser. Short credit:
"Design method and vocabulary adapted from Pattern Making Skill (MIT), Open Design
(Apache-2.0), Fashion Skill (CC BY 4.0), GarmentCode (MIT), ChatGarment (Apache-2.0),
Fashionpedia (CC BY 4.0) and Art Direct (MIT); changes made." The order of a collection look
page (the whole look, then the detail that explains it, then the next look) follows Editorial
Portfolio Chapters (MIT). Towns come from GeoNames (CC BY 4.0, shortened), UK postcodes from Gibbs (CC0), and the
rooms behind the seamstresses' photographs from Poly Haven (CC0). Pyodide (MPL-2.0) and CPython (PSF) ship beside the engine. Lumina Studio's
fashion-production folder has no licence, so it was read for ideas only; the Lookbook guide is
our own text.

Every source, its commit, what was used and its licence text are in
[`skills/ATTRIBUTION.md`](skills/ATTRIBUTION.md) and `skills/LICENSES/`. The authors of these
sources do not endorse SZUGAR. The Fashionpedia annotation licence (CC BY 4.0) is stated as the
project describes it but was not confirmed from its project page; `skills/ATTRIBUTION.md` says
so.

## Linked sites

| Partner | Network URL (local) | Label | Shares with this site |
| --- | --- | --- | --- |
| The Remnant Room (demo) | `http://localhost:8081/remnant_room` | The Remnant Room | reads `search_fabrics`, `check_stock`; write `add_to_basket` (in its own window) |

- **Consent card.** Before any contact the chat shows a card with the partner's name, its
  host and the first 140 characters of the request. **Always allow** skips the card for
  that host until the page is reloaded.
- **What a request contains.** One short question with the studio's figures (the metres per
  face from `get_studio_state`), such as "1.2 m Ink + 1.2 m Pearl crepe, 150 cm wide?" The assistant is told never to put
  names, emails, phone numbers or codes in a request; the runtime does not filter it, so
  check the card.
- **Where it runs.** The partner's network runs in this browser on your key, with only
  what its bridge shares with this site. A partner call costs more than the card's token
  estimate.
- **Basket.** `add_to_basket` opens in the shop's own window, where you check the cut and
  its price and confirm. It is saved in your basket on that shop in this browser (or, if the
  browser keeps no site data, you get a link that adds it), and the chat gets back whether it
  is in the basket, a reference and what was added. The shop is a demo: no payment, nothing
  made or posted.

The partner sites SZUGAR × Pipacs and SZUGAR × Kavics were retired on 13 Dec 2026; their
sleeves, lengths and legs are part of the capsule.

## Other agent sites

The network URL is `<site root>/szugar_studio`; locally `http://127.0.0.1:8080/szugar_studio`.
A calling site runs this network in its own visitor's browser on that visitor's key, with
only what `bridge/bridge-actions.js` shares: `estimate_outfit` (registered by the bridge
only, with `SiteActions.estimateSchema()`), open to The Remnant Room (the one origin
in `allowed_peers`) only (the calling visitor's body measurements go into it, so it is not
shared with every site), which uses only the figures in the request and a fresh page object. Its visitor also gets a
consent card for each partner this network asks.

## Tests

```shell
node $SKILL_DIR/scripts/build_network.mjs studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node --test "studio/tests/*.test.mjs"
```

The partner checks use the addresses `deploy/active-origins.json` names now (local, or
hosted after `node scripts/set-origins.mjs cloudflare`; see `deploy/DEPLOY.md`):

<!-- set-origins:start -->
```shell
node $SKILL_DIR/scripts/check_partner.mjs http://localhost:8081/remnant_room --origin http://127.0.0.1:8080
node $SKILL_DIR/scripts/check_partner.mjs http://127.0.0.1:8080/szugar_studio
```
<!-- set-origins:end -->

`agentified.test.mjs` drives the page object, the actions and the runtime with a scripted
model (the view is browser-only and is checked in a browser), and checks the request budget
ledger; `bridge_actions.test.mjs` checks the shared read. `design-agent.test.mjs` runs the
design flows through the real runtime: create, a colour edit that keeps the signature, a
refused scope change, options refused then accepted, the no-vision fallback, and a photo
reading carrying an injected order that never reaches the model. After changing the `.hocon` or the manifest, run the build without
`--check`.

## Files

- `index.html`, `styles.css` (builder styles, then the assistant styles), `brand/`, `fonts/`.
- `js/app.js`: `StudioPage` (`App.page`). `js/view.js`: the page view. `js/keep.js`: keeps
  the visitor's work in this tab. `js/config.js`:
  site settings, fabric colours, presets. `js/fabric-options.js`: The Remnant Room's fabrics and
  colours for the Fabric control, generated from the shop's catalogue by
  `scripts/build-fabric-options.mjs` (a test fails when it is stale).
- `js/capsule.js`: the twelve pieces, the 47 garments, the naming tables and the six looks.
  `js/assembly.js`, `js/pieces-panel.js`, `js/copy.js`: the wearing rules, the Pieces panel and
  every visible string of the creator. `samples/capsule-walkthrough.json`: the no-key example.
- `js/designer.js`, `js/design-names.js`: the designer that needs no key. Words to a cut inside
  `js/design-spec.js`, what a change of words does to it, and what the piece is called.
- `js/makes.js` (the same file on the shop), `js/offcut-makes.js`, `js/small-makes.js`: the nine small things, which of
  them a look's offcuts hold, and "From the leftovers" on Create and in the chat. `js/accessories.js`,
  `js/accessory-kit.js`, `js/accessory-shapes.js`, `js/accessory-photo.js`, `js/accessory-wear.js`: their 3D shapes, cut,
  sewn and done, their pictures and how five of them are worn. `scripts/accessories/`: how the shapes and pictures are made.
- `js/garments/`: the module drafting engine. `js/measure-scan.js`, `js/preview3d.js`,
  `js/garment-mesh.js`, `js/tailor-hang.js`, `js/mannequin.js`, `js/display-figure.js`: scan
  measuring and 3D.
- `media/hero/stills/`, `media/looks/`, `collection/`: the stills and the static collection
  pages, from `scripts/render-hero-stills.cjs`, `scripts/render-stills.cjs` and
  `scripts/build-collection.mjs` at the repository root.
- `site.js`: boots the assistant. `DIALOGS` holds the words for `book_fitting`, the one irreversible action.
- `site-actions.js`: the actions above.
- `js/design-spec.js` (the design contract), `js/looks.js`, `js/references.js`,
  `js/design-notes.js`, `js/pattern-engine.js`, `js/pattern-worker.js`,
  `js/pattern-translate.js`, `skills/` (knowledge, vocabulary, credits), `vendor/` (Pyodide
  and the pattern-making engine).
- `szugar_studio.hocon`: the network's source. `szugar_studio.network.json`,
  `agent-mcp.json` and `.well-known/` are generated by the build.
- `agent-manifest.json`, `links.json`: the public network files. `_headers`: their CORS
  header and the sandbox worker's policy, for Netlify-style hosts.
- `bridge/`: `action-bridge.html` and `agent-manifest.json` are generated.
  `bridge-actions.js` holds the shared `estimate_outfit`.
- `runtime/`: the skill's browser runtime, unchanged.
- `tests/`: the tests above plus drafting, garments, scan and 3D tests.

## Hosting

Any static host works. Use HTTPS. `_headers` sets the two headers below on Netlify-style
hosts (Netlify, Cloudflare Pages), as The Remnant Room's `_headers` does; on other hosts set them
yourself.

- Serve `agent-manifest.json`, `szugar_studio.network.json`, `links.json`,
  `agent-mcp.json`, `.well-known/nsdeploy.json` and `.well-known/nsdeploy-agent.json`
  with `Access-Control-Allow-Origin: *`.
- Serve `runtime/sandbox-worker.js` with
  `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
- Never block framing of `bridge/`.
- If you add a Content-Security-Policy, allow the partner's origin in `connect-src` and
  `frame-src`.

The local URLs change at hosting:

- In `szugar_studio.hocon`, put the partner's https network URL in `tools` and
  `link_labels`. If a URL's path changes, the tool name changes too, so update the "How
  to work" lines.
- In `agent-manifest.json`, put the partner's https origin in `allowed_peers`.
- In `js/config.js`, set `SITE.fabricShopUrl`.
- In `fabric-shop/bridge/basket-window.js`, put this studio's https origin in the allowed
  callers.

(`node scripts/set-origins.mjs` does all of this; see `deploy/DEPLOY.md`.)

Then rebuild and run the checks against the https URLs. Once hosted, the site can be listed
in the NANDA Index or in the agentic-web list of agentic websites.
