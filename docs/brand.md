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
| `szugar-wordmark-700.webp` (+ `.png` fallback), `szugar-wordmark.webp` (1400 px) | Header wordmark. Use `<picture>`, `alt="SZUGAR"`, 40–52 px tall. Only on parchment or other light grounds. |
| `szugar-mark-gold.webp` | Monogram (heart-shaped S), charcoal with a gold inline. Light grounds. |
| `szugar-mark-print.webp` | Monogram filled with the DoFF 70s print. Works on light and charcoal grounds (footer, stamps). |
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
- The hero shows an outfit as its modules (bodice, sleeves, skirt base, skirt length) with gold
  dashed zips, one print per piece: poppy, stripe and a 70s wave.

## Accessibility rules
- Text contrast at least 4.5:1 (3:1 for 24 px and up). Gold never carries small text on light grounds.
- `:focus-visible` uses a 3 px crimson outline (caramel in the footer).
- Interactive targets are at least 44 px tall (buttons, tabs, nav links, swatches, check rows).
- No horizontal page scroll at 390 px; the step nav scrolls sideways inside itself on small screens.
- `prefers-reduced-motion` turns off smooth scrolling and the hero pieces' settle animation.
- Light theme only (`color-scheme: light`); a dark theme is not designed yet.
