# UX build plan: the SZUGAR sites, redesigned for the person using them

Plan for `scratch/hero/BRIEF-UX.md` (the source of truth), built on branch `feature/hero-puzzleware`
(at `31b6157` when this was written) together with the hero work in `scratch/hero/BRIEF.md`.
Inputs: `critique-studio.md`, `critique-partners.md`, `idea-and-styles.md` (all in this folder)
and the BEFORE screenshots in `before/`. Method: Impeccable, in its order: **critique (done) ->
distill -> typeset -> clarify -> adapt**, then verify. A hero plan (`scratch/hero/PLAN.md`) did not
exist when this was written, so section 4 defines the slots and the contract the hero work plugs
into. If it appears later, the hero plan wins on garment, assembly and agent internals; this plan
wins on where things sit, what they are called and what is shown when.

This is a redesign, not a refinement (Impeccable: "redesign replaces"). The Chrome-line interface
(monospace body, tracked caps, grid ground, step badges, holo rules) is evidence of what to remove,
not a look to polish. The product truth stays: the 3D figure, the design agent, Puzzleware
modules and joins, fit bands, patterns, fabric, the collective, the demo honesty and the
accessibility work. The SZUGAR wordmark SVG is not touched.

Personal details from the founder's documents are deliberately left out of this plan.

---

## 1. Decisions (read these first)

1. **Studio stays one document with switched views.** `studio/index.html` keeps a single page so
   the outfit, uploads, agent actions and kept work (sessionStorage, `js/keep.js`) survive every
   move. A small hash router (`studio/js/views.js`) shows one view at a time: **Home**, **Create**,
   **How it works**. The collection stays its own pages (`studio/collection/`). Every view switch
   is a history entry, so Back returns to the previous view with the look intact.
2. **Routes.** `#` or `#home` = Home. `#create` = the workspace. `#how` = How it works. Inside
   Create, three context panels have their own hash so Back closes them: `#fit` (Fit to me),
   `#make` (Make this look), `#compatible` (Find compatible pieces). `#preview` stays as an alias
   that redirects (replaceState) to `#create`, because the collection pages, saved links and
   agents use `?look=<id>#preview`. `?look=<id>` keeps its current meaning (a ready-made look goes
   on the figure, then the parameter is removed). New: `?sample=1` loads the sample brief, then is
   removed the same way. The old section ids `#measure`, `#outfit`, `#pattern`, `#fabric`,
   `#assistant` redirect to `#fit`, `#create`, `#make`, `#make`, and opening Ask.
