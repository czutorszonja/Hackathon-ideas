# SZUGAR brand: web design tokens and usage ("Chrome" line)

The SZUGAR Studio (`studio/`) is the reference implementation. Designer sites in the collective
(`designers/*`) reuse these core tokens and add their own accent; The Remnant Room uses the same
grounds with a slate masthead.

The Chrome line (December 2026) replaced the earlier warm, retro print look. The concept did not
change: Puzzleware modular pieces that zip on and off, reversible pieces, room to grow, the
SZUGAR Fit Standard (bands A–F or made to measure), a collective of independent designers on one
standard, deadstock cloth, and agents that work for the visitor. Only the aesthetic moved: mirror
silver, poured-chrome line work, pearl and soft holographic film, on cool pearl-grey studio grounds.

The design-agent release (December 2026) kept the Chrome line's grounds but changed the garments:
original, sculptural and often asymmetric cuts (point-hem crops, detached sleeves on armlets, a back
that falls behind the knee, a diagonal wrap that shows its reverse face), with warm colour back in
the cloth. Chrome and holo are now an accent on at most one piece per look, never the whole outfit.
The public pages gained an editorial frame (near-black, warm white, one muted colour field per look);
see "Editorial pages" below.

## Voice
Invite and inform. Honest, plain and calm: no pop-ups, no countdowns, no "only 2 left", no
exclamation marks, sentence case, plain British English. Agents serve the visitor and never push
a sale. Recurring ideas: Puzzleware, grows with your body, reversible (a statement face on side 1
and a matte plain on side 2), made to measure or fit bands A–F, a collective of independent
designers on one Fit Standard, fewer clothes and more ways to wear them.

## Logo and marks (`studio/brand/`)
The logo files are unchanged by the Chrome line: never redraw, recolour or stretch them. They are
drawn for light grounds, so the pearl page suits them; on a dark band they sit on a light plate.

