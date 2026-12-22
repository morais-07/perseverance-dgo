# Exporta o rover final do M2 para public/models/rover_final.glb, leve e com os nomes que o site reconhece.
# Uso: blender -b --factory-startup -P scripts/exportar_rover_final.py -- <rover_m2.glb> public/models/rover_final.glb
#
# As peças são juntas por subsistema (mastro, braço, suspensão e chassis) e simplificadas para a web.
import bpy, sys
ent, saida = sys.argv[sys.argv.index('--') + 1:]
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=ent)

def material(nome, cor, metal, rug):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rug
    return m

AL = material('M2_Aluminio', (0.80, 0.81, 0.83), 1.0, 0.36)
TI = material('M2_Titanio', (0.52, 0.50, 0.47), 1.0, 0.38)
ALVO = {'chassis': 22000, 'mastro': 9000, 'braco': 6000, 'suspensao': 150000}   # triângulos por grupo
grupos = {k: [] for k in ALVO}
for o in [o for o in bpy.data.objects if o.type == 'MESH']:
    m = o.data.materials[0]
    n = m.name if m else ''
    if n == 'Chassis_M2':
        g, novo = 'chassis', AL
    elif o.name in ('Aco', 'Branco_Pintado', 'Cinza_Escuro', 'Preto_Fosco'):
        g, novo = 'mastro', None
    elif o.name == 'Aluminio':
        g, novo = 'braco', None
    else:
        g = 'suspensao'
        novo = {'Aluminio_Barras': AL, 'Titanio_Joelhos': TI}.get(n)
    if novo:
        o.data.materials.clear()
        o.data.materials.append(novo)
    mw = o.matrix_world.copy()
    o.parent = None
    o.matrix_world = mw
    grupos[g].append(o)
for g, obs in grupos.items():
    total = sum(len(o.data.polygons) for o in obs)
    f = min(1.0, ALVO[g] / total)
    # as peças grandes perdem mais triângulos; as pequenas ficam como estão
    for o in obs:
        n = len(o.data.polygons)
        if n < 1500 or f == 1.0:
            continue
        bpy.context.view_layer.objects.active = o
        so = o.modifiers.new('soldar', 'WELD'); so.merge_threshold = 0.0002
        d = o.modifiers.new('leve', 'DECIMATE'); d.ratio = max(f * 0.9, 1200 / n)
        for md in ('soldar', 'leve'):
            bpy.ops.object.modifier_apply(modifier=md)
    for o in bpy.context.selected_objects:
        o.select_set(False)
    for o in obs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obs[0]
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.join()
    r = bpy.context.active_object
    r.name = g
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.shade_smooth_by_angle(angle=0.6)
    print('GRUPO', g, total, '->', len(r.data.polygons), [round(v, 2) for v in r.dimensions])
for o in [o for o in bpy.data.objects if o.type == 'EMPTY']:
    bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(
    filepath=saida, export_format='GLB', export_yup=True, export_apply=True,
    export_cameras=False, export_lights=False, export_materials='EXPORT',
    export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
    export_draco_position_quantization=14, export_draco_normal_quantization=10,
)
