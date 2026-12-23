// Explanatory flats, not cutting lines. The piece above the zip stays in place.
// Use the silhouette, length and cloth of the *extension* in both views of Ask.
export function zipSketch(part, colour="#732038", base="#fffaf0") {
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 240 240");
  svg.setAttribute("stroke-linejoin","round");
  const path=(d, fill="none", stroke="#51392d", width=1.3, extra={})=>{
    const p=document.createElementNS(ns,"path");
    for (const [k,v] of Object.entries({d, fill, stroke, "stroke-width":width, ...extra})) p.setAttribute(k,v);
    svg.append(p);
    return p;
  };
  const zip=(x1,x2)=>{
    for (const y of [71,85]) {
      path(`M${x1} ${y} H${x2}`,"none","#552d20",3);
      path(`M${x1+1} ${y} H${x2-1}`,"none","#f3d09e",2,{"stroke-dasharray":"1.6 2.2"});
    }
    path(`M${x1} 67 h5 v8 h-5 z`,"#d4a36a","#57381e",.85);
    path(`M${x1} 71 l-6 10 3 2 6-10 z`,"#f5cb91","#57381e",.8);
  };
  const skirt=part.kind==="skirt-length";
  const cut=(skirt ? part.cut.skirt : part.cut.leg) || {};
  const hem=({knee:132,midi:179,cropped:177,ankle:207,maxi:215,floor:220})[cut.length] || 191;
  const paper=base;
  const stitch={"stroke-dasharray":"2 2.5","stroke-opacity":.7};
  if (skirt) {
    path("M78 14 Q120 20 162 14 Q174 41 173 70 H67 Q66 41 78 14Z",paper);
    path("M75 22 Q120 28 165 22 M93 24 l4 20 2-20 M141 24 l2 20 4-20","none","#967561",1);
    const width=({flared:94,circle:106,pencil:47,straight:55,godet:97,"a-line":77})[cut.silhouette] || 70;
    const godet=cut.silhouette==="godet";
    const bend=godet ? hem-38 : 85+(hem-85)*.45;
    const edge=godet ? 53 : 53+(width-53)*.32;
    const left=120-width,right=120+width;
    const hemline=`M${left} ${hem-6} Q120 ${hem+6} ${right} ${hem-6}`;
    path(hemline+` Q${120+edge} ${bend} 173 86 H67 Q${120-edge} ${bend} ${left} ${hem-6} Z`,colour);
    if(width>65) {
      for(const f of [-.74,-.39,0,.39,.74]) {
        const x=120+f*width, y=hem-6*f*f;
        const top=godet ? bend-10 : 86;
        path(`M${120+f*51} ${top} L${x-6} ${y} L${x+4} ${y}Z`,"#2e160c","none",0,{opacity:.19});
        path(`M${120+f*51} ${top} L${x+5} ${y}`,"none","#fff8e4",2,{opacity:.34});
      }
    } else path(`M120 86 V${hem}`,"none","#34241c",.9,{opacity:.5});
    path(hemline,"none","#fff4da",1,{...stitch,transform:"translate(0,-4)"});
    if (cut.folds==="gathered") path("M69 90 H171","none","#341d14",7,{"stroke-dasharray":"1.3 2.6",opacity:.34});
    const slit=part.cut.slits?.find(s=>s.at==="left-front" || s.at==="right-front" || s.at==="cf");
    if (slit) {
      const x=slit.at==="left-front" ? 145 : slit.at==="right-front" ? 95 : 120;
      const apex=Math.max(94,hem-2*slit.heightCm);
      path(`M${x-8} ${hem} L${x} ${apex} L${x+8} ${hem-1}`,"#fff8e4");
      path(`M${x-11} ${hem-4} L${x} ${apex-4} L${x+11} ${hem-5}`,"none","#fff4da",1,stitch);
    }
    zip(67,173);
  } else {
    path("M77 14 Q120 19 163 14 Q176 33 181 70 H123 L120 54 117 70 H59 Q64 33 77 14Z",paper);
    path("M74 22 Q120 27 166 22 M120 24 V54 M127 24 V41 Q126 46 120 46 M86 23 Q82 36 67 40 M154 23 Q158 36 173 40","none","#967561",1);
    const [knee,end]=({wide:[31,35],flared:[20,38],balloon:[42,24],tapered:[27,19]})[cut.silhouette] || [27,26];
    const y=85+(hem-85)*.61;
    for(const mirror of [false,true]) {
      const t=mirror?{transform:"translate(240,0) scale(-1,1)"}:{};
      const x=83;
      path(`M59 86 H117 Q${x+knee} ${y} ${x+end} ${hem} H${x-end} Q${x-knee} ${y} 59 86 Z`,colour,"#51392d",1.3,t);
      path(`M72 86 L${x-4} ${hem} h-7 Z`,"#29190e","none",0,{...t,opacity:.16});
      path(`M88 86 L${x+1} ${hem}`,"none","#fff6de",cut.crease?1.4:3,{...t,opacity:cut.crease ? .52 : .18});
      const cuff=cut.cuff==="band";
      path(`M${x-end+1} ${hem-(cuff?9:4)} h${2*end-2}`,"none","#fff4da",1,{...t,...(cuff?{opacity:.68}:stitch)});
    }
    zip(59,117);
    zip(123,181);
  }
  return svg;
}
