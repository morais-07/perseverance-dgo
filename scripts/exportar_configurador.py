# Exporta as peças do configurador do M2 a partir dos STEP finais (convertidos para GLB com o cascadio, sem mexer em nada).
# Uso: blender -b --factory-startup -P scripts/exportar_configurador.py -- <pasta com os 3 GLB> public/models/config
#
# Todas as peças ficam no mesmo referencial do CAD (em metros, frente em -Y no Blender = +Z no site),
# por isso qualquer chassis encaixa com qualquer suspensão sem escalas nem centros próprios.
import bpy, sys, os, math, re
from mathutils import Matrix
ent, saida = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(saida, exist_ok=True)

FONTES = {
    'SolidWorks_Rafael': {'Chassis_SolidWorks': 'chassis_solidworks', 'Suspensao_Rafael': 'suspensao_rafael',
                          'parte de cima': 'diferencial', 'Braço Perseverance': 'braco', 'Braço_Camara_V1': 'mastro'},
    'BeeGraphy_David': {'Chassis_BeeGraphy': 'chassis_beegraphy', 'Suspensao_David': 'suspensao_david'},
    'M0_Nuno': {'Chassis_Base': 'chassis_m0', 'Suspensao_Nuno': 'suspensao_nuno'},
}
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def material(nome, cor, metal, rug):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    return m


AL = material('Aluminio', (0.80, 0.81, 0.83), 1.0, 0.36)
TI = material('Titanio', (0.52, 0.50, 0.47), 1.0, 0.38)
ACO = material('Ligacoes', (0.36, 0.37, 0.39), 1.0, 0.42)
RODA = material('Rodas', (0.055, 0.055, 0.06), 0.6, 0.5)
BRANCO = material('Branco', (0.82, 0.82, 0.80), 0.0, 0.45)
PRETO = material('Preto', (0.02, 0.02, 0.025), 0.2, 0.3)


def cadeia(o):
    n = []
    while o:
        n.append(re.sub(r'(:\d+)?(\.\d+)?$', '', o.name)); o = o.parent
    return n[::-1]


def classe(peca, nomes):
    """(objeto final, material) de uma malha, pelos nomes da montagem do CAD."""
    t = ' / '.join(nomes); ult = nomes[-1]
    if peca.startswith('chassis') or peca == 'diferencial':
        return peca, AL
    if peca == 'braco':
        return 'braco', AL
    if peca == 'mastro':
        if 'lente' in t: return 'mastro_lentes', PRETO
        if '/ camara' in t: return 'mastro_cabeca', BRANCO
        return 'mastro', ACO
    lado = 'esq' if re.search(r'Lado esquerdo|suspensao_esq', t) else 'dir'   # não basta «esq»: há uma «barra_esquerda» de cada lado
    if re.search(r'Rodas |rodas_', t): return 'rodas_' + lado, RODA
    if re.search(r'Joelho tras|JT_', t): return 'joelho_tras_' + lado, TI
    if re.search(r'Joelho frente|JF_', t): return 'joelho_frente_' + lado, TI
    if re.search(r'Barras |pecas_otimizadas', t): return 'barras_' + lado, AL
    if re.search(r'MAR-128_verde[12]_', t): return 'fixo_tras_' + lado, ACO     # Nuno: colar e cubo do joelho de trás, peças fixas
    return 'ligacoes_' + lado, ACO


for fonte, mapa in FONTES.items():
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ent, fonte + '.glb'))
    novos = [o for o in bpy.data.objects if o not in antes]
    grupos = {}
    # o STEP já vem com Z para cima: desfaz a rotação do importador e vira a frente (-X no CAD) para -Y
    R = Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'X')
    bpy.context.view_layer.update()
    for o in [o for o in novos if o.type == 'MESH']:
        nomes = cadeia(o)
        peca = next((v for k, v in mapa.items() if k in nomes), None)
        if peca:
            grupos.setdefault(peca, {}).setdefault(classe(peca, nomes), []).append((o, R @ o.matrix_world))
    for peca, cls in grupos.items():
        finais = []
        for (nome, mat), obs in cls.items():
            for x in bpy.context.selected_objects: x.select_set(False)
            for o, mw in obs:
                o.data = o.data.copy(); o.parent = None; o.matrix_world = mw
                o.data.materials.clear(); o.data.materials.append(mat)
                o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons))
                o.select_set(True)
            bpy.context.view_layer.objects.active = obs[0][0]
            if len(obs) > 1: bpy.ops.object.join()
            r = bpy.context.active_object
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            r.name = nome; finais.append(r)
        for x in bpy.context.selected_objects: x.select_set(False)
        for r in finais: r.select_set(True)
        f = os.path.join(saida, peca + '.glb')
        bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_yup=True, export_cameras=False, export_lights=False,
                                  export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6,
                                  export_draco_position_quantization=14, export_draco_normal_quantization=10)
        print('PECA', peca, round(os.path.getsize(f) / 1024), 'KB', [(r.name, len(r.data.polygons)) for r in finais])
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
