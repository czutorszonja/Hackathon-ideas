// node join.cjs <out> '[{"look":..}|{"pieces":[..]}]' '[[yaw,height factor,zoom,side],..]' : joins up close
const {chromium}=require("playwright");(async()=>{const b=await chromium.launch();const sets=JSON.parse(process.argv[3]);const shots=JSON.parse(process.argv[4]);const out=process.argv[2];const N=2;let at=0;
const one=async()=>{while(at<sets.length){const k=at++;const st=sets[k];const p=await b.newPage({viewport:{width:1000,height:900}});await p.goto((process.env.BASE||"http://127.0.0.1:8080")+"/#by-hand");await p.waitForFunction(()=>document.querySelector("#stage canvas"),null,{timeout:30000});await p.waitForTimeout(1200);
console.log(JSON.stringify(st),JSON.stringify(await p.evaluate(async(q)=>{const {App}=await import("./js/app.js");await App.viewReady;if(q.look){const r=App.page.loadSample("capsule",{look:q.look});return r.ok||r.reason}return (q.pieces||[]).map(x=>{const r=App.page.assemble({do:"attach",piece:x});return r.ok||r.reason})},st)));
await p.addStyleTag({content:".stage-tools,.stage-chips,#stage-label,.stage-hotspots,.stage-caption{display:none!important}"});await p.waitForTimeout(2200);
for(let i=0;i<shots.length;i++){await p.evaluate(async([y,h,z,sx])=>{const {App}=await import("./js/app.js");const c=App.page.previewController._three;const t=c.controls.target,q=c.camera.position;if(!window.__d){window.__d=Math.hypot(q.x-t.x,q.z-t.z);window.__ty=t.y;window.__tx=t.x;window.__tz=t.z;}c.controls.minDistance=0;c.controls.enableDamping=false;const a=y*Math.PI/180;t.y=window.__ty*h;t.x=window.__tx+(sx||0)*Math.cos(a);t.z=window.__tz-(sx||0)*Math.sin(a);const d=window.__d*z;q.x=t.x+d*Math.sin(a);q.z=t.z+d*Math.cos(a);q.y=t.y+d*0.05;c.controls.update();},shots[i]);
await p.waitForTimeout(450);const bx=await p.locator("#stage").boundingBox();await p.screenshot({path:`${out}-${k}-${i}.png`,clip:{x:bx.x+bx.width/2-220,y:Math.max(0,bx.y+bx.height/2-220),width:440,height:440}});}await p.close()}};
await Promise.all(Array.from({length:N},one));await b.close();require("child_process").execFileSync("python3",["-c",`
from PIL import Image
n=${sets.length};m=${shots.length}
o=Image.new("RGB",(440*m,440*n))
for k in range(n):
  for i in range(m): o.paste(Image.open(f"${out}-{k}-{i}.png").convert("RGB").point(lambda v:int(255*(v/255)**0.55)),(i*440,k*440))
o.save("${out}.jpg",quality=88)`]);})()
