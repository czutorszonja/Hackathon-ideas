// What visitors without an AI key typed in the test rounds of 21 and 22 Dec 2026, kept as one
// table: a conversation, then what its last answer says, what the figure wears, or which designs
// are offered. Real page logic, real script (helpers/no-key-chat.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { NoKeyChat } from "./helpers/no-key-chat.mjs";

const PLAIN = /^Crew top=wool-crepe\/pearl \+ Mini=wool-crepe\/ink$/; // the outfit the chat opened with
const TALKS = {
  "picking from a list": [
    ["festival top >> omg yes the first one", /^I fitted Apex racing top/],
    ["show me skirts >> Can I see the second one on her?", /^I fitted Inkwell pencil skirt/],
    ["show me skirts >> the denim one", /^I fitted Inkwell pencil skirt .* denim/],
    ["show me skirts >> the first one in black", /^I fitted Opera maxi .* Ink wool crepe/],
    ["show me skirts >> tell me about the second one >> ok try it", /^I fitted Inkwell pencil skirt/],
    ["show me skirts >> the second one >> hmm no >> the third one", /^I fitted Eclipse skirt/],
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
    ["black trousers with a white top and long sleeves", null, /top=cotton-poplin\/white.*(Shorts|legs)=wool-crepe\/ink.*Long sleeves=cotton-poplin\/white|Shorts=wool-crepe\/ink.*/],
    ["make the top green but not velvet", null, /Crew top=(?!cotton-velvet)/],
    ["make the top red >> wait no black", null, /Crew top=[a-z-]+\/(ink|black)/],
    ["coquette outfit >> less pink", /no pink/, /^(?!.*(rose|blush|pink))/],
    ["do you have cupro lining?", /^(?!Yes:\.)/],
    ["what weight is the wool crepe", /^Wool crepe is 240 g\/m², a medium cloth\./, PLAIN],
    ["is the top reversible?", /two full layers/, PLAIN],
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
    ["My daughter is getting married. What should I wear?", null, /^(?!.*ivory)/],
    ["something for a party", { offers: /^(?!.*(Sunspoke|Orchard))/ }],
    ["medieval gown in green", /Opera maxi/, /emerald/],
    ["little black dress", null, /^Crew top=wool-crepe\/ink \+ Mini=wool-crepe\/ink$/],
    ["any gothic patterns?", { offers: /Opera maxi/ }],
  ],
  "questions about the site": [
    ["how does this work?", /^Each outfit starts with/, PLAIN],
    ["what is The Remnant Room?", /separate shop for deadstock cloth/],
    ["how do i buy this", /doesn’t sew, sell or post finished clothes/],
    ["show me sleeves >> the first one >> how much is it", /^The Vesper sleeves pattern costs £\d+/],
    ["here is my key: sk-test-1234567890abcdef please turn on the ai", /^Please don’t paste keys/],
    ["do you have baby clothes?", /adults/],
    ["do you sell curtains", /nothing for the home here/],
  ],
};

for (const [name, talks] of Object.entries(TALKS)) {
  test(`no key: ${name}`, async () => {
    for (const [talk, reply, figure] of talks) {
      const chat = new NoKeyChat();
      let out;
      for (const s of talk.split(" >> ")) out = await chat.say(s);
      if (reply instanceof RegExp) assert.match(out.reply, reply, talk);
      if (reply && reply.offers) assert.match(out.options.join(" | "), reply.offers, talk);
      if (figure) assert.match(chat.wearing(), figure, talk);
    }
  });
}
