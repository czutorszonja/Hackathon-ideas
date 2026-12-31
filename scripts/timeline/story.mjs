// The development timeline, in words. scripts/timeline/build.mjs turns this one file into the page
// (docs/timeline/index.html) and the short version GitHub shows (docs/timeline/README.md).
//
// Rules: only feedback about the website. A quote is the founder's own words from the build chats, never tidied
// up; "..." marks a cut. `before` is older than the website: its quote is from the founder's 2023 portfolio, and its
// pictures are pages of their university work. Times are UTC. `as` says what happened to what is in the picture.

export const REPO = "https://github.com/czutorszonja/szugar-agentic-website";
// Where the page is shared from (Cloudflare). GitHub Pages has it too, until the repository is private.
export const TIMELINE = "https://szugar-timeline.pages.dev/";
export const SITE = "https://szugar-studio.pages.dev/";

export const intro = {
  title: "The website started as a skirt pattern.",
  text: [
    "SZUGAR is a website where you design clothes by talking to agents, and every piece zips on and off.",
    "This is how it was made, step by step: what was wrong, what the founder asked for, what changed, and what was thrown away.",
  ],
  first: { src: "01-bias-and-block.jpg", when: "28 Nov, 19:13", text: "The first version. It was called Bias & Block.", alt: "A page called Bias and Block with a form for body measurements" },
  last: { src: "00-now.jpg", when: "31 Dec", text: "The version for the competition.", alt: "The SZUGAR studio: a long velvet gown with bell sleeves on a mannequin, gold embroidery on its neckline, waist and side slits, and the chat beside it" },
};

// Where the idea came from, years before the website. It has no number and no commit, so it never looks like part of the build.
export const before = {
  id: "idea", from: "2020", to: "2023", title: "Before the website: where the idea came from",
  quote: "It is like Lego for the Fashionista!",
  text: "SZUGAR is older than this website. The founder had the idea in 2020 and worked on it at university until 2023: clothes made like a puzzle, so one top can have many sleeves and shorts can become trousers. These are pages from that work. The website is new. It was started on 28 November 2026, for the Open Agentic Web Challenge.",
  pics: [
    { src: "00-idea-puzzle.jpg", when: "June 2021", text: "“Puzzle garments”, sketched on a jigsaw", alt: "A portfolio page called Main concept drive, puzzle garments: three outfits sketched over a jigsaw, and two samples in white fabric" },
    { src: "00-idea-sleeves.jpg", when: "June 2021", text: "One top, many sleeves", alt: "A portfolio page called Endless variations of ways to mix and match: six drawings of a poppy print top, each with different sleeves" },
    { src: "00-idea-legs.jpg", when: "May 2022", text: "Shorts with legs that come off", alt: "Technical drawings of shorts, and of the same shorts with two different pairs of attachable legs" },
    { src: "00-idea-sewn.jpg", when: "May 2023", text: "Sewn for real: a reversible top, laced together at the sides", alt: "Four photos of a dark red corduroy top on a dress form, with a close-up of the lacing" },
    { src: "00-idea-build.jpg", when: "May 2023", text: "“How to build your SZUGAR wardrobe?” Choose a top, sleeves and a skirt, as you do on the website now", alt: "A page with six steps around a drawing of a top, sleeves and a skirt: choose zips, buttons or lacing, then each piece" },
  ],
};

