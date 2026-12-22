# Renders de estúdio do site: pares com a mesma câmara, a mesma luz e a mesma escala.
#   rovers : M0, M1 e M2 (16:9)      chassis : B1 e B2, no mesmo alumínio (16:10)
# Uso: blender -b --factory-startup -P scripts/renders_estudio.py -- <rovers|chassis> <pasta> <largura> <amostras> <A.glb> <B.glb> [...]
import bpy, sys, os, math
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
a = sys.argv[sys.argv.index('--') + 1:]
modo, pasta, larg, amostras, ficheiros = a[0], a[1], int(a[2]), int(a[3]), a[4:]
RAZAO = 9 / 16 if modo == 'rovers' else 10 / 16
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


MODELOS = [importar(f) for f in ficheiros]
if modo == 'rovers':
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

r.engine = 'CYCLES'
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
r.use_persistent_data = True
r.film_transparent = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'
for i, ms in enumerate(MODELOS):
    for outro in MODELOS:
        for o in outro: o.hide_render = outro is not ms
    r.filepath = os.path.join(pasta, f'{modo}_{i}.png')
    bpy.ops.render.render(write_still=True)
    print('RENDER', r.filepath)
