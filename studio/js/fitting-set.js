import { CAPSULE_PIECES } from "./capsule.js";
import { DEFAULT_SHOULDER } from "./design-spec.js";

// A top whose sleeves come off at the armhole: the fitted sample, the marketplace's tops and the visitor's own designs
// (30 Dec 2026: every sleeve is a real one, cut in one piece with its head). The photographed capsule stays as it was.
export const MINI_SLEEVE_ID = "fit-mini-sleeves";
export const miniSleeves = {
  uid:MINI_SLEEVE_ID, name:"Mini sleeves", kind:"sleeve", drape:"medium", reversible:true,
  cut:{sleeve:{length:"mini",profile:"straight"}}
};
export const isMini = m=>m?.kind==="sleeve" && m.cut?.sleeve?.length==="mini";
// (a design that leaves its shoulder out has the usual one, as the drafter reads it)
export const isFittingTop = m=>m?.kind==="bodice" && !!m.cut && ["set","flat"].includes(m.cut.shoulder?.style ?? DEFAULT_SHOULDER) &&
  !m.cut.shoulder?.armlets && !["halter","strapless"].includes(m.cut.neck?.style) &&
  (m.uid==="n-tee" || /^(mk|pc)-/.test(m.uid || ""));

// The first three palettes, kept here for the fitting's older callers; the stylist (js/stylist.js
// PALETTES) has every palette, and requestedPalette moved there with them.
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