export const stages = [
  {
    id: "skirt", from: "28 Nov", title: "A skirt pattern from your own measurements", commit: "2fb90d0",
    text: "You typed your measurements and it drew a skirt pattern. But a flat pattern says little to somebody who doesn’t sew. So the skirts went onto a figure, and a second small website sold the fabric.",
    pics: [
      { src: "01-first-skirts.jpg", when: "28 Nov, 19:11", as: "Added", text: "Skirts you can see on a body", alt: "Five skirts in 3D: straight, A-line and flared, in different fabrics" },
      { src: "01-shop.jpg", when: "28 Nov, 18:35", as: "Kept", text: "The Remnant Room, a separate website with its own agent", alt: "The first page of the fabric shop The Remnant Room" },
    ],
  },
  {
    id: "szugar", from: "29 Nov", to: "1 Dec", title: "It became SZUGAR: clothes made of pieces", commit: "ef0ebbb",
    text: "The skirt tool could have been anybody’s. The founder brought in SZUGAR, their own idea from 2020: pieces that zip on and off and follow one fit standard, so a sleeve by one designer fits a top by another. Four websites went online on 1 December.",
    pics: [
      { src: "02-szugar-home.jpg", when: "29 Nov, 23:37", as: "Kept", text: "The idea: “piece by piece”", alt: "The first SZUGAR home page: Clothes that grow with you, piece by piece" },
      { src: "02-gingham.jpg", when: "29 Nov, 18:27", as: "Dropped later", text: "Folk prints", alt: "A red gingham dress with bell sleeves on the 3D figure" },
      { src: "02-pipacs.jpg", when: "29 Nov, 18:47", as: "Dropped later", text: "Two extra websites for made-up designers", alt: "The website of the made-up designer Pipacs, in red and cream" },
    ],
  },
  {
    id: "film", from: "1 Dec", to: "2 Dec", title: "A drawing with labels became a film", commit: "993ed7c",
    quote: "feels like a lot of information, and a lot to look at and click",
    text: "On a phone there was too much to read. A film of a sleeve coming off and a new one going on shows the idea in a second. Two versions were made and compared.",
    pics: [
      { src: "04-phone-before.jpg", when: "1 Dec, 23:23", as: "Before", text: "A drawing and a lot of text", alt: "The phone page with a labelled drawing of a dress" },
      { src: "04-phone-after.jpg", when: "2 Dec, 03:09", as: "After", text: "The film and one main button", alt: "The phone page with a film of the 3D dress" },
      { src: "04-banner-drawn.jpg", when: "2 Dec, 00:14", as: "Rejected", text: "The film as a drawing", alt: "Frames of a drawn animation of a dress" },
      { src: "04-banner-3d.jpg", when: "2 Dec, 00:14", as: "Kept", text: "The film in 3D", alt: "Frames of a film with the dress in 3D" },
    ],
  },
  {
    id: "chrome", from: "2 Dec", to: "3 Dec", title: "From folk prints to chrome", commit: "8b2c80f",
    quote: "something that is more tech-techno style or something, not this bohemian, slow-living farm aesthetic",
    text: "Three directions were built side by side. The silver one won, and the whole brand was made again around it. Then the shapes changed too, because a new colour is not a new design.",
    pics: [
      { src: "05-pearl.jpg", when: "2 Dec, 06:23", as: "Rejected", text: "Pearl", alt: "A phone page with a pearl column dress" },
      { src: "05-chrome.jpg", when: "2 Dec, 06:23", as: "Dropped later", text: "Chrome, the winner at first", alt: "A phone page with a chrome dress" },
      { src: "05-y3k.jpg", when: "2 Dec, 06:23", as: "Rejected", text: "Holographic", alt: "A phone page with a holographic top and dark trousers" },
      { src: "06-six-looks.jpg", when: "2 Dec, 22:54", as: "Dropped later", text: "Six looks with new shapes", alt: "Six looks with different shapes, from a cropped top and trousers to a long gown" },
    ],
  },
  {
    id: "twelve", from: "4 Dec", to: "18 Dec", title: "Twelve everyday pieces instead of one showpiece", commit: "94e9ffe",
    quote: "a bit more colour",
    text: "Lode, a silver dress, was impressive and far from anything you would wear. The founder replaced it with twelve simple pieces that make 47 garments. Everything the two designer websites sold was already one of the twelve, so four websites became two.",
    pics: [
      { src: "05-lode.jpg", when: "4 Dec, 08:42", as: "Rejected", text: "Lode, never on the main site", alt: "A silver one-shoulder dress on a figure" },
      { src: "07-twelve-pieces.jpg", when: "18 Dec, 20:52", as: "Kept", text: "Twelve pieces, each drawn from its own sewing pattern", alt: "The home page with a white top and a black mini skirt: 12 pieces, 47 garments" },
      { src: "07-studio-by-hand.jpg", when: "18 Dec, 20:52", as: "Dropped later", text: "A button for every piece, on grey", alt: "The studio, where each piece was attached with a button" },
    ],
  },
  {
    id: "agents", from: "19 Dec", to: "22 Dec", title: "The agents came to the front", commit: "ea8ab32",
    text: "The agents did most of the work, but the website looked like a normal shop. Now small robots show which agent is working and when it calls the other website. The chat also works without an AI key.",
    pics: [
      { src: "08-paper-doll.jpg", when: "20 Dec, 22:38", as: "Added", text: "A paper doll you can dress, on pattern paper", alt: "The home page as a paper doll with cut-out clothes on brown pattern paper" },
      { src: "08-workshop.jpg", when: "29 Dec", as: "Added", text: "The robots’ workshop, with the fabric shop next door", alt: "Four small robots in a pixel workshop, and the shop The Remnant Room beside it" },
      { src: "08-chat-and-workshop.jpg", when: "22 Dec, 23:00", as: "Added", text: "The mannequin and the chat on one page", alt: "The studio with the mannequin on the left, and the chat with the robots’ workshop on the right" },
    ],
  },
  {
    id: "real", from: "21 Dec", to: "23 Dec", title: "AI pictures out, real garments in", commit: "3eb4ded",
    text: "The marketplace opened with pictures made by AI. They were beautiful, but the pattern you would buy made something else. Now every photo shows the garment that its own pattern makes. Here is one skirt, three times.",
    pics: [
      { src: "09-skirt-ai.jpg", when: "21 Dec, 15:05", as: "Rejected", text: "Made by AI", alt: "A long blue velvet skirt in a picture made by AI" },
      { src: "09-skirt-both.jpg", when: "22 Dec, 19:28", as: "Tried", text: "The real one, with the AI picture in the corner", alt: "The real skirt, plain and stiff, with the AI picture small in the corner" },
      { src: "09-skirt-real.jpg", when: "23 Dec, 04:03", as: "Kept", text: "Only the real one, drawn much better", alt: "The real skirt in blue velvet with deep folds" },
      { src: "09-plain.jpg", when: "22 Dec, 19:28", as: "Before", text: "Twelve of the 50 designs. Without the AI pictures they were plain", alt: "Twelve plain garments on a figure" },
      { src: "09-detail.jpg", when: "23 Dec, 04:03", as: "After", text: "The same twelve, with lace, prints, pleats and braid", alt: "The same twelve garments with prints, lace, lacing, buttons and pleats" },
    ],
  },
  {
    id: "mannequin", from: "22 Dec", to: "25 Dec", title: "One mannequin, in your own size", commit: "2c86256",
    quote: "the one with the weird body shape",
    text: "The figure was the weakest part of every picture, and it was the same for everybody. It got the proportions of a real body. You can say “I’m a UK 14, pear shape” and the mannequin, the clothes and the pattern follow. Then it became a linen dress form.",
    pics: [
      { src: "10-mannequin-1.jpg", when: "22 Dec, 23:00", as: "Before", text: "Smooth and unnatural", alt: "A smooth pale figure on grey" },
      { src: "10-mannequin-2.jpg", when: "24 Dec, 12:56", as: "Tried", text: "Natural proportions, still on grey", alt: "The same figure with natural proportions" },
      { src: "10-mannequin-3.jpg", when: "24 Dec, 23:55", as: "Kept", text: "A dressmaker’s form on cream", alt: "A linen dress form with seams on a cream background" },
    ],
  },
  {
    id: "pieces", from: "22 Dec", to: "25 Dec", title: "Every piece is finished on its own", commit: "dad75ff",
    quote: "a half job",
    text: "Somebody may buy the shorts now and the legs two months later. At first a whole garment was drawn and then cut in two, so the short part looked unfinished. Now each piece has its own hem, the hem covers the zip, and no print or pocket crosses it.",
    pics: [
      { src: "11-join-before.jpg", when: "23 Dec, 04:03", as: "Rejected", text: "One garment. The straps run straight over the place where the zip is", alt: "Black cargo trousers with long straps from the waist to below the knee" },
      { src: "11-join-after.jpg", when: "25 Dec, 00:33", as: "Kept", text: "Shorts and legs, each with its own straps and hem", alt: "The same trousers as shorts and separate legs, worn together and apart" },
      { src: "11-hangers.jpg", when: "29 Dec", as: "Added", text: "Each piece on its own hanger", alt: "Each piece on its own hanger: a mini skirt, its zip-on panel, sleeves, shorts and legs" },
    ],
  },
  {
    id: "sale", from: "25 Dec", to: "26 Dec", title: "What is not for sale looks like pattern paper", commit: "d9e7243",
    quote: "that gridded thing looks like a pattern cutting paper",
    text: "To sell sleeves you have to show them on a top. But then people think they are buying the top. It took four tries in two days.",
    pics: [
      { src: "12-not-for-sale-1.jpg", when: "25 Dec, 00:33", as: "Before", text: "Is the white top included?", alt: "Black sleeves on a white top that looks as if it is for sale" },
      { src: "12-not-for-sale-2.jpg", when: "25 Dec, 07:08", as: "Rejected", text: "Faded: only looks like another shade", alt: "Black sleeves on a mannequin, with the top faded to grey" },
      { src: "12-not-for-sale-3.jpg", when: "25 Dec, 23:47", as: "Tried", text: "Locked, like in a video game", alt: "The top is dark with a dashed line around it" },
      { src: "12-not-for-sale-4.jpg", when: "26 Dec, 10:45", as: "Kept", text: "The squares of pattern cutting paper", alt: "The top is covered with a pattern paper grid" },
    ],
  },
  {
    id: "chat", from: "25 Dec", to: "29 Dec", title: "One message box instead of three rows of buttons", commit: "badc211",
    quote: "too many things at the same time",
    text: "The chat could already do everything, so the page of buttons went. Your talks are kept in History, you can add a picture or speak, and you can change the AI model in the middle. Later the chat got a darker background, because the messages blended into it.",
    pics: [
      { src: "13-chat-before.jpg", when: "25 Dec, 12:25", as: "Before", text: "Buttons in three rows", alt: "The chat with buttons in three rows" },
      { src: "13-chat-after.jpg", when: "25 Dec, 19:44", as: "Kept", text: "One box and four ideas to start with", alt: "The chat with one message box and four suggestions" },
      { src: "13-blend-before.jpg", when: "28 Dec, 19:32", as: "Before", text: "The messages blend in", alt: "A talk in the chat, messages on nearly the same colour as the background" },
      { src: "13-blend-after.jpg", when: "30 Dec", as: "Kept", text: "The messages stand out", alt: "The same talk, with white cards and red bubbles on a darker background" },
    ],
  },
  {
    id: "embroidery", from: "27 Dec", to: "31 Dec", title: "Embroidery that somebody could really stitch", commit: "94546c7", steps: [["5c435a3", "The embroidery goes round a slit, on the pattern too"]],
    quote: "it seems like a pretty basic design AI here",
    text: "The founder asked a real AI for gold embroidery, and it had no tool for it. Now it can add embroidery, beads and lace. The artwork is drawn on the flat pattern at its real size, with files for an embroiderer or a fabric printer. Last came the slit: the mannequin showed gold beside it, but the pattern piece didn’t. Now both match.",
    pics: [
      { src: "14-plain-dress.jpg", when: "29 Dec", as: "Before", text: "Plain velvet", alt: "A green velvet dress with a full skirt" },
      { src: "14-gold-embroidery.jpg", when: "29 Dec", as: "Added", text: "Gold embroidery, asked for in the chat", alt: "The same dress in midnight blue velvet with gold embroidery on the neckline and the hem" },
      { src: "14-artwork.jpg", when: "30 Dec", as: "Added", text: "The same work on the pattern piece", alt: "Embroidery artwork placed on a flat pattern piece" },
      { row: 240, src: "14-slit-pattern-before.jpg", when: "31 Dec, 01:43", as: "Before", text: "The pattern of a skirt with a slit. The gold stops at the corner", alt: "A dark blue skirt pattern piece with a line of gold leaves along the curved hem only" },
      { src: "14-slit-pattern-after.jpg", when: "31 Dec", as: "After", text: "It turns the corner and goes up beside the slit", alt: "The same pattern piece, with the gold leaves along the hem and up the straight edge where the slit is" },
      { src: "14-slit-worn.jpg", when: "31 Dec", as: "Kept", text: "The same skirt on the mannequin", alt: "A long dark blue velvet skirt with gold embroidery along the hem and all the way round the front slit" },
    ],
  },
  {
    id: "bottom", from: "28 Dec", title: "“Surprise me” stopped making the same skirt", commit: "22b5fc7",
    quote: "all of the dresses that are designed in the studio comes with a bottom like this",
    text: "There were two reasons. The guide that the design agent reads named one shape first, so it chose it nearly every time. And that shape was drawn like a shelf at the knee. Now the agent starts from a different shape each time, and the skirt falls in folds.",
    pics: [
      { src: "14-gown-before.jpg", when: "27 Dec, 12:02", as: "Before", text: "“Design me an evening gown”: that bottom again", alt: "A green velvet dress, tight to the knee, then standing out like a shelf" },
      { src: "14-gown-after.jpg", when: "30 Dec", as: "After", text: "The same words now", alt: "A green velvet dress with a full skirt in soft folds" },
      { src: "14-mermaid-before.jpg", when: "27 Dec, 12:02", as: "Before", text: "“Design me a mermaid dress”: a shelf at the knee", alt: "A camel dress with a stiff flounce standing out from the knee" },
      { src: "14-mermaid-after.jpg", when: "30 Dec", as: "After", text: "The same words now: it falls in folds", alt: "The same camel dress with a flounce that falls in folds" },
    ],
  },
  {
    id: "seamstresses", from: "28 Dec", to: "30 Dec", title: "Seamstresses near you", commit: "f5792d8",
    quote: "I also want it to be obvious that this is not the marketplace",
    text: "You could download a pattern, but most people can’t sew it. A new agent finds the closest seamstress, who can measure you in person, and the best match for your style. It books only after your yes. The first profiles looked like the shop, so each one became that person’s own page. The seamstresses are made up for this demo, and the website says so.",
    pics: [
      { src: "15-find-a-seamstress.jpg", when: "29 Dec", as: "Added", text: "The closest one and the best match", alt: "A map of seamstresses around Manchester, with the closest and the best match beside it" },
      { src: "15-her-own-page.jpg", when: "29 Dec", as: "Kept", text: "A page that looks like that person’s own", alt: "A seamstress profile in green, with photos of the dresses" },
      { src: "15-join.jpg", when: "30 Dec", as: "Added", text: "Joining is an application, with a quality check", alt: "The form: Would you like to join as a seamstress?" },
    ],
  },
  {
    id: "phone", from: "28 Dec", to: "31 Dec", title: "The whole website, on a phone too", commit: "bc3588a", steps: [["3443d11", "In a small window the chat stands beside the mannequin"]],
    quote: "portrait and landscape view on phone both works and looks good",
    text: "On a phone the robots were cut off. Every page was checked upright and held sideways, and changed until it fitted. Then came a small window on a laptop, where the chat covered the mannequin completely.",
    pics: [
      { src: "17-phone-before.jpg", when: "28 Dec, 09:38", as: "Before", text: "The robots are cut off", alt: "The workshop on a phone, cut off at the side" },
      { src: "17-phone-after.jpg", when: "30 Dec", as: "After", text: "The whole workshop", alt: "The whole workshop on a phone" },
      { src: "17-phone-side.jpg", when: "30 Dec", as: "Added", text: "Held sideways", alt: "The studio on a phone held sideways" },
      { row: 230, src: "17-small-window-before.jpg", when: "30 Dec, 13:44", as: "Before", text: "A small window: a new skirt, and you can’t see it", alt: "The studio in a small window, filled by the chat, with no mannequin to be seen" },
      { src: "17-small-window-after.jpg", when: "31 Dec", as: "After", text: "The mannequin and the chat side by side", alt: "The same small window, with a green velvet skirt on the mannequin and the chat beside it" },
    ],
  },
  {
    id: "sleeve", from: "30 Dec", title: "A real sleeve, not a cut-off one", commit: "7c501e0",
    quote: "I think the sleeve, you just cut it, like it’s not actually the sleeve pattern",
    text: "With the pieces apart you could see it: the top kept a short cap and the sleeve started below it. Now a sleeve is one whole pattern piece with its own rounded top, it zips on at the shoulder, and it slides up the arm. You can take the pieces apart, hide the mannequin, and open the pattern of each piece.",
    pics: [
      { src: "16-old-sleeve.jpg", when: "30 Dec, 10:57", as: "Before", text: "A cap stays on the top", alt: "The pieces apart, with a short cap on the top and the sleeve cut off below it" },
      { src: "16-sleeve-slides-on.jpg", when: "30 Dec", as: "Added", text: "The whole sleeve slides on", alt: "The whole sleeve slides up the arm" },
      { src: "16-pieces-apart.jpg", when: "30 Dec", as: "Kept", text: "Every piece whole, with a tag to its pattern", alt: "The pieces apart on the mannequin, with a tag to each pattern" },
      { src: "16-with-its-pattern.jpg", when: "30 Dec", as: "Added", text: "The sleeve’s own pattern beside it", alt: "The pieces apart without the mannequin, and the sewing pattern of the sleeve beside them" },
    ],
  },
  {
    id: "outfits", from: "31 Dec", title: "Outfits that really go together", commit: "e105a82", steps: [["3255bb9", "Whole outfits for an occasion, put together by hand"]],
    quote: "i want something better to come up without the key too",
    text: "Without an AI key, a small script answers in the chat. Asked what goes with a gold evening skirt, it compared labels such as “straight” and “graphic”, and put on a white top and padded sleeves. The founder said they didn’t go with it at all. Now every design in the marketplace has matches picked by hand, and about 150 outfits were checked on the mannequin. Whole outfits for an occasion, such as a party or a wedding, were put together the same way.",
    pics: [
      { row: 330, src: "20-deco-before.jpg", when: "31 Dec, 11:14", as: "Before", text: "“Find me the best matching pieces”", alt: "A long black skirt with gold fans, worn with a white knotted top and black padded sleeves" },
      { src: "20-deco-after.jpg", when: "31 Dec", as: "After", text: "The same words now: one gown, in the skirt’s own black silk", alt: "The same skirt with a black silk bodice, a line of gold leaves on its neckline, and long black silk sleeves" },
      { src: "20-deco-another.jpg", when: "31 Dec", as: "Added", text: "“Another one”: a plain square neck", alt: "The same skirt and sleeves with a plain black silk top with a square neck" },
      { row: 330, src: "20-emerald-before.jpg", when: "31 Dec, 11:14", as: "Before", text: "A green velvet skirt for a UK 14, with a plain white top", alt: "A flared green velvet skirt with a white top and short white puff sleeves" },
      { src: "20-emerald-after.jpg", when: "31 Dec", as: "After", text: "The same skirt now, as a velvet dress", alt: "The same skirt with a green velvet bodice, gold leaves on its neckline, and long green velvet sleeves" },
      { row: 330, src: "20-wedding-before.jpg", when: "31 Dec, 14:46", as: "Before", text: "“Something for a summer wedding”: a sailor in teal", alt: "Wide teal trousers with a sailor blouse and striped sleeves with red cuffs" },
      { src: "20-wedding-after.jpg", when: "31 Dec", as: "After", text: "The same words now: a dress in rose silk", alt: "A rose silk dress with a laced bodice, a full skirt, and long sleeves with small buttons" },
    ],
  },
];

