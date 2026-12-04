# garment.py: 2D pattern panels -> sewn, pre-wrapped cloth mesh (pure numpy; used inside bpy).
#
# A panel is a drafted piece (studio/js/garments/*.js, exported by export-scene.cjs) as an ordered
# list of segments [name, pts]: each segment runs from its first point to the next segment's first
# point (outline order, pattern cm, x right, y down). Darts are cut out as notches (legA, apex, legB)
# and sewn shut. Seams pair two composite edges point for point at equal arc-length fractions.
# The flat pattern is the cloth's rest shape; the 3D start shape wraps each panel round the body
# (an offset convex hull of the body's cross-section per height: never inside the figure, never
# bridging between the legs except where the crotch seam really runs).
import numpy as np

# ---------------------------------------------------------------- panels ----------------------
def piece_segments(piece):
    o = np.array(piece['outline'], float); n = len(o)
    items = sorted(piece['edges'].items(), key=lambda kv: kv[1][0])
    segs = []
    for i, (nm, (a, b)) in enumerate(items):
        nb = items[i + 1][1][0] if i + 1 < len(items) else n
        segs.append([nm, o[a:nb].copy()])
    return segs

def seg_index(segs, name):
    for i, s in enumerate(segs):
        if s[0] == name: return i
    raise KeyError(name)

def cut_darts(segs, darts):
    """Replace each dart's span of its edge by legA, apex, legB (a notch) -> segments 'dartA{k}', 'dartB{k}'."""
    for k, d in enumerate(darts):
        L0, L1, ap = np.array(d['legs'][0]), np.array(d['legs'][1]), np.array(d['apex'])
        cand = [i for i, s in enumerate(segs) if s[0] == d['edge'] and len(s[1]) > 2]
        ei = min(cand, key=lambda i: np.min(np.linalg.norm(segs[i][1] - L0, axis=1)) + np.min(np.linalg.norm(segs[i][1] - L1, axis=1)))
        nm, pts = segs[ei]
        j0 = int(np.argmin(np.linalg.norm(pts - L0, axis=1))); j1 = int(np.argmin(np.linalg.norm(pts - L1, axis=1)))
        if j0 > j1: j0, j1 = j1, j0; L0, L1 = L1, L0
        before = pts[:j0]; after = pts[j1 + 1:]
        new = []
        if len(before): new.append([nm, before])
        new.append([f'dartA{k}', np.array([L0])])
        new.append([f'dartB{k}', np.array([ap])])
        new.append([nm, np.vstack([L1[None], after]) if len(after) else np.array([L1])])
        segs[ei:ei + 1] = new
    return segs

def seg_poly(segs, i):
    """Polyline of segment i including the next segment's first point."""
    nxt = segs[(i + 1) % len(segs)][1][0]
    return np.vstack([segs[i][1], nxt[None]])

def composite(segs, names):
    """Contiguous segments (outline order) -> (polyline, [(seg_index, s0, s1)] in composite arc length)."""
    idx = [seg_index(segs, n) if isinstance(n, str) else n for n in names]
    # order idx by outline order allowing wrap
    idx_sorted = sorted(idx)
    # handle wrap-around: find a start such that the run is contiguous
    n = len(segs)
    for st in idx_sorted:
        run = [(st + k) % n for k in range(len(idx))]
        if sorted(run) == idx_sorted: idx = run; break
    pts = []; parts = []; s = 0.0
    for k, i in enumerate(idx):
        p = seg_poly(segs, i)
        L = float(np.sum(np.linalg.norm(np.diff(p, axis=0), axis=1)))
        parts.append((i, s, s + L)); s += L
        pts.append(p if k == 0 else p[1:])
    return np.vstack(pts), parts

def point_at(poly, s):
    d = np.linalg.norm(np.diff(poly, axis=0), axis=1); c = np.concatenate([[0], np.cumsum(d)])
    s = min(max(s, 0.0), c[-1])
    j = min(int(np.searchsorted(c, s, side='right')) - 1, len(d) - 1)
    t = 0.0 if d[j] == 0 else (s - c[j]) / d[j]
    return poly[j] + (poly[j + 1] - poly[j]) * t

