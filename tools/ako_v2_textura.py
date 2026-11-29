# AKO v2d: textura del módulo de cabina con el lenguaje del casco (blanco, juntas negras, franjas amarillas ribeteadas
# en negro, registros, rótulos y algo de suciedad en los bajos), y textura de las lunas con reflejos pintados.
# Mapa: mitad superior = laterales (u = x de −0,65 a 0,15; v = y de 0 a 0,32); mitad inferior = techo (u = x; v = z de −0,2 a 0,2).
from PIL import Image, ImageDraw, ImageFilter, ImageFont
FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', 30); FS = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf', 20)
import numpy as np, random
W, H = 2048, 1024
rng = np.random.default_rng(5); random.seed(5)
base = np.zeros((H, W, 3), np.float32) + np.array([224, 226, 229], np.float32)
n = rng.normal(0, 1, (H // 8, W // 8)).astype(np.float32)
n = np.array(Image.fromarray(((n * 0.5 + 0.5).clip(0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC), np.float32) / 255 - 0.5
base += n[..., None] * 9                                                    # veladura suave como el casco
def X(x): return int((x + 0.65) / 0.80 * W)
def YS(y): return int(H / 2 - y / 0.32 * (H / 2))
def ZT(z): return int(H / 2 + (z + 0.2) / 0.4 * (H / 2))
for r in range(0, YS(0.0) - YS(0.10)):                                      # bajos algo más sucios (faldón)
    row = YS(0.0) - r; k = (1 - r / (YS(0.0) - YS(0.10))) ** 2
    base[row] = base[row] * (1 - 0.22 * k) + np.array([120, 112, 100]) * 0.22 * k
im = Image.fromarray(base.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
K = (28, 28, 30); G = (96, 100, 106); Y = (242, 196, 22)
LW = 4
def vline(x, y0, y1, c=K, w=LW): d.line([X(x), YS(y1), X(x), YS(y0)], fill=c, width=w)
def hline(y, x0, x1, c=K, w=LW): d.line([X(x0), YS(y), X(x1), YS(y)], fill=c, width=w)
def yband(y0, y1, x0, x1):                                                  # franja amarilla ribeteada en negro
    d.rectangle([X(x0), YS(y1), X(x1), YS(y0)], fill=Y); hline(y0, x0, x1, w=5); hline(y1, x0, x1, w=5)
# ---- laterales ----
hline(0.124, -0.62, 0.12, w=5)                                              # junta faldón / pared
hline(0.205, -0.42, -0.09); hline(0.262, -0.09, 0.12)
for x in (-0.50, -0.34, -0.215, -0.10, 0.01, 0.075): vline(x, 0.03, 0.124)  # placas del faldón
for x in (-0.12, 0.02, 0.09): vline(x, 0.124, 0.29)
for x0, x1 in ((-0.06, -0.01), (0.035, 0.07)):                              # registros
    d.rectangle([X(x0), YS(0.245), X(x1), YS(0.205)], outline=K, width=LW)
    for k in range(5): d.line([X(x0) + 14 + k * 14, YS(0.240), X(x0) + 14 + k * 14, YS(0.210)], fill=G, width=4)
for i in range(7):                                                          # cebreado amarillo/negro de aviso, popa del faldón
    xa = 0.03 + i * 0.012
    d.polygon([(X(xa), YS(0.06)), (X(xa + 0.006), YS(0.06)), (X(xa + 0.014), YS(0.10)), (X(xa + 0.008), YS(0.10))], fill=Y)
d.rectangle([X(0.03), YS(0.10), X(0.115), YS(0.06)], outline=K, width=LW)
for x in np.arange(-0.58, 0.12, 0.045):                                     # tornillería
    for y in (0.045, 0.110):
        d.ellipse([X(x) - 4, YS(y) - 4, X(x) + 4, YS(y) + 4], fill=G)
d.text((X(-0.47), YS(0.104)), 'AK-19', fill=K, font=FB); d.text((X(-0.30), YS(0.100)), 'CREW 2  ·  AKO RESEARCH', fill=K, font=FS)
d.text((X(-0.06), YS(0.198)), 'O2 / LIFE SUPPORT', fill=K, font=FS)
# ---- techo ----
for z in (-0.105, 0.105): d.line([X(-0.62), ZT(z), X(0.12), ZT(z)], fill=K, width=LW)
for x in (-0.50, -0.40, -0.03, 0.06): d.line([X(x), ZT(-0.16), X(x), ZT(0.16)], fill=K, width=LW)
d.rectangle([X(0.0), ZT(-0.07), X(0.09), ZT(0.07)], outline=K, width=5)      # escotilla del bloque alto
d.rectangle([X(0.012), ZT(-0.05), X(0.03), ZT(-0.02)], fill=Y, outline=K, width=3)
for x0 in (-0.56, -0.46):                                                   # marco del visor: placas con remaches
    for z in (-0.13, 0.13): d.ellipse([X(x0) - 5, ZT(z) - 5, X(x0) + 5, ZT(z) + 5], fill=G)
d.rectangle([X(-0.62), ZT(-0.16), X(-0.40), ZT(0.16)], outline=K, width=LW)
im = im.filter(ImageFilter.GaussianBlur(0.7))
im.save('/home/claude/ako2/cockpit_tex3.png')
# ---- lunas: cristal tintado con reflejos pintados (cielo arriba, dos barridos diagonales) ----
gw, gh = 256, 256
yy, xx = np.mgrid[0:gh, 0:gw].astype(np.float32) / gw
g = np.zeros((gh, gw, 3), np.float32)
g += np.array([10, 14, 20]) + (1 - yy)[..., None] * np.array([26, 36, 50])
for c, w, a in ((0.30, 0.06, 1.0), (0.48, 0.025, 0.7), (0.80, 0.10, 0.45)):
    t = np.exp(-((xx + yy * 0.55 - c - 0.25) / w) ** 2)
    g += t[..., None] * np.array([70, 92, 112]) * a
Image.fromarray(g.clip(0, 255).astype(np.uint8)).save('/home/claude/ako2/glass_tex.png')
print('ok')
