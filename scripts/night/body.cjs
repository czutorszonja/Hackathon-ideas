// node body.cjs <outprefix> [base]: the bare mannequin and a dressed one, front, side, back
const {chromium}=require("playwright");
(async()=>{const b=await chromium.launch();const base=process.argv[3]||"http://127.0.0.1:8080/";
await Promise.all([["bare",[]],["dress",["Waistcoat","Mini"]],["legs",["Crew top","Shorts","Wide legs"]]].map(async([n,pieces])=>{const p=await b.newPage({viewport:{width:900,height:1000}});
await p.goto(base+"#by-hand");await p.waitForTimeout(3500);
await p.evaluate(async(pieces)=>{const {App}=await import("./js/app.js");await App.viewReady;for(const x of pieces)App.page.assemble({do:"attach",piece:x});},pieces);
await p.addStyleTag({content:".stage-tools,.stage-chips,#stage-label,.stage-hotspots{display:none!important}"});
await p.waitForTimeout(3000);
for(const y of [0,90,180,35]){await p.evaluate(async(y)=>{const {App}=await import("./js/app.js");const c=App.page.previewController._three;const t=c.controls.target,q=c.camera.position;const d=Math.hypot(q.x-t.x,q.z-t.z);const a=y*Math.PI/180;q.x=t.x+d*Math.sin(a);q.z=t.z+d*Math.cos(a);c.controls.update();},y);
await p.waitForTimeout(900);await p.screenshot({path:`${process.argv[2]}${n}-${y}.png`,clip:{x:0,y:60,width:440,height:900}});}}));
await b.close();})();
