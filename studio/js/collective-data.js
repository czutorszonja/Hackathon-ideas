// Public demo catalogue shared with the no-key model. Keep browser storage,
// the fitting engine and 3D rendering out of the worker.
import { editions } from "./editions.js";

const designer = {
  "Nocturne Lane": "Partner designer", "Plain Meridian": "Partner designer", "SZUGAR": "In-house",
  "Mira Varga": "Independent", "Juno Lin": "Independent",
};
const sleeve = (profile, length = "wrist") => [{ kind: "sleeve", cut: { sleeve: { length, profile } } }];
const bodice = (style) => [{ kind: "bodice", cut: { neck: { style }, shoulder: { style: "set" }, body: { fit: "fitted", length: "waist", waistLap: true } } }];
const skirt = (length, silhouette, {shape={},drape,...detail}={}) => [
  {kind:"skirt-base", cut:{hemLip:true}}, {kind:"skirt-length", drape, cut:{skirt:{length,silhouette,...shape},...detail}}
];
const trousers = [{kind:"shorts-base", cut:{hemLip:true}}, {kind:"trouser-leg", cut:{leg:{ length:"ankle", silhouette:"wide" }}}];
export const entries = [
  ["vesper", "Vesper sleeves", "Nocturne Lane", 23, sleeve("bishop"), "ponte-roma/plum",
    "Full bishop sleeves gather at the wrist. Try them on a sharp, high-neck top.", "baroque gothic purple bishop gathered romantic historical cosplay dramatic victorian 1800s"],
  ["axis", "Axis high neck", "Plain Meridian", 29, bodice("stand"), "nylon-ripstop/graphite",
    "Wear the stand collar with bare arms or add a dramatic sleeve.", "modern graphite metallic look high neck minimal technical futuristic structured"],
  ["opera", "Opera maxi", "Mira Varga", 35, skirt("maxi","a-line",{
    drape:"fluid",shape:{folds:"smooth",extraCm:6},asym:{side:"right",hemCm:7},slits:[{at:"left-front",heightCm:50}]
  }), "cotton-velvet/garnet",
    "A slanted hem and a slit over the left leg. Unzip the ankle-skimming flare to reveal a mini.", "baroque gothic victorian historical 1800s velvet romantic red flared maxi evening cosplay slit asymmetric"],
  ["noir", "Noir square neck", "SZUGAR", 27, bodice("square"), "silk-crepe-de-chine/black",
    "The open square neckline leaves space for a choker. Wear it alone or add sleeves.", "gothic romantic modern square neck evening black silk blouse fitted vintage"],
  ["aria", "Aria bell sleeves", "Nocturne Lane", 25, sleeve("bell"), "silk-crepe-de-chine/ivory",
    "Cut narrow at the upper arm, then flared towards the wrist. A fluid finish in ivory silk.", "baroque dramatic vintage ivory wedding bridal silk flared bell medieval historical cosplay 1800s"],
  ["halo", "Halo wide legs", "Plain Meridian", 33, trousers, "nylon-ripstop/ice",
    "Cool blue wide trousers in two parts. Unzip the legs to wear the shorts on their own.", "modern silver metallic look ice blue wide futuristic streetwear technical trousers"],
  ["ink-line", "Inkwell pencil skirt", "Juno Lin", 26, skirt("knee","straight"), "rigid-denim/indigo",
    "Two indigo panels make a knee-length column with a horizontal join above the knee.", "denim indigo modern minimal blue pencil streetwear tailored knee straight"],
  ["rose", "Rose puff sleeves", "Mira Varga", 20, sleeve("puff","elbow"), "viscose-challis/blush",
    "Rounded volume and a gathered edge. Add a little theatre to an everyday crew neck.", "pink puff romantic blush regency historical victorian 1800s cosplay gathered vintage cottagecore"],
  ["leaf", "Leaf boat neck", "SZUGAR", 24, bodice("boat"), "cotton-poplin/sage",
    "A wide boat neck in sage poplin. A simple base for a second maker’s sleeves.", "sage green modern cotton minimal boat neck blouse fitted everyday"]
];

