import json,os,sys
from PIL import Image
RAW,OUT=sys.argv[1:3]; T=460; S={}
def box(d):
    if d["kind"]=="bodice": return (190,215,610,635)
    if d["kind"]=="sleeve": return (40,200,760,920)
    return (190,470,610,890) if not d["length"] else (20,480,780,1240)
L=json.load(open(RAW+"/list.json")); cols=2 if len(L)>1 else 1; o=Image.new("RGB",(cols*(3*T+12),-(-len(L)//cols)*(T+8)),"white")
for i,d in enumerate(L):
    s=S.setdefault(d["sheet"],Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../studio/media/collective/%s.webp"%d["sheet"])).convert("RGB")); c=s.width/d["grid"]; x=d["image"]%d["grid"]*c; y=d["image"]//d["grid"]*c
    X=i%cols*(3*T+12); Y=i//cols*(T+8); o.paste(s.crop((int(x),int(y),int(x+c),int(y+c))).resize((T,T)),(X,Y))
    for k in (0,1): o.paste(Image.open(f"{RAW}/{d['id']}-{k}.png").convert("RGB").crop(box(d)).resize((T,T),Image.LANCZOS),(X+(k+1)*T,Y))
o.save(OUT,quality=86); print(o.size)
