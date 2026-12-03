# Offline cloth drape of the hero's detachable wrap extension (Blender 5.3 as a Python module).
#
# run: /home/user/hackathon-ideas/scratch/bpy-venv/bin/python drape_wrap.py <config.json>
#
# What it does
#   1. Loads the studio's own display mannequin and skirt base (OBJ written by export-body.mjs,
#      studio body coordinates: cm, Y up, facing +Z, x > 0 = wearer's left) into Blender
#      (metres, Z up: blender (X, Y, Z) = (x, -z, y) / 100). glTF export maps it back to Y up.
#   2. Finds the zip line on the skirt base: a tilted ring, lowest at the clasp hip and highest at
#      the opposite side just under the waist (ray-cast onto the base surface, 2.5 mm proud).
#   3. Builds the wrap panel as its flat pattern wrapped on a loose vertical cylinder round the
#      figure (a cylinder is developable, so the starting shape IS the cut pattern, undistorted):
#      a curved strip whose top edge is the zip edge plus the gathering fullness, both ends
#      meeting at the clasp. UV = pattern coordinates (u along the top edge, v down).
#   4. Pins the top edge (vertex group) and, over the first frames, slides every top-edge vertex
#      onto its place on the zip line via a shape key. The cloth's extra top length is gathered
#      into the zip next to the clasp ("shortening the edge between pins toward a clasp point").
#   5. Simulates gravity, collision with the body and the skirt base, self collision; applies,
#      cleans, decimates and exports a GLB plus QA numbers (penetration, touch, bridging).
import bpy, bmesh, json, math, os, sys, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree

T0 = time.time()
cfg = json.load(open(sys.argv[-1]))
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..'))
tag = cfg['body']
name = cfg['name']
OUTD = os.path.join(ROOT, 'glb'); os.makedirs(OUTD, exist_ok=True)
os.makedirs(os.path.join(ROOT, 'pattern'), exist_ok=True)
LOGD = os.path.join(ROOT, 'logs'); os.makedirs(LOGD, exist_ok=True)
info = json.load(open(os.path.join(ROOT, 'mesh', f'info-{tag}.json')))
prof = info['profile']
S = 0.01  # cm -> m

def log(*a):
    print(f'[{time.time() - T0:7.1f}s]', *a, flush=True)

# --- scene -------------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
FPS = 24
scene.render.fps = FPS

def b(x, y, z):
    """studio cm (Y up) -> blender m (Z up)"""
    return Vector((x * S, -z * S, y * S))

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

body = load_obj(os.path.join(ROOT, 'mesh', f'mannequin-{tag}.obj'), 'body')
base = load_obj(os.path.join(ROOT, 'mesh', f'skirt-base-{tag}.obj'), 'skirt_base')
# drop the head/arms from the collider? keep everything: the hands hang near the hip.
for ob, th, fr in ((body, cfg.get('bodyThick', 0.25), cfg.get('bodyFriction', 5.0)), (base, cfg.get('baseThick', 0.2), cfg.get('baseFriction', 5.0))):
    m = ob.modifiers.new('Collision', 'COLLISION')
    cs = ob.collision
    cs.thickness_outer = th * S
    cs.thickness_inner = 0.2 * S
    cs.cloth_friction = fr
    cs.damping = 0.5
    cs.use_culling = True  # cloth only collides with the outside of the base shell

