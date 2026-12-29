// Each seamstress's own profile, the way they set it up: their colours, the lettering of their label, how they stick their
// pictures in, their story and what they sew outside SZUGAR. Everyone and everything here is made up for the demo.
// The pictures are media/seamstresses/<id>.webp (their room) and <id>-work.webp (three they sewed for SZUGAR, three of their
// other work); scripts/seamstress-photos/plan.mjs says what is in them, and `sewn` below names the same designs in the same order.
import { SEAMSTRESSES } from "./seamstresses.js";
import { pieces } from "./collective-data.js";
import { fabricRecord } from "./cloth.js";

/** The lettering of the labels: the font (css/seamstresses.css) and how much bigger it needs to be to read as large as the others. */
export const FACES = Object.freeze({ pinyon: 1.42, cormorant: 1.22, abril: 1, alfa: 0.88, mono: 0.86, righteous: 1, josefin: 1.04, limelight: 0.98, unifraktur: 1.2, sacramento: 1.5, rye: 0.92, syne: 0.92, shrikhand: 1, archivo: 0.86, cinzel: 0.92, yeseva: 1.02 });
/** How the pictures are stuck in. */
export const FRAMES = Object.freeze(["tape", "film", "print", "polaroid", "pins", "plain"]);

// id: [lettering, paper, ink, accent, frames, on SZUGAR for, story ({years} = from seamstresses.js), what they do now, three pictures in the room, three captions]
const rows = {
  hana: ["abril", "#edeee6", "#26302a", "#1f4a38", "tape", "2 years",
    "I started in a theatre wardrobe, sewing hooks and eyes for six years.",
    "Now I make evening wear full time for my own clients in Hackney. On the side I’ve sewn for SZUGAR for two years.", ["locket opera", "noir eclipse", "vow absinthe=cotton-velvet/emerald"], ["Black silk gown, spring show", "Chorus gown, for an opera", "Velvet two-piece, magazine shoot"]],
  marta: ["syne", "#e6eef8", "#16202e", "#1d4fbf", "tape", "18 months",
    "I’m Marta. {years} years ago I started by taking tracksuits apart to see how they were made. Now I make them. Zips, taped seams and stretch are what I do all day.",
    "Four days a week I cut samples for a sportswear brand. The fifth day is for SZUGAR and my own dancers.", ["slipstream halo", "apex cherry gantry", "beacon boro"], ["A red shell suit for a street dancer", "All in ice, a student show", "Pink tennis set, a studio shoot"]],
  ada: ["pinyon", "#fbf5ee", "#3b2b26", "#93344f", "plain", "14 months",
    "Hello, I’m Ada. I’ve sewn wedding dresses for {years} years, first in Lyon and now in London. Lace, silk and hand embroidery. A sleeve like the one above takes me a week.",
    "I have my own bridal studio, one bride at a time. On the side I sew bridal pieces for SZUGAR.", ["aisle heirloom wake", "pas-de-deux curtain", "clover aria wake"], ["A town hall wedding, then Venice", "My own bridal collection", "A bridesmaid in rose silk"]],
  vex: ["unifraktur", "#211d22", "#f2e9ec", "#f2647a", "film", "2 years",
    "I made my first corset for a band I was in. The band is gone, the corset is not.",
    "I run a small latex studio full time, and I do SZUGAR jobs at night, when the glue is drying.", ["axis checkmate", "remnant riot", "slipstream glacier checkmate"], ["Stage outfit, second album", "Club night, all vinyl", "Red mini, zine cover"]],
  joan: ["abril", "#fbf0d5", "#33261a", "#7a3b12", "print", "3 years",
    "I’m Joan. I’ve been a seamstress for {years} years, most of them doing alterations on Tooting High Street. Waistbands, hems, jackets. I’ve seen every way a pair of trousers can go wrong.",
    "I’m half retired now, so three days a week are for SZUGAR and for people who come back.", ["leaf tram", "margin plinth", "leaf ledger"], ["A pearl trouser suit, a second wedding", "A choir leader’s suit", "A market-day skirt"]],
  priya: ["yeseva", "#f8eeec", "#3a2629", "#96415b", "polaroid", "2 years",
    "My name is Priya. I grew up under my mother’s cutting table, and I’ve sewn for a living for {years} years. Silk, draping and embroidery, for weddings mostly.",
    "I run a workshop of four in Leicester. SZUGAR is my own time: I pick the pieces I’d like to wear.", ["noir sonnet eclipse=silk-crepe-de-chine/black", "clover souffle curtain", "vow lagoon sirocco"], ["Coral, for a cousin’s wedding", "Midnight velvet, a Leicester show", "Teal and daisies, a garden party"]],
  ruth: ["abril", "#f5ecdd", "#2b2420", "#7a2a1c", "pins", "2 years",
    "I trained in tailoring in Leeds and cut jackets for nine years for a men’s tailor.",
    "Now I work for myself: mornings on suits, afternoons on whatever is interesting. SZUGAR has been interesting for two years.", ["margin atlas meridian", "leaf quill plinth", "overture tram"], ["A camel suit, a Leeds show", "An oxblood suit, made to last", "Concert black for a string quartet"]],
  imogen: ["cinzel", "#eee6ce", "#33270f", "#674812", "plain", "16 months",
    "I’m Imogen, a costume maker. For {years} years I’ve sewn period clothes for theatre and film: frogging, court sleeves, skirts that need three people to lift.",
    "I work full time in a theatre wardrobe in York. On SZUGAR I get to make the same things for someone to wear home.", ["overture gilt opera", "vow sarabande eclipse", "overture vesper curtain"], ["Film costume, a winter scene", "Lady Macbeth, on stage in York", "A court dress for an opera"]],
  dele: ["archivo", "#eee4da", "#261d17", "#9c4022", "tape", "18 months",
    "Dele, Manchester. {years} years of streetwear. I got into sewing because I couldn’t find cargos that fitted, so every pair I make starts with the pockets.",
    "By day I make samples for two local labels. Nights and weekends I’m on SZUGAR.", ["beacon yard", "axis glacier halo", "remnant gantry"], ["Ecru cargos for a local label", "Festival clothes, plum and pink", "A red set for a music video"]],
  wen: ["josefin", "#f4f1ea", "#22272a", "#335c6b", "plain", "20 months",
    "I’m Wen. I’ve been a pattern cutter and a seamstress for {years} years. I like few seams, in the right place, and a fabric that holds a fold.",
    "I teach cutting three days a week. The rest is for private clients and SZUGAR.", ["fold ledger", "leaf shell meridian", "icebreak plinth"], ["For a gallery opening", "All white, a Liverpool show", "Ivory, for a quiet wedding"]],
  sana: ["pinyon", "#fbf2ec", "#33251f", "#8a2f4a", "print", "2 years",
    "My name is Sana. For {years} years I’ve sewn for weddings, often the whole family at once. I bead by hand, and I have never delivered a dress late.",
    "I run a bridal shop with my sister in Birmingham. From October to March I take SZUGAR orders.", ["aisle wake", "vow absinthe", "locket heirloom opera"], ["A mehndi night, in emerald", "All white, a bridal show", "A maid of honour, in rose"]],
  tom: ["abril", "#e6e9e2", "#1f2a2f", "#2c5270", "tape", "1 year",
    "I’m Tomasz, Tom is fine. I made sails for six years before I made clothes, {years} years of sewing in all. Strong seams, light fabrics, nothing that flaps.",
    "I make outdoor kit full time in Nottingham. I take one SZUGAR piece a week.", ["apex yard", "beacon flarepath halo", "apex cherry match"], ["A top for a sailing club", "Kit for a climbing group", "Workwear in navy and mustard"]],
  bea: ["shrikhand", "#f1e1c4", "#2d2118", "#8e3b20", "polaroid", "15 months",
    "Bea, from Sheffield. {years} years, nearly all of it denim. I fade it, patch it and flare it. I buy old jeans by the kilo and nothing goes in the bin.",
    "I run a repair and remake shop full time. SZUGAR jeans are my Thursday.", ["remnant jukebox", "ripple boro", "daisy encore"], ["Orange flares, a studio shoot", "Patchwork, from eleven old pairs", "My sister’s birthday outfit"]],
  nell: ["rye", "#f8efdd", "#2f261b", "#a03c17", "pins", "2 years",
    "I’m Nell. {years} years of sewing, mending and dyeing, above a wool shop in Bristol. I like natural fabrics and clothes that have been worn.",
    "I mend full time, and I teach on Saturdays. SZUGAR orders are for the quiet weeks.", ["ferry sirocco", "hibiscus rodeo sunspoke", "ferry orchard"], ["For an apple festival", "A folk singer’s dress", "Navy, for a week on a boat"]],
  cerys: ["limelight", "#fcece9", "#35211f", "#a4304c", "plain", "1 year",
    "I’m Cerys. I danced until my knees said no, and I’ve sewn for dancers for {years} years. If you can’t lift your arms in it, I haven’t finished.",
    "Full time I’m in the wardrobe of a dance company in Cardiff. On the side I sew SZUGAR pieces that move.", ["pas-de-deux rose curtain", "slipstream atlas orb", "pas-de-deux sirocco"], ["The Nutcracker, a Cardiff ballet school", "A ballroom final, in garnet", "Practice clothes, black and teal"]],
  ivo: ["josefin", "#eaf0f6", "#152232", "#17507d", "print", "2 years",
    "Ivo. I’ve made trousers for {years} years. Suits too, but trousers are where you see who can sew. I will ask how you sit, and what you carry in your pockets.",
    "I share a tailor’s shop in Brighton. Two days a week I work for SZUGAR.", ["noir folio", "overture tram", "noir atlas tide"], ["Black silk culottes, a Brighton show", "Linen colours, for a summer wedding", "A navy two-piece, for a lookbook"]],
  freya: ["sacramento", "#fdf3df", "#31271a", "#8f3a26", "tape", "9 months",
    "I’m Freya. I’ve sewn for {years} years at the kitchen table you can see above. I learned embroidery from my grandmother’s tablecloths.",
    "I work part time in a school. The rest is embroidery, for SZUGAR and for the summer fairs.", ["clover meadow sunspoke", "clover rose amarena", "leaf gilt curtain"], ["A midsummer party", "A harvest dance", "Coral ruffles, a studio shoot"]],
  oscar: ["alfa", "#eef4e6", "#212a1c", "#2f5f86", "polaroid", "8 months",
    "Oscar, Exeter. {years} years in. I started by making my own surf shorts, then everybody’s surf shorts. Simple clothes, clean insides, out of the door on Friday.",
    "I sew for a surf school in summer. In winter I’m on SZUGAR nearly full time.", ["ferry orchard", "beacon buoy match", "hibiscus citron sirocco"], ["For a surf school on the coast", "Tennis whites", "A blouse for a boat trip"]],
  leah: ["limelight", "#ebe6ee", "#2a2030", "#4b2a68", "plain", "2 years",
    "My name is Leah. For {years} years I’ve made evening and ballroom dresses for every size and shape, because I was tired of hearing that the shop had nothing left.",
    "I have a fitting studio in Newcastle, full time. SZUGAR sends me the velvet, and I’m glad of it.", ["noir opera", "vow eclipse", "locket encore"], ["A ballroom final, in rose silk", "Midnight velvet, a show for all sizes", "A sixtieth birthday by the quay"]],
  isla: ["alfa", "#fbebe2", "#2c211e", "#8a3b22", "print", "2 years",
    "I’m Isla. {years} years of tailoring, half of it in denim. A jacket and a pair of jeans are the same problem: it has to sit right at the waist.",
    "I run a tailor’s shop in Glasgow with one apprentice. We take three SZUGAR orders a month.", ["margin ink-line", "remnant gantry", "overture plinth"], ["A drummer’s stage outfit", "Cargos and frogging, a Glasgow show", "Denim for the office"]],
  kit: ["cormorant", "#f7f0e6", "#2b2520", "#6d4423", "plain", "1 year",
    "I’m Kit. {years} years ago I started with paper models, and I still fold a piece in paper before I cut it. I work slowly, and I’d rather make one good sleeve than five.",
    "I sew costumes for a museum in Edinburgh. Evenings, one SZUGAR piece at a time.", ["icebreak shell plinth", "fold sarabande ledger", "icebreak flarepath meridian"], ["Plum velvet, for an exhibition", "White crepe, for a pianist", "Grey marl, for every day"]],
  orla: ["righteous", "#fcf1e2", "#30251b", "#ab3022", "tape", "17 months",
    "I’m Orla. I’ve been at it {years} years: brides in the spring, dance dresses all winter. I like a full skirt and I don’t mind a kilometre of hem.",
    "I sew full time from my cottage near Belfast. About a third of it is SZUGAR.", ["daisy amarena", "aisle aria wake", "ripple heirloom amarena"], ["A jive competition", "A hen party in gingham", "Renewing the vows, in ivory"]],
  sinead: ["cormorant", "#fbf3dc", "#2c2517", "#1f5c40", "print", "19 months",
    "Sinéad here. {years} years of evening clothes, and a fair few suits. People come to me the week before the wedding. I’d rather they came the month before.",
    "I’m full time in a theatre wardrobe in Dublin. SZUGAR is Mondays and Tuesdays.", ["locket absinthe", "ripple atlas tide", "noir vesper absinthe"], ["A Christmas ball by the docks", "The lead in a Dublin play", "A camel suit for the races"]],
  clem: ["cormorant", "#f2f1ef", "#1d1c1b", "#4a4744", "film", "2 years",
    "Je m’appelle Clémence. {years} years in Paris ateliers, the last nine as head of the dress workroom. Give me a photograph and three measurements, and I’ll tell you what is wrong with the drawing.",
    "I now work for two couture houses, by the season. Between the shows I sew for SZUGAR.", ["noir eclipse=silk-crepe-de-chine/black", "fold souffle opera=silk-crepe-de-chine/black", "noir wake"], ["The last look of a winter show", "Black silk, for a magazine", "An orange dress for a premiere"]],
  jonas: ["mono", "#1b1f22", "#eceae3", "#9fd3ea", "film", "1 year",
    "Jonas, Berlin. {years} years. I used to build stage sets, and I sew the same way: load first, looks second. Straps, taped seams, eight pockets.",
    "Full time I make bags and shells for bike couriers. SZUGAR is where I get to use fabric that drapes.", ["axis glacier gantry", "apex yard", "axis riot"], ["A red shell for a courier", "Tour clothes for a band", "Graphite, my own label"]],
  dora: ["abril", "#eef1dd", "#25291a", "#8a1f2c", "pins", "3 years",
    "Dóra vagyok, I’m Dóra. {years} years a seamstress, in Budapest all my life. Folk embroidery from my mother, opera costumes from the job. I have two apprentices and a lot of plants.",
    "I retired from the opera workshop in spring. Now I sew for SZUGAR and for anyone who climbs the stairs.", ["vow opera", "clover meadow sunspoke", "vow quill pillar"], ["A folk dance company, on tour", "Second act, the Budapest opera", "An autumn wedding, in garnet"]],
  giulia: ["josefin", "#f5eef0", "#23222b", "#61283a", "plain", "2 years",
    "I’m Giulia. For {years} years I’ve sewn for Milan houses you know, on clothes that never have my name in them. Here they do.",
    "I still take show work twice a year. The other ten months I choose what I sew, and SZUGAR is a good part of it.", ["locket pillar", "leaf atlas meridian", "noir atlas tide"], ["Midnight velvet, a Milan show", "Camel, for a lawyer in Bologna", "Ivory column, for a lookbook"]],
  renee: ["limelight", "#f6eee0", "#2a221b", "#83350f", "polaroid", "20 months",
    "Renée, Brooklyn. {years} years of flares, sequins and stage dresses. My aunt sang, and I made what she sang in.",
    "I’m full time in a vintage shop, remaking what comes in. After hours I’m on SZUGAR until about two.", ["margin jukebox", "ripple opera", "vow encore"], ["A jazz singer’s dress", "Plum flares, a record cover", "For my own rooftop party"]],
  maya: ["sacramento", "#eef4f3", "#1e2a2b", "#1c6468", "tape", "1 year",
    "Hi, I’m Maya. {years} years, most of it in film and TV wardrobes in Los Angeles. I can take a dress in ten minutes before a take, and I can also do it properly.",
    "Costume work by day, full time. SZUGAR at weekends, mainly brides and beach clothes.", ["hibiscus ray", "aisle aria wake", "slipstream halo"], ["An engagement shoot, in rose", "Married on the beach", "A detective’s trousers, for TV"]],
  theo: ["rye", "#faeeda", "#2c2115", "#7a4312", "print", "14 months",
    "I’m Theo. {years} years of tailoring in Toronto, where a coat has to work. I line everything, and I put the good fabric where only you see it.",
    "I make suits full time with my uncle. SZUGAR trousers are my evenings.", ["overture tram", "margin yard", "margin quill atlas"], ["Camel, for a cold autumn", "A navy suit for a garden wedding", "Espresso and camel, a lookbook"]],
  lakshmi: ["sacramento", "#fdf1e6", "#33241c", "#96311d", "plain", "2 years",
    "My name is Lakshmi. My mother taught me silk and hand embroidery, and I’ve taught both for {years} years since. Nine of us sew here now.",
    "The workshop is full time, for brides across Karnataka. I keep the SZUGAR pieces for myself.", ["aisle sonnet wake", "clover lagoon curtain", "vow souffle opera"], ["The bride’s sister, in teal", "Cherry red, a Bengaluru show", "A naming day, in rust"]],
  farhan: ["josefin", "#fbf1e0", "#2b2219", "#14553b", "print", "2 years",
    "I’m Farhan. For {years} years I’ve made clothes for big evenings: weddings, premieres, one very nervous best man. Beading by hand, and a lining that suits the occasion.",
    "I dress film dancers full time in Mumbai. SZUGAR orders I do myself, start to finish.", ["vow absinthe", "overture encore", "locket sonnet eclipse=silk-crepe-de-chine/black"], ["An engagement party, in emerald", "A dance number, for a film", "Midnight velvet, a Mumbai show"]],
  zola: ["alfa", "#fdf2cf", "#2b2211", "#a8321c", "tape", "11 months",
    "Zola, Johannesburg. {years} years of colour. I grew up next to a fabric market, and black was never on the table.",
    "I sew for a choir, two dance crews and my own stall, so that’s full time. SZUGAR is my Sunday.", ["beacon amarena", "daisy jukebox", "beacon citron boro"], ["Gold, for a gospel choir", "Caramel, first day at work", "Pink flares, a magazine"]],
  mei: ["syne", "#faf1f0", "#1f2328", "#b32346", "plain", "1 year",
    "I’m Mei. {years} years of light fabrics, because in Singapore you want nothing else. Flat seams, clean insides, and no lining unless it earns its place.",
    "Full time I make samples for a sports label. SZUGAR is two evenings a week.", ["slipstream curtain", "fold vault tide", "apex match"], ["A red rain set, a studio shoot", "White on white, a Singapore show", "A party by the harbour"]],
  harriet: ["righteous", "#e9f3f4", "#1c2a2d", "#a5401b", "polaroid", "10 months",
    "I’m Harriet. {years} years of swimwear, linen and anything you can wear with sand on it. The studio is ten steps from the beach.",
    "I run a small swim label full time. In our winter I sew for SZUGAR.", ["hibiscus buoy sirocco=viscose-challis/teal", "ferry sirocco", "ferry citron match"], ["Kit for a swim club", "A guest at a beach wedding", "Ivory and teal, a summer shoot"]],
};

