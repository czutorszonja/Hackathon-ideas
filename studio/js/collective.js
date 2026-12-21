// Fictional makers, real SZUGAR pattern specifications. A listing contains a cut and
// cloth, never the seller's measurements, photo references, scan, prompt or credentials.
import { asFace, cloth, fabrics, findColour, requestedColour, wornCloth } from "./swatches.js";
export { fabrics } from "./swatches.js";
import { baseOf, slotOf } from "./assembly.js";
import { editions } from "./editions.js";

const designer = {
  Pipacs: "Partner designer", Kavics: "Partner designer", "SZUGAR": "In-house",
  "Mira Varga": "Independent", "Juno Lin": "Independent",
};
const sleeve = (profile, length = "wrist") => [{ kind: "sleeve", cut: { sleeve: { length, profile } } }];
const bodice = (style) => [{ kind: "bodice", cut: { neck: { style }, shoulder: { style: "set" }, body: { fit: "fitted", length: "waist", waistLap: true } } }];
const skirt = (length, silhouette, {shape={},drape,...detail}={}) => [
  {kind:"skirt-base", cut:{}}, {kind:"skirt-length", drape, cut:{skirt:{length,silhouette,...shape},...detail}}
];
const trousers = [{kind:"shorts-base", cut:{}}, {kind:"trouser-leg", cut:{leg:{ length:"ankle", silhouette:"wide" }}}];
const entries = [
  ["vesper", "Vesper sleeves", "Pipacs", 12, sleeve("bishop"), "ponte-roma/plum",
    "Full bishop sleeves gather at the wrist. Try them on a sharp, high-neck top.", "baroque gothic purple bishop gathered romantic historical cosplay dramatic victorian 1800s"],
  ["axis", "Axis high neck", "Kavics", 18, bodice("stand"), "nylon-ripstop/graphite",
    "Wear the stand collar with bare arms or add a dramatic sleeve.", "modern graphite metallic look high neck minimal technical futuristic structured"],
  ["opera", "Opera maxi", "Mira Varga", 24, skirt("maxi","a-line",{
    drape:"fluid",shape:{folds:"smooth",extraCm:6},asym:{side:"right",hemCm:7},slits:[{at:"left-front",heightCm:50}]
  }), "cotton-velvet/garnet",
    "A slanted hem and a slit over the left leg. Unzip the ankle-skimming flare to reveal a mini.", "baroque gothic victorian historical 1800s velvet romantic red flared maxi evening cosplay slit asymmetric"],
  ["noir", "Noir square neck", "SZUGAR", 16, bodice("square"), "silk-crepe-de-chine/black",
    "The open square neckline leaves space for a choker. Wear it alone or add sleeves.", "gothic romantic modern square neck evening black silk blouse fitted vintage"],
  ["aria", "Aria bell sleeves", "Pipacs", 14, sleeve("bell"), "silk-crepe-de-chine/ivory",
    "Cut narrow at the upper arm, then flared towards the wrist. A fluid finish in ivory silk.", "baroque dramatic vintage ivory wedding bridal silk flared bell medieval historical cosplay 1800s"],
  ["halo", "Halo wide legs", "Kavics", 22, trousers, "nylon-ripstop/ice",
    "Cool blue wide trousers in two parts. Unzip the legs to wear the shorts on their own.", "modern silver metallic look ice blue wide futuristic streetwear technical trousers"],
  ["ink-line", "Inkwell pencil skirt", "Juno Lin", 15, skirt("knee","straight"), "rigid-denim/indigo",
    "Two indigo panels make a knee-length column with a horizontal join above the knee.", "denim indigo modern minimal blue pencil streetwear tailored knee straight"],
  ["rose", "Rose puff sleeves", "Mira Varga", 9, sleeve("puff","elbow"), "viscose-challis/blush",
    "Rounded volume and a gathered edge. Add a little theatre to an everyday crew neck.", "pink puff romantic blush regency historical victorian 1800s cosplay gathered vintage cottagecore"],
  ["leaf", "Leaf boat neck", "SZUGAR", 13, bodice("boat"), "cotton-poplin/sage",
    "A wide boat neck in sage poplin. A simple base for a second maker’s sleeves.", "sage green modern cotton minimal boat neck blouse fitted everyday"]
];

