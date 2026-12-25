# Wandelt FBX/GLB-Tiere in Zwischen-GLBs mit nur den gewünschten, umbenannten Clips.
# Aufruf: blender -b --factory-startup --disable-autoexec -P tiere-blender.py -- <tiere.json> <quellordner> <zielordner> [namen,...]
import bpy, sys, json, os, re
from math import sin, cos, pi, radians
from mathutils import Matrix
def fluegel(arm):
    """Einfache Clips für den Drachen ohne eigene Animation: idle (Flügel angelegt), walk, fly. Vorne = -Y, oben = +Z."""
    B = arm.pose.bones
    def dreh(name, *achsen):
        pb = B[name]; rest = (arm.matrix_world @ pb.bone.matrix_local).to_3x3().normalized()
        R = Matrix.Identity(3)
        for achse, grad in achsen: R = Matrix.Rotation(radians(grad), 3, achse) @ R
        pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (rest.inverted() @ R @ rest).to_quaternion()
    def angelegt(atem):
        for s, v in (('L', 1), ('R', -1)):
            dreh('Arm.' + s, ('Y', -v * (38 + 3 * atem)), ('Z', v * 58))
            dreh('Forearm.' + s, ('Z', v * 62), ('Y', v * 14))
            for f, w in ((1, 46), (2, 30), (3, 16), (4, 6)): dreh(f'Finger{f}.{s}.001', ('Z', v * w))
    def schwanz(phase, seite, hoch=0):
        for i in range(2, 8): dreh(f'Tail.00{i}', ('Z', seite * sin(phase - i * .7)), ('X', hoch * sin(phase - i * .7)))
    for name, n in (('idle', 72), ('walk', 32), ('fly', 32)):
        act = bpy.data.actions.new(name); arm.animation_data_create(); arm.animation_data.action = act
        for f in range(n + 1):
            p = 2 * pi * f / n
            for pb in B: pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
            if name == 'idle':
                angelegt(sin(p)); schwanz(p, 6)
                dreh('Spine.006', ('X', 2 * sin(p))); dreh('Spine.008', ('X', 3 * sin(p - .6))); dreh('SkullControl', ('Z', 7 * sin(p)))
            elif name == 'walk':
                angelegt(sin(2 * p) * .6); schwanz(p, 8)
                for s, o in (('L', 0), ('R', pi)):
                    dreh('Thigh.' + s, ('X', 24 * sin(p + o))); dreh('Shin.' + s, ('X', 22 * max(0, cos(p + o)))); dreh('Foot.' + s, ('X', -24 * sin(p + o) - 22 * max(0, cos(p + o))))
                dreh('Spine.006', ('X', 3 * sin(2 * p))); dreh('Spine.008', ('X', -3 * sin(2 * p - .5)))
            else:
                for s, v in (('L', 1), ('R', -1)):
                    dreh('Arm.' + s, ('Y', -v * (8 + 34 * sin(p))))
                    dreh('Forearm.' + s, ('Y', -v * 24 * sin(p - .8)))
                    for k in (1, 2, 3, 4): dreh(f'Finger{k}.{s}.002', ('Y', -v * 12 * sin(p - 1.4)))
                    dreh('Thigh.' + s, ('X', 40)); dreh('Shin.' + s, ('X', 15))
                schwanz(p, 2, 5); dreh('Spine.006', ('X', 3 * sin(p - 1))); dreh('Spine.008', ('X', -3 * sin(p - 1.5)))
                root = B['Root']; rest = (arm.matrix_world @ root.bone.matrix_local).to_3x3()
                root.location = rest.inverted() @ __import__('mathutils').Vector((0, 0, -.45 * sin(p - .3)))
                root.keyframe_insert('location', frame=f + 1)
            for pb in B:
                if not pb.name.endswith('_end'): pb.keyframe_insert('rotation_quaternion', frame=f + 1)
        arm.animation_data.action = None
    for pb in B: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
a = sys.argv[sys.argv.index('--') + 1:]
M, src, out = json.load(open(a[0])), a[1], a[2]
only = a[3].split(',') if len(a) > 3 else None
for pack, items in M.items():
    os.makedirs(os.path.join(out, pack), exist_ok=True)
    for it in items:
        if only and it['base'] not in only: continue
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.render.fps = 24
        f = os.path.join(src, it['src'])
        (bpy.ops.import_scene.fbx if f.lower().endswith('.fbx') else bpy.ops.import_scene.gltf)(filepath=f)
        arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
        for o in list(bpy.data.objects):
            if it.get('ohne') and o.name.startswith(it['ohne']): bpy.data.objects.remove(o); continue
            skinned = o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)
            if o != arm and not skinned and not (o.type == 'EMPTY' and o == arm.parent):
                if o.type == 'MESH' and o.parent == arm and o.parent_type == 'BONE': continue
                bpy.data.objects.remove(o)
        if it.get('bau') == 'fluegel':
            for x in list(bpy.data.actions): bpy.data.actions.remove(x)
            fluegel(arm)
        acts = list(bpy.data.actions)
        pick = {}
        for new, pat in it['clips'].items():
            def kurz(n): return n if n.count('|') > 3 else n.split('|')[-1]
            L = [x for x in acts if (re.search(pat, x.name) if ('\\' in pat or pat.startswith('Swim_')) else (kurz(x.name) == pat.lstrip('^') or re.fullmatch(pat.lstrip('^') + r'(\.\d+)?', kurz(x.name))))]
            if not L: print('@@FEHLT', it['base'], new, pat, [x.name for x in acts]); continue
            pick[new] = sorted(L, key=lambda x: len(x.name))[0]
        for o in bpy.data.objects: o.animation_data_clear()
        arm.animation_data_create()
        for new, act in pick.items():
            tr = arm.animation_data.nla_tracks.new(); tr.name = new
            s = tr.strips.new(new, int(act.frame_range[0]), act)
            if hasattr(s, 'action_slot') and act.slots: s.action_slot = act.slots[0]
        bpy.ops.export_scene.gltf(filepath=os.path.join(out, pack, it['base'] + '.glb'), export_format='GLB', export_animation_mode='NLA_TRACKS',
            export_force_sampling=True, export_optimize_animation_size=False, export_skins=True, export_yup=True, export_morph=False, export_cameras=False, export_lights=False)
        print('@@OK', it['base'], list(pick))
