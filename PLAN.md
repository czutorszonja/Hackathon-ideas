# SZUGAR — Open Agentic Web Challenge plan

Deadline: **11 January 2027, 16:00 UTC** (Devpost). Brand: **SZUGAR** — modular, reversible "Puzzleware" that grows with your body.

## The idea in one line
A collective of independent SZUGAR designer sites whose AI agents work together: the SZUGAR studio measures you (tape or 3D scan), finds your fit band or drafts made-to-measure patterns, and builds an outfit from modules offered by different designers — because every designer follows the **SZUGAR Fit Standard**, the pieces join and fit. Deadstock fabric comes from a partner supplier site.

## Sites
| Folder | Site | Role |
|---|---|---|
| `studio/` | SZUGAR Studio | Design assistant (original garments from photos, words or both), editorial homepage and collection, measure (tape/scan), fit band or made to measure, outfit builder, 3D preview, patterns, fabric. Agent asks designers and the supplier. |
| `designers/pipacs/` | SZUGAR × Pipacs (fictional) | Liquid thorn and liquid chrome, with signal-red plains; sells modules in bands A–F. Agent + bridge. |
| `designers/kavics/` | SZUGAR × Kavics (fictional) | Mercury satin and pearl holo, with pearl, lilac and ice plains; sells modules. Agent + bridge. |
| `fabric-shop/` | The Remnant Room | Deadstock fabric supplier. Agent + bridge. |
| `standard/` | SZUGAR Fit Standard | Shared rules (bands, joins, adjusters). Copied into each site. |

## SZUGAR Fit Standard v0.1 (`standard/szugar-fit-standard.js`)
- **Fit bands A–F**, two UK sizes each (UK 4–26), 10 cm span on bust/waist/hip. Garments are drafted at the top of the band and take in up to 10 cm, so one garment fits the band and keeps fitting as the body changes.
- **Made to measure**: drafted at your measurement + 5 cm, worn at the middle setting: ±5 cm room.
- **Adjusters**: side button-tab adjusters on waists (3 positions, 2.5 cm apart, each side up to 5 cm); side lacing over an underlay on bodices.
- **Joins**: reversible separating zips at fixed lines with a fixed circumference per band: skirt length (30 cm below waist), trouser leg (6 cm below crotch), sleeve (10 cm below shoulder point).
- **Modules**: skirt base + skirt lengths (knee/midi/maxi × straight/A-line/flared); shorts base + trouser legs (knee/ankle × straight/wide/flared/balloon); bodice (square/boat/high/V neck, cap sleeve) + sleeves (elbow/wrist × straight/bell/bishop/puff).
- **Reversible**: every module is two full layers (side 1 print, side 2 plain), seams enclosed.

## Build phases
Done (30 Nov 2026):
1. DONE Pattern engine for all six modules (skirt base, skirt length, shorts base, trouser leg, bodice, sleeve) per Aldrich blocks, with waist tabs / side lacing, exact Fit Standard joins, reversible two-fabric cutting, outfit fabric estimate and zero-waste leftovers idea (studio/js/garments/).
2. DONE 3D preview of every module on the mannequin or a scan, reversible face toggle, "your body changes" slider (studio/js/preview3d.js and friends).
3. DONE SZUGAR visual identity and outfit builder in the studio (network szugar_studio).
4. DONE Two designer sites (designers/pipacs, designers/kavics) and the deadstock supplier rebrand (fabric-shop, network remnant_room), agentified and linked through consent-gated bridges.
   Tests: studio 467, fabric-shop 62, pipacs 58, kavics 58, all passing; every `build_network.mjs --check` up to date.
   Fix round done (30 Nov 2026): trouser legs, sleeve joins, layouts, scan checks, accessibility and site fixes after a full review.
5. DONE Squaring round (30 Nov 2026): hems, seams, darts and joins trued square; fit copy and scan checks tidied.
6. DONE Hosting preparation (30 Nov 2026): local and hosted origin profiles; deploy steps in deploy/DEPLOY.md. The committed profile is local.
   Development timeline with dated screenshots: docs/DEVELOPMENT_TIMELINE.md (images in docs/timeline/).

