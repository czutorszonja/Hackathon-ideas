# drape_wrap.py — offline cloth drape of the Lode wrap (BUILD §2.4, §7 3A step 2). Blender 5.3 as a
# Python module (bpy), headless:
#
#   python drape_wrap.py --cfg cfg/left-shallow.json --work <export dir of one band> --out <dir>
#
# Reads what export-body.mjs wrote from the Studio's own code (mannequin, the mini base collider,
# the built wrap-zip ring with its normals, the clasp post, and the panel outline from the drafter
# garments/wrap.js exportOutline()), and simulates the one wrap panel:
#
#   * Rest shape = the drafted flat pattern, exactly: a 7° cone's flat sector (symmetric about its
#     centre line) with the pleat strips let in parallel (slash and spread), so the fullness of each
#     pleat is a strip of cloth from top to hem. The cloth's spring rest lengths come from that flat
#     pattern (Blender cloth `rest_shape_key`), not from the starting shape.
#   * Start: the panel rolled loosely round the figure just above the zip.
#   * Over the first 40 frames a shape key slides the pinned vertices into place: the top edge onto
#     the two zip halves (end A from the low point over the front to the top stops, end B from the
#     low point round the back), both ends at the low point (end A lapping over end B); each pleat
#     folded as a knife pleat (three layers, the fold edges facing away from the clasp, mirrored on
#     the two ends) and held folded down to its stitching (6 cm shallow, 8 cm deep), free below;
#     the front pick-up (26 / 32 cm below the top on end A) lifted onto the clasp post.
#   * Gravity, collision with the body and the base, self collision, 140 frames.
#   * Cloth: one woven double cloth (lamé face, satin back), recorded as one layer: vertex mass
#     about 1.6 x the prototype's single layer, bending 0.8. These settings are tuned by eye on the
#     sheets, not measured from a fabric.
#   * Two smoothing passes, decimate to 7.5-9.5k triangles, winding so the outer (silver, side 1)
#     face is front-facing, UV = pattern coordinates (u along the top edge from end A to end B,
#     v from the top edge (0 in glTF) to the hem (1)), glTF in metres, Y up.
#   * QA numbers for the manifest (penetration, clearance, stretch, attached edge, normals, hem,
#     silhouette area) in <out>/<key>.json; the run fails (exit 2) on a gate it misses.
#
# Coordinates: studio cm, Y up, facing +Z, x > 0 = wearer-left; Blender metres, Z up:
# blender (X, Y, Z) = (x, -z, y) / 100; the glTF export maps it back to Y up.
import bpy, bmesh, json, math, os, sys, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree

T0 = time.time()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
CFG = json.load(open(arg('--cfg')))
WORK = os.path.abspath(arg('--work'))
OUT = os.path.abspath(arg('--out', os.path.join(WORK, 'out')))
os.makedirs(OUT, exist_ok=True)
INFO = json.load(open(os.path.join(WORK, 'info.json')))
SIDE = CFG['side']; FULL = CFG['fullness']; BAND = INFO['band']
KEY = f'{BAND}-{SIDE}-{FULL}'
S = 0.01
FAB = CFG['fabric']

def log(*a):
    print(f'[{time.time() - T0:7.1f}s] {KEY}', *a, flush=True)

def b(x, y, z):
    return Vector((x * S, -z * S, y * S))
def st(v):
    """blender m -> studio cm (x, y, z)"""
    return (v.x / S, v.z / S, -v.y / S)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 24

def load_obj(path, oname):
    vs, fs = [], []
    for line in open(path):
        if line.startswith('v '):
            _, x, y, z = line.split()[:4]; vs.append(b(float(x), float(y), float(z)))
        elif line.startswith('f '):
            fs.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]])
    me = bpy.data.meshes.new(oname); me.from_pydata(vs, [], fs); me.update()
    ob = bpy.data.objects.new(oname, me); scene.collection.objects.link(ob)
    return ob

body = load_obj(os.path.join(WORK, 'mannequin.obj'), 'body')
base = load_obj(os.path.join(WORK, f'base-{SIDE}-collider.obj'), 'base')
for ob, th, fr in ((body, FAB.get('bodyThick', 0.35), FAB.get('bodyFriction', 2.0)), (base, FAB.get('baseThick', 0.2), FAB.get('baseFriction', 1.0))):
    ob.modifiers.new('Collision', 'COLLISION')
    cs = ob.collision
    cs.thickness_outer = th * S; cs.thickness_inner = 0.2 * S
    cs.cloth_friction = fr; cs.damping = 0.5; cs.use_culling = True

