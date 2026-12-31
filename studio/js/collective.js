// Fictional makers, real SZUGAR pattern specifications. A listing contains a cut and
// cloth, never the seller's measurements, photo references, scan, prompt or credentials.
import { asFace, cloth, clothsIn, fabrics, findColour, requestedColour, wornCloth } from "./swatches.js";
import { clothFor, hangNote, coloursOf, recommend, gap, lab, SAME, paletteById, roleOf, asOneWith } from "./stylist.js";
import { suitability as clothSuits, constructionWord } from "./cloth.js";
export { fabrics, everyFabric } from "./swatches.js";
import { baseOf, slotOf } from "./assembly.js";
import { draftModule, draftOutfit } from "./garments/index.js";
import { isFittingTop } from "./fitting-set.js";
import { joinSideFacts, claimLine, pairFacts } from "./join-facts.js";
import { pieces, zipPart, basePart } from "./collective-data.js";
import { madeToOrder } from "./prices.js";
import { MOODS, NEAR, NOISE, PHRASES, SYNONYMS, saidAs } from "./themes.js";
export { pieces } from "./collective-data.js";

export const styles = [...new Set(pieces.map(p=>p.style))].sort();
export const makerGroups = { "Partner designer":"Partner designers", Independent:"Independent designers", "In-house":"In-house" };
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
export function listings() {
  try {
    const stored = JSON.parse(localStorage.getItem(listingKey) || "[]");
    return stored.filter(x => /^own-[a-f0-9-]{12,36}$/.test(x?.id) && Array.isArray(x.parts) && x.parts.length === 1 &&
      Object.hasOwn(kindNames,x.parts[0]?.kind) && [x.name,x.maker,x.tags,x.description,x.fabric].every(v=>typeof v==="string") &&
      Number.isInteger(x.price) && x.price>0 && x.price<=250 && /^data:image\/(?:webp|jpeg|png);base64,/.test(x.photo));
  } catch { return []; }
}
/** The visitor's own pieces still waiting for the quality check (founder, 29 December): not in the Marketplace, not in the chat. */
export const inReview = () => listings().filter(i=>i.review==="waiting");
// (a listing saved before there was a review has no "review", and stays where it was)
export const catalogue = () => [...listings().filter(i=>i.review!=="waiting"), ...pieces];
// A two-piece pattern has two ways to try it. Keep the same listing, price and
// module IDs whether the extension is worn by itself or with its original base.
export function zipOn(item) {
  const [base, part] = item.parts;
  if (!part || baseOf(part.kind)!==base.kind) return null;
  return zipPart(item);
}
export function lookup(id, items = catalogue()) {
  const full = items.find(i=>i.id===id);
  const [,of,which] = full || typeof id!=="string" ? [] : id.match(/^(.+)-(zip|base)$/) || [];
  const set = of && items.find(i=>i.id===of);
  return full || (set ? (which==="zip" ? zipOn(set) : basePart(set)) || undefined : undefined);
}
export { basePart } from "./collective-data.js";
/** One piece of a two-piece design that zips onto the other (the design's base by itself does not). */
export const zipsOn = item => !!item.set && !!baseOf(item.parts[0].kind);
export const moduleId = (item,index=0) => item.set ? "mk-"+item.set.id+"-"+item.set.parts.indexOf(item.parts[0]) : "mk-"+item.id+"-"+index;

export function matchingCloth(page,kind) {
  const base=kind && baseOf(kind);
  return base && page ? wornCloth(page,page.modules.find(m=>m.kind===base)) : null;
}
export function choices(item) {
  const kind = item.parts[0].kind;
  const fav = kind === "sleeve" ? ["silk-crepe-de-chine/ivory","ponte-roma/plum","viscose-challis/black"] :
    kind === "bodice" ? ["nylon-ripstop/graphite","silk-crepe-de-chine/black","cotton-poplin/sage"] :
    ["cotton-velvet/garnet","nylon-ripstop/ice","rigid-denim/indigo"];
  return [...new Set([item.fabric, ...fav])].map(cloth).filter(Boolean);
}
/**
 * What the pattern earns about a listing's join, for the wearer's fit (js/join-facts.js): "pattern
 * measured · zips onto a band-B trouser leg join, 75 cm". The zip-on part of a set; the sleeve joins of a
 * top; "" for a piece with no join (a sleeveless top). Drafted at the band of the base worn, else the
 * wearer's fit, and a sleeve with the top worn: that top's shoulder decides whether it zips in at the armhole or
 * round the arm, and how long the zip is. A draft the drafter refuses earns nothing.
 */