Known issues (still open):
Patterns
- [minor] Made-to-measure waist darts on curvy bodies are still very wide and steep: back up to 8.2 cm at 37°, split front darts up to 6.3 cm at 34°.
- [minor] Needle spike in the cut line at every skirt-base and shorts-base front vent foot.
- [minor] New thigh room warning says "grow only about 0 cm".
- [minor] Bishop elbow sleeve at band C, short full-figure bodies: hem 3.5° off square 2 cm from the seam.
- [minor] Shorts-base crotch curve meets the inside leg at about 83° front and back; crotch point not squared (pre-existing).
- [minor] Sleeve underarm seams still bend at about 1.3-1.65 cm radius just below the join, less than the 1.5 cm allowance (pre-existing).
- [minor] Labels still cross lines on a curvy made-to-measure bodice front; a few labels cross the stitch line or grainline.
- [minor] Front bodice waist dart is wide where it is not split.
- [minor] Knee-line notches on ankle straight and flared legs do not match front to back.
- [minor] Cap sleeve crown has a small point at the shoulder notch.
- [minor] Short grainlines on a few pieces.
- [minor] Known: band print direction, ankle length, generous straight leg.
- [minor] Copy nits in new and nearby text; knee balloon copy gives the same number twice.
Hosting
- [minor] Bridge page still has no static viewport meta.
- [minor] Offline designer still logs console errors from the favicon probe.
- [minor] DEPLOY.md does not say to push deploy/ and scripts/ to main before connecting Cloudflare.
- [minor] Cloudflare dashboard steps may not match the current UI; Node version not pinned.
- [minor] Post-deploy checks 2 and 3 need a laptop.
- [minor] Made-to-measure copy in standardSummary is slightly ambiguous.
- [minor] Tests fail while the repo is switched to a hosted profile in place (expected, documented).
- [minor] Link parts each below the minimum cut are refused even when their total is valid (pre-existing).
- [minor] Percent-encoded bag link gives the wrong reason.
- [minor] Studio requests are near the size budget (note only).
Studio
- [minor] Made to measure is still offered where it will be refused, outside band F; beyond band F in band mode is still labelled made to measure.
- [minor] Set-aside note ends with a one-off sentence that nothing before it leads to.
- [minor] Scan refusal copy: "We can't read .txt file."
- [minor] "The main figures look good" also shows when the flagged figure is a main one (waist to hip).
- [minor] Fit summary lowercases piece names.
- [minor] Designer band filter text is cut off at 1280 px.
- [minor] A reload right after "Use these measurements" once lost the scan in use (pre-existing).
Phone layouts and banner (review, 2 Dec 2026)
- [minor] On the 390 px first screen the hero's chip row peeks, half cut, under the bottom bar (left as a scroll cue).
Chrome line (review and fix round, 2 Dec 2026)
- [minor] 3D: bodice cap sleeves look puffed under straight sleeves. The cap volume comes from the Standard's sleeve join circumference, so it was left rather than drawn smaller than the pattern.
- [minor] 3D: Mercury (flow) can show dented-foil reflections in the try-on; suggested bump about .12 and roughness at least .16 (not yet tried).
- [minor] Local only: "Show pieces from the collective" fails on the local servers, because serve_site sends no Access-Control-Allow-Origin header for the designers' catalogue.json. The live sites work (their _headers file sets it).
- [minor] The designer swatch images and The Remnant Room's thorn swatches are pre-rendered from studio/js/chrome-prints.js; if a finish changes, re-render them (scratch/futur/designers/render-swatches.cjs, then node designers/sync.mjs).
- [minor] Studio instructions are 4,856 characters, one over the 4,855 they had before (budget 5,000).
- [note] The Remnant Room's first card on a phone is ripstop in Pearl, which reads pale.
Design agent (founder checks and reviews, 3 Dec 2026)
- [major] Not yet run with a live hosted model: the founder checks used a Claude agent answering the site's real requests through the relay. Whether alibaba/qwen3.8-flash accepts images is unchecked (if not, the site says so and designs from words).
- [minor] 3D: the shorts base shows as a separate hip yoke with a thigh seam and bulges under trousers.
- [minor] 3D: fluid cloth falls in regular tube folds; loose tops look like stiff boxes.
- [minor] 3D: notes can promise movement (a tail that swings open) that stills and the turning shot do not show.
- [minor] 3D: standing shoulders render as flat tabs; a sharp one-shoulder top in chrome is uneven (both marked "do not use unless asked"); dark chrome can read as black vinyl; MERIDIAN's mini hem shows a small step over the skirt; a small raised peak remains at the outer shoulder line of the set shoulder.
- [minor] Patterns: designed sleeves are up to about 10° off square where the underarm seam meets the join (about 3° at a sculpted hem); shaped skirt-length hems (high-low, point) meet the side seam up to about 45° off. Needs drafter work.
- [minor] Fashionpedia annotation licence (CC BY 4.0) not confirmed: the project page could not be reached from the build machine. Confirm and update studio/skills/ATTRIBUTION.md.
- [minor] Homepage first load still pulls the studio's whole script graph (about 884 KB gzip; editorial critical path about 185 KB). Split garment-mesh and the drafters behind import() and add a JS-bytes test.
- [minor] After the first deploy, record the live compression and transfer size of vendor/pyodide-0.27.7/pyodide.asm.wasm in studio/README.md.
- [minor] Phone opening figure fills about 53% of the screen height, not the reviewed 60%, so "Design a garment" stays on the first screen.
- [minor] A look made by a colour edit of a legacy or hand-built outfit, put back on the stage from the history, is rebuilt from the cut, not the legacy options.
- [minor] An edit with 3 photos and a long selected brief cuts the photo data to about 500 characters to stay under 15,000.
- [minor] Not done: picking the Lookbook's auto detail from the field with the highest edit level; phone page-length reflow (stage above the photo tray, Measure and Build as one-line summaries); the Lookbook Play/Pause button showed as a white pill with no visible label in one screenshot.
- [note] The studio build_network --check prints "partner_rules differs from templates/network.hocon"; that cut is needed to stay under the instruction cap.
- [note] docs/timeline images from before the review fixes show the first build of the looks; they are dated records.