def bvh_of(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    bm.normal_update()
    t = BVHTree.FromBMesh(bm); return t, bm

base_bvh, base_bm = bvh_of(base)
body_bvh, body_bm = bvh_of(body)

# --- zip line ----------------------------------------------------------------------------
side = cfg['gather']               # 'left' | 'right' (wearer's)
th_c = math.radians(cfg.get('claspDeg', 22.0))  # clasp angle from the side seam towards CF
TH_C = th_c if side == 'left' else math.pi - th_c   # studio angle: x = r cos a, z = r sin a
y_low = cfg['zipLowY'] if 'zipLowY' in cfg else prof['hipY'] - 3.0     # at the clasp
y_high = cfg['zipHighY'] if 'zipHighY' in cfg else prof['waistY'] - 4.0  # opposite side
ymid, A = (y_low + y_high) / 2, (y_high - y_low) / 2
# direction round the body from the clasp: towards CF first (front), back to the clasp via CB
dirn = 1.0 if side == 'left' else -1.0   # left: angle increases from ~0 to 90 (CF); right: decreases from ~180 to 90

def zip_y(a):
    return ymid - A * math.cos(a - TH_C)

def base_point(a, y, proud=0.25):
    o = b(0, y, 0); d = Vector((math.cos(a), -math.sin(a), 0.0))
    # cast from outside inwards so the outer surface is hit
    hit = base_bvh.ray_cast(o + d * 0.6, -d, 0.7)
    if hit[0] is None:
        raise RuntimeError(f'zip ray missed the base at a={math.degrees(a):.1f} y={y:.1f}')
    return hit[0] + d * proud * S

NZ = 720
zip_pts = []
for k in range(NZ + 1):
    a = TH_C + dirn * (2 * math.pi) * k / NZ
    zip_pts.append(base_point(a, zip_y(a)))
zs = [0.0]
for k in range(1, len(zip_pts)):
    zs.append(zs[-1] + (zip_pts[k] - zip_pts[k - 1]).length / S)
Z = zs[-1]   # zip length, cm
log(f'zip line: clasp {side} at {math.degrees(TH_C):.0f} deg, y {y_low:.1f} -> {y_high:.1f}, length {Z:.1f} cm')

def zip_at(s):
    s = max(0.0, min(Z, s))
    lo, hi = 0, len(zs) - 1
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if zs[mid] <= s: lo = mid
        else: hi = mid
    t = (s - zs[lo]) / max(1e-9, zs[hi] - zs[lo])
    return zip_pts[lo].lerp(zip_pts[hi], t)

# --- gather mapping: cloth top-edge length u -> zip length s ------------------------------
F = cfg['fullness']           # extra cloth (cm) gathered into the zip next to the clasp
W = cfg.get('gatherWidth', 12.0)  # e-folding length (cm of zip) of the gathering either side
split = cfg.get('frontShare', 0.5)  # share of the fullness on the front side of the clasp
def wt(s):
    return split * math.exp(-s / W) + (1 - split) * math.exp(-(Z - s) / W)
NS = 4000
cum = [0.0]
for k in range(1, NS + 1):
    s0, s1 = Z * (k - 1) / NS, Z * k / NS
    cum.append(cum[-1] + 0.5 * (wt(s0) + wt(s1)) * (s1 - s0))
U_of_s = [Z * k / NS + F * cum[k] / cum[-1] for k in range(NS + 1)]
UTOP = U_of_s[-1]   # = Z + F
def s_of_u(u):
    lo, hi = 0, NS
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if U_of_s[mid] <= u: lo = mid
        else: hi = mid
    t = (u - U_of_s[lo]) / max(1e-9, U_of_s[hi] - U_of_s[lo])
    return Z * (lo + t) / NS

# --- the pattern on a loose cylinder ------------------------------------------------------
res = cfg.get('res', 1.25)                 # cm between cloth vertices
asp = 0.8
P = UTOP - cfg.get('topSlack', 1.0)        # horizontal perimeter of the rest cylinder (cm)
# ellipse semi-axes for perimeter P
def ell_perim(a, bb):
    return math.pi * (3 * (a + bb) - math.sqrt((3 * a + bb) * (a + 3 * bb)))
ra = P / (2 * math.pi) / 0.9
for _ in range(60):
    ra *= P / ell_perim(ra, ra * asp)
rb = ra * asp
cz = cfg.get('cylZ', -1.0)   # cylinder centre (cm, studio z): a little behind, the seat is fuller
nu = max(24, int(round(UTOP / res)))
# hem: drop below the top edge, as a function of the angle from the clasp (0 at the clasp)
L_cl = cfg['lenAtClasp']     # cm, at the clasp (the cascade ends)
L_op = cfg['lenOpposite']    # cm, at the opposite side
L_fr = cfg.get('lenFront', 0.5 * (L_cl + L_op))
def drop_at(f):
    # f in [0,1]: fraction round from the clasp (front first). smooth: clasp -> front -> opposite -> back -> clasp
    a = 2 * math.pi * f
    c = 0.5 * (1 - math.cos(a))           # 0 at the clasp, 1 opposite
    base_len = L_cl + (L_op - L_cl) * c
    # the front quarter can run longer/shorter than the mean (the overlap side)
    bump = (L_fr - 0.5 * (L_cl + L_op)) * math.sin(a) ** 2 * (1 if math.sin(a) > 0 else 0)
    return base_len + bump
nv = max(12, int(round(max(L_cl, L_op, L_fr) * 1.1 / res)))
verts, faces, uvs_v, top_idx = [], [], [], []
ang_at = []
for i in range(nu + 1):
    f = i / nu
    a = TH_C + dirn * 2 * math.pi * f
    # rest cylinder point at this angle (studio xz)
    ytop = zip_y(a) + cfg.get('restLift', 1.5)
    L = drop_at(f)
    flare = math.radians(cfg.get('flareDeg', 0.0))
    if flare > 0:
        # a circular cone (developable: its flat pattern is an annular sector with a curved top edge)
        R0 = P / (2 * math.pi); rt = R0 + (ymid - ytop) * math.tan(flare)
        for j in range(nv + 1):
            t = j / nv; sl = t * L
            rr = rt + sl * math.sin(flare)
            verts.append(b(rr * math.cos(a), ytop - sl * math.cos(flare), cz + rr * math.sin(a)))
            uvs_v.append((f, 1 - t))
    else:
        x = ra * math.cos(a); z = cz + rb * math.sin(a)
        for j in range(nv + 1):
            t = j / nv
            verts.append(b(x, ytop - t * L, z))
            uvs_v.append((f, 1 - t))
    ang_at.append(a)
for i in range(nu):
    for j in range(nv):
        a0 = i * (nv + 1) + j; a1 = (i + 1) * (nv + 1) + j
        # outward-facing winding (front face = side 1, the outside) whichever way the panel runs round
        faces.append([a0, a1, a1 + 1, a0 + 1] if dirn > 0 else [a0, a0 + 1, a1 + 1, a1])
me = bpy.data.meshes.new('wrap'); me.from_pydata(verts, [], faces); me.update()
uvl = me.uv_layers.new(name='pattern')
for poly in me.polygons:
    for li in poly.loop_indices:
        uvl.data[li].uv = uvs_v[me.loops[li].vertex_index]
wrap = bpy.data.objects.new('wrap', me); scene.collection.objects.link(wrap)
log(f'panel: top edge {UTOP:.1f} cm cut (zip {Z:.1f} + fullness {F:.1f}), {nu + 1} x {nv + 1} = {len(verts)} verts, rest ellipse {2*ra:.1f} x {2*rb:.1f} cm')

# pattern outline numbers (true top-edge length on the rest cylinder)
top_rest = [verts[i * (nv + 1)] for i in range(nu + 1)]
top_len = sum((top_rest[i + 1] - top_rest[i]).length for i in range(nu)) / S

# --- pin group + shape key that slides the top edge onto the zip --------------------------
vg = wrap.vertex_groups.new(name='pin')
pin_rows = cfg.get('pinRows', 1)
for i in range(nu + 1):
    for j in range(pin_rows):
        vg.add([i * (nv + 1) + j], 1.0, 'REPLACE')
wrap.shape_key_add(name='Basis')
key = wrap.shape_key_add(name='zip')
overlap_out = cfg.get('overlapOut', 0.5)
cum_u = [0.0]
for i in range(1, nu + 1):
    cum_u.append(cum_u[-1] + (top_rest[i] - top_rest[i - 1]).length / S)
scale_u = UTOP / cum_u[-1]
for i in range(nu + 1):
    u = cum_u[i] * scale_u
    s = s_of_u(u)
    p = zip_at(s)
    # the end of the panel that comes back to the clasp from the back laps under; the front
    # start laps over: push the last few cm (cloth) of the back end in, the front start out
    a = ang_at[i]
    out = Vector((math.cos(a), -math.sin(a), 0))
    if u < cfg.get('lapCm', 6.0):
        p = p + out * overlap_out * S * (1 - u / cfg.get('lapCm', 6.0))
    for j in range(pin_rows):
        vi = i * (nv + 1) + j
        key.data[vi].co = p + Vector((0, 0, -j * res * S * 0.35))
# pick-up: points on the front free edge (the wrap edge that starts at the clasp) are lifted and
# held at the clasp too, so the cloth below is pulled up and across to the hip (a swag): the
# clasp then holds both the gathered zip end and this lifted fold.
pick = cfg.get('pickup')   # {"depthCm": 20, "spanCm": 3, "outCm": 1.0, "upCm": 0}
pick_ids = []
if pick:
    clasp = zip_at(0.0)
    a_c = TH_C; out_c = Vector((math.cos(a_c), -math.sin(a_c), 0))
    for i in range(0, max(1, int(round(pick.get('widthCm', 1.0) / res))) ):
        L_i = drop_at(i / nu)
        for j in range(nv + 1):
            dcm = j / nv * L_i
            if abs(dcm - pick['depthCm']) <= pick.get('spanCm', 2.0) / 2 + 1e-6:
                vi = i * (nv + 1) + j
                vg.add([vi], 1.0, 'REPLACE')
                key.data[vi].co = clasp + out_c * pick.get('outCm', 1.0) * S + Vector((0, 0, (pick.get('upCm', 0) - 0.4 * (dcm - pick['depthCm'])) * S)) + Vector((0, 0, -i * 0.3 * S))
                pick_ids.append(vi)
    log(f'pick-up: {len(pick_ids)} free-edge vertices at {pick["depthCm"]} cm below the top lifted to the clasp')

# --- flat pattern (exact unrolling of the rest cone / cylinder) as SVG -----------------------
def flat_xy(vi):
    v = verts[vi]; x, y, z = v.x / S, v.z / S, -v.y / S
    flare = math.radians(cfg.get('flareDeg', 0.0))
    i = vi // (nv + 1)
    phi = 2 * math.pi * i / nu           # angle round from the clasp
    if flare > 0:
        R0 = P / (2 * math.pi)
        y_apex = ymid + R0 / math.tan(flare)
        rho = math.hypot(math.hypot(x, z - cz), y_apex - y)   # slant distance from the apex
        psi = phi * math.sin(flare)
        return rho * math.sin(psi), rho * math.cos(psi)
    # cylinder: horizontal arc length, height
    return P * i / nu, y
def write_pattern_svg(path):
    top = [flat_xy(i * (nv + 1)) for i in range(nu + 1)]
    hem = [flat_xy(i * (nv + 1) + nv) for i in range(nu + 1)]
    pts = top + hem[::-1]
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    x0, y0 = min(xs) - 6, min(ys) - 6; Wd, Hd = max(xs) - x0 + 6, max(ys) - y0 + 14
    sc = 4.0
    T = lambda p: f"{(p[0]-x0)*sc:.1f},{(p[1]-y0)*sc:.1f}"
    o = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{Wd*sc:.0f}" height="{Hd*sc:.0f}" viewBox="0 0 {Wd*sc:.0f} {Hd*sc:.0f}" font-family="sans-serif" font-size="11">',
         f'<rect width="100%" height="100%" fill="#f4f0e8"/>',
         f'<polygon points="{" ".join(T(p) for p in pts)}" fill="#dcd8d0" stroke="#222" stroke-width="1.5"/>']
    # zip notches: every 10 cm of ZIP, where that falls on the cut top edge (closer = less gather)
    for zc in range(0, int(Z) + 1, 10):
        u = U_of_s[min(NS, int(round(zc / Z * NS)))]
        i = min(nu, int(round(u / UTOP * nu)))
        p = top[i]; q = flat_xy(i * (nv + 1) + 2)
        o.append(f'<line x1="{T(p).split(",")[0]}" y1="{T(p).split(",")[1]}" x2="{T(q).split(",")[0]}" y2="{T(q).split(",")[1]}" stroke="#b03a2e" stroke-width="1.2"/>')
    # pick-up mark
    for vi in pick_ids[:1]:
        p = flat_xy(vi); X, Y = T(p).split(",")
        o.append(f'<circle cx="{X}" cy="{Y}" r="5" fill="none" stroke="#1f5fa8" stroke-width="2"/><text x="{float(X)+8}" y="{float(Y)+4}" fill="#1f5fa8">pick-up to clasp</text>')
    # grain line: through the panel opposite the clasp
    i = nu // 2; a, bq = flat_xy(i * (nv + 1) + 3), flat_xy(i * (nv + 1) + nv - 3)
    o.append(f'<line x1="{T(a).split(",")[0]}" y1="{T(a).split(",")[1]}" x2="{T(bq).split(",")[0]}" y2="{T(bq).split(",")[1]}" stroke="#444" stroke-dasharray="6 4"/>')
    ta = top[0]; tb = top[-1]
    o.append(f'<text x="{T(ta).split(",")[0]}" y="{float(T(ta).split(",")[1])-8}">clasp end (front, laps over)</text>')
    o.append(f'<text x="{float(T(tb).split(",")[0])-150}" y="{float(T(tb).split(",")[1])-8}">clasp end (back, laps under)</text>')
    o.append(f'<text x="12" y="{Hd*sc-10:.0f}">{name}: cut top edge {top_len:.1f} cm onto a {Z:.1f} cm zip (fullness {top_len - Z:.1f} cm, gathered into the zip either side of the clasp; red notches = every 10 cm of zip). Flare {cfg.get("flareDeg",0)} deg. Lengths {L_cl}/{L_fr}/{L_op} cm (clasp/front/opposite). Seam allowances not included.</text>')
    o.append('</svg>')
    open(path, 'w').write("\n".join(o))
    log('pattern svg', path)

