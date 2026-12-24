# Backlog and handover (design/atelier, 23 December 2026)

A concise record for the next session. Decisions first, then what is open, then what is deferred
on purpose. Nothing here is deployed: main stays at the decoration round until the founder has
seen the results.

## Architectural decisions made on 23 December

1. **One draft builder for every renderer.** `StudioPage.previewDrafts(modules?, {faces?})` in
   `studio/js/app.js` is the only place drafts for the 3D stage are assembled: the live stage
   (`view.js`), look options (`lookPreviewDrafts`) and marketplace previews (`market.js`) all go
   through it. Root cause of the "Curtain call looks weird" report: the off-stage path built drafts
   without the pieces' uids, and a design's decoration and fullness (`decor.js recipeFor(uid)`) hang
   on the uid "mk-<design>-<part>", so every decorated design previewed as a plain shape and a
   sleeve pair drew one sleeve. Verified on the Curtain call skirt and the Soufflé sleeves: preview
   and worn garment now match.
2. **The stylist (`studio/js/stylist.js`).** Seven curated palettes plus mono and tonal; a piece
   fitted without a colour becomes one garment with what it joins (its base's very cloth), or takes
   the look's palette or a quiet/accent partner; every module records who chose its cloth
   (`chosen`: visitor, stylist, maker, palette:<id>, sample). The visitor's own choices are never
   overwritten; `restoreOriginal` puts the maker's cloth back.
3. **Honest discovery.** `collective.browse` separates design (cut, silhouette, occasion) from
   appearance; colours are told apart (light pink/hot pink, light blue/navy, peach/orange), bound to
   garments when named with one ("chocolate trousers with an ivory blouse"), and resolved against
   The Remnant Room's real catalogue: exact within `SAME` (0.07 Lab), else "closest", unstocked
   cloth "on request", never invented. Fabric reasoning (`fabricWhy`) judges the part that hangs and
   measures a change against the maker's own cloth; gathers want a cloth that gathers.
4. **Symmetry by default, asymmetry by request.** `validateDesign` levels one-sided cuts in new and
   edited designs (`symmetricCut`), with a "levelled:" warning, unless `design.asymmetric: true`
   (also per look in options mode). Saved looks keep their cuts (`level:false`). The collective's
   one-sided records are shown levelled through `collective-data LEVELLED`; the makers' originals
   are untouched. docs/brand.md §15, principle 1.
5. **Agent facts, not instructions.** The front agent's prompt stays within its budget (4,942 of
   4,950 characters); new knowledge travels in tool results instead: each marketplace piece carries
   `maker {name, design, cloth, original, licence}` in the state, so the agent can tell the original
   from a styled version and summarise a made-to-order request without inventing a price.

## Open before main moves (must be true before a fast-forward)

- Full suite green on the branch (studio + fabric-shop + scripts), the starter kit's Stage 1
  conformance check against the local site, then the founder's visual yes.
- The agent prompt lives in `studio/szugar_studio.hocon`; `szugar_studio.network.json` is built from
  it (`node scripts/set-origins.mjs local` with the kit, which `set-origins.test` also checks).
  Never hand-edit the JSON or anything under `runtime/`.
- Every picture the site shows was retaken on 24 December. After a change to the engine that alters a garment:
  `scripts/collective-photos/` (marketplace), `scripts/render-hero-stills.cjs` (film, paper doll, How it works, grid, flat
  lays), `scripts/render-stills.cjs` then `scripts/build-collection.mjs` (collection pages), then
  `scripts/evidence/images-index.mjs`. `docs/hero/` keeps its older evidence pictures on purpose.
- Demo sheets A–C from the brief (Atelier in three styling directions; the manual customisation
  flow; the summer-wedding request end to end). Scripts to start from: the scratch review and
  market-check drivers described in the session, or `scripts/collective-photos/shoot.cjs`.
- Devpost screenshots and the demo video (founder's own voice, recorded on the founder's laptop).

## Waiting for the founder's yes (24 December)

- **Home as four pages.** Her spoken notes: after the film and the makers and the agents,
  "everything else is sort of repeating itself and not neat"; the "One wardrobe, many makers" wall
  "potentially belongs to marketplace"; "How it works" is "something the first picture explains".
  Proposal: home = film, story, makers, agents. Move the wall (the photographs and "Start with the
  basics") to the top of the Marketplace page; drop the home "How it works" strip (the page of that
  name stays in the menu). Half a day with tests (`home-pages.test.mjs` names the six sections in
  `PAGES`; `page-rules.test.mjs`; the judges' check reads the home page's links). Not done without
  her yes: it removes things she built.
- **Scrolling.** The page-by-page snap stays (she said she may agree with it now that she knows
  what it does) and is steadier. If she still dislikes it: `page-by-page.js` has one switch to make
  (do not call `settle()`; keep the keys), or CSS `scroll-snap-type: y proximity` in its place.
