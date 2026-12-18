# Retire Pipacs and Kavics: plan

Decision (founder, 13 Dec 2026): retire the partner sub-brand sites **SZUGAR × Pipacs**
(`designers/pipacs/`) and **SZUGAR × Kavics** (`designers/kavics/`). Keep two sites: **SZUGAR Studio**
(`studio/`) and **The Remnant Room** (`fabric-shop/`).

Read at HEAD `763370b` (feature/hero-puzzleware = main). Line numbers are from that commit. Another
workflow (round 4 polish) is editing the main tree now, so **re-grep every anchor before editing**.
All work starts from the branch head **after round 4 lands**, not from 763370b.

Hard rules (unchanged):
- Never edit a `runtime/` folder. `studio/runtime/` and `fabric-shop/runtime/` stay byte-for-byte.
  Deleting `designers/*/runtime/` together with the retired sites is a removal, covered by the decision.
- The shared copies stay identical across the remaining sites (see §7).
- `deploy/active-origins.json` keeps `"profile": "local"`.
- Generated network files (`*.network.json`) are never hand-edited: rebuild them with the skill's
  `build_network.mjs` (skill at `/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website`,
  found by `scripts/skill-dir.mjs`; `../agentic-web` does not exist on this machine).

---

## 1. Goal and final shape

**Two sites.**

| Folder | Site | Local origin | Pages project |
|---|---|---|---|
| `studio/` | SZUGAR Studio | `http://127.0.0.1:8080` | `szugar-studio` |
| `fabric-shop/` | The Remnant Room | `http://localhost:8081` | `szugar-remnant-room` |

No `[::1]` origins remain, so the IPv6 note, the `[::1]` serve lines and the port proxy 8119 are no
longer needed for the demo.

**What the Studio shows and sells.** The 12-piece capsule (`studio/js/capsule.js` `CAPSULE_PIECES`)
already contains every piece the partners sold: long, elbow and bell sleeves (`n-sleeves`, `n-elbow`,
`n-bell`), knee and midi lengths (`n-knee`, `n-midi`), knee, slim ankle and wide legs (`n-bermuda`,
`n-trouser`, `n-wide`). They attach from the Pieces shelf (`SHELF_GROUPS`: Tops, Sleeves, Skirt lengths,
Shorts and legs), are drafted here as patterns, and their cloth is priced by The Remnant Room's
`CAPSULE_CUTS` (`fabric-shop/js/catalog.js:410`). **No new piece data is needed.** What goes:
ready-made purchase from a partner (band, stock, price, partner bag) and the partner colourways
(Camel/Ink elbow and bell sleeves; Camel/Pearl wide legs and midi). Those colourways stay reachable
with per-piece cloth (`set_cloth` / `App.page.setCloth(index, faces)`), e.g. "make the bell sleeves Camel".

The `#compatible` panel ("Find compatible pieces") loses its collective section and becomes the
Studio's own add-on panel, **"Sleeves, lengths and legs"** (hash `#compatible` kept, to avoid
deep-link churn), with a one-line lede pointing at the capsule add-ons on the Pieces shelf, then the
existing ready-made looks and "Add a studio piece".

**What the assistant does across the two sites.** The Studio assistant (`szugar_studio` network)
works on the outfit with its `website_*` tools (attach, swap, reverse, cloth, patterns, design) and
has **one partner**, `remnant_room`: after the visitor agrees on the consent card, it asks The Remnant
Room's assistant for deadstock cloth using the metres per face from `get_studio_state`; the shop's
`add_to_basket` opens in the shop's own window, allowed for the Studio origin only, where the visitor
confirms. It gives the shop link from `pageFacts.fabricShop`. The Studio bridge keeps sharing the read
`estimate_outfit` with The Remnant Room's origin (`PARTNER_SITES = ["http://localhost:8081"]`), so the
network stays open both ways even though the shop does not call it yet.

---

## 2. How the work is cut

Principle: **remove references first, delete files last.** Packages P1-P7 run in parallel in their own
worktrees (`git worktree add $SCRATCH/wt/<pkg> -b retire/<pkg> <base>`), each edits only the files it
owns, and none deletes a file another package's tests still read. The `git rm` of the retired folders
and the two cross-package symbol deletions happen in the integrator's step I-2, after every package is
merged. So each worktree still has `designers/` on disk and stays importable.

Cross-package seams (and who closes them):
- `COLLECTIVE` in `studio/js/config.js` is imported by `app.js`, `view.js` (P1) and `site-actions.js`
  (P2). P1 and P2 each remove their own import; **the integrator deletes the export** (I-2).
- `studio/tests/agentified.test.mjs` (P2) reads page state from `app.js` (P1). Two assertions are
  green only after the merge (listed under P2).
- `scripts/tests/set-origins.test.mjs` (P3) needs the Studio files that name pipacs/kavics (P1, P2)
  to be clean. It is green only after the merge.

Ownership matrix (each path has exactly one owner; everything unlisted is frozen for this wave):

| Pkg | Title | Owns |
|---|---|---|
| P1 | Studio page and state | `studio/js/{app,view,views,copy,config}.js` (config: comments only, see P1), (critic) `studio/js/pieces-panel.js` (the per-piece "Find compatible pieces" link), `studio/js/panels.js` and `studio/js/design-spec.js` (comments only), `studio/index.html`, `studio/styles.css`, `studio/css/{create,ask}.css`, `studio/js/garments/{common,sleeve,index}.js`; tests `studio/tests/{page-rules,view-browser,pieces-panel,copy-sweep,ux-kit,design-ui,garments-upper,design-page}.test.mjs` |
| P2 | Studio assistant and network | `studio/site-actions.js`, `studio/site.js`, `studio/szugar_studio.hocon`, `studio/szugar_studio.network.json` (generated), `studio/agent-manifest.json`, `studio/bridge/bridge-actions.js`, any other file `build_network.mjs` rewrites under `studio/` (`.well-known/*`, `agent-mcp.json`, `bridge/agent-manifest.json`); tests `studio/tests/{agentified,bridge_actions}.test.mjs` |
| P3 | Hosting and retired projects | `scripts/set-origins.mjs`, `scripts/tests/set-origins.test.mjs`, `deploy/origins.json`, `deploy/active-origins.json`, `.github/workflows/deploy.yml`, new `.github/workflows/retire-partners.yml`, new `deploy/retired/**`, `package.json` |
| P4 | Shared copies and their guards | `standard/szugar-fit-standard.js`, `studio/js/standard.js`, `studio/css/base.css`, `fabric-shop/css/base.css`, `studio/js/ux.js`, `fabric-shop/js/ux.js` (header comments only, each pair byte-identical); tests `studio/tests/{base-css,standard-capsule,garments-lower,closeup3-repair2,underarm-gate}.test.mjs`, `scripts/tests/{style-rules,drape-library}.test.mjs`; (critic) `scripts/drape-library/README.md` (line 6, together with its test) |
| P5 | The Remnant Room | `fabric-shop/**` except `fabric-shop/runtime/**`, `fabric-shop/css/base.css`, `fabric-shop/js/ux.js`: in practice `fabric-shop/{index.html,README.md,remnant_room.hocon,remnant_room.network.json}`, `fabric-shop/js/catalog.js`, `fabric-shop/tests/bridge_actions.test.mjs` (comment) |
| P6 | Docs and narrative | `README.md`, `PLAN.md`, `studio/README.md`, `deploy/DEPLOY.md`, `docs/brand.md`, `docs/hero/{CHANGES,VERIFY,UX-TASKS}.md`, `docs/DEVELOPMENT_TIMELINE.md` (new entry only), `docs/hero/brand-hashes.txt`; (critic) `studio/fonts/README.md` (line 22 names `designers/_template/fonts/`) |
| P7 | Evidence and demo | `scripts/evidence/{lib,capsule-evidence,capsule-route,final-sheet,sheets}.cjs`, `scripts/evidence/images-index.mjs`, `scripts/render-pieces.cjs` (delete), `docs/hero/DEMO.md`, `docs/hero/demo/**` (regenerated); (critic) `git rm` of the stale partner evidence stills `docs/hero/screens/{pipacs,kavics}-first-{1440,390}.jpg`, `docs/hero/ux/task5-pipacs-arrival-{1440,390}.jpg`, `docs/hero/ux/pairs/pipacs-{1440,390}.jpg` |
| close | Integrator | `git rm -r designers/`, the `COLLECTIVE` export in `studio/js/config.js`, `docs/hero/IMAGES.md` (regenerated), `docs/hero/evidence/evidence.json` (regenerated: (critic) it is regenerated, not optional, see I-5), (critic) new evidence stills from I-5 (`docs/hero/screens/**`, `docs/hero/ux/task5-*`, `docs/hero/ux/pairs/**`), (critic) the "Pipacs cards" comments in `studio/js/garment-mesh.js` (~3528) and `studio/js/preview3d.js` (~809, and ~1973 "pieces from different designers") reworded to "the card pose (9°)" after round 4 has landed (nobody else owns these files in this wave), measured numbers in `studio/README.md` and `docs/hero/DEMO.md`, `scratch/servers/start.sh` (git-ignored) |

