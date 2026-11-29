# Textura del módulo de cabina de AKO v2: paneles blancos con juntas grises, registros y tornillería (mitad de arriba: laterales,
# u = x, v = y; mitad de abajo: techo, u = x, v = z). Mismo lenguaje que el casco (Meshy) para que no parezca una caja lisa.
from PIL import Image, ImageDraw, ImageFilter
import random
W, H = 1024, 512
im = Image.new('RGB', (W, H), (226, 228, 232)); d = ImageDraw.Draw(im); random.seed(23)
L = (120, 124, 130); D = (70, 74, 80)
def X(x): return int((x + 0.65) / 0.80 * W)
# laterales (v: 0 abajo → y; mitad superior de la imagen, invertida)
def YS(y): return int(H / 2 - (y - 0.09) / 0.22 * (H / 2))
for x in (-0.36, -0.22, -0.08, 0.02):
    d.line([X(x), YS(0.13), X(x), YS(0.29)], fill=L, width=3)
for y in (0.13, 0.245):
    d.line([X(-0.62), YS(y), X(0.10), YS(y)], fill=L, width=3)
for x0 in (-0.33, -0.19):            # rejillas de ventilación
    for k in range(6): d.line([X(x0) + k * 7, YS(0.235), X(x0) + k * 7, YS(0.205)], fill=D, width=3)
for x0, y0 in ((-0.05, 0.19), (0.05, 0.19)):
    d.rectangle([X(x0) - 18, YS(y0) - 14, X(x0) + 18, YS(y0) + 14], outline=L, width=3)
for x in (-0.40, -0.28, -0.16, -0.04, 0.06):
    for y in (0.14, 0.235): d.ellipse([X(x) - 3, YS(y) - 3, X(x) + 3, YS(y) + 3], fill=D)
d.text((X(-0.12), YS(0.165)), 'AK-19  CREW 2', fill=(60, 62, 66))
# techo (z de −0,2 a 0,2 en la mitad inferior)
def ZT(z): return int(H / 2 + (z + 0.2) / 0.4 * (H / 2))
for z in (-0.09, 0.09): d.line([X(-0.43), ZT(z), X(0.10), ZT(z)], fill=L, width=3)
for x in (-0.30, -0.12, 0.02): d.line([X(x), ZT(-0.16), X(x), ZT(0.16)], fill=L, width=3)
d.rectangle([X(-0.27), ZT(-0.06), X(-0.15), ZT(0.06)], outline=D, width=4)          # escotilla
d.rectangle([X(-0.10), ZT(-0.035), X(-0.02), ZT(0.035)], fill=(242, 196, 22))      # placa amarilla
for x in (-0.38, -0.05):
    for z in (-0.12, 0.12): d.ellipse([X(x) - 3, ZT(z) - 3, X(x) + 3, ZT(z) + 3], fill=D)
im = im.filter(ImageFilter.GaussianBlur(0.6))
im.save('/home/claude/ako2/cockpit_tex.png'); print('ok')
