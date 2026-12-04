# render_qa.py — QA renders of one exported capsule piece (export-body.mjs), Blender Cycles on the CPU.
# OFFLINE TOOL ONLY (scripts/drape-library/README.md): nothing a site loads comes from here.
#
#   python render_qa.py --work <export dir> --out <dir> [--views front,three,side,back]
#                       [--modes matte,contact,finished] [--drape baked.glb|baked.obj]
#                       [--samples 32] [--scale 1]
#
# <export dir> is what export-body.mjs wrote: mannequin.obj, <uid>.obj, worn-<uid>.obj and info.json.
# --drape replaces the named piece by a baked mesh (a GLB from capsule-sim/glb.py, or an OBJ in the
# same cm / Y-up frame), so the Studio's own piece and a bake can be compared at the same camera.
#   matte    : every garment a neutral grey (about L* 50), the figure in the clay tone, the soft-side
#              light (soft key from camera-right front, 52° round, 40° up; fill <= 0.35);
#   contact  : the named piece coloured by its clearance from the body and the worn pieces: red
#              touching (<= 0.4 cm), amber close (0.4-3 cm), neutral beyond;
#   finished : every piece matte wool crepe in its face colour (info.json hex), the figure clay.
# Writes transparent PNGs <out>/<uid>-<mode>-<view>.png; sheet.py composes them on the stage field.
import bpy, json, math, os, sys, time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bmesh

T0 = time.time()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
WORK = os.path.abspath(arg('--work', '.'))
INFO = json.load(open(os.path.join(WORK, 'info.json')))
OUT = os.path.abspath(arg('--out', os.path.join(WORK, 'renders'))); os.makedirs(OUT, exist_ok=True)
VIEWS = arg('--views', 'front,three,side,back').split(',')
MODES = arg('--modes', 'matte,contact').split(',')
SCALE = float(arg('--scale', '1'))
SAMPLES = int(arg('--samples', '32'))
DRAPE = arg('--drape')
CLAY = '#7E6A5E'   # the Studio's mannequin (MANNEQUIN_COLOR)
S = 0.01

def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
def b(x, y, z):
    return Vector((x * S, -z * S, y * S))
def srgb(h):
    h = (h or '#777777').lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    try: sc.cycles.denoiser = 'OPENIMAGEDENOISE'
    except Exception: pass
    sc.cycles.max_bounces = 6
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = srgb('#d8d2c8'); bg.inputs[1].default_value = 0.3
    return sc

def load_obj(path, name):
    vs, fs = [], []
    for line in open(path):
        if line.startswith('v '):
            _, x, y, z = line.split()[:4]; vs.append(b(float(x), float(y), float(z)))
        elif line.startswith('f '):
            fs.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]])
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    return ob

def load_drape(path, name):
    if path.lower().endswith('.obj'):
        return load_obj(path, name)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    obs = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
    ob = obs[0]
    for p in ob.data.polygons: p.use_smooth = True
    return ob

