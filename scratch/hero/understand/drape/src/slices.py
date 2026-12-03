# Horizontal cross-sections (top view, front at the bottom) of garment meshes and the body.
# python3 slices.py out.png "label=path[:scale]" ... ; body from --body path
import sys
from PIL import Image, ImageDraw, ImageFont
args = sys.argv[1:]
out = args.pop(0)
body = None; items = []; levels = [80, 72, 64, 56, 48, 40]
for a in args:
    if a.startswith('--body='): body = a[7:]
    elif a.startswith('--levels='): levels = [float(v) for v in a[9:].split(',')]
    else:
        lab, p = a.split('=', 1); sc = 1.0
        if p.endswith(':m'): p = p[:-2]; sc = 100.0
        items.append((lab, p, sc))
def load(p, sc):
    V, F = [], []
    for ln in open(p):
        if ln.startswith('v '):
            x, y, z = map(float, ln.split()[1:4]); V.append((x * sc, y * sc, z * sc))
        elif ln.startswith('f '):
            idx = [int(t.split('/')[0]) - 1 for t in ln.split()[1:]]
            for k in range(1, len(idx) - 1): F.append((idx[0], idx[k], idx[k + 1]))
    return V, F
def slice_(V, F, y):
    segs = []
    for f in F:
        pts = []
        for i in range(3):
            a, b = V[f[i]], V[f[(i + 1) % 3]]
            if (a[1] - y) * (b[1] - y) < 0:
                t = (y - a[1]) / (b[1] - a[1]); pts.append((a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])))
        if len(pts) == 2: segs.append(pts)
    return segs
B = load(body, 1.0) if body else None
G = [(lab, load(p, sc)) for lab, p, sc in items]
cell = 230; pad = 26
W = pad + len(levels) * cell; H = pad + len(G) * cell
im = Image.new('RGB', (W, H), (240, 236, 229)); d = ImageDraw.Draw(im)
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 12)
except Exception: font = ImageFont.load_default()
for c, y in enumerate(levels):
    d.text((pad + c * cell + 6, 6), f'y = {y:.0f} cm', fill=(30, 30, 30), font=font)
for r, (lab, (V, F)) in enumerate(G):
    d.text((4, pad + r * cell + cell // 2), lab[:3], fill=(30, 30, 30), font=font)
    for c, y in enumerate(levels):
        ox = pad + c * cell + cell / 2; oy = pad + r * cell + cell / 2; s = cell / 70.0
        d.rectangle([pad + c * cell + 2, pad + r * cell + 2, pad + (c + 1) * cell - 2, pad + (r + 1) * cell - 2], outline=(205, 199, 190))
        if B:
            for (p, q) in slice_(B[0], B[1], y):
                d.line([(ox + p[0] * s, oy + p[1] * s), (ox + q[0] * s, oy + q[1] * s)], fill=(170, 160, 148), width=2)
        for (p, q) in slice_(V, F, y):
            d.line([(ox + p[0] * s, oy + p[1] * s), (ox + q[0] * s, oy + q[1] * s)], fill=(25, 25, 25), width=2)
        if r == 0 and c == 0:
            d.text((pad + 6, pad + cell - 34), 'front at bottom\nx>0 (wearer L) right', fill=(90, 90, 90), font=font)
    d.text((pad + 6, pad + r * cell + 18), lab, fill=(30, 30, 30), font=font)
im.save(out); print(out, im.size)
