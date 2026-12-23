import sys
from PIL import Image
# zoom.py out.jpg id-turn[:x0,y0,x1,y1] ...   crops at 100 percent, side by side
D=sys.argv[1]; o=[]
for a in sys.argv[3:]:
    n,_,b=a.partition(":"); im=Image.open(f"{D}/{n}.png").convert("RGB")
    if b: im=im.crop(tuple(map(int,b.split(","))))
    k=640/im.height; o.append(im.resize((int(im.width*k),640),Image.LANCZOS))
W=sum(i.width for i in o)+8*len(o); s=Image.new("RGB",(W,640),"white"); x=0
for i in o: s.paste(i,(x,0)); x+=i.width+8
s.save(sys.argv[2],quality=88); print(s.size)
