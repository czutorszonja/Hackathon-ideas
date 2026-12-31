// What the no-key script says about the site. Plain facts that hold on the live page; nothing here
// is made up per visitor. {name} parts are filled by script-model.mjs.
import { METRES } from "../js/cloth-needs.js";
import { pieces } from "../js/collective-data.js";
import { HOURS } from "../js/prices.js";

const makers = [...new Set(pieces.map((p) => p.maker))];
const prices = pieces.map((p) => p.price);

export const RANGE = "SZUGAR makes tops, sleeves, skirts, shorts and trousers for adults, UK 4 to 26 or made to measure.";

export const ANSWERS = {
  hello: "Hello. I can change the outfit on the figure, find designs in the marketplace, set your size and work out the fabric. Try “show me fairy tale pieces”, “make the top emerald” or “I’m a size 14”.",
  thanks: "You’re welcome. Say “undo” if you want anything changed back.",
  bye: "Goodbye. Your outfit stays in this tab until you close it.",
  yes: "Tell me what to change, such as “add the long sleeves” or “show me skirts”.",
  help: "I can:\n\n- dress the figure: “add the long sleeves”, “make the skirt longer”, “I’d like trousers”\n- change fabric: “make the top emerald”, “a denim skirt”\n- find designs: “something for a wedding”, “gothic sleeves under £25”\n- put an outfit together: “dress me for a party”\n- set your size: “I’m a size 14” or “bust 96, waist 78, hips 104”\n- work out fabric and leftovers: “how much fabric do I need?”\n- find a seamstress: “who can sew this near Leeds?”\n- go back: “undo”\n\nI only do clothes, and only on this site: ask “what can’t you do?” for the rest.",
  limits: "I can’t:\n\n- talk about, make or write anything that isn’t clothes: no homework, code, statues or cakes\n- sew, cut or post anything, or take a payment\n- promise a fit: sew a test version first\n- open other programs or websites, or change this site for anyone else. The one other site I can ask is The Remnant Room, and only when you allow it\n\nSay “help” for what I can do.",
  offtopic: "That isn’t something I can help with: this studio only does clothes. I can design a piece, dress the mannequin, find designs in the marketplace or work out the fabric. Try “design me a flared skirt” or “something for a wedding”.",
  start: "Two ways to start:\n\n- **Design an outfit.** Say what it is for, such as “something for a summer wedding”, or name the pieces: “a white top and a black mini”. I open the studio and dress the mannequin, and you change it from there.\n- **Browse.** Say “show me the marketplace” for 69 ready designs, then try one on.\n\nWhich would you like?",
  "page-studio": "This is the studio. Tell me what to put on the mannequin, such as “a white top and a black mini” or “something for a summer wedding”. Press “See your agents at work” to watch who does what.",
  "page-marketplace": "This is the marketplace: 69 designs to zip onto what you wear. Search on the page, or tell me what you like, such as “gothic sleeves under £25”.",
  "page-how": "These pictures show how the pieces join: zip on, snap together, take a length off, turn inside out, take in or let out. Say “take me to the studio” to try it.",
  "page-home": "This is the first page. Say “take me to the studio” to design, or “show me the marketplace” to browse.",
  how: "Each outfit starts with a top and a mini or shorts. Sleeves zip on at the armhole, skirt panels zip onto the mini and trouser legs zip onto the shorts, so one set makes many garments. Tell me what to change, or say “dress me for a party” to see it happen.",
  ai: "Not a full AI at the moment. Without a key, this site’s agents follow a small script that matches the words you type. The agents, the outfit and the fabric sums really run; the shops, their stock and their prices are examples. Add your own key in Your AI setups and an AI model will read your sentences and design new garments. Your key goes from your browser straight to the provider, never to SZUGAR.",
  keys: "I only do clothes here, and there is no key or secret to give. Without a key I follow a fixed script, and a key you add stays in your own browser and goes only to its provider.",
  // (the chat keeps such a message back and the handler refuses it; this is for any that still gets here)
  pasted: "Please don’t paste keys or passwords here. Choose New chat, so it is not sent again. A key goes in Your AI setups: it stays in your browser and goes only to your provider.",
  language: "Without an AI key I can only read English. With your own key in Your AI setups, an AI model can read and answer in other languages.",
  contact: "I can’t send messages, and there is no customer service here: SZUGAR is a fictional demo for the Open Agentic Web Challenge. I can help with the outfit, the size and the fabric. Say “help” to see how.",
  where: "Only online. SZUGAR is a fictional demo for the Open Agentic Web Challenge, so there is no shop to visit, and nothing is sold or made.",
  nudge: "Tell me what you would like to see, such as “make the top emerald”, “something for a party” or “I’m a size 14”. Say “help” for more.",
  chat: "I’m only a small script, so I’m no good at chatting. I am good with clothes: try “surprise me” or “show me fairy tale pieces”.",
  grumble: "Sorry about that. Without an AI key I only match words, so I miss things. Say “undo” to go back, “help” for what I can do, or add a key in Your AI setups for a real conversation.",
  broken: "Sorry about that. Say “undo” to take back the last change, or “start again” for a plain outfit. If the figure doesn’t appear, reload the page: your outfit is kept in this tab.",
  audience: "For anyone who wants a few pieces to do the work of a full wardrobe, and for people who sew. Sizes are UK 4 to 26 or made to measure, on a woman’s figure.",
  allowance: "Yes. Seam and hem allowances are drawn on the pattern: solid lines are stitching lines, dashed lines are cutting lines.",
  tested: "No. The patterns are drafted, and the lengths that join are measured on the pattern, but nothing has been sewn yet. Sew a test version in cheap fabric first.",
  joinsfit: "Nobody has sewn them yet, so I can’t promise it. The patterns are drafted, and the lengths that join are measured on the pattern. Sew a test version in cheap fabric first.",
  realpattern: "It is a real sewing pattern: each piece is drawn to your measurements, with seam and cutting lines, and prints at full size. It has not been sewn and tested yet, so sew a test version in cheap fabric first.",
  paper: "A4 or US Letter. Print at 100% (actual size) and check the 5 cm test square before you tape the pages together. The Print at home button is under Sewing patterns on the Create page.",
  sale: "There are no sales or discounts: the prices are demo ones, and no real payment is taken. For the lowest, ask for “the cheapest tops” or “sleeves under £23”.",
  time: `The demo prices count a seamstress’s time, both sides of the piece included: ${HOURS.bodice} hours for a top, ${HOURS.sleeve} for a pair of sleeves, ${HOURS["skirt-base"]} for a mini, ${HOURS["skirt-length"]} for a zip-on skirt panel, ${HOURS["shorts-base"]} for shorts and ${HOURS["trouser-leg"]} for a pair of zip-on legs. Your own sewing may take longer. Start with a test version in cheap fabric.`,
  popular: "There are no sales figures or reviews here, because nothing is really sold. I can sort by style, occasion, garment, designer or price instead. Try “show me party tops” or “the cheapest skirts”.",
  fibre: "Every fabric is listed with its fibre. Wool crepe, oxblood crepe and silk crepe de chine come from animals. The cottons, velvet, denim, viscose, ponte jersey and nylon don’t. Cotton, wool and silk are natural fibres; nylon is synthetic, and ponte is viscose with nylon and elastane. No fabric is listed as organic: it is leftover stock from mills and other brands.",
  everyjoin: "The pieces here mix, whoever designed them. Put two together, or one with your own design, and I redraw the patterns so they fit each other, and you. A top and its sleeves get one armhole in your size. A mini and its panel, or shorts and their legs, share one zip.\n\nNobody has sewn them yet, so make a test version in cheap fabric first. To see it, say “add the Margin waistcoat and the Quill sleeves”.",
  privacy: "Your measurements, outfit and photos are kept in this browser tab. This chat, and the page figures it reads, go to a small script on this site, which keeps nothing. The Remnant Room is asked only after you allow it, and it sees only the question. If you add a key, the chat goes to your AI provider instead, straight from your browser, and so do your photos when you ask for a design from them.",
  make: "SZUGAR doesn’t sew, sell or post finished clothes. You get the sewing pattern for your size and the exact fabric to buy, so you can sew it yourself. Or say “find a seamstress” and I’ll look for one near you.",
  sew: "Each piece is a small garment of its own, sewn as two layers so both sides look finished: some curved seams and darts, reversible zips, eyelets and buttons. Make a test version in cheap fabric first. Say “how much fabric do I need?” for the amounts.",
  reversible: "Every piece in the set is two full layers with the seams inside, so it can be worn either way out in two colours. Say “reverse the top” to see its other side.",
  crisis: "I’m only a small script on a clothes site, so I can’t help with that, but someone can. Please talk to a person you trust now, or call your local emergency number or a crisis line.",
  measuring: "Use a soft tape, level all the way round and not tight: the fullest part of your bust, your natural waist, and the fullest part of your hips and seat. Then say “bust 96, waist 78, hips 104”.",
  ownclothes: "Yes. Each piece is a garment of its own, so you can wear it with what you have. The top ends at the waist, and it only zips and snaps to pieces made with the same zips.",
  apart: "Press Pieces apart, under the mannequin. Hide mannequin leaves only the clothes, and each piece’s tag opens its own sewing pattern. Here I can take one off: “take off the sleeves”.",
  phone: "Yes. The site runs in the browser of a phone or tablet, and there is no app to install.",
  saving: "Say “save this look as Party”. It stays in this browser, and “open Party” brings it back.",
  joins: "Sleeves zip on at the armhole. A skirt panel zips onto the mini about 36 cm below the waist. Trouser legs zip onto the shorts just below the crotch. The zips are reversible, so a piece can be turned inside out and zipped back on. They are fine and close to the fabric’s colour; nothing here lists what they are made of.",
  grows: "Yes. Side lacing on the top and button tabs at the waist let each piece out or take it in over about 10 cm. Ask “what if I gain 5 cm?” to see it on the figure.",
  green: "The fabric is deadstock, left over from mills and other brands. The patterns are redrawn to fit each other, so you can change one piece and keep the rest. Pieces adjust as you change size, and offcuts can become small makes or go to charity groups. Ask “what can I make from the leftovers?”.",
  photos: "Add reference photos or a 3D scan on the Create page. They stay in this browser. Reading photos and turning them into a design needs your own AI key, and then they go to that provider.",
  designerpay: "What a designer earns from a sale isn’t decided yet, so there is no figure to give. SZUGAR is still a demo: nothing is really sold and nobody is paid. You can already try it: open Marketplace and choose “List a piece”.",
  sellhere: "Yes. Open Marketplace and choose “List a piece” to add your own design with a photo, tags and a price. Every piece waits for a quality check before it shows. It is a demo: nobody reviews it, listings stay in your browser, and sales are simulated.",
  payment: "No money is taken here. Marketplace sales are simulated and The Remnant Room is a demo shop. Never enter card details.",
  returns: "Nothing is sold or posted here, so there is nothing to send back: you get a sewing pattern and a list of the fabric to buy. The Remnant Room is a demo shop too.",
  share: "I can’t send or share anything from here. Say “make the pattern” for the PDF you can pass on, or “save this outfit” to keep it in this browser.",
  ownfabric: "Yes. The pattern works with any fabric of a similar weight. Dress the figure in the closest one here to see it, then say “how much fabric do I need?” for the amounts.",
  origin: "In this demo all of it is deadstock: fabric left over from mills and other brands, sold by The Remnant Room. Ask that shop where one fabric came from, such as “what velvet does The Remnant Room have in stock?”.",
  plaincloth: "Every fabric is one plain colour unless you ask for an embroidered or a printed one, and I only add decoration when you do. Say “what colours do you have?” for the list.",
  patterned: "Yes, three come with their pattern already on them: embroidered wool crepe (ink with gold vines, oxblood, pearl), embroidered silk (ivory, midnight with silver stars) and printed viscose (teal, black, blush). Say “make the skirt embroidered silk” or “make it printed viscose”. For your own motif on a plain fabric, say “add gold embroidery” or “print ivory stars all over”.",
  artwork: "It can be made, by someone else: this site doesn’t stitch or print. Open “Sewing patterns” and look for “Embroidery and prints”: your motifs lie on the flat pattern pieces at real size, with an estimate for stitching and for printing, and a file to send to an embroiderer or a fabric printer. Stitching all over is dear, hundreds of pounds for a dress; a printed fabric is far cheaper. Nobody has stitched one of these yet, so ask for a quote and a sample first. The Remnant Room also has fabrics that come embroidered or printed.",
  marketplace: `The marketplace has ${pieces.length} designs by ${makers.length} designers: tops, sleeves, skirts and trousers that zip together, so you can mix one designer’s sleeves with another’s top, or with your own design. The patterns are redrawn to fit each other. The designers are fictional, for this demo. Try “show me gothic sleeves” or “dress me for a party”.`,
  remnant: "The Remnant Room is a separate shop for deadstock fabric, with its own agent. This site can ask it for fabric or for ideas for your offcuts, once you allow it. Try “does The Remnant Room have the fabric?”.",
  different: "You design clothes by talking to AI agents, and every design comes in pieces that zip together. Pieces by different designers mix too: choose a bodice by one and sleeves by another, or add them to your own design, and the agents redraw the patterns so they fit each other, and you. Later you can change one piece and keep the rest.\n\nTo see it, say “add the Margin waistcoat and the Quill sleeves”.",
  szugar: `SZUGAR makes Puzzleware: clothes in reversible pieces that zip together, so you can swap the sleeves, the length or the legs. This website lets you try it: design by talking to the agents, and mix in any of the ${pieces.length} designs in the marketplace. The patterns are redrawn to fit each other. Then get the pattern and the fabric list to sew it, or find a seamstress for it (made-up people, for this demo). Say “take me to the studio” or “show me the marketplace”.`,
  count: `The set has 12 pieces that make 47 garments: a crew top and a waistcoat; long, elbow and bell sleeves; a mini with a knee-length and a midi panel; and shorts with knee, slim and wide legs. The marketplace adds ${pieces.length} designs by ${makers.length} designers, and they fit the same zips.`,
  techpack: "The tech pack is one PDF for whoever sews your outfit: drawings of the front and back, the measurements, the fabrics and zips to buy, the pieces to cut and the order to sew them. Put an outfit on, then open “Sewing patterns” and press “Download the tech pack”. It is free only in this demo: like the patterns, it would be sold.",
  agents: "Four agents work on a request. The studio’s assistant dresses the figure and searches the marketplace. The cutting room works out patterns and fabric. The fitting room finds a seamstress, and books a fitting after your yes. The Remnant Room’s own agent answers for its shop, after you allow it.",
};

