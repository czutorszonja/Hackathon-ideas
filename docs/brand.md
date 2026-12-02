# SZUGAR brand: web design tokens and usage ("Chrome" line)

The SZUGAR Studio (`studio/`) is the reference implementation. Designer sites in the collective
(`designers/*`) reuse these core tokens and add their own accent; The Remnant Room uses the same
grounds with a slate masthead.

The Chrome line (December 2026) replaced the earlier warm, retro print look. The concept did not
change: Puzzleware modular pieces that zip on and off, reversible pieces, room to grow, the
SZUGAR Fit Standard (bands A–F or made to measure), a collective of independent designers on one
standard, deadstock cloth, and agents that work for the visitor. Only the aesthetic moved: mirror
silver, poured-chrome line work, pearl and soft holographic film, on cool pearl-grey studio grounds.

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
| `--display` | Unbounded 500 / 700 | h1–h3, big numbers, the film's caption line, the sign-off and footer motto. Headings use 500; the hero h1 (and the Pipacs brand name) use 700. Letter-spacing -0.01em, line-height about 1.15. Wide: check long words at 320 px (`overflow-wrap: anywhere` on the h1). |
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
- **Hero frame**: the film sits in a 1.5 px `--chrome` bezel (outer radius 22 px, inner 20 px). Behind it on desktop, a static white ring light (decor; it never crosses text).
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

Face names: a side-1 print is "`<label>` on `<colour>`" ("Liquid thorn on silver"); a plain is
its colour name ("Graphite"). Studio colours (ids are what the assistant uses): silver `#ADB1B6`,
pearl `#E6E3DE`, graphite `#2E333B`, gunmetal `#5A616B`, ice `#BFD6DF`, lilac `#C7C0D8`, signal red
`#B3122B`, black `#16181C`. The studio's default cloth is Liquid thorn on silver with a graphite
side 2. Textures are procedural (canvas) and seamless; the thorn tile is 768 px on desktop and
512 px on phones, built when the browser is idle, with a plain placeholder until it is ready.
Iridescence, clearcoat and sheen are switched on per material only when a face needs them; there
is no transmission. Zips and eyelets are chrome, the lacing cord is ice.

Within the SZUGAR Fit Standard the line uses high, V, boat and square necks; straight, bell,
bishop and puff sleeves; knee to maxi lengths; and straight, wide, flared or balloon legs.
Strapless and halter tops, cut-outs, corsets, capes, bra tops and cargo pockets are outside the
Standard, so the futuristic look comes from cloth, cut choices and chrome zips.

## The hero film (`media/hero-film.*`, `js/hero-film.js`)
A 14 s silent loop rendered from the studio's own 3D preview: one outfit of four pieces, separates
like the studio's cargo set (a high-neck bodice, gauntlet sleeves, a shorts base and knee legs, in
liquid thorn on silver), on the dress form, every join a chrome zip. A sleeve unzips and slides off,
Mercury bell sleeves slide on and zip, the knee legs drop away and liquid-chrome parachute legs zip
on, then the form turns once and the outfit is on its plain side, all matte graphite. A light sweep takes it back to the
start. The faces change in one cut as the form passes side-on, never a cross-fade.

The captions are HTML on pale plates (`rgba(248, 249, 250, .92)`, ink 16.75 on it), top left, clear
of the figure: an Unbounded 500 line, a Space Grotesk step line ("1 of 4") and a Space Grotesk side
label ("Side 1 · statement" with a chrome dot, "Side 2 · matte" with a graphite dot). The film's
backdrop is a vertical pearl gradient (`#F6F7F9` → `#E8EBEE` → `#CFD4DA`), kept light behind the
caption corner. It fills the banner slot (`.hero-media`, 16:10, at most 34 % of a phone screen and
smaller on short phones). On phones the order is the Puzzleware tag, headline, banner, one line of
copy, then one action, so "Start with your measurements" is on the first screen, clear of the
bottom bar. Banner media (webm + mp4 + poster) stays at or under about 1.2 MB. The render harness
lives in `scratch/futur/film/` (not committed).

To render it again: serve the repo root on port 8261, then from `scratch/futur/film/` run
`node render4.cjs "$(cat QUERY.txt)" frames 30` (the harness's `lower=skirt` query brings back the
earlier skirt version; 420 frames, 14 s at 30 fps; it imports the real
`preview3d.js`, `chrome-prints.js`, `draftOutfit` and `faceSpec`, so a change to the cloth shows up
in the film) and `POSTER_Q=2 bash encode3.sh frames 31 23 960` (VP9 crf 31, x264 crf 23, 960 px wide), then
copy `media3/hero-film.webm`, `hero-film.mp4` and `hero-film-poster.jpg` to `studio/media/`.
`README-chrome.txt` there records the settings and sizes of the committed film. If the outfit or
the story changes, update the `#film-desc` figcaption in `index.html` and the cues in
`js/hero-film.js` to match.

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
- `prefers-reduced-motion` turns off smooth scrolling and every transition, and shows the hero film as a still with a Play button. The film never autoplays then, and it always has a pause control when it plays (WCAG 2.2.2). The page has no shimmer or sweep animations.
- Light theme only (`color-scheme: light`).