- **Prices (post-hackathon, her words: "unrelated to the hackathon").** Today a card's price is the
  pattern licence fee, £9 to £29, and the cloth is priced per metre beside it; nothing shows what
  the made garment costs, so the marketplace reads as cheap. Proposal: show three lines on every
  listing and in the look's summary: pattern licence (as now), cloth (metres from the fitted
  pattern x the shop's price per metre; the drafters already return the metres), making (a maker's
  rate x hours by piece kind: a sleeve pair 2 h, a skirt length 3 h, a bodice 6 h, tailored legs
  5 h, as fields on the listing form), and the total as "made to order from £...". With cloth at
  £20 per metre a top comes to about £150 to £180 and a dress with sleeves to £280 or more, which
  is where she wants it. Needs her numbers for the making rate; one day with tests.

## Next for the pattern engine (from the research of 24 December, docs/PROGRESS.md D7)

1. Fit the sleeve cap to the armhole: choose the ease, solve the cap height by bisection until the seam lengths agree,
   instead of drafting the cap from rules and reporting the difference.
2. A seam allowance per edge (hem 4 cm, zip 1.5 cm, curved seams 1 cm) instead of one for the piece.
3. The base owns the join curve and hands it to the extension, so a curved or slanted join is possible.
4. Join lengths limited to zips a shop sells, with the start and stop marked and which half sits on the base.
5. A toile of one real pair. Until then every join statement keeps "Not sewn and tested".

## Deferred on purpose (small, for a less expensive session)

- "Keep my fitted bodice but give me a gothic skirt" (no key) still answers with skirt panels and "I can keep your
  mini"; the fit answer should say the join line shows in an opened listing.
- Steer a generated slit away from the hem zip of a plain base (today the pair only says that it crosses).
- "Little black dress" followed by "another one" offers the floor-length Dusk; "the third one" may arrive in the cloth
  of the piece shown before it.
- Taste check: a lone "peach" resolves to caramel cotton sateen as the nearest Lab colour; a stylist
  might prefer blush. Consider a hue-weighted distance in `stylist.nearest`.
- Exhaustive no-key chat probes for the new rules (palette phrasing, "keep the skirt pink but
  change the top", "put the top back"); the stylist test covers the representative flows.
- `docs/DEVELOPMENT_TIMELINE.md` entry for the atelier round; README polish.
- Clean up old worktrees and servers in the scratchpad.
- Marketplace cards: a "Styled" tag colour and spacing pass (CSS only).
- Show the cloth facts on the page: the hand words and `suits.why` on the pieces panel and the market
  card (the data is on the rows already: `cloth`, `hang`, `suits`).
- No-key transformations cover legs, sleeves and skirt lengths by the words "turn … into", "keep my …",
  "without changing …"; a shopper sweep with more phrasings (and colours in the same sentence, which
  the rule leaves to the colour logic) belongs to the next no-key round.
- The paper doll as a shelf of the twelve pieces (the founder's 23 Dec note): today the hero has 36
  pictures (6 tops × 6 bottoms) and four category cut-outs, so a drop can only choose among those
  pictures. The honest version renders each capsule piece as its own sticker and every combination
  the pieces allow (tops × sleeves × bases × lengths, both faces) with `scripts/render-hero-stills.cjs`
  on the smooth figure, and the shelf moves on to the next piece after a drop. Until then the drop puts on the
  piece in the colour that is on and refuses what cannot zip (design/atelier, 23 Dec). The script can now make
  such cut-outs (`--only paper`); what is left is the list of combinations and the shelf itself.

## Known limitations

- The cloth model (`studio/js/cloth.js`, engine round of 23 December, docs/PROGRESS.md D1) is a
  hand model from the shop's catalogue facts, not a cloth simulation: it moves fold count and depth,
  flare and puff hold, crease, sag and motion by bounded factors. It cannot show what it does not
  model: cloth thickness at edges, inter-layer shadow, a bias cut, a lining's weight, or how a
  specific bolt actually behaves. Nothing in the product claims a measured bending length.
- Join claims (`studio/js/join-facts.js`, docs/PROGRESS.md D4) are earned from the flat pattern:
  "pattern measured" means the join edge of the drafted pieces, measured on the stitching line, is
  the standard length within 0.5 cm. It does not mean the pieces have been sewn, zipped and worn
  together; no toile has been made of any pair, and the words say so. A listing whose pattern is a
  3D concept carries only "3D concept". The 3D preview's own join check (0.25 cm on the rings) is
  separate from the pattern claim.
- The skirt mesh has 128 columns round the body, so the luxe A-line draws at most 12 flutes; a
  very light cloth's finer ripples are summarised in fewer, slightly deeper ones.
- Previews are rendered in the browser on the visitor's machine; the first marketplace page with
  a dressed figure draws them one at a time (about 30 ms each), so a cold page shows photographs
  first and previews a moment later.
- Approximate colours are said, never hidden; a cloth not in stock is "on request", and no order
  is ever placed: the request summary is a demo handoff.
