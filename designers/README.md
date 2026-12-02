# SZUGAR designer sites (fictional collective members)

Two made-up designers who sell SZUGAR Puzzleware modules on their own agentified sites.
Their pieces join each other's, and the SZUGAR Studio's, because all follow the
**SZUGAR Fit Standard** (`standard/szugar-fit-standard.js`).

| Folder | Site | Look | Local URL | Network |
|---|---|---|---|---|
| `pipacs/` | SZUGAR × Pipacs ("poppy") | Liquid thorn and liquid chrome, with one signal-red flash | `http://[::1]:8082/` | `http://[::1]:8082/pipacs` |
| `kavics/` | SZUGAR × Kavics ("pebble") | Mercury satin and pearl holo, calm and rounded | `http://[::1]:8083/` | `http://[::1]:8083/kavics` |

Each published folder is self-contained. To host them, see `deploy/DEPLOY.md`: one
command (`node scripts/set-origins.mjs`) points every site at the others' addresses.

## How the folders are built

`_template/` holds the shared code. `sync.mjs` copies it into each site and writes the
generated files:

```shell
node designers/sync.mjs            # both sites
node designers/sync.mjs pipacs     # one site
```

| A site owns (edit these) | Copied from `_template/` (edit there) | Generated (never edit) |
|---|---|---|
| `js/catalogue.js` (designer, shop rules, pieces), `theme.css`, `brand/favicon.png`, `README.md` | `js/shop.js`, `js/ux.js`, `site-actions.js`, `site.js`, `styles.css`, `bridge/bridge-actions.js`, `bridge/bag-window.js`, `tests/`, `fonts/`, `brand/szugar-mark*.webp`, `brand/swatch-*.webp` | `index.html`, `catalogue.json`, `<network>.hocon`, `agent-manifest.json`, `links.json`; then by the skill's build: `<network>.network.json`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`, `agent-mcp.json`, `.well-known/` |

`sync.mjs` also copies `standard/szugar-fit-standard.js` to `js/standard.js` and the
agentify-website skill's `runtime/` unchanged. It looks for the skill in the starter kit
cloned next to this repository (`../agentic-web`); set `AGENTIFY_SKILL_DIR` to its
`skills/agentify-website` folder if it is somewhere else (`scripts/skill-dir.mjs`).

`js/ux.js` is the SZUGAR sites' shared ux-kit (disclosures that open when something
inside them changes, the phone's bottom bar with the bag and Ask, and tidying the assistant
once it loads). It is the same file as `studio/js/ux.js`; keep the copies identical.

To add a designer: copy `pipacs/js/catalogue.js` and `pipacs/theme.css` into a new
folder, change them, add the id to `SITES` in `sync.mjs`, make a favicon and run it.

## Public catalogue and agent actions (the same in every designer site)

- `catalogue.json`: `{designer:{id,name,tagline,origin,network}, standardVersion:"0.1", pieces:[{id, name, kind, options, faces:{side1,side2}, bands:{A..F:{stock,priceGBP}}, madeToMeasure:{priceGBP,weeks}, description}]}`.
- Agent tools (`website_*`): `get_designer_state` (read), `find_band({bust?, waist?, hip?})` (read; the standard's `bandFor` rule, so the model never works a band out itself), `search_pieces({kind?, band?, join?, shape?, length?, neckline?, maxPriceGBP?, print?})` (read; `print` is side 1's, since side 2 is always plain), `check_piece({pieceId, band | madeToMeasure, quantity?})` (read), `add_to_bag` (write, same input), `place_demo_order({name, email, fulfilment: "post"|"collect", address?, expectedVersion})` (irreversible, confirmed in a dialog).
- The bag is kept in the visitor's browser on the designer's origin (`BagStore` in `js/shop.js`, `localStorage` key `szugar-<id>-bag-v1`, lines only), so it survives a reload and the bag window adds to the same bag.
- Shared with other agent sites through `bridge/`: `search_pieces` and `check_piece` with every site (`"*"`, public catalogue facts only, no bag), as the collective's designer contract lists them. `find_band` stays on the designer's own page: a partner such as the studio sends a band, not body girths; `add_to_bag` only with the SZUGAR Studio's origin (locally `http://127.0.0.1:8080`), in a window on the designer's site where the visitor confirms. It saves the line in the browser bag and returns `{ok, addedToBag: true, reference, line, bag, shopUrl, message}`; when the browser keeps no site data it returns `addedToBag: false`. Either way `shopUrl` ends in `#bag=<pieceId>:<band|MTM>:<qty>`: the shop page adds only what its bag lacks, so the link never adds a line twice and also works in another browser.
- `catalogue.json` gets `Access-Control-Allow-Origin: *` from `_headers` on a static host, but not from the skill's local `serve_site.mjs`; partners should use the bridge's `search_pieces` instead of fetching it.

## Serve and test

```shell
S=../agentic-web/skills/agentify-website/scripts
node $S/serve_site.mjs designers/pipacs --host ::1 --port 8082 --open-as '[::1]'
node $S/serve_site.mjs designers/kavics --host ::1 --port 8083 --open-as '[::1]'
node --test "designers/pipacs/tests/*.test.mjs"
node --test "designers/kavics/tests/*.test.mjs"
```

The partner checks use the addresses `deploy/active-origins.json` names now (local, or
hosted after `node scripts/set-origins.mjs cloudflare`):

<!-- set-origins:start -->
```shell
node $S/check_partner.mjs "http://[::1]:8082/pipacs" --origin http://127.0.0.1:8080
node $S/check_partner.mjs "http://[::1]:8083/kavics" --origin http://127.0.0.1:8080
```
<!-- set-origins:end -->

Quote the `[::1]` addresses: some shells (zsh) read the brackets as a file pattern.

The test cases live in `_template/tests/*.cases.mjs`; each `*.test.mjs` runs its cases only
in a generated site. Run in `_template/` itself (or by a glob such as
`node --test "designers/**/*.test.mjs"`), the template's copies report as skipped.

On a machine without IPv6 (such as the cloud container these were built in) serve them
on `--host 127.0.0.1 --open-as 127.0.0.1` instead; then the partner URLs change to
`http://127.0.0.1:8082/pipacs` and `http://127.0.0.1:8083/kavics`, and the key cookie
is shared with the studio on 127.0.0.1:8080. With IPv6 the two designers share the
`[::1]` host name, and so its key cookie, with each other.

Both designers are fictional and both shops are demos: no payment is taken and nothing
is made or posted.
