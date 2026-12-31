# Engine round, 23 and 24 December 2026: progress and decisions (design/atelier)

Prioritised and kept current so the work survives context compaction. Newest decisions first in
each section. The brief: strengthen the garment construction engine, the modular pattern-cutting
system, the fashion design of the capsule, visual realism and the agent's fashion intelligence,
preserving the stylist, the symmetry defaults, customer colour choices and the shared renderer.
The founder allowed the preview and the live site on 24 December.

## Status board

| # | Objective | State |
|---|---|---|
| 1 | Garment construction engine | the cloth model (milestone 1); plain skirts from any maker hang as cut cloth, at the girth they are cut to (D8); hem-ring solve and normal vote fixed on the way |
| 2 | Modular pattern-cutting system and compatibility | the join interface in the standard and the earned claims on every row (milestone 2, D4); corrected after an adversarial review so the interface states only what the drafters cut (D5); a pair also says whether its seams meet, and a slit may not cut the zip (D7) |
| 3 | Fashion design of the capsule | six new in-house designs beside the six atelier ones: "the in-house twelve", all on the two standard bases (D8) |
| 4 | Visual realism | shop cloth materials on every piece (milestone 1); cloth-specific hang (milestone 1); the capsule crepe on another maker's design is drawn as the crepe (D5). Layer shade between pieces, the lip's shade and turned edges on every finished look (D7, D8). Not done: a real thickness on every cut edge |
| 5 | Agent fashion intelligence | milestone 3 (D5): no-key transformation intents (keep the base, change the extension), cloth facts and join claims on every row and in pageFacts, the `transform` topic, the front agent's rule; the review's ten no-key findings fixed (D5) |
| 6 | Visual evaluation and the final selection | before/after sheets per milestone; every stored picture of the site retaken on 24 December (D9), and again on the human figure the same day (D13) |

## Working rules for this round

- Engine level first: a change must reach every garment through the shared draw path
  (`garment-mesh.js buildOutfit`, `tailor-hang.js`, `decor-kit.js`, `preview3d.js`), never one
  garment at a time.
- Validate on representative pieces (the capsule midi, the wide legs, the bell and souffle sleeves,
  the curtain, opera and meridian marketplace designs) before any collection-wide change.
- Symmetry stays the default; `design.asymmetric` keeps deliberate asymmetry.
- Visual simulation and validated pattern geometry are named apart in code, state and copy.
- Targeted tests after each step; full suite (`npm test`) before any push; no test weakened.
- Commit coherent milestones locally; push only after the full suite is green.
- What the user approved stays: the capsule in its crepe and every marketplace design in its
  maker's cloth are compared byte-for-byte against the committed engine
  (`scripts` live outside the repo in the session scratchpad: a sha1 of every module's positions
  for 4 capsule looks + 63 designs, sections A and B of the comparison).

## Decisions

### D28. The seamstress network

Founder, 28 December: connect a visitor with real local seamstresses, not only with designers. Profiles with work
and ratings; the closest first, "because with closest you can usually go and do real measurements"; and also the
best match for the style or fabric, who may live further away but in the same country.

- **Two names, always.** `js/seamstresses.js suggest()` gives the closest person (a fitting in person within 40
  miles, otherwise a video call and sewing by post) and the best match: experience, fabrics they sew, and designs
  like the outfit in their portfolio. Distance only decides between two who suit it equally well.
- **Real places, made-up people.** Towns and UK postcodes come from open data and are looked up in the browser
  (`js/places.js`, `js/places-data.js`): no map service is asked. Typed in the chat, it goes with the message to the
  visitor's own AI, or to the no-key script. The 35 people, their work and ratings are
  made up for the demo, and the page says so. Nobody is contacted.
- **A profile is the person's own page.** Founder: "each profile looks like a separate profile … not the
  marketplace". Every one has its own paper, ink and accent colour, the lettering of a woven label, a way of
  sticking pictures in (tape, film, prints, polaroids, pins or plain), a story in the first person, three outfits
  sewn for SZUGAR and three pictures of other work (catwalk, stage, a shoot, a wedding).
  `js/seamstress-profiles.js` holds them.
- **The photographs** are our own clothes, on each person's own dress stand, in a room of their own.
  `scripts/seamstress-photos/` makes them: `plan.mjs` says who shows what and where, `shoot.cjs` photographs the
  clothes on the studio's own stage, `compose.py` puts them in a Poly Haven room (CC0) in that person's light.
  Founder's rule: no stock photographs of sewing machines or hands, ever.
- **A third agent, the fitting room.** `szugar_fitting_room` has two actions of its own, `find_seamstress` and
  `book_fitting` (`js/fitting-room.js`, the same rules as the page). Booking is the studio's first action that asks
  the visitor before it runs, in the studio's own dialog. Without an AI key the same agent runs: `js/seamstress-words.js`
  reads "who can sew this near Leeds" and "book Ruth on Wednesday". A fourth robot, the fitter, joined the workshop.
- **The map says what is going on** (founder: "a little more designed visually, just to make it obvious").
  `js/seamstress-map.js`: a photograph of each person's work, real towns for bearings, coloured circles with
  their miles, the tape measure to the closest, and an arrow out of the circle to a best match who sews by post.
- **A tech pack** for the seamstress (`js/tech-pack.js`): style sheet, materials, measurements, how to sew it and the
  pattern pieces, in one PDF. It comes with the pattern licence and is free only in this demo.
- A visitor can add a profile of their own; it stays in that browser, stands first in the list with a button to remove
  it, and is never one of the two suggestions.
- **The review of 28 and 29 December** (38 findings, two rounds). What it changed: a place is the one that was meant
  (states, countries, London areas; a county is "too big", a guess is said aloud, the box keeps the country); the
  chat takes no for an answer, never opens a booking for a question, says that the people are made up, and leaves
  "I want it made in red" to the design; days and times in words; a time offered today is still there tomorrow; the
  best match is somebody who does the style, abroad if nobody at home does; nobody covers anybody on the map
  (`layout()` and `covered()` are tested). `seamstress-talk.test.mjs` holds the sentences.

### D39. The pieces apart, their patterns, and the mannequin on or off, in the studio

Founder, 30 December: "implement that feature into the actual studio so I can see the patterns separately and the pieces
separately, and on the mannequin or off the mannequin in the studio".

- Two buttons under the mannequin, no menu to open: **Pieces apart** and **Hide mannequin** (then "Show mannequin"). Any of the
  four combinations works. A new colour leaves the pieces as they lie; a new or recut piece zips the outfit together first, so
  it is seen going on. The mannequin stays as the visitor left it.
- On the mannequin what zips on comes off it: sleeves 15 cm down the arm, a length or legs 13 cm down; the top and the base stay
  (`preview3d.js` `OFF_CM`, `apartVec`). A long hem goes to the floor and no further: the mannequin stands that much higher, and
  the camera with it. Without the mannequin every piece moves a little, as before (`explodeLook(true)`, still the stage's default).
- Each piece has a tag beside the clothes with a line to it. Pressed, it opens Sewing patterns on that piece, and the pieces stay
  apart next to it (`view.js` `openPatternOf`). On a phone the two buttons are on the left and the tags take the place of the
  other buttons while the pieces are apart.
- Marketplace photographs, the Lookbook and the History pictures always show the outfit worn, on its mannequin, whatever the stage
  shows (`forPicture`, `inPlace`).

### D38. A sleeve is cut as a real sleeve

Founder, 30 December: "I think the sleeve, you just cut it, like it's not actually the sleeve pattern. So please make that so it
actually works with the pattern." Until now a sleeve was drafted as a tube that zipped to a cap sleeve 10 cm down the arm.

- **One piece with its own head** (`garments/mini.js withHead`): crown, underarm edges, hem, zipped in at the armhole. A puff is a
  sleeve head and the gathered sleeve under it. The mini sleeve was already a head.
- **One armhole per wearer** (`standard.js ARMHOLE`, `garments/bodice.js`): the fitted block's, rounded up to half a centimetre, for
  every bodycon, fitted and relaxed top with a set-in or flat shoulder, reached by moving the underarm and the back and chest
  width. The crown is that armhole and 1.5 cm of ease. Checked on 4,104 bodies and cuts (216 refused, as before: an upper arm too
  full for band F). Back and front of the crown differ from top to top by up to 1 cm at the largest size, so a notch can be 1 cm off.
- An oversized top keeps its own, deeper armhole, and the page says that a sleeve cut for the others does not fit it.
- A top designed with a cap, sharp, standing or pleated shoulder still takes its sleeves 10 cm down the arm.
- **The underarm opens with the lacing.** The top's sides are laced up to the armpit, so the first few centimetres of the sleeve's
  underarm stay open, with two eyelets on each edge, and are laced on with them (`mini.js openCm`). Below that it is a seam.
- **Every designed top takes sleeves.** A shoulder the design does not name is the usual set-in one (`fitting-set.js`). "A sleeveless
  gown", then "zip on long bell sleeves": the visitor's own top is cut again with a shoulder, and without the sleeves it is
  sleeveless as before (`design-spec.js readyForSleeves`, `app.js recutForSleeves`). Halter and strapless tops get armlets; another
  designer's sleeveless top stays as it is.
- **What stays on keeps its shape.** A skirt or trousers kept beside a new design used to lose the drawing of their fullness, so a
  flared gown went narrow when sleeves were zipped on in the chat (it was so before this too). A kept piece now carries what it
  was cut with (`app.js setBeside`, `cutWith`), through undo, a reload and a saved look.
- "Zip on long bell sleeves" without an AI key draws them to the wrist, in the gown's own fabric, onto the visitor's own top. The
  studio's own bell sleeves stop at three-quarter length and still answer to "bell sleeves" (`understand.js LONG_BELL`).
- The armhole no longer follows the top's own waist or flare: 12 cuts on each of 216 bodies agree to the half centimetre.
- The kit list, tech pack, join facts and flats say the same: one zip at each armhole. A listed sleeve gives the zip it will really
  be cut with, on the top that is worn. A bell-sleeve look takes 0.2 m more fabric than the old two-part sleeve.
- Measured on the pattern, not sewn: a toile is the proof.

### D37. A sleeve slides on

Founder, 30 December: "before it is a sleeveless dress, and then suddenly it changes into like one with a sleeve, and I want
the sleeve to sort of like slide on onto the mannequin".

- A designed or marketplace sleeve goes over the hand and up the arm in 1.6 s (`preview3d.js` `playMoves`, `pulledOn`), also
  when the chat designs it (`app.js slideSleeves`) or recolours it on the way. A sleeve that only changes shape does not slide.
- The figure's arm is thinner inside a sleeve on its way (`armTube`, in the figure's shader): a tight cuff is narrower than the
  hand, and a sleeve ends off-centre on a full arm. Nothing of it is left when the sleeve is home.
