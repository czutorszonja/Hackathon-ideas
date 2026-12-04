"""Headless Blender benchmark: one cloth piece (~N verts) draped over a body proxy
for F frames, then one still with a chosen engine. Prints JSON timings.
usage: python bench.py <grid_side> <frames> <engine:CYCLES|BLENDER_EEVEE|BLENDER_WORKBENCH|none> <samples> <res>"""
import sys, time, json, bpy
side, frames, engine, samples, res = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
# body proxy: torso cylinder + hips sphere (collision)
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.16, depth=0.7, location=(0, 0, 1.1))
torso = bpy.context.object; bpy.ops.object.modifier_add(type='COLLISION')
bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=0.19, location=(0, 0, 0.9))
hip = bpy.context.object; hip.scale = (1, 0.75, 1.1); bpy.ops.object.modifier_add(type='COLLISION')
# cloth: square grid, side x side verts, 1.2 m, above the body
bpy.ops.mesh.primitive_grid_add(x_subdivisions=side - 1, y_subdivisions=side - 1, size=1.2, location=(0, 0, 1.55))
cloth = bpy.context.object
nverts = len(cloth.data.vertices)
m = cloth.modifiers.new("Cloth", 'CLOTH')
s = m.settings; s.quality = 8; s.mass = 0.2; s.tension_stiffness = 30; s.bending_stiffness = 0.6
m.collision_settings.collision_quality = 4; m.collision_settings.use_self_collision = False
m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
sc.frame_start, sc.frame_end = 1, frames
t1 = time.time()
for f in range(1, frames + 1):
    sc.frame_set(f)
t2 = time.time()
out = {"verts": nverts, "frames": frames, "threads": bpy.context.scene.render.threads, "setup_s": round(t1 - t0, 2),
       "sim_s": round(t2 - t1, 2), "s_per_frame": round((t2 - t1) / frames, 3)}
if engine != "none":
    bpy.ops.object.modifier_add(type='SUBSURF') if False else None
    bpy.ops.object.camera_add(location=(0, -3.2, 1.2), rotation=(1.5708, 0, 0)); sc.camera = bpy.context.object
    bpy.ops.object.light_add(type='AREA', location=(1.5, -2, 2.5)); bpy.context.object.data.energy = 600; bpy.context.object.data.size = 2
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    mat = bpy.data.materials.new("fab"); mat.use_nodes = True
    b = mat.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value = (0.5, 0.45, 0.4, 1)
    b.inputs["Roughness"].default_value = 0.8
    if "Sheen Weight" in b.inputs: b.inputs["Sheen Weight"].default_value = 0.4
    cloth.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    sc.render.engine = engine
    sc.render.resolution_x = sc.render.resolution_y = res
    if engine == "CYCLES":
        sc.cycles.device = 'CPU'; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    elif engine == "BLENDER_EEVEE":
        try: sc.eevee.taa_render_samples = samples
        except Exception: pass
    sc.render.filepath = "/tmp/claude-0/-home-user-hackathon-ideas/1e72008d-ef22-58fa-9114-36199cf6f909/scratchpad/bench_%s.png" % engine
    t3 = time.time()
    try:
        bpy.ops.render.render(write_still=True); out["render_ok"] = True
    except Exception as e:
        out["render_ok"] = False; out["render_err"] = str(e)[:300]
    out.update({"engine": engine, "samples": samples, "res": res, "render_s": round(time.time() - t3, 2)})
print("BENCH " + json.dumps(out))
