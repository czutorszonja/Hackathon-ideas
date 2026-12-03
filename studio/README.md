# SZUGAR Studio, agentified

The hub of the SZUGAR collective. SZUGAR makes modular, reversible **Puzzleware** that
grows with your body: bases (bodice, skirt base, shorts base) and pieces that zip on
(sleeves, skirt lengths, trouser legs), each two full layers, a print on side 1 and a plain
on side 2. Every piece follows the **SZUGAR Fit Standard** (`js/standard.js`, a copy of
`standard/szugar-fit-standard.js`), so pieces from the studio and from the collective's
designers join and fit.

One calm page, in six steps:

1. **Measure**: five tape measurements (bust, waist, hip, waist to hip, height; optional
   upper arm, thigh, back length, arm length; cm or inches), or a 3D scan from a phone
   (GLB/OBJ/PLY/STL, measured in the browser, now with the limb figures). The fit card
   shows the **fit band A–F** for each garment group (`bandFor` with the girths it
   touches: bust and waist for the top, waist and hip for the bottom), with the take-in,
   room to grow and room to shrink per girth; or **made to measure**.
2. **Build your outfit**: ready-made outfits, studio pieces with their options, the
   studio's own cloth (or a cloth per piece), and **From the collective**: the pieces in
   your fit from each designer's public catalogue, which you can try on (drafted here in
   the designer's own cloth) or put in that designer's bag on its own site. Join checks in
   plain words ("Sleeves zip on at the cap: 37 cm, band B").
3. **See it on you**: the outfit in 3D (`setOutfit`, per-piece faces), side 1 or side 2
   out, a **your body changes** slider (−15…+15 cm) with each piece's fit and adjuster
   setting, still/sway/walk, turning, and front/side/back/adjusters views. One base and
   one length are worn at a time; pieces kept to swap are listed, not drawn.
4. **Patterns**: per piece or every piece you make, full-size SVG download, print at home
   (A4/Letter tiles), and a DIY make list (zips, buttons, eyelets) read from the pattern.
5. **Fabric**: both faces' metres for the chosen width (pieces that share a cloth are laid
   out together), the cutting layout, the leftovers and an honestly sized zero-waste
   charity idea, and the link to The Remnant Room's deadstock.