---

## 3. Packages

Every package ends with a handoff note `$SCRATCH/handoff/<pkg>.md`: files changed, tests added /
changed / deleted (file, test name, count, reason), measurements, known gaps.

### P1. Studio page and state

Files owned: see matrix.

Steps:
1. `studio/js/app.js`
   - Drop `COLLECTIVE` from the `./config.js` import (line 22). Leave `config.js`'s `COLLECTIVE` block
     in place (the integrator deletes it).
   - Delete the collective machinery: `normaliseCatalogue` (~171-219), `this.collective` (730),
     `collectiveState` (~1160-1180) and `getState().collective` (976), `pageFacts().collective` (1192;
     **keep `pageFacts.fabricShop`**), `findCollectivePiece`, `receiveCatalogue`, `collectiveLoading`,
     `collectiveFailed` (~1654-1692), the `source` branch of `addModule` (~1424-1445), the designer
     refusals in `updateModule`, `setCloth` and `draftPattern` (~1457, 1570, 2774), the designer
     branch of `madeBy`/`offerFor` (~1094, 1109-1127) so `madeBy` is always `C.PAGE.madeByYou`, and
     `fabric.fromTheCollective` (~1136, 1150).
   - Saved looks (`checkSavedPiece`, ~1915): replace the `x.source != null` branch with a migration:
     `const RETIRED_PIECES = {"pip-long-sleeves":"n-sleeves","pip-elbow-sleeves":"n-elbow","pip-bell-sleeves":"n-bell","pip-elbow-sleeves-camel":"n-elbow","pip-bell-sleeves-camel":"n-bell","kav-slim-legs":"n-trouser","kav-midi-length":"n-midi","kav-wide-legs":"n-wide","kav-knee-length":"n-knee","kav-knee-legs":"n-bermuda","kav-midi-length-camel":"n-midi","kav-wide-legs-camel":"n-wide"}`
     (taken from the `capsule` field of both `catalogue.json` files). A saved piece whose
     `source.pieceId` is in the map is restored as that capsule piece (`pieceByUid(uid)`, Studio cloth);
     any other `source` piece is dropped quietly (return `null`, no throw). In `checkSavedModule`
     (~1909) map `origin: "collective"` to `"capsule"` for a migrated piece; drop `"collective"` from
     the accepted origins list.
   - Do **not** rename `swapPartner` (38, 2586): it means the other piece of a swap.
2. `studio/js/view.js`
   - Drop `COLLECTIVE` from the import (25). Delete `partnerLink`, `backLook`, `studioBack` (28-62),
     `brandless` (85) if unused afterwards, `COLLECTIVE_FIRST` (124), `collectiveKind`/`collectiveOpen`
     (218-219), the collective binding (857-877), `bindCollectiveStart`, `loadCollective`,
     `loadDesigner` and `viaBridge` if only used there (879-950), `renderCollective` (1989-2047) and its
     call from `render()`.
   - Footer (1735-1737): `#collective-links` becomes `#cloth-links` holding only
     `outLink(SITE.fabricShopUrl, SITE.fabricShopName)`.
   - Remove the "comes from the collective" texts (2153, 2181), the fabric "Not counted: … made by
     the designer" line (2205) and the designer `madeBy` line in the look summary (2266: always
     `"<name> (studio pattern)"`).
