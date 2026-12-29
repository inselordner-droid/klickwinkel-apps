# Eigene Modelle „Klickwinkel“: Klicki (Helfer aus dem Logo), Pokale, Medaille, Siegertreppchen, Schatzkiste.
# Aufruf: blender -b --factory-startup --disable-autoexec -P klickwinkel-blender.py -- <zielordner> <bilderordner>
import bpy, sys, os, math
from mathutils import Vector
out, pics = sys.argv[sys.argv.index('--') + 1:][:2]; os.makedirs(out, exist_ok=True); os.makedirs(pics, exist_ok=True)
MINT, TINTE, GELB, CREME, KORALLE, HOLZ, DHOLZ = '2DB49B', '2B2659', 'F7B23B', 'FFFDF7', 'E2654F', 'A9683A', '6E4326'
lin = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4
def mat(hx, rough=.75, metal=0):
    n = f'{hx}-{rough}-{metal}'; m = bpy.data.materials.get(n)
    if m: return m
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*[lin(int(hx[i:i + 2], 16) / 255) for i in (0, 2, 4)], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def fertig(o, m, bevel=0, seg=2, glatt=True):
    o.data.materials.clear(); o.data.materials.append(m)
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; bpy.ops.object.modifier_apply(modifier='b')
    if glatt: bpy.ops.object.shade_auto_smooth(angle=math.radians(40))
    for x in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=x.name)
    o.select_set(False); return o
