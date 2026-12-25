# FBX/GLB der statischen Pakete in Zwischen-GLBs: Drehung (+Z vorne) einrechnen, Räder "wheel-…" nennen und auf ihre Achse setzen.
# Aufruf: blender -b --factory-startup --disable-autoexec -P statisch-blender.py -- statisch.json <quellordner> <zielordner> paket[,paket]
import bpy, sys, json, os, re, glob
from mathutils import Matrix, Vector
from math import radians
a = sys.argv[sys.argv.index('--') + 1:]
M, src, out = json.load(open(a[0])), a[1], a[2]
for pack in a[3].split(','):
    c = M[pack]; os.makedirs(os.path.join(out, pack), exist_ok=True)
    files = [f for pat in c['src'] for f in sorted(glob.glob(os.path.join(glob.escape(src), pat), recursive=True))]
    seen = set()
    for f in files:
        stem = os.path.splitext(os.path.basename(f))[0]
        if c.get('skip') and re.search(c['skip'], stem): continue
        base = c.get('name', {}).get(stem) or re.sub(r'[^a-z0-9]+', '_', stem.lower()).strip('_')
        if base in seen: continue
        seen.add(base)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        (bpy.ops.import_scene.fbx if f.lower().endswith('.fbx') else bpy.ops.import_scene.gltf)(filepath=f)
        bpy.context.view_layer.update()
        meshes = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')]
        data = [(o, o.matrix_world.copy()) for o in meshes]
        R = Matrix.Rotation(radians(c.get('rotY', {}).get(base, 0)), 4, 'Z')
        for o, W in data:
            o.parent = None
            if o.data.users > 1: o.data = o.data.copy()
            o.data.transform(R @ W); o.matrix_world = Matrix.Identity(4)
            if (R @ W).determinant() < 0: o.data.flip_normals()
        for o in list(bpy.data.objects):
            if o not in meshes: bpy.data.objects.remove(o)
        n = 0
        for o in meshes:
            if re.search('wheel', o.name, re.I):
                vs = [v.co for v in o.data.vertices]
                mid = Vector([(min(v[k] for v in vs) + max(v[k] for v in vs)) / 2 for k in range(3)])
                o.data.transform(Matrix.Translation(-mid)); o.location = mid; n += 1; o.name = 'wheel-%d' % n
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, pack, base + '.glb'), export_format='GLB', export_yup=True, export_animations=False, export_skins=False, export_morph=False, export_cameras=False, export_lights=False)
        print('@@OK', base)
