# sim.py: sew one capsule garment from its 2D pattern and drape it on the proof mannequin
# (Blender cloth, headless). Writes <out>/<name>.npz (cm: positions, triangles, flags) and a log.
#
#   bpy-venv/bin/python sim.py --export export/O1.json --garment trousers --out cache --frames 90
import sys, os, json, time, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
import bpy, bmesh, mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from garment import Body
import lowers, sleeves

T0 = time.time()
argv = sys.argv[1:]
def arg(k, d=None): return argv[argv.index(k) + 1] if k in argv else d
EXPORT = arg('--export'); GARMENT = arg('--garment'); OUT = os.path.abspath(arg('--out', 'cache'))
NAME = arg('--name', GARMENT); FRAMES = int(arg('--frames', '90')); SPACING = float(arg('--spacing', '1.4'))
FAB = json.loads(arg('--fab', '{}'))
os.makedirs(OUT, exist_ok=True)
S = 0.01
def log(*a): print(f'[{time.time() - T0:7.1f}s]', *a, flush=True)
def B(p): return Vector((p[0] * S, -p[2] * S, p[1] * S))       # studio cm (y up, +z front) -> Blender m (z up, -y front)
def U(v): return np.array([v.x / S, v.z / S, -v.y / S])

ex = json.load(open(EXPORT))
fig = [m for m in ex['meshes'] if m['name'] == 'figure'][0]
P = np.array(fig['pos']).reshape(-1, 3); T = np.array(fig['idx']).reshape(-1, 3)
t = time.time(); body = Body(P, T); log(f'body sections in {time.time() - t:.1f}s')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene; scene.render.fps = 24

# collision body: the figure and the shoes
parts = [m for m in ex['meshes'] if m['parent'] in ('figure', 'figure-extras')]
vs, fs, off = [], [], 0
for m in parts:
    pp = np.array(m['pos']).reshape(-1, 3); ii = np.array(m['idx']).reshape(-1, 3)
    vs += [B(q) for q in pp]; fs += (ii + off).tolist(); off += len(pp)
me = bpy.data.meshes.new('body'); me.from_pydata(vs, [], fs); me.update()
bodyob = bpy.data.objects.new('body', me); scene.collection.objects.link(bodyob)
bm = bmesh.new(); bm.from_mesh(me); bm.normal_update(); BVH = BVHTree.FromBMesh(bm)

if GARMENT == 'trousers': G = lowers.trousers(ex, body, SPACING)
elif GARMENT == 'skirt': G = lowers.skirt(ex, body, SPACING, True)
elif GARMENT == 'mini': G = lowers.skirt(ex, body, SPACING, False)
elif GARMENT.startswith('sleeve-'): G = sleeves.sleeve(ex, body, GARMENT[7:], SPACING, BVH, B, U)
else: raise SystemExit(f'unknown garment {GARMENT}')
t = time.time()
G.build(mathutils.geometry.delaunay_2d_cdt)
log(f'{GARMENT}: {len(G.X3)} verts, {len(G.tris)} tris, {len(G.sew_pairs)} sewing springs, {len(G.merge_pairs)} merges, built in {time.time() - t:.1f}s')

X = G.X3.copy(); R = G.R3.copy()
if G.meta.get('crease_line') is not None:          # the pressed crease: vertices on the front leg's crease line
    from garment import dist_to_poly_open
    cp = G.meta['crease_panel']; cl = np.array(G.meta['crease_line'], float); ids = []
    for v, q in enumerate(cp.pts):
        if dist_to_poly_open(cl, q) < 1e-3: ids += [G.base[(cp.name, 1)] + v, G.base[(cp.name, -1)] + v]
    G.meta['crease_ids'] = ids; log(f'crease: {len(ids)} vertices')
if G.meta.get('waist'):
    wt = lowers.waist_targets(G)
    for v, q in wt.items(): X[v] = q
    log(f"waist: {len(wt)} vertices on the closed waist seam {G.meta['waistInfo']}")
# keep the start shape outside the figure: anything inside or closer than 0.5 cm goes to 0.7 cm out
pushed = 0
for i in range(len(X)):
    loc, nrm, idx, dist = BVH.find_nearest(B(X[i]), 0.2)
    if loc is None: continue
    sd = (B(X[i]) - loc).dot(nrm)
    if sd < 0.5 * S:
        X[i] = U(loc + nrm * (0.7 * S)); pushed += 1
log(f'start shape: {pushed} vertices pushed out of the figure')

