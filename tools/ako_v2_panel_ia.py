# Pantalla del panel de control de IA de AKO: anillo «ojo» cian con arcos, marcas y lecturas. RGB = color base y emisión.
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
W = H = 256
im = Image.new('RGB', (W, H), (4, 10, 16)); d = ImageDraw.Draw(im)
for k in range(0, W, 16): d.line([(k, 0), (k, H)], fill=(8, 22, 30)); d.line([(0, k), (W, k)], fill=(8, 22, 30))
cx, cy = 128, 112
C = (70, 230, 255); C2 = (30, 140, 190); A = (255, 190, 40)
for r, w, c in ((76, 3, C2), (62, 5, C), (44, 2, C2)): d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=c, width=w)
for a0 in range(0, 360, 45): d.arc([cx - 70, cy - 70, cx + 70, cy + 70], a0 + 6, a0 + 32, fill=C, width=4)
for a in range(0, 360, 10):
    t = math.radians(a); r0, r1 = (80, 88) if a % 30 == 0 else (80, 84)
    d.line([(cx + r0 * math.cos(t), cy + r0 * math.sin(t)), (cx + r1 * math.cos(t), cy + r1 * math.sin(t))], fill=C2, width=2)
d.ellipse([cx - 18, cy - 18, cx + 18, cy + 18], fill=(120, 240, 255)); d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], fill=(235, 255, 255))
d.arc([cx - 30, cy - 30, cx + 30, cy + 30], 200, 340, fill=A, width=3)
rng = np.random.default_rng(7)
for i in range(14):                                                    # barras de lectura
    h = int(rng.uniform(6, 30)); x = 18 + i * 16
    d.rectangle([x, 236 - h, x + 9, 236], fill=C if i % 5 else A)
for j in range(4): d.rectangle([12, 12 + j * 9, 12 + int(rng.uniform(20, 60)), 16 + j * 9], fill=C2)
for j in range(4): d.rectangle([W - 12 - int(rng.uniform(20, 60)), 12 + j * 9, W - 12, 16 + j * 9], fill=C2)
d.rectangle([2, 2, W - 3, H - 3], outline=C2, width=2)
g = im.filter(ImageFilter.GaussianBlur(3)); im = Image.blend(im, g, 0.0); im = Image.fromarray(np.maximum(np.array(im), (np.array(g) * 0.7).astype(np.uint8)))
im.save('/home/claude/ako2/ai_panel.png'); print('ok')
