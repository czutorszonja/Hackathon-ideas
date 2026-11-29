# The Remnant Room, agentified

The SZUGAR collective's deadstock fabric supplier, made up for the demo
(catalogue, basket, demo checkout) with an assistant built into the page. Every
fabric is rescued end-of-roll or mill surplus with a (fictional) origin note, and
each colour's metres are all there is of that lot: never restocked. Reversible
pairs (a print for side 1 and a plain for side 2 of a two-layer SZUGAR piece) are
flagged **Reversible pair** (`goodFor: "reversible"`, listed in
`REVERSIBLE_PAIRS` in `js/catalog.js`), and offcuts go to charity sewing groups as
"charity trims". The assistant runs in the visitor's browser, uses
the visitor's own LLM key, answers from the shop's real data and calls the
shop's own functions on `App.page` (`js/shop.js`). Other agent sites can call
its network too. Plain HTML, CSS and JavaScript modules, no build step. It was
agentified in place with the agentify-website skill.

## Run it

From `/home/user/hackathon-ideas` (the skill lives in `/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website`):

```shell
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

Open http://localhost:8081/. Use the server, not `file://`: modules need HTTP,
and the server sends the CORS header on the public files so other sites can call
this one. Port 8081 and `localhost` keep it apart from the SZUGAR studio on
`127.0.0.1:8080` (on one host name, the runtime's key cookie would reach both).

Under **Ask The Remnant Room**, open **⚙ AI model settings**, add a key (the
default is hosted Otari with `alibaba/qwen3.8-flash`) and try, for example,
"Which reversible pairs do you have for a SZUGAR skirt, and where did the
fabric come from?" On
`localhost` the runtime also keeps the key in a cookie any local page can read,
so use a key with a low spending limit. Afterwards, select **Delete setup**
under **Advanced settings (optional)** and close the tab: the tab keeps using
the key until it is closed.

The assistant sends your messages, and the page data it reads, to the LLM
provider you choose. Basket and orders stay in page memory; no payment is taken
and nothing is posted. Adding to or changing the basket runs without asking
(you can undo it on the page); placing the demo order opens a confirmation
dialog with the lines, postage, total, name, email and collection or post.

## What the assistant can do

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_shop_state` | read | `getState()` without the catalogue: today, basket and version, latest order, shop rules |
| `search_fabrics` | read | `searchFabrics(criteria)`; each fabric has `origin`, `deadstock`, `reversiblePair` and `reversiblePairs: [{pairId, side, colourId, pairsWith: {fabricId, fabricName, colourId, colourName}, note}]` |
| `check_stock` | read | `checkStock({fabricId, colourId, metres})` |
| `add_to_basket` | write | `addToBasket(...)` |
| `set_basket_metres` | write | `setBasketMetres(lines)` |
| `place_demo_order` | irreversible | `placeDemoOrder(...)`, after `checkOrder` in the dialog; refuses a stale `expectedVersion` |

It declines real payment or posting, swatches by post, custom dyeing, discount
codes, order tracking, sewing or alterations, and selling or drafting patterns.

## Other agent sites

Network URL: `<site root>/remnant_room`, locally `http://localhost:8081/remnant_room`.
A calling site runs this network in its own visitor's browser on that visitor's
key, with no page tools. It gets only what `bridge/bridge-actions.js` shares:

- `search_fabrics` and `check_stock`, for every site (`"*"`): public catalogue
  and stock facts, with no basket fields;
- `add_to_basket`, only for the origins in `BasketWindow.CALLERS` in
  `bridge/basket-window.js` (now the studio's `http://127.0.0.1:8080`; add its
  https origin there once it is hosted). It opens a window on this site showing
  the fabric, colour, length and price, with **Add to my basket** / **Cancel**.
  After adding, **Continue to the shop with this in my basket** opens the shop
  page with `#basket=<fabricId>:<colourId>:<metres>[,...]`, which the page adds
  through `addToBasket` and then clears. The caller gets only
  `{ok, reference, added: {fabricId, colourId, metres, price}}`.

This site calls no partner sites.

## Tests

```shell
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
node --test "fabric-shop/tests/*.test.mjs"
```

After changing the `.hocon` or the manifest, run the build without `--check`.

## Files

- `index.html`, `styles.css` (assistant styles at the end), `favicon.svg`.
- `js/catalog.js`: `FABRICS` (with `origin`), `REVERSIBLE_PAIRS`, `GOOD_FOR_LABELS`, `SHOP` (with `deadstock`, `charityTrims`, `collective`). `js/shop.js`: `ShopPage` (`App.page`), the page view and basket links.
- `site.js`: boots the assistant and shows the order dialog. `site-actions.js`: the actions above.
- `remnant_room.hocon`: the network's source. `remnant_room.network.json`, `agent-mcp.json`, `.well-known/`: generated.
- `agent-manifest.json`, `links.json`: public network files.
- `bridge/`: `action-bridge.html` and `agent-manifest.json` (generated), `bridge-actions.js` (shared actions), `basket-window.js` (the shared add).
- `runtime/`: the skill's browser runtime, unchanged.
- `tests/`: `shop.test.mjs` (page object), `agentified.test.mjs` (network, actions, dialog), `bridge_actions.test.mjs` (bridge), with DOM stand-ins and a scripted model.

## Hosting

Any static host. Serve `agent-manifest.json`, `remnant_room.network.json`,
`links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json` and
`.well-known/nsdeploy-agent.json` with `Access-Control-Allow-Origin: *`, and
`runtime/sandbox-worker.js` with
`Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
Never block framing of `bridge/`. Use HTTPS.