export function constructionOf(item, page) {
  const parts = (item.set || item).parts.filter(p => p.cut);
  const part = parts.find(p => ["skirt-length","trouser-leg","sleeve"].includes(p.kind)) || parts[0];
  if (!part) return "";
  const fit = page.fit || {mode:"band", band:"B"};
  const bi = Array.isArray(page.modules) ? page.modules.findIndex(m => m.kind===baseOf(part.kind)) : -1;
  const baseDraft = bi>=0 && page.derived?.drafts ? page.derived.drafts[bi] : null;
  const band = baseDraft?.band || fit.band || "B", top = part.kind==="sleeve" && baseDraft?.joins.some(j => j.join==="sleeve") ? page.modules[bi] : null;
  try {
    const spec = {cut:part.cut, drape:(item.set || item).drape, fit: (baseDraft ? baseDraft.fitMode : fit.mode)==="measure" ? {mode:"measure"} : {mode:"band", band}};
    // a sleeve has its own head, and a top gives it the armhole: both are drafted as they are worn
    const whole = part.kind==="sleeve" || isFittingTop({...part, uid:`mk-${item.id}`});
    const r = whole ? draftOutfit([...(top ? [{kind:"bodice", options:top.options, detachable:isFittingTop(top), fit:spec.fit, ...(top.cut ? {cut:top.cut, drape:top.drape} : {})}] : []), {kind:part.kind, detachable:true, ...spec}], {measurements:page.measurements, fabric:false})
      : draftModule(part.kind, {...spec, measurements:page.measurements});
    const d = r.ok && (whole ? r.drafts.at(-1) : r.draft), j = d && d.joins[0];
    return j ? claimLine(joinSideFacts(d, j.join)) : "";
  } catch { return ""; }
}
export function joinText(item) {
  const kind = item.parts[0].kind;
  if (kind === "bodice" && item.parts[0].cut?.body?.length === "crop") return "Cropped top · sleeve zips";
  if (item.parts.length > 1) return kind === "skirt-base" ? "Mini base + zip-on length" : "Shorts + zip-on legs";
  return {bodice:"Top · waist snaps", sleeve:"Zips onto any top with sleeve zips", "skirt-base":"Mini · waist snaps",
    "skirt-length":"Zips onto a mini", "trouser-leg":"Zips onto shorts", "shorts-base":"Shorts · waist snaps"}[kind];
}
const words = s => String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").match(/[a-z0-9]+/g) || [];
const filed = w => SYNONYMS.find(g => g.includes(w))?.[0];
// "dragons" is filed as "dragon"; a word no list has keeps to one form on both sides of the match
const normal = w => filed(w) || (w.length>4 && /[^siu]s$/.test(w) ? filed(w.slice(0,-1)) || w.slice(0,-1) : w);
const common = new Set(NOISE);
const plain = s => PHRASES.reduce((t,[re,to])=>t.replace(re,to),String(s).toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'"));
const terms = s => [...new Set(words(plain(s)).filter(w => w.length > 2 && !common.has(w)).map(normal))];
// The words of a design never change, and every search reads all of them: each text is read once. Only text
// from the catalogue comes here, never what a visitor wrote (this file also runs on the server, without a key).
const READ = new Map();
const itemTerms = s => { let t = READ.get(s); if (!t) { if (READ.size > 4000) READ.clear(); READ.set(s, t = terms(s)); } return [...t]; };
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
// The top that stays, with up to two words of its own ("my lovely fitted bodice"); a joining word or the
// sleeves are not among them (js/understand.js reads the same clause for the chat without a key).
const TOP = "(?:bodice|top|blouse|shirt)", ITS_TOP = "(?:my |the |this |an? )?(?:(?!(?:sleeves?|and|but|with|for|onto|on|to|in|the|my|it|give|add|show|make)\\b)[a-z0-9-]+ ){0,2}?"+TOP;
const KEEPS_TOP = new RegExp("\\b(?:keep(?:ing)? "+ITS_TOP+"|sleeves? (?:for|onto|on|to) "+ITS_TOP+"|"+TOP+" (?:as it is|stays|unchanged|the same))\\b");
const KEPT_TOP = new RegExp("\\bkeep(?:ing)? "+ITS_TOP+"\\b","g");
const FOR_TOP = new RegExp("\\b(?:for|on|to) "+ITS_TOP+"\\b|\\b"+TOP+" (?:as it is|stays|unchanged|the same)\\b|\\b(?:bodice|tops?|blouses?|shirts?|but|give|it|my)\\b","g");
function requestedZip(s) {
  if (/\b(legs|trouser leg|trouser extensions?|pants extensions?)\b/.test(s)) return "trouser-leg";
  if (/\b(skirt (panels?|lengths?|extensions?|forms?)|panels?|hems?)\b/.test(s)) return "skirt-length";
  // "keep my lovely fitted bodice, give it sleeves", "sleeves for my top": the top stays and the sleeves change
  if (/\bsleeves?\b/.test(s) && KEEPS_TOP.test(s)) return "sleeve";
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
  return {min:span ? Number(span[1]) : over ? Number(over[2])+(over[1]==="at least" ? 0 : 1) : null, max:max ? Number(max[1]) : null, strict:Boolean(max && /^(?:under|below|less than)/.test(max[0])), cheapest:/\b(cheap(?:er|est)?|budget|affordable|inexpensive|lowest price|least expensive)\b/.test(t),
    dearest:/\b(most expensive|dearest|priciest|highest price)\b/.test(t)};
}
// "Under £30" is about the pattern; a limit no licence reaches ("a top under £150") is about the garment made.
// The words of the fabrics' own names ("cotton", "velvet"): they name no design.
const clothWords = new Set(fabrics.flatMap(f=>itemTerms(f.name)));
const DEAREST = Math.max(...pieces.map(p=>p.price));
const costFor = limit => limit>DEAREST+5 ? item => madeToOrder(item,cloth(item.fabric))?.total ?? item.price : item => item.price;
export function matchBrief(text, items = catalogue()) {
  const all = items;
  // Apply maker and style constraints before taking the three results for Ask.
  // The filters can be combined with a description, e.g. "lace sleeves by Marée Haute".
  const input = phrase(text);
  const [group, groupPattern] = groupPhrases.find(([,re])=>re.test(input)) || [];
  const maker = items.find(i=>input.includes(phrase("by "+i.maker)))?.maker;
  const style = styles.find(s=>input.includes(phrase(s+" style")));
  // "light pink", "sky blue", "cherry red": one colour, scored as its colour word (a design's shape and
  // style decide the match; its colour can be changed), never as "light" or "sky" in a title
  let brief = input.replace(/\b(?:light|pale|soft|baby|dusty|hot|bright|dark|deep|neon|powder|sky|ice|royal|electric|cobalt|denim|navy|bottle|forest|mint|olive|lime|army|hunter|racing|burnt|blood|wine|cherry|brick|off|rose|butter|lemon|cream|warm|milk|chocolate|caramel|soft|muted) (pinks?|blues?|greens?|yellows?|reds?|whites?|greys?|grays?|oranges?|purples?|browns?|golds?)\b/g,"$1");
  if (maker) brief = brief.replace(phrase("by "+maker)," ");
  if (style) brief = brief.replace(phrase(style+" style")," ");
  if (group) brief = brief.replace(groupPattern," ");
  const zip = requestedZip(brief);
  // The buyer's base is a constraint, never a keyword for a replacement.
  if (zip) {
    items = items.filter(i=>i.parts.some(p=>p.kind===zip)).map(i=>zipOn(i) || i);
    // "keep my lovely fitted bodice" says nothing about the sleeves: the top goes with its own words
    if (zip==="sleeve") brief = brief.replace(KEPT_TOP," ");
    brief = brief.replace(/\b(keep|keeping|mini|shorts|panels?|lengths?|zip|zips|attach|onto|only|extensions?|base)\b/g," ");
    if (zip==="sleeve") brief = brief.replace(FOR_TOP," ");
  }
  // "no skirts": a kind of garment left out
  const without = [...brief.matchAll(/\bno (tops|skirts|sleeves|trousers|shorts)\b/g)].map(([,kind])=>({tops:"bodice",skirts:"skirt",sleeves:"sleeve",trousers:"trousers",shorts:"trousers"})[kind]);
  if (without.length) brief = brief.replace(/\bno (tops|skirts|sleeves|trousers|shorts)\b/g," ");
  // "not floral", "no lace": a style left out, where designs are tagged with it
  const tagged = (i)=>itemTerms([i.tags,i.style,shapeWords(i),MOODS[i.set?.id || i.id] || ""].join(" "));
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
  const cost = costFor(price.max ?? price.min ?? 0);
  const eligible = items.filter(item=>(price.max===null || (price.strict ? cost(item)<price.max : cost(item)<=price.max)) && (price.min===null || cost(item)>=price.min) && (!group || item.group===group) && (!maker || item.maker===maker) &&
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
    const cut = shape ? itemTerms(shape.length+" "+shape.silhouette) : [];
    // Both an A-line and a full flare spread below the same zip. Keep the
    // narrower option discoverable when a wearer asks for a flared panel.
    if (part.cut?.skirt?.silhouette==="a-line" && zip) cut.push("flared");
    const title = itemTerms([item.name,item.set?.name,...words(item.maker).filter(w=>!filed(w))].join(" "));
    const strong = itemTerms([...title, ...cut, item.tags, family, item.style, cloth(item.fabric)?.name, shapeWords(item)].join(" "));
    const moods = itemTerms(MOODS[item.set?.id || item.id] || "");
    const related = itemTerms(item.description);
    const own = words([item.name,item.tags,item.style,shapeWords(item)].join(" "));
    const hits = query.filter(word => strong.includes(word) || moods.includes(word) || related.includes(word));
    hits.forEach(w=>seen.add(w));
    const score = hits.filter(w=>!typeTokens.has(w) && w!=="shorts")
      .reduce((sum,w) => sum + (cut.includes(w) ? 9 : title.includes(w) && !(faint && tint(w)) ? 6 : strong.includes(w) ? (faint && tint(w) ? .5 : 3) + (having.includes(w) ? 3 : 0) : moods.includes(w) ? 2 : faint && tint(w) ? .25 : 1),0);
    const exact = typed.filter(w=>own.includes(w)).length;
    return {item, hits, score, exact, tinted:inTint.has(item.fabric) ? 1 : 0, words:[...strong,...moods]};
  });
  // A word no design carries still means something: look for its neighbours, and say so.
  const known = eligible.length<all.length ? new Set(all.flatMap(i=>itemTerms([i.tags,i.style,shapeWords(i)].join(" ")))) : new Set();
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
  const listed = left.length && eligible.length<all.length ? [...new Set(all.flatMap(tagged))] : [];
  const elsewhere = near.filter(w=>known.has(w)); // tagged so, on another garment than the one asked for
  const apart = [...left.filter(w=>listed.includes(w)),...elsewhere], missed = left.filter(w=>!listed.includes(w));
  // Keep the requested cut available in another colour even if no sample uses that colour.
  // "a navy blouse": every top can be navy, so the ones shown in it come first and the rest follow
  if (hasDetail && !(types.length && details.length && !others.length) && ((!types.length && !shorts) || ranked.some(r=>r.score))) ranked = ranked.filter(r=>r.score>0);
  if (ranked.some(r=>r.hits.some(w=>!tint(w) && !typeTokens.has(w)))) ranked = ranked.filter(r=>r.hits.some(w=>!tint(w) && !typeTokens.has(w)));
  // Equal matches take turns by garment, so an open brief shows a top, a skirt and sleeves. A fabric or a colour on its own
  // names no design, and any design can be made in it: there the garments take turns whatever each sample is made of, or
  // "midnight cotton velvet" opens with three long velvet pieces that look the same.
  const onlyCloth = !types.length && !shorts && details.length>0 && details.every(w=>tint(w) || clothWords.has(w));
  if (onlyCloth) ranked.sort((a,b)=>b.score-a.score || b.exact-a.exact || b.tinted-a.tinted);
  if (!types.length) {
    const turns = {};
    for (const r of ranked) { const k=onlyCloth ? r.item.parts[0].kind.replace(/^(skirt|shorts|trouser).*/,"lower") : r.score+"/"+r.exact+"/"+familyOf(r.item); r.turn = turns[k] = (turns[k] || 0)+1; }
  }
  // "trousers": a pair of shorts on its own comes after the pieces with legs, among equals
  const legless = r => types.length && !shorts && r.item.parts.length===1 && r.item.parts[0].kind==="shorts-base" ? 1 : 0;
  ranked.sort((a,b)=>(price.cheapest ? cost(a.item)-cost(b.item) : price.dearest ? cost(b.item)-cost(a.item) : 0) || (onlyCloth ? a.turn-b.turn : 0) || b.score-a.score || b.exact-a.exact || legless(a)-legless(b) || b.tinted-a.tinted || (a.turn || 0)-(b.turn || 0));
  const notes = [];
  // a note quotes the visitor's own word, never the one it is filed under: "dramatic", not "baroque"
  const typedAs = new Map();
  for (const w of words(plain(brief))) if (!typedAs.has(normal(w))) typedAs.set(normal(w), w);
  const asTyped = w => saidAs(typedAs.get(w) || w);
  if (near.length>elsewhere.length && ranked.length) notes.push("No design is tagged “"+near.filter(w=>!known.has(w)).map(asTyped).join(" ")+"”, so these are the closest in style.");
  if (apart.length && ranked.length) notes.push("Nothing “"+apart.map(asTyped).join(" ")+"” fits the rest of that, so these are the closest.");
  if (query.includes("metallic")) notes.push("Ice ripstop gives a cool silver look. The supplier lists no metallic fabric.");
  if (query.includes("fringe")) notes.push("Fringe is a separate trim. It isn’t in the draft or the supplier catalogue.");
  if (query.includes("purple")) notes.push("Plum ponte is the closest purple in the supplier catalogue.");
  return { ranked, note:notes.join(" "), zip, near, missed };
}