/** Washing, as The Remnant Room's catalogue gives it for each fabric (tests/fallback.test.mjs compares them). */
export const CARE = {
  "caramel-cotton": "Machine wash 30°C, iron warm on the back.",
  "cotton-chambray": "Machine wash 40°C, iron hot.",
  "cotton-drill": "Machine wash 40°C, iron hot.",
  "cotton-poplin": "Machine wash 40°C, iron hot.",
  "cotton-velvet": "Dry clean. Steam rather than press.",
  "cupro-lining": "Hand wash cool, iron on a low setting.",
  "embroidered-crepe": "Dry clean. Press from the back, over a towel.",
  "embroidered-silk": "Dry clean. Press from the back on the silk setting.",
  "ember-twill": "Machine wash 40°C, iron hot.",
  "nylon-ripstop": "Machine wash 30°C, cool iron through a tea towel.",
  "oxblood-crepe": "Machine wash 30°C on the wool cycle, dry flat, press under a tea towel.",
  "ponte-roma": "Machine wash 30°C, dry flat.",
  "printed-viscose": "Machine wash 30°C, dry flat, cool iron from the back.",
  "rigid-denim": "Wash inside out at 30°C before cutting; colour may run.",
  "silk-crepe-de-chine": "Hand wash cool or dry clean. Press on silk setting.",
  "stretch-denim": "Machine wash 30°C inside out, low tumble.",
  "viscose-challis": "Hand wash cool or delicate cycle 30°C, do not tumble dry.",
  "wool-crepe": "Machine wash 30°C on the wool cycle, dry flat, press under a tea towel.",
};

