# SZUGAR brand: web design tokens and usage (the studio line)

The SZUGAR Studio (`studio/`) is the reference implementation. The designer shops
(`designers/_template`, synced to `designers/pipacs` and `designers/kavics`) and The Remnant Room
(`fabric-shop/`) link the same shared base, `css/base.css`, byte-identical on every site, and add
one accent each. Every token, class and label this guide names exists in the shipped code; the
only exception is the list under "Retired in this release" at the end.

## 1. SZUGAR web brand: the studio line

In December 2026 the founder asked for an interface that feels like a contemporary fashion
studio: composed, inviting and easy to use, with the visitor's eye going to the garment first and
the next action second. The studio line replaces the Chrome line's interface look (a technical
ground, chrome and pearl-film hairlines, glowing accent lines, tracked capitals, a monospace body
and three display families) with a warm ivory page, near-black ink, restrained silver and one
family, DM Sans. The garments keep their own direction: cool and expensive, sculpted or neat
everyday shapes, luxe fabrics, one metallic or colour accent per look, never baggy.

The concept did not change: Puzzleware modular pieces that zip on and off, reversible pieces,
room to grow, the SZUGAR Fit Standard (bands A–F or made to measure), a collective of
independent designers on one standard, deadstock cloth, and agents that work for the visitor.

The idea comes from the university research behind Puzzleware. Its typography, colour and page
composition are free to change; the wordmark is fixed (section 4).

## 2. Principles

1. The garment first, the next action second. One primary action per screen.
2. Visitors pick an intention (create a look, see what Puzzleware does, browse the collection) and
   go straight into it. Back behaves predictably and returns to the look.
3. Group each object with its actions by proximity. Use spacing, not boxes, badges or frames.
4. Show a capability when it becomes useful (Fit to me, Make this look, Find compatible pieces),
   not before.
5. Every visible line must help someone choose, act, understand a result or recover. Say a
   benefit where it applies ("Same wrap, second face" on the first reverse); never repeat an
   explanation.
6. Check the real screenshots at 390×844 and 1440×900 before calling a screen done.

## 3. Voice and labels

### Voice
Invite and inform. Honest, plain and calm: no pop-ups, no countdowns, no "only 2 left", no
exclamation marks, sentence case, plain British English. Agents serve the visitor and never push
a sale. Recurring ideas: Puzzleware, grows with your body, reversible (a statement face on side 1
and a matte plain on side 2), made to measure or fit bands A–F, a collective of independent
designers on one Fit Standard, fewer clothes and more ways to wear them.

### One label set
The interface and the agents (`site-actions.js`, the hocon instructions, `agent-manifest.json`)
use the same words, in sentence case:

| Where | Labels |
|---|---|
| Studio entry | Create a look · Try a sample brief · How it works · View collection · Try this look · Try it on the figure |
| Creator | Describe your look (Describe a change once there is a look) · Add photos · Create look · Edit this look · See lookbook · Pause motion |
| Pieces | Pieces in this look · Can attach · Attach · Swap · Reverse · Remove · Undo · Save look · Compare · Your looks · Fullness: Shallow · Deep |
| Faces and sides | Silver face · Graphite face (named by what is seen) · wearer's left · wearer's right (never "your left") |
| The stage | See the clasp · Show joins · Matte · Finished |
| Context panels | Fit to me · Make this look · Find compatible pieces · Back to the look · Use these measurements |
| Status (one line under the look name) | Prepared example · Your design · Sample figure · Fitted to your measurements · Live design needs a provider |
| Partner shops | Browse pieces · Find my band · Add to bag · Check out · Back to my look · More filters · Reversible pairs |
| Everywhere | Ask · Skip to content |

- **One way to ask.** A single header control labelled "Ask" on every site opens the assistant as
  a sheet; in the Studio's brief, "Open Ask" opens the same conversation. No competing entry
  labels.
- **Links are named by their destination**: "See compatible pieces", "Fit to my measurements",
  "How this wrap attaches". Never "Learn more" or "Read more".
