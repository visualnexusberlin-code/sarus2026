# AKO v2d (Dear, 29-11): sin grises lisos — marco del visor y faldón en el blanco del casco con franjas amarillas
# ribeteadas en negro, lunas con reflejos y barniz, cantos negros alrededor de cada luna.
# Base: v2c, cabina escalonada refinada.
# - El bloque alto empieza a la altura de la «A» del rótulo lateral y su cara de escalón se inclina hacia atrás.
# - La cara del escalón es una segunda luna (cristal negro con los cantos blancos del bloque).
# - Visores laterales en dos tramos en el tramo bajo.
# - Cubierta del tramo bajo con detalle técnico: panel de IA, rejillas, pilotos rojo/azul/verde y tira de luz.
# - Integración: los laterales bajan con un faldón abocinado hasta posarse en el casco (antes quedaban al aire).
import numpy as np, trimesh, sys
from trimesh.visual.material import PBRMaterial
from PIL import Image
S = trimesh.load('/home/claude/work/ako_research.glb')
keep = {k: g for k, g in S.geometry.items() if g.visual.material.name in ('AKO_Ion', 'ako_hull')}
HULL = trimesh.util.concatenate([g for g in keep.values() if g.visual.material.name == 'ako_hull'])
def hull_y(x, z):
    loc, ri, _ = HULL.ray.intersects_location([[x, 1.0, z]], [[0, -1, 0]], multiple_hits=False)
    return float(loc[0, 1]) if len(loc) else None

XF0, XF1 = -0.585, -0.405              # visor: pie y arista
XS0, XS1 = -0.085, -0.030              # escalón: pie (sobre la «A») y arista, inclinado hacia atrás
YV, YF, YH = 0.100, 0.216, 0.300       # pie del visor, techo del tramo bajo, techo del bloque alto
XS = [XF0, XF1, XS0, XS1, 0.06, 0.10]; YT = [YV, YF, YF, YH, YH, 0.285]
YB = 0.094; YS = YB + 0.030; FL = 0.016; CH = 0.016
def yt(x): return np.interp(x, XS, YT)
def kx(x): return np.interp(x, [XS0, XS1], [0.9, 1.0])
def hw(y, x=0.0): return (0.186 - (y - YB) / (YH - YB) * 0.024) * kx(x)

xs = np.r_[np.linspace(XF0, XF1, 12), np.linspace(XF1, XS0, 14)[1:], np.linspace(XS0, XS1, 6)[1:], np.linspace(XS1, 0.06, 7)[1:], np.linspace(0.06, 0.10, 4)[1:]]
def section(x):
    t = yt(x); top = max(t - CH, YB + 0.004); w0, w1 = hw(YB, x), hw(t, x)
    ys = min(YS, top - 0.003); ws = hw(ys, x)
    hy = hull_y(x, w0 + FL); hy = 0.03 if hy is None else hy
    yb = max(min(hy - 0.008, YB), 0.02)
    P = [[x, yb, -(w0 + FL)], [x, ys, -ws], [x, top, -w1], [x, t, -w1 + CH], [x, t, w1 - CH], [x, top, w1], [x, ys, ws], [x, yb, w0 + FL]]
    return np.array(P)
NS = 8
Vb = np.vstack([section(x) for x in xs]); faces = {'body': [], 'frame': [], 'low': []}
for i in range(len(xs) - 1):
    xm = 0.5 * (xs[i] + xs[i + 1])
    for j in range(NS - 1):
        a = i * NS + j; b = a + 1; c = a + NS; d = c + 1
        quad = [[a, b, c], [b, d, c]]
        faces['body'] += quad                                                     # faldón, marco del visor y escalón: blanco del casco
for idx, flip in ((len(xs) - 1, False), (0, True)):
    base = idx * NS
    for j in range(1, NS - 1):
        tri = [base, base + j, base + j + 1]
        faces['body'].append(tri[::-1] if flip else tri)

TEX = Image.open('/home/claude/ako2/cockpit_tex3.png'); GT = Image.open('/home/claude/ako2/glass_tex.png')
def mat(name, col, metal=0.3, rough=0.4, em=None, tex=None, emtex=None, ds=False):
    kw = dict(name=name, baseColorFactor=col, metallicFactor=metal, roughnessFactor=rough, doubleSided=ds)
    if em is not None: kw['emissiveFactor'] = em
    if tex is not None: kw['baseColorTexture'] = tex
    if emtex is not None: kw['emissiveTexture'] = emtex
    return PBRMaterial(**kw)
