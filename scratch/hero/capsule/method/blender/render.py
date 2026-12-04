# render.py: Cycles renders of a capsule outfit on the proof mannequin, on a warm grey studio sweep.
#   bpy-venv/bin/python render.py scene.json
# scene.json: {"export": "export/O1.json", "studio": [{"mesh": "bodice:cloth", "color": "#E3E0DA"}],
#              "garments": [{"npz": "cache/t7.npz", "color": "#2A2B30", "crease": true}],
#              "views": [0, 35, 90, 180], "out": "renders/O1", "samples": 64, "w": 800, "h": 1200}
import sys, os, json, math, time
import numpy as np
import bpy, bmesh
from mathutils import Vector, Matrix

T0 = time.time()
SC = json.load(open(sys.argv[-1]))
HERE = os.path.dirname(os.path.abspath(__file__))
def P(p): return p if os.path.isabs(p) else os.path.join(HERE, p)
S = 0.01
def B(p): return Vector((p[0] * S, -p[2] * S, p[1] * S))
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'
sc.cycles.samples = int(SC.get('samples', 64)); sc.cycles.use_denoising = True
try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
except Exception: pass
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 2
sc.view_settings.view_transform = 'AgX' if SC.get('agx') else 'Standard'
sc.view_settings.look = 'None'
sc.render.resolution_x = int(SC.get('w', 800)); sc.render.resolution_y = int(SC.get('h', 1200)); sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = srgb('#cfc9bf'); bg.inputs[1].default_value = 0.15

def mesh_obj(name, verts, faces, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    if smooth:
        for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob)
    return ob

def principled(name, color, rough, sheen=0.0, spec=0.5, metal=0.0, coat=0.0, bump=0.0, bump_scale=900.0, sheen_rough=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color; p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if 'Sheen Weight' in p.inputs:
        p.inputs['Sheen Weight'].default_value = sheen; p.inputs['Sheen Roughness'].default_value = sheen_rough
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = spec
    if 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = coat
    if bump > 0:
        tc = nt.nodes.new('ShaderNodeTexCoord'); nz = nt.nodes.new('ShaderNodeTexNoise')
        nz.inputs['Scale'].default_value = bump_scale; nz.inputs['Detail'].default_value = 2.0; nz.inputs['Roughness'].default_value = 0.6
        nt.links.new(tc.outputs['Object'], nz.inputs['Vector'])
        bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.0004
        nt.links.new(nz.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m

def crepe(color):
    # matte wool crepe: soft diffuse, a little sheen at grazing angles, a fine pebbled grain
    return principled('crepe', srgb(color), 0.82, sheen=0.35, spec=0.28, bump=0.06, bump_scale=1400.0, sheen_rough=0.45)

rig = bpy.data.objects.new('rig', None); sc.collection.objects.link(rig)
ex = json.load(open(P(SC['export'])))
mat_fig = principled('figure', srgb(SC.get('figure', '#7E6A5E')), 0.62, sheen=0.15, spec=0.35)
mat_shoe = principled('shoe', srgb('#1d1d20'), 0.32, spec=0.5, coat=0.3)
for m in ex['meshes']:
    if m['parent'] not in ('figure', 'figure-extras'): continue
    pp = np.array(m['pos']).reshape(-1, 3); ii = np.array(m['idx']).reshape(-1, 3)
    ob = mesh_obj(m['name'], [B(q) for q in pp], ii.tolist())
    ob.data.materials.append(mat_fig if m['name'] == 'figure' else mat_shoe)
    ob.parent = rig
    if m['name'] == 'figure':
        mo = ob.modifiers.new('ws', 'WEIGHTED_NORMAL')
for st in SC.get('studio', []):
    m = [q for q in ex['meshes'] if q['name'] == st['mesh']][0]
    pp = np.array(m['pos']).reshape(-1, 3); ii = np.array(m['idx']).reshape(-1, 3)
    ob = mesh_obj(st['mesh'], [B(q) for q in pp], ii.tolist())
    ob.data.materials.append(crepe(st['color'])); ob.parent = rig
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.0005); bm.to_mesh(ob.data); bm.free()
    for p in ob.data.polygons: p.use_smooth = True
for g in SC.get('garments', []):
    z = np.load(P(g['npz']))
    pos = z['pos'].copy(); tris = z['tris']
    for a, b in z['sew']:              # the sewn seams: stitch each pair to one point
        m_ = (pos[a] + pos[b]) / 2; pos[a] = m_; pos[b] = m_
    cpts = []
    if g.get('crease') and 'flags' in z and z['flags'].any():
        # the pressed crease: lift the crease line a little off the leg along the vertex normal, and mark it sharp
        fn = np.cross(pos[tris[:, 1]] - pos[tris[:, 0]], pos[tris[:, 2]] - pos[tris[:, 0]])
        vn = np.zeros_like(pos)
        for k in range(3): np.add.at(vn, tris[:, k], fn)
        vn /= np.linalg.norm(vn, axis=1)[:, None] + 1e-12
        ids = np.where(z['flags'] & 1)[0]
        for i in ids:
            n = vn[i] if vn[i][2] > 0 else -vn[i]          # the crease runs down the front of the leg
            pos[i] = pos[i] + n * float(g['crease'])
        cpts = pos[ids]
    ob = mesh_obj(os.path.basename(g['npz']), [B(q) for q in pos], tris.tolist())
    bm = bmesh.new(); bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=g.get('weld', 0.002) * S)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data); bm.free()
    if len(cpts):
        from mathutils.kdtree import KDTree
        kd = KDTree(len(ob.data.vertices))
        for v in ob.data.vertices: kd.insert(v.co, v.index)
        kd.balance(); fl = set()
        for q in cpts:
            co, idx, d = kd.find(B(q))
            if d < 1e-5: fl.add(idx)
        at = ob.data.attributes.get('crease_edge') or ob.data.attributes.new('crease_edge', 'FLOAT', 'EDGE')
        nset = 0
        for e in ob.data.edges:
            if e.vertices[0] in fl and e.vertices[1] in fl: at.data[e.index].value = float(g.get('creaseSharp', 0.7)); nset += 1
        log('crease edges', nset)
    for p in ob.data.polygons: p.use_smooth = True
    sm = ob.modifiers.new('smooth', 'CORRECTIVE_SMOOTH') if g.get('csmooth') else None
    if sm: sm.factor = 0.5; sm.iterations = int(g.get('csmooth', 4)); sm.use_only_smooth = False; sm.rest_source = 'ORCO'
    if g.get('hemSmooth'):
        # pressed hem: the turned-up hem is a double, pressed layer; the single-layer sim ripples at the
        # free edge, so the bottom band is smoothed (weight fading upward)
        band, its = g['hemSmooth']
        zs = np.array([v.co.z for v in ob.data.vertices]); z0 = zs.min()
        vg = ob.vertex_groups.new(name='hem')
        for v in ob.data.vertices:
            d = (v.co.z - z0) / S
            if d < band: vg.add([v.index], float(min(1.0, 1.4 * (1 - d / band))), 'REPLACE')
        hs = ob.modifiers.new('hem', 'LAPLACIANSMOOTH'); hs.iterations = int(its); hs.lambda_factor = 0.8
        hs.lambda_border = 0.0; hs.use_volume_preserve = True; hs.vertex_group = 'hem'
    if g.get('lsmooth', 0):
        ls = ob.modifiers.new('ls', 'SMOOTH'); ls.factor = 0.5; ls.iterations = int(g['lsmooth'])
    if g.get('thick'):
        sd = ob.modifiers.new('solid', 'SOLIDIFY'); sd.thickness = g['thick'] * S; sd.offset = 1.0; sd.use_even_offset = False
    ss = ob.modifiers.new('subd', 'SUBSURF'); ss.levels = 1; ss.render_levels = int(g.get('subd', 2))
    ob.data.materials.append(crepe(g['color'])); ob.parent = rig