F0, F1 = 1, cfg.get('gatherFrames', 30)
key.value = 0.0; key.keyframe_insert('value', frame=F0)
key.value = 1.0; key.keyframe_insert('value', frame=F1)
# a smooth ease (default bezier) is fine

write_pattern_svg(os.path.join(ROOT, 'pattern', f'{name}.svg'))
if cfg.get('patternOnly'):
    sys.exit(0)
# --- cloth -------------------------------------------------------------------------------
cl = wrap.modifiers.new('Cloth', 'CLOTH')
st = cl.settings; cs = cl.collision_settings
fab = cfg.get('fabric', {})
st.quality = fab.get('quality', 10)
st.mass = fab.get('mass', 0.25)            # kg/m^2 ... blender's vertex mass is in kg (per vertex)
st.air_damping = fab.get('air', 1.5)
st.bending_model = 'ANGULAR'
st.tension_stiffness = fab.get('tension', 20)
st.compression_stiffness = fab.get('compression', 20)
st.shear_stiffness = fab.get('shear', 8)
st.bending_stiffness = fab.get('bending', 0.15)
st.tension_damping = fab.get('tensionDamp', 5)
st.compression_damping = fab.get('compressionDamp', 5)
st.shear_damping = fab.get('shearDamp', 5)
st.bending_damping = fab.get('bendDamp', 0.5)
st.vertex_group_mass = 'pin'
st.pin_stiffness = fab.get('pin', 5.0)
st.gravity = (0, 0, -9.81)
cs.collision_quality = fab.get('collQuality', 4)
cs.distance_min = fab.get('collDist', 0.25) * S
cs.use_self_collision = True
cs.self_distance_min = fab.get('selfDist', 0.2) * S
cs.self_friction = 5
cs.friction = 5
cs.impulse_clamp = 0.0
NF = cfg.get('frames', 100)
pc = cl.point_cache
pc.frame_start = 1; pc.frame_end = NF
scene.frame_start = 1; scene.frame_end = NF
# vertex mass: blender's cloth 'mass' is per vertex (kg). Convert from fabric areal mass:
area = 0.0
for poly in me.polygons:
    area += poly.area
