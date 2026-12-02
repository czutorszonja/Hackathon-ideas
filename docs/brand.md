# SZUGAR brand: web design tokens and usage

The SZUGAR Studio (`studio/`) is the reference implementation. Designer sites in the collective
(`designers/*`) should reuse these tokens and add their own accent, the way each brand
extension was meant to get its own logo variant.

## Voice
Invite and inform. Honest, plain and calm: no pop-ups, no countdowns, no "only 2 left".
Agents serve the visitor and never push a sale. Recurring ideas: Puzzleware, grows with your
body, reversible (print side and plain side), made to measure or fit bands A–F, a collective of
independent designers on one Fit Standard, slow fashion that adapts to fast fashion, and
teaching the word *enough*.

## Logo and marks (`studio/brand/`)
| File | Use |
|---|---|
| `szugar-wordmark.svg` | **The web wordmark.** Traced from `szugar-wordmark.webp`: true charcoal `#303030` letterforms, a gold inline (gradient `#d2b385` → `#b49c84` → `#906c48`) with a fine glitter speckle, parchment pin-dots. Crisp at every size; `<img src="brand/szugar-wordmark.svg" alt="SZUGAR" width="1400" height="509">`. Header: 60 px tall on desktop, 30 px below 820 px (the phone masthead is one 56 px row). Sign-off band above the footer (`.signoff`): up to 760 px wide, the one place the glitter inline can really be seen. Light grounds only. Lockup: "STUDIO" (or a designer's name) in Source Code Pro 500, 12 px, uppercase, letter-spaced .3em, charcoal, after a 2 px gold rule. Not in Bungee, which outweighs the thin-line wordmark. |
| `szugar-wordmark-700.webp` (+ `.png`), `szugar-wordmark.webp` (1400 px) | The original raster with photo texture. Its dark strokes are warm brown (about `#59462f`), not charcoal, and its 1 px inline turns to noise below ~100 px tall: keep for print or social images, not the page. |
| `szugar-mark.svg` | Monogram (heart-shaped S), traced from `szugar-mark-gold.webp` like the wordmark. Light grounds. Used in the hero stamp (`.art-stamp`: a paper disc with a charcoal/gold/charcoal ring, 104 px; 52 px on the phone banner) and as the studio's icon in the assistant's agent list. |
| `szugar-mark-gold.webp` | The raster original of `szugar-mark.svg`. |
| `szugar-mark-print.webp` | Monogram filled with the DoFF 70s print. Its strokes contain pale print, so it falls apart on parchment and on charcoal, and below ~140 px it breaks into confetti: only on an **oxblood disc** with a gold ring, at 140 px or more (`.footer-stamp`, 152 px; 140 px on phones). |
| `favicon-64.png`, `apple-touch-icon.png` | `<link rel="icon" type="image/png" sizes="64x64">` and `<link rel="apple-touch-icon">`. |
| `puzzle-piece.svg` | Mask shape (knobs top and right, socket at the bottom) for step badges: `mask: url(brand/puzzle-piece.svg)` on a pseudo-element, so the text is not masked. |
| `jigsaw-tile.svg` | 120 px repeating jigsaw lines for the page background, rust at 16 % opacity. |

Do not recolour or stretch the wordmark. Leave clear space of at least the height of the S's
heart around it.

## Colour
| Token | Hex | Role |
|---|---|---|
| `--parchment` | `#EDE1C8` | Page ground |
| `--parchment-2` | `#E8DCC2` | Tracks (tabs, segmented controls) |
| `--paper` | `#F7F0E1` | Panels ("pattern paper") |
| `--paper-2` | `#FBF7EE` | Inputs, wells, chips |
| `--charcoal` / `--ink` | `#303030` | Body text; dark bands (footer, fit-band card) |
| `--ink-2` | `#5C4A3D` | Secondary text |
| `--ink-3` | `#6B5340` | Hints and captions |
| `--oxblood` | `#581213` | Headings, primary buttons, links, selected states |
| `--crimson` | `#BB1735` | Accent: focus ring, tags, link underline |
| `--gold` / `--gold-deep` | `#b49c84` / `#906c48` | Decoration only on light grounds (rules, zips, stamp rings) |
| `--caramel`, `--orange`, `--rust`, `--sage` | `#E4BF8E`, `#E8962E`, `#8C6447`, `#A69577` | Prints, illustration, accent bars. Rust is also the input border (4.6:1, meets the 3:1 rule for controls). |

Measured contrast (WCAG 2.1):

- On parchment: ink 10.2, oxblood 10.7, crimson 4.9, ink-2 6.5, ink-3 5.5.
- Fail as text on parchment: gold 2.0, rust 4.0, sage 2.3, orange 1.8, caramel 1.3.
- Gold text is fine on oxblood (5.3) and charcoal (5.1). Caramel on charcoal is 7.6.
- White on oxblood is 13.9, white on crimson 6.4, parchment on oxblood 10.7.

`--glitter` is a background (two speckle layers over a gold gradient) that imitates the
logo's gold-glitter inline. `.inline-rule` puts it between two charcoal lines, like the
logo's stroke, under the masthead and above the footer.

### Assistant runtime
`--ns-primary: #581213` (oxblood), `--ns-accent: #BB1735` (crimson); both carry white text.
`agent-manifest.json` `theme.primary` is `#581213`, because the runtime sets
`--ns-primary` from it. Inside `#agent-app`: `--ns-bg #FBF7EE`, `--ns-msgbg #EDE1C8` (must
differ from `--ns-bg`), `--ns-border #cdb994`, `--ns-muted #5C4A3D`, `--ns-font` Source Code Pro.

## Type (self-hosted in `studio/fonts/`, SIL OFL 1.1, latin subset)
| Token | Face | Use |
|---|---|---|
| `--display` | Righteous 400 | h1–h3, big numbers. A free stand-in for the brand face Synthemesc, which is not licensed for the web. Its round, streamlined 70s forms sit well beside the wordmark's line letters. |
| `--mono` (also `--sans`) | Source Code Pro 400/500/600, 400 italic | Body, labels, figures. The brand's own body face, set at 15–16 px, line-height 1.65, lines kept under ~72ch. |
| `--accent-font` | Bungee 400 | Sparingly: step numbers, band letters, tags such as "SIDE 1 · PRINT". Never for sentences. |

Tried and not chosen: Shrikhand (too heavy and italic next to the thin-line logo), Bagel Fat
One, Monoton (hard to read), Gloock and Fraunces (too bookish).

## Motifs
- Panels are pattern pieces: solid edge, a dashed stitching line 7 px inside, two balance
  notches on the top edge.
- Step badges are puzzle pieces (oxblood, crimson, charcoal in turn).
- The page ground is jigsaw lines over a 24 px pattern-paper dot grid.
- The hero banner is a 14 s silent film rendered from the studio's own 3D preview (`media/hero-film.*`,
  `js/hero-film.js`): one outfit of four pieces (bodice, sleeves, skirt base, skirt length) on the dress form.
  Every join shows its gold zip. A sleeve unzips and slides off, bell sleeves slide on and zip, the knee length
  drops away and a midi zips on, then the form turns once and the outfit is on its plain side. A paper wipe
  takes it back to the start. Side 1 is always a print (poppy, stripe) and side 2 one plain (oxblood).
  Pieces stay solid while they move and leave or arrive through the frame edge. The captions are HTML
  (Righteous in oxblood, a Source Code Pro step line, a Bungee "Side 1 · print" label), top left, clear of
  the figure. It fills the banner slot (`.hero-media`, 16:10, at most 34 % of a phone screen and smaller on
  short phones); the monogram stamp sits on its top right corner. On phones the order is the Puzzleware tag,
  headline, banner, one line of copy, then one action, so "Start with your measurements" is on the first
  screen, clear of the bottom bar, from 375 × 667 up. The film counts the four pieces the studio drafts: a pair
  of sleeves is one piece.
  To render it again, see `scratch/ux/hero-b/` (harness4, render4, then `encode3.sh <frames> 34 25 960`; not committed). The faces change in one cut as the form passes side-on, never a cross-fade.

