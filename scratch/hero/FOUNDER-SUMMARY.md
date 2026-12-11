# SZUGAR capsule: where things stand (for the founder, 10 Dec 2026)

Short version: Lode is gone from all four sites. The **SZUGAR capsule, "12 pieces. 47 garments."** is
in its place, drawn with the browser method you chose (method A, "tailor-hang"). Everything is on the
branch `feature/hero-puzzleware`. With your go-ahead it went live on `main` on 6 Dec (build
bb86c66). Three close-up rounds followed (sections 10 to 12). Round 3 (build 763370b) passed
the checker as safe for main and goes live next; until then the live sites show bb86c66.

One-page picture of it all: `scratch/hero/capsule/progress/FINAL-contact-sheet.jpg`.

## 1. Open these

| Site | Preview link |
|---|---|
| SZUGAR Studio | https://feature-hero-puzzleware.szugar-studio.pages.dev |
| Pipacs (extra sleeves) | https://feature-hero-puzzleware.szugar-pipacs.pages.dev |
| Kavics (extra legs and skirt lengths) | https://feature-hero-puzzleware.szugar-kavics.pages.dev |
| The Remnant Room (the crepe) | https://feature-hero-puzzleware.szugar-remnant-room.pages.dev |

The previews are rebuilt each time the branch is pushed (the last deploy run succeeded). They could not
be opened from the build machine (its network blocks `pages.dev`), so if a page looks older than the
pictures here, it is still deploying: wait a few minutes and reload.

## 2. The 90-second demo: what to click

No AI key is needed. Without one, a prepared example answers the two assistant sentences with the same
moves the assistant makes, and says "Without an AI key:".

1. **Home.** Let the loop of stills run a moment. Tap **Try the sample**.
2. **Tee + mini** appears: Pearl crew top over the Ink mini.
3. In the shelf, **Sleeves → Long sleeves → Attach**. The sleeves slide in and the zip lights.
4. **Skirt lengths → Midi length → Attach**. The skirt gets longer.
5. Under **Pieces in this look**, tap **Crew top → Reverse**, then **Long sleeves → Reverse**. All four
   pieces are Ink now, so the label says **Long-sleeve midi dress**.
6. Tap **Pieces apart** above the figure (four labelled pieces, four zips), then tap it again.
7. Type `swap the skirt for trousers` in **Describe a change**, press **Edit this look** (or
   open **Ask** and type it there). Skirt off, shorts and slim legs on: **Long-sleeve jumpsuit**.
8. Type `make these wide-leg trousers`. The slim legs come off, then the wide legs zip on:
   **Long-sleeve wide-leg jumpsuit**. "Same shorts, new legs."
9. **Save look** (or type `save it as Weekend`).
10. **Your looks** → the saved look. It comes back exactly as saved.

The full script with what to say at each step: `docs/hero/DEMO.md`.

## 3. What to look at

- **The garments against method A.** Clean pressed trousers, the soft bell from the elbow (no frill),
  the A-line midi with soft flutes, no centre pouch, no seat cling, no thigh marks. Colours are a little
  richer than A (Camel browner, never mustard; Ink deep; Pearl clean; Oxblood only inside the waistcoat).
- **The puzzle showing.** A thin tonal zip at every join, **Pieces apart**, the attach and swap
  movements, the waist tabs on the mini and shorts and the side lacing (**Grows with you** button).
- **The count.** Home: "12 pieces. 47 garments." and **See all 47** (5 tops x 7 lowers). A top and a
  lower in the same colour are named as a dress, playsuit or jumpsuit; otherwise "Top + lower".
- **The partners.** Pipacs sells the extra sleeves, Kavics the extra legs and skirt lengths, The Remnant
  Room the crepe in Ink, Pearl, Camel and an Oxblood remnant. Chrome and holo are gone from all of them.
- **On a phone.** The same flow works at phone size (390 px); the pieces sit under the figure.

## 4. What changed and why (4-5 Dec)

- **4 Dec, your decisions.** Lode (the silver one-shoulder mini, chrome wrap, clasp, wrap zip, Blender
  drapes, Lode stills and lookbook) retired; the capsule replaces it everywhere; browser method A; no
  Blender on the sites and no paid server (the Blender scripts are kept as an offline tool only).
- **Built in five rounds overnight** (C1-C5): method A brought in and Lode removed; the twelve pieces
  shaped and the puzzle drawn on the cloth; Home, How it works, the collection (six capsule looks), the
  assistant, the no-key walkthrough and the partner sites rewritten; a tuning pass; final pictures.