# studio sweep (floor curving into the wall), warm grey
def sweep():
    R = 1.6; W = 8.0; back = 3.2; n = 24
    prof = [(-6.0, 0.0), (back - R, 0.0)]
    for k in range(1, n + 1):
        a = (math.pi / 2) * k / n; prof.append((back - R + R * math.sin(a), R - R * math.cos(a)))
    prof.append((back, 6.0))
    vs = []; fs = []
    for i, (yy, zz) in enumerate(prof):
        vs += [(-W / 2, yy, zz), (W / 2, yy, zz)]
        if i: fs.append([2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i])
    ob = mesh_obj('sweep', vs, fs)
    m = principled('stage', srgb(SC.get('stage', '#C9C2B7')), 0.9, spec=0.2)
    ob.data.materials.append(m)
sweep()

def area(name, loc, target, size, power, color=(1, 0.97, 0.93)):
    ld = bpy.data.lights.new(name, 'AREA'); ld.shape = 'RECTANGLE'; ld.size = size[0]; ld.size_y = size[1]
    ld.energy = power; ld.color = color
    ob = bpy.data.objects.new(name, ld); sc.collection.objects.link(ob); ob.location = loc
    d = Vector(target) - Vector(loc); ob.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return ob
K = SC.get('light', 1.0)
area('key', (2.4, -3.4, 2.9), (0, 0, 1.0), (2.2, 2.2), 200 * K)
area('fill', (-3.2, -2.6, 1.4), (0, 0, 1.0), (2.5, 2.5), 60 * K, (0.95, 0.97, 1.0))
area('rim', (-1.6, 2.4, 3.0), (0, 0, 1.2), (1.5, 1.5), 70 * K)
area('top', (0, -0.8, 4.2), (0, 0, 0.9), (2.5, 2.5), 40 * K)

cam_d = bpy.data.cameras.new('cam'); cam_d.lens = SC.get('lens', 70); cam_d.sensor_fit = 'VERTICAL'; cam_d.sensor_height = 24
cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
y0, y1 = SC.get('frame', [-6, 190])
hcm = (y1 - y0); vfov = 2 * math.atan(12 / cam_d.lens); dist = (hcm / 2 * S) / math.tan(vfov / 2)
cy = (y0 + y1) / 2 * S
cam.location = (0, -dist, cy); cam.rotation_euler = (math.pi / 2, 0, 0)
os.makedirs(P(SC['out']), exist_ok=True)
for yaw in SC.get('views', [0, 35, 90, 180]):
    rig.rotation_euler = (0, 0, math.radians(-yaw))
    sc.render.filepath = os.path.join(P(SC['out']), f'view-{int(yaw):03d}.png')
    bpy.ops.render.render(write_still=True)
    log('rendered', sc.render.filepath)