def mk(fl, m, tex=False):
    g = trimesh.Trimesh(Vb, np.array(fl), process=False); g.remove_unreferenced_vertices(); g.fix_normals()
    if not tex:
        g.visual = trimesh.visual.TextureVisuals(material=m); return g
    g = g.unmerge_vertices() or g
    P = g.vertices; Fn = g.face_normals; uv = np.zeros((len(P), 2))
    for fi, f in enumerate(g.faces):
        side = abs(Fn[fi][2]) > abs(Fn[fi][1])
        for vi in f:
            x, y, z = P[vi]; u = (x + 0.65) / 0.80
            uv[vi] = (u, 0.5 + y / 0.32 * 0.5) if side else (u, 0.5 - (z + 0.2) / 0.4 * 0.5)
    g.visual = trimesh.visual.TextureVisuals(uv=uv, material=m); return g
GRAPH = [40, 42, 46, 255]
body = mk(faces['body'], mat('ako_cockpit_body', [255, 255, 255, 255], 0.03, 0.42, tex=TEX), tex=True)   # como el casco: casi sin metal

# lunas sobre caras inclinadas (visor frontal y cara del escalón)
def pane(x0, y0, x1, y1, xa, xb, inset, lift=0.0025):
    n = np.array([-(y1 - y0), x1 - x0, 0.0]); n /= np.linalg.norm(n)
    gx = np.linspace(xa, xb, 6); gz = np.linspace(-1, 1, 7); V = []; F = []; UV = []
    for i, x in enumerate(gx):
        wz = hw(yt(x), x) - CH - inset
        for k, u in enumerate(gz): V.append(np.array([x, yt(x), u * wz]) + n * lift); UV.append([k / (len(gz) - 1), 1 - i / (len(gx) - 1)])
    for i in range(len(gx) - 1):
        for k in range(len(gz) - 1):
            a = i * len(gz) + k; b = a + 1; c = a + len(gz); d = c + 1; F += [[a, c, b], [b, c, d]]
    g = trimesh.Trimesh(np.array(V), np.array(F), process=False)
    if g.face_normals[:, 1].mean() < 0: g.invert()
    g.visual = trimesh.visual.TextureVisuals(uv=np.array(UV)); return g
GLASS = mat('ako_canopy_glass', [255, 255, 255, 255], 0.3, 0.06, tex=GT)   # + barniz (clearcoat) al soldar
glass_parts = [pane(XF0, YV, XF1, YF, XF0 + 0.016, XF1 - 0.012, 0.012),
               pane(XS0, YF, XS1, YH, XS0 + 0.010, XS1 - 0.008, 0.014)]
edge_parts = [pane(XF0, YV, XF1, YF, XF0 + 0.010, XF1 - 0.006, 0.006, lift=0.0014),       # canto negro alrededor
              pane(XS0, YF, XS1, YH, XS0 + 0.005, XS1 - 0.003, 0.008, lift=0.0014)]

# visores laterales en dos tramos: paralelogramos inclinados como el visor
def vx(y): return XF0 + (y - YV) / (YF - YV) * (XF1 - XF0)
def side_quad(pts, off):
    V = []; F = []
    for s in (-1, 1):
        b = len(V)
        for x, y in pts: V.append([x, y, s * (hw(y, x) + off)])
        q = [[b, b + 1, b + 2], [b, b + 2, b + 3]]
        F += q if s > 0 else [t[::-1] for t in q]
    g = trimesh.Trimesh(np.array(V), np.array(F), process=False)
    g.visual = trimesh.visual.TextureVisuals(uv=np.array([[0, 0], [1, 0], [1, 1], [0, 1]] * 2, float)); return g
WY0, WY1 = 0.146, 0.193
wins = [(0.030, 0.185), (0.207, 0.300)]             # desplazamientos desde la línea del visor (delante, detrás)
for d0, d1 in wins:
    pts = [(vx(WY0) + d0, WY0), (vx(WY0) + d1, WY0), (vx(WY1) + d1, WY1), (vx(WY1) + d0, WY1)]
    glass_parts.append(side_quad(pts, 0.0024))
glass = trimesh.util.concatenate(glass_parts); glass.visual = trimesh.visual.TextureVisuals(uv=glass.visual.uv, material=GLASS)
fr = []
for d0, d1 in wins:
    e = 0.005; pts = [(vx(WY0 - e) + d0 - e, WY0 - e), (vx(WY0 - e) + d1 + e, WY0 - e), (vx(WY1 + e) + d1 + e, WY1 + e), (vx(WY1 + e) + d0 - e, WY1 + e)]
    fr.append(side_quad(pts, 0.0012))
BLK = mat('ako_cockpit_edge', [14, 14, 16, 255], 0.2, 0.35)
wframe = trimesh.util.concatenate(fr + edge_parts); wframe.visual = trimesh.visual.TextureVisuals(material=BLK)