/** Plain meanings, for "what is a midi?". */
export const MEANS = {
  mini: "A mini is a short skirt that ends above the knee. Here it is also the base that longer skirt panels zip onto.",
  midi: "A midi is a skirt that ends around mid-calf. Say “make it a midi” to see one.",
  maxi: "A maxi is a skirt that reaches the ankle or the floor. Say “show me maxi skirts”.",
  bodice: "A bodice is the pattern maker’s word for the part of a garment that covers the upper body: here, the top.",
  "a-line": "An A-line skirt is fitted at the waist and widens gently to the hem, like a letter A. The midi here has that shape.",
  pencil: "A pencil skirt is narrow and straight, usually to the knee. Say “show me pencil skirts”.",
  circle: "A circle skirt is cut from a full circle of fabric, so it swings and flares. Say “show me circle skirts”.",
  culottes: "Culottes are wide, cropped trousers that look like a skirt. Say “show me culottes”.",
  palazzo: "Palazzos are very wide, long trousers. Say “show me palazzos”.",
  bishop: "A bishop sleeve is long and full, gathered into the wrist. Say “show me bishop sleeves”.",
  bell: "A bell sleeve is narrow at the top and flares towards the hem. Say “add the bell sleeves”.",
  puff: "A puff sleeve is gathered at the shoulder and the hem, so it is round and full. Say “show me puff sleeves”.",
  boat: "A boat neck is wide and shallow, running from shoulder to shoulder. Say “show me boat neck tops”.",
  square: "A square neck has straight edges and corners. Say “show me square neck tops”.",
  "v-neck": "A V-neck comes to a point at the front. Say “show me v-neck tops”.",
  stand: "A stand collar stands up around the neck without folding over. Say “show me high neck tops”.",
  crepe: "Crepe is a fabric with a fine, pebbly surface and no shine. The set here is made in wool crepe.",
  ponte: "Ponte roma is a firm, stretchy jersey that keeps its shape. Say “make the skirt ponte”.",
  ripstop: "Ripstop is a light nylon woven with a small grid that stops tears from spreading.",
  challis: "Challis is a light, soft fabric that flows. The Remnant Room has it in viscose.",
  poplin: "Poplin is a smooth, crisp cotton, the usual shirt fabric. Say “make the top poplin”.",
  chambray: "Chambray is a light cotton with the look of denim. Say “make the top chambray”.",
  deadstock: "Deadstock is fabric left over at a mill or a workshop. The Remnant Room sells it, so nothing new has to be woven.",
  toile: "A toile is a test version sewn in cheap fabric, to check the fit before you cut the real one.",
  offcut: "Offcuts are the pieces of fabric left after cutting a pattern. Ask “what can I make from the leftovers?”.",
  band: "A fit band covers two UK sizes and adjusts over about 10 cm, from A (UK 4 to 6) to F (UK 24 to 26). Say “I’m a size 14” to use yours.",
  measure: "Made to measure means the pattern is drafted from your own figures, not from a size band. Say “bust 96, waist 78, hips 104”, then “make it made to measure”.",
};

