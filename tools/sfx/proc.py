# Procesa las grabaciones de Dear para SARUS: recorte, limpieza, compresión suave, normalización,
# bucles sin costura y codificación ligera (MP3 VBR, mono salvo el ambiente).
import subprocess, sys, json, os
import numpy as np

RAW = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SR = 44100
F = {k[:8]: os.path.join(RAW, k) for k in os.listdir(RAW)}

# nombre: (origen, inicio, fin, mono, LUFS objetivo, fundido entrada, fundido salida, bucle)
CUTS = {
  'engine':     ('3a55f627', 0.12, 2.95, True,  -20, 0.0, 0.0, 0.45),   # cama de turbina (bucle)
  'pass-1':     ('0d68a5d3', 1.55, 4.70, True,  -17, 0.25, 0.6, 0),     # pasadas: adelantamientos y naves que sobrevuelan
  'pass-2':     ('0d68a5d3', 5.55, 8.35, True,  -17, 0.25, 0.6, 0),
  'pass-3':     ('e7a05c17', 0.35, 2.90, True,  -17, 0.25, 0.6, 0),
  'pass-4':     ('e7a05c17', 3.55, 6.20, True,  -17, 0.25, 0.6, 0),
  'pass-5':     ('681ca188', 0.55, 4.45, True,  -17, 0.30, 0.7, 0),
  'impact':     ('85a45d29', 0.10, 1.90, True,  -15, 0.005, 0.6, 0),    # choques contra muro / naves
  'boom':       ('2f0c7519', 0.08, 2.20, True,  -15, 0.005, 0.8, 0),    # explosiones
  'riser':      ('2f0c7519', 1.70, 5.60, True,  -17, 0.4, 0.6, 0),      # cuenta atrás (pico ≈ 3,2 s, en el GO)
  'go':         ('8ffd1fbe', 4.70, 6.30, True,  -16, 0.03, 0.5, 0),     # salida
  'arrival':    ('8ffd1fbe', 0.05, 1.90, True,  -17, 0.02, 0.7, 0),     # apertura de la intro de fase
  'ambience':   ('c79e3512', 4.78, 29.85, False, -20, 0.0, 0.0, 2.0),   # cama de ambiente de las intros (bucle)
}

def decode(path, t0, t1, mono):
  ch = 1 if mono else 2
  af = 'highpass=f=32:poles=2,highpass=f=32:poles=2,lowpass=f=15500,' \
       'acompressor=threshold=-20dB:ratio=2.2:attack=8:release=160:makeup=1'
  cmd = ['ffmpeg', '-v', 'error', '-ss', str(t0), '-t', str(t1 - t0), '-i', path, '-af', af,
         '-ac', str(ch), '-ar', str(SR), '-f', 'f32le', '-']
  a = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)
  return a.reshape(-1, ch).copy()

def lufs(a):  # integrado aproximado (K sin puerta): suficiente para igualar entre sí
  ch = a.shape[1]
  cmd = ['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-', '-af', 'ebur128', '-f', 'null', '-']
  r = subprocess.run(cmd, input=a.astype(np.float32).tobytes(), capture_output=True)
  line = [l for l in r.stderr.decode().splitlines() if l.strip().startswith('I:')][-1]
  return float(line.split()[1])

def loopify(a, x):
  n = int(x * SR); L = len(a) - n
  r = np.linspace(0, 1, n)[:, None]
  head = a[:n] * np.sqrt(r) + a[L:] * np.sqrt(1 - r)      # potencia constante
  return np.concatenate([head, a[n:L]])

meta = {}
for name, (src, t0, t1, mono, target, fi, fo, loop) in CUTS.items():
  a = decode(F[src], t0, t1, mono)
  if name == 'engine':     # aplanar la caída de nivel de la toma para que el bucle no "respire"
    env = np.convolve(np.abs(a[:, 0]), np.ones(4410) / 4410, mode='same')
    a = a / np.maximum(env, env.mean() * 0.35)[:, None] * env.mean()
  if loop:
    a = loopify(a, loop)
    pad = int(0.1 * SR)           # pre/post-roll circular: el retardo del codificador MP3 no rompe el bucle
    a = np.concatenate([a[-pad:], a, a[:pad]])
  else:
    n = len(a); t = np.arange(n) / SR
    g = np.ones(n)
    if fi: g *= np.clip(t / fi, 0, 1)
    if fo: g *= np.clip((t[-1] - t) / fo, 0, 1) ** 1.5
    a = a * g[:, None]
  a *= 10 ** ((target - lufs(a)) / 20)
  pk = np.abs(a).max(); lim = 10 ** (-1.5 / 20)
  if pk > lim: a *= lim / pk
  ch = a.shape[1]
  out = os.path.join(OUT, f'sfx-{name}.mp3')
  q = '5' if mono else '7'
  subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-i', '-',
                  '-ar', '32000', '-c:a', 'libmp3lame', '-q:a', q, out],
                 input=a.astype(np.float32).tobytes(), check=True)
  meta[name] = {'src': src, 'dur': round(len(a) / SR, 3), 'loop': [0.1, round(len(a) / SR - 0.1, 4)] if loop else None,
                'kb': round(os.path.getsize(out) / 1024, 1)}
print(json.dumps(meta, indent=1))
print('total KB', round(sum(m['kb'] for m in meta.values()), 1))