const originalStyles = {
  vesper:"Historical", axis:"Streetwear", opera:"Evening", noir:"Evening", aria:"Bridal",
  halo:"Streetwear", "ink-line":"Tailoring", rose:"Romantic", leaf:"Tailoring"
};
const originals = entries.map(([id, name, maker, price, parts, fabric, description, tags], image) =>
  ({ id, name, maker, group: designer[maker], price, parts, fabric, description, tags, image, style:originalStyles[id],
    ...(id==="vesper" ? {finishing:"a tone-on-tone floral print"} : null) }));

// The atelier: one pair of tailored shorts, complete on its own, and three legs that zip on inside its hem.
// Each piece is a garment of its own (its own cloth, colour, shape and details); all four meet at the one ring
// (decor/trousers.js RING), so any leg goes on the shorts. Photographed on media/collective/atelier-fitted.webp.
const legs = (silhouette, length, drape, details={}) => [{kind:"trouser-leg", drape, cut:{leg:{silhouette, length, ...details}}}];
const atelier = [
  ["atlas", "Atlas shorts", "SZUGAR", 32, "Tailoring", [{kind:"shorts-base", cut:{hemLip:true}}], "wool-crepe/ink",
    "High-waisted tailored shorts in ink wool crepe: one soft pleat, slanted pockets, a pressed crease. Complete on their own; a pair of legs zips on inside the hem, where nothing of the join shows.",
    "tailored shorts ink black wool crepe high waist pleat pressed crease smart evening office minimal capsule base"],
  ["meridian", "Meridian legs", "SZUGAR", 25, "Tailoring", legs("straight","ankle","crisp"), "wool-crepe/ink",
    "Slim straight legs in the same ink wool crepe, with a pressed crease. On the Atlas shorts they make one pair of cigarette trousers.",
    "slim straight cigarette trousers ink black wool tailored ankle crease evening office minimal"],
  ["tide", "Tide legs", "SZUGAR", 27, "Evening", legs("wide","floor","fluid"), "silk-crepe-de-chine/ivory",
    "Palazzo legs to the floor in ivory silk crepe de chine, falling from the hem of the shorts in long soft folds.",
    "palazzo wide floor silk ivory cream fluid evening wedding bridal elegant flowing"],
  ["orb", "Orb legs", "SZUGAR", 27, "Evening", legs("balloon","cropped","crisp",{cuff:"band"}), "cotton-velvet/garnet",
    "A sculptural balloon in garnet cotton velvet, gathered into a flat band at mid-calf.",
    "balloon sculptural velvet garnet red wine cropped band volume evening statement party"],
].map(([id, name, maker, price, style, parts, fabric, description, tags], image) =>
  ({ id, name, maker, group: designer[maker], price, style, parts, fabric, description, tags, image, sheet:"atelier", grid:2, own:true }));

