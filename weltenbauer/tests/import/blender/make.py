# Aufruf: Blender -b --factory-startup -P make.py -- <ausgabeordner>
# Erzeugt kleine Testmodelle in allen Formaten, die Blender kann.
import bpy, sys, os, math, bmesh
out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_texture(path):
    n = 128
    img = bpy.data.images.new('haus_tex', n, n, alpha=False)
    px = []
    for y in range(n):
        for x in range(n):
            chk = ((x // 16) + (y // 16)) % 2
            r, g, b = (0.9, 0.75, 0.3) if chk else (0.2, 0.45, 0.85)
            if x < 16 and y < 16: r, g, b = 1, 0, 0       # rote Ecke unten links
            if x >= n - 16 and y >= n - 16: r, g, b = 0, 0.8, 0  # grüne Ecke oben rechts
            px += [r, g, b, 1]
    img.pixels = px
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    return img

def mat_tex(name, img):
    m = bpy.data.materials.new(name); m.use_nodes = True
    bsdf = m.node_tree.nodes['Principled BSDF']
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = img
    m.node_tree.links.new(t.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = 0.7
    return m

def mat_col(name, col):
    m = bpy.data.materials.new(name); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = col
    m.diffuse_color = col
    return m

def uv(obj):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66))
    bpy.ops.object.mode_set(mode='OBJECT')

def build(tex_path, with_tex=True):
    """Haus 2x2x1.5 m: Textur-Würfel, rote Nase nach VORNE (Blender -Y = glTF +Z), blaue Kugel oben."""
    reset()
    img = make_texture(tex_path) if with_tex else None
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.75))
    body = bpy.context.active_object; body.name = 'Koerper'
    body.scale = (2, 2, 1.5); bpy.ops.object.transform_apply(scale=True)
    uv(body)
    body.data.materials.append(mat_tex('Haus', img) if with_tex else mat_col('Haus', (0.9, 0.7, 0.2, 1)))
    bpy.ops.mesh.primitive_cone_add(radius1=0.4, depth=1.0, location=(0, -1.5, 0.75), rotation=(math.radians(90), 0, 0))
    nose = bpy.context.active_object; nose.name = 'Nase'
    nose.data.materials.append(mat_col('Rot', (0.9, 0.1, 0.1, 1)))
    bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, location=(0, 0, 2.0), segments=16, ring_count=8)
    ball = bpy.context.active_object; ball.name = 'Kugel'
    bpy.ops.object.shade_smooth()
    ball.data.materials.append(mat_col('Blau', (0.1, 0.2, 0.9, 1)))
    # Kamera + Licht (müssen vom Importer entfernt werden)
    bpy.ops.object.camera_add(location=(5, -5, 4)); bpy.ops.object.light_add(type='POINT', location=(3, 3, 5))
    return body

def sel_meshes():
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.data.objects:
        if o.type == 'MESH': o.select_set(True)

def run(fn, *a, **k):
    try:
        fn(*a, **k); print('OK', k.get('filepath'))
    except Exception as e:
        print('FEHLER', k.get('filepath'), e)

def p(n): return os.path.join(out, n)

# ---- statisches Haus mit Textur ----
os.makedirs(p('gltf'), exist_ok=True); os.makedirs(p('obj'), exist_ok=True)
build(p('haus_tex.png'))
sel_meshes()
run(bpy.ops.export_scene.gltf, filepath=p('haus.glb'), export_format='GLB')
run(bpy.ops.export_scene.gltf, filepath=p('gltf/haus.gltf'), export_format='GLTF_SEPARATE', export_texture_dir='tex')
run(bpy.ops.export_scene.gltf, filepath=p('haus_draco.glb'), export_format='GLB',
    export_draco_mesh_compression_enable=True)
run(bpy.ops.wm.obj_export, filepath=p('obj/Haus Modell.obj'), export_materials=True, path_mode='COPY', export_selected_objects=True)
run(bpy.ops.export_scene.fbx, filepath=p('haus.fbx'), path_mode='COPY', embed_textures=True, use_selection=True)
run(bpy.ops.export_scene.fbx, filepath=p('haus_ext.fbx'), path_mode='COPY', embed_textures=False, use_selection=True)
run(bpy.ops.wm.stl_export, filepath=p('haus.stl'), export_selected_objects=True)
run(bpy.ops.wm.usd_export, filepath=p('haus.usdz'), selected_objects_only=True)
run(bpy.ops.wm.usd_export, filepath=p('haus.usdc'), selected_objects_only=True)
run(bpy.ops.wm.usd_export, filepath=p('haus.usda'), selected_objects_only=True)
run(bpy.ops.wm.collada_export, filepath=p('haus.dae'), selected=True)
try:
    run(bpy.ops.export_scene.x3d, filepath=p('haus.x3d'), use_selection=True)