def poly_len(poly):
    return float(np.sum(np.linalg.norm(np.diff(poly, axis=0), axis=1)))

def row_extent(segs, names, y):
    """x where the horizontal line at y crosses the composite edge (nearest crossing to its mean x); clamps y."""
    poly, _ = composite(segs, names)
    ys = poly[:, 1]; y = min(max(y, ys.min()), ys.max())
    xs = []
    for a, b in zip(poly[:-1], poly[1:]):
        if (a[1] - y) * (b[1] - y) <= 0 and a[1] != b[1]:
            t = (y - a[1]) / (b[1] - a[1]); xs.append(a[0] + (b[0] - a[0]) * t)
        elif a[1] == b[1] == y: xs += [a[0], b[0]]
    if not xs:
        j = int(np.argmin(np.abs(ys - y))); return float(poly[j, 0])
    return float(np.mean(xs))

def outline_of(segs):
    return np.vstack([s[1] for s in segs])

def inside_widths(poly, y):
    """Total length of the horizontal line y inside polygon poly."""
    y = y + 1.37e-5
    xs = []
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a[1] - y) * (b[1] - y) < 0:
            t = (y - a[1]) / (b[1] - a[1]); xs.append(a[0] + (b[0] - a[0]) * t)
    xs.sort()
    return float(sum(xs[i + 1] - xs[i] for i in range(0, len(xs) - 1, 2)))

def point_in_poly(poly, p):
    x, y = p; inside = False; n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        if (a[1] > y) != (b[1] > y):
            xi = a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])
            if x < xi: inside = not inside
    return inside

def dist_to_poly(poly, p):
    a = poly; b = np.roll(poly, -1, 0); ab = b - a
    t = np.clip(np.einsum('ij,ij->i', p - a, ab) / np.maximum(np.einsum('ij,ij->i', ab, ab), 1e-12), 0, 1)
    q = a + ab * t[:, None]
    return float(np.min(np.linalg.norm(q - p, axis=1)))

# ---------------------------------------------------------------- body ------------------------
def slice_pts(P, T, h):
    y = P[:, 1] - h; out = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        ia, ib = T[:, a], T[:, b]; ya, yb = y[ia], y[ib]; m = (ya * yb) < 0
        t = ya[m] / (ya[m] - yb[m]); out.append(P[ia[m]] + (P[ib[m]] - P[ia[m]]) * t[:, None])
    return np.concatenate(out)

