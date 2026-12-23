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
| 2 | Modular pattern-cutting system and compatibility | next: the join interface standard and compatibility facts |
| 3 | Fashion design of the capsule | after 2 |
| 4 | Visual realism | shop cloth materials on every piece (milestone 1); cloth-specific hang (milestone 1) |
| 5 | Agent fashion intelligence | queued: keptKinds fix, facts on rows, era topic, no-key intents, suitability in the stylist |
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

## Done

- Milestone 1, committed on design/atelier as "The cloth model: a Remnant Room cloth hangs as itself":
  `studio/js/cloth.js` (new), changes in `garment-mesh.js`, `tailor-hang.js`, `decor-kit.js`,
  `preview3d.js`, `app.js`; `studio/tests/cloth.test.mjs` (6 tests: reference and moved cloth,
  bounds, the catalogue's order, suitability words, the midi in three cloths with clean hems, a
  marketplace leg in and out of its maker's cloth).
- Before/after sheets (session scratchpad, `atelier/sheet-*.png`): the capsule midi in six cloths at
  front, quarter and side; the wide legs in five; the bell sleeve in four and the souffle in three;
  curtain, opera and meridian in their own and other cloths.

## Open and deferred

- `suitability()` (cloth.js) is not yet wired into the stylist's fabric reasons or the agents'
  rows: Objective 5.
- The hand words (`clothOf().hand`) are not yet shown on the page or in the state rows.
- The sleeves and the marketplace closures use the hand factors, but the sleeve head and armhole
  geometry, inter-layer shadow and hem thickness are untouched (Objective 1, later items).
- The 3D preview on the page starts only when the stage scrolls into view (an IntersectionObserver
  with a 400 px margin); render scripts call `view.startPreview()` themselves.
- See docs/BACKLOG.md for the handover of the previous round (stylist, symmetry, renderer).