- **Honesty about scope**: the hero carries an "In the studio" note (`#studio-scope`) that says what the tools draft right now; never let copy promise more than the tools do. Demo and fictional notices stay.
  (Today the note sits in the Studio's footer disclosure.) The demo-shop status sits in one place
  per site and at checkout (`.demo-tag`); concept and fitted results are labelled as such.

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
| `designers/_template/brand/szugar-mark.webp` (same bytes as `szugar-mark-gold.webp`), `szugar-mark-inline.webp` | The partner monogram: a CSS mask (`.mark`, `.mark--small`) filled with the shop's `--mark-fill`, with the original gold inline laid over it at `--mark-inline` opacity. Synced to both shops by `designers/sync.mjs`. |
| `studio/brand/favicon-64.png`, `apple-touch-icon.png`; `designers/{pipacs,kavics}/brand/favicon.png` | Favicons. A shop favicon is rendered from its monogram and must still read as the S at 32 px. The Remnant Room's `fabric-shop/favicon.svg` is its own bobbin glyph (`.brand-mark`), not a SZUGAR mark. |
| `studio/brand/szugar-mark-print.webp` | The monogram filled with the old print. Retired from every page; the file stays on disk and is not edited. |
| `studio/brand/puzzle-piece.svg` | The mask for the partner icons in the assistant's list of connected sites. The file stays on disk unchanged. |

**Lockup.** The wordmark, then "Studio" (or a partner's name) in DM Sans 500 at 16 px (15 px on
phones), sentence case, `--ink-2`, with no rule before it and no tracking (`.brand-sub` in
`studio/css/create.css`; on the collection pages the `span` inside `.ed-brand`). The partner
lockups "SZUGAR × Pipacs" and "SZUGAR × Kavics" (`.brand-name`, DM Sans 600) and "The Remnant
Room" are typeset text beside the monogram or glyph, not the logo.

**Dark mode.** The Studio follows the system setting. In dark mode the wordmark sits on a small
ivory plate (`#F6F2EA`, radius 8 px, padding 4 px 10 px; `studio/styles.css`) instead of being
filtered: the file is drawn for light grounds and is never inverted or recoloured.

**Partner monograms.** Each shop keeps the per-extension variant idea: a flat two-tone fill of ink
and the shop's one accent (`--mark-fill` in its `theme.css`), with the gold inline kept over it.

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
| `designers/_template/brand/szugar-mark-inline.webp` | `783794ef5bfd500cb4ae2cdbeb63d05595d71f13db8220fe243e773300c8f00c` |
| `designers/_template/brand/szugar-mark.webp` | `36038a263f2b80bc5ac4ceaf01064b648d805fcf154ea1ec8a5d487980434ed3` |

The Illustrator master is kept outside the repository, for reference only.

## 5. Colour

Core tokens, set once in `css/base.css` `:root`. Contrast is WCAG 2.1, on `--ground` /
`--ground-2` / white.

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
| `--silver` | `#A7ABB0` | Restrained silver: the selected piece's ring (`.pc-pick[aria-pressed="true"]`), the hotspot dot (`.hotspot`), text selection. **Never text, never behind text** | 2.07 (decor only) |
| `--silver-ink` | `#5B6067` | Cool grey text where a silver tone must read | 5.68 / 5.11 |
| `--ok` | `#1E6B4A` | Success text | 5.77 |
| `--warn` | `#805300` | Warning text | 5.96 |
| `--error` | `#B3122B` | Errors (`--error-soft` `#F7E3E6` behind an invalid field) | 6.19 |

- **One accent per site, and one accent per look.** `--accent` (with `--on-accent`) marks the
  primary action and the active state of its site, nothing else.

  | Site | `--accent` | Contrast | `theme-color` | `agent-manifest.json` `theme.primary` |
  |---|---|---|---|---|
  | Studio | none: `--accent` is `--ink` (ink and silver only) | ivory on it 16.13 | `#F6F2EA` light, `#141312` dark | `#17161A` |
  | SZUGAR × Pipacs | poppy `#B3122B` (hover `#8E0E22`) | 6.19 on ivory; white on it 6.91 | `#B3122B` | `#B3122B` |
  | SZUGAR × Kavics | iris `#4A4270` (hover `#37315A`) | 8.16 on ivory; white on it 9.11 | `#4A4270` | `#4A4270` |
  | The Remnant Room | slate `#2C3A45` (`--primary`, hover `#3A4955`) | 10.46 on ivory; ivory on it 10.46 | `#F6F2EA` | `#18222B` (the older, darker slate; ivory on it 14.44) |

- **Focus**: a 2 px `--ink` ring, offset 2 px, with an 8 px `--ground` halo (`css/base.css`
  `:focus-visible`), so it shows on photos, swatches and the stage; the Studio's own stylesheet
  uses a 3 px offset and a 5 px white halo. On ink (`.on-ink`) the ring turns ivory.
  `--ux-focus` is `--ink` on every site.
- **Garments need tonal separation.** Silver must not sit on ivory alone. The 3D stage, every
  still and every piece render stand on a mid warm-grey field: `--stage` `#CFC9BF` to `--stage-2`
  `#B9B2A7` (`--stage-field`, a top-to-bottom gradient). Ink on it reads 10.94 / 8.57. Show the
  matte grey preview first, then the finished cloth.
- **Dark mode** (Studio only; `color-scheme: light dark`, `[data-theme="light"]` or `"dark"` on
  `<html>` forces one): `--ground` `#141312`, `--ground-2` `#1F1E1B`, `--surface` `#1D1C1A`,
  `--surface-2` `#262421`, `--ink` `#F2EEE7` (16.05), `--ink-2` `#C9C3B9` (10.60), `--ink-3`
  `#A39D93` (6.89), `--line` `#3A3733`, `--line-strong` `#7D776E` (4.19), `--ok` `#6FD9A2`,
  `--warn` `#F0BF5C`, `--error` `#FF8A98`. The stage, the pattern sheets and the stills stay as
  pictures, on their own light field. The partner shops and the collection pages are light only.
- **Assistant runtime**: the page sets `--ns-font: var(--font)` and `--ns-primary: var(--accent)`
  (ink in the Studio), `--ns-accent: var(--ink-2)`; inside `#agent-app`, `--ns-bg` `#FFFFFF` and
  `--ns-msgbg` `#ECE6DC` (it must differ from `--ns-bg`, or replies lose their bubble), `--ns-muted`
  `#635E57`. `runtime/` is never edited; the runtime sets `--ns-primary` from the manifest's
  `theme.primary`.

## 6. Type: one family, DM Sans

- Files, self-hosted, copied byte for byte from `@fontsource/dm-sans@5.1.0` `files/`:
  `dm-sans-latin-{400,500,600}-normal.woff2` and `OFL-DMSans.txt` (SIL OFL 1.1, no Reserved Font
  Name), in `studio/fonts/`, `designers/_template/fonts/` (synced to both shops) and
  `fabric-shop/fonts/`, declared in `css/base.css` with `font-display: swap`. Each page preloads
  400 only. A metric-matched local fallback, "DM Sans Fallback" (Arial or Helvetica with
  `size-adjust: 103.5%`), keeps text from moving when the file arrives. No font is fetched from
  another host. No italic is shipped.
- One token: `--font: "DM Sans", "DM Sans Fallback", system-ui, -apple-system, "Segoe UI",
  Roboto, sans-serif`. The kit (`--ux-font`) and the assistant (`--ns-font`) read it too.
- Five roles. Weight and space carry the hierarchy, not capitals:

| Role | Tokens | Size (phone → desktop) | Weight | Line height | Tracking |
|---|---|---|---|---|---|
| Display (`h1`, `.t-display`: the home line, a look's own page) | `--fs-display`, `--fw-display` | clamp(1.75rem, 4.5vw, 3rem) | 500 | 1.1 | -0.02em |
| Heading (`h2`, `.t-heading`: a view or panel title, the look name) | `--fs-heading`, `--fw-heading` | clamp(1.375rem, 2.6vw, 1.75rem) | 600 | 1.2 | -0.01em |
| Subheading (`h3`, `h4`, `.t-sub`: a piece name, a card title, "Pieces in this look") | `--fs-sub`, `--fw-sub` | 1.125rem | 600 | 1.3 | 0 |
| Body, controls, form fields | `--fs-body`, `--fw-body`, `--fw-control` | 1rem (16 px) | 400 (controls 500) | 1.5–1.55 | 0 |
| Small (`.t-small`: captions, hints, status, metadata) | `--fs-small`, `--fw-small` | 0.875rem (14 px) | 400 | 1.45 | 0 |

- Sentence case everywhere, including buttons, nav and chips. No `text-transform: uppercase` and
  no positive letter-spacing in the interface. Look names are written as words ("Orbit", "Lode"),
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
- Home (`.home-hero`): the hero look full length on the stage field (`.home-figure`), one line and
  two actions. On a 390×844 phone the picture takes about 56svh, so the figure, "Create a look"
  and "Try a sample brief" are visible together without scrolling. Then three frames of the same
  outfit from one camera (`.frames`), then one featured look from the collection
  (`.home-feature`) and "View collection".
- Create (`.ws`): on desktop the figure sits left, sticky, at full height on its field
  (`.ws-stage`), with one 440 px column on the right; panels (Fit to me, Make this look, Find
  compatible pieces; `.ws-panel`) open over the column, so the figure stays in view. On a phone
  the stage takes 50svh (28svh while typing), the column follows it and panels open as bottom
  sheets. The Studio has no bottom action bar: "Create look" sits directly under the brief.
- Respect `env(safe-area-inset-bottom)`. On the partner sites the kit's phone bar sets `--bar-h`;
  a sticky bar or the on-screen keyboard never covers the next action.
- Cards only for repeatable items (a product, a fabric, a look in the collection). Workspace
  sections have no frame: a heading, space and at most a hairline divider.

## 8. Components

- **Primary button** (`.btn.primary`; `.btn-accent` on the designer shops, `.btn-primary` in The
  Remnant Room): an `--accent` pill (ink in the Studio), `--on-accent` text, DM Sans 500 16 px, at
  least 48 px tall, no highlight line. One per screen.
- **Secondary**: a 1 px ink outline pill (`.btn.ghost`, `.btn.secondary`, `.btn-quiet`), at least
  44 px; or a text button with an underline at a 4 px offset (`.btn.text`, `.btn-text`,
  `.linklike`).
- **Links**: `--ink`, underlined at a 4 px offset; a thicker underline on hover. Visited is not
  styled. Destination links in the creator's context row are `.ctx-link` in `.ctx-row`.
- **The stage toolbar** (`.stage-tools`): Front · Side · Back and View (`.view-menu`) before a
  result; ¾ and Matte · Finished after one. Buttons are `.tool-btn`; the pressed one is ink.
  "See the clasp" appears when a piece with hardware is worn. Hotspots on the figure (`.hotspot`)
  are white pills with a silver dot.
- **Look name and status** (`.look-card`): the look name at heading size, then one status line in
  small text (`.lc-status`, e.g. "Prepared example · Sample figure"), then "Your looks".
- **The brief** (`.brief`): "Describe your look" over the composer (`.composer`: the text, then
  "Add photos" and the photos with their "Use for…" roles), then "Create look". Photo privacy
  sits beside "Add photos"; provider settings appear where the visitor connects an AI provider
  ("Connect a provider").
- **Pieces in this look** (`.pieces`): a list of piece names (`.pc-pick`, subheading weight) with
  the face in small text (`.pc-face`, e.g. "Silver face"). Selecting a piece shows only its
  actions (`.pc-tools`, `.pc-actions`: Attach, Swap, Reverse, Remove) and its wear choices as a
  segmented control (`.pc-seg`). The selection shows as a silver ring on the figure and an ink
  outline with a silver ring in the list. Pieces that can attach are dashed rows under "Can
  attach" (`.shelf-pick`). Compare (`.compare`) shows the look's states side by side from one
  angle. On a phone the pieces become one row of chips with the chosen piece's actions under them.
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

## 9. Garment imagery, prints and the 3D stage (`js/config.js`, `js/chrome-prints.js`, `js/preview3d.js`)

This section is about cloth, not the interface: `holo` and `ice` below are a print id and a colour
id that exist in `js/config.js`, not page decoration.

One print enum on every site: `thorn`, `flow`, `chrome`, `holo`, `plain`.

| Id | Label | Look | Finish (outer face) |
|---|---|---|---|
| `thorn` | Liquid thorn | Raised poured-chrome tendrils with hooked spikes and open oval cells on a lamé ground. The statement face. | metal and roughness from a texture map, clearcoat on the line work, strong bump |
| `flow` | Mercury (designers: "Mercury satin") | Liquid-metal contour bands | metal .90, rough .10–.30, light clearcoat |
| `chrome` | Liquid chrome | Clean mirror lamé with soft vertical folds | metal 1.0, rough .18 |
| `holo` | Pearl holo | Pearl ground with a soft pastel iridescent film (no green, no orange) | metal .35, iridescence .5, clearcoat .6 |
| `plain` | (named by its colour) | Matte plain, side 2 always | no metal, rough .60, sheen .5 |

Face names: a side-1 print is "`<label>` on `<colour>`" ("Liquid chrome on silver"); a plain is
its colour name ("Graphite"). Studio colours (ids are what the assistant uses; `js/config.js`
`FACE_COLOURS`, each with the colour family The Remnant Room files it under):

| Id | Hex | Family | | Id | Hex | Family |
|---|---|---|---|---|---|---|
| silver | `#ADB1B6` | grey | | signal (red) | `#B3122B` | red |
| pearl | `#E6E3DE` | neutral | | black | `#16181C` | black |
| graphite | `#2E333B` | grey | | oxblood | `#581213` | red |
| gunmetal | `#5A616B` | grey | | ember | `#E8962E` | orange |
| ice | `#BFD6DF` | blue | | caramel | `#E4BF8E` | brown |
| lilac | `#C7C0D8` | purple | | | | |

Oxblood, ember and caramel are the three warm plains brought back from the first, colourful build. Ember is an accent: no example look uses it on a whole piece.
Each example look carries its own cloth on every piece; the studio's cloth for a piece added to a
look follows that look (`STUDIO_FACES`, per look), and the fallback is plain black reversing to
oxblood. Liquid chrome or pearl holo goes on at most one piece per look. Textures are procedural (canvas) and seamless; the thorn tile is 768 px on desktop and
512 px on phones, built when the browser is idle, with a plain placeholder until it is ready.
Iridescence, clearcoat and sheen are switched on per material only when a face needs them; there
is no transmission. Zips and eyelets are chrome in a close detail shot; in a full view a zip or join is drawn as a line a little darker than its cloth, never a light line round the body. The lacing cord is ice. Mirror faces (chrome, holo, mercury) carry no weave relief, smoothed normals and a roughness of 0.12 to 0.18, so they read as polished, not crumpled.

The joins and adjusters of the SZUGAR Fit Standard do not change. Inside each piece, the design
spec (`js/design-spec.js`, its vocabulary adapted from GarmentCode, MIT) adds the cut: crop, point,
high-low and diagonal hems; funnel, stand, plunge, halter and strapless necks; one-shoulder tops;
armlets that carry detached sleeves; bell, gauntlet and one-sided sleeves; pleats, slits, godets,
wrap and pencil skirts; column and floor legs. Sharp and standing shoulders, sculpted sleeves, tiered
skirts and circle skirts in fluid cloth are kept for when a visitor asks for them: they read as volume. Anything the studio cannot yet draft as a pattern is
shown and labelled as a 3D concept, never passed off as sewable. Cargo pockets and baggy volumes are
not part of the look.

Added in the studio line:

- **Finishes** (`js/finishes.js`): `matte`, `lame`, `satin`, `duchess`, `crepe`, `leather`, set on a
  face beside its colour. The hero look, Lode, is bodice and mini base in silver duchess (held,
  crisp, one face only), the wrap in silver lamé reversing to graphite satin (the only reversible
  piece), and the Vein clasp in mirror metal: the look's one metallic accent.
- **The stage field** (section 5): the figure, the stills and the shop piece renders all stand on
  `--stage-field`. Matte grey first (Matte · Finished on the stage), then the finished cloth;
  in matte every garment reads about 20 L* away from the field and the figure at its edge.
- **One metallic or colour accent per look**, never the whole outfit, on a medium figure, never
  baggy: cool and expensive, sculpted or neat everyday shapes, luxe fabrics.
- The camera never moves on an assembly action (Attach, Swap, Reverse, Remove); close-ups are
  asked for ("See the clasp").

## 10. Collection and stills

- **The collection** (`studio/collection/`, made by `node scripts/build-collection.mjs` from
  `js/config.js` `PRESETS`, `media/looks/stills.json` and `scripts/collection-template.html`): its
  own pages, on ivory, in DM Sans, no script and no motion, the same with JavaScript off. The
  index shows each look's image, name and "Try this look". A look's page shows the whole look
  front, back and side, then the one detail that explains it with its heading ("How this sleeve
  attaches") and one sentence, then "How it was designed" (the brief, the Fashionpedia terms,
  the pattern status), "Try this look" (`../?look=<id>#create`) and "All looks". No numbering,
  no kicker lines. On the Studio's home, one featured look (Orbit) and "View collection".
- **Look stills** (`media/looks/`): WebP stills rendered from the Studio's own 3D figure with the
  shot planner the Lookbook uses (`js/lookbook-plan.js`): front, back, side, the detail and one
  movement frame, each on its look's own colour field (`stills.json` `fields`). Shots are 800 px
  wide (2:3, the detail 4:5) and 400 px, WebP quality 0.72. Budgets: the opening still at most
  45 KB at 400 px and 110 KB at 800 px; every other still at most 16 KB at 400 px and 40 KB at
  800 px; all together at most 1.6 MB. To render again: start the local sites
  (`bash scratch/servers/start.sh`), then `node scripts/render-stills.cjs` (or `--only orbit`) and
  `node scripts/build-collection.mjs`.
- **Hero stills** (`media/hero/stills/`, the home and How it works): Lode on the stage field at
  1200, 780 and 400 px wide, AVIF and WebP, 4:5, made by `node scripts/render-hero-stills.cjs`
  through the same `page.assemble` path a visitor's buttons take. Budgets: the home's hero at most
  45 / 120 / 220 KB (400 / 780 / 1200 px), the three frames at most 30 / 60 / 120 KB; a phone's
  first view at most 450 KB until the hero still paints and `load` fires.
- `studio/tests/collection.test.mjs` checks the budgets, the alt text and that the pages match
  the build. Every committed image comes from a repo generator or is a screenshot of our own sites.

## 11. The collective sites

### Designer shops (`designers/_template`, synced to `designers/pipacs` and `designers/kavics`)
Edit the template and the four site-owned files only (`js/catalogue.js`, `theme.css`,
`brand/favicon.png`, `README.md`), then run `node designers/sync.mjs`. The shops use the Studio's
tokens and type through `css/base.css`; the template's shop names map onto them (`--bg` is
`--ground`, `--bg-2` `--ground-2`, `--panel` `--surface`, `--field` `--surface-2`, `--primary`
`--ink`). A theme sets only `--accent`, `--accent-hover`, `--mark-fill`, `--mark-inline` and its
imagery; headings and the brand name are DM Sans like everything else.

- First screen: the shop's identity and "Browse pieces". Each piece card (`.piece-card`) shows a
  render of the piece on the Studio's figure (`scripts/render-pieces.cjs`, on the stage field),
  its name, price (`.price-line`) and, when the visitor arrives from a Studio look, a fit line
  (`.fits`). The arrival bar (`.arrival`, from `?from=studio&band=&kind=&back=`) carries "Back to
  my look". The full Fit Standard sits behind a descriptive link; measuring help appears at band
  choice ("Find my band"); delivery and returns at the order step.

| | SZUGAR × Pipacs | SZUGAR × Kavics |
|---|---|---|
| Accent | poppy `#B3122B`, hover `#8E0E22` | iris `#4A4270`, hover `#37315A` |
| Monogram fill | ink with one lower band of poppy, gold inline at full opacity | ink with an iris lower bowl, gold inline at 0.9 |
| Cloth | Liquid thorn and liquid chrome, with signal-red plains | Mercury satin and pearl holo, with pearl, lilac and ice plains |

**Swatches** on piece cards are four pre-rendered images in `brand/` (`swatch-thorn.webp`,
`swatch-chrome.webp`, `swatch-flow.webp`, `swatch-holo.webp`, 720 × 220, each under 12 KB), drawn from the
studio's `chrome-prints.js` and flat-lit, with a CSS gradient under each as a fallback. Each print has
one side-1 colourway across the collective, so one image per print is enough. No canvas renderer
ships to the shops. If a finish changes, re-run `scratch/futur/designers/render-swatches.cjs` and sync.

### The Remnant Room (`fabric-shop/`)
The same ivory page, ink type and DM Sans, with one accent, slate `#2C3A45`, for the primary
action and the chosen filter only; the swatches carry the colour. The header is ivory with one
hairline under it: the bobbin glyph and "The Remnant Room", then Bag (`.basket-chip`) and Ask.
`--head-h` is 64 px on phones and 72 px from 900 px.

- The first view leads with search and swatches: frequent filters stay in view as quick chips
  (Reversible pairs, Lamé, Satin, Crepe, Organza, Mesh), specialised ones open behind "More
  filters" (`.filters-more`). The pairing explanation (`.chip-hint`) appears only while
  "Reversible pairs" is chosen; cutting, postage and collection appear at those decisions.
- Facts on a fabric card are one line of text (`.facts-line`), not badges.
- Fabric swatches are CSS (`.swatch--thorn`, `chrome`, `flow`, `holo`, `ripstop`, `mesh`,
  `organza`, `tpu`, `reflect`, plus `plain`, `twill`, `crepe`, `sheen`); thorn uses two
  pre-rendered images in `img/` (silver and graphite).
- Reversible pairs are a statement face (side 1) and a matte plain (side 2) of similar weight.

### One cloth language on every site
| Studio print or plain | The Remnant Room fabric |
|---|---|
| `thorn` | Liquid thorn foil satin (`thorn-foil`: silver, graphite) |
| `chrome` | Liquid lamé (`liquid-lame`: silver, gunmetal) |
| `holo` | Pearl holographic PU (`holo-pu`: opal, lilac, pearl, ice) |
| `flow` | Mercury satin (`mercury-satin`: silver, lilac, ice) |
| Plains | Matte crepe-back satin (`matte-satin`: graphite, pearl, black, lilac, signal) or satin-back twill (`satin-twill`: silver, ice, gunmetal) |

The six reversible pairs are thorn-graphite, thorn-pearl, chrome-black, chrome-silver, holo-lilac and
flow-ice. Colour ids (silver, pearl, graphite, gunmetal, ice, lilac, signal, black) mean the same on
every site, and the plain hexes match the studio's colours. A designer's thorn piece is drawn by the
same studio texture as the studio's own thorn.

The shared kit (`js/ux.js` and its CSS block) is byte-identical on every site.

## 12. Accessibility

- Text contrast at least 4.5:1 (3:1 for 24 px and up, or 18.66 px bold), measured on the real
  background, images and the stage field included. Controls and their borders at least 3:1.
- Silver never carries text and never sits behind text.
- Focus is always visible (section 5). Every view is reachable by Tab; after a view or panel
  change focus moves to that view's heading, never to `<body>`.
- Back returns to the previous view and restores the look; Esc closes every sheet, panel and menu.
- Interactive targets are at least 44 px on phones (buttons, tabs, nav links, segmented controls,
  swatches, check rows, assistant controls).
- A 14 px floor for interface text (13 px only for legal fine print).
- `scroll-padding-top` is `--head-h` + 8 px: 72 px on desktop and 60 px on phones in the Studio.
- No horizontal page scroll at 320, 390 and 768 px.
- `prefers-reduced-motion` turns off smooth scrolling, every transition and the hotspot pulse,
  and the Lookbook's movement shows one frame with a Play button. Nothing autoplays video. No
  shimmer or sweep animations.
- The Studio follows the system's light or dark setting (`color-scheme: light dark`;
  `data-theme` on `<html>` forces one). The stage, pattern sheets and stills stay light, since
  they are pictures.

