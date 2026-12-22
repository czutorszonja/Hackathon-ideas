// Shared by the marketplace and the no-key model. Use supplier IDs throughout so
// the fitting, the cutting room and the shop all describe the same cloth.
import { isMini, colourways, shadeFor, MINI_SLEEVE_ID } from "./fitting-set.js";
import { FABRIC_OPTIONS } from "./fabric-options.js";
import { FABRIC } from "./copy.js";
import { SITE } from "./config.js";

export const fabrics = FABRIC_OPTIONS.flatMap(f => f.colours.map(c => ({
  key:f.id+"/"+c.id, fabric:f.id, colour:c.id, label:c.name, hex:c.hex,
  name:f.name.startsWith(c.name+" ") ? f.name : c.name+" "+f.name.toLowerCase(),
  stock:c.stockMetres, price:f.pricePerMetre, width:f.widthCm
})));
export const cloth = key => fabrics.find(f => f.key===key);

const aliases = {
  black:["ink","black"], purple:["plum"], violet:["plum"], burgundy:["garnet","oxblood"],
  red:["signal","cherry","garnet","oxblood"], green:["emerald","sage","bottle-green"], pink:["hot-pink","blush","dusty-rose"],
  yellow:["lemon","mustard"], orange:["tangerine","ember","rust"], cream:["ivory","ecru","pearl"],
  gray:["grey","grey-marl"], grey:["grey","grey-marl"], blue:["sky","indigo","navy","midnight"], brown:["espresso","camel","caramel"]
};
const normal = text => " "+text.toLowerCase().replace(/[^a-z]+/g," ").trim()+" ";
const labels = [...new Set([...fabrics.flatMap(f=>[f.label.toLowerCase(),f.colour.replaceAll("-"," ")]), ...Object.keys(aliases)])]
  .sort((a,b)=>b.length-a.length);
export function requestedColour(text) {
  const request = normal(text);
  return labels.find(name=>request.includes(" "+name+" "));
}
/** Every cloth in the named colour, in the order the alias lists them. */
export function clothsIn(name) {
  if (!name) return [];
  const ids = aliases[name] || [name.replaceAll(" ","-")];
  return [...ids.flatMap(id=>fabrics.filter(f=>f.colour===id)), ...fabrics.filter(f=>!ids.includes(f.colour) && f.label.toLowerCase()===name)];
}
export function findColour(name, preferred=[]) {
  if (!name) return null;
  const ids = aliases[name] || [name.replaceAll(" ","-")];
  const matches = f=>f && (ids.includes(f.colour) || f.label.toLowerCase()===name);
  return preferred.map(cloth).find(f=>matches(f) && f.stock) ||
    ids.map(id=>fabrics.find(f=>f.stock && f.colour===id)).find(Boolean) || fabrics.find(matches);
}
export function wornCloth(page,m) {
  if (!m) return null;
  const face=page.clothState(m)[m.faceOut || "side1"];
  return face && cloth(face.fabric+"/"+face.colour);
}
export const asFace = f => ({fabric:f.fabric,colour:f.colour});

// A fitting is a styling change. Keep the pattern, the reverse and the existing
// assembly history, so one Undo restores the previous colour, not a different cut.
export function recolour(page,uid,key,face=null) {
  const index=page.modules.findIndex(m=>m.uid===uid);
  const m=page.modules[index], f=cloth(key);
  if (!m || !f) return {ok:false,reason:"Choose a piece on the mannequin and a listed colour."};
  const side=face || m.faceOut || "side1", now=page.clothState(m)[side];
  if (now && now.fabric+"/"+now.colour===key) return {ok:true,changed:[],message:page.nameOf(m)+" already uses "+f.name+"."};
  if (m.origin!=="capsule" && !isMini(m) && !m.uid.startsWith("mk-")) return page.setCloth(index,{[side]:asFace(f)});
  const faces={...(m.faces || page.faces),[side]:asFace(f)};
  const checked=page.checkSavedModule({...m,faces});
  if (!checked?.faces) return {ok:false,reason:"This fabric could not be fitted."};
  const modules=page.modules.map(x=>x===m?{...x,faces:{...faces,[side]:checked.faces[side]}}:x);
  const result=page.commitAssembly("colour",{modules,available:page.available},{uid});
  if (!result.ok) return result;
  return {ok:true,changed:[uid],message:page.nameOf(m)+" now uses "+f.name+".",
    ...(!f.stock ? {onRequest:FABRIC.onRequest([f.name],SITE.fabricShopName)} : {})};
}

// A palette is a single fitting. Colour only the outward faces, and keep the
// matching sample attachments ready for the next swap. Never edit a listing.
export function styleOutfit(page,id) {
  const way=colourways.find(w=>w.id===id);
  if (!way || !page.modules.length) return {ok:false,field:"palette",reason:"Choose a palette and an outfit first."};
  const changed=[];
  const apply=m=>{
    const f=cloth(shadeFor(m,way));
    if (wornCloth(page,m)?.key===f.key) return m;
    const side=m.faceOut || "side1";
    const face={...asFace(f),...(side==="side1" ? {print:"plain"} : {})};
    changed.push(m.uid);
    return {...m,faces:{...(m.faces || page.faces),[side]:face}};
  };
  const modules=page.modules.map(apply);
  const fitting=[...page.modules,...page.available].some(m=>m.uid===MINI_SLEEVE_ID);
  const available=page.available.map(m=>fitting && (m.origin==="capsule" || m.uid===MINI_SLEEVE_ID) ? apply(m) : m);
  if (changed.length) {
    const result=page.commitAssembly("colour",{modules,available});
    if (!result.ok) return result;
  }
  const colours=[...new Set(modules.map(m=>cloth(shadeFor(m,way)).label.toLowerCase()))];
  return {ok:true,changed,kind:"styling",message:"You’re wearing "+way.name+" in "+colours.join(", ")+"."};
}
