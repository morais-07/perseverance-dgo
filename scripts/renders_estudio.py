# Renders de estúdio do site: pares com a mesma câmara, a mesma luz e a mesma escala.
#   rovers : M0, M1 e M2 (16:9)      chassis : B1 e B2, no mesmo alumínio (16:10)
#   suspensoes : as três suspensões do M2, só o lado direito, no mesmo sítio de Marte (16:9)
#   joelhos    : os três joelhos de trás do M2 (1:1)      config : as 9 combinações do configurador (16:9)
# Uso: blender -b --factory-startup -P scripts/renders_estudio.py -- <rovers|chassis> <pasta> <largura> <amostras> <A.glb> <B.glb> [...]
#      ... -- <joelhos|config> <pasta> <largura> <amostras> public/models/config
#      ... -- suspensoes <pasta> <largura> <amostras> public/models/config <cena de Marte .blend>   (a cena sai do render_rover.py --modo blend)
import bpy, sys, os, math
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]
modo, pasta, larg, amostras, ficheiros = a[0], a[1], int(a[2]), int(a[3]), a[4:]
RAZAO = {'chassis': 10 / 16, 'joelhos': 1.0}.get(modo, 9 / 16)
if modo == 'suspensoes':
    bpy.ops.wm.open_mainfile(filepath=ficheiros[1])
else:
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
sc = bpy.context.scene


def material(nome, cor, metal, rug):
    m = bpy.data.materials.new(nome); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug
    return m


AL = material('Aluminio_Estudio', (0.82, 0.83, 0.85), 1.0, 0.34)
TI = material('Titanio_Estudio', (0.56, 0.54, 0.50), 1.0, 0.34)


def importar(f):
    antes = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    novos = [o for o in bpy.data.objects if o not in antes]
    ms = [o for o in novos if o.type == 'MESH']
    for o in ms:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    for o in novos:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    return ms


def caixa(ms):
    bpy.context.view_layer.update()
    P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    return Vector([min(p[i] for p in P) for i in range(3)]), Vector([max(p[i] for p in P) for i in range(3)]), P


def mover(ms, M):
    for o in ms: o.matrix_world = M @ o.matrix_world


def gpu():
    sc.render.engine = 'CYCLES'
    cp = bpy.context.preferences.addons['cycles'].preferences
    for dev in ('OPTIX', 'CUDA'):
        try:
            cp.compute_device_type = dev; cp.get_devices()
            for x in cp.devices: x.use = x.type != 'CPU'
            sc.cycles.device = 'GPU'
            break
        except Exception as e:
            print('GPU', e)
    sc.cycles.samples = amostras; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6


# ---------------------------------------------------------------- M2: peças do configurador
PESSOAS = ('rafael', 'david', 'nuno')
CHASSIS = ('m0', 'beegraphy', 'solidworks')
OTIMIZADAS = {'rafael': ('barras', 'joelho'), 'david': ('joelho',), 'nuno': ('barras', 'joelho')}
if modo in ('suspensoes', 'joelhos'):
    LARANJA = material('Otimizada', (1.0, 0.17, 0.0), 0.25, 0.42)
    METAL = material('Resto', (0.74, 0.75, 0.77), 0.9, 0.40)
    ESCURO = material('Roda_Estudio', (0.035, 0.035, 0.04), 0.4, 0.5)


def peca(nome):
    ms = importar(os.path.join(ficheiros[0], nome + '.glb'))
    for o in ms: o.name = nome + '.' + o.name.split('.')[0]
    return ms


