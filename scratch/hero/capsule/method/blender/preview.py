# preview.py: quick orthographic flat-shaded preview of sim npz files over the figure (PIL, painter's sort).
#   python3 preview.py out.png export/O1.json cache/a.npz[:start] ... [--views 0,90,180] [--sew]
import sys, json, numpy as np
from PIL import Image, ImageDraw
args = [a for a in sys.argv[1:] if not a.startswith('--')]
opts = [a for a in sys.argv[1:] if a.startswith('--')]
out, exp = args[0], args[1]
views = [0, 35, 90, 180]
for o in opts:
    if o.startswith('--views='): views = [float(v) for v in o[8:].split(',')]
crop = None
for o in opts:
    if o.startswith('--crop='): crop = [float(v) for v in o[7:].split(',')]  # ymin,ymax
ex = json.load(open(exp))
meshes = []
for m in ex['meshes']:
    if m['parent'] in ('figure', 'figure-extras'):
        meshes.append((np.array(m['pos']).reshape(-1, 3), np.array(m['idx']).reshape(-1, 3), (126, 106, 94), None))
cols = [(60, 62, 70), (200, 170, 130), (90, 120, 170), (170, 90, 90), (230, 230, 225)]
for k, a in enumerate(args[2:]):
    path, key = (a.split(':') + ['pos'])[:2]
    z = np.load(path)
    sew = z['sew'] if '--sew' in opts else None
    meshes.append((z[key], z['tris'], cols[k % len(cols)], sew))
y0, y1 = (crop if crop else (-5, 190))
H = 900; sc = H / (y1 - y0); W = int(60 * sc)
img = Image.new('RGB', (W * len(views), H), (205, 200, 192)); dr = ImageDraw.Draw(img)
L = np.array([0.4, 0.5, 0.75]); L /= np.linalg.norm(L)
for vi, yaw in enumerate(views):
    a = np.radians(yaw); R = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
    polys = []
    for P, T, col, sew in meshes:
        Q = P @ R.T
        tri = Q[T]; n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
        sh = np.abs(n @ L) * 0.75 + 0.25
        zc = tri[:, :, 2].mean(1)
        for t in range(len(T)):
            polys.append((zc[t], tri[t], tuple(int(c * sh[t]) for c in col)))
    polys.sort(key=lambda p: p[0])
    for _, tri, c in polys:
        pts = [(vi * W + W / 2 + q[0] * sc, (y1 - q[1]) * sc) for q in tri]
        dr.polygon(pts, fill=c)
    for P, T, col, sew in meshes:
        if sew is None or len(sew) == 0: continue
        Q = P @ R.T
        for a_, b_ in sew:
            if Q[a_, 2] < -2 and Q[b_, 2] < -2: continue
            dr.line([(vi * W + W / 2 + Q[a_, 0] * sc, (y1 - Q[a_, 1]) * sc), (vi * W + W / 2 + Q[b_, 0] * sc, (y1 - Q[b_, 1]) * sc)], fill=(255, 0, 0), width=1)
img.save(out)
print(out, img.size)
