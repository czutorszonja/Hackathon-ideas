# lowers.py: the capsule's lower pieces as sewn garments (trousers = shorts + ankle legs; skirt =
# mini + knee length) built from the exported drafts. Start shape: each panel row wrapped on the
# body's offset convex hull at its height (pelvis zone), or round one leg (leg zone), blended over
# the 5 cm above the crotch point. The waist seam is held (the waistband) at the natural waist.
import numpy as np
from garment import (piece_segments, cut_darts, composite, row_extent, outline_of, inside_widths, offset_convex,
                     ring_arc, arc_point, ray_hit, poly_len, Panel, Garment, seg_index, point_at)

H_WAIST = 117.0   # the display figure's natural waist (narrowest hull, 65 cm) and the bodice's waist (hem 112.7 + 4.5 lap)

def perim(poly):
    return float(np.sum(np.linalg.norm(poly - np.roll(poly, -1, 0), axis=1)))

def ellipse_b(a, C):
    """Semi-axis b of an ellipse with semi-axis a and circumference C (Ramanujan), b >= a*0.5."""
    lo, hi = 0.3 * a, 4 * a + C
    for _ in range(60):
        b = (lo + hi) / 2; h = ((a - b) / (a + b)) ** 2
        P = np.pi * (a + b) * (1 + 3 * h / (10 + np.sqrt(4 - 3 * h)))
        if P < C: lo = b
        else: hi = b
    return b

def find_piece(drafts, pid):
    for d in drafts:
        for p in d['pieces']:
            if p['id'] == pid: return p
    raise KeyError(pid)

class LowerPanel(Panel):
    def __init__(self, name, segs, role, zone, inner, sidee, **kw):
        super().__init__(name, segs, None, **kw)
        self.role, self.zone, self.inner, self.sidee = role, zone, inner, sidee
        self.h_ref = None; self.y_ref = None; self.top = kw.pop('top', None) if False else None; self.h_top = None
        o = outline_of(segs); self.outline = o; self.ymin, self.ymax = o[:, 1].min(), o[:, 1].max()
    def h_of_y(self, y): return self.h_ref - (y - self.y_ref)
    def h_at(self, x, y):
        """Height of pattern point (x, y): measured down each column from the top seam when the panel
        hangs from a curved join (it is sewn level round the body), else from the anchor row."""
        if not self.top: return self.h_of_y(y)
        poly, _ = composite(self.segs, self.top)
        xs = poly[:, 0]; x = min(max(x, xs.min()), xs.max())
        ys = []
        for a, b in zip(poly[:-1], poly[1:]):
            if (a[0] - x) * (b[0] - x) <= 0 and a[0] != b[0]:
                t = (x - a[0]) / (b[0] - a[0]); ys.append(a[1] + (b[1] - a[1]) * t)
        yj = min(ys) if ys else poly[int(np.argmin(np.abs(xs - x))), 1]
        return self.h_top - (y - yj)
    def y_of_h(self, h): return self.y_ref + (self.h_ref - h)
    def covers(self, h): return self.h_of_y(self.ymax) - 0.01 <= h <= self.h_of_y(self.ymin) + 0.01
    def width(self, h):
        y = min(max(self.y_of_h(h), self.ymin + 0.05), self.ymax - 0.05)
        return inside_widths(self.outline, y)
    def anchor(self, segname, which, h):
        segs = self.segs; i = seg_index(segs, segname)
        q = segs[i][1][0] if which == 'start' else segs[(i + 1) % len(segs)][1][0]
        self.y_ref, self.h_ref = float(q[1]), float(h)
    def point_h(self, segname, which):
        i = seg_index(self.segs, segname)
        q = self.segs[i][1][0] if which == 'start' else self.segs[(i + 1) % len(self.segs)][1][0]
        return self.h_of_y(q[1])

