# SZUGAR × Kavics (fictional SZUGAR designer, demo shop)

Extra legs and skirt lengths for the SZUGAR capsule: knee, slim ankle and wide legs that zip onto the shorts, knee and midi lengths that zip onto the mini, in reversible matte wool crepe. Kavics (say KAH-vich) is Hungarian for pebble.

A made-up member of the SZUGAR collective, built to show designers' sites working together
on the open agentic web. 7 reversible pieces (the capsule's knee, slim ankle and wide legs and its knee and midi lengths in Ink / Camel, cut exactly as the Studio's, plus Camel / Pearl colourways of the wide legs and the midi), each in fit bands A–F
or made to measure, all following the SZUGAR Fit Standard so they zip onto the SZUGAR capsule's
bases (and any SZUGAR base) of the same band. Colourways are new colours, not new garments: the
capsule's "12 pieces. 47 garments." never counts them. **Demo shop: no payment is taken and nothing is made or posted.**

This folder is generated from `designers/_template/` by `node designers/sync.mjs kavics`
(see `designers/README.md`). This site's own sources are `js/catalogue.js`, `theme.css`,
`brand/favicon.png` and this README.

## Run it

From the repository root, with the challenge's starter kit
(https://github.com/cognizant-ai-labs/agentic-web) cloned next to it as `../agentic-web`
(the server is its agentify-website skill's):

```shell
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs designers/kavics --host ::1 --port 8083 --open-as '[::1]'
```

Open `http://[::1]:8083/`. Without IPv6, use `--host 127.0.0.1 --open-as 127.0.0.1`.

## Test it

```shell
node $S/build_network.mjs designers/kavics/kavics.hocon --manifest designers/kavics/agent-manifest.json --check
node --test "designers/kavics/tests/*.test.mjs"
```

The partner check, against the address `deploy/active-origins.json` names now (local, or
the hosted one after `node scripts/set-origins.mjs cloudflare`):

<!-- set-origins:start -->
```shell
node $S/check_partner.mjs "http://[::1]:8083/kavics" --origin http://127.0.0.1:8080
```
<!-- set-origins:end -->

## The page

The Kavics logo (the SZUGAR monogram, masked with CSS and filled with Kavics's own
accent, with the original gold inline on top), the designer's story, the catalogue with
filters (band, kind, colour), each piece rendered on the Studio's clay figure zipped onto its capsule base
(`scripts/render-pieces.cjs`), its capsule tag ("Fits the SZUGAR capsule: ..."), both faces, stock and price in
each band, the made-to-measure price and weeks and the join each piece fits, a bag, a demo
checkout, and a section on the SZUGAR Fit Standard (bands, joins, adjusters) read from
`js/standard.js`.

## The assistant

The page embeds an assistant (agent network `kavics`, one front agent
`kavics_assistant`, model `alibaba/qwen3.8-flash` on hosted Otari by default). It runs in the
visitor's browser on the visitor's own LLM key. **The visitor's messages, and the page data
the assistant reads, go to the LLM provider they pick in ⚙ AI model settings.** On
localhost addresses the runtime also keeps the key in a cookie other local sites can read:
use a key with a low spending limit, and afterwards delete the saved setup and close the tab.

It answers only from the shop's own functions, never invents pieces, prices or stock, and
is told to serve the visitor: no upselling, urgency or discounts.

| Action | Effect | Wraps |
|---|---|---|
| `get_designer_state` | read | `App.page.getState()` without the catalogue: bag and version, latest demo order, shop rules, the Fit Standard |
| `find_band` | read | `App.page.findBand({bust, waist, hip})`, which wraps the standard's `bandFor`: the smallest band whose top covers every girth, or made to measure |
| `search_pieces` | read | `App.page.searchPieces({kind, band, join, shape, length, neckline, maxPriceGBP, print})`; `print` is side 1's (side 2 is always plain) |
| `check_piece` | read | `App.page.checkPiece({pieceId, band \| madeToMeasure, quantity})` |
| `add_to_bag` | write (runs at once) | `App.page.addToBag(...)`, the cards' Add button. The bag is kept in this browser (`localStorage`, lines only), so it survives a reload |
| `place_demo_order` | irreversible (dialog in `site.js`) | `App.page.placeDemoOrder({name, email, fulfilment, address, expectedVersion})`, checked first by `checkOrder` |

It cannot take payment, make or post pieces, take measurements (it only matches girths the visitor gives to a band), sell patterns, alter other
clothes, dye to order, send swatches, take discount codes or track orders.

## Other agent sites

Network URL: `http://[::1]:8083/kavics` (the folder with `agent-manifest.json`, then the
network name). Another site's assistant (such as the SZUGAR Studio) runs this network in
its own visitor's browser, after the visitor allows it on a consent card. It gets none of
the page's tools, only what `bridge/bridge-actions.js` shares:

- `search_pieces` and `check_piece` with every site (`"*"`): public catalogue facts only,
  computed on a fresh page object, without any visitor's bag (`find_band` stays on this
  page: a partner such as the studio sends a band, not body girths);
- `add_to_bag` only with the SZUGAR Studio's origin (locally `http://127.0.0.1:8080`): it opens a window on
  this site (`bridge/bag-window.js`) that shows the piece, size and price; the visitor adds
  it or cancels there. Because the window is on this site's origin, "Add to my bag" saves
  the line in the same browser bag the shop page shows (an open shop tab updates at once),
  and the caller gets `{ok: true, addedToBag: true, reference, line, bag, shopUrl, message}`.
  When the browser keeps no site data, nothing can be saved: the window says so, and the
  caller gets `addedToBag: false` with a `shopUrl` carrying `#bag=...` that the visitor must
  open to put the line in a bag. No personal details are asked.

The public catalogue is also at `catalogue.json`. Partners should read it through the
bridge's `search_pieces`: the skill's local `serve_site.mjs` sends no
`Access-Control-Allow-Origin` header for `catalogue.json` (only `_headers` on a static host
does), so a cross-origin `fetch` of it fails in the local demo.

## Hosting

Static hosting only. `_headers` (Netlify-style) sends `Access-Control-Allow-Origin: *` on
`agent-manifest.json`, `kavics.network.json`, `links.json`, `agent-mcp.json`, the two
`.well-known/nsdeploy*.json` files and `catalogue.json`, and the sandbox worker's CSP.
Never block framing of `bridge/`. The studio's origin in `bridge/bag-window.js` and
`js/collective.js` (and every other site address) is set by `node scripts/set-origins.mjs`
from `deploy/origins.json`; see `deploy/DEPLOY.md`.

## Files

| Path | What |
|---|---|
| `index.html`, `styles.css`, `theme.css` | The page (generated), shared styles, this designer's look |
| `js/catalogue.js` | Designer, shop rules and pieces (the source of `catalogue.json`) |
| `js/shop.js` | Page object (`App.page`, `DesignerShopPage`) and view |
| `js/standard.js` | Identical copy of the SZUGAR Fit Standard |
| `site-actions.js`, `site.js` | Agent actions; assistant mount, greeting and order dialog |
| `kavics.hocon` → `kavics.network.json` | The agent network (source → built) |
| `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` | Public bundle and discovery files |
| `bridge/` | Action bridge for other agent sites: `bridge-actions.js`, `bag-window.js` (+ two built files) |
| `runtime/` | The agentify-website skill's browser runtime, unchanged |
| `tests/` | Node tests: agent network and actions, shop rules, bridge |
| `brand/`, `fonts/` | Monogram mask and gold inline, favicon, the piece renders (`brand/pieces/`); OFL fonts |

## Limits

Demo only: stock lives in the page's memory. `write` actions run without a dialog. Partner
calls cost the visitor more tokens than the consent card estimates. The network file,
instructions included, is public. Fonts (SIL Open Font License, self-hosted in `fonts/`):
Unbounded for display, Space Grotesk for labels and Kavics's headings and Source Code Pro for body text.