// A colour or material named in the brief can be made up on another designer’s cut.
// With a mixed palette keep the individual looks, so complementary pieces stay distinct.
// Prints and embroidery in these colours would vanish on cloth of the same colour: "a red checked skirt" is
// red gingham on the maker's own white cotton, not on red.
const PALE=["white","ivory","cream"], PRINTED={amarena:["red"],meadow:["red"],daisy:["orange","pink"],sunspoke:["blue","navy"],ripple:["black","ink"],orchard:PALE,hibiscus:PALE,clover:PALE,match:PALE,buoy:PALE};
/** The pieces on the figure a design would take the place of (tryPiece takes them off). */
export function replacedBy(page, item) {
  if (!page) return [];
  const kind = item.parts[0].kind;
  const takeOff = m => item.parts.length>1 ? slotOf(baseOf(m.kind)||m.kind)==="lower" :
    kind===m.kind || (slotOf(kind)==="lower" && (slotOf(m.kind)==="lower" || (baseOf(m.kind) && baseOf(m.kind)!==kind && m.kind!=="sleeve")));
  return page.modules.filter(takeOff).map(m=>m.uid);
}
/**
 * The cloth a design is shown or fitted in, and why: {key, by, why, partner?} (js/stylist.js clothFor).
 * A colour or fabric in the brief wins ("visitor"); "original" or "contrast" keeps the maker's cloth;
 * otherwise the stylist coordinates it with what the figure wears, or, with nothing on, shows the
 * maker's own presentation.
 */
