// themes.js: how a style brief finds a design when it does not use the maker's own words.
// Pure data, no DOM. The collective's search (collective.js matchBrief) reads it, so the
// marketplace box, the no-key script and a visitor's own AI all find the same pieces.
//
//   SYNONYMS  words that mean the same here; a brief and a tag match on any of a row.
//   MOODS     more words for each design: occasions, themes and seasons it suits. The maker's
//             own tags (collective-data.js, editions.js) come first and count for more.
//   NEAR      for a word no design carries, the words to look for instead. The answer then
//             says it is the closest, not an exact match.
//   PHRASES   two or more words read as one.
//   NOISE     words that say nothing about a garment.

export const PHRASES = [
  // a wedding dress is for the bride, whoever else is named
  [/(?!.*\b(?:wedding dress(?! code)|bridal|bride's|i'? ?m getting married)\b)(?=.*\b(?:guest|invited|mother|mum|mom|son|daughter|granddaughter|grandson|niece|nephew|sister|brother|friend|cousin|colleague|attend(?:ing)?|(?:going|wear) to an?)\b|.*\bnot the bride\b)(?=.*\b(?:wedding|marriage|married|marrying)\b)^.*\b(?:wedding|marriage|(?:getting |is |gets )?(?:married|marrying))\b/g, (m) => `${m.replace(/\b(?:wedding|marriage|married|marrying|bride|groom)\b/g, " ")} weddingguest`],
  [/\bfairy ?-?tales?\b/g, "fairytale"], [/\bsci ?-?fi\b|\bscience fiction\b/g, "scifi"],
  [/\b(guest (at|for) (a |my |the )?.{0,20}wedding|wedding guest)\b/g, "weddingguest"],
  [/\b(red carpet|black tie|white tie)\b/g, "gala"], [/\b(?:catwalk|runway|fashion show)\b/g, "dramatic"], [/\b(halloween|costume|masquerade) (?:party|ball)\b/g, "$1"], [/\bnight out\b|\bgoing[- ]out\b|\bgo out\b|\bnew year'?s?( eve)?\b|\bhen (do|party)\b/g, "party"],
  [/\bjob interviews?\b/g, "office"], [/\bdate night\b|\bfirst date\b/g, "date"], [/\bgarden party\b/g, "garden"],
  [/\bmarie antoinette\b|\bversailles\b|\bbridgerton\b/g, "rococo"], [/\bwild west\b/g, "western"],
  [/\bflower power\b/g, "hippie"], [/\brock ?(and|&|n|'n'?) ?roll\b/g, "rock"], [/\b(ice|snow) queen\b/g, "snow princess"],
  [/\bv ?-?necks?(line)?\b/g, "vneck"], [/\bt ?-?shirts?\b|\btees?\b/g, "top"], [/\bhigh ?-?necks?\b|\bturtle ?necks?\b|\bpolo ?necks?\b|\broll ?necks?\b/g, "highneck"], [/\bcap sleeves?\b/g, "short sleeves"], [/\b(wide|flowy|flowing|flared) sleeves?\b/g, "bell sleeves"], [/\bflowy\b/g, "flowing"],
  [/\boff ?-?the ?-?shoulders?\b/g, "boat"], [/\bfloor ?-?length\b|\bankle ?-?length\b|\bfull ?-?length\b/g, "maxi"],
  [/\bknee ?-?length\b/g, "knee"], [/\bpuff ?-?ball\b/g, "puff"], [/\bwide ?-?legs?\b/g, "wide legs"], [/\bbell ?-?bottoms?\b/g, "flares"],
  [/\bold money\b|\bquiet luxury\b|\bstealth wealth\b|\blooks? expensive\b/g, "elegant tailored"], [/\b(little black dress|lbd)\b/g, "black dress"],
  [/\b(one|cold|bare) ?-?shoulders?\b|\bstrapless\b|\bhalter(?: ?-?neck)?\b|\boff ?shoulder\b/g, "bareshoulder"], [/\bpolka ?-?dots?(ted)?\b/g, "polkadot"], [/\bart ?-?deco\b/g, "artdeco"],
  [/\bharry potter\b|\bhogwarts\b/g, "wizard academia"], [/\bstar wars\b|\bstar trek\b|\bdune\b|\bmatrix\b|\bblade runner\b/g, "scifi"], [/\bwednesday addams\b|\btim burton\b|\bmorticia\b/g, "gothic"],
  [/\bgame of thrones\b|\blord of the rings\b/g, "medieval elf"], [/\b(alice in )?wonderland\b/g, "fairytale"], [/\b(?:neck(?:line)?|top)(?: is|'s| looks| feels)? (?:a bit |much |way |far )?too (?:low|deep|revealing)\b/g, "highneck"], [/\bhigh ?-?waist(ed)?\b|\b(low|mid|high) ?-?rise\b/g, ""], [/\bmother of the (bride|groom)\b/g, "weddingguest"],
  [/\b(my |a |our )?(best )?(friend|cousin|sister|brother|daughter|son|colleague|boss|niece|nephew|mum|dad|aunt|uncle)('?s| s)? wedding\b|\bwedding (next|this|in|on|to attend|invitation)\b/g, "weddingguest"],
  [/\b(movie|film|pop|rock) ?stars?\b|\bhollywood\b|\bcelebrity\b|\bsupermodel\b/g, "gala"], [/\b(my )?(grandma|granny|grandmother|nan|nana|great aunt)('?s| s)?\b/g, "vintage"],
  [/\blongest\b/g, "maxi"], [/\bshortest\b/g, "mini"], [/\btightest\b/g, "fitted"], [/\bwidest\b|\bfullest\b/g, "wide"], [/\bcrease ?-?(free|proof|resistant)\b|\bnon ?-?iron\b/g, "crease"],
  [/\b(?:no ?(?:body|one)) else(?: \w+){0,3}\b|\bone of a kind\b|\bone ?-?off\b/g, "unique"],
  [/\b(weird|cool|smart|bright|plain|bold|loud)(?:er|est)\b/g, "$1"], [/\b(edg|flash|funk|comf|fanc|dress|girl|float|sex|quirk|classi)(?:i)?(?:er|est)\b/g, (m, w) => (w === "classi" ? "classy" : `${w}y`)], [/\b(cut|simpl|loos|wid)(?:er|est)\b/g, "$1e"],
  [/\bsnatched\b/g, "fitted"], [/\b(?:drippy|drip|swag|swaggy|hype(?:beast)?)\b/g, "streetwear statement"], [/\b(?:k-?pop|jennie|blackpink)\b/g, "party cute streetwear"], [/\bkorean\b/g, "cute sleek"],
  [/\bmob wife\b/g, "statement velvet gala"], [/\bindie sleaze\b/g, "grunge disco"], [/\bstevie nicks\b/g, "witch seventies"], [/\bmarriage\b/g, "wedding"],
  [/\b(?:pub|bbq|barbecue|barbeque|school run|dog walk|sunday lunch|roast|bowling|cinema|movies?|groceries)\b/g, "casual"], [/\b(?:in-? ?laws|meet(?:ing)? (?:his|her|their|the) parents|restaurant)\b/g, "dinner"],
  [/\b(?:teachers?|lawyers?|solicitor|receptionist|bankers?|conference|presentation|parents'? evening)\b/g, "office"], [/\b(?:ski(?:ing)?|apres ?-?ski|snowboard(?:ing)?)\b/g, "winter snow"], [/\b(?:music video|on stage|photo ?-?shoot|gig)\b/g, "party statement"],
  // people and films, by the style they are known for
  [/\b(audrey )?hepburn\b|\bbreakfast at tiffany'?s\b/g, "elegant fifties"], [/\bmarilyn( monroe)?\b|\bgrace kelly\b/g, "fifties gala"], [/\b(kate middleton|princess diana|lady di|meghan markle|the crown)\b/g, "princess tailored"],
  [/\b(taylor swift|beyonc[eé]|lady gaga|dua lipa|rihanna|madonna|eurovision)\b/g, "party gala"], [/\bemily in paris\b/g, "parisian statement"], [/\bspice girls?\b|\bfriends tv\b/g, "nineties"], [/\babba\b|\bmamma mia\b|\bstudio 54\b/g, "disco seventies"],
  [/\bfrida( kahlo)?\b/g, "folk flower"], [/\b(harley quinn|joker)\b/g, "circus"], [/\b(catwoman|wonder woman|supergirl|batgirl|spider ?-?man|marvel)\b/g, "superhero"], [/\b(mary poppins|jane eyre|sherlock)\b/g, "victorian"],
  [/\b(jane austen|pride and prejudice|emma woodhouse)\b/g, "regency"], [/\b(downton abbey|peaky blinders)\b/g, "twenties"], [/\b(mad men|twiggy)\b/g, "sixties"], [/\b(elsa|frozen)\b/g, "snow princess"], [/\bsailor moon\b|\banime\b|\bmanga\b/g, "cute sailor"],
  [/\bget(?:ting)? married\b|\btying the knot\b/g, "wedding"], [/\b(coachella|glastonbury|burning man)\b/g, "festival"], [/\b(ascot|day at the races|the races|polo match|tea party|baby shower|bridal shower)\b/g, "garden weddingguest"], [/\bout ?doors?\b/g, "outdoor"], [/\bup ?-?cycled?\b/g, "upcycled"], [/\bdr(essed)? up\b/g, "party"],
];

const row = (s) => s.split(" ");
export const SYNONYMS = [
  // the words Codex's search began with
  "gothic goth dark vampire vampy", "purple violet aubergine plum lilac lavender mauve", "metallic chrome silver metal shiny",
  "sleek minimal minimalist minimalistic clean plain scandi scandinavian", "modern contemporary techwear technical", "victorian 1800s 19th historical period vintage",
  "baroque rococo ornate dramatic theatrical 1700s renaissance", "cosplay costume fantasy", "silk silky satin", "soft romantic romance dreamy",
  "sleeves sleeve", "bodice bodices top tops blouse blouses shirt shirts", "skirt skirts dress dresses gown gowns", "corset corsets corsetry bustier laced lacing",
  "trousers trouser pants legs slacks", "shorts bermuda bermudas", "puff puffs puffy",
  "embroidered embroidery embroideries", "poppy poppies", "wedding bridal bride", "racing racer motorsport moto motorbike",
  "retro sixties 60s 1960s mod", "seventies 70s 1970s", "pleats pleated pleating", "cargo cargos",
  "tartan plaid", "sport sports sporty sportswear gym workout running yoga training fitness exercise activewear athletic", "folk folklore traditional",
  "flower floral flowers flowery botanical", "stripe stripes striped stripy", "balloon barrel curved",
  "flared flare flares", "bishop billowing voluminous", "fringe fringes fringed tassels",
  // themes
  "fairytale fairytales storybook enchanted enchanting magical magic whimsical disney fairy fairies pixie ethereal",
  "princess princesses queen queens royal royalty regal palace prince duchess cinderella",
  "witch witches witchy wizard wizards sorceress magician", "elf elves elven elvish forest woodland woods hobbit druid nymph",
  "mermaid mermaids siren ocean underwater", "halloween spooky horror ghost skeleton", "pirate pirates buccaneer",
  "scifi space alien galaxy galactic spaceship robot cyborg futuristic future cyberpunk", "superhero superheroes hero heroine comic",
  "knight armour armor warrior viking dragon", "goddess greek roman grecian angel angelic", "steampunk clockwork",
  "ballet balletcore ballerina", "dance dancing dancer", "circus ringmaster masquerade carnival",
  // occasions
  "office work job interview interviews meeting meetings business corporate professional boardroom suiting smart",
  "party parties clubbing club nightclub cocktail cocktails birthday", "gala ball ballroom prom formal ceremony opera theatre",
  "date valentine valentines anniversary dinner", "beach holiday holidays vacation tropical cruise seaside honeymoon resort sea",
  "festival festivals gig gigs concert concerts rave", "modest hijab covered conservative", "casual everyday weekend basic basics simple daily comfy comfortable",
  "garden picnic brunch", "travel travelling traveling airport flight trip outdoor hiking camping safari", "western cowgirl cowboy rodeo ranch country",
  "preppy collegiate academia college university campus",
  // seasons and weather
  "winter winters snow snowy cold warm warmer cosy cozy christmas xmas", "summer summery hot heatwave sunny sunshine airy breezy lightweight",
  "autumn autumnal fall", "rain rainy waterproof showerproof",
  // moods
  "cute sweet girly kawaii feminine coquette barbie barbiecore", "elegant elegance classy chic sophisticated glamorous glam glamour luxurious luxury posh fancy dressy evening",
  "sexy sultry daring revealing", "loose baggy relaxed roomy oversized slouchy", "fitted tight bodycon close slim skinny",
  "sculptural architectural origami structural structured geometric angular", "hippie hippy boho bohemian", "edgy alternative grunge punk rock emo",
  "nautical sailor sailing breton marine coastal", "fifties 50s 1950s rockabilly pinup", "eighties 80s 1980s", "nineties 90s 1990s",
  "maxi long longer floor", "checked check checkerboard checkered gingham",
].map(row);

/** How a filed word is said back to the visitor. */
const SAID = { bareshoulder: "bare shoulder", polkadot: "polka dot", weddingguest: "wedding guest", fairytale: "fairy tale", scifi: "sci-fi", vneck: "v-neck", highneck: "high neck", artdeco: "art deco", cosplay: "costume" };
export const saidAs = (word) => SAID[word] || word;

export const MOODS = {
  vesper: "fairytale witch vampire halloween pirate autumn poet gala", axis: "scifi office winter spy biker rain",
  opera: "fairytale princess witch gala halloween winter date elegant", noir: "party date office witch elegant",
  aria: "fairytale elf princess goddess medieval boho", halo: "scifi festival party rain", "ink-line": "office casual",
  rose: "fairytale princess garden spring cute date", leaf: "office casual spring garden elf", vow: "fairytale princess elf gala party winter elegant",
  souffle: "fairytale princess goddess gala weddingguest elegant", eclipse: "fairytale princess mermaid gala weddingguest elegant winter",
  fold: "office gallery art party elegant winter", sarabande: "witch vampire halloween pirate circus fairytale",
  sirocco: "holiday pirate autumn elf boho", locket: "vampire witch party halloween date winter elegant", folio: "office casual",
  curtain: "fairytale princess dance spring date cute", apex: "superhero biker festival", glacier: "scifi snow superhero festival mermaid rain",
  yard: "travel casual festival", remnant: "casual western festival", gantry: "festival casual", flarepath: "scifi superhero dragon festival",
  match: "garden nautical spring", beacon: "travel casual autumn rain", jukebox: "party dance festival casual western",
  meadow: "fairytale garden spring boho elf", clover: "fairytale elf princess garden spring", amarena: "garden dance date holiday cute cottagecore",
  aisle: "goddess party elegant sexy", gilt: "fairytale princess circus gala", absinthe: "gala party date witch winter elegant sexy weddingguest",
  overture: "fairytale princess circus steampunk pirate winter", encore: "party dance festival elegant", ferry: "holiday casual spring",
  heirloom: "fairytale princess goddess elf elegant modest", sunspoke: "fairytale garden boho spring casual cottagecore", lagoon: "fairytale mermaid princess eighties weddingguest cute",
  wake: "fairytale princess goddess dance gala mermaid", "pas-de-deux": "fairytale princess dance date cute weddingguest",
  rodeo: "dance hippie autumn", riot: "scottish highland halloween nineties festival winter", daisy: "hippie garden festival party spring cute",
  checkmate: "festival party ska", buoy: "french parisian holiday casual spring", ray: "mermaid goddess party weddingguest travel elegant modest",
  ledger: "office winter elegant", margin: "office twenties 1920s gatsby party steampunk weddingguest", shell: "dragon knight scifi gallery art fantasy gala",
  tram: "office autumn winter elegant travel", orchard: "holiday garden travel casual", icebreak: "snow princess goddess gallery art party winter elegant",
  citron: "holiday garden spring hippie cute", hibiscus: "honeymoon garden casual", slipstream: "biker superhero spy gym", boro: "casual travel",
  cherry: "party superhero dance eighties date cute", ripple: "party gallery art casual winter",
};

// Looked up by the word as SYNONYMS files it (the first word of its row).
export const NEAR = {
  corset: "fitted square victorian", ballgown: "maxi gala velvet", skater: "circle flared", capri: "cropped slim", peplum: "fitted square", sleeveless: "square boat highneck", bareshoulder: "boat square plunge", polkadot: "retro fifties circle", tutu: "ballet circle pleats", tulle: "ballet circle", sequins: "disco party metallic", glitter: "disco party metallic", sparkly: "disco party metallic", sparkle: "disco party metallic", sequin: "disco party metallic",
  feathers: "fringe party baroque", feather: "fringe party baroque", camouflage: "utility khaki cargo", camo: "utility khaki cargo", kimono: "sculptural wide silk", tank: "square crop sleek", cami: "square silk plunge", camisole: "square silk plunge", vesttop: "square crop",
  polo: "stand striped", bodysuit: "bodycon fitted", bridesmaid: "weddingguest romantic silk", bridesmaids: "weddingguest romantic silk", christening: "weddingguest garden elegant", baptism: "weddingguest garden elegant", communion: "weddingguest garden elegant",
  flapper: "gatsby fringe", artdeco: "gatsby sculptural gold", regency: "romantic rococo puff", classic: "tailored elegant sleek", timeless: "tailored elegant sleek", lolita: "puff rococo cute", vaporwave: "eighties scifi", clown: "circus checked", nun: "modest black highneck", vicar: "highneck black",
  fairytale: "romantic baroque princess puff ballet flared", princess: "fairytale baroque romantic puff gala", cosplay: "baroque victorian gothic fairytale",
  witch: "gothic victorian baroque black", elf: "fairytale green romantic folk", mermaid: "teal flared scifi silk", halloween: "gothic witch victorian",
  pirate: "baroque victorian bishop nautical", scifi: "metallic modern sculptural", superhero: "racing metallic red fitted",
  knight: "sculptural metallic victorian", goddess: "silk ivory maxi romantic", steampunk: "victorian baroque caramel", workwear: "utility tailored", ballet: "romantic pink silk", dance: "flared circle ballet",
  circus: "baroque victorian striped", medieval: "victorian baroque bishop bell", egyptian: "goddess gold maxi", japanese: "sculptural minimal silk", western: "folk denim fringe",
  office: "tailored pencil sleek", party: "elegant velvet silk disco", gala: "elegant velvet maxi silk", weddingguest: "elegant silk romantic", date: "elegant romantic silk",
  beach: "summer flower linen", festival: "boho seventies statement", casual: "denim cotton sleek", garden: "flower summer cotton", travel: "utility denim casual",
  preppy: "tailored nautical", graduation: "tailored elegant", funeral: "black office", church: "modest elegant", ramadan: "modest maxi", eid: "elegant embroidered maxi",
  winter: "wool velvet", summer: "cotton viscose", autumn: "rust mustard wool", spring: "flower sage pink", rain: "ripstop",
  cute: "romantic pink puff", elegant: "velvet silk gala", sexy: "slit plunge fitted velvet", modest: "maxi highneck wrist", loose: "wide balloon", fitted: "pencil",
  twenties: "elegant silk fringe", "1920s": "elegant silk fringe", gatsby: "elegant silk fringe", forties: "tailored retro", "1940s": "tailored retro", fifties: "circle retro", eighties: "puff statement", nineties: "denim edgy",
  edgy: "gothic black utility", hippie: "seventies folk flower", nautical: "striped navy", neon: "statement orange", colourful: "statement folk", colorful: "statement folk", bright: "statement orange",
  leather: "biker black", lace: "bridal embroidered", leopard: "statement", animal: "statement", emo: "gothic", mystical: "fairytale witch", heavenly: "goddess silk", dramatic: "baroque",
  unique: "sculptural", unusual: "sculptural", quirky: "sculptural retro", artistic: "sculptural art", weird: "sculptural", tomboy: "tailored utility", masculine: "tailored utility", androgynous: "tailored utility",
  sustainable: "upcycled", eco: "upcycled", recycled: "upcycled", patchwork: "upcycled", hungarian: "folk embroidered", scottish: "tartan", parisian: "striped sleek",
};

export const NOISE = row("list add put change swap switch make replace attach keep the my and from match looking something you where style styles options clothing clothes creations look looks me what with your designer designs want would please also like really have like piece pieces made for any find search show can browse collection collective marketplace "
  + "are there some anything someone thing things nice lovely beautiful pretty boring isn aren wasn doesn didn hasn too also all every everything instead meant mean goes well proper properly brand brands label labels ones it's that's today's expensive dearest dear priciest costly smth sth good great cool best amazing perfect kind sort type types bit little very much more most that this these those which who how when will should could need wanted wants looking gonna going get got give wear wearing worn sell sells selling buy buying available garment garments outfit outfits item items product products cheap cheaper cheapest budget affordable price prices under below above nothing between less than pounds pound max maximum maybe perhaps just only one two three first second third few lot lots other others another else different new wedding's "
  + "in on at to of is it its be do does did not don't but or so if then than as by an a i im i'm i'd id ive i've we our us they them he she her him his hers theirs myself yourself today tomorrow tonight next week month year years old time hello hey hi thanks thank ok okay yes please tale tales inspired inspiration vibe vibes vibey theme themed esque ish feel feeling feels aesthetic core mood sale stock hand idea ideas girl girls lady ladies woman women female friendly waisted waist rise capsule wardrobe suggest suggestion recommend recommendation suitable suits event occasion occasions around over into onto out off up down without usually normally often sometimes always preferably obviously ideally hopefully definitely literally honestly basically totally absolutely probably mostly back front design designed big day days mannequin figure model dummy about though called name night afternoon morning shows event events wear rather matching coordinating slay queen vibes likes divorce trip robe drag searching love loves loved mum mums mom moms mother mothers daughter daughter's daughters sister sisters aunt auntie cousin niece wife girlfriend boyfriend husband partner friend friends friend's mate boss family granddaughter paris london rome milan york city town");