## Components
- **Forms**: the field title sits above the input and the hint goes *under* it (CSS `order`), so inputs in a row
  line up however long a hint is. Placeholders use `--ink-3`.
- **Choice cards** (silhouettes) have a rust border (3:1 against paper); selected = oxblood border on accent-soft.
- **Swatches**: selected = an offset oxblood ring plus a check on a parchment dot, which reads on any colour.
- **Pattern and layout drawings**: drafting code writes black-on-white SVG for print and download. On screen, CSS
  in `.pattern-view`/`.layout-view` swaps in Source Code Pro, charcoal strokes and tinted pieces (caramel
  `#F1D9B4`, sage `#E2D9C4`, rust `#E3C9B3`, crimson `#EFD3CF`), and shows only piece names on the pattern
  because the 4–5 mm labels cannot be read at screen scale.
- **Assistant runtime**: inside `#agent-app` every button, input and select uses Source Code Pro and is at
  least 44 px tall. Primary actions are oxblood pills, secondary actions are outlined pills, as `.btn`.
  The status badge is restyled in the palette ("API key required" = oxblood on accent-soft with a crimson
  border). Agent-list icons are the monogram (this studio) and masked puzzle pieces (partners), not the
  runtime's emoji. Once the runtime has mounted, the page's own `#assistant-status` line is hidden, because
  the badge and the first chat message already say what to do; it still shows while loading or on failure.