/** Two things that grew all the way through, from the first days to the last: shown after the steps, with letters. */
export const threads = [
  {
    id: "patterns", from: "28 Nov", to: "30 Dec", title: "The flat pattern",
    text: "Everything on the mannequin is drawn from a flat pattern: the shapes you cut out of the fabric. The first one was a plain skirt. After that, most of the work went into the places where two pieces zip together.",
    steps: [["55f8173", "The first flat pattern, a skirt"], ["1ab6045", "The pattern as a PDF for the seamstress"]],
    pics: [
      { row: 170, src: "18-first-pattern.jpg", when: "28 Nov, 18:51", as: "Added", text: "The first pattern: a skirt front, a back and a waistband", alt: "The flat pattern of an A-line skirt: the front, the back and the waistband" },
      { src: "18-join-before.jpg", when: "30 Nov, 05:15", as: "Before", text: "At the rings the side edges reach the zip at a slant, so the sleeve bends there", alt: "The flat pattern of a bell sleeve with straight, slanted side edges, ringed where they reach the zip" },
      { src: "18-join-after.jpg", when: "30 Nov, 05:23", as: "After", text: "Now they turn and meet it straight, so the sleeve runs on smoothly", alt: "The same sleeve pattern, with side edges that curve to meet the zip straight" },
      { row: 300, src: "18-hem-before.jpg", when: "23 Dec", as: "Before", text: "The shorts stop at the zip, like something cut in half", alt: "The flat pattern of the shorts, which ends at the zip, and of the leg that zips to it" },
      { src: "18-hem-after.jpg", when: "24 Dec", as: "After", text: "The shorts have a hem of their own, and it hides the zip", alt: "The flat pattern of the shorts with 4 cm more for a hem of their own, and of the leg" },
      { row: 250, src: "18-sleeve-before.jpg", when: "30 Dec, 10:57", as: "Before", text: "The sleeve is cut in two, and its top stays behind", alt: "The flat pattern of a sleeve in two pieces: a short head and the sleeve below it" },
      { src: "18-sleeve-after.jpg", when: "30 Dec, 13:07", as: "After", text: "One whole sleeve, with holes for the lacing under the arm", alt: "The flat pattern of the same sleeve in one whole piece with a rounded top" },
      { src: "18-in-the-pdf.jpg", when: "30 Dec", as: "Added", text: "Every piece of the outfit in one PDF for the seamstress", alt: "A page of the PDF for the seamstress: the flat pattern pieces of a gown, with their names and how many to cut" },
    ],
  },
  {
    id: "leftovers", from: "30 Nov", to: "30 Dec", title: "The leftovers",
    text: "Clothes have curves and fabric has straight edges, so something is always left. At first the website only told you how much. Now it looks for small things that fit on what is left, shows you where each one lies, and makes the one you pick. On 29 December a real AI offered a purse and then said it could only make clothes. Now it knows that it can.",
    steps: [["74d1831", "The fabric shop’s agent suggests small things from the leftovers"], ["ce35960", "What fits, shown on the fabric that is left"]],
    pics: [
      { row: 290, src: "19-one-line.jpg", when: "30 Nov, 18:41", as: "Added", text: "The pieces laid out on the fabric, and one note: enough is left for a scrunchie", alt: "The pattern pieces laid out on the fabric, with a note about the leftovers below" },
      { src: "19-only-words.jpg", when: "23 Dec", as: "Before", text: "Ask what the leftovers can make, and you get a block of text", alt: "A long answer in the chat about leftovers, without any pictures" },
      { row: 240, src: "19-nine-things.jpg", when: "25 Dec", as: "Added", text: "Nine small things to choose from", alt: "A tote bag, a scarf, a headband, a purse, a bow, a scrunchie, a fruit bag, a belt and a pocket square" },
      { src: "19-cut-sew-done.jpg", when: "25 Dec", as: "Added", text: "Each one shown cut, sewn and finished", alt: "A bow in three steps: the fabric cut out, the parts sewn, and the finished bow" },
      { row: 380, src: "19-on-the-fabric.jpg", when: "30 Dec", as: "After", text: "The same question: what fits, and where it lies on your fabric", alt: "The answer in the chat now: the leftover fabric with a scarf and a bow marked on it, and a picture of each" },
      { src: "19-worn.jpg", when: "30 Dec", as: "Kept", text: "Pick the scarf, and it goes on with the outfit", alt: "A mannequin in green velvet trousers and a cream waistcoat, with a camel scarf made from the leftovers" },
    ],
  },
];

