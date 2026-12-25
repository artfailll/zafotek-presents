# Zafotek Presents 3B filmi. Blender 5 ile çalışır; tüm sahneler kodla kurulur.
# blender -b -P animasyon/film.py -- --cekim dj --cikti klasor --w 3840 --h 2160 [--ornek 24] [--kareler 10,40] [--reklam]
import bpy, bmesh, json, math, os, random, sys, argparse, time
from mathutils import Vector, Matrix, Euler
ap = argparse.ArgumentParser()
ap.add_argument('--cekim'); ap.add_argument('--cikti'); ap.add_argument('--w', type=int, default=3840); ap.add_argument('--h', type=int, default=2160)
ap.add_argument('--ornek', type=int, default=24); ap.add_argument('--kareler', default=''); ap.add_argument('--reklam', action='store_true'); ap.add_argument('--dizi', default='')
A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
KOK = os.path.dirname(os.path.abspath(__file__)); LOGO = json.load(open(os.path.join(KOK, 'logo.json')))
FPS = 30; DIK = A.h > A.w
# çekim: (filmdeki ilk kare, kare sayısı); zaman.js ile aynı kesimler
CEKIM = {'dj': (0, 45), 'sahne': (45, 30), 'mikrofon': (75, 15), 'hoparlor': (90, 15), 'disko': (105, 15), 'yuzuk': (120, 15), 'logo': (135, 195)}
rnd = random.Random(7)

def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v) + (1,)
TUR, LAC, KOYU, MAVI, BEYAZ, SEFTALI, KIZIL = map(lin, ('#ff6d15', '#0e1b3d', '#050a1a', '#3a6bff', '#ffffff', '#ffb885', '#c43f06'))
kis = lambda x, a=0., b=1.: min(b, max(a, x)); ara = lambda t, a, b: kis((t - a) / (b - a)); cik = lambda x: 1 - (1 - x) ** 4; yum = lambda x: x * x * (3 - 2 * x)
def gec(x): return 4 * x ** 3 if x < .5 else 1 - (-2 * x + 2) ** 3 / 2
def geri(x): return 1 + 2.3 * (x - 1) ** 3 + 1.3 * (x - 1) ** 2

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; KOL = S.collection
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'

def mal(ad, renk=BEYAZ, metal=0., puruz=.4, isik=0., isik_renk=None, kaplama=0.):
    m = bpy.data.materials.new(ad); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = renk; b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = puruz
    b.inputs['Emission Color'].default_value = isik_renk or renk; b.inputs['Emission Strength'].default_value = isik; b.inputs['Coat Weight'].default_value = kaplama
    return m
def huzme_mal(renk, guc):
    m = bpy.data.materials.new('huzme'); m.use_nodes = True; m.surface_render_method = 'BLENDED'; m.use_backface_culling = False
    n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); o = n.new('ShaderNodeOutputMaterial'); a = n.new('ShaderNodeAddShader'); t = n.new('ShaderNodeBsdfTransparent'); e = n.new('ShaderNodeEmission')
    e.inputs[0].default_value = renk; k = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); l.new(k.outputs['Generated'], s.inputs[0])
    p = n.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 2.2; l.new(s.outputs[2], p.inputs[0])
    w = n.new('ShaderNodeLayerWeight'); w.inputs[0].default_value = .5; i = n.new('ShaderNodeMath'); i.operation = 'SUBTRACT'; i.inputs[0].default_value = 1; l.new(w.outputs['Facing'], i.inputs[1])
    f = n.new('ShaderNodeMath'); f.operation = 'POWER'; f.inputs[1].default_value = 2.5; l.new(i.outputs[0], f.inputs[0])
    c = n.new('ShaderNodeMath'); c.operation = 'MULTIPLY'; l.new(p.outputs[0], c.inputs[0]); l.new(f.outputs[0], c.inputs[1])
    g = n.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.name = 'guc'; g.inputs[1].default_value = guc; l.new(c.outputs[0], g.inputs[0]); l.new(g.outputs[0], e.inputs[1])
    l.new(t.outputs[0], a.inputs[0]); l.new(e.outputs[0], a.inputs[1]); l.new(a.outputs[0], o.inputs[0]); return m
def nesne(ad, veri, m=None, yer=(0, 0, 0), don=(0, 0, 0), olc=(1, 1, 1), ust=None):
    o = bpy.data.objects.new(ad, veri); KOL.objects.link(o); o.location = yer; o.rotation_euler = don; o.scale = olc if hasattr(olc, '__len__') else (olc,) * 3; o.parent = ust
    if m and hasattr(veri, 'materials') and not len(veri.materials): veri.materials.append(m)
    return o
def ag(ad, kur, puruzsuz=True):
    me = bpy.data.meshes.new(ad); bm = bmesh.new(); kur(bm); bm.to_mesh(me); bm.free()
    if puruzsuz:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return me
