# Puzzleware idea, brand guide revision and style inventory

Prepared 3 Dec 2026 for the BRIEF-UX redesign (scratch/hero/BRIEF-UX.md, with BRIEF.md §7 for the
palette). This is a read-only analysis: no tracked file was changed.

Sources:

- Three university documents, uploads `e0ca1fbd` (2022 business report), `7f69227e` (Nov 2022
  concept development report) and `b7b56bf8` (Feb 2023 contextual essay). They were read in full
  as text with pdftotext, and fonts were listed with pdffonts.
- `docs/brand.md`, plus every tracked CSS, HTML and JS file of `studio/`, `designers/_template`,
  `designers/pipacs`, `designers/kavics` and `fabric-shop/`. `runtime/`, `tests/` and `vendor/`
  were excluded from the inventory. Branch `feature/hero-puzzleware` at `31b6157` differs from
  main only in the deploy workflow, so the line numbers hold for both.

Method: the Impeccable `typeset` and `distill` playbooks. A redesign replaces the incumbent world
rather than polishing it. BRIEF-UX §5 and BRIEF §7 pin the direction whole (one family such as DM
Sans, warm ivory, near-black, restrained silver, the garment first), so no concept roll is needed.
The detector (`impeccable detect --scope type`) was blocked by the session's permission
classifier. The grep inventory in Part 3 replaces it as the mechanical scan.

Personal details from the documents (name, student number, biography, consumer personas) are
deliberately left out.

---

## Part 1. The Puzzleware idea, in plain words (from the reports)

**What it is.** SZUGAR makes clothes from separate, matching pieces that join together. A bodice
takes sleeves. A trouser or shorts base takes legs. A skirt base takes extensions. The 2022
product list is: bodice; short or long sleeves; trousers base with short or long legs; dress
base; skirt base with short or long lengths. The pieces join with zips and snap fastenings. The
first prototypes used hook and eye, which was dropped as too heavy and slow. The goal is "mix
and match": a buyer builds a small personal capsule wardrobe and gets several outfits out of a
few pieces. The manifesto's figure is at least six outfits from one set, and at least two looks
from any one piece.

1. **Modules.** Pieces attach and detach. Detaching changes the garment for the weather,
   travel, or the occasion (work to evening). In the reports' research, older testers valued
   the detachable legs and sleeves for changing weather. The MVP was a pair of trousers that
   became shorts, with detachable legs and sleeves.
2. **Reversibility.** Every piece is double-sided, so one piece gives two faces. In the web
   language this is a statement face on side 1 and a matte plain on side 2. Reversing is a
   styling change, not a new garment.
3. **Room to grow ("sizable").** Clothes should keep fitting as a body changes: weight gain or
   loss, pregnancy, the years. Research respondents wanted good quality, long life and
   flexibility together. The first A/B/C size idea (covering roughly UK 4 to 18/20) was never
   solved, and the reports say so. Today's site replaces it with the Fit Standard (bands A to F,
   or made to measure), and the honesty carries over: show what is solved.
4. **Zero waste and remnants.** The reports describe zero-waste pattern cutting, buying
   deadstock (a named supplier) instead of new cloth, avoiding mesh so garments recycle, and
   natural or traceable fibres. Leftover trims become small charity goods such as tote bags,
   purses and fruit bags. Making is local, made to order and fairly paid. The Remnant Room is
   this idea as a shop.
5. **The customer co-designs.** Customers set their own measurements, build an avatar and see the
   garment on it before ordering. Body scanning by phone was planned for year 5, explicitly to
   include bodies that standard sizes leave out. Customers choose fabrics and assemble their own
   looks. DIY flat patterns and kits (pattern, zips, buttons, deadstock cloth) serve people who
   want to make the pieces themselves, and workshops teach assembly and pattern cutting. Shops
   were to offer "shop by style, not by trend", with search by style and filters.
6. **A collective on one standard.** Independent designers sell their own aesthetics under one
   shared garment-making and pattern-cutting system, so pieces from different designers still
   join. Each brand extension was to get its own variant of the SZUGAR logo: the same symbol,
   restyled. Pipacs and Kavics are this idea, and their monogram variants come straight from it.
