// What is in each seamstress's profile pictures (studio/media/seamstresses): one wide picture of their own room, three pictures
// of what they sewed for SZUGAR on a dress stand in that room, and three of their other work: a catwalk, a stage, a shoot, outdoors.
// shoot.cjs photographs the clothes, compose.py puts them in the rooms. All clothes are ours; the rooms are free panoramas (CC0) from
// polyhaven.com. Nobody real is in any picture.
//
// A look: "design design=colour …". A place: "room@where", where = which way the camera looks (0 to 1, once round the room).
// (place/mood: this one picture in another light.) crop: f = whole, h = down to the knee, b = the top. turn: degrees the clothes are turned.
const FABRIC = { ink: "wool-crepe/ink", pearl: "wool-crepe/pearl", camel: "wool-crepe/camel", oxblood: "oxblood-crepe/oxblood", signal: "nylon-ripstop/signal", graphite: "nylon-ripstop/graphite", ice: "nylon-ripstop/ice",
  white: "cotton-poplin/white", navy: "cotton-poplin/navy", mustard: "cotton-poplin/mustard", sage: "cotton-poplin/sage", coral: "cotton-poplin/coral", black: "viscose-challis/black", rust: "viscose-challis/rust", teal: "viscose-challis/teal", blush: "viscose-challis/blush",
  stone: "cotton-drill/stone", khaki: "cotton-drill/khaki", indigo: "rigid-denim/indigo", wash: "rigid-denim/light-wash", jet: "rigid-denim/black", blue: "stretch-denim/mid-blue", ecru: "stretch-denim/ecru", emerald: "cotton-velvet/emerald", garnet: "cotton-velvet/garnet",
  midnight: "cotton-velvet/midnight", ivory: "silk-crepe-de-chine/ivory", champagne: "silk-crepe-de-chine/champagne", silk: "silk-crepe-de-chine/black", rose: "silk-crepe-de-chine/dusty-rose", sky: "cotton-chambray/sky", plum: "ponte-roma/plum", pink: "ponte-roma/hot-pink",
  tangerine: "ponte-roma/tangerine", lemon: "ponte-roma/lemon", vanilla: "ponte-roma/vanilla", cherry: "ponte-roma/cherry", espresso: "ponte-roma/espresso", marl: "ponte-roma/grey-marl", ponte: "ponte-roma/navy", noirponte: "ponte-roma/black", ember: "ember-twill/ember", caramel: "caramel-cotton/caramel" };

// the colour of each person's dress stand (and of the figure in their other pictures)
const linen = "#e6d8c2", white = "#f3f0ea", dark = "#2c211e", night = "#1f1a1c", clay = "#c8643c", tan = "#b88763", oak = "#a9764f", rosy = "#d9ab98";

