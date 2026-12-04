# sleeves.py: the detachable sleeves as sewn tubes from their drafts (studio/js/garments/sleeve.js).
# Start shape: the pattern wrapped round the arm's axis (the crown of the join on top of the arm, the
# underarm seam underneath); the join edge is held where it zips onto the crew top's cap.
#   variants: long (the capsule's wrist-length straight sleeve), elbow (elbow straight),
#             bell34 (three-quarter bell: the wrist bell draft cut 32 cm below the underarm), bell (wrist bell),
#             elbowbell (elbow bell)
import numpy as np
from garment import piece_segments, seg_index, Panel, Garment, inside_widths, outline_of

def find_sleeve(ex, variant):
    if variant == 'long':
        for d in ex['drafts']:
            if d['kind'] == 'sleeve': return [p for p in d['pieces'] if p['id'] == 'sleeve'][0]
    key = {'elbow': 'elbowStraight', 'bell34': 'wristBell', 'bell': 'wristBell', 'elbowbell': 'elbowBell', 'wrist': 'wristStraight'}[variant]
    src = ex['extra'] or EXTRA
    return [p for p in src[key]['pieces'] if p['id'] == 'sleeve'][0]

EXTRA = None

def cut_at(segs, ycut):
    """Clip a sleeve outline (join, underarm-front, hem, underarm-back) at the row y = ycut (keep above)."""
    d = {nm: pts for nm, pts in segs}
    nxt = {'underarm-front': d['hem'][0], 'underarm-back': d['join'][0]}
    def clip_down(pts, end):
        poly = np.vstack([pts, end[None]]); out = []
        for a, b in zip(poly[:-1], poly[1:]):
            out.append(a)
            if (a[1] - ycut) * (b[1] - ycut) < 0:
                t = (ycut - a[1]) / (b[1] - a[1]); return np.array(out), a + (b - a) * t
        return np.array(out), poly[-1]
    f_pts, f_end = clip_down(d['underarm-front'], nxt['underarm-front'])
    poly = np.vstack([d['underarm-back'], nxt['underarm-back'][None]])
    b_start = None; keep = []
    for a, b in zip(poly[:-1], poly[1:]):
        if b_start is None and (a[1] - ycut) * (b[1] - ycut) < 0:
            t = (ycut - a[1]) / (b[1] - a[1]); b_start = a + (b - a) * t; continue
        if b_start is not None: keep.append(a)
    back = np.vstack([b_start[None]] + ([np.array(keep)] if keep else []))
    return [['join', d['join']], ['underarm-front', f_pts], ['hem', np.array([f_end])], ['underarm-back', back]]

def arm_axis(body, ex):
    """Left arm centre line from horizontal slices (arm clusters), and the studio sleeve crown."""
    from garment import clusters, slice_pts
    cs = []
    for h in np.arange(76, 121, 2.0):
        for c in clusters(slice_pts(body.P, body.T, h + 0.0137), 1.5):
            if len(c) > 30 and c[:, 0].mean() > 17.5: cs.append(np.r_[c[:, 0].mean(), h, c[:, 2].mean()])
    cs = np.array(cs); m = cs.mean(0)
    u, s, vt = np.linalg.svd(cs - m); a = vt[0]
    if a[1] > 0: a = -a                     # pointing down the arm
    return m, a / np.linalg.norm(a)

def studio_ring(ex):
    """The cap hem ring of the crew top (wearer-left), where the sleeve zips on: ordered loop."""
    from collections import Counter, defaultdict
    import json, os
    src = [q for q in ex['meshes'] if q['name'] == 'bodice:cloth'][0]
    P = np.array(src['pos']).reshape(-1, 3); T = np.array(src['idx']).reshape(-1, 3)
    key = np.round(P / 0.01).astype(int); u, inv = np.unique(key, axis=0, return_inverse=True); inv = inv.ravel()
    T2 = inv[T]; Pu = np.zeros((len(u), 3)); np.add.at(Pu, inv, P); Pu /= np.bincount(inv)[:, None]
    E = Counter()
    for t in T2:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E[(min(a, b), max(a, b))] += 1
    adj = defaultdict(list)
    for (a, b), c in E.items():
        if c == 1: adj[a].append(b); adj[b].append(a)
    seen = set(); best = None
    for s0 in adj:
        if s0 in seen: continue
        loop = [s0]; seen.add(s0); prev = None; cur = s0
        while True:
            nx = [w for w in adj[cur] if w != prev and w not in seen]
            if not nx: break
            prev, cur = cur, nx[0]; seen.add(cur); loop.append(cur)
        Q = Pu[loop]
        if Q[:, 0].mean() > 15 and Q[:, 0].mean() < 25 and Q[:, 1].max() - Q[:, 1].min() > 8:
            if best is None or Q[:, 0].mean() > best[:, 0].mean(): best = Q
    return best

