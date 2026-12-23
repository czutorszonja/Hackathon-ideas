import { CAPSULE_PIECES } from "./capsule.js";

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
// The studio opens in quiet colours: the capsule's own white and black, the waistcoat in ivory.
// The colourways above are there to be chosen.
function quietFaces(p) {
  const {side1,side2}=(p.faces ? p : CAPSULE_PIECES.find(c=>c.uid==="n-tee")).faces;
  return {side1:p.uid==="n-waistcoat" ? {fabric:"ponte-roma",colour:"vanilla"} : {...side1},side2:{...side2}};
}
export function fittingPiece(p) {
  const faces=quietFaces(p);
  // (23 Dec 2026: the sample is symmetric: a level boat neck and an even hem, so a photograph of
  // any other garment worn with it shows nothing slanted above or beside that garment)
  if (p.uid==="n-tee") return {...p,faces,name:"Level bodice",cut:{
    body:{...p.cut.body,fit:"bodycon"}, shoulder:{style:"set"},
    neck:{style:"boat",depthCm:6,widthCm:11.5}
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