| File | Use |
|---|---|
| `szugar-wordmark.svg` | **The web wordmark**: charcoal letterforms with a gold inline. `<img src="brand/szugar-wordmark.svg" alt="SZUGAR" width="1400" height="509">`. Header: 60 px tall on desktop, 30 px below 820 px, on the pearl masthead as it is. Sign-off band above the footer (`.signoff`, on `--ground-2`): up to 760 px wide. Light grounds only. Lockup: "STUDIO" (or a designer's name) in Source Code Pro 500, 12 px, uppercase, letter-spaced .3em, `--ink-2`, after a 2 px `--gold` rule that echoes the wordmark's inline. |
| `szugar-wordmark-700.webp` (+ `.png`), `szugar-wordmark.webp` | The original raster with photo texture: for print or social images, not the page. |
| `szugar-mark.svg` | Monogram (heart-shaped S). Light grounds. Used in the hero stamp and the footer logo plate, and as the studio's icon in the assistant's agent list. |
| `szugar-mark-gold.webp` | The raster original of `szugar-mark.svg`. |
| `szugar-mark-print.webp` | The monogram filled with the old print. **Retired from every page**; the file stays on disk and is not edited. |
| `favicon-64.png`, `apple-touch-icon.png` | `<link rel="icon" type="image/png" sizes="64x64">` and `<link rel="apple-touch-icon">`. |
| `puzzle-piece.svg` | Mask shape (knobs top and right, socket at the bottom) for step badges and partner icons: `mask: url(brand/puzzle-piece.svg)` on a pseudo-element, so the text is not masked. |

**Logo plate** (any monogram on a dark band, e.g. `.footer-stamp`): `szugar-mark.svg` unchanged,
on a round `#FFFFFF` plate (padding about 10 %), with a 1 px `#C6CBD2` ring and a 1 px `#C8A866`
outer ring (`box-shadow: 0 0 0 1px #C6CBD2, 0 0 0 2px #C8A866`). 112 px in the footer, 88 px on phones.
**Hero stamp** (`.art-stamp`): the same white plate with a 2 px white and a 1.5 px `#9CA3AD` ring,
96 px on desktop, 48 px on the phone banner, on the frame's top right corner.

Leave clear space of at least the height of the S's heart around the wordmark.

## Colour
Core tokens (studio `:root`; the designer template defaults are the same). "grid-x" is the
crossing of the body's two 1 px grid lines (`#DFE1E3`), the darkest point of the page ground.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `--ground` | `#EEF0F2` | Page ground (with the grid) | |
| `--ground-2` | `#E2E5E9` | Recessed bands, tracks (tabs, segmented controls), sign-off band | |
| `--surface` | `#F8F9FA` | Cards and panels | |
| `--surface-2` | `#FFFFFF` | Inputs, plates, wells, chips | |
| `--ink` | `#14171C` | Body text, headings | 15.72 on ground, 17.04 on surface, 13.70 on grid-x |
| `--ink-2` | `#3D434C` | Secondary text | 8.73 / 9.46 / 7.61 |
| `--ink-3` | `#565D67` | Hints and captions | 5.82 / 6.31 / 5.07 |
| `--line` | `#C6CBD2` | Decorative hairlines only | |
| `--line-strong` | `#737B86` | Control borders | 3.75 on ground, 4.06 on surface, 3.27 on grid-x |
| `--graphite` | `#1C1F25` | Primary buttons, footer, fit card, bands card, dark chips | |
| `--graphite-2` | `#2A2F37` | Hover on graphite, inner wells on dark | |
| `--on-dark` | `#F3F5F7` | Text on graphite | 15.11 on graphite, 12.32 on graphite-2 |
| `--on-dark-2` | `#AEB5BF` | Secondary text on graphite | 7.99 / 6.51 |
| `--ice` | `#7FD8E6` | The LED accent: glow dots, the line under primary buttons, the lacing cord, accent text and focus **on dark only** | 10.12 on graphite; never text on a light ground (1.43) |
| `--ice-ink` | `#0B6477` | Links, accent text and focus on light grounds | 5.92 on ground, 6.42 on surface, 5.16 on grid-x; white on it 6.77 |
| `--ice-soft` | `#DDF3F7` | Chip and selected backgrounds | ice-ink on it 5.88, ink 15.60 |
| `--signal` | `#B3122B` | Errors; Pipacs's accent | 6.05 on ground, 6.56 on surface; white on it 6.91 |
| `--signal-soft` | `#F7E3E6` | Error chip ground | signal on it 5.62 |
| `--ok` | `#1E6B4A` | Success text | 5.64 on ground, 4.92 on grid-x |
| `--warn` | `#805300` | Warning text | 6.21 on `#F2F8FA` |

Decor only, never behind body text:

- `--gold` `#C8A866`: the logo plate's outer ring and fine glints, echoing the wordmark's gold inline. As text only on graphite (7.27).
- `--chrome`: `linear-gradient(160deg, #FFFFFF 0%, #D9DDE2 20%, #9CA3AD 44%, #F1F3F5 60%, #7D848F 84%, #CDD2D8 100%)`. Bezels, accent bars, the step badges' edge, swatch dots.
- `--holo-line`: `linear-gradient(90deg, #CDBFEA, #BFD8F2, #B5E3DF, #F1CBD3, #CDBFEA)`. 1–2 px hairlines only (masthead, panel tops, the dark cards' bottom edge). No green and no orange.

### Per-site accent (`--site-led` and the accent role)
- Studio: LED `--ice`, accent text `--ice-ink`. `theme-color` `#EEF0F2`; agent-manifest `theme.primary` `#1C1F25`.
- Pipacs: LED and accent `--signal` `#B3122B`. `theme-color` and `themePrimary` `#B3122B`.
- Kavics: LED `#CDBFEA` (lilac) on graphite; accent iris `#4A4270`. `themePrimary` `#4A4270`.
- The Remnant Room: slate masthead `#18222B`, LED `--ice`, accent text `#0B6477`. `theme-color` `#18222B`.

### Assistant runtime
`--ns-primary: #1C1F25` (graphite, white on it 16.51), `--ns-accent: #0B6477` (ice-ink, 6.77).
`agent-manifest.json` `theme.primary` is `#1C1F25`, because the runtime sets `--ns-primary` from it.
Inside `#agent-app`: `--ns-bg #FFFFFF`, `--ns-msgbg #E2E5E9` (must differ from `--ns-bg`),
`--ns-border #C6CBD2`, `--ns-muted #565D67` (5.26 on the message ground), `--ns-font` Source Code Pro.

## Type (self-hosted in `studio/fonts/`, SIL OFL 1.1, latin subset, `font-display: swap`)
| Token | Face | Use |
|---|---|---|
| `--display` | Unbounded 500 / 700 | h1–h3, big numbers, look names (ORBIT, COMET), the sign-off and footer motto. Headings use 500; the hero h1 (and the Pipacs brand name) use 700. Letter-spacing -0.01em, line-height about 1.15. Wide: check long words at 320 px (`overflow-wrap: anywhere` on the h1). |
| `--accent-font` | Space Grotesk 500 / 600 | Labels: eyebrows, chips, kind and band tags, status chips, step numerals, side labels ("Side 1 · statement"), small headings (h4: piece names). Labels are uppercase, letter-spacing .12em, at least 12 px, in `--ink` or `--ink-2` on light and `--on-dark` or `--ice` on dark. |
| `--mono` (also `--sans`) | Source Code Pro 400/500/600, 400 italic | Body, form text, figures. 15–16 px, line-height 1.65, lines under about 72ch. |

Files: `unbounded-latin-{500,700}-normal.woff2` (`@fontsource/unbounded@5.3.0`),
`space-grotesk-latin-{500,600}-normal.woff2` (`@fontsource/space-grotesk@5.3.0`) and the Source
Code Pro set, each beside its licence (`OFL-Unbounded.txt`, `OFL-SpaceGrotesk.txt`,
`OFL-SourceCodePro.txt`). The page preloads Unbounded 500 and Source Code Pro 400. No font is
fetched from another host.

## Grounds and surfaces
- **Page**: `--ground` with a 28 px technical grid (two 1 px layers of `rgba(20, 23, 28, .035)`) and a soft white studio light top right (`radial-gradient(ellipse 60% 40% at 85% 0%, rgba(255,255,255,.7), transparent 70%)`).
- **Masthead**: `rgba(238, 240, 242, .86)` with a 10 px backdrop blur (solid `--ground` on phones), and a 1 px `--holo-line` under it.
- **Panels** (the five steps and the assistant): `--surface`, a 1 px `--line` ring, radius 20 px, the shared shadow (`0 1px 0 rgba(255,255,255,.8) inset, 0 10px 22px -18px rgba(20,23,28,.6)`), and a 1 px holo hairline along the top edge.
- **Cards** (promises, module rows, designer cards, face cards): `--surface` or white, 1 px `--line`, radius 10–14 px. Promise cards and module rows carry a 3 px accent bar on the left (chrome for promises, graphite for bases, ice-ink for zip-on pieces).
- **Dark cards** (fit card, bands card): `--graphite` with `--on-dark` text, `--ice` accent text and a 2 px holo hairline at the bottom.
- **Hero frame**: the opening still (ORBIT, full length) sits in a rounded frame on ORBIT's own colour field, with a near-black caption bar (look name and one line). Behind it on desktop, a static white ring light (decor; it never crosses text).
- **Sign-off** on `--ground-2`; **footer** on `--graphite`.

## Components
- **Primary button**: `--graphite` pill, `--on-dark` text (15.11), at least 48 px tall (52 px for the hero action; 44 px in the phone bar), `inset 0 1px 0 rgba(255,255,255,.12)` and the LED line `inset 0 -2px 0 var(--site-led)`. Hover `--graphite-2`. One primary on a phone's first screen.
- **Secondary button**: white, 1 px `--line-strong` border, `--ink` text, at least 44 px. Hover: `--ice-soft` with an ice-ink edge.
- **Links**: `--ice-ink`, underline offset 4 px; on graphite, `--ice`.
- **Focus**: `outline: 2px solid var(--ice-ink); outline-offset: 3px` plus a 5 px white halo (`box-shadow: 0 0 0 5px #fff`), so it shows on the grid, on chrome and on white. On graphite: a 2 px `--ice` outline, no halo. `--ux-focus` is `--ice-ink`.
- **Chips and tags**: Space Grotesk 600, 12 px, uppercase. Light chips: `--ice-soft` with `--ice-ink`. Dark chips: `--graphite` with `--on-dark` and a 6 px `--ice` LED dot (`box-shadow: 0 0 6px var(--ice)`), e.g. the hero's "Puzzleware" tag and the fit card's title.
- **Status chips**: fits = `--ok` on `#DFF0E7` (5.45); loose = `--warn` on `#FBF1DC` (5.93); tight or won't fit = `--signal` on `--signal-soft` (5.62).
- **Step badges** (the puzzle is the concept, so it stays): the puzzle-piece mask filled `--graphite`, a numeral in Space Grotesk 600 `--on-dark`, and a 2 px chrome edge from a second masked layer behind it.
- **Tabs and segmented controls**: a `--ground-2` track; the selected option is graphite with on-dark text and the LED line (on the fit card: ice with graphite text).
- **Swatches**: 44 px circles with a 2 px white inner ring and a 1 px `--line-strong` outer ring; selected = a 2 px `--ice-ink` ring plus an ink check on a white dot, which reads on any colour.
- **Dashed boxes** (drop zone, empty outfit, kit, collective start): 1 px dashed `--line-strong`.
- **Forms**: the field title sits above the input and the hint goes under it (CSS `order`), so inputs in a row line up however long a hint is. Placeholders use `--ink-3`.
- **Pattern and layout drawings**: drafting code writes black-on-white SVG for print and download. On screen, CSS in `.pattern-view`/`.layout-view` swaps in Source Code Pro, ink strokes and cool piece tints (steel `#C9CED6`, lilac `#C7C0D8`, ice `#BFD6DF`, pale steel `#D9DDE2`; every piece is also named by its label), and shows only piece names on the pattern.
- **Assistant runtime**: inside `#agent-app` every button, input and select uses Source Code Pro and is at least 44 px tall. Primary actions are graphite pills with the LED line, secondary actions are white pills with a steel edge. The status badge is restyled in the palette ("API key required" = signal on signal-soft). Agent-list icons are the monogram (this studio) and masked puzzle pieces (partners), not the runtime's emoji.
- **Honesty about scope**: the hero carries an "In the studio" note (`#studio-scope`) that says what the tools draft right now; never let copy promise more than the tools do. Demo and fictional notices stay.

## Prints (finishes) and the 3D preview (`js/config.js`, `js/chrome-prints.js`, `js/preview3d.js`)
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

## Editorial pages (homepage chapters and `collection/`)
Structure after Editorial Portfolio Chapters (MIT; our own content): one opening image, then
chapters that show each look whole, then the one detail that explains it (larger, deliberately
cropped, one caption line), then the next look. A few techniques (type scale, mask reveal) after
Award Website Builder (MIT); nothing from the fashion brand that builder drew on.

- **Frame**: near-black `#0E0F12`, warm white text `#F2EDE4` (17.0 on the frame), secondary
  `#BFB8AC` (9.6), hairline rules `rgba(242, 237, 228, .18)`. Almost no shadow, radius 3 px on images.
- **One muted colour field per look**, the same colour the stills are rendered on, so a picture runs
  into its panel: the look's main colour mixed into a light grey (a near-black look stands on pale
  grey), from `js/lookbook-plan.js` `editorialStyle`, recorded in `media/looks/stills.json` `fields`
  by `scripts/render-stills.cjs`. The stills and the Lookbook are shot on a dark satin form beside a
  pale or coloured top and a light warm grey form beside a near-black or mirror top, arms lowered to
  13 degrees (swung 20 degrees forwards for the side views); the workspace keeps its A-pose.

  | Look | Field | Look | Field |
  |---|---|---|---|
  | ORBIT (and the four moves) | `#AEB2B6` → `#8F9295` | MERIDIAN | `#A2989C` → `#857D80` |
  | COMET | `#AEB2B6` → `#8F9295` | HALF-MOON | `#B498A1` → `#947D84` |
  | PLEAT STATIC | `#B6BFC5` → `#959DA2` | FAULT LINE | `#B498A1` → `#947D84` |

  Chapters alternate the dark frame with a whole chapter on its field's top colour; text there is
  ink `#121317` (at least 6.4 on every field) and captions `#2E2B27` (at least 4.86). "Design your own" switches to warm white with one
  signal-red action (`#B3122B`, white on it 6.91).
- **Type**: look names in Unbounded 700; display lines and notes in Space Grotesk 500/600; labels,
  captions and numbers in Source Code Pro (uppercase labels letter-spaced .1–.18em). No other fonts.
- **Grid**: 12 columns, 40–64 px side margins on desktop, 16 px gutters on a phone. On a phone the
  whole look is about two thirds of the width and the detail the full width: the change of scale.
- **Motion** (`js/editorial.js`): a mask reveal on images and a 10 px rise on text, 560–720 ms,
  `cubic-bezier(.22, .61, .36, 1)`, staggered 55 ms; images scale at most 1.02 on hover. Off under
  reduced motion; no scroll hijack, no parallax. Nothing is hidden when JavaScript is off.
- **Collection pages** (`studio/collection/`, made by `node scripts/build-collection.mjs` from
  `config.js PRESETS`, `media/looks/stills.json` and `scripts/collection-template.html`): static HTML,
  no agent runtime, readable without JavaScript. Each look page: front, back, side, the detail and a
  movement still, the note, the brief, the Fashionpedia terms, the pattern status and "Open in the
  studio" (`../?look=<id>#preview`).

## Stills (`media/looks/`)
Every picture of a look on the public pages is a WebP still rendered from the studio's own 3D figure,
with the shot planner the Lookbook uses (`js/lookbook-plan.js`): front, back, side (towards the open
or asymmetric side), the detail that explains the design, and one movement frame (mid-stride, or
three-quarter from behind mid-turn). "Puzzleware in four moves" uses ORBIT's pieces: unzip a bell
sleeve from its armlet, zip on gauntlets, change the knee pencil length for a floor length, turn the
chrome crop inside out to oxblood.

To render them again (after a look changes): start the local sites
(`bash scratch/servers/start.sh`), then `node scripts/render-stills.cjs` (or `--only orbit,moves`)
and `node scripts/build-collection.mjs`. Shots are 800 px wide (2:3, the detail 4:5) and 400 px,
WebP quality 0.72. Budgets: the opening still at most 45 KB at 400 px and 110 KB at 800 px; every
other still at most 16 KB at 400 px and 40 KB at 800 px; all stills together at most 1.6 MB
(today about 0.75 MB). `studio/tests/collection.test.mjs` checks the budgets, the alt text and that
the pages match the build. The earlier hero film was retired in this release: it showed the old
outfit and cost about 1 MB on a phone.

## The collective sites

### Designer shops (`designers/_template`, synced to `designers/pipacs` and `designers/kavics`)
Edit the template and the four site-owned files only (`js/catalogue.js`, `theme.css`,
`brand/favicon.png`, `README.md`), then run `node designers/sync.mjs`. The template's default tokens
are the studio's core palette under shop names: `--bg #EEF0F2`, `--bg-2 #E2E5E9`, `--panel #F8F9FA`,
`--ink #14171C`, `--ink-2 #3D434C`, `--line #C6CBD2`, `--line-strong #737B86`, `--primary #1C1F25`,
`--accent #0B6477`, `--accent-soft #DDF3F7`, `--led #7FD8E6`, `--ok #1E6B4A`, `--bad #B3122B`. Same
grid ground, focus ring, buttons, chips and fonts as the studio (Unbounded, Space Grotesk, Source Code
Pro, in each site's `fonts/` with their OFL files). Each shop's monogram is the SZUGAR mark mask filled
with its own `--mark-fill`; the favicon is rendered from it and must still read as the S at 32 px.

| | SZUGAR × Pipacs | SZUGAR × Kavics |
|---|---|---|
| Look | Liquid thorn and liquid chrome, with one signal-red flash (the name still means poppy) | Mercury satin and pearl holo, calm and rounded |
| Prints | `thorn`, `chrome` | `flow` ("Mercury satin"), `holo` |
| Plains (side 2) | Signal red, graphite, black | Pearl, lilac, ice, graphite |
| Grounds | `--bg #F1F2F4`, `--bg-2 #E4E6EA`, `--panel #F8F9FA` | `--bg #EFEEF2`, `--bg-2 #E6E4EE`, `--panel #FAFAFC` |
| Ink | `#14171C` (16.04), ink-2 `#3D434C` (8.90) | `#1D1B29` (14.65), ink-2 `#3E3B52` (9.31), headings `#2B2740` |
| Primary / accent | `#B3122B` (6.17 on bg; white on it 6.91), hover `#8E0E22` | iris `#4A4270` (7.89 on bg; white on it 9.11), hover `#37315A` |
| LED line | `#5E0A17` | lilac `#CDBFEA` |
| Headings | Unbounded 500, h1 and brand name 700 | Space Grotesk 500 |
| Radius | 12 / 20 px | 18 / 28 px |
| Monogram fill | chrome cut by one band of signal red | pearl and mercury with an ice-to-slate lower bowl |
| Under the header | one 3 px signal-red rule | the holo hairline |

**Swatches** on piece cards are four pre-rendered images in `brand/` (`swatch-thorn.webp`,
`swatch-chrome.webp`, `swatch-flow.webp`, `swatch-holo.webp`, 720 × 220, each under 12 KB), drawn from the
studio's `chrome-prints.js` and flat-lit, with a CSS gradient under each as a fallback. Each print has
one side-1 colourway across the collective, so one image per print is enough. No canvas renderer
ships to the shops. If a finish changes, re-run `scratch/futur/designers/render-swatches.cjs` and sync.

### The Remnant Room (`fabric-shop/`)
The same pearl-grey grid ground (32 px), with a slate masthead and footer: `--ground #ECEEF0`,
`--ground-2 #E1E5E9`, `--card #FAFBFC`, `--slate-900 #18222B` (masthead, footer, primary buttons),
`--on-slate #EEF2F5` (14.32), `--ink #18222B` (13.86 on ground), `--ink-2 #3F4A55`, `--ink-3 #535C66`
(5.13 at the grid crossing), `--line #CDD3DA`, `--line-2 #727C87` (controls), `--accent #7FD8E6` (ice,
on slate only), `--accent-ink #0B6477` (links and focus on light), `--low #805300` (low stock),
`--bad #B3122B`. Headings and the brand name are Space Grotesk 600 (self-hosted in `fonts/`); body text
is the system sans. Under the masthead runs the holo hairline. `theme-color` `#18222B`.

- Glyph and favicon: a chrome bobbin with an ice thread ring and a slate hub.
- Hero (from 900 px): a rack of five rolls on a slate rail (lamé, pearl holo, graphite ripstop,
  iridescent organza, clear TPU), drawn with SVG gradients and patterns, and a "0.5 m" swing tag.
- Under the hero, a strip of six decorative cloth swatches ("Cloth in the shop"), scrolling sideways
  on phones without any sideways page scroll.
- Fabric swatches are CSS (`.swatch--thorn`, `chrome`, `flow`, `holo`, `ripstop`, `mesh`, `organza`,
  `tpu`, `reflect`, plus `plain`, `twill`, `crepe`, `sheen`); thorn uses two pre-rendered images in
  `img/` (silver and graphite). Directional fabrics carry a "Directional" badge.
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

## Accessibility rules
- Text contrast at least 4.5:1 (3:1 for 24 px and up, or 18.66 px bold), measured on the real background, including the grid crossings. Controls and their borders at least 3:1.
- Ice, gold, chrome and holo never carry text on a light ground, and chrome and holo gradients never sit behind body text.
- Focus is always visible: ice-ink ring with a white halo on light grounds, ice ring on graphite.
- Interactive targets are at least 44 px on phones (buttons, tabs, nav links, segmented controls, swatches, check rows, assistant controls).
- Small type floor: 12 px, no exceptions.
- `scroll-padding-top` is `--head-h` + 8 px: about 100 px on desktop, 120 px from 820 to 860 px (where the masthead wraps to two rows), and 64 px below 820 px.
- Below 820 px the six step links leave the masthead: the same nav opens as the "Steps" sheet (48 px rows) from the bottom action bar, which also holds the next step and "Ask".
- No horizontal page scroll at 320, 390 or 768 px (check the wide Unbounded headings).
- `prefers-reduced-motion` turns off smooth scrolling, every transition and the editorial reveal, and the Lookbook's movement shows one frame with a Play button. Nothing on the page autoplays video. The page has no shimmer or sweep animations.
- The studio follows the system's light or dark setting (`color-scheme: light dark`; `data-theme` on `<html>` forces one). The 3D stage, pattern sheets and stills stay light, since they are pictures. The editorial chapters and collection pages are always on the near-black frame.
