// A sleeve comes off at the armhole, with its own head. The top's drafter cuts the head to the top's armhole; here
// it is joined to the sleeve below it, so the sleeve is one real pattern piece: crown, underarm seam, hem. Use the
// drafter's actual outline, grain, seam allowance, notches and eyelets: the top's sides are laced right up to the armhole,
// so the first few centimetres of the sleeve's underarm stay open and are laced on with them, or the crown would hold the
// sides shut. Never draw or charge for a head on both the top and the sleeves.
import { buildPiece } from "./sleeve.js";
import { DESIGN } from "./bodice.js";

const prototype = "Fitting prototype. Check the armhole, crown ease and fastening on a toile before cutting the final fabric.";
const isCap = p=>/^cap-sleeve/.test(p.id);
const headOf = top=>top.pieces.find(isCap);
// a crown's edges are named index ranges into its outline (the bodice drafter's convention)
const pointsOf = (piece, name) => {
  const o=piece.outline, r=piece.edges && piece.edges[name];
  if (!Array.isArray(o) || !Array.isArray(r)) return [];
  const out=[];
  for (let i=r[0]; i<=(r[1]<=r[0] ? r[1]+o.length : r[1]); i++) out.push(o[i%o.length]);
  return out;
};
const run = (piece, name) => pointsOf(piece, name).reduce((L,p,i,a)=>i ? L+Math.hypot(p[0]-a[i-1][0], p[1]-a[i-1][1]) : 0, 0);
const CROWN = ["crown-back-lower","crown-back-upper","crown-front-upper","crown-front-lower"];
const r1 = v=>Math.round(v*10)/10, r2 = v=>Math.round(v*100)/100;
const crownCm = piece=>CROWN.reduce((t,n)=>t+run(piece,n),0);
// how far down the underarm the lacing goes before the seam starts (the drafter bar-tacks the head's last centimetre and a half)
const openCm = head=>head.eyelets?.length ? Math.max(0, run(head,"underarm-front")-DESIGN.set.barTackCm) : 0;
// the point that far along an edge's points
const along = (pts, cm)=>{ let L=0; for (let i=1; i<pts.length; i++) { const [a,b]=[pts[i-1],pts[i]], s=Math.hypot(b[0]-a[0],b[1]-a[1]); if (L+s>=cm) { const t=(cm-L)/(s || 1); return [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t]; } L+=s; } return pts[pts.length-1]; };
const cutWords = copies=>copies===1 ? "Cut 1 in each fabric (right sides together)" : "Cut 2 in each fabric (a pair)";

/** The head alone, finished at its lower edge: the mini sleeves. */
function miniHead(top) {
  const piece=headOf(top);
  return {...piece, id:"cap-sleeve", head:true, name:"Mini sleeve", labels:piece.labels.map((l,i)=>({...l,
    text:i===0 ? "Mini sleeve" : /Crown sewn/i.test(l.text) ? "Detachable at armhole" : /^Hem =/.test(l.text) ? "Finish lower edge" : l.text
  }))};
}

export function miniDraft(top) {
  if (!headOf(top)) return {ok:false,field:"sleeve",reason:"Mini sleeves need a bodice with an armhole attachment."};
  const J=top.summary.sleeveJoinCm, lengthCm=top.shape3d.capSleeveCm;
  return {ok:true,draft:{
    kind:"sleeve",label:"Mini sleeves",band:top.band,fitMode:top.fitMode,draftGirths:top.draftGirths,
    options:{length:"mini",shape:"straight"},pieces:[miniHead(top)],reversible:true,
    joins:top.joins.filter(j=>j.join==="sleeve").map(j=>({...j,side:"attaches",...(top.summary.armholeSewnCm ? {zipLengthCm:top.summary.armholeSewnCm} : {})})),
    summary:{lengthCm,hemCm:J,capCrownCm:top.summary.capCrownCm,armholeCm:top.summary.armholeSewnCm,
      ...(top.summary.capMode ? {capMode:top.summary.capMode} : {}),...(top.summary.capCrownEaseCm!=null ? {crownEaseCm:top.summary.capCrownEaseCm} : {})},
    adjusters:[],shape3d:{type:"sleeve",mini:true,lengthCm,hemCm:J},
    notes:[prototype],warnings:[],designPending:[]
  }};
}

/**
 * The head and the piece below it (the sleeve, or a puff's join band) as one piece: the crown, then each underarm seam
 * straight on through the line where the two met. Both sides of that line are the same curve, square to the seam, so
 * nothing bends there and no length changes.
 */