3. `studio/index.html`
   - `#compatible` panel (558-590): delete `section#collective`; heading `#compatible-panel-h` and the
     ctx-link (300) become "Sleeves, lengths and legs"; add under the heading one line:
     `<p class="hint">The capsule's long, elbow and bell sleeves, knee and midi lengths, and knee, slim and wide legs attach from the Pieces shelf and are drafted here as patterns. Any piece can take another colour: ask the assistant, or use Cloth.</p>`.
     Keep `.studio-pieces`, `#presets` and `#add-form`.
   - Remove `#pattern-empty` (467) or reword it for an empty outfit only (view.js must match).
   - Ask sheet: `.assistant-intro` (623) names only The Remnant Room ("It can ask The Remnant Room for
     deadstock cloth for the pieces you make"); `.assistant-note` (624) "It asks The Remnant Room only
     after you allow it on a card; a bag there is confirmed in the shop's own window."; the disclosure
     (633) "Connected sites: this studio and The Remnant Room".
   - Photo privacy (219, `#refs-privacy`): "They are never sent to SZUGAR or The Remnant Room, …";
     update the same sentence wherever `copy.js` repeats it, and the pinned `PRIVACY` constant in
     `studio/tests/design-ui.test.mjs:25` (P1 owns that test).
   - Footer: scope note (649) "from bases and zip-on pieces"; privacy note (650) delete the designer
     catalogue and "Buying from the collective" sentences, keep "go to the AI provider you choose" and
     "goes to that site only after you allow it"; Fit Standard line (651) "… or made to measure. Cloth:
     `<span id="cloth-links">`" and "The shop in this demo is fictional."
4. `studio/js/views.js`: title for `compatible` (47) "Sleeves, lengths and legs · SZUGAR Studio";
   comment line 3 unchanged (hash kept).
5. `studio/js/copy.js`: delete `COLLECTIVE_TEXT` (368-378) and the designer refusals (`designerOptions`,
   `fixedOptions`, `ownCloth`, `source`, `designerOneOf`, `catalogueIdle`, `catalogueNotReady`,
   `noDesignerPiece`, `unknownDesigner`, `theirPattern`, `noStudioPattern`, `catalogueShape`);
   `PAGE_REFUSE.module` "A piece needs a kind."; `FABRIC.none` reworded for an empty outfit or deleted
   if unreachable; `KIT.halfZipWhy` (330) "zips onto its base"; reversible copy (296-297) without "a
   designer's print" and the one-faced designer piece; remove `collective` from the text-group list (257).
   Remove the designer wording from `FACTS.privacy` and `FACTS.reversible` (privacy: "A question to The
   Remnant Room goes to its assistant only after the visitor allows it on a card.").
6. `studio/js/config.js`: comments only. Reword the `FACE_COLOURS` comment ("stay for designers'
   pieces and saved looks" -> "stay for saved looks and visitor designs") and the `SIDE1_PRINTS`
   comment ("No capsule piece or Remnant Room fabric uses a print"). Do not touch the `COLLECTIVE` block.
7. `studio/js/garments/common.js:325` visitor note "…, so the capsule's other pieces still zip on.";
   comment at 241. `studio/js/garments/sleeve.js:498` "would not zip onto the capsule's sleeves yet".
   `garments/index.js:22` comment only. (Coordinate with round 4: these are one-line text edits.)
8. CSS: delete `.collective*`, `.designer`, `.designer-head`, `.collective-start`, `.collective-more`
   and the dark-mode `:is(.designer, .collective-start)` rules in `studio/styles.css` (375-383,
   619-620, 738-741, 1068, 1078; comment 261); delete `.ws-panel .collective` rules in
   `studio/css/create.css` (275-276) and drop the first-child border/margin of `.studio-pieces` (277).
   `studio/css/ask.css` 4-5 comment: "the Remnant Room stylesheet". Keep the agent-icon "partner
   networks" CSS (styles.css ~560-565).
9. Tests:
   - `page-rules.test.mjs`: delete the `PIPACS` fixture (127) and every `receiveCatalogue` / offer test
     (~96-240); add a test that a saved look holding `{source:{designer:"pipacs",pieceId:"pip-bell-sleeves"}}`
     restores as `n-bell` and one with an unknown piece id is dropped without error.
   - `view-browser.test.mjs`: remove the `[::1]:8082/8083` routes (23-24) and the collective flows
     (~166, 429-438, 542); add: `#compatible` heading reads "Sleeves, lengths and legs", no
     `#collective` in the page, footer `#cloth-links` has exactly one link (The Remnant Room).
   - `pieces-panel.test.mjs`: drop `partnerLink, studioBack, backLook` from the import (12) and their
     tests (213-233).
   - `copy-sweep.test.mjs`: remove the designer pages (50), the designer manifests (88), the
     "From the collective" strings (35) and the `fitsLine` test (130-131, imports `designers/pipacs/js/shop.js`).
   - `ux-kit.test.mjs`: id list (32-34) drop `collective-kind`, `collective-grid`, rename
     `collective-links` -> `cloth-links`; `COPIES` (10) = `["studio/js/ux.js","fabric-shop/js/ux.js"]`;
     `KIT_FILES` (51) = `["studio/styles.css","fabric-shop/styles.css"]`.
   - `design-ui.test.mjs:25` `PRIVACY` = the new sentence.
   - `garments-upper.test.mjs:135` title "…so capsule sleeves still fit"; `design-page.test.mjs:94`
     comment only.
   - (critic) `view-browser.test.mjs` exactly: delete the whole tests "the collective: focus goes to its
     heading and the result is said once" (152-171) and "trying one designer again keeps the whole
     collective in the message" (428-440). The test at 509 ("a phone screen stays calm: the collective
     shows a few pieces per designer, presets say which is in use, Edit follows its piece") also checks
     presets and Edit: cut only its collective block (~530-545) and retitle it "a phone screen stays
     calm: presets say which is in use, Edit follows its piece". Comments 3, 43, 191 reworded.
10. (critic) Other Studio files the plan missed:
   - `studio/js/pieces-panel.js:49` `LABELS.compatible` "Find compatible pieces" -> "Sleeves, lengths
     and legs" (the per-row link at 501 to `#compatible` stays). Check no test pins the old label
     (`git grep -n "Find compatible" studio/tests` at HEAD: none).
   - `studio/css/create.css:266` comment and `studio/js/panels.js:2` comment: the panel name
     "Sleeves, lengths and legs" (as `index.html:300` in step 3; `views.js:3` stays, it names hashes).
   - `studio/js/design-spec.js` comments 33 ("the presets, the collective pieces and…"), 53
     ("Collective bodices have no cut"), 559 ("legacy presets, collective pieces"): comments only;
     `cutFromOptions` stays (presets and saved looks use it).
   - `studio/js/copy.js:55` comment "(a designer's sleeveless bodice)" -> "(a visitor's sleeveless design)".
   - `studio/js/config.js` comments 66-71 (prints "used by the designers' catalogues", "for a designer
     piece") as well as 49: comments only.
   - Keep module-level `pieceId`/`origin: "capsule"` (capsule identity, used by `page-fixes`,
     `assembly`, `findModule`, `checkSavedModule:1908`): only `source.pieceId` and the `source`
     object go.
   - Saved-look migration (optional, Q2-friendly): when a migrated `pip-*-camel`/`kav-*-camel` piece
     carries valid `source.faces` colour ids from `FACE_COLOURS`, keep them as that module's cloth so
     a saved Camel bell sleeve comes back Camel; otherwise Studio cloth.

Acceptance (in the P1 worktree):
- `node --test studio/tests/{page-rules,pieces-panel,copy-sweep,ux-kit,design-ui,garments-upper,design-page,saved-looks,assembly,presets}.test.mjs` pass.
- Browser: `view-browser.test.mjs` against the worktree served on a spare port 9190-9199 (BASE rewritten in a scratch copy), passes.
- `git grep -nIiE 'collective|pipacs|kavics|designer.?s (site|bag|cloth)|partnerLink' -- studio/js/{app,view,views,copy}.js studio/index.html studio/styles.css studio/css` prints nothing except `swapPartner`.
  (critic) Extend the path list with `studio/js/{pieces-panel,panels,design-spec,config}.js` (config:
  only the `COLLECTIVE` block may still match, the integrator deletes it), and
  `git grep -n "Find compatible" -- studio` prints nothing.
- (critic) `studio/styles.css` edits stay outside the ux-kit block (lines ~625-678, "ux-kit (shared"
  … "/* ux-kit end */"): that block is a shared copy of `fabric-shop/styles.css` (574-654) and
  `ux-kit.test.mjs` compares them. The collective rules (375-383, 618-620, 738-741, 1068, 1078) are
  all outside it.
- Expected red here only: `agentified.test.mjs` (P2 owns it).

### P2. Studio assistant and network

Steps:
1. `studio/site-actions.js`: drop `COLLECTIVE` from the import (13); remove `designer` and `pieceId`
   from the `change_outfit` schema (~220-221), its description ("add {kind, options}; update …"), and
   the `designer/pieceId` add branch in `changeOutfit` (~245-248); trim "collective pieces" from the
   `get_studio_state` description (86) and "Collective pieces keep their designer's cloth." from
   `set_cloth` (280). Comments at 10 and 172 keep "partner sites" (The Remnant Room is still one).
2. `studio/site.js` `GREETING` (24): "… If you allow it, I can ask The Remnant Room for deadstock cloth
   for the pieces you make; anything added to a bag there is confirmed by you in that site's own
   window." (Must keep "If you allow it", "confirmed by you in that site's own window", the label "The
   Remnant Room", and none of order|deliver|sew|post.) Comment 208-209 trimmed.
3. `studio/szugar_studio.hocon`:
   - description (13) "…build a reversible outfit from the capsule's 12 pieces, …".
   - `sample_queries` (19): replace the Pipacs query with "Zip bell sleeves onto my crew top, then make
     them Camel." Keep the list identical to `agent-manifest.json`, keep exactly one query starting
     "Design" or "Show me three", keep "Swap my skirt for trousers, then make them wide-leg."
   - `link_labels` (45-46) and `tools` (122-123): delete the pipacs and kavics URLs; only
     `http://localhost:8081/remnant_room` stays.
   - grounding (67-68): "The shop is a fictional demo." and "such as The Remnant Room's link".
   - How to work: delete line 112 ("Ask pipacs or kavics…"); line 113 example "1.2 m Ink + 1.2 m Pearl
     crepe, 150 cm wide?" (the capsule has no print); line 114 "The Remnant Room's bag is filled in its
     own window: …". Keep "New sleeves, length or legs: remove the old piece, then attach the new".
   - Keep `{partner_rules}` (still one remote partner).
4. Rebuild: `B=/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/build_network.mjs;
   node $B studio/szugar_studio.hocon --manifest studio/agent-manifest.json && node $B studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check`.
   Check that nothing it writes under `studio/runtime/` changed (`git status -- studio/runtime` empty);
   if it did, stop and report.
5. `studio/agent-manifest.json`: description "…or to ask The Remnant Room for deadstock cloth";
   sample queries = hocon; `allowed_peers: ["http://localhost:8081"]`; `peer_policy.note` "Calls The
   Remnant Room (in allowed_peers) only after the visitor agrees on a card." `peer_policy.mode` stays
   "closed". (If the build regenerates this file, edit its source instead.)
6. `studio/bridge/bridge-actions.js`: `PARTNER_SITES = ["http://localhost:8081"]` (25-29, equal to
   `allowed_peers`, never "*"); comment 18-19 "The Remnant Room".
7. Tests:
   - `agentified.test.mjs`: `PARTNERS` (23-27) = `{ "http://localhost:8081/remnant_room": "The Remnant Room" }`;
     line 440 assert the new Remnant Room line instead of "Ask pipacs or kavics"; the grounding assert
     "The shop is a fictional demo."; line 441-ish message "The studio calls The Remnant Room.";
     `callerOrigins` (567) `["http://localhost:8081"]`; the read-as-tool loop (672) `["remnant_room"]`;
     `testPartnerTestsDoNotPinStudioColours` (749-755) lists only the two fabric-shop files and asserts
     `read >= 2`; `testStateHasPageFacts` (787-796): assert `!("collective" in state.pageFacts)`,
     `pageFacts.fabricShop` present, page has `id="cloth-links"`; state key list (806) without
     `"collective"`; delete the catalogue fixture (875-890), the collective `change_outfit` rows
     (~1041, 1085) and `testCollectivePiece` (1054-1093, registration at 1320); the greeting loop (1157)
     still loops over `PARTNERS`.
   - Budget ledger (`LEDGER` 85-100, `measured` ~703-723): **first, at the unedited base**, measure
     the JSON length of the `pipacs` and `kavics` tool definitions in the first call and add
     `BASELINE.retired_partner_tools: <that sum>`. Then add the row
     `["Pipacs and Kavics retired (two partner tools)", -<that sum>]` measured as
     `(size.get("pipacs")||0) + (size.get("kavics")||0) - BASELINE.retired_partner_tools`; set the
     separators row to `0` (`sent.tools.length - 12` becomes 0: 11 website tools + remnant_room);
     re-measure "other instruction words", "grounding…", "get_studio_state description",
     "change_outfit description…", "set_cloth…" and update their numbers and the doc comment (add a
     "Retirement (13 Dec 2026)" paragraph with call size, margin and instruction length). Keep
     `CALL_BUDGET 16000`, `BUDGET_MARGIN 300`, `INSTRUCTIONS_CAP 4950`.
   - `bridge_actions.test.mjs:58` callerOrigins `["http://localhost:8081"]`.

Acceptance:
- `build_network.mjs --check` for the Studio is up to date.
- `node --test studio/tests/bridge_actions.test.mjs` passes; `agentified.test.mjs` passes except
  `testStateHasPageFacts` (needs P1's app.js and index.html), which is checked at integration.
- Instructions ≤ 4,950 (expected well under 4,928 today); first call ≤ 15,700; record both.
- `git grep -nIiE 'pipacs|kavics|8082|8083|collective' -- studio/site-actions.js studio/site.js studio/szugar_studio.hocon studio/szugar_studio.network.json studio/agent-manifest.json studio/bridge` prints nothing.

### P3. Hosting and the retired Pages projects

Steps:
1. `scripts/set-origins.mjs`: `SITES` = `{studio, remnant_room}` (30-35); `SCAN_ROOTS` drop
   `"designers"` (40); `READMES` = `["README.md","studio/README.md","fabric-shop/README.md"]` (43);
   delete the sync step in `rebuild()` (217-218); "four" -> "two" in comments and log lines (2-23,
   57, 298, 368).
2. `deploy/origins.json`: drop `pipacs` and `kavics` from `local`, `cloudflare`, `netlify`; `_how`
   "the two sites' origins". `deploy/active-origins.json`: drop the two keys, keep `"profile": "local"`.
   (Same commit as step 1: `validateOrigins` rejects unknown and missing keys.)
3. `.github/workflows/deploy.yml`: header comments "two sites"/"two Pages projects"; remove
   `"designers/**"` from `paths` (17); preview `printf` (66-67) with only `studio` and `remnant_room`
   (two `%s`, two `"$alias"`); `pairs="studio:szugar-studio remnant_room:szugar-remnant-room"` (81);
   step names "Build the two sites"; summaries (101-113) without the pipacs/kavics lines.
4. `package.json`: remove the two designer globs from `test` and delete `test:designers`.
5. Retired projects (see §5): add `deploy/retired/site/` with `_redirects`, `_headers`, `index.html`,
   `robots.txt`, and `.github/workflows/retire-partners.yml` (`workflow_dispatch` only) that deploys
   that folder to `szugar-pipacs` and `szugar-kavics` on branch `main` with `npx -y wrangler@4 pages
   deploy deploy/retired/site --project-name <p> --branch main`. It is not triggered by push.
6. `scripts/tests/set-origins.test.mjs`: `PROD`/`LOCAL` with two sites; `EXPECTED`: `studio/js/config.js`,
   `studio/szugar_studio.hocon`, `studio/szugar_studio.network.json`, `studio/bridge/bridge-actions.js`,
   `studio/agent-manifest.json` name `remnant_room`; `fabric-shop/bridge/basket-window.js` and
   `fabric-shop/js/catalog.js` name `studio`; drop the designers entries (bag-window.js,
   collective.js, index.html). Crossed-replacer test: swap `studio` and `remnant_room`. Bad list:
   `{studio}` alone expects `/remnant_room is missing/`; an extra `pipacs` key expects `/unknown site pipacs/`
   (proves the retirement is enforced). Cloudflare-profile `deepEqual` with two keys. `copyRepo` stops
   copying `designers`. README loop (170) = `studio/README.md`, `fabric-shop/README.md`. Round trip
   stays byte-identical.

Acceptance:
- `node --test scripts/tests/set-origins.test.mjs` green **at integration** (it needs P1/P2's clean
  Studio files); in the worktree, run it once on a scratch merge of P1+P2 if they are done, else note it.
- `node scripts/set-origins.mjs cloudflare --out $SCRATCH/dist` writes exactly `studio/` and
  `remnant_room/` (at integration).
- (critic) Both checks above need **I-2 as well as P1+P2**: once `pipacs`/`kavics` leave `SITES`,
  nothing rewrites the `http://[::1]:8082/…` and `:8083` URLs still in the `COLLECTIVE` block of
  `studio/js/config.js`, and `leaks()` (`LEAK_RE` matches `[::1]`) refuses the upload copy. A scratch
  merge of P1+P2 must also drop that block to be a fair test. Same reason: no commit between I-1 and
  I-2 may be pushed (deploy.yml would fail at "Build the two sites").
- (critic) `deploy.yml` details the step list misses: header lines 1-8 (four sites, four projects,
  "the same alias on szugar-pipacs, szugar-kavics"), step names "Build the four sites…" (72),
  the summary sentence "The four previews name each other…" (105).
- (critic) `scripts/set-origins.mjs`: also line 14 ("designers' studio links, the generated designer
  pages") and line 22 (`<folder>/pipacs, <folder>/kavics`); keep `"[::1]"` in `LOOPBACK` and
  `LEAK_RE` (generic loopback). `set-origins.test.mjs` test names/messages that say "four".
- (critic) `retire-partners.yml`: `permissions: contents: read`, a `concurrency` group, the same
  secrets check as `deploy.yml`; it must not list `deploy/retired/**` in any `push` path.
- `actionlint` (if available) or a YAML parse of both workflows passes.

### P4. Shared copies and their guards

Steps:
1. Header comments, each pair byte-identical, one commit:
   - `studio/css/base.css` + `fabric-shop/css/base.css` (2-4): "studio/css/base.css is the master,
     copied to fabric-shop/css/base.css."
   - `studio/js/ux.js` + `fabric-shop/js/ux.js` (1): "(the Studio and The Remnant Room)".
   - `standard/szugar-fit-standard.js` + `studio/js/standard.js`: copies list "studio/js/standard.js";
     "any designer's band-C sleeve" may stay (open standard).
2. Tests:
   - `base-css.test.mjs`: `SITES = ["studio","fabric-shop"]`, delete `GENERATED` (14), the "synced
     designer copies" clause (18-21 message) and the `designers/sync.mjs copies css/` test (111-115);
     "three base.css copies" -> "two".
   - `standard-capsule.test.mjs:14` `COPIES = ['standard/szugar-fit-standard.js','studio/js/standard.js']`.
   - `garments-lower.test.mjs:195` copies `['../js/standard.js', '../../standard/szugar-fit-standard.js']`;
     comment 174 "the rule standard.js bandFor applies".
   - `scripts/tests/style-rules.test.mjs`: `SITES` (20) `['studio','fabric-shop']`, `PAGES` (44) the two
     index.html, `must` list (47) without designer CSS, the standard test (102) "the two standard.js
     copies are identical" with two paths; header comment (2).
   - `scripts/tests/drape-library.test.mjs:61` `['studio','fabric-shop']` (a missing `designers/`
     would make `walk` throw after the deletion).
   - `closeup3-repair2.test.mjs` (1, 117) and `underarm-gate.test.mjs` (5): keep the geometry checks;
     rename the labels "the Pipacs long-sleeve card" -> "the card pose (9°) long sleeve". Do not change
     any number.
   - (critic) `closeup3-repair2.test.mjs` lines 1 and 64 also cite `render-pieces.cjs`, which P7
     deletes: describe the framing in place ("photo pose, yaw 0, crop 156-76 cm") instead of naming the
     script. (The verify scripts under `scratch/hero/judge/closeup3-verify/*/scripts/r3.cjs` only
     mention it in a comment; nothing requires it.)
   - (critic) `style-rules.test.mjs` test titles at 100-102 ("the five base.css copies", "the five
     ux.js copies", "the four standard.js copies") -> "two"; header lines 1-2 and 8 ("four sites",
     "five css/base.css, five js/ux.js and four standard.js"). The `fonts` test loops over `SITES` too,
     so with two sites it checks `studio/fonts` and `fabric-shop/fonts` only (fine).
   - (critic) `base-css.test.mjs` header comment (3, 12) and the test title at 18.
   - (critic) `scripts/drape-library/README.md:6` "Nothing under `studio/` or `fabric-shop/`…" (keep
     the phrases `drape-library.test.mjs:81-85` asserts: "offline only", "Never loaded by a site").

Acceptance: `md5sum` of each pair gives one hash (§7); `node --test` on the seven test files passes.

### P5. The Remnant Room

Steps:
1. `fabric-shop/js/catalog.js`: header comment (2) "SZUGAR's deadstock fabric supplier"; `SHOP.tagline`
   (455) "Rescued deadstock fabric for SZUGAR Studio's patterns, cut to order"; `SHOP.collective.note`
   (469) "The Remnant Room cuts the cloth for SZUGAR's 12-piece capsule. Draft the pieces in SZUGAR
   Studio, sleeves, lengths and legs included; its assistant can check our stock and, with your OK, add
   a cut to your bag here." Keep the key `collective` and its `url` (used by `js/shop.js:1237` and
   set-origins).
2. `fabric-shop/index.html`: meta description (7) and footer (199) "SZUGAR" for "the SZUGAR collective".
3. `fabric-shop/remnant_room.hocon` (1, 85, 99): "SZUGAR's deadstock fabric supplier" / "SZUGAR
   Studio's supplier". Keep `tools []`, no `link_labels`, no `partner_rules`. Rebuild
   `node $B fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json` then `--check`;
   `git status -- fabric-shop/runtime` must be empty.
4. `fabric-shop/README.md:3` reworded; partner/basket notes stay. `fabric-shop/tests/bridge_actions.test.mjs:247`
   comment "Like a bag window, …" (optional).

Acceptance: `node --test "fabric-shop/tests/*.test.mjs"` passes; `--check` up to date; remnant_room
instructions < 5,000 and not longer than before; `git grep -niE 'collective|pipacs|kavics' -- fabric-shop ':!fabric-shop/runtime'`
prints only `SHOP.collective` key uses and the `base.css` header (P4).

### P6. Docs and narrative

Steps:
1. `README.md` (root): site table (27-28) two rows; intro without "independent designers"/"collective
   of designer sites" (use §8 wording); delete the 8082/8083 serve lines (47-48), the `[::1]`/IPv6
   paragraph (~55-61), the pipacs/kavics `build_network --check` lines (70-71); `deploy/dist` folders
   "studio and remnant_room" (86); `npm test` comment. Keep the set-origins markers and a
   `--port 808x` line.
2. `studio/README.md`: intro (3-7) per §8; delete "### The collective panel" (109-120), the designer
   serve lines and IPv6 note (78-85), the two partner table rows (247-250), the two `check_partner`
   lines inside the set-origins block (292-293), the `addModule` source signature (131), the config
   and hosting notes on `COLLECTIVE` and the designers' bag-window (316, 344-365); describe the
   renamed "Sleeves, lengths and legs" panel (45-46); privacy line (107). Leave the Request budget
   figures marked `<!-- numbers: integrator -->` for I-5.
3. `deploy/DEPLOY.md`: two sites, two projects; drop the pipacs/kavics preview JSON keys, `wrangler
   pages project create`/deploy lines and `check_partner` lines; replace Check 1 ("Show pieces from the
   collective…") with: "Ask (with a key): 'How much Ink and Pearl crepe do I need, and could The Remnant
   Room supply it?' -> consent card -> answer with the shop link -> 'add it to my bag' opens the shop's
   window". Add a short "Retired projects" section pointing to `retire-partners.yml` (§5).
4. `PLAN.md`: record the decision ("13 Dec 2026: Pipacs and Kavics retired; the Studio offers the
   sleeves, lengths and legs itself; The Remnant Room stays as the one partner"); rewrite "The idea in
   one line" and the Sites table (two rows); mark item 7's pipacs/kavics URLs as retired (redirect);
   item 11's "style houses" bullet superseded; close the two "Collective and 3D" issues (catalogue CORS,
   partner piece drawn from options) and the "Designer band filter" and "Offline designer favicon
   probe" issues as moot; item 12 live test "studio -> supplier".
5. `docs/brand.md`: remove or mark historical the partner-shop sections (16 hits; keep the Remnant
   Room ones). `docs/hero/VERIFY.md:42` "The Remnant Room is a fictional demo shop". `docs/hero/UX-TASKS.md`
   task 5 (21) replaced by a Remnant Room task; screenshot list (32) without pipacs.
   `docs/hero/CHANGES.md`: append "Retirement of Pipacs and Kavics (13 Dec 2026)" with the deleted-test
   list from the handoff notes (integrator fills counts). `docs/DEVELOPMENT_TIMELINE.md`: one new dated
   entry; older entries stay as history.
6. `docs/hero/brand-hashes.txt`: delete the two `designers/_template/brand/…` lines (otherwise the
   wave close `sha256sum -c` fails after the deletion).
7. (critic) Lines the steps above do not name (all at 763370b; re-grep):
   - `README.md`: 3 ("A collective of open agentic websites"), 31-35 (the assistant "asks the
     designers for pieces", "a designer's bag", "The designers and the shop are fictional"), 52-61
     (the whole three-host / IPv6 paragraph incl. 127.0.0.1:8082/8083 fallbacks), 66-67 (`npm test`
     comment and `test:designers`), 85-88 ("the four sites", `pipacs`, `kavics` dist folders, "syncs
     the designers … all four networks"), 113 (`designers/` in the drape-library sentence), 152
     (`node scripts/render-pieces.cjs` line: delete, P7 deletes the script), 157 ("all four sites").
   - `studio/README.md`: 55 (the assistant "can ask the collective's designers"), 67 ("Collective
     pieces are made by their designer, so they are left out of the patterns…"), 299-301 (the IPv6
     note under the check_partner block), 144 (`get_studio_state` row, if it lists collective
     pieces), 344 ("as the designers' `_headers` do"), 362-365 (`COLLECTIVE` urls and the designers'
     `bag-window.js` in the hosting checklist).
   - `deploy/DEPLOY.md`: 1, 3 (title "the four SZUGAR sites", "Four sites, four web addresses"), 8-9
     (table rows), 22, 37, 71, 76 ("the other three previews … the designers'"), 99, 112 (`designers/`
     in the paths list), 118-133 (the preview check that greps `/tmp/dist/pipacs/bridge/bag-window.js`
     and curls `$A.szugar-pipacs.pages.dev`, and "partner projects"), 150-167 (Git-connect setup "four
     times", build output dirs `deploy/dist/pipacs|kavics`), 203, 209-210, 230 (Netlify "Make four
     sites"), 246, 258-259.
   - `studio/fonts/README.md:22`: "the same three DM Sans files sit in `fabric-shop/fonts/`".
   - `fabric-shop/README.md` is P5's (line 3); P6 does not touch it.

Acceptance: `git grep -nIiE 'pipacs|kavics|8082|8083' -- README.md studio/README.md deploy/DEPLOY.md docs/brand.md docs/hero/VERIFY.md docs/hero/UX-TASKS.md`
prints only lines that say "retired"; markdown links resolve.

### P7. Evidence and demo

Steps:
1. `scripts/evidence/lib.cjs`: drop the pipacs/kavics routes (7-8, 25-26).
   `capsule-evidence.cjs`: screens (3, 90) without pipacs/kavics; replace Task 5 (419-446, "See at
   Pipacs") with a Remnant Room task: open Make this look -> "Find cloth at The Remnant Room" -> the
   shop's capsule crepe card -> back to the Studio with the look intact. `final-sheet.cjs` (157,
   184-185) and `sheets.cjs` (77): drop the two partner frames; the Remnant Room frame says "Supplies
   the capsule's crepe". `images-index.mjs`: delete the `designers/` rules (29-34).
2. Delete `scripts/render-pieces.cjs` (it renders only partner piece cards).
3. Cross-site beat (cheapest, no new product code): in `capsule-route.cjs --mode scripted`, add a
   third assistant turn "How much Ink and Pearl crepe do I need, and could The Remnant Room supply it?"
   scripted as `website_get_studio_state` -> `remnant_room` (accept the consent card in the test) ->
   reply naming the metres and the shop link. Use the Playwright route to `fabric-shop/` the script
   already has; if the partner call cannot be scripted without runtime changes, stop and record it as a
   gap (do not touch `runtime/`).
4. `docs/hero/DEMO.md`: remove `szugar-pipacs`/`szugar-kavics` (9) and the Pipacs/Kavics extra (41);
   add the Remnant Room beat; screens list (127) without pipacs/kavics; tool count and prompt size
   marked for the integrator (expected 12 tools).
5. (critic) Missed in steps 1-4:
   - `sheets.cjs:77` drop the `['pipacs', 'before/pipacs-first', 'screens/pipacs-first']` pair (the
     plan's "sheets.cjs (77)" is the pair list, not a frame) and reword the header 7-9 ("one shop").
   - `final-sheet.cjs` header line 2 ("the best moments of the four sites") and the HTML heading at 205
     ("the four sites"); the `plan()` rows `10-pipacs`/`11-kavics` (184-185) and the capture loop at
     157 drop together, and the Remnant Room row widens to fill the 12-column grid.
   - `lib.cjs` comments 3 and 70 ("The four sites").
   - `capsule-evidence.cjs` header line 3 and Task 5's file name `task5-pipacs-arrival-*` (446): the
     new task writes `task5-shop-arrival-*`.
   - `DEMO.md` 144 and 160 ("any of the four sites", "serve the four sites").
   - `git rm` the stale stills listed in the matrix (8 files); `evidence.json` and IMAGES.md are then
     regenerated by the integrator (I-5, then images-index).
   - `docs/hero/screens/*` and `docs/hero/ux/**` other files stay; `docs/hero/before/**` and
     `docs/timeline/**` are dated history and stay.

Acceptance: `node scripts/evidence/capsule-route.cjs --mode nokey --sizes 390` and `--mode scripted
--sizes 1440` run without errors against the worktree (served on 9190-9199), the scripted run shows the
consent card and the Remnant Room answer; no screenshot or doc references a retired site.

---

## 4. Deletions (integrator, step I-2, after all merges)

```sh
git rm -r -q designers/          # pipacs/, kavics/, _template/, sync.mjs, README.md (223 files, 76 under runtime/)
# scripts/render-pieces.cjs is deleted by P7
```
Then in `studio/js/config.js` delete the `COLLECTIVE` export and its comment block (15-35). Then:
`git grep -nIE 'COLLECTIVE\b|designers/|\[::1\]:808[23]' -- studio fabric-shop standard scripts package.json .github deploy ':!**/runtime/**'`
must print nothing (docs history excepted).
(critic) Also at I-2: reword the "Pipacs cards" comments in `studio/js/garment-mesh.js` (~3528) and
`studio/js/preview3d.js` (~809) and the "pieces from different designers" comment (~1973) to "the card
pose (9°)" / "pieces with their own cloth". Comments only, after round 4 has landed; without this the
I-3 grep below prints them.
(critic) Do not run a repo-wide `8082|8083` grep as a gate: `studio/samples/sample-body.obj` has 6
numeric matches (vertex data). Gate on `\[::1\]:808[23]` and `:808[23]/` instead.

Deleted tests (to list in `docs/hero/CHANGES.md` with counts from the handoff notes): all of
`designers/{_template,pipacs,kavics}/tests/*`; the collective tests in `agentified`, `page-rules`,
`view-browser`, `pieces-panel` (`partnerLink`), `copy-sweep` (`fitsLine`), `base-css` (sync copies
css/); `testCollectivePiece`.

Not deleted: `studio/tests/closeup3-repair2.test.mjs` and `underarm-gate.test.mjs` (geometry
regressions; the 9° pose is also the editorial pose); `swapPartner`; the `estimate_outfit` bridge
share; `docs/timeline/*.png` and old evidence images (dated history).

---

## 5. The live Pages projects szugar-pipacs and szugar-kavics

Today they keep serving the old shops (whose pages link to the Studio and offer "Add to bag").
After the retirement no push deploys them (P3 removes them from `deploy.yml`).

Plan:
1. P3 adds `deploy/retired/site/`:
   - `_redirects`: `/*  https://szugar-studio.pages.dev/#compatible  301`
     (one rule; every path, including `/bridge/*`, `/.well-known/*` and `catalogue.json`, goes to the
     Studio's "Sleeves, lengths and legs" panel).
   - `_headers`: `/*` -> `X-Robots-Tag: noindex`, `Cache-Control: no-store`.
   - `index.html` (fallback if a redirect is not applied): "SZUGAR × Pipacs/Kavics has closed. Its
     sleeves, lengths and legs are now part of SZUGAR Studio." with a link; `robots.txt` `Disallow: /`.
2. P3 adds `.github/workflows/retire-partners.yml` (`workflow_dispatch`, uses the two existing
   Cloudflare secrets) that deploys that folder to `szugar-pipacs` and `szugar-kavics` on `main`.
3. After the integration commit is on `main` and the two-site deploy is green, the founder (or the
   orchestrator with her OK) runs the workflow once. Check: `curl -sI https://szugar-pipacs.pages.dev/bridge/action-bridge.html`
   gives `301` to the Studio; same for kavics.
   (critic) Use **302** rather than 301 until Q1 is answered: browsers cache a 301 without expiry, so
   a later change of mind about the names would not reach returning visitors. Switch to 301 when the
   projects are kept as redirects for good.
   (critic) On Pages, `_redirects` runs before `_headers`, and headers are not attached to redirect
   responses: the `X-Robots-Tag: noindex` only reaches the fallback `index.html`. Put
   `<meta name="robots" content="noindex">` in that page too.
   (critic) Check that the `Location` header keeps `#compatible`; if Pages drops or rejects the
   fragment, redirect to `https://szugar-studio.pages.dev/` (the Studio home) instead.
   (critic) The checker must also cover the agent paths old Studio tabs may still request:
   `curl -sI https://szugar-pipacs.pages.dev/pipacs.network.json` and `/.well-known/nsdeploy.json`
   give the redirect (an old page then shows the partner as unavailable; no runtime change).
(critic) 3a. Before landing, check in the Cloudflare dashboard whether `szugar-pipacs` and
   `szugar-kavics` are **Git-connected** (DEPLOY.md describes a Connect-to-Git setup with build output
   `deploy/dist/pipacs|kavics`) or Direct Upload (what `deploy.yml` uses). If Git-connected, every
   push to `main` after the retirement makes Cloudflare build them and fail (no `deploy/dist/pipacs`),
   and a Git-connected project may refuse `wrangler pages deploy`: then pause automatic deployments
   for those two projects (Settings > Builds) before the integration push, and deploy the redirect
   from the dashboard or via the API. Dashboard changes need the founder's OK.
4. Old branch previews (`<alias>.szugar-pipacs.pages.dev`) stay as they are; harmless.
5. Deleting the two Pages projects (`wrangler pages project delete`) is a separate, irreversible step:
   only on the founder's word (open question Q1), recommended after judging.

---

## 6. Tests summary

Delete: `designers/*/tests/**` (with the folder); collective tests in `agentified` (catalogue fixture,
collective `change_outfit` rows, `testCollectivePiece`), `page-rules` (PIPACS fixture, catalogue/offer
tests), `view-browser` (designer routes, collective flows), `pieces-panel` (`partnerLink`, `studioBack`,
`backLook`), `copy-sweep` (`fitsLine`), `base-css` (sync copies css/).

Update: partner lists to `remnant_room` only (`agentified` PARTNERS, callerOrigins, loop, colour-pin
floor `>= 2`), `bridge_actions` callerOrigins; copy lists to two copies (`base-css`, `standard-capsule`,
`garments-lower`, `ux-kit`, `style-rules`, `drape-library`); `set-origins` to two sites; budget ledger
(new retired-partner-tools row, separators 0, re-measured rows); labels in `closeup3-repair2` and
`underarm-gate`; `package.json` test globs.

New: saved-look migration (pipacs/kavics piece -> capsule uid; unknown -> dropped) in `page-rules`;
`#compatible` heading, no `#collective`, one footer cloth link in `view-browser`; `pageFacts` has no
`collective` but has `fabricShop` in `agentified`; `set-origins` rejects a `pipacs` key; the Remnant
Room scripted turn in `capsule-route.cjs` (evidence, not in `npm test`).

Expected suite after: today's total minus the deleted designer suites and listed collective tests
plus the new ones; `fail 0`, `skipped 1` (FASHIONPEDIA_JSON) as before.

---

## 7. Wave close (integrator)

I-1. Merge P1-P7 (squash or `git apply --3way` of each package diff against the base), in the order
P4, P5, P3, P1, P2, P6, P7.
I-2. Deletions (§4) and the `COLLECTIVE` export. (critic) I-1 and I-2 land in the same commit (I-7);
nothing is pushed in between (see P3 acceptance: `leaks()` and `deploy.yml`).
I-3. Rebuild and check:
```sh
cd /home/user/hackathon-ideas
B=/home/user/cognizant-ai-labs/agentic-web/skills/agentify-website/scripts/build_network.mjs
node scripts/set-origins.mjs local            # profile stays local; no sync step any more
node $B studio/szugar_studio.hocon --manifest studio/agent-manifest.json --check
node $B fabric-shop/remnant_room.hocon --manifest fabric-shop/agent-manifest.json --check
# hocon count: exactly 2
git ls-files '*.hocon' | grep -v runtime/ | wc -l                                              # 2
md5sum standard/szugar-fit-standard.js studio/js/standard.js | awk '{print $1}' | sort -u | wc -l   # 1
md5sum studio/js/ux.js fabric-shop/js/ux.js | awk '{print $1}' | sort -u | wc -l                   # 1
md5sum studio/css/base.css fabric-shop/css/base.css | awk '{print $1}' | sort -u | wc -l           # 1
grep -q '"profile": "local"' deploy/active-origins.json && echo local-ok
git status --porcelain -uall | cut -c4- | grep -E '^(studio|fabric-shop)/runtime/' ; echo "runtime-untouched if nothing above"
git diff --name-only --diff-filter=D <base> | grep '/runtime/' | grep -v '^designers/'          # nothing
sha256sum -c docs/hero/brand-hashes.txt
node scripts/build-skills.mjs --check
node scripts/evidence/images-index.mjs && node scripts/evidence/images-index.mjs --check        # regenerates docs/hero/IMAGES.md
git grep -nIiE 'pipacs|kavics|\[::1\]:808[23]|designers/' -- studio fabric-shop standard scripts deploy .github package.json README.md ':!**/runtime/**'   # only "retired" wording and deploy/retired
npm test 2>&1 | tail -12                                                                       # fail 0, skipped 1
```
I-4. Budgets: Studio instructions ≤ 4,940, first call ≤ 15,700 (record from the agentified
diagnostic); Remnant Room instructions < 5,000. Capsule: `node --test studio/tests/capsule.test.mjs`
reports 12 pieces and 47 garments.
I-5. Fill the measured numbers in `studio/README.md` (Request budget) and `docs/hero/DEMO.md` (tools,
prompt size); re-run `capsule-route.cjs --mode scripted` and `--mode nokey` into `docs/hero/demo/`.
(critic) Also regenerate the evidence the stale stills came from, on the merged tree:
`node scripts/evidence/capsule-evidence.cjs --only screens,task5` (rewrites `items.screens` and
`items.task5` in `docs/hero/evidence/evidence.json`, which merges by item) and
`node scripts/evidence/sheets.cjs --only pairs,strips`. Then `git grep -n "pipacs\|kavics" -- docs/hero/evidence/evidence.json`
prints nothing.
(critic) Then re-run `node scripts/evidence/images-index.mjs && node scripts/evidence/images-index.mjs --check`:
I-3 indexed the images before I-5 wrote new ones, so `docs/hero/IMAGES.md` is stale until this runs.
I-6. Servers (after the other workflow has finished with them): stop the `serve_site.mjs
designers/pipacs` (8082) and `designers/kavics` (8083) processes and the 8119 proxy, by PID from
`ss -ltnp`; edit the git-ignored `scratch/servers/start.sh` to start and probe only 8080 and 8081
(keep the 8090 luxe line). Then smoke at 1440 and 390: Home -> Try the sample -> attach long sleeves ->
attach midi -> reverse -> Pieces apart -> open "Sleeves, lengths and legs" -> Make this look -> "Find
cloth at The Remnant Room" -> shop window; no console errors, no sideways scroll.
I-7. Commit `Retire Pipacs and Kavics: two sites (Studio + The Remnant Room)` with the attribution lines,
push `feature/hero-puzzleware`; check the two branch previews; fast-forward `main` only after the
smoke passes; then §5 step 3.

---

## 8. Docs and narrative

New one-line idea (README, PLAN.md, Devpost): "SZUGAR Studio measures you, finds your fit band or
drafts made-to-measure patterns, and builds an outfit from a 12-piece reversible capsule whose sleeves,
lengths and legs zip on; its assistant works with a second agentic site, The Remnant Room, which
supplies deadstock crepe cut to the Studio's patterns, through consent-gated calls and the shop's own
basket window."

The open-standard point stays: the SZUGAR Fit Standard is public, so any maker can cut to it; the demo
now shows one maker (the Studio) and one supplier. Avoid "collective" and "independent designers" in
current copy; history docs keep their wording.

Agent copy keeps "partner" where it means The Remnant Room (consent card, `{partner_rules}`, basket
window, the partner-network icons).

---

## 9. Risks

1. **Atomic hosting change.** `validateOrigins` rejects unknown and missing keys: `set-origins.mjs`,
   both origin files, `set-origins.test.mjs` and `deploy.yml` must land in the same commit (P3 owns all
   five), or the next push fails at "unknown site pipacs" or deploys a missing `deploy/dist/pipacs`.
2. **Deleting before un-referencing** crashes tests (`copy-sweep` imports `designers/pipacs/js/shop.js`,
   `page-rules` reads its `catalogue.json`, `base-css` reads `designers/sync.mjs`, `drape-library` walks
   `designers/`) and `set-origins` (runs `designers/sync.mjs`). Hence deletion only at I-2.
3. **Schema.** Emptying `COLLECTIVE` without removing the `designer` field would give `enum: []`,
   invalid JSON Schema for the model tool. P2 removes the field; the integrator removes the export.
4. **Budget ledger** fails on the exact-sum assertion until the retired-partner-tools row exists; the
   baseline for that row must be measured before editing.
5. **Generated files.** Hand edits to `*.network.json` break `--check` and the set-origins round trip;
   the build must not change `runtime/` (checked after each build).
6. **Saved looks** in visitors' browsers holding partner pieces: migrated to capsule pieces, others
   dropped quietly.
7. **Concurrent round 4** edits the main tree (likely `garment-mesh.js`, `preview3d.js`, garments).
   Base all packages on the post-round-4 head; P1's garments edits are one-line strings; the
   `preview3d.js`/`garment-mesh.js` "Pipacs cards" comments are left alone.
8. **Live sites** keep serving the old shops until §5 runs; the redirect needs the Cloudflare secrets
   (already set for `deploy.yml`).
9. (critic) **Unowned files.** The first draft left `studio/js/pieces-panel.js` (a visible "Find
   compatible pieces" label on every selected piece), `panels.js`, `design-spec.js`, `garment-mesh.js`,
   `preview3d.js`, `studio/fonts/README.md`, `scripts/drape-library/README.md`, the stale evidence
   stills and `evidence.json` without an owner; the matrix now assigns each one.
10. (critic) **Ordering of generated docs.** `IMAGES.md` must be indexed after the last image is
   written (I-5), not only in I-3.

---

## 10. Questions for the founder

Defaults are what the plan does if she does not answer; none blocks the work.

- **Q1. The old addresses.** Redirect `szugar-pipacs.pages.dev` and `szugar-kavics.pages.dev` to the
  Studio (default), and delete the two Pages projects after judging, or delete them now? Deleting is
  irreversible and frees the names.
- **Q2. Partner colourways.** Pipacs had Camel/Ink elbow and bell sleeves and Kavics Camel/Pearl wide
  legs and midi. Default: not added as named Studio options (any piece can be recoloured with Cloth or
  the assistant). Does she want them shown as named colourways in the new panel?
- **Q3. Wording.** The pitch changes from "a collective of independent designer sites" to "the Studio
  plus one supplier" (§8). Approve the one-line idea, and the panel name "Sleeves, lengths and legs".

## 11. Founder answer to Q2: every colour and fabric on request (13 Dec 2026)

Her words: "all colours and fabrics should be available for request, but we don't need to build it so much in detail, but whatever is possible and reasonable."

So, replacing the Q2 default (scope: simple and reasonable, no per-fabric simulation):
- Any capsule piece can be made in any fabric and colour The Remnant Room stocks (`fabric-shop/js/catalog.js` `FABRICS`: wool crepe Ink/Pearl/Camel, Oxblood crepe, cotton poplin, viscose challis, cotton drill, denims, velvet, silk crepe de chine, ripstop, ... with their colourways), on both faces, per piece.
- Studio keeps the four capsule colours as the quick swatches (CLOTH_COLOURS) and adds one compact "Other fabrics" choice in the per-piece Cloth control (a grouped select or small list: fabric, then colour; out-of-stock colours shown as "on request" rather than hidden). No new page section.
- The assistant accepts it in words: "make the bell sleeves in rust viscose", "Camel wide legs", "the skirt in indigo denim" via the existing set_cloth / App.page.setCloth(index, faces) path, extended to take a fabric id + colour id. Unknown combinations get an honest "not stocked, can be requested" reply, never a fake order.
- 3D look: the piece takes the colourway's hex; fabric changes only a few material presets (roughness/sheen: matte crepe default; a soft sheen for silk/viscose/satin-like; velvet a little darker with a sheen rim; denim/drill matte with the existing micro-normal). No new textures, no drape change, no new renders of stills or grid.
- Metres and price come from The Remnant Room's catalogue (as CAPSULE_CUTS does for crepe now), so the cross-site order through the consent card carries the chosen fabric and colour. The fabric list reaches the Studio the same way the crepe prices do now (a small generated copy checked by a test, or a read from the shop's agent; pick the simpler one that keeps the two sites decoupled).
- Saved looks store fabric+colour ids; old saved looks with only a colour keep working.
- Tests: one for the assistant path (fabric + colour accepted, unknown combination refused politely), one for the Cloth control listing every stocked fabric, one for saved-look round trip.
- Ownership: Studio page parts in P1, assistant/tool schema in P2, the shared fabric list in P5 (shop side) with P1 reading it; integrator checks the order flow end to end.
