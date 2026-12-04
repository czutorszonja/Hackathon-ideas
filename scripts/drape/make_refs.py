# make_refs.py — the project-owned reference images of package 3A (BUILD §7 3A), rendered with bpy.
#
#   python make_refs.py --work <drape-work> --out <dir>      (writes branch-object.png, hip-drape-study.png)
#
# branch-object   : a procedural branching metal object (a small grown tree of tapered limbs in
#                   polished silver) — the design language of the Vein clasp, made here so the team
#                   never needs a third-party picture of one.
# hip-drape-study : a hip-gathered drape on an abstract form: the exported mannequin of band A in
#                   plaster, cropped at the hips, wearing the baked A-left-shallow wrap in a pale
#                   matte cloth (no face, no product styling).
# Both are labelled "project-owned" by sheet.py when composed onto the stage field. They are
# references for the team, not product shots.
import bpy, math, os, random, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
arg = lambda k, d=None: argv[argv.index(k) + 1] if k in argv else d
WORK = os.path.abspath(arg('--work')); OUT = os.path.abspath(arg('--out')); os.makedirs(OUT, exist_ok=True)
S = 0.01

def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(((v / 12.92) if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1.0,)

def reset(res):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = res
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = srgb('#d8d2c8'); bg.inputs[1].default_value = 0.35
    return sc

def mat(name, color, rough, metal=0.0, aniso=0.0, sheen=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color; p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    if 'Anisotropic' in p.inputs: p.inputs['Anisotropic'].default_value = aniso
    if 'Sheen Weight' in p.inputs: p.inputs['Sheen Weight'].default_value = sheen
    return m

def camera(sc, eye, target, lens):
    cd = bpy.data.cameras.new('cam'); cd.lens = lens
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = eye; cam.rotation_euler = (target - eye).to_track_quat('-Z', 'Y').to_euler()

def area(sc, name, pos, target, energy, size):
    ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
    lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
    lo.location = pos; lo.rotation_euler = (target - pos).to_track_quat('-Z', 'Y').to_euler()

# --- 1. a branching metal object ----------------------------------------------------------------
sc = reset((560, 560))
random.seed(7)
verts, edges, radii = [Vector((0, 0, 0))], [], [0.22]
def grow(i, d, length, r, depth):
    if depth == 0 or r < 0.025: return
    tip = verts[i] + d * length
    verts.append(tip); radii.append(r * 0.72); j = len(verts) - 1; edges.append((i, j))
    n = 2 if depth > 1 else random.choice((1, 2))
    for k in range(n):
        ang = math.radians(random.uniform(24, 42)) * (1 if k == 0 else -1)
        rot = Vector((d.x * math.cos(ang) - d.z * math.sin(ang), d.y + random.uniform(-0.25, 0.25), d.x * math.sin(ang) + d.z * math.cos(ang))).normalized()
        grow(j, rot, length * random.uniform(0.62, 0.78), r * 0.72, depth - 1)
grow(0, Vector((0.15, 0, 1)).normalized(), 1.1, 0.22, 5)
me = bpy.data.meshes.new('branch'); me.from_pydata(verts, edges, []); me.update()
ob = bpy.data.objects.new('branch', me); sc.collection.objects.link(ob)
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
for v, r in zip(me.skin_vertices[0].data, radii): v.radius = (r, r)
ob.modifiers.new('sub', 'SUBSURF').levels = 2
ob.data.materials.append(mat('silver', srgb('#d6d7da'), 0.16, metal=1.0))
ob.rotation_euler = (0, math.radians(-18), 0)
bpy.ops.object.shade_smooth()
# a low plinth so the object sits, not floats
bpy.ops.mesh.primitive_cylinder_add(radius=0.55, depth=0.12, location=(0, 0, -0.06))
bpy.context.object.data.materials.append(mat('plinth', srgb('#8d877e'), 0.8))
camera(sc, Vector((3.2, -6.4, 2.6)), Vector((0.35, 0, 1.55)), 58)
area(sc, 'key', Vector((4, -3, 5)), Vector((0, 0, 1.5)), 900, 3)
area(sc, 'fill', Vector((-5, -3, 2)), Vector((0, 0, 1.5)), 260, 4)
area(sc, 'rim', Vector((-1, 5, 4)), Vector((0, 0, 1.5)), 400, 2)
sc.render.filepath = os.path.join(OUT, 'branch-object-raw.png'); bpy.ops.render.render(write_still=True)

# --- 2. a hip-gathered drape on an abstract form --------------------------------------------------
sc = reset((480, 600))
def load_obj(path, name):
    vs, fs = [], []
    for line in open(path):
        if line.startswith('v '):
            _, x, y, z = line.split()[:4]; vs.append(Vector((float(x) * S, -float(z) * S, float(y) * S)))
        elif line.startswith('f '):
            fs.append([int(t.split('/')[0]) - 1 for t in line.split()[1:]])
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
plaster = mat('plaster', srgb('#b9b3a8'), 0.9)
cloth = mat('cloth', srgb('#8f9196'), 0.6, sheen=0.3)
A = os.path.join(WORK, 'A')
for name, m_ in (('mannequin', plaster), ('bodice', plaster), ('base-left', plaster)):
    o = load_obj(os.path.join(A, f'{name}.obj'), name); o.data.materials.append(m_)
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(A, 'out', 'wrap-A-left-shallow.glb'))
for o in set(bpy.data.objects) - before:
    if o.type == 'MESH':
        o.data.materials.clear(); o.data.materials.append(cloth)
        for p in o.data.polygons: p.use_smooth = True
camera(sc, Vector((0.8, -1.55, 0.92)), Vector((0.07, 0, 0.74)), 62)
area(sc, 'key', Vector((2.2, -1.6, 2.4)), Vector((0, 0, 0.8)), 150, 2.2)
area(sc, 'fill', Vector((-2.4, -1.4, 1.2)), Vector((0, 0, 0.8)), 45, 3)
area(sc, 'rim', Vector((-0.6, 2.6, 2.0)), Vector((0, 0, 0.8)), 70, 1.5)
sc.render.filepath = os.path.join(OUT, 'hip-drape-study-raw.png'); bpy.ops.render.render(write_still=True)
print('refs written to', OUT)