const originalStyles = {
  vesper:"Historical", axis:"Streetwear", opera:"Evening", noir:"Evening", aria:"Bridal",
  halo:"Streetwear", "ink-line":"Tailoring", rose:"Romantic", leaf:"Tailoring"
};
const originals = entries.map(([id, name, maker, price, parts, fabric, description, tags], image) =>
  ({ id, name, maker, group: designer[maker], price, parts, fabric, description, tags, image, style:originalStyles[id] }));
export const pieces = [...originals, ...editions];
export const styles = [...new Set(pieces.map(p=>p.style))].sort();
export const makerGroups = { "Partner designer":"Partner labels", Independent:"Independent makers", "In-house":"In-house" };
export function inStyle(item, style) {
  if (!style || item.style === style) return true;
  return !item.style && terms(style).some(t=>terms(item.tags).includes(t));
}
const families = {
  bodice:"bodice", sleeve:"sleeves", "skirt-base":"skirt", "skirt-length":"skirt",
  "shorts-base":"trousers", "trouser-leg":"trousers"
};
export const familyOf = item => families[item.parts[0].kind];
export const kindNames = { bodice:"Top", sleeve:"Sleeves", "skirt-base":"Skirt", "skirt-length":"Skirt panel", "shorts-base":"Shorts", "trouser-leg":"Legs" };
export const listingKey = "szugar.collective.v1";
export const royalty = 0.8;
export function listings() {
  try {
    const stored = JSON.parse(localStorage.getItem(listingKey) || "[]");
    return stored.filter(x => /^own-[a-f0-9-]{12,36}$/.test(x?.id) && Array.isArray(x.parts) && x.parts.length === 1 &&
      Object.hasOwn(kindNames,x.parts[0]?.kind) && [x.name,x.maker,x.tags,x.description,x.fabric].every(v=>typeof v==="string") &&
      Number.isInteger(x.price) && x.price>0 && x.price<=250 && /^data:image\/(?:webp|jpeg|png);base64,/.test(x.photo));
  } catch { return []; }
}
export const catalogue = () => [...listings(), ...pieces];
// A two-piece pattern has two ways to try it. Keep the same listing, price and
// module IDs whether the extension is worn by itself or with its original base.
export function zipOn(item) {
  const [base, part] = item.parts;
  if (!part || baseOf(part.kind)!==base.kind) return null;
  const skirt = part.kind==="skirt-length";
  const name = skirt ? item.name.replace(/ skirt$/, "")+" panel" :
    item.name.replace(/ (trousers|culottes|cargos|jeans|palazzos|Bermudas|flares|legs)$/, "")+" legs";
  return {...item, id:item.id+"-zip", name, parts:[part], set:item};
}
export function lookup(id, items = catalogue()) {
  const full = items.find(i=>i.id===id);
  if (full || typeof id!=="string" || !id.endsWith("-zip")) return full;
  const set = items.find(i=>i.id===id.slice(0,-4));
  return set && zipOn(set);
}
export const moduleId = (item,index=0) => item.set ? "mk-"+item.set.id+"-1" : "mk-"+item.id+"-"+index;

export function matchingCloth(page,kind) {
  const base=baseOf(kind);
  return base && page ? wornCloth(page,page.modules.find(m=>m.kind===base)) : null;
}
export function choices(item) {
  const kind = item.parts[0].kind;
  const fav = kind === "sleeve" ? ["silk-crepe-de-chine/ivory","ponte-roma/plum","viscose-challis/black"] :
    kind === "bodice" ? ["nylon-ripstop/graphite","silk-crepe-de-chine/black","cotton-poplin/sage"] :
    ["cotton-velvet/garnet","nylon-ripstop/ice","rigid-denim/indigo"];
  return [...new Set([item.fabric, ...fav])].map(cloth).filter(Boolean);
}
export function joinText(item) {
  const kind = item.parts[0].kind;
  if (kind === "bodice" && item.parts[0].cut?.body?.length === "crop") return "Cropped top · sleeve zips";
  if (item.parts.length > 1) return kind === "skirt-base" ? "Mini base + zip-on length" : "Shorts + zip-on legs";
  return {bodice:"Top · waist snaps", sleeve:"Fits a top with sleeve zips", "skirt-base":"Mini · waist snaps",
    "skirt-length":"Zips onto a skirt base", "trouser-leg":"Zips onto shorts", "shorts-base":"Shorts · waist snaps"}[kind];
}
const words = s => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").match(/[a-z0-9]+/g) || [];
const groups = ["gothic goth dark vampire vampy", "purple violet aubergine plum lilac", "metallic chrome silver futuristic metal",
  "sleek minimal minimalist clean", "modern contemporary techwear technical", "victorian 1800s 19th historical period vintage",
  "baroque rococo ornate dramatic theatrical", "cosplay costume fantasy", "silk silky satin", "soft romantic romance",
  "sleeves sleeve", "bodice bodices top tops blouse blouses shirt shirts", "skirt skirts dress dresses",
  "trousers trouser pants legs", "shorts bermuda bermudas", "puff puffs puffy",
  "embroidered embroidery embroideries", "poppy poppies", "wedding bridal bride", "racing racer motorsport moto",
  "retro sixties 60s 1960s mod", "seventies 70s 1970s", "pleats pleated pleating", "cargo cargos",
  "tartan plaid", "sport sports sporty sportswear", "folk folklore traditional", "flower floral flowers",
  "stripe stripes striped", "balloon barrel curved",
  "flared flare flares", "bishop billowing voluminous", "fringe fringes fringed tassels"].map(words);