class Mapper:
    def __init__(self, body, panels, dmin=0.6, ease_scale=1.0):
        self.body, self.panels, self.dmin, self.ease = body, panels, dmin, ease_scale
        self.cache = {}; self.hc = None; self.blend = 5.0; self.leg_gap = 0.4; self.leg_half_width = 9.0; self.hip_zc = -1.0; self.drop = False
    def widths(self, zone, h):
        Wf = Wb = 0.0
        zs = ('pelvis', 'blend') if zone == 'pelvis' else ('leg', 'blend')
        cand = [p for p in self.panels if p.zone in zs]
        cov = [p for p in cand if p.covers(h)]
        if not cov:  # outside every panel: nearest panel rows
            cov = sorted(cand, key=lambda p: min(abs(p.h_of_y(p.ymin) - h), abs(p.h_of_y(p.ymax) - h)))[:2]
        for p in cov:
            w = p.width(h)
            if p.role == 'front': Wf += w
            else: Wb += w
        return Wf, Wb
    def ring(self, zone, h):
        hk = round(h * 2) / 2
        key = (zone, hk)
        if key in self.cache: return self.cache[key]
        Wf, Wb = self.widths(zone, hk)
        hull = self.body.hull(('drop' if self.drop else 'pelvis') if zone == 'pelvis' else 'leg', hk, 1)
        c = hull.mean(0)
        if zone == 'pelvis':
            C = 2 * (Wf + Wb); d = max(self.dmin, (C - perim(hull)) / (2 * np.pi) * self.ease)
            off = offset_convex(hull, d)
            c = np.array([0.0, c[1]])
            poly, cum = ring_arc(off, np.array([0.0, 1.0]), c, np.array([1.0, 0.0]))
            cb = ray_hit(off, c, np.array([0.0, -1.0]))[2]
            # arc length to the CB point
            dd = np.linalg.norm(poly - cb, axis=1); j = int(np.argmin(dd))
            sCB = cum[j]
            r = (poly, cum, sCB, Wf / max(Wf + Wb, 1e-6), d)
        else:
            # a trouser leg hangs as a pressed tube: an upright oval (deeper than wide, the crotch
            # extension wraps front to back between the legs), its inner side at the centre line
            # near the crotch, centred under the leg lower down; circumference = the pattern's.
            C = Wf + Wb; rm = C / (2 * np.pi)
            a = min(self.leg_half_width, rm)
            b = ellipse_b(a, C)
            lc = hull.mean(0)
            xc = max(lc[0], a + self.leg_gap); zc = lc[1] * 0.6 + self.hip_zc * 0.4
            th = np.linspace(0, 2 * np.pi, 361)[:-1]
            off = np.stack([xc + a * np.cos(th), zc + b * np.sin(th)], 1)
            d = 0.0; c = np.array([xc, zc])
            poly, cum = ring_arc(off, np.array([-1.0, 0.0]), c, np.array([0.0, 1.0]))
            r = (poly, cum, cum[-1], Wf / max(Wf + Wb, 1e-6), d)
        self.cache[key] = r
        return r
    def zone_point(self, p, zone, x, y, f_override=None):
        h = p.h_at(x, y)
        yi = y
        xi = row_extent(p.segs, p.inner, yi); xs = row_extent(p.segs, p.sidee, yi)
        f = (x - xi) / (xs - xi) if abs(xs - xi) > 1e-6 else 0.0
        f = float(np.clip(f, -0.15, 1.15))
        poly, cum, sEnd, sf, d = self.ring(zone, h)
        if zone == 'pelvis':
            a0, a1 = (0.0, sf) if p.role == 'front' else (1.0, sf)
        else:
            a0, a1 = (0.0, sf) if p.role == 'front' else (1.0, sf)
        a = a0 + f * (a1 - a0)
        q = arc_point(poly, cum, float(np.clip(a, 0, 1)) * sEnd)
        if a < 0 or a > 1:  # a lap beyond the seam: continue a little past the end point
            pass
        return np.array([q[0], h, q[1]])
    def map_fn(self, p):
        def m(x, y):
            if p.zone == 'pelvis': return self.zone_point(p, 'pelvis', x, y)
            if p.zone == 'leg': return self.zone_point(p, 'leg', x, y)
            h = p.h_at(x, y)
            t = (h - self.hc) / self.blend
            w = 0.0 if t <= 0 else 1.0 if t >= 1 else t * t * (3 - 2 * t)
            if w >= 1: return self.zone_point(p, 'pelvis', x, y)
            L = self.zone_point(p, 'leg', x, y)
            if w <= 0: return L
            return L * (1 - w) + self.zone_point(p, 'pelvis', x, y) * w
        return m

def trim_lap(segs):
    """The front's zip underlap: the drafts carry it as a 3 cm extension past the side line at the waist
    (lapTop) and a 1.5 cm step at the foot of the vent. It lies under the back in the finished garment,
    so the sewing line is the true side line: from the waist end straight down to the side seam start."""
    names = [nm for nm, _ in segs]
    if 'lapTop' not in names or 'vent' not in names: return segs
    out = []; d = {nm: pts for nm, pts in segs}
    i_side = names.index('side'); s0 = np.array(segs[i_side][1][0], float)
    a = np.array(d['lapTop'][0], float)
    n = max(len(d['vent']), 8)
    line = np.array([a + (s0 - a) * k / n for k in range(n)])
    for nm, pts in segs:
        if nm == 'lapTop': continue
        out.append([nm, line if nm == 'vent' else pts])
    return out