7. **Longevity.** The clothes are meant to be timeless and seasonless ("style-driven, not
   trend-driven"). Wearing them many ways builds attachment, which keeps them out of landfill.
   The reports plan repairs (a zip replacement is the example), upcycling workshops, a
   resale platform, and fabrics that are easy to clean and recycle. They also flag a practical
   risk: one half of a pair (a leg or a sleeve) gets lost. Their answer is a labelled storage bag
   for each piece.
8. **"Enough", and technology that serves.** The 2023 essay argues against overconsumption and
   against marketing that uses personal data to manufacture desire. The brand line is "less is
   more, just enough". On the website this means agents serve the visitor and never push a sale:
   no urgency tricks, plain honesty about what is a demo or a concept. `docs/brand.md` already
   says this (line 22) and it must stay.

**Turning this into benefits where they are used** (BRIEF-UX §6). Cut the long explanations from
the homepage and say each idea at the moment it matters. Example lines in brand voice:

| Moment | One line instead of a paragraph |
|---|---|
| Reversing a piece for the first time | "Same wrap, second face." |
| Attaching the wrap | "Zips onto the skirt base at the waist." |
| Removing it | "Back to the mini. The wrap is in Pieces in this look." |
| Choosing a fit band | "Fit bands let a piece follow you as your size changes." |
| An incompatible piece | "This extension fits a different waist zip." |
| Fabric card, reversible pair | "Statement face and matte plain, similar weight." |
| Partner piece with a Studio look loaded | "Fits your skirt base (waist zip, band C)." |

**The report-era visual identity** (what the founder permits replacing). The concept report is
set in Synthemesc for headings and Source Code Pro for body, with Bungee, Turnip and Broadway as
display faces. Its palette is charcoal and gold with parchment and oxblood, and its imagery is
70s, folk and patchwork. The logo story in the reports covers the 2017 to 2019 letter studies,
the 2020 digital logo built from the G, Z and U, its gold colouring and gold inline, full and
stacked versions, and a DoFF collection variant. The web Chrome line later replaced the
parchment look, but **Source Code Pro (body), tiny tracked uppercase labels and the gold rule
beside the wordmark are what remains of the report-era treatment**. These, together with the
Chrome-line decoration (grid ground, holo hairlines, chrome gradients, LED lines, puzzle step
badges), are what BRIEF-UX asks to remove. The ideas above all stay.

Items 1 to 8 match the user's memory note on the brand concept (`project_szugar_brand.md`): the
DoFF collection, zips and snaps instead of hook and eye, the unsolved A/B/C sizing, Synthemesc
and Source Code Pro, and the essay's stance on AI marketing. All were re-checked against the PDFs
here.

---

## Part 2. `docs/brand.md`: what it says now, and the proposed revision

### 2.1 What it says now (302 lines, the "Chrome line")

| Lines | Section | Gist | Status under BRIEF-UX |
|---|---|---|---|
| 1–18 | Intro | The Chrome line replaced the retro print look. Concept unchanged. Aesthetic: mirror silver, poured chrome, holo film on cool pearl-grey grounds. Editorial frame (near-black, warm white). | Replace the aesthetic paragraph. Keep the concept list (line 8–10). |
| 20–25 | Voice | Honest, calm, sentence case, no urgency, agents never push a sale. | **Keep**, and add the copy rules and shared control labels. |
| 27–47 | Logo and marks | Wordmark SVG, rasters, monogram, favicons, puzzle-piece mask. "STUDIO" lockup in Source Code Pro uppercase .3em after a 2 px gold rule. Logo plate with steel and gold rings. Hero stamp. | Keep the files untouched. Rewrite the lockup in sentence case DM Sans with no gold rule. Retire the puzzle-piece mask and the hero stamp. Keep the plate only if a dark band survives. |
| 49–92 | Colour | Cool pearl ground `#EEF0F2` with a 1 px grid, graphite, ice LED `#7FD8E6`, ice-ink `#0B6477` links, gold, chrome and holo gradients. Per-site LEDs. Assistant runtime vars. | **Replace** with warm ivory, near-black and restrained silver (2.3). |
| 94–105 | Type | Unbounded 500/700 display; Space Grotesk 500/600 uppercase labels .12em; Source Code Pro body. | **Replace** with DM Sans only. |
| 107–114 | Grounds and surfaces | 28 px technical grid, radial studio light, blurred masthead with holo line, panels with holo top hairline, accent bars, dark cards, hero ring light. | **Replace**: plain ivory, flat, no ornament. |
| 116–130 | Components | Graphite pill with LED line, chips uppercase Space Grotesk, dark chips with a glowing dot, step badges (puzzle mask + numeral), dashed boxes, assistant in Source Code Pro, status badge, "In the studio" scope note. | Rewrite (2.3 §8). Keep the honesty rule (line 130). |
| 132–171 | Prints and 3D preview | thorn, flow, chrome, holo, plain; face naming; studio colours; material rules; design-spec vocabulary. | **Keep** (garment domain, not interface). Add the stage-field rule for silver. |
| 173–208 | Editorial pages | Near-black frame `#0E0F12`, one colour field per look, Unbounded look names, Space Grotesk display, Source Code Pro labels letter-spaced .1–.18em, 12-column grid, motion. | Rework: collection on ivory, image + name + "Try this look", no numbering, DM Sans. Keep the motion rules and reduced-motion support. |
| 210–225 | Stills | Rendered WebP stills, budgets, how to re-render. | **Keep** (update field colours if the stage changes). |
| 227–257 | Designer shops | Template plus four site files, tokens, Pipacs/Kavics table (Unbounded vs Space Grotesk headings, chrome or holo monogram fills, signal-red rule vs holo hairline), swatch images. | Rewrite the tokens and type. Keep the sync workflow. Each partner keeps its name, imagery and one accent. |
| 259–276 | The Remnant Room | Pearl-grey 32 px grid, slate masthead, Space Grotesk headings, system-sans body, holo hairline, SVG roll rack hero, decorative cloth strip, "Directional" badges. | Rewrite: lead with browsing, DM Sans, ivory, badges become text. |
| 278–290 | One cloth language | Mapping of studio prints to shop fabrics. | **Keep.** |
| 292–302 | Accessibility | 4.5:1 text, 12 px floor, 44 px targets, focus, scroll padding, "Steps" sheet below 820 px, dark mode. | Keep and raise: 14 px UI floor, keyboard and Back rules, drop the Steps sheet. |

### 2.2 Proposed revised outline ("Studio line", December 2026)

The heading levels below are the proposed `docs/brand.md` structure. Inside each heading is what
the section should say, as a draft the builder can tighten.

#### 1. SZUGAR web brand: the studio line
- One paragraph on what changed and why. On 3 Dec 2026 the founder asked for a composed,
  inviting fashion-studio interface: the garment first, the next action second. This replaces
  the Chrome line's interface look (grid, holo, chrome, LED, tracked labels, mono body). The
  garments may stay futuristic. The concept list stays word for word (the current line 8–10).
- Source of the idea: the 2022 to 2023 university reports. Typography, colour and composition
  are free to change. The wordmark is fixed.

#### 2. Principles (new, short)
1. The garment first, the next action second. One primary action per screen.
2. Visitors pick an intention (create, see Puzzleware work, browse the collection) and go
   straight into it. Back behaves predictably.
3. Group each object with its actions by proximity. Use spacing, not boxes, badges or frames.
4. Show a capability when it becomes useful (Fit to me, Make this look, Find compatible
   pieces), not before.
5. Every visible line must help someone choose, act, understand a result or recover. Say a
   benefit where it applies; never repeat an explanation.
6. Check the real screenshots at 390×844 and 1440×900 before calling a screen done.

#### 3. Voice and labels
- Keep the current Voice section (honest, calm, British English, sentence case everywhere,
  agents serve the visitor, no urgency tricks).
- **One label set shared by the interface and the agents** (site-actions, hocon and
  agent-manifest copy use the same words):
  - Studio entry: Create a look · Try a sample brief · View collection · Try this look.
  - Creator: Describe your look · Add photos · Create look · Edit this look.
  - Pieces: Pieces in this look · Attach · Swap · Reverse · Remove · Undo · Save look.
  - Disclosures: Fit to me · Make this look · Find compatible pieces.
  - Partner shops: Browse pieces · Back to your look.
- **One way to ask**: a single "Ask" control on every site opens the assistant, titled "Ask
  SZUGAR" (or "Ask Pipacs" and so on). Retire "Assistant", "Steps" and "Design" as competing
  entry labels.
- Name links by their destination: "See compatible pieces", "Fit to my measurements", "How this
  wrap attaches". Never "Learn more" or "Read more".
- The demo and concept honesty rules stay (the current line 130): the demo-shop status sits in
  one place per site and at checkout. Concept and fitted results are labelled as such.

#### 4. Logo and marks (files unchanged)
- The file table stays (2.4 lists the exact assets). Never redraw, recolour, stretch or re-type
  the wordmark. The wordmark's own lettering is the brand's distinctive type, and DM Sans never
  imitates it.
- Lockup: the wordmark, then "Studio" (or the partner's name) in DM Sans 500, 15–16 px, sentence
  case, `--ink-2`, with no gold rule and no tracking. The header shows the wordmark at about
  40–48 px on desktop and 28–32 px on a phone, so it does not dominate the garment.
- Dark mode: show the wordmark on an ivory plate instead of today's `filter: invert(1)
  hue-rotate(180deg)` (studio/styles.css lines 1353 and 1363). That filter recolours the logo,
  which line 28 of the current guide forbids.
- Retired from pages: `puzzle-piece.svg` step badges and partner icons, the hero stamp
  (`.art-stamp`), and the gold and steel logo-plate rings, unless a dark footer survives. The
  files stay on disk.
- Partner monograms: keep the per-extension variant idea (from the reports). Replace the chrome
  gradient `--mark-fill` with a flat two-tone fill (ink + the site's one accent), keep the gold
  inline overlay, and recheck the favicon at 32 px.

#### 5. Colour
Proposed core tokens. Contrast was computed with the WCAG 2.1 formula for this document.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `--ground` | `#F6F2EA` | Page, warm ivory, flat (no grid, no radial light) | |
| `--ground-2` | `#ECE6DC` | Pale stone: recessed bands, segmented-control tracks, the 3D stage surround | |
| `--surface` | `#FBF9F5` | The few real cards (product, fabric) | |
| `--surface-2` | `#FFFFFF` | Inputs, sheets, dialogs | |
| `--ink` | `#17161A` | Near-black: text, headings, primary buttons | 16.13 on ground, 14.51 on ground-2, 18.01 on white |
| `--ink-2` | `#47443F` | Secondary text | 8.68 / 7.81 |
| `--ink-3` | `#635E57` | Hints, captions | 5.75 / 5.18 |
| `--line` | `#DCD5C9` | Hairline dividers (decor only) | 1.31 |
| `--line-strong` | `#8A8378` | Control borders | 3.36 on ground, 3.02 on ground-2, 3.75 on white |
| `--on-ink` | `#F6F2EA` | Text on near-black buttons | 16.13 |
| `--silver` | `#A7ABB0` | Restrained silver: the selected-piece ring on the figure, a fine rule, the active swatch ring. **Never text, never a fill behind text** | 2.07 on ground (decor only) |
| `--silver-ink` | `#5B6067` | Cool grey text where a silver tone must be readable (e.g. "Side 2 · matte") | 5.68 / 5.11 |
| `--ok` | `#1E6B4A` | Success text | 5.77 |
| `--warn` | `#805300` | Warning text | 5.96 |
| `--error` | `#B3122B` | Errors | 6.19 |

- **One accent per site, and one accent per look.** Studio has no colour accent: ink and silver
  only. Pipacs uses poppy `#B3122B` (6.19 on ivory, white on it 6.91). Kavics uses iris
  `#4A4270` (8.16, white 9.11). The Remnant Room uses slate `#2C3A45` (10.46, ivory on it
  10.46). The accent is used only for the primary action and the active state of its site.
- Focus: a 2 px `--ink` outline, a 2 px offset and a 4 px ivory halo, so it shows on photos and
  swatches. On ink: an ivory outline.
- Retired: `--ice`, `--ice-ink`, `--ice-soft`, `--graphite*`, `--on-dark*`, `--gold` (except
  inside the logo), `--chrome`, `--holo-line`, `--site-led` and `--led`, `--grid-line`,
  `--signal` as an accent (it remains only as `--error` and as Pipacs's accent).
- **Garments need tonal separation** (BRIEF §7). Silver must not sit on ivory alone. The 3D stage
  and the stills use a mid warm-grey field (start near `#CFC9BF` to `#B9B2A7` and check by eye).
  Matte-grey preview first, then silver.
- Dark mode (the studio supports it): ground `#141312`, surface `#1D1C1A`, ink `#F2EEE7`
  (16.05), ink-2 `#C9C3B9` (10.60), ink-3 `#A39D93` (6.89), line-strong `#7D776E` (4.19). The
  stage and the stills stay as pictures.
- Assistant runtime: `--ns-primary` `#17161A` and `--ns-font` DM Sans, set from the page. Never
  edit `runtime/`. `agent-manifest.json theme.primary` becomes `#17161A` (Studio) or the site
  accent.

#### 6. Type: one family, DM Sans
- Files, self-hosted and copied byte for byte from `@fontsource/dm-sans@5.1.0` `files/`:
  `dm-sans-latin-{400,500,600}-{normal,italic}.woff2` (six files, about 14–15 KB each) plus
  `OFL-DMSans.txt` (the package LICENSE, SIL OFL 1.1, no Reserved Font Name). Put them in
  `studio/fonts/`, `designers/_template/fonts/` (synced to both shops) and `fabric-shop/fonts/`.
  Preload 400 normal only. Use `font-display: swap` with a metric-matched system fallback.
- One token, `--font: "DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.
  Alias the old names to it during migration (`--display`, `--accent-font`, `--mono`, `--sans`,
  `--serif`, `--body`, `--ed-disp`, `--ed-name`, `--ed-label`), then delete them.
- Role scale. Five steps; weight and space carry the hierarchy, not caps:

| Role | Size (phone → desktop) | Weight | Line height | Tracking |
|---|---|---|---|---|
| Display (hero line, look name on its own page) | clamp(1.75rem, 4.5vw, 3rem) | 500 | 1.1 | -0.02em |
| Heading (section, view title) | clamp(1.375rem, 2.6vw, 1.75rem) | 600 | 1.2 | -0.01em |
| Subheading (piece name, card title) | 1.0625–1.125rem | 600 | 1.3 | 0 |
| Body, controls, form fields | 1rem (16 px) | 400 (controls 500) | 1.5–1.55 | 0 |
| Small (captions, hints, metadata) | 0.875rem (14 px) | 400 | 1.45 | 0 |

- Rules: sentence case everywhere, including buttons, nav and chips. No `text-transform:
  uppercase` and no positive letter-spacing in the interface. Look names are styled as words
  ("Orbit"), never ORBIT. Floor of 14 px for interface text; 13 px only for legal fine print.
  Prose stays within 45–75ch. `text-wrap: balance` on headings, `pretty` on body. At 390 px a
  heading may take at most two lines on the first screen. Use tabular figures for prices,
  measurements and order numbers (`font-variant-numeric: tabular-nums`; check DM Sans's tnum
  feature renders, otherwise right-align the figures). Italic is for one-line look notes only.
- No monospace anywhere in the interface: body, chips, captions, order numbers and pattern-view
  labels all use DM Sans. Downloadable pattern and print SVG keep Helvetica/Arial (drafting.js),
  because that is the printed sheet, not the page.
- An editorial display face is deferred. BRIEF-UX §5 says to try the working interface with one
  family first. If one is added later, it is used for look names only and documented here.

#### 7. Layout, grounds and surfaces
- Plain ivory page. No grid, no radial "studio light", no holo or chrome hairlines, no ring light,
  no colour frames around images. Flat surfaces. One soft shadow token for sheets and dialogs
  only.
- Spacing: one scale (4, 8, 12, 16, 24, 32, 48, 64). Related items sit 8–12 apart, separate
  groups 24–48 apart.
- Phone: the hero image takes about 55–62svh, so "Create a look" and "Try a sample brief" are
  visible together at 390×844 without scrolling. Respect `env(safe-area-inset-bottom)`. A sticky
  bar or the on-screen keyboard must never cover the next action; ux.js already sets `--bar-h`.
- Cards only for repeatable items (a product, a fabric, a look in the collection). Panels for the
  creator's workspace sections lose their frame and use space and a heading instead.
- Radius: 8 px for controls and images, 12 px for cards and sheets, pills only for buttons and
  filter chips.

#### 8. Components
- **Primary button**: an `--ink` pill (site accent on partner sites), `--on-ink` text, DM Sans
  500 16 px, at least 48 px tall. No LED line, no inset highlight. One per screen.
- **Secondary**: a 1 px `--ink` outline pill, or a text link with an underline at a 4 px offset.
- **Links**: `--ink`, underlined. Visited state not styled.
- **Pieces in this look**: a list of piece names (subheading weight) with the face in small text
  ("Silver · side 1"). Selecting a piece shows only its actions (Attach, Swap, Reverse, Remove)
  beside the figure. The selection shows as a silver ring on the figure and an ink outline in
  the list.
- **Filter chips** (Remnant Room, collection): sentence case, 40–44 px, a 1 px `--line-strong`
  outline; selected means ink fill with ivory text.
- **Status and facts are text, not badges**: "Reversible pair · Directional" as one small line in
  the card body. Fit results are a sentence with an icon ("Fits band C", "A little loose at the
  hip"), keeping the ok/warn/error colours.
- **Retired**: step badges and numerals (`.step-no`), eyebrows and eyebrow tags, the "Puzzleware"
  LED chip, `.tag-band`/`.tag-kept`/`.lc-chip` uppercase tags, accent bars on cards, dark fit and
  bands cards, `.ed-num` "Look 01" numbering, "01–04" move numerals, dashed decorative boxes
  (keep one dashed drop zone for "Add photos").
- **Swatches**: keep the 44 px circles, selected = a 2 px ink ring with a check.
- **Forms**: label above, hint below, DM Sans 16 px (no iOS zoom). Photo privacy text sits beside
  "Add photos". Provider settings appear where the visitor connects an AI provider.
- **Assistant**: inside `#agent-app` everything is DM Sans 16 px, controls at least 44 px, and the
  status badge reads as a plain sentence.

#### 9. Garment imagery, prints and the 3D stage (keep the current lines 132–171)
- Add: the stage field (5) and "matte grey first, then silver".
- One metallic or accent finish per look, never the whole outfit. This is already the rule, and
  it matches the founder's "sculpted shapes, luxe fabrics" feedback note in memory.

#### 10. Collection and stills (rework the current lines 173–225)
- The collection is its own view: image, name and "Try this look". Construction details live
  inside each look. On the landing page, show one featured look and a "View collection" link.
- Collection pages move from the near-black frame to ivory, use DM Sans and drop the kicker and
  number rows. Keep the reveal motion and reduced-motion support. Keep the still budgets and the
  re-render steps.

#### 11. The collective sites
- **Designer template**: the same tokens and type as the studio. A theme sets only `--accent`
  (plus hover), `--mark-fill` and imagery. Remove `--display` and `--accent-font` overrides, so
  Kavics no longer switches to Space Grotesk. First screen: identity, then "Browse pieces".
  Each product shows image, name, price and, when a Studio look is present, "Fits your …". The
  full Fit Standard sits behind a descriptive link. Measuring help appears at band choice;
  delivery and returns at the order step.
- **Pipacs**: poppy accent; drop the signal-red rule under the header, the h2 tick and the
  chrome bezel. **Kavics**: iris accent; drop the extra tracking overrides.
- **The Remnant Room**: lead with search and swatches. Keep frequent filters visible and
  specialised ones behind "More filters". The pairing explanation appears when the reversible
  pairs filter is chosen; cutting, postage and collection appear at those decisions. DM Sans
  replaces Space Grotesk and the system-sans body. The slate accent replaces the slate masthead
  and footer bands. The hero roll rack and the decorative cloth strip give way to real fabric
  results.
- Shared ux-kit (`js/ux.js` plus its CSS block) stays byte-identical on every site.

#### 12. Accessibility (keep the current lines 292–302, with these changes)
- 14 px interface floor (was 12). Contrast measured on the real background, including images.
- Keyboard: every view reachable by Tab, with visible focus; Back returns to the previous view and
  restores the look; Esc closes sheets.
- Drop the "Steps" sheet and the six step links. Recalculate `scroll-padding-top` for the new
  header.
- Check for horizontal scroll at 320, 390 and 768 px. Reduced motion and dark mode as today.

#### 13. Retired in this release (one list, for future reviewers)
- Fonts: Unbounded, Space Grotesk, Source Code Pro (and their OFL files).
- Decoration: the technical grid ground, radial studio light, holo hairlines, chrome gradients
  in the UI, LED lines and dots, the ice accent, the gold rule in the lockup, puzzle-piece step
  badges, decorative numbering, uppercase tracked labels, dark promo cards, the hero ring light.

### 2.3 Wordmark and marks: exact assets the build must keep

| Asset | Path(s) | Kind | Where used | sha256 (first 16) |
|---|---|---|---|---|
| **Web wordmark** | `studio/brand/szugar-wordmark.svg` (1400×509) | Hand-traced SVG paths: charcoal `#303030` letterforms, gold gradient inline (`#d2b385` → `#906c48`) with a glitter pattern. **Not a font**: no text element carries the lettering. | `studio/index.html:30` (header `.wordmark`), `:549` (`.signoff-wordmark`), `scripts/collection-template.html:27` (`.ed-brand`, copied into all 7 `studio/collection/*.html`) | `d737ebce308470fd` |
| Raster originals | `studio/brand/szugar-wordmark.webp`, `szugar-wordmark-700.webp`, `szugar-wordmark-700.png` | Photo-textured raster | Print and social only | `27248677…`, `30e27dde…`, `730c6e16…` |
| Monogram (heart-shaped S) | `studio/brand/szugar-mark.svg`; raster `szugar-mark-gold.webp` | SVG / WebP | Footer plate `studio/index.html:558`, assistant agent icon `studio/styles.css:716` | `dd4c3731c7da8292`, `36038a263f2b80bc` |
| Partner monogram | `designers/_template/brand/szugar-mark.webp` (same bytes as `szugar-mark-gold.webp`) + `szugar-mark-inline.webp`, synced to `designers/{pipacs,kavics}/brand/` by `designers/sync.mjs:30` | CSS mask filled with `--mark-fill` + inline overlay (`designers/_template/styles.css:106–125`) | Header `.mark--small`, hero `.mark--hero` (`designers/_template/index.html:23,39`) | `36038a26…`, `783794ef…` |
| Favicons | `studio/brand/favicon-64.png`, `apple-touch-icon.png`; `designers/{pipacs,kavics}/brand/favicon.png`; `fabric-shop/favicon.svg` (bobbin, not SZUGAR) | PNG / SVG | `<link rel=icon>` | `91174df6…`, `ff54669a…`, `3fbd879f…`, `de1044a6…`, `20b22981…` |
| Retired, kept on disk | `studio/brand/szugar-mark-print.webp`, `studio/brand/puzzle-piece.svg` (mask for `.step-no` `studio/styles.css:272` and agent icons `:713`) | | Remove the CSS references only | |
| Master source (not in repo) | upload `e9479fca-szugar_logo_blackandgold.ai` | Illustrator | Reference only | |

The partner lockups "SZUGAR × Pipacs" and "SZUGAR × Kavics" (`designers/_template/index.html:24`,
`.brand-name`) and "The Remnant Room" (`fabric-shop/index.html:33`) are **typeset text, not the
logo**. They move to DM Sans. Build check: after the redesign, the sha256 values above must be
unchanged, and `studio/tests/collection.test.mjs:64–65` must still find the wordmark with
`alt="SZUGAR"`.

---

## Part 3. Style inventory: every file that sets fonts, colours, tracking, uppercase, mono, badges or grids

Line numbers are on `feature/hero-puzzleware` at `31b6157`. "Synced" means a generated copy:
change `designers/_template` and run `node designers/sync.mjs`, never the copies.

### 3.1 Studio (`studio/`)

**`studio/styles.css`** (1363 lines, the main file)

- Font notes and `@font-face`: lines 5–9 (comment), 11–18 (Unbounded 500/700, Space Grotesk
  500/600, Source Code Pro 400/400i/500/600).
- Colour tokens in `:root`, lines 29–97:
  - grounds 33–36, ink 39–41, line 44–45, graphite and on-dark 48–51, ice and signal 54–59;
  - decor `--gold` 62, `--chrome` 63, `--holo-line` 64;
  - accent, ok, warn and bad 67–71; radius and shadow 73–75;
  - font tokens 77–81 (`--display`, `--accent-font`, `--mono`, `--serif`, `--sans`);
  - assistant vars 84–85; ux-kit tokens 88–96.
- Dark mode: 1311–1363. Tokens at 1322–1329 and 1334–1341. The grid again at 1345 and 1357.
  The wordmark invert filter at 1353 and 1363 (to be replaced, see 2.2 §4).
- Grid ground: body 116–125 (radial light + two 1 px gradient layers, 28 px `background-size`
  at 123).
- `font:`/`font-family` uses of `--display`, `--accent-font` or `--mono`: 116, 145, 160, 177,
  193, 195, 214, 234, 237, 238, 271, 289, 292, 304, 324, 333, 373, 380, 406, 417, 435, 438,
  439, 443, 463, 473, 485, 489, 490, 501, 590–592, 611, 669, 694, 696, 706, 727, 729, 750, 758,
  885, 986, 1120, 1122, 1131, 1132, 1136, 1155, 1157, 1159, 1171, 1174, 1176, 1188, 1215, 1235,
  1242, 1271, 1280, 1287, 1289, 1290.
- Hard-coded "Source Code Pro" in the ux-kit block: line 810.
- **Uppercase** (19): 160 `.brand-sub`, 193 `.eyebrow`, 195 `.eyebrow-tag`, 214
  `.opening-name`, 234 `.bands-label`, 435 `.fit-card h3`, 463 `.fit-group-band`, 473
  `.presets-label`, 485 `.tag-kept`, 489 `.tag-band`, 501 `.status`, 590 `.face-side`, 696
  `#agent-app .ns-agents h3`, 810 `.more--card > .more__sum` (ux-kit), 1120
  `.dock-h/.lc-label/.lc-kicker/.lb-kicker`, 1157 `.lc-chip`, 1159 `.lc-shot`, 1188
  `.lc-brief-list dt`, 1287 `.lb-label`.
- **Letter-spacing** (41): 145, 160, 172, 193, 195, 214, 234, 238, 251, 387, 398, 417, 435,
  438, 439, 444, 463, 473, 485, 489, 501, 590, 591, 694, 696, 706, 727, 750, 758, 810, 860,
  885, 1073, 1120, 1155, 1157, 1159, 1188, 1271, 1287, 1289. The positive tracking to remove
  is at .06–.32em; negative display tracking is kept only on large headings.
- **Badges**: step badges 270–273 (puzzle mask + chrome edge, `.step-no`); assistant status
  badge 705–710 and 717–719 (`.ns-llmbadge`, restyle as plain text); puzzle mask on agent icons
  at 713.
- **Decorative numbering**: `.steps-nav li { counter-increment: step }` at 865; `.slot-n` big
  numerals at 1131; `.ref-n` at 1174.
- **Holo and chrome ornaments**: `.inline-rule` 150; `.promise::before` chrome bar 229 and 884;
  `.bands::after` 233; `.panel::before` 258; `.step-no::before` 273; `.fit-card::after` 433;
  the gold rule on `.brand-sub` 160; the footer plate 755–758.
- **Under the 12 px floor today**: `.lb-sig` 11 px at 1289.
- Assistant runtime vars: 609–619 (`--ns-font: var(--mono)` at 611); runtime controls in mono at
  669.

**Other studio files**

- **`studio/css/editorial.css`** (141 lines):
  - tokens 10–24, including `--ed-disp` Space Grotesk 21, `--ed-name` Unbounded 22 and
    `--ed-label` Source Code Pro 23;
  - near-black frame `#0E0F12` at 11 and signal CTA at 17, 87–88;
  - uppercase at 43, 50, 52, 109, 132, 137; letter-spacing at 43–45, 50, 52, 68, 109, 112,
    132, 137;
  - mono labels at 43, 49, 52, 64, 87, 101, 109, 132, 136, 137, 140;
  - sizes under 12 px: `.74rem` at 43, 109, 137; `.72rem` at 132.
- **`studio/js/editorial.js`**: `n2()` zero-padded numbering at 30. "N of M looks" kicker at 31,
  "Look 01" at 40, "Puzzleware in four moves" kicker at 48, move numerals at 51, "Design your
  own" kicker at 53.
- **`scripts/collection-template.html`** (repo root `scripts/`, outputs `studio/collection/*`):
  inline `@font-face` (Unbounded, Space Grotesk, Source Code Pro) at 13–19; wordmark at 27.
- **`scripts/build-collection.mjs`**: `n2` at 18; kicker "NN looks" at 55, "Look NN" at 67,
  "Look NN of NN" at 95.
- **`studio/collection/{index,orbit,comet,meridian,half-moon,fault-line,pleat-static}.html`**
  (generated): inline `@font-face` at 14–18. `style="--f1…;--f2…"` colour fields and `--i`
  stagger. Rebuild with `node scripts/build-collection.mjs`; never edit by hand.
- **`studio/index.html`**:
  - `theme-color` `#EEF0F2` and `#14161A` at 8–9; font preloads (Unbounded 500, Source Code Pro
    400) at 13–14;
  - wordmark and lockup at 30–31; eyebrow and "Puzzleware" tag at 51;
  - step badges at 112, 248, 323, 417, 475 and 510 (`?`); sign-off wordmark at 549; footer
    plate at 558.
- **`studio/agent-manifest.json`**: `theme.primary` `#1C1F25` at 45–46.
- **`studio/fonts/`**: three families and their OFL files; README lines 6–12 list them.
- **`studio/js/ux.js`**: no visual styling. Its "badge" hits (276–285) only read the runtime's
  `.ns-llmbadge`. It is byte-identical on four sites (`studio/tests/ux-kit.test.mjs`), so leave
  it alone unless behaviour changes.
- **`studio/js/standard.js`**: no styling (byte-identical copy of the Fit Standard in
  `designers/{pipacs,kavics}/js/`). Not part of the restyle.
- **`studio/site.js:52`**: a comment about the runtime badge. No styling.
- **Out of scope** (garment or print domain, keep as is):
  - `studio/js/drafting.js` 871, 951, 952, 1208, 1217 and `studio/js/garments/common.js` 1198,
    1241, 1242 (Helvetica on printable pattern SVG);
  - uppercase piece names on pattern sheets in `garments/bodice.js` 778, 1023, 1573, 1633,
    `skirt.js` 907, `sleeve.js` 784, 957, 1153 and `shorts.js` 796 (print convention);
  - `chrome-prints.js` and `preview3d.js` textures and materials.

### 3.2 Designer template and the two shops

- **`designers/_template/styles.css`** (567 lines; synced byte for byte to
  `designers/pipacs/styles.css` and `designers/kavics/styles.css`):
  - header comment 1–8;
  - `@font-face` 10–17 (same three families);
  - `:root` 18–69: colours 21–39, font tokens 40–45 (`--display`, `--body` = Source Code Pro,
    `--accent-font`), decor 49–51 (`--chrome`, `--holo-line`, `--grid-line`), masthead rule 53,
    `--mark-fill` 54, focus `#0B6477` 67.
  - Grid ground: body 80–81.
  - Uppercase: 135 `.brand-sub`, 154 `.h1-szugar`, 164 `.eyebrow`, 246 `.face-side`, 251
    `.kind`, 505 (ux-kit `.more--card`).
  - Letter-spacing: 90, 134, 135, 143, 154, 164, 170, 246, 251, 263, 408, 505.
  - Mono body and controls: 84, 96, 170, 181, 198, 324, 372 (`--ns-font: var(--body)`), 410,
    416, 473, 505.
  - Holo or chrome: `.masthead::after` 129–130, swatches 290 and 300.
  - Monogram mask: 106–125.
  - Swatch textures 275–282 and 290–302: cloth rendering, keep.
  - ux-kit block: 487–542.
- **`designers/_template/index.html`**: `theme-color` `{{THEME}}` at 9; lockup at 23–24
  (`.brand-sub` "a SZUGAR brand extension"); demo banner at 34; `h1-szugar` "SZUGAR ×" at 42;
  hero mark at 39; mark note at 234.
- **`designers/_template/bridge/bag-window.js:77`**: `.reference` uses `var(--display)`.
  Synced.
- **`designers/_template/js/ux.js`**: identical to the studio copy, no styling.
- **`designers/_template/fonts/`**: three families with OFL files. Synced as the whole `fonts`
  directory (`designers/sync.mjs:30`). Replace with the DM Sans files + `OFL-DMSans.txt`.
- **`designers/pipacs/theme.css`** (47 lines):
  - tokens 5–39: poppy `#B3122B` at 14–17, LED `#5E0A17` at 19, `--display` Unbounded at 26,
    `--accent-font` at 27, chrome+red `--mark-fill` at 30, ring-light `--hero-bg` at 33–35,
    3 px rule at 37–38;
  - `.brand-name` 700 at 41; chrome bezel at 43; red h2 tick at 45; footer rule at 47.
- **`designers/kavics/theme.css`** (62 lines):
  - tokens 7–44: iris `#4A4270` at 16–19, lilac LED at 21, `--display` Space Grotesk at 28–31,
    `--accent-font` at 32, `--grid-line` at 33, `--mark-fill` at 38, `--hero-bg` at 41–43;
  - tracking overrides at 47 (`.h1-szugar` mono .3em), 48, 49, 50, 53, 54, 62;
  - display font on chips and table headers at 56–57.
- **`designers/{pipacs,kavics}/index.html`**: `theme-color` at 9 (`#B3122B` / `#4A4270`).
  Generated from the template.
- **`designers/{pipacs,kavics}/agent-manifest.json`**: `theme.primary` at 41–42. Generated from
  `js/catalogue.js` `themePrimary` (`designers/pipacs/js/catalogue.js:22`) by `sync.mjs` 71
  and 121.

### 3.3 The Remnant Room (`fabric-shop/`)

- **`fabric-shop/styles.css`** (824 lines):
  - `@font-face` Space Grotesk 500/600 at 2–3;
  - `:root` 4–49: grounds and slate 8–14, ink 15–17, lines 18–19, ice accent 20, focus 22,
    ice-soft 23, status 24–27, chrome and holo 29–30, `--display` Space Grotesk at 35, `--sans`
    system at 36, ux tokens 42–48;
  - grid ground: body 63–71 (32 px at 70).
  - Uppercase: 171 `.eyebrow`, 327 `.badge`, 363 `.facts dt`, 748 (ux-kit).
  - Letter-spacing: 75, 115, 171, 327, 342, 363, 748.
  - **Badges**: `.badges` and `.badge` 325–333 (`.badge-dir` "↑", `.badge-pair` "⇄"), the
    line-clamp tied to badges at 356.
  - Holo: masthead hairline 109–110, footer `border-image` 701.
  - Monospace: order number at 558; ux-kit at 748.
  - Display-font uses: 63, 75, 115, 171, 197, 327, 342, 350, 519, 610.
  - Swatch textures 404–486: cloth rendering, keep, though the patterns could be simplified.
  - Select arrow gradient 240–243: functional, keep.
  - ux-kit block: 730–785.
- **`fabric-shop/index.html`**:
  - `theme-color` `#18222B` at 8; preload Space Grotesk 600 at 10;
  - brand name at 33; eyebrow at 52; demo notice at 56;
  - hero SVG roll rack at 59–118, with an inline `style="font-family: var(--display)"` at
    117 and the ice thread `#7FD8E6` at 113;
  - cloth strip with inline `--c` colours at 120–126; demo tags at 191, 217, 228, 234, 235;
    footer demo line at 281.
- **`fabric-shop/js/shop.js`**: badges built at 1122 and 1131–1134 (Reversible pair,
  Directional, Stretch); comment at 1162; `titleCase` at 893 is fine.
- **`fabric-shop/bridge/basket-window.js:74`**: `.reference` uses `var(--display)` 700.
- **`fabric-shop/agent-manifest.json:40–41`**: `theme.primary` `#18222B`.
- **`fabric-shop/fonts/`**: Space Grotesk + OFL; README.

### 3.4 Constraints the build must respect

1. **ux-kit identity.** `js/ux.js` must stay byte-identical in `studio/`,
   `designers/_template/` (two synced copies) and `fabric-shop/`. The CSS block "ux-kit
   (shared …)" to "/* ux-kit end */" must stay identical in `studio/styles.css` 792–847,
   `designers/_template/styles.css` 487–542 and `fabric-shop/styles.css` 730–785. Tests:
   `studio/tests/ux-kit.test.mjs` 13–17 and 40–41, and `fabric-shop/tests/ux.test.mjs`. Change
   `.more--card > .more__sum` (the hard-coded Source Code Pro uppercase) in all three at once,
   preferably to `font: 600 1rem/1.3 inherit` in sentence case.
2. **Collection test whitelist.** `studio/tests/collection.test.mjs:160–167` forbids
   `@font-face` in `editorial.css` and allows only Space Grotesk, Unbounded, Source Code Pro and
   Avenir Next as families. Update it to DM Sans. The collection template's inline `@font-face`
   must point at the DM Sans files, then rebuild the 7 pages.
3. **Sync.** Edit only `designers/_template/*` and the four site-owned files (`js/catalogue.js`,
   `theme.css`, `brand/favicon.png`, `README.md`), then run `node designers/sync.mjs`. The
   `fonts` directory is copied whole, so remove the old font files from the template.
4. **Licences.** Ship `OFL-DMSans.txt` beside the woff2 files on every site. Rewrite
   `studio/fonts/README.md` and `fabric-shop/fonts/README.md` (package `@fontsource/dm-sans@5.1.0`,
   no Reserved Font Name). Remove the three old OFL files with their fonts. Also update the font
   lines in `README.md`, `PLAN.md`, `designers/{pipacs,kavics}/README.md`, `fabric-shop/README.md`
   and `docs/brand.md`.
5. **`theme-color` and `theme.primary`.** Update in `studio/index.html` 8–9,
   `fabric-shop/index.html` 8, each shop's `js/catalogue.js` `themePrimary` (it drives the
   template's `{{THEME}}` and the manifest), and `studio/agent-manifest.json`,
   `fabric-shop/agent-manifest.json`
   (`fabric-shop/bridge/agent-manifest.json` has no theme).
6. **Never edit `runtime/`.** Style the assistant through `--ns-*` variables and `#agent-app`
   selectors in each site's stylesheet.
7. **Out of scope**: 3D materials and prints, pattern-sheet typography and the garment swatch
   images.

### 3.5 Token replacement map

| Old token(s) | Where | New |
|---|---|---|
| `--ground #EEF0F2`, `--bg #EEF0F2/#F1F2F4/#EFEEF2`, fabric `--ground #ECEEF0` | studio 33; template 21; pipacs 6; kavics 8; fabric 8 | `--ground #F6F2EA` |
| `--ground-2 #E2E5E9`, `--bg-2`, fabric `--ground-2 #E1E5E9` | studio 34; template 22; pipacs 7; kavics 9; fabric 9 | `--ground-2 #ECE6DC` |
| `--surface #F8F9FA`, `--panel`, fabric `--card #FAFBFC` | studio 35; template 23; pipacs 8; kavics 10; fabric 10 | `--surface #FBF9F5` |
| `--surface-2 #FFFFFF`, `--field` | studio 36; template 24 | `--surface-2 #FFFFFF` |
| `--ink #14171C`, kavics `#1D1B29`, fabric `#18222B`; `--heading` | studio 39; template 25; kavics 11, 13; fabric 15 | `--ink #17161A` (drop `--heading`) |
| `--ink-2 #3D434C` (`#3E3B52`, `#3F4A55`) | studio 40; template 26; kavics 12; fabric 16 | `--ink-2 #47443F` |
| `--ink-3 #565D67` / `#535C66` | studio 41; fabric 17 | `--ink-3 #635E57` |
| `--line #C6CBD2` (`#D6D2E0`, `#CDD3DA`) | studio 44; template 27; kavics 14; fabric 18 | `--line #DCD5C9` |
| `--line-strong #737B86` (`#6E6A80`), fabric `--line-2 #727C87` | studio 45; template 28; kavics 15; fabric 19 | `--line-strong #8A8378` |
| `--graphite #1C1F25`, `--graphite-2`, `--primary #1C1F25` (studio/template), fabric `--slate-900/800` | studio 48–49; template 29–30; fabric 11–12 | `--ink` for Studio primary; partners `--accent` |
| `--on-dark`, `--on-dark-2`, `--on-slate*`, `--banner-ink` | studio 50–51; template 37; fabric 13–14 | `--on-ink #F6F2EA` |
| `--ice`, `--ice-ink`, `--ice-soft`, `--accent #0B6477`, `--accent-soft`, `--led`, `--site-led`, fabric `--accent #7FD8E6`, `--accent-ink`, `--focus` | studio 54–56, 59, 67–68; template 31–34, 67; fabric 20–23 | Retire. Links and focus use `--ink`; selected = `--ground-2` + ink outline |
| `--signal`, `--signal-soft`, `--bad`, `--bad-soft` | studio 57–58, 71; template 36; fabric 26–27 | `--error #B3122B`, `--error-soft #F7E3E6` |
| `--ok`, `--warn`, fabric `--low` | studio 69–70; template 35; fabric 24–25 | Keep the values (5.77 / 5.96 on ivory) |
| `--gold`, `--chrome`, `--holo-line`, `--grid-line`, `--masthead-rule`, `--ribbon-h`, `--hero-bg` | studio 62–64; template 49–53, 55, 58; pipacs 33–38; kavics 33, 41–43; fabric 29–30 | Retire; add `--silver #A7ABB0` and `--silver-ink #5B6067` |
| `--mark-fill` chrome gradients | template 54; pipacs 30; kavics 38 | A flat two-tone (ink + site accent) |
| `--display`, `--accent-font`, `--mono`, `--sans`, `--serif`, `--body`, `--display-weight`, `--h1-weight`, `--display-tracking`, `--ed-disp`, `--ed-name`, `--ed-label` | studio 77–81; template 40–45; pipacs 26–27; kavics 28–32; fabric 35–36; editorial 21–23 | `--font: "DM Sans", system-ui, …`; role tokens `--fs-display/-heading/-sub/-body/-small` and `--fw-*` |
| `--ns-font: var(--mono)`/`var(--body)`, `--ns-primary #1C1F25`, `--ns-accent #0B6477`, `--ns-msgbg`, `--ns-border`, `--ns-muted` | studio 84–85, 609–619; template 372 | `--ns-font: var(--font)`, `--ns-primary` = site primary, neutral ivory/stone message grounds |
| `--ux-primary/-surface/-ink/-ink-2/-focus/-rule` | studio 88–94; template 63–68; fabric 42–48 | Same names (the ux-kit reads them), new values |
| Editorial `--ed-black #0E0F12`, `--ed-white #F2EDE4`, `--ed-signal` | editorial 11–17 | Retire the dark frame; chapters use `--ground` and `--ink` |
| Per-site primaries | pipacs 14–17 (`#B3122B`, hover `#8E0E22`); kavics 16–19 (`#4A4270`, hover `#37315A`); fabric slate `#18222B` | Keep pipacs and kavics; fabric becomes `--accent #2C3A45` |

---

## Notes for the main session

- **Memory used.** `project_szugar_brand.md` (reports summary) was cross-checked against the PDFs
  and matches. `feedback_szugar_visual_style.md` ("cool and expensive", sculpted shapes, one
  accent per look) supports the one-accent rule.
- **Possible new memory items** (from this session's reading of the PDFs):
  - The concept report lists the planned product range as bodice, short and long sleeves, short
    and long legs and skirt lengths, trousers, dress and skirt bases, flat patterns, charity
    items and workshops.
  - The planned year-5 phone body scanning was explicitly meant to include disabled and amputee
    bodies.
  - The lost-half-of-a-pair problem was to be solved with a labelled storage bag per piece.
  - Repairs (zip replacement) and a resale platform were part of the after-life plan.
- **Could not run** the Impeccable detector. The permission classifier denied it, so the grep
  inventory above is the mechanical scan.
- **The three PDFs** contain the founder's name, student number and personal biography (the CYP
  essay). None of it is reproduced here.