# --- materials -------------------------------------------------------------------------------
def principled(name, color, rough, sheen=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    if 'Sheen Weight' in p.inputs: p.inputs['Sheen Weight'].default_value = sheen
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = spec
    return m

def figure_mat():
    return principled('figure', srgb(CLAY), 0.72, sheen=0.25)
def matte_mat(name='matte'):
    return principled(name, srgb('#777777'), 0.85, spec=0.3)
def crepe_mat(name, hexcol):
    """matte wool crepe: a dry, soft highlight, a little sheen at grazing angles, never a gloss"""
    return principled(name, srgb(hexcol), 0.82, sheen=0.3, spec=0.35)

def contact_mat():
    m = bpy.data.materials.new('contact'); m.use_nodes = True
    nt = m.node_tree; p = nt.nodes['Principled BSDF']
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'contact'
    nt.links.new(a.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = 0.85
    return m

# --- cameras and light -------------------------------------------------------------------------
def look(cam, eye, target):
    d = (target - eye); cam.location = eye
    cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def setup_view(sc, view, centre_y):
    """camera + a camera-relative soft-side light rig. Returns the camera."""
    az = {'front': 0, 'three': 35, 'side': 90, 'back': 180}[view]
    cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
    cam_d.lens = 70; dist = 360; res = (420, 640)
    a = math.radians(az)
    look(cam, b(dist * math.sin(a), centre_y + 6, dist * math.cos(a)), b(0, centre_y, 0))
    sc.render.resolution_x = int(res[0] * SCALE); sc.render.resolution_y = int(res[1] * SCALE)
    def area(name, az_deg, el_deg, energy, size, distm=4.0):
        ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
        lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
        aa = a + math.radians(az_deg); e = math.radians(el_deg)
        pos = Vector((math.sin(aa) * math.cos(e), -math.cos(aa) * math.cos(e), math.sin(e))) * distm + Vector((0, 0, 1.0))
        lo.location = pos; lo.rotation_euler = (Vector((0, 0, 1.0)) - pos).to_track_quat('-Z', 'Y').to_euler()
    area('key', 52, 40, 260, 2.2)
    area('fill', -60, 15, 260 * 0.3, 3.0)
    area('rim', 160, 35, 90, 1.5)
    return cam

def bvh(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    t = BVHTree.FromBMesh(bm); bm.free(); return t

def contact_colours(ob, bvhs):
    me = ob.data
    if 'contact' in me.color_attributes: me.color_attributes.remove(me.color_attributes['contact'])
    ca = me.color_attributes.new('contact', 'FLOAT_COLOR', 'POINT')
    red, amber, grey = (0.62, 0.05, 0.04, 1), (0.85, 0.48, 0.08, 1), (0.25, 0.25, 0.25, 1)
    stats = {'touch': 0, 'close': 0, 'free': 0}
    for v in me.vertices:
        p = ob.matrix_world @ v.co
        d = min((t.find_nearest(p, 1.0)[3] or 9.0) for t in bvhs) / S
        if d <= 0.4: c = red; stats['touch'] += 1
        elif d <= 3.0: c = amber; stats['close'] += 1
        else: c = grey; stats['free'] += 1
        ca.data[v.index].color = c
    return stats

piece = INFO['piece']
uid = piece['uid']
# frame on the piece and what it is worn with: the middle of the worn garments, in figure cm
ys = [piece['topY'], piece['bottomY']] + [y for w in INFO['worn'] for y in (w['topY'], w['bottomY'])]
centre = (max(ys) + min(ys)) / 2 + INFO.get('liftCm', 0)
stats = {}
for mode in MODES:
    for view in VIEWS:
        sc = reset()
        fig = load_obj(os.path.join(WORK, 'mannequin.obj'), 'figure')
        fig.data.materials.append(figure_mat())
        worn = []
        for w in INFO['worn']:
            ob = load_obj(os.path.join(WORK, w['file']), w['uid'])
            ob.data.materials.append(matte_mat(f"{w['uid']}-matte") if mode in ('matte', 'contact') else crepe_mat(w['uid'], w['hex']))
            worn.append(ob)
        ob = load_drape(DRAPE, uid) if DRAPE else load_obj(os.path.join(WORK, piece['file']), uid)
        ob.data.materials.clear()
        if mode == 'matte': ob.data.materials.append(matte_mat(f'{uid}-matte'))
        elif mode == 'contact':
            stats[view] = contact_colours(ob, [bvh(fig)] + [bvh(o) for o in worn])
            ob.data.materials.append(contact_mat())
        else: ob.data.materials.append(crepe_mat(uid, piece['hex']))
        setup_view(sc, view, centre)
        path = os.path.join(OUT, f'{uid}-{mode}-{view}.png')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        log('wrote', os.path.basename(path))
if stats:
    json.dump(stats, open(os.path.join(OUT, f'{uid}-contact-stats.json'), 'w'), indent=1)