export function suggestion(item, brief="", page=null) {
  const kind=item.parts[0].kind;
  const base=matchingCloth(page,kind);
  const request=brief.replace(/\bkeep(?:ing)? (?:my |the )?(?:\w+ )?(?:mini|shorts|base)\b/gi,"");
  const colours=coloursOf(request).filter(c=>c.name!=="neon");
  const name=colours[0]?.name;
  const own = {key:item.fabric, by:"maker", why:item.maker+"’s own "+(cloth(item.fabric)?.name || "cloth").toLowerCase()};
  if (name && PRINTED[item.id]?.includes(name)) return {...own, why:"the print is in that colour already"};
  const palette = terms(request).filter(w=>["purple","metallic","silk","denim","velvet","cotton","ripstop","linen","wool","viscose"].includes(w));
  if (palette.includes("purple") && palette.includes("metallic")) return own;
  if (base && /\b(match (?:my |the )?(mini|top|base|shorts)|same colou?r)\b/i.test(request)) return {key:base.key, by:"visitor", why:"to match, as you asked"};
  if (!palette.length && !name) {
    if (/\b(contrast|original|maker.s|designer.s)\b/i.test(request)) return own;
    // a mood for the colours ("soft pastels", "warm earthy neutrals", "colourful but elegant", "shades of one colour")
    const mood = moodOf(request);
    if (mood && mood.palette) {
      const way = paletteById(mood.palette), fake = {kind, cut:item.parts[0].cut};
      return {key:asOneWith(item, way[roleOf(fake)]), by:"visitor", why:"the "+way.name+" palette’s "+roleOf(fake)+", for "+mood.said};
    }
    if (mood && mood.tone && page && page.modules.length) return clothFor(item, page, {replacing:replacedBy(page,item), tone:mood.tone});
    return clothFor(item, page, {replacing:replacedBy(page,item)});
  }
  const order = [...new Set([...choices(item), ...fabrics])];
  const candidates = order.filter(f=>{
    if (!f.stock) return false;
    const available = terms(f.name);
    return palette.every(w => available.includes(w) || (w==="metallic" && f.key==="nylon-ripstop/ice"));
  });
  if (!name) return candidates[0] ? {key:candidates[0].key, by:"visitor", why:"the "+palette.join(" ")+" you asked for"} : own;
  // a fabric and a colour: that fabric in the nearest colour it comes in; colours alone: the stylist's honest pick.
  // "chocolate trousers with an ivory blouse": a colour named with a garment goes on that garment
  const fabric = palette.length && candidates[0] ? candidates[0].fabric : null;
  const bound = boundColours(request, colours);
  const mine = bound.get(familyOf(item));
  const free = colours.filter(col=>![...bound.values()].includes(col));
  const pick = mine ? recommend(item, [mine], {fabric}) : free.length ? recommend(item, free, {fabric, accent:accentIn(request, free)}) : null;
  if (!pick) return own;
  // the maker's own cloth when it is the colour asked for
  const made = cloth(item.fabric), asked = colours.find(col=>col.name===pick.colour);
  if (made && asked && gap(lab(made.hex), lab(asked.hex)) < SAME) return {...own, by:"visitor", why:"the "+asked.name+" you asked for, as the designer made it"};
  return pick;
}
const COLOUR_MOODS = [
  [/\b(?:soft |pale |light |delicate |gentle )?pastels?\b|\b(?:soft|pale|delicate|powdery|sugared|sorbet) (?:colou?rs?|tones?|shades?|palette)\b/, {palette:"sorbet"}],
  [/\b(?:warm |soft |rich )?(?:earthy|earth tones?|neutrals?|natural tones?|nude tones?|browns? and creams?)\b/, {palette:"espresso"}],
  [/\b(?:colou?rful|bold|bright|vibrant|vivid|playful|fun|joyful|punchy|colour ?-?blocked?)\b/, {palette:"sunset"}],
  [/\b(?:shades of (?:one|a single|the same) colou?r|tonal|tone on tone|ombr[eé])\b/, {tone:"tonal"}],
  [/\b(?:all )?(?:one|a single|the same) colou?r\b|\bmonochrom(?:e|atic)\b|\bhead to toe\b/, {tone:"mono"}],
];
/** The mood words of a request that stand for colours: {palette} or {tone}, with what was said. */
export function moodOf(request) {
  const t = String(request).toLowerCase();
  for (const [re, what] of COLOUR_MOODS) { const m = re.exec(t); if (m) return {...what, said:m[0].trim()}; }
  return null;
}
const KIND_WORDS = [[/\b(?:tops?|blouses?|shirts?|bodices?|tees?|camisoles?|vests?|jumpers?|bustiers?|corsets?)\b/, "bodice"], [/\b(?:sleeves?|cuffs?|arms?)\b/, "sleeves"],
  [/\b(?:skirts?|panels?|minis?|midis?|maxis?)\b/, "skirt"], [/\b(?:trousers?|pants|legs?|jeans|culottes|shorts|flares|bermudas?|cargos?)\b/, "trousers"]];