gsm = fab.get('gsm', 110)  # g/m^2 (silk satin 80-130)
st.mass = fab['massKg'] if 'massKg' in fab else (gsm / 1000.0) * area / len(verts) * fab.get('massScale', 1.0)
log(f'cloth: area {area:.3f} m2, {gsm} g/m2 -> {st.mass*1000:.3f} g per vertex; tension {st.tension_stiffness} bend {st.bending_stiffness}')

# --- simulate ------------------------------------------------------------------------------
tsim = time.time()
for f in range(1, NF + 1):
    scene.frame_set(f)
    if f % 10 == 0 or f == 1:
        log(f'frame {f}/{NF}')
sim_s = time.time() - tsim
log(f'simulated {NF} frames in {sim_s:.1f} s ({sim_s / NF:.2f} s/frame)')

# --- apply ---------------------------------------------------------------------------------
dg = bpy.context.evaluated_depsgraph_get()
ev = wrap.evaluated_get(dg)
me2 = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg)
res_ob = bpy.data.objects.new(f'wrap_{name}', me2); scene.collection.objects.link(res_ob)
# remove shape keys from the copy if any
if res_ob.data.shape_keys:
    res_ob.shape_key_clear()
for ob in (wrap,):
    ob.hide_set(True)

# --- QA: penetration / touch / bridging --------------------------------------------------
BASE_Y0 = min(v.co.z for v in base_bm.verts) / S
BASE_Y1 = max(v.co.z for v in base_bm.verts) / S
def base_radius(x, y):
    # outer radius of the skirt base at this height, along the horizontal ray through (x, y)
    d = Vector((x, y, 0.0));
    if d.length < 1e-9: return None
    d.normalize()
    return d