- **Honesty about scope**: the hero carries an "In the studio today" note (`#studio-scope`) that says what the
  tools draft right now. Update or remove it when the outfit builder ships; never let copy promise more than
  the tools do.

## 3D preview fabrics (`js/config.js`)
The preview shows the brand's own cloth. `FABRIC_COLOURS` (ids are what the assistant uses), default oxblood:
oxblood `#581213`, crimson `#BB1735`, caramel `#E4BF8E`, orange `#E8962E`, rust `#8C6447`, sage `#A69577`,
parchment `#EDE1C8`, charcoal `#303030`. Each carries `motifs` ([motif, accent, dark, leaf]) that colour the
prints on that ground. `FABRIC_PRINTS`: plain, poppy, stripe, gingham — the collective's catalogue prints,
drawn by the preview's reversible-face print textures (`preview3d.js` `printTexture`). Gingham uses a cream
ground on dark colours. Still to come with the outfit builder: a side 1 / side 2 flip (`setFace`).

## Accessibility rules
- Text contrast at least 4.5:1 (3:1 for 24 px and up). Gold never carries small text on light grounds.
- `:focus-visible` uses a 3 px crimson outline (caramel in the footer).
- Interactive targets are at least 44 px tall (buttons, tabs, nav links, segmented controls, swatches, check rows, assistant controls).
- Small type floor: 12 px, no exceptions (tags, band sizes, the "STUDIO" lockup and fit-band labels are set in px or rem at 12 px or more).
- `scroll-padding-top` is `--head-h` + 8 px: about 100 px on desktop, 120 px from 820 to 860 px (where the masthead wraps to two rows), and 64 px below 820 px.
- Below 820 px the six step links leave the masthead: the same nav opens as the "Steps" sheet (48 px rows) from the bottom action bar, which also holds the next step and "Ask". On wider screens the top nav marks the step in view with `aria-current="step"`.
- No horizontal page scroll at 320, 390 or 768 px.
- `prefers-reduced-motion` turns off smooth scrolling and shows the hero film as a still with a Play button. The film never autoplays then, and it always has a pause control when it plays (WCAG 2.2.2).
- Light theme only (`color-scheme: light`); a dark theme is not designed yet.
