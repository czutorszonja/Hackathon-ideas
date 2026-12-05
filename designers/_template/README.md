# SZUGAR partner template

The shared code of the SZUGAR designer shops. `node designers/sync.mjs` copies it into
`designers/pipacs/` and `designers/kavics/` and writes each site's generated files; the
collective's overview, the serve commands and the partner checks are in `designers/README.md`.
This file stays in the template: it is not copied into the shops.

## What a shop is now

Every shop built from this template is an independent maker of add-ons for the **SZUGAR
capsule** (12 pieces, 47 garments; the pieces and the count live in `studio/js/capsule.js`). A
shop sells reversible pieces in the capsule's matte wool crepe, cut exactly as the capsule's own
pieces, so they zip onto a visitor's crew top, mini or shorts:

| Kind sold | Card tag (`CAPSULE_TAGS` in `js/shop.js`) | Zips onto (`CAPSULE_BASES`) |
| --- | --- | --- |
| `sleeve` | Fits the SZUGAR capsule: zips onto your crew top's cap | the crew top (`n-tee`) |
| `trouser-leg` | Fits the SZUGAR capsule: zips onto your shorts | the shorts (`n-shorts`) |
| `skirt-length` | Fits the SZUGAR capsule: zips onto your mini | the mini (`n-mini`) |

- **Pipacs** sells the sleeves: long, elbow and bell in Pearl / Ink, plus Camel / Ink elbow and
  bell sleeves. **Kavics** sells the legs and lengths: knee, slim ankle and wide legs and the knee
  and midi lengths in Ink / Camel, plus Camel / Pearl wide legs and midi length.
- Partner colourways (`colourway: true`) are extra choices and are never counted in the 47
  garments.
- Colours use the capsule's names and hexes: Ink `#16181C`, Pearl `#E6E3DE`, Camel `#A47B52`
  (Oxblood `#581213` belongs to the waistcoat, which no shop sells). Every face is plain crepe.
- Each card shows the piece on the Studio's clay figure, on the stage field, worn with a
  contrasting capsule base (`brand/pieces/`, rendered per site by `scripts/render-pieces.cjs`,
  which refuses a piece whose cut differs from the capsule's).
- The look of the shop follows `docs/brand.md`: the shared `css/base.css`, DM Sans, warm ivory,
  one accent per shop set in the site's `theme.css`.

## What to edit where

| Edit here, in the template | Edit in each site | Never edit (generated) |
| --- | --- | --- |
| `index.html` (with its `{{…}}` slots), `styles.css`, `site.js`, `site-actions.js`, `network.hocon`, `js/shop.js`, `js/collective.js`, `bridge/`, `tests/` | `js/catalogue.js` (the designer, the shop's rules, the pieces), `theme.css`, `brand/favicon.png`, `brand/pieces/`, `README.md` | each site's `index.html`, `catalogue.json`, `<network>.hocon`, `agent-manifest.json`, `links.json` and the network build's outputs |

`js/ux.js` and `css/base.css` are shared with every SZUGAR site and must stay byte-identical to
the Studio's copies; `js/standard.js` is copied from `standard/szugar-fit-standard.js` by sync.
`runtime/` is the agentify-website skill's, unchanged.

## A capsule piece in `js/catalogue.js`

A piece carries the usual fields (`id`, `name`, `kind`, `options`, `faces`, `bands`,
`madeToMeasure`, `description`) and, for the capsule:

- `cut`: the exact cut JSON of the capsule piece it copies (the shop tests compare it with
  `studio/js/capsule.js`, and `options` must equal what the cut derives);
- `capsule`: the capsule uid it matches, so the card can say what it zips onto;
- `colourway`: `true` for a partner colourway;
- `shapeText`: an optional plain-words shape line for the card.

`catalogueProblems` in `js/shop.js` checks these, and sync carries them into `catalogue.json`.

## After an edit

```shell
node designers/sync.mjs                       # both shops (set AGENTIFY_SKILL_DIR when the skill is not in ../agentic-web)
node --test "designers/pipacs/tests/*.test.mjs" "designers/kavics/tests/*.test.mjs"
```

Run in the template itself, the test copies report as skipped; they run in a generated site.