// The other six of the in-house twelve: three sleeves for the in-house tops, one tailored mini cut with the lip
// hem (the one base whose pattern really cuts the lip that laps the hem zip) and two lengths that zip onto it.
// Each is a garment of its own and makes a different garment on its base; the interest is in the cut alone
// (a deep cuff, a full sleeve head, a clean curve, a back vent). Dusk is a maxi plus 4 cm, which drafts to the floor
// less 2 cm on every height. Photographed on media/collective/twelve-fitted.webp.
const sleeves = (profile, length, drape, details={}) => [{kind:"sleeve", drape, cut:{sleeve:{profile, length, ...details}}}];
const length = (silhouette, to, drape, {shape={}, ...details}={}) => [{kind:"skirt-length", drape, cut:{skirt:{silhouette, length:to, ...shape}, ...details}}];
const twelve = [
  ["quill", "Quill sleeves", "SZUGAR", 25, "Tailoring", sleeves("straight","wrist","crisp",{cuff:{type:"band",lenCm:12}}), "wool-crepe/ink",
    "Long, close sleeves in ink wool crepe that end in a deep fitted cuff. On the Noir square neck they make a sharp evening shirt.",
    "tailored long close fitted sleeves deep cuff ink black wool crepe shirt sharp evening office minimal modern"],
  ["sonnet", "Sonnet sleeves", "SZUGAR", 26, "Romantic", sleeves("custom","wrist","medium",{shape:{elbow:1.45,wrist:0.9,hem:0.62},folds:"smooth",cuff:{type:"band",lenCm:20}}), "silk-crepe-de-chine/black",
    "A Juliet sleeve cut plain in black silk crepe de chine: full from the shoulder to the elbow, then gathered into a long close cuff down the forearm.",
    "romantic renaissance inspired modern juliet sleeves full head long fitted cuff forearm black silk evening historical period elegant"],
  ["vault", "Vault sleeves", "SZUGAR", 23, "Tailoring", sleeves("custom","elbow","crisp",{shape:{elbow:1.4,wrist:1,hem:1.2},folds:"smooth"}), "cotton-poplin/white",
    "Elbow-length sleeves in white cotton poplin, cut to stand away from the arm in one clean curve. The shape is all in the seam.",
    "sculpted sculptural architectural structured short elbow sleeves white cotton poplin crisp clean curve minimal modern statement"],
  ["plinth", "Plinth mini", "SZUGAR", 30, "Tailoring", [{kind:"skirt-base", cut:{hemLip:true,slits:[{at:"cb",heightCm:8}]}}], "wool-crepe/ink",
    "A tailored mini in ink wool crepe with a short vent at the back, complete on its own. Its hem is cut with a 4 cm lip that laps the zip, so a length goes on underneath and the zip never shows.",
    "tailored mini skirt short ink black wool crepe lip hem back vent clean smart office minimal capsule base"],
  ["pillar", "Pillar panel", "SZUGAR", 27, "Tailoring", length("straight","midi","crisp",{shape:{extraCm:8},slits:[{at:"cb",heightCm:24}]}), "wool-crepe/ink",
    "A straight column to mid-calf in the same ink wool crepe, with a vent at the back to walk in. On the Plinth mini it makes one pencil midi.",
    "column pencil midi straight skirt mid calf back vent ink black wool crepe tailored office minimal slim"],
  ["dusk", "Dusk panel", "SZUGAR", 28, "Evening", length("a-line","maxi","fluid",{shape:{extraCm:4,folds:"smooth"}}), "silk-crepe-de-chine/black",
    "An A-line to the floor in black silk crepe de chine, falling from the hem of the mini in long soft folds. On the Plinth mini it makes an evening skirt.",
    "evening skirt floor length maxi long fluid flared silk black gown formal black tie opera elegant flowing"],
].map(([id, name, maker, price, style, parts, fabric, description, tags], image) =>
  ({ id, name, maker, group: designer[maker], price, style, parts, fabric, description, tags, image, sheet:"twelve", grid:3, own:true }));