except Exception as e: print('x3d nicht verfügbar', e)

# ---- PLY mit Vertexfarben ----
build(p('unused.png'), with_tex=False)
for o in bpy.data.objects:
    if o.type == 'MESH':
        a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, v in enumerate(o.data.vertices):
            a.data[i].color = ((v.co.x + 1) / 2 % 1, (v.co.y + 1) / 2 % 1, (v.co.z / 2) % 1, 1)
sel_meshes()
run(bpy.ops.wm.ply_export, filepath=p('haus_farben.ply'), export_selected_objects=True, export_colors='SRGB')
if os.path.exists(p('unused.png')): os.remove(p('unused.png'))

# ---- Animation: zweiteilige Säule, biegt sich ----
reset()
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1))
col = bpy.context.active_object; col.name = 'Saeule'
col.scale = (0.4, 0.4, 2); bpy.ops.object.transform_apply(scale=True)
bpy.ops.object.mode_set(mode='EDIT')
bm = bmesh.from_edit_mesh(col.data)
bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)
bmesh.update_edit_mesh(col.data); bpy.ops.object.mode_set(mode='OBJECT')
col.data.materials.append(mat_col('Gruen', (0.1, 0.7, 0.2, 1)))
bpy.ops.object.armature_add(location=(0, 0, 0)); arm = bpy.context.active_object; arm.name = 'Skelett'
bpy.ops.object.mode_set(mode='EDIT')
eb = arm.data.edit_bones; b1 = eb[0]; b1.name = 'unten'; b1.head = (0, 0, 0); b1.tail = (0, 0, 1)
b2 = eb.new('oben'); b2.head = (0, 0, 1); b2.tail = (0, 0, 2); b2.parent = b1; b2.use_connect = True
bpy.ops.object.mode_set(mode='OBJECT')
g1 = col.vertex_groups.new(name='unten'); g2 = col.vertex_groups.new(name='oben')
for v in col.data.vertices:
    w = min(1, max(0, (v.co.z - 0.7) / 0.6))
    g1.add([v.index], 1 - w, 'REPLACE'); g2.add([v.index], w, 'REPLACE')
col.parent = arm
mod = col.modifiers.new('Arm', 'ARMATURE'); mod.object = arm
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='POSE')
pb = arm.pose.bones['oben']; pb.rotation_mode = 'XYZ'
for f, ang in ((1, 0), (12, 60), (24, 0)):
    pb.rotation_euler = (math.radians(ang), 0, 0); pb.keyframe_insert('rotation_euler', frame=f)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.context.scene.frame_start = 1; bpy.context.scene.frame_end = 24
bpy.ops.object.select_all(action='SELECT')
run(bpy.ops.export_scene.gltf, filepath=p('saeule_anim.glb'), export_format='GLB', export_animations=True)
run(bpy.ops.export_scene.fbx, filepath=p('saeule_anim.fbx'), bake_anim=True, add_leaf_bones=False)
run(bpy.ops.wm.collada_export, filepath=p('saeule_anim.dae'))

# ---- viele Teile (Zusammenführen) ----
reset()
m = mat_col('Grau', (0.5, 0.5, 0.5, 1))
for i in range(30):
    bpy.ops.mesh.primitive_cube_add(size=0.3, location=((i % 6) * 0.5, (i // 6) * 0.5, 0.15))
    bpy.context.active_object.data.materials.append(m)
bpy.ops.object.select_all(action='SELECT')
run(bpy.ops.export_scene.gltf, filepath=p('viele_teile.glb'), export_format='GLB')

# ---- .blend für die Ablehnung ----
reset(); bpy.ops.mesh.primitive_cube_add()
bpy.ops.wm.save_as_mainfile(filepath=p('wuerfel.blend'), compress=True)