const normal = w => groups.find(g => g.includes(w))?.[0] || w;
const common = new Set(words("the my and from match looking something you where style styles options clothing clothes creations look looks me what with your designer designs want would please also like really have like piece pieces made for any find search show can browse collection collective marketplace"));
const terms = s => [...new Set(words(s).filter(w => w.length > 2 && !common.has(w)).map(normal))];
const typeTokens = new Set(Object.values(families));
const phrase = text => " "+words(text).join(" ")+" ";
const groupPhrases = [
  ["Independent",/\b(independent (makers?|designers?)|individuals?|community uploads?)\b/i],
  ["Partner designer",/\bpartner (labels?|designers?)\b/i],
  ["In-house",/\bin.house\b/i]
];
function requestedZip(s) {
  if (/\b(legs|trouser leg|trouser extensions?|pants extensions?)\b/.test(s)) return "trouser-leg";
  if (/\b(skirt (panels?|lengths?|extensions?|forms?)|panels?|hems?)\b/.test(s)) return "skirt-length";
  const keep = /\b(keep|keeping|zips? (on|onto|to)|attach|attachments?|extensions?|fits? (my|the)|for my|add to)\b/.test(s);
  if (keep && !/\b(sleeves?|tops?|blouses?)\b/.test(s)) {
    if (/\bshorts\b/.test(s)) return "trouser-leg";
    if (/\b(mini|skirt)\b/.test(s)) return "skirt-length";
  }
  return null;
}
export function matchBrief(text, items = catalogue()) {
  // Apply maker and style constraints before taking the three results for Ask.
  // The filters can be combined with a description, e.g. "lace sleeves by Marée Haute".
  const input = phrase(text);
  const [group, groupPattern] = groupPhrases.find(([,re])=>re.test(input)) || [];
  const maker = items.find(i=>input.includes(phrase("by "+i.maker)))?.maker;
  const style = styles.find(s=>input.includes(phrase(s+" style")));
  let brief = input;
  if (maker) brief = brief.replace(phrase("by "+maker)," ");
  if (style) brief = brief.replace(phrase(style+" style")," ");
  if (group) brief = brief.replace(groupPattern," ");
  const zip = requestedZip(brief);
  // The buyer's base is a constraint, never a keyword for a replacement.
  if (zip) {
    items = items.filter(i=>i.parts.some(p=>p.kind===zip)).map(i=>zipOn(i) || i);
    brief = brief.replace(/\b(keep|keeping|mini|shorts|panels?|lengths?|zip|zips|attach|onto|only|extensions?|base)\b/g," ");
  }
  const query = terms(brief);
  const types = zip ? [families[zip]] : query.filter(w => typeTokens.has(w));
  const shorts = !zip && query.includes("shorts");
  const hasDetail = query.some(w=>!typeTokens.has(w) && w!=="shorts");
  const eligible = items.filter(item=>(!group || item.group===group) && (!maker || item.maker===maker) &&
    (!shorts || (item.parts[0].kind==="shorts-base" && (item.parts.length===1 || item.parts[1]?.cut?.leg?.length==="knee"))) &&
    inStyle(item,style) && (!types.length || types.includes(familyOf(item))));
  let ranked = eligible.map(item => {
    const family = kindNames[item.parts[0].kind];
    // Prioritise a requested silhouette over a sample colour the buyer can change.
    const part = item.parts[0];
    const shape = zip && (part.cut?.skirt || part.cut?.leg);
    const cut = shape ? terms(shape.length+" "+shape.silhouette) : [];
    // Both an A-line and a full flare spread below the same zip. Keep the
    // narrower option discoverable when a wearer asks for a flared panel.
    if (part.cut?.skirt?.silhouette==="a-line" && zip) cut.push("flared");
    const title = terms([item.name,item.set?.name,item.maker].join(" "));
    const strong = terms([...title, ...cut, item.tags, family, item.style, cloth(item.fabric)?.name].join(" "));
    const related = terms(item.description);
    const hits = query.filter(word => strong.includes(word) || related.includes(word));
    const score = hits.filter(w=>!typeTokens.has(w) && w!=="shorts")
      .reduce((sum,w) => sum + (cut.includes(w) ? 9 : title.includes(w) ? 6 : strong.includes(w) ? 3 : 1),0);
    return {item, hits, score};
  });
  // Keep the requested cut available in another colour even if no sample uses that colour.
  if (hasDetail && ((!types.length && !shorts) || ranked.some(r=>r.score))) ranked = ranked.filter(r=>r.score>0);
  ranked.sort((a,b)=>b.score-a.score);
  const notes = [];
  if (query.includes("metallic")) notes.push("Ice ripstop gives a cool silver look. The supplier lists no metallic cloth.");
  if (query.includes("fringe")) notes.push("Fringe is a separate trim. It isn’t in the draft or the supplier catalogue.");
  if (query.includes("purple")) notes.push("Plum ponte is the closest purple in the supplier catalogue.");
  return { ranked, note:notes.join(" "), zip };
}