def clusters(pts, eps=1.5):
    n = len(pts)
    if n == 0: return []
    par = list(range(n))
    def f(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    xz = pts[:, [0, 2]]; cell = {}
    for i, (x, z) in enumerate(xz): cell.setdefault((int(np.floor(x / eps)), int(np.floor(z / eps))), []).append(i)
    for (cx, cz), ids in cell.items():
        for dx in (-1, 0, 1):
            for dz in (-1, 0, 1):
                for j in cell.get((cx + dx, cz + dz), []):
                    for i in ids:
                        if i < j and np.hypot(*(xz[i] - xz[j])) <= eps:
                            a, b = f(i), f(j)
                            if a != b: par[a] = b
    g = {}
    for i in range(n): g.setdefault(f(i), []).append(i)
    return [pts[v] for v in sorted(g.values(), key=len, reverse=True)]

def hull2d(xy):
    pts = sorted(set(map(tuple, np.round(xy, 4))))
    if len(pts) < 3: return np.array(pts)
    def cr(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    lo, up = [], []
    for p in pts:
        while len(lo) >= 2 and cr(lo[-2], lo[-1], p) <= 0: lo.pop()
        lo.append(p)
    for p in reversed(pts):
        while len(up) >= 2 and cr(up[-2], up[-1], p) <= 0: up.pop()
        up.append(p)
    return np.array(lo[:-1] + up[:-1])

def perim2(poly):
    return float(np.sum(np.linalg.norm(poly - np.roll(poly, -1, 0), axis=1)))

def resample_closed(poly, step=0.4):
    q = np.vstack([poly, poly[:1]]); L = poly_len(q); n = max(16, int(L / step))
    return np.array([point_at(q, L * k / n) for k in range(n)])

def offset_convex(poly, d):
    """poly: CCW convex polygon (x,z); offset outward by d (dense resample, vertex normals)."""
    p = resample_closed(poly, 0.4)
    t = np.roll(p, -1, 0) - np.roll(p, 1, 0); t /= np.linalg.norm(t, axis=1)[:, None] + 1e-12
    nrm = np.stack([t[:, 1], -t[:, 0]], 1)  # right of the tangent: outward for CCW
    c = p.mean(0)
    if np.mean(np.einsum('ij,ij->i', nrm, p - c)) < 0: nrm = -nrm
    return p + nrm * d

def ray_hit(poly, c, dirv):
    """First intersection index/point of ray c+t*dir with closed polygon poly (largest t)."""
    best = None
    n = len(poly)
    for i in range(n):
        a, b = poly[i], poly[(i + 1) % n]
        M = np.array([[dirv[0], a[0] - b[0]], [dirv[1], a[1] - b[1]]])
        if abs(np.linalg.det(M)) < 1e-12: continue
        t, u = np.linalg.solve(M, a - c)
        if t > 0 and 0 <= u <= 1 and (best is None or t > best[0]): best = (t, i, a + (b - a) * u)
    return best

class Body:
    """Horizontal cross-sections of the figure: torso, left/right leg, arms (cm, y up, +z front, x>0 wearer-left)."""
    def __init__(self, P, T, h0=8, h1=126, step=1.0):
        self.P, self.T = P, T; self.hs = np.arange(h0, h1 + 1e-6, step); self.sec = {}
        for h in self.hs:
            cs = clusters(slice_pts(P, T, h + 0.0137), 1.5)
            core = [c for c in cs if abs(c[:, 0].mean()) < 18.0]
            pts = np.vstack(core) if core else np.zeros((0, 3))
            legs_apart = len(pts) and not np.any(np.abs(pts[:, 0]) < 0.3) and h < 95
            self.sec[round(float(h), 3)] = {'torso': None if legs_apart or not len(pts) else pts,
                                             'L': pts[pts[:, 0] > 0] if legs_apart else None,
                                             'R': pts[pts[:, 0] < 0] if legs_apart else None}
        self.cache = {}
        # the hip: the widest pelvis section between 85 and 110
        per = {h: perim2(hull2d(self.pelvis_pts(h))) for h in np.arange(86, 110, 1.0)}
        self.hip_h = float(max(per, key=per.get))
    def _near(self, h):
        h = float(np.clip(h, self.hs[0], self.hs[-1])); return round(float(self.hs[int(np.argmin(np.abs(self.hs - h)))]), 3)
    def pelvis_pts(self, h):
        h0 = self._near(h)
        for dh in sorted(np.arange(-6, 6.01, 1.0), key=abs):
            s = self.sec.get(self._near(h0 + dh))
            if s is None: continue
            if s['torso'] is not None: return s['torso'][:, [0, 2]]
            pts = [s[k][:, [0, 2]] for k in ('L', 'R') if s[k] is not None]
            if pts: return np.vstack(pts)
        raise RuntimeError(f'no body section near {h}')
    def leg_pts(self, h, side):
        s = self.sec[self._near(h)]
        if s['L' if side > 0 else 'R'] is not None: return s['L' if side > 0 else 'R'][:, [0, 2]]
        q = self.pelvis_pts(h); q = q[q[:, 0] * side > 0]
        return q
    def hull(self, kind, h, side=1):
        key = (kind, self._near(h), side)
        if key not in self.cache:
            if kind == 'drop':
                # cloth hangs from the fullest point above: the shadow of every section from h up to the hip
                top = max(self._near(h), self.hip_h)
                pts = np.vstack([self.pelvis_pts(hh) for hh in np.arange(self._near(h), top + 0.5, 1.0)])
            else:
                pts = self.pelvis_pts(h) if kind == 'pelvis' else self.leg_pts(h, side)
            self.cache[key] = hull2d(pts)
        return self.cache[key]

def ring_arc(off, start_pt_dir, c, toward=None):
    """The closed offset ring, starting where the ray from c along start_pt_dir hits it, traversed
    clockwise in the (x, z) plane (front -> wearer-left -> back for the pelvis; medial -> front ->
    lateral for the left leg). Returns (polyline closed back to start, cumulative arc)."""
    a2 = 0.5 * np.sum(off[:, 0] * np.roll(off[:, 1], -1) - np.roll(off[:, 0], -1) * off[:, 1])
    ring = off if a2 < 0 else off[::-1].copy()   # clockwise
    hit = ray_hit(ring, c, start_pt_dir)
    i = hit[1]; p0 = hit[2]
    fwd = np.vstack([p0[None], np.roll(ring, -(i + 1), 0), p0[None]])
    d = np.linalg.norm(np.diff(fwd, axis=0), axis=1)
    return fwd, np.concatenate([[0], np.cumsum(d)])

def arc_point(poly, cum, s):
    s = float(np.clip(s, 0, cum[-1])); j = min(int(np.searchsorted(cum, s, side='right')) - 1, len(poly) - 2)
    t = 0 if cum[j + 1] == cum[j] else (s - cum[j]) / (cum[j + 1] - cum[j])
    return poly[j] + (poly[j + 1] - poly[j]) * t

# ---------------------------------------------------------------- garment builder --------------
class Panel:
    """One drafted panel (wearer-left copy). map3d(x, y) -> 3D start position (wearer-left); the
    wearer-right copy is the mirror image (x -> -x) in both the flat rest layout and in 3D."""
    def __init__(self, name, segs, map3d, extra_lines=(), fold_rest=None, mirror=True):
        self.name, self.segs, self.map3d = name, segs, map3d
        self.extra_lines = extra_lines      # interior constraint polylines (e.g. the crease line)
        self.fold_rest = fold_rest          # optional f(x, y) -> 3D rest position (pressed crease)
        self.mirror = mirror
        self.slists = {}                    # seg index -> sorted local arc positions (cm)

def seg_len(p, i): return poly_len(seg_poly(p.segs, i))

def assign_seam(pa, na, pb, nb, spacing, reverse=None):
    """Pair composite edges (pa,na) and (pb,nb): fills both panels' s-lists, returns [(keyA, keyB)] with
    key = (seg_index, s_local). reverse=None: decided from the 3D start positions of the end points."""
    A, partsA = composite(pa.segs, na); B, partsB = composite(pb.segs, nb)
    LA, LB = poly_len(A), poly_len(B)
    if reverse is None:
        a0, a1 = pa.map3d(*A[0]), pa.map3d(*A[-1]); b0, b1 = pb.map3d(*B[0]), pb.map3d(*B[-1])
        reverse = np.linalg.norm(a0 - b1) + np.linalg.norm(a1 - b0) < np.linalg.norm(a0 - b0) + np.linalg.norm(a1 - b1)
    brk = {0.0, 1.0}
    for (_, s0, s1) in partsA: brk |= {s0 / LA, s1 / LA}
    for (_, s0, s1) in partsB: brk |= {(1 - s1 / LB) if reverse else s0 / LB, (1 - s0 / LB) if reverse else s1 / LB}
    brk = sorted(brk); F = []
    for u0, u1 in zip(brk[:-1], brk[1:]):
        if u1 - u0 < 1e-6: continue
        n = max(1, int(round((u1 - u0) * max(LA, LB) / spacing)))
        F += [u0 + (u1 - u0) * k / n for k in range(n)]
    F.append(1.0)
    def key(parts, L, u):
        s = u * L
        for (i, s0, s1) in parts:
            if s0 - 1e-6 <= s <= s1 + 1e-6: return (i, min(max(s - s0, 0.0), s1 - s0), s1 - s0)
        i, s0, s1 = parts[-1]; return (i, s1 - s0, s1 - s0)
    pairs = []
    for u in F:
        ka = key(partsA, LA, u); kb = key(partsB, LB, (1 - u) if reverse else u)
        for p, k in ((pa, ka), (pb, kb)): p.slists.setdefault(k[0], set()).add(round(k[1], 5))
        pairs.append(((pa, ka), (pb, kb)))
    return pairs

def build_panel_mesh(p, spacing, cdt):
    """Boundary points from the s-lists (uniform where unassigned), interior hex grid, CDT."""
    n = len(p.segs); bpts = []; bkey = {}
    for i in range(n):
        poly = seg_poly(p.segs, i); L = poly_len(poly)
        if i in p.slists: S = sorted(p.slists[i])
        else:
            m = max(1, int(round(L / spacing))); S = [L * k / m for k in range(m + 1)]
        S = [s for s in S if s < L - 1e-4]
        if not S or S[0] > 1e-4: S = [0.0] + S
        for s in S:
            bkey[(i, round(s, 5))] = len(bpts); bpts.append(point_at(poly, s))
    nb = len(bpts); bpts = np.array(bpts)
    # end-of-segment keys resolve to the next segment's start
    def vid(i, s, L):
        if s >= L - 1e-4: return bkey[((i + 1) % n, 0.0)]
        k = (i, round(s, 5))
        if k in bkey: return bkey[k]
        # nearest boundary point on that segment
        cand = [(abs(ss - s), v) for (ii, ss), v in bkey.items() if ii == i]
        return min(cand)[1]
    pts = list(bpts); cons_edges = []
    for line in p.extra_lines:
        L = poly_len(line); m = max(1, int(round(L / spacing)))
        ids = []
        for k in range(m + 1):
            q = point_at(line, L * k / m)
            dmin = np.min(np.linalg.norm(bpts - q, axis=1))
            if dmin < 0.3 * spacing: ids.append(int(np.argmin(np.linalg.norm(bpts - q, axis=1))))
            else: ids.append(len(pts)); pts.append(q)
        cons_edges += list(zip(ids[:-1], ids[1:]))
    # interior hex grid
    lo, hi = bpts.min(0), bpts.max(0); dy = spacing * np.sqrt(3) / 2
    extra = np.array(pts[nb:]) if len(pts) > nb else np.zeros((0, 2))
    y = lo[1] + dy / 2; row = 0
    while y < hi[1]:
        x = lo[0] + (spacing / 2 if row % 2 else 0) + spacing / 4
        while x < hi[0]:
            q = np.array([x, y])
            if point_in_poly(bpts, q) and dist_to_poly(bpts, q[None]) > 0.6 * spacing and (len(extra) == 0 or np.min(np.linalg.norm(extra - q, axis=1)) > 0.6 * spacing):
                pts.append(q)
            x += spacing
        y += dy; row += 1
    pts = np.array(pts)
    # CDT wants CCW faces in its own frame; our pattern frame is y-down, so try both orders
    face = list(range(nb))
    area = 0.5 * np.sum(bpts[:, 0] * np.roll(bpts[:, 1], -1) - np.roll(bpts[:, 0], -1) * bpts[:, 1])
    if area < 0: face = face[::-1]
    V, E, Fc, ov, oe, of = cdt([tuple(q) for q in pts], cons_edges, [face], 1, 1e-6)
    remap = {}
    for k, orig in enumerate(ov):
        if orig: remap[k] = orig[0]
    if len(V) != len(pts) or len(remap) != len(V):
        raise RuntimeError(f'{p.name}: CDT changed the vertices ({len(pts)} -> {len(V)})')
    tris = []
    for f in Fc:
        ids = [remap[k] for k in f]
        for j in range(1, len(ids) - 1): tris.append([ids[0], ids[j], ids[j + 1]])
    p.pts, p.tris, p.vid = pts, np.array(tris), vid
    return p

class Garment:
    def __init__(self, panels, spacing=1.4):
        self.panels = panels; self.spacing = spacing
        self.seams = []      # [(pa, na, pb, nb, opts)] wearer-left within-side seams (mirrored to the right)
        self.cross = []      # [(p, names, kind, opts)] seams that join a left panel edge to its right mirror
    def sew(self, pa, na, pb, nb, **o): self.seams.append((pa, na, pb, nb, o))
    def join_mirror(self, p, names, kind='sew', **o): self.cross.append((p, names, kind, o))
    def build(self, cdt):
        pairs = []
        for pa, na, pb, nb, o in self.seams:
            pairs.append((assign_seam(pa, na, pb, nb, self.spacing, o.get('reverse')), o))
        crossk = []
        for p, names, kind, o in self.cross:
            A, parts = composite(p.segs, names); LA = poly_len(A)
            n = max(1, int(round(LA / self.spacing))); keys = []
            for k in range(n + 1):
                s = LA * k / n
                for (i, s0, s1) in parts:
                    if s0 - 1e-6 <= s <= s1 + 1e-6:
                        kk = (i, min(max(s - s0, 0), s1 - s0), s1 - s0); break
                p.slists.setdefault(kk[0], set()).add(round(kk[1], 5)); keys.append((kk, point_at(A, s)))
            crossk.append((p, keys, kind, o))
        for p in self.panels: build_panel_mesh(p, self.spacing, cdt)
        # global vertex arrays: for each panel, left copy then right copy
        X3, R3, tris, owner = [], [], [], []
        self.base = {}
        for p in self.panels:
            for side in ((1, -1) if p.mirror else (1,)):
                b = len(X3); self.base[(p.name, side)] = b
                for q in p.pts:
                    x3 = p.map3d(q[0], q[1]); x3 = np.array([x3[0] * side, x3[1], x3[2]])
                    rr = p.fold_rest(q[0], q[1]) if p.fold_rest else np.array([q[0], -q[1], 0.0])
                    rr = np.array([rr[0] * side, rr[1], rr[2]])
                    X3.append(x3); R3.append(rr); owner.append((p.name, side))
                T = p.tris + b
                tris += (T if side == 1 else T[:, ::-1]).tolist()
        self.X3, self.R3, self.tris, self.owner = np.array(X3), np.array(R3), np.array(tris), owner
        def gv(p, side, k):
            i, s, L = k; return self.base[(p.name, side)] + p.vid(i, s, L)
        sew, merge = [], []
        for plist, o in pairs:
            trim = o.get('skip')
            for (pa, ka), (pb, kb) in plist:
                for side in (1, -1):
                    a, b = gv(pa, side, ka), gv(pb, side, kb)
                    if a == b: continue
                    if trim and trim(self, a, b): continue
                    (merge if o.get('merge') else sew).append((a, b))
        for p, keys, kind, o in crossk:
            trim = o.get('skip')
            for k, q in keys:
                a, b = gv(p, 1, k), gv(p, -1, k)
                if a == b: continue
                if trim and trim(q): continue
                (merge if kind == 'merge' else sew).append((a, b))
        self.sew_pairs = sorted(set(tuple(sorted(x)) for x in sew))
        self.merge_pairs = sorted(set(tuple(sorted(x)) for x in merge))
        return self
    def seg_vertices(self, pname, segname, side=None):
        """Global vertex ids on a named segment (all segments with that name)."""
        out = []
        for p in self.panels:
            if p.name != pname: continue
            for i, (nm, _) in enumerate(p.segs):
                if nm != segname and not (segname.endswith('*') and nm.startswith(segname[:-1])): continue
                poly = seg_poly(p.segs, i)
                for sd in ((1, -1) if side is None else (side,)):
                    if sd == -1 and not p.mirror: continue
                    b = self.base[(p.name, sd)]
                    for v, q in enumerate(p.pts):
                        if dist_to_poly_open(poly, q) < 1e-3: out.append(b + v)
        return sorted(set(out))

def dist_to_poly_open(poly, q):
    a = poly[:-1]; b = poly[1:]; ab = b - a
    t = np.clip(np.einsum('ij,ij->i', q - a, ab) / np.maximum(np.einsum('ij,ij->i', ab, ab), 1e-12), 0, 1)
    return float(np.min(np.linalg.norm(a + ab * t[:, None] - q, axis=1)))

def near_seg_vertices(G, pname, segname, dist):
    """Global vertex ids (both sides) whose flat position lies within dist cm of a named segment."""
    out = []
    for p in G.panels:
        if p.name != pname: continue
        for i, (nm, _) in enumerate(p.segs):
            if nm != segname: continue
            sp = seg_poly(p.segs, i)
            for v, q in enumerate(p.pts):
                if dist_to_poly_open(sp, q) <= dist:
                    for sd in ((1, -1) if p.mirror else (1,)): out.append(G.base[(p.name, sd)] + v)
    return out

def edges_of(tris):
    E = np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]])
    E = np.sort(E, axis=1)
    return np.unique(E, axis=0)

