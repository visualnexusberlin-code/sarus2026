# AKO v2: la cabina pasa a ser el bloque superior central, estirado hacia delante hasta donde llegaba la cabina tándem;
# su cara frontal inclinada es el visor de la tripulación. Sustituye a la cabina tándem (cristal + bandas + raíles).
import numpy as np, trimesh, sys
from trimesh.visual.material import PBRMaterial
S = trimesh.load('/home/claude/work/ako_research.glb')
keep = {k: g for k, g in S.geometry.items() if g.visual.material.name in ('AKO_Ion', 'ako_hull')}
# v2b (Dear): escalonado. Tramo delantero más bajo (techo a la altura de la franja amarilla) y algo más estrecho, con el
# visor que arranca un poco más atrás; un escalón sube al bloque trasero, que conserva la altura del bloque original.
XF0, XF1, XS0, XS1 = -0.585, -0.405, -0.245, -0.205              # visor (pie y arista), escalón (pie y arista)
YF = 0.216
XS = [XF0, XF1, XS0, XS1, 0.06, 0.10]; YT = [0.100, YF, YF, 0.300, 0.300, 0.285]
YB = 0.094
def yt(x): return np.interp(x, XS, YT)
def kx(x): return np.interp(x, [XS0, XS1], [0.9, 1.0])               # tramo delantero algo más estrecho
def hw(y, x=0.0): return (0.186 - (y - YB) / (0.30 - YB) * 0.024) * kx(x)
CH = 0.016                                                             # chaflán entre techo y laterales
xs = np.r_[np.linspace(XF0, XF1, 12), np.linspace(XF1, XS0, 8)[1:], np.linspace(XS0, XS1, 5)[1:], np.linspace(XS1, 0.06, 14)[1:], np.linspace(0.06, 0.10, 4)[1:]]
def section(x):
    t = yt(x); top = max(t - CH, YB + 0.002); w0, w1 = hw(YB, x), hw(t, x)
    return np.array([[x, YB, -w0], [x, top, -w1], [x, t, -w1 + CH], [x, t, w1 - CH], [x, top, w1], [x, YB, w0]])
R = [section(x) for x in xs]; NS = 6
Vb = np.vstack(R); faces = {'body': [], 'visor_base': []}
for i in range(len(xs) - 1):
    for j in range(NS - 1):
        a = i * NS + j; b = a + 1; c = a + NS; d = c + 1
        quad = [[a, b, c], [b, d, c]]
        top = j in (1, 2, 3)                                           # chaflán izq., techo, chaflán der.
        xm = 0.5 * (xs[i] + xs[i + 1])
        faces['visor_base' if (top and (xm < XF1 or XS0 < xm < XS1)) else 'body'] += quad   # visor y cara del escalón, en grafito
# tapa trasera (dentro del bloque) y frontal (arista baja del visor)
for idx, flip in ((len(xs) - 1, False), (0, True)):
    base = idx * NS
    for j in range(1, NS - 1):
        tri = [base, base + j, base + j + 1]
        faces['body'].append(tri[::-1] if flip else tri)
from PIL import Image
TEX = Image.open('/home/claude/ako2/cockpit_tex.png')
def mk(fl, color, metal, rough, name, tex=False):
    m = trimesh.Trimesh(Vb, np.array(fl), process=False); m.remove_unreferenced_vertices(); m.fix_normals()
    if not tex:
        m.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(name=name, baseColorFactor=color, metallicFactor=metal, roughnessFactor=rough, doubleSided=False))
        return m
    m = m.unmerge_vertices() or m                                     # una cara, sus vértices: UV por cara sin costuras raras
    P = m.vertices; Fn = m.face_normals; uv = np.zeros((len(P), 2))
    for fi, f in enumerate(m.faces):
        side = abs(Fn[fi][2]) > abs(Fn[fi][1])
        for vi in f:
            x, y, z = P[vi]; u = (x + 0.65) / 0.80
            uv[vi] = (u, 0.5 + (y - 0.09) / 0.22 * 0.5) if side else (u, 0.5 - (z + 0.2) / 0.4 * 0.5)
    m.visual = trimesh.visual.TextureVisuals(uv=uv, material=PBRMaterial(name=name, baseColorTexture=TEX, baseColorFactor=[255, 255, 255, 255], metallicFactor=metal, roughnessFactor=rough, doubleSided=False))
    return m
