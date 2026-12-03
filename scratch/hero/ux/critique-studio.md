⚠️ DEGRADED: single-context (delegated read-only run; the bundled `impeccable detect` script was refused by the session's permission classifier, so Assessment B is browser evidence from my own Playwright probes, not the detector)

# SZUGAR Studio: Impeccable critique (BEFORE)

Target: `studio/index.html` (homepage, creator `#preview`, assistant `#assistant`), `studio/collection/index.html`, `studio/collection/orbit.html` (other look pages share the template), served at http://127.0.0.1:8080 from branch `feature/hero-puzzleware` @ 31b6157 (working tree clean).
Source of truth: `scratch/hero/BRIEF-UX.md`. Concurrent: `scratch/hero/BRIEF.md` sections 7–8.
Method: Impeccable `critique.md` + `critique-rubric.md` (Assessment A inline), with `distill.md` lenses for the inventory. Viewports 390×844 (isMobile, touch) and 1440×900, deviceScaleFactor 1.
None of the brief's new labels exist yet in Studio (`Create a look`, `Try a sample brief`, `Pieces in this look`, `Fit to me`, `Make this look`, `Find compatible pieces`): grep of `studio/` returned nothing. This is a true "before".

---

## Design Health Score

| # | Heuristic | Score | Key issue (next point) |
|---|-----------|-------|------------------------|
| 1 | Visibility of system status | 2 | Selecting a piece shows nothing but "Assistant needs your AI provider key"; "Showing a mannequin built from your measurements" shows before any measurement. F4, F10 -> 3 |
| 2 | Match system / real world | 2 | "Side 1 / Side 2", "Band", "Adjusters", "Options", "Fashionpedia terms", "partner network [::1]:8082", "API key". F5, F16 -> 3 |
| 3 | User control and freedom | 2 | Good "Back to where you were", "Start again / Undo", "back to today"; but the brief lives 4–6k px from the figure and assembly has no undo in the creator. F1, F4 -> 3 |
| 4 | Consistency and standards | 1 | Same action in 2–3 places with different words (New look/Edit/Options ×2, Side 1/2 ×2, Front/Side/Back ×2, Make the lookbook ×2, Ask/Assistant/Ask the SZUGAR studio/SZUGAR Studio Assistant); collection is dark, Studio light. F5, F15, F8 -> 2 |
| 5 | Error prevention | 3 | Undo after Start again, consent before contacting other sites, confirm before the 5 MB engine. Work kept in tab. F11 -> 4 |
| 6 | Recognition rather than recall | 2 | Fit, patterns and compatible pieces are separate scroll sections the visitor must remember exist; the brief field is not on screen with the figure. F1, F2 -> 3 |
| 7 | Flexibility and efficiency | 2 | Assistant and direct controls both exist; keyboard works; but no shortcut from a piece to its actions. F4 -> 3 |
| 8 | Aesthetic and minimalist design | 1 | 42 controls in the creator, ~40 tiny tracked-caps labels, monospace body, grid paper, badges, step badges. F3, F6, F7 -> 2 |
| 9 | Error recovery | 2 | Messages name the problem ("needs your AI provider key... below") but send the visitor away from the figure; fit warnings are long technical paragraphs. F5, F10 -> 3 |
| 10 | Help and documentation | 2 | Lots of explanation, all front-loaded in disclosures ("More") rather than at the point of use. F7, F12 -> 3 |
| **Total** | | **19/40** | **Poor (top of band)** |

Cognitive load: 7 of 8 checklist items fail (single focus, chunking, visual hierarchy, one thing at a time, minimal choices, working memory, progressive disclosure; grouping passes only inside the look card). High load. Decision points with more than 4 options: desktop header (6 step links), creator first screen (16 controls at 1440, 10 at 390), look card (17 controls), hero (2 CTAs + privacy disclosure + 3 chips + 6-band strip).

---

## Design specificity verdict

**LLM assessment.** The garment renders are specific to SZUGAR and they are the best thing on every page. The interface around them is not: a monospace body face, 28 px graph-paper background, puzzle-piece step badges numbered 1–5, pill segmented controls, coloured status badges (BAND B, FITS, TIGHT, READY-MADE), "Look 01 / 4 pieces / 03 of 06 looks" counters and a fit-band data strip read as a technical tool or a hackathon report, not a contemporary fashion studio. The one brand motif (the puzzle piece) is used as decorative numbering for a 5-step funnel the brief wants removed. The structure (one long page of numbered steps: Measure, Outfit, Design, Patterns, Fabric, Assistant) is a category-generic configurator, and it puts the visitor's eye on labels and controls before the garment.

**Deterministic scan.** Not available: the detector entrypoint (`scripts/impeccable detect --json`) was refused by the permission classifier on first attempt; no workaround was attempted. Replacement evidence (my own Playwright probes, scripts in the scratchpad `ux/` folder):
- Fonts on the homepage at 390: Source Code Pro (monospace) on ~420 text nodes, Space Grotesk ~66, Unbounded ~51. Monospace is the `body` font (`styles.css:116 font: 400 15px/1.65 var(--mono)`), and buttons and inputs are mono too.
- About 40 distinct uppercase tracked labels at 11.8–13 px with +0.6 to +3.8 px letter-spacing (list in "Type and graphics" below).
- Body background: `styles.css:120–124` "28px technical grid".
- Page length: homepage 19,910 px at 390 (23.6 screens), 16,902 px at 1440 (18.8 screens). Collection index 11.6 / 10.7 screens.
- Creator section starts at y=10,557 (390) / 9,709 (1440). The creator itself is 2,562 / 2,407 px tall.

**Visual overlays.** None: no injection was run (delegated read-only run).

---

## Overall impression

The garment on the mobile first screen is right; almost everything after it is wrong for the brief. Studio is still one 19–24-screen page that explains Puzzleware in prose, then walks the visitor through a five-step tape-measure-to-fabric funnel. "Design a garment" jumps 10,000 px to step 3 of 5, where the visitor meets three intent buttons, three empty photo slots and two photo buttons, but no place to type an idea and no primary "create" action. The text field is in the assistant at the bottom of the page, and pressing "Edit this look" teleports there, leaving the figure behind. Selecting a piece does nothing visible. **Single biggest opportunity:** make the creator a single workspace (figure, brief field, Add photos, Create look) and move Measure, Patterns, Fabric and the collective into three in-context entries (Fit to me, Make this look, Find compatible pieces). Cut everything else from the first view.

## What's working

1. **Mobile first screen already meets brief A's fold rule.** At 390×844 the ORBIT render, "Design a garment" and "See the collection" are all visible without scrolling (`before/studio-home-first-390.jpg`). Keep this composition; change the words and remove the badge row above the H1.
2. **Accessibility foundations are solid.** There is a skip link that appears on focus. Every sampled tab stop has a visible 2 px teal outline plus a 5 px white halo, and inputs show focus through `.unit-input:focus-within`. No sampled stop was hidden under the sticky header or action bar. The lookbook is a native `showModal()` dialog that focuses Close, makes the page inert, closes on Escape and returns focus to "Make the lookbook". The mobile Steps sheet focuses its first link and returns focus on Escape. Targets are 44 px or more.
3. **The renders are coherent across surfaces.** The same garment appears in the hero, the chapters, the collection, the lookbook and the live figure, with detailed alt text. "Back to where you were" after Ask is a real recovery path. Keep it when the assistant becomes a panel.

---

## Priority issues

**[F1 · P0] The creator has no brief field and no primary action**
- *Why it matters:* the brief's first task, "Find Create a look and reach the brief in one action", fails. The only text input is `#ns-input` in the assistant, 4,000–6,000 px below the figure (y≈14,480 at 1440, y≈16,880 at 390). Pressing "Edit this look" scrolls there and prefills "Edit the skirt length: ", so the figure is off screen while the visitor types (`before/studio-edit-intent-390.jpg`). "Design from my photos" needs photos. The only dark primary button in the creator is "Make the lookbook".
- *Fix:* put one brief textarea ("Describe your look") directly under or beside the figure, with an example in the placeholder and a "Try a sample brief" chip that fills it. Put "Add photos" next to it and one primary button, "Create look". It becomes "Edit this look" once there is an outfit. Send it to the same agent; show the result on the same figure.
- *Suggested command:* /impeccable distill, then /impeccable layout

**[F2 · P1] Studio is one long numbered funnel, not three intentions**
- *Why it matters:* the visitor has to read down the page to find where to go, which is the founder's main complaint. The desktop nav shows six steps (Measure, Outfit, Design, Patterns, Fabric, Assistant). The mobile bar says "Step 3 of 5 · Design" and pushes "Next: Get the pattern". Measure (step 1) sits before the creator, against "let me start on the sample figure". The homepage embeds three collection chapters, "Puzzleware in four moves" and "Design a garment no one has made yet" (about 6 screens) before any tool.
- *Fix:* split into focused views or switched states: Home (one look, "Create a look", "Try a sample brief", "View collection"), Create (the workspace), Collection (separate page, already exists), plus an optional "How it works" before/after strip. The nav becomes `Create · Collection · How it works` and one `Ask`. Measure, Patterns, Fabric and the collective stop being sections and open from the creator (see F4/F5 and the inventory).
- *Suggested command:* /impeccable distill

**[F3 · P1] The creator shows 42 controls before the visitor has done anything; on a phone the figure is below the fold**
- *Why it matters:* at 1440 the creator holds 42 interactive controls (16 on the entry screen), 8 headings or legends, 12 small labels, 8 term chips, 11 panels and 8 paragraphs. Seven header links sit on top. At 390 it holds 31 controls (10 on the entry screen) and 4 action-bar items. On mobile the entry screen is the step badge, heading, a 4-line paragraph, the intent switch, three empty photo slots and two photo buttons. The figure starts at the bottom edge (`before/studio-creator-entry-390.jpg`). Several controls are duplicated: New look / Edit this look / Options (dock and card), Side 1 / Side 2 (stage and "Which side out"), Front / Side / Back (card thumbnails and View), Make the lookbook (card and assistant mini-card), Pause vs Still / Sway / Walk.
- *Fix:* the first view keeps the figure, brief, Add photos, Create look, Pause motion and the look name. Everything else goes to a context (full list below). On a phone, order the creator figure-first (figure about 55 vh), then a compact brief row (field, Add photos, Create look). Keep it above the keyboard and above any sticky bar.
- *Suggested command:* /impeccable distill, /impeccable adapt

**[F4 · P1] "Pieces in this look" cannot do anything, and assembly lives in another section**
- *Why it matters:* this is the moment the brief wants remembered: change the garment on the figure. Clicking the "Skirt length" chip only toggles `aria-pressed` and posts "Assistant needs your AI provider key. Add it in AI model settings below." (`before/studio-piece-selected-1440.jpg`). Attach and remove (Edit, ×, "+ Add a piece") are in "Build your outfit", 1,800 px above the figure. Reverse is a global "Side 1 / Side 2" toggle, not "reverse only the wrap".
- *Fix:* add a visible "Pieces in this look" list next to the figure. Selecting a piece shows only its actions: Attach, Swap, Reverse, Remove, plus Undo. Use the same verbs the agent uses, and keep the figure in view. Work without an AI key. The first reverse confirms in place: "Same wrap, second face."
- *Suggested command:* /impeccable clarify, /impeccable layout

**[F5 · P1] Six names for the assistant, and the first "Ask" opens API-key setup**
- *Why it matters:* the labels are Assistant (nav), Ask (bar), "tell the assistant" (creator copy), New look / Edit / Options (they jump to chat), "Ask the SZUGAR studio" (H2) and "SZUGAR Studio Assistant" (runtime heading). Tapping Ask on a phone lands on "AI model settings" with "Don't have an API key?" and a list of provider sign-ups (`before/studio-ask-tap-390.jpg`). The panel also shows "API key required" (red badge), "⚙ Developer", "10 website actions connected" and "Who it can ask" agent cards with `[::1]:8082` addresses.
- *Fix:* one entry, "Ask", opened as a side panel on desktop and a bottom sheet on mobile, with the figure still visible. Show one line ("Ask for a change to this look") and the input. Show provider connection only when the visitor sends a message without a key, as a short inline step: "Connect an AI provider to send this". The sample demo works without a key. Move agent cards, action counts and Developer into a "Connected sites" detail inside settings.
- *Suggested command:* /impeccable clarify

**[F6 · P1] Report-inspired typography and graphics compete with the garment**
- *Why it matters:* the brief explicitly authorises replacing them. The body text, buttons and inputs are monospace (Source Code Pro). There are three families, ~40 tiny tracked-caps labels, a graph-paper background, puzzle-piece step numbers, a holo rule, status badges, a fit-band strip on the hero, dashed numbered photo slots and a circular footer stamp.
- *Fix:* use one interface family (DM Sans) for body, nav, buttons, fields and captions; keep the wordmark SVG. Use sentence case throughout, 16–17 px body, and 3 heading levels. Use a warm neutral ground with no grid. Show status as plain words beside the thing ("Sleeves may be tight at the wrist"), not as badges. Remove step numbers.
- *Suggested command:* /impeccable typeset, /impeccable quieter

---

## Persona red flags

**Jordan (first-timer).** Lands on "Clothes that grow with you, piece by piece." and a "PUZZLEWARE · MODULAR · REVERSIBLE" badge row. Taps "Design a garment", reads "Step 3 of 5" and wonders whether steps 1 and 2 were skipped. Sees "YOUR REFERENCES" and three dashed boxes marked "1 Add a photo / 2 Empty / 3 Empty", but no place to type. Taps "Edit this look", is thrown to the bottom of the page and told to get an API key. Will abandon at the creator.

**Casey (distracted mobile).** The creator entry screen shows controls with no figure. "Next: Get the pattern" in the thumb zone is the wrong next step. Steps opens a 6-item sheet with no backdrop. Ask leads to a provider sign-up list. Measurements and patterns need long scrolls (Measure y=7,229, Patterns y=13,135).

**Sam (keyboard / screen reader).** Activating "Design a garment" scrolls 10,000 px, but focus stays on `<body>`, so nothing is announced. The next Tab goes to "New look". Ten tab stops come before the look card and 25 before the figure's Side / Pause controls. There is an invisible 1×1 px tab stop (`#refs-file`). The skip link says "Skip to the studio" but lands on the hero. When Tab passes the last Steps link, focus goes behind the still-open sheet.

**Founder-judge (project persona from both briefs).** Wants to change the wrap on the figure within 90 seconds. There is no wrap action, no reverse-only-this-piece action and no sample brief. The garment is outranked by a fit-band data strip and monospace paragraphs.

---

## Minor observations

- The hero lede (40 words, monospace) repeats what the chips "Grows with you / Two sides / One standard" and the chapter "Puzzleware in four moves" also explain: three explanations of modularity before any interaction.
- The privacy disclosure on the hero is a 150-word paragraph covering scans, assistant, designers, shop and photos. Split it into the contexts where each applies (scan upload, Add photos, provider connect, designer consent).
- "Showing a mannequin built from your measurements." appears when only the starter figures are loaded (they are UK 10 defaults). The hero brief requires a clear difference between "Sample figure" and "Fitted to you".
- "More views and movement" and "How each piece sits" are open by default at ≥820 px (`data-open-desktop`), which inverts progressive disclosure on desktop.
- The look card note runs to ~70 words of construction detail. ORBIT is explained three times on the homepage chapter (concept line, paragraph, detail caption) and again in the creator.
- Collection pages switch to a dark theme with tracked-caps nav (`COLLECTION DESIGN STUDIO`). "Design" and "Studio" both go to the same page.
- The collection "Open in the studio" button is signal red, the only red primary in the system.
- The footer is fine in content (demo status, credits, manifest), but the circular stamp, the motto and a second wordmark sign-off add two more brand blocks.
- The mobile Steps sheet stays open after an in-page hash navigation, and choosing a link drops focus on `<body>`.

## Questions to consider

- What if the Studio homepage were just the figure, one sentence, "Create a look" and "Try a sample brief", with the whole funnel gone?
- What if the creator's only visible text were the look name, the brief placeholder and four piece names?
- Does a visitor need to see A–F fit bands before they have seen the wrap attach?
- If "Reverse" on the wrap said "Same wrap, second face", would the homepage still need a paragraph on reversible construction?

Questions skipped: delegated run

---

## Keyboard and focus findings (homepage and creator, both viewports)

Probe: `studio-critique-kbd.cjs` (scratchpad `ux/`), output `studio-critique-kbd.json`.

1. **Skip link.** The first Tab shows "Skip to the studio" (ice outline, visible: `before/studio-kbd-skip-390.jpg`). Enter goes to `#main`, but `document.activeElement` is `<body>` because `<main>` has no `tabindex="-1"`. The next Tab correctly reaches "Design a garment". The label promises "the studio" but `#main` starts at the hero. Rename to "Skip to content", or point it at the workspace when on the Create view.
2. **Tab order to the primary action.** At 1440: wordmark, then 6 step links, then "Design a garment" (9th stop). At 390 it is the 3rd stop. After the redesign the nav has 3 items and Ask, so the CTA becomes about the 6th stop.
3. **CTA activation does not move focus.** Enter on "Design a garment" scrolls to `#preview` (y=8,639 at 1440, 10,013 at 390). Focus stays on `<body>`, so screen readers announce nothing. Move focus to the creator heading or the brief field (with `preventScroll` handled), or switch views and focus the view's H1.
4. **Creator Tab sequence (1440):** New look, Edit this look, Options, photo slot 1, photo slot 2, photo slot 3, hidden file input (invisible 1×1 px), Add photos, Design from my photos, "Where your photos go", Front / Side / Back thumbnails, Bodice, Sleeves, Skirt base, Skirt length, Pattern status link, Outline, Edit this look, New look, Options, Make the lookbook, How it was designed, Credits and licences, then Side 1, Side 2, Pause (stops 26–28), body slider, back to today, More views…, side radios, Front/Side/Back/Adjusters, movement radios, Turn slowly, fit summary. Then it continues into Patterns and Fabric. The brief field (`#ns-input`) is roughly 60+ stops away in the assistant.
   - The figure's own controls come after the whole look card. In the redesign, the order should be figure controls, then brief, then Add photos, then Create look, then Pieces.
   - `#refs-file` (`index.html:340`, class `sr-only`) is focusable with nothing visible. Add `tabindex="-1"`, since "Add photos" triggers it.
5. **Focus visibility: pass.** Every sampled stop has an outline of 2 px or more plus a halo (summaries 3 px). Inputs show it via `.unit-input:focus-within` (`styles.css:288`). Dark chapters switch to a light outline. No stop was covered by the sticky header or action bar except the invisible file input.
6. **Lookbook dialog: pass.** It is a native modal: focus goes to Close, the page behind is inert, Escape closes it and focus returns to "Make the lookbook". The engine-download confirm and the assistant consent dialog are also native `showModal()` (`view.js:1093`, `site.js:260`). Not exercised: they need measurements or a live provider.
7. **Mobile Steps sheet: partial.** Open focuses "Measure", and Escape closes it and returns focus to Steps (pass). Tab from the last item ("Assistant") goes to "Design a garment" behind the open sheet. The sheet is neither modal nor dismissed on focus-out, and has no backdrop. A sheet link closes the sheet but leaves focus on `<body>`. Removing the sheet (F2) removes the problem; if any sheet survives, make it a modal dialog.
8. **Ask (mobile): focus lands in settings.** Tapping "Ask" leaves the hash empty and focuses the open "AI model settings" disclosure. "Back to where you were" replaces the action bar (good). See F5.
9. **Edit intent.** It moves focus to `#ns-input` with a prefill, but 4–6k px away from the figure (F1).
10. **Back button.** The in-page hash links (`#preview`, `#measure`…) add history entries, so Back steps through hashes. Collection to Studio uses normal links. Not exhaustively verified; re-test once views are split.

---

## Creator inventory before the visitor has done anything

Entry: fresh visit, then click "Design a garment". Counts come from `studio-critique-kbd.json`. "First screen" means visible without scrolling after the jump.

**Totals.** At 1440×900: 42 controls (16 on the first screen), 8 headings or legends, 12 small labels, 8 term chips, 11 panels or fieldsets, 8 paragraphs, plus 7 header items. At 390×844: 31 controls (10 on the first screen; "More views" is closed on mobile), 5 headings, 6 labels, 8 term chips, 5 panels, 6 paragraphs, plus 4 action-bar items and 1 header link.

Verdicts: **Keep** = keep in first view. **Context** = show in context (named). **Move** = move to another view. **Remove** = delete.

| # | Current label (as shown) | Type | Verdict | Where it goes / why |
|---|---|---|---|---|
| H1 | SZUGAR wordmark + "STUDIO" | header link | Keep (wordmark) | Keep the original wordmark. "Studio" in sentence case, not tracked caps |
| H2 | Measure · Outfit · Design · Patterns · Fabric · Assistant | nav (6) | Remove | Replace with `Create · Collection · How it works` + one `Ask` |
| H3 | "Step 3 of 5 · Design" | mobile bar status | Remove | No step numbering |
| H4 | "Next: Get the pattern" | mobile bar primary | Remove | Wrong next action. The creator's primary is Create look / Edit this look |
| H5 | "Steps" | mobile bar button + sheet | Remove | The funnel goes away |
| H6 | "Ask" | mobile bar link | Keep | The single assistant entry, same label on every viewport |
| 1 | Puzzle-piece "3" badge | decoration | Remove | Decorative numbering |
| 2 | "Design and see it on you" | H2 | Keep, renamed | "Create a look" |
| 3 | "Add reference photos, tell the assistant what you want, and see the garment on the 3D figure. Drag to turn. Pinch to zoom." | paragraph | Remove | The brief placeholder carries it; "Drag to turn" becomes a one-time hint on the figure |
| 4 | "YOUR REFERENCES" | tracked-caps label | Remove | |
| 5–7 | "New look" / "Edit this look" / "Options" | segmented intent | Remove from first view | Inferred from state: one primary button. "3 options" is a secondary action after the first result |
| 8–10 | "1 Add a photo" / "2 Empty" / "3 Empty" | dashed slots | Remove | Show thumbnails only after upload, each with "Remove" |
| 11 | (hidden) "Add reference photos" file input | tab stop | Remove from tab order | `tabindex="-1"` |
| 12 | "Add photos" | button | Keep | Beside the brief field |
| 13 | "Design from my photos" | button | Remove | Merged into "Create look" (uses words, photos or both) |
| 14 | "Add up to 3 photos of garments you like, or just describe what you want to the assistant." | hint | Remove | Placeholder plus "Up to 3 photos" under Add photos |
| 15 | "Where your photos go · More" (+70-word paragraph) | disclosure | Context: next to Add photos | One line, "Photos stay in this tab", plus a "Privacy" link |
| 16 | "ON THE FIGURE" | kicker | Remove | |
| 17 | "ORBIT" | H3 look name | Keep | Small caption by the figure |
| 18 | "READY-MADE" | badge | Context, as plain words | "Sample look" (vs "Your design" / "Fitted to you"), as the hero brief requires |
| 19–21 | Front / Side / Back thumbnails | buttons | Context: figure toolbar | One set of view buttons on the figure. Duplicates View |
| 22 | ~70-word look note | paragraph | Move | To "How it was designed" and the collection look page. At most one line in the creator |
| 23–30 | crop (top) · turtle (neck) · tight (fit) · three quarter (length) · pencil · floor (length) · asymmetrical · slit | term chips (8) | Move | Into "How it was designed" |
| 31–34 | Bodice · Sleeves · Skirt base · Skirt length | piece chips | Keep, under the heading "Pieces in this look" | Selecting one shows Attach / Swap / Reverse / Remove |
| 35 | "Pattern: 3 of 4 pieces drafted; drafted by the pattern engine once you enter your measurements: the princess seams." | status link | Context: Make this look | "Patterns ready for 3 of 4 pieces" |
| 36 | "Outline" | toggle | Context: figure "View" menu | Rename to "Outline view" |
| 37–39 | Edit this look / New look / Options (second set) | buttons | Remove | Duplicates of 5–7 |
| 40 | "Make the lookbook" (dark primary) | button | Context: after Create look or Save | Secondary "See lookbook". Must not outrank the primary |
| 41 | "How it was designed · More" | disclosure | Context: under the look, collapsed | |
| 42 | "Credits and licences" | link | Move | Footer |
| 43–44 | "Side 1" / "Side 2" | stage buttons | Context: piece action | "Reverse" on the selected piece. Optional whole-look toggle "Statement side / Plain side" in the View menu |
| 45 | "Pause" | stage button | Keep | Motion control (WCAG 2.2.2), labelled "Pause motion" |
| 46 | "Your body changes" slider, −15 cm / 0 / +15 cm, "as you are today", "back to today" | fieldset | Context: Fit to me | "If your size changes" |
| 47 | "More views and movement" (open on desktop) | disclosure | Context: figure "View" menu, closed | |
| 48–49 | "Side 1 · statement" / "Side 2 · matte" | radios | Remove | Duplicate of 43–44 |
| 50–53 | Front / Side / Back / Adjusters | buttons | Front/Side/Back go in the figure toolbar; Adjusters goes in Fit to me ("Show adjusters") | |
| 54–56 | Still / Sway / Walk | radios | Context: View menu | Default Still, or a gentle sway paused by "Pause motion" |
| 57 | "Turn slowly" | checkbox | Context: View menu, or remove | |
| 58 | "3 of 4 pieces fit: sleeves (gauntlet sleeve, three quarter (length)) tight · More" with FITS/TIGHT cards | disclosure | Context: Fit to me, plus one line on the affected piece | "Sleeves may be tight at the wrist. Fit to me" |
| 59 | "Showing a mannequin built from your measurements." | status | Keep, rewritten | "Sample figure (UK 10)" until measured, then "Fitted to your measurements" |

**Missing from the creator today:** the brief field, "Try a sample brief", the primary "Create look", "Pieces in this look" actions, Undo, "Fit to me", "Make this look", "Find compatible pieces".

---

## Mapping to the brief

### Three visitor intentions

| Intention | Today | Gap |
|---|---|---|
| **A. Create** ("Create a look", one garment image, one sentence, "Try a sample brief"; garment and action together on a phone) | Hero button "Design a garment" plus a 40-word lede. On a phone the image and button are together (good). The button jumps to "Step 3 of 5" 10,000 px down. No sample brief. | Rename, add the sample brief, go straight into the workspace with the brief field focused or visible |
| **B. See Puzzleware** (open a finished look, try attach or reverse beside the figure; optional before/after "How it works") | Static "Puzzleware in four moves" image strip in the homepage chapters. "Build your outfit" list (Edit, ×) is far from the figure. Global Side 1/Side 2. | Put piece actions beside the figure. Add a before/after strip using the same outfit: mini, + wrap, reversed wrap |
| **C. Explore the collection** (own view; on landing one featured look + "View collection"; in the collection image, name, "Try this look"; construction inside the look) | `/collection/` exists (good) and "Open in the studio" goes to `?look=…#preview` (good). But the homepage also embeds 3 chapters + four moves + design-your-own (about 6 screens). Each collection chapter has a kicker, number, concept, ~60-word note, 2 links and a captioned detail. | Homepage: one featured look + "View collection". Collection: image, name, "Try this look". Move notes and detail captions into the look page |

### One-workspace creator

| Brief element | Today | Verdict |
|---|---|---|
| Figure | Present. On mobile it is below the fold on entry | Make it figure-first on mobile |
| Brief / describe your idea | **Absent** (in the assistant at page bottom) | Add it |
| Add photos | Present, plus 5 extra photo controls | Keep one button and the thumbnails |
| Primary action | **Absent** ("Make the lookbook" is styled primary) | "Create look" → "Edit this look" |
| Pieces in this look → attach / swap / reverse / remove | Chips present but inert. Actions live in "Build your outfit" | Wire them beside the figure, with Undo |
| Fit to me (measurements, bands, scan) | "Measure" section (step 1) + fit card + "Your body changes" + fit statuses | One entry that opens a sheet or panel |
| Make this look (patterns, materials, construction) | "Patterns" (step 4) + "Fabric" (step 5) + engine + kit + cloth form | One entry that opens a sheet or panel |
| Find compatible pieces | "From the collective" inside "Build your outfit" | Entry on the selected piece, carrying piece and band |
| One assistant entry | 6 labels; first Ask opens provider setup | "Ask" only. Provider setup at first send |

---

## Type and graphics to remove (brief section 5)

- **Monospace as the interface face:** `body { font: 400 15px/1.65 var(--mono) }` (`styles.css:116`); buttons, inputs, look notes, assistant and agent UI are all Source Code Pro. This face came from the 2022 report's brand look.
- **Three families:** Unbounded (display), Space Grotesk (labels/H3), Source Code Pro (body). Brief: one interface family (DM Sans) and the wordmark SVG only.
- **Tiny tracked caps (11.8–13 px, +0.6 to +3.8 px), as measured:** "STUDIO" (+3.1–3.8), "PUZZLEWARE", "MODULAR · REVERSIBLE", "ORBIT" caption (+2.6), "FIT BANDS · UK SIZES", "THE COLLECTION", "03 OF 06 LOOKS", "LOOK 01", "4 PIECES", "SEE THE LOOK", "OPEN IN THE STUDIO", "NEXT LOOK", "SLEEVE, SHOULDER TO HAND", "BACK, THREE-QUARTER", "WRAP IN MOTION", "PUZZLEWARE IN FOUR MOVES", "ONE OUTFIT, FOUR OUTFITS", "DESIGN YOUR OWN", "WORDS, PHOTOS OR BOTH", "SEE ALL 6 LOOKS", "YOUR FIT", "BAND B", "START FROM", "FITS", "TIGHT", "YOUR REFERENCES", "ON THE FIGURE", "READY-MADE", "FRONT/SIDE/BACK", "CONCEPT", "SILHOUETTE", the collection nav "COLLECTION · DESIGN · STUDIO", "ALL LOOKS", and the lookbook "LOOKBOOK".
- **Badges:** "Puzzleware" pill, READY-MADE, BAND B, FITS, TIGHT, "API key required", "✓ ORBIT" preset pills.
- **Grids and frames:** 28 px graph-paper body background (`styles.css:120`), holo `inline-rule` under the header and above the footer, card-in-card panels with heavy radius and shadow, dashed photo slots.
- **Report-inspired graphics:** puzzle-piece step numbers 1–5 and "?", the fit-band A–F strip on the hero and in the fit card, Fashionpedia term chips, the circular footer stamp, "Look 01 / 4 pieces" counters, agent cards with `[::1]` addresses.

---

## Copy rewrites (sentence case, plain, short)

| File | Before | After |
|---|---|---|
| studio/index.html | Skip to the studio | Skip to content |
| studio/index.html | PUZZLEWARE · MODULAR · REVERSIBLE (eyebrow) | (remove) |
| studio/index.html | Clothes that grow with you, piece by piece. | Design a look. Change how it's worn. |
| studio/index.html | Bases fit your body. Lengths and sleeves zip on and off. Every piece turns inside out… (40 words) | Pieces zip on, come off and turn inside out. Try it on the figure. |
| studio/index.html | Design a garment | Create a look |
| studio/index.html | (none) | Try a sample brief |
| studio/index.html | See the collection | View collection |
| studio/index.html | Private by design: your figures stay in this browser unless you use the assistant. | (move: "Your measurements stay in this browser." in Fit to me) |
| studio/index.html | Grows with you / Two sides / One standard (chips) | (remove; How it works captions: "The mini" · "Zip on the wrap" · "Same wrap, second face") |
| studio/index.html | Measure · Outfit · Design · Patterns · Fabric · Assistant | Create · Collection · How it works · Ask |
| studio/index.html | Design and see it on you | Create a look |
| studio/index.html | Add reference photos, tell the assistant what you want… Drag to turn. Pinch to zoom. | (placeholder) Describe your look, for example a silver one-shoulder mini with a wrap at the hip |
| studio/index.html | YOUR REFERENCES | (remove) |
| studio/index.html | New look / Edit this look / Options | Create look (then Edit this look); "Show 3 options" after a result |
| studio/index.html | Design from my photos | (merged into Create look) |
| studio/index.html | Add up to 3 photos of garments you like, or just describe what you want to the assistant. | Up to 3 photos |
| studio/index.html | Where your photos go (+ paragraph) | Photos stay in this tab and go only to your AI provider when you create. |
| js/look-card.js | ON THE FIGURE / READY-MADE | Sample look |
| js/look-card.js | (aria) Choose a piece to edit | Pieces in this look (visible heading) |
| js/look-card.js | Make the lookbook | See lookbook |
| js/look-card.js | Pattern: 3 of 4 pieces drafted; drafted by the pattern engine once you enter your measurements: the princess seams. | Patterns ready for 3 of 4 pieces. The bodice needs your measurements. |
| js/look-card.js | Outline | Outline view |
| js/look-card.js | Nothing on the figure / Ask the assistant to design a garment, or choose one of the looks under Build your outfit. | Start with the sample figure. Describe a look or try a sample brief. |
| studio/index.html | Side 1 / Side 2 | Reverse (on the selected piece); toast "Same wrap, second face." |
| studio/index.html | Pause | Pause motion |
| studio/index.html | Your body changes / back to today | If your size changes / Reset |
| studio/index.html | More views and movement | View |
| studio/index.html | Adjusters | Show adjusters |
| js/view.js | 3 of 4 pieces fit: sleeves (gauntlet sleeve, three quarter (length)) tight | Sleeves may be tight at the wrist. Fit to me |
| js/view.js | Showing a mannequin built from your measurements. (with starter figures) | Sample figure, UK 10 (after measuring: Fitted to your measurements) |
| studio/index.html | Step 3 of 5 · Design / Next: Get the pattern / Steps | (remove) |
| studio/index.html | Ask the SZUGAR studio + 45-word paragraph | Ask · "Ask for a change to this look, or about fit and fabric." |
| studio/index.html | What it can do, and what it sends | (move to provider connect) What's sent to your provider |
| studio/index.html | Who it can ask: this studio and 3 partner sites | (move into settings) Connected sites |
| site.js / runtime config | API key required (badge) | Connect an AI provider to send messages. The sample works without one. |
| studio/index.html | Measure (section) / Find my fit | Fit to me / Use these measurements |
| studio/index.html | Patterns / Download SVG / Print at home | Make this look / Download pattern / Print at home |
| studio/index.html | From the collective / Pieces by designers who build on the SZUGAR standard. | Find compatible pieces / Pieces from other designers that zip onto this one |
| collection/index.html | THE COLLECTION · 06 LOOKS / Six looks in Puzzleware. | Collection |
| collection/index.html | Each look is shown whole first, then by the one detail… | (remove) |
| collection/index.html | Start with ORBIT / Design your own | (remove; the cards are the choice) |
| collection/index.html | Look 01 · 4 pieces | (remove) |
| collection/index.html | See the look / Open in the studio | Try this look (the image opens the look page) |
| collection/index.html (ORBIT) | Concept + 60-word note + "Sleeve, shoulder to hand: The sleeve hangs from an armlet below a bare shoulder: the gap is the construction." | Card: image, "ORBIT", "Try this look". Look page, "How this sleeve attaches": "The sleeve zips onto an armlet, so the shoulder stays bare." |
| collection/orbit.html | Open in the studio | Try this look |
| collection/orbit.html | ALL LOOKS | All looks |
| collection/orbit.html | FRONT The whole silhouette. / BACK The whole silhouette from behind. / SIDE From her left side. | Front / Back / Left side |
| js/editorial.js | Puzzleware in four moves / One outfit, four outfits / Unzip, zip on, change the length, turn it inside out. | How it works · Same outfit, three ways |
| js/editorial.js | Design a garment no one has made yet. | (remove; duplicate of Create) |
| studio/index.html | Built in pieces. Made to last. (+ stamp) | (remove stamp; keep the footer demo line) |

---

## All findings

| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P0 | 3,6 | Creator `#preview` | No brief field and no primary action; the input lives in the assistant 4–6k px away; Edit teleports away from the figure | Brief textarea + Try a sample brief + Add photos + Create look beside the figure |
| F2 | P1 | 6,8 | Whole Studio page, nav, mobile bar | One 19–24-screen numbered funnel; 6-step nav; "Step 3 of 5"; Measure before Create | Split into Home / Create / Collection (+ How it works); nav of 3 + Ask |
| F3 | P1 | 8 | Creator | 42 controls (16 on the first screen) at 1440 and 31 (10) at 390; figure below the fold on mobile; duplicated controls | First view = figure, brief, Add photos, Create look, Pause, name; the rest in context |
| F4 | P1 | 1,7 | Look card pieces, Build your outfit | Piece chips inert; assembly 1,800 px away; reverse is global | "Pieces in this look" with Attach / Swap / Reverse / Remove / Undo beside the figure, no key needed |
| F5 | P1 | 2,4,9 | Nav, bar, assistant | 6 assistant labels; Ask opens API-key setup; developer details exposed | One "Ask" panel; provider setup at first send; Connected sites in settings |
| F6 | P1 | 8 | styles.css, editorial.css | Monospace body; 3 families; ~40 tiny tracked caps; grid, badges, step badges | DM Sans only + wordmark; sentence case; warm neutral; status as words |
| F7 | P2 | 8,10 | Homepage hero + chapters | Fit-band strip, 3 promise chips, 150-word privacy text, 3 chapters + four moves + design-your-own (~6 screens) | One featured look + View collection; before/after How it works |
| F8 | P2 | 4,8 | collection/ | Dark theme diverges; triple explanation per look; two actions per look; numbering; Design/Studio ambiguous nav | Image, name, Try this look; details on the look page; shared light theme and nav |
| F9 | P2 | 4 | Skip link, CTA, Steps sheet, `#refs-file` | Focus stays on body after jumps; skip label/target mismatch; sheet not modal; invisible tab stop | Focus the target heading or field; "Skip to content"; remove the sheet or make it modal; `tabindex=-1` |
| F10 | P2 | 1,9 | Fit summary, look card | "Built from your measurements" with starter figures; sample vs fitted unclear | "Sample figure, UK 10" → "Fitted to your measurements" |
| F11 | P2 | 5 | Mobile action bar | "Next: Get the pattern" pushes the funnel from the creator | Remove; the bar (if any) carries the creator's primary and does not cover it |
| F12 | P3 | 8,10 | Look card | Fashionpedia term chips, 70-word note, credits link in the creator | Move into "How it was designed" and the footer |
| F13 | P3 | 8 | Body text | 15 px monospace; desktop sub-paragraphs run ~1,000 px wide | 16–17 px DM Sans; max ~65ch |
| F14 | P3 | 8 | `data-open-desktop` disclosures | "More views and movement" and fit statuses open by default on desktop | Closed by default; open on demand |
| F15 | P2 | 4 | Creator | New look/Edit/Options ×2, Side 1/2 ×2, Front/Side/Back ×2, Make the lookbook ×2, Pause vs Movement | One control per action |
| F16 | P2 | 2 | Labels | "Side 1/Side 2", "Band", "Adjusters", "Options", "partner network", "10 website actions connected" | Plain words: Statement side / Plain side, Reverse, Fit to me, Show 3 options |

---

## Screenshots (BEFORE)

All in `scratch/hero/ux/before/`, JPEG q70, DPR 1:
- Homepage: `studio-home-first-{390,1440}.jpg`, `studio-home-screen2-{390,1440}.jpg`, `studio-home-fourmoves-{390,1440}.jpg`
- Creator: `studio-creator-entry-{390,1440}.jpg` (after "Design a garment"), `studio-creator-screen2-{390,1440}.jpg`, `studio-creator-look-{390,1440}.jpg` (`?look=orbit#preview`), `studio-piece-selected-{390,1440}.jpg`, `studio-edit-intent-{390,1440}.jpg`, `studio-lookbook-{390,1440}.jpg`
- Funnel sections: `studio-measure-{390,1440}.jpg`, `studio-outfit-{390,1440}.jpg`
- Assistant entry: `studio-assistant-{390,1440}.jpg`, `studio-ask-tap-390.jpg`
- Mobile chrome: `studio-actionbar-390.jpg`, `studio-steps-sheet-390.jpg`
- Keyboard: `studio-kbd-skip-{390,1440}.jpg`, `studio-kbd-input-focus-{390,1440}.jpg`
- Collection: `studio-collection-first-{390,1440}.jpg`, `studio-collection-orbit-{390,1440}.jpg`, `studio-collection-orbit-screen2-{390,1440}.jpg`

## Run notes

- Delegated read-only run: no repo files were edited, no live-server or overlay was used, no snapshot was persisted to `.impeccable/critique/`, and the questions were skipped.
- The detector (`impeccable detect --json`) was refused by the permission classifier; the deterministic scan is missing. Re-run it with permission if a detector pass is wanted.
- The `measure` screenshots show the Steps sheet still open: the probe navigated by hash after opening the sheet, and the sheet does not close on `hashchange` (noted as a minor finding).
- Not verified: the engine and consent dialogs (they need measurements or a live provider), live AI creation, save/reopen, and Back across views (no views exist yet).
- Probe scripts are in the session scratchpad `ux/` folder: `studio-critique-kbd.cjs`, `studio-critique-more.cjs`, `studio-critique-piece.cjs`. The first BEFORE pass used `shots.cjs`, which another agent later overwrote with its own script.