def sleeve(ex, body, variant, spacing, BVH, B, U, crown=None):
    piece = find_sleeve(ex, variant)
    segs = piece_segments(piece)
    jp = np.array(segs[seg_index(segs, 'join')][1])
    y_base = max(jp[0, 1], jp[-1, 1])                  # the underarm line (pattern y grows down the arm)
    if variant == 'bell34': segs = cut_at(segs, y_base + 32.0)
    outl = outline_of(segs)
    ring = studio_ring(ex)
    # order the ring: start at its lowest point (the underarm), run toward the back first (pattern join runs back -> crown -> front)
    i0 = int(np.argmin(ring[:, 1])); ring = np.roll(ring, -i0, axis=0)
    if ring[len(ring) // 4, 2] > ring[3 * len(ring) // 4, 2]: ring = np.vstack([ring[:1], ring[1:][::-1]])
    rc = np.vstack([ring, ring[:1]]); cum = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rc, axis=0), axis=1))]
    jl = np.r_[0, np.cumsum(np.linalg.norm(np.diff(jp, axis=0), axis=1))]
    def ring_at(f):
        s = f * cum[-1]; k = min(np.searchsorted(cum, s) - 1, len(rc) - 2); k = max(k, 0)
        t = (s - cum[k]) / max(cum[k + 1] - cum[k], 1e-9); return rc[k] + (rc[k + 1] - rc[k]) * t
    def join_y(x):                                      # the join edge height above column x, and its arc fraction
        k = int(np.argmin(np.abs(jp[:, 0] - x))); return jp[k, 1], jl[k] / jl[-1]
    m, a = arm_axis(body, ex)
    ctr = ring.mean(0)
    t_c = float(np.dot(ctr - m, a)); t_u = float(np.dot(ring[0] - m, a))      # axis params of the ring centre / underarm
    e1 = np.array([1.0, 0, 0]) - a * a[0]; e1 /= np.linalg.norm(e1)
    e2 = np.cross(a, e1)
    if e2[2] < 0: e2 = -e2
    def axis_pt(t):                                     # the axis bends from the ring centre into the fitted arm line
        if t >= t_u + 6: return m + a * t
        w = min(max((t - t_c) / (t_u + 6 - t_c), 0), 1)
        return (ctr + a * (t - t_c)) * (1 - w) + (m + a * t) * w
    rcache = {}
    def radius_arm(t):
        tk = int(round(t))
        if tk in rcache: return rcache[tk]
        c = axis_pt(tk); best = 0.0
        for k in range(16):
            ps = 2 * np.pi * k / 16; d = np.cos(ps) * e1 + np.sin(ps) * e2
            if d[0] < -0.5: continue                     # not toward the torso
            hit = BVH.ray_cast(B(c), B(d) - B(np.zeros(3)), 0.15)
            if hit[0] is not None: best = max(best, (hit[0] - B(c)).length / 0.01)
        rcache[tk] = best; return best
    Wb = inside_widths(outl, y_base + 0.3); xl_b = None
    ymin, ymax = outl[:, 1].min(), outl[:, 1].max()
    def row(y):
        yy = min(max(y, y_base + 0.05), ymax - 0.05)
        xs = outl[:, 0]; W = inside_widths(outl, yy)
        # row extents (left/right of the panel at this row)
        pts = []
        for p0, p1 in zip(outl, np.roll(outl, -1, axis=0)):
            if (p0[1] - yy) * (p1[1] - yy) <= 0 and p0[1] != p1[1]:
                pts.append(p0[0] + (p1[0] - p0[0]) * (yy - p0[1]) / (p1[1] - p0[1]))
        return min(pts), max(pts), W
    def mp(x, y):
        if y >= y_base:
            xl, xr, W = row(y)
            ps = 2 * np.pi * ((x - xl) / max(xr - xl, 1e-6) - 0.5)
            t = t_u + (y - y_base)
            r = max(W / (2 * np.pi), radius_arm(t) + 0.8)
            return axis_pt(t) + r * (np.cos(ps) * e1 + np.sin(ps) * e2)
        # the cap: between the zip ring (join edge, pinned) and the underarm row
        xl, xr, W = row(y_base + 0.05)
        ps = 2 * np.pi * ((x - xl) / max(xr - xl, 1e-6) - 0.5)
        r = max(W / (2 * np.pi), radius_arm(t_u) + 0.8)
        Pb = axis_pt(t_u) + r * (np.cos(ps) * e1 + np.sin(ps) * e2)
        yj, fj = join_y(x); Pj = ring_at(fj)
        w = (y - yj) / max(y_base - yj, 1e-6); w = min(max(w, 0), 1)
        return Pj * (1 - w) + Pb * w
    p = Panel('sleeve', segs, mp)
    G = Garment([p], spacing)
    G.sew(p, ['underarm-front'], p, ['underarm-back'], reverse=True)
    G.meta = {'kind': 'sleeve', 'variant': variant, 'pin': [('sleeve', 'join')], 'waist': False,
              'stiff': [('sleeve', 'hem', 3.0)]}
    return G
