// Hologramas de estación (Atlas del piloto, 2266). Uno por fase.
// Como en los emblemas de Grecia Eterna: no ilustran el lugar, se comportan como él.
// Cada uno es un pequeño sistema de partículas en 2D con mezcla aditiva, barrido de proyector y un ciclo que se entiende solo.
import { L as tr } from './i18n.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const CY = [127, 232, 255];
function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
function sphere(n) { const o = [], g = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * g; o.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return o; }
const rotY = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, y, -x * s + z * c]; };
const rotX = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [x, y * c - z * s, y * s + z * c]; };
const rotZ = ([x, y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c, z]; };
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const fmt = (n, d = 0) => n.toLocaleString(tr('es-ES', 'en-GB'), { maximumFractionDigits: d, minimumFractionDigits: d });
// vista inclinada: mundo con y arriba y z hacia quien mira → pantalla (y hacia abajo); z de salida = profundidad (positiva, delante)
const proj = (p, pitch) => { const c = Math.cos(pitch), s = Math.sin(pitch); return { x: p[0], y: -p[1] * c + p[2] * s, z: p[2] * c + p[1] * s }; };

// ─────────────────────────────────────────── escenas
const KINDS = {
  // SELENE · la Luna: rotación síncrona y el segundo y pico de la luz
  saturn(R) {
    const ES = sphere(260).map((p) => ({ p, land: Math.sin(p[0] * 5 + p[1] * 3) + Math.sin(p[2] * 4 - p[1] * 6) > 0.7 }));
    const MS = sphere(140).map((p) => ({ p, mare: p[0] > 0.55 && Math.abs(p[1]) < 0.6 }));
    return (c, t) => {
      const k = c.k, E = [-0.55 * k, 0, 0], Rm = 1.3 * k, pitch = 0.42, th = t * TAU / 14;
      c.ell(E[0], 0, Rm, Rm * Math.sin(pitch), [150, 170, 190], 0.18, 1, [3, 5]);
      const Mw = [E[0] + Math.cos(th) * Rm, 0, Math.sin(th) * Rm], Mp = proj(Mw, pitch);
      const drawMoon = () => {
        for (const q of MS) { const v = rotY(q.p, Math.PI - th), w = proj(v, pitch); if (w.z < -0.05) continue;
          c.dot(Mp.x + w.x * 0.15, Mp.y + w.y * 0.15, q.mare ? 1.7 : 1.3, q.mare ? [255, 236, 200] : [170, 176, 188], (q.mare ? 1 : 0.55) * (0.5 + 0.5 * w.z)); }
      };
      if (Mp.z < 0) drawMoon();
      for (const q of ES) { const v = rotY(rotZ(q.p, -0.41), t * 0.9), w = proj(v, pitch); if (w.z < -0.05) continue;
        c.dot(E[0] + w.x * 0.32, w.y * 0.32, 1.5, q.land ? [120, 220, 150] : [80, 150, 255], 0.45 + 0.55 * w.z); }
      c.glow(E[0], 0, 0.5, [80, 150, 255], 0.1);
      if (Mp.z >= 0) drawMoon();
      // pulso de luz: tarda 1,3 s de verdad
      const u = (t % 5) / 1.3;
      if (u <= 1) { for (let i = 0; i < 8; i++) { const f = clamp(u - i * 0.02, 0, 1); c.dot(lerp(E[0], Mp.x, f), lerp(0, Mp.y, f), 2 - i * 0.2, [255, 250, 220], (1 - i / 8) * 0.9); }
        c.text(lerp(E[0], Mp.x, u), lerp(0, Mp.y, u) - 0.16, `${fmt(u * 1.3, 1)} s`, [255, 250, 220], 0.9, 'center'); }
      else if (u < 1.8) c.text(Mp.x, Mp.y - 0.24, '1,3 s · 384.400 km'.replace('1,3', fmt(1.3, 1)).replace('384.400', fmt(384400)), [255, 250, 220], 0.8 * (1 - (u - 1) / 0.8), 'center');
      c.text(E[0], 0.48, tr('Tierra', 'Earth'), CY, 0.6, 'center');
      c.text(Mp.x, Mp.y + 0.26, tr('Luna · siempre la misma cara', 'Moon · always the same face'), CY, 0.6, 'center');
    };
  },

  // ARCADIA · la Tierra: las estaciones vienen de la inclinación, no de la distancia
  arcadia(R) {
    const S = sphere(420), BER = 52.5 * Math.PI / 180, eps = 23.44 * Math.PI / 180;
    const ring = []; for (let i = 0; i < 64; i++) { const a = i / 64 * TAU; ring.push([Math.cos(BER) * Math.cos(a), Math.sin(BER), Math.cos(BER) * Math.sin(a)]); }
    return (c, t) => {
      const k = c.k, A = 1.25 * k, pitch = 0.78, th = t * TAU / 18, r = 0.3;
      c.glow(0, 0, 0.42, [255, 190, 90], 0.5); c.dot(0, 0, 5, [255, 230, 170], 0.9);
      c.ell(0, 0, A, A * Math.sin(pitch), [255, 210, 150], 0.2, 1, [3, 5]);
      const P = [Math.cos(th) * A, 0, Math.sin(th) * A], Pp = proj(P, pitch), sun = [-Math.cos(th), 0, -Math.sin(th)];
      const spin = t * 2.2;
      for (const p0 of S) { const n = rotZ(rotY(p0, spin), -eps), w = proj(n, pitch); if (w.z < -0.02) continue;
        const l = dot3(n, sun), lit = sm((l + 0.08) / 0.16);
        c.dot(Pp.x + w.x * r, Pp.y + w.y * r, 1.5, mixc([40, 60, 120], [120, 195, 255], lit), (0.3 + 0.7 * lit) * (0.55 + 0.45 * w.z)); }
      // la latitud de Berlín: el tramo iluminado es la duración del día
      let lit = 0;
      for (const p0 of ring) { const n = rotZ(rotY(p0, spin), -eps), w = proj(n, pitch), l = dot3(n, sun) > 0; if (l) lit++;
        if (w.z < -0.02) continue; c.dot(Pp.x + w.x * r, Pp.y + w.y * r, 1.2, [255, 200, 110], l ? 0.95 : 0.2); }
      const ax = rotZ([0, 1, 0], -eps), a1 = proj(ax, pitch);
      c.line(Pp.x - a1.x * r * 1.5, Pp.y - a1.y * r * 1.5, Pp.x + a1.x * r * 1.5, Pp.y + a1.y * r * 1.5, CY, 0.5, 1);
      const hours = lit / 64 * 24;
      c.text(-c.W + 0.08, -0.82, `${tr('DÍA EN BERLÍN', 'DAY IN BERLIN')} ≈ ${fmt(hours, 0)} h`, [255, 200, 110], 0.9, 'left');
      c.text(-A - 0.05, 0.05, tr('junio', 'June'), CY, 0.5, 'right'); c.text(A + 0.05, 0.05, tr('diciembre', 'December'), CY, 0.5, 'left');
      c.text(Pp.x + a1.x * r * 1.6, Pp.y + a1.y * r * 1.6 - 0.05, '23,4°'.replace(',', tr(',', '.')), CY, 0.6, 'center');
    };
  },

  // OLYMPUS · Marte: un volcán enorme que a escala real es casi plano
  olympus(R) {
    const H = (x) => { const a = Math.abs(x); if (a > 300) return 0; let h = a > 272 ? 6 * sm((300 - a) / 28) : 6 + 16 * (1 - Math.pow(a / 272, 1.25)); if (a < 42) h -= 3 * (1 - (a / 42) ** 2); return h; };
    const EV = (x) => Math.max(0, 8.85 * (1 - Math.abs(x - 410) / 28));
    const fill = []; for (let i = 0; i < 520; i++) fill.push([R() * 640 - 320, R()]);
    const fillE = []; for (let i = 0; i < 40; i++) fillE.push([382 + R() * 56, R()]);
    return (c, t) => {
      const k = c.k, X = (km) => (km - 55) * 2.95 * k / 760, y0 = 0.62, ph = (t % 14) / 14;
      const m = ph < 0.3 ? 0 : ph < 0.45 ? sm((ph - 0.3) / 0.15) : ph < 0.85 ? 1 : 1 - sm((ph - 0.85) / 0.15);
      const vs = lerp(2.95 * k / 760, 2.95 * k / 760 * 10, m) * (k < 0.8 ? 0.8 / k : 1), Y = (h) => y0 - h * Math.min(vs, 1.1 / 22);
      c.line(X(-330), y0, X(460), y0, [255, 170, 110], 0.35, 1);
      for (let x = -305; x <= 305; x += 2.5) c.dot(X(x), Y(H(x)), 1.3, [255, 150, 90], 0.85);
      for (const [x, f] of fill) { const h = H(x); if (h <= 0) continue; c.dot(X(x), Y(h * f), 1, [200, 100, 60], 0.3); }
      for (let x = 380; x <= 440; x += 1.5) c.dot(X(x), Y(EV(x)), 1.2, [230, 240, 255], 0.85);
      for (const [x, f] of fillE) c.dot(X(x), Y(EV(x) * f), 1, [170, 190, 220], 0.3);
      c.line(X(-330), Y(8.85), X(460), Y(8.85), [230, 240, 255], 0.2, 1, [2, 5]);
      c.text(X(0), Y(22) - 0.1, 'Olympus Mons · 22 km', [255, 180, 120], 0.85, 'center');
      c.text(X(410), Y(8.85) - 0.1, 'Everest · 8,8 km'.replace(',', tr(',', '.')), [230, 240, 255], 0.75, 'center');
      c.text(X(0), y0 + 0.18, `600 km`, CY, 0.55, 'center');
      c.text(-c.W + 0.08, -0.82, m < 0.5 ? tr('ESCALA REAL', 'TRUE SCALE') : tr('RELIEVE ×10', 'RELIEF ×10'), CY, 0.75, 'left');
    };
  },

  // NUEVA ITAKA · órbita cislunar: los cinco puntos de Lagrange, vistos desde un marco que gira con la Luna
  itaka(R) {
    const tad = []; for (let i = 0; i < 90; i++) tad.push({ s: i % 2 ? 1 : -1, A: 0.08 + R() * 0.38, ph: R() * TAU, w: 0.35 + R() * 0.15, dr: (R() - 0.5) * 0.06 });
    const stars = []; for (let i = 0; i < 70; i++) stars.push({ a: R() * TAU, r: 0.4 + R() * 2.2 });
    const drift = []; for (let i = 0; i < 14; i++) drift.push({ t0: R() * 6, dir: R() < 0.5 ? -1 : 1 });
    return (c, t) => {
      const k = c.k, D = 1.12 * k, Ex = -0.5 * k, Mx = Ex + D, Lx = [Ex + 0.849 * D, Ex + 1.168 * D, Ex - 1.005 * D];
      for (const s of stars) { const a = s.a - t * 0.06; c.dot(Ex + Math.cos(a) * s.r, Math.sin(a) * s.r * 0.9, 0.7, [200, 210, 230], 0.25); }
      c.ell(Ex, 0, D, D * 0.9, CY, 0.14, 1, [3, 6]);
      c.glow(Ex, 0, 0.3, [80, 150, 255], 0.25); c.dot(Ex, 0, 6, [110, 180, 255], 0.9); c.dot(Mx, 0, 3.2, [220, 225, 235], 0.9);
      for (const p of tad) { const a = p.s * Math.PI / 3 + p.A * Math.sin(p.w * t + p.ph), r = D * (1 + p.dr * Math.sin(2 * (p.w * t + p.ph)));
        c.dot(Ex + Math.cos(a) * r, -Math.sin(a) * r * 0.9, 1.1, [180, 240, 255], 0.55); }
      // L1 y L2: una estación da vueltas pequeñas y corrige; el polvo suelto se escapa
      [0, 1].forEach((j) => { const a = t * 1.6 + j * 2; const x = Lx[j] + Math.cos(a) * 0.045, y = Math.sin(a) * 0.08;
        c.dot(x, y, 2.4, [255, 220, 160], 0.95); if ((t + j) % 2.4 < 0.15) c.glow(x, y, 0.06, [255, 220, 160], 0.6); });
      for (const d of drift) { const u = ((t + d.t0) % 6) / 6; c.dot(Lx[0] + d.dir * u * u * 0.5, Math.sin(d.t0 * 9) * u * 0.08, 1, [180, 240, 255], 0.6 * (1 - u)); }
      const L = [[Lx[0], 0], [Lx[1], 0], [Lx[2], 0], [Ex + D * 0.5, -D * 0.866 * 0.9], [Ex + D * 0.5, D * 0.866 * 0.9]];
      L.forEach(([x, y], i) => { c.ring(x, y, 0.05, CY, 0.6); c.text(x, y + (i === 4 ? 0.17 : -0.1), `L${i + 1}`, CY, 0.85, 'center'); });
      c.text(Ex, 0.24, tr('Tierra', 'Earth'), CY, 0.55, 'center'); c.text(Mx, 0.2, tr('Luna', 'Moon'), CY, 0.55, 'center');
    };
  },

  // THARSIS · Marte: una tormenta de polvo que envuelve el planeta; solo asoman los volcanes
  tharsis(R) {
    const S = sphere(900).map((p) => ({ p, alb: 0.5 + 0.5 * Math.sin(p[0] * 4.1 + Math.sin(p[2] * 3) * 2) * Math.cos(p[1] * 3.3 - p[2] * 2), n: R() }));
    const ll = (lat, lon) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; };
    const V = [['Olympus', ll(18.6, -133.8)], ['Ascraeus', ll(11.8, -104.5)], ['Pavonis', ll(1.5, -113)], ['Arsia', ll(-8.3, -120.1)]];
    const O = ll(-25, -60);
    return (c, t) => {
      const ph = (t % 16) / 16, al = ph < 0.08 ? 0 : ph < 0.55 ? sm((ph - 0.08) / 0.47) * Math.PI : ph < 0.75 ? Math.PI : Math.PI * (1 - sm((ph - 0.75) / 0.25));
      const rot = -3.75 + Math.sin(t * 0.25) * 0.4, Rr = 0.78, tilt = 0.25;
      for (const q of S) { const n = rotX(rotY(q.p, rot), tilt); if (n[2] < 0) continue;
        const cov = Math.acos(clamp(dot3(q.p, O), -1, 1)) < al - q.n * 0.3;
        if (cov) { const h = 1.03 + 0.05 * Math.sin(t * 2 + q.n * 30); c.dot(n[0] * Rr * h, -n[1] * Rr * h, 1.7, [245, 185, 125], 0.6 * (0.45 + 0.55 * n[2])); }
        else c.dot(n[0] * Rr, -n[1] * Rr, 1.5, mixc([150, 60, 35], [240, 130, 75], q.alb), 0.95 * (0.4 + 0.6 * n[2])); }
      for (const [name, p] of V) { const n = rotX(rotY(p, rot), tilt); if (n[2] < 0.1) continue; const x = n[0] * Rr * 1.07, y = -n[1] * Rr * 1.07;
        c.dot(x, y, 2.4, [255, 235, 200], 0.95); c.glow(x, y, 0.06, [255, 220, 170], 0.4);
        if (name === 'Olympus') c.text(x - 0.08, y - 0.06, 'Olympus Mons', [255, 225, 190], 0.8, 'right'); }
      c.glow(0, 0, 1.0, [240, 150, 90], 0.08);
      c.text(c.W - 0.1, -0.82, al > 2.8 ? tr('TORMENTA GLOBAL', 'GLOBAL STORM') : al > 0.2 ? tr('TORMENTA CRECIENDO', 'STORM GROWING') : tr('CIELO LIMPIO', 'CLEAR SKY'), CY, 0.75, 'right');
    };
  },

  // FOBOS · cae en espiral hacia Marte y, pasado el límite de Roche, se deshace en un anillo
  phobos(R) {
    const MS = sphere(500); const ringP = []; for (let i = 0; i < 260; i++) ringP.push({ dw: (R() - 0.5) * 0.9, dr: (R() - 0.5) * 0.08, k: R() });
    let ang = 0, last = 0, br = null; const trail = [];
    return (c, t) => {
      const dt = clamp(t - last, 0, 0.1); last = t; const ph = (t % 15) / 15, k = c.k, pitch = 0.95, Rm = 0.34;
      if (ph < 0.02) { trail.length = 0; br = null; }
      const r = ph < 0.72 ? lerp(1.2 * k, 0.58, Math.pow(ph / 0.72, 1.6)) : 0.58, w = 1.5 * Math.pow(1.2 * k / r, 1.5);
      ang += w * dt;
      for (const p0 of MS) { const n = rotY(p0, t * 0.45); const v = proj(n, pitch); if (v.z < 0) continue; c.dot(v.x * Rm, v.y * Rm, 1.4, [225, 120, 75], 0.4 + 0.6 * v.z); }
      const mk = proj(rotY([1, 0, 0], t * 0.45), pitch); if (mk.z > 0) c.dot(mk.x * Rm * 1.02, mk.y * Rm * 1.02, 2.6, [255, 230, 190], 0.9);
      c.ell(0, 0, 0.58, 0.58 * Math.cos(pitch), [255, 120, 120], 0.35, 1, [2, 4]);
      if (ph < 0.72) { const P = proj([Math.cos(ang) * r, 0, Math.sin(ang) * r], pitch); trail.push([P.x, P.y]); if (trail.length > 120) trail.shift();
        trail.forEach(([x, y], i) => c.dot(x, y, 1.1, [255, 200, 150], 0.6 * i / trail.length));
        c.dot(P.x, P.y, 3.6, [240, 230, 220], 1); c.text(P.x, P.y - 0.1, tr('Fobos', 'Phobos'), [240, 230, 220], 0.8, 'center'); }
      else { if (!br) br = ang; const u = (ph - 0.72) / 0.28;
        for (const q of ringP) { const a = br + (w * (1 + q.dw * u * 0.4)) * (t % 15 - 0.72 * 15) + q.k * u * 0.4, rr = 0.58 + q.dr * sm(u * 2);
          const P = proj([Math.cos(a) * rr, 0, Math.sin(a) * rr], pitch); c.dot(P.x, P.y, 1, [230, 215, 200], 0.7 * (1 - sm((u - 0.75) / 0.25))); } }
      c.text(0.66, 0.52, tr('límite de Roche', 'Roche limit'), [255, 140, 140], 0.65, 'left');
      c.text(-c.W + 0.08, -0.82, tr('millones de años en segundos', 'millions of years in seconds'), CY, 0.6, 'left');
      c.text(0, 0.84, tr('Fobos: 7 h 39 min por vuelta · Marte: 24 h 37 min', 'Phobos: 7 h 39 min per orbit · Mars: 24 h 37 min'), CY, 0.6, 'center');
    };
  },

  // CERES · la sal que sube a Occator: el agua se va, la sal se queda
  ceres(R) {
    const crust = []; for (let i = 0; i < 380; i++) crust.push([R() * 2 - 1, R()]);
    const res = []; for (let i = 0; i < 160; i++) res.push({ a: R() * TAU, r: Math.sqrt(R()), w: 0.2 + R() * 0.3 });
    const frac = []; let x = 0.04; for (let i = 0; i <= 24; i++) { frac.push([x, i / 24]); x += (R() - 0.5) * 0.05; }
    const B = []; for (let i = 0; i < 70; i++) B.push({ t0: R() * 3, salt: R() < 0.35, d: (R() - 0.5), v: R() });
    const salt = [];
    let last = 0;
    return (c, t) => {
      const k = c.k, dt = clamp(t - last, 0, 0.1); last = t, void dt;
      const W = 1.9 * k, gy = (xx) => { const a = Math.abs(xx) / (0.95 * k); return -0.12 + (a < 1 ? 0.22 * (1 - a * a) : 0) - (a > 0.9 && a < 1.15 ? 0.05 * Math.sin((a - 0.9) / 0.25 * Math.PI) : 0); };
      for (let xx = -W; xx <= W; xx += 0.02) c.dot(xx, gy(xx), 1.2, [210, 220, 235], 0.7);
      for (const [u, v] of crust) { const xx = u * W, top = gy(xx); c.dot(xx, lerp(top + 0.04, 0.95, v), 1, [120, 120, 135], 0.28); }
      const ry = 0.68;
      for (const p of res) { const a = p.a + t * p.w; c.dot(Math.cos(a) * p.r * 0.75 * k, ry + Math.sin(a) * p.r * 0.11, 1.2, [90, 170, 255], 0.6); }
      const fp = (u) => { const i = Math.min(23, Math.floor(u * 24)), f = u * 24 - i, a = frac[i], b = frac[i + 1]; const yy = lerp(ry - 0.1, gy(0) + 0.02, lerp(a[1], b[1], f)); return [lerp(a[0], b[0], f) * k, yy]; };
      for (let u = 0; u <= 1; u += 0.02) { const [xx, yy] = fp(u); c.dot(xx, yy, 0.9, [140, 200, 255], 0.35); }
      for (const b of B) { const u = ((t + b.t0) % 3) / 3;
        if (u < 0.55) { const [xx, yy] = fp(u / 0.55); c.dot(xx, yy, 1.4, [150, 210, 255], 0.85); }
        else if (!b.salt) { const v = (u - 0.55) / 0.45; c.dot(b.d * 0.4 * v, gy(0) - v * 0.7, 1.2, [200, 240, 255], 0.7 * (1 - v)); }
        else { const v = (u - 0.55) / 0.45; c.dot(b.d * 0.12 * v, gy(0) - Math.sin(v * Math.PI) * 0.08, 1.3, [255, 255, 255], 0.9);
          if (u > 0.98 && !b.done) { b.done = 1; salt.push({ x: b.d * 0.14 + (R() - 0.5) * 0.08, h: R(), t: t }); if (salt.length > 140) salt.shift(); } }
        if (u < 0.5) b.done = 0; }
      for (const s of salt) { const xx = s.x * k * 1.4, yy = gy(xx) - 0.015 - s.h * 0.05 * (1 - Math.abs(s.x) * 5); c.dot(xx, yy, 1.5, [255, 255, 250], 0.9); }
      c.glow(0, gy(0) - 0.03, 0.14, [255, 255, 255], 0.25 + Math.min(0.3, salt.length / 400));
      c.text(-W + 0.05, ry + 0.02, tr('salmuera', 'brine'), [120, 190, 255], 0.75, 'left');
      c.text(0.12, gy(0) - 0.5, tr('agua → vapor', 'water → vapour'), [200, 240, 255], 0.65, 'left');
      c.text(0.18, gy(0) + 0.03, tr('sal que se queda', 'salt left behind'), [255, 255, 250], 0.8, 'left');
      c.text(-c.W + 0.08, -0.82, tr('CRÁTER OCCATOR · CORTE', 'OCCATOR CRATER · SECTION'), CY, 0.7, 'left');
    };
  },

  // CASSINI · Saturno: Mimas empuja siempre en el mismo sitio y abre la división
  cassini(R) {
    const P = []; const band = (r) => r < 92000 ? 0.3 : r < 117580 ? 1 : r < 122170 ? 0.75 : 0.65;
    while (P.length < 1100) { const r = 74658 + R() * (136775 - 74658); if (R() < band(r)) P.push({ r, a: R() * TAU, gap: r > 116800 && r < 122600, k: R() }); }
    let last = 0;
    return (c, t) => {
      const dt = clamp(t - last, 0, 0.1); last = t;
      const Rm = Math.min(c.W * 0.92, 2.05), s = Rm / 185540, sq = 0.36, wM = 0.22, ph = (t % 18) / 18;
      const g = ph < 0.1 ? 0 : ph < 0.6 ? sm((ph - 0.1) / 0.5) : ph < 0.88 ? 1 : 1 - sm((ph - 0.88) / 0.12);
      const aM = t * wM;
      const drawP = (front) => { for (const p of P) { p.a += dt * wM * Math.pow(185540 / p.r, 1.5) * 0.5; const sa = Math.sin(p.a); if ((sa > 0) !== front) continue;
        let r = p.r, al = 0.55; if (p.gap) { const e = g * 0.05 * (0.5 + p.k); r *= 1 + e * Math.cos(2 * (p.a - aM)); al *= 1 - g * 0.92; }
        c.dot(Math.cos(p.a) * r * s, sa * r * s * sq, 1.1, [240, 220, 175], al); } };
      drawP(false);
      const Rs = 60268 * s; c.disc(0, 0, Rs, Rs * 0.9, 'rgba(10,9,7,.88)'); c.glow(0, 0, Rs * 1.1, [235, 200, 140], 0.12);
      for (let i = 0; i < 9; i++) { const yy = (i / 8 - 0.5) * 1.7 * Rs; const hw = Math.sqrt(Math.max(0, 1 - (yy / (Rs * 0.92)) ** 2)) * Rs; c.line(-hw, yy, hw, yy, [235, 200, 140], 0.4 + 0.15 * (i % 2), 1); }
      drawP(true);
      c.ell(0, 0, Rm, Rm * sq, CY, 0.15, 1, [2, 5]);
      const mx = Math.cos(aM) * Rm, my = Math.sin(aM) * Rm * sq; c.dot(mx, my, 3, [230, 240, 255], 0.95); c.text(mx, my - 0.1, 'Mimas', CY, 0.8, 'center');
      const gx = Math.cos(aM) * 119900 * s, gyy = Math.sin(aM) * 119900 * s * sq; c.line(mx, my, gx, gyy, CY, 0.12 + 0.2 * g, 1, [2, 4]);
      c.text(0, 0.88, tr('división de Cassini · 2 vueltas por 1 de Mimas', 'Cassini Division · 2 orbits per 1 of Mimas'), [255, 225, 170], 0.5 + 0.4 * g, 'center');
    };
  },

  // ENCÉLADO · los chorros respiran con la órbita: lejos de Saturno se abren, cerca se cierran
  enceladus(R) {
    const ring = []; for (let i = 0; i < 380; i++) ring.push({ a: R() * TAU, r: 0.75 + R() * 0.9, k: R() });
    const jets = []; let last = 0, acc = 0;
    return (c, t) => {
      const dt = clamp(t - last, 0, 0.1); last = t; const k = c.k, S = [-1.05 * k, 0], a = 1.25 * k, e = 0.32, sq = 0.42;
      for (const p of ring) { const ang = p.a + t * 0.05 / p.r; c.dot(S[0] + Math.cos(ang) * p.r * a * 0.95, Math.sin(ang) * p.r * a * 0.95 * sq, 0.8, [200, 240, 255], 0.13); }
      c.glow(S[0], 0, 0.5, [240, 210, 160], 0.2); c.disc(S[0], 0, 0.3, 0.27, 'rgba(10,9,7,.88)');
      for (let i = 0; i < 7; i++) { const yy = (i / 6 - 0.5) * 0.48; const hw = Math.sqrt(Math.max(0, 1 - (yy / 0.27) ** 2)) * 0.3; c.line(S[0] - hw, yy, S[0] + hw, yy, [240, 210, 160], 0.5, 1); }
      c.line(S[0] - 0.55, 0.02, S[0] + 0.55, -0.02, [240, 220, 180], 0.4, 1);
      let M = t * TAU / 10, E = M; for (let i = 0; i < 6; i++) E = M + e * Math.sin(E);
      const ex = S[0] + a * (Math.cos(E) - e) * -1 + 0, ey = a * Math.sqrt(1 - e * e) * Math.sin(E) * sq;
      const far = (1 - e * Math.cos(E) - (1 - e)) / (2 * e); // 0 cerca … 1 lejos
      c.ell(S[0] + a * e, 0, a, a * Math.sqrt(1 - e * e) * sq, CY, 0.14, 1, [3, 5]);
      acc += dt * 90 * Math.pow(far, 1.6);
      while (acc > 1) { acc -= 1; jets.push({ x: ex + (R() - 0.5) * 0.03, y: ey + 0.06, vx: (R() - 0.5) * 0.12, vy: 0.25 + R() * 0.25, life: 0 }); }
      for (let i = jets.length - 1; i >= 0; i--) { const j = jets[i]; j.life += dt; j.x += j.vx * dt; j.y += j.vy * dt; j.vy *= 1 - dt * 0.8; j.vx += (j.x - S[0]) * -0.04 * dt;
        const al = 0.7 * (1 - j.life / 3); if (al <= 0) { jets.splice(i, 1); continue; } c.dot(j.x, j.y, 1, [210, 245, 255], al); }
      c.dot(ex, ey, 4, [235, 245, 255], 0.95); c.glow(ex, ey + 0.05, 0.12, [180, 240, 255], 0.5 * far);
      const peri = S[0] - a * (1 - e) * -1 * -1, apo = S[0] + a * (1 + e);
      void peri;
      c.text(apo + 0.02 > c.W - 0.1 ? c.W - 0.1 : apo + 0.02, -0.25, tr('lejos: chorros abiertos', 'far: jets open'), CY, 0.4 + 0.5 * far, 'right');
      c.text(S[0] + 0.1, 0.5, tr('cerca: se cierran', 'near: they close'), CY, 0.4 + 0.5 * (1 - far), 'left');
    };
  },

  // TÍPHARES · Venus: el suelo da una vuelta en 243 días; las nubes, en 4
  tiphares(R) {
    const S = sphere(520), C = sphere(900).map((p) => ({ p, k: R() }));
    return (c, t) => {
      const k = c.k, cx = c.W < 2 ? -c.W + 0.8 : -0.45 * k, Rr = 0.72, tilt = 0.18;
      const surf = -t * 0.025, cloud = -t * 1.5;
      for (const p0 of S) { const n = rotX(rotY(p0, surf), tilt); if (n[2] < 0) continue; const rough = 0.5 + 0.5 * Math.sin(p0[0] * 7 + p0[1] * 5) * Math.cos(p0[2] * 6);
        c.dot(cx + n[0] * Rr * 0.94, -n[1] * Rr * 0.94, 1.2, mixc([140, 70, 25], [220, 120, 45], rough), 0.55 * n[2]); }
      for (const q of C) { const lat = Math.asin(q.p[1]), lon = Math.atan2(q.p[2], q.p[0]);
        const v = 0.5 + 0.5 * Math.sin(2 * lon - 3.2 * Math.abs(lat) + q.k * 0.6); const n = rotX(rotY(q.p, cloud), tilt); if (n[2] < 0) continue;
        c.dot(cx + n[0] * Rr, -n[1] * Rr, 1.4, mixc([230, 180, 110], [255, 245, 215], v), (0.12 + 0.75 * v * v) * (0.35 + 0.65 * n[2])); }
      c.glow(cx, 0, 0.95, [255, 210, 140], 0.1);
      const dial = (x, y, ang, label, sub) => { c.ring(x, y, 0.19, CY, 0.5); c.line(x, y, x + Math.cos(ang) * 0.17, y + Math.sin(ang) * 0.17, [255, 230, 180], 0.9, 1.5);
        c.text(x + 0.27, y - 0.02, label, CY, 0.85, 'left'); c.text(x + 0.27, y + 0.1, sub, CY, 0.55, 'left'); };
      const dx = Math.min(cx + 1.15, c.W - 1.3);
      dial(dx, -0.3, -Math.PI / 2 - t * TAU / 4, tr('nubes · 1 vuelta', 'clouds · 1 turn'), tr('≈ 4 días', '≈ 4 days'));
      dial(dx, 0.3, -Math.PI / 2 - t * TAU / 243, tr('suelo · 1 vuelta', 'ground · 1 turn'), tr('243 días', '243 days'));
      c.text(-c.W + 0.08, -0.82, tr('SUPERROTACIÓN', 'SUPER-ROTATION'), CY, 0.75, 'left');
    };
  },

  // EUROPA · la marea de Júpiter dobla el hielo; el agua sube por las grietas y levanta crestas dobles
  europa(R) {
    const ice = []; for (let i = 0; i < 520; i++) ice.push([R() * 2 - 1, R()]);
    const sea = []; for (let i = 0; i < 260; i++) sea.push({ x: R() * 2 - 1, y: R(), v: 0.03 + R() * 0.05 });
    const CR = [-0.55, 0.45];
    const ridges = [[], []];
    return (c, t) => {
      const k = c.k, W = c.W, T = 7, ph = t * TAU / T, flex = Math.sin(ph), open = Math.max(0, flex);
      const top = (x) => -0.32 - 0.07 * flex * Math.cos(x * 1.2 / Math.max(k, 0.5)), base = (x) => top(x) + 0.42;
      const gap = (x) => { let g = 0; for (const cx of CR) { const d = x - cx * W; g += Math.sign(d) * 0.035 * open * Math.exp(-(d * d) / 0.004); } return g; };
      for (const [u, v] of ice) { let x = u * W; const yy = lerp(top(x), base(x), v); const near = CR.some((cx) => Math.abs(x - cx * W) < 0.03 * open + 0.004 && v < 0.85); if (near) continue; x += gap(x);
        c.dot(x, yy, 1.1, [220, 235, 250], 0.55); }
      for (let x = -W; x <= W; x += 0.02) c.dot(x + gap(x), top(x), 1.1, [235, 245, 255], 0.75);
      for (const p of sea) { p.x += p.v * 0.016; if (p.x > 1) p.x -= 2; const x = p.x * W; c.dot(x, lerp(base(x) + 0.03, 0.92, p.y), 1.2, [60, 140, 255], 0.5); }
      CR.forEach((cx, i) => { const x = cx * W;
        for (let j = 0; j < 10; j++) { const u = ((t * 0.9 + j / 10) % 1); c.dot(x, lerp(base(x), top(x) + 0.03, u * open), 1.3, [90, 170, 255], 0.8 * open); }
        if (flex < -0.95 && (!ridges[i].stamp || t - ridges[i].stamp > T * 0.6)) { ridges[i].stamp = t; ridges[i].h = Math.min(0.08, (ridges[i].h || 0) + 0.02); }
        const h = ridges[i].h || 0; for (let s = -1; s <= 1; s += 2) for (let q = 0; q < 9; q++) { const xx = x + s * (0.02 + q * 0.008), bump = h * Math.sin((q / 8) * Math.PI); c.dot(xx, top(xx) - bump, 1.2, [235, 245, 255], 0.85); } });
      if ((t % (T * 6)) < 0.05) { ridges[0].h = 0; ridges[1].h = 0; }
      const jx = -W + 0.25; c.ring(jx, -0.78, 0.08, [255, 210, 160], 0.6); c.dot(jx + Math.cos(ph) * 0.15, -0.78 + Math.sin(ph) * 0.06, 2, [220, 235, 255], 0.9);
      c.text(jx + 0.22, -0.74, tr('Júpiter · cada 3,5 días', 'Jupiter · every 3.5 days'), CY, 0.7, 'left');
      c.text(W - 0.1, top(W) - 0.1, tr('hielo', 'ice'), CY, 0.6, 'right'); c.text(W - 0.1, 0.75, tr('océano', 'ocean'), [120, 180, 255], 0.7, 'right');
      c.text(0, -0.55, `± 30 m`, CY, 0.4 + 0.4 * Math.abs(flex), 'center');
    };
  },

  // ÍO · la resonancia de Laplace: 4 : 2 : 1, y Júpiter estruja Ío siempre en el mismo punto
  io(R) {
    const pip = (c, x, y, n, of, col, label) => { c.text(x - 0.08, y + 0.03, label, col, 0.8, 'right'); for (let i = 0; i < of; i++) { const xx = x + i * 0.09; if (i < n) c.dot(xx, y, 3, col, 0.95); else c.ring(xx, y, 0.025, col, 0.5); } };
    const spots = []; for (let i = 0; i < 26; i++) spots.push([R() * TAU, R() * 0.8]);
    return (c, t) => {
      const k = c.k, cx = -0.35 * k, sq = 0.42, rI = 0.62 * k, rE = 0.99 * k, rG = 1.58 * k, w = TAU / 16;
      const lG = t * w, lE = t * w * 2, lI = t * w * 4 + Math.PI;
      c.glow(cx, 0, 0.45, [240, 200, 150], 0.18); c.disc(cx, 0, 0.3, 0.28, 'rgba(10,9,7,.88)');
      for (let i = 0; i < 7; i++) { const yy = (i / 6 - 0.5) * 0.5; const hw = Math.sqrt(Math.max(0, 1 - (yy / 0.28) ** 2)) * 0.3; c.line(cx - hw, yy, cx + hw, yy, [235, 190, 140], 0.5, 1); }
      const eI = 0.12, rIo = (l) => rI * (1 - eI * eI) / (1 + eI * Math.cos(l - Math.PI));
      c.ell(cx, 0, rE, rE * sq, CY, 0.14, 1, [3, 5]); c.ell(cx, 0, rG, rG * sq, CY, 0.12, 1, [3, 5]);
      for (let a = 0; a < TAU; a += 0.05) c.dot(cx + Math.cos(a) * rIo(a), Math.sin(a) * rIo(a) * sq, 0.6, CY, 0.25);
      const pos = (l, r) => [cx + Math.cos(l) * r, Math.sin(l) * r * sq];
      const [ix, iy] = pos(lI, rIo(lI)), [ex, ey] = pos(lE, rE), [gx, gy] = pos(lG, rG);
      const squeeze = Math.pow(0.5 + 0.5 * Math.cos(lI - Math.PI), 6);
      const dIE = Math.abs(((lI - lE) % TAU + TAU) % TAU - 0); if (dIE < 0.25 || dIE > TAU - 0.25) c.line(cx, 0, ex, ey, [255, 200, 120], 0.35, 1, [2, 4]);
      c.dot(ex, ey, 3, [220, 230, 245], 0.9); c.dot(gx, gy, 3.6, [200, 190, 175], 0.9);
      const st = 1 + 0.35 * squeeze, dir = Math.atan2(iy, ix - cx);
      for (const [a, r] of spots) { const lx = Math.cos(a) * r * 0.075 * st, ly = Math.sin(a) * r * 0.075 / st; const x = ix + lx * Math.cos(dir) - ly * Math.sin(dir), y = iy + lx * Math.sin(dir) + ly * Math.cos(dir);
        c.dot(x, y, 1.3, mixc([255, 220, 90], [255, 110, 40], squeeze), 0.9); }
      c.glow(ix, iy, 0.1 + 0.12 * squeeze, [255, 120, 40], 0.25 + 0.6 * squeeze);
      const px = c.W - 0.45;
      pip(c, px, -0.55, Math.floor(((t * w * 4) / TAU) % 4) + 1, 4, [255, 190, 90], tr('Ío', 'Io'));
      pip(c, px, -0.38, Math.floor(((t * w * 2) / TAU) % 2) + 1, 2, [220, 230, 245], 'Europa');
      pip(c, px, -0.21, 1, 1, [200, 190, 175], tr('Ganímedes', 'Ganymede'));
      c.text(ix, iy - 0.16, tr('Ío', 'Io'), [255, 190, 90], 0.8, 'center');
    };
  },

  // HELIÓPOLIS · Ganímedes: tres planos que se acercan. Júpiter y Ganímedes → Heliópolis en órbita → el anillo y su giro
  // Cifras: Ganímedes a 1.070.400 km de Júpiter, 7,15 días; órbita de la estación a ~350 km (2 h 52 min con la masa de
  // Ganímedes); anillo de 36 km de perímetro (r 5.730 m) que gira a 0,033 rad/s: g = ω²r = 6,24 m/s² = 0,64 g, borde a 680 km/h.
  helix(R) {
    const GS = sphere(560).map((p) => { const n = Math.sin(p[0] * 3.1 + p[1] * 2.2) + Math.sin(p[2] * 3.7 - p[1] * 2.9) + 0.6 * Math.sin(p[0] * 7 + p[2] * 5);
      return { p, dark: n > 0.55, groove: Math.abs(Math.sin(p[0] * 9 + p[1] * 14 + p[2] * 4)) < 0.14 }; });
    const win = []; for (let i = 0; i < 90; i++) win.push([R() * TAU, R(), R() * TAU]);
    const T1 = 10, T2 = 11, T3 = 13, TT = T1 + T2 + T3, TR = 1.5, AMB = [242, 186, 101], IVO = [242, 235, 224], ROSE = [214, 150, 170];
    const sun = (() => { const v = [-0.72, 0.38, 0.58], l = Math.hypot(...v); return v.map((x) => x / l); })();
    // vista con zoom alrededor de un punto: cada plano entra desde lejos y sale acercándose a lo que viene después
    const view = (c, s, px, py, A) => { const ox = px * (1 - s), oy = py * (1 - s), X = (x) => ox + x * s, Y = (y) => oy + y * s, rs = Math.min(1.7, Math.sqrt(s));
      return { k: c.k, W: c.W, s, c, A,
        dot: (x, y, r, col, a) => c.dot(X(x), Y(y), r * rs, col, a * A),
        line: (x1, y1, x2, y2, col, a, lw, d) => c.line(X(x1), Y(y1), X(x2), Y(y2), col, a * A, lw, d),
        ell: (x, y, rx, ry, col, a, lw, d) => c.ell(X(x), Y(y), rx * s, ry * s, col, a * A, lw, d),
        glow: (x, y, r, col, a) => c.glow(X(x), Y(y), r * s, col, a * A),
        disc: (x, y, rx, ry, op) => c.disc(X(x), Y(y), rx * s, ry * s, `rgba(6,8,10,${(op * A).toFixed(3)})`),
        text: (x, y, str, col, a, al) => c.text(X(x), Y(y), str, col, a * A * clamp(1.6 - s * 0.6, 0, 1), al) }; };
    const arrow = (v, x1, y1, x2, y2, col, a) => { v.line(x1, y1, x2, y2, col, a, 1.2); const d = Math.atan2(y2 - y1, x2 - x1);
      for (const e of [2.6, -2.6]) v.line(x2, y2, x2 + Math.cos(d + e) * 0.05, y2 + Math.sin(d + e) * 0.05, col, a, 1.2); };
    const HP = tr('HELIÓPOLIS', 'HELIOPOLIS');
    // lectura al pie: una línea cada 2,4 s, como un teletipo (cabe igual en la ficha del móvil)
    const info = (v, lines, t) => { const f = t / 2.4, i = Math.floor(f) % lines.length, a = Math.min(sm((f % 1) / 0.12), sm((1 - f % 1) / 0.12));
      v.c.text(-v.W + 0.08, 0.93, `› ${lines[i]}`, i ? CY : AMB, 0.9 * a * v.A, 'left'); };

    // 1 · Júpiter y Ganímedes (Ío y Europa por dentro, en la resonancia 4:2:1)
    const act1 = (v, t) => {
      const k = v.k, cx = -0.18 * k, sq = 0.34, rI = 0.55 * k, rE = 0.82 * k, rG = 1.22 * k, rJ = 0.31;
      const lG = 0.35 + t * 0.06, lE = 2.6 + t * 0.12, lI = Math.PI + 3 * lE - 2 * lG;
      for (const r of [rI, rE]) v.ell(cx, 0, r, r * sq, CY, 0.1, 1, [3, 5]);
      v.ell(cx, 0, rG, rG * sq, AMB, 0.3, 1, [4, 4]);
      v.glow(cx, 0, 0.5, [240, 200, 150], 0.16);
      const pos = (l, r) => [cx + Math.cos(l) * r, Math.sin(l) * r * sq, Math.sin(l)];
      const behind = ([x, y, z]) => z < 0 && Math.hypot(x - cx, y) < rJ;
      const [ix, iy, iz] = pos(lI, rI), [ex, ey, ez] = pos(lE, rE), [gx, gy, gz] = pos(lG, rG);
      if (iz < 0 && !behind([ix, iy, iz])) v.dot(ix, iy, 2.2, [255, 210, 110], 0.7);
      if (ez < 0 && !behind([ex, ey, ez])) v.dot(ex, ey, 2.2, [220, 230, 245], 0.7);
      v.disc(cx, 0, rJ, rJ * 0.94, 0.9);
      for (let i = 0; i < 9; i++) { const yy = (i / 8 - 0.5) * rJ * 1.7, hw = Math.sqrt(Math.max(0, 1 - (yy / (rJ * 0.94)) ** 2)) * rJ;
        v.line(cx - hw, yy, cx + hw, yy, i % 3 === 1 ? [220, 140, 100] : [235, 200, 150], 0.5, 1.4); }
      v.ell(cx, 0, rJ, rJ * 0.94, [235, 200, 150], 0.4, 1);
      if (iz >= 0) v.dot(ix, iy, 2.2, [255, 210, 110], 0.8);
      if (ez >= 0) v.dot(ex, ey, 2.2, [220, 230, 245], 0.8);
      v.dot(gx, gy, 3.8, [205, 195, 180], 0.95); v.glow(gx, gy, 0.08, [205, 195, 180], 0.3);
      // Heliópolis: un anillito ámbar junto a Ganímedes (fuera de escala: a esta distancia no se vería)
      const pu = 0.5 + 0.5 * Math.sin(t * 3);
      v.ell(gx + 0.06, gy - 0.05, 0.028, 0.011, AMB, 0.6 + 0.4 * pu, 1.2); v.glow(gx + 0.06, gy - 0.05, 0.05, AMB, 0.25 + 0.3 * pu);
      v.line(gx + 0.06, gy - 0.08, gx + 0.06, gy - 0.3, AMB, 0.5, 1);
      v.text(gx + 0.06, gy - 0.34, HP, AMB, 0.9, 'center');
      v.text(cx, rJ + 0.17, tr('Júpiter', 'Jupiter'), CY, 0.7, 'center');
      v.text(gx, gy + 0.17, tr('Ganímedes', 'Ganymede'), CY, 0.75, 'center');
      v.text(ix, iy - 0.08, tr('Ío', 'Io'), CY, 0.4, 'center'); v.text(ex, ey - 0.08, 'Europa', CY, 0.4, 'center');
      info(v, [tr('Ganímedes, la luna más grande', 'Ganymede, the largest moon'), tr('a 1.070.400 km de Júpiter', '1,070,400 km from Jupiter'), tr('una vuelta cada 7,2 días', 'one orbit every 7.2 days'), tr('siempre la misma cara a Júpiter', 'always the same face to Jupiter')], t);
      return [gx + 0.06, gy - 0.05];
    };

    // 2 · Heliópolis en órbita de Ganímedes, dentro de su pequeño campo magnético
    const act2 = (v, t) => {
      const k = v.k, G = [-0.2 * k, 0.02], rg = 0.56 * Math.max(0.85, k), ro = rg * (1 + 350 / 2634), tilt = -0.32, P = 6.5;
      // líneas del campo (dipolo): fluyen despacio
      for (const L of [1.45, 2.0, 2.7]) for (const sx of [-1, 1]) for (let j = 0; j < 46; j++) {
        const th = 0.12 + (j + (t * 0.8) % 1) / 46 * (Math.PI - 0.24), r = L * rg * Math.sin(th) ** 2; if (r < rg * 1.02) continue;
        const x = G[0] + sx * r * Math.sin(th), y = G[1] - r * Math.cos(th); if (Math.abs(x) > v.W - 0.02 || Math.abs(y) > 1.02) continue;
        v.dot(x, y, 0.8, [120, 200, 255], 0.22); }
      const orb = (a) => { const x = Math.cos(a) * ro, y = Math.sin(a) * ro * 0.28; return [G[0] + x * Math.cos(tilt) - y * Math.sin(tilt), G[1] + x * Math.sin(tilt) + y * Math.cos(tilt), Math.sin(a)]; };
      const a = t * TAU / P + 2.2, S = orb(a);
      const hid = (p) => p[2] < 0 && Math.hypot(p[0] - G[0], p[1] - G[1]) < rg;
      for (let i = 0; i < 120; i++) { const p = orb(i / 120 * TAU); if (!hid(p)) v.dot(p[0], p[1], 0.8, AMB, p[2] < 0 ? 0.25 : 0.5); }
      if (hid(S) === false && S[2] < 0) { v.ell(S[0], S[1], 0.03, 0.012, AMB, 0.9, 1.2); v.glow(S[0], S[1], 0.06, AMB, 0.4); }
      v.disc(G[0], G[1], rg, rg, 0.92);
      for (const q of GS) { const w = proj(q.p, 0.25); if (w.z < -0.03) continue;
        const lit = sm((dot3(q.p, sun) + 0.12) / 0.4), col = q.dark ? [95, 82, 70] : q.groove ? [240, 232, 218] : [200, 190, 175];
        v.dot(G[0] + w.x * rg, G[1] + w.y * rg, 1.3, col, (0.1 + 0.85 * lit) * (q.dark ? 0.6 : 1) * (0.5 + 0.5 * w.z)); }
      // la cara que mira a Júpiter (a la derecha)
      v.dot(G[0] + rg * 0.97, G[1], 2.4, [255, 150, 90], 0.85);
      arrow(v, G[0] + rg + 0.08, G[1], G[0] + rg + 0.46, G[1], [255, 150, 90], 0.6);
      v.text(G[0] + rg + 0.08, G[1] - 0.06, tr('hacia Júpiter', 'to Jupiter'), [255, 150, 90], 0.75, 'left');
      if (!(S[2] < 0)) { v.ell(S[0], S[1], 0.034, 0.013, AMB, 1, 1.4); v.glow(S[0], S[1], 0.07, AMB, 0.5); }
      { const dx = S[0] - G[0], dy = S[1] - G[1], dl = Math.hypot(dx, dy) || 1, lx = S[0] + dx / dl * 0.1, ly = S[1] + dy / dl * 0.1 + 0.03;
        v.text(lx, ly, HP, AMB, S[2] < 0 && dl < rg * 1.05 ? 0.3 : 0.85, Math.abs(dx) < 0.15 ? 'center' : dx > 0 ? 'left' : 'right'); }
      v.text(G[0], G[1] + rg + 0.16, tr('Ganímedes · 5.268 km', 'Ganymede · 5,268 km'), CY, 0.7, 'center');
      v.text(G[0] - rg * 1.25, G[1] - rg * 1.3, tr('campo magnético propio', 'its own magnetic field'), [120, 200, 255], 0.6, 'center');
      const min = Math.floor((((a - 2.2) / TAU) % 1) * 172);
      info(v, [tr('Heliópolis, a 350 km de altura', 'Heliopolis, 350 km up'), tr('una vuelta cada 2 h 52 min', 'one orbit every 2 h 52 min'), `${tr('en órbita', 'orbit time')} ${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')} min`, tr('el campo de la luna la resguarda', 'the moon’s field shelters it')], t);
      return [S[0], S[1]];
    };

    // 3 · el anillo: el giro es el peso
    const act3 = (v, t) => {
      const k = v.k, O = [0, -0.06], Rr = 1.08 * Math.max(0.85, k), q = 0.4, m = 0.08, ph = t * TAU / (190 / 16), N = 170;
      v.line(O[0], O[1] - 0.66, O[0], O[1] + 0.3, CY, 0.35, 1, [3, 4]);
      v.text(O[0] + 0.05, O[1] - 0.6, tr('eje de giro', 'spin axis'), CY, 0.6, 'left');
      v.glow(O[0], O[1], 0.08, CY, 0.25);
      const P = (a, rr, h) => [O[0] + Math.cos(a) * rr, O[1] + Math.sin(a) * rr * q - h * 0.94, Math.sin(a)];
      const ringPass = (front) => {
        for (let i = 0; i < N; i++) { const a = i / N * TAU + ph, z = Math.sin(a); if ((z >= 0) !== front) continue;
          const rib = i % 10 === 0, nb = rib ? 14 : 6, de = 0.35 + 0.35 * (z + 1);
          for (let b = 0; b < nb; b++) { const bb = b / nb * TAU, [x, y] = P(a, Rr + m * Math.cos(bb), m * Math.sin(bb));
            v.dot(x, y, rib ? 1.2 : 0.9, rib ? AMB : IVO, (rib ? 0.75 : 0.35) * de); } }
        // la ciudad: luces en la cara interior, giran con el anillo
        for (const [a0, f, s] of win) { const a = a0 + ph, z = Math.sin(a); if ((z >= 0) !== front) continue;
          const [x, y] = P(a, Rr - m * 0.8, (f - 0.5) * m * 1.2); v.dot(x, y, 1, f > 0.8 ? ROSE : AMB, (0.4 + 0.4 * Math.sin(t * 2 + s)) * (0.4 + 0.3 * (z + 1))); }
      };
      ringPass(false);
      // baliza que da la vuelta con el anillo: cuenta el tiempo real
      const ab = ph + 0.9, B = P(ab, Rr + m, 0); const bf = Math.sin(ab) >= 0;
      if (!bf) v.dot(B[0], B[1], 2.4, [255, 90, 60], 0.6);
      ringPass(true);
      if (bf) { v.dot(B[0], B[1], 2.8, [255, 90, 60], 0.95); v.glow(B[0], B[1], 0.06, [255, 90, 60], 0.5); }
      // la avenida en el punto más cercano: «abajo» es hacia fuera; el suelo corre a 680 km/h
      const F = P(Math.PI / 2, Rr - m, 0);
      v.dot(F[0], F[1], 2.4, IVO, 0.95);
      arrow(v, F[0], F[1] + 0.06, F[0], F[1] + 0.34, AMB, 0.9);
      v.text(F[0] + 0.06, F[1] + 0.28, tr('0,64 g · abajo es hacia fuera', '0.64 g · down is outwards'), AMB, 0.85, 'left');
      arrow(v, F[0] - 0.06, F[1] - 0.14, F[0] - 0.42, F[1] - 0.14, [255, 150, 90], 0.75);
      v.text(F[0] - 0.24, F[1] - 0.2, '680 km/h', [255, 150, 90], 0.8, 'center');
      const sec = Math.floor(((ph / TAU) % 1) * 190);
      v.c.text(v.W - 0.08, -0.82, `${tr('vuelta', 'turn')} ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} / 3:10`, [255, 90, 60], 0.8 * v.A, 'right');
      info(v, [tr('anillo de 11,5 km · 36 km de vuelta', '11.5 km ring · 36 km around'), tr('una vuelta cada 3 min 10 s', 'one turn every 3 min 10 s'), tr('g = ω² · r = 0,64 g', 'g = ω² · r = 0.64 g'), tr('holograma ×16 más rápido', 'hologram ×16 faster')], t);
      return [F[0], F[1]];
    };

    const ACTS = [[act1, T1, tr('1 / 3 · JÚPITER Y GANÍMEDES', '1 / 3 · JUPITER AND GANYMEDE')], [act2, T2, tr('2 / 3 · LA ÓRBITA DE HELIÓPOLIS', '2 / 3 · HELIOPOLIS IN ORBIT')], [act3, T3, tr('3 / 3 · EL ANILLO Y SU GIRO', '3 / 3 · THE RING AND ITS SPIN')]];
    let focus = [0, 0];
    return (c, t) => {
      let u = t % TT, i = 0; while (u >= ACTS[i][1]) { u -= ACTS[i][1]; i++; }
      const [fn, dur, title] = ACTS[i], tin = sm(u / TR), tout = sm((u - (dur - TR)) / TR);
      // entra desde pequeño (desde lejos); sale ampliándose hacia el punto que sigue
      if (tout > 0) { const s = 1 + tout * tout * 5; focus = fn(view(c, 1, 0, 0, 0), u) || focus; fn(view(c, s, focus[0], focus[1], 1 - tout), u); }
      else fn(view(c, lerp(0.4, 1, tin), 0, 0, tin), u);
      c.text(-c.W + 0.08, -0.82, title, CY, 0.75 * Math.min(tin, 1 - tout) + 0.1, 'left');
    };
  },

  // MIRANDA · la caída más lenta: 20 km de acantilado con una gravedad cien veces menor
  miranda(R) {
    const face = []; let x = 0; for (let i = 0; i <= 60; i++) { face.push([x, i / 60]); x += (R() - 0.45) * 0.03; }
    const grain = []; for (let i = 0; i < 260; i++) grain.push([R(), R()]);
    const t2 = (g) => Math.sqrt(2 * 20000 / g);
    return (c, t) => {
      const W = c.W, top = -0.72, bot = 0.8, x0 = -W * 0.55, SP = 60, cyc = 16, sim = (t % cyc) * SP;
      for (const [u, v] of grain) { const fx = face[Math.floor(v * 60)][0]; c.dot(x0 - 0.05 - u * (W * 0.42) + fx, lerp(top, bot, v), 1, [150, 160, 180], 0.35); }
      for (const [fx, v] of face) c.dot(x0 + fx, lerp(top, bot, v), 1.3, [200, 210, 230], 0.8);
      c.line(x0 - W * 0.46, top, x0, top, [200, 210, 230], 0.6, 1); c.line(x0, bot, W - 0.1, bot, [200, 210, 230], 0.5, 1);
      const fall = (g, x, col, label) => { const T = t2(g), s = Math.min(sim, T), y = lerp(top, bot, 0.5 * g * s * s / 20000);
        c.dot(x, y, 3.2, col, 0.95); for (let i = 1; i < 6; i++) { const s2 = Math.max(0, s - i * 6); c.dot(x, lerp(top, bot, 0.5 * g * s2 * s2 / 20000), 1.4, col, 0.3 * (1 - i / 6)); }
        if (sim >= T) c.glow(x, bot, 0.08, col, 0.6);
        const mm = Math.floor(s / 60), ss = Math.floor(s % 60); c.text(x + 0.1, Math.min(y, bot - 0.05), `${mm}:${String(ss).padStart(2, '0')}`, col, 0.95, 'left');
        c.text(x, top - 0.1, label, col, 0.8, 'center'); };
      fall(0.079, x0 + 0.2, [180, 220, 255], 'Miranda');
      fall(9.81, Math.min(x0 + 1.35, W - 0.5), [255, 200, 130], tr('Tierra, sin aire', 'Earth, no air'));
      c.text(x0 - 0.12, (top + bot) / 2, '20 km', CY, 0.7, 'right');
      c.text(W - 0.08, -0.82, '×60', CY, 0.75, 'right');
    };
  },

  // CALORIS · Mercurio: tres giros por cada dos vueltas; un día dura dos años
  caloris(R) {
    const D = []; for (let i = 0; i < 160; i++) { const a = R() * TAU, r = Math.sqrt(R()); D.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const pip = (c, x, y, n, of, col, label) => { c.text(x - 0.08, y + 0.03, label, col, 0.8, 'right'); for (let i = 0; i < of; i++) { const xx = x + i * 0.09; if (i < n) c.dot(xx, y, 3, col, 0.95); else c.ring(xx, y, 0.025, col, 0.5); } };
    return (c, t) => {
      const k = c.k, e = 0.2056, a = 0.95 * k, b = a * Math.sqrt(1 - e * e), sx = -0.25 * k, Po = 7, M = t * TAU / Po;
      let E = M; for (let i = 0; i < 8; i++) E = M + e * Math.sin(E);
      const px = sx + a * (Math.cos(E) - e), py = b * Math.sin(E) * 0.8;
      c.glow(sx, 0, 0.35, [255, 200, 110], 0.55); c.dot(sx, 0, 6, [255, 235, 180], 0.95);
      for (let q = 0; q < TAU; q += 0.04) c.dot(sx + a * (Math.cos(q) - e), b * Math.sin(q) * 0.8, 0.6, [255, 210, 150], 0.25);
      const sd = Math.atan2(-py, sx - px), r = 0.15, spin = Math.PI + 1.5 * M;
      for (const [u, v] of D) { const lit = Math.cos(Math.atan2(v, u) - sd) * Math.hypot(u, v) > -0.05; c.dot(px + u * r, py + v * r, 1.1, lit ? [230, 200, 170] : [90, 80, 80], lit ? 0.85 : 0.35); }
      const mx = px + Math.cos(spin) * r, my = py + Math.sin(spin) * r, noon = Math.cos(spin - sd);
      c.dot(mx, my, 2.6, [255, 120, 70], 0.95); if (noon > 0.985) c.glow(mx, my, 0.09, [255, 160, 90], 0.8);
      c.text(px, py + r + 0.13, 'Caloris', [255, 150, 100], 0.85, 'center');
      const py0 = c.W < 2 ? 0.45 : -0.55, px2 = c.W - 0.35, orb = M / TAU % 2, spins = (1.5 * M) / TAU % 3;
      pip(c, px2, py0, Math.floor(orb) + 1, 2, [255, 210, 150], tr('vueltas al Sol', 'orbits'));
      pip(c, px2, py0 + 0.17, Math.floor(spins) + 1, 3, [255, 140, 90], tr('giros', 'spins'));
      c.text(c.W - 0.08, py0 + 0.37, tr('= 1 día solar', '= 1 solar day'), CY, 0.7, 'right');
    };
  },

  // TRITÓN · un cuerpo capturado: llega en pareja, su compañero sale despedido y él queda girando al revés
  triton(R) {
    const N = sphere(300); const trail = [];
    const bez = (p0, p1, p2, p3, u) => { const v = 1 - u; return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0], v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]]; };
    return (c, t) => {
      const k = c.k, cx = -0.4 * k, rT = 1.0 * k, sq = 0.4, cyc = 20, ph = (t % cyc) / cyc, uc = 0.42, w = TAU / 6;
      if (ph < 0.01) trail.length = 0;
      for (const p0 of N) { const n = rotX(rotY(p0, t * 0.6), 0.3); if (n[2] < 0) continue; c.dot(cx + n[0] * 0.3, -n[1] * 0.3, 1.2, [80, 130, 255], 0.3 + 0.6 * n[2]); }
      c.glow(cx, 0, 0.42, [80, 130, 255], 0.2);
      const pa = t * 1.1; c.dot(cx + Math.cos(pa) * 0.52, Math.sin(pa) * 0.52 * sq, 2, [200, 210, 230], 0.8);
      c.ell(cx, 0, 0.52, 0.52 * sq, CY, 0.14, 1, [2, 4]);
      const at = (th) => [cx + Math.cos(th) * rT, Math.sin(th) * rT * sq], th0 = 0.2;
      let T, C = null;
      if (ph < uc) { const u = sm(ph / uc), B = bez([c.W + 0.2, -0.95], [c.W * 0.6, -0.9], [at(th0)[0] + 0.5, at(th0)[1] + 0.35], at(th0), u);
        const o = 0.07 * (1 - u * 0.3), a = t * 5; T = [B[0] + Math.cos(a) * o, B[1] + Math.sin(a) * o]; C = [B[0] - Math.cos(a) * o, B[1] - Math.sin(a) * o];
        if (u > 0.85) { const f = (u - 0.85) / 0.15; T = [lerp(T[0], at(th0)[0], f), lerp(T[1], at(th0)[1], f)]; } }
      else { const s = (ph - uc) * cyc; T = at(th0 - s * w);
        const u = clamp((ph - uc) / 0.25, 0, 1); const p = bez(at(th0), [at(th0)[0] - 0.2, at(th0)[1] + 0.4], [-c.W * 0.4, 0.95], [-c.W - 0.3, 1.1], u); if (u < 1) C = p; }
      trail.push(T); if (trail.length > 140) trail.shift();
      trail.forEach(([x, y], i) => c.dot(x, y, 0.9, [255, 200, 220], 0.4 * i / trail.length));
      if (ph > uc) c.ell(cx, 0, rT, rT * sq, [255, 200, 220], 0.15, 1, [3, 5]);
      const fade = ph > 0.94 ? 1 - (ph - 0.94) / 0.06 : 1;
      c.dot(T[0], T[1], 3.4, [255, 215, 230], 0.95 * fade); c.text(T[0], T[1] - 0.12, tr('Tritón', 'Triton'), [255, 215, 230], 0.85 * fade, 'center');
      if (C) { c.dot(C[0], C[1], 2.6, [200, 200, 210], 0.85); if (ph < uc) c.text(C[0] - 0.08, C[1] + 0.14, tr('compañero', 'partner'), [200, 200, 210], 0.6, 'right'); }
      c.text(cx, 0.4, tr('Neptuno y sus lunas: ↺', 'Neptune and its moons: ↺'), [140, 180, 255], 0.75, 'center');
      if (ph > uc) c.text(c.W - 0.08, 0.82, tr('Tritón: ↻ al revés', 'Triton: ↻ backwards'), [255, 215, 230], 0.85, 'right');
      c.text(-c.W + 0.08, -0.82, ph < uc ? tr('LLEGA DEL CINTURÓN DE KUIPER', 'ARRIVING FROM THE KUIPER BELT') : tr('CAPTURADO', 'CAPTURED'), CY, 0.75, 'left');
    };
  },

  // PLUTÓN · Sputnik Planitia: hielo de nitrógeno que se remueve en celdas
  pluto(R) {
    const seeds = []; for (let i = 0; i < 12; i++) seeds.push({ x: ((i % 6) + 0.5) / 3 - 1 + (R() - 0.5) * 0.18, y: (i < 6 ? -0.42 : 0.42) + (i % 2 ? 0.12 : -0.12) + (R() - 0.5) * 0.15, ph: R() * TAU });
    const P = []; for (let i = 0; i < 1000; i++) P.push({ c: i % 12, a: R() * TAU, r: R() * 0.3, v: 0.03 + R() * 0.03 });
    const blocks = []; for (let i = 0; i < 30; i++) blocks.push({ x: R() * 2 - 1, y: R() * 1.8 - 0.9 });
    let last = 0;
    return (c, t) => {
      const dt = clamp(t - last, 0, 0.1); last = t; const W = c.W - 0.05;
      const S = seeds.map((s) => [s.x * W + Math.sin(t * 0.05 + s.ph) * 0.05, s.y + Math.cos(t * 0.04 + s.ph) * 0.04]);
      const near = (x, y) => { let b = 0, d1 = 1e9, d2 = 1e9; S.forEach(([sx, sy], i) => { const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < d1) { d2 = d1; d1 = d; b = i; } else if (d < d2) d2 = d; }); return [b, Math.sqrt(d2) - Math.sqrt(d1)]; };
      for (let x = -W; x <= W; x += 0.035) for (let y = -0.92; y <= 0.92; y += 0.035) { const [, m] = near(x, y); if (m < 0.035 && y > -0.72) c.dot(x, y, 1.1, [120, 160, 230], 0.75 * (1 - m / 0.035)); }
      for (const p of P) { p.r += p.v * dt; const [sx, sy] = S[p.c], x = sx + Math.cos(p.a) * p.r, y = sy + Math.sin(p.a) * p.r * 0.95;
        const [b, m] = near(x, y);
        if (b !== p.c || Math.abs(y) > 0.95 || Math.abs(x) > W) { p.r = 0; p.a = R() * TAU; continue; }
        const f = clamp(m / 0.3, 0, 1); if (y < -0.72) continue; c.dot(x, y, 1.05, mixc([150, 140, 170], [255, 245, 225], f), 0.04 + 0.66 * f * f); }
      for (const b of blocks) { const [i, m] = near(b.x * W, b.y); if (m > 0.03) { const [sx, sy] = S[i], dx = b.x * W - sx, dy = b.y - sy, L = Math.hypot(dx, dy) || 1; b.x += dx / L * 0.012 * dt / W; b.y += dy / L * 0.012 * dt; }
        c.dot(b.x * W, b.y, 2.2, [200, 160, 120], 0.9); }
      if ((t % 40) < dt) blocks.forEach((b) => { b.x = R() * 2 - 1; b.y = R() * 1.8 - 0.9; });
      c.text(-c.W + 0.08, -0.82, tr('SPUTNIK PLANITIA · CELDAS DE 20–30 KM', 'SPUTNIK PLANITIA · 20–30 KM CELLS'), CY, 0.75, 'left');
    };
  },
};