kutu_ag = lambda x, y, z, pah=.03: ag('kutu', lambda bm: (bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((x, y, z, 1))), bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(pah, min(x, y, z) * .45), segments=3, profile=.7, affect='EDGES')) if pah else bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Diagonal((x, y, z, 1))), False)
kure_ag = lambda r, n=48: ag('kure', lambda bm: bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r))
def torna(profil, n=96):  # (yarıçap, z) profilini döndürür
    v, f = [], []
    for r, z in profil: v += [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), z) for i in range(n)]
    for k in range(len(profil) - 1): f += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    me = bpy.data.meshes.new('torna'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.set_sharp_from_angle(angle=.7); return me
silindir = lambda r, h, n=48: torna([(0, 0), (r - min(.02, r * .15), 0), (r, min(.02, r * .15)), (r, h - min(.02, r * .15)), (r - min(.02, r * .15), h), (0, h)], n)
def boru(noktalar, r, m, ust=None, yumusak=True):
    c = bpy.data.curves.new('boru', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('BEZIER' if yumusak else 'POLY')
    p = s.bezier_points if yumusak else s.points; p.add(len(noktalar) - 1)
    for q, n in zip(p, noktalar):
        q.co = n if yumusak else (*n, 1)
        if yumusak: q.handle_left_type = q.handle_right_type = 'AUTO'
    c.use_fill_caps = True; return nesne('boru', c, m, ust=ust)
def huzme(yer, don, r, boy, renk, guc, ust=None):  # tepe noktasında parlak, uçta sönen ışık konisi
    n = 40; v = [(.03 * r * math.cos(i * math.tau / n), .03 * r * math.sin(i * math.tau / n), 0) for i in range(n)] + [(r * math.cos(i * math.tau / n), r * math.sin(i * math.tau / n), -boy) for i in range(n)]
    me = bpy.data.meshes.new('huzme'); me.from_pydata(v, [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); me.polygons.foreach_set('use_smooth', [True] * n)
    o = nesne('huzme', me, huzme_mal(renk, guc), yer, don, ust=ust); o.visible_shadow = False; return o
def lamba(tur, yer, guc, renk=BEYAZ, boyut=1., hedef=None, aci=.8):
    l = bpy.data.lights.new('l', tur); l.energy = guc; l.color = renk[:3]
    if tur == 'AREA': l.size = boyut
    else: l.shadow_soft_size = boyut * .2
    if tur == 'SPOT': l.spot_size = aci; l.spot_blend = .5
    o = nesne('lamba', l, yer=yer)
    if hedef is not None: o.rotation_euler = (Vector(hedef) - Vector(yer)).to_track_quat('-Z', 'Y').to_euler()
    return o
def dunya(guc=.5, renk=(.35, .5, 1, 1), zemin=KOYU, dosya='studio.exr'):
    w = bpy.data.worlds.new('d'); S.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; n.clear()
    o = n.new('ShaderNodeOutputWorld'); m = n.new('ShaderNodeMixShader'); p = n.new('ShaderNodeLightPath'); a = n.new('ShaderNodeBackground'); b = n.new('ShaderNodeBackground'); b.inputs[0].default_value = zemin; a.inputs[1].default_value = guc
    yol = os.path.join(bpy.utils.system_resource('DATAFILES'), 'studiolights', 'world', dosya); e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(yol)
    c = n.new('ShaderNodeMix'); c.data_type = 'RGBA'; c.blend_type = 'MULTIPLY'; c.inputs[0].default_value = 1; c.inputs[7].default_value = renk; l.new(e.outputs[0], c.inputs[6]); l.new(c.outputs[2], a.inputs[0])
    l.new(p.outputs['Is Camera Ray'], m.inputs[0]); l.new(a.outputs[0], m.inputs[1]); l.new(b.outputs[0], m.inputs[2]); l.new(m.outputs[0], o.inputs[0])
def zemin(z=0, puruz=.22, renk=LAC, b=200, yakin=7, uzak=30):  # uzaklaştıkça fona karışır, ufuk çizgisi görünmez
    m = mal('zemin', renk, .3, puruz); n, l = m.node_tree.nodes, m.node_tree.links; o = n['Material Output']; g = n.new('ShaderNodeNewGeometry'); v = n.new('ShaderNodeVectorMath'); v.operation = 'LENGTH'; l.new(g.outputs['Position'], v.inputs[0])
    r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHSTEP'; r.inputs['From Min'].default_value = yakin; r.inputs['From Max'].default_value = uzak; l.new(v.outputs['Value'], r.inputs[0]); e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = KOYU; x = n.new('ShaderNodeMixShader')
    l.new(r.outputs[0], x.inputs[0]); l.new(n['Principled BSDF'].outputs[0], x.inputs[1]); l.new(e.outputs[0], x.inputs[2]); l.new(x.outputs[0], o.inputs[0]); return nesne('zemin', kutu_ag(b, b, .1, 0), m, (0, 0, z - .05))
KAM = bpy.data.cameras.new('kam'); KO = nesne('kam', KAM); S.camera = KO
def kamera(yer, hedef, mm=35, fst=None, yat=0., odak=None):
    KO.location = yer; q = (Vector(hedef) - Vector(yer)).to_track_quat('-Z', 'Y'); KO.rotation_mode = 'QUATERNION'; q = q @ Euler((0, 0, yat)).to_quaternion()
    if KO.rotation_quaternion.dot(q) < 0: q.negate()
    KO.rotation_quaternion = q; KAM.lens = mm; KAM.dof.use_dof = bool(fst)
    if fst: KAM.dof.aperture_fstop = fst; KAM.dof.focus_distance = odak or (Vector(hedef) - Vector(yer)).length

# --- logo yolları ---
def coz(d):
    import re
    t = re.findall(r'[MLHVAZ]|-?\d*\.?\d+', d); i = 0; x = y = 0.; hepsi, sp = [], []
    def say():
        nonlocal i; i += 1; return float(t[i - 1])
    while i < len(t):
        if t[i].isalpha(): k = t[i]; i += 1
        if k == 'Z': hepsi.append(sp); sp = []; continue
        if k == 'M':
            if sp: hepsi.append(sp)
            x, y = say(), say(); sp = [(x, y)]; k = 'L'; continue
        if k == 'L': x, y = say(), say()
        elif k == 'H': x = say()
        elif k == 'V': y = say()
        elif k == 'A':
            rx, ry, _, buyuk, yon, X, Y = (say() for _ in range(7)); x1, y1, x2, y2 = x / rx, y / ry, X / rx, Y / ry; dx, dy = x2 - x1, y2 - y1; q = math.hypot(dx, dy); h = math.sqrt(max(0, 1 - q * q / 4)); s = 1 if (buyuk != yon) else -1
            cx, cy = (x1 + x2) / 2 - s * h * dy / q, (y1 + y2) / 2 + s * h * dx / q; a0 = math.atan2(y1 - cy, x1 - cx); a1 = math.atan2(y2 - cy, x2 - cx)
            if yon and a1 < a0: a1 += math.tau
            if not yon and a1 > a0: a1 -= math.tau
            for j in range(1, 49): a = a0 + (a1 - a0) * j / 48; sp.append(((cx + math.cos(a)) * rx, (cy + math.sin(a)) * ry))
            x, y = X, Y; continue
        sp.append((x, y))
    if sp: hepsi.append(sp)
    for s in hepsi:
        while len(s) > 1 and math.dist(s[0], s[-1]) < .01: s.pop()
    return hepsi
def levha(ad, d, donustur, derin, pah, on, yan, yer=(0, 0, 0), ust=None):  # XZ düzleminde duran, -Y'ye bakan kalın logo parçası
    c = bpy.data.curves.new(ad, 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = derin / 2 - pah; c.bevel_depth = pah; c.bevel_resolution = 3; c.offset = -pah  # sivri uçlu parçada pah 0 olmalı
    for s in coz(d):
        sp = c.splines.new('POLY'); sp.points.add(len(s) - 1); sp.use_cyclic_u = True
        for p, (x, y) in zip(sp.points, s): X, Z = donustur(x, y); p.co = (X, Z, 0, 1)
    g = bpy.data.objects.new('g', c); KOL.objects.link(g); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(g.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(g)
    me.transform(Matrix.Rotation(math.pi / 2, 4, 'X')); me.materials.clear(); me.materials.append(yan); me.materials.append(on)
    for p in me.polygons: p.material_index = 1 if p.normal.y < -.98 else 0; p.use_smooth = False
    return nesne(ad, me, yer=yer, ust=ust)
IK = lambda x, y: ((x - 508) * .01, (512 - y) * .01)  # ikon koordinatı → metre
def amblem(olc, yer, don=(0, 0, 0), beyaz=None, tur=None, ust=None, derin=.6):
    k = nesne('amblem', None, yer=yer, don=don, olc=olc, ust=ust); b = beyaz or mal('ab', isik=.8); t = tur or mal('at', TUR, isik=.8)
    return k, levha('govde', LOGO['govde'], IK, derin, .05, b, b, ust=k), levha('yele', LOGO['yele'], IK, derin, 0, t, t, ust=k)

# --- insanlar ---
import numpy as np
_t = bmesh.new(); bmesh.ops.create_icosphere(_t, subdivisions=2, radius=1); KV = np.array([v.co[:] for v in _t.verts]); KF = np.array([[v.index for v in f.verts] for f in _t.faces]); _t.free()
class Yigin:  # küreleri tek seferde ağa çevirir
    def __init__(self): self.m = []; self.o = []
    def ag(self):
        m, o = np.array(self.m), np.array(self.o); v = (KV[None] * o[:, None] + m[:, None]).reshape(-1, 3); f = (KF[None] + (np.arange(len(m)) * len(KV))[:, None, None]).reshape(-1, 3); me = bpy.data.meshes.new('insan'); me.from_pydata(v.tolist(), [], f.tolist()); return me
def kapsul(bm, a, b, r1, r2, yassi=1.):  # yassi: y yönünde basıklık
    a, b = Vector(a), Vector(b); n = max(2, int((b - a).length / (min(r1, r2) * .22)))
    for i in range(n + 1): r = r1 + (r2 - r1) * i / n; bm.m.append(a.lerp(b, i / n)[:]); bm.o.append((r, r * yassi, r))
def el_ekle(bm, p, yon, y, r, acik):  # avuç, dört parmak, başparmak
    p = Vector(p); yon = Vector(yon).normalized(); yan = Vector((1, 0, 0)); yan = (yan - yon * yan.dot(yon)).normalized(); av = p + yon * .055
    for k in (-.02, 0, .02): kapsul(bm, p + yan * k * .7 + yon * .01, av + yan * k + yon * .02, .02, .021, .8)
    for i, k in enumerate((-.032, -.011, .011, .032)): t = av + yan * k + yon * .03; kapsul(bm, t, t + (yon + yan * k * (7 if acik else 1) + Vector((0, -.12 * r.random(), 0))).normalized() * (.062 if i in (1, 2) else .05), .0115, .0095)
    kapsul(bm, av - yan * y * .03 - yon * .02, av - yan * y * .066 + yon * .02, .013, .011)
def insan_ag(kol, tohum):
    r = random.Random(tohum); bm = Yigin(); s = .025 * r.uniform(-1, 1); kadin = tohum % 2 == 0; om = .165 if kadin else .19
    kapsul(bm, (s, 0, 1.655), (s, .01, 1.72), .082, .098, 1.12); kapsul(bm, (0, .01, 1.42), (s, .01, 1.6), .056, .052); kapsul(bm, (-om + .03, .01, 1.415), (om - .03, .01, 1.415), .07, .07, .9)
    kapsul(bm, (0, 0, 1.16), (0, 0, 1.33), .135 if kadin else .16, .165 if kadin else .185, .62); kapsul(bm, (0, 0, .95), (0, 0, 1.16), .17, .135 if kadin else .16, .68)
    sac = tohum % 3  # kısa, topuz, uzun
    kapsul(bm, (s, .03, 1.70), (s, .035, 1.755), .098, .094, 1.1)
    if sac == 1: kapsul(bm, (s, .09, 1.82), (s, .1, 1.84), .045, .045)
    if sac == 2: kapsul(bm, (s, .055, 1.72), (s * .5, .1, 1.42), .098, .075, .6)
    for y in (-1, 1):
        kapsul(bm, (y * .09, 0, .93), (y * .1, 0, .5), .1, .072); kapsul(bm, (y * .1, 0, .5), (y * .11, .01, .08), .068, .05); kapsul(bm, (y * .11, .02, .05), (y * .12, -.13, .04), .05, .04); k = kol[0 if y < 0 else 1]
        if k > 0: d = (y * (om + .09 + .05 * r.random()), -.06, 1.46 + .13 * k); e = (y * (om + .16 * r.random() - .02), -.1, 1.68 + .24 * k)
        else: d = (y * (om + .07), .02, 1.17); e = (y * (om + .06), -.1, .95)
        kapsul(bm, (y * om, .01, 1.415), d, .062, .046); kapsul(bm, d, e, .042, .028); el_ekle(bm, e, Vector(e) - Vector(d), y, r, r.random() > .35)
    me = bm.ag(); o = bpy.data.objects.new('i', me); KOL.objects.link(o); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .0085; u = o.modifiers.new('s', 'SMOOTH'); u.iterations = 5; u.factor = .5
    bpy.context.view_layer.update(); y = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); y.polygons.foreach_set('use_smooth', [True] * len(y.polygons)); return y
def bokeh(n, x, y, z, renkler, boy=(.05, .14), guc=9):
    ms = [mal('bokeh', r, isik=guc) for r in renkler]; me = [ag('b', lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)) for _ in ms]
    return [nesne('b', me[i % len(ms)], ms[i % len(ms)], (rnd.uniform(*x), rnd.uniform(*y), rnd.uniform(*z)), olc=rnd.uniform(*boy)) for i in range(n)]
vurus = lambda t: math.exp(-((t % .5)) * 9)  # t: film saati

# --- çekimler: kur() sahneyi hazırlar, poz(s, t) ile her kare ayarlanır; dönen liste anahtarlanacak özelliklerdir ---
def dj():
    dunya(.55); siyah = mal('govde', lin('#12182c'), .9, .32); koyu = mal('plak', lin('#07080d'), .1, .3, kaplama=.6); krom = mal('krom', lin('#dfe6f5'), 1, .12)
    n, l = koyu.node_tree.nodes, koyu.node_tree.links; tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.rings_direction = 'Z'; w.inputs['Scale'].default_value = 14; b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .35; b.inputs['Distance'].default_value = .01
    l.new(tc.outputs['Object'], w.inputs[0]); l.new(w.outputs[1], b.inputs['Height']); l.new(b.outputs[0], n['Principled BSDF'].inputs['Normal'])
    for i, x in enumerate((0, 6.3)):
        nesne('kasa', kutu_ag(3.9, 3.9, .4, .08), siyah, (x, 0, -.2)); nesne('tabla', torna([(0, 0), (1.62, 0), (1.66, .03), (1.66, .1), (1.6, .13), (0, .13)]), krom, (x, 0, 0))
    plaklar = []
    for x in (0, 6.3):
        p = nesne('plak', torna([(.56, .16), (.6, .165), (1.5, .165), (1.54, .15), (1.54, .13), (0, .13)], 160), koyu, (x, 0, 0)); nesne('etiket', torna([(0, .168), (.56, .168), (.57, .16)]), mal('etiket', TUR, 0, .45, .35), ust=p); nesne('mil', silindir(.035, .28), krom, ust=p)
        amblem(.1, (0, 0, .175), (-math.pi / 2, 0, 0), ust=p, derin=.1, tur=mal('l', LAC)); plaklar.append(p)
        nesne('kaide', silindir(.27, .3), siyah, (x + 1.55, 1.45, 0)); nesne('kaide2', silindir(.17, .42), krom, (x + 1.55, 1.45, 0)); boru([(x + 1.55, 1.45, .4), (x + 1.62, .3, .4), (x + 1.45, -.45, .36), (x + 1.02, -.92, .26)], .035, krom); nesne('kafa', kutu_ag(.13, .34, .09, .02), mal('kafa', TUR, .2, .3, .5), (x + .95, -1.0, .23), (0, 0, -.72))
        for i in range(60): a = i * math.tau / 60; nesne('n', kutu_ag(.012, .045, .045, 0) if not i else bpy.data.objects['n'].data, mal('n', SEFTALI, isik=4) if not i and x == 0 else None, (1.665 * math.cos(a), 1.665 * math.sin(a), .065), (0, 0, a), ust=p)
    nesne('mikser', kutu_ag(2.2, 3.9, .5, .08), siyah, (3.15, 0, -.15)); pad = []
    for i in range(4):
        for j in range(3): nesne('dugme', silindir(.12, .2), krom if j else mal('d', TUR, .3, .3), (2.42 + i * .48, 1.5 - j * .5, .1)); 
        nesne('yarik', kutu_ag(.05, 1.0, .01, 0), mal('y', KOYU), (2.42 + i * .48, -.45, .105)); nesne('fader', kutu_ag(.26, .15, .14, .03), krom, (2.42 + i * .48, -.45 + .35 * math.sin(i * 2.1), .17))
        for j in range(2): m = mal('pad', KOYU, 0, .35, 1, TUR if (i + j) % 2 else MAVI); nesne('pad', kutu_ag(.38, .3, .08, .03), m, (2.42 + i * .48, -1.25 - j * .37, .12)); pad.append(m)
    nesne('masa', kutu_ag(60, 60, .2, 0), mal('masa', KOYU, .5, .28), (0, 0, -.5)); bokeh(70, (-16, 22), (9, 20), (.5, 9), (TUR, MAVI, SEFTALI), (.08, .24), 7)
    ll = [lamba('AREA', (-5, 5, 4), 900, TUR, 3, (0, 0, 0)), lamba('AREA', (6, 4, 5), 700, MAVI, 3, (2, 0, 0)), lamba('AREA', (0, -5, 6), 160, BEYAZ, 3, (1, 0, 0))]; e0 = [x.data.energy for x in ll]
    def poz(s, t):
        g = 1 if A.reklam else ara(t, .12, .55) ** 1.5
        for x, e in zip(ll, e0): x.data.energy = e * g
        for i, p in enumerate(plaklar): p.rotation_euler.z = -s * 3.6 - i
        for i, m in enumerate(pad): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = g * (.15 + 6 * vurus(t) * (int(t * 4 + i * 3) % 3 == 0) + .5 * (i % 3 == 0))
        q = yum(s / (2 if A.reklam else 1.5)); u = 1.25 if DIK else 1
        kamera(((-2.7 + 3.9 * q) * 1, (-3.5 - .3 * q) * u, (.75 + 1.5 * q) * u), (.35 + 1.1 * q, -.1, .1), 32, 1.1, .06 - .1 * q)
    return poz, [(x.data, 'energy') for x in ll] + [(p, 'rotation_euler') for p in plaklar] + [(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value') for m in pad]

def sahne_kur(kalabalik=255):
    dunya(.05); zemin(0, .3, yakin=16, uzak=40); metal = mal('truss', lin('#8fa0c8'), 1, .35); kara = mal('kara', lin('#0b1020'), 0, .5)
    nesne('platform', kutu_ag(20, 8, 1.4, .05), kara, (0, 17, .7)); nesne('serit', kutu_ag(20, .06, .14, 0), mal('serit', TUR, isik=9), (0, 12.98, 1.3))
    for z in (8.2, 9): 
        for y in (13, 13.8): boru([(-11, y, z), (11, y, z)], .06, metal, yumusak=False)
    boru([p for i in range(23) for p in ((-11 + i, 13, 8.2 if i % 2 else 9), (-11 + i, 13.8, 9 if i % 2 else 8.2))], .03, metal, yumusak=False)
    for x in (-11, 11):
        for d in (0, .8): boru([(x + d, 13.4, 0), (x + d, 13.4, 9)], .07, metal, yumusak=False)
        boru([(x + .8 * (i % 2), 13.4, i * .6) for i in range(16)], .035, metal, yumusak=False)
        for i in range(5): nesne('dizi', kutu_ag(1.7, 1.0, .62, .05), kara, (x * .84, 13.0 - .05 * i * i, 7.4 - i * .66), (-.05 * i, 0, 0))
    ekran = []
    for i in range(15): m = mal('cubuk', BEYAZ, isik=1, isik_renk=TUR if i % 2 else MAVI); nesne('cubuk', kutu_ag(.3, .1, 5.6, .04), m, (-9.1 + i * 1.3, 20.5, 4.6)); ekran.append(m)
    nesne('led', kutu_ag(7.4, .2, 5.4, .03), mal('led', lin('#0a1536'), 0, .4, .5, LAC), (0, 19.8, 4.5)); am = amblem(.72, (0, 19.5, 4.45), beyaz=mal('eb', isik=2.6), tur=mal('et', TUR, isik=3.2))
    nesne('kabin', kutu_ag(3.6, 1.1, 1.15, .06), kara, (0, 14.4, 1.95)); nesne('kabinisik', kutu_ag(3.3, .05, .1, 0), mal('ki', SEFTALI, isik=10), (0, 13.83, 2.4)); d = nesne('dj', insan_ag((1, .55), 3), mal('djm', lin('#0a1024'), 0, .7), (0, 15.3, 1.4), (0, 0, 0), 1.15)
    kafalar = []
    for i in range(11):
        r = TUR if i % 2 else (.55, .7, 1, 1); k = nesne('kafa', kutu_ag(.36, .36, .5, .08), kara, (-9.5 + i * 1.9, 13.2, 7.85)); h = huzme((0, 0, -.2), (0, 0, 0), 1.35, 15, r, 1.5, k); nesne('mercek', silindir(.14, .04), mal('mr', r, isik=30), (0, 0, -.29), ust=k); kafalar.append((k, h))
    yer = [];
    for i in range(6): k = nesne('alt', None, yer=(-8.5 + i * 3.4, 18.8, 1.5), don=(math.pi, 0, 0)); h = huzme((0, 0, 0), (0, 0, 0), 1.1, 14, MAVI if i % 2 else TUR, .8, k); yer.append(k)
    im = mal('insan', lin('#0a1024'), 0, .8); ags = [insan_ag(k, i + 3) for i, k in enumerate(((1, 1), (1, 0), (0, .9), (.6, .9), (0, 0), (.9, .5), (0, 1), (.8, 0), (0, 0)))]; insanlar = []
    for i in range(kalabalik):
        satir = i // 15; x = (i % 15 - 7) * .84 + rnd.uniform(-.26, .26) + (satir % 2) * .4; y = 11.6 - satir * .95 + rnd.uniform(-.25, .25)
        o = nesne('k', ags[rnd.randrange(9)], im, (x, y, 0), (0, 0, math.pi + rnd.uniform(-.25, .25)), rnd.uniform(.93, 1.07)); insanlar.append((o, rnd.random(), rnd.uniform(.06, .22)))
    lamba('AREA', (-7, 12, 8), 3200, TUR, 3, (0, 4, 1)); lamba('AREA', (7, 12, 8), 3200, MAVI, 3, (0, 4, 1)); lamba('SPOT', (0, 9, 8), 900, SEFTALI, .5, (0, 15.3, 2.5), .5); lamba('AREA', (0, 12.5, 7), 1100, BEYAZ, 4, (0, 6, 1))
    def poz(s, t):
        for i, (k, h) in enumerate(kafalar): k.rotation_euler = (-.55 + .3 * math.sin(t * 2.2 + i * .5), .5 * math.sin(t * 2.6 + i * .9) , 0)
        for i, k in enumerate(yer): k.rotation_euler = (math.pi + .1, .4 * math.sin(t * 2 + i), 0)
        for i, m in enumerate(ekran): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .5 + 5 * max(0, math.sin(t * 9 - abs(i - 7) * .8)) ** 3 + 3 * vurus(t)
        for o, f, h in insanlar: o.location.z = h * abs(math.sin((t + f * .12) * math.tau))
        d.location.z = 1.4 + .06 * abs(math.sin(t * math.tau)); q = s / (2 if A.reklam else 1)
        kamera((-.5 + .7 * q, -7.5 + 5 * q, 2.7 + 1.0 * q + (.9 if DIK else 0)), (0, 14, 4.5 - .3 * q), 34 if not DIK else 38, None, .04 - .08 * q)
    return poz, [(k, 'rotation_euler') for k, _ in kafalar] + [(k, 'rotation_euler') for k in yer] + [(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value') for m in ekran] + [(o, 'location') for o, _, _ in insanlar] + [(d, 'location')]

def mikrofon():
    dunya(.9); krom = mal('krom', lin('#e8edf8'), 1, .14); mic = nesne('mic', None, don=(.35, .5, 0))
    ka = ag('k', lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)); k = nesne('kafes', ka, krom, ust=mic, olc=(1, 1, 1.08)); w = k.modifiers.new('w', 'WIREFRAME'); w.thickness = .026; w.use_even_offset = False
    nesne('ic', kure_ag(.955), mal('sunger', lin('#0a0f1e'), .2, .8), ust=mic, olc=(1, 1, 1.08)); nesne('bant', torna([(.99, -.1), (1.05, -.09), (1.07, -.05), (1.07, .05), (1.05, .09), (.99, .1)]), krom, ust=mic)
    nesne('yaka', torna([(.86, -.62), (.9, -.66), (.92, -.95), (.86, -1.02), (.72, -1.1)]), krom, ust=mic); nesne('cizgi', torna([(.925, -.74), (.94, -.76), (.94, -.84), (.925, -.86)]), mal('cz', TUR, isik=5), ust=mic)
    nesne('sap', torna([(.74, -1.05), (.72, -1.3), (.5, -4.6), (.46, -5.4), (.4, -5.5), (0, -5.5)]), mal('sap', lin('#10162a'), .7, .33, kaplama=.4), ust=mic)
    bokeh(90, (-15, 15), (9, 20), (-8, 10), (TUR, MAVI, SEFTALI, TUR), (.1, .3), 8); hz = [huzme((-7 + i * 3.5, 9, 8), (0, 0, 0), 1.8, 18, TUR if i % 2 else (.5, .65, 1, 1), .8) for i in range(5)]
    lamba('AREA', (-4, -1, 3), 420, TUR, 2, (0, 0, 0)); lamba('AREA', (4, 1.5, 2), 480, MAVI, 2, (0, 0, 0)); lamba('AREA', (0, -4, 4), 130, BEYAZ, 2, (0, 0, 0))
    def poz(s, t):
        mic.rotation_euler = (-.42, .62 - .12 * s, -.35 + s * .5); q = s if not A.reklam else s / 2
        for i, h in enumerate(hz): h.rotation_euler = (0, .4 * math.sin(t * 2.4 + i * 1.1), 0)
        u = 1.45 if DIK else 1; kamera(((.9 - 1.9 * q) * u, (-7.8 + 1.4 * q) * u, .3 - .5 * q), (-.45, 0, -.5), 42, .9, -.05)
    return poz, [(mic, 'rotation_euler')] + [(h, 'rotation_euler') for h in hz]

def hoparlor():
    dunya(.5); kasa = mal('kasa', lin('#111a36'), .3, .42); halka = mal('halka', lin('#e8edf8'), 1, .18); koni = mal('koni', lin('#26428f'), .1, .5); lastik = mal('lastik', lin('#07090f'), 0, .55); top = mal('top', TUR, .3, .25, .7, kaplama=.5); led = mal('led', TUR, isik=6)
    ka, ha, la, ko, to, vi = kutu_ag(2.9, 1.6, 2.9, .09), torna([(1.12, 0), (1.16, .07), (1.3, .07), (1.34, 0)]), torna([(.92, .0), (.96, .07), (1.04, .09), (1.12, .02)]), torna([(.34, -.34), (.6, -.2), (.94, .02)]), torna([(0, .02), (.13, 0), (.24, -.06), (.33, -.17), (.36, -.33)]), silindir(.06, .05); hareket = []
    for i in range(-3, 4):
        for j in range(-2, 3):
            x, z = i * 3.0, j * 3.0; nesne('kasa', ka, kasa, (x, .8, z)); k = nesne('on', None, yer=(x, -.01, z), don=(math.pi / 2, 0, 0)); nesne('cukur', silindir(1.13, .01), lastik, (0, 0, .001), ust=k); nesne('halka', ha, halka, ust=k); h = nesne('hareket', None, yer=(0, 0, .3), ust=k); nesne('l', la, lastik, ust=h, yer=(0, 0, -.22)); nesne('ko', ko, koni, ust=h, yer=(0, 0, -.1)); nesne('to', to, top, ust=h, yer=(0, 0, -.1)); hareket.append((h, i, j))
            for a in range(4): nesne('v', vi, halka, (1.22 * (1 if a % 2 else -1), 1.22 * (1 if a > 1 else -1), .01), ust=k)
    for i in range(-3, 3): nesne('isik', kutu_ag(.05, .05, 16, 0), led, ((i + .5) * 3, .12, 0))
    toz = bokeh(60, (-6, 6), (-6, -1), (-4, 4), (SEFTALI, TUR), (.008, .022), 10); y0 = [o.location.copy() for o in toz]
    lamba('AREA', (-6, -5, 5), 1100, TUR, 3, (0, 0, 0)); lamba('AREA', (6, -4, 1), 900, MAVI, 3, (0, 0, 0)); lamba('AREA', (0, -8, 3), 260, BEYAZ, 4, (0, 0, 0))
    def poz(s, t):
        v = vurus(t)
        for h, i, j in hareket: h.location.z = .3 + .17 * v * math.cos((t % .5) * 60) + .1 * v
        for o, p in zip(toz, y0): o.location = p + Vector((0, -2.2 * (t % .5) ** .4, .1 * math.sin(t * 3 + p.x)))
        q = s if not A.reklam else s / 2; kamera((-3.4 + 1.6 * q, -5.0 - .4 * q - .12 * v, -1.3 + 1.0 * q), (.5, 0, .25), 30, 2.4, -.12 + .1 * q)
    return poz, [(h, 'location') for h, _, _ in hareket] + [(o, 'location') for o in toz]

def disko():
    dunya(4.5, (.8, .85, 1, 1), dosya='interior.exr'); ayna = [mal('ayna', BEYAZ, 1, .04), mal('ayna2', lin('#ffc49a'), 1, .05), mal('ayna3', lin('#9db8ff'), 1, .05)]; top = nesne('top', None); nesne('cekirdek', kure_ag(1.96), mal('cek', KOYU, .5, .5), ust=top)
    v, f, m = [], [], []; satir = 26
    for i in range(satir):
        a, b = -math.pi / 2 + math.pi * (i + .06) / satir, -math.pi / 2 + math.pi * (i + .94) / satir; n = max(4, int(round(satir * 2 * math.cos((a + b) / 2))))
        for j in range(n):
            c, d = math.tau * (j + .05) / n, math.tau * (j + .95) / n; q = [Vector((math.cos(p) * math.cos(o), math.cos(p) * math.sin(o), math.sin(p))) * 2 for p, o in ((a, c), (a, d), (b, d), (b, c))]; orta = sum(q, Vector()) / 4; e = Euler([rnd.uniform(-.16, .16) for _ in range(3)]).to_matrix(); k = len(v); v += [orta + e @ (x - orta) for x in q]; f.append((k, k + 1, k + 2, k + 3)); m.append(rnd.choice((0, 0, 0, 0, 1, 2)))
    me = bpy.data.meshes.new('ayna'); me.from_pydata(v, [], f); [me.materials.append(x) for x in ayna]; me.polygons.foreach_set('material_index', m); nesne('ayna', me, ust=top); nesne('kapak', silindir(.3, .25), ayna[0], (0, 0, 1.93), ust=top); boru([(0, 0, 2.1), (0, 0, 12)], .04, ayna[0], yumusak=False)
    isin = nesne('isin', None)
    for i in range(22): d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, .7))).normalized(); huzme(d * 1.9, d.to_track_quat('-Z', 'Y').to_euler(), .55, 13, (TUR, BEYAZ, MAVI)[i % 3], .55, isin)
    bokeh(110, (-16, 16), (8, 18), (-8, 9), (TUR, SEFTALI, MAVI), (.06, .2), 8); lamba('SPOT', (-5, -6, 4), 1800, TUR, .5, (0, 0, 0)); lamba('SPOT', (6, -5, 3), 1800, (.6, .75, 1, 1), .5, (0, 0, 0)); lamba('SPOT', (0, -7, -4), 700, BEYAZ, .5, (0, 0, 0))
    def poz(s, t):
        top.rotation_euler.z = s * 1.3; isin.rotation_euler = (0, .1 * s, s * 1.0); q = s if not A.reklam else s / 2; u = 1.35 if DIK else 1; kamera(((-2.2 + 2.4 * q) * u, (-8.2 + 1.3 * q) * u, -1.9 + 1.0 * q), (.0, 0, .15), 36, 2, .1 - .12 * q)
    return poz, [(top, 'rotation_euler'), (isin, 'rotation_euler')]

def yuzuk():
    dunya(3.2, (1, .86, .74, 1), dosya='interior.exr'); altin = mal('altin', lin('#ffc061'), 1, .1); beyazaltin = mal('ba', lin('#fff0e0'), 1, .08); zemin(0, .14, lin('#1a2550'), yakin=3, uzak=16)
    halka = lambda R, r: torna([(R - r * .7, -r * 1.5), (R + r * .5, -r * 1.6), (R + r, -r), (R + r * 1.1, 0), (R + r, r), (R + r * .5, r * 1.6), (R - r * .7, r * 1.5), (R - r * .9, 0), (R - r * .7, -r * 1.5)], 160)
    a = nesne('y1', halka(1, .13), altin, (-.55, 0, 1.12), (math.pi / 2, .0, .35)); b = nesne('y2', halka(1, .1), beyazaltin, (.6, .1, 1.1), (math.pi / 2, 0, -.6))
    tas = nesne('tas', torna([(0, -.34), (.36, .06), (.38, .1), (.24, .24), (0, .24)], 12), mal('tas', BEYAZ, 1, .02, .15), ust=b, yer=(0, 1.36, 0), don=(-math.pi / 2, 0, 0)); tas.data.polygons.foreach_set('use_smooth', [False] * len(tas.data.polygons))
    for i in range(6): c = i * math.tau / 6; boru([(.2 * math.cos(c), -.14, .2 * math.sin(c)), (.39 * math.cos(c), .15, .39 * math.sin(c)), (.33 * math.cos(c), .22, .33 * math.sin(c))], .025, beyazaltin, tas).rotation_euler = (math.pi / 2, 0, 0)
    bokeh(120, (-13, 13), (7, 17), (.3, 8), (SEFTALI, TUR, BEYAZ, SEFTALI), (.05, .17), 9); yap = ag('yaprak', lambda bm: bmesh.ops.create_grid(bm, x_segments=6, y_segments=6, size=.16)); 
    for x in yap.vertices: r = max(.0, 1 - (x.co.x ** 2 + x.co.y ** 2) / .06); x.co.x *= .7; x.co.z = .5 * (x.co.x ** 2 + x.co.y ** 2) / .16
    ym = [mal('yp', lin(c), 0, .5) for c in ('#ffffff', '#ffd9c2', '#ff8a45')]; yaprak = []
    for i in range(46): me = yap.copy(); o = nesne('yp', me, ym[i % 3], (rnd.uniform(-5, 5), rnd.uniform(-1.5, 5), 0), (0, 0, 0), rnd.uniform(.7, 1.3)); yaprak.append((o, rnd.random() * 5, rnd.uniform(.8, 1.4)))
    lamba('AREA', (-3, -3, 4), 900, SEFTALI, 3, (0, 0, 1)); lamba('AREA', (4, 2, 4), 900, TUR, 3, (0, 0, 1)); lamba('AREA', (1, -5, 3), 420, BEYAZ, 3, (0, 0, 1)); lamba('AREA', (0, 0, 5), 300, SEFTALI, 3, (0, 0, 0))
    def poz(s, t):
        for o, f, h in yaprak: z = 4.5 - ((s * h + f) % 5); o.location.z = max(.03, z); o.rotation_euler = (s * 2 * h + f, s * 1.3 + f * 2, f) if z > .03 else (0, 0, f)
        b.rotation_euler = (math.pi / 2, .25 - s * .35, -.6); q = s if not A.reklam else s / 2; u = 1.6 if DIK else 1; kamera(((-1.6 + 1.7 * q) * u, (-6.0 + .7 * q) * u, 1.3 + .5 * q), (.1, 0, 1.3), 42, 1.2, .04)
    return poz, [(b, 'rotation_euler')] + [(o, k) for o, _, _ in yaprak for k in ('location', 'rotation_euler')]

def logo():
    # koordinat: logo 2000x1125 → metre, x-1000, yazının altı zemine yakın
    N = lambda x, y: ((x - 1000) * .01, (965 - y) * .01); dunya(.55); zemin(0, .16, yakin=5, uzak=22)
    yan = mal('yan', TUR, .55, .28, .12); on = bpy.data.materials.new('on'); on.use_nodes = True; n, l = on.node_tree.nodes, on.node_tree.links; p = n['Principled BSDF']; p.inputs['Roughness'].default_value = .35
    em = n.new('ShaderNodeMix'); em.data_type = 'RGBA'; em.inputs[7].default_value = BEYAZ; em.inputs[0].default_value = 1
    if A.dizi:  # harflerin içindeki kareler: yakında ekran izdüşümü, uzakta harflere yayılı şerit
        tc = n.new('ShaderNodeTexCoord'); sec = n.new('ShaderNodeMix'); sec.data_type = 'VECTOR'; mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (.5, .5, 0); g = n.new('ShaderNodeNewGeometry'); sx = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], sx.inputs[0]); co = n.new('ShaderNodeCombineXYZ')
        for i, (cik_, ek, bol) in enumerate(((0, 0, 7.64), (2, -1.49, 1.3))):
            t1 = n.new('ShaderNodeMath'); t1.operation = 'ADD'; t1.inputs[1].default_value = ek; t2 = n.new('ShaderNodeMath'); t2.operation = 'DIVIDE'; t2.inputs[1].default_value = bol; t3 = n.new('ShaderNodeMath'); t3.operation = 'ADD'; t3.inputs[1].default_value = .5; l.new(sx.outputs[cik_], t1.inputs[0]); l.new(t1.outputs[0], t2.inputs[0]); l.new(t2.outputs[0], t3.inputs[0]); l.new(t3.outputs[0], co.inputs[i])
        l.new(co.outputs[0], sec.inputs[4]); l.new(tc.outputs['Window'], sec.inputs[5]); im = n.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(A.dizi, '0135.jpg')); im.image.source = 'SEQUENCE'; im.image_user.frame_duration = 75; im.image_user.frame_start = 135; im.image_user.frame_offset = 134; im.image_user.use_auto_refresh = True; im.extension = 'EXTEND'; l.new(sec.outputs[1], im.inputs[0]); l.new(im.outputs[0], em.inputs[6])
    l.new(em.outputs[2], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .9; kr = n.new('ShaderNodeMix'); kr.data_type = 'RGBA'; kr.inputs[0].default_value = .8; kr.inputs[7].default_value = KOYU; l.new(em.outputs[2], kr.inputs[6]); l.new(kr.outputs[2], p.inputs['Base Color'])
    harf = [levha('harf%d' % i, d, N, .55, .025, on, yan) for i, d in enumerate(LOGO['harfler'])]
    bey = mal('gov', lin('#5a6072'), .0, .3, .9, BEYAZ); gyan = mal('gyan', lin('#c9d4f2'), .85, .22); G = lambda x, y: N(578.8 + x * .8235, 6.2 + y * .8235); govde = levha('govde', LOGO['govde'], G, .8, .035, bey, gyan)
    yon = mal('yon', lin('#6b2d08'), .0, .3, .9, TUR); mx, mz = G(616, 321); ex, ez = G(670, 251); fx, fz = G(562, 391); eksen = Vector((ex - fx, 0, ez - fz)).normalized()
    yele = levha('yele', LOGO['yele'], lambda x, y: (G(x, y)[0] - mx, G(x, y)[1] - mz), .8, 0, yon, mal('yyan', KIZIL, .6, .28), (mx, 0, mz)); yele.rotation_mode = 'QUATERNION'
    fo = bpy.data.fonts.load(os.path.join(KOK, 'yazi.woff2')); pre = []
    for h, x in zip('PRESENTS', (622, 727, 832, 934, 1036, 1138, 1246, 1346)):
        c = bpy.data.curves.new('p', 'FONT'); c.body = h; c.font = fo; c.size = .485; c.extrude = .06; c.bevel_depth = .006; pre.append(nesne('p', c, bey, (N(x, 0)[0], -.05, N(0, 944)[1]), (math.pi / 2, 0, 0)))
    hz = [huzme((-10 + i * 2.5, 7, -1.6), (math.pi, 0, 0), 2.2, 20, TUR if i % 2 else (.45, .6, 1, 1), .0) for i in range(9)]; isik = [h.active_material.node_tree.nodes['guc'].inputs[1] for h in hz]
    dalga = nesne('dalga', torna([(.97, .02), (1, .06), (1.03, .02)], 160), mal('dalga', SEFTALI, isik=0), (0, 0, .02)); dm = dalga.active_material.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']; dalga.active_material.surface_render_method = 'DITHERED'
    km = [mal('kv', r, isik=g) for r, g in ((TUR, 22), (SEFTALI, 26), (BEYAZ, 18))]; ka = ag('kv', lambda bm: bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1)); kv = []
    for i in range(190):
        a, e, h = rnd.uniform(0, math.tau), rnd.uniform(.05, 1.35), rnd.uniform(5, 19); o = nesne('kv', ka.copy(), km[i % 3]); o.rotation_mode = 'QUATERNION'; kv.append((o, Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e) * .7, math.sin(e))) * h, rnd.uniform(.7, 2.2), Vector((rnd.uniform(-2.6, 2.6), rnd.uniform(-.4, .4), rnd.choice((.1, 2.9)))), rnd.uniform(.012, .034)))
    cm = [mal('kf', c, .3, .35, .25) for c in (TUR, BEYAZ, SEFTALI, lin('#4f74e8'))]; ca = kutu_ag(.13, .075, .004, 0); kf = [(nesne('kf', ca.copy(), cm[i % 4]), Vector((rnd.uniform(-9, 9), rnd.uniform(-3.5, 5), rnd.uniform(9, 19))), rnd.uniform(1.5, 2.7), rnd.random() * 9) for i in range(300)]
    flas = lamba('POINT', (0, -2.5, 3), 0, SEFTALI, 3); lamba('AREA', (-7, -6, 7), 700, SEFTALI, 4, (0, 0, 3)); lamba('AREA', (8, -3, 5), 700, MAVI, 4, (0, 0, 3)); lamba('AREA', (0, 6, 9), 900, TUR, 5, (0, 0, 3)).data.specular_factor = 0
    gorunur = lambda o, a: setattr(o, 'scale', (1, 1, 1) if a else (.0001,) * 3)
    def poz(s, t):
        if A.reklam: t = 7 + s  # reklam kapanışı doğrudan logodan başlar
        g = t - 7; em.inputs[0].default_value = ara(t, 6.4, 6.85) if A.dizi else 1
        if A.dizi: sec.inputs[0].default_value = 1 if t < 5.62 else 0
        d = ara(t, 6.72, 7); govde.location = (0, 0, 11 * (1 - d * d)); gorunur(govde, t > 6.7)
        y = ara(t, 7.28, 7.95); yele.rotation_quaternion = Matrix.Rotation(-(1 - geri(y)) * 2.7, 4, eksen).to_quaternion(); yele.scale = (max(.0001, yum(ara(t, 7.26, 7.5))),) * 3
        for i, o in enumerate(pre): q = geri(ara(t, 7.7 + i * .05, 8.2 + i * .05)); o.scale = (max(.0001, q),) * 3
        for i, (h, k) in enumerate(zip(hz, isik)): h.rotation_euler = (math.pi - .12, .42 * math.sin(t * 1.1 + i * .8) + (i - 4) * .07, 0); k.default_value = .25 * ara(t, 5.4, 6.4) + 2.2 * math.exp(-max(0, g) * 2.2) * (g >= 0) + .55 * ara(g, 0, .1)
        q = cik(ara(g, 0, 1.1)); dalga.scale = (max(.001, q * 14) if q < .97 else .0001,) * 3; dm.default_value = 26 * (1 - q) ** 1.5 * (g >= 0); flas.data.energy = 9000 * math.exp(-max(0, g) * 7) * (g >= 0)
        for o, v, om, p0, b in kv:
            a = g / om
            if 0 <= a < 1: hzv = v * math.exp(-g * 1.4) + Vector((0, 0, -9 * g)); o.location = p0 + v * (1 - math.exp(-g * 1.4)) / 1.4 + Vector((0, 0, -4.5 * g * g)); o.location.z = abs(o.location.z); o.rotation_quaternion = hzv.to_track_quat('Z', 'Y'); r = b * (1 - a) ** .6; o.scale = (r, r, r * (1 + hzv.length * .9))
            else: o.scale = (.0001,) * 3
        for o, p0, hx, f in kf:
            z = p0.z - max(0, g - .1) * hx - 1.5 * (1 - math.exp(-max(0, g) * 2)); o.location = (p0.x + .35 * math.sin(t * 1.7 + f), p0.y, max(.01, z)); o.rotation_euler = (t * 4 + f, t * 3.1 + f * 2, f) if z > .01 else (0, 0, f)
        # kamera: T harfinin içinden geriye, çarpmada sarsıntı, sonra ağır yaklaşma
        k = 1.2 if DIK else 1; p1 = gec(ara(t, 4.2, 6.55)); uz = math.exp(math.log(2.6) * (1 - p1) + math.log(15.5 * k) * p1); a = .62 * (1 - p1) ** 1.2; yk = yum(ara(t, 6.5, 7.15)); hx, hz_ = 1.1 * (1 - p1), 1.6 + (3.95 - 1.6) * yk; uz += (18.6 * k - 15.5 * k) * yk - .32 * k * max(0, g)
        sar = math.exp(-max(0, g) * 5) * .16 * (g >= 0); a += .05 * math.sin((t - 7) * .55) * (g > 0) * k ** .5
        kamera((hx + math.sin(a) * uz + sar * math.sin(t * 91), -math.cos(a) * uz, hz_ + .5 * p1 + (1 - p1) * -.35 + sar * math.cos(t * 77)), (hx, 0, hz_ + sar * .4 * math.sin(t * 63)), 40, None if t > 6.3 else 5.6)
    hep = [(govde, 'location'), (govde, 'scale'), (yele, 'rotation_quaternion'), (yele, 'scale'), (dalga, 'scale'), (dm, 'default_value'), (flas.data, 'energy'), (em.inputs[0], 'default_value')] + [(o, 'scale') for o in pre] + [(h, 'rotation_euler') for h in hz] + [(k, 'default_value') for k in isik] + [(o, k) for o, *_ in kv for k in ('location', 'rotation_quaternion', 'scale')] + [(o, k) for o, *_ in kf for k in ('location', 'rotation_euler')]
    if A.dizi: hep.append((sec.inputs[0], 'default_value'))
    return poz, hep