3. **Navigation is the same on all four sites.** Header: identity on the left (the wordmark +
   "Studio", or the partner's monogram + name), up to three section links, and one **Ask** button
   on the right. Studio: `Create · How it works · Collection · Ask`. Designers: `Pieces · Bag ·
   Ask`. The Remnant Room: `Fabrics · Bag · Ask`. On phones the Studio links fold into a "Menu"
   button; Ask stays visible. Studio loses its bottom action bar and the Steps sheet. The partner
   shops keep a bottom bar only for the bag ("2 items · £330 · Check out"), never for navigation.
4. **One assistant entry, "Ask", on every site.** It opens the assistant as a side panel on desktop
   and a bottom sheet on phones, with the garment still visible. Provider setup appears only when
   someone sends a message without a provider ("Connect an AI provider to send this. The sample
   works without one."). The words Assistant, Steps and Design are retired as entry labels.
5. **Bag everywhere.** The Remnant Room's visible "Basket" becomes "Bag" (ids, function names and
   agent tool ids stay as they are, so the agent network does not break).
6. **One interface family: DM Sans**, self-hosted (400, 500, 600, latin, normal), shared by the four
   sites through one byte-identical `css/base.css` per site. No editorial heading face in this
   release. Unbounded, Space Grotesk and Source Code Pro leave the interface (pattern sheets keep
   Helvetica/Arial: that is print, not page).
7. **Palette.** Warm ivory ground `#F6F2EA`, near-black ink `#17161A`, restrained silver `#A7ABB0`
   (decor only, never text), the token table in `idea-and-styles.md` Part 2.2 section 5 adopted
   as is. Studio has no colour accent. One accent per partner: Pipacs poppy `#B3122B`, Kavics iris
   `#4A4270`, The Remnant Room slate `#2C3A45`. The 3D stage and stills sit on a mid warm grey
   field so silver has tonal separation.
8. **The creator is one workspace.** First view: figure, look status, "Describe your look",
   "Try a sample brief", "Add photos", "Create look". Everything else opens in context. The
   assistant's chat never holds the brief field again.
9. **"Pieces in this look" is the centre of Create.** It lives beside the figure on desktop and
   directly under it on phones. Selecting a piece shows only its actions. The same verbs are used
   by the buttons and by the agent: **Attach, Swap, Reverse, Remove, Undo, Save look**.
10. **Partner shops show garments.** Each designer piece gets an image; the card leads with it.
    Arrival from Studio carries the band, the piece kind and a safe "Back to my look" URL.

---

## 2. Target experience, screen by screen

Sizes are the brief's check sizes: phone 390x844, desktop 1440x900. "First view" means visible
without scrolling.

### 2.1 Studio Home (`#home`, intention A, entry to B and C)

| | Phone 390x844 | Desktop 1440x900 |
|---|---|---|
| Header | 52 px: wordmark (28 px tall) + "Studio", then Ask and Menu on the right | 64 px: wordmark (40 px) + "Studio", links `Create · How it works · Collection`, Ask |
| Garment | Full-length hero look, 56svh, framed so shoulder line, gathered hip and hem show together | Left column, full height under the header, 4:5 |
| Words | H1 "Design a look. Change how it's worn." (2 lines max), one sentence: "Create it on the figure, then zip pieces on, off or inside out." | Right column, H1 at display size, same sentence |
| Actions | "Create a look" (primary, full width, 48 px), then "Try a sample brief" (text link) | Both side by side: primary pill + secondary outline pill |
| Below the first view | "How it works": three frames of the same outfit, captions "The mini" · "Zip on the wrap" · "Same wrap, second face", one link "Try it on the figure". Then one featured collection look with "View collection". Footer. | Same, 3-up and 2-column |

Budget check at 390: header 52 + image 473 + H1 2x31 + gap 16 + sentence 48 + button 48 + gap 12 +
link 44 = 755 px < 844. Nothing else on Home: no eyebrow, no promise chips, no fit-band strip, no
150-word privacy text, no chapters, no "four moves".

### 2.2 Create (`#create`, the workspace, intentions A and B)

**Desktop (1440).** Two columns. Left: the figure stage, sticky, `height: calc(100svh - 64px)`, on
the warm grey field, with one toolbar at its bottom edge: `Front · Side · Back · View ▾ · Pause
motion`. View holds Still/Sway/Walk, Turn slowly, Outline view, Finish (Matte preview / Finished)
and Statement side / Plain side for the whole look. Right: a 440 px column that scrolls on its own:

1. Look name ("Orbit", sentence case) and one status line: "Sample look · sample figure, UK 10",
   "Your design · sample figure, UK 10" or "Your design · fitted to your measurements".
2. **Brief block**: textarea "Describe your look" (placeholder: "For example: a silver one-shoulder
   mini with a wrap that gathers at the right hip"), chip "Try a sample brief", "Add photos" with
   the line "Up to 3 photos. They stay in this tab and go only to your AI provider when you
   create." and a "Privacy" link, thumbnails after upload (each with "Remove"), and the primary
   button "Create look". Once there is an outfit the button reads "Edit this look" and the
   placeholder becomes "Describe a change, for example: make the wrap longer". After a result, a
   secondary "Show 3 options".
3. **Pieces in this look** (only once there is an outfit; spec in 2.3).
4. Context row of three text buttons: **Fit to me** · **Make this look** · **Find compatible
   pieces**. Each opens its panel over the right column (the figure stays in view).
5. "How it was designed" (closed): the look note, the borrowed-from-photo lines, Fashionpedia
   terms, the pattern line, "See lookbook".

**Phone (390).** One column in this order: header 52; stage 50svh with a compact toolbar (`View ▾`,
`Pause motion`; the angle buttons live in View); status line; Pieces in this look as one row of
piece chips with the selected piece's actions underneath (once there is an outfit); the brief row
(textarea, Add photos, Create look); the context row. No sticky bar. When the textarea has focus,
`UX.reveal()` keeps the textarea and "Create look" above the on-screen keyboard (the page listens
to `visualViewport` resize). Panels and Ask open as bottom sheets at 70svh, so the top of the
figure stays visible.

**First-view budget (acceptance):** at most 8 interactive controls in the workspace before anything
is created (header excluded): figure toolbar 2 (phone) or 5 (desktop), textarea, sample chip,
Add photos, Create look. Today: 16 (1440) and 10 (390) on the entry screen, 42 and 31 in total.

**Context panels** (`#fit`, `#make`, `#compatible`): non-modal panels with a heading, a "Back to
the look" button (history back), Esc to close, focus to the heading on open and back to the opener
on close. One open at a time.

- **Fit to me** (`#fit`): the current Measure section (`#measure-form`, scan form, fit card, fit
  bands A to F, "If your size changes" slider, "Show adjusters", per-piece fit lines). Primary:
  "Use these measurements". Privacy line here: "Your measurements and scan stay in this browser."
- **Make this look** (`#make`): Patterns (status "Patterns ready for 3 of 4 pieces", "Download
  pattern", Print at home, the engine download confirm) and Fabric (cloth form, layout, kit,
  `#shop-link` to The Remnant Room).
- **Find compatible pieces** (`#compatible`): the collective (`#collective`), filtered to the
  selected piece's join and the visitor's band, with consent before contacting partner sites.
  Each result: image, name, price, "Fits your skirt base (waist zip, band C)", "See at Pipacs" and
  "Add to Pipacs bag". Links carry the band, kind and return URL (contract in 4.3).

### 2.3 Pieces in this look (the hero slots)

- Heading "Pieces in this look", visible. One row per piece: piece name (subheading weight) and its
  face in small text ("Silver · statement side"). Pieces the look can take but is not wearing are
  listed under "Can attach" (for the hero look: "Wrap · not attached").
- Selecting a piece (click, Enter, or clicking it on the figure where the hero supports picking)
  outlines it in the list and rings it in silver on the figure. Only that piece's actions appear:
  - **Change how it's worn** (styling, uses physical features): Attach, Swap, Reverse, Remove.
    Unavailable actions are absent, not disabled. An incompatible candidate in the Attach or Swap
    chooser is shown with its reason in plain words ("This extension fits a different waist zip.").
  - **Change the design** (alters the cut), shown only for pieces that expose edits: for the wrap,
    "Gather at: Wearer-left | Wearer-right" and "Fullness: Soft | Deep". If the hero work gives the
    wrap anchors on both hips, "Move the gather" moves into the styling group instead. The UI reads
    which group from the piece model; it does not hard-code it.
  - "Find compatible pieces" as a link at the end of the actions.
- Footer of the list: **Undo** (last change, any kind), **Save look**, and **Compare** (once two or
  more states exist: side by side from the same angle and lighting).
- Feedback is one line next to the list (an `aria-live` status), in benefit language:
  attach "Zips onto the skirt base at the waist."; first reverse "Same wrap, second face.";
  remove "Back to the mini. The wrap is still in Pieces in this look."; save "Saved. Reopen it
  from Your looks." Unrelated pieces, their faces, the figure and the camera do not move.
- "Your looks" is a small menu by the look name (today's `.lc-hist`), for reopening saved looks.
- All of this works with no AI key.

### 2.4 Ask (all sites)

The page's `#assistant` section becomes the panel (ids `assistant`, `agent-app`, `assistant-status`
stay). Desktop: a 400 px panel over the right column of Create (over the content on other pages).
Phone: a bottom sheet at 70svh. Heading "Ask" ("Ask Pipacs", "Ask The Remnant Room" on partner
sites), one line "Ask for a change to this look, or about fit and fabric.", then the runtime chat.
Provider settings stay closed until a send without a provider. The agent cards, "10 website actions
connected", "⚙ Developer" and partner addresses move into a closed "Connected sites" detail inside
the settings. "Back to where you were" (ux.js) keeps working: closing the panel returns focus to
the opener. In sample mode the sheet offers suggestion chips that run without a key ("Reverse just
the wrap", "Remove the wrap").

### 2.5 How it works (`#how`, intention B)

One heading "Same outfit, three ways", three frames of the hero outfit from the same angle (The
mini · Zip on the wrap · Same wrap, second face), and one primary "Try it on the figure" ->
`?look=<hero-id>#create` with the wrap preselected. No paragraphs. Until the hero stills exist, use
three of `studio/media/looks/moves/{1,2,3,4}-{400,800}.webp`.

### 2.6 Collection (`studio/collection/`, intention C)

Same ivory theme, DM Sans and header as Studio (the dark frame goes). Index: H1 "Collection", a
grid of six cards, each an image (opens the look page), the name ("Orbit") and "Try this look"
(-> `../?look=<id>#create`). No kicker, no counters, no intro note, no "Start with ORBIT / Design
your own". Look page: the whole silhouette first, then Front / Back / Left side, one construction
heading and sentence (ORBIT: "How this sleeve attaches: The sleeve zips onto an armlet, so the
shoulder stays bare."), primary "Try this look", "All looks", and a closed "How it was designed"
with the terms and the pattern line. One explanation per look, in the look page only.

### 2.7 Designer shops (Pipacs, Kavics, via `designers/_template`)

- First view: header (monogram 32 px + "Pipacs", `Pieces · Bag · Ask`); identity band: name (H1),
  one-line tagline, one signature piece image, "Browse pieces" (primary, accent colour). The first
  piece image starts inside the first view at 390.
- Filter row: "Band" select ("Any band") and kind chips `All · Skirts · Trousers · Tops · Sleeves`;
  Finish under "More filters"; "Clear filters" only when a filter is on.
- Card: image (4:5) -> name -> price ("£165") -> one compatibility line ("Joins any SZUGAR skirt
  length", or with a band "Joins any band C skirt length") -> "Band" select with "Find my band"
  beside it (opens the existing finder in place and returns focus) -> "Add to bag". The two faces
  become two small dots and "Reverses to signal red". Stock and description under "Details and
  stock". No uppercase tags.
- Arrival from Studio (`?from=studio&band=C&kind=skirt-length&back=<url>`): a slim bar under the
  header "From your Studio look · band C · Back to my look"; Band preset; each card says "Fits your
  band C look" or "Not in band C: made to measure".
- Bag: subtotal, then "Delivery £4.95, free over £200", then returns in a closed "Returns and care".
  Demo status once in the footer and once at checkout ("Demo checkout: no payment is taken.").
- The full Fit Standard moves to the end of the page in a closed section "How SZUGAR sizing works"
  (ids `std-*` kept), reached from "Find my band" and the footer. It leaves the nav.

### 2.8 The Remnant Room

- First view: header (`Fabrics · Bag · Ask`), one line "Deadstock fabric, cut to your length",
  search, quick chips `Lamé · Holographic · Ripstop · Organza · Clear TPU · Mesh · Reversible
  pairs`, "More filters", then the fabric grid, starting inside the first view at 1440 and 390.
- Card: swatch as the image (4:3), name, price per metre, "150 cm wide · 120 gsm", facts as one
  small line ("Reversible pair · One-way design"), colour swatches, metres field (hint "From 0.5 m,
  in 10 cm steps" by the field), "Add to bag" (secondary). "Origin and uses" closed.
- Reversible pairs chip: when on, one line explains it ("Each pair is a statement face and a
  matching plain, the same weight. Add both in the same length.") and paired cards gain "Add both".
- Bag: "Collect free, or tracked post £3.95 (free over £60)"; "Check out" (the page's primary)
  reveals the form. Shop hours move to the Collect option and the "Find us" policy. Policies stay
  under "About and delivery" (nav label for the old "Deadstock & policies").

---

## 3. Shared labels (the interface and the agents use the same words)

| Context | Labels |
|---|---|
| Studio entry | Create a look · Try a sample brief · How it works · View collection · Try this look · Try it on the figure |
| Creator | Describe your look · Add photos · Create look · Edit this look · Show 3 options · See lookbook · Pause motion · View |
| Pieces | Pieces in this look · Can attach · Attach · Swap · Reverse · Remove · Undo · Save look · Compare · Your looks · Gather at · Fullness · Wearer-left · Wearer-right |
| Context panels | Fit to me · Make this look · Find compatible pieces · Back to the look · Use these measurements · Download pattern |
| Status | Sample look · Your design · Sample figure, UK 10 · Fitted to your measurements · Matte preview · Prepared example (no AI key needed) |
| Partners | Browse pieces · Browse fabrics · Band · Find my band · Add to bag · Bag · Check out · Back to my look · How SZUGAR sizing works · More filters |
| Everywhere | Ask · Skip to content |

Sentence case everywhere, including buttons, chips, nav and look names. Links are named by their
destination ("See compatible pieces", "Fit to my measurements", "How this wrap attaches"); never
"Learn more" or "More".

---

## 4. Hero coordination (BRIEF.md on the same branch)

### 4.1 What the UX work needs from the hero work

| # | Need | Proposed shape | Fallback if not landed when package C starts |
|---|---|---|---|
| H1 | Assembly actions | `App.page.assembly.{attach(pieceId, at), remove(index), swap(index, pieceId), reverse(index), undo(), save(name?), reopen(id), candidates(index)}`, each returning `{ok, says, reason?}` in plain words; `candidates` lists compatible and incompatible pieces with reasons | `pieces-panel.js` adapts the existing outfit actions (`change_outfit` add/remove, faces) behind the same interface; Swap and Undo hidden until H1 lands |
| H2 | Piece model for the panel | per piece: `name`, `faceLabel`, `reversible`, `joins`, `edits: [{id, label, options, group: "wear"|"design"}]` | read from `getState().outfit.modules` and show no edits |
| H3 | Figure selection | `preview.highlight(index)` (silver ring) and an event when a piece is picked on the figure | list selection only |
| H4 | Finish | `preview.setFinish("matte"|"finished")`; sample create shows matte first, then the finish | View menu hides the Finish item |
| H5 | Sample walkthrough without a key | `App.page.sample.{brief, create(), isSample(lookId)}`; fixture assets kept in the deployment | "Try a sample brief" loads the hero look as a ready-made look (`?look=<hero-id>`) |
| H6 | Agent actions | tool ids are the hero's; each tool's title and description start with the UI verb (Attach, Swap, Reverse, Remove, Undo, Save look) | F aligns the descriptions in wave 3 |
| H7 | Stills | `studio/media/looks/<hero-id>/front-{400,800}.webp` for Home; three how-it-works frames of the same angle (mini, wrap, reversed) | ORBIT stills on Home, `media/looks/moves/` frames on How it works |
| H8 | Compare | three snapshots from the same camera (`preview3d` snapshot exists) | Compare hidden |

### 4.2 What the UX work guarantees to the hero work

- Ids kept in `studio/index.html` (some move into panels): every id in
  `studio/tests/ux-kit.test.mjs` (from `measure-form` to `studio-scope`), plus `stage`, `look-card`,
  `options-strip`, `lookbook`, `outfit-list`, `refs-file`, `refs-add`, `refs-msg`, `agent-app`,
  `ns-input` (runtime). `#outfit-list` becomes the Pieces in this look list and keeps the
  `data-remove`, `data-edit` and `.module-name` hooks.
- UX packages do not edit: `studio/js/{app,preview3d,garment-mesh,skirt-mesh,mesh-cuts,design-spec,
  design-notes,drafting,pattern-*,garments/*,mannequin,sample-body,references,chrome-prints}.js`,
  `studio/site-actions.js` (except F's description wording, after the hero's last change),
  `standard/` and the four `standard.js` copies, `runtime/` anywhere, `studio/skills/`.
- If the hero work changes `standard.js`, it changes all four copies to identical bytes
  (`standard/szugar-fit-standard.js`, `studio/js/standard.js`, `designers/{pipacs,kavics}/js/
  standard.js`, today md5 `bf88feb0…`).

### 4.3 Cross-site contract (Studio <-> partners)

Studio builds partner links as
`<partner>/?from=studio&band=<A-F|MTM>&kind=<module kind>&back=<urlencoded studio URL>#pieces`
(and `…#bag=<piece>:<band>:1` for "Add to … bag"). `back` is the Studio's own
`origin + pathname + "#create"` (plus `?look=<id>` for a ready-made look). The partner shows "Back
to my look" only when `back` starts with the Studio origin it already links to (the same value
`scripts/set-origins.mjs` rewrites), otherwise it shows a plain Studio link. Work returns intact
because the Studio keeps it in sessionStorage in the same tab.

### 4.4 The 90-second demo route (exact clicks in the new interface)

1. Open the Studio home. Click **Try a sample brief**. The Create view opens on the sample figure
   with the brief filled in and the label "Sample brief · prepared example (no AI key needed)".
2. Click **Create look**. The mini appears in matte grey ("Matte preview"), then takes its silver
   finish. The note under the look says "The wrap zips onto the skirt base at the waist." and the
   join is highlighted.
3. In **Pieces in this look**, click **Wrap** (under "Can attach"), then **Attach**. Drag the
   figure, or choose **Side** in the toolbar, to see the hip fastening and folds.
4. With Wrap still selected, click **Reverse**: "Same wrap, second face." (With a live provider:
   click **Ask**, type "Reverse just the wrap.", send.) The bodice and skirt base stay as they were.
5. Click **Remove**: "Back to the mini."
6. Click **Compare** to see the mini, the wrap and the reversed wrap side by side from the same
   angle. Then click into **Describe your look** (cleared by "Start your own" in the Compare view)
   or **Add photos** to show that visitors can create their own.

Gather edits for the hero brief's before/after: select Wrap, set **Gather at: Wearer-left** and
**Fullness: Deep**, or ask "Move the gather to the other hip and deepen the folds. Keep the
neckline and base length."

---

## 5. Work packages

Each package lists its owner-scope (the only paths it may touch), its tasks, acceptance checks and
dependencies. "Region" means a marked block of a shared file (markers added by A1). Generated files
(`designers/{pipacs,kavics}/*` except their own `js/catalogue.js`, `theme.css`, `brand/`,
`README.md`; `studio/collection/*.html`) are only ever regenerated, never hand-edited.

### Waves

| Wave | Packages | Notes |
|---|---|---|
| 0 | Critique | Done (`critique-studio.md`, `critique-partners.md`, BEFORE shots) |
| 1 | **A1** tokens, DM Sans, shared base | Small, lands first; everything else builds on its tokens |
| 2 | **B** Studio home + IA + collection, **C** Create workspace + Ask, **D** designer template, **E** Remnant Room | Parallel. B and C share `studio/index.html`, `studio/styles.css` and `studio/tests/design-ui.test.mjs` by region; merge B first, C rebases. C also owns `js/ux.js` (all five copies) and the ux-kit CSS block in three stylesheets; D and E stay out of both |
| 3 | **F** copy pass, **G** docs/brand.md | F's string edits in hero-owned files wait for the hero's last change to those files |
| 4 | **A2** cleanup, **H** verification | A2 deletes the old fonts and alias tokens once grep shows no use |

Impeccable order inside the waves: A1 is the typeset foundation; B, C, D, E each run distill
(remove, move) -> typeset (apply roles) -> clarify (labels and messages from section 3 and the copy
deck) -> adapt (390 and 1440 compositions) on their own screens; F is the clarify sweep across
everything; H re-runs critique on the AFTER state.

### File ownership matrix

| Path | Owner |
|---|---|
| `studio/css/base.css`, `designers/_template/css/base.css`, `fabric-shop/css/base.css` (new, byte-identical) | A |
| `studio/fonts/`, `designers/_template/fonts/`, `fabric-shop/fonts/` | A |
| `studio/styles.css`: `@font-face`, `:root` tokens, `html`/`body`, dark-mode tokens, `--ns-*` vars | A |
| `studio/styles.css`: masthead, hero, promise, bands, chapters, signoff, footer rules | B |
| `studio/styles.css`: panels, dock, tray, look card, `lc-*`, options, preview controls, fit card, outfit, collective, pattern, fabric, assistant, action bar, steps | C |
| ux-kit CSS block in `studio/styles.css`, `designers/_template/styles.css`, `fabric-shop/styles.css` | A1 for fonts, then C (one owner at a time, identical in all three) |
| `studio/js/ux.js`, `designers/_template/js/ux.js`, `designers/{pipacs,kavics}/js/ux.js`, `fabric-shop/js/ux.js` | C |
| `studio/index.html` `<head>` | A1 (base.css link, font preload, theme-color, region markers) |
| `studio/index.html` region `home` (masthead, hero, chapters -> how, featured, signoff, footer) | B |
| `studio/index.html` region `create` (measure ... action bar) | C |
| `studio/js/views.js` (new), `studio/css/home.css` (new), `studio/css/editorial.css`, `studio/js/editorial.js` | B |
| `scripts/build-collection.mjs`, `scripts/collection-template.html`, `studio/collection/*` (regenerated) | B |
| `studio/js/{view,look-card,design-dock,options-strip,lookbook-view,steps-bar}.js`, `studio/js/{pieces-panel,panels,ask-panel}.js` (new), `studio/css/create.css` (new), `studio/site.js` | C |
| `designers/_template/**` except `js/ux.js`, the ux-kit block and `css/base.css`; `designers/sync.mjs` (after A1's one line); `designers/{pipacs,kavics}/{js/catalogue.js,theme.css,brand/**,README.md}`; `scripts/render-pieces.cjs` (new) | D |
| `fabric-shop/**` except `js/ux.js`, the ux-kit block, `css/base.css`, `fonts/`, `runtime/` | E |
| `studio/js/lookbook-plan.js` (captions only), `studio/szugar_studio.hocon`, `*/agent-manifest.json` prose, `site-actions.js` descriptions, string literals in hero-owned files (after hero freeze) | F |
| `docs/brand.md`, `README.md` and repo `PLAN.md` (brand and font lines only) | G |
| `scripts/tests/style-rules.test.mjs` (new), `scratch/hero/ux/after/`, `scratch/hero/ux/VERIFY.md`, `docs/timeline/` (new images) | H |

Each package updates the existing tests that cover the files it owns (list in section 6) and adds
its own new tests.

---

### Package A: design tokens, DM Sans and the shared style base

**A1 (wave 1). Owner-scope:** the three new `css/base.css` copies; the three `fonts/` directories;
in `studio/styles.css` lines 5-97 (font notes, `@font-face`, `:root`), 116-125 (`body`), 609-619
(`--ns-*`), 1311-1363 (dark mode, including the wordmark invert filter at 1353 and 1363); in
`designers/_template/styles.css` lines 1-81 and the `--ns-font` line 372; in `fabric-shop/styles.css`
lines 1-71; the ux-kit CSS block in all three (font rule only); the `<head>` of
`studio/index.html`, `designers/_template/index.html`, `fabric-shop/index.html`; one line in
`designers/sync.mjs` (`"css"` added to `SHARED`); `studio/agent-manifest.json` and
`fabric-shop/agent-manifest.json` `theme.primary`; `studio/tests/base-css.test.mjs` (new);
`fabric-shop/tests/ux.test.mjs` lines 54-55; `studio/fonts/README.md`, `fabric-shop/fonts/README.md`,
`designers/_template/fonts/README.md` if present.

Tasks:
1. Fetch `@fontsource/dm-sans@5.1.0` with `npm pack` into the scratchpad (registry is reachable),
   copy `files/dm-sans-latin-{400,500,600}-normal.woff2` and the package licence as
   `OFL-DMSans.txt` into each of the three `fonts/` directories. Rewrite the fonts READMEs (package,
   version, SIL OFL 1.1, no Reserved Font Name).
2. Write `studio/css/base.css` (the master), then copy it byte for byte to
   `designers/_template/css/base.css` and `fabric-shop/css/base.css`. Contents, in order:
   `@font-face` (DM Sans 400/500/600, `font-display: swap`, `url("../fonts/…")`); core tokens from
   `idea-and-styles.md` 2.2 section 5 (`--ground`, `--ground-2`, `--surface`, `--surface-2`, `--ink`,
   `--ink-2`, `--ink-3`, `--line`, `--line-strong`, `--on-ink`, `--silver`, `--silver-ink`, `--ok`,
   `--warn`, `--error`, `--error-soft`, `--stage`) with `--accent: var(--ink)` as the default;
   `--font`; type roles `--fs-display: clamp(1.75rem, 4.5vw, 3rem)`, `--fs-heading:
   clamp(1.375rem, 2.6vw, 1.75rem)`, `--fs-sub: 1.125rem`, `--fs-body: 1rem`, `--fs-small:
   .875rem` with weights 500/600/600/400/400; spacing 4-64; radius 8/12/pill; one shadow token;
   base elements (`html`, `body` on flat `--ground`, headings, links underlined at 4 px offset,
   `:focus-visible` 2 px ink outline + 2 px offset + 4 px ivory halo); classes `.t-display`,
   `.t-heading`, `.t-sub`, `.t-small`, `.btn` with `.primary` (accent fill, 48 px), `.secondary`
   (1 px ink outline), `.text`; `.chip[aria-pressed]`; `.field` (label above, hint below, 16 px
   input); `.site-header` (identity, links, Ask); `.skip-link`; `.sheet` (side panel at 1024 px and
   up, bottom sheet below, `env(safe-area-inset-bottom)`); `.visually-hidden`. Compatibility
   aliases for this release only: `--display`, `--accent-font`, `--mono`, `--sans`, `--serif`,
   `--body`, `--ed-disp`, `--ed-name`, `--ed-label` all set to `var(--font)`; `.btn.ghost` and
   `.btn-quiet` styled as `.secondary`.
3. Link `css/base.css` before each site's `styles.css`; preload `dm-sans-latin-400-normal.woff2`
   only; drop the old preloads; set `theme-color` to `#F6F2EA` (Studio dark: `#141312`;
   partners keep their accent as theme colour through `themePrimary`, which D sets).
4. In each site's `styles.css` A1 replaces the old `@font-face` and `:root` values with references
   to the base tokens (token replacement map, `idea-and-styles.md` 3.5), removes the grid ground and
   radial light from `body`, sets `--ns-font: var(--font)` and `--ns-primary: var(--accent)`,
   replaces the dark-mode wordmark invert filter with an ivory plate behind the wordmark, and keeps
   the `--ux-*` token names with new values. In the ux-kit CSS block it changes only
   `.more--card > .more__sum` to `font: 600 1rem/1.3 var(--ux-font, inherit)` in sentence case
   (no uppercase, no tracking), identically in all three files.
5. Insert region markers in `studio/index.html`: `<!-- region:home -->` around lines 27-109 and
   547-end, `<!-- region:create -->` around 110-546, so B and C can work in parallel.
6. New test `studio/tests/base-css.test.mjs`: the three `base.css` copies are identical; the only
   `@font-face` families in `base.css` are DM Sans; each site's `fonts/` has the three woff2 files
   and `OFL-DMSans.txt`; each site's `index.html` links `css/base.css` before `styles.css`.

Acceptance (A1):
- `npm test` passes as before (678 tests; the new test adds to the count), with the same 1 skip.
- Playwright on the four sites at 390 and 1440: computed `font-family` of `body`, a button and an
  input starts with "DM Sans"; no 404 for fonts; `body` background is flat `#F6F2EA` (no
  `background-image`); no horizontal scroll; no console errors.
- Wordmark SVG sha256 unchanged (`studio/brand/szugar-wordmark.svg`, first 16 hex `d737ebce308470fd`).
- ux-kit CSS block still identical in the three stylesheets; five `ux.js` copies untouched.
- `node designers/sync.mjs` copies `css/base.css` into both designer sites.

Dependencies: none. Blocks B, C, D, E.

**A2 (wave 4). Owner-scope:** the three `fonts/` directories, the three `base.css` copies, the
`@font-face` blocks of `scripts/collection-template.html` (only if B left an old one), then
`node designers/sync.mjs` and `node scripts/build-collection.mjs`.
Tasks: delete Unbounded, Space Grotesk and Source Code Pro woff2 files and their OFL files from all
three sites; delete the alias tokens and `.btn.ghost`/`.btn-quiet` aliases from `base.css` (all
three copies) once `grep -rE "var\(--(display|accent-font|mono|sans|serif|body|ed-disp|ed-name|ed-label)\)"`
over the four sites (excluding `runtime/`, `vendor/`, `tests/`) returns nothing.
Acceptance: the grep is empty; no font 404 on any page (including the 7 collection pages and the
lookbook dialog); `npm test` green.
Dependencies: B, C, D, E, F merged.

---

### Package B: Studio home and information architecture (Create / How it works / Collection)

**Owner-scope:** `studio/index.html` region `home`; `studio/js/views.js` (new); `studio/css/home.css`
(new, linked after `styles.css`); `studio/css/editorial.css` and `studio/js/editorial.js` (reduce or
delete); B's selectors in `studio/styles.css` (masthead, hero, promise, bands, chapters, signoff,
footer; lines about 126-260 and 740-790 today); `scripts/build-collection.mjs`,
`scripts/collection-template.html`, regenerated `studio/collection/*.html`;
`studio/tests/collection.test.mjs`; the homepage test case in `studio/tests/design-ui.test.mjs`
(lines 116-135 today); `studio/tests/views.test.mjs` (new).

Tasks (distill -> typeset -> clarify -> adapt):
1. **Router** `studio/js/views.js` (classic module, loaded from region `home`, no App state
   changes): maps the hash to `data-view` (`home`, `create`, `how`; panels `fit`, `make`,
   `compatible` belong to `create`), shows one view with `hidden`, sets `aria-current="page"` on the
   nav link, updates `document.title` ("Create a look · SZUGAR Studio"), moves focus to the view's
   H1 (or to the brief field when entering Create by "Create a look"), and handles the aliases in
   decision 2 with `history.replaceState`. It dispatches `szugar:view` (`{view, panel}`) so C's
   panels open and close from the hash. Back and Forward follow the hash; a reload restores the view.
2. **Header**: wordmark + "Studio" (DM Sans 500, sentence case, no gold rule), links
   `Create` (`#create`), `How it works` (`#how`), `Collection` (`collection/`), button **Ask**
   (`data-ux-ask`). Below 820 px the three links go into a "Menu" disclosure-button with a small
   list (closes on Esc, on selection and on outside click; focus returns to Menu). Delete
   `#steps-sheet` markup and the six step links. Skip link "Skip to content" -> `<main id="main"
   tabindex="-1">`.
3. **Home** (`data-view="home"`): the hero picture (ORBIT stills now, hero stills when H7 lands; keep
   `fetchpriority="high"`, width/height, preload), H1 "Design a look. Change how it's worn.", the
   sentence, "Create a look" (`href="#create"`) and "Try a sample brief" (`href="?sample=1#create"`).
   Below: the How it works teaser (three frames + "Try it on the figure") and one featured look card
   (image, name, "View collection" -> `collection/`). Remove the eyebrow and the Puzzleware pill,
   promise chips, fit-band strip, hero privacy disclosure (C places its parts in context), the
   `#chapters` section, "Puzzleware in four moves", "Design a garment no one has made yet", the
   circular stamp and motto. Keep the footer's demo line, credits link, manifest link.
4. **How it works** (`data-view="how"`), as 2.5.
5. **Collection**: change `scripts/build-collection.mjs` and `scripts/collection-template.html` to
   the 2.6 layout (ivory, DM Sans `@font-face` pointing at `../fonts/`, Studio header, cards with
   image + name + "Try this look", look pages with images, one construction sentence from a
   per-look `DETAIL` map in the build script, "Try this look", "All looks", closed "How it was
   designed"). Look names in sentence case ("Orbit"). Drop the `n2` numbering and kickers. Run
   `node scripts/build-collection.mjs`.
6. **Styles** in `studio/css/home.css`: base roles only; image 56svh on phones and full-height
   column on desktop; no shadows or frames on images. Remove B's old rules from `studio/styles.css`
   and `editorial.css` (or delete `editorial.css` and `editorial.js` if nothing uses them; then
   remove their `<link>`/`<script>`).
7. **Tests**: update the homepage case in `design-ui.test.mjs` (picture, CTAs, H1, featured look,
   no `#chapters`); rewrite `collection.test.mjs` cases at lines 141-145 ("Try this look" with
   `#create`, one detail sentence per look page, card count), 160-166 (families allowed: DM Sans
   only) and 241-263 (How it works: three frames of one outfit, featured look, "View collection");
   keep the wordmark `alt="SZUGAR"` check. New `views.test.mjs` (Playwright, skips without
   Chromium): `#preview` -> `#create`, `?look=orbit#preview` lands in Create with Orbit, Back from
   `#create` returns to Home, Back from `#fit` returns to `#create` with the look unchanged, focus
   lands on the view heading, nav `aria-current` follows.

Acceptance:
- 390x844 fresh visit: the garment image and "Create a look" are both fully inside the first view;
  "Try a sample brief" visible without scrolling; H1 at most two lines.
- 1440x900: image, H1, sentence and both actions in the first view.
- Home page height at 390 drops from 19,910 px to at most 3 screens (about 2,600 px).
- One Tab from the skip link target reaches "Create a look" within 6 stops at 1440.
- "Create a look" opens Create with focus in the brief field (one action: brief task 1 passes);
  "Try a sample brief" opens Create with the sample brief filled.
- Back from Create returns to Home; Back from the collection returns to the Studio view it came
  from with the look intact.
- Collection index and every look page: one explanation per look, no tracked caps, no counters, no
  dark frame; ORBIT's construction is one sentence on `orbit.html` only.

Dependencies: A1. C rebases on B (shared files by region). Uses H7 stills when available.

---

### Package C: the one-workspace creator, Pieces in this look, and one Ask

**Owner-scope:** `studio/index.html` region `create`; `studio/js/view.js`, `look-card.js`,
`design-dock.js`, `options-strip.js`, `lookbook-view.js` (labels), `steps-bar.js` (delete);
new `studio/js/pieces-panel.js`, `studio/js/panels.js`, `studio/js/ask-panel.js`,
`studio/css/create.css`; C's selectors in `studio/styles.css`; `studio/site.js` (assistant mount:
labels, closed settings, connect-at-send); the five `ux.js` copies and the ux-kit CSS block in the
three stylesheets (after A1); Studio tests: `design-ui.test.mjs` (all cases except the homepage
case), `view-browser.test.mjs`, `ux-kit.test.mjs` (line 37), new `pieces-panel.test.mjs`.

Tasks:
1. **Distill the markup** (region `create`) into
   `<div id="create" data-view="create">` holding the workspace (`#preview`, renamed visually to
   "Create a look", the H2 kept for screen readers as the view heading) and three panels:
   `<section id="fit" class="ws-panel" hidden>` containing today's `#measure` content and the fit
   card; `<section id="make" class="ws-panel" hidden>` containing `#pattern` and `#fabric`;
   `<section id="compatible" class="ws-panel" hidden>` containing `#collective`. `#outfit`'s list
   becomes Pieces in this look inside the workspace; presets move into the Attach chooser and the
   collection; `add-form` becomes the Attach/Swap chooser; `cloth-form` moves to Make this look.
   Keep every id listed in 4.2. Delete: the step badges, the panel-head paragraphs, "YOUR
   REFERENCES", the intent switch (both sets), the three dashed slots, "Design from my photos",
   "ON THE FIGURE", the duplicate Side 1/Side 2 radios, the duplicate Front/Side/Back thumbnails,
   the second New look/Edit/Options set, the `#action-bar` and the Steps sheet.
2. **Brief block** (`design-dock.js`): textarea `#brief` ("Describe your look"), "Try a sample
   brief" chip (fills the field from `App.page.sample.brief`, label "Sample brief · prepared example
   (no AI key needed)"), "Add photos" (the hidden `#refs-file` gets `tabindex="-1"`), thumbnails
   with "Remove", the photo privacy line, and "Create look" / "Edit this look". Submit: in sample
   mode call `App.page.sample.create()`; with a provider, put the brief into `#ns-input` and submit
   the runtime form as the dock does today, show "Creating your look…" with the figure kept, and on
   failure keep the brief and the photos and say what happened ("The provider didn't answer. Your
   brief is still here. Try again."). Without a provider and not in sample mode: inline "Connect
   an AI provider to create from your own words. The sample works without one." with a "Connect"
   button that opens Ask at its settings. Show the agent's last reply as one line under the brief
   with "Open Ask".
3. **Pieces in this look** (`pieces-panel.js`, renders into `#outfit-list`): as 2.3, against the H1
   to H3 contract with the fallback adapter; keyboard: list is a group of toggle buttons, arrow keys
   move, Enter selects, actions follow in Tab order; status line `aria-live="polite"`.
4. **Context panels** (`panels.js`): open from the context row and from the `szugar:view` event;
   focus management, Esc, "Back to the look" (history back when opened by hash). On phones panels
   are `.sheet` at 70svh.
5. **Figure toolbar and status**: one toolbar (Front/Side/Back, View menu, Pause motion) built from
   today's preview controls; move "If your size changes", "Show adjusters" and the fit statuses to
   Fit to me with one plain line on the affected piece ("Sleeves may be tight at the wrist. Fit to
   me"); status "Sample figure, UK 10" until measured, then "Fitted to your measurements"
   (`view.js` fit summary); `data-open-desktop` removed from these disclosures.
6. **Look card** (`look-card.js`): name + status + "Your looks" menu; "How it was designed"
   collapsed (note, terms, borrowed lines, pattern line "Patterns ready for 3 of 4 pieces. The
   bodice needs your measurements." linking to `#make`); "See lookbook" secondary, shown only after a
   result; credits move to the footer; empty state "Start with the sample figure. Describe a look or
   try a sample brief."
7. **Ask** (`ask-panel.js`, `site.js`, `ux.js`): `#assistant` becomes `.sheet` with
   `data-ux-sheet`; heading "Ask"; one line; settings closed on mount; agent cards and developer
   links into "Connected sites" inside settings. In `ux.js` (all five copies, byte-identical):
   `ask.go()` opens a `[data-ux-sheet]` assistant as a panel (sets `data-open`, focuses the input,
   traps nothing, Esc closes, focus returns) and falls back to today's scroll for sites without it;
   `tidyAssistant()` closes `details.ns-settings` on mount even without a key and adds a submit
   listener that, while `needs-key`, opens the settings with the line "Connect an AI provider to
   send this." (presentation only: no fetch, storage, `innerHTML` or agent action, as the ux-kit
   test requires). Add the `.ux-sheet` rules to the ux-kit CSS block in all three stylesheets.
   Remove `#bar-steps` and `steps-bar.js`; partner bars keep working because `ux.js` still drives
   any `[data-ux-bar]`.
8. **Studio -> partner links** (`view.js` around line 1452): build the 4.3 URLs; label "See at
   Pipacs" / "Add to Pipacs bag" (no arrows in the label).
9. **Adapt**: compositions in 2.2 at 390 and 1440; check 820 and 1024 too; keyboard-safe brief row
   via `visualViewport`.
10. **Tests**: see section 6 (C's rows). New `pieces-panel.test.mjs` (node, stub DOM like the
    existing studio stubs): rendering from a state with three pieces, only the selected piece's
    actions present, Reverse calls `assembly.reverse(i)` and announces "Same wrap, second face." on
    the first reverse only, Undo and Save present, incompatible candidate shows its reason, labels
    equal the section 3 words.

Acceptance:
- Brief task 1: from Home, "Create a look" -> focus in "Describe your look" with the figure in view
  at 390 and 1440.
- Brief task 2: "Try a sample brief" -> "Create look" -> the outfit changes, with no help section
  read, no measurements entered and no AI key.
- Brief task 3: Attach the wrap, Reverse only the wrap, Remove it, each with the figure fully
  visible (Playwright: the stage's bounding box stays inside the viewport during all three at 390
  and 1440) and only the wrap changing (other pieces' faces unchanged in `getState()`).
- Brief task 4: Fit to me and Make this look open from the creator; "Back to the look" and the
  browser Back both return to the same look (same `lookId`, same pieces and faces).
- First-view control budget met (2.2); no control duplicated anywhere in Create; no "Step n of 5",
  no Steps, no `#action-bar` in Studio.
- Ask: one entry at both sizes; the first Ask shows the chat, not provider setup; sending without a
  provider shows the connect line; the figure stays visible behind the panel (desktop) or above the
  sheet (phone).
- Five `ux.js` copies identical; ux-kit CSS block identical in three stylesheets.
- Keyboard: every action reachable by Tab with visible focus; Esc closes panels and Ask; focus
  never lands on `<body>` after a view or panel change; no focusable element without a visible box.

Dependencies: A1; B merged first (rebase); H1-H5, H8 for the full hero slots (fallback adapter
otherwise).

---

### Package D: designer template redesign, then sync (Pipacs and Kavics)

**Owner-scope:** `designers/_template/{index.html, styles.css (outside the ux-kit block and A1's
lines), site.js, site-actions.js (labels only), js/shop.js, js/collective.js, bridge/bag-window.js,
tests/*}`; `designers/sync.mjs` (after A1); `designers/{pipacs,kavics}/{js/catalogue.js, theme.css,
brand/**, README.md}`; `scripts/render-pieces.cjs` (new, scratch-runnable); generated copies via
`node designers/sync.mjs` only.

Tasks:
1. **Distill** `_template/index.html` to 2.7: header (monogram + name, `Pieces · Bag · Ask`), identity
   band (H1 name, tagline, signature image `{{HERO_IMAGE}}`/`{{HERO_ALT}}`, "Browse pieces"), filter
   row, grid, bag, closed "How SZUGAR sizing works" (`#standard`, `std-*` ids kept), About (with
   the pronunciation note, "About Pipacs" without "(fictional)"), footer (one demo sentence, one
   quiet line for agent manifest and catalogue data, "How SZUGAR sizing works"). Remove the demo
   banner, "SZUGAR ×" eyebrow, "A SZUGAR BRAND EXTENSION", the 260 px logo tile and ring light, the
   hero "How the pieces join", the Pieces lede, "Fit Standard" nav item. `<main id="main"
   tabindex="-1">`.
2. **Card** (`js/shop.js` `card()`): image first from `piece.image`/`piece.imageAlt`, falling back to
   `faceStrip()`; name; price without trailing zeros for whole pounds; one compatibility line from a
   new `fitsLine(piece, band)` ("Joins any SZUGAR skirt length" / "Joins any band C skirt length";
   `checkPiece().fits` stays word for word for the agents); "Band" select ("Choose a band") with
   "Find my band" beside it; "Add to bag"; "Details and stock" closed. The face strip becomes two
   dots + "Reverses to signal red". Kind tag removed (the name says it).
3. **Band finder**: keep one finder (`#band-finder`, `bf-*` ids) and open it anchored under the card
   whose "Find my band" was pressed; on success set that card's and the global band, close, return
   focus to the card's select.
4. **Arrival from Studio** (`js/shop.js` `applyBagLink` path): read `from`, `band`, `kind`, `back`
   from `location.search` (keep the existing `replaceState` that preserves the search), validate
   `back` (4.3), show the arrival bar, preset the band, filter to `kind`, per-card fit line against
   the band. `#bag=` lines still add as today and the note scrolls above the phone bar.
5. **Bag**: delivery line under the subtotal from `SHOP.fulfilment`; returns in a closed
   disclosure; checkout says "Demo checkout: no payment is taken."; buttons "Review order",
   "Place order".
6. **Typeset and themes**: remove `--display`/`--accent-font` overrides and tracking rules from
   `pipacs/theme.css` and `kavics/theme.css`; each sets only `--accent` (+ hover), a flat two-tone
   `--mark-fill` (ink + accent, gold inline kept) and imagery. Drop Pipacs's red rule, h2 tick and
   chrome bezel. Template `styles.css`: no uppercase, no positive tracking, no grid, at most one
   shadow token; focus from base.
7. **Images**: `scripts/render-pieces.cjs` renders each catalogue piece on the standard figure (front,
   4:5, warm grey field, the piece's side-1 face) through the Studio's own preview (Playwright),
   writes `designers/<id>/brand/pieces/<piece-id>-{400,800}.webp` (under 60 KB each at 400), and
   prints the `image`/`imageAlt` lines for `js/catalogue.js`. Pieces that cannot render keep the
   fallback.
8. **Catalogue copy**: Pipacs tagline "Liquid chrome pieces that reverse to signal red."; Kavics
   "Mercury satin and pearl holo, reversible to soft plains."; collect labels without "(a made-up
   place for this demo)"; `themePrimary` = the accent.
9. `designers/sync.mjs`: add `{{HERO_IMAGE}}`, `{{HERO_ALT}}`, drop `{{MEANING}}` from the hero (About
   keeps it); add `brand/pieces` per site (not shared). Run `node designers/sync.mjs`; check both
   sites.
10. **Tests**: `shop.cases.mjs` line 56 key list gains `image`, `imageAlt` (optional keys: assert
    they are both present or both absent); new cases for `fitsLine`, the arrival parser (valid and
    rejected `back`), and the face caption. `agentified.cases.mjs` band-finder cases keep passing
    (ids kept).

Acceptance:
- 390: the first piece image starts within the first view on both sites; 1440: at least one full
  card row visible in the first view.
- Every card shows image (or fallback), name, price, compatibility line, Band + Find my band, Add to
  bag. "SZUGAR" appears once above the fold (the footer and About carry the collective).
- Demo status appears exactly twice (footer, checkout).
- Brief task 5 (partner half): from Studio "Find compatible pieces" -> Pipacs shows the arrival
  bar, band preset, a fit answer on each card, and "Back to my look" returns to Studio Create with
  the outfit intact (same tab).
- `node designers/sync.mjs` leaves `git status` clean apart from intended changes; `npm test`
  designer suites green; both sites screenshot-checked at both sizes.

Dependencies: A1. C's ux.js changes reach the designer sites by copy (C edits the two generated
`ux.js` copies too, so sync produces identical bytes either way). The Studio side of the arrival
contract is C's task 8.

---

### Package E: The Remnant Room, fabric first

**Owner-scope:** `fabric-shop/index.html` (outside A1's `<head>` lines), `fabric-shop/js/shop.js`,
`fabric-shop/js/catalog.js` (display fields only), `fabric-shop/styles.css` (outside A1's lines and
the ux-kit block), `fabric-shop/site.js` (labels), `fabric-shop/site-actions.js` (labels only),
`fabric-shop/bridge/basket-window.js`, `fabric-shop/tests/*`, `fabric-shop/README.md`,
`fabric-shop/agent-manifest.json` (prose, with F).

Tasks:
1. **Distill** the hero to one line + search + quick chips; delete the roll-rack SVG, "Browse
   fabrics", the eyebrow, the lede, the hero demo pill and the hours line (hours to the Collect
   option and "Find us"). Skip link "Skip to content" to `#fabrics` (its H2 already has
   `tabindex="-1"`); `<main tabindex="-1">`.
2. **Quick chips**: turn `#cloth-strip` into `<button aria-pressed>` chips that set the search or
   fibre filter; "Reversible pairs" (`#chip-pairs`) joins them; "More filters" (`#filters-toggle`,
   label change only) holds Fibre, Colour, Width, Good for and Clear filters on all sizes.
3. **Card**: swatch 4:3 as the image; badges become one small line under the name in sentence case
   ("Reversible pair · One-way design · Stretch"); width and weight visible; metres hint by the
   field; "Add to bag" secondary; "Origin and uses" closed.
4. **Pairs**: the explanation line appears only when "Reversible pairs" is on; paired cards gain
   "Add both" (adds the same length of each).
5. **Bag and checkout**: visible "Basket" -> "Bag" (ids and agent tool ids unchanged); bag foot line
   "Collect free, or tracked post £3.95 (free over £60)"; a "Check out" button reveals `#checkout`;
   "Demo checkout: no payment is taken."; confirmation "Demo order placed".
6. **Nav**: `Fabrics · Bag · Ask`; "Deadstock & policies" -> "About and delivery" (policies stay as
   seven closed disclosures).
7. **Typeset**: remove the grid ground, the holo hairlines, the slate masthead and footer bands;
   slate becomes `--accent` (primary and active chips only); no uppercase or tracking; order number
   in DM Sans with tabular figures.
8. **Tests**: `ux.test.mjs` lines 74, 75, 81, 95 (new labels "More filters (1)", results "6 of 25
   fabrics" / "25 fabrics", "Bag and checkout"), `shop.test.mjs` line 618 (Ask markup, if C's sheet
   changes it), new cases for quick chips (pressed state sets the filter and the results count) and
   "Add both".

Acceptance:
- Brief task 6: at 1440 and 390 a fresh visit shows swatches and search in the first view; a fabric's
  name and price per metre are visible without opening anything and without passing any policy
  text.
- At most 8 controls between the header and the first card; filters beyond the chips are behind
  "More filters".
- "Bag" is the only container word on the site and in its agent prose; demo status appears exactly
  twice (footer, checkout).
- `npm test` fabric suites green; keyboard: chips are toggle buttons with visible focus; the cloth
  strip no longer creates an empty Tab stop.

Dependencies: A1.

---

### Package F: copy pass for every visible line

**Owner-scope (wave 3):** visible strings in all four sites' HTML, JS and generated pages (by
editing their sources), `studio/js/lookbook-plan.js` captions, `studio/szugar_studio.hocon` and the
partner `.hocon` files (label words only), `*/agent-manifest.json` and `site-actions.js`
descriptions, string literals in hero-owned files once the hero work has frozen them (otherwise
F hands the list to the hero owner). F does not change tool ids, element ids, test hooks or
anything under `runtime/`.

Tasks:
1. Walk every screen (Home, How it works, Create and its three panels, Ask, collection index and
   one look page, both designer sites including bag and checkout, The Remnant Room including pairs,
   bag, checkout and policies) and apply Impeccable `clarify`: keep a line only if it helps someone
   choose, act, understand a result or recover; move supporting lines to the relevant detail;
   delete duplicates. Apply the copy deck below and the critique tables
   (`critique-studio.md` "Copy rewrites", `critique-partners.md` "Copy rewrites"); the deck wins
   where they differ.
2. **ORBIT worked example**: collection card = image, "Orbit", "Try this look"; look page = one
   heading and sentence "How this sleeve attaches. The sleeve zips onto an armlet, so the shoulder
   stays bare."; Studio look note for Orbit cut to one line ("One bare shoulder, one sculpted
   sleeve."); remove the concept line, the 60-word note and the detail caption from browsing views;
   `lookbook-plan.js` side caption "Left side" instead of "From her left side."
3. **Benefit at the point of use**: the six lines in 2.3 and the table in `idea-and-styles.md` Part 1
   ("Same wrap, second face.", "Zips onto the skirt base at the waist.", "Fit bands let a piece
   follow you as your size changes." on the Fit to me band control, "This extension fits a
   different waist zip.", "Statement face and matte plain, similar weight." on pairs, "Fits your
   skirt base (waist zip, band C)." on partner cards). No homepage paragraph on reversible
   construction.
4. **Agent alignment**: tool titles and descriptions use section 3 verbs; the assistant greeting
   says "Ask for a change to this look, or about fit and fabric."; agent prose uses "bag".
   Keep the sentences that `studio/tests/agentified.test.mjs` lines 427 and 429 assert, or update
   those assertions in the same commit.
5. Sentence case pass: no ALL CAPS label survives in the interface (pattern sheets excepted).

Copy deck (final words; British English):

| Where | Before | After |
|---|---|---|
| Studio skip link | Skip to the studio | Skip to content |
| Studio H1 | Clothes that grow with you, piece by piece. | Design a look. Change how it's worn. |
| Studio lede (40 words) | Bases fit your body. Lengths and sleeves zip on and off… | Create it on the figure, then zip pieces on, off or inside out. |
| Studio CTAs | Design a garment / See the collection | Create a look / Try a sample brief; View collection (below) |
| Studio nav | Measure · Outfit · Design · Patterns · Fabric · Assistant | Create · How it works · Collection · Ask |
| Creator H2 | Design and see it on you (+ sub-paragraph) | Create a look (no paragraph) |
| Brief | (none) | Describe your look. Placeholder: For example: a silver one-shoulder mini with a wrap that gathers at the right hip |
| Intent switch | New look / Edit this look / Options | Create look -> Edit this look; Show 3 options after a result |
| Photos | YOUR REFERENCES; 1 Add a photo / 2 Empty / 3 Empty; Design from my photos; Add up to 3 photos of garments you like… | Add photos; Up to 3 photos. They stay in this tab and go only to your AI provider when you create. |
| Look card | ON THE FIGURE / READY-MADE | Sample look |
| Pieces | (aria) Choose a piece to edit | Pieces in this look (visible) |
| Lookbook | Make the lookbook | See lookbook |
| Pattern line | Pattern: 3 of 4 pieces drafted; drafted by the pattern engine once you enter your measurements: the princess seams. | Patterns ready for 3 of 4 pieces. The bodice needs your measurements. |
| Empty look | Nothing on the figure / Ask the assistant to design a garment, or choose one of the looks under Build your outfit. | Start with the sample figure. Describe a look or try a sample brief. |
| Empty outfit (view.js) | Your outfit is empty: add a piece, or pick a ready-made outfit. | No pieces yet. Describe a look or try a sample brief. |
| Reverse | Side 1 / Side 2 | Reverse (on the selected piece); first time: Same wrap, second face. View menu: Statement side / Plain side |
| Motion | Pause; More views and movement; Turn slowly; Outline | Pause motion; View; Turn slowly; Outline view |
| Size change | Your body changes / back to today | If your size changes / Reset |
| Fit status | 3 of 4 pieces fit: sleeves (gauntlet sleeve, three quarter (length)) tight | Sleeves may be tight at the wrist. Fit to me |
| Figure status | Showing a mannequin built from your measurements. | Sample figure, UK 10 -> Fitted to your measurements |
| Measure | Measure / Find my fit | Fit to me / Use these measurements |
| Patterns | Patterns / Download SVG | Make this look / Download pattern |
| Collective | From the collective / Pieces by designers who build on the SZUGAR standard. | Find compatible pieces / Pieces from other designers that zip onto this one |
| Partner link | Put in my Pipacs bag ↗ | Add to Pipacs bag (and See at Pipacs) |
| Assistant | Ask the SZUGAR studio (+45 words); SZUGAR Studio Assistant; API key required | Ask · Ask for a change to this look, or about fit and fabric. · Connect an AI provider to send this. The sample works without one. |
| Collection | THE COLLECTION · 06 LOOKS / Six looks in Puzzleware. / See the look / Open in the studio / Look 01 · 4 pieces | Collection / Try this look (image opens the look) |
| ORBIT look page | Sleeve, shoulder to hand — The sleeve hangs from an armlet below a bare shoulder: the gap is the construction. / FRONT The whole silhouette. / SIDE From her left side. | How this sleeve attaches. The sleeve zips onto an armlet, so the shoulder stays bare. / Front / Left side |
| How it works | Puzzleware in four moves / One outfit, four outfits / Unzip, zip on, change the length, turn it inside out. | Same outfit, three ways: The mini · Zip on the wrap · Same wrap, second face |
| Designer hero | SZUGAR × Pipacs / A SZUGAR BRAND EXTENSION / See the pieces / How the pieces join | Pipacs / Browse pieces |
| Designer card | Size / Choose band… / DETAILS, FIT AND STOCK · MORE / SIDE 1 … · SIDE 2 … | Band / Choose a band / Details and stock / Reverses to signal red |
| Designer fit | Fits any SZUGAR skirt length of the same band at the skirt length join (zip, cm: A 104 · …). | Joins any SZUGAR skirt length (with band: Joins any band C skirt length) |
| Designer finder | Not sure? Find your band · More | Find my band |
| Designer arrival | Added from your link: 1 × Liquid thorn mini skirt base, Band C (UK 12–14). | Added from your Studio look: Liquid thorn mini skirt base, band C. Back to my look |
| Designer bag | Subtotal £165.00; This is a demo: no payment is taken…; Review demo order | Subtotal £165.00 · Delivery £4.95, free over £200; Demo checkout: no payment is taken.; Review order |
| Designer empty grid | No pieces match. A sold-out band can still be made to measure… | Nothing in band C with these filters. Clear filters, or choose made to measure on any piece. |
| Remnant hero | DEADSTOCK FABRIC · SZUGAR COLLECTIVE / Technical deadstock, cut to the length you need. / (lede) / Browse fabrics | Deadstock fabric, cut to your length |
| Remnant nav | Deadstock & policies · Assistant · Basket | About and delivery · Ask · Bag |
| Remnant filters | Filters / Showing 25 of 25 fabrics | More filters / 25 fabrics (filtered: 6 of 25 fabrics) |
| Remnant badges | ⇄ REVERSIBLE PAIR · ↑ DIRECTIONAL | Reversible pair · One-way design |
| Remnant bag | Your basket is empty. Choose a colour and a length… / Postage is worked out at checkout… | Your bag is empty. / Collect free, or tracked post £3.95 (free over £60). |
| Remnant checkout | Demo — no payment taken, nothing will be posted / Thank you — demo order placed | Demo checkout: no payment is taken. / Demo order placed |

Acceptance: a scripted text inventory (Playwright, all visible text nodes per screen, both sizes)
shows no line from the "Before" column, no uppercase-only label, no "Learn more"/"More" link text,
and each benefit line appears only where its action happens. Word count of the Studio home first
view at most 30 words; the creator first view at most 40 (both excluding the header).

Dependencies: B, C, D, E merged; hero freeze for strings in hero-owned files.

---

### Package G: `docs/brand.md` revision

**Owner-scope:** `docs/brand.md`; brand and font lines in `README.md` and repo `PLAN.md`.

Tasks: rewrite `docs/brand.md` to the outline in `idea-and-styles.md` Part 2.2 (the "Studio line",
December 2026): what changed and why (one paragraph, no personal details); six principles; voice
(kept) plus the shared labels of section 3 of this plan; logo and marks (files unchanged, lockup in
DM Sans 500 sentence case, no gold rule, dark mode on an ivory plate, sha256 table kept, retired
marks listed); colour (final token values as shipped in `base.css`, contrast figures, one accent
per site, stage field, matte grey first); type (DM Sans only, role scale, sentence case, 14 px
floor, tabular figures, no monospace in the interface; editorial face deferred); layout, grounds
and surfaces; components (buttons, Pieces in this look, chips, status as text, sheets, Ask); garment
imagery (keep lines 132-171); collection and stills; the collective sites (template tokens, Pipacs,
Kavics, The Remnant Room); accessibility (keyboard, Back, focus, Esc, no Steps sheet); "Retired in
this release". Keep the concept list and the honesty rule (current line 130) word for word.
Update the font lines in `README.md` and `PLAN.md`.

Acceptance: every token, class and label named in `brand.md` exists in the shipped code (grep);
no mention of Unbounded, Space Grotesk, Source Code Pro, grid ground, holo, LED, ice or step
badges except in "Retired"; the wordmark rules unchanged in substance.

Dependencies: A1 values final; B to E merged (for real component names). Parallel with F.

---

### Package H: verification

**Owner-scope:** `scripts/tests/style-rules.test.mjs` (new), `scratch/hero/ux/after/`,
`scratch/hero/ux/VERIFY.md`, new images in `docs/timeline/`; Playwright scripts in the session
scratchpad `ux/` folder, not in the repo.

Tasks:
1. **Screenshots** (Playwright, deviceScaleFactor 1, JPEG quality 70, 390x844 `isMobile` + touch
   and 1440x900; the `[::1]` sites through `proxy: {server: 'http://127.0.0.1:8119'}`): retake every
   BEFORE file name in `before/` as `after/<same name>` where the screen still exists, plus the new
   screens (`studio-how-*`, `studio-create-sample-*`, `studio-wrap-attached-*`,
   `studio-wrap-reversed-*`, `studio-fit-panel-*`, `studio-make-panel-*`, `studio-ask-sheet-*`,
   `pipacs-arrival-*`, `remnant-pairs-*`). Pair them in `VERIFY.md` for the four the brief names:
   Studio home, creator, one designer shop (Pipacs), The Remnant Room.
2. **Real tasks** from a fresh context, both sizes, scripted and recorded as pass/fail with the
   evidence screenshot: the six tasks of BRIEF-UX section 7, plus the 90-second route of 4.4 timed
   end to end with the exact clicks.
3. **Keyboard and focus**: Tab from load on each site (skip link first, visible, lands on a focused
   `main`); 40-stop occlusion check (`elementFromPoint`) at both sizes; view switches, panels, Ask
   and Menu move focus to a heading or field and never to `<body>`; Esc closes every sheet and
   returns focus; Back after each view and panel change restores the previous state; no invisible
   tab stops.
4. **Layout checks**: no horizontal scroll at 320, 390, 768, 1024, 1440; heading line counts at 390;
   the primary action inside the first view on Home and Create; with the brief field focused and
   the viewport height reduced to 500 px (keyboard stand-in), "Create look" stays visible.
5. **Lint test** `scripts/tests/style-rules.test.mjs`: across `studio/styles.css`, `studio/css/*.css`,
   `designers/_template/styles.css`, both `theme.css`, `fabric-shop/styles.css`,
   `scripts/collection-template.html`: no `text-transform: uppercase`, no positive `letter-spacing`,
   no monospace family, no grid `background-size` on `body`, no `font-family` other than
   `var(--font)`/DM Sans (whitelist: swatch textures, pattern-sheet code is JS and out of scope);
   wordmark SVG sha256 unchanged; the five `ux.js` and four `standard.js` copies identical.
6. **npm test**: baseline 678 tests, 677 pass, 1 skipped. Target: all pass, the same 1 skip (or
   none), the count rises by the new tests. Record the final numbers.
7. **Report** in `VERIFY.md`: preview link (`https://feature-hero-puzzleware.szugar-studio.pages.dev`
   once pushed; the workflow deploys only the Studio for feature branches, so partner AFTER shots
   come from the local servers), branch and commit, the 90-second clicks, paired screenshots, the
   removed/moved/renamed table (section 7), and what could not be verified.
8. Optional checkpoint (from the founder's stored visual-style note in memory, which asks for a
   few sample looks before a new visual direction is rolled out across the sites): after B and C
   merge, put the Home and Create AFTER pairs in front of the founder before F. It does not block D
   and E, because BRIEF-UX pins the direction.

Acceptance: every BRIEF-UX section 7 task passes at both sizes or is listed with the reason;
`npm test` green; lint test green; `VERIFY.md` complete.

Dependencies: all packages; A2 last before the final run.

---

## 6. Tests that will need updating (grep of `studio/tests`, `designers/_template/tests`, `fabric-shop/tests`)

Designer tests live in `designers/_template/tests/` and are copied into both sites by sync (the
template copy skips itself). Line numbers are at `31b6157`.

| File | Lines | What it asserts today | Change | Owner |
|---|---|---|---|---|
| `studio/tests/design-ui.test.mjs` | 118-131 | `<picture class="ed-opening">` with ORBIT stills; CTA `href="#preview">Design a garment`; `hero-alt` "See the collection"; H1 "Clothes that grow with you, piece by piece."; `#chapters` with a collection link | New hero image (ORBIT until H7), `href="#create">Create a look`, "Try a sample brief" `?sample=1#create`, new H1, featured look + "View collection", no `#chapters` | B |
| same | 132 | `#knowledge-credits` text (already in the footer) | Unchanged unless F shortens it; B keeps the id in the footer | B |
| same | 133-134 | tray privacy text word for word (`#refs-privacy`); `#refs-file` `class="sr-only"` input | New one-line photo privacy; `tabindex="-1"` on `#refs-file` | C |
| same | 148-200 | `#tray-slots .slot-img`, `.slot-n` = ["1","2","3"], refs messages | Thumbnails without numbers (`.ref-thumb`); messages kept | C |
| same | 206-237 | intent control `[data-intent=create/edit/options]`, `aria-pressed`, `#ns-input` prefill "Design an original garment from my reference photos."; `[data-pick-piece]` `aria-pressed` | Rewrite: brief field + Create look submits to `#ns-input` (with provider) or the sample path; Pieces in this look selection | C |
| same | 252-298 | `.lc-chip` ["New"], `.lc-pattern` "Pattern: n of 4 pieces drafted" `href="#pattern"`, "How it was designed", `.lc-credit` "Credits and licences", `[data-turn]`, `[data-outline]`, `.lc-hist` | Status text instead of chips; "Patterns ready for n of 4 pieces" `href="#make"`; credits out of the card; turn/outline move to the figure toolbar and View menu; `.lc-hist` -> Your looks | C |
| same | 322-325 | options: "COLUMN is on the figure now", chips ["Option 2","developed"] | Sentence case name; status text | C |
| same | 337-366 | lookbook opened from `#look-card [data-lookbook]` | Keep the hook; label "See lookbook"; shown only after a result | C |
| same | 381-392 | `?look=<id>#preview` keeps `location.hash === "#preview"`, `#preview` at the top | Alias: hash becomes `#create`; Create view shown | C (with B's router) |
| same | 414 | contrast selectors `.dock-h, .tray-vision, .intent-btn, .slot-rm, .lc-label, .lc-chip, .panel-head p` | New selectors of the workspace | C |
| `studio/tests/view-browser.test.mjs` | 88, 104, 189, 203, 236, 388, 414 | clicks `#measure-form button[type=submit]` on the long page | Open `#fit` first (helper `openPanel(page, "fit")`) | C |
| same | 159-227, 453, 494-515 | `#outfit-list [data-remove]`, `[data-edit]`, `.module-name`, `.module-edit`, `#pattern-pick` | Hooks kept in Pieces in this look; `#pattern-pick` inside `#make` (open it first) | C |
| same | 167-170 | "Your outfit is empty: add a piece, or pick a ready-made outfit." and the pattern/kit empty texts | New empty-state copy | C (words from F's deck) |
| same | 450-471, 520-522 | `#bar-status`, `#bar-main` "See it", `#bar-ask`, `#action-bar.action-bar--back`, the fit card "Next" link | Studio has no action bar: assert Ask opens the sheet, focus moves to the input, "Back to where you were" returns focus | C |
| `studio/tests/ux-kit.test.mjs` | 13-19, 28-35, 37, 39-42 | five `ux.js` copies identical; the id list; `#action-bar` after `</main>`; ux-kit CSS reads only `--ux-*` | Ids kept; drop or invert the `#action-bar` assertion for Studio; the new `.ux-sheet` rules use only `--ux-*`, `--head-h`, `--bar-h` | C |
| `studio/tests/collection.test.mjs` | 141 | `href="../?look=<id>#preview">Open in the studio<` | `href="../?look=<id>#create">Try this look<` | B |
| same | 143-145 | "Fashionpedia terms", "Pattern: n of n", `<dl class="ed-brief">`, one `ed-chapter` per look | Inside the closed "How it was designed" on the look page; "Patterns ready for n of n pieces"; index cards counted instead of chapters | B |
| same | 160-166 | `editorial.css` families whitelist (Space Grotesk, Unbounded, Source Code Pro, Avenir Next) | DM Sans only (or the test moves to `home.css` if `editorial.css` is deleted) | B |
| same | 241-279 | homepage chapters `ed-orbit/ed-comet/ed-fault-line`, `#ed-moves` 4 images, `#ed-own a[href="#preview"]`, reduced-motion `ed-motion` | How it works (three frames, one outfit), featured look, "View collection"; keep the reduced-motion check if motion survives | B |
| `studio/tests/agentified.test.mjs` | 427, 429 | assistant instructions sentences | Unchanged unless F edits them; then update in the same commit | F |
| `studio/tests/page-fixes.test.mjs` | 194-195 | `app.js` privacy prose | Unchanged (hero-owned prose); C only moves the visible privacy text | — |
| `fabric-shop/tests/ux.test.mjs` | 54-55 | `--ux-primary: var(--slate-900)`, `--ux-focus: var(--focus)` | New token names from A1 | A1 |
| same | 60-61, 74, 75, 81, 95 | `filters-toggle` attrs; "Filters (1)", "Showing x of y fabrics", "Filters", "Basket and checkout" | Attrs kept; "More filters (1)", "x of y fabrics"/"y fabrics", "More filters", "Bag and checkout" | E |
| same | 26, 30, 35-43 | id lists, ux.js script order, bar after `</main>`, `data-ux-bar-hide`, `#assistant` with `#agent-app` | Keep all ids and the bag bar; add `data-ux-sheet` to `#assistant` without breaking the regex | E |
| `fabric-shop/tests/shop.test.mjs` | 618 | `class="btn btn-quiet action-bar__ask" href="#assistant" data-ux-ask>Ask<` | New Ask markup in the bar or header | E |
| `designers/_template/tests/shop.cases.mjs` | 56 | exact piece key list | Allow `image` + `imageAlt` (both or neither) | D |
| same | 124 | `checkPiece().fits` "Fits any SZUGAR band-D … join (n cm zip)." | Unchanged (agent text kept); new `fitsLine` cases | D |
| `designers/_template/tests/agentified.cases.mjs` | 1103-1160 | band finder `bf-*`, `f-band`, `f-band-hint`, options "Any band" / "Band X (UK …)", `bag-bar-go` "Check out" | Pass unchanged if D keeps the ids and labels (it does) | D |

Not affected (garment or pattern code): the "Choose band" hits in `garments-lower`/`garments-outfit`
tests, "Options" in design-agent/design-spec/design-page and `scripts/tests/set-origins.test.mjs`.
New tests: `studio/tests/base-css.test.mjs` (A1), `studio/tests/views.test.mjs` (B),
`studio/tests/pieces-panel.test.mjs` (C), designer `fitsLine`/arrival cases (D), Remnant chips and
"Add both" cases (E), `scripts/tests/style-rules.test.mjs` (H).

---

## 7. Removed, moved and renamed (to report to the founder)

### Studio

| Change | What |
|---|---|
| Removed | Six-step nav (Measure · Outfit · Design · Patterns · Fabric · Assistant); mobile bar "Step 3 of 5", "Next: Get the pattern", "Steps" and the Steps sheet |
| Removed | Puzzle-piece step badges 1-5 and "?"; eyebrow "PUZZLEWARE · MODULAR · REVERSIBLE" and the Puzzleware pill; promise chips; fit-band strip on the hero; homepage chapters, "Puzzleware in four moves", "Design a garment no one has made yet"; footer stamp and motto |
| Removed | Graph-paper background, holo rules, monospace body, tracked capitals, status badges (READY-MADE, BAND B, FITS, TIGHT, API key required) |
| Removed | Intent switch New look / Edit this look / Options (both sets), three dashed photo slots, "Design from my photos", "YOUR REFERENCES", "ON THE FIGURE", duplicate Side 1/2 radios, duplicate Front/Side/Back thumbnails, duplicate "Make the lookbook" |
| Moved | Measure, fit bands, scan, "If your size changes", adjusters, fit statuses -> **Fit to me** |
| Moved | Patterns, engine download, fabric, kit, link to The Remnant Room -> **Make this look** |
| Moved | From the collective -> **Find compatible pieces** (on the selected piece and in the context row) |
| Moved | Hero privacy text, split: photos by Add photos, measurements and scan in Fit to me, provider in Ask settings, designers at the consent card |
| Moved | Look note, Fashionpedia terms, borrowed-photo lines, pattern status -> "How it was designed"; credits -> footer; Still/Sway/Walk, Turn slowly, Outline -> View menu; agent cards, action count, Developer -> "Connected sites" in Ask settings |
| Moved | The assistant -> one **Ask** panel (side panel on desktop, bottom sheet on phones) |
| Added | Brief field "Describe your look", "Try a sample brief", "Create look" / "Edit this look", "Pieces in this look" with Attach / Swap / Reverse / Remove / Undo / Save look / Compare, How it works view, "Sample figure, UK 10" vs "Fitted to your measurements" |
| Renamed | Design a garment -> Create a look; See the collection -> View collection; Clothes that grow with you… -> Design a look. Change how it's worn.; Design and see it on you -> Create a look; Make the lookbook -> See lookbook; Side 1 / Side 2 -> Reverse; Pause -> Pause motion; More views and movement -> View; Your body changes -> If your size changes; Measure -> Fit to me; Patterns -> Make this look; Ask the SZUGAR studio / SZUGAR Studio Assistant -> Ask; Skip to the studio -> Skip to content |
| Collection | Dark theme -> Studio's ivory; kicker, counters, intro note, "Start with ORBIT / Design your own" removed; "See the look" + "Open in the studio" -> "Try this look"; construction notes -> the look page, one sentence each |
| Type | Unbounded, Space Grotesk, Source Code Pro -> DM Sans; wordmark SVG unchanged |

### Pipacs and Kavics

| Change | What |
|---|---|
| Removed | Demo banner (kept in footer and checkout), "SZUGAR ×" eyebrow, "A SZUGAR BRAND EXTENSION", 260 px logo tile and ring light, hero "How the pieces join", Pieces lede, uppercase kind tags, "More/Less" hints, "(fictional)" and "(a made-up place for this demo)" |
| Moved | Fit Standard -> closed "How SZUGAR sizing works" at the end (out of the nav); pronunciation -> About; Find my band -> beside each card's Band select; compatibility -> one line on each card; delivery -> under the bag subtotal; Kind and Finish -> chips and "More filters" |
| Added | Garment image on every card, arrival bar "From your Studio look · Back to my look", per-card fit answer for the visitor's band |
| Renamed | See the pieces -> Browse pieces; Size -> Band; Not sure? Find your band -> Find my band; Details, fit and stock -> Details and stock; SIDE 1 / SIDE 2 -> Reverses to signal red; Review demo order -> Review order |

### The Remnant Room

| Change | What |
|---|---|
| Removed | Roll-rack illustration, "Browse fabrics", eyebrow, lede, hero demo pill, grid background, holo hairlines, slate bands |
| Moved | Shop hours -> Collect option and "Find us"; Fibre, Colour, Width, Good for, Clear filters -> "More filters" on every size; pair explanation -> shown when "Reversible pairs" is on; width and weight -> on the card |
| Changed | Decorative cloth strip -> working quick filter chips; swatch strip -> swatch as the card image; checkout form -> revealed by "Check out" |
| Renamed | Basket -> Bag; Assistant -> Ask; Deadstock & policies -> About and delivery; Filters -> More filters; REVERSIBLE PAIR / DIRECTIONAL -> Reversible pair / One-way design; Skip to the fabrics -> Skip to content |

---

## 8. Risks and what may not be verifiable

- **Hero timing.** Pieces in this look depends on H1-H5. The fallback adapter keeps Attach, Remove
  and Reverse working on today's outfit actions; Swap, Undo, Compare and the gather edits appear
  when the hero work lands. H reports which were live.
- **Shared Studio files.** B and C both edit `studio/index.html`, `studio/styles.css` and
  `design-ui.test.mjs`; the region markers and "B merges first, C rebases" keep conflicts small.
  Nobody else touches those regions.
- **ux.js change** touches five files on three sites at once; C makes it one commit and the
  ux-kit test guards identity.
- **Piece renders** for the designer cards need the Studio preview in headless Chromium; pieces that
  cannot render keep the face-strip fallback, and H lists them.
- **Not verifiable in this container:** the real on-screen keyboard on a phone (stand-in: reduced
  viewport height), screen-reader output (no assistive technology installed), live AI creation
  without a provider key, and the deployed partner sites for a feature branch (the workflow deploys
  only the Studio preview).

Memory used: the stored project note (the monospace body face came from the founder's 2022 report
look, which BRIEF-UX permits replacing) and the stored visual-style note (one accent per look; show
a few looks for approval before rolling a new direction across the sites), reflected in decision 7
and H task 8.