- Pictures taken during a slide show the sleeve worn (`inPlace`). Under reduced motion nothing slides.

### D36. Nothing about the designer's share, and a varied Marketplace after a fabric search

The founder on the practice video, 30 December, passed on by the laptop session.

- **The share.** The founder has not decided what a designer earns and wants no percentage on the site. Nothing is shown or
  computed any more (page, form, design, request summary, demo licences, no-key answer), and a seamstress's profile says
  what the outfit costs, not who is paid what. Asked directly, the chat says that it is not decided yet; a visitor's own AI
  reads the same with the prices. A demo licence saved before still reads right.
- **The first row.** The chat had searched "midnight cotton velvet" while choosing fabric; the Marketplace opened later on
  that search with three long velvet pieces. The menu now drops a search that the chat wrote (the chat's own way there keeps
  it, and so does anything the visitor typed), and a brief that is only a fabric or a colour gives tops, sleeves and skirts
  or trousers in turn, because any design can be made in it.

### D35. A link inside bold words in the chat is a link

The laptop session, 29 December: `**[The Remnant Room](https://...)**` showed its brackets and its address. The kit's
`runtime/cruse-render.js` draws bold and italic words as they are, and nothing in runtime/ is changed here, so `js/ux.js`
(both sites) draws those links after it, with the kit's own rules: http, https and mailto only, never HTML.

### D34. A real AI knows that it can make something from the leftovers

The laptop session, 29 December, two runs with a real AI: it offered a zip purse from the leftovers, then said "the studio
only makes clothing pieces". The page could make it all along (`makeFromOffcuts`), but only the state said how, and the
state is not read again at the next message.

- The front agent's leftovers line and `change_outfit`'s description now say that attach makes one. Shorter wording
  elsewhere pays for it: 15,692 characters in the first call, margin 308.
- Tested without a model: every id the state offers, and the shop's name for it, makes the piece. The laptop session
  then saw a real AI do it on the live site: it made a velvet hair bow and put it on the mannequin.

### D33. Joining as a seamstress is an application

Founder, 29 December: joining should "feel like an application": pictures of their work, then "waiting for a quality
check" before the profile appears, clearly labelled as a demo. On 30 December they gave the words: "would you like to join
as a seamstress? Send us your portfolio, past works, and references if you have, and join our network".

- "Join as a seamstress" (now beside the list's heading, not at the foot) asks for one to six pictures and ends on
  "Waiting for a quality check" (`#sm-sent`), in the same card, steps and Demo label as D32. The three checks are our wording.
- Until the yes `applied()` has the person and `joined()` does not, so neither the page's list nor the agents' tools find
  them. A profile saved before this has no `review` and stays. The pictures never leave the browser.
- References (optional) go with the application, show only as "with references", and are dropped at the yes: they name
  other people, so they are never on a profile.
- Nobody reviews: the visitor presses "Approve it (demo)" and the profile opens, with the pictures they sent.

### D32. A listed piece waits for review

Founder, 29 December: uploaded designs "should go through a quality check before they appear in the Marketplace, so it
doesn't fill up with bad ones"; a simple "waiting for review" step, clearly labelled as a demo.

- "List a piece" ends on "Waiting for review" (`#mk-sent`): the piece on a card, Sent / Quality check / In the
  Marketplace, and what is checked. The three checks are our wording, for the founder to change.
- Until the yes the piece is saved with `review: "waiting"`: `inReview()` has it, `catalogue()` does not, so neither the
  Marketplace nor the chat finds it. It stands above the grid for its designer, who can take it back. A listing saved
  before this has no `review` and stays where it was.
- It is a demo and says so on the heading, in a sentence and on the button: nobody reviews, the visitor presses
  "Approve it (demo)". Nothing is approved by itself after a while, which would look like a review.

### D33. Whole outfits for an occasion are put together by hand

From D32, for "something for a party", "a gothic look" and "Surprise me", which guessed the same way: a party got
black shorts with garnet velvet legs, an art deco look got grey nylon.

- **`js/occasions.js`** holds 55 looks and the occasions and styles that wear them. All 55 were drawn on the
  mannequin and judged by eye. `occasions.test.mjs` checks that each can be worn and is in the shop's fabrics.
- **A theme that is not there** starts from the design whose tags fit it best and is finished by `js/goes-with.js`.
- **What the visitor rules out still holds** for "another one": trousers, sleeves, a length, a colour.
- **"Something for my birthday", "for the beach", "for a festival"** and the like now dress the mannequin too. Before,
  they listed three loose pieces.
- A guest at a wedding is never dressed in white or ivory.

### D32. What goes with it is paired by hand

Founder, 31 December: without a key, "Find me the best matching pieces" "gives something that doesn't go with it at
all" (a white origami top and padded black wool sleeves on the black silk skirt with gold art deco embroidery), and
"i want something better to come up without the key too".

- **The cause.** The script guessed from tags (straight cut, graphic, same designer), and every piece came in its
  maker's own fabric. Drawn for every design, most guesses did not look like an outfit.
- **Now `js/goes-with.js` holds the pairs**: two or more looks for each marketplace design, and for a piece designed
  in the chat, by its fabric and its decoration. `goes-with.test.mjs` fails when a new design or fabric has no pair.
- **The rules behind the pairs.** An evening skirt (velvet, silk, embroidery) gets a top and sleeves in its own fabric,
  so it reads as one gown. Sleeves are in the fabric of the top. A loud piece gets quiet partners. No plain white top
  only because it is plain, no zips and padding with evening fabrics, no top the visitor's figure doesn't suit first.
- **For the skirt in the form:** the Vow bodice and the Sonnet sleeves in black silk; then the Noir square neck.
- **"Another one", "something else" or "I don't like it"** after a match shows the next look. Pieces the chat added
  itself can be changed by the next match; pieces the visitor chose stay.
- About 150 of the outfits were drawn on the mannequin and judged by eye.
- The outfit needs about 4.6 m of black silk, so the form, the checklist and the film's steps say 5 m. The film on
  YouTube still shows the earlier top and sleeves.

### D31. The yes before a booking, and before a cut goes in the bag

Founder, 29 December: the "Book this seamstress?" panel is "a bit too plain ... the info is blending into the panel".

- The panel opens with the seamstress's own room and woven label (`personHead()` in `site.js`, the same colours and
  lettering as their profile; `lookOf`, `dress` and `label` now live in `js/seamstress-profiles.js`). The details are a
  white card on the chat's darker paper, with the time and the price in bold. A phone on its side leaves the photo out.
- The Remnant Room's own window, "Add this fabric to your bag?", had the same fault and the shop's old look. It has the
  shop's present look now, the same card, and the photograph of the fabric (`bridge/basket-window.js`).

