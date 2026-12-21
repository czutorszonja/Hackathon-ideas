// The live fitting starts with an open armhole. Keep the photographed capsule,
// explicitly selected film frames and the visitor's saved pieces as they were.
export const MINI_SLEEVE_ID = "fit-mini-sleeves";
export const miniSleeves = {
  uid:MINI_SLEEVE_ID, name:"Mini sleeves", kind:"sleeve", drape:"medium", reversible:true,
  cut:{sleeve:{length:"mini",profile:"straight"}}
};
export const isMini = m=>m?.kind==="sleeve" && m.cut?.sleeve?.length==="mini";
export const isFittingTop = m=>m?.kind==="bodice" && ["set","flat"].includes(m.cut?.shoulder?.style) &&
  (m.uid==="n-tee" || m.uid?.startsWith("mk-"));

export function fittingPiece(p) {
  if (p.uid==="n-waistcoat") return p;
  const upper=p.kind==="bodice" || p.kind==="sleeve";
  const side1=upper ? {fabric:"ponte-roma",colour:"plum"} : {fabric:"rigid-denim",colour:"light-wash"};
  const side2=upper ? {fabric:"viscose-challis",colour:"blush"} : {fabric:"wool-crepe",colour:"camel"};
  return {...p, faces:{side1,side2}, ...(p.uid==="n-tee" ? {
    name:"Crew bodice",cut:{...p.cut,shoulder:{style:"set"}}
  }:{})};
}