// A colour or material named in the brief can be made up on another designer’s cut.
// With a mixed palette keep the individual looks, so complementary pieces stay distinct.
export function suggestedCloth(item, brief="", page=null) {
  const kind=item.parts[0].kind;
  const base=matchingCloth(page,kind);
  const request=brief.replace(/\bkeep(?:ing)? (?:my |the )?(?:\w+ )?(?:mini|shorts|base)\b/gi,"");
  const name=requestedColour(request);
  const palette = terms(request).filter(w=>["purple","metallic","silk","denim","velvet","cotton","ripstop","linen","wool","viscose"].includes(w));
  if (palette.includes("purple") && palette.includes("metallic")) return item.fabric;
  if (base && /\b(match (?:my |the )?(mini|top|base|shorts)|same colou?r)\b/i.test(request)) return base.key;
  if (!palette.length && !name && base && kind!=="sleeve" && !/\b(contrast|original|maker.s)\b/i.test(request)) return base.key;
  if (!palette.length && !name) return item.fabric;
  const order = [...new Set([...choices(item), ...fabrics])];
  const candidates = order.filter(f=>{
    if (!f.stock) return false;
    const available = terms(f.name);
    return palette.every(w => available.includes(w) || (w==="metallic" && f.key==="nylon-ripstop/ice"));
  });
  if (!name) return candidates[0]?.key || item.fabric;
  const preferred = [base?.key,item.fabric,...(palette.length ? candidates.map(f=>f.key) : [])]
    .filter(key=>candidates.some(f=>f.key===key));
  return findColour(name,preferred)?.key || item.fabric;
}
const recent = new WeakMap();
export function forgetMatches(page) { recent.delete(page); }
const baseName = (page,base) => {
  const name=page.nameOf(base);
  return ["Mini","Shorts"].includes(name) ? name.toLowerCase() : name;
};
export function browse(page, query) {
  const request = phrase(query);
  if (!requestedZip(request) && /\b(keep|keeping|zips? onto|attach to) (my |this |the |current )*base\b/.test(request) &&
      !/\b(sleeves?|tops?|blouses?)\b/.test(request)) {
    const lower = page.modules.find(m=>slotOf(m.kind)==="lower");
    if (lower) query += lower.kind==="skirt-base" ? " · skirt panels" : " · trouser legs";
  }
  const {ranked,note,zip} = matchBrief(query);
  const base = zip && page.modules.find(m=>m.kind===baseOf(zip));
  const plan = zip && ranked.length ? (base ?
    "I can keep your "+baseName(page,base)+" and change just the "+(zip==="skirt-length"?"skirt panel.":"trouser legs.") :
    zip==="skirt-length" ? "These panels need a skirt base. Fit a mini first." : "These legs need a shorts base. Fit shorts first.") : "";
  const matches = ranked.slice(0,3).map(({item,hits}) => {
    const swatch = suggestedCloth(item,query,page);
    const f = cloth(swatch);
    const check = compatibility(page,item);
    return {id:item.id, name:item.name, maker:item.maker, group:item.group, matched:hits, join:joinText(item), swatch,
      setName:item.set?.name, partOnly:zip || undefined,
      finishingExtra:item.finishing || undefined, fits:check.ok, reason:check.reason, patternGBP:item.price, cloth:f ? f.name+" (£"+f.price+"/m)" : "Custom cloth"};
  });
  recent.set(page,{matches,query});
  const answer = {matches, note, plan, source:"Demo pattern licences. Cloth from The Remnant Room catalogue. Check available metres before ordering."};
  if (typeof window !== "undefined" && window.dispatchEvent && typeof CustomEvent !== "undefined") window.dispatchEvent(new CustomEvent("szugar:matches",{detail:{...answer,query}}));
  return answer;
}

