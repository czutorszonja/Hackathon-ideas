# render_qa.py — QA renders of the prepared Lode wraps (BUILD §7 3A step 5), Blender Cycles on the CPU.
#
#   python render_qa.py --manifest studio/media/hero/drapes.json --work <drape-work> --out <dir>
#                       [--keys A-left-shallow,...] [--views front,three,sideL,sideR,back,hip,clasp]
#                       [--modes matte,contact,finished] [--scale 1]
#
# For each variant: the shipped (quantized) wrap GLB on the exported mannequin, bodice and mini
# base of its band and side (scripts/drape/export-body.mjs), and the Vein clasp GLB on the post.
#   matte    : every garment and the clasp a neutral grey (about L* 50), the figure bone, the
#              soft-side light (soft key from camera-right front, 52° round, 40° up; fill <= 0.35);
#   contact  : the wrap coloured by its clearance from the body and the base: red touching
#              (<= 0.4 cm), amber bridging close (0.4-3 cm), neutral beyond;
#   finished : bodice and base silver duchess satin, the wrap silver lame on side 1 (a woven
#              textile: anisotropic along the weft, softened highlights, a fine weave break-up in
#              the roughness and relief, never a mirror) and graphite satin on side 2, the clasp
#              polished metal (the look's one metallic accent).
# Writes transparent PNGs <out>/<key>-<mode>-<view>.png; sheet.py composes them on the stage field.
import bpy, json, math, os, sys, time
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import bmesh

T0 = time.time()
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
def arg(k, d=None):
    return argv[argv.index(k) + 1] if k in argv else d
MAN = json.load(open(arg('--manifest')))
MROOT = os.path.dirname(os.path.abspath(arg('--manifest')))
WORK = os.path.abspath(arg('--work'))
OUT = os.path.abspath(arg('--out')); os.makedirs(OUT, exist_ok=True)
KEYS = arg('--keys', ','.join(v['key'] for v in MAN['variants'])).split(',')
VIEWS = arg('--views', 'front,three,sideL,sideR,back,hip,clasp').split(',')
MODES = arg('--modes', 'matte,contact').split(',')
SCALE = float(arg('--scale', '1'))
SAMPLES = int(arg('--samples', '32'))
WRAP = arg('--wrap', 'on')          # 'off' renders the mini alone (the clasp plaque over the flap end)
S = 0.01

def log(*a):
    print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
def b(x, y, z):
    return Vector((x * S, -z * S, y * S))
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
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

def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    return [o for o in bpy.data.objects if o not in before]