# franjas laterales (subdivididas para seguir el ensanche del escalón)
def band(y0, y1, x0, x1, off=0.0018, n=10):
    V = []; F = []; X = np.linspace(x0, x1, n)
    for s in (-1, 1):
        b = len(V)
        for x in X:
            for y in (y0, y1): V.append([x, y, s * (hw(y, x) + off)])
        for i in range(n - 1):
            a = b + 2 * i; q = [[a, a + 2, a + 1], [a + 1, a + 2, a + 3]]
            F += q if s > 0 else [t[::-1] for t in q]
    return trimesh.Trimesh(np.array(V), np.array(F), process=False)
YEL = mat('ako_cockpit_stripe', [242, 196, 22, 255], 0.3, 0.4, ds=True)
XA = vx(0.132) + 0.012
stripe = trimesh.util.concatenate([band(0.128, 0.138, XA, 0.095, n=18), band(0.230, 0.244, XS1 + 0.006, 0.07, n=8)])
stripe.visual = trimesh.visual.TextureVisuals(material=YEL)
bk = trimesh.util.concatenate([band(0.124, 0.128, XA, 0.095, n=18), band(0.138, 0.1415, XA, 0.095, n=18),
                               band(0.226, 0.230, XS1 + 0.006, 0.07, n=8), band(0.244, 0.2475, XS1 + 0.006, 0.07, n=8)])
bk.visual = trimesh.visual.TextureVisuals(material=mat('ako_cockpit_edge', [14, 14, 16, 255], 0.2, 0.35, ds=True))

# cubierta del tramo bajo: panel de IA, rejillas, pilotos y tira de luz
def box(c, e, m):
    g = trimesh.creation.box(extents=e); g.apply_translation(c); g.visual = trimesh.visual.TextureVisuals(material=m); return g
DK = mat('ako_deck_dark', [18, 19, 22, 255], 0.5, 0.55)
GUN = mat('ako_deck_slat', [92, 96, 104, 255], 0.8, 0.32)
BEZ = mat('ako_cockpit_frame', GRAPH, 0.6, 0.4)
parts = []
Y = YF
parts.append(box([-0.262, Y + 0.0025, 0], [0.142, 0.005, 0.124], BEZ))            # marco del panel de IA
for s in (-1, 1):                                                                  # rejillas a ambos lados
    zc = s * 0.100
    parts.append(box([-0.262, Y + 0.0015, zc], [0.190, 0.003, 0.054], DK))
    for k in range(11):
        parts.append(box([-0.347 + k * 0.017, Y + 0.0045, zc], [0.006, 0.006, 0.046], GUN))
# pantalla del panel: cuadro con UV y textura emisiva
AI = Image.open('/home/claude/ako2/ai_panel.png')
sx0, sx1, sz = -0.326, -0.198, 0.054; sy = Y + 0.0054
scr = trimesh.Trimesh([[sx0, sy, -sz], [sx1, sy, -sz], [sx1, sy, sz], [sx0, sy, sz]], [[0, 2, 1], [0, 3, 2]], process=False)
scr.visual = trimesh.visual.TextureVisuals(uv=[[0, 1], [0, 0], [1, 0], [1, 1]], material=mat('ako_ai_screen', [255, 255, 255, 255], 0.0, 0.25, em=[1.0, 1.0, 1.0], tex=AI, emtex=AI))
if scr.face_normals[:, 1].mean() < 0: scr.invert()
parts.append(scr)
LED = {'r': mat('ako_led_red', [255, 40, 30, 255], 0.0, 0.3, em=[1.0, 0.12, 0.08]),
       'g': mat('ako_led_green', [40, 255, 90, 255], 0.0, 0.3, em=[0.12, 1.0, 0.3]),
       'b': mat('ako_led_blue', [40, 120, 255, 255], 0.0, 0.3, em=[0.15, 0.45, 1.0]),
       'c': mat('ako_led_cyan', [60, 220, 255, 255], 0.0, 0.3, em=[0.25, 0.85, 1.0])}
parts.append(box([XF1 + 0.022, Y + 0.004, 0.116], [0.024, 0.008, 0.020], LED['r']))   # babor (+z) rojo
parts.append(box([XF1 + 0.022, Y + 0.004, -0.116], [0.024, 0.008, 0.020], LED['g']))  # estribor (−z) verde
for k, c in enumerate('rbggbr'):                                                     # fila de estado ante el escalón
    z = -0.090 + k * 0.036
    parts.append(box([XS0 - 0.030, Y + 0.0045, z], [0.020, 0.009, 0.016], LED[c]))
parts.append(box([XS0 - 0.007, Y + 0.003, 0], [0.006, 0.006, 0.200], LED['c']))         # tira de luz al pie de la luna alta
deck = trimesh.util.concatenate([p for p in parts])

sc = trimesh.Scene()
for k, g in keep.items(): sc.add_geometry(g, g.visual.material.name)
for g in [body, glass, wframe, stripe, bk] + parts: sc.add_geometry(g)
sc.export(sys.argv[1])
print('ok', sum(len(g.faces) for g in sc.geometry.values()), 'tris')
