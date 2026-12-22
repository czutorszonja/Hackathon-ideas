// What the no-key script says about the site. Plain facts that hold on the live page; nothing here
// is made up per visitor. {name} parts are filled by script-model.mjs.
import { pieces } from "../js/collective-data.js";

const makers = [...new Set(pieces.map((p) => p.maker))];
const prices = pieces.map((p) => p.price);

export const RANGE = "SZUGAR makes tops, sleeves, skirts, shorts and trousers for adults, UK 4 to 26 or made to measure.";

export const ANSWERS = {
  hello: "Hello. I can change the outfit on the figure, find designs in the marketplace, set your size and work out the cloth. Try “show me fairy tale pieces”, “make the top emerald” or “I’m a size 14”.",
  thanks: "You’re welcome. Say “undo” if you want anything changed back.",
  bye: "Goodbye. Your outfit stays in this tab until you close it.",
  yes: "Tell me what to change, such as “add the long sleeves” or “show me skirts”.",
  help: "I can:\n\n- dress the figure: “add the long sleeves”, “make the skirt longer”, “I’d like trousers”\n- change cloth: “make the top emerald”, “a denim skirt”\n- find designs: “something for a wedding”, “gothic sleeves under £15”\n- put an outfit together: “dress me for a party”\n- set your size: “I’m a size 14” or “bust 96, waist 78, hips 104”\n- work out cloth and leftovers: “how much cloth do I need?”\n- go back: “undo”",
  how: "Each outfit starts with a top and a mini or shorts. Sleeves zip on at the armhole, skirt panels zip onto the mini and trouser legs zip onto the shorts, so one set makes many garments. Tell me what to change, or say “dress me for a party” to see it happen.",
  ai: "Not a full AI at the moment. Without a key, this site’s agents follow a small script that matches the words you type. The agents, the outfit, the cloth sums and The Remnant Room’s answers are all real. Add your own key in Your AI setups and an AI model will read your sentences and design new garments. Your key goes from your browser straight to the provider, never to SZUGAR.",
  privacy: "Your measurements, outfit and photos stay in this browser tab. The Remnant Room is asked only after you allow it, and it sees only the question. A key you add goes straight from your browser to its provider.",
  make: "SZUGAR doesn’t sew, sell or post finished clothes. You get the sewing pattern for your size and the exact cloth to buy, so you or a maker can sew it. Say “how much cloth do I need?” to start.",
  sew: "Each piece is a small garment of its own: straight seams, reversible zips and buttons, sewn as two layers so both sides look finished. Make a test version in cheap cloth first. Say “how much cloth do I need?” for the amounts.",
  reversible: "Every piece in the set is two full layers with the seams inside, so it can be worn either way out in two colours. Say “reverse the top” to see its other side.",
  joins: "Sleeves zip on at the armhole. A skirt panel zips onto the mini about 36 cm below the waist. Trouser legs zip onto the shorts just below the crotch. The zips are reversible, so a piece can be turned inside out and zipped back on.",
  grows: "Yes. Side lacing on the top and button tabs at the waist let each piece out or take it in over about 10 cm. Ask “what if I gain 5 cm?” to see it on the figure.",
  green: "The cloth is deadstock, left over from other makers. One set of pieces makes many garments, pieces adjust as you change size, and offcuts can become small makes or go to charity groups. Ask “what can I make from the leftovers?”.",
  photos: "Add reference photos or a 3D scan on the Create page. They stay in this tab. Reading photos and turning them into a design needs your own AI key.",
  sellhere: "Yes. Open Marketplace and choose “List a piece” to add your own design with a photo, tags and a price. It is a demo: listings stay in your browser, sales are simulated, and makers keep 80%.",
  payment: "No money is taken here. Marketplace sales are simulated and The Remnant Room is a demo shop. Never enter card details.",
  marketplace: `The marketplace has ${pieces.length} designs by ${makers.length} makers: tops, sleeves, skirts and trousers that zip together, so you can mix one maker’s sleeves with another’s top. The makers are fictional, for this demo. Try “show me gothic sleeves” or “dress me for a party”.`,
  remnant: "The Remnant Room is a separate shop for deadstock cloth, with its own agent. This site can ask it for cloth or for ideas for your offcuts, once you allow it. Try “does The Remnant Room have the cloth?”.",
  szugar: "SZUGAR makes Puzzleware: clothes in reversible pieces that zip together, so 12 pieces make 47 garments. You choose the shape, cloth and size here, and get the pattern to sew it.",
  count: `The set has 12 pieces that make 47 garments. The marketplace adds ${pieces.length} designs by ${makers.length} makers, and they fit the same zips.`,
  agents: "Three agents work on a request. The studio’s assistant dresses the figure and searches the marketplace. The cutting room works out patterns and cloth. The Remnant Room’s own agent answers for its shop, after you allow it.",
};