// SZUGAR designs are symmetric at this stage: left and right mirror each other. The makers' records stay as they
// wrote them (the rows above, editions.js); LEVELLED gives each one-sided design its balanced cut and words when the
// catalogue is built, so nothing is deleted or rewritten at its source. Each adapted item carries `levelled`, one
// line on what changed. EXCLUDED names designs that could not be adapted and are left out of the catalogue (none so
// far: every one-sided design had a balanced alternative that keeps its character).
const recut = (parts, kind, fn) => parts.map((p) => (p.kind === kind ? { ...p, cut: fn(JSON.parse(JSON.stringify(p.cut || {}))) } : p));
export const LEVELLED = Object.freeze({
  opera: { was: "a slanted hem and a slit over the left leg", now: "a level hem and a lapped centre-front slit",
    parts: (parts) => recut(parts, "skirt-length", (c) => { delete c.asym; c.slits = [{ at: "cf", heightCm: 50 }]; return c; }),
    description: "A level hem and a lapped centre-front slit that parts as you walk. Unzip the ankle-skimming flare to reveal a mini.",
    tags: "baroque gothic victorian historical 1800s velvet romantic red flared maxi evening cosplay slit" },
  // the point goes: a curved hem, a shirt tail lower behind, the same on both sides
  sirocco: { was: "a point off centre, one side dipping lower", now: "a curved hem, a little lower at the back, the same on both sides",
    parts: (parts) => recut(parts, "skirt-length", (c) => { delete c.asym; c.hem = { shape: "curve", backCm: 12 }; return c; }),
    description: "A rust skirt with a curved hem, a little lower at the back. Light cloth and deep folds, so it moves when you do.",
    tags: "rust pointed terracotta burnt orange handkerchief midi flowing boho festival earthy" },
  wake: { was: "a high-low hem, short in front and sweeping low behind", now: "a level hem with its fullness kept at the back",
    parts: (parts) => recut(parts, "skirt-length", (c) => { c.hem = { shape: "level" }; return c; }),
    description: "I cut it clear of the floor so I could see my shoes. The ivory silk sweeps full and even as you walk.",
    tags: "bridal silk ivory wedding full sweep ceremony romantic bride", finishing: "extra fullness in the back" },
  icebreak: { was: "a boat neck sloped down on one side and a collar folded over one shoulder", now: "a level boat neck and a collar folded over both shoulders",
    parts: (parts) => recut(parts, "bodice", (c) => { delete c.asym; return c; }),
    description: "A wide, level boat neck, sleeveless. Add a pair of black lantern sleeves for contrast.",
    tags: "origami architectural white angular folded pearl structural modern neutral minimalist bridal",
    finishing: "folded collar overlay over both shoulders" },
  fold: { was: "a crossover overlay tied at one side", now: "two folded panels meeting in a tie at centre front",
    tags: "origami ivory angular modern minimalist sculptural tailoring architectural v neck white",
    finishing: "folded overlay from both shoulders, tied at centre front" },
  hibiscus: { was: "a crossover overlay knotted at one side", now: "a folded overlay knotted at centre front",
    description: "An airy V-neck blouse cut in rust challis. A tropical print and a front knot dress up the sample.",
    tags: "tropical hibiscus floral rust orange holiday summer botanical crop resort beach flower",
    finishing: "botanical print, folded overlay and a knotted sash at centre front" },
  absinthe: { was: "a slit placed off centre over one leg", now: "a centre-back slit",
    parts: (parts) => recut(parts, "skirt-length", (c) => { c.slits = [{ at: "cb", heightCm: 42 }]; return c; }),
    description: "A single centre-back slit breaks the long green column, deep enough to show a boot on the step." },
  ledger: { was: "an offset slit over the left leg and a slanting button edge", now: "a lapped centre-back vent and a row of buttons down the centre front",
    parts: (parts) => recut(parts, "skirt-length", (c) => { c.slits = [{ at: "cb", heightCm: 21 }]; return c; }),
    description: "A narrow pencil that skims the knee, horn buttons down the centre front. A lapped vent at the back opens as you walk.",
    finishing: "horn buttons down the centre front, a lapped vent at centre back" },
});
export const EXCLUDED = Object.freeze([]);
const levelled = (item) => {
  const L = LEVELLED[item.id];
  if (!L) return item;
  const { was, now, parts, ...words } = L;
  return { ...item, ...words, parts: parts ? parts(item.parts) : item.parts, levelled: `Levelled for SZUGAR's symmetric stage: the maker's ${was} became ${now}.` };
};
export const pieces = [...originals, ...atelier, ...twelve, ...editions].filter((p) => !EXCLUDED.includes(p.id)).map(levelled);

// The two-piece designs use the same names in the local picker and in Ask.
/** The pattern of one piece of a two-piece design, bought alone: the two together cost less than the two apart. */
export const alone = price => Math.min(price,Math.max(20,Math.round(price*.7)));
export function zipPart(item) {
  const part=item.parts[1];
  if (!part) return null;
  const skirt = part.kind==="skirt-length";
  const name = skirt ? item.name.replace(/ skirt$/, "")+" panel" :
    item.name.replace(/ (trousers|culottes|cargos|jeans|palazzos|Bermudas|flares|legs)$/, "")+" legs";
  return {...item, id:item.id+"-zip", name, parts:[part], price:alone(item.price), set:item};
}
/** The other piece of the same design by itself: its mini, or its shorts. */
export function basePart(item) {
  const part=item.parts[0];
  if (item.parts.length<2) return null;
  const name = item.name.replace(/( (maxi|pencil|circle|column|wide))? (skirt|trousers|culottes|cargos|jeans|palazzos|Bermudas|flares|legs)$| maxi$/, "")+(part.kind==="skirt-base" ? " mini" : " shorts");
  return {...item, id:item.id+"-base", name, parts:[part], price:alone(item.price), set:item};
}

// Resolve whole public names or IDs only. Uploaded designs stay in the
// browser, where numbered results can still fit them. A matching set name
// takes precedence when its extension shares the title (Halo wide legs).
const publicNames = new Map();
for (const item of pieces) {
  for (const design of [item,zipPart(item),basePart(item)]) {
    if (!design) continue;
    const name=design.name.toLowerCase();
    if (!publicNames.has(name)) publicNames.set(name,design.id);
    publicNames.set(design.id,design.id);
  }
}
export const namedDesign = text => publicNames.get(text.trim().toLowerCase());
