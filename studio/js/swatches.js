// Shared by the marketplace and the no-key model. Use supplier IDs throughout so
// the fitting, the cutting room and the shop all describe the same cloth.
import { isMini } from "./fitting-set.js";
import { FABRIC_OPTIONS } from "./fabric-options.js";
import { FABRIC } from "./copy.js";
import { SITE } from "./config.js";

// Each listed cloth with how it behaves (the shop's own words: finish, fibre, drape, weight, stretch,
// goodFor) and its colour family, for the stylist (js/stylist.js) and the fabric advice.
const listed = FABRIC_OPTIONS.flatMap(f => f.colours.map(c => ({
  key:f.id+"/"+c.id, fabric:f.id, colour:c.id, label:c.name, hex:c.hex, family:c.family,
  name:f.name.startsWith(c.name+" ") ? f.name : c.name+" "+f.name.toLowerCase(),
  stock:c.stockMetres, price:f.pricePerMetre, width:f.widthCm,
  finish:f.finish, fibre:f.fibre, drape:f.drape, weightGsm:f.weightGsm, stretch:f.stretch, goodFor:f.goodFor,
  ...(c.pattern ? {pattern:c.pattern} : {})
})));
/** The plain ones: what a colour or a mood picks from. An embroidered or printed fabric is worn when somebody chooses it. */
export const fabrics = listed.filter(f=>!f.pattern);
export const everyFabric = listed;
export const patterned = listed.filter(f=>f.pattern);
export const cloth = key => listed.find(f => f.key===key);

export const aliases = {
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

/** One fabric for every piece on the mannequin, on the side facing out: one change, so one Undo. */
export function recolourAll(page,key) {
  const f=cloth(key);
  if (!f || !page.modules.length) return {ok:false,reason:"Choose a piece on the mannequin and a listed colour."};
  const changed=page.modules.filter(m=>wornCloth(page,m)?.key!==key).map(m=>m.uid);
  if (!changed.length) return {ok:true,changed,message:"Every piece already uses "+f.name+"."};
  const modules=page.modules.map(m=>{
    const side=m.faceOut || "side1";
    const faces={...(m.faces || page.faces),[side]:{...asFace(f),...(side==="side1" ? {print:"plain"} : {})}};
    return page.checkSavedModule({...m,faces,chosen:"visitor"});
  });
  if (modules.some(m=>!m?.faces)) return {ok:false,reason:"This fabric could not be fitted."};
  // a design made here keeps the change in its history (commitLookEdit); a fitting only in its Undo
  const result=page.lookId && page.currentLook()
    ? page.commitLookEdit(modules,{scope:"colour",extra:{assemblyUndo:page.undoWith("colour")}})
    : page.commitAssembly("colour",{modules,available:page.available});
  if (!result.ok) return result;
  return {ok:true,changed,message:"Every piece now uses "+f.name+".",
    ...(!f.stock ? {onRequest:FABRIC.onRequest([f.name],SITE.fabricShopName)} : {})};
}

// A fitting is a styling change. Keep the pattern, the reverse and the existing
// assembly history, so one Undo restores the previous colour, not a different cut.
// `by` records who chose the cloth (js/stylist.js CHOSEN): the visitor, unless the stylist says so.
export function recolour(page,uid,key,face=null,by="visitor") {
  const index=page.modules.findIndex(m=>m.uid===uid);
  const m=page.modules[index], f=cloth(key);
  if (!m || !f) return {ok:false,reason:"Choose a piece on the mannequin and a listed colour."};
  const side=face || m.faceOut || "side1", now=page.clothState(m)[side];
  if (now && now.fabric+"/"+now.colour===key) {
    if (m.chosen!==by && (m.origin==="capsule" || isMini(m) || m.uid.startsWith("mk-"))) {
      const r=page.commitAssembly("colour",{modules:page.modules.map(x=>x===m?{...x,chosen:by}:x),available:page.available},{uid});
      if (!r.ok) return r;
    }
    return {ok:true,changed:[],message:page.nameOf(m)+" already uses "+f.name+"."};
  }
  if (m.origin!=="capsule" && !isMini(m) && !m.uid.startsWith("mk-")) return page.setCloth(index,{[side]:asFace(f)});
  const faces={...(m.faces || page.faces),[side]:asFace(f)};
  const checked=page.checkSavedModule({...m,faces,chosen:by});
  if (!checked?.faces) return {ok:false,reason:"This fabric could not be fitted."};
  const modules=page.modules.map(x=>x===m?{...x,faces:{...faces,[side]:checked.faces[side]},chosen:checked.chosen}:x);
  const result=page.commitAssembly("colour",{modules,available:page.available},{uid});
  if (!result.ok) return result;
  return {ok:true,changed:[uid],message:page.nameOf(m)+" now uses "+f.name+".",
    ...(!f.stock ? {onRequest:FABRIC.onRequest([f.name],SITE.fabricShopName)} : {})};
}