### D30. The film shows one sleek outfit, built message by message

Founder, 29 December: the outfit in the form pictures looked folky and too large; it should look sleek or elegant,
and complicated rather than boring. And the film should show the agents building the design: details, fabric,
embroidery, played faster.

- **The outfit:** US 4, a floor-length column skirt with a slit in black silk with gold art deco embroidery, the
  Paper crane top and the Carapace sleeves (both Bias Index). The film, the form and the checklist use it.
  Since D32 the chat matches it with a bodice and sleeves in the same silk.
- **The film** has twelve steps, 1:58 as planned. "Change it" is new: three messages, played three times faster with
  a mark on the picture (`fast()` in `scripts/demo/record.mjs`). The marketplace step now ends on **List a piece**.
  The agents' workshop on Home gets ten seconds.
- **Matching without a key** (replaced in D32; `complete()` in `fallback/script-model.mjs`): for a piece designed here, a straight cut
  or graphic work asks for sculpted pieces, sleeves may pick up its colour, and the top is by the same designer.
- **Fixed on the way, without a key:** "I'm a UK 8. Design me a skirt" searched the marketplace instead of designing;
  a change after such a message did too; "with a slit in black silk with gold embroidery" lost the slit and the
  silk; "now in black silk" on a piece designed here left its inside in the old colour (`js/understand.js`,
  `js/decor-words.js`).
- **Found on the live site, fixed the same day:** "Find me the best matching pieces" sometimes ended in "HTTP 503".
  The new matching read the whole catalogue for every turn (about 300 ms of computing a step), and the free hosting
  stops a request that computes for long. A design's words are now read once (`itemTerms` in `js/collective.js`) and
  the same search serves every turn: 10 to 45 ms, lighter than before D30. `no-key-talks.test.mjs` measures it.

### D29. The chat stands out from its box

Founder, 28 December: "the chat and the information in the chat blends in too much to the chat box". The talk lies
on a darker paper, answers are white cards, the visitor's own words are wine, and the pop-up has a wine top edge.
The Remnant Room's chat has the same look. `chat-history.test.mjs` holds the contrast.

### D27. The film follows the founder's words

Founder, 28 December: the recording should match what they want to say, show everything important in two
minutes, and answer what this competition looks for, not only tell a fashion story.

- **The words are private.** They are in a text file on the founder's computer; `scripts/demo/words.mjs`
  reads it (`--words <file>`), prints each line with its step, and says when a line is too long for its
  step. `steps.mjs` says only what each step does and what it shows.
- **Eleven steps since the seamstress scene (28 Dec, 1:58 in all; twelve since D30).** The journey: Home, the agents, one wish (size, shape, velvet, embroidery), the best matches
  with the agents' panel open, the sewing pattern, the second website, the bag, the leftovers, the
  marketplace, the finished outfit. Short captions in the site's top bar name the agentic part of a step.
- Long waits are now shortened, and marked on the picture, in takes without an AI key as well.
- **Found while filming, fixed:** without a key, "a skirt in emerald velvet with gold embroidery" lost its
  velvet and came out in camel wool, and "covered in silver stars" lost its stars (`js/decor-words.js`).
- **Three more, fixed:** less movement asked for during a visit did not stop the figure swaying (`js/view.js`);
  the divider's arrow keys did nothing on a device set to less movement (`css/fitting.css`); marketplace
  pictures were redrawn while somebody scrolled with the scroll bar or keyboard, and also after they had been
  scrolled past; now only those in the window are (`js/market.js`).
- **What SZUGAR is** (founder, 28 Dec): a brand collective. Now: designers add their designs to the marketplace.
  Later: designer and seamstress profiles, and the agent sends the pattern and the fabric to a registered
  seamstress. Never say that each designer or seamstress has a website of their own; the fabric shop has.
- **"Designers", not "makers"** (founder, 28 Dec: "makers sound weird, I'd say designers or partner designers,
  partner brands"). Everywhere a visitor reads it: the pages, the marketplace filter (Partner designers,
  Independent designers, In-house), the chat. The robots' page is **Meet the agents.** Field and class names in
  the code keep `maker`, and both words are still understood in the chat.
- The founder asked for the waste side to be said as well: made to order, and the leftovers become something in
  the same fabric. It is the leftovers step.

### D26. A phone, upright and sideways

The founder, 28 Dec: the robots' workshop was cut off on a phone, and both ways of holding a phone must work and look
good. Decided:

- **The whole workshop, always.** `workshop.js roomFit(width, dpr, height)` picks the scale at which all three robots
  are in view, on whole screen pixels where it can; the picture reaches both edges of its place.
- **Sideways (560 px or wider, at most 500 px tall)** a phone gets the side-by-side layout, never the stacked one:
  mannequin left, chat right (`split.js BESIDE`, `fitting.css`), the photograph beside its words, the workshop beside
  "Meet the makers", a marketplace piece's picture beside its details. The sizes are in `css/phone.css`, loaded last.
- **Upright**, the mannequin always keeps its place. Two rules written for the pop-up chat had also caught the studio's
  chat on screens under 750 px tall (an iPhone with its browser bars is about 390 by 664), so the chat covered the
  mannequin and the drag handle did nothing. Sewing patterns, History and Change colour now open under the figure too.
- **The Remnant Room** has three fabrics to a row and its Ask panel at the side when held sideways.
- `tests/phone.test.mjs` holds this at eight phone sizes. It is an emulated Chromium: nobody has held it on a real
  iPhone or Android phone for this round yet.

### D25. Undo to the start, a different hem for every dress, and embroidery somebody can really make

The founder, 28 Dec: Undo went back one change only; every dress from "Surprise me" ended in the same bottom; and if the
embroidery is only a picture, there should be ready embroidered fabrics and a way to have it stitched or printed.

- **Undo and Redo** step through every change until there is none left, in either direction: buttons on the stage, Ctrl/Cmd+Z
  and Shift, and the chat ("undo the last three changes", "redo"). Both lists survive a reload. A new change clears Redo.
- **The same bottom.** Two causes. The guide the design AI reads named godets at the knee first, so it chose them for
  nearly every dress; it now deals a different starting shape each time and says to vary. And the mermaid skirt was drawn as
  a shelf at the knee; its fullness now falls in folds, and a trumpet flares smoothly.
- **Artwork on the pattern** (`artwork.js`, `artwork-panel.js`; Sewing patterns, "Embroidery and prints"). The motifs are drawn
  afresh on each flat piece at real size: stitching stops 0.7 cm before every seam and dart, a print runs to the cutting
  line. Two files: one page a piece with thread colours, crosses and a 5 cm check square for an embroiderer; one long page
  with every piece in place for a fabric printer. The motifs are set out piece by piece, so they sit a little differently
  from the mannequin.
- **`print` is a fourth surface work**: flat colour, no shine. The no-key chat reads it, and tells it from printing the paper pattern.
- **Fabrics that come ready**: embroidered wool crepe, embroidered silk and printed viscose at The Remnant Room. The pattern
  belongs to the fabric (`catalog.js` `pattern`), shows on the mannequin and has nothing to stitch. A colour or a mood never
  picks one by itself; somebody has to choose it. Card pictures: `scripts/bake-patterned.mjs`.
- **Prices are estimates** (`RATES` in `artwork.js`): 150 stitches per cm² of worked motif, £1 per thousand, £30 set-up a piece,
  £22 a metre printed, from published UK price lists. All-over stitching on a dress comes to hundreds of pounds; a print to about £60.
- Not proven: nobody has stitched or printed one, no studio has opened the files, and a real AI has not yet been seen to vary the shapes.

### D24. The design AI decorates, and one colour for all pieces

27 December, from the founder's own test with a real AI: "it seems like a pretty basic design AI here". It was asked for
gold embroidery on an emerald velvet dress and had no tool for it (it answered with camel fabric, then said no).

- `decoration.js` is the grammar: a list of up to four works per piece (embroidery, sequins, beads, piping, braid,
  pearls, lace, fringe, ruffle, buttons, bow), each with a motif, a place, a thread (metals shine as metal), a size, or
  the agent's own drawing as short vector shapes. `needlework.js` draws it on the shared figure as stitches, so every
  view and picture has it. The work of one piece never runs across a join, and never along the mirror line.
  On a skirt it is placed by the length of the fabric round the body, not by the angle seen from above, so it is not
  pulled thin over the sides of deep folds; the two halves meet in mirrored repeat, so a flower on the middle line is whole.
