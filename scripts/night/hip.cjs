// node hip.cjs <out.jpg-prefix> [base] [sets]: the hips close, bare and dressed, from 6 sides
const {chromium}=require("playwright");
const SETS={bare:[],slim:["Crew top","Shorts","Slim ankle legs"],mini:["Waistcoat","Mini"],shorts:["Waistcoat","Shorts"],wide:["Crew top","Shorts","Wide legs"]};
(async()=>{const b=await chromium.launch();const base=process.argv[3]||"http://127.0.0.1:8080/";const names=(process.argv[4]||"bare,slim,mini").split(",");
await Promise.all(names.map(async(n)=>{const p=await b.newPage({viewport:{width:1000,height:900}});
await p.goto(base+"#by-hand");await p.waitForFunction(()=>document.querySelector("#stage canvas"),null,{timeout:30000});await p.waitForTimeout(1500);
const r=await p.evaluate(async(pieces)=>{const {App}=await import("./js/app.js");await App.viewReady;return pieces.map(x=>App.page.assemble({do:"attach",piece:x}).ok)},SETS[n]);console.log(n,JSON.stringify(r));
await p.addStyleTag({content:".stage-tools,.stage-chips,#stage-label,.stage-hotspots,.stage-caption{display:none!important}"});await p.waitForTimeout(2200);
for(const y of [0,35,90,135,180,215]){await p.evaluate(async(y)=>{const {App}=await import("./js/app.js");const c=App.page.previewController._three;const t=c.controls.target,q=c.camera.position;if(!window.__d){t.y-=(t.y*0.0);window.__d=Math.hypot(q.x-t.x,q.z-t.z);window.__ty=t.y;}c.controls.minDistance=0;c.controls.enableDamping=false;t.y=window.__ty*0.98;const d=window.__d*0.42;const a=y*Math.PI/180;q.x=t.x+d*Math.sin(a);q.z=t.z+d*Math.cos(a);q.y=t.y+d*0.02;c.controls.update();},y);
await p.waitForTimeout(500);const bx=await p.locator("#stage").boundingBox();await p.screenshot({path:`${process.argv[2]}${n}-${y}.png`,clip:{x:bx.x+bx.width/2-200,y:bx.y+bx.height/2-280,width:400,height:560}});}}));
await b.close();require("child_process").execFileSync("python3",["-c",`
from PIL import Image
import sys
N="${names.join(",")}".split(",");A=[0,35,90,135,180,215];P="${process.argv[2]}"
o=Image.new("RGB",(400*6//1,560*len(N)),"white")
for j,n in enumerate(N):
  for i,a in enumerate(A): o.paste(Image.open(f"{P}{n}-{a}.png").convert("RGB"),(i*400,j*560))
o=o.resize((o.width*3//4,o.height*3//4));o.save(P+"sheet.jpg",quality=88)`]);})();
