exec(open('dbg_map.py').read().split("print('hc'")[0])
from lowers import perim
for h in np.arange(70,93,1.0):
    poly,cum,sE,sf,d=M.ring('leg',h); hull=body.hull('leg',h,1)
    print(h,'d',round(d,2),'perimHull',round(perim(hull),1),'ring',round(sE,1),'sf',round(sf,3),'W',[round(v,1) for v in M.widths('leg',h)], 'minx', poly[:,0].min().round(2), 'n hull', len(hull))