// ─────────────────────────────────────────── textos
export const EMB = {
  saturn: [['Siempre la misma cara', 'Always the same face'],
    ['La Luna tarda lo mismo en girar sobre sí misma que en dar la vuelta a la Tierra, 27,3 días: por eso la parte clara del holograma mira siempre hacia casa. El destello que cruza tarda 1,3 segundos, lo mismo que la luz de verdad.',
      'The Moon takes as long to spin once as to circle Earth, 27.3 days: that is why the bright side of the hologram always faces home. The flash crossing over takes 1.3 seconds, just like real light.']],
  arcadia: [['Las estaciones', 'The seasons'],
    ['Las estaciones no vienen de la distancia al Sol sino de la inclinación del eje, 23,4°. El eje apunta siempre al mismo lugar del cielo y cada hemisferio recibe la luz de frente durante medio año. Mira el arco ámbar: es la latitud de Berlín, y el tramo iluminado es la duración del día. En enero la Tierra está incluso un poco más cerca del Sol.',
      'The seasons come not from the distance to the Sun but from the 23.4° tilt of the axis. The axis always points at the same spot in the sky, so each hemisphere faces the light for half a year. Watch the amber arc: it is Berlin’s latitude, and its lit stretch is the length of the day. In January Earth is actually slightly closer to the Sun.']],
  olympus: [['Un gigante casi plano', 'A nearly flat giant'],
    ['A escala real, Olympus Mons es casi plano: 22 km de altura repartidos en 600 km de anchura, con laderas de unos 5°. Desde la cima, la curvatura de Marte esconde la base. El holograma alterna la escala real y el relieve exagerado diez veces.',
      'At true scale Olympus Mons is almost flat: 22 km of height spread over 600 km, with slopes of about 5°. From the summit, the curve of Mars hides the base. The hologram switches between true scale and relief exaggerated ten times.']],
  itaka: [['Los puntos de Lagrange', 'The Lagrange points'],
    ['Este holograma gira con la Luna, por eso las estrellas del fondo se mueven. En los cinco puntos de Lagrange se equilibran la gravedad de la Tierra, la de la Luna y el giro. L1, L2 y L3 son inestables: una estación los rodea con pequeños empujones, y lo que se suelta se escapa. En L4 y L5 lo que se desvía tiende a volver y traza lazos.',
      'This hologram turns with the Moon, which is why the background stars move. At the five Lagrange points, Earth’s gravity, the Moon’s and the rotation balance out. L1, L2 and L3 are unstable: a station circles them with small nudges, and anything loose drifts away. At L4 and L5, what strays tends to come back, tracing loops.']],
  tharsis: [['La tormenta que cubre el planeta', 'The storm that covers the planet'],
    ['Una tormenta local de polvo crece hasta envolver Marte entero, como en 1971 y en 2018. Cuando llegó Mariner 9, el polvo lo tapaba todo y solo asomaban las cimas de Olympus Mons y de los tres volcanes de Tharsis.',
      'A local dust storm grows until it wraps the whole of Mars, as in 1971 and 2018. When Mariner 9 arrived, dust hid everything except the summits of Olympus Mons and the three Tharsis volcanoes.']],
  phobos: [['Una luna que cae', 'A falling moon'],
    ['Fobos da la vuelta a Marte más deprisa de lo que Marte gira: por eso, desde el suelo, sale por el oeste. La marea que levanta lo frena y lo acerca unos 2 m por siglo. Aquí pasan decenas de millones de años en unos segundos: al cruzar el límite de Roche, la gravedad de Marte lo deshace y probablemente forme un anillo.',
      'Phobos circles Mars faster than Mars spins: seen from the ground, it rises in the west. The tide it raises slows it and pulls it in about 2 m per century. Here tens of millions of years pass in seconds: past the Roche limit, Mars’s gravity pulls it apart, probably into a ring.']],
  ceres: [['La sal de Occator', 'Occator’s salt'],
    ['Bajo el cráter Occator hay salmuera. Sube por las grietas; al llegar al vacío, el agua se evapora y deja la sal, carbonato de sodio, lo más brillante de Ceres. Dawn vio que algunas de esas manchas son muy recientes para la geología: Ceres sigue activo por dentro.',
      'Brine lies beneath Occator crater. It rises through cracks; in the vacuum the water boils off and leaves the salt, sodium carbonate, the brightest thing on Ceres. Dawn found that some of these spots are very young by geological standards: Ceres is still active inside.']],
  cassini: [['El empujón de Mimas', 'Mimas’s nudge'],
    ['Cada vez que un trozo de hielo del borde del anillo B da dos vueltas a Saturno, la luna Mimas da exactamente una. El tirón llega siempre en el mismo punto y le estira la órbita hasta sacarlo: así se mantiene limpia la división de Cassini, de unos 4.700 km de ancho.',
      'Every time a piece of ice at the edge of the B ring circles Saturn twice, the moon Mimas circles exactly once. The tug always lands at the same spot and stretches the orbit until the ice is thrown out: that is how the Cassini Division, about 4,700 km wide, stays clear.']],
  enceladus: [['Los chorros respiran', 'The jets breathe'],
    ['Saturno estira Encélado en cada órbita de 33 horas. Lejos del planeta, las grietas del polo sur se abren y los chorros se multiplican; cerca, se cierran. Cassini midió que el penacho brilla varias veces más en el punto más lejano. La órbita del holograma está exagerada para que se vea.',
      'Saturn stretches Enceladus on every 33-hour orbit. Far from the planet the south-pole cracks open and the jets multiply; close in, they shut. Cassini measured the plume several times brighter at the farthest point. The hologram’s orbit is exaggerated so you can see it.']],
  tiphares: [['La superrotación', 'Super-rotation'],
    ['La superficie de Venus tarda 243 días en dar una vuelta, y al revés que casi todos los planetas. Su atmósfera, en cambio, la rodea en unos 4 días, con vientos de unos 360 km/h en lo alto de las nubes. Es la superrotación, y aún no se entiende del todo.',
      'Venus’s surface takes 243 days to turn once, backwards compared with almost every other planet. Its atmosphere circles it in about 4 days, with winds near 360 km/h at the cloud tops. This is super-rotation, and it is still not fully understood.']],
  europa: [['El hielo que respira', 'The breathing ice'],
    ['Cada 3,5 días Júpiter estira y suelta la corteza de hielo de Europa, unos 30 m arriba y abajo. Las grietas se abren y se cierran; el agua que sube se congela a los lados y, según una de las explicaciones, levanta las crestas dobles que cruzan su superficie.',
      'Every 3.5 days Jupiter stretches and releases Europa’s ice shell, about 30 m up and down. Cracks open and close; water rising into them freezes at the edges and, according to one explanation, builds the double ridges that cross its surface.']],
  io: [['El compás de Laplace', 'Laplace’s rhythm'],
    ['Por cada vuelta de Ganímedes, Europa da dos e Ío cuatro. Ese compás repetido no deja que la órbita de Ío se vuelva redonda: Júpiter lo estira siempre en el mismo punto y lo suelta, y el roce interior lo funde. Es la resonancia de Laplace.',
      'For every orbit of Ganymede, Europa makes two and Io four. That repeated rhythm keeps Io’s orbit from becoming round: Jupiter stretches it at the same point every time and lets go, and the inner friction melts it. This is the Laplace resonance.']],
  helix: [['Un anillo que gira', 'A spinning ring'],
    ['Primero, el lugar: Ganímedes, la luna más grande del sistema solar, da la vuelta a Júpiter cada 7,2 días, a 1,07 millones de km, y le enseña siempre la misma cara. Después, la órbita: Heliópolis gira alrededor de Ganímedes a unos 350 km de altura, una vuelta cada 2 h 52 min, dentro del pequeño campo magnético de la luna, el único que tiene una luna. Por último, el anillo: 11,5 km de diámetro que dan una vuelta cada 3 min 10 s. Ese giro empuja todo hacia fuera con 0,64 g, así que en la avenida «abajo» es hacia el espacio y el suelo corre a 680 km/h sin que nadie lo note. El holograma gira 16 veces más rápido.',
      'First, the place: Ganymede, the largest moon in the Solar System, circles Jupiter every 7.2 days, 1.07 million km away, always showing it the same face. Then the orbit: Heliopolis circles Ganymede about 350 km up, once every 2 h 52 min, inside the moon’s small magnetic field, the only one any moon has. Finally the ring: 11.5 km across, turning once every 3 min 10 s. That spin pushes everything outwards at 0.64 g, so on the avenue “down” points to space and the floor moves at 680 km/h without anyone feeling it. The hologram spins 16 times faster.']],
  miranda: [['La caída más lenta', 'The slowest fall'],
    ['Verona Rupes tiene unos 20 km de caída. Con la gravedad de Miranda, más de cien veces menor que la de casa, una piedra tardaría unos 12 minutos en llegar abajo; en la Tierra, sin aire, poco más de un minuto. El holograma va sesenta veces más rápido.',
      'Verona Rupes drops about 20 km. In Miranda’s gravity, over a hundred times weaker than at home, a stone would take about 12 minutes to reach the bottom; on Earth, with no air, just over a minute. The hologram runs sixty times faster.']],
  caloris: [['Un día de dos años', 'A two-year day'],
    ['Mercurio gira tres veces sobre sí mismo por cada dos vueltas al Sol, y su órbita es muy alargada. Por eso entre un mediodía y el siguiente pasan dos años de Mercurio, 176 días de la Tierra. La cuenca Caloris está en uno de sus dos «polos calientes»: tiene el Sol encima justo cuando Mercurio pasa más cerca de él, una órbita sí y otra no.',
      'Mercury spins three times for every two trips around the Sun, on a very elongated orbit. So noon to noon takes two Mercury years, 176 Earth days. The Caloris basin sits on one of its two “hot poles”: it has the Sun overhead just as Mercury swings closest, every other orbit.']],
  triton: [['Un capturado', 'A captive'],
    ['Tritón da la vuelta a Neptuno al revés de como gira el planeta. La explicación más aceptada: llegó del cinturón de Kuiper emparejado con otro cuerpo; al pasar junto a Neptuno, su compañero salió despedido y Tritón quedó atrapado. Plutón podría ser un pariente suyo.',
      'Triton orbits Neptune the opposite way to the planet’s spin. The leading explanation: it arrived from the Kuiper belt paired with another body; passing Neptune, its partner was flung away and Triton was caught. Pluto may be a relative.']],
  pluto: [['El corazón se remueve', 'The heart stirs'],
    ['Sputnik Planitia, en el corazón de Plutón, es un mar de hielo de nitrógeno de varios kilómetros de espesor. El calor interno lo remueve muy despacio: cada celda sube por el centro y se hunde por los bordes, y renueva su superficie en unos 500.000 años. Los bloques de hielo de agua flotan y se juntan en las fronteras.',
      'Sputnik Planitia, the heart of Pluto, is a sea of nitrogen ice several kilometres thick. Inner heat stirs it very slowly: each cell rises in the middle and sinks at the edges, renewing its surface in about 500,000 years. Blocks of water ice float and gather along the borders.']],
};