# --- materials -------------------------------------------------------------------------------
def principled(name, color, rough, metal=0.0, sheen=0.0, aniso=0.0, spec=0.5, coat=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = color
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if 'Sheen Weight' in p.inputs: p.inputs['Sheen Weight'].default_value = sheen
    if 'Anisotropic' in p.inputs: p.inputs['Anisotropic'].default_value = aniso
    if 'Specular IOR Level' in p.inputs: p.inputs['Specular IOR Level'].default_value = spec
    if 'Coat Weight' in p.inputs: p.inputs['Coat Weight'].default_value = coat
    return m

def figure_mat():
    return principled('figure', srgb('#e6ddcf'), 0.72, sheen=0.35)
def matte_mat(name='matte'):
    return principled(name, srgb('#777777'), 0.85, spec=0.3)

def lame_mat(ucm, vcm):
    """Silver lame (side 1) and graphite satin (side 2) on one surface, chosen by the facing."""
    m = bpy.data.materials.new('lame'); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputMaterial')
    uv = N.new('ShaderNodeUVMap')
    # pattern centimetres: u along the top edge (weft round the body), v down
    sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(uv.outputs['UV'], sep.inputs[0])
    cu = N.new('ShaderNodeMath'); cu.operation = 'MULTIPLY'; cu.inputs[1].default_value = ucm; Lk.new(sep.outputs['X'], cu.inputs[0])
    cv = N.new('ShaderNodeMath'); cv.operation = 'MULTIPLY'; cv.inputs[1].default_value = vcm; Lk.new(sep.outputs['Y'], cv.inputs[0])
    comb = N.new('ShaderNodeCombineXYZ'); Lk.new(cu.outputs[0], comb.inputs[0]); Lk.new(cv.outputs[0], comb.inputs[1])
    # the weave: fine warp and weft threads (a plain weave of metallic yarn), plus slub irregularity
    def wave(dirn, scale, distort):
        w = N.new('ShaderNodeTexWave'); w.wave_type = 'BANDS'; w.bands_direction = dirn
        w.inputs['Scale'].default_value = scale; w.inputs['Distortion'].default_value = distort; w.inputs['Detail'].default_value = 0.0
        Lk.new(comb.outputs[0], w.inputs['Vector']); return w
    warp = wave('X', 7.0, 0.6); weft = wave('Y', 7.0, 0.6)
    mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; Lk.new(warp.outputs['Fac'], mx.inputs[0]); Lk.new(weft.outputs['Fac'], mx.inputs[1])
    slub = N.new('ShaderNodeTexNoise'); slub.inputs['Scale'].default_value = 1.6; slub.inputs['Detail'].default_value = 3
    Lk.new(comb.outputs[0], slub.inputs['Vector'])
    # roughness 0.30-0.48: the highlights soften and break up instead of mirroring
    rmap = N.new('ShaderNodeMapRange'); rmap.inputs['To Min'].default_value = 0.30; rmap.inputs['To Max'].default_value = 0.48
    rmix = N.new('ShaderNodeMath'); rmix.operation = 'MULTIPLY_ADD'; rmix.inputs[1].default_value = 0.6
    Lk.new(slub.outputs['Fac'], rmix.inputs[0]); Lk.new(mx.outputs[0], rmix.inputs[2])
    Lk.new(rmix.outputs[0], rmap.inputs['Value']); rmap.inputs['From Min'].default_value = 0.2; rmap.inputs['From Max'].default_value = 1.4
    bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.12; bump.inputs['Distance'].default_value = 0.0006
    Lk.new(mx.outputs[0], bump.inputs['Height'])
    tan = N.new('ShaderNodeTangent'); tan.direction_type = 'UV_MAP'
    f = N.new('ShaderNodeBsdfPrincipled')
    f.inputs['Base Color'].default_value = srgb('#c9cacd')
    f.inputs['Metallic'].default_value = 0.82
    Lk.new(rmap.outputs[0], f.inputs['Roughness'])
    f.inputs['Anisotropic'].default_value = 0.7
    Lk.new(tan.outputs[0], f.inputs['Tangent'])
    Lk.new(bump.outputs[0], f.inputs['Normal'])
    if 'Sheen Weight' in f.inputs: f.inputs['Sheen Weight'].default_value = 0.25; f.inputs['Sheen Tint'].default_value = srgb('#f2f2f4')
    g = N.new('ShaderNodeBsdfPrincipled')
    g.inputs['Base Color'].default_value = srgb('#3c3d41'); g.inputs['Roughness'].default_value = 0.34
    g.inputs['Anisotropic'].default_value = 0.5; Lk.new(tan.outputs[0], g.inputs['Tangent'])
    if 'Sheen Weight' in g.inputs: g.inputs['Sheen Weight'].default_value = 0.4
    geo = N.new('ShaderNodeNewGeometry')
    mixs = N.new('ShaderNodeMixShader'); Lk.new(geo.outputs['Backfacing'], mixs.inputs[0])
    Lk.new(f.outputs[0], mixs.inputs[1]); Lk.new(g.outputs[0], mixs.inputs[2])
    Lk.new(mixs.outputs[0], out.inputs[0])
    return m

def duchess_mat():
    m = principled('duchess', srgb('#a4a6ab'), 0.42, sheen=0.35, spec=0.45, coat=0.0)
    return m
def metal_mat():
    return principled('metal', srgb('#e4e4e6'), 0.12, metal=1.0)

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

def setup_view(sc, view, post, side):
    """camera + a camera-relative soft-side light rig. Returns the camera."""
    g = 1 if side == 'left' else -1
    az = {'front': 0, 'three': 35 * g, 'sideL': 90, 'sideR': -90, 'back': 180, 'hip': 28 * g, 'clasp': 0}[view]
    cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
    if view in ('front', 'three', 'sideL', 'sideR', 'back'):
        cam_d.lens = 70; dist = 360; tgt = Vector((0, 0, 92)); res = (420, 640)
    elif view == 'hip':
        cam_d.lens = 70; dist = 170; tgt = Vector((post[0] * 0.55, post[2] * 0.3, 88)); res = (420, 520)
    else:
        # the clasp, square on along the post's normal
        cam_d.lens = 100; dist = 45; res = (420, 420)
    if view == 'clasp':
        p = Vector(post['pos']); n = Vector(post['normal'])
        tgt = Vector((p.x, p.y, p.z)); eye = tgt + n * dist + Vector((0, 4, 0))
        E = b(*eye); T = b(*tgt)
        azr = math.atan2(n.x, n.z)
    else:
        a = math.radians(az)
        E = b(dist * math.sin(a), tgt.z + 6, dist * math.cos(a)); T = b(tgt.x, tgt.z, tgt.y) if False else b(tgt.x if view == 'hip' else 0, tgt.z, tgt.y if view == 'hip' else 0)
        azr = a
    look(cam, E, T)
    sc.render.resolution_x = int(res[0] * SCALE); sc.render.resolution_y = int(res[1] * SCALE)
    # soft-side rig, relative to the camera azimuth: key from camera-right front (52°), 40° up
    def area(name, az_deg, el_deg, energy, size, distm=4.0):
        ld = bpy.data.lights.new(name, 'AREA'); ld.energy = energy; ld.size = size
        lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
        a = azr + math.radians(az_deg); e = math.radians(el_deg)
        pos = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * distm + Vector((0, 0, 1.0))
        lo.location = pos; lo.rotation_euler = (Vector((0, 0, 1.0)) - pos).to_track_quat('-Z', 'Y').to_euler()
    area('key', 52, 40, 260, 2.2)
    area('fill', -60, 15, 260 * 0.3, 3.0)
    area('rim', 160, 35, 90, 1.5)
    return cam

def contact_colours(ob, bvhs):
    me = ob.data
    if 'contact' in me.color_attributes: me.color_attributes.remove(me.color_attributes['contact'])
    ca = me.color_attributes.new('contact', 'FLOAT_COLOR', 'POINT')
    red, amber, grey = (0.62, 0.05, 0.04, 1), (0.85, 0.48, 0.08, 1), (0.25, 0.25, 0.25, 1)
    stats = {'touch': 0, 'bridge': 0, 'free': 0}
    for v in me.vertices:
        p = ob.matrix_world @ v.co
        d = min((t.find_nearest(p, 1.0)[3] or 9.0) for t in bvhs) / S
        if d <= 0.4: c = red; stats['touch'] += 1
        elif d <= 3.0: c = amber; stats['bridge'] += 1
        else: c = grey; stats['free'] += 1
        ca.data[v.index].color = c
    return stats

def bvh(ob):
    bm = bmesh.new(); bm.from_mesh(ob.data); bm.transform(ob.matrix_world)
    t = BVHTree.FromBMesh(bm); bm.free(); return t

def place_clasp(objs, post, lift_cm):
    """the clasp GLB (origin at the post's foot, glTF +Z out along the post, +Y up, +X along the seam
    to the front) onto the post: plate on the base, plaque lifted by what it grips"""
    p = b(*post['pos']); n = Vector((post['normal'][0], -post['normal'][2], post['normal'][1])).normalized()
    up = Vector((0, 0, 1))
    x = n.cross(up).normalized()
    if x.y > 0: x = -x                      # towards the front (studio +z = blender -y)
    y = n.cross(x).normalized()
    if y.z < 0: y = -y
    M = Matrix(((x.x, y.x, n.x, 0), (x.y, y.y, n.y, 0), (x.z, y.z, n.z, 0), (0, 0, 0, 1)))
    P = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))   # imported (x, y, z) -> (u, v, h)
    for o in objs:
        if o.type != 'MESH': continue
        # the quantized GLB dequantizes through its node transforms (KHR_mesh_quantization): bake
        # them into the mesh before placing it, or the int16 positions come out a metre wide
        mw = o.matrix_world.copy(); o.parent = None
        o.data.transform(mw); o.matrix_world = Matrix.Identity(4)
        lift = lift_cm if o.name.startswith('plaque') else 0.0
        o.matrix_world = Matrix.Translation(p + n * (lift * S)) @ M @ P