def trousers(ex, body, spacing=1.4):
    D = ex['drafts']
    sf = find_piece(D, 'shorts-base/front'); sb = find_piece(D, 'shorts-base/back')
    lfo = find_piece(D, 'trouser-leg/front-outer'); lfi = find_piece(D, 'trouser-leg/front-inner'); lb = find_piece(D, 'trouser-leg/back')
    F = LowerPanel('shorts-front', trim_lap(cut_darts(piece_segments(sf), sf['darts'])), 'front', 'blend', ['inseam', 'crotch'], ['vent', 'side'])
    B = LowerPanel('shorts-back', cut_darts(piece_segments(sb), sb['darts']), 'back', 'blend', ['inseam', 'crotch'], ['vent', 'side'])
    # the front leg: front-inner laid against front-outer along the crease (one flat panel, crease inside)
    so = piece_segments(lfo); si = piece_segments(lfi)
    cx = float(np.mean([q[0] for q in si[seg_index(si, 'crease')][1]]))
    si = [[nm, pts - np.array([cx, 0.0])] for nm, pts in si]
    o = {nm: pts for nm, pts in so}; i_ = {nm: pts for nm, pts in si}
    segs = [['join_o', o['join']], ['side', o['side']], ['hem_o', o['hem']], ['hem_i', i_['hem']], ['inseam', i_['inseam']], ['join_i', i_['join']]]
    y0 = min(p[:, 1].min() for _, p in segs); y1 = max(p[:, 1].max() for _, p in segs)
    crease = np.array([[0.0, o['crease'][:, 1].min()], [0.0, o['crease'][:, 1].max()]])
    crease = np.array([so[seg_index(so, 'crease')][1][0], so[0][1][0]])  # crease bottom -> top (front-outer)
    LF = LowerPanel('leg-front', segs, 'front', 'leg', ['inseam'], ['side'], extra_lines=[crease])
    LB = LowerPanel('leg-back', piece_segments(lb), 'back', 'leg', ['inseam'], ['side'])
    panels = [F, B, LF, LB]
    # heights: the side seam tops at the waist; legs hang from the shorts' leg join at the side seam
    F.anchor('vent', 'start', H_WAIST); B.anchor('vent', 'start', H_WAIST)
    LF.anchor('side', 'start', F.point_h('join', 'start')); LB.anchor('side', 'start', B.point_h('join', 'start'))
    LF.top, LF.h_top = ['join_i', 'join_o'], F.point_h('join', 'start'); LB.top, LB.h_top = ['join'], B.point_h('join', 'start')
    M = Mapper(body, panels)
    M.hc = F.point_h('crotch', 'start')
    for p in panels: p.map3d = M.map_fn(p)
    # a pressed crease: the inner half of the front leg rests folded 18 deg about the crease line
    G = Garment(panels, spacing)
    G.sew(F, ['vent'], B, ['vent']); G.sew(F, ['side'], B, ['side'])
    G.sew(F, ['inseam'], B, ['inseam'])
    G.sew(F, ['join'], LF, ['join_i', 'join_o'])
    G.sew(B, ['join'], LB, ['join'])
    G.sew(LF, ['side'], LB, ['side'])
    G.sew(LF, ['inseam'], LB, ['inseam'])
    for p in (F, B):
        for nm, _ in p.segs:
            if nm.startswith('dartA'):
                k = nm[5:]; G.sew(p, [f'dartA{k}'], p, [f'dartB{k}'], reverse=True)
    G.join_mirror(F, ['crotch']); G.join_mirror(B, ['crotch'])
    G.meta = {'kind': 'trousers', 'hc': M.hc, 'mapper': M, 'crease_panel': LF, 'crease_line': crease,
              'pin': [('shorts-front', 'waist'), ('shorts-front', 'lapTop'), ('shorts-back', 'waist')], 'waist': True,
              'stiff': [('leg-front', 'hem_o', 3.5), ('leg-front', 'hem_i', 3.5), ('leg-back', 'hem', 3.5)]}
    return G