// person: [stand, mood of the photographs, cover [place, side, turn, look], three in the room, three elsewhere]
const P = {
  ada: [linen, "pale", ["photo_studio_london_hall@.79", "l", 12, "aisle heirloom wake"],
    ["photo_studio_london_hall@.05 f 168 aisle heirloom wake", "photo_studio_london_hall@.85 h -8 pas-de-deux curtain", "photo_studio_london_hall@.49 h 10 clover aria wake"],
    ["piazza_san_marco@.2 f -14 clover=ivory eclipse=ivory", "catwalk f 0 aisle=ivory heirloom=ivory opera=ivory", "suburban_garden@.78 f 18 pas-de-deux=rose sirocco=rose"]],
  bea: [clay, "warm", ["decor_shop@.13", "l", 10, "remnant jukebox"],
    ["decor_shop@.3 h -16 remnant jukebox", "decor_shop@.58 b 8 ripple boro", "decor_shop@.8 h -8 daisy encore"],
    ["paper:#dd8f22 f 14 ripple jukebox=ember", "paper:#1d5a9c f -12 remnant=wash boro", "urban_alley_01@.62 f 10 daisy opera"]],
  cerys: [rosy, "warm", ["vestibule@.87", "l", 8, "pas-de-deux rose curtain"],
    ["vestibule@.3 f 10 pas-de-deux rose curtain", "vestibule@.86 f -10 slipstream atlas orb", "vestibule@.77 f 16 pas-de-deux sirocco"],
    ["stage:#1c2c78 f -8 pas-de-deux rose curtain", "dancing_hall@.1 f 12 slipstream opera", "dancing_hall@.72 f -14 slipstream sirocco=teal"]],
  clem: [linen, "mono", ["brown_photostudio_01@.375", "r", -10, "noir eclipse=silk"],
    ["brown_photostudio_01@.34 f -12 noir eclipse=silk", "brown_photostudio_01@.55 h 10 fold souffle=ivory opera=silk", "brown_photostudio_01@.95 h 0 noir wake"],
    ["catwalk f 0 noir=ivory souffle=ivory opera=ivory", "paper:#8f8d8a f 12 fold=silk opera=silk", "paper:#b79f7a f -12 noir=ember eclipse=ember"]],
  dele: [dark, "clean", ["brown_photostudio_07@.21", "r", -12, "beacon yard"],
    ["brown_photostudio_07@.31 f 10 beacon yard", "brown_photostudio_07@.5 f -10 axis glacier halo", "brown_photostudio_07@.46 b 14 remnant gantry"],
    ["paper:#dd5a1e f 10 remnant=ecru yard=ecru", "outdoor_umbrellas@.22 f -10 beacon=plum halo=pink", "rooftop_day@.33 f 8 beacon=signal gantry=signal"]],
  dora: [linen, "deep", ["christmas_photo_studio_07@.7", "l", 14, "vow opera"],
    ["christmas_photo_studio_07@.44 h -10 vow opera", "christmas_photo_studio_07@.71 h 8 clover meadow sunspoke", "christmas_photo_studio_07@.34 h -14 vow quill plinth pillar"],
    ["stage:#0f4a33 f 6 clover=white meadow amarena=garnet", "theater_01@.5 h -8 vow=champagne opera=champagne", "autumn_field@.6 f 12 vow=garnet souffle=garnet opera=garnet"]],
  farhan: [tan, "pale", ["warm_restaurant@.47", "r", -10, "vow absinthe"],
    ["warm_restaurant@.6 h 12 vow absinthe", "warm_restaurant@.33 f -8 overture encore", "warm_restaurant@.52 h 10 locket sonnet eclipse=silk"],
    ["quattro_canti@.44 f 8 leaf=emerald opera=emerald", "stage:#b4481a f -8 vow=pink rose=teal amarena=pink", "catwalk f 0 overture=midnight sarabande=midnight absinthe=midnight"]],
  freya: [linen, "pale", ["studio_country_hall@.57", "l", 10, "clover meadow sunspoke"],
    ["studio_country_hall@.35 f -10 clover meadow sunspoke", "studio_country_hall@.08 h 12 clover rose amarena", "studio_country_hall@.79 h -8 leaf gilt curtain"],
    ["symmetrical_garden@.6 f 10 clover=ivory meadow amarena", "autumn_park@.45 f -12 clover=vanilla meadow amarena=garnet", "paper:#eebdb2 f 8 ferry=white rose=white curtain=coral"]],
  giulia: [white, "cool", ["solitude_interior@.57", "r", -10, "locket plinth pillar"],
    ["solitude_interior@.11 f 8 locket plinth pillar", "solitude_interior@.36 f -12 leaf atlas meridian", "solitude_interior@.85 f 14 noir atlas tide"],
    ["catwalk f 0 locket=midnight opera=midnight", "piazza_bologni@.22 f -10 leaf=camel tram", "paper:#efe9df f 12 noir=ivory absinthe=ivory"]],
  hana: [linen, "deep", ["photo_studio_loft_hall@.33", "r", -14, "locket opera"],
    ["photo_studio_loft_hall@.17 h 172 locket opera", "photo_studio_loft_hall@.3 b 10 noir eclipse", "photo_studio_loft_hall@.62 h -10 vow absinthe=emerald"],
    ["catwalk f 0 noir sonnet opera=silk", "stage:#7c1020 f 10 overture=emerald souffle=emerald opera=emerald", "paper:#e8bfa4 f -12 vow=garnet eclipse=garnet"]],
  harriet: [linen, "cool", ["cayley_interior@.47", "r", -10, "hibiscus buoy sirocco=teal"],
    ["cayley_interior@.435 h 10 hibiscus buoy sirocco=teal", "cayley_interior@.36 b -8 ferry sirocco", "cayley_interior@.14 b 12 ferry citron match"],
    ["spiaggia_di_mondello@.05 f 10 apex match", "spiaggia_di_mondello@.42 f -10 ferry sirocco=sky", "santos_beach_pavillion@.5 h 8 clover=ivory ray=teal"]],
  imogen: [oak, "warm", ["combination_room@.33", "l", 10, "overture gilt opera"],
    ["combination_room@.05 f 160 overture gilt opera", "combination_room@.42 h -10 vow sarabande eclipse", "combination_room@.74 b 10 overture vesper curtain"],
    ["autumn_field@.3 f -12 overture sonnet opera=silk", "stage:#1a1a3a f 10 vow=garnet sarabande=garnet eclipse=garnet", "theater_01@.52 h 8 ferry=lemon gilt opera=champagne"]],
  isla: [linen, "warm", ["large_corridor@.585", "r", -10, "margin=indigo ink-line"],
    ["large_corridor@.73 f 10 margin=indigo ink-line", "large_corridor@.42 f -10 remnant gantry", "large_corridor@.52 h 12 overture plinth"],
    ["paper:#2464a8 f 10 overture match=oxblood", "catwalk f 0 overture quill gantry", "piazza_san_marco@.3 f -12 leaf=indigo ink-line"]],
  ivo: [linen, "deep", ["provence_studio@.22", "l", 12, "noir folio"],
    ["provence_studio@.17 h -10 noir folio", "provence_studio@.8/clean f 8 overture tram", "provence_studio@.68/clean h 12 noir atlas tide"],
    ["catwalk f 0 noir folio=silk", "venice_sunset@.12 f -10 margin=ecru folio", "paper:#ddcba9 f 12 leaf=ponte tram=ponte"]],
  joan: [oak, "warm", ["anniversary_lounge@.42", "l", 10, "leaf tram"],
    ["anniversary_lounge@.18 h -10 leaf tram", "anniversary_lounge@.6 b 10 margin plinth", "anniversary_lounge@.8 h -8 leaf ledger"],
    ["autumn_park@.7 f 10 overture=ivory tram=pearl", "stage:#13483a f -8 margin=marl tram=marl", "urban_street_01@.32 f 12 leaf=sky amarena"]],
  jonas: [night, "clean", ["empty_workshop@.55", "l", 10, "axis glacier gantry"],
    ["empty_workshop@.2 f -10 axis glacier gantry", "empty_workshop@.4 f 12 apex yard", "empty_workshop@.72 f -8 axis riot"],
    ["rooftop_day@.6 f 10 axis=signal glacier=signal gantry", "venetian_crossroads@.17 f -12 slipstream checkmate", "paper:#3a3f4b f 12 axis glacier=graphite gantry"]],
  kit: [white, "pale", ["old_room@.48", "r", -10, "icebreak shell plinth"],
    ["old_room@.76 f 10 icebreak shell plinth", "old_room@.29 f -12 fold sarabande ledger", "old_room@.6 f 12 icebreak flarepath atlas meridian"],
    ["paper:#dccfb2 f 12 overture=plum vesper opera=plum", "paper:#17324a f -10 icebreak souffle=ivory absinthe=pearl", "paper:#cfc8bb f 14 fold=marl ink-line=marl"]],
  lakshmi: [rosy, "pale", ["lebombo@.7", "l", 10, "aisle sonnet wake"],
    ["lebombo@.76 f -10 aisle sonnet wake", "lebombo@.87 f 12 clover lagoon curtain", "lebombo@.95 f -8 vow souffle opera"],
    ["palermo_sidewalk@.5 f 10 vow=teal lagoon opera=teal", "catwalk f 0 locket=cherry souffle=cherry opera=cherry", "residential_garden@.3 f -12 hibiscus quill=rust sirocco"]],
  leah: [dark, "cool", ["photo_studio_broadway_hall@.42", "l", 12, "noir opera"],
    ["photo_studio_broadway_hall@.36 f -10 noir opera", "photo_studio_broadway_hall@.83 f 10 vow eclipse", "photo_studio_broadway_hall@.48 h -12 locket encore"],
    ["dancing_hall@.12 f 10 noir=rose opera=rose", "catwalk f 0 locket=midnight absinthe=midnight", "golden_bay@.5 f -10 vow=garnet encore=garnet"]],
  marta: [white, "cool", ["colorful_studio@.47", "l", 12, "slipstream halo"],
    ["colorful_studio@.33 h -10 slipstream halo", "colorful_studio@.7 b 8 apex cherry gantry", "colorful_studio@.52 f 12 beacon boro"],
    ["venetian_crossroads@.36 f -10 axis glacier=signal halo=signal", "catwalk f 0 apex=ice glacier yard=ice", "paper:#a893e0 f 12 beacon=pink match=pink"]],
  maya: [white, "cool", ["glasshouse_interior@.2", "l", 10, "hibiscus ray"],
    ["glasshouse_interior@.3 b -8 hibiscus ray", "glasshouse_interior@.35 h 10 aisle aria wake", "glasshouse_interior@.78 h -10 slipstream halo"],
    ["autumn_field@.7 f 10 pas-de-deux=rose souffle=rose curtain=rose", "santos_beach_pavillion@.45 f -10 aisle sirocco=ivory", "simons_town_harbour@.93 f 12 axis ray=black"]],
  mei: [white, "pale", ["photo_studio_01@.23", "r", -10, "slipstream curtain"],
    ["photo_studio_01@.28 f 10 slipstream curtain", "photo_studio_01@.72 f -12 fold vault atlas tide", "photo_studio_01@.9 f 12 apex match"],
    ["paper:#a9d3ec f -10 apex=signal cherry halo=signal", "catwalk f 0 fold=white vault folio=white", "shanghai_bund@.55 f 12 ferry=white opera=stone"]],
  nell: [oak, "warm", ["witsand_woolshop@.76", "r", -10, "ferry sirocco"],
    ["witsand_woolshop@.28 h 12 ferry sirocco", "witsand_woolshop@.45 b -8 hibiscus rodeo sunspoke", "witsand_woolshop@.9 b 10 ferry orchard"],
    ["autumn_park@.25 f 10 hibiscus sunspoke=rust", "sunny_rose_garden@.49 f -10 clover meadow amarena", "spiaggia_di_mondello@.95 f 8 ferry=navy sirocco=navy"]],
  orla: [linen, "pale", ["lythwood_room@.6", "r", -8, "daisy amarena"],
    ["lythwood_room@.55 h 10 daisy amarena", "lythwood_room@.3 h -10 aisle aria wake", "lythwood_room@.77 b 12 ripple heirloom amarena"],
    ["dancing_hall@.7 f 10 daisy amarena", "suburban_garden@.62 f -10 clover rose=white amarena", "autumn_park@.6 f 12 ferry=ivory sirocco=vanilla"]],
  oscar: [linen, "pale", ["veranda@.54", "r", -10, "ferry orchard"],
    ["veranda@.46 h 10 ferry orchard", "veranda@.3 b -8 beacon buoy match", "veranda@.7 b 10 hibiscus citron sirocco"],
    ["wilderness_beach@.06 f 10 ferry=coral buoy orchard=stone", "suburban_garden@.2 f -10 apex=white match=white", "lakeside@.78 b 10 hibiscus=ivory ink-line"]],
  priya: [rosy, "pale", ["brown_photostudio_05@.27", "r", -12, "noir sonnet dusk plinth"],
    ["brown_photostudio_05@.44 f 10 noir sonnet eclipse=silk", "brown_photostudio_05@.14 f -8 clover souffle curtain", "brown_photostudio_05@.68 h 12 vow lagoon sirocco"],
    ["piazza_san_marco@.1 f 10 vow=coral lagoon=coral sirocco=coral", "catwalk f 0 noir=midnight eclipse=midnight", "sunny_rose_garden@.52 f -10 clover=teal opera=teal"]],
  renee: [oak, "film", ["brown_photostudio_02@.65", "l", 10, "margin=indigo jukebox"],
    ["brown_photostudio_02@.22 f -10 margin=indigo jukebox", "brown_photostudio_02@.55 b 10 ripple opera", "brown_photostudio_02@.72 b -8 vow encore"],
    ["stage:#3a1d74 f 8 vow=pink absinthe=pink", "paper:#e0a11e f -10 margin=plum encore", "rooftop_night@.42 b 10 ripple=mustard ledger=mustard"]],
  ruth: [linen, "warm", ["reading_room@.87", "r", -10, "margin atlas meridian"],
    ["reading_room@.7 h 12 margin atlas meridian", "reading_room@.45 h -10 leaf quill plinth", "reading_room@.62 h 10 overture tram"],
    ["catwalk f 0 margin=camel tram", "paper:#dccfb2 f 12 overture=oxblood quill=oxblood ledger=oxblood", "stage:#6d1420 f -10 noir sonnet yard=silk"]],
  sana: [rosy, "pale", ["brown_photostudio_06@.78", "l", 12, "aisle wake"],
    ["brown_photostudio_06@.28 h 165 aisle wake", "brown_photostudio_06@.44 f -8 vow absinthe", "brown_photostudio_06@.06 h 10 locket heirloom opera"],
    ["courtyard@.45 f 10 vow=emerald opera=emerald", "catwalk f 0 aisle=white heirloom=white wake=white", "near_the_river_01@.35 f -10 pas-de-deux=rose eclipse=rose"]],
  sinead: [tan, "pale", ["lythwood_lounge@.6", "l", 12, "locket absinthe"],
    ["lythwood_lounge@.42 h -10 locket absinthe", "lythwood_lounge@.74 h 10 ripple atlas tide", "lythwood_lounge@.88 b -8 noir vesper absinthe"],
    ["golden_bay@.47 f 10 vow=emerald absinthe=emerald", "theater_01@.48 h 10 noir opera=silk", "symmetrical_garden@.5 f -10 leaf=camel quill=camel ledger=espresso"]],
  theo: [oak, "warm", ["pine_attic@.14", "r", -10, "overture tram"],
    ["pine_attic@.25 f 10 overture tram", "pine_attic@.8 f -10 margin yard", "pine_attic@.92 f 12 margin quill atlas"],
    ["autumn_park@.35 f 10 overture=camel quill=camel absinthe=camel", "studio_garden@.4 f -10 margin=navy tram=navy", "paper:#7a4526 f 12 leaf=camel ledger=espresso"]],
  tom: [linen, "clean", ["university_workshop@.42", "r", -10, "apex yard"],
    ["university_workshop@.68 f 10 apex yard", "university_workshop@.3 h -10 beacon=mustard flarepath halo", "university_workshop@.75 h 12 apex cherry match"],
    ["lakeside@.7 b 8 beacon=navy buoy folio=white", "autumn_park@.8 f -10 apex yard=graphite", "paper:#5fa0c4 f 12 beacon citron yard=navy"]],
  vex: [night, "deep", ["neon_photostudio@.49", "r", -10, "axis checkmate"],
    ["neon_photostudio@.41 h 10 axis checkmate", "neon_photostudio@.52 b -8 remnant riot", "neon_photostudio@.95 f 12 slipstream glacier checkmate"],
    ["stage:#3a1a6e f -8 axis=signal gantry", "golden_bay@.44 f 10 axis riot", "paper:#ece6da f -12 axis=cherry riot"]],
  wen: [white, "clean", ["brown_photostudio_03@.34", "r", -10, "fold ledger"],
    ["brown_photostudio_03@.16 f 10 fold ledger", "brown_photostudio_03@.58 h -12 leaf shell atlas meridian", "brown_photostudio_03@.7 h 10 icebreak plinth"],
    ["paper:#e6ddcd f 12 fold ledger", "catwalk f 0 fold=white shell=pearl opera=ivory", "paper:#7fa29b f -10 fold=ivory souffle=ivory ink-line=ivory"]],
  zola: [night, "pale", ["boma@.42", "l", 12, "beacon amarena"],
    ["boma@.66 h -10 beacon amarena", "boma@.84 f 10 daisy jukebox", "boma@.5 h -12 beacon citron boro"],
    ["stage:#14307c f 8 overture=mustard citron opera=mustard", "rooftop_day@.45 f -10 overture=caramel tram=caramel", "paper:#e8b01c f 12 daisy jukebox=pink"]],
};

