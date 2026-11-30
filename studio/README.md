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
   `App.page` (`js/app.js`). It can ask the collective's designers and the supplier.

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
change them back on the page. The studio has no irreversible actions.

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
`setPreview({motion, face, bodyChangeCm, autoRotate})`, `getState()`, and the read
`estimateOutfit({measurements, modules, fit?, fabricWidthCm?})`. The view (`js/view.js`)
renders the state and calls these; drafting is `js/garments/index.js` (`draftOutfit`).

## What the assistant can do

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_studio_state` | read | `getState()`: measurements, fit bands with take-in and room to grow, pieces with sizes, joins, adjusters, fit now and maker, join checks, missing pieces, fabric per face, leftovers, DIY kit, preview, collective pieces in the visitor's fit, page facts with links |
| `estimate_outfit` | read | `estimateOutfit(input)`: what-if for other measurements. The page does not change. |
| `set_measurements` | write | `setMeasurements(partial)` |
| `set_fit` | write | `setFitMode(input)` |
| `change_outfit` | write | `addModule`, `updateModule`, `removeModule`, `usePreset` (one tool, to keep each model call under the 16,000-character budget) |
| `set_cloth` | write | `setFaces(index, faces)` |
| `set_fabric` | write | `setFabric(partial)` |
| `set_preview` | write | `setPreview(partial)` (face, body change, motion, turning) |

It declines sewing, cutting, posting or taking payment; anything outside the six modules;
measuring from photos or files sent in the chat; and guaranteed fit (it recommends a toile).
It is told to invite and inform, never to push a sale, urgency or extra pieces.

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
only what `bridge/bridge-actions.js` shares: `estimate_outfit`, open to the partner sites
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
model (the view is browser-only and is checked in a browser); `bridge_actions.test.mjs`
checks the shared read. After changing the `.hocon` or the manifest, run the build without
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