def skirt(ex, body, spacing=1.4, with_length=True, slit=15.0):
    D = ex['drafts']
    mf = find_piece(D, 'skirt-base/front'); mb = find_piece(D, 'skirt-base/back')
    MF = LowerPanel('mini-front', trim_lap(cut_darts(piece_segments(mf), mf['darts'])), 'front', 'pelvis', ['centre'], ['vent', 'side'])
    MB = LowerPanel('mini-back', cut_darts(piece_segments(mb), mb['darts']), 'back', 'pelvis', ['centre'], ['vent', 'side'])
    MF.anchor('vent', 'start', H_WAIST); MB.anchor('vent', 'start', H_WAIST)
    panels = [MF, MB]
    if with_length:
        kf = find_piece(D, 'skirt-length/front'); kb = find_piece(D, 'skirt-length/back')
        KF = LowerPanel('len-front', piece_segments(kf), 'front', 'pelvis', ['centre'], ['side'])
        KB = LowerPanel('len-back', piece_segments(kb), 'back', 'pelvis', ['centre'], ['side'])
        KF.anchor('side', 'start', MF.point_h('join', 'start')); KB.anchor('side', 'start', MB.point_h('join', 'start'))
        KF.top, KF.h_top = ['join'], MF.point_h('join', 'start'); KB.top, KB.h_top = ['join'], MB.point_h('join', 'start')
        panels += [KF, KB]
    M = Mapper(body, panels); M.drop = True
    for p in panels: p.map3d = M.map_fn(p)
    G = Garment(panels, spacing)
    G.sew(MF, ['vent'], MB, ['vent']); G.sew(MF, ['side'], MB, ['side'])
    for p in (MF, MB):
        for nm, _ in p.segs:
            if nm.startswith('dartA'):
                k = nm[5:]; G.sew(p, [f'dartA{k}'], p, [f'dartB{k}'], reverse=True)
    G.join_mirror(MF, ['centre'], 'merge'); G.join_mirror(MB, ['centre'])
    if with_length:
        G.sew(KF, ['side'], KB, ['side'])
        G.sew(MF, ['join'], KF, ['join']); G.sew(MB, ['join'], KB, ['join'])
        G.join_mirror(KF, ['centre'], 'merge')
        yhem = KB.ymax
        G.join_mirror(KB, ['centre'], skip=lambda q: q[1] > yhem - slit + 0.01)
    G.meta = {'kind': 'skirt', 'mapper': M, 'pin': [('mini-front', 'waist'), ('mini-front', 'lapTop'), ('mini-back', 'waist')], 'waist': True,
              'stiff': ([('len-front', 'hem', 3.5), ('len-back', 'hem', 3.5)] if with_length else [('mini-front', 'join', 3.0), ('mini-back', 'join', 3.0)])}
    return G

def waist_targets(G, waist_names=('waist', 'lapTop'), h_waist=H_WAIST):
    """Pinned waist seam (the waistband holds it): darts closed, the seam laid round the body at its
    own drafted length. Returns {global vertex id: 3D position (cm)} for both sides."""
    from garment import seg_poly, dist_to_poly_open, poly_len as _pl
    M = G.meta['mapper']; body = M.body
    ws = [p for p in G.panels if any(nm in waist_names for nm, _ in p.segs)]
    info = {}
    for p in ws:
        off = 0.0; segoff = {}
        for i, (nm, _) in enumerate(p.segs):
            if nm in waist_names:
                segoff[i] = off; off += _pl(seg_poly(p.segs, i))
            elif nm.startswith('dart') and segoff:
                segoff[i] = None
        info[p.name] = (segoff, off)
    Lf = sum(info[p.name][1] for p in ws if p.role == 'front'); Lb = sum(info[p.name][1] for p in ws if p.role == 'back')
    hull = body.hull('pelvis', h_waist)
    C = 2 * (Lf + Lb); d = max(0.4, (C - perim(hull)) / (2 * np.pi))
    off_ring = offset_convex(hull, d); c = np.array([0.0, hull.mean(0)[1]])
    poly, cum = ring_arc(off_ring, np.array([0.0, 1.0]), c)
    cb = ray_hit(off_ring, c, np.array([0.0, -1.0]))[2]; sCB = cum[int(np.argmin(np.linalg.norm(poly - cb, axis=1)))]
    out = {}
    for p in ws:
        segoff, L = info[p.name]
        for i, so in segoff.items():
            if so is None: continue
            sp = seg_poly(p.segs, i)
            for v, q in enumerate(p.pts):
                if dist_to_poly_open(sp, q) > 1e-3: continue
                # local arc of q along sp
                dd = np.linalg.norm(np.diff(sp, axis=0), axis=1); cs = np.concatenate([[0], np.cumsum(dd)])
                a = sp[:-1]; ab = sp[1:] - a
                t = np.clip(np.einsum('ij,ij->i', q - a, ab) / np.maximum(np.einsum('ij,ij->i', ab, ab), 1e-12), 0, 1)
                j = int(np.argmin(np.linalg.norm(a + ab * t[:, None] - q, axis=1)))
                arc = so + cs[j] + t[j] * dd[j]
                u = arc / (Lf + Lb)
                s = u * sCB if p.role == 'front' else sCB - (arc / (Lf + Lb)) * sCB
                if p.role == 'back': s = sCB - arc / (Lf + Lb) * sCB
                else: s = (arc / (Lf + Lb)) * sCB
                xz = arc_point(poly, cum, s)
                for side in (1, -1):
                    gid = G.base[(p.name, side)] + v
                    h = G.X3[gid][1]
                    out[gid] = np.array([xz[0] * side, h, xz[1]])
    G.meta['waistInfo'] = {'frontCm': round(Lf, 2), 'backCm': round(Lb, 2), 'circumferenceCm': round(C, 2), 'offsetCm': round(d, 2)}
    return out
