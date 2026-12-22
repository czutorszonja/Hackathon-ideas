// The fitted sample starts with an open armhole. Keep the photographed capsule,
// explicitly selected film frames and the visitor's saved pieces as they were.
export const MINI_SLEEVE_ID = "fit-mini-sleeves";
export const miniSleeves = {
  uid:MINI_SLEEVE_ID, name:"Mini sleeves", kind:"sleeve", drape:"medium", reversible:true,
  cut:{sleeve:{length:"mini",profile:"straight"}}
};
export const isMini = m=>m?.kind==="sleeve" && m.cut?.sleeve?.length==="mini";
export const isFittingTop = m=>m?.kind==="bodice" && ["set","flat"].includes(m.cut?.shoulder?.style) &&
  (m.uid==="n-tee" || m.uid?.startsWith("mk-"));

// The base and its zip-on extension always read as a single sweep of colour.
// Use the third shade only on the small caps, keeping longer sleeves tonal.
export const colourways = [
  {id:"sunset",name:"Sunset",top:"ponte-roma/hot-pink",bottom:"ponte-roma/tangerine",accent:"ponte-roma/lemon"},
  {id:"espresso",name:"Espresso",top:"ponte-roma/vanilla",bottom:"ponte-roma/espresso",accent:"silk-crepe-de-chine/champagne"},
  {id:"cherry",name:"Cherry",top:"ponte-roma/cherry",bottom:"ponte-roma/cherry",accent:"ponte-roma/cherry"}
];
export const shadeFor = (piece,way) => isMini(piece) ? way.accent :
  piece.kind==="bodice" || piece.kind==="sleeve" ? way.top : way.bottom;
function face(piece,way) {
  const [fabric,colour]=shadeFor(piece,way).split("/");
  return {fabric,colour};
}
export function fittingPiece(p) {
  const faces={side1:face(p,colourways[0]),side2:face(p,colourways[1])};
  if (p.uid==="n-tee") return {...p,faces,name:"Tilt bodice",cut:{
    body:{...p.cut.body,fit:"bodycon"}, shoulder:{style:"set"},
    neck:{style:"boat",depthCm:6,widthCm:11.5},asym:{side:"right",neckDropCm:10,hemCm:8}
  }};
  if (p.uid==="n-wide") return {...p,faces,drape:"fluid",cut:{
    leg:{...p.cut.leg,length:"floor",shape:{knee:1.04,hem:1.27}}
  }};
  return {...p,faces};
}

// Shared by the guided fitting and the no-key assistant. Match whole requests
// only, so “a cherry skirt” can still be a search or a single-piece edit.
export function requestedPalette(text) {
  const match=/^(?:(?:please|can you|could you) )*(?:try|wear|apply|use|switch to|give me|style me in|change (?:my |the )?(?:whole )?(?:look|outfit) to) (?:a |the )?(.+?)(?: look| palette| outfit)?(?: please)?[.!?]*$/.exec(text.trim().toLowerCase());
  if (!match) return;
  const name=match[1];
  if (name==="neutral" || name==="neutrals") return "espresso";
  const tones=name.split(/(?:,\s*(?:and )?| and | & )/).sort().join(" ");
  if (tones==="orange pink yellow") return "sunset";
  if (tones==="beige brown white") return "espresso";
  return colourways.find(w=>w.id===name)?.id;
}
