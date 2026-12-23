// node tee.cjs <out> "tee-mini|Look..." : loads sample looks, whole figure 4 sides + underarm close
const {chromium}=require("playwright");(async()=>{const b=await chromium.launch();const sets=JSON.parse(process.argv[3]);const out=process.argv[2];
await Promise.all(sets.map(async(st,k)=>{const p=await b.newPage({viewport:{width:1000,height:900}});const errs=[];p.on("pageerror",e=>errs.push(e.message));await p.goto("http://127.0.0.1:8080/#by-hand");await p.waitForFunction(()=>document.querySelector("#stage canvas"),null,{timeout:30000});await p.waitForTimeout(1200);
console.log(JSON.stringify(st),await p.evaluate(async(q)=>{const {App}=await import("./js/app.js");await App.viewReady;if(q.look){const r=App.page.loadSample("capsule",{look:q.look});return r.ok||r.reason}return (q.pieces||[]).map(x=>{const r=App.page.assemble({do:"attach",piece:x});return r.ok||r.reason})},st),errs.join());
await p.addStyleTag({content:".stage-tools,.stage-chips,#stage-label,.stage-hotspots,.stage-caption{display:none!important}"});await p.waitForTimeout(2200);
for(const [n,y,h,z] of [["a",0,1,.62],["b",35,1,.62],["c",90,1,.62],["d",180,1,.62],["e",20,1.45,.3],["f",145,1.45,.3]]){await p.evaluate(async([y,h,z])=>{const {App}=await import("./js/app.js");const c=App.page.previewController._three;const t=c.controls.target,q=c.camera.position;if(!window.__d){window.__d=Math.hypot(q.x-t.x,q.z-t.z);window.__ty=t.y;}c.controls.minDistance=0;c.controls.enableDamping=false;t.y=window.__ty*h;const d=window.__d*z;const a=y*Math.PI/180;q.x=t.x+d*Math.sin(a);q.z=t.z+d*Math.cos(a);q.y=t.y+d*0.05;c.controls.update();},[y,h,z]);
await p.waitForTimeout(450);const bx=await p.locator("#stage").boundingBox();const w=360,hh=560;await p.screenshot({path:`${out}-${k}-${n}.png`,clip:{x:bx.x+bx.width/2-w/2,y:Math.max(0,bx.y+bx.height/2-hh/2),width:w,height:hh}});}await p.close()}));
await b.close();require("child_process").execFileSync("python3",["-c",`
from PIL import Image
n=${sets.length}
o=Image.new("RGB",(300*6,467*n))
for k in range(n):
  for i,a in enumerate("abcdef"): o.paste(Image.open(f"${out}-{k}-{a}.png").convert("RGB").resize((300,467)),(i*300,k*467))
o.save("${out}.jpg",quality=86)`]);})()