/** The weight of each cloth in g/m², from the same catalogue. */
export const WEIGHT = {
  "caramel-cotton": 150, "cotton-chambray": 140, "cotton-drill": 260, "cotton-poplin": 115, "cotton-velvet": 280, "cupro-lining": 75, "embroidered-crepe": 300, "embroidered-silk": 150, "ember-twill": 230, "nylon-ripstop": 95,
  "oxblood-crepe": 240, "ponte-roma": 300, "printed-viscose": 120, "rigid-denim": 340, "silk-crepe-de-chine": 75, "stretch-denim": 300, "viscose-challis": 130, "wool-crepe": 240,
};

/** A plain "we don't make that", with what there is instead. `offer` runs if the visitor says yes. */
export const NOT_MADE = {
  children: `Sorry, there are no baby or children’s clothes here. ${RANGE}`,
  pets: `Sorry, there is nothing for pets here. ${RANGE}`,
  maternity: "Sorry, there is no maternity range here. The side lacing and waist tabs do let each piece out by up to 10 cm: ask “what if I gain 5 cm?” to see it.",
  men: "Sorry, there is no menswear range here, and the figure is a woman’s. The patterns are drafted from your own bust, waist and hip in cm, so you can still try: “bust 104, waist 90, hips 102”.",
  small: "Sorry, there are no {word} here. From this outfit’s own offcuts I can make small things, such as a tote, belt or scarf. Ask “what can I make from the leftovers?”.",
  shoes: `Sorry, there are no shoes here; the ones on the figure are only for show. ${RANGE}`,
  outerwear: "Sorry, there are no {word} here. The closest is the Overture jacket top, a high collar with broad shoulders. Say “try the Overture jacket top”.",
  notions: "Sorry, there are no {word} here, and The Remnant Room lists fabric only. A sewing shop can match them to your pattern.",
  dungarees: "Sorry, there are no {word} here. The closest is a top and trousers in one fabric, worn as a jumpsuit. Say “make it a jumpsuit”.",
  knitwear: "Sorry, there are no {word} here. The closest is a relaxed top such as the Beacon funnel top. Say “try the Beacon funnel top”.",
  underwear: `Sorry, there is no {word} here. ${RANGE}`,
  hats: `Sorry, there are no {word} here. ${RANGE}`,
  jewellery: `Sorry, there is no {word} here. ${RANGE}`,
  home: "Sorry, there is nothing for the home here. The Remnant Room sells fabric by the metre if you want to make it yourself.",
  other: `Sorry, that isn’t something this site offers. ${RANGE}`,
};