6. **Assistant**: built into the page. It runs in the visitor's browser, on the visitor's
   own LLM key, answers from the studio's real data and calls the studio's own functions on
   `App.page` (`js/app.js`). It designs original garments from the visitor's words,
   reference photos added on the page, or both (see [Designing](#designing)), and it can ask
   the collective's designers and the supplier.

Collective pieces are made by their designer, so they are left out of the patterns and the
fabric. Plain HTML, CSS and JavaScript modules, no build step.

## Run it

From the repository root (`SKILL_DIR` is the agentify-website skill):

```shell
S=$SKILL_DIR/scripts
node $S/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
node $S/serve_site.mjs designers/pipacs --host ::1 --port 8082 --open-as '[::1]'
node $S/serve_site.mjs designers/kavics --host ::1 --port 8083 --open-as '[::1]'
```

Open http://127.0.0.1:8080/. The runtime keeps its key cookie per host name and treats
only `localhost`, `127.0.0.1` and `[::1]` as local, so there are three host names: the
studio (`127.0.0.1`), the supplier (`localhost`) and the two designers, which share `[::1]`
and its key cookie. Without IPv6, serve the designers on 127.0.0.1 (the studio then shows
them offline unless the browser can reach `[::1]`; the rest of the page works).

Under **Ask the SZUGAR studio**, open **⚙ AI model settings** and add a key. The default is
hosted Otari with `alibaba/qwen3.8-flash`. On local hosts the runtime also keeps the key in
a cookie that any local page can read, so use a key with a low spending limit, and
**Delete setup** when you are done, then close the tab.

### Privacy

The studio uploads nothing, and scan files are measured in the browser. Your figures,
fit, outfit and cloth are kept in this browser tab (`sessionStorage`, by `js/keep.js`), so
following a link away and coming back, or reloading, finds your work as you left it; they
go when the tab is closed, or with **Start again** under the measurements (which you can
undo straight away). A scan file you chose to use is kept on the device in IndexedDB, one
per tab, so a reload can show it again: **Forget my scan** or **Start again** deletes it,
and so does the next visit to the studio after that tab is closed (a Web Lock tells an open
tab from a closed one, so a second tab never deletes the first one's scan). If you use the
assistant, it sends your messages, and the page data it reads (measurements included), to
the LLM provider you choose. Changes it makes run at once, with no dialog, and you can
change them back on the page. The studio has no irreversible actions. Reference photos
stay in the tab; when you ask for a design from them they are shrunk and sent to the same AI
provider to be described in words, and never to SZUGAR, the designers or the shop.

### The collective panel

The page contacts no designer site when it loads. Only when the visitor presses **Show
pieces from the collective** does it read, for each designer in `COLLECTIVE`
(`js/config.js`), the public catalogue
through the designer's **action bridge** (`search_pieces`, shared with every site, in a
hidden frame on the designer's origin, the way agents read it), and falls back to the
designer's `catalogue.json` (which needs `Access-Control-Allow-Origin`, as the designers'
`_headers` give on a static host; the local `serve_site.mjs` does not send it). If neither
answers, the panel says the designer is offline and offers **Try again**. "Put in my bag"
opens the designer's shop with a `#bag=<pieceId>:<band|MTM>:1` link, which adds the line
there; nothing is bought here.

## Page object (`App.page`, `js/app.js`)

One source of truth with a `version` counter. Operations return the new state, or
`{ok: false, reason, field}` and change nothing; none moves focus.

`setMeasurements(partial)`, `setFitMode({mode: 'band'|'measure', band?: 'A'..'F'|null})`,
`addModule({kind, options} | {source: {designer, pieceId}})`, `updateModule(index, options)`,
`removeModule(index)`, `usePreset(id)`, `setFaces(index|null, {side1?: {print, colour},
side2?: {colour}} | null)`, `setFabric({widthCm, directional})`,
`setPreview({motion, face, bodyChangeCm, autoRotate, outline, lookbook})`, `getState()`, the
read `estimateOutfit({measurements, modules, fit?, fabricWidthCm?})`, and the design calls
`startDesign({mode, request, focus})`, `makeDesign({mode, scope, design})` and
`draftPatternWithEngine({index, format})`. The view (`js/view.js`)
renders the state and calls these; drafting is `js/garments/index.js` (`draftOutfit`).

## What the assistant can do

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_studio_state` | read | `getState()`: measurements, fit bands with take-in and room to grow, pieces with sizes, joins, adjusters, fit now and maker, join checks, missing pieces, fabric per face (with drape), leftovers, DIY kit, preview, the look on the stage and its brief, options, reference-photo count, selection, collective pieces in the visitor's fit, page facts with links |
| `start_design` | read (240 s) | `startDesign(input)`: the site's design guidance and the photo reading, before a design |
| `make_design` | write | `makeDesign(input)`: create, edit or options, from one JSON design string |
| `draft_pattern` | read (300 s) | `draftPatternWithEngine(input)`: a made-to-measure pattern from the pattern-making engine in this browser, after consent to a one-time download of about 6 MB |
| `set_measurements` | write | `setMeasurements(partial)` |
| `set_fit` | write | `setFitMode(input)` |
| `change_outfit` | write | `addModule`, `updateModule`, `removeModule`, `usePreset` (one tool, to keep each model call under the 16,000-character budget; the six example looks and the three legacy outfits) |
| `set_cloth` | write | `setFaces(index, faces)` |
| `set_fabric` | write | `setFabric(partial)` |
| `set_preview` | write | `setPreview(partial)` (face, body change, motion, turning, the Lookbook) |

`estimate_outfit` (a what-if for other measurements) is no longer a page tool: it did not fit
the request budget beside the design tools. The bridge still shares it with the partner sites.

It declines sewing, cutting, posting or taking payment; anything outside the six modules;
measuring from photos; files sent in the chat (photos and scans are added on the page); and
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
     `set_cloth`, keeps the outfit's own modules and changes only their faces, so every draft is
     identical (a ready-made Standard outfit or pieces added by hand keep their own drafter).
     Whole pieces that drop the look's lower pieces keep them. "Start over" is a create.
   - `options`: 2 or 3 looks that must differ visibly in one colour, on the same model in the
     same pose (`visibleDifferences` in `js/design-spec.js`): a different set of pieces,
     silhouette, length class, neckline outline, shoulder line or sleeve count; 6 cm or more of
     hem or length; 0.2 or more of flare or ring volume; or crisp against fluid cloth. A 0.5 cm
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
first call is 15,483 characters of the 16,000 limit, with the front agent's instructions at
4,902 of their 4,950. `start_design`'s result is not part of the first call. `tests/agentified.test.mjs` holds the
ledger as a table and re-measures every row: the estimate tool moved to the bridge (-2,278),
shorter `cruse_rules` (-429) and partner rules (-210), a shorter state description (-190),
the design block (+451), `start_design` (633), `make_design` (696) and `draft_pattern` (411).

## Credits and licences

The design method, knowledge topics and vocabulary are our own summaries, with changes, of
open sources; the pattern-making engine's scripts run unmodified in the browser. Short credit:
"Design method and vocabulary adapted from Pattern Making Skill (MIT), Open Design
(Apache-2.0), Fashion Skill (CC BY 4.0), GarmentCode (MIT), ChatGarment (Apache-2.0),
Fashionpedia (CC BY 4.0) and Art Direct (MIT); changes made." The editorial page structure
follows Editorial Portfolio Chapters (MIT), and Award Website Builder (MIT) was used for
techniques only. Pyodide (MPL-2.0) and CPython (PSF) ship beside the engine. Lumina Studio's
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
| SZUGAR × Pipacs (fictional) | `http://[::1]:8082/pipacs` | SZUGAR × Pipacs | reads `search_pieces`, `check_piece`; write `add_to_bag` (in its own window) |
| SZUGAR × Kavics (fictional) | `http://[::1]:8083/kavics` | SZUGAR × Kavics | the same |
| The Remnant Room (demo) | `http://localhost:8081/remnant_room` | The Remnant Room | reads `search_fabrics`, `check_stock`; write `add_to_basket` (in its own window) |

- **Consent card.** Before any contact the chat shows a card with the partner's name, its
  host and the first 140 characters of the request. **Always allow** skips the card for
  every partner on that host until the page is reloaded.
- **What a request contains.** One short question with the visitor's band and the
  studio's figures, such as "Sleeves in band B for a bodice: price and stock?" or "2.1 m
  print + 2.1 m plain, 150 cm wide: a reversible pair?" The assistant is told never to put
  names, emails, phone numbers or codes in a request; the runtime does not filter it, so
  check the card.
- **Where it runs.** Each partner's network runs in this browser on your key, with only
  what its bridge shares with this site. A partner call costs more than the card's token
  estimate.
- **Bags and baskets.** `add_to_bag` and `add_to_basket` open in the partner's own window,
  where you check the piece or cut and its price and confirm. It is saved in your bag or
  basket on that shop in this browser (or, if the browser keeps no site data, you get a
  link that adds it), and the chat gets back whether it is in a bag, a reference and what
  was added. Both shops are demos: no payment, nothing made or posted.

## Other agent sites

The network URL is `<site root>/szugar_studio`; locally `http://127.0.0.1:8080/szugar_studio`.
A calling site runs this network in its own visitor's browser on that visitor's key, with
only what `bridge/bridge-actions.js` shares: `estimate_outfit` (registered by the bridge
only, with `SiteActions.estimateSchema()`), open to the partner sites
in `allowed_peers` only (the calling visitor's body measurements go into it, so it is not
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
node $SKILL_DIR/scripts/check_partner.mjs "http://[::1]:8082/pipacs" --origin http://127.0.0.1:8080
node $SKILL_DIR/scripts/check_partner.mjs "http://[::1]:8083/kavics" --origin http://127.0.0.1:8080
node $SKILL_DIR/scripts/check_partner.mjs http://localhost:8081/remnant_room --origin http://127.0.0.1:8080
node $SKILL_DIR/scripts/check_partner.mjs http://127.0.0.1:8080/szugar_studio
```
<!-- set-origins:end -->

The two `[::1]` checks need IPv6. In an IPv6-less container they fail with
`EAFNOSUPPORT` before reaching the site, so they were not run there; the same checks pass
against designers served on `http://127.0.0.1:8082/pipacs` and `http://127.0.0.1:8083/kavics`.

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
  site settings, the collective, cloth colours, presets.
- `js/garments/`: the module drafting engine. `js/measure-scan.js`, `js/preview3d.js`,
  `js/garment-mesh.js`, `js/mannequin.js`: scan measuring and 3D.
- `site.js`: boots the assistant. `DIALOGS` is empty because no action is irreversible.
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
hosts (Netlify, Cloudflare Pages), as the designers' `_headers` do; on other hosts set them
yourself.

- Serve `agent-manifest.json`, `szugar_studio.network.json`, `links.json`,
  `agent-mcp.json`, `.well-known/nsdeploy.json` and `.well-known/nsdeploy-agent.json`
  with `Access-Control-Allow-Origin: *`.
- Serve `runtime/sandbox-worker.js` with
  `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
- Never block framing of `bridge/`.
- If you add a Content-Security-Policy, allow each partner's origin in `connect-src` and
  `frame-src`.

The local URLs change at hosting:

- In `szugar_studio.hocon`, put each partner's https network URL in `tools` and
  `link_labels`. If a URL's path changes, the tool name changes too, so update the "How
  to work" lines.
- In `agent-manifest.json`, put each partner's https origin in `allowed_peers`.
- In `js/config.js`, set `SITE.fabricShopUrl` and each `COLLECTIVE` entry's `url` and
  `network`.
- In `fabric-shop/bridge/basket-window.js` and the designers' `bridge/bag-window.js` (via
  `designers/_template/`), put this studio's https origin in the allowed callers.

Then rebuild and run the checks against the https URLs. Once hosted, the site can be listed
in the NANDA Index or in the agentic-web list of agentic websites.
