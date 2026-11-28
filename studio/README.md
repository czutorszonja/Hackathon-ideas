# Bias & Block, agentified

A made-to-measure skirt pattern studio: you type measurements or upload a 3D body scan, and
it drafts a straight, A-line or flared skirt, shows it on a 3D body, prints it at home, and
works out how much fabric to buy. An assistant is built into the page. It runs in the
visitor's browser, uses the visitor's own LLM key, answers from the studio's real data and
calls the studio's own functions on `App.page` (`js/app.js`). Other agent sites can call its
network, and it can ask the partner fabric shop, The Remnant Room. The site is plain HTML,
CSS and JavaScript modules with no build step. It was agentified in place with the
agentify-website skill.

## Run it

Run this from `/home/user/pattern-studio`. The skill lives in
`/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website`.

```shell
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

Then open http://127.0.0.1:8080/. Use the server, not `file://`: modules need HTTP, and the
server sends the CORS header on the public files so other sites can call this one. The
second command serves the partner shop, which the assistant asks about fabric.

Under **Ask Bias & Block**, open **⚙ AI model settings** and add a key. The default is
hosted Otari with `alibaba/qwen3.8-flash`. Then try a sample, such as "Make it A-line and
5 cm longer." On `127.0.0.1` the runtime also keeps the key in a cookie that any local page
can read, so use a key with a low spending limit. When you are done, select
**Delete setup** under **Advanced settings (optional)**, then close the tab: the tab keeps
using the key until it is closed.

### Privacy

The studio uploads nothing, and scan files are measured in the browser. If you use the
assistant, it sends your messages, and the page data it reads (measurements and pattern
figures included), to the LLM provider you choose. Changes it makes run at once, with no
dialog, and you can change them back on the page. The studio has no irreversible actions.

## What the assistant can do

| Action (`website_*`) | Effect | Wraps |
| --- | --- | --- |
| `get_studio_state` | read | `getState()`: measurements, style, finished sizes, pieces, notes and warnings, fabric estimate, scan result, preview, allowed values, page facts with the shop's link |
| `estimate_skirt` | read | `estimateSkirt(input)`: sizes and metres for other measurements on the default fit. The page does not change. |
| `set_measurements` | write | `setMeasurements(partial)` |
| `set_style` | write | `setStyle(partial)` |
| `reset_style` | write | `resetStyle()` |
| `set_fabric` | write | `setFabric(partial)` (width, one-way, preview colour and print) |
| `set_preview` | write | `setPreview(partial)` |

The assistant declines the following: sewing, cutting or posting anything; printed
patterns; garments other than skirts; measuring from photos or from files sent in the chat
(scans are uploaded on the page only); medical or size advice beyond the pattern; and
guaranteed fit (it recommends a toile).

## Linked site: The Remnant Room

- **Network URL.** The partner is at `http://localhost:8081/remnant_room`, labelled "The
  Remnant Room". It is served on `localhost` while this site is on `127.0.0.1`: if both
  used one host name, the runtime's key cookie would reach both sites.
- **Consent card.** Before any contact, the chat shows a card with the shop's name, its
  host and the first 140 characters of the request. **Always allow** skips the card for
  every partner on that host until the page is reloaded.
- **What a request contains.** A request is one short question, such as "2 m of 150 cm wide
  fabric for an A-line skirt: what is in stock, and the price of that cut?" The assistant
  takes the metres and width from the studio's fabric estimate. It is told never to put
  names, emails, phone numbers or codes in a request, but the runtime does not filter it,
  so check the card.
- **Where it runs.** The shop's network runs in this browser on your key, with only what
  the shop's bridge shares with this site: the reads `search_fabrics` and `check_stock`,
  and the write `add_to_basket`. A partner call costs more than the card's token estimate.
- **Adding to the shop's basket.** `add_to_basket` opens in the shop's own window, where
  you check the cut and its price and confirm it. You type no personal details anywhere,
  and the chat gets back only a reference and the cut that was added.

## Other agent sites

The network URL is `<site root>/bias_and_block`; locally it is
`http://127.0.0.1:8080/bias_and_block`. A calling site runs this network in its own
visitor's browser on that visitor's key. It gets no page tools, so the assistant points
its visitors to this site's page. It gets only what `bridge/bridge-actions.js` shares,
which is `estimate_skirt`, open to every site (`"*"`). That read uses only the figures in
the request and a fresh page object. A calling site's visitor also gets a consent card when
this network asks The Remnant Room.

## Tests

```shell
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/build_network.mjs studio/bias_and_block.hocon --manifest studio/agent-manifest.json --check
node --test "studio/tests/agentified.test.mjs" "studio/tests/bridge*.test.mjs" "studio/tests/drafting.test.mjs" "studio/tests/measure-scan.test.mjs"
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/check_partner.mjs http://localhost:8081/remnant_room --origin http://127.0.0.1:8080
node /home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/check_partner.mjs http://127.0.0.1:8080/bias_and_block
```

After changing the `.hocon` or the manifest, run the build without `--check`.

## Files

- `index.html`, `styles.css` (the assistant styles are at the end), `favicon.svg`.
- `js/app.js`: `StudioPage` (`App.page`) and the page view. `js/config.js`: site settings.
  `js/drafting.js`, `js/measure-scan.js`, and the 3D preview modules.
- `site.js`: boots the assistant. `DIALOGS` is empty because no action is irreversible.
- `site-actions.js`: the actions above.
- `bias_and_block.hocon`: the network's source. `bias_and_block.network.json`,
  `agent-mcp.json` and `.well-known/` are generated by the build.
- `agent-manifest.json`, `links.json`: the public network files.
- `bridge/`: `action-bridge.html` and `agent-manifest.json` are generated by the build.
  `bridge-actions.js` holds the shared `estimate_skirt`.
- `runtime/`: the skill's browser runtime, unchanged.
- `tests/`: `agentified.test.mjs` (network, actions, page, consent card) and
  `bridge_actions.test.mjs` (the shared read), with DOM stand-ins and a scripted model.
  Also `drafting.test.mjs`, `measure-scan.test.mjs` and `preview3d.test.mjs`.

## Hosting

Any static host works. Use HTTPS.

- Serve `agent-manifest.json`, `bias_and_block.network.json`, `links.json`,
  `agent-mcp.json`, `.well-known/nsdeploy.json` and `.well-known/nsdeploy-agent.json`
  with `Access-Control-Allow-Origin: *`.
- Serve `runtime/sandbox-worker.js` with
  `Content-Security-Policy: default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'`.
- Never block framing of `bridge/`.
- If you add a Content-Security-Policy, allow the shop's origin in `connect-src` and
  `frame-src`.

The local URLs change at hosting:

- In `bias_and_block.hocon`, put the shop's https network URL in `tools` and `link_labels`.
  If the URL's path changes, the tool name changes too, so update the "How to work" line.
- In `agent-manifest.json`, put the shop's https origin in `allowed_peers`.
- In `js/config.js`, set `SITE.fabricShopUrl` to the shop's https page.
- In `fabric-shop/bridge/basket-window.js`, add this studio's https origin to
  `BasketWindow.CALLERS`.

Then rebuild and run both checks against the https URLs. Once the site is hosted, it can be
listed in the NANDA Index or in the agentic-web list of agentic websites.