# merge (fold lines): union-find
par = list(range(len(X)))
def f(i):
    while par[i] != i: par[i] = par[par[i]]; i = par[i]
    return i
for a, b in G.merge_pairs:
    ra, rb = f(a), f(b)
    if ra != rb: par[rb] = ra
roots = sorted(set(f(i) for i in range(len(X))))
newid = {r: k for k, r in enumerate(roots)}
mp = np.array([newid[f(i)] for i in range(len(X))])
Xn = np.zeros((len(roots), 3)); Rn = np.zeros((len(roots), 3)); cnt = np.zeros(len(roots))
for i in range(len(X)): Xn[mp[i]] += X[i]; Rn[mp[i]] += R[i]; cnt[mp[i]] += 1
Xn /= cnt[:, None]; Rn /= cnt[:, None]
tris = mp[G.tris]
tris = tris[(tris[:, 0] != tris[:, 1]) & (tris[:, 1] != tris[:, 2]) & (tris[:, 0] != tris[:, 2])]
sew = sorted(set(tuple(sorted((mp[a], mp[b]))) for a, b in G.sew_pairs if mp[a] != mp[b]))

pins = set()
for pname, seg in G.meta.get('pin', []):
    for v in G.seg_vertices(pname, seg): pins.add(int(mp[v]))
for v in G.meta.get('pin_ids', []): pins.add(int(mp[v]))

def push_out(Xa, clear=0.45):
    Xa = Xa.copy()
    for i in range(len(Xa)):
        if i in pins: continue
        loc, nrm, idx, dist = BVH.find_nearest(B(Xa[i]), 0.03)
        if loc is None: continue
        sd = (B(Xa[i]) - loc).dot(nrm)
        if sd < clear * S: Xa[i] = U(loc + nrm * (clear * S))
    return Xa
from garment import relax
Xstart = Xn.copy()
Xn = relax(Xn, Rn, tris, sew, pins, push_out, iters=int(FAB.get('relax', 300)), log=log)
me = bpy.data.meshes.new(NAME)
me.from_pydata([B(q) for q in Xn], [list(e) for e in sew], tris.tolist()); me.update()
cl_ob = bpy.data.objects.new(NAME, me); scene.collection.objects.link(cl_ob)
cl_ob.shape_key_add(name='Basis')
kr = cl_ob.shape_key_add(name='rest')
for k, q in enumerate(Rn): kr.data[k].co = Vector((q[0] * S, q[1] * S, q[2] * S))
kr.value = 0.0

vg = cl_ob.vertex_groups.new(name='pin')
if pins: vg.add(sorted(pins), 1.0, 'REPLACE')
log(f'pins: {len(pins)}')

from garment import near_seg_vertices
stiff = set()
for pname, seg, dist in ([] if FAB.get('noStiff') else G.meta.get('stiff', [])):
    for v in near_seg_vertices(G, pname, seg, dist): stiff.add(int(mp[v]))
vgs = cl_ob.vertex_groups.new(name='stiff')
if stiff: vgs.add(sorted(stiff), 1.0, 'REPLACE')
log(f'stiff (hem facings, waistband): {len(stiff)} vertices')

# collision
bodyob.modifiers.new('Collision', 'COLLISION')
c = bodyob.collision
c.thickness_outer = FAB.get('bodyThick', 0.25) * S; c.thickness_inner = 0.5 * S
c.cloth_friction = FAB.get('bodyFriction', 1.5); c.damping = 0.5; c.use_culling = True

