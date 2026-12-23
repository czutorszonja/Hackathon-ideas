// Fictional makers, real SZUGAR pattern specifications. A listing contains a cut and
// cloth, never the seller's measurements, photo references, scan, prompt or credentials.
import { asFace, cloth, clothsIn, fabrics, findColour, requestedColour, wornCloth } from "./swatches.js";
export { fabrics } from "./swatches.js";
import { baseOf, slotOf } from "./assembly.js";
import { pieces, zipPart } from "./collective-data.js";
import { MOODS, NEAR, NOISE, PHRASES, SYNONYMS, saidAs } from "./themes.js";
export { pieces } from "./collective-data.js";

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
  return zipPart(item);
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
const filed = w => SYNONYMS.find(g => g.includes(w))?.[0];
// "dragons" is filed as "dragon"; a word no list has keeps to one form on both sides of the match
const normal = w => filed(w) || (w.length>4 && /[^siu]s$/.test(w) ? filed(w.slice(0,-1)) || w.slice(0,-1) : w);
const common = new Set(NOISE);
const plain = s => PHRASES.reduce((t,[re,to])=>t.replace(re,to),String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'"));
const terms = s => [...new Set(words(plain(s)).filter(w => w.length > 2 && !common.has(w)).map(normal))];
const typeTokens = new Set(Object.values(families));
// A garment word of its own kind: "flares" are trousers, a "corset" is a top.
const implied = [[/\b(flares|bootcuts?|jeans|chinos|leggings|culottes|palazzos?|cargos|capris?)\b/,"trousers"],[/\b(corsets?|camisoles?|camis?|bustiers?|highneck|bodysuits?)\b/,"bodice"],[/\b(tutus?|ballgowns?|kilts?)\b/,"skirt"]];
const tint = w => Boolean(requestedColour(w));
// The shape in words a buyer would use, read from the pattern itself, so an upload has them too.
const shapes = {
  stand:"highneck stand collar", funnel:"highneck funnel collar", v:"vneck", plunge:"vneck plunge low", crew:"crew round", boat:"boat wide",
  crop:"crop cropped", cropped:"cropped", bodycon:"fitted", relaxed:"relaxed", maxi:"maxi", floor:"maxi", wrist:"long", hand:"long",
  "three-quarter":"three quarter", "a-line":"aline", godet:"flared godet", circle:"circle flared swing", trumpet:"trumpet flared bell", gauntlet:"gauntlet"
};
export function shapeWords(item) {
  const c=item.parts.at(-1).cut || {}, say=v=>v ? shapes[v] || v : "";
  return [c.neck?.style,c.body?.length!=="waist" && c.body?.length,c.body?.fit,c.sleeve?.length,c.sleeve?.profile,c.skirt?.length,c.skirt?.silhouette,
    c.leg?.length,c.leg?.silhouette,c.pleats && "pleats",c.slits && "slit",c.asym && "asymmetric",item.parts.length===1 && item.parts[0].kind==="skirt-base" && "mini short"]
    .filter(Boolean).map(say).join(" ");
}
const phrase = text => " "+words(text).join(" ")+" ";
const groupPhrases = [
  ["Independent",/\b((?:independent|indie|small) (makers?|designers?|labels?|brands?)|individuals?|community uploads?)\b/i],
  ["Partner designer",/\bpartner (labels?|designers?|brands?|makers?)\b/i],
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
/** A price in the brief: a ceiling ("under £15") and whether the cheapest should come first. */
export function priceIn(text) {
  const t=String(text).toLowerCase();
  const span=/\b(?:between|from)\s*£?\s*(\d{1,3})\s*(?:and|to|-)\s*£?\s*(\d{1,3})\b/.exec(t);
  const max=span ? [0,span[2]] : /(?:\b(?:under|below|less than|max(?:imum)?|up to|within)|\b(?:no|not|nothing|don't|do not)\b(?! mind)[^£\d,;.]{0,40}\b(?:over|above|more than))\s*£?\s*(\d{1,3})\b(?!\s*(?:cm|years?))/.exec(t);
  // "not over £20" is a ceiling only; "over £10, under £15" is both
  const least=/\b(over|above|more than|at least)\s*£\s*(\d{1,3})\b/.exec(t);
  const over=least && !/\b(?:no|not|nothing|don't|do not)\b(?! mind)[^£\d,;.]{0,40}$/.test(t.slice(Math.max(0,least.index-48),least.index)) ? least : null;
  return {min:span ? Number(span[1]) : over ? Number(over[2])+(over[1]==="at least" ? 0 : 1) : null, max:max ? Number(max[1]) : null, cheapest:/\b(cheap(?:er|est)?|budget|affordable|inexpensive|lowest price|least expensive)\b/.test(t),
    dearest:/\b(most expensive|dearest|priciest|highest price)\b/.test(t)};
}
export function matchBrief(text, items = catalogue()) {
  const all = items;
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
  // "no skirts": a kind of garment left out
  const without = [...brief.matchAll(/\bno (tops|skirts|sleeves|trousers|shorts)\b/g)].map(([,kind])=>({tops:"bodice",skirts:"skirt",sleeves:"sleeve",trousers:"trousers",shorts:"trousers"})[kind]);
  if (without.length) brief = brief.replace(/\bno (tops|skirts|sleeves|trousers|shorts)\b/g," ");
  // "not floral", "no lace": a style left out, where designs are tagged with it
  const tagged = (i)=>terms([i.tags,i.style,shapeWords(i),MOODS[i.set?.id || i.id] || ""].join(" "));
  const every = new Set(all.flatMap(tagged));
  const ruled = [];
  brief = brief.replace(/\b(?:no|not|without|less|isn t|aren t|anything but)(?: an?| any| too| so)? ([\w-]+)/g,(m,w)=>{const [x]=terms(w); if(!x || typeTokens.has(x) || tint(x) || !every.has(x)) return m; ruled.push(x); return " ";});
  if (ruled.length) items = items.filter(i=>!ruled.some(w=>tagged(i).includes(w)));
  const price = priceIn(text);
  const query = terms(brief).filter(w=>(price.max===null && price.min===null) || !/^\d{1,3}$/.test(w));
  const types = zip ? [families[zip]] : query.filter(w => typeTokens.has(w));
  if (!types.length && !query.includes("shorts")) types.push(...implied.filter(([re]) => re.test(plain(brief))).slice(0,1).map(([,type]) => type));
  const shorts = !zip && query.includes("shorts");
  const hasDetail = query.some(w=>!typeTokens.has(w) && w!=="shorts");
  const eligible = items.filter(item=>(price.max===null || item.price<=price.max) && (price.min===null || item.price>=price.min) && (!group || item.group===group) && (!maker || item.maker===maker) &&
    (!shorts || (item.parts[0].kind==="shorts-base" && (item.parts.length===1 || item.parts[1]?.cut?.leg?.length==="knee"))) &&
    inStyle(item,style) && !without.includes(familyOf(item)) && (!types.length || types.includes(familyOf(item))));
  const details = query.filter(w=>!typeTokens.has(w) && w!=="shorts");
  // among equals, the design that carries the very word comes before one that carries a neighbour of it
  const typed = [...new Set(words(plain(brief)))].filter(w=>w.length>2 && !common.has(w) && !/^(tops?|skirts?|sleeves?|trousers|shorts)$/.test(w));
  // any design can be made in any cloth: where a garment and its shape are named, its colour counts for little
  const others = details.filter(w=>!tint(w));
  const faint = others.length > 0 && (types.length > 0 || others.some(w=>NEAR[w]));
  // "sleeves with flowers": what the piece should have on it is asked for by name, so it counts most
  const having = terms([...brief.matchAll(/ ([\w-]+) with (?!my |the |it |them |this |that |these |those |her |his |their |me )(?:(?:an?|some|any|big|little|small|lots of) )*([\w-]+(?: [\w-]+)?)/g)].filter(m=>terms(m[1]).some(w=>typeTokens.has(w)) || /^(mini|shorts|dress|piece|one)$/.test(m[1]) || implied.some(([re])=>re.test(m[1]))).map(m=>m[2]).join(" ")).filter(w=>!typeTokens.has(w) && !tint(w));
  const inTint = new Set(clothsIn(requestedColour(brief)).map(f=>f.key));
  const seen = new Set();
  let ranked = eligible.map(item => {
    const family = kindNames[item.parts[0].kind];
    // Prioritise a requested silhouette over a sample colour the buyer can change.
    const part = item.parts[0];
    const shape = zip && (part.cut?.skirt || part.cut?.leg);
    const cut = shape ? terms(shape.length+" "+shape.silhouette) : [];
    // Both an A-line and a full flare spread below the same zip. Keep the
    // narrower option discoverable when a wearer asks for a flared panel.
    if (part.cut?.skirt?.silhouette==="a-line" && zip) cut.push("flared");
    const title = terms([item.name,item.set?.name,...words(item.maker).filter(w=>!filed(w))].join(" "));
    const strong = terms([...title, ...cut, item.tags, family, item.style, cloth(item.fabric)?.name, shapeWords(item)].join(" "));
    const moods = terms(MOODS[item.set?.id || item.id] || "");
    const related = terms(item.description);
    const own = words([item.name,item.tags,item.style,shapeWords(item)].join(" "));
    const hits = query.filter(word => strong.includes(word) || moods.includes(word) || related.includes(word));
    hits.forEach(w=>seen.add(w));
    const score = hits.filter(w=>!typeTokens.has(w) && w!=="shorts")
      .reduce((sum,w) => sum + (cut.includes(w) ? 9 : title.includes(w) ? 6 : strong.includes(w) ? (faint && tint(w) ? .5 : 3) + (having.includes(w) ? 3 : 0) : moods.includes(w) ? 2 : faint && tint(w) ? .25 : 1),0);
    const exact = typed.filter(w=>own.includes(w)).length;
    return {item, hits, score, exact, tinted:inTint.has(item.fabric) ? 1 : 0, words:[...strong,...moods]};
  });
  // A word no design carries still means something: look for its neighbours, and say so.
  const known = eligible.length<all.length ? new Set(all.flatMap(i=>terms([i.tags,i.style,shapeWords(i)].join(" ")))) : new Set();
  const near = details.filter(w=>!seen.has(w) && NEAR[w]);
  for (const w of near) {
    const close = terms(NEAR[w]);
    for (const r of ranked) {
      const found = close.filter(c=>r.words.includes(c));
      if (found.length) { r.hits.push(...found); r.score += Math.min(found.length,3)*.5; }
    }
  }
  // a word other designs carry is not missing, it only does not go with the price, maker or garment asked
  const left = details.filter(w=>!seen.has(w) && !near.includes(w));
  const listed = left.length && eligible.length<all.length ? terms(all.map(i=>[i.tags,i.style,shapeWords(i),MOODS[i.set?.id || i.id] || ""].join(" ")).join(" ")) : [];
  const elsewhere = near.filter(w=>known.has(w)); // tagged so, on another garment than the one asked for
  const apart = [...left.filter(w=>listed.includes(w)),...elsewhere], missed = left.filter(w=>!listed.includes(w));
  // Keep the requested cut available in another colour even if no sample uses that colour.
  // "a navy blouse": every top can be navy, so the ones shown in it come first and the rest follow
  if (hasDetail && !(types.length && details.length && !others.length) && ((!types.length && !shorts) || ranked.some(r=>r.score))) ranked = ranked.filter(r=>r.score>0);
  if (ranked.some(r=>r.hits.some(w=>!tint(w) && !typeTokens.has(w)))) ranked = ranked.filter(r=>r.hits.some(w=>!tint(w) && !typeTokens.has(w)));
  // Equal matches take turns by garment, so an open brief shows a top, a skirt and sleeves.
  if (!types.length) {
    const turns = {};
    for (const r of ranked) { const k=r.score+"/"+r.exact+"/"+familyOf(r.item); r.turn = turns[k] = (turns[k] || 0)+1; }
  }
  // "trousers": a pair of shorts on its own comes after the pieces with legs, among equals
  const legless = r => types.length && !shorts && r.item.parts.length===1 && r.item.parts[0].kind==="shorts-base" ? 1 : 0;
  ranked.sort((a,b)=>(price.cheapest ? a.item.price-b.item.price : price.dearest ? b.item.price-a.item.price : 0) || b.score-a.score || b.exact-a.exact || legless(a)-legless(b) || b.tinted-a.tinted || (a.turn || 0)-(b.turn || 0));
  const notes = [];
  if (near.length>elsewhere.length && ranked.length) notes.push("No design is tagged “"+near.filter(w=>!known.has(w)).map(saidAs).join(" ")+"”, so these are the closest in style.");
  if (apart.length && ranked.length) notes.push("Nothing “"+apart.map(saidAs).join(" ")+"” fits the rest of that, so these are the closest.");
  if (query.includes("metallic")) notes.push("Ice ripstop gives a cool silver look. The supplier lists no metallic cloth.");
  if (query.includes("fringe")) notes.push("Fringe is a separate trim. It isn’t in the draft or the supplier catalogue.");
  if (query.includes("purple")) notes.push("Plum ponte is the closest purple in the supplier catalogue.");
  return { ranked, note:notes.join(" "), zip, near, missed };
}

// A colour or material named in the brief can be made up on another designer’s cut.
// With a mixed palette keep the individual looks, so complementary pieces stay distinct.
// Prints and embroidery in these colours would vanish on cloth of the same colour: "a red checked skirt" is
// red gingham on the maker's own white cotton, not on red.
const PALE=["white","ivory","cream"], PRINTED={amarena:["red"],meadow:["red"],daisy:["orange","pink"],sunspoke:["blue","navy"],ripple:["black","ink"],orchard:PALE,hibiscus:PALE,clover:PALE,match:PALE,buoy:PALE};
export function suggestedCloth(item, brief="", page=null) {
  const kind=item.parts[0].kind;
  const base=matchingCloth(page,kind);
  const request=brief.replace(/\bkeep(?:ing)? (?:my |the )?(?:\w+ )?(?:mini|shorts|base)\b/gi,"");
  const name=requestedColour(request);
  if (name && PRINTED[item.id]?.includes(name)) return item.fabric;
  const palette = terms(request).filter(w=>["purple","metallic","silk","denim","velvet","cotton","ripstop","linen","wool","viscose"].includes(w));
  // (an atelier piece is a garment of its own: it comes in its own cloth unless a colour or a cloth is asked for)
  if (item.own && !name && !palette.length) return item.fabric;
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
/** "gothic sleeves (page 2)" gives the next three matches of the same search. */
const pageOf = query => {
  const m=/\s*\(page (\d{1,2})\)\s*$/.exec(query);
  return m ? {query:query.slice(0,m.index), from:(Math.max(1,Number(m[1]))-1)*3} : {query,from:0};
};
export function browse(page, asked) {
  const paged=pageOf(asked), {from}=paged;
  let {query}=paged;
  const request = phrase(query);
  if (!requestedZip(request) && /\b(keep|keeping|zips? onto|attach to) (my |this |the |current )*base\b/.test(request) &&
      !/\b(sleeves?|tops?|blouses?)\b/.test(request)) {
    const lower = page.modules.find(m=>slotOf(m.kind)==="lower");
    if (lower) query += lower.kind==="skirt-base" ? " · skirt panels" : " · trouser legs";
  }
  const {ranked,note,zip,near,missed} = matchBrief(query);
  const base = zip && page.modules.find(m=>m.kind===baseOf(zip));
  const first = zip && page.baseFor?.(zip);
  const plan = first && ranked.length ? "I can put the "+baseName(page,first)+" on first, then zip this onto it." : zip && ranked.length ? (base ?
    "I can keep your "+baseName(page,base)+" and change just the "+(zip==="skirt-length"?"skirt panel.":"trouser legs.") :
    zip==="skirt-length" ? "These panels need a skirt base. Fit a mini first." : "These legs need a shorts base. Fit shorts first.") : "";
  const matches = ranked.slice(from,from+3).map(({item,hits}) => {
    const swatch = suggestedCloth(item,query,page);
    const f = cloth(swatch);
    const check = compatibility(page,item);
    return {id:item.id, name:item.name, maker:item.maker, group:item.group, matched:hits, join:joinText(item), swatch,
      setName:item.set?.name, partOnly:zip || undefined,
      finishingExtra:item.finishing || undefined, fits:check.ok, reason:check.reason, patternGBP:item.price, cloth:f ? f.name+" (£"+f.price+"/m)" : "Custom cloth"};
  });
  if (matches.length) recent.set(page,{matches,query});
  const answer = {matches, note, plan, total:ranked.length, ...(near.length ? {near} : {}), ...(missed.length ? {missed} : {}), source:"Demo pattern licences. Cloth from The Remnant Room catalogue. Check available metres before ordering."};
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
  if (!baseOf(first.kind) || page.baseFor?.(first.kind)) return {ok:true};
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
  // An atelier leg brings the atelier's shorts when no shorts are worn (a skirt comes off for them);
  // every shorts base shares the ring, so shorts already worn keep their place.
  const need = item.own && item.parts.length===1 ? baseOf(item.parts[0].kind) : null;
  const brought = need && !page.modules.some(m=>m.kind===need) ? pieces.find(p=>p.own && p.parts.length===1 && p.parts[0].kind===need) : null;
  if (brought) { const r = tryPiece(page,brought.id); if (!r.ok) return r; }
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
  const first = page.baseFor?.(kind); // nothing to zip to yet: the base goes on with it
  if (first) kept.unshift(first);
  const modules=[...kept,...next].sort((a,b)=>Number(!!baseOf(a.kind))-Number(!!baseOf(b.kind)));
  const off = page.modules.filter(takeOff);
  const available = [...page.available,...off].filter(m=>m!==first && !next.some(n=>n.uid===m.uid));
  const result = page.commitAssembly(off.length?"swap":"attach",{modules,available},{uid:next[0].uid});
  if (!result.ok) return fail(result.reason);
  const base = page.modules.find(m=>m.kind===baseOf(kind));
  const keptBase = brought ? " I put the "+brought.name+" on first, so it has something to zip to." :
    first ? " I put the "+baseName(page,first)+" on first, so it has something to zip to." :
    base && kind!=="sleeve" ? " I kept your "+baseName(page,base)+" in place." : "";
  return {ok:true, message:"I fitted "+item.name+" by "+item.maker+(fabric?" in "+fabric.name:"")+"."+keptBase,
    changed:next.map(m=>m.uid), kind:"styling"};
}