def suspensoes():
    """Lado direito de cada suspensão, nas coordenadas do CAD: o pivô principal fica sempre no mesmo ponto da imagem."""
    import numpy as np
    sc.frame_set(1)
    for o in list(bpy.data.objects):
        if o.name.endswith('_marte') or o.type == 'CAMERA' or o.name == 'Alvo' or o.name in ['Pedra'] + ['Pedra.%03d' % i for i in range(1, 10)]:
            bpy.data.objects.remove(o)
    terr = bpy.data.objects['Terreno']; n = len(terr.data.vertices)
    co0 = np.empty(n * 3, np.float32); terr.data.vertices.foreach_get('co', co0); co0 = co0.reshape(-1, 3)
    modelos = {}
    for q in PESSOAS:
        ms = peca('suspensao_' + q)
        for o in [o for o in ms if o.name.endswith('_esq')]: bpy.data.objects.remove(o)
        ms = [o for o in bpy.data.objects if o.name.startswith('suspensao_%s.' % q)]
        mover(ms, Matrix.Rotation(math.radians(-90), 4, 'Z'))       # referencial do CAD: frente em -X, lado direito em -Y
        for o in ms:
            k = o.name.split('.')[1]
            o.data.materials[0] = ESCURO if k.startswith('rodas') else LARANJA if k.startswith(OTIMIZADAS[q]) else METAL
        modelos[q] = ms
    bpy.context.view_layer.update()
    # ponto mais baixo de cada roda, para o chão ficar encostado às rodas
    baixo = {}
    for q, ms in modelos.items():
        r = next(o for o in ms if '.rodas' in o.name)
        P = np.array([tuple(r.matrix_world @ v.co) for v in r.data.vertices])
        baixo[q] = [float(P[(P[:, 0] > a_) & (P[:, 0] < b_), 2].min()) for a_, b_ in ((-1.6, -0.6), (-0.4, 0.7), (0.7, 1.7))]
        print('RODAS', q, baixo[q], P.min(0).round(3), P.max(0).round(3))
    d0 = np.hypot(np.maximum(abs(co0[:, 0] - 0.05) - 2.2, 0), np.maximum(abs(co0[:, 1] + 1.0) - 1.1, 0))
    w = np.clip(1 - d0 / 2.2, 0, 1); w = w * w * (3 - 2 * w)
    nivel = float(co0[w > 0.99, 2].mean())
    sobe = nivel - float(np.mean(baixo['rafael']))                 # igual nos três
    for ms in modelos.values(): mover(ms, Matrix.Translation((0, 0, sobe)))

    cd = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cd.lens = 42; cd.clip_end = 4000
    d = Vector((-0.22, -1.0, 0.17)).normalized()
    pts = [p for ms in modelos.values() for p in caixa(ms)[2]]
    c = (Vector([min(p[i] for p in pts) for i in range(3)]) + Vector([max(p[i] for p in pts) for i in range(3)])) / 2
    cam.location = c + d * 9; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    r = sc.render
    r.resolution_x, r.resolution_y, r.resolution_percentage = larg, round(larg * RAZAO), 100
    for _ in range(5):
        bpy.context.view_layer.update()
        uv = [world_to_camera_view(sc, cam, p) for p in pts]
        u0, u1 = min(q.x for q in uv), max(q.x for q in uv); v0, v1 = min(q.y for q in uv), max(q.y for q in uv)
        cam.location = c + (cam.location - c) * max((u1 - u0) / 0.86, (v1 - v0) / 0.80)
        cd.shift_x += (u0 + u1) / 2 - 0.5; cd.shift_y += ((v0 + v1) / 2 - 0.42) * RAZAO
    gpu(); r.film_transparent = False; r.use_motion_blur = False
    sc.cycles.volume_step_rate = 4
    r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGB'
    pivo = world_to_camera_view(sc, cam, Vector((-0.196, -0.70, 0.218 + sobe)))
    print('PIVO na imagem', round(pivo.x, 4), round(pivo.y, 4))
    for q in PESSOAS:
        zg = np.interp(co0[:, 0], [-1.1, 0.11, 1.178], [z + sobe + 0.012 for z in baixo[q]])
        co = co0.copy()
        co[:, 2] = co0[:, 2] * (1 - w) + (zg + 0.15 * (co0[:, 2] - nivel)) * w
        terr.data.vertices.foreach_set('co', co.ravel()); terr.data.update()
        for k, ms in modelos.items():
            for o in ms: o.hide_render = k != q
        r.filepath = os.path.join(pasta, 'susp_%s.png' % q)
        bpy.ops.render.render(write_still=True); print('RENDER', r.filepath)


if modo == 'suspensoes':
    suspensoes()
    sys.exit()

NOMES = None
if modo == 'joelhos':
    MODELOS, NOMES = [], ['joelho_' + q for q in PESSOAS]
    for q in PESSOAS:
        ms = peca('suspensao_' + q)
        fica = [o for o in ms if o.name.endswith(('.joelho_tras_dir', '.fixo_tras_dir'))]
        for o in ms:
            if o not in fica: bpy.data.objects.remove(o)
        for o in fica: o.data.materials[0] = METAL if '.fixo' in o.name else LARANJA
        mover(fica, Matrix.Rotation(math.radians(-90), 4, 'Z'))
        MODELOS.append(fica)
elif modo == 'config':
    comuns = {n: peca(n) for n in ('diferencial', 'braco', 'mastro')}
    P = {k: peca(k) for k in ['chassis_' + x for x in CHASSIS] + ['suspensao_' + x for x in PESSOAS]}
    COMBOS = [(x, y) for x in CHASSIS for y in PESSOAS]; NOMES = ['config_%s_%s' % z for z in COMBOS]
    MODELOS = [P['chassis_' + x] + P['suspensao_' + y] + sum(comuns.values(), []) for x, y in COMBOS]
else:
    MODELOS = [importar(f) for f in ficheiros]
if modo == 'joelhos':
    d = Vector((-0.75, -1.0, 0.30)).normalized(); lente, ocup = 70, 0.86
elif modo == 'config':
    d = Vector((1.0, -1.25, 0.50)).normalized(); lente, ocup = 60, 0.94
