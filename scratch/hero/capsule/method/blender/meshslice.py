import numpy as np
def slice_pts(P, T, h):
    """Points where the triangle edges of mesh (P,T) cross the plane y=h."""
    y = P[:, 1] - h
    out = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        ia, ib = T[:, a], T[:, b]
        ya, yb = y[ia], y[ib]
        m = (ya * yb) < 0
        t = ya[m] / (ya[m] - yb[m])
        out.append(P[ia[m]] + (P[ib[m]] - P[ia[m]]) * t[:, None])
    return np.concatenate(out) if out else np.zeros((0, 3))

def clusters(pts, eps=1.2):
    """Connected components of 2D points (x,z) with link distance eps (simple union-find on a grid)."""
    n = len(pts)
    if n == 0: return []
    par = list(range(n))
    def f(i):
        while par[i] != i:
            par[i] = par[par[i]]; i = par[i]
        return i
    xz = pts[:, [0, 2]]
    cell = {}
    for i, (x, z) in enumerate(xz):
        cell.setdefault((int(np.floor(x / eps)), int(np.floor(z / eps))), []).append(i)
    for (cx, cz), ids in cell.items():
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in cell.get((cx + dx, cz + dz), []):
                    for i in ids:
                        if i < j and np.hypot(*(xz[i] - xz[j])) <= eps:
                            a, b = f(i), f(j)
                            if a != b: par[a] = b
    groups = {}
    for i in range(n): groups.setdefault(f(i), []).append(i)
    return [pts[g] for g in sorted(groups.values(), key=len, reverse=True)]

def hull2d(xy):
    """Convex hull (monotone chain) of 2D points, CCW."""
    pts = sorted(set(map(tuple, np.round(xy, 4))))
    if len(pts) < 3: return np.array(pts)
    def cross(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cross(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cross(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return np.array(lo[:-1] + up[:-1])

def perim(poly):
    return float(np.sum(np.linalg.norm(poly - np.roll(poly, -1, 0), axis=1)))

def boundary_loops(T):
    """Boundary edge loops (vertex index lists) of a triangle mesh."""
    from collections import defaultdict
    cnt = defaultdict(int)
    for t in T:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
            cnt[(min(a, b), max(a, b))] += 1
    adj = defaultdict(list)
    for (a, b), c in cnt.items():
        if c == 1: adj[a].append(b); adj[b].append(a)
    seen = set(); loops = []
    for s in list(adj):
        if s in seen: continue
        loop = [s]; seen.add(s); prev = None; cur = s
        while True:
            nx = [v for v in adj[cur] if v != prev and v not in seen]
            if not nx: break
            prev, cur = cur, nx[0]; loop.append(cur); seen.add(cur)
        loops.append(loop)
    return loops