# --- kurulum, anahtarlama, render ---
t0 = time.time(); poz, ozellik = {'dj': dj, 'sahne': sahne_kur, 'mikrofon': mikrofon, 'hoparlor': hoparlor, 'disko': disko, 'yuzuk': yuzuk, 'logo': logo}[A.cekim]()
ilk, adet = CEKIM[A.cekim]
if A.reklam: ilk, adet = 0, 90 if A.cekim == 'logo' else 66
r = S.render; r.engine = 'BLENDER_EEVEE'; r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = A.w, A.h, 100, FPS; r.image_settings.file_format = 'JPEG'; r.image_settings.quality = 96; r.use_motion_blur = True; r.motion_blur_shutter = .5
e = S.eevee; e.taa_render_samples = A.ornek; e.use_raytracing = True; e.ray_tracing_options.resolution_scale = '2'; e.use_shadows = True; e.shadow_ray_count = 1; e.shadow_step_count = 4; e.shadow_resolution_scale = .25; e.motion_blur_steps = 1
S.view_settings.view_transform = 'Khronos PBR Neutral'; S.view_settings.look = 'None'; KAM.clip_end = 300
kareler = [int(x) for x in A.kareler.split(',')] if A.kareler else list(range(ilk, ilk + adet)); ozellik += [(KO, 'location'), (KO, 'rotation_quaternion'), (KAM.dof, 'focus_distance')]
for f in sorted({k + d for k in kareler for d in (-1, 0, 1)}):
    poz(max(0, (f - ilk) / FPS), f / FPS)
    for o, k in ozellik: o.keyframe_insert(k, frame=f)
os.makedirs(A.cikti, exist_ok=True); print('KURULDU %.1f sn' % (time.time() - t0), flush=True)
for f in kareler:
    yol = os.path.join(A.cikti, '%04d.jpg' % f)
    if os.path.exists(yol): continue
    S.frame_set(f); r.filepath = yol + '.tmp.jpg'; t1 = time.time(); bpy.ops.render.render(write_still=True); os.replace(yol + '.tmp.jpg', yol); print('KARE %d %.2f sn' % (f, time.time() - t1), flush=True)