elif modo == 'rovers':
    for f, ms in zip(ficheiros, MODELOS):                     # rodas no chão e centradas
        if 'perseverance_dgo' in f:
            mover(ms, Matrix.Rotation(math.radians(-90), 4, 'Z'))   # M0: frente em +X -> -Y, como o M1 e o M2
        rod = [o for o in ms if o.data.materials and o.data.materials[0] and 'roda' in o.data.materials[0].name.lower() and max(o.dimensions) > 0.4]
        mn, mx, _ = caixa(rod); g0, _, _ = caixa(ms)
        mover(ms, Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -g0.z)))
    for o in [o for ms in MODELOS for o in ms if o.data.materials and o.data.materials[0]]:
        n = o.data.materials[0].name
        if n in ('Chassis_M2', 'Aluminio_Barras'): o.data.materials[0] = AL
        elif n == 'Titanio_Joelhos': o.data.materials[0] = TI
    d = Vector((1.0, -1.25, 0.50)).normalized(); lente, ocup = 60, 0.92
else:
    for ms in MODELOS:
        mover(ms, Matrix.Rotation(math.radians(-90), 4, 'X'))   # o STEP já vem com z para cima
        mn, mx, _ = caixa(ms)
        # comprimento para +Y, frente para a câmara, assente no chão
        mover(ms, Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z)))
        mover(ms, Matrix.Rotation(math.radians(90), 4, 'Z'))
        for o in ms:
            o.data.materials.clear(); o.data.materials.append(AL)
            for p in o.data.polygons: p.use_smooth = True
            bpy.context.view_layer.objects.active = o
            for x in bpy.context.selected_objects: x.select_set(False)
            o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=0.6)
    d = Vector((1.0, -1.15, 0.62)).normalized(); lente, ocup = 60, 0.86

# câmara única que apanha todos os modelos
pts = [p for ms in MODELOS for p in caixa(ms)[2]]
c = sum(pts, Vector()) / len(pts)
cd = bpy.data.cameras.new('Cam'); cam = bpy.data.objects.new('Cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cd.lens = lente; cam.location = c + d * 8
cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = larg, round(larg * RAZAO), 100
for _ in range(6):
    bpy.context.view_layer.update()
    uv = [world_to_camera_view(sc, cam, p) for p in pts]
    u0, u1 = min(q.x for q in uv), max(q.x for q in uv); v0, v1 = min(q.y for q in uv), max(q.y for q in uv)
    cd.shift_x += (u0 + u1) / 2 - 0.5; cd.shift_y += ((v0 + v1) / 2 - 0.5) * RAZAO
    k = max((u1 - u0) / ocup, (v1 - v0) / ocup)
    cam.location = c + (cam.location - c) * k

# luz de estúdio: ambiente em gradiente, luz principal quente e contorno frio
w = bpy.data.worlds.new('Estudio'); sc.world = w; w.use_nodes = True; T = w.node_tree; T.nodes.clear()
def no(t): return T.nodes.new(t)
tc, sp, mp, cr, bg, wo = no('ShaderNodeTexCoord'), no('ShaderNodeSeparateXYZ'), no('ShaderNodeMapRange'), no('ShaderNodeValToRGB'), no('ShaderNodeBackground'), no('ShaderNodeOutputWorld')
mp.inputs['From Min'].default_value = -1
cr.color_ramp.elements[0].position = 0.40; cr.color_ramp.elements[0].color = (0.03, 0.03, 0.036, 1)
cr.color_ramp.elements[1].position = 0.78; cr.color_ramp.elements[1].color = (1, 1, 1, 1)
T.links.new(tc.outputs['Generated'], sp.inputs[0]); T.links.new(sp.outputs['Z'], mp.inputs['Value'])
T.links.new(mp.outputs[0], cr.inputs[0]); T.links.new(cr.outputs[0], bg.inputs[0]); T.links.new(bg.outputs[0], wo.inputs[0])
bg.inputs[1].default_value = 0.8
def luz(nome, de, energia, cor, ang):
    l = bpy.data.lights.new(nome, 'SUN'); o = bpy.data.objects.new(nome, l); sc.collection.objects.link(o)
    l.energy, l.color, l.angle = energia, cor, math.radians(ang)
    o.rotation_euler = (-Vector(de)).to_track_quat('-Z', 'Y').to_euler()
luz('Principal', (0.5, -1.6, 1.5), 3.6, (1.0, 0.93, 0.85), 8)
luz('Contorno', (-1.2, 0.9, 0.7), 3.2, (0.80, 0.88, 1.0), 5)

gpu()
r.use_persistent_data = True
r.film_transparent = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
BRACO = {o.name: o.matrix_world.copy() for o in bpy.data.objects if o.name.startswith(('braco.', 'mastro.'))}
for i, ms in enumerate(MODELOS):
    for outro in MODELOS:
        for o in outro: o.hide_render = True
    for o in ms: o.hide_render = False
    for n, mw in BRACO.items():      # no BeeGraphy o braço e o mastro estão noutro sítio (deslocamento do CAD, em mm)
        dx, dy, dz = ((0, 191, -67) if n.startswith('braco') else (11, -442, -8)) if modo == 'config' and COMBOS[i][0] == 'beegraphy' else (0, 0, 0)
        bpy.data.objects[n].matrix_world = Matrix.Translation((-dy / 1000, dx / 1000, dz / 1000)) @ mw
    r.filepath = os.path.join(pasta, f'{NOMES[i] if NOMES else f"{modo}_{i}"}.png')
    bpy.ops.render.render(write_still=True)
    print('RENDER', r.filepath)
