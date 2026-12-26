# The Remnant Room, agentified

SZUGAR Studio's deadstock fabric supplier, made up for the demo
(catalogue, bag, demo checkout) with an assistant built into the page. Every
fabric is rescued end-of-roll or mill surplus with a (fictional) origin note, and
each colour's metres are all there is of that lot. A colour with less than the smallest cut
left is **on request**: its card, `check_stock` and the bag say so and point to the shop, and
it never goes in a bag. The grid opens on
the fabric of the SZUGAR capsule (12 reversible pieces that make 47 garments, in the Studio):
matte wool crepe in Ink, Pearl and Camel, and an Oxblood crepe remnant for the waistcoat's
reverse, in the same colours and hexes as the Studio's pieces. Each of those cards says what it cuts ("0.9 m:
one crew top"), from `CAPSULE_CUTS` in `js/catalog.js`: the metres per face of every
capsule piece, worked out once from the Studio's drafted patterns (`estimateFabric`, every
band, the largest lay kept) and pasted in as data. Reversible pairs (one crepe for each
face of a two-layer SZUGAR piece: Pearl and Ink, Ink and Camel, Camel and Oxblood) are
flagged **Reversible pair** (`goodFor: "reversible"`, listed in `REVERSIBLE_PAIRS`).
Everyday deadstock (cottons, denims, silks, linings) follows, and offcuts go to charity
sewing groups as "charity trims". The assistant runs in the visitor's browser, uses
the visitor's own LLM key, answers from the shop's real data and calls the
shop's own functions on `App.page` (`js/shop.js`). Other agent sites can call
its network too. Plain HTML, CSS and JavaScript modules, no build step. It was
agentified in place with the agentify-website skill.

## Run it

