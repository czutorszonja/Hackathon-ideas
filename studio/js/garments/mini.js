// The studio fitting treats the set-in crown as its own removable pair. Use the
// bodice drafter's actual outline, grain, seam allowance and notches. Never draw
// or charge for the same pair on both the top and the sleeves.
const prototype = "Fitting prototype. Check the armhole, crown ease and fastening on a toile before cutting the final fabric.";
const isCap = p=>p.id==="cap-sleeve";
const head = top=>top.pieces.find(isCap);
function crown(top, mini) {
  const piece=head(top);
  const title=mini ? "Mini sleeve" : "Sleeve head";
  return {...piece, name:title, labels:piece.labels.map((l,i)=>({...l,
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
    summary:{lengthCm,hemCm:J,capCrownCm:top.summary.capCrownCm,armholeCm:top.summary.armholeSewnCm},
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
      sleeve.notes.push("Attach the extension at the sleeve head’s lower edge.",prototype);
    }
  }
}
