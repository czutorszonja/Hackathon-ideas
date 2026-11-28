# Bias & Block — Open Agentic Web Challenge entry

Two linked open agentic websites, built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/):

- **`studio/` — Bias & Block**: drafts a made-to-measure skirt block (straight, A-line, flared) from typed measurements or an uploaded 3D body scan (GLB/OBJ/PLY/STL, measured in the browser), shows it on a 3D mannequin or the scan, prints it at home on A4/Letter, and works out how much fabric to buy. Its assistant (network `bias_and_block`) changes the pattern in plain words and asks the fabric shop's assistant about suitable fabric and stock.
- **`fabric-shop/` — The Remnant Room**: a made-up dressmaking-fabric shop (demo: no payment, nothing posted). Its assistant (network `remnant_room`) finds fabric, checks stock and prices, fills the basket and places a demo order. It shares fabric search and stock reads with any site, and lets the studio send a cut to its basket in the shop's own window, where the visitor confirms.

Everything runs in the browser: no server code. Visitors bring their own AI key (default router: hosted Otari, model `alibaba/qwen3.8-flash`; Anthropic or OpenRouter also work from the settings panel).

## Run locally

Needs Node.js 22+ and the challenge's starter kit (for the build and serve scripts):

```shell
git clone https://github.com/cognizant-ai-labs/agentic-web ../agentic-web
SKILL_DIR=../agentic-web/skills/agentify-website
node $SKILL_DIR/scripts/serve_site.mjs studio --port 8080 --open-as 127.0.0.1
node $SKILL_DIR/scripts/serve_site.mjs fabric-shop --port 8081 --open-as localhost
```

Open http://127.0.0.1:8080/ (studio) and http://localhost:8081/ (shop). The two host names matter: the runtime keeps keys per host name.

## Test

```shell
npm test                                   # studio: drafting, scan measuring, 3D, agent
node --test "fabric-shop/tests/*.test.mjs" # shop
node $SKILL_DIR/scripts/build_network.mjs studio/bias_and_block.hocon --manifest studio/agent-manifest.json --check
node $SKILL_DIR/scripts/build_network.mjs fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
```

## Before hosting (replace the local addresses)

Host the two sites on two different HTTPS origins, then:

1. `studio/bias_and_block.hocon`: the shop's network URL in `tools` and `link_labels`.
2. `studio/agent-manifest.json`: the shop's origin in `allowed_peers`.
3. `studio/js/config.js`: `SITE.fabricShopUrl` (and `patternShopUrl` if you sell printed patterns, e.g. on Etsy).
4. `fabric-shop/bridge/basket-window.js`: the studio's origin in `BasketWindow.CALLERS`.
5. Rebuild both networks (commands above without `--check`) and run the tests.

See `studio/README.md` and `fabric-shop/README.md` for each site's details and limits.

## Drafting method

The block follows the close-fitting straight skirt in Aldrich, *Metric Pattern Cutting for Women's Wear*. All constants are in `DEFAULTS` in `studio/js/drafting.js`; values marked `// check` are worth confirming against your own method. Always make a toile first.