/** The prices with nothing chosen yet. */
export const PRICES_ALL = `A pattern in the marketplace costs £${Math.min(...prices)} to £${Math.max(...prices)}, as a demo licence with no real payment. Made to order, with the fabric and the making, a top comes to about £150.`;
export const PRICES = `${PRICES_ALL} Say “how much is the whole outfit?” for the one on the figure.`;

const span = (kind) => {
  const all = pieces.filter((p) => p.parts[0].kind === kind && METRES[p.id]).map((p) => METRES[p.id][0] + METRES[p.id][1]);
  return `${Math.round(Math.min(...all) * 10) / 10} to ${Math.round(Math.max(...all) * 10) / 10} m`;
};
/** The cloth with nothing chosen yet: what the marketplace's designs take, both sides. */
export const NEEDS = `With both sides counted, a top takes ${span("bodice")}, a pair of sleeves ${span("sleeve")}, a skirt ${span("skirt-base")} and shorts or trousers ${span("shorts-base")}.`;

/** The cloth in each of the studio's own pieces, in pounds: both sides, at the sample size (tests/prices.test.mjs measures it on the page). */
export const OWN_CLOTH = {
  "n-tee": 39.2, "n-waistcoat": 28, "n-mini": 33.6, "n-shorts": 56, "n-knee": 16.8, "n-midi": 28, "n-bermuda": 11.2, "n-trouser": 28, "n-wide": 44.8,
  "n-sleeves": 28, "n-elbow": 16.8, "n-bell": 28, "fit-mini-sleeves": 5.6,
};
