# SZUGAR brand: the capsule (web tokens, garments and usage)

The SZUGAR Studio (`studio/`) is the reference implementation. It and The Remnant Room
(`fabric-shop/`) link the same shared base, `css/base.css`, byte-identical on both sites, and add
one accent each. Every token, class and label this guide names exists in the shipped code; the
only exception is the list under "Retired in this release" at the end.

## 1. SZUGAR web brand: the capsule

**A few pieces. Endless outfits.** The basics are twelve reversible everyday pieces in matte wool
crepe that zip and snap into 47 garments, and the marketplace's makers cut to the same fit. The
brand in one breath: "Everyday pieces that zip and snap together. Take off a length, zip on a new
shape. Every piece turns inside out to a second colour." (`LOOK_LINE` in `js/capsule.js`.)

The demo shows the idea, not a full collection to sell: two tops, three pairs of sleeves, a skirt
base with two lengths, and a shorts base with three pairs of legs, in four colours. The garments
are cool and expensive in a quiet way: neat, fitted, matte, never baggy, boxy or folk, on a
medium figure.

The interface is the studio line from December 2026, and it stays: a warm ivory page, near-black
ink, one family (DM Sans), the one-workspace creator, the Ask sheet and the simpler shop
pages. The visitor's eye goes to the garment first and the next action second.

The concept did not change: Puzzleware modular pieces that zip on and off, reversible pieces,
room to grow, the SZUGAR Fit Standard (bands A–F or made to measure; public, so any maker can
cut to it), deadstock cloth, and agents that work for the visitor. The demo shows one maker (the
Studio) and one supplier (The Remnant Room); every capsule piece can be made in any fabric and
colour the supplier stocks, on request.

The idea comes from the university research behind Puzzleware. Its typography, colour and page
composition are free to change; the wordmark is fixed (section 4).

**How the garments are drawn.** Everything a visitor sees is drawn live in the browser from the
drafted patterns (the "tailor-hang" method: `js/tailor-hang.js` and the capsule draw path in
`js/garment-mesh.js`). No site loads a Blender drape or a baked model, and nothing runs on a paid
server. The Blender scripts are an offline tool only, in `scripts/drape-library/`.

## 2. Principles

1. The garment first, the next action second. One primary action per screen.
2. Visitors pick an intention (try the sample, see what Puzzleware does, browse the collection)
   and go straight into it. Back behaves predictably and returns to the look.
3. Group each object with its actions by proximity. Use spacing, not boxes, badges or frames.
4. Show a capability when it becomes useful (Fit to me, Make this look, Find compatible pieces),
   not before.
5. Every visible line must help someone choose, act, understand a result or recover. Say a
   benefit where it applies ("Same piece, second face." on a reverse); never repeat an
   explanation.
6. Show the puzzle. A join is never hidden: the zip tape is always drawn, pieces come apart on
   request, and a change of shape is a piece coming off and another going on (section 10).
7. Check the real screenshots at 390×844 and 1440×900 before calling a screen done.

## 3. Voice and labels

### Voice
Invite and inform. Honest, plain and calm: no pop-ups, no countdowns, no "only 2 left", no
exclamation marks, sentence case, plain British English. Agents serve the visitor and never push
a sale, an extra piece or urgency. Recurring ideas: Puzzleware, grows with your body (each side
takes in or lets out 5 cm), reversible (every piece has a second colour inside), made to measure
or fit bands A–F, one open Fit Standard any maker can cut to, fewer clothes and more ways to
wear them.

Say what the visitor sees and what it does: "Same shorts, new legs: I unzipped the slim ankle
legs and zipped on the wide legs." Never claim what is not drafted (easing darts and
fold-and-fasten seams are not claimed).

### One label set
The interface and the agents (`site-actions.js`, the hocon instructions, `agent-manifest.json`)
use the same words, in sentence case:

| Where | Labels |
|---|---|
| Studio entry | Try the sample · See all 47 · How it works · View collection · Create a look · Try a sample brief |
| Creator | Describe your look (Describe a change once there is a look) · Add photos · Create look · Edit this look · See lookbook · Pause motion |
| Pieces | Pieces in this look · Can attach · Attach · Swap · Reverse · Remove · Undo · Save look · Compare · Your looks |
| Shelf rows | Tops · Sleeves · Skirt lengths · Shorts and legs (folded: Needs the crew top · Needs the mini · Needs the shorts) |
| Faces and sides | Ink face · Pearl face · Camel face · Oxblood face (named by what is seen) · wearer's left · wearer's right (never "your left") |
| The stage | Front · Side · Back · Clay · Colour · Show joins · Pieces apart · Grows with you |
| After a move | Same piece, second face. · Same mini, new length. · Same shorts, new legs. · Same top, new sleeves. |
| Context panels | Fit to me · Make this look · Sleeves, lengths and legs · Back to the look · Use these measurements |
| Cloth | Change cloth · For (one piece or all) · Side 1 · Side 2 · Other fabrics · on request |
| Status (one line under the look name) | Sample look · no AI key needed · Collection look · Your design · Sample figure · Fitted to your measurements · Live design needs a provider |
| The Remnant Room | Reversible pairs · Crepe · Cotton · Denim · Silk · Velvet · Add both |
| Everywhere | Ask · Skip to content |

- **One way to ask.** A single header control labelled "Ask" on every site opens the assistant as
  a sheet; in the Studio's brief, "Open Ask" opens the same conversation. No competing entry
  labels.
- **Links are named by their destination**: "See compatible pieces", "Fit to my measurements",
  "How the pieces join". Never "Learn more" or "Read more".
