import json,os,sys
from PIL import Image
# pair.py <folder with id-0.png, id-28.png> <out.jpg> id ...  : AI picture | front | turned, one row per id
D,OUT=sys.argv[1:3]; ids=sys.argv[3:]; H=os.path.dirname(os.path.abspath(__file__)); R=json.load(open(H+"/ref.json")); T=620
def box(r,W):
    k=W/800
    b=(180,205,620,645) if r["kind"]=="bodice" else (40,200,760,920) if r["kind"]=="sleeve" else (20,480,780,1240) if r["long"] else (190,470,610,890)
    return tuple(int(v*k) for v in b)
o=Image.new("RGB",(3*T,len(ids)*(T+8)),"white")
for i,n in enumerate(ids):
    r=R[n]; s=Image.open(f"/home/user/hackathon-ideas/studio/media/collective/{r['sheet']}.webp").convert("RGB"); c=s.width/r["grid"]; x=r["image"]%r["grid"]*c; y=r["image"]//r["grid"]*c
    o.paste(s.crop((int(x),int(y),int(x+c),int(y+c))).resize((T,T),Image.LANCZOS),(0,i*(T+8)))
    for k,yaw in enumerate(("0","28")):
        p=Image.open(f"{D}/{n}-{yaw}.png").convert("RGB"); o.paste(p.crop(box(r,p.width)).resize((T,T),Image.LANCZOS),((k+1)*T,i*(T+8)))
o.save(OUT,quality=88); print(o.size)