// id: [the line on the photograph of their room, what somebody they sewed for says, who that is]
const notes = {
  hana: ["My studio. Green walls, one good window.", "It closed first time, and I danced until two.", "Amy, Dalston"],
  marta: ["Blue walls, yellow sofa, loud music.", "Four pockets, and it survived a festival.", "Kwame, Peckham"],
  ada: ["The roses are silk. The dress took a month.", "My mother cried, and she never cries.", "Josephine, Leyton"],
  vex: ["Bring sunglasses. The neon stays on.", "The loudest thing I own. It fits like a glove.", "Robin, Camden"],
  joan: ["My sister does the flowers. I do the rest.", "She saw the problem before I took my coat off.", "Grace, Balham"],
  priya: ["The pink sofa is for whoever comes with you.", "Everyone asked who made it, so I keep her number ready.", "Meera, Leicester"],
  ruth: ["My flat above a bakery. It smells of bread until ten.", "The first trousers that have ever fitted my back.", "Colin, Headingley"],
  imogen: ["My landlady chose the wallpaper. I agree with her.", "I felt like a duchess on the number ten bus.", "Frances, York"],
  dele: ["Behind the red curtain is the fitting room.", "Eight pockets. I counted.", "Jermaine, Salford"],
  wen: ["The quiet room. Phones stay in the hall.", "It looks like nothing on the hanger. Then you put it on.", "Alice, Liverpool"],
  sana: ["Fresh flowers every Monday, wedding or not.", "Ready four days early, in May.", "Zainab, Birmingham"],
  tom: ["My half of a shared workshop. The other half builds boats.", "It rained for two days, and I stayed dry.", "Hannah, Matlock"],
  bea: ["The shop, the stove, and the pile I’m working on.", "She saved the jeans I was about to throw away.", "Luca, Sheffield"],
  nell: ["The wool shop downstairs. We share the big table.", "Mended so well that I can’t find the hole.", "Martha, Bedminster"],
  cerys: ["The dance hall, before anybody arrives.", "Three turns, and nothing moved that shouldn’t.", "Elin, Cardiff"],
  ivo: ["Blue walls, white sofa. I iron in the next room.", "I sat down in them for nine hours. Still sharp.", "Daniel, Hove"],
  freya: ["The kitchen. The table is mine until four.", "People stop me to look at the roses.", "Ingrid, Cromer"],
  oscar: ["My garden. The best light in Exeter is outside.", "Ordered on Monday, worn on Saturday, wet by Sunday.", "Beth, Topsham"],
  leah: ["The fitting room. The mirror is kind, and so am I.", "Size 24, and nobody talked about hiding anything.", "Denise, Gateshead"],
  isla: ["The old front doors. Come up the stairs and shout.", "At last, shoulders that are mine.", "Fraser, Glasgow"],
  kit: ["Nearly empty, so I can see the shape.", "At the exhibition, people looked at my sleeves.", "Morag, Leith"],
  orla: ["The view from my table. Yes, I do get work done.", "Full skirt, full dance floor, no regrets.", "Niamh, Lisburn"],
  sinead: ["My mother’s sitting room. She checks every hem.", "The hem was perfect. She did swear.", "Aoife, Rathmines"],
  clem: ["Second floor, no lift. The sofa came up in four pieces.", "One fitting, eleven pins, the best dress I own.", "Camille, Paris"],
  jonas: ["An old yard behind the station. Wear a jumper.", "I came off my bike. The jacket is fine.", "Nils, Berlin"],
  dora: ["The plants came with the flat. I came later.", "My grandmother checked the stitches, and she nodded.", "Eszter, Budapest"],
  giulia: ["The arches behind my studio, at seven in the morning.", "The inside is better made than the outside of my other skirts.", "Chiara, Milan"],
  renee: ["These windows are why I pay this rent.", "I sang two sets and never touched the zip.", "Nia, Harlem"],
  maya: ["The glass room, up in the hills. Drive slowly.", "Sand, wind, an ocean. The dress stayed put.", "Alma, Santa Monica"],
  theo: ["My uncle built the attic. I filled it.", "Minus eighteen, and I was warm at the bus stop.", "Simone, Toronto"],
  lakshmi: ["Early morning, before the nine of us arrive.", "My sister wants the same one, in every colour.", "Divya, Mysuru"],
  farhan: ["The café under my workshop. Fittings come with chai.", "I was the best man, and somebody thought I was the groom.", "Arjun, Mumbai"],
  zola: ["Where we have lunch, and where I sew after lunch.", "The whole choir wants one now.", "Thandi, Soweto"],
  mei: ["White walls, one mirror, strong air conditioning.", "Thirty-three degrees, and I forgot I was wearing it.", "Shermaine, Singapore"],
  harriet: ["Ten steps to the water. I have counted.", "Sand everywhere, except in the seams.", "Tilly, Manly"],
};