def kasten(p, s, m, bevel=.03, rot=(0, 0, 0), seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fertig(o, m, bevel, seg)
def kugel(p, r, m, s=(1, 1, 1), n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=p, segments=n, ring_count=n // 2 + 2); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fertig(o, m)
def walze(p, r, h, m, rot=(0, 0, 0), n=20, bevel=0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=p, rotation=rot, vertices=n); return fertig(bpy.context.object, m, bevel)
def ring(p, R, r, m, rot=(0, 0, 0), n=24, k=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, location=p, rotation=rot, major_segments=n, minor_segments=k); return fertig(bpy.context.object, m)
def dreh(profil, m, n=24):   # Drehkörper aus (Radius, Höhe)
    v = [(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for r, z in profil for i in range(n)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profil) - 1) for i in range(n)]
    me = bpy.data.meshes.new('d'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('d', me); bpy.context.collection.objects.link(o); return fertig(o, m)
def stern(p, r, t, m, rot=(math.pi / 2, 0, 0)):
    pts = [((r if i % 2 == 0 else r * .5) * math.sin(math.pi * i / 5), (r if i % 2 == 0 else r * .5) * math.cos(math.pi * i / 5)) for i in range(10)]
    v = [(x, y, z) for z in (-t / 2, t / 2) for x, y in pts]; f = [tuple(range(9, -1, -1)), tuple(range(10, 20))] + [(i, (i + 1) % 10, 10 + (i + 1) % 10, 10 + i) for i in range(10)]
    me = bpy.data.meshes.new('s'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); o.location = p; o.rotation_euler = rot; return fertig(o, m, .012, 1)
def rohr(punkte, r, m, zu=False):
    c = bpy.data.curves.new('r', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 3; c.resolution_u = 6; c.use_fill_caps = True; s = c.splines.new('BEZIER'); s.bezier_points.add(len(punkte) - 1); s.use_cyclic_u = zu
    for b, p in zip(s.bezier_points, punkte): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('r', c); bpy.context.collection.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.convert(target='MESH'); return fertig(bpy.context.object, m)

# Vorne ist in der App +Z, in Blender also -Y
def klicki():
    c, g, i = mat(CREME), mat(MINT), mat(TINTE, .35); y = -.33
    kasten((0, 0, 1.0), (1.04, .56, .98), c, .2, seg=4)
    for p, s in [((0, 0, 1.52), (1.2, .64, .17)), ((-.55, 0, 1.0), (.17, .64, 1.2)), ((.55, 0, 1.14), (.17, .64, .93)), ((-.13, 0, .48), (.95, .64, .17))]: kasten(p, s, g, .075, seg=3)
    kasten((.44, -.05, .55), (.36, .7, .33), mat(GELB), .06, rot=(0, math.radians(12), 0), seg=3)
    for x in (-.2, .2): kugel((x, y + .04, 1.12), .085, i, (1, .55, 1.2)); kugel((x + .028, y - .008, 1.155), .024, mat('FFFFFF', .3), (1, .6, 1), 10)
    for x in (-.35, .35): kugel((x, y + .05, .95), .062, mat(GELB), (1, .4, 1), 12)
    rohr([(-.12, y + .035, .94), (0, y + .02, .865), (.12, y + .035, .94)], .024, i)
    for x in (-1, 1): rohr([(x * .62, 0, .98), (x * .78, -.05, .9 if x < 0 else 1.14), (x * .86, -.12, .78 if x < 0 else 1.36)], .065, g); kugel((x * .87, -.14, .74 if x < 0 else 1.43), .11, mat(GELB), n=14)
    for x in (-.24, .2): walze((x, 0, .29), .09, .3, g); kugel((x, -.07, .1), .16, i, (.95, 1.3, .65), 14)
def pokal(farbe):
    m = mat(farbe, .32, .55)
    kasten((0, 0, .11), (.52, .52, .22), mat(TINTE), .035); kasten((0, -.262, .11), (.3, .02, .11), m, .008)
    dreh([(0, .22), (.2, .22), (.21, .26), (.08, .34), (.055, .46), (.09, .52), (.055, .57), (.16, .63), (.29, .76), (.345, .95), (.36, 1.16), (.385, 1.18), (.385, 1.21), (.335, 1.21), (.31, .97), (.24, .8), (0, .72)], m)
    for x in (-1, 1): rohr([(x * .34, 0, 1.08), (x * .53, 0, 1.06), (x * .55, 0, .88), (x * .3, 0, .78)], .034, m)
    stern((0, -.35, .98), .13, .06, mat(CREME), (math.radians(98), 0, 0))
def medaille():
    kasten((-.12, .01, .86), (.17, .035, .62), mat(KORALLE), .01, (0, math.radians(16), 0)); kasten((.12, -.012, .86), (.17, .035, .62), mat(MINT), .01, (0, math.radians(-16), 0))
    m = mat(GELB, .32, .55); walze((0, 0, .34), .33, .08, m, (math.pi / 2, 0, 0), 28, .02); ring((0, 0, .34), .29, .035, mat('E0962A', .35, .5), (math.pi / 2, 0, 0), 28, 8); stern((0, -.05, .34), .19, .05, mat(CREME)); ring((0, 0, .66), .07, .02, m, (0, math.pi / 2, 0), 14, 6)
def treppchen():
    for x, h, f in ((0, .9, GELB), (-1.02, .62, 'C9D2DC'), (1.02, .42, 'CD8A52')):
        kasten((x, 0, h / 2), (1, 1, h), mat(CREME), .04); kasten((x, 0, h - .04), (1.04, 1.04, .1), mat(f, .4, .3), .03)
    d = mat(TINTE); y = -.515   # 1, 2, 3 aus Punkten wie auf dem Würfel
    for x, z, n in ((0, .42, 1), (-1.02, .28, 2), (1.02, .19, 3)):
        for k in range(n): walze((x + (k - (n - 1) / 2) * .22, y, z), .075, .04, d, (math.pi / 2, 0, 0), 16)
def kiste():
    kasten((0, 0, .3), (1.1, .7, .56), mat(HOLZ), .03); walze((0, 0, .58), .345, 1.08, mat(HOLZ), (0, math.pi / 2, 0), 20)
    for x in (-.42, .42): kasten((x, 0, .3), (.12, .75, .6), mat(GELB, .35, .5), .02); walze((x, 0, .58), .375, .12, mat(GELB, .35, .5), (0, math.pi / 2, 0), 20)
    kasten((0, 0, .58), (1.14, .74, .07), mat(DHOLZ), .015); kasten((0, -.37, .56), (.22, .08, .26), mat(GELB, .35, .5), .03); kugel((0, -.415, .56), .04, mat(TINTE), n=10)
TEILE = {'klicki': klicki, 'pokal_gold': lambda: pokal('F7B23B'), 'pokal_silber': lambda: pokal('C9D2DC'), 'pokal_bronze': lambda: pokal('CD8A52'), 'medaille': medaille, 'siegertreppchen': treppchen, 'klickwinkel_kiste': kiste}

def licht():
    for e, r in ((3.2, (50, 8, 25)), (1.1, (60, 0, -70))):
        d = bpy.data.lights.new('l', 'SUN'); d.energy = e; d.angle = .3; o = bpy.data.objects.new('l', d); o.rotation_euler = [math.radians(x) for x in r]; bpy.context.collection.objects.link(o)
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.86, .93, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .75
def bild(pfad, o, px, blick):
    s = bpy.context.scene; P = [o.matrix_world @ Vector(c) for c in o.bound_box]; mid = sum(P, Vector()) / 8; d = Vector(blick).normalized()
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); c.data.type = 'ORTHO'; bpy.context.collection.objects.link(c); c.location = mid + d * 10; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); s.camera = c; bpy.context.view_layer.update()
    L = [c.matrix_world.inverted() @ p for p in P]; c.data.ortho_scale = max(max(l.x for l in L) - min(l.x for l in L), max(l.y for l in L) - min(l.y for l in L)) * 1.04
    s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = px; s.render.filepath = pfad; s.render.image_settings.file_format = 'PNG'; s.view_settings.view_transform = 'Standard'; s.render.engine = 'CYCLES'; s.cycles.samples = 48; s.cycles.use_denoising = False; bpy.ops.render.render(write_still=True)

for name, f in TEILE.items():
    bpy.ops.wm.read_factory_settings(use_empty=True); f()
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = bpy.context.selected_objects[0]; bpy.ops.object.join(); o = bpy.context.object; o.name = o.data.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); z = min(v.co.z for v in o.data.vertices)
    for v in o.data.vertices: v.co.z -= z
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + '.glb'), export_format='GLB', export_yup=True, export_animations=False, export_cameras=False, export_lights=False, use_selection=True)
    s = o.dimensions; o.data.calc_loop_triangles(); print('@@', name, round(s.x, 2), round(s.z, 2), round(s.y, 2), len(o.data.loop_triangles))
    licht(); bild(os.path.join(pics, name + '.png'), o, 288, (.55, -1, .5))
    if name == 'klicki': bild(os.path.join(pics, 'klicki-gross.png'), o, 512, (.22, -1, .12))