From the repository root, with the challenge's starter kit
(https://github.com/cognizant-ai-labs/agentic-web) cloned next to it as `../agentic-web`
(the server is its agentify-website skill's):

```shell
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

Open http://localhost:8081/. Use the server, not `file://`: modules need HTTP,
and the server sends the CORS header on the public files so other sites can call
this one. Port 8081 and `localhost` keep it apart from the SZUGAR studio on
`127.0.0.1:8080` (on one host name, the runtime's key cookie would reach both).

Under **Ask The Remnant Room**, open **⚙ AI model settings**, add a key (the
default is hosted Otari with `alibaba/qwen3.8-flash`) and try, for example,
"How much Ink wool crepe do I need for a SZUGAR mini and its midi length?" On
`localhost` the runtime also keeps the key in a cookie any local page can read,
so use a key with a low spending limit. Afterwards, select **Delete setup**
under **Advanced settings (optional)** and close the tab: the tab keeps using
the key until it is closed.

The assistant sends your messages, and the page data it reads, to the LLM
provider you choose. The bag is kept in this browser (`localStorage`); orders stay in page memory. No payment is taken
and nothing is posted. Adding to or changing the bag runs without asking
(you can undo it on the page); placing the demo order opens a confirmation
dialog with the lines, postage, total, name, email and collection or post.

## What the assistant can do

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_shop_state` | read | `getState()` without the catalogue: today, bag (`basket`) and version, latest order, shop rules |
| `search_fabrics` | read | `searchFabrics(criteria)`; each fabric has `origin`, `deadstock`, `reversiblePair` and `reversiblePairs: [{pairId, side, colourId, pairsWith: {fabricId, fabricName, colourId, colourName}, note}]` |
| `check_stock` | read | `checkStock({fabricId, colourId, metres})` |
| `suggest_offcut_makes` | read | `suggestOffcutMakes({offcuts: [{widthCm, lengthCm}], fabric?, limit?})` in `js/offcuts.js`: the small makes (tote, fruit bag, tie belt, scarf, pocket square, headband, zip purse, hair bow, scrunchie) whose cut pieces fit the offcuts, largest first, with cut list, notions and how to sew, plus the charity trims |
| `add_to_basket` | write | `addToBasket(...)` |
| `set_basket_metres` | write | `setBasketMetres(lines)` |
| `place_demo_order` | irreversible | `placeDemoOrder(...)`, after `checkOrder` in the dialog; refuses a stale `expectedVersion` |

It declines real payment or posting, swatches by post, custom dyeing, discount
codes, order tracking, sewing or alterations, and selling or drafting patterns.

## The offcut shelf

`js/shelf.js` and `js/makes.js`: nine small things sewn from what a cut leaves over, one of each, in the same
bag as the fabric. The Studio can offer the one a visitor made: `#shelf=scarf:cotton-velvet:emerald` puts it at
the top of the shelf in that browser, with no personal details. The pictures (`media/offcuts/`) come from the
Studio's own 3D stage (`scripts/accessories/shoot.cjs`).

## Other agent sites

Network URL: `<site root>/remnant_room`, locally `http://localhost:8081/remnant_room`.
A calling site runs this network in its own visitor's browser on that visitor's
key, with no page tools. It gets only what `bridge/bridge-actions.js` shares:

- `search_fabrics`, `check_stock` and `suggest_offcut_makes`, for every site (`"*"`): public catalogue
  and stock facts, with no bag fields;
- `add_to_basket`, only for the origins in `BasketWindow.CALLERS` in
  `bridge/basket-window.js` (the studio's origin, locally `http://127.0.0.1:8080`;
  `scripts/set-origins.mjs` sets it). It opens a window on this site showing
  the fabric, colour, length and price, with **Add to my bag** / **Cancel**.
  Because the window is on this site's origin, **Add to my bag** saves the cut
  in the same browser bag the shop page shows (`BasketStore` in `js/shop.js`,
  `localStorage` key `remnant-room-basket-v1`, lines only; an open shop tab
  updates at once), and the caller gets `{ok: true, addedToBasket: true,
  reference, added, basket, shopUrl, message}`. When the browser keeps no site
  data nothing can be saved: the window says so, and the caller gets
  `addedToBasket: false`. Either way `shopUrl` carries
  `#basket=<fabricId>:<colourId>:<metres>[,...]`. The shop page adds through
  `addToBasket` only what its bag lacks, so the link is safe to open twice or
  after the cut was saved.

This site calls no partner sites.

## Limits

These come from the agentify-website skill's runtime; say them to anyone trying the site:

- **Writes run with no dialog.** `add_to_basket` and `set_basket_metres` change the bag
  as soon as the assistant calls them, without first showing the visitor where the change
  goes or its arguments; the bag on the page shows the change and can undo it. Only
  `place_demo_order` asks first, in a dialog. A partner's `add_to_basket` is the exception:
  it opens this site's own window, where the visitor confirms.
- **The network file is public.** `remnant_room.network.json`, the instructions in it and
  `agent-manifest.json` can be read by anyone, so they hold no secrets.
- **The visitor's key pays.** The assistant runs in the visitor's browser on the key they
  enter, and their messages and the page data it reads go to the AI provider they choose.
  A site that calls this network runs it on its own visitor's key, and such a call costs
  more than its consent card's token estimate.
- **Demo shop.** No payment is taken and nothing is cut or posted.

## Tests

```shell
node $S/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
node --test "fabric-shop/tests/*.test.mjs"
```

The partner check, against the address `deploy/active-origins.json` names now (local, or
the hosted one after `node scripts/set-origins.mjs cloudflare`):

<!-- set-origins:start -->
```shell
node $S/check_partner.mjs http://localhost:8081/remnant_room --origin http://127.0.0.1:8080
```
<!-- set-origins:end -->

After changing the `.hocon` or the manifest, run the build without `--check`.

## Files

- `index.html`, `styles.css` (assistant styles at the end), `favicon.svg`, with the shared `css/base.css` and `js/ux.js`. The page opens on the fabric: the search, "More filters" and six quick chips (Reversible pairs, Crepe, Cotton, Denim, Silk, Velvet), then the grid, where each card shows the swatch, name, price per metre, width and weight before anything else, then, on the capsule crepes, what one face cuts; origin and uses are under "Origin and uses". The bag (`#basket`) holds the "Check out" button, which opens the demo checkout; Ask in the header opens the assistant as a sheet. The look is cool and quiet, as `docs/brand.md` sets it for every SZUGAR site: ivory ground, ink type in DM Sans, one slate accent (`#2C3A45`, also the manifest's `theme.primary`), and a photographed picture of each fabric in each stocked colour (`media/cloth/<fabric>--<colour>.webp`, about 24 KB, loaded as a card nears the screen), baked by `scripts/bake-cloth.py` from Poly Haven fabric scans (CC0; credits in `media/cloth/CREDITS.md`). Until a picture loads, the CSS swatch for its weave (plain, twill, crepe, sheen, ripstop) shows in the colour. The favicon is the shop's own spool glyph, not a SZUGAR mark.
- `fonts/`: DM Sans for all text (self-hosted, SIL Open Font License, see `fonts/README.md`).
- `js/catalog.js`: `FABRICS` (with `origin`, and `cuts` on the capsule crepes), `REVERSIBLE_PAIRS`, `CAPSULE_CUTS`, `GOOD_FOR_LABELS`, `SHOP` (with `deadstock`, `charityTrims`, `collective`). `js/shop.js`: `ShopPage` (`App.page`), the page view and bag links (`#basket=`).
- `site.js`: boots the assistant and shows the order dialog. `site-actions.js`: the actions above.
- `remnant_room.hocon`: the network's source. `remnant_room.network.json`, `agent-mcp.json`, `.well-known/`: generated.
- `agent-manifest.json`, `links.json`: public network files. `_headers`: their CORS header and the sandbox worker policy, for Netlify-style hosts.
- `bridge/`: `action-bridge.html` and `agent-manifest.json` (generated), `bridge-actions.js` (shared actions), `basket-window.js` (the shared add).
- `runtime/`: the skill's browser runtime, unchanged.
- `tests/`: `shop.test.mjs` (page object), `ux.test.mjs` (page layout and view), `agentified.test.mjs` (network, actions, dialog), `bridge_actions.test.mjs` (bridge), with DOM stand-ins and a scripted model.

## Hosting

Any static host; `deploy/DEPLOY.md` has the steps for Cloudflare Pages and Netlify, and
`node scripts/set-origins.mjs` sets the studio's address in `bridge/basket-window.js` and
`js/catalog.js`. `_headers` sets the headers below on Netlify-style hosts (Netlify,
Cloudflare Pages); on other hosts set them yourself. Serve `agent-manifest.json`, `remnant_room.network.json`,
`links.json`, `agent-mcp.json`, `.well-known/nsdeploy.json` and
`.well-known/nsdeploy-agent.json` with `Access-Control-Allow-Origin: *`, and
`runtime/sandbox-worker.js` with
`Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
Never block framing of `bridge/`. Use HTTPS.
