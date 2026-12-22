# Junta as peças do configurador (chassis SolidWorks + suspensão do Nuno) no rover final do M2.
# Uso: blender -b --factory-startup -P scripts/exportar_rover_final.py -- public/models/config public/models/rover_final.glb [<rover_m2.glb para o render_rover.py>]
#
# O site reconhece quatro grupos: mastro, braço, suspensão e chassis. O segundo ficheiro, sem compressão,
# tem os nomes de materiais que o script do vídeo usa (Chassis_M2, Aluminio_Barras, Titanio_Joelhos).
import bpy, sys, os
a = sys.argv[sys.argv.index('--') + 1:]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
GRUPOS = {'chassis': ['chassis_solidworks'], 'mastro': ['mastro'], 'braco': ['braco'], 'suspensao': ['suspensao_nuno', 'diferencial']}
VIDEO = {'chassis_solidworks': 'Chassis_M2', 'barras': 'Aluminio_Barras', 'joelho': 'Titanio_Joelhos'}
feitos = {}
for g, pecas in GRUPOS.items():
    for p in pecas:
        antes = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=os.path.join(a[0], p + '.glb'))
        feitos.setdefault(g, []).extend(o for o in bpy.data.objects if o not in antes and o.type == 'MESH')
if len(a) > 2:
    orig = {}
    for o in sum(feitos.values(), []):
        k = next((v for n, v in VIDEO.items() if o.name.startswith(n)), None)
        if k:
            m = bpy.data.materials.get(k) or o.data.materials[0].copy(); m.name = k
            orig[o.name] = o.data.materials[0]; o.data.materials[0] = m
    bpy.ops.export_scene.gltf(filepath=a[2], export_format='GLB')
    for n, m in orig.items(): bpy.data.objects[n].data.materials[0] = m
for g, obs in feitos.items():
    for x in bpy.context.selected_objects: x.select_set(False)
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    if len(obs) > 1: bpy.ops.object.join()
    bpy.context.active_object.name = g
    print('GRUPO', g, len(bpy.context.active_object.data.polygons), [round(v, 2) for v in bpy.context.active_object.dimensions])
bpy.ops.export_scene.gltf(filepath=a[1], export_format='GLB', export_yup=True, export_cameras=False, export_lights=False,
                          export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                          export_draco_position_quantization=14, export_draco_normal_quantization=10)
