# Engine round, 23 December 2026: progress and decisions (design/atelier)

Prioritised and kept current so the work survives context compaction. Newest decisions first in
each section. The brief: strengthen the garment construction engine, the modular pattern-cutting
system, the fashion design of the capsule, visual realism and the agent's fashion intelligence,
preserving the stylist, the symmetry defaults, customer colour choices and the shared renderer.
Nothing merges into main; nothing deploys.

## Status board

| # | Objective | State |
|---|---|---|
| 1 | Garment construction engine | the cloth model done (milestone 1); hem-ring solve and normal vote fixed on the way |
| 2 | Modular pattern-cutting system and compatibility | the join interface in the standard and the earned claims on every row (milestone 2, D4) |
| 3 | Fashion design of the capsule | after 2 |
| 4 | Visual realism | shop cloth materials on every piece (milestone 1); cloth-specific hang (milestone 1) |
| 5 | Agent fashion intelligence | milestone 3 (D5): no-key transformation intents (keep the base, change the extension), cloth facts and join claims on every row and in pageFacts, the `transform` topic, the front agent's rule; next: a shopper sweep of more phrasings |
| 6 | Visual evaluation and the final selection | before/after sheets for milestone 1 made; final selection at the end |

## Working rules for this round

- Engine level first: a change must reach every garment through the shared draw path
  (`garment-mesh.js buildOutfit`, `tailor-hang.js`, `decor-kit.js`, `preview3d.js`), never one
  garment at a time.
- Validate on representative pieces (the capsule midi, the wide legs, the bell and souffle sleeves,
  the curtain, opera and meridian marketplace designs) before any collection-wide change.
- Symmetry stays the default; `design.asymmetric` keeps deliberate asymmetry.
- Visual simulation and validated pattern geometry are named apart in code, state and copy.
- Targeted tests after each step; full suite (`npm test`) before any push; no test weakened.
- Commit coherent milestones locally; push only after the full suite is green.
- What the user approved stays: the capsule in its crepe and every marketplace design in its
  maker's cloth are compared byte-for-byte against the committed engine
  (`scripts` live outside the repo in the session scratchpad: a sha1 of every module's positions
  for 4 capsule looks + 63 designs, sections A and B of the comparison).

## Decisions

### D1. The cloth model: a piece hangs as its maker designed it; another cloth moves the hang by the difference between the two cloths

- Before: the only signal shaping the hang was a design's `drape` word, and only on designed
  pieces. A capsule skirt or a visitor's recoloured design hung the same in rigid denim and in silk
  crepe de chine; the shop's weight, drape class and stretch were decoration.