stats_all = {}
for key in KEYS:
    V = next(v for v in MAN['variants'] if v['key'] == key)
    band, side = V['band'], V['side']
    wd = os.path.join(WORK, band)
    info = json.load(open(os.path.join(wd, 'info.json')))
    post = info['bases'][side]['post']
    for mode in MODES:
        for view in VIEWS:
            sc = reset()
            fig = load_obj(os.path.join(wd, 'mannequin.obj'), 'figure')
            bod = load_obj(os.path.join(wd, 'bodice.obj'), 'bodice')
            base = load_obj(os.path.join(wd, f'base-{side}.obj'), 'base')
            fig.data.materials.append(figure_mat())
            gm = matte_mat() if mode in ('matte', 'contact') else duchess_mat()  # finished, reversed: silver duchess
            bod.data.materials.append(gm); base.data.materials.append(gm)
            cobs = import_glb(os.path.join(MROOT, MAN['clasp']['url'])) if MAN.get('clasp') else []
            place_clasp(cobs, post, 0.75 if WRAP == 'on' else 0.42)
            cm_ = matte_mat('clasp-matte') if mode in ('matte', 'contact') else metal_mat()
            for o in cobs:
                if o.type == 'MESH':
                    o.data.materials.clear(); o.data.materials.append(cm_)
            if WRAP == 'on':
                wobs = [o for o in import_glb(os.path.join(MROOT, V['url']) if V.get('url') else os.path.join(WORK, V['band'], 'out', f"wrap-{V['key']}.glb")) if o.type == 'MESH']
                w = wobs[0]
                for p in w.data.polygons: p.use_smooth = True
                w.data.materials.clear()
                if mode == 'matte': w.data.materials.append(matte_mat('wrap-matte'))
                elif mode == 'contact':
                    st = contact_colours(w, [bvh(fig), bvh(base)]); stats_all[key] = st
                    w.data.materials.append(contact_mat())
                else:
                    w.data.materials.append(lame_mat(V['uvScaleCm']['u'], V['uvScaleCm']['v']))
                    if mode == 'reversed':
                        # turned over: the same mesh with side 2 (graphite) facing out
                        for p in w.data.polygons: p.flip()
            setup_view(sc, view, post if view == 'clasp' else info['bases'][side]['post']['pos'], side)
            path = os.path.join(OUT, f'{key}-{mode}-{view}' + ('' if WRAP == 'on' else '-mini') + '.png')
            sc.render.filepath = path
            bpy.ops.render.render(write_still=True)
            log('wrote', os.path.basename(path))
if stats_all:
    json.dump(stats_all, open(os.path.join(OUT, 'contact-stats.json'), 'w'), indent=1)