export function compatibility(page,item) {
  const first = item.parts[0];
  if (first.kind==="bodice" && page.modules.some(m=>m.kind==="sleeve")) {
    const {neck,shoulder}=first.cut || {};
    if (!shoulder?.armlets && (shoulder?.style==="none" || ["halter","strapless"].includes(neck?.style))) {
      return {ok:false, reason:"This top has no sleeve zip. Take the sleeves off first, or pick a top with sleeve attachments."};
    }
  }
  if (!baseOf(first.kind)) return {ok:true};
  return page.canAttachHere(first,{replacing:page.modules.find(m=>m.kind===first.kind)?.uid});
}
export function tryPiece(page,ref,key) {
  const {matches:hits=[],query} = recent.get(page) || {};
  const hit = /^[123]$/.test(ref) ? hits[Number(ref)-1] :
    hits.find(h=>h.id===ref || h.name.toLowerCase()===String(ref).toLowerCase() ||
      (key===undefined && h.setName && (h.id===ref+"-zip" || h.setName.toLowerCase()===String(ref).toLowerCase())));
  const id = hit?.id || ref;
  const item = lookup(id);
  const fail = reason => ({ok:false, reason, field:"piece"});
  if (!item) return fail("Find a piece in the collective first.");
  const compatible = compatibility(page,item);
  if (!compatible.ok) return fail(compatible.reason);
  // The wearer may have reversed or recoloured the base since the search.
  const fabric = cloth(key ?? suggestedCloth(item,hit ? query : "",page));
  if (key && !fabric) return fail("Choose a listed fabric and colour.");
  const next = item.parts.map((p,index) => {
    const uid = moduleId(item,index);
    const outward = p.faceOut === "side2" ? "side2" : "side1";
    const faces = {...(p.faces || {side2:{colour:"black"}})};
    if (fabric) faces[outward] = asFace(fabric);
    return page.checkSavedModule({kind:p.kind, cut:p.cut || {}, drape:p.drape, faces, faceOut:outward,
      name:item.name + (item.parts.length > 1 ? index ? " · extension" : " · base" : ""),
      uid, pieceId:uid, look:page.lookId, origin:"studio", reversible:p.reversible});
  });
  if (next.some(m=>!m || !m.faces)) return fail("This cut or cloth cannot be fitted here.");
  // A complete lower replaces both lower parts. Swapping tops leaves compatible sleeves on.
  const kind = next[0].kind;
  const takeOff = m => item.parts.length>1 ? slotOf(baseOf(m.kind)||m.kind)==="lower" :
    kind===m.kind || (slotOf(kind)==="lower" && (slotOf(m.kind)==="lower" || (baseOf(m.kind) && baseOf(m.kind)!==kind && m.kind!=="sleeve")));
  const kept=page.modules.filter(m=>!takeOff(m));
  const modules=[...kept,...next].sort((a,b)=>Number(!!baseOf(a.kind))-Number(!!baseOf(b.kind)));
  const off = page.modules.filter(takeOff);
  const available = [...page.available,...off].filter(m=>!next.some(n=>n.uid===m.uid));
  const result = page.commitAssembly(off.length?"swap":"attach",{modules,available},{uid:next[0].uid});
  if (!result.ok) return fail(result.reason);
  const base = page.modules.find(m=>m.kind===baseOf(kind));
  const keptBase = base && kind!=="sleeve" ? " I kept your "+baseName(page,base)+" in place." : "";
  return {ok:true, message:"I fitted "+item.name+" by "+item.maker+(fabric?" in "+fabric.name:"")+"."+keptBase,
    changed:next.map(m=>m.uid), kind:"styling"};
}