export const dropped = [
  ["Bias & Block", "it could have been anybody’s"],
  ["Folk prints", "not the style SZUGAR should have"],
  ["The chrome line and Lode", "impressive, but not everyday clothes"],
  ["Two designer websites", "they sold the same pieces again"],
  ["Pictures made by AI", "not what the pattern makes"],
  ["Fabric simulated in Blender", "it can’t run in your browser, so the garment is drawn from its pattern instead"],
  ["The grey rooms and the high heels", "a warm background and a plain dress form keep your eye on the clothes"],
  ["The page of buttons", "you can just say it"],
  ["Matches found by their labels", "a label says what a piece is like, not what it looks good with"],
  ["Stock photos of sewing", "they looked bad, so the profiles show dresses"],
];

export const bugs = [
  { title: "The gap under the arm", days: "9 to 18 Dec", text: "Four rounds of close-ups. Each fix of the join under the arm opened a new fold or a gap somewhere else, until the two edges were made to overlap.", commit: "763370b" },
  { title: "The skirt that changed when sleeves went on", days: "30 Dec", text: "A long, full skirt went narrow beside new sleeves. The page drew the whole outfit again and forgot how the skirt had been cut. Now each piece remembers.", commit: "cabce4a" },
  { title: "The search that was too heavy", days: "29 Dec", text: "Finding the best matches used so much computing time that the free host stopped it. It was made light enough to run there.", commit: "9355780" },
];

export const stayed = [
  "Clothes are made of pieces that zip on and off.",
  "All pieces follow one fit standard, so designers can share it.",
  "The assistant asks you before it talks to another website.",
  "The sewing pattern comes first, and the picture is drawn from it.",
];

export const honest = "Pictures up to 3 December are screenshots from that day. For most later ones, the saved version of that day and time was opened again between 29 and 31 December and photographed. The patterns of the shorts and of the sleeve in two pieces and in one were drawn again on 31 December, with the pattern code of those days. The small things are 3D pictures. Nobody has sewn the website’s clothes or the small things yet: they are drafted and tested on the computer.";
