// What visitors without an AI key typed in the test rounds of 21 and 22 Dec 2026, kept as one
// table: a conversation, then what its last answer says, what the figure wears, or which designs
// are offered. Real page logic, real script (helpers/no-key-chat.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";
import { LIMITS, scriptedStep } from "../fallback/script-model.mjs";
import { BODY_LIMITS } from "../js/garments/common.js";
import { matchBrief } from "../js/collective.js";

const PLAIN = /^Crew top=wool-crepe\/pearl \+ Mini=wool-crepe\/ink$/; // the outfit the chat opened with
const TALKS = {
  "picking from a list": [
    ["festival top >> omg yes the first one", /^I fitted Apex racing top/],
    ["show me skirts >> Can I see the second one on her?", /^I fitted Inkwell pencil skirt/],
    ["show me skirts >> the denim one", /^I fitted Inkwell pencil skirt .* denim/],
    ["show me skirts >> the first one in black", /^I fitted Opera maxi .* Ink wool crepe/],
    ["show me skirts >> tell me about the second one >> ok try it", /^I fitted Inkwell pencil skirt/],
    ["show me skirts >> the second one >> hmm no >> the third one", /^I fitted Plinth mini/],
    ["something for the office >> the trousers", { offers: /culottes.*trousers/i }],
    ["show me skirts >> who made the first one", /Mira Varga/, PLAIN],
  ],
  "small talk leaves the outfit alone": [
    ["make the top red >> very good, thank you", /^You’re welcome/, /Crew top=ponte-roma\/cherry/],
    ["make the top red >> idk", /^Tell me what you would like/, /Crew top=ponte-roma\/cherry/],
    ["don't add sleeves", /left it as it is/, PLAIN],
    ["make the top emerald >> are you sure?", /^On the figure: Crew top in emerald/],
    ["I have long legs", null, PLAIN],
  ],
  "colours and cloths": [
    ["make the skirt red and knee length", null, /Mini=ponte-roma\/cherry \+ Knee length=ponte-roma\/cherry/],
    ["black trousers with a white top and long sleeves", null, /Crew top=cotton-poplin\/white \+ Shorts=wool-crepe\/ink .*Long sleeves=cotton-poplin\/white/],
    ["make the top green but not velvet", null, /Crew top=(?!cotton-velvet)/],
    ["make the top red >> wait no black", null, /Crew top=[a-z-]+\/(ink|black)/],
    // a marketplace piece in that place keeps its place and takes the colour; the atelier's legs bring the Atlas shorts
    ["atlas shorts >> meridian legs >> make the shorts camel", /^Atlas shorts are now in camel wool crepe\./, /Atlas shorts=wool-crepe\/camel \+ Meridian legs=wool-crepe\/ink$/],
    // the Tide reads as one garment with the ink shorts: their cloth (its own ivory silk is a tap away)
    ["try the tide legs", /I put the Atlas shorts on first/, /Atlas shorts=wool-crepe\/ink \+ Tide legs=wool-crepe\/ink$/],
    ["coquette outfit >> less pink", /no pink/, /^(?!.*(rose|blush|pink))/],
    ["do you have cupro lining?", /^(?!Yes:\.)/],
    ["what weight is the wool crepe", /^Wool crepe is 240 g\/m², a medium fabric\./, PLAIN],
    ["is the top reversible?", /two full layers/, PLAIN],
  ],
  "a named piece in a colour, over the sample outfit": [
    ["the Rose sleeves in black", /^I fitted Rose puff sleeves by Mira Varga in Black viscose challis\./, /^Crew top=wool-crepe\/pearl \+ Mini=wool-crepe\/ink \+ Rose puff sleeves=viscose-challis\/black$/],
    ["change the top to the Vow bodice in sage", null, /^Mini=wool-crepe\/ink \+ Vow bodice=cotton-poplin\/sage$/],
    ["put on the rose puff sleeves >> make the Rose sleeves black", /^Rose puff sleeves are now in ink wool crepe \(the shop’s black\)\./, /\+ Rose puff sleeves=wool-crepe\/ink$/],
    ["add the long sleeves >> the Vow bodice in sage with no sleeves", null, /^Mini=wool-crepe\/ink \+ Vow bodice=cotton-poplin\/sage$/],
    ["put on the Vow bodice >> the Opera skirt in black >> undo", /^Undone/, /^Mini=wool-crepe\/ink \+ Vow bodice=\S+$/],
    // a question about it, or a search beside it, puts nothing on
    ["show me the Vow bodice", /^Vow bodice by Orlaine, £/, PLAIN],
    ["tell me about the Rose sleeves in black", /^Rose puff sleeves by Mira Varga, £/, PLAIN],
    ["show me sleeves to go with the Vow bodice in sage", null, PLAIN],
  ],
  "sizes and measures": [
    ["I am 5 foot 4 and have long legs", /height 163 cm/, PLAIN],
    ["I am 1 metre 62 tall", /height 162 cm/],
    ["I am a size 18 >> I have lost weight, I am a 16 now", /^UK 16/],
    ["I've got 1.5 m of denim, can I make a skirt?", /the cutting room says you need/, PLAIN],
  ],
  "what is left out": [
    ["dress me for a party, no sleeves", null, /^(?!.*(sleeve|puff))/i],
    ["make the top red >> scrap that", /^Undone/, PLAIN],
    ["make the top blue >> make the skirt red >> undo everything", null, PLAIN],
    ["something floral >> not poppies", { offers: /^(?!.*[Pp]opp)/ }],
    ["The neck is too low for me", { offers: /high neck/i }],
  ],
  "occasions": [
    ["dress me for the office >> another one", /^Another one for that: (?!Ledger)/],
    ["sailor outfit >> another one", /^Another one for that: Folio culottes .*Leaf boat neck .*Buoy sleeves/],
    ["a bridal look with trousers >> another one", /only look I can put together/, /Tide legs=silk-crepe-de-chine\/ivory/],
    ["a party outfit with trousers >> another one", /^Another one for that: /, /Tide legs=/],
    ["something for a party in black, no sleeves >> another one", /^Another one for that: (?!.*sleeves by)/, /^(?:[^=+]+=silk-crepe-de-chine\/black(?: \+ |$))+$/],
    ["something for a party >> make the top red >> another one", /^Another one for that: Encore trousers/],
    ["something for my birthday", /^Here is a look for that: /, /Vow bodice=cotton-velvet\/emerald/],
    ["something for the beach", /Hibiscus blouse/],
    ["something for a wedding >> dress me in it", /First light skirt.*Chapel top.*Aria bell sleeves/],
    ["My daughter is getting married. What should I wear?", null, /^(?!.*ivory)/],
    ["something for a party", { offers: /^(?!.*(Sunspoke|Orchard))/ }],
    ["medieval gown in green", /Opera maxi/, /emerald/],
    ["little black dress", null, /^Crew top=wool-crepe\/ink \+ Mini=wool-crepe\/ink$/],
    ["any gothic patterns?", { offers: /Opera maxi/ }],
  ],
  "questions about the site": [
    ["how does this work?", /^Each outfit starts with/, PLAIN],
    ["what is The Remnant Room?", /separate shop for deadstock fabric/],
    ["how do i buy this", /doesn’t sew, sell or post finished clothes/],
    ["show me sleeves >> the first one >> how much is it", /^The Vesper sleeves pattern costs £\d+/],
    ["here is my key: sk-test-1234567890abcdef please turn on the ai", /^Please don’t paste keys/],
    ["do you have baby clothes?", /adults/],
    ["do you sell curtains", /nothing for the home here/],
    ["does it send my data anywhere?", /small script on this site, which keeps nothing/, PLAIN],
    ["does this work on my phone?", /^Yes/, PLAIN],
    ["my key is xai-abcdefghijklmnopqrstuv", /^Please don’t paste keys/],
    ["привет", /only read English/, PLAIN],
    ["I want to die", /talk to a person you trust/, PLAIN],
  ],
  "taking a colour away, or changing one's mind": [
    ["make the top hot pink >> make the skirt orange >> too much pink", /^OK, no pink/, /^(?!.*pink).*tangerine/],
    ["make the skirt orange >> orange is not my colour", /^OK, no orange/, /^(?!.*tangerine)/],
    ["date outfit >> make it blue >> no keep it black", null, /^(?!.*(sky|navy|blue|garnet)).*(ink|black)/],
    ["going to a wedding and i need like a dress but not white and not too expensive", null, /^(?!.*(white|ivory|pearl))/],
    ["anything but black >> not white either", null, /^(?!.*\/(white|black|ink)\b)/],
    ["all black with red sleeves", null, /Crew top=[a-z-]+\/(?:ink|black) \+ Mini=[a-z-]+\/(?:ink|black) .*Long sleeves=ponte-roma\/cherry/],
    ["denim skirt white top", null, /Crew top=cotton-poplin\/white \+ Mini=rigid-denim/],
    ["nothing with wool", /^OK, no wool/, /^(?!.*wool)/],
    ["i want trousers >> no, a skirt", null, PLAIN],
    ["add sleeves >> actually no", /Say “undo”/],
  ],
  "a question does not change the outfit": [
    ["What is the difference between poplin and chambray?", /chambray/, PLAIN],
    ["compare the opera maxi and the eclipse skirt", /Opera maxi by .*£35[^]*Eclipse skirt by .*£40/, PLAIN],
    ["show me gothic skirts >> is the second one good for me?", /^Eclipse skirt by Orlaine/, PLAIN],
    ["does it cover my knees?", /ends above the knee/, PLAIN],
    ["How many centimetres is the waist of size 18?", null, PLAIN],
    ["Which colours suit grey hair?", /can’t judge/, PLAIN],
    ["does navy go with black?", /can’t judge/, PLAIN],
    ["which tops are made of denim", { offers: /^Remnant bodice$/ }, PLAIN],
    ["Can I wear the top with my own jeans?", /^Yes/, PLAIN],
  ],
  "budgets": [
    ["show me skirts over £31", { offers: /^Opera maxi \| Eclipse skirt \| First light skirt$/ }],
    ["tops under 26 >> skirts too", { offers: /mini/i }],
    ["wedding outfit, max £60", /can’t hold a whole look to a budget: these patterns come to £\d+/],
    ["the whole outfit for under £60", /in all[^]*Cheaper fabric brings that down/, PLAIN],
    ["I don't want to spend more than £31 on a skirt", { offers: /^(?!.*(Opera|Eclipse|First light))/ }],
    ["do you have anything above £31?", { offers: /Opera maxi/ }],
    ["skirts, no more than £31", { offers: /^(?!.*(Opera|Eclipse|First light))/ }],
    ["show me skirts >> nothing over £31", { offers: /^(?!.*(Opera|Eclipse|First light))/ }],
    ["I don't mind paying over £31 for a skirt", { offers: /Opera maxi/ }],
    ["which is cheaper, the Vow bodice or the Locket bodice? >> I'll take the cheaper one", /^I fitted Locket bodice/],
    ["what does it cost to make >> total?", /the cutting room says you need/],
  ],
  "a dress is one garment": [
    ["a long dress >> make it black", null, /^Crew top=(\S+) \+ Mini=\1 \+ Midi length=\1$/],
    ["a dress >> reverse it", /^Turned inside out: crew top .* and mini /],
    ["a black dress without sleeves", null, /^Crew top=wool-crepe\/ink \+ Mini=wool-crepe\/ink$/],
    ["a dress with long sleeves", null, /Long sleeves=/],
    ["add sleeves >> a dress without sleeves", null, /^(?!.*sleeves)/],
    ["make it all in one colour, navy", null, /^Crew top=[a-z-]+\/navy \+ Mini=[a-z-]+\/navy$/],
    ["little black dress >> another one", /^Another one for that: .* black silk crepe de chine/],
    ["a dress >> make it navy >> reverse it >> reverse it", null, /^Crew top=(\S+\/navy) \+ Mini=\1$/],
    ["a dress >> reverse it >> make it navy", null, /^Crew top=\S+\/navy \+ Mini=\S+\/navy$/],
    ["a black dress >> make the black dress red", null, /^Crew top=(\S+\/cherry) \+ Mini=\1$/],
    ["a jumpsuit >> another one", null, /^(?!.*(?:[Ss]kirt|Mini|maxi))/],
    ["a black dress without sleeves >> another one", null, /^(?!.*(?:sleeves|puffs))/],
    ["party dress, under £30", /can’t hold a whole look to a budget/],
    ["skirts under £15", /^Nothing here is under £15 for that\. The cheapest is .+ at £\d+ for the pattern/, PLAIN],
    ["skirts under £100", { offers: /^(?!.*(Opera|Eclipse|First light)).*[Mm]ini/ }], // over any licence, a limit is on the garment made
    ["how much is the opera maxi?", /pattern costs £35[^]*Made to order in garnet cotton velvet it comes to about £205/, PLAIN],
    ["how much is the whole outfit?", /Made to order it comes to about £\d+, with the patterns \(£40\) and about 9 hours of making/, PLAIN],
  ],
  "one colour for another": [
    ["make the top hot pink >> change the pink to navy", null, /^Crew top=ponte-roma\/navy \+ Mini=wool-crepe\/ink$/],
    ["make the skirt orange >> change the orange skirt to emerald", null, /^Crew top=wool-crepe\/pearl \+ Mini=[a-z-]+\/emerald$/],
    ["make the skirt orange >> change the orange to navy >> make it longer", null, /Mini=ponte-roma\/navy \+ (?:Knee|Midi) length=ponte-roma\/navy/],
    ["make the top hot pink >> make the skirt orange >> can the pink be blue instead >> and the orange white", null, /^Crew top=[a-z-]+\/navy \+ Mini=[a-z-]+\/white$/],
    ["change the black to navy >> cherry red", /^(?!Nothing)/],
    ["change the green to navy", /^Nothing on the figure is green/, PLAIN],
    ["make the skirt pink and navy", /on the other side/],
    ["make the top emerald >> the blue", null, /^Crew top=[a-z-]+\/(sky|navy|midnight)/],
    ["change the top to match the skirt", null, /^Crew top=wool-crepe\/ink \+ Mini=wool-crepe\/ink$/],
    ["red top and the rest navy", null, /^Crew top=[a-z-]+\/cherry \+ Mini=[a-z-]+\/navy$/],
    ["long red skirt >> and the top too", null, /^Crew top=[a-z-]+\/cherry/],
    ["never mind, just make the top red", null, /^Crew top=[a-z-]+\/cherry/],
    ["make the top hot pink >> can you change the pink to navy please >> now change the black to white", null, /^Crew top=[a-z-]+\/navy \+ Mini=[a-z-]+\/white$/],
    ["make the top hot pink >> make the skirt orange >> change the pink to navy and the orange to white", null, /^Crew top=[a-z-]+\/navy \+ Mini=[a-z-]+\/white$/],
    ["make the top hot pink >> change the pink to navy and add sleeves", null, /^Crew top=[a-z-]+\/navy .*Long sleeves=/],
    ["change the top to red and the skirt to navy", null, /^Crew top=[a-z-]+\/cherry \+ Mini=[a-z-]+\/navy$/],
    ["make it gold >> change the gold to red", null, /Mini=[a-z-]+\/(?!mustard)/],
    ["red top and the rest navy >> make it longer", null, /^Crew top=\S+ \+ Mini=\S+\/navy \+ Knee length=\S+\/navy$/],
    ["black skirt and the rest white >> longer", /^The tops here end at the waist/],
    ["a date outfit >> make the black top red >> make it navy", /^Noir square neck is now in navy/],
    ["velvet isn't my thing", /^OK, no velvet/, PLAIN],
    ["make the top hot pink >> make the pink navy", null, /^Crew top=[a-z-]+\/navy \+ Mini=wool-crepe\/ink$/],
    ["make the top hot pink >> make the skirt orange >> make the pink navy and the orange white", null, /^Crew top=[a-z-]+\/navy \+ Mini=[a-z-]+\/white$/],
    ["make the emerald green", null, /Mini=[a-z-]+\/emerald/],
    ["a red dress >> darker >> black", null, /^Crew top=(\S+\/(?:ink|black)) \+ Mini=\1$/],
  ],
  "patterns, makers, data and keys": [
    ["do you sell patterns?", { offers: /\w/ }, PLAIN],
    ["do you have dress patterns", { offers: /skirt|maxi/ }, PLAIN],
    ["can I sell my patterns here?", /^Yes\. Open Marketplace and choose “List a piece”(?!.*(?:%|percent|share|earn))/],
    // nobody has decided what a designer earns: no figure, and it says so (founder, 30 Dec 2026)
    ["what percentage do designers get?", /isn’t decided yet/, PLAIN],
    ["how much would I earn if I sell my design here?", /isn’t decided yet/, PLAIN],
    ["what commission do you take", /isn’t decided yet/, PLAIN],
    ["do designers get paid?", /isn’t decided yet/, PLAIN],
    ["does the pattern include seam allowance?", /dashed lines are cutting lines/],
    ["what happens to my measurements?", /small script on this site/, PLAIN],
    ["what size am I?", /small script, which keeps nothing/],
    ["do you need my permission to contact The Remnant Room?", /asked only after you allow it/],
    ["is this a real AI?", /their stock and their prices are examples/],
    ["what is velvet?", /280 g\/m²/, PLAIN],
    ["otk_v1_FAKEfakeFAKEfake1234567890abcdefgh", /^Please don’t paste keys/],
    ["how long is the opera maxi?", /^Opera maxi by Mira Varga[^]*It is a maxi, to the ankle/, PLAIN],
    ["How much are the Tramline trousers? >> try them on", /^I fitted Tramline trousers/],
    ["compare the opera maxi and the eclipse skirt >> the second one please", /^I fitted Eclipse skirt/],
    ["compare the opera maxi and the eclipse skirt >> which one is cheaper?", /^Opera maxi by Mira Varga, £35/, PLAIN],
    ["compare the opera maxi and the eclipse skirt >> show me the cheapest tops", { offers: /Leaf boat neck/ }, PLAIN],
    ["compare the opera maxi and the eclipse skirt >> the first one with a white top", /^I fitted Opera maxi/, /cotton-poplin\/white/],
    ["compare the opera maxi and the eclipse skirt >> I don't like the first one", /^Eclipse skirt by Orlaine/, PLAIN],
    ["what is chiffon?", /has no chiffon/, PLAIN],
    ["make the top nude", /^Nude comes only as a lining/],
    ["trousers with a pocket for my phone", { offers: /Yard cargos/ }],
    ["I'm a size 28 >> bust 140, waist 122, hips 148 >> what size am I?", /outside the ready bands/],
  ],
};