body = mk(faces['body'], None, 0.35, 0.36, 'ako_cockpit_body', tex=True)
vbase = mk(faces['visor_base'], [40, 42, 46, 255], 0.6, 0.4, 'ako_cockpit_frame')
# visor: lámina de cristal negro sobre la cara inclinada, con marco gris grafito alrededor
def on_visor(x, z, x0, x1, y1, lift=0.0025):
    n = np.array([-(y1 - 0.100), x1 - x0, 0.0]); n /= np.linalg.norm(n)
    return np.array([x, yt(x), z]) + n * lift
def pane(x0, x1, xa, xb, y1, inset):
    gx = np.linspace(xa, xb, 8); gz = np.linspace(-1, 1, 9); V = []; F = []
    for i, x in enumerate(gx):
        wz = hw(yt(x), x) - CH - inset
        for u in gz: V.append(on_visor(x, u * wz, x0, x1, y1))
    for i in range(len(gx) - 1):
        for k in range(len(gz) - 1):
            a = i * len(gz) + k; b = a + 1; c = a + len(gz); d = c + 1; F += [[a, c, b], [b, c, d]]
    return V, F
GV, GF = pane(XF0, XF1, XF0 + 0.016, XF1 - 0.012, YF, 0.012)
glass = trimesh.Trimesh(np.array(GV), np.array(GF), process=False); glass.fix_normals()
if glass.face_normals[:, 1].mean() < 0: glass.invert()
glass.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(name='ako_canopy_glass', baseColorFactor=[6, 6, 8, 255], metallicFactor=0.25, roughnessFactor=0.05, doubleSided=False))
# franjas laterales: amarillo azufre a media altura y grafito abajo (como el resto de la librea)
def side_band(y0, y1, x0, x1, col, name, off=0.0018):
    V = []; F = []
    for s in (-1, 1):
        base = len(V)
        for x in (x0, x1):
            for y in (y0, y1):
                V.append([x, y, s * (hw(y, x) + off)])
        q = [[base, base + 2, base + 1], [base + 1, base + 2, base + 3]]
        F += q if s > 0 else [t[::-1] for t in q]
    m = trimesh.Trimesh(np.array(V), np.array(F), process=False)
    m.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(name=name, baseColorFactor=col, metallicFactor=0.3, roughnessFactor=0.4, doubleSided=True))
    return m
stripe = trimesh.util.concatenate([side_band(0.205, 0.226, XS1 + 0.004, 0.07, [242, 196, 22, 255], 'ako_cockpit_stripe'),
                                   side_band(0.168, 0.184, XF1 + 0.02, XS0 - 0.004, [242, 196, 22, 255], 'ako_cockpit_stripe')])
stripe.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(name='ako_cockpit_stripe', baseColorFactor=[242, 196, 22, 255], metallicFactor=0.3, roughnessFactor=0.4, doubleSided=True))
low = trimesh.util.concatenate([side_band(YB + 0.002, 0.128, x0, x1, [46, 48, 52, 255], 'ako_cockpit_low') for x0, x1 in ((XF0 + 0.06, XS0), (XS0, XS1), (XS1, 0.07))])
low.visual = trimesh.visual.TextureVisuals(material=PBRMaterial(name='ako_cockpit_low', baseColorFactor=[46, 48, 52, 255], metallicFactor=0.3, roughnessFactor=0.4, doubleSided=True))
sc = trimesh.Scene()
for k, g in keep.items(): sc.add_geometry(g, g.visual.material.name)
for g in (body, vbase, glass, stripe, low): sc.add_geometry(g, g.visual.material.name)
sc.export(sys.argv[1])
print('ok', sum(len(g.faces) for g in sc.geometry.values()), 'tris')
