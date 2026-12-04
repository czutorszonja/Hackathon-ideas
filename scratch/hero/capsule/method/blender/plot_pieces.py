import json, sys
from PIL import Image, ImageDraw
S=8
cols=[(200,0,0),(0,140,0),(0,0,200),(180,120,0),(150,0,150),(0,150,150),(90,90,90),(255,100,0)]
for k in ['O1','O2','O3']:
    d=json.load(open(f'export/{k}.json'))
    pcs=[(dr['kind'],p) for dr in d['drafts'] for p in dr['pieces']]
    if d['extra']: pcs+= [(kk,p) for kk,dr in d['extra'].items() for p in dr['pieces']]
    pcs=[(a,p) for a,p in pcs if p['bbox']['width']>8 and p['bbox']['height']>8 or 'band' in p['id']]
    W=sum(int(p['bbox']['width']*S)+30 for _,p in pcs)+30; H=int(max(p['bbox']['height'] for _,p in pcs)*S)+80
    im=Image.new('RGB',(W,H),'white'); dr=ImageDraw.Draw(im); x0=20
    for kind,p in pcs:
        o=p['outline']; n=len(o)
        names=list(p['edges'].items())
        for ei,(nm,(a,b)) in enumerate(names):
            nb = names[ei+1][1][0] if ei+1<len(names) else n
            idx=list(range(a,nb+1)); pts=[(x0+o[i%n][0]*S, 40+o[i%n][1]*S) for i in idx]
            dr.line(pts,fill=cols[ei%len(cols)],width=3)
            m=pts[len(pts)//2]; dr.text(m,nm,fill=cols[ei%len(cols)])
        for dt in (p.get('darts') or []):
            a=dt['legs'][0]; b=dt['legs'][1]; ap=dt['apex']
            dr.line([(x0+a[0]*S,40+a[1]*S),(x0+ap[0]*S,40+ap[1]*S),(x0+b[0]*S,40+b[1]*S)],fill=(0,0,0),width=1)
        dr.text((x0,10),f"{kind}:{p['id']} fold={p['onFold']} x{p['copies']}",fill=(0,0,0))
        x0+=int(p['bbox']['width']*S)+30
    im.save(f'cache/pieces-{k}.png')
    print(k, im.size)
