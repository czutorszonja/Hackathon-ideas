// The studio fitting treats the set-in crown as its own removable pair. Use the
// bodice drafter's actual outline, grain, seam allowance and notches. Never draw
// or charge for the same pair on both the top and the sleeves.
const prototype = "Fitting prototype. Check the armhole, crown ease and fastening on a toile before cutting the final fabric.";
const isCap = p=>p.id==="cap-sleeve";
const head = top=>top.pieces.find(isCap);
// a crown's edges are named index ranges into its outline (the bodice drafter's convention)
const run = (piece, name) => {
  const o=piece.outline, r=piece.edges && piece.edges[name];
  if (!Array.isArray(o) || !Array.isArray(r)) return 0;
  let L=0;
  for (let i=r[0]; i<(r[1]<r[0] ? r[1]+o.length : r[1]); i++) L+=Math.hypot(o[(i+1)%o.length][0]-o[i%o.length][0], o[(i+1)%o.length][1]-o[i%o.length][1]);
  return L;
};
const r2 = v=>Math.round(v*100)/100;
function crown(top, mini) {
  const piece=head(top);
  const title=mini ? "Mini sleeve" : "Sleeve head";
  // carried: this piece is the top's own sleeve head, so its join edge is the top's, not the sleeve's (js/join-facts.js)
  return {...piece, carried:"bodice", name:title, labels:piece.labels.map((l,i)=>({...l,
    text:i===0 ? title : /Crown sewn/i.test(l.text) ? "Detachable at armhole" :
      mini && /^Hem =/.test(l.text) ? "Finish lower edge" : l.text
  }))};
}

export function miniDraft(top) {
  if (!head(top)) return {ok:false,field:"sleeve",reason:"Mini sleeves need a bodice with an armhole attachment."};
  const J=top.summary.sleeveJoinCm, lengthCm=top.shape3d.capSleeveCm;
  return {ok:true,draft:{
    kind:"sleeve",label:"Mini sleeves",band:top.band,fitMode:top.fitMode,draftGirths:top.draftGirths,
    options:{length:"mini",shape:"straight"},pieces:[crown(top,true)],reversible:true,
    joins:top.joins.filter(j=>j.join==="sleeve").map(j=>({...j,side:"attaches"})),
    summary:{lengthCm,hemCm:J,capCrownCm:top.summary.capCrownCm,armholeCm:top.summary.armholeSewnCm,
      ...(top.summary.capMode ? {capMode:top.summary.capMode} : {}),...(top.summary.capCrownEaseCm!=null ? {crownEaseCm:top.summary.capCrownEaseCm} : {})},
    adjusters:[],shape3d:{type:"sleeve",mini:true,lengthCm,hemCm:J},
    notes:[prototype],warnings:[],designPending:[]
  }};
}

// This runs only on freshly drafted parts, before fabric estimates and PDF layout.
export function separateCrown(top,sleeves) {
  if (!head(top)) return;
  const crownFromTop=crown(top,true);
  const headFromTop=crown(top,false);
  top.shape3d.detachable=true;
  // what the top's own cap measures, kept on the top once the piece has gone to the sleeves: its join
  // edge (the standard sleeve join) and its crown, which zips to the armhole with the sleeve
  const cap=head(top);
  top.summary.capJoinMeasuredCm=r2(run(cap,"join"));
  top.summary.capCrownMeasuredCm=r2(Object.keys(cap.edges).filter(n=>/^crown/.test(n)).reduce((t,n)=>t+run(cap,n),0));
  top.label=top.label.replace(/ with (set-in|cap|flat) shoulders/,"")+" · sleeveless";
  top.pieces=top.pieces.filter(p=>!isCap(p));
  top.notes=top.notes.filter(s=>!/^((Set-in|Flat) shoulder|Cap sleeve)/.test(s));
  top.notes.push("Finish both armholes for wear without sleeves. The optional sleeves carry their own crowns.",prototype);
  for (const sleeve of sleeves) {
    if (sleeve.shape3d.mini) {
      sleeve.pieces=[crownFromTop];
    } else {
      sleeve.shape3d.detachable=true;
      sleeve.pieces.unshift(headFromTop);
      // the armhole the carried crown zips to, and the crown's ease over it, from the top's draft
      if (top.summary.armholeSewnCm) sleeve.summary.armholeCm=top.summary.armholeSewnCm;
      if (top.summary.capCrownCm) sleeve.summary.crownCm=top.summary.capCrownCm;
      if (top.summary.capMode) sleeve.summary.capMode=top.summary.capMode;
      if (top.summary.capCrownEaseCm!=null) sleeve.summary.crownEaseCm=top.summary.capCrownEaseCm;
      sleeve.notes.push("Attach the extension at the sleeve head’s lower edge.",prototype);
    }
  }
}
