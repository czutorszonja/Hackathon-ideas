import sys, json, numpy as np
sys.path.insert(0,'.')
from garment import Body
import lowers
ex=json.load(open('export/O1.json'))
m=[m for m in ex['meshes'] if m['name']=='figure'][0]
body=Body(np.array(m['pos']).reshape(-1,3), np.array(m['idx']).reshape(-1,3))
G=lowers.trousers(ex, body)
F=G.panels[0]; M=G.meta['mapper']
print('hc',M.hc)
for y in []:
    xi=lowers.row_extent(F.segs,F.inner,y); xs=lowers.row_extent(F.segs,F.sidee,y)
    x=(xi+xs)/2; q=F.map3d(x,y); h=F.h_of_y(y)
    r=M.ring('pelvis',h); 
    print(round(y,1), 'h',round(h,1),'xi',round(xi,1),'xs',round(xs,1),'->',q.round(1),'Wf/Wb',[round(v,1) for v in M.widths('pelvis',h)],'d',round(r[4],2),'sCB',round(r[2],1))
from lowers import perim
for h in [96,96.5,97,97.5,98]:
    hull=body.hull('pelvis',h); print(h, len(hull), round(perim(hull),1), hull[:,0].min().round(1), hull[:,0].max().round(1), hull[:,1].min().round(1), hull[:,1].max().round(1))
    s=body.sec[body._near(h)]; print('   torso', None if s['torso'] is None else len(s['torso']), 'L', None if s['L'] is None else len(s['L']))
from garment import arc_point
for h in [96.5,97.0,97.5]:
    poly,cum,sCB,sf,d=M.ring('pelvis',h)
    print(h,'d',round(d,2),'sCB',round(sCB,1),'cum end',round(cum[-1],1),'sf',round(sf,3),'n',len(poly),'p0',poly[0].round(1),'p5',poly[5].round(1), 'pt(0.25)',arc_point(poly,cum,0.25*sCB).round(1))
    print('   widths', M.widths('pelvis', round(h*2)/2))