Remaining:
7. DONE (1 Dec 2026) Hosted on Cloudflare Pages: https://szugar-studio.pages.dev, https://szugar-pipacs.pages.dev, https://szugar-kavics.pages.dev, https://szugar-remnant-room.pages.dev. Uploaded directly with wrangler; since 2 Dec a GitHub Action (.github/workflows/deploy.yml) redeploys on push once the two Cloudflare secrets are set. check_partner passes live.
8. DONE (2 Dec 2026) Simpler phone layouts on all four sites and a new studio banner, a film rendered from the 3D engine (chosen by a judge panel over a technical flat), then review, fixes and 483 passing tests; see stage 12 of docs/DEVELOPMENT_TIMELINE.md.
9. DONE (2 Dec 2026) Futuristic "Chrome" line for the whole brand (founder's choice: garments, prints and fabrics, site styling and banner film on all four sites; logo kept), replacing the bohemian/folk look. Three directions judged (Chrome 2, Pearl 1, Y3K 0); one print enum on every site (thorn, flow, chrome, holo, plain); default outfit the cargo set; new designer pieces and 22 Remnant Room fabrics; Unbounded, Space Grotesk and Source Code Pro (retired in December 2026 by the studio line: one family, DM Sans, self-hosted on all four sites; docs/brand.md); the banner film re-rendered as separates; review, fixes and 483 passing tests. See stage 13 of docs/DEVELOPMENT_TIMELINE.md and docs/brand.md.
10. DONE (2-3 Dec 2026, commit 862ad75, live) A design agent that designs original garments from reference photos, a description or both, after the founder said the Chrome line's garments were "baggy - recoloured but same looking clothes". A design spec for cut (vocabulary after GarmentCode, MIT) drawn in 3D and drafted where the pattern tests pass, otherwise labelled a 3D concept; photo reading in two steps after ChatGarment (Apache-2.0) in Fashionpedia's terms; Create, scoped Edit (colour-only keeps the cut) and Options after Art Direct (MIT); a Lookbook; Pattern Making Skill (MIT) knowledge and its engine in the browser (Pyodide); Open Design (Apache-2.0) and Fashion Skill (CC BY 4.0) topics; six new example looks; an editorial homepage and collection pages after Editorial Portfolio Chapters (MIT); hero film retired. Founder checks: same photos fitted vs draped PASS, description only PASS, sleeve from photo 1 and neckline from photo 2 PASS after a fix (peaked strapless edge), colour-only edit PASS, three alternatives PASS. Credits in studio/skills/ATTRIBUTION.md and studio/skills/LICENSES/. See stage 14 of docs/DEVELOPMENT_TIMELINE.md.
11. NEXT (founder agreed 2 Dec 2026): one simpler demo story with obvious steps.
    - **Studio:** designing by chatting with the assistant and seeing it on the mannequin is done (item 10); next, choose one ending: *pattern only* (download a real-size PDF to print at home and tape, or for extra a professional pattern on heavy paper, posted), *pattern + fabric*, or *made for me*. Add a proper PDF download to the existing tiled home printing.
    - **Pipacs and Kavics become style houses, not shops:** each assistant is a stylist with its own style; the studio asks them for pieces in their style ("cargo sleeves in Kavics style") to mix and match on the mannequin; a visitor can also chat on their sites and send a look to their studio.
    - **The Remnant Room:** its assistant finds fabrics matching the design and amounts and sends options to choose from; plus **leftovers to accessories**: the studio passes the exact offcut shapes from the cutting layout, and the assistant suggests patchwork accessories that fit them (bag, belt, choker, scrunchie, pouch), with a small extra pattern, made by the workroom, or offcuts listed back as deadstock or donated.
    - **New workroom site (the seamstresses):** its assistant receives the order (pattern, fabric choice, measurements, optional accessory), quotes a price and ready date and confirms in a confirm window. Demo only: nothing paid, printed or posted, said plainly.
    - Demo story: describe it → mix a style house's piece → choose the ending → pick fabric → workroom confirms → turn the leftovers into a matching accessory.
12. Live end-to-end test with a real visitor key (Otari, alibaba/qwen3.8-flash): studio -> designers search/check/add-to-bag -> supplier, every consent card; plus the five design checks of stage 14 (does the model accept images?).
13. Devpost write-up and demo video before 11 Jan 2027.

## Source material
The founder's 2022 business report, concept development report and 2023 CYP essay (not in the repo). Key points are summarised in the project memory and in this plan.