- The agents reach it through the tools they had: `make_design` (each piece's `faces.decor`) and `restyle` (`decor`).
  The grammar travels in `start_design`'s guide and the topic `decoration`, not in the front agent's instructions, which
  are at their tested cap. A design may also name a Remnant Room fabric for a face (velvet, denim, silk).
- Without a key `decor-words.js` reads the same wishes: the thread's colour is no longer taken for the dress's, the rest
  of the sentence is still done, and a search ("tops with embroidery") stays a search.
- A change of colour, a shorter skirt, Undo, a saved look and a reload keep the work. Marketplace designs keep their maker's.
- Nobody has stitched one. (Then it was on the figure only; since D25 the artwork, an estimate and the files are in Sewing patterns.)
- Colour panel: "All pieces" is the first choice and the start for a new design; one change, one Undo.
- The browser's own list of earlier messages no longer opens over the message box (`autocomplete="off"`).
- Not proven: a real AI using the new tools (the tests drive them with a scripted one).

### D23. Film with the founder's own AI key

- The demo player opened a clean browser for every take, so it never saw a saved key. `--set-up` opens a separate demo
  browser (kept outside the project) where the founder types the key; `--with-my-ai` plays and films with it. The player
  never reads the key, clears earlier chats and bags before each take, and keeps the saved setup.
- A real model is slower and words things its own way: waits are marked on the picture and only those parts are played
  faster (`scripts/demo/shorten.mjs`); the answers are printed to be read, not matched.
- Found while testing it: with a key in use, Chrome offered to save it as a password after every message, over the page.
  The starter kit's password box is now empty while the key is in use, on both sites (`js/ux.js` `holdKey`).
- Tried with a made-up key and a slow stand-in for the provider, not with a real AI.

### D22. Fabric, never cloth
The founder's note, 26 Dec: in British English a cloth is what wipes up the milk. Every sentence on both sites, the agents'
instructions and actions (`set_cloth` is now `restyle`, because the starter kit prints action names on the page), the demo and the
form text say fabric. A visitor may still say cloth: the no-key tests run each such talk with both words.
`copy-sweep.test.mjs` reads every quoted sentence, so the word can't come back. Names inside the code (`cloth.js`, `clothOf`)
and comments keep it.

### D21. What is not for sale looks locked, as in a game

Founder's note of 25 December, sixth round, on the grey mesh of D17: "a little bit see-through and sort of gray
mixed with the color that is the original color of the other item... like something in a video game" that is not
open yet.

- `apart.js GHOST`: the top, shorts or skirt a design zips onto is drawn as real cloth in the design's own colour,
  then 54% of it is turned to a warm taupe grey and 13% of the figure shows through (a cooler grey made
  ivory and white look plain grey). Its dashed line is a darker tone of the same colour.
- Founder, 26 December: "less like a continuous fabric color... that gridded thing looks like a pattern cutting paper".
  Pale squares lie over the dimmed colour, equally clear on ivory and on black (`lift`: a line is always about 52
  steps lighter than what it is on). The piece for sale never has them.
- On a phone the picture fills its card, and the maker's label and the dots hang over its lower edge, clear of the
  hems.
- The pictures drawn live (another cloth, "Shown on" my own size) use the same code. 24 designs have such a piece:
  retaken on the studio's figure and on UK 4 to 26 (312 pictures). The other 45 come whole and are unchanged.

### D20. Clothes and this site only

Founder's note of 25 December, fifth round: "guide rules what the AI can do and can't do"; "it can't just ask
to create a cake looking statue in Blender, it needs to be clothes".

- **With a visitor's own AI**: one line of the front agent's instructions, "Clothes and this site only: decline
  the rest", paid for by shorter lines (still under the 4,950 cap, first call 305 under the 16,000 limit). What
  it can touch was already bounded by its tools: the site's own actions, the cutting room and The Remnant Room
  behind the visitor's yes. There is no tool for anything else, and nothing a visitor types changes the site for
  others. The line is an instruction, so a visitor who tries hard with their own key can still talk an AI off
  the subject; that costs them, not the site. Not tried with a real key.
- **No key**: `offTopic` in `js/understand.js` (homework, code, weather, sums, statues, cakes...) gets one
  friendly line and changes nothing; it never fires when a garment, a cloth or a style is named ("a dress that
  looks like a cake" is made). "What can't you do?" lists the limits.
- **On the page**: "What it can do and what it sends" is now three short parts: It can, It can't, What it sends.
- Long no-key answers read in short paragraphs. "Show me designs from the marketplace" opens the page and shows
  the first three, so "next" goes on from there (the full run found that it had stopped doing so).
- Checked while here: the starter kit copies saved setups to a cookie on localhost only. On the live address
  there is no cookie, and the key goes to its provider alone; `workshop.test.mjs` now tests at that address.

### D19. A calmer chat, and another model in the middle of a talk

Founder's notes of 25 December, fourth round: "too many things at the same time"; "I want to be able to
switch between models if I want to".

- **One message box.** The AI row, New chat's row and the row with the picture and voice buttons are gone:
  the box holds the words and, under them, two icon buttons, the AI's name and Send. The frame round the
  conversation and the assistant's bubbles are gone too. Suggestions stand two by two under the greeting
  until the first message; New chat appears when there is a chat to clear. "What it can do and what it
  sends" opens over the chat instead of pushing it. Thin scrollbars. All of it in `css/chat.css`; the old
  rules in `ask.css`, `fitting.css` and `paper-doll.css` were taken out.
- **Another model, same talk** (`js/ai-switch.js`). The AI's name in the box opens a menu: the provider's
  usual models, the rest in "More models" (the provider's own list, asked with the visitor's key from the
  visitor's browser), effort, and the other saved setups. The engine reads its model at the start of every
  turn, so the next message goes to the new one; nothing reloads, and the whole talk goes along. The
  choice is kept with the saved setup. An effort the new model does not take is let go. Another *setup*
  has another key and address, so the page loads again with it; the chat and the outfit come back.
- Tested in a browser against a stand-in for Claude's API (the requests it received, model by model), not
  with a real key.

### D18. "Create your own, or the marketplace?"; the Home film changes cleanly

Founder's notes of 25 December, third round, from trying the live site without a key.

- "I'm looking for..." may mean one to design or one to buy, so the chat asks, with two buttons.
  Marketplace: that page opens with the same chat over it and the matches first. Create: the studio
  opens first, then the design is made in view. "I want to see what's available in the marketplace"
  goes there at once. A message with a size in it is still built at once, as the founder wished.
  No key: `seeking`, `whichIn` and `marketAsk` in `js/understand.js`, `which` and `market` in
  `fallback/script-model.mjs`. With a visitor's own AI: one line of the front agent's instructions
  (still within their cap); not tried with a real key.
- Several colours with no garment beside them ("red and black") now give the top one and the skirt
  the next; before, everything took the first.
- The film: both pictures were half see-through during the fade, so the dark skirt looked grey over
  the trousers. Any cross-fade does that, so the change is now instant, and waits until the next
  picture and its mask are decoded. Measured on every frame of a full run: 36 of 1,274 part
  see-through before, none of 1,465 after.
- AI setup: OpenRouter's real list has bulk-job copies (":batch") and "~maker" groups; the copies are
  left out and those groups stand with their maker.

### D17. The chat does everything; one size for every picture; what is not for sale is a mesh

Founder's notes of 25 December, second round.

- **By hand is gone.** Create has two tabs, Chat and History. The piece rows, the brief box and the photo box
  went with it (`pieces-panel.js`, `design-dock.js` and their tests). `#by-hand`, `#compatible` and `?brief` open the chat.
- **History** (`history.js`). One entry per chat in localStorage (the newest 30): what was said, the page's own
  snapshot of the design and size, a small picture. No picture of the visitor's, no key and no scan is kept in it. The runtime
  keeps a chat only in memory, so its turns are read after each answer and put back when a chat is opened.
- **Pictures and voice** (`chat-tools.js`). Up to three pictures: added, dropped or pasted. They go straight from the
  browser to the visitor's own AI when it designs. The message carries only a note, so the no-key script never
  gets one, and says it cannot see them. Voice is the browser's own speech recognition and fills the message box.
- **What is not for sale** (`apart.js ghost`). Greyed (D16) looked wrong, and the same colour softened looked like another
  colour of the garment. It is now a see-through grey mesh inside a dashed line, as on a sewing pattern: no cloth, no colour.
- **One size** (`shown-size.js`). Some pictures were redrawn on the visitor's figure and some were still photographs, so sizes were
  mixed. Every design is now photographed on UK 4 to 26, and one list, "Shown on", changes them all at once.
  A photograph of sleeves lowers the arms to 20°; from UK 18 that left no room between arm and hip, and full sleeves were
  pushed out of shape. The arms now stand further out the wider the hip (`apart.js armsOut`; a test holds the length).
  Choosing a size also used to leave the site's sample outfit on the mannequin, and 20 designs were coloured to match it.
- **AI setup.** Provider, model and effort are lists; the models come from the provider itself once there is a key
  (`ai-models.js`). Each provider gets effort in its own form (Anthropic through its own Messages address).
- **No-key chat.** A size and a wish in one message now gets both: the figure takes the size and a design is made.
- **Puffy sleeves** hold less air and fold as they fall (`decor/sleeves.js`).

### D16. What is for sale is in full colour; leftovers are shown where they really lie; any size system

Founder's notes of 25 December.

- **Marketplace pictures.** The design for sale is drawn in full colour. What only helps to show it worn (the
  plain crop top under sleeves, the shorts above legs) was the same garment greyed and see-through (changed in D17).
- **Leftovers.** `layoutLeftovers` says where each offcut lies; `makes.js placePieces` puts a make's pieces in
  it; `offcut-makes.js` keeps one to three makes that fit at the same time, the largest first, then what can be
  worn. `lay-picture.js` draws the cloth opened out flat, with holes where the garment was cut and the makes
  marked in the gaps. Shown in the chat, and on each marketplace design for its own cut and the
  visitor's size (`ordered-leftovers.js`). A test checks that each make is on the cloth, clear of every garment
  piece and of the others. The offcut at the end of a lay used to be rounded up by as much as 1 cm: now down.
  Six designs leave nothing big enough, and show nothing. The makes' cutting lists are calculated; none has been sewn.
- **Sizes.** `body-types.js SIZE_SYSTEMS`: UK, US, EU, French, Spanish, Italian, German, Scandinavian,
  Australian, Japanese, Russian and S to XL, in the chat and under Size. A bare number is read as UK, and the
  answer says so. Size charts differ between brands: the conversion is the usual table, not a standard.
- **Slim trousers.** The dip at the front came from drawing the two legs as one sheet: points either side of the
  centre were joined (`decor.js sewn`). It was on every size and did not come from the UK 22 fix. A test holds five
  sizes and three leg shapes to one line from the hip.
- **The figure's shadow** has its head, and falls behind the figure so head and arms show (`preview3d.js floorTurn`).
  Only on the live stage: a picture's camera is level, and keeps the key's own shadow. The home stills, the paper
  dolls and the trouser and bermuda looks were retaken after the trouser fix.
- **No-key chat.** "Best matching" stays with cloth of the same kind (velvet with crepe and silk, denim with
  drill); a short name beside a full one is a name ("the Rose sleeves with the Vow bodice").
- **The demo** is one story now: my size, my skirt, what goes with it, its cloth, its leftovers
  (`scripts/demo/steps.mjs`), and the demo-ready skill first agrees what to say.

### D15. Every piece is a garment of its own, and is shown as one
(24 and 25 December, the founder's review of the live site)
- The test for every design: someone buys the shorts now and the legs two months later. Each has to look finished
  alone, and nothing may line up across the zip or sit on it. So every skirt and shorts base in the capsule and the
  marketplace now cuts the 4 cm lap hem in its pattern (`hemLip`, `extendEdgeDown`), the length or legs start their
  own print, pockets, patches and straps stay clear of the join, and the edging that marked the join is gone.
- A top is sleeveless. The cap and flutter sleeves that were drawn on eleven tops are gone: a sleeve is a piece you zip on.
- Every design has two photographs: on the mannequin, zipped on beside what comes off (`js/apart.js`, `renderPieces` in
  `js/preview3d.js`), and each piece on a hanger of its own (`js/hanger.js`, `renderHung`). A top, a mini or a pair of
  shorts opens on its hanger, anything that zips on opens on the mannequin; an arrow turns the picture, and one switch
  sets it for the whole page. Another colour, or the visitor's own figure, is drawn the same way.
- The pieces of a two-piece design are numbered 1 and 2 in its pictures and sold as 1, 2 or both. One piece costs 70% of
  the pair's pattern (£20 at least), so the pair is the better buy (`alone`, `basePart`, `zipPart` in `collective-data.js`).
- The mannequin is a linen dressmaker's form again: weave, princess seams, a waist tape, and bare flat feet
  (`DISPLAY_HEEL_CM` 0; the clay look and the 7 cm heel are gone). On fuller figures the hip runs into the thigh in
  one line from behind.
- The marketplace opens on "Your style brief". The picture wall and its counts are gone, and one line says which button
  searches the page and which opens the AI. The home line is "A few pieces. Endless outfits."
- One family of warm creams behind every garment on every page; the grey-beige stage is gone.
- Sirocco's one-sided point became a curved hem, a little lower at the back, the same on both sides.
- Not proven: the lap hem is drafted and drawn, not sewn. The maker's toile does that.


### D14. An independent check before going live, on every size, and what it changed

Five independent checkers went through the sites as visitors (the figure, described sizes, the no-key chat, the
house rules, the pages). What changed, at the level of the engine wherever there was one cause:

- **The figure on other sizes.** The back, the chest above the bust and a full bust follow the size as they do on
  the sample figure; the armhole and the cap sleeve follow a fuller arm, and long sleeves cover the shoulder from
  UK 6 petite to UK 26. The seat and the front run into the legs in one line (`mannequin.js` `fairRing`: the middle
  tucks in and the two sides carry the line on), and the turn from hip to thigh is shaded over a few cm
  (`blendHipNormals`). `sized-figure.test.mjs` measures all of it.
- **Trousers on fuller figures** fall from the hip in one line (`tailor-hang.js` `partH`): where the legs part, the
  drafted girth is taken in over up to 24 cm, the more there is to take in.
- **Shade is shade.** The drawn shade in a skirt's folds was tinted for the maker's own cloth, and showed as plum
  patches on any other. It is plain shade now, on every cloth.
- **One price per design.** The made-to-order total counts the black inside layer, so the card, the piece's page and
  the figure agree (`prices.js`, `cloth-needs.js`, rebuilt by `scripts/build-cloth-needs.mjs`); the zip-on part of a
  two-part design has its own total.
- **The marketplace follows a body described anywhere** (the chat, Fit to me, its own line).
- **The no-key chat** gives an occasion a whole outfit, keeps the legs that are on, reads sizes, heights and "not"
  with care, answers cost and sewing time, and never lets a pasted key leave the page.

### D13. Every picture of a figure is the human figure

- The site draws a figure in two ways only: live on the stage, and in stored pictures. All stored ones were retaken
  after the last change to the body: the film and its paper dolls, How it works, the grid of 47, the flat pieces, the
  six looks and the 69 marketplace designs. Saved looks hold no picture; they are drawn again on the current figure.
- The retake found one fault, fixed at the root: the edge turned in at a top's hem shaded the outside in pale patches
  (`luxeFinish` now averages only what faces the same way).
- On the live stage a white top with a black side 2 had a dotted black line round it and dashes along its neckline: at
  the very outline a sliver of the cloth's far side was drawn as the reverse (`szFront` in `preview3d.js`), and the
  turned edge's inside lay 0.02 cm under a curved cloth and came through it (`edgeStrip`, now 0.05 cm).
- On the larger sizes, looked at one by one: a skirt's waistband showed through the top over it (`tucked` in `decor.js`
  now covers the top's whole cloth, not only its points); the edges of pressed pleats were a saw on every size (`faced`
  turned one half of a small square over, and the folds of `pleats` moved with the figure); the crane top's hem had a
  notch at its middle and its knot was torn (`raised` never draws the hem up; what hangs below a top's hem falls from the
  hip). `tests/figure-fit.test.mjs` holds all of them.
- Seen from the side: a full bust was a cone with a ledge above it (`addBust` in `mannequin.js` now rounds it as it
  grows, and the chest rises to it; the sample figure is the same point for point); the bowed trousers (Blue hour, Yard,
  Gantry, Ray) were up to three times as deep as wide, because the legs took the shorts' widening (`decor/trousers.js`);
  the Opera's lapped edge ran torn through a fold (its folds are turned so that it lies in a valley).
- One figure in every state: with a single piece on, the live stage used to cover the bare half in cream linen with
  seams, so the figure had two colours and looked like another mannequin. The cover is gone.

### D12. Two prices on everything: the pattern licence, and the garment made to order

- The founder's numbers: a licence from about £20, a made top at about £150. Licences now run from £20 to £40.
- `studio/js/prices.js` works the total out: the licence, the cloth for both sides, and the hours at £15. The metres
  are measured, not guessed: `scripts/build-cloth-needs.mjs` lays every design out on its maker's own cloth and writes
  `cloth-needs.js`. Another cloth changes the metres (by its width) and the price.
- The same total is on the cards, the design's page, the request summary, the outfit's cloth list, the marketplace
  rows and `fabric.madeToOrder` that the agents read, and the no-key answers. "Under £30" is a limit on the licence;
  a limit no licence reaches ("a top under £140") is on the garment made. `tests/prices.test.mjs`.

### D11. Home is four pages; the makers' wall opens the marketplace  (the wall: superseded by D15)

- Home: the film, the story, the makers, the agents. "How it works" keeps its own page in the menu; its strip on Home
  is gone. The wall of photographs and "Start with the basics" are the top of the Marketplace, whose heading they are.

### D10. One human figure everywhere, and it takes the visitor's size and shape

- The chest of the old figure was too low and too pointed. The shared figure now has a natural chest, a calm back and
  a ribcage (`mannequin.js`), so every stage, card and picture has it.
- A visitor says it in their own words ("UK 14, apple, small bust, big bottom"): `body-types.js` turns that into an
  estimate of bust, waist, hips and height, says that it is an estimate, and never invents a measurement the visitor
  gave. The front agent does it with `set_measurements {body}`; the no-key chat and the marketplace page do the same.
- The finishes of the marketplace designs were written in centimetres on the sample figure. `grade.js` carries them to
  any figure: rings by the garment's own place, a skirt from the hip, trousers falling straight from the hip.
  `tests/figure-fit.test.mjs` checks ten designs on six figures; all 69 were swept on eight.
- A fuller arm hangs from the same shoulder and grows down and out. A top's own cap sleeves follow the arm, not the
  trunk, so the arm never comes through them, and the armhole keeps its shape from UK 6 to UK 26 (four tests).

### D9. Every stored picture comes from the current engine; the shoot is also an inspection

- The marketplace sheets, the film on Home, the paper doll (40 cut-outs), How it works, the 47-look grid, the flat
  lays and the collection pages were all retaken on 24 December, on the smooth figure with today's garments.
- The paper doll has a source again: `scripts/render-hero-stills.cjs --only hero,paper`. Its cut-outs mask the film, so
  the two are always shot together, from one camera. The cut-out is taken from two grounds, a dark and a light one:
  what differs between them is see-through, so there is no colour fringe to clean. `preview3d.js` has one new still
  option for it, `noFloor`.
- The old leg-swap mask had no legs in it, so the film hid the legs it was meant to show.
- Found while looking at the retaken frames: a dark fleck on the plain top's neckline, on this branch only.
  Smoothing the neck edge had carried one point 0.003 cm past the cloth's own grid, the slivers there turned over, and
  `faceNormalsFix` believed them. It now asks the cloth round the point when its own faces disagree with it.
  `tests/edge-points.test.mjs` checks every finished edge of the twelve pieces and all 69 designs.

### D8. A plain skirt hangs as cut cloth, whoever made it; the six new designs are finished by hand

- Fault found by photographing in camel instead of black: a skirt from the marketplace, and the visitor's own
  mini as soon as one marketplace piece was worn with it, was drawn as the body pushed outward. It dented in over
  the thighs, moved 3.6 cm when a sleeve was added, and a length came out over the lip at the centre front.
- Now `garment-mesh.js plainSkirt` sends every plainly cut skirt (no pleats, wrap, tiers, godets or shaped hem)
  through `tailor-hang.js`, as the capsule already was. Skirts with their own fullness keep their own path, and so
  does a skirt under a top long enough to cover the hip (that top is draped onto it).
- The mini alone was drawn 114.6 cm round the hem; its pattern is cut to 104 cm. It now hangs at the cut girth,
  with the extra width at the side seams and straight centre lines, as the pattern has it. **This changes the
  capsule's own mini a little** (neater, less flared) in every look without a length.
- The lip lies 0.4 cm outside the length all the way round (`tuckUnderLip`); the edge of a slit in a base is the
  cloth rolled in, not two dark strips.
- The Opera skirt showed flecks of its wrong side beside the slit: `closed()` read the slanting edge of the slit as
  the hem and pulled neighbouring strips to different lengths. It reads the hem just outside the slit now.
- A black wool piece from the marketplace was darker than the capsule's black crepe, the same cloth in the same
  catalogue. Both take the light the same way now (`decor-cloth.js`).
- The six new designs (Quill, Sonnet and Vault sleeves; Plinth mini; Pillar and Dusk panels) have workroom
  finishes in `decor/sleeves.js` and `decor/skirts.js`: covered buttons on a lapped cuff, gathers into the cuff,
  darts and a centre-back seam, a flat 3.4 cm waistband, a closed back vent, soft folds that start at the join.
- `tests/plain-skirts.test.mjs`: five of its six tests fail on the engine as it was.

### D7. A pair says whether its seams meet; a piece that fits is drawn closed

- `join-facts.js` measures where the side seams, creases and centre lines of both sides arrive at the join, by arc
  length, and says "seams meet" or by how much they miss. All 2,412 pairs of a base and a length or a leg (the
  capsule's and the catalogue's, bands A to F and made to measure on two bodies) meet. A sleeve has one seam, where
  its zip starts, so there is no second seam to compare: the 2,772 top-and-sleeve pairs carry the length check only,
  and the page says nothing about their seams.
- A slit on a plain-hemmed base that crosses the hem zip is now stated as a fault of the pair: a length cannot zip on
  all the way round. On a base cut with a lip the slit becomes a vent in the lip only (4 cm) and stops at the zip.
- 65 of the 69 designs told a visitor in their own band that the piece was "too small" and drew a slit at the
  shoulder: set-in crowns and close sleeves were held to 0.55 cm of air their patterns do not give. They are drawn
  closed, and the message is gone unless the piece really is too small.
- Lesson: the tests drew a 28 cm arm and the site draws 30 cm, so a torn elbow passed every test. `cloth.test.mjs`
  now tries every design through the page's own path at 30 and 26 cm.
- Research (code read, none copied): FreeSewing (MIT, 8a8de5a) and GarmentCode (MIT, 3b3c23c); Seamly2D is GPLv3,
  ideas only. Adopted: matching a join segment by segment along its arc length. Worth doing next, in this order: fit
  the sleeve cap to the armhole by solving for a stated ease; one allowance per edge; the base owns the join curve and
  hands it to the extension; join lengths limited to zip lengths a shop sells. See docs/BACKLOG.md.

### D1. The cloth model: a piece hangs as its maker designed it; another cloth moves the hang by the difference between the two cloths

- Before: the only signal shaping the hang was a design's `drape` word, and only on designed
  pieces. A capsule skirt or a visitor's recoloured design hung the same in rigid denim and in silk
  crepe de chine; the shop's weight, drape class and stretch were decoration.
- Now (`studio/js/cloth.js`): `clothOf(fabricId, designDrape, madeIn)` turns the Remnant Room's
  facts (gsm, drape class, stretch, finish) into a drape class for the builders and seven bounded
  hand factors (foldCount, foldDepth, flareHold, puffHold, creaseHold, sag, motion), each the ratio
  of the chosen cloth's hand to the maker's cloth within their classes. The class moves by the class
  difference (a crisp design in a cloth two classes softer hangs fluid; the capsule, designed in a
  medium crepe, follows the chosen cloth's class).
- Reached through: `garment-mesh.js` (the four ring builders: fold count and depth, flare and puff
  hold, hem sag, motion scale; the trouser crease only where the cloth holds one),
  `tailor-hang.js` (the luxe A-line table and the trousers: hold, flute count and depth, press),
  `decor-kit.js` (marketplace flare / puff / bell / legs closures through `Kit.hand`),
  `preview3d.js` (a face in any shop cloth other than the capsule crepes is drawn with that cloth's
  scanned material: velvet pile, denim twill, silk gloss; the capsule crepe keeps its calibrated
  finish), `app.js previewDrafts` (carries `madeIn`, the maker's cloth, on marketplace drafts).
- Invariants, verified: the capsule in its crepe and all 63 marketplace designs in their own cloth
  are unchanged (sections A and B of the comparison byte-identical, except the capsule skirts'
  rounded floor, D2, at most 2 mm where a flute grazed the legs; hem rows identical).
- The numbers are a hand model, not a simulation (bending stiffness rising with weight, falling with
  suppleness and stretch; fold count with the inverse square root of stiffness). No measured bending
  length is claimed anywhere; when the hand is surfaced to visitors and agents (Objective 5) it is
  named "modelled".
- Measured on the capsule midi (luxe, hem area-radius, cm): crepe 21.6, silk crepe de chine 19.9
  (1.7 closer, 11 soft flutes, swings 1.96x), viscose challis 20.1, cotton poplin 21.2, cotton velvet
  21.7, ponte 21.5, rigid denim 22.6 (stands the cone, barely moves 0.55x). Marketplace: the souffle
  sleeve in poplin reads crisp, meridian's crisp legs in silk read medium and lose their crease, the
  opera length in denim stands 1.3 cm wider.

### D2. The luxe A-line ring: the mean line opens before the flutes shrink the ring; the legs' floor is rounded, not clamped

- The first silk midi showed sharp creases and dark streaks low on the skirt. Two causes in
  `aLineTable` (tailor-hang.js): the flute troughs were clamped flat onto the legs' floor (hard
  `max`, a flat facet with an inward-facing normal), and the ring was scaled to the drafted girth
  after the flutes were added, so when a light cloth's extra flutes took up more length than the
  slack, the whole ring shrank (the silk midi lost 20 cm of hem).
- Now: the ring is a mean line between the held line (the cloth's hold) and the drafted cone, with
  flutes of at least the cloth's natural depth about it; it must measure the drafted girth. When the
  least flutes take up more than the slack at the held line, the mean line opens toward the cone;
  when less, they deepen to a cap. A crisp cloth (held = girth) keeps the cone, scaled as before.
  The floor rounds the cloth onto the leg with a smooth max (1.2 cm). Fluid cloth keeps half of the
  flare's slack (HOLD.fluid 0.5: the crepe's own flutes already take up 7 % of its cone).
- Flute count: 128 columns round the skirt, so at most 12 flutes (ten columns each); fewer flutes
  (a crisp cloth) are no deeper for it; more share the same crinkle (depth as 1 / count).

### D3. Normals after the re-lay: a cut sheet votes as one cloth

- `recomputeNormals` decides which side of a triangle is out by a vote per sheet (grid), falling
  back to each vertex's old normal. A cut skirt (shaped hem, slit) is no grid any more, so the whole
  sheet fell back; where a steep fold had left a sideways normal, a few vertices came out facing in
  after the re-lay: small bright plates 5 to 15 cm above the silk hem (visible with the plain
  material too). `sheetSides` now also votes over the mesh's cut sheets (`mesh.tris` with a skirt or
  leg field). Silk midi: 84 vertices off the face normal by more than 25 degrees (up to 180) before,
  0 after; the crepe unchanged.

### D6. The home page after the founder's notes of 24 December

- Firm notes, done: a Home link first in the menu on every page with the bar (`index.html`,
  `ai.html`, the collection template and its seven built pages); the bar runs the width of the
  window (`look.css .masthead-inner`: it used to stop at the sheet's width, so a wide, short window
  had a full-width page under an inset bar); the hero's words start 3em in from the kraft sheet's
  cut edge and keep their right edge (`paper-doll.css`); the story page is the photograph and the
  words, with no paper cut-out and a straight edge (`home-pages.css`); page-by-page scrolling reads
  a whole gesture and waits for the wheel to go quiet before it settles (`page-by-page.js heading`,
  `QUIET`, `GESTURE`), so a trackpad glide no longer starts, stops and turns back.
- Hesitant notes, NOT done, waiting for the founder's yes: the home page as four pages (film,
  story, makers, agents), with the "One wardrobe, many makers" wall moved to the Marketplace and the
  home "How it works" strip dropped (the hero and the How it works page already say it). The order
  asked for (film, then the makers, then what the agents do) is the order the pages are in,
  with the story page between the film and the makers.
- Prices: the founder finds the marketplace prices far too low for made-to-order craft. The number
  on a card is the pattern licence fee (£9 to £29), not the garment. A proposal is in
  docs/BACKLOG.md; nothing changed, as the founder called it unrelated to the hackathon.

### D5. After an adversarial review: claims come from the pattern, cloth words from the cloth, the chat keeps what it says it keeps

Four reviewers were set against milestones 2 and 3 and the paper doll, and every finding was then
attacked by a second reader. 27 findings stood (3 were refuted). All 27 are fixed.

- Joins. `JOIN_INTERFACE` had described a finish no drafter cuts. It now states the drafters' own
  numbers: 1.5 cm seam allowance (`COMMON_DEFAULTS`), the zip starting at a seam with the opposite
  point marked, a lip over the zip only where a pattern cuts one (`lapCm: 4` and an explaining
  `lap` sentence on the skirt length join, which a skirt base takes with `cut.hemLip`; `lapCm: 0`
  on the trouser-leg and sleeve joins), and the plain band below a join as a recommendation, not a
  check. A row's `lapCm` is the lip its own pattern cuts, or null. A gathered length says it is
  gathered into the join. A top whose sleeve head travels with the sleeve names the armhole zip as
  its fastening (`at: "armhole"`, 40 cm at band B) and the 37 cm edge as where the sleeve meets its
  head.
- The crown check had allowed 6 cm on any head. It now uses the ease the top was designed with,
  carried on the summary (`capMode`, `capCrownEaseCm`): 1.5 cm for a set-in head, none for a flat
  shoulder, whose crown is sewn into the upper armhole. A head 4 cm too long for its armhole is
  refused with the number said. The mini tops' sleeves are the top's own measured head, no longer
  called a 3D concept.
- Cloth. A marketplace design tried on in the capsule's colours is in the capsule crepe, not in its
  maker's cloth, and was drawn as if it were. `clothOf` now treats the crepe on a design made in
  another shop cloth as the catalogue wool crepe moved from the maker's cloth (`moved: true`); the
  geometry of six tried designs changes a little for that reason (souffle, tide, vesper, sarabande,
  orb, lagoon; sheet in the session scratchpad, `atelier/cloth/m4-crepe-sheet.jpg`). Hand words
  describe the cloth itself, not its ratio to the maker's cloth; a knit or pile cloth is never drawn
  crisper than its own class; a bodice's words promise no folds or swing; one construction word
  (`constructionWord`) and one set of weight bands serve the stage, the marketplace rows and the
  stylist; a maker's own cloth suits the maker's own cut; a lining is not offered as an outer cloth.
- No-key chat. A top that takes no sleeves is never named as the base to keep: the page's own
  reason is the plan ("The waistcoat has no sleeve zip. The crew top does."). Silhouette words stay
  in the search (palazzo, flares, culottes), a note quotes only what the visitor typed, and the keep
  clause reads adjectives ("my lovely fitted bodice"), "the top stays", "keep it" after "I love this
  mini", and "same shorts, evening version". The fit answer no longer promises a lap. A long request
  keeps its kind when it is cut at 500 characters.
- Paper doll and headline. The title, the router's title and the meta description carry "12 pieces.
  47 garments."; the stills manifest has the ink sleeves' true height and the generator knows the
  second face; a refusal clears when the film is replayed; a cut-out that cannot zip does not lift.

### D4. The join interface is data in the standard; a piece claims of its join only what its pattern has earned

- Before: the standard fixed the join line and its circumference per band, and every drafter cut its
  join edge to that number and said so in a note. What the two sides are finished to (the lap, the
  zip start, the notches, the tolerance, the allowance, where pleats may begin) lived in each drafter's
  prose, and the studio spoke of "compatible" pieces without saying what had been checked. A
  marketplace design whose pattern is a 3D concept read like a drafted one.
- Now: `JOIN_INTERFACE` in both copies of the Fit Standard (`standard/szugar-fit-standard.js`,
  `studio/js/standard.js`, byte-identical): zip halves of one length (the band's join
  circumference), a 0.5 cm tolerance measured on the stitching line, the tape between the two
  layers (the allowance, the marks and the lip were stated wrongly here at first: D5 has what the
  drafters really cut). Three
  claims (`JOIN_CLAIMS`): *measured* (the pattern is drafted here and its join edge, measured back
  on the stitching line by `js/join-facts.js`, is the standard within tolerance), *drafted* (drafted
  to the standard, not measured back, or measured off: then the words say by how much) and
  *simulated* (a 3D concept: shown joined in the preview only). No claim says a join has been sewn
  and worn; every pair statement ends "Not sewn and tested: the maker's toile does that."
- `js/join-facts.js` reads both drafters' conventions (tagged outline segments; named index ranges),
  counts a piece cut on the fold twice and divides by the join's count (two sleeves, two legs), takes
  closed darts and pleats off the edge, and draws a gathered top up to the zip only where the drafter
  says the gathered edge is the join (`summary.gatheredEdge`, new on skirt lengths; the balloon leg
  gathers its hem, not its join).
- Measured: all 11 capsule pieces with a join in bands A–F and made to measure on three bodies are
  exactly the standard (0.00 cm off); all 83 join sides of the 63 marketplace designs at band B are
  within tolerance (81 exact; the two gathered lengths exact after gathering). The atelier legs
  (meridian, tide, orb) meet the atlas shorts at 75 cm; a band-B base with a band-C leg is refused
  with the 6 cm gap said.
- Surfaced: `piecesInLook()` rows carry `construction[]` (claim, zip length, zip start, lip,
  measured edge, statement) and, on an extension, `pairing` (ok, with, claim, gap, statement); the
  state's `outfit.modules[].joins[].claim`; `pageFacts.joinInterface` and `pageFacts.joinClaims`
  for the agents; marketplace rows carry `construction` ("pattern measured · zips onto a band-B
  trouser leg join, 75 cm", drafted at the band of the base worn) and the market panel shows it.
  The `joins` rows of `piecesInLook()` keep their shape (assembly tests pin it).
- The atelier's fitting top is detachable (`garments/mini.js separateCrown`): its own sleeve head
  travels with each sleeve and zips at the armhole. The claims read that case: the head's join edge is
  measured before it leaves the top (`summary.capJoinMeasuredCm`), the carried head is skipped on the
  sleeve's side (`piece.carried`), and the pair checks a second edge, crown against armhole plus the
  designed ease (40 + 1.5 cm). The words call it what the drafter calls it, a fitting prototype for a
  toile.
- Not claimed: that any two pieces have been sewn and worn together, or that a 3D concept's join
  works. The 3D fit check (`garment-mesh.js`, 0.25 cm) stays separate: it checks the preview's
  rings, the claims check the pattern.

## Done

- Milestone 1, committed on design/atelier as "The cloth model: a Remnant Room cloth hangs as itself":
  `studio/js/cloth.js` (new), changes in `garment-mesh.js`, `tailor-hang.js`, `decor-kit.js`,
  `preview3d.js`, `app.js`; `studio/tests/cloth.test.mjs` (6 tests: reference and moved cloth,
  bounds, the catalogue's order, suitability words, the midi in three cloths with clean hems, a
  marketplace leg in and out of its maker's cloth).
- Milestone 2, committed on design/atelier as "The join interface: a piece claims of its join only what its pattern has earned":
  `JOIN_INTERFACE` and `JOIN_CLAIMS` in both standard copies, `studio/js/join-facts.js` (new),
  `app.js` (construction and pairing rows, claims in the state, the agents' facts), `collective.js`
  (`constructionOf`, rows), `market.js`, `copy.js`, `garments/skirt.js` (`gatheredEdge`),
  `design-spec.js` (rule 5 respects `keptKinds`: "keep my shorts, design the legs" adds no second
  shorts base), `studio/tests/join-standard.test.mjs` (7 tests).
- Milestone 3, committed on design/atelier as "The agents know what a transformation is, what a cloth
  does and what a join has earned": no-key intents for "turn these shorts into evening trousers
  without changing the shorts" and "keep my fitted bodice but give it Renaissance sleeves"
  (`understand.js`: the base stays, the marketplace is searched for the extension; `collective.js
  requestedZip` learns sleeves on a kept top, with the plan words); cloth facts on every piece in the
  look (`cloth: {name, weight, drape, hand, suits, modelled}` from `js/cloth.js`) and `hang` + `suits`
  on marketplace rows; the stylist's hang note speaks from the cloth model; the knowledge topic
  `transform` (27, era references in a modern way; `pickTopicIds` keyword first); the front agent's
  instructions are at their budget cap (agentified.test.mjs: 4,950 characters, a 300-character call
  margin and a ledger), so the transformation rule lives in the `transform` topic and in pageFacts,
  not in the hocon; the no-key fit answer says what is claimed and what
  is not; `design-spec` rule 5 test for a kept base; the hero headline back to "12 pieces. 47
  garments." (the founder's 23 Dec note).
- The paper doll puts on what you drop (the founder's note of 23 Dec, committed on design/atelier as
  "The paper doll puts on the cut-out you drop"): the sleeves cut-out shows the pair in the colour of
  the top that is on (a new Ink flat still, `media/hero/stills/flat/n-sleeves-ink-*.webp`, shot on
  the stage as the pearl one was); sleeves dropped on a waistcoat are refused with the reason instead
  of swapping the shirt; the status line says when the sleeves came off with a waistcoat. The full
  shelf (every piece its own sticker, every combination rendered) waits for the re-shoot session:
  docs/BACKLOG.md.
- The review round (D5), committed on design/atelier as "Claims come from the pattern, cloth words
  from the cloth, and the chat keeps what it says it keeps": `standard.js` (both copies),
  `join-facts.js`, `garments/bodice.js`, `garments/mini.js`, `cloth.js`, `stylist.js`, `app.js`,
  `collective.js`, `understand.js`, `fallback/script-model.mjs`, `fallback/answers.mjs`,
  `garment-mesh.js` (a bodice's motion follows its cloth); tests: join-standard 10, cloth 13,
  understand 23, collective 20, stylist 7.
- The home round (D6), committed as "Home: a Home link, a bar that spans the page, a calm story
  page and steadier scrolling"; tests: home-pages 10 (two new), views 6, home-capsule 10,
  design-ui 11, collection 12.
- Before/after sheets (session scratchpad, `atelier/sheet-*.png`): the capsule midi in six cloths at
  front, quarter and side; the wide legs in five; the bell sleeve in four and the souffle in three;
  curtain, opera and meridian in their own and other cloths.

- The Christmas round (24 and 25 December), from the founder's notes on the marketplace and the agents:
  - **Marketplace pictures.** Each design on the mannequin whole and coming apart, and on the hanger, with numbered parts
    and their own prices; a view preference (Mixed, Mannequin, Hanger). No counts in the copy. "Your style brief" opens the page.
  - **Every piece stands alone.** Tops carry no sleeves; no print or pocket runs across a join.
  - **The form.** Linen dressmaker's mannequin with a flat foot; no toes under a hem that reaches the floor
    (`preview3d.js` `standIn`, `hideFeet` in the photographs); no grey anywhere (the Clay finish left the toolbar).
  - **New designs without a key.** `designer.js` drafts tops, sleeves, skirts and trousers from words and changes them in
    words, through the page's own `make_design`; undo steps back through it. Full skirts and trousers designed there are drawn
    like the marketplace's (`decor/skirts.js fullSkirt`, `decor/trousers.js plainTrousers`, `app.js hangOf`): the base keeps its
    line and the length laps under its hem. Where the pattern has no pocket, pleat or fly, none is drawn.
  - **Matching.** "Find me the best matching pieces" keeps what is worn, plain pieces too, and avoids adding grey to it.
  - **Things from the leftovers.** Nine small makes in 3D (`accessories.js`): cut, sewn, done, in the visitor's own cloth, in the
    chat, under By hand and on the mannequin; an offcut shelf on The Remnant Room sells them. The scarf is hemmed flat (12 cm cut,
    10 cm finished). The pocket square is not worn: it needs a jacket pocket.
  - **The stage** frames the whole figure for every look, so no hem hangs behind the buttons.

## Open and deferred

- A designed top always ends at the waist, where it snaps to a base. "Longer" on a top points to the skirt or the trousers.
- The lap hem is drafted and drawn, not sewn: a toile is the next proof.
- The accessories' shapes are simulated once and stored; a print was checked on six of the nine finished pictures, not on the worn ones.

- `suitability()` and the hand words reach the agents (state rows, marketplace rows, pageFacts) and
  the stylist's hang note; the page itself (the pieces panel, the market card) does not show them yet.
- Work along a hem runs up beside a slit and round its top, on the mannequin and in the artwork alike (the drafter marks the
  open edge: `slit: true` on its guide). A bishop leg's gathered ankle opening is the exception: its artwork stays along the edge.
- Seen while filming (30 Dec), changed after it: an edit that adds a piece (a patch with a new number or kind, the sleeve alone
  under `pieces`) joins the look in its fabric (`design-spec.js addToLook`); the studio's own sleeves, lengths and legs take the
  fabric of the visitor's design they zip onto (`app.js clothToMatch`); the slide of a sleeve waits for long frames; the state
  names each fabric's offcuts (`fabric.leftovers.byFabric`), and the leftovers question no longer goes through the cutting room.
  Not timed with a real AI yet: the 90 seconds a message gets are the runtime's own.
  Without a key, “make the hair bow” makes the bow from the leftovers instead of sewing one on the top. The logo's outline is
  written as steps (same shape, 10 KB lighter packed), which brings a phone's first load of the home page back under 450 KB.
- Create in a low window (900 to 1023 px wide, at most 749 px tall: a zoomed-in browser on a small laptop) has the mannequin
  beside the chat, as on any computer; below 900 px the chat stays under it. An older rule had let the chat cover it.
- A designed top with a cap, sharp, standing or pleated shoulder still joins its sleeves 10 cm down the arm (D38).
- A straight length is drawn about 100 cm round where its pattern has 104 cm (it hangs from the hip's own line). The
  pattern is right; the drawing is 4% slim.
- A generated design may still ask for a slit across a plain base's hem zip. The pair says so; nothing steers the
  design away from it yet.
- The 3D preview on the page starts only when the stage scrolls into view (an IntersectionObserver
  with a 400 px margin); render scripts call `view.startPreview()` themselves.
- See docs/BACKLOG.md for the handover of the previous round (stylist, symmetry, renderer).