def qa(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table()
    out = {'verts': len(bm.verts)}
    # body: signed distance to the closed mannequin (nearest point + its normal)
    inside = touch = 0; dmin = 1e9; bridge = 0
    for v in bm.verts:
        loc, nrm, idx, dist = body_bvh.find_nearest(v.co, 0.5)
        if loc is None: continue
        d = dist / S * (1 if (v.co - loc).dot(nrm) >= 0 else -1)
        if d < -0.05: inside += 1
        if d < 0.8: touch += 1
        if d > 6.0: bridge += 1
        dmin = min(dmin, d)
    out['body'] = {'inside': inside, 'within8mm': touch, 'over6cm': bridge, 'minDistCm': round(dmin, 2)}
    # base: radial test inside the base's height range: is the cloth vertex inside the base shell?
    inside = touch = n = 0; dmin = 1e9
    for v in bm.verts:
        y = v.co.z / S
        if y < BASE_Y0 + 0.3 or y > BASE_Y1 - 0.3: continue
        h = Vector((v.co.x, v.co.y, 0.0)); r = h.length
        if r < 1e-6: continue
        dd = h / r
        o = Vector((0, 0, v.co.z))
        hit = base_bvh.ray_cast(o + dd * 0.6, -dd, 0.7)
        if hit[0] is None: continue
        rb_ = (Vector((hit[0].x, hit[0].y, 0))).length
        d = (r - rb_) / S
        n += 1
        if d < -0.1: inside += 1
        if d < 0.8: touch += 1
        dmin = min(dmin, d)
    out['base'] = {'checked': n, 'inside': inside, 'within8mm': touch, 'minDistCm': round(dmin, 2) if n else None}
    ys = [v.co.z / S for v in bm.verts]
    out['yMin'] = round(min(ys), 1); out['yMax'] = round(max(ys), 1)
    prof_rows = {}
    for yy in (85, 75, 65, 55, 45, 35):
        xs = [v.co.x / S for v in bm.verts if abs(v.co.z / S - yy) < 1.0]
        zz = [-v.co.y / S for v in bm.verts if abs(v.co.z / S - yy) < 1.0]
        if xs:
            prof_rows[yy] = {'x': [round(min(xs), 1), round(max(xs), 1)], 'z': [round(min(zz), 1), round(max(zz), 1)]}
    out['widths'] = prof_rows
    bm.free()
    return out

q_raw = qa(res_ob)
_rest = [v.co.copy() for v in me.vertices]
_fin = [v.co.copy() for v in me2.vertices]
_r = sorted(((_fin[e.vertices[0]] - _fin[e.vertices[1]]).length / max(1e-9, (_rest[e.vertices[0]] - _rest[e.vertices[1]]).length)) for e in me.edges)
q_raw['edgeStretch'] = {'p05': round(_r[len(_r)//20], 3), 'median': round(_r[len(_r)//2], 3), 'p95': round(_r[len(_r)*19//20], 3), 'max': round(_r[-1], 3)}
log('QA raw', json.dumps(q_raw))

# --- clean + decimate + export -------------------------------------------------------------
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active = res_ob
res_ob.select_set(True)
# a light smooth pass (corrective smooth keeps folds; plain smooth 1 iteration of factor .3)
sm = res_ob.modifiers.new('Smooth', 'SMOOTH'); sm.factor = cfg.get('smooth', 0.35); sm.iterations = cfg.get('smoothIter', 1)
bpy.ops.object.modifier_apply(modifier='Smooth')
raw_obj = os.path.join(OUTD, f'{name}-raw.obj')
for ob in scene.objects:
    ob.select_set(ob is res_ob)
bpy.ops.wm.obj_export(filepath=raw_obj, export_selected_objects=True, export_materials=False,
                      export_uv=True, export_normals=True, forward_axis='NEGATIVE_Z', up_axis='Y')
# triangulate, decimate
dec_ratio = cfg.get('decimate', 0.55)
tr = res_ob.modifiers.new('Tri', 'TRIANGULATE')
bpy.ops.object.modifier_apply(modifier='Tri')
ntri0 = len(res_ob.data.polygons)
dm = res_ob.modifiers.new('Dec', 'DECIMATE'); dm.decimate_type = 'COLLAPSE'; dm.ratio = dec_ratio
dm.use_collapse_triangulate = True
bpy.ops.object.modifier_apply(modifier='Dec')
ntri1 = len(res_ob.data.polygons)
for p in res_ob.data.polygons:
    p.use_smooth = True
q_dec = qa(res_ob)
log(f'decimated {ntri0} -> {ntri1} tris', json.dumps(q_dec['body']), json.dumps(q_dec['base']))
glb = os.path.join(OUTD, f'{name}.glb')
for ob in scene.objects:
    ob.select_set(ob is res_ob)
bpy.ops.export_scene.gltf(
    filepath=glb, export_format='GLB', use_selection=True,
    export_normals=True, export_texcoords=True, export_materials='NONE',
    export_yup=True, export_apply=True, export_animations=False, export_skins=False,
    export_morph=False)

rep = {
    'name': name, 'body': tag, 'bodyInfo': info['body'], 'profile': prof, 'config': cfg,
    'zip': {'lengthCm': round(Z, 2), 'claspDeg': round(math.degrees(TH_C), 1), 'lowY': round(y_low, 2), 'highY': round(y_high, 2),
            'points': [[round(p.x / S, 2), round(p.z / S, 2), round(-p.y / S, 2)] for p in zip_pts[::6]]},
    'pattern': {'topCutCm': round(UTOP, 1), 'topRestCm': round(top_len, 1), 'fullnessActualCm': round(top_len - Z, 1), 'flareDeg': cfg.get('flareDeg', 0), 'fullnessCm': F, 'nu': nu + 1, 'nv': nv + 1,
                'lenAtClaspCm': L_cl, 'lenOppositeCm': L_op, 'lenFrontCm': L_fr, 'areaM2': round(area, 4)},
    'timing': {'simSeconds': round(sim_s, 1), 'frames': NF, 'secondsPerFrame': round(sim_s / NF, 2), 'totalSeconds': round(time.time() - T0, 1)},
    'tris': {'sim': ntri0, 'export': ntri1}, 'glbBytes': os.path.getsize(glb),
    'qaRaw': q_raw, 'qaExport': q_dec,
}
json.dump(rep, open(os.path.join(LOGD, f'{name}.json'), 'w'), indent=1)
log('wrote', glb, os.path.getsize(glb), 'bytes')