- **Honesty about scope**: the hero carries an "In the studio" note (`#studio-scope`) that says what the tools draft right now; never let copy promise more than the tools do. Demo and fictional notices stay.
  (Today the note sits in the Studio's footer disclosure.) The demo-shop status sits in one place
  per site and at checkout (`.demo-tag`); concept and fitted results are labelled as such.

### The naming rule
Pieces, colours and garments each have one name, used the same way on every site and by every
agent.

- **Pieces** use their shelf name and chip (`CAPSULE_PIECES` in `js/capsule.js`): "Crew top",
  "Crew · cap"; "Wide legs", "Ankle · wide". Colours are proper names with a capital: Ink, Pearl,
  Camel, Oxblood ("Wide legs · Ink"). The colour ids the agents use stay `black`, `pearl`,
  `caramel` and `oxblood`; the page shows them as Ink, Pearl, Camel and Oxblood.
- **Garments** are named by one function (`lookName` in `js/copy.js`, from `garmentName` in
  `js/capsule.js`). A top worn with a lower is a dress, playsuit or jumpsuit **only when every worn
  piece shows the same face colour** (the crew rows match on Ink, the waistcoat row on Camel).
  Otherwise the label is "Top + lower": the same garment worn as separates, not counted again.

  | Top state | alone | one-piece word |
  |---|---|---|
  | Crew top | Tee | Tee |
  | + Long sleeves | Long-sleeve top | Long-sleeve |
  | + Elbow sleeves | Elbow-sleeve top | Elbow-sleeve |
  | + Bell sleeves | Bell-sleeve top | Bell-sleeve |
  | Waistcoat | Waistcoat | Waistcoat (every dress, playsuit and jumpsuit) |

  | Lower state | alone | in "Top + lower" | one piece (matched) |
  |---|---|---|---|
  | Mini | Mini skirt | mini | … mini dress |
  | Mini + knee length | Pencil skirt | pencil skirt | … pencil dress |
  | Mini + midi length | A-line midi skirt | midi skirt | … midi dress |
  | Shorts | Shorts | shorts | … playsuit |
  | Shorts + knee legs | Bermudas | bermudas | … bermuda playsuit |
  | Shorts + slim ankle legs | Slim trousers | slim trousers | … jumpsuit |
  | Shorts + wide legs | Wide-leg trousers | wide-leg trousers | … wide-leg jumpsuit |

  Examples: "Tee + mini" (the opening look), "Long-sleeve midi dress", "Waistcoat wide-leg
  jumpsuit", "Waistcoat playsuit", "Long-sleeve top + wide-leg trousers".
- **Counting.** A garment is a distinct set of pieces; colourways and reversals are never counted.
  Five top states (the crew top alone or with one of three sleeve pairs, and the waistcoat) and
  seven lower states give 5 + 7 + 5 × 7 = **47** (`garmentCount()` in `js/capsule.js`). The
  counter over the figure reads "N of 12 pieces worn · M of 47 found". Other fabrics and
  colours (any piece in any fabric The Remnant Room stocks) are never counted in the 47.
- Look names are words in sentence case, never capitals.

## 4. Logo and marks (files unchanged)

The logo files are never redrawn, recoloured, stretched or re-typed. The wordmark's own lettering
is the brand's distinctive type, and DM Sans never imitates it. Leave clear space of at least the
height of the S's heart around the wordmark.

| File | Use |
|---|---|
| `studio/brand/szugar-wordmark.svg` | **The web wordmark**: hand-traced paths, charcoal letterforms with a gold inline (not a font). `<img class="wordmark" src="brand/szugar-wordmark.svg" alt="SZUGAR" width="1400" height="509">`. Header height 40 px on desktop and 28 px on phones (`.wordmark`, `studio/css/create.css`; collection pages `.ed-brand img`, `studio/css/editorial.css`), so it never outweighs the garment. |
| `studio/brand/szugar-wordmark-700.webp` (+ `.png`), `studio/brand/szugar-wordmark.webp` | The original raster with photo texture: for print or social images, not the page. |
| `studio/brand/szugar-mark.svg` | Monogram (heart-shaped S): the Studio's icon in the assistant's list of connected sites. |
| `studio/brand/szugar-mark-gold.webp` | The raster original of `szugar-mark.svg`. |
| `studio/brand/favicon-64.png`, `apple-touch-icon.png` | Favicons. The Remnant Room's `fabric-shop/favicon.svg` is its own bobbin glyph (`.brand-mark`), not a SZUGAR mark. |
| `studio/brand/szugar-mark-print.webp` | The monogram filled with the old print. Retired from every page; the file stays on disk and is not edited. |
| `studio/brand/puzzle-piece.svg` | The mask for the partner icons in the assistant's list of connected sites. The file stays on disk unchanged. |

**Lockup.** The wordmark, then "Studio" in DM Sans 500 at 16 px (15 px on
phones), sentence case, `--ink-2`, with no rule before it and no tracking (`.brand-sub` in
`studio/css/create.css`; on the collection pages the `span` inside `.ed-brand`). "The Remnant
Room" is typeset text beside its glyph, not the logo.

**Dark mode.** The Studio follows the system setting. In dark mode the wordmark sits on a small
ivory plate (`#F6F2EA`, radius 8 px, padding 4 px 10 px; `studio/styles.css`) instead of being
filtered: the file is drawn for light grounds and is never inverted or recoloured.

**Hashes.** These files must stay byte for byte as they are. The table is
`docs/hero/brand-hashes.txt`; check it with `sha256sum -c docs/hero/brand-hashes.txt`.

| File | sha256 |
|---|---|
| `studio/brand/szugar-wordmark-700.png` | `730c6e16e6638edad6a8907bb293c923c1f999c4b867e6895d5c13bb9d5e314c` |
| `studio/brand/szugar-wordmark-700.webp` | `30e27dde5340963f2a817312e066bfe1f059e070e382fefd94973c3d7a6f5bd4` |
| `studio/brand/szugar-wordmark.svg` | `d737ebce308470fdbfe3b5e5b59687617f524f2e067d39d494254958ee9b6f81` |
| `studio/brand/szugar-wordmark.webp` | `272486776825b077f0227fd909c33fd880a7ca27b4d5880461636940f9f6c6eb` |
| `studio/brand/szugar-mark-gold.webp` | `36038a263f2b80bc5ac4ceaf01064b648d805fcf154ea1ec8a5d487980434ed3` |
| `studio/brand/szugar-mark-print.webp` | `d1e41128030b3c7876082c0178751e4b764930b76cfc8644dd079f94062a9d1d` |
| `studio/brand/szugar-mark.svg` | `dd4c3731c7da8292f3a914916b7e76624326affb732a8aa6aa23b9dd672b1387` |

The Illustrator master is kept outside the repository, for reference only.

## 5. Interface colour

Core tokens, set once in `css/base.css` `:root`. Contrast is WCAG 2.1, on `--ground` /
`--ground-2` / white. The garment colours are a separate set (section 9): the page never borrows
them, so the cloth carries the colour.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `--ground` | `#F6F2EA` | The page: warm ivory, flat | |
| `--ground-2` | `#ECE6DC` | Pale stone: recessed bands, segmented-control tracks, selected rows, a piece's actions (`.pc-tools`), footers | |
| `--surface` | `#FBF9F5` | The few real cards (a product, a fabric, a look) | |
| `--surface-2` | `#FFFFFF` | Inputs, sheets, dialogs, menus | |
| `--ink` | `#17161A` | Text, headings, the Studio's primary buttons | 16.13 / 14.51 / 18.01 |
| `--ink-2` | `#47443F` | Secondary text, the lockup | 8.68 / 7.81 / 9.69 |
| `--ink-3` | `#635E57` | Hints, captions, placeholders | 5.75 / 5.18 / 6.42 |
| `--on-ink` | `#F6F2EA` | Text on ink | 16.13 on ink |
| `--line` | `#DCD5C9` | Hairline dividers, decor only | 1.31 |
| `--line-strong` | `#8A8378` | Control borders | 3.36 / 3.02 / 3.75 |
| `--ring` | `#16181C` | The selection ring, in Ink: the selected piece (`.pc-pick[aria-pressed="true"]`), the hotspot dot (`.hotspot`), text selection. `--ring-halo` is the white gap between a swatch and its ring. In dark mode the ring is `#F2EEE7` | 17.4 on ivory |
| `--ok` | `#1E6B4A` | Success text | 5.77 |
| `--warn` | `#805300` | Warning text | 5.96 |
| `--error` | `#B3122B` | Errors (`--error-soft` `#F7E3E6` behind an invalid field) | 6.19 |

- **One accent per site.** `--accent` (with `--on-accent`) marks the primary action and the
  active state of its site, nothing else.

  | Site | `--accent` | Contrast | `theme-color` | `agent-manifest.json` `theme.primary` |
  |---|---|---|---|---|
  | Studio | none: `--accent` is `--ink` | ivory on it 16.13 | `#F6F2EA` light, `#141312` dark | `#17161A` |
  | The Remnant Room | slate `#2C3A45` (`--primary`, hover `#3A4955`) | 10.46 on ivory; ivory on it 10.46 | `#F6F2EA` | `#2C3A45` |

- **Focus**: a 2 px `--ink` ring, offset 2 px, with an 8 px `--ground` halo (`css/base.css`
  `:focus-visible`), so it shows on photos, swatches and the stage; the Studio's own stylesheet
  uses a 3 px offset and a 5 px white halo. On ink (`.on-ink`) the ring turns ivory.
  `--ux-focus` is `--ink` on every site.
- **Garments need tonal separation.** Pearl must not sit on ivory alone. The 3D stage, every
  still and every piece render stand on a mid warm-stone field: `--stage` `#F8F0E2` to `--stage-2`
  `#EDE1CE` (`--stage-field`, a top-to-bottom gradient). Ink on it reads 10.94 / 8.57.
- **Dark mode** (Studio only; `color-scheme: light dark`, `[data-theme="light"]` or `"dark"` on
  `<html>` forces one): `--ground` `#141312`, `--ground-2` `#1F1E1B`, `--surface` `#1D1C1A`,
  `--surface-2` `#262421`, `--ink` `#F2EEE7` (16.05), `--ink-2` `#C9C3B9` (10.60), `--ink-3`
  `#A39D93` (6.89), `--line` `#3A3733`, `--line-strong` `#7D776E` (4.19), `--ok` `#6FD9A2`,
  `--warn` `#F0BF5C`, `--error` `#FF8A98`. The stage, the pattern sheets and the stills stay as
  pictures, on their own light field. The Remnant Room and the collection pages are light only.
- **Assistant runtime**: the page sets `--ns-font: var(--font)` and `--ns-primary: var(--accent)`
  (ink in the Studio), `--ns-accent: var(--ink-2)`; inside `#agent-app`, `--ns-bg` `#FFFFFF` and
  `--ns-msgbg` `#ECE6DC` (it must differ from `--ns-bg`, or replies lose their bubble), `--ns-muted`
  `#635E57`. `runtime/` is never edited; the runtime sets `--ns-primary` from the manifest's
  `theme.primary`.

## 6. Type: one family, DM Sans

- Files, self-hosted, copied byte for byte from `@fontsource/dm-sans@5.1.0` `files/`:
  `dm-sans-latin-{400,500,600}-normal.woff2` and `OFL-DMSans.txt` (SIL OFL 1.1, no Reserved Font
  Name), in `studio/fonts/` and `fabric-shop/fonts/`, declared in `css/base.css` with `font-display: swap`. Each page preloads
  400 only. A metric-matched local fallback, "DM Sans Fallback" (Arial or Helvetica with
  `size-adjust: 103.5%`), keeps text from moving when the file arrives. No font is fetched from
  another host. No italic is shipped, and no other family is on disk.
- One token: `--font: "DM Sans", "DM Sans Fallback", system-ui, -apple-system, "Segoe UI",
  Roboto, sans-serif`. The kit (`--ux-font`) and the assistant (`--ns-font`) read it too.
- Five roles. Weight and space carry the hierarchy, not capitals:

| Role | Tokens | Size (phone → desktop) | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Display (`h1`, `.t-display`: the home line "A few pieces. Endless outfits.", a look's own page) | `--fs-display`, `--fw-display` | clamp(1.75rem, 4.5vw, 3rem) | 500 | 1.1 | -0.02em |
| Heading (`h2`, `.t-heading`: a view or panel title, the look name) | `--fs-heading`, `--fw-heading` | clamp(1.375rem, 2.6vw, 1.75rem) | 600 | 1.2 | -0.01em |
| Subheading (`h3`, `h4`, `.t-sub`: a piece name, a card title, "Pieces in this look") | `--fs-sub`, `--fw-sub` | 1.125rem | 600 | 1.3 | 0 |
| Body, controls, form fields | `--fs-body`, `--fw-body`, `--fw-control` | 1rem (16 px) | 400 (controls 500) | 1.5–1.55 | 0 |
| Small (`.t-small`: captions, hints, status, metadata) | `--fs-small`, `--fw-small` | 0.875rem (14 px) | 400 | 1.45 | 0 |

- Sentence case everywhere, including buttons, nav and chips. No `text-transform: uppercase` and
  no positive letter-spacing in the interface (`scripts/tests/style-rules.test.mjs` checks every
  site stylesheet). Look names are written as words ("Tee + mini", "Long-sleeve midi dress"),
  never in capitals.
- A 14 px floor for interface text; 13 px only for legal fine print. Prose stays within 45–75ch.
  `text-wrap: balance` on headings, `pretty` on paragraphs (both in `css/base.css`). At 390 px a
  heading takes at most two lines on the first screen.
- Figures in tables, prices, measurements and order numbers use tabular figures
  (`font-variant-numeric: tabular-nums`; `table` and `.t-num` in `css/base.css`).
- No monospace anywhere in the interface: body, chips, captions, order numbers, the Ask sheet and
  the on-screen pattern labels (`.pattern-view`) all use the one family. Downloadable pattern
  and print SVG keep Helvetica/Arial (`js/drafting.js`), because that is the printed sheet, not
  the page.
- An editorial display face is deferred: the working interface is tried with one family first.
  If one is added later, it is used for look names only and documented here.

## 7. Layout, grounds and surfaces

- A plain ivory page: flat `--ground`, no pattern or light effect behind it, no hairline
  gradients, no colour frames around images. Flat surfaces; one shadow token, `--shadow-sheet`,
  for sheets, menus and dialogs only.
- Spacing: one scale, `--space-1` to `--space-8` (4, 8, 12, 16, 24, 32, 48, 64 px). Related items
  sit 8–12 px apart, separate groups 24–48 px apart.
- Radius: `--r-control` 8 px for controls and images, `--r-card` 12 px for cards and sheets,
  `--r-pill` only for buttons and filter chips.
- The header: one row, 64 px on desktop and 52 px on phones (`--head-h`): wordmark and lockup,
  then the views (Create · How it works · Collection, `.nav-links`; a Menu button below 820 px),
  then Ask (`.ask-btn`). The current view is marked with an ink underline (`aria-current`).
- Studio views are one document with hash views (`#home`, `#create`, `#how`); the collection is
  its own pages.
- Home: the opening is a paper doll on kraft pattern paper (`.paper-hero`) with the hero loop of nine
  stills, the headline "A few pieces. Endless outfits.", one line and the actions. On a 390×844 phone the
  figure, the headline and "Try the sample" are visible together without scrolling. Each section after
  it is a full page (`.spread`, `css/home-pages.css`) that fills the window under the header from edge
  to edge on its own surface: oxblood cloth and brown (the story), the pixel workshop (the makers),
  white cutting-room paper with two real cutting layouts (**What the agents do**), the grey of the
  photographer's wall and ink (How it works). Sizes are in `--u`, the
  page's own unit: about 56 to a page's height.
- How it works (`#how`): five frames, each a still with its seams visible: Zip on · Snap
  together · New shape · Turn it inside out · Grows with you (the waist-tab close-up with the
  side-lacing close-up beside it), "Try the sample", then the twelve basics laid flat with their zip
  edges (`#basics`, `.flat`).
- Create (`.ws`): on desktop the figure sits left, sticky, at full height on its field
  (`.ws-stage`), with one 440 px column on the right; panels (Fit to me, Make this look, Find
  compatible pieces; `.ws-panel`) open over the column, so the figure stays in view. The garment
  label and the counter sit over the figure, top left (`#stage-label`). On a phone the stage
  takes 50svh (28svh while typing), the column follows it and panels open as bottom sheets. The
  Studio has no bottom action bar: "Create look" sits directly under the brief.
- Respect `env(safe-area-inset-bottom)`. In The Remnant Room the kit's phone bar sets `--bar-h`;
  a sticky bar or the on-screen keyboard never covers the next action.
- Cards only for repeatable items (a product, a fabric, a look in the collection). Workspace
  sections have no frame: a heading, space and at most a hairline divider.

## 8. Components

- **Primary button** (`.btn.primary`; `.btn-primary` in The Remnant Room): an `--accent` pill (ink in the Studio), `--on-accent` text, DM Sans 500 16 px, at
  least 48 px tall, no highlight line. One per screen.
- **Secondary**: a 1 px ink outline pill (`.btn.ghost`, `.btn.secondary`, `.btn-quiet`), at least
  44 px; or a text button with an underline at a 4 px offset (`.btn.text`, `.btn-text`,
  `.linklike`).
- **Links**: `--ink`, underlined at a 4 px offset; a thicker underline on hover. Visited is not
  styled. Destination links in the creator's context row are `.ctx-link` in `.ctx-row`.
- **The stage toolbar** (`.stage-tools`): Front · Side · Back and View (`.view-menu`), Clay ·
  Colour (the material toggle; its `data-material` values stay `matte` / `finished`), Show joins,
  Pieces apart (`#pieces-apart`, beside Show joins; hidden if the stage cannot do it) and Grows with
  you (`#grows`, the adjusters close up). Buttons are `.tool-btn`; the pressed one is ink. Hotspots on the figure
  (`.hotspot`) are white pills with an Ink ring dot.
- **Look name and status** (`.look-card`): the look name at heading size, then one status line in
  small text (`.lc-status`, e.g. "Sample look · no AI key needed"), then "Your looks".
- **The brief** (`.brief`): "Describe your look" over the composer (`.composer`: the text, then
  "Add photos" and the photos with their "Use for…" roles), then "Create look". Photo privacy
  sits beside "Add photos"; provider settings appear where the visitor connects an AI provider
  ("Connect a provider").
- **Pieces in this look** (`.pieces`): a list of piece names (`.pc-pick`, subheading weight) with
  the face in small text (`.pc-face`, e.g. "Ink face"). Selecting a piece shows only its
  actions (`.pc-tools`, `.pc-actions`: Attach, Swap, Reverse, Remove) and its wear choices as a
  segmented control (`.pc-seg`). The selection shows as a soft neutral highlight on the figure and
  an Ink ring in the list. Under "Can attach" (`.shelf-pick`, dashed rows) the shelf is grouped
  in rows (Tops · Sleeves · Skirt lengths · Shorts and legs), each piece with its chip and one
  action: Attach, Swap when one of its kind is worn, or folded under "Needs the crew top" (the
  mini, the shorts). Compare (`.compare`) shows the look's states side by side from one angle.
  On a phone the pieces become one row of chips with the chosen piece's actions under them.
- **Filter chips** (`.chip[aria-pressed]` in `css/base.css`; The Remnant Room's `.chip`,
  `.chip--cloth` in `.quick-chips`): sentence case, at least 44 px, a 1 px `--line-strong`
  outline; chosen means an ink fill with ivory text (the site accent in The Remnant Room).
- **Status and facts are text, not badges**: one small line in the card body, e.g. "Reversible
  pair · One-way design" (`.facts-line`). Fit results are a sentence ("Fits band C", "A little
  loose at the hip") in the ok, warn or error colour.
- **Swatches** (`.swatch`): 44 px circles; chosen = a 2 px ring with a check on a white dot, which
  reads on any colour.
- **Forms** (`.field`): label above, hint below (`.hint`), 16 px inputs (no zoom on phones), at
  least 44 px tall.
- **Dashed outlines** mean "not on the figure or not added yet", never decoration: the rows under
  "Can attach" (`.shelf-pick`), the composer while a photo is dragged over it, and the scan drop
  zone (`.drop`).
- **Sheets** (`.sheet` in `css/base.css`; the kit's `.ux-sheet`): a bottom sheet on phones, a
  side panel from 1024 px, white, `--r-card` corners, `--shadow-sheet`. A "Close" button
  (`.ux-sheet-close`) and Esc close them.
- **Ask**: `[data-ux-ask]` buttons open `#assistant` (`data-ux-sheet`) as a sheet over the page,
  the garment still in view: a 400 px side panel from 1024 px, a 70svh bottom sheet below. Inside
  `#agent-app` everything is DM Sans, sentence case, controls at least 44 px, and the runtime's
  capitals, tracking and monospace are overridden in the kit's Ask block (`studio/css/ask.css`,
  identical in the shops' stylesheets). The status reads as a plain sentence.

## 9. Garment imagery: the capsule palette, cloth and figure

This section is about cloth and the figure, not the interface.

### Palette
Four colours, each with a swatch hex (the cloth itself: `FACE_COLOURS` in `js/config.js`, The
Remnant Room's swatches, the colour dots in the chart) and a stage hex
(what the 3D stage draws, through `STAGE_ALBEDO` in `js/preview3d.js`, calibrated so the matte
crepe under the studio light reads as the swatch: slightly richer than a flat render, never
faded).

| Name on site | Colour id | Swatch hex | Stage hex | Where |
|---|---|---|---|---|
| Ink | `black` | `#16181C` | `#1D1F23` | The dark face of every piece except the waistcoat. Deep, with readable folds. |
| Pearl | `pearl` | `#E6E3DE` | `#E8EAEA` | The light face of the crew top and all three sleeves. Clean: not cream, not chalk. |
| Camel | `caramel` | `#A47B52` | `#A47E5A` | The warm face of the skirt, the trousers and the waistcoat. Brown, never mustard. |
| Oxblood | `oxblood` | `#581213` | `#432628` | **Only** inside the waistcoat. A deep burgundy-brown, never a bright red. |

- One plain matte colour per piece face. No print and no shine on a capsule piece.
- Colour stories: Pearl over Ink (the opening look), all Ink (the dresses and jumpsuits), Camel
  with Ink, all Camel, and the waistcoat turned to Oxblood once in the collection.
- The page never takes these colours for its own accents (section 5); they belong to the cloth.

### The cloth: matte wool crepe
Every face is `finish:'crepe'`, `edges:'clean'`, `drape:'medium'`, reversible: two full layers of
the same 240 gsm wool crepe, seams enclosed, so each piece turns inside out to its second colour.
On the stage the crepe reads as matte wool, not rubber or plastic (`CLOTH_CALIBRATION` in
`js/preview3d.js`): a fine crepe micro normal and a soft hand / fold normal from
`drawFabricNormal`, a broad sheen in the face's own colour that dark faces keep, a faint mottle,
and soft ambient occlusion (`aoShade`) under hems, laps and in seam valleys. No high gloss, no
iridescence, no clearcoat on a capsule piece. Each piece is self-lined on the stage, so a turned
edge shows its own cloth, never a pale rim.

### The figure
A dressmaker's dress form covered in linen canvas, `#AC9D87` (`MANNEQUIN_COLOR`; L* about 65, clear of
Camel, Pearl and Ink): a visible weave, the seams of a real form (centre, princess, side, armhole, neck) and
a dark tape at the waist. It stands on bare, flat feet: never a heel, never clay (founder, 24 December 2026).
Medium build: the display figure is 175 cm tall, bust 87, waist 65, hip 93 (`DISPLAY_FIGURE` in
`js/display-figure.js`), with a 30 cm upper arm for the capsule (`CAPSULE_FIGURE`) and a rounded
shoulder point. The sample is made to measure on this figure, so every join and the bodice waist
follow the body. In an A-pose the arms clear the body so the sleeves read.

### The twelve pieces
Shelf names and chips as on every site; faces are side 1 / side 2. Cuts use only the six kinds of
the Fit Standard and fields drafted as real patterns (exact cuts: `CAPSULE_PIECES` in
`js/capsule.js`).

| Piece | Chip | Faces | The look of it |
|---|---|---|---|
| Crew top | Crew · cap | Pearl / Ink | Fitted, waist length, a neat crew neck, a short cap the sleeves zip onto. Alone it reads as a tee. |
| Waistcoat | V · sleeveless | Camel / Oxblood | Fitted V neck, armhole 2–3 cm below the armpit (never deep), front zip. No sleeve zip. |
| Long sleeves | Wrist · straight | Pearl / Ink | Straight to the wrist, flush at the sleeve head. |
| Elbow sleeves | Elbow · straight | Pearl / Ink | Straight to the elbow. |
| Bell sleeves | Three-quarter · bell | Pearl / Ink | Close at the elbow, a soft bell spreading from it to a level hem. Never a frill or flounce. |
| Mini | Mini · base | Ink / Camel | A slight A-line from the high hip, a soft hem, never a stiff box. Lengths zip on 36 cm below the waist. |
| Knee length | Knee · pencil | Ink / Camel | A clean pencil to the knee with a 15 cm back slit. |
| Midi length | Midi · A-line | Ink / Camel | A flowing A-line midi with a few soft flutes that swing clear of the legs. |
| Shorts | Shorts · base | Ink / Camel | Waistband at the natural waist, slim through hip and thigh. Legs zip on 6 cm below the crotch. |
| Knee legs | Knee · straight | Ink / Camel | Pressed, straight to the knee: bermudas. |
| Slim ankle legs | Ankle · slim | Ink / Camel | Pressed, slim to the ankle, a clean front crease. |
| Wide legs | Ankle · wide | Ink / Camel | Tamed wide legs, falling almost straight from the hip with a pressed crease; never a palazzo. |

Never on a capsule piece: a centre pouch, seat cling, thigh prints, a boxy or square read,
cargo pockets or baggy volume.

### Visitor designs
A visitor can still ask the design agent for an original garment from words or photos. Those
designs use the Studio's design vocabulary (`js/design-spec.js`, adapted from GarmentCode, MIT)
and draw on the standard draw path; anything the Studio cannot yet draft as a pattern is shown
and labelled as a 3D concept, never passed off as sewable. The brand's pictures, the collection,
the pieces and the quick swatches are the capsule's.

## 10. The puzzle on the cloth

The puzzle is the brand. Every picture and every screen lets the visitor see how the pieces join.

1. **A thin tonal zip tape at every join, never hidden.** Sleeves zip on at the cap (10 cm below
   the shoulder point), a length 36 cm below the waist on the mini, legs 6 cm below the crotch on
   the shorts. The tape is 0.6 cm wide in the face colour, about 6 L* darker on Pearl and Camel
   and lighter on Ink, with fine teeth by relief only (no metal shine), and a small flat
   self-covered pull at the underarm, the left side seam and the inside leg. It reads as a fine
   seam, never a stripe and never a light line round the body. The waist lap where a top meets a
   lower shows as a faint stitch line (snaps, not a zip). "Show joins" lights the joins.
2. **Pieces apart.** The exploded view (`#pieces-apart` beside Show joins on the stage; one hero
   still; one still on every look page): sleeves move 6 cm out along the arm, lengths and legs
   8 cm down, the top 4 cm up off the waistband, in 0.6 s, with the zip tapes lit and a label per
   piece ("Wide legs · Ink"). Tap again to close; it restores exactly.
3. **Attach and swap moments.** Attach slides a piece in 10 cm along its join with one highlight
   round the zip (0.5 s); Remove is the reverse; Swap is remove then attach. A change of shape is
   always shown as one piece off and another on: the assistant uses two calls (remove, then
   attach), and says so ("Same shorts, new legs."). The camera never moves on an assembly action.
   With `prefers-reduced-motion` there is no slide, only the highlight.
4. **Visible waist tabs.** The mini and the shorts carry a tonal tab in the face cloth with two
   self-covered buttons at each side (`ADJUSTERS` in the Fit Standard), low enough to read below a
   top's waist lap. Copy: "Grows with you: each side takes in or lets out 5 cm."
5. **The lacing close-up.** The tops' side lacing (tonal cord through tonal eyelets) is concealed
   in full-length shots and shown only in its close-up, open and closed (How it works, "Grows with
   you").
6. Not claimed: easing darts or fold-and-fasten side seams (not drafted).

## 11. Photography and stills

- **One set-up for every picture**: Colour material mode (`finished`; never Clay), the linen form,
  studio light, an A-pose, the warm-stone stage field (`--stage-field`, `#F8F0E2` to `#EDE1CE`)
  set on the warm ivory page. Front, three-quarter, side, back, pieces apart and the close-ups.
  No props, no background scene, no colour wash.
- **Real garments first.** Pictures of garments are rendered from the Studio's own stage through
  the same path a visitor's buttons take. The marketplace's designs are photographed with
  their maker's finish: prints, embroidery, lace and trims drawn on the pattern (`js/decor.js`). The
  paper doll on Home (`media/paper/`) is the same stage, cut out. Reference images from outside are
  never committed.
- **Hero and How it works stills** (`media/hero/stills/`): AVIF and WebP at 400, 780 and 1200 px,
  4:5, by `node scripts/render-hero-stills.cjs`; plus the chart thumbnails and the flat lay.
  Budgets: a 1200 px still at most 150 KB, a 400 px still at most 30 KB, a phone's first view at
  most 450 KB of images until `load` fires.
- **Look stills** (`media/looks/`): WebP front, back, side and the pieces-apart detail at 400 and
  800 px, by `node scripts/render-stills.cjs`, then `node scripts/build-collection.mjs`.
- **Docs and evidence** images: JPEG at quality 70–80, Playwright screenshots at 1440×900 and
  390×844.
- To render again: start the local sites (`bash scratch/servers/start.sh`), then run the
  generator. `studio/tests/collection.test.mjs` and `studio/tests/home-capsule.test.mjs` check
  the budgets, the alt text and that the pages match the build.
- **The collection** (`studio/collection/`, made by `node scripts/build-collection.mjs` from
  `js/config.js` `PRESETS`, `media/looks/stills.json` and `scripts/collection-template.html`): its
  own pages, on ivory, in DM Sans, no script and no motion, the same with JavaScript off. The
  index shows the six capsule looks (Tee + mini first) and the 47 garments. A look's page shows the
  look front, back and three-quarter, then "The pieces" with the pieces-apart still and their
  chips, "Also makes" (the other garments those pieces make), "How it was designed", "Try this
  look" (`../?look=<id>#create`) and "All looks". No numbering, no kicker lines.

## 12. The two sites

SZUGAR Studio (`studio/`, above) and The Remnant Room (`fabric-shop/`). The partner shops SZUGAR
× Pipacs and SZUGAR × Kavics were retired on 13 Dec 2026 (section 14); their sleeves, lengths and
legs are part of the Studio's capsule.

### The Remnant Room (`fabric-shop/`)
The same ivory page, ink type and DM Sans, with one accent, slate `#2C3A45`, for the primary
action and the chosen filter only; the swatches carry the colour. The header is ivory with one
hairline under it: the bobbin glyph and "The Remnant Room", then Bag (`.basket-chip`) and Ask.
`--head-h` is 64 px on phones and 72 px from 900 px.

- The first view leads with search and swatches: the capsule's wool crepe in Ink, Pearl and Camel
  and an Oxblood crepe remnant for the waistcoat's reverse come first, each card saying what one
  face cuts ("0.9 m: one crew top"). Frequent filters stay in view as quick chips (Reversible
  pairs, Crepe, Cotton, Denim, Silk, Velvet), specialised ones open behind "More filters"
  (`.filters-more`). The pairing explanation (`.chip-hint`) appears only while "Reversible pairs"
  is chosen; cutting, postage and collection appear at those decisions.
- Facts on a fabric card are one line of text (`.facts-line`), not badges.
- Fabric swatches are CSS only (`.swatch`, with `.swatch--plain`, `.swatch--twill`,
  `.swatch--crepe`, `.swatch--sheen`, `.swatch--ripstop`).
- Reversible pairs are the capsule's face pairs: Pearl and Ink, Ink and Camel, Camel and Oxblood,
  one crepe for each face of a two-layer piece.

### One cloth language on both sites
| Studio colour id | Name | The Remnant Room fabric |
|---|---|---|
| `black` | Ink | Wool crepe (`wool-crepe`), Ink |
| `pearl` | Pearl | Wool crepe (`wool-crepe`), Pearl |
| `caramel` | Camel | Wool crepe (`wool-crepe`), Camel |
| `oxblood` | Oxblood | Oxblood crepe (`oxblood-crepe`), a 1.2 m remnant of the same cloth |

The colour ids mean the same on both sites, and the swatch hexes match the Studio's colours.

Beyond these four, any capsule piece can be made in any other fabric and colour The Remnant Room
stocks, on either face: **Other fabrics** under **Change cloth** in the Studio, or in words to
the assistant. The Studio reads the shop's list from `studio/js/fabric-options.js` (generated
from the shop's catalogue). On the stage such a piece takes the colour's hex and one of four
finishes (matte, a soft sheen, velvet, denim); no new textures. A colour the shop has run out of
is shown as "on request", never hidden and never ordered by itself.

The shared kit (`js/ux.js` and its CSS block) is byte-identical on both sites.

## 13. Accessibility

- Text contrast at least 4.5:1 (3:1 for 24 px and up, or 18.66 px bold), measured on the real
  background, images and the stage field included. Controls and their borders at least 3:1.
- Focus is always visible (section 5). Every view is reachable by Tab; after a view or panel
  change focus moves to that view's heading, never to `<body>`.
- Back returns to the previous view and restores the look; Esc closes every sheet, panel and menu.
- Interactive targets are at least 44 px on phones (buttons, tabs, nav links, segmented controls,
  swatches, check rows, assistant controls, the cells of the garment chart).
- A 14 px floor for interface text (13 px only for legal fine print).
- `scroll-padding-top` is `--head-h` + 8 px: 72 px on desktop and 60 px on phones in the Studio.
- No horizontal page scroll at 320, 390 and 768 px.
- `prefers-reduced-motion` turns off smooth scrolling, every transition, the hotspot pulse and the
  attach slide (the zip highlight stays); the hero loop starts paused with a Play button, and the
  Lookbook's movement shows one frame with a Play button. Nothing autoplays video. No shimmer or
  sweep animations.
- Every still has alt text that names the garment, the pieces and the faces out ("Close up of the
  side lacing on the Pearl crew top, let out: tonal cord through tonal eyelets.").
- The Studio follows the system's light or dark setting (`color-scheme: light dark`;
  `data-theme` on `<html>` forces one). The stage, pattern sheets and stills stay light, since
  they are pictures.

## 14. Retired in this release

For future reviewers: none of these may come back without a change to this guide.

- **The partner shops SZUGAR × Pipacs and SZUGAR × Kavics** (retired 13 Dec 2026, founder's
  decision): the designer shop template and its sync, the poppy and iris accents, the partner
  monograms and favicons, the piece renders on the linen form, the "Partner shops" label set,
  "Find compatible pieces" (now "Sleeves, lengths and legs") and the partner colourways (any piece
  can now be made in any fabric and colour The Remnant Room stocks). Their old addresses
  redirect to the Studio.
- **The hero look Lode and everything that served it** (retired 4 Dec 2026 for the capsule): the
  silver one-shoulder bodice and mini, the chrome lamé wrap reversing to graphite satin, the Vein
  clasp in mirror metal, the wrap zip (`JOINS['wrap-zip']` in the Fit Standard) and the
  wrap-extension kind, the baked Blender drapes and clasp model, the Lode lookbook, the Lode stills
  on Home and How it works, "See the clasp" and the Lode sample. The six earlier example looks
  (Orbit, Comet, Pleat static, Meridian, Half-moon, Fault line) went with it.
- **The chrome line's cloth** (2 Dec 2026, retired from the brand by the capsule): the print enum
  on the brand's pictures and partner pieces (liquid thorn, mercury, liquid chrome, pearl holo),
  "one metallic accent per look", the silver / graphite / gunmetal / ice / lilac colour stories,
  the partner shops' thorn, chrome, mercury and holo pieces, gauntlets, parachute and bell-bottoms,
  the Remnant Room's holo PU, chrome-foil satin, liquid lamé, mercury satin, organza, mesh and TPU,
  and the four pre-rendered partner swatch images. The chrome and holo prints and the metallic
  finishes stay in the design agent's vocabulary for a visitor's own design (removing them would
  change the agent's enums); no capsule look, partner piece or fabric uses them.
- **Fonts**: Unbounded, Space Grotesk and Source Code Pro, and their OFL files (deleted from every
  `fonts/` folder).
- **Grounds**: the 28 px (Remnant Room 32 px) technical grid ground, the radial studio light, the
  blurred pearl masthead, the slate masthead and footer bands, the dark fit and bands cards, the
  near-black editorial frame of the homepage chapters and collection pages, the hero ring light.
- **Decoration**: holo hairlines (`--holo-line`), chrome gradients in the UI (`--chrome`), the LED
  line under filled buttons and the glowing LED dots (`--site-led`, `--led`), the ice accent
  (`--ice`, `--ice-ink`, `--ice-soft`), the gold rule in the lockup and the logo plate's gold and
  steel rings, the hero stamp (`.art-stamp`), the footer logo plate (`.footer-stamp`), accent
  bars on cards, dashed decorative boxes, the restrained silver selection ring (`--silver`,
  `--silver-ink`; now the Ink `--ring`).
- **Labels and badges**: step badges (the puzzle-piece mask with a numeral, `.step-no`) and the
  six step links, the "Steps" sheet below 820 px, eyebrows and eyebrow tags, the "Puzzleware" LED
  chip, uppercase tracked tags (`.tag-band`, `.tag-kept`, `.lc-chip`), "Directional" badges
  (now the words "One-way design"), "Look 01" numbering (`.ed-num`) and "01–04" move numerals,
  "Silver face" and "Graphite face", "Same wrap, second face", "Fullness: Shallow · Deep", "How
  this sleeve attaches".
- **Tokens**: `--graphite`, `--graphite-2`, `--on-dark`, `--on-dark-2`, `--ice`, `--ice-ink`,
  `--ice-soft`, `--gold` (gold lives only inside the logo), `--chrome`, `--holo-line`,
  `--site-led`, `--led`, `--grid-line`, `--silver`, `--silver-ink`, and `--signal` as an accent (it
  remains only as `--error`; Pipacs's poppy was retired with its shop). `css/base.css` still maps the old family tokens
  (`--display`, `--accent-font`, `--mono`, `--sans`, `--serif`, `--body`, `--ed-disp`, `--ed-name`,
  `--ed-label`) to `--font`. No new rule may use them.
- **Pages and motion**: the homepage's editorial chapters, "Puzzleware in four moves", the
  collection pages' mask reveal and rising text, the Remnant Room's roll-rack hero and its strip
  of decorative cloth swatches, the banner film.
- **Marks on pages**: `szugar-mark-print.webp`, and `puzzle-piece.svg` as a badge shape (it stays
  only as the partner icon mask in the assistant). The files stay on disk, unedited.

## 15. Styling and discovery: permanent principles

These hold for the collection, the designs the studio generates, the stylist, the Marketplace,
the agents and the fitting. They are not a release note: a change that breaks one is wrong.

1. **Symmetry by default.** Every SZUGAR design is bilaterally symmetric unless asked otherwise:
   bodices, necklines, shoulders, sleeves, waistlines, shorts, legs, skirt bases and extensions,
   hems and visible details. No one-shoulder, diagonal or high-low lines, no uneven waistbands or
   sleeves, no one-sided cut-outs arrive on their own. Front and back may differ; left and right
   balance. Volume, gathering, pleating, sculptural shapes, embroidery and prints are welcome, and
   natural folds need not mirror. Deliberate asymmetry stays a creative option: when a visitor or
   designer asks for one shoulder, a diagonal hem or a wrap by name, the design is kept as asked
   (`design.asymmetric: true`) and its note says so. The collective's one-sided records are shown
   levelled (collective-data `LEVELLED`), the makers' originals untouched.
2. **Comfortable and believable.** A garment sits on the figure as cloth would, with ease where
   a body moves; nothing pinches, floats or passes through.
3. **Harmonious automatic outfits.** Whenever the system assembles, recommends or replaces a
   piece on its own, the result is one designer look: monochrome, tonal, a curated palette, or a
   deliberate colour block, never each piece in whatever colour it happened to come in. Pieces
   that form one garment (shorts + legs, mini + extension, bodice + sleeves) read as one.
4. **Explicit choices win.** A colour, fabric or piece the visitor chose stays until they
   change it. Swapping a component keeps the palette they asked for; editing one piece leaves
   the others as they were. Who chose each cloth is recorded (maker, stylist, palette, visitor).
5. **Originals are preserved.** The Marketplace shows a design as its maker presented it, and
   that presentation never changes. “Original design” is always one step away.
6. **Design and appearance are separate.** Cut, silhouette, construction, length and occasion
   are the design; colour and cloth are how it is made this time. A cream blouse is a match for
   “light pink romantic blouse”; a black wide-leg for “beige wide-leg”.
7. **Discovery supports made-to-order.** A search or try-on in other colours ends in a clear
   request summary that names the design, the maker, the cloth and the costs, and says plainly
   that nothing is bought.
8. **Real catalogue fabrics only.** Colours, fabrics, stock, widths and prices come from The
   Remnant Room's catalogue (`fabric-shop/js/catalog.js`, built into `studio/js/fabric-options.js`).
   No fabric, lot or price is ever invented.
9. **Honest about unavailable and approximate.** When a colour is not in the catalogue, say so
   and name the closest; when a cloth is listed but not stocked, say it is on request; never
   substitute silently.
10. **Cohesive, interchangeable pieces.** Every piece of a kind shares the attachment geometry,
    so any leg fits the shorts and any sleeve the bodice, from any designer.
11. **Discreet attachments.** Joins lie flush and are concealed in a seam, a waistband or a
    cuff; the puzzle is shown on request, not worn as decoration.
12. **Previews are accurate.** A recommendation card, the detail view, the figure, the fitting
    room and the request summary show the same cloth on the same pattern, rendered as cloth,
    not as a colour filter over a photograph.
13. **Styling preserves pattern integrity.** A change of colour or cloth never changes the
    pattern, the designer attribution or the licence; when a cloth would change the hang, say so.