const and = (list) => (list.length < 2 ? list.join("") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const nameOf = (id) => pieces.find((p) => p.id === id).name;
/** "garnet cotton velvet": the fabric a piece was photographed in, as The Remnant Room names it. */
function fabricWords(ref) {
  const [id, colour] = ref.split("/"), rec = fabricRecord(id), name = rec.name.toLowerCase(), said = rec.colours.find((c) => c.id === colour).name.toLowerCase();
  return (name.includes(said) ? name : `${said} ${name}`).replace(" oz", "\u00a0oz");
}
/** One outfit from "locket opera" or "vow absinthe=cotton-velvet/emerald": its designs, its title, and its fabric when every piece is in the same one. */
function sewnOf(look) {
  const parts = look.split(" ").map((x) => x.split("=")), ids = parts.map(([id]) => id), [last, other] = parts.at(-1), of = (id, own) => own || pieces.find((p) => p.id === id).fabric, fabric = of(last, other), one = parts.every(([id, own]) => of(id, own) === fabric);
  return Object.freeze({ ids: Object.freeze(ids), title: and(ids.map((id, i) => (i ? nameOf(id)[0].toLowerCase() + nameOf(id).slice(1) : nameOf(id)))), fabric, inFabric: one ? `in ${fabricWords(fabric)}` : "" });
}
export const PROFILES = Object.freeze(Object.fromEntries(SEAMSTRESSES.map(({ id, years }) => {
  const [face, paper, ink, accent, frame, since, story, now, sewn, other] = rows[id], [note, review, from] = notes[id];
  return [id, Object.freeze({
    face, paper, ink, accent, frame, since, dark: parseInt(paper.slice(1, 3), 16) < 90, story: story.replace("{years}", years), now, note, review, from,
    cover: `media/seamstresses/${id}.webp`, sheet: `media/seamstresses/${id}-work.webp`, sewn: Object.freeze(sewn.map(sewnOf)), other: Object.freeze(other),
  })];
})));
export const profileOf = (id) => PROFILES[id] || null;

/** A profile made on this browser has no colours of its own yet: the collective's. */
const PLAIN = { face: "abril", paper: "#fbf3e6", ink: "#2d2018", accent: "#7a2a1c", frame: "print", dark: false, sewn: [], other: [] };
export const lookOf = (p) => profileOf(p.id) || { ...PLAIN, cover: p.photo };
/** Put the person's own colours and lettering on an element (css/seamstresses.css reads them). */
export function dress(el, look) {
  for (const key of ["paper", "ink", "accent"]) el.style.setProperty(`--sm-${key}`, look[key]);
  el.style.setProperty("--sm-face", `"label ${look.face}"`);
  el.style.setProperty("--sm-size", FACES[look.face]);
  el.dataset.frame = look.frame;
  el.dataset.face = look.face;
  el.classList.toggle("is-dark", look.dark);
  return el;
}
/** The woven label with their name on it. */
export function label(p, tag = "h3") {
  const l = document.createElement(tag === "strong" ? "span" : "div"), name = document.createElement(tag), town = document.createElement("small");
  l.className = "sm-label"; name.className = "sm-who"; name.textContent = p.name; town.textContent = p.town;
  l.append(name, town);
  return l;
}
