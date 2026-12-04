# glb.py: one baked garment (sim npz) to a web-ready GLB, the way the Studio would load it.
#   bpy-venv/bin/python glb.py cache/s4.npz out.glb [--draco] [--decimate 0.5]
import sys, os, json
import numpy as np
import bpy, bmesh
from mathutils import Vector
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
src, out = a[0], a[1]
dec = float(a[a.index('--decimate') + 1]) if '--decimate' in a else 1.0
bpy.ops.wm.read_factory_settings(use_empty=True)
z = np.load(src); pos = z['pos'].copy(); tris = z['tris']
for i, j in z['sew']:
    m = (pos[i] + pos[j]) / 2; pos[i] = m; pos[j] = m
S = 0.01
me = bpy.data.meshes.new('garment'); me.from_pydata([Vector((q[0] * S, -q[2] * S, q[1] * S)) for q in pos], [], tris.tolist()); me.update()
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.002 * S); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
for p in me.polygons: p.use_smooth = True
ob = bpy.data.objects.new('garment', me); bpy.context.scene.collection.objects.link(ob)
if dec < 1.0:
    d = ob.modifiers.new('dec', 'DECIMATE'); d.ratio = dec
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
kw = dict(filepath=out, export_format='GLB', use_selection=True, export_apply=True, export_normals=True,
          export_texcoords=False, export_materials='NONE')
if '--draco' in a:
    kw.update(export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7, export_draco_position_quantization=12, export_draco_normal_quantization=8)
bpy.ops.export_scene.gltf(**kw)
print('GLB', out, os.path.getsize(out), 'bytes', len(me.vertices), 'verts', len(me.polygons), 'tris')