cm = cl_ob.modifiers.new('Cloth', 'CLOTH'); cs = cm.settings; cc = cm.collision_settings
cs.rest_shape_key = kr
cs.quality = FAB.get('quality', 10)
cs.mass = FAB.get('mass', 0.35)
cs.air_damping = FAB.get('air', 1.0)
cs.bending_model = 'ANGULAR'
cs.tension_stiffness = FAB.get('tension', 40); cs.compression_stiffness = FAB.get('compression', 40)
cs.shear_stiffness = FAB.get('shear', 15); cs.bending_stiffness = FAB.get('bending', 2.0)
cs.tension_damping = 5; cs.compression_damping = 5; cs.shear_damping = 5; cs.bending_damping = 0.5
cs.use_sewing_springs = True; cs.sewing_force_max = FAB.get('sew', 6.0)
cs.vertex_group_mass = 'pin'; cs.pin_stiffness = FAB.get('pin', 1.0)
cs.vertex_group_bending = 'stiff'; cs.bending_stiffness_max = FAB.get('bendingMax', cs.bending_stiffness * 1.5)
cs.use_internal_springs = False
cc.collision_quality = FAB.get('collQuality', 3)
cc.distance_min = FAB.get('collDist', 0.25) * S
cc.use_self_collision = FAB.get('self', True)
cc.self_distance_min = FAB.get('selfDist', 0.2) * S
cc.self_friction = FAB.get('selfFriction', 1.0); cc.friction = FAB.get('friction', 1.5)
cm.point_cache.frame_start = 1; cm.point_cache.frame_end = FRAMES
scene.frame_start = 1; scene.frame_end = FRAMES
# gravity off while the seams close, then on
scene.use_gravity = True
GF = int(FAB.get('gravityFrom', 0))
if GF:
    scene.gravity = (0, 0, 0); scene.keyframe_insert('gravity', frame=1)
    scene.gravity = (0, 0, 0); scene.keyframe_insert('gravity', frame=GF)
    scene.gravity = (0, 0, -9.81); scene.keyframe_insert('gravity', frame=GF + 10)

SH = float(FAB.get('shrink', 0.0))
if SH:
    cs.shrink_min = SH; cs.keyframe_insert('shrink_min', frame=1)
    cs.shrink_min = SH; cs.keyframe_insert('shrink_min', frame=int(FAB.get('shrinkHold', 15)))
    cs.shrink_min = 0.0; cs.keyframe_insert('shrink_min', frame=int(FAB.get('shrinkEnd', 45)))
ts = time.time(); snaps = {}
for fr in range(1, FRAMES + 1):
    scene.frame_set(fr)
    if fr % 15 == 0 or fr == FRAMES:
        dg = bpy.context.evaluated_depsgraph_get(); ev = cl_ob.evaluated_get(dg)
        co = np.array([U(v.co) for v in ev.data.vertices])
        gap = max((np.linalg.norm(co[a] - co[b]) for a, b in sew), default=0.0)
        log(f'frame {fr}/{FRAMES}: widest seam gap {gap:.2f} cm, y range {co[:,1].min():.1f}..{co[:,1].max():.1f}')
        snaps[fr] = co
log(f'sim {time.time() - ts:.1f}s')
co = snaps[FRAMES]
# inside-figure check
inside = 0; mind = 99; worst = None
for q in co:
    loc, nrm, idx, dist = BVH.find_nearest(B(q), 0.1)
    if loc is None: continue
    sd = (B(q) - loc).dot(nrm) / S
    if sd < mind: mind = sd; worst = q.round(1).tolist()
    if sd < 0: inside += 1
log(f'clearance: {inside} vertices inside the figure, worst {mind:.2f} cm at {worst}')
# stretch against the rest (flat pattern) lengths
E = set()
for t3 in tris:
    for a, b in ((t3[0], t3[1]), (t3[1], t3[2]), (t3[2], t3[0])): E.add((min(a, b), max(a, b)))
E = np.array(sorted(E))
rl = np.linalg.norm(Rn[E[:, 0]] - Rn[E[:, 1]], axis=1); fl = np.linalg.norm(co[E[:, 0]] - co[E[:, 1]], axis=1)
ratio = np.sort(fl / np.maximum(rl, 1e-6))
stats = {'verts': int(len(co)), 'tris': int(len(tris)), 'sew': len(sew), 'pins': len(pins), 'inside': inside, 'worstAt': worst, 'minClearanceCm': round(float(mind), 2),
         'stretch': {'p05': round(float(ratio[len(ratio) // 20]), 3), 'p50': round(float(ratio[len(ratio) // 2]), 3), 'p95': round(float(ratio[len(ratio) * 19 // 20]), 3)},
         'widestSeamGapCm': round(float(max((np.linalg.norm(co[a] - co[b]) for a, b in sew), default=0)), 2), 'frames': FRAMES, 'fab': FAB, 'spacing': SPACING,
         'seconds': round(time.time() - T0, 1)}
log(json.dumps(stats))
flags = np.zeros(len(co), np.int32)
for v in G.meta.get('crease_ids', []): flags[mp[v]] |= 1
np.savez_compressed(os.path.join(OUT, f'{NAME}.npz'), pos=co, start=Xstart, relaxed=Xn, rest=Rn, tris=tris, sew=np.array(sew, dtype=np.int64).reshape(-1, 2), flags=flags,
                    stats=json.dumps(stats))
log('wrote', os.path.join(OUT, f'{NAME}.npz'))