function withHead(head, below, {id, name, title, words}) {
  const low=pointsOf(below,"join"), at=pointsOf(head,"join"), dx=at[0][0]-low[low.length-1][0], dy=at[0][1]-low[low.length-1][1];
  const to = p=>[p[0]+dx, p[1]+dy];
  const seam=head.segmentAllowances[head.edges["crown-back-lower"][0]];
  const names=Object.keys(below.edges), copies=below.copies, cut=cutWords(copies);
  const edges=CROWN.map(n=>({name:n, pts:pointsOf(head,n), allowance:seam}));
  for (const n of names) {
    if (n==="join") continue;
    const pts=pointsOf(below,n).map(to), allowance=below.segmentAllowances[below.edges[n][0]];
    edges.push({name:n, allowance, pts:n==="underarm-front" ? [...pointsOf(head,n), ...pts.slice(1)] : n==="underarm-back" ? [...pts, ...pointsOf(head,n).slice(1)] : pts});
  }
  for (let i=0; i<edges.length; i++) edges[(i+1)%edges.length].pts[0]=edges[i].pts[edges[i].pts.length-1];
  const all=edges.flatMap(e=>e.pts), top=Math.min(...all.map(p=>p[1])), foot=Math.max(...all.map(p=>p[1]));
  const crown=edges[1].pts[edges[1].pts.length-1], back=edges[0].pts[0], front=edges[3].pts[edges[3].pts.length-1], tall=foot-top;
  const open=openCm(head), tack = open ? [along(pointsOf(head,"underarm-front"),open), along([...pointsOf(head,"underarm-back")].reverse(),open)] : [];
  const near = q=>low.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<0.05);
  const joined=buildPiece({
    id, name, cut, copies, onFold:false, cutSingle:!!below.cutSingle, edges,
    grainline:{from:[crown[0],top+Math.min(3,tall*0.12)], to:[crown[0],top+tall*0.85]},
    notches:[edges[0].pts[edges[0].pts.length-1], crown, edges[2].pts[edges[2].pts.length-1], ...tack, ...(below.notches || []).filter(q=>!near(q)).map(to)],
    marks:(below.marks || []).filter(m=>m.type!=="eyelet").map(m=>({...m, at:to(m.at)})), eyelets:head.eyelets || [],
    labels:[title, cut, ...words].map((text,i)=>({text, at:[back[0]+Math.max(2,(front[0]-back[0])*0.12), back[1]+2.6+i*1+(i ? 0.4 : 0)], ...(i ? {} : {size:"title"})}))
      .concat([{text:"BACK", at:[back[0]+1,back[1]+1.2], size:"small"}, {text:"FRONT", at:[front[0]-3.4,front[1]+1.2], size:"small"}])
  });
  return {...joined, head:true};
}

// This runs only on freshly drafted parts, before fabric estimates and PDF layout.
export function separateCrown(top,sleeves) {
  const head=headOf(top);
  if (!head) return;
  const mini=miniHead(top), s=top.summary, armholeCm=s.armholeSewnCm, crown=r2(crownCm(head)), open=r1(openCm(head)), laced=(head.eyelets || []).length;
  const lacing = open ? `The top ${open} cm of the underarm seam stays open, with ${laced/2} eyelets on each edge, and is laced with the side of the top, so the bust still lets out with the sleeves on.` : null;
  top.shape3d.detachable=true;
  s.capCrownMeasuredCm=crown;
  top.label=top.label.replace(/ with (set-in|cap|flat) shoulders/,"")+" · sleeveless";
  top.pieces=top.pieces.filter(p=>!isCap(p));
  top.notes=top.notes.filter(t=>!/^((Set-in|Flat) shoulder|Cap sleeve)/.test(t));
  top.notes.push("Finish both armholes for wear without sleeves. The optional sleeves carry their own heads.",prototype);
  if (armholeCm) for (const j of top.joins) if (j.join==="sleeve") j.zipLengthCm=armholeCm;
  for (const sleeve of sleeves) {
    if (sleeve.shape3d.mini) {
      sleeve.pieces=[mini];
      if (lacing) { sleeve.summary.underarmOpenCm=open; sleeve.notes.unshift(lacing); }
      continue;
    }
    sleeve.shape3d.detachable=true;
    const i=sleeve.pieces.findIndex(p=>p.edges && p.edges.join);
    if (i<0) continue;
    const below=sleeve.pieces[i], puff=/^join-band/.test(below.id), side=/-(left|right)$/.exec(below.id)?.[0] || "", name=puff ? "Sleeve head" : below.name;
    // (a hem gathered into a cuff keeps the drafter's own words for it)
    const gather=(below.labels || []).map(l=>/gather hem [\d.]+ → [\d.]+ cm/.exec(l.text)?.[0]).find(Boolean);
    const fits=`Crown ${r1(crown)} cm, for a ${r1(armholeCm)} cm armhole`, hem=gather ? gather[0].toUpperCase()+gather.slice(1) : below.edges.hem ? `Hem ${r1(run(below,"hem"))} cm` : null;
    const words=[fits, hem, open ? `Underarm open ${open} cm, laced` : null].filter(Boolean);
    const piece=withHead(head,below,{id:puff ? `sleeve-head${side}` : below.id, name, title:name.toUpperCase(), words});
    // the head first, then what is gathered into it
    sleeve.pieces=[piece, ...sleeve.pieces.filter((p,k)=>k!==i)];
    Object.assign(sleeve.summary,{armholeCm,...(open ? {underarmOpenCm:open} : {}),crownCm:s.capCrownCm,crownHeightCm:s.capCrownHeightCm,
      ...(s.capMode ? {capMode:s.capMode} : {}),...(s.capCrownEaseCm!=null ? {crownEaseCm:s.capCrownEaseCm} : {})});
    for (const j of sleeve.joins) if (j.join==="sleeve" && armholeCm) j.zipLengthCm=armholeCm;
    const cap=top.shape3d.capSleeveCm || 10;
    sleeve.notes=sleeve.notes.map(t=>t
      .replace(/\(([\d.]+) cm from the join\)/,(m,L)=>`(${r1(Number(L)+cap)} cm from the shoulder)`)
      .replace(/The top edge is the standard sleeve join curve, exactly [\d.]+ cm\./,puff
        ? `Its head is cut in one with the band the puff is gathered into: a ${r1(crown)} cm crown for the ${r1(armholeCm)} cm armhole.`
        : `It is cut in one piece with its own head: a ${r1(crown)} cm crown, ${r1(s.capCrownHeightCm)} cm high, for the ${r1(armholeCm)} cm armhole.`)
      .replace(/is gathered into a [\d.]+ cm join band carrying the [\d.]+ cm join/,"is gathered into the lower edge of the sleeve head")
      .replace("the join edge is closed with the separating zip tape sandwiched between the layers","the crown is closed with the separating zip tape between the layers, and zips to the armhole"));
    sleeve.notes.push(...(lacing ? [lacing] : []),prototype);
  }
}