def relax(X, R, tris, sew, pins, push_out, iters=400, collide_every=5, omega=1.6, log=print, extra_edges=None):
    """Position-based pre-relaxation (Jacobi): pull the start shape onto the flat pattern's edge lengths
    (incl. the triangle's third-edge 'shear' lengths), close the seams, keep pins, stay out of the figure.
    Blender's cloth in this build ignores rest_shape_key, so the cloth's rest lengths are this shape's."""
    X = X.copy(); n = len(X)
    E = edges_of(tris)
    L = np.linalg.norm(R[E[:, 0]] - R[E[:, 1]], axis=1)
    pinm = np.zeros(n, bool); pinm[list(pins)] = True
    S = np.array(sew, dtype=np.int64).reshape(-1, 2)
    P0 = X.copy()
    def stats():
        l = np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1) / np.maximum(L, 1e-9)
        g = np.linalg.norm(X[S[:, 0]] - X[S[:, 1]], axis=1) if len(S) else np.zeros(1)
        return np.percentile(l, [5, 50, 95]).round(3).tolist(), round(float(g.max()), 2)
    log(f'relax start: stretch p05/p50/p95 {stats()[0]}, widest seam gap {stats()[1]} cm')
    for it in range(iters):
        acc = np.zeros_like(X); cnt = np.zeros(n)
        d = X[E[:, 0]] - X[E[:, 1]]; l = np.linalg.norm(d, axis=1) + 1e-12
        corr = ((l - L) / l)[:, None] * d * 0.5
        np.add.at(acc, E[:, 0], -corr); np.add.at(acc, E[:, 1], corr)
        np.add.at(cnt, E[:, 0], 1); np.add.at(cnt, E[:, 1], 1)
        if len(S):
            ss = min(1.0, 0.05 + it / (0.4 * iters))      # close the seams progressively
            ds = (X[S[:, 0]] - X[S[:, 1]]) * 0.5 * ss
            np.add.at(acc, S[:, 0], -ds * 3); np.add.at(acc, S[:, 1], ds * 3)
            np.add.at(cnt, S[:, 0], 3); np.add.at(cnt, S[:, 1], 3)
        X += omega * acc / np.maximum(cnt, 1)[:, None]
        X[pinm] = P0[pinm]
        if it % collide_every == 0 or it == iters - 1:
            X = push_out(X)
    st = stats()
    log(f'relax end: stretch p05/p50/p95 {st[0]}, widest seam gap {st[1]} cm')
    return X