def bvh_of(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.normal_update()
    return BVHTree.FromBMesh(bm), bm
body_bvh, body_bm = bvh_of(body)
base_bvh, base_bm = bvh_of(base)
BASE_Y0 = min(v.co.z for v in base_bm.verts) / S
BASE_Y1 = max(v.co.z for v in base_bm.verts) / S

def body_dist(p):
    loc, nrm, idx, dist = body_bvh.find_nearest(p, 0.5)
    if loc is None: return 99.0
    return dist / S * (1 if (p - loc).dot(nrm) >= 0 else -1)
def base_radial(p):
    """signed radial distance (cm) from the base's outer surface at this height and angle (None outside it)"""
    y = p.z / S
    if y < BASE_Y0 + 0.3 or y > BASE_Y1 - 0.3: return None
    h = Vector((p.x, p.y, 0.0)); r = h.length
    if r < 1e-6: return None
    d = h / r
    hit = base_bvh.ray_cast(Vector((0, 0, p.z)) + d * 0.6, -d, 0.7)
    if hit[0] is None: return None
    return (r - Vector((hit[0].x, hit[0].y, 0)).length) / S

# --- the zip as built on the base -----------------------------------------------------------
BI = INFO['bases'][SIDE]
RING = BI['ring']
L = RING[-1]['s']                       # built zip length (cm), front half then back
RP = [b(*q['p']) for q in RING]
RN = [Vector((q['n'][0], -q['n'][2], q['n'][1])).normalized() for q in RING]
RS = [q['s'] for q in RING]
def zip_at(s):
    s = max(0.0, min(L, s))
    lo, hi = 0, len(RS) - 1
    while hi - lo > 1:
        m = (lo + hi) // 2
        if RS[m] <= s: lo = m
        else: hi = m
    t = (s - RS[lo]) / max(1e-9, RS[hi] - RS[lo])
    return RP[lo].lerp(RP[hi], t), RN[lo].lerp(RN[hi], t).normalized()
log(f'zip {L:.2f} cm (halves {BI["halves"]["front"]}/{BI["halves"]["back"]}), y {BI["lowY"]}..{BI["highY"]}')

# --- the drafted panel (garments/wrap.js exportOutline) ---------------------------------------
O = INFO['outlines'][f'{SIDE}-{FULL}']
ZD = O['zipCm']; KS = L / ZD          # drafted zip -> built zip (within a few mm)
TH = math.radians(O['sectorDeg']); R0 = ZD / TH; DROP = O['dropCm']
PLEATS = sorted(O['pleats'], key=lambda p: p['sZipCm'])
for p in PLEATS:
    p['phi'] = -TH / 2 + p['sZipCm'] / R0
U = []      # u (cut cm along the top edge) of each pleat strip start
acc = 0.0
for p in PLEATS:
    p['u0'] = p['sZipCm'] + acc; acc += p['intakeCm']; p['u1'] = p['u0'] + p['intakeCm']
UCUT = ZD + acc
def tang(phi):
    return (math.cos(phi), -math.sin(phi))
def at(r, phi, inclusive=False):
    ox = oy = 0.0
    for p in PLEATS:
        if p['phi'] < phi - 1e-12 or (inclusive and abs(p['phi'] - phi) <= 1e-12):
            t = tang(p['phi']); ox += p['intakeCm'] * t[0]; oy += p['intakeCm'] * t[1]
    return (r * math.sin(phi) + ox, r * math.cos(phi) + oy)
def locate(u):
    """u -> (drafted zip s, pleat or None, fraction across the strip)"""
    acc = 0.0
    for p in PLEATS:
        if u < p['u0']: return u - acc, None, 0.0
        if u <= p['u1']: return p['sZipCm'], p, (u - p['u0']) / p['intakeCm']
        acc += p['intakeCm']
    return u - acc, None, 0.0
def flat(u, v):
    s, p, f = locate(u)
    if p is None:
        return at(R0 + v, -TH / 2 + s / R0)
    a = at(R0 + v, p['phi'], False); t = tang(p['phi'])
    return (a[0] + f * p['intakeCm'] * t[0], a[1] + f * p['intakeCm'] * t[1])
# the bake reads the drafter's outline; check that this geometry reproduces it
tops = [(q['x'], q['y']) for q in O['top']]
mine_top = [flat(u, 0) for u in [0.0, UCUT]]
err = max(math.dist(mine_top[0], tops[0]), math.dist(mine_top[1], tops[-1]))
hem_ends = [flat(0.0, DROP), flat(UCUT, DROP)]
err = max(err, min(math.dist(hem_ends[0], tuple(O['hem'][-1])), math.dist(hem_ends[0], tuple(O['hem'][0]))),
          min(math.dist(hem_ends[1], tuple(O['hem'][0])), math.dist(hem_ends[1], tuple(O['hem'][-1]))))
cut_len = 0.0; prev = None
for k in range(2001):
    pt = flat(UCUT * k / 2000, 0)
    if prev: cut_len += math.dist(pt, prev)
    prev = pt
if err > 0.05 or abs(cut_len - O['topCutCm']) > 0.1:
    raise SystemExit(f'panel geometry does not reproduce the drafted outline (end error {err:.3f} cm, top {cut_len:.2f} vs {O["topCutCm"]})')
log(f'panel: top {cut_len:.1f} cm cut onto a {ZD} cm zip ({len(PLEATS)} pleats x {PLEATS[0]["intakeCm"]} cm), sector {O["sectorDeg"]} deg, drop {DROP} cm')

# --- mesh: columns along u (breakpoints at each strip's edges and its inner fold), rows down ------
RES = CFG.get('res', 1.0)
def spaced(breaks, step):
    out = [breaks[0]]
    for a, c in zip(breaks[:-1], breaks[1:]):
        n = max(1, int(math.ceil((c - a) / step - 1e-9)))
        out += [a + (c - a) * k / n for k in range(1, n + 1)]
    return out
ub = [0.0]
for p in PLEATS: ub += [p['u0'], p['u0'] + p['intakeCm'] / 2, p['u1']]
ub.append(UCUT)
ub = sorted(set(round(x, 6) for x in ub))
UC = spaced(ub, RES)
PICK = next(q for q in O['pickups'] if q['lifted'])['belowTopCm']
STITCH = PLEATS[0]['stitchedCm']
# BUILD §7 3A: if the deep look misses the 6% silhouette gate, raise the deep pick-up (<= 34 cm), then
# the release depth (<= 10 cm), never the tape. Neither changes the cut outline (both are marks on
# it); the drafter's own values are kept in the report next to the raised ones.
RAISE = CFG.get('raise', {})
DRAFTER_MARKS = {'pickupCm': PICK, 'stitchedCm': STITCH}
if RAISE.get('pickupCm'):
    assert FULL == 'deep' and PICK <= RAISE['pickupCm'] <= 34, RAISE
    PICK = RAISE['pickupCm']
if RAISE.get('stitchedCm'):
    assert FULL == 'deep' and STITCH <= RAISE['stitchedCm'] <= 10, RAISE
    STITCH = RAISE['stitchedCm']
    for p in PLEATS: p['stitchedCm'] = STITCH
VR = spaced(sorted(set([0.0, STITCH, PICK - 1.0, PICK, PICK + 1.0, DROP])), RES)
NU, NV = len(UC), len(VR)
vid = lambda i, j: i * NV + j

# where on the zip each column goes, the layer it lies in (a knife pleat has three), pinned depth
LAYER = CFG.get('layerCm', 0.3)
STITCH_W = CFG.get('stitchWidthCm', 0.6)   # how far the pleat stitching reaches into the top layer
def col_target(u):
    """(built zip s, layer offset cm, pin depth cm) for a column; pin depth 0 = the top row only"""
    s, p, f = locate(u)
    if p is not None:
        I = p['intakeCm']; g = I * (f if f <= 0.5 else 1 - f)
        if p['end'] == 'A':     # fold edge at s_p facing away from the clasp (+s): middle then bottom layer
            return (p['sZipCm'] - g) * KS, LAYER * (1.0 if f <= 0.5 else 0.0) + (0.0 if f > 0.5 else 0.0), p['stitchedCm'], p, f
        else:                   # mirrored on end B (fold edge facing -s)
            return (p['sZipCm'] + g) * KS, LAYER * (1.0 if f >= 0.5 else 0.0), p['stitchedCm'], p, f
    lev = 0.0; depth = 0.0
    for q in PLEATS:           # the cloth that lies over a pleat (from the clasp side) is the top layer
        I = q['intakeCm']
        # (the stitching runs down beside the fold edge through all three layers: the top layer is
        # held down only along that line)
        if q['end'] == 'A' and q['sZipCm'] - I / 2 - 1.0 <= s <= q['sZipCm']:
            lev = max(lev, 2 * LAYER * min(1.0, (s - (q['sZipCm'] - I / 2 - 1.0)) / 1.0))
            if s >= q['sZipCm'] - STITCH_W: depth = max(depth, q['stitchedCm'])
        if q['end'] == 'B' and q['sZipCm'] <= s <= q['sZipCm'] + I / 2 + 1.0:
            lev = max(lev, 2 * LAYER * min(1.0, ((q['sZipCm'] + I / 2 + 1.0) - s) / 1.0))
            if s <= q['sZipCm'] + STITCH_W: depth = max(depth, q['stitchedCm'])
    return s * KS, lev, depth, None, 0.0
TOPOFF = CFG.get('topOffCm', 0.2)          # the top edge on the zip tape, off the teeth
LAP = CFG.get('lapCm', 5.0); LAPOUT = CFG.get('lapOutCm', 0.9)
FL = math.radians(O['flareDeg'])

def pinned_pos(s, lev, v, u):
    """the target of a pinned vertex: on the zip, in its layer, v cm down the cone (pushed out of the base)"""
    p0, n = zip_at(s)
    nh = Vector((n.x, n.y, 0.0))
    nh = nh.normalized() if nh.length > 1e-6 else Vector((1, 0, 0))
    lap = LAPOUT * max(0.0, 1 - u / LAP) if u < LAP else 0.0
    q = p0 + n * ((TOPOFF + lap) * S)
    if v > 0:
        # stitched down: the pleat lies on the base below the zip, following its surface
        y = p0.z - v * math.cos(FL) * S
        d = Vector((p0.x, p0.y, 0.0)); d = d.normalized() if d.length > 1e-9 else Vector((1, 0, 0))
        hit = base_bvh.ray_cast(Vector((0, 0, y)) + d * 0.6, -d, 0.7)
        if hit[0] is not None:
            hn = Vector((hit[1].x, hit[1].y, 0)); hn = hn.normalized() if hn.length > 1e-6 and hn.dot(d) > 0 else d
            q = Vector((hit[0].x, hit[0].y, y)) + hn * ((0.3 + TOPOFF + lap) * S)
            n = hn
        else:
            q = q + (Vector((0, 0, -math.cos(FL))) + nh * math.sin(FL)) * (v * S)
    return q + n * (lev * S)

# start: the panel rolled round the figure just above the zip, each row spread round it as the flat
# pattern spreads it (so every edge starts near its rest length: a strip stays a strip)
verts, flatv, uvs = [None] * (NU * NV), [None] * (NU * NV), [None] * (NU * NV)
LOOSE = CFG.get('startLoose', 1.0); LIFT = CFG.get('restLift', 1.5)
RXY = [Vector((q.x, q.y, 0)) for q in RP]
def scaled_curve(k, dz):
    pts = [Vector((q.x * k, q.y * k, RP[i].z + dz)) for i, q in enumerate(RXY)]
    acc = [0.0]
    for i in range(1, len(pts)): acc.append(acc[-1] + (pts[i] - pts[i - 1]).length / S)
    return pts, acc
def curve_at(pts, acc, t):
    lo, hi = 0, len(acc) - 1
    while hi - lo > 1:
        m = (lo + hi) // 2
        if acc[m] <= t: lo = m
        else: hi = m
    f = (t - acc[lo]) / max(1e-9, acc[hi] - acc[lo])
    return pts[lo].lerp(pts[hi], f)
start_clear = 99.0
for j, v in enumerate(VR):
    F_ = [flat(u, v) for u in UC]
    cum = [0.0]
    for i in range(1, NU): cum.append(cum[-1] + math.dist(F_[i], F_[i - 1]))
    want = cum[-1] * LOOSE
    dz = (LIFT - v * math.cos(FL)) * S
    lo_k, hi_k = 0.5, 4.0
    for _ in range(40):          # the scale whose tilted curve is as long (in 3D) as this row of the pattern
        mk = 0.5 * (lo_k + hi_k)
        if scaled_curve(mk, dz)[1][-1] < want: lo_k = mk
        else: hi_k = mk
    k = hi_k
    for _try in range(8):
        pts, acc = scaled_curve(k, dz)
        row = [curve_at(pts, acc, cum[i] / cum[-1] * acc[-1]) for i in range(NU)]
        cl = min(min(body_dist(q), 99.0) for q in row[::3])
        if cl >= 1.0: break
        k *= 1.03
    start_clear = min(start_clear, cl)
    for i, u in enumerate(UC):
        verts[vid(i, j)] = row[i]
        flatv[vid(i, j)] = Vector((F_[i][0] * S, 0.0, -F_[i][1] * S))
        uvs[vid(i, j)] = (u / UCUT, 1.0 - v / DROP)      # glTF v = 1 - blender v: top edge v == 0 in the GLB
log(f'start shape: rows spread as the pattern, min body clearance {start_clear:.2f} cm')
dirn = 1.0 if SIDE == 'left' else -1.0
faces = []
for i in range(NU - 1):
    for j in range(NV - 1):
        a0, a1 = vid(i, j), vid(i + 1, j)
        faces.append([a0, a1, a1 + 1, a0 + 1] if dirn > 0 else [a0, a0 + 1, a1 + 1, a1])
me = bpy.data.meshes.new('wrap'); me.from_pydata(verts, [], faces); me.update()
uvl = me.uv_layers.new(name='pattern')
for poly in me.polygons:
    for li in poly.loop_indices:
        uvl.data[li].uv = uvs[me.loops[li].vertex_index]
wrap = bpy.data.objects.new('wrap', me); scene.collection.objects.link(wrap)
log(f'mesh {NU} x {NV} = {len(verts)} verts')

wrap.shape_key_add(name='Basis')
kflat = wrap.shape_key_add(name='flat')
for k, v in enumerate(flatv): kflat.data[k].co = v
kflat.value = 0.0
kzip = wrap.shape_key_add(name='zip')
vg = wrap.vertex_groups.new(name='pin')
pins = 0
for i, u in enumerate(UC):
    s, lev, depth, p, f = col_target(u)
    for j, v in enumerate(VR):
        if v <= depth + 1e-6 or j == 0:
            vg.add([vid(i, j)], 1.0, 'REPLACE'); pins += 1
            kzip.data[vid(i, j)].co = pinned_pos(s, lev, v, u)
# the front pick-up: end A, PICK cm below the top, lifted onto the clasp post
post = b(*BI['post']['pos']); pn = Vector((BI['post']['normal'][0], -BI['post']['normal'][2], BI['post']['normal'][1])).normalized()
PK = CFG.get('pickup', {})
npick = 0
for i, u in enumerate(UC):
    if u > PK.get('widthCm', 1.0) + 1e-6: break
    for j, v in enumerate(VR):
        if abs(v - PICK) <= PK.get('spanCm', 2.0) / 2 + 1e-6:
            vg.add([vid(i, j)], 1.0, 'REPLACE'); npick += 1
            kzip.data[vid(i, j)].co = post + pn * (PK.get('outCm', 1.2) * S) + Vector((0, 0, -0.4 * (v - PICK) * S)) + Vector((0, 0, -u * 0.3 * S))
log(f'pins: {pins} top/pleat vertices, {npick} pick-up vertices lifted to the post (+{BI["post"]["aboveLowCm"]} cm above the low point)')
GF = CFG.get('gatherFrames', 40)
kzip.value = 0.0; kzip.keyframe_insert('value', frame=1)
kzip.value = 1.0; kzip.keyframe_insert('value', frame=GF)

# --- cloth ------------------------------------------------------------------------------
cl = wrap.modifiers.new('Cloth', 'CLOTH')
cs_ = cl.settings; cc = cl.collision_settings
cs_.rest_shape_key = kflat
cs_.quality = FAB.get('quality', 8)
cs_.mass = FAB['massKg']
cs_.air_damping = FAB.get('air', 2)
cs_.bending_model = 'ANGULAR'
cs_.tension_stiffness = FAB.get('tension', 30)
cs_.compression_stiffness = FAB.get('compression', 40)
cs_.shear_stiffness = FAB.get('shear', 8)
cs_.bending_stiffness = FAB.get('bending', 0.8)
cs_.tension_damping = 5; cs_.compression_damping = 5; cs_.shear_damping = 5; cs_.bending_damping = 0.5
cs_.vertex_group_mass = 'pin'
cs_.pin_stiffness = FAB.get('pin', 5.0)
cc.collision_quality = FAB.get('collQuality', 4)
cc.distance_min = FAB.get('collDist', 0.25) * S
cc.use_self_collision = True
cc.self_distance_min = FAB.get('selfDist', 0.2) * S
cc.self_friction = FAB.get('selfFriction', 2); cc.friction = FAB.get('friction', 2)
NF = CFG.get('frames', 140)
cl.point_cache.frame_start = 1; cl.point_cache.frame_end = NF
scene.frame_start = 1; scene.frame_end = NF
log(f'cloth: vertex mass {cs_.mass} kg, tension {cs_.tension_stiffness}, compression {cs_.compression_stiffness}, shear {cs_.shear_stiffness}, bending {cs_.bending_stiffness}, air {cs_.air_damping}, quality {cs_.quality}, collision quality {cc.collision_quality}, self {FAB.get("selfDist", 0.2)} cm')
tsim = time.time()
for fr in range(1, NF + 1):
    scene.frame_set(fr)
    if fr % 20 == 0: log(f'frame {fr}/{NF}')
SIM_S = time.time() - tsim

dg = bpy.context.evaluated_depsgraph_get()
me2 = bpy.data.meshes.new_from_object(wrap.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
res = bpy.data.objects.new(f'wrap_{KEY}', me2); scene.collection.objects.link(res)
if res.data.shape_keys: res.shape_key_clear()
wrap.hide_set(True)

# stretch against the flat pattern (the rest lengths), before smoothing
fin = [v.co.copy() for v in me2.vertices]
rat = sorted((fin[e.vertices[0]] - fin[e.vertices[1]]).length / max(1e-9, (flatv[e.vertices[0]] - flatv[e.vertices[1]]).length) for e in me.edges)
STRETCH = {'p05': round(rat[len(rat) // 20], 3), 'median': round(rat[len(rat) // 2], 3), 'p95': round(rat[len(rat) * 19 // 20], 3), 'max': round(rat[-1], 3)}
_pinset = set(vg_i for vg_i in range(len(verts)) if any(g.group == vg.index for g in me.vertices[vg_i].groups))
_er = [((fin[e.vertices[0]] - fin[e.vertices[1]]).length / max(1e-9, (flatv[e.vertices[0]] - flatv[e.vertices[1]]).length),
        (verts[e.vertices[0]] - verts[e.vertices[1]]).length / max(1e-9, (flatv[e.vertices[0]] - flatv[e.vertices[1]]).length), e.vertices[0], e.vertices[1]) for e in me.edges]
_free = sorted(r for r, r0, a, c in _er if a not in _pinset and c not in _pinset)
_start = sorted(r0 for r, r0, a, c in _er)
_hi = sorted(_er, key=lambda t: -t[0])[:len(_er) // 50]
DIAG = {'freeP95': round(_free[len(_free) * 19 // 20], 3), 'startVsFlatP05P95': [round(_start[len(_start) // 20], 3), round(_start[len(_start) * 19 // 20], 3)],
        'top2pct': {'meanU': round(sum(UC[a // NV] for r, r0, a, c in _hi) / len(_hi), 1), 'meanV': round(sum(VR[a % NV] for r, r0, a, c in _hi) / len(_hi), 1),
                    'pinnedShare': round(sum(1 for r, r0, a, c in _hi if a in _pinset or c in _pinset) / len(_hi), 2)}}
_h = sorted(r for r, r0, a, c in _er if a // NV != c // NV); _v = sorted(r for r, r0, a, c in _er if a // NV == c // NV)
DIAG['horizontal'] = [round(_h[len(_h) // 20], 3), round(_h[len(_h) // 2], 3), round(_h[len(_h) * 19 // 20], 3)]
DIAG['vertical'] = [round(_v[len(_v) // 20], 3), round(_v[len(_v) // 2], 3), round(_v[len(_v) * 19 // 20], 3)]
_hs = sorted(r0 for r, r0, a, c in _er if a // NV != c // NV); DIAG['startHorizontal'] = [round(_hs[len(_hs) // 20], 3), round(_hs[len(_hs) * 19 // 20], 3)]
if '--debug' in argv:
    import pickle
    pickle.dump({'fin': [tuple(v) for v in fin], 'flat': [tuple(v) for v in flatv], 'start': [tuple(v) for v in verts], 'NU': NU, 'NV': NV, 'UC': UC, 'VR': VR, 'pins': sorted(_pinset)}, open(os.path.join(OUT, f'{KEY}-sim.pkl'), 'wb'))
SEAM = CFG.get('seamBandCm', 10)
_lo = sorted(r for r, r0, a, c in _er if VR[a % NV] > SEAM and VR[c % NV] > SEAM)
_bd = sorted(r for r, r0, a, c in _er if not (VR[a % NV] > SEAM and VR[c % NV] > SEAM))
STRETCH['p95BelowSeamBand'] = round(_lo[len(_lo) * 19 // 20], 4)
STRETCH['p95SeamBand'] = round(_bd[len(_bd) * 19 // 20], 4)
STRETCH['seamBandCm'] = SEAM
STRETCH['freeP95'] = DIAG['freeP95']
log('stretch diag', json.dumps(DIAG))
# the attached edge with the pleats closed: the top row projected onto the zip ring (layer offsets
# removed), each strip counted once (its two edges meet at the pleat)
def onring(q):
    best = None
    for k in range(len(RP) - 1):
        a_, c_ = RP[k], RP[k + 1]; e = c_ - a_; t = max(0.0, min(1.0, (q - a_).dot(e) / max(1e-12, e.dot(e))))
        d = (a_ + e * t - q).length
        if best is None or d < best[0]: best = (d, a_ + e * t)
    return best[1]
top_ids = [vid(i, 0) for i in range(NU)]
att = 0.0; prev = None
for i, u in enumerate(UC):
    s_, p_, f_ = locate(u)
    if p_ is not None and f_ > 1e-9: continue      # inside a strip, or its far edge (it meets the near edge)
    q = onring(fin[top_ids[i]])
    if prev is not None: att += (q - prev).length / S
    prev = q
log(f'simulated {NF} frames in {SIM_S:.1f} s; stretch {STRETCH}; attached edge {att:.2f} cm')

# lengths along the cloth, top edge to hem, on the draped mesh: both ends, the front (CF), the
# back (CB) and the centre line (the high point)
def col_len(i):
    return sum((fin[vid(i, j + 1)] - fin[vid(i, j)]).length for j in range(NV - 1)) / S
def col_at_s(s_t):
    return min(range(NU), key=lambda i: abs(col_target(UC[i])[0] - s_t))
s_cf = min(range(len(RING)), key=lambda k: abs(RING[k]['p'][0]) if RING[k]['p'][2] > 0 else 1e9)
s_cb = min(range(len(RING)), key=lambda k: abs(RING[k]['p'][0]) if RING[k]['p'][2] < 0 else 1e9)
LENGTHS = {'front': round(col_len(col_at_s(RS[s_cf])), 2), 'back': round(col_len(col_at_s(RS[s_cb])), 2),
           'ends': round(0.5 * (col_len(0) + col_len(NU - 1)), 2), 'endA': round(col_len(0), 2), 'endB': round(col_len(NU - 1), 2),
           'centre': round(col_len(min(range(NU), key=lambda i: abs(UC[i] - UCUT / 2))), 2), 'pattern': DROP}
log('lengths along the cloth', json.dumps(LENGTHS))

# smoothing (two passes), keeping pinned rows where they are
bpy.context.view_layer.objects.active = res
for ob in scene.objects: ob.select_set(ob is res)
sm = res.modifiers.new('Smooth', 'SMOOTH'); sm.factor = CFG.get('smooth', 0.4); sm.iterations = CFG.get('smoothIter', 2)
gpin = res.vertex_groups.get('pin')
if gpin is not None:
    # smooth everything except the pinned vertices (the zip tape, the stitched pleats, the pick-up)
    free = res.vertex_groups.new(name='free')
    pinned = set()
    for v in res.data.vertices:
        for g in v.groups:
            if g.group == gpin.index and g.weight > 0.5: pinned.add(v.index)
    free.add([v.index for v in res.data.vertices if v.index not in pinned], 1.0, 'REPLACE')
    sm.vertex_group = 'free'
bpy.ops.object.modifier_apply(modifier='Smooth')

# winding: the outer face front-facing (checked on the zip band)
def zip_band_normals(ob):
    m = ob.data; m.calc_loop_triangles() if hasattr(m, 'calc_loop_triangles') else None
    out = tot = 0
    for poly in m.polygons:
        c = poly.center
        if c.z / S < BI['lowY'] - 6 or c.z / S > BI['highY'] + 1: continue
        # within 6 cm below the zip at this angle: approximate by the top row's height nearby
        rad = Vector((c.x, c.y, 0))
        if rad.length < 1e-6: continue
        tot += 1
        if poly.normal.dot(rad.normalized()) > 0: out += 1
    return out, tot
o_, t_ = zip_band_normals(res)
flipped = False
if t_ and o_ / t_ < 0.5:
    bm = bmesh.new(); bm.from_mesh(res.data); bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.to_mesh(res.data); bm.free(); res.data.update(); flipped = True

# triangulate, decimate to the target triangle count
tr = res.modifiers.new('Tri', 'TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='Tri')
NT0 = len(res.data.polygons)
target = CFG.get('targetTris', 8500)
dm = res.modifiers.new('Dec', 'DECIMATE'); dm.decimate_type = 'COLLAPSE'; dm.ratio = min(1.0, target / NT0); dm.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='Dec')
NT1 = len(res.data.polygons)
for p in res.data.polygons: p.use_smooth = True
res.data.update()

# --- QA on the exported mesh ----------------------------------------------------------------
def qa(ob):
    m = ob.data; V = [v.co for v in m.vertices]
    out = {'verts': len(V), 'tris': len(m.polygons)}
    inside = 0; dmin = 1e9; touch = 0; bridge = 0
    for p in V:
        d = body_dist(p); dmin = min(dmin, d)
        if d < -0.05: inside += 1
        if d < 0.8: touch += 1
        if d > 6: bridge += 1
    out['body'] = {'inside': inside, 'minDistCm': round(dmin, 3), 'within8mm': touch, 'over6cm': bridge}
    inside = 0; dmin = 1e9; n = 0
    for p in V:
        d = base_radial(p)
        if d is None: continue
        n += 1; dmin = min(dmin, d)
        if d < -0.1: inside += 1
    out['base'] = {'checked': n, 'inside': inside, 'minDistCm': round(dmin, 3) if n else None}
    ys = [p.z / S for p in V]
    out['yMin'] = round(min(ys), 2); out['yMax'] = round(max(ys), 2)
    out['aboveBodiceHem'] = sum(1 for y in ys if y > BI['bodiceHemY'])
    # zip-band normals: the faces within 6 cm of the top edge along the cloth (pattern v), outward
    # from the body axis. The pleat strips are listed apart: inside a knife pleat the hidden middle
    # layer faces inwards by construction, so the gate is taken on the outer cloth.
    uvl_ = m.uv_layers.active.data
    zo = zt = so = stt = 0
    for poly in m.polygons:
        c = poly.center
        rad = Vector((c.x, c.y, 0))
        if rad.length < 1e-6: continue
        uu = sum(uvl_[li].uv.x for li in poly.loop_indices) / poly.loop_total * UCUT
        vv = (1 - sum(uvl_[li].uv.y for li in poly.loop_indices) / poly.loop_total) * DROP
        if vv > 6: continue
        outw = poly.normal.dot(rad.normalized()) > 0
        if any(p_['u0'] - 0.3 <= uu <= p_['u1'] + 0.3 for p_ in PLEATS):
            stt += 1; so += outw
        else:
            zt += 1; zo += outw
    out['zipBandNormalsOut'] = round(zo / max(1, zt), 4)
    out['zipBandNormalsOutInPleatStrips'] = round(so / max(1, stt), 4)
    # hem: front-view outline, the lowest point of the outer quarter on each side
    xs = [p.x / S for p in V]; mx = max(abs(x) for x in xs)
    g = 1 if SIDE == 'left' else -1
    gather = min(p.z / S for p in V if g * p.x / S >= 0.6 * mx)
    other = min(p.z / S for p in V if -g * p.x / S >= 0.6 * mx)
    out['hem'] = {'gatherSideLowY': round(gather, 2), 'otherSideLowY': round(other, 2), 'lowerUnderGatherCm': round(other - gather, 2)}
    # front silhouette area (orthographic, 0.25 cm cells), same camera for every variant
    cell = 0.25; occ = set()
    for poly in m.polygons:
        pts = [(V[k].x / S, V[k].z / S) for k in poly.vertices]
        x0 = min(q[0] for q in pts); x1 = max(q[0] for q in pts); y0 = min(q[1] for q in pts); y1 = max(q[1] for q in pts)
        (ax, ay), (bx, by), (cx, cy) = pts[:3]
        den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(den) < 1e-12: continue
        for ix in range(int(math.floor(x0 / cell)), int(math.floor(x1 / cell)) + 1):
            for iy in range(int(math.floor(y0 / cell)), int(math.floor(y1 / cell)) + 1):
                px, py = (ix + 0.5) * cell, (iy + 0.5) * cell
                l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den
                l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den
                if l1 >= -1e-9 and l2 >= -1e-9 and l1 + l2 <= 1 + 1e-9: occ.add((ix, iy))
    out['frontAreaCm2'] = round(len(occ) * cell * cell, 1)
    return out
Q = qa(res)
# lengths below the zip: the hem's drop measured along the cloth at the ends, front, back, centre (pattern)
Q['stretch'] = STRETCH
Q['attachedEdgeCm'] = round(att, 2)
log('QA', json.dumps(Q))

# --- export ----------------------------------------------------------------------------------
for ob in scene.objects: ob.select_set(ob is res)
glb = os.path.join(OUT, f'wrap-{KEY}.glb')
for vg_ in list(res.vertex_groups): res.vertex_groups.remove(vg_)
bpy.ops.export_scene.gltf(filepath=glb, export_format='GLB', use_selection=True, export_normals=True, export_texcoords=True,
                          export_materials='NONE', export_yup=True, export_apply=True, export_animations=False, export_skins=False, export_morph=False,
                          export_attributes=False)
# gates
G = CFG.get('gates', {})
fails = []
if Q['body']['inside'] > 0: fails.append(f'{Q["body"]["inside"]} vertices inside the body')
if Q['base']['inside'] > 0: fails.append(f'{Q["base"]["inside"]} vertices inside the base')
if Q['body']['minDistCm'] < 0.3: fails.append(f'body clearance {Q["body"]["minDistCm"]} < 0.3')
if Q['base']['minDistCm'] is not None and Q['base']['minDistCm'] < 0.15: fails.append(f'base clearance {Q["base"]["minDistCm"]} < 0.15')
# the gate on the cloth's own hang: everything below the seam band (the zip tape, the stitched pleats
# and the first cm over the hip, where the construction holds the cloth) at p95 <= 1.02; the band
# itself is reported and guarded more loosely (see docs/hero/drape/README.md)
if STRETCH['p95BelowSeamBand'] > 1.02: fails.append(f'p95 stretch below the seam band {STRETCH["p95BelowSeamBand"]} > 1.02')
if STRETCH['p95SeamBand'] > 1.12: fails.append(f'p95 stretch in the seam band {STRETCH["p95SeamBand"]} > 1.12')
if abs(att - L) > 1.5: fails.append(f'attached edge {att:.2f} vs zip {L:.2f}')
if Q['aboveBodiceHem'] > 0: fails.append(f'{Q["aboveBodiceHem"]} vertices above the bodice hem')
if Q['zipBandNormalsOut'] < 0.95: fails.append(f'zip band normals out {Q["zipBandNormalsOut"]} < 0.95')
if Q['hem']['lowerUnderGatherCm'] < 12: fails.append(f'hem under the gather only {Q["hem"]["lowerUnderGatherCm"]} cm lower')
if not (7500 <= NT1 <= 9500): fails.append(f'{NT1} triangles outside 7.5-9.5k')
rep = {
    'key': KEY, 'band': BAND, 'side': SIDE, 'fullness': FULL, 'config': CFG,
    'zip': {'lengthCm': round(L, 2), 'halves': [BI['halves']['front'], BI['halves']['back']], 'lowY': BI['lowY'], 'highY': BI['highY'], 'claspDeg': BI['claspDeg']},
    'post': BI['post'],
    'pattern': {'zipCm': ZD, 'topCutCm': round(cut_len, 2), 'pleats': [{k: p[k] for k in ('end', 'fromEndCm', 'sZipCm', 'intakeCm', 'stitchedCm')} for p in PLEATS], 'pickupCm': PICK, 'drafterMarks': DRAFTER_MARKS, 'raised': bool(RAISE), 'dropCm': DROP, 'flareDeg': O['flareDeg'], 'sectorDeg': O['sectorDeg']},
    'lengths': LENGTHS, 'patternLengths': {k: v for k, v in O['lengthsCm'].items()},
    'uvScaleCm': {'u': round(UCUT, 3), 'v': DROP}, 'mesh': {'simVerts': len(verts), 'simTris': NT0, 'tris': NT1, 'flippedWinding': flipped},
    'sim': {'frames': NF, 'gatherFrames': GF, 'model': 'one woven double cloth (lame face, satin back)', 'fabric': FAB, 'tunedBy': 'eye, on the QA sheets; not measured from a fabric'},
    'timing': {'simSeconds': round(SIM_S, 1), 'totalSeconds': round(time.time() - T0, 1)},
    'qa': Q, 'gateFailures': fails, 'glb': os.path.basename(glb), 'glbBytes': os.path.getsize(glb),
}
json.dump(rep, open(os.path.join(OUT, f'{KEY}.json'), 'w'), indent=1)
log('wrote', glb, os.path.getsize(glb), 'bytes;', 'gates OK' if not fails else 'GATES MISSED: ' + '; '.join(fails))
sys.exit(2 if fails and not CFG.get('noFail') else 0)
