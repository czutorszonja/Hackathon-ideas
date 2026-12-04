# make_clasp.py — the Vein clasp, an original procedural model (BUILD §2.3, §7 3A step 3).
#
#   python make_clasp.py --out clasp.glb
#
# Two nodes:
#   plate  : the screw-back plate and its 6 mm post, fixed through an eyelet to the mini base (it
#            stays with the base whether the wrap is on or off);
#   plaque : the branching plaque, 5.5 x 3.5 cm, 0.6 cm thick at its root boss tapering to 0.25 cm
#            at the branch tips, polished rounded edges, open negative space between three branches;
#            its root boss grips the post with a spring clutch and overlaps the flap end.
# Frame (glTF, cm-scaled metres): origin at the post's foot on the base cloth, +Z out along the post
# (the base's normal there), +Y up, +X along the curved seam towards the front for a wearer-left
# gather (the loader mirrors X for a wearer-right gather, as the base mirrors as a whole).
import bpy, bmesh, math, os, sys
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT = argv[argv.index('--out') + 1]
S = 0.01
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def B(u, v, h):
    """clasp frame (u along the seam, v up, h out of the cloth; cm) -> blender (glTF +Z = blender -Y)"""
    return Vector((u * S, -h * S, v * S))

def sweep(bm, pts, widths, thicks, h0, seg=10):
    """a flattened rounded bar along a polyline (u, v) with tapering width and thickness; closed ends"""
    rings = []
    n = len(pts)
    for i, (p, w, t) in enumerate(zip(pts, widths, thicks)):
        a = Vector(pts[min(i + 1, n - 1)]) - Vector(pts[max(i - 1, 0)])
        a.normalize(); nrm = Vector((-a.y, a.x))
        ring = []
        for k in range(seg):
            th = 2 * math.pi * k / seg
            du = math.cos(th) * w / 2; dh = math.sin(th) * t / 2
            q = Vector(p) + nrm * du
            ring.append(bm.verts.new(B(q.x, q.y, h0 + t / 2 + dh)))
        rings.append(ring)
    for r0, r1 in zip(rings[:-1], rings[1:]):
        for k in range(seg):
            bm.faces.new((r0[k], r0[(k + 1) % seg], r1[(k + 1) % seg], r1[k]))
    for r, rev in ((rings[0], True), (rings[-1], False)):
        c = bm.verts.new(sum((v.co for v in r), Vector()) / len(r))
        for k in range(seg):
            f = (r[k], r[(k + 1) % seg], c) if not rev else (r[(k + 1) % seg], r[k], c)
            bm.faces.new(f)

def curve(p0, p1, p2, n):
    """a quadratic Bezier (u, v) sampled n+1 times"""
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]))
    return out

def finish(bm, name, subdiv=1):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    for o in scene.objects: o.select_set(o is ob)
    if subdiv:
        m = ob.modifiers.new('sub', 'SUBSURF'); m.levels = subdiv; m.render_levels = subdiv
        bpy.ops.object.modifier_apply(modifier='sub')
    bpy.ops.object.shade_smooth()
    return ob

# --- plate: a domed disc 1.8 cm across, 0.12 cm thick, and the 6 mm post 0.55 cm tall -----------
bm = bmesh.new()
seg = 20
rim = [bm.verts.new(B(0.9 * math.cos(2 * math.pi * k / seg), 0.9 * math.sin(2 * math.pi * k / seg), 0.0)) for k in range(seg)]
top = [bm.verts.new(B(0.82 * math.cos(2 * math.pi * k / seg), 0.82 * math.sin(2 * math.pi * k / seg), 0.12)) for k in range(seg)]
pb = [bm.verts.new(B(0.3 * math.cos(2 * math.pi * k / seg), 0.3 * math.sin(2 * math.pi * k / seg), 0.12)) for k in range(seg)]
pt = [bm.verts.new(B(0.3 * math.cos(2 * math.pi * k / seg), 0.3 * math.sin(2 * math.pi * k / seg), 0.67)) for k in range(seg)]
cb = bm.verts.new(B(0, 0, 0.0)); ct = bm.verts.new(B(0, 0, 0.72))
for k in range(seg):
    k1 = (k + 1) % seg
    bm.faces.new((rim[k1], rim[k], cb))
    bm.faces.new((rim[k], rim[k1], top[k1], top[k]))
    bm.faces.new((top[k], top[k1], pb[k1], pb[k]))
    bm.faces.new((pb[k], pb[k1], pt[k1], pt[k]))
    bm.faces.new((pt[k], pt[k1], ct))
plate = finish(bm, 'plate', subdiv=0)

# --- plaque: a root boss round the post and three tapering branches towards the front -----------
bm = bmesh.new()
H0 = 0.1   # the plaque's back sits just off whatever it grips (the wrap's tabs or the flap end)
# the root boss: a rounded lozenge round the post (the spring clutch is inside it)
boss = curve((-1.1, -0.35), (0.0, 0.1), (0.95, 0.0), 8)
sweep(bm, boss, [1.0, 1.4, 1.55, 1.6, 1.55, 1.45, 1.3, 1.15, 0.95], [0.48, 0.56, 0.6, 0.6, 0.6, 0.58, 0.56, 0.52, 0.48], H0, seg=12)
# three branches from the boss, fanning along the seam towards the front (the seam rises that way):
# one with the seam, one level, one falling; each narrower and thinner to a rounded tip
branches = [
    (curve((0.7, 0.2), (2.1, 0.75), (3.95, 1.3), 10), 0.95, 0.38),
    (curve((0.9, 0.0), (2.6, 0.05), (4.1, -0.25), 10), 0.9, 0.36),
    (curve((0.6, -0.25), (1.6, -1.05), (2.85, -1.75), 10), 0.85, 0.34),
]
for pts, w0, w1 in branches:
    n = len(pts)
    ws = [w0 + (w1 - w0) * (i / (n - 1)) ** 0.9 for i in range(n)]
    ts = [0.56 + (0.26 - 0.56) * (i / (n - 1)) for i in range(n)]
    sweep(bm, pts, ws, ts, H0, seg=8)
# a short spur back over the flap end (the plaque laps the seam's terminal)
sweep(bm, curve((-0.9, -0.3), (-1.25, -0.7), (-1.2, -1.45), 6), [0.8, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34], [0.48, 0.44, 0.4, 0.36, 0.32, 0.28, 0.26], H0, seg=8)
plaque = finish(bm, 'plaque', subdiv=1)
bpy.ops.object.select_all(action='DESELECT')
for o in (plaque,):
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = 0.24
    bpy.ops.object.modifier_apply(modifier='dec')
    o.select_set(False)
# bounds check: 5.5 x 3.5 cm, 0.25-0.6 cm thick
xs = [v.co.x / S for v in plaque.data.vertices]; zs = [v.co.z / S for v in plaque.data.vertices]; hs = [-v.co.y / S for v in plaque.data.vertices]
print(f'plaque {max(xs) - min(xs):.2f} x {max(zs) - min(zs):.2f} cm, thickness to {max(hs) - H0:.2f} cm, {len(plaque.data.polygons)} faces; plate {len(plate.data.polygons)} faces')
for o in scene.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', use_selection=True, export_normals=True, export_texcoords=False,
                          export_materials='NONE', export_yup=True, export_apply=True, export_animations=False, export_attributes=False)
print('wrote', OUT, os.path.getsize(OUT))