/** Washing, as The Remnant Room's catalogue gives it for each fabric (tests/fallback.test.mjs compares them). */
export const CARE = {
  "caramel-cotton": "Machine wash 30°C, iron warm on the back.",
  "cotton-chambray": "Machine wash 40°C, iron hot.",
  "cotton-drill": "Machine wash 40°C, iron hot.",
  "cotton-poplin": "Machine wash 40°C, iron hot.",
  "cotton-velvet": "Dry clean. Steam rather than press.",
  "cupro-lining": "Hand wash cool, iron on a low setting.",
  "ember-twill": "Machine wash 40°C, iron hot.",
  "nylon-ripstop": "Machine wash 30°C, cool iron through a cloth.",
  "oxblood-crepe": "Machine wash 30°C on the wool cycle, dry flat, press on a cloth.",
  "ponte-roma": "Machine wash 30°C, dry flat.",
  "rigid-denim": "Wash inside out at 30°C before cutting; colour may run.",
  "silk-crepe-de-chine": "Hand wash cool or dry clean. Press on silk setting.",
  "stretch-denim": "Machine wash 30°C inside out, low tumble.",
  "viscose-challis": "Hand wash cool or delicate cycle 30°C, do not tumble dry.",
  "wool-crepe": "Machine wash 30°C on the wool cycle, dry flat, press on a cloth.",
};

/** A plain "we don't make that", with what there is instead. `offer` runs if the visitor says yes. */
export const NOT_MADE = {
  children: `Sorry, there are no baby or children’s clothes here. ${RANGE}`,
  pets: `Sorry, there is nothing for pets here. ${RANGE}`,
  maternity: "Sorry, there is no maternity range here. The side lacing and waist tabs do let each piece out by up to 10 cm: ask “what if I gain 5 cm?” to see it.",
  men: "Sorry, there is no menswear range here, and the figure is a woman’s. The patterns are drafted from your own bust, waist and hip in cm, so you can still try: “bust 104, waist 90, hips 102”.",
  small: "Sorry, SZUGAR doesn’t sell bags or accessories. The Remnant Room can suggest small makes, such as a bag, belt or scarf, from this outfit’s offcuts. Ask “what can I make from the leftovers?”.",
  shoes: `Sorry, there are no shoes here; the ones on the figure are only for show. ${RANGE}`,
  outerwear: "Sorry, there are no {word} here. The closest is the Overture jacket top, a high collar with broad shoulders. Say “try the Overture jacket top”.",
  knitwear: "Sorry, there are no {word} here. The closest is a relaxed top such as the Beacon funnel top. Say “try the Beacon funnel top”.",
  underwear: `Sorry, there is no {word} here. ${RANGE}`,
  hats: `Sorry, there are no {word} here. ${RANGE}`,
  jewellery: `Sorry, there is no {word} here. ${RANGE}`,
  home: "Sorry, there is nothing for the home here. The Remnant Room sells cloth by the metre if you want to make it yourself.",
  other: `Sorry, that isn’t something this site offers. ${RANGE}`,
};

export const PRICES = `A pattern in the marketplace costs £${Math.min(...prices)} to £${Math.max(...prices)}, as a demo licence with no real payment. Cloth is extra: say “how much cloth do I need?” for the outfit on the figure.`;