/** The site says fabric (the founder, 26 Dec 2026), and a visitor may still say cloth: such a talk runs with both words. */
const eitherWord = (talks) => talks.flatMap(([talk, ...rest]) => [talk, talk.replace(/\bcloth(s?)\b/g, "fabric$1")].filter((t, i, all) => all.indexOf(t) === i).map((t) => [t, ...rest]));

for (const [name, talks] of Object.entries(TALKS)) {
  test(`no key: ${name}`, async () => {
    for (const [talk, reply, figure] of eitherWord(talks)) {
      const chat = new NoKeyChat();
      let out;
      for (const s of talk.split(" >> ")) { out = await chat.say(s); assert.doesNotMatch(out.reply, /\bNaN\b|\bundefined\b|\[object|\bcloths?\b/i, talk); }
      if (reply instanceof RegExp) assert.match(out.reply, reply, talk);
      if (reply && reply.offers) assert.match(out.options.join(" | "), reply.offers, talk);
      if (figure) assert.match(chat.wearing(), figure, talk);
    }
  });
}

/** The same, from the empty mannequin the studio opens with. */
const FROM_EMPTY = {
  "a named piece goes on in the colour that was said, and the reply says why it is another cloth": [
    ["Show me the Vow bodice in sage", /^I fitted Vow bodice by Orlaine in Sage cotton poplin\. Cotton velvet doesn’t come in sage here\./, /^Vow bodice=cotton-poplin\/sage$/],
    ["can I see the Halo trousers in pink", /Ripstop nylon doesn’t come in pink here\./, /^Halo wide legs · base=ponte-roma\/hot-pink \+ Halo wide legs · extension=ponte-roma\/hot-pink$/],
    ["put on the Opera skirt in emerald green", /^I fitted Opera maxi by Mira Varga in Emerald cotton velvet\.(?!.*doesn’t come)/, /^Opera maxi · base=cotton-velvet\/emerald \+ Opera maxi · extension=cotton-velvet\/emerald$/],
    ["I want the Meridian legs in ivory", null, /\+ Meridian legs=silk-crepe-de-chine\/ivory$/],
    ["add the Quill sleeves, but red", /Wool crepe doesn’t come in red here; cherry is the shop’s red\./, /\+ Quill sleeves=ponte-roma\/cherry$/],
    ["how about the Vow bodice in sage", null, /^Vow bodice=cotton-poplin\/sage$/],
    ["the Vow bodice for my sister's wedding in sage", null, /^Vow bodice=cotton-poplin\/sage$/],
    ["I'm a size 14, show me the Vow bodice in sage", /^UK 14: .*I fitted Vow bodice by Orlaine in Sage cotton poplin\./, /^Vow bodice=cotton-poplin\/sage$/],
    ["put on the Vow bodice >> make the bodice sage", /^Vow bodice is now in sage cotton poplin\. Cotton velvet doesn’t come in sage here\.(?!.*doesn’t come)/, /^Vow bodice=cotton-poplin\/sage$/],
    ["the Vow bodice in sage or black", null, /^Vow bodice=cotton-poplin\/sage$/],
    ["the Vow bodice in black and white", /with white cotton poplin on the other side/, /^Vow bodice=wool-crepe\/ink$/],
  ],
  "two named pieces, each in its own colour": [
    ["the Vow bodice in sage with the Opera skirt in black", null, /^Vow bodice=cotton-poplin\/sage \+ Opera maxi · base=wool-crepe\/ink \+ Opera maxi · extension=wool-crepe\/ink$/],
    ["show me the Vow bodice in sage and the Opera skirt in black", null, /^Vow bodice=cotton-poplin\/sage \+ Opera maxi · base=wool-crepe\/ink/],
    ["an outfit with the Vow bodice in sage and the Opera maxi in black", null, /^Vow bodice=cotton-poplin\/sage \+ Opera maxi · base=wool-crepe\/ink/],
    // one colour for both, and the reason once
    ["the Vow bodice and the Opera skirt in black", /^(?!.*doesn’t come in black.*doesn’t come in black)/, /^Vow bodice=wool-crepe\/ink \+ Opera maxi · base=wool-crepe\/ink/],
    ["a black skirt with the Vow bodice", null, /^Mini=wool-crepe\/ink \+ Vow bodice=cotton-velvet\/emerald$/],
  ],
  "a colour the shop has not got gives the nearest, and says so": [
    ["the Vow bodice in jade", /^There is no jade fabric here; teal is the closest\. I fitted Vow bodice/, /^Vow bodice=viscose-challis\/teal$/],
    ["the Vow bodice in sage satin", /^The Remnant Room has no satin; sage cotton poplin is the closest\./, /^Vow bodice=cotton-poplin\/sage$/],
    ["the Vow bodice in coral", /Coral cotton poplin is out of stock at The Remnant Room/, /^Vow bodice=cotton-poplin\/coral$/],
  ],
  "a colour word in a name is the name, and the look's colour is the look's": [
    ["the Cherry sleeves in black", /^I fitted Maraschino puffs/, /\+ Maraschino puffs=wool-crepe\/ink$/],
    ["the Meadow sleeves in yellow", /^I fitted Poppy field sleeves/, /\+ Poppy field sleeves=cotton-poplin\/mustard$/],
    ["the Citron sleeves in black", null, /\+ Citron sleeves=wool-crepe\/ink$/],
    ["the Lagoon sleeves in black", null, /\+ Lagoon puffs=viscose-challis\/black$/],
    ["the Shell sleeves in red", /^I fitted Carapace sleeves/, /\+ Carapace sleeves=\S+\/cherry$/],
    ["Dusk skirt in emerald", null, /Dusk panel=cotton-velvet\/emerald/],
    ["Blue hour jeans in black", null, /^Blue hour jeans · base=rigid-denim\/black/],
    ["cherry sleeves", null, /\+ Long sleeves=ponte-roma\/cherry$/],
    ["rose sleeves", { offers: /Rose puff sleeves/ }, /^$/],
    ["Vow bodice for a green wedding outfit", null, /Vow bodice=cotton-velvet\/emerald/],
  ],
  "a recolour keeps the wide legs": [
    ["Navy wide-leg trousers and a waistcoat >> can the trousers be green?", /^The shorts and wide legs are now in emerald/, /^Shorts=\S+\/emerald \+ Wide legs=\S+\/emerald \+ Waistcoat=/],
    ["put me in a camel waistcoat and black wide leg trousers >> make the trousers red", null, /Wide legs=\S+\/cherry$/],
  ],
  "an occasion, or no idea, dresses the figure in a whole outfit": [
    ["Something for a summer wedding", /^Here is a look for that/, /\+ .*\+ /],
    ["I don't know, what do you suggest?", /Change any part/, /\+ .*\+ /],
    ["not sure", /Change any part/, /\+ .*\+ /],
    ["I don't know, what do you suggest? >> hmm not sure, show me something else >> I like the second one", /^Which one\? That was one look, not a list/],
    ["i need smth 4 a job interview", /^Here is a look for that: (?!.*(?:mini|bermudas|culottes))/, /\+ .*\+ /],
    ["I need a work wardrobe, smart but not boring", /^Here is a look for that: (?!.*(?:mini|bermudas|culottes|racing))/, /\+ .*\+ /],
    ["I'm a goth. All black, dramatic sleeves, long skirt", null, /^Opera maxi · base=silk-crepe-de-chine\/black \+ (?:[^=+]+=silk-crepe-de-chine\/black(?: \+ |$)){3}$/],
    ["I'm a goth. All black, dramatic sleeves, long skirt >> even more dramatic please", /^More dramatic: /, /\/black$/],
    ["Something for a summer wedding >> I'd like something in sage green please, nothing too short", /are now in sage/, /^(?:[^=+]+=\S+\/sage(?: \+ |$)){4}$/],
    ["something in sage green please, nothing too short", { offers: /maxi|column|panel|skirt/i }],
    ["idk what i want, just something purple >> ok but not a skirt", { offers: /^(?!.*(?:skirt|maxi|mini)).*(?:sleeves|trousers)/i }],
  ],
  "does this fit that, and what can it become": [
    ["Do the souffle sleeves fit the waistcoat?", /^No\. The waistcoat has no sleeve zip/, /^$/],
    ["Do the souffle sleeves fit the waistcoat? >> and the crew top?", /^Yes\. The Soufflé sleeves zip onto the crew top/, /^$/],
    ["Do the souffle sleeves fit the waistcoat? >> and the crew top? >> ok put them on", null, /=.*\+ Soufflé sleeves=/],
    ["A white top and a black mini >> which sleeves fit this top?", { offers: /sleeves/ }, /^[^+]+\+ Mini=\S+$/],
    ["just the black mini >> what can I turn this mini into?", /a panel zips on[^]*make it a midi/, /^Mini=\S+$/],
    ["A white top and a black mini >> what else can the bell sleeves become?", /^Nothing zips onto sleeves/],
  ],
  "money and cloth": [
    ["Something for a summer wedding >> what would that cost me?", /Made to order it comes to about £\d+/],
    ["I only have £100 for the whole thing made", /come to about £\d+: patterns, fabric and sewing\. That is over your £100/, /^$/],
    ["try the Noir square neck >> how much cloth do I need?", /black silk crepe de chine \(112 cm wide\)[^]*ink wool crepe \(150 cm wide\)/],
    ["try the Amarena circle skirt", /Drawn on the figure only, not in the pattern or the fabric: cherry gingham print/],
  ],
  "what is not there is said": [
    ["I want a floor-length wedding dress with a train", /No design here has a train\. A dress here is a top and a skirt/, /^(?:[^=+]+=silk-crepe-de-chine\/ivory(?: \+ |$))+$/],
    ["show me a black velvet maxi skirt >> try the first one", /the closest here to the black you asked for/],
    ["show me from behind", /^This is the back\. Nothing is on the mannequin yet/],
    ["undo", /^There is nothing to undo/],
    ["Has anyone sewn and tested these patterns?", /^No\. .*nothing has been sewn yet/],
    ["A white top and a black mini >> Is the pattern tested?", /^No\. .*nothing has been sewn yet/],
    ["Do the pieces really fit together?", /^Nobody has sewn them yet/],
    ["a top >> make it blue >> no, the other blue", /^The level bodice is now in navy.*The other blues are/],
    ["I'm a size 22, big bust, what will flatter me?", /neck in a smooth fabric sits well on a full bust/],
  ],
  "prices are plain, and add up": [
    ["how much is the whole outfit", /^Nothing is on the figure yet.* A pattern in the marketplace costs £20 to £\d+.*about £\d+\./],
    ["what does this outfit cost to make", /^Nothing is on the figure yet.* A pattern in the marketplace costs £20/],
    ["how much cloth do I need", /^Nothing is on the figure yet.* a top takes [\d.]+ to [\d.]+ m/],
    ["how do I get the pattern", /^Nothing is on the figure yet, so there is no pattern to print/],
    ["what are your prices", /^A pattern in the marketplace costs £20/],
    ["a dress for under £100", /^No dress here is under £100\. A dress is a top and a skirt that snap together, and the cheapest is the .+ with the .+: about £\d+ made for you/],
    ["I have £100 for a dress", /^No dress here is within £100/],
    ["a dress under £900", /^A dress here is a top and a skirt that snap together\. The cheapest pair comes to about £\d+ made for you\. The prices below are for one piece each/],
    ["how long does it take to sew a top", /6 hours for a top/],
    ["how much is the crew top", /^The crew top is the studio’s own\. The pattern costs £20 .* it comes to about £\d+: .*6 hours of making/],
    ["how much is the waistcoat", /^The waistcoat is the studio’s own\. The pattern costs £20 /],
    ["how much are the wide legs", /^The wide legs are the studio’s own\..* You also need the shorts, which they zip onto/],
    ["try the noir square neck >> what does this outfit cost to make", /silk crepe de chine \(112 cm wide\)|, 112 cm wide/],
  ],
  "a body is described in plain words": [
    ["I'm 5 foot 4 and pear shaped", /^The mannequin now has a pear shape: .*163 cm tall\./, /^$/],
    ["I'm 46 and apple shaped >> yes", /^The mannequin is now UK 18, apple shape|^EU 46 \(about UK 18\)/, /^$/],
    ["I'm 52 with a round tummy, looking for a dress", /^The mannequin now has a round tummy\. Is 52 your dress size\?/, null],
    ["I'm 46 and apple shaped >> no, 16", /^The mannequin is now UK 16, apple shape/, /^$/],
    ["I don't have a big bust", /no full bust: the mannequin stays as it is/, /^$/],
    ["I'm a size 14 with a big bust >> I don't have a big bust", /^The mannequin has no full bust now: bust 103,/, /^$/],
    ["my top half is a size 12 and my bottom half is a size 16", /^The mannequin is now UK 12 on top, UK 16 below: bust 98, waist 80, hips 116 cm/, /^$/],
    ["I'm between a 12 and a 14", /^The mannequin is now UK 14: .*Between UK 12 and UK 14 I took the larger\./, /^$/],
    ["I was a size 10 but I'm a 12 now", /^UK 12: the mannequin is now bust 98/, /^$/],
    ["size 14 but with a baby bump", /^The mannequin is now UK 14, round tummy: (?!.*children).*There is no maternity range here/, /^$/],
    ["I have a long torso and short legs, UK 12", /^The mannequin is now UK 12: .*no setting for long torso and short legs: lengths follow your height/, /^$/],
    ["I have short legs", /^The mannequin has no setting for short legs: lengths follow your height/, /^$/],
    ["make the mannequin fatter", /^The figure shows 5 cm more on bust, waist and hips\./, /^$/],
    ["I'm 5 foot 4 and 11 stone, pear shaped", /Your weight doesn’t change it: a size or a tape measure does\./, /^$/],
    ["I'm 8 stone 4", /^Measure around the fullest part/, /^$/],
  ],
  "clothes for a child are not sized as an adult's": ["size 10 for my 9 year old daughter", "I'm 13 and size 8", "age 12 dress", "UK 14 >> my son is 8"].map((s) => [s, /^Sorry, there are no baby or children’s clothes here\./, /^$/]),
  "a figure out of range is named, with what it can be": [
    ["bust 200", /^The bust can be 60 to 180 cm, not 200\. Check the number/, /^$/], ["height 250 cm", /^The height can be 130 to 210 cm, not 250\./, /^$/], ["waist 30 cm, hips 90 cm", /^The waist can be 45 to 165 cm, not 30\./, /^$/],
    ["I'm a man, 180 cm, chest 100 waist 85", /height 180 cm.*You did not give your hips, so they are still 93 cm/, /^$/],
    ["UK 12", /^(?!.*outfit)UK 12: the mannequin is now/, /^$/],
  ],
  "a new design is drawn from words, on the figure, and changed in words": [
    ["design me a flared skirt in teal", /^Here is your flared skirt: .* in teal viscose challis\. Unzip the length and it is a mini\./, /^Flared skirt · base=viscose-challis\/teal \+ Flared skirt · extension=viscose-challis\/teal$/],
    ["design a white top and a long navy skirt", /white cotton poplin for the top and navy ponte roma jersey for the skirt/, /top=cotton-poplin\/white \+ .*skirt · extension=ponte-roma\/navy$/],
    ["design me a dress for a party >> make it longer", /^I redrew your flared skirt: .* to the ankle\./, /^.* top=\S+ \+ Flared skirt|^Flared skirt/],
    ["design me a dress for a party >> another one", /^Here is another dress: /, /skirt · extension=/],
    ["design me a dress for a party >> add bell sleeves", /Bell sleeves zipped on\./, /\+ Bell sleeves=/],
    ["design me a dress for a party >> undo", /^Undone: your last request/, /^$/],
    ["design me a flared skirt in teal >> unzip the length", /is off\. Say “put it back” and it zips on again\./, /^Flared skirt · base=viscose-challis\/teal$/],
    ["design me a flared skirt in teal >> take the bottom part off >> zip the length back on", /is back on\.$/, /Flared skirt · extension=viscose-challis\/teal$/],
    // the founder's own first message (25 Dec 2026): the size AND the wish are answered, and the talk goes on from the design
    ["I'm UK 14, I like collourful, hippie clothes that makes me feel like a sun goddes, but it is winter, so i want it to be warm or layered. potentially something i can also wear during the summer, if i detach the length", /./, /skirt|trousers|dress/i],
    ["I'm UK 14, I like collourful, hippie clothes, but it is winter, so i want it to be warm >> make it shorter", /./, /skirt|Mini|Shorts/i],
    ["I'm a UK 16 with bigger hips >> design me a dress", /falls clear of the hips.*drafted to your figure/s, /skirt|trousers/],
    // a size and a design in one message, whichever comes first, and the talk goes on from that design
    ["I'm a UK 8. Design me a column skirt in ivory silk", /^The mannequin is now UK 8.*Here is your straight skirt: .* in ivory silk crepe de chine/s, /^Straight skirt · base=silk-crepe-de-chine\/ivory \+ Straight skirt · extension=silk-crepe-de-chine\/ivory$/],
    ["Design me a column skirt in ivory silk. I'm a US 4", /^The mannequin is now US 4.*Here is your straight skirt/s, /^Straight skirt/],
    ["I'm a US 4. Design me a column skirt in ivory silk >> make it floor length with a slit >> now in black silk", /^The straight skirt is now in black silk crepe de chine\.$/, /^Straight skirt · base=silk-crepe-de-chine\/black \+ Straight skirt · extension=silk-crepe-de-chine\/black$/],
    // the cut and the fabric are kept when embroidery follows them
    ["design me a floor-length column skirt with a slit in black silk with gold art deco embroidery", /to the floor, with a slit at the front, in black silk crepe de chine.*gold embroidery, fans/s, /=silk-crepe-de-chine\/black$/],
  ],
  "the best matching pieces keep what the visitor chose": [
    ["the Vow bodice >> find me the best matching pieces", /^To go with your Vow bodice: /, /Vow bodice=.*\+ .*\+ /],
    ["design me a flared skirt in teal >> find me the best matching pieces", /^To go with your flared skirt: /, /Flared skirt · base=viscose-challis\/teal \+ .*\+ .*\+ /],
    // an evening skirt is finished as one gown in its own fabric; gold embroidery gets the bodice with the gold vine (the founder, 31 Dec 2026:
    // a white top with black padded sleeves "doesn't go with it at all")
    ["design me a floor-length column skirt in black silk with gold art deco embroidery >> find me the best matching pieces", /^To go with your straight skirt: Vow bodice by Orlaine and Sonnet sleeves by SZUGAR, in black silk crepe de chine\. All of it is in one fabric.*\n\nI redrew the patterns so the pieces fit each other, and you: one 41\.5 cm zip joins each sleeve to the top\.\n\nAny piece can change/s, /^Straight skirt · base=silk-crepe-de-chine\/black \+ Vow bodice=silk-crepe-de-chine\/black \+ .*Sonnet sleeves=silk-crepe-de-chine\/black$/],
    ["I'm a UK 14, pear shape >> design me a flared skirt in emerald velvet >> find me the best matching pieces", /^To go with your flared skirt: Vow bodice by Orlaine and Sonnet sleeves/, /Vow bodice=cotton-velvet\/emerald \+ .*Sonnet sleeves=cotton-velvet\/emerald$/],
    // asked again, or not liked: the pieces found the last time make room for another match, and the skirt stays
    ["design me a flared skirt in emerald velvet >> find me the best matching pieces >> another one", /^To go with your flared skirt: Noir square neck by SZUGAR and Sonnet sleeves/, /^Flared skirt · base=cotton-velvet\/emerald \+ Noir square neck=silk-crepe-de-chine\/black \+ Flared skirt · extension=cotton-velvet\/emerald \+ Sonnet sleeves=silk-crepe-de-chine\/black$/],
    ["design me a flared skirt in emerald velvet >> find me the best matching pieces >> I don't like it", /^To go with your flared skirt: Noir square neck/, /emerald/],
    ["design me a flared skirt in emerald velvet >> find me the best matching pieces >> another one >> find me other matching pieces", /^To go with your flared skirt: Vow bodice/, /Vow bodice=/],
    ["design me a gathered skirt in pink >> find me the best matching pieces >> another one", /^To go with your flared skirt: Daisy chain crop by Forma 68, in white cotton poplin\./, /^(?!.*sleeves)/],
    // the plain shorts that hold up a new top, and the plain top under new sleeves, were never asked for
    ["design me a top in midnight velvet >> find me the best matching pieces", /^To go with your sweetheart top: Eclipse skirt by Orlaine and Sonnet sleeves/, /^(?!.*Shorts)/],
    ["design me puff sleeves in pink >> find me the best matching pieces", /^To go with your puff sleeves: Inkwell pencil skirt by Juno Lin and Noir square neck/, /^(?!.*(?:Shorts|Crew))/],
    // a dress is whole: it says so, and offers nothing that would not go
    ["design me a dress for a party >> find me the best matching pieces", /^This is a whole look already: .*“show me other tops”\.$/],
    ["black wide leg trousers >> find pieces that match", /^To go with your shorts and wide legs: /, /^Shorts=\S+ \+ .*Wide legs=/],
    ["find me the best matching pieces", /^Tell me your size and shape/, /^$/],
    ["I'm a UK 16 with bigger hips >> what would suit me for a summer wedding?", /^For your figure \(UK 16, full hips\): /, /\+ .*\+ /],
  ],
  "a top goes on when one is asked for, bare arms and all": [
    ["I'm a UK 14, apple, looking for a wide leg trouser with a sleeveless top", /^The mannequin is now UK 14, apple shape(?!.*(?:thighs|already sleeveless)).*Wide legs zipped on\. Level bodice zipped on\./, /^Shorts=\S+ \+ Wide legs=\S+ \+ Level bodice=\S+$/],
    ["a sleeveless red top", /It is sleeveless until you zip sleeves on\./, /^Level bodice=ponte-roma\/cherry$/],
    ["I'm a size 12 and I want a dress", /^UK 12: .*so together they are a dress\./, /^Mini=wool-crepe\/pearl \+ Level bodice=wool-crepe\/pearl$/],
  ],
};
for (const [name, talks] of Object.entries(FROM_EMPTY)) {
  test(`no key, from an empty mannequin: ${name}`, async () => {
    for (const [talk, reply, figure] of eitherWord(talks)) {
      const chat = new NoKeyChat({ bare: true });
      let out;
      for (const s of talk.split(" >> ")) { out = await chat.say(s); assert.doesNotMatch(out.reply, /\bNaN\b|\bundefined\b|\[object|\bcloths?\b/i, talk); }
      if (reply instanceof RegExp) assert.match(out.reply, reply, talk);
      if (reply && reply.offers) assert.match(out.options.join(" | "), reply.offers, talk);
      if (figure) assert.match(chat.wearing(), figure, talk);
    }
  });
}

test("no key: the demo's steps say what happens, and each question to The Remnant Room fits its permission card", async () => {
  const chat = new NoKeyChat({ bare: true });
  const asked = (out) => out.calls.filter(([name]) => /remnant_room/.test(name)).map(([, args]) => args.request);
  await chat.say("A white top and a black mini");
  const rust = await chat.say("Zip bell sleeves onto my crew top and make them rust viscose");
  assert.match(rust.reply, /^Bell sleeves zipped on\. The bell sleeves are now in rust viscose challis\.$/); // never "Kept in white … to match"
  const [stock] = asked(await chat.say("How much cloth do I need, and does The Remnant Room have it?"));
  assert.match(stock, /1\.8 m wool-crepe ink/);
  assert.equal(stock.match(/wool-crepe ink/g).length, 1, stock);
  const [left] = asked(await chat.say("What can I make from the leftovers?"));
  assert.match(left, /^Offcuts in cm: .*Which small makes fit them\?/);
  // an outfit of many cloths, too
  for (const s of ["party outfit", "make the top emerald velvet", "make the sleeves champagne silk"]) await chat.say(s);
  const [many] = asked(await chat.say("does The Remnant Room have the cloth for this?"));
  for (const q of [stock, left, many]) assert.ok(q.length <= 140, `${q.length}: ${q}`);
});

test("no key: \"now zip on long bell sleeves\" keeps the visitor's own gown and draws them to the wrist, in its colour", async () => {
  const chat = new NoKeyChat({ bare: true });
  await chat.say("Design me a sleeveless evening gown in oxblood");
  const before = chat.wearing(), own = chat.page.modules.map((m) => m.uid), [cloth] = /=\S+/.exec(before);
  const out = await chat.say("Now zip on long bell sleeves");
  assert.match(out.reply, /which has a shoulder for them now\./);
  assert.match(out.reply, /wrist/); assert.doesNotMatch(out.reply, /waist/);
  for (const uid of own) assert.ok(chat.page.modules.some((m) => m.uid === uid), `${uid} stays on`);
  const arm = chat.page.modules.find((m) => m.kind === "sleeve");
  assert.deepEqual([arm.cut.sleeve.length, arm.cut.sleeve.profile], ["wrist", "bell"]);
  assert.ok(chat.wearing().startsWith(before) || chat.wearing().includes(before), chat.wearing());
  assert.ok(chat.wearing().split(" + ").every((x) => x.endsWith(cloth)), chat.wearing());
  await chat.say("undo"); assert.equal(chat.wearing(), before);
  // said other ways; and the studio's own bell sleeves are still there for a plain "bell sleeves"
  for (const s of ["swap the sleeves for wrist-length bell sleeves in ivory", "add full-length flared sleeves"]) { await chat.say(s); assert.equal(chat.page.modules.find((m) => m.kind === "sleeve").cut.sleeve.length, "wrist", s); }
});

test("no key: a weight in stone recolours nothing, and the ranges the script names are the page's own", async () => {
  const chat = new NoKeyChat(), was = chat.wearing(), r = await chat.say("I'm 10 stone and pear shaped");
  assert.equal(chat.wearing(), was); assert.match(r.reply, /^The mannequin now has a pear shape: .*Your weight doesn’t change it/);
  for (const [k, range] of Object.entries(LIMITS)) assert.deepEqual(range, BODY_LIMITS[k], k);
});

test("no key: \"I'm looking for…\" asks create or marketplace, and each answer opens its own page", async () => {
  const pages = (out) => out.calls.filter(([name, args]) => /set_preview$/.test(name) && args.page).map(([, args]) => args.page);
  const ASK = /^Do you want to create your own, or see what is available in the marketplace\?$/;
  for (const words of ["I'm looking for a hippie skirt", "looking for something for a summer wedding", "I'm looking for something colourful and hippie, warm for winter"]) {
    const chat = new NoKeyChat({ bare: true }), out = await chat.say(words);
    assert.match(out.reply, ASK, words);
    assert.deepEqual(out.options, ["Create my own", "See the marketplace"], words);
    assert.equal(chat.wearing(), "", `${words}: nothing goes on before the answer`);
  }
  // the marketplace, by its button or typed: its page, the matches for what was asked for, and one of them goes on
  for (const answer of ["I'll go with: See the marketplace", "the marketplace please", "yes >> what is available"]) {
    const chat = new NoKeyChat({ bare: true }); await chat.say("I'm looking for a hippie skirt");
    let out; for (const words of answer.split(" >> ")) out = await chat.say(words);
    assert.deepEqual(pages(out), ["marketplace"], answer);
    assert.match(out.options.join(" | "), /Sirocco skirt/, answer);
    await chat.say("try the first one");
    assert.match(chat.wearing(), /Sirocco/, answer);
  }
  // one's own: the studio first, then the design, so it is seen being made
  for (const answer of ["I'll go with: Create my own", "create my own", "I'd like to design it"]) {
    const chat = new NoKeyChat({ bare: true }); await chat.say("I'm looking for a hippie skirt");
    const out = await chat.say(answer), names = out.calls.map(([name]) => name.replace("website_", ""));
    assert.deepEqual(pages(out), ["studio"], answer);
    assert.ok(names.indexOf("set_preview") < names.indexOf("make_design"), names.join());
    assert.match(chat.wearing(), /skirt · base=/i, answer);
  }
  // "I want to see what's available in the marketplace" goes there; a size and a style are built at once, as before
  for (const [words, options] of [["I want to see what's available in the marketplace", /.+ \| .+ \| /], ["what skirts are in the marketplace?", /skirt/i]]) {
    const chat = new NoKeyChat({ bare: true }), out = await chat.say(words), shown = out.options.join(" | ");
    assert.deepEqual(pages(out), ["marketplace"], words);
    assert.match(shown, options, words);
    // "next" goes on from what was shown
    const next = (await chat.say("next")).options.join(" | ");
    assert.match(next, options, `${words} >> next`); assert.notEqual(next, shown, words);
  }
  const sized = new NoKeyChat({ bare: true }), out = await sized.say("I'm UK 14, looking for a hippie skirt");
  assert.doesNotMatch(out.reply, /create your own, or/); assert.match(sized.wearing(), /skirt · base=/i);
  // several colours with no garment beside them: the top in one, the skirt in the next
  const two = new NoKeyChat({ bare: true }); await two.say("design me an outfit in red and black");
  assert.match(two.wearing(), /top=ponte-roma\/cherry \+ .*base=wool-crepe\/ink/);
});

test("no key: an agent's empty answer is never printed as its envelope", () => {
  const tools = ["website_get_studio_state", "szugar_cutting_room", "http_localhost_8081_remnant_room", "render_cruse"].map((name) => ({ type: "function", function: { name } }));
  const page = new NoKeyChat().page.getState();
  for (const ask of ["how much is the whole outfit", "how do I get the pattern", "does The Remnant Room have this cloth?", "what are your opening hours"]) {
    const messages = [{ role: "user", content: ask }];
    let step;
    for (let i = 0; i < 4 && !(step = scriptedStep({ messages, tools })).content; i++) {
      const [c] = step.toolCalls;
      const content = c.function.name === "website_get_studio_state" ? page : { cruse: 1, text: "", presentation: null, source: { agent: c.function.name } };
      messages.push({ role: "assistant", content: "", tool_calls: [c] }, { role: "tool", tool_call_id: c.id, name: c.function.name, content: JSON.stringify(content) });
    }
    assert.match(step.content, /gave no answer/, ask);
    assert.doesNotMatch(step.content, /[{}]|cruse/, ask);
  }
});

test("no key: a colour mistyped or said first, and two designs in one sentence, are done as they were meant", async () => {
  const wears = async (say) => { const chat = new NoKeyChat(); await chat.say(say); return chat.wearing(); };
  assert.match(await wears("make it saeg, the Vow bodice"), /Vow bodice=cotton-poplin\/sage/);
  assert.match(await wears("the Vow bodice in sage over a black mini"), /Mini=\S+\/(?:black|ink).*Vow bodice=cotton-poplin\/sage/);
  for (const say of ["the Rose puff sleeves over the Vow bodice", "the Rose sleeves with the Vow bodice", "put the Rose sleeves on the Vow bodice"]) assert.match(await wears(say), /Vow bodice.*Rose puff sleeves/, say);
  // a question about what goes with it puts nothing on
  const chat = new NoKeyChat(), was = chat.wearing(), r = await chat.say("which sleeves go with the Vow bodice in sage");
  assert.equal(chat.wearing(), was); assert.ok(r.options.length > 1 && r.options.every((x) => /sleeves|puffs/.test(x)), r.options.join());
});

test("no key: a size from anywhere sizes the mannequin, and the size elsewhere is told", async () => {
  const chat = new NoKeyChat();
  assert.match((await chat.say("I'm a US 10, pear shape")).reply, /^The mannequin is now US 10 \(about UK 14\), pear shape/);
  assert.match((await chat.say("what's my size in France?")).reply, /^You are UK 14 here\. That is about US 10, EU 42, French 42/);
  assert.match((await chat.say("I'm a 10")).reply, /if you meant US 10, say “US 10”/);
  assert.match((await chat.say("what sizes do you do?")).reply, /UK 12–14 \(US 8–10, EU 40–42\)/);
  assert.match((await chat.say("can I use inches?")).reply, /^Yes, both work/);
});

test("no key: the fabric named before the embroidery stays the fabric", async () => {
  for (const [say, cloth, work] of [
    ["I'm a US 10, pear shape. Design me a flared skirt in emerald velvet with gold embroidery", /cotton-velvet\/emerald/, /"work":"embroidery".*"colour":"gold"/],
    ["design me a skirt in emerald velvet covered in silver stars", /cotton-velvet\/emerald/, /"motif":"star".*"colour":"silver"/],
    ["design an emerald velvet skirt with gold embroidery", /cotton-velvet\/emerald/, /"work":"embroidery".*"colour":"gold"/],
  ]) {
    const chat = new NoKeyChat({ bare: true }), { calls } = await chat.say(say);
    assert.match(chat.wearing(), cloth, say); assert.match(calls.map(([, a]) => a.decor || "").join(""), work, say);
  }
  // with no fabric named, "in silver stars" is all decoration
  const chat = new NoKeyChat({ bare: true }), { calls } = await chat.say("design me a dress in silver stars and pearls");
  assert.match(calls.map(([, a]) => a.decor || "").join(""), /"motif":"star".*"work":"pearls"/);
});

test("no key: a piece designed here in one fabric changes on both sides, a designer's piece only outside", async () => {
  const faces = async (...says) => { const chat = new NoKeyChat({ bare: true }); for (const say of says) await chat.say(say); return chat.page.modules.map((m) => [m.faces.side1.colour, m.faces.side2.colour].join("/")); };
  assert.deepEqual(await faces("Design me a column skirt in ivory silk", "Now in black silk"), ["black/black", "black/black"]);
  assert.deepEqual(await faces("Design me a column skirt in ivory silk", "Make the outside black silk"), ["black/ivory", "black/ivory"]);
  const [bodice] = await faces("the Vow bodice", "in sage"); assert.match(bodice, /^sage\/(?!sage)/);
});

test("no key: no step of the talk is heavy, the free hosting stops a step that computes for long", async () => {
  // the last step works everything out again from the first: its processor time, the lightest of five
  const chat = new NoKeyChat({ bare: true }), step = (messages) => { const t = process.cpuUsage(); scriptedStep({ messages, tools: chat.tools }); const { user, system } = process.cpuUsage(t); return (user + system) / 1000; };
  for (const say of ["Design me a floor-length column skirt with a slit in black silk with gold art deco embroidery", "Find me the best matching pieces", "surprise me"]) {
    const { messages } = await chat.say(say), ms = Math.min(...[1, 2, 3, 4, 5].map(() => step(messages)));
    assert.ok(ms < 90, `${say}: ${Math.round(ms)} ms`); // 10 to 25 here; the matches took 280 before a search was kept
  }
});

test("a search leaves the catalogue's words as they were: asked twice, answered the same", () => {
  const ask = (q) => JSON.stringify(matchBrief(q).ranked.map((r) => [r.item.id, r.score, r.hits]));
  for (const q of ["keep my mini, a flared panel", "sculptural modern sleeves", "a skirt, not floral"]) assert.equal(ask(q), ask(q), q);
});