- Now (`studio/js/cloth.js`): `clothOf(fabricId, designDrape, madeIn)` turns the Remnant Room's
  facts (gsm, drape class, stretch, finish) into a drape class for the builders and seven bounded
  hand factors (foldCount, foldDepth, flareHold, puffHold, creaseHold, sag, motion), each the ratio
  of the chosen cloth's hand to the maker's cloth within their classes. The class moves by the class
  difference (a crisp design in a cloth two classes softer hangs fluid; the capsule, designed in a
  medium crepe, follows the chosen cloth's class).
- Reached through: `garment-mesh.js` (the four ring builders: fold count and depth, flare and puff
  hold, hem sag, motion scale; the trouser crease only where the cloth holds one),
  `tailor-hang.js` (the luxe A-line table and the trousers: hold, flute count and depth, press),
  `decor-kit.js` (marketplace flare / puff / bell / legs closures through `Kit.hand`),
  `preview3d.js` (a face in any shop cloth other than the capsule crepes is drawn with that cloth's
  scanned material: velvet pile, denim twill, silk gloss; the capsule crepe keeps its calibrated
  finish), `app.js previewDrafts` (carries `madeIn`, the maker's cloth, on marketplace drafts).
- Invariants, verified: the capsule in its crepe and all 63 marketplace designs in their own cloth
  are unchanged (sections A and B of the comparison byte-identical, except the capsule skirts'
  rounded floor, D2, at most 2 mm where a flute grazed the legs; hem rows identical).
- The numbers are a hand model, not a simulation (bending stiffness rising with weight, falling with
  suppleness and stretch; fold count with the inverse square root of stiffness). No measured bending
  length is claimed anywhere; when the hand is surfaced to visitors and agents (Objective 5) it is
  named "modelled".
- Measured on the capsule midi (luxe, hem area-radius, cm): crepe 21.6, silk crepe de chine 19.9
  (1.7 closer, 11 soft flutes, swings 1.96x), viscose challis 20.1, cotton poplin 21.2, cotton velvet
  21.7, ponte 21.5, rigid denim 22.6 (stands the cone, barely moves 0.55x). Marketplace: the souffle
  sleeve in poplin reads crisp, meridian's crisp legs in silk read medium and lose their crease, the
  opera length in denim stands 1.3 cm wider.

### D2. The luxe A-line ring: the mean line opens before the flutes shrink the ring; the legs' floor is rounded, not clamped

- The first silk midi showed sharp creases and dark streaks low on the skirt. Two causes in
  `aLineTable` (tailor-hang.js): the flute troughs were clamped flat onto the legs' floor (hard
  `max`, a flat facet with an inward-facing normal), and the ring was scaled to the drafted girth
  after the flutes were added, so when a light cloth's extra flutes took up more length than the
  slack, the whole ring shrank (the silk midi lost 20 cm of hem).
- Now: the ring is a mean line between the held line (the cloth's hold) and the drafted cone, with
  flutes of at least the cloth's natural depth about it; it must measure the drafted girth. When the
  least flutes take up more than the slack at the held line, the mean line opens toward the cone;
  when less, they deepen to a cap. A crisp cloth (held = girth) keeps the cone, scaled as before.
  The floor rounds the cloth onto the leg with a smooth max (1.2 cm). Fluid cloth keeps half of the
  flare's slack (HOLD.fluid 0.5: the crepe's own flutes already take up 7 % of its cone).
- Flute count: 128 columns round the skirt, so at most 12 flutes (ten columns each); fewer flutes
  (a crisp cloth) are no deeper for it; more share the same crinkle (depth as 1 / count).

### D3. Normals after the re-lay: a cut sheet votes as one cloth

- `recomputeNormals` decides which side of a triangle is out by a vote per sheet (grid), falling
  back to each vertex's old normal. A cut skirt (shaped hem, slit) is no grid any more, so the whole
  sheet fell back; where a steep fold had left a sideways normal, a few vertices came out facing in
  after the re-lay: small bright plates 5 to 15 cm above the silk hem (visible with the plain
  material too). `sheetSides` now also votes over the mesh's cut sheets (`mesh.tris` with a skirt or
  leg field). Silk midi: 84 vertices off the face normal by more than 25 degrees (up to 180) before,
  0 after; the crepe unchanged.

### D4. The join interface is data in the standard; a piece claims of its join only what its pattern has earned

- Before: the standard fixed the join line and its circumference per band, and every drafter cut its
  join edge to that number and said so in a note. What the two sides are finished to (the lap, the
  zip start, the notches, the tolerance, the allowance, where pleats may begin) lived in each drafter's
  prose, and the studio spoke of "compatible" pieces without saying what had been checked. A
  marketplace design whose pattern is a 3D concept read like a drafted one.
- Now: `JOIN_INTERFACE` in both copies of the Fit Standard (`standard/szugar-fit-standard.js`,
  `studio/js/standard.js`, byte-identical): zip halves of one length (the band's join
  circumference), a 0.5 cm tolerance measured on the stitching line, 1 cm seam allowance, notches
  at the zip start and the quarter points, the tape between the two layers, the base's lip over the
  zip (skirt 2.5 cm, shorts and bodice 2 cm), the extension plain for 2.5 cm below the join. Three
  claims (`JOIN_CLAIMS`): *measured* (the pattern is drafted here and its join edge, measured back
  on the stitching line by `js/join-facts.js`, is the standard within tolerance), *drafted* (drafted
  to the standard, not measured back, or measured off: then the words say by how much) and
  *simulated* (a 3D concept: shown joined in the preview only). No claim says a join has been sewn
  and worn; every pair statement ends "Not sewn and tested: the maker's toile does that."
- `js/join-facts.js` reads both drafters' conventions (tagged outline segments; named index ranges),
  counts a piece cut on the fold twice and divides by the join's count (two sleeves, two legs), takes
  closed darts and pleats off the edge, and draws a gathered top up to the zip only where the drafter
  says the gathered edge is the join (`summary.gatheredEdge`, new on skirt lengths; the balloon leg
  gathers its hem, not its join).
- Measured: all 11 capsule pieces with a join in bands A–F and made to measure on three bodies are
  exactly the standard (0.00 cm off); all 83 join sides of the 63 marketplace designs at band B are
  within tolerance (81 exact; the two gathered lengths exact after gathering). The atelier legs
  (meridian, tide, orb) meet the atlas shorts at 75 cm; a band-B base with a band-C leg is refused
  with the 6 cm gap said.