const wear = (words) => words.map((w) => { const [id, c] = w.split("="); return c ? [id, FABRIC[c]] : [id]; });
/** Every picture of every person, with where it is taken and how the clothes in it are photographed. */
export const PEOPLE = Object.fromEntries(Object.entries(P).map(([who, [tone, mood, cover, own, other]]) => {
  const cell = (line, n) => { const [spot, crop, turn, ...look] = line.split(" "), [place, light] = spot.split("/"); return { key: `${who}-${n}`, place, crop, yaw: +turn, look, stand: n < 4, mood: light || (n < 4 ? mood : mood === "mono" ? "clean" : mood === "deep" ? "warm" : mood) }; };
  return [who, { tone, shots: [{ key: `${who}-0`, place: cover[0], crop: "c", side: cover[1], yaw: cover[2], look: cover[3].split(" "), stand: true, mood }, ...own.map((l, i) => cell(l, i + 1)), ...other.map((l, i) => cell(l, i + 4))] }];
}));
/** The frame (cm) the studio camera takes: from the top of the stand or of the head, down to the crop. */
export const FRAME = { c: [164, 60, 64], f: [190, -8, 64], h: [186, 44, 60], b: [186, 78, 56] };
export const shots = () => Object.entries(PEOPLE).flatMap(([who, p]) => p.shots.map((s) => {
  const [top, bottom, half] = FRAME[s.crop], h = s.crop === "c" ? 900 : 1000; // (width : height = what is seen, so a centimetre is the same everywhere)
  return { ...s, who, tone: p.tone, wear: wear(s.look), top, bottom, half, h, w: Math.round((h * 2 * half) / (top - bottom)) };
}));
if (process.argv[2] === "--json") console.log(JSON.stringify(shots()));