/** The colours a request ties to a garment ("chocolate trousers", "a blouse in ivory"): Map family → colour. */
export function boundColours(request, colours) {
  const t = " "+String(request).toLowerCase().replace(/[^a-z0-9#]+/g," ")+" ";
  const out = new Map();
  for (const col of colours) {
    const at = t.indexOf(" "+col.name+" ");
    if (at < 0) continue;
    const after = t.slice(at+col.name.length+1).trim().split(" ").slice(0,3).join(" ");
    const before = t.slice(0,at).trim().split(" ").slice(-4).join(" ");
    const near = KIND_WORDS.find(([re])=>re.test(after)) || (/\b(?:in|of)$/.test(before) ? KIND_WORDS.find(([re])=>re.test(before)) : null);
    if (near && !out.has(near[1])) out.set(near[1], col);
  }
  return out;
}
/** The colour a request keeps for small touches ("cream with pink accents", "a touch of pink"), or null. */
export function accentIn(request, colours) {
  const m = /\b(?:(?:accents?|touch(?:es)?|hints?|pops?|splash|dash|details?|trims?) of ([a-z ]+?)|([a-z]+(?: [a-z]+)?) (?:accents?|touches|details|trims?|highlights))\b/.exec(String(request).toLowerCase());
  if (!m) return null;
  const said = (m[1] || m[2]).trim();
  return colours.find(c=>said.endsWith(c.name)) || null;
}
export function suggestedCloth(item, brief="", page=null) { return suggestion(item, brief, page).key; }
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
  // A worn top is the base for sleeves only if it takes them: the waistcoat has no sleeve zip, so
  // nothing promises to keep it and the plan is the reason the page gives.
  const taken = zip==="sleeve" && base && !first && ranked.length ? compatibility(page,ranked[0].item) : null;
  const plan = first && ranked.length ? "I can put the "+baseName(page,first)+" on first, then zip this onto it." : zip && ranked.length ? (taken && !taken.ok && taken.reason ? taken.reason : base ?
    "I can keep your "+baseName(page,base)+" and change just the "+(zip==="skirt-length"?"skirt panel.":zip==="sleeve"?"sleeves.":"trouser legs.") :
    zip==="skirt-length" ? "These panels need a skirt base. Fit a mini first." : zip==="sleeve" ? "These sleeves need a top with a sleeve zip. Fit the crew top first." : "These legs need a shorts base. Fit shorts first.") : "";
  const matches = ranked.slice(from,from+3).map(({item,hits}) => {
    const pick = suggestion(item,query,page);
    const swatch = pick.key;
    const f = cloth(swatch);
    const check = compatibility(page,item);
    const original = cloth(item.fabric);
    // the cloth model (js/cloth.js): how the shown cloth hangs on this design, against the maker's cloth
    const part = item.parts.at(-1), how = constructionWord(part);
    const hang = swatch!==item.fabric ? hangNote(item.fabric, swatch, part.drape || null) : "";
    const suits = f ? clothSuits(f.fabric, how, item.fabric.split("/")[0]) : null;
    return {id:item.id, name:item.name, maker:item.maker, group:item.group, matched:hits, join:joinText(item), construction:constructionOf(item,page), swatch,
      setName:item.set?.name, partOnly:zip || undefined,
      finishingExtra:item.finishing || undefined, fits:check.ok, reason:check.reason, patternGBP:item.price, madeGBP:madeToOrder(item,f,original)?.total, cloth:f ? f.name+" (£"+f.price+"/m)" : "Custom fabric",
      // the stylist's reasons: who chose the cloth shown, why, the maker's own cloth, and how the hang would change
      by:pick.by, why:pick.why, original:original ? original.name : undefined, originalKey:item.fabric,
      ...(f && !f.stock ? {onRequest:true} : {}), ...(pick.note ? {approx:pick.note} : {}), ...(hang ? {hang} : {}), ...(suits ? {suits} : {})};
  });
  if (matches.length) recent.set(page,{matches,query});
  // what the shop has not got, said once, with the search's own note
  const honest = [...new Set(matches.map(m=>m.approx).filter(Boolean))].join(" ");
  const answer = {matches, note:[note,honest].filter(Boolean).join(" ") || note, plan, total:ranked.length, ...(near.length ? {near} : {}), ...(missed.length ? {missed} : {}), source:"Demo pattern licences. Fabric from The Remnant Room catalogue. Check available metres before ordering."};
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
/**
 * What the drafts did to make two designs one: a top and sleeves that were not made for each other are
 * both redrawn to one armhole (js/garments/bodice.js: standardArmhole). Said only when the pair on the
 * figure measures up (js/join-facts.js), with the zip it shares; "" for the parts of one design.
 */
export function redrawn(page,item) {
  const at = kind => page.modules.findIndex(m=>m.kind===kind), drafts = page.derived?.drafts || [];
  const top = at("bodice"), arm = at("sleeve");
  if (!["bodice","sleeve"].includes(item.parts[0].kind) || !drafts[top] || !drafts[arm]) return "";
  const pair = pairFacts(drafts[top],drafts[arm]);
  if (!pair.ok || !pair.base.armhole) return "";
  return " I redrew the patterns so the top and the sleeves fit each other, with one "+pair.base.armhole.armholeCm.toFixed(1).replace(/\.0$/,"")+" cm zip at each armhole.";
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
  // The wearer may have reversed or recoloured the base since the search. A key names the visitor's
  // choice; otherwise the stylist coordinates the piece with what stays on (js/stylist.js).
  const pick = key ? {key, by:"visitor", why:""} : suggestion(item,hit ? query : "",page);
  const fabric = cloth(pick.key);
  if (key && !fabric) return fail("Choose a listed fabric and colour.");
  const next = item.parts.map((p,index) => {
    const uid = moduleId(item,index);
    const outward = p.faceOut === "side2" ? "side2" : "side1";
    const faces = {...(p.faces || {side2:{colour:"black"}})};
    if (fabric) faces[outward] = asFace(fabric);
    return page.checkSavedModule({kind:p.kind, cut:p.cut || {}, drape:p.drape, faces, faceOut:outward,
      name:item.name + (item.parts.length > 1 ? index ? " · extension" : " · base" : ""),
      uid, pieceId:uid, look:page.lookId, origin:"studio", reversible:p.reversible, chosen:pick.by});
  });
  if (next.some(m=>!m || !m.faces)) return fail("This cut or fabric cannot be fitted here.");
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
  // the reason, when the stylist or the brief chose the cloth (not the maker's own, not a cloth the visitor named)
  const styled = pick.why && pick.by!=="maker" && pick.key!==item.fabric ? ", "+pick.why : "";
  return {ok:true, message:"I fitted "+item.name+" by "+item.maker+(fabric?" in "+fabric.name+styled:"")+"."+(keptBase || redrawn(page,item))+(result.said ? " "+result.said : ""),
    changed:next.map(m=>m.uid), kind:"styling", by:pick.by, why:pick.why || undefined};
}
