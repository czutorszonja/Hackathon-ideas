// node arm.cjs <out.png> "Waistcoat,Mini" : the shoulder close, front three-quarter, side, back
const {chromium}=require("playwright");(async()=>{const b=await chromium.launch();const sets=(process.argv[3]||"Waistcoat,Mini;Crew top,Mini").split(";");
await Promise.all(sets.map(async(st,k)=>{const p=await b.newPage({viewport:{width:1000,height:900}});await p.goto("http://127.0.0.1:8080/#by-hand");await p.waitForFunction(()=>document.querySelector("#stage canvas"),null,{timeout:30000});await p.waitForTimeout(1500);
console.log(st,await p.evaluate(async(q)=>{const {App}=await import("./js/app.js");await App.viewReady;return q.map(x=>{const r=App.page.assemble({do:"attach",piece:x});return r.ok||r.reason||r.error})},st.split(",")));
await p.addStyleTag({content:".stage-tools,.stage-chips,#stage-label,.stage-hotspots,.stage-caption{display:none!important}"});await p.waitForTimeout(2200);
for(const y of [10,50,95,150]){await p.evaluate(async(y)=>{const {App}=await import("./js/app.js");const c=App.page.previewController._three;const t=c.controls.target,q=c.camera.position;if(!window.__d){window.__d=Math.hypot(q.x-t.x,q.z-t.z);window.__ty=t.y;}c.controls.minDistance=0;c.controls.enableDamping=false;t.y=window.__ty*1.76;const d=window.__d*0.24;const a=y*Math.PI/180;q.x=t.x+d*Math.sin(a);q.z=t.z+d*Math.cos(a);q.y=t.y+d*0.05;c.controls.update();},y);
await p.waitForTimeout(500);const bx=await p.locator("#stage").boundingBox();await p.screenshot({path:`${process.argv[2]}-${k}-${y}.png`,clip:{x:bx.x+bx.width/2-230,y:bx.y+bx.height/2-230,width:460,height:460}});}}));
await b.close();require("child_process").execFileSync("python3",["-c",`
from PIL import Image
o=Image.new("RGB",(460*4,460*${sets.length}))
for k in range(${sets.length}):
  for i,a in enumerate([10,50,95,150]): o.paste(Image.open(f"${process.argv[2]}-{k}-{a}.png").convert("RGB"),(i*460,k*460))
o.save("${process.argv[2]}.jpg",quality=88)`]);})()
