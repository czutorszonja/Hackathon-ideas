#!/usr/bin/env python3
"""Makes studio/js/body-sections.js: cross-sections of a real body for the Studio's figure.

    python3 scripts/body/sections.py <folder with the MakeHuman files> [out.js]

The folder holds, from github.com/makehumancommunity/makehuman (mesh and shape files: CC0):
  makehuman/data/3dobjs/base.obj
  makehuman/data/targets/macrodetails/{african,asian,caucasian}-female-young.target
  makehuman/data/targets/macrodetails/universal-female-young-averagemuscle-averageweight.target
  makehuman/data/targets/macrodetails/proportions/female-young-averagemuscle-averageweight-idealproportions.target
  makehuman/data/targets/breast/female-young-averagemuscle-averageweight-averagecup-maxfirmness.target
The mesh itself is not in this repository; only the 24 outlines cut from it are. Needs numpy.
"""
import os, sys, numpy as np

D = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "studio", "js", "body-sections.js")
SR = 1.0  # smoothing up the body, cm


def load(D):
    V=[];F=[];g=''
    for l in open(D+'/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g=l[2:].strip()
        elif l.startswith('f ') and g=='body': F.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    return np.array(V),F
def target(D,n,w,V):
    for l in open(f'{D}/{n}.target'):
        if l.startswith('#') or not l.strip(): continue
        p=l.split(); V[int(p[0])]+=w*np.array([float(x) for x in p[1:4]])
def body(D,extra=()):
    V,F=load(D)
    for n in ('african','asian','caucasian'): target(D,f'{n}-female-young',1/3,V)
    target(D,'universal-female-young-averagemuscle-averageweight',1,V)
    for n,w in extra: target(D,n,w,V)
    T=[]
    for f in F:
        T.append(f[:3]); 
        if len(f)==4: T.append([f[0],f[2],f[3]])
    T=np.array(T); u=np.unique(T); 
    V=V.copy(); V[:,1]-=V[u,1].min(); V*=10  # decimetres -> cm
    return V,T
def section(V,T,y):
    """segments of the mesh cut at height y, chained to closed loops of [x,z]"""
    d=V[:,1]-y; d=np.where(np.abs(d)<1e-7,1e-7,d)
    t=T[(np.sign(d[T]).sum(1)!=3)&(np.sign(d[T]).sum(1)!=-3)]
    nxt={}
    for a,b,c in t:
        P={}
        for i,j in ((a,b),(b,c),(c,a)):
            if d[i]*d[j]<0:
                k=(min(i,j),max(i,j)); s=d[i]/(d[i]-d[j]); P[k]=V[i]+s*(V[j]-V[i])
        ks=list(P)
        if len(ks)==2:
            nxt.setdefault(ks[0],[]).append((ks[1],P)); nxt.setdefault(ks[1],[]).append((ks[0],P))
    loops=[];seen=set()
    for s in nxt:
        if s in seen: continue
        loop=[];c=s
        while c is not None and c not in seen:
            seen.add(c); loop.append(nxt[c][0][1][c][[0,2]]); c=next((q for q,_ in nxt[c] if q not in seen),None)
        loops.append(np.array(loop))
    return loops

# the average of three women, a dress form's posture, scaled to 165 cm
V,T=body(D,[('female-young-averagemuscle-averageweight-idealproportions',.6),('female-young-averagemuscle-averageweight-averagecup-maxfirmness',.7)])
u=np.unique(T); V=V*(165/V[u,1].max()); H=165.0
def gs(x,s,wrap):
    n=len(x); k=np.arange(-int(4*s+1),int(4*s+1)+1); w=np.exp(-.5*(k/s)**2); w/=w.sum()
    i=(np.arange(n)[:,None]+k[None]); i=i%n if wrap else np.clip(i,0,n-1); return (x[i]*w[None,:,None] if x.ndim>1 else x[i]*w[None]).sum(1)
def ringloop(y,leg=False):
    L=[l for l in section(V,T,y) if len(l)>12]
    if leg: L=[l for l in L if l[:,0].mean()>1]; return min(L,key=lambda l:abs(l[:,0].mean()-9))
    return min(L,key=lambda l:abs(l[:,0].mean()))

N=64
def outline(p,cz):
    """64 points of a closed outline: where the rays of an ellipse as wide and deep as it meet it (0 = +x, 16 = front)"""
    a=np.abs(p[:,0]).max(); zf=p[:,1].max(); zb=p[:,1].min(); out=[]
    q=np.roll(p,-1,0)
    for j in range(N):
        th=2*np.pi*j/N; d=np.array([a*np.cos(th),((zf-cz) if np.sin(th)>0 else (cz-zb))*np.sin(th)])
        o=np.array([0,cz]); e=q-p; w=p-o; den=d[0]*e[:,1]-d[1]*e[:,0]; den=np.where(abs(den)<1e-12,1e-12,den)
        t=(w[:,0]*e[:,1]-w[:,1]*e[:,0])/den; u_=(w[:,0]*d[1]-w[:,1]*d[0])/den
        ok=(t>0)&(u_>=-1e-9)&(u_<=1+1e-9); out.append(o+d*(t[ok].max() if ok.any() else 1))
    out=np.array(out); m=out[(N//2-np.arange(N))%N]*[-1,1]; return (out+m)/2
fs=np.arange(.478,.7541,.0015); O=[]
for f in fs:
    p=ringloop(f*H)
    if f>.745: p=p[np.abs(p[:,0])<=15.4]   # the arms start here: the chest only
    O.append(outline(p,(p[:,1].max()+p[:,1].min())/2))
O=np.array(O)   # rows x 64 x 2

# a display figure's smoothness: soft up the body (more so at the bust, which has no points), soft round it
def g(n,s): k=np.arange(n)[:,None]-np.arange(n)[None]; w=np.exp(-.5*(k/s)**2); return w/w.sum(1,keepdims=True)
dy=(fs[1]-fs[0])*H
n=len(fs); sig=np.where((fs>.69)&(fs<.752),SR*2.2,SR); k=(np.arange(n)[:,None]-np.arange(n)[None])*dy
W=np.exp(-.5*(k/sig[:,None])**2); 
# mirror-pad: extend ends linearly so the smoothing does not pull the ends in
def smooth(A):
    pad=12; top=2*A[-1]-A[-2:-pad-2:-1]; bot=2*A[0]-A[pad:0:-1]; B=np.concatenate([bot,A,top]); m=len(B)
    s=np.concatenate([np.full(pad,sig[0]),sig,np.full(pad,sig[-1])]); kk=(np.arange(m)[:,None]-np.arange(m)[None])*dy
    w=np.exp(-.5*(kk/s[:,None])**2); w/=w.sum(1,keepdims=True); return np.einsum('ij,j...->i...',w,B)[pad:-pad]
S=smooth(O)
j=np.arange(64); d=np.minimum((j[:,None]-j[None])%64,(j[None]-j[:,None])%64)
def ang(A,s): w=np.exp(-.5*(d/s)**2); w/=w.sum(1,keepdims=True); return np.einsum('ij,rjk->rik',w,A)
S=ang(S,1.6)
L=[.478,.484,.491,.498,.505,.514,.524,.536,.55,.566,.584,.604,.624,.644,.664,.684,.698,.708,.716,.723,.730,.738,.745,.752]
C0=4.0
rows=[]
for f in L:
    i=np.interp(f,fs,np.arange(n)); a=int(np.floor(i)); t=i-a; q=S[a]*(1-t)+S[min(a+1,n-1)]*t
    zf,zb,ax=q[:,1].max(),q[:,1].min(),q[:,0].max(); c=(zf+zb)/2; B=(zf-zb)/2
    h=q[[*range(48,64),*range(0,17)]]   # back centre -> side -> front centre
    rows.append((f,ax,B,c-C0,np.round(np.stack([h[:,0]/ax,(h[:,1]-c)/B],1)*1000).astype(int)))
out=["// Cross-sections of a real body, from the crotch to the armpit: the shape the studio's figure is drawn to.",
"// Cut from the MakeHuman base mesh (an average adult woman; the mesh and its shape files are CC0,",
"// github.com/makehumancommunity/makehuman) by scripts/body/sections.py, smoothed as a display figure is.",
"// Each row: the height as a part of the body height, half width, half depth and depth centre in cm at",
"// 165 cm, then 33 points of the right half's outline from the centre back round to the centre front,",
"// as x / half width and z / half depth in thousandths. mannequin.js scales every row to the figure's girths.",
"export const BODY_ROWS = ["]
for f,a,B,c,h in rows: out.append(f"  [{f}, {a:.2f}, {B:.2f}, {c:.2f}, [{','.join(str(v) for p in h for v in p)}]],")
out.append("];\n"); open(OUT,'w').write("\n".join(out))