- Surfaced: `piecesInLook()` rows carry `construction[]` (claim, zip length, zip start, lip,
  measured edge, statement) and, on an extension, `pairing` (ok, with, claim, gap, statement); the
  state's `outfit.modules[].joins[].claim`; `pageFacts.joinInterface` and `pageFacts.joinClaims`
  for the agents; marketplace rows carry `construction` ("pattern measured · zips onto a band-B
  trouser leg join, 75 cm", drafted at the band of the base worn) and the market panel shows it.
  The `joins` rows of `piecesInLook()` keep their shape (assembly tests pin it).
- The atelier's fitting top is detachable (`garments/mini.js separateCrown`): its own sleeve head
  travels with each sleeve and zips at the armhole. The claims read that case: the head's join edge is
  measured before it leaves the top (`summary.capJoinMeasuredCm`), the carried head is skipped on the
  sleeve's side (`piece.carried`), and the pair checks a second edge, crown against armhole plus the
  designed ease (40 + 1.5 cm). The words call it what the drafter calls it, a fitting prototype for a
  toile.
- Not claimed: that any two pieces have been sewn and worn together, or that a 3D concept's join
  works. The 3D fit check (`garment-mesh.js`, 0.25 cm) stays separate: it checks the preview's
  rings, the claims check the pattern.

## Done

- Milestone 1, committed on design/atelier as "The cloth model: a Remnant Room cloth hangs as itself":
  `studio/js/cloth.js` (new), changes in `garment-mesh.js`, `tailor-hang.js`, `decor-kit.js`,
  `preview3d.js`, `app.js`; `studio/tests/cloth.test.mjs` (6 tests: reference and moved cloth,
  bounds, the catalogue's order, suitability words, the midi in three cloths with clean hems, a
  marketplace leg in and out of its maker's cloth).
- Milestone 2, committed on design/atelier as "The join interface: a piece claims of its join only what its pattern has earned":
  `JOIN_INTERFACE` and `JOIN_CLAIMS` in both standard copies, `studio/js/join-facts.js` (new),
  `app.js` (construction and pairing rows, claims in the state, the agents' facts), `collective.js`
  (`constructionOf`, rows), `market.js`, `copy.js`, `garments/skirt.js` (`gatheredEdge`),
  `design-spec.js` (rule 5 respects `keptKinds`: "keep my shorts, design the legs" adds no second
  shorts base), `studio/tests/join-standard.test.mjs` (7 tests).
- Milestone 3, committed on design/atelier as "The agents know what a transformation is, what a cloth
  does and what a join has earned": no-key intents for "turn these shorts into evening trousers
  without changing the shorts" and "keep my fitted bodice but give it Renaissance sleeves"
  (`understand.js`: the base stays, the marketplace is searched for the extension; `collective.js
  requestedZip` learns sleeves on a kept top, with the plan words); cloth facts on every piece in the
  look (`cloth: {name, weight, drape, hand, suits, modelled}` from `js/cloth.js`) and `hang` + `suits`
  on marketplace rows; the stylist's hang note speaks from the cloth model; the knowledge topic
  `transform` (27, era references in a modern way; `pickTopicIds` keyword first); the front agent's
  instructions are at their budget cap (agentified.test.mjs: 4,950 characters, a 300-character call
  margin and a ledger), so the transformation rule lives in the `transform` topic and in pageFacts,
  not in the hocon; the no-key fit answer says what is claimed and what
  is not; `design-spec` rule 5 test for a kept base; the hero headline back to "12 pieces. 47
  garments." (the founder's 23 Dec note).
- The paper doll puts on what you drop (the founder's note of 23 Dec, committed on design/atelier as
  "The paper doll puts on the cut-out you drop"): the sleeves cut-out shows the pair in the colour of
  the top that is on (a new Ink flat still, `media/hero/stills/flat/n-sleeves-ink-*.webp`, shot on
  the stage as the pearl one was); sleeves dropped on a waistcoat are refused with the reason instead
  of swapping the shirt; the status line says when the sleeves came off with a waistcoat. The full
  shelf (every piece its own sticker, every combination rendered) waits for the re-shoot session:
  docs/BACKLOG.md.
- Before/after sheets (session scratchpad, `atelier/sheet-*.png`): the capsule midi in six cloths at
  front, quarter and side; the wide legs in five; the bell sleeve in four and the souffle in three;
  curtain, opera and meridian in their own and other cloths.

## Open and deferred

- `suitability()` and the hand words reach the agents (state rows, marketplace rows, pageFacts) and
  the stylist's hang note; the page itself (the pieces panel, the market card) does not show them yet.
- The sleeves and the marketplace closures use the hand factors, but the sleeve head and armhole
  geometry, inter-layer shadow and hem thickness are untouched (Objective 1, later items).
- The 3D preview on the page starts only when the stage scrolls into view (an IntersectionObserver
  with a 400 px margin); render scripts call `view.startPreview()` themselves.
- See docs/BACKLOG.md for the handover of the previous round (stylist, symmetry, renderer).