- **5 Dec morning, two reviews** (an art-director review of the garments and a UX review of the sites)
  led to one more round of fixes: richer Camel, finer crepe surface, closed shoulder notch, fitted long
  and elbow sleeves, a rounder mini, a midi with seven soft flutes, a tapered pencil, longer bermudas,
  slimmer ankle legs; and plainer words on the site ("Sample look · no AI key needed", **Clay / Colour**
  instead of Matte / Finished, Pieces before the text box, a Grows with you view).
- **The Fit Standard** lost the wrap zip (Lode's) in all four copies at once and now has three joins:
  sleeve, skirt length (moved to 36 cm below the waist, so the pattern matches the mini you approved)
  and trouser leg.
- **Today, this round (evidence):** the demo was re-run and re-photographed on the fixed sites, the
  documents in `docs/hero/` were brought up to date, and this summary and the contact sheet were made.

## 5. Decisions taken for you (all small; easy to change)

1. Short piece names in the code (`n-elbow`, `n-bell`, `n-wide`).
2. The midi is A-line with no slit; the bell is a soft custom bell, not the drafter's flounce.
3. The skirt join is at 36 cm in the Fit Standard (version number kept at 0.2).
4. The capsule uses method A's tailoring whenever only capsule pieces are worn; looks a visitor designs
   with the design assistant keep the general drawing.
5. Chrome prints stay possible in the design assistant's vocabulary, but no capsule look, partner piece
   or fabric uses them.
6. Pipacs and Kavics also sell a few extra colourways (Camel / Ink sleeves; Camel / Pearl wide legs and
   midi). They are never counted in the 47.
7. The demo saves the look by hand (**Save look**), so the assistant's moment stays "a new shape".
8. The midi's flutes are a bit deeper than first planned (2.4 cm) and the bermudas end 13 cm below the
   knee: shallower read stiff, shorter read as slim shorts.
9. The Studio's **Create** link in the menu opens the sample on a first visit, so the puzzle is the
   first thing anyone sees.
10. The colour toggle is called **Clay / Colour** (Matte clashed with "matte wool crepe").

## 6. What is simulated or not checked

- **No real AI model was used.** The assistant moments were run (a) with the prepared example and
  (b) through the real assistant code with a scripted stand-in model. A live run needs your own key.
- **Speed.** The build machine has no graphics card, so every step draws in software. Even so the
  whole demo runs in about 91 seconds at phone size; at desktop size it takes about 113-115 seconds,
  because the bigger picture is slower to draw in software. A laptop or phone with a graphics chip
  should be quicker; that was not measured.
- **Chrome only.** Not tried in Safari / iPhone or Firefox; no screen reader run.
- **Not a cloth simulation, and nothing sewn.** The pieces are drafted patterns shaped onto the figure;
  the zips, tabs and lacing are drawn. Zip positions, the 5 cm the tabs give and the reversible seams
  need a toile.
- **One body.** Pictures are on the medium sample figure (175 / 87 / 65 / 93).
- **Shops are demos.** Nothing is sold; saved looks stay in that browser.
- Full list: `docs/hero/VERIFY.md`.

## 7. Open points

The old list here was mostly fixed on 5 Dec. The capsule is now live on main (6 Dec, with your
go-ahead). What is still open is in section 12.

## 8. Fix-up (5 Dec, after the judges)

Two reviewers (art director 6.5/10, UX 7/10) looked at the build on 5 Dec morning. Two more rounds
of fixes followed, then a panel round on the shoulder, sleeve join, mini and shoes (build 5fe577c).
The contact sheet was re-taken afterwards.

**Fixed (morning rounds)**
- The camera now steps back for long lowers. The midi and wide-leg hems show down to the shoes,
  on desktop and phone.
- Shoulders: the cap is rounder and closer to the bodice, with no neck notch and no black line at
  the shoulder (more work on the shoulder below).
- The head is evenly lit. The dark band at the chin and jaw is gone.
- Wide legs now read clearly wider than slim legs (hem about 16 cm vs 10 cm across the front), and
  they are still not palazzo.
- The pencil skirt now tapers properly. The mini is a little wider at the hem.
- Slimmer pump heel.
- Joins: no dark cord when a piece is selected, and in Pieces apart each zip is one clean ring.
- A reopened look says "Saved look". Your looks lists each look once.
- Long names stay whole (no breaks mid-word) in the Home grid and the look card. The text box now
  suggests "zip on the long sleeves". Pipacs and Kavics write the colour names with capitals.
- The assistant's background notes now talk about the capsule colours, not chrome.

**Fixed in the panel round (5 Dec, afternoon)**
- Shoulder: the crew top now follows one smooth shoulder shape on the figure, so the cap sits closer
  to the bodice and the seam is shaded as one surface. The bare figure's shoulder is smoother too
  (the front crease is gone). The waistcoat armhole is unchanged.
- Sleeve join: the top of each sleeve now starts just off the shoulder and stays outside the
  bodice, so the elbow and bell sleeves no longer fold over themselves at the underarm.
- Mini (worn on its own): softer side line, six small waves at the hem, the hem turned under and a
  little lift at the sides. When a knee or midi length is zipped on, the join is still exactly flush.
- Pump heel: slimmer and lower at the back.

**Still open** (checked close up after the panel round; status after the polish round in brackets, see section 9)
- [Smaller, still open; round 3: very faint, see section 12] Shoulder in the still pose: on the Pearl and Ink crew top a small curved ridge still shows where
  the cap meets the bodice, from the front and three-quarter, with a dark notch at its base and a
  kink in the outline. On the moving figure in Create (turned 30 degrees) it is much softer.
- [Hem corners fixed in the close-up round; box shape still open] Ink top from the side: the cap still looks a bit like a square block, the hem kicks out at both
  corners, and there is a thin light line at the back hem corner and a bright mark at the back of
  the cap from behind.
- [Moving figure fixed in the close-up round; photo pose back to the level on main in round 2, see section 11] Long sleeves on, front and three-quarter: just below the zip the underarm still looks a little
  ragged (a lighter wedge on Ink, most visible with a Pearl elbow sleeve on an Ink top), and from
  the side there are small stubs at both ends of the zip. Clean on the moving figure in Create.
- [Fixed] Pearl cap, close up with extra contrast: a faint row of dotted ticks on the front of the cap and a
  small dark tick at the bottom of the cap edge.
- [Fixed] From the front the cap still reads as a rounded puff set on the bodice, with a slight peak at the
  top and a square corner at the underarm.
- [Fixed] Mini on its own: the hem is softer and gently waved, but the outline still reads as a
  straight-sided trapezoid, with a small step on one side seam in three-quarter.
- [Back fixed; heel tab fixed; far-shoe peek still there but much smaller in round 3] Pump from behind: the heel back is still a round bulb wider than the ankle, with small ridges;
  from the side the top edge of the shoe looks jagged where it meets the skin.
- Close-up pictures of each point: `scratch/hero/judge/panel-verify/`.

**Checked and fine**
- Mini to knee or midi length: all four joins (Camel and Ink, knee and midi) sit flat from every
  side, and the waist tab is clear.
- The demo route works on desktop (1440) and phone (390) on the current build: Home, Try the
  sample, long sleeves, midi, reverse to the Long-sleeve midi dress, Pieces apart and the rest.

**Decided while you were offline** (easy to change)
- **Waistcoat naming.** The waistcoat row uses "Waistcoat ..." throughout: Waistcoat mini dress,
  Waistcoat playsuit, Waistcoat wide-leg jumpsuit (no more "Sleeveless ..."). Still 47.
- **Grid colours.** In See all 47 the tops on their own are Pearl (the waistcoat Camel), and the
  lowers on their own alternate Ink and Camel. The pairs are all one colour, so they read as
  dresses, playsuits and jumpsuits. A note beside the grid says every piece also reverses.
- **Wide legs.** Made clearly wider than the slim legs (see above) so the assistant's "make these
  wide-leg trousers" shows a real change. They are still tamed, not palazzo.

## 9. Polish (5 Dec evening)

One more round on the build (bb86c66), then the contact sheet was re-taken
(`scratch/hero/capsule/progress/FINAL-contact-sheet.jpg`; nothing broken on it).

**Fixed this round**
- **Ask without a key.** The Ask chat and its example buttons now run the sample moves with no key
  (for example "Make these wide-leg trousers": the slim legs come off, the wide legs zip on). Anything
  it does not know gets one short line and opens the key settings. On a phone the sheet drops to half
  height while the figure changes, so you can watch it.
- **Shoulder in the photos.** In the slightly turned photo pose the cap now sits flatter on the
  bodice: no puff or peak from the front, and the dotted ticks on the Pearl cap are gone. The moving
  figure in Create is unchanged.
- **Mini.** The side line now curves out gently (a soft A-line, not a trapezoid), with small waves
  and the hem turned under all round. No step at the side seam. Joins to the knee and midi lengths
  are still flush.
- **Shoes.** From behind the pump is clean now: no balloon heel, the back follows the heel and the
  top line is straight. The stiletto is slimmer.

**Still open** (close-up check after this round; status after the close-up rounds in brackets, see sections 10 to 12)
- [Crescent still open but very faint (round 3); moving-figure notches fixed] **Shoulder, photo pose:** a small pale crescent still shows at the top of the front cap seam
  (front and three-quarter). Smaller than before, not gone. Small notches at the front underarm on
  the moving figure.
- [Torn corners and streak fixed; box shape still open] **Ink top from the side:** the cap still reads a bit like a square box with a flared hem corner;
  on the moving figure the hem corners at the underarm are a little torn, with a light sliver and a
  dark streak across the cap.
- [Back flap and front gash fixed; photo-pose kink fixed in round 2 (as on main)] **Underarm with sleeves:** in the back three-quarter view of the moving figure a small stepped
  flap sticks out at the back underarm (long and elbow sleeves), plus a small gash at the front.
  In the photos only a small kink and a thin bright tick.
- [Fixed] **Pump from the side:** a small curled tab sticks up at the top of the heel back and breaks the
  shoe's top line.
- None of these show at normal viewing size on the contact sheet; they are close-up details.
  Pictures: `scratch/hero/judge/polish-verify/`.

**Checked and fine**
- No dotted ticks on the Pearl cap; no cap puff or peak from the front (Pearl and Ink, both poses);
  the mini reads as a soft A-line from every side (Ink and Camel).
- The demo route runs on desktop (1440) and phone (390) with no key and no errors.

## 10. Close-up round (9 Dec)

**Live.** With your go-ahead the capsule went live on main on 6 Dec (build bb86c66): the Studio at
szugar-studio.pages.dev and the three partner sites (Pipacs, Kavics, The Remnant Room). This round
(build fce2501) is on the working branch and has not gone to main yet (round 3 is going;
see section 12).

The contact sheet was re-taken on the new build
(`scratch/hero/capsule/progress/FINAL-contact-sheet.jpg`; nothing broken on it).

**Fixed this round**
- **Back underarm with sleeves** (moving figure, back three-quarter): the flap with skin showing is
  gone with long and elbow sleeves, Pearl and Ink, and a Pearl sleeve on an Ink top.
- **Front underarm** (moving figure): the gash is gone. A soft fold shadow is left, which reads as
  cloth.
- **Ink cap hem corners** on the moving figure: no more torn corners, light sliver or dark streak.
- **Long-sleeve wrist:** the light rim inside the cuff is gone on Ink. On Pearl the inside is the
  sleeve's own colour, which is right.
- **Pump:** the curled tab over the heel is gone.
- Still fine: no dotted ticks and no puff or peak on the cap; soft A-line mini; mini joins flush.

**Still open** (close-up check after this round)
- [Box still open; sliver fixed in round 2; back step unchanged] **Ink top from the side:** the cap still reads as a box, with straight sides and square lower
  corners (the top is a little rounder). A tiny light sliver at the back hem corner and a small step
  in the back view.
- [Still open] **Shoulder, photo pose:** the pale crescent at the top of the front cap seam is the same size, with
  a smoother edge.
- [Fixed in round 2; still clean in round 3] **Underarm, photo pose:** not fixed, and a bit worse. The bodice side now bulges into the sleeve
  with a sharp corner a few cm below the armpit (crew top alone and with sleeves). On Pearl, turned
  away, a tiny dark tick shows at the armpit.
- [Still there in round 3 but much smaller] **Shoes from the side:** with both feet in view, a small grey shard of the far shoe shows above
  the near heel. With one foot in view the top line is clean.
- All are close-up details; none show at normal size on the contact sheet. Pictures:
  `scratch/hero/judge/closeup-verify/`.

## 11. Close-up round 2 (9 Dec)

**Not on main.** The checker says this build (fdd567b) is **not safe for main** yet: one new small
gap at the underarm (below). Main and the live sites stay at bb86c66, as you approved on 6 Dec. (Round 3 fixed
that gap; see section 12.)

The contact sheet was re-taken on this build
(`scratch/hero/capsule/progress/FINAL-contact-sheet.jpg`; nothing broken on it).

**Fixed this round**
- **Underarm in the photos:** the kink the first close-up round added (seen on the Pipacs sleeve
  cards) is gone. The cards are as clean as on main, the shoulder outline a little smoother.
- **Shoulder:** no notch at the top of the cap seam, no shard at the shoulder, no pinhole behind it.
- **Moving figure, back underarm:** the flap is gone (Pearl, Ink, long sleeves both colours).
- **Ink cap hem:** no torn corners, sliver or streak.
- **Wrist:** no light rim inside the long sleeves.
- **Pump:** no curled tab at the heel on the moving figure; the back of the shoe is smoother.
- **Pieces apart:** the dark tab under the cap and the specks at the underarm are gone; a pinch
  under the armhole found during the round was fixed too.
- Also smaller: waistcoat armhole notch, the side line above the cap with mixed colours.

**New problem (why it is not on main)**
- [Fixed in round 3] **Moving figure, front underarm (Pearl):** turned 30 degrees, a thin wedge of skin shows between
  the sleeve cap and the bodice from the front and three-quarter. Not there on main. Close-up only.
  Picture: `scratch/hero/judge/closeup2-verify/pass3/REG-30deg-underarm-gash-3way.jpg`.

**Still open** (as on main, no worse; status after round 3 in brackets)
- [Still open] **Ink top from the side:** the cap still reads as a box.
- [Still open, very faint] **Shoulder, photo pose:** the pale crescent at the top of the front cap seam (Pearl).
- [Still open] **Back three-quarter:** a small step in the bodice.
- [Shard smaller; tab gone] **Shoes:** the far-shoe shard was not seen, but not proven gone. In the photos a faint seam shade
  at the heel back and a much smaller tab at the heel top.
- All close-up details. Pictures: `scratch/hero/judge/closeup2-verify/pass3/`; summary shots
  `scratch/hero/capsule/progress/CU2/`.

## 12. Close-up round 3 (10 Dec)

**Safe for main.** The checker went over this build (763370b) against the live sites (bb86c66) and
the previous try (742365b), and says it is **safe for main**: nothing is worse than live, and
several things are cleaner. It goes live on main next.

The contact sheet was re-taken on this build
(`scratch/hero/capsule/progress/FINAL-contact-sheet.jpg`; nothing broken on it).

**Fixed this round**
- **Underarm, moving figure (turned 30 degrees):** the thin wedge of skin from round 2 is gone. The
  sleeve cap now laps over the bodice cleanly, with or without sleeves, Pearl and Ink, from every
  side. The white slot and small flaps that live has are gone too.
- **Zip tape with mixed colours** (photo pose): the top edge of the tape is straight again, as
  straight as live or better. The zip teeth now show evenly round every tape.
- **Pipacs sleeve cards:** the thin light line on the right front of the cap is gone, and so are
  live's small dot and dark nub at the shoulder. All 24 card pictures are as clean as live or
  cleaner.
- **Kavics cards:** as clean as live (top, waist tabs, shoes).
- **Shoes:** the curled tab at the top of the heel is gone from the side, in both poses.
- Also gone: a faint dotted line on the front cap seam, a small sliver at the back underarm and a
  light speck at the waistcoat shoulder.
- The bare figure's shoulder looks the same as live.

**Still open** (all close-up details, none worse than live)
- **Ink top from the side:** the cap still reads as a box (straight sides, flat corners). Same as
  live.
- **Shoulder, photo pose:** a faint crescent on the front of the cap. Seen only with extra
  contrast; not visible at normal size.
- **Back three-quarter:** the bodice side still pinches in under the armpit, then bulges out
  (Pearl and Ink). Same as live.
- **Shoes from the side:** a small step at the top of the heel, where the far shoe peeks over the
  near one. Much smaller than live.

Pictures: `scratch/hero/judge/closeup3-verify/pass3/` (open points: `ev/CAP-ink-4way.jpg`,
`ev/CAP-front-crescent-9deg-stretch.jpg`, `ev/O-back34-torso-4way.jpg`, `ev/PU-feet-4way.jpg`;
cards: `cards/G3-pipacs-cards-3way.jpg`); summary shots `scratch/hero/capsule/progress/CU3/`.

Where to read more: `docs/hero/DEMO.md` (script, timings), `docs/hero/UX-TASKS.md` (the six user tasks,
all passing), `docs/hero/CHANGES.md` (everything removed or renamed), `docs/brand.md` (palette and photo
rules), `docs/DEVELOPMENT_TIMELINE.md` §15 (the story of these two days).
