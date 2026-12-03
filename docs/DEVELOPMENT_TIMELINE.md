# SZUGAR: development timeline

A dated record of how this project was made, for future reference. It covers 28 November to 2 December 2026.
All times are UTC. Accuracy matters more than polish here: where something is uncertain, it says so.

## What SZUGAR is

SZUGAR is a clothing brand idea: modular, reversible **Puzzleware** that grows with your body. Pieces
(skirt and shorts bases, zip-on lengths and legs, bodices, zip-on sleeves) join with zips. Each piece is
a print on one side and a plain on the other. Independent designers can sell pieces that fit together,
because they all follow one shared rule book, the **SZUGAR Fit Standard**.

This repository is the brand's entry for the Open Agentic Web Challenge (Devpost, deadline 11 January
2027). It is four static websites. Each has its own AI agent network, which runs in the visitor's browser
on the visitor's own AI key:

- **SZUGAR Studio** (`studio/`): measure with a tape or a 3D scan, find a fit band (A–F) or go made to
  measure, build an outfit, see it in 3D, print the patterns.
- **SZUGAR × Pipacs** and **SZUGAR × Kavics** (`designers/`): two fictional designer shops.
- **The Remnant Room** (`fabric-shop/`): a fictional deadstock fabric supplier.

The studio's agent asks the other sites' agents for pieces and cloth, but only after the visitor allows it
on a consent card.

## Who did what

- **The concept, the brand and the design decisions are the founder's** (GitHub: `czutorszonja`, the
  SZUGAR founder). SZUGAR, Puzzleware, the reversible modular pieces, the designer collective that shares
  one set of making rules, made-to-order fit with body scans and 3D avatars, DIY patterns with deadstock
  kits, the black-and-gold logo and the brand look all come from the founder's own 2022–2023 work: two
  competition application drafts, a business report, a concept development report and an essay. The
  founder supplied the logo file. The founder chose the direction at each step: the pivot to SZUGAR,
  adjustable garments instead of fixed sizes, all garment families, two designer sites, and free
  look-alike fonts.