## 13. Retired in this release

For future reviewers: none of these may come back without a change to this guide.

- **Fonts**: Unbounded, Space Grotesk and Source Code Pro, and their OFL files (the font
  clean-up deletes the files from the three `fonts/` folders once nothing references them).
- **Grounds**: the 28 px (Remnant Room 32 px) technical grid ground, the radial studio light, the
  blurred pearl masthead, the slate masthead and footer bands, the dark fit and bands cards, the
  near-black editorial frame of the homepage chapters and collection pages, the hero ring light.
- **Decoration**: holo hairlines (`--holo-line`), chrome gradients in the UI (`--chrome`), the LED
  line under filled buttons and the glowing LED dots (`--site-led`, `--led`), the ice accent
  (`--ice`, `--ice-ink`, `--ice-soft`), the gold rule in the lockup and the logo plate's gold and
  steel rings, the hero stamp (`.art-stamp`), the footer logo plate (`.footer-stamp`), accent
  bars on cards, dashed decorative boxes.
- **Labels and badges**: step badges (the puzzle-piece mask with a numeral, `.step-no`) and the
  six step links, the "Steps" sheet below 820 px, eyebrows and eyebrow tags, the "Puzzleware" LED
  chip, uppercase tracked tags (`.tag-band`, `.tag-kept`, `.lc-chip`), "Directional" badges
  (now the words "One-way design"), "Look 01" numbering (`.ed-num`) and "01–04" move numerals.
- **Tokens**: `--graphite`, `--graphite-2`, `--on-dark`, `--on-dark-2`, `--ice`, `--ice-ink`,
  `--ice-soft`, `--gold` (gold lives only inside the logo), `--chrome`, `--holo-line`,
  `--site-led`, `--led`, `--grid-line`, and `--signal` as an accent (it remains only as
  `--error` and as Pipacs's poppy). Until the clean-up, `studio/styles.css` keeps the old names
  as aliases of studio-line values so older rules still render, and `css/base.css` maps the old
  family tokens (`--display`, `--accent-font`, `--mono`, `--sans`, `--serif`, `--body`,
  `--ed-disp`, `--ed-name`, `--ed-label`) to `--font`. No new rule may use them.
- **Pages and motion**: the homepage's editorial chapters, "Puzzleware in four moves", the
  collection pages' mask reveal and rising text, the Remnant Room's roll-rack hero and its strip
  of decorative cloth swatches.
- **Marks on pages**: `szugar-mark-print.webp`, and `puzzle-piece.svg` as a badge shape (it stays
  only as the partner icon mask in the assistant). The files stay on disk, unedited.