// ─────────────────────────────────────────── visor
export function mountEmblem(canvas, id) {
  const make = KINDS[id]; if (!make) return () => {};
  const ctx = canvas.getContext('2d'); if (!ctx) return () => {};
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const font = getComputedStyle(canvas).fontFamily || 'monospace';
  let dpr = 1, w = 1, h = 1, U = 1, cx = 0, cy = 0;
  const c = { W: 2, k: 1 };
  const rgba = (col, a) => { const m = mixc(col, CY, 0.12); return `rgba(${m[0] | 0},${m[1] | 0},${m[2] | 0},${clamp(a, 0, 1)})`; };
  const X = (x) => cx + x * U, Y = (y) => cy + y * U;
  c.dot = (x, y, r, col, a) => { if (a <= 0.01) return; ctx.fillStyle = rgba(col, a * 1.2); const rr = Math.max(0.85, r * dpr * 0.95); ctx.beginPath(); ctx.arc(X(x), Y(y), rr, 0, TAU); ctx.fill(); };
  c.line = (x1, y1, x2, y2, col, a, lw = 1, dash) => { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = lw * dpr; ctx.setLineDash(dash ? dash.map((d) => d * dpr) : []); ctx.beginPath(); ctx.moveTo(X(x1), Y(y1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); ctx.setLineDash([]); };
  c.ell = (x, y, rx, ry, col, a, lw = 1, dash) => { ctx.strokeStyle = rgba(col, a); ctx.lineWidth = lw * dpr; ctx.setLineDash(dash ? dash.map((d) => d * dpr) : []); ctx.beginPath(); ctx.ellipse(X(x), Y(y), Math.max(0.1, rx * U), Math.max(0.1, ry * U), 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); };
  c.ring = (x, y, r, col, a) => c.ell(x, y, r, r, col, a, 1);
  c.glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), Math.max(1, r * U)); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(1, r * U), 0, TAU); ctx.fill(); };
  c.disc = (x, y, rx, ry, fill) => { const op = ctx.globalCompositeOperation; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(X(x), Y(y), rx * U, ry * U, 0, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = op; };
  c.text = (x, y, s, col, a, align = 'left') => { if (a <= 0.01) return; ctx.font = `${Math.round(10.5 * dpr)}px ${font}`; ctx.textAlign = align; ctx.fillStyle = rgba(col, a); ctx.fillText(s, X(x), Y(y)); };
  const size = () => { dpr = Math.min(2, window.devicePixelRatio || 1); const r = canvas.getBoundingClientRect(); w = Math.max(200, r.width); h = Math.max(120, r.height);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); U = h * 0.46 * dpr; cx = canvas.width / 2; cy = canvas.height / 2; c.W = (w / 2) / (h * 0.46); c.k = Math.min(1, c.W / 2.2); };
  size();
  const draw = make(rnd(id.length * 977 + id.charCodeAt(0)));
  let t = 0, raf = 0, last = 0, alive = true;
  const frame = (tt) => { ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'lighter'; draw(c, tt); };
  const loop = (now) => { if (!alive) return; const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; if (!document.hidden) { t += dt; frame(t); } raf = requestAnimationFrame(loop); };
  if (reduced) { for (let i = 0; i <= 60; i++) frame(5 + i / 60 * 0.001); }
  else { frame(0); last = performance.now(); raf = requestAnimationFrame(loop); }
  const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { size(); if (reduced) frame(5); }) : null; ro?.observe(canvas);
  return () => { alive = false; cancelAnimationFrame(raf); ro?.disconnect(); };
}