- **The code was written with AI assistance.** Claude Code (Anthropic's coding agent) wrote the code under
  the founder's direction, in one cloud session. Much of the work ran as automated workflows of several
  agents: builders, independent reviewers, testers and fixers. Every commit is authored as `czutorszonja`
  and carries a `Co-Authored-By: Claude` line.
- **The screenshots were captured automatically.** Those in stages 2 to 8 were taken by the test and
  review agents while they checked the work; nobody staged them for this document. They are picked from
  about 2,800 images (screenshots, pattern renders and a few copied brand files). Those in stage 10 were
  taken by a script on purpose, to record the current state. Those in stage 12 were taken by the workflow's
  own scripts, before and after the changes, and the two banner strips were put together for this document.
  All are shrunk to keep the repository small.
- **This document** was also written by Claude Code, on 30 November 2026, at the founder's request, and
  brought up to date the same evening (stages 9 and 10), on 1 December (stage 11) and on 2 December
  (stage 12). It was put together from the git history, the
  image files' times, the agents' own reports and the session record.

The drafting follows Aldrich, *Metric Pattern Cutting for Women's Wear*, adapted to the Fit Standard.

---

## 1. Idea and research (28 November 2026)

| Time (UTC) | What happened |
|---|---|
| 18:07 | The founder asks about the Open Agentic Web Challenge and suggests something with fashion design or pattern cutting. |
| 18:08 | Claude reads the challenge rules and clones the organisers' starter kit. It proposes an agent-run pattern-cutting studio with a partner fabric shop. |
| 18:11 | The founder asks for the garment to be animated on a person, and for a link to a shop (Etsy, or a fabric shop). |
| 18:15 | The founder asks for a 3D avatar made from a 360° scan of yourself, with typed measurements as the alternative. |
| 18:18 | The founder says to build it and save it to their GitHub repository. |
| 18:47–18:49 | The founder decides to keep Otari (the challenge's AI router) as the default provider and test with Claude. |

No screenshots exist from this stage: it was conversation and research.

## 2. First prototype: "Bias & Block" (28 November 2026, 18:19–19:14)

The first idea was a skirt-drafting studio called Bias & Block, with a made-up partner fabric shop,
The Remnant Room. Helper agents built the parts in parallel.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 18:41 | `dc9b08d` | Studio page shell, partner fabric shop, vendored Three.js. |
| 18:43 | `a10d9b2` | Measuring the body from an uploaded 3D scan, with a sample scan. 14 tests. |
| 18:51 | `55f8173` | Skirt block drafting (straight, A-line, flared), print-at-home tiles and fabric layout. 24 tests. |
| 18:58 | `b43f70a` | Fabric shop agent network and basket window. 49 shop tests. |
| 19:12 | `2fb90d0` | 3D preview: mannequin or scan body, fitted skirt with sway and walk. |
| 19:13 | `84fa881` | Studio assistant linked to The Remnant Room; project README. |
| 20:13 | – | All six commits pushed to the (empty) GitHub repository, after GitHub access was sorted out. |

![The Remnant Room fabric shop, first version](timeline/2026-11-28_1835_remnant-room-shop.png)
*28 November 2026, 18:35 UTC. The first version of The Remnant Room, the made-up partner fabric shop.*

![Scan measuring check](timeline/2026-11-28_1842_scan-measuring-check.png)
*28 November 2026, 18:42 UTC. Checking the scan measuring: the sample body sliced at bust, waist and hip.*

![Skirt block, A-line](timeline/2026-11-28_1851_skirt-block-a-line.png)
*28 November 2026, 18:51 UTC. An A-line skirt block drafted by the new engine: front, back and waistband.*

![Shop basket window opened by the studio](timeline/2026-11-28_1851_shop-basket-window.png)
*28 November 2026, 18:51 UTC. The shop's own window, where the visitor confirms a cut that the studio's agent asked to add.*

![3D skirt previews](timeline/2026-11-28_1911_3d-skirt-previews.png)
*28 November 2026, 19:11 UTC. 3D previews of the drafted skirts in different cloths, the last one on the sample scan.*

![Bias & Block studio page](timeline/2026-11-28_1913_bias-and-block-studio.png)
*28 November 2026, 19:13 UTC. The Bias & Block studio page at the end of the first day.*

## 3. Pivot to SZUGAR (29 November 2026, 16:36–17:32)

| Time (UTC) | Commit | What happened |
|---|---|---|
| 16:36 | – | The founder shares two earlier competition application drafts for their brand, SZUGAR, and asks whether the idea can work for the hackathon. |
| 16:37 | – | Claude summarises them: Puzzleware, reversible modular pieces, made-to-order fit with scans and 3D avatars, DIY pattern kits, a designer collective on shared making rules, zero waste. |
| 17:16 | – | The founder shares three older reports (a 2022 business report, a concept development report and a 2023 essay) and the SZUGAR logo file. The founder's direction: make the brand SZUGAR; the old A/B/C sizing was never finished, so drop it or widen it (for example A to F); patterns should be "sizable", with elastic, darts that ease or tighten and still look good, or sides that fold and button, so clothes grow with body changes. |
| 17:17–17:19 | `117e15f` | The founder's logo is converted to web formats; both monograms (black-and-gold and printed) are cut out. Pushed at 17:19. |
| 17:20–17:25 | – | Four questions to the founder. Answers: draft all garment families, bodice and sleeves included; use the adjustable features that "genuinely work and look well"; two designer sites; free look-alike fonts instead of the licensed display font. |
| 17:28 | `ef0ebbb` | SZUGAR Fit Standard v0.1 (bands A–F, adjusters, fixed joins) and the project plan. |

![SZUGAR wordmark, web version](timeline/2026-11-29_1717_szugar-wordmark-web.png)
*29 November 2026, 17:17 UTC. The founder's SZUGAR wordmark, exported for the web from the supplied logo file.*

![SZUGAR monograms](timeline/2026-11-29_1718_szugar-monograms.png)
*29 November 2026, 17:18 UTC. The two monograms cut out of the founder's logo file: black and gold, and printed.*

## 4. Build: modules, 3D outfits, brand, designer sites and supplier (29 November 2026, 17:32–21:38)

At 17:32 a workflow started seven builders in parallel: lower-body patterns, upper-body patterns, 3D
outfits, extra scan measurements, the SZUGAR look, the two designer sites and the deadstock supplier.
Independent reviews followed (see stage 5). At 19:12 the session hit its usage limit and the workflow
paused. It resumed at 21:37.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 17:32 | – | Build workflow starts. |
| 17:52–18:11 | – | First renders of the new modules: skirt base, shorts base, skirt lengths, trouser legs; scan measuring of arms and thighs. |
| 18:12–18:22 | – | Brand files, font specimen and the first SZUGAR studio page. |
| 18:23–18:34 | – | First 3D outfits: bodice, sleeves, skirts and trousers on the mannequin, with fit notes. |
| 18:24–18:48 | – | Designer monograms, SZUGAR × Pipacs and SZUGAR × Kavics sites, their bag windows. |
| 18:38–18:39 | – | The Remnant Room rebranded as the collective's deadstock supplier, with reversible pairs. |
| 19:12 | – | Usage limit reached; work paused. |
| 21:38 | `2af3cb1` | Work-in-progress checkpoint of everything built so far (233 files). 114 of 117 studio tests passed. It was first pushed as `feaa1d8`; the commit's author details were then corrected and it was re-pushed as `2af3cb1`, so `feaa1d8` no longer exists. |

**Patterns and scan**

![Skirt base in bands A, C and F](timeline/2026-11-29_1755_skirt-base-bands-a-c-f.png)
*29 November 2026, 17:55 UTC. The new skirt base drafted in fit bands A, C and F.*

![Scan measuring of arm and thigh](timeline/2026-11-29_1811_scan-limb-measuring.png)
*29 November 2026, 18:11 UTC. Scan measuring extended to the upper arm and thigh, shown as slices through the sample scan.*

**Brand identity**

![Type specimen](timeline/2026-11-29_1813_brand-type-specimen.png)
*29 November 2026, 18:13 UTC. Font specimen used to pick free look-alike fonts for the SZUGAR look.*

![Studio hero, desktop](timeline/2026-11-29_1822_studio-hero-desktop.png)
*29 November 2026, 18:22 UTC. The first SZUGAR Studio page: "Clothes that grow with you, piece by piece."*

![Studio hero, phone](timeline/2026-11-29_1822_studio-hero-phone.png)
*29 November 2026, 18:22 UTC. The same page at phone width (390 px).*

**3D outfits**

![3D outfit with fit notes](timeline/2026-11-29_1827_3d-outfit-gingham-fit-notes.png)
*29 November 2026, 18:27 UTC. A first full 3D outfit (V-neck bodice, bell sleeves, flared maxi skirt), with the fit notes for each piece.*

![Mixed 3D outfit](timeline/2026-11-29_1833_3d-mixed-outfit.png)
*29 November 2026, 18:33 UTC. Pieces in different prints combined into one outfit.*

**Designer sites**

![Designer monograms](timeline/2026-11-29_1836_designer-monograms.png)
*29 November 2026, 18:36 UTC. Each designer gets its own version of the SZUGAR monogram: Pipacs (left) and Kavics (right).*

![Pipacs bag window](timeline/2026-11-29_1845_pipacs-bag-window.png)
*29 November 2026, 18:45 UTC. Pipacs' own bag window, where the visitor confirms a piece the studio's agent asked to add.*

![Pipacs home page](timeline/2026-11-29_1847_pipacs-home.png)
*29 November 2026, 18:47 UTC. SZUGAR × Pipacs, a fictional designer with 70s folk prints.*

![Kavics home page](timeline/2026-11-29_1848_kavics-home.png)
*29 November 2026, 18:48 UTC. SZUGAR × Kavics, a fictional designer working in linen, hemp and indigo.*

**Deadstock supplier**

![Deadstock supplier, desktop](timeline/2026-11-29_1838_deadstock-supplier-desktop.png)
*29 November 2026, 18:38 UTC. The Remnant Room rebranded as the deadstock fabric supplier to the SZUGAR collective.*

![Reversible pair on a phone](timeline/2026-11-29_1838_deadstock-reversible-pair-phone.png)
*29 November 2026, 18:38 UTC. A fabric card on a phone, with its deadstock origin and suggested reversible pairs.*

## 5. Reviews and fixes (29 November 2026, 18:42 – 30 November 2026, 01:07)

An independent reviewer checked each part and tried to break it. Fixers then worked through the findings,
and reviewers checked again. The supplier finished its review before the pause; the rest ran after 21:37.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 18:42–19:12 | – | Reviews of the lower-body patterns, scan measuring, brand, 3D and supplier. |
| 21:39–01:05 | – | Review and fix rounds for patterns, 3D, scan, brand and designer sites. |
| 22:00 | `4e8d2dc` | Mid-way snapshot of fixes (scan measuring, patterns, 3D). |
| 22:02 | `87c7159` | Mid-way snapshot of fixes (bodice, sleeves, scan). |
| 01:07 | `13befb8` | Checkpoint: modules, 3D outfits, brand identity and designer collective sites. |

![3D review of print outfits](timeline/2026-11-29_1908_3d-review-print-outfits.png)
*29 November 2026, 19:08 UTC. A 3D reviewer's check of several outfits in different cloths.*

![Sleeve seam check](timeline/2026-11-29_2205_sleeve-seam-check.png)
*29 November 2026, 22:05 UTC. A fixer's check of a puff sleeve pattern, with each edge drawn in its own colour so the seams can be compared.*

![Studio hero with traced wordmark](timeline/2026-11-29_2337_studio-hero-traced-wordmark.png)
*29 November 2026, 23:37 UTC. The studio after the brand review, with the wordmark traced as a sharp vector.*

![3D review sheet](timeline/2026-11-30_0036_3d-review-sheet.png)
*30 November 2026, 00:36 UTC. A 3D reviewer's contact sheet of outfits in stripes and prints.*

![Side lacing and waist tabs in 3D](timeline/2026-11-30_0102_3d-lacing-and-tabs.png)
*30 November 2026, 01:02 UTC. Close-up of the bodice side lacing over its underlay, and the waist join, at a larger body setting.*

## 6. Integration (30 November 2026, 01:07–01:43)

The studio gained the outfit builder, the "see it on you" 3D view and an agent network linked to both
designers and the supplier.

![Outfit builder and 3D view](timeline/2026-11-30_0124_outfit-builder-and-3d.png)
*30 November 2026, 01:24 UTC. The studio's outfit builder, with pieces from the collective, above the 3D view and its "your body changes" slider.*

![Measure and fit band](timeline/2026-11-30_0135_measure-and-fit-band.png)
*30 November 2026, 01:35 UTC. Measuring with a tape, and the fit band card (A–F) with how much room each piece has.*

![Waist adjusters in 3D](timeline/2026-11-30_0135_3d-waist-adjusters.png)
*30 November 2026, 01:35 UTC. The button-tab waist adjusters shown on the 3D skirt.*

![Consent cards](timeline/2026-11-30_0142_consent-cards.png)
*30 November 2026, 01:42 UTC. Consent cards before the studio contacts Pipacs, Kavics or The Remnant Room. A test script raised the cards directly to check them; no AI model was involved.*

## 7. Verification (30 November 2026, 01:40–05:06)

Testing agents ran end-to-end checks across all four sites, plus accessibility, spec and code checks, with
fixes in between. The integrated build was then committed.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 01:40–05:04 | – | Three end-to-end rounds and three accessibility rounds, with fixes. |
| 05:06 | `39aeed6` | SZUGAR studio integrated with the designer collective and deadstock supplier. 486 tests passing at this point. |

![Kavics bag window for a made-to-measure piece](timeline/2026-11-30_0203_kavics-made-to-measure-bag.png)
*30 November 2026, 02:03 UTC. End-to-end test: Kavics' bag window for a made-to-measure bodice, with the join rule it keeps.*

![3D on a phone with body-change slider](timeline/2026-11-30_0242_3d-phone-body-changes.png)
*30 November 2026, 02:42 UTC. The 3D view on a phone: which side faces out, and the "your body changes" slider.*

![Designer offline message](timeline/2026-11-30_0311_designer-offline-message.png)
*30 November 2026, 03:11 UTC. Robustness test: one designer site is offline, and the studio says so and offers to try again.*

![Focus states check](timeline/2026-11-30_0317_focus-states-check.png)
*30 November 2026, 03:17 UTC. Accessibility check: visible keyboard focus on buttons and controls.*

![3D folk dress](timeline/2026-11-30_0417_3d-folk-dress.png)
*30 November 2026, 04:17 UTC. A full outfit in the 3D view during the third end-to-end round.*

## 8. Fix round (30 November 2026, 05:08–09:18)

A second workflow fixed the findings still open after the build. One agent worked on each area
(lower-body patterns, upper-body patterns, 3D, scan, studio, sites). Sceptical reviewers then tried to
refute each fix, and a final whole-site check ran before the commit.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 05:08 | – | Fix workflow starts. |
| 05:11–08:48 | – | Fixes and up to two review rounds per area. |
| 08:51–09:16 | – | Final whole-site end-to-end and pattern check. |
| 09:18 | `39b273b` | Fix round: trouser legs, sleeve joins, layouts, scan checks, accessibility and site fixes. 587 tests passing. Some issues stay open; they are listed under "Known issues" in `PLAN.md`. |

![Trouser legs before and after](timeline/2026-11-30_0511-0540_trouser-legs-before-after.png)
*30 November 2026, 05:11 and 05:40 UTC (two images side by side). Trouser legs before the fix (left), bulging into a vase shape, and after (right), running more smoothly from the zip join to the hem. The hems were not yet squared at this point; that was done in the next round (stage 9).*

![Sleeve join before and after](timeline/2026-11-30_0515-0523_sleeve-join-before-after.png)
*30 November 2026, 05:15 and 05:23 UTC (two images, one above the other). A band-C bell sleeve before (top) and after (bottom): the underarm seams now meet the zip edge square, so the join does not kink.*

![Scan check notes](timeline/2026-11-30_0600_scan-check-notes.png)
*30 November 2026, 06:00 UTC. The scan result now flags figures that may be off (for example, arms touching the body) instead of calling them good.*

![Side lacing on a larger body](timeline/2026-11-30_0728_3d-side-lacing-large-body.png)
*30 November 2026, 07:28 UTC. The bodice side lacing in 3D on a larger body setting, after the 3D fixes.*

![Supplier on a phone after the nav fix](timeline/2026-11-30_0736_supplier-phone-nav-fixed.png)
*30 November 2026, 07:36 UTC. The Remnant Room at phone width after the navigation fix, with its assistant section.*

**Final check before the commit**

![3D adjusters view](timeline/2026-11-30_0856_3d-adjusters-view.png)
*30 November 2026, 08:56 UTC. The 3D "adjusters" view: lacing and waist tabs shown on the outfit.*

![Cutting layout for a dress outfit](timeline/2026-11-30_0857_cutting-layout-dress.png)
*30 November 2026, 08:57 UTC. Pattern check: a cutting layout for a dress outfit on 140 cm cloth (bodice, cap and full sleeves, cuffs, skirt base and length, waistbands, adjuster tabs and lacing underlay). It says to buy 2 m.*

![Studio assistant after consent](timeline/2026-11-30_0906_studio-assistant-after-consent.png)
*30 November 2026, 09:06 UTC. The studio assistant in an automated test: it updates the measurements, asks to contact Pipacs, and the card shows "Allowed". The test replaced the AI provider's replies with scripted ones, so this is not a live model run.*

## 9. Fix round: patterns trued, hosting prepared (30 November 2026, 16:45–18:42)

At 16:45 UTC the founder asked for this timeline and for work to continue on the open issues. A third
workflow started at about 16:48. One agent worked on each area (patterns, hosting, studio), and
reviewers checked each fix. This timeline was written alongside it.

| Time (UTC) | Commit | What happened |
|---|---|---|
| 16:45 | – | The founder asks for the timeline and for work to continue. |
| 16:48–16:57 | – | First version of this timeline, with 43 images. |
| 16:50–17:23 | – | Pattern agent renders every trouser leg, sleeve and bodice in bands A, C and F and made to measure, before and after its changes. |
| 16:57 | `b92e003` | Work-in-progress snapshot: this timeline and the first pattern changes. |
| 16:58–17:18 | – | Hosting agent writes `deploy/origins.json`, `scripts/set-origins.mjs` and `deploy/DEPLOY.md`. |
| 17:22–17:59 | – | Studio fixes and their review. |
| 18:09 | `927db4a` | Work-in-progress snapshot: hosting scripts, deploy guide, pattern labels and fixes. |
| 18:25–18:36 | – | Second pattern review round. |
| 18:39–18:42 | – | Fresh screenshots of the whole project (stage 10). |

This round was still going when stage 10 was written: some pattern changes were in the working copy
but not yet committed. What follows is taken from the agents' reports, not checked again here.

**Patterns.** Trouser-leg and sleeve hems are now trued square to their seams, and the seams meet the
zip edge square. New tests check this (`studio/tests/garments-trued.test.mjs`). Made-to-measure legs
and shorts now keep the promised 5 cm of room even with a full thigh. Bell and bishop sleeve hems are
square. The "band X would fit" advice now names a band that does fit. Pattern labels are kept inside
the piece and off the stitching lines. A spike in the vent lap was removed, and the leftovers text now
counts the cloth you buy. Still open: the band F sleeve draft and the 3D view give slightly different
room (about 3.8 cm against 4.8 cm), and one browser test (units switch) sometimes fails.

**Hosting prepared, not yet live.** `deploy/origins.json` lists each site's address, locally and when
hosted. One command, `node scripts/set-origins.mjs`, points the four sites at each other's hosted
addresses, and `local` puts the committed files back byte for byte. It has its own tests. The plan is
Cloudflare Pages, one project per site, with Netlify as the alternative. Each site has a `_headers` file.
`deploy/DEPLOY.md` gives the steps and a checklist, written to be followed on a phone.

**Copy and site fixes.** The Remnant Room shows dates in British order. Designer copy now says the
made-to-measure join is "the band your measurements fall in". Bag and basket links are checked line by
line, with the right reason when one is refused. The shop's menu no longer spills over at 380 px. The
postcode check accepts a non-breaking space. The per-site READMEs no longer name a container path. In
the studio: the scan drop zone forgets a refused file's name, "Forget my scan" can always be reached,
typed figures are no longer overwritten, retrying one designer keeps the other's pieces, the page no
longer says "Looks good." while a scan figure is flagged, and the one-off wording now says how to get
in touch. Still open: the bridge page sets its phone viewport by script, and an offline designer logs
one console error. Older open issues are listed under "Known issues" in `PLAN.md`.

## 10. Current state (30 November 2026, 18:39–18:42)

Screenshots taken for this document from the local copies of all four sites, served on their usual
local addresses. They show the working copy at that time, including the uncommitted pattern changes.
The consent card was raised by a test script; no AI model was used. Nothing was bought: the bag window
was cancelled. All the automated tests (`npm test`, every site) passed on this working copy, in a run
that finished at 18:44 UTC.

**The studio, whole page**

![Studio full page, desktop](timeline/2026-11-30_1839_current-studio-full-page-desktop.jpg)
*30 November 2026, 18:39 UTC. The whole studio page at 1280 px wide, cut into three columns to fit:
measure, fit band, outfit, 3D, patterns, fabric, assistant.*

![Studio full page, phone](timeline/2026-11-30_1839_current-studio-full-page-phone.jpg)
*30 November 2026, 18:39 UTC. The same page at phone width (390 px), cut into five columns.*

**Outfit and 3D**

![Outfit builder](timeline/2026-11-30_1840_current-outfit-builder.png)
*30 November 2026, 18:40 UTC. The outfit builder with a full outfit: square-neck bodice, puff sleeves,
skirt base and midi length, all band B, each with its fit note and how it joins.*

![3D preview, both faces](timeline/2026-11-30_1841_current-3d-both-faces.png)
*30 November 2026, 18:41 UTC (two images side by side). The same outfit in 3D with side 1 (print) out,
left, and turned inside out to side 2 (plain), right.*

![Pieces from the collective](timeline/2026-11-30_1842_current-collective-pieces.png)
*30 November 2026, 18:42 UTC. Pieces in the visitor's band, read by the studio from the Pipacs and
Kavics sites' public catalogues.*

**Patterns and fabric**

![Trouser leg pattern](timeline/2026-11-30_1841_current-pattern-trouser-leg.png)
*30 November 2026, 18:41 UTC. Wide ankle trouser legs, front and back, band B.*

![Puff sleeve pattern](timeline/2026-11-30_1841_current-pattern-puff-sleeve.png)
*30 November 2026, 18:41 UTC. The elbow puff sleeve with its hem band and join band, band B.*

![Bodice pattern](timeline/2026-11-30_1841_current-pattern-bodice.png)
*30 November 2026, 18:41 UTC. The square-neck bodice: front, back, cap sleeve and lacing underlay, with
eyelets for the side lacing.*

![Print-at-home tiles](timeline/2026-11-30_1841_current-print-tiles.png)
*30 November 2026, 18:41 UTC. The first 8 of 16 A4 pages for the puff sleeve, with the 5 cm test square
and page labels. Put side by side here by the screenshot script; in the studio they go to the printer.*

![Fabric estimate](timeline/2026-11-30_1841_current-fabric-estimate.png)
*30 November 2026, 18:41 UTC. Fabric for the whole outfit: 1.9 m of each cloth at 150 cm wide, the
cutting layout and the leftovers.*

**Asking other sites**

![Consent card for Pipacs](timeline/2026-11-30_1841_current-consent-card-pipacs.png)
*30 November 2026, 18:41 UTC. The studio assistant asks before it contacts SZUGAR × Pipacs. The card was
raised by a test script; no AI model was involved.*

![Pipacs bag window on a phone](timeline/2026-11-30_1842_current-pipacs-bag-window-phone.png)
*30 November 2026, 18:42 UTC. Pipacs' own window on a phone, opened from the studio, where the visitor
confirms a piece before it goes in the bag. The test then pressed Cancel.*

**The other three sites**

![Pipacs home page](timeline/2026-11-30_1842_current-pipacs-home.png)
*30 November 2026, 18:42 UTC. SZUGAR × Pipacs.*

![Kavics home page](timeline/2026-11-30_1842_current-kavics-home.png)
*30 November 2026, 18:42 UTC. SZUGAR × Kavics.*

![The Remnant Room home page](timeline/2026-11-30_1842_current-remnant-room-home.jpg)
*30 November 2026, 18:42 UTC. The Remnant Room, the deadstock fabric supplier.*

## 11. Hosting and launch (1 December 2026, 22:45–23:10)

The founder created a free Cloudflare account and an API token from their phone. Claude Code then put
the four sites online on Cloudflare Pages, one project and one HTTPS origin per site:

| Time (UTC) | Step |
|---|---|
| 22:45 | Four Pages projects created: `szugar-studio`, `szugar-pipacs`, `szugar-kavics`, `szugar-remnant-room`. Each got the planned address, so no link between the sites had to change. |
| 22:46 | `node scripts/set-origins.mjs cloudflare --out deploy/dist` built the four sites with their live addresses, and wrangler uploaded each one with its `_headers` file. |
| 22:50–23:10 | Live checks, below. |

| Site | Address |
|---|---|
| SZUGAR Studio | https://szugar-studio.pages.dev |
| SZUGAR × Pipacs | https://szugar-pipacs.pages.dev |
| SZUGAR × Kavics | https://szugar-kavics.pages.dev |
| The Remnant Room | https://szugar-remnant-room.pages.dev |

**Live checks.**
- All four home pages answer 200 at desktop (1280 px) and phone (390 px) widths, with no console errors,
  no failed requests and no local address left in the page.
- The starter kit's `check_partner.mjs` passes for Pipacs, Kavics and The Remnant Room called from the
  studio, and for the studio called from Pipacs. Its only warning is that Cloudflare serves
  `action-bridge.html` at `action-bridge` (a redirect the runtime follows).
- On the live studio, with sample measurements, "From the collective" read the public catalogues of the
  two live designer sites across origins: 9 Pipacs pieces and 10 Kavics pieces in band B, each with a link
  into that designer's bag window.

![The live studio at szugar-studio.pages.dev](timeline/2026-12-01_live-studio-pages-dev.jpg)

![Collective pieces read live from szugar-pipacs.pages.dev and szugar-kavics.pages.dev](timeline/2026-12-01_live-studio-collective.jpg)

![SZUGAR × Pipacs live on a phone-sized screen](timeline/2026-12-01_live-pipacs-phone.jpg)

**Still to do:** a live test of the assistants with a real AI key (consent cards and confirm windows
between the live origins), the Devpost write-up and the demo video, before 11 January 2027. The sites were
uploaded directly from the build, so a push to GitHub does not update them by itself yet.

## 12. Simpler phone experience and a new banner (1 December 2026, about 23:20 – 2 December 2026, about 03:15)

**Why.** The founder asked for two things, looking at the sites on a phone. First, about the studio banner:
"maybe a video of showing how pieces are being assembled, taken the sleeve down, put a new sleeve etc,
something that shows the idea … but maybe less like a drawing, more professional looking". Second: "feels
like a lot of information, and a lot to look at and click, any way we can simplify the user experience?"
The founder set the direction; Claude Code did the work as one automated workflow of builders, a judge
panel, reviewers and fixers.

**Times are approximate.** They come from the modification times of the working files in
`scratch/ux/` (which git ignores) and the clock at the end, not from a log, so each can be a few minutes out.

| Time (UTC, approx.) | What happened |
|---|---|
| 1 Dec, 23:23–23:32 | "Before" screenshots of all four sites at phone (390 px) and desktop (1280 px) widths, plus a scripted visit on each. |
| 23:37 – 2 Dec, 00:18 | Two banner candidates built side by side: **A**, a technical flat drawn as an SVG animation (23:43–23:49), and **B**, a short film rendered from the studio's own 3D engine (first encode 00:14). |
| shortly after 00:18 | A judge panel compared them and chose **B** (below). |
| 00:27–01:15 | Phone layouts simplified on all four sites ("after" shots: designers 00:42–00:55, studio 01:01–01:15, The Remnant Room 01:09–01:14). |
| 01:22–02:06 | The film reworked after the judges' notes and fitted into the studio's hero; checked at 320, 375, 390 px and 1280 px (02:03). |
| 01:59 | Work-in-progress commit `41e1bf0`. |
| 02:23–02:30 | Independent review of all four sites. |
| 02:28–03:01 | Fix round: studio, The Remnant Room, the designer template; agent contract checks; the film rendered once more (02:53–03:00). |
| 03:08–03:10 | Final verification. |
| about 03:15 | This section written. |

**The two banner candidates and the judges' decision.** The judges looked at every phone and desktop
frame of both, the full-page screenshots, the reduced-motion stills and frames pulled straight from the
film.

- **A (technical flat)** told the clearest story: the pieces part along gold zip lines, slide away, and
  the knee length drops and is swapped for a midi. It was very light (59 KB, no extra requests). But, in the
  judges' words, "this is still a drawing": a cleaner one, a well-made line sheet, but flat fills and stiff
  sleeves still read as a vector illustration, which is what the founder wanted to move away from. On a
  phone the garment was only about 200 px tall, and on desktop the banner was cut off at the fold.
- **B (film from the 3D engine)** was what the founder asked for: a real outfit on a dress form, soft
  studio light, warm paper and believable drape. It uses the same engine as the studio's "See it on you"
  step, so the banner is an honest preview of the product. It weighs about 0.6 MB per visit.
- **Winner: B**, but "not yet ship quality". The judges found no readable zip on screen (so "Unzip a
  sleeve" looked like a sleeve sliding down the arm), sleeves turning see-through while still on the arm, a
  double-exposed outfit at the loop's cross-fade, and a muddy inside-out step.

The shipped film fixes those: a gold zip shows on every join in every frame, pieces stay solid and leave
or arrive through the frame edge, the inside-out step is one full turn of the form with the faces swapped
in one cut as it passes side-on, and a paper wipe takes it back to the start. It is 14 s, 960 × 600, silent,
as WebM (VP9) and MP4 (H.264) with a poster image: 950,429 bytes in all with its script. Captions are
HTML, top left. It has a 44 px pause button, and with reduced motion it shows a still with a "Play the film"
button and never plays by itself.

![Banner candidates A and B](timeline/2026-12-02_0014_banner-candidates-a-b.jpg)
*1–2 December 2026, frames from both candidates at the same steps (A drawn 23:49 UTC, B encoded 00:14
UTC): five pieces, unzip a sleeve, zip on another, change the length, turn it inside out. Top: A, the
technical flat. Bottom: B, the first film from the 3D engine, which the judges chose. Put side by side for
this document.*

![Frames from the shipped banner film](timeline/2026-12-02_0300_banner-film-frames.jpg)
*2 December 2026, 03:00 UTC (file time of the shipped film). Six frames pulled from
`studio/media/hero-film.mp4` and cropped to the dress form: gold zips on every join, a puff sleeve unzips,
bell sleeves zip on, the knee length drops, a striped midi zips on, then the form turns and the outfit is on
its plain side.*

**What was simplified.** Presentation only: no agent action, network, `standard.js` copy or studio page API
changed, and everything a visitor or an agent could do before can still be reached. A shared helper,
`js/ux.js` (the same file on every site), opens a folded section when something inside it changes, so an
agent's change is always visible.

- **Studio.** On phones the six step links left the masthead, which is now one 56 px row. A bottom bar
  shows where you are, the next step as one button, "Steps" (the same links as a sheet) and "Ask". The first
  screen is the Puzzleware tag, headline, banner, one line of copy and one action, "Start with your
  measurements". Long notes fold behind "More". The outfit presets got short labels and show which one is
  in use, the fabric totals are said once, and before an AI key is set "Ask" goes to the settings, with one
  filled button there instead of three.
- **SZUGAR × Pipacs and SZUGAR × Kavics** (edited once in `designers/_template`, then synced). A one-row
  header with Pieces and Bag, a one-line demo notice, a smaller monogram, the pieces nearer the top with the
  band picker and a folded filter ("Filter · 9 pieces"), and "Ask" at the bottom.
- **The Remnant Room.** A shorter introduction, a one-line demo notice, search, "Filters" and "Reversible
  pairs" near the top, and the first fabric on the first screen, with "Ask" at the bottom.

![Studio on a phone, before](timeline/2026-12-01_2323_studio-phone-before.jpg)
*1 December 2026, 23:23 UTC. Before: the studio's first screen on a phone (390 × 844), with the flat
drawing as the banner.*

![Studio on a phone, after](timeline/2026-12-02_0309_studio-phone-after.jpg)
*2 December 2026, 03:09 UTC. After: one masthead row, the film in the banner, one action, and the bottom
bar with "Steps" and "Ask".*

![SZUGAR × Pipacs on a phone, before](timeline/2026-12-01_2323_pipacs-phone-before.jpg)
*1 December 2026, 23:23 UTC. Before: SZUGAR × Pipacs on a phone.*

![SZUGAR × Pipacs on a phone, after](timeline/2026-12-02_0309_pipacs-phone-after.jpg)
*2 December 2026, 03:09 UTC. After: the pieces, the band picker and the filter are on the first screen.
SZUGAR × Kavics has the same layout.*

![The Remnant Room on a phone, before](timeline/2026-12-01_2330_remnant-room-phone-before.jpg)
*1 December 2026, 23:30 UTC. Before: The Remnant Room on a phone.*

![The Remnant Room on a phone, after](timeline/2026-12-02_0309_remnant-room-phone-after.jpg)
*2 December 2026, 03:09 UTC. After: search, filters and the first fabric on the first screen.*

**Review.** An independent review (02:23–02:30) found only minor issues: three equal filled buttons in
the assistant's settings, a fit heading hidden under the masthead and a repeated "Next" button, preset
labels cut off with no selected state, the fabric total said three times, the main action hidden behind
the bar on a 320 × 640 screen, two "Back" buttons at once, and a cross-fade in the film's inside-out step.
All were fixed in the fix round (02:28–03:01). Two small notes stay open and are listed in `PLAN.md`.

**Verification** (03:08–03:10, on the working copy):
- `npm test`: 483 of 483 pass (studio 288, The Remnant Room 69, Pipacs 60, Kavics 60, hosting scripts 6).
- `build_network.mjs --check` is up to date for all four networks. The studio's instructions are still
  4,855 characters (budget 5,000), and a studio model request in the contract check was about 16,300
  characters.
- `designers/sync.mjs`, run on a copy, gives files identical to `designers/pipacs` and `designers/kavics`;
  all four copies of `standard.js` are byte-identical; the committed origins are still the local profile.
- `node scripts/set-origins.mjs cloudflare --out …` builds all four hosted sites, banner files included,
  and leaves the repository on local.
- Playwright at 390 × 844 (touch) and 1280 × 900: all four sites load with no console errors and no
  sideways scroll. Agent contract checks, with a mocked AI model (no real model was used), ran the
  studio assistant through consent cards for Kavics and The Remnant Room, the bag and basket windows, and
  a declined consent, and ran each site's own actions.

The live sites on Cloudflare Pages were updated afterwards from commit `993ed7c` (2 December, about 03:20 UTC). `check_partner.mjs` passes again from the studio to Pipacs, Kavics and The Remnant Room, and from Pipacs to the studio; all four load with no console errors and no sideways scroll at 390 and 1280 px, and the studio film plays.

## 13. A futuristic line for the whole brand (2 December 2026, about 05:20–09:30)

**Why.** The founder asked, after seeing the new banner: "i like the video concept now, but i don't like
the patterns and the style of the dress. maybe we can create a futuristic line, since it is a tech
hackathon anyway, so we can make something that is more tech-techno style or something, not this
bohemian, slow-living farm aesthetic. i sent some reference images for the style". Asked how far it
should go, the founder chose: "Whole brand: new futuristic garments, prints and fabrics on all four
sites, and the site styling (colours, backgrounds, banner) restyled to match. Logo kept."

The founder's five reference images are third-party mood pictures. They were used only as mood:
nothing was copied or traced from them, they are not in the repository, and they are not described here. The concept did not
change: Puzzleware pieces that zip on and off, reversible pieces, room to grow, the SZUGAR Fit Standard
(bands A–F or made to measure), a collective of designers on one standard, deadstock cloth, honest demo
notices and the agents. The logo files were not touched. The founder set the direction; Claude Code did
the work as one automated workflow of direction builders, a judge panel, a planner, five builders,
reviewers and fixers.

In the same request the founder asked for the live sites to update by themselves. Since commit `1663e68`
(05:23) a GitHub Action (`.github/workflows/deploy.yml`) uploads the four sites to the existing
Cloudflare Pages projects on every push to `main`, once two repository secrets are set
(`deploy/DEPLOY.md`, "Automatic updates"). The projects were made by direct upload, which Cloudflare
cannot switch to its own Git connection later, so GitHub does the upload.

**Times are approximate.** They come from the modification times of the working files in
`scratch/futur/` (which git ignores), the git log and the clock at the end, so each can be a few minutes out.

| Time (UTC, approx.) | What happened |
|---|---|
| 05:23–05:46 | Automatic deploys from GitHub (commits `1663e68`, `0c7eda7`) and `PLAN.md` marked "in progress" (`ab9fd8f`). |
| 05:30–05:34 | Audit of every place the old look lives (styles, copy, prints, fabric ids, test pins) and "before" screenshots of all four sites. |
| 05:44–06:24 | Three directions built side by side, each in its own throwaway copy of the studio (Pearl and Chrome done by 06:02, Y3K by 06:24). |
| about 06:25–06:35 | A judge panel compared the three and chose **Chrome** (below). |
| 06:35–06:40 | One build plan for all four sites, with every colour pair's contrast worked out. |
| 06:48–07:37 | Five builders in parallel: the studio's 3D and data, the studio site, the designer template, The Remnant Room, then the first "after" shots (07:08–07:37). |
| 07:42–07:57 | The banner film rendered and encoded in the new look. |
| about 08:00–08:39 | Independent review of all four sites at phone and desktop sizes. |
| 08:42–09:15 | Fix round on every site; the film re-staged as separates and rendered again (08:57–09:11). |
| 09:18–09:24 | Final verification. |
| about 09:30 | This section written; the round committed and pushed straight after (see Commits). |
| 09:35–09:40 | Commit `8b2c80f` pushed; the GitHub Action deployed all four sites (run 46852486416, success). Live checks: check_partner passed in all four directions; Playwright at 390 px on the live sites showed 0 errors and no sideways scroll. |

**The three directions and the judges' decision.** Each direction was a working proof: the studio with
its own prints, colours, fonts and 3D finishes, shot on a phone and checked in the 3D preview.

- **Pearl** ("Sacred tech"): pearl and silver, a calm liquid-chrome column dress, a soft holographic
  film and a fine traced line print. **1 vote.**
- **Chrome**: mirror-silver cloth with raised poured-chrome line work, on cool pearl-grey grounds, with
  matte plains on side 2. **2 votes, chosen.**
- **Y3K**: a holographic top with graphite ripstop cargo trousers, an ice-blue LED accent and a
  technical grid. **0 votes.**

The plan took Chrome and folded in the best of the others: Y3K's clean liquid-chrome recipe (not a
hammered foil) and its strip of cloth swatches for The Remnant Room, and Pearl's mercury satin, pearl
holo and vertical lamé folds. The judges' one must-fix was the thorn line work: in the proof it read as
twigs, so it was redrawn as a few thick, smooth tendrils with hooked spikes and open oval cells, so that
it reads as sculpted chrome at full-body size.

![The three direction proofs on a phone](timeline/2026-12-02_0623_direction-proofs.jpg)
*2 December 2026, 06:01–06:23 UTC. The studio's first screen on a phone (390 × 844) in each direction's
proof: Pearl (left), Chrome (middle, chosen) and Y3K (right). Three screenshots put side by side for
this document.*

**What changed on each site.**

- **Garments (studio).** The default outfit is now separates, the preset `cargo-set`: a high-neck
  bodice, straight wrist ("gauntlet") sleeves, a shorts base and ankle balloon ("parachute") legs. The
  other presets are `column` (the same top with a straight maxi) and `wide-legs` (the old trousers
  preset). No pattern or Fit Standard rule changed and nothing is drawn that is not on the printed
  pattern; the only new 3D detail is the bodice's centre-front zip, which the pattern already has.
  Strapless and halter tops, cut-outs, corsets, capes, bra tops and cargo pockets are outside the
  Standard, so the new look comes from cloth, cut choices and chrome zips.
- **Faces and finishes.** One print list on every site: `thorn` (Liquid thorn), `flow` (Mercury),
  `chrome` (Liquid chrome), `holo` (Pearl holo) and `plain`. The colours are silver, pearl, graphite,
  gunmetal, ice, lilac, signal red and black. The default cloth is Liquid thorn on silver with a matte
  graphite side 2. A new `studio/js/chrome-prints.js` draws seamless canvas textures and per-pixel
  metal, roughness and bump maps; the thorn tile is 768 px on desktop and 512 px on phones, built when
  the browser is idle. The 3D lighting became a cool studio with strip lights and a ring light; zips and
  eyelets are chrome and the lacing cord is ice. The poppy, gingham, stripe, linen and indigo prints are gone.
- **Styling (all four sites).** Pearl-grey grounds with a faint 28 px technical grid, white cards,
  graphite buttons with a thin ice "LED" line, chrome bezels and holographic hairlines used only as
  decoration, never behind text. Fonts: Unbounded (headings), Space Grotesk (labels) and Source Code Pro
  (body), all self-hosted with their OFL licences; Righteous, Bungee and Newsreader were removed. The
  logo files are unchanged; on dark bands the monogram sits on a white plate. Full tokens are in
  `docs/brand.md`.
- **Banner film.** The same 14 s story, now in separates: four pieces in liquid thorn on silver, a
  gauntlet sleeve unzips and leaves, Mercury bell sleeves zip on, the knee legs drop away and
  liquid-chrome parachute legs zip on, the form turns once and the outfit is matte graphite, then a band
  of light sweeps across. The film is on a pale pearl backdrop with a static ring light, and the caption
  corner stays light (ink contrast about 16). WebM, MP4 and poster: 1,070,376 bytes. The figcaption was
  rewritten to match. The small mark noted after the turn in stage 12 is now plainly the ice lacing cord
  at the bodice side.
- **SZUGAR × Pipacs and SZUGAR × Kavics** (edited once in `designers/_template`, then synced). Pipacs is
  liquid thorn and liquid chrome with one flash of signal red (still named after the poppy); Kavics is
  mercury satin and pearl holo with pearl, lilac, ice and graphite plains, with Space Grotesk headings so
  the two shops do not look alike. All 19 pieces got new names, ids and descriptions but kept their stock,
  band prices and made-to-measure prices. Swatches are four small pre-rendered images (each under 12 KB)
  drawn from the studio's own textures, and the favicons were re-rendered from the new monogram fills.
- **The Remnant Room.** A slate, pearl-grey and ice palette, Space Grotesk headings, a chrome bobbin as
  its glyph, a rack of five technical rolls in the hero and a strip of cloth swatches under it. Ten folk
  fabrics were replaced in place (ripstop nylon, holographic PU, reflective cargo twill, metallic tulle
  mesh, mercury satin, iridescent organza, liquid thorn foil satin, liquid lamé, matte crepe-back satin,
  satin-back twill) and clear TPU film was added: 22 fabrics, the technical ones listed first. The six
  reversible pairs match the studio's prints (thorn-graphite, thorn-pearl, chrome-black, chrome-silver,
  holo-lilac, flow-ice). Search now ignores accents, so "lame" finds lamé.
- **Contract changes.** The print enum, the studio's colour and preset ids, the designers' piece ids and
  ten fabric ids changed, the same way on every site that reads them (the studio reads the designers'
  catalogues and The Remnant Room's fabrics). Catalogue fields and order, side 2 always plain, order
  references, the agents' allowed callers, consent cards and confirm windows did not change. Tests that
  pinned the old names were moved to the new ones with the same intent; none was deleted or skipped.

![The studio on a phone, before the restyle](timeline/2026-12-02_0534_studio-phone-before-restyle.jpg)
*2 December 2026, 05:34 UTC. Before: the studio's first screen on a phone (390 × 844), warm parchment
and a folk-print dress in the film.*

![The studio on a phone, Chrome line](timeline/2026-12-02_0919_studio-phone-chrome-line.jpg)
*2 December 2026, 09:19 UTC. After: pearl grid ground, graphite button with the ice line, the film in a
chrome bezel (caught mid-film, "Unzip a sleeve").*

![SZUGAR × Pipacs on a phone, before the restyle](timeline/2026-12-02_0534_pipacs-phone-before-restyle.jpg)
*2 December 2026, 05:34 UTC. Before: SZUGAR × Pipacs, "70s folk prints, poppies and market stripes".*

![SZUGAR × Pipacs on a phone, Chrome line](timeline/2026-12-02_0920_pipacs-phone-chrome-line.jpg)
*2 December 2026, 09:20 UTC. After: liquid thorn and liquid chrome with a signal-red quiet side; the
monogram in chrome cut by one red band. SZUGAR × Kavics has the same layout in pearl and iris.*

![The Remnant Room on a phone, before the restyle](timeline/2026-12-02_0534_remnant-room-phone-before-restyle.jpg)
*2 December 2026, 05:34 UTC. Before: The Remnant Room, forest green and brass, cotton poplin first.*

![The Remnant Room on a phone, Chrome line](timeline/2026-12-02_0920_remnant-room-phone-chrome-line.jpg)
*2 December 2026, 09:20 UTC. After: slate masthead, "Technical deadstock, cut to the length you need",
and the cloth strip.*

![The three studio presets in the 3D preview](timeline/2026-12-02_0923_3d-presets-chrome-line.jpg)
*2 December 2026, 09:23 UTC. The studio's 3D preview at phone size (software WebGL): the cargo set on
side 1 (Liquid thorn on silver) and side 2 (matte graphite), the chrome column, and the wide legs
(framed close on the lower body). Four screenshots put side by side for this document.*

![Frames from the Chrome banner film](timeline/2026-12-02_0912_banner-film-frames-chrome-line.jpg)
*2 December 2026, 09:12 UTC (contact sheet of the final render). Six frames: four pieces on, bell sleeves
zipped on, the knee legs drop away, chrome parachute legs on, the form inside out in matte graphite, and
back to the start.*

**Review.** The independent review (about 08:00–08:39) found layout problems at 320 px (the fit card,
face cards, the assistant chat and the banner), a thorn swatch in The Remnant Room that read as barbed
wire, flat-looking designer swatches, a cut-off band select on the designer shops, warm grounds left on
Kavics, a search that missed "lamé" when typed without the accent, and the assistant not knowing that
"Mercury" means `flow`. All were fixed in the fix round (08:42–09:15), and the film was re-staged as
separates to match the studio's default outfit. What is still open is listed in `PLAN.md`.

**Verification** (09:18–09:24, on the working copy):
- `npm test`: 483 of 483 pass (studio 288, The Remnant Room 69, Pipacs 60, Kavics 60, hosting scripts 6).
- `build_network.mjs --check` is up to date for all four networks. Instructions: studio 4,856, Pipacs
  4,965, Kavics 4,963 and The Remnant Room 3,933 characters (budget 5,000). A studio model request in the
  contract check is about 15,950 characters (budget 16,000).
- `designers/sync.mjs` run again gives no difference; all four copies of `standard.js` and all five of
  `ux.js` are byte-identical; `runtime/` is untouched; the committed origins are still the local profile.
- `node scripts/set-origins.mjs cloudflare --out …` builds all four hosted sites.
- Playwright at 390 × 844 (touch) and 1280 × 900: all four sites load with no console errors, failed
  requests or sideways scroll; the film plays, and with reduced motion it stays still.
- The old folk words are gone from the sites' code and copy, except "Pipacs is Hungarian for poppy".

---

## 14. The design agent and an editorial site (2 December 2026, about 09:40 onwards; in progress)

**Why.** After the Chrome line went live, the founder's verdict was: "the garments look pretty bad, i
sent you reference photos, not only for the colour, but for the style of the garments, can you please
make them look cool? it does not need to be all chrome, the photos were more of a reference for the
style, or futuristic interesting shapes ... create something cool on the website, other than these
baggy - recoloured but same looking clothes". She asked for an agent on the live website that designs
original garments from reference photos, a description or both, and for the public pages to get a
fashion-editorial identity built around the garments.

**What this release changes** (plan written about 16:00–16:42 UTC; the plan, its critique and the
build evidence are in `scratch/design-agent/`, which git ignores):
- **A design spec for cut**, inside the unchanged Fit Standard joins: its vocabulary is adapted from
  GarmentCode's design parameters (MIT), including the left/right asymmetry block, strapless and
  one-shoulder tops, standing shoulders, collar curves, godets, multi-level skirts, per-side slits and
  asymmetric hems. The 3D renderer draws every value; the drafters draft the ones that pass their tests,
  and anything else is labelled a 3D concept.
- **The studio's assistant designs garments** with two tools: it reads reference photos in two steps
  after ChatGarment (Apache-2.0), names what it sees in Fashionpedia's vocabulary, writes a short garment
  brief and renders one coherent look, with a designer's note. Options follow Art Direct (MIT): two or
  three looks that differ in cut, shown in one colour on the same figure. A chosen look gets a Lookbook
  (front, back, side, the detail that explains it, movement). With measurements, the Pattern Making
  skill's drafting scripts run in the browser after the visitor agrees to a one-time download.
- **Six original example looks** replace the old outfits as the studio's ready-made looks: ORBIT,
  COMET, PLEAT STATIC, MERIDIAN, HALF-MOON and FAULT LINE. Warm colour is back (oxblood, ember,
  caramel); chrome or holo sits on one piece per look at most.
- **An editorial homepage and collection pages** (structure after Editorial Portfolio Chapters, MIT):
  an opening still of ORBIT, then chapters that show a look whole, then the detail that explains it,
  then the next look; "Puzzleware in four moves"; and static pages for each look in `studio/collection/`.
  All pictures are small WebP stills of the studio's own 3D looks (about 0.75 MB for all 68 files).
- **The hero film was retired.** It showed the old outfit and cost about 1 MB on a phone; its four-step
  story (unzip a sleeve, zip on another, change the length, turn it inside out) is now four stills.
- Every source used is credited with its licence in `studio/skills/ATTRIBUTION.md` and
  `studio/skills/LICENSES/`.

The founder's reference images were used only to test the reading of photos, in runs kept outside the
repository; they, screenshots that show them and descriptions of them are not in the repository.

**Times are approximate and the stage is not finished.** They come from the modification times of the
build folders in `scratch/design-agent/build/` (the last file each work package wrote): design spec
17:08, skirt and trouser drafting 17:35, knowledge pack and browser pattern engine 17:36, page state
18:08, bodice and sleeve drafting 18:33, agent tools 18:59, 3D renderer 19:22, example looks 19:44,
design workspace 20:13, editorial pages and stills about 20:50. The commits and the verification are
added when the release is committed.

![The six example looks as editorial stills](timeline/2026-12-02_2035_six-looks-editorial-stills.jpg)
*2 December 2026, 20:35 UTC. The six example looks, front view, each on its own colour field, as
rendered by `scripts/render-stills.cjs` from the studio's 3D figure: ORBIT, COMET, PLEAT STATIC,
MERIDIAN, HALF-MOON and FAULT LINE. Six stills put side by side for this document.*

![The homepage chapters on a phone](timeline/2026-12-02_2047_homepage-chapters-phone.jpg)
*2 December 2026, 20:47 UTC. The homepage's first chapter at 390 px: ORBIT whole, then the detail
that explains it (the bell sleeve hanging from an armlet below a bare shoulder), then the next look.
Cropped from one long screenshot.*

---

## Commits

All commits are authored and committed as `czutorszonja`, with a `Co-Authored-By: Claude` line. Times
are UTC.

| # | Commit | Date and time | Message | Files | Lines + / − |
|---|---|---|---|---|---|
| 1 | `dc9b08d` | 28 Nov 2026, 18:41 | Studio page shell, partner fabric shop, vendored Three.js | 22 | +13,661 / −0 |
| 2 | `a10d9b2` | 28 Nov 2026, 18:43 | Measure body from an uploaded 3D scan, with sample scan and tests | 4 | +49,044 / −0 |
| 3 | `55f8173` | 28 Nov 2026, 18:51 | Draft skirt block (straight, A-line, flared), print tiles and fabric layout | 3 | +1,672 / −2 |
| 4 | `b43f70a` | 28 Nov 2026, 18:58 | Fabric shop: agent network, site actions, shared bridge reads and basket window | 62 | +12,764 / −25 |
| 5 | `2fb90d0` | 28 Nov 2026, 19:12 | 3D preview: mannequin or scan body, fitted skirt with sway and walk | 4 | +2,159 / −0 |
| 6 | `84fa881` | 28 Nov 2026, 19:13 | Studio assistant linked to The Remnant Room; project README | 63 | +11,609 / −17 |
| 7 | `117e15f` | 29 Nov 2026, 17:19 | Add SZUGAR logo assets (wordmark and monograms, web formats) | 7 | binary files |
| 8 | `ef0ebbb` | 29 Nov 2026, 17:28 | SZUGAR Fit Standard v0.1 and project plan | 3 | +377 / −0 |
| 9 | `2af3cb1` | 29 Nov 2026, 21:38 | WIP: SZUGAR garment modules, 3D outfits, scan extras, brand, designer sites, deadstock supplier | 233 | +48,724 / −4,333 |
| 10 | `4e8d2dc` | 29 Nov 2026, 22:00 | WIP: review fixes in progress (scan measuring, patterns, 3D) | 7 | +636 / −195 |
| 11 | `87c7159` | 29 Nov 2026, 22:02 | WIP: more review fixes in progress | 6 | +4,266 / −4,125 |
| 12 | `13befb8` | 30 Nov 2026, 01:07 | SZUGAR modules, 3D outfits, brand identity and designer collective sites (checkpoint) | 75 | +6,050 / −1,239 |
| 13 | `39aeed6` | 30 Nov 2026, 05:06 | SZUGAR studio integrated with the designer collective and deadstock supplier | 94 | +6,002 / −2,051 |
| 14 | `39b273b` | 30 Nov 2026, 09:18 | Fix round: trouser legs, sleeve joins, layouts, scan checks, accessibility and site fixes | 85 | +9,885 / −5,793 |
| 15 | `b92e003` | 30 Nov 2026, 16:57 | WIP: pattern squaring, hosting prep and timeline in progress | 47 | +464 / −25 |
| 16 | `927db4a` | 30 Nov 2026, 18:09 | WIP: hosting scripts, deploy guide, pattern labels and fixes in progress | 51 | +3,184 / −530 |
| 17 | `ca28fd3` | 30 Nov 2026, 19:12 | Square up patterns, prepare hosting, development timeline | 29 | +455 / −108 |
| 18 | `719db55` | 1 Dec 2026, 23:10 | Sites live on Cloudflare Pages; timeline hosting section | 6 | +41 / −4 |
| 19 | `9e2e1ce` | 1 Dec 2026, 23:10 | Ignore wrangler cache | 2 | +1 / −4 |
| 20 | `41e1bf0` | 2 Dec 2026, 01:59 | WIP: simpler phone layouts on all four sites, banner film in progress | 42 | +4,761 / −783 |
| 21 | `993ed7c` | 2 Dec 2026, 03:21 | Simpler phone experience on all four sites and a 3D film banner | 36 | +780 / −142 |
| 22 | `f20ead0` | 2 Dec 2026, 03:23 | Timeline: live sites updated, commits table brought up to date | 1 | +7 / −2 |
| 23 | `1663e68` | 2 Dec 2026, 05:23 | Deploy the four sites to Cloudflare Pages from GitHub Actions on push | 2 | +102 / −1 |
| 24 | `ab9fd8f` | 2 Dec 2026, 05:45 | Plan: futuristic restyle in progress; next round agreed | 1 | +10 / −3 |
| 25 | `0c7eda7` | 2 Dec 2026, 05:46 | Deploy action: point to the guide section | 1 | +1 / −1 |
| 26 | `8b2c80f` | 2 Dec 2026, 09:35 | Futuristic "Chrome" line across all four sites | 144 | +3,818 / −2,961 |

Large line counts in commits 1, 2 and 4 are mostly third-party code (Three.js, the challenge's agent
runtime) and the sample 3D scan, not hand-written code. Commit 15 is mostly this document's images (binary files, not counted in lines). Commits 20 and 21 also carry the banner film and the stage 12 images (binary).

## How to verify

- **Commit history on GitHub is the primary record.** Each commit's date and time is stored in git by the
  machine that made it. GitHub also keeps its own record of when each push arrived. The first six commits
  were pushed together at about 20:13 UTC on 28 November 2026. The session record shows most later
  commits pushed within minutes of being made. At 18:45 UTC on 30 November 2026 the GitHub branch `main` pointed at `927db4a`, so all 16 commits above are on GitHub. Commit `feaa1d8` was
  replaced by `2af3cb1` on 29 November (author details corrected, same files), so it no longer exists.
- **Screenshot dates come from the image files' modification times** on the build machine, read on
  30 November 2026 (2 December for stages 12 and 13). The file names in `docs/timeline/` carry that date and time. Copying, resizing and
  committing the images does not change what the names say, but file times are weaker evidence than git
  history. Eight images are put together from several screenshots or frames (two in stage 8, one in stage 10,
  the two banner strips in stage 12, and the direction proofs, the 3D presets and the film frames in
  stage 13), and the two
  full-page studio images in stage 10 are one long screenshot cut into columns; their captions say so.
- **The full review reports live in the workflow logs** of the Claude Code session, not in this
  repository. The working scripts and the full set of screenshots were kept in `scratch/`, which git
  ignores. The founder's reference images for stage 13 are third-party pictures and are
  deliberately not in the repository.
- **The founder's source documents** (2022–2023 application drafts, reports and essay) and the original
  logo file are not in the repository. Only web versions of the logo are (`studio/brand/`).
